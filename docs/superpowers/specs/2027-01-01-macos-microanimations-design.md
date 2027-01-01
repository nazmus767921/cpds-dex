# Native macOS-Style Micro-Animations Design Spec (CPDS DEX)

**Date:** 2027-01-01  
**Status:** Draft (awaiting approval)  
**Branch:** `desktop`  
**Selected Approach:** Approach B — Hybrid Interruptible CSS Base + Selective `motion/react` Springs

---

## 1. Intent & Why

CPDS DEX is an Electron-packaged desktop administrative system for daily personnel management, group allocation, and official reporting. Its visual language is solid matte, high-density, and institutional (`ui-context.md`), but its motion layer currently mixes static swaps with non-interruptible `tw-animate-css` keyframe animations (`animate-in` / `animate-out`).

Native macOS apps feel cohesive and responsive because their motion is **physical, interruptible, critically damped (zero bounce), and quiet**:
- Opening/dismissing overlays reverses smoothly mid-flight instead of snapping.
- Selection indicators glide between navigation items to preserve spatial context.
- State-changing icons morph cleanly instead of popping abruptly.
- Tactile controls give subtle physical press feedback without slowing down keyboard or mouse workflows.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
1. Establish one centralized, reduced-motion-safe motion foundation (`lib/motion.ts` + `MotionProvider` with `<MotionConfig reducedMotion="user">`).
2. Make all core floating overlays (`Dialog`, `AlertDialog`, `DropdownMenu`, `Popover`, `Tooltip`, `Sheet`, `CommandPalette`) **interruptible** using Base UI `data-starting-style` / `data-ending-style` transitions with calibrated macOS deceleration curves.
3. Add **shared-layout spring glides** (`layoutId`) for active navigation indicators in `AppSidebar` and `GroupLeadersNavContent`, plus a calibrated macOS CSS width/label transition when collapsing/expanding the desktop sidebar rail (`w-56` ↔ `w-16`).
4. Add **contextual icon morphs** (`scale 0.25 -> 1`, `opacity 0 -> 1`, `blur 4px -> 0px`, zero-bounce spring `visualDuration: 0.3, bounce: 0`) via a reusable `<MorphIcon>` helper for existing state-changing icons (theme switcher, sidebar collapse icon, `Copy ↔ Check` and `Loader2 ↔ Pencil` in `PersonPanel`).
5. Standardize **tactile press feedback** (`scale(0.96)`) on `Button` with an opt-out `static?: boolean` prop for dense table triggers or cases where press motion would be distracting.
6. Add **spring enter/exit (`AnimatePresence`)** for floating contextual toolbars (e.g., the People Directory floating bulk-selection bar) and smooth contextual transitions in `PersonPanel`.

### Non-Goals
- Route-level page transitions or view transitions across Next.js App Router pages.
- Staggered entrance animations on dashboard cards or KPI counters.
- Animated KPI number roll-ups or decorative sparklines.
- Animated table row insertions/removals inside virtualized tables (`@tanstack/react-virtual`) or drag-and-drop lists (`@dnd-kit`).

### Anti-Goals (Failure Conditions)
- Any sluggishness or delay added to high-frequency daily operations (inline table cell editing, typing, keyboard shortcuts, row hover).
- Any bouncy/cartoonish overshoot (`bounce > 0` on springs).
- Any `transition: all` or layout-thrashing animations on `width`/`height` of large subtrees.
- Any violation of `ui-context.md` (no glassmorphism/blur surfaces, no resting card shadows, no color-alone cues).
- Any animation running when `prefers-reduced-motion: reduce` is active.
- Any first-load mount animation firing on elements that are already in their default state (`initial={false}` on `AnimatePresence`).

---

## 3. Constraints

- **Stack:** Next.js 16 App Router, React 19, Tailwind CSS v4, `@base-ui/react` (`^1.9.0`), `motion` (`^14.9.1`, already installed in `package.json`), `lucide-react`.
- **UI Primitives:** All primitives remain shadcn/ui + Base UI (`components/ui/*`). Preserve Base UI rules (`DropdownMenuLabel` inside `DropdownMenuGroup`, `Button` link rendering via `render={<Link ... />} nativeButton={false}`).
- **Reduced Motion:** Both CSS (`app/globals.css` `@media (prefers-reduced-motion: reduce)`) and JS (`<MotionConfig reducedMotion="user">`) must honor OS reduced-motion settings automatically.
- **Performance:** Only animate GPU-composited properties (`transform`, `opacity`, `filter`) except where explicitly transitioning small chrome dimensions (e.g., sidebar rail width `w-56` ↔ `w-16`, which is an infrequent user-triggered toggle). Never use `transition: all`.

