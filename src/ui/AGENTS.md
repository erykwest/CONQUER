# UI boundary

- `game-api.js` is the adapter: UI reads `window.ConquerGame` snapshots/subscriptions and calls its commands. Keep gameplay mutations in the runtime; do not make a second economy, combat or save implementation in `shell.js`.
- Preserve legacy and opt-in UI behavior, translations in `i18n-it.js`, alert deduplication and DEV-only controls. Render input/loaded data as text unless explicitly validated and sanitized.
- `?ui=3` («Smalti», `smalti.js`, D-UI-SMALTI-261224) swaps only the frame: commands, inspector, management pages and alerts stay in `shell.js`. Its rules in `smalti.css` start with `#ui2 .sm`, or the `#ui2 button` reset of `theme.css` wins. `node qa/ui-smalti-regression.mjs`.
- Review [management panels](../../docs/management-panels.md) and the pertinent context decisions. Use `node qa/ui-alerts-regression.mjs`, `node qa/ui-combat-regression.mjs`, or the existing relevant panel/Builder browser and Node checks; verify actual interactions in the browser when changed.
