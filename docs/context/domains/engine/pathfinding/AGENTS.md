# Pathfinding & world geometry

**Source routing:** `src/settlement-population-navigation.js`, `src/spatial-grid.js`, `src/settlement-crossings.js`, `src/settlement-slopeways.js`, `src/settlement-sea-nav.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [road-sign-convoy-tests.md](../../../../road-sign-convoy-tests.md) · [README.md](../../../README.md); search canonical status, decisions and backlog by the task's ID/module.

- Preserve shared traversal/collision contracts and world units; terrain/circle visual approximations do not replace authoritative collision/access.
- Check affected civilian, naval and military callers, seeded routes, blocked gates/bridges and performance with identical scenarios.

**Evidence:** Relevant crossing, road, routing/spawn, movement and sea navigation regressions.
