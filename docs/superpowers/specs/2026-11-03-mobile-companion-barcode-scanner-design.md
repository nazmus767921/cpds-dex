# Wireless Mobile Companion Barcode Scanner Design

## 1. Intent and Why
Operators managing Ansar rosters on the desktop Group Detail Workspace (`/groups/[id]`) need to rapidly assign members by scanning the 1D barcode on physical Ansar ID cards (which resolves directly to an alphanumeric Ansar ID, e.g., `ACFPD50352M`). Rather than buying dedicated USB hardware scanners or forcing operators to log in and type Bengali names on a tiny mobile keyboard, operators will sit at their desktop PC and pair their personal **Android or iPhone** as a wireless companion barcode scanner.

When a known barcode is scanned, the member is immediately added to the group on both devices. When an unknown barcode is scanned (`notFound`), the mobile scanner automatically pauses and pops open the **Quick Create Member Dialog** on the desktop screen—with the scanned Ansar ID pre-filled—so the operator can type the new member's Bengali details on their physical keyboard and resume scanning seamlessly.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- **Zero-Login Mobile Pairing:** An operator with `groups:assign` permission on the desktop can click **"মোবাইল স্ক্যানার" (Pair Scanner)** in `ExpressCheckinBar` to display a pairing QR code. Scanning that QR with an Android or iPhone opens `/scan/[token]` directly into the group's scanner session without requiring credentials on the phone.
- **Universal 1D Barcode Support (Android + iOS):** Reliable, high-speed scanning of 1D barcodes (`code_128`, `code_39`, `codabar`, `ean_13`) resolving to Ansar IDs like `ACFPD50352M` on both Android Chrome and iOS Safari using `barcode-detector/ponyfill` (native hardware acceleration where available, ZXing-C++ WebAssembly fallback on iOS).
- **Brand-Grade Scanner Ergonomics:**
  - Dedicated horizontal 1D laser-guide reticle crop for fast recognition and reduced false reads.
  - Web Audio API synthesized POS tones (crisp single high chime on success, double low tone on unknown ID / error) so iOS (which lacks `navigator.vibrate`) and Android both provide immediate tactile/audible confirmation.
  - Camera torch/flashlight toggle (when supported by the device track) and camera switcher.
  - 2.5-second same-code cooldown so holding a card in front of the lens never triggers duplicate submissions.
- **Synchronized Desktop "Missing Member" Flow:**
  - When a scanned barcode is not in the database, the session enters `paused_for_registration` status with `pendingAnsarId`.
  - The phone pauses scanning and shows a prominent amber status overlay: `⏸ নতুন আইডি: ACFPD50352M — পিসিতে তথ্য পূরণ চলছে...`.
  - The desktop automatically opens `QuickCreateMemberDialog` pre-populated with `ACFPD50352M` and focuses the name input.
  - Once the operator submits or closes `QuickCreateMemberDialog` on the desktop (or taps an emergency "পুনরায় স্ক্যান শুরু করুন" override on the phone), the session returns to `active` and the phone camera resumes scanning automatically.

### Non-Goals
- Standalone full mobile dashboard navigation or mobile member editing forms (registration happens on the desktop screen).
- Offline batch scanning without an active HTTPS connection to the server.
- Native Android APK or iOS App Store apps (runs 100% in mobile browser over HTTPS).

### Anti-Goals (What Would Make This a Failure)
- Forcing the user to log in with email/password on their mobile phone just to use the camera.
- Requiring heavy manual zoom/focus adjustments or failing to scan 1D barcodes on iOS Safari.
- Leaving the phone stuck in a paused state if the desktop operator closes the registration dialog without saving.
- Allowing expired or forged pairing URLs to assign members without verifying the issuing operator's active account and `groups:assign` permission.

---

## 3. Constraints
- **Proxy & Auth Bypass for Paired Companion Route:** `proxy.ts` redirects unauthenticated requests to `/login`. Both `/scan` and `/api/scanner` must be added to `PUBLIC_PATH_PREFIXES` in `proxy.ts`, and every `/api/scanner/*` endpoint must authenticate via a short-lived HMAC-SHA256 signed pairing token (`BETTER_AUTH_SECRET`) verified against an active server session state and the issuing operator's `groups:assign` permission.
- **UI Standards (`ui-context.md` & `AGENTS.md`):**
  - All desktop modals, buttons, badges, and status indicators must use `shadcn/ui` primitives (`Dialog`, `Badge`, `Button`, `Card`, `Tooltip`).
  - Bengali typography must maintain `line-height >= 1.5`, zero `uppercase` or wide `tracking`, and `tabular-nums` for counters and IDs.
- **Existing Domain Invariants:** All member assignments and quick creations must continue routing through `addMemberToGroup` (`features/groups/services/group-service.ts`) and `quickCreateAndAddMemberAction` logic so deputy head restrictions, active leader checks, single-group membership rules, and audit logs remain strictly enforced.

---

## 4. Approaches Considered

