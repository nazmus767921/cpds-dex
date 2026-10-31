# Master Build Phases — Production Implementation Roadmap

This roadmap defines a dependency-aware build sequence. Build the application as complete vertical slices. Each phase has entry conditions, implementation scope, and acceptance gates. Do not skip report-rule tests because report generation is a core product outcome.

## Delivery principles

- Build a single modular monolith, not microservices.
- Establish the database and business rules before building advanced UI.
- Keep the UI usable throughout development, but do not mistake polished screens for completed functionality.
- Build combined and individual group reporting as separate engines.
- Test report ordering before spending time tuning visual templates.
- Preserve the two supplied PDFs as immutable reference assets in `docs/references/`.
- Do not implement unresolved business assumptions as irreversible constraints without approval.

---

## Phase 0 — Product validation, repository inspection, and project bootstrap

### Goals

Establish a reliable project baseline and ensure the AI/development team understands the product rules and reference files.

### Work

- Inspect the repository and confirm whether it is new or existing.
- Add the six context files and the original reference PDFs to the repository.
- Inspect both PDFs visually, page by page.
- Record page size, margins, column structure, header/footer placement, repeated headings, and Bengali font behavior.
- Initialize Next.js App Router, TypeScript strict mode, Tailwind CSS v4, shadcn/ui, pnpm, linting, formatting, and environment validation.
- Set up Docker development configuration and a local PostgreSQL service.
- Add health route and a minimal application shell.
- Establish scripts for lint, typecheck, unit tests, E2E tests, and build.

### Acceptance criteria

- App starts locally and builds successfully.
- PostgreSQL connection works.
- shadcn/ui components are configured.
- Environment variables are validated at startup/build boundaries.
- Reference PDFs are present and accessible to developers/agents.
- No feature is represented as complete by a static placeholder.

---

## Phase 1 — Database foundation, authentication, and RBAC

### Goals

Create the secure foundation and initial database schema.

### Work

- Integrate Better Auth with PostgreSQL and Drizzle.
- Create the initial admin bootstrap procedure securely.
- Define the three application roles: admin, editor, viewer.
- Implement the application-owned permission map and server-side authorization helpers.
- Create Drizzle schemas for users/auth, people, designations, groups, memberships, imports, reports, snapshots, and audit logs as appropriate for the planned migration sequence.
- Add migrations, foreign keys, appropriate indexes, and status fields.
- Create protected dashboard layout and account menu.
- Add secure session handling, login/logout, inactive-account blocking, and password recovery if enabled.
- Add initial audit-event service.

### Acceptance criteria

- Users can authenticate and sign out.
- Admin/editor/viewer permissions are enforced by server-side tests.
- Unauthenticated access is denied for protected data/actions.
- A viewer cannot mutate records by manually calling server endpoints.
- The first admin bootstrap is documented and not publicly exposed.
- Migrations apply to a clean PostgreSQL database.

---

## Phase 2 — Designation catalogue and people management

### Goals

Make the people database usable for real data entry and lookup.

### Work

- Implement designation catalogue with stable codes, Bengali labels, category, report priority, and position ordering.
- Support multiple assistant deputy positions (position 1, position 2, additional configured positions).
- Build person create/edit/view/archive workflows.
- Implement the person fields: name, Ansar ID, code/card number, phone, badge number, father's name, mother's name, designation.
- Preserve all identifier fields as text.
- Implement server-side search for name, Ansar ID, phone, and badge number.
- Add filtering by designation and active/archive status.
- Add pagination and stable ordering.
- Add duplicate warnings based on the currently approved identifier policy.
- Add validation preventing unauthorized fields from being modified.

### Acceptance criteria

- Admin and editor can create/edit people.
- Viewer can search/view but cannot mutate.
- Badge number is manually entered; no automatic badge generation exists anywhere.
- Leading zeros in phone/ID/code survive save and display.
- Search works for the required identifiers.
- Archive preserves historical/audit relationships.
- Unit and integration tests cover validation and uniqueness policy.

---

## Phase 3 — CSV import workflow

### Goals

