# Design Specification — Combined Report PDF and XLSX Outputs (Phase 6)

**Document ID:** `2026-11-01-combined-report-outputs-design`  
**Phase:** Phase 6 — Combined Report PDF and XLSX Outputs  
**Status:** Pending Approval  
**Date:** 2026-11-01  

---

## 1. Intent & Purpose

Transform the consolidated 4-tier Combined Report data engine developed in Phase 5 into production-grade, pixel-accurate, printable PDF documents and structured Excel (XLSX) workbooks that faithfully replicate the official Bengali reference document (`docs/references/combined-report.pdf`).

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
1. **Accurate Typography with Bornomala Font:** Bundle the user-provided `Bornomala-Regular.ttf` and `Bornomala-Bold.ttf` fonts into `public/fonts/bornomala/` and inline them via base64 `@font-face` in the HTML print template to ensure complete offline determinism and perfect Bengali conjunct (যুক্তবর্ণ) ligature formation.
2. **Faithful Visual Recreation of `combined-report.pdf`:**
   - Standard A4 portrait layout (210mm x 297mm) with ~12mm margins.
   - Repeated top header on every page:
     - Tier 1: Invocations (`ইয়া আল্লাহ্!`, `ইয়া রাহমানু!!`, `ইয়া রাহীম!!!`).
     - Tier 2: Document title (`বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা`).
     - Tier 3: Event & Division metadata (`অনুষ্ঠানের নামঃ ...`, `বিভাগঃ ...`, `তারিখঃ ...`).
   - 7 primary columns with a 2-subrow nested grid structure per record:
     - Upper line: `ক্র. নং`, `ব্যাজ নং`, `আইডি নং`, `নাম`, `মাতা`, `স্বাক্ষর`, `মন্তব্য`
     - Lower line: `(ক্র. নং বিস্তার)`, `ধরন`, `কোড নং`, `মোবাইল নং`, `পিতা`, `তারিখ`, `(মন্তব্য বিস্তার)`
   - 16 person records per page, continuous Bengali serials (`১` to `৪৮...`), zero split records across page breaks.
   - Footer signature block centered at the bottom of each page (`উপ-প্রধান/সহকারী উপ-প্রধান`).
3. **Blank Handwritten Cells:** Render the `স্বাক্ষর` (Signature), `তারিখ` (Date), and `মন্তব্য` (Remarks) columns as blank cells for physical handwriting and rubber stamps.
4. **Customizable Report Metadata:**
   - Allow user to inspect and override Event Name, Division, Location, and Report Date in an accessible shadcn/ui modal before exporting, defaulting to the reference values (`জলসায়ে ওরস পাক-এ-শাহ চন্দ্রপুরী - ২০২৬`, `খানায়ে তাবারক পরিবেশন মাঠ`, etc.).
5. **ExcelJS Combined Workbook:**
   - Generate a single `Combined` worksheet matching the 4-tier data sequence.
   - Replicate the 2-row table headers, borders, column widths, row heights, bold font, and A4 print setup.
6. **Secure Server-Enforced RBAC:**
   - Protect export Route Handlers with `reports:export` permission (Admin, Editor, Viewer).

### Non-Goals
- Individual group report generation (scheduled for Phase 7).
- Persistent historical snapshot storage and retrieval (scheduled for Phase 8).
- Client-side unauthenticated export routes.

### Anti-Goals
- No client-side HTML canvas or jsPDF rendering (which notoriously breaks Bengali font conjuncts).
- No external CDN or web font loading during PDF compilation.
- No mutating underlying `people` master records with report-only values.

---

## 3. Approaches Considered

### Approach 1: Server-Side In-Memory Render Pipeline (Selected)
- **PDF Generation:** A pure server-side HTML/CSS template engine compiles the complete report markup with base64 inlined Bornomala font definitions, page-break containers (16 records/page), and table CSS. Playwright headless Chromium launches in Node.js runtime, executes `page.setContent(html, { waitUntil: 'networkidle' })`, and produces the PDF buffer via `page.pdf()`.
- **Excel Generation:** A server-side ExcelJS service constructs the workbook buffer directly in memory with explicit cell styles, merged ranges, and print parameters.
- **Delivery:** Client clicks "Export" on `/reports/combined`, opens a shadcn `ExportReportDialog` to verify or customize metadata, and triggers download via POST to Route Handlers (`/api/reports/combined/pdf`, `/api/reports/combined/xlsx`).
- **Trade-offs:** Fast, isolated, deterministic, no HTTP port binding or cookie forwarding issues in Docker/Node environments.

