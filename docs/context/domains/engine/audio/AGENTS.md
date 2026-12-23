# Audio

**Source routing:** `src/settlement-sound.js`, `src/settlement-sound-catalog.js`, `src/settlement-music.js`, `src/settlement-music-catalog.js`, `src/assets/sounds/`, `scripts/`. Verify live files and callers; these are entry points, not an exhaustive inventory.

**Read when relevant:** [sound-assets.md](../../../../sound-assets.md) · [sound-engine.md](../../../../sound-engine.md) · [seasonal-music.md](../../../../seasonal-music.md); search canonical status, decisions and backlog by the task's ID/module.

- Preserve licensing/attribution, existing sound IDs, loop and seasonal transition behavior. Keep the audio manager distinct from simulation authority.
- Follow generator inputs/output conventions; do not regenerate unrelated audio assets.

**Evidence:** `node qa/sound-regression.cjs`, `node qa/music-regression.cjs` and listening checks when audible behavior changes.
