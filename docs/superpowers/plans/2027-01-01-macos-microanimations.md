# Native macOS-Style Micro-Animations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring quiet, interruptible, zero-bounce native macOS micro-animations to CPDS DEX's shell, overlays, tactile controls, icon swaps, and floating toolbars without slowing down high-density tables or violating reduced-motion accessibility.

**Architecture:** Use interruptible CSS transitions driven by Base UI `data-starting-style` / `data-ending-style` attributes and calibrated `--ease-macos` curves for all floating overlays and high-frequency controls; layer selective `motion/react` springs (under a root `<MotionConfig reducedMotion="user">`) for shared-layout navigation indicators (`layoutId`), contextual icon morphs (`<MorphIcon>`), and spring enter/exit on floating action bars.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind CSS v4, `@base-ui/react`, `motion` (`^14.9.1`, `motion/react`), `lucide-react`, Vitest (`node` environment).

**Spec:** `docs/superpowers/specs/2027-01-01-macos-microanimations-design.md`

## Global Constraints

- Honor `prefers-reduced-motion: reduce` globally in both CSS (`app/globals.css`) and JS (`<MotionConfig reducedMotion="user">`).
- All springs must be critically damped (`bounce: 0`); never use bouncy overshoot (`bounce > 0`).
- Never use `transition-all` / `transition: all`; always declare explicit transition properties.
- Never animate virtualized table rows, inline cell editing (`h-7`), or keystroke-level interactions.
- Preserve all `ui-context.md` brand invariants: solid matte surfaces (no backdrop blur/glassmorphism), zero resting card shadows, existing desktop sidebar width `w-56 ↔ w-16`, and Base UI rules (`DropdownMenuLabel` inside `DropdownMenuGroup`, `Button` link rendering via `render={<Link ... />} nativeButton={false}`).
- Use `initial={false}` on `AnimatePresence` for elements that are already in their default state on first page load.
- Run `trail build` after code modifications and report token savings if `trail` is used.

## Review Focus

- **Reduced-motion safety:** Every spring/CSS preset must collapse cleanly when `prefers-reduced-motion: reduce` is enabled (pinned by Task 1 test asserting `MotionProvider` passes `reducedMotion="user"` and `globals.css` contains the reduced-motion media rule).
- **Zero-bounce invariant:** No spring config in `lib/motion.ts` may specify `bounce !== 0` (pinned by Task 1 unit test).
- **Interruptible overlays (no lingering `animate-in` / `animate-out` keyframes):** Replacing `tw-animate-css` keyframes with `data-starting-style` / `data-ending-style` across all 6 overlay primitives must not leave mixed keyframe + transition classes behind (pinned by Task 2 static/render test).
- **`Button` `static` prop & `as`/link compatibility:** Adding `static?: boolean` to `Button` must suppress `scale-[0.96]` without leaking a raw `static` DOM attribute onto `<button>` or breaking `render={<Link ... />} nativeButton={false}` (pinned by Task 2 test).
- **`layoutId` collision prevention:** Mounting `AppSidebar` (desktop + mobile drawer) alongside `GroupLeadersNavContent` must never share a `layoutId` across separate nav trees, and `<MorphIcon>` must set `initial={false}` so icons don't blur-in on initial SSR/mount (pinned by Task 3 and Task 4 verification).

---

### Task 1: Motion Foundation & CSS Easing Tokens

**Files:**
- Create: `lib/motion.ts`
- Create: `components/motion-provider.tsx`
- Modify: `app/globals.css:7-55` (`:root` CSS tokens)
- Modify: `app/layout.tsx:51-85` (mount `<MotionProvider>`)
- Test: `tests/motion-tokens.test.ts`

