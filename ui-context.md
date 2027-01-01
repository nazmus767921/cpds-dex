# UI Context & Design System — People Information Management & Organizational Reporting System

**Version:** 3.0.0  
**Status:** Active & Authoritative  
**Target Platform:** Next.js 16 App Router, Tailwind CSS v4, shadcn/ui & Base UI primitives  
**Typography Core:** Geist + Noto Sans Bengali (`--font-sans`, `--font-heading`), Geist Mono + Noto Sans Bengali (`--font-mono`)  
**Design Standards:** Alabaster & Petrol Teal (Light) / Obsidian Graphite & Luminous Pine (Dark) · Fused Command-Sheet Architecture & Full Hairline Data Grids · Anti-AI-Slop Craftsmanship (`/design-taste-frontend`) & Evidence-Based Verification (`/better-interface`)

---

## 1. Product Brand Identity & Design Philosophy

This application is an authoritative, executive administrative system engineered for high-stakes daily management of personnel records, group allocations, hierarchical rosters, and generation of official government/divisional reports.

It is a **working tool**, not a marketing landing page, consumer social feed, or generic template dashboard. The visual presentation must communicate institutional credibility, quiet confidence, razor-sharp precision, and total stability.

### 1.1 Brand Identity Pillars
1. **Institutional Dignity & Tactical Quiet:** Crisp, opaque surfaces with razor-sharp structural borders (`border-border`), calibrated elevation, and purposeful whitespace. We eliminate blurry glassmorphism, faux-translucent materials, and decorative gimmicks.
2. **One Governed Palette (Alabaster & Petrol Teal Light / Obsidian Graphite & Luminous Pine Dark):** The light interface is built on cool mineral alabaster neutrals (`--sidebar` matte frame `oklch(0.956 0.004 205)`, `--background` workspace sheet `oklch(0.986 0.002 205)`, `--card` elevated crisp paper `oklch(1 0 0)`), deep petrol-charcoal ink (`--foreground` `oklch(0.17 0.012 210)`), and one primary brand accent (Petrol Teal: `oklch(0.43 0.072 198)` light / Luminous Pine `oklch(0.69 0.115 158)` dark), complemented by explicit designation status tokens.
3. **Dual-Cue Visual Communication & Quiet Regular Badges:** Never convey meaning, designation, or operational status through color alone. Every badge pairs a `6px` solid status dot with its Bengali role/color label (e.g., `উপ-প্রধান · সবুজ`, `আনসার · লাল`). High-frequency regular `লাল` rows use a quiet neutral stone chip with a `6px` crimson dot so colored pixels stay `<= 5%`.
4. **Bengali-First Typography:** Protect conjuncts (যুক্তাক্ষর), top matras (মাত্রা), and bottom vowel modifiers (উ-কার, ঋ-কার, হসন্ত) by enforcing adequate line-height (`line-height >= 1.55`) and avoiding `uppercase` or wide `tracking` transformations on Bengali glyphs.
5. **Data & Action First:** Working screens get straight to the work. Eliminate giant decorative hero headers or patronizing greetings ("স্বাগতম! 👋"). Place the primary task within one click of the first screen.
6. **Print & PDF Integrity:** Official printed reports and PDFs are first-class product artifacts that follow strict print layouts with locally bundled fonts.

---

## 2. Zero AI Slop Policy (Strict Invariants)

Generated interfaces all too often regress to the statistical average of thousands of generic templates: glowing gradient backgrounds, icon cards with pastel rounded circles, floating pill bars, and fake metric counters. **These patterns are strictly banned across this entire codebase.**

### 2.1 The Banned AI Slop Tells

