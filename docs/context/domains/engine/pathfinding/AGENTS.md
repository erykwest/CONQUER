# Pathfinding & world geometry

**Source routing:** `src/settlement-population-navigation.js`, `src/spatial-grid.js`, `src/settlement-crossings.js`, `src/settlement-slopeways.js`, `src/settlement-sea-nav.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [road-sign-convoy-tests.md](../../../../road-sign-convoy-tests.md) · [README.md](../../../README.md); search canonical status, decisions and backlog by the task's ID/module.

- Preserve shared traversal/collision contracts and world units; terrain/circle visual approximations do not replace authoritative collision/access.
- Check affected civilian, naval and military callers, seeded routes, blocked gates/bridges and performance with identical scenarios.

**Evidence:** Relevant crossing, road, routing/spawn, movement and sea navigation regressions.
- Civilian route cost (CIVIL-ROUTES, 23/12/2026): grid searches and road-route segment checks read `sharedPeasantObstacleSnapshot()` (rebuilt on any `invalidateNavigation`, a structure more or less, a new list, or every 2 s); `peasantSegmentClear` keeps its answers on that snapshot (clear-for-everyone shared, blocked re-checked with the walker's house exempted). A hard invalidation retires the cached routes as stand-ins and re-routes within `ROUTE_BUDGET_MS` per window: new cached route functions must use `peasantRouteDeferred`/`peasantRouteSpent` (`qa/civil-routes-regression.cjs`).