**Interfaces:**
- Consumes: `motion/react` (`MotionConfig`, `Transition`)
- Produces:
  - `lib/motion.ts`:
    - `export const MACOS_EASE: readonly [number, number, number, number]` (`[0.2, 0, 0, 1]`)
    - `export const SPRING_SNAPPY: Transition` (`{ type: "spring", visualDuration: 0.25, bounce: 0 }`)
    - `export const SPRING_SMOOTH: Transition` (`{ type: "spring", visualDuration: 0.3, bounce: 0 }`)
    - `export const EXIT_SUBTLE: Transition` (`{ duration: 0.15, ease: [0.2, 0, 0, 1] }`)
    - `export const ICON_MORPH_VARIANTS` (`initial`/`animate`/`exit` with `opacity: 0 -> 1`, `scale: 0.25 -> 1`, `filter: "blur(4px)" -> "blur(0px)"`)
  - `components/motion-provider.tsx`:
    - `export function MotionProvider({ children }: { children: React.ReactNode }): React.JSX.Element`
  - `app/globals.css`:
    - `--ease-macos: cubic-bezier(0.2, 0, 0, 1);`
    - `--ease-macos-out: cubic-bezier(0.16, 1, 0.3, 1);`

- [ ] **Step 1: Write the failing test**

Create `tests/motion-tokens.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  EXIT_SUBTLE,
  ICON_MORPH_VARIANTS,
  MACOS_EASE,
  SPRING_SMOOTH,
  SPRING_SNAPPY,
} from "@/lib/motion";

describe("motion tokens and reduced-motion foundation", () => {
  it("exports critically damped (zero-bounce) macOS spring presets", () => {
    expect(MACOS_EASE).toEqual([0.2, 0, 0, 1]);
    expect(SPRING_SNAPPY).toMatchObject({
      type: "spring",
      visualDuration: 0.25,
      bounce: 0,
    });
    expect(SPRING_SMOOTH).toMatchObject({
      type: "spring",
      visualDuration: 0.3,
      bounce: 0,
    });
    expect(EXIT_SUBTLE).toMatchObject({
      duration: 0.15,
      ease: [0.2, 0, 0, 1],
    });
  });

  it("pins exact contextual icon morph values", () => {
    expect(ICON_MORPH_VARIANTS.initial).toEqual({
      opacity: 0,
      scale: 0.25,
      filter: "blur(4px)",
    });
    expect(ICON_MORPH_VARIANTS.animate).toEqual({
      opacity: 1,
      scale: 1,
      filter: "blur(0px)",
    });
    expect(ICON_MORPH_VARIANTS.exit).toEqual({
      opacity: 0,
      scale: 0.25,
      filter: "blur(4px)",
    });
  });

  it("defines --ease-macos tokens and reduced-motion rule in globals.css", () => {
    const css = readFileSync(path.resolve("app/globals.css"), "utf8");
    expect(css).toContain("--ease-macos: cubic-bezier(0.2, 0, 0, 1);");
    expect(css).toContain("--ease-macos-out: cubic-bezier(0.16, 1, 0.3, 1);");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
  });

  it("mounts MotionProvider with reducedMotion='user' in app/layout.tsx", () => {
    const providerSrc = readFileSync(
      path.resolve("components/motion-provider.tsx"),
      "utf8"
    );
    const layoutSrc = readFileSync(path.resolve("app/layout.tsx"), "utf8");
    expect(providerSrc).toContain('reducedMotion="user"');
    expect(layoutSrc).toContain("MotionProvider");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run test -- tests/motion-tokens.test.ts`
Expected: FAIL because `@/lib/motion` does not exist yet.

- [ ] **Step 3: Implement `lib/motion.ts`, `components/motion-provider.tsx`, CSS tokens, and root layout mount**

1. Create `lib/motion.ts` exporting `MACOS_EASE`, `SPRING_SNAPPY`, `SPRING_SMOOTH`, `EXIT_SUBTLE`, and `ICON_MORPH_VARIANTS` with the exact values above (typed with `Transition` from `"motion/react"`).
2. Create `components/motion-provider.tsx` (`"use client"`) wrapping `children` in `<MotionConfig reducedMotion="user">{children}</MotionConfig>`.
3. Add `--ease-macos: cubic-bezier(0.2, 0, 0, 1);` and `--ease-macos-out: cubic-bezier(0.16, 1, 0.3, 1);` under `:root` in `app/globals.css`.
4. Wrap `<TooltipProvider>` (inside `<LanguageProvider>`) with `<MotionProvider>` in `app/layout.tsx`.

- [ ] **Step 4: Run test and typecheck to verify they pass**

Run: `bun run test -- tests/motion-tokens.test.ts && bun run typecheck`
Expected: PASS (4/4 tests, 0 TypeScript errors).

