# Territory & regions

**Source routing:** `src/regional-biome-rules.js`, `src/regional-demo.js`, `src/settlement-regional-landscape.js`, `src/settlement-world.js`, `src/settlement-landscape.js`, `src/settlement-hydrology.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [REGIONAL-BIOME-SECTORS-PREVIEW.md](../../../../REGIONAL-BIOME-SECTORS-PREVIEW.md); search canonical status, decisions and backlog by the task's ID/module.

- Keep seeded terrain, world units, biome and hydrology definitions consistent.
- Use the current map/region representation and avoid treating visual mesh detail as authoritative traversal geometry.
- Local buildability belongs to Settlement/Builder; route algorithms belong to Engine/Pathfinding.

**Evidence:** Matching biome, boundary, hydrology and regional `qa/*-regression.cjs`; browser geography checks if visualization changes.
