# Modulo `ui` — Interfaccia

> **Base:** `origin/main` `da80b8e0` (22/12/2026). Fotografia del codice presente, generata con il metodo descritto in [00-system-map.md](00-system-map.md#metodo-e-limiti): i numeri sono simboli distinti e sono limiti inferiori. ← [Mappa del sistema](00-system-map.md)

L'interfaccia, in due generazioni che convivono: i pannelli classici scritti dentro il gioco e la UI v2 (`?ui=2`), che legge il gioco solo attraverso `ConquerGame`. Più input della mappa, calendario, minimappa, araldica e Codex. Dominio: Interface.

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
  class u_api["ConquerGame"] {
    <<namespace>>
    +commands
    +emit()
    +read
    +subscribe()
    +snapshot()
  }
  class u_shell["Shell UI v2"] {
    <<modulo ES>>
    +nessun globale esposto
  }
  class u_panels["Pannelli classici"] {
    <<misto>>
    +renderFunctionPanel()
    +Panels.escapeHtml()
    +Panels.open()
    +pan
    +siteLaborText()
    +… altri 9
  }
  class u_input["Input e Builder"] {
    <<globali>>
    +flushCameraInput()
    +finishCameraOrbit()
    +finishCanvasPan()
    +flushCameraOrbit()
    +flushCanvasPan()
    +… altri 13
  }
  class u_cal["Calendario e meteo"] {
    <<globali>>
    +calendarDateFromDay()
    +renderUI()
    +rotateCamera()
    +togglePause()
    +CALENDAR_EPOCH_DAY_OF_YEAR
    +… altri 40
  }
  class u_map["ConquerMinimap"] {
    <<namespace>>
    +minimappa di navigazione
  }
  class u_codex["Codex e Wiki"] {
    <<namespace>>
    +WikiHost.href()
    +WikiHost.open()
    +WikiHost.openSelection()
    +WikiHost.openTool()
    +Codex.categories
    +… altri 11
  }
  class u_herald["Araldica"] {
    <<script>>
    +editor SVG degli stemmi
  }
  class ext_core["core"]
  <<modulo>> ext_core
  class ext_builder["builder"]
  <<modulo>> ext_builder
  class ext_economy["economy"]
  <<modulo>> ext_economy
  class ext_app["app"]
  <<modulo>> ext_app
  u_api ..> u_cal : 5
  u_input ..> u_cal : 4
  u_shell ..> u_codex : 4
  u_panels ..> u_api : 3
  u_panels ..> ext_core : 73
  ext_core ..> u_cal : 2
  u_input ..> ext_builder : 31
  ext_builder ..> u_panels : 1
  u_panels ..> ext_economy : 19
  ext_economy ..> u_cal : 3
  u_input ..> ext_app : 14
  ext_app ..> u_cal : 16
  style ext_core fill:#eeeeee,stroke:#888888,color:#333333
  style ext_builder fill:#eeeeee,stroke:#888888,color:#333333
  style ext_economy fill:#eeeeee,stroke:#888888,color:#333333
  style ext_app fill:#eeeeee,stroke:#888888,color:#333333
```

## Box e file

| Box | File | Dimensione | Ruolo | Simboli esposti | Usati da altri moduli |
|---|---|---|---|---|---|
| `ConquerGame` | [ui/game-api.js](../../src/ui/game-api.js) | 22 KB | Confine tra gioco e UI v2: `snapshot()`, `subscribe()`, `commands` | 5 | 1 |
| `Shell UI v2` | [ui/alert-watchers.js](../../src/ui/alert-watchers.js)<br>[ui/alerts.js](../../src/ui/alerts.js)<br>[ui/i18n-it.js](../../src/ui/i18n-it.js)<br>[ui/shell.js](../../src/ui/shell.js) | 121 KB | Tavolette dell'interfaccia, centro avvisi, sonde, testi italiani | 0 | 0 |
| `Pannelli classici` | [settlement-app-rooms.js](../../src/settlement-app-rooms.js)<br>[settlement-panels.js](../../src/settlement-panels.js) | 109 KB | Centro di controllo, pannelli di torri, edifici e stanze | 14 | 2 |
| `Input e Builder` | [settlement-app-input.js](../../src/settlement-app-input.js)<br>[settlement-builder-ux.js](../../src/settlement-builder-ux.js) | 63 KB | Puntatore, strumenti di costruzione, menu del Builder | 18 | 1 |
| `Calendario e meteo` | [settlement-app-calendar-ui.js](../../src/settlement-app-calendar-ui.js) | 20 KB | Calendario, comandi meteo, ciclo di vita della mappa | 45 | 19 |
| `ConquerMinimap` | [settlement-minimap.js](../../src/settlement-minimap.js) | 12 KB | Minimappa | 0 | 0 |
| `Codex e Wiki` | [codex-catalog.js](../../src/codex-catalog.js)<br>[codex-host.js](../../src/codex-host.js)<br>[codex-wiki-content.js](../../src/codex-wiki-content.js)<br>[codex-wiki-editorial.js](../../src/codex-wiki-editorial.js)<br>[codex-wiki.js](../../src/codex-wiki.js)<br>[settlement-codex.js](../../src/settlement-codex.js) | 353 KB | Catalogo Codex, lettore modale, Wiki e testi generati dal vault | 16 | 0 |
| `Araldica` | [settlement-heraldry.js](../../src/settlement-heraldry.js) | 8 KB | Editor degli stemmi (SVG) | 0 | 0 |

## Dipendenze in uscita (questo modulo usa)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`core`](module-core.md) | 115 | `uid`, `dist`, `wrap`, `clamp`, `State`, `TYPES`, `WORLD`, … |
| [`builder`](module-builder.md) | 75 | `s2w`, `w2s`, `resize`, `w2sRaw`, `isPlanView`, `snapAnchor`, `gateRoadSnap`, … |
| [`economy`](module-economy.md) | 44 | `ConquerEconomy`, `ConquerCommerce`, `ConquerIndustries`, `ConquerEconomy.KIND`, `ConquerEconomy.reset`, `ConquerEducated.hire`, `ConquerIndustries.is`, … |
| [`world`](module-world.md) | 28 | `treesBare`, `reliefStats`, `cloudLayerKey`, `wellMainRoads`, `ensureRoadPlan`, `generateRelief`, `manualRoadLegs`, … |
| [`app`](module-app.md) | 19 | `inBuild`, `setTool`, `markDirty`, `saveLocal`, `structureAt`, `addStructure`, `pointerWorld`, … |
| [`siege`](module-siege.md) | 19 | `ConquerCircle`, `ConquerSiege.mastio`, `ConquerSiege.allowed`, `ConquerSiege.restore`, `ConquerSiege.transfer`, `ConquerSiege.bindPanel`, `ConquerSiege.doorStage`, … |
| [`render`](module-render.md) | 15 | `draw`, `ConquerEvents3D`, `ConquerEvents3D.is`, `ConquerGraphics.get`, `ConquerGraphics.set`, `ConquerHeraldryShapes`, `ConquerEvents3D.VENUES`, … |
| [`naval`](module-naval.md) | 14 | `ConquerPier`, `ConquerPier.is`, `ConquerQuay.is`, `ConquerPier.SPEC`, `ConquerQuay.make`, `ConquerQuay.SPEC`, `ConquerShipyard.is`, … |
| [`combat`](module-combat.md) | 12 | `ConquerGore.reset`, `ConquerCombat.units`, `ConquerCombat.restore`, `ConquerCombat.uiState`, `ConquerCombat.mapContacts`, `ConquerCombat.setAlarmMode`, `ConquerCombat.recruitKnight`, … |
| [`population`](module-population.md) | 7 | `peasantPathCache`, `invalidateNavigation`, `peasantPathSignature`, `housePopulationCapacity`, `fieldWorkAssignmentCache`, `ConquerSocialClasses.tierOfHouse`, `ConquerSocialClasses.householdHeadIds` |
| [`devlab`](module-devlab.md) | 2 | `ConquerRoadSignTests.hit`, `ConquerRoadSignTests.open` |

## Dipendenze in entrata (usano questo modulo)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`app`](module-app.md) | 18 | `simLast`, `simUiAt`, `renderUI`, `panCamera`, `simDrawAt`, `simLogicAt`, `simLogicDay`, … |
| [`combat`](module-combat.md) | 6 | `ConquerAlerts`, `seasonForMonth`, `calendarDateFromDay`, `renderFunctionPanel`, `ConquerGame.commands`, `__conquerHeraldryCanvas` |
| [`economy`](module-economy.md) | 5 | `renderUI`, `calendarDateFromDay`, `renderFunctionPanel`, `ConquerPanels.escapeHtml`, `CALENDAR_EPOCH_DAY_OF_YEAR` |
| [`render`](module-render.md) | 3 | `renderFunctionPanel`, `__conquerHeraldryCanvas`, `ConquerMinimap.requestDraw` |
| [`builder`](module-builder.md) | 2 | `renderFunctionPanel`, `__conquerHeraldryCanvas` |
| [`core`](module-core.md) | 2 | `renderUI`, `calendarDateFromDay` |
| [`population`](module-population.md) | 2 | `calendarDateFromDay`, `__conquerHeraldryCanvas` |
| [`siege`](module-siege.md) | 2 | `renderUI`, `renderFunctionPanel` |
| [`world`](module-world.md) | 1 | `calendarDateFromDay` |
| [`naval`](module-naval.md) | 1 | `renderFunctionPanel` |

## Osservazioni

- **Superficie:** 98 simboli esposti, 23 usati da altri moduli. Gli altri servono dentro il modulo oppure sono letti in modi che l'analisi non vede: HTML, stringhe, QA.
- **Dipendenze in entrambe le direzioni** con `core` (115 in uscita, 2 in entrata), `builder` (75 in uscita, 2 in entrata), `economy` (44 in uscita, 5 in entrata), `app` (19 in uscita, 18 in entrata), `world` (28 in uscita, 1 in entrata), `siege` (19 in uscita, 2 in entrata), `render` (15 in uscita, 3 in entrata), `combat` (12 in uscita, 6 in entrata), `naval` (14 in uscita, 1 in entrata), `population` (7 in uscita, 2 in entrata).
- **Convivono due interfacce.** I pannelli classici e l'input usano direttamente decine di globali: `settlement-app-rooms.js` 116 simboli da 27 file, `settlement-app-input.js` 94 da 29. `renderFunctionPanel` è chiamata da 17 file di altri moduli.
- **La UI v2 passa quasi tutta da `ConquerGame`,** ma `ui/shell.js` legge ancora direttamente `State`, `calendarDateFromDay`, `resize`, `ConquerCrossings.panel`, `ConquerDiplomacy.openLetter` e `ConquerWikiHost`.
- `codex-wiki-editorial.js` (319 KB) è generato dal vault `content/codex` e non va modificato a mano.
