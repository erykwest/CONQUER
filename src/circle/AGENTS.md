# CIRCLE defense topology

- Read `defensive-topology.mjs`, `defensive-compartments.mjs`, `defensive-control.mjs` or `defensive-logistics.mjs` as appropriate; integration lives in `../settlement-circle.js` and the siege runtime.
- Keep the topology/control core deterministic and independent of browser, DOM and settlement globals. A raster approximation is not a replacement for collision, gate pathfinding, structural HP or combat territory control.
- Preserve adapter boundaries; search the canonical [pyramid](../../docs/context/README.md) for CIRCLE, compartment, siege and logistics decisions. Run relevant `node --test qa/circle-*.test.mjs` from root and integration checks when behavior crosses into siege.
