# Architecture — People Information Management & Organizational Reporting System

## 1. Architectural decision

Use a **modular monolith** with a single PostgreSQL source of truth.

The system has distinct domains (people, groups, imports, reports, users, audit), but these domains share data and require transactional consistency. A microservice architecture would add deployment, network, and consistency overhead without a demonstrated need.

The application is one deployable Next.js application, internally separated into features, application services, domain rules, and infrastructure adapters.

## 2. Technology stack

Pin mutually compatible stable versions at project setup. Do not blindly install canary, RC, or `latest` packages during production setup.

| Layer | Choice |
|---|---|
| Full-stack framework | Next.js 16.4.3 App Router, Node.js runtime |
| Language | TypeScript 5 with strict mode (`allowImportingTsExtensions: true`) |
| UI | React 19.3.1 |
| Component system | shadcn/ui (`@base-ui/react`) |
| Styling | Tailwind CSS v4 |
| Icons | Lucide React |
| Database | Embedded PGlite (`@electric-sql/pglite` — PostgreSQL 17 compiled to WASM, stored locally in `CPDS_DATA_DIR/pgdata`) |
| ORM and migrations | Drizzle ORM `1.0.0-rc.5` + Drizzle Kit `1.0.0-rc.5` |
| PostgreSQL driver | `@electric-sql/pglite` (`drizzle-orm/pglite` in-process embedded engine; zero external database server) |
| Authentication | Single-user local owner (`LOCAL_OWNER` in `server/auth/index.ts`; no login required) |
| Authorization | Application-owned RBAC permission policy (`domain/authorization`) and server-side guards (`server/authorization`) |
| Validation | Zod `4.6.7` |
| Forms | React Hook Form |
| Data tables | TanStack Table |
| CSV parsing | `csv-parse` or another actively maintained parser with streaming support |
| Excel output | ExcelJS |
| PDF output | Electron `BrowserWindow.webContents.printToPDF` bridge (`CPDS_PDF_BRIDGE_URL`) with Playwright fallback for tests/CLI |
| Unit tests | Vitest |
| End-to-end tests | Playwright Test |
| Package manager | pnpm |
| Deployment | Offline Windows 10/11 Desktop Application (`output: "standalone"` Next.js + Electron + `electron-builder` NSIS/portable) |
| Reverse proxy | Caddy or Nginx |
| File storage | Local `%APPDATA%/CPDS` directory (`pgdata/`, `files/`, `backups/`) |

### Why this stack

- Next.js provides routing, Server Components, Server Actions, and Route Handlers without requiring a separate API framework.
- PostgreSQL supports relational constraints, transactions, joins, indexing, and reliable reporting queries.
- Drizzle provides typed SQL-oriented access and version-controlled migrations.
- shadcn/ui provides a composable component base without locking the product into a closed component runtime.
- HTML/CSS + Playwright is suitable for faithfully reproducing complex Bengali print layouts.
- ExcelJS allows explicit control of worksheets, merged cells, borders, widths, heights, and print setup.

## 3. Logical architecture

```text
Browser
  |
  v
Next.js Presentation Layer
  - App Router pages/layouts
  - Server Components by default
  - Client Components for interaction-heavy controls
  - shadcn/ui components
  - TanStack Table
  |
  v
Application Layer
  - Use-case services
  - Server Actions for mutations
  - Route Handlers for file/report endpoints
  - DTO validation with Zod
  - Permission checks
  |
  v
Domain Layer
  - People rules
  - Designation catalogue and ordering
  - Badge-number normalization and natural sorting
  - Group membership invariants
  - Combined-report ordering
  - Group-report ordering
  - Badge-type mapping
  - Report readiness validation
  |
  v
Infrastructure Layer
  - Drizzle repositories / query modules
  - PostgreSQL
  - Better Auth
  - CSV parser
  - Playwright/Chromium PDF generator
  - ExcelJS workbook generator
  - Private object/file storage
```

Do not import database adapters directly into UI components. Do not put domain rules only inside Server Actions or React components. Keep use cases callable from multiple transport mechanisms.

## 4. Feature/module boundaries

### `people`

Owns people CRUD, search, filters, profile validation, archival state, and identity fields. Exposes application services and query functions to other modules. It does not own group ordering or report layout.

### `designations`

