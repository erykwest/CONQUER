# Rendering & authored visual assets

**Source routing:** `src/settlement-world3d.js`, `src/settlement-render.js`, `src/settlement-mesh3d.js`, `src/asset-catalog.js`, `src/assets/`, `src/asset-manifest.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [ASSET-LAB-AUDIT.md](../../../../ASSET-LAB-AUDIT.md) · [COMBAT-RENDERING.md](../../../../COMBAT-RENDERING.md); search canonical status, decisions and backlog by the task's ID/module.

- Maintain current renderer and data contracts, stable mesh IDs, coordinate scales, pivots, colors, dirty/cache behavior and fallback policy.
- Keep authored files, procedural model registries and derived manifests distinct. Generate `src/asset-manifest.js` with `node tools/build-asset-manifest.cjs`; preserve rotation naming/heading convention; never hand-edit derived files.
- For actual visual changes, load Development/Asset Lab and follow registration, visual audit and baseline rules. Model tooling is in `tools/blender/`; no unrelated binary regeneration.

**Evidence:** `node tools/build-asset-manifest.cjs --check` if inputs changed, matching renderer regressions and Asset Lab visual audit for actual visual changes.
