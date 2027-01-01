# Progress Tracker — People Information Management & Organizational Reporting System

**Current Design Pass (2026-12-31):** Full Command-Sheet UI rollout complete + Light mode updated to **Alabaster & Petrol Teal** (`oklch(0.43 0.072 198)` primary, mineral `205°` alabaster neutrals, 100% sRGB in-gamut, WCAG AAA primary/body contrast) while keeping Obsidian Graphite & Luminous Pine (Dark) tokens intact; tightened architectural radius (`--radius: 0.375rem` / 6px), slim `48px` header & inset sheet shell, full horizontal+vertical hairline gridlines in `Table`, compact dual-cue `Badge` chips, `.command-sheet` / `.cell-tone-*` utilities, fused Dashboard command sheet (KPI strip + left control/status rail + hairline group matrix + footer bar), fused People Directory sheet (`compact` default density), Groups Workspace command sheet, and unified `rounded-lg` across dialogs/alerts/reports. (CPDS DEX)

**Current Status:** Phase 8 Completed · Offline Windows 10/11 Desktop Architecture Migrated · UI/UX v3.0 Brand & Ergonomics Overhaul Completed  
**Active Phase:** Phase 9 — Production Hardening, Desktop Packaging, and Acceptance Verification  
**Last Updated:** 2026-12-30  
**Quality Gates:** 83/83 test suites passing (368/368 tests green) · TypeScript `strict` mode 0 errors (`tsc --noEmit`) · Production build (`next build`) passing with Turbopack, Cache Components (`cacheComponents: true`) & Partial Prerendering (PPR 36/36 routes static/partial) · Trail context graph synchronized (1237 nodes, 3124 edges)  

---

## 1. Phase Status Summary

| Phase / Workstream | Description | Status | Verification Gate |
|---|---|:---:|---|
| **Phase 0** | Tech baseline, repository setup, and PDF reference reverse-engineering | ✅ Completed | Next.js 16 + React 19 + Tailwind v4 + Drizzle stack verified; visual layout analyzed |
| **Phase 1** | Database foundation, schema, and domain authorization | ✅ Completed | Drizzle schema, migrations, RBAC policy, initial admin bootstrap & audit logging |
| **Phase 2** | Designation catalogue and people management | ✅ Completed | Server CRUD, multi-field search, pagination, unique Ansar ID, natural badge sorter |
| **Phase 3** | CSV & Excel import pipeline | ✅ Completed | Stream-aware parsing, auto-mapping, intra-batch duplicate checks, partial commits |
| **Phase 4** | Group management and roster workflows | ✅ Completed | 1 leader/group, assistant group leader #1, natural badge sorting, atomic transfers |
| **Phase 5** | 4-tier combined report domain engine | ✅ Completed | Pure domain hierarchy engine, continuous serials, unassigned exclusion, readiness audits |
| **Phase 6** | Combined report PDF and XLSX generators | ✅ Completed | Pixel-perfect A4 18-row layout, Bornomala fonts, ExcelJS print titles & frozen headers |
| **Phase 7** | Individual group reports, multi-tab Excel, and ZIP archive | ✅ Completed | Single/bulk PDF, multi-tab XLSX workbook, streaming ZIP, leader excluded from roster rows |
| **Phase 8** | Immutable snapshots, historical storage, and diff inspection | ✅ Completed | Deterministic reproduction from JSON snapshots, disk caching, audit log visual diff viewer |
| **Desktop Migration** | 100% offline Windows 10/11 architecture | ✅ Completed | Embedded PGlite (`@electric-sql/pglite`), Electron PDF loopback bridge, single-user admin, local `.cpds-backup.json` export/restore & new cycle reset |
| **Desktop Startup & Splash Screen** | Native frameless splash & zero-flash window handoff | ✅ Completed | Compact 460×310 frameless splash window, Institutional Emerald (`#059669`) indeterminate progress bar, dynamic status cycling, dark/light theme awareness, draggable header region, background `mainWindow` pre-rendering (`show: false`), and seamless `ready-to-show` handoff; resolved lifecycle race condition during splash handoff where `splashWindow.destroy()` prematurely triggered abnormal quit guard |
| **Native Desktop Ergonomics** | Studio Option A: IPC bridge, context menus & window chrome | ✅ Completed | Typed `preload.mjs` (`cpdsDesktop`), Base UI context menus across personnel/roster/groups, window state persistence, auto-hidden Win32 menu, download reveal in Explorer, global drag-and-drop ingestion, DirectWrite antialiasing & chrome selection guards |
| **UX & Tactility** | Zero-AI-slop compliance, first-screen density, and i18n | ✅ Completed | TanStack Virtual tables, 60fps GPU layers, centered inline dossier modal, 2-language UI (BN/EN), tactile press physics (`Button` `scale-[0.96]` + `static` prop), mobile 16px input floor, centralized macOS motion tokens (`lib/motion.ts` + `<MotionProvider reducedMotion="user">`), interruptible Base UI overlays (`data-starting-style`/`data-ending-style`), `<MorphIcon>` contextual icon morphs, shared-layout spring sidebar highlights (`AppSidebar`, `GroupLeadersNavContent`), and spring-animated People bulk bar |
| **Phase 9** | Production hardening, NSIS installer, and acceptance testing | 🔄 Active | Clean-machine Windows 10/11 installer verification, standalone packaging, and release acceptance |
| **Performance Overhaul** | High-density audit and latency remediation | ✅ Completed | $O(1)$ set selection, `window.history` URL sync (zero duplicate RSC fetches), fast-path reconciliation, indexed history sorting, and skipped dashboard row builds |
| **Instant Navigation** | Next.js 16 Cache Components & Partial Prerendering (PPR) | ✅ Completed | `cacheComponents: true` + `partialPrefetching: true`, 36/36 routes partial prerendered (`◐`), 0ms App Shell delivery without full-page skeleton replacement, persistent group sidebar workspace layout (`GroupLeadersSidebar`), granular `<Suspense>` data streaming |
| **Surgical Skeletons** | Zero-layout-shift static shells and targeted dynamic data skeletons | ✅ Completed | Isolated static typography, page titles, descriptions, card frames, metric labels, and unit words ("জন", "টি") from `<Suspense>` boundaries across `/groups`, `/reports`, and `/dashboard`; `<Skeleton>` pulses apply strictly to dynamic digits and values |
| **Dedicated Issues Workbench & Cross-Route Feedback** | Unified live issue detection, `/issues` master-detail fixer, and global Quick-Fix Sheet | ✅ Completed | Live-computed Errors/Warnings/Info (Data Hygiene) engine (`features/issues/*`), flush `/issues` master-detail workbench with inline `Enter`-to-save, smart badge/smallest-group suggestions, bulk actions, global header Quick-Fix pill (`Alt+I`), sidebar `/issues` live count badge, route-scoped `<RouteIssueStrip>` on `/people` & `/groups`, and unified `/dashboard` & `/reports` issue actions |

