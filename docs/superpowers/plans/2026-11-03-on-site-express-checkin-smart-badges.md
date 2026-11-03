# On-Site Express Check-In, Smart Badge Sequence Allocation & Missing Badge Guard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an on-site express check-in bar, full-field quick member registration dialog, smart badge sequence allocator with duplicate exclusion & skip detection, and missing badge audit indicators for `/groups/[id]`.

**Architecture:**
- Express Check-In: A dedicated inline bar on `/groups/[id]` that performs instant lookup by Ansar ID via server action (`expressAddMemberAction`). If found, adds directly to the group; if not found, opens `QuickCreateMemberDialog` with all 6 required administrative fields (`নাম`, `আইডি নং`, `কোড নং`, `মোবাইল`, `পিতা`, `মাতা`) and auto-enrolls into the group on save.
- Smart Badge Allocator: A dialog (`SmartBadgeAssignDialog`) triggered from the group toolbar. Supports both sequential generation (prefix, start, count, explicit skip list) and paste-list mode. Queries all existing active badges across the database and dynamically excludes already-assigned badges to guarantee zero duplicates. Previews member-to-badge mappings before batch updating via `bulkAssignGroupBadgesAction`.
- Missing Badge Guard: Real-time amber warning indicators on `/groups` and `/groups/[id]` showing unassigned badge counts with one-click filter, plus export confirmation dialogs preventing accidental printing with blank badges.

**Tech Stack:** Next.js 15 (App Router), React 19, Drizzle ORM, PostgreSQL, shadcn/ui (Base UI primitives), Tailwind CSS, Vitest.

**Spec:** User discussion and approved workflow requirements captured in conversation `e07d49a3-c82c-449e-94e2-d6d7f927d21d`.

## Global Constraints
- Typography: Enforce `line-height >= 1.5` globally on Bengali text; never apply `uppercase` or wide `tracking` transformations to Bengali glyphs; always use `tabular-nums` for badges, serials, and IDs.
- Base UI Primitives: `<DropdownMenuLabel>` must be wrapped in `<DropdownMenuGroup>`; `<Button>` rendering a `<Link>` via `render={<Link ... />}` must pass `nativeButton={false}`. Never wrap `<Button>` inside `<Link>`.
- Domain Invariants: Deputy heads (`deputy_head` and `assistant_deputy_head`) can never be assigned to a group. Row 1 of group roster is always the Assistant Group Leader (`assistant_group_leader`). Badge numbers are manually maintained strings with natural sort keys.

## Review Focus
1. Unregistered Ansar during express check-in: `QuickCreateMemberDialog` must accept all 6 fields (`fullName`, `ansarId`, `codeNo`, `phone`, `fatherName`, `motherName`) and immediately assign the new person to the active group in a single transaction.
2. Smart Badge Sequence conflict avoidance: If badge numbers in the requested range are already in use anywhere in active groups (or the person master table), the generator must skip them and take the next free numbers.
3. Explicit skip list: When the operator enters missing physical badge numbers (e.g. `13, 17`), the allocator skips those numbers in the generated sequence.
4. Late arrivals & manual inline edits: Direct inline editing of badge cells on the group roster table remains fully functional and updates natural sort keys without breaking existing assignments.
5. Export warning: If any group member has an empty badge number, clicking PDF or Excel export prompts the user with a confirmation warning before triggering the download.

---

### Task 1: Server Actions & Query Helpers for Express Check-In & Smart Badges

**Files:**
- Create: `features/groups/services/express-checkin-service.ts`
- Create: `features/groups/actions/express-checkin-actions.ts`
- Modify: `features/groups/actions/group-actions.ts`
- Test: `tests/features/groups/express-checkin.test.ts`

- [ ] **Step 1: Write unit tests for express check-in and smart badge generation**
  - Test `findPersonByAnsarId` (exact and case-insensitive/digit-normalized matching).
  - Test `generateSmartBadgeSequence`: given start `16/1`, count `10`, skip list `[13]`, and existing active badges `['16/2', '16/5']`, assert generated sequence is `['16/1', '16/3', '16/4', '16/6', '16/7', '16/8', '16/9', '16/10', '16/11', '16/12']`.
  - Test batch badge assignment updates `badgeNoOriginal` and `badgeSortKey` transactionally.