### Approach 1: Server-Sent Events (SSE) + Server Session Store with Polling Fallback (Chosen)
- **How it works:** Desktop opens an SSE stream (`/api/scanner/session/[sessionId]/stream`) with automatic 1.5s polling fallback if an intermediate proxy buffers streams. Phone submits scans via `POST /api/scanner/session/[sessionId]/scan` and listens/polls for pause/resume state changes.
- **Trade-offs:** Sub-100ms desktop reactivity when a barcode is scanned on the phone; zero paid third-party dependencies; works reliably across cellular-to-Wi-Fi networks over HTTPS.

### Approach 2: Database-Only Short Polling
- **How it works:** Both desktop and phone poll PostgreSQL every 1.2s for state transitions.
- **Trade-offs:** Simpler route handlers, but introduces noticeable ~1s lag between scanning an unknown ID card and the registration dialog appearing on the desktop.

### Approach 3: WebRTC Peer-to-Peer DataChannel
- **How it works:** Phone sends barcode strings directly to the desktop browser over WebRTC after an initial server handshake.
- **Trade-offs:** Fails across symmetric NATs / corporate firewalls when the phone is on mobile data (4G/5G) and the desktop is on office Wi-Fi without a dedicated TURN server.

---

## 5. Architecture & Detailed Design

### 5.1 Security & Pairing Token Model (`server/scanner/scanner-session-store.ts`)
- **Signed Token + Server State:**
  - When the desktop operator (authenticated with `groups:assign`) clicks **"মোবাইল স্ক্যানার"**, a server action `createScannerSessionAction({ groupId })` creates an in-memory + DB-backed/signed session record:
    - `sessionId`: random UUID
    - `groupId`: target group UUID
    - `actorId`: authenticated desktop user ID
    - `status`: `"waiting_for_phone" | "active" | "paused_for_registration" | "closed"`
    - `pendingAnsarId`: `string | null`
    - `lastEvent`: `{ id, type, ansarId, memberName, message, timestamp } | null`
    - `expiresAt`: 2 hours from creation
  - The pairing token encoded in the QR URL (`https://<domain>/scan/<token>`) is an HMAC-SHA256 signed payload (`sessionId.groupId.actorId.expiresAt.signature`) using `env.BETTER_AUTH_SECRET`.
  - On every mobile request, the server verifies:
    1. Valid HMAC signature and non-expired timestamp.
    2. The session exists and is not `"closed"`.
    3. The `actorId` user is still active in the database and holds `groups:assign` permission.

### 5.2 Real-Time Synchronization Protocol (`/api/scanner/session/...`)
1. **`GET /api/scanner/session/[token]/stream` (SSE + State Endpoint):**
   - Used by both the desktop (`ExpressCheckinBar`) and the mobile companion (`/scan/[token]`) to receive immediate state updates (`session_state`, `scan_added`, `scan_not_found`, `scan_error`, `session_resumed`, `session_closed`).
   - Also supports `GET /api/scanner/session/[token]/state` for lightweight fallback polling if SSE connection drops or reconnects.
2. **`POST /api/scanner/session/[token]/connect`:**
   - Called when the mobile page loads and camera permission is granted. Transitions status from `"waiting_for_phone"` to `"active"` and notifies the desktop so the QR pairing dialog automatically switches to a connected green status pill (`মোবাইল স্ক্যানার সংযুক্ত`).
3. **`POST /api/scanner/session/[token]/scan`:**
   - Payload: `{ ansarId: string }` (e.g., `"ACFPD50352M"`).
   - If session `status === "paused_for_registration"`, returns HTTP 409 (`"পিসিতে নতুন সদস্যের তথ্য পূরণ চলছে"`).
   - Executes the exact lookup + `addMemberToGroup` logic from `expressAddMemberAction`:
     - **Case A — Found & Eligible:** Adds member to group, logs audit entry attributed to `actorId`, broadcasts `scan_added` (`{ ansarId, fullName, personId }`), and returns `{ status: "added", member: { id, fullName, ansarId } }`.
     - **Case B — Found but Ineligible (e.g., already in group or another group):** Broadcasts `scan_error` with the Bengali domain error message; keeps session `"active"` so operator can scan next card.
     - **Case C — Not Found (`notFound: true`):** Transitions session `status` to `"paused_for_registration"` with `pendingAnsarId = cleanId`, broadcasts `scan_not_found` (`{ ansarId: cleanId }`), and returns `{ status: "not_found", ansarId: cleanId }`.
4. **`POST /api/scanner/session/[token]/resume` (and Server Action `resumeScannerSessionAction`):**
   - Called automatically when the desktop `QuickCreateMemberDialog` finishes (either member created & added, or dialog dismissed/cancelled), or if the operator clicks "পুনরায় স্ক্যান শুরু করুন".
   - Transitions session `status` back to `"active"`, clears `pendingAnsarId`, and broadcasts `session_resumed` (including whether the pending member was registered or skipped) so the phone immediately unlocks its camera reticle.

