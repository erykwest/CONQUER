# Modulo `siege` — Assedio e difesa

> **Base:** `origin/main` `da80b8e0` (22/12/2026). Fotografia del codice presente, generata con il metodo descritto in [00-system-map.md](00-system-map.md#metodo-e-limiti): i numeri sono simboli distinti e sono limiti inferiori. ← [Mappa del sistema](00-system-map.md)

La difesa del castello e l'assedio: dominio dell'assedio (mastio, rifugi, porte, armerie, cisterna), coreografia d'assalto e macchine d'assedio, controllo difensivo per settori (Circle), pattuglie sulle mura, campane d'allarme, infermeria. Domini: Military › Siege, Circle.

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
  class s_core["ConquerSiege"] {
    <<namespace>>
    +mastio()
    +allowed()
    +doorStage()
    +gateClosed()
    +integrity()
    +restore()
    +… altri 72
  }
  class s_assault["Assalto e macchine"] {
    <<namespace>>
    +Trebuchets.add()
    +Trebuchets.clear()
    +SiegeEngines3D.CYCLE
    +Trebuchets.draw()
    +Earthworks.start()
    +… altri 37
  }
  class s_preview["ConquerSiegePreview"] {
    <<namespace>>
    +assetMesh()
    +at()
    +gallery()
    +GALLERY
    +galleryPhases()
    +… altri 6
  }
  class s_circle["ConquerCircle"] {
    <<namespace>>
    +invalidate()
    +updateControl()
    +invalidateControl()
    +sectorAt()
    +controlState()
    +… altri 10
  }
  class s_circle_mjs["circle/*.mjs"] {
    <<modulo ES>>
    +topologia, controllo, logistica
  }
  class s_defense["Pattuglie e allarmi"] {
    <<namespace>>
    +WallPatrols.summary()
    +AlarmBells.towerBell()
    +WallPatrols.adjust()
    +AlarmBells.bells()
    +WallPatrols.bindPanel()
    +… altri 39
  }
  class s_infirmary["ConquerInfirmary"] {
    <<namespace>>
    +care()
    +slotLegend()
    +tick()
    +BEDS_PER_UNIT
    +bedsFor()
    +… altri 10
  }
  class ext_builder["builder"]
  <<modulo>> ext_builder
  class ext_core["core"]
  <<modulo>> ext_core
  class ext_combat["combat"]
  <<modulo>> ext_combat
  class ext_render["render"]
  <<modulo>> ext_render
  s_core ..> s_circle : 5
  s_circle ..> s_core : 4
  s_core ..> ext_builder : 41
  ext_builder ..> s_core : 14
  s_core ..> ext_core : 33
  ext_core ..> s_core : 1
  s_core ..> ext_combat : 6
  ext_combat ..> s_core : 14
  s_core ..> ext_render : 11
  ext_render ..> s_core : 4
  s_circle ..> s_circle_mjs : import()
  style ext_builder fill:#eeeeee,stroke:#888888,color:#333333
  style ext_core fill:#eeeeee,stroke:#888888,color:#333333
  style ext_combat fill:#eeeeee,stroke:#888888,color:#333333
  style ext_render fill:#eeeeee,stroke:#888888,color:#333333
```

## Box e file

| Box | File | Dimensione | Ruolo | Simboli esposti | Usati da altri moduli |
|---|---|---|---|---|---|
| `ConquerSiege` | [settlement-siege.js](../../src/settlement-siege.js) | 82 KB | Dominio dell'assedio: mastio, rifugi, capienze, porte, attacchi alle strutture | 78 | 33 |
| `Assalto e macchine` | [settlement-earthworks.js](../../src/settlement-earthworks.js)<br>[settlement-siege-assault.js](../../src/settlement-siege-assault.js)<br>[settlement-siege-engines3d.js](../../src/settlement-siege-engines3d.js)<br>[settlement-tower-weapons.js](../../src/settlement-tower-weapons.js)<br>[settlement-trebuchets.js](../../src/settlement-trebuchets.js) | 46 KB | Coreografia d'assalto, macchine 3D, trabucchi nemici, terrapieni, armi sulle torri | 42 | 6 |
| `ConquerSiegePreview` | [settlement-siege-preview.js](../../src/settlement-siege-preview.js) | 34 KB | Anteprima DEV dell'assalto nel gioco vero | 11 | 0 |
| `ConquerCircle` | [settlement-circle.js](../../src/settlement-circle.js) | 19 KB | Adattatore Circle: stato condiviso verso gli algoritmi in `circle/` | 15 | 8 |
| `circle/*.mjs` | [circle/defensive-compartments.mjs](../../src/circle/defensive-compartments.mjs)<br>[circle/defensive-control.mjs](../../src/circle/defensive-control.mjs)<br>[circle/defensive-logistics.mjs](../../src/circle/defensive-logistics.mjs)<br>[circle/defensive-topology.mjs](../../src/circle/defensive-topology.mjs) | 26 KB | Topologia dei settori, controllo, compartimenti, logistica: moduli ES puri | 0 | 0 |
| `Pattuglie e allarmi` | [settlement-alarm-bells.js](../../src/settlement-alarm-bells.js)<br>[settlement-wall-patrols.js](../../src/settlement-wall-patrols.js) | 21 KB | Pattuglie per giro di mura, propagazione dell'allarme tra le campane | 44 | 14 |
| `ConquerInfirmary` | [settlement-infirmary.js](../../src/settlement-infirmary.js) | 7 KB | Infermeria nelle sezioni costruite | 15 | 2 |

## Dipendenze in uscita (questo modulo usa)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`builder`](module-builder.md) | 54 | `w2s`, `w2sRaw`, `rectDims`, `wallGroundAt`, `BARTIZAN_REACH`, `BARTIZAN_SLOTS`, `towerBartizans`, … |
| [`core`](module-core.md) | 46 | `ctx`, `uid`, `State`, `TYPES`, `isCivic`, `resIcon`, `isKeepW4`, … |
| [`render`](module-render.md) | 19 | `draw`, `towerFloorZ`, `towerSlitFace`, `ConquerWorld3D`, `towerDoorSpecs`, `towerWindowRows`, `ConquerSiegeModel`, … |
| [`population`](module-population.md) | 11 | `nightFactor`, `peasantHash`, `houseResidents`, `peasantVisualDay`, `drawSoldierFigure`, `worldPointVisible`, `drawCastleSoldiers`, … |
| [`combat`](module-combat.md) | 10 | `ConquerCombat`, `ConquerSoldiers`, `ConquerCombatRules`, `ConquerCombat.enemy`, `ConquerCombat.units`, `ConquerSoldiers.tick`, `ConquerCombat.alarmMode`, … |
| [`app`](module-app.md) | 4 | `markDirty`, `requestSceneDraw`, `scheduleLocalSave`, `selectedStructure` |
| [`world`](module-world.md) | 2 | `gatePassageInfo`, `pointSegmentDistance` |
| [`economy`](module-economy.md) | 2 | `ConquerEconomy.state`, `ConquerEconomy.population` |
| [`ui`](module-ui.md) | 2 | `renderUI`, `renderFunctionPanel` |

## Dipendenze in entrata (usano questo modulo)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`combat`](module-combat.md) | 31 | `ConquerSiege`, `ConquerWallPatrols`, `ConquerSiege.mastio`, `ConquerSiege.allowed`, `ConquerAlarmBells.HOP`, `ConquerSiege.armories`, `ConquerSiege.capacity`, … |
| [`ui`](module-ui.md) | 19 | `ConquerCircle`, `ConquerSiege.mastio`, `ConquerSiege.allowed`, `ConquerSiege.restore`, `ConquerSiege.transfer`, `ConquerSiege.bindPanel`, `ConquerSiege.doorStage`, … |
| [`builder`](module-builder.md) | 18 | `ConquerSiege.bays`, `ConquerSiege.allowed`, `ConquerSiege.doorStage`, `ConquerSiege.integrity`, `ConquerSiege.gateClosed`, `ConquerSiege.archerSlots`, `ConquerSiege.assignMastio`, … |
| [`app`](module-app.md) | 9 | `ConquerSiege.tick`, `ConquerSiege.restore`, `ConquerTrebuchets.tick`, `ConquerCircle.invalidate`, `ConquerSiege.sanitizeRooms`, `ConquerCircle.updateControl`, `ConquerSiege.needsAnimation`, … |
| [`population`](module-population.md) | 8 | `ConquerSiege.mastio`, `ConquerSiege.shelters`, `ConquerSiege.gateClosed`, `ConquerWallPatrols.draw`, `ConquerCircle.invalidate`, `ConquerSiege.rubbleBlocks`, `ConquerSiege.shelterCapacity`, … |
| [`render`](module-render.md) | 6 | `ConquerTrebuchets`, `ConquerSiege.doorAsset`, `ConquerSiege.doorStage`, `ConquerTrebuchets.draw`, `ConquerSiege.archerSlots`, `ConquerSiege.drawOverlay` |
| [`devlab`](module-devlab.md) | 4 | `ConquerSiege.mastio`, `ConquerSiegePreview`, `ConquerSiege.restore`, `ConquerSiege.integrity` |
| [`economy`](module-economy.md) | 4 | `ConquerSiege.mastio`, `ConquerInfirmary.care`, `ConquerSiege.capacity`, `ConquerSiege.spareHorses` |
| [`formation`](module-formation.md) | 1 | `ConquerSiege.restore` |
| [`core`](module-core.md) | 1 | `ConquerSiege.capacity` |

## Osservazioni

- **Superficie:** 205 simboli esposti, 63 usati da altri moduli. Gli altri servono dentro il modulo oppure sono letti in modi che l'analisi non vede: HTML, stringhe, QA.
- **Dipendenze in entrambe le direzioni** con `builder` (54 in uscita, 18 in entrata), `core` (46 in uscita, 1 in entrata), `combat` (10 in uscita, 31 in entrata), `render` (19 in uscita, 6 in entrata), `ui` (2 in uscita, 19 in entrata), `population` (11 in uscita, 8 in entrata), `app` (4 in uscita, 9 in entrata), `economy` (2 in uscita, 4 in entrata).
- **`ConquerSiege` è il centro del modulo:** espone 78 membri ed è usato da 27 file di altri moduli.
- **Dipende dalla geometria delle strutture:** `siege` usa 54 simboli di `builder`.
- **Circle è diviso bene:** gli algoritmi stanno in moduli ES puri (`src/circle/*.mjs`, caricati con `import()`), e solo l'adattatore `settlement-circle.js` tocca lo stato condiviso.