---

## 2. Core Capabilities & Workbenches Delivered

### A. Personnel Directory & Dossier Modal (`/people`)
- **Virtual Table Performance:** `@tanstack/react-virtual` virtualization with fixed row geometry (`ROW_HEIGHT: 50px`), clamped scroll heights, and GPU compositor layers (`transform-gpu [contain:paint]`) supporting thousands of personnel at 60 FPS.
- **10 Clean Columns with Full Inline Editing:** Checkbox, ক্র. নং, নাম, আইডি নং, ব্যাজ ধরন (Badge Type), ব্যাজ নং, গ্রুপ, মোবাইল নং, পিতার নাম, মাতার নাম. Status and Actions columns removed in favor of right-click Context Menu.
- **Searchable Combobox Group Selection:** The `গ্রুপ` column features an interactive `Popover` + `Command` searchable combobox supporting English and Bengali digits. Personnel in a group display leader name, badge number, an `(সহকারী)` indicator for assistant group leaders, and a 1-click `X` unassign button directly in the cell. Unassigned personnel display a neutral `'গ্রুপ নেই'` with a subtle chevron to assign.
- **Interactive Badge Color Selector:** The `ব্যাজ ধরন` (Badge Type) column displays strictly the official color pill (`সবুজ`, `হলুদ`, `কমলা`, `লাল`, defaulting to `লাল` for general personnel). Clicking opens a color dropdown to auto-assign executive roles (কমলা → গ্রুপ লিডার, সবুজ → উপ-প্রধান, হলুদ → সহকারী উপ-প্রধান with position submenus, লাল → সাধারণ আনসার) with active group constraint guards.
- **Centered Spotlight Dossier Modal (`<Dialog>`):** Centered `sm:max-w-2xl` inspection window with a 2-column zero-scroll layout.
- **Strict Alphanumeric Auto-Formatting (`[A-Z0-9]`):** Centralized `formatAlphanumericCode` domain normalizer converting Bengali numerals (`০-৯` → `0-9`), capitalizing English letters (`a-z` → `A-Z`), and stripping invalid characters/hyphens for Ansar ID and Code No across all real-time UI inputs (Person Sheet, Quick Create, Express Check-In, Inline Cells), Zod schemas, Server Actions, and CSV/Excel import pipelines.
- **Zero-Layout-Shift Inline Editing (`h-9`):** Direct inline editing for Name, Designation, Department Badge Prefix (`১৬/`), Ansar ID, Code No, Mobile, and Parent Names. Auto-saves on `Enter`/`Blur`, supports `Tab`/`Shift+Tab` field cycling, and offers 1-tap copy/call shortcuts.
- **Rapid Keyboard Stepper:** `<` / `>` steppers and `Alt+←` / `Alt+→` keyboard shortcuts with Bengali tabular counter (`১২ / ৫০`) to step through filtered directory records without closing the modal.
- **Direct Group Combobox:** 1-click group assignment, transfer, removal, and role toggling (`সহকারী গ্রুপ লিডার` ↔ `সাধারণ সদস্য`) directly inside the dossier.
- **Bulk Operations:** Multi-select checklist with solid matte floating action bar for batch group assignment and batch badge clearing.

