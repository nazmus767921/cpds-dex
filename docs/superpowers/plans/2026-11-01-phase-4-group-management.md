# Phase 4: Group Management and Roster Workflows Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete Group Management and Roster Administration system, allowing Admins and Editors to organize personnel into groups, enforce leader separation and roster ordering (Assistant Group Leader #1, remaining members naturally sorted by badge), and manage rosters safely.

**Architecture:** A domain-driven modular monolith with pure roster ordering/validation logic in `domain/groups/roster-engine.ts`, transactional database operations and audit logging in `features/groups/services/group-service.ts`, server-enforced RBAC in `features/groups/actions/group-actions.ts`, and accessible shadcn/ui interfaces for `/groups` and `/groups/[id]`.

**Tech Stack:** Next.js 16 App Router, TypeScript strict mode, PostgreSQL, Drizzle ORM, Better Auth, Tailwind CSS v4, shadcn/ui, TanStack Table, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-01-phase-4-group-management-design.md`

## Global Constraints
- Target Framework: Next.js 16.x App Router, React 19, TypeScript strict mode.
- Database: PostgreSQL with Drizzle ORM (`groups` and `group_memberships` tables).
- Identifiers: Preserve all original strings (badge numbers, phone, IDs). Never auto-generate badge numbers.
- RBAC: Server-side assertion (`groups:manage` for mutations, `groups:view` for read-only access).
- UI: Mandatory shadcn/ui first (`Table`, `Card`, `Badge`, `Dialog`, `Sheet`, `Input`, `Select`, `Button`, `Alert`). Design tokens and WCAG 2.2 AA from `ui-context.md`.
- Roster Ordering: Exactly one group leader stored on group record; Assistant Group Leader row 1; remaining members sorted by `computeBadgeSortKey`.

## Review Focus
1. An active group leader is mistakenly added to their own group's or another group's roster. Expected: Rejection with a clear Bengali error message.
2. A person already active in Group A is added to Group B. Expected: Rejection with an error noting their existing active membership.
3. Roster members with Bengali numerals and slash notation (e.g., `১৬/২`, `১৬/১০`, `১`, `২`) are sorted out of natural order. Expected: Natural sort (`১৬/২` before `১৬/১০`).
4. Assistant group leader role assignment when one already exists in the group. Expected: Transactional swap demoting previous assistant to regular member and promoting new candidate.
5. Export slug calculation for leader badge `16/2` and name `Nazmus Sakib`. Expected: Default slug `2-nazmus_sakib`, with manual override supported.

---

### Task 1: Pure Domain Roster Engine & Tests

**Files:**
- Create: `domain/groups/roster-engine.ts`
- Create: `tests/domain/groups/roster-engine.test.ts`

**Interfaces:**
- Consumes: `computeBadgeSortKey` from `domain/people/badge-sorter.ts`
- Produces:
  - `sortRosterMembers<T extends { membershipRole: string; badgeNo: string | null }>(members: T[]): T[]`
  - `computeGroupExportSlug(leaderBadge: string | null, leaderName: string, override?: string | null): string`
  - `validateMembershipEligibility(personId: string, currentLeaderId: string, allActiveLeaderIds: Set<string>, personActiveGroupMap: Map<string, string>): { eligible: boolean; reason?: string }`

- [ ] **Step 1: Write the failing tests**
Write unit tests covering:
  - `sortRosterMembers`: assistant group leader always at index 0, remaining members sorted ascending by natural badge number key.
  - `computeGroupExportSlug`: confirms `16/2` + `Nazmus Sakib` -> `2-nazmus_sakib`, non-slash badges, Bengali numerals, and override precedence.
  - `validateMembershipEligibility`: rejects leader of current group, rejects leader of another group, rejects person already assigned to an active group, allows unassigned person.

- [ ] **Step 2: Run tests to verify they fail**
Run: `pnpm exec vitest run tests/domain/groups/roster-engine.test.ts`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement `domain/groups/roster-engine.ts`**
Implement the pure functions using `computeBadgeSortKey` and slugification rules.

- [ ] **Step 4: Run tests to verify they pass**
Run: `pnpm exec vitest run tests/domain/groups/roster-engine.test.ts`
Expected: PASS.

---

### Task 2: Groups & Memberships Service Layer

**Files:**
- Create: `features/groups/services/group-service.ts`
- Create: `tests/features/groups/group-service.test.ts`

**Interfaces:**
- Consumes: `db` from `server/db`, `groups`, `groupMemberships`, `people` schemas, `recordAuditEvent` from `features/audit/services/audit-service.ts`, `roster-engine.ts`
- Produces:
  - `listGroups(filters?: { status?: string }): Promise<GroupListItem[]>`
  - `getGroupById(id: string): Promise<GroupDetailWithRoster | null>`
  - `createGroup(input: { leaderPersonId: string; exportSlugOverride?: string }, actor: AuthActor): Promise<Group>`
  - `updateGroupLeader(groupId: string, newLeaderPersonId: string, actor: AuthActor): Promise<Group>`
  - `updateGroupExportSlug(groupId: string, slugOverride: string | null, actor: AuthActor): Promise<Group>`
  - `addMemberToGroup(groupId: string, personId: string, role: GroupMembershipRole, actor: AuthActor): Promise<GroupMembership>`
  - `setAssistantGroupLeader(groupId: string, personId: string, actor: AuthActor): Promise<void>`
  - `removeMemberFromGroup(groupId: string, membershipId: string, actor: AuthActor): Promise<void>`
  - `transferMember(sourceGroupId: string, targetGroupId: string, personId: string, actor: AuthActor): Promise<void>`
  - `archiveGroup(groupId: string, actor: AuthActor): Promise<void>`
  - `listEligibleLeaders(): Promise<PersonOption[]>`
  - `listEligibleMembers(groupId: string, search?: string): Promise<PersonOption[]>`

- [ ] **Step 1: Write integration/unit tests for `group-service`**
Test group creation with only leader, validation against assigning leaders to rosters, duplicate group membership prevention, assistant leader promotion/swap, member removal, and audit event emission.

- [ ] **Step 2: Run test to verify it fails**
Run: `pnpm exec vitest run tests/features/groups/group-service.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `features/groups/services/group-service.ts`**
Implement all query and mutation workflows with Drizzle transactions, pre-flight validations, and structured audit logs.

