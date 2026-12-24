# Combat Formation — Status (2026-12-01, branch `feature/combat-formation`)

Legend: **✅ implemented and tested** · **🟡 partial** · **❌ not implemented**.
"Tested" means covered by the Node regressions listed. Nothing here has been verified in a played game or a browser.

## Milestones

| Milestone | Status | Commit |
|---|---|---|
| M0 Audit | ✅ `AUDIT.md`, `PROVENANCE.md`, `THIRD_PARTY_NOTICES.md` | `aa3589da` |
| M1 Formation core + movement | ✅ T01–T05, T12, T17 | `51c415dd` |
| M2 Dynamic navigation | ✅ T06–T10, T18, T19 (plus T10b head-on) | `fc0e58d9` |
| M3 Combat formation + commands | 🟡 simulation ✅ (T11, T13–T16, commands); input/UI only partly wired | `b232b856` |
| T20 benchmark | ✅ measured (below) | this commit |

## Features

| Feature | Status | Notes / test |
|---|---|---|
| Regiment controller, virtual anchor, state machine | ✅ | all suites |
| Slot generation: line, block, column, wedge, square, loose; frontage/depth, spacing | ✅ | movement: slot generators |
| Slot assignment without crossings | ✅ | Hungarian (Euclidean, n ≤ 48), else rank-first / file-first sort (cheaper of the two) + 2-opt (n ≤ 256); T12 asserts 0 crossings for 40 and 120 men |
| Shared route, synchronised speed, accel/decel | ✅ | T01, T08 (1–2 route requests per order) |
| Rotation on the centre | ✅ | T02: centre fixed, outer man ≤ walking pace |
| Wheeling on a side pivot | ✅ | T04: outer flank ≈ quarter circle, pivot man < 0.25 U |
| About-face | ✅ | T03: nobody relocates, rear rank leads |
| Curves | ✅ | T05: heading slews, anchor slows so the outer flank stays at pace |
| Final orientation | ✅ | rotate + sidestep onto the point |
| Seek / arrive / separation / recovery without teleport | ✅ | every test asserts per-tick displacement ≤ running pace |
| Whole-footprint passability | ✅ | corridor sampled across the frontage ahead and over the wide formation's depth; T06/T07: nobody inside walls or water |
| Narrow passages, block → column → block | ✅ | T06, T07, T09 (recomposition 6.2 s after the last man clears) |
| Gates, bridges, breaches | 🟡 | generic narrow-corridor logic only; no special handling of `ConquerSiege` gates/breaches or `ConquerCrossings` bridges in the adapter |
| Traffic between regiments, deadlock prevention | 🟡 | yield to the lower id with a 6 s wait cap (T10, T19). Head-on (T10b) resolves by separation: 21 transient overlapping pairs, 1 wait-cap break. No lateral give-way manoeuvre |
| Stragglers, slots temporarily unreachable | ✅ | per-man detour along the regiment path after a blocked step; lag slows the anchor |
| Unreachable destination | ✅ | T18: partial route, stops outside, ≤ 2 route requests; `null` route refused without movement |
| Front line holding, refill from the rear of the same file | ✅ | T11 |
| Individual engagement vs. ordered movement | ✅ | T14: front men engage within the leash, rear ranks hold (< 0.6 U from slot) |
| Charge, stop, disengage, ordered retreat | ✅ | T14, T15, stop test |
| Cavalry breakthrough, men knocked down and trampled, pike brace, cavalry vs cavalry pass, cavalry cycle (break off, loop, charge again), sword in a standing melee | ✅ | `combat-formation-breakthrough-regression.cjs` (12, D-CAV-BREAK-261221); the sword in the Lab (`knightSword2d`) |
| Rout and rally/rejoin | ✅ | T16. Since 16/12/2026 (D-REG-MORALE-261216) from the regiment's own morale: the regiment routs as one at ≤ 0.12 and rallies at 0.4. Nothing is written into rules-owned state |
| Infantry + cavalry coordinated | ✅ | T13: relative layout kept, arrival within 2.5 s |
| Commands: move, attack, facing, drag front, line deploy, multi-regiment, preview | 🟡 | ✅ simulation API (tests). Input: only right-click on a regiment-only selection is wired (`issueGroupMove`). No UI to form regiments (console: `ConquerFormationGame.formRegiment(ids)`), no drag/line gestures, preview not drawn (data only; the renderer hook was not added) |
| Game integration | 🟡 | `qa/combat-formation-game-regression.cjs` (Node VM, real combat modules) covers: real `combat.units`; the game's router around real houses (nobody inside, arrives formed); rules deal the damage; no auto-seek hijack; legacy path unchanged; restore drops stale regiments. **Limit:** `ConquerCombat.groundLegs` only knows the knight/squad footprints (±0.55 U), so the wide-clearance route is not honoured in game. Regiments squeeze around obstacles: mean slot error peaked at 5.4 U while passing 4 houses. Fog refresh is only triggered when a soldier actually moved; the obstacle snapshot is cached on the navigation invalidation counter |
| Persistence of regiments in saves | ❌ | regiments are session-only; after a restore, members are normal units again |
| Archers firing from formation | 🟡 | archer regiments move as formations; shooting stays with the rules (`mobileArchers` reads `kind:'archer'`); no "archers behind/in front" layout across regiments |
| Determinism | ✅ / 🟡 | movement deterministic for the same state, orders and seed (test). Whole battles are not: `ConquerCombatRules` rolls with `Math.random`. Float results may differ across JS engines/CPUs (`Math.sin/cos/hypot` are not bit-exact across browsers) |