Owns the designation catalogue and report priority. The catalogue must represent the known roles and support multiple assistant deputy positions with an explicit numeric order. Badge-type label mapping is domain logic, not a display-only UI constant.

### `groups`

Owns group records, group leader references, membership assignment, assistant group leader designation, membership transfer, and group roster queries. Group leader information belongs to the `groups` record and is not a roster membership row.

### `imports`

Owns import sessions/batches, CSV column mapping, preview, validation, duplicate detection, row-level errors, and controlled commit. It calls people/group services rather than bypassing domain rules.

### `reports`

Owns report configuration, data preparation, readiness validation, the two independent report engines, report snapshots, file generation, and export history.

### `users` / `authorization`

Owns session integration, users, role policy, server guards, and account status. Every protected mutation and file endpoint uses this policy.

### `audit`

Owns append-oriented audit events and safe before/after payload recording. Sensitive personal data should be minimized in logs.

## 5. Recommended source tree

```text
src/
  app/
    (auth)/
      login/
      forgot-password/
    (dashboard)/
      dashboard/
      people/
      imports/
      groups/
      reports/
        combined/
        groups/
      users/
      audit-logs/
      settings/
    api/
      auth/[...all]/route.ts
      imports/route.ts
      reports/combined/route.ts
      reports/groups/[groupId]/route.ts
  components/
    ui/                  # shadcn-generated components
    layout/
    shared/
  features/
    people/
      components/
      schemas/
      actions/
      queries/
      services/
    groups/
    designations/
    imports/
    reports/
      combined/
      group/
      templates/
      generators/
      services/
    users/
    audit/
  domain/
    people/
    designations/
    badge-number/
    groups/
    reports/
    authorization/
  server/
    auth/
    authorization/
    db/
      schema/
      queries/
      repositories/
    storage/
  lib/
    env/
    utils/
    constants/
  types/

drizzle/
  migrations/
```

The exact layout may evolve, but keep feature ownership and dependency direction clear. Avoid generic dumping grounds and circular dependencies.

## 6. Database model

The following is the logical model. Validate unresolved uniqueness and membership assumptions before writing hard constraints.

### Main tables

- `users` and Better Auth-managed session/account tables.
- `people` — name, Ansar ID, code/card number, phone, badge number, father's name, mother's name, optional designation reference, status, timestamps, created/updated by.
- `designations` — stable code, Bengali label, category, report priority, optional position order, active state, badge type label.
- `groups` — stable ID, one `leader_person_id`, status, created/updated metadata, optional export-name override.
- `group_memberships` — group ID, person ID, membership role (`assistant_group_leader` or `regular_member`), membership status, joined/left timestamps, created by.
- `import_batches` — source filename, uploader, status, row counts, validation summary, timestamps.
- `import_rows` or staged import records — row payload, mapped data, validation results, resolution state.
- `report_runs` — report type, event metadata, creator, creation time, template version, status, artifact references.
- `report_snapshots` — immutable JSON or normalized snapshot of exact report rows and their ordered values.
- `report_event_settings` — shared singleton storing current event metadata (event name, division, location, ISO date, optional notes, updated by).
- `audit_logs` — actor, action, entity type/ID, timestamp, before/after diff or safe structured payload.

### Relationships

```text
people 1 --- many group_memberships many --- 1 groups
people 1 --- many groups (as leader reference, subject to active leader uniqueness rules)
designations 1 --- many people
users 1 --- many audit_logs
users 1 --- many import_batches
users 1 --- many report_runs
report_runs 1 --- 1/many report_snapshots
```

A group leader is referenced by `groups.leader_person_id`; do not insert the group leader as a `group_memberships` roster row. A person designation and a group membership role are separate concepts.

### Data type and integrity rules

- Use UUIDs or another stable primary-key strategy consistently.
- Store all human-entered identifiers (Ansar ID, code/card number, phone, badge number) as text.
- Never parse a badge number into an integer and then write the altered value back.
- Add database foreign keys and indexes for frequently used search/filter paths.
- Enforce one group leader per group through the single `leader_person_id` field.
- Use a transaction when assigning/replacing group leaders, transferring memberships, or changing an assistant group leader.
- Use partial unique indexes only after product decisions are confirmed (for example, one active assistant group leader per group, or one active group membership per person).
- Do not assume phone number uniqueness.
- Decide whether Ansar ID/code/badge must be unique before applying unique constraints. Until then, report duplicates as validation issues.

