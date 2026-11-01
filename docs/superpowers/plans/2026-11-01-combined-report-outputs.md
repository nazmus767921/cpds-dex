# Combined Report PDF and XLSX Outputs (Phase 6) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement pixel-accurate Bengali PDF and Excel (XLSX) generation for the 4-tier Combined Report, incorporating local Bornomala typography, customizable metadata, and blank signature cells.

**Architecture:** Pure server-side HTML/CSS template engine with base64 embedded Bornomala fonts executed in headless Chromium via Playwright, paired with an ExcelJS workbook generator and secure, RBAC-guarded Next.js Route Handlers.

**Tech Stack:** Next.js 16 (App Router, Node.js runtime), Playwright Chromium, ExcelJS, shadcn/ui, Zod, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-01-combined-report-outputs-design.md`

## Global Constraints
- Target Next.js 16.4.3 Node.js runtime for file generation Route Handlers.
- Embed local `Bornomala-Regular.ttf` and `Bornomala-Bold.ttf` via Base64 `@font-face` for 100% offline determinism.
- Strict A4 portrait layout with 16 records per page and repeating headers matching `combined-report.pdf`.
- Render `স্বাক্ষর` (Signature), `তারিখ` (Date), and `মন্তব্য` (Remarks) as blank cells.
- Enforce server-side `reports:export` authorization for Admin, Editor, and Viewer.
- Strictly use shadcn/ui primitives for UI dialogs and form controls.

## Review Focus
1. Multi-page boundary handling: records 16, 32, and 48 must cleanly break without orphaned sub-rows or split cells.
2. Bengali conjunct ligatures: complex combinations (`ক্ষ`, `জ্ঞ`, `চ্ছ`, `ল্ল`, `স্থ`, `হ্ম`) render cleanly without broken glyphs.
3. Excel worksheet limit: worksheet must be named `'Combined'` with proper merged cells across rows 5 & 6.
4. Route Handler authorization: reject unauthenticated requests (401) and enforce role-based permissions.
5. Large payload timeout: Playwright browser execution must enforce a 30-second timeout and clean up contexts gracefully.

---

### Task 1: Asset Setup & Font Inlining Service

**Files:**
- Create: `public/fonts/bornomala/Bornomala-Regular.ttf`
- Create: `public/fonts/bornomala/Bornomala-Bold.ttf`
- Create: `features/reports/generators/font-assets.ts`
- Test: `tests/features/reports/font-assets.test.ts`

**Interfaces:**
- Produces: `getBornomalaFontFaces(): { regularBase64: string; boldBase64: string; fontFaceCss: string }`

- [ ] **Step 1: Install `exceljs` and types**
Run: `pnpm add exceljs && pnpm add -D @types/exceljs`

- [ ] **Step 2: Copy font files to `public/fonts/bornomala/`**
Copy `Bornomala-Regular.ttf` and `Bornomala-Bold.ttf` from `.user_uploaded/` to `public/fonts/bornomala/`.

- [ ] **Step 3: Write failing test in `tests/features/reports/font-assets.test.ts`**
Verify `getBornomalaFontFaces()` returns valid base64 strings and `@font-face` CSS containing `font-family: 'Bornomala'`.

- [ ] **Step 4: Run test to verify it fails**
Run: `pnpm test tests/features/reports/font-assets.test.ts`
Expected: FAIL

- [ ] **Step 5: Implement `features/reports/generators/font-assets.ts`**
Read font files from filesystem, cache base64 representation, and construct `@font-face` CSS block.

- [ ] **Step 6: Run test to verify it passes**
Run: `pnpm test tests/features/reports/font-assets.test.ts`
Expected: PASS

---

### Task 2: HTML/CSS Combined Report Template Engine

**Files:**
- Create: `features/reports/generators/combined-html-template.ts`
- Test: `tests/features/reports/combined-html-template.test.ts`

**Interfaces:**
- Consumes: `CombinedReportPayload` from `domain/reports/types.ts`, `getBornomalaFontFaces` from Task 1
- Produces: `generateCombinedReportHtml(payload: CombinedReportPayload): string`

- [ ] **Step 1: Write failing test in `tests/features/reports/combined-html-template.test.ts`**
Test that for 48 records, `generateCombinedReportHtml` creates 3 page containers (`.report-page`) of 16 records each, embeds `@font-face`, contains header invocations, blank signature cells, and continuous Bengali serials `১` to `৪৮`.

- [ ] **Step 2: Run test to verify it fails**
Run: `pnpm test tests/features/reports/combined-html-template.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement `generateCombinedReportHtml`**
Implement the HTML/CSS template generator in `features/reports/generators/combined-html-template.ts`:
- 16-record chunking per page container.
- Table grid with 7 columns and 2 sub-rows per person record.
- Blank cells for signature, date, remarks.
- Centered footer `উপ-প্রধান/সহকারী উপ-প্রধান`.

- [ ] **Step 4: Run test to verify it passes**
Run: `pnpm test tests/features/reports/combined-html-template.test.ts`
Expected: PASS

---

### Task 3: Playwright Chromium PDF Generator Service

**Files:**
- Create: `features/reports/generators/pdf-generator.ts`
- Test: `tests/features/reports/pdf-generator.test.ts`