| Banned AI-Slop Pattern | Why It Is Banned | Mandatory Replacement |
|---|---|---|
| **Gradients on backgrounds, buttons, or text** | Reads as cheap AI marketing slop; harms readability and print reproducibility. | Flat, solid, high-contrast matte surfaces. Single-color text in full ink. |
| **Glassmorphism / Backdrop blur (`backdrop-blur-md`)** | Unstable contrast; causes visual noise and rendering lag on low-power devices. | 100% solid, fully opaque panels with crisp 1px borders (`border-border`). |
| **Icon-topped KPI cards / Icons in tinted pastel circles** | Textbook generative UI cliché. Takes up prime space without adding semantic value. | Typography-first KPI metrics: large bold numbers in full ink, tabular numerals, with small concrete trade labels. |
| **Fake sparklines & uncalibrated mini-charts** | Provides decorative illusion of data without actual analytical value or measurable axes. | Honest tabular data or calibrated real charts with labeled axes and exact values. |
| **Eyebrows & floating pill chips (e.g. "New ·", "Overview")** | Visual clutter that interrupts natural eye scanning order. | Incorporate context directly into the page heading (`h1`) or lead paragraph. |
| **Decorative hairline grids, crosshairs, or crop marks** | Sci-fi/tech costume that undermines official institutional credibility. | Functional whitespace and subtle tone steps or clean structural borders. |
| **Shadows or glows on resting elements** | Visual mud. Blurs boundaries and degrades contrast. | Shadows are reserved *exclusively* for true floating overlays (modals, dropdowns, popovers). Resting surfaces use 1px borders or tone steps. |
| **Assistant color palettes (violet/indigo, cyan-on-black, cream/rust)** | Default LLM palette biases that disconnect the software from its institutional identity. | Governed brand emerald (`--primary`), neutral monochrome ground, and explicit designation badge tokens. |
| **Tiny uppercase letter-spaced labels (`tracking-widest uppercase text-[10px]`)** | Unreadable; destroys Bengali script ligatures and looks like costume labeling. | Sentence case or standard Bengali orthography at readable font sizes (`text-xs` or `text-sm`, `font-medium`). |
| **Emoji in headers or labels (👋, 🚀, 💡)** | Unprofessional and unserious for official administrative systems. | Crisp, semantic Lucide icons where functionally necessary, or pure typography. |
| **Generic template nouns ("Items", "Records", "Status", "Welcome back")** | Vague filler language that confuses operators. | Concrete Bengali domain terms: `সদস্য`, `ব্যাজ`, `অনুপস্থিত`, `রস্টার প্রস্তুত`. |
| **Ragged asymmetry or unclosed voids** | Leaves half the screen awkwardly blank while clustering content on the left. | Equal outer margins (`16px–32px`), balanced grid columns, closing open voids with the table, list, or contextual preview. |

---

## 3. Working App Screen Rules (Dashboards, Tables, Forms)

Distilled from real high-density operational software, these rules govern all screens where operators perform work:

### 3.1 Colour Budget: Data, Not Chrome
- **<= 5% Colored Pixels:** The shell, sidebar, table headers, and resting card surfaces must remain neutral. Color is reserved for active selection, data changes (good/bad/pending), and designation badges.
- **Navigation Recedes:** Active sidebar or tab items use a neutral highlight or subtle authoritative edge indicator (`before:w-1 before:bg-primary`), never a saturated glowing pill.
- **Charts Carry Minimal Chrome:** Single-series charts carry no legend, gridlines are faint or absent, and accent hue is applied solely to the primary data line/bar.

### 3.2 High-Density Data Grids & Tables
- **Strict Alignment:** Numbers and dates must be right-aligned with `font-mono tabular-nums`. Text is left-aligned. Table headers strictly match the alignment of their column data.
- **No Zebra Striping:** Separate rows with subtle 1px border rules (`border-b border-border/60`) and gentle hover feedback (`hover:bg-muted/40`). Avoid aggressive alternating stripes.
- **Zero-Layout-Shift Inline Editing:** View and edit modes must share the identical height (`h-7`), padding, and box geometry. Editing must not trigger row expansion or horizontal layout shifts.
- **Spreadsheet-Grade Keyboard Ergonomics:** Tables supporting data entry must support `Tab` / `Shift+Tab` to advance across editable cells smoothly.

