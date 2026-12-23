# Simulation runtime

**Source routing:** `src/settlement-core.js`, `src/settlement-app-simulation.js`, `src/settlement-app-bootstrap.js`, `src/settlement-app.js`, `index.html`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [README.md](../../../README.md); search canonical status, decisions and backlog by the task's ID/module.

- Preserve classic-script load order and explicit module boundaries, shared authoritative state, deterministic seed, pause/tick semantics and world units.
- The engine runs domain logic; do not relocate domain rules into shared infrastructure without an approved contract.
- MATCH-REPLAY (D-REPLAY-261223, `src/match-replay.js`): with `window.__CONQUER_REPLAY__` the simulation frame runs no tick and the viewer writes the recorded instant into the live objects. A new renderer-visible state that is not on a combat man, a structure, `State.fire`, `combat.storms` or the trebuchets is not replayed until the recorder samples it. Animations timed on `performance.now()` do not follow the playback speed.

**Evidence:** Relevant runtime integrity, calendar/pause, refactor boundaries and domain integration regressions.
