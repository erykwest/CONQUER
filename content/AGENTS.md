# Editorial content (Codex)

- `codex/` contains publication Markdown from the author's Obsidian vault, not agent instructions. Do not place AGENTS.md or other arbitrary Markdown inside `codex/`: the export/import tooling scans those notes and expects the editorial frontmatter.
- Follow [CODEX-OBSIDIAN](../docs/CODEX-OBSIDIAN.md) and [CODEX-CATALOG](../docs/CODEX-CATALOG.md); authoring vault is the source, Git publication copy and derived Wiki output must remain consistent. Do not invent prices/rules; use gameplay providers and stable catalog IDs.
- Use the documented check-mode workflow and relevant `qa/codex-*-regression.cjs` tests.
