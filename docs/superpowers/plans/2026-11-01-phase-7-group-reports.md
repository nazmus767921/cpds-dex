# Individual Group Report Engine and Outputs (Phase 7) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement individual group roster generation in PDF and Excel (single group and consolidated multi-tab workbook), bulk PDF book, and streaming ZIP archive, strictly excluding leader details from the printed body and enforcing assistant-first natural badge sorting.

**Architecture:** Pure domain report engine preparing normalized group rosters, ExcelJS workbook generator for single/multi-tab workbooks with safe sheet naming, single-pass Playwright Chromium PDF generator for single and composite group documents, streaming JSZip archive service, and server-authorized Route Handlers and UI preview workbenches.

**Tech Stack:** Next.js 16 (App Router, Node.js runtime), ExcelJS, Playwright Chromium, JSZip, Drizzle ORM, Better Auth, shadcn/ui, TanStack Table, Zod, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-01-phase-7-group-reports-design.md`

## Global Constraints
- Target Next.js 16.4.3 Node.js runtime for file generation Route Handlers.
- Leader is strictly excluded from every printed report body.
- Row 1 is strictly the Assistant Group Leader (`সহকারী গ্রুপ লিডার`), followed by members sorted by natural badge number.
- Serials restart at 1 for each group report (`১, ২, ৩...`).
- Embed local `Bornomala-Regular.ttf` and `Bornomala-Bold.ttf` via Base64 `@font-face` for 100% offline determinism.
- Excel sheet names must not exceed 31 characters, must strip invalid characters `\/?*[]:`, and must deduplicate collisions (`slug`, `slug-2`).
- Enforce server-side `reports:export` authorization for Admin, Editor, and Viewer.
- Strictly use shadcn/ui primitives for dialogs, cards, tables, and buttons.

## Review Focus
1. Leader exclusion: leader badge, name, or role must not appear in any roster row, table cell, or printed header.
2. Excel sheet name collision & limits: duplicate slugs across groups must cleanly resolve to `-2`, `-3` while keeping length $\le 31$.
3. Multi-group PDF page boundaries: each group must start on a fresh page (`page-break-before: always`), with 16 records/page containers.
4. Assistant-first roster order: assistant group leader must always occupy Row 1 even if their badge number is higher than regular members.
5. ZIP streaming integrity: all individual group PDFs in the ZIP archive must be valid non-corrupted PDF buffers with correct `.pdf` filenames.

---

### Task 1: Package Dependencies & Pure Group Report Domain Engine

**Files:**
- Modify: `package.json`
- Modify: `domain/reports/types.ts`
- Create: `domain/reports/group-engine.ts`
- Test: `tests/domain/reports/group-engine.test.ts`

**Interfaces:**
- Produces:
  - `GroupReportRow`: `{ serialNo: number; serialNoBn: string; badgeNo: string; badgeTypeLabel: string; ansarId: string; codeNo: string; name: string; phone: string; motherName: string; fatherName: string; membershipRole: string }`
  - `GroupReportPayload`: `{ groupId: string; groupName: string; exportSlug: string; leader: { id: string; name: string; badgeNo: string }; assistantLeader: { id: string; name: string; badgeNo: string } | null; rows: GroupReportRow[]; totalMembers: number; issues: GroupReadinessIssue[] }`
  - `AllGroupsReportPayload`: `{ groups: GroupReportPayload[]; totalGroups: number; totalMembers: number }`
  - `buildGroupReportPayload(group: RawGroupData): GroupReportPayload`
  - `sanitizeExcelSheetName(slug: string, existing: Set<string>): string`
  - `validateGroupReportReadiness(group: RawGroupData): GroupReadinessIssue[]`

- [ ] **Step 1: Install `jszip` and `@types/jszip`**
Run: `pnpm add jszip && pnpm add -D @types/jszip`

- [ ] **Step 2: Extend `domain/reports/types.ts` with group reporting contracts**
Add `GroupReportRow`, `GroupReportPayload`, `AllGroupsReportPayload`, and `GroupReadinessIssue` types.

- [ ] **Step 3: Write failing unit test in `tests/domain/reports/group-engine.test.ts`**
Cover:
1. Leader is strictly excluded from `rows`.
2. Assistant group leader is placed at Row 1 with serial 1 / `১`.
3. Remaining regular members sort by natural badge number (`১৬/২` before `১৬/১০`).
4. Badge types evaluate to `লাল`.
5. `sanitizeExcelSheetName` handles `2-nazmus_sakib`, strips invalid characters, truncates at 31 chars, and appends `-2` for collisions.
6. `validateGroupReportReadiness` flags missing assistant leader and empty groups.

- [ ] **Step 4: Run test to verify it fails**
Run: `pnpm test tests/domain/reports/group-engine.test.ts`
Expected: FAIL

- [ ] **Step 5: Implement `domain/reports/group-engine.ts`**
Implement `buildGroupReportPayload`, `sanitizeExcelSheetName`, and `validateGroupReportReadiness`.

- [ ] **Step 6: Run test to verify it passes**
Run: `pnpm test tests/domain/reports/group-engine.test.ts`
Expected: PASS

- [ ] **Step 7: Commit Task 1**
Run: `git add package.json pnpm-lock.yaml domain/reports/ types/ tests/domain/reports/`
Run: `git commit -m "feat(reports): implement pure group report domain engine and sheet name sanitizer"`

---

### Task 2: ExcelJS Single-Group & Consolidated Multi-Tab Generators

**Files:**
- Create: `features/reports/generators/group-excel-generator.ts`
- Test: `tests/features/reports/group-excel-generator.test.ts`

**Interfaces:**
- Consumes: `GroupReportPayload`, `AllGroupsReportPayload` from `domain/reports/types.ts`
- Produces:
  - `generateSingleGroupExcel(payload: GroupReportPayload, metadata?: ReportMetadata): Promise<Buffer>`
  - `generateAllGroupsExcel(payload: AllGroupsReportPayload, metadata?: ReportMetadata): Promise<Buffer>`

- [ ] **Step 1: Write failing test in `tests/features/reports/group-excel-generator.test.ts`**
Cover:
1. `generateSingleGroupExcel` generates a workbook with 1 sheet named after `payload.exportSlug`.
2. Sheet contains standard 2-row merged headers, correct column structure, and excludes leader from rows.
3. `generateAllGroupsExcel` generates a workbook with multiple sheets, each tab named with unique sanitized slugs.
4. Returns a valid XLSX buffer.

- [ ] **Step 2: Run test to verify it fails**
Run: `pnpm test tests/features/reports/group-excel-generator.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement `features/reports/generators/group-excel-generator.ts`**
Implement ExcelJS builder for single group and multi-tab consolidated workbooks.

