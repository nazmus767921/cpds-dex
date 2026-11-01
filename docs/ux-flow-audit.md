# UX & Workflow Audit — Simplification Workstream

> **Audience:** AI coding agents and developers picking up the UX simplification work in a new session.
> **Status:** Audit complete, **not yet implemented**. Work through the phases in §8 in order and tick the checklists as you go.
> **Audit date:** 2026-11-01 · **Codebase state:** after Phase 8 (see `progress-tracker.md`).

---

## 0. Read this first (agent onboarding)

1. Follow the reading order in `AGENTS.md` (`project-overview.md` → `architecture.md` → `ui-context.md` → `code-standards.md` → `ai-workflow.md` → `progress-tracker.md`), then this file.
2. **This is Next.js 16** with breaking changes. Before you touch routing, `searchParams`, `params`, server actions or caching, read the guides in `node_modules/next/dist/docs/`. For example, `params` / `searchParams` are `Promise`s in page props.
3. **shadcn/ui first (mandatory).** The project uses shadcn with **Base UI** primitives (`components.json` → `"style": "base-sera"`). Install missing components with `pnpm dlx shadcn@latest add <name>`. Read `.agents/skills/shadcn/SKILL.md` before adding components.
   - `DropdownMenuLabel` must be inside `DropdownMenuGroup`.
   - When a `Button` renders a `Link` via `render={<Link …/>}`, pass `nativeButton={false}`.
4. **Do not change business rules.** The report ordering, group-leader exclusion, badge rules, readiness rules, RBAC matrix and snapshot behaviour all stay the same. This workstream changes **presentation, navigation and wording only**. The one exception is the new "current event" setting in §6.
5. Server-side authorization stays mandatory. Hiding a button is **not** authorization.
6. After each phase, run `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm build`. Then update `progress-tracker.md` and tick the checklist in §8.
7. Bengali typography rules from `ui-context.md` still apply: no `uppercase` or `tracking-wide` on Bengali text, use `tabular-nums` for numbers, and keep a 16px minimum on inputs.

**Data scale to design for** (from the seeded master dataset): ~548 people, 36 groups, ~509 regular members, about 14 members per group.

---

## 1. Design goal

> A non-technical office clerk must be able to finish the whole job **without training, without hunting through menus, and without meeting technical words.**

### The one real job (repeated per event)

```mermaid
flowchart LR
  A["1. Get people in<br/>(type or import Excel)"] --> B["2. Give top posts<br/>(উপ-প্রধান, সহকারী)"]
  B --> C["3. Make groups<br/>(leader + assistant + members)"]
  C --> D["4. Fix problems<br/>(missing badge, no assistant, unassigned)"]
  D --> E["5. Print / download reports"]
```

**Root cause of the complexity:** the app is organised around **database tables** (people, imports, groups, designations, three report types, history, audit), not around **this job**. Users therefore roam between pages to finish a single task.

### Design principles for every change

| # | Principle | Concretely |
|---|---|---|
| P1 | **Few destinations** | 4 main sidebar items plus an admin area |
| P2 | **One primary action per screen** | One filled `Button`; everything else is outline/ghost or in a `⋯` menu |
| P3 | **Fix it where you see it** | Every warning or problem has a button that goes straight to the place to fix it, already filtered |
| P4 | **Never ask twice** | Event details entered once; a person found once can be assigned right there |
| P5 | **Plain Bengali** | No developer terms and no English in brackets (glossary in §7) |
| P6 | **Always confirm, allow undo** | A toast after every mutation; `AlertDialog` for destructive actions |
| P7 | **No dead ends** | Empty states always offer the next action |

---

## 2. Current-state walkthrough (evidence)

Task: *"Add a new person to Group X and print that group's sheet."*

```mermaid
flowchart TD
  S[Sidebar: ব্যক্তি তালিকা] --> P1[Click নতুন ব্যক্তি] --> P2[Fill form, save]
  P2 --> G1[Sidebar: গ্রুপ ব্যবস্থাপনা] --> G2[Find group in table] --> G3[Open group]
  G3 --> G4[Click সদস্য যোগ করুন] --> G5[Search the same person again] --> G6[Pick role, save]
  G6 --> R1[Click রিপোর্ট প্রিভিউ ও রপ্তানি] --> R2["New page /reports/groups/[id]"]
  R2 --> R3[Find export button] --> R4[Dialog: retype event name/date] --> R5[Download]
```

**Today:** 4 page changes, 3 dialogs, ~14 clicks, and the same person searched for twice.
**Target:** 1 page, ~4 clicks.

### Current route / navigation inventory

