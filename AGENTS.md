<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->



<!-- trail:start -->
## MANDATORY INVARIANT — Trail First for ALL Codebase Exploration

This repository is indexed in `.trail/cache/`: small linked markdown nodes that explain each system and carry exact `file:line` spans, kept in sync with the code through git.

**EVERY AGENT SESSION MUST OBEY THESE RULES WITHOUT EXCEPTION:**

1. **Trail First Before Grep or File Scans:**
   - **NEVER** run generic directory searches (`Get-ChildItem -Recurse`, `find`, `grep -rn`, or `dir /s`) or read full source files to locate symbols, files, or logic.
   - For ANY task — understanding architecture, locating where features live, scoping a change, or finding callers:
     - Run `trail ask "<your question>" --source` to get ranked nodes with exact `file:line` spans inlined.
     - Run `trail grep "<literal>"` for exhaustive search over indexed files (grouped by enclosing symbol).
     - Run `trail skeleton <file>` to skim definition signatures and spans (~10× cheaper than reading the file).
     - Run `trail callers <symbol>` to inspect caller graphs and blast radii.
     - Run `trail map` when orienting in a new or unfamiliar directory cluster.
2. **Never Blindly Read Whole Files:**
   - Edit or inspect directly from the exact `covers:` `file:line` spans returned by `trail`.
   - Only open a source file if a returned span is truncated (`+N more lines`), and then read **only** that exact line range — never re-read whole files.
3. **Keep the Graph Fresh:**
   - After any meaningful code change, run `trail build` (deterministic, fast, zero API key) to refresh `.trail/cache/`.
4. **Report Trail Savings:**
   - Whenever `trail` outputs token savings (e.g., `[trail] tokens saved ≈ N`), include the cumulative total at the end of your response:
     `🌱 trail saved ~N tokens this turn`
<!-- trail:end -->



## Application Building Context

Read the following files in order before implementing
or making any architectural decision:

1. `project-overview.md` — product definition,
   goals, features, and scope
2. `architecture.md` — system structure,
   boundaries, storage model, and invariants
3. `ui-context.md` — theme, colors, typography,
   anti-AI-slop rules, and component conventions
4. `code-standards.md` — implementation rules
   and conventions
5. `progress-tracker.md` — current phase,
   completed work, open questions, and next steps

Update `progress-tracker.md` after each
meaningful implementation change.

If implementation changes the architecture, scope, or
standards documented in the context files, update the
relevant file before continuing.



## Mandatory UI Rule — shadcn/ui First

All UI interfaces, pages, layouts, dialogs, forms, controls, inputs, badges, data tables, and interactive elements MUST use **shadcn/ui** for everything:

1. **Always use shadcn/ui first:** Whenever implementing, updating, or styling any UI, use existing shadcn/ui components (`components/ui/*`) or install required shadcn components (`bunx shadcn@latest add <component>`). Never reinvent standard controls or primitives from scratch.
2. **Compose newly needed components from shadcn primitives:** When a new UI component, composite workflow, or complex pattern is required, compose it directly using shadcn primitives (e.g., `Dialog`, `Sheet`, `Table`, `Input`, `Select`, `DropdownMenu`, `Card`, `Badge`, `Tooltip`, `Form`) to build the custom component.
3. **Custom code only as an absolute last resort:** Write custom UI code or raw elements only if it is genuinely impossible to construct or compose them using shadcn primitives. Even when custom code is required, it must strictly adhere to the project design tokens, OKLCH CSS variables, and WCAG 2.2 AA accessibility standards documented in `ui-context.md`.
4. **Base UI Primitive Rules:**
   - **`DropdownMenuLabel` requires `DropdownMenuGroup`:** Always wrap `<DropdownMenuLabel>` inside `<DropdownMenuGroup>` (`<MenuPrimitive.GroupLabel>` requires `MenuGroupContext`). Never place `<DropdownMenuLabel>` directly under `<DropdownMenuContent>`.
   - **`Button` rendering links:**
     - When rendering a link, use either `<Button render={<Link ... />} nativeButton={false} />` or `<Link className={buttonVariants({ ... })}>...</Link>`.
     - **NEVER** wrap a `<Button>` inside a `<Link>` (e.g. `<Link><Button ...>...</Button></Link>`), as `<Button>` renders a native `<button>` by default which causes Base UI console warnings and hydration issues.



