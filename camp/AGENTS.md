# Camp mode

- `index.html` is the entry point; runtime behavior also lives in `src/settlement-camp.js` and shared population/combat modules. Verify current mode and persistence boundaries before changing camp behavior.
- Start with CIRCLE/CAMP entries in the [pyramid](../docs/context/README.md). Run `node qa/camp-regression.cjs` plus relevant combat or save regressions. Use Asset Lab for model-only changes rather than starting a campaign.
