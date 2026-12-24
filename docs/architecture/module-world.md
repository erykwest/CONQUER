# Modulo `world` — Territorio

> **Base:** `origin/main` `da80b8e0` (22/12/2026). Fotografia del codice presente, generata con il metodo descritto in [00-system-map.md](00-system-map.md#metodo-e-limiti): i numeri sono simboli distinti e sono limiti inferiori. ← [Mappa del sistema](00-system-map.md)

La mappa locale: generazione del rilievo e dei biomi, acque, costa, rete stradale e pozzi, paesaggio disegnato e meteo. Contiene anche il prototipo isolato di MARCH e il motore di campagna (`march/`), che dal 24/12/2026 ha una pagina collegata al gioco (#339, PR #385): vedi [Osservazioni](#osservazioni). Domini: World › Territory & regions, Campaign › March.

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
  class world_geo["Geometria 2D"] {
    <<globali>>
    +pointInPolygon()
    +pointSegmentDistance()
    +segmentsIntersect()
    +segmentDistance()
    +segmentIntersectionPoint()
    +… altri 2
  }
  class world_roads["Strade e pozzi"] {
    <<globali>>
    +roadList()
    +ensureBorderEntrySelection()
    +wellDisplayName()
    +isVillageCenterWell()
    +primaryRoadList()
    +… altri 114
  }
  class world_terrain["Generazione del terreno"] {
    <<globali>>
    +environmentContains()
    +biomeHash()
    +environmentRevision
    +ensureStaticLandscape()
    +environmentPolygonBounds()
    +… altri 96
  }
  class world_landscape["Paesaggio disegnato"] {
    <<globali>>
    +seedRand()
    +clearForestLayoutCache()
    +autumnFoliageStep()
    +FOREST_CANOPY_PALETTES
    +forestGroundKey()
    +… altri 141
  }
  class world_hydro["Acque e regione"] {
    <<namespace>>
    +RegionalLandscape.adjustRelief()
    +Hydrology.bank()
    +Hydrology.compose()
    +RegionalLandscape.compose()
    +RegionalLandscape.drawGround()
    +… altri 23
  }
  class world_coast["Costa"] {
    <<namespace>>
    +Coast.rockAt()
    +Coast.addToBuilder()
    +Gulls.draw()
    +Coast.drawWaves()
    +Coast.edgeBushes()
    +… altri 9
  }
  class world_weather["Meteo"] {
    <<misto>>
    +currentWeather()
    +drawWeatherOverlay()
    +clearWeatherOverlay()
    +SnowTracks.observe()
    +puddleCacheKey
    +… altri 25
  }
  class world_march["Prototipi MARCH e campagna"] {
    <<namespace>>
    +Campaign.advance()
    +March.advance()
    +Campaign.armiesIn()
    +Campaign.army()
    +Campaign.armyMen()
    +… altri 65
  }
  class ext_builder["builder"]
  <<modulo>> ext_builder
  class ext_render["render"]
  <<modulo>> ext_render
  class ext_core["core"]
  <<modulo>> ext_core
  class ext_app["app"]
  <<modulo>> ext_app
  world_hydro ..> world_terrain : 16
  world_terrain ..> world_hydro : 5
  world_landscape ..> world_terrain : 4
  world_hydro ..> world_geo : 4
  world_coast ..> world_landscape : 3
  world_hydro ..> world_landscape : 3
  world_terrain ..> world_landscape : 3
  world_terrain ..> ext_builder : 24
  ext_builder ..> world_roads : 15
  world_coast ..> ext_render : 3
  ext_render ..> world_landscape : 40
  world_terrain ..> ext_core : 23
  ext_core ..> world_roads : 1
  world_terrain ..> ext_app : 3
  ext_app ..> world_roads : 25
  style ext_builder fill:#eeeeee,stroke:#888888,color:#333333
  style ext_render fill:#eeeeee,stroke:#888888,color:#333333
  style ext_core fill:#eeeeee,stroke:#888888,color:#333333
  style ext_app fill:#eeeeee,stroke:#888888,color:#333333
```

## Box e file

| Box | File | Dimensione | Ruolo | Simboli esposti | Usati da altri moduli |
|---|---|---|---|---|---|
| `Geometria 2D` | [settlement-world.js](../../src/settlement-world.js) (parte) | 134 KB | Primitive geometriche generiche (punto-segmento, punto-poligono, intersezioni) | 7 | 5 |
| `Strade e pozzi` | [settlement-world.js](../../src/settlement-world.js) (parte) | 134 KB | Rete stradale primaria e secondaria, accessi, pozzi, crescita del villaggio | 119 | 50 |
| `Generazione del terreno` | [settlement-world.js](../../src/settlement-world.js) | 134 KB | Rilievo, colline, biomi, foreste, paludi e acque della mappa | 101 | 13 |
| `Paesaggio disegnato` | [settlement-boundaries.js](../../src/settlement-boundaries.js)<br>[settlement-landscape.js](../../src/settlement-landscape.js) | 84 KB | Alberi, cespugli, rocce e segni sul terreno, per stagione | 146 | 47 |
| `Acque e regione` | [regional-biome-rules.js](../../src/regional-biome-rules.js)<br>[regional-demo.js](../../src/regional-demo.js)<br>[settlement-hydrology.js](../../src/settlement-hydrology.js)<br>[settlement-regional-landscape.js](../../src/settlement-regional-landscape.js) | 52 KB | Rete di drenaggio, composizione regionale, regole dei biomi, anteprime | 28 | 0 |
| `Costa` | [settlement-coast.js](../../src/settlement-coast.js)<br>[settlement-gulls.js](../../src/settlement-gulls.js) | 26 KB | Spiagge, scogli, onde; gabbiani | 14 | 6 |
| `Meteo` | [settlement-snow-tracks.js](../../src/settlement-snow-tracks.js)<br>[settlement-weather.js](../../src/settlement-weather.js) | 16 KB | Profili meteo e strati animati; impronte sulla neve | 30 | 12 |
| `Prototipi MARCH e campagna` | [march/campaign-engine.js](../../march/campaign-engine.js)<br>[march/campaign-scenarios.js](../../march/campaign-scenarios.js)<br>[march/engine.js](../../march/engine.js)<br>[march/ui.js](../../march/ui.js) | 59 KB | Prototipo strategico e motore di campagna, puri e deterministici; pagina `march/` e test. La pagina della campagna (#339) è successiva a questi numeri: vedi [Osservazioni](#osservazioni) | 70 | 0 |

**(parte)** vuol dire che il file è diviso tra più box in base al nome dei simboli che definisce. Quando quel file usa altri moduli, l'uso è attribuito al suo box principale.

## Dipendenze in uscita (questo modulo usa)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`core`](module-core.md) | 39 | `U`, `ctx`, `uid`, `dist`, `GRID`, `wrap`, `clamp`, … |
| [`builder`](module-builder.md) | 35 | `w2s`, `w2sRaw`, `rectDims`, `urbanArea`, `isPlanView`, `pathPolygon`, `projectPath`, … |
| [`render`](module-render.md) | 6 | `draw`, `towerDoorSpecs`, `ConquerWatersideModels`, `ConquerMesh3D.shadedHex`, `ConquerStoneColor.shade`, `squareTowerGroundDoorBlocked` |
| [`population`](module-population.md) | 6 | `navPerf`, `convexHull`, `nightFactor`, `peasantHash`, `PeasantMinHeap`, `invalidateNavigation` |
| [`economy`](module-economy.md) | 5 | `fieldPoints`, `fieldAllowed`, `fieldVoronoiQuad`, `ConquerIndustries.is`, `ConquerIndustries.definition` |
| [`app`](module-app.md) | 4 | `inBuild`, `markDirty`, `selectStructure`, `requestSceneDraw` |
| [`naval`](module-naval.md) | 2 | `ConquerPier.footprint`, `ConquerQuay.footprint` |
| [`ui`](module-ui.md) | 1 | `calendarDateFromDay` |
| [`combat`](module-combat.md) | 1 | `ConquerCombat.areaState` |

## Dipendenze in entrata (usano questo modulo)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`render`](module-render.md) | 56 | `drawGrid`, `roadList`, `seedRand`, `treesBare`, `drawTerrain`, `bushSeasonKey`, `drawBuildArea`, … |
| [`builder`](module-builder.md) | 37 | `drawTree`, `roadList`, `seedRand`, `biomeHash`, `isPrimaryRoad`, `wellMainRoads`, `drawUrbanHedge`, … |
| [`app`](module-app.md) | 33 | `currentWeather`, `puddleCacheKey`, `primaryRoadList`, `wellMainRouteId`, `sanitizeWellName`, `widenWatercourses`, `drawWeatherOverlay`, … |
| [`ui`](module-ui.md) | 28 | `treesBare`, `reliefStats`, `cloudLayerKey`, `wellMainRoads`, `ensureRoadPlan`, `generateRelief`, `manualRoadLegs`, … |
| [`economy`](module-economy.md) | 16 | `seedRand`, `biomeHash`, `spawnField`, `villageWells`, `pointInPolygon`, `wellDisplayName`, `seaBorderEntries`, … |
| [`population`](module-population.md) | 11 | `roadList`, `biomeHash`, `currentWeather`, `pointInPolygon`, `gatePointInPassage`, `ConquerCoast.rockAt`, `environmentContains`, … |
| [`combat`](module-combat.md) | 7 | `gatePassageInfo`, `forestNearestEdge`, `gatePointInPassage`, `environmentContains`, `environmentRevision`, `pointSegmentDistance`, `ConquerSnowTracks.observe` |
| [`naval`](module-naval.md) | 4 | `seedRand`, `ConquerCoast.rockAt`, `environmentContains`, `pointSegmentDistance` |
| [`core`](module-core.md) | 3 | `roadList`, `currentWeather`, `__CONQUER_REGIONAL_DEMO__` |
| [`siege`](module-siege.md) | 2 | `gatePassageInfo`, `pointSegmentDistance` |

## Osservazioni

- **Superficie:** 515 simboli esposti, 133 usati da altri moduli. Gli altri servono dentro il modulo oppure sono letti in modi che l'analisi non vede: HTML, stringhe, QA.
- **Dipendenze in entrambe le direzioni** con `builder` (35 in uscita, 37 in entrata), `render` (6 in uscita, 56 in entrata), `core` (39 in uscita, 3 in entrata), `app` (4 in uscita, 33 in entrata), `ui` (1 in uscita, 28 in entrata), `economy` (5 in uscita, 16 in entrata), `population` (6 in uscita, 11 in entrata), `combat` (1 in uscita, 7 in entrata), `naval` (2 in uscita, 4 in entrata).
- **Tre cose in un file.** `settlement-world.js` (134 KB, 227 globali) tiene insieme le primitive geometriche generiche (`pointInPolygon` è usata da 16 file di altri moduli, `pointSegmentDistance` da 15), la generazione del terreno e la rete stradale (119 simboli). Qui i box lo dividono per nome.
- **Il renderer conosce l'interno del paesaggio:** `render` legge 56 simboli di `world`.
- **Il prototipo MARCH in `march/` (`engine.js`, `ui.js`) non ha legami con il gioco.** La campagna sì, dal 24/12/2026 (#339, PR #385, dopo la fotografia di questa pagina): `march/campaign.html` carica il motore, l'avversario, l'adattatore CAMPAL e la vista (`campaign-view.js`, `campaign-ui.js`), e apre il gioco vero in una cornice, dove lo guida `src/campaign-mode.js`. Il motore di campagna non legge mai lo stato del gioco: vedi [docs/campaign.md](../campaign.md), «Vista e ponte».
