# Engine — reusable technical contracts

Own cross-cutting infrastructure and deterministic primitives; gameplay semantics remain in their product domain. Avoid adding framework changes or alternate engines for a local task.

- [Simulation runtime](simulation/AGENTS.md)
- [Rendering & visual assets](rendering/AGENTS.md)
- [Pathfinding and geometry](pathfinding/AGENTS.md)
- [Persistence and API](persistence/AGENTS.md)
- [Audio](audio/AGENTS.md)

Check snapshot/save contracts, seeded randomness, cache invalidation, tick order and runtime load order before changing shared code.
