# Siege — fortifications and assault

**Source routing:** `src/settlement-siege.js`, `src/settlement-siege-assault.js`, `src/settlement-castle.js`, `src/settlement-castle-structures.js`, `src/settlement-siege-engines3d.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [feature-backlog.md](../../../../feature-backlog.md) · [ASSET-LAB-AUDIT.md](../../../../ASSET-LAB-AUDIT.md); search canonical status, decisions and backlog by the task's ID/module.

- Preserve structural HP, breach/access, damage and persistence through attack/withdrawal. Circle topology is an approximation, not the collision/HP owner.
- Castle placement belongs to Builder; shared geometry belongs to Engine. Do not treat visual destruction as authoritative damage without simulation evidence.

**Evidence:** Gate breach, siege assault, engines, collapse, wall/gate and save regressions; visual audit for changed renderer/model.
