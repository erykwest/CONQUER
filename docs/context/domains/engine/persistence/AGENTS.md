# Persistence & server boundary

**Source routing:** `src/settlement-app-persistence.js`, `supabase/schema.sql`, `api/telemetry.js`, `src/settlement-app-bootstrap.js`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [HARDENING-2026-11-19.md](../../../../HARDENING-2026-11-19.md); search canonical status, decisions and backlog by the task's ID/module.

- Verify live save version, migrations, cloud-read-before-write, ownership/RLS and error semantics. No destructive changes to a live database as a side effect of editing Git.
- `localSavePayload()` is the one serialization of the local save (`saveLocal` writes it; a replay starts from it). The replay viewer (`?replay=<id>`) reads its own slot `conquer.replay.sandbox` and never saves locally or to the cloud; replays live in IndexedDB `conquer-replays`, never in the save.
- Saved games (`window.ConquerSaves`, D-UI-SMALTI-261224): the first village keeps `conquer.settlement.0.0`, the others add `.slot.<id>`; the tab's game is in `sessionStorage`, read once at load. Always write through `localStorageKey()`; `saveBlocked()` refuses while the entry of `?ui=3` is open and in its battles. A new page with a place of its own (like `/assedio/`) must be excluded from the entry. `node qa/saved-games-regression.cjs`.
- With `?campaign=` (`src/campaign-mode.js`, loaded before every script that uses `localStorage`) `localStorage` is a copy-on-write view: reads fall through (except `conquer.dev`, `conquer.ui.v2` and, in a battle, the settlement saves, which read as missing), writes stay in a plain object (of the campaign page for a visit, of the frame itself for a battle), no cloud client loads. New persistent writes need no guard of their own as long as they go through `localStorage`; one that uses IndexedDB or another store does. Compare the player's saves from the parent page: inside the frame you read the copy, so they can look changed or missing when they are not.
- Do not expose secrets/client service keys or enable disabled telemetry without explicit auth/schema/storage/rate-limit contract. Maintain local fallback and visual sandbox isolation.

**Evidence:** `node --test tests/hardening.test.mjs tests/runtime-integrity.test.mjs`, save safety (`qa/save-safety-regression.cjs`), the boot script-load guard (`qa/script-load-guard-regression.cjs`: a page whose own script did not arrive never boots or saves) and schema/migration checks when relevant.
