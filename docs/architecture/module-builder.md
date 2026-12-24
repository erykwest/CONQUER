# Modulo `builder` — Costruzioni

> **Base:** `origin/main` `da80b8e0` (22/12/2026). Fotografia del codice presente, generata con il metodo descritto in [00-system-map.md](00-system-map.md#metodo-e-limiti): i numeri sono simboli distinti e sono limiti inferiori. ← [Mappa del sistema](00-system-map.md)

Tutto ciò che il giocatore costruisce: castello (torri, mura, porte, mastio), case e lotti della città, opere di terra, ponti e fossati, allestimenti e ampliamenti, cantieri, incendi e crolli. Dominio: Settlement › Builder.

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
  class b_proj["Proiezione e terreno"] {
    <<globali>>
    +terrainElevation()
    +w2s()
    +w2sRaw()
    +isPlanView()
    +placementGroundZ()
    +… altri 32
  }
  class b_geom["Geometria del castello"] {
    <<globali>>
    +viewDepthPoint()
    +structureHeight()
    +footprintPoints()
    +rectWorldPoints()
    +structureCutaway()
    +wallExteriorSide()
    +… altri 229
  }
  class b_place["Piazzamento"] {
    <<misto>>
    +rectDims()
    +houseDoorInfo()
    +structureCenter()
    +isCivicAnnex()
    +normalizeFunctions()
    +… altri 106
  }
  class b_cmd["Comandi strutture"] {
    <<globali>>
    +StructureCommands
  }
  class b_urban["Città"] {
    <<misto>>
    +urbanRevision
    +withUrbanFigureOcclusion()
    +urbanLots()
    +invalidateUrbanGeometry()
    +HOUSE_WINDOW_HALF_W
    +… altri 93
  }
  class b_earth["Opere di terra e attraversamenti"] {
    <<namespace>>
    +Slopeways.is()
    +Crossings.DRAWBRIDGE_COST
    +Terraforming.edits()
    +Crossings.segmentCanCrossCliff()
    +Crossings.bindPanel()
    +… altri 83
  }
  class b_fit["Allestimenti e ampliamenti"] {
    <<misto>>
    +WallWalk.invalidate()
    +Gates.portcullisBlocks()
    +RoomExterior.elements()
    +KeepEntrance.footPoint()
    +RoomExterior.triangles()
    +… altri 161
  }
  class b_site["Cantiere, fuoco e crolli"] {
    <<namespace>>
    +Fire.volley()
    +Assembly.draw()
    +ConstructionProps.drawSite()
    +Fire.blocks()
    +Fire.brigade
    +… altri 49
  }
  class ext_render["render"]
  <<modulo>> ext_render
  class ext_core["core"]
  <<modulo>> ext_core
  class ext_population["population"]
  <<modulo>> ext_population
  class ext_ui["ui"]
  <<modulo>> ext_ui
  b_cmd ..> b_place : 22
  b_place ..> b_geom : 17
  b_fit ..> b_geom : 14
  b_geom ..> b_proj : 11
  b_geom ..> b_place : 11
  b_earth ..> b_proj : 8
  b_cmd ..> b_geom : 8
  b_site ..> b_geom : 7
  b_geom ..> ext_render : 19
  ext_render ..> b_geom : 81
  b_geom ..> ext_core : 89
  ext_core ..> b_geom : 6
  b_geom ..> ext_population : 13
  ext_population ..> b_geom : 19
  b_fit ..> ext_ui : 2
  ext_ui ..> b_place : 31
  style ext_render fill:#eeeeee,stroke:#888888,color:#333333
  style ext_core fill:#eeeeee,stroke:#888888,color:#333333
  style ext_population fill:#eeeeee,stroke:#888888,color:#333333
  style ext_ui fill:#eeeeee,stroke:#888888,color:#333333
```

## Box e file

| Box | File | Dimensione | Ruolo | Simboli esposti | Usati da altri moduli |
|---|---|---|---|---|---|
| `Proiezione e terreno` | [settlement-castle.js](../../src/settlement-castle.js) (parte) | 57 KB | Proiezione mondo → schermo, quota del terreno, telecamera | 37 | 30 |
| `Geometria del castello` | [settlement-castle-structures.js](../../src/settlement-castle-structures.js)<br>[settlement-castle.js](../../src/settlement-castle.js)<br>[settlement-tower-shapes.js](../../src/settlement-tower-shapes.js) | 129 KB | Impronte, altezze, cutaway, murature, palizzate, torri orientate | 235 | 109 |
| `Piazzamento` | [settlement-buildings.js](../../src/settlement-buildings.js)<br>[settlement-castle-placement.js](../../src/settlement-castle-placement.js)<br>[settlement-civic-annexes.js](../../src/settlement-civic-annexes.js)<br>[settlement-placement.js](../../src/settlement-placement.js) | 76 KB | Aggancio delle torri, tracciato delle mura, verifica preventiva, edifici civici e annessi | 111 | 60 |
| `Comandi strutture` | [settlement-structure-commands.js](../../src/settlement-structure-commands.js) | 42 KB | Comandi su una struttura e descrittore dell'inspector, condivisi da pannelli classici e UI v2 | 1 | 1 |
| `Città` | [settlement-house-archetypes.js](../../src/settlement-house-archetypes.js)<br>[settlement-urban.js](../../src/settlement-urban.js) | 69 KB | Lotti nelle celle di Voronoi, case, archetipi residenziali | 98 | 35 |
| `Opere di terra e attraversamenti` | [settlement-crossings.js](../../src/settlement-crossings.js)<br>[settlement-slopeways.js](../../src/settlement-slopeways.js)<br>[settlement-terraforming.js](../../src/settlement-terraforming.js) | 96 KB | Terraforming, rampe e scalinate, ponti, fossati, ponti levatoi | 88 | 41 |
| `Allestimenti e ampliamenti` | [settlement-gate-fittings.js](../../src/settlement-gate-fittings.js)<br>[settlement-keep-entrance.js](../../src/settlement-keep-entrance.js)<br>[settlement-lean-to.js](../../src/settlement-lean-to.js)<br>[settlement-room-exterior.js](../../src/settlement-room-exterior.js)<br>[settlement-tower-fittings.js](../../src/settlement-tower-fittings.js)<br>… e altri 3 | 106 KB | Porte e saracinesche, torce, ingresso del mastio, scale e camminamenti, tettoie, esterni delle stanze | 166 | 46 |
| `Cantiere, fuoco e crolli` | [settlement-collapse.js](../../src/settlement-collapse.js)<br>[settlement-construction-assembly.js](../../src/settlement-construction-assembly.js)<br>[settlement-construction-props.js](../../src/settlement-construction-props.js)<br>[settlement-fire.js](../../src/settlement-fire.js) | 81 KB | Costruzione pezzo per pezzo, attrezzi di cantiere, incendi, crolli | 54 | 16 |

**(parte)** vuol dire che il file è diviso tra più box in base al nome dei simboli che definisce. Quando quel file usa altri moduli, l'uso è attribuito al suo box principale.

## Dipendenze in uscita (questo modulo usa)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`core`](module-core.md) | 166 | `U`, `ctx`, `uid`, `dist`, `wrap`, `clamp`, `ISO_X`, … |
| [`render`](module-render.md) | 47 | `draw`, `towerFloorZ`, `ConquerHouse3D`, `ConquerWorld3D`, `towerDoorSpecs`, `builtWindowRows`, `ConquerCastle3D`, … |
| [`world`](module-world.md) | 37 | `drawTree`, `roadList`, `seedRand`, `biomeHash`, `isPrimaryRoad`, `wellMainRoads`, `drawUrbanHedge`, … |
| [`population`](module-population.md) | 29 | `navPerf`, `convexHull`, `nightFactor`, `peasantHash`, `towerRoofApex`, `houseResidents`, `towerRoofShape`, … |
| [`siege`](module-siege.md) | 18 | `ConquerSiege.bays`, `ConquerSiege.allowed`, `ConquerSiege.doorStage`, `ConquerSiege.integrity`, `ConquerSiege.gateClosed`, `ConquerSiege.archerSlots`, `ConquerSiege.assignMastio`, … |
| [`naval`](module-naval.md) | 17 | `ConquerPier.is`, `ConquerQuay.is`, `ConquerPier.label`, `ConquerQuay.label`, `ConquerShips.arms`, `ConquerQuay.joined`, `ConquerPier.landing`, … |
| [`app`](module-app.md) | 15 | `inBuild`, `setTool`, `flipGate`, `turnGate`, `markDirty`, `turnTower`, `addStructure`, … |
| [`economy`](module-economy.md) | 12 | `fieldLayout`, `fieldPoints`, `ConquerEconomy`, `drawFieldGround`, `ConquerIndustries.is`, `ConquerStorageYard.is`, `ConquerIndustries.TYPES`, … |
| [`combat`](module-combat.md) | 8 | `ConquerSoldiers`, `ConquerCombat.enemy`, `ConquerCombat.areaState`, `ConquerSoldiers.pyreReady`, `ConquerCombat.spawnOccupants`, `ConquerCombat.yellowGeometry`, `ConquerCombat.invalidateArchers`, … |
| [`ui`](module-ui.md) | 2 | `renderFunctionPanel`, `__conquerHeraldryCanvas` |

## Dipendenze in entrata (usano questo modulo)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`render`](module-render.md) | 174 | `w2s`, `w2sRaw`, `rectDims`, `urbanLots`, `isPlanView`, `worldDepth`, `deeSideSlit`, … |
| [`ui`](module-ui.md) | 75 | `s2w`, `w2s`, `resize`, `w2sRaw`, `isPlanView`, `snapAnchor`, `gateRoadSnap`, … |
| [`population`](module-population.md) | 58 | `w2s`, `w2sRaw`, `rectDims`, `fieldGrid`, `urbanArea`, `urbanLots`, `isPlanView`, … |
| [`siege`](module-siege.md) | 54 | `w2s`, `w2sRaw`, `rectDims`, `wallGroundAt`, `BARTIZAN_REACH`, `BARTIZAN_SLOTS`, `towerBartizans`, … |
| [`app`](module-app.md) | 41 | `fit`, `s2w`, `resize`, `rectDims`, `worldDepth`, `isWellCivic`, `urbanLotFor`, … |
| [`world`](module-world.md) | 35 | `w2s`, `w2sRaw`, `rectDims`, `urbanArea`, `isPlanView`, `pathPolygon`, `projectPath`, … |
| [`combat`](module-combat.md) | 34 | `s2w`, `w2s`, `w2sRaw`, `rectDims`, `isPlanView`, `houseDoorInfo`, `urbanRevision`, … |
| [`economy`](module-economy.md) | 25 | `w2s`, `w2sRaw`, `urbanArea`, `urbanClip`, `urbanLots`, `pathPolygon`, `projectPath`, … |
| [`core`](module-core.md) | 14 | `rectDims`, `isCastlePart`, `isCivicAnnex`, `footprintPoints`, `rectWorldPoints`, `circleWorldPoints`, `wallSlopeSections`, … |
| [`devlab`](module-devlab.md) | 12 | `w2s`, `w2sRaw`, `cutawayEligible`, `urbanHouseFaces`, `structureCutaway`, `terrainElevation`, `urbanHouseGeometry`, … |
| [`naval`](module-naval.md) | 9 | `w2s`, `w2sRaw`, `viewDepthPoint`, `footprintPoints`, `terrainElevation`, `ConquerFire.flame`, `ConquerFire.smoke`, … |
| [`formation`](module-formation.md) | 5 | `w2s`, `clearReliefBandCache`, `ConquerWallWalk.invalidate`, `terrainSegmentCrossesCliff`, `ConquerCrossings.segmentCanCrossCliff` |

## Osservazioni

- **Superficie:** 790 simboli esposti, 338 usati da altri moduli. Gli altri servono dentro il modulo oppure sono letti in modi che l'analisi non vede: HTML, stringhe, QA.
- **Dipendenze in entrambe le direzioni** con `render` (47 in uscita, 174 in entrata), `core` (166 in uscita, 14 in entrata), `population` (29 in uscita, 58 in entrata), `ui` (2 in uscita, 75 in entrata), `world` (37 in uscita, 35 in entrata), `siege` (18 in uscita, 54 in entrata), `app` (15 in uscita, 41 in entrata), `combat` (8 in uscita, 34 in entrata), `economy` (12 in uscita, 25 in entrata), `naval` (17 in uscita, 9 in entrata).
- **La proiezione mondo → schermo vive in `settlement-castle.js`.** `terrainElevation` è usata da 44 file di altri moduli, `w2s` da 37, `w2sRaw` da 28. È un servizio da motore che oggi sta dentro le costruzioni, ed è una delle ragioni per cui quasi ogni modulo dipende da `builder`.
- **Ciclo con `render`:** 47 simboli in un senso, 174 nell'altro.
- **Geometria del castello fuori modulo:** `builder` usa 29 simboli di `population`, tra cui la geometria dei tetti delle torri (`towerRoofShape`, `squareTowerRoofGeometry`, `towerVisualTopHeight`), che è definita in `settlement-population.js`.
- **Moli e banchine:** `Piazzamento` usa 12 simboli di `naval`. Sono strutture del Builder, ma il loro codice sta nel modulo navale.
