# Design Specification — Phase 4: Group Management and Roster Workflows

**Date:** 2026-11-01  
**Author:** AI Technical Lead / Full-Stack Engineer  
**Status:** Approved (Approach 1 selected by User)

---

## 1. Intent and Why

In the People Information Management and Organizational Reporting System, people records alone do not capture the operational reporting structure. For both the Combined Organizational Report and Individual Group Reports, personnel must be organized into distinct groups led by a designated Group Leader.

Phase 4 delivers end-to-end group management and roster administration, enabling administrators and editors to create groups, assign leaders, designate assistant group leaders, populate rosters, and maintain strict structural invariants (such as leader separation, natural badge ordering, and single-active-membership guarantees).

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- **Group Directory (`/groups`):** Administrative listing of all groups showing leader name, leader badge, phone, assistant leader status, roster count, and report readiness indicators.
- **Group Creation:** Allow creating a group with only a Group Leader initially, storing the draft/readiness state cleanly without blocking immediate organization.
- **Group Detail & Roster Workbench (`/groups/[id]`):** Dedicated URL with group metadata, export slug override settings, leader card, assistant leader slot, and roster management table.
- **Roster Invariants & Ordering:**
  - Exactly one Group Leader per group (stored on `groups.leader_person_id`, strictly excluded from the roster table).
  - Assistant Group Leader (`assistant_group_leader`) is explicitly assigned and positioned as Row #1 of the roster.
  - Remaining group members (`regular_member`) are naturally sorted by badge number (`computeBadgeSortKey`).
- **Personnel Search & Assignment:** Searchable dialog to assign personnel from active people who are not currently active leaders and not currently assigned to another active group.
- **Role Elevation & Transfer:** Actions to promote a regular roster member to Assistant Group Leader, swap/replace assistant leader, remove member, or transfer to another group.
- **Audit Logging & Safety:** Audit logging for all group and membership mutations, atomic database transactions for transfers and assignments, and server-side RBAC enforcement.

### Non-Goals
- Generating PDF or XLSX report files (deferred to Phases 6 and 7).
- Generating combined report hierarchy (deferred to Phase 5).
- Auto-generating badge numbers (strictly prohibited across the entire application).

### Anti-Goals
- Never allow a Group Leader to appear as a member in their own or any other group roster.
- Never allow arbitrary freeform text group names; groups are identified and labeled by their leader's identity and badge number.
- Never allow duplicate active group assignments for the same person simultaneously.

---

## 3. Constraints

- **Stack:** Next.js 16 App Router, TypeScript strict mode, PostgreSQL, Drizzle ORM, Better Auth, Tailwind CSS v4, shadcn/ui.
- **RBAC Enforcement:**
  - `groups:manage` (Admin & Editor): Create, update leader, assign/remove members, promote assistant leader, override export slug, archive.
  - `groups:view` (Viewer): Search and view groups and rosters, no mutations.
- **UI System:** Mandatory shadcn/ui first (`Table`, `Card`, `Badge`, `Dialog`, `Sheet`, `Input`, `Select`, `Button`, `Alert`). Design tokens and OKLCH color rules as codified in `ui-context.md`.
- **Natural Sorter:** Natural segment sorting matching Bengali and ASCII numerals via `domain/people/badge-sorter.ts` (`computeBadgeSortKey`).
- **Soft Deletes / Status:** Groups and memberships have `status` columns (`active` / `inactive` / `archived`) to preserve audit and historical snapshot integrity.

---

## 4. Approaches Considered

### Approach 1: Dedicated Group Workspace & Roster Workbench (Selected)
- Distinct `/groups` directory and `/groups/[id]` workbench.
- Complete screen real estate for large rosters (20–50+ members), dedicated deep-links, clear keyboard focus traps, and modal assignment dialogs.
- **Selected because:** Roster administration requires inspecting multiple columns (badge numbers, Ansar IDs, contact details) and executing discrete operations without UI crampedness.

### Approach 2: Single-Page Slide-Over (Sheet) Workspace
- Everything in `/groups` with a side drawer for roster editing.
- **Rejected because:** Insufficient width for wide roster tables and nested search dialogs; cannot deep link directly to a specific group's roster.

### Approach 3: Two-Pane Split Layout (Master-Detail)
- Master list on left, roster on right.
- **Rejected because:** Poor mobile and tablet ergonomics; requires custom responsive layout orchestration.

---

## 5. Architectural & Domain Design

### 5.1 Data Model Integration
Existing Drizzle schema in `server/db/schema/groups.ts`:
- `groups`: `id`, `leaderPersonId`, `exportSlugOverride`, `status`, `createdById`, `updatedById`, `createdAt`, `updatedAt`.
- `groupMemberships`: `id`, `groupId`, `personId`, `membershipRole` (`assistant_group_leader` | `regular_member`), `status` (`active` | `inactive`), `joinedAt`, `leftAt`, `createdById`, `updatedAt`.

