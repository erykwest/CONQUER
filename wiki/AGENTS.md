# Public and in-game Codex Wiki

- Read [Wiki contract](../docs/CODEX-WIKI.md), [catalog contract](../docs/CODEX-CATALOG.md) and [editorial source](../docs/CODEX-OBSIDIAN.md). `catalog.json` is an exported artifact; use the documented generator/check flow rather than hand-editing the derived catalog.
- Keep the public view and in-game view consistent; respect stable IDs, provider-owned stats and safe text rendering. Run relevant `qa/codex-*-regression.cjs` and Wiki browser checks.