- [ ] **Step 5: Commit**

```bash
git add lib/motion.ts components/motion-provider.tsx app/globals.css app/layout.tsx tests/motion-tokens.test.ts
git commit -m "feat(motion): add macOS motion tokens, CSS easing variables, and MotionProvider"
```

---

### Task 2: Interruptible Base UI Overlays & Tactile `Button` `static` Prop

**Files:**
- Modify: `components/ui/dialog.tsx:26-60`
- Modify: `components/ui/alert-dialog.tsx:25-60`
- Modify: `components/ui/dropdown-menu.tsx:20-52`, `129-151`
- Modify: `components/ui/popover.tsx:16-48`
- Modify: `components/ui/tooltip.tsx:27-60`
- Modify: `components/ui/sheet.tsx:27-62`
- Modify: `components/ui/button.tsx:5-55`
- Test: `tests/ui-motion-primitives.test.tsx`

**Interfaces:**
- Consumes: `--ease-macos` CSS token from Task 1 (`ease-(--ease-macos)` in Tailwind v4)
- Produces:
  - `Button`: adds `static?: boolean` prop (default `false`); when `static` is `true`, omits `motion-safe:enabled:active:not-aria-[haspopup]:scale-[0.96]` and does not forward `static` to DOM.
  - `DialogOverlay`, `DialogContent`, `AlertDialogOverlay`, `AlertDialogContent`, `DropdownMenuContent`, `DropdownMenuSubContent`, `PopoverContent`, `TooltipContent`, `SheetOverlay`, `SheetContent`: all use interruptible `transition-*` + `data-starting-style:*` / `data-ending-style:*` with `ease-(--ease-macos)` and zero `animate-in` / `animate-out` keyframe classes.

- [ ] **Step 1: Write the failing test**

Create `tests/ui-motion-primitives.test.tsx`:
```tsx
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Button } from "@/components/ui/button";

describe("UI motion primitives", () => {
  it("supports static prop on Button without leaking attribute to DOM", () => {
    const tactileHtml = renderToStaticMarkup(<Button>Save</Button>);
    const staticHtml = renderToStaticMarkup(<Button static>Save</Button>);

    expect(tactileHtml).toContain("scale-[0.96]");
    expect(staticHtml).not.toContain("scale-[0.96]");
    expect(staticHtml).not.toContain("static=");
  });

  it("uses interruptible starting-style/ending-style transitions on all overlay primitives", () => {
    const overlayFiles = [
      "components/ui/dialog.tsx",
      "components/ui/alert-dialog.tsx",
      "components/ui/dropdown-menu.tsx",
      "components/ui/popover.tsx",
      "components/ui/tooltip.tsx",
      "components/ui/sheet.tsx",
    ];

    for (const file of overlayFiles) {
      const src = readFileSync(path.resolve(file), "utf8");
      expect(src, `${file} should not use animate-in`).not.toContain("animate-in");
      expect(src, `${file} should not use animate-out`).not.toContain("animate-out");
      expect(src, `${file} should use data-starting-style`).toContain("data-starting-style:");
      expect(src, `${file} should use data-ending-style`).toContain("data-ending-style:");
      expect(src, `${file} should use --ease-macos`).toContain("ease-(--ease-macos)");
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run test -- tests/ui-motion-primitives.test.tsx`
Expected: FAIL because `Button` doesn't accept `static` yet and overlay files still use `animate-in` / `animate-out`.

- [ ] **Step 3: Update `Button` and all 6 Base UI overlay primitives**

1. **`components/ui/button.tsx`:**
   - Extract `const tapScaleClass = "motion-safe:enabled:active:not-aria-[haspopup]:scale-[0.96]";` out of `buttonVariants`.
   - Update transition in `buttonVariants` to `transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-(--ease-macos)`.
   - Destructure `static: isStatic = false` in `Button` props (`ButtonPrimitive.Props & VariantProps<typeof buttonVariants> & { static?: boolean }`) and conditionally include `!isStatic && tapScaleClass` in `cn(...)`.
