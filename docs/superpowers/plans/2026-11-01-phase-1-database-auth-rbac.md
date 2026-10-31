# Phase 1: Database Foundation, Authentication, and RBAC Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the complete Phase 1 vertical slice: full core PostgreSQL/Drizzle schema and SQL migration, Better Auth email/password authentication with public sign-up disabled, centralized domain RBAC (`admin`, `editor`, `viewer`) and server guards, append-only audit service with redaction, non-public initial admin & designations bootstrap CLI, and protected `/login`, `/dashboard`, `/users`, and `/audit-logs` UI routes.

**Architecture:** Modular monolith inside Next.js 16.4.3 App Router. Pure authorization and designation catalogue rules live in `domain/`; Drizzle schemas, Better Auth configuration, and server guards live in `server/`; user management and audit use cases live in `features/{users,audit}/`; UI pages in `app/` use Server Components by default and delegate mutations to Server Actions.

**Tech Stack:** Next.js 16.4.3, React 19.3.1, TypeScript 5 (`strict: true`), Drizzle ORM `1.0.0-rc.5` + Drizzle Kit `1.0.0-rc.5`, PostgreSQL (`pg`), Better Auth, Zod v4, Tailwind CSS v4, shadcn/ui (`@base-ui/react`), Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-01-phase-1-database-auth-rbac-design.md`

## Global Constraints

- Next.js `16.4.3` uses `proxy.ts` (not `middleware.ts`) for early request interception, and `proxy.ts` is never the sole authorization boundary.
- All human-entered identifiers (`ansar_id`, `code_no`, `phone`, `badge_no_original`) in `people` must be `text` columns; never numeric types.
- No hard DB uniqueness constraints on `phone`, `ansar_id`, `code_no`, or `badge_no_original` in Phase 1.
- Group leader is stored on `groups.leader_person_id` and never as a `group_memberships` roster row.
- Public self-registration must be disabled (`disableSignUp: true` in Better Auth email/password config, and `input: false` on `role` and `isActive`).
- Three roles only: `admin`, `editor`, `viewer`, with permissions matching `project-overview.md`.
- Inactive accounts (`isActive === false`) are blocked at sign-in, stripped of active sessions upon deactivation, and rejected by server-side `getCurrentActor()`.
- An Admin cannot demote or deactivate an account if it would leave the system with zero active Admins.
- Audit payloads must strip sensitive keys (`password`, `token`, `secret`, `hash`, `accessToken`, `refreshToken`, `idToken`) recursively before persisting.

## Review Focus

1. **Case-insensitive / whitespace-padded email on user creation and bootstrap:** Creating `Admin@Example.com ` when `admin@example.com` exists must normalize to lowercase trimmed email and fail cleanly with a structured duplicate-email domain error instead of an unhandled DB constraint crash.
2. **Last-active-admin lockout via role change or deactivation:** Attempting to change the sole active `admin` to `editor`/`viewer` or set `isActive: false` on the sole active `admin` must throw a `LAST_ADMIN_REQUIRED` domain error before mutating the database.
3. **Nested sensitive fields in audit logs:** Calling `recordAuditEvent` with nested objects or arrays containing `{ account: { password: "secret", token: "abc" } }` must redact those nested keys to `"[REDACTED]"` rather than only checking top-level properties.
4. **Inactive user with an existing session cookie:** If a user's `isActive` flag is flipped to `false` in the database, `assertAuthenticatedActor()` / `getCurrentActor()` must reject the session with `ACCOUNT_INACTIVE` even if a session object was presented.
5. **Viewer or Editor invoking Admin server services directly:** Calling `createUser`, `updateUserRole`, `setUserActiveStatus`, or `listAuditLogs` with an `editor` or `viewer` actor must throw `AppAuthError` (`FORBIDDEN`, HTTP 403) before touching the database.

---

### Task 1: Centralized Domain RBAC & Server Authorization Guards

**Files:**
- Create: `domain/authorization/index.ts`
- Create: `server/authorization/index.ts`
- Test: `tests/unit/authorization.test.ts`

**Interfaces:**
- Produces from `domain/authorization/index.ts`:
  - `ROLES = ["admin", "editor", "viewer"] as const`
  - `type Role = (typeof ROLES)[number]`
  - `PERMISSIONS = ["people:view", "people:create", "people:update", "people:archive", "imports:manage", "groups:view", "groups:create", "groups:update", "groups:assign", "reports:view", "reports:generate", "reports:export", "users:manage", "audit:view", "settings:manage"] as const`
  - `type Permission = (typeof PERMISSIONS)[number]`
  - `ROLE_LABELS_BN: Record<Role, string>`
  - `isValidRole(value: unknown): value is Role`
  - `hasPermission(role: Role, permission: Permission): boolean`
  - `getPermissionsForRole(role: Role): readonly Permission[]`
- Produces from `server/authorization/index.ts`:
  - `interface AuthenticatedActor { id: string; name: string; email: string; role: Role; isActive: boolean }`
  - `class AppAuthError extends Error { readonly code: "UNAUTHENTICATED" | "ACCOUNT_INACTIVE" | "FORBIDDEN"; readonly status: 401 | 403 }`
  - `assertAuthenticatedActor(actor: AuthenticatedActor | null | undefined): AuthenticatedActor`
  - `assertPermission(actor: AuthenticatedActor | null | undefined, permission: Permission): AuthenticatedActor`
  - `assertRole(actor: AuthenticatedActor | null | undefined, allowedRoles: readonly Role[]): AuthenticatedActor`

- [ ] **Step 1: Write the failing test in `tests/unit/authorization.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import {
  ROLES,
  hasPermission,
  getPermissionsForRole,
  isValidRole,
  ROLE_LABELS_BN,
} from "@/domain/authorization";
import {
  AppAuthError,
  assertAuthenticatedActor,
  assertPermission,
  assertRole,
  type AuthenticatedActor,
} from "@/server/authorization";

