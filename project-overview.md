# Project Overview — People Information Management & Organizational Reporting System

> Product context for developers and AI coding agents. This document captures the agreed product intent and business rules. Do not reinterpret confirmed rules without an explicit product decision.

## 1. Product summary

Build a production-grade, 100% offline Windows 10/11 desktop application (Next.js standalone + Electron + embedded PGlite) for managing individual people records, organizing people into groups, and generating standardized Bengali administrative reports in PDF and Excel formats with zero cloud or database hosting cost.

The application has one centralized people database and two distinct report outputs:

1. **Combined organizational report** — one consolidated list with a fixed designation hierarchy and a flat, globally badge-number-sorted member section.
2. **Individual group report** — a separate roster for each group. The group leader identifies the sheet/page but is never printed as a roster row.

The application is intended for recurring administrative work: initial data entry, bulk CSV import, individual lookup, assigning people to groups, reviewing and correcting records, auditing changes, and producing clean printable documents.

## 2. Primary outcomes

1. **Reliable people records:** Maintain accurate, searchable, deduplicated individual records in one database; support safe CSV imports and manual corrections.
2. **Efficient group administration:** Let authorized administrators and editors create groups, assign one group leader, designate the assistant group leader, manage members, and audit membership changes.
3. **Accurate official reporting:** Generate combined and per-group PDF/XLSX reports that follow the supplied Bengali reference documents, obey different sorting rules, and print without clipped or split records.

## 3. User roles

The application has three roles:

- **Admin:** Full operational control, user and role management, and access to audit history.
- **Editor:** Manages people, imports, groups, group assignments, and generates/exports reports.
- **Viewer:** Read-only access to people and groups; may generate and export reports under the proposed baseline permission matrix below.

The exact role-to-permission matrix is a product policy. Use this baseline unless the owner changes it:

| Capability | Admin | Editor | Viewer |
|---|---:|---:|---:|
| View/search people and groups | Yes | Yes | Yes |
| Create/update people | Yes | Yes | No |
| Archive people | Yes | No | No |
| CSV import | Yes | Yes | No |
| Create/update groups | Yes | Yes | No |
| Assign group leader / members | Yes | Yes | No |
| Generate and export reports | Yes | Yes | Yes |
| Configure report event settings (`reports:configure`) | Yes | Yes | No |
| Manage users and roles | Yes | No | No |
| View audit logs | Yes | No | No |

All permissions must be enforced on the server. Hiding a UI control is not authorization.

### Confirmed user onboarding policy (Phase 1)

- Public self-registration is disabled (`disableSignUp: true`).
- The initial Admin account and the 5 baseline designations are provisioned via the non-public CLI script (`pnpm db:bootstrap-admin`).
- Subsequent Admin, Editor, and Viewer accounts are created exclusively by authenticated Admins via `/users`.
- Admins cannot deactivate or change the role of their own account, and the system enforces that at least one active Admin account remains at all times.

## 4. People information

The people directory stores the following master information:

| Field | Bengali label / meaning | Notes |
|---|---|---|
| Full name | নাম | Required for ordinary profile creation. |
| Ansar ID | আইডি নং | Store as text, not a number. |
| Code/card number | কার্ড নং / কোড নং | Store as text. Preserve leading zeros and letters. |
| Phone number | মোবাইল নং | Store as text. Do not assume it is globally unique until confirmed. |
| Badge number | ব্যাজ নং | Manually entered/edited by admin or editor. Never auto-generate. |
| Father's name | পিতা | Personal master field. |
| Mother's name | মাতা | Personal master field. |
| Designation | পদবি | References the designation catalogue. May be absent for an ordinary group member if ordinary membership is represented by group membership rather than a permanent designation. |

### Designations explicitly provided

- উপ-প্রধান
- সহকারী উপ-প্রধান - ১
- সহকারী উপ-প্রধান - ২
- গ্রুপ লিডার
- সহকারী গ্রুপ লিডার

There may be one or multiple সহকারী উপ-প্রধান. The ordering is by their position number: ১, ২, then any additional configured position in ascending order.

**Do not silently add “সাধারণ গ্রুপ সদস্য” as a permanent designation.** The regular-member concept can be represented by a group-membership role unless the owner explicitly chooses to add it to the designation catalogue.

