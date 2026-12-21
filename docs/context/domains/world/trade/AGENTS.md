# Trade & routes

**Source routing:** `src/settlement-commerce.js`, `src/settlement-convoys.js`, `src/settlement-sea-convoys.js`, `src/settlement-sea-nav.js`, `src/settlement-market-economy.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [commerce-skeleton.md](../../../../commerce-skeleton.md) · [convoys-skeleton.md](../../../../convoys-skeleton.md) · [road-sign-convoy-tests.md](../../../../road-sign-convoy-tests.md) · [economy.md](../../../../economy.md); search canonical status, decisions and backlog by the task's ID/module.

- World owns transfers and trade routes; Settlement/Economy owns stock, production and pricing providers. Preserve identity, conservation and route constraints.
- Verify whether the current behavior is a local skeleton or integrated strategic simulation.

**Evidence:** `node qa/commerce-skeleton-regression.cjs`, `node qa/convoys-skeleton-regression.cjs`, relevant sea and market regressions.
