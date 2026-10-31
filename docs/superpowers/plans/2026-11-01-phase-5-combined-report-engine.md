# Phase 5: Domain Rules and Combined Report Data Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the pure domain rules, deterministic 4-tier hierarchy ordering, continuous serial numbering, report readiness validation, and relational query service for the Combined Organizational Report, accompanied by an accessible shadcn/ui preview workbench.

**Architecture:** A two-tier decoupled engine consisting of pure domain modules (`domain/reports/*`) for badge-type mapping, readiness checking, and hierarchy sorting (using `computeBadgeSortKey`), backed by an application service (`features/reports/services/*`) querying PostgreSQL via Drizzle ORM and presenting data through Server Actions and a responsive shadcn/ui preview interface.

**Tech Stack:** Next.js 16 App Router, TypeScript strict mode, PostgreSQL, Drizzle ORM, Zod, TanStack Table, Tailwind CSS v4, shadcn/ui.

**Spec:** `docs/superpowers/specs/2026-11-01-phase-5-combined-report-engine-design.md`

## Global Constraints

- Never include unassigned members in the combined report; surface them strictly as readiness validation advisories (confirmed by user).
- Combined report hierarchy order: 1. `উপ-প্রধান` $\rightarrow$ 2. `সহকারী উপ-প্রধান` by `positionOrder ASC` $\rightarrow$ 3. `গ্রুপ লিডার` naturally sorted by badge number $\rightarrow$ 4. All active group members (assistant leaders and regular members) in one flat list, globally sorted by badge number.
- Assistant group leaders in the member tier (Tier 4) do not receive special positioning ahead of regular members; they sort purely by natural badge number.
- No group leader may be duplicated in the member section.
- No group headings, labels, or blocks may appear in the report data.
- Report serials are 1-based, continuous across all tiers, and must never mutate people master records.
- Natural badge sorting must preserve textual representations and naturally sort Bengali and ASCII numerals (e.g. `১৬/২` before `১৬/১০`).
- Badge type labels are derived: deputy $\rightarrow$ `সবুজ`, assistant deputy $\rightarrow$ `হলুদ`, group leader $\rightarrow$ `কমলা`, assistant group leader and member $\rightarrow$ `লাল`.
- Never auto-generate or fabricate badge numbers.
- UI components must strictly use shadcn/ui primitives.

## Review Focus

1. **Bengali slash badge sorting (`১৬/২` vs `১৬/১০` vs `১৬/১`):** Ensure natural segment comparison places `১৬/১` $\rightarrow$ `১৬/২` $\rightarrow$ `১৬/১০` deterministically in both Tier 3 and Tier 4.
2. **Multiple assistant deputy positions (`position_order` 1, 2, 3...):** Ensure Tier 2 strictly orders assistant deputies by configured position number before badge tie-breakers.
3. **Unassigned personnel exclusion:** Ensure active personnel not belonging to any active group and lacking leadership designations are omitted from rows and counted in readiness issues.
4. **Group leader exclusion from member tier:** Ensure group leaders are never duplicated in Tier 4 even if mistakenly assigned in group memberships.
5. **Continuous Bengali serial numbering:** Ensure serials increment across tiers without restarting (`১, ২, ৩... N`).

---

### Task 1: Domain Types, Badge-Type Mapper, and Bengali Numeral Formatter

**Files:**
- Create: `domain/reports/types.ts`
- Create: `domain/reports/badge-type-mapper.ts`
- Test: `tests/domain/reports/badge-type-mapper.test.ts`

**Interfaces:**
- Produces:
  - `BadgeTypeColor`: `"সবুজ" | "হলুদ" | "কমলা" | "লাল"`
  - `CombinedReportTier`: `"deputy_head" | "assistant_deputy_head" | "group_leader" | "group_member"`
  - `CombinedReportSourcePerson`: candidate person interface
  - `CombinedReportRow`: final report row interface
  - `ReadinessIssue`: structured validation issue
  - `CombinedReportReadiness`: report readiness summary
  - `CombinedReportPayload`: full preview payload
  - `getBadgeTypeLabel(category, role)`: maps category/role to Bengali color
  - `enToBnDigits(num: number | string)`: converts ASCII numerals to Bengali digits

- [ ] **Step 1: Write the failing tests for badge-type mapper and Bengali numeral converter**

