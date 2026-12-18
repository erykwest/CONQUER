# Economy & internal logistics

**Source routing:** `src/settlement-economy.js`, `src/settlement-urban-economy.js`, `src/settlement-industries.js`, `src/settlement-treasury.js`, `src/settlement-haulage.js`, `src/settlement-market-economy.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [economy.md](../../../../economy.md) · [feature-backlog.md](../../../../feature-backlog.md); search canonical status, decisions and backlog by the task's ID/module.

- Use the existing ledger and inventory/price providers; do not infer economic production from animations.
- Keep time, inputs/outputs, storage, transport and wage/consumption behavior coherent. Consult World/Trade for external transfers.

**Evidence:** Matching economy, industry, rations, treasury, haulage and integration regressions.
