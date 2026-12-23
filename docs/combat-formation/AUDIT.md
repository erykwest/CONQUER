# Combat Formation — M0 Audit (2026-12-01)

Branch `feature/combat-formation` from `main` @ `83730b52`.

## 1. Combat Engine: how it works today (verified)

| Topic | Where | Notes |
|---|---|---|
| Unit storage | `settlement-combat.js` closure `combat.units` / `combat.enemy` | Plain objects `{id,kind,combatKind,faction,x,y,target,path,pathIndex,legs,wall,engaged,routing,defeated,stats}`. Exposed read-only as `ConquerCombat.units()` / `enemy()`. |
| Kinds | same | `knight`, `captain`, `patrol` (2 figures), `squad` (**one entity drawn as 5 figures**, `SQUAD_FOOTPRINT`), `archer`, `infantry`. |
| Ground route | `infantryRoute(start,goal,id,kind)` (private) | Straight segment → road network → `findPeasantPath` (A*), each checked with `safeMilitarySegment` over the kind's footprint. |
| Multi-level route | `planLegs(u,{ground}|{wall},opts)` (exported) | Legs `ground`/`climb`/`wall`/`keepClimb`; `groundLegs(u,goal)` (exported) wraps `infantryRoute` with a near-goal fallback. |
| Move orders | `issueMove`, `issueGroupMove` (private, input-driven) | Group move = every unit keeps its offset from the centroid; no formation. |
| Tick | `ConquerCombat.tick(dt)` | dt clamped to 0.25 s. Order: wolves/outlaws/threats → `defenderThink` (seek nearest foe) → `ConquerSoldiers.frame` → patrols → **per-unit movement loop** (legs, then target/path) → enemy AI → ram/keep → 10 Hz `ConquerCombatRules.update` (targeting, melee, arrows, damage, morale). |
| Morale | `settlement-combat-rules.js` `applyDamage` | `u.stats.brain` (max `MAX_B=150`) drops with damage and shock; `brain<=0` ⇒ `u.routing=true`. `stats.hp<=0` ⇒ `defeated`. |
| Engagement | rules `update` | sets `u.engaged`; `stepLegs` stops engaged units. |
| Collision | `pointBlockedForPeasant`, `peasantSegmentClear` (globals, `settlement-population-navigation.js`) | Static obstacles only; no unit–unit separation exists. |
| Renderer | `settlement-combat-render.js:281` | `kind:'infantry'|'archer'` already drawn as **one character per unit**; no renderer change is needed to show regiment members. |
| Randomness | rules `roll()` | `Math.random` — whole battles are not deterministic; movement is. |

## 2. Hook points chosen

1. **Members are ordinary `combat.units`** (`kind:'infantry'|'archer'|'knight'`, single figure) carrying `regimentId`. Damage, morale, LOS, targeting and rendering stay in the existing engine.
2. **`tick()` unit loop**: units with `regimentId` whose regiment is active are skipped by the legs/target branches (unless on a wall/climbing, where `legs` still rules). `ConquerFormation.tick(dt)` runs once before the 10 Hz rules update.
3. **Pathfinding**: one route per regiment through an adapter that calls `ConquerCombat.groundLegs` (→ `infantryRoute`). Footprint checks sample `pointBlockedForPeasant`/`peasantSegmentClear` across frontage × depth: sampling, not a new pathfinder.
4. **Orders**: `ConquerFormation` simulation API; the input hook (`issueGroupMove`) forwards to it only when the selection belongs to regiments.
5. **Morale**: read `u.stats.brain / MAX_B` and `u.routing`; never written by the formation engine.

## 3. Reusable chunks (P0, MIT)

| Repo @ SHA | File / function | Reused as |
|---|---|---|
| goddrivenbullet/war-host @ `307b8711` | `src/sim/battle.js` `_slotPos` | rank/file slot frame (ported to x/y, heading convention below) |
| | `_compactSlots` | rear-fills-front on casualties (T11) |
| | `_moveAnchors` | anchor/virtual leader advance, lag slow-down, column squeeze near passages |
| | `_updateUnits` leash/engage | individual engagement vs. slot leash |
| | `_steer` | accel/decel toward desired velocity |
| | `_separateAndMove` + grid (`gStart/gItems`) | spatial-hash separation, axis-slide on blocked moves |
| | `src/sim/rng.js` `makeRng` | mulberry32 seeded RNG |
| | `data/styles.json` | depth/spacing presets, archers behind/front, cavalry wings |
| philipbeaucamp/godot-rts-entity-controller @ `2c86dcbe` | `RTS_Movement.group_move` / `should_use_formation` | group order → per-member targets keeping relative offsets (multi-regiment orders) |
| | `RTS_Movable.seek`, `dynamic_separation`, state machine | seek/arrive steering split from group planning |
| Goodgulf281/Unity-Formation-Movement2.0 @ `19a1e7d5` | `Formation.CreateFormation` (Wedge, Square, Lines) | slot generators for wedge/square |
| | `ChangeFormation` | dynamic re-formation |
| MichelangeloConserva/TotalWarSimulator @ `98e37e86` | `Utils.GetFormationAtPos` | **does contain rank/file logic**: centred incomplete last rank |
| | `Utils.LSCAssignment` | idea only — it calls a bundled third-party `LinearAssignment.Solver` whose licence is not covered by the repo header ⇒ **not ported**; independent assignment written instead |

## 4. P1 / to-verify registry

| Repo | Exists | Licence | Use |
|---|---|---|---|
| 0ad/0ad | yes | GPL | principles only (formation controller entity, slot offsets) |
| permafrost-engine | yes | GPL-3.0 | principles only |
| Beyond-All-Reason | yes | GPL | principles only (line drag distribution) |
| TimVermant/RTS_Formations | yes | **none** | principles only |
| andrewtc/formation-movement | yes | **none** | principles only |
| AlejandroRocaVandeSype/CoordinatedGroup-Movement | yes | **none** | principles only |
| recastnavigation | yes | zlib | reference only |
| Liech/RTSNavigationLib | yes | MIT | not needed |
| albmarvil/CoordinatedGroupMovement | yes | MIT | not needed |
| hary766/Coordinated-Movement-and-Formation | yes | **none** | not used |
| EezehDev/AI-Formations | yes | MIT | not needed |

No code from GPL or unlicensed repositories was copied.

## 5. Conventions fixed for the port

- World axes x (east), y (south, screen-down) as in CONQUER. Heading `h` radians: forward `f=(cos h, sin h)`, right `r=(-sin h, cos h)`. War-host uses `f=(sin h, cos h)` on x/z — every ported formula was rewritten for this frame and covered by a unit test.
- Regiment AI/re-planning every 5 ticks (war-host `AI_EVERY`), counter-driven, never wall clock.

## 6. Baseline on main (local, Windows)

`combat-render`, `combat-anim`, `combat-selection`, `mass-battle`, `combat-engage`, `melee-outnumbered`, `camp`, `patrol` regressions: all PASS before any change.