- [ ] **Step 4: Run test to verify it passes**
Run: `pnpm test tests/features/reports/group-excel-generator.test.ts`
Expected: PASS

- [ ] **Step 5: Commit Task 2**
Run: `git add features/reports/generators/group-excel-generator.ts tests/features/reports/group-excel-generator.test.ts`
Run: `git commit -m "feat(reports): implement ExcelJS single group and multi-tab consolidated generators"`

---

### Task 3: HTML/CSS Group Report Template & Consolidated PDF Engine

**Files:**
- Create: `features/reports/generators/group-html-template.ts`
- Test: `tests/features/reports/group-html-template.test.ts`

**Interfaces:**
- Consumes: `GroupReportPayload`, `AllGroupsReportPayload`, `getBornomalaFontFaces`
- Produces:
  - `renderSingleGroupHtml(payload: GroupReportPayload, metadata: ReportMetadata): string`
  - `renderAllGroupsHtml(payload: AllGroupsReportPayload, metadata: ReportMetadata): string`

- [ ] **Step 1: Write failing test in `tests/features/reports/group-html-template.test.ts`**
Cover:
1. `renderSingleGroupHtml` generates A4 portrait markup with 16 records per page container, Bornomala fonts inlined, zero leader information in printed body.
2. `renderAllGroupsHtml` generates HTML containing all groups with `page-break-before: always` per group.

- [ ] **Step 2: Run test to verify it fails**
Run: `pnpm test tests/features/reports/group-html-template.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement `features/reports/generators/group-html-template.ts`**
Implement single and multi-group HTML generators matching `format.pdf` print layout.

- [ ] **Step 4: Run test to verify it passes**
Run: `pnpm test tests/features/reports/group-html-template.test.ts`
Expected: PASS

- [ ] **Step 5: Commit Task 3**
Run: `git add features/reports/generators/group-html-template.ts tests/features/reports/group-html-template.test.ts`
Run: `git commit -m "feat(reports): implement HTML/CSS template engine for single and bulk group PDFs"`

---

### Task 4: Streaming ZIP Archive Generator

**Files:**
- Create: `features/reports/generators/zip-generator.ts`
- Test: `tests/features/reports/zip-generator.test.ts`

**Interfaces:**
- Produces:
  - `createZipArchive(files: Array<{ filename: string; content: Buffer }>): Promise<Buffer>`

- [ ] **Step 1: Write failing test in `tests/features/reports/zip-generator.test.ts`**
Cover:
1. `createZipArchive` bundles multiple buffers into a valid zip archive buffer.
2. Archive can be uncompressed and verified.

- [ ] **Step 2: Run test to verify it fails**
Run: `pnpm test tests/features/reports/zip-generator.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement `features/reports/generators/zip-generator.ts`**
Implement zip generator using JSZip.

- [ ] **Step 4: Run test to verify it passes**
Run: `pnpm test tests/features/reports/zip-generator.test.ts`
Expected: PASS

- [ ] **Step 5: Commit Task 4**
Run: `git add features/reports/generators/zip-generator.ts tests/features/reports/zip-generator.test.ts`
Run: `git commit -m "feat(reports): implement streaming ZIP archive generator"`

---

### Task 5: Group Report Service & Relational Queries

**Files:**
- Create: `features/reports/services/group-report-service.ts`
- Test: `tests/integration/group-report-service.test.ts`

