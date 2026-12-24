# March — attack expedition

**Source routing:** `march/engine.js`, `march/ui.js`, `march/index.html`, `src/settlement-combat.js`, `src/settlement-siege.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [march.md](../../../../../march.md); search canonical status, decisions and backlog by the task's ID/module.

- The public `march/` path is an entry point, not the top-level domain. Keep deterministic engine behavior separate from presentation.
- Confirm current boundaries with real campaign, combat, siege and persistence; fixtures are not proof of integrated feudal/world gameplay.
- Any loot, damage, withdrawal or annexation must use the approved shared owners and recorded decisions; do not duplicate state.

**Evidence:** `node qa/march-regression.cjs` and affected integration/save/battle checks.