### 5.3 Desktop UI Changes (`features/groups/components/express-checkin-bar.tsx`)
- **Scanner Trigger & Live Status Pill:**
  - Adds a **"মোবাইল স্ক্যানার"** button (`QrCode` / `Smartphone` icon) in `ExpressCheckinBar` right next to the input and action buttons.
  - When a phone is paired and `"active"`, the button displays a live emerald pulsing dot (`স্ক্যানার সংযুক্ত`) and a counter of scanned members in the current session.
  - Clicking it opens `PairScannerDialog` (`shadcn/ui` `Dialog`):
    - When waiting: renders a crisp SVG QR code (generated via `qrcode`), the target group leader's name, instructions in Bengali ("আপনার Android বা iPhone ক্যামেরা দিয়ে QR কোডটি স্ক্যান করুন"), and a "লিঙ্ক কপি করুন" fallback button.
    - When connected: shows connected status, recent scan log for the session, and a "সংযোগ বিচ্ছিন্ন করুন" (Disconnect) button.
- **Automatic Desktop Reaction to Mobile Events:**
  - On `scan_added`: plays a subtle optional UI toast (`✅ [নাম] (ACFPD50352M) মোবাইল স্ক্যানে যুক্ত হয়েছেন`) and calls `router.refresh()` so `GroupReportPreviewTable` and header counts update immediately in place.
  - On `scan_not_found`: plays an attention toast, sets `searchedNotFoundId` to the scanned `ansarId` (e.g., `ACFPD50352M`), and opens `QuickCreateMemberDialog`.
  - When `QuickCreateMemberDialog` closes (`onOpenChange(false)` or `onSuccess`), `ExpressCheckinBar` automatically notifies the scanner session to resume (`resumeScannerSessionAction`), unlocking the phone scanner.

### 5.4 Mobile Companion UI (`app/scan/[token]/page.tsx`)
- **Standalone Mobile-First Viewport (`100dvh`, dark high-contrast camera HUD):**
  - Top bar: Group name badge, live connection indicator, session scan count (`tabular-nums`), Torch/Flashlight toggle button, and Camera flip button.
  - Center viewport: Live `<video playsInline muted autoPlay>` stream with a **1D Barcode Laser Reticle** (horizontal rectangular viewfinder with animated scan line optimized for ID card barcodes like `ACFPD50352M`).
  - Bottom HUD:
    - Displays the most recent scan result card (emerald green for added member with name + ID, red for domain error like "ইতিমধ্যে গ্রুপে আছেন", or neutral ready state).
    - Manual fallback button to re-unlock or disconnect.
- **Paused Overlay State (`status === "paused_for_registration"`):**
  - When an unknown barcode is scanned, the video stream dims and displays a prominent amber card:
    - Badge: `⏸ স্ক্যানিং বিরতিতে আছে`
    - Title: `নতুন আইডি: ACFPD50352M`
    - Description: `এই আইডিটি ডাটাবেজে নেই। পিসির পর্দায় নতুন সদস্যের নাম ও তথ্য পূরণ করুন—সম্পন্ন হলে স্ক্যানার স্বয়ংক্রিয়ভাবে চালু হবে।`
    - Secondary action button: `স্কিপ করে পরবর্তী কার্ড স্ক্যান করুন` (allows resuming from the phone if the operator decides to skip that card without touching the mouse).
- **Audio, Haptics & Cooldown (`features/groups/lib/barcode-feedback.ts`):**
  - Uses Web Audio API `AudioContext` (initialized when the user taps **"স্ক্যান শুরু করুন"** to satisfy iOS Safari user-gesture rules):
    - **Success beep:** 1200Hz → 1600Hz crisp 90ms sine/triangle chime + `navigator.vibrate?.(70)`.
    - **Not Found / Pause alert:** 520Hz → 400Hz double tone (120ms × 2) + `navigator.vibrate?.([100, 60, 140])`.
    - **Duplicate / Error tone:** 300Hz low buzz + `navigator.vibrate?.([60, 40, 60])`.
  - **Cooldown Guard:** Ignores identical barcode strings scanned within 2,500ms of the previous scan, and locks new scans while a network request is in flight (`isSubmitting`) or while `status === "paused_for_registration"`.

---

## 6. Builder Calls (Left to Implementation Details)
- **QR Code Rendering Library:** Use lightweight `qrcode` (`npm i qrcode @types/qrcode`) to generate an inline SVG data URL on the server or client with zero canvas hydration issues.
- **1D Barcode Detection Engine:** Use `barcode-detector` (`npm i barcode-detector`) ponyfill configured with `formats: ["code_128", "code_39", "codabar", "ean_13", "qr_code"]`. On Android Chrome it delegates to native `window.BarcodeDetector` if available; on iOS Safari it runs ZXing-C++ WebAssembly at ~30fps on a center-cropped canvas band matching the horizontal reticle.
- **Session Storage:** Store active scanner sessions in an in-memory singleton (`globalThis.__cpdsScannerSessions`) combined with HMAC token verification and SSE `EventEmitter` pub/sub so events dispatch in `<5ms` on the server, with automatic cleanup of expired sessions.
