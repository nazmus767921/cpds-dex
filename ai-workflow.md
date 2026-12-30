# AI Development Workflow — Project Rules for Coding Agents

This file defines how an AI coding agent must work in this repository. It supplements `project-overview.md`, `architecture.md`, `code-standards.md`, `DESIGN.md`, and `master-build-phases.md`.

## 1. Source-of-truth order

Before changing code, read these documents in order:

1. `project-overview.md` — product scope and confirmed business rules.
2. `architecture.md` — technical architecture and module boundaries.
3. `code-standards.md` — coding, testing, security, and data rules.
4. `DESIGN.md` — UI and print presentation requirements.
5. `master-build-phases.md` — build sequence and acceptance gates.
6. The actual source PDFs in `docs/references/` — visually inspect report layout before implementing report output.

If a requirement is ambiguous, consult the explicit “Open decisions” section in `project-overview.md`. Do not silently settle an unresolved business rule with a destructive schema constraint or report behavior. Make a safe interim choice, document it, and expose it for approval.

## 2. Repository reconnaissance first

At the start of a task:

- Inspect the existing repository, package manager, framework version, scripts, environment configuration, and current implementation.
- Identify whether the codebase is new or existing.
- Read relevant code before editing it.
- Inspect current tests and lint/typecheck commands.
- Do not overwrite existing working patterns without explaining why they should change.
- Do not scaffold a second application inside an existing application.

If the repository is empty, initialize the selected stack from official current stable templates and pin compatible dependency versions. Do not use prereleases unless explicitly approved.

## 3. Work in phases, not a giant code dump

Follow `master-build-phases.md` in order. Implement one coherent phase or vertical slice at a time.

For every phase:

1. State the phase goal and acceptance criteria internally/in the work summary.
2. Inspect relevant existing code.
3. Identify the smallest safe implementation plan.
4. Implement schema/domain/server/UI/test changes together when they form one vertical slice.
5. Run targeted tests after each meaningful change.
6. Run full lint, typecheck, tests, and production build at the phase gate.
7. Update documentation and record any decisions or deviations.
8. Do not claim completion while checks fail or critical work is stubbed.

Do not move to a later phase merely because files or UI placeholders exist. The phase is complete only when its acceptance criteria are implemented and verified.

## 4. Preserve product rules

Treat the following as non-negotiable unless the owner explicitly changes them:

- Badge numbers are manually entered/edited; never auto-generate them.
- Badge numbers are stored and displayed as text.
- Combined report order: উপ-প্রধান first; assistant deputy heads by position order; all group leaders by badge number; then all assistant group leaders and regular members together in one flat global badge-number-sorted list.
- The combined report has no group headings or group-wise member blocks.
- Every group has exactly one group leader.
- A group leader is not a row in that group's individual roster.
- The individual group roster starts with the assistant group leader, then remaining members sorted by badge number.
- The group leader's badge/name identify the sheet/page/export name. Example: `16/2` + `Nazmus Sakib` => `2-nazmus_sakib`.
- No group identification or group leader information appears in the individual group report body.
- Group member badge numbers must not be derived from the leader's badge number.
- Badge type labels derive from category: deputy সবুজ, assistant deputy হলুদ, group leader কমলা, assistant group leader/member লাল.
- Use the uploaded blank and populated PDFs as report design references.

## 5. Avoid unsupported assumptions

- Do not make phone numbers unique without explicit approval.
- Do not invent a permanent “সাধারণ গ্রুপ সদস্য” designation; model ordinary group membership as a membership role unless approved.
- Do not assume people can belong to multiple groups at the same time; flag this as an open policy and implement a safe, documented default.
- Do not decide how missing/duplicate badge numbers are repaired. Show validation issues; never fabricate values.
- Do not assume a Bangla-only name can be transliterated to the desired sheet-name slug automatically.
- Do not assume page size/margins solely from extracted PDF text; inspect source page images and get the visual result close to the source.
- Do not add group leader details to the individual group report body.

## 6. Implement domain logic before UI duplication

Before building a UI for a business rule, create or identify the domain/application service that owns it.

