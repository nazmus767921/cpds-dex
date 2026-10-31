# Design System — People Information Management & Organizational Reporting System

> **Implementation Note:** For detailed component styling, Tailwind CSS tokens, responsive drawer mechanics, and WCAG 2.2 AA accessibility rules, refer to [ui-context.md](ui-context.md).

## 1. Product design direction

Design a serious, modern administrative application for day-to-day people and group management. The interface should feel trustworthy, calm, efficient, and document-oriented—not like a marketing website or a consumer social application.

The primary user is an administrator/editor performing repetitive tasks: finding a person, correcting an identifier, assigning a group, reviewing a roster, importing a CSV, and printing an official report. Optimize for clarity, scanability, error prevention, and speed.

Use **shadcn/ui** as the component foundation and Tailwind CSS for layout and styling. Keep components composable and avoid replacing accessible shadcn primitives with custom controls without a strong reason.

## 2. Visual principles

1. **Information first:** Use clear headings, compact metadata, readable tables, and obvious primary actions.
2. **Quiet surfaces:** Use neutral page backgrounds, white/near-white surfaces, subtle borders, and restrained elevation. Avoid excessive shadows and decorative gradients.
3. **Consistent hierarchy:** Page title, description, primary action, filters, data surface, pagination, and contextual actions should follow predictable patterns.
4. **Colour with meaning:** Designation badge-type colours must communicate the approved role mapping. Never rely on colour alone; always show the Bengali type label or designation text.
5. **Bengali-safe typography:** Check Bengali line height, shaping, digits, and punctuation in UI tables, forms, dialogs, and print views.
6. **Desktop-first administration, responsive everywhere:** Most data entry and reporting work will be more efficient on desktop, but pages must remain usable on tablets and mobile screens.
7. **Print is a product feature:** Printed reports are not a browser screenshot. They use dedicated templates and print styles.

## 3. Design foundations

### Colour system

Use shadcn semantic tokens (CSS variables) as the base theme. Keep the majority of the interface neutral and use the designation colours as small, consistent semantic indicators.

Suggested neutral direction:

- Page background: very light neutral.
- Cards/data surfaces: white or near-white.
- Primary text: deep neutral/charcoal.
- Secondary text: muted neutral.
- Borders: subtle neutral, strong enough to define table columns and form groups.
- Primary action: restrained blue or the chosen shadcn primary token.

Do not hard-code raw colours throughout components. Define semantic tokens and a single designation/badge-type mapping.

### Designation badge-type mapping

| Role/category | Bengali label | Suggested digital indicator |
|---|---|---|
| উপ-প্রধান | সবুজ | Green |
| সহকারী উপ-প্রধান | হলুদ | Yellow/amber |
| গ্রুপ লিডার | কমলা | Orange |
| সহকারী গ্রুপ লিডার | লাল | Red |
| Regular group member | লাল | Red |

The Bengali value in the report's `ধরন` column is the authoritative output. Digital colour swatches are supporting UI cues. Keep contrast accessible and do not use a pale colour as the only text background without adequate foreground contrast.

### Typography

- Application UI: use a clean sans-serif system with a bundled Bengali-capable font fallback.
- Printable reports: use a locally bundled Noto Sans Bengali (or another approved Bengali font) with verified glyph coverage.
- Use consistent line-height and avoid excessively tight Bengali text leading.
- Do not depend on Google Fonts or another remote font service during PDF generation.
- Validate that the same font renders correctly in the browser and inside Chromium PDF output.

### Spacing and shape

- Use a consistent spacing scale based on Tailwind defaults.
- Use small/medium radii consistently; avoid overly rounded cards and buttons.
- Prefer a clear border to a heavy shadow for separating work surfaces.
- Use compact density for data-heavy desktop tables, with enough row height for Bengali text to remain legible.

## 4. Application shell

### Desktop layout

- Fixed or collapsible left sidebar with primary navigation.
- Top bar with current page context, global quick search (if implemented), and user menu.
- Main content area with consistent max width and responsive gutters.
- Breadcrumbs on nested pages such as `/groups/[groupId]` and report detail views.

### Navigation structure

1. Dashboard
2. People Directory
3. CSV Import
4. Group Management
5. Combined Report
6. Group Reports
7. User Management (Admin only)
8. Audit Logs (Admin only)
9. Settings (Admin only or permission-controlled)

Hide navigation entries where the user lacks permission, but still enforce authorization in the server layer.

## 5. Page patterns

### Dashboard

- Compact overview cards: total active people, total active groups, people missing required identifiers, groups requiring attention, recent imports, recent report activity.
- Recent activity list with actor, action, record, and timestamp.
- Quick actions: Add Person, Import CSV, Create Group, Generate Combined Report.
- Do not fabricate chart data. Show useful counts from real queries only.

### People Directory

- Page header with title, description, Add Person, and Import CSV actions.
- Search box supporting name, Ansar ID, and phone; badge number search is also recommended.
- Filters for designation, group, and record status.
- Server-side pagination/sorting for larger datasets.
- Table columns should prioritize name, Ansar ID, badge number, designation, phone, group, and actions.
- Row actions: view, edit, archive where permitted.
- Bulk selection only for operations with clear, safe semantics.

### Person form/profile

- Group fields into Personal Information, Identifiers, and Organizational Information.
- Show badge number as a manually entered identifier with helper text: “ম্যানুয়ালি প্রদান করতে হবে; সিস্টেম স্বয়ংক্রিয়ভাবে তৈরি করে না।”
- Preserve leading zeros in phone/ID/code fields.
- Use explicit save/cancel actions and unsaved-change warnings where appropriate.
- Validate duplicate identifiers without overwriting another person's record.

### CSV import wizard

