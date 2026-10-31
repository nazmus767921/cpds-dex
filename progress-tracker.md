# Progress Tracker — People Information Management & Organizational Reporting System

**Current Status:** Phase 3 Completed  
**Next Phase:** Phase 4 — Group Management and Roster Workflows  
**Last Updated:** 2026-11-01

---

## Phase Status Summary

| Phase | Description | Status | Verification Gate |
|---|---|---|---|
| **Phase 0** | Product validation, repository inspection, and project bootstrap | ✅ **Completed** | Build, Lint, Typecheck, Unit Test passing; visual PDF analysis completed |
| **Phase 1** | Database foundation, authentication, and RBAC | ✅ **Completed** | Full core Drizzle schema + SQL migration, Better Auth, RBAC guards, admin bootstrap, audit service, login/users/audit UI |
| **Phase 2** | Designation catalogue and people management | ✅ **Completed** | Server-side CRUD, search, pagination, audit, unique Ansar ID constraint, natural badge sorting, accessible shadcn/ui directory |
| **Phase 3** | CSV import workflow | ✅ **Completed** | Stream-aware parsing, auto column mapping, dry-run validation, intra-batch & DB duplicate checks, transactional partial commit, accessible shadcn/ui wizard |
| **Phase 4** | Group management and roster workflows | ⚪ Queued | 1 leader per group, assistant group leader, roster sort |
| **Phase 5** | Domain rules and combined report data engine | ⚪ Queued | Hierarchy ordering, natural badge sort, pure tests |
| **Phase 6** | Combined report PDF and XLSX outputs | ⚪ Queued | Playwright PDF, ExcelJS, visual match to reference |
| **Phase 7** | Individual group report engine and outputs | ⚪ Queued | Leader excluded, assistant 1st, sheet slug |
| **Phase 8** | Report snapshots, history, and audit completion | ⚪ Queued | Immutable snapshot reproduction, authorized download |
| **Phase 9** | Production hardening, deployment, and acceptance testing | ⚪ Queued | Security audit, backups, end-to-end tests |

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
   - Working policy: Active groups require an assistant group leader for official reports, but group creation allows intermediate draft state.
3. **Group Membership:**
   - Working policy: At most one active group membership per person at a time.
4. **Unassigned People in Reports:**
   - Working policy: People without group assignments will be flagged in report-readiness issues rather than silently dumped into member lists.
5. **Uniqueness Constraints:**
   - Working policy: Phone numbers are not unique. Ansar ID and Code No are validated for duplicates and warned during import/creation.
6. **Sheet Name Collision:**
   - Working policy: Example `16/2` + `Nazmus Sakib` => `2-nazmus_sakib`. Collisions append deterministic sequence suffix `_2`.

---

## Next Steps (Phase 4 — Group Management & Roster Workflows)
- Implement Group Directory and Group Management CRUD (`groups` table, status, timestamps).
- Enforce exactly one group leader per group through `groups.leader_person_id` (excluded from member roster).
- Implement group roster membership (`group_memberships` table) with assistant group leader positioned first.
- Naturally sort remaining group members by `badge_sort_key ASC`.
- Build searchable member assignment dialog and roster management interface using shadcn/ui.