```ts
// tests/domain/reports/badge-type-mapper.test.ts
import { describe, expect, it } from "vitest";
import {
  enToBnDigits,
  getBadgeTypeLabel,
} from "@/domain/reports/badge-type-mapper";

describe("Badge-Type Mapper & Bengali Numeral Formatter", () => {
  it("maps deputy head to green (সবুজ)", () => {
    expect(
      getBadgeTypeLabel({
        designationCategory: "deputy_head",
        isGroupLeader: false,
        membershipRole: null,
      })
    ).toBe("সবুজ");
  });

  it("maps assistant deputy head to amber (হলুদ)", () => {
    expect(
      getBadgeTypeLabel({
        designationCategory: "assistant_deputy_head",
        isGroupLeader: false,
        membershipRole: null,
      })
    ).toBe("হলুদ");
  });

  it("maps group leader to orange (কমলা)", () => {
    expect(
      getBadgeTypeLabel({
        designationCategory: "group_leader",
        isGroupLeader: true,
        membershipRole: null,
      })
    ).toBe("কমলা");
  });

  it("maps assistant group leader to red (লাল)", () => {
    expect(
      getBadgeTypeLabel({
        designationCategory: "assistant_group_leader",
        isGroupLeader: false,
        membershipRole: "assistant_group_leader",
      })
    ).toBe("লাল");
  });

  it("maps regular member to red (লাল)", () => {
    expect(
      getBadgeTypeLabel({
        designationCategory: null,
        isGroupLeader: false,
        membershipRole: "regular_member",
      })
    ).toBe("লাল");
  });

  it("formats ASCII numbers into Bengali numerals", () => {
    expect(enToBnDigits(1)).toBe("১");
    expect(enToBnDigits(10)).toBe("১০");
    expect(enToBnDigits(25)).toBe("২৫");
    expect(enToBnDigits(100)).toBe("১০০");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/domain/reports/badge-type-mapper.test.ts`  
Expected: FAIL with module not found

- [ ] **Step 3: Implement `types.ts` and `badge-type-mapper.ts`**

Create `domain/reports/types.ts` defining all data contracts from the design spec.  
Create `domain/reports/badge-type-mapper.ts` implementing `getBadgeTypeLabel` and `enToBnDigits`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run tests/domain/reports/badge-type-mapper.test.ts`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add domain/reports/types.ts domain/reports/badge-type-mapper.ts tests/domain/reports/badge-type-mapper.test.ts
git commit -m "feat(reports): add domain types and badge-type mapper"
```

---

### Task 2: Pure Report Readiness Validator

**Files:**
- Create: `domain/reports/readiness-validator.ts`
- Test: `tests/domain/reports/readiness-validator.test.ts`

**Interfaces:**
- Consumes: `CombinedReportSourcePerson`, `ReadinessIssue`, `CombinedReportReadiness` from `domain/reports/types.ts`
- Produces: `validateCombinedReportReadiness(candidates: CombinedReportSourcePerson[], activeGroupsCount: number): CombinedReportReadiness`

- [ ] **Step 1: Write the failing tests for readiness validator**

```ts
// tests/domain/reports/readiness-validator.test.ts
import { describe, expect, it } from "vitest";
import { validateCombinedReportReadiness } from "@/domain/reports/readiness-validator";
import type { CombinedReportSourcePerson } from "@/domain/reports/types";

describe("Combined Report Readiness Validator", () => {
  it("flags unassigned active personnel as warnings and excludes them from report count", () => {
    const candidates: CombinedReportSourcePerson[] = [
      {
        id: "p1",
        name: "Deputy",
        ansarId: "101",
        codeNo: null,
        phone: null,
        badgeNoOriginal: "1",
        fatherName: null,
        motherName: null,
        designationId: "d1",
        designationCode: "deputy_head",
        designationNameBn: "উপ-প্রধান",
        designationCategory: "deputy_head",
        designationPositionOrder: 1,
        designationReportPriority: 1,
        activeGroupLeaderOfId: null,
        activeMembershipGroupId: null,
        activeMembershipRole: null,
        status: "active",
      },
      {
        id: "p2",
        name: "Unassigned Person",
        ansarId: "102",
        codeNo: null,
        phone: null,
        badgeNoOriginal: "20",
        fatherName: null,
        motherName: null,
        designationId: null,
        designationCode: null,
        designationNameBn: null,
        designationCategory: null,
        designationPositionOrder: null,
        designationReportPriority: null,
        activeGroupLeaderOfId: null,
        activeMembershipGroupId: null,
        activeMembershipRole: null,
        status: "active",
      },
    ];

    const result = validateCombinedReportReadiness(candidates, 0);
    expect(result.totalActivePersonnel).toBe(2);
    expect(result.totalIncludedRows).toBe(1);
    expect(result.totalUnassignedPersonnel).toBe(1);
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "UNASSIGNED_ACTIVE_PERSONNEL",
          severity: "warning",
          personName: "Unassigned Person",
        }),
      ])
    );
  });

  it("flags missing and duplicate badge numbers among included rows", () => {
    // Tests duplicate badge warning and missing badge warning
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/domain/reports/readiness-validator.test.ts`  
Expected: FAIL with module not found

