# Design Specification — Individual Group Report Engine and Outputs (Phase 7)

**Document ID:** `2026-11-01-phase-7-group-reports-design`  
**Phase:** Phase 7 — Individual Group Report Engine and Outputs  
**Status:** Approved  
**Date:** 2026-11-01  

---

## 1. Intent & Purpose

Implement the complete individual group reporting pipeline:
1. Pure domain engine preparing individual group rosters and multi-group collections.
2. Excel workbook generation supporting both single-group workbooks and a single consolidated workbook containing a tab for every active group.
3. Pixel-accurate PDF generation based on `format.pdf` supporting single-group PDFs and a consolidated multi-group PDF book.
4. Streaming ZIP archive bundling individual group PDFs.
5. Server-enforced authorization and accessible shadcn/ui group report preview and export interfaces.

---

## 2. Core Business Rules & Invariants

1. **Leader Exclusion Invariant:** The group leader is strictly excluded from the printed report body (not appearing as a table row, section heading, group label, or leader block).
2. **Sheet Identifier Rule:** The group leader's badge and name are used solely to construct the export identifier / Excel sheet name (e.g. badge `16/2` + name `Nazmus Sakib` $\rightarrow$ `2-nazmus_sakib`).
3. **Roster Sequence:**
   - Row 1 is strictly the group's Assistant Group Leader (`সহকারী গ্রুপ লিডার`).
   - Remaining rows are regular members sorted ascending by natural/numeric badge number (`compareBadgeNumbers`).
   - Members without badge numbers sort at the end.
4. **Serials & Badges:**
   - Report serial numbers (`ক্র. নং`) restart at 1 for each group report (`১, ২, ৩...`).
   - Continuous across pages within the same group report if >16 members.
   - Badge numbers remain strictly as manually entered; no badges are auto-generated or derived from the leader.
5. **Derived Badge Types:**
   - Assistant group leader $\rightarrow$ `লাল`.
   - Regular group member $\rightarrow$ `লাল`.
6. **Printed Body Layout (`format.pdf`):**
   - 7 primary columns with 2 nested subrows per person (identical to the official blank and combined reference formats).
   - Invocations (`ইয়া আল্লাহ্!`, `ইয়া রাহমানু!!`, `ইয়া রাহীম!!!`) and title (`বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা`) on every page.
   - Header metadata (`অনুষ্ঠানের নামঃ`, `বিভাগঃ`, `তারিখঃ`).
   - Zero group names or group leader details anywhere in the printed body.
   - Blank handwriting cells for `স্বাক্ষর` (Signature), `তারিখ` (Date), and `মন্তব্য` (Remarks).
   - Signature footer centered at bottom: `উপ-প্রধান/সহকারী উপ-প্রধান`.

---

## 3. Approaches Considered & Trade-Offs

### Approach A: Unified Server Pipeline with Single-Pass Chromium & Streaming Handlers (Selected)
- **ExcelJS Generator:** Single-group export creates `<slug>.xlsx` with 1 sheet. Consolidated export iterates all active groups, creating tabs named with collision-checked $\le 31$-char slugs (`slug`, `slug-2`).
- **Single-Pass Consolidated PDF:** Bulk PDF compiles all groups into a single HTML document where each group begins on a new page (`page-break-before: always`). Playwright renders the entire document in one Chromium pass.
- **Bulk ZIP Archive:** Server-side route using `jszip` generating individual group PDFs and streaming an in-memory zip archive.
- **Trade-offs:** Fast, zero disk churn, scalable, deterministic rendering.

### Approach B: Multi-Instance PDF Stitching & File Staging (Rejected)
- Spawns separate Chromium instances per group, saves temp files to disk, and merges them using `pdf-lib`.
- Rejected due to high process overhead, memory pressure, and container storage risks.

---

## 4. Technical Architecture & File Structure

```text
domain/
  reports/
    group-engine.ts                  # Pure group report preparation & readiness
    types.ts                         # Extended payload contracts for group reports
features/
  reports/
    generators/
      group-html-template.ts         # HTML/CSS generator for single & bulk group PDFs
      group-excel-generator.ts       # ExcelJS generator for single & multi-tab workbooks
      zip-generator.ts               # JSZip archive generator
    services/
      group-report-service.ts        # Database queries, candidate hydration, RBAC checks
    schemas/
      report-export-schema.ts        # Extended with bulk export parameters
    components/
      group-report-preview-table.tsx # TanStack/shadcn preview table for group roster
      group-readiness-card.tsx       # Readiness alerts for group reporting
      group-export-dialog.tsx        # Modal for customizing metadata and triggering downloads
app/
  (dashboard)/
    reports/
      groups/
        page.tsx                     # Directory of all groups with bulk export toolbar
        [id]/
          page.tsx                   # Dedicated group report preview workbench
  api/
    reports/
      groups/
        [id]/
          pdf/route.ts               # Single group PDF download
          xlsx/route.ts              # Single group XLSX download
        all/
          xlsx/route.ts              # Consolidated multi-tab Excel download
          pdf/route.ts               # Consolidated multi-group PDF download
          zip/route.ts               # Bulk ZIP of individual group PDFs
```

---

## 5. Excel Sheet Naming & Collision Handling

- Standard identifier: `computeGroupExportSlug(leaderBadge, leaderName, override)`.
- Constraints:
  - Max 31 characters (Excel hard limit).
  - Prohibited characters stripped: `\`, `/`, `?`, `*`, `[`, `]`, `:`.
  - Collision tracking: Map of used sheet names in workbook. If a slug already exists, append `-2`, `-3` while keeping length $\le 31$.
  - Fallback: If no leader badge or name exists, fallback to `group-<id_suffix>`.

---

## 6. Security & RBAC Enforcement

- Preview routes and actions require `reports:view` (Admin, Editor, Viewer).
- Export Route Handlers require `reports:export` (Admin, Editor, Viewer).
- Unauthenticated requests return 401 Unauthorized.
- Unauthorized roles return 403 Forbidden.

---

## 7. Reviewer Check (Self-Audit as Builder)

1. **Answered already:**
   - Do serials reset per group? Yes, starts at 1 for each group.
   - Are group leader names anywhere in the printed PDF? No, strictly excluded.
   - What happens if a group has >16 members? Continues to next page with repeating headers and continuous serials (`১৭` to `৩২`).
2. **Minor calls made:**
   - If a group has no assistant group leader assigned, readiness validator flags a non-blocking warning (`GROUP_MISSING_ASSISTANT_LEADER`), and roster starts directly with regular members.
   - For multi-group PDF, each group always starts on a fresh page (`page-break-before: always`).
3. **Theirs:** All requirements already resolved and approved in user prompt.
