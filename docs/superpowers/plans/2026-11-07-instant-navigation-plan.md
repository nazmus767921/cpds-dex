# Instant Navigation & Persistent Groups Workspace Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement Next.js 16 Instant Navigation (PPR, partial prefetching, cached App Shell) across the application and establish a persistent Master-Detail route layout for `/groups/[id]` so the group leaders list never unmounts during navigation.

**Architecture:** Wrap `/groups/[id]` inside `app/(dashboard)/groups/(workspace)/layout.tsx` hosting `GroupLeadersSidebar`, remove layout-level `force-dynamic` from `app/(dashboard)/layout.tsx`, enable `cacheComponents` and `partialPrefetching` in `next.config.ts`, and render synchronous page shells with granular `<Suspense>` boundaries for dynamic database rows.

**Tech Stack:** Next.js 16.4.3 (App Router), React 19.3.1, `@base-ui/react`, Tailwind CSS v4, PGlite, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-07-instant-navigation-design.md`

## Global Constraints

- Never break offline database operations with PGlite WASM.
- Adhere strictly to the Institutional Emerald palette (`--primary`, `#0d7a94`) and zero AI slop guidelines.
- Preserve Base UI primitive requirements (`DropdownMenuLabel` inside `DropdownMenuGroup`, `<Button render={<Link ... />} nativeButton={false} />`).
- Guarantee line-height $\ge 1.55$ and tabular-nums on all Bengali figures.

## Review Focus

1. Navigating from `/groups/1` to `/groups/2` must keep `GroupLeadersSidebar` mounted with zero scroll jumping or filter resetting.
2. The static group header frame and table column chrome in `/groups/[id]` must render immediately upon navigation.
3. Enabling `cacheComponents` and `partialPrefetching` in `next.config.ts` must pass TypeScript compilation and Vitest without runtime crashes.
4. Links across the dashboard must prefetch their App Shells without flooding the network.
5. All 81 existing test suites (361 unit & integration tests) must pass cleanly.

---

### Task 1: Next.js 16 Configuration & Dashboard Layout Shell Unblocking

**Files:**
- Modify: `next.config.ts`
- Modify: `app/(dashboard)/layout.tsx:1-15`

- [ ] **Step 1:** In `next.config.ts`, add `cacheComponents: true` and `partialPrefetching: true`.
- [ ] **Step 2:** In `app/(dashboard)/layout.tsx`, remove `export const dynamic = "force-dynamic";` to allow Next.js to prerender and cache the AppShell and navigation chrome.
- [ ] **Step 3:** Run `pnpm typecheck` to verify that Next.js 16 accepts the configuration.

---

### Task 2: Persistent Groups Workspace Route Layout

**Files:**
- Create: `app/(dashboard)/groups/(workspace)/layout.tsx`
- Move/Modify: `app/(dashboard)/groups/[id]/page.tsx` $\to$ `app/(dashboard)/groups/(workspace)/[id]/page.tsx`
- Modify: `features/groups/components/group-detail-workspace.tsx:88-100`
- Test: `tests/features/groups/group-workspace-layout.test.tsx`

- [ ] **Step 1:** Create `app/(dashboard)/groups/(workspace)/layout.tsx` as an async layout that loads `listGroups()` and renders `GroupLeadersSidebar` alongside `{children}`.
- [ ] **Step 2:** Relocate `app/(dashboard)/groups/[id]/page.tsx` into `app/(dashboard)/groups/(workspace)/[id]/page.tsx`.
- [ ] **Step 3:** In `features/groups/components/group-detail-workspace.tsx`, remove the nested internal `GroupLeadersSidebar` so it doesn't duplicate the outer persistent layout sidebar.
- [ ] **Step 4:** Write a Vitest component test in `tests/features/groups/group-workspace-layout.test.tsx` verifying the layout structure and sidebar presence.
- [ ] **Step 5:** Run `pnpm test tests/features/groups/group-workspace-layout.test.tsx` and ensure it passes.

---

### Task 3: Granular Streaming Shell for Group Detail Workspace

**Files:**
- Modify: `app/(dashboard)/groups/(workspace)/[id]/page.tsx`
- Test: `tests/features/groups/group-actions.test.ts`

- [ ] **Step 1:** Refactor `[id]/page.tsx` to render the static shell (Breadcrumb, GroupHeaderCard frame, ExpressCheckinBar, Table chrome) immediately, wrapping the roster data in `<Suspense>`.
- [ ] **Step 2:** Add `export const instant = true;` to `[id]/page.tsx` to validate instant navigation.
- [ ] **Step 3:** Run `pnpm test tests/features/groups/` to ensure all group tests pass.

---

### Task 4: Full App Verification, Test Suite & Progress Tracking

**Files:**
- Modify: `progress-tracker.md`

- [ ] **Step 1:** Run `pnpm typecheck` to ensure zero compilation or type errors.
- [ ] **Step 2:** Run `pnpm test` across all 81 test files to confirm 100% test passing.
- [ ] **Step 3:** Refresh the trail index via `trail build`.
- [ ] **Step 4:** Update `progress-tracker.md` to document the completed Next.js 16 Instant Navigation & Persistent Groups Workspace milestone.
