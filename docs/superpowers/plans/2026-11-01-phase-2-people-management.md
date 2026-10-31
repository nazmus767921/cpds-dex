# Phase 2 Implementation Plan — Designation Catalogue and People Management

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete personnel management system and designation catalogue with strict database-level unique Ansar ID enforcement, natural badge sorting, server-side search/filtering/pagination, audit logging, and accessible shadcn/ui interfaces.

**Architecture:** PostgreSQL schema migration enforces uniqueness on `ansar_id` (`WHERE ansar_id IS NOT NULL AND ansar_id != ''`). Pure domain modules handle natural badge sorting (normalizing Bengali numerals and slash patterns) and Zod schema validation. Server-side services encapsulate RBAC assertions, pre-flight duplicate checks, mutations, and audit logging. Client interfaces compose shadcn/ui primitives (`Table`, `Sheet`, `Dialog`, `Select`, `Input`, `Badge`) for fast, accessible personnel administration.

**Tech Stack:** Next.js 16 (App Router, Server Actions), React 19, TypeScript strict mode, PostgreSQL (Neon), Drizzle ORM, Zod, TanStack Table, Tailwind CSS v4, shadcn/ui.

**Spec:** `docs/superpowers/specs/2026-11-01-phase-2-people-management-design.md`

## Global Constraints

- All identifier-like values (`ansar_id`, `code_no`, `phone`, `badge_no_original`, `badge_sort_key`) must be stored as `text` to preserve leading zeros and formatting.
- Ansar ID must have a database-level unique constraint (`WHERE ansar_id IS NOT NULL AND ansar_id != ''`) and block submission on duplicate attempt.
- Badge numbers are strictly entered manually; the system must never auto-generate or derive them.
- All primary mutations must check server-side RBAC: `people:create` (Admin, Editor), `people:update` (Admin, Editor), `people:archive` (Admin only), `settings:manage` (Admin only).
- All mutations must be logged to `audit_logs` via the audit service with sensitive field redaction.
- UI must follow mandatory shadcn/ui first rules, Bengali-first typography, and WCAG 2.2 AA standards from `ui-context.md`.

## Review Focus

1. **Duplicate Ansar ID during update of an existing person:** Updating other fields of Person A should not trigger a false-positive duplicate error on Person A's own Ansar ID. (Tested in Task 5).
2. **Text preservation of identifiers:** Ansar ID `00123` and phone `01700000000` must never be coerced to numbers or have leading zeros stripped. (Tested in Task 3 and Task 5).
3. **Natural badge sorting with mixed formats:** `১৬/২` must sort before `১৬/১০`, and `16/2` before `16/10`, and Bengali numerals must match ASCII equivalents. (Tested in Task 2).
4. **Viewer mutation tampering:** A Viewer attempting to invoke `createPersonAction`, `updatePersonAction`, or `archivePersonAction` directly must be rejected with 403 `AppAuthError`. (Tested in Task 5).
5. **Non-blocking duplicate warnings for phone/code:** Duplicate phone or code numbers must display visual warnings without aborting or preventing submission. (Tested in Task 3 and Task 5).

---

### Task 1: Database Migration for Ansar ID Uniqueness

**Files:**
- Modify: `server/db/schema/people.ts`
- Create: `drizzle/migrations/20261101180000_ansar_id_unique/migration.sql`
- Test: `tests/integration/ansar-id-unique.test.ts`

**Interfaces:**
- Consumes: `server/db/schema/people.ts`, `server/db/index.ts`
- Produces: Database unique index `people_ansar_id_unique` on `people(ansar_id)`

- [ ] **Step 1: Write the failing integration test**

```typescript
// tests/integration/ansar-id-unique.test.ts
import { describe, it, expect, afterEach } from "vitest";
import { db } from "@/server/db";
import { people } from "@/server/db/schema";
import { eq } from "drizzle-orm";

describe("Ansar ID Database Uniqueness", () => {
  const testAnsarId = "TEST-ANSAR-99999";

  afterEach(async () => {
    await db.delete(people).where(eq(people.ansarId, testAnsarId));
  });

  it("rejects duplicate non-empty ansar_id at database level", async () => {
    await db.insert(people).values({
      fullName: "First Person",
      ansarId: testAnsarId,
    });

    await expect(
      db.insert(people).values({
        fullName: "Second Person",
        ansarId: testAnsarId,
      })
    ).rejects.toThrow();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/integration/ansar-id-unique.test.ts`
