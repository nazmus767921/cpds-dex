# Phase 2 Design Specification — Designation Catalogue and People Management

**Date:** 2026-11-01  
**Phase:** Phase 2 of `master-build-phases.md`  
**Status:** Draft (Under Builder Check)

---

## 1. Intent and Why

Phase 2 builds the core personnel management engine of the system. While Phase 1 established the database foundation, authentication, and RBAC, Phase 2 makes the personnel database fully operational for real data entry, updates, search, and lookup.

Official Bengali organizational reports depend entirely on the integrity, ordering, and identity of people records. Therefore:
- The system must enforce **strict uniqueness for Ansar IDs** at both the database level and application level, blocking submission if a duplicate Ansar ID is attempted.
- All identifiers (Ansar ID, phone number, code/card number, badge number) must be preserved exactly as entered (as text) to protect leading zeros and alphanumeric formats.
- Badge numbers must never be auto-generated or derived; they are manually managed. A natural sort key (`badge_sort_key`) must be computed for natural ordering (e.g. `১৬/২` before `১৬/১০`).
- Role-based access control must be strictly enforced on the server: Admins and Editors can create and edit people; only Admins can archive people; Viewers have read-only access.
- Every mutation must be recorded in the append-only audit trail.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- **Unique Ansar ID Constraint:** Add a database unique index on `people.ansar_id` via a new reviewed Drizzle migration (`20261101_ansar_id_unique`), and enforce pre-flight duplicate checks in the server action with clear Bengali error feedback. For manual creation in the UI, Ansar ID is mandatory (`min(1)`).
- **Designation Catalogue Service & UI:** Provide access to the baseline Bengali designations, badge type mappings (সবুজ, হলুদ, কমলা, লাল), report priorities, and support dynamic addition of sequential assistant deputy head positions (`সহকারী উপ-প্রধান - ৩+`) via an Admin action on `/designations`.
- **Natural Badge Sort Key:** Implement a robust natural sorter utility supporting Bengali (`০-৯`) and ASCII digits, multi-segment slash notations (`১৬/২`), generating a deterministic `badge_sort_key` stored on the person record for high-performance indexing and sorting.
- **People Directory CRUD:**
  - Create Person (Admin/Editor).
  - Update Person (Admin/Editor).
  - Archive / Restore Person (Admin only).
  - View Person Details (Admin/Editor/Viewer).
- **Server-Side Search, Filter, and Pagination:**
  - Search across Name (Bangla/English), Ansar ID, Phone, and Badge Number.
  - Filter by Designation and Status (`active`, `archived`, `all`).
  - Server-paginated queries with stable sorting (`badge_sort_key ASC` or `created_at DESC`).
- **Duplicate Warnings for Other Identifiers:** Provide non-blocking visual warnings (`<Alert>`) for duplicate Phone, Code/Card, and Badge numbers while strictly blocking duplicate Ansar IDs.
- **Administrative UI (`/people` and `/designations`):** Accessible, responsive interface built strictly with **shadcn/ui** primitives (`Table`, `Sheet`, `Dialog`, `Input`, `Select`, `Badge`, `Button`, `Card`, `Tooltip`).
- **Comprehensive Verification:** Unit tests for badge sorting and schema validation; integration tests for CRUD, Ansar ID uniqueness, RBAC enforcement, and audit trail verification.

### Non-Goals (Deferred to Later Phases)
- CSV bulk import wizard (Phase 3).
- Group formation and roster assignment (Phase 4).
- Report generation and PDF/XLSX export engines (Phases 5–7).
- Snapshot reproducibility (Phase 8).

### Anti-Goals (Must Never Happen)
- **Never auto-generate badge numbers** or mutate badge numbers based on group leader badge numbers.
- **Never store identifiers as numbers**; leading zeros in phones (`017...`) and Ansar IDs (`00123...`) must never be stripped.
- **Never allow duplicate Ansar IDs** to enter the database.
- **Never allow Viewers to execute mutations** or Editors to archive records.
- **Never hard-code designations** to only two assistant deputy head positions.
- **Never delete people records physically** when archiving; maintain referential and audit integrity.

---

## 3. Constraints

