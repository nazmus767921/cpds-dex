# Progress Tracker — People Information Management & Organizational Reporting System

**Current Status:** Phase 0 Completed  
**Next Phase:** Phase 1 — Database Foundation, Authentication, and RBAC  
**Last Updated:** 2026-10-31

---

## Phase Status Summary

| Phase | Description | Status | Verification Gate |
|---|---|---|---|
| **Phase 0** | Product validation, repository inspection, and project bootstrap | ✅ **Completed** | Build, Lint, Typecheck, Unit Test passing; visual PDF analysis completed |
| **Phase 1** | Database foundation, authentication, and RBAC | ⏳ Ready to Start | Schema, migrations, Better Auth, RBAC guards |
| **Phase 2** | Designation catalogue and people management | ⚪ Queued | Server-side CRUD, search, pagination, audit |
| **Phase 3** | CSV import workflow | ⚪ Queued | Stream-aware parsing, mapping, validation, rollback |
| **Phase 4** | Group management and roster workflows | ⚪ Queued | 1 leader per group, assistant group leader, roster sort |
| **Phase 5** | Domain rules and combined report data engine | ⚪ Queued | Hierarchy ordering, natural badge sort, pure tests |
| **Phase 6** | Combined report PDF and XLSX outputs | ⚪ Queued | Playwright PDF, ExcelJS, visual match to reference |
| **Phase 7** | Individual group report engine and outputs | ⚪ Queued | Leader excluded, assistant 1st, sheet slug |
| **Phase 8** | Report snapshots, history, and audit completion | ⚪ Queued | Immutable snapshot reproduction, authorized download |
| **Phase 9** | Production hardening, deployment, and acceptance testing | ⚪ Queued | Security audit, backups, end-to-end tests |

---

## Phase 0 Completion Record

### Work Delivered
1. **Repository & Tech Baseline Inspection:**
   - Next.js 16.4.3 (App Router, Turbopack, standalone output configured).
   - React 19.3.1.
   - Tailwind CSS v4 with custom OKLCH semantic palette and `@theme inline`.
   - shadcn/ui configured with `@base-ui/react` primitives.
   - TypeScript 5 with `strict: true`.
   - Node.js 24 + pnpm 11 package management.
2. **Visual Inspection of Reference PDFs:**
   - Detailed visual inspection of `docs/references/format.pdf` (blank format) and `docs/references/combined-report.pdf` (3-page populated reference).
   - Documented full findings in `docs/references/pdf-analysis.md`:
     - 16 person record units per page.
     - Two-tier nested cell structure (Upper line: Serial, Badge No, ID No, Name, Mother, Signature, Remarks; Lower line: Badge Type, Code No, Phone, Father, Date).
     - Combined hierarchy: Deputy Head (সবুজ) -> Assistant Deputy Heads by position (হলুদ) -> Group Leaders naturally sorted (কমলা) -> All group members flat sorted by badge (লাল).
     - Footer with centered `উপ-প্রধান/সহকারী উপ-প্রধান` block on all pages.
     - Continuous Bengali serial numbers (১ to ৪৮).
3. **Database & Infrastructure:**
   - Upgraded to `drizzle-orm@1.0.0-rc.5` and `drizzle-kit@1.0.0-rc.5`.
   - Installed official Drizzle agent skill in `.agents/skills/drizzle/`.
   - Updated database client initialization to Drizzle 1.0 syntax (`drizzle({ client: pool })`).
   - Configured Drizzle Kit in `drizzle.config.ts`.
   - PostgreSQL connection pool with connection timeout, health check helper in `server/db/index.ts`.
   - Docker development configuration in `docker-compose.yml` (PostgreSQL 17/18 with health checks and persistent volume).
   - Multi-stage production `Dockerfile` with standalone runner.
4. **Environment & Runtime Validation:**
   - Zod schema validation in `lib/env/index.ts` executing at startup and build boundaries.
   - Non-secret `.env.example` and local `.env.local`.
   - `.gitignore` updated with exception for `.env.example`.
5. **Application Shell & UI:**
   - `Noto_Sans_Bengali` font loaded via Google Fonts with Bengali and Latin subsets.
   - Responsive `AppShell` with `AppSidebar`, `AppHeader`, real-time database connection status pill, dark/light theme toggle, and Bengali navigation hierarchy.
   - Server-rendered Home Page showcasing system status, reference assets, and context documents.
6. **API & Test Harness:**
   - Health endpoint `/api/health` providing JSON health metadata and database connectivity check.
   - Vitest unit testing suite configured in `vitest.config.ts` (`pnpm test` passing).
   - Playwright E2E configuration in `playwright.config.ts` (`pnpm test:e2e`).
   - Lint (`pnpm lint`), typecheck (`pnpm typecheck`), and build (`pnpm build`) passing without errors.

---

## Open Decisions & Interim Working Policies

1. **Active Group Assistant Group Leader:**
   - Working policy: Active groups require an assistant group leader for official reports, but group creation allows intermediate draft state.
2. **Group Membership:**
   - Working policy: At most one active group membership per person at a time.
3. **Unassigned People in Reports:**
   - Working policy: People without group assignments will be flagged in report-readiness issues rather than silently dumped into member lists.
4. **Uniqueness Constraints:**
   - Working policy: Phone numbers are not unique. Ansar ID and Code No are validated for duplicates and warned during import/creation.
5. **Sheet Name Collision:**
   - Working policy: Example `16/2` + `Nazmus Sakib` => `2-nazmus_sakib`. Collisions append deterministic sequence suffix `_2`.

---

## Next Steps (Phase 1)
- Install and configure Better Auth with Drizzle adapter and PostgreSQL.
- Implement the 3 roles: `admin`, `editor`, `viewer`.
- Build application-owned RBAC permissions and server-side authorization guards.
- Implement Drizzle schema for `users`, `accounts`, `sessions`, `verifications`, and initial core tables.
- Create initial secure admin bootstrap procedure and unit/integration tests for RBAC.
