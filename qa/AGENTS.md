# QA and regression

- Start with [CI guide](../docs/CI.md), the affected runtime owner and the relevant regression filenames. Run from repository root: most focused tests are `node qa/<name>-regression.cjs`; ESM Node tests use `node --test qa/<name>.test.mjs`. Inspect the script before running.
- Add a focused regression reproducing the defect and keep fixtures deterministic; do not weaken assertions or update baselines simply to obtain green CI.
- Browser checks and Asset Lab audits are separate evidence; use [asset audit](../docs/ASSET-LAB-AUDIT.md) for visual assets. Run the existing full CI where required and record exact commands, PASS/FAIL/NOT RUN and SHA.
- Performance instrumentation/benchmarks in `perf/` need controlled A/B conditions; do not conflate perf improvements with behavior-equivalence proof.
