# Performance experiments

- Compare the same seed, unit count, camera, fog, renderer, scenario and measurement window; report environment, repetitions and metrics, not just a peak FPS.
- Start with `troopbench.cjs`, `func-ab.cjs`, `pixel-ab.cjs`, `troop-ab.cjs` or the appropriate probe. Read actual arguments and current performance decisions before running.
- Keep diagnostics outside the gameplay path unless the change is explicitly approved. Pair performance evidence with functional/pixel equivalence where applicable; no browser performance claim from Node-only timing.
