# Code Standards — People Information Management & Organizational Reporting System

These standards are mandatory for production code. Apply them consistently across UI, server, domain, database, import, and report-generation modules.

## 1. General principles

- Prefer explicit, maintainable code over clever abstractions.
- Keep business rules in domain/application services, not inside UI components.
- Keep feature boundaries clear and avoid circular dependencies.
- Use the simplest design that satisfies the requirement; do not introduce infrastructure without a demonstrated need.
- Never silently change confirmed business rules.
- Do not leave TODO-only implementations, mock production data, or placeholder buttons in a completed phase.

## 2. TypeScript

- Enable `strict: true` and keep strict null checks enabled.
- Avoid `any`. Use `unknown` and narrow it when handling untrusted data.
- Define explicit input/output types for service boundaries.
- Prefer discriminated unions for stateful outcomes such as import rows and report-generation results.
- Use `as const` for stable code maps where helpful.
- Avoid broad type assertions that bypass validation.
- Keep domain types independent of React and Drizzle where practical.
- Do not leak ORM row types directly into client components; map to DTOs.

## 3. Naming conventions

- Components and React types: `PascalCase`.
- Functions, variables, hooks: `camelCase`.
- Constants: `UPPER_SNAKE_CASE` for true global constants; otherwise `camelCase`.
- Database table and column names: `snake_case`.
- File names: follow feature convention, preferably `kebab-case` for non-component modules and `PascalCase.tsx` only where the component convention is already established.
- Use stable machine codes for roles/designations; do not use Bengali display labels as programmatic identifiers.

Example designation codes:

```ts
export const DESIGNATION_CODES = {
  DEPUTY_HEAD: "deputy_head",
  ASSISTANT_DEPUTY_HEAD: "assistant_deputy_head",
  GROUP_LEADER: "group_leader",
  ASSISTANT_GROUP_LEADER: "assistant_group_leader",
} as const;
```

Assistant deputy positions should include a numeric order value rather than require a new code branch for every additional position.

## 4. Next.js and React standards

- Use App Router conventions.
- Default to Server Components for data-backed pages.
- Add `"use client"` only when state, event handlers, browser APIs, or a client-only library is needed.
- Keep Client Component boundaries as low and narrow as practical.
- Do not access the database from Client Components.
- Do not expose secrets, service credentials, or privileged query results in client props.
- Use Server Actions for ordinary mutations and Route Handlers for file/HTTP endpoints.
- Do not treat Server Actions as the domain layer; call application services from them.
- Do not make a Server Component fetch its own Route Handler over HTTP when it can call the application service directly.
- Add loading, empty, error, and success states to all meaningful data workflows.
- Use `Suspense` only where it improves streaming or loading behavior; do not introduce it decoratively.
- Base UI component conventions:
  - `DropdownMenuLabel` must always be enclosed within a `<DropdownMenuGroup>` wrapper (`MenuGroupContext` requirement).
  - When passing non-button elements (such as Next.js `Link` or `<a>`) to `<Button render={...}>`, explicitly set `nativeButton={false}`. Never wrap `<Button>` inside `<Link>`.

## 5. Validation and error handling

- Validate all external input with Zod: forms, Server Actions, Route Handlers, CSV rows, URL parameters, and report configuration.
- Treat all client input and uploaded file content as untrusted.
- Perform authorization before protected mutations or reads.
- Return structured, user-safe errors; do not expose SQL, stack traces, credentials, or internal filesystem paths.
- Log unexpected server errors with a request/correlation ID.
- Use domain-specific errors for expected business-rule failures (e.g. group already has an assistant group leader, person already has an active group assignment, duplicate badge warning).
- Do not swallow errors with empty catch blocks.
- Use transactions for multi-table operations that must succeed or fail together.

## 6. Database standards