Enable safe bulk loading without corrupting identifiers or creating uncontrolled duplicates.

### Work

- Build private upload endpoint and import wizard UI.
- Parse CSV safely and preserve textual identifiers.
- Add column mapping to application fields.
- Build preview with normalized values.
- Validate required data, formats, unknown designations, and duplicate candidates.
- Provide row-level error/warning details and an import summary.
- Require explicit confirmation before commit.
- Commit valid rows safely; define and implement the approved policy for partial import versus all-or-nothing batches.
- Store import batch metadata and audit activity.
- Add retry/idempotency safeguards.

### Acceptance criteria

- Admin and editor can import CSV; viewer cannot.
- No row is committed without validation and confirmation.
- Leading zeros and badge-number strings remain unchanged.
- Invalid and duplicate rows are clearly reported.
- Failed imports do not leave partially inconsistent people records.
- Import summary matches actual database writes.

---

## Phase 4 — Group management and roster workflows

### Goals

Allow administrators/editors to organize the people database into independently manageable groups.

### Work

- Build group create/edit/archive pages.
- Assign exactly one group leader through `groups.leader_person_id`.
- Display leader name and badge number as group identity in the management UI.
- Build searchable member assignment using existing person records.
- Represent assistant group leader separately from ordinary group membership.
- Ensure group leader is not inserted into the member roster.
- Make the assistant group leader the first roster entry.
- Sort remaining members by natural badge number order.
- Implement membership removal and transfer with transactional writes and audit logs.
- Add group member counts, roster search, empty states, and assignment warnings.
- Enforce approved one-active-group/assistant-per-group constraints only after product decisions are settled.

### Acceptance criteria

- Admin/editor can create and manage groups.
- Each group has exactly one group leader.
- Group leader is shown on the management page but excluded from the roster.
- Assistant group leader appears first in the roster.
- Remaining members sort by badge number.
- Membership changes are audited.
- Duplicate/invalid assignments are prevented or clearly reported.

---

## Phase 5 — Domain rules and combined report data engine

### Goals

Implement combined-report correctness independently of PDF/Excel presentation.

### Work

- Implement pure designation-priority rules.
- Implement badge-type label mapping: deputy সবুজ; assistant deputy হলুদ; group leader কমলা; assistant group leader and ordinary members লাল.
- Implement natural badge-number normalization/comparison supporting Bengali and ASCII digits.
- Implement combined report eligibility checks.
- Implement the combined order:
  1. উপ-প্রধান first.
  2. Assistant deputy heads by position order.
  3. All group leaders sorted by badge number.
  4. All assistant group leaders and ordinary group members in one flat list sorted globally by badge number.
- Ensure no group headings/group-wise ordering and no group-leader duplication.
- Generate continuous report serial numbers without mutating people data.
- Define tie-breaker and warning behavior for missing/duplicate/unparseable badge numbers.
- Create extensive fixture-based unit tests.

### Acceptance criteria

- Combined ordering tests pass for multiple assistant deputy positions, multiple groups, and mixed badge formats.
- Assistant group leaders are not specially prioritized in the member section.
- Group leaders never appear twice.
- No group labels appear in report data.
- Badge type labels are correct for every row.
- Serial numbers restart for each complete generated combined report and continue across page boundaries.

---

## Phase 6 — Combined report PDF and XLSX outputs

### Goals

Reproduce the populated combined reference and provide clean printable output.

### Work

- Implement report configuration for event name, division/department, location/section, and date.
- Build HTML/CSS combined report template based on `combined-report.pdf` and `format.pdf`.
- Configure local Bengali font loading in Chromium.
- Implement Playwright PDF generation in Node.js runtime with resource limits.
- Implement ExcelJS `Combined` worksheet with merged headers, borders, widths, heights, Bengali text, and print configuration.
- Repeat report header/table headings per source reference.
- Avoid splitting individual records across pages.
- Create preview and report-readiness UI.
- Render multi-page fixtures and visually compare each page to the source.

### Acceptance criteria

