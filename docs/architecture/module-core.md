# Modulo `core` — Stato condiviso

> **Base:** `origin/main` `da80b8e0` (22/12/2026). Fotografia del codice presente, generata con il metodo descritto in [00-system-map.md](00-system-map.md#metodo-e-limiti): i numeri sono simboli distinti e sono limiti inferiori. ← [Mappa del sistema](00-system-map.md)

Il fondo della pila: `State` (la partita in memoria), il canvas, le costanti di gioco, il catalogo dei tipi di struttura con le loro varianti, i costi di costruzione e le palette. Sta quasi tutto in un solo file, [settlement-core.js](../../src/settlement-core.js), che dichiara 291 simboli globali. Dominio: Engine › Simulation.

## Diagramma

Ogni box è un namespace `Conquer*` (un oggetto esposto su `window`) oppure un gruppo di funzioni globali di primo livello: nel codice non ci sono classi JavaScript vere. In ogni box compaiono i membri più usati fuori dal box. I box `«modulo»` sono altri moduli: la freccia va da chi usa a chi è usato, e il numero conta i simboli distinti.

Per leggibilità il diagramma mostra al massimo 8 legami interni, da 3 simboli in su, e verso ogni modulo esterno solo il box più coinvolto per verso. Il numero su una freccia verso un modulo esterno conta i simboli tra quel solo box e quel modulo; il totale del modulo è nelle tabelle. Quando nessun membro di un box è usato fuori dal box, i membri mostrati sono semplicemente i primi in ordine alfabetico.

```mermaid
---
config:
  layout: elk
  elk:
    nodePlacementStrategy: NETWORK_SIMPLEX
  class:
    hideEmptyMembersBox: true
  flowchart:
    curve: rounded
---
classDiagram
  direction TB
  class core_state["Stato e costanti"] {
    <<globali>>
    +State
    +WORLD
    +U
    +BUILD_MAX
    +BUILD_MIN
    +… altri 19
  }
  class core_canvas["Canvas e scena"] {
    <<globali>>
    +ctx
    +invalidateSceneCache()
    +wrap
    +canvas
    +withRenderContext()
    +… altri 11
  }
  class core_env["Calcolo e ambiente"] {
    <<globali>>
    +dist()
    +clamp()
    +isSnowGround()
    +pointRadius()
    +foliageLook()
    +… altri 7
  }
  class core_build["Cantiere e costi"] {
    <<globali>>
    +underConstruction()
    +costText()
    +constructionProgress()
    +structureUpgradeSnapshot()
    +beginStructureUpgrade()
    +… altri 20
  }
  class core_palette["Palette e materiali"] {
    <<globali>>
    +masonryMaterial()
    +REIGN_COLOR_1
    +VILLAGER_SKIN
    +REIGN_COLOR_2
    +visualPaletteColor()
    +… altri 17
  }
  class core_catalog["Catalogo strutture e varianti"] {
    <<globali>>
    +houseLevel()
    +isWoodTower()
    +structureLevel()
    +civicLevel()
    +towerTier()
    +towerRoofStyle()
    +… altri 184
  }
  class core_util["ConquerUtil"] {
    <<namespace>>
    +hash()
    +smoothstep()
    +rng()
  }
  class ext_builder["builder"]
  <<modulo>> ext_builder
  class ext_ui["ui"]
  <<modulo>> ext_ui
  class ext_render["render"]
  <<modulo>> ext_render
  class ext_population["population"]
  <<modulo>> ext_population
  core_catalog ..> ext_builder : 14
  ext_builder ..> core_catalog : 116
  core_catalog ..> ext_ui : 2
  ext_ui ..> core_catalog : 71
  core_catalog ..> ext_render : 7
  ext_render ..> core_catalog : 45
  core_catalog ..> ext_population : 3
  ext_population ..> core_catalog : 27
  style ext_builder fill:#eeeeee,stroke:#888888,color:#333333
  style ext_ui fill:#eeeeee,stroke:#888888,color:#333333
  style ext_render fill:#eeeeee,stroke:#888888,color:#333333
  style ext_population fill:#eeeeee,stroke:#888888,color:#333333
```

## Box e file

| Box | File | Dimensione | Ruolo | Simboli esposti | Usati da altri moduli |
|---|---|---|---|---|---|
| `Stato e costanti` | [settlement-core.js](../../src/settlement-core.js) (parte) | 89 KB | Lo stato della partita (`State`), le dimensioni del mondo, i tipi e i biomi | 24 | 22 |
| `Canvas e scena` | [settlement-core.js](../../src/settlement-core.js) (parte) | 89 KB | Canvas principale e meteo, contesto di disegno, segnale di scena cambiata | 16 | 16 |
| `Calcolo e ambiente` | [settlement-core.js](../../src/settlement-core.js) (parte) | 89 KB | Distanze, clamp, ore di luce, neve e fogliame | 12 | 12 |
| `Cantiere e costi` | [settlement-core.js](../../src/settlement-core.js) (parte) | 89 KB | Costi, pagamenti, avanzamento dei cantieri e degli ampliamenti | 25 | 23 |
| `Palette e materiali` | [settlement-core.js](../../src/settlement-core.js) (parte) | 89 KB | Colori del regno, della pelle, delle classi sociali; materiali delle murature | 22 | 22 |
| `Catalogo strutture e varianti` | [settlement-core.js](../../src/settlement-core.js) | 89 KB | Predicati e parametri di torri, porte, mura, case, edifici civici e mastio; varianti e funzioni delle stanze | 190 | 147 |
| `ConquerUtil` | [settlement-util.js](../../src/settlement-util.js) | 1 KB | Tre funzioni pure caricate per prime da ogni pagina e da ogni test | 3 | 3 |

**(parte)** vuol dire che il file è diviso tra più box in base al nome dei simboli che definisce. Quando quel file usa altri moduli, l'uso è attribuito al suo box principale.

## Dipendenze in uscita (questo modulo usa)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`builder`](module-builder.md) | 14 | `rectDims`, `isCastlePart`, `isCivicAnnex`, `footprintPoints`, `rectWorldPoints`, `circleWorldPoints`, `wallSlopeSections`, … |
| [`economy`](module-economy.md) | 10 | `ConquerEconomy.state`, `ConquerIndustries.is`, `ConquerEconomy.canBuild`, `ConquerEconomy.spendBuild`, `ConquerEconomy.refundBuild`, `ConquerIndustries.definition`, `ConquerEconomy.availableBuilderIds`, … |
| [`render`](module-render.md) | 7 | `draw`, `ConquerEvents3D.is`, `ConquerEvents3D.cost`, `ConquerWorld3D.active`, `ConquerWorld3D.status`, `ConquerEvents3D.buildDays`, `ConquerStoneColor.masonry` |
| [`naval`](module-naval.md) | 6 | `ConquerPier.is`, `ConquerQuay.is`, `ConquerPier.cost`, `ConquerQuay.cost`, `ConquerPier.buildDays`, `ConquerQuay.buildDays` |
| [`population`](module-population.md) | 3 | `peasantHash`, `constructionWorkerPath`, `towerInnerRoofGeometry` |
| [`world`](module-world.md) | 3 | `roadList`, `currentWeather`, `__CONQUER_REGIONAL_DEMO__` |
| [`ui`](module-ui.md) | 2 | `renderUI`, `calendarDateFromDay` |
| [`app`](module-app.md) | 1 | `markDirty` |
| [`siege`](module-siege.md) | 1 | `ConquerSiege.capacity` |

## Dipendenze in entrata (usano questo modulo)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`builder`](module-builder.md) | 166 | `U`, `ctx`, `uid`, `dist`, `wrap`, `clamp`, `ISO_X`, … |
| [`ui`](module-ui.md) | 115 | `uid`, `dist`, `wrap`, `clamp`, `State`, `TYPES`, `WORLD`, … |
| [`render`](module-render.md) | 80 | `U`, `ctx`, `dist`, `wrap`, `clamp`, `ISO_Z`, `State`, … |
| [`population`](module-population.md) | 57 | `U`, `ctx`, `dist`, `wrap`, `clamp`, `State`, `WORLD`, … |
| [`app`](module-app.md) | 53 | `uid`, `dist`, `clamp`, `State`, `BIOMES`, `canvas`, `wallTier`, … |
| [`siege`](module-siege.md) | 46 | `ctx`, `uid`, `State`, `TYPES`, `isCivic`, `resIcon`, `isKeepW4`, … |
| [`world`](module-world.md) | 39 | `U`, `ctx`, `uid`, `dist`, `GRID`, `wrap`, `clamp`, … |
| [`combat`](module-combat.md) | 26 | `U`, `ctx`, `uid`, `dist`, `wrap`, `clamp`, `State`, … |
| [`economy`](module-economy.md) | 26 | `U`, `ctx`, `dist`, `wrap`, `clamp`, `State`, `WORLD`, … |
| [`naval`](module-naval.md) | 17 | `U`, `ctx`, `dist`, `State`, `WORLD`, `costText`, `BUILD_MAX`, … |
| [`devlab`](module-devlab.md) | 15 | `U`, `ctx`, `wrap`, `State`, `houseLevel`, `isWoodTower`, `ROOF_PITCHES`, … |
| [`formation`](module-formation.md) | 3 | `wrap`, `State`, `invalidateSceneCache` |

## Osservazioni

- **Superficie:** 292 simboli esposti, 245 usati da altri moduli. Gli altri servono dentro il modulo oppure sono letti in modi che l'analisi non vede: HTML, stringhe, QA.
- **Dipendenze in entrambe le direzioni** con `builder` (14 in uscita, 166 in entrata), `ui` (2 in uscita, 115 in entrata), `render` (7 in uscita, 80 in entrata), `population` (3 in uscita, 57 in entrata), `app` (1 in uscita, 53 in entrata), `siege` (1 in uscita, 46 in entrata), `world` (3 in uscita, 39 in entrata), `economy` (10 in uscita, 26 in entrata), `naval` (6 in uscita, 17 in entrata).
- **Sei responsabilità, un file.** Stato, canvas, calcolo, costi, palette e catalogo delle strutture vivono tutti in `settlement-core.js` (89 KB, 291 globali). Qui i box lo dividono per nome dei simboli: nel codice non c'è nessun confine.
- **Letture dirette ovunque:** `State` è letto da 129 file, `underConstruction` da 75, `ctx` da 39.
- **Non è del tutto in fondo alla pila:** il catalogo usa 14 simboli di `builder` (`footprintPoints`, `rectDims`, `isCastlePart`, `normalizeFunctions`, `ConquerCrossings.DRAWBRIDGE_COST`…), 10 di `economy` e 6 di `naval`.
