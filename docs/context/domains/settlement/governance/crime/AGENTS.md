# Crime & public order

**Source routing:** `crime/engine.js`, `crime/ui.js`, `crime/index.html`, `src/settlement-buildings.js`, `src/settlement-population.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [crime.md](../../../../../crime.md) · [feature-backlog.md](../../../../../feature-backlog.md); search canonical status, decisions and backlog by the task's ID/module.

- The public `crime/` path is an entry point. Check what actually integrates with Builder; an isolated laboratory or fixture does not establish integration.
- Keep deterministic justice/order simulation separate from UI; use the existing population and economy owners, not a parallel ledger.

- **Integration limit (verified 21/12/2026):** `index.html` does not load `crime/engine.js`; in the Builder `window.ConquerCrime` is absent (only `ConquerTreasury` calls `ConquerCrime?.amnesty`). Systems that would react to crime (emigration, D-MIGR-261221) cannot use it yet.

**Evidence:** `node qa/crime-regression.cjs` and `node qa/crime-buildings-regression.cjs`; record actual integration limits.
