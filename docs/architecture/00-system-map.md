# CONQUER — Mappa del sistema

> **Base:** `origin/main` `da80b8e0` (22/12/2026). **Natura:** fotografia del codice presente, ricavata da un'analisi statica dei sorgenti; non è un contratto né una decisione. Per lo stato dei lavori valgono [STATUS](../context/STATUS.md) e [BACKLOG](../context/BACKLOG.md).

Questa è la vista d'insieme: 13 moduli logici (12 nel diagramma, `devlab` a parte) e le dipendenze dirette tra di loro. Il dettaglio di ogni modulo è nel suo file `module-*.md`, linkato dalla [tabella dei moduli](#moduli); i cicli, le classi sovraccariche e i duplicati sono in [audit-refactoring.md](audit-refactoring.md).

Il gioco è fatto di *classic script* caricati in ordine da `index.html` (188 tag `<script>`) che condividono un solo scope globale. Non ci sono cartelle per dominio: quasi tutto sta piatto in `src/`. I «moduli» qui sotto sono quindi raggruppamenti logici di file, allineati il più possibile alla [mappa dei domini](../context/domains/AGENTS.md).

## Come leggere il diagramma

- **A → B** significa che A usa simboli globali definiti da B (funzioni, costanti, oggetti o namespace `Conquer*`).
- **Il numero** sull'arco è la superficie usata: simboli distinti; per un namespace come `ConquerSiege` contano i membri usati (`ConquerSiege.gateClosed`, `ConquerSiege.mastio`…).
- `==>` spesso: 50 simboli o più. `-->`: da 30 a 49. `-.->` tratteggiato: l'arco più forte di un modulo che non ne ha nessuno sopra 30. Fa eccezione `core`, il fondo della pila: il suo arco più forte (14 simboli verso `builder`) non è disegnato perché rovescerebbe il layout, ma è nella matrice e nell'audit.
- **Archi rossi:** coppie in ciclo già visibili nel diagramma (`builder` ⇄ `render`, `builder` ⇄ `world`). Tutti i cicli sono nella [matrice](#matrice-completa).
- Gli archi sotto 30 simboli, salvo i tratteggiati descritti sopra, non sono disegnati ma sono tutti nella matrice. `devlab` (strumenti di sviluppo) resta fuori dal diagramma: dipende da 8 moduli, ma solo 5 simboli tornano verso di lui.
- **Tracciato:** il diagramma usa il layout ELK di Mermaid, che disegna le frecce come vettori ortogonali con gli angoli smussati. Un visualizzatore che non ha ELK disegna lo stesso grafo con il layout standard: curve smussate ma tratti obliqui, stessi nodi e stessi archi.

## Diagramma

```mermaid
---
config:
  layout: elk
  elk:
    nodePlacementStrategy: NETWORK_SIMPLEX
  flowchart:
    curve: rounded
---
flowchart TD
  render["render · Rendering 3D<br/>WebGL2, modelli, cutaway<br/>50 file"]
  ui["ui · Interfaccia<br/>pannelli, shell UI v2, Codex<br/>18 file"]
  app["app · Runtime<br/>loop, salvataggi, audio<br/>11 file"]
  combat["combat · Combattimento<br/>truppe, regole, accampamenti<br/>16 file"]
  formation["formation · Formazioni<br/>reggimenti, IA di battaglia<br/>6 file"]
  siege["siege · Assedio e difesa<br/>macchine, Circle, allarmi<br/>15 file"]
  naval["naval · Navale<br/>navi, flotta, porti<br/>9 file"]
  economy["economy · Economia e commercio<br/>risorse, tesoro, convogli<br/>18 file"]
  population["population · Popolazione<br/>abitanti, routine, figure<br/>23 file"]
  builder["builder · Costruzioni<br/>castello, piazzamento, città<br/>25 file"]
  world["world · Territorio<br/>terreno, acque, meteo<br/>15 file"]
  core["core · Stato condiviso<br/>State, costanti, utilità<br/>2 file"]

  render ==>|174| builder
  builder ==>|166| core
  ui ==>|115| core
  render ==>|80| core
  ui ==>|75| builder
  population ==>|58| builder
  population ==>|57| core
  render ==>|56| world
  combat ==>|54| population
  siege ==>|54| builder
  app ==>|53| core
  builder -->|47| render
  siege -->|46| core
  ui -->|44| economy
  app -->|41| builder
  render -->|41| population
  world -->|39| core
  builder -->|37| world
  world -->|35| builder
  combat -->|34| builder
  app -->|33| world
  combat -->|31| siege
  economy -.->|26| core
  naval -.->|17| core
  formation -.->|8| combat

  classDef engine fill:#eef2f7,stroke:#5b6b7f,color:#1d2733
  classDef domain fill:#f4efe4,stroke:#8a7a55,color:#2b2516
  classDef military fill:#f6ebeb,stroke:#9a5b5b,color:#2e1a1a
  classDef present fill:#e9f3ed,stroke:#557a62,color:#17261d
  class core,app engine
  class world,builder,population,economy domain
  class combat,formation,siege,naval military
  class render,ui present
  linkStyle 0,11,17,18 stroke:#c0392b
```

## Moduli

| Modulo | Cosa contiene (file principali) | Dominio in `docs/context/domains` | File | Codice |
|---|---|---|---|---|
| [`core`](module-core.md) | Stato di partita `State`, canvas, costanti di gioco, utilità condivise: [settlement-core.js](../../src/settlement-core.js), [settlement-util.js](../../src/settlement-util.js) | Engine › Simulation | 2 | 90 KB |
| [`app`](module-app.md) | Avvio, loop di simulazione, salvataggi, telemetria, audio: `settlement-app*.js`, `settlement-music*.js`, `settlement-sound*.js`, `settlement-cans.js`, `api/telemetry.js` | Engine › Simulation, Persistence, Audio | 11 | 97 KB |
| [`world`](module-world.md) | Generazione del territorio, idrografia, paesaggio regionale, costa, meteo: `settlement-world.js`, `settlement-hydrology.js`, `settlement-landscape.js`, `regional-*.js`; prototipo di campagna `march/` | World › Territory & regions, Campaign › March | 15 | 373 KB |
| [`builder`](module-builder.md) | Castello, mura, torri, porte, piazzamento, terraforming, città, fuoco e crolli: `settlement-castle*.js`, `settlement-placement.js`, `settlement-urban.js`, `settlement-structure-commands.js` | Settlement › Builder | 25 | 599 KB |
| [`population`](module-population.md) | Abitanti, routine, navigazione pedonale, figure, guardaroba, animali, eventi civici; prototipo `crime/` | Settlement › Population, Governance › Crime | 23 | 430 KB |
| [`economy`](module-economy.md) | Economia, magazzini, industrie, campi, tesoro, chiesa, gilda; commercio, convogli, diplomazia | Settlement › Economy, Job manager; World › Trade, Diplomacy | 18 | 283 KB |
| [`combat`](module-combat.md) | Motore di combattimento, regole, animazione e resa delle truppe, riserva soldati, minacce, accampamenti: `settlement-combat*.js`, `settlement-soldiers.js`, `unit-store.js`, `spatial-grid.js`, `settlement-camp.js` | Military › Combat, Camp | 16 | 471 KB |
| [`formation`](module-formation.md) | Reggimenti in formazione, IA e comandante di battaglia: `src/combat-formation/*`, `dev-campal-battle.js` | Military › Formations | 6 | 152 KB |
| [`siege`](module-siege.md) | Assedio, assalto, macchine d'assedio, controllo difensivo Circle, pattuglie, campane d'allarme, infermeria: `settlement-siege*.js`, `settlement-circle.js`, `src/circle/*.mjs` | Military › Siege, Circle | 15 | 236 KB |
| [`naval`](module-naval.md) | Navi, equipaggi, flotta, battaglia navale, rotte marine, moli, banchine, cantiere, pesca | Military › Naval warfare | 9 | 121 KB |
| [`render`](module-render.md) | Orchestratore del frame, mondo WebGL2, modelli 3D per famiglia, LOD, luce, cutaway, palette: `settlement-render.js`, `settlement-world3d.js`, `settlement-*3d.js`, `src/assets/*` | Engine › Rendering | 50 | 655 KB + 9,8 MB di dati modello |
| [`ui`](module-ui.md) | Shell UI v2 e game API, pannelli, input, calendario, minimappa, stanze, Codex e Wiki: `src/ui/*`, `settlement-panels.js`, `settlement-app-input.js` | Interface | 18 | 709 KB (319 KB sono testi Codex) |
| [`devlab`](module-devlab.md) | Asset Lab e strumenti di sviluppo: `asset-catalog.js`, `asset-audit.js`, `settlement-asset-stage.js`, `settlement-road-sign-tests.js`, `*-dev.js`, `dev-fps-counter.js` | Development › Asset Lab, Tools | 8 | 153 KB |

In tutto 216 file analizzati: 191 di codice e 25 file di dati modello in `src/assets/`. Gli elenchi completi dei file stanno nei rispettivi `module-*.md`.

**Dove la mappa si discosta dai domini documentati:**

- **Commercio e diplomazia** (`settlement-commerce.js`, `-convoys.js`, `-sea-convoys.js`, `-diplomacy.js`): i documenti di dominio li mettono in World › Trade e Diplomacy. Qui stanno in `economy`, perché nel codice usano 11 simboli dell'economia dell'insediamento e solo 3 del territorio. Il confine interno si vede in `module-economy.md`.
- **Pathfinding:** Engine › Pathfinding elenca `settlement-population-navigation.js`, `-crossings.js`, `-slopeways.js`, `-sea-nav.js` e `spatial-grid.js`. Nel codice non esiste uno strato di navigazione a sé: ogni file vive nel modulo che lo usa (`population`, `builder`, `naval`, `combat`).
- **Audio** sta in `app`: sono 5 file, chiamati quasi solo dal loop (attraverso `ConquerSoundBridge`) e dal combattimento (`ConquerSound`).
- **`settlement-lod.js`** è elencato in Interface › Map; qui sta in `render`, perché è un livello di dettaglio della sola presentazione.

## Matrice completa

Righe = chi usa, colonne = chi definisce. Valori in grassetto: 50 simboli o più. `·` = nessun simbolo.

| da ↓ / a → | `core` | `app` | `world` | `builder` | `population` | `economy` | `combat` | `formation` | `siege` | `naval` | `render` | `ui` | `devlab` |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `core` | — | 1 | 3 | 14 | 3 | 10 | · | · | 1 | 6 | 7 | 2 | · |
| `app` | **53** | — | 33 | 41 | 6 | 18 | 6 | 4 | 9 | 5 | 3 | 18 | 1 |
| `world` | 39 | 4 | — | 35 | 6 | 5 | 1 | · | · | 2 | 6 | 1 | · |
| `builder` | **166** | 15 | 37 | — | 29 | 12 | 8 | · | 18 | 17 | 47 | 2 | · |
| `population` | **57** | · | 11 | **58** | — | 14 | 8 | · | 8 | 3 | 24 | 2 | · |
| `economy` | 26 | 4 | 16 | 25 | 20 | — | 8 | · | 4 | 8 | 5 | 5 | · |
| `combat` | 26 | 10 | 7 | 34 | **54** | 9 | — | 9 | 31 | 6 | 19 | 6 | · |
| `formation` | 3 | · | · | 5 | 6 | · | 8 | — | 1 | · | 1 | · | · |
| `siege` | 46 | 4 | 2 | **54** | 11 | 2 | 10 | · | — | · | 19 | 2 | · |
| `naval` | 17 | 3 | 4 | 9 | 7 | 1 | 2 | · | · | — | 14 | 1 | · |
| `render` | **80** | 4 | **56** | **174** | 41 | 18 | 8 | · | 6 | 10 | — | 3 | 2 |
| `ui` | **115** | 19 | 28 | **75** | 7 | 44 | 12 | · | 19 | 14 | 15 | — | 2 |
| `devlab` | 15 | 5 | · | 12 | 18 | 9 | 6 | · | 4 | · | 22 | · | — |

## Cosa si vede già da qui

Il dettaglio e le proposte sono in [audit-refactoring.md](audit-refactoring.md).

- **Un solo grande ciclo.** 130 dei 191 file di codice formano un'unica componente fortemente connessa: da ognuno si può tornare a ognuno. Fra i 13 moduli (`devlab` compreso), 70 coppie sono collegate e 54 lo sono in entrambe le direzioni.
- **`core` è quasi un pozzo:** riceve 643 simboli e ne usa 47. Ma raggiunge comunque `builder` (14: `footprintPoints`, `rectDims`, `isCastlePart`…) ed `economy` (10).
- **`builder` è il secondo perno:** riceve 536 simboli. La proiezione del mondo (`w2s`, `w2sRaw`, `terrainElevation`, in `settlement-castle.js`) e la geometria delle strutture servono a render, popolazione, assedio e interfaccia.
- **I consumatori più larghi sono `render` (402 simboli in uscita), `builder` (351) e `ui` (350).** `builder` è quindi insieme il fornitore più grande e il secondo consumatore: è il nodo che tiene insieme il ciclo. `render` legge direttamente la geometria del builder (174) invece di ricevere dati già pronti.
- **`formation` è il modulo più isolato** (13 simboli in entrata, 24 in uscita). Tutti gli scambi con il combattimento passano da un solo adattatore, `formation-game.js`, e il motore riceve terreno e collisioni da un adattatore `world` iniettato ([API](../combat-formation/API.md)). L'audit lo propone come schema per gli altri moduli.

## Punti di ingresso

| Pagina | Script | Ruolo |
|---|---|---|
| [index.html](../../index.html) | 188 | Il gioco: Builder, simulazione, battaglia, assedio |
| [camp/index.html](../../camp/index.html) | 81 | Accampamenti e riserva, sottoinsieme del gioco (`<base href="../">`) |
| [figures-lab.html](../../figures-lab.html) | 49 | Asset Lab: catalogo e audit dei modelli |
| [march/index.html](../../march/index.html) | 2 | Prototipo MARCH con motore proprio (`march/engine.js`) |
| [march/campaign.html](../../march/campaign.html) | 6 | Campagna (#339, 24/12/2026, PR #385): mappa strategica; insediamento e battaglie sono `index.html?campaign=settlement\|battle` in una cornice |
| [crime/index.html](../../crime/index.html) | 2 | Prototipo CRIME con motore proprio (`crime/engine.js`) |
| [wiki/index.html](../../wiki/index.html) | 4 | Codex Wiki |
| [CONQUER_WORLD_LAB.html](../../CONQUER_WORLD_LAB.html), [lab/biome-sectors.html](../../lab/biome-sectors.html) | 3, 1 | Laboratori del territorio regionale |
| [api/telemetry.js](../../api/telemetry.js) | — | Funzione serverless Vercel; schema dati in [supabase/schema.sql](../../supabase/schema.sql) |

Fuori dal runtime: `qa/` (343 file di regressione e benchmark), `tests/` (3), `tools/` (43, compresi gli script Blender), `scripts/` (4), `content/` (189, contenuti Codex), `docs/` (119) e 30 workflow in `.github/workflows/`.

## Metodo e limiti

- **Analisi:** ogni file `.js`/`.mjs` di `src/`, `camp/`, `march/`, `crime/`, `api/` e `lab/` è letto con il parser acorn. Contano come definiti da un file le sue dichiarazioni di primo livello (che in un classic script diventano globali) e le assegnazioni a `window.X` e `globalThis.X`, anche attraverso un alias (`const W = typeof window !== 'undefined' ? window : globalThis`, o il parametro `root` di una IIFE). Contano come usati i nomi liberi e gli accessi `window.X`.
- **Risoluzione per pagina:** un uso vale solo se chi definisce è caricato nella stessa pagina HTML di chi usa; se più file definiscono lo stesso nome, vince il primo nell'ordine di caricamento. Gli `import` e gli `import()` dei moduli ES sono contati come archi.
- **Cosa sfugge**, quindi i numeri sono limiti inferiori:
  - gli accessi indiretti: `window[name]`, la dispatch per stringa (`setTool('road')`), gli eventi DOM e i messaggi ai worker;
  - i campi di `State`: conta come un solo simbolo;
  - un nome globale che lo stesso file ridichiara localmente da qualche parte: viene scartato.
- **File non caricati da nessuna pagina:**
  - `march/campaign-engine.js` e `campaign-scenarios.js`, usati solo da `qa/campaign-regression.cjs` (dal 24/12/2026, #339, li carica `march/campaign.html`);
  - `settlement-cans.js`, usato solo da `qa/cans-regression.cjs`;
  - `gpu-visibility.js`, prototipo GPU usato dai probe in `qa/perf/`;
  - `figure-tile-worker.js`, worker avviato da `settlement-world3d.js`;
  - `src/circle/*.mjs`, caricati con `import()` da `settlement-circle.js`;
  - `src/ui/alerts.js`, `alert-watchers.js` e `i18n-it.js`, importati da `ui/shell.js`.

## File di questa documentazione

| File | Contenuto |
|---|---|
| `00-system-map.md` | Questa pagina |
| [module-core.md](module-core.md), [module-app.md](module-app.md), [module-world.md](module-world.md), [module-builder.md](module-builder.md), [module-population.md](module-population.md), [module-economy.md](module-economy.md), [module-combat.md](module-combat.md), [module-formation.md](module-formation.md), [module-siege.md](module-siege.md), [module-naval.md](module-naval.md), [module-render.md](module-render.md), [module-ui.md](module-ui.md), [module-devlab.md](module-devlab.md) | Un file per modulo: un diagramma delle classi con i namespace e le funzioni chiave, più le dipendenze in entrata e in uscita |
| [audit-refactoring.md](audit-refactoring.md) | Cicli, file con troppe responsabilità, duplicati e un piano di riordino a passi |
