# Manager UI

**Source routing:** `src/ui/shell.js`, `src/ui/game-api.js`, `src/ui/alerts.js`, `src/ui/alert-watchers.js`, `src/settlement-panels.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [management-panels.md](../../../../management-panels.md) · [REMOTE-CONTROL-SCOPE.md](../../../../REMOTE-CONTROL-SCOPE.md); search canonical status, decisions and backlog by the task's ID/module.

- Keep indicators and alerts derived from authoritative domain state; maintain deduplication, translation and DEV-only controls.
- Commands go through the existing game API/handlers, not direct duplication of governance or economy rules.

**Evidence:** `node qa/ui-alerts-regression.mjs`, `node qa/ui-combat-regression.mjs`, relevant panel/interaction checks.
