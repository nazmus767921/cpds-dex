# Phase 8: Report Snapshots, History, and Audit Completion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement immutable report snapshot persistence, private artifact storage, authorized historical downloads and on-demand reproduction, complete audit logging across all group mutations and report actions, and enhanced admin audit search with visual diffing.

**Architecture:** Extend `report_runs` schema with `notes` and `zipStorageKey`. Implement private filesystem storage in `server/storage/report-storage.ts`. Implement snapshot persistence and reproduction in `features/reports/services/snapshot-service.ts` that rebuilds reports strictly from frozen `snapshot_data` regardless of subsequent personnel mutations. Instrument all group and report mutations with `recordAuditEvent`. Build `/reports/history` and `/reports/history/[id]` workbenches and enhance `/audit-logs` with search, entity filters, and diff viewer.

**Tech Stack:** Next.js 16 App Router, TypeScript (strict), Drizzle ORM, Neon PostgreSQL, Better Auth, shadcn/ui, Playwright Chromium, ExcelJS, JSZip, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-01-phase-8-report-snapshots-history-audit-design.md`

## Global Constraints

- Storage directory for report artifacts is private (`./storage/reports/`), ignored by Git, and secured against directory traversal.
- Report reproduction must rely 100% on immutable `report_snapshots.snapshot_data`, completely isolated from subsequent edits to live tables.
- All download and history endpoints must enforce server-side RBAC (`reports:view`, `reports:export`, `audit:view`).
- Group operations and report exports must log structured before/after audit states with sensitive fields redacted.
- All UI interfaces must use shadcn/ui primitives following the design system tokens in `ui-context.md`.

## Review Focus

1. **Subsequent person edit isolation:** A person's name or badge number is modified in `people` after a report was run; historical download or reproduction from the snapshot must still render the original name and badge number.
2. **Missing file on-demand reproduction:** If a PDF or XLSX file is deleted from `storage/reports/` (or was never saved during a milestone-only snapshot), requesting `/api/reports/history/[id]/download` must cleanly regenerate the file on the fly from `snapshot_data` and stream it without error.
3. **Directory traversal attack on storage key:** A malicious user passes `../../etc/passwd` or encoded relative paths to download endpoints; `readReportArtifact` must reject paths outside the storage root and return null/404.
4. **All-groups ZIP reproduction:** Requesting `?format=zip` for an all-groups historical snapshot must generate a valid multi-file ZIP archive containing each individual group's PDF roster named after its sanitized slug.
5. **Group transaction rollback on audit failure:** If a database transaction in `group-service.ts` encounters an error, both the group modification and the audit log entry must roll back atomically.

---

### Task 1: Database Migration for `report_runs` Schema Extensions

**Files:**
- Modify: `server/db/schema/reports.ts:25-45`
- Create: Migration via `pnpm drizzle-kit generate`
- Test: `tests/integration/report-runs-schema.test.ts`

**Interfaces:**
- Produces: `notes: text("notes")` and `zipStorageKey: text("zip_storage_key")` on `reportRuns` table.

- [ ] **Step 1: Write the failing integration test**

```typescript
// tests/integration/report-runs-schema.test.ts
import { describe, it, expect } from "vitest";
import { db } from "@/server/db";
import { reportRuns, user } from "@/server/db/schema";
import { eq } from "drizzle-orm";