- [ ] **Step 3: Implement `domain/reports/readiness-validator.ts`**

Implement `validateCombinedReportReadiness(candidates, activeGroupsCount)` checking for:
1. `UNASSIGNED_ACTIVE_PERSONNEL`: active people who are not deputy, not assistant deputy, not group leader, and not assigned to an active group.
2. `MISSING_BADGE_NUMBER`: included rows with null/empty `badgeNoOriginal`.
3. `DUPLICATE_BADGE_NUMBER`: included rows sharing the same normalized badge number.
4. `MISSING_DEPUTY_HEAD`: 0 deputy heads present.
5. Compute `tierCounts` (deputyHead, assistantDeputyHead, groupLeader, groupMember).

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run tests/domain/reports/readiness-validator.test.ts`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add domain/reports/readiness-validator.ts tests/domain/reports/readiness-validator.test.ts
git commit -m "feat(reports): add combined report readiness validator"
```

---

### Task 3: Pure 4-Tier Combined Report Hierarchy Engine

**Files:**
- Create: `domain/reports/combined-engine.ts`
- Test: `tests/domain/reports/combined-engine.test.ts`

**Interfaces:**
- Consumes: `CombinedReportSourcePerson`, `CombinedReportRow` from `domain/reports/types.ts`, `computeBadgeSortKey` from `domain/people/badge-sorter.ts`, `getBadgeTypeLabel` and `enToBnDigits` from `domain/reports/badge-type-mapper.ts`
- Produces: `buildCombinedReportRows(candidates: CombinedReportSourcePerson[]): CombinedReportRow[]`

- [ ] **Step 1: Write comprehensive failing tests covering 4 tiers, mixed badges, and invariants**

```ts
// tests/domain/reports/combined-engine.test.ts
import { describe, expect, it } from "vitest";
import { buildCombinedReportRows } from "@/domain/reports/combined-engine";
import type { CombinedReportSourcePerson } from "@/domain/reports/types";

describe("Combined Report 4-Tier Hierarchy Engine", () => {
  it("strictly orders 4 tiers: deputy -> assistant deputies -> group leaders -> members", () => {
    // Fixture with Deputy, Asst Deputy 1 & 2, Group Leaders with mixed badges, Members with mixed badges
    // Verify serial numbers are continuous: 1 to N, Bengali serials: '১' to 'N'
    // Verify leader is not in member list
    // Verify unassigned personnel are omitted
  });

  it("sorts assistant deputies by positionOrder ascending", () => {
    // Position 1 before Position 2 before Position 3
  });

  it("sorts group leaders ascending by natural badge number", () => {
    // '১৬/২' before '১৬/১০'
  });

  it("sorts member list globally by natural badge number regardless of group", () => {
    // Assistant group leaders and regular members mixed in global badge order
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/domain/reports/combined-engine.test.ts`  
Expected: FAIL with module not found

- [ ] **Step 3: Implement `domain/reports/combined-engine.ts`**

Implement `buildCombinedReportRows(candidates)`:
1. Filter candidates to active records.
2. Partition into Tier 1 (Deputy), Tier 2 (Assistant Deputy), Tier 3 (Group Leaders), Tier 4 (Members in active groups).
3. Exclude unassigned active personnel from all tiers.
4. Sort Tier 2 by `positionOrder ASC`, then `computeBadgeSortKey(badgeNo)`.
5. Sort Tier 3 by `computeBadgeSortKey(badgeNo)`.
6. Sort Tier 4 globally by `computeBadgeSortKey(badgeNo)`.
7. Concat tiers: `[...tier1, ...tier2, ...tier3, ...tier4]`.
8. Map into `CombinedReportRow` assigning continuous `serialNo` and `serialNoBn`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run tests/domain/reports/combined-engine.test.ts`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add domain/reports/combined-engine.ts tests/domain/reports/combined-engine.test.ts
git commit -m "feat(reports): implement 4-tier combined report hierarchy engine"
```

---

### Task 4: Combined Report Application Service & Server Actions

**Files:**
- Create: `features/reports/services/combined-report-service.ts`
- Create: `features/reports/actions/report-actions.ts`
- Test: `tests/integration/combined-report-service.test.ts`

**Interfaces:**
- Consumes: Drizzle schema (`people`, `designations`, `groups`, `groupMemberships`), `assertPermission` from `server/authorization`, `buildCombinedReportRows` and `validateCombinedReportReadiness`
- Produces: `getCombinedReportData(actor): Promise<CombinedReportPayload>`, `getCombinedReportPreviewAction()`

