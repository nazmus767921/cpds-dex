# Phase 1 Design Specification — Database Foundation, Authentication, and RBAC

**Date:** 2026-11-01  
**Phase:** Phase 1 of `master-build-phases.md`  
**Status:** Draft (Pending Builder Check & User Approval)

---

## 1. Intent and Why

Phase 1 establishes the persistent data model, authentication lifecycle, role-based access control (RBAC), and audit trail required before any people, group, import, or report workflows are built.

The People Information Management & Organizational Reporting System handles sensitive personnel identifiers (Ansar ID, code/card number, phone, badge number, parentage) and official Bengali administrative reports. Therefore:
- Every protected page, Server Action, and Route Handler must authenticate the user and verify permissions on the server.
- Public self-registration must be disabled so only an existing Admin (or the CLI bootstrap script for the first Admin) can create accounts and assign roles.
- Deactivated accounts must be immediately blocked from signing in or using existing sessions.
- The core PostgreSQL schema must enforce referential integrity and text-preservation rules for identifiers while avoiding premature hard uniqueness constraints on unresolved business fields.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- Define and migrate the complete core PostgreSQL schema via Drizzle ORM (`1.0.0-rc.5`) and Drizzle Kit.
- Integrate Better Auth with PostgreSQL and Drizzle for email/password authentication and session management, with public sign-up disabled.
- Implement a pure, centralized domain RBAC module (`admin`, `editor`, `viewer`) and server-side authorization guards.
- Provide a secure, non-public CLI bootstrap script (`pnpm db:bootstrap-admin`) that idempotently provisions the initial Admin account and default designations catalogue.
- Implement the append-only audit-event service (`audit_logs`) with sensitive-field redaction.
- Deliver the login flow (`/login`), Next.js 16 `proxy.ts` early route protection, authenticated `AppShell` header/sidebar with role-aware navigation and sign-out, `/dashboard` overview, Admin-only `/users` management workflow (create user, update role, activate/deactivate user), and Admin-only `/audit-logs` viewer.
- Verify everything with unit, integration, and end-to-end tests.

### Non-Goals (Deferred to Later Phases)
- Full People CRUD, search, and designation management UI (Phase 2).
- CSV file parsing and import wizard UI (Phase 3).
- Group CRUD and roster assignment UI (Phase 4).
- Combined and individual group report engines and PDF/XLSX generators (Phases 5–7).
- Full report snapshot history and advanced audit filtering UI (Phase 8).

### Anti-Goals (Must Never Happen)
- Never allow public self-registration (`/api/auth/sign-up/email` must reject unauthenticated/public sign-ups).
- Never rely on UI hiding or `proxy.ts` alone as the security boundary; every mutation and protected data query must verify permissions server-side.
- Never store identifier fields (`ansar_id`, `code_no`, `phone`, `badge_no_original`) as numeric types.
- Never add hard database unique constraints on `phone`, `ansar_id`, `code_no`, or `badge_no_original` in Phase 1 (duplicates are handled as application validation warnings/issues per `architecture.md`).
- Never allow an Admin to deactivate or demote their own account if doing so would leave the system with zero active Admins.

---

## 3. Constraints

1. **Stack Compatibility:** Next.js `16.4.3` (App Router, `proxy.ts`), React `19.3.1`, Drizzle ORM `1.0.0-rc.5` with `pg.Pool`, Zod `v4`, Tailwind CSS `v4`, and `@base-ui/react` shadcn components.
2. **Text Identifiers:** All human-entered identifiers in `people` are `text` columns.
3. **Group Leader Separation:** `groups.leader_person_id` references `people.id`; the group leader is not stored as a member row in `group_memberships`.
4. **Role Baseline (`project-overview.md`):**
   - `admin`: Full access, including `people:archive`, `users:manage`, `audit:view`, `settings:manage`.
   - `editor`: View/search people & groups, create/update people, CSV import, create/update groups, assign leader/members, generate/export reports. Cannot archive people, manage users, or view audit logs.
   - `viewer`: View/search people & groups, generate and export reports. Cannot create, update, archive, or import records.
5. **Security & Audit:** Log actor, action, entity type, entity ID, timestamp, and safe before/after snapshots without leaking passwords, session tokens, or secrets.

---

## 4. Approaches Considered

