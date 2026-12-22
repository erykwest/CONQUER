# Economy & internal logistics

**Source routing:** `src/settlement-economy.js`, `src/settlement-urban-economy.js`, `src/settlement-industries.js`, `src/settlement-treasury.js`, `src/settlement-haulage.js`, `src/settlement-market-economy.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [economy.md](../../../../economy.md) · [feature-backlog.md](../../../../feature-backlog.md); search canonical status, decisions and backlog by the task's ID/module.

- Use the existing ledger and inventory/price providers; do not infer economic production from animations.
- Keep time, inputs/outputs, storage, transport and wage/consumption behavior coherent. Consult World/Trade for external transfers.

**Stable contracts (verified in code 21/12/2026):**
- `ConquerEconomy.tick(from,to)` runs each whole day in this order: `daily` → `ConquerEducated.daily` → Saturday `market` → `ConquerCommerce.daily` (Saturday `sellGoods`) → `ConquerTreasury.daily` → `ConquerChurch.daily` (Sunday offerings) → `ConquerMigration.daily` → `ConquerVisitors.daily`; then month and year hooks. A catch-up tick can run many days at once with `State.clock.day` already ahead: pass the tick's `day`, do not read the clock.
- Local haulage (`settlement-haulage.js`) is visual only: the ledger is booked by production (D-HAULAGE-261106); carters pick the mean from the cargo scale and move a wagonful at a time.
- Outside money enters only through named doors: toll, inn nights (to the L3 purse), visitors' market purchases, festival spending (to the L2 purse), pilgrims' offerings (`ConquerChurch.pilgrims`).
- The Codex catalogue digests some gameplay sources (`tools/codex-runtime.cjs`, including `settlement-economy.js`): after editing them run `node tools/export-codex.cjs`, or `Runtime integrity` fails on `--check`.

**Evidence:** Matching economy, industry, rations, treasury, haulage and integration regressions.
