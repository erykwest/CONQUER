# Modulo `combat` — Combattimento

> **Base:** `origin/main` `da80b8e0` (22/12/2026). Fotografia del codice presente, generata con il metodo descritto in [00-system-map.md](00-system-map.md#metodo-e-limiti): i numeri sono simboli distinti e sono limiti inferiori. ← [Mappa del sistema](00-system-map.md)

La battaglia tattica: motore di combattimento con nebbia, zone e allarme, regole di dadi e mischia, riserva di soldati, resa grafica e animazione delle truppe, resti sul campo, minacce (banditi e lupi), strutture dati per le prestazioni e accampamenti. Domini: Military › Combat, Camp.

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
  class c_engine["ConquerCombat"] {
    <<namespace>>
    +alarmMode()
    +areaState()
    +units()
    +enemy()
    +restore()
    +invalidateRoutes()
    +… altri 52
  }
  class c_rules["ConquerCombatRules"] {
    <<namespace>>
    +MAX_B
    +PROFILES
    +liveryOf()
    +orderedBoundaryPoints()
    +reset()
    +… altri 27
  }
  class c_soldiers["ConquerSoldiers"] {
    <<namespace>>
    +bindTowerPanel()
    +drawCards()
    +drawLookouts()
    +enlisted()
    +horsesHeld()
    +… altri 51
  }
  class c_present["Resa e animazione"] {
    <<namespace>>
    +CombatAnim.drawFigure()
    +Mounted2D.card()
    +CombatAppearance.typeOf()
    +CombatAnim.active()
    +Mounted2D.drawView()
    +… altri 31
  }
  class c_gore["ConquerGore"] {
    <<namespace>>
    +corpses3d()
    +decals3d()
    +draw()
    +drawLabSample()
    +LAB_VARIANTS
    +… altri 14
  }
  class c_threats["Minacce"] {
    <<namespace>>
    +Outlaws.tradeFactor()
    +Outlaws.draw()
    +Wolves.draw()
    +Wolves.ensure()
    +Outlaws.tick()
    +… altri 31
  }
  class c_data["Dati e prestazioni"] {
    <<namespace>>
    +SpatialGrid.create()
    +UnitStore.create()
    +UnitStore.ALIVE
    +GpuVisibility.create()
    +UnitStore.ENGAGED
    +… altri 8
  }
  class c_camp["ConquerCamp"] {
    <<namespace>>
    +drawEncampments()
    +isNight()
    +synchronize()
    +addSquad()
    +barracks()
    +… altri 2
  }
  class ext_population["population"]
  <<modulo>> ext_population
  class ext_builder["builder"]
  <<modulo>> ext_builder
  class ext_siege["siege"]
  <<modulo>> ext_siege
  class ext_render["render"]
  <<modulo>> ext_render
  c_engine ..> c_soldiers : 5
  c_camp ..> c_engine : 4
  c_engine ..> c_threats : 4
  c_present ..> c_rules : 3
  c_rules ..> c_gore : 3
  c_engine ..> c_rules : 3
  c_gore ..> c_present : 3
  c_present ..> ext_population : 40
  ext_population ..> c_engine : 7
  c_engine ..> ext_builder : 24
  ext_builder ..> c_engine : 6
  c_engine ..> ext_siege : 25
  ext_siege ..> c_engine : 6
  c_present ..> ext_render : 10
  ext_render ..> c_gore : 3
  style ext_population fill:#eeeeee,stroke:#888888,color:#333333
  style ext_builder fill:#eeeeee,stroke:#888888,color:#333333
  style ext_siege fill:#eeeeee,stroke:#888888,color:#333333
  style ext_render fill:#eeeeee,stroke:#888888,color:#333333
```

## Box e file

| Box | File | Dimensione | Ruolo | Simboli esposti | Usati da altri moduli |
|---|---|---|---|---|---|
| `ConquerCombat` | [settlement-combat.js](../../src/settlement-combat.js) | 156 KB | Motore tattico: unità, nebbia, zone, allarme, pattuglie, salvataggio | 61 | 24 |
| `ConquerCombatRules` | [settlement-combat-rules.js](../../src/settlement-combat-rules.js) | 33 KB | Regole di dadi, mischia e tiro (da COFFEE_BATTLES) | 33 | 2 |
| `ConquerSoldiers` | [settlement-soldiers.js](../../src/settlement-soldiers.js) | 28 KB | Riserva della caserma, vedette, avamposti | 56 | 9 |
| `Resa e animazione` | [settlement-combat-anim.js](../../src/settlement-combat-anim.js)<br>[settlement-combat-appearance.js](../../src/settlement-combat-appearance.js)<br>[settlement-combat-render.js](../../src/settlement-combat-render.js)<br>[settlement-mounted2d.js](../../src/settlement-mounted2d.js) | 112 KB | Canvas di battaglia, pose procedurali, identità delle truppe, cavalieri 2D | 41 | 8 |
| `ConquerGore` | [settlement-gore.js](../../src/settlement-gore.js) | 45 KB | Sangue, frecce, cadaveri lasciati dai combattimenti reali | 19 | 6 |
| `Minacce` | [settlement-outlaws.js](../../src/settlement-outlaws.js)<br>[settlement-threats.js](../../src/settlement-threats.js)<br>[settlement-wolves.js](../../src/settlement-wolves.js) | 60 KB | Generatore giornaliero di minacce, bande di banditi, lupi | 36 | 1 |
| `Dati e prestazioni` | [figure-tile-worker.js](../../src/figure-tile-worker.js)<br>[gpu-visibility.js](../../src/gpu-visibility.js)<br>[spatial-grid.js](../../src/spatial-grid.js)<br>[unit-store.js](../../src/unit-store.js) | 24 KB | Unità come array numerici, griglia spaziale, prototipo GPU della nebbia, worker delle figure | 13 | 0 |
| `ConquerCamp` | [settlement-camp.js](../../src/settlement-camp.js) | 14 KB | Ruolo della caserma, richiamo notturno, accampamenti (pagina `camp/`) | 7 | 0 |

## Dipendenze in uscita (questo modulo usa)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`population`](module-population.md) | 54 | `navPerf`, `footTurn`, `footDepth`, `footViewOf`, `levyOutfit`, `peasantHash`, `manAtArmsKit`, … |
| [`builder`](module-builder.md) | 34 | `s2w`, `w2s`, `w2sRaw`, `rectDims`, `isPlanView`, `houseDoorInfo`, `urbanRevision`, … |
| [`siege`](module-siege.md) | 31 | `ConquerSiege`, `ConquerWallPatrols`, `ConquerSiege.mastio`, `ConquerSiege.allowed`, `ConquerAlarmBells.HOP`, `ConquerSiege.armories`, `ConquerSiege.capacity`, … |
| [`core`](module-core.md) | 26 | `U`, `ctx`, `uid`, `dist`, `wrap`, `clamp`, `State`, … |
| [`render`](module-render.md) | 19 | `draw`, `ConquerMesh3D`, `ConquerWorld3D`, `towerDoorSpecs`, `ConquerEvents3D`, `ConquerMountedViews`, `ConquerWorld3D.active`, … |
| [`app`](module-app.md) | 10 | `setTool`, `markDirty`, `structureAt`, `ConquerSound`, `pointerWorld`, `pointerScreen`, `selectStructure`, … |
| [`economy`](module-economy.md) | 9 | `ConquerEconomy`, `ConquerVehicles.at`, `ConquerEconomy.state`, `ConquerDiplomacy.draw`, `ConquerVehicles.route`, `ConquerCommerce.snapshot`, `ConquerVehicles.makePath`, … |
| [`formation`](module-formation.md) | 9 | `ConquerFormationGame.owns`, `ConquerFormationGame.tick`, `ConquerFormationPanel.sync`, `ConquerFormationGame.moraleOf`, `ConquerFormationGame.lancingOf`, `ConquerFormationGame.suppressedOf`, `ConquerFormationGame.chargingAgainst`, … |
| [`world`](module-world.md) | 7 | `gatePassageInfo`, `forestNearestEdge`, `gatePointInPassage`, `environmentContains`, `environmentRevision`, `pointSegmentDistance`, `ConquerSnowTracks.observe` |
| [`ui`](module-ui.md) | 6 | `ConquerAlerts`, `seasonForMonth`, `calendarDateFromDay`, `renderFunctionPanel`, `ConquerGame.commands`, `__conquerHeraldryCanvas` |
| [`naval`](module-naval.md) | 6 | `ConquerFleet.orderAt`, `ConquerFleet.selectAt`, `ConquerFleet.selectInBox`, `ConquerFleet.moorSelected`, `ConquerFleet.selectedShips`, `ConquerFleet.clearSelection` |

## Dipendenze in entrata (usano questo modulo)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`ui`](module-ui.md) | 12 | `ConquerGore.reset`, `ConquerCombat.units`, `ConquerCombat.restore`, `ConquerCombat.uiState`, `ConquerCombat.mapContacts`, `ConquerCombat.setAlarmMode`, `ConquerCombat.recruitKnight`, … |
| [`siege`](module-siege.md) | 10 | `ConquerCombat`, `ConquerSoldiers`, `ConquerCombatRules`, `ConquerCombat.enemy`, `ConquerCombat.units`, `ConquerSoldiers.tick`, `ConquerCombat.alarmMode`, … |
| [`formation`](module-formation.md) | 8 | `ConquerCombat`, `ConquerCombatAnim`, `ConquerCombatRules`, `ConquerCombat.restore`, `ConquerCombatRules.MAX_B`, `ConquerCombat.threatState`, `ConquerCombatAppearance.typeOf`, … |
| [`builder`](module-builder.md) | 8 | `ConquerSoldiers`, `ConquerCombat.enemy`, `ConquerCombat.areaState`, `ConquerSoldiers.pyreReady`, `ConquerCombat.spawnOccupants`, `ConquerCombat.yellowGeometry`, `ConquerCombat.invalidateArchers`, … |
| [`economy`](module-economy.md) | 8 | `ConquerCombat.enemy`, `ConquerMounted2D.card`, `ConquerCombat.alarmMode`, `ConquerCombat.areaState`, `ConquerMounted2D.viewAt`, `ConquerSoldiers.enlisted`, `ConquerCombat.refreshLevy`, … |
| [`population`](module-population.md) | 8 | `ConquerCombat.units`, `ConquerCombat.alarmMode`, `ConquerCombat.areaState`, `ConquerCombat.sheltered`, `ConquerCombat.civilPosition`, `ConquerSoldiers.drawLookouts`, `ConquerCombat.invalidateRoutes`, … |
| [`render`](module-render.md) | 8 | `ConquerCombat`, `ConquerGore.draw`, `ConquerGore.decals3d`, `ConquerGore.corpses3d`, `ConquerMounted2D.drawView`, `ConquerSoldiers.drawCards`, `ConquerCombatAnim.drawFigure`, … |
| [`devlab`](module-devlab.md) | 6 | `ConquerMounted2D`, `ConquerCombatRules`, `ConquerCombatAnim.pose`, `ConquerGore.LAB_VARIANTS`, `ConquerGore.drawLabSample`, `ConquerCombatAnim.drawFigure` |
| [`app`](module-app.md) | 6 | `ConquerCombat.tick`, `ConquerCombat.restore`, `ConquerCombat.serialize`, `ConquerCombatAnim.active`, `ConquerCombat.invalidateRoutes`, `ConquerSoldiers.needsAnimation` |
| [`naval`](module-naval.md) | 2 | `ConquerCombatAnim`, `ConquerCombat.alarmMode` |
| [`world`](module-world.md) | 1 | `ConquerCombat.areaState` |

## Osservazioni

- **Superficie:** 266 simboli esposti, 50 usati da altri moduli. Gli altri servono dentro il modulo oppure sono letti in modi che l'analisi non vede: HTML, stringhe, QA.
- **Dipendenze in entrambe le direzioni** con `population` (54 in uscita, 8 in entrata), `builder` (34 in uscita, 8 in entrata), `siege` (31 in uscita, 10 in entrata), `render` (19 in uscita, 8 in entrata), `ui` (6 in uscita, 12 in entrata), `economy` (9 in uscita, 8 in entrata), `formation` (9 in uscita, 8 in entrata), `app` (10 in uscita, 6 in entrata), `world` (7 in uscita, 1 in entrata), `naval` (6 in uscita, 2 in entrata).
- **Un file da 156 KB.** `settlement-combat.js` è un'unica IIFE che contiene motore, nebbia, zone, pattuglie, allarme e salvataggio; `ConquerCombat` espone 61 membri.
- **I soldati li disegna `population`:** 40 dei 54 simboli che il modulo usa da `population` sono pittori di figure, chiamati da `Resa e animazione`.
- **Ciclo con `siege`:** 31 simboli verso l'assedio (porte, rifugi, Circle, campane), 10 nell'altro senso.
- **Chiama le formazioni a ogni tick:** `ConquerFormationGame.tick()`, `.owns()`, `.handleGroupMove()`… (9 simboli verso `formation`, 8 nell'altro senso).
- `gpu-visibility.js` è un prototipo non caricato da nessuna pagina. `figure-tile-worker.js` gira in un worker e lì ridefinisce `State`, `ctx` e `w2s`.
