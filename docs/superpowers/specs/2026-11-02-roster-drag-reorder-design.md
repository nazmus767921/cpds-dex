# Group Roster Drag-and-Drop Reordering & Assistant Leader Assignment Design

- **Date:** 2026-11-02
- **Topic:** Persistent drag-and-drop row reordering in `<RosterTable>` with automatic Assistant Group Leader assignment
- **Status:** Proposed

---

## 1. Intent & The Why

In the group details view (`/groups/[id]`), administrators need to customize and persist the order of members within a group roster. Furthermore, organizational workflow specifies that the top row (position 1) is always designated as the **Assistant Group Leader** (সহকারী গ্রুপ লিডার). When members are added or reordered, position 1 should automatically receive this role, eliminating manual role promotion/demotion friction and keeping the database, UI, and exported reports in sync.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- Allow administrators with `groups:assign` permission to drag rows in `<RosterTable>` using a dedicated drag handle.
- Persist the custom ordering in PostgreSQL via `group_memberships.sort_order`.
- Automatically designate the member in row 1 (`sort_order = 0`) as `assistant_group_leader`.
- Demote any previous assistant leader to `regular_member` whenever another member is moved to row 1.
- Automatically assign `membershipRole = "assistant_group_leader"` to the first member added to an empty group.
- Keep Excel export generation (`buildGroupReportPayload`) and member roster queries ordered by `sort_order ASC`.
- Provide optimistic UI feedback during dragging with rollback and toast notification on failure.

### Non-Goals
- Changing the primary Group Leader via row dragging (the Group Leader is a distinct entity on the group record, not a roster table row).
- Multi-row batch dragging (single-row drag-and-drop is sufficient).

### Anti-Goals
- Allowing dragging while the table is filtered by search query (this would lead to ambiguous placement in the full roster; dragging will be disabled during active search with an explanatory message).
- Creating floating point / fractional precision rank drift.

---

## 3. Approaches Considered

### Approach 1: `@dnd-kit` Sortable + Integer Sequence Ordering (Selected)
- **Frontend:** Install `@dnd-kit/core`, `@dnd-kit/sortable`, and `@dnd-kit/utilities`. Provide accessible vertical grip handles (`GripVertical`) on each row.
- **Backend:** Add `sort_order: integer` to `group_memberships`. Reordering sends `{ groupId, orderedMemberIds: string[] }` to a server action executing a transaction that assigns `sort_order` from 0 to N-1, setting row 0 to `assistant_group_leader` and all others to `regular_member`.
- **Why chosen:** Standard in modern React/Next.js/shadcn ecosystems, clean keyboard and touch support, deterministic ordering without floating point precision decay, and rosters are small enough (~10-30 rows) that transactional batch updates are sub-10ms.

### Approach 2: HTML5 Native Drag & Drop + Fractional Indexing
- **Frontend:** Native HTML5 drag events without third-party libraries.
- **Backend:** Float/double precision rank. Midpoints calculated between adjacent items.
- **Why rejected:** Poor touch/mobile support, lacks smooth drag physics and layout shift transitions, and fractional indexing still requires updating roles when row 1 changes while adding risk of floating point collisions.

---

## 4. Detailed Specification

### 4.1 Database Changes
- In `server/db/schema/groups.ts`:
  ```ts
  sortOrder: integer("sort_order").notNull().default(0)
  ```
- Migration generated and applied to add `sort_order` to `group_memberships`.
- Initial backfill logic: existing memberships ordered by `membership_role = 'assistant_group_leader'` DESC, badge number, and name, populated with `sort_order = 0, 1, 2, ...`.

### 4.2 Backend Business Logic (`group-service.ts` & `group-actions.ts`)
1. **Adding Members (`addMembersToGroup`):**
   - Fetch the current max `sort_order` for the group.
   - If the group has 0 active members, the first person inserted receives `sort_order = 0` and `membershipRole = "assistant_group_leader"`.
   - Subsequent persons receive `maxSortOrder + 1`, `+ 2`, etc., with `membershipRole = "regular_member"`.
2. **Reordering Members (`reorderGroupMembersAction`):**
   - Input schema: `z.object({ groupId: z.string().uuid(), orderedMemberIds: z.array(z.string().uuid()) })`.
   - Transaction:
     - For each `memberId` at index `i`:
       - `sortOrder = i`
       - `membershipRole = (i === 0) ? "assistant_group_leader" : "regular_member"`
     - Log audit entry: `group.members_reordered`.
3. **Removing / Transferring Members:**
   - If the top member (`sort_order = 0`) is removed or transferred out of the group, automatically promote the new top member (lowest remaining `sort_order`) to `assistant_group_leader` and reindex remaining members 0..N-1.
4. **Fetching Roster Members:**
   - Update `getGroupById` to query `group_memberships` ordered by `groupMemberships.sortOrder ASC`.
   - Domain `sortRosterMembers` in `domain/groups/roster-engine.ts` respects `sortOrder` when available.

### 4.3 UI & Component Implementation (`roster-table.tsx`)
1. **DndContext & SortableContext:**
   - Wrap `<TableBody>` in `DndContext` with `PointerSensor` (with distance activation constraint, e.g., 5px, to prevent accidental clicks) and `KeyboardSensor`.
   - Wrap rows in `SortableContext` using vertical list sorting strategy.
2. **Row Drag Handle:**
   - Render a dedicated first column with `<Button variant="ghost" size="icon" className="cursor-grab active:cursor-grabbing"> <GripVertical className="h-4 w-4 text-muted-foreground" /> </Button>`.
   - When table search filter is non-empty, render the grip handle as disabled with tooltip: *"রস্টার সাজাতে সার্চ ফিল্টার মুছে ফেলুন"* (Clear search filter to reorder roster).
   - Only users with `canManage` permission see or use the drag handle.
3. **Role Display & Actions:**
   - The first row permanently displays the `সহকারী গ্রুপ লিডার` badge.
   - Remove redundant manual "সহকারী লিডার করুন" button from the row action dropdown since position 1 automatically determines it.
4. **Optimistic Updates:**
   - Immediately update local state on drag end so the table feels instantaneous.
   - Call `reorderGroupMembersAction`. If it fails, revert local state and show a Sonner error toast.