### Important indexes

Consider indexes for:

- Normalized/searchable Ansar ID.
- Normalized phone number.
- Name search strategy (case-insensitive matching and/or trigram/full-text support as warranted).
- Badge number normalized sort key, where a safe deterministic key can be maintained.
- `groups.leader_person_id`.
- Active group membership by `group_id` and `person_id`.
- Audit log entity/time and actor/time.
- Report run creation time and report type.

Use `EXPLAIN ANALYZE` on real queries before adding complex search infrastructure.

## 7. Badge-number handling and report sorting

Create a pure domain module for badge normalization and natural sorting. It must have unit tests for Arabic/Bengali numerals, slash-separated values, hyphenated values, letter prefixes, leading zeros, blanks, and duplicate values.

- Keep `badge_number_original` as the source value.
- Derive normalized tokens for comparison only.
- Convert Bengali digits to comparable numeric tokens without changing displayed text.
- Use numeric segment comparison so `১৬/২` precedes `১৬/১০`.
- Define deterministic behavior for unparsable values and duplicates.
- Surface missing/duplicate badge numbers in report readiness validation.

Do not use a database `ORDER BY badge_number` string comparison as the only sorting implementation.

## 8. Report architecture

The report subsystem has a shared preparation/snapshot layer and two distinct renderers.

```text
PostgreSQL
   |
   v
Report Query + Eligibility Validation
   |
   v
Report Data Preparation (pure functions)
   |
   +------------------------------+
   |                              |
   v                              v
Combined Report Engine       Group Report Engine
   |                              |
   +-----------+------------------+
               |
               v
      Shared template primitives
               |
       +-------+-------+
       |               |
       v               v
   Playwright        ExcelJS
      PDF              XLSX
       |               |
       +-------+-------+
               v
     Immutable report snapshot
     + private stored artifact
```

### Combined report engine

1. Select eligible active people and validate organizational assignments.
2. Place উপ-প্রধান first.
3. Place all configured সহকারী উপ-প্রধান by configured position order.
4. Place all group leaders in a separate block, badge-number sorted.
5. Place all group members (assistant group leaders plus regular members) in one flat block, globally badge-number sorted without group sections.
6. Derive badge type labels from the approved mapping.
7. Generate continuous report serial numbers; never persist them as badge numbers.
8. Do not display group names or group headings.

### Individual group report engine

1. Load one group and its leader reference.
2. Derive the sheet/page/export identifier from the leader badge number and name. Example: leader badge `16/2`, name `Nazmus Sakib` => `2-nazmus_sakib`.
3. Exclude the group leader entirely from the report body.
4. Put the designated assistant group leader first.
5. Sort remaining members by badge number ascending.
6. Do not show group identification, leader details, or group headings in the report body.
7. Use report serial numbers beginning at 1 for that group's roster.
8. Do not generate member badge numbers from the leader's badge number.

### PDF generation

Use HTML/CSS templates and Playwright running in a Node.js environment with Chromium. Bundle/local-host Bengali fonts so rendering is deterministic and does not require public internet access.

Requirements:

- Recreate the reference table's multi-level headers and Bengali labels.
- Set the approved page size and margins after visual inspection of both reference PDFs.
- Repeat table headings and report headers as required by the reference.
- Prevent one person's multi-line/two-line table record from splitting across pages.
- Avoid clipped text, missing glyphs, overlapping borders, and orphaned footer blocks.
- Use print CSS and Playwright PDF output; test real PDFs visually.
- Do not rely on browser-default font substitution.

### Excel generation

Use ExcelJS to build a formatted workbook:

- One `Combined` worksheet.
- One worksheet per group, named with the group leader-derived identifier.
- Preserve Bengali column labels, merged headers, borders, widths, row heights, alignment, and print setup.
- Configure print area, orientation, margins, scaling, and repeating header rows where supported.
- Enforce worksheet name restrictions and collision handling without changing the original badge number or person name.
- Verify the workbook in a spreadsheet application and export/print a representative sheet to PDF for visual review.

### Report snapshots

A report run should capture the exact data and ordering used at generation time, plus event metadata and a template version. Store generated artifacts in private storage with access checks. Later changes to a person/group must not alter old snapshots.

## 9. Application interaction patterns

