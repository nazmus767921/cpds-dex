# Group Roster Drag-and-Drop Reordering & Assistant Leader Assignment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Allow users to persist custom roster ordering via drag-and-drop handles in `<RosterTable>`, while automatically assigning row 1 as the Assistant Group Leader.

**Architecture:** Add a `sort_order` integer column to `group_memberships` table in PostgreSQL. Implement `reorderGroupMembers` service and server action running in a transaction that re-indexes positions (0..N-1) and assigns `assistant_group_leader` to position 0 and `regular_member` to all other positions. In `<RosterTable>`, integrate `@dnd-kit/sortable` with an accessible `GripVertical` handle, optimistic updates, and automatic disabling when search is active.

**Tech Stack:** Next.js 16 (App Router), React 19, Drizzle ORM, PostgreSQL, `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`, shadcn/ui, Tailwind CSS v4, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-02-roster-drag-reorder-design.md`

## Global Constraints

- shadcn/ui First: all UI components must compose existing shadcn primitives; Base UI rules apply (`<DropdownMenuLabel>` inside `<DropdownMenuGroup>`, `nativeButton={false}` on buttons rendering Links).
- Typography & Bengali Invariants: line-height >= 1.5, no uppercase or wide tracking on Bengali, tabular-nums for digits.
- Permission Invariant: Drag reordering and member modifications require `groups:assign` permission.
- React 19 / Next.js 16 conventions: all database modifications must use server actions with revalidation (`revalidatePath`).

## Review Focus

1. **Empty group gets first member:** First member added must automatically become `assistant_group_leader` with `sort_order = 0`.
2. **Reordering swaps row 1:** Moving another member into row 1 must promote that member to `assistant_group_leader` and demote the former assistant to `regular_member` in a single transaction.
3. **Removing or transferring row 1:** If the assistant leader (row 1) is removed or transferred, the new top member (lowest `sort_order`) must automatically become `assistant_group_leader`.
4. **Search filter edge case:** When user is filtering roster via the search bar, drag handles must be disabled with a helpful tooltip to prevent invalid reordering of a partial list.
5. **Report & Export consistency:** `buildGroupReportPayload` and group detail page queries must preserve the persisted `sort_order`.

---

### Task 1: Database Schema & Migration for `sort_order`

**Files:**
- Modify: `server/db/schema/groups.ts:36-69`
- Modify: `tests/unit/schema.test.ts`

**Interfaces:**
- Produces: `sortOrder: integer("sort_order").notNull().default(0)` column on `groupMemberships`.

- [ ] **Step 1: Write unit test asserting `sortOrder` exists on `groupMemberships`**

In `tests/unit/schema.test.ts`:
```ts
it("groupMemberships table has sortOrder column with default 0", () => {
  expect(groupMemberships.sortOrder).toBeDefined();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/unit/schema.test.ts`
Expected: FAIL with `groupMemberships.sortOrder` undefined.

- [ ] **Step 3: Add `sortOrder` to `groupMemberships` schema in `server/db/schema/groups.ts`**

Add `sortOrder: integer("sort_order").notNull().default(0)` to `groupMemberships`.

- [ ] **Step 4: Generate database migration**

Run: `pnpm db:generate`
Expected: New migration file generated in `server/db/migrations/` adding `sort_order`.

- [ ] **Step 5: Run test to verify it passes**

Run: `pnpm test tests/unit/schema.test.ts`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add server/db/schema/groups.ts server/db/migrations/ tests/unit/schema.test.ts
git commit -m "feat(db): add sort_order column to group_memberships"
```

---

### Task 2: Service Logic for Roster Ordering & Auto-Role Assignment

**Files:**
- Modify: `features/groups/services/group-service.ts`
- Modify: `domain/groups/roster-engine.ts`
- Test: `tests/unit/roster-reorder.test.ts`

**Interfaces:**
- Consumes: `groupMemberships.sortOrder` from Task 1.
- Produces:
  - `reorderGroupMembers(groupId: string, orderedMemberIds: string[], actor: AuthenticatedActor): Promise<void>`
  - Updated `addMemberToGroup` setting first member to `assistant_group_leader` with `sortOrder = 0`.
  - Updated `removeMemberFromGroup` and `transferMember` promoting the next member if row 0 is removed.
  - Updated `getGroupById` sorting members by `groupMemberships.sortOrder ASC`.

- [ ] **Step 1: Write unit tests for reorder and auto-role logic**

Create `tests/unit/roster-reorder.test.ts`:
- Test that reordering assigns consecutive `sortOrder` (0, 1, 2, ...).
- Test that member at index 0 becomes `assistant_group_leader`.
- Test that previous assistant leader at index > 0 becomes `regular_member`.
- Test that adding to an empty group gives `assistant_group_leader` and `sortOrder = 0`.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/unit/roster-reorder.test.ts`
Expected: FAIL (`reorderGroupMembers` not implemented).

- [ ] **Step 3: Implement `reorderGroupMembers` and update `addMemberToGroup`, `removeMemberFromGroup`, `transferMember` in `group-service.ts`**

1. `addMembersToGroup`: Determine existing member count. If count === 0, first person added gets role `"assistant_group_leader"` and `sortOrder = 0`. Subsequent members get `"regular_member"` with incremented `sortOrder`.
2. `reorderGroupMembers`:
   - Assert `groups:assign` permission.
   - Run in transaction: update each membership by `id`: set `sortOrder = i`, and `membershipRole = (i === 0 ? "assistant_group_leader" : "regular_member")`.
   - Log audit log: `group.members_reordered`.
3. `removeMemberFromGroup` & `transferMember`:
   - If removed/transferred member had `sortOrder === 0` or was assistant leader, find the active member with the next lowest `sortOrder` in that group, set their `membershipRole = "assistant_group_leader"`, and re-normalize `sortOrder` 0..N-1.
4. `getGroupById`: Update SQL / query ordering to `asc(groupMemberships.sortOrder)`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm test tests/unit/roster-reorder.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add features/groups/services/group-service.ts domain/groups/roster-engine.ts tests/unit/roster-reorder.test.ts
git commit -m "feat(groups): implement roster reordering and automatic assistant leader assignment"
```

---

### Task 3: Server Action & Validation Schema

**Files:**
- Modify: `features/groups/schemas/group-schemas.ts`
- Modify: `features/groups/actions/group-actions.ts`
- Test: `tests/unit/reorder-group-action.test.ts`

**Interfaces:**
- Consumes: `reorderGroupMembers` from Task 2.
- Produces:
  - `reorderGroupMembersSchema: z.ZodObject<{ groupId: z.ZodString, orderedMemberIds: z.ZodArray<z.ZodString> }>`
  - `reorderGroupMembersAction(input: ReorderGroupMembersInput): Promise<ActionResult<{ success: boolean }>>`

- [ ] **Step 1: Write test for `reorderGroupMembersAction`**

In `tests/unit/reorder-group-action.test.ts`:
- Test schema validation (reject empty IDs, require valid UUIDs).
- Test permission check rejection for unauthenticated/unauthorized actors.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/unit/reorder-group-action.test.ts`
Expected: FAIL (`reorderGroupMembersAction` undefined).

- [ ] **Step 3: Define schema in `group-schemas.ts` and action in `group-actions.ts`**

In `features/groups/schemas/group-schemas.ts`:
```ts
export const reorderGroupMembersSchema = z.object({
  groupId: z.string().uuid("অবৈধ গ্রুপ আইডি"),
  orderedMemberIds: z.array(z.string().uuid()).min(1, "অন্তত একটি সদস্য আবশ্যক"),
});
export type ReorderGroupMembersInput = z.infer<typeof reorderGroupMembersSchema>;
```

In `features/groups/actions/group-actions.ts`:
- Add `reorderGroupMembersAction`. Verify actor and permission `groups:assign`. Parse input.
- Call `reorderGroupMembers(parsed.data.groupId, parsed.data.orderedMemberIds, actor)`.
- Revalidate paths: `/groups`, `/groups/${parsed.data.groupId}`, `/reports`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/unit/reorder-group-action.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add features/groups/schemas/group-schemas.ts features/groups/actions/group-actions.ts tests/unit/reorder-group-action.test.ts
git commit -m "feat(groups): add reorderGroupMembersAction with validation and revalidation"
```

---

### Task 4: UI Drag-and-Drop Implementation in `<RosterTable>`

**Files:**
- Modify: `package.json` (install `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`)
- Modify: `features/groups/components/roster-table.tsx`

**Interfaces:**
- Consumes: `reorderGroupMembersAction` from Task 3.
- Produces: Drag-and-drop sortable rows with `GripVertical` handle in `<RosterTable>`.

- [ ] **Step 1: Install `@dnd-kit` packages**

Run: `pnpm add @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities`

- [ ] **Step 2: Implement SortableRow component and DndContext in `roster-table.tsx`**

1. Create a `SortableRow` subcomponent using `useSortable({ id: member.id, disabled: !canManage || isSearching })`.
2. Render a dedicated drag handle column (`GripVertical`) with cursor styling (`cursor-grab active:cursor-grabbing`).
3. If search filter is active (`search.trim().length > 0`), disable drag and show tooltip: *"রস্টার সাজাতে সার্চ ফিল্টার মুছে ফেলুন"*.
4. Wrap table rows inside `<DndContext>` and `<SortableContext items={localMembers.map(m => m.id)} strategy={verticalListSortingStrategy}>`.
5. On `onDragEnd`:
   - If active and over IDs differ, reorder `localMembers` optimistically using `arrayMove`.
   - Update first member's role to `assistant_group_leader` and others to `regular_member` in optimistic state.
   - Fire `reorderGroupMembersAction({ groupId, orderedMemberIds: newOrder.map(m => m.id) })`.
   - If the action fails, rollback to previous order and trigger `toast.error()`.
6. Display `সহকারী গ্রুপ লিডার` badge on row 1 (index 0).
7. Remove the manual "সহকারী লিডার করুন" button from row action dropdown menu.

- [ ] **Step 3: Run linter and typecheck**

Run: `pnpm typecheck && pnpm lint`
Expected: PASS with 0 errors.

- [ ] **Step 4: Commit**

```bash
git add package.json pnpm-lock.yaml features/groups/components/roster-table.tsx
git commit -m "feat(ui): add drag-and-drop reordering with dnd-kit to RosterTable"
```

---

### Task 5: Full Integration Verification & Report Engine Consistency

**Files:**
- Modify: `domain/reports/group-engine.ts` (if needed for sort order consistency)
- Test: `tests/integration/roster-integration.test.ts`

**Interfaces:**
- Consumes: All previous tasks.
- Produces: Verified end-to-end roster reordering, export alignment, and regression-free test suite.

- [ ] **Step 1: Write full integration test for group detail & report payload alignment**

Verify that:
- Adding 3 members in sequence results in member 1 as assistant leader.
- Reordering member 3 to top results in member 3 becoming assistant leader.
- `buildGroupReportPayload` outputs rows matching the new custom order.

- [ ] **Step 2: Run all tests in the repository**

Run: `pnpm test`
Expected: All tests PASS.

- [ ] **Step 3: Run production build check**

Run: `pnpm build`
Expected: Build succeeds with 0 errors.

- [ ] **Step 4: Run Trail graph refresh**

Run: `trail build`
Expected: Trail cache updated.

- [ ] **Step 5: Commit**

```bash
git add tests/ docs/
git commit -m "test(groups): verify roster reorder and assistant leader assignment end-to-end"
```