| Sidebar item (current) | Route | Notes |
|---|---|---|
| ড্যাশবোর্ড | `/dashboard` | Developer-oriented content (see H2) |
| ব্যক্তি তালিকা | `/people` | No group column, no group assignment |
| সিএসভি ইম্পোর্ট | `/imports`, `/imports/new`, `/imports/[id]` | CSV only |
| গ্রুপ ব্যবস্থাপনা | `/groups`, `/groups/[id]` | Manage membership |
| সম্মিলিত রিপোর্ট | `/reports/combined` | Export button buried |
| গ্রুপ রিপোর্ট | `/reports/groups`, `/reports/groups/[id]` | Duplicates the groups list and group detail |
| প্রতিবেদন ইতিহাস | `/reports/history`, `/reports/history/[id]` | |
| ব্যবহারকারী ব্যবস্থাপনা | `/users` | Admin |
| পদবি ক্যাটালগ | `/designations` | Rarely-used configuration, shown to everyone with `people:view` |
| অডিট লগ | `/audit-logs` | Admin |
| সিস্টেম সেটিংস | `/settings` | **Route does not exist → 404** |

---

## 3. Findings

Each finding has an ID. Reference the IDs in commits and in `progress-tracker.md`.

### 🔴 Critical — broken behaviour / dead ends

#### C1 — Header "+ নতুন" quick actions do nothing
- **Where:** `components/layout/app-header.tsx` (lines ~269–298) links to `/people?action=new` and `/groups?action=new`.
- **Problem:** No page reads `action=new`. The user lands on the list and no form opens.
- **Fix:** On `/people` and `/groups`, read `searchParams.action` (a Promise in Next 16) on the server page and pass `defaultOpen` down. For `/people` that's `PeopleDirectoryClient` → `PersonSheetForm`; for `/groups` it's `CreateGroupDialog`. Once the form opens, clear the param with `router.replace` so a refresh doesn't reopen it. Alternative: replace the links with a global dialog launcher. Either works; the user must see the form open.
- **Acceptance:** From any page, header → "নতুন ব্যক্তি নিবন্ধন" opens the create-person sheet, and "নতুন গ্রুপ তৈরি" opens the create-group dialog.

#### C2 — Sidebar links to a non-existent `/settings`
- **Where:** `components/layout/app-sidebar.tsx`, `adminNavItems` (`/settings`).
- **Fix:** Remove the item now. Phase B replaces it with the consolidated admin page (§5.1), which also holds the "current event" settings.
- **Acceptance:** No sidebar link returns 404 for any role.

#### C3 — Breadcrumb shows raw database IDs
- **Where:** `components/layout/app-header.tsx`, `breadcrumbs` `useMemo`. Unknown segments fall back to `decodeURIComponent(seg)`, so UUIDs on `/groups/[id]`, `/imports/[id]`, `/reports/history/[id]` and `/reports/groups/[id]` appear as-is.
- **Fix:** Use human labels for dynamic segments. Options: (a) when a segment looks like an ID, show a generic label (`বিস্তারিত`); or (b) let pages supply a title through a small client context / `BreadcrumbTitle` setter. Option (b) is preferred because it can show the leader's name for group pages.
- **Acceptance:** No UUID is ever visible in the header.

#### C4 — Native `confirm()` / `alert()` dialogs
- **Where:**
  - `features/groups/components/group-header-card.tsx` (archive group: `confirm` + `alert`)
  - `features/groups/components/roster-table.tsx` (~line 80, remove member)
  - `features/imports/components/import-preview-step.tsx` (~line 87, cancel import)
  - Also check `features/people/components/person-archive-dialog.tsx` (~line 37) for `alert(` usage.
- **Fix:** Install `alert-dialog` and `sonner`. Use `AlertDialog` for confirmations and a toast for results/errors. Mount `<Toaster />` once in `app/layout.tsx`.
- **Acceptance:** `confirm(` and `alert(` no longer appear anywhere in `app/`, `features/` or `components/` (excluding `components/ui/alert.tsx`).

### 🟠 High — navigation & structure (the "roaming" problem)

#### H1 — Too many sidebar items (11)
- **Where:** `components/layout/app-sidebar.tsx`.
- **Problem:** Three separate report entries, plus import, designations, audit and settings. A clerk doesn't know which "report" to pick.
- **Fix:** See §5.1. Use 4 main items (হোম, সদস্য, গ্রুপ, রিপোর্ট) plus **প্রশাসন** for admins only.

#### H2 — The dashboard is a developer screen
- **Where:** `app/(dashboard)/dashboard/page.tsx`.
- **Problem:** It shows the "ফেজ ১ — ডাটাবেজ, অথেনটিকেশন ও আরবিএসি সক্রিয়" badge, raw permission codes (`people:create`…), PostgreSQL latency in ms, file paths (`docs/references/*.pdf`), the user count and the audit-event count. None of this tells the user what to do next.
- **Fix:** Replace it with the task checklist Home (§5.2).

#### H3 — You can't see or set a person's group from the People screen
- **Where:** `features/people/components/people-table.tsx`, `person-sheet-form.tsx`, `people-directory-client.tsx`, `features/people/services/people-service.ts`.
- **Problem:** There is no "group" column, no "unassigned" filter and no assign action. Placing someone in a group forces a trip to `/groups/[id]`.
- **Fix:** See §5.3.

#### H4 — Group membership and group reports live in two places
- **Where:** `/groups` and `/groups/[id]` (manage) vs `/reports/groups` and `/reports/groups/[id]` (preview/export).
- **Fix:** Merge. The group page gets a download menu (§5.4). Use `/reports` only for the combined report and the "all groups" bundle. Turn `/reports/groups/[id]` into a redirect to `/groups/[id]`, and `/reports/groups` into a redirect to `/reports`. Keep the API routes unchanged.

