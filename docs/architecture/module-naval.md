# Modulo `naval` — Navale

> **Base:** `origin/main` `da80b8e0` (22/12/2026). Fotografia del codice presente, generata con il metodo descritto in [00-system-map.md](00-system-map.md#metodo-e-limiti): i numeri sono simboli distinti e sono limiti inferiori. ← [Mappa del sistema](00-system-map.md)

Il mare: navi ed equipaggi, flotta di prova, battaglia navale, navigazione su griglia marina, moli e banchine, cantiere navale, pescatori. I convogli mercantili via mare stanno in [`economy`](module-economy.md). Dominio: Military › Naval warfare.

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
  class n_ships["Navi ed equipaggi"] {
    <<namespace>>
    +Ships.windHeading()
    +Ships.arms()
    +Ships.lower()
    +Ships.raise()
    +Ships.model()
    +… altri 27
  }
  class n_fleet["ConquerFleet"] {
    <<namespace>>
    +clearSelection()
    +draw()
    +drawFigures()
    +dynamicMeshes()
    +moorSelected()
    +… altri 21
  }
  class n_battle["ConquerNavalBattle"] {
    <<namespace>>
    +drawOverlay()
    +end()
    +active()
    +dress()
    +garrison()
    +… altri 6
  }
  class n_nav["ConquerSeaNav"] {
    <<namespace>>
    +build()
    +clearAt()
    +drive()
    +lengthOf()
    +need()
    +… altri 4
  }
  class n_ports["Moli e banchine"] {
    <<namespace>>
    +Pier.is()
    +Quay.is()
    +Pier.footprint()
    +Quay.faceWallOut()
    +Quay.footprint()
    +… altri 45
  }
  class n_yard["ConquerShipyard"] {
    <<namespace>>
    +canBuild()
    +daily()
    +demand()
    +drawShipwrights()
    +is()
    +… altri 22
  }
  class n_fish["ConquerFishers"] {
    <<namespace>>
    +isFisher()
    +lotMeshes()
    +netMeshes()
    +step()
    +syncBoats()
    +… altri 8
  }
  class ext_builder["builder"]
  <<modulo>> ext_builder
  class ext_render["render"]
  <<modulo>> ext_render
  class ext_core["core"]
  <<modulo>> ext_core
  class ext_ui["ui"]
  <<modulo>> ext_ui
  n_fleet ..> n_ports : 5
  n_fleet ..> n_fish : 4
  n_battle ..> ext_builder : 4
  ext_builder ..> n_ports : 15
  n_fleet ..> ext_render : 4
  ext_render ..> n_ports : 5
  n_battle ..> ext_core : 6
  ext_core ..> n_ports : 6
  n_yard ..> ext_ui : 1
  ext_ui ..> n_ports : 9
  style ext_builder fill:#eeeeee,stroke:#888888,color:#333333
  style ext_render fill:#eeeeee,stroke:#888888,color:#333333
  style ext_core fill:#eeeeee,stroke:#888888,color:#333333
  style ext_ui fill:#eeeeee,stroke:#888888,color:#333333
```

## Box e file

| Box | File | Dimensione | Ruolo | Simboli esposti | Usati da altri moduli |
|---|---|---|---|---|---|
| `Navi ed equipaggi` | [settlement-ship-crew.js](../../src/settlement-ship-crew.js)<br>[settlement-ships.js](../../src/settlement-ships.js) | 21 KB | Navi nel mondo (modelli Blender), marinai | 32 | 4 |
| `ConquerFleet` | [settlement-fleet.js](../../src/settlement-fleet.js) | 23 KB | Flotta di prova: ormeggi, partenze, rotte | 26 | 9 |
| `ConquerNavalBattle` | [settlement-naval-battle.js](../../src/settlement-naval-battle.js) | 15 KB | Battaglia tra due navi della flotta di prova | 11 | 0 |
| `ConquerSeaNav` | [settlement-sea-nav.js](../../src/settlement-sea-nav.js) | 9 KB | Griglia di navigazione marina | 9 | 0 |
| `Moli e banchine` | [settlement-pier.js](../../src/settlement-pier.js)<br>[settlement-quay.js](../../src/settlement-quay.js) | 32 KB | Moli in legno e banchine in pietra: piazzamento, ormeggi | 50 | 28 |
| `ConquerShipyard` | [settlement-shipyard.js](../../src/settlement-shipyard.js) | 13 KB | Cantiere navale (un molo con scalo) | 27 | 9 |
| `ConquerFishers` | [settlement-fishers.js](../../src/settlement-fishers.js) | 8 KB | Famiglie di pescatori e barche | 13 | 1 |

## Dipendenze in uscita (questo modulo usa)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`core`](module-core.md) | 17 | `U`, `ctx`, `dist`, `State`, `WORLD`, `costText`, `BUILD_MAX`, … |
| [`render`](module-render.md) | 14 | `draw`, `ConquerMesh3D`, `ConquerWorld3D`, `ConquerShipModels`, `ConquerScatterModel`, `ConquerShipyardModels`, `ConquerMesh3D.shadedHex`, … |
| [`builder`](module-builder.md) | 9 | `w2s`, `w2sRaw`, `viewDepthPoint`, `footprintPoints`, `terrainElevation`, `ConquerFire.flame`, `ConquerFire.smoke`, … |
| [`population`](module-population.md) | 7 | `villagerHair`, `ConquerWorkAnim`, `villagerLookKey`, `visualCycleFrac`, `worldPointVisible`, `drawSoldierFigureUnmasked`, `drawVillagerFigureUnmasked` |
| [`world`](module-world.md) | 4 | `seedRand`, `ConquerCoast.rockAt`, `environmentContains`, `pointSegmentDistance` |
| [`app`](module-app.md) | 3 | `saveLocal`, `requestSceneDraw`, `scheduleLocalSave` |
| [`combat`](module-combat.md) | 2 | `ConquerCombatAnim`, `ConquerCombat.alarmMode` |
| [`economy`](module-economy.md) | 1 | `ConquerSeaConvoys.step` |
| [`ui`](module-ui.md) | 1 | `renderFunctionPanel` |

## Dipendenze in entrata (usano questo modulo)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`builder`](module-builder.md) | 17 | `ConquerPier.is`, `ConquerQuay.is`, `ConquerPier.label`, `ConquerQuay.label`, `ConquerShips.arms`, `ConquerQuay.joined`, `ConquerPier.landing`, … |
| [`ui`](module-ui.md) | 14 | `ConquerPier`, `ConquerPier.is`, `ConquerQuay.is`, `ConquerPier.SPEC`, `ConquerQuay.make`, `ConquerQuay.SPEC`, `ConquerShipyard.is`, … |
| [`render`](module-render.md) | 10 | `ConquerPier.is`, `ConquerQuay.is`, `ConquerFleet.draw`, `ConquerPier.footprint`, `ConquerFleet.drawFigures`, `ConquerPier.addToBuilder`, `ConquerQuay.addToBuilder`, … |
| [`economy`](module-economy.md) | 8 | `ConquerFleet`, `ConquerSeaNav`, `ConquerShips.lower`, `ConquerShips.raise`, `ConquerShipyard.daily`, `ConquerShipyard.demand`, `ConquerFishers.isFisher`, … |
| [`combat`](module-combat.md) | 6 | `ConquerFleet.orderAt`, `ConquerFleet.selectAt`, `ConquerFleet.selectInBox`, `ConquerFleet.moorSelected`, `ConquerFleet.selectedShips`, `ConquerFleet.clearSelection` |
| [`core`](module-core.md) | 6 | `ConquerPier.is`, `ConquerQuay.is`, `ConquerPier.cost`, `ConquerQuay.cost`, `ConquerPier.buildDays`, `ConquerQuay.buildDays` |
| [`app`](module-app.md) | 5 | `ConquerPier.is`, `ConquerQuay.is`, `ConquerPier.validate`, `ConquerQuay.validate`, `ConquerQuay.faceWallOut` |
| [`population`](module-population.md) | 3 | `ConquerQuay.footprint`, `ConquerFishers.isFisher`, `ConquerShips.windHeading` |
| [`world`](module-world.md) | 2 | `ConquerPier.footprint`, `ConquerQuay.footprint` |

## Osservazioni

- **Superficie:** 168 simboli esposti, 51 usati da altri moduli. Gli altri servono dentro il modulo oppure sono letti in modi che l'analisi non vede: HTML, stringhe, QA.
- **Dipendenze in entrambe le direzioni** con `builder` (9 in uscita, 17 in entrata), `render` (14 in uscita, 10 in entrata), `core` (17 in uscita, 6 in entrata), `ui` (1 in uscita, 14 in entrata), `population` (7 in uscita, 3 in entrata), `economy` (1 in uscita, 8 in entrata), `combat` (2 in uscita, 6 in entrata), `app` (3 in uscita, 5 in entrata), `world` (4 in uscita, 2 in entrata).
- **Nel ciclo principale per via dei porti, non delle navi.** `core`, `app`, `world` e `builder` usano `ConquerQuay` e `ConquerPier`.
- Nessun altro modulo legge i simboli della battaglia navale e della navigazione marina. L'analisi però non vede agganci per stringa o per eventi.
