# Design Document: Next.js 16 Instant Navigation & Persistent Groups Workspace

- **Date:** 2026-11-07
- **Status:** Approved (Approach 1 Selected)
- **Target:** CPDS DEX Navigation & Route Performance Overhaul

---

## 1. Intent & Context

When navigating between routes or switching groups in CPDS DEX, the application previously felt slow or exhibited visual flickers:
1. Navigations were blocked while the server completed database queries because `app/(dashboard)/layout.tsx` was marked `export const dynamic = "force-dynamic"`, and modern Next.js 16 partial prefetching was not enabled.
2. In the Group Detail Workspace (`/groups/[id]`), the `GroupLeadersSidebar` was rendered inside the dynamic page component rather than an ancestor layout, causing the entire group list to unmount, re-fetch, and reset its scroll position on every group switch (`/groups/1` $\to$ `/groups/2`).

This design specifies the implementation of Next.js 16 Instant Navigation, Partial Prerendering (PPR), and a persistent Master-Detail route layout for `/groups/[id]`.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- **Instant Click-to-Render (<16ms):** When an operator clicks a navigation link, the destination route's static shell paints instantly from the client-side router cache.
- **Persistent Groups Navigation:** When switching between groups in `/groups/[id]`, the `GroupLeadersSidebar` remains 100% mounted, keeping its scroll position, search query, and active badge highlight without re-mounting or flickering.
- **Static Chrome Preservation:** Page headers, action buttons, search bars, filter chips, and table container frames render immediately; only data rows and metric digits stream in via React 19 `<Suspense>`.
- **Zero Layout Shift (CLS):** Table geometries, column headers, and container boundaries match exactly between skeleton states and resolved data states.

### Non-Goals
- Changing the database schema or Drizzle models.
- Altering report generation algorithms or export file formats (PDF, Excel, Zip).
- Removing authentication or authorization guards (`LOCAL_OWNER` permissions).

### Anti-Goals (Strictly Banned)
- ❌ No fake spinners or full-page blank screens on route transitions.
- ❌ No disruption of keyboard accessibility or focus rings.
- ❌ No generic template skeletons that replace static headers with gray blocks.

---

## 3. Constraints

- **Framework:** Next.js 16.4.3 (App Router) on React 19.3.1.
- **Database:** Embedded in-process PostgreSQL 17 WASM (`@electric-sql/pglite`).
- **Brand Standards:** Institutional Emerald (`--primary`, `#0d7a94`), dual-cue indicators, Bengali typography (`line-height >= 1.55`, `tabular-nums`), zero AI slop.
- **Base UI Primitives:** Strict compliance with Base UI rules (`DropdownMenuLabel` in `DropdownMenuGroup`, `<Button render={<Link ... />} nativeButton={false} />`).

---

## 4. Approaches Considered

1. **Approach 1: Next.js 16 Route Group Workspace Layout & Partial Prefetching (Selected & Recommended)**
   - Wrap `/groups/[id]` in `app/(dashboard)/groups/(workspace)/layout.tsx` hosting `GroupLeadersSidebar`.
   - Enable `cacheComponents: true` and `partialPrefetching: true` in `next.config.ts`.
   - Remove layout-level `force-dynamic` from `app/(dashboard)/layout.tsx`.
   - Render page frames synchronously and stream data rows via `<Suspense>`.
   - *Rationale:* Native Next.js 16 architecture, maintains clean RESTful `/groups/[id]` URLs, preserves sidebar scroll and search state permanently.

2. **Approach 2: Search-Param Driven Single Page (`/groups?id=...`)**
   - Keep `/groups` as a single page and drive group selection via search params.
   - *Rejected:* Destroys RESTful URL hierarchy, degrades browser history ergonomics, and fights App Router conventions.

3. **Approach 3: Parallel Route Slots (`@sidebar` / `@detail`)**
   - Split `/groups` into parallel route slots.
   - *Rejected:* Introduces unnecessary complexity with `default.tsx` fallback boundaries without delivering any user-facing advantages over a clean route group layout.

---

## 5. Architectural Specification

### 5.1 Next.js 16 Performance Configuration
In `next.config.ts`:
```ts
const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // existing config...
};
```
In `app/(dashboard)/layout.tsx`:
- Remove `export const dynamic = "force-dynamic";`.
- Allow the root shell (`AppHeader`, `AppSidebar`, `TopProgressBar`) to be prerendered and cached statically.

### 5.2 Persistent Groups Workspace Layout
Directory structure:
```
app/(dashboard)/groups/
├── page.tsx                     # /groups (Directory Overview Table)
└── (workspace)/                 # Route Group (path omitted from URL)
    ├── layout.tsx               # ⭐️ PERSISTENT GROUPS WORKSPACE LAYOUT
    │   ├── <GroupLeadersSidebar groups={allGroups} />
    │   └── <div className="detail-pane">{children}</div>
    └── [id]/
        └── page.tsx             # /groups/[id] (Instant Frame + Streaming Roster)
```

In `app/(dashboard)/groups/(workspace)/layout.tsx`:
- Fetches `listGroups()` to provide `allGroups` to `GroupLeadersSidebar`.
- Because this layout sits **above** `[id]`, navigating between `/groups/1` and `/groups/2` re-renders only `{children}` (`[id]/page.tsx`).
- The `GroupLeadersSidebar` **never unmounts**, maintaining scroll position, search query, and active states.

### 5.3 Synchronous Shell & In-Page Streaming for `/groups/[id]`
In `app/(dashboard)/groups/(workspace)/[id]/page.tsx`:
- The page renders the static shell immediately:
  - Breadcrumb title setter
  - Group Header Card frame (with static action buttons: Change Leader, Download, Add Member)
  - Express Check-In bar shell
  - Group Roster Table shell with permanent column headers (ক্রমিক, নাম, পদবী, ব্যাজ নম্বর, স্থিতি, অ্যাকশন)
- The dynamic data (group details, leader information, roster rows) streams inside a `<Suspense fallback={<RosterRowsSkeleton />}>` boundary.

### 5.4 Verification with Next.js 16 `instant` Config
Add `export const instant = true;` to validated route pages to ensure build-time and development validation flags any blocking server waterfalls.

---

## 6. What's Left to the Builder

- Implement `app/(dashboard)/groups/(workspace)/layout.tsx` and move `[id]` route into the route group.
- Update `features/groups/components/group-detail-workspace.tsx` to accept the persistent layout structure (removing redundant duplicate sidebar).
- Update `next.config.ts` with `cacheComponents` and `partialPrefetching`.
- Run typechecks and the complete test suite (`vitest`, 81 files, 361 tests) to ensure zero regressions.