## T20 — simulation benchmark (`node --expose-gc qa/combat-formation-benchmark.cjs`)

Hardware: 13th Gen Intel Core i7-1355U (laptop, 12 logical cores), 31.7 GB, Windows 11 (NT 10.0.26200), Node v26.13.1. Other processes were running during the measurements.
Config: dt 0.05 s, 40 warm-up ticks + 300 measured, regiments of 100 (block, frontage 20). The two sides march through each other across a band of 120 box obstacles, with wheels, final turns, squeezes and detours.
**Simulation only.** No rendering, no FPS. The router is a stand-in that sends lines through the gaps, so pathfinding cost is not included; route requests are counted.

Final code: two consecutive runs. Timing is noisy on this machine; the behaviour metrics are identical between runs.

| Soldiers | Regiments | Run A median / P95 / max (ms) | Run B median / P95 / max (ms) | Heap MB | Route req. | Sep. pairs/tick | Blocked moves/tick | Clearance samples/tick | Slot err mean / max (U) | Stuck | Overlaps | Deadlocks |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 100 | 1 | 0.17 / 1.95 / 11.5 | 0.18 / 1.94 / 25.0 | 5.7 | 1 | 6 | 0 | 15 | 0.62 / 3.35 | 0 | 0 | 0 |
| 500 | 5 | 0.94 / 3.81 / 17.6 | 1.20 / 4.99 / 12.4 | 6.8 | 5 | 105 | 0.4 | 203 | 0.42 / 3.12 | 0 | 6 | 0 |
| 1 000 | 10 | 2.33 / 9.06 / 34.9 | 2.15 / 6.17 / 18.1 | 7.2 | 10 | 270 | 0.5 | 471 | 0.49 / 3.48 | 0 | 6 | 0 |
| 5 000 | 50 | 17.2 / 47.3 / 99.9 | 13.8 / 45.8 / 105 | 10.3 | 50 | 834 | 0.7 | 2 234 | 0.26 / 7.13 | 0 | n/m | 0 |
| 10 000 | 100 | 29.5 / 99.8 / 288 | 29.6 / 61.1 / 187 | 9.5 | 100 | 821 | 0.9 | 4 440 | 0.17 / 7.92 | 0 | n/m | 0 |

n/m = not measured (the overlap metric is O(n²)).

Earlier builds, same scenario, for scale:
- Before the trig cache, 10 000 soldiers ran at median 33 / P95 114 / max 480 ms.
- After the trig cache, a quieter pair of runs gave 10 000 at P95 28–44 ms and 5 000 at P95 11–40 ms.

Where it breaks, with this machine and noise:
- **60 Hz budget (16.7 ms at P95):** holds up to 1 000 soldiers.
- **20 Hz budget (50 ms at P95):** holds up to 5 000. Above that, 10 000 exceeds it in some runs.
- Max-tick spikes of 100–290 ms appear from 5 000 soldiers up. Their sources include order-time reassignment of squeezed regiments (sort + 2-opt, O(n²) up to 256) and GC.
- For scale, the existing 70-soldier mass battle has logic P95 ≈ 1 ms.

What is not included:
- These figures exclude `ConquerCombatRules.update`. Its melee pairing is O(friendly × enemy) and will dominate well before 10 000 men in a real battle. Not measured here.

**Allocations.** Measured with a `PerformanceObserver` on 1 000 soldiers over 1 000 steady-march ticks:
- 121 GCs before replacing `Math.hypot`, which V8 does not lower and which boxed every result.
- 2 GCs after.

The loop is not strictly allocation-free:
- Calls into the `world` adapter with double arguments (`blocked`) box their numbers. This is the 4–13 KB/tick heap growth in the benchmark, which uses `blocked` for obstacles.
- Order handling allocates by design: the Hungarian cost matrix, route arrays, sort comparators and preview.
- Rout and rally allocate small objects.

## Battle AI (2026-12-10, branch `feature/battle-ai`)