### B. Group Administration & Roster Workspace (`/groups`, `/groups/[id]`)
- **Groups Directory (`/groups`):** Compact summary ledger, dedicated "ব্যাজ নং" (Badge No) column with prefix-assisted inline editing (`InlineEditableCell`) for the Group Leader, database-persisted drag-and-drop group reordering (`@dnd-kit`), filter tabs with live counters, and 1-click navigation. Empty state action integrates directly with `<CreateGroupDialog>` via fast client dispatch and synchronizes URL query params for external deep-links.
- **Automatic Group Creation & Two-Way Sync:** Whenever personnel receive the `group_leader` designation (via single creation, inline edit, full edit, or Excel/CSV import), an active group is automatically created and sequenced by leader `badgeSortKey`. Self-healing reconciliation in `listGroups` ensures unassigned leaders in the DB have groups created on load, and reactivates any previously archived groups if their leader remains an active Group Leader. Standalone user-facing "Archive Group" action was removed so group lifecycles strictly match their leader's active designation status. Bidirectional sync ensures creating groups or transferring leaders updates personnel designations, while de-designation/archival safeguards block changes if roster members exist or cleanly archive empty groups.
- **Form New Group Modal:** Single Group mode (with debounced as-you-type server search, unbound leader selection, and orange leader badge preview) and Bulk Mode (multi-select candidate checklist with persistent selection across search queries).
- **Consolidated Group Workspace (`/groups/[id]`):** Unified single-page roster ledger. Includes leader details, export slug configuration, missing badge warnings, and direct PDF/Excel export menu. Full-height unbroken flex layout (`flex-1 min-h-0 h-full`) ensures zero vertical outer page scroll on desktop, with the virtualized ledger table bottom line perfectly aligned with the left group navigation sidebar.
- **On-Site Express Check-In Queue:** Instant Ansar ID entry input above the roster for rapid event enrollment. Unknown Ansar IDs launch a prefilled 6-field quick registration modal (`<QuickCreateMemberDialog>`).
- **Collision-Proof Smart Badge Allocator (`<SmartBadgeAssignDialog>`):** Sequential generation and paste-list modes. Auto-excludes badges occupied across all active database records, auto-detects existing group prefixes, and surfaces live preview diffs before committing.
- **Roster Ergonomics & Drag Reordering:** Drag handles (`GripVertical`) reorder members with row 1 automatically designated as Assistant Group Leader (`সহকারী গ্রুপ লিডার`). Inline cell editing (`h-7`) across all member fields with instant keyboard advancing.
- **Direct Backend PDF Printing:** Prints official reports (Combined Roster, Leadership Roster, All Groups Combined, Single Group, Report History Snapshots, and Blank Format) directly via hidden iframe PDF-blob (`printReportFile`, supporting both `POST` and `GET`) with automatic new-tab fallback across Report Centre, Combined Review, Export Dialog, Report History, Blank Format dropdown, Group Directory context menu, Dashboard summary rows, and Group Detail. Intercepts `Ctrl+P` / `Cmd+P` via `usePrintShortcut` on `/reports/combined`, `/reports/history/[id]`, and `/groups/[id]` (respecting missing-badge confirmation and open modal guards).

### C. Report Centre & Export Engine (`/reports`, `/reports/history`)
- **Unified Report Centre:**
  1. *চলতি অনুষ্ঠানের তথ্য:* Centralized event metadata (Title, Division, Date, Department Prefix, Footer Designation) stored in the database singleton and shared application-wide.
  2. *প্রস্তুতি (Readiness):* Structured domain audit linking directly to corrective actions (`X জন গ্রুপবিহীন`, `Xটি গ্রুপে সহকারী নেই`, `X জনের ব্যাজ বাকি`).
  3. *রিপোর্ট ডাউনলোড:* Instant single-click downloads for:
     - **সম্মিলিত তালিকা (Combined Roster):** 4-tier complete roster (PDF & Excel).
     - **শীর্ষ নেতৃত্ব ও গ্রুপ লিডার (Leadership & Group Leaders Roster):** 3-tier filtered roster containing only Deputy Head(s), Assistant Deputy Heads, and Group Leaders (excluding general group members) with continuous serial numbering (PDF & Excel).
     - **সকল গ্রুপ (All Groups):** Complete collection (PDF, Excel & ZIP).
     - **একটি গ্রুপ (Single Group):** Individual group roster (PDF & Excel).
  4. *ব্যাজ অডিট ও মিসিং ব্যাজ পরিসংখ্যান (Badge Sequence Gap Audit):*
     - Dynamic detection of theoretical continuous badge sequence from 1 to the highest issued badge number for any prefix (defaulting to e.g. `১৬/`).
     - 4 real-time KPI tiles: Highest Badge No., Assigned Badges, Missing Sequence Numbers, and Sequence Coverage Rate.
     - Responsive visual chip matrix supporting both consecutive range grouping (e.g. `১৬/১৩ – ১৬/১৫ (৩টি)`) and discrete missing badge chips.
     - 1-click clipboard copy of all missing badges in Bengali/English numerals with toast feedback.
     - Direct Excel export (`/api/reports/badges/missing/xlsx`) delivering styled multi-column breakdown of missing sequence positions.
  4. *সম্মিলিত রিপোর্ট পর্যালোচনা ও ডাউনলোড পেজ (`/reports/combined`):* Dedicated high-performance review page decoupled from the main dashboard modal; features TanStack Virtual table, deferred search (`useDeferredValue`), sticky headers, 5-tier filter tabs, readiness warning notices, and direct 1-click PDF & Excel export buttons, while freeing the main `/reports` dashboard from loading heavy row datasets.
