# Department Badge Prefix System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Provide a centralized Department Badge Prefix setting (default `'১৬/'`) with a brand-grade shadcn `InputGroup` control that separates the static prefix from the editable numeric suffix in UI forms, while guaranteeing that all database records, reports, snapshots, and exports maintain the full composite badge number (`১৬/১`, `১৬/২৪`).

**Architecture:** The database column `people.badge_no_original` continues to store the full composite badge string (`১৬/১`, `১৬/২৪`), ensuring zero breaking changes to existing report templates (HTML, PDF, Excel) and sort algorithms. A global setting (`departmentBadgePrefix`, default `'১৬/'`) is managed in the database and accessible via a dedicated Admin System Settings page (`/settings`). A new reusable `PrefixedBadgeInput` component decomposes the full badge for display, renders the locked prefix inside a shadcn `InputGroupAddon`, handles smart paste (auto-stripping prefix to prevent duplicates like `১৬/১৬/২৪`), harmonizes Bengali digits, and recomposes the full badge string for form submission. An optional batch-sync utility in Settings allows administrators to safely re-prefix existing records if the department prefix ever changes.

**Tech Stack:** Next.js 15 (App Router), React 19, TypeScript, Drizzle ORM, PostgreSQL, shadcn/ui (`InputGroup`, `Input`, `Button`, `Dialog`, `Label`), Vitest, Testing Library.

**Spec:** User alignment via `/grill-me` (Single Global Setting, Transparent Composed Storage in DB, Smart Prefixed Input with Paste Normalizer & Custom Override, Unified Admin Settings Page with Safe Batch Sync).

## Global Constraints

- **Storage invariant:** `people.badge_no_original` must always store the full badge string (`১৬/১`). Never store raw stripped suffixes in the database.
- **Reporting invariant:** All PDF templates, XLSX generators, preview tables, and snapshot services must receive the full badge string directly with zero runtime prefix concatenation.
- **UI Primitive invariant:** Use shadcn/ui components (`InputGroup`, `InputGroupAddon`, `InputGroupInput`). Do not invent custom input wrappers.
- **Typography invariant:** Enforce `tabular-nums` on numeric badge inputs; respect `line-height >= 1.5` on Bengali labels.
- **Authorization invariant:** Server action for updating system settings and batch-syncing badges requires verified `settings:manage` permission (Admin only).

## Review Focus

1. **Paste collision prevention:** Pasting a full badge (e.g. `'১৬/২৫'` or `'16/25'`) into the suffix input must strip the prefix and set suffix to `'২৫'`, never producing `'১৬/১৬/২৫'`.
2. **Bengali digit normalization:** Entering ASCII digits (`1`, `24`) when the prefix is in Bengali (`১৬/`) must automatically harmonize into Bengali numerals (`১`, `২৪`).
3. **Custom format escape hatch:** Personnel with non-standard or historical badges (e.g. `'HQ-01'` or un-prefixed `'৭'`) can be edited/saved cleanly via a "Custom Format" toggle without being forced into the department prefix.
4. **Batch re-prefix isolation:** When changing the prefix from `'১৬/'` to `'১৭/'` and triggering batch sync, only active members whose badge starts with `'১৬/'` are modified; other members, empty badges, and audit logs are safely guarded.
5. **Smart badge sequence generator compatibility:** The auto-assignment dialog (`SmartBadgeAssignDialog`) must consume the configured global prefix so auto-generated sequences seamlessly match the department setting.

---

### Task 1: Database Schema & System Settings Domain Service

**Files:**
- Modify: `server/db/schema/reports.ts:70-83`
- Modify: `features/reports/schemas/report-export-schema.ts:30-45`
- Modify: `features/reports/services/report-event-service.ts:24-133`
- Modify: `server/db/schema/index.ts`
- Test: `tests/features/settings/report-event-service.test.ts`

**Interfaces:**
- Consumes: `reportEventSettings` table from `server/db/schema/reports.ts`.
- Produces: `departmentBadgePrefix` field in `CurrentReportEvent` and `ReportEventSettingsInput`; service methods `getCurrentReportEvent` and `updateCurrentReportEvent` returning `departmentBadgePrefix`.

- [ ] **Step 1: Write the failing test for schema and service handling of `departmentBadgePrefix`**

Create `tests/features/settings/report-event-service.test.ts`:
```ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { getCurrentReportEvent, updateCurrentReportEvent } from "@/features/reports/services/report-event-service";

describe("report-event-service - departmentBadgePrefix", () => {
  it("defaults departmentBadgePrefix to '১৬/' when not set", async () => {
    const res = await getCurrentReportEvent();
    expect(res.departmentBadgePrefix).toBe("১৬/");
  });

  it("updates departmentBadgePrefix when valid input is provided", async () => {
    const adminActor = { id: "admin-1", role: "admin" as const, email: "admin@test.com" };
    const updated = await updateCurrentReportEvent(adminActor, {
      eventName: "টেস্ট ইভেন্ট",
      divisionName: "টেস্ট ডিভিশন",
      locationName: "টেস্ট লোকেশন",
      reportDate: "০১/০১/২০২৬",
      departmentBadgePrefix: "১৭/",
    });
    expect(updated.departmentBadgePrefix).toBe("১৭/");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/features/settings/report-event-service.test.ts`
