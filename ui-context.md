# UI Context & Design System — People Information Management & Organizational Reporting System

**Version:** 1.0.0  
**Status:** Active & Authoritative  
**Target Platform:** Next.js 16 App Router, Tailwind CSS v4, shadcn/ui & Base UI primitives  
**Typography Core:** Noto Sans Bengali (`--font-sans`), Geist Heading (`--font-heading`), Geist Mono (`--font-mono`)  

---

## 1. Product Design Direction & Philosophy

This application is a serious, document-oriented administrative system designed for daily management of personnel records, group allocations, hierarchical rosters, and generation of official divisional reports.

### Core Principles
1. **Clarity & Scanability over Decoration:** Prioritize clear headings, structured data grids, high-contrast typography, and explicit action buttons. Eliminate frivolous animations, heavy decorative gradients, and ambiguous iconography.
2. **Dual-Cue Visual Communication:** Never convey meaning or role status through color alone. Every badge, indicator, or state must couple color with an explicit Bengali label (e.g., `উপ-প্রধান (সবুজ)`, `সহকারী উপ-প্রধান (হলুদ)`).
3. **Bengali-First Typography:** Protect conjuncts (যুক্তাক্ষর), top matras (মাত্রা), and bottom vowel modifiers (উ-কার, ঋ-কার, হসন্ত) by enforcing adequate line-height (`line-height >= 1.5`) and avoiding `uppercase` or wide `tracking` transformations on Bengali glyphs.
4. **Desktop-First Administration, Responsive Down to 320px:** While administrative rosters are optimized for desktop multi-column inspection, the application shell must adapt smoothly down to 320px width and support 200% browser zoom without clipping or hiding controls.
5. **Print & PDF Integrity:** Official printed reports and PDFs are separate product artifacts that follow strict print layouts with locally bundled fonts.

---

## 2. Theme & Color Architecture (OKLCH)

The color palette is authored using modern CSS color notation (`oklch`) in `app/globals.css`, mapped directly into Tailwind CSS semantic utilities.

### 2.1 Base Theme Tokens

| Token | Light Value | Dark Value | Purpose |
|---|---|---|---|
| `--background` | `oklch(1 0 0)` | `oklch(0.148 0.004 228.8)` | Page background |
| `--foreground` | `oklch(0.148 0.004 228.8)` | `oklch(0.987 0.002 197.1)` | Primary text |
| `--card` / `--popover` | `oklch(1 0 0)` | `oklch(0.20 0.008 223.9)` | Elevated surface / dialog cards |
| `--primary` | `oklch(0.508 0.118 165.612)` | `oklch(0.62 0.13 165.6)` | Primary brand action / emerald green |
| `--primary-foreground` | `oklch(0.985 0 0)` | `oklch(0.12 0.01 166.1)` | Text on primary button (AA passing) |
| `--secondary` | `oklch(0.967 0.001 286.375)` | `oklch(0.274 0.006 286.033)` | Secondary neutral actions |
| `--muted` | `oklch(0.963 0.002 197.1)` | `oklch(0.25 0.011 216.9)` | Subdued backgrounds / table headers |
| `--muted-foreground` | `oklch(0.48 0.021 213.5)` | `oklch(0.75 0.014 214.4)` | Secondary text (>= 4.5:1 contrast) |
| `--destructive` | `oklch(0.52 0.22 27.325)` | `oklch(0.65 0.20 25)` | Danger / destructive actions (>= 4.5:1) |
| `--destructive-foreground` | `oklch(0.985 0 0)` | `oklch(0.985 0 0)` | Text on destructive buttons |
| `--border` / `--input` | `oklch(0.90 0.005 214.3)` | `oklch(1 0 0 / 12%)` | Structural borders & input perimeters |
| `--ring` | `oklch(0.45 0.09 165.6)` | `oklch(0.65 0.12 165.6)` | Focus ring (>= 3:1 non-text contrast) |

### 2.2 Designation Badge Token Mapping

Official reports and UI roster views require specific badge colors tied to roles. Always display both the digital indicator and the Bengali designation label:

