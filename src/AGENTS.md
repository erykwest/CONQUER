# Runtime CONQUER

Scope: `src/`. Keep the existing browser architecture: classic scripts share runtime symbols; `index.html` owns the load order, while versioned ES modules have explicit imports. Inspect both entry points before introducing or moving modules. No new build framework or subsystem duplication for a local fix.

## Route by game domain

Use [the domain index](../docs/context/domains/AGENTS.md) to choose the game-domain owner and its scoped source/document/QA routing instead of loading every subsystem. The physical `src/` runtime is largely flat. Source names and routes are unchanged, and shared runtime files must not acquire a second owner.

- For `src/assets/`, select [Engine/Rendering](../docs/context/domains/engine/rendering/AGENTS.md) or [Engine/Audio](../docs/context/domains/engine/audio/AGENTS.md), plus [Development/Asset Lab](../docs/context/domains/development/asset-lab/AGENTS.md) for visual work.

- Preserve seeded determinism, shared state contracts, world units, save compatibility and ownership of data. Do not turn a visual approximation into authoritative simulation state.
- For render/simulation changes check the relevant cache/dirty flags, paused behavior and hot loops; distinguish isolated benchmarks from browser acceptance.
- Run the matching `qa/` regression and relevant integration/runtime checks; root Asset Lab and documentation rules still apply. Avoid editing `vendor/` or generated registries directly.