1. **Stack Alignment:** Next.js `16.4.3` App Router, React `19.3.1`, Tailwind CSS v4, shadcn/ui with OKLCH tokens, Drizzle ORM `1.0.0-rc.5`, PostgreSQL 18.x (Neon).
2. **Mandatory UI Rule:** All interfaces, dialogs, sheets, tables, and form controls must be composed using shadcn/ui components (`components/ui/*`). Custom styling must adhere to `ui-context.md` (WCAG 2.2 AA, Bengali font line-height, mobile viewport support down to 320px).
3. **RBAC Policy:**
   - `people:view`: Admin, Editor, Viewer.
   - `people:create`: Admin, Editor.
   - `people:update`: Admin, Editor.
   - `people:archive`: Admin only.
   - `settings:manage`: Admin only (for managing designation positions).
4. **Audit Requirement:** All creates, updates, archives, and restores must log an audit event with sanitized payload.

---

## 4. Approaches & Selected Architectural Path

### Evaluated Alternatives
- **Approach A (Selected): Database-Enforced Unique Index + Pre-flight Validation + Responsive Slide-over Sheet CRUD**
  - Add a unique index on `ansar_id` in PostgreSQL (`WHERE ansar_id IS NOT NULL AND ansar_id != ''`).
  - Zod validation and Server Action run a fast pre-flight check returning immediate inline feedback: *"এই আনসার আইডিটি (ID) ইতিমধ্যে নিবন্ধিত রয়েছে।"*
  - Handle race conditions via DB unique constraint violation (`23505`) translation.
  - Use a responsive slide-over `Sheet` for person creation/editing, preserving table filter/search context.
- **Approach B: Strict `NOT NULL UNIQUE` Column + Full-page Routes**
  - Rejected because `NOT NULL` prevents handling any draft or partial import records without an Ansar ID, and full-page routes add unnecessary round-trips compared to slide-over sheets for quick edits.
- **Approach C: Application-only Duplicate Check**
  - Rejected because application-level checks without a database unique constraint permit race conditions and violate the explicit user requirement: *"ansar ID must have unique constraits."*

---

## 5. Detailed Design & Technical Specifications

### 5.1 Database Migration: Ansar ID Unique Index
A new migration will add a unique index to the `people` table:
```sql
CREATE UNIQUE INDEX IF NOT EXISTS "people_ansar_id_unique" ON "people" ("ansar_id") WHERE "ansar_id" IS NOT NULL AND "ansar_id" != '';
```
In Drizzle schema (`server/db/schema/people.ts`), this is represented via table configuration index definition with unique condition or explicit migration.

### 5.2 Natural Badge Number Sorting Algorithm
Badge numbers follow patterns such as:
- Bengali digits: `১৬/২`, `১৬/১০`, `১`, `১০`
- ASCII digits: `16/2`, `16/10`, `1`, `10`
- Alphanumeric / Prefixes: `A-1`, `A-2`, `HQ-10`

The sorter (`domain/people/badge-sorter.ts`):
1. Normalizes Bengali digits (`০-৯`) to ASCII digits (`0-9`).
2. Splits into numeric and non-numeric tokens.
3. Formats numeric segments into fixed-width zero-padded segments (e.g. 6 digits: `000016/000002` vs `000016/000010`).
4. Produces `badge_sort_key` string, ensuring standard string comparison correctly sorts `16/2` before `16/10`.
5. Null/empty badge numbers sort to the end with a high sentinel value (e.g., `~`).

### 5.3 Designation Catalogue Domain & Service
- `domain/designations/types.ts`: Domain types for designation categories, badge labels, and position ordering.
- `domain/designations/default-catalogue.ts`: Baseline 5 designations with standard badge colors:
  - উপ-প্রধান → সবুজ (Priority 1)
  - সহকারী উপ-প্রধান - ১ → হলুদ (Priority 2, Position 1)
  - সহকারী উপ-প্রধান - ২ → হলুদ (Priority 2, Position 2)
  - গ্রুপ লিডার → কমলা (Priority 3)
  - সহকারী গ্রুপ লিডার → লাল (Priority 4)
- `server/designations/designation-service.ts`:
  - `listDesignations(includeInactive?: boolean)`: Retrieves active designations ordered by `report_priority ASC, position_order ASC`.
  - `ensureAssistantDeputyPosition(positionNumber: number)`: Dynamically adds or retrieves an assistant deputy position (e.g., Position 3 → `সহকারী উপ-প্রধান - ৩`).

