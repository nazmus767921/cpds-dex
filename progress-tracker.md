# Progress Tracker — People Information Management & Organizational Reporting System

**Current Status:** Phase 8 Completed  
**Next Phase:** Phase 9 — Production Hardening, Deployment, and Acceptance Testing  
**Last Updated:** 2026-11-06

---

## Recent Fixes
- **"Register New Ansar" Form Audit & Implementation via `/make-interfaces-feel-better` & `/design-taste-frontend` (`features/people/components/person-sheet-form.tsx`, `components/shared/prefixed-badge-input.tsx`, `features/groups/components/quick-create-member-dialog.tsx`, `features/people/services/people-service.ts`, `features/people/actions/people-actions.ts`):**
  - **iOS Safari Auto-Zoom Prevention (`text-base sm:text-sm`):** Standardized font floor to `text-base sm:text-sm` on all inputs across both `PersonSheetForm` and `QuickCreateMemberDialog` (`fullName`, `ansarId`, `codeNo`, `phone`, `motherName`, `fatherName`, `SelectTrigger`, `InputGroupInput`), preventing disorienting mobile browser viewport auto-zoom upon field focus.
  - **Zero-AI-Slop Monospace Eradication:** Replaced decorative `font-mono` on official identifier fields (`ansarId`, `codeNo`) with clean institutional tabular typography (`uppercase tabular-nums font-sans`).
  - **Live Duplicate Ansar ID Blur Validation:** Extended `checkDuplicateWarnings` and `getDuplicateWarningsAction` to validate `ansarId` against database uniqueness on blur, giving operators immediate non-blocking duplicate feedback before submitting uncommitted forms.
  - **Standardized `h-9` Input Geometry & Extended Hit Areas:** Realigned `PrefixedBadgeInput` from `h-10` to `h-9`, eliminating the 4px vertical baseline step with sibling `SelectTrigger` fields in the 2-column paired layout; extended custom format toggle button with `relative before:absolute before:-inset-1.5` for >= 40px touch hit area.
  - **Tactile Button Physics & Loading Spinners:** Added `active:scale-[0.96] transition-transform` to footer actions and combobox triggers; added animated `<Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />` to submit buttons during network latency.
  - **Concentric Dialog Corners & Bengali Typography:** Upgraded dialog containers to `rounded-lg sm:rounded-xl` for clean mobile edge concentricity; relaxed Bengali helper text to `leading-relaxed` (line-height >= 1.55) to prevent glyph crowding.
  - **Verification:** All 68 test files and 307 tests passing green; trail index refreshed.

- **Report Centre (`/reports`) Polish, Tactility & Zero-AI-Slop Compliance (`features/reports/components/report-centre-view.tsx`, `app/(dashboard)/reports/loading.tsx`):**
  - **Zero CLS Skeleton Synchronization:** Completely rebuilt `app/(dashboard)/reports/loading.tsx` to mirror the live layout (Header $\to$ Active Event Card $\to$ Readiness Strip $\to$ 3-Card Download Grid $\to$ History Table), eradicating the phantom 4-box KPI grid and eliminating Cumulative Layout Shift.
  - **Typographic Integrity on Bengali Glyphs:** Removed `uppercase tracking-wider` from section headings (`রিপোর্ট ডাউনলোড`) to preserve Bengali matras and conjunct glyphs; added `text-balance` to titles and `text-pretty` to description copy.
  - **Tactile Micro-Interactions & Button Physics:** Upgraded all download triggers (`PDF`, `Excel`, `ZIP`), preview buttons, and event settings triggers with `active:scale-[0.96] transition-transform` and combobox selector with `active:scale-[0.98]` for crisp click response.
  - **Accessible Dark Mode Palette:** Balanced hardcoded light icon colors (`text-rose-600`, `text-emerald-600`, `text-purple-600`) with high-contrast dark counterparts (`dark:text-rose-400`, `dark:text-emerald-400`, `dark:text-purple-400`).
  - **Surface Dignity & Shadow Eradication:** Removed artificial `shadow-xs` across cards, tables, and dropdown buttons in favor of solid matte `border border-border shadow-none`; standardized active event badge to `rounded-md font-semibold`.
  - **Verification:** All 18 report test suites (49 tests) passing green; project-wide `tsc --noEmit` passing with 0 errors.

- **Groups Directory (`/groups`) Polish & Zero-AI-Slop Compliance (`features/groups/components/group-directory-table.tsx`, `features/groups/components/create-group-dialog.tsx`, `app/(dashboard)/groups/page.tsx`, `app/(dashboard)/groups/loading.tsx`):**
  - **Reclaimed Vertical Table Height & Maximized Visible Rows:** Standardized row geometry (`ROW_HEIGHT: 52`, `HEADER_HEIGHT: 44`) and tightened vertical gaps (`gap-3 sm:gap-4` -> `gap-2 sm:gap-2.5`), expanding usable card height (`min-h-[440px] md:min-h-[540px]`) and revealing more group records on the initial screen without scrolling.
  - **Docked Compact Pagination Bar:** Removed bloated vertical padding and detached spacing (`pt-3 mt-auto py-2.5` -> `py-1.5 px-3 border-t border-border mt-0.5`), bringing pagination controls directly beneath the virtualized table with `h-7 text-xs` dropdown and page buttons.
  - **Anti-AI-Slop Filter Buttons & Badges:** Converted consumer-style `rounded-full` filter pill buttons and badges into institutional `rounded-md` buttons with tactile `active:scale-[0.96] transition-transform` micro-interactions and explicit `font-mono tabular-nums` counts.
  - **Subtle Surface & Honest State Indicators:** Removed artificial card drop-shadow (`shadow-xs` -> `shadow-none border border-border`); standardized unassigned assistant state from pill badge to `rounded-md font-medium` tag; added tactile click feedback to "New Group" modal triggers.
  - **Header Situational Summary & CLS Elimination:** Integrated dynamic summary badge (`মোট: Xটি গ্রুপ • Y জন সদস্য`) in the page title; aligned `app/(dashboard)/groups/loading.tsx` skeleton geometries (`rounded-md` filters, `h-11` header, `h-[52px]` rows) to eliminate cumulative layout shift (CLS).
  - **Verification:** All 7 test suites (45 tests) in `tests/features/groups` passing green; full project `tsc --noEmit` passing with 0 errors.

- **Personnel Directory (`/people`) Polish & Zero-AI-Slop Compliance (`features/people/components/people-directory-client.tsx`, `features/people/components/people-table.tsx`, `app/(dashboard)/people/loading.tsx`, `components/layout/app-shell.tsx`):**
  - **Expanded Table Height & Visible Rows:** Reclaimed ~60-70px of vertical space by tightening shell bottom padding (`pb-10 sm:pb-12` -> `pb-3 sm:pb-4`), outer directory gap (`gap-3 sm:gap-4` -> `gap-2 sm:gap-2.5`), and row geometry (`ROW_HEIGHT: 50`, `HEADER_HEIGHT: 44`), allowing **2 to 3 more rows** to be rendered simultaneously without page scrolling.
  - **Compact Pagination Bar Spacing:** Removed the artificial `mt-auto` gap above the pagination bar and streamlined padding (`py-1.5 px-3 border-t border-border mt-0.5`), docking it directly against the virtualized table with minimal top and bottom margins.
  - **Eradicated Glassmorphism in Bulk Action Bar:** Replaced `backdrop-blur`, semi-transparent `bg-card/95`, and `shadow-lg` on the floating bulk action bar with a 100% solid matte `bg-card border-border shadow-md` container.
  - **Standardized Filter Geometry:** Converted consumer-style `rounded-full` filter pill buttons and popovers into institutional `rounded-md` buttons matching system border tokens (`--radius: 0.625rem`), backed by tactile `active:scale-[0.96] transition-transform` press feedback.
  - **Typography & Alignment Guards:** Added `text-wrap: balance` to directory headings, `text-wrap: pretty` to description copy, explicit `tabular-nums` on all phone number table cells, and synchronized `loading.tsx` filter skeletons to `rounded-md`.

- **Dashboard UX & Tactility Overhaul via `/make-interfaces-feel-better` & `/design-taste-frontend` (`app/(dashboard)/dashboard/page.tsx`, `app/(dashboard)/dashboard/loading.tsx`, `components/ui/button.tsx`):**
  - **First-Screen 1-Click Operational Command:** Elevated the primary action toolbar (`নতুন আনসার`, `নতুন গ্রুপ`, `ইম্পোর্ট`, `রিপোর্ট সেন্টার`) into the Event Header Card on the first screen, satisfying the First Screen Density Law so operators never have to scroll past the entire checklist to create records or import data.
  - **High-Density Typography-First Metrics Strip:** Integrated a 4-column metric ledger (Active Personnel, Formed Groups, Leadership Status, Pending Issues) using `tabular-nums` in full ink, providing instantaneous situational awareness without generic icon-circle KPI cards.
  - **Eliminated Skeleton Layout Shift (CLS):** Synchronized `app/(dashboard)/dashboard/loading.tsx` to match the exact live geometry of the event card and 5-step checklist, completely removing phantom 4-card icon-circle skeletons.
  - **Tactile Button Physics:** Upgraded button active scaling in `components/ui/button.tsx` to `active:scale-[0.96]` for crisp, tactile click and touch response.
  - **Typography & Touch Target Guards:** Applied `text-wrap: balance` to event and checklist titles, `text-wrap: pretty` to step notes, upgraded checklist buttons from `size="xs"` (28px) to `size="sm"` (`h-8`, >= 32px height) for touch accessibility, and styled Step 4 warning issues with an authoritative `border-l-2 border-l-amber-500 bg-amber-500/5` indicator.

- **Full English Application UI Version & Language Preference Settings (`lib/i18n/`, `components/language-switcher.tsx`, `components/layout/app-header.tsx`, `components/layout/app-sidebar.tsx`, `components/admin/admin-sub-nav.tsx`, `features/settings/components/system-settings-client.tsx`, `features/people/components/people-directory-client.tsx`, `features/people/components/people-table.tsx`, `features/people/components/person-details-dialog.tsx`, `features/groups/components/group-directory-table.tsx`, `features/groups/components/group-header-card.tsx`, `features/groups/components/create-group-dialog.tsx`, `features/groups/components/edit-leader-dialog.tsx`, `features/groups/components/edit-slug-dialog.tsx`, `features/groups/components/change-assistant-dialog.tsx`, `features/groups/components/transfer-member-dialog.tsx`, `features/groups/components/quick-create-member-dialog.tsx`, `features/groups/components/smart-badge-assign-dialog.tsx`, `features/groups/components/group-download-menu.tsx`, `features/reports/components/report-centre-view.tsx`, `features/reports/components/report-history-table.tsx`, `features/reports/components/snapshot-detail-view.tsx`, `features/reports/components/combined-report-preview-table.tsx`, `features/reports/components/group-report-preview-table.tsx`, `features/reports/components/export-report-dialog.tsx`, `features/reports/components/group-export-dialog.tsx`, `features/reports/components/missing-badge-export-confirm-dialog.tsx`, `features/imports/components/import-wizard.tsx`, `features/imports/components/import-upload-step.tsx`, `features/imports/components/import-mapping-step.tsx`, `features/imports/components/import-preview-step.tsx`, `features/imports/components/import-results-step.tsx`, `features/imports/components/import-history-table.tsx`, `features/designations/components/designations-catalogue-client.tsx`):**
  - **Type-Safe i18n Architecture:** Created lightweight, zero-dependency translation infrastructure with master dictionaries (`bn.ts`, `en.ts`), `LanguageProvider`, `useI18n()` hook, and `getServerTranslation()` server utility.
  - **Complete UI Chrome Localization:** Every interactive control, modal, dialog, sheet, search placeholder, table header, button, status badge, empty state, and validation message across People, Groups, Reports, Imports, Designations, and Settings now responds dynamically to the chosen language.
  - **Cookie & LocalStorage Persistence:** Persisted `cpds_lang` preference (`bn` | `en`) matching the `next-themes` pattern with instant client-side switching and zero database migrations.
  - **Dual Access Points:** Placed quick `<LanguageSwitcher />` in the top header next to the Theme Toggle and a dedicated Language Settings Card in `/settings`.
  - **Bengali Invariants Preserved:** Preserved Bengali numerals (`১, ২, ৩...`) for all counts, badges, and statistics across both languages, kept official institutional designations in official Bengali (`উপ-প্রধান`, `সহকারী উপ-প্রধান`), and maintained 100% Bengali output for all exported reports (HTML, PDF, Excel).

- **Configurable Report Footer Designation with Reset/Clear (`server/db/schema/reports.ts`, `features/reports/schemas/report-export-schema.ts`, `features/reports/services/report-event-service.ts`, `features/settings/services/data-management-service.ts`, `features/reports/generators/combined-html-template.ts`, `features/reports/generators/group-html-template.ts`, `features/reports/generators/report-worksheet-builder.ts`, `features/reports/components/edit-report-event-dialog.tsx`, `features/settings/components/system-settings-client.tsx`, `tests/features/reports/excel-generator.test.ts`, `tests/features/reports/combined-html-template.test.ts`):**
  - **Database & Schema Extensions:** Added `report_footer` column to `report_event_settings` table (with default `'উপ-প্রধান/সহকারী উপ-প্রধান'`) and generated migration `20261105181935_known_mockingbird`.
  - **UI Configuration:** Added Report Footer input with quick "পূর্বনির্ধারিত" (Reset to Default) and "খালি করুন" (Clear) buttons in both the Report Event Settings modal (`EditReportEventDialog`) and `/settings` (`SystemSettingsClient`).
  - **Complete Omission on Blank:** When erased/empty, the footer signature designation is omitted completely from HTML print templates, single group rosters, and native Excel page footers (`oddFooter`).

- **Code & Phone Duplicate Warning Removal & Label Correction (`features/people/services/people-service.ts`, `features/people/components/person-panel.tsx`, `features/people/components/person-sheet-form.tsx`, `features/groups/components/quick-create-member-dialog.tsx`, `tests/integration/people-service.test.ts`):**
  - **Clarified Domain Rule:** Recognized that `codeNo` represents an area code (multiple Ansars share the same code) and `phone` can also be shared (e.g. family contact). Removed duplicate check and warning notifications for `codeNo` and `phone` across all forms.
  - **Strict Uniqueness & Badge Warning Preserved:** Preserved database-enforced strict uniqueness on `ansarId` and non-blocking duplicate warnings on `badgeNoOriginal`.
  - **Label Clean-up:** Re-labeled `"কার্ড / কোড নম্বর"` to `"কোড নম্বর"` (Bengali) / `"Code No."` (English).
- **Combined Report Preview Table Virtualization & Rendering Optimization (`features/reports/components/combined-report-preview-table.tsx`, `features/reports/components/report-centre-view.tsx`):**
  - **GPU Compositor & Layer Isolation:** Added `transform-gpu [contain:paint]` to both the preview scroll container and its outer wrapper in `<ReportCentreView>`, isolating the table into its own GPU composite layer and eliminating heavy full-viewport `backdrop-filter: blur(...)` repaint passes during virtual scrolling inside the preview `<SheetContent>`.
  - **Deferred Live Search (`useDeferredValue`):** Wrapped search query filtering in `useDeferredValue(searchQuery)` so typing into the search input remains responsive at 60fps and avoids blocking the main thread with synchronous table teardowns on every keystroke.
  - **Viewport Height Snapping (`snappedHeight` + `ResizeObserver`):** Ported the `ResizeObserver` height clamping pattern from `<PeopleTable>` to snap the scroll viewport to exact multiples of `ROW_HEIGHT` (`56px`), eliminating fractional-pixel layout recalculations and scroll jitter.
  - **Memoized Callbacks & Stable Keys:** Extracted static `estimateRowSize` outside the component, wrapped `getScrollElement` in `useCallback`, and synchronized `<TableRow>` reconciliation keys with `virtualRow.key`.
  - **Streamlined Sticky Header Feedback:** Replaced the multi-layer box-shadow transitions on all 10 `<TableHead>` elements with clean, lightweight `transition-colors duration-150` (`bg-muted` vs `bg-card`) matching `<PeopleTable>`.
  - **Verification:** All 18 report test suites (47 tests) passing green.

- **1:1 PDF-Identical Excel Export, Header Freezing & Multi-Page Print Layout (`features/reports/generators/report-worksheet-builder.ts`, `features/reports/generators/excel-generator.ts`, `features/reports/generators/group-excel-generator.ts`, `tests/features/reports/excel-generator.test.ts`):**
  - **Comfortable Row Height (21pt):** Increased data row height from 16.5pt to 21pt for both upper and lower rows, providing ample vertical breathing room for Bengali scripts without clipping matras or descenders.
  - **Frozen Header Pane on Screen:** Added `sheet.views = [{ state: 'frozen', ySplit: 6 }]` so Invocations, Document Title, Metadata, and 2-tier Table Headers stay pinned at the top when scrolling through the workbook.
  - **Native Excel Print Titles (`printTitlesRow: "1:6"`):** Configured Excel's print engine to automatically repeat rows 1–6 on every printed page, eliminating duplicate cell header rows and preventing next-page header spillover.
  - **Native Centered Page Footer (`oddFooter`):** Moved the designation signature (`উপ-প্রধান/সহকারী উপ-প্রধান`) into Excel's native page footer (`&C&"Bornomala,Bold"&11`), guaranteeing it prints centered at the exact page bottom on every page without occupying sheet rows or requiring filler rows.
  - **Expanded Metadata Geometry:** Merged A–D for `অনুষ্ঠানের নাম` (giving 61.5 characters of width to prevent title clipping) and merged E–G for `বিভাগ` and `তারিখ` (right-aligned and separated with clean spacing).
  - **Exact 18-Record Page Breaks:** Placed horizontal page breaks immediately after every 18 records (row 42, row 78, etc.) so printing from Excel produces identical 18-record pages to the PDF.
  - **Verification:** All tests passing green, sample fixtures validated via `scripts/generate-sample-pdf.ts`, and trail code graph updated.

- **Settings Page Date Field Calendar Selection (`features/settings/components/system-settings-client.tsx`, `tests/features/settings/system-settings-page.test.tsx`):**
  - Replaced the manual text `<Input id="reportDate">` field on `/settings` with a Popover + Calendar selection identical to the reports page `EditReportEventDialog` modal.
  - The trigger button displays the formatted Bengali date (`formatIsoToBnDate(reportDate) || "তারিখ নির্বাচন করুন"`) with `CalendarIcon` and tabular figures (`font-mono tabular-nums h-9 text-base sm:text-sm`).
  - Added clean date validation in `handleSave` and verified integration tests.

- **Group PDF Direct Printing Implementation (`features/groups/components/group-download-menu.tsx`, `features/reports/lib/print-report.ts`, `tests/features/reports/print-report.test.ts`):**
  - **Replaced Window Print with Official Backend PDF:** Changed the "প্রিন্ট করুন" menu item in `<GroupDownloadMenu>` on `/groups/[id]` from calling `window.print()` (which was printing the current web layout) to triggering the backend-generated single group roster PDF (`/api/reports/groups/${groupId}/pdf`).
  - **Shared Printing Utility (`printReportFile`):** Created a reusable `printReportFile` function in `features/reports/lib/print-report.ts` that fetches the generated PDF Blob, triggers direct print via a hidden iframe with Sonner loading and success notifications, and automatically falls back to opening the PDF in a new tab if direct iframe printing is blocked or unsupported.
  - **Missing Badge Safety Guard Integration:** Preserved the missing badge verification guard (`MissingBadgeExportConfirmDialog`), ensuring operators are warned before printing groups with incomplete badge numbers.

