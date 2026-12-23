# Codex / Wiki

**Source routing:** `src/codex-catalog.js`, `src/settlement-codex.js`, `src/codex-wiki.js`, `content/codex/`, `wiki/catalog.json`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [CODEX-CATALOG.md](../../../../CODEX-CATALOG.md) · [CODEX-WIKI.md](../../../../CODEX-WIKI.md) · [CODEX-OBSIDIAN.md](../../../../CODEX-OBSIDIAN.md); search canonical status, decisions and backlog by the task's ID/module.

- Use runtime provider-owned facts and stable IDs; editorial notes originate in Obsidian, and generated outputs use the documented workflow.
- Do not place arbitrary AGENTS.md inside `content/codex/`: scans expect editorial Markdown frontmatter. Preserve safe rendering and public/in-game agreement.

**Evidence:** `qa/codex-*-regression.cjs`, generator/import check-mode and Wiki browser checks.