---

## 4. Approaches Considered

| Approach | Summary | Trade-offs | Decision |
|---|---|---|---|
| **A. Pure CSS + Base UI Physics** | Upgrade Base UI overlays to `starting-style`/`ending-style` CSS transitions, button `scale(0.96)`, CSS icon cross-fades. | Zero JS overhead, but no shared-layout sidebar glides or true spring physics for floating surfaces. | Dropped |
| **B. Hybrid — Interruptible CSS Base + Selective `motion/react` Springs** | Interruptible CSS for high-frequency controls & Base UI overlays; `motion/react` springs for shared-layout indicators, icon morphs, and floating bars/drawers. | Small shared motion module (`lib/motion.ts`), uses already-installed `motion`, preserves zero-lag table ergonomics. | **Selected** |
| **C. Full Motion Suite** | Approach B plus route transitions, staggered dashboard reveals, animated KPI roll-ups, and animated list rows. | High visual noise for repeat operators; risks clashing with `@tanstack/react-virtual` and `@dnd-kit`. | Dropped |

---

## 5. Detailed Design

### 5.1 Motion Foundation (`lib/motion.ts` & `components/motion-provider.tsx`)
Create `lib/motion.ts` exporting calibrated, zero-bounce macOS motion presets:
- `MACOS_EASE`: `[0.2, 0, 0, 1]` (crisp Apple-style deceleration curve for CSS & Motion tweens).
- `SPRING_SNAPPY`: `{ type: "spring", visualDuration: 0.25, bounce: 0 }` — shared-layout nav highlights, floating toolbars.
- `SPRING_SMOOTH`: `{ type: "spring", visualDuration: 0.3, bounce: 0 }` — contextual icon morphs, panel/drawer transitions.
- `EXIT_SUBTLE`: `{ duration: 0.15, ease: [0.2, 0, 0, 1] }` — exits are always shorter and softer than enters.

Create `components/motion-provider.tsx` (`"use client"`) wrapping children in `<MotionConfig reducedMotion="user">`, mounted in `app/layout.tsx` inside `<ThemeProvider>` / `<LanguageProvider>`.

Also define CSS custom properties in `app/globals.css` (`:root`) for consistent CSS curves:
- `--ease-macos: cubic-bezier(0.2, 0, 0, 1);`
- `--ease-macos-out: cubic-bezier(0.16, 1, 0.3, 1);`

### 5.2 Interruptible Base UI Overlays (`components/ui/*`)
Replace `tw-animate-css` keyframe classes (`data-open:animate-in`, `data-closed:animate-out`, `zoom-in-95`, `slide-in-from-*`) with interruptible CSS transitions driven by Base UI's `data-starting-style` and `data-ending-style` attributes:
- **`DialogOverlay` & `AlertDialogOverlay`:** `transition-opacity duration-200 ease-(--ease-macos) data-starting-style:opacity-0 data-ending-style:opacity-0`
- **`DialogContent` & `AlertDialogContent`:** `transition-[transform,opacity] duration-200 ease-(--ease-macos) data-starting-style:opacity-0 data-starting-style:scale-[0.97] data-ending-style:opacity-0 data-ending-style:scale-[0.97] data-ending-style:duration-150`
- **`DropdownMenuContent`, `DropdownMenuSubContent`, `PopoverContent`:** `transition-[transform,opacity] duration-150 ease-(--ease-macos) origin-(--transform-origin) data-starting-style:opacity-0 data-starting-style:scale-[0.96] data-ending-style:opacity-0 data-ending-style:scale-[0.96]` plus subtle `2px–4px` directional offset per `data-[side=*]`.
- **`TooltipContent`:** `transition-[transform,opacity] duration-120 ease-(--ease-macos) origin-(--transform-origin) data-starting-style:opacity-0 data-starting-style:scale-[0.96] data-ending-style:opacity-0 data-ending-style:scale-[0.96]`.
- **`SheetContent`:** Already uses `data-starting-style` / `data-ending-style` — tune timing curve to `ease-(--ease-macos)` (`duration-220` enter, `duration-160` exit) for a crisp macOS drawer glide.

### 5.3 Tactile Controls (`components/ui/button.tsx`)
- Replace `transition-all` (if present) with explicit property transitions: `transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-(--ease-macos)`.
- Standardize press scale to `active:not-disabled:scale-[0.96]` (updating from `0.98` where used, strictly `>= 0.95`).
- Add `static?: boolean` prop to `Button` so dense table action buttons or inline triggers can opt out of press scaling when motion would be distracting.