### 5.2 Domain Logic (`domain/groups/roster-engine.ts`)
- Pure function `sortRosterMembers(members)`:
  - First: Member with `membershipRole === 'assistant_group_leader'`.
  - Second to N: Members with `membershipRole === 'regular_member'`, sorted ascending by `computeBadgeSortKey(badgeNo)`.
- Pure function `validateMembershipAssignment(candidate, activeLeaderIds, activeMemberPersonIds)`:
  - Rejects if candidate is an active group leader.
  - Rejects if candidate is already in an active group.
- Pure function `computeGroupExportSlug(leaderBadge, leaderName, override)`:
  - Default: `slugify(segment(leaderBadge) + '-' + leaderName)` e.g. `2-nazmus_sakib`.
  - Override: Use `override` if non-empty.

### 5.3 Service Layer (`features/groups/services/group-service.ts`)
- `listGroups(query)`: Fetches groups with leader joined, count of active members, and assistant leader details.
- `getGroupById(id)`: Fetches single group with leader and sorted roster.
- `createGroup(input, actor)`: Validates leader eligibility, creates group, logs audit event.
- `updateGroupLeader(groupId, newLeaderPersonId, actor)`: Swaps leader transactionally.
- `assignRosterMember(groupId, personId, role, actor)`: Validates invariants, creates `groupMemberships` row, logs audit.
- `setAssistantGroupLeader(groupId, personId, actor)`: If an assistant already exists, demotes previous assistant to regular member, elevates new person, inside a transaction.
- `removeRosterMember(groupId, membershipId, actor)`: Soft deactivates membership (`status = 'inactive'`, `leftAt = now()`), logs audit.
- `transferRosterMember(sourceGroupId, targetGroupId, personId, actor)`: Transactional move between groups.

### 5.4 Server Actions (`features/groups/actions/group-actions.ts`)
- `createGroupAction(formData | json)`
- `updateGroupLeaderAction(groupId, newLeaderPersonId)`
- `updateGroupExportSlugAction(groupId, slugOverride)`
- `addMemberToGroupAction(groupId, personId, role)`
- `setAssistantLeaderAction(groupId, personId)`
- `removeMemberFromGroupAction(groupId, membershipId)`
- `transferMemberAction(sourceGroupId, targetGroupId, personId)`
- `archiveGroupAction(groupId)`

### 5.5 UI Components (shadcn/ui First)
- `/groups` page:
  - Header with Bengali title, summary badges, and "নতুন গ্রুপ তৈরি" (Create New Group) button.
  - `GroupDirectoryTable`: TanStack Table showing Leader, Leader Badge, Assistant Leader, Member Count, Status, Actions.
  - `CreateGroupDialog`: Dialog with searchable leader picker (showing unassigned eligible personnel).
- `/groups/[id]` page:
  - Breadcrumbs: `ড্যাশবোর্ড > গ্রুপ ব্যবস্থাপনা > গ্রুপ বিস্তারিত`.
  - `GroupHeaderCard`: Leader card, contact details, export identifier badge, action dropdown (edit leader, change slug override, archive).
  - `AssistantLeaderSection`: Slot showing assigned assistant leader or warning banner ("সহকারী লিডার এখনও নির্ধারিত হয়নি") with assignment trigger.
  - `RosterTable`: Roster list with Row #1 assistant highlight, badge sorting, role badges, action menus (Set as Assistant, Remove, Transfer).
  - `AddMemberDialog`: Search dialog with live query filtering, candidate personnel table, and quick "যোগ করুন" action.
  - `TransferMemberDialog`: Dialog to select target destination group.

---

## 6. Review & Self-Audit

- **Leader Separation Checked:** Leader is explicitly stored in `groups.leaderPersonId` and prevented by validation from ever being placed into `groupMemberships`.
- **Roster Ordering Checked:** Guaranteed by pure `sortRosterMembers` using `computeBadgeSortKey`.
- **Single Active Membership Checked:** Pre-flight and transactional checks ensure a person cannot belong to multiple active groups.
- **Draft/Partial State Checked:** A group can be created with only a leader; lack of assistant leader is flagged as a clear warning badge without crashing queries.
- **Audit Logging Checked:** Every mutation records an event in `audit_logs` with before and after state snapshots.
- **RBAC Checked:** All mutations assert `groups:manage`; Viewer role is restricted to read-only views.

---

## 7. Next Step

Invoke `superpowers:writing-plans` to produce the granular implementation plan.
