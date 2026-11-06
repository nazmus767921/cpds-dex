# Auto Group Creation and Two-Way Synchronization for Group Leaders Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Automatically ensure that every person with the "Group Leader" (গ্রুপ লিডার) designation has an active group, synchronized bidirectionally across all entry channels (manual create, inline edit, full edit, Excel/CSV import), with natural badge ordering and roster protection.

**Architecture:** A unified domain service function `reconcileGroupLeaderGroups` handles both bulk reconciliation and single-leader group creation. Ingress points (`people-service`, `inline-update-action`, `import-service`, `group-service`) invoke this service within transactions. De-designation and archival are guarded: blocked if the leader's group has active members; auto-archives the group if empty. Manual group creation / leader replacement bidirectionally updates the personnel designation to `group_leader` and reverts previous leaders to regular (`null`).

**Tech Stack:** Next.js 16.4.3 App Router, Drizzle ORM, PostgreSQL (PGlite), Vitest, TypeScript.

**Spec:** Agreed in `/grill-me` session — see transcript & self-review notes.

## Global Constraints
- Strictly follow `architecture.md`, `code-standards.md`, and `ui-context.md`.
- Natural badge sorting (`badgeSortKey`) must be used for sequencing groups.
- Every mutation must be transactional, permission-checked (`groups:create`, `groups:update`, `people:update`), and audit-logged.
- Error messages must be in clear Bengali domain terminology.
- After code modifications, run `trail build` to keep `.trail/cache/` fresh.

## Review Focus
1. **Roster Member Protection**: Attempting to remove the "Group Leader" designation or archive a leader whose group has members must fail with an explanatory error.
2. **Duplicate Group Prevention**: A person cannot lead more than one active group; reconciliation must be idempotent.
3. **Roster Conflict on Promotion**: A person who is currently a member in an active group roster cannot be designated as Group Leader without first removing them from that roster.
4. **Natural Badge Ordering**: Auto-synced groups must be assigned `sortOrder` following the leader's `badgeSortKey` sequence without scrambling existing manually reordered groups.
5. **Two-Way Sync Integrity**: Manually creating a group in `/groups` or replacing a group leader sets the new leader's designation to `group_leader` and clears the outgoing leader's designation.

---

### Task 1: Core Group Leader Reconciliation Service

**Files:**
- Modify: `features/groups/services/group-service.ts`
- Test: `tests/integration/group-leader-auto-sync.test.ts`

- [x] **Step 1: Write integration tests for group reconciliation**
  Create `tests/integration/group-leader-auto-sync.test.ts` testing:
  - `reconcileGroupLeaderGroups`: creates missing groups for active personnel with designation category `group_leader`.
  - Assigns `sortOrder` sequenced by `badgeSortKey` for newly synced groups.
  - Idempotency: running it twice does not duplicate groups.
- [x] **Step 2: Run test to verify failure**
  Run `pnpm test tests/integration/group-leader-auto-sync.test.ts`
- [x] **Step 3: Implement `reconcileGroupLeaderGroups` in `features/groups/services/group-service.ts`**
  - Find all active people with `designations.category === 'group_leader'`.
  - Find all active groups to get currently assigned leaders.
  - For unassigned leaders, sort by `badgeSortKey` (using `naturalCompare` / ascending badge order).
  - Insert new groups with `nextSortOrder = (currentMaxSortOrder + 1 + index)`.
  - Record audit events for newly created groups.
  - Call `reconcileGroupLeaderGroups` in `listGroups()` if any discrepancy is detected so `/groups` is always self-healing.
- [x] **Step 4: Run test to verify pass**
  Run `pnpm test tests/integration/group-leader-auto-sync.test.ts`

---

### Task 2: Two-Way Synchronization in Groups Workspace

**Files:**
- Modify: `features/groups/services/group-service.ts`
- Modify: `tests/integration/group-service.test.ts`

