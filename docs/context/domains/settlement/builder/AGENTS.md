# Builder & construction

**Source routing:** `src/settlement-placement.js`, `src/settlement-buildings.js`, `src/settlement-construction-assembly.js`, `src/settlement-castle-placement.js`, `src/settlement-terraforming.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [feature-backlog.md](../../../../feature-backlog.md) · [CIVIL-ANNEX-DEVELOPMENT.md](../../../../CIVIL-ANNEX-DEVELOPMENT.md) · [CLAY-DEVELOPMENT.md](../../../../CLAY-DEVELOPMENT.md); search canonical status, decisions and backlog by the task's ID/module.

- Keep placement/geometry, cost and timed construction synchronized; preserve stable entity IDs, resource deductions and save contracts.
- Placement and construction own the act of building; Military owns structural battle consequences and Engine owns shared geometry/rendering.
- Stone tower storeys: count them with `towerStoreyCount` (level + 1), never with `structureLevel`. `towerWindowRows` and `towerSlitFace` (`src/settlement-architecture.js`) are the single source for drawn slits, windows and archer posts (`archerSlots`); a slit yields to a wall-walk door and to whatever covers it by real height. A framed top (`upper:'timber'`) is the last storey only and has no row there: its windows come from `towerTimberFacade`.
- Register newly authored visual models through Development/Asset Lab.

**Evidence:** Relevant builder placement/menu, construction materials/completion, terrain, gate and save regressions; Asset Lab only for actual visual changes.