Expected: FAIL (duplicate succeeds because index does not exist yet)

- [ ] **Step 3: Update schema and add migration**

In `server/db/schema/people.ts`, add unique index:
```typescript
uniqueIndex("people_ansar_id_unique")
  .on(table.ansarId)
  .where(sql`${table.ansarId} IS NOT NULL AND ${table.ansarId} != ''`)
```
Create `drizzle/migrations/20261101180000_ansar_id_unique/migration.sql`:
```sql
CREATE UNIQUE INDEX IF NOT EXISTS "people_ansar_id_unique" ON "people" ("ansar_id") WHERE "ansar_id" IS NOT NULL AND "ansar_id" != '';
```
Apply migration: `pnpm db:migrate`

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run tests/integration/ansar-id-unique.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add server/db/schema/people.ts drizzle/migrations/ tests/integration/ansar-id-unique.test.ts
git commit -m "feat(db): add unique partial index on people.ansar_id"
```

---

### Task 2: Natural Badge Sorter

**Files:**
- Create: `domain/people/badge-sorter.ts`
- Test: `tests/unit/badge-sorter.test.ts`

**Interfaces:**
- Produces:
  - `computeBadgeSortKey(badgeNo: string | null | undefined): string`
  - `compareBadgeNumbers(a: string | null | undefined, b: string | null | undefined): number`
  - `bnToEnDigits(str: string): string`

- [ ] **Step 1: Write the failing unit tests**

```typescript
// tests/unit/badge-sorter.test.ts
import { describe, it, expect } from "vitest";
import {
  computeBadgeSortKey,
  compareBadgeNumbers,
  bnToEnDigits,
} from "@/domain/people/badge-sorter";

