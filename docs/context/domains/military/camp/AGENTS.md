# Camp — military staging

**Source routing:** `camp/index.html`, `src/settlement-camp.js`, `src/settlement-population.js`, `src/settlement-combat.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [README.md](../../../README.md); search canonical status, decisions and backlog by the task's ID/module.

- The public `camp/` path is an entry point. Verify live mode and persistence boundaries; consult CIRCLE/CAMP entries in the pyramid.
- Keep staging, troop identity, patrols and combat integration coherent. Use Settlement for civilian systems and World/Campaign for strategic movement.
- Use Asset Lab for model-only work, not a new game or campaign.

**Evidence:** `node qa/camp-regression.cjs` and affected combat, patrol and save tests.