### 3.3 Honest Data States & Empty Containers
- **Explicit Zeros & Blanks:** Zero counts must be printed as `০` (or `0`), never hidden. Missing data must be rendered as a muted em-dash (`—`), never blank whitespace.
- **Preserve Container Geometry:** Empty states, loading states, and error states must render inside the existing table/card frame rather than blowing away the page layout.
- **Actionable Empty States:** Never show a dead-end "তথ্য নেই" message. State what is missing and provide a direct recovery action button (e.g. `"+ নতুন সদস্য যুক্ত করুন"`).

---

## 4. Theme & Color Architecture (OKLCH)

The color palette is authored using modern CSS color notation (`oklch`) in `app/globals.css`, mapped directly into Tailwind CSS semantic utilities.

### 4.1 Base Theme Tokens

| Token | Light Value | Dark Value | Purpose |
|---|---|---|---|
| `--background` | `oklch(0.986 0.002 205)` | `oklch(0.162 0.004 150)` | Workspace sheet background |
| `--foreground` | `oklch(0.17 0.012 210)` | `oklch(0.948 0.003 95)` | Primary text (18.34:1 on bg, full ink) |
| `--card` / `--popover` | `oklch(1 0 0)` | `oklch(0.195 0.005 150)` | Elevated command sheets / dialog cards |
| `--sidebar` | `oklch(0.956 0.004 205)` | `oklch(0.132 0.004 150)` | Outer matte shell & header |
| `--primary` | `oklch(0.43 0.072 198)` | `oklch(0.69 0.115 158)` | Petrol Teal (Light) / Luminous Pine (Dark) brand action |
| `--primary-foreground` | `oklch(0.99 0.002 205)` | `oklch(0.135 0.015 158)` | Text on primary button (7.61:1 light, WCAG AAA) |
| `--secondary` | `oklch(0.946 0.005 205)` | `oklch(0.245 0.005 150)` | Secondary neutral actions |
| `--muted` | `oklch(0.950 0.004 205)` | `oklch(0.235 0.005 150)` | Subdued backgrounds / table headers |
| `--muted-foreground` | `oklch(0.455 0.014 210)` | `oklch(0.70 0.007 95)` | Secondary text (6.26:1 on muted, 6.96:1 on bg) |
| `--destructive` | `oklch(0.50 0.195 26)` | `oklch(0.51 0.19 25)` | Danger / destructive actions (>= 4.5:1) |
| `--destructive-foreground` | `oklch(0.988 0 0)` | `oklch(0.985 0 0)` | Text on destructive buttons |
| `--border` / `--input` | `oklch(0.882 0.007 205)` / `oklch(0.845 0.008 205)` | `oklch(0.295 0.006 150)` / `oklch(0.36 0.006 150)` | Structural borders & input perimeters |
| `--ring` | `oklch(0.43 0.072 198)` | `oklch(0.69 0.115 158)` | Focus ring (7.83:1 on card) |

### 4.2 Designation Badge Token Mapping

Official reports and UI roster views require specific badge colors tied to roles. Always display both the digital indicator and the Bengali designation label:

| Designation | Bengali Color | Foreground Token | Background Token | Fallback Utility |
|---|---|---|---|---|
| **উপ-প্রধান** | সবুজ (Green) | `var(--badge-deputy)` | `var(--badge-deputy-bg)` | `text-emerald-800 bg-emerald-500/10` |
| **সহকারী উপ-প্রধান** | হলুদ (Amber) | `var(--badge-asst-deputy)` | `var(--badge-asst-deputy-bg)` | `text-amber-800 bg-amber-500/10` |
| **গ্রুপ লিডার** | কমলা (Orange) | `var(--badge-group-leader)` | `var(--badge-group-leader-bg)` | `text-orange-800 bg-orange-500/10` |
| **সহকারী গ্রুপ লিডার** | লাল (Red) | `var(--badge-asst-group-leader)` | `var(--badge-asst-group-leader-bg)` | `text-rose-800 bg-rose-500/10` |
| **সাধারণ সদস্য** | লাল (Red) | `var(--badge-member)` | `var(--badge-member-bg)` | `text-rose-800 bg-rose-500/10` |

---

## 5. Typography & Bengali Invariants

