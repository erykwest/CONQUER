# Campaign — strategic simulation

Own campaign entities, army movement between strategic locations and resolution/transfer of results. Validate current integration rather than assuming a campaign feature from an open PR is on main.

- [March / attack expedition](march/AGENTS.md)
- Abstract campaign siege (blockade, surrender, assault, occupy/sack): [docs/campaign.md](../../../../campaign.md), «Assedio di campagna (P2-c, #336)».
- Scripted opponent (`march/campaign-opponent.js`, one pure function, replaced by WORLD-07): [docs/campaign.md](../../../../campaign.md), «Avversario scriptato». Re-run its regression after any change to battle, siege or cost numbers.
- CAMPAL battle as a campaign resolver (`march/campaign-campal.js`, loaded in Node by `qa/campaign-campal-kit.cjs`): [docs/campaign.md](../../../../campaign.md), «Battaglia CAMPAL (P2-e, #338)». Test: `node qa/campaign-campal-regression.cjs`.
- Campaign page and settlement bridge (`march/campaign.html`: `campaign-view.js` pure rules and texts, `campaign-ui.js` only DOM, frame and the game kept in `sessionStorage`; `src/campaign-mode.js` is the game inside the campaign frame): [docs/campaign.md](../../../../campaign.md), «Vista e ponte (P2-f, #339)». The page owns the game; a visit or a battle is a fresh frame, adopted only if it ends well. Tests: `node qa/campaign-view-regression.cjs` and, with a server on the root, `node qa/campaign-browser.mjs`.

Consult the canonical campaign, multiplayer, feudal and roadmap decisions as applicable; use Military for combat and Engine/Persistence for durable state. Do not invent a second army identity or state ledger.