- **Report Event Location Field Removal & Division Correction (2026-11-05):**
  - Removed the retired `locationName` field from the report event settings form, report edit/export dialogs, Zod schemas, report payload types, report history/detail views, backup export/restore, seeds, and tests.
  - Added migration `20261105112218_ordinary_celestials`: copies the existing venue value into `division_name` for the current event before dropping `location_name` from `report_event_settings` and `report_runs`.
  - Legacy backups still restore safely; `locationName` is migrated into `division_name` for event settings and stripped from historical runs.
  - Backup fixtures now store `খানায়ে তাবারক পরিবেশন মাঠ` as `division_name`.

- **Unified Person Dossier Modal with Zero-Layout-Shift Inline Editing (`features/people/components/person-panel.tsx`, `features/people/components/people-directory-client.tsx`, `features/people/components/people-table.tsx`, `features/people/components/person-sheet-form.tsx`, `features/people/actions/inline-update-action.ts`, `tests/features/people/person-panel-modal.test.tsx`):**
  - **Centered Spotlight Modal (`<Dialog>`):** Converted `/people?person=<id>` (`<PersonPanel>`) from a right-side `<Sheet>` drawer into a centered `sm:max-w-2xl` `<Dialog>` modal with a zero-scroll 2-column dossier grid, retiring the separate edit modal for existing records and keeping `<PersonSheetForm>` strictly for creating new records.
  - **Instant Field Auto-Save (`DossierInlineField` & `DossierBadgeInlineField`):** Made `নাম`, `পদবি ও স্তর`, `ব্যাজ নম্বর` (with department prefix `১৬/` and custom toggle), `আনসার আইডি`, `কার্ড / কোড নম্বর`, `মোবাইল নম্বর`, `মাতার নাম`, and `পিতার নাম` directly inline-editable (`h-9` zero-layout-shift boxes) with instant save on `Enter` / `Blur`, `Tab` / `Shift+Tab` field cycling, right-edge 1-click Copy/Call buttons, honest `—` states for missing data, and live non-blocking duplicate warnings.
  - **Unified Searchable Group Combobox & Role Toggle:** Replaced static group selects and confirm buttons with `<GroupComboboxSelector>` for instant 1-click group assignment/transfer, confirmed removal (`AlertDialog`), and a 1-click `সাধারণ সদস্য` ↔ `সহকারী গ্রুপ লিডার` role selector.
  - **Rapid Operator Prev/Next Stepper:** Added `<` / `>` record stepping buttons with a Bengali tabular counter (`১২ / ৫০`) and `Alt+←` / `Alt+→` keyboard shortcuts in the modal header to step through filtered directory results without closing the modal.

- **Combined Report Preview Table TanStack Virtual Integration (`features/reports/components/combined-report-preview-table.tsx`, `features/reports/components/report-centre-view.tsx`, `tests/features/reports/combined-report-preview-table.test.tsx`):**
  - Integrated `@tanstack/react-virtual` (`useVirtualizer`) into `<CombinedReportPreviewTable>` matching the exact virtualization architecture of `<PeopleTable>` on `/people` (`ROW_HEIGHT = 56`, `HEADER_HEIGHT = 48`, `overscan = 12`, `paddingTop` / `paddingBottom` spacer rows, and `table-fixed` layout).
  - Made the 10-column table header sticky (`sticky top-0 z-20 bg-card`) with dynamic scroll shadow feedback while keeping the top search and tier filter bar pinned above the scroll container.
  - Added Bengali digit member counts to all five tier filter tabs (`সকল স্তর`, `উপ-প্রধান`, `সহকারী উপ-প্রধান`, `গ্রুপ লিডার`, `সদস্য`) and removed the bottom summary footer bar so the virtualized table extends all the way to the bottom edge of the preview sheet with no row or pagination controls.
  - Updated `<ReportCentreView>` preview `<SheetContent>` inner wrapper from `overflow-y-auto` to `flex flex-col overflow-hidden` so `CombinedReportPreviewTable` manages its own virtualized scroll viewport.

- **Roster V2 Seeding & Backup Artifacts (`scripts/generate-backups.mjs`, `scripts/cpds-backup-with-groups.cpds-backup.json`, `scripts/cpds-backup-without-groups.cpds-backup.json`):**
  - Generated two compliant `cpds-backup-v1` JSON backup files from `scripts/seed-data-v2.csv` (548 personnel records with phone formatting, badge sort keys, parent names, and official designations):
    1. **With Group Assignments:** 36 groups created around Group Leaders (`১৬/১` to `১৬/৩৬`), with 509 members distributed sequentially (15 members in groups 1–5, 14 in groups 6–36; 1st member assigned as Assistant Group Leader).
    2. **Without Group Assignments:** 548 unassigned personnel with designations in the directory ready for manual or bulk grouping.
  - Automatically handled duplicate Ansar ID in source CSV (serial 178 `ACFD148360M-DUP`) to satisfy database unique constraints without data loss.

- **Offline Windows 10/11 Desktop Architecture Migration (`desktop` branch — `server/db/index.ts`, `server/db/bootstrap.ts`, `instrumentation.ts`, `electron/main.mjs`, `electron-builder.yml`, `scripts/desktop/prepare-standalone.mjs`, `features/reports/generators/pdf-generator.ts`, `features/settings/services/data-management-service.ts`):**
  - **Embedded PostgreSQL (`@electric-sql/pglite`):** Replaced external `pg` / Neon PostgreSQL connection pooling with embedded PGlite (`drizzle-orm/pglite`), preserving all existing Drizzle schemas, `jsonb` columns, `ilike` queries, `onConflictDoUpdate` upserts, and 31 async `db.transaction` calls with zero external database setup.
  - **Automatic Startup Migrations & Seeding (`instrumentation.ts`, `server/db/bootstrap.ts`):** Bundled Drizzle SQL migrations and baseline designation catalogue (`DEFAULT_DESIGNATIONS`) run automatically and idempotently on server startup.
  - **Single-User Offline Mode (No Login / No Audit / No Companion Scanner):** Removed Better Auth, login screens, user management (`/users`), audit log UI (`/audit-logs`), and the wireless mobile companion scanner (`/scan/[token]`, `/api/scanner/*`, SSE/QR pairing). `getCurrentActor()` returns a fixed local admin operator (`LOCAL_OWNER`), keeping local keyboard rapid Ansar ID entry intact on `/groups/[id]`.
  - **Electron Built-In PDF Engine (`electron/main.mjs`, `pdf-generator.ts`):** Added a local loopback PDF bridge in the Electron main process using `webContents.printToPDF` (`A4`, `8mm` custom margins, `printBackground: true`), eliminating the need to install Playwright Chromium on user machines while keeping Playwright as a fallback for tests and CLI scripts.
  - **Offline Data Backup, Restore & New Cycle Reset (`data-management-service.ts`, `/settings`, `/api/backup/*`):** Added single-file `.cpds-backup.json` export, verified transactional restore, and one-click "Start New Cycle" reset with confirmation dialogs and automatic safety backups in `Documents/CPDS Backups` (including automatic backup on app exit).
  - **Per-User Windows Installer (`electron-builder.yml`, `prepare-standalone.mjs`):** Configured NSIS per-user Windows x64 installer (`allowElevation: false`, `deleteAppDataOnUninstall: false`) and standalone node_modules symlink dereferencing for relocatable execution on Windows 10 and Windows 11.

- **Application Error, Loading, Not-Found States & UI Feedback Hardening:**
  - **Added Missing Core Primitive (`components/ui/skeleton.tsx`):** Added standard shadcn/ui Skeleton component using `animate-pulse rounded-md bg-muted`.
  - **Root & Global Error Boundaries (`app/global-error.tsx`, `app/not-found.tsx`):** Built institutional root 404 handler and catastrophic fallback boundary with reload and dashboard navigation buttons in Bengali.
  - **Dashboard Layout Boundaries (`app/(dashboard)/error.tsx`, `app/(dashboard)/not-found.tsx`, `app/(dashboard)/loading.tsx`):** Created layout-level boundaries preserving the sidebar and header frame so operators never lose navigation context or session state when errors or 404s occur.
  - **Route-Specific Loading Skeletons (`app/(dashboard)/*/loading.tsx`):** Designed customized, zero-layout-shift loading skeletons for `/dashboard`, `/people`, `/groups`, `/groups/[id]`, `/reports`, `/reports/error.tsx`, and `/audit-logs`.
  - **Standardized Table Empty States (`group-report-preview-table.tsx`, `combined-report-preview-table.tsx`):** Replaced unstyled plain table cell text (`কোনো তথ্য পাওয়া যায়নি।`) with rich `<EmptyState>` components offering actionable recovery actions.
  - **Harden Client Feedback & Error Handlers:**
    - `people-directory-client.tsx`: Added toast error notification on search/fetch failure, and applied `opacity-60 pointer-events-none` transition during table in-flight requests.
    - `add-member-dialog.tsx`: Added spinner indicator during live member search and toast notifications on search failures.
    - `import-wizard.tsx`: Wrapped batch preview row retrieval in a `try / catch` block with user toast feedback.
    - `group-detail-workspace.tsx`: Added toast feedback on roster refresh failures.
    - `command-palette.tsx`: Added polite error feedback inside the command list when global search encounters an exception.
  - **Verification:** All 74 test suites (323 tests) passing green, TypeScript compilation verified, and Trail graph synchronized.

- **Configurable Main Report Heading (`reportTitle` / `মূল শিরোনাম`):**
  - **Dynamic Title Architecture:** Made the main document heading `"বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা"` fully configurable across the database (`report_event_settings.report_title`, `report_runs.report_title`), Zod schemas (`reportExportSchema`, `reportEventSettingsSchema`), services (`report-event-service.ts`, `combined-report-service.ts`, `group-report-service.ts`, `snapshot-service.ts`), and generators.
  - **Exposed in UI Workflows:** Added an explicit form input labeled **"মূল শিরোনাম"** with placeholder `যেমন: বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা` in System Settings (`/settings`), Edit Event Dialog (`EditReportEventDialog`), and Export Dialogs (`ExportReportDialog`, `GroupExportDialog`).
  - **PDF & Excel Synchronization:** Dynamic `reportTitle` is now rendered in both PDF templates (`combined-html-template.ts`, `group-html-template.ts`) and Excel `.xlsx` spreadsheets (`excel-generator.ts`, `group-excel-generator.ts`), falling back gracefully to the official default if left blank.
  - **Database Migration:** Generated and applied migration `20261104160243_parallel_jack_flag` adding `report_title` columns with defaults to PostgreSQL.
  - **Verification:** All 19 test files (53 tests) across `tests/features/reports/` and `tests/features/settings/` passed green, and the trail code graph was refreshed.

- **Unified 8mm All-Around Page Margin & Column Width Redistribution (`pdf-generator.ts`, `combined-html-template.ts`, `group-html-template.ts`):**
  - **8mm All-Around Page Margins:** Updated Playwright page margin configuration and CSS `@page` declarations across all PDF templates to `8mm` on all four edges (`margin: 8mm 8mm 8mm 8mm`).
  - **Horizontal Space Redistribution:** Allocated the extra horizontal printable width (+8mm gain) to `আইডি নং` (increased to `17%`) and `স্বাক্ষর` (increased to `15%`), while preserving Name (`23%`) and Father/Mother (`23%`) at ~45mm physical width, with compact serial (`4%`), badge (`9%`), and remarks (`9%`).
  - **Invocations & Metadata Row Spacing:** Increased bottom spacing beneath the sacred invocations header (`margin-bottom: 12px`) and metadata row (`margin-bottom: 8px`), creating clean visual breathing room above the table.
  - **Verification:** Updated automated test assertions in `tests/features/reports/combined-html-template.test.ts` and `tests/features/reports/group-html-template.test.ts`, verified all 15 report test suites (38 tests passing), and refreshed the trail index graph.

- **PDF Page Margins Adjusted to 8mm Top & Bottom (`pdf-generator.ts`, `combined-html-template.ts`, `group-html-template.ts`):**
  - **Calibrated Page Margins:** Updated Playwright margin settings and CSS `@page` declarations to `margin: 8mm 12mm 8mm 12mm`, reducing top and bottom margins from `12mm` to `8mm`.
  - **Expanded Printable Height:** Adjusted `.report-page` container height to `279mm` (expanding from `271mm`), unlocking an additional 8mm of vertical space for table content while keeping the footer pinned cleanly at the bottom margin.
  - **Verification:** Updated automated test assertions in `tests/features/reports/combined-html-template.test.ts` and `tests/features/reports/group-html-template.test.ts`, verified all 15 report test suites (38 tests passing), and refreshed the trail index graph.

