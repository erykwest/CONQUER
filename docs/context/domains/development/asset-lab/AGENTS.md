# Asset Lab & isolated previews

**Source routing:** `figures-lab.html`, `lab/index.html`, `lab/biome-sectors.html`, `src/asset-catalog.js`, `src/asset-audit.js`, `qa/asset-audit.mjs`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [ASSET-LAB-AUDIT.md](../../../../ASSET-LAB-AUDIT.md) · [REGIONAL-BIOME-SECTORS-PREVIEW.md](../../../../REGIONAL-BIOME-SECTORS-PREVIEW.md); search canonical status, decisions and backlog by the task's ID/module.

- Open the direct lab route; use the actual game renderer through the Lab for new/changed visual models. Maintain catalog/model-source registration and baseline review; no cloud writes, telemetry or gameplay mutations in sandbox.
- Markdown-only context changes do not require visual audit: there are no visual assets/renderers to validate. Actual asset/render changes retain the root mandatory audit.
- For authored assets and generated manifests read Engine/Rendering; for audio read Engine/Audio.

**Evidence:** Relevant Lab/browser checks; `node qa/asset-audit.mjs` and reviewed sheets/baseline for actual visual changes.
