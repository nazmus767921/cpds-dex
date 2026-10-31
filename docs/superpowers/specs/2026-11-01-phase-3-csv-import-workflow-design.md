# Phase 3 Design Specification — CSV Import Workflow

**Date:** 2026-11-01  
**Phase:** Phase 3 of `master-build-phases.md`  
**Status:** Approved (Reviewed & Ready for Implementation Plan)

---

## 1. Intent and Why

Phase 3 implements the bulk-loading personnel capability for the People Information Management & Organizational Reporting System.
Organizations managing hundreds of personnel need to import data from legacy spreadsheets and field-collected rosters without manual data entry for each individual.

However, raw CSV files from external sources are inherently untrusted and often messy:
- Textual identifiers with leading zeros (e.g. phone numbers `017...`, Ansar IDs `00123...`, code/card numbers `005...`) risk being mangled into numbers or scientific notation if improperly parsed.
- Manual badge strings (e.g. `১৬/২`, `১৬/১০`, `16/2`, `A-01`) must never be modified, calculated, or converted to floating-point values or dates.
- Duplicates (e.g. repeated Ansar IDs) in the file or against existing database records must be caught before committing.
- Unknown or misspelled designation names must be detected and mapped accurately against the system's designation catalogue.
- The import must provide transparency, allowing Admins and Editors to map columns, preview dry-run validation results, see exact per-row warnings/errors, and confirm before any database mutation occurs.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- **Private Stream-Aware CSV Parsing (`csv-parse`):** Securely parse uploaded CSV files up to 5MB using `csv-parse`, handling UTF-8, BOM headers, varying delimiters, and quoted cells safely.
- **Header Auto-Detection & Column Mapping:**
  - Auto-map standard Bengali and English column headers to target personnel fields (`name`, `ansar_id`, `code_no`, `phone`, `badge_no_original`, `father_name`, `mother_name`, `designation_name`).
  - Provide an interactive column mapping interface if headers differ.
- **Pre-Flight Validation & Dry-Run Analysis:**
  - Validate each row against the exact domain rules (`createPersonSchema`).
  - Detect duplicates within the import batch itself (e.g. two rows with the same non-empty `ansar_id`).
  - Detect duplicates against existing `people` records in the database.
  - Resolve designation names (fuzzy/exact matching against active designations in `designations` table).
  - Compute natural badge sort keys (`computeBadgeSortKey`) for valid rows.
- **Batch State & Staging Model:**
  - Use existing `import_batches` and `import_rows` tables.
  - Track batch status: `staged` -> `validated` -> `committed` / `failed` / `cancelled`.
  - Store row-level validation states (`valid`, `warning`, `invalid`, `duplicate`) with structured issue lists (`field`, `code`, `message_bn`).
- **Atomic Partial Commit Policy:**
  - When committing a batch, insert all `valid` (and `warning` if non-critical) rows into `people` inside a single PostgreSQL database transaction.
  - Link each committed person record back to `import_rows.committed_person_id`.
  - Update `import_batches` totals (`committed_rows`, `committed_at`, `status = 'committed'`).
  - If a database transaction error occurs during commit, rollback completely so no orphan records are created.
  - Record detailed append-only audit event (`imports:commit`) with batch ID, totals, and actor.
- **Idempotency & Duplicate File Safeguards:**
  - Calculate SHA-256 hash of the uploaded CSV content.
  - Warn user if a file with the identical hash has already been imported or is currently staged.
  - Prevent re-committing an already committed batch.
- **Accessible Multi-Step Wizard UI (`/imports/new` and `/imports`):**
  - Composed strictly with **shadcn/ui** primitives (`Card`, `Table`, `Badge`, `Button`, `Dialog`, `Progress`, `Alert`, `Select`, `Tabs`).
  - Step 1: Upload (file selection, validation of size, extension, MIME, and encoding).
  - Step 2: Column Mapping (map CSV columns to model fields, auto-mapped with manual override).
  - Step 3: Validation Preview (summary metrics, filterable TanStack/shadcn Table showing rows with status badges and error reasons).
  - Step 4: Confirmation & Results (commit execution, progress indicator, success report with direct links to `/people`).
  - `/imports`: History table showing previous batches, uploader, date, total/committed rows, and status.
