# Database and persistence

- `schema.sql` defines settlement persistence. Treat changes as migrations: preserve user ownership, RLS, unique user/cell slot and compatibility with existing saved payloads. Validate both old and new save/load paths against `src/settlement-app-persistence.js`.
- Never expose service-role secrets in client code. Do not apply a schema change to a live project as a side effect of editing Git; use a test instance or reviewed migration first.
- Add owner isolation and migration/persistence regression evidence. Consult the [hardening audit](../docs/HARDENING-2026-11-19.md) and relevant canonical decisions.