2. **`components/ui/dialog.tsx` & `components/ui/alert-dialog.tsx`:**
   - Overlay: `transition-opacity duration-200 ease-(--ease-macos) data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-150`
   - Content: `transition-[transform,opacity] duration-200 ease-(--ease-macos) data-starting-style:opacity-0 data-starting-style:scale-[0.97] data-ending-style:opacity-0 data-ending-style:scale-[0.97] data-ending-style:duration-150`
3. **`components/ui/dropdown-menu.tsx` (`DropdownMenuContent`, `DropdownMenuSubContent`) & `components/ui/popover.tsx` (`PopoverContent`):**
   - Replace `animate-in`/`animate-out`/`slide-in-from-*`/`zoom-in-95` with:
     `transition-[transform,opacity] duration-150 ease-(--ease-macos) data-starting-style:opacity-0 data-starting-style:scale-[0.96] data-ending-style:opacity-0 data-ending-style:scale-[0.96] data-ending-style:duration-120` plus subtle directional starting/ending offset (`data-[side=bottom]:data-starting-style:-translate-y-1`, `data-[side=top]:data-starting-style:translate-y-1`, `data-[side=left]:data-starting-style:translate-x-1`, `data-[side=right]:data-starting-style:-translate-x-1`, and matching `data-ending-style` offsets).
4. **`components/ui/tooltip.tsx` (`TooltipContent`):**
   - Replace `animate-in`/`animate-out`/`slide-in-from-*`/`zoom-in-95` with:
     `transition-[transform,opacity] duration-120 ease-(--ease-macos) data-starting-style:opacity-0 data-starting-style:scale-[0.96] data-ending-style:opacity-0 data-ending-style:scale-[0.96]` plus subtle `0.5` (`2px`) side offsets on `data-starting-style` / `data-ending-style`.
5. **`components/ui/sheet.tsx` (`SheetOverlay`, `SheetContent`):**
   - Update `SheetOverlay` to `transition-opacity duration-200 ease-(--ease-macos) data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-150`.
   - Update `SheetContent` to `transition-[transform,opacity] duration-220 ease-(--ease-macos) data-ending-style:duration-160` (preserving its existing `data-[side=*]` `translate-*-6` starting/ending styles).

- [ ] **Step 4: Run test and typecheck to verify they pass**

Run: `bun run test -- tests/ui-motion-primitives.test.tsx && bun run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add components/ui/button.tsx components/ui/dialog.tsx components/ui/alert-dialog.tsx components/ui/dropdown-menu.tsx components/ui/popover.tsx components/ui/tooltip.tsx components/ui/sheet.tsx tests/ui-motion-primitives.test.tsx
git commit -m "feat(ui): upgrade Base UI overlays to interruptible macOS transitions and add Button static prop"
```

---

### Task 3: Reusable `<MorphIcon>` & Contextual Header/Panel Icon Morphs

**Files:**
- Create: `components/ui/morph-icon.tsx`
- Modify: `components/layout/app-header.tsx:230-250`, `425-460`
- Modify: `features/people/components/person-panel.tsx:414-458`, `716-805`, `1430-1470`
- Test: `tests/morph-icon.test.tsx`

**Interfaces:**
- Consumes: `ICON_MORPH_VARIANTS`, `SPRING_SMOOTH` from `lib/motion.ts`
- Produces:
  - `components/ui/morph-icon.tsx`:
    - `export function MorphIcon({ iconKey, className, children }: { iconKey: string; className?: string; children: React.ReactNode }): React.JSX.Element`
    - Uses `<AnimatePresence initial={false} mode="popLayout">` + `<motion.span key={iconKey} variants={ICON_MORPH_VARIANTS} initial="initial" animate="animate" exit="exit" transition={SPRING_SMOOTH} className={cn("inline-flex items-center justify-center", className)}>`

- [ ] **Step 1: Write the failing test**

Create `tests/morph-icon.test.tsx`:
```tsx
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MorphIcon } from "@/components/ui/morph-icon";

describe("MorphIcon", () => {
  it("renders child icon cleanly on SSR without throwing", () => {
    const html = renderToStaticMarkup(
      <MorphIcon iconKey="sun">
        <svg data-testid="sun-icon" />
      </MorphIcon>
    );
    expect(html).toContain('data-testid="sun-icon"');
  });

  it("uses initial={false} and popLayout on AnimatePresence to prevent first-load animation", () => {
    const src = readFileSync(
      path.resolve("components/ui/morph-icon.tsx"),
      "utf8"
    );
    expect(src).toContain("initial={false}");
    expect(src).toContain('mode="popLayout"');
    expect(src).toContain("ICON_MORPH_VARIANTS");
    expect(src).toContain("SPRING_SMOOTH");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run test -- tests/morph-icon.test.tsx`
