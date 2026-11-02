# Mandatory Rule: Trail First for ALL Code Exploration

This workspace is indexed by Trail in `.trail/cache/` (875+ nodes, 2440 edges).

Every AI agent working in this repository MUST follow these invariants:

1. **Never use generic shell greps or recursive directory searches (`Get-ChildItem -Recurse`, `find`, `dir /s`, `grep -rn`)** to locate features, files, or symbols when `trail` can answer it.
2. **First-line exploration tools:**
   - **`trail ask "<question>" --source`**: Get top ranked nodes with exact `file:line` spans inlined.
   - **`trail grep "<literal>"`**: Exhaustive search over indexed files grouped by symbol.
   - **`trail skeleton <file>`**: Skim API and definition signatures at ~10× lower token cost than reading files.
   - **`trail callers <symbol>`**: Precomputed dependency and call graphs.
   - **`trail map`**: Compact cluster and hotspot orientation.
3. **Never read whole files blindly:** Read only the exact `file:line` ranges returned by `trail` when a crux is truncated.
4. **Always run `trail build`** after creating or modifying code to keep the graph in sync.
5. **Always report token savings** at the end of every reply: `🌱 trail saved ~N tokens this turn`.
