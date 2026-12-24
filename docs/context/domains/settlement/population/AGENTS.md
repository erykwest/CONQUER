# Population & routines

**Source routing:** `src/settlement-population.js`, `src/settlement-population-residents.js`, `src/settlement-population-routines.js`, `src/settlement-social-classes.js`, `src/settlement-population-figures.js`, `src/settlement-migration.js` (families arriving, leaving, moving house), `src/settlement-lot-merge.js` (two lots becoming one), `src/settlement-visitors.js` (people from outside), `src/settlement-educated.js` (educated counters), village growth in `src/settlement-world.js` (`processVillageGrowth`, `spawnHouse`). Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [feature-backlog.md](../../../../feature-backlog.md) · [economy.md](../../../../economy.md); search canonical status, decisions and backlog by the task's ID/module.

- Distinguish durable residents, tier/profession, assigned job and visual routine; do not use visible figures as the economic ledger.
- Maintain compatibility with migration, food, housing and job-manager contracts; use Military for troop identity.

**Stable contracts (verified in code 21/12/2026, `feature/migration`):**
- Population is derived, never saved: `ConquerEconomy.population()` = founding workers + Σ completed houses × `ConquerSocialClasses.capacity(h)` (3 × level; 0 when `house.vacant`). That function is the single choke point for residents, workers (`householdHeadIds`) and resident figures.
- `tierOfHouse` reads `socialTier ?? houseLevel`: a legacy `socialTier` pins the class even if the lord changes the level. Classes are identities (D-SOC-CLASS): a level change makes the family move (`ConquerMigration.onHouseLevelChanged`, called from `changeHouseDensity` in `settlement-app.js`).
- Village growth: every `GROWTH_INTERVAL_DAYS` (2.5) `processVillageGrowth` spawns a house, road or field; L1 houses only when `ConquerMigration.l1Growth()` allows (D-MIGR-261221). A new house is born vacant with its family already on the road.
- Lot merging (D-LOT-MERGE-261224, `src/settlement-lot-merge.js`): after 3 growth pulses without room for a house, `ConquerLotMerge.grow()` joins two neighbouring lots into one house with `mergedLot` (two families, `householdResidents` summed). During its works the families still count: use `houseInhabited(s)`, not `!underConstruction(s)`, to ask whether people live in a house. `ConquerLotMerge.familiesOf(h)` is the only place that says how many families a house is for (2 there: migration moves both). `ConquerLotMerge.annex(owner, other)` is the pure geometry of ONE family taking neighbouring lots, any class, any number of times; buying and evicting belong to its caller.
- Class happiness and `e.lastFed` (share of food need met) are updated once a week, in the Saturday market of `settlement-economy.js`.
- Journeys of families and visitors are time-based (departure/arrival in game days, saved in `State.economy.migration` / `.visitors`): population and money change at the integer-day economy tick, the walk on the map is only the picture (`ConquerMigration.travel.drawJourney`).
- Festival grounds (`eventVenue`, `venue:'festivalGround'`, `settlement-events3d.js`): `event.setup` joust · tourney · circus · feast · theatre · camp, `event.phase` idle → preparing → active → clearing, started and stopped by the lord. Visitors read `phase==='active'`.

**Evidence:** Population, routines, social classes, residents, wardrobe and economic integration regressions; `node qa/migration-regression.cjs`, `node qa/visitors-regression.cjs`.
