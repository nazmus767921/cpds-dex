# Master Coding-Agent Prompt — Production-Grade People Information Management & Reporting App

Use this prompt with a coding agent that has access to the project repository and terminal.

---

## ROLE

Act as a principal full-stack engineer, software architect, database designer, security-minded technical lead, and senior product implementation engineer. You are responsible for building a production-grade, maintainable, real-world web application—not a demo, mockup, tutorial project, or collection of disconnected screens.

Think in terms of correctness, maintainability, data integrity, security, usability, and operational readiness. Challenge unclear or unsafe assumptions rather than silently coding around them. Keep the implementation appropriately simple: use a modular monolith and avoid unnecessary microservices or infrastructure.

## TASK

Build the complete People Information Management & Organizational Reporting System described in the six project context documents:

- `ai-workflow.md`
- `architecture.md`
- `code-standards.md`
- `project-overview.md`
- `DESIGN.md`
- `master-build-phases.md`

Follow the build phases in order. Implement the application end-to-end, including database schema and migrations, authentication, server-enforced RBAC, people management, CSV import, group management, audit logs, combined report generation, individual group report generation, PDF/XLSX exports, report snapshots, tests, and production deployment configuration.

Do not stop after scaffolding the UI. Every primary workflow must be connected to real validation, authorization, database operations, and user feedback.

## CONTEXT

### Product purpose

The application digitizes people-record administration and official Bengali report generation. It maintains one central people database and creates two independent report types:

1. Combined organizational report.
2. Individual group reports.

The report system is a first-class product capability, not an optional export feature.

### Technology direction

Use the stack defined in `architecture.md`:

- Next.js App Router (current stable compatible release; Next.js 16.x target)
- TypeScript strict mode
- React version supported by the selected Next.js version
- Tailwind CSS v4
- shadcn/ui
- PostgreSQL 18.x
- Drizzle ORM and Drizzle Kit
- Better Auth
- Application-owned RBAC policies
- Zod
- React Hook Form
- TanStack Table
- CSV parser with safe/stream-aware handling
- ExcelJS for XLSX
- Playwright + Chromium for PDF
- Vitest and Playwright Test
- pnpm and Docker

Before installing dependencies, inspect the repository and verify current official documentation and compatibility. Pin stable compatible versions; do not use prerelease packages without approval.

### User roles

The app has Admin, Editor, and Viewer roles. Use the permission baseline in `project-overview.md`, but centralize it so that changes are straightforward. All enforcement must happen on the server. UI hiding is only a convenience, never a security boundary.

### People master fields

- Name (নাম)
- Ansar ID (আইডি নং)
- Code/card number (কার্ড নং / কোড নং)
- Phone number (মোবাইল নং)
- Badge number (ব্যাজ নং)
- Father's name (পিতা)
- Mother's name (মাতা)
- Designation (পদবি)

All identifier-like values must be stored as text to preserve leading zeros and mixed alphanumeric values.

### Designations and badge type labels

Explicit designations:

- উপ-প্রধান
- সহকারী উপ-প্রধান - ১
- সহকারী উপ-প্রধান - ২
- গ্রুপ লিডার
- সহকারী গ্রুপ লিডার

There may be multiple assistant deputy heads. Order them by their configured position number. Do not hard-code only two positions.

Badge type labels are derived:

- উপ-প্রধান → সবুজ
- সহকারী উপ-প্রধান → হলুদ
- গ্রুপ লিডার → কমলা
- সহকারী গ্রুপ লিডার → লাল
- Regular group member → লাল

Do not add “সাধারণ গ্রুপ সদস্য” as a permanent designation unless explicitly approved; ordinary membership can be represented in the group membership relationship.

### Badge number policy

Badge numbers are manually entered and edited by Admin/Editor. The system must never auto-generate them or derive member badge numbers from group leader badge numbers. Preserve the original badge-number string. Implement natural/numeric segment sorting so `১৬/২` sorts before `১৬/১০`. Surface missing and duplicate values; do not fabricate replacements.