### 5.1 Font Stack
- **Body, Headings & Controls:** `Geist` (Latin) + `Noto Sans Bengali` (Bengali subset, weights 400–700), with fallback to system sans-serif.
- **Monospace & Code (`--font-mono`):** `Geist Mono` (Latin/ASCII) + `Noto Sans Bengali` (Bengali numeral fallback with `tabular-nums`, preventing Windows `Nirmala UI` fallback bleed).
- **Exported Reports (PDF/XLSX):** `Bornomala` (locally bundled TTFs), independent of the UI font stack.

### 5.2 Strict Rules for Bengali Typography
- **Leading / Line-Height:** Enforce `line-height >= 1.55` globally. Never set line-height below `1.4` on containers rendering Bengali text to prevent vowel mark (matra/kar) clipping.
- **Zero Text Transformations:** Do NOT apply `uppercase`, `lowercase`, or `tracking` (letter-spacing) to Bengali text. Bengali is non-cased; letter-spacing fractures ligature glyph connections.
- **Tabular Figures:** Always apply `tabular-nums` (or `font-mono tabular-nums`) to all numbers in tables, badge counts, phone numbers, and timestamps.
- **Mobile Input Size Floor (16px):** Form controls (`<input>`, `<select>`, `<textarea>`) must declare `text-base sm:text-sm`. iOS Safari forces auto-zoom on inputs smaller than 16px; this floor prevents intrusive zooming.
- **Two-Line Headline Ceiling:** Page headings must fit in two lines or fewer at all viewport widths. If a heading wraps to three lines, edit the copy for brevity first before shrinking font size.

---

## 6. Cross-Discipline Review & Escalation Triggers (`/better-interface`)

Every visual and interaction update must be evaluated against strict quality benchmarks before being deemed complete.

### 6.1 Severity Ladder & Fix Preference
When resolving interface findings, prefer the simplest, most resilient fix in this order:
1. **Delete:** Remove redundant dividers, decorative wrappers, duplicate captions, or unneeded animations.
2. **Use the Platform:** Native browser elements and semantic HTML before custom reinventions.
3. **Reuse What Exists:** Established project design tokens (`var(--primary)`, `var(--border)`), standard spacing steps, and existing shadcn primitives.
4. **Correct the Value:** Adjust radius, padding, line-height, or contrast pair to match the design system.
5. **Add:** New tokens or ARIA attributes only when platform primitives cannot supply them.

### 6.2 Escalation Triggers (Immediate High Severity Blockers)
Any of the following triggers constitutes a **HIGH** severity finding that blocks release:
- ❌ **Unlabeled Interactive Control:** Any button, link, or input lacking an accessible name (`aria-label` or visible text).
- ❌ **Missing Visible Focus Ring:** Any keyboard-focusable control that fails to display an explicit focus ring (minimum 3:1 non-text contrast against adjacent pixels).
- ❌ **Mouse-Only Traps:** Any action or view reachable by mouse pointer but unreachable via keyboard navigation.
- ❌ **Ignoring `prefers-reduced-motion`:** Any animation or layout transition running when reduced motion is preferred.
- ❌ **Viewport Clipping at 320px / 200% Zoom:** Any text, button, or navigation clipped, overlapping, or unreachable at 320px width or 200% browser zoom.
- ❌ **Contrast Failures:** Body/control text failing `4.5:1` contrast, or large headings / interactive perimeters failing `3:1`.
- ❌ **Color-Alone Semantics:** Conveying status, role, or error through color without accompanying text or icon cues.
- ❌ **Silent Destructive Actions:** Deleting, clearing, or resetting records without a modal confirmation dialog detailing consequences.
- ❌ **Unreachable Truncated Content:** Truncating text (`truncate`, `line-clamp`) without an accessible mechanism (tooltip, disclosure, popover) to read the full value.
- ❌ **Dead-End Errors:** An error message that fails to tell the user how to recover or retry.

---

## 7. Component Conventions & Mandatory shadcn/ui Rule

