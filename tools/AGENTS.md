# Development tooling and generators

- Inspect script inputs, output paths and read-only/check options before execution. Prefer reproducible generation and verify output using the tool's own check mode. Do not modify unrelated generated files.
- Asset manifest: `build-asset-manifest.cjs` ([Asset Lab audit](../docs/ASSET-LAB-AUDIT.md)); context guard: `context-guard.cjs` with `node qa/context-guard-regression.cjs` ([PR workflow](../docs/context/PR-WORKFLOW.md)).
- Codex export/import: read [CODEX-CATALOG](../docs/CODEX-CATALOG.md) and [CODEX-OBSIDIAN](../docs/CODEX-OBSIDIAN.md); use the documented --check paths first and never overwrite the author's external Obsidian vault.
- Tool changes are operational under the context guard. Do not add a runtime dependency or automatically invoke destructive actions on a developer's local files.
