# Wireless Mobile Companion Barcode Scanner Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enable desktop operators on `/groups/[id]` to pair an Android or iPhone as a wireless 1D barcode scanner (`ACFPD50352M`) that auto-assigns known members and pauses when an unknown barcode opens the desktop `QuickCreateMemberDialog`.

**Architecture:** An HMAC-SHA256 signed pairing token (`BETTER_AUTH_SECRET`) authorizes a zero-login mobile route (`/scan/[token]`) and scanner API endpoints (`/api/scanner/session/[token]/*`) backed by an in-memory + event-emitting session store (`server/scanner/scanner-session-store.ts`). The desktop `ExpressCheckinBar` subscribes via SSE (with 1.5s polling fallback) to react to mobile scans in real time—refreshing the roster on match or popping open `QuickCreateMemberDialog` on `not_found` while locking the mobile scanner until registration finishes or is dismissed.

**Tech Stack:** Next.js 16 (App Router, Route Handlers, Server Actions), TypeScript, `barcode-detector` (ZXing-C++ WASM ponyfill for iOS + Android hardware `BarcodeDetector`), `qrcode` (SVG pairing QR), Web Audio API (synthesized POS tones), `shadcn/ui`, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-03-mobile-companion-barcode-scanner-design.md`

## Global Constraints

- Both `/scan` and `/api/scanner` must be added to `PUBLIC_PATH_PREFIXES` in `proxy.ts`, and every `/api/scanner/*` endpoint must authenticate via a short-lived HMAC-SHA256 signed pairing token (`BETTER_AUTH_SECRET`) verified against an active server session state and the issuing operator's `groups:assign` permission.
- All desktop modals, buttons, badges, and status indicators must use `shadcn/ui` primitives (`Dialog`, `Badge`, `Button`, `Card`, `Tooltip`).
- Bengali typography must maintain `line-height >= 1.5`, zero `uppercase` or wide `tracking`, and `tabular-nums` for counters and IDs.
- All member assignments and quick creations must continue routing through `addMemberToGroup` (`features/groups/services/group-service.ts`) and `expressAddMemberByActor` so deputy head restrictions, active leader checks, single-group membership rules, and audit logs remain strictly enforced.
- 2.5-second same-code cooldown so holding a card in front of the lens never triggers duplicate submissions.

## Review Focus

- **Tampered or expired pairing token:** A token with a modified `groupId`, modified `actorId`, invalid signature, or `expiresAt < Date.now()` must be rejected with `null` / HTTP 401 before touching any session or database state.
- **Scan submitted while session is `paused_for_registration`:** If a second scan arrives while the desktop operator is still filling out `QuickCreateMemberDialog`, the server must reject it with HTTP 409 (`status: "paused"`) rather than overwriting `pendingAnsarId`.
- **Barcode string whitespace and lowercase normalization:** 1D barcodes with leading/trailing whitespace or lowercase characters (e.g. `"  acfpd50352m \n"`) must normalize cleanly to `"ACFPD50352M"` and match existing Ansar IDs case-insensitively.
- **Duplicate scan cooldown within 2,500ms:** Scanning `"ACFPD50352M"` twice within 2.5 seconds on the phone camera must be suppressed by the cooldown guard, while scanning a different barcode `"ACFPD99999M"` immediately after must be allowed through.
- **Desktop dialog dismissal without saving:** Closing `QuickCreateMemberDialog` via Cancel/Escape on the desktop must still call `resumeScannerSession` so the phone scanner never stays stuck in `paused_for_registration`.

---

### Task 1: Proxy Public Prefixes & HMAC Pairing Session Store

**Files:**
- Modify: `proxy.ts:4-11`
- Modify: `tests/unit/proxy.test.ts`
- Create: `server/scanner/scanner-session-store.ts`
- Test: `tests/unit/scanner-session-store.test.ts`

**Interfaces:**
- Produces:
  - `ScannerSessionStatus = "waiting_for_phone" | "active" | "paused_for_registration" | "closed"`
  - `ScannerEvent = { id: string; type: "connected" | "scan_added" | "scan_not_found" | "scan_error" | "session_resumed" | "session_closed"; ansarId?: string; memberName?: string; message: string; timestamp: number }`
  - `ScannerSession = { sessionId: string; groupId: string; groupName: string; actorId: string; actorRole: UserRole; status: ScannerSessionStatus; pendingAnsarId: string | null; scannedCount: number; lastEvent: ScannerEvent | null; recentEvents: ScannerEvent[]; expiresAt: number }`
  - `createScannerSession(input: { groupId: string; groupName: string; actor: AuthenticatedActor; ttlMs?: number }): { session: ScannerSession; token: string }`
  - `verifyScannerToken(token: string): { sessionId: string; groupId: string; actorId: string; expiresAt: number } | null`
  - `getScannerSessionByToken(token: string): ScannerSession | null`
  - `markScannerConnected(token: string): ScannerSession | null`
  - `recordScannerScanAdded(token: string, payload: { ansarId: string; memberName: string }): ScannerSession | null`
  - `recordScannerScanNotFound(token: string, ansarId: string): ScannerSession | null`
  - `recordScannerScanError(token: string, ansarId: string, errorMsg: string): ScannerSession | null`
  - `resumeScannerSession(token: string, reason?: "registered" | "skipped" | "cancelled"): ScannerSession | null`
  - `closeScannerSession(token: string): ScannerSession | null`
  - `subscribeScannerSession(sessionId: string, listener: (session: ScannerSession) => void): () => void`

- [ ] **Step 1: Write failing tests in `tests/unit/proxy.test.ts` and `tests/unit/scanner-session-store.test.ts`**

```typescript
// In tests/unit/proxy.test.ts:
it("allows /scan and /api/scanner routes without session cookie for paired mobile companion", () => {
  expect(resolveProxyAction("/scan/abc.123", false)).toEqual({ action: "next" });
  expect(resolveProxyAction("/api/scanner/session/abc/scan", false)).toEqual({
    action: "next",
  });
});
```

```typescript
// In tests/unit/scanner-session-store.test.ts:
import { describe, it, expect, beforeEach } from "vitest";
import {
  createScannerSession,
  verifyScannerToken,
  getScannerSessionByToken,
  markScannerConnected,
  recordScannerScanAdded,
  recordScannerScanNotFound,
  resumeScannerSession,
  closeScannerSession,
  subscribeScannerSession,
  __resetScannerSessionsForTest,
} from "@/server/scanner/scanner-session-store";

const mockActor = {
  id: "u-admin",
  name: "Admin",
  email: "admin@cpds.local",
  role: "admin" as const,
  isActive: true,
};

describe("Scanner Session Store & HMAC Token Verification", () => {
  beforeEach(() => {
    __resetScannerSessionsForTest();
  });

  it("creates a signed token and resolves the active session", () => {
    const { token, session } = createScannerSession({
      groupId: "g-1",
      groupName: "লিডার করিম",
      actor: mockActor,
    });

    const verified = verifyScannerToken(token);
    expect(verified?.sessionId).toBe(session.sessionId);
    expect(verified?.groupId).toBe("g-1");
    expect(getScannerSessionByToken(token)?.status).toBe("waiting_for_phone");
  });

  it("rejects tampered or expired tokens", () => {
    const { token } = createScannerSession({
      groupId: "g-1",
      groupName: "লিডার করিম",
      actor: mockActor,
      ttlMs: -1000,
    });
    expect(verifyScannerToken(token)).toBeNull();
    expect(verifyScannerToken(token + "tamper")).toBeNull();
  });

  it("transitions through connect -> scan_not_found (paused) -> resume -> close and notifies subscribers", () => {
    const { token, session } = createScannerSession({
      groupId: "g-1",
      groupName: "লিডার করিম",
      actor: mockActor,
    });

    const statuses: string[] = [];
    const unsubscribe = subscribeScannerSession(session.sessionId, (s) => {
      statuses.push(s.status);
    });

    markScannerConnected(token);
    recordScannerScanAdded(token, { ansarId: "ACFPD50352M", memberName: "মোঃ রহিম" });
    expect(getScannerSessionByToken(token)?.scannedCount).toBe(1);

    recordScannerScanNotFound(token, "ACFPD99999M");
    expect(getScannerSessionByToken(token)?.status).toBe("paused_for_registration");
    expect(getScannerSessionByToken(token)?.pendingAnsarId).toBe("ACFPD99999M");

    resumeScannerSession(token, "registered");
    expect(getScannerSessionByToken(token)?.status).toBe("active");
    expect(getScannerSessionByToken(token)?.pendingAnsarId).toBeNull();

    closeScannerSession(token);
    expect(getScannerSessionByToken(token)).toBeNull();
    expect(statuses).toEqual([
      "active",
      "active",
      "paused_for_registration",
      "active",
      "closed",
    ]);
    unsubscribe();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm test tests/unit/proxy.test.ts tests/unit/scanner-session-store.test.ts`
Expected: FAIL (`server/scanner/scanner-session-store` not found, `/scan` redirects to `/login`).

- [ ] **Step 3: Update `proxy.ts` and implement `server/scanner/scanner-session-store.ts`**

Add `"/scan"` and `"/api/scanner"` to `PUBLIC_PATH_PREFIXES` in `proxy.ts`. Implement `server/scanner/scanner-session-store.ts` using Node's `node:crypto` `createHmac("sha256", env.BETTER_AUTH_SECRET)` with base64url encoding (`payloadB64.signatureB64`) and a `globalThis.__cpdsScannerSessions` `Map` + `EventEmitter` pub/sub store.

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm test tests/unit/proxy.test.ts tests/unit/scanner-session-store.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add proxy.ts tests/unit/proxy.test.ts server/scanner/scanner-session-store.ts tests/unit/scanner-session-store.test.ts
git commit -m "feat(scanner): add HMAC scanner session store and public proxy routes"
```

---

### Task 2: Companion Barcode Scan Service, Server Actions & API Routes

**Files:**
- Modify: `features/groups/actions/express-checkin-actions.ts`
- Create: `features/groups/actions/scanner-session-actions.ts`
- Create: `app/api/scanner/session/[token]/state/route.ts`
- Create: `app/api/scanner/session/[token]/stream/route.ts`
- Create: `app/api/scanner/session/[token]/scan/route.ts`
- Test: `tests/features/groups/scanner-companion.test.ts`

**Interfaces:**
- Consumes: Task 1 `server/scanner/scanner-session-store.ts`
- Produces:
  - `expressAddMemberForActor(input: { groupId: string; ansarId: string; actor: AuthenticatedActor }): Promise<ExpressActionResult<{ id: string; fullName: string; ansarId: string | null }>>` in `features/groups/actions/express-checkin-actions.ts`
  - `createScannerPairingSessionAction(input: { groupId: string; origin?: string }): Promise<{ success: true; data: { token: string; pairUrl: string; qrSvgDataUrl: string; session: ScannerSession } } | { success: false; error: string }>` in `features/groups/actions/scanner-session-actions.ts`
  - `resumeScannerPairingSessionAction(input: { token: string; reason?: "registered" | "skipped" | "cancelled" }): Promise<{ success: boolean; session?: ScannerSession }>`
  - `closeScannerPairingSessionAction(input: { token: string }): Promise<{ success: boolean }>`
  - `processCompanionScan(token: string, rawAnsarId: string): Promise<{ httpStatus: number; body: { status: "added" | "not_found" | "error" | "paused"; ansarId?: string; member?: { id: string; fullName: string; ansarId: string | null }; message: string; session?: ScannerSession } }>`
  - `GET /api/scanner/session/[token]/state` (returns `{ session }`), `POST /api/scanner/session/[token]/state` with `{ action: "connect" | "resume" | "close", reason?: string }`
  - `GET /api/scanner/session/[token]/stream` (SSE stream sending `data: JSON.stringify(session)\n\n`)
  - `POST /api/scanner/session/[token]/scan` with `{ ansarId: string }`

- [ ] **Step 1: Install `qrcode`, `@types/qrcode`, and `barcode-detector`**

Run: `pnpm add qrcode barcode-detector && pnpm add -D @types/qrcode`
Expected: Packages added cleanly to `package.json`.

- [ ] **Step 2: Write failing tests in `tests/features/groups/scanner-companion.test.ts`**

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  createScannerSession,
  getScannerSessionByToken,
  markScannerConnected,
  __resetScannerSessionsForTest,
} from "@/server/scanner/scanner-session-store";
import { processCompanionScan } from "@/features/groups/actions/scanner-session-actions";

const mockExpressAdd = vi.fn();
vi.mock("@/features/groups/actions/express-checkin-actions", () => ({
  expressAddMemberForActor: (...args: any[]) => mockExpressAdd(...args),
}));

const mockActor = {
  id: "u-admin",
  name: "Admin",
  email: "admin@cpds.local",
  role: "admin" as const,
  isActive: true,
};

describe("Companion Scan Processing & Pause-on-Missing-Member", () => {
  beforeEach(() => {
    __resetScannerSessionsForTest();
    vi.clearAllMocks();
  });

  it("normalizes scanned 1D barcode, adds known member, and increments scannedCount", async () => {
    const { token } = createScannerSession({
      groupId: "g-1",
      groupName: "লিডার করিম",
      actor: mockActor,
    });
    markScannerConnected(token);

    mockExpressAdd.mockResolvedValueOnce({
      success: true,
      data: { id: "p-1", fullName: "মোঃ সোহেল রানা", ansarId: "ACFPD50352M" },
    });

    const res = await processCompanionScan(token, "  acfpd50352m \n");
    expect(res.httpStatus).toBe(200);
    expect(res.body.status).toBe("added");
    expect(res.body.member?.fullName).toBe("মোঃ সোহেল রানা");
    expect(mockExpressAdd).toHaveBeenCalledWith({
      groupId: "g-1",
      ansarId: "ACFPD50352M",
      actor: expect.objectContaining({ id: "u-admin" }),
    });
    expect(getScannerSessionByToken(token)?.scannedCount).toBe(1);
  });

  it("pauses scanner session when barcode is notFound and blocks subsequent scans until resumed", async () => {
    const { token } = createScannerSession({
      groupId: "g-1",
      groupName: "লিডার করিম",
      actor: mockActor,
    });
    markScannerConnected(token);

    mockExpressAdd.mockResolvedValueOnce({
      success: false,
      notFound: true,
      searchedId: "ACFPD99999M",
      error: "পাওয়া যায়নি",
    });

    const firstScan = await processCompanionScan(token, "ACFPD99999M");
    expect(firstScan.httpStatus).toBe(200);
    expect(firstScan.body.status).toBe("not_found");
    expect(getScannerSessionByToken(token)?.status).toBe("paused_for_registration");
    expect(getScannerSessionByToken(token)?.pendingAnsarId).toBe("ACFPD99999M");

    // Second scan while paused must be rejected with 409
    const blockedScan = await processCompanionScan(token, "ACFPD11111M");
    expect(blockedScan.httpStatus).toBe(409);
    expect(blockedScan.body.status).toBe("paused");
    expect(getScannerSessionByToken(token)?.pendingAnsarId).toBe("ACFPD99999M");
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `pnpm test tests/features/groups/scanner-companion.test.ts`
Expected: FAIL (`scanner-session-actions` not found).

- [ ] **Step 4: Extract `expressAddMemberForActor` in `features/groups/actions/express-checkin-actions.ts`, implement `features/groups/actions/scanner-session-actions.ts`, and create the 3 API route handlers under `app/api/scanner/session/[token]/`**

In `express-checkin-actions.ts`, extract the core lookup + `addMemberToGroup` + `revalidatePath` logic into `expressAddMemberForActor({ groupId, ansarId, actor })` and have `expressAddMemberAction` delegate to it. In `scanner-session-actions.ts`, normalize `rawAnsarId.trim().toUpperCase()`, enforce the `paused_for_registration` guard (returning HTTP 409), generate QR SVG data URLs via `QRCode.toString(pairUrl, { type: "svg", margin: 1 })`, and wire up `state`, `stream` (SSE with `Content-Type: text/event-stream`), and `scan` routes.

- [ ] **Step 5: Run tests to verify they pass**

Run: `pnpm test tests/features/groups/scanner-companion.test.ts tests/features/groups/express-checkin.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add package.json pnpm-lock.yaml features/groups/actions/express-checkin-actions.ts features/groups/actions/scanner-session-actions.ts app/api/scanner/ tests/features/groups/scanner-companion.test.ts
git commit -m "feat(scanner): implement companion scan actions and SSE/REST endpoints"
```

---

### Task 3: Cross-Platform Barcode Cooldown Guard & Web Audio / Haptic Engine

**Files:**
- Create: `features/groups/lib/barcode-feedback.ts`
- Test: `tests/unit/barcode-feedback.test.ts`

**Interfaces:**
- Produces:
  - `normalizeScannedBarcode(raw: string): string`
  - `createScanCooldownGuard(cooldownMs?: number): { canScan(rawCode: string, now?: number): boolean; recordScan(rawCode: string, now?: number): void; reset(): void }`
  - `playScannerFeedback(type: "success" | "not_found" | "error"): void`
  - `unlockScannerAudio(): void`

- [ ] **Step 1: Write failing tests in `tests/unit/barcode-feedback.test.ts`**

```typescript
import { describe, it, expect } from "vitest";
import {
  normalizeScannedBarcode,
  createScanCooldownGuard,
} from "@/features/groups/lib/barcode-feedback";

describe("1D Barcode Normalization & Duplicate Cooldown Guard", () => {
  it("normalizes whitespace and case for 1D Ansar ID barcodes", () => {
    expect(normalizeScannedBarcode("  acfpd50352m\r\n ")).toBe("ACFPD50352M");
  });

  it("blocks duplicate scans of the same barcode within 2500ms but allows different barcodes immediately", () => {
    const guard = createScanCooldownGuard(2500);

    expect(guard.canScan("ACFPD50352M", 1000)).toBe(true);
    guard.recordScan("ACFPD50352M", 1000);

    // Same barcode 1.2s later -> blocked
    expect(guard.canScan("acfpd50352m", 2200)).toBe(false);

    // Different barcode 1.3s later -> allowed
    expect(guard.canScan("ACFPD88888M", 2300)).toBe(true);

    // Original barcode after 2.6s -> allowed again
    expect(guard.canScan("ACFPD50352M", 3600)).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/unit/barcode-feedback.test.ts`
Expected: FAIL (`barcode-feedback` not found).

- [ ] **Step 3: Implement `features/groups/lib/barcode-feedback.ts`**

Implement `normalizeScannedBarcode`, `createScanCooldownGuard(cooldownMs = 2500)`, `unlockScannerAudio()` (creates/resumes a shared `AudioContext` on user tap for iOS Safari), and `playScannerFeedback(type)` which triggers `navigator.vibrate` (if supported on Android) and synthesizes Web Audio API tones (1200Hz→1600Hz chime on `"success"`, 520Hz→400Hz double tone on `"not_found"`, 300Hz low buzz on `"error"`).

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/unit/barcode-feedback.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add features/groups/lib/barcode-feedback.ts tests/unit/barcode-feedback.test.ts
git commit -m "feat(scanner): add 1D barcode cooldown guard and iOS/Android Web Audio feedback"
```

---

### Task 4: Mobile Companion Scanner Interface (`/scan/[token]`)

**Files:**
- Create: `features/groups/components/mobile-companion-scanner.tsx`
- Create: `app/scan/[token]/page.tsx`
- Test: `tests/features/groups/mobile-companion-scanner.test.tsx`

**Interfaces:**
- Consumes:
  - Task 1 `getScannerSessionByToken`, `ScannerSession`
  - Task 3 `normalizeScannedBarcode`, `createScanCooldownGuard`, `playScannerFeedback`, `unlockScannerAudio`
- Produces:
  - `MobileCompanionScanner({ token, initialSession }: { token: string; initialSession: ScannerSession })`
  - `app/scan/[token]/page.tsx` server page rendering `MobileCompanionScanner` or an expired-session notice card using `shadcn/ui` primitives.

- [ ] **Step 1: Write failing UI tests in `tests/features/groups/mobile-companion-scanner.test.tsx`**

```typescript
import { describe, it, expect } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { MobileCompanionScanner } from "@/features/groups/components/mobile-companion-scanner";
import type { ScannerSession } from "@/server/scanner/scanner-session-store";

const baseSession: ScannerSession = {
  sessionId: "s-1",
  groupId: "g-1",
  groupName: "লিডার করিম",
  actorId: "u-1",
  actorRole: "admin",
  status: "active",
  pendingAnsarId: null,
  scannedCount: 3,
  lastEvent: null,
  recentEvents: [],
  expiresAt: Date.now() + 3600_000,
};

describe("MobileCompanionScanner UI States", () => {
  it("renders group header, scanned counter, and start camera CTA when active", () => {
    const html = renderToString(
      <MobileCompanionScanner token="tok-1" initialSession={baseSession} />
    );
    expect(html).toContain("লিডার করিম");
    expect(html).toContain("স্ক্যান শুরু করুন");
  });

  it("renders paused registration overlay with pending Ansar ID and skip button when paused_for_registration", () => {
    const pausedSession: ScannerSession = {
      ...baseSession,
      status: "paused_for_registration",
      pendingAnsarId: "ACFPD50352M",
    };
    const html = renderToString(
      <MobileCompanionScanner token="tok-1" initialSession={pausedSession} />
    );
    expect(html).toContain("স্ক্যানিং বিরতিতে আছে");
    expect(html).toContain("ACFPD50352M");
    expect(html).toContain("পিসির পর্দায় নতুন সদস্যের নাম ও তথ্য পূরণ করুন");
    expect(html).toContain("স্কিপ করে পরবর্তী কার্ড স্ক্যান করুন");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/features/groups/mobile-companion-scanner.test.tsx`
Expected: FAIL (`mobile-companion-scanner` not found).

- [ ] **Step 3: Implement `features/groups/components/mobile-companion-scanner.tsx` and `app/scan/[token]/page.tsx`**

Build `MobileCompanionScanner` using `shadcn/ui` (`Card`, `Badge`, `Button`, `Input`):
- Loads `BarcodeDetector` dynamically from `"barcode-detector/ponyfill"` (`formats: ["code_128", "code_39", "codabar", "ean_13", "qr_code"]`) so both Android Chrome and iPhone Safari decode 1D barcodes smoothly.
- Requests `facingMode: { ideal: "environment" }`, `width: { ideal: 1920 }`, `height: { ideal: 1080 }`, and applies continuous focus where supported; provides Torch/Flashlight toggle (`track.applyConstraints({ advanced: [{ torch: true }] })`) and manual barcode entry fallback input.
- Connects to `/api/scanner/session/${encodeURIComponent(token)}/stream` (plus 1.5s `/state` fallback polling while paused) so when the desktop operator finishes `QuickCreateMemberDialog`, the phone automatically transitions from `"paused_for_registration"` back to `"active"` and resumes scanning.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/features/groups/mobile-companion-scanner.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add features/groups/components/mobile-companion-scanner.tsx app/scan/[token]/page.tsx tests/features/groups/mobile-companion-scanner.test.tsx
git commit -m "feat(scanner): build mobile companion 1D barcode scanner UI for Android and iPhone"
```

---

### Task 5: Desktop `ExpressCheckinBar` Pairing Dialog & Real-Time Missing-Member Trigger

**Files:**
- Create: `features/groups/components/pair-scanner-dialog.tsx`
- Modify: `features/groups/components/express-checkin-bar.tsx`
- Modify: `tests/features/groups/express-checkin-ui.test.tsx`

**Interfaces:**
- Consumes:
  - Task 2 `createScannerPairingSessionAction`, `resumeScannerPairingSessionAction`, `closeScannerPairingSessionAction`
- Produces:
  - `PairScannerDialog` component (`shadcn/ui` `Dialog`) displaying the SVG pairing QR code, live connection status (`waiting_for_phone` | `active` | `paused_for_registration`), recent scanned items, copyable pairing link, and disconnect action.
  - Updated `ExpressCheckinBar` with the **"মোবাইল স্ক্যানার"** button, live SSE/polling subscription when paired, automatic `router.refresh()` on `scan_added`, automatic opening of `QuickCreateMemberDialog` pre-filled with `pendingAnsarId` on `scan_not_found`, and automatic call to `resumeScannerPairingSessionAction` when `QuickCreateMemberDialog` saves or closes.

- [ ] **Step 1: Update `tests/features/groups/express-checkin-ui.test.tsx` with failing assertion for the mobile scanner trigger**

```typescript
// In tests/features/groups/express-checkin-ui.test.tsx:
it("renders ExpressCheckinBar with mobile companion scanner pairing button when canManage is true", () => {
  const html = renderToString(<ExpressCheckinBar groupId="g1" canManage={true} />);
  expect(html).toContain("মোবাইল স্ক্যানার");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/features/groups/express-checkin-ui.test.tsx`
Expected: FAIL (`"মোবাইল স্ক্যানার"` not found in rendered output).

- [ ] **Step 3: Implement `features/groups/components/pair-scanner-dialog.tsx` and wire `features/groups/components/express-checkin-bar.tsx`**

In `ExpressCheckinBar`:
- Add **"মোবাইল স্ক্যানার"** button (`Smartphone` / `QrCode` icon, pulsing emerald indicator when connected).
- Subscribe to `/api/scanner/session/${encodeURIComponent(activeToken)}/stream` (and 1.5s fallback poll):
  - When a new `scan_added` event arrives, show `toast.success(...)` and call `router.refresh()` + `onMemberAdded?.()`.
  - When status becomes `paused_for_registration` with `pendingAnsarId`, close `PairScannerDialog` if open, set `searchedNotFoundId(session.pendingAnsarId)`, and set `quickCreateOpen(true)` so `QuickCreateMemberDialog` pops open on the desktop screen with the scanned barcode (`ACFPD50352M`) pre-filled.
  - When `QuickCreateMemberDialog` closes (`onOpenChange(false)`) or succeeds (`onSuccess`), if `activeToken` is present, call `resumeScannerPairingSessionAction({ token: activeToken, reason })` so the phone scanner unlocks automatically.

- [ ] **Step 4: Run full test suite, typecheck, and `trail build`**

Run: `pnpm test && pnpm typecheck && trail build`
Expected: All unit/feature tests pass, zero TypeScript errors, `.trail/cache/` updated.

- [ ] **Step 5: Update `progress-tracker.md` and commit**

```bash
git add features/groups/components/pair-scanner-dialog.tsx features/groups/components/express-checkin-bar.tsx tests/features/groups/express-checkin-ui.test.tsx progress-tracker.md .trail/
git commit -m "feat(groups): integrate wireless mobile companion barcode scanner into ExpressCheckinBar"
```
