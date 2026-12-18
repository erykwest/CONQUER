# Runtime integrity and hardening

- Root Node tests cover security/runtime contracts. Use `node --test tests/hardening.test.mjs tests/runtime-integrity.test.mjs` when changing persistence, input handling, script loading or telemetry; add regression evidence for the specific failure.
- Preserve fail-closed cloud writes, owner isolation, safe text rendering and script-order contracts. Consult [hardening snapshot](../docs/HARDENING-2026-11-19.md) and verify live source. Do not weaken assertions to make CI pass.