describe("report_runs schema extensions", () => {
  it("persists and retrieves notes and zipStorageKey fields", async () => {
    const [testUser] = await db.select().from(user).limit(1);
    expect(testUser).toBeDefined();

    const [inserted] = await db
      .insert(reportRuns)
      .values({
        reportType: "group_all",
        eventName: "Schema Test Event",
        divisionName: "Test Division",
        locationName: "Test Location",
        reportDate: "2026-11-01",
        notes: "Official Test Run Note",
        zipStorageKey: "storage/reports/test-zip.zip",
        createdById: testUser.id,
      })
      .returning();

    expect(inserted.notes).toBe("Official Test Run Note");
    expect(inserted.zipStorageKey).toBe("storage/reports/test-zip.zip");

    const [retrieved] = await db
      .select()
      .from(reportRuns)
      .where(eq(reportRuns.id, inserted.id));

    expect(retrieved.notes).toBe("Official Test Run Note");
    expect(retrieved.zipStorageKey).toBe("storage/reports/test-zip.zip");

    // Cleanup
    await db.delete(reportRuns).where(eq(reportRuns.id, inserted.id));
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/integration/report-runs-schema.test.ts`
Expected: FAIL (type or column does not exist on `reportRuns`).

- [ ] **Step 3: Implement schema modifications and run migration**

In `server/db/schema/reports.ts`:
Add `notes: text("notes")` and `zipStorageKey: text("zip_storage_key")`.
Run: `pnpm drizzle-kit generate`
Run: `pnpm db:migrate`

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run tests/integration/report-runs-schema.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/db/schema/reports.ts drizzle/migrations/ tests/integration/report-runs-schema.test.ts
git commit -m "feat(db): add notes and zipStorageKey to report_runs table"
```

---

### Task 2: Private Artifact Storage Layer

**Files:**
- Create: `server/storage/report-storage.ts`
- Modify: `.gitignore`
- Test: `tests/unit/report-storage.test.ts`

**Interfaces:**
- Produces:
  - `saveReportArtifact(runId: string, format: 'pdf' | 'xlsx' | 'zip', buffer: Buffer): Promise<string>`
  - `readReportArtifact(storageKey: string): Promise<Buffer | null>`
  - `deleteReportArtifact(storageKey: string): Promise<boolean>`

- [ ] **Step 1: Write failing unit test**

```typescript
// tests/unit/report-storage.test.ts
import { describe, it, expect, beforeEach, afterAll } from "vitest";
import {
  saveReportArtifact,
  readReportArtifact,
  deleteReportArtifact,
} from "@/server/storage/report-storage";
import fs from "node:fs/promises";
import path from "node:path";

describe("report-storage", () => {
  const testRunId = "test-run-uuid-1234";

  it("saves and reads a report artifact buffer", async () => {
    const sampleBuffer = Buffer.from("PDF-MOCK-DATA");
    const storageKey = await saveReportArtifact(testRunId, "pdf", sampleBuffer);

    expect(storageKey).toContain(testRunId);
    expect(storageKey).toMatch(/\.pdf$/);

    const readBuffer = await readReportArtifact(storageKey);
    expect(readBuffer).not.toBeNull();
    expect(readBuffer?.toString()).toBe("PDF-MOCK-DATA");

    await deleteReportArtifact(storageKey);
  });

  it("rejects path traversal attacks in readReportArtifact", async () => {
    const maliciousKey = "../../../etc/passwd";
    const result = await readReportArtifact(maliciousKey);
    expect(result).toBeNull();
  });

  it("returns null for non-existent files", async () => {
    const nonExistent = "storage/reports/does-not-exist.pdf";
    const result = await readReportArtifact(nonExistent);
    expect(result).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/unit/report-storage.test.ts`
Expected: FAIL (`report-storage` module not found).

- [ ] **Step 3: Implement `server/storage/report-storage.ts` and update `.gitignore`**

Add `storage/` to `.gitignore`.
Implement `report-storage.ts` using `node:fs/promises` and `node:path.resolve` containment checks against `REPORT_STORAGE_DIR`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run tests/unit/report-storage.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/storage/report-storage.ts .gitignore tests/unit/report-storage.test.ts
git commit -m "feat(storage): implement secure filesystem report artifact storage"
```

---

### Task 3: Complete Group Mutation Audit Instrumentation

**Files:**
- Modify: `features/groups/services/group-service.ts`
- Test: `tests/integration/group-service-audit.test.ts`

**Interfaces:**
- Consumes: `recordAuditEvent` from `features/audit/services/audit-service.ts`
- Produces: Audit records for:
  - `group.created`
  - `group.leader_updated`
  - `group.slug_updated`
  - `group.archived`
  - `group_membership.added`
  - `group_membership.assistant_designated`
  - `group_membership.transferred`
  - `group_membership.removed`

- [ ] **Step 1: Write integration tests for group mutation auditing**

```typescript
// tests/integration/group-service-audit.test.ts
import { describe, it, expect } from "vitest";
import { db } from "@/server/db";
import { auditLogs, people, groups, groupMemberships } from "@/server/db/schema";
import { eq, and, desc } from "drizzle-orm";
import {
  createGroup,
  updateGroupLeader,
  updateGroupExportSlug,
  addMemberToGroup,
  setAssistantGroupLeader,
  transferMember,
  removeMemberFromGroup,
  archiveGroup,
} from "@/features/groups/services/group-service";

describe("group-service audit logging", () => {
  it("records audit events for all group and membership lifecycle actions", async () => {
    // Test creates sample group, updates leader, assigns members, swaps assistant,
    // transfers, removes, and archives, asserting an audit_log record exists for each.
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/integration/group-service-audit.test.ts`
Expected: FAIL (no audit events recorded for group mutations).

- [ ] **Step 3: Instrument `features/groups/services/group-service.ts` with `recordAuditEvent`**

Within each database transaction in `group-service.ts`, call `recordAuditEvent(tx, { actorUserId, action, entityType, entityId, beforeState, afterState, metadata })`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run tests/integration/group-service-audit.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add features/groups/services/group-service.ts tests/integration/group-service-audit.test.ts
git commit -m "feat(groups): instrument complete audit logging for group and membership mutations"
```

---

### Task 4: Snapshot Persistence, Historical Reproduction, & Export Route Integration

**Files:**
- Create: `features/reports/services/snapshot-service.ts`
- Create: `features/reports/actions/snapshot-actions.ts`
- Create: `features/reports/schemas/snapshot-schemas.ts`
- Modify: `app/api/reports/combined/pdf/route.ts`
- Modify: `app/api/reports/combined/xlsx/route.ts`
- Modify: `app/api/reports/groups/[id]/pdf/route.ts`
- Modify: `app/api/reports/groups/[id]/xlsx/route.ts`
- Modify: `app/api/reports/groups/all/pdf/route.ts`
- Modify: `app/api/reports/groups/all/xlsx/route.ts`
- Modify: `app/api/reports/groups/all/zip/route.ts`
- Test: `tests/features/reports/snapshot-service.test.ts`

**Interfaces:**
- Produces:
  - `recordReportRunAndSnapshot(options: CreateReportRunOptions): Promise<{ runId: string }>`
  - `getReportRunById(runId: string, actor: AuthenticatedActor): Promise<ReportRunDetail>`
  - `listReportRuns(options: ListReportRunsOptions, actor: AuthenticatedActor): Promise<{ runs: ReportRunListItem[]; total: number }>`
  - `reproduceReportFromSnapshot(runId: string, format: 'pdf' | 'xlsx' | 'zip', actor: AuthenticatedActor): Promise<{ buffer: Buffer; filename: string; contentType: string }>`
  - `createManualReportSnapshotAction(input: CreateSnapshotInput): Promise<ActionResult<{ runId: string }>>`

- [ ] **Step 1: Write failing unit/integration tests for snapshot service & reproduction isolation**

```typescript
// tests/features/reports/snapshot-service.test.ts
import { describe, it, expect } from "vitest";
import {
  recordReportRunAndSnapshot,
  reproduceReportFromSnapshot,
  getReportRunById,
} from "@/features/reports/services/snapshot-service";
import { db } from "@/server/db";
import { people, user } from "@/server/db/schema";
import { eq } from "drizzle-orm";

describe("snapshot-service", () => {
  it("reproduces report identically from snapshot even after underlying person changes", async () => {
    // 1. Create a snapshot payload with a specific person name "Nazmus Sakib"
    // 2. Persist snapshot
    // 3. Mutate the person record in people table to "Nazmus Renamed"
    // 4. Invoke reproduceReportFromSnapshot('pdf' / 'xlsx')
    // 5. Verify the generated output contains "Nazmus Sakib" and NOT "Nazmus Renamed"
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/features/reports/snapshot-service.test.ts`
Expected: FAIL (`snapshot-service` does not exist).

- [ ] **Step 3: Implement snapshot service and update export routes**

1. Implement `features/reports/services/snapshot-service.ts`:
   - `recordReportRunAndSnapshot`: inserts into `report_runs` and `report_snapshots`, writes artifact to `server/storage/report-storage.ts`, logs `report.exported` or `report.snapshot_saved`.
   - `reproduceReportFromSnapshot`: takes frozen `snapshotData`, feeds it into `generateCombinedReportHtml` / `renderHtmlToPdf` or `generateCombinedExcel` or `renderSingleGroupHtml` or `renderAllGroupsHtml` or `createZipArchive`, returns buffer.
2. Update export routes (`/api/reports/combined/*`, `/api/reports/groups/*`) to call `recordReportRunAndSnapshot`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run tests/features/reports/snapshot-service.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add features/reports/services/snapshot-service.ts features/reports/actions/snapshot-actions.ts features/reports/schemas/snapshot-schemas.ts app/api/reports/ tests/features/reports/snapshot-service.test.ts
git commit -m "feat(reports): implement immutable snapshot persistence and reproduction engine"
```

---

### Task 5: Authorized Historical Download Route Handler

**Files:**
- Create: `app/api/reports/history/[id]/download/route.ts`
- Test: `tests/features/reports/history-download-route.test.ts`

**Interfaces:**
- Accepts: `GET /api/reports/history/[id]/download?format=pdf|xlsx|zip`
- Checks: `requirePermission("reports:export")`
- Produces: Streaming download with attachment header, serving from disk if cached or reproducing from snapshot on demand.

- [ ] **Step 1: Write integration tests for download route**

```typescript
// tests/features/reports/history-download-route.test.ts
import { describe, it, expect } from "vitest";
import { GET } from "@/app/api/reports/history/[id]/download/route";

describe("GET /api/reports/history/[id]/download", () => {
  it("denies unauthenticated access with 401", async () => { ... });
  it("streams stored artifact when present", async () => { ... });
  it("reproduces on demand from snapshot if artifact missing on disk", async () => { ... });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/features/reports/history-download-route.test.ts`
Expected: FAIL (route does not exist).

- [ ] **Step 3: Implement `app/api/reports/history/[id]/download/route.ts`**

Check authentication & `reports:export` permission.
Parse format query param (`pdf`, `xlsx`, `zip`).
Attempt reading disk artifact via `readReportArtifact`.
If absent or requested format missing, invoke `reproduceReportFromSnapshot`.
Return `NextResponse` with appropriate MIME type and `Content-Disposition`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run tests/features/reports/history-download-route.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add app/api/reports/history/[id]/download/route.ts tests/features/reports/history-download-route.test.ts
git commit -m "feat(reports): implement authorized historical report artifact download route"
```

---

### Task 6: Admin Audit Search, Filtering, and Structured Diff Viewer

**Files:**
- Modify: `features/audit/services/audit-service.ts`
- Create: `features/audit/components/audit-diff-viewer.tsx`
- Create: `features/audit/components/audit-search-filter-bar.tsx`
- Modify: `app/(dashboard)/audit-logs/page.tsx`
- Test: `tests/features/audit/audit-search.test.ts`

**Interfaces:**
- Produces:
  - Enhanced `listAuditLogsForAdmin(actor, { search?, entityType?, action?, limit?, offset? })`
  - `AuditDiffViewer({ beforeState, afterState })`
  - Filterable audit viewer in `/audit-logs`

- [ ] **Step 1: Write unit/integration tests for audit search & filtering**

```typescript
// tests/features/audit/audit-search.test.ts
import { describe, it, expect } from "vitest";
import { listAuditLogsForAdmin } from "@/features/audit/services/audit-service";

describe("audit search and filtering", () => {
  it("filters logs by entityType and searches by actor or action", async () => {
    // Assert query filters return expected matching subset
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/features/audit/audit-search.test.ts`
Expected: FAIL (parameters not supported).

- [ ] **Step 3: Implement audit search enhancements and UI components**

Update `listAuditLogsForAdmin` in `features/audit/services/audit-service.ts` with SQL `and()`, `ilike()`, and `eq()` conditions.
Build `AuditDiffViewer` comparing `beforeState` and `afterState` keys and highlighting added/removed/modified properties.
Update `app/(dashboard)/audit-logs/page.tsx` with search bar and diff viewer.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run tests/features/audit/audit-search.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add features/audit/ app/(dashboard)/audit-logs/ tests/features/audit/audit-search.test.ts
git commit -m "feat(audit): implement admin audit log search, entity filtering, and visual diffs"
```

---

### Task 7: Report History & Snapshot Detail Workbenches UI

**Files:**
- Create: `features/reports/components/report-history-table.tsx`
- Create: `features/reports/components/snapshot-detail-view.tsx`
- Create: `app/(dashboard)/reports/history/page.tsx`
- Create: `app/(dashboard)/reports/history/[id]/page.tsx`
- Modify: `components/layout/app-sidebar.tsx`
- Modify: `features/reports/components/export-report-dialog.tsx`
- Modify: `features/reports/components/group-export-dialog.tsx`
- Test: `tests/features/reports/history-workbenches.test.ts`

**Interfaces:**
- Produces:
  - `/reports/history` route displaying list of past report runs.
  - `/reports/history/[id]` route displaying frozen snapshot details, roster table, and download actions.
  - Sidebar link for "প্রতিবেদন ইতিহাস" (Report History).
  - "স্ন্যাপশট সংরক্ষণ করুন" (Save Snapshot) button & optional notes input in export dialogs.

- [ ] **Step 1: Write component/workbench tests**

```typescript
// tests/features/reports/history-workbenches.test.ts
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

describe("report history workbenches", () => {
  it("renders report history table with status badges and download links", () => { ... });
  it("renders snapshot detail view with frozen roster and metadata", () => { ... });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/features/reports/history-workbenches.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement components, pages, and dialog enhancements**

Build `report-history-table.tsx` and `snapshot-detail-view.tsx` using shadcn `Table`, `Badge`, `Card`, `Button`, `Tabs`.
Add navigation link in `components/layout/app-sidebar.tsx`.
Add note input and snapshot action in export dialogs.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run tests/features/reports/history-workbenches.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add features/reports/components/ app/(dashboard)/reports/history/ components/layout/app-sidebar.tsx tests/features/reports/history-workbenches.test.ts
git commit -m "feat(reports): implement report history and snapshot detail workbenches"
```

---

### Task 8: End-to-End Verification & Progress Tracker Update

**Files:**
- Modify: `progress-tracker.md`

- [ ] **Step 1: Run full test suite**

Run: `pnpm test`
Expected: 100% tests pass with 0 failures.

- [ ] **Step 2: Run TypeScript strict check**

Run: `pnpm typecheck`
Expected: 0 errors.

- [ ] **Step 3: Run ESLint**

Run: `pnpm lint`
Expected: 0 warnings, 0 errors.

- [ ] **Step 4: Run Next.js production build**

Run: `pnpm build`
Expected: Build succeeds with static/dynamic route table.

- [ ] **Step 5: Update `progress-tracker.md`**

Update `progress-tracker.md` recording Phase 8 completion details and queing Phase 9.

- [ ] **Step 6: Commit**

```bash
git add progress-tracker.md
git commit -m "docs: complete Phase 8 report snapshots, history, and audit"
```