### 5.4 Shared-Layout Navigation & Sidebar Physics
- **`AppSidebar` (`components/layout/app-sidebar.tsx`):**
  - Render the active nav item's background highlight and left accent bar (`before:w-1 before:bg-primary`) as a `<motion.span layoutId="app-sidebar-active-pill" transition={SPRING_SNAPPY} />` inside the active `<Link>` (scoped per desktop vs. mobile drawer via distinct `layoutId`s so they never cross-fly).
  - Keep text/icon on `relative z-10` so the pill glides cleanly underneath.
  - Keep existing expanded/collapsed width (`w-56` ↔ `w-16`, preserving current table horizontal budget) and smooth the container width transition with pure CSS `transition-[width] duration-250 ease-(--ease-macos)` plus subtle opacity fade on labels when expanding/collapsing. *(Design call: pure CSS avoids per-frame JS layout recalculation on the outer shell and keeps `AppSidebarFallback` in sync.)*
- **`GroupLeadersNavContent` (`features/groups/components/group-leaders-nav.tsx`):**
  - Render the active group item's highlight with `<motion.span layoutId="group-leaders-active-pill" transition={SPRING_SNAPPY} />` inside `<LayoutGroup id="group-leaders-nav">` so switching between groups glides cleanly.

### 5.5 Reusable Contextual Icon Morph (`components/ui/morph-icon.tsx`)
Create a small, reusable `<MorphIcon iconKey={...} className={...}>{icon}</MorphIcon>` component using `<AnimatePresence initial={false} mode="popLayout">` and `<motion.span>`:
- `initial={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}`
- `animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}`
- `exit={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}`
- `transition={SPRING_SMOOTH}` (`type: "spring", visualDuration: 0.3, bounce: 0`)

Apply `<MorphIcon>` to existing state-changing icons (purely presentational — no new state or timers):
1. Theme toggle in `AppHeader` (`Sun` ↔ `Moon`).
2. Sidebar collapse toggle in `AppHeader` (`PanelLeftClose` ↔ `PanelLeftOpen`).
3. Copy and saving states in `PersonPanel` (`Copy` ↔ `Check` on `copiedKey`, and `Loader2` ↔ `Pencil` on `isPending`). *(Design call: keep save confirmation on the existing Sonner toast rather than adding transient per-field check timers.)*

### 5.6 Floating Contextual Surfaces & Panels
- **People Directory Floating Bulk-Action Bar (`features/people/components/people-directory-client.tsx`):**
  - Wrap the conditional floating bulk-selection bar in `<AnimatePresence>` with a `<motion.div>` that enters from `y: 12, opacity: 0, scale: 0.98` with `SPRING_SNAPPY` and exits softly to `y: 8, opacity: 0, scale: 0.98` with `EXIT_SUBTLE`.
- **Command Palette (`components/layout/command-palette.tsx`):**
  - Inherits the upgraded interruptible `DialogContent` transition automatically; ensure result state changes stay instant (zero stagger on keystrokes).
- **PersonPanel (`features/people/components/person-panel.tsx`):**
  - Inherits the upgraded `SheetContent` macOS glide; use `<MorphIcon>` for existing `Copy ↔ Check` and `Loader2 ↔ Pencil` states inside `DossierInlineField` / `DossierBadgeInlineField`.

---

## 6. What's Left to the Builder & Verification

### Builder Discretion
- Exact `data-[side=*]` micro-offsets (`2px` vs `4px`) on `DropdownMenu`, `Popover`, and `Tooltip` so they feel anchored to their trigger without drifting.
- Wrapping `AppSidebar` and `GroupLeadersNavContent` in `<LayoutGroup>` with unique IDs to prevent `layoutId` collisions when both sidebars are mounted simultaneously.
- Checking `components/ui/button.tsx` callers for any dense table cell buttons that should pass `static`.

### Verification Plan
1. `bun run typecheck` — zero TypeScript errors.
2. `bun run test` — all existing Vitest unit tests pass (including any UI/component tests).
3. `trail build` — refresh `.trail/cache/` after code changes.
4. Manual / browser check:
   - Rapidly open/close `Dialog`, `DropdownMenu`, `Popover`, `Tooltip`, and `CommandPalette` to confirm interruptibility (no snap/restart).
   - Switch sidebar routes and group-leader nav items to confirm smooth `layoutId` glide without first-load flicker.
   - Toggle theme, collapse sidebar, select multiple people rows to trigger floating bulk bar, and test reduced-motion (`prefers-reduced-motion: reduce`) to verify all motion collapses cleanly while static cues remain intact.
5. Update `ui-context.md` and `progress-tracker.md` to document the new motion tokens and conventions.
