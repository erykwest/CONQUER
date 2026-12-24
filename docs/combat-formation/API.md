# Combat Formation — internal API

Two classic scripts, no build, loaded before `settlement-combat.js` in `index.html` and `camp/index.html`:

| File | Global | Role |
|---|---|---|
| `src/combat-formation/formation-core.js` | `ConquerFormation` (also `module.exports`) | Pure simulation. No DOM, renderer or game globals; runs in Node. |
| `src/combat-formation/formation-game.js` | `ConquerFormationGame` | Adapter: one engine per combat session, a `world` built from the game's own services, input/tick hooks. |

## Frame and units

World units U, x east, y south. Heading `h` in radians: forward `(cos h, sin h)`, right `(-sin h, cos h)`. A regiment's **anchor** is the centre of its front rank. Slot local coordinates: `lat` (right +), `back` (≥ 0 behind the front).

## `ConquerFormation`

```js
const engine = ConquerFormation.createEngine({ world, seed, maxBrain });
```

`world` (all optional):

| Member | Contract |
|---|---|
| `blocked(x, y, r)` | `true` if a man of radius `r` cannot stand at (x, y). Used for soldier collision (axis slide) and corridor sampling. |
| `route(from, to, clearance, regiment)` | Array of `{x,y}` from `from` to `to` (or to the nearest reachable point: partial route), or `null`. Called **once per regiment order** (twice at most: wide clearance, then narrow). The game adapter maps any clearance > 0.45 to the squad footprint (±0.55 U): it cannot honour wider clearances. |
| `clearHalfWidth(x, y, h, maxHalf)` | Free half-width across heading `h`; default samples `blocked`. Return `-1` when the centre is blocked. |
| `speedAt(x, y)` | Terrain speed multiplier (a moat): caps each man where he stands, and the regiment marches at the slowest one's pace while a tenth of its men are in it. `null` (or absent) where no ground is slow: nothing is asked per man. |
| `nearestFoe(x, y, R, side, member)` | Nearest hostile not in a regiment (game: `combat.enemy`). |
| `nearestThreat(x, y, side)` | Used for flight direction and rally distance. |
| `canRally(regiment)` / `canRout(regiment)` | Optional vetoes: the battle AI blocks a rally while the regiment is pursued; the commander blocks a morale rout of a siege keep garrison. (`restoreMorale` is gone since 16/12/2026: morale is the regiment's own.) |
| `rallyDistance`, `rallyDelay` | Rally rule (default 18 U, 8 s). |
| `squeeze: false` | Disables frontage squeeze. |

### Regiments

```js
engine.addRegiment({ id, members, unitClass: 'infantry'|'archer'|'cavalry', formation, frontage,
  heading, side, anchor, spacing: {x, y}, walk, run, accel, radius, engageRange, leash, reach });
engine.removeRegiment(id); engine.get(id); engine.owns(unit);
```

`members` are the Combat Engine's own unit objects. The engine writes `x`, `y`, `facing`, `regimentId` and, for a man a horse knocks down, `knockT`/`knockDur`. It reads `defeated`, `stats.hp`, `stats.brain`, `routing`, `engaged` and `formationHold`.

Formations: `line`, `block`, `column`, `wedge`, `square`, `loose`. Their traits (decision D-FORM-TRAITS-261222) are in `ConquerFormation.FORM`, read with `regiment.trait(name)` (1 without one). `FORM.FIRE_RANKS`: `ConquerFormationGame.tick` marks the archers behind the first two ranks with `unit.rearRank`, and `mobileArchers` skips them. The battle AI picks formations for the armies it commands (`ConquerBattleAI.CFG.WEDGE_*`, `COLUMN_*`); `ai.pinForm(ids)` stops it (set by the player's `ConquerFormationGame.setFormation`), `ai.autoForm(ids)` opts a regiment in. `ConquerFormation.PRESETS` holds war-host style presets.

### Orders (simulation API)

| Call | Behaviour |
|---|---|
| `orderMove(id, {x,y}, {heading, frontage, mode, run})` | Shared route. Turns first if the route starts more than 30° off the facing: `mode:'rotate'` (default, on the centre) or `'wheel'`/`'wheel-left'`/`'wheel-right'` (flank pivot). An about-face is used beyond 135°. Then a march with curves, accel/decel and outer-flank speed cap. Ends with final orientation and a sidestep onto the point. `mode:'backstep'` walks backwards. Returns `{ok, path, partial}` or `{ok:false, reason:'unreachable'}`. |
| `orderFace(id, h, mode)` | Rotate on the centre, wheel, or about-face. |
| `orderWheel(id, angle, 'left'|'right')` | Wheel on a front-rank flank. |
| `orderHalt(id)`, `orderStop(id)` | Stop phases; `orderStop` also ends a charge or retreat. |
| `setFormation(id, type, {frontage})`, `setFrontage(id, n)` | Reshape in place around the centre; crossing-free reassignment. |
| `orderCharge(id, regimentId | {x,y})` | Run at the target, re-aimed every 10 ticks. On contact the anchor stops and front men engage individually within `leash + engageRange` of their slot. |
| `orderRetreat(id, {x,y})` | Walk back facing the enemy at 60% pace; men keep slots even while `engaged`. |
| `orderGroup(ids, {x,y}, {heading, sync})` | Several regiments keep their relative layout, rotated to the new heading. `sync` (default true) sets each regiment's pace so they arrive together. |
| `frontFromDrag(id, a, b)` / `orderDrag(id, a, b)` | Total War front drag: frontage = length / spacing; facing is the drag's left normal (a left→right drag on screen faces up). |
| `deployAlongLine(ids, points)` | Regiments placed in order along a drawn polyline, frontage fitted to their stretch. |
| `preview(id, {x,y}, {heading, frontage, formation})` | `{slots, corners, frontage, ranks, width, depth, blockedSlots}`. This allocates, so call it on input, never per tick. |

### Tick and metrics

`engine.tick(dt)` (dt clamped to 0.25 s). Per tick, in order:

1. Morale/rout check, staggered every 5 ticks.
2. Charge.
3. Regiment phase: rotate, wheel, about-face, march, sidestep; frontage squeeze.
4. Soldiers: slot seek/arrive or individual engagement, detour, separation through a spatial hash, world collision.

Morale is one value per regiment (`r.morale`, 0..1, decision D-REG-MORALE-261216), held by the engine and drained as in `ConquerFormation.MORALE`; `engine.shakeMorale(id, amount)` takes some away (the AI's allied-rout contagion). A regiment routs as one at `MORALE.ROUT` (unless `world.canRout` vetoes it) and rallies at `MORALE.RALLY`. Events go to `engine.events` (`rout`, `rally`). Regiments in contact push each other (`ConquerFormation.PUSH`): `pressure` is a regiment's balance (> 0 winning), `push` its speed this tick, `flank` its share of flank/rear contacts.

`engine.state(id)` → `{state, x, y, heading, frontage, ranks, width, depth, alive, type, squeeze, unreachable, routed, morale, pressure, push, flank, lag, speed, engaged, losses, frontageChanges, deadlockBreaks, phases}`.

`ConquerFormationGame.moraleOf(unit)` → the regiment's morale for a regiment member, `null` for any other unit: the combat rules use it in place of the man's own `brain`.

Charge (decision D-CHARGE-261218, `ConquerFormation.CHARGE`): a charging regiment runs at `charge` speed (`CLASSES`) and, on first contact, hits each enemy regiment it touches once per charge order: morale −0.25 × side × 2 for cavalry, event `{type:'impact', id, target, side, loss, cls}` (`countered:true, loss:0` for a head-on counter-charge). `engine.state(id)` adds `suppressed` and `chargeWindow`. For the rules: `ConquerFormationGame.suppressedOf(unit)` (his regiment was hit in the last second: −1 combat, inflicts no losses) and `ConquerFormationGame.chargingAgainst(a, b)` (a's regiment hit b's in the last second: a gets 2 × frontage extra one-sided contests).
Cavalry breakthrough (decision D-CAV-BREAK-261221, `ConquerFormation.BREAK`; supersedes the dead stop above for cavalry):
- On an impact a cavalry charge rides on into the regiment hit (`FRONT_U` into a front, through and out of a flank, a rear, a thin front or another cavalry charge met head-on), event `{type:'breakthrough', id, target, side, length}`. Spent inside, it stops and fights; out the other side, `{type:'through', id}` and the charge is over.
- A man on foot in a horse's lane goes down for `DOWN_S` or is shoved aside. The engine writes `unit.knockT` (seconds left) and `unit.knockDur`, and emits `{type:'knock', unit, by, id, target}`; a man ridden over while down, `{type:'trample', unit, by, ...}`. `ConquerFormationGame.tick` hands both to `ConquerCombatRules.trample(rider, victim)` and the fall to `ConquerCombatAnim.knock(unit, rider)`; the pose follows `knockT`. Down, the rules give him −1 and no blows landed.
- The regiment broken into is disordered (`state().disorder`, seconds).
- `addRegiment({brace})` (0..1; `formRegiment` sets 1 for a regiment of `pikeman` figures): a braced front hit by cavalry stops the charge, `impact.braced:true, loss:0, counter`.
- Two cavalry charges meeting head-on: `impact.clash:true` with `impact.outcome` from the strengths at the clash (D-CAV-UNHORSE-261222): `even` (half the shock each, through each other), `win`/`lose` (one `BREAK.OVERRUN` times the other: the winner rides through, the loser stops dead and disordered; events `{type:'collide', unit, by}` → `ConquerCombatRules.collide`), `stall` (both under `BREAK.STALL_V`: `state().swirl` seconds of a swirling melee, the riders circling their foes). Shaken or standing-and-dented cavalry panics before the clash. A breaking rider strikes each enemy rider within lance reach (once a second): event `{type:'lance', unit, by}` → `ConquerCombatRules.lance(rider, victim)` (8 hp, armour −3). `ConquerFormationGame.lancingOf(unit)`: his cavalry regiment is breaking in or in its charge second; the rules then take 3 points off the foe's armour.
- `orderRide(id, points, {run})`: ride a polyline (blocked legs cut it). `orderDisengage(id, points)`: the same, and the men stop holding against their foes (`state().disengaging`, event `{type:'disengage', id}`). The battle AI uses them for the cavalry cycle (`ConquerBattleAI.CFG.CAV_*`).
- `engine.state(id)` adds `breaking`, `disorder`, `brace`, `disengaging`, `down` (men on the ground).
- Panic (D-CAV-UNHORSE-261222): `addRegiment({levy})` (`formRegiment`: all levies); a cavalry charge at speed within `BREAK.PANIC_U` of an unbraced foot regiment of levies or at morale ≤ `PANIC_MORALE` routs it before contact, event `{type:'panic', id, target}`.
- `engine.detach(member)`: a living man leaves his regiment (`member.detached`, no `regimentId`), the regiment loses `BREAK.UNHORSE_MORALE`, event `{type:'unhorse', id, unit}`; `state().unhorsed` counts them. `orderDisengage(id, points, {run:false})` rides off at a walk (the trot back from pikes).
- `ConquerFormationGame.unhorse(unit, by)` (called by the rules): detach, `unit.dismounted=true`, `profile:'knightFoot'`, `knockT` 2.5 s, `ConquerCombatAnim.unhorse` (fall art, riderless horse); the adapter then moves him on foot (`owns(unit)` true, `dismounted()` lists them). It sets `unit.entangled` on knights standing among ≥ 2 enemy men on foot; the rules give them −1 and 2 points less armour against men on foot, and may unhorse them.
- `ConquerFormationGame` sets `unit.mountedWeapon='sword'` on the knights of a cavalry regiment standing in a melee (else `null`, the lance); the renderer draws the sword in the profile art.

Fatigue (decision D-FATIGUE-261222, `ConquerFormation.FATIGUE`): `r.energy` 0..150 per regiment, drained by moving and fighting, recovered at rest (Coffee Battles Resources, ×`PACE`). At 0 `orderMove`/`orderRide` (so charges, retreats, rides) return `{ok:false, reason:'exhausted'}`, a moving regiment halts with event `{type:'exhausted', id}`, and in combat it loses morale. `engine.state(id).energy`; `ConquerFormationGame.energyOf(unit)` → the regiment's energy (rules: combat 0 at 0), `null` outside regiments. Steps: `state().fatigue` is `fresh`/`tired` (≤ 50%)/`spent` (≤ 25%)/`exhausted`; tired and spent are slower (`topSpeed`, march), push less and recover morale at half pace; a spent regiment's `orderCharge` walks in with no impact (`r.walkCharge`) and the rules give its men −1.

States: `idle`, `turning`, `wheeling`, `marching`, `dressing`, `reforming`, `charging`, `engaged`, `retreating`, `disengaging`, `routing`, `rallying`, `halting`.

`engine.metrics(id?)` → `{slotErrorMean, slotErrorMax, members, stuck, overlaps, deadlocked}`. `overlaps` is O(n²): use it in tests only. `engine.stats` holds the counters `routeRequests`, `blockedMoves`, `separationPairs`, `clearanceSamples`.

## `ConquerFormationGame`

| Call | Notes |
|---|---|
| `formRegiment(unitIds, {id, formation, frontage, heading})` | Single-figure `infantry`/`archer`/`knight` units on the ground. Squads (one entity drawn as 5), patrols, captains, mixed classes and men on walls are refused. |
| `disband(id)` | Members return to normal Combat Engine control. |
| `owns(unit)` | Used by the hooks. |
| `tick(dt)` | Returns `true` only if a soldier moved (drives the fog refresh). Drops regiments whose men are all dead or whose units were replaced by a restore. |
| `handleGroupMove(units, target)` | Input hook. Returns `null` unless every selected unit is a regiment member. |
| `handleGroupAttack(units, foe)` | Input hook. One regiment locks on the enemy regiment; two or more attack it as a commanded group. |
| `move/face/wheel/charge/retreat/stop/setFormation/setFrontage/drag/deploy/group/preview` | Thin wrappers over the engine. |
| `world` | The adapter (`blocked` = `pointBlockedForPeasant` + cliff; `route` = `ConquerCombat.groundLegs` → `infantryRoute`; foes = `ConquerCombat.enemy()`). |

## The battle AI: three levels

Decision D-BATTLE-AI-3-261223. Each level orders only through the one below it, and the player's own orders win over all of them.

| Level | File | Global | What it decides |
|---|---|---|---|
| 1 · unit | `formation-ai.js` | `ConquerBattleAI` | One regiment: which target is worth attacking, turning to a threat, bracing pikes against cavalry, taking a pinned enemy in the flank. Only a regiment of an army the AI commands also rests before a charge and gives ground when outmatched. |
| 2 · commanded group | `formation-group.js` | `ConquerBattleGroups` | A set of regiments with one mission, led as one body: the foot pins, the bows follow, the horse strikes the flank of what is pinned. |
| 3 · strategist | `formation-strategist.js` | `ConquerBattleStrategist` | The general with the doctrine `'auto'`: writes plans on what its side sees, plays each forward, gives the best one to its groups. |

`formation-commander.js` is the general. With a fixed doctrine it turns its wings into group missions (level 2 and up); with `'auto'` at level 3 it hands the field battle to the strategist. General withdrawal at 50% lost and the siege defence sector by sector are the same for every doctrine.

- `ai.setLevel(side, 0..3)` / `ai.level(side)`: 0 is the AI as it was before the levels (checked battle by battle), 3 the default.
- `ai.command(ids, {stance, post, mark, flank, run, standFast, release}, player)`: orders from a group or a general. `mark` is the enemy to attack, `flank` asks for its exposed side, `run` allows chasing it in its rout, `standFast` forbids giving ground. Skipped on a regiment with a stance, a move or a target of the player; `player:true` is for the player's own groups.
- `ai.touch(id)`: how many orders the player gave that regiment; a group compares it to know that he took it back.
- `ConquerFormationGame.groups()`:
  - `assign(id, {side, ids, mission})`, `dissolve(id)`, `get(id)`, `list(side)`. Missions: `{type:'assault', at, target?, hand?, fire?, front?, now?}`, `{type:'hold', at, axis}`, `{type:'reserve', at, axis}`. States of an assault: `march`, `dress`, `advance`, `clash`, and `receive` when the enemy comes first.
  - `attack(ids, targetId)`: the player sends several regiments at one enemy. `handleGroupAttack` calls it for two regiments or more. They attack only that enemy and whoever charges them; when it breaks, each regiment has its own stance again.
  - `intel.known(side)`: what the side has seen, remembered for 30 s. Groups and strategist read enemies only from here.
- `commander().configure(side, {doctrine:'auto', options:{patience, only}})`: `patience` is how many seconds it stands with nothing happening before it wants an attack (`Infinity`: a force that only defends); `only` holds it to one plan, for tests.
- `commander().info(side).strategy`: the plan, its value and the ones it was compared with.

Measure: `node qa/battle-ai-arena.cjs --a 3:auto --b 0:center_wings` fights AI against AI in the real engine and rules, mirrored armies, both sides of the field; `--weather rain` (or storm, snow, fog, wind) for the weather.

`ai.range(regiment)` is the reach the AI counts on: the men's own profile less what the weather takes off it (`weatherCombat().range`), as in the rules; `ai.range()` is a bow's.

### Hooks in `settlement-combat.js` (guarded by `window.ConquerFormationGame?.`)

1. `defenderThink`: regiment members are skipped, so there is no auto-seek.
2. Movement loop: regiment members skip the per-unit target/path branch. The `legs` branch still runs, and the adapter sets `formationHold` on men climbing or on walls.
3. `ConquerFormationGame.tick(dt)` runs after unit movement and before the 10 Hz `ConquerCombatRules.update`.
4. `issueGroupMove`: a selection made only of regiment members becomes formation orders.

Without the two scripts, every hook is a no-op.

Other client: the campaign adapter `march/campaign-campal.js` (#338) forms and commands regiments through `formRegiment`, `ai().setDoctrine`/`setObjective`/`setStance`/`manualMove`, `engine().orderMove`/`rout`, and writes `regiment.morale` (docs/campaign.md, «Battaglia CAMPAL»).
