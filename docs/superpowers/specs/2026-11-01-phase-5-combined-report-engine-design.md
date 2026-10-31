# Design Specification — Phase 5: Domain Rules and Combined Report Data Engine

**Date:** 2026-11-01  
**Author:** AI Technical Lead / Full-Stack Engineer  
**Status:** Approved (Approach 1 selected by User)

---

## 1. Intent and Why

The Combined Organizational Report (সম্মিলিত প্রতিবেদন) is one of the two core reporting pillars of the system. It consolidates the organization's entire active personnel into a single, authoritative document structured strictly by an official four-tier organizational hierarchy, rather than grouped by operational teams.

Phase 5 establishes the core domain rules, data contracts, deterministic sorting algorithms, and report-readiness validation engine for the combined report. By decoupling this data engine from PDF (Playwright) and Excel (ExcelJS) generation, we ensure:
1. Strict business correctness that can be exhaustively unit-tested against real and synthetic Bengali fixtures.
2. Complete elimination of UI/renderer-dependent sorting glitches or data mutations.
3. Pre-flight verification of data health (duplicate badge numbers, missing identifiers, unassigned personnel) prior to document generation.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- **Pure Designation & Badge-Type Mapping (`domain/reports/badge-type-mapper.ts`):**
  - Map organizational categories and roster roles into canonical Bengali color labels:
    - `উপ-প্রধান` (Deputy Head) $\rightarrow$ `সবুজ` (Green)
    - `সহকারী উপ-প্রধান` (Assistant Deputy Head - all positions) $\rightarrow$ `হলুদ` (Amber)
    - `গ্রুপ লিডার` (Group Leader) $\rightarrow$ `কমলা` (Orange)
    - `সহকারী গ্রুপ লিডার` (Assistant Group Leader) $\rightarrow$ `লাল` (Red)
    - `সাধারণ সদস্য` (Regular Group Member) $\rightarrow$ `লাল` (Red)
- **Deterministic 4-Tier Hierarchy Sorting Engine (`domain/reports/combined-engine.ts`):**
  - **Tier 1:** `উপ-প্রধান` (Deputy Head) first.
  - **Tier 2:** All `সহকারী উপ-প্রধান` (Assistant Deputy Heads) sorted strictly by configured `positionOrder ASC` (১, ২, ৩...).
  - **Tier 3:** All `গ্রুপ লিডার` (Group Leaders) as a cohesive section, sorted ascending by badge number using natural segment comparison (`computeBadgeSortKey`).
  - **Tier 4:** All active group members (both `assistant_group_leader` and `regular_member` across all active groups) in one flat global list, sorted ascending by badge number using natural segment comparison (`computeBadgeSortKey`).
- **Continuous Report Serials:**
  - Generate continuous 1-based report serials across all four tiers (`serialNo: 1, 2, 3...` and `serialNoBn: '১', '২', '৩...'`).
  - Serials exist only in the report output and never alter people database records.
- **Report Readiness & Validation Engine (`domain/reports/readiness-validator.ts`):**
  - Pre-flight validation returning structured issues categorized as blocking errors (`error`) vs actionable advisories (`warning`).
  - **Unassigned Personnel Rule (Confirmed by User):** Unassigned active personnel are strictly excluded from the combined report and surfaced as readiness advisories with exact counts and names.
  - Detect missing badge numbers and duplicate badge numbers without auto-generating or fabricating replacements.
  - Detect missing deputy head or assistant deputy head allocations.
  - Detect active groups lacking assigned assistant leaders.
- **Combined Report Service Layer (`features/reports/services/combined-report-service.ts`):**
  - Efficient PostgreSQL query joining active people, designations, active groups, and memberships.
  - In-memory execution of the pure domain engine to deliver preview payloads and readiness reports.
- **Accessible UI Preview Workbench (`app/(dashboard)/reports/combined/*` & `features/reports/components/*`):**
  - shadcn/ui interface presenting readiness status cards, issue alert banners, tier distribution metrics, and a full TanStack data table displaying the exact sequenced report rows with badge type chips.
- **Exhaustive Fixture-Based Tests:**
  - 100% test coverage over Bengali numerals, mixed slash/hyphen badge formats, duplicate ties, multiple assistant positions, and leader deduplication.

### Non-Goals
- Generating Chromium/Playwright PDF artifacts (Phase 6).
- Generating ExcelJS XLSX spreadsheets (Phase 6).
- Generating individual group reports or computing export slugs (Phase 7).
- Persisting immutable frozen snapshot JSON in `report_snapshots` (Phase 8).

### Anti-Goals
- **No Unassigned Personnel in Report:** Never include people without an active group assignment in the combined report (confirmed by user).
- **No Group Sections or Headings:** Never partition the combined report into group blocks or print group names in the roster.
- **No Leader Duplication:** Never permit a group leader to appear both in Tier 3 and Tier 4.
- **No Special Assistant Leader Priority in Member Section:** Assistant group leaders are placed in Tier 4 alongside regular members, ordered purely by natural badge number.
- **No Auto-Generated Badges:** Never generate or guess badge numbers.

