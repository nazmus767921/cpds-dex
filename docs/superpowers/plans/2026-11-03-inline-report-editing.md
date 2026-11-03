# Inline Report Editing and Code No Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enable Excel-like click-to-edit inline cell editing in the group report preview table that persists changes directly to the master `people` record in PostgreSQL with full audit tracking, and resolve the missing `codeNo` rendering bug.

**Architecture:** 
1. Database query repair in `group-service.ts` and `app/(dashboard)/groups/[id]/page.tsx` to include and propagate `codeNo`.
2. Dedicated `updatePersonInlineFieldAction` in `features/people/actions/people-actions.ts` supporting atomic field updates with RBAC, validation (Bangladeshi phone, unique Ansar ID, badge sort key recalculation), and audit logging.
3. Reusable shadcn/ui `InlineEditableCell` component in `features/reports/components/inline-editable-cell.tsx` supporting auto-focus, Enter/Blur to save, Escape to revert, optimistic UI, and error handling.
4. Integration into `GroupReportPreviewTable` and propagation of edit permissions through `GroupReportView` and `GroupDetailWorkspace`.

**Tech Stack:** Next.js App Router (Server Actions), React 19, Drizzle ORM, PostgreSQL, shadcn/ui (`Input`, `Tooltip`), Lucide icons, Sonner toast, Vitest.

**Spec:** User page feedback and approved design spec from 2026-11-03 discussion.

## Global Constraints

- shadcn/ui first for UI components (`Input`, `Tooltip`, `Badge`, `Button`).
- Base UI invariants: `<DropdownMenuLabel>` inside `<DropdownMenuGroup>`, `<Button>` rendering `<Link>` passes `nativeButton={false}`.
- Bengali typography invariants: `line-height >= 1.5`, never apply uppercase or wide tracking to Bengali glyphs, use `tabular-nums` for numeric values.
- Audit logging required for all master data mutations via `recordAuditEvent`.
- Trail code map fresh via `trail build` after implementation.

## Review Focus

- Duplicate Ansar ID entered in inline edit: returns validation error toast and reverts cell to previous value without corrupting UI state.
- Empty full name entered in inline edit: rejected with validation error since `fullName` is required.
- Invalid phone format: rejected with validation error if phone string is invalid Bangladeshi phone number.
- Badge number change: automatically updates `badge_sort_key` in database so natural hierarchy sort is preserved.
- Code number: renders correctly from database instead of showing fallback dash when value exists.

---

### Task 1: Fix Code No Database Query & Propagation

**Files:**
- Modify: `features/groups/services/group-service.ts`
- Modify: `app/(dashboard)/groups/[id]/page.tsx`
- Test: `tests/features/reports/group-ui.test.ts`

**Interfaces:**
- Consumes: `people.codeNo` from Drizzle schema `server/db/schema/people.ts`
- Produces: `GroupRosterMember.codeNo: string | null` and mapped `GroupReportMember.codeNo: string | null`

- [ ] **Step 1: Write the failing test**
Update `tests/features/reports/group-ui.test.ts` to assert that `GroupReportPreviewTable` displays the member's code number when provided (e.g. `C-50`).

- [ ] **Step 2: Run test to verify it passes/fails**
Run: `pnpm vitest run tests/features/reports/group-ui.test.ts`
Expected: Passes for table component, but verify query contract.

- [ ] **Step 3: Update `features/groups/services/group-service.ts`**
In `getGroupById`:
1. Add `codeNo: people.codeNo` to the `membershipRows` select query.
2. Add `codeNo: m.codeNo` to `rawRosterItems` mapping.
3. Update `GroupRosterMember` interface to include `codeNo: string | null`.

- [ ] **Step 4: Update `app/(dashboard)/groups/[id]/page.tsx`**
In `buildGroupReportPayload` members mapping:
Replace `codeNo: null` with `codeNo: m.codeNo`.

- [ ] **Step 5: Run typecheck and tests**
Run: `pnpm typecheck`
Run: `pnpm vitest run tests/features/reports/group-ui.test.ts`
Expected: PASS

---

### Task 2: Create Atomic `updatePersonInlineFieldAction` Server Action

**Files:**
- Create: `features/people/actions/inline-update-action.ts`
- Modify: `features/people/actions/people-actions.ts` (export action)
- Test: `tests/features/people/inline-update-action.test.ts`

**Interfaces:**
- Consumes: `getCurrentActor` from `@/server/auth`, `assertPermission` from `@/server/authorization`, `checkDuplicateAnsarId` and `computeBadgeSortKey` from `@/features/people/services/people-service`
- Produces: `updatePersonInlineFieldAction(input: UpdatePersonInlineFieldInput): Promise<{ success: boolean; error?: string; updatedValue?: string | null }>`

- [ ] **Step 1: Write the failing unit tests for inline update action**
Create `tests/features/people/inline-update-action.test.ts` testing:
1. Denies unauthenticated and unauthorized callers.
2. Allows updating `codeNo`, `phone`, `fatherName`, `motherName`, `fullName`.
3. Validates and rejects duplicate `ansarId`.
4. Validates and recomputes `badgeSortKey` on `badgeNoOriginal` change.