- **RBAC Enforcement:**
  - `imports:create` & `imports:manage`: Admin, Editor only.
  - `imports:view`: Admin, Editor, Viewer.
  - Server endpoints reject mutations from Viewers or unauthenticated actors with 403/401.

### Non-Goals (Deferred to Later Phases)
- Excel (.xlsx) file upload/import (Phase 3 specifically targets CSV bulk import; XLSX import can be an extension).
- Bulk group roster assignment during CSV import (group structure is managed in Phase 4).
- Automatic creation of new designations from CSV values without administrative approval.

### Anti-Goals (Must Never Happen)
- **Never convert identifiers to numbers:** All phone numbers (`017...`), Ansar IDs, code numbers, and badge strings must remain pure text.
- **Never auto-generate badge numbers:** Original badge strings must be preserved without derivation.
- **Never allow duplicate Ansar IDs** to enter the database.
- **Never commit unvalidated or unconfirmed rows** directly to the database.
- **Never leave partial database mutations** upon unhandled errors (transactional atomicity is mandatory).

---

## 3. Constraints

1. **Stack & Version Compatibility:** Next.js `16.4.3` App Router, React `19.3.1`, Tailwind CSS v4, shadcn/ui with OKLCH tokens, Drizzle ORM `1.0.0-rc.5`, PostgreSQL 18.x (Neon), `csv-parse` for streaming CSV parsing.
2. **UI Framework Mandate:** Must use existing shadcn/ui components (`components/ui/*`) or install required shadcn components (`pnpm dlx shadcn@latest add ...`). No raw or unstyled HTML controls.
3. **Data Integrity:** Identifiers stored as text. All mutations wrapped in Drizzle transactions (`db.transaction(...)`).
4. **Bengali Typography & Accessibility:** WCAG 2.2 AA contrast, 16px minimum font size for inputs to prevent mobile iOS zoom, responsive down to 320px viewport, proper Bengali error messages and status labels.

---

## 4. Approaches & Selected Architectural Path

### Evaluated Alternatives

#### Approach A (Selected): Two-Stage Staged Batch with Preview & Atomic Partial Commit
1. **Upload & Parse:** User uploads CSV file. Server computes SHA-256 hash, parses rows using `csv-parse` in stream-aware mode, extracts headers and first 100 sample rows, and creates an `import_batches` record with status `staged`.
2. **Column Mapping:** The system auto-detects standard Bengali/English column names. User can verify or adjust mapping in the UI.
3. **Validation Run:** Server applies column mapping to all rows, validates against `createPersonSchema`, checks for intra-batch duplicate Ansar IDs, queries existing database for Ansar ID collisions, resolves designations, and writes `import_rows` with validation states (`valid`, `invalid`, `duplicate`, `warning`). Updates `import_batches` summary totals.
4. **Preview & Confirm:** User reviews validation metrics (Total, Valid, Duplicate, Invalid). Table allows inspecting invalid rows with exact Bengali error reasons.
5. **Commit:** User clicks Confirm. Server executes a PostgreSQL transaction inserting all valid rows into `people` table, updating `import_rows.committed_person_id`, and updating `import_batches.status = 'committed'`. Any unexpected failure triggers automatic rollback.
- **Why Selected:** Complete visibility, full idempotency, zero risk of accidental mass corruption, conforms perfectly with existing `import_batches` / `import_rows` relational schema.