- Prefer Server Components for data-backed pages and read-only rendering.
- Use Client Components for interactive forms, tables, dialogs, import previews, and report-preview controls.
- Use Server Actions for ordinary application mutations.
- Use Route Handlers for file uploads/downloads, report generation, and external HTTP endpoints.
- Do not call a Route Handler from a Server Component when the service can be called directly.
- Use Zod schemas at both transport boundaries and application service boundaries where needed.
- Use DTOs to prevent unintended fields from reaching the client.

## 10. Authentication and authorization

Use Better Auth for authentication/session handling. Build application-specific roles and permissions in the application layer. The Better Auth admin plugin may assist with account administration, but do not let plugin-specific defaults define the business permission model.

Every protected page, mutation, import, report generation, snapshot read, and file download must verify the authenticated actor and permission server-side.

Next.js 16 uses `proxy.ts` rather than the older `middleware.ts` convention. Proxy can provide early redirects, but it is not the only authorization boundary. Re-check authorization in the actual server operation.

### Confirmed Phase 1 authentication & RBAC invariants

- Public self-registration is disabled (`emailAndPassword.disableSignUp: true`), and `role` and `isActive` have `input: false` in Better Auth `additionalFields`.
- Deactivated accounts (`isActive: false`) are blocked at sign-in via a Better Auth before-hook, have their active `session` rows revoked immediately upon deactivation, and are rejected on every server request by `getCurrentActor()`.
- User administration enforces `SELF_DEACTIVATION_FORBIDDEN`, `SELF_ROLE_CHANGE_FORBIDDEN`, and `LAST_ADMIN_REQUIRED` inside database transactions.

## 11. File processing and storage

- Upload files into private/quarantine storage, not a public static directory.
- Validate extension, size, encoding, parser result, and expected columns; MIME type alone is not trustworthy.
- Store import metadata and row-level validation results.
- Do not retain original CSV files indefinitely unless there is a documented retention policy.
- Store generated PDFs/XLSX in private storage and use authenticated download routes or short-lived signed URLs.
- Avoid exposing private object keys or filesystem paths to clients.

## 12. Deployment architecture

Initial production shape:

```text
Internet
  -> HTTPS reverse proxy (Caddy/Nginx)
  -> Dockerized Next.js Node.js application
       -> PostgreSQL 18
       -> Private storage (volume or S3-compatible)
       -> Playwright/Chromium in compatible Node image
```

Use separate production and staging environments. Keep secrets in environment/secret management, not in source control. Run migrations as a controlled deployment step, not from every application instance at startup. Schedule encrypted database backups and storage backups; test restoration.

Do not add Redis or a queue until import/report workload demonstrates a need. If long-running work emerges, evaluate a PostgreSQL-backed job queue first. Do not run unbounded Chromium processes inside a request handler; impose timeouts, concurrency limits, and size limits. Move heavy generation to a worker process when required.

## 13. Observability and reliability

- Structured logs with request/correlation IDs.
- Do not log full personal profiles, credentials, session tokens, or raw report content.
- Capture server errors and report-generation failures.
- Track import counts, invalid-row counts, report generation durations, and failure rates.
- Add health checks for app and database connectivity.
- Monitor disk usage and private artifact retention.
- Document backup and restore procedures.

## 14. Verification references

Use official documentation and check compatibility at implementation time:

- Next.js App Router: https://nextjs.org/docs/app
- Next.js Server and Client Components: https://nextjs.org/docs/app/getting-started/server-and-client-components
- Next.js Route Handlers: https://nextjs.org/docs/app/getting-started/route-handlers
- Next.js production checklist: https://nextjs.org/docs/app/guides/production-checklist
- shadcn/ui Next.js setup: https://ui.shadcn.com/docs/installation/next
- Tailwind CSS with Next.js: https://tailwindcss.com/docs/installation/framework-guides/nextjs
- Drizzle PostgreSQL: https://orm.drizzle.team/docs/get-started-postgresql
- Drizzle migrations: https://orm.drizzle.team/docs/migrations
- Drizzle transactions: https://orm.drizzle.team/docs/transactions
- Better Auth Next.js integration: https://better-auth.com/docs/integrations/next
- Better Auth admin plugin: https://better-auth.com/docs/plugins/admin
- Playwright PDF API: https://playwright.dev/docs/api/class-page#page-pdf
- ExcelJS: https://github.com/exceljs/exceljs
- PostgreSQL 18 documentation: https://www.postgresql.org/docs/18/