- [x] **Step 1: Write integration test for two-way sync on `createGroup` and `updateGroupLeader`**
  Test in `tests/integration/group-service.test.ts`:
  - When `createGroup` is called for a person without `group_leader` designation, their `designationId` becomes the `group_leader` designation.
  - When `updateGroupLeader` replaces Leader A with Leader B:
    - Leader B's designation becomes `group_leader`.
    - Leader A's designation is reverted to `null`.
- [x] **Step 2: Run test to verify failure**
  Run `pnpm test tests/integration/group-service.test.ts`
- [x] **Step 3: Update `createGroup` and `updateGroupLeader` in `group-service.ts`**
  - Fetch the ID of the `group_leader` designation from `designations` table (`category = 'group_leader'`).
  - In `createGroup`: update leader's `designationId` if it is not already `group_leader`.
  - In `updateGroupLeader`: update `newLeader`'s `designationId` to `group_leader`, and set previous leader's `designationId` to `null`.
- [x] **Step 4: Run test to verify pass**
  Run `pnpm test tests/integration/group-service.test.ts`

---

### Task 3: Personnel Designation Ingress & De-designation Safeguards

**Files:**
- Modify: `features/people/actions/inline-update-action.ts`
- Modify: `features/people/services/people-service.ts`
- Modify: `features/people/actions/people-actions.ts`
- Test: `tests/integration/people-designation-group-lifecycle.test.ts`

- [x] **Step 1: Write integration tests for designation changes and archival**
  Create `tests/integration/people-designation-group-lifecycle.test.ts`:
  - Changing designation TO `group_leader`:
    - Auto-creates group if person is not in any roster.
    - Fails if person is an active roster member in another group.
  - Changing designation FROM `group_leader`:
    - Fails if their group has active members.
    - Auto-archives empty group if roster count is 0.
  - Archiving a person with `group_leader`:
    - Fails if their group has active members.
    - Auto-archives empty group if roster count is 0.
- [x] **Step 2: Run test to verify failure**
  Run `pnpm test tests/integration/people-designation-group-lifecycle.test.ts`
- [x] **Step 3: Implement guards and auto-group creation in `inline-update-action.ts` and `people-service.ts`**
  - In `inline-update-action.ts`:
    - When `field === "designationId"`:
      - If new designation is `group_leader`:
        - Check if candidate is an active member in any active group. If yes, throw error.
        - Create group for person if not already existing.
      - If beforeState had `group_leader` and new designation is NOT `group_leader`:
        - Check if group has members. If yes, throw error.
        - If group is empty, archive the group.
  - In `people-service.ts` (`createPerson`, `updatePerson`, `archivePerson`):
    - Apply identical guards and lifecycle hooks.
- [x] **Step 4: Run test to verify pass**
  Run `pnpm test tests/integration/people-designation-group-lifecycle.test.ts`

---

### Task 4: Bulk Excel/CSV Import Integration

**Files:**
- Modify: `features/imports/services/import-service.ts`
- Test: `tests/integration/import-group-auto-sync.test.ts`

- [x] **Step 1: Write integration test for import commit with group leaders**
  Test in `tests/integration/import-group-auto-sync.test.ts`:
  - When a batch with group leaders is committed, groups are automatically created for all newly imported group leaders.
  - Groups are created with natural badge ordering.
- [x] **Step 2: Run test to verify failure**
  Run `pnpm test tests/integration/import-group-auto-sync.test.ts`
- [x] **Step 3: Update `commitImportBatch` in `import-service.ts`**
  - After committing inserted rows in transaction, call `reconcileGroupLeaderGroups(tx, actor)`.
- [x] **Step 4: Run test to verify pass**
  Run `pnpm test tests/integration/import-group-auto-sync.test.ts`

---

### Task 5: Full Verification & Refresh Trail Index

- [x] **Step 1: Run full test suite**
  Run `pnpm test` to ensure all existing tests and new tests pass without regressions.
- [x] **Step 2: Run `trail build`**
  Rebuild the repository index to keep `.trail/cache/` fresh.
- [x] **Step 3: Update `progress-tracker.md`**
  Record the implementation of auto-group creation and two-way sync in `progress-tracker.md`.