Expected: FAIL because `@/components/ui/morph-icon` does not exist yet.

- [ ] **Step 3: Implement `components/ui/morph-icon.tsx` and wire into `AppHeader` and `PersonPanel`**

1. Create `components/ui/morph-icon.tsx` (`"use client"`) using `AnimatePresence` + `motion.span` from `"motion/react"`, `ICON_MORPH_VARIANTS` and `SPRING_SMOOTH` from `@/lib/motion`.
2. In `components/layout/app-header.tsx`:
   - Theme toggle button: wrap `Sun` / `Moon` in `<MorphIcon iconKey={theme === "dark" ? "sun" : "moon"}>`.
   - Sidebar collapse button: swap `PanelLeftClose` (when expanded) / `PanelLeftOpen` (when collapsed) inside `<MorphIcon iconKey={collapsed ? "open" : "close"}>` (import `PanelLeftClose`, `PanelLeftOpen` from `lucide-react`).
3. In `features/people/components/person-panel.tsx`:
   - Wrap the existing `Copy ↔ Check` icon swaps (`copiedKey === copyId`, `copiedKey === "badge"`, `copiedKey === "name"`) in `<MorphIcon iconKey={copied ? "check" : "copy"}>`.
   - Wrap the existing `isPending ? Loader2 : Pencil` icon swaps inside `DossierInlineField`, `DossierBadgeInlineField`, and header name inline edit in `<MorphIcon iconKey={isPending ? "saving" : "edit"}>`.

- [ ] **Step 4: Run test and typecheck to verify they pass**

Run: `bun run test -- tests/morph-icon.test.tsx && bun run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add components/ui/morph-icon.tsx components/layout/app-header.tsx features/people/components/person-panel.tsx tests/morph-icon.test.tsx
git commit -m "feat(ui): add MorphIcon and apply contextual icon morphs to header and person panel"
```

---

### Task 4: Shared-Layout Sidebar Highlights & Smooth Rail Collapse

**Files:**
- Modify: `components/layout/app-sidebar.tsx:165-225`, `400-415`
- Modify: `features/groups/components/group-leaders-nav.tsx:155-225`

**Interfaces:**
- Consumes: `SPRING_SNAPPY` from `lib/motion.ts`; `LayoutGroup`, `motion` from `motion/react`
- Produces:
  - `AppSidebar`:
    - Desktop `<aside>` uses `transition-[width] duration-250 ease-(--ease-macos)` preserving `w-56 ↔ w-16`.
    - Desktop and mobile nav lists each wrapped in `<LayoutGroup id={isMobile ? "app-sidebar-mobile" : "app-sidebar-desktop"}>` with active background + 2px left-edge indicator rendered via `<motion.span layoutId={isMobile ? "app-sidebar-active-mobile" : "app-sidebar-active-desktop"} transition={SPRING_SNAPPY} />` behind `relative z-10` icon/label.
  - `GroupLeadersNavContent`:
    - Wrapped in `<LayoutGroup id="group-leaders-nav">` with active highlight + left bar rendered via `<motion.span layoutId="group-leaders-active-pill" transition={SPRING_SNAPPY} />` behind `relative z-10` content.

- [ ] **Step 1: Update `components/layout/app-sidebar.tsx`**

1. Import `LayoutGroup`, `motion` from `"motion/react"` and `SPRING_SNAPPY` from `@/lib/motion`.
2. In `renderNavLinks(items, isMobile)`:
   - Remove `bg-sidebar-accent` from the `<Link>` class when `isActive` (keep `font-medium text-sidebar-accent-foreground`), and render inside `<Link>` when `isActive`:
     ```tsx
     <motion.span
       layoutId={isMobile ? "app-sidebar-active-mobile" : "app-sidebar-active-desktop"}
       transition={SPRING_SNAPPY}
       aria-hidden="true"
       className="pointer-events-none absolute inset-0 rounded-md bg-sidebar-accent"
     >
       <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r-full bg-primary" />
     </motion.span>
     ```
   - Ensure the icon wrapper `<div>` and label `<span>` carry `relative z-10`.
