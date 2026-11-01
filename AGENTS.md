<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->



## Application Building Context

Read the following files in order before implementing
or making any architectural decision:

1. `project-overview.md` — product definition,
   goals, features, and scope
2. `architecture.md` — system structure,
   boundaries, storage model, and invariants
3. `ui-context.md` — theme, colors, typography,
   and component conventions
4. `code-standards.md` — implementation rules
   and conventions
5. `ai-workflow-rules.md` — development workflow,
   scoping rules, and delivery approach
6. `progress-tracker.md` — current phase,
   completed work, open questions, and next steps

Update `progress-tracker.md` after each
meaningful implementation change.

If implementation changes the architecture, scope, or
standards documented in the context files, update the
relevant file before continuing.



## Mandatory UI Rule — shadcn/ui First

All UI interfaces, pages, layouts, dialogs, forms, controls, inputs, badges, data tables, and interactive elements MUST use **shadcn/ui** for everything:

1. **Always use shadcn/ui first:** Whenever implementing, updating, or styling any UI, use existing shadcn/ui components (`components/ui/*`) or install required shadcn components (`pnpm dlx shadcn@latest add <component>`). Never reinvent standard controls or primitives from scratch.
2. **Compose newly needed components from shadcn primitives:** When a new UI component, composite workflow, or complex pattern is required, compose it directly using shadcn primitives (e.g., `Dialog`, `Sheet`, `Table`, `Input`, `Select`, `DropdownMenu`, `Card`, `Badge`, `Tooltip`, `Form`) to build the custom component.
3. **Custom code only as an absolute last resort:** Write custom UI code or raw elements only if it is genuinely impossible to construct or compose them using shadcn primitives. Even when custom code is required, it must strictly adhere to the project design tokens, OKLCH CSS variables, and WCAG 2.2 AA accessibility standards documented in `ui-context.md`.
4. **Base UI Primitive Rules:**
   - **`DropdownMenuLabel` requires `DropdownMenuGroup`:** Always wrap `<DropdownMenuLabel>` inside `<DropdownMenuGroup>` (`<MenuPrimitive.GroupLabel>` requires `MenuGroupContext`). Never place `<DropdownMenuLabel>` directly under `<DropdownMenuContent>`.
   - **`Button` rendering links:** When rendering Next.js `<Link>` or `<a>` via `render={<Link ... />} `, always pass `nativeButton={false}` to `<Button>` to prevent Base UI button semantic warnings.
