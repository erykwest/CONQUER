# Map and controls

**Source routing:** `src/settlement-minimap.js`, `src/settlement-minimap.css`, `src/settlement-app-input.js`, `src/settlement-lod.js`, `src/regional-demo.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [REGIONAL-BIOME-SECTORS-PREVIEW.md](../../../../REGIONAL-BIOME-SECTORS-PREVIEW.md); search canonical status, decisions and backlog by the task's ID/module.

- Separate map overlays, camera and controls from World/Territory data, fog/visibility and route algorithms.
- Verify both input behavior and rendered output with the actual camera/route; preserve performance and paused behavior.

**Evidence:** Relevant minimap, LOD, camera, region and browser input/visual checks.