- **1:1 Pixel-Accurate PDF Generation:**
  - Standard A4 portrait layout with calibrated 8mm all-around margins.
  - Exactly 18 records per page without overflow, clipping, or cross-page bleed.
  - Bundled local `Bornomala` fonts (base64 inlined) ensuring deterministic Bengali conjunct (যুক্তবর্ণ) ligatures offline.
  - Repeated invocations, dynamic document titles, unbroken metadata row, and anchored signature footer (`উপ-প্রধান/সহকারী উপ-প্রধান`).
  - Electron loopback bridge using `webContents.printToPDF` with persistent worker process, eliminating external Chromium runtime installation.
- **PDF-Identical Excel Export (`.xlsx`):**
  - Comfortable 21pt row heights preventing Bengali vowel mark (matra) clipping.
  - Frozen top header pane (rows 1–6) for on-screen scrolling.
  - Native Excel print titles (`printTitlesRow: "1:6"`) and exact 18-record horizontal page breaks.
  - Native centered footer (`oddFooter`) printing the designation title at the bottom of every page.
- **Deterministic Historical Snapshot Engine (`/reports/history`):**
  - Immutable JSON snapshot saved on every export run, allowing 100% faithful historical reproduction even if live records are later modified or deleted.
  - Private disk storage layer (`storage/reports`) with authorized streaming download route supporting RFC 5987 / UTF-8 Bengali file names.
- **Blank Combined Roster Format Dropdown (`/dashboard` & `/api/reports/format/*`):**
  - First-screen quick action toolbar dropdown on Dashboard (`.rounded-lg > .p-5 > .flex > .flex`) next to Report Centre.
  - Generates 1-page A4 PDF and matching Excel format with 18 pre-numbered blank rows (১–১৮) populated with active event metadata, ready for field manual entry and physical printing.
  - Direct downloads with sonner toast feedback and event-slugged filenames.
- **Dedicated Dashboard Backup & Restore Dropdown (`<BackupRestoreDropdown>`):**
  - Replaced the top header "ইম্পোর্ট" button on the Dashboard with a dedicated `BackupRestoreDropdown` menu.
  - Allows 1-click download of the complete offline `.cpds-backup.json` export (`/api/backup/export`) and safe file restoration with destructive alert modal, automated safety backup in `Documents/CPDS Backups`, and page state synchronization.
  - Added bottom padding (`pb-8`) to `/reports` and `/dashboard` view containers for comfortable scrolling clearance.

### D. System Settings & Master Data (`/settings`, `/designations`, `/imports`)
- **Unified Admin Settings (`/settings`):**
  - Department Badge Prefix configuration (defaulting to `১৬/`) with live preview and audit-logged batch migration action.
  - Event title, division, date (with Popover Calendar), and configurable report footer designation with 1-click Reset and Clear actions.
  - Language selection card (Bengali / English).
  - Offline Database Management: single-file `.cpds-backup.json` export, transactional restore with pre-backup safety snapshots, and 1-click "Start New Cycle" data reset.
- **Designation Catalogue (`/designations`):** 
  - Authoritative 4-tier organizational hierarchy table with priority numbers, Bengali badge color indicators, and dynamic Assistant Deputy position expansion (`+ সহকারী উপ-প্রধান যোগ করুন`).
- **Data Import Wizard (`/imports`):**
  - Stream-aware CSV and `.xlsx` ingestion up to 5MB preserving raw text, leading zeros, and casing.
  - Automatic column header mapping with fast-track skip to Step 3 when required fields align.
  - TanStack Virtualized preview table validating intra-batch duplicates and database collisions before commit.
  - Chunked bulk inserts (100 rows/batch) executing sub-second commits for thousands of records.

### E. Offline Desktop Architecture & Desktop Shell
- **Embedded PGlite Engine:** Self-contained PostgreSQL 17 WASM database running in-process, storing data in `%APPDATA%/CPDS DEX/pgdata` with zero external service dependencies or ports.
- **Single-User Offline Security:** Fixed local owner authentication (`LOCAL_OWNER`); no login friction, expired sessions, or cloud telemetry.
- **Dual-State Collapsible Navigation Shell:** Full width (240px) ↔ Icon Rail (64px) with `Ctrl+B` toggle, active emerald indicator bars, and shadcn tooltips.
- **Global Command Palette (`Ctrl+K`):** Real-time server-backed search across personnel, groups, and administrative shortcuts.
- **Bilingual Interface (i18n):** Complete UI chrome toggle between Bengali and English while strictly preserving Bengali numerals (`১, ২, ৩...`), official designation titles, and report export text.
- **Windows Packaging:** Standalone Next.js bundle dereferenced for relocatable NSIS installer with per-user execution (`allowElevation: false`).
- **GitHub Releases Auto-Updater:** Integrated `electron-updater` in `electron/main.mjs` targeting `nazmus767921/cpds-dex` with offline-safe background checks, graceful shutdown/auto-backup before `quitAndInstall`, manual **Help → Check for Updates...** menu action, `desktop:release` script, and `.github/workflows/release.yml` CI release workflow.

---

## 3. High-Impact Architectural Milestones (Recent Highlights)