#### H5 — The combined report's main action is buried
- **Where:** `app/(dashboard)/reports/combined/page.tsx`. The `ExportReportDialog` trigger sits inside `features/reports/components/combined-report-preview-table.tsx` (~line 136), below 4 metric cards and the warning list.
- **Fix:** Covered by the report centre (§5.5). The download action must be visible without scrolling.

#### H6 — Readiness warnings aren't actionable
- **Where:** `features/reports/components/readiness-alert-card.tsx`, `group-readiness-card.tsx`. Issue codes come from `domain/reports/readiness-validator.ts` / `group-engine.ts`.
- **Problem:** Warnings are plain text lists, so the user has to hunt for where to fix each one.
- **Fix:** Map every issue code to a fix link (table in §5.2). Group issues by code with a count, e.g. "১৮ জন কোনো গ্রুপে নেই [গ্রুপে দিন →]" rather than 18 bullet lines.

#### H7 — Event details retyped in every export dialog, free-text date
- **Where:** `features/reports/components/export-report-dialog.tsx`, `group-export-dialog.tsx`. Defaults are hard-coded in `features/reports/schemas/report-export-schema.ts` (`defaultReportMetadata`, including the placeholder date `০১/১১/২০২৬`).
- **Problem:** The same 4 fields are retyped for the combined report, each group and all groups. The date is free text, so reports for one event can end up with different headers.
- **Fix:** Store a shared **current event** in the database (decision recorded in §6) and edit it in one place with a date picker. Export dialogs drop the form; at most they show a read-only summary with a "পরিবর্তন" link.

#### H8 — Adding members is one person per dialog
- **Where:** `features/groups/components/add-member-dialog.tsx` (single `selectedPersonId`, plus a role `Select` shown first).
- **Problem:** A ~14-member group needs ~14 dialog round-trips, and the role selector comes before the person, which is backwards.
- **Fix:** An inline multi-select search above the member table (§5.4). Everyone is added as `regular_member` by default; promotion to assistant is a row action. If no assistant exists yet, show "সহকারী করুন" prominently on each row.
- **Server:** Add a bulk action (e.g. `addMembersToGroupAction({ groupId, personIds[] })`) that wraps the existing `addMemberToGroup` logic in **one transaction** and writes one audit event per membership. Reuse `validateMembershipEligibility`; don't duplicate rules.

#### H9 — Two breadcrumbs on one page
- **Where:** In-page `<nav aria-label="Breadcrumb">` in `app/(dashboard)/groups/[id]/page.tsx` and `app/(dashboard)/reports/combined/page.tsx` (check other pages too), in addition to the header breadcrumb. They also disagree: হোম vs ড্যাশবোর্ড.
- **Fix:** Keep the header breadcrumb only (after the C3 fix) and delete the in-page breadcrumbs. Keep a single `←` back button on detail pages.

### 🟡 Medium — language & clarity

| ID | Current (examples, with location) | Replace with |
|---|---|---|
| L1 | "এক্সেল শীট স্লাগ (Sheet Slug)", "এক্সপোর্ট সনাক্তকারী" — `reports/groups/page.tsx`, `group-header-card.tsx`, `edit-slug-dialog.tsx` | **ফাইলের নাম**. Hide it under `⋯ → আরও অপশন` and show it only in the download menu tooltip |
| L2 | "স্ন্যাপশট", "কেবল স্ন্যাপশট সংরক্ষণ", "সংস্করণ নোট" — export dialogs, history pages | **সংরক্ষিত কপি**. Remove the "save snapshot only" button; a copy is already saved automatically on download |
| L3 | "সিএসভি ইম্পোর্ট", "কলাম ম্যাপিং" — sidebar, imports pages, wizard | **এক্সেল/ফাইল থেকে তালিকা আনুন**, **কলাম মিলিয়ে নিন** |
| L4 | "রোস্টার", "রোজগার রোস্টার" — group pages, add-member dialog | **সদস্য তালিকা** |
| L5 | "৪-স্তরীয় বিন্যাস ইঞ্জিন সক্রিয়", status "পর্যবেক্ষণ" — readiness card, group reports table | Remove the first; use **ঠিক করা দরকার** for the second |
| L6 | English in brackets: "(Export)", "(Group Reports)", "(PDF)", "(XLSX)", "(RBAC Permissions)", "(CSV Import)", "(Status: …)" | Bengali only. Format names on download buttons may stay as **PDF** / **Excel** without brackets |
| L7 | Long policy paragraphs on screen — group-leader report rule `Alert` in `group-header-card.tsx`; "অনুরোধ নীতি অনুযায়ী…" in `readiness-alert-card.tsx` | One short line + an ⓘ `Tooltip` |
| L8 | DB status pill in the header, raw `admin` role code badge and ⌘B shortcut item in the user menu (`app-header.tsx`) | Remove from the normal UI. Show a destructive banner **only** when `/api/health` reports disconnected |
| L9 | Page subtitles that describe the system ("কেন্দ্রীয় ব্যক্তি ডাটাবেজ অনুসন্ধান, ফিল্টারিং এবং তথ্য ব্যবস্থাপনা।") | Either delete, or say what the user can do ("এখানে সদস্য খুঁজুন, যোগ করুন ও গ্রুপে দিন") |

