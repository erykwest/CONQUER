# QA, CI and performance

**Source routing:** `qa/`, `qa/perf/`, `tests/`, `.github/workflows/`, `tools/context-guard.cjs`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [CI.md](../../../../CI.md) · [PR-WORKFLOW.md](../../../PR-WORKFLOW.md); search canonical status, decisions and backlog by the task's ID/module.

- Run relevant existing tests and add focused deterministic regression when code changes. Report command, SHA, PASS/FAIL/NOT RUN and independent browser evidence.
- Performance comparisons require same scenario, seeds, units, camera, fog, renderer and sampling; keep probes out of gameplay unless approved.
- Preserve fail-closed checks. A text-only domain map needs link/scope/context validation, not visual capture.

**Evidence:** `node qa/context-guard-regression.cjs`, focused QA and CI appropriate to the diff.