Examples:

- `sortCombinedReportRows()` owns combined ordering.
- `sortGroupRosterRows()` owns per-group ordering.
- `getBadgeTypeLabel()` owns badge type mapping.
- `compareBadgeNumbersNaturally()` owns badge sorting.
- `buildGroupExportIdentifier()` owns group sheet/filename derivation.
- `validateReportReadiness()` owns missing/duplicate/assignment checks.

UI components may display the result, but they must not reimplement these algorithms.

Pure domain functions should be deterministic and covered by unit tests.

## 7. Security workflow

For every new server operation, ask:

1. Is the actor authenticated?
2. Is the actor authorized for this operation and resource?
3. Is every input validated server-side?
4. Can a user access another group's/person's/report's data by changing an ID?
5. Are database writes transactional where multiple records change?
6. Is an audit event required?
7. Could sensitive data leak through logs, error messages, client props, or public file URLs?

Do not rely only on `proxy.ts` redirects or hidden UI controls. Enforce access inside the operation that reads or mutates the data.

## 8. Reference-driven report workflow

Before report implementation:

- Open and visually inspect every page of `format.pdf` and `combined-report.pdf`.
- Record the table columns, multi-row headings, merged cells, invocation/title, event metadata, footer, page breaks, and repeated headings.
- Compare extracted text with page images; treat the page image as the authoritative visual reference if PDF text extraction is garbled.
- Build representative fixtures with deputy roles, multiple assistant deputy positions, multiple group leaders, assistant group leaders, and ordinary members.
- Test ordering separately from visual rendering.
- Render PDFs and inspect every page image.
- Open/export the Excel workbook and inspect sheet names, formatting, and print pagination.
- Do not call report output “matching the reference” until it has been visually checked.

## 9. Database and migration workflow

- Make schema changes through Drizzle schema and generated migration files.
- Review generated SQL before applying it.
- Never use a destructive migration without explicit review and a backup/rollback plan.
- Do not edit migrations already applied to shared/production environments.
- Seed only non-sensitive demonstration fixtures in development/test.
- Keep production seed/bootstrap procedures explicit and secure.
- Verify important unique/check/foreign-key constraints with PostgreSQL integration tests.

## 10. UI workflow

- Use shadcn/ui components and keep the visual system consistent with `DESIGN.md`.
- Build complete workflows, not inert screens.
- Implement loading, empty, error, permission-denied, and success states.
- Make form validation understandable in Bengali/English as appropriate.
- Confirm destructive actions.
- Use responsive layouts and keyboard-accessible controls.
- Do not add chart widgets or dashboard metrics without real query-backed data.

## 11. Testing gates

At minimum, use:

- Unit tests for domain functions and validation.
- PostgreSQL integration tests for transactions and constraints.
- End-to-end tests for authentication, RBAC, people, imports, groups, and report downloads.
- PDF visual checks against reference pages.
- Excel workbook/worksheet checks and print checks.

Required commands should be defined in `package.json` (names can be adjusted to the actual setup):

```bash
bun run lint
bun run typecheck
bun run test
bun run test:e2e
bun run build
```

Run the commands relevant to the change, then all phase-gate commands before marking a phase complete. If a script is not yet present, create it as part of the project setup rather than claiming it passed.

## 12. Dependency and documentation discipline

- Check official documentation for the exact installed version before using APIs.
- Prefer stable releases and compatible versions.
- Avoid adding a package for a task already supported by the chosen stack.
- Record major dependency choices and architecture decisions in the context files.
- Update docs when the implementation changes a schema, permission, workflow, or report rule.
- Do not invent API methods, config keys, or CLI flags.

## 13. Task completion summary

For every completed task/phase, provide a concise handoff containing:

- What was implemented.
- Important files/modules changed.
- Database migrations created/applied (if any).
- Tests and commands run, with actual outcomes.
- Known gaps, assumptions, and follow-up decisions.
- Whether the phase acceptance criteria are met.

Never say “complete” if the implementation is only a mockup, placeholder, or unverified happy path.
