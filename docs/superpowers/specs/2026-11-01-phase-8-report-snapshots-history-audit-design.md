# Design Specification — Report Snapshots, History, and Audit Completion (Phase 8)

**Document ID:** `2026-11-01-phase-8-report-snapshots-history-audit-design`  
**Phase:** Phase 8 — Report Snapshots, History, and Audit Completion  
**Status:** Approved (Builder Check Complete)  
**Date:** 2026-11-01  

---

## 1. Intent & Purpose

Phase 8 delivers two fundamental operational capabilities:
1. **Document Reproducibility (Report Snapshots & History):** Any official PDF, Excel, or ZIP document generated or exported can be reproduced identically at any point in the future from an immutable snapshot, even if underlying personnel records, designations, or group rosters are subsequently edited, transferred, or archived.
2. **Operational Accountability (Audit Completion):** Every meaningful state change across the entire application—including all group roster modifications, leadership changes, and report generation/export events—is securely recorded with before/after snapshots and can be searched and inspected by Admins.

---

## 2. Core Business Rules & Invariants

1. **Snapshot Immutability:** Once a `report_snapshots` row is created, its `snapshot_data` is strictly immutable. It captures the exact ordered roster rows, derived badge colors, continuous serial numbers, and report metadata as rendered at export time.
2. **Snapshot-First Reproduction:** Reproducing a historical report must rebuild the PDF or Excel output exclusively from `snapshot_data`, bypassing current live tables (`people`, `groups`, `group_memberships`). Modifying a person's name or badge number today must never mutate a previously generated report.
3. **Automatic Export Persistence:** Every file download (Combined PDF/XLSX, Single Group PDF/XLSX, Consolidated Groups PDF/XLSX/ZIP) creates a `report_runs` row, stores `report_snapshots`, writes the artifact to private storage, and records a `report.exported` audit event.
4. **Manual Milestone Snapshots:** Users with `reports:export` permission can also create an official named snapshot directly from preview pages without downloading a file (recording a `report.snapshot_saved` audit event).
5. **Private Artifact Storage:** Generated PDF/XLSX/ZIP files are stored outside the public directory (`./storage/reports/`), never committed to source control, and accessible only via authenticated, authorized endpoints.
6. **Authorization Invariants:**
   - Viewing report history list and snapshot previews requires `reports:view` (Admin, Editor, Viewer).
   - Downloading or reproducing historical report files requires `reports:export` (Admin, Editor, Viewer).
   - Viewing and searching audit logs requires `audit:view` (Admin only).
7. **Complete Audit Coverage:** All group mutations (`group.created`, `group.leader_updated`, `group.slug_updated`, `group.archived`, `group_membership.added`, `group_membership.assistant_designated`, `group_membership.transferred`, `group_membership.removed`) and report events (`report.exported`, `report.snapshot_saved`) must invoke `recordAuditEvent`.
8. **Sensitive Data Redaction:** Audit payloads continue to sanitize any key matching `/password|token|secret|hash/i` recursively.

---

## 3. Approaches Considered & Trade-Offs

### Approach 1: Automatic Snapshot on Every Export + Optional Milestone Notes (Selected)
- **Mechanism:** Every export automatically inserts a `report_runs` record, persists `report_snapshots`, stores the output artifact in private server storage, and emits an audit event. The export dialog provides an optional run title/note field (e.g., *"চূড়ান্ত তালিকা - মহড়া ১"*). A standalone "স্ন্যাপশট সংরক্ষণ করুন" (Save Snapshot) button on preview pages enables freezing milestones without downloading.
- **Trade-offs:** Ensures 100% accountability with zero chance of unrecorded external document distribution. Compact JSON payloads prevent database bloat.
- **Decision:** Selected and confirmed by user.

### Approach 2: Strictly Manual Snapshotting (Rejected)
- **Mechanism:** Transient ad-hoc downloads with separate manual "Create Snapshot" button.
- **Why rejected:** High risk of audit gaps; users will forget to snapshot before printing or distributing official rosters.

---

## 4. Technical Architecture & File Structure

