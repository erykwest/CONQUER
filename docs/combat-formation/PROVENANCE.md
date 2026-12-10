# Combat Formation — Provenance

Every block ported or adapted from third-party code. Ported = algorithm re-expressed in this codebase's JS, frame and naming; no file was copied verbatim.

| # | Source repo | URL | Commit | Origin file → function | Licence | Changes | Destination |
|---|---|---|---|---|---|---|---|
| 1 | goddrivenbullet/war-host | https://github.com/goddrivenbullet/war-host | 307b8711bf16369de6e63e5db2b409bb65f5c2da | `src/sim/rng.js` → `makeRng` | MIT | same algorithm (mulberry32); added `int` only | `src/combat-formation/formation-core.js` `makeRng` |
| 2 | goddrivenbullet/war-host | ″ | ″ | `src/sim/battle.js` → `_slotPos` | MIT | x/z→x/y, heading frame `f=(cos,sin)`; generalised to any slot offset table; centred incomplete rear rank (idea also in TWS `GetFormationAtPos`) | `formation-core.js` `buildSlots`, `slotWorld` |
| 3 | goddrivenbullet/war-host | ″ | ″ | `src/sim/battle.js` → `_compactSlots` | MIT | compaction by front-rank priority with nearest-rear replacement instead of index order | `formation-core.js` `Regiment.refillRanks` |
| 4 | goddrivenbullet/war-host | ″ | ″ | `src/sim/battle.js` → `_moveAnchors` | MIT | shared path following, accel/decel, lag slow-down, wheel/pivot turning, column squeeze via adapter clearance | `formation-core.js` `stepRegiment` (march/rotate/wheel phases), `adaptFrontage` |
| 5 | goddrivenbullet/war-host | ″ | ″ | `src/sim/battle.js` → `_steer`, `_updateUnits` (slot branch), leash | MIT | arrive radius, catch-up speed, no teleport | `formation-core.js` `stepMembers` |
| 6 | goddrivenbullet/war-host | ″ | ″ | `src/sim/battle.js` → `_separateAndMove`, `_initGrids` | MIT | counting-sort spatial hash on preallocated Int32Array; axis-slide on blocked moves through adapter | `formation-core.js` `SpatialHash`, separation pass in `stepMembers` |
| 7 | goddrivenbullet/war-host | ″ | ″ | `data/styles.json` → `formation` presets | MIT | values reduced to depth/spacing/archers/cavalry placement | `formation-core.js` `PRESETS` |
| 8 | philipbeaucamp/godot-rts-entity-controller | https://github.com/philipbeaucamp/godot-rts-entity-controller | 2c86dcbefd29ee46258638c84eac447ae6dfbf28 | `RTS_Movement.gd` → `group_move` | MIT | per-regiment offset from group centre instead of per-entity | `formation-core.js` `orderGroup` |
| 9 | philipbeaucamp/godot-rts-entity-controller | ″ | ″ | `RTS_Movable.gd` → `seek`, `dynamic_separation` | MIT | seek with arrive damping | `formation-core.js` `stepMembers` |
| 10 | Goodgulf281/Unity-Formation-Movement2.0 | https://github.com/Goodgulf281/Unity-Formation-Movement2.0 | 19a1e7d536d772ec93baf567cf05375af9b85dbc | `Formation.cs` → `CreateFormation` (Wedge, Square) , `ChangeFormation` | MIT | wedge by ranks of growing width; hollow square; re-formation keeps members and reassigns | `formation-core.js` `buildSlots` (wedge, square), `setFormation`/`reshape` |
| 11 | MichelangeloConserva/TotalWarSimulator | https://github.com/MichelangeloConserva/TotalWarSimulator | 98e37e86c6f1c121643b2a961fba04f12a836342 | `Utils.cs` → `GetFormationAtPos` | MIT | centred last rank | `formation-core.js` `buildSlots` |
| 12 | erykwest/COFFEE_BATTLES (the author's own project; no licence file in the repo) | https://github.com/erykwest/COFFEE_BATTLES | main, cloned 2026-12-09 | `COFFEE_BATTLES.html` → `AI.update` (stances hold/aggressive/elusive), `ArmyAI.issueAttackNearest` (sticky target), `AI.startPursuit/updatePursuit`, `Morale.stateFor/onRoutStarted/safeToRally`, `CFG.MORALE_*` | author's own | block unit → regiment of men: morale = mean of the men's brain minus regiment panic; no charge morale shock; ranges rescaled to CONQUER U; archer range from `ConquerCombatRules.PROFILES.archer.range`; `defensive` stance and cavalry flank-then-charge added. Not taken: multiplayer/lockstep, Supabase config, deployment, terrain, renderer | `src/combat-formation/formation-ai.js` |

Not ported: TotalWarSimulator `LSCAssignment` delegates to a bundled `LinearAssignment.Solver` of unclear licence. Slot assignment (`Regiment.assign`, `hungarian`, `Regiment.uncross`) is an independent implementation: Hungarian with Euclidean cost for small n, otherwise rank-first/file-first sorted matching plus 2-opt uncrossing.

GPL / unlicensed P1 repositories (0 A.D., permafrost-engine, Beyond All Reason, RTS_Formations, formation-movement, CoordinatedGroup-Movement) were studied for principles only; no code was taken.

Also independent (no source): frontage squeeze/widen rule, per-soldier detour along the regiment path, traffic yielding with a wait cap, charge/retreat/rally state logic, the game adapter `formation-game.js`.
