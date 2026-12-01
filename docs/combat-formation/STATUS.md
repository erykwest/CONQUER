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
| Rout (from rules' morale) and rally/rejoin | ✅ | T16. Rally restores morale through the adapter (40% of `MAX_B`) — a design choice to review |
| Infantry + cavalry coordinated | ✅ | T13: relative layout kept, arrival within 2.5 s |
| Commands: move, attack, facing, drag front, line deploy, multi-regiment, preview | 🟡 | ✅ simulation API (tests). Input: only right-click on a regiment-only selection is wired (`issueGroupMove`). No UI to form regiments (console: `ConquerFormationGame.formRegiment(ids)`), no drag/line gestures, preview not drawn (data only; the renderer hook was not added) |
| Game integration | ✅ | `qa/combat-formation-game-regression.cjs`: real `combat.units`, the game's router, rules deal the damage, no auto-seek hijack, legacy path unchanged |
| Persistence of regiments in saves | ❌ | regiments are session-only; after a restore, members are normal units again |
| Archers firing from formation | 🟡 | archer regiments move as formations; shooting stays with the rules (`mobileArchers` reads `kind:'archer'`); no "archers behind/in front" layout across regiments |
| Determinism | ✅ / 🟡 | movement deterministic for the same state, orders and seed (test). Whole battles are not: `ConquerCombatRules` rolls with `Math.random`. Float results may differ across JS engines/CPUs (`Math.sin/cos/hypot` are not bit-exact across browsers) |

## T20 — simulation benchmark (`node --expose-gc qa/combat-formation-benchmark.cjs`)

Hardware: 13th Gen Intel Core i7-1355U (laptop, 12 logical cores), 31.7 GB, Windows 11 (NT 10.0.26200), Node v26.13.1.
Config: dt 0.05 s, 40 warm-up ticks + 300 measured, regiments of 100 (block, frontage 20), two sides marching through each other across a band of 120 box obstacles (wheels, final turns, squeezes, detours).
**Simulation only.** No rendering, no FPS. The router is a stand-in, so pathfinding cost is not included; route requests are counted.

Two consecutive runs. Timing is noisy on this laptop; the behaviour metrics are identical between runs.

| Soldiers | Regiments | Run A median / P95 / max (ms) | Run B median / P95 / max (ms) | Heap MB | Route req. | Sep. pairs/tick | Blocked moves/tick | Clearance samples/tick | Slot err mean / max (U) | Stuck | Overlaps | Deadlocks |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 100 | 1 | 0.24 / 1.24 / 14.4 | 0.21 / 1.73 / 18.4 | 5.8 | 1 | 6 | 0 | 15 | 0.62 / 3.35 | 0 | 0 | 0 |
| 500 | 5 | 0.74 / 2.01 / 8.7 | 1.21 / 6.82 / 55.4 | 7.3 | 5 | 105 | 0.4 | 203 | 0.42 / 3.12 | 0 | 6 | 0 |
| 1 000 | 10 | 1.28 / 3.41 / 8.0 | 2.57 / 12.6 / 56.0 | 7.6 | 10 | 269 | 0.5 | 471 | 0.49 / 3.48 | 0 | 6 | 0 |
| 5 000 | 50 | 5.50 / 11.3 / 21.4 | 13.9 / 40.4 / 79.0 | 9.8 | 50 | 1 306 | 0.6 | 2 228 | 0.37 / 7.13 | 0 | n/m | 0 |
| 10 000 | 100 | 19.7 / 44.1 / 126 | 21.1 / 27.7 / 43.6 | 14.4 | 100 | 1 177 | 0.9 | 4 433 | 0.22 / 8.25 | 0 | n/m | 0 |

n/m = not measured (the overlap metric is O(n²)).

Where it breaks:
- A 60 Hz budget (16.7 ms) holds at P95 up to 1 000 soldiers in both runs, and up to 5 000 in run A only.
- A 20 Hz budget (50 ms) holds at P95 up to 10 000 in both runs. Run A at 10 000 had spikes to 126 ms.
- The heap grows 4–23 KB per tick. It is not allocation-free: small objects remain in order and charge paths and in the `for…of` iterators. To profile further.
- For scale, the existing 70-soldier mass battle has logic P95 ≈ 1 ms.
- These figures exclude `ConquerCombatRules.update`. Its melee pairing is O(friendly × enemy) and will dominate well before 10 000 men in a real battle. Not measured here.

Before the trig cache (the first measurement on this commit's code), 10 000 soldiers took median 33 ms, P95 114 ms, max 480 ms.

## Remaining issues

1. **No UI for regiments.** Forming regiments, front drag, line deploy and preview drawing need input/renderer work, which was kept out of scope by §3.
2. **Head-on traffic.** Regiments meeting head-on interpenetrate briefly. A lateral give-way is needed.
3. **Specific structures.** No dedicated logic for gates (`ConquerSiege` open/closed), drawbridges or breaches beyond the generic corridor. The adapter's `blocked` is the peasant obstacle test plus cliffs. It was not checked against siege gate state in game.
4. **Rules pairing at scale** (see above). The rules engine also does not know about ranks: second-rank spears do not fight.
5. **Regiments are not saved.**
6. **Rally restores morale** to 40% `MAX_B` through the adapter. Product decision pending.
7. Not verified in a running browser game: only the Node VM harness with the real combat modules.