Use a visible multi-step workflow:

1. Upload CSV.
2. Map CSV columns to application fields.
3. Preview normalized data.
4. Review valid rows, warnings, duplicates, and errors.
5. Confirm import.
6. Show a result summary with downloadable error rows if supported.

Never make the upload action commit data immediately. Explain how invalid and duplicate rows will be handled before the user confirms.

### Group directory and group detail

Group directory table should show group identifier, group leader, leader badge number, member count, assistant group leader, status, and actions.

Group detail page should contain:

- Group leader information in the application UI only.
- Assistant group leader prominently identified as the first roster member.
- Member table with badge number, name, Ansar ID, phone, and membership status.
- Search/add-member action that uses the central People Directory.
- Change assistant group leader, transfer member, remove member, and print/export actions.
- Membership activity/history.

The group leader must not become a member row merely to make the roster display work.

### Combined report configuration

Provide event metadata inputs:

- অনুষ্ঠানের নাম
- বিভাগ
- অনুষ্ঠানস্থল
- তারিখ

Then show a readiness review before generation. Display counts and validation issues such as missing/duplicate badge numbers or missing required assignments. Show the ordering explanation and a preview. Do not add group names or group section headings to the report itself.

### Individual group report configuration

- Select or open a group.
- Display group leader information in the application configuration/preview controls only, to identify the group and compute the sheet/page name.
- Do not include the leader or any group identification in the printed report body.
- Preview the roster beginning with সহকারী গ্রুপ লিডার, followed by other group members sorted by badge number.
- Show the computed export identifier, e.g. `2-nazmus_sakib`.

## 6. Table conventions

- Use TanStack Table for complex tables.
- Keep column definitions close to their feature.
- Use server-side pagination and sorting where record counts justify it.
- Clearly distinguish empty state, no search results, loading state, and failed request.
- Keep row actions in a predictable final column.
- Avoid extremely wide tables by using column visibility or a detail drawer for secondary information.
- Provide an accessible mobile fallback (stacked details or horizontal scroll) rather than shrinking text to unreadable sizes.

## 7. Forms and dialogs

- Use React Hook Form with Zod schemas.
- Label every input; do not rely on placeholder text as the label.
- Show inline field errors and a concise form-level summary for multi-field issues.
- Use confirmation dialogs for archive, remove member, transfer, replace leader, or other destructive/relationship-changing operations.
- Use a dialog for small focused tasks; use a dedicated page/drawer for complex forms.
- Preserve form input after server validation errors where safe.

## 8. Notification and feedback patterns

Use Sonner or a consistent shadcn-compatible toast system for transient success/failure messages. Use inline alerts for important persistent issues, especially CSV import validation and report-readiness errors.

Examples:

- “ব্যাজ নম্বর অনুপস্থিত — রিপোর্ট তৈরির আগে সংশোধন করুন।”
- “এই গ্রুপে ইতোমধ্যে একজন সহকারী গ্রুপ লিডার নির্ধারিত আছে।”
- “CSV-তে ১২টি বৈধ, ৩টি ত্রুটিপূর্ণ এবং ২টি সম্ভাব্য ডুপ্লিকেট রেকর্ড পাওয়া গেছে।”

Do not show a success toast before the server confirms the operation.

## 9. Report design — separate print system

The report renderer has its own visual system based on the uploaded files. Do not directly print the application dashboard or a generic HTML table.

### Required report structure

The reference structure includes:

- Bengali religious invocation/header line as shown in the source file.
- Title: `বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা`.
- Event name, division/department, location/section, and date.
- Multi-level table headers.
- Data concepts: serial, badge number, badge type, Ansar ID, code/card number, name, phone, mother, father, signature, date, remarks.
- Footer/signature designation: `উপ-প্রধান/সহকারী উপ-প্রধান` as shown in the reference.

The actual table grouping, merged cells, spacing, row height, margins, and page layout must be visually inspected from `docs/references/format.pdf` and `docs/references/combined-report.pdf`.

### Combined report presentation

- Sections are separated only by the ordered people list / report ordering; do not add group headings.
- Group leaders appear together after deputy leadership.
- Assistant group leaders are part of the final flat member list.
- Report serials are continuous across pages.
- Repeat appropriate report headers/table headings across pages to match the populated reference.

### Individual group report presentation

- Use the same report visual format.
- Do not print group leader information.
- Do not print group identification, group title, or group heading in the report body.
- Use the group leader-derived identifier only for Excel sheet name and PDF filename/page identifier.
- The first row is the assistant group leader; remaining group members follow by badge number.
- Serials restart at 1 for each group report.

### Print quality acceptance

- No clipped Bengali glyphs or cell text.
- No missing font glyphs or substitutions.
- No record split across pages.
- No accidental blank pages.
- Repeated headings behave correctly.
- Column widths remain readable and match the reference proportions.
- Signature, date, remarks, and footer areas remain usable.
- PDF output and XLSX print preview are checked with representative data, not only empty templates.

## 10. Responsive behavior

- Desktop: full sidebar, data tables, multi-column forms.
- Tablet: collapsible sidebar, reduced table columns, accessible action menus.
- Mobile: stacked form layout, clear card/list alternative for group members, horizontal scrolling only where unavoidable.
- Report preview may use a zoomable fixed-page canvas or a scaled preview container; actual export should preserve print dimensions regardless of viewport.

## 11. Accessibility

- Use semantic headings and landmarks.
- Maintain visible keyboard focus.
- Ensure dialog focus management and Escape behavior.
- Provide text labels alongside designation colour cues.
- Ensure sufficient contrast.
- Do not encode errors or statuses by colour alone.
- Make tables usable with keyboard and screen readers.
- Provide descriptive labels for icon-only buttons.
