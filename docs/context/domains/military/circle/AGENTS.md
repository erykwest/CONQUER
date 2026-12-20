# Circle — defense, compartments and logistics

**Source routing:** `src/circle/defensive-topology.mjs`, `src/circle/defensive-control.mjs`, `src/circle/defensive-compartments.mjs`, `src/circle/defensive-logistics.mjs`, `src/settlement-circle.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [README.md](../../../README.md); search canonical status, decisions and backlog by the task's ID/module.

- Keep deterministic core independent from DOM and game globals; raster topology does not replace collision, pathfinding, structural HP or combat territory control.
- Verify the adapter and siege/compartment contracts in live code and CIRCLE decisions.

**Evidence:** `node --test qa/circle-*.test.mjs` and relevant siege integration checks.