- [ ] **Step 2: Run tests to verify failure**
  - Run `pnpm vitest run tests/features/groups/express-checkin.test.ts`

- [ ] **Step 3: Implement domain logic & service**
  - Implement `generateSmartBadgeSequence(params: { prefix: string, startNumber: number, count: number, skipNumbers: number[], occupiedBadges: Set<string> }): string[]`.
  - Implement `expressAddMemberToGroup(groupId: string, ansarId: string, actor: AuthenticatedActor)`.
  - Implement `quickCreateAndAssignMember(groupId: string, input: QuickCreatePersonInput, actor: AuthenticatedActor)`.
  - Implement `bulkAssignBadges(groupId: string, assignments: Array<{ personId: string; badgeNo: string }>, actor: AuthenticatedActor)`.

- [ ] **Step 4: Implement Server Actions**
  - `expressAddMemberAction`: validates permission `groups:manage`, searches person by Ansar ID, adds to group, revalidates path. Returns status: `found_and_added`, `already_in_group`, `in_other_group`, or `not_found`.
  - `quickCreateAndAssignMemberAction`: validates all 6 fields, creates person in DB, adds to group in transaction, revalidates path.
  - `bulkAssignBadgesAction`: updates badges and recalculates natural sort keys for members, revalidates path.
  - `getActiveOccupiedBadgesAction`: returns list of all currently assigned badge numbers across the system for client-side sequence collision avoidance.

- [ ] **Step 5: Run tests and verify passing**
  - Run `pnpm vitest run tests/features/groups/express-checkin.test.ts`
  - Run `pnpm typecheck`

---

### Task 2: Express Check-In Bar & Quick-Create Dialog Components

**Files:**
- Create: `features/groups/components/express-checkin-bar.tsx`
- Create: `features/groups/components/quick-create-member-dialog.tsx`
- Modify: `features/groups/components/group-detail-workspace.tsx`
- Modify: `features/groups/components/group-header-card.tsx`
- Test: `tests/features/groups/express-checkin-ui.test.ts`

- [ ] **Step 1: Write component tests**
  - Test `ExpressCheckinBar` rendering, input focus preservation, and triggering `onNotFound`.
  - Test `QuickCreateMemberDialog` form fields: `fullName`, `ansarId`, `codeNo`, `phone`, `fatherName`, `motherName`.

- [ ] **Step 2: Implement `QuickCreateMemberDialog`**
  - Use shadcn/ui `Dialog`, `Form`, `Input`, `Button`.
  - Support pre-filling `ansarId` from what was typed in the Express bar.
  - Enforce required validation for Name and Ansar ID; handle phone formatting and mother/father names.
  - On submit, call `quickCreateAndAssignMemberAction`, show toast on success, and close modal.

- [ ] **Step 3: Implement `ExpressCheckinBar`**
  - Place prominent search-and-add input right above the group roster:
    - Input with placeholder: `"আনসার আইডি লিখুন বা স্ক্যান করে Enter চাপুন..."`
    - Submitting with `Enter` triggers server action without opening a modal.
    - If found: adds instantly, shows quiet toast, keeps input focused and empty.
    - If already in this group or another group: displays inline warning alert.
    - If not found: opens `QuickCreateMemberDialog` with the typed ID prefilled.

- [ ] **Step 4: Integrate into `GroupDetailWorkspace`**
  - Position `ExpressCheckinBar` between the group header and `<GroupReportPreviewTable>`.

- [ ] **Step 5: Run UI tests and verify passing**
  - Run `pnpm vitest run tests/features/groups/express-checkin-ui.test.ts`
  - Run `pnpm typecheck`

---

### Task 3: "Smart Sequence" & Badge Allocation Tool

**Files:**
- Create: `features/groups/components/smart-badge-assign-dialog.tsx`
- Modify: `features/groups/components/group-header-card.tsx`
- Modify: `features/reports/components/group-report-preview-table.tsx`
- Test: `tests/features/groups/smart-badge-dialog.test.ts`

