---
name: sleek-nav-animation
description: Use when building, redesigning, or debugging sliding active-background navigation, sidebar lists, tab bars, segmented controls, or list-selection animations — especially when active pills clip across dividers, icons or text flash the wrong color before the pill lands, or sidebar collapse causes horizontal scrollbar jitter.
---

# Sleek Navigation & Sliding Pill Animation

Build a continuous, zero-flash, solid sliding background pill for sidebars, tab bars, scrollable lists, and segmented controls.

## Bundled Drop-In Assets

Copy these ready-to-use files from this skill's `assets/` folder into a new project:

| Bundled File | Copy To | Purpose |
| --- | --- | --- |
| `assets/motion.ts` | `lib/motion.ts` | Shared spring & easing constants (`SPRING_GLIDE`, `SPRING_HOVER`, `EXIT_SUBTLE`, `MACOS_EASE`). |
| `assets/sliding-highlight.tsx` | `components/ui/sliding-highlight.tsx` | `useSlidingIndicator` hook (rect measuring, optimistic click, `settledActiveKey`) + `SlidingPill` persistent `motion.div`. |
| `assets/motion-provider.tsx` | `components/motion-provider.tsx` | Root `<MotionConfig reducedMotion="user">` wrapper. |

### External Requirements in Target Project
- **Package:** `motion` (imported via `motion/react`) — e.g. `bun add motion` or `npm install motion`.
- **Class helper:** `@/lib/utils` exporting `cn(...)` (e.g. from `cn` or `clsx` + `tailwind-merge`).
- **Styling:** Tailwind CSS (uses numeric `delay-120`, `duration-150`, `duration-250`, and semantic tokens like `bg-primary`, `text-primary-foreground`, `bg-muted` — map these to the target project's theme tokens if they differ).
- **Root wrapper:** Wrap the app layout with `<MotionProvider>` so `prefers-reduced-motion` is honored globally.

## Minimal Usage Example

```tsx
const {
  setContainer,
  activeKey,
  settledActiveKey,
  activeRect,
  hoverRect,
  hasPositionedActive,
  hasPositionedHover,
  clearHover,
  getItemProps,
} = useSlidingIndicator<string>(currentHref, [collapsed]);

<div ref={setContainer} className="relative space-y-1" onPointerLeave={clearHover}>
  <AnimatePresence>
    {hoverRect && (
      <SlidingPill
        rect={hoverRect}
        ready={hasPositionedHover}
        transition={SPRING_HOVER}
        className="rounded-md bg-muted/70"
      />
    )}
  </AnimatePresence>
  <SlidingPill
    rect={activeRect}
    ready={hasPositionedActive}
    transition={SPRING_GLIDE}
    className="rounded-md bg-primary"
  />
  {items.map((item) => {
    const isActive = activeKey === item.href;
    const isIconFilled = settledActiveKey === item.href;
    return (
      <Link
        key={item.href}
        href={item.href}
        {...getItemProps(item.href)}
        className={cn(
          "relative z-10 flex items-center gap-2 rounded-md px-3 h-9 transition-colors",
          isActive
            ? "text-primary-foreground duration-150 delay-120"
            : "text-foreground/80 hover:text-foreground duration-150 delay-0"
        )}
      >
        <item.Icon filled={isIconFilled} className="size-4" />
        <span>{item.label}</span>
      </Link>
    );
  })}
</div>
```

## Core Pattern: One Persistent Measured Pill (Not Per-Item `layoutId`)

Per-item `motion.span layoutId` pills often clip inside `overflow-hidden` links, teleport across section dividers, or fail to glide smoothly during optimistic route changes. Instead, render **one persistent `motion.div`** inside a shared `relative` container and measure the target item's exact rect relative to that container:

```ts
function measureRelativeRect(container: HTMLElement | null, target: HTMLElement | null) {
  if (!container || !target) return null;
  const c = container.getBoundingClientRect();
  const t = target.getBoundingClientRect();
  if (t.width === 0 && t.height === 0) return null;
  return {
    x: t.left - c.left + container.scrollLeft,
    y: t.top - c.top + container.scrollTop,
    width: t.width,
    height: t.height,
  };
}
```

### Key Architectural Rules
1. **Locate targets with `data-sliding-key` (never pass item refs from render).** Query `container.querySelector('[data-sliding-key="' + CSS.escape(key) + '"]')` inside `useLayoutEffect` and `ResizeObserver`. This avoids ref-map bugs when lists filter or remount and satisfies React Compiler (`react-hooks/refs`).
2. **Never return a `RefObject` or property ending in `Ref` inside the same object as state values.** Use a React `useState` callback setter named `setContainer` (not `containerRef`) and destructure it at the call site. Passing `ref={obj.prop}` causes React Compiler's `react-hooks/refs` rule to taint the entire object.
3. **Layer strictly:** Sliding pill(s) live at `z-0` with `pointer-events-none absolute top-0 left-0`; every item, icon, label, and divider sits at `relative z-10`.
4. **Separate hover pill from active pill.** Keep a lighter muted hover pill behind the pointer (`SPRING_HOVER`) and the bold solid active pill (`bg-primary`, white text/icon) on its own layer (`SPRING_GLIDE`). Hide the hover pill when hovering the already-active item.
5. **Optimistic active state on click.** In App Router / async navigation frameworks, update an `optimisticKey` immediately on click so the pill begins traveling without waiting for the route transition to finish, then clear `optimisticKey` whenever the authoritative `activeKey` changes.
6. **Respect `prefers-reduced-motion`.** Wrap the app with `<MotionConfig reducedMotion="user">` and add `motion-reduce:transition-none` on CSS-driven tab indicators.

## Easing & Timing Recipe

| Element | Transition / Curve | Why |
| --- | --- | --- |
| **Active sliding pill** (`SPRING_GLIDE`) | `{ type: "spring", visualDuration: 0.32, bounce: 0 }` | Noticeable, fluid sweep across middle items with zero overshoot. |
| **Hover gliding pill** (`SPRING_HOVER`) | `{ type: "spring", visualDuration: 0.18, bounce: 0 }` | Crisp, fast pointer tracking that stays calmer than the active pill. |
| **Hover pill exit** | `{ duration: 0.15, ease: [0.2, 0, 0, 1] }` | Soft, unobtrusive fade when pointer leaves the container. |
| **First mount (`null → rect`)** | `{ duration: 0 }` | Prevents the pill from flying in from `(0, 0)` on page load. |
| **Container resize (same `activeKey`)** | `{ duration: 0 }` | Keeps pill width locked 1:1 with sidebar collapse/expand frames. |
| **Active text color** | `transition-colors duration-150 delay-120` (on enter) / `duration-150 delay-0` (on leave) | Waits until the pill arrives underneath so white text never flashes on a light background. |
| **Active filled icon (`filled={...}`)** | `settledActiveKey` delayed `160ms` on switch; instant clear on leave; instant match on initial load | Prevents an outlined icon from swapping to a **dark filled** icon before the solid pill arrives. |
| **CSS-driven TabsIndicator** | `transition-[transform,width,height,top] duration-300 ease-[cubic-bezier(0.2,0,0,1)]` | Animates both position **and** size so variable-width tabs never snap. |
| **Collapsible sidebar + labels** | Match `<aside>` width, label, and brand transitions to the same duration & curve (e.g. `duration-250 ease-(--ease-macos)`) | Eliminates timing drift during collapse/expand. |

## Common Failure Modes & Fixes

### 1. Black/dark icon flash when clicking a nav item (light mode)
- **Cause:** `filled={isActive}` flips the SVG from outline to solid fill at `t = 0ms`, while the color transition is still dark waiting for the pill to arrive.
- **Fix:** Expose a `settledActiveKey` from the hook:
  - Initial mount (`prevActiveRectRef.current === null`): set immediately to `effectiveActiveKey`.
  - Switch (`effectiveActiveKey !== settledActiveKey`): clear to `null` immediately (previous icon reverts to outline as pill leaves), then `setTimeout(() => setSettledActiveKey(effectiveActiveKey), 160)`.
  - Bind `<Icon filled={settledActiveKey === key} />`.

### 2. Text flashes white on light background before pill lands
- **Cause:** Active text switches to `text-primary-foreground` immediately at `t = 0ms` while the pill is mid-flight.
- **Fix:** Apply `duration-150 delay-120` when active and `duration-150 delay-0` when inactive on labels, badges, counts, and icons.

### 3. Horizontal scrollbar appears briefly during sidebar collapse/expand
- **Cause:** Two compounding issues:
  1. `overflow-y-auto` without `overflow-x-hidden` makes CSS compute `overflow-x: auto`.
  2. The pill resizes its `width` with a `320ms` spring while `<aside>` shrinks in `250ms` CSS, briefly overflowing the container.
- **Fix:**
  1. Always pair `overflow-y-auto overflow-x-hidden` on nav scroll wrappers.
  2. Track `prevMeasuredActiveKeyRef`. Set `ready = hadPrev && next !== null && keyChanged` so `ResizeObserver` updates on the **same** active key snap width instantaneously (`duration: 0`) frame-by-frame with the sidebar.

### 4. Pill clips when crossing section dividers
- **Cause:** Pill rendered inside `<Link className="overflow-hidden">` or inside separate `<LayoutGroup>` / `<nav>` containers.
- **Fix:** Hoist the single `<SlidingPill>` into the outer shared `relative` container above all sections and dividers.

### 5. Contrast on KPI strips or semantic-colored counts
- **Cause:** Solid `bg-primary` pill behind red/amber/green semantic numbers ruins readability.
- **Fix:** Use `bg-muted/55 border-b-2 border-primary` for the sliding indicator on semantic KPI filter strips; reserve solid `bg-primary` + `text-primary-foreground` for nav links, tabs (`default`), and segmented controls.

## Verification Checklist
- Clicking from item 1 to item 5 slides one uninterrupted pill behind items 2, 3, and 4 (and any divider in between).
- Clicked item stays **outlined + dark ink** until the pill arrives (~120–160ms), then fills white cleanly.
- Hovering inactive items glides a softer background pill independently; moving off the list fades it out.
- Collapsing/expanding the sidebar produces **zero** horizontal scrollbar and perfectly synced label/pill motion.
- First page load renders the pill directly on the active item with no fly-in from `(0, 0)`.
- `prefers-reduced-motion: reduce` disables sliding transitions cleanly.