### 🟢 Low — polish

| ID | Issue | Fix |
|---|---|---|
| P-1 | People table: actions hidden behind `⋯`, clicking a row does nothing | Clicking a row opens the person panel (§5.3); keep `⋯` for secondary actions |
| P-2 | No global search | `Ctrl+K` command palette + a search field in the header (§5.6) |
| P-3 | Silent saves (dialogs just close) | Sonner toast with a specific message and **পূর্বাবস্থা (undo)** where reversible (add/remove member, assistant change) |
| P-4 | Import wizard always shows the mapping step | Skip step 2 when every required field (`name`, `ansar_id`) was auto-mapped; show a collapsible "কলাম মিলিয়ে দেখুন" link on the preview step instead |
| P-5 | CSV only | Also accept `.xlsx` (the server can parse it with the existing `exceljs` dependency, converting to the same row shape before `createImportBatch`). Keep all values as text (no number/date coercion), the same as CSV |
| P-6 | Weak empty states | Every empty table shows a next action (e.g. "এখনো কোনো গ্রুপ নেই — [প্রথম গ্রুপ তৈরি করুন]") |
| P-7 | Pagination footer shows "পৃষ্ঠা X এর Y" in a flipped order | Use "পৃষ্ঠা ১ / ১১" |
| P-8 | People page uses its own `container mx-auto p-*` wrapper unlike other pages | Use the same page padding as the app shell |

---

## 4. Target information architecture

```mermaid
flowchart TD
  H["🏠 হোম /dashboard<br/>checklist + quick actions"]
  P["👥 সদস্য /people<br/>list · panel · bulk assign · import"]
  G["🗂️ গ্রুপ /groups → /groups/[id]<br/>manage + download in one page"]
  R["🖨️ রিপোর্ট /reports<br/>event info · readiness · downloads · history"]
  A["⚙️ প্রশাসন /admin (admin only)<br/>tabs: ব্যবহারকারী · পদবি · অডিট লগ · আমদানির ইতিহাস"]
  H --> P & G & R
  P -- "assign group inline" --> G
  R -- "fix link" --> P & G
```

### Route changes

| Current | New behaviour |
|---|---|
| `/dashboard` | Rebuilt as the Home checklist (keep the URL) |
| `/imports` | Moves to the admin area (`/admin?tab=imports` or keep `/imports` but drop it from the sidebar). The import entry point becomes a button on `/people` |
| `/imports/new` | Keep (wizard). Opened from `/people` → "ফাইল থেকে আনুন" |
| `/reports/combined` | Becomes part of `/reports`. Redirect `/reports/combined` → `/reports` (the preview can open as a `Sheet`/dialog or `/reports/preview/combined`) |
| `/reports/groups` | Redirect → `/reports` |
| `/reports/groups/[id]` | Redirect → `/groups/[id]` |
| `/reports/history` | Shown as a "আগের রিপোর্ট" section/tab on `/reports`. Keep `/reports/history/[id]` for detail |
| `/users`, `/designations`, `/audit-logs` | Grouped under **প্রশাসন**. Either a tabbed `/admin` page or keep the routes with a shared sub-navigation (`Tabs`). Your choice; don't break existing links |
| `/settings` | Removed (C2). Event settings live on `/reports` |

> Keep all `app/api/**` routes unchanged. They are used by export dialogs and tests.

---

## 5. Target screen specs