## 5. Badge number and badge type rules

- Badge numbers are manually entered and maintained by an admin or editor.
- The application must never generate a badge number, including a group-derived badge number or a serial-derived badge number.
- Store badge numbers as strings. They may contain digits, letters, hyphens, slashes, or other identifiers.
- Keep the original badge number unchanged for display and export.
- Sorting must use a dedicated natural/numeric-segment comparator, not lexicographic string sorting. For example, `১৬/২` should sort before `১৬/১০`.
- If values are equal or cannot be parsed, use a documented deterministic tie-breaker (for example, normalized value then stable person ID) and surface duplicate badge numbers for review. Do not silently rewrite duplicates.

The badge type/colour label is derived from the person's organizational position or group-member status. It is not independently chosen by an editor:

| Person category | Badge type label |
|---|---|
| উপ-প্রধান | সবুজ |
| সহকারী উপ-প্রধান (all configured positions) | হলুদ |
| গ্রুপ লিডার | কমলা |
| সহকারী গ্রুপ লিডার | লাল |
| Regular group member | লাল |

The supplied populated report displays the Bengali colour/type label in the badge-type column. Preserve these labels. Do not replace the report's reference layout with arbitrary coloured row fills. Digital UI colour accents may be used as supplementary cues, but the report data label must remain correct.

## 6. Group management rules

- Each group has exactly one group leader.
- Group leader information is maintained in the group record through a reference to the relevant person.
- The group leader is **not** a member row in the group's printable roster.
- Each group roster starts with its designated সহকারী গ্রুপ লিডার.
- Remaining ordinary members follow the assistant group leader.
- The group leader's badge number and name identify the individual group sheet/page.
- Group members are managed on a dedicated group page in the application to simplify entry, review, correction, assignment, and audit.
- Admins and editors can search the people directory and assign an existing person to a group; they should not need to recreate a person record to add them to a group.

Working implementation rule: a reportable active group should have one designated assistant group leader so that the roster can reliably start with that person. Confirm whether an active group may temporarily have no assistant group leader before enforcing this as a hard database constraint.

### Group membership versus person designation

Keep the person's organizational designation separate from their relationship to a group. The assistant group leader's designation identifies their organizational category for the combined report; the membership record identifies which group they assist. Regular group-member status should be represented on the membership relationship unless the product owner explicitly defines it as a permanent designation.

## 7. Combined report — confirmed business rules

The combined report is a core requirement. It is one flat report, not a collection of group sections.

The ordering is:

1. **উপ-প্রধান** — first.
2. **All সহকারী উপ-প্রধান** — ordered by designation position: - ১, - ২, then additional positions in ascending configured order.
3. **All গ্রুপ লিডার** — together in one section, sorted by badge number ascending using natural/numeric-segment sorting.
4. **All group members** — one flat list, including সহকারী গ্রুপ লিডার and regular group members, globally sorted by badge number ascending, regardless of group assignment.

Additional rules:

- Group membership does not create group-wise blocks in the combined report.
- Do not add group headings, group names, or group leader labels to the combined report.
- Group leaders appear in their own section and must not be duplicated in the member section.
- Assistant group leaders are members for this report's fourth section; they do not receive a special position ahead of other members.
- Badge type/colour labels are derived from the category mapping above.
- Serial numbers are generated for the report and are continuous across pages. Serial numbers are not badge numbers and must never be written back to a person's master record.
- Report metadata includes event name, division/department, location/section, and date.
- Repeat the report header and table headings on each printed page.

## 8. Individual group report — confirmed business rules

Each group has a separate in-app management page and can produce its own PDF and Excel worksheet/report.

The printed roster rules are:

1. The group leader is **not printed anywhere in the report body**: not as a row, heading, group label, or leader-information block.
2. The group's sheet/page identifier is based on the group leader's badge number and name.
3. The first roster row is the group's সহকারী গ্রুপ লিডার.
4. All remaining group members follow, sorted by badge number ascending.
5. Do not show group headings or group identification in the printed report body.
6. Do not derive or generate member badge numbers from the leader's badge number. Every person's badge number remains manually maintained.
7. Use the same general Bengali report format as the supplied `format.pdf`, with report metadata and per-person report fields.

### Group sheet/page naming example

Given:

- Group leader name: `Nazmus Sakib`
- Group leader badge number: `16/2`

The expected identifier is:

`2-nazmus_sakib`

Use this exact example as a test case. The example suggests that the final segment after the slash supplies the numeric prefix. Preserve the complete badge number in the person's record; do not change it to create the identifier. Implement name normalization and Excel-safe naming deterministically. Handle illegal characters, long names, and duplicate sheet names safely. Do not invent a transliteration for a Bangla-only name; provide a documented fallback or an admin-editable export slug if required.

For Excel, observe Excel worksheet-name restrictions (including the 31-character limit and prohibited characters). For PDF, the same identifier can be used as the export filename. The identifier is outside the printed report body.

## 9. Report columns and report-specific fields

The supplied reference layout indicates a two-level table header with these data concepts:

- ক্র. নং
- ব্যাজ নং
- ধরন (derived badge type/colour label)
- আইডি নং
- কার্ড নং / কোড নং
- নাম
- মোবাইল নং
- মাতা
- পিতা
- স্বাক্ষর
- তারিখ
- মন্তব্য

The first eight/nine fields are sourced from master people data and calculated category data. Signature, report date/signing date, and remarks are report-specific values and should not be treated as permanent personal profile fields unless the owner later requests that behavior.

The populated combined PDF is the reference for the actual combined table and multi-page behavior. The blank `format.pdf` is the reference for the group/standard report layout. Preserve the Bengali headings and layout structure from the files rather than substituting an unrelated generic table.

## 10. Core modules

1. Dashboard and operational overview.
2. People directory and person profile management.
3. CSV import wizard with mapping, preview, validation, duplicate detection, and import summary.
4. Group directory and dedicated group management pages.
5. User administration and RBAC.
6. Combined report generator.
7. Individual group report generator.
8. Report preview, PDF/XLSX export, report snapshots/history.
9. Audit logs.
10. System settings and designation catalogue.

## 11. Non-functional requirements

- Production-grade authentication and server-enforced authorization.
- Referential integrity and transactional writes for important group/people operations.
- Search and filters that remain usable with thousands of records.
- Safe CSV parsing and import previews.
- No public access to personal data, uploaded files, or generated reports without authorization.
- Print output must be visually checked, not accepted merely because a PDF file was created.
- Bengali text must render correctly in both browser and generated documents; bundle/local-host report fonts so PDF generation does not depend on a public font CDN.
- Reports must be reproducible through immutable data snapshots and template versions.
- Audit important data changes with actor, timestamp, entity, action, and before/after values where appropriate.
- Backups must be restorable and tested.

## 12. Open decisions — do not silently assume

These points need an explicit product decision or a safe, documented interim behavior:

1. Whether every active group must always have exactly one assistant group leader, or whether a group can temporarily be incomplete.
2. Whether one person may be an active member of more than one group at a time. Recommended default: at most one active group membership.
3. Whether people without a group assignment are allowed and how they should appear in reports. Recommended default: flag them in a report-readiness validation list rather than silently inserting them into the combined member list.
4. Whether Ansar ID, code/card number, and badge number must each be unique. Do not impose uniqueness on phone numbers without confirmation.
5. What to do when a badge number is missing or duplicated at report time. Recommended default: show a blocking or explicit warning report-readiness issue; never auto-generate a replacement.
6. The exact fallback for sheet/page naming when the leader badge number does not contain `/`, the leader name is Bangla-only, or two groups produce the same name.
7. Whether signature, date, and remarks are entered per report generation, per individual per event, or left blank for handwritten completion.
8. Exact page size, margins, font size, table dimensions, and whether the reference's footer appears on every page. Use the uploaded PDFs as visual acceptance references and validate against actual page images.
9. Whether viewers may export reports or only view previews. The matrix in this document is a proposed baseline, not a user-confirmed final policy.
10. Whether a report snapshot is formally “finalized” and immutable, or all generated reports remain drafts until an explicit finalization action.

## 13. Reference files

The project repository should contain the original reference files, unchanged:

- `docs/references/format.pdf` — blank/reference report format.
- `docs/references/combined-report.pdf` — populated three-page combined report example.

AI agents and developers must inspect both files visually before implementing the report templates. Do not rely only on extracted PDF text because Bengali glyph extraction can be imperfect.
