# Modulo `devlab` — Asset Lab e strumenti di sviluppo

> **Base:** `origin/main` `da80b8e0` (22/12/2026). Fotografia del codice presente, generata con il metodo descritto in [00-system-map.md](00-system-map.md#metodo-e-limiti): i numeri sono simboli distinti e sono limiti inferiori. ← [Mappa del sistema](00-system-map.md)

Gli strumenti di sviluppo che girano dentro le pagine del gioco: catalogo e audit dell'Asset Lab, palco degli asset, test dei cartelli stradali, pannelli DEV dell'audio, contatore FPS e laboratorio dei settori di bioma. Domini: Development › Asset Lab, Tools.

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
  class d_catalog["ConquerAssetCatalog"] {
    <<namespace>>
    +lab
    +engineReady
    +exportImage()
    +items
    +refresh()
    +… altri 7
  }
  class d_audit["ConquerAssetAudit"] {
    <<namespace>>
    +invalidate()
    +baseline()
    +catalog()
    +distance()
    +inspect()
    +… altri 3
  }
  class d_stage["ConquerAssetStage"] {
    <<namespace>>
    +capture()
    +renderer()
    +states()
    +variants()
  }
  class d_road["ConquerRoadSignTests"] {
    <<namespace>>
    +draw()
    +drawVehicles()
    +hit()
    +open()
    +tick()
    +… altri 9
  }
  class d_audio["Pannelli audio DEV"] {
    <<script>>
    +controlli DEV del mixer
  }
  class d_fps["dev-fps-counter.js"] {
    <<misto>>
    +draw
    +FpsCounter.stats()
  }
  class d_lab["lab/biome-sectors.js"] {
    <<script>>
    +RegionalBiomePreview
  }
  class ext_render["render"]
  <<modulo>> ext_render
  class ext_population["population"]
  <<modulo>> ext_population
  class ext_core["core"]
  <<modulo>> ext_core
  class ext_builder["builder"]
  <<modulo>> ext_builder
  d_catalog ..> ext_render : 12
  ext_render ..> d_road : 2
  d_catalog ..> ext_population : 14
  d_stage ..> ext_core : 9
  d_stage ..> ext_builder : 12
  style ext_render fill:#eeeeee,stroke:#888888,color:#333333
  style ext_population fill:#eeeeee,stroke:#888888,color:#333333
  style ext_core fill:#eeeeee,stroke:#888888,color:#333333
  style ext_builder fill:#eeeeee,stroke:#888888,color:#333333
```

## Box e file

| Box | File | Dimensione | Ruolo | Simboli esposti | Usati da altri moduli |
|---|---|---|---|---|---|
| `ConquerAssetCatalog` | [asset-catalog.js](../../src/asset-catalog.js) | 67 KB | Catalogo dei modelli e delle varianti per l'Asset Lab | 12 | 0 |
| `ConquerAssetAudit` | [asset-audit.js](../../src/asset-audit.js) | 23 KB | Audit dei render contro la baseline | 8 | 0 |
| `ConquerAssetStage` | [settlement-asset-stage.js](../../src/settlement-asset-stage.js) | 18 KB | Palco: una struttura da sola, in uno dei suoi stati, per le catture | 4 | 0 |
| `ConquerRoadSignTests` | [settlement-road-sign-tests.js](../../src/settlement-road-sign-tests.js) | 26 KB | Cartelli alle uscite del pozzo e lanci di test dei convogli | 15 | 5 |
| `Pannelli audio DEV` | [settlement-music-dev.js](../../src/settlement-music-dev.js)<br>[settlement-sound-dev.js](../../src/settlement-sound-dev.js) | 8 KB | Controlli DEV di musica e mixer | 0 | 0 |
| `dev-fps-counter.js` | [dev-fps-counter.js](../../src/dev-fps-counter.js) | 3 KB | Contatore dei frame disegnati | 2 | 0 |
| `lab/biome-sectors.js` | [lab/biome-sectors.js](../../lab/biome-sectors.js) | 9 KB | Fixture cartografica dei settori di bioma | 1 | 0 |

## Dipendenze in uscita (questo modulo usa)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`render`](module-render.md) | 22 | `draw`, `ConquerWorld3D`, `__drawConquerScene`, `CONQUER_ASSET_FILES`, `ConquerAnimalModels`, `ConquerScatterModel`, `ConquerWorld3D.active`, … |
| [`population`](module-population.md) | 18 | `navPerf`, `footTurn`, `militaryScale`, `ConquerAnimals`, `FOOT_VIEW_NAMES`, `withStandardWind`, `drawSoldierFigure`, … |
| [`core`](module-core.md) | 15 | `U`, `ctx`, `wrap`, `State`, `houseLevel`, `isWoodTower`, `ROOF_PITCHES`, … |
| [`builder`](module-builder.md) | 12 | `w2s`, `w2sRaw`, `cutawayEligible`, `urbanHouseFaces`, `structureCutaway`, `terrainElevation`, `urbanHouseGeometry`, … |
| [`economy`](module-economy.md) | 9 | `ConquerConvoys`, `ConquerCommerce`, `ConquerEconomy.GOODS`, `ConquerEconomy.state`, `ConquerVehicles.tick`, `ConquerWagons.drawWagon`, `ConquerVehicles.makePath`, … |
| [`combat`](module-combat.md) | 6 | `ConquerMounted2D`, `ConquerCombatRules`, `ConquerCombatAnim.pose`, `ConquerGore.LAB_VARIANTS`, `ConquerGore.drawLabSample`, `ConquerCombatAnim.drawFigure` |
| [`app`](module-app.md) | 5 | `ConquerMusic`, `ConquerSound`, `scheduleLocalSave`, `ConquerSoundBridge`, `ConquerSoundCatalog` |
| [`siege`](module-siege.md) | 4 | `ConquerSiege.mastio`, `ConquerSiegePreview`, `ConquerSiege.restore`, `ConquerSiege.integrity` |

## Dipendenze in entrata (usano questo modulo)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`ui`](module-ui.md) | 2 | `ConquerRoadSignTests.hit`, `ConquerRoadSignTests.open` |
| [`render`](module-render.md) | 2 | `ConquerRoadSignTests.draw`, `ConquerRoadSignTests.drawVehicles` |
| [`app`](module-app.md) | 1 | `ConquerRoadSignTests.tick` |

## Osservazioni

- **Superficie:** 42 simboli esposti, 5 usati da altri moduli. Gli altri servono dentro il modulo oppure sono letti in modi che l'analisi non vede: HTML, stringhe, QA.
- **Dipendenze in entrambe le direzioni** con `render` (22 in uscita, 2 in entrata), `app` (5 in uscita, 1 in entrata).
- **Il codice di test è raggiungibile dal gioco:** `settlement-render.js` chiama `ConquerRoadSignTests.draw`, il loop chiama `.tick`, l'input chiama `.hit` e `.open`.
- **Un ciclo a due:** `asset-catalog.js` e `asset-audit.js` si usano a vicenda. È l'unico ciclo tra file fuori da quello principale.
- **Il catalogo usa i pittori del gioco:** per mostrare i modelli, l'Asset Lab usa 14 simboli di `population` e 12 di `render`.
