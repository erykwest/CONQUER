# Persistence & server boundary

**Source routing:** `src/settlement-app-persistence.js`, `supabase/schema.sql`, `api/telemetry.js`, `src/settlement-app-bootstrap.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [HARDENING-2026-11-19.md](../../../../HARDENING-2026-11-19.md); search canonical status, decisions and backlog by the task's ID/module.

- Verify live save version, migrations, cloud-read-before-write, ownership/RLS and error semantics. No destructive changes to a live database as a side effect of editing Git.
- `localSavePayload()` is the one serialization of the local save (`saveLocal` writes it; a replay starts from it). The replay viewer (`?replay=<id>`) reads its own slot `conquer.replay.sandbox` and never saves locally or to the cloud; replays live in IndexedDB `conquer-replays`, never in the save.
- A scene that replaces the player's settlement in the session (DEV battles, `ConquerCampalBattle.build`) calls `holdAutosave()` first: `saveLocal()` and the alert journal then write nothing until the player saves (`saveCloud`), a new map or a cloud load. Automatic saves go through `saveLocal`, never straight to `localStorage`.
- Do not expose secrets/client service keys or enable disabled telemetry without explicit auth/schema/storage/rate-limit contract. Maintain local fallback and visual sandbox isolation.

**Evidence:** `node --test tests/hardening.test.mjs tests/runtime-integrity.test.mjs`, save safety (`qa/save-safety-regression.cjs`), the boot script-load guard (`qa/script-load-guard-regression.cjs`: a page whose own script did not arrive never boots or saves) and schema/migration checks when relevant.