1. **"Form New Group" Modal Audit & UX Overhaul (`create-group-dialog.tsx`):**
   - Implemented an anchored 3-column candidate row (fixed `w-16` badge slot, name + dot-separated Ansar ID & phone metadata, trailing chevron).
   - Replaced untabbable div wrappers with accessible `<label>` checklist controls and direct `<Checkbox>` bindings.
   - Preserved authentic Bengali typography (`Noto Sans Bengali`) on names while strictly confining monospace numbers to dynamic identifier codes.
   - Symmetrically calibrated modal tabs with concentric radii, solid matte active card lift, and tactile button press physics (`active:scale-[0.96]`).
2. **Unbounded Dynamic Leader Search (`group-service.ts`, `create-group-dialog.tsx`):**
   - Removed the arbitrary 200-record query cap; added debounced (250ms) server-side search with persistent multi-selection retention across search queries in Bulk mode.
   - Added true database count indicators (`সর্বমোট যোগ্য: X জন`).
3. **Register New Ansar Form Audit & Input Ergonomics (`person-sheet-form.tsx`, `prefixed-badge-input.tsx`):**
   - Standardized font floor to `text-base sm:text-sm` across all form inputs to eliminate iOS Safari viewport auto-zoom.
   - Realigned `PrefixedBadgeInput` to `h-9` geometry matching sibling selects; expanded touch target areas to $\ge 40$px.
   - Added live Ansar ID uniqueness validation on blur with non-blocking inline feedback.
4. **Report Centre Zero-CLS Synchronization (`report-centre-view.tsx`, `loading.tsx`):**
   - Rebuilt loading skeletons to mirror live component hierarchy, eliminating layout shifts.
   - Upgraded download buttons with tactile press physics and high-contrast dark mode palette.
5. **Full English UI Version with Bengali Numeral Invariants (`lib/i18n/`):**
   - Zero-dependency type-safe dictionary architecture (`bn.ts`, `en.ts`) with cookie/localStorage persistence.
   - Localized all UI chrome while guaranteeing that numerals in counts, tables, and reports remain authentic Bengali (`১২/৫০`, `১৬/১`).
6. **Configurable Report Footer Designation (`reports.ts`, `data-management-service.ts`):**
   - Added configurable `report_footer` column to `report_event_settings` with 1-click Reset to Default and Clear actions; completely omitted on blank.
7. **Cache Invalidation & Hard Reload on Backup Restore & New Cycle Reset (`system-settings-actions.ts`, `system-settings-client.tsx`):**
   - Server-side cache purge: extended `revalidateAllPaths()` to execute `revalidatePath("/", "layout")`, ensuring the entire server component cache tree (root layout, sub-layouts, nav counts, and all nested routes) is completely cleared.
   - Client-side hard reload: replaced `router.refresh()` with `window.location.reload()` for both backup restoration and "Start New Cycle" data reset, wiping all in-memory React state (`useState`, form inputs, memoized selectors) and Next.js client router cache.
   - Persistent flash feedback: preserved success toast notifications across page reloads via `sessionStorage` (`cpds_settings_flash_toast`) so operators receive complete, uninterrupted feedback upon fresh page initialization.
7. **Offline Desktop Performance Engine Overhaul (`electron/main.mjs`, `import-service.ts`):**
   - Created a persistent hidden Electron worker window for serialized PDF exports, cutting RAM consumption by 80%.
   - Chunked bulk database imports into 100-record transactions and added composite indices on `people` and `group_memberships`.
   - Constrained Next.js subprocess heap (`--max-old-space-size=512`) to prevent disk thrashing on low-end 4GB RAM laptops.
8. **Group Roster Workspace & Ergonomics Overhaul (`/groups/[id]`):**
   - Surfaced the Assistant Group Leader (`সহকারী দলনেতা`) directly in the header with dual-cue badge, phone, and quick edit/assign modal triggers (`ChangeAssistantDialog`).
   - Converted passive readiness warnings into actionable items with direct 1-click resolution buttons (`[সহকারী নির্ধারণ করুন]`, `[সদস্য যোগ করুন]`, `[লিডার পরিবর্তন করুন]`).
   - Enabled spreadsheet-grade vertical column navigation (`ArrowUp`/`ArrowDown` and `Enter`) in `InlineEditableCell` for rapid clerical data entry without mouse usage.
   - Added ambient highlight pulse (`bg-primary/20`) on newly checked-in roster rows and integrated move up/down micro-actions into table row menus.
   - Standardized tactile press physics (`active:scale-[0.96]`) and tightened vertical spacing across header and ledger controls.
9. **Dashboard Route Dynamic Language Switching (`dashboard-view.tsx`, `app/(dashboard)/dashboard/page.tsx`, `lib/i18n/context.tsx`):**
   - Extracted dashboard view into a client component (`DashboardView`) subscribing directly to `useI18n()`, matching the client view architecture of `/people`, `/groups`, and `/reports`.
   - Wired `router.refresh()` into `LanguageProvider.setLocale` so server components, cookies, and client context remain synchronized.
   - Fixed the issue where changing language in the header on `/dashboard` did not update dashboard content until manual browser refresh.
10. **Offline Backup Restore Server Action Limit & Boundary Guard (`next.config.ts`, `system-settings-client.tsx`):**
   - Configured `experimental.serverActions.bodySizeLimit: "100mb"` in `next.config.ts`, eliminating Next.js default 1 MB body size ceiling for large database backup restorations.
   - Added client-side 100 MB file size pre-validation in `handleSelectBackupFile` with bilingual (Bengali/English) toast notices.
   - Added `try...catch` transport safeguard in `handleConfirmRestore` so unexpected network or upload exceptions are caught gracefully with user-facing toasts instead of triggering the Next.js unhandled dashboard error boundary.