- Combined PDF visually follows the populated three-page reference structure.
- Combined XLSX contains the correct data order and table layout.
- Bengali glyphs render correctly.
- No clipping, overlap, accidental blank pages, or split records.
- Page headings and serial numbering work across page breaks.
- A viewer's export permission follows the approved RBAC policy.

---

## Phase 7 — Individual group report engine and outputs

### Goals

Generate a clean separate roster for each group without exposing group leader details in the printed content.

### Work

- Implement `buildGroupExportIdentifier()` with the confirmed example: `16/2` + `Nazmus Sakib` => `2-nazmus_sakib`.
- Implement fallback/collision behavior for ambiguous badge patterns, Bangla-only names, long names, and duplicate sheet identifiers; expose admin override if approved.
- Build group report data preparation:
  - exclude leader completely from report body;
  - first row is assistant group leader;
  - remaining roster members sort by badge number;
  - no group heading, leader block, or group identification inside the report body;
  - manual badge numbers remain unchanged.
- Build a group report PDF template based on `format.pdf`.
- Build Excel workbook with one worksheet per group using the computed identifier.
- Support generating one group report and a workbook containing all group worksheets.
- Add preview, readiness validation, download, and print controls.

### Acceptance criteria

- Group leader is absent from every printed table/body.
- Group leader details are absent from the report header/body.
- Sheet name example is exactly `2-nazmus_sakib` for the supplied test case.
- Roster starts with assistant group leader.
- Remaining roster members sort by badge number.
- No member badge number is generated from the leader badge.
- Worksheet names are valid, unique, and within Excel limits.
- PDF and XLSX print views are visually checked.

---

## Phase 8 — Report snapshots, history, and audit completion

### Goals

Make generated documents reproducible and operational changes accountable.

### Work

- Save report-run metadata, ordered snapshot data, and template version.
- Store private PDF/XLSX artifacts and enforce download authorization.
- Build report history list and detail view.
- Record people changes, badge changes, designation changes, group leader changes, assistant changes, membership changes, archive operations, imports, and report generation.
- Provide admin-only audit search and filtering.
- Protect logs from storing unnecessary sensitive data.

### Acceptance criteria

- A previously generated report can be reproduced from its snapshot after source records change.
- Artifact download is authenticated and authorized.
- Audit records identify actor, target, action, and timestamp.
- Important before/after values are recorded safely.

---

## Phase 9 — Production hardening, deployment, and acceptance testing

### Goals

Prepare the system for real users and ongoing operation.

### Work

- Review authentication, authorization, session configuration, file uploads, downloads, and direct-object access.
- Add rate limits to sensitive endpoints.
- Set request/file/report limits and Chromium concurrency/timeouts.
- Add structured logging, correlation IDs, error monitoring, and health checks.
- Configure production Docker image and reverse proxy.
- Configure HTTPS, secrets, database migrations, private storage, backups, and restore runbook.
- Run end-to-end tests for all roles and critical flows.
- Perform report regression checks with representative records and every page of sample outputs.
- Test mobile/tablet layout and keyboard accessibility.
- Check performance on realistic data volumes.
- Document deployment, admin bootstrap, backup/restore, and user operations.

### Acceptance criteria

- Production build and migrations succeed in a clean staging environment.
- No critical/high security findings remain.
- Backups restore successfully in a test environment.
- All core workflows pass end-to-end tests.
- PDF and XLSX reports pass visual and content acceptance checks.
- Role permissions are verified with positive and negative tests.
- Operations documentation is complete.

---

## Cross-phase release gates

A phase may be marked complete only when:

- Implementation is real and connected to persistence where required.
- Server-side validation and authorization exist.
- Tests pass for the changed behavior.
- Lint and TypeScript checks pass.
- Production build succeeds at phase gates.
- No critical placeholder, mocked production flow, or fake success response remains.
- Context documents are updated for any approved behavior/architecture change.

## Suggested initial MVP boundary

MVP should include Phases 0–7 at minimum: secure people and group management, CSV import, combined report, and individual group reports. Phase 8 is strongly recommended before real operational use because report history and auditability matter for administrative records. Phase 9 is mandatory before production release.
