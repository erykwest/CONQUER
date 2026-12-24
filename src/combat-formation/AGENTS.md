# Formation simulation

- Start with [API](../../docs/combat-formation/API.md), then the relevant code and [provenance](../../docs/combat-formation/PROVENANCE.md). Check current decisions before changing regiment behavior.
- Keep `formation-core.js` simulation-only, with an injected world adapter. The formation engine owns position/facing of its soldiers; individual damage, morale, LOS and targeting remain governed by their actual combat owners. Verify current adapter/AI contracts before changing them.
- Preserve individual soldier identity, coordinate conventions and seeded reproducibility; do not add hot-loop allocations without measurement.
- Run matching `qa/combat-formation-*-regression.cjs`, integration/combat regressions and, for performance, comparable benchmarks under `qa/perf/`. Do not claim a visual or battle behavior verified by a Node-only test.