### Approach 1: Full Core Schema Upfront + Application-Owned RBAC Layer (Selected)
- **Description:** Define all planned core tables (`user`, `session`, `account`, `verification`, `designations`, `people`, `groups`, `group_memberships`, `import_batches`, `import_rows`, `report_runs`, `report_snapshots`, `audit_logs`) in `server/db/schema/` and generate reviewed SQL migrations in Phase 1. Use Better Auth for authentication/sessions and keep RBAC permission mapping and server guards in application domain/server modules (`domain/authorization`, `server/authorization`).
- **Trade-offs:** Slightly larger initial schema file, but fulfills the Phase 1 scope in `master-build-phases.md`, validates foreign keys early, and keeps authorization rules decoupled from plugin internals.

### Approach 2: Phased Auth-Only Schema Now + Better Auth Admin Plugin
- **Description:** Create only Better Auth tables and `audit_logs` in Phase 1, deferring domain tables to Phases 2–8, and delegate RBAC to Better Auth's `admin` plugin.
- **Trade-offs:** Rejected because `architecture.md` explicitly requires application-owned RBAC policies and `master-build-phases.md` calls for creating the planned Drizzle schemas and foreign keys in Phase 1.

---

## 5. Detailed Technical Design (Decided)

### 5.1 Database Schema (`server/db/schema/`)

All timestamps use `timestamp(..., { withTimezone: true })` in UTC.

1. **Auth & Users (`server/db/schema/auth.ts`):**
   - `user`:
     - `id`: `text("id").primaryKey()`
     - `name`: `text("name").notNull()`
     - `email`: `text("email").notNull().unique()`
     - `emailVerified`: `boolean("email_verified").notNull().default(false)`
     - `image`: `text("image")`
     - `role`: `text("role").$type<"admin" | "editor" | "viewer">().notNull().default("viewer")`
     - `isActive`: `boolean("is_active").notNull().default(true)`
     - `createdAt`: `timestamp("created_at", { withTimezone: true }).notNull().defaultNow()`
     - `updatedAt`: `timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()`
   - `session`:
     - `id`: `text("id").primaryKey()`
     - `expiresAt`: `timestamp("expires_at", { withTimezone: true }).notNull()`
     - `token`: `text("token").notNull().unique()`
     - `createdAt`: `timestamp("created_at", { withTimezone: true }).notNull().defaultNow()`
     - `updatedAt`: `timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()`
     - `ipAddress`: `text("ip_address")`
     - `userAgent`: `text("user_agent")`
     - `userId`: `text("user_id").notNull().references(() => user.id, { onDelete: "cascade" })`
   - `account`:
     - `id`: `text("id").primaryKey()`
     - `accountId`: `text("account_id").notNull()`
     - `providerId`: `text("provider_id").notNull()`
     - `userId`: `text("user_id").notNull().references(() => user.id, { onDelete: "cascade" })`
     - `accessToken`: `text("access_token")`
     - `refreshToken`: `text("refresh_token")`
     - `idToken`: `text("id_token")`
     - `accessTokenExpiresAt`: `timestamp("access_token_expires_at", { withTimezone: true })`
     - `refreshTokenExpiresAt`: `timestamp("refresh_token_expires_at", { withTimezone: true })`
     - `scope`: `text("scope")`
     - `password`: `text("password")`
     - `createdAt`: `timestamp("created_at", { withTimezone: true }).notNull().defaultNow()`
     - `updatedAt`: `timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()`
   - `verification`:
     - `id`: `text("id").primaryKey()`
     - `identifier`: `text("identifier").notNull()`
     - `value`: `text("value").notNull()`
     - `expiresAt`: `timestamp("expires_at", { withTimezone: true }).notNull()`
     - `createdAt`: `timestamp("created_at", { withTimezone: true }).defaultNow()`
     - `updatedAt`: `timestamp("updated_at", { withTimezone: true }).defaultNow()`

2. **Designations (`server/db/schema/designations.ts`):**
   - `designations`:
     - `id`: `uuid("id").defaultRandom().primaryKey()`
     - `code`: `text("code").notNull().unique()` (e.g. `deputy_head`, `assistant_deputy_head_1`, `assistant_deputy_head_2`, `group_leader`, `assistant_group_leader`)
     - `nameBn`: `text("name_bn").notNull()`
     - `category`: `text("category").$type<"deputy_head" | "assistant_deputy_head" | "group_leader" | "assistant_group_leader">().notNull()`
     - `badgeTypeLabel`: `text("badge_type_label").$type<"সবুজ" | "হলুদ" | "কমলা" | "লাল">().notNull()`
     - `reportPriority`: `integer("report_priority").notNull()`
     - `positionOrder`: `integer("position_order")` (used for ordering multiple `assistant_deputy_head` positions)
     - `isActive`: `boolean("is_active").notNull().default(true)`
     - `createdAt`, `updatedAt`

