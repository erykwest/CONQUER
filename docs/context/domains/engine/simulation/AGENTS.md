# Simulation runtime

**Source routing:** `src/settlement-core.js`, `src/settlement-app-simulation.js`, `src/settlement-app-bootstrap.js`, `src/settlement-app.js`, `index.html`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [README.md](../../../README.md); search canonical status, decisions and backlog by the task's ID/module.

- Preserve classic-script load order and explicit module boundaries, shared authoritative state, deterministic seed, pause/tick semantics and world units.
- The engine runs domain logic; do not relocate domain rules into shared infrastructure without an approved contract.

**Evidence:** Relevant runtime integrity, calendar/pause, refactor boundaries and domain integration regressions.
