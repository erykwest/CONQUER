# CONQUER — Audit architetturale e piano di riordino

> **Base:** `origin/main` `da80b8e0` (22/12/2026). **Stato: PROPOSTO.** Le criticità sono misurate sul codice con il metodo di [00-system-map.md](00-system-map.md#metodo-e-limiti); il piano è una proposta, non una decisione. Questo documento non è un backlog: un passo diventa lavoro solo quando viene registrato nel [BACKLOG](../context/BACKLOG.md) con un ID, e la stratificazione proposta diventa un vincolo solo se entra in [DECISIONS](../context/DECISIONS.md). ← [Mappa del sistema](00-system-map.md)

Materiale esistente di cui questo audit tiene conto, senza ripeterlo:

- [BACKLOG › AUDIT-261113 · Semplificazione e suddivisione](../context/BACKLOG.md) (13/11/2026): helper da portare in `ConquerUtil` e file da dividere. Le voci ancora aperte sono riprese qui con i numeri di oggi.
- Branch `refactor/architecture-20261119` (**non mergiato**): `ConquerBuilderCommands` (ARCH-01), modelli indicizzati, una sola implementazione delle facciate; revisione in `docs/ARCHITECTURE-REVIEW-2026-11-19.md` su quel branch.
- Branch `refactor/extended-ecc-20261124` (**non mergiato**): «separate shared runtime contracts and persistence».
- [RETIRE-25D-PLAN.md](../RETIRE-25D-PLAN.md) e [HARDENING-2026-11-19.md](../HARDENING-2026-11-19.md).

## Sintesi

- **Un solo grande ciclo.** 130 dei 191 file di codice formano un'unica componente fortemente connessa. Fra i 13 moduli, 54 delle 70 coppie collegate dipendono l'una dall'altra in entrambe le direzioni.
- **Il 18% dei legami va «all'indietro».** Rispetto alla stratificazione proposta qui sotto, 402 dei 2.286 simboli che attraversano un confine di modulo vanno da uno strato basso verso uno più alto.
- **Alcuni servizi stanno nel modulo sbagliato:**
  - la proiezione mondo → schermo sta in `settlement-castle.js`;
  - le specifiche geometriche delle torri e delle logge stanno in `settlement-architecture.js`, che è nel rendering;
  - la geometria dei tetti delle torri sta in `settlement-population.js`;
  - i pittori dei soldati stanno in `settlement-population-figures.js`;
  - il motore dei cantieri sta in `settlement-core.js`.
- **Quanto pesano, misurato:** i primi cinque passi del piano, che spostano questi servizi e sostituiscono le chiamate verso l'alto con segnali, toccano 134 dei 402 legami all'indietro; con i passi 7, 8 e 10 si arriva a 207. Il resto è soprattutto codice di disegno dentro i moduli di dominio (passo 11).
- **Cinque file concentrano le responsabilità:** `settlement-core.js`, `settlement-world3d.js`, `settlement-world.js`, `settlement-combat.js` e `settlement-castle.js`.
- **Duplicati:** 61 gruppi di funzioni identiche token per token in file diversi. Gli helper di base sono riscritti a mano (`clamp` in 17 file oltre a `core`, `lerp` in 14, `hash` in 11 oltre a `ConquerUtil`), anche dove esiste già una versione condivisa.

## 1. Dipendenze circolari

### 1.1 La stratificazione di riferimento (PROPOSTO)

Per dire che un legame va «all'indietro» serve un ordine. Quello proposto segue i domini già documentati e il modo in cui il codice viene caricato; uno strato usa solo gli strati sotto di sé.

| Strato | Moduli | Contenuto |
|---|---|---|
| 0 | `core` | Stato della partita, costanti, utilità pure |
| 1 | *geometria e proiezione* (oggi non esiste) | Primitive geometriche, proiezione mondo ↔ schermo, quota del terreno |
| 2 | `world` | Territorio: rilievo, acque, strade |
| 3 | `builder` | Strutture: geometria, piazzamento, città |
| 4 | `population`, `economy`, `combat`, `formation`, `siege`, `naval` | Domini di gioco; tra loro sono ammessi legami laterali, ma non cicli |
| 5 | `render`, `ui` | Presentazione |
| 6 | `app` | Orchestrazione: loop, salvataggi, avvio |
| — | `devlab` | Strumenti di sviluppo: nessun modulo di gioco deve dipenderne |

### 1.2 I cicli più forti

Il diagramma mostra le coppie di moduli che si usano a vicenda con almeno 10 simboli in ciascuna direzione. L'etichetta `x / y` segue l'ordine della tabella sotto il diagramma: x simboli da A a B, y da B ad A. Tutte le 54 coppie sono nella [matrice della mappa](00-system-map.md#matrice-completa).

```mermaid
---
config:
  layout: elk
  elk:
    nodePlacementStrategy: NETWORK_SIMPLEX
  flowchart:
    curve: rounded
---
flowchart TD
  app["app"]
  ui["ui"]
  render["render"]
  combat["combat"]
  siege["siege"]
  naval["naval"]
  economy["economy"]
  population["population"]
  builder["builder"]
  world["world"]
  core["core"]

  builder <-->|47 / 174| render
  builder <-->|37 / 35| world
  builder <-->|29 / 58| population
  population <-->|24 / 41| render
  app <-->|18 / 19| ui
  builder <-->|18 / 54| siege
  app <-->|41 / 15| builder
  builder <-->|166 / 14| core
  economy <-->|20 / 14| population
  builder <-->|12 / 25| economy
  core <-->|10 / 26| economy
  combat <-->|31 / 10| siege
  naval <-->|14 / 10| render

  classDef hub fill:#f6ebeb,stroke:#9a5b5b,color:#2e1a1a
  class builder,core hub
```

| Coppia (A ⇄ B) | A → B | B → A |
|---|---|---|
| `builder` ⇄ `render` | 47 | 174 |
| `builder` ⇄ `world` | 37 | 35 |
| `builder` ⇄ `population` | 29 | 58 |
| `population` ⇄ `render` | 24 | 41 |
| `app` ⇄ `ui` | 18 | 19 |
| `builder` ⇄ `siege` | 18 | 54 |
| `app` ⇄ `builder` | 41 | 15 |
| `builder` ⇄ `core` | 166 | 14 |
| `economy` ⇄ `population` | 20 | 14 |
| `builder` ⇄ `economy` | 12 | 25 |
| `core` ⇄ `economy` | 10 | 26 |
| `combat` ⇄ `siege` | 31 | 10 |
| `naval` ⇄ `render` | 14 | 10 |

`builder` compare in 7 dei 13 cicli: è il nodo da sciogliere per primo.

### 1.3 I legami all'indietro e la loro causa

Le 15 coppie con più simboli contro la stratificazione. La colonna «Passo» rimanda al [piano](#4-piano-di-riordino-proposto); dove un passo copre solo una parte della coppia, il numero tra parentesi dice quanti simboli toglie.

| Da → a | Simboli | Esempi | Causa | Passo |
|---|---|---|---|---|
| `builder` → `render` | 47 | `towerDoorSpecs`, `towerFloorZ`, `drawPlacementVolume`, `drawConstructionProgress`, `ConquerEvents3D.is` | Specifiche delle torri dentro `settlement-architecture.js` (11); il resto è codice di disegno dentro il builder (anteprime di piazzamento, avanzamento dei cantieri) e la lettura dei cataloghi dei modelli 3D | 3 (11), 5 (1), 10, 11 |
| `world` → `builder` | 35 | `w2s`, `w2sRaw`, `isPlanView`, `projectPath`, `urbanArea`, `ConquerTerraforming.drawCommitted` | Proiezione e rilievo dentro `settlement-castle.js` (11); il resto è il paesaggio che legge lotti urbani e terraforming per non disegnarci sopra | 2 (11), 11 |
| `builder` → `population` | 29 | `towerRoofShape`, `towerRoofApex`, `invalidateNavigation`, `findPeasantPath`, `convexHull` | Geometria dei tetti dentro `population` (9) e helper generici (2); il resto è il builder che aggiorna direttamente la navigazione pedonale | 1 (2), 3 (9), 5 |
| `population` → `render` | 24 | `ConquerWorld3D.figure`, `ConquerCivic3D`, `builtLoggiaWalkable`, `ConquerMesh3D.shadedHex` | La popolazione disegna da sé; i dati di camminabilità delle logge stanno in `settlement-architecture.js` | 3 (2), 11 |
| `ui` → `app` | 19 | `setTool`, `markDirty`, `saveLocal`, `structureAt`, `addStructure` | La UI chiama direttamente il runtime | 8 |
| `combat` → `render` | 19 | `draw`, `towerDoorSpecs`, `ConquerWorld3D.active`, `ConquerLOD.militaryTier` | Il combattimento disegna da sé; `draw` diretto e una specifica delle torri | 3 (1), 5 (1), 11 |
| `siege` → `render` | 19 | `draw`, `towerFloorZ`, `towerSlitFace`, `towerDoorSpecs`, `towerWindowRows` | Specifiche delle torri (7), `draw` diretto; il resto sono mesh e modelli delle macchine d'assedio | 3 (7), 5 (1), 11 |
| `builder` → `siege` | 18 | `ConquerSiege.allowed`, `.doorStage`, `.integrity`, `.gateClosed`, `.archerSlots` | Il builder conosce le regole d'assedio delle strutture | 10 |
| `builder` → `naval` | 17 | `ConquerPier.is`, `ConquerQuay.is`, `.validate`, `.label` | Moli e banchine sono strutture del Builder con il codice nel modulo navale | 10 |
| `builder` → `app` | 15 | `setTool`, `inBuild`, `markDirty`, `addStructure`, `selectStructure` | Il dominio chiama i comandi del runtime | 5 (2), 8 |
| `core` → `builder` | 14 | `rectDims`, `footprintPoints`, `isCastlePart`, `normalizeFunctions` | Il fondo della pila usa la geometria del builder | 4 |
| `naval` → `render` | 14 | `draw`, `ConquerMesh3D`, `ConquerShipModels`, `ConquerWorld3D` | Il modulo navale costruisce da sé le sue mesh | 5 (1), 11 |
| `builder` → `economy` | 12 | `ConquerIndustries.is`, `ConquerStorageYard.is`, `fieldLayout`, `drawFieldGround` | Strutture economiche note al builder | 10 |
| `combat` → `app` | 10 | `setTool`, `markDirty`, `scheduleLocalSave`, `pointerWorld`, `structureAt` | Il dominio chiama comandi e input del runtime | 5 (3), 8 |
| `core` → `economy` | 10 | `ConquerEconomy.spendBuild`, `.payConstructionWork`, `.canBuild`, `.refundBuild` | Il motore dei cantieri vive in `core` | 4 |

Quattro chiamate «verso l'alto» ricorrono in molti moduli:

| Simbolo | Definito in | File di altri moduli che lo chiamano | Moduli |
|---|---|---|---|
| `draw` | `settlement-render.js` | 30 | 10 |
| `markDirty` | `settlement-app.js` | 23 | 8 |
| `renderFunctionPanel` | `settlement-app-rooms.js` | 17 | 7 |
| `scheduleLocalSave` | `settlement-app-persistence.js` | 17 | 6 |

`core` ha già un segnale di scena cambiata (`invalidateSceneCache`, usato da 29 file di altri moduli): è la strada naturale per sostituire le chiamate dirette a `draw`.

### 1.4 Cicli laterali tra domini

Tra i moduli dello strato 4 ci sono 10 coppie reciproche, più `render` ⇄ `ui` (3 / 15) nello strato 5. Le più forti sono `combat` ⇄ `population` (54 / 8), `combat` ⇄ `siege` (31 / 10), `economy` ⇄ `population` (20 / 14) e `combat` ⇄ `formation` (9 / 8).

La prima è un falso dominio: sono i pittori dei soldati che vivono in `population` (passo 6). La quarta è voluta: il combattimento chiama `ConquerFormationGame` a ogni tick, e l'adattatore legge lo stato del combattimento. È il caso più pulito del gioco, perché passa da un solo file.

## 2. File con troppe responsabilità

Nel codice non ci sono classi: le «classi» dei diagrammi sono namespace e file. Questi sono i file con il punteggio più alto su quattro misure normalizzate: dimensione, simboli esposti, file che li usano (fan-in) e file che usano (fan-out).

| File | Dimensione | Esposti | Fan-in | Fan-out | Moduli usati | Responsabilità mescolate |
|---|---|---|---|---|---|---|
| [settlement-core.js](../../src/settlement-core.js) | 89 KB | 289 | 133 | 22 | 9 | Stato, canvas, calcolo, costi e cantieri, palette, catalogo delle strutture ([dettaglio](module-core.md)) |
| [settlement-world3d.js](../../src/settlement-world3d.js) | 202 KB | 44 | 25 | 56 | 10 | Scena statica WebGL2, atlanti delle figure, worker delle tessere, lettura diretta della geometria del builder |
| [settlement-world.js](../../src/settlement-world.js) | 134 KB | 227 | 52 | 21 | 7 | Primitive geometriche, generazione del terreno, rete stradale e pozzi ([dettaglio](module-world.md)) |
| [settlement-combat.js](../../src/settlement-combat.js) | 156 KB | 61 | 41 | 42 | 11 | Motore tattico, nebbia, zone, pattuglie, allarme, salvataggio; contiene una copia dello heap binario |
| [settlement-castle.js](../../src/settlement-castle.js) | 57 KB | 144 | 97 | 22 | 6 | Proiezione e quota del terreno, geometria delle strutture, cutaway, selezione e hit-test |
| [settlement-siege.js](../../src/settlement-siege.js) | 82 KB | 78 | 34 | 32 | 7 | Mastio, rifugi, porte, armerie, cisterna, attacchi alle strutture |
| [settlement-population-figures.js](../../src/settlement-population-figures.js) | 76 KB | 118 | 35 | 22 | 8 | Pittori dei civili e dei soldati |
| [settlement-render.js](../../src/settlement-render.js) | 17 KB | 21 | 39 | 45 | 10 | Orchestratore del frame (un fan-out alto è atteso); chiama anche codice di test |

Il diagramma mostra dove andrebbero i servizi che oggi stanno nel file sbagliato.

```mermaid
---
config:
  layout: elk
  elk:
    nodePlacementStrategy: NETWORK_SIMPLEX
  flowchart:
    curve: rounded
---
flowchart LR
  s_proj["Proiezione e quota del terreno<br/>settlement-castle.js<br/>terrainElevation: 44 file"]
  s_geo["Primitive geometriche<br/>settlement-world.js<br/>pointInPolygon: 16 file"]
  s_spec["Specifiche di torri, facciate e logge<br/>settlement-architecture.js"]
  s_roof["Geometria dei tetti delle torri<br/>settlement-population.js"]
  s_fig["Pittori dei soldati<br/>settlement-population-figures.js"]
  s_site["Motore dei cantieri<br/>settlement-core.js"]
  t_geo["Strato 1 · geometria e proiezione<br/>(file nuovo)"]
  t_builder["builder · geometria delle strutture"]
  t_combat["combat · resa e animazione"]
  t_site["Cantieri · accanto a economy<br/>(file nuovo)"]

  s_proj --> t_geo
  s_geo --> t_geo
  s_spec --> t_builder
  s_roof --> t_builder
  s_fig --> t_combat
  s_site --> t_site

  classDef from fill:#f6ebeb,stroke:#9a5b5b,color:#2e1a1a
  classDef to fill:#e9f3ed,stroke:#557a62,color:#17261d
  class s_proj,s_geo,s_spec,s_roof,s_fig,s_site from
  class t_geo,t_builder,t_combat,t_site to
```

La revisione del 19/11 avverte di non estrarre funzioni che usano decine di globali solo per accorciare un file. Per questo il piano sposta prima i servizi con confini chiari (proiezione, geometria, pittori) e lascia per ultima la divisione dei file grandi.

## 3. Funzioni duplicate

Su 6.851 funzioni analizzate, 61 gruppi sono identici token per token in file diversi; altri 27 hanno la stessa struttura con nomi diversi. Queste sono le copie più rilevanti. L'identità viene dal confronto automatico dei token, che è più severo di una rilettura; lo heap binario è stato anche riletto per intero.

| Funzione | Copie | Dove | Proposta |
|---|---|---|---|
| Heap binario (`PatrolMinHeap` / `PeasantMinHeap`) | 2 identiche | [settlement-combat.js:763](../../src/settlement-combat.js#L763), [settlement-population-navigation.js:418](../../src/settlement-population-navigation.js#L418) | Il combattimento usi il globale, o lo heap va in `ConquerUtil` |
| Point-in-polygon (`pip`, `contains`, `inPoly`, `pointInPolygonSimple`) | 3 identiche, 3 varianti, più il globale `pointInPolygon` | `settlement-coast.js:71`, `settlement-fleet.js:199`, `settlement-sea-nav.js:14`; `regional-biome-rules.js:7`, `settlement-civic3d.js:108`, `settlement-population-navigation.js:313`; `settlement-world.js` | Una sola versione allo strato 1 (già in AUDIT-261113) |
| `box()`, parallelepipedo per le mesh | 2 identiche, 2 varianti | `settlement-crossings.js:448`, `settlement-keep-entrance.js:406`; `settlement-crossings.js:369`, `settlement-pier.js:113` | Helper di mesh condiviso in `ConquerMesh3D` |
| `addToBuilder()`, `frame()`, `at()` | 2 identiche ciascuna | `settlement-quay.js:313/13/14`, `settlement-slopeways.js:184/22/23` | La banchina è nata copiando le rampe: estrarre il riferimento locale lineare comune |
| `parts()` | 2 identiche | `settlement-civic3d.js:29`, `settlement-wood3d.js:29` | Già in AUDIT-261113 |
| `toWorld()` | 3 identiche | `settlement-events3d.js:340`, `settlement-pier.js:23`, `settlement-shipyard.js:28` | Trasformazione locale → mondo condivisa |
| `rotDir()`, `rgb()` | 2 identiche ciascuna | `settlement-mesh3d.js:14/7`, `settlement-wagons3d.js:16/10` | `settlement-wagons3d.js` usi `ConquerMesh3D` |
| `cross()` | 3 identiche, 2 varianti | `settlement-court-people.js:262`, `settlement-events3d.js:878`, `settlement-population.js:219`; `settlement-world.js:52`, `settlement-world3d.js:379` | Strato 1 |
| `darken()` | 3 identiche, più una nel guardaroba | `settlement-court-people.js:80`, `settlement-ship-crew.js:115`, `settlement-work-anim.js:315`; `settlement-wardrobe.js` | `ConquerUtil` (già in AUDIT-261113) |
| `bounds()` | 2 identiche | `settlement-coast.js:36`, `settlement-sea-nav.js:15` | Strato 1 |

**Helper riscritti in locale.** Molti file dichiarano una propria versione di funzioni di base:

| Helper | File che la definiscono | Note |
|---|---|---|
| `clamp` | 18 | Compreso `core`, che la espone come globale (usata da 29 file di altri moduli): le copie locali sono 17 |
| `lerp` | 14 | 6 copie identiche. AUDIT-261113 (13/11) ne contava 8 |
| `hash` | 12 | Compreso `settlement-util.js`, che la espone come `ConquerUtil.hash` |
| `clamp01` | 6 | AUDIT-261113 ne contava 4 |
| `distance` | 5 | Con `dist` formano 6 copie identiche, compresa la `dist` globale di `core` |
| `darken`, `rgb` | 4 ciascuna | |
| `ease`, `angDiff`, `rng` | 3 ciascuna | |

Le copie in `crime/engine.js`, `march/` e `combat-formation/formation-core.js` sono volute: quei motori girano isolati o in Node e non devono dipendere dai globali del gioco. Restano fuori dal riordino.

AUDIT-261113 segnala anche due duplicati che il confronto token per token non trova perché differiscono di poco: `jobManager` / `jobManagerL2` e `armories()` / `circleDepots()`.

## 4. Piano di riordino (PROPOSTO)

### Regole che valgono per tutti i passi

- **Spostare le definizioni, non rinominare.** Nei classic script un nome globale resta raggiungibile da qualunque file caricato dopo; spostando la definizione in un file caricato prima, i chiamanti non cambiano. Le chiamate si correggono dopo, a piccoli gruppi.
- **Non spostare cartelle per somigliare ai domini.** Lo vieta [AGENTS.md](../../AGENTS.md); qui cambiano i confini tra file, non le cartelle né le route.
- **Ogni file condiviso nuovo va caricato ovunque:** in `index.html`, `camp/index.html` e `figures-lab.html`, e nelle QA che caricano un modulo da solo in una vm (come già succede per `settlement-util.js`). La guardia sugli script orfani di `qa/ci-p1-regression.cjs` deve restare verde.
- **Il worker delle figure fa eccezione.** `settlement-world3d.js` passa al worker un elenco esplicito di script, e `figure-tile-worker.js` definisce già propri sostituti di `State`, `ctx`, `w2s`, `w2sRaw`, `terrainElevation`, `withProjectionGroundZ` e `withRenderContext`. Un file nuovo entra in quell'elenco solo se contiene pittori di figure (passo 6). Il file della proiezione (passo 2) non ci entra, e i sostituti del worker mantengono gli stessi nomi.
- **Una PR piccola per passo,** con STATUS, BACKLOG e CHANGELOG aggiornati come chiede il controllo Context sync, e la mappa rigenerata prima e dopo per misurare l'effetto.
- **Verifiche comuni a ogni passo:** `node qa/ci-p1-regression.cjs` e `node --test tests/hardening.test.mjs tests/runtime-integrity.test.mjs`, più le suite specifiche indicate nella tabella.

### Ordine e dipendenze tra i passi

```mermaid
---
config:
  layout: elk
  elk:
    nodePlacementStrategy: NETWORK_SIMPLEX
  flowchart:
    curve: rounded
---
flowchart LR
  p0["0 · Misura versionata"]
  p1["1 · Primitive condivise"]
  p2["2 · Strato di proiezione"]
  p3["3 · Geometria al builder"]
  p4["4 · core come fondo"]
  p5["5 · Segnali verso l'alto"]
  p6["6 · Figure militari al combat"]
  p7["7 · Test fuori dal frame"]
  p8["8 · UI e domini dietro i comandi"]
  p9["9 · Salvataggi per contratto"]
  p10["10 · Registro dei tipi di struttura"]
  p11["11 · Disegno separato, file divisi"]

  p0 --> p1 --> p2 --> p3 --> p4 --> p10
  p0 --> p5 --> p8
  p0 --> p7
  p0 --> p9
  p0 --> p6
  p4 --> p11
  p6 --> p11
  p5 --> p11
```

### I passi

La colonna «Legami all'indietro tolti» conta quanti dei 402 simboli all'indietro di oggi corrispondono ai simboli che il passo sposta o sostituisce. Non conta i riferimenti nuovi di cui il codice spostato potrebbe aver bisogno, né i legami che non vanno all'indietro ma si accorciano.

| Passo | Cosa | Legami all'indietro tolti (dei 402) | Riusa | Verifiche specifiche |
|---|---|---|---|---|
| **0 · Misura versionata** | Portare il generatore di questa documentazione in `tools/`, con il parser come dipendenza vera, e aggiungere un controllo in CI che fallisce se compaiono nuovi legami verso `core` o nuovi cicli tra moduli. | 0: impedisce di peggiorare e misura gli altri passi | — | Il controllo stesso, su una PR di prova |
| **1 · Primitive condivise** | Un file di primitive allo strato 1 (o `ConquerUtil`) con `clamp`, `clamp01`, `lerp`, `darken`, `rgb`, distanze, point-in-polygon, distanza punto-segmento, `cross`, `bounds` e heap binario; poi sostituire le copie locali file per file. Prosegue AUDIT-261113. Serve anche al passo 2. | 6 (`convexHull`, `peasantHash`, `PeasantMinHeap`…); in più toglie da `settlement-world.js` le primitive usate da altri moduli (`pointInPolygon`: 16 file, `pointSegmentDistance`: 15) | AUDIT-261113 | Suite dei moduli toccati; `qa/refactor-app-population-regression.cjs` |
| **2 · Strato di proiezione** | Spostare la proiezione (`w2s`, `w2sRaw`, `s2w`, `isPlanView`, `rotateViewPoint`, `worldDepth`, `projectPath`) e la quota del terreno da `settlement-castle.js` a un file nuovo caricato prima, con gli stessi nomi. Attenzione: la proiezione chiama `terrainElevation`, che oggi legge `ConquerTerraforming` e `ConquerSlopeways` per nome e usa `pointInPolygon` e `pointSegmentDistance` di `world`. Perché il nuovo strato non dipenda dal builder, terraforming e rampe devono registrare i propri modificatori di quota invece di essere letti; le primitive arrivano dal passo 1. | 11, tutti in `world` → `builder`. Riduce soprattutto il fan-in di `builder` (`terrainElevation`: 44 file, `w2s`: 37, `w2sRaw`: 28) | — | `node qa/asset-audit.mjs`, `qa/figure-billboards-browser.mjs`; QA di terreno, terraforming, rampe e navigazione |
| **3 · Geometria al builder** | Portare nel builder le specifiche geometriche di torri, facciate e logge (`towerDoorSpecs`, `towerFloorZ`, `builtWindowRows`, `linearFacadeEdge`, `towerSlitFace`, `builtLoggiaWalkable`…) oggi in `settlement-architecture.js`, e la geometria dei tetti (`towerRoofShape`, `squareTowerRoofGeometry`, `towerVisualTopHeight`, `towerRoofApex`) oggi in `settlement-population.js`. | 34 (11 da `builder` → `render`, 9 da `builder` → `population`, 7 da `siege` → `render`, gli altri sparsi) | — | `node qa/asset-audit.mjs` con revisione dei fogli |
| **4 · `core` come fondo** | Togliere da `core` il motore dei cantieri (verso un file «Cantieri» accanto a `economy`, come già propone AUDIT-261113) e i 14 simboli di geometria del builder che usa. | 47: tutti i legami in uscita di `core`, che diventa un pozzo | AUDIT-261113 | `qa/save-safety-regression.cjs` e le QA dei cantieri |
| **5 · Segnali verso l'alto** | Sostituire le chiamate dirette a `draw`, `markDirty`, `scheduleLocalSave`, `saveLocal`, `renderFunctionPanel`, `renderUI`, `requestSceneDraw` e `calendarDateFromDay` con segnali e servizi di `core` a cui `app` e `ui` si iscrivono. `invalidateSceneCache` esiste già; `ui/game-api.js` avvolge già questi punti d'ingresso. Lo stesso schema vale per `invalidateNavigation`, che il builder chiama direttamente. | 42 (le chiamate a `draw` vengono da 30 file, a `markDirty` da 23, a `renderFunctionPanel` e `scheduleLocalSave` da 17) | `invalidateSceneCache`, `ui/game-api.js` | `qa/ui-alerts-regression.mjs`, `qa/ui-combat-regression.mjs` |
| **6 · Figure militari al combat** | Separare i pittori dei soldati (`drawSoldierFigure`, `soldierLivery`, `militaryScale`…) da `settlement-population-figures.js` in un file posseduto dalla resa del combattimento, e aggiungerlo all'elenco di script del worker delle figure. | 0, perché `combat` e `population` sono nello stesso strato; rompe però il ciclo laterale `combat` ⇄ `population` (40 dei 54 simboli) | — | `qa/combat-figures-roles-regression.cjs`, `qa/figure-hands-feet-regression.cjs`, `qa/figure-billboards-browser.mjs` |
| **7 · Test fuori dal frame** | Far passare le chiamate a `ConquerRoadSignTests` (da `settlement-render.js`, dal loop e dall'input) attraverso un registro di agganci DEV vuoto in produzione. | 5: `devlab` diventa una foglia | — | Le QA dei cartelli e dei convogli |
| **8 · UI e domini dietro i comandi** | Ripartire da ARCH-01 (branch `refactor/architecture-20261119`, `ConquerBuilderCommands`) invece di rifarlo; aggiungere a `ConquerGame` i 6 accessi che `ui/shell.js` fa ancora direttamente; far passare dai comandi anche le chiamate dei domini a `setTool`, `addStructure` e `selectStructure`; poi spostare i pannelli classici sugli snapshot, un pannello per volta. | 19 (tutto `ui` → `app`), più la parte di comandi di `builder` → `app` e `combat` → `app` | Branch `refactor/architecture-20261119` | `qa/ui-alerts-regression.mjs` e le QA dei comandi del Builder di quel branch |
| **9 · Salvataggi per contratto** | Ogni modulo salva e ripristina il proprio stato (`ConquerCombat` e `ConquerSiege` lo fanno già); un solo `applySavedState` per locale e cloud, come chiede AUDIT-261113. | 0, perché `app` sta in cima; riduce però gli accessi diretti di `settlement-app-persistence.js` a `core` (31), `world` (13), `builder` (11) ed `economy` (7) | Branch `refactor/extended-ecc-20261124`, AUDIT-261113 | `qa/save-safety-regression.cjs`, `tests/hardening.test.mjs` |
| **10 · Registro dei tipi di struttura** | Ogni dominio registra le proprie strutture (piazzamento, costo, impronta, regole) invece di essere interrogato dal builder per nome; vale anche per i luoghi degli eventi (`ConquerEvents3D.is`). È il passo più grande: va fatto dopo 2–4. | 52 (`builder` → `siege`, `naval`, `economy` e `combat`) | — | Suite del Builder, di assedio, porto ed economia |
| **11 · Simulazione e disegno separati, file grandi divisi** | Solo lungo confini già resi espliciti dai passi precedenti: il codice di disegno fuori da `builder`, `population`, `combat` e `naval`; la nebbia fuori da `settlement-combat.js` (il prototipo `gpu-visibility.js` ne isola già gli ingressi); strade e terreno in file separati; atlanti delle figure fuori da `settlement-world3d.js`. | Il resto: circa 195 simboli, soprattutto codice di disegno dentro i moduli di dominio (non misurato passo per passo) | AUDIT-261113 | Le suite del modulo diviso; benchmark di prestazione per combattimento e rendering |

Insieme, i passi 1–5 tolgono 134 dei 402 simboli all'indietro; con i passi 7, 8 e 10 si arriva a 207.

### Dove si arriva (PROPOSTO)

Quando tutti i passi sono fatti, le frecce vanno solo verso il basso. Il diagramma mostra solo i legami tra strati adiacenti; restano anche legami che saltano uno strato (per esempio `ui` → `core`), sempre verso il basso.

```mermaid
---
config:
  layout: elk
  elk:
    nodePlacementStrategy: NETWORK_SIMPLEX
  flowchart:
    curve: rounded
---
flowchart TD
  app["app · loop, salvataggi, avvio"]
  ui["ui · game API, shell, pannelli"]
  render["render · scena 3D, modelli"]
  devlab["devlab · agganci DEV"]
  mil["combat · formation · siege · naval"]
  civ["population · economy · cantieri"]
  builder["builder · strutture e piazzamento"]
  world["world · territorio e strade"]
  geo["geometria e proiezione (nuovo)"]
  core["core · stato e segnali"]

  app --> ui
  app --> render
  ui --> mil
  ui --> civ
  render --> mil
  render --> civ
  render --> builder
  mil --> civ
  mil --> builder
  civ --> builder
  builder --> world
  world --> geo
  geo --> core
  devlab -.-> render

  classDef new fill:#e9f3ed,stroke:#557a62,color:#17261d
  class geo new
```

## Come rendere operativo questo piano

1. Il product owner sceglie quali passi accettare.
2. Ogni passo accettato entra nel [BACKLOG](../context/BACKLOG.md) con un ID e un rimando a questa pagina.
3. La stratificazione del §1.1, se approvata, entra in [DECISIONS](../context/DECISIONS.md): è un contratto architetturale.
4. Il passo 0 rende la mappa rigenerabile: senza, questo documento invecchia con il prossimo merge.