- Define schema in Drizzle and commit generated SQL migrations to version control.
- Production deployments apply reviewed migrations; do not rely on ad hoc `push` against production.
- Do not rewrite an applied migration. Create a new migration for subsequent changes.
- Use foreign keys for relationships and check constraints where suitable.
- Add indexes based on actual search and query paths.
- Store Ansar ID, code/card number, phone number, and badge number as text.
- Never use floating-point numeric types for identifiers.
- Preserve original user-entered text; normalize only into separate helper/search fields when justified.
- Never auto-generate a badge number.
- Avoid premature unique constraints for fields whose uniqueness has not been confirmed. In particular, do not make phone number unique by default.
- Use transactions for membership transfers, group leader changes, assistant group leader changes, CSV commits, and report snapshot creation.
- Use soft archival for people/groups where history and auditability matter.
- Use UTC timestamps in storage and format them for the user locale in the UI.

## 7. People and group business rules

- Keep permanent organizational designation separate from group membership role.
- A group has exactly one group leader reference.
- The group leader is not a roster membership row and must not appear as a member in the individual group report.
- The individual group roster starts with the group's designated assistant group leader.
- Remaining group members sort by badge number ascending.
- The combined report does not use group-wise ordering or group headings.
- Do not invent “সাধারণ গ্রুপ সদস্য” as a permanent designation unless approved; ordinary membership may be a membership role.
- Do not infer or generate group-member badge numbers from a leader's badge number.
- If a membership/business rule is not confirmed, document the assumption and prevent destructive irreversible enforcement until approved.

## 8. Badge number and sorting standards

- Store the original badge number as text and display it unchanged.
- Implement a pure natural-sort comparator in the domain layer.
- Support Bengali and ASCII digits, slash and hyphen separators, and mixed alpha-numeric segments.
- Unit-test values such as `১৬/২`, `১৬/১০`, `16/2`, `16/10`, `16-2`, and values with leading zeros.
- Do not use plain lexical ordering as the only comparator.
- Do not create a badge number if it is missing.
- Duplicate/missing badge numbers must be surfaced as report-readiness issues or warnings according to the approved policy.
- Use a stable tie-breaker to ensure deterministic output when badge numbers compare equal.

## 9. Designation and badge-type mapping

Keep a central domain mapping, not duplicated conditional expressions across components and report templates:

| Category | Bengali type label |
|---|---|
| Deputy head | সবুজ |
| Assistant deputy head | হলুদ |
| Group leader | কমলা |
| Assistant group leader | লাল |
| Regular group member | লাল |

Assistant deputy ordering is driven by the configured position index. The badge-type label is derived, never selected manually during ordinary profile editing.

## 10. CSV import standards

- Treat CSV as untrusted input.
- Validate encoding and headers; support a clear column-mapping step.
- Preserve identifiers and phone values as strings, including leading zeros.
- Never interpret badge numbers as floating-point values or dates.
- Preview normalized/mapped data before commit.
- Detect duplicates using the approved identifier policy and show row-level conflicts.
- Keep raw row number and a safe error description for each invalid row.
- Require explicit user confirmation before database writes.
- Make import retries idempotent or safely detectable; do not blindly re-import the same file.
- Record the uploader, timestamp, source filename, totals, and outcomes.
- Do not let a CSV import bypass the same domain validation as manual entry.

## 11. Report-generation standards

- Keep report data preparation separate from rendering.
- Use one shared report data contract and two independent ordering strategies: combined and individual group.
- Build report output from a consistent database snapshot/transactional read where appropriate.
- Save a report snapshot with exact values, order, event metadata, and template version.
- Never mutate master people records to populate report-only signature/date/remarks fields.
- Bundle/local-host Bengali fonts for deterministic server rendering.
- Run Playwright/Chromium in a compatible Node.js runtime, not Edge.
- Do not fetch public fonts or assets during PDF generation.
- Avoid inline CSS scattered across data-generation functions; maintain dedicated template and print styles.
- Keep the group leader out of the individual group report body. Use leader name/badge only for the sheet/page/export identifier.
- Keep group identifiers/headings out of the group report body.
- Preserve serial number as a generated row sequence, never a badge number.
- Validate PDF and XLSX visually with representative fixtures after any template change.

## 12. Excel and file naming

- Preserve the full original badge number in person data.
- Derive group sheet/page identifiers through one tested helper.
- For the confirmed example, `16/2` + `Nazmus Sakib` => `2-nazmus_sakib`.
- Sanitize Excel-prohibited characters and enforce the 31-character worksheet-name limit.
- Resolve worksheet-name collisions deterministically and visibly in export metadata.
- Do not silently invent transliterations for Bangla-only names; use an approved override/fallback strategy.
- Generated files must be stored privately and downloaded only after authorization.