`src/combat-formation/formation-ai.js`, ported from COFFEE_BATTLES (PROVENANCE #12). It sits above the engine and only issues its orders.

| Feature | Status | Notes / test (`qa/combat-formation-ai-regression.cjs`, game: `qa/combat-formation-game-regression.cjs`) |
|---|---|---|
| Stances hold / defensive / aggressive / elusive | ✅ | hold never advances; defensive counter-charges within 4 U; aggressive walks up and charges inside 6 U (cavalry 12 U) |
| Charge mode auto / always / never | ✅ | `setChargeMode`. Since 18/12/2026 a charge has the Coffee Battles impact and morale shock (see "Coffee Battles charge" below); the 09/12 "no morale shock" is superseded |
| Lock target (sticky), attack by clicking an enemy regiment | ✅ | `attack`, `handleGroupAttack`; the lock is dropped when the target is gone |
| Archers: stop in range and face, fall back from melee, fire at will | ✅ | range from `PROFILES.archer.range` (15 U); the rules do the shooting |
| Cavalry goes round an enemy already in melee (flank/rear) | ✅ | |
| Pursuit with a cap (25 U or 20 s); no rally while pursued | ✅ | `world.canRally` veto in the core |
| Regiment morale: steady / shaken / wavering / rout | ✅ | the engine's one morale per regiment (16/12, see below). Wavering does not attack voluntarily; at ≤ 0.12 the regiment routs |
| Allied rout contagion | ✅ | an allied rout within 14 U takes up to 0.15 of morale, less with distance; at most once every 4 s per regiment (16/12: without the cap a chain of routs broke a whole army in a second) |
| Army AI per side (attack / defend) | ✅ | 2 s refresh; a stance set by the player is kept (`pinned`) until the doctrine changes |
| DEV scenario CAMPAL·IA (AI vs AI) | ✅ | «Layout di prova»; checked in the browser: charges, melee, archers shooting |
| Regiment command bar | ✅ | `formation-panel.js`: small icon bar bottom left, 4 stances + 6 formations, tooltips only; no info card (decision 15/12). Checked in the browser |
| Fog of war for regiments | ✅ | decision 15/12: a regiment sees enemy regiments within 25 U (`SIGHT_U`), less than its general (45 U). Out of sight, an aggressive regiment marches on the side's objective (where the general believes the enemy is; without a general, the enemy camp at the start of an attack). Targets given by the player or the general are followed beyond sight. Pursuit stops when the fugitive is lost from sight |
| Withdraw from melee = flight | ✅ | decision 15/12: in the general withdraw, a regiment in melee does not retire in order: it routs and flees |
| Pursuers' advantage | ✅ | rules (`pursuitStrike`): a fleeing man (`routing`, or `fleeing` = his regiment routed) does not defend or strike back; a pursuer within 1.2 U lands a blow on d12+combat ≥ 4+armour (natural 6 always) for double damage, on its own clock, without stopping. Applies to every fugitive, wolves and outlaws included. CAMPAL·IA, 400 s: withdraw at 50 s, 6 fugitives killed, no return blows. Only aggressive regiments (or those with a target lock) chase fugitives; hold / defensive / elusive let them go (decision 15/12) |
| AI cost | ✅ | ≈0.1 ms per tick for 28 regiments (Node) |

## Army commander (2026-12-14, branch `feature/battle-ai`)

`src/combat-formation/formation-commander.js` (`ConquerBattleCommander`): one AI general per side the player hands over (`ai.setDoctrine(side,'commander')`, panel button «IA comandante»; the player's own army has none unless asked). It thinks every second and orders regiments only through `ai.command` (stance + a post to hold), so the player's stance, move or target always wins.

- **Fog of war:** it knows an enemy regiment only while one of its own is within 45 U, then remembers the last position for 30 s.
- **Groups:** reserve = the rearmost close-combat regiments (doctrine share, archers excluded), trailing 16 U behind the line; the rest split into left wing, centre, right wing by lateral position.
- **Plan** (first true method wins): general withdraw at 50% strength lost (field battle only) → commit the reserve when the line is in contact and its soldier-weighted morale drops → envelop with the wings at 1.5× known strength → doctrine (`center_wings`, `oblique`, `cavalry_flanks`, `defense_depth`, `hold_line`).
- **Siege defender:** no general withdraw. Sectors `{id,x,y,r,fallback,keep}`: a sector below 50% of its men, or outnumbered 2:1 by known enemies, falls back to its `fallback` sector; the keep (`keep:true`) never falls back. No siege map drives this yet: tested in Node only.
- **CAMPAL·IA** now runs two generals: hostile `center_wings`, realm `defense_depth`.
- **Tests:** `qa/combat-formation-commander-regression.cjs` (7) and one in-game test; commander think < 1 ms for 28 regiments.
- **Limits:** the unit AI under the general still picks the nearest enemy without fog of war; withdrawing regiments already in melee stay engaged.

## Coffee Battles charge (2026-12-18, branch `feature/battle-push`)

Decision D-CHARGE-261218 («sì, porta la carica di coffee battles con lo shock»), superseding the 09/12 "no morale shock". Tests: `qa/combat-formation-charge-regression.cjs` (8).

| Feature | Status | Notes |
|---|---|---|
| Charge speed | ✅ | `CLASSES.*.charge` / `chargeAccel` (provisional): infantry 2 U/s, cavalry 4.4 U/s, harder acceleration. The charge does not slow down for its end and stops dead on contact (men's velocities zeroed, anchor set back to the men); while it runs the men keep their slots and close on single foes only after contact. Step limit = `r.topSpeed()` |
| Impact | ✅ | `ConquerFormation.CHARGE`: on first contact, each enemy regiment touched loses 0.25 × side (front 1, flank 2, rear 3, as Coffee Battles `incomingSlot`) × 2 for cavalry; once per target per charge order; event `impact` {id, target, side, loss, cls}. A regiment at ≤ 0.12 routs at once (`world.canRout` may veto) |
| The second after | ✅ | for 1 s the regiment hit is suppressed and the charger has 2 × frontage extra one-sided contests per exchange: the rules read `ConquerFormationGame.suppressedOf(u)` / `chargingAgainst(a, b)` |
| Head-on counter-charge | ✅ provisional | a regiment charging its attacker and hit in front takes no impact (not in Coffee Battles) |
| Not ported | — | movement energy, impact on units outside regiments, the general flank −1 |

## Regiment morale and push of the line (2026-12-16, branch `feature/battle-push`)

Decision D-REG-MORALE-261216 («deve essere per reggimento»; phase 1 of charges / push / withdrawal). Tests: `qa/combat-formation-push-regression.cjs` (8), plus the updated T16, AI, commander and game suites.

| Feature | Status | Notes |
|---|---|---|
| One morale per regiment | ✅ | `r.morale` 0..1 in the engine (`ConquerFormation.MORALE`, provisional). Drained by the regiment's wounds (hp lost / hp pool × 0.9) and dead (share × 0.6), by losing the push (0.02/s at full pressure) and by flank/rear contact (0.03/s); recovers 0.02/s out of contact up to 1 − 0.6 × share lost. The men keep no morale: the rules read it through `ConquerFormationGame.moraleOf` (−1 combat at ≤ 0.5, none at 0) and never set `routing` on them. Units outside regiments keep their `brain` |
| Push of the line | ✅ | Pairs of regiments in contact (each engaged man's nearest enemy regiment man within 1 U, spatial hash). Pressure = ½ strength balance (men in contact × quality × mass × morale × ranks behind × flank) + ½ recent-loss balance, smoothed over 2 s. Past a dead band of 0.08 the winner advances and the loser gives ground facing the enemy, up to 0.2 U/s; engaged men move with their line. No push if the loser's corners behind it are blocked, or under any movement order |
| Keep garrison never routs | ✅ | `world.canRout` → `ConquerBattleCommander.canRout`: a siege defender's keep regiment cannot rout on morale (decision 14/12) |
| Saves | ✅ | `fleeing` is no longer saved (regiments are not saved; a stored flag kept the man fleeing after a load) |
| CAMPAL·IA, 300 s at 3× | ✅ measured | see `docs/context/STATUS.md` (16/12): before, the only routs were the general withdraw at ~46 s; now routs come from morale |
| Charges breaking through, AI giving ground when outnumbered | ❌ | phases 3 and 2, not in this branch |

## Remaining issues

1. **No UI for regiments.** Forming regiments, front drag, line deploy and preview drawing need input/renderer work, which was kept out of scope by §3.
2. **Head-on traffic.** Regiments meeting head-on interpenetrate briefly. A lateral give-way is needed.
3. **Specific structures.** No dedicated logic for gates (`ConquerSiege` open/closed), drawbridges or breaches beyond the generic corridor. The adapter's `blocked` is the peasant obstacle test plus cliffs. It was not checked against siege gate state in game.
4. **Rules pairing at scale** (see above). The rules engine also does not know about ranks: second-rank spears do not fight.
5. **Regiments are not saved.**
6. ~~**Rally writes rules-owned state.**~~ Closed 16/12/2026: morale is one value per regiment, held by the engine; the rally resets it.
7. **The game router ignores regiment width.** A wide-clearance route needs `infantryRoute` to accept a clearance radius; that change is outside this task's perimeter.
8. Not verified in a running browser game: only the Node VM harness with the real combat modules.
