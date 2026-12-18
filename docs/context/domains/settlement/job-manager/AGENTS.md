# Job Manager — allocation

**Source routing:** `src/settlement-economy.js`, `src/settlement-population-routines.js`, `src/settlement-population.js`, `src/settlement-app-simulation.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [economy.md](../../../../economy.md) · [feature-backlog.md](../../../../feature-backlog.md); search canonical status, decisions and backlog by the task's ID/module.

- Search existing job allocation and D-049 before implementing assignment; do not introduce a second allocator.
- Distinguish profession from active assignment, production accounting from visual work, and civilian from military command.

**Evidence:** `node qa/labor-jobs-regression.cjs`, construction-worker and economy integration regressions.
