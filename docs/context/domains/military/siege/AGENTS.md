# Siege — fortifications and assault

**Source routing:** `src/settlement-siege.js`, `src/settlement-siege-assault.js`, `src/settlement-castle.js`, `src/settlement-castle-structures.js`, `src/settlement-siege-engines3d.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [feature-backlog.md](../../../../feature-backlog.md) · [ASSET-LAB-AUDIT.md](../../../../ASSET-LAB-AUDIT.md); search canonical status, decisions and backlog by the task's ID/module.

- Preserve structural HP, breach/access, damage and persistence through attack/withdrawal. Circle topology is an approximation, not the collision/HP owner.
- Castle placement belongs to Builder; shared geometry belongs to Engine. Do not treat visual destruction as authoritative damage without simulation evidence.

**Evidence:** Gate breach, siege assault, engines, collapse, wall/gate and save regressions; visual audit for changed renderer/model.
- Whole-siege fixture: DEV scenario `ASSEDIO` (`src/dev-siege-scenario.js`, `qa/siege-assedio-scenario.cjs`) — concentric castle on the TEST village, 300 vs 60 + levy, director on game time. Civilians cross gates only through the passage band (`pointBlockedForPeasant`) and route by roads first: keep a road through every castle gate a scenario builds.
- Concentric fall back (`settlement-combat.js`): `fallbackThink` decides per defender on the whole sector's tally (`ConquerCircle` control: walls + ground) at parity (`RETREAT_RATIO`) or with `RETREAT_MIN_FOES` inside an open sector; `retreatGateWatch` shuts the refuge gate when the last man is through (`retreatArrived`: past the gate, not at his anchor) or at once when an enemy is within the ultimatum radius `RETREAT_DOOR_U` (the gate is then sealed, `combat.sealedGates`). Retreating men pass through friends (`moveFoot`); soldiers climb collapse rubble (combat's checks and searches run inside `withMilitaryNav`; civilians, engines and fire still stop at it); any new long route search must first reject points split by walls/closed gates (`apartByCircuit`, `sameAreaLoose`): a failed grid search costs up to ~1 s.
- Civilian checkpoints (`checkpointRoute` in `settlement-combat.js`): a civilian walk into a castle sector is chained at the `ConquerCircle` portals (gate mouths); legs gate → gate and gate → door are shared by all households (`checkpointLegs`, keyed on the combat area signature). A household leg that fails falls back to the ordinary search; a closed gate on the way means no walk.