> [!IMPORTANT]
> **Mandatory Rule — shadcn/ui First for Everything:**
> 1. **Always use shadcn/ui first:** All UI components, interfaces, forms, dialogs, dropdowns, tables, and controls MUST use shadcn/ui components (`components/ui/*`). Install required official shadcn components via CLI (`bunx shadcn@latest add <component>`) whenever an uninstalled primitive is needed. Never reinvent standard controls from scratch.
> 2. **Compose new components from shadcn primitives:** When a new UI component, composite workflow, or complex pattern is required, compose it directly using shadcn primitives (e.g., `Dialog`, `Sheet`, `Table`, `Input`, `Select`, `DropdownMenu`, `Card`, `Badge`, `Tooltip`, `Form`) to build the custom component.
> 3. **Custom code only as an absolute last resort:** Never write custom raw UI elements from scratch unless it is genuinely impossible to construct or compose them using shadcn primitives. Even then, adhere strictly to the project design tokens, OKLCH CSS variables, and WCAG 2.2 AA accessibility standards.
> 4. **Base UI Primitives Rules:**
>    - **`DropdownMenuLabel` requires `DropdownMenuGroup`:** Always wrap `<DropdownMenuLabel>` inside `<DropdownMenuGroup>`. Never place `<DropdownMenuLabel>` directly under `<DropdownMenuContent>`.
>    - **`Button` rendering links:** When rendering a link, use either `<Button render={<Link ... />} nativeButton={false} />` or `<Link className={buttonVariants({ ... })}>...</Link>`. **NEVER** wrap a `<Button>` inside a `<Link>` (e.g. `<Link><Button ...>...</Button></Link>`).

### 7.1 Buttons (`components/ui/button.tsx`)
- **Perimeter Radius:** Standardized brand radius (`rounded-md`, `calc(var(--radius) * 0.8)`). Never use arbitrary or pill shapes for standard buttons.
- **Variants:**
  - `default`: Emerald brand fill (`bg-primary text-primary-foreground hover:bg-primary/90`).
  - `outline`: Neutral bordered button (`border-border bg-background hover:bg-muted`).
  - `secondary`: Subdued background fill (`bg-secondary text-secondary-foreground`).
  - `ghost`: Transparent action for header icons and table action rows.
  - `destructive`: Explicit high-contrast danger styling (`bg-destructive text-destructive-foreground`).
- **Tactile Feedback:** Subtle physical compression (`motion-safe:enabled:active:not-aria-[haspopup]:scale-[0.96]`) over `150ms` with `ease-(--ease-macos)`, plus a `static` prop to disable press scaling on dense table triggers.
- **Focus Rings:** Unconditional high-contrast focus indicator (`focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2`).

### 7.2 Dialogs & Spotlight Overlays
- **Spotlight Command Style:** By default, modal dialogs use clean spotlight presentation with `showCloseButton={false}`, relying on explicit footer action buttons (`"বাতিল"`, `"নিশ্চিত করুন"`) and `Escape` keyboard dismissal.
- **Dialog Footer Spacing:** Action buttons must declare responsive spacing (`gap-2 sm:gap-2.5 pt-2`), preventing cramped collisions.
- **Solid Matte Surfaces:** Dialog content must be 100% solid matte (`bg-card border-border shadow-lg`), zero backdrop blur tricks.

### 7.3 Destructive Action Confirmations
- **Strict Rule:** Deactivating accounts, deleting records, clearing badges, or discarding unsaved rosters must never happen silently on a single click.
- **Pattern:** Display an accessible confirmation modal (`AlertDialog` or `Dialog` with `role="dialog" aria-modal="true"`) stating exact consequences with distinct `বাতিল` (Cancel) and destructive confirmation button (e.g. `মুছে ফেলুন` / `নিষ্ক্রিয় নিশ্চিত করুন`).