3. **People (`server/db/schema/people.ts`):**
   - `people`:
     - `id`: `uuid("id").defaultRandom().primaryKey()`
     - `fullName`: `text("full_name").notNull()`
     - `ansarId`: `text("ansar_id")`
     - `codeNo`: `text("code_no")`
     - `phone`: `text("phone")`
     - `badgeNoOriginal`: `text("badge_no_original")`
     - `badgeSortKey`: `text("badge_sort_key")`
     - `fatherName`: `text("father_name")`
     - `motherName`: `text("mother_name")`
     - `designationId`: `uuid("designation_id").references(() => designations.id, { onDelete: "set null" })`
     - `status`: `text("status").$type<"active" | "archived">().notNull().default("active")`
     - `createdById`: `text("created_by_id").references(() => user.id, { onDelete: "set null" })`
     - `updatedById`: `text("updated_by_id").references(() => user.id, { onDelete: "set null" })`
     - `createdAt`, `updatedAt`
   - Indexes on `ansarId`, `phone`, `badgeSortKey`, `designationId`, `status`, `fullName`.

4. **Groups & Memberships (`server/db/schema/groups.ts`):**
   - `groups`:
     - `id`: `uuid("id").defaultRandom().primaryKey()`
     - `leaderPersonId`: `uuid("leader_person_id").notNull().references(() => people.id, { onDelete: "restrict" })`
     - `exportSlugOverride`: `text("export_slug_override")`
     - `status`: `text("status").$type<"active" | "archived">().notNull().default("active")`
     - `createdById`, `updatedById`, `createdAt`, `updatedAt`
   - `group_memberships`:
     - `id`: `uuid("id").defaultRandom().primaryKey()`
     - `groupId`: `uuid("group_id").notNull().references(() => groups.id, { onDelete: "cascade" })`
     - `personId`: `uuid("person_id").notNull().references(() => people.id, { onDelete: "restrict" })`
     - `membershipRole`: `text("membership_role").$type<"assistant_group_leader" | "regular_member">().notNull().default("regular_member")`
     - `status`: `text("status").$type<"active" | "inactive">().notNull().default("active")`
     - `joinedAt`, `leftAt`, `createdById`, `updatedAt`
   - Indexes on `groups.leaderPersonId`, `groups.status`, `group_memberships.groupId`, `group_memberships.personId`, `group_memberships.status`.

5. **Imports (`server/db/schema/imports.ts`):**
   - `import_batches` and `import_rows` for CSV staging, validation, and commit tracking.

6. **Reports & Snapshots (`server/db/schema/reports.ts`):**
   - `report_runs` and `report_snapshots` for immutable report history and authorized downloads.

7. **Audit Logs (`server/db/schema/audit.ts`):**
   - `audit_logs`:
     - `id`: `uuid("id").defaultRandom().primaryKey()`
     - `actorUserId`: `text("actor_user_id").references(() => user.id, { onDelete: "set null" })`
     - `action`: `text("action").notNull()`
     - `entityType`: `text("entity_type").notNull()`
     - `entityId`: `text("entity_id").notNull()`
     - `beforeState`: `jsonb("before_state")`
     - `afterState`: `jsonb("after_state")`
     - `metadata`: `jsonb("metadata")`
     - `ipAddress`: `text("ip_address")`
     - `createdAt`: `timestamp("created_at", { withTimezone: true }).notNull().defaultNow()`
   - Indexes on `(entityType, entityId, createdAt)` and `(actorUserId, createdAt)`.

### 5.2 Better Auth Integration (`server/auth/index.ts`)
- Configured with `drizzleAdapter(db, { provider: "pg", schema })`.
- `emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 8 }`.
- `user.additionalFields`: `role` (`defaultValue: "viewer"`, `input: false`) and `isActive` (`defaultValue: true`, `input: false`).
- Before-hook on `/sign-in/email`: verifies that if the user record exists and `isActive === false`, sign-in is rejected with a generic `403` error (`Account is inactive`).
- Server-side session helper (`getCurrentActor()`) fetches the session via `auth.api.getSession({ headers: await headers() })`, verifies `user.isActive === true`, and returns a typed `AuthenticatedActor` (`{ id, name, email, role, isActive }`) or `null`.

