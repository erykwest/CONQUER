# Modulo `app` — Runtime: loop, salvataggi, audio

> **Base:** `origin/main` `da80b8e0` (22/12/2026). Fotografia del codice presente, generata con il metodo descritto in [00-system-map.md](00-system-map.md#metodo-e-limiti): i numeri sono simboli distinti e sono limiti inferiori. ← [Mappa del sistema](00-system-map.md)

Il programma che fa girare il gioco: avvio e scorciatoie, loop di simulazione e del frame, salvataggi locali e cloud con le migrazioni, più il motore audio. Quattro dei file sono stati estratti «verbatim» da `settlement-app.js` e condividono ancora gli stessi globali. Domini: Engine › Simulation, Persistence, Audio.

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
  class app_main["settlement-app.js"] {
    <<globali>>
    +markDirty()
    +selectedStructure()
    +selectStructure()
    +inBuild()
    +deleteStructure()
    +… altri 18
  }
  class app_sim["Loop di simulazione"] {
    <<globali>>
    +requestSceneDraw()
    +cameraChanged()
    +runSettlementMaintenance()
    +adaptiveVisualFrameMs
    +COMPLETION_ROAD_BUDGET_MS
    +… altri 14
  }
  class app_persist["Salvataggi"] {
    <<globali>>
    +scheduleLocalSave()
    +saveLocal()
    +initSupabase()
    +loadLocal()
    +saveCloud()
    +… altri 13
  }
  class app_boot["Avvio e telemetria"] {
    <<script>>
    +nessun simbolo esposto
  }
  class app_audio["Motore audio"] {
    <<namespace>>
    +Music.setSeason()
    +Music.catalog
    +Sound.layers
    +Music.next()
    +Sound.notify()
    +… altri 22
  }
  class app_bridge["ConquerSoundBridge"] {
    <<namespace>>
    +tick()
    +getZoom()
    +setZoom()
  }
  class app_cans["ConquerCANS"] {
    <<namespace>>
    +skeleton non caricato dal gioco
  }
  class ext_builder["builder"]
  <<modulo>> ext_builder
  class ext_core["core"]
  <<modulo>> ext_core
  class ext_ui["ui"]
  <<modulo>> ext_ui
  class ext_world["world"]
  <<modulo>> ext_world
  app_boot ..> app_persist : 4
  app_main ..> ext_builder : 30
  ext_builder ..> app_main : 14
  app_persist ..> ext_core : 31
  ext_core ..> app_main : 1
  app_sim ..> ext_ui : 15
  ext_ui ..> app_main : 15
  app_sim ..> ext_world : 15
  ext_world ..> app_main : 3
  style ext_builder fill:#eeeeee,stroke:#888888,color:#333333
  style ext_core fill:#eeeeee,stroke:#888888,color:#333333
  style ext_ui fill:#eeeeee,stroke:#888888,color:#333333
  style ext_world fill:#eeeeee,stroke:#888888,color:#333333
```

## Box e file

| Box | File | Dimensione | Ruolo | Simboli esposti | Usati da altri moduli |
|---|---|---|---|---|---|
| `settlement-app.js` | [settlement-app.js](../../src/settlement-app.js) | 19 KB | Ridimensionamento, invalidazione dei grafi, normalizzazione delle strutture | 23 | 20 |
| `Loop di simulazione` | [settlement-app-simulation.js](../../src/settlement-app-simulation.js) | 17 KB | Loop su requestAnimationFrame: tick logico, giornaliero, manutenzione, disegno, salvataggio | 19 | 3 |
| `Salvataggi` | [settlement-app-persistence.js](../../src/settlement-app-persistence.js) | 23 KB | Migrazioni dei salvataggi, salvataggio locale, sincronizzazione cloud | 18 | 2 |
| `Avvio e telemetria` | [api/telemetry.js](../../api/telemetry.js)<br>[settlement-app-bootstrap.js](../../src/settlement-app-bootstrap.js) | 2 KB | Scorciatoie da tastiera e avvio; funzione serverless di telemetria (disattivata) | 0 | 0 |
| `Motore audio` | [settlement-music-catalog.js](../../src/settlement-music-catalog.js)<br>[settlement-music.js](../../src/settlement-music.js)<br>[settlement-sound-catalog.js](../../src/settlement-sound-catalog.js)<br>[settlement-sound.js](../../src/settlement-sound.js) | 17 KB | Mixer Web Audio a quattro bus e musica stagionale, senza dipendenze dalla simulazione | 27 | 0 |
| `ConquerSoundBridge` | [settlement-sound-bridge.js](../../src/settlement-sound-bridge.js) | 3 KB | Adattatore: legge `State` e pilota il mixer | 3 | 0 |
| `ConquerCANS` | [settlement-cans.js](../../src/settlement-cans.js) | 17 KB | Skeleton CANS V0.1, solo stato logico; caricato solo dai test | 0 | 0 |

## Dipendenze in uscita (questo modulo usa)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`core`](module-core.md) | 53 | `uid`, `dist`, `clamp`, `State`, `BIOMES`, `canvas`, `wallTier`, … |
| [`builder`](module-builder.md) | 41 | `fit`, `s2w`, `resize`, `rectDims`, `worldDepth`, `isWellCivic`, `urbanLotFor`, … |
| [`world`](module-world.md) | 33 | `currentWeather`, `puddleCacheKey`, `primaryRoadList`, `wellMainRouteId`, `sanitizeWellName`, `widenWatercourses`, `drawWeatherOverlay`, … |
| [`ui`](module-ui.md) | 18 | `simLast`, `simUiAt`, `renderUI`, `panCamera`, `simDrawAt`, `simLogicAt`, `simLogicDay`, … |
| [`economy`](module-economy.md) | 18 | `tickFields`, `ConquerConvoys.tick`, `ConquerEconomy.bind`, `ConquerEconomy.tick`, `ConquerHaulage.tick`, `ConquerEconomy.reset`, `ConquerForestry.tick`, … |
| [`siege`](module-siege.md) | 9 | `ConquerSiege.tick`, `ConquerSiege.restore`, `ConquerTrebuchets.tick`, `ConquerCircle.invalidate`, `ConquerSiege.sanitizeRooms`, `ConquerCircle.updateControl`, `ConquerSiege.needsAnimation`, … |
| [`combat`](module-combat.md) | 6 | `ConquerCombat.tick`, `ConquerCombat.restore`, `ConquerCombat.serialize`, `ConquerCombatAnim.active`, `ConquerCombat.invalidateRoutes`, `ConquerSoldiers.needsAnimation` |
| [`population`](module-population.md) | 6 | `navPerf`, `nightFactor`, `sunShadowState`, `invalidateNavigation`, `fieldWorkAssignmentCache`, `ConquerSocialClasses.migrateSave` |
| [`naval`](module-naval.md) | 5 | `ConquerPier.is`, `ConquerQuay.is`, `ConquerPier.validate`, `ConquerQuay.validate`, `ConquerQuay.faceWallOut` |
| [`formation`](module-formation.md) | 4 | `ConquerCampalBattle.start`, `ConquerCampalBattle.startAI`, `ConquerCampalBattle.startCharges`, `ConquerCampalBattle.startCrossbow` |
| [`render`](module-render.md) | 3 | `draw`, `ConquerStoneColor.normalized`, `ConquerAmbientLight.isTransitioning` |
| [`devlab`](module-devlab.md) | 1 | `ConquerRoadSignTests.tick` |

## Dipendenze in entrata (usano questo modulo)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`ui`](module-ui.md) | 19 | `inBuild`, `setTool`, `markDirty`, `saveLocal`, `structureAt`, `addStructure`, `pointerWorld`, … |
| [`builder`](module-builder.md) | 15 | `inBuild`, `setTool`, `flipGate`, `turnGate`, `markDirty`, `turnTower`, `addStructure`, … |
| [`combat`](module-combat.md) | 10 | `setTool`, `markDirty`, `structureAt`, `ConquerSound`, `pointerWorld`, `pointerScreen`, `selectStructure`, … |
| [`devlab`](module-devlab.md) | 5 | `ConquerMusic`, `ConquerSound`, `scheduleLocalSave`, `ConquerSoundBridge`, `ConquerSoundCatalog` |
| [`economy`](module-economy.md) | 4 | `inBuild`, `markDirty`, `scheduleLocalSave`, `markStructureDirty` |
| [`world`](module-world.md) | 4 | `inBuild`, `markDirty`, `selectStructure`, `requestSceneDraw` |
| [`siege`](module-siege.md) | 4 | `markDirty`, `requestSceneDraw`, `scheduleLocalSave`, `selectedStructure` |
| [`render`](module-render.md) | 4 | `markDirty`, `saveLocal`, `requestSceneDraw`, `rotatePointStructure` |
| [`naval`](module-naval.md) | 3 | `saveLocal`, `requestSceneDraw`, `scheduleLocalSave` |
| [`core`](module-core.md) | 1 | `markDirty` |

## Osservazioni

- **Superficie:** 90 simboli esposti, 25 usati da altri moduli. Gli altri servono dentro il modulo oppure sono letti in modi che l'analisi non vede: HTML, stringhe, QA.
- **Dipendenze in entrambe le direzioni** con `builder` (41 in uscita, 15 in entrata), `core` (53 in uscita, 1 in entrata), `ui` (18 in uscita, 19 in entrata), `world` (33 in uscita, 4 in entrata), `economy` (18 in uscita, 4 in entrata), `combat` (6 in uscita, 10 in entrata), `siege` (9 in uscita, 4 in entrata), `naval` (5 in uscita, 3 in entrata), `render` (3 in uscita, 4 in entrata), `devlab` (1 in uscita, 5 in entrata).
- **Divisione per file, non per dipendenze.** `settlement-app-simulation.js`, `-persistence.js` e `-bootstrap.js` (e in `ui` anche `-input.js`, `-calendar-ui.js` e `-rooms.js`) sono stati estratti «verbatim» da `settlement-app.js`. Per questo `app` e `ui` si usano a vicenda (18 e 19 simboli).
- **I salvataggi conoscono l'interno degli altri moduli:** `Salvataggi` usa direttamente 31 simboli di `core`, 13 di `world`, 11 di `builder` e 7 di `economy`.
- **L'audio è il pezzo più pulito:** `settlement-sound.js` non dipende né dalla simulazione né dal render, e solo il bridge legge `State`.
- `settlement-cans.js` non è caricato da nessuna pagina: lo usa solo `qa/cans-regression.cjs`.