## 13. Authorization and security

- Enforce RBAC inside server-side service/route boundaries.
- Do not trust role values supplied by the browser.
- Check authorization for every report download and snapshot read, not only report creation.
- Protect against insecure direct object references by checking resource access before returning group/person/report data.
- Rate-limit login, password reset, and other sensitive endpoints where appropriate.
- Validate upload size, file extension, content/parse result, and storage location.
- Keep private uploads and report artifacts outside public static directories.
- Keep secrets only in environment/secret management.
- Do not log passwords, session tokens, or complete personal records.
- Use secure cookies and HTTPS in production.

## 14. UI, Brand Design & Anti-AI-Slop Invariants

Strictly enforce all guidelines in [ui-context.md](ui-context.md):

- **Mandatory shadcn/ui first:** All UI components, interfaces, forms, dialogs, dropdowns, tables, and controls MUST use shadcn/ui (`components/ui/*`). Add official shadcn components via CLI (`bunx shadcn@latest add <component>`) whenever an uninstalled component is needed.
- **Compose new components from shadcn primitives:** When a new custom component or composite workflow is needed, compose it directly using shadcn primitives (e.g., `Dialog`, `Sheet`, `Table`, `Input`, `Select`, `DropdownMenu`, `Card`, `Badge`, `Tooltip`, `Form`).
- **Custom code only as an absolute last resort:** Never write custom raw UI elements from scratch unless it is genuinely impossible to construct or compose them using shadcn primitives. Custom code must strictly adhere to the design tokens, OKLCH variables, and WCAG 2.2 AA standards documented in `ui-context.md`.
- **Zero AI Slop Policy:** Strictly ban generative UI clichés: no gradient backgrounds/buttons/text, no glassmorphism or `backdrop-blur`, no icon-in-circle KPI cards, no fake sparklines, no eyebrows or floating pill chips, no decorative crosshairs/hairline grids, and no resting card drop-shadows.
- **Brand Consistency:** Maintain the institutional authority of CPDS using One Ground, One Ink, and Institutional Emerald (`--primary`) as the sole accent, with colored pixels <= 5% on operational working screens.
- **Dual-Cue Semantics:** Avoid colour-only communication; show Bengali badge-type text and/or a clear label alongside colour cues.
- **Bengali Typography Invariants:** Support Bengali content with `line-height >= 1.55`, tabular numbers (`tabular-nums`), and zero uppercase or letter-spacing (`tracking`) transformations.
- **Cross-Discipline Review Standards:** Interactive elements must declare accessible names, 3:1 focus rings, keyboard accessibility, 320px/200% zoom resilience, and explicit confirmation modals for destructive operations.

## 15. Testing standards

Every feature phase must include tests appropriate to the change:

- Unit tests for domain rules, badge sorting, badge-type mapping, report order, slug generation, and validation.
- PostgreSQL integration tests for constraints, transactions, and repository behavior.
- End-to-end tests for authentication, RBAC, people CRUD, CSV import, group membership, report flows, and downloads.
- Visual regression or snapshot tests for representative PDF pages.
- Test edge cases: Bengali and ASCII digits, missing/duplicate badge numbers, long names, Bangla-only names, duplicate worksheet names, empty groups, and assistant-group-leader assignment changes.

Do not mark a phase complete while tests fail or lint/type checks are bypassed.

## 16. Pull request / change checklist

Before considering a change complete:

- [ ] Requirement and business rule are understood.
- [ ] Input validation exists at the server boundary.
- [ ] Authorization is enforced server-side.
- [ ] Database writes use appropriate transactions and constraints.
- [ ] Audit event is emitted for important changes.
- [ ] UI includes loading, empty, error, and success states.
- [ ] UI complies with Anti-AI-Slop and Brand Design Invariants in [ui-context.md](ui-context.md).
- [ ] Tests cover expected behavior and edge cases.
- [ ] `bun run lint`, `bun run typecheck`, and relevant tests pass.
- [ ] Build succeeds.
- [ ] No secrets or personal data are exposed in logs or client payloads.
- [ ] Documentation is updated if architecture or business behavior changed.
