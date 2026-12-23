# Combat — tactical rules and behavior

**Source routing:** `src/settlement-combat.js`, `src/settlement-combat-rules.js`, `src/settlement-combat-anim.js`, `src/settlement-combat-render.js`, `src/unit-store.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [COMBAT-RENDERING.md](../../../../COMBAT-RENDERING.md) · [combat-performance-audit-2026-10-08.md](../../../../combat-performance-audit-2026-10-08.md); search canonical status, decisions and backlog by the task's ID/module.

- Verify current rules for targeting, line of sight, morale, damage and fog before editing; consult relevant decisions including current DEV controls.
- Keep simulation vs visual representation separate. Coordinate with Formations, Circle, Siege and Engine/Rendering when their interfaces change.
- The campaign fights regiment battles without a page and copies part of `ConquerCombat.tick`: after changing the combat tick or the rules run `node qa/campaign-campal-regression.cjs`.

**Evidence:** Relevant combat rules/animation/render/alerts/equivalence regressions and battle behavior checks.
