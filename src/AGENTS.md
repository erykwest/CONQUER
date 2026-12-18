# Runtime CONQUER

Scope: `src/`. Keep the existing browser architecture: classic scripts share runtime symbols; `index.html` owns the load order, while versioned ES modules have explicit imports. Inspect both entry points before introducing or moving modules. No new build framework or subsystem duplication for a local fix.

## Route by task
The runtime is largely flat: use the actual filename prefixes below to select context instead of loading every subsystem.

| Work | Source entry points (then search callers) | Canonical context |
|---|---|---|
| Builder, placement, construction, civilians | `settlement-placement.js`, `settlement-buildings.js`, `settlement-construction-*`, `settlement-population*` | [feature backlog](../docs/feature-backlog.md), [pyramid](../docs/context/README.md) |
| Economy and jobs | `settlement-economy.js`, `settlement-urban-economy.js`, `settlement-industries.js`, `settlement-treasury.js` | [economy](../docs/economy.md), relevant decisions/backlog |
| Terrain, world and routes | `settlement-world*`, `settlement-landscape.js`, `settlement-hydrology.js`, `settlement-crossings.js` | [regional/biomes](../docs/REGIONAL-BIOME-SECTORS-PREVIEW.md) |
| Castle, circle, siege | `settlement-castle*`, `settlement-circle.js`, `settlement-siege*` | [pyramid](../docs/context/README.md), [circle rules](circle/AGENTS.md) |
| Combat and formation | `settlement-combat*`, `combat-formation/`, `unit-store.js` | [formation API](../docs/combat-formation/API.md), [combat rendering](../docs/COMBAT-RENDERING.md) |
| Renderer / models / sound | `settlement-world3d.js`, `settlement-render.js`, `asset-catalog.js`, `settlement-sound*` | [assets](assets/AGENTS.md), [Asset Lab](../docs/ASSET-LAB-AUDIT.md) |
| UI / persistence | `ui/`, `settlement-app-persistence.js` | [UI rules](ui/AGENTS.md), [hardening snapshot](../docs/HARDENING-2026-11-19.md) |
| Codex wiki/catalog | `codex-*`, `settlement-codex.js` | [catalog](../docs/CODEX-CATALOG.md), [editorial](../docs/CODEX-OBSIDIAN.md) |

- Preserve seeded determinism, shared state contracts, world units, save compatibility and ownership of data. Do not turn a visual approximation into authoritative simulation state.
- For render/simulation changes check the relevant cache/dirty flags, paused behavior and hot loops; distinguish isolated benchmarks from browser acceptance.
- Run the matching `qa/` regression and relevant integration/runtime checks; root Asset Lab and documentation rules still apply. Avoid editing `vendor/` or generated registries directly.