### 5.4 People Service & Server Actions
Located in `features/people/services/people-service.ts` and `features/people/actions/people-actions.ts`:
- **Validation Schemas (`features/people/schemas/people-schemas.ts`):**
  - `createPersonSchema`: Zod schema validating Bengali/English `fullName` (required, 2-100 chars), `ansarId` (optional/required text), `phone` (text), `codeNo` (text), `badgeNoOriginal` (text), `fatherName`, `motherName`, `designationId` (UUID).
  - `updatePersonSchema`: `createPersonSchema` + `id`.
  - `peopleQuerySchema`: `search`, `designationId`, `status`, `page`, `pageSize`, `sortBy`, `sortOrder`.
- **Pre-flight Duplicate Detection:**
  - `checkDuplicateAnsarId(ansarId: string, excludePersonId?: string)`: Throws validation error if found.
  - `checkDuplicateWarnings(phone?: string, codeNo?: string, badgeNo?: string, excludePersonId?: string)`: Returns non-blocking warning flags.
- **Server Actions:**
  - `createPersonAction(input)`: Authorized with `assertPermission(actor, "people:create")`. Computes `badgeSortKey`, inserts record, records audit event `person.created`.
  - `updatePersonAction(input)`: Authorized with `assertPermission(actor, "people:edit")`. Recomputes `badgeSortKey`, updates record, records audit event `person.updated`.
  - `archivePersonAction(id)`: Authorized with `assertPermission(actor, "people:archive")`. Sets `status = 'archived'`, records audit event `person.archived`.
  - `restorePersonAction(id)`: Authorized with `assertPermission(actor, "people:archive")`. Sets `status = 'active'`, records audit event `person.restored`.

### 5.5 UI Component Structure (shadcn/ui)
Located under `features/people/components/` and `app/(dashboard)/people/`:
1. `app/(dashboard)/people/page.tsx`: Server Component verifying `requireAuth()` and `assertPermission(actor, "people:view")`, fetching initial paginated data and designation list.
2. `features/people/components/people-directory-client.tsx`: Main Client Component managing table state, search debouncing, and sheet open states.
3. `features/people/components/people-table.tsx`: Composed with shadcn `Table`, `Badge`, `Button`, `DropdownMenu`, and `Tooltip`.
4. `features/people/components/person-sheet-form.tsx`: Slide-over form using shadcn `Sheet`, `Form`, `Input`, `Select`, `Button`, and `Alert` for validation errors and duplicate warnings.
5. `features/people/components/person-details-dialog.tsx`: Composed with shadcn `Dialog` and `Card` for detailed personnel record inspection.
6. `features/people/components/person-archive-dialog.tsx`: Accessible confirmation dialog using shadcn `Dialog` before archiving a person.
7. `app/(dashboard)/designations/page.tsx`: Dedicated designation catalogue view showing priority hierarchy, position numbers, and badge color associations.

---

## 6. What's Left to the Builder

- Exact debounce timeout for search input (recommended: 300ms).
- Exact page size choices for pagination (recommended: [10, 25, 50], default 10).
- Minor styling polish such as badge color tokens aligning with `ui-context.md`.
- Form layout ordering matching the official reference format: নাম (Name), পদবি (Designation), ব্যাজ নং (Badge No), আনসার আইডি (Ansar ID), কার্ড নং / কোড নং (Code No), মোবাইল নং (Phone), পিতা (Father), মাতা (Mother).

---

## 7. Verification and Testing Plan

1. **Unit Tests (`tests/unit/badge-sorter.test.ts`):**
   - Natural sorting of Bengali numbers: `১৬/২` < `১৬/১০`, `১` < `২` < `১০`.
   - Natural sorting of English numbers: `16/2` < `16/10`.
   - Handling of empty/null badge numbers and mixed prefixes.
2. **Unit Tests (`tests/unit/people-schemas.test.ts`):**
   - Zod schema validation for valid Bengali names, text preservation of phone numbers with leading zeros, and optional parentage fields.
3. **Integration Tests (`tests/integration/people-service.test.ts`):**
   - Unique Ansar ID enforcement: Attempting to insert two people with the same Ansar ID fails with duplicate validation error.
   - Text preservation: Creating a person with `phone: "01712345678"` and `ansarId: "00987"` verifies exact string retrieval.
   - RBAC rules:
     - Editor can create and update, but fails when calling archive.
     - Viewer fails when calling create, update, or archive.
   - Audit trail: Mutations generate appropriate `audit_logs` entries with actor ID and changed fields.
4. **End-to-End Browser Tests (`tests/e2e/people.spec.ts`):**
   - Login as Admin, navigate to `/people`, create a person, verify in table.
   - Attempt duplicate Ansar ID, verify blocking Bengali error message.
   - Edit person details, archive person, verify status badge updates.