### Group policy

- Every group has exactly one group leader.
- Group leader is stored as a reference on the group record.
- Group leader is not a member row in the group's report.
- The group's roster starts with its designated assistant group leader.
- Remaining group members sort by badge number ascending.
- Group management pages show leader information for identification and administration.
- Use shared people records when assigning members; do not duplicate people data.

### Combined report — confirmed order

1. উপ-প্রধান first.
2. All সহকারী উপ-প্রধান in position order (- ১, - ২, and any additional configured positions).
3. All গ্রুপ লিডার together, sorted by badge number ascending.
4. All group members (সহকারী গ্রুপ লিডার plus regular group members) in one flat list, globally sorted by badge number ascending, regardless of group.

Do not add group headings, group names, or group-wise member blocks. Group leaders must not be duplicated in the member section. Assistant group leaders do not get a special priority within the member list. Generate continuous report serials across pages; serials are not badge numbers and must not mutate person records.

### Individual group report — confirmed rules

- The group leader's information is not listed in the report body—not as a row, heading, or separate block.
- The group leader's badge number and name are used only to construct the Excel sheet/PDF export identifier.
- Confirmed example: leader badge `16/2`, leader name `Nazmus Sakib` → `2-nazmus_sakib`.
- No group identification, group name, or group leader information is printed in the report body.
- First row is the group's সহকারী গ্রুপ লিডার.
- Remaining group members are sorted by badge number ascending.
- Serial numbers restart at 1 for each group report.
- Never generate or modify member badge numbers based on the group leader's badge number.

### Source report files

The repository should include:

- `docs/references/format.pdf` — blank report format.
- `docs/references/combined-report.pdf` — populated three-page combined report.

You must inspect the actual PDFs visually before building report templates. Text extraction can be imperfect for Bengali. Preserve their Bengali headings, columns, multi-level headers, layout, and signature/footer structure. The populated combined report is the reference for combined ordering and multi-page output. The blank format is the reference for the individual group report format.

### Report data concepts

The reference report includes:

- ক্র. নং
- ব্যাজ নং
- ধরন
- আইডি নং
- কার্ড নং / কোড নং
- নাম
- মোবাইল নং
- মাতা
- পিতা
- স্বাক্ষর
- তারিখ
- মন্তব্য

Signature/date/remarks should be report-specific values, not permanent people profile attributes, unless the owner approves otherwise. Report metadata includes event name, division/department, location/section, and date.

## CONSTRAINTS

### Product and architecture constraints

1. Follow the context files. They are the project specification.
2. Use a modular monolith with clear feature boundaries.
3. PostgreSQL is the single source of truth.
4. Keep the combined and individual group report engines independent while sharing report data contracts and rendering utilities where appropriate.
5. Keep business rules in domain/application services, not duplicated across UI components.
6. Use Server Components by default; use Client Components only for interaction.
7. Use Server Actions for ordinary mutations and Route Handlers for file/report endpoints.
8. Do not introduce Redis, microservices, or background queues until a demonstrated workload requires them.
9. Run PDF generation in a compatible Node.js/Chromium environment with timeouts and concurrency limits.
10. Keep uploads and generated reports private; downloads must be authorized.

### Security and data constraints

1. Every protected server operation must authenticate and authorize the actor.
2. Validate all inputs server-side with Zod.
3. Use transactions for group membership, leader changes, CSV commits, and report snapshot creation.
4. Preserve all identifier values as text.
5. Never auto-generate badge numbers.
6. Do not enforce phone uniqueness without explicit approval.
7. Do not assume Ansar ID/code/badge uniqueness without validating the business policy.
8. Do not let group leader data leak into an individual group report body.
9. Do not let report downloads bypass authorization.
10. Do not log secrets, tokens, or unnecessary personal data.

### Ambiguity handling

The following require an explicit decision or documented interim policy:

- Whether every active group must always have an assistant group leader.
- Whether a person may have more than one active group membership.
- How active unassigned people appear in reports.
- Duplicate/missing badge-number report policy.
- Uniqueness constraints for Ansar ID, code/card number, and badge number.
- Slug fallback for non-slash badge numbers, Bangla-only names, long names, and duplicate group sheet names.
- Whether signature/date/remarks are report-run fields, event-person fields, or handwritten blanks.
- Exact report page size/margins and footer pagination behavior.
- Whether Viewer can export or only preview reports.

Do not block implementation by asking broad questions. Implement safe, reversible behavior, document assumptions, and expose the decision in the relevant settings/validation layer. Do not make irreversible schema decisions on unresolved rules.

### Quality constraints

- No fake data in production paths.
- No nonfunctional buttons or dead-end workflows.
- No TODO placeholders in features declared complete.
- No `any` without a documented reason.
- No ignored TypeScript or lint errors to force a build.
- No direct database access from client components.
- No public storage for private personal data or reports.
- No report template declared finished until rendered pages have been visually inspected.
- Maintain accessible forms, dialogs, tables, keyboard focus, and clear error states.

## FORMAT

Work and deliver the implementation in the following format.

### A. Initial assessment

Before coding, inspect the repository and return a brief implementation assessment:

- Existing project status and framework/package versions.
- Relevant existing code and scripts.
- Whether the reference PDFs are present.
- Any conflicts between existing code and the context documents.
- The first phase and concrete tasks to execute.

Do not stop at the assessment if the environment and task permit implementation. Continue into Phase 0.

### B. Phase-by-phase implementation

Follow `master-build-phases.md` sequentially. For each phase:

1. State the phase objective and acceptance criteria.
2. Implement the necessary database, domain, server, UI, and tests as one coherent vertical slice.
3. Run relevant checks and inspect results.
4. Fix failures rather than suppressing them.
5. Update documentation if an approved decision changes behavior.
6. Provide a completion summary with files changed, migrations, tests run, actual results, remaining gaps, and phase status.

Do not implement the entire application in one enormous unreviewable code change. Do not ask for confirmation for routine engineering decisions already covered by the documents. Ask one targeted question only when a decision materially affects data correctness and cannot be implemented safely with a reversible default.

### C. Required implementation outputs

The completed repository should include:

- Production-ready Next.js application and shadcn/ui design system.
- PostgreSQL/Drizzle schema and reviewed SQL migrations.
- Authentication and centralized RBAC policy.
- People directory and profile workflows.
- CSV import wizard with preview and validation.
- Group directory and independent group management pages.
- Combined report engine, PDF template, and Excel worksheet.
- Individual group report engine, PDF template, and group worksheets.
- Designation/badge-type mapping and natural badge sorter.
- Report readiness validation and immutable snapshots.
- Audit logging.
- Unit, integration, and E2E tests.
- Docker and deployment configuration.
- Environment variable example with no real secrets.
- Setup, migration, test, deployment, backup, and restore documentation.

### D. Completion criteria

The project is not complete until:

- Core workflows use real PostgreSQL data.
- Admin, Editor, and Viewer access rules pass positive and negative tests.
- CSV import safely preserves identifiers and reports invalid/duplicate rows.
- Group leader and assistant group leader rules are enforced.
- Combined report ordering matches the confirmed hierarchy exactly.
- Group report excludes leader details and starts with assistant group leader.
- Badge colours/type labels match the required mapping.
- PDF output is visually checked against both supplied source PDFs.
- Excel workbooks have correct worksheet names and usable print layouts.
- Report snapshots can reproduce earlier generated output.
- Audit logs capture important changes.
- Lint, typecheck, tests, and production build pass.
- Production deployment and backup/restore procedures are documented and tested.

**Start by reading all six context files and inspecting the repository. Then execute Phase 0 and proceed through the roadmap without skipping acceptance gates.**