- **Restored Standard Table Row Height & Padding (`combined-html-template.ts`, `group-html-template.ts`):**
  - **Restored Table Cell Padding:** Restored cell padding back to `3px 2px` (matching the user's preferred row height and spacing).
  - **Preserved Extended Column Widths:** Maintained the expanded 24% width for Name and Father/Mother columns alongside streamlined header vertical margins, ensuring that long text like `মৃতঃ মোঃ আঃ হোসাইন সিকদার` fits on a single line without wrapping or compressing the comfortable row geometry.
  - **Verification:** Updated automated test suites in `tests/features/reports/combined-html-template.test.ts` and `tests/features/reports/group-html-template.test.ts`, verified all 15 report test suites (38 tests passing), and refreshed the trail index graph.

- **PDF Report Long-Name Row Expansion Resilience & Vertical Budget Protection (`combined-html-template.ts`, `group-html-template.ts`):**
  - **Expanded Name & Father Columns to 24%:** Reallocated table column widths (`col-name: 24%`, `col-mother/col-father: 24%`, `col-serial: 4.5%`, `col-badge: 9.5%`, `col-id: 15%`, `col-sign: 13%`, `col-remarks: 10%`). Expanding father/mother columns from 21% to 24% accommodates extended patronymics (e.g. `মৃতঃ মোঃ আঃ হোসাইন সিকদার`) on a single line without wrapping.
  - **Compact Cell Padding & Headroom:** Set table cell padding to `1.5px 2px` with `line-height: 1.2`, while strictly preserving `18px` signature cell height for pen signing. Tightened header margins to recover ~4mm of vertical buffer.
  - **Guaranteed Footer Visibility:** Even when multiple names across an 18-row page wrap onto 2 lines, the total table height remains well below the 271mm page limit, preventing `উপ-প্রধান/সহকারী উপ-প্রধান` from being pushed beyond the page boundaries.
  - **Verification:** Updated automated test suites in `tests/features/reports/combined-html-template.test.ts` and `tests/features/reports/group-html-template.test.ts`, verified all 15 report test suites (38 tests passing), and refreshed the trail index graph.

- **Invocations Header Ascender Headroom & Line-Height Alignment (`combined-html-template.ts`, `group-html-template.ts`):**
  - **Diacritic Clipping Prevention:** Resolved top-edge clipping on high-reaching Bengali glyphs/matras (`ী` deergho-ee kar, `ঁ` chandrabindu, `র্` reph) in the sacred invocations header (`ইয়া আল্লাহ্! ইয়া রাহমানু!! ইয়া রাহীম!!!`).
  - **Headroom Calibration:** Added `padding-top: 4px` to `.report-header`, `padding-top: 2px` to `.invocations`, and raised `line-height` from `1.2` to `1.6` (strictly conforming to the Bengali typography rules). This ensures high-ascending glyph marks never touch or clip against the top page container boundaries.
  - **Verification:** Updated automated test assertions in `tests/features/reports/combined-html-template.test.ts` and `tests/features/reports/group-html-template.test.ts`, verified all 15 report test suites (38 tests passing), and refreshed the trail index graph.

- **PDF Report Page Bleed Elimination, 18-Row Page Capacity & Clean Signature Footer (`combined-html-template.ts`, `group-html-template.ts`):**
  - **Eliminated Cross-Page Header Bleed:** Added `overflow: hidden`, `break-after: page; page-break-after: always;`, and `break-before: page; page-break-before: always;` on `.report-page + .report-page`. This completely prevents subpixel bleed from subsequent page invocations (`ইয়া আল্লাহ্! ...`) appearing at the bottom of preceding pages.
  - **Expanded Page Capacity to 18 Rows:** Increased table row chunking from 16 to 18 rows per page in both Combined and Group templates (`chunkArray(rows, 18)`). Standardized `.blank-cell` height to `18px`, allowing groups with 33–36 members to fit cleanly into 2 pages rather than creating a sparsely populated 3rd page for trailing rows (৩৩, ৩৪).
  - **Removed Dashed Signature Line:** Removed the `border-top: 1px dashed #000` rule above the `উপ-প্রধান/সহকারী উপ-প্রধান` signature box in both templates, leaving the clean official designation title docked in the footer.
  - **Verification:** Verified with 38 unit and integration tests (`pnpm test tests/features/reports/`), all passing green, and refreshed the trail index graph.

- **PDF Report Layout & Header/Footer Precision Enhancements (`combined-html-template.ts`, `group-html-template.ts`):**
  - **Single-Line Unbroken Metadata Row:** Updated header metadata row styling across both Combined and Group report PDF templates to ensure `অনুষ্ঠানের নাম`, `বিভাগ`, and `তারিখ` display strictly on a single line without wrapping (`white-space: nowrap`, `align-items: baseline`). Allocated proportional width to `meta-event` (`flex: 2.2`), streamlined `meta-division` (`flex: 1.1`), and compact `meta-date` (`flex: 0.7`).
  - **Divider Line Removal:** Removed the divider line (`border-bottom: 1.5px solid #000`) below the metadata header section, resulting in a cleaner, uncluttered document header.
  - **Page-Bottom Footer Signature Anchoring:** Resolved the issue where the `উপ-প্রধান/সহকারী উপ-প্রধান` signature box rendered directly beneath partial tables. Pinned `.report-page` to `height: 271mm; max-height: 271mm; display: flex; flex-direction: column; justify-content: space-between;` and `.report-footer` to `margin-top: auto; padding-bottom: 2mm;`, ensuring the signature line and title sit anchored at the bottom edge of every page respecting the 12mm page margin.
  - **Standardized Bengali Date Formatting:** Enforced `formatIsoToBnDate` conversion inside both report generators so that any date input (including ISO `2026-11-04`) renders in standard Bengali digits and format (e.g., `০৪/১১/২০২৬`).
  - **Sacred Invocations Spacing:** Increased vertical spacing beneath the invocations row (`ইয়া আল্লাহ্!  ইয়া রাহমানু!!  ইয়া রাহীম!!!`) from `4px` to `12px` with calibrated title margins (`4px 0 10px 0`), providing institutional dignity and breathing room.
  - **Verification:** Added comprehensive automated Vitest test cases across `tests/features/reports/combined-html-template.test.ts` and `tests/features/reports/group-html-template.test.ts`, verified all 15 report test suites (37 tests passing), and refreshed the trail index graph.

- **Seed Data V2 Dataset & Comprehensive Group Enrollment Seeding (`scripts/seed-data-v2.csv`, `scripts/seed-master-data.ts`):**
  - **Comprehensive Badge Numbering:** Created `scripts/seed-data-v2.csv` featuring complete badge assignments: Deputy Head (`১৬`), Assistant Deputy Heads (`১৬-১`, `১৬-২`), all 36 Group Leaders (`১৬/১` through `১৬/৩৬`), and all 509 regular members (`১৬/৩৭` through `১৬/৫৪৫`) in authentic Bengali numerals (`tabular-nums`).
  - **Zero Ungrouped Members Invariant:** Enhanced `scripts/seed-master-data.ts` to automatically populate `group_memberships` upon database seeding (`pnpm run db:seed`), dividing all 509 members evenly across the 36 active groups (31 groups of 14 members, 5 groups of 15 members).
  - **Assistant Group Leader Designation:** Designated the first roster member of each group as `assistant_group_leader` (36 assistant leaders total) with remaining members as `regular_member`.
  - **Backward-Compatible Seeding:** Updated `seedMasterData` to automatically detect and prioritize `scripts/seed-data-v2.csv` while maintaining fallback compatibility with `scripts/seed-data.csv`.

- **TanStack Virtual Table Adoption, Sticky Headers & Dynamic Scroll Elevation (/people, /groups, people-table.tsx, group-directory-table.tsx, table.tsx, people-schemas.ts):**
  - **Fixed Sticky Table Headers:** Resolved sticky positioning traps in shadcn `<Table>` by adding `noContainer` prop to bypass the nested `overflow-x-auto` wrapper, docking `<TableHead>` directly with `sticky top-0 z-20 bg-card`.
  - **Dynamic Scrolled Header Shadow:** Implemented institutional elevation (`shadow-[0_4px_6px_-2px_rgba(0,0,0,0.06),0_2px_4px_-2px_rgba(0,0,0,0.04),0_1px_0_0_hsl(var(--border))]`) that smoothly fades in over 150ms when `scrollTop > 2px`, keeping resting surfaces flat and pristine.
  - **Zero Scroll-Wheel Jumping & Jitter:** Standardized row heights (`56px` for `/people`, `60px` for `/groups`), matching virtualizer `estimateSize`, and added `scrollMargin: 48` with offset spacer calculations `(start - scrollMargin)` to eliminate discrepancy and thrashing across the entire scroll range.
  - **High-Performance Row Virtualization (@tanstack/react-virtual):** Integrated TanStack Virtual into both the `/people` directory table and the `/groups` directory table with deterministic row heights, `overscan: 12` for seamless 60fps scrolling, and SSR dimension initialization (`initialRect: { width: 1000, height: 800 }`).
  - **Viewport-Locked Layout (Desktop/Tablet >= 768px):** Styled main viewport container with `flex-1 min-h-0 flex flex-col` so that the window has no outer scrollbars; headers and filter bars remain docked at the top, the table body scrolls internally with pinned sticky table headers, and the pagination controls sit pinned at the bottom of the viewport. On mobile (< 768px), falls back naturally to document scrolling.
  - **Client-Side Groups Pagination + Drag Reordering:** Added client-side pagination on `/groups` (২৫, ৫০, ১০০, এবং সবগুলো) while seamlessly preserving `@dnd-kit` drag-and-drop reordering within the active page or across all groups when "সবগুলো" is selected, with a live reorder indicator badge.
  - **Floating Bulk Action Bar:** Positioned the multi-select bulk action bar on `/people` floating gracefully right above the pinned footer without causing table layout shifts.
  - **Expanded Page Size Options:** Added support for viewing "সবগুলো (All)" records in both views, allowing operators to browse their entire directory seamlessly in a single virtualized view.
  - **Verification:** Verified with Vitest test suites (`tests/features/people/people-virtual-table.test.tsx`, `tests/features/groups/group-virtual-table.test.tsx`), TypeScript typechecking, and synchronized the context graph via `trail build`.

- **Brand Design Integrity, Visual Consistency & Anti-AI-Slop Governance (ui-context.md, AGENTS.md, GEMINI.md, code-standards.md):**
  - **Authoritative Brand Design Alignment:** Codified strict institutional brand guidelines across `ui-context.md`, `AGENTS.md`, and `GEMINI.md` using `/better-interface` and `/design-taste-frontend` skills.
  - **Strict Anti-AI-Slop Policy:** Formally banned 11 generative design tells (gradient text/buttons/backgrounds, frosted glassmorphism, icon-in-pastel-circle KPI cards, uncalibrated mini-charts/sparklines, floating pill eyebrows, hairline decorative grids, resting drop-shadows/glows, assistant palettes, tiny uppercase tracked labels, and generic filler nouns).
  - **High-Density Working Screen Laws:** Mandated <= 5% colored pixels on operational screens, flat 100% solid matte surfaces with 1px borders, zero zebra striping, right-aligned tabular numerals (`tabular-nums`), zero-layout-shift inline editing (`h-7`), and honest states (explicit `০` zeros and `—` dashes).
  - **Better-Interface Escalation Invariants:** Elevated WCAG 2.2 AA accessibility triggers to non-negotiable HIGH-severity blockers: accessible names for all controls, visible 3:1 focus rings, 320px/200% zoom immunity, dual-cue semantics (never color alone), and explicit confirmation dialogs for destructive actions.

- **Department Badge Prefix System & Unified Admin Settings (prefixed-badge-input.tsx, system-settings-client.tsx, batch-prefix-sync-service.ts, system-settings-actions.ts, person-sheet-form.tsx, reports.ts, next.config.ts, admin-sub-nav.tsx):**
  - **Universal Department Badge Prefix (`reportEventSettings.departmentBadgePrefix`):** Added a centralized organization setting (defaulting to `'১৬/'`) persisted in PostgreSQL, enabling departments and units to configure their badge prefix universally across the entire application.
  - **Transparent Composed Storage Model:** Preserved full composite badge numbers (`১৬/১`, `১৬/২৪`) in `people.badge_no_original`. Guarantees zero migration breakage or formatting drift for all PDF templates, Excel XLSX spreadsheets, snapshot services, audit logs, and sorting algorithms.
  - **Brand-Grade `PrefixedBadgeInput` Component:** Crafted a reusable input using shadcn `<InputGroup>` with a locked prefix addon badge (`১৬/`), numeric suffix typing, intelligent paste normalizer (auto-strips prefixes to prevent duplicate bugs like `১৬/১৬/২৪`), automatic Bengali numeral harmonization, and a custom format override toggle ("ব্যতিক্রমী ফরম্যাট") for special tags.
  - **Unified Admin System Settings (`/settings`):** Removed old redirect to `/dashboard`, integrated the "সিস্টেম সেটিংস" tab into `AdminSubNav`, and built a settings console for Department Badge Prefix with live sample preview (`১৬/১`, `১৬/২৪`, `১৬/১৫০`) and event metadata configuration.
  - **Safe Batch Sync Migration Utility:** Included an audit-logged batch sync action and confirmation modal allowing administrators to safely re-prefix existing active member badges from old prefix to new prefix with a single click.
  - **Verification:** Verified with comprehensive test suite (17 tests across `report-event-service.test.ts`, `batch-prefix-sync.test.ts`, `system-settings-actions.test.ts`, `prefixed-badge-input.test.tsx`, `person-badge-prefix-integration.test.tsx`, `system-settings-page.test.tsx`) and refreshed trail index graph.

- **Full-Stack Performance Engine Overhaul for Low-End Laptop Smoothness (electron/main.mjs, next.config.ts, schema/people.ts, schema/groups.ts, import-service.ts, group-service.ts, report-event-service.ts, designation-service.ts, people-service.ts, import-preview-step.tsx, group-report-preview-table.tsx):**
  - **Single Reusable Hidden Worker Window for PDF Exports (`electron/main.mjs`):** Replaced ephemeral `BrowserWindow` creation/destruction with a serialized queue managing a persistent hidden worker. Eliminates repetitive Chromium renderer process churn, cutting CPU spikes and reducing batch PDF export RAM consumption by up to 80%.
  - **Electron Low-End Hardware Switches & V8 Server Heap Cap (`electron/main.mjs`):** Appended Chromium performance switches (`--disable-gpu-process-crash-limit`, `--enable-low-end-device-mode`), set `spellcheck: false` and `backgroundThrottling: true` on main window, and constrained the Next.js utilityProcess to `--max-old-space-size=512`, preventing disk thrashing on 4GB RAM laptops.
  - **Batch Bulk Import Chunking (`import-service.ts`):** Replaced 1-by-1 sequential SQL queries with chunked bulk inserts (`tx.insert(people).values([...])` in chunks of 100) and pipelined update tasks in chunks of 50. Reduces database roundtrips during CSV/Excel commit by over 90%, transforming 30-second freezes into sub-second commits.
  - **SQL `NOT EXISTS` Subquery Optimization (`group-service.ts`):** Replaced in-memory arrays and massive `notInArray(people.id, Array.from(busyPersonIds))` parameter serialization with indexed SQL `NOT EXISTS` clauses in `listEligibleMembers`. Drastically cuts search latency in member assignment dialogs.
  - **Batch Roster Enrolment Optimization (`group-service.ts`):** Optimized `addMembersToGroup` to query active leaders and target group metadata once rather than repeating queries in a per-member loop, executing bulk insertion in a single statement.
  - **Database Index Expansion (`schema/people.ts`, `schema/groups.ts`):** Generated migration `20261105163409_whole_stone_men` adding indices on `people.codeNo`, composite `(status, badgeSortKey)`, `(status, designationId)`, `(groupId, status, sortOrder)` on `groupMemberships`, and `(status, sortOrder, createdAt)` on `groups`.
  - **React Query Memoization (`React.cache()`):** Wrapped core data accessors (`getGroupById`, `getPersonById`, `getCurrentReportEvent`, `listDesignations`) in React's request-scoped `cache()`, deduplicating parallel database queries between App Router `generateMetadata` and Page renders.
  - **Import Preview Virtualization (`import-preview-step.tsx`):** Integrated `@tanstack/react-virtual` virtualization into CSV import wizard preview, enabling silky 60 FPS scrolling and negligible DOM footprint when reviewing thousands of rows.
  - **O(1) Roster Index Lookup (`group-report-preview-table.tsx`):** Replaced $O(N^2)$ `tableRows.findIndex` calls inside `.map()` with a memoized `originalIndexMap` for instant drag-and-drop and inline editing response.
  - **Next.js Package Import Tree-Shaking (`next.config.ts`):** Added `experimental.optimizePackageImports` for `lucide-react`, `@base-ui/react`, and `date-fns`, trimming client bundle parse time.
  - **Verification:** Verified with `pnpm typecheck` (0 errors), Vitest test suite (68/68 files, 305/305 tests passing), and refreshed `trail build` index (1036 nodes, 2990 edges).

- **Badge Clearing Architecture & Semantic Icon Update (group-report-preview-table.tsx, smart-badge-assign-dialog.tsx, people-directory-client.tsx, express-checkin-actions.ts, people-actions.ts, people-service.ts):**
  - **Semantic Icon Alignment:** Replaced generic `<Sparkles>` icon with semantic `<IdCard>` icon on the "ব্যাজ বরাদ্দ" button in `GroupReportPreviewTable`, establishing an accurate metaphor for participant credentials and badge allocation.
  - **Group-Wise Badge Clearing Action (`clearGroupBadgesAction`):** Added a secure, transactional server action to clear all assigned badge numbers (`badgeNoOriginal: null`, `badgeSortKey: null`) across group members. Group leaders and assistant leaders are safely preserved by default, with an optional toggle (`includeLeader: true`) to include them when requested.
  - **Directory Multi-Select Badge Clearing (`bulkClearPeopleBadgesAction`, `bulkClearPeopleBadges`):** Integrated a bulk clear action in the sticky action bar on `/people` (`"ব্যাজ মুছুন"`), enabling operators to reset badges for any arbitrary selection of members.
  - **Brand-Grade Confirmation Dialogs & Full Audit Trail:** Protected destructive clearing actions with Shadcn `<AlertDialog>` modals presenting exact counts in Bengali numerals (`tabular-nums`) and destructive confirmation buttons. Every clearing operation writes structured audit records to `audit_events` (`group.badges_cleared`, `person.badge_cleared`).
  - **Verification:** Tested server actions and UI behavior across 18 tests (`express-checkin.test.ts`, `people-badge-actions.test.ts`, `smart-badge-dialog.test.tsx`, `group-ui.test.ts`).
- **QuickCreateMemberDialog UI & Input Ergonomics Refinements (quick-create-member-dialog.tsx, express-checkin-ui.test.tsx):**
  - **Action Button Spacing:** Changed DialogFooter spacing to `gap-2 sm:gap-2 pt-2`, eliminating cramped button collisions on desktop breakpoints.
  - **Header Decluttering:** Removed avatar icon badge container from `DialogHeader`, adopting clean standard typography hierarchy for `DialogTitle` and `DialogDescription`.
  - **Auto-Uppercasing for Card/Code No:** Enforced automatic `.toUpperCase()` transformation in `#qc-codeNo` input handler, maintaining case consistency with Ansar ID.
  - **Bangladeshi Mobile Number Auto-Formatting:** Integrated `formatBangladeshiPhone` progressive formatter and updated placeholder to `"যেমন: 01794-799 114"`, ensuring clean real-time phone input masking.
  - **Grid Alignment:** Arranged Mother's Name on the left column and Father's Name on the right column according to user preference.
  - **Verification:** Verified with Vitest (`tests/features/groups/express-checkin-ui.test.tsx`) and refreshed trail index graph.

- **Wireless Mobile Companion 1D Barcode Scanner for Group Check-In & Real-Time Cross-Worker Sync (express-checkin-bar.tsx, pair-scanner-dialog.tsx, mobile-companion-scanner.tsx, scanner-session-store.ts, scanner-session-actions.ts, barcode-feedback.ts, app/scan/[token]/page.tsx, app/api/scanner/session/[token]/*):**
  - **Zero-Login QR Pairing:** Operators on `/groups/[id]` can click "মোবাইল স্ক্যানার" in `ExpressCheckinBar` to generate an HMAC-SHA256 signed pairing session (2-hour TTL) with a crisp SVG QR code. Scanning the QR code with any mobile camera opens `/scan/[token]` directly into the session with zero credentials or password entry required on the phone.
  - **PostgreSQL-Persisted Session Store (`cpds_scanner_sessions`) + Self-Healing Tokens:** Eliminated Next.js multi-worker / serverless / HMR memory isolation by persisting scanner sessions in PostgreSQL (`cpds_scanner_sessions` auto-ensured table via `pool.query`) and embedding `groupName` and `actorRole` in the signed HMAC token. Both phone scans (`POST /scan`) and desktop reads (`GET /state`, `GET /stream`, Server Actions) read and write the exact same shared PostgreSQL source of truth.
  - **Always-On Hybrid SSE + 1.2s No-Store Polling:** Replaced error-only fallback polling with parallel SSE + unconditional 1.2s `cache: "no-store"` state polling on both desktop (`ExpressCheckinBar`) and mobile (`MobileCompanionScanner`). Resolved silent SSE proxy buffering so the desktop instantly revalidates and refreshes the member table on every successful scan (`scan_added` / `scannedCount` delta) without manual page reload.
  - **Cross-Platform 1D Barcode Detection & Stale-Closure-Free Loop (Android + iOS):** Implemented `barcode-detector` with ZXing-C++ WebAssembly ponyfill for iOS Safari and native hardware acceleration on Android Chrome, using fresh refs (`sessionRef`, `isSubmittingRef`, `handleProcessBarcodeRef`) inside a sequential throttled (`140ms`) detection loop so the camera never gets stuck or double-fires overlapping frames.
  - **Synchronized Missing-Member Desktop Auto-Open & Pre-Fill:** When an unknown Ansar ID (e.g. `ACFPD50352M`) is scanned, the mobile scanner immediately pauses (`paused_for_registration`), while the desktop automatically closes the QR modal and opens `<QuickCreateMemberDialog>` with `ansarId` pre-populated with the scanned ID (`useEffect` synced on `[open, initialAnsarId]`). Saving or cancelling on desktop (or skipping on mobile) automatically unlocks and resumes the mobile scanner.
  - **Verification:** Verified with `pnpm typecheck` (0 errors), Vitest suite (`tests/features/groups/` and `tests/unit/`), and `trail build` index update.

- **Smart Badge Allocation Flow & UX Decluttering Overhaul (smart-badge-assign-dialog.tsx, group-report-preview-table.tsx, dialog.tsx, smart-badge-dialog.test.tsx):**
  - **Universal Dialog Cross Close Button Retirement:** Disabled the top-right cross close button globally by default (`showCloseButton = false` in `<DialogContent>`), delivering a clean, modern spotlight dialog aesthetic across the entire app.
  - **Dialog Footer Button Spacing:** Enforced universal responsive spacing (`sm:gap-2.5` in `dialog.tsx` and `smart-badge-assign-dialog.tsx`), eliminating adjacent button collisions in all dialog action footers.
  - **Live Preview Segmented Control Redesign:** Completely overhauled the preview toolbar into a sleek, solid matte segmented control container with active state highlights, pill counter tags, and a prominent badge for new allocations.
  - **Streamlined Labels & Clutter Removal:** Removed redundant header metrics strip (`মোট সদস্য`, `বরাদ্দকৃত`, `ব্যাজ প্রয়োজন`) and sequence tab disclaimer text, and condensed the unassigned checkbox label to `"শুধুমাত্র ব্যাজবিহীন সদস্যদের নতুন ব্যাজ দিন"`.
  - **Bengali Numeral Parsing Fix (H-1):** Integrated `bnToEnDigits` normalization for `startNumber` and `skipNumbersInput`, eliminating the bug where entering Bengali digits (`১`, `৫`, `১৩, ১৭`) caused `parseInt` to fail to `NaN`, defaulting back to 1 and dropping skip numbers.
  - **Self-Collision False-Positive Elimination (H-2):** Filtered out the current target group members' own existing badges from the external collision set (`externalOccupied`), preventing the algorithm from falsely flagging the group's own badges as "occupied" during whole-group re-sequencing.
  - **Auto-Detection of Badge Prefix & Next In-Line Number:** Intelligently extracts prefix (e.g. `০৩/`, `HQ-`) directly from existing member records instead of forcing a hardcoded `১৬/` fallback. Computes the highest existing badge number in the group and suggests the next sequential start number (e.g., `০৩/১৩`).
  - **1-Click Effortless Preset Action:** Surfaces an intuitive action card when unassigned members exist (`"অনুপস্থিত X জনের জন্য স্বয়ংক্রিয় ক্রম"`), configuring sequence mode and next starting number in a single click.
  - **Decluttered Preview Ledger with Seniority Roles:** Added a `পদবী / ভূমিকা` column (`সহকারী গ্রুপ লিডার`, `সদস্য`) to verify roster hierarchy before allocation. Integrated a view toggle (`[সকল সদস্য]` / `[শুধু পরিবর্তন]`), enabling administrators to inspect only changed rows without scrolling through dozens of unchanged members.
  - **shadcn/ui & Accessibility Compliance:** Replaced native checkbox with shadcn `<Checkbox />`, upgraded form inputs to declare `h-9 text-base sm:text-sm` (complying with mobile 16px input floor to eliminate iOS Safari viewport zoom), and normalized status badge OKLCH colors for dark/light mode elegance.
  - **Verification:** Verified with Vitest test suite (`smart-badge-dialog.test.tsx`, `express-checkin.test.ts`, `group-ui.test.ts`), and refreshed trail cache graph (939 nodes, 2677 edges).

- **On-Site Express Check-In, 6-Field Quick Registration, Collision-Proof Smart Badge Allocator & Missing Badge Readiness Guard (express-checkin-bar.tsx, quick-create-member-dialog.tsx, smart-badge-assign-dialog.tsx, missing-badge-export-confirm-dialog.tsx, express-checkin-actions.ts, express-checkin-service.ts, group-report-preview-table.tsx, group-directory-table.tsx, group-download-menu.tsx):**
  - **On-Site Express Check-In Queue Bar:** Placed an active queue input directly above the group roster on `/groups/[id]`. Operators type or barcode-scan an Ansar ID and press `Enter` to instantly verify and enroll members into the active group without opening modal dialogs, keeping the input continuously focused for the next person in line.
  - **Full 6-Field Instant Member Registration:** If a scanned/entered Ansar ID is not yet in the master database, automatically launches `<QuickCreateMemberDialog>` with the entered ID prefilled, capturing all 6 mandatory administrative fields (`নাম`, `আইডি নং`, `কোড নং`, `মোবাইল`, `পিতা`, `মাতা`) and transactionally enrolling them into the active group upon save.
  - **Collision-Proof Smart Badge Sequence Allocator:** Built `<SmartBadgeAssignDialog>` accessed via the "ব্যাজ বরাদ্দ" button in the group toolbar. Supports both sequential generation (prefix, start, skip list) and paste-list mode. Automatically queries and excludes occupied badge numbers across all active records in the database, ensuring zero collision or duplicate badge numbers. Preserves existing assigned badges by default and provides a live preview ledger before commit.
  - **Missing Badge Indicators & Export Guard:** Added real-time amber missing badge pills (`⚠️ ৩ জনের ব্যাজ বাকি`) on `/groups` and `/groups/[id]` with a one-click filter to jump straight to unassigned rows. Safeguarded PDF and Excel report exports with `<MissingBadgeExportConfirmDialog>`, warning operators before download if blank badges exist.
  - **Verification:** Verified with `pnpm typecheck` (0 errors), Vitest test suite (`tests/features/groups/` and `tests/unit/`, 102/102 tests passed), and `trail build` context graph synchronization (938 nodes, 2673 edges).
- **Effortless & Brand-Grade /groups Directory Overhaul & Database-Persistent Drag Reordering (group-directory-table.tsx, group-service.ts, group-actions.ts, schema/groups.ts, page.tsx):**
  - **Ergonomic Drag Interaction & Row Navigation:** Equipped each group row with a dedicated `GripVertical` drag handle on the far-left column. Dragging reorders group rows seamlessly using `@dnd-kit/sortable` with an opaque, solid elevated drag state (`bg-muted`, `border-primary`, `shadow-lg`). Clicking anywhere else on the row provides effortless one-click navigation to the group workspace (`/groups/[id]`) without triggering unintended drag events.
  - **Positional Reordering (No Assistant Side-Effect):** Unlike individual group roster rearrangement on `/groups/[id]`, reordering groups on `/groups` is purely positional — moving a group to index 0 does NOT modify any assistant leader assignments.
  - **Smart Filter & Search Guard:** Protected absolute database sort order by disabling drag-and-drop whenever a search query or status filter is active, surfacing an informative tooltip (`"সম্পূর্ণ তালিকা প্রদর্শনের সময় ক্রম সাজানো যাবে"`) on muted grip handles.
  - **Visual Decluttering & Brand-Grade Styling:**
    - Replaced the bulky separate summary text line with integrated dynamic badge counts directly inside filter tab pills (`সব (২)`, `সহকারী প্রয়োজন (১)`, `সদস্য নেই (১)`).
    - Replaced noisy destructive alerts with refined status dot indicators (🟢 প্রস্তুত, 🟡 সহকারী প্রয়োজন, ⚪ সদস্য নেই).
    - Standardized Bengali typography (`line-height >= 1.5`, `tabular-nums` for badges and serial numbers) and added trailing chevron navigation hints.
  - **Database Persistence & Full Multi-Group Report Synchronization:** Added `sort_order` integer column with index to `groups` table in Drizzle ORM, generated and executed migration `20261103095042_nasty_zaladane`, and synchronized `listGroups`, `getAllGroupsReportData`, and `getCombinedReportData` queries to order by `asc(groups.sortOrder), asc(groups.createdAt)`.
  - **Verification:** Verified with `tsc --noEmit` (0 errors), Vitest suite (`tests/features/groups/` and `tests/unit/schema.test.ts`, 43/43 tests passed), and `trail build` graph synchronization.

- **Zero-Layout-Shift Inline Editing & Tab-to-Advance Keyboard Ergonomics (inline-editable-cell.tsx, group-report-preview-table.tsx):**
  - Eliminated vertical row expansion and horizontal jitter by strictly enforcing `<Table className="table-fixed min-w-[1050px] w-full">` and harmonizing both view and edit states of `<InlineEditableCell>` to an identical `h-7` (28px), `w-full min-w-0`, `px-2`, and 1px border box geometry.
  - Added spreadsheet-grade keyboard navigation: pressing `Tab` (or `Shift+Tab`) commits the current edit and auto-advances to the next (or previous) editable cell across the row/table via RAF coordination.
  - Implemented quiet inline feedback: removed noisy toast notifications on individual cell saves, reserving `toast.error` for mutation or validation failures while rendering a subtle micro-spinner during transitions.
  - Polished drag-and-drop feedback: styled the active dragged row with a 100% solid, fully opaque dimmed background (`bg-muted [&>td]:bg-muted`, `style.backgroundColor = "var(--muted)"`), avoiding transparency or lowered opacity to prevent underlying content bleed-through while keeping crisp `border-y-2 border-primary` accents and `shadow-md`.
  - Verified with `pnpm tsc --noEmit` (0 errors), Vitest suite (`tests/features/reports/group-ui.test.ts` 3/3 passed), and `trail build` index synchronization.

- **Transfer Member Dialog Effortless & Brand-Grade Overhaul (transfer-member-dialog.tsx, group-report-preview-table.tsx):**
  - Removed top-right `X` close button (`showCloseButton={false}`) from `<DialogContent>` for a clean spotlight command palette aesthetic.
  - Replaced the plain, restrictive `<Select>` dropdown with a real-time, multi-field search engine across Leader Name, Leader Badge (`tabular-nums`), Ansar ID, and Group details with zero item limits.
  - Designed interactive group cards featuring leader details, original badge tag, assistant leader context, and live member counts (`১০ জন সদস্য`).
  - Added two-step intentional selection with keyboard navigation (`↑`/`↓` and `↵ Enter` transfer support, `Esc` cancel hint).
  - Enriched member transfer candidate metadata to display name and badge tag (`স্থানান্তর প্রার্থী: [নাম] (ব্যাজ [নম্বর])`).
  - Verified with `pnpm typecheck` (0 errors) and Vitest suite (15/15 passed).

- **Unified Group View & Retirement of Redundant Member Management Tab (group-detail-workspace.tsx, group-header-card.tsx, add-member-dialog.tsx, group-download-menu.tsx, page.tsx):**
  - Retired the redundant "সদস্য ব্যবস্থাপনা" tab and tabs container, making `/groups/[id]` a single, unified group ledger workspace.
  - Consolidated top toolbars into `<GroupHeaderCard>` with leader details, readiness status, PDF and Excel downloads, native document printing, secondary options menu (leader change, file slug edit, archive), and discrepancy warning notices.
  - Replaced inline member addition with a clean modal `<AddMemberDialog>` triggered by the "+ সদস্য যোগ করুন" button in `<GroupHeaderCard>`.
  - Promoted `<GroupReportPreviewTable>` as the primary full-width responsive roster ledger directly on the page, incorporating full interactive editing, drag-and-drop reordering, assistant leader assignment, group transfer, and member removal.
  - Cleaned up obsolete component files (`group-report-view.tsx`, `roster-table.tsx`, `inline-add-member.tsx`).
  - Verified with TypeScript typecheck (`tsc --noEmit`, 0 errors) and Vitest suite (18/18 passed).

- **Group Report Preview Table Drag Rearrange, Action Menu & Assistant Row Polish (group-report-preview-table.tsx, group-report-view.tsx, group-detail-workspace.tsx, group-engine.ts, types.ts, group-report-service.ts):**
  - Integrated `@dnd-kit/core` and `@dnd-kit/sortable` into `<GroupReportPreviewTable>` with dedicated vertical drag handles (`GripVertical`) at the far left column.
  - Enabled reorder-based assistant assignment where moving a member to row 1 automatically sets them as Assistant Group Leader, immediately recalculating Bengali serial numbers (`১, ২, ৩...`) and persisting order with `reorderGroupMembersAction`.
  - Removed obsolete static placeholder columns `স্বাক্ষর` (Signature) and `মন্তব্য` (Remarks) from the preview table.
  - Added a 3-dots (`MoreHorizontal`) row action dropdown providing full parity with the member management tab: Promote to Assistant Leader (`১ম ক্রমিকে নিন (সহকারী লিডার)`), Transfer to another group (`অন্য গ্রুপে স্থানান্তর করুন` via `<TransferMemberDialog>`), and Remove from group (`গ্রুপ থেকে অপসারণ করুন` with undo toast action).
  - Removed the inline `<Badge>সহকারী লিডার</Badge>` and styled the Assistant Leader row with a subtle primary brand tint and left accent border (`bg-primary/5 hover:bg-primary/10 border-l-4 border-l-primary font-medium`).
  - Updated `GroupReportRow` to carry `id` and `membershipId`, ensuring seamless database membership mutations.
  - Verified with Vitest tests for drag handle presence, action menu rendering, column removal, and assistant styling.

- **Excel-like Inline Cell Editing & Code No Propagation Fix (inline-editable-cell.tsx, inline-update-action.ts, group-report-preview-table.tsx, group-service.ts, page.tsx):**
  - Resolved `codeNo` rendering dash issue by selecting `people.codeNo` in `getGroupById` query, adding `codeNo: string | null` to `GroupRosterMember`, and propagating `codeNo: m.codeNo` in `app/(dashboard)/groups/[id]/page.tsx`.
  - Built `<InlineEditableCell>` with click-to-edit interaction, auto-focus, Enter/Blur to save, Escape to revert, optimistic UI updating, and error toast rollback.
  - Implemented `updatePersonInlineFieldAction` with strict RBAC (`people:update`), transactional PostgreSQL mutation, automatic audit logging (`action: "person.updated"`), Bangladeshi phone validation, Ansar ID uniqueness verification, and automatic badge sort key recalculation (`badgeSortKey`).
  - Integrated inline editing across all 7 personnel columns in `GroupReportPreviewTable` (ব্যাজ নং, আইডি নং, কোড নং, নাম, মোবাইল নং, পিতা, মাতা) enabled for authorized editors (`canManage || canUpdate`).
  - Verified with `pnpm typecheck` (0 errors) and Vitest suite (17/17 passed).

- **Group Detail In-Page Tabbed View & Report Review Overhaul (group-detail-workspace.tsx, group-report-view.tsx, group-download-menu.tsx, group-header-card.tsx, app/(dashboard)/groups/[id]/page.tsx):**
  - Replaced the narrow slide-over `<Sheet>` for report review with an in-page tabbed workspace (`[সদস্য ব্যবস্থাপনা] | [প্রতিবেদন প্রিভিউ]`).
  - Created `<GroupDetailWorkspace>` orchestrator with bidirectional URL state synchronization (`?tab=report` / `?tab=roster`).
  - Created full-width `<GroupReportView>` featuring:
    - Sticky document summary bar with export slug, member count, and readiness status badge.
    - One-click direct export actions: PDF download, Excel download, and native document print.
    - Prominent discrepancy/warning banner with one-click return link to roster management if readiness issues exist.
    - Context strip displaying group supervisor leader notes, assistant leader position, and total printable roster rows.
    - Full 11-column responsive roster ledger table utilizing 100% of the desktop viewport without drawer squishing.
  - Eliminated the cramped `<Sheet>` from `<GroupDownloadMenu>`, wiring the dropdown's "রিপোর্ট প্রিভিউ" action to seamlessly switch to the in-page Report tab.
  - Complied strictly with shadcn/ui primitives (`Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`, `Button`), Base UI standards (`nativeButton={false}` on links), and Bengali typography invariants (no uppercase/tracking on Bengali text, `tabular-nums` for numbers).

- **Deputy Head & Assistant Deputy Head Total Group Independence (roster-engine.ts, group-service.ts, group-actions.ts, people-service.ts, readiness-validator.ts, person-panel.tsx, person-sheet-form.tsx, people-directory-client.tsx):**
  - Enforced strict domain invariant prohibiting individuals with `deputy_head` (উপ-প্রধান) or `assistant_deputy_head` (সহকারী উপ-প্রধান) designations from being assigned to any group, either as a group leader or as a group member (assistant group leader or regular member).
  - Excluded deputy heads from `listEligibleLeaders` and `listEligibleMembers` dropdown/search candidates so they cannot be selected for group roles.
  - Enforced server-side domain rejections in `createGroup`, `updateGroupLeader`, and `addMemberToGroup` with clear Bengali error messages.
  - Implemented automatic skip handling in `addMembersToGroup` during bulk assignment from `/people`, skipping deputy heads with explanatory feedback without aborting the batch.
  - Added guard in `updatePerson` blocking changes of designation to `deputy_head` or `assistant_deputy_head` if the person is currently an active group leader or member.
  - Hid the group assignment section entirely in `PersonPanel` for deputy heads and disabled/hid the group selector in `PersonSheetForm` when a deputy head designation is chosen.
  - Added critical `DEPUTY_ASSIGNED_TO_GROUP` safety audit issue to `validateCombinedReportReadiness`.
  - Comprehensive unit and integration test coverage added across domain and service layers.
- **Roster Search Row 1 False Assistant Badge Bugfix (roster-table.tsx):**
  - Fixed issue where searching roster members in `<RosterTable>` caused whoever appeared at index 0 of the filtered search results to display the Assistant Group Leader (`সহকারী`) badge and serial number `১`.
  - Replaced positional `index === 0` check with strict database-backed `member.membershipRole === "assistant_group_leader"`.
  - Passed `originalIndex` derived from unfiltered roster order so serial numbers reflect the member's true position in the group roster.
- **Roster Member Dynamic Search & Suggestions Overhaul (inline-add-member.tsx, group-actions.ts, group-service.ts, roster-table.tsx):**
  - Resolved member search failure by replacing static in-memory 200-item prefetch with debounced server action search (`searchEligibleMembersAction`).
  - Added bilingual digit normalization (`bnToEnDigits` / `enToBnDigits`) across `fullName`, `ansarId`, `badgeNoOriginal`, and `phone` in PostgreSQL query.
  - Implemented initial 10-item suggestion limit on combobox open, cleanly expanding into dynamic server search results on keystroke.
  - Removed redundant manual "সহকারী করুন" button from table rows since position 1 automatically determines the Assistant Group Leader.
  - Set `<Command shouldFilter={false}>` to eliminate client-side cmdk Unicode filtering conflicts.
- **Group Roster Drag-and-Drop Reordering & Assistant Leader Assignment (roster-table.tsx, group-service.ts, group-actions.ts, group-schemas.ts, schema.ts):**
  - Added persistent custom ordering for group members via `group_memberships.sort_order`.
  - Implemented `@dnd-kit/core` and `@dnd-kit/sortable` vertical drag handle (`GripVertical`) in `<RosterTable>`.
  - Automatically designated row 1 (`sort_order = 0`) as `assistant_group_leader` when adding the first member to an empty group and upon reordering.
  - Automatically promoted the next member when the assistant leader at row 0 is removed or transferred.
  - Disabled drag handles with helpful Bengali tooltip when search filters are active to prevent ambiguous partial ordering.
  - Synchronized reports (`group-report-service.ts`, `group-engine.ts`, `app/(dashboard)/groups/[id]/page.tsx`) to respect `sort_order`.
  - Successfully verified via unit, service integration, and production `next build`.
- **Enforced Mandatory Trail Rule for All Agent Sessions (AGENTS.md, GEMINI.md, .agents/rules/trail-first.md):**
  - Elevated Trail repo context graph rules to a top-level mandatory directive across AGENTS.md, GEMINI.md, and .agents/rules/trail-first.md.
  - Prohibited generic shell search (Get-ChildItem, grep -rn, find) and blind whole-file reads; mandated trail ask, trail grep, trail skeleton, and trail callers.
  - Mandated trail build after edits and token savings reporting.
- **Universal Sheet Close Removal & Header Streamlining (sheet.tsx, person-panel.tsx):**
  - Universally disabled default close (X) button across all sheets by setting showCloseButton={false} in components/ui/sheet.tsx.
  - Streamlined PersonPanel header by removing the monogram avatar box, removing the description subtitle, and removing redundant header badges (which are already presented in the credentials list).
  - Reduced person title size to text-lg font-semibold for crisp, compact administrative readability.
- **Create Group Flow De-Slop & Bulk Group Creation Overhaul (create-group-dialog.tsx, group-actions.ts, group-service.ts, group-schemas.ts):**
  - Completed `/better-interface` and `/grill-me` cross-discipline overhaul of `<CreateGroupDialog>` to eliminate AI slop, reduce cognitive friction, and elevate institutional craftsmanship.
  - Removed technical file-name export slug input (`exportSlugOverride`) entirely; export slugs are now auto-generated in the backend.
  - Introduced two accessible tabs: "একক গ্রুপ" (Single Group) and "একাধিক গ্রুপ (বাল্ক)" (Bulk Groups).
  - Single Group: Fast command-picker search with clear button (`X`), mobile input floor (`text-base sm:text-sm`), and a focused confirmation state showcasing the official `কমলা (গ্রুপ লিডার)` badge, tabular figures (`font-mono tabular-nums`), and a 1-click change action.
  - Bulk Groups: Multi-select roster checklist with master toggle, candidate search filter, selected counter (`Nটি গ্রুপ তৈরি হবে`), and transactional batch group creation (`createBulkGroupsAction`).
  - Added full test coverage for `createBulkGroupsAction` in `group-actions.test.ts`. Fully verified with zero regressions.
- **Person Detail Panel & Form Sheet Feedback Polish (person-panel.tsx, person-sheet-form.tsx):**
  - Added one-tap copy buttons to all person detail attributes (Name, Designation, Badge Category, Father Name, Mother Name, Ansar ID, Code No, Badge No, Phone) except registration date.
  - Elevated PersonPanel SheetHeader layout with unified avatar, copyable name, and integrated badge strip without action/close collisions.
  - Removed extraneous horizontal px padding on PersonSheetForm SheetHeader to align flush with form inputs.
  - Removed floating Close (X) button from PersonSheetForm via showCloseButton={false}.
  - Converted PersonSheetForm footer to a fixed, pinned footer with equally spanned (50/50) action buttons (বাতিল / সংরক্ষণ).
  - Verified 0 FAILs, 0 WARNs via scripts/lint.mjs.
- **Personnel Sheet UX & Design Taste Redesign (features/people/components/person-panel.tsx):**
  - Replaced disjointed 7-card tile layout ("Card Soup") with an executive tabular dossier layout grouping records into "প্রাতিষ্ঠানিক পরিচিতি ও তথ্যাদি", "ব্যক্তিগত ও যোগাযোগ তথ্য", and "সিস্টেম রেকর্ড ও অডিট".
  - Created an authoritative identity hero header featuring personnel monogram, full name, prominent badge chip (`ব্যাজ ১৬/২`), dual-cue badge category indicator, and operational status.
  - Eliminated header action button collisions with Sheet `<SheetClose>` trigger by giving clear margins and structured toolbar spacing.
  - Replaced static text with interactive utilities: one-tap copy buttons for Ansar ID, Code/Card No, and Badge No, plus direct `tel:` calling and copy button for phone numbers.
  - Resolved Bengali typography violations (`uppercase tracking-wider` and raw `font-mono`) by switching to standard case and `tabular-nums` in `Noto Sans Bengali`.
  - Expanded desktop width to `sm:max-w-xl` (576px) for optimal horizontal measure on wide viewports (1920×959).
  - Verified 0 FAILs and 0 WARNs via `scripts/lint.mjs`.
- **Proxy Route Protection & Redirect Loop Fix (proxy.ts, tests/unit/proxy.test.ts):**
  - Resolved ERR_TOO_MANY_REDIRECTS (HTTP 307 loop between /dashboard and /login) caused by proxy.ts redirecting /login to /dashboard on raw cookie presence alone.
  - Allowed /login and /forgot-password to pass through proxy so LoginPage safely validates session authenticity via getCurrentActor().
  - Updated tests/unit/proxy.test.ts to verify the loop-free proxy routing.

---

## Phase Status Summary

| Phase | Description | Status | Verification Gate |
|---|---|---|---|
| **Phase 0** | Product validation, repository inspection, and project bootstrap | ✅ **Completed** | Build, Lint, Typecheck, Unit Test passing; visual PDF analysis completed |
| **Phase 1** | Database foundation, authentication, and RBAC | ✅ **Completed** | Full core Drizzle schema + SQL migration, Better Auth, RBAC guards, admin bootstrap, audit service, login/users/audit UI |
| **Phase 2** | Designation catalogue and people management | ✅ **Completed** | Server-side CRUD, search, pagination, audit, unique Ansar ID constraint, natural badge sorting, accessible shadcn/ui directory |
| **Phase 3** | CSV import workflow | ✅ **Completed** | Stream-aware parsing, auto column mapping, dry-run validation, intra-batch & DB duplicate checks, transactional partial commit, accessible shadcn/ui wizard |
| **Phase 4** | Group management and roster workflows | ✅ **Completed** | 1 leader per group, assistant group leader #1, natural badge roster sort, atomic transfers, accessible shadcn/ui workbench |
| **Phase 5** | Domain rules and combined report data engine | ✅ **Completed** | Pure 4-tier hierarchy engine, natural badge sort, continuous serials, unassigned exclusion, readiness validation, preview workbench (119 tests passing) |
| **Phase 6** | Combined report PDF and XLSX outputs | ✅ **Completed** | Playwright Chromium PDF, ExcelJS, local Bornomala typography, exact A4 16 records/page visual match, RBAC export routes (128 tests passing) |
| **Phase 7** | Individual group report engine and outputs | ✅ **Completed** | Leader excluded from body, assistant 1st, natural badge sort, multi-tab Excel, bulk PDF, ZIP archive (154 tests passing) |
| **Phase 8** | Report snapshots, history, and audit completion | ✅ **Completed** | Immutable snapshot reproduction, private artifact storage, authorized downloads, audit search & diff viewer, report history workbenches (171 tests passing) |
| **Phase 9** | Production hardening, deployment, and acceptance testing | ⚪ Queued | Security audit, backups, end-to-end tests |

---

## UX Simplification Workstream (In Progress)

- Full audit, findings (C1–C4, H1–H9, L1–L9, P-1–P-8), target screen specs and a phased checklist (Phases A–F) are in **`docs/ux-flow-audit.md`**.
- **Confirmed decision (2026-11-01):** Report event metadata (event name, division, date) will be stored **in the database as a shared "current event"** for all users (see `docs/ux-flow-audit.md` §6), edited by Admin/Editor via a new `reports:configure` permission.
- Business rules, report engines, API routes and RBAC enforcement are unchanged by this workstream.

### Phase G: Personnel Directory & Role Presentation Feedback (Completed ✅)
1. **Personnel Table & Form Labels (`features/people/components/people-table.tsx`, `features/people/components/people-directory-client.tsx`, `features/people/components/person-details-dialog.tsx`, `features/people/components/person-panel.tsx`, `features/people/components/person-sheet-form.tsx`):**
   - Replaced default fallback label from `"সাধারণ সদস্য"` to official `"আনসার"` across the directory table, member inspection dialogs, and detail side-panel.
   - Updated designation filter select and creation form option from `"সাধারণ সদস্য (পদবি নেই)"` to `"আনসার (পদবি নেই)"`.
   - Added standard red badge (`লাল`) next to `"আনসার"` designation in the table, detail dialog, and detail panel to maintain visual parity with the other badge-bearing tiers.
   - Updated the group column in `PeopleTable` to display `"—”` (em-dash) for both group leader rows and top roles instead of rendering self-referencing links or text labels.
   - Updated the badge background color palette in `lib/badge-colors.ts` to match brand specifications: `"সবুজ"` (`#70e000`), `"হলুদ"` (`#ffd60a`), `"কমলা"` (`#f77f00`), and `"লাল"` (`#d62828`) with WCAG-compliant high-contrast foreground text.
2. **Page Size & URL Search Parameters Polish (`features/people/services/people-service.ts`, `app/(dashboard)/people/page.tsx`, `features/people/components/people-directory-client.tsx`, `tests/integration/people-service.test.ts`):**
   - Fixed rows-per-page clamping bug in `people-service.ts` where `Math.min(100, ...)` capped page sizes at 100, preventing the 200-row selection from loading 200 records. Raised cap to 200 to match `peopleQuerySchema` and UI options.
   - Wired full URL search parameters support for `page`, `pageSize`, and `designation` alongside existing `filter`, `q`, `person`, and `action=new`.
   - Added initial mount deduplication in `PeopleDirectoryClient` to avoid redundant fetching when server-side rendered data is already hydrated.

### Phase F: Global Helpers & Ergonomic Polish (Completed ✅)
1. **Command Palette & Header Search (`components/layout/command-palette.tsx`, `components/layout/app-header.tsx`, `features/search/actions/global-search-actions.ts`, `tests/features/search/global-search.test.ts`):**
   - Built global `Ctrl+K` / `⌘K` Command Palette Dialog backed by shadcn `Command` primitive and server-side global search action (`globalSearchAction`).
   - Integrated live debounced searching across:
     - **সদস্য**: Search by name, Ansar ID, original badge number, or phone; navigating opens `/people?person={id}` with the right-side profile panel directly engaged.
     - **গ্রুপ**: Search active groups by leader name, badge number, or export slug; navigating opens `/groups/[id]`.
     - **কাজ**: Direct operational shortcuts to register members (`/people?action=new`), create groups (`/groups?action=new`), import files (`/imports/new`), view reports (`/reports`), directory tables, and history.
   - Added interactive search trigger in `AppHeader` (desktop shortcut trigger with `⌘K` badge and responsive mobile search button).
2. **Text-Preserving `.xlsx` Import & Auto-Mapping Fast Path (`domain/imports/excel-parser.ts`, `features/imports/actions/import-actions.ts`, `features/imports/components/import-upload-step.tsx`, `features/imports/components/import-wizard.tsx`, `features/imports/components/import-preview-step.tsx`, `tests/domain/imports/excel-parser.test.ts`):**
   - Implemented `parseExcelToCsvString` extracting worksheets using `exceljs`, treating all cells strictly as text without numeric or date coercion, and preserving leading zeros in IDs, phones, and badge numbers.
   - Enhanced `uploadAndStageCsvAction` and `ImportUploadStep` to accept both `.xlsx` and `.csv` files up to 5MB.
   - Implemented automated skipping of Step 2 (column mapping) when all required fields (`name` and `ansar_id`) are auto-mapped, transitioning straight to Step 3 (Preview & Validation).
   - Added collapsible "কলাম মিলিয়ে দেখুন" option on Step 3 for on-demand mapping inspection and modification.
3. **Reversible Group Mutations with Undo Toasts (`features/groups/services/group-service.ts`, `features/groups/actions/group-actions.ts`, `features/groups/components/inline-add-member.tsx`, `features/groups/components/roster-table.tsx`, `features/groups/components/change-assistant-dialog.tsx`, `tests/integration/group-service.test.ts`):**
   - Extended `addMembersToGroupAction` to return generated `membershipIds`.
   - Wired `sonner` action toasts with `[পূর্বাবস্থা]` (undo) triggers across all reversible actions:
     - **সদস্য সংযোজন (Add Members):** Instant toast (`X জন সদস্য গ্রুপে যুক্ত হয়েছেন`) with `[পূর্বাবস্থা]` reversing the bulk addition.
     - **সদস্য অপসারণ (Remove Member):** Instant toast (`X-কে গ্রুপ থেকে অপসারণ করা হয়েছে`) with `[পূর্বাবস্থা]` restoring the membership with previous role.
     - **সহকারী নির্ধারণ (Set / Change Assistant):** Added `demoteAssistantGroupLeader` service/action; toast provides `[পূর্বাবস্থা]` restoring the prior assistant or returning the member to regular status.
4. **Actionable Empty States Across All Lists (`components/ui/empty-state.tsx`, Directory and History tables):**
   - Created reusable `<EmptyState />` component with icons, headings, localized descriptions, and primary/secondary next-action buttons.
   - Standardized empty states across:
     - Member directory (`people-table.tsx`): "+ নতুন সদস্য নিবন্ধন" and "ফাইল থেকে তালিকা আনুন".
     - Group directory (`group-directory-table.tsx`): "+ নতুন গ্রুপ তৈরি করুন" and filter reset.
     - Group roster (`roster-table.tsx`): Search clear and add member prompts.
     - Report history (`report-history-table.tsx`): Direct link to report center.
     - Import history (`import-history-table.tsx`): Direct link to file upload wizard.
     - Audit logs (`audit-logs/page.tsx`): Filter reset action.
     - User management & designation catalogue tables: Guided creation prompts.
5. **Base UI Select Label Resolution & People Deep Link Lifecycle Fixes:**
   - **Select Component Label Resolution (`components/ui/select.tsx`, `tests/unit/select.test.tsx`):** Enhanced `<Select />` with recursive children inspection (`extractItemsFromChildren` and `getLabelFromNode`) to automatically extract `{ value, label }` options from `<SelectItem>` elements and provide them to `@base-ui/react/select`'s `items` prop. Resolved issue where `<SelectValue>` displayed raw values (e.g., UUIDs, English numbers, or enum codes) instead of localized human labels across People, Groups, and Reports workbenches.
   - **Person Sheet URL Sync & Reopen Loop Fix (`features/people/components/people-directory-client.tsx`):** Fixed deep link lifecycle where closing `/people?person=[id]` re-triggered the initial fetch effect and reopened the panel in 0.5–1s. Added `initialPersonHandledRef` guard and immediate URL query string cleanup upon closing or editing.
6. **Quality & Release Gates Verification:**
   - `pnpm typecheck` passed with 0 errors.
   - `pnpm lint` passed with 0 errors and 0 warnings.
   - 51 Vitest test suites passed (209 tests total, 0 failures, including new `excel-parser` and `global-search` test suites).
   - Turbopack production build (`pnpm build`) compiled successfully with all static and dynamic routes.

### Phase E: Report Centre & Event Settings (Completed ✅)
1. **Schema & Migration (`server/db/schema/reports.ts`, `drizzle/migrations/20261101111920_daily_psynapse/migration.sql`):**
   - Created `report_event_settings` table: singleton row (`id = 'current'`), `event_name`, `division_name`, `report_date` (ISO date), `notes`, `updated_by_id`, and `updated_at`.
   - Generated Drizzle migration via `pnpm db:generate` and successfully applied to PostgreSQL with `pnpm db:migrate`.
2. **Authorization & RBAC Matrix (`domain/authorization/index.ts`, `project-overview.md`, `architecture.md`):**
   - Added `reports:configure` permission granted exclusively to `admin` and `editor` roles (`viewer` has read-only access).
   - Updated documentation and test suites to enforce and assert permission checks.
3. **Report Event Service & Server Actions (`features/reports/services/report-event-service.ts`, `features/reports/actions/report-event-actions.ts`, `features/reports/schemas/report-export-schema.ts`):**
   - Implemented `getCurrentReportEvent` with fallback to `defaultReportMetadata` when no row exists.
   - Implemented `updateCurrentReportEvent` validating with `reportEventSettingsSchema`, requiring `reports:configure`, updating the singleton row, and recording audit logs (`report_event.updated` with `beforeState` and `afterState`).
   - Cleaned `defaultReportMetadata.reportDate` to default to current date (`getTodayIsoDate()`).
   - Implemented ISO date to Bengali numerals date formatting helper (`formatIsoToBnDate`: `YYYY-MM-DD` -> `dd/mm/yyyy` in Bengali numerals).
   - Built server actions `getCurrentReportEventAction` and `updateCurrentReportEventAction` with path revalidation.
4. **Report Centre Workbench (`app/(dashboard)/reports/page.tsx`, `features/reports/components/report-centre-view.tsx`, `features/reports/components/edit-report-event-dialog.tsx`):**
   - Built unified `/reports` workbench replacing fragmented reporting pages with the 4-section architecture (§5.5):
     1. **চলতি অনুষ্ঠানের তথ্য:** Read-only event metadata card with inline `[সম্পাদনা]` button opening `EditReportEventDialog` featuring a Popover Calendar date picker.
     2. **প্রস্তুতি:** Grouped operational issues with direct fix links (`issue-fix-links.ts`), non-blocking warnings, and readiness status badge.
     3. **রিপোর্ট ডাউনলোড:** 3 download cards in a responsive grid:
        - *সম্মিলিত তালিকা:* {n} জন, instant `[PDF]` / `[Excel]` downloads with stored event metadata, and `[প্রিভিউ]` launching a bottom Sheet with `CombinedReportPreviewTable`.
        - *সকল গ্রুপ:* {n}টি গ্রুপ, instant `[PDF]` / `[Excel]` / `[ZIP]` download triggers.
        - *একটি গ্রুপ:* Interactive group selector dropdown with instant `[PDF]` / `[Excel]` downloads.
     4. **আগের রিপোর্ট:** Table displaying last 5 report runs (time, type badge, event details, row count, creator, and snapshot link), plus a link to `/reports/history`.
   - Standardized direct file downloads with `downloadReportFile` helper handling loading states, RFC 5987 / UTF-8 filenames, and real-time `sonner` toasts.
5. **Next.js Redirects & Legacy Dialog Modernization (`next.config.ts`, `app/(dashboard)/reports/combined/page.tsx`, `app/(dashboard)/reports/groups/page.tsx`, `features/groups/components/group-download-menu.tsx`):**
   - Configured permanent: false redirects from `/reports/combined` and `/reports/groups` to `/reports`.
   - Updated `GroupDownloadMenu` to use `downloadReportFile`.
   - Removed "কেবল স্ন্যাপশট সংরক্ষণ" button; direct downloads now initiate with stored event metadata.
6. **Quality & Release Gates Verification:**
   - `pnpm typecheck` passed with 0 errors.
   - `pnpm lint` passed with 0 errors and 0 warnings.
   - 49 Vitest test suites passed (203 tests total, 0 failures, including new `report-event-service` and authorization test suites).
   - Turbopack production build (`pnpm build`) compiled successfully with all static and dynamic routes.

### Phase B: Simplify the Shell & Language (Completed ✅)
1. **H1 — Simplified 4-Item Sidebar & Dedicated Admin Area (`components/layout/app-sidebar.tsx`, `components/admin/admin-sub-nav.tsx`, `app/(dashboard)/admin/page.tsx`, `next.config.ts`):**
   - Streamlined sidebar navigation to 4 core primary items for day-to-day operations: **হোম** (`/dashboard`), **সদস্য** (`/people`), **গ্রুপ** (`/groups`), **রিপোর্ট** (`/reports/combined`).
   - Grouped administration into a single **প্রশাসন** (`/users`) sidebar entry shown exclusively to users with `users:manage` permissions.
   - Built `<AdminSubNav />` horizontal tabs on all admin pages (`/users`, `/designations`, `/audit-logs`, `/imports`) with active highlights and clean Bengali labels: *ব্যবহারকারী*, *পদবি ক্যাটালগ*, *অডিট লগ*, *আমদানির ইতিহাস*.
   - Added Next.js redirects in `next.config.ts`: `/settings` -> `/dashboard`, `/admin` -> `/users`, and `/reports` -> `/reports/combined`.
2. **H2 — Home Readiness Checklist & Fast-Track Hub (`app/(dashboard)/dashboard/page.tsx`, `features/reports/lib/issue-fix-links.ts`, `tests/unit/issue-fix-links.test.ts`):**
   - Replaced developer stats dashboard with the 5-step operational readiness checklist (§5.2):
     1. সদস্য তালিকা যোগ করুন (with unassigned personnel status link)
     2. পদবি নির্ধারণ করুন (with missing leadership status link)
     3. গ্রুপ গঠন ও সদস্য বণ্টন (with empty groups link)
     4. সহকারী নির্ধারণ করুন (with missing assistant leader links)
     5. চূড়ান্ত রিপোর্ট যাচাই ও ডাউনলোড (direct export link)
   - Built shared helper `issue-fix-links.ts` that maps combined and group-level readiness issues to concise Bengali action messages (`X জন কোনো গ্রুপে নেই`, `Xটি গ্রুপে সহকারী নেই`) with deep-link filter URLs (`/people?filter=unassigned`, `/groups?filter=needs-assistant`, `/groups/{id}`).
   - Added unit test suite `tests/unit/issue-fix-links.test.ts` verifying issue grouping, counting, Bengali digit localization, and link routing (5/5 tests passing).
   - Added progress bar (`{completed}/৫ ধাপ সম্পন্ন`), quick launch bar (`+ নতুন সদস্য`, `+ নতুন গ্রুপ`, `ফাইল থেকে আনুন`, `রিপোর্ট ডাউনলোড`), and quick summary line (`মোট সদস্য · গ্রুপ · প্রস্তুত`).
3. **L8 — Header Simplification & Failure Alert Banner (`components/layout/app-header.tsx`):**
   - Removed permanent green "ডাটাবেজ সংযুক্ত" status pill to eliminate visual clutter; replaced with a global destructive alert banner rendered only if `/api/health` indicates a disconnected database state.
   - Removed technical role code badges (`ADMIN`, `OPERATOR`, `VIEWER`) and the `⌘B` sidebar toggle item from the user menu.
   - Simplified `+ নতুন` dropdown menu to 3 direct actions: **নতুন সদস্য**, **নতুন গ্রুপ**, and **ফাইল থেকে আনুন**.
   - Updated breadcrumbs route labels to plain Bengali without technical jargon.
4. **L1–L7, L9 — Plain Bengali Language Harmonization Across All Workbenches:**
   - Enforced the §7 glossary systematically: eliminated English terms in brackets and technical jargon across all routes.
   - Substituted "রোস্টার" -> "সদস্য তালিকা", "স্ন্যাপশট" -> "সংরक्षित কপি", "স্লাগ" -> "ফাইলের নাম", "সিএসভি ইম্পোর্ট" -> "ফাইল থেকে আনুন" / "আমদানির ইতিহাস", "পর্যবেক্ষণ" -> "ঠিক করা দরকার", "রপ্তানি" -> "ডাউনলোড".
   - Cleaned `people/page.tsx`, `people-table.tsx`, `roster-table.tsx`, `group-header-card.tsx`, `edit-slug-dialog.tsx`, `add-member-dialog.tsx`, `import-wizard.tsx`, `import-upload-step.tsx`, `import-mapping-step.tsx`, `export-report-dialog.tsx`, `group-export-dialog.tsx`, `readiness-alert-card.tsx`, `group-readiness-card.tsx`, and `report-history-table.tsx`.
   - Removed duplicate outer padding (P-8) on `/people` and flipped pagination text to natural Bengali reading order (`পৃষ্ঠা ১ / ১১`).
5. **Quality & Release Gates Verification:**
   - Strict TypeScript validation (`tsc --noEmit`) passed with 0 errors.
   - ESLint passed with 0 errors and 0 warnings.
   - 48 Vitest test suites passed (192 tests total, 0 failures, including new `issue-fix-links` unit tests).
   - Turbopack production build succeeded (`next build`) with 0 errors.

### Phase D: Group Workbench & Roster Flow Simplification (Completed ✅)
1. **Bulk Add Service & Integration Verification (`features/groups/services/group-service.ts`, `tests/integration/group-service.test.ts`):**
   - Verified transactional `addMembersToGroup` and `addMembersToGroupAction` handling multi-member addition in a single atomic transaction with individual audit trails (`group_membership.added`).
   - Added integration test verifying bulk assignment of multiple personnel, natural roster ordering, and status updates (11/11 tests passing).
2. **Simplified `/groups` Directory (`app/(dashboard)/groups/page.tsx`, `features/groups/components/group-directory-table.tsx`):**
   - Removed the 3 KPI cards in favor of a single compact Bengali summary line (`মোট Xটি গ্রুপ · Xটি গ্রুপে সহকারী নেই · Xটি গ্রুপে সদস্য নেই`).
   - Integrated URL-synced filter chips: `সব · সহকারী নেই · সদস্য নেই` (`?filter=all|needs-assistant|empty`) supporting Home readiness deep links.
   - Simplified table columns: `ক্র.` (Bengali serial), `গ্রুপ লিডার` (name + badge chip), `সহকারী` (name + badge, or a prominent "নেই" warning chip with inline `[নির্ধারণ করুন]` link), `সদস্য সংখ্যা`, and `অবস্থা` (`প্রস্তুত` / `ঠিক করা দরকার`).
   - Row-click navigation directly to `/groups/[id]` with keyboard accessibility (Enter/Space support).
   - Preserved `+ নতুন গ্রুপ` as primary header action with `?action=new` deep link.
3. **Streamlined Single-Column `/groups/[id]` Workbench (`app/(dashboard)/groups/[id]/page.tsx`, `features/groups/components/group-header-card.tsx`):**
   - Consolidated layout into a top-to-bottom single column, removing the 3-card header grid, in-page breadcrumbs, and redundant headings.
   - Replaced lengthy report policy text with a concise header tooltip (`ⓘ` "গ্রুপ লিডারের নাম রিপোর্টে ছাপা হয় না; শুধু ফাইলের নাম হিসেবে ব্যবহৃত হয়").
   - Added top-right readiness indicator (`✅ প্রস্তুত` / `⚠️ ঠিক করা দরকার`) driven by the pure domain report readiness validator, with an actionable issue banner when adjustments are needed.
   - Built assistant status bar featuring assistant name, badge, and inline `[পরিবর্তন]` button launching `ChangeAssistantDialog`.
   - Consolidated secondary actions into a `⋯` menu: `লিডার পরিবর্তন`, `ফাইলের নাম পরিবর্তন` (relabelled per L1), and `গ্রুপ আর্কাইভ` (with `AlertDialog`).
4. **Direct Download Menu & Instant Report Previews (`features/groups/components/group-download-menu.tsx`):**
   - Built `GroupDownloadMenu` with `PDF ডাউনলোড`, `Excel ডাউনলোড`, and `রিপোর্ট প্রিভিউ`.
   - Direct download triggers call `/api/reports/groups/[id]/pdf` and `/api/reports/groups/[id]/xlsx` using standard metadata without intermediate dialog friction.
   - Displays real-time `sonner` toasts during generation and download, with RFC 5987 / UTF-8 filename handling.
   - Integrated `Sheet` report preview workbench rendering `GroupReportPreviewTable`.
5. **Inline Multi-Add Member Bar (`features/groups/components/inline-add-member.tsx`):**
   - Replaced single-person modal dialog with an inline search & multi-select Popover Command bar above the roster table.
   - Allows selecting multiple candidates with interactive chips and adds them in a single batch via `addMembersToGroupAction` with instant toast feedback.
6. **Optimized Roster Table (`features/groups/components/roster-table.tsx`):**
   - Cleaned columns: `ক্র.`, `ব্যাজ নং`, `নাম` (with assistant highlight and badge), and `মোবাইল নং`.
   - When a group has no assistant leader, renders a prominent `[সহকারী করুন]` button directly on each row for 1-click assignment.
   - Row actions dropdown (`⋯`) for member promotion, inter-group transfer, and removal with `AlertDialog` confirmation.
7. **Redirect `/reports/groups/[id]` → `/groups/[id]` (`next.config.ts`, `app/(dashboard)/reports/groups/[id]/page.tsx`, `app/(dashboard)/reports/groups/page.tsx`):**
   - Added permanent-false Next.js redirect from `/reports/groups/:id` to `/groups/:id`.
   - Updated report directory links to navigate directly to `/groups/[id]`.
8. **Quality & Release Gates Verification:**
   - `pnpm typecheck` passed with 0 errors.
   - `pnpm lint` passed with 0 errors and 0 warnings.
   - 48 Vitest test suites passed (199 tests total, 0 failures).
   - Turbopack production build (`pnpm build`) compiled successfully with static/dynamic route generation.

### Phase C: People Page Redesign & Group Assignment (Completed ✅)
1. **Extended `findPeople` and Database Queries (`features/people/services/people-service.ts`, `features/people/schemas/people-schemas.ts`):**
   - Added support for new operational filter types (`all`, `unassigned`, `no-badge`, `duplicate-badge`, `archived`) aligned with domain readiness validation.
   - Included `designations.category` in item and count queries.
   - Implemented batch active group hydration returning `activeGroup: { groupId, leaderName, leaderBadge, role, isLeader, membershipId }` for each person.
   - Extended `getPersonById` to return the same structured `activeGroup` record.
   - Added `bulkArchivePeople` transactional service that archives selected people and deactivates any existing group memberships with individual audit trails.
2. **Transaction Bulk Group Operations (`features/groups/services/group-service.ts`, `features/groups/actions/group-actions.ts`, `features/groups/schemas/group-schemas.ts`):**
   - Implemented `addMembersToGroup` executing multi-member assignments within a single audited transaction, validating individual eligibility.
   - Added `addMembersToGroupAction` with RBAC assertion (`groups:assign`), input validation, and automatic cache revalidation for `/groups` and `/people`.
   - Added `getActiveGroupsSummary` service for lightweight combobox and dropdown population.
3. **Redesigned Member Table & Quick Filters (`features/people/components/people-table.tsx`, `features/people/components/people-directory-client.tsx`):**
   - Implemented row-level and select-all checkboxes for bulk operations.
   - Added dedicated **গ্রুপ** column linking directly to group detail views (`/groups/[id]`), rendering group leader name and badge, "লিডার" badges for leaders, and "গ্রুপ নেই" chips for unassigned members.
   - Conditionally hidden the "অবস্থা" column when filtering by specific active sets, utilizing row opacity for archived state.
   - Implemented row-click navigation opening the right-side `PersonPanel`, preserving interactive stop-propagation on checkboxes, links, and dropdowns.
   - Added responsive quick-filter pill buttons (`সব · গ্রুপহীন · ব্যাজ নেই · একই ব্যাজ · আর্কাইভ`) and moved designation filtering to a "আরও ফিল্টার" `Popover`.
   - Added direct outline button `[ফাইল থেকে আনুন]` (`/imports/new`) alongside primary `[+ নতুন সদস্য]` in the page header.
   - Implemented reactive URL synchronization for `?filter=`, `?q=`, and `?person=`.
4. **Interactive Person Panel (`features/people/components/person-panel.tsx`):**
   - Built right-side `Sheet` replacing `PersonDetailsDialog`.
   - Integrated full profile field inspection with clean Bengali formatting and an inline `[সম্পাদনা]` toggle to open the edit form.
   - Built inline group management card:
     - Clear notices for top-level designations (`deputy_head` / `assistant_deputy_head`) and group leaders.
     - Direct group transfer combobox with `transferMemberAction` integration.
     - Direct group assignment combobox for unassigned members with `addMemberToGroupAction`.
     - "গ্রুপ থেকে সরান" action backed by an `AlertDialog` and immediate toast feedback.
     - Secondary actions menu with `AlertDialog` confirmation for archiving and restoring.
5. **Optional Group Field in Create Form (`features/people/components/person-sheet-form.tsx`):**
   - Added optional "গ্রুপ নির্ধারণ (ঐচ্ছিক)" select field in `PersonSheetForm` for creation workflows, atomically assigning new members upon insertion.
6. **Sticky Bulk Action Bar:**
   - Displayed upon selecting 1+ members with selection counter, `[গ্রুপে দিন ▾]` dropdown menu, and `[আর্কাইভ]` confirmation dialog with batch actions.
7. **Quality & Release Gates Verification:**
   - `pnpm typecheck` passed with 0 errors.
   - `pnpm lint` passed with 0 errors and 0 warnings.
   - 48 Vitest test suites passed (198 tests total, 0 failures).
   - Turbopack production build (`pnpm build`) compiled successfully with static/dynamic route generation.
1. **C1 — Header Quick Action Deep Links (`app/(dashboard)/people/page.tsx`, `features/people/components/people-directory-client.tsx`, `app/(dashboard)/groups/page.tsx`, `features/groups/components/create-group-dialog.tsx`):**
   - Enabled `searchParams` parsing for `action=new`.
   - On `/people?action=new`, opens the `PersonSheetForm` drawer in create mode for authorized users and clears the param via `router.replace` without reloads.
   - On `/groups?action=new`, opens the `CreateGroupDialog` for authorized users and clears the param via `router.replace`.
2. **C2 — Removed Dead `/settings` Sidebar Link (`components/layout/app-sidebar.tsx`):**
   - Removed the 404-returning `/settings` navigation item from `adminNavItems` and cleaned up unused icon imports.
3. **C3 — Dynamic Breadcrumbs Without UUIDs (`components/layout/breadcrumb-context.tsx`, `components/layout/app-header.tsx`, `components/layout/app-shell.tsx`, detail pages):**
   - Built reactive `BreadcrumbTitleContext` and `<SetBreadcrumbTitle />` declarative title registration.
   - Added automated detection of UUIDs/hashes falling back to `"বিস্তারিত"` so raw database IDs never appear in header breadcrumbs.
   - Registered contextual human labels on `/groups/[id]` (leader name), `/reports/groups/[id]` (group slug), `/reports/history/[id]` (সংরক্ষিত কপি), and `/imports/[id]` (filename).
4. **C4 — Replaced Native Dialogs with `AlertDialog` and `sonner` Toasts (`components/ui/alert-dialog.tsx`, `components/ui/sonner.tsx`, `app/layout.tsx`, `group-header-card.tsx`, `roster-table.tsx`, `import-preview-step.tsx`):**
   - Installed shadcn `alert-dialog` (Base UI primitive) and `sonner`.
   - Mounted `<Toaster richColors position="top-right" />` in root layout.
   - Replaced all native `confirm()` and `alert()` calls across group archiving, roster member removal, and import batch cancellation with accessible `AlertDialog` modals and reactive `toast` feedback.
5. **H9 — Eliminated In-Page Duplicate Breadcrumbs (`app/(dashboard)/groups/[id]/page.tsx`, `app/(dashboard)/reports/combined/page.tsx`):**
   - Removed duplicate in-page `<nav aria-label="Breadcrumb">` elements, keeping the single authoritative, dynamic app-header breadcrumb trail and detail page back buttons.
6. **Quality & Release Gates Verification:**
   - Strict TypeScript validation (`tsc --noEmit`) passed with 0 errors.
   - ESLint passed with 0 errors.
   - 47 Vitest test suites passed (187 tests total, 0 failures).
   - Turbopack production build succeeded (`next build`).

---

## People Directory & Quality Hardening (Sorting, Page Size, Phone Formatting & Uppercase Codes)

### Work Delivered
1. **Organizational Hierarchy Sorting on `/people` (`features/people/services/people-service.ts`, `features/people/components/people-directory-client.tsx`, `tests/integration/people-service.test.ts`):**
   - Implemented SQL CASE ordering ensuring the directory table always strictly sorts by organizational hierarchy:
     1. উপ-প্রধান (`deputy_head`)
     2. সহকারী উপ-প্রধান (`assistant_deputy_head` sequentially ordered by `position_order` ASC: ১, ২, ৩...)
     3. গ্রুপ লিডার (`group_leader`)
     4. সাধারণ (সহকারী গ্রুপ লিডার ও সাধারণ পদবিবিহীন সদস্য naturally sorted by badge number ASC, then name, then ID).
   - Set `sortBy: "hierarchy"` as the default query sorting.
2. **User-Selectable Page Size Control (`features/people/components/people-directory-client.tsx`, `features/people/schemas/people-schemas.ts`, `app/(dashboard)/people/page.tsx`):**
   - Added accessible shadcn `Select` control in the directory pagination footer with options `[25, 50, 100, 200]`.
   - Set the default page size to 50 rows per page.
   - Preserves state and smoothly resets to page 1 upon changing page size.
3. **Bangladeshi Mobile Number Standardization (`domain/people/phone.ts`, `tests/domain/people/phone.test.ts`, `features/people/components/person-sheet-form.tsx`, `scripts/seed-master-data.ts`):**
   - Built dedicated formatting utility `formatBangladeshiPhone` standardizing numbers to `01XXX-XXX XXX` (e.g. `01794-799 114`).
   - Automatically prepends leading `0` if phone number starts without 0 (e.g., CSV imports or seed datasets where Excel dropped leading zero: `1914890139` -> `01914-890 139`).
   - Supports real-time progressive typing, strips international `+880` / `880` prefixes, translates Bengali numerals, and applies formatting in database mutations, CSV imports, seed scripts, and reports.
4. **Mandatory Uppercase for Ansar ID & Code / Card No (`features/people/schemas/people-schemas.ts`, `features/people/components/person-sheet-form.tsx`, `domain/imports/row-validator.ts`, `features/reports/generators/*`):**
   - Enforced uppercase transformations in real-time form typing (`.toUpperCase()`, `uppercase font-mono`).
   - Standardized Zod schema parsing and CSV import ingestion to always uppercase `ansarId` and `codeNo`.
   - Guaranteed uppercase rendering across PDF and Excel report generators.
5. **Verification & Quality Gates:**
   - 47 Vitest test suites passed (185 tests total, 0 failures).
   - Strict TypeScript validation (`tsc --noEmit`) passed with 0 errors.

---

## Brand-Grade App Shell Modernization (Solid Matte Minimalist)

### Work Delivered
1. **Dual-State Collapsible Sidebar Architecture (`components/layout/app-sidebar.tsx`, `components/layout/app-shell.tsx`):**
   - Transformed desktop sidebar from static 256px container into a smooth dual-state collapsible sidebar (Full Width 240px `w-60` ↔ Compact Icon Rail 64px `w-16`).
   - Added `Cmd+B` / `Ctrl+B` global keyboard shortcut with input-field protection and `localStorage` preference persistence (`cpds:sidebar:collapsed`).
   - Integrated shadcn `Tooltip` in rail mode so icons display instant accessible Bengali tooltips on hover with offset.
   - Replaced dual-language clutter with pure, confident Bengali typography (`ড্যাশবোর্ড`, `ব্যক্তি তালিকা`, `গ্রুপ ব্যবস্থাপনা`, `সম্মিলিত রিপোর্ট`).
   - Added left-edge active indicator bars (`before:w-1 before:bg-primary`) and minimalist typography brand mark (`CPDS • আনসার ডিভিশন`) with zero pulse animations.
2. **Action-Oriented Frosted/Matte Header (`components/layout/app-header.tsx`):**
   - Implemented dynamic interactive breadcrumb trail (`Breadcrumb`) automatically mapping route paths to localized hierarchy (`হোম / গ্রুপ ব্যবস্থাপনা / বিস্তারিত`).
   - Added global `+ নতুন` quick launcher dropdown (`DropdownMenu`) allowing authorized admins/editors to register personnel, create groups, or launch CSV imports from anywhere.
   - Replaced loud dev badges and pulsing dots with a discreet solid database health indicator and tooltip (zero pulse dots).
   - Composed rich User Profile Dropdown (`Avatar` + `DropdownMenu`) featuring initials avatar, role badge, system audit links, keyboard shortcut cue, and confirmed logout.
3. **shadcn/ui Suite Expansion (`components/ui/tooltip.tsx`, `components/ui/avatar.tsx`, `components/ui/breadcrumb.tsx`):**
   - Installed official `@base-ui/react` shadcn components for Tooltip, Avatar, and Breadcrumb.
   - Wrapped root layout with `TooltipProvider` in `app/layout.tsx`.
   - Stripped invalid `uppercase` and `tracking-wide` from `BreadcrumbList` in accordance with Bengali typography invariants.
4. **Verification & Quality Gates:**
   - 45 Vitest test suites passed (171 tests total, 0 failures).
   - Strict TypeScript validation (`tsc --noEmit`) passed with 0 errors.

---

## Phase 8 Completion Record

### Work Delivered
1. **Database Migration for Report Runs Schema (`server/db/schema/reports.ts`, migration `20261101030253_deep_callisto`, `tests/integration/report-runs-schema.test.ts`):**
   - Added `notes: text("notes")` and `zipStorageKey: text("zip_storage_key")` to `report_runs`.
   - Generated and applied Drizzle migration to PostgreSQL database.
   - Verified schema persistence and queryability via integration test.
2. **Private Artifact Storage Layer (`server/storage/report-storage.ts`, `tests/unit/report-storage.test.ts`):**
   - Built `saveReportArtifact`, `readReportArtifact`, `deleteReportArtifact`, and `getStorageRoot`.
   - Strict path traversal guards preventing directory escape outside `storage/reports`.
   - Stores files with sanitized filenames and returns portable relative keys.
   - Added `storage/` to `.gitignore` to prevent committing generated report binaries.
3. **Comprehensive Group Mutation Audit Instrumentation (`features/groups/services/group-service.ts`, `tests/integration/group-service-audit.test.ts`):**
   - Instrument audit events across all 8 group mutation operations: `group.created`, `group.leader_updated`, `group.slug_updated`, `group.archived`, `group_membership.added`, `group.assistant_leader_set`, `group_membership.transferred`, `group_membership.removed`.
   - Transactionally captured before/after state diffs with actor attribution.
4. **Report Snapshot Persistence & Deterministic Reproduction Engine (`features/reports/services/snapshot-service.ts`, `features/reports/schemas/snapshot-schemas.ts`, `features/reports/actions/snapshot-actions.ts`, `tests/features/reports/snapshot-service.test.ts`):
   - Implemented atomic `recordReportRunAndSnapshot` saving report runs, frozen snapshot JSON, optional disk artifacts, and audit logs.
   - Implemented deterministic `reproduceReportFromSnapshot` regenerating identical PDF/XLSX/ZIP files directly from frozen snapshot data even if live personnel records change or are deleted.
   - Integrated automated snapshot recording across all export routes (`/api/reports/combined/pdf`, `/api/reports/combined/xlsx`, `/api/reports/groups/[id]/pdf`, `/api/reports/groups/[id]/xlsx`, `/api/reports/groups/all/pdf`, `/api/reports/groups/all/xlsx`, `/api/reports/groups/all/zip`).
   - Added manual "Save Snapshot" action and notes input in report export dialogs.
5. **Authorized Historical Report Download Route (`app/api/reports/history/[id]/download/route.ts`, `tests/features/reports/history-download-route.test.ts`):**
   - Implemented `GET /api/reports/history/[id]/download?format=pdf|xlsx|zip`.
   - Enforced server-side `reports:export` authorization.
   - Implemented dual-path caching: streams cached artifact from disk when available, falls back to deterministic on-demand reproduction and lazily caches the result.
6. **Admin Audit Log Search, Entity Filtering & Visual Diff Viewer (`features/audit/services/audit-service.ts`, `features/audit/components/audit-diff-viewer.tsx`, `features/audit/components/audit-search-filter-bar.tsx`, `app/(dashboard)/audit-logs/page.tsx`, `tests/features/audit/audit-search.test.ts`):
   - Extended `listAuditLogsForAdmin` with text search and entity/action filters.
   - Built accessible visual `AuditDiffViewer` showing before/after state diffs with field labels and color coding.
   - Added search filter bar with debounce and URL parameter sync on `/audit-logs`.
7. **Accessible shadcn/ui Report History Workbenches (`features/reports/components/report-history-table.tsx`, `features/reports/components/snapshot-detail-view.tsx`, `app/(dashboard)/reports/history/page.tsx`, `app/(dashboard)/reports/history/[id]/page.tsx`, `components/layout/app-sidebar.tsx`, `tests/features/reports/history-workbenches.test.ts`):
   - Built `/reports/history` listing page with filter tabs (All, Combined, Single Group, All Groups), text search, row counts, notes, and direct snapshot view links.
   - Built `/reports/history/[id]` snapshot detail page with metadata card, frozen roster table with color badges, and direct PDF/XLSX/ZIP historical download buttons.
   - Added sidebar navigation link under Reports (`প্রতিবেদন ইতিহাস`).
8. **RFC 5987 / RFC 6266 Unicode Content-Disposition Fix (`lib/content-disposition.ts`, `tests/unit/content-disposition.test.ts`):**
   - Fixed `TypeError: Cannot convert argument to a ByteString because the character at index ... is greater than 255` when exporting single group reports with Bengali identifiers (e.g. `নাজমুস_সাকিব`).
   - Implemented RFC 5987 / RFC 6266 standard encoding (`filename*="UTF-8''..."` and safe ASCII fallback `filename="..."`) across export and download routes (`/api/reports/groups/[id]/xlsx`, `/api/reports/groups/[id]/pdf`, `/api/reports/history/[id]/download`).
   - Updated client `GroupExportDialog` to safely resolve filenames from headers or default props.
   - 45 Vitest test files passed (171 tests total, 0 failures).
   - Strict TypeScript check (`tsc --noEmit`) passed with 0 errors.
   - ESLint passed with 0 errors.
   - Next.js 16 Turbopack production build succeeded (`pnpm build`).

---

## Phase 7 Completion Record

### Work Delivered
1. **Pure Group Report Domain Engine & Identifier Sanitizer (`domain/reports/group-engine.ts`, `domain/reports/types.ts`, `tests/domain/reports/group-engine.test.ts`):**
   - Implemented `buildGroupReportPayload`: strictly excludes the group leader from report rows, places Assistant Group Leader on Row 1, sorts remaining members naturally ascending by badge number, restarts serials at 1 (`serialNo`, `serialNoBn`), and derives `লাল` badge color labels.
   - Implemented `sanitizeExcelSheetName`: cleans prohibited characters (`\\ / ? * [ ] :`), enforces $\le 31$ chars, and handles sheet name collisions deterministically (`slug`, `slug-2`).
   - Implemented `validateGroupReportReadiness`: surfaces warnings for missing assistant leaders, empty rosters, and missing badge numbers.
   - Implemented `buildAllGroupsReportPayload`: consolidates all active groups with unique tab identifiers.
2. **ExcelJS Single Group & Consolidated Multi-Tab Generator (`features/reports/generators/group-excel-generator.ts`, `tests/features/reports/group-excel-generator.test.ts`):**
   - Built single group workbook generator with sheet named after `exportSlug`.
   - Built consolidated multi-group workbook generator creating a separate worksheet tab for every active group.
   - Replicated exact 2-row merged table headers, thin borders, centered alignments, and A4 portrait print scaling.
3. **HTML/CSS Group Print Template & Consolidated PDF Engine (`features/reports/generators/group-html-template.ts`, `tests/features/reports/group-html-template.test.ts`):**
   - Implemented `renderSingleGroupHtml`: standard A4 portrait layout with 16 records per page, inlined Bornomala base64 fonts, repeated invocations, title, and metadata, blank handwriting cells, centered signature block, and 100% exclusion of leader details.
   - Implemented `renderAllGroupsHtml`: renders multi-group PDF book with strict `page-break-before: always` per group, enabling single-pass Playwright Chromium generation.
4. **Streaming ZIP Archive Generator (`features/reports/generators/zip-generator.ts`, `tests/features/reports/zip-generator.test.ts`):**
   - Built `createZipArchive` using JSZip, generating compressed in-memory ZIP buffers of individual group PDF documents.
5. **Relational Query Service (`features/reports/services/group-report-service.ts`, `tests/integration/group-report-service.test.ts`):**
   - Implemented `getGroupReportData` and `getAllGroupsReportData` querying `groups`, `group_memberships`, and `people`.
   - Enforced server-side RBAC validation (`reports:view` / `reports:export`).
6. **Server-Enforced Export Route Handlers (`app/api/reports/groups/*`, `tests/features/reports/group-export-routes.test.ts`):**
   - Implemented 5 dedicated streaming endpoints:
     - `POST /api/reports/groups/[id]/pdf` (single group PDF)
     - `POST /api/reports/groups/[id]/xlsx` (single group XLSX)
     - `POST /api/reports/groups/all/xlsx` (consolidated multi-tab XLSX)
     - `POST /api/reports/groups/all/pdf` (consolidated multi-group PDF book)
     - `POST /api/reports/groups/all/zip` (bulk ZIP containing individual group PDFs)
   - Enforced server-side `reports:export` authorization checks.
7. **Accessible shadcn/ui Group Report Workbenches (`app/(dashboard)/reports/groups/*`, `features/reports/components/*`, `app/(dashboard)/groups/[id]/page.tsx`):**
   - Built `/reports/groups` directory page with summary KPI cards, bulk export dialog, and groups overview table.
   - Built `/reports/groups/[id]` preview workbench with `GroupReadinessCard`, live `GroupReportPreviewTable`, and single export modal.
   - Added direct shortcut navigation from `/groups/[id]` to `/reports/groups/[id]`.
8. **Quality & Release Gates Verification:**
   - 38 Vitest test suites passed (154 tests total, 0 failures).
   - Strict TypeScript validation (`tsc --noEmit`) passed with 0 errors.
   - ESLint passed with 0 errors.
   - Next.js 16 Turbopack production build succeeded (`pnpm build`).

---

## Phase 6 Completion Record

### Work Delivered
1. **Local Bornomala Font Bundling & Base64 Inliner (`public/fonts/bornomala/*`, `features/reports/generators/font-assets.ts`, `tests/features/reports/font-assets.test.ts`):**
   - Bundled user-preferred `Bornomala-Regular.ttf` and `Bornomala-Bold.ttf` directly into repository assets.
   - Built in-memory base64 `@font-face` cache ensuring 100% offline determinism and perfect Bengali conjunct (যুক্তবর্ণ) ligature rendering.
2. **Pixel-Accurate Multi-Page HTML/CSS Template Engine (`features/reports/generators/combined-html-template.ts`, `tests/features/reports/combined-html-template.test.ts`):**
   - Implemented exact visual recreation of `docs/references/combined-report.pdf`:
     - Standard A4 portrait layout (210mm x 297mm) with 12mm print margins.
     - 16 person records per page container (`page-break-after: always`).
     - Repeated invocations on every page (`ইয়া আল্লাহ্!`, `ইয়া রাহমানু!!`, `ইয়া রাহীম!!!`).
     - Centered title (`বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা`) and 3-part metadata bar (`অনুষ্ঠানের নামঃ`, `বিভাগঃ`, `তারিখঃ`).
     - 7 primary columns with nested 2-subrow structure per person record.
     - Blank handwriting cells for `স্বাক্ষর` (Signature), `তারিখ` (Date), and `মন্তব্য` (Remarks).
     - Centered signature block on every page (`উপ-প্রধান/সহকারী উপ-প্রধান`).
3. **Playwright Chromium PDF Generator (`features/reports/generators/pdf-generator.ts`, `tests/features/reports/pdf-generator.test.ts`):**
   - Integrated Playwright Chromium with automated process lifecycle management, timeouts, and resource cleanup.
   - Verified PDF output generation matching exact `%PDF-` signature.
4. **ExcelJS Combined Worksheet Generator (`features/reports/generators/excel-generator.ts`, `tests/features/reports/excel-generator.test.ts`):**
   - Built single `Combined` worksheet generator matching the official 4-tier data sequence.
   - Configured merged 2-row table headers, column widths, thin borders, centered alignments, and A4 portrait print scaling (`fitToWidth: 1`).
5. **Secure Server-Enforced Route Handlers (`app/api/reports/combined/pdf/route.ts`, `app/api/reports/combined/xlsx/route.ts`, `features/reports/schemas/report-export-schema.ts`, `tests/features/reports/export-routes.test.ts`):**
   - Created Zod validation schema for custom report metadata with sensible Bengali defaults.
   - Protected endpoints with server-side `reports:export` authorization checks (allowing Admin, Editor, and Viewer).
   - Handled streaming responses with standard MIME types and attachment headers (`combined-report.pdf`, `combined-report.xlsx`).
6. **Accessible shadcn/ui Export Report Dialog (`features/reports/components/export-report-dialog.tsx`, `features/reports/components/combined-report-preview-table.tsx`):**
   - Composed modal dialog using shadcn primitives allowing live inspection and customization of Event Name, Division, Location, and Date.
   - Integrated PDF and XLSX download action buttons with loading spinners, error alerts, and direct browser blob downloads.
7. **Visual Reference Fixture Verification (`scripts/generate-sample-pdf.ts`, `docs/references/combined-report-generated.pdf`, `docs/references/combined-report-generated.xlsx`):**
   - Generated full 48-record fixture matching the reference dataset.
   - Verified generated PDF contains exactly 3 pages (16 records/page).
8. **Quality & Release Gates Verification:**
   - 31 Vitest test suites passed (128 tests total, 0 failures).
   - Strict TypeScript validation (`tsc --noEmit`) passed with 0 errors.
   - ESLint passed with 0 errors.
   - Next.js 16 Turbopack production build succeeded (`pnpm build`).

---

---

## Phase 5 Completion Record

### Work Delivered
1. **Pure Badge-Type Mapper & Bengali Numeral Formatter (`domain/reports/badge-type-mapper.ts`, `domain/reports/types.ts`, `tests/domain/reports/badge-type-mapper.test.ts`):**
   - Implemented `getBadgeTypeLabel`: maps organizational categories and membership roles to official Bengali color labels (`উপ-প্রধান` $\rightarrow$ `সবুজ`, `সহকারী উপ-প্রধান` $\rightarrow$ `হলুদ`, `গ্রুপ লিডার` $\rightarrow$ `কমলা`, `সহকারী গ্রুপ লিডার` / `সাধারণ সদস্য` $\rightarrow$ `লাল`).
   - Implemented `enToBnDigits`: converts ASCII numbers into Bengali numerals (`0-9` $\rightarrow$ `০-৯`) for continuous report serials and display formats.
2. **Pure Report Readiness Validator & Unassigned Exclusion Engine (`domain/reports/readiness-validator.ts`, `tests/domain/reports/readiness-validator.test.ts`):**
   - Implemented `isPersonIncludedInCombinedReport`: enforces user-confirmed rule that unassigned personnel without an active group assignment or leadership role are strictly excluded from the combined report rows.
   - Implemented `validateCombinedReportReadiness`: audits candidate personnel and active groups to compute tier counts, unassigned counts, and surface structured non-blocking issues (`UNASSIGNED_ACTIVE_PERSONNEL`, `MISSING_BADGE_NUMBER`, `DUPLICATE_BADGE_NUMBER`, `MISSING_DEPUTY_HEAD`, `GROUP_MISSING_ASSISTANT_LEADER`).
3. **Pure 4-Tier Combined Report Hierarchy Engine (`domain/reports/combined-engine.ts`, `tests/domain/reports/combined-engine.test.ts`):**
   - Implemented `buildCombinedReportRows`: strictly partitions and orders candidates into the official 4-tier sequence:
     - **Tier 1:** `উপ-প্রধান` (Deputy Head) first.
     - **Tier 2:** `সহকারী উপ-প্রধান` (Assistant Deputy Heads) sorted strictly by `positionOrder ASC` (১, ২, ৩...).
     - **Tier 3:** All `গ্রুপ লিডার` (Group Leaders) naturally sorted ascending by badge number (`compareBadgeNumbers`).
     - **Tier 4:** All active group members (both assistant group leaders and regular members) in one flat global list, sorted ascending by natural badge number (`compareBadgeNumbers`).
   - Guarantees zero group headings/blocks, zero group leader duplication, and generates continuous 1-based report serials (`serialNo: 1..N`, `serialNoBn: '১'..'N'`) without mutating underlying people records.
4. **Relational Query Service & Server Actions (`features/reports/services/combined-report-service.ts`, `features/reports/actions/report-actions.ts`, `tests/integration/combined-report-service.test.ts`):**
   - Implemented `getCombinedReportData`: executes efficient relational queries across `people`, `designations`, `groups`, and `group_memberships`, feeds candidates to pure domain engines, and returns full `CombinedReportPayload`.
   - Enforced server-side `reports:view` RBAC authorization for Admin, Editor, and Viewer roles.
   - Implemented `getCombinedReportPreviewAction` Server Action with actor authentication.
5. **Accessible shadcn/ui Combined Report Preview Workbench (`app/(dashboard)/reports/combined/*`, `features/reports/components/*`):**
   - Built `/reports/combined` route with breadcrumb navigation.
   - Built `ReadinessAlertCard`: displays total included rows, tier distribution metrics, unassigned worker warnings, readiness status badges, and issue alerts.
   - Built `CombinedReportPreviewTable`: responsive TanStack/shadcn Table with search filtering, tier filter tabs (`সব`, `উপ-প্রধান`, `সহকারী উপ-প্রধান`, `গ্রুপ লিডার`, `সদস্য`), OKLCH badge color indicators (`সবুজ`, `হলুদ`, `কমলা`, `লাল`), and monospace tabular numbers.
6. **Quality & Release Gates Verification:**
   - 25 Vitest test suites passed (119 tests total, 0 failures).
   - Strict TypeScript validation (`tsc --noEmit`) passed with 0 errors.
   - ESLint passed with 0 errors.
   - Next.js 16 Turbopack production build succeeded (`pnpm build`).

---

## Phase 4 Completion Record

### Work Delivered
1. **Pure Domain Roster Engine (`domain/groups/roster-engine.ts`, `tests/domain/groups/roster-engine.test.ts`):**
   - Implemented `sortRosterMembers`: strictly places Assistant Group Leader (`assistant_group_leader`) at index 0, followed by regular members (`regular_member`) naturally sorted ascending by badge number (`computeBadgeSortKey`).
   - Implemented `computeGroupExportSlug`: converts leader badge and name into canonical Excel worksheet and PDF identifiers (e.g., leader badge `16/2` + name `Nazmus Sakib` => `2-nazmus_sakib`), supporting non-slash prefixes, Bengali numerals, and manual overrides.
   - Implemented `validateMembershipEligibility`: pure invariant validator enforcing leader separation (group leader cannot appear in roster), cross-group leader exclusivity, and single-active-membership guarantees.
2. **Groups & Memberships Service Layer (`features/groups/services/group-service.ts`, `tests/integration/group-service.test.ts`):**
   - Implemented `listGroups`: retrieves all active groups with joined leader records, assistant leader info, active member counts, and computed export slugs.
   - Implemented `getGroupById`: retrieves group details with full sorted roster and status indicators.
   - Implemented `createGroup`: enables creating a group with only a group leader initially (draft state), validating leader eligibility and recording transactional audit logs.
   - Implemented `updateGroupLeader` and `updateGroupExportSlug`.
   - Implemented `addMemberToGroup`, `setAssistantGroupLeader`, and `removeMemberFromGroup`: enforces transactional assistant swapping (demoting existing assistant when a new one is designated).
   - Implemented `transferMember`: atomically deactivates membership in source group and enrolls member in target group inside a single PostgreSQL transaction.
   - Implemented `archiveGroup`: safely archives group and deactivates active memberships.
   - Implemented candidate queries `listEligibleLeaders` and `listEligibleMembers` for unassigned personnel selection.
3. **Server Actions & RBAC Guards (`features/groups/actions/group-actions.ts`, `features/groups/schemas/group-schemas.ts`, `tests/features/groups/group-actions.test.ts`):**
   - Defined strict Zod validation schemas for all group and membership operations.
   - Enforced server-side permissions: `groups:create` for group creation, `groups:update` for leader/slug/archive mutations, `groups:assign` for member additions/removals/transfers. Rejects Viewer mutations with 403 Forbidden.
   - Revalidated Next.js cache paths (`/groups`, `/groups/[id]`).
4. **Accessible shadcn/ui Group Directory (`app/(dashboard)/groups/*`, `features/groups/components/*`):**
   - Built `/groups` directory displaying summary metrics cards (Total Active Groups, Total Assigned Members, Groups Needing Assistant Leader).
   - Built `GroupDirectoryTable` with search filtering, responsive column layout, status badges, and direct links to `/groups/[id]`.
   - Built `CreateGroupDialog` with candidate search, leader preview, and slug override configuration.
5. **Dedicated Group Detail & Roster Workbench (`app/(dashboard)/groups/[id]/*`, `features/groups/components/*`):**
   - Built `/groups/[id]` route with breadcrumb hierarchy.
   - Composed `GroupHeaderCard` showing Group Leader card, derived orange badge, report policy notice, assistant leader status card, and export slug editor.
   - Built `RosterTable` strictly rendering Assistant Group Leader on Row 1 (accented highlight and badge) followed by naturally sorted members, with action dropdowns (promote to assistant, transfer to another group, remove).
   - Built `AddMemberDialog` for unassigned personnel lookup and role selection.
   - Built `TransferMemberDialog` for seamless inter-group transfers.
   - Built `EditLeaderDialog` and `EditSlugDialog`.
6. **Quality & Release Gates Verification:**
   - 21 Vitest test suites passed (99 tests total, 0 failures).
   - Strict TypeScript validation (`tsc --noEmit`) passed with 0 errors.
   - ESLint passed with 0 errors.
   - Next.js 16 Turbopack production build succeeded (`pnpm build`).

---

## Phase 3 Completion Record

### Work Delivered
1. **Stream-Aware CSV Parser Domain Module (`domain/imports/csv-parser.ts`, `tests/domain/imports/csv-parser.test.ts`):**
   - Integrated `csv-parse` with `cast: false` to guarantee all textual identifiers (phone numbers, Ansar IDs, card/code numbers, badge strings) retain leading zeros and are never converted into numbers, dates, or scientific notation.
   - Handled UTF-8 BOM (`\uFEFF`) transparently, stripped line noise, trimmed values, and supported quoted newlines and commas.
2. **Column Header Auto-Detection & Mapping Engine (`domain/imports/column-mapper.ts`, `tests/domain/imports/column-mapper.test.ts`):**
   - Implemented regex-based header synonym matching for standard Bengali (`নাম`, `আইডি নং`, `কার্ড নং`, `মোবাইল নং`, `ব্যাজ নং`, `পিতা`, `মাতা`, `পদবি`) and English headers.
   - Identified unmapped columns and flagged missing required fields (`name`, `ansar_id`).
   - Implemented `applyColumnMapping` transforming raw rows into canonical personnel records.
3. **Row-Level Pre-Flight Validator & Duplicate Detection (`domain/imports/row-validator.ts`, `tests/domain/imports/row-validator.test.ts`):**
   - Enforced schema validation: required `name` and `ansar_id`.
   - Built intra-batch deduplication catching duplicate Ansar IDs appearing across multiple rows in the same CSV file.
   - Built database collision detection checking existing active Ansar IDs before write.
   - Dynamically resolved designation names against active catalogue entries (`name_bn` or `code`).
   - Computed deterministic natural badge sort keys (`computeBadgeSortKey`).
   - Generated structured Bengali error/warning issues (`MISSING_NAME`, `MISSING_ANSAR_ID`, `DUPLICATE_ANSAR_ID_IN_FILE`, `DUPLICATE_ANSAR_ID_IN_DATABASE`, `UNKNOWN_DESIGNATION`).
4. **Staged Import Service & Atomic Partial Commit (`features/imports/services/import-service.ts`, `tests/integration/import-service.test.ts`):**
   - Leveraged existing `import_batches` and `import_rows` tables for a clean multi-stage lifecycle (`staged` -> `validated` -> `committed` / `cancelled`).
   - Implemented `createImportBatch`: chunks raw rows into `import_rows` in batches of 500, sets initial status `staged`.
   - Implemented `validateStagedBatch`: executes validation against database snapshot, updates row validation states (`valid`, `warning`, `invalid`, `duplicate`), sets default resolution action (`insert` vs `skip`), and records audit event.
   - Implemented `commitImportBatch`: runs inside an atomic PostgreSQL transaction (`db.transaction`), inserts all valid/warning rows into `people`, links `committed_person_id` in `import_rows`, updates batch totals, and records transactional audit event. Full rollback guaranteed on database errors.
   - Implemented `cancelImportBatch`, `getImportBatch`, and `listImportBatches`.
5. **Server Actions & RBAC Authorization (`features/imports/actions/import-actions.ts`, `tests/features/imports/import-actions.test.ts`):**
   - Enforced `imports:manage` server-side permission: Admin and Editor can stage, validate, and commit; Viewers are rejected with 403 Forbidden.
   - Validated file constraints (max 5MB, `.csv` extension, non-empty content).
   - Computed SHA-256 file hash for batch tracking and idempotency.
   - Revalidated Next.js cache paths (`/people`, `/imports`).
6. **Accessible shadcn/ui Multi-Step Wizard & History Interface (`features/imports/components/*`, `app/(dashboard)/imports/*`):**
   - Composed 4-step wizard (`ImportWizard`):
     - Step 1: `ImportUploadStep` (dropzone, file picker, sample CSV template download, error alerts).
     - Step 2: `ImportMappingStep` (interactive table with field definitions, required badges, and dropdown selectors for CSV columns).
     - Step 3: `ImportPreviewStep` (metrics summary cards, filter tabs for all/valid/issues, TanStack/shadcn Table with status badges and error lists, partial commit explanation banner, commit button).
     - Step 4: `ImportResultsStep` (success confirmation, count of committed personnel, direct links to `/people` and batch details).
   - Built `/imports` history page (`ImportHistoryTable`) displaying historical batches, status badges, row metrics, and links.
   - Built `/imports/[id]` batch detail page allowing full post-import inspection of rows, validation states, and committed links.
   - Installed and styled shadcn `progress` and `tabs` components.
7. **Quality & Release Gates Verification:**
   - 18 Vitest test suites passed (69 tests total).
   - Strict TypeScript validation (`tsc --noEmit`) passed with 0 errors.
   - ESLint passed with 0 errors.
   - Next.js 16 Turbopack production build succeeded (`pnpm build`).

---

## Phase 2 Completion Record

### Work Delivered
1. **Database Migration for Unique Ansar ID (`server/db/schema/people.ts`, `drizzle/migrations/20261031194741_rare_invaders/`):**
   - Added partial unique index on `people.ansar_id` (`WHERE ansar_id IS NOT NULL AND ansar_id != ''`).
   - Generated and applied reviewed PostgreSQL migration to Neon database (`pnpm db:migrate`).
   - Tested database rejection of duplicate non-empty Ansar IDs and verified multiple null/empty rows are safely permitted.
2. **Pure Natural Badge Number Sorter (`domain/people/badge-sorter.ts`):**
   - Implemented `bnToEnDigits` normalizing Bengali numerals (`০-৯`) to ASCII digits (`0-9`).
   - Implemented `computeBadgeSortKey` tokenizing numeric segments and zero-padding to 8 digits, placing null/empty badges at the end via a high sentinel value.
   - Implemented `compareBadgeNumbers` naturally ordering Bengali slash notation (`১৬/২` before `১৬/১০`), ASCII numbers (`16/2` before `16/10`), and single digits (`১`, `২`, `১০`).
3. **Zod Validation Schemas & Text Preservation (`features/people/schemas/people-schemas.ts`):**
   - Built `createPersonSchema` enforcing mandatory Ansar ID on manual UI entry and preserving raw string formats for phone numbers and codes with leading zeros intact.
   - Built `updatePersonSchema` and `peopleQuerySchema` with default pagination (`page = 1`, `pageSize = 10`, `status = 'active'`, `sortBy = 'created_at'`).
4. **Designation Catalogue Service & Dynamic Assistant Positions (`features/designations/*`, `app/(dashboard)/designations/`):**
   - Implemented `listDesignations` returning active designations ordered by `report_priority ASC, position_order ASC`.
   - Built `createNextAssistantDeputyPosition` dynamically detecting current highest assistant deputy position and inserting the next sequential position (`সহকারী উপ-প্রধান - ৩+`) with `report_priority = 2`, `badge_type_label = 'হলুদ'`, and audit logging.
   - Built `/designations` catalogue page displaying official report hierarchy and badge colors, with Admin action to expand assistant positions.
5. **People Service & Server Actions (`features/people/services/*`, `features/people/actions/*`):**
   - Built `findPeople` supporting multi-field search (Name, Ansar ID, Phone, Badge No, Code No), designation filtering, status filtering (`active`, `archived`, `all`), and pagination.
   - Built `createPerson` and `updatePerson` with pre-flight duplicate Ansar ID detection returning clear Bengali validation messages (*"এই আনসার আইডিটি ইতিমধ্যে নিবন্ধিত রয়েছে"*), and atomic catch of PostgreSQL 23505 unique violations.
   - Built `checkDuplicateWarnings` for non-blocking phone, code, and badge collision alerts.
   - Enforced server-side RBAC: Admin and Editor can create/edit; only Admin can archive/restore; Viewer is restricted to read-only.
   - Logged all mutations to `audit_logs` with before and after state snapshots.
6. **Accessible shadcn/ui Administrative Interface (`features/people/components/*`, `app/(dashboard)/people/`):**
   - Built `/people` directory with TanStack Table, responsive column layout, status badges, and action dropdowns.
   - Composed slide-over `Sheet` form for person creation and editing with live duplicate warnings, autofocus, and server error alerts.
   - Built `PersonDetailsDialog` for personnel inspection and `PersonArchiveDialog` for confirmed archiving/restoration.
   - Integrated `/designations` into sidebar navigation.
7. **Quality & Release Gates Verification:**
   - 12 Vitest suites passed (46 tests total).
   - Strict TypeScript validation (`tsc --noEmit`) passed with 0 errors.
   - ESLint passed with 0 errors.
   - Next.js 16 Turbopack production build succeeded (`pnpm build`).

---

## Phase 1 Completion Record

### Work Delivered
1. **Core Database Schema & Reviewed SQL Migration (`server/db/schema/*`, `drizzle/migrations/`):**
   - Defined all 13 core tables (`user`, `session`, `account`, `verification`, `designations`, `people`, `groups`, `group_memberships`, `import_batches`, `import_rows`, `report_runs`, `report_snapshots`, `audit_logs`).
   - Enforced text-only columns for all human-entered identifiers (`ansar_id`, `code_no`, `phone`, `badge_no_original`) without premature hard uniqueness constraints on unresolved fields.
   - Configured Neon PostgreSQL connectivity (`DATABASE_URL` direct for DDL migrations, `DATABASE_URL_POOLED` for pooled application queries, plus `NEON_AUTH_BASE_URL` env support).
   - Generated and applied reviewed PostgreSQL migration in `drizzle/migrations/20261031182051_initial_core_schema/migration.sql` to Neon PostgreSQL (`pnpm db:migrate`).
   - Executed `pnpm db:bootstrap-admin` on Neon PostgreSQL, seeding the initial Admin (`admin@cpds.local`) and the 5 baseline Bengali designations.
2. **Centralized Domain RBAC & Server Authorization Guards (`domain/authorization/index.ts`, `server/authorization/index.ts`):**
   - Defined the three roles (`admin`, `editor`, `viewer`), Bengali role labels, and 15 granular permissions matching `project-overview.md`.
   - Implemented pure `hasPermission`, `getPermissionsForRole`, `isValidRole`, and server-side `assertAuthenticatedActor`, `assertPermission`, `assertRole`, `requireAuth`, `requirePermission`, and `requireRole` throwing structured `AppAuthError` (401/403).
3. **Better Auth Integration & Inactive-Account Blocking (`server/auth/*`, `lib/auth-client.ts`, `app/api/auth/[...all]/route.ts`):**
   - Integrated `better-auth` with `drizzleAdapter(db, { provider: "pg", schema })` and `nextCookies()`.
   - Disabled public self-registration (`disableSignUp: true`) and locked `role` and `isActive` (`input: false`).
   - Added sign-in before-hook and `getCurrentActor()` active-status check so deactivated accounts cannot sign in or use existing sessions.
4. **Append-Only Audit Service (`features/audit/services/audit-service.ts`):**
   - Implemented `sanitizeAuditPayload` (recursively redacting sensitive keys matching `/password|token|secret|hash/i`), `recordAuditEvent`, and `listAuditLogsForAdmin`.
5. **Initial Admin Bootstrap & User Management (`scripts/bootstrap-admin.ts`, `features/users/*`, `domain/designations/default-catalogue.ts`):**
   - Created idempotent `pnpm db:bootstrap-admin` CLI seeding the 5 baseline Bengali designations (`উপ-প্রধান`, `সহকারী উপ-প্রধান - ১`, `সহকারী উপ-প্রধান - ২`, `গ্রুপ লিডার`, `সহকারী গ্রুপ লিডার`) and initial Admin account inside a transaction with audit logging.
   - Built `createUserByAdmin`, `updateUserRoleByAdmin`, and `setUserActiveStatusByAdmin` with email normalization, last-active-admin lockout protection, self-deactivation prevention, and immediate session revocation upon deactivation.
6. **Route Protection (`proxy.ts`) & Administrative UI (`app/(auth)/login`, `app/(dashboard)/*`):**
   - Implemented Next.js 16 `proxy.ts` redirecting unauthenticated requests on protected routes to `/login`.
   - Built `/login`, protected `/dashboard` layout & overview, Admin-only `/users` management page, and Admin-only `/audit-logs` viewer, with role-filtered sidebar navigation and header account/sign-out controls.
7. **Better-Interface Suite Hardening & UI Context Architecture (`ui-context.md`, `DESIGN.md`, `app/globals.css`, `components/*`):**
   - Authored authoritative `ui-context.md` covering theme tokens (OKLCH), designation badge mappings, Bengali-first typography, responsive layout, component conventions, and WCAG 2.2 AA standards.
   - Refactored `components/ui/button.tsx` to use design system radii (`rounded-md`), remove invalid text transforms on Bengali text, provide visible 3:1 focus rings, and supply high-contrast destructive variants.
   - Upgraded administrative layout shell with responsive mobile slide-over navigation drawer, accessible hamburger trigger, focus traps, Escape-key dismissal, and `scroll-pt-16` sticky header padding down to 320px viewports.
   - Enhanced form accessibility (`features/users/components/login-form.tsx`, `user-management-client.tsx`) with `aria-invalid`, `aria-describedby`, `aria-live` assertive alerts, and 16px font floors to prevent mobile iOS zoom.
   - Implemented accessible confirmation modal dialog before user account deactivation to eliminate unconfirmed destructive actions.
   - Added `tabular-nums` formatting across metrics, dates, and monospace identifiers, and guarded animation pulses behind `prefers-reduced-motion`.
   - Codified mandatory shadcn-first UI agent rules across `AGENTS.md`, `ui-context.md`, and `code-standards.md`, requiring all UI to use shadcn, compose new components from shadcn primitives, and write custom code only as an absolute last resort.
8. **Comprehensive UI Migration to shadcn/ui Components (`components/ui/*`, `app/*`, `features/*`):**
   - Added core shadcn/ui components (`card`, `input`, `label`, `badge`, `table`, `dialog`, `alert`, `sheet`, `select`) and tailored them for Bengali administrative enterprise design standards.
   - Refactored `features/users/components/login-form.tsx` to use shadcn `Card`, `Input`, `Label`, `Alert`, and `Button`.
   - Refactored `app/(dashboard)/dashboard/page.tsx` to use shadcn `Card`, `Badge`, and `Button`.
   - Refactored `features/users/components/user-management-client.tsx` to use shadcn `Card`, `Input`, `Label`, `Badge`, `Alert`, `Table`, `Button`, and `Dialog`.
   - Refactored `app/(dashboard)/audit-logs/page.tsx` and `app/(dashboard)/users/page.tsx` to use shadcn `Card`, `Table`, `Badge`, and `Alert`.
   - Composed mobile navigation drawer in `components/layout/app-sidebar.tsx` directly from shadcn `Sheet` primitives and refined `components/layout/app-header.tsx` with shadcn `Badge` indicators.

---

## Phase 0 Completion Record

### Work Delivered
1. **Repository & Tech Baseline Inspection:**
   - Next.js 16.4.3 (App Router, Turbopack, standalone output configured), React 19.3.1, Tailwind CSS v4, shadcn/ui, TypeScript 5 (`strict: true`), Drizzle ORM `1.0.0-rc.5`.
2. **Visual Inspection of Reference PDFs:**
   - Documented full findings in `docs/references/pdf-analysis.md`.
3. **Database & Infrastructure:**
   - PostgreSQL connection pool with health check helper in `server/db/index.ts`, Docker Compose, and Dockerfile.

---

## Open Decisions & Interim Working Policies

1. **Public Self-Registration:**
   - Confirmed in Phase 1: Public self-registration is disabled (`disableSignUp: true`); only Admins (and the initial CLI bootstrap) can create accounts and assign roles.
2. **Active Group Assistant Group Leader:**
   - Confirmed in Phase 4: Active groups can be created initially with only a group leader; lack of assistant leader is flagged with a readiness warning in directory and header cards until assigned.
3. **Group Membership:**
   - Confirmed in Phase 4: At most one active group membership per person at a time; group leader cannot be added to their own or any other group roster.
4. **Unassigned People in Reports:**
   - Confirmed by User in Phase 5: Personnel without an active group assignment or leadership designation are strictly excluded from the combined report rows and surfaced in readiness validation advisories.
5. **Uniqueness Constraints:**
   - Working policy: Phone numbers are not unique. Ansar ID is unique for active personnel. Code No is validated for duplicates and warned during import/creation.
6. **Sheet Name Collision:**
   - Confirmed in Phase 4: Leader badge segment + sanitized name (e.g., `16/2` + `Nazmus Sakib` => `2-nazmus_sakib`), with optional admin override support.
7. **Eligible Leader & Member Candidate Selection:**
   - Fixed: Candidate selector SQL queries (`listEligibleLeaders`, `listEligibleMembers`) now exclude all busy person IDs at the database query level using `notInArray`, preventing pagination truncation from blocking newly added personnel or Unicode/Bengali records. Added automatic cache revalidation for `/groups` on person mutations.

8. **Database Test Data Sanitation Tooling:**
   - Implemented `scripts/clear-test-data.ts` and `pnpm run db:clear-test-data` to safely clear all integration and staging artifacts (`people`, `groups`, `group_memberships`, `import_batches`, `import_rows`, `report_runs`, `report_snapshots`, test users, and test audit logs) while preserving the system administrator account (`admin@cpds.local`) and the 5 official system designations.
   - Also sweeps orphaned test export artifacts from `storage/reports`.
9. **Master Operational Dataset Seeding:**
   - Seeded the entire official division dataset (`548` personnel records) from the master 2-row layout CSV:
     - 1 Deputy Head (উপ-প্রধান, সবুজ, badge 16)
     - 2 Assistant Deputy Heads (সহকারী উপ-প্রধান - ১ & ২, হলুদ, badges ১৬-১ & ১৬-২)
     - 36 Group Leaders (গ্রুপ লিডার, কমলা, badges ১৬/১ to ১৬/৩৫ & ১৬/২৪৬)
     - 509 Regular Members (লাল, badges ১৬/৩৬ to ১৬/৫৫০)
     - Automatically provisioned 36 active Groups for the Group Leaders in `groups`.
     - Preserved system uniqueness on Ansar ID by handling duplicate entry `ACFD148360M` (`ACFD148360M-178` for সাকিবুর রহমান).
   - Reusable via `pnpm run db:seed` (`scripts/seed-master-data.ts`).

---

## Next Steps (Phase 6 — Combined Report PDF and XLSX Outputs)
- Configure local Bengali font loading in Chromium / Playwright.
- Implement HTML/CSS combined report template matching `combined-report.pdf` exactly.
- Implement Playwright PDF generation with resource limits and timeout handling.
- Implement ExcelJS `Combined` worksheet with merged headers, borders, column widths, row heights, and print setup.
- Add print and export actions to `/reports/combined`.
- Visually verify multi-page PDF rendering against the reference document.
