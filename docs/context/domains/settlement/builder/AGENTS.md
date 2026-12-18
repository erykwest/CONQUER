# Builder & construction

**Source routing:** `src/settlement-placement.js`, `src/settlement-buildings.js`, `src/settlement-construction-assembly.js`, `src/settlement-castle-placement.js`, `src/settlement-terraforming.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [feature-backlog.md](../../../../feature-backlog.md) · [CIVIL-ANNEX-DEVELOPMENT.md](../../../../CIVIL-ANNEX-DEVELOPMENT.md) · [CLAY-DEVELOPMENT.md](../../../../CLAY-DEVELOPMENT.md); search canonical status, decisions and backlog by the task's ID/module.

- Keep placement/geometry, cost and timed construction synchronized; preserve stable entity IDs, resource deductions and save contracts.
- Placement and construction own the act of building; Military owns structural battle consequences and Engine owns shared geometry/rendering.
- Register newly authored visual models through Development/Asset Lab.

**Evidence:** Relevant builder placement/menu, construction materials/completion, terrain, gate and save regressions; Asset Lab only for actual visual changes.