- [ ] **Step 1: Write the failing integration test**

```ts
// tests/integration/combined-report-service.test.ts
import { describe, expect, it } from "vitest";
import { getCombinedReportData } from "@/features/reports/services/combined-report-service";
import type { AuthenticatedActor } from "@/server/authorization";

describe("Combined Report Service Integration", () => {
  const adminActor: AuthenticatedActor = {
    id: "admin-1",
    role: "admin",
    isActive: true,
  };

  it("fetches active organizational data and compiles readiness and ordered rows", async () => {
    const payload = await getCombinedReportData(adminActor);
    expect(payload).toBeDefined();
    expect(payload.readiness).toBeDefined();
    expect(Array.isArray(payload.rows)).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/integration/combined-report-service.test.ts`  
Expected: FAIL with module not found

- [ ] **Step 3: Implement `combined-report-service.ts` and `report-actions.ts`**

1. In `features/reports/services/combined-report-service.ts`:
   - Query all active people with joined designations.
   - Query all active groups with leader references.
   - Query all active memberships.
   - Assemble `CombinedReportSourcePerson[]`.
   - Run `validateCombinedReportReadiness` and `buildCombinedReportRows`.
   - Return formatted `CombinedReportPayload`.
2. In `features/reports/actions/report-actions.ts`:
   - Enforce authentication via `getCurrentActor()` and `assertPermission(actor, "reports:view")`.
   - Expose `getCombinedReportPreviewAction()`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run tests/integration/combined-report-service.test.ts`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add features/reports/services/combined-report-service.ts features/reports/actions/report-actions.ts tests/integration/combined-report-service.test.ts
git commit -m "feat(reports): add combined report query service and server actions"
```

---

### Task 5: Accessible shadcn/ui Combined Report Preview Workbench

**Files:**
- Create: `features/reports/components/combined-report-preview-table.tsx`
- Create: `features/reports/components/readiness-alert-card.tsx`
- Create: `app/(dashboard)/reports/combined/page.tsx`
- Modify: `components/layout/app-sidebar.tsx` (ensure `/reports/combined` navigation item is present)

**Interfaces:**
- Consumes: `CombinedReportPayload`, shadcn primitives (`Card`, `Badge`, `Alert`, `Table`, `Tabs`, `Input`, `Button`)
- Produces: Interactive preview UI at `/reports/combined`

- [ ] **Step 1: Implement `ReadinessAlertCard` and `CombinedReportPreviewTable`**

- `ReadinessAlertCard`: displays total count of included rows, unassigned count, tier breakdown metrics, and list of non-blocking readiness warnings (missing/duplicate badges).
- `CombinedReportPreviewTable`: TanStack / shadcn Table with:
  - Search input for name, ID, phone, badge.
  - Tab filters: "সকল স্তর", "উপ-প্রধান", "সহকারী উপ-প্রধান", "গ্রুপ লিডার", "গ্রুপ সদস্য".
  - Columns: ক্র. নং, ব্যাজ নং, ধরন (badge chip: সবুজ, হলুদ, কমলা, লাল), নাম, পদবি/ভূমিকা, আইডি নং, কার্ড নং, মোবাইল নং, পিতা, মাতা.
  - Monospace tabular numbers for IDs and serials.

- [ ] **Step 2: Implement `app/(dashboard)/reports/combined/page.tsx`**

Server component fetching initial report preview via `getCombinedReportData` and passing payload to client workbench. Add breadcrumbs: `ড্যাশবোর্ড > প্রতিবেদন ব্যবস্থাপনা > সম্মিলিত প্রতিবেদন`.

- [ ] **Step 3: Update `components/layout/app-sidebar.tsx`**

Ensure the sidebar includes a link to `/reports/combined` under the Reports section for all authenticated roles.

- [ ] **Step 4: Verify full test suite, lint, typecheck, and build**

Run:
1. `pnpm vitest run`
2. `pnpm lint`
3. `pnpm typecheck`
4. `pnpm build`

Expected: 0 errors across all checks.

- [ ] **Step 5: Commit**

```bash
git add features/reports/components/* app/\(dashboard\)/reports/combined/* components/layout/app-sidebar.tsx
git commit -m "feat(reports): add combined report preview workbench UI"
```

---

### Task 6: Progress Tracker & Release Gate Handoff

**Files:**
- Modify: `progress-tracker.md`

- [ ] **Step 1: Update `progress-tracker.md`**

Update Phase 5 status to Completed, documenting tests run, files created, and readiness for Phase 6 (PDF/Excel outputs).

- [ ] **Step 2: Commit**

```bash
git add progress-tracker.md
git commit -m "docs: update progress tracker for Phase 5 completion"
```