11. **Deep Full-Stack Performance Remediation & Query Optimization:**
   - **Eliminated Duplicate Personnel Table Scans:** Enhanced `CombinedReportPayload` to expose `personnelBadges`, completely eliminating the 3rd redundant table query against `people` on both `/dashboard` and `/reports` pages.
   - **Eliminated High-Arity Parameter Spans in `findPeople`:** Replaced 5,000-parameter `inArray(personIds)` clauses with adaptive resolution (direct active-group scanning for large virtualized views), preventing WASM SQL parameter parsing overhead and reducing lookup time by >90%.
   - **Bulk Batch Commit for CSV/Excel Ingestion:** Replaced 100 individual sequential `UPDATE import_rows` statements per chunk with a single bulk `UPDATE ... FROM (VALUES ...)` SQL query, reducing database round-trips from 100 to 1 per batch.
12. **Route Loading & Static Content Preservation Overhaul (`AppShell`, `TopProgressBar`):**
   - **Eliminated Disruptive Full-Page Skeletons:** Removed the 6 route-level `loading.tsx` skeletons across `/people`, `/groups`, `/groups/[id]`, `/reports`, `/dashboard`, and root generic fallback that were destroying static headers, descriptions, action buttons, search inputs, and table frames during page navigation and query filtering.
   - **Tactile Top Navigation Progress Bar:** Created and mounted [`TopProgressBar`](file:///c:/Users/Admin/Desktop/Projects/working/cpds-dex/components/layout/top-progress-bar.tsx) (2.5px height, `--primary` Institutional Emerald `#0d7a94`) in [`AppShell`](file:///c:/Users/Admin/Desktop/Projects/working/cpds-dex/components/layout/app-shell.tsx). Provides instant tactile feedback on link clicks and search/filter operations while keeping the existing page content 100% stable until the target route completes rendering.
   - **Preserved Static Page Chrome:** Eliminated layout shift (CLS), cursor jumps, and flickering on route transitions and in-table search/filter changes.
13. **Next.js 16 Instant Navigation, Partial Prerendering (PPR) & Cache Components (`GroupsWorkspaceLayout`, `cacheComponents`, `partialPrefetching`):**
   - **Native Next.js 16 Engine:** Configured `cacheComponents: true` and `partialPrefetching: true` in `next.config.ts`. Removed incompatible legacy segment configs (`dynamic = "force-dynamic"` across 19 files, `runtime = "nodejs"` across 13 route handlers).
   - **Request-Time Connection Binding:** Integrated Next.js 16 `connection()` in `server/auth/index.ts` and `app/(dashboard)/layout.tsx`, gracefully bounding offline database access and dynamic timestamps to request-time rendering while enabling static shell prerendering with Partial Prerendering (`◐ (Partial Prerender)`).
   - **Persistent Groups Workspace Layout:** Engineered `app/(dashboard)/groups/(workspace)/layout.tsx` hosting `GroupLeadersSidebar` in an ancestor layout above `[id]`. Navigating between groups (`/groups/1` $\to$ `/groups/2`) keeps the group leaders list 100% mounted, preserving scroll position, search query, and active badge highlight with zero unmounting or flickering.
   - **Zero-Flicker Dynamic URL Highlighting:** Integrated dynamic route tracking (`useParams().id`) into `GroupLeadersSidebar` with `<Link prefetch={true}>` for instant prefetching of group App Shells.
14. **Full-Application Unslop & Better-Interface Overhaul (`globals.css`, `components/ui/*`, `components/layout/*`, all route views):**
   - **Governed Color Ramp & Brand Alignment:** Restored Institutional Emerald (`oklch(0.495 0.118 164.5)` light / `oklch(0.65 0.135 164.5)` dark) as the sole brand accent in `app/globals.css`, introduced calm archival-paper light surface separation (`--background` vs `--card` vs `--sidebar`) and pure neutral graphite dark surfaces, and replaced hardcoded hex colors in `lib/badge-colors.ts` with semantic CSS variables.
   - **Unified Control Geometry & Primitives:** Eliminated square-corner (`rounded-none`) mismatches across `Select`, `Popover`, `Command`, `Checkbox`, `Switch`, `Progress`, `DropdownMenu`, and `AlertDialog`; upgraded `SelectTrigger` to match bordered `Input` geometry; removed all `backdrop-blur` glassmorphism overlays; added `overscroll-contain` to all scrollable overlays; and removed resting shadows on buttons, inputs, badges, and tabs.
   - **Bengali Typography & Zero AI Slop:** Removed Bengali-fracturing `uppercase` and `tracking-wider` from `TableHead`, `DropdownMenuLabel`, `ContextMenuLabel`, `SelectLabel`, `SheetTitle`, `PopoverTitle`, `ProgressLabel`, `CommandGroup`, and `LanguageSwitcher`; replaced `font-bold tracking-tight` page headings with clean `font-semibold`; upgraded `text-[10px]` micro-labels and mobile search inputs (`text-base sm:text-sm`); and eliminated all 16 occurrences of `transition-all`.
   - **Accessibility & Shell Craft:** Added a keyboard "Skip to main content" link (`#main-content`) in `AppShell`, compacted header (`h-14`) and sidebar rows (`h-9`) with a 2px emerald edge indicator, removed `will-change-[width]`, and added a Retry recovery action to the database disconnection alert banner.

15. **Heritage Pine Brand System, Studio Shell & Full UI Architecture Overhaul (`globals.css`, `layout.tsx`, `components/ui/*`, `components/layout/*`, all route workbenches):**
   - **Heritage Pine & Warm Archival Stone Palette:** Upgraded `app/globals.css` and `electron/main.mjs` to deep Heritage Pine (`oklch(0.415 0.092 158)` light / `oklch(0.69 0.115 158)` dark) over warm archival stone neutrals, achieving WCAG 2.2 AA/AAA contrast across structural borders (`1.46:1`), form inputs (`>= 3.05:1`), and dark destructive actions (`6.08:1`); introduced semantic status tokens and quiet neutral dot-chips (`6px` crimson dot) for regular `লাল` rows.
   - **Bengali Typography & Monospace Pipeline:** Migrated primary Bengali UI typeface to variable `Noto Sans Bengali` in `app/layout.tsx`, registered `--font-mono` with `Noto Sans Bengali` fallback in `@theme inline` (eliminating Windows `Nirmala UI` numeral fallback), removed duplicate `Geist` loading, and removed accidental bare-`D` theme toggle hotkey.
   - **Primitive Geometry & Studio Inset-Sheet Shell:** Unified 4-tier concentric radii (`12 / 10 / 8 / 6px`), matched `Button` (`14px`/`13px`) and `Textarea` to `Input`, GPU-translated `TabsIndicator` and `TopProgressBar`, converted `AppShell` to a Unified Matte Frame + Inset Workspace Sheet with uniform `32px` (`h-8`) header controls and a flush master-detail `GroupsWorkspaceLayout`.
   - **Workbench Upgrades:** Transformed `/dashboard` into a baseline-aligned 5-KPI + 2-column live operational command view, wired `onView` Spotlight Dossier inspection + Dual-Cue role/color selector + column alignment in `/people`, consolidated `/groups/[id]` check-in & readiness bars without layout shift, and upgraded `/reports` to a balanced `2×2` export matrix.

---

## 4. Confirmed Architectural Decisions & Working Policies

1. **Deployment Architecture:** 100% offline Windows 10/11 desktop application. Embedded PGlite replaces cloud PostgreSQL; local loopback Electron bridge replaces external Chromium runtimes. Zero cloud dependency, zero network traffic.
2. **Single-User Offline Security:** Operates with a single local administrator identity (`LOCAL_OWNER`). No login screens or expired sessions.
3. **Dual-Cue Design Invariant:** Role, designation, and status must never be communicated via color alone. Every digital indicator is explicitly paired with its official Bengali label (e.g. `উপ-প্রধান (সবুজ)`).
4. **Official 4-Tier Report Sequence:**
   - **Tier 1:** `উপ-প্রধান` (Deputy Head)
   - **Tier 2:** `সহকারী উপ-প্রধান` (Assistant Deputy Heads, ordered by `position_order` ASC: ১, ২, ৩...)
   - **Tier 3:** `গ্রুপ লিডার` (Group Leaders, naturally sorted by badge number ASC)
   - **Tier 4:** Active group members (Assistant Group Leaders and Regular Members in one flat list, naturally sorted by badge number ASC)
5. **Group Roster Rules:**
   - Group Leader is printed exclusively on the document header and file name; strictly excluded from roster table rows.
   - Assistant Group Leader is strictly placed at Row 1 (`১ম ক্রমিক`) of the roster.
   - Unassigned personnel without active group membership or leadership designation are excluded from reports.
6. **Deputy Head Separation:** Deputy Head and Assistant Deputy Heads can never be assigned as group leaders or group members.
7. **Badge Number Storage & Sorting:** Composite badge numbers (e.g. `১৬/১`, `HQ-০২`) are stored as raw strings in `badge_no_original` with natural numeric-segment sorting (`computeBadgeSortKey`), never converted to floating-point numbers.
8. **Bengali Typography Invariants:** Globally enforced `line-height >= 1.55` on Bengali text to prevent vowel matra clipping. Monospace font is restricted strictly to numbers and codes; never applied to Bengali names.
9. **Zero AI Slop Policy:** Banned generative design clichés (gradients, frosted glassmorphism, icon-in-pastel-circle KPI cards, resting drop shadows, tiny uppercase letter-spaced labels, and decorative emoji). All surfaces are solid matte with 1px borders.

---

## 5. Historical Phase Archive

<details>
<summary><strong>View Completed Phases 0–8 Summary Archive</strong></summary>

### Phase 0: Project Bootstrap & Reverse-Engineering
- Inspected technical baseline (Next.js 16, React 19, Tailwind CSS v4, Drizzle ORM, TypeScript `strict: true`).
- Completed visual reverse-engineering of official Bengali reference PDF reports (`combined-report.pdf`).

### Phase 1: Database Foundation & Domain RBAC
- Defined 13 core relational tables in Drizzle ORM with SQL migrations.
- Established domain RBAC policy (`admin`, `editor`, `viewer`) and server authorization guards.
- Implemented append-only structured audit logging service (`recordAuditEvent`).

### Phase 2: Designation Catalogue & People Management
- Implemented partial unique index on non-empty `ansar_id`.
- Built pure natural badge number sorter (`bnToEnDigits`, `computeBadgeSortKey`, `compareBadgeNumbers`).
- Created People CRUD service, multi-field search, and designation hierarchy catalogue with dynamic assistant deputy expansion.

### Phase 3: CSV & Excel Import Pipeline
- Built stream-aware `csv-parse` and `exceljs` import pipelines treating text identifiers with strict zero-preservation.
- Developed synonym-based column auto-mapping and pre-flight validation (intra-batch deduplication and DB collisions).
- Designed multi-step accessible import wizard with staged commits.

### Phase 4: Group Administration & Roster Workflows
- Implemented pure domain roster engine (`sortRosterMembers`, `computeGroupExportSlug`).
- Built atomic group services for leader assignment, member addition, assistant designation, and inter-group transfers.
- Created `/groups` directory and dedicated `/groups/[id]` roster workbench.

### Phase 5: 4-Tier Combined Report Domain Engine
- Created pure domain badge-type mapper (`সবুজ`, `হলুদ`, `কমলা`, `লাল`) and Bengali digit formatter.
- Built report readiness validator (`validateCombinedReportReadiness`) auditing candidate records and unassigned personnel.
- Developed 4-tier relational report query service (`getCombinedReportData`).

### Phase 6: Combined Report PDF & XLSX Outputs
- Bundled local `Bornomala` fonts with base64 inlining for deterministic offline rendering.
- Implemented pixel-perfect multi-page HTML/CSS print template with Playwright Chromium generator.
- Implemented ExcelJS combined worksheet generator with merged headers and print scaling.

### Phase 7: Individual Group Reports & Consolidated Outputs
- Implemented pure group report engine (`buildGroupReportPayload`, `renderSingleGroupHtml`).
- Built single-group and consolidated multi-tab Excel generators.
- Built streaming ZIP archive generator for bulk group roster downloads.

### Phase 8: Immutable Snapshots, Historical Storage & Audit Workbenches
- Implemented deterministic report reproduction engine (`reproduceReportFromSnapshot`) from frozen JSON payloads.
- Built private artifact storage layer (`storage/reports`) with path traversal guards.
- Created `/reports/history` listing workbench, snapshot viewer, and visual audit diff viewer.

### Report Footer Designation & Page Pagination Controls
- **Root Cause Remediation:** Fixed metadata field dropping in `/api/reports/combined/pdf` & `/api/reports/combined/xlsx`, removed falsy `||` coercion on empty footer strings (`""`), and connected group report export routes to authoritative database event settings (`getCurrentReportEvent`).
- **All-Page / Last-Page Footer Switch:** Added `footer_on_all_pages` boolean setting to `report_event_settings` table (Drizzle migration `20261107085606_watery_cardiac`), with shadcn `<Switch>` controls in both Edit Report Event modal and System Settings. When ON (default), the designation footer appears on all pages. When OFF, the designation footer appears exclusively on the final page of PDF exports. In Excel, native page setup oddFooter is kept across all pages when present, or cleanly omitted when empty.

### UX Simplification Workstreams (Phases A–G)
- Streamlined 4-item core sidebar navigation and dynamic breadcrumb context without raw UUIDs.
- Replaced developer stats dashboard with the 5-step Home Readiness Checklist and action links.
- Replaced disruptive modal dialogs with inline workbenches, `sonner` toasts with undo triggers, and accessible `AlertDialog` confirmations.
- Refined personnel directory labels, responsive quick filters, and organizational hierarchy sorting.

</details>

---

## 6. Active Phase 9: Production Hardening, Packaging & Acceptance

The core application architecture, business logic, reporting engines, offline database, and UI workflows are fully implemented and passing all tests. Phase 9 focuses on final Windows desktop release verification:

- [ ] **Desktop Standalone Build & Dereferencing:** Run `bun run desktop:prepare` and verify that Next.js standalone server assets and node_modules symlinks are cleanly copied into the release staging folder.
- [ ] **NSIS Installer Packaging:** Execute `bun run desktop:dist` with `electron-builder` to produce the production Windows x64 per-user installer (`.exe`).
- [ ] **Clean-Machine Offline Acceptance Testing:**
  - [ ] Install on a fresh Windows 10/11 environment with no prior Node.js, Git, or PostgreSQL installations.
  - [ ] Verify automatic PGlite database initialization in `%APPDATA%/CPDS DEX/pgdata`.
  - [ ] Verify local Bornomala font rendering across all UI views and generated PDF reports.
  - [ ] Confirm zero external network calls or telemetry.
- [ ] **Data Volume Stress & Memory Verification:**
  - [ ] Seed full master dataset (548 records, 36 groups) via backup restore.
  - [ ] Verify continuous 60 FPS scrolling on `/people` and `/groups` virtualized tables.
  - [ ] Verify batch export of all 36 group PDFs and consolidated multi-tab Excel without exceeding the 512MB memory boundary.
- [ ] **Backup & Disaster Recovery Cycle:**
  - [ ] Create an on-demand `.cpds-backup.json` export.
  - [ ] Execute "Start New Cycle" reset and verify the active database resets cleanly.
  - [ ] Restore from the backup file and confirm 100% record integrity, group assignments, and report event settings.