---

## 3. Constraints

- **Single Source of Truth:** Relies on PostgreSQL records via Drizzle ORM (`people`, `designations`, `groups`, `group_memberships`).
- **Zero Mutation:** Report generation and preview must be strictly read-only; no person, designation, or group record is modified.
- **Text Preservation:** All identifier fields (`ansar_id`, `code_no`, `phone`, `badge_no_original`) remain exact strings with leading zeros intact.
- **RBAC Policy:**
  - `reports:view`: Admin, Editor, Viewer can preview report readiness and data rows.
  - Server actions enforce authenticated actor context via `requireAuth()`.
- **UI Architecture:** Mandatory shadcn/ui primitives (`Card`, `Badge`, `Alert`, `Table`, `Button`, `Tabs`, `Separator`) styled according to `ui-context.md`.

---

## 4. Approaches Considered

### Approach 1: Two-Tier Pure Domain Engine with Relational Query Service (Selected)
- **Architecture:** Pure functions in `domain/reports/*` handle sorting, numbering, and validation on plain in-memory objects. `features/reports/services/*` fetches data from PostgreSQL and feeds the domain engine.
- **Selected because:**
  - Natural badge sorting (`computeBadgeSortKey`) tokenizes numeric and non-numeric segments with zero-padding; in-memory execution is blazing fast (< 5ms for 5,000 records) and avoids brittle PostgreSQL stored functions.
  - Complete decoupling allows exhaustive unit testing without database spinning.
  - Seamlessly reusable by Phase 6 (PDF/Excel) and Phase 8 (historical snapshots).

### Approach 2: Heavy SQL / CTE-Driven Sorting Engine (Rejected)
- **Architecture:** Push the 4-tier union, hierarchy sorting, and row numbering into PostgreSQL CTEs (`UNION ALL`, `CASE WHEN`, `ROW_NUMBER()`).
- **Rejected because:**
  - Natural badge number comparison of Bengali slash notation (`১৬/২` vs `১৬/১০`) is complex in raw SQL without PL/pgSQL functions or duplicated sorting columns.
  - Duplicates sorting logic between TypeScript and database.
  - Difficult to test edge cases in unit test isolation.

---

## 5. Architectural & Domain Design

### 5.1 Data Contracts (`domain/reports/types.ts`)

```ts
export type BadgeTypeColor = "সবুজ" | "হলুদ" | "কমলা" | "লাল";

export type CombinedReportTier =
  | "deputy_head"
  | "assistant_deputy_head"
  | "group_leader"
  | "group_member";

export interface CombinedReportSourcePerson {
  id: string;
  name: string;
  ansarId: string | null;
  codeNo: string | null;
  phone: string | null;
  badgeNoOriginal: string | null;
  fatherName: string | null;
  motherName: string | null;
  designationId: string | null;
  designationCode: string | null;
  designationNameBn: string | null;
  designationCategory: string | null;
  designationPositionOrder: number | null;
  designationReportPriority: number | null;
  // Group relationship
  activeGroupLeaderOfId: string | null; // Group ID if person is an active leader
  activeMembershipGroupId: string | null; // Group ID if person is a member
  activeMembershipRole: "assistant_group_leader" | "regular_member" | null;
  status: "active" | "archived";
}

export interface CombinedReportRow {
  serialNo: number;
  serialNoBn: string;
  badgeNoOriginal: string | null;
  badgeTypeLabel: BadgeTypeColor;
  tier: CombinedReportTier;
  personId: string;
  name: string;
  ansarId: string | null;
  codeNo: string | null;
  phone: string | null;
  fatherName: string | null;
  motherName: string | null;
  designationNameBn: string | null;
  // Optional report-run fields (blank for manual signatures)
  signature: string | null;
  reportDate: string | null;
  remarks: string | null;
}

export interface ReadinessIssue {
  code:
    | "MISSING_BADGE_NUMBER"
    | "DUPLICATE_BADGE_NUMBER"
    | "UNASSIGNED_ACTIVE_PERSONNEL"
    | "MISSING_DEPUTY_HEAD"
    | "GROUP_MISSING_ASSISTANT_LEADER"
    | "INACTIVE_GROUP_LEADER";
  severity: "error" | "warning";
  messageBn: string;
  messageEn: string;
  personId?: string;
  personName?: string;
  badgeNo?: string;
  groupId?: string;
}

export interface CombinedReportReadiness {
  isReady: boolean;
  canExport: boolean;
  totalActivePersonnel: number;
  totalIncludedRows: number;
  totalUnassignedPersonnel: number;
  tierCounts: {
    deputyHead: number;
    assistantDeputyHead: number;
    groupLeader: number;
    groupMember: number;
  };
  issues: ReadinessIssue[];
}

export interface CombinedReportPayload {
  metadata: {
    eventName: string;
    divisionName: string;
    locationName: string;
    reportDate: string;
    generatedAt: string;
  };
  readiness: CombinedReportReadiness;
  rows: CombinedReportRow[];
}
```

