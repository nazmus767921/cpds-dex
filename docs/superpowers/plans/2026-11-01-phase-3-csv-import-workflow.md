# Phase 3: CSV Import Workflow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement safe bulk loading of personnel data via a multi-step CSV import wizard, stream-aware parsing, auto column mapping, dry-run validation with duplicate detection, atomic partial commit inside PostgreSQL transactions, audit logging, and RBAC enforcement.

**Architecture:** A staged batch workflow using existing `import_batches` and `import_rows` tables. The client uploads a CSV file, the server computes a SHA-256 hash and parses rows via `csv-parse` (preserving all strings with `cast: false`), auto-maps Bengali/English headers, validates rows against `createPersonSchema` + intra-batch Ansar ID deduplication + database collision checks, displays a preview with row status badges, and commits valid rows atomically into the `people` table within a PostgreSQL transaction.

**Tech Stack:** Next.js 16 App Router, TypeScript 5, React 19, Tailwind CSS v4, shadcn/ui, `csv-parse`, Drizzle ORM, PostgreSQL (Neon), Zod, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-01-phase-3-csv-import-workflow-design.md`

## Global Constraints

- Preserve all identifiers (phone, Ansar ID, code, badge) strictly as text; leading zeros must never be stripped.
- Badge numbers must never be auto-generated or derived; natural sort key must be computed for ordering.
- Never commit duplicate Ansar IDs; enforce database index and application validation.
- All UI components must use shadcn/ui primitives (`components/ui/*`).
- Server actions and routes must enforce RBAC (`imports:create`, `imports:manage`, `imports:view`).
- Rollback cleanly on database errors; no partial inconsistent states.

## Review Focus

1. Phone numbers or Ansar IDs with leading zeros (e.g. `01712345678`, `00124`) being cast or trimmed into numbers.
2. Two rows within the same CSV batch having identical non-empty Ansar IDs (intra-batch duplicate).
3. A row in CSV having an Ansar ID that already exists in the `people` database (database collision).
4. Committing a batch with a mix of valid, invalid, and duplicate rows commits only valid rows and updates `committed_person_id` and batch counts correctly.
5. Viewer user attempting to stage or commit an import batch is rejected with an HTTP 403 authorization error.

---

### Task 1: Install `csv-parse` and Build Pure Stream-Aware CSV Parser Domain Module

**Files:**
- Create: `domain/imports/csv-parser.ts`
- Create: `tests/domain/imports/csv-parser.test.ts`
- Modify: `package.json`

**Interfaces:**
- Produces: `parseCsvString(content: string, options?: CsvParserOptions): Promise<ParsedCsvResult>`
- Types:
  ```typescript
  export interface ParsedCsvResult {
    headers: string[];
    rows: Record<string, string>[];
    totalRows: number;
    rawLinesCount: number;
  }
  ```

- [ ] **Step 1: Write the failing unit tests for `parseCsvString`**
  Cover UTF-8 Bengali characters, quoted commas, CRLF/LF line endings, BOM removal, empty line trimming, and strict preservation of leading zeros (e.g. `'01712345678'`, `'0045'`).
- [ ] **Step 2: Run test to verify it fails**
  Run: `pnpm test tests/domain/imports/csv-parser.test.ts`
  Expected: FAIL (module or function not found)
- [ ] **Step 3: Install `csv-parse` and implement `parseCsvString`**
  Install `pnpm add csv-parse`
  Implement `domain/imports/csv-parser.ts` using `csv-parse/sync` with `trim: true`, `skip_empty_lines: true`, `bom: true`, and `cast: false`.
- [ ] **Step 4: Run test to verify it passes**
  Run: `pnpm test tests/domain/imports/csv-parser.test.ts`
  Expected: PASS
- [ ] **Step 5: Commit**
  `git add package.json pnpm-lock.yaml domain/imports/csv-parser.ts tests/domain/imports/csv-parser.test.ts`
  `git commit -m "feat(imports): implement stream-aware CSV parser with strict text preservation"`

---

### Task 2: Build Column Mapping & Header Auto-Detection

**Files:**
- Create: `domain/imports/column-mapper.ts`
- Create: `tests/domain/imports/column-mapper.test.ts`

**Interfaces:**
- Consumes: Target personnel field definitions from `features/people/schemas/people-schemas.ts`
- Produces: `detectColumnMapping(headers: string[]): ColumnMappingResult`
- Types:
  ```typescript
  export type TargetPersonField =
    | "name"
    | "ansar_id"
    | "code_no"
    | "phone"
    | "badge_no_original"
    | "father_name"
    | "mother_name"
    | "designation_name";

  export type ColumnMapping = Record<TargetPersonField, string | null>;

  export interface ColumnMappingResult {
    mapping: ColumnMapping;
    unmappedHeaders: string[];
    missingRequiredFields: TargetPersonField[];
  }
  ```

- [ ] **Step 1: Write the failing unit tests for `detectColumnMapping`**
  Test auto-detection for common Bengali headers (`নাম`, `আইডি নং`, `মোবাইল`, `ব্যাজ নং`, `পদবি`) and English headers (`Name`, `Ansar ID`, `Phone`, `Badge No`, `Designation`). Test missing required fields (`name`, `ansar_id`).
- [ ] **Step 2: Run test to verify it fails**
  Run: `pnpm test tests/domain/imports/column-mapper.test.ts`
  Expected: FAIL
- [ ] **Step 3: Implement `detectColumnMapping` and `applyColumnMapping`**
  Implement header normalization and fuzzy/exact regex matching for all target fields in `domain/imports/column-mapper.ts`.
- [ ] **Step 4: Run test to verify it passes**
  Run: `pnpm test tests/domain/imports/column-mapper.test.ts`
  Expected: PASS
- [ ] **Step 5: Commit**
  `git add domain/imports/column-mapper.ts tests/domain/imports/column-mapper.test.ts`
  `git commit -m "feat(imports): implement column header auto-detection and mapping"`

---

### Task 3: Build CSV Row Validator & Duplicate Detector

**Files:**
- Create: `domain/imports/row-validator.ts`
- Create: `tests/domain/imports/row-validator.test.ts`

**Interfaces:**
- Consumes: `createPersonSchema` from `features/people/schemas/people-schemas.ts`, `computeBadgeSortKey` from `domain/people/badge-sorter.ts`
- Produces: `validateImportRows(rawRows: Record<string, string>[], mapping: ColumnMapping, context: ValidationContext): ValidatedImportBatchResult`
- Types:
  ```typescript
  export interface RowIssue {
    field?: TargetPersonField | string;
    code: string;
    message_bn: string;
    severity: "error" | "warning";
  }

  export interface ValidatedRow {
    rowNumber: number;
    rawPayload: Record<string, string>;
    mappedPayload: Partial<Record<TargetPersonField, string>>;
    validationState: "valid" | "warning" | "invalid" | "duplicate";
    issues: RowIssue[];
    resolvedDesignationId?: string | null;
    badgeSortKey?: string | null;
  }
  ```

- [ ] **Step 1: Write the failing unit tests for `validateImportRows`**
  Cover:
  - Missing name or Ansar ID -> `invalid`
  - Intra-batch duplicate Ansar ID -> `duplicate`
  - Existing DB Ansar ID collision -> `duplicate`
  - Valid row with Bengali digits in badge -> `valid` with computed `badgeSortKey`
  - Designation resolution matching Bengali name -> resolved `designationId`
- [ ] **Step 2: Run test to verify it fails**
  Run: `pnpm test tests/domain/imports/row-validator.test.ts`
  Expected: FAIL
- [ ] **Step 3: Implement `validateImportRows` in `domain/imports/row-validator.ts`**
  Normalize raw strings, apply column mapping, validate schema, resolve designations against active catalogue, check intra-batch and DB collision sets, compute `badgeSortKey`.
- [ ] **Step 4: Run test to verify it passes**
  Run: `pnpm test tests/domain/imports/row-validator.test.ts`
  Expected: PASS
- [ ] **Step 5: Commit**
  `git add domain/imports/row-validator.ts tests/domain/imports/row-validator.test.ts`
  `git commit -m "feat(imports): implement row-level validation and duplicate detection"`

---

### Task 4: Build Import Service with Staging and Atomic Partial Commit

**Files:**
- Create: `features/imports/services/import-service.ts`
- Create: `tests/features/imports/import-service.test.ts`

**Interfaces:**
- Produces:
  - `createImportBatch(input: CreateBatchInput, actor: Actor): Promise<ImportBatch>`
  - `validateStagedBatch(batchId: string, mapping: ColumnMapping, actor: Actor): Promise<BatchValidationSummary>`
  - `commitImportBatch(batchId: string, actor: Actor): Promise<CommitBatchSummary>`
  - `cancelImportBatch(batchId: string, actor: Actor): Promise<void>`
  - `getImportBatch(batchId: string): Promise<BatchWithRows | null>`
  - `listImportBatches(query: ListBatchesQuery): Promise<ListBatchesResult>`

- [ ] **Step 1: Write integration tests for `import-service`**
  Test batch creation, staging validation against database, atomic commit of valid rows into `people` table, row linking (`committed_person_id`), and rollback behavior.
- [ ] **Step 2: Run test to verify it fails**
  Run: `pnpm test tests/features/imports/import-service.test.ts`
  Expected: FAIL
- [ ] **Step 3: Implement `import-service.ts`**
  Implement all batch lifecycle methods inside Drizzle database transactions, updating `import_batches` and `import_rows`, linking committed records to `people`, and recording audit logs.
- [ ] **Step 4: Run test to verify it passes**
  Run: `pnpm test tests/features/imports/import-service.test.ts`
  Expected: PASS
- [ ] **Step 5: Commit**
  `git add features/imports/services/import-service.ts tests/features/imports/import-service.test.ts`
  `git commit -m "feat(imports): implement import batch lifecycle and transactional commit"`

---

### Task 5: Build Import Server Actions & RBAC Authorization

**Files:**
- Create: `features/imports/actions/import-actions.ts`
- Create: `tests/features/imports/import-actions.test.ts`

**Interfaces:**
- Consumes: `requirePermission` from `server/authorization/index.ts`, `import-service.ts`
- Produces:
  - `uploadAndStageCsvAction(formData: FormData)`
  - `validateBatchMappingAction(batchId: string, mapping: ColumnMapping)`
  - `commitBatchAction(batchId: string)`
  - `cancelBatchAction(batchId: string)`

- [ ] **Step 1: Write failing tests for RBAC enforcement on Server Actions**
  Verify Admin and Editor can execute staging, validation, and commit actions. Verify Viewer receives 403 Forbidden.
- [ ] **Step 2: Run test to verify it fails**
  Run: `pnpm test tests/features/imports/import-actions.test.ts`
  Expected: FAIL
- [ ] **Step 3: Implement `features/imports/actions/import-actions.ts`**
  Validate file size (<= 5MB), MIME/extension, compute SHA-256 hash, enforce `imports:create` and `imports:manage`, call service methods, and revalidate cache paths (`/imports`, `/people`).
- [ ] **Step 4: Run test to verify it passes**
  Run: `pnpm test tests/features/imports/import-actions.test.ts`
  Expected: PASS
- [ ] **Step 5: Commit**
  `git add features/imports/actions/import-actions.ts tests/features/imports/import-actions.test.ts`
  `git commit -m "feat(imports): implement import server actions with RBAC and file hash checks"`

---

### Task 6: Compose Accessible Multi-Step Import Wizard and History UI

**Files:**
- Create: `features/imports/components/import-wizard.tsx`
- Create: `features/imports/components/import-upload-step.tsx`
- Create: `features/imports/components/import-mapping-step.tsx`
- Create: `features/imports/components/import-preview-step.tsx`
- Create: `features/imports/components/import-results-step.tsx`
- Create: `features/imports/components/import-history-table.tsx`
- Create: `app/(dashboard)/imports/page.tsx`
- Create: `app/(dashboard)/imports/new/page.tsx`
- Create: `app/(dashboard)/imports/[id]/page.tsx`
- Modify: `components/layout/app-sidebar.tsx` (ensure active link to `/imports`)

- [ ] **Step 1: Install any required shadcn components if missing**
  Ensure `progress`, `tabs`, `table`, `card`, `select`, `badge`, `alert` are installed and styled.
- [ ] **Step 2: Implement multi-step wizard components**
  - `import-upload-step`: Drag-and-drop / file selector, sample CSV download helper, error messages.
  - `import-mapping-step`: Table showing Target Field, Required/Optional, Detected CSV Column dropdown selector.
  - `import-preview-step`: Metric summary cards (Total, Valid, Duplicates, Invalid), TanStack table with status badges and error tooltips, Filter by State (`all`, `valid`, `invalid`, `duplicate`).
  - `import-results-step`: Progress and success confirmation, count of imported records, buttons to view batch or go to `/people`.
- [ ] **Step 3: Implement `/imports` history page and batch details page `/imports/[id]`**
  Displays historical batches, uploader, timestamp, totals, status badges, and allows inspecting row-level outcomes.
- [ ] **Step 4: Build test verification for UI rendering**
  Create component test `tests/features/imports/import-wizard.test.tsx`.
- [ ] **Step 5: Commit**
  `git add components/ features/imports/ app/(dashboard)/imports/`
  `git commit -m "feat(ui): implement accessible shadcn/ui CSV import wizard and history viewer"`

---

### Task 7: Comprehensive Verification & Phase 3 Sign-Off

**Files:**
- Modify: `progress-tracker.md`

- [ ] **Step 1: Run full unit & integration test suite**
  Run: `pnpm test`
  Expected: All tests pass.
- [ ] **Step 2: Run strict TypeScript typecheck**
  Run: `pnpm typecheck`
  Expected: 0 errors.
- [ ] **Step 3: Run ESLint**
  Run: `pnpm lint`
  Expected: 0 errors.
- [ ] **Step 4: Run production Turbopack build**
  Run: `pnpm build`
  Expected: Production build succeeded.
- [ ] **Step 5: Update `progress-tracker.md`**
  Document Phase 3 completion, delivered artifacts, verified gates, and transition status to Phase 4.
- [ ] **Step 6: Commit**
  `git add progress-tracker.md`
  `git commit -m "docs: complete Phase 3 verification and update progress tracker"`
