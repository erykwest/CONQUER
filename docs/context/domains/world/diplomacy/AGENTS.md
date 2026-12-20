# Diplomacy

**Source routing:** `src/settlement-diplomacy.js`, `src/settlement-diplomacy.css`, `src/settlement-commerce.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [REMOTE-CONTROL-SCOPE.md](../../../../REMOTE-CONTROL-SCOPE.md) · [MULTIPLAYER-SERVER-SCOPE.md](../../../../MULTIPLAYER-SERVER-SCOPE.md); search canonical status, decisions and backlog by the task's ID/module.

- Distinguish local/skeleton interactions from approved cross-feudal or multiplayer behavior. Verify current source and the actual decision IDs.
- Keep relationship state, commands and UI presentation separated; avoid creating an unapproved multiplayer contract.

**Evidence:** `node qa/diplomacy-regression.cjs` plus relevant integration checks.
