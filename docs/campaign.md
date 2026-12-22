# CONQUER — Motore di campagna (P2-a, #334)

Stato: **su branch `feature/campaign-engine`, non in main** (15/12/2026). Issue [#334](https://github.com/erykwest/CONQUER/issues/334), figlia del PRD [#333](https://github.com/erykwest/CONQUER/issues/333) «P2 WORLD — primo ciclo strategico giocabile». Decisione: [D-CAMPAIGN-261215](context/DECISIONS.md).

## Scopo e confini

Il motore di campagna è lo **stato autorevole del mondo per una partita**: fazioni, regioni con strade e terreno, un insediamento per regione (proprietario, guarnigione, scorte), eserciti a reggimenti (viveri, morale, ordine), orologio a giorni, RNG con seme nello stato, esito della partita. È un modulo **puro e deterministico**: niente DOM, niente storage, niente accesso allo stato dell'insediamento, nessuno stato di modulo. Tutto passa dallo stato JSON ricevuto.

Contenuto di #334: nuova campagna da descrittore dati; arruolamento che spende scorte e popolazione; marcia fra regioni con tempi per distanza, terreno e classe di velocità; consumo giornaliero di viveri, fame e logoramento; allarme quando un esercito ostile entra in una regione; arresto al contatto; vittoria e sconfitta quando una fazione resta senza insediamenti; `serialize()`/`restore()` versionati.

Fuori da #334, con i seam già pronti (vedi [Seam](#seam-per-335340)):

| Issue | Contenuto |
|---|---|
| #335 | Risoluzione automatica delle battaglie (`resolveBattle`) e applicazione degli esiti: perdite, morale, ritirata |
| #336 | Assedio astratto, razzia, assalto, resa e annessione volontaria |
| #337 | Avversario scriptato |
| #338 | Adattatore CAMPAL (battaglia a reggimenti reale) |
| #339 | Vista della campagna (evoluzione di `march/ui.js`) e ponte con l'insediamento |
| #340 | Aggancio al salvataggio dell'insediamento (bloccata da #304) |

## Rapporto con MARCH

- Lo **skeleton MARCH V0** (`march/engine.js`, `march/ui.js`, `march/index.html`, `qa/march-regression.cjs`) resta **invariato**: è il prototipo della modalità attacco.
- Il motore di campagna dà forma al «contratto proposto» di [march.md](march.md): la *Company* diventa l'**esercito** (fazione, regione, reggimenti, provviste, morale, ordine); la *MilitaryOperation* arriverà con l'assedio di #336.
- I nomi degli eventi di dominio sono quelli di march.md: `movement-arrived` è emesso già in v1; `raid-resolved`, `siege-started`, `assault-resolved`, `operation-withdrawn`, `fief-annexed` sono riservati a #336.
- Decisioni di march.md rispettate: invasione distinta dall'assedio; un allarme per **evento d'invasione distinto**; conquista **volontaria** (nessun cambio di proprietario automatico); rapporti di velocità D-WORLD-SPEED-261115.

## File e caricamento

| File | Contenuto |
|---|---|
| `march/campaign-engine.js` | Motore UMD: globale `window.ConquerCampaign` nel browser, `module.exports` in Node. Nessuna dipendenza. |
| `march/campaign-scenarios.js` | Solo dati, UMD: `window.ConquerCampaignScenarios = {ids, get(id)}`. `get` restituisce una copia profonda del descrittore (l'originale è congelato). Il motore non dipende da questo file. |
| `qa/campaign-regression.cjs` | Regressione Node. |
| `.github/workflows/campaign-regression.yml` | Workflow CI dedicato. |

Nel browser basta caricare i due script (prima il motore). In Node: `require('./march/campaign-engine.js')`.

## API (`ConquerCampaign`, congelata)

Costanti: `SCHEMA='conquer.campaign'`, `VERSION=1`, `DESCRIPTOR_FORMAT`, `STOCK_KEYS`, `CONFIG`, `OVERRIDABLE`, `OVERRIDE_RANGE` (intervallo intero ammesso per ogni override), `MAX_MEN=10000` (uomini per reggimento), `MAX_STOCK=1000000000` (per risorsa), `REASONS`, `EVENT_TYPES`, `RESERVED_EVENT_TYPES`.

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
| `recruit(s, {settlementId, role, factionId?})` → `{armyId, regimentId, newArmy}` | Spende il costo del ruolo dalle scorte (popolazione compresa) e crea un reggimento. Lo unisce al primo esercito della stessa fazione fermo nella regione, altrimenti crea «Esercito di …». Unirsi non cambia il morale. | `game-over`, `unknown-settlement`, `not-owner`, `invalid-role`, `insufficient-<risorsa>` nell'ordine di `STOCK_KEYS` |
| `march(s, {armyId, to, factionId?})` → `{path, eta}` | Ordine di marcia lungo il percorso più economico. Un nuovo ordine con lo stesso primo tratto conserva il progresso. | `game-over`, `unknown-army`, `not-owner`, `exhausted`, `unknown-region`, `same-region`, `no-path` |
| `halt(s, {armyId, factionId?})` | Annulla l'ordine; il progresso del tratto si perde. | `game-over`, `unknown-army`, `not-owner`, `no-order` |
| `resupply(s, {armyId, factionId?})` → `{loaded}` | Carica provviste dal granaio dell'insediamento proprio della regione, fino alla capacità. | `game-over`, `unknown-army`, `not-owner`, `no-own-settlement`, `nothing-to-load` |
| `command(s, cmd)` | Dispatcher per ordini JSON `{type, ...}` con `type` uguale a `recruit`, `march`, `halt` o `resupply` (avversario, replay, server). | `unknown-command` |
| `advance(s, days=1)` → `{days, events}` | Esegue `days` giorni (1…`maxAdvanceDays`) e restituisce copie degli eventi emessi. | `invalid-days`, `game-over` |

Codici di rifiuto (`REASONS`, elenco chiuso):

| Codice | Significato |
|---|---|
| `game-over` | La partita ha un esito |
| `unknown-command` | Tipo di comando sconosciuto |
| `unknown-settlement` / `unknown-army` / `unknown-region` / `unknown-faction` | Id inesistente |
| `not-owner` | `factionId` diverso dal proprietario |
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

### Seam di proprietà

`transferSettlement(s, settlementId, toFactionId, cause='test')` → `{ok:true, events}` è l'**unico** mutatore del proprietario. Non passa dal dispatcher: in #334 lo chiamano solo i test, in produzione lo chiamerà l'annessione volontaria di #336. Guarnigione e scorte restano invariate. Emette `settlement-transferred`, poi controlla la vittoria. Rifiuti: `game-over`, `unknown-settlement`, `unknown-faction`, `same-owner`.

### Query (pure)

`army`, `settlement`, `region`, `settlementIn(s, regionId)`, `armiesIn(s, regionId)`, `neighbors(s, regionId)`, `legCost(s, a, b)`, `pathfind(s, from, to)` → `{path, cost}`, `armyMen`, `armySpeedPoints`, `dailyFood`, `provisionCapacity`, `eta(s, armyId)`, `contested(s)`, `battleInput(s, regionId)`, `outcomeFor(s, factionId)` → `'victory'|'defeat'|null`, `effectiveConfig(s)`.

- `pathfind`: Dijkstra sui costi di tratta; a parità di costo vince la regione con indice minore in `s.regions`.
- `eta`: giorni esatti secondo la regola di movimento, `ceil((costo dei tratti restanti − progresso) / punti al giorno)`.
- `contested`: regioni con eserciti di due fazioni; difensore = proprietario dell'insediamento, attaccante = l'altra. In una regione senza insediamento (possibile in un descrittore) il difensore è la fazione del primo esercito in `s.armies`, cioè il più vecchio.
- `battleInput`: copia profonda `{regionId, terrain, attacker, defender}` con eserciti, morale e reggimenti `{id, role, combatKind, men}`; **senza seme** (lo aggiunge #335).

### RNG

`random(s)`, `randomInt(s, n)`, `randomSeed(s)`: mulberry32 con lo stato in `s.rng.state`, stessa sequenza di `ConquerUtil.rng(seed)` (`src/settlement-util.js`). È l'unica fonte di casualità, esportata per #335 e #337.

## Stato v1 e migrazioni

```
{ schema:'conquer.campaign', version:1, scenarioId, playerFactionId,
  day, rng:{seed, state}, nextId, nextEventSeq,
  config:{},                                   // solo override di OVERRIDABLE
  factions:[{id, name, livery:{main, alt}}],   // esattamente 2 in v1
  regions:[{id, name, terrain, x, y}],
  roads:[{a, b, leagues}],                     // non orientate
  settlements:[{id, name, regionId, factionId, capital,
                stock:{population, food, wood, gold, equipment, horses},
                garrison:[{id, role, men}]}],
  armies:[{id, name, factionId, regionId, regiments:[{id, role, men}],
           provisions, morale, hungryDays, order:null|{type:'march', path, progress}}],
  events:[{seq, day, type, ...dati}],          // dal più vecchio, al massimo eventLimit
  outcome:null|{winnerFactionId, day} }
```

- Solo JSON puro: oggetti semplici, array, stringhe, booleani, `null` e interi sicuri (niente float, `-0`, `NaN`, `undefined`).
- `validate` controlla anche: grafo connesso, al massimo un insediamento per regione, id unici (insediamenti, eserciti e reggimenti condividono uno spazio di nomi), percorsi adiacenti e `0 ≤ progress < costo del primo tratto`, sequenza degli eventi crescente, coerenza dell'esito con i proprietari, override dentro `OVERRIDE_RANGE`, uomini per reggimento `1…MAX_MEN` e scorte `0…MAX_STOCK`.
- `STOCK_KEYS` = id delle risorse del Builder (`population` = uomini arruolabili). I cavalli oggi vengono dalle stalle e non da `resources`: la fonte la sceglie il ponte di #339.
- **Migrazioni:** `restore` applica `MIGRATIONS[n]` finché `version < VERSION`, poi valida. In v1 `MIGRATIONS` è vuoto; una versione sconosciuta o futura dà `null`. #336 introdurrà `VERSION 2` con `MIGRATIONS[1]` (assedio e ordini `siege`).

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
2. **Vitto** (ogni esercito, in ordine d'array): vedi sotto.
3. **Movimento**, in due passi perché l'esito **non dipenda dall'ordine** di `s.armies`:
   - *passo 1:* ogni esercito con un ordine aggiunge i suoi punti al progresso; quando il progresso copre il costo del tratto entra nella regione successiva (il resto passa al tratto dopo, quindi più tratti brevi in un giorno sono possibili). Un esercito che oggi non completa alcun tratto **tiene** la sua regione per tutta la fase;
   - *passo 2:* si applicano gli ingressi. A ogni ingresso: allarme d'invasione, poi arresto al contatto (solo contro eserciti ostili che tengono la regione), poi arrivo a destinazione (`movement-arrived`, il resto del progresso si perde);
   - infine un `encounter` per ogni regione contesa in cui oggi è entrato almeno un esercito.
4. Punti d'inserimento commentati nel codice: battaglie (#335) e assedi (#336).

Il movimento usa **punti interi**: costo per lega del terreno (pianura 10, bosco 15, colline 15, palude 20, montagne 25) e punti al giorno per classe di velocità (fanteria 40, cavalleria 80: i rapporti 1× / 2× di D-WORLD-SPEED-261115; la classe carri, 60 = 1,5×, è definita ma nessun ruolo la usa: convogli e messaggeri non sono simulati in v1). **Un esercito procede al passo del reggimento più lento.** Durante un tratto l'esercito resta contabilizzato nella regione di partenza: mangia lì, conta lì per gli scontri e per le invasioni. Un esercito con morale sotto `minMoraleToMarch` conserva l'ordine ma non avanza.

## Vitto, fame e logoramento

- Fabbisogno giornaliero: `ceil(Σ uomini × centesimi di cibo per uomo / 100)` (fanti 0,20, cavalieri 0,60).
- In una regione il cui insediamento è della propria fazione l'esercito mangia **prima dal granaio** (`stock.food`), poi dalle provviste, anche se è in marcia. Altrove mangia solo dalle provviste.
- Giorno nutrito: `hungryDays = 0` e morale +5 in terra propria (riposo) o +1 altrove, massimo 100.
- Giorno di fame: provviste a 0, `hungryDays + 1` (al primo giorno un solo evento `army-starving`), morale −10 (a 0 un evento `army-exhausted`). Ogni reggimento perde `uomini × 30 / 1000` uomini: la parte intera sempre, la frazione con probabilità pari al resto, estratta dall'RNG dello stato. I reggimenti a 0 spariscono; un esercito senza reggimenti è rimosso con `army-destroyed` (`cause:'hunger'`).
- Le provviste si ricaricano solo con il comando `resupply`, come in MARCH. Capacità = fabbisogno × 12 giorni.

## Allarme d'invasione

Un evento `region-invaded` per **invasione distinta**: quando un esercito entra in una regione il cui insediamento è di un'altra fazione, e quella fazione non aveva già eserciti nella regione all'inizio della fase di movimento né ha già dato l'allarme in quel giorno. Restare, rinforzare con un secondo esercito o rientrare nello stesso giorno non rinnova l'allarme; uscire e rientrare in un giorno successivo è una nuova invasione. Nessun campo d'invasione nello stato: l'allarme deriva dalle presenze.

L'allarme è emesso **subito** come evento di dominio. Il recapito al governante via messaggero (a cavallo o a piedi, D-MSG-FOOT-261115) **non è simulato**: semplificazione registrata in DECISIONS, **APERTO**. Testi italiani e filtro per il giocatore (`ownerFactionId === playerFactionId`) stanno nella vista #339.

## Contatto e stallo

Un esercito che entra in una regione **tenuta** da un esercito di un'altra fazione **si ferma** (ordine annullato, nessun `movement-arrived` anche se era la destinazione). Tiene la regione chi oggi non completa alcun tratto: un esercito fermo, esausto o ancora a metà di un tratto in uscita (durante un tratto resta contabilizzato nella regione di partenza). Gli eserciti che si muovono nello stesso giorno **non si fermano a vicenda**: se si incrociano sulla stessa strada o uno attraversa la regione che l'altro lascia, non si incontrano (semplificazione); se finiscono il giorno nella stessa regione, quella regione è contesa comunque.

Dopo il movimento è emesso un evento `encounter` per ogni regione contesa in cui quel giorno è entrato almeno un esercito, con **tutti** gli eserciti presenti in ordine di `s.armies`; uno stallo che prosegue non lo ripete. L'esito non dipende dall'ordine degli eserciti nell'array (un test lo verifica invertendolo). Fino a #335 gli eserciti restano **in stallo**, senza perdite, e possono andarsene con un nuovo ordine. Anche l'arruolamento può creare un esercito in una regione già contesa (senza `encounter`): fa fede `contested(s)`, che con `battleInput(s, regionId)` è l'ingresso dello scontro per #335 e #338.

## Vittoria e sconfitta

La vittoria si controlla a ogni cambio di proprietario: se una sola fazione possiede insediamenti, `outcome = {winnerFactionId, day}` ed evento `campaign-ended`. Il proprietario cambia **solo** con `transferSettlement` (conquista volontaria: un assalto vinto non cambia proprietario da solo). Gli eserciti dello sconfitto restano nello stato, inerti. `outcomeFor(s, factionId)` dà `'victory'` o `'defeat'` alla schermata finale di #339.

## CONFIG — un unico oggetto di bilanciamento (valori **provvisori**)

| Chiave | Valore | Significato | Per partita (intervallo) |
|---|---|---|---|
| `roles` | 6 ruoli | `combatKind`, uomini per reggimento (blocco CAMPAL), classe di velocità, cibo per uomo, costo | no |
| `speedPoints` | fanteria 40, carri 60, cavalleria 80 | punti di movimento al giorno (rapporti D-WORLD-SPEED vincolanti, scala APERTA; carri definiti ma non usati da nessun ruolo) | no |
| `terrain` | pianura 10, bosco 15, colline 15, palude 20, montagne 25 | costo per lega | no |
| `startMorale` | 100 | morale dei nuovi eserciti | sì (0…100) |
| `minMoraleToMarch` | 1 | morale minimo per marciare | sì (0…100) |
| `provisionDays` | 12 | giorni di provviste trasportabili | sì (1…365) |
| `hungerMoraleLoss` | 10 | morale perso per giorno di fame | sì (0…100) |
| `hungerLossPerMille` | 30 | uomini persi per mille, per reggimento e giorno di fame | sì (0…1000) |
| `fedMoraleGain` | 1 | morale recuperato in un giorno nutrito fuori casa | sì (0…100) |
| `restMoraleGain` | 5 | morale recuperato in un giorno nutrito in terra propria | sì (0…100) |
| `maxAdvanceDays` | 100 | giorni massimi per chiamata di `advance` | sì (1…1000) |
| `eventLimit` | 200 | eventi conservati nello stato | sì (1…10000) |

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
| `army-destroyed` | `armyId`, `factionId`, `regionId`, `cause` |
| `settlement-transferred` | `settlementId`, `regionId`, `from`, `to`, `cause` |
| `campaign-ended` | `winnerFactionId`, `loserFactionIds` |

Riservati, non emessi in v1: `battle-resolved`, `army-retreated` (#335); `raid-resolved`, `siege-started`, `assault-resolved`, `operation-withdrawn`, `fief-annexed` (#336, nomi di march.md).

## Determinismo

- Nessuna fonte esterna nel motore (ora di sistema, casualità globale, DOM, storage, timer): un test lo verifica sul sorgente e, durante 40 giorni simulati, sostituisce le funzioni globali di tempo e casualità con versioni che lanciano un errore.
- Unico RNG: `s.rng.state`. Si estrae **solo** per la frazione del logoramento da fame; marcia, arruolamento, rifornimento e allarmi non lo toccano.
- Solo interi, nello stato e nei calcoli. Ordine d'iterazione: quello degli array dello stato e di `STOCK_KEYS`; nessun ordinamento per lingua né iterazione su chiavi di oggetti per la logica. Il movimento non dipende dall'ordine di `s.armies` (due passi); da quell'ordine dipendono solo l'ordine degli eventi nello stesso giorno, l'`armyId` di un allarme dato da più eserciti insieme e quale esercito consuma per primo un'estrazione dell'RNG del logoramento o l'ultimo cibo di un granaio.
- `restore(serialize(s))` è identico a `s`, e gli stessi comandi sui due stati danno JSON identico a ogni passo. Stato + sequenza di `command()` + giorni di `advance` = la stessa partita, a parità di versione del codice.

## Seam per #335–#340

- **#335:** nuovo file `march/campaign-battle.js` con `resolveBattle({attacker, defender, terrain, seed}) → {winner, lossesByRegiment, finalMorale, retreat}` (i nomi italiani del PRD mappati 1:1). Il motore riceverà `advance(s, days, hooks)` con `hooks.resolveBattle` e una fase `battles` dopo il movimento che legge `contested`, costruisce l'ingresso con `battleInput` + `randomSeed(s)` e applica perdite, morale e ritirata. Forma di `finalMorale` e semantica di `retreat`: da decidere in #335.
- **#336:** `VERSION 2` con `MIGRATIONS[1]` (`settlement.siege`, ordini `siege`); verbi assedio, assalto (guarnigione come difensore via `resolveBattle`), annessione/saccheggio. L'annessione chiama `transfer(...)` ed emette `fief-annexed`; `assault-resolved` non cambia proprietario. `recruit` e `resupply` riceveranno il rifiuto `besieged`.
- **#337:** `opponentTurn(s, factionId) → cmd[]` in un file separato, solo con le query e gli eventi restituiti da `advance`; applica gli ordini con `command` (i rifiuti sono innocui); ogni casualità passa da `random(s)`.
- **#338:** `battleInput` fornisce `role` e `combatKind` (= `role`/`kind` dei GROUPS CAMPAL); livree con `ConquerCombatRules.configureFactions`; esito con la stessa firma di #335.
- **#339:** la vista legge lo stato (`x`, `y`, livree), invia `command`, filtra gli eventi, mostra l'esito con `outcomeFor`. Il ponte con l'insediamento sincronizza `settlement.stock` (stesse `STOCK_KEYS`) con un contratto esplicito; il motore non legge mai lo stato del Builder. Salvataggio separato provvisorio nella vista, chiave `conquer.campaign.v1`.
- **#340:** `serialize(s)` entra nel payload di #304; se `restore` dà `null` il chiamante conserva il salvataggio.

## Test e comandi

```
node qa/campaign-regression.cjs    # motore di campagna (questo documento)
node qa/march-regression.cjs       # skeleton MARCH invariato
node qa/ci-p1-regression.cjs       # inventario dei workflow
node qa/context-guard-regression.cjs
```

`qa/campaign-regression.cjs` copre: igiene del sorgente e caricamento UMD, CONFIG e `OVERRIDE_RANGE` congelate, rapporti di velocità, ruoli allineati a CAMPAL e ai profili di combattimento, parità dell'RNG con `ConquerUtil.rng`; nuova campagna, ogni codice di `validateDescriptor`, valori mancanti (scorte a 0, capitale), id generati che saltano quelli del descrittore, estremi di ogni override e proprietà «accettato da `validateDescriptor` ⇔ costruito da `newCampaign`» su 300 descrittori perturbati; costi delle tratte (arrotondati per eccesso), percorsi e parità di Dijkstra; arruolamento (successi, ogni rifiuto, mai in un esercito nemico); marcia, ETA, arrivo, resto del progresso, allarme per invasione distinta; granaio e provviste; morale da riposo e da vitto fuori casa; fame, esaurimento, logoramento e distruzione; effetto di ogni override (`startMorale`, `minMoraleToMarch`, `hungerMoraleLoss`, `fedMoraleGain`, `restMoraleGain`, `maxAdvanceDays`, `provisionDays`, `hungerLossPerMille`, `eventLimit`); payload completi degli eventi; contatto e stallo con `contested`/`battleInput` (morale corrente) e uno stub dell'interfaccia di #335 con il seme atteso; indipendenza del movimento dall'ordine degli eserciti (quattro duelli e 25 prove casuali con l'array invertito); vittoria e sconfitta; `serialize`/`restore` in sei punti della partita con continuazione identica e stati corrotti rifiutati (un caso per ramo di `validate`); fuzz di continuazione su 10 semi e campagne interlacciate. In CI gira nel workflow `campaign-regression.yml` e nella suite completa `qa/*-regression.cjs`.

## Limiti noti

- Gli eserciti che si muovono nello stesso giorno non si fermano a vicenda: si incrociano su una strada o attraversano una regione appena lasciata senza incontrarsi.
- In una regione senza insediamento il difensore di `contested` è la fazione dell'esercito più vecchio.
- Scorte statiche: nessuna produzione né rendita (arriveranno con il ponte #339 o una decisione successiva).
- Arruolamento istantaneo; le guarnigioni non mangiano e non combattono (dato per #336).
- `halt` fa perdere il progresso del tratto in corso.
- Esattamente 2 fazioni in v1.
- Carri (1,5×) definiti ma non usati: nessun convoglio in v1.
- Allarme emesso subito, senza messaggero simulato.
- Valori di bilanciamento non tarati.
- Balestrieri (`crossbowman`, profilo `crossbow`, scenario DEV «Balestre», #353) non sono ancora un ruolo di campagna: il test di allineamento confronta solo l'elenco `GROUPS` standard di CAMPAL.