describe("Domain RBAC & Server Authorization Guards", () => {
  it("validates roles and Bengali labels", () => {
    expect(ROLES).toEqual(["admin", "editor", "viewer"]);
    expect(isValidRole("admin")).toBe(true);
    expect(isValidRole("superadmin")).toBe(false);
    expect(ROLE_LABELS_BN.admin).toBe("অ্যাডমিন");
    expect(ROLE_LABELS_BN.editor).toBe("এডিটর");
    expect(ROLE_LABELS_BN.viewer).toBe("ভিউয়ার");
  });

  it("enforces exact permission matrix for admin, editor, and viewer", () => {
    expect(hasPermission("admin", "users:manage")).toBe(true);
    expect(hasPermission("admin", "people:archive")).toBe(true);
    expect(hasPermission("admin", "audit:view")).toBe(true);

    expect(hasPermission("editor", "people:create")).toBe(true);
    expect(hasPermission("editor", "imports:manage")).toBe(true);
    expect(hasPermission("editor", "groups:assign")).toBe(true);
    expect(hasPermission("editor", "people:archive")).toBe(false);
    expect(hasPermission("editor", "users:manage")).toBe(false);
    expect(hasPermission("editor", "audit:view")).toBe(false);

    expect(hasPermission("viewer", "people:view")).toBe(true);
    expect(hasPermission("viewer", "groups:view")).toBe(true);
    expect(hasPermission("viewer", "reports:generate")).toBe(true);
    expect(hasPermission("viewer", "reports:export")).toBe(true);
    expect(hasPermission("viewer", "people:create")).toBe(false);
    expect(hasPermission("viewer", "groups:create")).toBe(false);
    expect(hasPermission("viewer", "imports:manage")).toBe(false);
    expect(getPermissionsForRole("viewer")).not.toContain("people:update");
  });

  it("rejects unauthenticated and inactive actors in server guards", () => {
    expect(() => assertAuthenticatedActor(null)).toThrowError(AppAuthError);
    try {
      assertAuthenticatedActor(null);
    } catch (err) {
      expect(err).toBeInstanceOf(AppAuthError);
      expect((err as AppAuthError).code).toBe("UNAUTHENTICATED");
      expect((err as AppAuthError).status).toBe(401);
    }

    const inactiveActor: AuthenticatedActor = {
      id: "u1",
      name: "Test",
      email: "t@example.com",
      role: "admin",
      isActive: false,
    };
    try {
      assertAuthenticatedActor(inactiveActor);
    } catch (err) {
      expect((err as AppAuthError).code).toBe("ACCOUNT_INACTIVE");
      expect((err as AppAuthError).status).toBe(403);
    }
  });

  it("enforces permission and role assertions on active actors", () => {
    const viewer: AuthenticatedActor = {
      id: "u2",
      name: "Viewer",
      email: "v@example.com",
      role: "viewer",
      isActive: true,
    };
    expect(assertPermission(viewer, "people:view")).toEqual(viewer);
    expect(() => assertPermission(viewer, "people:create")).toThrowError(
      AppAuthError
    );
    expect(() => assertRole(viewer, ["admin", "editor"])).toThrowError(
      AppAuthError
    );
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/unit/authorization.test.ts`
Expected: FAIL with cannot find module `@/domain/authorization`

- [ ] **Step 3: Implement `domain/authorization/index.ts` and `server/authorization/index.ts`**

Implement the exact role/permission matrix from `project-overview.md` and the `AppAuthError` + assertion helpers.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/unit/authorization.test.ts`
Expected: PASS (4 passed)

- [ ] **Step 5: Commit**

```bash
git add domain/authorization/index.ts server/authorization/index.ts tests/unit/authorization.test.ts
git commit -m "feat(auth): add centralized domain RBAC and server authorization guards"
```

---

### Task 2: Full Core Drizzle Schema & Reviewed SQL Migration

**Files:**
- Create: `server/db/schema/auth.ts`
- Create: `server/db/schema/designations.ts`
- Create: `server/db/schema/people.ts`
- Create: `server/db/schema/groups.ts`
- Create: `server/db/schema/imports.ts`
- Create: `server/db/schema/reports.ts`
- Create: `server/db/schema/audit.ts`
- Create: `server/db/schema/index.ts`
- Modify: `server/db/index.ts`
- Modify: `drizzle.config.ts`
- Create: `drizzle/migrations/0000_*.sql` (via `pnpm db:generate`)
- Test: `tests/unit/schema.test.ts`

**Interfaces:**
- Produces from `server/db/schema/index.ts`:
  - Tables: `user`, `session`, `account`, `verification`, `designations`, `people`, `groups`, `groupMemberships`, `importBatches`, `importRows`, `reportRuns`, `reportSnapshots`, `auditLogs`
- Produces from `server/db/index.ts`:
  - `db` initialized with `drizzle({ client: pool, schema })`
  - `type DbClient = typeof db`

- [ ] **Step 1: Write the failing test in `tests/unit/schema.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { getTableColumns, getTableName } from "drizzle-orm";
import {
  user,
  session,
  account,
  verification,
  designations,
  people,
  groups,
  groupMemberships,
  importBatches,
  importRows,
  reportRuns,
  reportSnapshots,
  auditLogs,
} from "@/server/db/schema";

describe("Core Drizzle Database Schema", () => {
  it("exports all 13 core tables with snake_case table names", () => {
    expect(getTableName(user)).toBe("user");
    expect(getTableName(session)).toBe("session");
    expect(getTableName(account)).toBe("account");
    expect(getTableName(verification)).toBe("verification");
    expect(getTableName(designations)).toBe("designations");
    expect(getTableName(people)).toBe("people");
    expect(getTableName(groups)).toBe("groups");
    expect(getTableName(groupMemberships)).toBe("group_memberships");
    expect(getTableName(importBatches)).toBe("import_batches");
    expect(getTableName(importRows)).toBe("import_rows");
    expect(getTableName(reportRuns)).toBe("report_runs");
    expect(getTableName(reportSnapshots)).toBe("report_snapshots");
    expect(getTableName(auditLogs)).toBe("audit_logs");
  });

  it("stores all people identifiers as text columns without hard unique constraints", () => {
    const cols = getTableColumns(people);
    expect(cols.ansarId.dataType).toBe("string");
    expect(cols.codeNo.dataType).toBe("string");
    expect(cols.phone.dataType).toBe("string");
    expect(cols.badgeNoOriginal.dataType).toBe("string");
    expect(cols.ansarId.isUnique).toBe(false);
    expect(cols.codeNo.isUnique).toBe(false);
    expect(cols.phone.isUnique).toBe(false);
    expect(cols.badgeNoOriginal.isUnique).toBe(false);
  });

  it("includes role and isActive on user table and leaderPersonId on groups", () => {
    const userCols = getTableColumns(user);
    expect(userCols.role.notNull).toBe(true);
    expect(userCols.isActive.notNull).toBe(true);

    const groupCols = getTableColumns(groups);
    expect(groupCols.leaderPersonId.notNull).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/unit/schema.test.ts`
Expected: FAIL with cannot find module `@/server/db/schema`

- [ ] **Step 3: Implement `server/db/schema/*.ts`, update `server/db/index.ts`, and generate SQL migration**

Create the schema modules matching Section 5.1 of the spec, update `server/db/index.ts` to pass `schema` to `drizzle({ client: pool, schema })`, and run `pnpm db:generate` to emit the reviewed SQL migration in `drizzle/migrations/`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/unit/schema.test.ts`
Expected: PASS (3 passed)

- [ ] **Step 5: Commit**

```bash
git add server/db/ drizzle.config.ts drizzle/ tests/unit/schema.test.ts
git commit -m "feat(db): define core Drizzle schema and initial SQL migration"
```

---

### Task 3: Append-Only Audit Event Service with Redaction

**Files:**
- Create: `features/audit/services/audit-service.ts`
- Test: `tests/unit/audit-service.test.ts`

**Interfaces:**
- Consumes: `auditLogs`, `user` from `@/server/db/schema`; `assertPermission`, `AuthenticatedActor` from `@/server/authorization`
- Produces from `features/audit/services/audit-service.ts`:
  - `interface AuditEventInput { actorUserId?: string | null; action: string; entityType: string; entityId: string; beforeState?: Record<string, unknown> | null; afterState?: Record<string, unknown> | null; metadata?: Record<string, unknown> | null; ipAddress?: string | null }`
  - `sanitizeAuditPayload(value: unknown): unknown`
  - `recordAuditEvent(executor: AuditInsertExecutor, input: AuditEventInput): Promise<{ id: string }>`
  - `listAuditLogsForAdmin(actor: AuthenticatedActor | null | undefined, options?: { limit?: number }): Promise<AuditLogListItem[]>`

- [ ] **Step 1: Write the failing test in `tests/unit/audit-service.test.ts`**

```ts
import { describe, expect, it, vi } from "vitest";
import {
  sanitizeAuditPayload,
  recordAuditEvent,
  listAuditLogsForAdmin,
} from "@/features/audit/services/audit-service";
import { AppAuthError } from "@/server/authorization";

describe("Audit Event Service", () => {
  it("recursively redacts sensitive fields in nested objects and arrays", () => {
    const raw = {
      email: "admin@example.com",
      password: "plain-password",
      nested: {
        sessionToken: "tok_123",
        refreshToken: "ref_456",
        passwordHash: "scrypt$123",
        safeField: "kept",
      },
      items: [{ secretKey: "sec", label: "ok" }],
    };

    const sanitized = sanitizeAuditPayload(raw) as Record<string, unknown>;
    expect(sanitized.email).toBe("admin@example.com");
    expect(sanitized.password).toBe("[REDACTED]");
    expect((sanitized.nested as Record<string, unknown>).sessionToken).toBe(
      "[REDACTED]"
    );
    expect((sanitized.nested as Record<string, unknown>).refreshToken).toBe(
      "[REDACTED]"
    );
    expect((sanitized.nested as Record<string, unknown>).passwordHash).toBe(
      "[REDACTED]"
    );
    expect((sanitized.nested as Record<string, unknown>).safeField).toBe("kept");
    expect(
      ((sanitized.items as Array<Record<string, unknown>>)[0]).secretKey
    ).toBe("[REDACTED]");
  });

  it("inserts sanitized payload via executor in recordAuditEvent", async () => {
    const returningMock = vi.fn().mockResolvedValue([{ id: "aud-1" }]);
    const valuesMock = vi.fn().mockReturnValue({ returning: returningMock });
    const insertMock = vi.fn().mockReturnValue({ values: valuesMock });

    const res = await recordAuditEvent(
      { insert: insertMock } as never,
      {
        actorUserId: "u1",
        action: "user.created",
        entityType: "user",
        entityId: "u2",
        afterState: { email: "new@example.com", password: "secret" },
      }
    );

    expect(res.id).toBe("aud-1");
    expect(valuesMock).toHaveBeenCalledWith(
      expect.objectContaining({
        actorUserId: "u1",
        action: "user.created",
        entityType: "user",
        entityId: "u2",
        afterState: { email: "new@example.com", password: "[REDACTED]" },
      })
    );
  });

  it("blocks non-admin actors from reading audit logs", async () => {
    await expect(
      listAuditLogsForAdmin({
        id: "u2",
        name: "Editor",
        email: "e@example.com",
        role: "editor",
        isActive: true,
      })
    ).rejects.toThrowError(AppAuthError);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/unit/audit-service.test.ts`
Expected: FAIL with cannot find module `@/features/audit/services/audit-service`

- [ ] **Step 3: Implement `features/audit/services/audit-service.ts`**

Implement recursive redaction matching `/password|token|secret|hash/i` on object keys, `recordAuditEvent`, and `listAuditLogsForAdmin` with `assertPermission(actor, "audit:view")`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/unit/audit-service.test.ts`
Expected: PASS (3 passed)

- [ ] **Step 5: Commit**

```bash
git add features/audit/services/audit-service.ts tests/unit/audit-service.test.ts
git commit -m "feat(audit): add append-only audit service with recursive secret redaction"
```

---

### Task 4: Better Auth Server/Client Integration & Inactive-Account Blocking

**Files:**
- Modify: `package.json` & `pnpm-lock.yaml` (install `better-auth`)
- Modify: `lib/env/index.ts` & `.env.example`
- Create: `server/auth/password.ts`
- Create: `server/auth/index.ts`
- Create: `lib/auth-client.ts`
- Create: `app/api/auth/[...all]/route.ts`
- Modify: `server/authorization/index.ts` (wire `requireAuth`, `requirePermission`, `requireRole` to `getCurrentActor`)
- Test: `tests/unit/auth-security.test.ts`

**Interfaces:**
- Produces from `server/auth/password.ts`:
  - `hashUserPassword(password: string): Promise<string>`
  - `verifyUserPassword(params: { password: string; hash: string }): Promise<boolean>`
- Produces from `server/auth/index.ts`:
  - `auth` (Better Auth instance)
  - `getCurrentActor(customHeaders?: Headers): Promise<AuthenticatedActor | null>`
  - `evaluateSignInEligibility(userRecord: { isActive: boolean } | null | undefined): { allowed: boolean; reason?: "ACCOUNT_INACTIVE" }`

- [ ] **Step 1: Install `better-auth` and write the failing test in `tests/unit/auth-security.test.ts`**

Run `pnpm add better-auth` and create `tests/unit/auth-security.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { hashUserPassword, verifyUserPassword } from "@/server/auth/password";
import { evaluateSignInEligibility, auth } from "@/server/auth";

describe("Better Auth Configuration & Security Helpers", () => {
  it("hashes and verifies passwords compatibly", async () => {
    const hash = await hashUserPassword("StrongPass#2026");
    expect(hash).not.toBe("StrongPass#2026");
    expect(
      await verifyUserPassword({ password: "StrongPass#2026", hash })
    ).toBe(true);
    expect(await verifyUserPassword({ password: "WrongPassword", hash })).toBe(
      false
    );
  });

  it("blocks sign-in eligibility when account is inactive", () => {
    expect(evaluateSignInEligibility({ isActive: false })).toEqual({
      allowed: false,
      reason: "ACCOUNT_INACTIVE",
    });
    expect(evaluateSignInEligibility({ isActive: true })).toEqual({
      allowed: true,
    });
  });

  it("configures Better Auth with emailAndPassword enabled and public sign-up disabled", () => {
    expect(auth.options.emailAndPassword?.enabled).toBe(true);
    expect(auth.options.emailAndPassword?.disableSignUp).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/unit/auth-security.test.ts`
Expected: FAIL with cannot find module `@/server/auth/password`

- [ ] **Step 3: Implement `server/auth/password.ts`, `server/auth/index.ts`, `lib/auth-client.ts`, `app/api/auth/[...all]/route.ts`, and update `lib/env/index.ts` and `server/authorization/index.ts`**

Configure Better Auth with `drizzleAdapter(db, { provider: "pg", schema })`, `emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 8, password: { hash: hashUserPassword, verify: verifyUserPassword } }`, `user.additionalFields` (`role`, `isActive` with `input: false`), before-hook blocking inactive users on `/sign-in/email`, and `nextCookies()`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/unit/auth-security.test.ts`
Expected: PASS (3 passed)

- [ ] **Step 5: Commit**

```bash
git add package.json pnpm-lock.yaml lib/env/index.ts .env.example server/auth/ lib/auth-client.ts app/api/auth/ server/authorization/index.ts tests/unit/auth-security.test.ts
git commit -m "feat(auth): integrate Better Auth with Drizzle adapter and disable public sign-up"
```

---

### Task 5: Admin Bootstrap Script & User Management Service/Actions

**Files:**
- Create: `domain/designations/default-catalogue.ts`
- Create: `features/users/schemas/user-schemas.ts`
- Create: `features/users/services/user-service.ts`
- Create: `features/users/actions/user-actions.ts`
- Create: `scripts/bootstrap-admin.ts`
- Modify: `package.json` (add `"db:bootstrap-admin": "node --env-file-if-exists=.env.local --import tsx scripts/bootstrap-admin.ts"` or vitest/tsx runner)
- Test: `tests/unit/user-service.test.ts`

**Interfaces:**
- Produces from `domain/designations/default-catalogue.ts`:
  - `DEFAULT_DESIGNATIONS: ReadonlyArray<{ code: string; nameBn: string; category: "deputy_head" | "assistant_deputy_head" | "group_leader" | "assistant_group_leader"; badgeTypeLabel: "সবুজ" | "হলুদ" | "কমলা" | "লাল"; reportPriority: number; positionOrder: number | null }>`
- Produces from `features/users/services/user-service.ts`:
  - `class UserDomainError extends Error { readonly code: "EMAIL_ALREADY_EXISTS" | "USER_NOT_FOUND" | "LAST_ADMIN_REQUIRED" | "SELF_DEACTIVATION_FORBIDDEN" }`
  - `normalizeUserEmail(email: string): string`
  - `validateAdminSafetyInvariant(params: { targetUser: { id: string; role: Role; isActive: boolean }; actorId: string; nextRole?: Role; nextIsActive?: boolean; activeAdminCount: number }): void`
  - `listUsers(actor: AuthenticatedActor): Promise<UserSummaryDTO[]>`
  - `createUserByAdmin(actor: AuthenticatedActor, rawInput: unknown): Promise<UserSummaryDTO>`
  - `updateUserRoleByAdmin(actor: AuthenticatedActor, rawInput: unknown): Promise<UserSummaryDTO>`
  - `setUserActiveStatusByAdmin(actor: AuthenticatedActor, rawInput: unknown): Promise<UserSummaryDTO>`
  - `bootstrapInitialAdminAndDesignations(params: { email: string; password: string; name: string }): Promise<{ adminUserId: string; designationsCount: number }>`

- [ ] **Step 1: Write the failing test in `tests/unit/user-service.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { DEFAULT_DESIGNATIONS } from "@/domain/designations/default-catalogue";
import {
  UserDomainError,
  normalizeUserEmail,
  validateAdminSafetyInvariant,
  createUserByAdmin,
} from "@/features/users/services/user-service";
import { AppAuthError } from "@/server/authorization";

describe("Default Designations & User Administration Rules", () => {
  it("defines the 5 confirmed Bengali designations and derived badge labels", () => {
    expect(DEFAULT_DESIGNATIONS).toHaveLength(5);
    expect(DEFAULT_DESIGNATIONS.map((d) => d.nameBn)).toEqual([
      "উপ-প্রধান",
      "সহকারী উপ-প্রধান - ১",
      "সহকারী উপ-প্রধান - ২",
      "গ্রুপ লিডার",
      "সহকারী গ্রুপ লিডার",
    ]);
    expect(DEFAULT_DESIGNATIONS.map((d) => d.badgeTypeLabel)).toEqual([
      "সবুজ",
      "হলুদ",
      "হলুদ",
      "কমলা",
      "লাল",
    ]);
  });

  it("normalizes email to lowercase and trimmed", () => {
    expect(normalizeUserEmail("  Admin@Example.COM ")).toBe("admin@example.com");
  });

  it("prevents demoting or deactivating the last active admin or deactivating self", () => {
    expect(() =>
      validateAdminSafetyInvariant({
        targetUser: { id: "a1", role: "admin", isActive: true },
        actorId: "a2",
        nextRole: "editor",
        activeAdminCount: 1,
      })
    ).toThrowError(UserDomainError);

    expect(() =>
      validateAdminSafetyInvariant({
        targetUser: { id: "a1", role: "admin", isActive: true },
        actorId: "a1",
        nextIsActive: false,
        activeAdminCount: 2,
      })
    ).toThrowError(UserDomainError);
  });

  it("rejects non-admin callers on createUserByAdmin before touching DB", async () => {
    await expect(
      createUserByAdmin(
        {
          id: "u2",
          name: "Viewer",
          email: "v@example.com",
          role: "viewer",
          isActive: true,
        },
        {
          name: "New User",
          email: "new@example.com",
          password: "Password123!",
          role: "editor",
        }
      )
    ).rejects.toThrowError(AppAuthError);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/unit/user-service.test.ts`
Expected: FAIL with cannot find module `@/domain/designations/default-catalogue`

- [ ] **Step 3: Implement `domain/designations/default-catalogue.ts`, `features/users/schemas/user-schemas.ts`, `features/users/services/user-service.ts`, `features/users/actions/user-actions.ts`, and `scripts/bootstrap-admin.ts`**

Implement the designation catalogue, user schemas, user service with transactional writes + session revocation + audit logging, Server Actions, and CLI bootstrap script.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/unit/user-service.test.ts`
Expected: PASS (4 passed)

- [ ] **Step 5: Commit**

```bash
git add domain/designations/ features/users/ scripts/bootstrap-admin.ts package.json tests/unit/user-service.test.ts
git commit -m "feat(users): add admin bootstrap script, default designations, and user management service"
```

---

### Task 6: Route Protection (`proxy.ts`), Login UI, Protected Dashboard Shell, `/users` & `/audit-logs` Pages

**Files:**
- Create: `proxy.ts`
- Create: `app/(auth)/login/page.tsx`
- Create: `features/users/components/login-form.tsx`
- Modify: `components/layout/app-shell.tsx`
- Modify: `components/layout/app-sidebar.tsx`
- Modify: `components/layout/app-header.tsx`
- Create: `app/(dashboard)/layout.tsx`
- Create: `app/(dashboard)/dashboard/page.tsx`
- Create: `app/(dashboard)/users/page.tsx`
- Create: `features/users/components/user-management-client.tsx`
- Create: `app/(dashboard)/audit-logs/page.tsx`
- Modify: `app/page.tsx`
- Test: `tests/unit/proxy.test.ts`
- Test: `tests/e2e/auth-rbac.spec.ts`

**Interfaces:**
- Produces from `proxy.ts`:
  - `resolveProxyAction(pathname: string, hasSessionCookie: boolean): { action: "next" | "redirect"; destination?: string }`
  - `proxy(request: NextRequest): NextResponse`

- [ ] **Step 1: Write the failing unit test in `tests/unit/proxy.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { resolveProxyAction } from "@/proxy";

describe("Next.js 16 proxy route protection logic", () => {
  it("allows public API health and auth routes without session cookie", () => {
    expect(resolveProxyAction("/api/health", false)).toEqual({ action: "next" });
    expect(resolveProxyAction("/api/auth/session", false)).toEqual({
      action: "next",
    });
    expect(resolveProxyAction("/login", false)).toEqual({ action: "next" });
  });

  it("redirects unauthenticated protected routes to /login", () => {
    expect(resolveProxyAction("/dashboard", false)).toEqual({
      action: "redirect",
      destination: "/login",
    });
    expect(resolveProxyAction("/users", false)).toEqual({
      action: "redirect",
      destination: "/login",
    });
    expect(resolveProxyAction("/people", false)).toEqual({
      action: "redirect",
      destination: "/login",
    });
  });

  it("redirects authenticated users on /login to /dashboard", () => {
    expect(resolveProxyAction("/login", true)).toEqual({
      action: "redirect",
      destination: "/dashboard",
    });
    expect(resolveProxyAction("/dashboard", true)).toEqual({
      action: "next",
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/unit/proxy.test.ts`
Expected: FAIL with cannot find module `@/proxy`

- [ ] **Step 3: Implement `proxy.ts`, `/login`, role-aware `AppShell` (`AppSidebar` + `AppHeader`), `/dashboard`, `/users`, `/audit-logs`, and E2E tests**

Implement `proxy.ts`, the Bengali/English login form, role-aware sidebar/header with sign-out, protected `(dashboard)` routes, Admin user management UI, Admin audit log table, and update `progress-tracker.md`.

- [ ] **Step 4: Run unit tests, lint, typecheck, and production build**

Run: `pnpm test && pnpm lint && pnpm typecheck && pnpm build`
Expected: PASS on all unit tests, zero lint/typecheck errors, and successful production build.

- [ ] **Step 5: Commit**

```bash
git add proxy.ts app/ components/layout/ features/users/ tests/ progress-tracker.md
git commit -m "feat(ui): add proxy route protection, login flow, role-aware shell, user admin, and audit viewer"
```
