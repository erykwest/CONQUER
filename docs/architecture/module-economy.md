# Modulo `economy` — Economia e commercio

> **Base:** `origin/main` `da80b8e0` (22/12/2026). Fotografia del codice presente, generata con il metodo descritto in [00-system-map.md](00-system-map.md#metodo-e-limiti): i numeri sono simboli distinti e sono limiti inferiori. ← [Mappa del sistema](00-system-map.md)

Il registro economico del signore e ciò che lo alimenta: produzione, magazzini, campi, industrie, tesoro e tasse, chiesa, scolarizzati, gilda, botteghe e mercato, trasporti, convogli e diplomazia. Domini: Settlement › Economy e Job manager; World › Trade e Diplomacy (vedi la nota nella [mappa](00-system-map.md#moduli)).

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
  class e_core["ConquerEconomy"] {
    <<namespace>>
    +weekday()
    +state()
    +reset()
    +population()
    +syncBuilderResources()
    +constructionWagePerWorkday()
    +… altri 41
  }
  class e_prod["Produzione e magazzini"] {
    <<misto>>
    +Industries.is()
    +Industries.definition()
    +fieldPoints()
    +Industries.groundLevel()
    +StorageYard.is()
    +… altri 71
  }
  class e_inst["Istituzioni"] {
    <<namespace>>
    +Educated.summary()
    +Church.bindPanel()
    +Educated.hire()
    +Treasury.issue()
    +Treasury.levyShare()
    +… altri 70
  }
  class e_market["Botteghe e mercato"] {
    <<namespace>>
    +Commerce.snapshot()
    +Commerce.WORKSHOP_KINDS
    +Commerce.worksiteForHouse()
    +Commerce.state()
    +MarketEconomy.COMMODITIES
    +… altri 42
  }
  class e_logi["Trasporti e convogli"] {
    <<namespace>>
    +Wagons.drawWagon()
    +Vehicles.makePath()
    +Haulage.reset()
    +Vehicles.route()
    +Vehicles.at()
    +… altri 66
  }
  class e_dipl["Diplomazia"] {
    <<misto>>
    +Diplomacy.openCaravans()
    +Diplomacy.draw()
    +Diplomacy.drawCard()
    +Diplomacy.openLetter()
    +Diplomacy.reset()
    +… altri 15
  }
  class ext_ui["ui"]
  <<modulo>> ext_ui
  class ext_builder["builder"]
  <<modulo>> ext_builder
  class ext_core["core"]
  <<modulo>> ext_core
  class ext_population["population"]
  <<modulo>> ext_population
  e_core ..> e_prod : 9
  e_core ..> e_inst : 8
  e_prod ..> e_core : 7
  e_logi ..> e_core : 5
  e_logi ..> e_market : 4
  e_market ..> e_core : 3
  e_market ..> e_inst : 3
  e_core ..> e_logi : 3
  e_inst ..> ext_ui : 2
  ext_ui ..> e_core : 14
  e_prod ..> ext_builder : 20
  ext_builder ..> e_prod : 11
  e_prod ..> ext_core : 18
  ext_core ..> e_core : 8
  e_prod ..> ext_population : 10
  ext_population ..> e_prod : 9
  style ext_ui fill:#eeeeee,stroke:#888888,color:#333333
  style ext_builder fill:#eeeeee,stroke:#888888,color:#333333
  style ext_core fill:#eeeeee,stroke:#888888,color:#333333
  style ext_population fill:#eeeeee,stroke:#888888,color:#333333
```

## Box e file

| Box | File | Dimensione | Ruolo | Simboli esposti | Usati da altri moduli |
|---|---|---|---|---|---|
| `ConquerEconomy` | [settlement-economy.js](../../src/settlement-economy.js) | 62 KB | Coorti aggregate e contabilità periodica deterministica: il registro canonico | 47 | 27 |
| `Produzione e magazzini` | [settlement-fields.js](../../src/settlement-fields.js)<br>[settlement-forestry.js](../../src/settlement-forestry.js)<br>[settlement-industries.js](../../src/settlement-industries.js)<br>[settlement-storage-yard.js](../../src/settlement-storage-yard.js) | 52 KB | Deposito, disboscamento, industrie, lavoro nei campi | 76 | 40 |
| `Istituzioni` | [settlement-church.js](../../src/settlement-church.js)<br>[settlement-educated.js](../../src/settlement-educated.js)<br>[settlement-guild.js](../../src/settlement-guild.js)<br>[settlement-treasury.js](../../src/settlement-treasury.js) | 41 KB | Erario e decreti, chiesa, scolarizzati, gilda | 75 | 11 |
| `Botteghe e mercato` | [settlement-commerce.js](../../src/settlement-commerce.js)<br>[settlement-market-economy.js](../../src/settlement-market-economy.js)<br>[settlement-urban-economy.js](../../src/settlement-urban-economy.js) | 37 KB | Botteghe artigiane L2, mercato dei beni L3, commercio | 47 | 3 |
| `Trasporti e convogli` | [settlement-convoys.js](../../src/settlement-convoys.js)<br>[settlement-haulage.js](../../src/settlement-haulage.js)<br>[settlement-sea-convoys.js](../../src/settlement-sea-convoys.js)<br>[settlement-vehicles.js](../../src/settlement-vehicles.js)<br>[settlement-wagons.js](../../src/settlement-wagons.js) | 70 KB | Convogli del signore, carri, veicoli, carrettieri, navi mercantili | 71 | 15 |
| `Diplomazia` | [settlement-diplomacy.js](../../src/settlement-diplomacy.js) | 22 KB | Corriere diplomatico, carovane, colombaia | 20 | 7 |

## Dipendenze in uscita (questo modulo usa)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`core`](module-core.md) | 26 | `U`, `ctx`, `dist`, `wrap`, `clamp`, `State`, `WORLD`, … |
| [`builder`](module-builder.md) | 25 | `w2s`, `w2sRaw`, `urbanArea`, `urbanClip`, `urbanLots`, `pathPolygon`, `projectPath`, … |
| [`population`](module-population.md) | 20 | `peasantHash`, `peasantPath`, `soldierLivery`, `ConquerAnimals`, `ConquerWorkAnim`, `roadNetworkPath`, `villagerLookKey`, … |
| [`world`](module-world.md) | 16 | `seedRand`, `biomeHash`, `spawnField`, `villageWells`, `pointInPolygon`, `wellDisplayName`, `seaBorderEntries`, … |
| [`combat`](module-combat.md) | 8 | `ConquerCombat.enemy`, `ConquerMounted2D.card`, `ConquerCombat.alarmMode`, `ConquerCombat.areaState`, `ConquerMounted2D.viewAt`, `ConquerSoldiers.enlisted`, `ConquerCombat.refreshLevy`, … |
| [`naval`](module-naval.md) | 8 | `ConquerFleet`, `ConquerSeaNav`, `ConquerShips.lower`, `ConquerShips.raise`, `ConquerShipyard.daily`, `ConquerShipyard.demand`, `ConquerFishers.isFisher`, … |
| [`ui`](module-ui.md) | 5 | `renderUI`, `calendarDateFromDay`, `renderFunctionPanel`, `ConquerPanels.escapeHtml`, `CALENDAR_EPOCH_DAY_OF_YEAR` |
| [`render`](module-render.md) | 5 | `ConquerWorld3D`, `towerDoorSpecs`, `ConquerMountedViews`, `ConquerWorld3D.active`, `ConquerLOD.militaryTier` |
| [`app`](module-app.md) | 4 | `inBuild`, `markDirty`, `scheduleLocalSave`, `markStructureDirty` |
| [`siege`](module-siege.md) | 4 | `ConquerSiege.mastio`, `ConquerInfirmary.care`, `ConquerSiege.capacity`, `ConquerSiege.spareHorses` |

## Dipendenze in entrata (usano questo modulo)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`ui`](module-ui.md) | 44 | `ConquerEconomy`, `ConquerCommerce`, `ConquerIndustries`, `ConquerEconomy.KIND`, `ConquerEconomy.reset`, `ConquerEducated.hire`, `ConquerIndustries.is`, … |
| [`app`](module-app.md) | 18 | `tickFields`, `ConquerConvoys.tick`, `ConquerEconomy.bind`, `ConquerEconomy.tick`, `ConquerHaulage.tick`, `ConquerEconomy.reset`, `ConquerForestry.tick`, … |
| [`render`](module-render.md) | 18 | `fieldPoints`, `drawFieldWork`, `ConquerHaulage.draw`, `ConquerEconomy.state`, `ConquerIndustries.is`, `ConquerStorageYard.is`, `ConquerIndustries.TYPES`, … |
| [`population`](module-population.md) | 14 | `fieldCrop`, `fieldPoints`, `fieldSlotDone`, `fieldCropReady`, `fieldSlotRelease`, `fieldWorkerRoute`, `fieldPrepareSeason`, … |
| [`builder`](module-builder.md) | 12 | `fieldLayout`, `fieldPoints`, `ConquerEconomy`, `drawFieldGround`, `ConquerIndustries.is`, `ConquerStorageYard.is`, `ConquerIndustries.TYPES`, … |
| [`core`](module-core.md) | 10 | `ConquerEconomy.state`, `ConquerIndustries.is`, `ConquerEconomy.canBuild`, `ConquerEconomy.spendBuild`, `ConquerEconomy.refundBuild`, `ConquerIndustries.definition`, `ConquerEconomy.availableBuilderIds`, … |
| [`devlab`](module-devlab.md) | 9 | `ConquerConvoys`, `ConquerCommerce`, `ConquerEconomy.GOODS`, `ConquerEconomy.state`, `ConquerVehicles.tick`, `ConquerWagons.drawWagon`, `ConquerVehicles.makePath`, … |
| [`combat`](module-combat.md) | 9 | `ConquerEconomy`, `ConquerVehicles.at`, `ConquerEconomy.state`, `ConquerDiplomacy.draw`, `ConquerVehicles.route`, `ConquerCommerce.snapshot`, `ConquerVehicles.makePath`, … |
| [`world`](module-world.md) | 5 | `fieldPoints`, `fieldAllowed`, `fieldVoronoiQuad`, `ConquerIndustries.is`, `ConquerIndustries.definition` |
| [`siege`](module-siege.md) | 2 | `ConquerEconomy.state`, `ConquerEconomy.population` |
| [`naval`](module-naval.md) | 1 | `ConquerSeaConvoys.step` |

## Osservazioni

- **Superficie:** 336 simboli esposti, 103 usati da altri moduli. Gli altri servono dentro il modulo oppure sono letti in modi che l'analisi non vede: HTML, stringhe, QA.
- **Dipendenze in entrambe le direzioni** con `ui` (5 in uscita, 44 in entrata), `builder` (25 in uscita, 12 in entrata), `core` (26 in uscita, 10 in entrata), `population` (20 in uscita, 14 in entrata), `render` (5 in uscita, 18 in entrata), `app` (4 in uscita, 18 in entrata), `world` (16 in uscita, 5 in entrata), `combat` (8 in uscita, 9 in entrata), `naval` (8 in uscita, 1 in entrata), `siege` (4 in uscita, 2 in entrata).
- **`ConquerEconomy` è il registro canonico** (lo dichiara il file stesso): 47 membri, letto da 25 file di altri moduli.
- **I pannelli leggono l'economia senza passare dalla game API:** `ui` usa 44 simboli di `economy`, perché i pannelli classici e le stanze leggono direttamente `ConquerTreasury`, `ConquerChurch`, `ConquerGuild`, `ConquerStorageYard`…
- **La diplomazia disegna da sé corrieri e carovane:** usa 6 simboli di `population` e 3 di `render`.