- [ ] **Step 2: Run test to verify it fails**
Run: `pnpm vitest run tests/features/people/inline-update-action.test.ts`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement `updatePersonInlineFieldAction` in `features/people/actions/inline-update-action.ts`**
1. Define Zod schema for allowed fields: `fullName`, `ansarId`, `badgeNoOriginal`, `codeNo`, `phone`, `fatherName`, `motherName`.
2. Check authorization: `assertPermission(actor, "people:update")`.
3. Validate field value:
   - If `ansarId`: ensure non-empty and run `checkDuplicateAnsarId`.
   - If `fullName`: ensure non-empty string.
   - If `phone`: validate or format using `parseBangladeshiPhone` / regex.
   - If `badgeNoOriginal`: compute `computeBadgeSortKey`.
4. Transactionally update `people` table.
5. Record audit event (`action: "people:update"`, `entityType: "person"`, diff of old and new value).
6. Call `revalidatePath("/groups")`, `revalidatePath("/people")`, `revalidatePath("/reports")`.
7. Return `{ success: true, updatedValue: sanitizedValue }`.

- [ ] **Step 4: Run test to verify it passes**
Run: `pnpm vitest run tests/features/people/inline-update-action.test.ts`
Expected: PASS.

---

### Task 3: Build `InlineEditableCell` shadcn Component

**Files:**
- Create: `features/reports/components/inline-editable-cell.tsx`
- Test: `tests/features/reports/inline-editable-cell.test.tsx`

**Interfaces:**
- Consumes: `Input` from `@/components/ui/input`, `toast` from `sonner`, `updatePersonInlineFieldAction`
- Produces: `InlineEditableCell` component

- [ ] **Step 1: Write test for `InlineEditableCell`**
Create `tests/features/reports/inline-editable-cell.test.tsx` testing:
1. Renders initial value or placeholder when empty/null.
2. Clicking cell switches to input mode when `canEdit={true}`.
3. Does not switch to input mode when `canEdit={false}`.

- [ ] **Step 2: Run test to verify it fails**
Run: `pnpm vitest run tests/features/reports/inline-editable-cell.test.tsx`
Expected: FAIL (component not found).

- [ ] **Step 3: Implement `InlineEditableCell`**
1. Props: `personId: string`, `field: InlineEditableField`, `value: string | null`, `canEdit?: boolean`, `className?: string`, `placeholder?: string`, `onSuccess?: (newValue: string | null) => void`.
2. State: `isEditing: boolean`, `currentVal: string`, `isSaving: boolean`.
3. Keyboard handlers:
   - `Enter`: trigger save.
   - `Escape`: cancel and revert `currentVal` to `value`.
4. Blur handler: trigger save if value changed.
5. Save logic:
   - Call `updatePersonInlineFieldAction`.
   - If success: toast success, trigger `onSuccess`, exit editing mode.
   - If error: toast error, revert value, exit editing mode.
6. Render visual cue: subtle hover indicator (dashed border or pencil icon) when `canEdit={true}`.

- [ ] **Step 4: Run test to verify it passes**
Run: `pnpm vitest run tests/features/reports/inline-editable-cell.test.tsx`
Expected: PASS.

---

### Task 4: Integrate Inline Editing into `GroupReportPreviewTable` & Group Detail Views

**Files:**
- Modify: `features/reports/components/group-report-preview-table.tsx`
- Modify: `features/groups/components/group-report-view.tsx`
- Modify: `features/groups/components/group-detail-workspace.tsx`
- Modify: `progress-tracker.md`

**Interfaces:**
- Consumes: `InlineEditableCell`
- Produces: Inline editable group preview table in report tab

- [ ] **Step 1: Update `GroupReportPreviewTableProps`**
Add `canEdit?: boolean` prop to `GroupReportPreviewTableProps`.
Wrap the following table cells with `<InlineEditableCell>`:
- ব্যাজ নং (`badgeNoOriginal`)
- আইডি নং (`ansarId`)
- কোড নং (`codeNo`)
- নাম (`fullName`)
- মোবাইল নং (`phone`)
- পিতা (`fatherName`)
- মাতা (`motherName`)

- [ ] **Step 2: Update `GroupReportView` & `GroupDetailWorkspace`**
Pass `canEdit={canUpdate}` from `GroupDetailWorkspace` through `GroupReportView` down to `GroupReportPreviewTable`.

- [ ] **Step 3: Update `progress-tracker.md` and rebuild Trail map**
Document completed work in `progress-tracker.md`.
Run `trail build` to keep `.trail/cache/` fresh.

- [ ] **Step 4: Run full typecheck and test suite**
Run: `pnpm typecheck`
Run: `pnpm vitest run tests/features/groups tests/features/reports tests/features/people`
Expected: All tests pass.
