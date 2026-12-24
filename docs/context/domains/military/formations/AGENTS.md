# Regiments & formations

**Source routing:** `src/combat-formation/formation-core.js`, `src/combat-formation/formation-ai.js`, `src/combat-formation/formation-group.js`, `src/combat-formation/formation-strategist.js`, `src/combat-formation/formation-commander.js`, `src/combat-formation/formation-game.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [API.md](../../../../combat-formation/API.md) · [PROVENANCE.md](../../../../combat-formation/PROVENANCE.md); search canonical status, decisions and backlog by the task's ID/module.

- Preserve individual soldiers and simulation-only core with injected world adapter. Verify current combat contracts before modifying ownership of damage, morale, LOS and targeting.
- Do not conflate an animation formation with authoritative position or identity; measure hot loops and avoid uncontrolled allocations.
- The campaign fights whole battles with these scripts, without a page: after changing them run `node qa/campaign-campal-regression.cjs`.
- Slow ground: only `world.speedAt` (null when the map has none; the game feeds it from `ConquerCombat.wading`, the headless campaign leaves it out). The core turns it into `r.wade` per man and `r.ground` for the march: multiply any new speed cap by the man's `wade`.

- After changing a level of the battle AI measure it: `node qa/battle-ai-arena.cjs` (AI against AI, a few minutes; not in CI). A handful of battles proves nothing: outcomes swing, use both sides of the field and seeds not used for tuning.

**Evidence:** `qa/combat-formation-*-regression.cjs`, matching combat tests and controlled benchmarks for performance.