#### Approach B: Direct Synchronous Upload & Commit (Single Request)
- Upload, parse, validate, and commit immediately in one HTTP request without persistent staging or interactive mapping.
- **Why Rejected:** No opportunity to preview mappings or resolve mismatches; fragile on larger files; no audit trail of staged rows or rejected records.

---

## 5. System Design Details

### 5.1 Canonical Field Mapping
Target fields:
- `name` (নাম) — Required string
- `ansar_id` (আইডি নং / আনসার আইডি) — Required string, unique
- `code_no` (কার্ড নং / কোড নং) — Optional string
- `phone` (মোবাইল নং / ফোন) — Optional string
- `badge_no_original` (ব্যাজ নং) — Optional string
- `father_name` (পিতা / পিতার নাম) — Optional string
- `mother_name` (মাতা / মাতার নাম) — Optional string
- `designation_name` (পদবি) — Optional string (matched against `designations.name_bn` or `designations.code`)

### 5.2 Header Matcher Matrix
Auto-detection matches headers (case-insensitive, trimmed, ignoring punctuation):
- `name`: `নাম`, `name`, `full name`, `person name`
- `ansar_id`: `আইডি নং`, `আইডি`, `আনসার আইডি`, `ansar id`, `id no`, `id`, `ansar_id`
- `code_no`: `কার্ড নং`, `কোড নং`, `কোড`, `কার্ড`, `card no`, `code no`, `code`, `card_no`
- `phone`: `মোবাইল নং`, `মোবাইল`, `ফোন`, `mobile`, `phone`, `phone no`, `contact`
- `badge_no_original`: `ব্যাজ নং`, `ব্যাজ`, `badge no`, `badge`, `badge_no`
- `father_name`: `পিতা`, `পিতার নাম`, `father`, `father name`, `father's name`
- `mother_name`: `মাতা`, `মাতার নাম`, `mother`, `mother name`, `mother's name`
- `designation_name`: `পদবি`, `পদবী`, `designation`, `rank`, `role`, `position`

### 5.3 Batch and Row State Transitions
- Batch Status: `staged` -> `validated` -> `committed` (or `cancelled` / `failed`)
- Row Validation State:
  - `valid`: Passes all schema checks, Ansar ID is unique, designation is valid.
  - `duplicate`: Ansar ID exists in database or appears earlier in the CSV.
  - `invalid`: Missing required fields (e.g. name or Ansar ID), invalid characters, or unrecognized designation.
  - `warning`: Non-fatal concerns (e.g. phone number formatting anomaly).

### 5.4 Commit Algorithm
```typescript
await db.transaction(async (tx) => {
  // 1. Lock batch record
  // 2. Query all rows for batch with validationState = 'valid'
  // 3. Insert each row into people table (computing badge_sort_key)
  // 4. Update import_rows setting committed_person_id = person.id
  // 5. Update import_batches setting status = 'committed', committed_rows = count, committed_at = now()
  // 6. Record audit_logs event inside transaction
});
```

---

## 6. Self-Review & Builder Checklist

- [x] **Preservation of Strings:** Does the parser parse cells strictly as strings? Yes, `csv-parse` option `cast: false` will be enforced.
- [x] **Unique Ansar ID:** Does the validator catch duplicate Ansar IDs inside the CSV and against the DB? Yes, intra-batch deduplication map + PostgreSQL index check.
- [x] **Transaction Safety:** Does the commit rollback completely on failure? Yes, wrapped in `db.transaction`.
- [x] **RBAC:** Are Viewer accounts blocked from staging or committing batches? Yes, server actions enforce `requirePermission(actor, "imports:create")` and `requirePermission(actor, "imports:manage")`.
- [x] **Audit Trail:** Is every batch upload, validation, and commit logged to `audit_logs`? Yes.
- [x] **UI Polish & shadcn Compliance:** Does the wizard use shadcn components exclusively? Yes (`Card`, `Table`, `Badge`, `Button`, `Dialog`, `Progress`, `Alert`, `Select`).