| Designation | Bengali Color | Foreground Token | Background Token | Fallback Utility |
|---|---|---|---|---|
| **উপ-প্রধান** | সবুজ (Green) | `var(--badge-deputy)` | `var(--badge-deputy-bg)` | `text-emerald-800 bg-emerald-500/10` |
| **সহকারী উপ-প্রধান** | হলুদ (Amber) | `var(--badge-asst-deputy)` | `var(--badge-asst-deputy-bg)` | `text-amber-800 bg-amber-500/10` |
| **গ্রুপ লিডার** | কমলা (Orange) | `var(--badge-group-leader)` | `var(--badge-group-leader-bg)` | `text-orange-800 bg-orange-500/10` |
| **সহকারী গ্রুপ লিডার** | লাল (Red) | `var(--badge-asst-group-leader)` | `var(--badge-asst-group-leader-bg)` | `text-rose-800 bg-rose-500/10` |
| **সাধারণ সদস্য** | লাল (Red) | `var(--badge-member)` | `var(--badge-member-bg)` | `text-rose-800 bg-rose-500/10` |

---

## 3. Typography & Bengali Text Rules

### 3.1 Font Stack
- **Body & Controls:** `Noto Sans Bengali` (Google font with `latin` and `bengali` subsets), with fallback to system sans-serif.
- **Headings:** `Geist` heading variable for Latin numerals/titles, with `Noto Sans Bengali` fallback.
- **Monospace & Code:** `Geist Mono` for IDs, Ansar IDs, timestamps, and JSON payloads.

### 3.2 Invariants for Bengali Typography
- **Leading / Line-Height:** Enforce `line-height: 1.55` globally in `html`. Never set line-height below `1.4` on containers rendering Bengali text to prevent vowel mark clipping.
- **No Text Transforms:** Do not apply `uppercase`, `lowercase`, or `tracking-widest` to buttons or badges containing Bengali text. Bengali is a non-cased script; applying letter spacing distorts ligature connections.
- **Tabular Numbers:** Always apply `font-mono tabular-nums` or `tabular-nums` to numbers that update or align in tables (roster counts, serial numbers, timestamps, latencies).
- **Mobile Input Size Floor (16px):** All form `<input>` and `<select>` elements must declare `text-base sm:text-sm`. iOS Safari automatically zooms the page when focus lands on an input smaller than 16px (`text-sm` is 14px); setting `text-base sm:text-sm` prevents this distortion.

---

## 4. Application Shell & Responsive Architecture

The application layout uses an executive, brand-grade shell following a Solid Matte Minimalist archetype with zero blur/translucent gimmicks, sharp borders, and pure tactile clarity:

### 4.1 Desktop Architecture (`md:min-width: 768px`)
- **Dual-State Collapsible Sidebar (`w-60` ↔ `w-16`):**
  - Smoothly toggles between full 240px navigation and compact 64px icon-rail via header/sidebar toggle button or `Cmd+B` / `Ctrl+B` keyboard shortcut.
  - Collapsed state persists in `localStorage` (`cpds:sidebar:collapsed`).
  - In rail mode, icons render instant accessible `Tooltip` descriptions with side offset.
  - Navigation labels strictly use pure Bengali typography (`ড্যাশবোর্ড`, `ব্যক্তি তালিকা`, `গ্রুপ ব্যবস্থাপনা`, `সম্মিলিত রিপোর্ট`), eliminating dual-language clutter.
  - Active links feature an authoritative left-edge indicator bar (`before:w-1 before:bg-primary`).
- **Action-Oriented Header (`h-16`):**
  - Left: Desktop sidebar toggle (`PanelLeft` with `⌘B` tooltip), subtle vertical separator, and dynamic interactive route breadcrumbs (`Breadcrumb`) updating automatically per route.
  - Right:
    - Context-aware `+ নতুন` quick launcher dropdown for authorized roles (Person, Group, CSV Import).
    - Minimalist solid database connection indicator (discreet static beacon with tooltip, zero distracting pulse animations).
    - Theme switcher button with accessible tooltip.
    - User avatar menu (`Avatar` + `DropdownMenu`) displaying user initials, full name, email, role badge, shortcuts, and confirmed logout.
- **Main Viewport:** Solid matte surface container with `overflow-y-auto`, `scroll-pt-16` (to avoid anchor landing under sticky header), and `max-w-7xl` content margin.

### 4.2 Mobile Architecture (`< 768px` down to `320px`)
- **Sidebar Hidden:** The desktop sidebar is hidden (`hidden md:flex`) so small screens are not crushed.
- **Accessible Hamburger Trigger:** `AppHeader` renders a mobile menu toggle button with `aria-expanded` and `aria-label`.
- **Slide-Over Navigation Drawer:** Clicking the hamburger opens a slide-over modal drawer (`Sheet`) with pure Bengali labels and accessible focus management.
- **Keyboard & Touch Accessibility:** The mobile drawer traps focus, closes on `Escape` key press, closes upon clicking the backdrop, and automatically closes on route navigation changes.

---

## 5. Component Conventions & Mandatory shadcn/ui Rule