## Mandatory Brand Design, Visual Consistency & Zero AI Slop (via /better-interface & /design-taste-frontend)

Every UI, page, component, dialog, and data display built or edited in this repository MUST strictly follow these brand design and anti-AI-slop invariants:

### 1. Clear Brand Identity & Strict Consistency
- **Institutional Dignity:** The application is an authoritative administrative system for personnel management and official reporting. Every screen must look like a focused, serious working tool — not a marketing brochure, SaaS landing page, or template playground.
- **Governed Brand Palette:** Use the defined theme tokens (`--primary` Institutional Emerald, neutral background, solid card surfaces). Color is for **data and actions, not chrome** (keep colored pixels on working screens <= 5%). Never invent ad-hoc colors or use assistant default palettes (violet/indigo, cyan neon, yellow-cream/rust).
- **Dual-Cue Invariant:** Never communicate role, designation, or status via color alone. Every badge or indicator must explicitly couple its digital color indicator with the official Bengali label (e.g. `উপ-প্রধান (সবুজ)`).
- **Bengali-First Typography:** Enforce `line-height >= 1.55` globally. Never apply `uppercase` or wide `tracking` transformations to Bengali glyphs. Numbers in tables, counts, and lists must always use `tabular-nums`.

### 2. Zero AI Slop Policy (Strictly Banned Patterns)
The agent must **NEVER** introduce any of the following generative design clichés:
- ❌ **NO Gradients:** No gradient text, gradient button fills, or multi-color background gradients. Surfaces are solid matte.
- ❌ **NO Glassmorphism:** No translucent frosted glass panels or `backdrop-blur` floating containers. Panels are 100% opaque with 1px `border-border`.
- ❌ **NO Icon-in-Circle KPI Cards:** No KPI tiles topped with an icon in a tinted pastel circle. KPIs are typography, bold numbers, and concrete trade labels.
- ❌ **NO Fake Sparklines / Vanity Charts:** No uncalibrated decorative mini-charts or decorative arrows without measurable values.
- ❌ **NO Eyebrows or Floating Pill Chips:** No "New ·", "Overview", or tiny badges floating above page headings.
- ❌ **NO Hairline Decorative Grids / Crosshairs:** No faux-tech wireframe grids or decorative crop marks.
- ❌ **NO Shadows on Resting Elements:** No heavy card drop-shadows or glows. Shadows are reserved exclusively for floating overlays (dialogs, menus, popovers).
- ❌ **NO Tiny Uppercase Letter-Spaced Labels:** No `tracking-widest uppercase text-[10px]`. Use clear, readable sentence-case Bengali/Latin labels.
- ❌ **NO Decorative Emoji:** No 👋, 🚀, or floating 3D shapes.
- ❌ **NO Generic Filler Nouns:** Use concrete domain vocabulary (`সদস্য`, `ব্যাজ`, `অনুপস্থিত`), never generic template words ("Items", "Records").

### 3. High-Density Working Screen Laws
- **Tables:** Clean rules, 1px borders, zero zebra striping, right-aligned tabular numbers, left-aligned text, zero-layout-shift inline editing (`h-7` unified box geometry).
- **Honest Data States:** Zeros render as `০`/`0` (never omitted), missing values render as an em-dash (`—`), and empty states preserve the container frame with an immediate action button.
- **First Screen Density:** Operators must reach their primary task within one click of the first screen; no oversized greeting banners or empty voids.

### 4. Better-Interface Verification Escalations (Immediate High-Severity Blockers)
Any UI contribution containing any of the following is an immediate failure:
- Any interactive control without an accessible name (`aria-label` or visible text).
- Any keyboard-focusable control without a visible focus ring (min 3:1 contrast).
- Any action reachable by mouse but unreachable by keyboard.
- Any animation or transition ignoring `prefers-reduced-motion`.
- Any element clipped or overlapping at 320px width or 200% zoom.
- Any text failing WCAG AA contrast (`4.5:1` normal text, `3:1` large text / controls).
- Any destructive action executed without a confirmation dialog explaining the consequences.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