### 7.4 Motion & Micro-Interactions (`lib/motion.ts`)
- **Centralized Presets:** Critically damped (zero-bounce) macOS springs (`SPRING_SNAPPY`, `SPRING_SMOOTH`), soft exits (`EXIT_SUBTLE`), and CSS deceleration tokens (`--ease-macos`, `--ease-macos-out`) wrapped globally in `<MotionProvider>` (`<MotionConfig reducedMotion="user">`).
- **Interruptible Overlays:** `Dialog`, `AlertDialog`, `DropdownMenu`, `Popover`, `Tooltip`, and `Sheet` use Base UI `data-starting-style` / `data-ending-style` CSS transitions rather than fixed keyframes, so rapid open/close reverses smoothly mid-flight.
- **Contextual Icon Morphs (`<MorphIcon>`):** State-changing icons (`Sun` ↔ `Moon`, `PanelLeftClose` ↔ `PanelLeftOpen`, `Copy` ↔ `Check`, `Loader2` ↔ `Pencil`) morph via `opacity`, `scale(0.25 → 1)`, and `blur(4px → 0px)` with `initial={false}` to prevent first-load flicker.
- **Shared-Layout Navigation & Floating Bars:** Active sidebar indicators (`AppSidebar`, `GroupLeadersNavContent`) glide via scoped `layoutId` springs; floating bulk-action bars enter/exit via `AnimatePresence`. Virtualized tables and inline cell editing remain instant (`<= 100ms` color hover only).

---

## 8. Application Shell & Responsive Architecture

### 8.1 Desktop Architecture (`md:min-width: 768px`)
- **Dual-State Collapsible Sidebar (`w-60` ↔ `w-16`):**
  - Smoothly toggles between full 240px navigation and compact 64px icon-rail via header toggle button or `Cmd+B` / `Ctrl+B` keyboard shortcut.
  - Collapsed state persists in `localStorage` (`cpds:sidebar:collapsed`).
  - In rail mode, icons render instant accessible `Tooltip` descriptions with side offset.
  - Navigation labels strictly use pure Bengali typography (`ড্যাশবোর্ড`, `ব্যক্তি তালিকা`, `গ্রুপ ব্যবস্থাপনা`, `সম্মিলিত রিপোর্ট`, `সিস্টেম সেটিংস`), eliminating dual-language clutter.
  - Active links feature an authoritative left-edge indicator bar (`before:w-1 before:bg-primary`).
- **Action-Oriented Header (`h-16`):**
  - Left: Desktop sidebar toggle (`PanelLeft` with `⌘B` tooltip), subtle vertical separator, and dynamic interactive route breadcrumbs (`Breadcrumb`) updating automatically per route.
  - Right:
    - Context-aware `+ নতুন` quick launcher dropdown for authorized roles (Person, Group, CSV Import).
    - Minimalist solid database connection indicator (discreet static beacon with tooltip, zero distracting pulse animations).
    - Theme switcher button with accessible tooltip.
    - User avatar menu (`Avatar` + `DropdownMenu`) displaying user initials, full name, email, role badge, shortcuts, and confirmed logout.
- **Main Viewport:** Solid matte surface container with `overflow-y-auto`, `scroll-pt-16` (to avoid anchor landing under sticky header), and `max-w-7xl` content margin.

### 8.2 Mobile Architecture (`< 768px` down to `320px`)
- **Sidebar Hidden:** The desktop sidebar is hidden (`hidden md:flex`) so small screens are not crushed.
- **Accessible Hamburger Trigger:** `AppHeader` renders a mobile menu toggle button with `aria-expanded` and `aria-label`.
- **Slide-Over Navigation Drawer:** Clicking the hamburger opens a slide-over modal drawer (`Sheet`) with pure Bengali labels and accessible focus management.
- **Keyboard & Touch Accessibility:** The mobile drawer traps focus, closes on `Escape` key press, closes upon clicking the backdrop, and automatically closes on route navigation changes.

---

## 9. Verification & Maintenance

- Run `bun run typecheck` and relevant Vitest test suites after visual or structural modifications.
- Check rendered viewports at 1440px, 768px, and 390px (down to 320px) to verify zero clipping or layout collapse.
- After code modifications, always run `trail build` to keep `.trail/cache/` synchronized.
- Keep `DESIGN.md`, `ui-context.md`, and `progress-tracker.md` synchronized whenever interface patterns evolve.