### 5.2 Domain Modules

1. **`domain/reports/badge-type-mapper.ts`**:
   - `getBadgeTypeLabel(params)`:
     - If `designationCategory === 'deputy_head'` $\rightarrow$ `সবুজ`
     - If `designationCategory === 'assistant_deputy_head'` $\rightarrow$ `হলুদ`
     - If person is an active `group_leader` $\rightarrow$ `কমলা`
     - If person is an `assistant_group_leader` or `regular_member` $\rightarrow$ `লাল`
     - Fallback: `লাল`

2. **`domain/reports/readiness-validator.ts`**:
   - `validateCombinedReportReadiness(candidates)`:
     - Scans for missing badge numbers (`warning` or `error` depending on severity config).
     - Scans for duplicate badge numbers among included rows (`warning`).
     - Scans for active personnel who are NOT deputy, NOT assistant deputy, NOT group leader, and NOT active group members $\rightarrow$ flags as `UNASSIGNED_ACTIVE_PERSONNEL` (`warning`).
     - Checks if deputy head is present (`warning` if 0).
     - Checks for active groups without an assistant group leader (`warning`).

3. **`domain/reports/combined-engine.ts`**:
   - `buildCombinedReportRows(candidates, options)`:
     - Filters out archived personnel.
     - Separates personnel into 4 partitions:
       1. **Tier 1 (Deputy):** `designationCategory === 'deputy_head'`.
       2. **Tier 2 (Assistant Deputy):** `designationCategory === 'assistant_deputy_head'`, sorted by `positionOrder ASC`, tie-break by `computeBadgeSortKey(badgeNo)`.
       3. **Tier 3 (Group Leaders):** active leaders of active groups, sorted by `computeBadgeSortKey(badgeNo)`.
       4. **Tier 4 (Members):** active group members (assistant group leaders and regular members) belonging to active groups, excluding anyone in Tier 1, 2, or 3. Sorted globally by `computeBadgeSortKey(badgeNo)`.
     - Concatenates: `Tier 1 + Tier 2 + Tier 3 + Tier 4`.
     - Sequentially indexes rows starting at 1, converting serials to Bengali digits (`১, ২, ৩...`).
     - Returns immutable `CombinedReportRow[]`.

### 5.3 Service Layer (`features/reports/services/combined-report-service.ts`)

- `getCombinedReportData(actor)`:
  - Validates `reports:view` permission.
  - Queries active people with joined designations.
  - Queries active groups with their `leaderPersonId`.
  - Queries active group memberships.
  - Assembles unified `CombinedReportSourcePerson[]` candidates.
  - Executes `validateCombinedReportReadiness()`.
  - Executes `buildCombinedReportRows()`.
  - Returns `CombinedReportPayload`.

### 5.4 UI Preview Workbench (`app/(dashboard)/reports/combined/*`)

- Accessible Next.js page at `/reports/combined`.
- **Header:** Bengali title, breadcrumbs, "প্রতিবেদন ডেটা ইঞ্জিন ও প্রিভিউ" (Report Data Engine & Preview).
- **Summary Metrics Cards:**
  - মোট অন্তর্ভুক্ত (Total Included Rows)
  - পদবি কাঠামো (Tier Breakdown: উপ-প্রধান, সহকারী উপ-প্রধান, গ্রুপ লিডার, সদস্য)
  - স্বাস্থ্য ও প্রস্তুতি (Readiness Status: প্রস্তুত / সতর্কতা)
  - অন্তর্ভুক্তহীন কর্মী (Unassigned Personnel Warning Count)
- **Readiness Issues Panel:** Accordion or list of non-blocking warnings with direct navigation to fix records.
- **Interactive Data Table (`CombinedReportPreviewTable`):**
  - Columns: ক্র. নং, ব্যাজ নং, ধরন (with OKLCH badge color), নাম, পদবি/ভূমিকা, আইডি নং, কার্ড নং, মোবাইল নং, পিতা, মাতা.
  - Search filtering by name, badge, ID, and tier filter tabs (`সব`, `উপ-প্রধান`, `সহকারী উপ-প্রধান`, `গ্রুপ লিডার`, `গ্রুপ সদস্য`).

---

## 6. What's Left to the Builder

- Implement domain helper `enToBnDigits(num: number): string` (mapping 0-9 to ০-৯) to format Bengali continuous serials.
- Construct unit test fixtures with at least 2 assistant deputy positions, 3 groups with leaders and assistant leaders, multiple regular members with varied badge notations (`১৬/১`, `১৬/২`, `১৬/১০`, `১`, `২`, `১০`), duplicate badges, and unassigned members to prove complete adherence.
- Ensure the preview table incorporates `tabular-nums` and complies with all WCAG 2.2 AA accessibility requirements.