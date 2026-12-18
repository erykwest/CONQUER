# Interface — player-facing presentation

Own presentation, input and command adapters, not game state or simulation. Verify live legacy/opt-in UI flags and current product design before changing user-facing contracts.

- [Builder UI](builder-ui/AGENTS.md)
- [Manager UI](manager-ui/AGENTS.md)
- [Maps and controls](map/AGENTS.md)
- [Codex / Wiki](codex/AGENTS.md)

Game commands route to the owning domain; UI reads snapshots/subscriptions instead of duplicating authoritative state. Never make user-loaded text unsafe.