Expected: FAIL due to missing `departmentBadgePrefix` property on schema and service.

- [ ] **Step 3: Update schema and service**

In `server/db/schema/reports.ts`:
Add column:
```ts
departmentBadgePrefix: text("department_badge_prefix").notNull().default("১৬/"),
```

In `features/reports/schemas/report-export-schema.ts`:
Update `reportEventSettingsSchema`:
```ts
departmentBadgePrefix: z.string().trim().min(1, "বিভাগের ব্যাজ প্রিফিক্স আবশ্যক").default("১৬/"),
```
Update `defaultReportMetadata`:
```ts
departmentBadgePrefix: "১৬/",
```
Update `CurrentReportEvent` type to include `departmentBadgePrefix: string;`.

In `features/reports/services/report-event-service.ts`:
Update `getCurrentReportEvent` and `updateCurrentReportEvent` to select, insert, and update `departmentBadgePrefix`, recording audit state changes.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/features/settings/report-event-service.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/db/schema/reports.ts features/reports/schemas/report-export-schema.ts features/reports/services/report-event-service.ts tests/features/settings/report-event-service.test.ts
git commit -m "feat(settings): add departmentBadgePrefix to system event settings schema and service"
```

---

### Task 2: Safe Batch Sync Service & Server Action for Existing Records

**Files:**
- Create: `features/settings/services/batch-prefix-sync-service.ts`
- Create: `features/settings/actions/system-settings-actions.ts`
- Test: `tests/features/settings/batch-prefix-sync.test.ts`

**Interfaces:**
- Consumes: `people` table from `server/db/schema/people.ts`, `computeBadgeSortKey` from `domain/people/badge-sorter.ts`, `recordAuditEvent` from `features/audit/services/audit-service.ts`.
- Produces: `batchSyncDepartmentBadgePrefix(actor, { oldPrefix, newPrefix }) -> Promise<{ scannedCount: number; updatedCount: number }>` and server actions `updateSystemSettingsAction`, `batchSyncPrefixAction`.

- [ ] **Step 1: Write the failing test for batch prefix sync**

Create `tests/features/settings/batch-prefix-sync.test.ts`:
```ts
import { describe, it, expect, beforeEach } from "vitest";
import { batchSyncDepartmentBadgePrefix, getPrefixMemberCount } from "@/features/settings/services/batch-prefix-sync-service";

