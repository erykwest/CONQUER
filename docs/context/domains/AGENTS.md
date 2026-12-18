# CONQUER — Game domain routing

Read this index after the root instructions and Context Pyramid entry. This directory is a **logical ownership map**, not runtime layout, not a second source of product state. The live repository is largely flat; public routes and source locations have not been moved.

Choose the primary domain from the player's outcome, then read the selected domain's `AGENTS.md` and the selected subdomain's `AGENTS.md` (including intermediate ancestors). This logical chain is explicit even if the agent only auto-discovers physical ancestors. Also read the actual path's applicable `AGENTS.md`. Expand to connected domains only when their contract changes.

| Domain | When to enter |
|---|---|
| [World](world/AGENTS.md) | Terrain, geography, regional/strategic campaign, diplomacy, routes and commerce |
| [Settlement](settlement/AGENTS.md) | Builder, civil economy, inhabitants, labor and governance |
| [Military](military/AGENTS.md) | Camps, troops, formations, battle, siege, defensive control and naval warfare |
| [Engine](engine/AGENTS.md) | Shared simulation, rendering, pathfinding, persistence and audio |
| [Interface](interface/AGENTS.md) | Builder/Manager presentation, map controls and Codex |
| [Development](development/AGENTS.md) | Asset Lab, regressions, benchmarks, generators and CI |

## Cross-domain navigation examples

- CAMP: [Military → Camp](military/camp/AGENTS.md), not a root-level game domain; public `camp/` remains an entry point.
- MARCH: [World → Campaign → March](world/campaign/march/AGENTS.md); public `march/` remains an entry point.
- CRIME: [Settlement → Governance → Crime](settlement/governance/crime/AGENTS.md); public `crime/` remains an entry point.
- A bridge placement task starts in Settlement/Builder; add World/Territory and Engine/Pathfinding when routing/hydrology changes.
- A siege renderer change starts in Military/Siege and additionally consults Engine/Rendering and Development/Asset Lab.
- A UI-only change starts in Interface; open the game domain when a command changes its underlying behavior.

Canonical data remains in [the pyramid](../README.md): VISION, ROADMAP, STATUS, DECISIONS, BACKLOG and CHANGELOG. Domain files provide stable responsibilities, source entry points, ownership boundaries and QA; never copy live progress or create a parallel backlog. If a link becomes stale, correct the index together with the actual change.