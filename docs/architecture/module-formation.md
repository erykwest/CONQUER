# Modulo `formation` — Formazioni

> **Base:** `origin/main` `da80b8e0` (22/12/2026). Fotografia del codice presente, generata con il metodo descritto in [00-system-map.md](00-system-map.md#metodo-e-limiti): i numeri sono simboli distinti e sono limiti inferiori. ← [Mappa del sistema](00-system-map.md)

I reggimenti in formazione e l'intelligenza artificiale di battaglia. Il motore ([formation-core.js](../../src/combat-formation/formation-core.js)) non tocca DOM né renderer, gira anche in Node e riceve terreno e collisioni da un adattatore `world` iniettato ([API](../combat-formation/API.md)). Dominio: Military › Formations.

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
  class f_core["ConquerFormation"] {
    <<namespace>>
    +angDiff()
    +BREAK
    +buildSlots()
    +CHARGE
    +CLASSES
    +createEngine()
    +… altri 10
  }
  class f_ai["ConquerBattleAI"] {
    <<namespace>>
    +CFG
    +createBattleAI()
    +STANCES
    +version
  }
  class f_cmd["ConquerBattleCommander"] {
    <<namespace>>
    +CFG
    +createCommander()
    +DOCTRINES
    +version
  }
  class f_game["formation-game.js"] {
    <<adattatore>>
    +FormationGame.owns()
    +FormationGame.chargingAgainst()
    +FormationGame.handleGroupAttack()
    +FormationGame.handleGroupMove()
    +FormationGame.lancingOf()
    +… altri 25
  }
  class f_panel["formation-panel.js"] {
    <<DOM>>
    +FormationPanel.sync()
    +FormationPanel.hide()
  }
  class f_dev["ConquerCampalBattle"] {
    <<namespace>>
    +start()
    +startAI()
    +startCharges()
    +startCrossbow()
    +aiOrders()
    +… altri 5
  }
  class ext_combat["combat"]
  <<modulo>> ext_combat
  class ext_population["population"]
  <<modulo>> ext_population
  class ext_builder["builder"]
  <<modulo>> ext_builder
  class ext_app["app"]
  <<modulo>> ext_app
  f_dev ..> f_game : 8
  f_game ..> ext_combat : 4
  ext_combat ..> f_game : 8
  f_game ..> ext_population : 3
  f_dev ..> ext_builder : 3
  ext_app ..> f_dev : 4
  style ext_combat fill:#eeeeee,stroke:#888888,color:#333333
  style ext_population fill:#eeeeee,stroke:#888888,color:#333333
  style ext_builder fill:#eeeeee,stroke:#888888,color:#333333
  style ext_app fill:#eeeeee,stroke:#888888,color:#333333
```

## Box e file

| Box | File | Dimensione | Ruolo | Simboli esposti | Usati da altri moduli |
|---|---|---|---|---|---|
| `ConquerFormation` | [combat-formation/formation-core.js](../../src/combat-formation/formation-core.js) | 84 KB | Motore di movimento delle formazioni: slot, fronti, spinta della linea, morale | 16 | 0 |
| `ConquerBattleAI` | [combat-formation/formation-ai.js](../../src/combat-formation/formation-ai.js) | 25 KB | IA di battaglia per reggimenti, sopra il motore | 4 | 0 |
| `ConquerBattleCommander` | [combat-formation/formation-commander.js](../../src/combat-formation/formation-commander.js) | 14 KB | Comandante d'armata: un generale per lato | 4 | 0 |
| `formation-game.js` | [combat-formation/formation-game.js](../../src/combat-formation/formation-game.js) | 13 KB | Adattatore tra il motore di formazione e il motore di combattimento | 30 | 8 |
| `formation-panel.js` | [combat-formation/formation-panel.js](../../src/combat-formation/formation-panel.js) | 4 KB | Barra dei comandi di reggimento (solo DOM) | 2 | 1 |
| `ConquerCampalBattle` | [dev-campal-battle.js](../../src/dev-campal-battle.js) | 12 KB | Scenario DEV «battaglia campale», fixture del benchmark | 10 | 4 |

## Dipendenze in uscita (questo modulo usa)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`combat`](module-combat.md) | 8 | `ConquerCombat`, `ConquerCombatAnim`, `ConquerCombatRules`, `ConquerCombat.restore`, `ConquerCombatRules.MAX_B`, `ConquerCombat.threatState`, `ConquerCombatAppearance.typeOf`, … |
| [`population`](module-population.md) | 6 | `navPerf`, `manAtArmsKit`, `knightCrestKind`, `invalidateNavigation`, `pointBlockedForPeasant`, `peasantObstacleSnapshot` |
| [`builder`](module-builder.md) | 5 | `w2s`, `clearReliefBandCache`, `ConquerWallWalk.invalidate`, `terrainSegmentCrossesCliff`, `ConquerCrossings.segmentCanCrossCliff` |
| [`core`](module-core.md) | 3 | `wrap`, `State`, `invalidateSceneCache` |
| [`siege`](module-siege.md) | 1 | `ConquerSiege.restore` |
| [`render`](module-render.md) | 1 | `draw` |

## Dipendenze in entrata (usano questo modulo)

| Modulo | Simboli | Esempi |
|---|---|---|
| [`combat`](module-combat.md) | 9 | `ConquerFormationGame.owns`, `ConquerFormationGame.tick`, `ConquerFormationPanel.sync`, `ConquerFormationGame.moraleOf`, `ConquerFormationGame.lancingOf`, `ConquerFormationGame.suppressedOf`, `ConquerFormationGame.chargingAgainst`, … |
| [`app`](module-app.md) | 4 | `ConquerCampalBattle.start`, `ConquerCampalBattle.startAI`, `ConquerCampalBattle.startCharges`, `ConquerCampalBattle.startCrossbow` |

## Osservazioni

- **Superficie:** 66 simboli esposti, 13 usati da altri moduli. Gli altri servono dentro il modulo oppure sono letti in modi che l'analisi non vede: HTML, stringhe, QA.
- **Dipendenze in entrambe le direzioni** con `combat` (8 in uscita, 9 in entrata).
- **Agganciato al combattimento attraverso un solo adattatore.** `settlement-combat.js` chiama a ogni tick `ConquerFormationGame.tick()`, `.owns()`, `.handleGroupMove()` e `.handleGroupAttack()`, e le regole del combattimento leggono `.moraleOf()`, `.chargingAgainst()` e gli altri stati dei reggimenti: 9 simboli in tutto. I tre motori (`ConquerFormation`, `ConquerBattleAI`, `ConquerBattleCommander`) non sono letti da nessun altro modulo, perché li usa solo `formation-game.js`.
- **Il motore non legge globali:** `formation-core.js` non usa nulla di altri moduli. L'IA legge solo `ConquerCombatRules`; il resto dei 24 simboli in uscita viene dall'adattatore, dalla barra comandi e dallo scenario DEV.
- Il namespace `ConquerFormationGame` è pubblicato attraverso un alias di `window` (`const W = …`); l'analisi riconosce questi alias.
