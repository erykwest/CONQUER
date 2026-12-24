# CONQUER — Campagna: motore e vista (P2-a #334, P2-b #335, P2-c #336, P2-d #337, P2-e #338, P2-f #339)

Stato: #334 **in main** (PR #342, unita il 21/12/2026); #335 **in main** (PR #345, unita il 23/12/2026); #336 **in main** (PR #361, unita il 23/12/2026); #337 **in main** (PR #366, unita il 23/12/2026); #338 **in main** (PR #370, unita il 23/12/2026); #339 nella PR #385, non ancora unita (24/12/2026). Issue [#334](https://github.com/erykwest/CONQUER/issues/334), [#335](https://github.com/erykwest/CONQUER/issues/335), [#336](https://github.com/erykwest/CONQUER/issues/336), [#337](https://github.com/erykwest/CONQUER/issues/337), [#338](https://github.com/erykwest/CONQUER/issues/338) e [#339](https://github.com/erykwest/CONQUER/issues/339), figlie del PRD [#333](https://github.com/erykwest/CONQUER/issues/333) «P2 WORLD — primo ciclo strategico giocabile». Decisioni: [D-CAMPAIGN-261215](context/DECISIONS.md), [D-CAMPAIGN-BATTLE-261216](context/DECISIONS.md), [D-CAMPAIGN-SIEGE-261222](context/DECISIONS.md), [D-CAMPAIGN-OPPONENT-261223](context/DECISIONS.md), [D-CAMPAIGN-CAMPAL-261223](context/DECISIONS.md) e [D-CAMPAIGN-VIEW-261224](context/DECISIONS.md) (proposte tecniche da confermare).

## Scopo e confini

Il motore di campagna è lo **stato autorevole del mondo per una partita**: fazioni, regioni con strade e terreno, un insediamento per regione (proprietario, guarnigione, scorte), eserciti a reggimenti (viveri, morale, ordine), orologio a giorni, RNG con seme nello stato, esito della partita. È un modulo **puro e deterministico**: niente DOM, niente storage, niente accesso allo stato dell'insediamento, nessuno stato di modulo. Tutto passa dallo stato JSON ricevuto.

Contenuto di #334: nuova campagna da descrittore dati; arruolamento che spende scorte e popolazione; marcia fra regioni con tempi per distanza, terreno e classe di velocità; consumo giornaliero di viveri, fame e logoramento; allarme quando un esercito ostile entra in una regione; arresto al contatto; vittoria e sconfitta quando una fazione resta senza insediamenti; `serialize()`/`restore()` versionati.

Contenuto di #335 (vedi [Battaglie](#battaglie-p2-b-335)): interfaccia `resolveBattle(input) → {winner, lossesByRegiment, finalMorale, retreat}` con il suo contratto di formato (`validateBattleInput`, `validateBattleOutcome`) e un risolutore **automatico** deterministico (numeri, ruolo, morale, terreno); fase **battaglie** nel giorno, subito dopo il movimento: due fazioni ostili nella stessa regione combattono, perdite e morale tornano sullo stato, lo sconfitto si ritira nella regione amica adiacente più vicina o viene distrutto; hook `advance(s, days, hooks)` ed esiti calcolati fuori (CAMPAL #338, giocati dal giocatore #339) applicati con `applyBattle` dallo **stesso codice** dell'automatico; suite di scenari condivisa `qa/campaign-battle-suite.cjs`.

Contenuto di #336 (vedi [Assedio di campagna](#assedio-di-campagna-p2-c-336)): **stato v2** con `settlement.siege` e ordini `siege`, migrazione `MIGRATIONS[1]` provata su stati v1 autentici; macchina a stati astratta **blocco → fame → resa** (sete e resa per morale rinviate, con le ragioni in [Razione, fame e resa](#razione-fame-e-resa)), **assalto → preso | respinto** (esito da `resolveBattle` con la guarnigione come difensore e il moltiplicatore delle mura), assedio **tolto** (ritirata, soccorso che batte l'assediante, assedianti morti di fame); **consumo esplicito di guarnigione e popolazione** durante il blocco; conquista **volontaria** dopo la resa o la presa: **occupa** (annessione con guarnigione minima staccata dall'esercito e scorte residue) o **saccheggia** (bottino, proprietario invariato); una **partita completa fino alla vittoria senza UI** in `qa/campaign-e2e-regression.cjs`.

Contenuto di #337 (vedi [Avversario scriptato](#avversario-scriptato-p2-d-337)): in un file separato, la funzione pura `opponentTurn(s, factionId)` che restituisce gli ordini di un giorno per una fazione: recluta, difende gli insediamenti minacciati, attacca il più debole, assedia e conquista. Motore e stato invariati (`VERSION` resta 2). Non è l'IA dei signori di WORLD-07.

Contenuto di #338 (vedi [Battaglia CAMPAL](#battaglia-campal-p2-e-338)): in un file separato, la **seconda implementazione** di `resolveBattle`. Dagli eserciti di campagna costruisce la scena, combatte la battaglia a reggimenti del gioco senza pagina e con dadi propri, e traduce lo stato finale nello stesso esito. Motore, stato e tutto `src/` invariati. Nessuna interfaccia: la battaglia giocata dalla pagina è #339.

Contenuto di #339 (vedi [Vista e ponte](#vista-e-ponte-p2-f-339)): la pagina `march/campaign.html`, dove si gioca una partita intera contro l'avversario di #337, e il ponte con l'insediamento: il gioco vero, in una cornice, per la visita alla capitale e per le battaglie sul campo. Motore, stato, avversario, adattatore CAMPAL, economia, soldati e persistenza sono invariati.

Fuori da #334, con i seam già pronti (vedi [Seam](#seam-per-335340)):

| Issue | Contenuto |
|---|---|
| #335 | **In main (PR #345):** risoluzione automatica delle battaglie (`resolveBattle`) e applicazione degli esiti: perdite, morale, ritirata |
| #336 | **In main (PR #361):** assedio astratto, resa per fame, assalto, soccorso, conquista volontaria (occupa o saccheggia). Il saccheggio emette `raid-resolved`; la **razzia prima della breccia** (MARCH V0 `raiding`) è rinviata |
| #337 | **In main (PR #366):** avversario scriptato minimo, funzione pura `opponentTurn(s, factionId)` in `march/campaign-opponent.js` |
| #338 | **In main (PR #370):** adattatore CAMPAL, la battaglia a reggimenti reale senza pagina, in `march/campaign-campal.js` |
| #339 | **Fatto (PR #385, non ancora unita):** vista della campagna e ponte con l'insediamento, in file nuovi; `march/ui.js` resta lo skeleton V0 |
| #340 | Aggancio al salvataggio dell'insediamento (bloccata da #304) |

## Rapporto con MARCH