```text
server/
  storage/
    report-storage.ts               # Private filesystem artifact storage & retrieval
features/
  reports/
    services/
      snapshot-service.ts           # Record runs, persist snapshots, reproduce from JSON
    actions/
      snapshot-actions.ts           # Server Actions for manual snapshotting & reproduction
    schemas/
      snapshot-schemas.ts           # Zod validation for report run history queries & notes
    components/
      report-history-table.tsx      # Filterable history table with status badges
      snapshot-detail-view.tsx      # Run metadata, frozen roster preview, download buttons
  groups/
    services/
      group-service.ts              # Instrumented with full transactional audit logging
  audit/
    services/
      audit-service.ts              # Extended with multi-field search, entity filters, pagination
    components/
      audit-diff-viewer.tsx         # Visual before/after diff component with badge highlights
      audit-search-filter-bar.tsx   # Search input and entity/action dropdowns
app/
  (dashboard)/
    reports/
      history/
        page.tsx                    # Report generation history list
        [id]/
          page.tsx                  # Dedicated historical snapshot detail & preview workbench
  api/
    reports/
      history/
        [id]/
          download/route.ts         # Authorized streaming download of stored/reproduced files
      combined/
        pdf/route.ts                # Updated to persist run + snapshot + artifact
        xlsx/route.ts               # Updated to persist run + snapshot + artifact
      groups/
        [id]/
          pdf/route.ts              # Updated to persist run + snapshot + artifact
          xlsx/route.ts             # Updated to persist run + snapshot + artifact
        all/
          pdf/route.ts              # Updated to persist run + snapshot + artifact
          xlsx/route.ts             # Updated to persist run + snapshot + artifact
          zip/route.ts              # Updated to persist run + snapshot + artifact
```

---

## 5. Detailed Component Specifications & Builder Decisions

### 5.1 Database Schema Extensions *(Builder Decision: Migration)*
- Extend `report_runs` in `server/db/schema/reports.ts`:
  - `notes: text("notes")` (nullable) — user-supplied milestone note or version label.
  - `zipStorageKey: text("zip_storage_key")` (nullable) — storage key for bulk ZIP exports.
- Generate and apply Drizzle migration (`pnpm db:migrate`).

### 5.2 Storage Layer (`server/storage/report-storage.ts`) *(Builder Decision: Safe Filesystem)*
- Base path: `process.env.REPORT_STORAGE_DIR || path.join(process.cwd(), "storage", "reports")`.
- `saveReportArtifact(runId: string, format: 'pdf' | 'xlsx' | 'zip', buffer: Buffer): Promise<string>`
  - Path: `storage/reports/<runId>.<ext>`
  - Ensures directory existence recursively (`fs.promises.mkdir`).
- `readReportArtifact(storageKey: string): Promise<Buffer | null>`
  - Enforces `path.resolve` containment within base path to prevent path traversal.
  - Returns `null` if file does not exist on disk.
- Automatically add `storage/` to `.gitignore`.

### 5.3 Snapshot Granularity & Contract *(Builder Decision: Single Snapshot Payload)*
- For all report types (`combined`, `group_single`, `group_all`):
  - Exactly **1 row** is inserted into `report_snapshots` per `report_runs` row.
  - For `combined`: `exportIdentifier = "combined"`, `snapshotData = CombinedReportPayload`.
  - For `group_single`: `exportIdentifier = group.exportSlug`, `snapshotData = GroupReportPayload`.
  - For `group_all`: `exportIdentifier = "all-groups"`, `snapshotData = AllGroupsReportPayload`.
  - Preserves natural group and member ordering directly within the immutable JSON structure.

### 5.4 On-Demand Historical Reproduction & Downloads *(Builder Decision: Dual-Path)*
- When `/api/reports/history/[id]/download?format=pdf|xlsx|zip` is requested:
  1. Check if the artifact already exists on disk via `readReportArtifact`. If present, stream immediately.
  2. If missing on disk (or if requested format wasn't generated during initial run), invoke `reproduceReportFromSnapshot`:
     - Uses frozen `snapshotData` with our existing domain generators (`generateCombinedReportHtml` + `renderHtmlToPdf`, `generateCombinedExcel`, `renderSingleGroupHtml`, `renderAllGroupsHtml`, `createZipArchive`).
     - Streams reproduced buffer to client and lazily caches file to disk, updating `report_runs` storage key.

### 5.5 Complete Group & Report Audit Logging *(Builder Decision: Standard Dot-Notation)*
- Standardize all new audit events to dot-notation consistent with existing `person.created`, `user.created`, `designation.created`:
  - `group.created`
  - `group.leader_updated`
  - `group.slug_updated`
  - `group.archived`
  - `group_membership.added`
  - `group_membership.assistant_designated`
  - `group_membership.transferred`
  - `group_membership.removed`
  - `report.exported`
  - `report.snapshot_saved`

### 5.6 Admin Audit Search & Structured Diff Component
- Enhance `listAuditLogsForAdmin`:
  - Multi-field text search (`search`: matches actor name/email, action, or entity ID).
  - Entity filter (`entityType`: `person`, `group`, `group_membership`, `report_run`, `import_batch`, `user`, `designation`).
  - Action filter (`action`).
- UI (`AuditDiffViewer`):
  - Renders added keys in green (`+ key: value`), removed keys in red (`- key: value`), and modified keys in amber (`key: old -> new`).
  - Omits unchanged keys for clean readability.

---

## 6. What Is Left to the Builder

- Exact shadcn styling accents (badges, icons) consistent with `ui-context.md`.
- Managing temporary test directories in unit/integration tests for filesystem storage.