> [!IMPORTANT]
> **Mandatory Rule — shadcn/ui First for Everything:**
> 1. **Always use shadcn/ui first:** All UI components, interfaces, forms, dialogs, dropdowns, tables, and controls MUST use shadcn/ui components (`components/ui/*`). Install required official shadcn components via CLI (`pnpm dlx shadcn@latest add <component>`) whenever an uninstalled primitive is needed. Never reinvent standard controls from scratch.
> 2. **Compose new components from shadcn primitives:** When a new UI component, composite workflow, or complex pattern is required, compose it directly using shadcn primitives (e.g., `Dialog`, `Sheet`, `Table`, `Input`, `Select`, `DropdownMenu`, `Card`, `Badge`, `Tooltip`, `Form`) to build the custom component.
> 3. **Custom code only as an absolute last resort:** Never write custom raw UI elements from scratch unless it is genuinely impossible to construct or compose them using shadcn primitives. Even then, adhere strictly to the project design tokens, OKLCH CSS variables, and WCAG 2.2 AA accessibility standards.

### 5.1 Buttons (`components/ui/button.tsx`)
- **Shape:** Standard rounded perimeters (`rounded-md`, `calc(var(--radius) * 0.8)`). Avoid raw `rounded-none`.
- **Variants:**
  - `default`: Emerald brand fill (`bg-primary text-primary-foreground`).
  - `outline`: Neutral bordered button (`border-border bg-background hover:bg-muted`).
  - `secondary`: Subdued background fill (`bg-secondary text-secondary-foreground`).
  - `ghost`: Transparent action for header icons and table action rows.
  - `destructive`: Explicit high-contrast danger styling (`bg-destructive text-destructive-foreground`).
- **Interaction Feedback:** Button press incorporates subtle scaling (`motion-safe:active:scale-[0.98]`) over 150ms transitions.
- **Focus Ring:** Explicit high-contrast focus indicator (`focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2`).

### 5.2 Form Inputs & Controls
- **Label Association:** Every input must have a corresponding `<label htmlFor="id">` or be explicitly wrapped.
- **Focus Rings:** All `<input>`, `<select>`, and `<textarea>` elements must include `focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none`.
- **Error States:** Mark failing inputs with `aria-invalid="true"` and associate them with their error message via `aria-describedby="[error-id]"`.
- **Error Containers:** Use `role="alert"` and `aria-live="assertive"` for critical validation errors so screen readers announce them upon submission failure.

### 5.3 Data Tables (`app/(dashboard)/*`)
- **Container:** Wrap data grids in `<div className="overflow-x-auto">` with rounded border cards.
- **Headers:** All table header elements must specify `scope="col"` for assistive technology.
- **Row Hover:** Subtle transition hover (`hover:bg-muted/20 transition-colors`).
- **Truncated Content Access:** Never truncate cell contents without providing a reachable full-value mechanism (e.g., `<details><summary>` disclosure or accessible tooltip).

### 5.4 Destructive Action Confirmations
- **Strict Rule:** Deactivating accounts, deleting records, or discarding unsaved rosters must never happen silently on a single click.
- **Pattern:** Display an accessible confirmation modal (`role="dialog" aria-modal="true"`) stating the exact consequences (e.g., revocation of active login sessions) with distinct `বাতিল করুন` (Cancel) and `নিষ্ক্রিয় নিশ্চিত করুন` (Confirm) buttons.

---

## 6. Accessibility (WCAG 2.2 AA) Standards

1. **Accessible Names:** Every icon-only button must declare a clear, localized `aria-label` describing the action (e.g., `aria-label="নেভিগেশন মেনু খুলুন"`).
2. **Contrast Ratios:**
   - Text vs Background: Minimum `4.5:1` for regular text, `3:1` for large text (`>= 18.5px` bold or `24px`).
   - UI Components & Focus Rings: Minimum `3:1` against adjacent surface colors.
3. **Reduced Motion Support:**
   - Global stylesheet enforces zero transition/animation duration under `@media (prefers-reduced-motion: reduce)`.
   - Component-level animations utilize `motion-safe:` prefixes (e.g., `motion-safe:animate-pulse`).
4. **Live Regions:**
   - Background database health pills use `role="status"` and `aria-live="polite"`.
   - Form submission errors use `role="alert"` and `aria-live="assertive"`.

---

## 7. Synchronization with Documentation
- `DESIGN.md`: High-level product design reference and report specifications.
- `ui-context.md`: Technical implementation authority for components, tokens, typography, and accessibility.
- Update this document when new component primitives, tokens, or pattern conventions are established.
