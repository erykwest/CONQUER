# Modulo `population` — Popolazione

> **Base:** `origin/main` `da80b8e0` (22/12/2026). Fotografia del codice presente, generata con il metodo descritto in [00-system-map.md](00-system-map.md#metodo-e-limiti): i numeri sono simboli distinti e sono limiti inferiori. ← [Mappa del sistema](00-system-map.md)

Gli abitanti: famiglie e demografia, routine quotidiane, navigazione a piedi sulla rete stradale, disegno delle figure civili e militari, guardaroba, persone negli eventi e nelle stanze, animali. Contiene anche il prototipo isolato CRIME (`crime/`). Domini: Settlement › Population, Governance › Crime.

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
  class p_core["Popolazione e famiglie"] {
    <<globali>>
    +peasantHash()
    +nightFactor()
    +solarIsNight()
    +completedSettlement()
    +fieldWorkAssignmentCache
    +… altri 45
  }
  class p_nav["Navigazione pedonale"] {
    <<globali>>
    +invalidateNavigation()
    +pointBlockedForPeasant()
    +navPerf
    +peasantSegmentClear()
    +peasantObstacleSnapshot()
    +… altri 36
  }
  class p_routines["Routine quotidiane"] {
    <<misto>>
    +pointAlongPath()
    +structureAccessPoint()
    +constructionWorkerPath()
    +peasantPath()
    +residentIdlePoint()
    +… altri 26
  }
  class p_figures["Figure e guardaroba"] {
    <<misto>>
    +worldPointVisible()
    +drawSoldierFigure()
    +soldierLivery()
    +militaryScale()
    +drawSoldierFigureUnmasked()
    +drawVillagerFigureUnmasked()
    +… altri 136
  }
  class p_people["Persone in scena"] {
    <<namespace>>
    +CourtPeople.draw()
    +Joust.draw()
    +EventPeople.draw()
    +WorkAnim.drawBuilders()
    +WorkAnim.drawWorkerUnmasked()
    +… altri 79
  }
  class p_animals["Animali"] {
    <<namespace>>
    +Livestock.lotKindForHouse()
    +Animals.SPECIES
    +Animals.drawAnimal()
    +Animals.card()
    +Livestock.draw()
    +… altri 22
  }
  class p_skel["Classi e mappe urbane"] {
    <<namespace>>
    +HeatmapOverlay.buildGrid()
    +HeatmapOverlay.extentOf()
    +HeatmapOverlay.grid()
    +HeatmapOverlay.mode()
    +HeatmapOverlay.MODES
    +… altri 3
  }
  class p_crime["Prototipo CRIME"] {
    <<namespace>>
    +Crime.advance()
    +Crime.FACILITIES
    +Crime.initial()
    +Crime.KEY
    +Crime.load()
    +… altri 9
  }
  class ext_builder["builder"]
  <<modulo>> ext_builder
  class ext_render["render"]
  <<modulo>> ext_render
  class ext_combat["combat"]
  <<modulo>> ext_combat
  class ext_core["core"]
  <<modulo>> ext_core
  p_people ..> p_figures : 15
  p_core ..> p_routines : 14
  p_figures ..> p_core : 12
  p_routines ..> p_nav : 8
  p_figures ..> p_people : 6
  p_people ..> p_core : 4
  p_animals ..> p_core : 3
  p_animals ..> p_routines : 3
  p_figures ..> ext_builder : 20
  ext_builder ..> p_core : 19
  p_people ..> ext_render : 12
  ext_render ..> p_core : 18
  p_figures ..> ext_combat : 5
  ext_combat ..> p_figures : 38
  p_core ..> ext_core : 32
  ext_core ..> p_core : 2
  style ext_builder fill:#eeeeee,stroke:#888888,color:#333333
  style ext_render fill:#eeeeee,stroke:#888888,color:#333333
  style ext_combat fill:#eeeeee,stroke:#888888,color:#333333
  style ext_core fill:#eeeeee,stroke:#888888,color:#333333
```

## Box e file

| Box | File | Dimensione | Ruolo | Simboli esposti | Usati da altri moduli |
|---|---|---|---|---|---|
| `Popolazione e famiglie` | [settlement-population-fields.js](../../src/settlement-population-fields.js)<br>[settlement-population-residents.js](../../src/settlement-population-residents.js)<br>[settlement-population.js](../../src/settlement-population.js) | 25 KB | Ciclo del giorno, famiglie, aspetto, contadini dei campi | 50 | 27 |
| `Navigazione pedonale` | [settlement-population-navigation.js](../../src/settlement-population-navigation.js) | 23 KB | Grafo stradale, percorsi, ostacoli | 41 | 11 |
| `Routine quotidiane` | [settlement-population-female.js](../../src/settlement-population-female.js)<br>[settlement-population-male.js](../../src/settlement-population-male.js)<br>[settlement-population-routines.js](../../src/settlement-population-routines.js) | 32 KB | Pianificazione degli spostamenti, cicli sociali di uomini e donne | 31 | 4 |
| `Figure e guardaroba` | [settlement-population-figures.js](../../src/settlement-population-figures.js)<br>[settlement-population-garrisons.js](../../src/settlement-population-garrisons.js)<br>[settlement-wardrobe.js](../../src/settlement-wardrobe.js) | 122 KB | Disegno di civili e soldati, abiti stagionali, occupanti dei cutaway e guarnigioni | 142 | 52 |
| `Persone in scena` | [settlement-court-people.js](../../src/settlement-court-people.js)<br>[settlement-events-joust.js](../../src/settlement-events-joust.js)<br>[settlement-events-people.js](../../src/settlement-events-people.js)<br>[settlement-staff-people.js](../../src/settlement-staff-people.js)<br>[settlement-work-anim.js](../../src/settlement-work-anim.js) | 120 KB | Tribunale, servitù del castello, pubblico degli eventi, giostra, animazioni di lavoro | 84 | 6 |
| `Animali` | [settlement-animals.js](../../src/settlement-animals.js)<br>[settlement-livestock.js](../../src/settlement-livestock.js) | 65 KB | Animazione procedurale degli animali, bestiame delle famiglie | 27 | 6 |
| `Classi e mappe urbane` | [settlement-civic-event-effects.js](../../src/settlement-civic-event-effects.js)<br>[settlement-heatmap-overlay.js](../../src/settlement-heatmap-overlay.js)<br>[settlement-social-classes.js](../../src/settlement-social-classes.js)<br>[settlement-urban-heatmaps.js](../../src/settlement-urban-heatmaps.js) | 28 KB | Classi civili, skeleton degli effetti degli eventi civici e delle heatmap urbane | 8 | 0 |
| `Prototipo CRIME` | [crime/engine.js](../../crime/engine.js)<br>[crime/ui.js](../../crime/ui.js) | 15 KB | Ordine pubblico simulato su fixture; pagina `crime/` | 14 | 0 |

## Dipendenze in uscita (questo modulo usa)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`builder`](module-builder.md) | 58 | `w2s`, `w2sRaw`, `rectDims`, `fieldGrid`, `urbanArea`, `urbanLots`, `isPlanView`, … |
| [`core`](module-core.md) | 57 | `U`, `ctx`, `dist`, `wrap`, `clamp`, `State`, `WORLD`, … |
| [`render`](module-render.md) | 24 | `ConquerCivic3D`, `ConquerWorld3D`, `ConquerEvents3D`, `ConquerAnimalViews`, `builtLoggiaWalkable`, `builtLoggiaStandPoint`, `ConquerWorld3D.active`, … |
| [`economy`](module-economy.md) | 14 | `fieldCrop`, `fieldPoints`, `fieldSlotDone`, `fieldCropReady`, `fieldSlotRelease`, `fieldWorkerRoute`, `fieldPrepareSeason`, … |
| [`world`](module-world.md) | 11 | `roadList`, `biomeHash`, `currentWeather`, `pointInPolygon`, `gatePointInPassage`, `ConquerCoast.rockAt`, `environmentContains`, … |
| [`combat`](module-combat.md) | 8 | `ConquerCombat.units`, `ConquerCombat.alarmMode`, `ConquerCombat.areaState`, `ConquerCombat.sheltered`, `ConquerCombat.civilPosition`, `ConquerSoldiers.drawLookouts`, `ConquerCombat.invalidateRoutes`, … |
| [`siege`](module-siege.md) | 8 | `ConquerSiege.mastio`, `ConquerSiege.shelters`, `ConquerSiege.gateClosed`, `ConquerWallPatrols.draw`, `ConquerCircle.invalidate`, `ConquerSiege.rubbleBlocks`, `ConquerSiege.shelterCapacity`, … |
| [`naval`](module-naval.md) | 3 | `ConquerQuay.footprint`, `ConquerFishers.isFisher`, `ConquerShips.windHeading` |
| [`ui`](module-ui.md) | 2 | `calendarDateFromDay`, `__conquerHeraldryCanvas` |

## Dipendenze in entrata (usano questo modulo)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`combat`](module-combat.md) | 54 | `navPerf`, `footTurn`, `footDepth`, `footViewOf`, `levyOutfit`, `peasantHash`, `manAtArmsKit`, … |
| [`render`](module-render.md) | 41 | `navPerf`, `convexHull`, `footViewOf`, `nightFactor`, `peasantHash`, `drawPeasants`, `solarIsNight`, … |
| [`builder`](module-builder.md) | 29 | `navPerf`, `convexHull`, `nightFactor`, `peasantHash`, `towerRoofApex`, `houseResidents`, `towerRoofShape`, … |
| [`economy`](module-economy.md) | 20 | `peasantHash`, `peasantPath`, `soldierLivery`, `ConquerAnimals`, `ConquerWorkAnim`, `roadNetworkPath`, `villagerLookKey`, … |
| [`devlab`](module-devlab.md) | 18 | `navPerf`, `footTurn`, `militaryScale`, `ConquerAnimals`, `FOOT_VIEW_NAMES`, `withStandardWind`, `drawSoldierFigure`, … |
| [`siege`](module-siege.md) | 11 | `nightFactor`, `peasantHash`, `houseResidents`, `peasantVisualDay`, `drawSoldierFigure`, `worldPointVisible`, `drawCastleSoldiers`, … |
| [`ui`](module-ui.md) | 7 | `peasantPathCache`, `invalidateNavigation`, `peasantPathSignature`, `housePopulationCapacity`, `fieldWorkAssignmentCache`, `ConquerSocialClasses.tierOfHouse`, `ConquerSocialClasses.householdHeadIds` |
| [`naval`](module-naval.md) | 7 | `villagerHair`, `ConquerWorkAnim`, `villagerLookKey`, `visualCycleFrac`, `worldPointVisible`, `drawSoldierFigureUnmasked`, `drawVillagerFigureUnmasked` |
| [`formation`](module-formation.md) | 6 | `navPerf`, `manAtArmsKit`, `knightCrestKind`, `invalidateNavigation`, `pointBlockedForPeasant`, `peasantObstacleSnapshot` |
| [`app`](module-app.md) | 6 | `navPerf`, `nightFactor`, `sunShadowState`, `invalidateNavigation`, `fieldWorkAssignmentCache`, `ConquerSocialClasses.migrateSave` |
| [`world`](module-world.md) | 6 | `navPerf`, `convexHull`, `nightFactor`, `peasantHash`, `PeasantMinHeap`, `invalidateNavigation` |
| [`core`](module-core.md) | 3 | `peasantHash`, `constructionWorkerPath`, `towerInnerRoofGeometry` |

## Osservazioni

- **Superficie:** 397 simboli esposti, 106 usati da altri moduli. Gli altri servono dentro il modulo oppure sono letti in modi che l'analisi non vede: HTML, stringhe, QA.
- **Dipendenze in entrambe le direzioni** con `builder` (58 in uscita, 29 in entrata), `render` (24 in uscita, 41 in entrata), `combat` (8 in uscita, 54 in entrata), `core` (57 in uscita, 3 in entrata), `economy` (14 in uscita, 20 in entrata), `siege` (8 in uscita, 11 in entrata), `world` (11 in uscita, 6 in entrata), `naval` (3 in uscita, 7 in entrata), `ui` (2 in uscita, 7 in entrata).
- **Le figure dei soldati stanno qui.** `settlement-population-figures.js` (76 KB) disegna sia i civili sia i soldati: 40 dei 54 simboli che `combat` usa da `population` servono alla sua resa grafica (`drawSoldierFigure`, `soldierLivery`, `militaryScale`…).
- **Geometria del castello fuori posto:** `settlement-population.js` definisce la geometria dei tetti delle torri (`towerRoofShape`, `squareTowerRoofGeometry`, `towerVisualTopHeight`), usata da `builder` e da `render`.
- Nessun altro modulo legge i simboli degli skeleton delle heatmap urbane e degli effetti degli eventi civici. L'analisi però non vede agganci per stringa o per eventi.
