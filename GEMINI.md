# Mandatory Workspace Invariants for AI Coding Agents

Every AI agent working in this repository must strictly adhere to the following rules:

## 1. Trail First for ALL Code Exploration & Discovery
This repository is indexed in `.trail/cache/` (875+ nodes, 2440 edges).
- **NEVER** run generic directory searches (`Get-ChildItem -Recurse`, `find`, `grep -rn`, or `dir /s`) or read full source files to locate symbols, files, or logic.
- Use `trail ask "<query>" --source` to get ranked nodes with exact `file:line` spans inlined.
- Use `trail grep "<literal>"` for exhaustive search over indexed files.
- Use `trail skeleton <file>` to skim definition signatures and spans (~10× cheaper than reading the file).
- Use `trail callers <symbol>` to inspect caller graphs and blast radii.
- Use `trail map` when orienting in a new or unfamiliar directory cluster.
- Only open source files when a crux is truncated (`+N more lines`), reading **only** that exact line range.
- After code modifications, always run `trail build` to keep `.trail/cache/` synchronized.
- Report cumulative token savings at the end of each turn: `🌱 trail saved ~N tokens this turn`.

## 2. shadcn/ui First for All UI
- All UI interfaces, pages, dialogs, sheets, forms, controls, and tables MUST use existing shadcn/ui components (`components/ui/*`) or install them via `pnpm dlx shadcn@latest add <component>`.
- Base UI Primitives:
  - `<DropdownMenuLabel>` MUST be wrapped in `<DropdownMenuGroup>`.
  - `<Button>` rendering a Next.js `<Link>` via `render={<Link ... />}` MUST pass `nativeButton={false}`.
  - NEVER wrap a `<Button>` inside a `<Link>` (e.g. `<Link><Button ...>...</Button></Link>`). Always use `render={<Link ... />}` with `nativeButton={false}` or use `<Link className={buttonVariants(...)}>`.

## 3. Typography & Bengali Invariants
- Enforce `line-height >= 1.5` globally on Bengali text.
- Never apply `uppercase` or wide `tracking` transformations to Bengali glyphs.
- Always use `tabular-nums` in the primary typeface (`Noto Sans Bengali`) for aligning numbers.
