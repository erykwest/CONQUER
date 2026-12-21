# Builder UI

**Source routing:** `src/ui/shell.js`, `src/ui/game-api.js`, `src/settlement-builder-ux.js`, `src/settlement-app-input.js`, `src/settlement.css`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [BUILDER-ICONS.md](../../../../BUILDER-ICONS.md) · [feature-backlog.md](../../../../feature-backlog.md); search canonical status, decisions and backlog by the task's ID/module.

- Preserve UI-mode compatibility, tool selection and placement feedback; actual placement and costs belong to Settlement/Builder.
- Keep command adapter contracts, localization and safe text rendering consistent; use actual interactions rather than screenshots alone.

**Evidence:** Builder menu/placement and UI browser regressions for affected controls.