- [ ] **Step 4: Run test to verify it passes**
Run: `pnpm exec vitest run tests/features/groups/group-service.test.ts`
Expected: PASS.

---

### Task 3: Server Actions & RBAC Guards

**Files:**
- Create: `features/groups/schemas/group-schemas.ts`
- Create: `features/groups/actions/group-actions.ts`
- Create: `tests/features/groups/group-actions.test.ts`

**Interfaces:**
- Consumes: `requirePermission`, `getCurrentActor`, `group-service.ts`
- Produces: Server actions for create, update leader, update slug, add member, set assistant, remove member, transfer member, archive group.

- [ ] **Step 1: Write tests for `group-actions`**
Verify that mutations require `groups:manage` permission (viewer rejected with 403 Forbidden, admin/editor allowed), invalid inputs fail Zod validation, and cache paths are revalidated.

- [ ] **Step 2: Run test to verify it fails**
Run: `pnpm exec vitest run tests/features/groups/group-actions.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `features/groups/schemas/group-schemas.ts` and `features/groups/actions/group-actions.ts`**
Implement Zod validation schemas and server actions with `requirePermission(actor, "groups:manage")`.

- [ ] **Step 4: Run test to verify it passes**
Run: `pnpm exec vitest run tests/features/groups/group-actions.test.ts`
Expected: PASS.

---

### Task 4: Accessible shadcn/ui Group Directory Page

**Files:**
- Create: `features/groups/components/group-directory-table.tsx`
- Create: `features/groups/components/create-group-dialog.tsx`
- Create: `app/(dashboard)/groups/page.tsx`
- Modify: `components/layout/app-sidebar.tsx` (ensure `/groups` is active in navigation)

**Interfaces:**
- Consumes: `listGroups`, `listEligibleLeaders`, `createGroupAction`
- Produces: `/groups` UI route

- [ ] **Step 1: Implement `CreateGroupDialog` using shadcn `Dialog`, `Select`, `Input`, `Button`, `Alert`**
Searchable leader picker displaying candidate name, badge number, and Ansar ID; submit button calling `createGroupAction`.

- [ ] **Step 2: Implement `GroupDirectoryTable` using shadcn `Table`, `Badge`, `Button`**
Columns: ক্রমিক, গ্রুপ লিডার (Name & Ansar ID), ব্যাজ নং, মোবাইল, সহকারী লিডার (name badge or warning alert), সদস্য সংখ্যা, এক্সপোর্ট স্লাগ, অ্যাকশন (বিস্তারিত লিঙ্ক).

- [ ] **Step 3: Implement `app/(dashboard)/groups/page.tsx`**
Server component fetching group list and eligible leaders, rendering summary metric cards and table.

- [ ] **Step 4: Verify navigation link and render in browser / tests**
Verify route compiles and renders without errors.

---

### Task 5: Dedicated Group Detail & Roster Workbench

**Files:**
- Create: `features/groups/components/group-header-card.tsx`
- Create: `features/groups/components/roster-table.tsx`
- Create: `features/groups/components/add-member-dialog.tsx`
- Create: `features/groups/components/transfer-member-dialog.tsx`
- Create: `features/groups/components/edit-slug-dialog.tsx`
- Create: `features/groups/components/edit-leader-dialog.tsx`
- Create: `app/(dashboard)/groups/[id]/page.tsx`

**Interfaces:**
- Consumes: `getGroupById`, `listEligibleMembers`, `listGroups`, Server Actions from `features/groups/actions/group-actions.ts`
- Produces: `/groups/[id]` full roster workbench

- [ ] **Step 1: Implement `GroupHeaderCard`**
Displays leader profile, computed/overridden export slug badge, status, and edit leader/slug triggers.

- [ ] **Step 2: Implement `RosterTable`**
Renders roster sorted by `sortRosterMembers`. Row 1 (Assistant Group Leader) has a distinctive primary badge; remaining rows show natural sort order. Includes row actions: "সহকারী লিডার করুন", "গ্রুপ থেকে অপসারণ", "অন্য গ্রুপে স্থানান্তর".

- [ ] **Step 3: Implement `AddMemberDialog` and `TransferMemberDialog`**
Searchable modal to pick from unassigned active personnel; destination group picker for transfers.

- [ ] **Step 4: Implement `app/(dashboard)/groups/[id]/page.tsx`**
Server component fetching group details, roster, and eligible personnel, passing data to interactive workbench components.

---

### Task 6: Quality Verification, Release Gates & Progress Update

**Files:**
- Modify: `progress-tracker.md`

- [ ] **Step 1: Run all unit and integration tests**
Run: `pnpm exec vitest run`
Expected: All suites pass (both previous and new tests).

- [ ] **Step 2: Run strict TypeScript typecheck**
Run: `pnpm exec tsc --noEmit`
Expected: 0 errors.

- [ ] **Step 3: Run ESLint**
Run: `pnpm lint`
Expected: 0 errors.

- [ ] **Step 4: Run Next.js production build**
Run: `pnpm build`
Expected: Successful build.

- [ ] **Step 5: Update `progress-tracker.md`**
Record Phase 4 completion with detailed architectural summary and verification results.
