# Trade & routes

**Source routing:** `src/settlement-commerce.js`, `src/settlement-convoys.js`, `src/settlement-sea-convoys.js`, `src/settlement-sea-nav.js`, `src/settlement-market-economy.js`, `src/settlement-vehicles.js` (road routing and vehicle pictures), `src/settlement-wagons.js`, `src/settlement-road-sign-tests.js` (draws live land convoys), `src/settlement-visitors.js` (merchants and travellers from outside). Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [commerce-skeleton.md](../../../../commerce-skeleton.md) · [convoys-skeleton.md](../../../../convoys-skeleton.md) · [road-sign-convoy-tests.md](../../../../road-sign-convoy-tests.md) · [economy.md](../../../../economy.md); search canonical status, decisions and backlog by the task's ID/module.

- World owns transfers and trade routes; Settlement/Economy owns stock, production and pricing providers. Preserve identity, conservation and route constraints.
- Verify whether the current behavior is a local skeleton or integrated strategic simulation.

**Stable contracts (verified in code 21/12/2026, `feature/transport-weight-volume` + `feature/migration`):**
- Loads have weight AND bulk (`ConquerCommerce.CARGO_LOAD`); every mean has `capacity` (weight) and `volume` (bulk); the stricter decides how many vehicles. `chooseVehicle(load,'land'|'sea')` follows the scale porter → mule → cart → ox wagon, small → large ship (D-CARGO-261221). A lord convoy travels on one mean, each good in its own vehicles.
- Land lord convoys are drawn by `settlement-road-sign-tests.js` (`drawLiveConvoys`), sea ones by `settlement-sea-convoys.js`; means without a picture use `ConquerVehicles.DRAWN_AS`.
- External journeys (`planJourney`, `source:'external'`, tier 2 or 3) are the visitors' merchants and travellers: `confirmArrival` charges `ConquerTreasury.toll` (0 until the lord sets a toll rate), `checkIn` uses the inn beds (`services[tavern].guestCapacity`: 4 + 6 per guest-lodging annex until `configureInnCapacity` sets them, D-VISIT-261221). Departed visitor journeys are deleted.
- Saturday `sellGoods`: residents buy with their class purses (no coin created); visiting merchants (`ConquerVisitors.shoppers`) buy last with outside coins (`c.week.visitorSales`).
- Strategic speeds (D-WORLD-SPEED-261115, ox wagon 0.8× per D-CARGO) are data only: convoy ETAs still use `UNITS_PER_DAY` 22 / sea 40.

**Evidence:** `node qa/commerce-skeleton-regression.cjs`, `node qa/convoys-skeleton-regression.cjs`, `node qa/cargo-scale-regression.cjs`, `node qa/visitors-regression.cjs`, relevant sea and market regressions.