3. Wrap the desktop nav container in `<LayoutGroup id="app-sidebar-desktop">` and the mobile nav container in `<LayoutGroup id="app-sidebar-mobile">` (so main + admin sections share one smooth rail glide per surface, without colliding between desktop and mobile).
4. Add `transition-[width] duration-250 ease-(--ease-macos)` to the desktop `<aside>` (keeping `collapsed ? "w-16" : "w-56"` unchanged).

- [ ] **Step 2: Update `features/groups/components/group-leaders-nav.tsx`**

1. Import `LayoutGroup`, `motion` from `"motion/react"` and `SPRING_SNAPPY` from `@/lib/motion`.
2. Wrap the scrollable group list in `<LayoutGroup id="group-leaders-nav">`.
3. On each active group `<Link>`, render `<motion.span layoutId="group-leaders-active-pill" transition={SPRING_SNAPPY} aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-r-md bg-primary/10" />` behind `relative z-10` index/name/issue/count elements, keeping the crisp `border-l-2 border-primary` cue intact.

- [ ] **Step 3: Verify typecheck and existing tests**

Run: `bun run typecheck && bun run test`
Expected: PASS (0 TypeScript errors, all tests pass).

- [ ] **Step 4: Commit**

```bash
git add components/layout/app-sidebar.tsx features/groups/components/group-leaders-nav.tsx
git commit -m "feat(nav): add shared-layout spring active indicators and smooth sidebar rail collapse"
```

---

### Task 5: Floating Bulk-Selection Bar Spring Transitions & Docs/Trail Sync

**Files:**
- Modify: `features/people/components/people-directory-client.tsx:1440-1460`
- Modify: `ui-context.md` (document motion tokens, `MorphIcon`, and `Button` `static` prop)
- Modify: `progress-tracker.md` (log completed macOS micro-animations work)

**Interfaces:**
- Consumes: `SPRING_SNAPPY`, `EXIT_SUBTLE` from `lib/motion.ts`; `AnimatePresence`, `motion` from `motion/react`

- [ ] **Step 1: Upgrade People Directory floating bulk-action bar to `AnimatePresence` + `motion.div`**

In `features/people/components/people-directory-client.tsx`:
1. Import `AnimatePresence`, `motion` from `"motion/react"` and `EXIT_SUBTLE`, `SPRING_SNAPPY` from `@/lib/motion`.
2. Wrap the `{selectedIds.length > 0 && ...}` floating bar in `<AnimatePresence>` and replace the outer `<div className="... animate-in fade-in slide-in-from-bottom-2 duration-150">` with:
   ```tsx
   <motion.div
     key="people-bulk-action-bar"
     initial={{ opacity: 0, y: 12, scale: 0.98 }}
     animate={{ opacity: 1, y: 0, scale: 1, transition: SPRING_SNAPPY }}
     exit={{ opacity: 0, y: 8, scale: 0.98, transition: EXIT_SUBTLE }}
     className="absolute bottom-12 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-popover px-3 py-2 shadow-lg"
   >
   ```

- [ ] **Step 2: Update `ui-context.md` and `progress-tracker.md`**

1. Add a concise **Motion & Micro-Interactions** subsection in `ui-context.md` documenting `lib/motion.ts` presets (`SPRING_SNAPPY`, `SPRING_SMOOTH`, `EXIT_SUBTLE`), `--ease-macos`, `<MotionProvider>`, `<MorphIcon>`, `Button` `static` prop, and Base UI `data-starting-style` / `data-ending-style` overlay transitions.
2. Append a dated entry to `progress-tracker.md` recording the macOS micro-animations implementation.

- [ ] **Step 3: Refresh Trail cache and run full verification**

Run: `trail build && bun run typecheck && bun run test`
Expected: `trail build` succeeds, `typecheck` exits 0, all Vitest suites pass.

- [ ] **Step 4: Commit**

```bash
git add features/people/components/people-directory-client.tsx ui-context.md progress-tracker.md
git commit -m "feat(people): animate floating bulk bar with macOS spring and update UI docs"
```
