# Crime lab

- Review [crime design](../docs/crime.md), `engine.js` and `ui.js`. Check what currently integrates with Builder; do not infer integration from the isolated lab/fixtures or independently invent the population/justice ledger.
- Keep deterministic simulation distinct from UI. Run `node qa/crime-regression.cjs` and `node qa/crime-buildings-regression.cjs` for relevant changes; record the actual integration limits.