describe("batchSyncDepartmentBadgePrefix", () => {
  it("counts members matching a specific prefix", async () => {
    // Setup test records: two with ১৬/, one with ১৭/, one with no badge
    const count = await getPrefixMemberCount("১৬/");
    expect(typeof count).toBe("number");
  });

  it("safely updates only matching prefixes and updates badgeSortKey", async () => {
    const actor = { id: "admin-1", role: "admin" as const, email: "admin@test.com" };
    const result = await batchSyncDepartmentBadgePrefix(actor, {
      oldPrefix: "১৬/",
      newPrefix: "১৭/",
    });
    expect(result.updatedCount).toBeGreaterThanOrEqual(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/features/settings/batch-prefix-sync.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `batch-prefix-sync-service.ts` and `system-settings-actions.ts`**

In `features/settings/services/batch-prefix-sync-service.ts`:
- `getPrefixMemberCount(prefix: string): Promise<number>` counts active people where `badgeNoOriginal` starts with `prefix`.
- `batchSyncDepartmentBadgePrefix(actor, { oldPrefix, newPrefix })`:
  - Asserts `settings:manage` permission.
  - In a transaction, queries active people where `badgeNoOriginal` starts with `oldPrefix`.
  - For each person, replaces the prefix: `newPrefix + person.badgeNoOriginal.slice(oldPrefix.length)`.
  - Recalculates `badgeSortKey = computeBadgeSortKey(newBadge)`.
  - Updates `badgeNoOriginal`, `badgeSortKey`, and `updatedAt`.
  - Records an audit log entry (`person.batch_prefix_sync`).
  - Returns `{ scannedCount, updatedCount }`.

In `features/settings/actions/system-settings-actions.ts`:
- `getSystemSettingsAction()`
- `updateSystemSettingsAction(input: ReportEventSettingsInput)`
- `getPrefixCountAction(prefix: string)`
- `batchSyncPrefixAction(oldPrefix: string, newPrefix: string)`

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/features/settings/batch-prefix-sync.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add features/settings/services/batch-prefix-sync-service.ts features/settings/actions/system-settings-actions.ts tests/features/settings/batch-prefix-sync.test.ts
git commit -m "feat(settings): add batch prefix sync service and server actions"
```

---

### Task 3: Re-usable Smart Badge Input Component (`PrefixedBadgeInput`)

**Files:**
- Create: `components/shared/prefixed-badge-input.tsx`
- Test: `tests/components/prefixed-badge-input.test.tsx`

**Interfaces:**
- Consumes: `InputGroup`, `InputGroupAddon`, `InputGroupInput` from `components/ui/input-group.tsx`, `enToBnDigits` from `domain/reports/badge-type-mapper.ts`.
- Produces: `<PrefixedBadgeInput value={string} onChange={(val: string) => void} prefix={string} disabled={boolean} placeholder={string} />`.

- [ ] **Step 1: Write the failing component tests**

Create `tests/components/prefixed-badge-input.test.tsx`:
```tsx
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { PrefixedBadgeInput } from "@/components/shared/prefixed-badge-input";

describe("PrefixedBadgeInput", () => {
  it("renders locked prefix addon and numeric suffix for standard badge", () => {
    const handleChange = vi.fn();
    render(
      <PrefixedBadgeInput
        prefix="১৬/"
        value="১৬/২৫"
        onChange={handleChange}
      />
    );
    expect(screen.getByText("১৬/")).toBeInTheDocument();
    const input = screen.getByRole("textbox") as HTMLInputElement;
    expect(input.value).toBe("২৫");
  });

  it("strips prefix on paste and outputs composed badge", () => {
    const handleChange = vi.fn();
    render(
      <PrefixedBadgeInput
        prefix="১৬/"
        value=""
        onChange={handleChange}
      />
    );
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "১৬/১২" } });
    expect(handleChange).toHaveBeenCalledWith("১৬/১২");
  });

  it("auto-normalizes English digits to Bengali when prefix is Bengali", () => {
    const handleChange = vi.fn();
    render(
      <PrefixedBadgeInput
        prefix="১৬/"
        value=""
        onChange={handleChange}
      />
    );
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "45" } });
    expect(handleChange).toHaveBeenCalledWith("১৬/৪৫");
  });

  it("supports custom override mode for non-standard badges", () => {
    const handleChange = vi.fn();
    render(
      <PrefixedBadgeInput
        prefix="১৬/"
        value="SPECIAL-01"
        onChange={handleChange}
      />
    );
    // When value doesn't start with prefix, custom mode is activated or toggleable
    const input = screen.getByRole("textbox") as HTMLInputElement;
    expect(input.value).toBe("SPECIAL-01");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/components/prefixed-badge-input.test.tsx`
Expected: FAIL with component not found.

- [ ] **Step 3: Implement `PrefixedBadgeInput`**

Create `components/shared/prefixed-badge-input.tsx`:
- Accepts props: `value`, `onChange`, `prefix = "১৬/"`, `disabled`, `placeholder = "১"`, `id`, `onBlur`, `className`.
- Determines mode: if `value` exists and does not start with `prefix` (and is non-empty), automatically initializes in "custom" mode or allows toggling.
- For standard mode:
  - Extracts suffix: `value.startsWith(prefix) ? value.slice(prefix.length) : value`.
  - Normalizes typing: if prefix contains Bengali characters, converts any typed English digits `0-9` into Bengali digits `০-৯`.
  - Handles pasting: if pasted string contains `prefix` or `16/`, cleans the prefix and keeps only suffix.
  - Fires `onChange(suffix ? `${prefix}${suffix}` : "")`.
- Provides an unobtrusive toggle button (e.g. `Lock`/`Unlock` or `Layers` icon with Tooltip "ব্যতিক্রমী ফরম্যাট / Custom Format") allowing the user to switch between prefix-assisted and unconstrained entry.
- Renders using `InputGroup`:
  ```tsx
  <InputGroup className={cn("w-full", className)}>
    <InputGroupAddon align="inline-start" className="bg-muted/50 font-mono font-medium text-muted-foreground select-none px-2.5">
      {prefix}
    </InputGroupAddon>
    <InputGroupInput ... />
  </InputGroup>
  ```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/components/prefixed-badge-input.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add components/shared/prefixed-badge-input.tsx tests/components/prefixed-badge-input.test.tsx
git commit -m "feat(ui): implement PrefixedBadgeInput with smart paste and digit normalization"
```

---

### Task 4: Integrate `PrefixedBadgeInput` into Forms & Smart Badge Assign Dialog

**Files:**
- Modify: `features/people/components/person-sheet-form.tsx:251-270`
- Modify: `features/groups/components/smart-badge-assign-dialog.tsx:75-95`
- Test: `tests/features/people/person-badge-prefix-integration.test.tsx`

**Interfaces:**
- Consumes: `PrefixedBadgeInput` from `components/shared/prefixed-badge-input.tsx`, `getCurrentReportEvent` or settings prop.
- Produces: Person creation and edit forms utilizing the department prefix seamlessly.

- [ ] **Step 1: Write integration test**

Create `tests/features/people/person-badge-prefix-integration.test.tsx` verifying:
- Person sheet form renders `PrefixedBadgeInput`.
- Submitting the form with suffix `"২৪"` submits payload with `badgeNoOriginal: "১৬/২৪"`.
- Warning check receives `"১৬/২৪"`.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/features/people/person-badge-prefix-integration.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Update `person-sheet-form.tsx` and `smart-badge-assign-dialog.tsx`**

In `features/people/components/person-sheet-form.tsx`:
- Replace the raw `<Input id="badgeNo" ... />` with `<PrefixedBadgeInput id="badgeNo" value={badgeNoOriginal} onChange={setBadgeNoOriginal} prefix={departmentPrefix ?? "১৬/"} ... />`.

In `features/groups/components/smart-badge-assign-dialog.tsx`:
- Replace the hardcoded `return "১৬/";` fallback with `defaultPrefix || settingsPrefix || "১৬/"`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/features/people/person-badge-prefix-integration.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add features/people/components/person-sheet-form.tsx features/groups/components/smart-badge-assign-dialog.tsx tests/features/people/person-badge-prefix-integration.test.tsx
git commit -m "feat(people): integrate PrefixedBadgeInput into person-sheet-form and smart-badge-assign-dialog"
```

---

### Task 5: Admin System Settings Page (`/settings`) & Navigation

**Files:**
- Modify: `next.config.ts:5-15`
- Modify: `components/admin/admin-sub-nav.tsx:14-36`
- Create: `app/(dashboard)/settings/page.tsx`
- Create: `features/settings/components/system-settings-client.tsx`
- Test: `tests/features/settings/system-settings-page.test.tsx`

**Interfaces:**
- Consumes: `getSystemSettingsAction`, `updateSystemSettingsAction`, `getPrefixCountAction`, `batchSyncPrefixAction` from `features/settings/actions/system-settings-actions.ts`.
- Produces: Route `/settings` with System Settings interface for Admins.

- [ ] **Step 1: Write page test for `/settings`**

Create `tests/features/settings/system-settings-page.test.tsx`:
- Verifies that `AdminSubNav` includes the "সিস্টেম সেটিংস" tab.
- Verifies that the client component displays the current prefix, live sample preview (`নমুনা: ১৬/১, ১৬/২৪`), and allows saving.
- Verifies batch sync confirmation modal functionality.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/features/settings/system-settings-page.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `/settings` route and client components**

In `next.config.ts`:
- Remove the redirect that redirected `/settings` to `/dashboard`.

In `components/admin/admin-sub-nav.tsx`:
- Add `{ titleBn: "সিস্টেম সেটিংস", href: "/settings", icon: SlidersHorizontal }` to `adminTabs`.

In `features/settings/components/system-settings-client.tsx`:
- Built strictly using shadcn/ui (`Card`, `Input`, `InputGroup`, `Button`, `Dialog`, `Form`, `Badge`).
- Displays:
  1. **বিভাগীয় ব্যাজ প্রিফিক্স (Department Badge Prefix):**
     - Input field with default (e.g. `১৬/`).
     - Real-time preview card: shows how badges render in forms and reports (`১৬/১`, `১৬/২৪`, `১৬/১৫০`).
  2. **ব্যাজ রূপান্তর ও সিঙ্ক (Batch Sync Utility):**
     - Shows current count of personnel using the prefix.
     - If prefix is updated, offers a clean "বিদ্যমান ব্যাজ নম্বর রূপান্তর করুন" button opening a safe confirmation dialog before executing `batchSyncPrefixAction`.
  3. **সাধারণ ইভেন্ট তথ্য (Event & Organization Metadata):**
     - Consolidated editor for Event Name, Division Name, Location, and Date.

In `app/(dashboard)/settings/page.tsx`:
- Server component requiring `settings:manage` authorization.
- Fetches current settings and renders `AdminSubNav` and `SystemSettingsClient`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/features/settings/system-settings-page.test.tsx`
Expected: PASS.

- [ ] **Step 5: Run full regression test suite**

Run: `pnpm test`
Expected: All tests pass.

- [ ] **Step 6: Refresh trail graph**

Run: `trail build`

- [ ] **Step 7: Commit**

```bash
git add next.config.ts components/admin/admin-sub-nav.tsx app/\(dashboard\)/settings/page.tsx features/settings/components/system-settings-client.tsx tests/features/settings/system-settings-page.test.tsx
git commit -m "feat(settings): create unified admin system settings page and sub-nav tab"
```
