# Mandatory Workspace Invariants for AI Coding Agents

Every AI agent working in this repository must strictly adhere to the following rules:

## 1. Trail First for ALL Code Exploration & Discovery
This repository is indexed in `.trail/cache/` (875+ nodes, 2440 edges).
- **NEVER** run generic directory searches (`Get-ChildItem -Recurse`, `find`, `grep -rn`, or `dir /s`) or read full source files to locate symbols, files, or logic.
- Use `trail ask "<query>" --source` to get ranked nodes with exact `file:line` spans inlined.
- Use `trail grep "<literal>"` for exhaustive search over indexed files.
- Use `trail skeleton <file>` to skim definition signatures and spans (~10× cheaper than reading the file).
- Use `trail callers <symbol>` to inspect caller graphs and blast radii.
- Use `trail map` when orienting in a new or unfamiliar directory cluster.
- Only open source files when a crux is truncated (`+N more lines`), reading **only** that exact line range.
- After code modifications, always run `trail build` to keep `.trail/cache/` synchronized.
- Report cumulative token savings at the end of each turn: `🌱 trail saved ~N tokens this turn`.

## 2. shadcn/ui First for All UI
- All UI interfaces, pages, dialogs, sheets, forms, controls, and tables MUST use existing shadcn/ui components (`components/ui/*`) or install them via `pnpm dlx shadcn@latest add <component>`.
- Base UI Primitives:
  - `<DropdownMenuLabel>` MUST be wrapped in `<DropdownMenuGroup>`.
  - `<Button>` rendering a Next.js `<Link>` via `render={<Link ... />}` MUST pass `nativeButton={false}`.
  - NEVER wrap a `<Button>` inside a `<Link>` (e.g. `<Link><Button ...>...</Button></Link>`). Always use `render={<Link ... />}` with `nativeButton={false}` or use `<Link className={buttonVariants(...)}>`.

## 3. Typography & Bengali Invariants
- Enforce `line-height >= 1.55` globally on Bengali text.
- Never apply `uppercase` or wide `tracking` transformations to Bengali glyphs.
- Always use `tabular-nums` in the primary typeface (`Noto Sans Bengali`) for aligning numbers.
- Input floor: all inputs and selects must declare `text-base sm:text-sm` (prevents iOS Safari auto-zoom).
- Headlines must fit in 2 lines or fewer across all viewports.

## 4. Brand Design Integrity, Visual Consistency & Zero AI Slop (via /better-interface & /design-taste-frontend)
All visual designs must project institutional authority, quiet tactical precision, and total visual consistency as documented in `ui-context.md`:
- **Institutional Brand Palette:** One Ground, One Ink, and Institutional Emerald (`--primary`) as the sole brand accent. Keep colored pixels <= 5% on operational screens.
- **Dual-Cue Invariant:** Never communicate role, designation, or status via color alone. Always couple digital indicators with the explicit Bengali label (e.g. `উপ-প্রধান (সবুজ)`).
- **Strictly Banned AI Slop Tells:**
  - ❌ NO Gradients (on backgrounds, buttons, or text).
  - ❌ NO Glassmorphism or `backdrop-blur` floating panels; use solid matte surfaces with 1px `border-border`.
  - ❌ NO Icon-topped KPI cards with icons in tinted pastel circles; use clean typography and bold numbers.
  - ❌ NO Decorative sparklines or uncalibrated mini-charts.
  - ❌ NO Eyebrows or floating pill badges above titles.
  - ❌ NO Hairline decorative grids, crosshairs, or crop marks.
  - ❌ NO Shadows or glows on resting cards; shadows are only for floating dialogs, dropdowns, and popovers.
  - ❌ NO Assistant palettes (violet, indigo, neon cyan, cream/rust).
  - ❌ NO Tiny uppercase letter-spaced labels (`tracking-widest uppercase text-[10px]`).
  - ❌ NO Emoji (👋, 🚀) in headers or labels.
- **Working App Screen Laws:**
  - Tables: 1px subtle borders, no zebra stripes, right-aligned tabular numbers, zero-layout-shift inline editing (`h-7`).
  - Honest States: Zeros render as `০`/`0`, missing data as `—`, empty states preserve their container frame and offer actionable recovery.
  - First-screen density: Primary job is 1-click reachable; zero patronizing marketing banners or empty voids.
- **Better-Interface Escalation Triggers (HIGH severity blockers):**
  - All interactive elements must have accessible names (`aria-label` or visible text).
  - All keyboard-focusable elements must display a visible focus ring (min 3:1 contrast).
  - 100% keyboard accessibility; no mouse-only traps.
  - Zero animation without `prefers-reduced-motion` compliance.
  - No clipping or broken layouts at 320px width or 200% zoom.
  - All destructive actions require explicit confirmation dialogs.