- Lo **skeleton MARCH V0** (`march/engine.js`, `march/ui.js`, `march/index.html`, `qa/march-regression.cjs`) resta **invariato**: è il prototipo della modalità attacco.
- Il motore di campagna dà forma al «contratto proposto» di [march.md](march.md): la *Company* diventa l'**esercito** (fazione, regione, reggimenti, provviste, morale, ordine); la *MilitaryOperation* diventa con #336 l'assedio `settlement.siege` più gli ordini `siege` degli eserciti (vedi [la mappatura](#assedio-di-campagna-p2-c-336)).
- I nomi degli eventi di dominio sono quelli di march.md: `movement-arrived` è emesso già da #334; `battle-resolved` e `army-retreated` sono emessi da #335; `raid-resolved`, `siege-started`, `assault-resolved`, `operation-withdrawn`, `fief-annexed` sono emessi da #336, che aggiunge solo `settlement-surrendered` (nome nuovo).
- Decisioni di march.md rispettate: invasione distinta dall'assedio (INVASO ≠ SOTTO ASSEDIO); un allarme per **evento d'invasione distinto**; conquista **volontaria** (nessun cambio di proprietario automatico: né una battaglia né un assalto vinto cambiano proprietario); ritirata possibile in ogni fase, con effetti che restano; rapporti di velocità D-WORLD-SPEED-261115.

## File e caricamento

| File | Contenuto |
|---|---|
| `march/campaign-engine.js` | Motore UMD: globale `window.ConquerCampaign` nel browser, `module.exports` in Node. Nessuna dipendenza. Contiene anche il risolutore automatico delle battaglie (#335). |
| `march/campaign-scenarios.js` | Solo dati, UMD: `window.ConquerCampaignScenarios = {ids, get(id)}`. `get` restituisce una copia profonda del descrittore (l'originale è congelato). Il motore non dipende da questo file. |
| `march/campaign-opponent.js` | Avversario scriptato (#337), UMD: `window.ConquerCampaignOpponent = {opponentTurn, TUNING}`. Dipende solo dal motore: `require('./campaign-engine.js')` in Node, `window.ConquerCampaign` nel browser. |
| `march/campaign-campal.js` | Adattatore CAMPAL (#338), UMD: `window.ConquerCampaignCampal = {TUNING, buildScene, startBattle, headlessHost, resolver}`. Dipende solo dal motore di campagna; riceve gli script di combattimento da chi lo chiama (il corredo Node o la pagina). |
| `march/campaign-view.js` | Vista pura (#339), UMD: `window.ConquerCampaignView`. Partita, giorno dell'ospite, ordini, testi italiani, scambio con l'insediamento. Niente DOM, storage, orologio o casualità. Dipende da motore, scenari e avversario. |
| `march/campaign-ui.js` | Solo DOM, clic, cornice e `sessionStorage` (#339). |
| `march/campaign.html` | Pagina della campagna (#339): struttura, stile e i sei script nell'ordine giusto. |
| `src/campaign-mode.js` | Il gioco dentro la campagna (#339), `index.html?campaign=settlement\|battle`. Senza il parametro non fa nulla. |
| `qa/campaign-regression.cjs` | Regressione Node del motore (#334). |
| `qa/campaign-battle-regression.cjs` | Regressione Node delle battaglie (#335). |
| `qa/campaign-battle-suite.cjs` | Suite di scenari di battaglia condivisa (helper CommonJS, non è un test `*-regression`): la usano la regressione di #335 e quella dell'adattatore CAMPAL (#338). |
| `qa/campaign-siege-regression.cjs` | Regressione Node dell'assedio (#336). |
| `qa/campaign-e2e-regression.cjs` | Partita completa fino alla vittoria senza UI, con ordini scriptati per entrambe le fazioni (#336). |
| `qa/campaign-opponent-regression.cjs` | Regressione Node dell'avversario scriptato: difesa, regole una per una e partite intere contro giocatori scriptati (#337). |
| `qa/campaign-campal-regression.cjs` | Regressione Node dell'adattatore CAMPAL, su più processi; con `--full` i lotti manuali (#338). |
| `qa/campaign-view-regression.cjs` | Regressione Node della vista e del ponte (#339). |
| `qa/campaign-browser.mjs` | Prova nel browser della pagina, delle visite, delle battaglie e di una partita intera (#339). |
| `qa/campaign-campal-kit.cjs` | Caricatore Node degli script di combattimento per l'adattatore (helper CommonJS, non è un test): `campalResolve` pronto per l'hook e per la suite, e la sessione dell'insediamento per il confronto (#338). |
| `qa/campaign-v1-states.cjs` | Solo dati: stati v1 autentici generati dal motore v1 prima di #336, per provare la migrazione v1 → v2 (vedi [Stato v2 e migrazioni](#stato-v2-e-migrazioni)). |
| `.github/workflows/campaign-regression.yml` | Workflow CI dedicato. |

Nel browser il motore va caricato **per primo**, perché gli altri leggono `window.ConquerCampaign` al caricamento. L'ordine di `march/campaign.html` è: `campaign-engine.js`, `campaign-scenarios.js`, `campaign-opponent.js`, `campaign-campal.js`, `campaign-view.js`, `campaign-ui.js`. In Node: `require('./march/campaign-engine.js')`, `require('./march/campaign-opponent.js')`; per combattere in CAMPAL, `require('./qa/campaign-campal-kit.cjs').campalResolve`.

## API (`ConquerCampaign`, congelata)

Costanti: `SCHEMA='conquer.campaign'`, `VERSION=2` (#336), `DESCRIPTOR_FORMAT`, `STOCK_KEYS`, `CONFIG`, `OVERRIDABLE`, `OVERRIDE_RANGE` (intervallo intero ammesso per ogni override), `MAX_MEN=10000` (uomini per reggimento), `MAX_STOCK=1000000000` (per risorsa), `REASONS`, `EVENT_TYPES`, `RESERVED_EVENT_TYPES` (vuoto da #336: tutti i nomi riservati sono emessi; resta per stabilità dell'API), `SIEGE_STAGES=['blockade','surrendered','stormed']`, `LOOT_KEYS=['food','wood','gold','equipment','horses']` (le scorte che un saccheggio prende), `MAX_FORTIFICATION_PCT=1000` (limite della chiave `fortificationPct` di un ingresso di battaglia).

### Ciclo di vita

| Funzione | Risultato |
|---|---|
| `validateDescriptor(desc)` | Elenco di errori `'codice: dettaglio'`; `[]` = valido. Non lancia mai. Accetta un descrittore **se e solo se** `newCampaign` ne costruisce una partita. |
| `newCampaign(desc, {seed=1, config={}})` | Nuovo stato, oppure `null` se descrittore, override o seme non sono validi. Non muta il descrittore. |
| `validate(s)` / `valid(s)` | Elenco di errori `'percorso: motivo'` / booleano. |
| `serialize(s)` | Copia JSON pura dello stato, oppure `null` se lo stato non è valido. |
| `restore(raw)` | Stato da oggetto o stringa JSON, migrato a `VERSION`, oppure `null`. **Non ripiega mai su una partita nuova**: decide il chiamante (pattern di save-safety). |

### Comandi

I comandi mutano lo stato sul posto, ma **validano tutto prima di mutare**: un rifiuto lascia lo stato identico byte per byte. Ognuno restituisce `{ok:true, ...}` oppure `{ok:false, reason}`; non lanciano eccezioni per input sbagliati. Il campo facoltativo `factionId` è il controllo d'autorità (avversario #337, server futuro): se presente e diverso dal proprietario dà `not-owner`. A partita finita ogni comando restituisce `game-over`.

| Comando | Effetto | Rifiuti (in ordine) |
|---|---|---|
| `recruit(s, {settlementId, role, factionId?})` → `{armyId, regimentId, newArmy}` | Spende il costo del ruolo dalle scorte (popolazione compresa) e crea un reggimento. Lo unisce al primo esercito della stessa fazione fermo (ordine `null`) nella regione, altrimenti crea «Esercito di …». Unirsi non cambia il morale. | `game-over`, `unknown-settlement`, `not-owner`, `besieged` (#336: l'insediamento ha un assedio, a qualunque stadio), `invalid-role`, `insufficient-<risorsa>` nell'ordine di `STOCK_KEYS` |
| `march(s, {armyId, to, factionId?})` → `{path, eta}` | Ordine di marcia lungo il percorso più economico. Un nuovo ordine con lo stesso primo tratto conserva il progresso. Su un assediante sostituisce l'ordine `siege` (progresso 0) e, se era l'ultimo assediante, toglie l'assedio (`operation-withdrawn`, causa `withdraw`, dopo `march-ordered`). | `game-over`, `unknown-army`, `not-owner`, `exhausted`, `unknown-region`, `same-region`, `no-path` |
| `halt(s, {armyId, factionId?})` | Annulla l'ordine; il progresso del tratto si perde. Su un assediante come `withdraw` (evento `army-halted`, poi l'eventuale `operation-withdrawn`). | `game-over`, `unknown-army`, `not-owner`, `no-order` |
| `resupply(s, {armyId, factionId?})` → `{loaded}` | Carica provviste dal granaio dell'insediamento proprio della regione, fino alla capacità. | `game-over`, `unknown-army`, `not-owner`, `no-own-settlement`, `besieged` (#336: granaio chiuso), `nothing-to-load` |
| `besiege(s, {armyId, factionId?})` → `{settlementId, joined}` | #336. INVASO → SOTTO ASSEDIO: l'ordine dell'esercito diventa `{type:'siege', settlementId}` sull'insediamento ostile della sua regione (un ordine di marcia è sostituito, il progresso si perde). Il primo assediante apre `settlement.siege`; uno successivo della stessa fazione si unisce a qualunque stadio (`joined: true`). Evento `siege-started`. | `game-over`, `unknown-army`, `not-owner`, `no-target` (regione senza insediamento o insediamento proprio), `contested`, `already-besieging` |
| `assault(s, {armyId, factionId?})` → `{resolvesOnDay}` | #336. Ordina l'assalto, risolto nella fase assedi del giorno dopo (`resolvesOnDay = day + 1`) da **tutti** gli assedianti; al massimo uno al giorno; dopo un respingimento si può riordinare subito. Nessun evento finché non è risolto. Anche il percorso esterno rispetta queste regole: `applyBattle` applica solo l'assalto che la fase assedi ha proposto e l'hook ha rinviato (`siege.assaultSeed`), mai uno appena ordinato. | `game-over`, `unknown-army`, `not-owner`, `not-besieging`, `already-fallen` (stadio diverso da `blockade`), `contested`, `siege-not-ready` (`day < startedDay + assaultPrepDays`), `assault-pending` |
| `withdraw(s, {armyId, factionId?})` → `{lifted}` | #336. L'esercito lascia l'assedio a qualunque stadio (su un insediamento caduto vale «non annettere»): ordine `null`; se era l'ultimo assediante l'assedio è tolto (`operation-withdrawn`, causa `withdraw`, `lifted: true`). Gli effetti restano (cibo mangiato, perdite, morale). | `game-over`, `unknown-army`, `not-owner`, `not-besieging` |
| `conquer(s, {armyId, mode, factionId?})` → `{mode, events}` | #336. Conquista volontaria di un insediamento caduto (`surrendered` o `stormed`) da parte di un suo assediante: `mode:'occupy'` annette (`fief-annexed`, poi `settlement-transferred` con causa `annex` ed eventualmente `campaign-ended`), `mode:'sack'` saccheggia (`raid-resolved`, proprietario invariato). Vedi [Occupa o saccheggia](#occupa-o-saccheggia). | `game-over`, `unknown-army`, `not-owner`, `not-besieging`, `invalid-mode`, `not-fallen`, `contested`, `insufficient-men` (solo `occupy`: l'esercito ha al più `occupyGarrisonMen` uomini) |
| `applyBattle(s, {input, outcome})` → `{events}` | Applica un esito di battaglia calcolato fuori dal motore (per esempio una battaglia CAMPAL giocata dal giocatore, asincrona): `input` è quello che il motore ha dato all'hook, seme compreso. Valida tutto prima di mutare, poi applica con lo stesso codice dell'automatico (`source:'external'`); il motore usa sempre la propria copia dell'ingresso, mai quella del chiamante. **Niente `factionId`:** un esito di battaglia spetta all'ospite (vista, adattatore CAMPAL), mai a una fonte d'ordini che parla per una fazione. Un ingresso con la chiave propria `settlementId` è un **assalto** (#336, [percorso dell'assalto](#assalto-e-mura)). Vedi [Battaglie](#battaglie-p2-b-335). | `game-over`, `not-owner` (il comando porta un `factionId`, qualunque sia), `unknown-region` (ingresso non semplice o regione sconosciuta), solo per un assalto `unknown-settlement` (insediamento sconosciuto o non in `input.regionId`), `no-battle` (regione non contesa; per un assalto: nessun assalto proposto e rinviato in sospeso, cioè `siege.assaultSeed` nullo, oppure `assaultInput` nullo), `stale-battle` (le forze non sono più quelle di `battleInput(s, regionId)` o di `assaultInput(s, settlementId)`; l'ordine delle chiavi, degli eserciti e dei reggimenti non conta; per un assalto anche un seme diverso da `siege.assaultSeed`, mancante compreso), `invalid-outcome` (esito non valido; per una campale anche il seme mancante) |
| `command(s, cmd)` | Dispatcher per ordini JSON `{type, ...}` con `type` uguale a `recruit`, `march`, `halt`, `resupply`, `besiege`, `assault`, `withdraw`, `conquer` o `battle-outcome` (= `applyBattle` con `{input, outcome}`) (avversario, replay, log, server). L'avversario scriptato #337 usa solo questo dispatcher, sempre con `factionId`. | `unknown-command` |
| `advance(s, days=1, hooks?)` → `{days, events}` | Esegue `days` giorni (1…`maxAdvanceDays`) e restituisce copie degli eventi emessi. `hooks` facoltativo: oggetto semplice con `resolveBattle` facoltativo (hook a tre stati, rollback dell'intera chiamata su esito non valido: vedi [Battaglie](#battaglie-p2-b-335)). | `invalid-days`, `invalid-hooks`, `game-over`; durante l'esecuzione `invalid-outcome` (stato ripristinato) |

Codici di rifiuto (`REASONS`, elenco chiuso):

| Codice | Significato |
|---|---|
| `game-over` | La partita ha un esito |
| `unknown-command` | Tipo di comando sconosciuto |
| `unknown-settlement` / `unknown-army` / `unknown-region` / `unknown-faction` | Id inesistente |
| `not-owner` | `factionId` diverso dal proprietario; per `applyBattle` / `battle-outcome`, `factionId` presente (un esito di battaglia non appartiene a nessuna fazione) |
| `invalid-role` | Ruolo non presente in `CONFIG.roles` |
| `insufficient-population` … `insufficient-horses` | Scorta insufficiente (una per chiave di `STOCK_KEYS`) |
| `exhausted` | Morale sotto `minMoraleToMarch` |
| `same-region` | Destinazione uguale alla regione attuale |
| `no-path` | Nessun percorso |
| `no-order` | Nessun ordine da annullare |
| `no-own-settlement` | Nella regione non c'è un insediamento della fazione |
| `nothing-to-load` | Provviste già piene o granaio vuoto |
| `invalid-days` | Giorni non interi o fuori 1…`maxAdvanceDays` |
| `same-owner` | Trasferimento verso il proprietario attuale |
| `invalid-hooks` | `hooks` non è `undefined` né un oggetto semplice, o `hooks.resolveBattle` non è `undefined` né una funzione |
| `no-battle` | `applyBattle` su una regione non contesa; per un assalto (#336), senza un assalto proposto e rinviato in sospeso (`siege.assaultSeed` nullo) |
| `stale-battle` | `applyBattle` con forze diverse da quelle attuali della regione (arruolamenti, perdite, morale cambiati); confronto canonico, indipendente dall'ordine delle chiavi, degli eserciti e dei reggimenti. Per un assalto (#336) anche un seme diverso da quello dell'offerta in sospeso (`siege.assaultSeed`) |
| `invalid-outcome` | Esito di battaglia non valido (`validateBattleOutcome` non vuoto), da un hook o da `applyBattle` |
| `besieged` | #336: `recruit`, `resupply` o `transferSettlement` su un insediamento con un assedio (a qualunque stadio) |
| `no-target` | #336: `besiege` in una regione senza insediamento o con un insediamento della propria fazione |
| `contested` | #336: `besiege`, `assault` o `conquer` in una regione contesa (battaglia rinviata o pareggio esterno) |
| `already-besieging` | #336: l'esercito assedia già l'insediamento della sua regione |
| `not-besieging` | #336: `assault`, `withdraw` o `conquer` di un esercito senza ordine `siege` |
| `siege-not-ready` | #336: assalto prima di `startedDay + assaultPrepDays` |
| `assault-pending` | #336: un assalto è già ordinato |
| `already-fallen` | #336: assalto su un insediamento già caduto (`surrendered` o `stormed`) |
| `not-fallen` | #336: `conquer` durante il blocco |
| `invalid-mode` | #336: `conquer` con `mode` diverso da `occupy` e `sack` |
| `insufficient-men` | #336: `conquer` `occupy` di un esercito con al più `occupyGarrisonMen` uomini (l'esercito deve sopravvivere al distacco) |

### Seam di proprietà

`transferSettlement(s, settlementId, toFactionId, cause='test')` → `{ok:true, events}` è il seam di prova del **solo** mutatore del proprietario (`transfer`, interno). Non passa dal dispatcher: lo chiamano solo i test; in partita il proprietario cambia solo con `conquer` `occupy` di #336, che chiama `transfer` con causa `annex`. Guarnigione e scorte restano invariate. Emette `settlement-transferred`, poi controlla la vittoria. Rifiuti: `game-over`, `unknown-settlement`, `unknown-faction`, `same-owner`, `besieged` (#336: un insediamento assediato cambia proprietario solo con `conquer`; così l'«assedio del proprietario» resta impossibile).

### Query (pure)

`army`, `settlement`, `region`, `settlementIn(s, regionId)`, `armiesIn(s, regionId)`, `neighbors(s, regionId)`, `legCost(s, a, b)`, `pathfind(s, from, to)` → `{path, cost}`, `armyMen`, `armySpeedPoints`, `dailyFood`, `provisionCapacity`, `eta(s, armyId)`, `contested(s)`, `battleInput(s, regionId)`, `retreatDestination(s, regionId, factionId)`, `outcomeFor(s, factionId)` → `'victory'|'defeat'|null`, `effectiveConfig(s)`; assedio (#336): `besiegers(s, settlementId)` → id degli eserciti con ordine `siege` su quell'insediamento, nell'ordine di `s.armies`; `siegeFood(s, settlementId)` → fabbisogno giornaliero sotto blocco di qualunque insediamento (`null` se sconosciuto); `assaultInput(s, settlementId)` → ingresso dell'assalto senza seme, oppure `null` (vedi [Assalto e mura](#assalto-e-mura)).

Battaglie (funzioni pure, non lanciano mai per input sbagliati, accettano oggetti di un altro realm): `resolveBattle(input)` → esito oppure `null`, `validateBattleInput(input)` e `validateBattleOutcome(input, outcome)` → elenco di errori `'percorso: motivo'` (`[]` = valido). Vedi [Battaglie](#battaglie-p2-b-335).

- `pathfind`: Dijkstra sui costi di tratta; a parità di costo vince la regione con indice minore in `s.regions`.
- `eta`: giorni esatti secondo la regola di movimento, `ceil((costo dei tratti restanti − progresso) / punti al giorno)`; 0 senza ordine di marcia (anche con un ordine `siege`).
- `contested`: regioni con eserciti di due fazioni, nell'ordine di `s.regions`; difensore = proprietario dell'insediamento, attaccante = l'altra. In una regione senza insediamento (possibile in un descrittore: **terreno neutro**) le etichette sono una convenzione: «difensore» è la fazione presente con **indice minore in `s.factions`** (#335: prima era la fazione del primo esercito in `s.armies`; cambiata perché le battaglie non dipendano dall'ordine dell'array), e `battleInput` marca la battaglia come neutra, quindi nessuno dei due lati ne trae vantaggio. Gli eserciti di ciascun lato sono nell'ordine di `s.armies`.
- `battleInput`: copia profonda `{regionId, terrain, neutral?, attacker, defender}` con eserciti, morale e reggimenti `{id, role, combatKind, men}`; `neutral: true` solo in una regione senza insediamento (altrimenti la chiave manca); **senza seme** (lo aggiunge la fase battaglie con `randomSeed(s)`).
- `retreatDestination`: regione in cui ripiegherebbe la fazione sconfitta in `regionId` (vedi [Ritirata e distruzione](#ritirata-e-distruzione)), oppure `null`; utile anche all'anteprima della vista #339.

### RNG

`random(s)`, `randomInt(s, n)`, `randomSeed(s)`: mulberry32 con lo stato in `s.rng.state`, stessa sequenza di `ConquerUtil.rng(seed)` (`src/settlement-util.js`). È l'unica fonte di casualità dello stato: la usano il logoramento da fame, il seme di ogni battaglia (#335) e di ogni assalto (#336). L'**avversario scriptato (#337) non la usa**: estrarre da `s.rng` muterebbe lo stato, quindi stima le probabilità con `resolveBattle` su semi locali costanti (vedi [Avversario scriptato](#avversario-scriptato-p2-d-337)).

## Stato v2 e migrazioni

```
{ schema:'conquer.campaign', version:2, scenarioId, playerFactionId,
  day, rng:{seed, state}, nextId, nextEventSeq,
  config:{},                                   // solo override di OVERRIDABLE (surrenderHungerDays compreso, v2)
  factions:[{id, name, livery:{main, alt}}],   // esattamente 2
  regions:[{id, name, terrain, x, y}],
  roads:[{a, b, leagues}],                     // non orientate
  settlements:[{id, name, regionId, factionId, capital,
                stock:{population, food, wood, gold, equipment, horses},
                garrison:[{id, role, men}],
                siege:null|{factionId, startedDay, stage, hungryDays, garrisonMorale, assaultOrdered, assaultSeed}}],  // v2
  armies:[{id, name, factionId, regionId, regiments:[{id, role, men}],
           provisions, morale, hungryDays,
           order:null|{type:'march', path, progress}|{type:'siege', settlementId}}],                  // siege: v2
  events:[{seq, day, type, ...dati}],          // dal più vecchio, al massimo eventLimit
  outcome:null|{winnerFactionId, day} }
```

- Solo JSON puro: oggetti semplici, array, stringhe, booleani, `null` e interi sicuri (niente float, `-0`, `NaN`, `undefined`).
- `validate` controlla anche: grafo connesso, al massimo un insediamento per regione, id unici (insediamenti, eserciti e reggimenti condividono uno spazio di nomi), percorsi adiacenti e `0 ≤ progress < costo del primo tratto`, sequenza degli eventi crescente, coerenza dell'esito con i proprietari, override dentro `OVERRIDE_RANGE`, uomini per reggimento `1…MAX_MEN` e scorte `0…MAX_STOCK`.
- **Assedio (v2):** `siege` ha esattamente le sue 7 chiavi in quest'ordine; `factionId` è una fazione nota diversa dal proprietario; `startedDay` intero `1…day`; `stage` in `SIEGE_STAGES`; `hungryDays` intero `0…day − startedDay`; `garrisonMorale` `0…100`; `assaultOrdered` booleano, `true` solo in `blockade`; `assaultSeed` `null` oppure un uint32 solo con `assaultOrdered: true` (l'assalto proposto dalla fase assedi e rinviato dall'hook, vedi [Assalto e mura](#assalto-e-mura)). Un ordine `siege` ha esattamente `{type, settlementId}`, l'insediamento esiste, è nella regione dell'esercito e ha un assedio della fazione dell'esercito; ogni altro tipo d'ordine diverso da `march` è un errore. Ogni assedio ha almeno un esercito con un ordine `siege` su di esso. **Non** è controllato `hungryDays < surrenderHungerDays`: una soglia ritoccata non deve invalidare i salvataggi.
- `STOCK_KEYS` = id delle risorse del Builder (`population` = uomini arruolabili). I cavalli oggi vengono dalle stalle e non da `resources`: la fonte la sceglie il ponte di #339.
- **Migrazioni:** `restore` applica `MIGRATIONS[n]` finché `version < VERSION`, poi valida. Una versione sconosciuta o futura (0, 3, non intera) dà `null`.
- **#335 non cambia lo stato:** nessun campo nuovo, `VERSION` resta 1, `s.config` invariato. Una battaglia rinviata non è salvata come «pendente»: resta una regione contesa, che è già uno stato valido e salvabile. Gli stati di #334 restano validi e i loro stalli si combattono al primo giorno.
- **`MIGRATIONS[1]` (#336, v1 → v2)**, pura (oggetti nuovi, ingresso intatto) e **severa**. Lancia, e quindi `restore` dà `null`, se: `settlements`, `armies` o `events` non sono array; un insediamento ha già la chiave `siege`; un ordine d'esercito non è di tipo `march`; `config` contiene `surrenderHungerDays`; un evento ha uno dei 6 tipi di v2 (`siege-started`, `settlement-surrendered`, `assault-resolved`, `operation-withdrawn`, `fief-annexed`, `raid-resolved`). Altrimenti restituisce `Object.assign({}, v1, {version: 2, settlements})` dove ogni insediamento semplice diventa `Object.assign({}, st, {siege: null})`: l'ordine delle chiavi di `STATE_KEYS` resta, `siege` viene dopo `garrison` come in `newCampaign` (identico byte per byte); tutto il resto è lasciato a `validate`. Senza i rifiuti, un v1 non valido (per esempio uno stato v2 rietichettato `version: 1`) verrebbe «ripulito» in un v2 apparentemente valido. Il codice di #334/#335 rifiuta gli stati v2 (versione futura): accettabile perché non esistono salvataggi; la chiave provvisoria `conquer.campaign.v1` della vista #339 si ripristina comunque attraverso la migrazione.
- **Provenienza delle prove (#336):** `qa/campaign-v1-states.cjs` (formato `conquer.campaign.v1-fixtures`, solo dati congelati) contiene 7 stati v1 **autentici** della Valle, generati **prima** di toccare il motore con `march/campaign-engine.js` a `d62aa242` (blob identico a `c7a9ef42`): giorno 1; marcia a metà tratto; regione contesa con battaglia rinviata; dopo una battaglia con `army-retreated`; fame con `provisionDays: 1` e registro eventi accorciato (`eventLimit: 3`); dopo `transferSettlement`; partita finita. Ogni voce conserva la ricetta (comandi e giorni, come dati) e, salvo la partita finita, la **continuazione v1** dopo `advance(10)` senza hook. La regressione verifica che lo stato migrato coincida con il sollevamento indipendente (versione 2, `siege: null` in coda a ogni insediamento), che la ricetta rigiocata dal motore v2 dia lo stesso stato e che la continuazione v2 coincida con la continuazione v1 sollevata: senza assedi la v2 si comporta come la v1.
- **Seme degli esiti esterni:** il punto aperto di D-CAMPAIGN-BATTLE-261216 (verificare il seme dichiarato da `applyBattle`) è chiuso in v2 **solo per gli assalti**: `siege.assaultSeed` registra il seme dell'assalto proposto e rinviato, e `applyBattle` accetta soltanto quello (un assalto esterno deve quindi essere stato proposto da `advance`). Per le **campali** resta **APERTO** (WORLD-08): servirebbe un registro dei semi pendenti per regione con un suo ciclo di vita, e cambierebbe il contratto «nessuna battaglia proposta richiesta» di `applyBattle` di #335.

## Descrittore

Dati puri, scritti a mano oggi e generabili in futuro dal World Lab o dall'Atlas:

```
{format:'conquer.campaign.descriptor', formatVersion:1, id, name, playerFactionId, config?,
 factions:[{id, name, livery:{main, alt}}],
 regions:[{id, name, terrain, x, y}],          // x, y: coordinate schematiche intere per la vista #339
 roads:[{a, b, leagues}],                       // leghe intere 1…99
 settlements:[{id, name, regionId, factionId, capital?, stock?:{parziale, mancanti = 0}, garrison?:[{role, men}]}],
 armies:[{id, name, factionId, regionId, regiments:[{role, men}], provisions?, morale?}]}
```

Gli id dei reggimenti sono generati (`reg-N`): prima quelli degli eserciti, poi quelli delle guarnigioni, nell'ordine del descrittore; un id già usato dal descrittore (per esempio un esercito chiamato `reg-1`) viene saltato. Le provviste iniziali, se mancano, sono la capacità piena; il morale, se manca, è `startMorale`; un nome mancante o vuoto diventa l'id. Le posizioni iniziali non generano allarmi. `validateDescriptor` segnala gli errori con codici stabili (`region-terrain`, `road-duplicate`, `graph-disconnected`, `settlement-region-taken`, `faction-without-settlement`, `army-duplicate`, `config-value`…); gli override di configurazione passati a `newCampaign` sono validati insieme al descrittore. **Limiti di grandezza:** override entro `OVERRIDE_RANGE`, uomini per reggimento (eserciti e guarnigioni) `1…MAX_MEN`, scorte `0…MAX_STOCK`; così fabbisogni e capacità di provviste restano interi sicuri e ogni descrittore accettato dà una partita valida.

## Scenario «La Valle del Guado» (`valle-del-guado`)

```
                 Pratolungo ───── 8 ───── Guadonero
                 (pianura)                (palude)
                /    │                    │      \
              8      4                    4       6
             /       │                    │        \
   Altopiano         │                    │         Montevetta
   (colline)         │                    │         (montagne)
             \       │                    │        /
              8      │                    │       6
               \     │                    │      /
                 Selvascura ──── 10 ──── Colle Rosso
                 (bosco)                  (colline)

   Casa Azzurra (giocatore): Roccalta (capitale), Borgo dei Prati, Castagneto
   Casa Vermiglia:           Torre del Guado, Rocca Rossa, Vettalta (capitale)
```

| Regione | Terreno | Insediamento | Fazione | Scorte (pop/cibo/legno/oro/equip./cavalli) | Guarnigione |
|---|---|---|---|---|---|
| Altopiano | colline | Roccalta | Azzurra, capitale | 200/3000/400/1500/120/20 | leve 20, fanti 15, arcieri 15 |
| Pratolungo | pianura | Borgo dei Prati | Azzurra | 80/1200/150/300/20/4 | leve 20 |
| Selvascura | bosco | Castagneto | Azzurra | 60/800/500/200/10/2 | leve 20 |
| Guadonero | palude | Torre del Guado | Vermiglia | 60/700/150/250/10/2 | leve 20 |
| Colle Rosso | colline | Rocca Rossa | Vermiglia | 80/1200/150/300/20/4 | leve 20 |
| Montevetta | montagne | Vettalta | Vermiglia, capitale | 200/3000/400/1500/120/20 | leve 20, fanti 15, arcieri 15 |

Eserciti iniziali: «Oste Azzurra» ad Altopiano e «Oste Vermiglia» a Montevetta, ciascuna con leve 20, fanti 15 e arcieri 15 (50 uomini, 10 viveri al giorno, 120 di provviste, morale 100).

Tratte (costo = `ceil(leghe × (costo terreno A + costo terreno B) / 2)`):

| Tratta | Leghe | Costo | Giorni fanteria (40) | Giorni cavalleria (80) |
|---|---|---|---|---|
| Altopiano–Pratolungo | 8 | 100 | 3 | 2 |
| Altopiano–Selvascura | 8 | 120 | 3 | 2 |
| Pratolungo–Selvascura | 4 | 50 | 2 | 1 |
| Pratolungo–Guadonero | 8 | 120 | 3 | 2 |
| Selvascura–Colle Rosso | 10 | 150 | 4 | 2 |
| Guadonero–Colle Rosso | 4 | 70 | 2 | 1 |
| Guadonero–Montevetta | 6 | 135 | 4 | 2 |
| Colle Rosso–Montevetta | 6 | 120 | 3 | 2 |

Percorsi chiave: Altopiano → Guadonero via Pratolungo, costo 220 (fanteria 6 giorni, cavalleria 3). Altopiano → Montevetta via Pratolungo e Guadonero, costo 355 (fanteria 9, cavalleria 5).

## Il giorno: ordine delle fasi

`advance` esegue per ogni giorno:

1. **Orologio:** `day + 1`.
2. **Vitto** (ogni esercito, in **ordine di id**, non d'array; da #335): vedi sotto.
3. **Movimento**, in due passi perché l'esito **non dipenda dall'ordine** di `s.armies`:
   - *passo 1:* ogni esercito con un ordine aggiunge i suoi punti al progresso; quando il progresso copre il costo del tratto entra nella regione successiva (il resto passa al tratto dopo, quindi più tratti brevi in un giorno sono possibili). Un esercito che oggi non completa alcun tratto **tiene** la sua regione per tutta la fase;
   - *passo 2:* si applicano gli ingressi. A ogni ingresso: allarme d'invasione, poi arresto al contatto (solo contro eserciti ostili che tengono la regione), poi arrivo a destinazione (`movement-arrived`, il resto del progresso si perde);
   - infine un `encounter` per ogni regione contesa in cui oggi è entrato almeno un esercito.
4. **Battaglie** (#335): una battaglia in **ogni** regione contesa dopo il movimento, nell'ordine di `s.regions` (contatti di oggi, arruolamenti in regioni contese, pareggi o rinvii di ieri, stalli di stati #334). Vedi [Battaglie](#battaglie-p2-b-335).
5. **Assedi** (#336): ogni insediamento con l'assedio allo stadio `blockade`, nell'ordine di `s.settlements`: razione, fame, resa, assalto ordinato. Vedi [Fase assedi](#fase-assedi).

Il movimento usa **punti interi**: costo per lega del terreno (pianura 10, bosco 15, colline 15, palude 20, montagne 25) e punti al giorno per classe di velocità (fanteria 40, cavalleria 80: i rapporti 1× / 2× di D-WORLD-SPEED-261115; la classe carri, 60 = 1,5×, è definita ma nessun ruolo la usa: convogli e messaggeri non sono simulati, nemmeno nello stato v2). **Un esercito procede al passo del reggimento più lento.** Durante un tratto l'esercito resta contabilizzato nella regione di partenza: mangia lì, conta lì per gli scontri e per le invasioni. Un esercito con morale sotto `minMoraleToMarch` conserva l'ordine ma non avanza.

## Vitto, fame e logoramento

- Fabbisogno giornaliero: `ceil(Σ uomini × centesimi di cibo per uomo / 100)` (fanti 0,20, cavalieri 0,60).
- In una regione il cui insediamento è della propria fazione l'esercito mangia **prima dal granaio** (`stock.food`), poi dalle provviste, anche se è in marcia. Altrove mangia solo dalle provviste.
- **Granaio chiuso (#336):** il granaio di un insediamento con un assedio, a qualunque stadio, non nutre nessun esercito, nemmeno quello del proprietario (che in quella regione è comunque in una regione contesa): mangia le sue provviste. Fuori dal blocco guarnigione e popolazione non mangiano: le scorte restano statiche come prima di #336.
- Gli eserciti sono serviti in **ordine di id** (confronto per unità di codice, non per lingua), non nell'ordine di `s.armies`: se più eserciti della stessa fazione condividono un granaio che non basta, mangia per primo l'id minore; anche le estrazioni del logoramento seguono quest'ordine. Così la fame, che riduce morale e uomini prima delle battaglie, non dipende dall'ordine dell'array (#335; in #334 si seguiva l'array).
- Giorno nutrito: `hungryDays = 0` e morale +5 in terra propria (riposo) o +1 altrove, massimo 100.
- Giorno di fame: provviste a 0, `hungryDays + 1` (al primo giorno un solo evento `army-starving`), morale −10 (a 0 un evento `army-exhausted`). Ogni reggimento perde `uomini × 30 / 1000` uomini: la parte intera sempre, la frazione con probabilità pari al resto, estratta dall'RNG dello stato. I reggimenti a 0 spariscono; un esercito senza reggimenti è rimosso con `army-destroyed` (`cause:'hunger'`).
- Le provviste si ricaricano solo con il comando `resupply`, come in MARCH. Capacità = fabbisogno × 12 giorni.

## Allarme d'invasione

Un evento `region-invaded` per **invasione distinta**: quando un esercito entra in una regione il cui insediamento è di un'altra fazione, e quella fazione non aveva già eserciti nella regione all'inizio della fase di movimento né ha già dato l'allarme in quel giorno. Restare, rinforzare con un secondo esercito o rientrare nello stesso giorno non rinnova l'allarme; uscire e rientrare in un giorno successivo è una nuova invasione. Nessun campo d'invasione nello stato: l'allarme deriva dalle presenze.

L'allarme è emesso **subito** come evento di dominio. Il recapito al governante via messaggero (a cavallo o a piedi, D-MSG-FOOT-261115) **non è simulato**: semplificazione registrata in DECISIONS, **APERTO**. Testi italiani e filtro per il giocatore (`ownerFactionId === playerFactionId`) stanno nella vista #339.

## Contatto e battaglia

Un esercito che entra in una regione **tenuta** da un esercito di un'altra fazione **si ferma** (ordine annullato, nessun `movement-arrived` anche se era la destinazione). Tiene la regione chi oggi non completa alcun tratto: un esercito fermo, esausto o ancora a metà di un tratto in uscita (durante un tratto resta contabilizzato nella regione di partenza). Gli eserciti che si muovono nello stesso giorno **non si fermano a vicenda**: se si incrociano sulla stessa strada o uno attraversa la regione che l'altro lascia, non si incontrano (semplificazione); se finiscono il giorno nella stessa regione, quella regione è contesa comunque.

Dopo il movimento è emesso un evento `encounter` per ogni regione contesa in cui quel giorno è entrato almeno un esercito, con **tutti** gli eserciti presenti in ordine di `s.armies`; uno stallo che prosegue non lo ripete. L'esito non dipende dall'ordine degli eserciti nell'array (un test lo verifica invertendolo). **Lo stesso giorno**, subito dopo, la fase battaglie combatte in ogni regione contesa (vedi [Battaglie](#battaglie-p2-b-335)). Lo **stallo** senza perdite esiste ormai solo quando un hook rinvia la battaglia (per esempio una battaglia CAMPAL ancora da giocare): finché dura, gli eserciti possono andarsene con un nuovo ordine. Anche l'arruolamento può creare un esercito in una regione già contesa (senza `encounter`): combatte il giorno dopo. Fa fede `contested(s)`, che con `battleInput(s, regionId)` è l'ingresso dello scontro per il risolutore automatico e per #338.

## Battaglie (P2-b, #335)

### Contratto d'ingresso e d'esito

Ingresso = `battleInput(s, regionId)` + `seed` (lo stesso oggetto che riceve `hooks.resolveBattle`, con le chiavi `regionId`, `terrain`, `neutral` se vale `true`, `attacker`, `defender`, `seed`):

```
{ regionId?, terrain, neutral?, seed, // terrain: chiave di CONFIG.terrain; neutral: booleano, assente = false; seed: intero 0…2^32−1
  attacker: Side, defender: Side }
Side  = { factionId, armies: [Force, …almeno 1] }
Force = { armyId, morale: intero 0…100, regiments: [{id, role, combatKind, men}, …almeno 1] }
```

- `role` è una chiave di `CONFIG.roles`, `combatKind === CONFIG.roles[role].combatKind`, `men` intero `1…MAX_MEN`; le due fazioni sono diverse; tutti gli `armyId` e gli id dei reggimenti sono unici, su entrambi i lati e fra loro (lo spazio di nomi unico dello stato).
- **`neutral`** (facoltativo, `true` o `false`; assente = `false`): `true` = **terreno neutro**, una regione senza insediamento che nessuno tiene. Il motore lo aggiunge solo lì; il difensore non ha il bonus `defenderPct` e le etichette «attaccante» e «difensore» non contano (vedi la formula). Con `false` o senza la chiave il difensore tiene la regione: è il proprietario dell'insediamento (o la guarnigione di #336).
- **Chiavi facoltative dell'assalto (#336), retrocompatibili:** `fortificationPct`, intero `100…MAX_FORTIFICATION_PCT` (le mura: moltiplica il punteggio del difensore dopo `defenderPct` e prima della fortuna; assente = 100, un'identità esatta), e `settlementId` (id valido; il difensore deve essere **esattamente una** `Force` con `armyId === settlementId`: la guarnigione). Nessuna delle due è ammessa con `neutral: true`. Le altre chiavi in più **al primo livello** (`regionId` e altre) restano tollerate e ignorate. Dentro `Side`, `Force` e reggimento le chiavi sono esatte.
- **Guarnigione (#336):** il difensore di un assalto è la `Force` `{armyId: settlementId, morale: siege.garrisonMorale, regiments: garrison con combatKind}`; gli id non collidono grazie allo spazio di nomi condiviso. La guarnigione **non** combatte nelle campali (APERTO).

Esito (esattamente 4 chiavi, solo JSON):

```
{ winner: 'attacker'|'defender'|null,
  lossesByRegiment: {[regimentId]: uomini persi, intero 0…men},  // chiavi = esattamente tutti i reggimenti dei due lati (0 ammesso)
  finalMorale: {[armyId]: intero 0…100},                         // morale ASSOLUTO dopo la battaglia; chiavi = esattamente tutte le Force
  retreat: 'attacker'|'defender'|null }                          // il lato che lascia la regione
```

- **`finalMorale`** è assoluto e per `Force` (esercito o guarnigione), non un delta: chi applica l'esito non deve conoscere quello iniziale.
- **`retreat`** è `null` oppure il lato sconfitto, mai il vincitore; la regione di destinazione la sceglie il motore ([Ritirata e distruzione](#ritirata-e-distruzione)).
- **Pareggi solo esterni:** `winner: null` implica `retreat: null` ed è ammesso solo da una fonte esterna (per esempio un timeout CAMPAL). Anche un vincitore con `retreat: null` è ammesso (nessuno si muove). Un vincitore esterno annientato è ammesso: il motore lo distrugge. Il risolutore automatico non dà mai pareggi e restituisce sempre `retreat` = sconfitto.
- `validateBattleOutcome(input, outcome)` è l'**unico contratto di formato**, condiviso da hook, `applyBattle`, suite e #338: include gli errori dell'ingresso con prefisso `input-`, poi controlla chiavi esatte, valori e coerenza di `winner` e `retreat`, chiavi proprie delle due mappe confrontate con l'ingresso, interi sicuri entro i limiti (niente `-0`, `NaN`, decimali). Le chiavi si leggono come proprie (`Object.hasOwn`): un esercito di nome `__proto__` è valido per `ID_RE`, e il motore costruisce le mappe con `Object.fromEntries`, mai con assegnazioni.
- `resolveBattle(input)` restituisce `null` se `validateBattleInput(input)` non è vuoto; non muta l'ingresso e funziona anche con un ingresso congelato in profondità. Copia `fortificationPct` e `settlementId` quando ci sono.

### Risolutore automatico e `CONFIG.battle`

Una formula astratta a interi, non una simulazione. La tabella è congelata e **non sovrascrivibile per partita** (`OVERRIDE_RANGE` invariato): `resolveBattle` resta funzione pura del solo ingresso, per la suite, per CAMPAL e per #336 (stesso compromesso delle tabelle di #334). Valori **provvisori**.

| Chiave | Valore | Significato |
|---|---|---|
| `power` | leve 2, leve arciere 2, fanti 3, arcieri 3, uomini d'arme 5, cavalieri 10 | forza per uomo, per ruolo: rapporti coerenti con l'oro per uomo (2/15/25/40) e con i profili di combattimento (cavaliere hp 20, armatura 3, danno 2 contro fante hp 8, armatura 1) |
| `exposurePct` | leve 120, fanti e arcieri 100, uomini d'arme 80, cavalieri 70 | quota del tasso di perdite del lato che tocca al ruolo (armatura, cavallo) |
| `terrainPct` | fanteria 100 (palude 90); arcieri: bosco 75, colline 125, montagne 110, altrove 100; cavalieri: pianura 130, colline 90, bosco 35, palude 30, montagne 35 | efficacia per `combatKind` e terreno. Il cavaliere è debole **per uomo**, non solo per costo: in bosco, palude e montagna vale 3,5 / 3 / 3,5 contro 3 / 2,7 / 3 di un fante e 5 / 4,5 / 5 di un uomo d'arme; in pianura 13 |
| `defenderPct` | pianura 110, bosco 115, colline 120, palude 110, montagne 125 | il lato il cui insediamento è nella regione vale di più, soprattutto su terreni chiusi; **niente bonus su terreno neutro** (`neutral: true`) |
| `moraleFloorPct` | 50 | morale 0 combatte al 50% della forza, morale 100 al 100% |
| `luckPct` | 15 | fortuna di ciascun lato fra 85% e 115% |
| `winnerLossPct`, `loserLossMinPct`, `loserLossMaxPct` | 15, 30, 70 | tasso di perdite del vincitore (15 a forze pari, verso 0 con forze soverchianti) e dello sconfitto (da 30 a 70) |
| `winMoraleGain`, `lossMoraleBase`, `moralePerLossPct` | 10, 15, 50 | morale dopo la battaglia |

Formula in 8 passi (solo interi, `floor` a ogni passo, nessuna dipendenza dall'ordine di eserciti e reggimenti):

1. **Forza di un esercito:** `raw = Σ men × power[role] × terrainPct[combatKind][terreno]`; `forza = floor(raw × (moraleFloorPct + floor((100 − moraleFloorPct) × morale / 100)) / 100)`.
2. **Forza di un lato** = somma dei suoi eserciti; per il difensore `D = floor(D × defenderPct[terreno] / 100)`, salvo su terreno neutro (nessun bonus); poi, in un assalto, le mura: `D = floor(D × fortificationPct / 100)` (#336; senza la chiave il passo è l'identità e ogni campale resta identica).
3. **Fortuna:** flusso locale con stato iniziale `seed` (mulberry32, `randomInt` del motore; `s.rng` non è mai toccato), 2 estrazioni, prima l'attaccante poi il difensore: `l = 100 − luckPct + randomInt(2·luckPct + 1)`; `punteggio = max(1, floor(forza × l / 100))`. Su terreno neutro estrae per primo il lato con il `factionId` **minore** (confronto per unità di codice, non per lingua), qualunque sia la sua etichetta.
4. **Vincitore:** il punteggio maggiore. A parità tiene il difensore; su terreno neutro decide una **terza estrazione** dallo stesso flusso, `randomInt(2)`: 0 = vince il lato che ha estratto per primo, 1 = l'altro.
5. **Tassi del lato**, con W = punteggio del vincitore e L = dello sconfitto: `winnerPct = floor(winnerLossPct × 2 × L / (W + L))`; `loserPct = loserLossMinPct + floor((loserLossMaxPct − loserLossMinPct) × (W − L) / (W + L))`.
6. **Perdite di un reggimento:** `min(men, floor((men × tasso × exposurePct[role] + 5000) / 10000))` (arrotondamento a metà per eccesso, senza RNG). Il vincitore perde al massimo il 18% più mezzo uomo: ogni suo reggimento sopravvive, anche se ha un solo uomo.
7. **Morale finale** di ogni esercito, fra 0 e 100: vincitore `morale + winMoraleGain − floor(winnerPct × moralePerLossPct / 100)`; sconfitto `morale − lossMoraleBase − floor(loserPct × moralePerLossPct / 100)`.
8. **`retreat`** = lato sconfitto.

Le chiavi dell'esito sono nell'ordine `winner`, `lossesByRegiment`, `finalMorale`, `retreat`; quelle delle mappe seguono l'ordine dell'ingresso (attaccanti, poi difensori).

**Garanzie** (verificate dai test): con `floor(A × 85/100) > floor(D × 115/100)` vince A con ogni seme, e simmetricamente D; a parità di composizione il doppio degli uomini vince sempre, su ogni terreno, morale, lato e seme (margine 2/1,25 = 1,6 > 115/85 ≈ 1,353); un reggimento o del morale in più al vincitore non ribalta mai l'esito con lo stesso seme; lo sconfitto perde una quota di uomini almeno pari a quella del vincitore (15 × 120 = 1800 < 30 × 70 = 2100, a meno di mezzo uomo di arrotondamento per reggimento); **su terreno neutro le etichette non contano**: scambiare attaccante e difensore dà lo stesso esito per ciascuna fazione con ogni seme (stesso vincitore, stesse perdite, stesso morale), e a forze pari ognuno vince esattamente nel 50% dei casi; interi sicuri anche a `MAX_MEN` con molti reggimenti (`raw` per reggimento ≤ 1,3·10^7).

Probabilità di vittoria dell'**attaccante** (OSTE = leve 20 + fanti 15 + arcieri 15). «Esatta» = sulle 31 × 31 coppie di fortuna equiprobabili (su terreno neutro una parità vale mezzo caso); «misurata» = semi 1…200 del motore.

| Scenario | Esatta | Misurata |
|---|---|---|
| oste contro oste, pianura o palude | 23,9% | 53/200 |
| oste contro oste, bosco | 15,2% | 34/200 |
| oste contro oste, colline | 8,4% | 15/200 |
| oste contro oste, montagne | 4,1% | 5/200 |
| oste contro oste, terreno neutro (qualunque terreno) | 50% | 98/200 |
| due osti contro una, pianura o montagne | 100% | 200/200 |
| un'oste contro due, colline | 0% | 0/200 |
| 20 cavalieri contro 80 leve: pianura / palude / bosco / montagne | 100% / 0% / 0% / 0% | 200 / 0 / 0 / 0 |
| 40 cavalieri contro 40 uomini d'arme: pianura / bosco, palude o montagne | 100% / 0% | 200 / 0 |
| 40 cavalieri contro 40 fanti: pianura / bosco / palude / montagne | 100% / 54,7% / 53,2% / 30,1% | 200 / 111 / 107 / 56 |
| 40 cavalieri contro 40 leve, qualunque terreno | 100% | 200/200 |
| 40 uomini d'arme contro 60 leve, pianura | 100% | 200/200 |
| oste a morale 10 contro oste intatta, pianura | 0% | 0/200 |
| 45 fanti contro 45 arcieri: colline / pianura | 0% / 23,9% | 0 / 53 |
| due osti + 10 cavalieri contro la guarnigione di Roccalta, colline | 100% | 200/200 |

Esempio a forze pari (oste contro oste in pianura, seme 1): vince l'attaccante, che perde 7 uomini su 50 e resta a morale 100 (+10 −3, tetto 100); lo sconfitto perde 18 uomini su 50 e scende a 69. A forze pari l'attaccante perde circa 3 volte su 4 in pianura e 24 su 25 in montagna: per attaccare serve superiorità (voluto; numeri da tarare).

### Fase battaglie

- Elenco = `contested(s)`, calcolato **una volta** all'inizio della fase, nell'ordine di `s.regions`. Per ogni regione: ingresso = `battleInput` + `seed = randomSeed(s)`, estratto **sempre**, anche se l'hook rinvia o fornisce l'esito: il flusso dell'RNG non dipende da chi risolve.
- Lati come in `contested`: tutti gli eserciti di una fazione presenti nella regione formano il suo lato (più eserciti per lato sono ammessi). Le guarnigioni **non** combattono in campale: combattono solo negli assalti di #336.
- **Chi difende:** il proprietario dell'insediamento della regione, anche se il suo esercito è appena arrivato (per esempio in soccorso). In una regione senza insediamento nessuno difende: l'ingresso ha `neutral: true`, nessun bonus, etichette ininfluenti. Il motore non usa «chi c'era prima» nel giorno: non è nello stato, e una battaglia rinviata o applicata dopo (`applyBattle`) deve avere lo stesso ingresso.
- Calcolare l'elenco una volta sola è sicuro: una ritirata entra solo in una regione con insediamento proprio e senza eserciti ostili, che con 2 fazioni non è contesa e non lo diventa; ogni esercito sta in una sola regione; quindi le battaglie dello stesso giorno sono indipendenti fra loro.
- Il vitto viene prima: un esercito affamato combatte con il morale già ridotto, uno esausto (morale 0) al 50% della forza. Chi si ritira in terra propria mangia dal granaio e riposa dal giorno dopo.
- Le battaglie **non cambiano mai proprietario** né esito della partita (conquista volontaria: [march.md](march.md), D-CAMPAIGN-261215).
- **Soccorso (#336):** un soccorso è semplicemente una marcia nella regione assediata. Gli assedianti la tengono (il loro ordine `siege` non li muove), quindi il contatto ferma chi arriva e la battaglia si combatte lo stesso giorno, con il proprietario come difensore. Alla fine dell'applicazione dell'esito (auto, hook o `applyBattle`) gli assedianti distrutti o in ritirata (ordine annullato) non assediano più e un assedio rimasto senza assedianti è tolto (`operation-withdrawn`, causa `relief`).

### Applicazione dell'esito

Un unico scrittore per le tre fonti (`auto`, `hook`, `external`), diviso internamente in perdite e ritirata (la parte delle perdite sarà riusata da #336):

1. evento `battle-resolved`, con i totali calcolati prima di mutare;
2. **perdite:** per ogni `Force` dell'ingresso che è un esercito, gli uomini persi si tolgono dai reggimenti, i reggimenti a 0 spariscono, il morale diventa `finalMorale`; un esercito rimasto senza reggimenti è rimosso con `army-destroyed` (`cause:'battle'`), qualunque sia il lato;
3. **ritirata**, se `retreat` nomina un lato (vedi sotto);
4. con `retreat: null` (pareggio esterno, o vincitore senza ritirata) nessuno si muove: la regione resta contesa e si combatte di nuovo il giorno dopo;
5. (#336) gli assedi rimasti senza assedianti sono tolti con causa `relief`.

Il vincitore conserva il suo ordine: chi entrava è già stato fermato dal contatto; chi teneva la regione a metà di un tratto in uscita prosegue il giorno dopo con il suo progresso.

### Ritirata e distruzione

- **Destinazione** = `retreatDestination(s, regionId, factionId)`: fra le regioni adiacenti, quelle il cui **insediamento** appartiene alla fazione sconfitta e che non ospitano eserciti di altre fazioni (una regione senza insediamento non è «amica»); vince il costo di tratta minore, a parità l'indice minore in `s.regions` (la regola di `pathfind`). Nella Valle, chi perde a Guadonero ripiega: la Casa Azzurra a Pratolungo, la Vermiglia a Colle Rosso (70 < 135). Una regione propria **assediata** non è mai una destinazione: ospita gli assedianti (verificato da un test e dal fuzz di #336).
- Ogni esercito superstite del lato sconfitto, nell'ordine di `s.armies`, va **subito** nella destinazione: ordine annullato (anche il progresso si perde), evento `army-retreated`. La ritirata è istantanea: non consuma punti, ignora `minMoraleToMarch`, non dà allarme né contatto (la regione è amica e senza ostili); provviste e `hungryDays` restano invariati.
- **Senza destinazione** ogni esercito superstite dello sconfitto è distrutto: `army-destroyed` con `cause:'no-retreat'`.

### Hook e percorso esterno

`advance(s, days, hooks)`: `hooks.resolveBattle(copia JSON dell'ingresso)` ha **tre stati**:

- `undefined` → risolutore automatico (`source:'auto'`);
- `null` → battaglia **rinviata** per quel giorno: nessuna mutazione, la regione resta contesa e la battaglia è riproposta il giorno dopo (con un seme nuovo);
- un oggetto → copiato, validato con `validateBattleOutcome` contro l'ingresso costruito dal motore e applicato (`source:'hook'`).

Un esito non valido annulla **l'intera chiamata** di `advance` (stato identico byte per byte a prima) e dà `{ok:false, reason:'invalid-outcome'}`; un hook che lancia provoca lo stesso ripristino, poi l'eccezione viene rilanciata. Il ripristino avviene sul posto: `s` resta lo stesso oggetto, con l'ordine delle chiavi conservato, ma i riferimenti a oggetti interni presi prima della chiamata non sono più validi. L'istantanea (copia JSON dello stato) si prende solo se c'è un hook `resolveBattle`. Gli hook sono sincroni (una Promise è un esito non valido), ricevono una copia (mutarla non tocca lo stato) e **non devono chiamare comandi su `s`** (rientro vietato, solo documentato).

Percorso esterno per #338 e #339, con lo **stesso codice** dell'automatico:

- **(a) sincrono, senza interfaccia:** `advance(s, n, {resolveBattle: campalResolve})`.
- **(b) asincrono, giocato dal giocatore:** la vista avanza un giorno alla volta con `{resolveBattle: i => coinvolgeGiocatore(i) ? null : undefined}` e conserva l'ingresso con il seme; la battaglia del giocatore resta in sospeso (regione contesa, stato valido e salvabile) e la vista smette di avanzare; il giocatore sceglie CAMPAL oppure «automatica» (`applyBattle(s, {input, outcome: resolveBattle(input)})`); alla fine `applyBattle(s, {input, outcome})`.
- Applicare subito dopo il rinvio dà lo stesso stato del percorso automatico dello stesso giorno, salvo `source:'external'` (un test lo verifica). Se nel frattempo le forze cambiano (arruolamento, logoramento, morale, un giorno avanzato che le modifica) `applyBattle` risponde `stale-battle`; se la regione non è più contesa, `no-battle`. Un giorno passato **senza** alcun cambiamento delle forze non è riconoscibile, perché l'ingresso non contiene il giorno: l'esito resta applicabile, dato che riguarda forze identiche. La vista deve comunque applicare prima di avanzare.
- **Confronto delle forze canonico:** `applyBattle` confronta terreno, `neutral` (assente = `false`), fazioni dei due lati e, per ogni esercito (per `armyId`), morale e reggimenti (per `id`: ruolo e uomini), **senza** badare all'ordine delle chiavi, degli eserciti e dei reggimenti, che il contratto del risolutore dichiara irrilevante. Un produttore esterno può quindi ricostruire o riordinare l'ingresso (per esempio l'adattatore CAMPAL che ordina gli eserciti, o `reversed()` della suite); spostare un reggimento in un altro esercito, scambiare i lati o aggiungere chiavi dentro `Side`, `Force` o reggimento dà `stale-battle`. Il motore applica sempre la propria copia, nell'ordine di `s.armies`.
- **Autorità:** un comando `applyBattle` / `battle-outcome` con `factionId` (qualunque, anche uno dei due lati) è rifiutato con `not-owner`, prima di ogni altro controllo salvo `game-over`. Un esito di battaglia spetta all'**ospite** (la vista, l'adattatore CAMPAL), mai a una fonte d'ordini che parla per una fazione: l'avversario scriptato (#337), che manda i suoi ordini con `factionId`, non può dettare l'esito delle proprie battaglie. Fra ospite e motore non c'è altro controllo d'autorità in #335: **APERTO** (server WORLD-08).
- **Seme dichiarato:** per `source:'external'` il `seed` dell'evento `battle-resolved` è quello che il chiamante dichiara nell'ingresso, **non verificato**: il motore non conserva i semi estratti per le battaglie rinviate (servirebbe un campo di stato, quindi `VERSION 2`, che il piano di #336 riserva all'assedio). Allo stesso modo `applyBattle` non richiede che la battaglia sia stata proposta da un `advance`: basta che la regione sia contesa ora con le stesse forze (per esempio un esercito appena arruolato in una regione contesa può essere risolto subito). Il seme non cambia lo stato, che dipende solo dall'esito fornito; un replay deve comunque registrare gli esiti esterni. Gli **assalti** di #336 fanno eccezione a entrambi i punti: seme verificato e assalto proposto richiesto (`siege.assaultSeed`, vedi [Assalto e mura](#assalto-e-mura)).

## Battaglia CAMPAL (P2-e, #338)

`march/campaign-campal.js` è la **seconda implementazione** di `resolveBattle(input) → outcome`: costruisce la scena dagli eserciti di campagna, combatte la battaglia a reggimenti vera del gioco (Formation Engine, IA di battaglia, regole di combattimento, tutti invariati) e traduce lo stato finale nelle stesse 4 chiavi. Contratto d'ingresso, contratto d'esito e percorsi verso il motore sono quelli di [Battaglie](#battaglie-p2-b-335): qui non cambia nulla nel motore. Regole, numeri e nomi di questa sezione sono **PROPOSTA TECNICA #338, da confermare** ([D-CAMPAIGN-CAMPAL-261223](context/DECISIONS.md)).

### API (`ConquerCampaignCampal`, congelata)

| Funzione | Risultato |
|---|---|
| `TUNING` | Tutti i numeri dell'adattatore, congelati in profondità. Non sono regole di combattimento e non stanno in `CONFIG`. |
| `buildScene(input, overrides?)` | La scena, solo dati: `{tuning, dice, neutral, west, men, armies, pools: {attacker, defender}, blocks, units: {attacker, defender}}`. `null` = **rifiutata**, decide il risolutore automatico. Vale per **una** battaglia: l'ospite muove le figure della scena, quindi per ricombattere se ne costruisce un'altra. |
| `startBattle(scene, host, {factions, player}?)` | Forma i reggimenti sull'ospite, dà morale e ordini e restituisce `{step(dt) → finita, status(), outcome()}`. `step(dt)` va chiamato dopo **ogni** tick di combattimento con lo stesso `dt` (il tempo si accumula: un passo variabile va bene). `outcome()` è `null` finché la battaglia non è finita; `status()` dà `{over, time, loser, start, ranks, alive}`, con gli uomini per lato, per un pannello o un test. |
| `headlessHost(kit, scene)` | Ospite senza pagina, con `tick(dt)`. |
| `resolver(createKit, overrides?)` | Le tre cose insieme: `campalResolve(input) → esito \| undefined`, da passare come `hooks.resolveBattle` o a `Suite.run(campalResolve, …)`. |

- **Ospite** = `{formations: ConquerFormationGame, rules: ConquerCombatRules, units(): figure vive}`. Le figure si ritrovano per id, perché `ConquerCombat.restore` può sostituire gli oggetti. Scena, battaglia ed esito sono gli stessi sull'ospite senza pagina e nella sessione dell'insediamento (#339): cambia solo l'ospite.
- `campalResolve` non restituisce mai `null`, che per il motore vuol dire «rinviata». Un errore interno **lancia**: `advance` ripristina lo stato e rilancia, mentre passare in silenzio all'automatico nasconderebbe un difetto.
- **Rifiuta** (`null` da `buildScene`, `undefined` da `campalResolve`): un ingresso non valido; qualunque ingresso con la chiave `settlementId` o `fortificationPct`, anche al 100 (gli assalti di #336: sul campo aperto non ci sono mura); più di 160 reggimenti in tutto.

### Eserciti → scena

- **Ordine canonico:** eserciti per `armyId`, reggimenti per `id`, per unità di codice. Gli id delle figure sono posizionali (`W0-3`, `E1-7`): gli id di campagna non entrano mai nel motore di formazione.
- **Lati:** chi tiene la regione sta a ovest, l'attaccante a est. Su terreno neutro la parità del seme mescolato (`dice`) mette a ovest o a est la fazione con il `factionId` minore, e ogni ciclo va da ovest a est: scambiare le due etichette scambia l'esito e nient'altro.
- **Campo:** piano, aperto, di giorno. **Il terreno della campagna è ignorato.** Le due linee partono a 16 U l'una dall'altra (un tiro d'arco è 15).
- **Blocchi:** gli uomini di un lato si mettono insieme **per ruolo**, senza badare a reggimento ed esercito, e si dividono in blocchi quasi uguali di al massimo 24 uomini (12 cavalieri), su cinque file e con la geometria dello scenario DEV. Così due osti appena arruolate conservano i loro reggimenti da 20, 15 e 10. Un ruolo con **meno di 8 uomini** si unisce a quello vicino della stessa specie (fanteria con fanteria, arcieri con arcieri); se è solo, fa un blocco suo, anche di un uomo.
  - **Perché non un blocco per reggimento:** nel motore di formazione urto, morale e rotta sono del blocco, per quanto piccolo sia. Con un blocco per reggimento un esercito logorato vinceva perché era a pezzi: 60 fanti in 20 reggimenti da 3 battevano 120 fanti in 6, 12 volte su 12 (12 semi); ora 0. Tre osti ridotte a 45 uomini battevano un'oste intatta da 50, 12 su 12; ora 0.
  - Un blocco misto ferma una carica se almeno metà dei suoi uomini sono fanti (le picche), e teme i cavalli come le leve se almeno metà sono leve. Un blocco di un solo ruolo si comporta come nel gioco.
- **Schieramento:** la fanteria in righe larghe al massimo 30 U, con il primo blocco al centro; gli arcieri in righe dietro; la cavalleria sulle due ali.
- **Ruoli:** `kind` = `combatKind`, `troopRole` = `role`. Nelle regole leve, fanti e uomini d'arme hanno lo stesso profilo `infantry`, e arcieri e arcieri di leva lo stesso profilo `archer`; la qualità sta nei **valori di partenza** della figura (`roleStats`): armatura 0 alle leve, 1 ai fanti (invariata), 2 agli uomini d'arme; vita 4 agli arcieri di leva, 6 agli arcieri (invariata). Non è una modifica delle regole di combattimento, e `{}` la disattiva.
  - Uomini d'arme contro altrettante leve (40 e 60 per lato, 12 semi): con l'armatura vincono 12 volte su 12; senza, 6 su 12 su terreno neutro e 0 su 12 contro chi tiene la regione.
  - 60 arcieri contro 60 arcieri di leva (12 semi): vincono gli arcieri 12 su 12, in attacco e in difesa; senza la differenza di vita erano uguali. La vita e non l'armatura: un punto di armatura agli arcieri darebbe lo stesso risultato, ma li renderebbe ancora più forti contro i fanti.
- **Morale:** quello dell'esercito, sul blocco, con la legge dell'automatico: `(50 + morale/2) / 100`; se in un blocco ci sono uomini di due eserciti vale la media. È anche il massimo che il blocco può avere in quella battaglia. **Non** passa dal `brain` dei soldati come prevedeva il seam: dal 16/12/2026 il morale è uno per reggimento.
- **Grandezza:** una figura per uomo fino a 1000 in tutto. Sopra, un campione proporzionale: le figure di ogni lato sono i suoi uomini per lo stesso fattore, divise fra i ruoli con i resti maggiori e almeno una per ruolo. 1000 uomini contro 2000 diventano 333 figure contro 667, comunque siano divisi in reggimenti, e su 3 semi il vincitore è quello della battaglia con una figura per uomo. Non va abbassato per risparmiare tempo: rispetto a una figura per uomo, nella battaglia vera da 390 contro 390 (6 semi) il vincitore cambia 6 volte con 300 figure, 3 con 500 e 1 con 600.

### Svolgimento e fine

- Passo di 0,1 s. Una volta al secondo l'arbitro guarda il campo e gli eserciti ricevono gli ordini:
  - chi tiene la regione sta in **difesa** finché ha fanteria nei ranghi e il nemico ha ancora fanteria o cavalleria; tutti gli altri **attaccano**;
  - un esercito senza fanteria che attacca non fa aspettare la cavalleria;
  - l'obiettivo di ogni esercito è il centro dei nemici non in fuga.
- **Nei ranghi** = vivo e non in un reggimento in rotta. Un cavaliere disarcionato conta: ha lasciato il reggimento ma combatte a piedi. Un reggimento che si riprende prima della decisione torna a contare.
- **Battuto** = ha nei ranghi al massimo il **50%** degli uomini di partenza **e** una quota minore di quella del nemico. A quote uguali si continua. Senza questa regola la battaglia finiva solo con l'annientamento di un lato, e nessuno sarebbe tornato a casa (user story 16).
- **Inseguimento:** poi tutto l'esercito battuto va in rotta e per 10 s la cavalleria del vincitore insegue gli uomini in fuga (l'IA di battaglia insegue il punto dove il reggimento si è rotto, non i suoi uomini: l'ordine lo dà l'adattatore).
- **Pareggio**, `winner: null` e `retreat: null`: dopo **300 s** scende la notte, oppure nei ranghi non resta nessuno da nessuna parte. Nessuno si muove e il giorno dopo si combatte di nuovo, come ogni pareggio esterno.

### Stato finale → esito

- `winner` = il lato non battuto; `retreat` = il lato battuto, sempre. Dove si ritira, o se è distrutto, lo decide il motore.
- **Perdite: solo i morti.** Ogni figura sta per uomini precisi, in ordine di esercito e reggimento, e la sua morte pesa sul loro reggimento; con il campione una figura può valere per uomini di due reggimenti. Gli arrotondamenti si fanno sul totale progressivo: il totale del ruolo è giusto e nessun reggimento perde più uomini di quanti ne ha. Chi fugge, chi è ferito e chi ha perso il cavallo torna al suo reggimento.
- **Morale finale** di ogni esercito, fra 0 e 100, con la scala e le costanti dell'automatico: `morale − floor(floor(100 × fuori / uomini) × moralePerLossPct / 100)`, poi `+ winMoraleGain` al vincitore o `− lossMoraleBase` allo sconfitto. `fuori` = uomini morti, o in un blocco già in fuga al momento della decisione. In un pareggio resta solo la prima parte.
- Il morale e l'energia del motore di formazione **non** si esportano: in un prototipo che lo faceva quasi tutti gli sconfitti finivano a 40, qualunque fosse stata la battaglia.

### Dadi, ospite senza pagina ed equivalenza

- `dice` nasce dal `seed` dell'ingresso. Niente `Math.random`, ora di sistema o DOM: a parità di ingresso l'esito è identico, e il `Math.random` del gioco non è né usato né sostituito.
- `qa/campaign-campal-kit.cjs` carica in Node gli script di combattimento **senza modificarli**, con un `Math` privato. **Un corredo nuovo per ogni battaglia:** i moduli tengono contatori che il loro `reset()` non azzera. Usa `vm.compileFunction` e non un contesto `vm` (stesso esito, ma da due a tre volte più lento nelle misure); il corredo `vm` nominato dall'issue serve invece al confronto qui sotto.
- L'ospite senza pagina ricopia la parte di `ConquerCombat.tick` che serve ai reggimenti in campo aperto: distanziare i fanti sovrapposti, muovere i reggimenti, regole a 10 Hz. Il proprietario resta `src/settlement-combat.js`: la regressione fa girare la stessa scena nella sessione vera dell'insediamento e confronta **ogni uomo a ogni secondo simulato**. Se fallisce con «settlement-combat.js tick changed: align headlessHost», il tick è cambiato e va allineata la copia.

### Uso da #339

Li esegue `openBattle()` in `src/campaign-mode.js`, in una cornice nuova per ogni battaglia: vedi [Vista e ponte](#vista-e-ponte-p2-f-339).

1. `advance` con un hook che restituisce `null` e conserva l'ingresso; `buildScene(input)`: se è `null`, si offre solo la risoluzione automatica.
2. **Sgombrare il campo.** Nella pagina di #339 non c'è una sessione da salvare e ripristinare: la cornice è una pagina nuova e si butta alla fine. La scena sta attorno a (100, 100), sulla mappa dell'insediamento: senza questo passo si combatte fra case, pozzi e dirupi, con le ondate casuali attive. Vanno svuotati strutture (resta un pozzo lontano), ambiente, rilievo, assedio (`ConquerSiege.restore(null)`) e ondate (`wolvesSpawnedFor`, `threatState().lastDay`), con giorno e sereno, poi `invalidateNavigation()`: è quello che fanno `load()` in `qa/campaign-campal-kit.cjs` e `ConquerCampalBattle.build` in `src/dev-campal-battle.js`, che azzera anche le cache del disegno.
3. **`ConquerFormationGame.reset()`, obbligatorio prima di ogni battaglia.** I blocchi si chiamano sempre `W0`, `E0`…, e `ConquerCombat.restore` non toglie quelli di prima: la seconda battaglia nella stessa pagina lancerebbe `duplicate regiment id W0`.
4. `ConquerCombat.restore` con il **lato del giocatore in `units`** e l'altro in `enemy`, **qualunque sia `scene.west`**: la pagina seleziona e comanda solo `units`, e accetta come bersaglio solo `enemy`. Su una regione tenuta l'ovest è sempre il difensore, quindi il giocatore che attacca sta a est. L'ordine ovest-est delle due liste serve soltanto al test di equivalenza.
5. `startBattle(scene, {formations, rules, units: () => ConquerCombat.units().concat(ConquerCombat.enemy())}, {factions, player})`: `factions` dà `realm` al lato del giocatore e `dev_hostile` all'altro; `player` è il lato che **non** riceve ordini dall'adattatore.
6. `battle.step(dt)` dopo ogni `ConquerCombat.tick(dt)`, **con i secondi davvero combattuti: `Math.min(.25, dt)`**, perché il tick del gioco ne accetta al massimo 0,25 per volta. Senza quel limite, a 60 fotogrammi e 100×, l'arbitro conta circa 212 s mentre se ne combattono 32, e la notte arriva troppo presto. Alla fine `applyBattle(s, {input, outcome: battle.outcome()})`.

La regressione percorre i passi 2-6 sulla sessione vera, con il giocatore che attacca e una seconda battaglia nella stessa sessione. I blocchi in campo non sono i reggimenti della campagna: uomini di due reggimenti logorati possono stare nello stesso blocco, e la pagina deve dirlo.

`campaign-engine.js` e `campaign-campal.js` li carica la pagina della campagna, non la cornice, che riceve la scena e la funzione `start(ospite)`. La battaglia nella pagina **non** può promettere lo stesso risultato della versione senza pagina: il suo passo è variabile e i dadi sono condivisi con il resto del gioco. Una battaglia grande costa secondi di CPU: `campalResolve` non deve girare sul thread dell'interfaccia.

### Confronto con il risolutore automatico

Vittorie dell'**attaccante** su 20 semi (1…20), misurate il 23/12/2026 con `--full ratios` (e `--full sizes` per gli eserciti più grandi). OSTE = leve 20 + fanti 15 + arcieri 15.

| Scenario | CAMPAL | Automatico |
|---|---|---|
| oste contro oste, regione tenuta | 0 | 8 |
| 1,1 osti contro una, regione tenuta | 10 | 14 |
| 1,25 osti contro una, regione tenuta | 20 | 18 |
| 1,5 osti contro una, regione tenuta | 20 | 20 |
| 0,9 osti contro una, terreno neutro | 4 | 8 |
| oste contro oste, terreno neutro | 14 | 10 |
| 1,1 osti contro una, terreno neutro | 19 | 17 |
| 1,25 osti contro una, terreno neutro | 20 | 20 |
| 40 uomini d'arme contro 60 leve, pianura | 20 | 20 |
| oste a morale 10 contro oste intatta, pianura | 0 | 0 |
| 45 fanti contro 45 arcieri, colline | 0 | 0 |
| 45 fanti contro 45 arcieri, pianura, regione tenuta | **0** | 8 |
| 45 fanti contro 45 arcieri, pianura, terreno neutro | **0** | 10 |
| 60 fanti contro 40 arcieri, pianura, terreno neutro | 12 | 20 |
| 60 arcieri contro 60 arcieri di leva, terreno neutro | 20 | 20 |
| 20 cavalieri contro 80 leve, palude | **20** | **0** |
| 1 cavaliere contro 80 leve, pianura | **20** | **0** |
| 1 cavaliere contro 20 uomini d'arme, pianura | **20** | **0** |
| 1 cavaliere contro 40 uomini d'arme, pianura | 14 | 0 |
| 1 cavaliere contro 30 fanti, pianura | **18** | **0** |
| 1 cavaliere contro 60 fanti, pianura | 4 | 0 |
| 1 cavaliere contro 20 arcieri, pianura | **18** | **0** |
| 1 cavaliere contro 60 arcieri, pianura | 0 | 0 |
| 2 cavalieri contro 1, pianura | 8 | 20 |
| 3 cavalieri contro 1, pianura | 16 | 20 |
| 5 cavalieri contro 1, pianura | 20 | 20 |

Le due implementazioni sono d'accordo nei casi soverchianti della suite condivisa (`scope: 'universal'`). Con eserciti misti una superiorità netta per l'automatico **non** basta: in 90 battaglie casuali di controllo (da 1 a 3 eserciti per lato, da 1 a 6 reggimenti di qualunque ruolo, terreno e morale qualunque) il vincitore è lo stesso 74 volte, e 70 su 81 dove l'automatico dà lo stesso vincitore con tutti i 40 semi provati. Di questi 11 scarti, 9 sono fuori dalla pianura. Le cause:

- **Terreno.** In CAMPAL palude, collina e bosco non esistono. 20 cavalieri contro 80 leve in palude: l'automatico dà sempre la vittoria alle leve, CAMPAL sempre ai cavalieri.
- **Cavalleria.** Un cavaliere solo batte quasi sempre 20 uomini a piedi **di qualunque specie**, non solo le leve: 80 leve 20 volte su 20, 20 uomini d'arme 20 su 20, 20 arcieri 18 su 20, e anche 30 fanti 18 su 20. Contro le leve basta il panico davanti alla carica (`BREAK.PANIC_*`), che non guarda quanti sono i cavalieri; contro gli altri l'urto toglie al blocco colpito un morale fisso, qualunque sia il numero di chi carica. All'opposto, un gruppo di 2 o 3 cavalieri può perdere contro uno solo (12 e 4 volte su 20): il blocco va in rotta tutto insieme, e l'arbitro conta zero uomini nei ranghi anche se sono tutti vivi. Sono regole del motore di formazione, non dell'adattatore.
- **Arcieri.** 45 arcieri battono 45 fanti 20 volte su 20, anche in pianura su terreno neutro, dove per l'automatico lo scontro è alla pari. Con 60 fanti contro 40 arcieri si torna alla pari (12 su 20).
- **Chi difende.** Con un'oste per lato chi tiene la regione vince 20 volte su 20 in CAMPAL, 12 su 20 nell'automatico. Non è una regola generale: a forze pari conta anche la grandezza. L'attaccante vince 2 volte su 20 con due osti per lato, **20 con tre**, 0 con quattro, 0 con sei, 14 con otto, e 6 su 6 nella battaglia vera da 390 contro 390. L'automatico dà 8 su 20 a ogni grandezza.
- **Pochi uomini in più.** Un uomo che fa nascere un blocco in più pesa troppo: 49 fanti (3 blocchi) battono 48 fanti (2 blocchi) che tengono la regione, 20 volte su 20. Chi ha meno uomini dello stesso ruolo non ha mai più blocchi, quindi la direzione è giusta, la misura no.
- **Partite.** In due partite intere fra avversari scriptati (semi 1 e 2, 120 giorni) 2 campali su 4 hanno avuto lo stesso vincitore dell'automatico. L'avversario di #337 stima le probabilità con l'automatico, quindi in CAMPAL può sbagliarle.

Se questi scarti sono accettabili è una scelta di gioco: **APERTO** per il product owner.

### Costo

Misurato il 23/12/2026 su un portatile a 10 core (12 processori logici) con Node 26, un processo, altri programmi aperti: fino a 0,5 s per una battaglia della suite, da 0,5 a 0,7 s per 200 contro 200, da 1,0 a 1,6 s per 390 contro 390, da 1,6 a 2,4 s per 500 contro 500, da 1,3 a 2,1 s per 10000 contro 8000 (campione di 1000 figure). La battaglia più lenta delle due partite ha chiesto 3,4 s; in un giro precedente, con la macchina molto carica, 17 s di attesa: il tempo non è garantito. Il costo cresce con le figure vive e con la durata; sopra le 1000 figure non cresce più.

### Limiti di CAMPAL

- Niente mura, terreno, meteo né notte: vedi sopra. Le guarnigioni restano fuori, come nelle campali automatiche.
- Le ferite, i cavalli persi e la stanchezza non tornano sulla mappa: chi sopravvive torna intero e a cavallo.
- Il `morale` è uno per esercito: due reggimenti dello stesso esercito partono con lo stesso valore, e un blocco con uomini di due eserciti parte dalla media.
- **Su terreno neutro l'ovest è avvantaggiato:** con un'oste per lato vince 109 volte su 150 (semi 1…150). La causa non è stata isolata: scambiando l'ordine dei due lati nelle regole di combattimento le vittorie sono 96 su 150, una differenza che può essere caso. La parità del seme mette a ovest ora una fazione ora l'altra: la fazione con il `factionId` minore vince 82 volte su 150. Il vantaggio è pareggiato in media, non tolto da ogni battaglia.
- Il passo conta poco: in 28 battaglie decise il vincitore è lo stesso a 0,1 e a 1/60 di secondo. Le battaglie in equilibrio possono invece finire in modo diverso.
- L'esito è identico a ogni ripetizione sulla stessa macchina; **non è verificato** fra versioni diverse di Node o browser, perché il motore di formazione usa seni, coseni e radici in virgola mobile. Conta per un server autorevole (WORLD-08).
- Provato in Node 26 su Windows e, nella CI della PR #370, in Node 22 su Linux: passano le stesse prove. Nella pagina la battaglia si gioca da #339 (Chromium senza finestra: `qa/campaign-browser.mjs`). Mai provato in un Worker.

## Assedio di campagna (P2-c, #336)

Una macchina a stati **astratta** nello stato della campagna: nessuna geometria, nessuna porta, nessuna macchina d'assedio. L'assedio locale dell'insediamento (`src/settlement-siege.js`, ConquerSiege) resta separato e invariato; il collegamento futuro è un seam ([Seam](#seam-per-335340)). Tutte le regole e i numeri qui sotto sono **PROPOSTA TECNICA #336, da confermare** ([D-CAMPAIGN-SIEGE-261222](context/DECISIONS.md)), salvo ciò che è già **DECISO** in march.md e nel PRD #333: conquista volontaria, INVASO ≠ SOTTO ASSEDIO, un assalto vinto non cambia mai proprietario, ritirata possibile in ogni fase con effetti che restano, scelta occupa/saccheggia, soglia di resa configurabile.

### INVASO e SOTTO ASSEDIO

- **INVASO** = un esercito ostile nella regione di un insediamento il cui `siege` è `null`. È **derivato**, mai salvato; l'allarme `region-invaded` di #334 è invariato. Un'invasione non chiude il granaio e non impedisce l'arruolamento.
- **SOTTO ASSEDIO** = `settlement.siege.stage === 'blockade'`, solo dopo il comando esplicito `besiege`.
- **CADUTO** = stadio `surrendered` (resa) o `stormed` (presa d'assalto): il proprietario non cambia finché un assediante non sceglie `conquer`.

Stato: `settlement.siege = null | {factionId, startedDay, stage, hungryDays, garrisonMorale, assaultOrdered, assaultSeed}` (chiavi in quest'ordine) e, sul lato degli eserciti, il solo ordine `{type:'siege', settlementId}`. Assedia solo chi ha quell'ordine (`besiegers`): gli eserciti della stessa fazione semplicemente presenti no.

**Mappatura sulla MilitaryOperation di march.md:** `id`/`targetFiefId` → `settlementId` (un assedio per insediamento); `companyId` → gli eserciti con ordine `siege` (più assedianti per assedio); `stage` → `siege.stage`; `startedAtDay` → `startedDay`; `siegeRef` → seam futuro verso ConquerSiege. Stadi MARCH V0: `approach` = INVASO (derivato), `raiding` = rinviato, `siege` = `blockade`, `breached` = `surrendered` | `stormed`, `conquer` = `conquer` (`occupy` o `sack`), `withdraw` = `withdraw`. Il «reportAssaultVictory» di V0 diventa `battle-outcome` con `settlementId`.

### Transizioni

| Da → a | Chi | Condizioni (rifiuti in ordine) | Effetto |
|---|---|---|---|
| INVASO → `blockade` | `besiege` della fazione dell'esercito | `game-over`, `unknown-army`, `not-owner`, `no-target`, `contested`, `already-besieging` | ordine `siege`; il primo apre l'assedio (`startedDay = day`, `hungryDays: 0`, `garrisonMorale = startMorale`, `assaultOrdered: false`, `assaultSeed: null`), i successivi si uniscono a qualunque stadio; `siege-started` |
| `blockade` → assalto ordinato | `assault` di un assediante | `…`, `not-besieging`, `already-fallen`, `contested`, `siege-not-ready`, `assault-pending` | `assaultOrdered = true`, risolto il giorno dopo |
| assalto ordinato → in sospeso | fase assedi, hook che restituisce `null` | assalto ordinato, regione non contesa, nessuna resa dopo la razione | `assaultSeed = seme` di questa offerta, l'ordine resta; il giorno dopo l'assalto è riproposto con un seme nuovo che sostituisce il precedente |
| `blockade` → `surrendered` | fase assedi | guarnigione vuota all'inizio del turno dell'insediamento (`undefended`), oppure `hungryDays ≥ surrenderHungerDays` dopo la razione (`hunger`) | `settlement-surrendered`; un assalto ordinato è annullato, con l'eventuale offerta in sospeso (`assaultSeed = null`); proprietario e guarnigione invariati (disarmata finché è caduto) |
| `blockade` → `stormed` / resta `blockade` | fase assedi o `battle-outcome` | fase assedi: assalto ordinato; `battle-outcome`: assalto in sospeso, con il seme `assaultSeed`; regione non contesa | `assault-resolved` (`stormed` se vince l'attaccante, `repulsed` altrimenti); `assaultOrdered = false`, `assaultSeed = null` |
| qualunque stadio → tolto | `withdraw`, `march`, `halt` dell'ultimo assediante; soccorso; fame; assalto | nessun assediante rimasto | `operation-withdrawn` con causa `withdraw` / `relief` / `starvation` / `assault`, `siege = null`; gli effetti restano |
| caduto → annesso | `conquer` `occupy` | `…`, `not-besieging`, `invalid-mode`, `not-fallen`, `contested`, `insufficient-men` | `fief-annexed`, `settlement-transferred` (`annex`), eventualmente `campaign-ended` |
| caduto → saccheggiato | `conquer` `sack` | come sopra, senza `insufficient-men` | `raid-resolved`; proprietario e guarnigione invariati; assedio chiuso, gli stessi eserciti possono riassediare |

A partita finita gli assedi rimasti sono inerti e validi; ogni comando dà `game-over`.

### Razione, fame e resa

- **Consumo delle guarnigioni** (risposta al punto aperto di D-CAMPAIGN-261215): **solo durante il blocco**, ogni giorno processato, l'insediamento mangia dal proprio `stock.food` il fabbisogno `siegeFood = ceil((Σ uomini della guarnigione × foodPerManHundredths del ruolo + stock.population × civilFoodHundredths) / 100)`: ogni unità di popolazione è un nucleo familiare che mangia 2 viveri al giorno. Fuori dal blocco (nessun assedio, o insediamento caduto) guarnigione e popolazione **non mangiano**: le scorte restano statiche come prima di #336.
- Cibo sufficiente: `food −= fabbisogno`, `hungryDays = 0`. Insufficiente: si mangia quel che resta (`food = 0`), `hungryDays + 1`, `garrisonMorale − hungerMoraleLoss` (minimo 0). Niente logoramento della guarnigione, niente morti civili, **nessuna estrazione dall'RNG**.
- **Resa:** quando `hungryDays ≥ surrenderHungerDays` (override per partita, `1…365`, anche nel descrittore). Con le scorte del descrittore della Valle e la soglia 5:

| Insediamento | Fabbisogno al giorno | Giorni nutriti | Resa al giorno d'assedio |
|---|---|---|---|
| Roccalta / Vettalta (capitali) | 410 | 7 | 12 |
| Borgo dei Prati / Rocca Rossa | 164 | 7 | 12 |
| Castagneto | 124 | 6 | 11 |
| Torre del Guado | 124 | 5 | 10 |

  Il giorno di resa è `floor(cibo / fabbisogno) + soglia` (previsione esatta finché la guarnigione non cambia). Un giorno nutrito azzera `hungryDays` ma non restituisce il morale perso.
- **Granaio chiuso:** vedi [Vitto](#vitto-fame-e-logoramento); `recruit`, `resupply` e `transferSettlement` rispondono `besieged` a qualunque stadio.
- **Sete rinviata:** lo stato astratto non ha acqua (`STOCK_KEYS` non ha una risorsa d'acqua, non ci sono pozzi né cisterne). In ConquerSiege `thirstDays` dipende dai pozzi raggiungibili e dalla capacità delle cisterne (`settlement-siege.js`), fatti di geometria che il motore di campagna non conosce. Inventare una sete qui sarebbe disonesto: resta un seam (nessun valore inutilizzato in `CONFIG`).
- **Resa per morale rinviata** (PROPOSTA TECNICA #336, da confermare): la user story 19 del PRD #333 nomina fame, sete e morale, ma le decisioni d'implementazione del PRD legano le soglie su `starvationDays`/`thirstDays`/morale all'assedio **giocato nell'insediamento** (ConquerSiege, fuori da #336), e il criterio d'accettazione di #336 chiede la resa per fame/sete. Nello stato astratto `garrisonMorale` non ha una fonte propria: durante il blocco il granaio non si riempie mai (niente produzione, `resupply` chiuso, il bottino non va a un insediamento assediato), quindi i giorni di fame sono consecutivi e, senza assalti, il morale vale `max(0, startMorale − hungerMoraleLoss × hungryDays)`; un assalto respinto dal risolutore automatico non lo abbassa mai (il difensore vincitore guadagna almeno 3 punti, fino a 100) e uno riuscito fa cadere l'insediamento comunque. Una soglia di morale sarebbe quindi un secondo nome della soglia di fame, diversa solo per gli esiti esterni. Resta un seam: `garrisonMorale` è nello stato e pesa già nell'assalto (`assaultInput`); una soglia per partita (per esempio `surrenderMorale` in `OVERRIDE_RANGE`) andrà aggiunta con il collegamento all'assedio locale, che porterà fonti di morale indipendenti (vedi [Seam](#seam-per-335340)). **APERTO.**

### Assalto e mura

- `assaultInput(s, settlementId)` è `null` salvo: stadio `blockade`, guarnigione non vuota, almeno un assediante, regione non contesa. Altrimenti, chiavi in quest'ordine: `{regionId, terrain, settlementId, fortificationPct, attacker: {factionId: siege.factionId, armies: gli assedianti in ordine di s.armies}, defender: {factionId: proprietario, armies: [{armyId: settlementId, morale: garrisonMorale, regiments: guarnigione con combatKind}]}}`. Non c'è la chiave `neutral`: il `defenderPct` del terreno vale **sopra** le mura. `fortificationPct` = `CONFIG.siege.fortificationPct.capital` (300) per una capitale, `.town` (200) altrimenti.
- **Ordine e risoluzione:** `assault` si può ordinare da `startedDay + assaultPrepDays`; la fase assedi del giorno dopo, dopo la razione e se non c'è resa, aggiunge `seed = randomSeed(s)` (estratto **sempre**, anche se l'hook rinvia) e passa l'ingresso allo stesso hook a tre stati delle battaglie: `undefined` risolutore automatico (`source:'auto'`), `null` rinvio (l'ordine resta, `assaultSeed` registra il seme di questa offerta e si riprova il giorno dopo con un seme nuovo, che lo sostituisce), oggetto validato (`source:'hook'`; non valido = rollback dell'intero `advance`).
- **Applicazione** (`applyAssault`, unico scrittore per auto, hook ed esterno): 1) `assault-resolved` con i totali presi prima di mutare; 2) perdite e morale assoluto degli assedianti con il codice delle battaglie (un assediante senza reggimenti è distrutto, `army-destroyed` con causa `battle`); 3) perdite della guarnigione, i reggimenti a 0 spariscono; 4) `garrisonMorale = finalMorale[settlementId]`, `assaultOrdered = false`, `assaultSeed = null`; 5) **`retreat` è ignorato** (eccezione alla semantica di #335): gli assalitori tornano alle loro linee e la guarnigione resta dentro le mura; 6) vince l'attaccante → `stormed`; vince il difensore o pareggio esterno → respinto, il blocco continua (si può riordinare subito, senza nuova preparazione); 7) assedi senza assedianti tolti con causa `assault`. **Un assalto non cambia mai proprietario.**
- **Percorso esterno:** la vista rinvia l'assalto (hook `null`) e la fase assedi registra il seme di quell'offerta in `siege.assaultSeed` (l'ordine resta). La vista conserva l'ingresso, oppure lo ricostruisce anche dopo un `restore` come `{...assaultInput(s, settlementId), seed: siege.assaultSeed}`, e lo applica con `applyBattle` / `battle-outcome`; l'ingresso con `settlementId` prende il percorso dell'assalto (vedi la tabella dei comandi). Si applica **solo l'offerta in sospeso**: senza (`assaultSeed` nullo: nessun assalto ordinato, ordinato ma non ancora proposto, già applicato o annullato da una resa) la risposta è `no-battle`; un seme diverso (un'offerta più vecchia, sostituita da quella del giorno dopo, o nessun seme) dà `stale-battle`. Così anche il percorso esterno rispetta le regole di `assault`: risolto nella fase assedi di un giorno successivo all'ordine, dopo la razione di quel giorno, al massimo uno per offerta e quindi per giorno (un assalto riordinato subito dopo un respingimento esterno aspetta la fase assedi successiva). Il confronto canonico delle forze comprende mura, `settlementId` e morale della guarnigione; il seme è **verificato** (a differenza delle campali di #335) ed è quello registrato nell'evento `assault-resolved`. Applicare subito dopo il rinvio dà lo stesso stato del percorso automatico, salvo `source:'external'`.
- Esempio: contro i 20 levieri di Torre del Guado (palude, `defenderPct` 110, mura 200) l'Oste Azzurra con un cavaliere e uomini d'arme (70 uomini dopo la battaglia di Guadonero) ha un rapporto di forza prima della fortuna di circa 2,7 e prende la torre con ogni seme.

### Fase assedi

Ultima fase del giorno (vitto → movimento → battaglie → assedi). Per ogni insediamento allo stadio `blockade`, nell'ordine di `s.settlements`: se la regione è contesa (battaglia rinviata o pareggio esterno) l'assedio è **sospeso** per quel giorno (niente razione, fame, resa, assalto, seme; un assalto ordinato aspetta); guarnigione vuota → resa `undefended`; razione; soglia raggiunta → resa `hunger` (nessun seme; l'assalto ordinato e l'eventuale offerta in sospeso sono annullati); altrimenti l'eventuale assalto ordinato, che un hook può rinviare (`assaultSeed`). `advance` restituisce `invalid-outcome` (con rollback) se un hook dà un esito non valido anche per un assalto.

**Tolto:** un unico controllo, nell'ordine di `s.settlements`, toglie ogni assedio rimasto senza assedianti, con `operation-withdrawn {settlementId, regionId, factionId, ownerFactionId, stage, startedDay, cause}`: alla fine del vitto (`starvation`: assedianti morti di fame), alla fine dell'applicazione di una battaglia (`relief`), alla fine di un assalto (`assault`), dopo `withdraw`, `march` o `halt` (`withdraw`). Gli effetti restano: cibo mangiato, perdite, morale; una guarnigione caduta resta al proprietario.

### Occupa o saccheggia

- **`occupy`** (annessione): 1) esattamente `occupyGarrisonMen` (20) uomini sono staccati dall'esercito **che comanda** (l'`armyId` del comando), prendendo i reggimenti nell'ordine dell'esercito: un reggimento preso intero conserva il suo id; se un reggimento è diviso, la parte staccata riceve un id nuovo (`reg-N`) e il resto conserva l'originale; l'esercito deve avere **più** di 20 uomini (`insufficient-men`), quindi sopravvive sempre; 2) la vecchia guarnigione è sciolta (`disbandedMen`); la nuova è il distacco; 3) le scorte restano come le ha lasciate l'assedio (**scorte residue**); 4) gli ordini di tutti gli assedianti tornano `null`: restano nella regione, ora in casa (dal giorno dopo mangiano dal granaio); 5) `siege = null`; 6) `fief-annexed`; 7) `transfer(…, 'annex')`: `settlement-transferred` ed eventualmente `campaign-ended`, quindi `outcomeFor` si raggiunge giocando.
- **`sack`** (saccheggio): `bottino[k] = floor(stock[k] × sackPct / 100)` per ogni `k` di `LOOT_KEYS` (mai la popolazione), tolto dalle scorte. Il cibo del bottino va prima nelle provviste dell'esercito che comanda, fino alla capacità (`provisionsLoaded`); il resto arriva **subito** all'insediamento della fazione più vicino **non assediato** (costo minimo di `pathfind` dalla regione saccheggiata, a parità l'indice minore in `s.regions` della regione candidata), ogni chiave limitata a `MAX_STOCK` (l'eccesso si perde); senza candidati tutto il resto si perde (`toSettlementId: null`). Il convoglio non è simulato (semplificazione). Proprietario e guarnigione invariati, ordini degli assedianti `null`, `siege = null`: lo stesso esercito può riassediare, e con il granaio vuoto la città ha fame dal primo giorno.

### Esempio: la partita completa della regressione end-to-end

`qa/campaign-e2e-regression.cjs` gioca la Valle con ordini scriptati per le due fazioni (sempre con `factionId`) e la conclude con ogni seme della suite e con 42; i giorni sono fissati nel test:

1. giorno 1: Roccalta arruola un cavaliere e uomini d'arme nell'Oste Azzurra, che si rifornisce e marcia su Guadonero; l'Oste Vermiglia la aspetta al guado;
2. giorno 7: battaglia di Guadonero vinta dall'Azzurra (rapporto 1,81), la Vermiglia ripiega a Colle Rosso; `region-invaded` con `torreguado.siege` ancora `null` (INVASO); poi `besiege`: arruolare a Torre dà `besieged`, l'assalto subito dà `siege-not-ready`;
3. giorno 9: assalto (un secondo ordine dà `assault-pending`); giorno 10: `assault-resolved` `stormed`; `conquer` `occupy`: Torre del Guado passa all'Azzurra con 20 uomini di guarnigione;
4. giorno 11: la Vermiglia assedia Castagneto (arruolare lì dà `besieged`) e arruola un secondo esercito a Vettalta; giorno 16: l'Oste Azzurra arriva in soccorso e vince da difensore, `operation-withdrawn` con causa `relief`; i 4 giorni mangiati (496 viveri) non tornano;
5. giorno 21: battaglia di Colle Rosso, la Vermiglia ripiega a Montevetta; assedio di Rocca Rossa, resa per fame al giorno 33; saccheggio (`raid-resolved`, il bottino va a Torre del Guado, Rocca Rossa resta Vermiglia); nuovo assedio sul granaio vuoto, resa al giorno 38; occupazione;
6. un secondo esercito azzurro (uomini d'arme e leve) nasce a Roccalta e raggiunge l'oste a Guadonero; giorno 48: battaglia di Montevetta, entrambi gli eserciti vermigli distrutti senza ritirata; i due eserciti assediano Vettalta (`joined: true`); uno si ritira a rifornirsi a Torre (giorno 50) e torna (giorno 58) mentre l'assedio tiene;
7. giorno 60: Vettalta si arrende per fame; `occupy`: `fief-annexed`, `settlement-transferred`, `campaign-ended`; `outcomeFor` dà `victory` all'Azzurra e `defeat` alla Vermiglia.

## Avversario scriptato (P2-d, #337)

`march/campaign-opponent.js`: la risposta minima a «l'avversario recluta, muove, assedia e difende» (user story 32 e 33 del PRD #333). È **una sola funzione pura**, senza personalità, livelli di difficoltà o memoria: WORLD-07 (IA dei signori) sostituirà il file dietro la stessa funzione. Già nel PRD #333: funzione pura `turnoAvversario(stato) → ordini`; recluta se può, difende insediamenti minacciati, «attacca la regione nemica adiacente più debole»; l'issue #337 aggiunge «assedia». Nome, regole e numeri qui sotto sono **PROPOSTA TECNICA #337, da confermare** ([D-CAMPAIGN-OPPONENT-261223](context/DECISIONS.md)).

**Deviazione dal testo (PROPOSTA TECNICA #337):** il bersaglio è l'insediamento più debole **raggiungibile**, non solo quello adiacente, e prima di tutto una capitale che può prendere d'assalto (vedi D-CAMPAIGN-OPPONENT-261223).

### Contratto

- `ConquerCampaignOpponent.opponentTurn(s, factionId)` → `[{type, …, factionId}]`: gli ordini di **un giorno**, da dare a `ConquerCampaign.command(s, ordine)` in quest'ordine. Vale per qualunque fazione, quindi anche per entrambe. `TUNING` è l'altra (e ultima) chiave esportata, congelata.
- Restituisce `[]` per uno stato nullo, una fazione sconosciuta o una partita finita. Se una sua conquista chiude la partita, l'elenco finisce lì.
- **Pura:** pianifica su una copia JSON dello stato, vi esegue i propri ordini con `command` e restituisce solo quelli accettati; applicati subito allo stato vero danno lo stesso risultato, quindi **nessun ordine è rifiutato**. Uno stato congelato in profondità va bene. Niente `Math.random`, ora di sistema o stato di modulo; non legge né estrae `s.rng`, non legge `s.events`, e il piano non dipende dall'ordine di `s.armies`.
- **Nessuna memoria:** bastano gli ordini di marcia e d'assedio già nello stato, e le partite finiscono (vedi sotto). `VERSION` resta 2.
- Non detta mai l'esito di una battaglia: `battle-outcome` con `factionId` è rifiutato dal motore.

### Regole, in ordine

Parole usate sotto:

- **colonna:** gli eserciti propri fermi nella stessa regione, o in marcia insieme (stesso tratto, stesso progresso, stessa destinazione). Gli eserciti **esausti** (morale sotto `minMoraleToMarch`, non possono marciare) fanno colonna a parte: riposano e non trattengono gli altri;
- **minaccia** a un insediamento: un esercito ostile nella sua regione, oppure già in cammino sull'ultimo tratto verso di essa (progresso > 0). Una marcia ordinata oggi non è ancora nota;
- **probabilità:** percentuale di vittorie di `resolveBattle` su 32 semi locali costanti (ci si ferma a 8 se il risultato è unanime);
- **giorni alla resa:** `floor(cibo / siegeFood) + surrenderHungerDays − hungryDays`.

1. **Conquista** ogni insediamento caduto che assedia, se la regione non è contesa. Occupa con l'esercito i cui primi 20 uomini valgono meno; saccheggia solo se nessun esercito proprio ha più di 20 uomini.
2. **Recluta** negli insediamenti non assediati il primo ruolo dell'elenco `roles` che può pagare, che il granaio può rifornire per intero e che, se non è una leva, lascia l'oro per armare come leve il resto della popolazione.
   - In pace un reggimento al giorno per insediamento; senza limite se un insediamento proprio è minacciato.
   - Con il nemico già nella regione, solo se tutti insieme vincono almeno 60 volte su 100.
   - Se lì ci sono due o più eserciti fermi, prima li rifornisce tutti: il motore dà le reclute al primo dell'array, e così il piano non dipende da quale sia.
3. **Umore.** *Disperato*: cibo dei granai aperti più provviste per meno di 25 giorni. *Nemico inerme*: nessun esercito nemico e nessuno che il nemico possa armare.
   - Soglia per attaccare: 70; 15 se disperato o contro un nemico inerme.
   - Soglia per l'assalto: 70; 50 se disperato; 15 contro un nemico inerme.
4. **Difende**, in ordine: insediamenti assediati, poi invasi, poi la capitale, poi l'indice di regione. Va la colonna più vicina che vince almeno 60 volte su 100 e arriva prima della caduta.
   - Gli eserciti fermi nell'insediamento contano con il soccorso **solo se questo arriva prima che si combatta**; se arriva un giorno dopo deve vincere da solo.
   - Un soccorso già in marcia è rivalutato ogni giorno contro i soli nemici che troverà all'arrivo: continua da 50 su 100, altrimenti si ferma o cambia meta.
   - Chi è richiamato: gli eserciti fermi in terra propria per ogni minaccia; chi marcia fra due insediamenti propri solo per uno assediato o già invaso; chi marcia contro il nemico, o assedia, **solo per uno assediato**, mai per una semplice incursione.
   - Chi sta per concludere un assedio non torna: insediamento già caduto, assalto da almeno 70 su 100, oppure granaio nemico vuoto, se la resa arriva prima che finiscano le provviste e se dopo fa ancora in tempo a soccorrere.
   - Un esercito locale senza un soccorso che combatta al suo fianco, con meno di 35 probabilità su 100, si ritira nell'insediamento proprio sicuro più vicino; altrimenti resta.
5. **Le altre colonne**, dalla più forte:
   - continua una marcia che ha ancora senso (almeno 50 su 100; 15 se disperato o contro un nemico inerme);
   - in terra nemica, con un esercito nemico davanti, resta e combatte se vince almeno 50 volte su 100, altrimenti se ne va. Poche reclute davanti alla città non bastano quindi a farlo scappare;
   - assedia dove si trova; ordina l'assalto alla soglia; se ne va se né le mura né la fame cedono in tempo (con gli eserciti nemici al 20% dei propri o meno, l'assedio può durare 40 giorni oltre le provviste);
   - aspetta dove si possono ancora armare uomini, finché ha meno di 20 reggimenti;
   - **solo la colonna principale attacca:** prima una capitale che può prendere d'assalto, poi l'insediamento nemico raggiungibile **più debole** (forza degli eserciti + guarnigione × mura), poi il più vicino, poi l'indice di regione. Raggiungibile = nessun altro insediamento o esercito nemico sul percorso. Nel conto entrano anche le colonne nemiche che possono arrivare entro 3 giorni;
   - le altre si uniscono alla colonna principale;
   - altrimenti torna a casa, o passa a un granaio più pieno.

### TUNING

Numeri del comportamento di questo avversario, congelati in testa al suo file e **non** in `CONFIG`: non sono regole del gioco e spariranno con il file. Ogni numero di gioco (mura, 20 uomini di guarnigione, 2 giorni di preparazione, costi, razioni, forza) è letto da `CONFIG` ed `effectiveConfig(s)`.

| Chiave | Valore | Significato |
|---|---|---|
| `roles` | uomo d'arme, cavaliere, fante, arciere, leva, leva arciera | preferenza d'arruolamento |
| `calmRecruits` | 1 | reggimenti al giorno per insediamento in pace |
| `musterRegiments` | 20 | una colonna con almeno tanti reggimenti non aspetta più reclute (la prima mobilitazione nella Valle arriva a 19) |
| `attackOdds` | 70 | % per iniziare un attacco o un assalto |
| `keepOdds` | 50 | % per continuare una marcia, e per un assalto che non può aspettare |
| `defendOdds` | 60 | % per un soccorso, o per reclutare davanti al nemico |
| `standOdds` | 35 | sotto questa % si lascia l'insediamento che non si può tenere |
| `desperateOdds` | 15 | % accettata quando il cibo sta per finire o il nemico è inerme |
| `larderDays` | 25 | giorni di cibo sotto i quali è disperato |
| `cowedPct`, `cowedDays` | 20, 40 | con gli eserciti nemici al 20% dei propri o meno, l'assedio può superare le provviste di 40 giorni |
| `moveGranaryDays`, `newGranaryDays` | 3, 10 | lascia un granaio con meno di 3 giorni per uno con almeno 10 |
| `fights`, `sureFights`, `seedStep` | 32, 8, 1000003 | stima delle probabilità: semi `seedStep × 1…32`, stop a 8 se unanime |

### Protocollo giornaliero per l'ospite

```js
// una volta al giorno, in un solo passo, quando il giocatore chiude la giornata
for (const o of ConquerCampaignOpponent.opponentTurn(s, foe)) ConquerCampaign.command(s, o);
ConquerCampaign.advance(s, 1, hooks);
```

- Gli ordini del giocatore si applicano quando li dà. L'avversario pianifica **una volta al giorno, dopo di lui**, e i suoi ordini si applicano **subito**, appena prima di `advance`. Chiamarlo due volte nello stesso giorno recluterebbe due volte.
- Mai pianificare le due parti dallo stesso stato per applicare dopo: gli id dei nuovi eserciti vengono da `s.nextId` e slittano se l'altra parte recluta prima (ordini rifiutati, misurato). Con due avversari: pianifica e applica uno, poi l'altro.
- Non conosce le marce ordinate oggi dal giocatore (progresso 0); vede invece gli assedi e gli arruolamenti del giorno.
- Una battaglia rinviata da un hook va risolta prima di pianificare il giorno dopo.
- A partita finita `opponentTurn` dà `[]`; `command` e `advance` danno `game-over`.

### Risultati misurati

Valle del Guado, 23/12/2026, entrambi i lati ed entrambi gli ordini di turno per ogni seme, limite 200 giorni. «Senza vincitore» = nessuna vittoria entro il limite.

| Giocatore scriptato (semi 1–300) | Partite | Vinte dall'avversario | Giorno di fine |
|---|---|---|---|
| passivo | 1200 | 1200 | 32 |
| sulla porta (arma una leva al giorno quando il nemico è davanti alla città) | 1200 | 1200 | 32–49 |
| chiuso dietro le mura | 1200 | 1200 | 32–56 |
| razziatore | 1200 | 1199, 1 senza vincitore | 27–66 |
| maresciallo | 1200 | 1200 | 79–89 |

- **Limite della regressione: 120 giorni.** Sui 6 semi della suite le 120 partite finiscono tutte, la più lunga al giorno 88. Le partite sono deterministiche, quindi il test non può essere instabile; 120 non è una promessa per ogni seme e ogni giocatore.
- Contro 26 giocatori scriptati (semi 701–742, 4.368 partite): 4.250 vinte, 0 perse, 118 senza vincitore (2,7%), fine più tarda al giorno 131, 0 ordini rifiutati su 263.263. Contro 6 che lo disturbano (reclute davanti alle città, diversioni con piccoli eserciti; 1.008 partite): 1.002 vinte, 6 senza vincitore.
- Avversario contro avversario (semi 1–100, 200 partite distinte): **115 senza vincitore**, più della metà.
- **Partenze alterate** (ogni scorta moltiplicata a caso fra 0 e 2, fino a 2 eserciti in più da 5–44 uomini con morale a caso; 8 giocatori scriptati, 960 partite): 588 vinte, **45 perse**, 327 senza vincitore. Fuori dalla partenza della Valle l'avversario può perdere.
- Scorte moltiplicate contro il passivo: primo attacco al giorno 10 (×1), 12–13 (×3), 17 (×5, ×10 e ×50); fine fra il giorno 32 e il 39.
- Ripensamenti: un esercito torna sui suoi passi entro 6 giorni in media da 0 a 9 volte a partita secondo il giocatore.
- Circa 1,5 ms a turno in media.

### Limiti dell'avversario

- **Partite esaurite.** Nelle 118 partite senza vincitore contro i 26 giocatori, e nelle 115 fra due avversari, al giorno 200 all'avversario non resta un attacco possibile secondo le sue soglie e le sue stime: o nessun suo esercito ha più di 20 uomini, e non può lasciare una guarnigione (34 delle 118, tutte le 115), o gli eserciti sono esausti, o le mura reggono e i viveri nemici durano più dell'assedio. Un avversario che gioca meglio **prima** di arrivarci potrebbe vincerne qualcuna; per chiuderle tutte serve una regola del gioco (produzione, pareggio o resa di una fazione): **APERTO**.
- **Mai provato contro una persona.** Dalla partenza della Valle non ha mai perso contro un giocatore scriptato, ma questo non dice nulla sulla difficoltà reale (#339).
- Informazione completa, senza nebbia di guerra; reagisce agli assedi e agli arruolamenti dello stesso giorno.
- Tarato su una sola mappa. Una sola colonna principale: niente attacchi concentrici né turni d'assedio.
- Le probabilità usano il risolutore automatico: per le battaglie combattute in CAMPAL possono essere molto sbagliate (#338: in due partite intere, 2 campali su 4 con lo stesso vincitore). Vedi il [confronto](#confronto-con-il-risolutore-automatico).

## Vista e ponte (P2-f, #339)

Pagina `march/campaign.html`, aperta dal link «Campagna» nell'intestazione del gioco. Le scelte di questa sezione sono **PROPOSTA TECNICA #339, da confermare** ([D-CAMPAIGN-VIEW-261224](context/DECISIONS.md)); le domande per il product owner sono in CAMPAIGN-06 di [BACKLOG](context/BACKLOG.md).

### Come è fatta

```
march/campaign.html ── campaign-ui.js (DOM) ── campaign-view.js (puro) ── motore, avversario, adattatore CAMPAL
        │  window.ConquerCampaignPage = {visit, battle, ready, leaveSettlement, battleOver}
        └─ cornice index.html?campaign=settlement|battle ── src/campaign-mode.js ── gioco invariato
```

La pagina resta aperta e possiede la partita. L'insediamento e la battaglia CAMPAL sono **il gioco vero in una cornice** (iframe della stessa origine, a tutto schermo), creata quando serve e tolta all'uscita. Ogni ingresso è una pagina nuova: non c'è una sessione da salvare e ripristinare, e una sola difesa copre tutti i punti in cui il gioco scrive.

### La regola che protegge i salvataggi

> **La campagna non scrive mai nello storage persistente del browser né nel cloud.** Legge il salvataggio del giocatore; tutto ciò che scriverebbe finisce in un oggetto della partita.

`index.html` carica `src/campaign-mode.js` prima di ogni script che usa `localStorage`. Con il parametro `campaign` sostituisce `window.localStorage` con una **vista che copia alla scrittura**: le letture passano a quello vero, ogni scrittura (autosalvataggio, mappa nuova, seme, diario, copie di riserva, impostazioni) resta in un oggetto semplice `{chiave: stringa | null}`, dove `null` vuol dire tolta. Se il browser non permette la sostituzione, o se `campaign-mode.js` non è arrivato, la pagina si ferma prima di caricare altri script. Il client del cloud non si carica.

- **Una visita è una transazione.** Lavora su una copia delle scritture della visita prima e la partita la adotta solo se la visita si chiude bene. Un errore, «Torna alla mappa» o F5 lasciano partita e insediamento come prima.
- **Un salvataggio che il gioco non sa leggere** chiude subito la visita, con lo stesso messaggio di una visita annullata: il gioco non salverebbe nulla di ciò che vi si fa.
- **Nella cornice l'interfaccia è quella classica e gli strumenti DEV sono spenti** (chiavi `conquer.ui.v2` e `conquer.dev` lette come assenti): la nuova interfaccia nasconde l'intestazione, e con lei la barra della campagna; il DEV metterebbe 10.000 di ogni merce nel castello.
- L'unica scrittura della campagna è `sessionStorage['conquer.campaign.v1']`. La vista copre `localStorage`, non IndexedDB: lì il gioco scrive solo i replay registrati a mano dal pannello DEV, che nella cornice è nascosto. Una scrittura automatica in IndexedDB avrebbe bisogno di una difesa sua.
- **Per chi scrive un test:** nella cornice `localStorage` è la vista. I salvataggi si confrontano **dalla pagina della campagna**; dentro il gioco si ottiene un falso allarme.

### Partita e vita dei dati

La partita `g` è JSON puro: `{s, foe, pending, diary, names, seq, stats, left?, home: {id, days, save}}`. `s` è lo stato del motore; `pending` gli ingressi delle battaglie da decidere; `home.id` la capitale iniziale del giocatore, `home.days` i giorni che l'insediamento può ancora vivere, `home.save` le sue scritture. `restore(testo)` controlla `s` con il `restore` del motore e la forma degli altri campi (battaglie, diario, nomi, conti, capitale, giorni, scritture); se qualcosa non torna dà `null` e la pagina comincia una partita nuova.

| Che cosa succede | Che cosa si perde |
|---|---|
| F5 sulla mappa, «Lascia la campagna» e ritorno nella stessa scheda | nulla |
| F5 durante una visita | la visita intera |
| F5 durante una battaglia | la battaglia, che torna «da decidere» |
| Si chiude la scheda o il browser | **tutta la campagna**, compreso il suo insediamento |
| In ogni caso | il salvataggio abituale del giocatore non cambia |

La pagina lo dice sempre in alto; se `sessionStorage` è pieno avvisa che la partita non sopravvive a un ricaricamento. Due schede sono due partite. `?seed=N` sceglie il seme, `?new` comincia una partita nuova.

### Il giorno e le battaglie

- «Fine giornata» segue il [protocollo giornaliero](#protocollo-giornaliero-per-lospite) con il [percorso esterno](#hook-e-percorso-esterno): ordini dell'avversario, poi `advance(s, 1, hooks)`. Gli assalti li decide l'automatico; ogni campale va in `pending` e la pagina chiede al giocatore. Finché una battaglia è da decidere, ordini e giorni sono rifiutati (`pending`).
- «Avanza fino al prossimo evento» ripete per 10 giorni al massimo e si ferma a ogni novità.
- Un comando è acceso **se e solo se il motore lo accetta su una copia** (`refusal`); altrimenti accanto c'è il motivo in italiano. Le stime usano 200 semi propri, mai quello della battaglia vera.
- Di una marcia nemica si vede la prossima regione, non la meta. Nessun'altra nebbia di guerra.
- **«Combatti sul campo (CAMPAL)»** apre la battaglia con i passi di [Uso da #339](#uso-da-339). È cominciata al primo istante di tempo, da qualunque pulsante sia partito. Prima di allora «Torna alla mappa» non lascia tracce; dopo, «Ritirata» manda in rotta i reggimenti del giocatore e l'arbitro chiude come una sconfitta, con le perdite vere: prima del contatto non muore nessuno, ma chi lascia i ranghi pesa sul morale, che scende di 65 punti. Il pozzo che il campo richiede non si può togliere: con lui sparirebbero i due eserciti. Un errore riporta la battaglia fra quelle da decidere: **mai una risoluzione automatica nascosta**.
- **Meteo sempre neutro** in battaglia (sereno, estate, giorno), come nella versione senza pagina: il motore di campagna non ha un meteo, e quello dell'insediamento non deve entrarci.
- «Abbandona la campagna» chiude la partita senza vincitore: è l'unica uscita da quelle che non finiscono. Una partita abbandonata non offre più la sua battaglia in sospeso, nemmeno dopo un ricaricamento.

### Contratto del ponte

Due borse separate: il castello dell'insediamento e le scorte della capitale (`settlement.stock` di `home.id`). **Nulla passa da solo: decide il giocatore quando esce dalla visita.** Scala 1:1.

| Bene | Insediamento | Campagna | Verso |
|---|---|---|---|
| `food` | `ConquerEconomy.state().castle.food` | `food` | entrambi |
| `wood` | `ConquerEconomy.state().castle.wood` | `wood` | entrambi |
| `gold` | `ConquerEconomy.state().castleGold` | `gold` | entrambi |
| `men` | soldati liberi della Caserma: `ConquerSoldiers.free()`, `reserveExpedition(n)` | `population` | solo verso la campagna |

Il segno `+` va dall'insediamento alla capitale. Si passano solo unità intere: i decimali restano a casa. Equipaggiamento, cavalli, pietra e metallo restano fuori.

- **Nel gioco**, `ConquerCampaignMode.stores.read()` e `take(goods)`: se i soldati non bastano, `take` rifiuta e non tocca nulla. Non passa da `spendBuild`, che entrerebbe nella domanda della settimana e alzerebbe i prezzi.
- **Nella vista**, due funzioni pure. `closed(g)` dice se le porte sono chiuse, in quest'ordine: `game-over`, `pending`, `lost` (la capitale non è più sua), `besieged`. `leave(g, goods, {save, lived})` applica lo scambio **tutto o niente**:

| Ingresso di `leave` | Esito |
|---|---|
| `closed(g)` non nullo | quel motivo |
| chiave mancante o in più, numero non intero o oltre `MAX_STOCK`, `men` negativo, `save` mancante, `lived` non numerico, non finito o negativo | `invalid-goods` |
| scorta della capitale sotto zero | `insufficient-food`, `insufficient-wood`, `insufficient-gold` |
| scorta della capitale oltre `MAX_STOCK` | `stock-full` |
| tutto a zero | accettato, nessuna riga di diario |

- **Uomini.** I soldati mandati restano residenti e a paga, impegnati come una spedizione (D-MIL-RES-261109: la Caserma è l'unica riserva). In questa versione non tornano.
- **Scorte di fondazione.** Un villaggio fondato durante la campagna nasce con cibo, legno e oro: quella quantità, letta al momento della fondazione, non può mai uscire. Altrimenti svuotare la terra e fondare di nuovo darebbe 700 oro ogni volta. L'insediamento che il giocatore aveva già non ha questo limite.
- **Tempo.** Ogni giorno di campagna chiuso con la capitale del giocatore e non assediata dà un giorno all'insediamento; i giorni non vissuti restano. Al limite il tempo si ferma, a qualunque velocità.
- Il motore non legge mai lo stato del gioco. **Per #340:** gli scambi non sono comandi, quindi stato iniziale e comandi non bastano a rigiocare una partita.

### Limiti della vista

- La partita vive nella scheda: nessun salvataggio fino a #340.
- L'insediamento della campagna è una **copia** di quello del giocatore e fa da capitale (Roccalta): un assedio o la perdita di Roccalta chiudono la porta, ma dentro non si vedono.
- Terreno e meteo non contano in CAMPAL; F5 permette di rifare una battaglia.
- Il link «Campagna» sta nell'intestazione, che la nuova interfaccia (`?ui=2`) nasconde: da lì si apre `march/campaign.html` a mano.
- Occupa solo un esercito con più di 20 uomini e gli eserciti non si fondono: tanti eserciti piccoli possono non riuscire a chiudere una partita vinta.
- Provata solo in Chromium senza finestra. Firefox e Safari non sono stati provati.

## Vittoria e sconfitta

La vittoria si controlla a ogni cambio di proprietario: se una sola fazione possiede insediamenti, `outcome = {winnerFactionId, day}` ed evento `campaign-ended`. Il proprietario cambia **solo** con `transfer`, che in partita chiama soltanto `conquer` `occupy` (#336; `transferSettlement` è il seam dei test): conquista volontaria, né una battaglia vinta né un assalto vinto cambiano proprietario da soli. Gli eserciti dello sconfitto e gli assedi rimasti restano nello stato, inerti. `outcomeFor(s, factionId)` dà `'victory'` o `'defeat'` alla schermata finale di #339; la regressione end-to-end lo raggiunge giocando.

## CONFIG — un unico oggetto di bilanciamento (valori **provvisori**)

| Chiave | Valore | Significato | Per partita (intervallo) |
|---|---|---|---|
| `roles` | 6 ruoli | `combatKind`, uomini per reggimento (blocco CAMPAL), classe di velocità, cibo per uomo, costo | no |
| `speedPoints` | fanteria 40, carri 60, cavalleria 80 | punti di movimento al giorno (rapporti D-WORLD-SPEED vincolanti, scala APERTA; carri definiti ma non usati da nessun ruolo) | no |
| `terrain` | pianura 10, bosco 15, colline 15, palude 20, montagne 25 | costo per lega | no |
| `battle` | tabella | risolutore automatico delle battaglie (#335): vedi [Risolutore automatico](#risolutore-automatico-e-configbattle) | no |
| `siege` | tabella | assedio di campagna (#336): `civilFoodHundredths` 200 (viveri al giorno ×100 per unità di popolazione sotto blocco), `assaultPrepDays` 2 (giorni prima di poter ordinare un assalto), `fortificationPct` città 200 / capitale 300 (mura dell'assalto), `occupyGarrisonMen` 20 (guarnigione staccata da un'occupazione), `sackPct` 50 (quota saccheggiata di `LOOT_KEYS`). Usa anche `startMorale` (morale iniziale della guarnigione), `hungerMoraleLoss` (per giorno di fame), `roles[].foodPerManHundredths` e `battle`. PROPOSTA TECNICA #336, da confermare | no |
| `startMorale` | 100 | morale dei nuovi eserciti | sì (0…100) |
| `minMoraleToMarch` | 1 | morale minimo per marciare | sì (0…100) |
| `provisionDays` | 12 | giorni di provviste trasportabili | sì (1…365) |
| `hungerMoraleLoss` | 10 | morale perso per giorno di fame | sì (0…100) |
| `hungerLossPerMille` | 30 | uomini persi per mille, per reggimento e giorno di fame | sì (0…1000) |
| `fedMoraleGain` | 1 | morale recuperato in un giorno nutrito fuori casa | sì (0…100) |
| `restMoraleGain` | 5 | morale recuperato in un giorno nutrito in terra propria | sì (0…100) |
| `maxAdvanceDays` | 100 | giorni massimi per chiamata di `advance` | sì (1…1000) |
| `eventLimit` | 200 | eventi conservati nello stato | sì (1…10000) |
| `surrenderHungerDays` | 5 | giorni di fame sotto blocco che fanno arrendere un insediamento (#336, PROPOSTA TECNICA da confermare) | sì (1…365) |

Ruoli (id = `troopRole` del combattimento, `combatKind` = profilo di `settlement-combat-rules.js`, uomini = blocco di `dev-campal-battle.js`):

| Ruolo | Tipo | Uomini | Velocità | Costo |
|---|---|---|---|---|
| `levySpear` | infantry | 20 | fanteria | 20 pop., 40 oro (2 per uomo) |
| `levyArcher` | archer | 20 | fanteria | 20 pop., 40 oro, 20 legno |
| `infantry` | infantry | 15 | fanteria | 15 pop., 225 oro (15 per uomo, ingaggio Caserma D-MIL-RES), 15 equip. |
| `archer` | archer | 15 | fanteria | 15 pop., 225 oro, 15 equip., 15 legno |
| `manAtArms` | infantry | 20 | fanteria | 20 pop., 500 oro (25 per uomo), 40 equip. |
| `knight` | knight | 10 | cavalleria | 10 pop., 400 oro (40 per uomo), 20 equip., 10 cavalli |

**Compromesso:** lo stato conserva solo gli override scalari (`s.config`); la configurazione effettiva è `{...CONFIG, ...s.config}`. Un ritocco a `CONFIG` vale quindi anche per le partite già iniziate: voluto in sviluppo per ritarare senza migrazioni, da rivedere per il server autorevole (WORLD-08).

## Eventi di dominio

Ogni evento è `{seq, day, type, ...dati}`; `seq` cresce sempre. Il motore non contiene testi per il giocatore.

| Evento | Dati |
|---|---|
| `campaign-started` | `scenarioId`, `playerFactionId` |
| `regiment-recruited` | `settlementId`, `armyId`, `regimentId`, `role`, `men`, `factionId`, `newArmy` |
| `march-ordered` | `armyId`, `path`, `eta` |
| `army-halted` | `armyId`, `factionId`, `regionId` |
| `army-resupplied` | `armyId`, `settlementId`, `loaded` |
| `movement-arrived` | `armyId`, `factionId`, `regionId` |
| `region-invaded` | `regionId`, `settlementId`, `ownerFactionId`, `invaderFactionId`, `armyId` |
| `encounter` | `regionId`, `armyIds` |
| `army-starving` | `armyId`, `factionId`, `regionId` |
| `army-exhausted` | `armyId` |
| `army-destroyed` | `armyId`, `factionId`, `regionId`, `cause` ∈ `'hunger'` \| `'battle'` \| `'no-retreat'` |
| `settlement-transferred` | `settlementId`, `regionId`, `from`, `to`, `cause` |
| `campaign-ended` | `winnerFactionId`, `loserFactionIds` |
| `battle-resolved` | `regionId`, `terrain`, `seed`, `source` (`'auto'` \| `'hook'` \| `'external'`), `winner`, `retreat`, `retreatTo`, `attackerFactionId`, `defenderFactionId`, `armyIds`, `attackerMen`, `defenderMen`, `attackerLosses`, `defenderLosses` |
| `army-retreated` | `armyId`, `factionId`, `from`, `to` |
| `siege-started` | `settlementId`, `regionId`, `factionId` (assediante), `ownerFactionId`, `armyId`, `joined` (#336) |
| `settlement-surrendered` | `settlementId`, `regionId`, `factionId`, `ownerFactionId`, `cause` ∈ `'hunger'` \| `'undefended'`, `hungryDays` (#336; l'unico nome che non viene da march.md) |
| `assault-resolved` | `settlementId`, `regionId`, `terrain`, `seed`, `source`, `result` ∈ `'stormed'` \| `'repulsed'`, `winner`, `fortificationPct`, `factionId`, `ownerFactionId`, `armyIds` (assedianti), `attackerMen`, `garrisonMen`, `attackerLosses`, `garrisonLosses` (#336) |
| `operation-withdrawn` | `settlementId`, `regionId`, `factionId`, `ownerFactionId`, `stage`, `startedDay`, `cause` ∈ `'withdraw'` \| `'relief'` \| `'starvation'` \| `'assault'` (#336) |
| `fief-annexed` | `settlementId`, `regionId`, `armyId`, `from`, `to`, `garrisonMen`, `disbandedMen` (#336) |
| `raid-resolved` | `settlementId`, `regionId`, `armyId`, `factionId`, `ownerFactionId`, `loot` `{food, wood, gold, equipment, horses}`, `provisionsLoaded`, `toSettlementId` (#336) |

`battle-resolved`: `armyIds` elenca prima gli eserciti attaccanti, poi i difensori, ciascun lato in ordine di `s.armies` (una sola chiave `armyIds` per evento); `attackerMen` e `defenderMen` sono gli uomini prima della battaglia, le perdite sono totali in uomini; `retreatTo` è `null` se nessuno si ritira o se lo sconfitto è distrutto per mancanza di ritirata; `seed` è quello estratto dal motore per `source` `'auto'` e `'hook'`, quello dichiarato dal chiamante (non verificato) per `'external'`. Ordine per battaglia: `battle-resolved`, poi `army-destroyed` (`'battle'`), poi `army-retreated` o `army-destroyed` (`'no-retreat'`); l'`encounter` dello stesso giorno viene prima, dalla fase di movimento.

Da #336 non restano nomi riservati (`RESERVED_EVENT_TYPES` vuoto): i cinque nomi di march.md sono emessi. Nessun evento giornaliero dell'assedio (la razione e la fame non emettono nulla). Ordine per #336: assalto `assault-resolved` → `army-destroyed` (`'battle'`)* → `operation-withdrawn` (`'assault'`); soccorso `battle-resolved` → `army-destroyed` / `army-retreated` → `operation-withdrawn` (`'relief'`); fame degli assedianti `army-starving` → `army-destroyed` (`'hunger'`) → `operation-withdrawn` (`'starvation'`); occupazione `fief-annexed` → `settlement-transferred` (`'annex'`) → [`campaign-ended`]; `march` / `halt` dell'ultimo assediante `march-ordered` / `army-halted` → `operation-withdrawn` (`'withdraw'`). `assault-resolved.armyIds` è nell'ordine di `s.armies`; il suo `seed` è sempre un seme estratto dal motore, anche per `source:'external'` (quello dell'offerta in sospeso, verificato contro `siege.assaultSeed`).

## Determinismo

- Nessuna fonte esterna nel motore (ora di sistema, casualità globale, DOM, storage, timer): un test lo verifica sul sorgente e, durante 40 giorni simulati, sostituisce le funzioni globali di tempo e casualità con versioni che lanciano un errore.
- Unico RNG: `s.rng.state`. Si estrae **solo** per la frazione del logoramento da fame (eserciti in ordine di id) per il seme delle battaglie: **un `randomSeed(s)` per regione contesa al giorno**, nell'ordine di `s.regions`, dopo le estrazioni della fame, anche se la battaglia è rinviata o risolta da un hook; e (#336) per il seme degli **assalti**: un `randomSeed(s)` per assalto ordinato che si combatte, nella fase assedi (dopo i semi delle battaglie, nell'ordine di `s.settlements`), estratto anche se l'hook lo rinvia, mai per un assedio sospeso o per una resa. La razione e la fame della guarnigione non estraggono nulla. Il risolutore usa solo `input.seed` (2 estrazioni su un flusso locale, più una terza solo per una parità su terreno neutro). Marcia, arruolamento, rifornimento, allarmi e ritirate non toccano l'RNG.
- Solo interi, nello stato e nei calcoli. Ordine d'iterazione: quello degli array dello stato e di `STOCK_KEYS`, salvo il vitto, che serve gli eserciti in ordine di id; nessun ordinamento per lingua (gli unici ordinamenti, id del vitto e confronto canonico di `applyBattle`, confrontano unità di codice) né iterazione su chiavi di oggetti per la logica. Vitto, movimento e battaglie non dipendono dall'ordine di `s.armies`: esiti, perdite, morale, fame, granai, destinazioni delle ritirate e flusso dell'RNG sono gli stessi con l'array invertito (i test lo verificano, anche con eserciti affamati e granai condivisi). Anche gli assedi (#336) non dipendono dall'ordine di `s.armies`: assedianti, distacco dell'occupazione (dall'esercito che comanda), destinazione del bottino e assedi tolti seguono id e ordine di `s.settlements`; un test inverte l'array subito dopo `newCampaign` e a metà di un assedio, la partita end-to-end lo inverte all'inizio. Da quell'ordine dipendono solo l'ordine degli eventi di movimento e di battaglia per esercito nello stesso giorno, l'ordine di `armyIds` (anche in `assault-resolved`) e l'`armyId` di un allarme dato da più eserciti insieme.
- `restore(serialize(s))` è identico a `s`, e gli stessi comandi sui due stati danno JSON identico a ogni passo, anche attraverso una battaglia o a metà di un assedio (blocco, assalto ordinato o rinviato, caduto, dopo un saccheggio o un'occupazione). Stato + sequenza di `command()` (compreso `battle-outcome`) + giorni di `advance` + comportamento degli hook = la stessa partita, a parità di versione del codice: un replay deve registrare gli esiti forniti dagli hook e da `applyBattle`.

## Seam per #335–#340

- **#335 (fatto, PR #345):** `resolveBattle({attacker, defender, terrain, seed}) → {winner, lossesByRegiment, finalMorale, retreat}` (i nomi italiani del PRD mappati 1:1), `advance(s, days, hooks)` e la fase battaglie dopo il movimento, come previsto. **Deviazione dal seam di #334:** il risolutore vive dentro `march/campaign-engine.js` e non in un nuovo file `march/campaign-battle.js`, perché il test d'igiene vieta qualunque `require` nel motore (che resta senza dipendenze), il bilanciamento resta in un unico `CONFIG` e il motore deve funzionare anche senza hook (risolutore automatico predefinito). Forma di `finalMorale` (assoluto, per `Force`) e semantica di `retreat` (lato che lascia la regione, destinazione scelta dal motore): decise in [Battaglie](#battaglie-p2-b-335). Seconda deviazione: in una regione senza insediamento l'etichetta di difensore di `contested` va alla fazione con indice minore in `s.factions`, e la battaglia è neutra (`neutral: true`: nessun bonus, etichette ininfluenti). Terza: il vitto serve gli eserciti in ordine di id, perché la fame non renda le battaglie dipendenti dall'ordine dell'array.
- **#336 (fatto, PR #361):** `VERSION 2` con `MIGRATIONS[1]` (`settlement.siege`, ordini `siege`), verbi `besiege`, `assault`, `withdraw`, `conquer`, fase assedi dopo le battaglie, come previsto. L'assalto passa da `resolveBattle` con la guarnigione come `Force` `{armyId: settlementId, morale: garrisonMorale, regiments}`; riusa `applyCasualties` e si occupa da sé della guarnigione. **Deviazioni dal seam di #334/#335:** il bonus delle mura si chiama `fortificationPct` (moltiplicatore 100…1000) invece di `defenseBonusPct`, e con `settlementId` è una chiave **validata** (non ignorata), così il confronto canonico di `applyBattle` la comprende; `retreat` è ignorato negli assalti; `halt` resta e lascia l'assedio come `march`, accanto al nuovo `withdraw`; `transferSettlement` riceve il rifiuto `besieged` oltre a `recruit` e `resupply`; il percorso esterno di un assalto richiede l'offerta in sospeso `siege.assaultSeed` e ne verifica il seme (per le campali resta il contratto di #335).
- **#337 (fatto, PR #366):** `opponentTurn(s, factionId) → cmd[]` in un file separato, `march/campaign-opponent.js`, solo con i comandi e le query pubbliche, ordini con `factionId`: vedi [Avversario scriptato](#avversario-scriptato-p2-d-337). **Deviazioni dal seam:** la frase «ogni casualità passa da `random(s)`» è **superata** (estrarre da `s.rng` muterebbe lo stato: le probabilità usano semi locali costanti); gli eventi non servono (lo stato basta, nessuna memoria); `withdraw` non è usato, perché `march` lascia già l'assedio; gli ordini non sono mai rifiutati se si applicano subito. Resta vero che non può fornire esiti: `battle-outcome` con `factionId` dà `not-owner`.
- **#338 (fatto, PR #370):** un `resolveBattle` alternativo in `march/campaign-campal.js`, da passare come `hooks.resolveBattle` (percorso sincrono) o da giocare nella pagina e applicare con `applyBattle` (percorso asincrono): vedi [Battaglia CAMPAL](#battaglia-campal-p2-e-338). Supera `Suite.run(campalResolve, {label:'campal', scope:'universal', seeds:[1,2,3]})` con la suite invariata; per gli assalti restituisce `undefined`; ordina gli eserciti in modo canonico. **Deviazioni dal seam:** il morale di campagna **non** passa dal `brain` dei soldati, perché dal 16/12/2026 il morale è uno per reggimento (`regiment.morale`); al ritorno non si legge dal motore di formazione, si calcola dai morti e dai fuggiti con le costanti dell'automatico; i ruoli che nelle regole hanno lo stesso profilo si distinguono per i valori di partenza (armatura delle leve e degli uomini d'arme, vita degli arcieri di leva); un reggimento di campagna non è un reggimento in campo, perché gli uomini si dividono in blocchi per ruolo. Le livree (`ConquerCombatRules.configureFactions`) restano a #339, che disegna.
- **#339 (fatto, PR #385 non ancora unita):** pagina, contratto dello scambio e protezione dei salvataggi sono in [Vista e ponte](#vista-e-ponte-p2-f-339). **Deviazioni dal seam:** gli assalti del giocatore li decide sempre l'automatico, non si giocano; la partita è in `sessionStorage`, non nello storage persistente. Il seam era: la vista legge lo stato (`x`, `y`, livree), invia `command`, filtra gli eventi, mostra l'esito con `outcomeFor`. Per le battaglie del giocatore usa il percorso asincrono (avanza un giorno alla volta, rinvia, poi `applyBattle`); `retreatDestination` serve all'anteprima della ritirata. Il ponte con l'insediamento sincronizza `settlement.stock` (stesse `STOCK_KEYS`) con un contratto esplicito; il motore non legge mai lo stato del Builder. Salvataggio separato provvisorio nella vista, chiave `conquer.campaign.v1`. **CAMPAL (#338):** i passi sono in [Uso da #339](#uso-da-339). Assedio (#336): INVASO = eserciti ostili nella regione e `siege` nullo; SOTTO ASSEDIO = stadio `blockade`; CADUTO = `surrendered` o `stormed`, con i pulsanti Occupa / Saccheggia e un pulsante Ritira (`withdraw`). Un assalto giocato dal giocatore: l'hook restituisce `null` (la fase assedi registra l'offerta in `siege.assaultSeed`), poi `battle-outcome` con `settlementId` e quel seme, prima di avanzare ancora: il giorno dopo l'assalto è riproposto con un seme nuovo. Il ponte non deve iniettare produzione nelle scorte di un insediamento assediato. I testi italiani stanno nella vista. **Avversario (#337):** una volta al giorno, quando il giocatore chiude la giornata e in un solo passo con `advance`, secondo il [protocollo giornaliero](#protocollo-giornaliero-per-lospite); mai su un fotogramma, un'anteprima o un caricamento. Lo script va caricato dopo il motore. È qui che l'avversario va provato per la prima volta contro una persona.
- **#340:** `serialize(s)` entra nel payload di #304; se `restore` dà `null` il chiamante conserva il salvataggio. Una battaglia (o un assalto) pendente, cioè rinviato, è uno stato normale e salvabile; per una campale la vista deve conservare a parte l'ingresso con il seme se vuole riprenderla; per un assalto (#336) basta lo stato: l'ingresso è `{...assaultInput(s, settlementId), seed: siege.assaultSeed}`. Con #336 assedi e ordini `siege` sono JSON semplice dentro `serialize`; `restore` migra gli stati v1. L'avversario (#337) non ha **niente da salvare**: nessuna memoria, e i suoi ordini sono applicati nello stesso passo di `advance`, quindi un salvataggio non cade mai fra i due.
- **ConquerSiege locale (`src/settlement-siege.js`, invariato):** la resa di campagna legge `siege.hungryDays`. Un futuro comando riservato all'ospite (per esempio `siege-report`, v3) potrebbe portare `floor(starvationDays)` dell'assedio locale su `hungryDays` e aggiungere `thirstDays` con una sua soglia, e insieme una soglia di morale (vedi «Resa per morale rinviata»). Nell'assedio locale resta «No automatic surrender in P0».

## Test e comandi

```
node qa/campaign-regression.cjs          # motore di campagna (#334)
node qa/campaign-battle-regression.cjs   # battaglie (#335) e suite condivisa
node qa/campaign-siege-regression.cjs    # assedio di campagna (#336)
node qa/campaign-e2e-regression.cjs      # partita completa fino alla vittoria senza UI (#336)
node qa/campaign-opponent-regression.cjs # avversario scriptato e partite intere (#337)
node qa/campaign-campal-regression.cjs   # adattatore CAMPAL (#338); --full per i lotti manuali, un testo per un solo gruppo
node qa/campaign-view-regression.cjs     # vista e ponte (#339)
node qa/campaign-browser.mjs             # pagina, visite, battaglie, partita intera (#339): serve un server sulla radice (python3 -m http.server 4173)
node qa/march-regression.cjs             # skeleton MARCH invariato
node qa/ci-p1-regression.cjs             # inventario dei workflow e guardia anti-orfani
node qa/context-guard-regression.cjs
```

**Suite condivisa** `qa/campaign-battle-suite.cjs` (formato `conquer.campaign.battle-suite`, versione 1): esporta `SEEDS` (`1, 2, 3, 42, 20261216, 0xDEADBEEF`), 13 `SCENARIOS` congelati `{id, title, terrain, neutral, attacker, defender, expect, expectAuto}` (`mirror-plains`, `mirror-open-ground` su terreno neutro, `two-hosts-vs-one`, `one-host-vs-two-hills`, `knights-levies-plains`, `knights-levies-marsh`, `men-at-arms-vs-levies`, `broken-morale`, `archers-hold-hills`, `garrison-assault` nella forma di #336 con due osti e 10 cavalieri, `lone-survivor` e `tiny` per gli arrotondamenti, `three-armies-vs-two`), `inputOf(scenario, seed)` (con `neutral: true` solo per gli scenari neutri, come il motore), `reversed(input)` e `run(resolve, {label, scope:'universal'|'auto', seeds, orderIndependent, scenarios})`. Le aspettative universali (`expect`) sono 4 e ognuna ha, con `CONFIG.battle`, un rapporto di forza prima della fortuna di almeno 1,6 (un meta-test della regressione lo verifica), lontano dalla soglia 115/85 ≈ 1,353: un ritocco dei numeri non può spingerne una sulla soglia senza farlo notare. Per ogni scenario e seme `run` verifica: P1 ingresso ed esito validi (`validateBattleOutcome`); P2 ingresso congelato e non mutato; P3 stesso esito a ogni chiamata; P4 stesso esito con eserciti e reggimenti invertiti (disattivabile); P5 dove c'è `expect.winner`, vince quel lato e lo sconfitto perde una quota di uomini almeno pari a quella del vincitore; `retreat` nullo o sconfitto. In `scope:'auto'` anche `expectAuto` (`winner`, `bothWinners`), nessun pareggio e `retreat` = sconfitto. Vocabolario chiuso: una chiave sconosciuta in `expect` o `expectAuto` fa fallire `run`. Allentare un `expect` universale richiede un cambio documentato nella suite e in DECISIONS.

`qa/campaign-battle-regression.cjs` copre: costanti di `CONFIG.battle` (congelate, una voce per ruolo e terreno, ordini relativi coerenti con le regole di combattimento, cavaliere debole per uomo in bosco, palude e montagna, nessun override); `validateBattleInput` con una mutazione per ramo (ognuna dà `null` da `resolveBattle` senza eccezioni, `neutral` non booleano compreso) e gli ingressi accettati (chiavi in più, `neutral` vero o falso, altro realm, congelati); `validateBattleOutcome` con ogni mutazione rifiutata e gli esiti esterni accettati (pareggio, vincitore annientato, altro realm), compresi gli id `__proto__` anche applicati dal motore; la suite condivisa sui semi 1…25 più `SEEDS`, con meta-test che la fanno fallire apposta e il rapporto minimo 1,6 delle aspettative universali; conformità alla formula documentata su 1200 ingressi (anche neutri), garanzie 115/85 e «doppio degli uomini», monotonia su 1000 prove, indipendenza dall'ordine, terreno neutro senza etichette (lati scambiati seme per seme, parità decise dalla terza estrazione in entrambi i sensi, 50% esatto a forze pari), effetti di terreno, ruolo e morale seme per seme (40 cavalieri contro 40 uomini d'arme o 40 fanti in bosco, palude e montagna), parità che tiene il difensore; integrazione nella Valle (eventi e valori golden, hook spia, seme atteso, ritirata nei due sensi, continuazione dopo `restore`, stato #334 in stallo che combatte al primo giorno); stessi stati per le quattro strade auto / hook / rinvio + `applyBattle` / comando `battle-outcome`; rinvio, ogni rifiuto di `applyBattle` (`not-owner` per qualunque `factionId`), confronto canonico (ingresso ricostruito con chiavi, eserciti e reggimenti in altro ordine accettato con lo stesso stato dell'automatico; reggimento spostato, lati scambiati, chiavi in più rifiutati), seme dichiarato registrato, pareggio esterno, battaglia pendente salvata; hook non validi, rollback al terzo giorno, hook che lancia, copia dell'ingresso, due battaglie nello stesso giorno; ritirata (regione più economica, parità, vicina senza insediamento, più eserciti, ordini) e distruzione (`no-retreat`, `battle` anche per il vincitore); più eserciti per lato, arruolamento in regione contesa, difensore per indice di fazione con ingresso neutro, terreno neutro con le fazioni elencate al contrario (stesso esito per fazione con 200 semi, invasore vincente circa una volta su due), duelli con l'array invertito, vitto in ordine di id (granaio condiviso; fuzz di 40 semi × 30 giorni con fame, granai condivisi e battaglie, stato canonico identico con l'array invertito a ogni giorno); purezza (funzioni di tempo e casualità che lanciano) e nessun cambio di proprietario in 30 giorni; fuzz di continuazione con hook e esiti esterni su 12 semi.

`qa/campaign-regression.cjs` copre: igiene del sorgente e caricamento UMD, CONFIG e `OVERRIDE_RANGE` congelate, rapporti di velocità, ruoli allineati a CAMPAL e ai profili di combattimento, parità dell'RNG con `ConquerUtil.rng`; nuova campagna, ogni codice di `validateDescriptor`, valori mancanti (scorte a 0, capitale), id generati che saltano quelli del descrittore, estremi di ogni override e proprietà «accettato da `validateDescriptor` ⇔ costruito da `newCampaign`» su 300 descrittori perturbati; costi delle tratte (arrotondati per eccesso), percorsi e parità di Dijkstra; arruolamento (successi, ogni rifiuto, mai in un esercito nemico); marcia, ETA, arrivo, resto del progresso, allarme per invasione distinta; granaio e provviste; morale da riposo e da vitto fuori casa; fame, esaurimento, logoramento e distruzione; effetto di ogni override (`startMorale`, `minMoraleToMarch`, `hungerMoraleLoss`, `fedMoraleGain`, `restMoraleGain`, `maxAdvanceDays`, `provisionDays`, `hungerLossPerMille`, `eventLimit`); payload completi degli eventi; contatto e stallo con `contested`/`battleInput` (morale corrente) e uno stub dell'interfaccia di #335 con il seme atteso; indipendenza del movimento dall'ordine degli eserciti (quattro duelli e 25 prove casuali con l'array invertito, queste ultime con le battaglie automatiche attive); vittoria e sconfitta; `serialize`/`restore` in sei punti della partita con continuazione identica e stati corrotti rifiutati (un caso per ramo di `validate`); fuzz di continuazione su 10 semi e campagne interlacciate. Con #335 i test che codificavano lo stallo di #334 rinviano le battaglie con l'hook `NO_BATTLE = {resolveBattle: () => null}` (blocco del contatto, due eserciti della stessa fazione, i quattro duelli, `eventLimit`, checkpoint «contact»; la sua continuazione senza hook combatte davvero dopo `restore`) e lo stato corrotto «tipo di evento riservato» usava `siege-started` (con #336 è «tipo di evento sconosciuto» con `dragon-sighted`). Con #336 cambiano solo due asserzioni di questo file: lo stato corrotto «version 2» diventa «version 3» (la 2 è ora valida) e «tipo di evento riservato» diventa «tipo di evento sconosciuto» con `dragon-sighted` (`siege-started` è ora emesso). In `qa/campaign-battle-regression.cjs` ne cambiano tre: `VERSION` è 2, `OVERRIDE_RANGE` contiene `surrenderHungerDays: [1, 365]`, `RESERVED_EVENT_TYPES` è vuoto e i cinque nomi di march.md sono in `EVENT_TYPES`. Tutto il resto passa invariato, valori golden compresi.

`qa/campaign-siege-regression.cjs` (#336) copre: S0 costanti (`VERSION` 2, `CONFIG.siege` congelato con le sue 5 chiavi, mura capitale ≥ città ≥ 100, nuovi `REASONS` ed `EVENT_TYPES` in coda e unici, `RESERVED_EVENT_TYPES` vuoto, limiti di `surrenderHungerDays` accettati e ±1 rifiutati anche dal descrittore, fabbisogni e giorni di resa della Valle, nessun `Math.random`/`Date`/`require` nel sorgente); S1 migrazione sugli stati v1 autentici (JSON atteso costruito a parte, `validate` vuoto, stesse risposte da stringa e oggetto, ricetta rigiocata in v2, continuazione v2 uguale a quella v1 sollevata, assedio iniziato dopo la migrazione, ogni rifiuto di `MIGRATIONS[1]` e uno stato v2 rietichettato v1); S2 blocco (ogni rifiuto di `besiege` in ordine con stato intatto, INVASO da solo, payload, adesione e ordine di marcia sostituito, razione = `siegeFood` arrotondata per eccesso (3 leve + 1 nucleo = 3; 1 leva senza popolazione = 1), giorno parziale, giorno nutrito che azzera la fame, resa con soglie 1, 5 e 365 e non prima, `hungerMoraleLoss` e `startMorale` nella guarnigione, 30 giorni senza assedi senza consumi, nessun consumo da caduto, granaio chiuso, `besieged` di `recruit`/`resupply`/`transferSettlement`, resa `undefended`); S3 assalto (rifiuti, chiavi esatte di `assaultInput`, seme spiato = prossima estrazione e una sola estrazione, preso e respinto con perdite, morale della guarnigione, `retreat` ignorato e proprietario invariato, rinvio con lo stesso flusso dell'RNG e offerta registrata in `assaultSeed`, rollback su esito non valido o hook che lancia, ogni rifiuto del percorso esterno con il confronto canonico e il seme verificato (diverso o mancante: `stale-battle`; offerta più vecchia sostituita), rinvio + `applyBattle` = automatico salvo `source`, assalitori annientati; percorso esterno solo sull'offerta in sospeso: `no-battle` in blocco senza ordine prima e dopo `assaultPrepDays`, il giorno stesso dell'ordine anche con il seme della prossima estrazione, dopo un'applicazione con l'assalto riordinato subito (cinque tentativi nello stesso giorno), dopo una resa che annulla l'offerta; ingresso ricostruito da `assaultInput` + `assaultSeed` dopo `restore`); S4 contratto delle chiavi `fortificationPct`/`settlementId` (valori non validi, terreno neutro, forma del difensore; 1200 ingressi casuali: 100 = nessuna chiave e più mura non ribaltano mai una vittoria del difensore); S5 assedio tolto (`withdraw` in blocco e da caduto, uno di due assedianti, `march` e `halt`, soccorso vinto e perso con l'assalto dello stesso giorno, fame degli assedianti, soccorso rinviato che sospende l'assedio, ritirata mai in una regione assediata, assedio inerte a partita finita); S6 `conquer` (occupazione con distacco intero e diviso, `disbandedMen`, scorte residue, occupanti che mangiano dal granaio il giorno dopo, fine della partita, ogni rifiuto; saccheggio al 50% senza popolazione e arrotondato per difetto su scorte dispari, provviste prima (nulla caricato, provviste intatte e tutto il cibo a destinazione se l'esercito è già oltre la capacità), destinazione non assediata più vicina con parità per indice, tetto `MAX_STOCK`, nessuna destinazione, nuovo assedio); S7 una corruzione per ramo nuovo di `validate` (rifiutata anche da `restore` e `serialize`; `assaultSeed` fuori uint32, non numerico o senza assalto ordinato), i valori limite accettati (`assaultSeed` 0 e 4294967295) e due corruzioni che fanno scattare un solo ramo, con l'errore esatto (assediante che si unisce spostato in un'altra regione; assedio del proprietario con un suo esercito come unico assediante); S8 `serialize`/`restore` in 7 punti dell'assedio con continuazione identica; S9 `s.armies` invertito dopo `newCampaign` e a metà assedio (stato canonico e eventi identici su 4 semi) e purezza per 40 giorni d'assedio; S10 fuzz di 40 semi × 150 passi con tutti i verbi e hook casuali (rinvii, esiti esterni casuali, esiti non validi), `validate` vuoto a ogni passo, rifiuti puri, continuazione identica dopo `restore` al passo 40, proprietario cambiato solo da `conquer` `occupy`.

`qa/campaign-e2e-regression.cjs` (#336) gioca la partita descritta in [Esempio](#esempio-la-partita-completa-della-regressione-end-to-end) con ogni seme di `Suite.SEEDS` più 42: solo API pubblica, `factionId` su ogni ordine delle due fazioni, ogni comando atteso `ok` salvo i rifiuti voluti, eventi raccolti dai risultati di `advance`, `validate` vuoto a ogni passo, giorni fissati; ogni scontro decisivo ha un rapporto di forza prima della fortuna ≥ 1,6 secondo una formula di riferimento scritta nel test. Controlli in più: `restore` a metà del blocco di Vettalta e continuazione identica byte per byte; `s.armies` invertito dopo `newCampaign` con lo stesso stato canonico finale; **percorso esterno**: ogni battaglia e assalto rinviato dall'hook e poi applicato con `battle-outcome` dà gli stessi proprietari, eserciti, guarnigioni, RNG ed esito, e gli stessi eventi a meno di `seq` e `source`. L'equivalenza vale perché lo script non contiene un soccorso vinto dagli assedianti: **non-equivalenza nota**, una battaglia rinviata sospende l'assedio di quel giorno, mentre quella automatica lo lascia proseguire se gli assedianti vincono.

`qa/campaign-opponent-regression.cjs` (#337, circa 5 s) contiene i suoi giocatori scriptati (passivo, sulla porta, chiuso dietro le mura, razziatore, maresciallo) e verifica in ogni prova che lo stato d'ingresso, congelato in profondità, non cambi, che ogni ordine sia accettato e che `s.rng` non si muova. Copre: igiene del sorgente, un solo `require`, caricamento in un `vm` senza `module` e API congelata (T0); stato nullo, fazione sconosciuta, partita finita (T1); **primo criterio d'accettazione, la difesa** (T2), per entrambe le fazioni, con una città assediata e con una solo invasa e senza più uomini da armare: marcia di soccorso, battaglia, assedio tolto, città conservata, e un controllo in cui la stessa città **cade** se nessuno la difende; nessun soccorso senza speranza e ritirata di chi non può reggere nel rifugio più vicino e sicuro (T3); soccorso e difensori contati insieme solo se combattono la stessa battaglia, e fermi tutti e due fino allo scontro (T3b); soccorso in marcia che continua contro i nemici che troverà e torna indietro davanti a un'oste che non batte (T3c); assedio richiamato da una città assediata e non da un'incursione, marcia interna richiamata da una città già invasa (T4), marcia di oggi non ancora nota (T4b), soccorso più vicino, città assediata prima di quella invasa, capitale prima delle altre, nessun soccorso in ritardo né a danno di un assedio quasi concluso (T4c) o di una resa per fame vicina (T4d); bersaglio più debole, che cambia quando cambiano le forze e le mura (T5), capitale prima di tutto e oste vicina nel conto (T5b), marcia senza più senso abbandonata e nessun attacco senza sbocco (T5c), solo la colonna principale attacca ed eserciti esausti che riposano senza trattenere gli altri (T5d), reclute davanti alla città combattute e non fuggite (T5e); assedio, assalto, occupazione, saccheggio solo se nessuno può lasciare una guarnigione (T6), resa per fame o assedio lasciato (T6b), assalto a probabilità medie solo quando non può aspettare (T6d), guarnigione dagli uomini che valgono meno (T6c); arruolamento quando può e non quando non può: oro, popolazione, cibo, nemico troppo forte nella regione (T7); mobilitazione che finisce anche con scorte moltiplicate per 50 (T7b); nemico inerme (T8); **secondo criterio, partite intere** (T9): 5 giocatori × 2 lati × 2 ordini di turno × 6 semi = 120 partite, tutte con un vincitore, l'avversario, entro 120 giorni; due avversari per 100 giorni, solo legalità (T10); `restore(serialize(s))` a metà partita con seguito identico (T11); stesso piano con `s.armies` invertito, un altro `s.rng` e il registro vuoto, su circa 700 stati, uno ogni nove di quelli giocati (T12) e su un caso mirato (T13). `OPP=<file>` prova un avversario modificato (controllo a mutazioni, non in CI).

`qa/campaign-campal-regression.cjs` (#338) divide i lavori su un massimo di 4 processi, i più lunghi per primi, e fallisce anche se un processo si ferma o un lavoro non finisce entro 180 s (900 s nei lotti di `--full`), dicendo quale. Nessun esito atteso è scritto nel test: una regola di combattimento nuova può cambiare ogni battaglia, quindi si controllano contratti e numeri con margini larghi. **In CI:** la suite condivisa in `scope: 'universal'`, 13 scenari sui semi 1, 2 e 3 (117 battaglie: due volte lo stesso ingresso e una al contrario); l'equivalenza con il vero `ConquerCombat.tick`, uomo per uomo ogni secondo, su `mirror-plains`, `garrison-assault`, `knights-levies-plains` e, con le fazioni del gioco, `two-hosts-vs-one`; i passi di [Uso da #339](#uso-da-339) sulla sessione vera, con il giocatore che attacca e una seconda battaglia; contratto del modulo (una sola dipendenza, caricamento in un `vm` senza `module`, `TUNING` congelato, `Math.random`, `Date.now` e `performance.now` dell'ospite che lanciano, dadi che lanciano prima del seme, id ostili); rifiuti (assalto, mura al 100, ingressi non validi, 161 reggimenti); 400 scene casuali senza combattere (uomini nel campo, blocchi mai sovrapposti, righe di fanteria entro 30 U, cavalleria sulle due ali, una figura per uomo o campione proporzionale, ordine e divisione in reggimenti ininfluenti, l'ovest che cambia fazione con il seme); etichette scambiate su terreno neutro (3 semi) e 20 battaglie casuali; numeri, qualità e morale che contano, e un esercito a pezzi che non ci guadagna; notte, giocatore che non dà ordini, passo variabile, cavalleria senza fanteria; esito, ordini e inseguimento su stati fatti a mano (morti, fuggiti, disarcionati, blocchi misti, perdite in scala, difesa e attacco di chi tiene la regione, i fuggitivi più vicini); la Valle del Guado con hook e con rinvio + `applyBattle` (stesso stato salvo `source`, superstiti e morale sulla mappa, sconfitto a Pratolungo o Colle Rosso, seconda applicazione `no-battle`), la notte che lascia la regione contesa e un assalto vero lasciato all'automatico con lo stesso stato di una partita senza hook. **Solo con `--full`** (manuale, da tre a quattro minuti con 4 processi): gli altri tre semi della suite, l'equivalenza sugli altri 10 scenari e al passo 0,05, i rapporti di forza e le grandezze su 20 semi, sette scenari decisi al passo 1/60, 390 contro 390 e 10000 contro 8000 uomini, due partite intere fra avversari scriptati. `node qa/campaign-campal-regression.cjs [--full] <testo>` esegue solo i lavori il cui nome contiene il testo.

`qa/campaign-view-regression.cjs` (#339, circa 4 s) copre: un testo per ogni motivo, ruolo, terreno, scorta ed evento del motore, visti dalle due parti, con le frasi esatte di battaglie, annessioni e saccheggi (singolari compresi); il giorno della vista uguale al protocollo scritto a mano, giorno per giorno, su 9 partite intere, con i conti finali ricontati dagli eventi; «Avanza» uguale a tanti giorni uno per uno; un ordine offerto se e solo se il motore lo accetta, senza toccare la partita; probabilità, previsione dell'assedio, giorni di cibo, avvisi e ordini scritti su casi noti; ripresa con una battaglia in sospeso e con dati guasti; ogni riga del [contratto del ponte](#contratto-del-ponte); `src/campaign-mode.js` in una `vm`, con uno storage finto che non deve cambiare, e la guardia di `index.html` quando quel file manca; i sorgenti (vista pura, ordine degli script, `Math.min(.25,` e limite del tick di combattimento).

`qa/campaign-browser.mjs` (#339) usa una pagina e una scheda, si muove a clic e aspetta condizioni, mai tempi fissi; le battaglie avanzano a passi comandati, a tempo fermo. A sette larghezze, da 1366 a 390 px, controlla che la mappa stia nel suo riquadro e che nessun pulsante o lista finisca sotto un altro elemento. Prova che ciò che l'insediamento guadagna in tre giorni paga un arruolamento prima impossibile; lo scambio nei due versi; la seconda visita; F5; una visita che non si salva, che non cambia nulla; le scorte di fondazione, che non escono; una battaglia annullata, lasciata, interrotta da un errore, combattuta con perdite dai due lati, e una in difesa persa con la ritirata; il campo (eserciti in vista, niente bosco, ondate o strumenti di costruzione, meteo neutro); i comandi della mappa (abbandono, partita nuova, `?new`, storage pieno, capitale assediata, assedio lasciato, saccheggio, sconfitta durante un assedio, troppi reggimenti); una partita intera a clic fino alla vittoria (con un esercito sette volte più grande: prova la pagina, non la difficoltà); 390 px di larghezza; e che i salvataggi restano identici. Dura circa tre minuti. `CONQUER_QA_URL` cambia l'indirizzo, `QA_CHROME` il browser.

Tutte le regressioni Node girano in CI nel workflow `campaign-regression.yml` e nella suite completa `qa/*-regression.cjs`; `qa/campaign-v1-states.cjs` e `qa/campaign-campal-kit.cjs` sono coperti dal glob `qa/campaign-*.cjs` del workflow (guardia anti-orfani). La prova nel browser ha un job suo, `campaign-browser`.

## Limiti noti

- Gli eserciti che si muovono nello stesso giorno non si fermano a vicenda: si incrociano su una strada o attraversano una regione appena lasciata senza incontrarsi.
- In una regione senza insediamento l'etichetta di difensore di `contested` va alla fazione con indice minore in `s.factions`: è solo una convenzione, perché la battaglia è neutra (nessun bonus, esito identico per fazione con le etichette scambiate). Su terreno con insediamento difende sempre il proprietario, anche se è appena arrivato: «chi teneva la regione all'inizio del giorno» non è nello stato.
- Battaglie: ritirata istantanea, senza inseguimento né fuga prima della battaglia (si combatte lo stesso giorno del contatto); rifugio solo in regioni adiacenti con insediamento proprio; provviste e bagagli intatti nella ritirata; guarnigioni fuori dalle campali; numeri del risolutore non tarati.
- `applyBattle`: nessun controllo d'autorità fra ospite e motore (un `factionId` è comunque rifiutato); per le campali seme degli esiti esterni dichiarato dal chiamante e non verificato, e la battaglia non deve essere stata proposta da un `advance` (un assalto di #336 invece deve esserlo, e il suo seme è verificato); gli esiti esterni vanno applicati prima di avanzare (per una campale un giorno passato senza cambiamenti delle forze non dà `stale-battle`; per un assalto, avanzare un giorno lo ripropone con un seme nuovo o lo risolve, e la vecchia offerta non è più applicabile).
- Scorte statiche: nessuna produzione né rendita. Entra solo ciò che il giocatore manda dal suo insediamento (#339); l'avversario non riceve nulla. Per questo due fazioni sfinite possono restare senza vincitore: non c'è pareggio né resa di una fazione (**APERTO**, #337).
- Avversario scriptato (#337): vede tutto, è tarato su una sola mappa e non è mai stato provato contro una persona; più della metà delle partite fra due avversari identici non ha un vincitore in 200 giorni. Vedi [Limiti dell'avversario](#limiti-dellavversario).
- CAMPAL (#338): niente mura, niente terreno, ferite e cavalli persi non tornano sulla mappa, vincitori spesso diversi dall'automatico fuori dai casi netti (cavalleria e arcieri più forti). Vedi [Limiti di CAMPAL](#limiti-di-campal) e il [confronto](#confronto-con-il-risolutore-automatico).
- Arruolamento istantaneo. Le guarnigioni mangiano e combattono **solo** durante l'assedio (#336): nessun consumo fuori dal blocco, nessuna sortita, nessuna guarnigione nelle campali.
- Assedio (#336): niente sete (nessun dato sull'acqua), nessuna resa per morale (rinviata con il collegamento all'assedio locale), niente razzia prima della breccia, niente danni a mura o città né riparazioni, niente foraggiamento degli assedianti, niente logoramento della guarnigione né morti civili, niente macellazione dei cavalli; il bottino arriva a destinazione senza convoglio; il blocco dei messaggeri (D-SIEGE-COMMS) non è simulato (resta solo lo stato SOTTO ASSEDIO); mura e soglia non tarate; una battaglia di soccorso rinviata sospende l'assedio di quel giorno.
- `halt` fa perdere il progresso del tratto in corso.
- Esattamente 2 fazioni: vincolo del motore, che resta nello stato v2.
- Carri (1,5×) definiti ma non usati: nessun convoglio, nemmeno nello stato v2.
- Allarme emesso subito, senza messaggero simulato.
- Valori di bilanciamento non tarati.
- Balestrieri (`crossbowman`, profilo `crossbow`, scenario DEV «Balestre», #353) non sono ancora un ruolo di campagna: il test di allineamento confronta solo l'elenco `GROUPS` standard di CAMPAL.