- [ ] **Step 1: Write component tests for `SmartBadgeAssignDialog`**
  - Test sequence generator with skip list and collision exclusion against occupied badges.
  - Test mapping preview table before applying.

- [ ] **Step 2: Build `SmartBadgeAssignDialog`**
  - Triggered via **`ব্যাজ বরাদ্দ`** button in the roster toolbar.
  - Tabs:
    - **স্বয়ংক্রিয় ক্রম (Sequence):** Prefix (e.g. `১৬/`), Start number (e.g. `১`), Skip numbers input (e.g. `১৩, ১৫` comma-separated).
    - **তালিকা পেস্ট (Paste List):** Freeform textarea where operator can paste available badges.
  - Smart collision detection: Automatically fetches occupied badges from `getActiveOccupiedBadgesAction` and skips any badge currently assigned to another member.
  - Checkbox: `"যাদের ইতিমধ্যে ব্যাজ আছে তাদের পরিবর্তন না করে শুধুমাত্র নতুনদের বরাদ্দ করুন"` (Default: checked).
  - Live preview ledger showing:
    - Member Name | Current Badge | New Assigned Badge | Status (নতুন / অপরিবর্তিত / বাদ পড়েছে)
  - Primary button: `"বরাদ্দ নিশ্চিত করুন"` calls `bulkAssignBadgesAction`.

- [ ] **Step 3: Wire into Group Workspace**
  - Add `ব্যাজ বরাদ্দ` action button to `<GroupHeaderCard>` or `<GroupReportPreviewTable>` action bar.

- [ ] **Step 4: Run tests and verify**
  - Run `pnpm vitest run tests/features/groups/smart-badge-dialog.test.ts`
  - Run `pnpm typecheck`

---

### Task 4: Missing Badge Readiness Indicators & Export Guard

**Files:**
- Modify: `features/reports/components/group-report-preview-table.tsx`
- Modify: `features/groups/components/group-directory-table.tsx`
- Modify: `features/groups/components/group-download-menu.tsx`
- Modify: `features/reports/components/export-report-dialog.tsx`
- Create: `features/reports/components/missing-badge-export-confirm-dialog.tsx`
- Test: `tests/features/groups/missing-badge-guard.test.ts`

- [ ] **Step 1: Write tests for missing badge count and export guard**
  - Test detection of members with null/empty `badgeNoOriginal`.
  - Test export warning dialog appearing when missing badge count > 0.

- [ ] **Step 2: Add missing badge status indicators**
  - In `GroupDirectoryTable` (`/groups`): Add pill badge `⚠️ ৩ জনের ব্যাজ বাকি` when unassigned members exist in that group.
  - In `GroupReportPreviewTable` (`/groups/[id]`): Display amber notification banner when missing badges exist, with a toggle filter `"শুধুমাত্র ব্যাজহীন সদস্য দেখুন"` to jump directly to unassigned rows.

- [ ] **Step 3: Add export confirmation guard**
  - When clicking PDF or Excel export on `/groups/[id]` or `/reports`:
    - If any member in the scope has no badge number, intercept with `<MissingBadgeExportConfirmDialog>`.
    - Shows message: `"সতর্কতা: [N] জন সদস্যের ব্যাজ নম্বর এখনও দেওয়া হয়নি। খালি ব্যাজ রেখেই ডাউনলোড করতে চান?"`.
    - Clicking "ডাউনলোড নিশ্চিত করুন" proceeds with export.

- [ ] **Step 4: Run tests and verify passing**
  - Run `pnpm vitest run tests/features/groups/missing-badge-guard.test.ts`
  - Run `pnpm typecheck`

---

### Task 5: End-to-End Verification & Trail Graph Synchronization

- [ ] **Step 1: Run complete test suite**
  - Run `pnpm vitest run`
  - Verify all domain, API, and component tests pass.

- [ ] **Step 2: Run production build**
  - Run `pnpm build`
  - Ensure zero build or hydration warnings.

- [ ] **Step 3: Synchronize Trail repo context graph**
  - Run `trail build`
  - Update `progress-tracker.md` with implementation achievements.
