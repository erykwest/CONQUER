# Generators and tooling

**Source routing:** `tools/`, `tools/blender/`, `scripts/`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [ASSET-LAB-AUDIT.md](../../../../ASSET-LAB-AUDIT.md) · [CODEX-OBSIDIAN.md](../../../../CODEX-OBSIDIAN.md) · [seasonal-music.md](../../../../seasonal-music.md); search canonical status, decisions and backlog by the task's ID/module.

- Use existing tool inputs/outputs and check options; do not hand-edit derived outputs or overwrite the author vault.
- For Blender, use existing family generators/helpers; export affected models only and review with the Asset Lab. Preserve source, licenses and stable IDs.

**Evidence:** Tool-specific checks and regressions, with generated diff reviewed against intended inputs.

- Regia cinematografica: [tools/cinematics/README.md](../../../../../tools/cinematics/README.md). Cattura solo su fixture e browser isolato; usa la simulazione e i preview reali, senza modificare salvataggi o confondere coreografia con gameplay. Verificare sample e video prima di pubblicare.

Per CINEMATICS consultare tools/cinematics/README.md. Non confondere controlli tecnici con approvazione visiva e sonora.