describe("Natural Badge Sorter", () => {
  it("converts Bengali digits to English digits", () => {
    expect(bnToEnDigits("০১২৩৪৫৬৭৮৯")).toBe("0123456789");
    expect(bnToEnDigits("১৬/২")).toBe("16/2");
  });

  it("sorts Bengali slash numbers naturally (১৬/২ before ১৬/১০)", () => {
    const list = ["১৬/১০", "১৬/২", "১/১", "১৬/১"];
    const sorted = [...list].sort(compareBadgeNumbers);
    expect(sorted).toEqual(["১/১", "১৬/১", "১৬/২", "১৬/১০"]);
  });

  it("sorts ASCII numbers naturally (16/2 before 16/10)", () => {
    const list = ["16/10", "16/2", "1/1", "16/1"];
    const sorted = [...list].sort(compareBadgeNumbers);
    expect(sorted).toEqual(["1/1", "16/1", "16/2", "16/10"]);
  });

  it("sorts single numbers naturally (১, ২, ১০)", () => {
    const list = ["১০", "১", "২"];
    const sorted = [...list].sort(compareBadgeNumbers);
    expect(sorted).toEqual(["১", "২", "১০"]);
  });

  it("sorts null/empty badge numbers to the end", () => {
    const list = ["১৬/১", "", null, "১/১"];
    const sorted = [...list].sort(compareBadgeNumbers);
    expect(sorted).toEqual(["১/১", "১৬/১", "", null]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/unit/badge-sorter.test.ts`
Expected: FAIL (module not found)

- [ ] **Step 3: Implement `domain/people/badge-sorter.ts`**

Implement digit translation (`bnToEnDigits`), tokenization into numeric and non-numeric chunks, zero-padding numeric chunks to 6 digits, and sentinel suffix for empty/null values.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run tests/unit/badge-sorter.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add domain/people/badge-sorter.ts tests/unit/badge-sorter.test.ts
git commit -m "feat(domain): implement natural badge number sorter"
```

---

### Task 3: People Validation Schemas & Types

**Files:**
- Create: `features/people/schemas/people-schemas.ts`
- Test: `tests/unit/people-schemas.test.ts`

**Interfaces:**
- Produces:
  - `createPersonSchema`
  - `updatePersonSchema`
  - `peopleQuerySchema`
  - Types: `CreatePersonInput`, `UpdatePersonInput`, `PeopleQueryParams`

- [ ] **Step 1: Write the failing unit tests**

```typescript
// tests/unit/people-schemas.test.ts
import { describe, it, expect } from "vitest";
import {
  createPersonSchema,
  updatePersonSchema,
  peopleQuerySchema,
} from "@/features/people/schemas/people-schemas";

describe("People Validation Schemas", () => {
  it("validates a valid person and preserves leading zeros", () => {
    const valid = {
      fullName: "মোঃ রফিকুল ইসলাম",
      ansarId: "0012345",
      phone: "01700000000",
      codeNo: "0099",
      badgeNoOriginal: "১৬/২",
    };
    const parsed = createPersonSchema.parse(valid);
    expect(parsed.ansarId).toBe("0012345");
    expect(parsed.phone).toBe("01700000000");
    expect(parsed.codeNo).toBe("0099");
  });

  it("fails if ansarId is missing or empty in manual entry", () => {
    const invalid = {
      fullName: "মোঃ রফিকুল ইসলাম",
      ansarId: "",
    };
    expect(() => createPersonSchema.parse(invalid)).toThrow();
  });

  it("fails if fullName is too short", () => {
    const invalid = {
      fullName: "ক",
      ansarId: "12345",
    };
    expect(() => createPersonSchema.parse(invalid)).toThrow();
  });

  it("requires valid UUID id for updatePersonSchema", () => {
    const invalid = {
      id: "not-a-uuid",
      fullName: "মোঃ রফিকুল ইসলাম",
      ansarId: "12345",
    };
    expect(() => updatePersonSchema.parse(invalid)).toThrow();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/unit/people-schemas.test.ts`
Expected: FAIL (module not found)

- [ ] **Step 3: Implement `features/people/schemas/people-schemas.ts`**

Define schemas using Zod with localized Bengali error messages, trimming strings, and preserving raw text.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run tests/unit/people-schemas.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add features/people/schemas/people-schemas.ts tests/unit/people-schemas.test.ts
git commit -m "feat(people): implement Zod validation schemas for people records"
```

---

### Task 4: Designation Catalogue Service & Sequential Assistant Position Generator

**Files:**
- Create: `features/designations/services/designation-service.ts`
- Create: `features/designations/actions/designation-actions.ts`
- Test: `tests/integration/designation-service.test.ts`

**Interfaces:**
- Consumes: `server/db/schema/designations.ts`, `server/authorization/index.ts`, `features/audit/services/audit-service.ts`
- Produces:
  - `listDesignations(options?: { includeInactive?: boolean })`
  - `createNextAssistantDeputyPosition(actor: AuthenticatedActor)`
  - `createNextAssistantDeputyPositionAction()` (Server Action with `settings:manage` guard)

- [ ] **Step 1: Write the failing integration test**

```typescript
// tests/integration/designation-service.test.ts
import { describe, it, expect, afterEach } from "vitest";
import { db } from "@/server/db";
import { designations } from "@/server/db/schema";
import {
  listDesignations,
  createNextAssistantDeputyPosition,
} from "@/features/designations/services/designation-service";
import { eq } from "drizzle-orm";

describe("Designation Service", () => {
  afterEach(async () => {
    await db.delete(designations).where(eq(designations.code, "assistant_deputy_head_3"));
  });

  it("lists all default active designations in report priority order", async () => {
    const list = await listDesignations();
    expect(list.length).toBeGreaterThanOrEqual(5);
    expect(list[0].code).toBe("deputy_head");
    expect(list[1].code).toBe("assistant_deputy_head_1");
    expect(list[2].code).toBe("assistant_deputy_head_2");
  });

  it("dynamically creates the next sequential assistant deputy head position (position 3)", async () => {
    const mockActor = { id: "test-admin", email: "admin@cpds.local", role: "admin" as const };
    const created = await createNextAssistantDeputyPosition(mockActor);

    expect(created.code).toBe("assistant_deputy_head_3");
    expect(created.nameBn).toBe("সহকারী উপ-প্রধান - ৩");
    expect(created.positionOrder).toBe(3);
    expect(created.reportPriority).toBe(2);
    expect(created.badgeTypeLabel).toBe("হলুদ");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/integration/designation-service.test.ts`
Expected: FAIL (module not found)

- [ ] **Step 3: Implement `designation-service.ts` and `designation-actions.ts`**

Implement `listDesignations`, query max `position_order` for category `assistant_deputy_head`, construct next position code `assistant_deputy_head_${next}`, Bengali number translation, insert, and record audit event `designation.created`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run tests/integration/designation-service.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add features/designations/ tests/integration/designation-service.test.ts
git commit -m "feat(designations): implement catalogue service and dynamic assistant position creator"
```

---

### Task 5: People Service & Server Actions with RBAC & Audit Trail

**Files:**
- Create: `features/people/services/people-service.ts`
- Create: `features/people/actions/people-actions.ts`
- Test: `tests/integration/people-service.test.ts`

**Interfaces:**
- Consumes:
  - `server/db/schema/people.ts`, `server/db/schema/designations.ts`
  - `features/people/schemas/people-schemas.ts`
  - `domain/people/badge-sorter.ts`
  - `server/authorization/index.ts`
  - `features/audit/services/audit-service.ts`
- Produces:
  - `findPeople(params)`
  - `getPersonById(id)`
  - `checkDuplicateAnsarId(ansarId, excludeId?)`
  - `checkDuplicateWarnings(phone?, codeNo?, badgeNo?, excludeId?)`
  - `createPerson(input, actor)`
  - `updatePerson(input, actor)`
  - `archivePerson(id, actor)`
  - `restorePerson(id, actor)`
  - Server Actions: `createPersonAction`, `updatePersonAction`, `archivePersonAction`, `restorePersonAction`, `getDuplicateWarningsAction`

- [ ] **Step 1: Write the failing integration tests**

```typescript
// tests/integration/people-service.test.ts
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { db } from "@/server/db";
import { people, auditLogs } from "@/server/db/schema";
import { eq, or } from "drizzle-orm";
import {
  createPerson,
  updatePerson,
  archivePerson,
  findPeople,
} from "@/features/people/services/people-service";
import type { AuthenticatedActor } from "@/server/authorization";

describe("People Service", () => {
  const adminActor: AuthenticatedActor = { id: "admin-1", email: "admin@cpds.local", role: "admin" };
  const editorActor: AuthenticatedActor = { id: "editor-1", email: "editor@cpds.local", role: "editor" };
  const viewerActor: AuthenticatedActor = { id: "viewer-1", email: "viewer@cpds.local", role: "viewer" };

  const testAnsarId1 = "TEST-ID-001";
  const testAnsarId2 = "TEST-ID-002";

  afterEach(async () => {
    await db.delete(people).where(or(eq(people.ansarId, testAnsarId1), eq(people.ansarId, testAnsarId2)));
  });

  it("creates a person preserving text fields and calculating badgeSortKey", async () => {
    const result = await createPerson({
      fullName: "মোঃ আবদুল আলীম",
      ansarId: testAnsarId1,
      phone: "01711000000",
      codeNo: "0012",
      badgeNoOriginal: "১৬/২",
    }, editorActor);

    expect(result.id).toBeDefined();
    expect(result.phone).toBe("01711000000");
    expect(result.badgeSortKey).toBeDefined();
  });

  it("blocks duplicate Ansar ID on creation", async () => {
    await createPerson({ fullName: "Person A", ansarId: testAnsarId1 }, editorActor);
    await expect(
      createPerson({ fullName: "Person B", ansarId: testAnsarId1 }, editorActor)
    ).rejects.toThrow(/ইতিমধ্যে নিবন্ধিত/);
  });

  it("allows updating person without self-collision on Ansar ID", async () => {
    const created = await createPerson({ fullName: "Person A", ansarId: testAnsarId1 }, editorActor);
    const updated = await updatePerson({
      id: created.id,
      fullName: "Person A Updated",
      ansarId: testAnsarId1,
    }, editorActor);

    expect(updated.fullName).toBe("Person A Updated");
  });

  it("enforces RBAC: editor cannot archive person, admin can", async () => {
    const created = await createPerson({ fullName: "Person Archivable", ansarId: testAnsarId1 }, adminActor);
    await expect(archivePerson(created.id, editorActor)).rejects.toThrow(/Forbidden/);

    const archived = await archivePerson(created.id, adminActor);
    expect(archived.status).toBe("archived");
  });

  it("enforces RBAC: viewer cannot create or update person", async () => {
    await expect(
      createPerson({ fullName: "Person Viewer Attempt", ansarId: testAnsarId2 }, viewerActor)
    ).rejects.toThrow(/Forbidden/);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/integration/people-service.test.ts`
Expected: FAIL (module not found)

- [ ] **Step 3: Implement `people-service.ts` and `people-actions.ts`**

Implement queries with pagination, search, filters, duplicate check, mutation handlers with atomic transactions, audit event logging, and Server Actions with `assertPermission`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run tests/integration/people-service.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add features/people/ tests/integration/people-service.test.ts
git commit -m "feat(people): implement people service, server actions, RBAC, and audit logging"
```

---

### Task 6: Accessible shadcn/ui People Management UI (`/people` and `/designations`)

**Files:**
- Create: `features/people/components/people-directory-client.tsx`
- Create: `features/people/components/people-table.tsx`
- Create: `features/people/components/person-sheet-form.tsx`
- Create: `features/people/components/person-details-dialog.tsx`
- Create: `features/people/components/person-archive-dialog.tsx`
- Create: `app/(dashboard)/people/page.tsx`
- Create: `app/(dashboard)/designations/page.tsx`
- Modify: `components/layout/app-sidebar.tsx`

**Interfaces:**
- Consumes: `features/people/services/people-service.ts`, `features/people/actions/people-actions.ts`, `features/designations/services/designation-service.ts`
- Produces:
  - Accessible `/people` directory page with search, filters, and slide-over CRUD
  - Accessible `/designations` catalogue page with hierarchy view and dynamic assistant position creation button

- [ ] **Step 1: Check required shadcn components and verify installation**

Ensure `dropdown-menu`, `tooltip`, `sheet`, `dialog`, `table`, `input`, `select`, `badge`, `button`, `card`, `alert` are available in `components/ui/*`.

- [ ] **Step 2: Build People UI components**

- `people-table.tsx`: Displays personnel data with Bengali column headers (ক্র. নং, নাম, পদবি, ব্যাজ নং, আনসার আইডি, মোবাইল নং, অবস্থা, পদক্ষেপ), natural badge sort presentation, status badges, and accessible action dropdown.
- `person-sheet-form.tsx`: Slide-over Sheet form with Bengali labels, autofocus, required indicators for `fullName` and `ansarId`, live duplicate warning alerts, server error banners, and loading spinners.
- `person-details-dialog.tsx`: Clean dialog displaying all personnel information formatted with Bengali labels.
- `person-archive-dialog.tsx`: Accessible confirmation modal before marking a person archived.
- `people-directory-client.tsx`: Coordinates search input debouncing (300ms), designation filter, status tabs, pagination, and modal dialog states.

- [ ] **Step 3: Build Server Pages and Navigation**

- `app/(dashboard)/people/page.tsx`: Protected server page loading initial paginated people and active designations.
- `app/(dashboard)/designations/page.tsx`: Protected server page loading designations catalogue, showing badge colors and report order, with an Admin button to add the next assistant deputy head position.
- `components/layout/app-sidebar.tsx`: Add `/designations` entry under Admin menu if not present.

- [ ] **Step 4: Verify UI compilation & typecheck**

Run: `pnpm tsc --noEmit`
Expected: 0 errors

- [ ] **Step 5: Commit**

```bash
git add app/(dashboard)/people/ app/(dashboard)/designations/ features/people/components/ components/layout/app-sidebar.tsx
git commit -m "feat(ui): implement accessible shadcn/ui people directory and designations catalogue"
```

---

### Task 7: End-to-End Verification & Phase 2 Gate Sign-off

**Files:**
- Create: `tests/e2e/people.spec.ts`
- Modify: `progress-tracker.md`

- [ ] **Step 1: Write Playwright E2E test**

Create `tests/e2e/people.spec.ts` testing:
1. Admin logs in and navigates to `/people`.
2. Creates a person with Bengali name, badge number, and Ansar ID.
3. Verifies person appears in the directory table.
4. Attempts to create another person with the identical Ansar ID and asserts that the Bengali duplicate error is displayed and submission is blocked.
5. Edits person record.
6. Archives person and verifies table updates.

- [ ] **Step 2: Run all verification commands**

Run:
1. `pnpm vitest run` (all unit & integration tests)
2. `pnpm tsc --noEmit` (strict TypeScript validation)
3. `pnpm eslint` (lint check)
4. `pnpm build` (production build gate)

- [ ] **Step 3: Update `progress-tracker.md`**

Mark Phase 2 as Completed with summary of delivered artifacts, migrations, and test results.

- [ ] **Step 4: Commit**

```bash
git add tests/e2e/people.spec.ts progress-tracker.md
git commit -m "docs: complete Phase 2 verification and update progress tracker"
```