### 5.1 App shell
- **Sidebar** (`app-sidebar.tsx`): `হোম`, `সদস্য`, `গ্রুপ`, `রিপোর্ট`, then a separator and `প্রশাসন` (admin only). Each stays permission-filtered.
- Keep collapse/rail behaviour. Remove the "v১.০" footer clutter, or keep it muted.
- **Header** (`app-header.tsx`):
  - Left: breadcrumb (with C3 fixed).
  - Centre/right: **search field** that opens the command palette (§5.6).
  - Right: `+ নতুন` menu (with C1 fixed), theme toggle, user menu (name, role label in Bengali, logout).
  - Remove: DB pill (L8), raw role code badge, ⌘B menu item, and the "সম্মিলিত রিপোর্ট দেখুন" entry from the "+ নতুন" menu (it isn't a "new" action).
  - Add: a global destructive `Alert` banner under the header only when the DB health check fails.

### 5.2 Home (`/dashboard`) — event checklist

```
┌─────────────────────────────────────────────────────────────┐
│  স্বাগতম, {name}                                             │
│  চলতি অনুষ্ঠান: {eventName} · {reportDate}   [পরিবর্তন]      │
│                                                             │
│  রিপোর্ট প্রস্তুতি  ████████████░░░░  ৪/৫ সম্পন্ন            │
│                                                             │
│  ✅ ১. সদস্য তালিকা যোগ হয়েছে (৫৪৮ জন)                      │
│  ✅ ২. উপ-প্রধান ও সহকারী উপ-প্রধান নির্ধারিত                 │
│  ✅ ৩. ৩৬টি গ্রুপ তৈরি                                        │
│  ⚠️ ৪. সমস্যা ঠিক করুন                                       │
│       • ১৮ জন কোনো গ্রুপে নেই            [গ্রুপে দিন →]      │
│       • ২টি গ্রুপে সহকারী নেই            [ঠিক করুন →]        │
│       • ৩ জনের ব্যাজ নম্বর নেই            [ঠিক করুন →]        │
│  ⬜ ৫. রিপোর্ট ডাউনলোড                   [রিপোর্ট তৈরি করুন] │
│                                                             │
│  [+ নতুন সদস্য]   [+ নতুন গ্রুপ]   [ফাইল থেকে আনুন]          │
└─────────────────────────────────────────────────────────────┘
```

- Build it from shadcn `Card`, `Progress`, `Badge`, `Button`; use `Item`/list rows if available.
- **Data:** reuse `getCombinedReportData(actor).readiness` (counts + issues) and `getAllGroupsReportData` (group issues). Don't write new validation logic. Only aggregate on the server page.
- Step completion rules:
  1. active people > 0
  2. `tierCounts.deputyHead ≥ 1` and no `MISSING_DEPUTY_HEAD`
  3. active groups > 0
  4. no warning/error issues
  5. a `report_runs` row exists for the current event (or just "available" when 1–4 pass)
- Viewers see the same checklist, but fix buttons that need edit permissions are hidden or replaced with "সম্পাদকের সাথে যোগাযোগ করুন".

**Issue code → fix link mapping** (shared helper, e.g. `features/reports/lib/issue-fix-links.ts`, also used by the report centre):

| Issue code | Bengali summary | Fix link |
|---|---|---|
| `UNASSIGNED_ACTIVE_PERSONNEL` | "{n} জন কোনো গ্রুপে নেই" | `/people?filter=unassigned` |
| `MISSING_BADGE_NUMBER` | "{n} জনের ব্যাজ নম্বর নেই" | `/people?filter=no-badge` |
| `DUPLICATE_BADGE_NUMBER` | "{n}টি ব্যাজ নম্বর একাধিকবার আছে" | `/people?filter=duplicate-badge` |
| `MISSING_DEPUTY_HEAD` | "উপ-প্রধান নির্ধারিত হয়নি" | `/people` (open the filter/panel to set designation) |
| `GROUP_MISSING_ASSISTANT_LEADER` | "{n}টি গ্রুপে সহকারী নেই" | one group → `/groups/{id}`; many → `/groups?filter=needs-assistant` |
| `GROUP_NO_MEMBERS` | "{n}টি গ্রুপে কোনো সদস্য নেই" | `/groups?filter=empty` |
| `GROUP_MISSING_LEADER` / `INACTIVE_GROUP_LEADER` | "{n}টি গ্রুপের লিডার নেই/নিষ্ক্রিয়" | `/groups/{id}` |

> All the `?filter=` values above are new and must be supported by the target pages (§5.3, §5.4). Verify the exact issue codes and payload shapes in `domain/reports/types.ts` before implementing.

### 5.3 সদস্য (`/people`)

- **Header row:** title "সদস্য" + total count; primary `[+ নতুন সদস্য]`; outline `[ফাইল থেকে আনুন]` → `/imports/new`.
- **Search** (existing) + **quick filter chips** (`ToggleGroup` or `Tabs`): `সব · গ্রুপহীন · ব্যাজ নেই · একই ব্যাজ · আর্কাইভ`. Sync them with the URL (`?filter=` and `?q=`) so Home fix links work. Keep the designation filter, but move it into a "আরও ফিল্টার" `Popover`.
- **Table columns:** ক্র. নং · নাম · পদবি(+badge colour) · ব্যাজ নং · **গ্রুপ** (leader name + badge as a link to `/groups/[id]`, a "লিডার" badge for leaders, or a muted "গ্রুপ নেই" chip) · মোবাইল · `⋯`.
  - Drop the "অবস্থা" column when the filter isn't "আর্কাইভ"/"সব". Show the archived state through row styling.
  - **Server:** extend `findPeople` in `features/people/services/people-service.ts` to return the active group (via `group_memberships`, plus `groups.leaderPersonId` for leaders) and to support the new filters. Keep `sortBy: "hierarchy"`.
- **Row click** opens a right-side `Sheet` (a view mode of the existing `PersonSheetForm`, or a new `PersonPanel`) with:
  - Profile fields (read view, with `[সম্পাদনা]` switching to the edit form).
  - **গ্রুপ:** a searchable `Combobox` of active groups (label: leader name + badge), plus "গ্রুপ থেকে সরান". Call the existing group actions (add/transfer/remove); don't add new rules. Hide it for people who are a group leader or hold a top designation, and explain why in one line.
  - Archive/restore (admin) in a `⋯` menu with an `AlertDialog`.
  - This panel replaces `PersonDetailsDialog`. Remove the dialog once the panel covers it.
- **Create form:** add an optional **গ্রুপ** combobox, so creation and assignment happen in one save. Run it as a transaction on the server, or chain the existing actions with clear error handling.
- **Bulk selection:** checkbox column, then a sticky action bar: "{n} জন নির্বাচিত · [গ্রুপে দিন ▾] [আর্কাইভ]". Bulk assign uses the bulk action from H8.

### 5.4 গ্রুপ (`/groups`, `/groups/[id]`)

**List (`/groups`):**
- Columns: ক্র. · গ্রুপ লিডার (name + badge) · সহকারী (name or a "নেই" warning chip with an inline `[নির্ধারণ করুন]` link) · সদস্য সংখ্যা · অবস্থা (`প্রস্তুত` / `ঠিক করা দরকার`) · row click opens the group.
- Quick filters: `সব · সহকারী নেই · সদস্য নেই` (URL `?filter=` for Home links).
- Remove the 3 KPI cards, or reduce them to a single summary line.
- `[+ নতুন গ্রুপ]` is the primary button (C1 deep link).

**Detail (`/groups/[id]`) — single column, top to bottom:**

```
┌──────────────────────────────────────────────────────────────┐
│ ←  গ্রুপ লিডার: নাজমুস সাকিব (ব্যাজ ১৬/২) ⓘ      ✅ প্রস্তুত │
│                                  [⬇ ডাউনলোড ▾]  [⋯]           │
├──────────────────────────────────────────────────────────────┤
│ সহকারী: রহিম উদ্দিন (১৬/৩)  [পরিবর্তন]       সদস্য: ১৪ জন     │
├──────────────────────────────────────────────────────────────┤
│ 🔍 [নাম/ব্যাজ/আইডি লিখে সদস্য যোগ করুন…   ] [যোগ করুন (৩)]    │
├──────────────────────────────────────────────────────────────┤
│ ক্র. │ ব্যাজ │ নাম           │ মোবাইল │                        │
│ ১   │ ১৬/৩  │ রহিম (সহকারী) │ …      │ ⋯                      │
│ ২   │ ১৬/৪  │ …             │ …      │ [সহকারী করুন] ⋯         │
└──────────────────────────────────────────────────────────────┘
```

- **ⓘ tooltip next to the leader:** "গ্রুপ লিডারের নাম রিপোর্টে ছাপা হয় না; শুধু ফাইলের নাম হিসেবে ব্যবহৃত হয়।" This replaces the policy `Alert` (L7).
- **Readiness status chip** at the top right, from the same group issues. If not ready, show one line underneath listing the issues with fix actions (e.g. "সহকারী নেই — নিচের তালিকা থেকে একজনকে সহকারী করুন").
- **Download menu** (`DropdownMenu`): `PDF ডাউনলোড`, `Excel ডাউনলোড`. Call the existing `/api/reports/groups/[id]/pdf|xlsx` with the **current event** (§6) and no dialog. Show a toast while generating and on success or error. Reuse the filename handling from `group-export-dialog.tsx` (RFC 5987 headers).
- **Inline multi-add:** a shadcn `Combobox` (multiple) or `Command` inside a `Popover`, over `listEligibleMembers(id)`, with selected people shown as chips. Clicking `যোগ করুন (n)` calls the bulk add server action (H8). Then the list refreshes and a toast appears with undo.
- **`⋯` menu (secondary):** লিডার পরিবর্তন (existing `EditLeaderDialog`), ফাইলের নাম পরিবর্তন (existing `EditSlugDialog`, relabelled per L1), গ্রুপ আর্কাইভ (`AlertDialog`, C4).
- **Remove:** the 3-card header grid in `group-header-card.tsx`, the in-page breadcrumb, the "রিপোর্ট প্রিভিউ ও রপ্তানি" link to `/reports/groups/[id]`, and the h1 "গ্রুপ রোস্টার ব্যবস্থাপনা" (the leader name is the title).
- **Row actions:** `সহকারী করুন` (visible directly when the group has no assistant; otherwise in `⋯`), `অন্য গ্রুপে পাঠান` (existing transfer dialog), `গ্রুপ থেকে সরান` (`AlertDialog` + undo toast).
- **Optional:** a `প্রিভিউ` item in the download menu that opens the existing `GroupReportPreviewTable` in a `Sheet`.

### 5.5 রিপোর্ট (`/reports`) — one report centre

```
① চলতি অনুষ্ঠানের তথ্য                                  [সম্পাদনা]
   অনুষ্ঠান: বার্ষিক সমাবেশ ২০২৬ · বিভাগ: … · স্থান: … · তারিখ: ০১/১১/২০২৬

② প্রস্তুতি
   ✅ সব ঠিক আছে        — or —   ⚠️ ৩টি বিষয় ঠিক করা দরকার  [দেখুন]
                                   (grouped issues with fix links, §5.2 table)

③ রিপোর্ট ডাউনলোড
   ┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐
   │ সম্মিলিত তালিকা    │ │ সকল গ্রুপ         │ │ একটি গ্রুপ        │
   │ {n} জন            │ │ {n}টি গ্রুপ       │ │ [গ্রুপ বাছুন ▾]   │
   │ [PDF] [Excel]     │ │ [PDF][Excel][ZIP] │ │ [PDF] [Excel]     │
   │ [প্রিভিউ]          │ │                  │ │                  │
   └──────────────────┘ └──────────────────┘ └──────────────────┘

④ আগের রিপোর্ট  (last 5 report_runs: type · event · date · who · [আবার ডাউনলোড])
   [সব দেখুন →] /reports/history
```

- **① Event info:** read-only summary; `[সম্পাদনা]` opens a `Dialog` (or inline form) with event name, division, location and **date picker** (`Popover` + `Calendar`, displayed in Bengali digits as `dd/mm/yyyy`). Saving updates the shared current event (§6). Only users with the new edit permission see `[সম্পাদনা]`.
- **② Readiness:** reuse `CombinedReportReadiness` + group issues, with grouped messages and fix links. **Don't block downloads.** Warnings stay non-blocking, per existing policy.
- **③ Downloads:** buttons call the existing API routes directly with the current event metadata. No metadata form. Show a loading state on the clicked button and a toast on completion. Snapshots are still recorded automatically by the API routes (existing behaviour).
- **Combined preview:** `[প্রিভিউ]` opens the existing `CombinedReportPreviewTable` in a large `Sheet`/`Dialog`, or at `/reports/preview/combined`. Remove the tier-count card wall; one line of counts is enough.
- **Remove:** the "কেবল স্ন্যাপশট সংরক্ষণ" button (L2) and the per-dialog notes field. If notes are still wanted, add an optional "মন্তব্য" to the event settings instead.
- **④ History:** the last 5 runs inline, with the full list at `/reports/history` (keep it, but relabel per L2 and link it from here rather than the sidebar).

### 5.6 Global helpers

| Helper | Component(s) | Spec |
|---|---|---|
| Command palette | `command` + `dialog` | `Ctrl/⌘+K` or a click on the header search. Sections: **সদস্য** (server search by name / Ansar ID / badge / phone via the existing `getPeopleAction`, debounced, top 8), **গ্রুপ** (by leader name/badge), **কাজ** (নতুন সদস্য, নতুন গ্রুপ, ফাইল থেকে আনুন, রিপোর্ট). Selecting a person opens `/people?person={id}` with the panel open |
| Toasts | `sonner` | Specific Bengali messages: "রহিম উদ্দিন গ্রুপে যুক্ত হয়েছেন", "৩ জন সদস্য যুক্ত হয়েছেন", with `[পূর্বাবস্থা]` where reversible |
| Confirmations | `alert-dialog` | All destructive actions (archive person/group, remove member, cancel import) |
| Empty states | `empty` (if available) or `Card` | Message + primary next action |
| Date picker | `popover` + `calendar` | Report date only |

Components to install (check `components/ui/` first; currently present: alert, avatar, badge, breadcrumb, button, card, dialog, dropdown-menu, input, label, progress, select, sheet, table, tabs, tooltip):

```bash
pnpm dlx shadcn@latest add alert-dialog sonner command popover calendar checkbox combobox toggle-group separator empty
```

Install only what each phase needs. If `combobox` or `empty` aren't in the registry for this style, compose them from `Popover` + `Command` and `Card`.

---

## 6. Decision: shared "current event" settings (CONFIRMED)

**Decision (product owner, 2026-11-01):** Store the report event metadata **in the database, shared by all users** (not per browser).

**Implementation guidance:**
- **Schema:** a new single-row table in `server/db/schema/reports.ts` (or a new `settings.ts`), e.g. `report_event_settings`:
  - `id` (fixed singleton key), `event_name`, `division_name`, `location_name`, `report_date` (store an ISO `date`; render in Bengali digits), optional `notes`, `updated_by`, `updated_at`.
  - Generate a migration with `pnpm db:generate`, review it, then run `pnpm db:migrate`. Read `.agents/skills/drizzle/SKILL.md` first.
- **Service:** `getCurrentReportEvent()` returns the row, falling back to `defaultReportMetadata` when empty. `updateCurrentReportEvent(actor, input)` validates with the existing `reportExportSchema` (adapted for an ISO date) and writes an audit event `report_event.updated` with before/after.
- **Permission:** add `reports:configure` to `domain/authorization` for **Admin and Editor**; Viewers can read only. Update the matrix in `project-overview.md` §3 and `architecture.md` if they list permissions. Enforce it on the server action.
- **Usage:**
  - Every export/download call uses the stored event by default.
  - API routes keep accepting a metadata body (backward compatible, and tests depend on it). The client sends the stored values.
  - Snapshots keep freezing the metadata used at download time (existing behaviour).
- **Defaults:** remove the hard-coded future placeholder date from `defaultReportMetadata`; default to today's date.

---

## 7. Plain-language glossary (use consistently)

| Avoid | Use |
|---|---|
| ব্যক্তি তালিকা / পার্সোনেল / কর্মী (mixed) | **সদস্য** (nav), **ব্যক্তি** only where it means a person record |
| রোস্টার | **সদস্য তালিকা** |
| স্লাগ / এক্সপোর্ট সনাক্তকারী / শীট স্লাগ | **ফাইলের নাম** |
| স্ন্যাপশট / সংস্করণ | **সংরক্ষিত কপি** |
| সিএসভি ইম্পোর্ট / ম্যাপিং | **ফাইল থেকে আনুন** / **কলাম মিলিয়ে নিন** |
| রপ্তানি (Export) / প্রতিবেদন রপ্তানি | **ডাউনলোড** |
| প্রতিবেদন / রিপোর্ট (mixed) | **রিপোর্ট** everywhere |
| অন্তর্ভুক্তহীন কর্মী (বাদ) | **গ্রুপে নেই** |
| পর্যবেক্ষণ | **ঠিক করা দরকার** |
| প্রস্তুতি ও স্বাস্থ্য | **প্রস্তুতি** |
| আর্কাইভড / আর্কাইভ | **আর্কাইভ** (keep, it's widely understood); restore = **ফিরিয়ে আনুন** |
| পদক্ষেপ (column header) | Leave the header empty, with the `⋯` button `aria-label="আরও অপশন"` |

Rules: no English in brackets; format names `PDF` / `Excel` / `ZIP` are fine on buttons; numbers on screen should use Bengali digits consistently (follow the existing `enToBnDigits`).

---

## 8. Implementation plan & checklists

Do the phases in order. Each phase must leave the app building and tests passing. Add or adjust Vitest tests alongside: unit tests for new helpers (issue-fix-links, event settings service, bulk add), and update existing tests that assert removed UI text.

### Phase A — Fix broken things (small)
- [ ] C1 `?action=new` opens the create-person sheet / create-group dialog
- [ ] C2 remove the `/settings` sidebar link
- [ ] C3 no UUIDs in the header breadcrumb
- [ ] C4 install `alert-dialog` + `sonner`, mount `<Toaster />`, replace every `confirm()` / `alert()`
- [ ] H9 remove in-page breadcrumbs
- [ ] Verify: typecheck, lint, test, build; update `progress-tracker.md`

### Phase B — Simplify the shell & language (medium)
- [ ] H1 new 4-item sidebar + admin area (§4, §5.1); add redirects for moved routes
- [ ] H2 Home checklist (§5.2) with the shared `issue-fix-links` helper
- [ ] L8 header clean-up (DB pill → failure banner only, role code, ⌘B item)
- [ ] L1–L7, L9 wording pass across all pages using the §7 glossary
- [ ] Verify + tracker update

### Phase C — People page (medium)
- [ ] `findPeople` returns the active group; new filters `unassigned`, `no-badge`, `duplicate-badge`, `archived`; URL-synced `?filter=` / `?q=` / `?person=`
- [ ] Group column + filter chips
- [ ] Row click → person panel with inline group assignment (replaces `PersonDetailsDialog`)
- [ ] Optional group field in the create form
- [ ] Bulk select + "গ্রুপে দিন"
- [ ] "ফাইল থেকে আনুন" button on the page
- [ ] Verify + tracker update

### Phase D — Group page (medium)
- [ ] Bulk add server action (transactional, audited, reuses eligibility validation) + tests
- [ ] `/groups` list: filters `needs-assistant`, `empty`; simplified columns; KPI cards removed
- [ ] `/groups/[id]` single-column layout, inline multi-add, download menu, `⋯` secondary actions, ⓘ policy tooltip
- [ ] Redirect `/reports/groups/[id]` → `/groups/[id]`
- [ ] Verify + tracker update

### Phase E — Report centre + event settings (medium)
- [ ] §6 schema + migration + service + `reports:configure` permission + audit + tests
- [ ] `/reports` page (§5.5): event card with date picker, grouped readiness with fix links, 3 download cards, recent history
- [ ] Export dialogs replaced by direct downloads using the stored event; "snapshot only" removed
- [ ] Redirect `/reports/combined` and `/reports/groups` → `/reports`
- [ ] Update `project-overview.md` / `architecture.md` for the new permission and table
- [ ] Verify + tracker update

### Phase F — Global helpers (medium)
- [ ] Command palette (`Ctrl+K`) + header search field
- [ ] `.xlsx` import support (text-preserving) + skip the mapping step when auto-mapping is complete
- [ ] Empty states with next actions across all lists
- [ ] Undo on reversible group actions
- [ ] Verify + tracker update

---

## 9. Success criteria (measure after Phase F)

| Task | Before | Target |
|---|---|---|
| Add a new person to a group and download that group's sheet | 4 pages, ~14 clicks, search twice | 1–2 pages, ≤ 5 clicks |
| Put 15 people into a group | 15 dialogs | 1 search box, multi-select, 1 click |
| Find out what blocks the report and fix it | Read a list, hunt for each fix | Home → "ঠিক করুন" → already-filtered screen |
| Download combined + all groups for one event | Event details typed 2–3 times on 2 pages | Typed once; 2 clicks on `/reports` |
| Find a specific person from anywhere | Navigate to People, search | `Ctrl+K`, type, Enter |
| Sidebar choices for an editor | 7 | 4 |
| Technical words visible to a clerk | many (§3 L1–L9) | 0 |
| Native browser popups | 4+ | 0 |

Also run the `better-interface` / `better-accessibility` skills on the redesigned screens before you close the workstream. Keyboard-only use must cover search → assign → download end to end.