**Interfaces:**
- Produces:
  - `getGroupReportData(groupId: string, user: AuthUser): Promise<GroupReportPayload>`
  - `getAllGroupsReportData(user: AuthUser): Promise<AllGroupsReportPayload>`

- [ ] **Step 1: Write integration test in `tests/integration/group-report-service.test.ts`**
Cover:
1. Fetches real group data from PostgreSQL with active leader, assistant leader, and roster members.
2. Returns structured `GroupReportPayload` with leader excluded from `rows`.
3. `getAllGroupsReportData` fetches all active groups ordered by leader badge/name.
4. Enforces RBAC (`reports:view` / `reports:export`).

- [ ] **Step 2: Run test to verify it fails**
Run: `pnpm test tests/integration/group-report-service.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement `features/reports/services/group-report-service.ts`**
Query database tables `groups`, `group_memberships`, `people`, `designations`.

- [ ] **Step 4: Run test to verify it passes**
Run: `pnpm test tests/integration/group-report-service.test.ts`
Expected: PASS

- [ ] **Step 5: Commit Task 5**
Run: `git add features/reports/services/group-report-service.ts tests/integration/group-report-service.test.ts`
Run: `git commit -m "feat(reports): implement group report relational query service with RBAC enforcement"`

---

### Task 6: Group Report Export Route Handlers

**Files:**
- Create: `app/api/reports/groups/[id]/pdf/route.ts`
- Create: `app/api/reports/groups/[id]/xlsx/route.ts`
- Create: `app/api/reports/groups/all/xlsx/route.ts`
- Create: `app/api/reports/groups/all/pdf/route.ts`
- Create: `app/api/reports/groups/all/zip/route.ts`
- Test: `tests/features/reports/group-export-routes.test.ts`

**Interfaces:**
- Endpoints respond with streaming attachments, correct MIME types, and `reports:export` authorization checks.

- [ ] **Step 1: Write route test in `tests/features/reports/group-export-routes.test.ts`**
Cover:
1. Rejection of unauthenticated calls (401).
2. Proper content-type and filename headers for single PDF, single XLSX, multi-tab XLSX, consolidated PDF, and ZIP.

- [ ] **Step 2: Run test to verify it fails**
Run: `pnpm test tests/features/reports/group-export-routes.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement the 5 route handlers**
Implement GET/POST handlers with Zod schema validation for report metadata.

- [ ] **Step 4: Run test to verify it passes**
Run: `pnpm test tests/features/reports/group-export-routes.test.ts`
Expected: PASS

- [ ] **Step 5: Commit Task 6**
Run: `git add app/api/reports/groups/ tests/features/reports/group-export-routes.test.ts`
Run: `git commit -m "feat(reports): implement group report export route handlers for PDF, XLSX, and ZIP"`

---

### Task 7: UI Components & Workbenches

**Files:**
- Create: `features/reports/components/group-report-preview-table.tsx`
- Create: `features/reports/components/group-readiness-card.tsx`
- Create: `features/reports/components/group-export-dialog.tsx`
- Create: `app/(dashboard)/reports/groups/page.tsx`
- Create: `app/(dashboard)/reports/groups/[id]/page.tsx`
- Modify: `app/(dashboard)/groups/[id]/page.tsx` (add link to report preview)
- Test: `tests/features/reports/group-ui.test.ts`

- [ ] **Step 1: Write UI component tests in `tests/features/reports/group-ui.test.ts`**
Cover:
1. `GroupReportPreviewTable` renders roster rows with serials, names, and badges.
2. `GroupReadinessCard` surfaces warnings when assistant leader is missing.
3. `GroupExportDialog` triggers downloads with customized metadata.

- [ ] **Step 2: Run test to verify it fails**
Run: `pnpm test tests/features/reports/group-ui.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement UI components and dashboard pages**
Compose using shadcn primitives: Card, Table, Dialog, Button, Badge, Alert, Tabs.

- [ ] **Step 4: Run test to verify it passes**
Run: `pnpm test tests/features/reports/group-ui.test.ts`
Expected: PASS

- [ ] **Step 5: Commit Task 7**
Run: `git add features/reports/components/ app/(dashboard)/reports/groups/ tests/features/reports/group-ui.test.ts`
Run: `git commit -m "feat(reports): build shadcn group report preview workbench and bulk export directory"`

---

### Task 8: Quality Gate & Phase 7 Verification

**Files:**
- Modify: `progress-tracker.md`

- [ ] **Step 1: Run full test suite**
Run: `pnpm test`
Expected: 100% pass across all test suites.

- [ ] **Step 2: Run strict TypeScript typecheck**
Run: `pnpm typecheck`
Expected: 0 errors.

- [ ] **Step 3: Run ESLint**
Run: `pnpm lint`
Expected: 0 errors.

- [ ] **Step 4: Run Next.js production build**
Run: `pnpm build`
Expected: Succeeded.

- [ ] **Step 5: Update `progress-tracker.md`**
Record Phase 7 deliverables, test counts, and mark Phase 7 Completed.

- [ ] **Step 6: Commit Task 8**
Run: `git add progress-tracker.md`
Run: `git commit -m "docs: complete Phase 7 individual group report engine and outputs"`