### Approach 2: SSR Route Navigation via Headless Browser (Rejected)
- Requires Playwright to navigate to an internal Next.js URL (`http://localhost:3000/reports/combined/print`), requiring auth cookie forwarding and local network port binding. Rejected due to production container fragility and latency overhead.

---

## 4. Technical Architecture & File Structure

```text
public/
  fonts/
    bornomala/
      Bornomala-Regular.ttf
      Bornomala-Bold.ttf

features/
  reports/
    generators/
      font-assets.ts             # Base64 loader / cache for Bornomala font files
      combined-html-template.ts  # Pure HTML/CSS multi-page generator matching combined-report.pdf
      pdf-generator.ts           # Playwright Chromium runner with timeouts & resource bounds
      excel-generator.ts         # ExcelJS Combined worksheet builder
    schemas/
      report-export-schema.ts    # Zod schema for export metadata options
    components/
      export-report-dialog.tsx   # shadcn/ui Dialog with form controls & download actions
      combined-report-preview-table.tsx # Updated with "Export PDF" and "Export Excel" buttons

app/
  api/
    reports/
      combined/
        pdf/
          route.ts               # POST handler: Auth, validate, generate, return PDF stream
        xlsx/
          route.ts               # POST handler: Auth, validate, generate, return XLSX stream
```

---

## 5. Visual PDF Specification Details

| Component | Specification |
|---|---|
| **Page Size** | A4 Portrait (210mm x 297mm) |
| **Margins** | Top: 12mm, Bottom: 12mm, Left: 12mm, Right: 12mm |
| **Page Records** | Exactly 16 records per page (`page-break-after: always`) |
| **Header Tier 1** | Flex row: `ইয়া আল্লাহ্!` (left), `ইয়া রাহমানু!!` (center), `ইয়া রাহীম!!!` (right) |
| **Header Tier 2** | Title: `বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা` (16pt bold, centered) |
| **Header Tier 3** | Metadata: `অনুষ্ঠানের নামঃ [name]` (left), `বিভাগঃ [division]` (center), `তারিখঃ [date]` (right) |
| **Table Grid** | 100% width, solid borders (`1px solid #000`), collapsed borders, centered cell text |
| **Column 1** | ক্র. নং (rowspan=2, width 5%) |
| **Column 2** | ব্যাজ নং (top), ধরন (bottom) (width 10%) |
| **Column 3** | আইডি নং (top), কোড নং (bottom) (width 16%) |
| **Column 4** | নাম (top), মোবাইল নং (bottom) (width 22%) |
| **Column 5** | মাতা (top), পিতা (bottom) (width 22%) |
| **Column 6** | স্বাক্ষর (top - blank), তারিখ (bottom - blank) (width 15%) |
| **Column 7** | মন্তব্য (rowspan=2 - blank) (width 10%) |
| **Footer** | `উপ-প্রধান/সহকারী উপ-প্রধান` centered, ~20mm below table |

---

## 6. Verification & Acceptance Criteria

1. **Font Check:** Bengali conjuncts like `ক্ষ`, `জ্ঞ`, `চ্ছ`, `ল্ল`, `স্থ`, `হ্ম` render with zero fallback glitches or box glyphs.
2. **Page Count & Alignment:** Exactly 16 records per page; a 48-record report yields exactly 3 pages.
3. **Continuous Serials:** Continuous Bengali serials (`১` to `৪৮`) across all pages.
4. **Excel Format:** Combined sheet opens cleanly in spreadsheet tools with merged headers, correct borders, and columns matching the PDF data.
5. **RBAC:** Admin, Editor, and Viewer can export. Unauthenticated requests are rejected with 401.
6. **Automated Tests:** Comprehensive unit and integration test suites validating HTML template generation, ExcelJS output, and Route Handlers.
7. **Release Gates:** Full pass on `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build`.