### 5.3 Centralized RBAC (`domain/authorization/` & `server/authorization/`)
- Pure domain module `domain/authorization/index.ts` defines:
  - `ROLES = ["admin", "editor", "viewer"] as const`
  - `PERMISSIONS` and `ROLE_PERMISSIONS` matrix matching `project-overview.md`.
  - Pure predicates: `hasPermission(role, permission)`, `isValidRole(value)`.
- Server authorization module `server/authorization/index.ts` provides:
  - `requireAuth()`: returns `AuthenticatedActor` or throws `AppAuthError("UNAUTHENTICATED" | "ACCOUNT_INACTIVE")`.
  - `requirePermission(permission)`: calls `requireAuth()` and checks `hasPermission(actor.role, permission)`, throwing `AppAuthError("FORBIDDEN")` if denied.
  - `requireRole(allowedRoles)`: calls `requireAuth()` and checks role membership.

### 5.4 Initial Admin Bootstrap & Default Designations Seed (`scripts/bootstrap-admin.ts`)
- Invoked explicitly via `pnpm db:bootstrap-admin` (never exposed as a public HTTP endpoint).
- Reads `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD` (min 8 chars), and `INITIAL_ADMIN_NAME` from environment variables.
- Inside a database transaction:
  1. Seeds the 5 baseline designations (`উপ-প্রধান`, `সহকারী উপ-প্রধান - ১`, `সহকারী উপ-প্রধান - ২`, `গ্রুপ লিডার`, `সহকারী গ্রুপ লিডার`) idempotently using `onConflictDoUpdate` on `designations.code`.
  2. Creates the initial admin user (or ensures their role is `admin`, `isActive` is `true`, and password credential account exists using Better Auth's password hashing utility).
  3. Writes an `audit_logs` entry (`action: "system.bootstrap_admin"`).

### 5.5 User Administration & Audit Service
- `features/audit/services/audit-service.ts`:
  - `recordAuditEvent(dbOrTx, event)` sanitizes `beforeState`, `afterState`, and `metadata` to strip sensitive keys (`password`, `token`, `secret`, `hash`) before inserting into `audit_logs`.
- `features/users/services/user-service.ts`:
  - `listUsers(actor)`: requires `users:manage`.
  - `createUser(actor, input)`: requires `users:manage`, validates with Zod (`name`, `email`, `password`, `role`), hashes password with Better Auth's password hasher, inserts `user` + credential `account` in a transaction, and writes `user.created` audit log.
  - `updateUserRole(actor, { userId, role })`: requires `users:manage`, prevents demoting the last active admin, updates role in transaction, and writes `user.role_updated` audit log.
  - `setUserActiveStatus(actor, { userId, isActive })`: requires `users:manage`, prevents deactivating self or the last active admin, updates `isActive` and deletes active `session` rows for that user when deactivated, and writes `user.status_updated` audit log.

### 5.6 Application Shell, `proxy.ts`, and Pages
- `proxy.ts`: Checks session cookie presence on protected routes (`/`, `/dashboard`, `/people`, `/imports`, `/groups`, `/reports/*`, `/users`, `/audit-logs`, `/settings`) and redirects unauthenticated visitors to `/login`.
- `/login`: Clean administrative card layout in Bengali/English (`DESIGN.md` compliant), email/password form, error alert, redirects to `/dashboard` on success.
- Protected `(dashboard)` layout: Performs server-side `getCurrentActor()` check (redirecting to `/login` if unauthenticated or inactive), passes actor to `AppShell`, `AppSidebar` (hiding Admin-only navigation items for `editor` and `viewer`), and `AppHeader` (showing actor name, role badge, and sign-out button).
- `/users` (Admin only): Server-rendered user list + client dialogs/controls to create users, change roles, and toggle active status.
- `/audit-logs` (Admin only): Server-rendered table of recent audit events with actor, action, entity, timestamp, and summary details.

---

## 6. What Is Left to the Builder

- Exact file splitting inside `server/db/schema/` as long as `server/db/schema/index.ts` re-exports all tables and `drizzle.config.ts` points to it cleanly.
- Styling refinements of the `/login`, `/users`, and `/audit-logs` pages within the established `DESIGN.md` and `AppShell` conventions.
- Structuring Vitest unit/integration tests and Playwright E2E tests to cover all Phase 1 acceptance gates.