**Interfaces:**
- Consumes: `generateCombinedReportHtml` from Task 2
- Produces: `renderHtmlToPdf(html: string): Promise<Buffer>`

- [ ] **Step 1: Write failing test in `tests/features/reports/pdf-generator.test.ts`**
Generate a PDF buffer from a sample HTML string, verify buffer is non-empty and starts with `%PDF-`.

- [ ] **Step 2: Run test to verify it fails**
Run: `pnpm test tests/features/reports/pdf-generator.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement `renderHtmlToPdf` in `features/reports/generators/pdf-generator.ts`**
Use `chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] })`. Set content, wait for network idle, call `page.pdf({ format: 'A4', printBackground: true, margin: { top: '12mm', bottom: '12mm', left: '12mm', right: '12mm' } })`, ensure cleanup in `try/finally`.

- [ ] **Step 4: Run test to verify it passes**
Run: `pnpm test tests/features/reports/pdf-generator.test.ts`
Expected: PASS

---

### Task 4: ExcelJS Combined Worksheet Generator

**Files:**
- Create: `features/reports/generators/excel-generator.ts`
- Test: `tests/features/reports/excel-generator.test.ts`

**Interfaces:**
- Consumes: `CombinedReportPayload` from `domain/reports/types.ts`
- Produces: `generateCombinedReportExcel(payload: CombinedReportPayload): Promise<Buffer>`

- [ ] **Step 1: Write failing test in `tests/features/reports/excel-generator.test.ts`**
Assert `generateCombinedReportExcel` returns a buffer, reads back via `exceljs.Workbook`, has a sheet named `'Combined'`, contains merged header cells (Rows 5 & 6), and has 2 rows per person record.

- [ ] **Step 2: Run test to verify it fails**
Run: `pnpm test tests/features/reports/excel-generator.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement `generateCombinedReportExcel` in `features/reports/generators/excel-generator.ts`**
Configure columns A through G with widths, title rows 1-3, metadata row 4, merged headers in rows 5-6, 2-row data cells with `thin` borders and centered alignments, and blank signature cells.

- [ ] **Step 4: Run test to verify it passes**
Run: `pnpm test tests/features/reports/excel-generator.test.ts`
Expected: PASS

---

### Task 5: Server Route Handlers for PDF and XLSX Exports

**Files:**
- Create: `features/reports/schemas/report-export-schema.ts`
- Create: `app/api/reports/combined/pdf/route.ts`
- Create: `app/api/reports/combined/xlsx/route.ts`
- Test: `tests/features/reports/export-routes.test.ts`

**Interfaces:**
- Consumes: `getCombinedReportData` from `features/reports/services/combined-report-service.ts`, `renderHtmlToPdf`, `generateCombinedReportExcel`
- Produces: `POST /api/reports/combined/pdf`, `POST /api/reports/combined/xlsx`

- [ ] **Step 1: Write failing test in `tests/features/reports/export-routes.test.ts`**
Test that POST requests without auth return 401, while authenticated requests with valid payload return 200 with appropriate MIME type and Content-Disposition headers.

- [ ] **Step 2: Run test to verify it fails**
Run: `pnpm test tests/features/reports/export-routes.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement schema & route handlers**
Implement `reportExportSchema` with Zod, and both Route Handlers with `requireAuth()` and `requirePermission("reports:export")`, calling data service and binary generators.

- [ ] **Step 4: Run test to verify it passes**
Run: `pnpm test tests/features/reports/export-routes.test.ts`
Expected: PASS

---

### Task 6: Accessible shadcn/ui Export Dialog & UI Controls

**Files:**
- Create: `features/reports/components/export-report-dialog.tsx`
- Modify: `features/reports/components/combined-report-preview-table.tsx`
- Test: `tests/features/reports/export-dialog.test.ts`

**Interfaces:**
- Consumes: shadcn `Dialog`, `Input`, `Label`, `Button`, `reportExportSchema`
- Produces: `ExportReportDialog` component integrated into the preview workbench

- [ ] **Step 1: Write failing test in `tests/features/reports/export-dialog.test.ts`**
Verify `ExportReportDialog` renders metadata inputs with prefilled values and PDF/Excel export buttons.

- [ ] **Step 2: Run test to verify it fails**
Run: `pnpm test tests/features/reports/export-dialog.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement `ExportReportDialog` and update `combined-report-preview-table.tsx`**
Build the dialog using shadcn primitives, handle download POST trigger with loading spinners and error alerts, and add the "প্রতিবেদন রপ্তানি" button to the preview toolbar.

- [ ] **Step 4: Run test to verify it passes**
Run: `pnpm test tests/features/reports/export-dialog.test.ts`
Expected: PASS

---

### Task 7: Visual Verification & Phase 6 Release Gate Verification

**Files:**
- Modify: `progress-tracker.md`

- [ ] **Step 1: Generate reference visual comparison PDF**
Generate a multi-page PDF output fixture using the sample 48-record payload and save to `docs/references/combined-report-generated.pdf` for visual inspection against `combined-report.pdf`.

- [ ] **Step 2: Run full release gate checks**
Run:
- `pnpm typecheck`
- `pnpm lint`
- `pnpm test`
- `pnpm build`

- [ ] **Step 3: Update `progress-tracker.md`**
Mark Phase 6 as completed with a detailed completion summary.
