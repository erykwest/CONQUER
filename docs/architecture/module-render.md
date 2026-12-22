# Modulo `render` — Rendering 3D e dati modello

> **Base:** `origin/main` `da80b8e0` (22/12/2026). Fotografia del codice presente, generata con il metodo descritto in [00-system-map.md](00-system-map.md#metodo-e-limiti): i numeri sono simboli distinti e sono limiti inferiori. ← [Mappa del sistema](00-system-map.md)

Il disegno del mondo: orchestratore del frame, scena statica WebGL2, primitive di mesh, modelli 3D per famiglia (castello, edifici civici, case, fortificazioni in legno, industrie, animali, carri, eventi, oggetti sparsi), cutaway, facciate e araldica, e i dati dei modelli generati da Blender. Dominio: Engine › Rendering.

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
  class r_frame["Frame e opzioni grafiche"] {
    <<misto>>
    +draw()
    +StoneColor.shade()
    +LOD.militaryTier()
    +LOD.cameraMoving()
    +LOD.militaryColor()
    +… altri 44
  }
  class r_world3d["ConquerWorld3D"] {
    <<namespace>>
    +active()
    +figure()
    +invalidate()
    +status()
    +cardViewScale()
    +figureReady()
    +… altri 29
  }
  class r_mesh["ConquerMesh3D"] {
    <<namespace>>
    +shadedHex()
    +drawCached()
    +shadedHexes()
    +drawMeshes()
    +gameView()
    +… altri 4
  }
  class r_struct3d["Strutture 3D"] {
    <<namespace>>
    +Wood3D.modelKey()
    +Wood3D.handles()
    +Castle3D.worldMeshes()
    +Civic3D.builtParts()
    +Castle3D.castleVolume()
    +… altri 37
  }
  class r_other3d["Altri modelli 3D"] {
    <<namespace>>
    +Events3D.is()
    +Events3D.footprint()
    +Events3D.buildDays()
    +Animals3D.coatColors()
    +Events3D.cost()
    +… altri 70
  }
  class r_cutaway["Cutaway"] {
    <<namespace>>
    +ShopCutaway.active()
    +CutawayFurniture.standSpots()
    +ShopCutaway.activeId()
    +ShopCutaway.artisanAt()
    +ShopCutaway.buildFront()
    +… altri 34
  }
  class r_arch["Facciate, arte e araldica"] {
    <<misto>>
    +towerDoorSpecs()
    +structureInteriorVector()
    +architectureSprites
    +builtWindowCount()
    +linearFacadeEdge()
    +… altri 80
  }
  class r_assets["Dati modello"] {
    <<dati generati>>
    +SiegeModel.engines
    +ShipModels.ships
    +ArtModels.catalog
    +BelfryModels.height
    +… altri 101
  }
  class ext_builder["builder"]
  <<modulo>> ext_builder
  class ext_core["core"]
  <<modulo>> ext_core
  class ext_population["population"]
  <<modulo>> ext_population
  class ext_world["world"]
  <<modulo>> ext_world
  r_world3d ..> r_arch : 37
  r_world3d ..> r_struct3d : 10
  r_world3d ..> r_other3d : 9
  r_frame ..> r_world3d : 7
  r_world3d ..> r_frame : 7
  r_other3d ..> r_assets : 6
  r_world3d ..> r_cutaway : 6
  r_struct3d ..> r_arch : 4
  r_world3d ..> ext_builder : 77
  ext_builder ..> r_arch : 12
  r_world3d ..> ext_core : 50
  ext_core ..> r_other3d : 3
  r_frame ..> ext_population : 17
  ext_population ..> r_arch : 6
  r_world3d ..> ext_world : 46
  ext_world ..> r_frame : 2
  style ext_builder fill:#eeeeee,stroke:#888888,color:#333333
  style ext_core fill:#eeeeee,stroke:#888888,color:#333333
  style ext_population fill:#eeeeee,stroke:#888888,color:#333333
  style ext_world fill:#eeeeee,stroke:#888888,color:#333333
```

## Box e file

| Box | File | Dimensione | Ruolo | Simboli esposti | Usati da altri moduli |
|---|---|---|---|---|---|
| `Frame e opzioni grafiche` | [settlement-ambient-light.js](../../src/settlement-ambient-light.js)<br>[settlement-graphics.js](../../src/settlement-graphics.js)<br>[settlement-lod.js](../../src/settlement-lod.js)<br>[settlement-render.js](../../src/settlement-render.js)<br>[settlement-stonecolor.js](../../src/settlement-stonecolor.js) | 32 KB | Orchestratore del frame, opzioni grafiche, luce artistica, livelli di dettaglio, famiglia di pietra | 50 | 22 |
| `ConquerWorld3D` | [settlement-world3d.js](../../src/settlement-world3d.js) | 202 KB | Scena statica WebGL2, atlanti delle figure, worker delle tessere | 44 | 10 |
| `ConquerMesh3D` | [settlement-mesh3d.js](../../src/settlement-mesh3d.js) | 9 KB | Ombreggiatura delle facce e pittore Canvas per i modelli Blender | 9 | 2 |
| `Strutture 3D` | [settlement-castle3d.js](../../src/settlement-castle3d.js)<br>[settlement-civic3d.js](../../src/settlement-civic3d.js)<br>[settlement-house3d.js](../../src/settlement-house3d.js)<br>[settlement-wood3d.js](../../src/settlement-wood3d.js) | 128 KB | Mesh di castello, edifici civici, case, fortificazioni in legno | 42 | 15 |
| `Altri modelli 3D` | [settlement-animals3d.js](../../src/settlement-animals3d.js)<br>[settlement-events3d.js](../../src/settlement-events3d.js)<br>[settlement-industries3d.js](../../src/settlement-industries3d.js)<br>[settlement-scatter.js](../../src/settlement-scatter.js)<br>[settlement-wagons3d.js](../../src/settlement-wagons3d.js) | 108 KB | Industrie, animali, carri, luoghi degli eventi, oggetti sparsi | 76 | 11 |
| `Cutaway` | [settlement-cutaway-floors.js](../../src/settlement-cutaway-floors.js)<br>[settlement-cutaway-furniture.js](../../src/settlement-cutaway-furniture.js)<br>[settlement-shop-cutaway.js](../../src/settlement-shop-cutaway.js) | 79 KB | Arredi delle stanze aperte, piani, interni delle botteghe | 39 | 10 |
| `Facciate, arte e araldica` | [art-colors.js](../../src/art-colors.js)<br>[heraldry-shapes.js](../../src/heraldry-shapes.js)<br>[heraldry-symbols.js](../../src/heraldry-symbols.js)<br>[settlement-architecture.js](../../src/settlement-architecture.js)<br>[settlement-facade-polish.js](../../src/settlement-facade-polish.js) | 92 KB | Sprite di facciata, colori delle opere d'arte, geometria e simboli araldici | 85 | 20 |
| `Dati modello` | [asset-manifest.js](../../src/asset-manifest.js)<br>[assets/animal-models.js](../../src/assets/animal-models.js)<br>[assets/animal-views.js](../../src/assets/animal-views.js)<br>[assets/art-models.js](../../src/assets/art-models.js)<br>[assets/belfry-models.js](../../src/assets/belfry-models.js)<br>… e altri 21 | 9,6 MB | Modelli generati da Blender (`tools/blender`) e manifest degli asset | 105 | 10 |

## Dipendenze in uscita (questo modulo usa)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`builder`](module-builder.md) | 174 | `w2s`, `w2sRaw`, `rectDims`, `urbanLots`, `isPlanView`, `worldDepth`, `deeSideSlit`, … |
| [`core`](module-core.md) | 80 | `U`, `ctx`, `dist`, `wrap`, `clamp`, `ISO_Z`, `State`, … |
| [`world`](module-world.md) | 56 | `drawGrid`, `roadList`, `seedRand`, `treesBare`, `drawTerrain`, `bushSeasonKey`, `drawBuildArea`, … |
| [`population`](module-population.md) | 41 | `navPerf`, `convexHull`, `footViewOf`, `nightFactor`, `peasantHash`, `drawPeasants`, `solarIsNight`, … |
| [`economy`](module-economy.md) | 18 | `fieldPoints`, `drawFieldWork`, `ConquerHaulage.draw`, `ConquerEconomy.state`, `ConquerIndustries.is`, `ConquerStorageYard.is`, `ConquerIndustries.TYPES`, … |
| [`naval`](module-naval.md) | 10 | `ConquerPier.is`, `ConquerQuay.is`, `ConquerFleet.draw`, `ConquerPier.footprint`, `ConquerFleet.drawFigures`, `ConquerPier.addToBuilder`, `ConquerQuay.addToBuilder`, … |
| [`combat`](module-combat.md) | 8 | `ConquerCombat`, `ConquerGore.draw`, `ConquerGore.decals3d`, `ConquerGore.corpses3d`, `ConquerMounted2D.drawView`, `ConquerSoldiers.drawCards`, `ConquerCombatAnim.drawFigure`, … |
| [`siege`](module-siege.md) | 6 | `ConquerTrebuchets`, `ConquerSiege.doorAsset`, `ConquerSiege.doorStage`, `ConquerTrebuchets.draw`, `ConquerSiege.archerSlots`, `ConquerSiege.drawOverlay` |
| [`app`](module-app.md) | 4 | `markDirty`, `saveLocal`, `requestSceneDraw`, `rotatePointStructure` |
| [`ui`](module-ui.md) | 3 | `renderFunctionPanel`, `__conquerHeraldryCanvas`, `ConquerMinimap.requestDraw` |
| [`devlab`](module-devlab.md) | 2 | `ConquerRoadSignTests.draw`, `ConquerRoadSignTests.drawVehicles` |

## Dipendenze in entrata (usano questo modulo)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`builder`](module-builder.md) | 47 | `draw`, `towerFloorZ`, `ConquerHouse3D`, `ConquerWorld3D`, `towerDoorSpecs`, `builtWindowRows`, `ConquerCastle3D`, … |
| [`population`](module-population.md) | 24 | `ConquerCivic3D`, `ConquerWorld3D`, `ConquerEvents3D`, `ConquerAnimalViews`, `builtLoggiaWalkable`, `builtLoggiaStandPoint`, `ConquerWorld3D.active`, … |
| [`devlab`](module-devlab.md) | 22 | `draw`, `ConquerWorld3D`, `__drawConquerScene`, `CONQUER_ASSET_FILES`, `ConquerAnimalModels`, `ConquerScatterModel`, `ConquerWorld3D.active`, … |
| [`combat`](module-combat.md) | 19 | `draw`, `ConquerMesh3D`, `ConquerWorld3D`, `towerDoorSpecs`, `ConquerEvents3D`, `ConquerMountedViews`, `ConquerWorld3D.active`, … |
| [`siege`](module-siege.md) | 19 | `draw`, `towerFloorZ`, `towerSlitFace`, `ConquerWorld3D`, `towerDoorSpecs`, `towerWindowRows`, `ConquerSiegeModel`, … |
| [`ui`](module-ui.md) | 15 | `draw`, `ConquerEvents3D`, `ConquerEvents3D.is`, `ConquerGraphics.get`, `ConquerGraphics.set`, `ConquerHeraldryShapes`, `ConquerEvents3D.VENUES`, … |
| [`naval`](module-naval.md) | 14 | `draw`, `ConquerMesh3D`, `ConquerWorld3D`, `ConquerShipModels`, `ConquerScatterModel`, `ConquerShipyardModels`, `ConquerMesh3D.shadedHex`, … |
| [`core`](module-core.md) | 7 | `draw`, `ConquerEvents3D.is`, `ConquerEvents3D.cost`, `ConquerWorld3D.active`, `ConquerWorld3D.status`, `ConquerEvents3D.buildDays`, `ConquerStoneColor.masonry` |
| [`world`](module-world.md) | 6 | `draw`, `towerDoorSpecs`, `ConquerWatersideModels`, `ConquerMesh3D.shadedHex`, `ConquerStoneColor.shade`, `squareTowerGroundDoorBlocked` |
| [`economy`](module-economy.md) | 5 | `ConquerWorld3D`, `towerDoorSpecs`, `ConquerMountedViews`, `ConquerWorld3D.active`, `ConquerLOD.militaryTier` |
| [`app`](module-app.md) | 3 | `draw`, `ConquerStoneColor.normalized`, `ConquerAmbientLight.isTransitioning` |
| [`formation`](module-formation.md) | 1 | `draw` |

## Osservazioni

- **Superficie:** 450 simboli esposti, 100 usati da altri moduli. Gli altri servono dentro il modulo oppure sono letti in modi che l'analisi non vede: HTML, stringhe, QA.
- **Dipendenze in entrambe le direzioni** con `builder` (174 in uscita, 47 in entrata), `core` (80 in uscita, 7 in entrata), `population` (41 in uscita, 24 in entrata), `world` (56 in uscita, 6 in entrata), `combat` (8 in uscita, 19 in entrata), `siege` (6 in uscita, 19 in entrata), `naval` (10 in uscita, 14 in entrata), `devlab` (2 in uscita, 22 in entrata), `economy` (18 in uscita, 5 in entrata), `ui` (3 in uscita, 15 in entrata), `app` (4 in uscita, 3 in entrata).
- **Nessuno strato intermedio tra simulazione e disegno.** `render` legge 174 simboli di `builder` e 41 di `population`: i modelli 3D ricavano la geometria chiamando direttamente le funzioni del Builder (le sole `Strutture 3D` ne usano 74).
- `settlement-world3d.js` (202 KB) è il file di codice più grande del gioco dopo i testi generati del Codex.
- **Il frame chiama codice di test:** `settlement-render.js` usa `ConquerRoadSignTests.draw` e `.drawVehicles`.
- I 25 file di `src/assets/` (9,8 MB) sono dati generati dagli script Blender.
