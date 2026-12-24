# Livello 3 — Decisioni, ipotesi e conflitti

## D-SIEGE-MOAT-261224 — Fossato, mantelletto e porta aperta nell'assalto (24/12/2026)

- **DECISO dal product owner (24/12/2026)**, tra le alternative proposte:
  - **Fossato:** ferma ariete e torri mobili finché gli uomini non lo hanno riempito con le fascine, sotto il tiro dei difensori (più uomini, più veloce; l'acqua richiede più tempo). Le scale passano a piedi, rallentate. Un ponte o un levatoio abbassato basta all'ariete. Scartati: fermare anche le scale; solo rallentare.
  - **Mantelletto:** copre dalle frecce chi gli sta dietro, arcieri e riempitori; non dai massi; può prendere fuoco. Scartati: coprire solo gli arcieri; lasciarlo senza effetto.
- **CONTRATTO** (`settlement-combat.js` «moats and mantlets», `settlement-crossings.js` `heavyObstacle`, `settlement-combat-rules.js` `MANTLET_COVER`). Valori provvisori, da bilanciare:
  - 8 uomini riempiono un fossato asciutto in 45 s, uno d'acqua in 72 s; al lavoro al massimo 9. Il passaggio è quello già esistente di `progressFilling` (resta nel fossato e nel salvataggio).
  - Finché il passaggio manca la macchina aspetta sulla riva esterna; poi almeno 2 uomini la spingono a 0,5 U/s. Impalcato richiesto all'ariete: 0,75 U.
  - A piedi: passo ×0,5 nel fossato asciutto, ×0,25 in acqua (`movementMultiplier`), anche per i difensori e per i reggimenti in formazione, che marciano al passo del più lento finché almeno un decimo degli uomini è nel fossato.
  - Mantelletto: copertura dell'80% dai tiri entro 60° dal fronte, per chi sta entro 0,5 U di lato e 1,6 U dietro. Lo portano da soli almeno 4 arcieri fermi davanti a una porta chiusa (a 9 U) e gli assalti con almeno 8 uomini fermi a un fossato; dopo il riempimento si sposta di lato. Un masso lo rompe, un dardo toglie un quarto.
  - Esercito del giocatore (`/assedio/`, D-ATTACK-261117): stesse regole. Con il pulsante «Mantelletto» del pannello (richiesto dal PO il 24/12) lo portano gli uomini selezionati, altrimenti gli arcieri senza macchina più vicini; da soli lo portano gli arcieri in assalto libero, mai quelli in «tieni posizione»; se restano solo arcieri e c'è una scala o una torre, vanno su.
  - Porta aperta: l'ariete non la batte, gli uomini entrano. Una porta chiusa davanti a chi arriva lo ferma. Chi aspetta alla porta prende il posto dei caduti all'ariete.
- **NON DECISO:** macchine costruite al campo e spinte fino alle mura; mantelletto con balista.


## D-UI-SMALTI-261224 — Interfaccia «Smalti»: dal titolo al gioco (24/12/2026)

- **RICHIESTA del product owner (23–24/12/2026):** interfaccia completa «da t0 appena apro il sito», anche passando da Steam; unire l'ingresso al restyle in gioco; «una schermata di selezione del tipo di partita»; poi «commit push e poi si parte: portalo nel gioco vero».
- **Riferimento visivo:** [docs/mockups/smalti-completo.html](../mockups/smalti-completo.html), file unico da aprire nel browser. È un mockup: numeri, mondi online e scontro sono di esempio.
- **DECISO dal product owner (24/12/2026):**
  - il bordo del muro in basso segue lo stile dei merli del feudo (`State.policies.crenelStyle`), con i merli piatti come predefinito;
  - lo stemma in alto a sinistra apre il **menu**, non l'araldica;
  - due palette distinte: **Difendi** (icona della torre) ed **Esercito** (icona dell'elmo).
- **SCELTE DELL'AGENTE, DA CONFERMARE:** l'araldica diventa la voce «Stemma» del menu; niente pulsante «Menu» nella barra; il tipo di partita si sceglie dopo «Nuova partita» e «Continua» lo salta; nel gioco Smalti si attiva con `?ui=3` e l'interfaccia classica resta quella predefinita finché non è completa.
  - ingresso (24/12): al primo rilascio si vedono solo Villaggio e Battaglia; ogni partita ha il suo posto e il villaggio di sempre non cambia chiave; aprire un'altra partita ricarica la pagina, perché `generateNewMap` non azzera tutto (politiche, incendi, convogli); la terra si sceglie su un modellino dei dati veri, non sulla scena completa, che su certe colline è lenta.
- **APERTO:**
  - lingua: WEB-D02 vuole il sito in inglese, Smalti è in italiano;
  - mostrare anche Campagna e Multigiocatore «in arrivo» (WEBSITE-SRS §2 vieta di promettere funzioni solo progettate);
  - la battaglia per l'ospite senza account: WEB-D05 prevede solo il villaggio;
  - l'ingresso della bozza PR #292 (`gamesite`): di là sono stati ripresi i posti separati e la partenza di giorno, non il codice. Resta da decidere se ridurre la bozza a sito e newsletter.

## D-LOT-MERGE-261224 — Fusione di due lotti adiacenti e recupero della terra di risulta (24/12/2026)

- **RICHIESTA del product owner (24/12/2026):** «una dinamica precisa: se ci sono le caratteristiche (che definiamo assieme) per cui 2 lotti adiacenti si possono fondere e anche riempire spazi residuali che prima erano di risulta». Condizioni proposte e approvate lo stesso giorno («Sì, procedi»).
- **DECISO — quando:**
  - la fusione parte **da sola**, dopo **tre impulsi di crescita** che hanno cercato e non trovato posto per una casa nuova;
  - valgono le condizioni di una casa nuova (`ConquerMigration.welcome` del ceto: cibo, felicità, nessun pericolo);
  - un cantiere di fusione alla volta.
- **DECISO — quali lotti:**
  - stessa strada principale e almeno **4U** di confine in comune;
  - due case dello **stesso ceto, da L1 a L3**, abitate, integre, senza famiglie in viaggio;
  - le case **piazzate a mano** seguono le stesse regole delle altre (product owner, 24/12/2026, in un secondo momento: «anche le case manulamente posizionate seguono le stesse regole»), con lo stesso cantiere privato;
  - i **nobili** (L4) non dividono una schiera, ma non sono esclusi dall'espansione: «comprano sfrattano e possibilmente si espandono il più possibile» (stesso giorno). Acquisto e sfratto appartengono all'auto-upgrade delle case (`feature/house-density`); qui c'è solo la geometria del lotto che si allarga (`annex`);
  - non entrambe con una bottega, un incarico o un lavorante assunto; se ne ha una sola, quella casa conserva il suo id (lo stesso per un gregge o una barca);
  - due famiglie si uniscono **una volta sola**; una famiglia sola può allargarsi più volte.
- **DECISO — la forma:** il lotto unito è convesso e non tocca altri lotti, strade o edifici. **Terra di risulta** è la terra libera ed edificabile a contatto, dove una casa nuova non entra: al massimo **2U** in profondità, mai campi, acqua, bosco o pendii ripidi. Un varco lungo la strada largo almeno un lotto (2U) resta a una casa nuova.
- **DECISO — cosa diventa:** una **casa a schiera** con due abitazioni, orto o cortile dietro. Le due famiglie restano: nessun cambio di ceto, nessuno sfratto, nessun abitante in più.
- **DECISO — cantiere:** dura quanto una casa nuova, non costa nulla al tesoro, le famiglie restano nel conto e al lavoro. Annullabile durante i lavori (tornano entrambe le case e il villaggio non ripropone quella coppia), poi definitivo.
- **DECISO — il signore:** un suo edificio sulla fascia di risulta la fa arretrare e la casa resta. Sul resto del lotto vale la regola di sempre: la casa sgombera.
- **SUPERA** il punto «preservare i confini Voronoi» di [URBAN-HEATMAP-SKELETON](../URBAN-HEATMAP-SKELETON.md) (D-URB-HEAT-261112) solo per i lotti che si uniscono o si allargano. I confini dei **vicini** non si spostano: il catasto conserva i centri originali.
- **CONTRATTO:**
  - `house.mergedLot = {version, families, sites:[le case di prima, due o più: id, x, y, w, h, angle], row?:{w:[sinistra,destra],h}}`. Schiera: `families:2`, `row`, `householdResidents` = somma dei residenti. Lotto allargato di una famiglia: `families:1`, senza `row`, la casa del proprietario resta dov'è.
  - `ConquerLotMerge.familiesOf(casa)` è l'unico punto che dice per quante famiglie è una casa.
  - `ConquerLotMerge.annex(proprietario, vicino)` → `{ok, lot, area, gain, mergedLot}` oppure `{ok:false, reason}`: stesse regole di forma, confine comune di 4U e terra di risulta, per ogni ceto e più volte. Non cambia nulla: salvare `mergedLot`, togliere l'altra casa, cantiere e sfratto spettano a chi chiama. Nessuno la usa ancora in partita.
  - Salvati con la struttura; dati rovinati tornano a una casa normale (`ConquerLotMerge.normalize`).
  - `construction.upgrade = {before, merge:true, absorbed}` durante i lavori; `houseInhabited(s)` dice se una casa in cantiere è abitata.
  - `lot.core` = lotto senza la fascia di risulta (quello che vale contro gli edifici del signore), `lot.points` = lotto intero.
  - `mergedLot.herds = 2` quando entrambe le famiglie avevano un gregge: due pastori.
  - `State.village.houseMisses` (impulsi senza posto) e `State.village.refusedMerges` (coppie annullate).
  - Cambio di livello di una schiera: due famiglie traslocano e ne arrivano due del ceto nuovo, insieme.
- **PROVVISORIO:** 3 impulsi, 4U, 2U.
- **NON DECISO:** una terza famiglia nella schiera (D1–D3 di D-URB-HEAT-261112), il comando del giocatore, le regole generali di auto-upgrade delle case.
- **CODICE:** `src/settlement-lot-merge.js`, `src/settlement-urban.js` (`urbanMergedLotFor`), `houseRow` in `src/settlement-core.js`; branch `feature/lot-merge`, non in main. Test `qa/lot-merge-regression.cjs`.

## D-ATTACK-261117 — Assedio al contrario (17/11/2026)

- **DECISO (product owner, 17/11/2026):** scenario in cui il giocatore arriva in un territorio nemico (per ora IA) e lo assedia. Scelte: pagina `/assedio/` collegata a MARCH; **comando diretto RTS** dell'esercito; castello **Portoreale** (`layouts/TEST.json`); **solo assalto** in questa iterazione (niente blocco, fame o resa).
- **CONTRATTO TECNICO:** nessun secondo motore. Gli assedianti sono il lato `enemy` di `ConquerCombat` con fazione `player_army` e stance (`hold`, `assault`, `free`); la guarnigione è il lato `units`, guidata dall'IA. Tutto è dietro `window.__CONQUER_ATTACK_MODE__`; fuori dalla pagina il motore cambia solo nel posto d'attesa davanti a una porta chiusa (24/12: dal lato dell'uomo, vedi STATUS). Il castello vive in uno slot `conquer.assedio.schema2.<feudo>`, mai nel salvataggio del Builder né nel cloud.
- **CONTRATTO CON MARCH:** l'esito `{fief, result: victory|defeat|withdrawn, survivors, start, garrisonLeft}` passa da `localStorage['conquer.march.assaultOutcome']`; la vittoria apre la breccia ma **non annette** (la conquista resta un comando separato, come da `docs/march.md`). Il bottone di TEST di MARCH resta per lo sviluppo.
- **APERTO:** castello diverso per feudo, bilanciamento, difese IA più ricche (sortite, rinforzo alla porta), integrazione con la campagna P2 (`march/campaign-engine.js`, D-CAMPAIGN-SIEGE-261222): lì l'assedio è astratto (blocco, fame, resa, assalto automatico), qui l'assalto si gioca a mano e oggi parla solo con lo skeleton MARCH V0. Nessuno dei due sostituisce l'altro.

## D-WEATHER-FX-261223 — Meteo con effetti di gioco: cantieri, movimento, combattimento e abitanti (23/12/2026)

- **DECISO dal product owner (23/12/2026):** sulle cinque proposte di effetti reali del meteo: «1 si, 2 no, 3 si assolutamente, 4 no, 5 si soprattutto».
  - **SÌ — Cantieri e lavoro all'aperto:** moltiplicatori meteo × tipo di lavoro (muratura, scavi, tetti/quota); i lavori al coperto non vengono toccati; il pannello del cantiere mostra causa e peso del rallentamento e la data di fine ricalcolata (nota vocale del backlog).
  - **SÌ, assolutamente — Movimento e logistica:** fango sulle strade sterrate con la pioggia (le lastricate resistono), neve che rallenta di più i carri pesanti, barche in porto con temporale/vento forte, piccioni fermi con nebbia/temporale. Sono i modificatori di tratta lasciati aperti in D-CARGO-261221.
  - **SÌ, soprattutto — Combattimento e abitanti:** la nebbia riduce visibilità e gittata e permette agguati, la pioggia riduce il tiro e il fuoco, il vento spinge gli incendi (S-17); freddo senza legna porta malattie e calo d'umore, feste rimandate con la pioggia, meno visitatori/arrivi in inverno.
  - **NO:** previsioni del meteo nel calendario; effetti sull'economia stagionale (raccolti, siccità, pesca, mulini, consumo di legna).
- **DECISO (23/12/2026), fango:** per ora **tutte le strade sono sterrate** (niente lastricato); fango e neve rallentano **carri e convogli** e **truppe in marcia**, non abitanti a piedi né migranti/visitatori. Pioggia ×0,8, temporale ×0,7, neve ×0,85 (portatori, muli, fanteria) e ×0,65 (carri, carrozze, cavalleria). Il convoglio prende il meteo del giorno di partenza; la carica non rallenta.
- **VINCOLO:** penalità moderate, nessun blocco totale oltre un giorno; il clima non deve rendere impossibile la progressione.
- **NON DECISO:** tutti i valori; l'intensità del meteo (pioggia intensa, gelo); ordine di implementazione.
- **CODICE:** su branch: battaglia (PR 375), fango e neve (PR 376). Cantieri e abitanti: nessuno.

## D-FIELD-ART-261222 — Artiglieria campale: massi che schiacciano e buttano a terra, dardi che trafiggono, fuoco, serventi al lavoro (22/12/2026)

- **Regola di bersaglio in difesa** (PO 23/12/2026, «le macchine d'assedio in difesa cercano per primi invece proprio i macchinari d'assedio come regola di targeting»): le macchine del regno (sulle torri o in campo) scelgono prima una macchina d'assedio nemica a tiro e in vista (trabucco 4, torre d'assalto, ariete, macchina da campo 3, scala 1; a parità la più vicina), poi i reggimenti, poi gli uomini fuori dai reggimenti. Un colpo rompe il legname (`WRECK`, provvisorio: masso 0,25 ariete, 0,5 ariete leggero, 0,2 torre, 1 scala; dardo 0,06 / 0,15 / 0,05 / 0,5); a 1 la macchina è persa (`ConquerCombat.hitStorm`, come una bruciata); l'incendiario la incendia. I serventi dei trabucchi muoiono sotto i colpi (`crewHit`).
- **Valori condivisi** (PO 23/12/2026, «va però definita bene la gittata delle macchine d'assedio il fire rate e la velocità di rotazione e di mira ... altre sessioni stanno già modificando quei valori ... non sovrascriviamo»): questo modulo legge la gittata massima da `ConquerSiegeEngines3D.RANGE` e la ricarica del trabucco da `ConquerTrebuchets.RELOAD_S`, senza copiarle né cambiarle; i suoi valori propri (gittata minima, periodo di mangano e balista, rotazione, mira) sono provvisori finché le sessioni che definiscono quei valori non li fissano.
- **Scenario ASSEDIO** (PO 23/12/2026, «allora nello scenario mettiamo i muri h1»; scelto di modificare lo scenario dell'altra sessione invece di farne un altro): cortine esterne H1, torri esterne T2 armate.
- **Il trabucco supera la balista su torre H3** (PO 23/12/2026, «il trabucco dovrebbe avere una gittata maggiore di una balista su torre h3 in modo da essere una seria minaccia per le mura in un bombardamento di logoramento»): gittata del trabucco = max(gittata del modello, portata della balista dal ponte di una torre di livello 3 + 4 U). Regola di relazione: vale con qualunque gittata della balista o altezza della torre fissata altrove.

- **DECISO dal product owner (22/12/2026):** «artiglieria: mangani, trabucchi, baliste, vorrei vederle in game se funzionano in campal»; «sarebbe figo se la caduta dei massi spiaccicasse la gente o facesse una sorta di piccola esplosione che butta a terra e fa nuvole di polvere»; «che le baliste trafiggano e buttino a terra»; «mancano le animazioni dei serventi che caricano i proiettili»; «proiettili incendiari».
- **CONTRATTO** (`settlement-field-artillery.js`, `settlement-combat-rules.js` `blast`/`pierce`/`burn`, `formation-core.js` `knockDown`). Valori provvisori, da bilanciare:
  - **Macchine:** mangano (gittata 5–16 U, un tiro ogni 11 s, 3 serventi), trabucco (8–28 U, 18 s, 4 serventi), balista (2–22 U, 8 s, 3 serventi). Mirano al reggimento nemico più vicino visto dal proprio schieramento (stesse linee di vista degli arcieri), anticipando la sua marcia; errore di tiro in proporzione alla distanza. Meno serventi, ricarica più lenta; nessuno, nessun tiro.
  - **Masso:** morto chi è entro 0,28 U dal punto (0,36 il trabucco: in un blocco fitto, in media 1–2 uomini e 2–3), schiacciato; entro 0,85 U (1 il trabucco) un dado per uomo: ferito se dado + forza ≥ 5 + armatura; i vivi vanno a terra 1,8–3,2 s, sbalzati lontano dal punto; il cavallo di un cavaliere muore con il 35%; ogni reggimento colpito perde 0,03 di morale (0,05 il trabucco).
  - **Dardo:** vola dritto, trapassa al massimo 3 uomini in fila: colpisce con dado + 3 ≥ 6 + armatura − 3; 12 punti ferita, ×0,6 per ogni uomo già trapassato; chi non muore lo ferma e va a terra.
  - **Fuoco:** fuoco a terra di 1,1 U per 10 s (mangano), 1,4 U per 12 s (trabucco), 0,55 U per 6 s (dardo); chi ci sta dentro perde 1 punto ferita con il 20% al secondo, il reggimento 0,008 di morale al secondo.
  - **Tiro trattenuto:** nessun tiro a parabola se un amico è entro il raggio del colpo + 0,6 U + 0,8 U per ogni secondo di volo dal punto mirato (ricontrollato allo sgancio: altrimenti il punto mirato prima, o niente tiro); nessun dardo con un amico nella sua linea.
  - **Serventi:** unità di combattimento vere (frecce, mischia, morte), mosse e disegnate dal modulo mentre lavorano; ingaggiati, a terra, in fuga o morenti tornano al renderer del combattimento.
  - **Torri** («verifichiamo adesso il comportamento di mangani e baliste posizionate sulle torri»; arco allargato in assedio, «adesso rivediamo il comportamento in assedio»): l'arma montata sul ponte (variante `topWeapon`) è una macchina del regno: gittata + 1 U per U d'altezza sul bersaglio, arco di ±135° dal lato esterno (tiro d'infilata lungo le cortine, mai dentro il castello), balista non sotto 1,1 × l'altezza, due serventi sul ponte che vedono come una vedetta a quell'altezza; senza reggimenti nemici tira agli uomini fuori dai reggimenti (mangano: il gruppo più fitto; balista: il più vicino). Munizioni: pietra e dardo.
  - **Controbatteria:** mangani e baliste del regno tirano anche ai trabucchi d'assedio nemici; un masso nel raggio o un dardo che li attraversa uccide serventi (`ConquerTrebuchets.crewHit`); senza serventi il trabucco si ferma.
  - **Serventi nel mondo 3D** («occhio all'occlusion dei serventi ... usa i capsuloidi come tutto il resto»): figure World3D con la profondità del capsuloide da persona, come soldati e lavoratori; mai disegnati in 2D sopra la scena 3D.

## D-LOCAL-AREA-261125 — Mappe locali esagonali raddoppiate: 40000 U² (25/11/2026)

- **DECISO dal product owner (25/11/2026):** «se raddoppiamo le dimensioni delle mappe locali (area 4x)? mi sembrano piccole» · «il problema dunque è la generazione delle strade maestre … ma il raddoppio è possibile». L'area edificabile delle mappe locali **esagonali** (aperte dalla mappa regionale) passa da 10000 a **40000 U²** (lato 200 invece di 100). Restano invariati l'omogeneizzazione (stessa area per ogni territorio, verificata alla generazione), il bordo esterno a offset 50U e il divieto di bordo quadrato. Il canvas minimo `HEX_WORLD` passa da 240 a 360U.
- **SUPERA** il punto «area interna sempre 10000 U²» di D-LOCAL-HEX-261117 (che resta valido per tutto il resto).
- **NON cambia:** le mappe quadrate classiche (partita normale, demo per bioma): tela 200U e zona 100×100, perché raddoppiarle sposterebbe il centro di ogni salvataggio. Da decidere a parte se estenderle.
- **Prerequisito tecnico risolto nello stesso branch:** la ricerca delle strade maestre (A*) ricostruiva la chiave della costa a ogni punto testato; ora le stesse strade si calcolano in una frazione del tempo (vedi STATUS).
- **STATO:** implementato su `3dworldvoronoi` (base PR #281 + token regionali), non in main. ROADMAP invariata.

## D-LOCAL-HEX-261117 — Mappa locale ereditata dal territorio esagonale (17/11/2026)

- **DECISO dal product owner:** la mappa locale eredita il contorno del territorio regionale; la zona edificabile ha la forma della cella e il bordo esterno è un offset di 50U. La griglia regionale è esagonale: i biomi dell'anello vengono dai vicini **fisici** (di norma 6), e strade e rotte marine vanno ripensate su questa base.
- **CONTRATTO TECNICO:** `ConquerLocalShape.create(shape)` → `build`, `outer`, `sectors`, `runs`, `weights(p,centro)`, `inBuild`, `inWorld`, `runSample(id,t)`. I bordi stradali esagonali si chiamano `hex:<macroId>`; `edgeSample` li risolve. Senza `shape` vale il modello quadrato.
- **DECISO dal product owner (17/11/2026), area superata il 25/11 da D-LOCAL-AREA-261125 (40000 U²):** l'area interna è **sempre 10000 U²** indipendentemente dalla forma regionale: alla generazione si verifica e, se serve, si scala il perimetro; il fattore di omogeneizzazione viene salvato. Il bordo esterno resta l'offset di 50U, **non** un bordo quadrato. Il canvas quadrato interno al codice (`WORLD`) parte da 240U e si allarga se il bordo non ci sta; le mappe quadrate classiche restano a 200U.
- **STATO:** implementato su `feature/local-hex-shape`, non in main.

## D-REPLAY-261223 — Registrazione e replay della partita: si registra lo stato, non i comandi (23/12/2026)

- **RICHIESTA del product owner (23/12/2026):** «possiamo creare un motore di registrazione della partita, ad esempio age of empires ce l'ha», «con la modalità camera libera sarebbe figo», «con la possibilità di vedere solo giocatore A, solo giocatore B, spegnere la nebbia di guerra e vedere liberamente tutto»; poi «ora il motore di registrazione partita».
- **DECISO (architettura):** si registra lo **stato**, non i comandi.
  - Il gioco non è deterministico (`Math.random`, timer su `performance.now`, passi di simulazione variabili): rigiocare i comandi non riprodurrebbe la partita.
  - Scartato il lockstep alla Age of Empires, che richiederebbe una simulazione deterministica.
- **CONTRATTO** (`src/match-replay.js`, `ConquerReplay`):
  - **Base:** il salvataggio locale all'inizio (`localSavePayload()`, lo stesso testo di `saveLocal`), più la camera e le impostazioni di sessione che il salvataggio non tiene (luce, meteo, stagione). Il visore rimette il paesaggio della base: il caricamento rigenera quello che giudica incompleto (il campo piatto di uno scenario).
  - **Campioni:** uno ogni 0,25 s di **tempo di gioco**, con:
    - le posizioni, in Float32 base64;
    - i campi cambiati di ogni uomo, tutti i campi ogni 20 campioni (punto di ripresa, 5 s);
    - il roster;
    - una foto della topologia quando cambiano mura e torri, e i danni delle strutture;
    - il fuoco senza scintille, le macchine d'assalto e i trabucchi;
    - i civili in fuga;
    - le frecce, le pietre, i lampi di mischia e i segni del sangue nuovi.
  - **Eventi di animazione** (colpo, ferita, caduta, atterramento, disarcionamento), registrati sull'orologio delle animazioni.
  - **Archivio** in IndexedDB (`conquer-replays`), compresso in gzip. Esportazione e importazione come file `.conquer-replay` (pannello DEV, gruppo Replay).
  - **Visore** `index.html?replay=<id>` (nuova scheda):
    - ha uno **slot di salvataggio proprio** (`conquer.replay.sandbox`) e non salva mai, né in locale né sul cloud;
    - non simula nulla (ramo replay di `simulationFrame`): scrive l'istante registrato negli oggetti vivi che i renderer già disegnano, con le posizioni interpolate tra due campioni;
    - gli uomini restano gli stessi oggetti finché si va avanti, così lo stato di animazione legato a ogni oggetto resta valido. Un salto indietro, o molto avanti, li ricostruisce dal punto di ripresa;
    - `State.clock.speed` vale la velocità di riproduzione: le andature che si animano «solo a gioco in corso» si muovono.
  - **Camera libera:** quella del gioco, che parte dall'inquadratura della registrazione.
  - **Punti di vista:**
    - **Tutto:** nessuna nebbia, tutte le figure.
    - **Difensore:** la nebbia del gioco.
    - **Attaccante:** vedono gli ostili; i difensori compaiono solo dove un ostile li vede.
- **PROVVISORIO:** passo di 0,25 s, punto di ripresa ogni 5 s, registrazione avviata solo dal pannello DEV.
- **NON DECISO:**
  - registrazione automatica di ogni battaglia;
  - condivisione dei replay (oggi solo il file);
  - un punto di vista per ciascuna di più di due fazioni;
  - le animazioni che dipendono dall'orologio reale (polvere e caduta dei crolli, girata dei civili) non seguono la velocità di riproduzione.
- **CODICE:** `feature/match-replay` (PR #377).

## D-CAMPAIGN-VIEW-261224 — Vista della campagna e ponte con l'insediamento (24/12/2026)

- **Già nel PRD #333 e nell'issue #339 (nessuna decisione nuova del product owner):** una pagina dove il giocatore gioca il ciclo strategico contro l'avversario di #337, combatte le campali nel gioco vero e sincronizza le scorte con l'insediamento tramite un contratto esplicito; il motore non legge mai lo stato del Builder. Il salvataggio vero è #340.
- **PROPOSTA TECNICA #339, da confermare:**
  1. **Ingresso:** link «Campagna» nell'intestazione del gioco, quindi solo nell'interfaccia classica: con `?ui=2` l'intestazione è nascosta.
  2. **Capitale:** l'insediamento della campagna è una **copia** di quello del giocatore e fa da capitale (Roccalta). Il salvataggio abituale non cambia mai.
  3. **Scambio:** lo sceglie il giocatore quando esce dalla visita, 1:1; cibo, legno e oro nei due versi, gli uomini solo verso la campagna; può mandare anche le scorte che aveva già. Un villaggio fondato durante la campagna tiene sempre le sue scorte di fondazione.
  4. **Tempo:** un giorno di campagna chiuso = un giorno d'insediamento; nessun giorno sotto assedio.
  5. **Uomini:** sono i soldati liberi della Caserma e non tornano.
  6. **Porte chiuse:** nella capitale assediata o persa non si entra.
  7. **Nessuna nebbia di guerra,** né sulla mappa né in battaglia; di una marcia nemica si vede solo la prossima regione.
  8. **Terreno e meteo** non contano in CAMPAL; il meteo della battaglia è sempre neutro.
  9. **«Abbandona la campagna»** è l'unica uscita dalle partite che non finiscono.
  10. **Partenza e difficoltà** invariate; in battaglia la velocità 100× è nascosta.
- **Scelte di architettura, stessa proposta:** il gioco gira in una cornice (iframe della stessa origine) nuova a ogni ingresso, invece di salvare e ripristinare la sessione; `src/campaign-mode.js` sostituisce `localStorage` con una vista che copia alla scrittura, così la protezione dei salvataggi sta in un punto solo; la partita vive in `sessionStorage`, quindi finisce con la scheda; gli assalti li decide sempre l'automatico.
- **APERTO (product owner):** le undici domande sono in CAMPAIGN-06 di [BACKLOG](BACKLOG.md).
- **STATO:** codice sulla branch `feature/campaign-view`, PR #385 non unita (24/12/2026). Specifica: [docs/campaign.md](../campaign.md), sezione «Vista e ponte (P2-f, #339)».

## D-CAMPAIGN-CAMPAL-261223 — Battaglia CAMPAL come risolutore di campagna (23/12/2026)

- **Già nel PRD #333 e nell'issue #338 (nessuna decisione nuova del product owner):** un'unica interfaccia di risoluzione con due implementazioni intercambiabili; quella CAMPAL costruisce lo scenario per Formation Engine e Battle AI dagli eserciti di campagna, lo esegue senza interfaccia e traduce lo stato finale nell'esito standard. Criteri d'accettazione: gira in Node con seme fissato; stessa suite di scenari di #335; superstiti e morale tornano sulla mappa.
- **PROPOSTA TECNICA #338, da confermare:**
  - **File e nome:** `march/campaign-campal.js`, `ConquerCampaignCampal = {TUNING, buildScene, startBattle, headlessHost, resolver}`. Motore di campagna, suite condivisa e tutto `src/` invariati.
  - **Fine della battaglia:** è battuto chi ha nei ranghi al massimo il 50% degli uomini di partenza **e** una quota minore del nemico; poi va tutto in rotta e la cavalleria del vincitore insegue per 10 s. Nella battaglia locale invece si combatte fino all'annientamento, perché i reggimenti in rotta si riprendono: nessuno sconfitto tornerebbe a casa (user story 16).
  - **Pareggio** dopo 300 s (notte) o se nei ranghi non resta nessuno: nessuno si muove, si ricombatte il giorno dopo.
  - **Perdite:** solo i morti. Fuggiti, feriti e disarcionati tornano al reggimento.
  - **Blocchi per ruolo, non per reggimento:** gli uomini di un lato si mettono insieme per ruolo e si dividono in blocchi di al massimo 24 (12 cavalieri); un ruolo con meno di 8 uomini si unisce a quello vicino della stessa specie. Nel motore di formazione urto, morale e rotta sono del blocco: con un blocco per reggimento un esercito logorato in tanti reggimenti minimi batteva il doppio dei suoi uomini (60 fanti in 20 reggimenti contro 120 in 6: 12 su 12; ora 0). In campo, quindi, un reggimento della campagna può essere diviso o stare con un altro.
  - **Morale:** all'inizio `(50 + morale/2)/100` sul **reggimento in campo** (il blocco; la media, se ha uomini di due eserciti), che è anche il suo massimo; alla fine la scala e le costanti dell'automatico, contando chi è morto o era in fuga alla decisione. Non passa dal `brain` dei soldati (morale unico per reggimento, D-REG-MORALE-261216) e quello del motore di formazione non si esporta.
  - **Ruoli:** leve, fanti e uomini d'arme hanno lo stesso profilo nelle regole, e così arcieri e arcieri di leva; li distinguono i **valori di partenza** della figura: armatura 0 / 1 / 2, e vita 4 agli arcieri di leva contro 6. Le regole di combattimento non cambiano.
  - **Chi tiene la regione** resta sulla difensiva finché ha fanteria in linea; tutti gli altri attaccano.
  - **Grandezza:** una figura per uomo fino a 1000 in tutto, poi un campione con lo stesso fattore sui due lati; oltre 160 reggimenti la battaglia è rifiutata. Con meno figure la battaglia da 390 contro 390 cambia vincitore (su 6 semi: 6 volte con 300 figure, 3 con 500, 1 con 600).
  - **Rifiuti:** gli assalti (`settlementId`, `fortificationPct`) e gli ingressi non validi tornano `undefined`: decide l'automatico. Un errore interno lancia, non passa all'automatico.
  - **Passo 0,1 s e corredo privato:** script di combattimento caricati senza modifiche, con dadi propri e un corredo nuovo per battaglia.
  - **Contratto con il gioco:** l'ospite senza pagina ricopia una parte di `ConquerCombat.tick`; il test di equivalenza confronta ogni uomo a ogni secondo con la sessione vera, e fallisce se il tick cambia.
- **APERTO (product owner):**
  - la cavalleria così forte è accettabile? In CAMPAL un solo cavaliere batte quasi sempre 20 uomini a piedi di qualunque specie: 80 leve 20 volte su 20, 20 uomini d'arme 20, 20 arcieri 18, e anche 30 fanti 18 (automatico: sempre 0). E 2 o 3 cavalieri possono perdere contro uno solo (12 e 4 volte su 20), perché il blocco va in rotta tutto insieme;
  - gli arcieri così forti sono accettabili? 45 arcieri battono 45 fanti 20 volte su 20, anche in pianura (automatico: alla pari su terreno neutro);
  - il terreno deve contare? Oggi in CAMPAL palude, bosco e colline non esistono: 20 cavalieri battono 80 leve anche in palude (automatico: mai);
  - il pareggio al calare della notte è giusto?
  - il vantaggio di chi tiene la regione è giusto? Con un'oste per lato vince 20 volte su 20 (automatico: 12), ma dipende dalla grandezza: con tre osti per lato vince sempre l'attaccante, come nella battaglia vera da 390 contro 390 (6 semi su 6).
- **STATO:** codice in `main` (PR #370, 23/12/2026). Specifica e misure: [docs/campaign.md](../campaign.md), sezione «Battaglia CAMPAL (P2-e, #338)».

## D-CAMPAIGN-OPPONENT-261223 — Avversario scriptato minimo della campagna (23/12/2026)

- **Già nel PRD #333 e nell'issue #337 (nessuna decisione nuova del product owner):** funzione pura `turnoAvversario(stato) → ordini`; recluta se può, difende gli insediamenti minacciati, attacca la regione nemica adiacente più debole, assedia; **non è WORLD-07**. Criteri d'accettazione: difende un insediamento minacciato; una partita interamente simulata finisce con un vincitore entro N giorni.
- **PROPOSTA TECNICA #337, da confermare:**
  - **File e nome:** `march/campaign-opponent.js`, separato dal motore, `ConquerCampaignOpponent = {opponentTurn(s, factionId), TUNING}`. Motore, scenari e stato invariati (`VERSION` resta 2).
  - **Pianifica su una copia** dello stato con i comandi del motore e restituisce solo gli ordini accettati: nessun ordine rifiutato se applicati subito.
  - **Niente `s.rng`:** estrarne muterebbe lo stato. Le probabilità usano `resolveBattle` su semi locali costanti. **SUPERA** la nota del seam di #334 «ogni casualità passa da `random(s)`».
  - **Nessuna memoria:** bastano gli ordini di marcia e d'assedio già nello stato.
  - **Bersaglio:** prima una capitale che può prendere d'assalto, poi l'insediamento nemico **raggiungibile** più debole (nessun altro insediamento o esercito nemico sul percorso), non solo quello adiacente: **deviazione dal testo** di PRD e issue, che dicono «la regione nemica adiacente più debole». Attacca solo la colonna principale.
  - **Difesa:** gli eserciti fermi in terra propria vanno a ogni minaccia; una marcia fra insediamenti propri è richiamata solo da uno assediato o già invaso; da terra nemica, e da una marcia verso di essa, si torna solo per un insediamento assediato, non per una semplice incursione. Un assedio che sta per finire, per assalto o con il granaio nemico vuoto, non si lascia. Soccorso e difensori contano insieme solo se combattono la stessa battaglia.
  - **Terra contesa:** davanti a un esercito nemico in terra nemica si resta e si combatte se si vince almeno 50 volte su 100; prima bastava un pugno di reclute per far andare via l'avversario, e la partita non finiva.
  - **Attesa limitata:** una colonna con 20 reggimenti non aspetta più reclute (`musterRegiments`), così anche con molte scorte il primo attacco arriva entro il giorno 20.
  - **Marce ordinate oggi** dal nemico (progresso 0): non note. Per il resto informazione completa.
  - **Numeri** in `TUNING`, nel file dell'avversario e non in `CONFIG`: descrivono il suo comportamento, non le regole del gioco.
  - **Protocollo dell'ospite (#339):** una volta al giorno, dopo gli ordini del giocatore; ordini applicati subito, poi `advance` di un giorno.
  - **N = 120 giorni** nella regressione (partita più lunga misurata sui semi della suite: 88).
- **APERTO:** come finisce una partita quando le due parti sono sfinite (pareggio, resa di una fazione o produzione); ritmo di mobilitazione (oggi un reggimento al giorno per insediamento in pace, attesa fino a 20 reggimenti) e livelli di difficoltà; nebbia di guerra per l'avversario; taratura su una seconda mappa.
- **STATO:** codice in `main` (PR #366, 23/12/2026). Specifica: [docs/campaign.md](../campaign.md), sezione «Avversario scriptato (P2-d, #337)».


## D-CAMPAIGN-SIEGE-261222 — Assedio di campagna: blocco, resa, assalto, conquista volontaria (22/12/2026)

- **Già DECISO (march.md, D-MARCH-01, PRD #333; nessuna decisione nuova del product owner):** invasione (INVASO) distinta dall'assedio effettivo (SOTTO ASSEDIO); un assalto vinto non cambia mai il proprietario; la conquista è una scelta esplicita e successiva, **occupare o saccheggiare**; ritirata possibile in ogni fase, con effetti (danni, bottino) che restano; un insediamento assediato si arrende quando **fame/sete/morale superano una soglia** (user story 19 del PRD), con soglie di resa configurabili (le decisioni d'implementazione del PRD le fanno leggere `starvationDays`/`thirstDays`/morale quando l'assedio è giocato nell'insediamento); il criterio d'accettazione di #336 chiede la resa per fame/sete oltre una **soglia configurabile**. Gli altri criteri dell'issue #336 (esito dell'assalto via `risolviBattaglia`, assedio tolto da un soccorso, stato d'assedio che sopravvive a salva/carica, partita completa senza UI) sono requisiti da soddisfare, non scelte di questa proposta.
- **PROPOSTA TECNICA #336, da confermare:**
  - **Stato v2:** `settlement.siege = null | {factionId, startedDay, stage, hungryDays, garrisonMorale, assaultOrdered, assaultSeed}` con `stage` ∈ `blockade` / `surrendered` / `stormed`; l'unico cambiamento sugli eserciti è l'ordine `{type:'siege', settlementId}` (nessun `s.operations`, bottino trasportato o campo nuovo). `VERSION 2` con `MIGRATIONS[1]` pura e severa (lancia su chiavi `siege`, ordini non `march`, override `surrenderHungerDays` o eventi v2 in uno stato v1), provata su stati v1 autentici generati prima delle modifiche (`qa/campaign-v1-states.cjs`). `RESERVED_EVENT_TYPES` resta, vuoto.
  - **Comandi:** `besiege`, `assault`, `withdraw`, `conquer` (`occupy` | `sack`), con `factionId` facoltativo come gli altri (gli stessi per l'avversario #337); 11 nuovi codici di rifiuto (`besieged`, `no-target`, `contested`, `already-besieging`, `not-besieging`, `siege-not-ready`, `assault-pending`, `already-fallen`, `not-fallen`, `invalid-mode`, `insufficient-men`); query `besiegers`, `siegeFood`, `assaultInput`. `march` e `halt` di un assediante lasciano l'assedio come `withdraw`. `transferSettlement` rifiuta un insediamento assediato (`besieged`).
  - **Consumo delle guarnigioni** (punto aperto di D-CAMPAIGN-261215): solo sotto blocco, ogni giorno, dal granaio dell'insediamento: `ceil((Σ uomini × foodPerManHundredths + popolazione × civilFoodHundredths 200) / 100)`; fuori dal blocco nessun consumo (scorte statiche come prima di #336). Senza cibo: `hungryDays + 1` e morale della guarnigione − `hungerMoraleLoss`; nessun logoramento, nessuna morte civile, nessuna estrazione dall'RNG. **Granaio chiuso** a ogni stadio dell'assedio, anche per l'esercito del proprietario; `recruit` e `resupply` rifiutati.
  - **Resa:** `surrenderHungerDays` = 5 (override per partita 1…365, anche nel descrittore); resa immediata `undefended` se la guarnigione è vuota. Proprietario e guarnigione invariati. Valle: resa al giorno d'assedio 10 (Torre), 11 (Castagneto), 12 (le altre).
  - **Sete rinviata:** nessun dato sull'acqua nello stato astratto (i `thirstDays` di ConquerSiege dipendono da pozzi e cisterne, geometria che il motore non ha); seam documentato.
  - **Resa per morale rinviata:** nello stato astratto `garrisonMorale` non ha una fonte propria (sotto blocco il granaio non si riempie mai, quindi senza assalti il morale è `max(0, startMorale − hungerMoraleLoss × hungryDays)`, e un assalto respinto dal risolutore automatico non lo abbassa mai): una soglia di morale ripeterebbe quella di fame. Va aggiunta con il collegamento all'assedio locale, che porterà fonti di morale indipendenti; `garrisonMorale` resta nello stato e pesa nell'assalto.
  - **Assalto:** ordinabile da `startedDay + assaultPrepDays` (2), risolto nella fase assedi del giorno dopo, dopo le battaglie, da tutti gli assedianti, al massimo uno al giorno; seme `randomSeed(s)` estratto sempre (anche se rinviato), hook a tre stati come le battaglie. Mura: chiave `fortificationPct` dell'ingresso (città 200, capitale 300; 100…1000), moltiplicata nel punteggio del difensore dopo `defenderPct` e prima della fortuna; con `settlementId` la guarnigione è l'unica `Force` difensiva; chiavi validate, identità esatta se assenti (campali invariate), comprese nel confronto canonico di `applyBattle`. **Percorso esterno solo su offerta:** un assalto rinviato dall'hook registra il suo seme in `siege.assaultSeed`; `applyBattle` applica solo quell'offerta (`no-battle` senza, `stale-battle` con un altro seme), così anche l'esterno rispetta «il giorno dopo, dopo la razione, al massimo uno al giorno», e il seme degli assalti esterni è verificato. Morale della guarnigione = `startMorale` all'apertura dell'assedio, poi `finalMorale` dopo ogni assalto. **`retreat` ignorato** negli assalti (eccezione alla semantica di #335): assalitori alle loro linee, guarnigione dentro le mura. Vittoria dell'attaccante = `stormed`; altrimenti respinto.
  - **Assedio tolto** quando non resta alcun assediante: cause `withdraw`, `relief` (dopo una battaglia: soccorso = semplice marcia nella regione, battaglia lo stesso giorno con il proprietario come difensore), `starvation`, `assault`; evento `operation-withdrawn`; effetti che restano. Un soccorso rinviato (regione contesa) **sospende** l'assedio quel giorno. La guarnigione non combatte nelle campali.
  - **Occupa:** 20 uomini (`occupyGarrisonMen`) staccati dall'esercito che comanda, reggimenti nell'ordine dell'esercito (id nuovo solo per la parte staccata di un reggimento diviso), l'esercito deve avere più di 20 uomini; vecchia guarnigione sciolta; scorte residue; assedianti di nuovo senza ordine; `fief-annexed`, poi `transfer(…, 'annex')`. **Saccheggia:** 50% (`sackPct`) di cibo, legno, oro, equipaggiamento e cavalli (mai la popolazione); il cibo prima nelle provviste dell'esercito che comanda, il resto subito all'insediamento proprio non assediato più vicino (parità per indice di regione, tetto `MAX_STOCK`), altrimenti perso; nessun convoglio simulato; `raid-resolved`; proprietario e guarnigione invariati.
  - **Eventi:** `siege-started`, `settlement-surrendered` (unico nome non di march.md), `assault-resolved`, `operation-withdrawn`, `fief-annexed`, `raid-resolved`; nessun evento giornaliero.
  - **Determinismo:** indipendente dall'ordine di `s.armies`; semi degli assalti dopo quelli delle battaglie. Tutti i numeri in `CONFIG.siege` (tabella non sovrascrivibile) e `surrenderHungerDays`, **provvisori**.
- **APERTO:** taratura di mura e soglia; sete (con un comando dell'ospite che porti `starvationDays`/`thirstDays` dell'assedio locale ConquerSiege, v3); razzia prima della breccia, sortite, guarnigione nelle campali, trasferimento di guarnigione; operazioni come entità (`s.operations`), bottino trasportato e scarico, convoglio del bottino; danni a mura e città e riparazioni; macellazione dei cavalli, foraggiamento degli assedianti, logoramento della guarnigione, rovina della popolazione, scioglimento degli eserciti; eventi extra (`settlement-starving`, `assault-ordered`, `siege-joined`, `siege-lifted`); previsioni nel motore (`surrenderDue`, `siegeForecast`); una soglia di morale per la resa (rinviata, vedi sopra); più di 2 fazioni; blocco dei messaggeri D-SIEGE-COMMS (rispettato solo come stato); verifica del seme degli esiti esterni delle **campali** (resta aperta come in D-CAMPAIGN-BATTLE-261216: servirebbe un registro dei semi pendenti per regione, WORLD-08; per gli assalti è chiusa da `siege.assaultSeed`).
- **STATO:** codice in `main` (PR #361, 23/12/2026). Specifica: [docs/campaign.md](../campaign.md), sezione «Assedio di campagna (P2-c, #336)».

## D-FORM-TRAITS-261222 — Vantaggi delle formazioni, tiro dalle prime due file, cavalieri più vicini (22/12/2026)

- **DECISO dal product owner (22/12/2026):** «stringiamo un po le distanze tra i cavalieri inoltre darei dei vantaggi veri alle formazioni»: «quella a cuneo per la cavalleria per massimizzare l'impatto e lo scompaginamento della carica», «quella in linea per permettere di tirare a più arceri (inserendo il limite che sparano solo le prime 2 file)», «quella standard neutra ma riduce il logoramento del morale», «quella in colonna da un piccolo vantaggio al movimento». Alla proposta con i punti deboli: «proviamo».
- **CONTRATTO** (`ConquerFormation.FORM`):
  - **Blocco (standard):** ferite, caduti, spinta persa e shock di una carica **di fronte** tolgono il 25% di morale in meno. Una carica sul fianco o alle spalle resta com'era.
  - **Linea:** su due file, quindi tirano tutti gli arcieri. I punti deboli vengono dalla sua forma: si attraversa, spinge meno, gira lentamente.
  - **Colonna:** marcia +15%, non in carica. Contatti e cariche sul fianco pesano il 25% in più.
  - **Cuneo (solo cavalleria):** shock +25%, 1,4 U in più dentro un fronte, 25% di probabilità in più di buttare a terra, disordine +40%, rallentamenti ridotti al 40%. I suoi fianchi pesano il 25% in più. I picchieri fermano anche il cuneo, che perde il 25% di morale in più.
  - **Tiro:** in un reggimento di arcieri o balestrieri tirano solo le prime due file; chi sta dietro avanza al posto dei caduti. Esclusi torri, mura e uomini fuori dai reggimenti. Un reggimento di arcieri nasce in linea.
  - **Distanze tra cavalieri:** 0,9 U di lato e 1,3 in profondità (prima 1,05 e 1,6), con un ingombro di 0,84.
  - **IA:** sceglie la formazione solo per gli eserciti che comanda: cavalleria a cuneo verso il bersaglio (non contro picchieri), arcieri in linea, fanteria in colonna nelle marce lunghe lontano dal nemico. Non tocca una formazione scelta dal giocatore.
- **NON DECISO:** quadrato e sciolta non hanno vantaggi propri.
- **PROVVISORIO:** tutti i valori.
- **CODICE:** `feature/formation-bonuses`.

## D-FATIGUE-261222 — Fatica per reggimento, da Coffee Battles (22/12/2026)

- **DECISO dal product owner (22/12/2026):** alla domanda se esista la fatica nel combattimento, «si su coffebattles è un po più strutturata e inficia movimento efficacia in combat e morale».
- **CONTRATTO** (`formation-core.js`, `ConquerFormation.FATIGUE`; regole in `settlement-combat-rules.js`), da Coffee Battles `Resources.update`:
  - ogni reggimento ha un'energia da 0 a 150, come il morale. V è la salute del reggimento sulla scala di Coffee Battles: 100 per fanti e arcieri, 30 per la cavalleria, per la quota di punti ferita rimasti;
  - **movimento:** consuma V/180 × M al secondo. M vale 1 in marcia, corsa/passo in corsa, 3 in carica per i fanti e 6 per la cavalleria. La cavalleria consuma ×0,5 in marcia e ×0,25 in carica;
  - **combattimento:** consuma 3 al secondo (cavalleria 2) per la quota del fronte a contatto; ×3 nel secondo della propria carica;
  - **riposo:** fermo e fuori dalla mischia recupera V/15 al secondo. In rotta non consuma e non recupera;
  - **a 0:** non si muove (si ferma e rifiuta gli ordini di movimento, la rotta resta possibile), combatte a 0 e, se è in mischia, perde 1/150 di morale al secondo, fino a cedere;
  - **ritmo:** tutti i consumi e i recuperi vanno 3 volte più veloci che in Coffee Battles, perché in CONQUER le battaglie si decidono circa 3 volte prima. Con il ritmo di Coffee Battles, in CAMPAL·IA nessun reggimento scendeva sotto il 70%. Confermato dal product owner il 22/12/2026 («Keep ×3»);
  - la vecchia energia del singolo soldato resta per le unità fuori dai reggimenti.
  - **gradini** (product owner, 22/12/2026: «mettiamo degli step? a 50% e 25%», poi «procedi» sulla tabella proposta):
    - **stanco** (50% o meno): velocità ×0,85, velocità di carica ×0,8, spinta ×0,8, recupero del morale dimezzato fuori dalla mischia;
    - **sfinito** (25% o meno): velocità ×0,7, niente carica (entra in contatto camminando, senza impatto), spinta ×0,8, −1 al combattimento e, in mischia, metà della perdita di morale da esausto;
    - **IA:** la cavalleria sfinita non ricarica: resta ferma a riprendere fiato finché non torna sopra il 50%.
- **PROVVISORIO:** tutte le costanti.
- **CODICE:** `feature/regiment-fatigue`.

## D-CAV-UNHORSE-261222 — La carica come nella storia: panico, respinta dalle picche, cavalieri invischiati e disarcionati (22/12/2026)

- **DECISO dal product owner (22/12/2026):** ha incollato una nota storica sui tre esiti della carica di cavalleria pesante («Il nemico cede: sfondamento e inseguimento», «Il nemico resiste: impatto, ritirata e nuova carica», «La trappola: rimanere invischiati»), poi ha chiesto «disarcionamenti? e combattimento a terra?» e infine «forka e coninuiamo», cioè sì alla proposta che li traduceva in regole.
- **COMPLETA** D-CAV-BREAK-261221. Lo sfondamento resta dove il nemico non regge: fianchi, retro, linee sottili, cavalleria.
- **CONTRATTO** (`formation-core.js` `BREAK.PANIC_*` / `detach`, `formation-ai.js` `CAV_*`, `formation-game.js`, `settlement-combat-rules.js`):
  - **Il nemico cede:** una carica di cavalleria lanciata (almeno alla corsa) che arriva entro 4 U da un reggimento a piedi senza picche manda in rotta, prima del contatto, le leve (`levySpear`, `levyArcher`) e chi è già scosso (morale ≤ 0,5). Evento `panic`. Picchieri e truppe salde non cedono. La guarnigione del mastio non va in rotta nemmeno così.
  - **Il nemico resiste (picche):** dopo l'urto contro un fronte di picche (0,8 s di scambio), la cavalleria non resta in mischia. Si sgancia, torna al trotto 10 U verso le proprie linee (lontano dal nemico, piegando verso il centro del proprio esercito), si riordina 3 s («lance nuove») e ricarica. Il giro attorno al nemico resta solo dopo un attraversamento.
  - **Invischiati:** un cavaliere fermo in mischia con due o più fanti nemici entro 1 U combatte a −1, e i colpi dei fanti contano 2 punti di armatura in meno. La cavalleria si sgancia da una mischia ferma dopo 1,5 s (prima 3 s), e prima ancora quanti più cavalieri ha perso dalla sella.
  - **Disarcionamento:** un cavaliere invischiato colpito dai fanti cade di sella con il 30% (50% se il colpo l'avrebbe ucciso: atterra vivo con 1 punto ferita). Un colpo di lancia tra cavallerie che va a segno lo disarciona con il 35%: metà danno, mai mortale. Il cavaliere esce dal reggimento (−0,04 di morale al reggimento, meno di un caduto). Il cavallo scappa senza cavaliere ed esce di scena in 4 s; il cavaliere resta a terra 2,5 s.
  - **Combattimento a piedi:** si rialza come cavaliere a piedi (figura del cavaliere a piedi, profilo `knightFoot`: 20 punti ferita, combattimento 3, armatura 3, colpo da fante). Va a piedi (0,8 U/s) verso il nemico più vicino entro 5 U, altrimenti verso il reggimento amico più vicino. Non rimonta e non torna in un reggimento di cavalleria. Nei salvataggi resta a piedi (`dismounted`, `profile`); `entangled` e `detached` non si salvano.
  - **Cavallo ucciso** (product owner, 22/12/2026: «sarebbe figo un disarcionamento con il cavallo che muore trafitto dalle lance o addirittura con una freccia che scaraventa in avanti il cavaliere mentre lui collassa con la testa a terra e strisciando», poi «serve gore per cavallo»): una freccia che colpisce un cavaliere montato di un reggimento uccide il cavallo con il 10%; le picche che respingono una carica uccidono con il 20% il cavallo di ogni cavaliere a contatto. Il cavallo crolla in avanti (ginocchia che cedono, muso a terra) e si accascia, con la freccia o la picca spezzata nel petto; resta a terra 8 s. Il cavaliere è sbalzato 1,3 U in avanti oltre la testa, atterra di testa e striscia; perde 2 punti ferita, mai mortali, e poi combatte a piedi. Sangue (opzione VIOLENZA): ferite e colature su petto, collo e zampe, schizzi a terra, scia della scivolata e una pozza sotto la carcassa. Disegno: lo scheletro del cavallo 2D approvato (`drawAnimal` `poseAdd`), Lab `knightHorseKill2d`.
  - **Carica contro carica di cavalleria** (product owner, 22/12/2026: «aggiungerei anche un ultima situazione in caso di carica vs carica di cavalleria», poi «fai tutti e quattro, anche la mischia vorticosa»). All'urto ogni lato vale velocità / velocità di carica × √cavalieri × (0,4 + 0,6 morale) × 0,6 se scompaginato.
    - **Cede prima:** la cavalleria scossa (morale ≤ 0,5), o ferma/al passo con il morale sotto 0,75, gira i cavalli e fugge prima dell'urto (evento `panic`).
    - **Travolgimento:** se un lato vale 1,6 volte l'altro, il più forte attraversa; il più debole si ferma di colpo, è scompaginato 5 s e subisce lo shock pieno di cavalleria (0,5). Ogni suo cavaliere incontrato dai vincitori cade con il cavallo con il 30%: metà delle volte il cavallo muore (cavaliere sbalzato), le altre il cavaliere cade e il cavallo scappa.
    - **Alla pari:** come prima, metà shock ciascuno e si attraversano.
    - **Mischia vorticosa:** se entrambi arrivano sotto 2,2 U/s nessuno attraversa; per 8 s i cavalieri girano attorno ai loro avversari invece di stare fermi (un quarto dello shock ciascuno). L'IA fa sganciare per primo il lato con meno morale, dopo 4 s; l'altro resiste 1,6 volte di più.
    - **Correzione del motore emersa dalle prove:** l'urto conta anche il contatto riconosciuto dalle regole (fino a 1 U) e, quando il fronte del bersaglio sarà raggiunto entro il tick, parte subito. Prima una carica lenta fermata a 1 U non colpiva mai, e a basso frame rate due cariche potevano attraversarsi senza urto.
    - Scenario DEV «GIOSTRE»: alla pari (10 contro 10), travolgimento (3 contro 10), mischia vorticosa (10 contro 10 partiti a 3 U), cede prima (cavalleria del regno con morale 0,3).
- **PROVVISORIO:** tutte le probabilità e le costanti, da bilanciare in partita.
- **NON FATTO:** la cattura per riscatto (Azincourt), che toccherebbe economia e prigionieri.
- **CODICE:** `feature/cavalry-unhorse`, PR 362 (dopo il merge di PR #355).

## D-VISIT-261221 — Visitatori: mercanti, pellegrini, ospiti nobili, viaggiatori, turismo degli eventi (21/12/2026)

- **DECISO dal product owner (21/12/2026):** nella prima versione ci sono **quattro tipi** di visitatori (mercanti al mercato, pellegrini alla chiesa, ospiti nobili al castello, viaggiatori di passaggio) e, aggiunto lo stesso giorno, il **turismo degli eventi**: giostre, sagre, feste portano più visitatori nei giorni dell'evento. Ognuno entra dal confine col mezzo del suo ceto (D-CARGO-261221) e poi riparte.
- **CONTRATTO** (`src/settlement-visitors.js`, `ConquerVisitors`; stato in `State.economy.visitors`):
  - **Mercanti (L3):** partono il giovedì per esserci venerdì sera; ognuno porta una merce col mezzo della scala; pagano il pedaggio all'arrivo, dormono in locanda se c'è un letto, il sabato comprano i beni delle botteghe con monete forestiere, ripartono domenica mattina. Sono viaggi esterni di `ConquerCommerce` (`planJourney` → `confirmArrival` → `checkIn` → `depart`).
  - **Pellegrini (L1, a piedi):** pianificati il venerdì, arrivano sabato sera se l'Ospizio (annesso `almshouse` della chiesa) ha posto, altrimenti domenica mattina; lasciano un'offerta alla Chiesa (`ConquerChurch.pilgrims`) e ripartono domenica.
  - **Ospiti nobili (L4, carrozza):** servono il mastio e almeno una camera nobiliare; ogni 40 giorni meno 3 per punto di prestigio del castello (minimo 10); restano 3 giorni, il castello li nutre e la lealtà L4 sale se il cibo è bastato.
  - **Viaggiatori (L2 carro telato o L3 a cavallo):** passano da un confine all'altro, pagano il pedaggio e dormono una notte in locanda se c'è un letto (si riparte la mattina dopo l'arrivo vero).
  - **Turismo degli eventi:** ogni giorno che uno spiazzo per feste è «in corso» arrivano gruppi in giornata (giostra e torneo: L1, L1, L2, L3, L4; sagra: L1, L1, L1, L2; circo: L1, L1, L2; teatro: L1, L2) e spendono alle bancarelle.
  - **Pericolo:** con banditi, predoni o una battaglia (`ConquerMigration.dangerNow`) non si pianifica nessun visitatore; i mercanti si riducono col `tradeFactor` dei fuorilegge.
  - **Locanda:** una locanda finita ha 4 letti, più 6 per ogni annesso «Guest lodging», finché il signore non fissa i letti (`configureInnCapacity`).
- **IPOTESI (numeri provvisori):** mercanti 1 + 1 ogni 40 abitanti (massimo 4); ognuno compra 0,2 di ogni bene L3 (× peso commerciale); notte in locanda 1 oro al borsellino L3; offerta 0,5 oro per gruppo di pellegrini; 8 posti per Ospizio; 1 oro di spesa per gruppo di turisti al borsellino L2; ospiti nobili 1 cibo al giorno, +2 lealtà L4; viaggiatori nel 40% dei giorni; al massimo 30 gruppi in giro.
- **CONSEGUENZE:** il pedaggio di FISCO-01 ora ha qualcuno che lo paga (resta 0 finché il signore non fissa un'aliquota); la locanda ha letti veri; le botteghe hanno clienti forestieri.
- **APERTO:** l'oste L3 come gestore e il suo reddito (oggi la notte va al borsellino L3); ospiti nobili come aggancio della diplomazia; visitatori dentro le scene degli eventi (oggi gli spettatori dello spiazzo sono comparse provvisorie); bilanciamento.
- **STATO:** implementato su `feature/migration`, non in main. Test `qa/visitors-regression.cjs`.

## D-MIGR-261221 — Immigrazione, emigrazione e traslochi per ceto (21/12/2026)

- **DECISO dal product owner (21/12/2026, modulo di domande):**
  - **Arrivi L1:** una famiglia di servi arriva a piedi dal confine **solo se le conviene** (cibo e felicità L1); la casa si costruisce per lei. Con fame o malcontento la crescita delle case L1 si ferma. **Supera** la crescita incondizionata (una casa ogni 2,5 giorni).
  - **Upgrade della casa:** i ceti sono identità fisse (D-SOC-CLASS). Quando il signore alza o abbassa il livello di una casa, **la famiglia trasloca** in una casa vuota del suo ceto o resta senza casa, e **arriva una famiglia nuova** del ceto giusto, con il mezzo del suo ceto. Nessuno cambia ceto con la casa.
  - **Emigrazione L2/L3:** per **malcontento prolungato**, per **lavoro o clienti assenti**, per **pericolo**. **Non** per le tasse. L1 non parte mai, L4 perde lealtà invece di partire (D-SOC-CLASS invariata).
  - **Mezzi:** quelli di D-CARGO-261221 (L1 a piedi, L2 carro coperto telato, L3 a cavallo, L4 carrozza).
- **CONTRATTO** (`src/settlement-migration.js`, `ConquerMigration`; stato in `State.economy.migration`, salvato con l'economia):
  - **Casa vuota:** `house.vacant = {tier, since, reason}` (salvato con la struttura). `ConquerSocialClasses.capacity` vale 0: nessun abitante, nessun lavoratore, finché la famiglia non arriva.
  - **Viaggio:** `travellers` con tipo `arrive` / `move` / `leave`, ceto, casa, partenza e arrivo in giorni di gioco. Il percorso segue le strade (`ConquerVehicles.route`) dall'ingresso di confine più vicino. Solo il giorno di arrivo cambia la popolazione; il viaggio sulla mappa è il suo disegno.
  - **Crescita L1:** `processVillageGrowth` chiede `l1Growth()` prima di una casa; la casa nasce vuota e la famiglia parte subito (`onHouseSpawned`) e la aspetta al cantiere. Le famiglie L1 senza casa hanno sempre la loro casa, anche senza condizioni.
  - **Riempimento:** ogni giorno al massimo 2 famiglie partono verso case vuote già finite (non verso cantieri): prima le famiglie senza casa dello stesso ceto (trasloco dal centro del villaggio), poi i nuovi arrivi se il ceto è accogliente.
  - **Il sabato** (dopo il mercato): settimane di malcontento, botteghe senza vendite, settimane di pericolo; i senza casa L1 tolgono felicità L1, i senza casa L4 tolgono lealtà.
  - **Upgrade:** `changeHouseDensity` chiama `onHouseLevelChanged(casa, ceto prima, ceto dopo)`.
- **IPOTESI (numeri provvisori):** arrivi con felicità ≥ 45 (L1) / ≥ 50 (L2, L3) e almeno il 95% del cibo della settimana; partenza dopo 3 sabati con felicità < 35, dopo 3 settimane senza una vendita della bottega, dopo 2 settimane con briganti, banditi, predoni o una battaglia in corso (1 famiglia L2 e 1 L3 a settimana); i senza casa L2/L3 emigrano dopo 28 giorni; −1 a settimana a felicità L1 e lealtà L4 per i senza casa; passo sulla mappa 72 U al giorno a piedi (cavallo 2×, carro telato 0,8×, carrozza 1,5×).
- **NON COPERTO:** la criminalità (il motore CRIME non gira nel gioco), il lavoro degli istruiti (i ruoli di SCOL-01 non esistono ancora: oggi valgono solo le botteghe avanzate dei mercanti L3), il carico degli assedi veri oltre alle battaglie. I lupi e l'orso non fanno fuggire nessuno.
- **STATO:** implementato su `feature/migration` (sopra `feature/transport-weight-volume`), non in main. Test `qa/migration-regression.cjs`.

## D-CARGO-261221 — Peso e ingombro; scala dei mezzi di trasporto (21/12/2026)

- **DECISO dal product owner (21/12/2026):** il mezzo dipende dalla quantità. **Merci via terra:** pochissime **a spalla** (zaino, cesto, sacco) · poche **a dorso di mulo** con le bisacce, uno o più muli condotti a piedi · alcune sul **carretto a due ruote** · gran quantità sul **carro a quattro ruote con due buoi**. **Via mare:** molte sulla **nave piccola** · moltissime sulla **nave grande**. **Visitatori, immigrati ed emigranti per ceto:** L1 **a piedi** · L2 **carro coperto telato** · L3 **a cavallo** · L4 **carrozza**.
- **DECISO dal product owner (21/12/2026):** la quantità si misura con **due grandezze distinte, peso e ingombro** («manca il concetto importante di peso ed ingombro»). Ogni mezzo ha un limite per ciascuna; servono tanti mezzi quanti ne chiede **il limite più stretto**.
- **CONTRATTO** (`src/settlement-commerce.js`, `ConquerCommerce`):
  - `CARGO_LOAD`: peso e ingombro di un'unità di ogni merce (base e beni L3); `CARGO_WEIGHTS` resta e coincide con i pesi.
  - `VEHICLES`: `capacity` = limite di peso (la vecchia scala a punti), `volume` = limite di ingombro, `route` terra/mare, `rank` nella scala, `maxUnits` (un mulattiere conduce fino a 2 muli), `animal`/`animals`, `speed` rispetto alla fanteria.
  - `chooseVehicle(carico, 'land'|'sea')`: il mezzo più piccolo che porta **tutto** il carico in una volta; oltre il più grande, più unità del più grande. `caravanQuote(…, {vehicle:'land'|'sea'})` sceglie dalla scala e riporta peso, ingombro e limite decisivo (`limitedBy`).
  - **Convogli del signore:** via terra o via mare, il mezzo lo sceglie il carico; un convoglio viaggia con **un solo mezzo** (il più grande scelto per una delle sue merci) e ogni merce resta nei suoi mezzi. Il campo `route` permette di riscegliere a ogni modifica. Un mezzo indicato per nome resta quello.
  - **Carrettieri:** scelgono il mezzo dalla scala; un carico più grande di un carro a buoi parte un carro alla volta e il resto aspetta il viaggio successivo. Il libro contabile non cambia (D-HAULAGE-261106).
  - `TRAVEL_BY_CLASS` / `travelMeanFor(ceto)`: piedi, carro coperto, cavallo, carrozza.
- **IPOTESI (numeri provvisori, da bilanciare):**

  | Mezzo | Peso | Ingombro | Animali | Velocità |
  |---|---|---|---|---|
  | A spalla | 3 | 3 | — | 1× |
  | Mulo con bisacce (fino a 2) | 12 ciascuno | 12 ciascuno | mulo | 1× |
  | Carretto a due ruote | 40 | 40 | 1 cavallo | 1,5× |
  | Carro a buoi | 100 | 100 | 2 buoi | 0,8× |
  | Nave piccola / grande | 300 / 900 | 300 / 900 | — | — |

  | Merce (1 unità) | cibo | legno | pietra | argilla | metallo | equipaggiamento | lusso |
  |---|---|---|---|---|---|---|---|
  | Peso | 2 | 5 | 10 | 10 | 8 | 3 | 1 |
  | Ingombro | 2,5 | 8 | 4 | 5 | 2 | 4 | 1,5 |

  Pietra, argilla e metallo riempiono un mezzo per peso; legno, cibo, equipaggiamento e lusso per ingombro. Conseguenza voluta: un carro a buoi porta 12,5 legni invece di 20 e 40 di cibo invece di 50.
- **SUPERA in parte D-WORLD-SPEED-261115:** il carro a buoi è più lento della fanteria (0,8×), non 1,5×; il carretto a cavallo resta 1,5×. I coefficienti sono registrati nei dati ma **non** ancora usati dalle ETA dei convogli (velocità assolute ancora aperte).
- **COERENZA con D-SOC-CLASS:** gli L1 servi non emigrano di loro volontà, quindi «L1 a piedi» vale per arrivi e visite.
- **APERTO:** viste fuori profilo dal Blender di carro a buoi, carro telato, fila di muli e viaggiatore a cavallo (i disegni 2D ci sono, su `feature/transport-art`: finché mancano le viste restano di profilo); traino del carro telato (provvisorio: due buoi, così è disegnato); traffico reale di visitatori, immigrati ed emigranti (oggi non esiste).
- **STATO:** implementato su `feature/transport-weight-volume`, non in main. Test `qa/cargo-scale-regression.cjs`.

## D-CAV-BREAK-261221 — Sfondamento della cavalleria, calpestamento, picchieri, cariche successive (21/12/2026)

- **DECISO dal product owner (21/12/2026):**
  - «vorrei rendere più drammatico lo sfondamento di cavalleria. con uomi buttati a terra e fronte scompaginato. inoltre anche il cavalleria contro cavalleria ora è un po innaturale si scontrano e si fermano sul posto»;
  - «si anche calpestamento»;
  - «cambio arma della cavalleria che passa da lancia a spada quando ferma sul posto»;
  - «che la cavalleria cerchi di divincolarsi dal combattimento statico prediligendo movimenti di attraversamento e circolari per cariche successive»;
  - «la capacità di arrestare le cariche di cavalleria diventa quindi il punto di forza del fronte dei picchieri (con scudo)»;
  - «mettiamo un bonus molto alto di penetrazione dell'armatura alla carica di cavalleria».
- **SUPERA** due punti di D-CHARGE-261218, solo per la cavalleria: l'arresto di colpo al contatto e le cariche frontali che si annullano tra due cavallerie.
- **CONTRATTO** (`formation-core.js`, `ConquerFormation.BREAK`; regole in `settlement-combat-rules.js`):
  - **Penetrazione:** una carica di cavalleria che colpisce entra di 1,6 U in un fronte non preparato (la metà se colpisce cavalleria ferma). Un fianco, un retro, un fronte più sottile di così, o un'altra carica di cavalleria incontrata di fronte, li attraversa e ne esce di 1,5 U. Rallenta all'impatto (velocità tenuta: fronte 70%, fianco 85%, retro 90%) e per ogni uomo che incontra, e si ferma se scende sotto 1 U/s o dopo 4 s. Speso dentro il nemico, si ferma e combatte; uscito, corre ancora 3 U.
  - **Uomini a terra:** ogni uomo a piedi sulla traiettoria di un cavallo cade (probabilità 60% di fronte, 85% su fianco e retro, per la velocità del cavaliere sulla velocità di carica) per 2–4 s, sbalzato di 0,3 U; altrimenti è spinto di lato. Ogni uomo tira per la caduta al massimo una volta al secondo. A terra non si muove, combatte a −1 e non mette a segno colpi; poi si rialza. Il motore scrive `knockT`/`knockDur` sull'unità; non si salvano.
  - **Calpestamento:** chi cade e chi viene cavalcato mentre è a terra (al massimo due volte, caduta compresa) tira un dado: va a segno con dado + combattimento del cavaliere ≥ 5 + armatura (un 6 naturale sempre) e toglie 4 punti ferita, 8 con un 6 naturale. Può uccidere.
  - **Fronte scompaginato:** il reggimento sfondato è in disordine per 5 s di fronte, 7 s su fianco e retro: i suoi uomini tornano ai posti a un terzo del passo e spinge il 40% in meno.
  - **Cavalleria contro cavalleria:** due cariche di cavalleria che si incontrano di fronte tolgono ciascuna metà dello shock (0,25) e si attraversano: i cavalieri si scansano di lato invece di respingersi.
  - **Lancia** (product owner, 21/12/2026, dopo quattro scontri tra cavallerie senza un morto: «mettiamo un bonus molto alto di penetrazione dell'armatura alla carica di cavalleria»): finché la cavalleria sfonda, e nel secondo dopo l'impatto, i colpi dei cavalieri ignorano 3 punti di armatura. Quando due cavallerie si attraversano, ogni cavaliere nemico a portata di lancia riceve un colpo di lancia (al massimo uno al secondo): vince il confronto di dado + combattimento e va a segno, toglie 8 punti ferita.
  - **Picchieri con scudo:** un reggimento di soli picchieri (figura `pikeman`, ruolo `infantry`; `brace` 1, passato da `formation-game.js`), fermo e non scompaginato, con morale sopra 0,35, colpito di fronte da cavalleria ferma la carica di colpo: nessuno shock né caduti tra i picchieri. I cavalieri perdono 0,25 di morale e sono soppressi per un secondo; i picchieri hanno su di loro la finestra della carica (i confronti in più). Sul fianco, alle spalle o in marcia i picchieri non fermano nulla.
  - **Ciclo della cavalleria (IA):** dopo 3 s di mischia ferma la cavalleria si sgancia, a meno che uno dei due reggimenti stia per cedere. Fa un giro attorno al nemico, senza attraversarlo, fino a un punto di rincorsa a 4 U più un cerchio di virata dal suo lato più vicino (contro picchieri solo fianchi e retro), e ricarica. Dopo un attraversamento gira subito per la carica successiva. Non succede nelle posizioni «hold» senza bersaglio, «elusive» o con la carica disattivata.
  - **Arma:** i cavalieri fermi in una mischia impugnano la spada; in carica, in sfondamento e mentre si sganciano la lancia. La spada esiste solo nel profilo 2D, che è sempre la vista dei cavalieri in mischia.
- **SCELTA DELL'AGENTE, DA CONFERMARE:** «picchieri (con scudo)» è letto come la figura `pikeman` (fanti, ruolo `infantry`). Le leve con lancia e scudo (`levySpear`) non fermano la cavalleria.
- **PROVVISORIO:** tutte le costanti (`BREAK`, `CAV_*` dell'IA), da bilanciare in partita.
- **CODICE:** `feature/cavalry-breakthrough`, MERGE PR #355 il 22/12.

## D-CHARGE-261218 — La carica di Coffee Battles, con lo shock (18/12/2026)

- **SUPERATA IN PARTE il 21/12** da D-CAV-BREAK-261221: per la cavalleria niente più arresto di colpo al contatto, e due cariche di cavalleria che si incontrano di fronte si attraversano.

- **DECISO dal product owner (18/12/2026):** «sì, porta la carica di coffee battles con lo shock». **Supera** la decisione del 09/12 «nessuno shock morale all'urto».
- **CONTRATTO** (`formation-core.js`, `ConquerFormation.CHARGE`; regole in `settlement-combat-rules.js`):
  - **Impatto:** quando un reggimento che carica tocca per la prima volta un reggimento nemico, questo perde il 25% del morale × il lato colpito (fronte 1, fianco 2, retro 3) × 2 se chi carica è cavalleria. Una carica di cavalleria frontale toglie metà del morale; sul fianco o alle spalle manda in rotta all'istante.
  - **Una volta sola:** l'impatto colpisce ogni reggimento una sola volta per ordine di carica; una nuova carica dopo essersi staccati colpisce di nuovo.
  - **Il secondo dopo l'impatto:** il reggimento colpito è soppresso (−1 al combattimento, non infligge perdite) e chi carica ha 2 × fronte confronti in più, in cui solo lui può colpire.
  - **Velocità:** la carica ha una velocità sua, nettamente più alta della marcia: fanteria 2 U/s (marcia 0,8, corsa 1,15), cavalleria 4,4 U/s (marcia 1,5), con un'accelerazione più forte. La carica non rallenta in fondo e si ferma di colpo al contatto; finché corre, gli uomini restano nei loro posti.
- **REGOLA AGGIUNTA, PROVVISORIA:** Coffee Battles non prevede due cariche che si incontrano. Un reggimento che sta caricando chi lo carica, e viene colpito di fronte, non subisce l'impatto: due cariche frontali si annullano.
- **ASSEDIO:** la guarnigione del mastio non va in rotta nemmeno per una carica (veto `world.canRout`, regola del 14/12).
- **NON PORTATO:** l'energia consumata nel movimento (CONQUER non la ha), l'impatto sulle unità fuori dai reggimenti, il −1 generale per chi è attaccato sul fianco fuori dalle cariche (la fase 1 ha già il calo di morale sul fianco). Coffee Battles non dà difese contro la cavalleria a picche o quadrati; dal 21/12 i picchieri con scudo fermano la carica di fronte (D-CAV-BREAK-261221), i quadrati no.
- **PROVVISORIO:** velocità, accelerazioni e intensità dello shock sono da bilanciare.
- **CODICE:** `feature/battle-push` (PR 348).

## D-REG-MORALE-261216 — Morale per reggimento; spinta della linea in mischia (16/12/2026)

- **DECISO dal product owner (16/12/2026):** «deve essere per reggimento», alla domanda se il morale fosse per reggimento o per singolo soldato; «si fai 1», cioè la spinta della linea, fase 1 della proposta su sfondamenti, spinta e arretramento.
- **CONTRATTO — morale:**
  - ogni reggimento ha un solo morale da 0 a 1, tenuto dal motore delle formazioni (`formation-core.js`, `r.morale`);
  - gli uomini di un reggimento non hanno un morale proprio. Le regole (`settlement-combat-rules.js`) leggono quello del reggimento tramite `ConquerFormationGame.moraleOf`: −1 al combattimento a 0,5 o meno, nessun colpo a 0. Un colpo non tocca più il loro `brain` e nessuno di loro fugge da solo;
  - il reggimento va in rotta tutto insieme a morale 0,12 o meno;
  - cala con le ferite e i caduti del reggimento, con la spinta persa e con il contatto su fianco o retro. Fuori dalla mischia risale, ma non oltre 1 − 0,6 × quota di caduti; il raduno lo riporta a 0,4;
  - la rotta di un reggimento alleato entro 14 U toglie fino a 0,15, meno quanto più è lontano, e ogni reggimento subisce questo colpo al massimo una volta ogni 4 s. Senza il limite, in CAMPAL·IA una catena di rotte faceva crollare un esercito intero in un secondo;
  - all'impatto della carica nessuno shock (decisione del 09/12); superato il 18/12 da D-CHARGE-261218, che introduce l'impatto di Coffee Battles;
  - il raduno non scrive più nello stato delle regole: chiude il punto aperto «rally writes rules-owned state»;
  - le unità fuori dai reggimenti (lupi, fuorilegge, pattuglie, squadre, capitano) tengono il loro `brain` come prima.
- **CONTRATTO — spinta:**
  - due reggimenti a contatto si spingono lungo la retta che unisce i loro centri. Vince chi ha più forza (uomini a contatto × qualità × massa × morale × file dietro × fianco) e meno perdite recenti;
  - il perdente cede terreno all'indietro senza voltarsi, al massimo a 0,2 U/s; se alle spalle ha un ostacolo, nessuno dei due si muove;
  - ogni coppia di reggimenti ha la sua spinta, quindi la linea si piega.
- **ASSEDIO:** la guarnigione del mastio non va mai in rotta per morale. È un veto del generale (`world.canRout`), secondo la regola del 14/12: dal mastio nessuna ritirata.
- **SUPERA**, per i soli uomini nei reggimenti, il «Morale (brain) invariato» del contratto di mischia e la rotta del reggimento al 50% di uomini in fuga.
- **PROVVISORIO:** le costanti (`ConquerFormation.MORALE`, `ConquerFormation.PUSH`, `ConquerBattleAI.CFG.ALLY_ROUT_*`) sono da bilanciare.
- **NON INCLUSO:** fase 2 (l'IA fa arretrare un reggimento quando il nemico è superiore) e fase 3 (sfondamento della carica).
- **CODICE:** `feature/battle-push`.

## D-WIND-261216 — Un solo vento per tutte le bandiere (16/12/2026)

- **DECISO dal product owner (16/12/2026):** la direzione delle bandiere deve essere coerente, come sotto un unico vento; orientamenti diversi tra bandiere vicine sembrano «senza vento».
- **CONTRATTO:** il vento è uno per mappa, `ConquerShips.windHeading()` (dal seme della mappa, angolo nel mondo). Navi, bandiere delle torri 3D, stendardi dei reggimenti e pennoni liberi di tende e tribune volano sottovento (i pennoni girano attorno all'asta; drappi appesi e festoni restano come modellati); lo stendardo tiene l'asta nella mano del portatore e mette il drappo sul lato sottovento, alla larghezza approvata.
- **APERTO:** scorcio dello stendardo col vento verso chi guarda.

## D-FOG-261215 — Nebbia di guerra accesa in combattimento; spegnerla è una funzione DEV (15/12/2026)

- **DECISO dal product owner (15/12/2026):** «per avere un comportamento realistico è corretto che la fog sia attiva in combattimento»; «sposta lo spegnimento della fog nel dev (è una funzione dev)»; le zone «lasciale nel menù e va bene che siano spente di default».
- **CONTRATTO:** `combat.fog` è acceso in ogni partita, nuova o caricata. Il pulsante «Fog» lascia il menu del combattimento. Lo spegne l'interruttore «🌫 Nebbia» del pannello DEV, gruppo Combattimento (`#devCombatFog`), che vale per la sessione e resta valido anche caricando un layout; non viene salvato. «Zones» resta nel menu del combattimento, spento di default.
- **CONSEGUENZA:** i nemici e la fauna fuori dalla vista di ogni osservatore restano nascosti e le aree non viste sono scurite. Lo scenario DEV CAMPAL segue la regola, con la nebbia accesa. Il lavoro di vista (allarmi, `spotted`) non si salta mai a nebbia spenta: si rende più economico (PR MAIN-THREAD-LOAD).
- **CODICE:** `perf/main-thread-load` (`settlement-combat.js` `defaults`/`restore`/`devFogOff`, `index.html`).

## D-GPU-COMPUTE-261215 — WebGPU per folla, campi di flusso e visibilità: non ora (DECISO 16/12/2026)

- **DECISO dal product owner (16/12/2026):** «sì, conferma non ora»; «procediamo sui worker». Nessuna migrazione a WebGPU adesso: i prossimi passi sono su worker e WebGL2, con WebGPU da rivalutare alle condizioni sotto.
- **Numeri (pilota `src/gpu-visibility.js`, `qa/perf/gpu-fog-probe.cjs`, Iris Xe, 15/12):**
  - la bitmap della nebbia (10.000 celle) in uno shader WebGL2 coincide con la CPU: a 980 uomini 0 celle diverse su 10.000 in tre scene (piano, colline e bosco di giorno e di notte); a 490 uomini 6 e 1 celle diverse (0,06%, quota sulla soglia in float32);
  - tempi per aggiornamento: CPU da 2,2 a 26,4 ms (colline), GPU da 1,9 a 4,0 ms con lettura immediata; con lettura asincrona il thread principale non attende e il risultato arriva in 17–33 ms (1–2 frame); con 7840 osservatori la GPU impiega 8–33 ms;
  - passare il lavoro a un worker costa al thread principale 0,2–0,3 ms anche a 9800 uomini (`qa/perf/worker-probe.cjs`).
- **Perché non ora:**
  - dopo la PR il costo del thread principale non è più in kernel di calcolo, ma nel movimento delle formazioni, nella preparazione delle figure e nel raster su CPU delle tile nuove, cose che WebGPU non tocca;
  - WebGL2 basta già per la visibilità;
  - WebGPU e il renderer WebGL2 non condividono i buffer: tenere i risultati sulla GPU vorrebbe dire portare anche il renderer;
  - c'è il nodo del determinismo tra GPU diverse (salvataggi, replay) e serve comunque una via di riserva.
- **Rivalutare quando:**
  - i cittadini arrivano a migliaia, con evitamento di folla e campi di flusso calcolati più volte al secondo;
  - oppure la vista va calcolata per più di ~2000 osservatori a 10 Hz.
  - Le regole (danno, morale, eventi, economia) restano comunque sulla CPU.
## D-CAMPAIGN-BATTLE-261216 — Battaglie di campagna: interfaccia, risolutore automatico, ritirata (16/12/2026)

- **Già DECISO nel PRD #333 (nessuna decisione nuova del product owner):** un'unica interfaccia `risolviBattaglia({attaccante, difensore, terreno, seme}) → {vincitore, perditePerReggimento, moraleFinale, ritirata}` con due implementazioni intercambiabili (automatica e CAMPAL #338); lo sconfitto si ritira in una regione amica adiacente o viene distrutto; parametri di bilanciamento in un unico oggetto di configurazione.
- **PROPOSTA TECNICA #335, da confermare:** nomi `resolveBattle(input) → {winner, lossesByRegiment, finalMorale, retreat}`; esito di **esattamente 4 chiavi**, solo JSON, con `finalMorale` **assoluto e per esercito** (`Force`, anche una guarnigione) e `retreat` = **lato** che lascia la regione (la destinazione la sceglie il motore), validato da un unico contratto `validateBattleOutcome`; il risolutore vive **dentro `march/campaign-engine.js`** e non nel file `march/campaign-battle.js` previsto dal seam di #334 (il motore resta senza `require`, un solo `CONFIG`, funziona senza hook); fase battaglie **dopo il movimento**, lo stesso giorno del contatto; risolutore automatico a interi (forza per ruolo, terreno, morale, bonus del difensore, fortuna ±15% con due estrazioni da un seme), **senza pareggi**, parità al difensore, cavaliere debole **per uomo** in bosco, palude e montagna (vale circa un fante, meno di un uomo d'arme), **un seme per regione contesa al giorno** estratto anche se la battaglia è rinviata; **hook a tre stati** (`undefined` automatico, `null` rinvio, oggetto = esito) con **rollback** dell'intero `advance` su esito non valido; esiti esterni (CAMPAL giocata dal giocatore) applicati con `applyBattle` / comando `battle-outcome` dallo stesso codice, con rifiuto `stale-battle` se le forze sono cambiate (confronto canonico, indipendente dall'ordine di chiavi, eserciti e reggimenti) e `not-owner` per **qualunque `factionId`** (l'esito spetta all'ospite, vista o adattatore CAMPAL, mai a una fonte d'ordini che parla per una fazione come l'avversario #337); il seme di un esito esterno è quello dichiarato dal chiamante, registrato ma non verificato (il motore non conserva i semi delle battaglie rinviate: servirebbe un campo di stato); ritirata **istantanea** nella regione adiacente **con insediamento proprio** e senza eserciti ostili più economica (parità all'indice minore), altrimenti distruzione (`cause:'no-retreat'`); le battaglie non cambiano mai proprietario; in una regione **senza insediamento** (terreno neutro) l'etichetta di difensore va alla fazione con indice minore in `s.factions` (cambia una regola di #334, perché le battaglie non dipendano dall'ordine degli eserciti) ma la battaglia è **neutra**: `neutral: true` nell'ingresso, nessun bonus del difensore, estrae per primo il `factionId` minore e una parità la decide una terza estrazione, quindi l'esito per fazione non dipende dalle etichette; su terreno con insediamento difende il proprietario; il vitto serve gli eserciti **in ordine di id** (cambia una regola di #334: fame e granai condivisi, che precedono le battaglie, non dipendono dall'ordine dell'array); **nessun bump di `VERSION`** (nessun campo nuovo nello stato, una battaglia rinviata è una regione contesa) e **nessun override di battaglia** per partita (`CONFIG.battle` è una tabella); suite di scenari condivisa `qa/campaign-battle-suite.cjs` con aspettative universali solo nei casi soverchianti (rapporto di forza prima della fortuna ≥ 1,6, verificato da un meta-test); tutti i numeri **provvisori**.
- **APERTO:** taratura dei numeri; inseguimento e fuga prima della battaglia; bagagli e provviste persi nella ritirata; mura e morale della guarnigione nell'assalto (#336: proposta in D-CAMPAIGN-SIEGE-261222, chiave `fortificationPct` e `garrisonMorale`); differenziazione dei ruoli in CAMPAL e mappatura morale ↔ `brain` (#338: proposta in D-CAMPAIGN-CAMPAL-261223, valori di partenza per ruolo e morale sul reggimento, non sul `brain`); controllo d'autorità fra ospite e motore e verifica del seme degli esiti esterni (WORLD-08; per le campali resta aperta: #336 la chiude solo per gli assalti, con `siege.assaultSeed` nello stato v2); difensore «per posizione» su terreno neutro, se servirà (richiede un campo di stato).
- **STATO:** codice in `main` (PR #345, 23/12/2026). Specifica: [docs/campaign.md](../campaign.md), sezione «Battaglie (P2-b, #335)».

## D-CAMPAIGN-261215 — Motore di campagna: stato autorevole del mondo per la partita (15/12/2026)

- **DECISO dal product owner nel PRD #333 (15/12/2026):** il motore di campagna è lo **stato autorevole del mondo per la partita**. È puro e deterministico, evoluzione di MARCH (lo skeleton V0 resta invariato), con stato JSON versionato, RNG con seme salvato nello stato e un unico oggetto di bilanciamento. Si vince quando la fazione avversaria non possiede più insediamenti; la conquista non è mai automatica: il proprietario cambia solo con `transferSettlement`, che chiamerà l'annessione volontaria di #336.
- **PROPOSTA TECNICA #334, da confermare:** distanza in leghe intere e costo per lega secondo il terreno; 40/80 punti al giorno per fanteria/cavalleria (rapporti D-WORLD-SPEED-261115 vincolanti, scala assoluta APERTA; carri 60 definiti ma non usati); l'esercito procede al passo del reggimento più lento; un allarme per invasione distinta, emesso subito come evento (il messaggero non è simulato nella P2 locale); movimento giornaliero in due passi, indipendente dall'ordine degli eserciti: un esercito si ferma solo entrando in una regione tenuta tutto il giorno da un esercito ostile (chi si muove lo stesso giorno non ferma nessuno), poi stallo senza perdite fino a #335 (dal 16/12/2026 la battaglia si combatte lo stesso giorno: vedi D-CAMPAIGN-BATTLE-261216); limiti di grandezza (override, uomini per reggimento, scorte) perché ogni descrittore accettato produca una partita valida; nello stato solo override scalari della configurazione (le tabelle seguono il codice, compromesso da rivedere per il server WORLD-08); 2 fazioni in v1; un esercito mangia prima dal granaio del proprio insediamento, poi dalle provviste.
- **APERTO:** produzione delle scorte o rendita; tempo di arruolamento; consumo delle guarnigioni (proposta per l'assedio in D-CAMPAIGN-SIEGE-261222: consumo solo sotto blocco); carri 1,5× nei convogli; più di 2 fazioni; recapito dell'allarme via messaggero; scala assoluta della velocità (voci in [BACKLOG](BACKLOG.md), CAMPAIGN-01).
- **STATO:** in main con PR #342 (21/12/2026). Specifica: [docs/campaign.md](../campaign.md).

## D-STANDARDS-261214 — Stendardi dei reggimenti: forme, icone e arme nemiche (14/12/2026)

- **DECISO dal product owner (14/12/2026):** confermata la colonna A della tavola degli stendardi del 09/12 e, per i nemici, l'opzione E2.
- **Forme e icone per ruolo:** leve con lancia, pennone e punta di lancia; leve con arco, pennone biforcuto e freccia; fanteria e picche, gonfalone e spada; arcieri, coda di rondine e freccia; uomini d'arme, vessillo quadro e alabarda; cavalleria, stendardo lungo e testa di cavallo. Senza ruolo: vessillo quadro e pomo.
- **Nemici (E2):** ogni fazione porta un'arme sua nella livrea (`livery.arms`): Nero-Azzurro (DEV) partito nero-azzurro col corvo, fuorilegge scaglione con l'orso. Una livrea senza arme mostra il partito dei due colori senza carica.
- **Dove:** `STANDARD_STYLES` in `settlement-population-figures.js` e `FACTIONS` in `settlement-combat-rules.js` (PR #332).
- **APERTO:** a zoom 1,6 icona e carica restano di pochi pixel; non si ingrandiscono né si semplificano senza un'altra decisione.

## D-BATTLE-DETAIL-261209 — Dettaglio dei soldati in battaglia: carte, caduti e ingrandimento in movimento (09/12/2026)

- **REGOLA DEL PRODUCT OWNER (ribadita):** i livelli di dettaglio sono ammessi, un tetto al dettaglio no senza autorizzazione («puoi fare i lod, ma non puoi mettere un cap al dettaglio senza autorizzazione»): a camera ferma ogni figura è nitida almeno quanto lo schermo.
- **ECCEZIONI AUTORIZZATE (solo a camera in movimento, di nuovo nitido 150 ms dopo lo stop):** tutte le cache fino a 2× (03/12); le carte dei soldati fino a 4× (09/12, opzione (a), «1 ok»). I cadaveri restano a 2×.
- **DECISO 09/12:** carte dei soldati in combattimento a risoluzione doppia (atlante 128 px, ~171 MB di GPU, «4 ok»); soldati caduti come carte che sfumano, con la pozza del decal del gore e la caduta stessa dal vivo («3 ok»); (b) carte da 256 px a camera ferma tra scala × dpr 4 e 8 («1 ok», poi con costo misurato «Sì, costruisci (b)»: ~335 MB di GPU in più, totale atlanti delle figure ~590 MB); oltre 8 restano le pagine 2D.
- **RIFIUTATO 09/12:** tuniche delle leve colorate nello shader (unificherebbe copricapo e viso per ruolo, «2 no»); nessun intervento sulle carte dei civili oltre scala 3,2 («5 no»).
- **CODICE:** `perf/zoom-warmup`, [PR #328](https://github.com/erykwest/CONQUER/pull/328), unita su main il 15/12/2026 («arriviamo al merge»).

## D-HOUSE-ARCH-261209 — Archetipi casa: 8 su 12, come regole sulle piante (27/11 e 09/12/2026)

- **DECISO dal product owner:** delle 12 combinazioni ceto L1–L4 × densità D1–D3 esistono solo 8: L1 D1–D3, L2 D2–D3, L3 D2–D3, L4 D1. Una combinazione mancante ripiega sulla densità esistente più vicina dello stesso ceto.
- **DECISO dal product owner:** un archetipo è un insieme di **regole** (stile, piani, sbalzi, muri in aderenza, finestre, tetto, vetrina, comignolo) applicato alla pianta procedurale del lotto, non un modello fisso: dimensioni e forma (ali, torrette) restano variabili per casa.
- **Ambito:** solo case. Attivo per ora nel Lab e nelle anteprime; l'uso in partita richiede la ricostruzione residenziale.

## D-SHELTER-261124 — Rifugio in ogni Sala comune, capienza 3× il banchetto (24/11/2026)

- **DECISO dal product owner:** all'allarme rosso donne, bambini e uomini L3/L4 si rifugiano in **ogni** Sala comune (mastio, torri, sezioni costruite, long house), non solo in quella del mastio; averne più d'una è voluto.
- **CONTRATTO:** la capienza di una Sala comune è **3× i posti del suo banchetto** (un commensale per panca da 1,6 m, due per panca lunga da 3,2 m). Ognuno va alla sala più vicina con posto, il mastio per primo; se tutte sono piene, alla più vicina. La campana rossa richiede almeno una Sala comune.
- **PARAMETRO:** posti totali e persone da proteggere sono un parametro del castello (pannello Castello, voce Rifugio); se mancano posti l'utente è avvisato che serve nuovo spazio.
- **Di notte** il personale e gli abitanti delle stanze non si animano (anche col tramonto invernale). **Tavoli lunghi (4,4 m) solo nelle sale W2.** Long house e sezioni costruite restano a 4U (W2 6U), come nel Builder.
## D-CLAY-WATER-261124 — Accesso all'argilla (24/11/2026)

Richiesta del product owner: garantire un torrente o un laghetto e consentire la cava argilla in tutto il territorio paludoso. Il generatore riutilizza una sponda interna accessibile, oppure aggiunge un piccolo stagno con spazio per la cava 4×4U nella whitezone. L'implementazione usa lo stagno come ripiego deterministico. Se serve, apre una piccola radura nel bosco. La cava argilla in Palude richiede una terrazza asciutta edificabile e può trovarsi anche oltre 6U dall'acqua, comprese terrazze rialzate. Negli altri biomi resta il centro H0 entro 6U dalla riva interna. Questa estensione completa D-CLAY-02. La garanzia idrica riguarda le nuove generazioni. I paesaggi salvati conservano la propria geometria.

## D-SHOP-L3-261119 — Botteghe avanzate L3 con artigiani L2 (19/11/2026)

- **DECISO dal product owner:** le botteghe restano degli artigiani L2 (SOC-CLASS-02), ma anche il piano terra delle case L3 può ospitare una bottega: una **bottega avanzata** con **due artigiani L2** e produzione **×2,5**. Gli artigiani continuano ad abitare nelle case L2.
- **DECISO (proposte accettate):** (1) sui ricavi si pagano prima i **salari** agli artigiani L2 (salario mensile L2 diviso 20 turni, per giorno lavorato, borsa L2); il resto è il **margine** del proprietario L3 (borsa L3). (2) Solo le case L3 con professione **mercante** (`educatedProfession`) aprono una bottega avanzata; scrivani, magistrati e amministratori no, e nemmeno chi gestisce già locanda o chiesa. (3) Con **un solo** artigiano la bottega produce ×1, senza artigiani resta **vacant** e non produce.
- **CONTRATTO:** il lavorante è il **secondo adulto** di una casa L2 (`householdHeadIds[1]`), preso dalle case L2 più vicine; il primo adulto tiene la bottega di casa. Una casa promossa da L2 a L3 mercante trasforma la sua bottega in avanzata e mantiene il mestiere. I ricavi del sabato si dividono fra le botteghe dello stesso bene in proporzione alla produzione. Nessuna moneta creata.
- **STANZE L2 (20/11, scelta del product owner):** il piano terra L2 è una casa-bottega: bancone su strada, angolo della famiglia (focolare e tavolo) e postazione compatta del mestiere; i letti sono al piano superiore. Le L3 tengono la bottega completa.

## D-WEB-GUEST-261119 — Guest singleplayer, splash seed e login unico opzionale (19/11/2026)

- **DECISO dal product owner:** il login al sito/gioco e **facoltativo**; esiste una sola identita persistente CONQUER per l'utente registrato, usata su entrambi i client.
- **DECISO:** `Play as Guest` NON e un ingresso anonimo nel multiplayer. E una nuova sessione **singleplayer del Builder**, che genera un territorio tramite **random seed**. Va sviluppato un **nuovo splash screen** per impostare i parametri di partita prima della generazione.
- **CONTRATTO:** `Play in Browser` distingue `Guest` da `Sign in`. Un account autenticato non implica partecipazione a una campagna: permessi multiplayer separati per campagna/feudo secondo `MULTIPLAYER-SERVER-SCOPE.md` e `REMOTE-CONTROL-SCOPE.md`. Lobby pubblica futura: solo statistiche aggregate, senza dati privati.
- **PROPOSTO/DA VALIDARE:** seed manuale, pulsante `Reroll`, bioma selezionabile, difficolta soltanto se supportata, slot locali distinti, importazione Guest→Account consensuale, Auth centralizzata con Supabase gia presente nel runtime, strategia sessione cross-origin e cloud saves. Nessuna di queste modalita e dichiarata implementata.
- **STATO TECNICO:** `src/settlement-app-bootstrap.js` avvia direttamente `loadLocal()` e `initSupabase()`; `index.html` espone `newMapBtn`; `src/settlement-app-persistence.js` contiene salvataggi locali e un'integrazione Supabase session/cloud. Il nuovo splash va sviluppato e verificato; nessuna modifica a runtime o database in questa PR.
- **SRS aggiornata:** [WEBSITE-SRS.md](../WEBSITE-SRS.md) v0.3. Questa decisione integra D-WEB-261119 senza modificare i contratti del multiplayer.


## D-WEB-261119 — Sito pubblico CONQUER: direzione confermata (19/11/2026)

- **DECISO dal product owner:** identita visuale del sito medievale sobria e moderna; contenuti pubblici della prima release solo in inglese; accesso al prototipo **giocabile direttamente nel browser** come CTA principale.
- **CONTRATTO DI PRODOTTO:** il sito marketing e il runtime del gioco restano componenti distinti; niente riscrittura del motore, nessuna build interna presentata come giocabile al pubblico. Il gioco attuale richiede WebGL2 (D-RENDER-3D-261111), quindi sono obbligatori gate di compatibilita e QA prima della pubblicazione.
- **PROPOSTO (non deciso):** sito statico, deploy separato dal runtime, Astro/Vercel e newsletter gestita; repo dedicato o monorepo da scegliere dopo audit W-M0.
- **STATO:** solo specifica/documentazione, nessun sito nuovo ne build giocabile pubblicata da questa decisione. Specifica completa: [WEBSITE-SRS.md](../WEBSITE-SRS.md), versione 0.3.


## D-MIL-FIG-261117 — Chi combatte e come si riconosce (17/11/2026)

- **DECISO dal product owner (17/11/2026), sostituisce «L3/L4 non combattono mai» dello stesso giorno:** ruolo di combattimento dei maschi adulti per classe della casa: **L1 fanti di leva** (lancia e scudo), **L2 arcieri di leva** (arco), **L3 uomini d'arme**, **L4 cavalieri**. Solo la leva (L1/L2) risponde all'allarme e alla leva straordinaria.
- **DA DEFINIRE dal product owner («poi ti spiego»):** come vengono chiamati in campo uomini d'arme L3 e cavalieri L4; finché non è deciso, all'allarme si riparano con donne e bambini.
- **DECISO dal product owner (17/11/2026), uomo d'arme L3:** combatte a piedi, gambeson di cuoio trapuntato, braccia e piedi in acciaio, niente mantello né scudo. Livrea: **variante F**, gonnello corto con lo stemma del regno. **Elmo e arma casuali per persona** (stabili): l'elmo è uno di quelli dei cavalieri (elmo a staio, barbuta, cappello d'arme, elmo a nasale, cervelliera), senza il cimiero del cavaliere; l'arma è una fra alabarda, ascia a due mani, martello a due mani, spada a due mani.
- **DECISO dal product owner (17/11/2026):** tre figure militari distinte. Guardie (pattuglia): lancia, niente scudo. Picchieri (squadra): lancia e scudo; il primo è l'araldo del reggimento, l'unico con lo stendardo, che porta al posto della lancia; stendardo 3 volte la vecchia bandierina. Leva: abiti da popolano più cappuccio con i colori dello stemma, con lancia e scudo oppure arco. La lancia sta nella mano destra del soldato (lato sinistro dello schermo, la figura guarda chi osserva).
- **DECISO dal product owner (17/11/2026), cavalieri L4:** emblema sull'elmo e mantello. Il cimiero (rivisto sullo stesso giorno, dai riferimenti del product owner, al posto del ventaglio) è una figura su un torciglio nei due colori, con il mantellino che ricade dietro l'elmo; figura casuale e stabile per cavaliere fra ali, corna di cervo, corna, aquila, corona; su qualsiasi elmo, a cavallo e a piedi; a piedi spada e scudo (spada nella mano destra, lato sinistro dello schermo). I cavalieri smontati sono nel torneo (duellanti a piedi, nei colori della coppia) e nel campo di addestramento.
- **CONTRATTO TECNICO:** `combatRole(house,resident)` e `COMBAT_ROLE_BY_LEVEL` in `settlement-combat.js` (esportati da `ConquerCombat`); `canFight` = ruoli di leva, unica regola per allarme e leva. Figure `spearman` / `pikeman` / `herald` / `manAtArms`, `drawLevyFigure` (arco per gli L2). Protetto da `qa/combat-figures-roles-regression.cjs`.
- **STATO:** implementato su `fix/squad-pikemen-shield`, non in main.

## D-RENDER-3D-261111 — Edifici e fortificazioni solo in 3D; ritiro del renderer 2.5D (11/11/2026)

- **DECISO (utente, 11/11/2026):** edifici, torri, mura, porte ed elementi esterni delle stanze si disegnano solo nel World 3D (WebGL2: `settlement-world3d.js`, mesh di `settlement-castle3d.js` `worldMeshes()`, legno `settlement-wood3d.js`). Il percorso 2.5D painter-sorted (tetti culled, strisce di ordinamento, esterni visti attraverso i muri, es. latrina W1 della PR #155) non si corregge più: si elimina.
- **ECCEZIONI:** scatter (oggetti ambientali) e personaggi a capsule mantengono il loro percorso attuale. Edifici CRIME non toccati.
- **CONTRATTO:** senza WebGL2 il Canvas mostra solo terreno e rete di terra con l'avviso «serve WebGL2»; nessun fallback 2.5D degli edifici. Cantieri: assemblati dalle stesse mesh 3D (`ConquerAssembly`), altrimenti volume dell'impronta; ghost di piazzamento: volume dell'impronta. La geometria condivisa (impronte, merli, tetti, layout stanze/esterni) resta: si eliminano solo le funzioni che dipingono il corpo su Canvas.
- **ESTESO (utente, 17/11/2026, «rimuovi tutti i fallback 2.5»):** il contratto vale per tutto il mondo. Senza WebGL2, o dopo un errore del renderer, il frame è solo l'avviso «Il gioco richiede WebGL2» (niente terreno Canvas né compositore WebGPU). Nessun opt-out: `?world3d=0`, `?renderer=canvas2d`, `?castle3d=1`, `?nightlight=0` e `ConquerWorld3D.setEnabled` sono rimossi. Tutti gli edifici (case, civici, industrie, eventi, moli, banchine, rampe, depositi, legno) seguono la regola dei cantieri e dei ghost delle fortificazioni. Restano fuori, come deciso l'11/11: scatter e figure (le figure dipinte in 2D quando la card 3D non c'è).
- **ASSET LAB:** le catture «Nel gioco» sono frame World 3D; ogni cattura registra `renderer` e il controllo `renderer-3d` fallisce se non è `webgl2`. Piano completo: [RETIRE-25D-PLAN](../RETIRE-25D-PLAN.md).

## D-MELEE-261116 — Mischia contro più nemici (16/11/2026)

- **CONTRATTO TECNICO:** in `ConquerCombatRules.update` ogni nemico a contatto e non impegnato scambia colpi col difensore più vicino; l'energia di mischia si consuma una volta per round per unità; energia 0 vale −1 al combattimento (minimo 1), non 0. Morale (brain) invariato.
- **MOTIVO:** segnalazione del product owner (nessuno moriva contro un branco di lupi): stallo eterno da sfinimento e un solo nemico attivo per difensore.
- **DECISO dal product owner (17/11/2026):** lupi più deboli e fuorilegge alla scala dei soldati. Sulla scala D-060 (#258) valori adottati: lupo 5 PV combattimento 2; orso 14 PV combattimento 2 armatura 1 danno 2 (riscalato perché invincibile); fuorilegge lasciati ai valori di #258 (ascia 6, guardia 8, arciere 5), già alla scala dei soldati. Aggiorna i numeri del lupo di D-060.
- **STATO:** implementato su `fix/outlaw-combat-stats`, non in main.

## D-THREATS-261116 — Generatore di minacce (16/11/2026)

- **DECISO dal product owner:** lupi, orso, briganti, banditi e predoni compaiono tramite un **generatore di eventi** a **probabilità + condizioni** (tiro giornaliero, probabilità dipendente dallo stato dell'insediamento, tempi di quiete); **difficoltà a 3 livelli** (Tranquilla / Normale / Dura) che cambia frequenza e dimensione delle bande, scelta e salvata nella partita; il giocatore è avvisato con **avviso + registro** (pulsante «Vai» sul posto).
- **DECISO dal product owner (16/11/2026):** le minacce devono essere **rare** (un orso tre volte l'anno, o tre razzie, è troppo). Obiettivo adottato: ~5 eventi l'anno a Normale, orso circa uno ogni 3 anni.
- **PROPOSTO (valori provvisori):** probabilità di base, moltiplicatori, grazia e quiete descritti in [STATUS](STATUS.md); al massimo una minaccia al giorno; tiri deterministici per seme e giorno.
- **CONTRATTO TECNICO:** `ConquerThreats` decide *quando*; `ConquerWolves` e `ConquerOutlaws` decidono *dove* e *come*. Stato in `combat.threats` (difficoltà, ultimo giorno tirato, ultime comparse, registro).
- **STATO:** implementato su `feature/wildlife-outlaws`, non in main.

## D-OUTLAWS-261116 — Fuorilegge: briganti, banditi, predoni (16/11/2026)

- **DECISO dal product owner:** i banditi sono di **tre tipi**. **Briganti**: assediano una delle strade e rubano a mercanti e carovane, con conseguente riduzione degli scambi. **Banditi**: hanno un covo stabile (di solito in un bosco) fatto di tende e con guardie permanenti. **Predoni**: invadono il territorio per depredare gli edifici periferici, **non** per catturare il castello.
- **DECISO dal product owner:** lupi e orso devono essere presenti in partita, non solo in `/camp`.
- **DECISO dal product owner (16/11/2026):** briganti e banditi sono sempre **2/3 con ascia e scudo rotondo e 1/3 con arco**.
- **PROPOSTO (valori provvisori, da bilanciare):** predoni solo ascia e scudo; briganti −40% scambi per strada tenuta (minimo 30%) su vendite settimanali e pedaggio; covo con pizzo settimanale del 5% dell'oro (max 15) restituito alla distruzione; predoni 6 merci rubate a testa su due edifici, ritirata con metà dei caduti; calendario dopo la fondazione 8–16 / 14–24 / 20–30 giorni, ripresa 30–50 / 12–24 / 16–28; una banda per tipo; orso ostile solo vicino alla tana (6U) o a sé (4U).
- **CONTRATTO TECNICO:** i fuorilegge sono nemici di `ConquerCombat` con `faction:'outlaw'`, `outlawBand` e `outlawRole`; le bande sono salvate in `combat.outlaws`. La fauna ha `faction:'wildlife'` e non alza l'allarme delle vedette. `ConquerOutlaws.tradeFactor()` è l'unico moltiplicatore degli scambi dovuto ai fuorilegge.
- **STATO:** implementato su `feature/wildlife-outlaws`, non in main.

## D-MIL-WALL-261115 — Pattuglie delle mura per giro (15/11/2026)

- **DECISO dal product owner:** le pattuglie sulle mura si contano **per giro di mura**, non per segmento; dal pannello se ne assegnano di più o di meno.
- **DECISO dal product owner:** ogni pattuglia delle mura costa **2 soldati della riserva della Caserma**, come le pattuglie White Zone (coerente con D-MIL-RES-261109); un giro nuovo parte con **0 pattuglie**.
- **CONTRATTO TECNICO:** giro = componente connesso di `ConquerWallWalk.graph()`; id del giro `ring:<id muro minore>`. Stato salvato in `State.siege.soldiers.wallPatrols` = `[{walls:[id…], n}]`; una voce va al giro che contiene più muri suoi; voci di giri non percorribili restano dormienti finché un loro muro esiste. Ordine di copertura della riserva: spedizioni, avamposti, vedette, pattuglie White Zone, pattuglie delle mura. Massimo per giro: una pattuglia ogni 4U (almeno 1). `/camp` invariato.
- **STATO:** implementato su `fix/wall-patrol-rings`, non in main. Le pattuglie delle mura non sono unità di combattimento.

## D-WORLD-SPEED-261115 — Rapporti di velocità strategica terrestri (15/11/2026)

- **DECISO dal product owner:** riferimento comune **fanteria standard = 1×**; **messaggero a piedi = 1×**; **cavalleria standard = 2×**; **messaggero a cavallo = 2×**; **carri di mercanti, rifornimenti e immigrati = 1,5×**. Sono coefficienti sulla **stessa distanza/percorso a parità di condizioni**, riferiti al movimento strategico World/Feudal, non alla velocità di rendering o al combattimento tattico.
- **CONSEGUENZA:** quando mancano cavalli, il messaggero a piedi della decisione D-MSG-FOOT-261115 conserva la partenza possibile ma usa **1× fanteria**, quindi **non** l'ETA del montato. Le ETA sono comunque calcolate dal motore sui percorsi realmente ammessi.
- **VALIDAZIONE DEL REPOSITORY:** `src/settlement-convoys.js` main ha `UNITS_PER_DAY=22` per convogli terrestri; prototipo `messages` ha 22 U/giorno per messaggeri. Queste sono velocità **convenzionali esistenti**, **non** una realizzazione dei rapporti 1×/1,5×/2×. Durante l'integrazione occorre un riferimento World/Feudal condiviso e la verifica di compatibilità/salvataggi.
- **APERTO:** valore assoluto della velocità standard della fanteria, modificatori della tratta (terreno/strade/meteo), convogli misti e scorte, unità non elencate, migrazione delle ETA già in corso. Nessun valore assoluto, modifica runtime o aggiornamento retroattivo di salvataggi deciso.
- **STATO:** solo specifica, implementazione non eseguita. [REMOTE-CONTROL-SCOPE §3g](../REMOTE-CONTROL-SCOPE.md), [MARCH](../march.md), [CONVOYS](../convoys-skeleton.md), [SRS mobile v0.15 draft #222](https://github.com/erykwest/CONQUER/pull/222).


## D-MSG-FOOT-261115 — Messaggero a piedi in assenza di cavalli (15/11/2026)

- **DECISO dal product owner:** il messaggero terrestre può essere **a cavallo oppure a piedi**. Quando **non ci sono cavalli disponibili**, i messaggi, gli ordini e gli allarmi automatici (compreso quello generato all'invasione) possono partire con un **messaggero a piedi**, senza perdere la spedizione per la sola mancanza della cavalcatura.
- **TEMPO SIMULATO:** il recapito deve seguire il tragitto e la modalità effettiva di spostamento. Non è immediato e **non presume la stessa velocità del cavallo**. Velocità, requisiti di portatore, costi e consumi restano da definire.
- **ASSEDIO:** il messaggero a piedi **non aggira** il blocco: in stato SOTTO ASSEDIO, **nessun messaggero terrestre a piedi o a cavallo entra né esce dal feudo**. Rimane distinto il piccione in uscita, consentito e non intercettabile con canale operativo.
- **STATO:** design, non implementazione del world multiplayer. La branch `messages` rappresenta attualmente un figurante montato e tempi astratti, non dimostra il vettore pedone implementato. [REMOTE-CONTROL-SCOPE](../REMOTE-CONTROL-SCOPE.md), [MARCH](../march.md), [SRS mobile v0.14 draft PR #222](https://github.com/erykwest/CONQUER/pull/222).

## D-MP-PUBLIC-261115 — Lobby anonima: solo statistiche generali server (15/11/2026)

- **DECISO dal product owner:** senza login sono pubbliche **solo le statistiche generali e aggregate dei server**. La lobby può mostrare conteggi giocatori/bot, capienza, età/fase della partita, stato delle iscrizioni, livello massimo aggregato, disponibilità numerica di ingressi idonei e orari del server.
- **NON PUBBLICI:** mappe politiche/regionali delle campagne in corso, confini e proprietari, classifiche nominali, dati dei singoli insediamenti, eserciti, risorse, messaggi, rapporti, diplomazia o posizioni precise di spawn. I KPI di un feudo e il remote control richiedono autenticazione e autorizzazione su quella campagna.
- **NON CAMBIA:** Home informativa, guide e Codex/Wiki restano pubblici e senza login; la limitazione riguarda i **dati dinamici delle campagne**.
- **APERTO:** scelta precisa dei KPI aggregati, caching/aggiornamento e permessi di visibilità interna secondo ruoli feudali. **STATO:** decisione di design, non implementata. [Specifica server](../MULTIPLAYER-SERVER-SCOPE.md#3-lobby-e-scoperta-delle-partite), [hub](../REMOTE-CONTROL-SCOPE.md).


### 2026-11-12 — La quota collinare non impone una griglia

La copertura minima deve essere raggiunta mantenendo varietà di superfici, contorni, rotazioni e distanze dei rilievi. Vietata la disposizione a file fisse come scorciatoia per soddisfare il 30%. Le catene montuose seguono il bordo regionale come direttrice, con dispersione longitudinale e trasversale delle singole cime; la medesima geometria è trasformata coerentemente per nord/est/sud/ovest.

### 2026-11-12 — Bioma terrestre e proprietà dei confini

Il terreno regionale hills corrisponde al bioma locale Colline, non Montagne. I quattro biomi terrestri sono Pianura, Colline (Valle alias), Foresta e Palude. Le catene montuose derivano dai bordi regionali espliciti/automatici e sono trasmesse in mountainSides; fiumi e costa restano proprietà additive della zona. Colline richiede 4–8 rilievi, almeno 30% di copertura, boschi 20–30% (target 25%) e 1–3 torrenti con attivazione 100%. Conservata l'eccezione zero torrenti per isole e penisole. Numero dei rilievi e quota di superficie sono vincoli distinti; non si aggiungono oltre otto rilievi per raggiungere la superficie.

### 2026-11-12 — Valle equivale a Colline; quantità 4–8

Valle è un alias compatibile di Colline nella generazione: stessa ricetta 4–8 rilievi H2–3 e normalizzazione dei seed e dei vicini, senza catene montuose proprie. Mare e Lago hanno un gate indipendente del 20% per 1–2 colline H1–2 sulle porzioni emerse; rimangono celle regionali non selezionabili. Il vecchio nome Vallata resta leggibile nei salvataggi/demo.

### 2026-11-12 — Idrologia e orografia costiera

Isole e penisole non generano torrenti e non accettano affluenti regionali di tipo torrente; la regola si applica a ogni bioma terrestre. I fiumi restano governati dalla rete regionale. I rilievi vengono accostati alle sponde effettive prima della composizione idrologica, preservando le quote e lo spazio dell'insediamento.

### 2026-11-12 — Rilievi delle terre circondate dall'acqua

Tre o quattro vicini cardinali dello stesso tipo mare/lago qualificano rispettivamente una penisola o un'isola. La ricetta centrale terrestre riceve tre colline di altezza 2–3, vicina alle 3–4 del bioma Colline, senza sostituire il bioma della vegetazione. Colline, Montagne e Valle mantengono la propria orografia. L'adattamento alle sponde ha precedenza sui rilievi.

## REG-UPRIGHT-SHRUBS - Orientamento dei cespugli (12/11/2026)

In 3D i cespugli boschivi sono billboard verticali con profondita reale, come gli alberi, e non fanno parte della texture del suolo. Il flip sinistra/destra dipende stabilmente da seed e posizione nella griglia, senza rimescolare geometria o quantita. Stessa orientazione nel fallback 2D.

## REG-REAL-FOREST-SHRUBS - Cespugli distinti dalla trama (12/11/2026)

I cespugli richiesti sono elementi visibili con sagoma propria, non la texture del terreno. Si riusano i sette SVG dei cespugli gia presenti: distribuzione deterministica separata dagli alberi e non moltiplicata dal loro aumento di densita. Alberi e cespugli condividono ordine di profondita, quota e occlusione; restano esclusi dalle superfici ripide. Sono decorativi all interno dei poligoni boschivi esistenti e non alterano l economia.

## REG-TREE-DENSITY - Alberi e sottobosco distinti (12/11/2026)

Aumenta soltanto il numero di alberi: target 2.5x nella stessa area boscosa. Cespugli/scatter e dettaglio procedurale del sottobosco mantengono le quantita; il dettaglio sui rilievi torna alla piena visibilita con ombreggiatura separata. Esclusione assoluta delle superfici ripide e rispetto di 1.1U attorno alle radici rispetto alle scarpate. Restano ammessi sommita e pendii dolci. Coperture dei biomi e geometrie del terreno invariate.

## REG-WOODED-RELIEF - Boschi sui rilievi (12/11/2026)

Il bosco puo occupare sommita e pendii dolci, restando escluso dalle pareti rocciose ripide. Questo aggiorna la precedente esclusione totale bosco/collina: acqua stagnante e corsi restano separati dai rilievi. Rendering per superficie con quota e luce del versante, tronchi verticali e occlusione dei rilievi davanti agli alberi. Densita invariata sulle superfici piane e diradata sui pendii; stessi asset. Il contenimento boschivo esclude le scarpate rocciose anche per i validatori esistenti, senza cambiare produzione o regole economiche. Le vecchie radure salvate restano preservate.

## REG-LANDSCAPE-ORDER - Priorita geometrica (12/11/2026)

I rilievi vengono fissati prima dei corsi d acqua; fiumi e torrenti devono aggirarli con tutta la larghezza della sponda, senza eliminare le colline. Confluenze e foci vengono definite prima del riempimento vegetale e palustre. Boschi, stagni e acquitrini evitano rilievi e rete definitiva, anche nei settori ereditati. Mare e grandi laghi restano ricevitori geografici della rete. In casi senza percorso libero, un corso incompatibile viene scartato senza modificare il rilievo. Le frequenze e i target di copertura restano quelli concordati. Economia invariata, gestita nell altro branch.

## REG-SPORADIC-HILLS - Frequenza dei rilievi (11/11/2026)

La frequenza indica la probabilita di un territorio con colline, non la percentuale della superficie: Pianura 1/3 (1-2 rilievi), Foresta 1/2 (2-3), Palude 1/4 (uno). Seed separato dalla rete idrografica, stesso risultato a ogni rigenerazione. I vincoli geometrici restano prioritari nelle zone costiere e limitrofe. Gli acquitrini lasciano asciutti rilievi e versanti; le scarpate reali restano compatibili con gli attuali validatori estrattivi. L economia resta di competenza dell altro branch. Questa iterazione modifica distribuzione e quantità, usando la geometria terrazzata esistente.

## REG-ORGANIC-COAST - Isole e penisole (11/11/2026)

Con tre o quattro lati di mare oppure di lago, la costa non e limitata alle fasce di blending: un contorno ovale deformato dal seed determina i poligoni mare/terra. Isole racchiuse dal mare, penisole collegate al lato terrestre indicato dai vicini. Il centro insediativo resta asciutto; i margini della buildable zone possono essere costieri. Restano invariati golfo a un lato e promontorio a due lati. Nessuna modifica alle probabilita dei biomi o ai paesaggi gia salvati.

## REG-SWAMP-BALANCE - Copertura Palude (11/11/2026)

Il bilanciamento sostituisce il numero prefissato di acquitrini: obiettivo 25% acqua stagnante e 25% boschi, entrambi nell intervallo 20-30% della superficie palustre; il resto rimane aperto, salvo corsi d acqua. Le percentuali si misurano sulla porzione del bioma, distinguendo centro e vicini; le fasce interpolate raccordano i target. I poligoni condividono rendering e collisione. Il conteggio delle macchie deriva dalla geometria, non e un target. Pianura resta al 20% di boschi.

## REG-MARSH — Acquitrini e mulino ad acqua (11/11/2026)

La Palude contiene acquitrini: specchi di acqua stagnante marrone-verde, con sponde fangose, canneti e vegetazione galleggiante. Sono elementi naturali, non un nuovo bioma; implementati come pond con waterBodyKind=marsh, quindi non edificabili. Restano distinti dai laghi e dagli stagni ordinari; i corsi non vengono forzati a sfociare in un acquitrino. Il mulino ad acqua si orienta e si valida esclusivamente sulle rive di fiumi e torrenti: mare, laghi, stagni e acquitrini non sono sorgenti ammesse, e l impronta deve restare fuori da tutte queste acque. Quantita palustri ancora quelle attuali, senza nuovo bilanciamento percentuale. Nessuna rigenerazione dei salvataggi esistenti.

## REG-FLOW-30 — Verso del primario e confluenze (11/11/2026)

Sostituisce il precedente angolo retto: ingresso di default a 30 gradi rispetto alla tangente del primario nel verso di valle, senza immissioni controcorrente. Il verso dei punti del primario rappresenta monte-verso-valle. Priorita: foce locale, vettore del tratto regionale ricavato dalla rete verso mare/lago, distanza dalle sorgenti quando non raggiunge acqua, fallback deterministico dal seed. Il vettore regionale orienta il percorso locale esistente, senza cambiarne il piazzamento. Curve affluenti raccordate con continuita tangenziale a un terminale di 9U. Restano primario unico (precedenza al fiume), sbocchi distanziati, lati alternati e vincoli contro incroci e parallelismi. Nessuna rigenerazione dei salvataggi esistenti.

## REG-STREAM-T-HIERARCHY — Primario e affluenti a T (10/11/2026)

Con piu corsi, uno solo e primario: un fiume ha sempre precedenza sui torrenti. Gli altri corsi confluiscono direttamente nel primario a T, con sbocchi distinti, distanti almeno 28U lungo il corso e 18U in linea d aria. Vietati torrenti autonomi paralleli, incroci a X e confluenze multiple nello stesso punto. Le curve affluenti sono costruite dallo sbocco con terminale perpendicolare, lati alternati e controlli su altre acque e rilievi. Il coseno assoluto con l asse complessivo del primario non supera .75; tra le direzioni degli affluenti non supera .86. In mancanza di spazio si omette l affluente. Il limite 0–3 dei torrenti e le probabilita restano invariati. Le sponde definitive sostituiscono i tagli boschivi provvisori.

## REG-STREAMS-0-3 — Numero dei torrenti (10/11/2026)

Nuove mappe: estrazione uniforme tra zero e tre dopo il gate stream della ricetta. Il gate resta .45 in Pianura e 1 in Foresta/Montagne/Palude: le probabilita finali teoriche sono rispettivamente 66.25/11.25/11.25/11.25% e 25/25/25/25% per 0/1/2/3 torrenti. Gli scarti per vincoli geometrici possono ridurre il numero. Richieste esplicite della rete regionale condividono il limite di tre torrenti; non limitano i fiumi regionali. Gli affluenti terminano al primo incrocio, senza attraversamenti ripetuti del ricevente. Boschi calibrati dopo la geometria finale dell’acqua.

## REG-PLAINS-WOODS-20 — Boschi in Pianura (10/11/2026)

Boschi indica la copertura vegetale, Foresta il bioma. Nelle nuove mappe Pianura il target dei boschi e il 20% della superficie della pianura, inclusi nel denominatore i terreni occupati da altri elementi. Centro e pianure ereditate sono calibrati separatamente; le fasce interpolano i contributi dei biomi. Vincoli di acqua, rilievo e spazio iniziale hanno priorita. La discretizzazione e lo smoothing ammettono una tolleranza geometrica, verificata nei test entro 1.5 punti percentuali. Nessuna rigenerazione dei salvataggi.

## REG-SEA-DELTA-30 — Lago diretto, mare ramificato (10/11/2026)

La regola aggiornata sostituisce il precedente delta nell’ultimo 20% per entrambi i riceventi: lago con singolo sbocco diretto, mare con distributari nel 30% finale. Percentuale misurata lungo il corso, non per numero di vertici. Scelta progettuale esplicita: lo studio di Seybold et al. descrive anche delta lacustri; la loro esclusione qui e una regola del gioco, non una conclusione del paper. Riferimento: https://www.pnas.org/doi/10.1073/pnas.0705265104 ; versione autori letta https://arxiv.org/html/0711.3283v1. Il modello del gioco resta geometrico e deterministico.

## REG-WATER-SURFACE — Continuita dell’acqua e delta (10/11/2026)

I contorni delle singole acque non devono comparire dentro un’altra acqua: tutti i bordi precedono i riempimenti nel layer condiviso. Il lago ha una propria fascia di sponda sulle rive reali e sulle isole, non sul limite artificiale del mondo. Delta fluviale: due distributari nell’ultimo 20% misurato per lunghezza d’arco, piu stretti e con sbocchi reali nel corpo ricevente. Nessun cambiamento alla geometria dei salvataggi gia esistenti; i delta generati mantengono le proprie larghezze al caricamento.

## REG-WATER-NETWORK — Biomi e rete idrografica (09/11/2026)

Bioma terrestre regionale ereditato nella zona: Pianura, Foresta, Montagne, Palude. Mare e Lago sono celle acquatiche escluse dalla selezione e apertura; costa, valle, colline e fiume descrivono morfologia/idrografia, senza ulteriori scelte locali di bioma. Le ricette legacy restano leggibili per compatibilita. Confluenza solo dove il grafo regionale ha una diramazione, non per ogni coppia di lati fluviali. L’affluente termina sul corso ricevente; la foce nel corpo acqua ricevente. Laghi distinti da piccoli stagni: nessuna foce automatica in un normale stagno. Raccordi geometrici deterministici, non simulazione di portata, erosione o quota di bacino. La palude richiede un successivo bilanciamento visivo di acqua/vegetazione.

## REG-MOUNTAIN-UNIFORM — Posizionamento anche con biomi uguali (06/11/2026)

L’uguaglianza dei biomi non permette di saltare la composizione montana: la ricetta legacy non equivale alla distribuzione esplicita di otto settori montuosi. La composizione va attivata con contesto montano completo anche se centro e vicini sono tutti Montagne. Caso di regressione T297, seed 1555837107.

## REG-MOUNTAIN-VARIATION — Catena irregolare (06/11/2026)

Correzione richiesta: mantenere il raddoppio ma rimuovere l’effetto coppia. Distribuzione continua lungo i settori scelti con posizioni e dimensioni variabili; nei limitrofi sagome indipendenti e distanza variabile, fianchi ancora intersecati. Pendenze 37–63 gradi (prima 40–60), maggiore escursione dei raggi e quindi delle altezze, senza cambiare il taglio al confine.

## REG-MOUNTAIN-DENSITY — Massicci e taglio al bordo (06/11/2026)

Richiesta: raddoppiare le montagne, farle intersecare e tagliarle al confine come le colline. Coppie di cime per settore/massiccio, non rilievi isolati con distanza minima. Conservare il cono originale, ritagliare impronta e facce al quadrato del mondo interpolando Z; chiudere i tagli con sezioni verticali. Stesso dato geometrico per i due renderer. Salvataggi conservati; applicazione alla generazione delle nuove mappe.

## REG-COAST-SHAPES — Morfologia costiera (06/11/2026)

Richiesta utente: 1 lato mare produce golfi; 2 lati adiacenti un promontorio roccioso al loro angolo e golfi sui due fronti; 3 lati una penisola; 4 lati un’isola. Per due lati opposti non esiste un angolo comune: conservare due coste a golfo. Deformazione deterministica nelle fasce di blending, senza sommergere il centro terrestre o cambiare i corner diagonali puri. Le rocce del promontorio sono ostacoli reali. Mare non selezionabile nella regionale (chiarimento esplicito); laghi selezionabili.

## REG-EIGHT-BIOMES — Campioni direzionali (06/11/2026)

Otto direzioni locali non implicano otto confinanti Voronoi distinti: un raggio dal centroide identifica il territorio oltre il primo bordo. Lo stesso confinante puo occupare piu direzioni. Al bordo del mondo si prolunga il terreno selezionato. Fasce 25/25/100/25/25 U e diagonali indipendenti; pesi condivisi tra terreno e componenti. I poligoni composti sono usati da rendering e collisioni. I servizi costieri esistenti ricevono la costa continua principale di ciascun mare; gestione portuale di tutte le coste disconnesse resta fuori da questa iterazione.

## REG-CENTRAL-BIOME — Prima la cella centrale (05/11/2026)

Scelta esplicita: correggere prima il bioma centrale, rinviando gli otto vicini. Il terreno della cella determina la ricetta locale; i fiumi restano elementi aggiuntivi di confine. Contesto mancante: errore visibile, mai Pianura implicita. Specifica: docs/REGIONAL-BIOME-SECTORS-PREVIEW.md.

## REG-BIOME-RIVER2 — Morfologia dei meandri (05/11/2026, branch sperimentale)

Richiesto: eliminare il pattern ripetuto e usare il riferimento geometrico [Division by Zero](https://divisbyzero.com/2009/11/26/the-geometry-of-meandering-rivers/). Implementazione nel branch: integrazione per lunghezza del corso, raggi proporzionati alla larghezza (2–3w), parametri delle anse variabili per seed; mantenere ingresso nella buildable zone di almeno 25 px sul riferimento 600 px. Riferimento empirico, non simulazione idraulica. I salvataggi conservano la geometria precedente. [Specifica](../REGIONAL-BIOME-SECTORS-PREVIEW.md).

## D-SIEGE-ATTACK-CONFIG-261114 — Due allarmi d'attacco automatici configurabili (14/11/2026)

- **CHIARIMENTO ESPLICITO del product owner:** il messaggero d'invasione al **governante assente** è l'**allarme base**; l'allarme al signore superiore **non è un semplice destinatario alternativo né un fallback**.
- **DECISO:** il signore interessato alla ricezione degli avvisi può impostare **due funzioni distinte**, con etichette **«Allerta sempre il signore in caso di attacco»** (avviso automatico aggiuntivo verso il **signore superiore della catena feudale**) e **«Allerta sempre gli alleati in caso di attacco»** (avviso automatico aggiuntivo verso **gli alleati effettivi**).
- **DECISO:** i due controlli sono **indipendenti** e possono coesistere. Disabilitarli impedisce i rispettivi avvisi aggiuntivi, **non** l'allarme base. Il singolo evento non trasmette conoscenza istantanea: destinatari, permessi e tempi di viaggio seguono la simulazione e il blocco in assedio (messaggeri né entrano né escono, piccioni in uscita consentiti e non intercettabili se operativi).
- **NON CONFONDERE** queste funzioni con le preferenze di push Android/iOS (D-MOB-PUSH-261114), che agiscono **solo sulla notifica al dispositivo dopo che l'evento è conoscibile**.
- **APERTO:** criterio esatto di «attacco» rispetto a «invasione»; chi modifica i due flag e a che livello (personaggio/feudo/campagna), la precisa localizzazione del signore, i legami di alleanza validi, eventuali duplicati, vettore utilizzabile per ciascun flusso e recapito in caso di assedio. Non imporre flag attivi di default senza ulteriore decisione.
- **STATO:** solo documentazione, nessun motore di gioco modificato. Corregge D-SIEGE-ALERT-RECIPIENT-261114; [SRS v0.13 in draft PR #222](https://github.com/erykwest/CONQUER/pull/222), [REMOTE-CONTROL-SCOPE](../REMOTE-CONTROL-SCOPE.md).


## D-SIEGE-ALERT-RECIPIENT-261114 — Destinatari feudali degli allarmi d'invasione (14/11/2026) — INTERPRETAZIONE SUPERATA DA D-SIEGE-ATTACK-CONFIG-261114

- **INTERPRETAZIONE STORICA SUPERATA:** inizialmente si era inteso il **governante assente** o il **signore superiore** come due destinatari alternativi dello stesso allarme. Il product owner ha poi chiarito in **D-SIEGE-ATTACK-CONFIG-261114** che il governante assente riceve l'allarme base, mentre il superiore è raggiunto tramite un **flusso aggiuntivo configurabile**, separato da quello verso gli alleati.
- **CONTRATTO:** governante, presenza e superiore devono essere risolti dal **modello feudale autorevole della stessa campagna**. L'app/browser non possono leggere in diretta un'invasione sconosciuta al personaggio: l'informazione viene ricevuta **solo dopo il tempo simulato di recapito** del messaggero.
- **SUPERATO da D-SIEGE-ATTACK-CONFIG-261114:** il superiore feudale non è fallback dell'allarme base, ma destinatario di un **avviso aggiuntivo configurabile**, distinto da quello per gli alleati. Rimangono aperti il grado gerarchico, la sede/percorso e la gestione di attacchi concomitanti.
- **RESTA DECISO:** blocco di ingresso/uscita dei messaggeri durante assedio; piccioni in uscita non intercettabili, con rete disponibile; allarme automatico per ogni nuova invasione solo quando la partenza è possibile. Q-09 resta parzialmente definita.
- **STATO:** documentazione; nessun codice di gioco o schema modificato. [REMOTE-CONTROL-SCOPE](../REMOTE-CONTROL-SCOPE.md), [MARCH](../march.md), [SRS mobile v0.12 draft PR #222](https://github.com/erykwest/CONQUER/pull/222).


## D-SIEGE-COMMS-UPDATE-261114 — Blocco bidirezionale e messaggero automatico all'invasione (14/11/2026)

- **DECISO dal product owner:** nello stato **SOTTO ASSEDIO** i messaggeri ordinari **non possono entrare né uscire** dal feudo. Il divieto di ingresso impedisce anche la consegna di comunicazioni all'interno. Il blocco viene verificato lato server, non solo dall'app.
- **DECISO:** **ogni nuova invasione di territorio** provoca **automaticamente la partenza di un messaggero d'allarme**, senza intervento del giocatore, purché sia ancora possibile far partire un messaggero; è una lettera fisica soggetta a tempo simulato di recapito, **non una notifica remota istantanea**.
- **RESTA DECISO:** invasione distinta dall'assedio; l'invasione non applica automaticamente il blocco postale d'assedio. Sotto assedio i **piccioni in uscita restano consentiti e non intercettabili**, se esiste un canale operativo.
- **SALVAGUARDIA TECNICA PROPOSTA:** un messaggero d'allarme per **evento di invasione distinto**, non uno ogni tick/refresh/retry; non bypassare il blocco quando l'assedio impedisce già la partenza.
- **APERTO:** destinatario/route dell'allarme, concorrenza invasione/assedio nello stesso tick, rischi durante invasione, sorte dei messaggeri già in viaggio (non possono entrare ma attendono/deviano/tornano?), prerequisiti canale piccioni, ordini sotto assedio. **Q-09 resta parzialmente definita.**
- **STATO:** solo specifica, non implementata. Integra D-SIEGE-COMMS-261114; [REMOTE-CONTROL-SCOPE](../REMOTE-CONTROL-SCOPE.md), [MARCH](../march.md), [SRS mobile v0.11 nella PR draft #222](https://github.com/erykwest/CONQUER/pull/222).


## D-SIEGE-COMMS-261114 — Invasione e assedio: uscita di messaggeri e piccioni (14/11/2026)

- **DECISO dal product owner:** distinguere gli stati **INVASO** e **SOTTO ASSEDIO**. La sola invasione del territorio **non** applica automaticamente il blocco dei messaggeri previsto per l'assedio.
- **DECISO — stato SOTTO ASSEDIO:** **non possono partire messaggeri ordinari dal feudo assediato**. I **piccioni possono uscire e non sono intercettabili**; restano il tempo simulato di consegna e l'eventuale necessità di un canale/piccionaia disponibile. Nessun invio fittizio quando il vettore non esiste.
- **CONTRATTO:** l'ammissibilità della partenza è verificata dal server autorevole in base allo stato del feudo; dashboard web/mobile e API non aggirano il blocco, né anticipano le informazioni recapitabili tramite piccione. Stadio `raiding/siege` di MARCH e trasporti della branch `messages` sono precedenti tecnici, **non** implementazione server pronta.
- **SUPERATO IN PARTE da D-SIEGE-COMMS-UPDATE-261114:** ora è **DECISO** che i messaggeri **non entrano né escono** durante un assedio e che ad ogni nuova invasione parte automaticamente un messaggero d'allarme quando possibile. **RESTANO APERTI:** criterio invasione→assedio, rischi durante invasione, sorte dei vettori già in viaggio, destinatario dell'allarme, piccionaie e ordini sotto assedio. Q-09 parzialmente risolta.
- **STATO:** design, nessuna modifica al gameplay. [REMOTE-CONTROL-SCOPE](../REMOTE-CONTROL-SCOPE.md), [MARCH](../march.md), [SRS mobile v0.10 draft PR #222](https://github.com/erykwest/CONQUER/pull/222).


## D-MOB-CODEBASE-261114 — Unica codebase Android/iOS (14/11/2026)

- **DECISO dal product owner (Q-07):** realizzare **un'unica base di codice applicativa mobile** per Android e iOS, evitando due implementazioni separate. Sono ammessi adapter e configurazioni specifici delle piattaforme per permessi, notifiche, build e distribuzione.
- **CONTRATTO:** i client mobili utilizzano le **stesse API autorevoli** del browser per account/campagna/personaggio, KPI, ordini, messaggeri, diplomazia, logistica e permessi. Nessuna seconda simulazione e nessuna duplicazione delle regole di governo del feudo.
- **NON DECISO:** framework (Flutter, React Native o altro), condivisione della UI mobile con quella web, versioni OS supportate, pipeline e target di pubblicazione. La decisione non equivale a scegliere uno stack.
- **STATO:** solo documentazione. [REMOTE-CONTROL-SCOPE](../REMOTE-CONTROL-SCOPE.md), [SRS mobile v0.8 nella draft PR #222](https://github.com/erykwest/CONQUER/pull/222). Nessun codice o milestone cambiati.


## D-FEUD-CHAR-261114 — Un personaggio per campagna, governo tramite presenza o messaggeri (14/11/2026)

- **DECISO dal product owner:** **un solo personaggio per account in ciascuna campagna**, ma il personaggio può controllare e amministrare **più feudi/territori**. L'account può partecipare a più campagne con un personaggio distinto in ciascuna; più feudi non richiedono più slot giocatore.
- **DECISO — presenza fisica:** il personaggio si trova in un solo luogo alla volta. Per governare **direttamente** un altro feudo deve **spostarsi** con tempi di viaggio simulati. In alternativa trasmette **ordini attraverso messaggeri o piccioni**, con tempo di trasporto e recapito simulato. La dashboard web/mobile non consente gestione istantanea dei feudi distanti.
- **PRECISAZIONE di D-RC-TIME-261113:** il comando amministrativo applicabile al **primo tick utile** è quello del **feudo in cui è presente il personaggio**. Un ordine destinato a un altro feudo, anche se di proprietà del personaggio, richiede spostamento o corrispondenza; un messaggio recapitato non implica automaticamente l'esecuzione dell'azione, che va verificata dal motore.
- **COERENZA:** la regola dei resoconti dei vassalli rimane invariata (nessun accesso live ai loro dati); l'eventuale visibilità dei feudi **propri** ma distanti non è ancora definita.
- **APERTO:** prerequisiti piccionaie, velocità/costi/rischi dei viaggi, intercettazione, ordini ammessi da lettera, permessi e deleghe ad amministratori, comportamento durante il viaggio e visibilità dati dei feudi lontani.
- **STATO:** solo documentazione. [MULTIPLAYER-SERVER-SCOPE](../MULTIPLAYER-SERVER-SCOPE.md), [REMOTE-CONTROL-SCOPE](../REMOTE-CONTROL-SCOPE.md), [SRS v0.7 draft PR #222](https://github.com/erykwest/CONQUER/pull/222). Nessun codice gameplay o milestone modificati.


## D-MOB-PUSH-261114 — Push: permesso del dispositivo e filtri per categoria (14/11/2026)

- **DECISO dal product owner:** l'app Android/iOS deve richiedere il **permesso push del sistema operativo** e offrire **preferenze di ricezione selettive per categoria**. Entrambi i livelli si applicano: **permesso OS attivo AND categoria abilitata**. Revoca del permesso e disattivazione della categoria impediscono nuovi push corrispondenti.
- **DECISO — non condizionare il gameplay:** posta e avvisi disponibili nell'app restano accessibili anche con i push disabilitati. Le notifiche non possono anticipare il recapito simulato di lettere e resoconti, né esporre dati di feudi dei vassalli non ancora riferiti al sovrano.
- **CATEGORIE PROPOSTE, non approvate come elenco definitivo:** sicurezza/attacchi/assedi, criticità economiche, cantieri, posta/diplomazia, spedizioni, tributi.
- **APERTO:** categorie definitive, stato iniziale dei singoli selettori, filtri globali vs per-campagna, silenziamento/orari quieti, anteprime su schermata bloccata, momento della richiesta del permesso e politica multi-dispositivo. Non presumere un consenso preventivo né selettori inizialmente tutti attivi.
- **STATO:** documentazione e SRS v0.6 in [draft PR #222](https://github.com/erykwest/CONQUER/pull/222), Q-05 risolta nel principio. Nessun runtime, service push o schema implementato; ROADMAP invariata.


## D-RC-PAUSE-261113 — Preparazione di ordini durante pause regionali (13/11/2026)

- **DECISO dal product owner:** durante una **pausa regionale programmata** della campagna il giocatore può **consultare la situazione congelata e preparare ordini** sul proprio feudo via browser/app, purché il servizio sia raggiungibile. L'intero mondo resta fermo: **nessun tick, produzione, costruzione, marcia, recapito o altro progresso temporale**.
- **DECISO:** gli ordini preparati sono **in attesa**, non eseguiti; vengono elaborati al **primo tick utile alla riattivazione**, secondo D-RC-TIME-261113. Accettazione del comando e risultato simulato devono essere distinti. Per spedizioni e carovane la ripresa avvia le attività, non ne anticipa la durata di viaggio.
- **GUARDRAIL TECNICO PROPOSTO:** validare nuovamente permessi, risorse e prerequisiti al tick di applicazione, deduplicare invii e rendere esplicito un eventuale rifiuto. Non trasferire la simulazione sul telefono.
- **APERTO:** catalogo delle operazioni prenotabili, modifica/cancellazione della coda, limiti, ordine e conflitti alla ripresa, messaggi preparati vs spediti, regole di pausa regionali esatte. **Il telefono senza rete/server irraggiungibile è una questione diversa** dalla pausa di un server accessibile; sincronizzazione di ordini offline non decisa.
- **STATO:** documentazione, nessun runtime modificato. [REMOTE-CONTROL-SCOPE](../REMOTE-CONTROL-SCOPE.md) e [SRS mobile v0.5, draft PR #222](https://github.com/erykwest/CONQUER/pull/222). Q-04 risolta nel principio.


## D-RC-VASSAL-REPORTS-261113 — Resoconti dei vassalli a frequenza impostata dal sovrano (13/11/2026)

- **DECISO dal product owner:** un sovrano **non consulta in tempo reale** i KPI economici, militari o patrimoniali dei feudi dei vassalli. Riceve informazioni soltanto attraverso **messaggeri di resoconto**.
- **DECISO:** il sovrano può **impostare la frequenza** con cui riceve i rapporti periodici dei vassalli; ogni rapporto è uno snapshot dei dati alla data simulata di redazione e diventa visibile **solo al recapito simulato**, senza scorciatoie web/mobile o API. I dati del **feudo direttamente governato** rimangono consultabili tramite stato autorevole aggiornato.
- **INTEGRAZIONE:** sulla branch `messages` esiste già una bozza di routine con sorgente/destinazione/frequenza 1/7/30 giorni, ma su feudi esterni astratti: tali intervalli non sono approvati come valori definitivi multiplayer.
- **APERTO:** configurazione unica o specifica per vassallo, frequenze ammesse, costi, sezioni dei rapporti, permessi, eventuali blocchi/intercettazioni e regole durante pause. I privilegi dettagliati non sono definiti.
- **STATO:** solo documentazione. [REMOTE-CONTROL-SCOPE](../REMOTE-CONTROL-SCOPE.md), [SRS mobile v0.4 (draft #222)](https://github.com/erykwest/CONQUER/pull/222). Nessun backend/runtine modificato.


## D-RC-TIME-261113 — Due temporalità per gli ordini remoti (13/11/2026)

- **DECISO dal product owner:** ordini amministrativi impartiti al **proprio feudo** da browser/app sono validati dal server e **applicati al primo tick utile successivo** alla ricezione, senza alcun trasporto fittizio del comando.
- **DECISO:** comunicazioni, richieste e ordini diplomatici **tra feudi** utilizzano i **tempi di invio, trasporto e consegna simulati** della posta feudale; invio ≠ ricezione. Non rendere disponibile al destinatario il contenuto prima della consegna e non consentire scorciatoie tramite API, dashboard o notifiche.
- **DISTINZIONE DI STATO:** accettato/accodato ≠ applicato; la UI non deve anticipare l'esito. Un ordine sul proprio feudo che avvia una spedizione viene registrato al tick successivo, ma **viaggio, intercettazione e arrivo** mantengono i propri tempi simulati.
- **APERTO:** durata fisica del tick e scheduling, comportamento dei comandi durante sospensioni regionali, ordine dei comandi concorrenti e conseguenze al recapito dei singoli tipi di messaggio. Nessuna accelerazione esclusiva di browser o app mobile.
- **STATO:** solo specifica, nessun runtime cambiato. [REMOTE-CONTROL-SCOPE](../REMOTE-CONTROL-SCOPE.md) e [SRS mobile v0.3 nella PR draft #222](https://github.com/erykwest/CONQUER/pull/222). Nessun cambio milestone.


## D-MOB-B-261113 — Prima release pubblica mobile: controllo remoto completo (13/11/2026)

- **DECISO dal product owner — scelta B:** la prima versione **pubblica** dell'app CONQUER per **Android e iOS** deve offrire il **controllo remoto completo** del feudo, non un MVP di sola dashboard/posta o soltanto economico.
- **PERIMETRO OBBLIGATORIO:** account/lobby e partecipazioni multi-campagna con KPI; economia, Job Manager/lavoratori, fisco, gestione e priorità di cantieri **già collocati**, militare strategico/spedizioni, diplomazia, posta feudale `messages`, tributi/carovane e mappa regionale con operazioni strategiche. Ogni operazione deve applicarsi al **medesimo stato autorevole** del browser.
- **ESCLUSO PER DECISIONI PRECEDENTI:** piazzamento geometrico e fortificazioni nel Builder/3D, controllo tattico diretto in battaglia (D-RC-BOUNDARY-261113).
- **DISTINZIONE RELEASE:** alpha e beta interne possono introdurre moduli progressivamente; il lancio pubblico non è accettato finché tutti i domini obbligatori non sono operativi, testati e collegati al backend multiplayer. Non introdurre widget dimostrativi per coprire moduli mancanti.
- **APERTO:** catalogo dettagliato dei comandi, autorizzazioni feudali, stack mobile, tempistiche, notifiche push, cache/offline e test di accettazione di dettaglio. Push e lettura offline non sono stati elevati a Must dalla scelta B.
- **STATO:** solo scope documentale; l'app e il backend non sono implementati. Specifica in [bozza SRS v0.2, PR #222](https://github.com/erykwest/CONQUER/pull/222); la PR resta **draft** finché il resto della SRS non viene approvato. Nessun cambio runtime o milestone.


## D-RC-BOUNDARY-261113 — Confine tra gestione remota e vista 3D (13/11/2026)

- **DECISO dal product owner:** nella main page e nel controllo remoto (browser; in seguito app Android/iOS) sono disponibili **gestione economica, fiscale, militare strategica e diplomatica**, comprese assegnazioni del lavoro, programmazione/priorità dei cantieri, spedizioni, tributi, carovane, messaggi e mappa regionale.
- **DECISO:** la **vista 3D/Builder** resta necessaria per **piazzamento preciso degli edifici**, **progettazione spaziale delle fortificazioni** e **controllo tattico diretto delle battaglie**. Il remote control non duplica il Builder geometrico; programmazione dei cantieri da remoto significa amministrare lavori/progetti già localizzati, non scegliere coordinate o collocare nuove strutture.
- **VINCOLO:** tutti i client usano i medesimi dati e comandi di gioco autorevoli, con permessi per campagna e feudo; non introdurre una seconda simulazione o aggirare disponibilità, costi, tempi e percorsi.
- **APERTO:** inventario esatto dei comandi per ciascun dominio, tempi e conferme di applicazione, permessi feudali, pianificazione amministrativa di strutture non ancora posizionate, UX. Il **confine funzionale principale è approvato**.
- **STATO:** solo documentazione; nessuna modifica al runtime, schema o milestone. [Specifica aggiornata](../REMOTE-CONTROL-SCOPE.md#2a-confine-funzionale-del-remote-control--deciso-13112026).


## D-CAPSULE-261113 — Profondità delle figure dal capsuloide, diverso per persone e animali (13/11/2026)

- **DECISO (product owner, 13/11/2026; applica D-046):** in World3D ogni carta figura (soldati, civili, veicoli, animali) prende la profondità **per pixel dal suo capsuloide** (programma `card` di `settlement-world3d.js`, `gl_FragDepth`), non più una profondità piatta ai piedi. **Persone:** capsula verticale (raggio 0,12, dai piedi a 0,38). **Animali:** capsula orizzontale lungo il corpo, orientata con la direzione dell'animale (o con l'asse dello schermo quando non ne ha), misure dal contorno del corpo (`ConquerAnimals.capsule`). Il capsuloide degli animali è anche il loro collider (`colliders()`, tipo `animal:<specie>`); i civili restano senza collider.
- **MOTIVO:** con la profondità piatta una figura appena davanti a un muro aveva il corpo tagliato dalla muratura dietro, e una carta animale larga prendeva in blocco la profondità del centro (artefatti nel cutaway e lungo muri e tettoie).
- **ALTERNATIVE SCARTATE:** carte animale con la sola profondità dei piedi (gli artefatti sopra); mesh 3D degli animali (`ConquerAnimals3D`, esclusa da D-046/D-055).
- **CONSEGUENZA:** bestiame e lupi in World3D sono carte dell'atlante figure con capsula; nel renderer 2D restano il disegno 2D con `withUrbanFigureOcclusion`. Cavalli di giostra/feste e cavalieri in combattimento restano 2D (DA FARE).
- **ESTESO (15/11/2026, `feature/figure-capsules-events`):** passano dalle carte con capsula anche le figure degli eventi (sagra, circo, arena, palco, podio, accampamenti), della giostra (spettatori, scudieri, cavalieri, caduti; cavalli con gualdrappa nella capsula orizzontale), della giustizia pubblica (gogna, forca, patibolo), del tribunale e del personale nelle stanze in cutaway. In World3D non si usano più la ridipintura degli occlusori delle tribune né il ritaglio con la sagoma dell'opera; restano 2D solo i prigionieri dietro le sbarre (le sbarre sono un disegno 2D) e la lancia della giostra (tratto 2D).

## D-VEH-CARDS-261112 — Veicoli come carte 2D con profondità (12/11/2026)

- **DECISO (applica D-046 e D-055, segue #201):** in World3D un veicolo su strada è **una carta 2D depth-tested** dell'atlante figure: pianale, carico, squadra di cavalli 2D e conducente dipinti insieme da `ConquerWagons.drawWagon`, carta allargata (`span`) e spostata verso i cavalli (`ox`). Nessuna mesh 3D di carri o cavalli; `ConquerWagons3D`/`ConquerAnimals3D` restano esclusi dal gioco.
- **ALTERNATIVE SCARTATE:** carte separate per pianale e cavalli (il timone non resterebbe agganciato quando la strada non è orizzontale sullo schermo); caselle d'atlante più grandi per i soli veicoli (allocatore e LRU da duplicare, guadagno visibile solo oltre zoom 2,5).
- **CONSEGUENZA:** `economic-balances-animations` non ha altri residui da recuperare; il branch si può archiviare.

## D-RC-261113 — Main page e controllo remoto multi-campagna (13/11/2026)

- **DECISO dal product owner:** la pagina principale dopo l'accesso contiene sia la lobby delle campagne disponibili sia le campagne **in corso alle quali l'account partecipa**, con **KPI aggregati per insediamento** senza mischiare lo stato delle partite.
- **DECISO:** la stessa main page diventa il punto d'accesso al **controllo remoto** dei propri feudi, inizialmente da **browser** e in futuro tramite **app Android/iOS**, senza aprire la scena Builder/3D. Nell'interfaccia confluiscono messaggi e branch `messages`, diplomazia, spedizioni, tributi, mappa regionale e gestione dell'insediamento.
- **VINCOLO DI ARCHITETTURA:** stesso stato autorevole di partita e medesime regole per ogni client, partecipazioni isolate per `campaign_id` (D-MP-ACCOUNT-261113), comandi autorizzati lato server, nessuna seconda economia o seconda simulazione in dashboard.
- **PROPOSTO da verificare:** distinguere comandi amministrativi sul proprio feudo dalle comunicazioni diplomatiche trasportate con ETA simulata; non rendere istantanee le lettere della branch `messages` per il solo fatto che sono consultate da remoto.
- **GAP CODE/BRANCH:** centro di controllo a nove viste già su `main` ma locale al runtime; `messages` è una branch ancora separata e divergente (29 commit avanti, 317 indietro nel confronto del 13/11). La sua postazione è su feudi esterni astratti, senza World/Feudal reale. Richiede porting selettivo, non merge cieco.
- **APERTO:** portata degli ordini remoti (incluso Builder geometrico), tempi, visibilità/freschezza dei KPI, autorizzazioni su feudi di sudditi/vassalli, finestra offline, notifiche push e UI mobile.
- **STATO:** solo scope documentale; [REMOTE-CONTROL-SCOPE.md](../REMOTE-CONTROL-SCOPE.md). Nessun codice aggiornato, ROADMAP M0–M5 invariata.


## D-MP-ACCOUNT-261113 — Profilo globale e partecipazioni multi-campagna (13/11/2026)

- **DECISO dal product owner:** separare il profilo/account del giocatore dalla partita, permettendo a uno stesso account di essere **presente in più campagne/server contemporaneamente**. La lobby deve mostrare e riaprire tutte le sue partecipazioni.
- **CONTRATTO:** account globale identificato da `user_id`, associazione a campagne distinta (`campaign_id + user_id`) e stato autorevole di ogni partita/feudo isolato per `campaign_id` / identificativo territoriale. Il giocatore può ricoprire ruoli feudali differenti nelle diverse campagne; risorse, unità, territori e progressi non vengono condivisi.
- **GAP ATTUALE:** `src/settlement-app-persistence.js` usa oggi `settlements` con chiave di conflitto `user_id,world_cell_x,world_cell_y` e coordinate (0,0), senza discriminante di campagna. Serve progettare schema, migrazione, autenticazione e autorizzazioni per multi-server prima di implementare lobby e multiplayer.
- **APERTO:** profilo pubblico globale vs identità del signore in partita, limiti di partecipazioni, ricompense globali e politiche di abbandono/sconfitta.
- **STATO:** solo design documentato; non implementato. Specifica: [MULTIPLAYER-SERVER-SCOPE.md](../MULTIPLAYER-SERVER-SCOPE.md). ROADMAP M0–M5 invariata.


## D-MP-261113 — Ingresso multiplayer e colonizzazione feudale (13/11/2026)

- **DECISO, solo design:** server multiplayer dimensionati indicativamente per 20–100 giocatori, con minimo di avvio ancora da fissare. Slot di giocatori, feudi bot e territori non colonizzati sono concetti distinti. I nuovi giocatori **non sostituiscono bot** e **non ereditano sviluppi IA**.
- **DECISO:** rivendicare un territorio non equivale a fondare un villaggio. Priorità di spawn nei **territori liberi non rivendicati**; quando disponibili, i possedimenti **aperti dal titolare** alla gestione di un giocatore consentono la fondazione di un **nuovo** villaggio sotto **sudditanza** del proprietario, in alternativa allo sviluppo automatizzato.
- **DECISO:** l'ingresso in una campagna avviata richiede contemporaneamente uno slot umano libero e una posizione fondabile idonea; le iscrizioni possono quindi arrestarsi prima della capienza nominale. Lobby con dati pubblici sul server (età, progresso, giocatori e bot, disponibilità) per scegliere la campagna.
- **DECISO:** multiplayer sempre a velocità ×1; nessun controllo individuale ×3/×10/×100.
- **ESEMPIO, NON PARAMETRO DECISO:** 100 territori, 30 slot giocatore, 30 bot iniziali e 10 giocatori T0 → 40 territori colonizzati e 60 inizialmente non colonizzati; i 20 posti umani residui non garantiscono altrettante posizioni fondabili.
- **PROPOSTO/APERTI:** blocco allo spawn in presenza di mastio; autorizzazioni dettagliate e trattamento dei possedimenti già in sviluppo IA; scelta volontaria di entrare come suddito; soglia minima, durata campagna, finestre regionali, vittoria, gestione abbandono/sconfitta e partecipazione simultanea a più server.
- **STATO:** solo documentazione, **non implementato** su `main`, nessuna modifica a runtime o milestone M0–M5. Contratto e lista dei punti aperti: [MULTIPLAYER-SERVER-SCOPE.md](../MULTIPLAYER-SERVER-SCOPE.md).


## 2026-11-13 - Preparazione merge PR #206

Preparazione merge PR #206: main aggiornato riconciliato mantenendo moduli e documenti di entrambi i branch. Catalogo Wiki rigenerato. Gilda riferita agli artigiani L2; dazio botteghe e relativo malcontento addebitati a L2 anziche L3, con regressione riprodotta prima del fix. Fondazione: cinque scenari superati isolatamente con Node 22, ma timing intermittente oltre 100 ms nella suite anche su Node 22; verifica Actions ancora necessaria. Nessuna soglia allentata. Suite completa e Actions da completare prima del merge. Nessuna nuova funzione demografica, giudiziaria o archetipo edilizio.

## D-SOC-CLASS-261112 — Migrazione attiva dei ceti civili (12/11/2026)

- **DECISO:** i ceti sono identità permanenti, non livelli evolutivi. L1 servi (ex L1 e L2), L2 artigiani (ex L3), L3 borghesia istruita (ex L4), L4 esclusivamente nobiltà possidente. L1 non emigra volontariamente; L2/L3 possono emigrare in futuro; L4 ha *lealtà* anziché emigrazione automatica o rivolte ora.
- **IMPLEMENTATO SUL BRANCH PR #206:** `ConquerSocialClasses` migra local/cloud una volta, preserva residenti degli alloggi (3/6/9/12), beni/stock e portafogli complessivi; campi/cava/miniera adesso L1, botteghe L2, commercio residenziale e routine amministrative L3, proprietà L4.
- **IPOTESI NON APPROVATA:** 25% delle vecchie monete L4 ai nuovi L3 e 75% al portafoglio L4 proprietario. Somma conservata, da decidere.
- **APERTO:** immigrazione/emigrazione reale, trasferimento famiglie durante ricostruzione/cambio prestigio, 12 template D1–D3, mansionario e impieghi effettivi L3, lealtà funzionale, UI Job Manager L2 artigiano.
- **CONTRATTO:** [CIVIL-CLASS-MIGRATION](../CIVIL-CLASS-MIGRATION.md). La migrazione non rende operativi i sistemi heatmap o gli eventi.


## D-CIV-EVT-261112 — Eventi civili e dinamiche sociali (12/11/2026)

- **DECISO DAL PRODUCT OWNER:** i popolani non evolvono tra ceti. L1 = servi vincolati, senza emigrazione volontaria; L2 artigiani e L3 borghesia istruita possono immigrare ed emigrare. L4 nobili proprietari: lealtà verso il potere, senza emigrazione automatica e senza simulazione di ribellioni armate in questa fase.
- **DECISO:** fiere, giostre, feste religiose e altri eventi possono influire diversamente sui ceti e sul prestigio territoriale; per L4 il canale è la lealtà. Gli effetti devono essere reversibili/temporanei e non devono innescare ricostruzioni edilizie su oscillazioni effimere.
- **DIREZIONE TECNICA:** riusare le sedi/scene e il ciclo degli eventi già nel gioco, con modulo puro di preview `ConquerCivicEventEffects` sovrapposto alle heatmap della PR #206. `feast` può rappresentare eventi sociali diversi e richiede un classificatore `civicKind` esplicito prima dell'applicazione degli effetti.
- **NON APPROVATI:** importi, coefficienti sociali, durata e raggi, prerequisiti dei luoghi sacri, bilanciamento, impatto reale sulla migrazione e sistemi di rivolta. Sono segnaposto da collaudare.
- **STATO:** skeleton su branch PR #206, non attivo; [contratto](../CIVIC-EVENT-EFFECTS-SKELETON.md).


## D-URB-HEAT-261112 — Classi, densità e quattro heatmap territoriali (12/11/2026)

- **DECISO dal product owner:** ceti civili L1 manodopera comune (inclusi contadini, pastori, cavatori/minatori); L2 artigiani; L3 borghesia istruita (mercanti, scribani, magistrati); L4 solo nobili proprietari, con rendite e possedimenti. Commercio L3 non equivale a possesso nobiliare L4.
- **DECISO:** abitazione con prestigio L1–L4 e densità del lotto D1–D3: 12 archetipi. Il prestigio è insito nel template edilizio e nella composizione interna; al cambio che impone un diverso template, ricostruzione completa, non sostituzione di skin. Lotti con più fabbricati e fabbricati multipiano sono varianti possibili della densificazione.
- **DECISO:** quattro heatmap territoriali: domanda residenziale (4 canali L1–L4), prestigio/degrado, sicurezza e criminalità. Piazza/abbellimenti aumentano prestigio, impianti produttivi possono ridurlo pur attirando lavoratori; domanda influenzata da lavoro, accessi, sicurezza, mura e crimine. La criminalità passa a scala locale, senza perdere l'eventuale aggregato di villaggio.
- **DIREZIONE TECNICA:** lotto Voronoi come unità di densificazione; domanda effettiva dipende da famiglie e alloggi realmente disponibili; evitare ricostruzioni ad ogni minima fluttuazione con soglie e inerzia.
- **NON DECISO:** coefficienti/raggi, tempi di aggiornamento, mapping definitivo dei 12 template, soglie D1–D3, politica proprietaria per le singole case, bilanciamento della criminalità territoriale e regole di migrazione dei salvataggi.
- **STATO:** skeleton puro su branch `feature/urban-heatmap-skeleton-20261112` senza mutazioni di gioco; [contratto](../URBAN-HEATMAP-SKELETON.md).

## D-GILDA-261113 — La Gilda: produttività delle botteghe L3, funzionari pagati da una quota sulle vendite (13/11/2026)

- **DECISO (product owner, 11–13/11/2026), nessun codice:** specifica completa in [GILDA-01](BACKLOG.md). La Gilda assorbe la Casa delle Corporazioni (nessun edificio separato).
- **SCELTE:**
  - solo produttività, una Gilda attiva per villaggio, raggio su tutto il villaggio;
  - bonus +25/+50/+100% per L1/L2/L3 su produzione **e** consumo delle ricette ECO-FIL-01 (D-ECO-FIL-261110);
  - personale = ruolo istruito laico `guild.official`, posti 1/2/3, `minYield` 0: senza funzionari nessun bonus;
  - stipendi pagati da una **Cassa della Gilda** (`State.economy.guild.gold`, un borsellino in più, non un ledger) alimentata da una **quota sulle vendite** delle botteghe L3, trattenuta dopo tassa sulle vendite e dazio, con aliquota a **pareggio automatico** mensile e tetto 15%;
  - nessun annesso né modello nuovo; nessun legame con Municipio ed Erario oltre a una riga in sola lettura.
- **MODIFICA AL CONTRATTO D-SCOL-261112:** nuovo valore `payer:'guild'`, che addebita la Cassa della Gilda. Un funzionario non pagato non copre il ruolo per quel mese (stessa regola di `payer:'church'` in D-CHIESA-261112). Ruolo registrato: `guild.official`.
- **ALTERNATIVE SCARTATE:**
  - effetti su qualità, prezzi, apprendisti, monopoli e quote di mestiere;
  - più Gilde con bonus per quartiere;
  - funzionari pagati dal castello o direttamente dal borsellino L3;
  - quota fissa al 5% o cursore del giocatore;
  - annessi Magazzino e Scuola d'arte;
  - esenzione dal dazio per decreto del Municipio.
- **TRANSITORIO:** senza `ConquerEducated.coverage` la resa vale 1 e la quota 0; senza consumo di materie (ECO-FIL-01 fase 2) il bonus moltiplica solo la produzione.
- **IMPATTO:** nessun file di codice cambiato. Le fasi toccheranno `settlement-commerce.js` (`daily`, `sellGoods`), il collocamento dei civici (`settlement-civic-annexes.js` / `settlement-app.js`), il modulo degli scolarizzati, l'Erario (riga in sola lettura), i pannelli e una nuova `qa/guild-regression.cjs`. ROADMAP invariata.

## D-SCRIPT-261113 — Scriptorium: maestro, primo chierico, Prestigio e codici miniati (13/11/2026)

- **DECISO (product owner, 13/11/2026), nessun codice:** specifica completa in [SCRIPT-01](BACKLOG.md). Lo Scriptorium è la scuola degli Scolarizzati e usa il contratto D-SCOL-261112 senza ridefinire la classe.
- **SCELTE:**
  - un maestro per Scriptorium del ramo del selettore; nuovo ruolo laico `scriptorium.master` (`payer:'castle'`, `minYield:0`), simmetrico a `church.scriptoriumMaster`;
  - senza maestro la scuola si ferma: niente iscrizioni, corsi sospesi (la fine slitta di un giorno per giorno scoperto);
  - +1 Prestigio per Scriptorium in `ConquerSiege.prestige()`;
  - codici miniati come archetipo ARTE, commissionabili solo in uno Scriptorium Clericale e realizzati dal maestro chierico; la scuola continua durante il lavoro;
  - interno in sezione con arredi, maestro e allievi, come ultima fase.
- **MODIFICA AL CONTRATTO D-SCOL-261112 §6:** l'ingaggio del signore sceglie il ramo; il chierico lo manda il vescovo, 60 oro, 14 giorni. Motivo: con «senza maestro si ferma» uno Scriptorium Clericale non partirebbe mai senza un Monastero.
- **ALTERNATIVE SCARTATE:**
  - formazione come bonus individuale ad artigiani singoli (il gioco conta persone, non individui);
  - effetto della scuola solo finché è attiva, senza persone formate;
  - scuola laica tenuta da un chierico, o senza maestro;
  - corsi più lenti o più piccoli senza maestro;
  - chierico gratuito alla costruzione della chiesa; Scriptorium Clericale sbloccato solo dal Monastero;
  - scrivani della diplomazia decisi qui (restano a una sessione Diplomazia);
  - copie e libri come merce L3.
- **IPOTESI:** tutti i numeri sono provvisori (ingaggio chierico 60 oro, codice 80 oro / 60 giorni, +1 Prestigio).
- **IMPATTO:** nessun file di codice cambiato. Le fasi toccheranno `src/settlement-educated.js` (maestro, sospensione, ingaggio con ramo), `src/settlement-siege.js` (`prestige()`), il registro ARTE (`ConquerArtModels.catalog`), `src/settlement-civic3d.js` (interno), l'Asset Lab con la sua baseline e una regressione dedicata. ROADMAP invariata.

## D-SCOL-261112 — Scolarizzati: sottoclasse istruita di L3/L4 e contratto dei ruoli istruiti (12/11/2026)

- **DECISO (product owner, 12/11/2026), nessun codice:** specifica completa in [SCOL-01](BACKLOG.md).
- **ALTERNATIVE SCARTATE:**
  - quinta classe con borsellino e felicità propri (sarebbe un secondo ledger);
  - casa intera «istruita»;
  - specializzazione per mestiere.
- **CONTRATTO PER LE ALTRE SESSIONI** (Gilda, Scriptorium, FISCO-01, CRIME, ARTE, diplomazia, Chiesa). Le sessioni non ridefiniscono classe, salario base o formazione: registrano ruoli.
  1. **Chi sono.** Abitanti delle case L3/L4 contati in `State.economy.educated`, in due rami: `lay` (laici) e `clergy` (chierici). Tetto: `floor(L3/3) + floor(L4/3)` (3 posti per casa L3, 4 per casa L4), allievi compresi. Usano il borsellino e la felicità della loro classe; non esiste un ledger proprio.
  2. **Ruoli.** Ogni sessione registra i suoi ruoli con un descrittore `{id, branch:'lay'|'clergy', label, owner, seats(state) → intero, minYield ∈ [0,1], payer:'castle'|'church'|'L3'|'commission'}`. API proposta: `ConquerEducated.registerRole(desc)`. La sessione che implementa la fase 3 di SCOL-01 la crea; finché non esiste, le sessioni documentano soltanto il descrittore.
  3. **Lettura.** `ConquerEducated.coverage(roleId)` restituisce `{seats, assigned, ratio, yield}`, dove `yield = max(minYield, assigned/seats)` e `seats = 0` dà `yield = 1`. L'effetto del ruolo moltiplica per `yield` e non conta mai le persone per conto suo. Con `assigned = 0` e `seats > 0` il ruolo è «scoperto» e il motore degli scolarizzati mostra l'avviso.
  4. **Allocazione.** Giornaliera, nella scheda Job Manager «L3 · Istruiti»: priorità, minimo e AUTO come `l1Jobs`/`l2Jobs`. Uno scolarizzato con un ruolo esce dai lavoratori L3/L4; senza ruolo lavora come L3 comune.
  5. **Salario.** Mensile, 2 × `wage.L3` × `wageMul` (cursore 50–200%, solo laici; per i chierici decide la sessione Chiesa). È versato al borsellino della classe dello scolarizzato e addebitato al `payer`. I ruoli `commission` (artisti) non hanno salario mensile: ARTE paga a opera.
  6. **Origini.** Solo il motore degli scolarizzati crea o toglie scolarizzati: Scriptorium (selettore Laico/Clericale, 4 allievi, 1 anno, retta 20 dal borsellino della classe, iscrizione automatica), immigrazione mensile dei laici e ingaggio del signore (40 oro, arrivo in 14 giorni). Le altre sessioni non aggiungono scolarizzati.
- **ASSEGNAZIONI DEI RAMI:**
  - laici: esattori e giudici (FISCO-01/CRIME), funzionari della Gilda, artisti (ARTE), scrivani (diplomazia);
  - chierici: gestore della Chiesa ed eventuale personale dello Scriptorium.
  - Il gestore della Locanda resta un L3 comune.
- **NUOVA SESSIONE RICHIESTA:** la Chiesa come entità autonoma (tesoro, entrate, salario dei chierici, gerarchia). Fino ad allora il castello paga i chierici per conto della Chiesa.
- **IPOTESI:** tutti i numeri sono provvisori. L'immigrazione dipende dall'assegnazione automatica dei gestori di Chiesa e Locanda, oggi assente.
- **IMPATTO:** nessun file cambiato in questa tappa. Le fasi proposte toccheranno `src/settlement-economy.js` (allocazione, mensile, sabato), `settlement-commerce.js` (gestori), `settlement-civic-annexes.js` (Scriptorium), `settlement-panels.js` / `ui/shell.js` (sotto-righe, scheda Istruiti) e un nuovo modulo con `qa/educated-regression.cjs`. ROADMAP invariata.

## D-FISCO-261110 — Fisco: il Municipio riscuote, l'Erario decide; Bargello e Palazzo del Balivo (10/11/2026)

- **DECISIONE DEL PRODUCT OWNER:** le aliquote si fissano dall'Erario (nuova scheda del Profilo) e non dipendono da alcun edificio. Il Municipio non fa né gestisce le tasse: determina l'**efficienza di riscossione** (incassato = dovuto × efficienza). Imposte: vendite (esistente), testatico, dazio sulle botteghe L3, pedaggio, decima.
- **EDIFICI NUOVI (eccezione voluta alla regola «stanze prima di edifici»):** **Bargello**, casa degli esattori e delle guardie cittadine di un quartiere, con torretta, uno per pozzo, L1–L2; **Palazzo del Balivo**, sede del funzionario del signore nel contado, fuori dai quartieri, L1–L2, a sé stante (non assorbe il Bargello e non è la residenza del signore). Le guardie cittadine sono civili pagati, distinte dai soldati della Caserma (D-MIL-RES-261109); la sala delle guardie del Municipio ne è il comando.
- **PERSONALE ISTRUITO (12/11/2026):** esattori e giudici appartengono alla sottoclasse «Scolarizzati» (L3+ istruiti: formati nello Scriptorium, immigrati o ingaggiati dal signore), progettata in una sessione dedicata. FISCO-01 non definisce né la classe né i salari di questo personale: ne usa il contratto quando sarà registrato qui.
- **DECRETI** dalla sala del consiglio, compresa la **leva straordinaria**, che riusa la milizia esistente (armeria → miliziano) tenendola mobilitata senza allarme e sostituisce il cursore `levy`.
- **ORDINE:** prima i modelli (fase A, `feature/bargello-balivo`: modelli Blender, cantiere, cutaway, Lab, collocamento), poi le funzioni (fase B). La giustizia (tribunale con severità, multe nel tesoro, CRIME unica fonte) resta una proposta da confermare.
- **CONTRATTO TECNICO (fase A):** `civicLevel` limita Bargello e Balivo a L2 (`civicMaxLevel`/`civicLevels`); il Bargello è un `WELL_CIVIC_TYPES`; il Balivo usa `balivoPlacementCheck` (villaggio fondato, fuori dalle zone abitate, ≥12U da ogni pozzo, ≥20U da un altro Balivo). Stanze fisse per piano in `INTERIOR[key].room/upper[].room`, nuovo arredo `exactor`. ROADMAP invariata.
- **CONTRATTO TECNICO (fase B, 12/11/2026):**
  - **Modulo.** `window.ConquerTreasury` (`src/settlement-treasury.js`), stato in `State.economy.treasury`. Nessun ledger nuovo: l'oro passa tra i borsellini di classe e `castleGold`, il malumore va sulla felicità di classe.
  - **Formula.** Efficienza = `0,3 + (tetto − 0,3) × resa esattori`, più 0,05 con la sala delle guardie, meno fino a 0,20 se chi paga è scontento. Il massimo è 0,95; vale 0 in allarme o con nemici in campo.
  - **Esattori.** La resa è `ConquerEducated.coverage('fisco.collector').yield` (contratto D-SCOL-261112) e vale 1 finché il motore manca.
  - **Tassa sulle vendite.** Resta trattenuta per intero al mercato (`State.policies.tax`): l'efficienza non si applica, per non cambiare l'equilibrio esistente. L'Erario la mostra e la regola.
  - **Agganci.** Decima in `daily()` dell'economia (raccolti e produzioni private, in natura al castello). Dazio in `sellGoods` del commercio. Pedaggio in `confirmArrival`. Calmiere sul prezzo del cibo. Riscossione con `ConquerTreasury.daily` dopo `ConquerCommerce.daily`.
  - **Leva straordinaria.** `ConquerCombat.leviedResident`: quota fissa, scelta per seme dall'id del residente, tra gli uomini adulti delle case L1/L2. `refreshLevy` all'inizio e alla fine. Il cursore `levy` è rimosso dalla UI; `State.policies.levy` resta nei salvataggi ma non è letto.

## D-CHIESA-261112 — La Chiesa come entità autonoma (12/11/2026)

- **DECISO (product owner, 12/11/2026), nessun codice:** specifica completa in [CHIESA-01](BACKLOG.md).
- **SCELTE:**
  - una sola istituzione per villaggio, con un'unica **Cassa** (`State.economy.church.gold`): un borsellino in più, non un secondo ledger;
  - entrate: offerte domenicali a testa, lasciti annui del 2% di L3/L4 felici, doni del signore;
  - **nessuna decima ecclesiastica**: resta solo quella del signore (FISCO-01), che pesa sul Favore;
  - spese in ordine fisso: salari dei chierici → rette clericali → carità (Ospizio) → feste → co-finanziamento dei cantieri; le ultime tre solo sopra una riserva di 6 mesi di salari;
  - salario dei chierici deciso dalla Chiesa una volta all'anno, senza cursore del giocatore;
  - Favore 0–100 verso il signore, che muove le prediche; messa domenicale con capienza per livello.
- **ALTERNATIVE SCARTATE:**
  - nessun fondo, con le offerte nel `castleGold`;
  - fondo con magazzino in natura;
  - offerte in percentuale del borsellino;
  - decima unica con quota alla Chiesa, oppure due decime separate;
  - cursore del signore sul salario dei chierici;
  - una Cassa per ogni chiesa;
  - interdetto e scomunica in questa fase.
- **MODIFICHE AL CONTRATTO D-SCOL-261112** (branch `docs/scolarizzati`):
  1. `payer:'church'` addebita la Cassa. Il castello smette di pagare per conto della Chiesa quando arriva la fase 2 di CHIESA-01.
  2. Salario dei chierici: 2 × `wage.L3` × moltiplicatore annuo della Chiesa (75/100/125%). Un chierico non pagato non copre il ruolo per quel mese.
  3. Rette dello Scriptorium in modo Clericale a carico della Cassa; in modo Laico restano al borsellino della classe.
  4. Nuova origine: il **Monastero**, con un corso Clericale fisso di 2 novizi all'anno, senza retta, dentro il tetto. Resta il motore degli scolarizzati a creare i chierici.
  5. Ruoli registrati: `church.priest` (posti 1/2/3 per chiesa L1/L2/L3), `church.scriptoriumMaster` (+1 per Scriptorium Clericale), `church.monk` (+2 per Monastero), tutti `branch:'clergy'`, `payer:'church'`, `minYield` 0.
- **FASE 1 (branch `feature/chiesa-fase1`):** API `ConquerChurch` (`state`, `snapshot`, `donate`, `daily`, `monthly`, `annual`, `panelHtml`, `bindPanel`). La Cassa vive in `State.economy.church`, con migrazione lazy alla prima lettura e senza toccare `economy.version`. **Regola transitoria accettata con la fase 1:** senza `ConquerEducated` (SCOL-01 fase 3) la resa del culto è 1 per ogni chiesa completata; quando il modulo esiste, vale `coverage('church.priest').yield`.
- **CONTRATTO CON CRIME:** l'ordine pubblico resta di CRIME (C-01). La Chiesa espone solo un modificatore di tensione dalle prediche e legge le esecuzioni per il Favore.
- **IPOTESI:** tutti i numeri sono provvisori. Un villaggio può avere più chiese (nessun limite trovato nel codice).
- **IMPATTO:** nessun file di codice cambiato. Le fasi toccheranno `src/settlement-economy.js` (domenica, `monthly`, `annual`), `settlement-commerce.js` (`SERVICE_KINDS.church`), `settlement-civic-annexes.js` (Scriptorium, Ospizio, Monastero), il modulo degli scolarizzati, i pannelli e un nuovo modulo con `qa/church-regression.cjs`. ROADMAP invariata.

## D-ECO-FIL-261110 — Filiere produttive complete (10/11/2026)

- **DECISO (product owner, 10/11/2026), nessun codice:** specifica [ECO-FIL-01](BACKLOG.md).
  - La miniera estrae solo `metal`. Chiude P0-08 e il conflitto «miniera stone/metal».
  - Dagli allevamenti entrano nel ledger due sole materie, `wool` e `hides`. Il latte va in un deposito interno non vendibile, come il raccolto prima del mulino, e il casaro L3 lo trasforma in formaggi.
  - Le trasformazioni intermedie sono implicite: niente fonderia, conceria o cuoio.
  - Le botteghe L3 consumano materie prime e, **senza importazioni**, si fermano se mancano.
  - Il falegname produce solo archi e lance; il sarto fa abiti da lana e pelli, distinti dai tessuti del tessitore.
  - Le armi diventano **cinque merci distinte**; `equipment` resta solo come aggregato «Armi». Le produce l'officina del castello (stanza `workshop`) insieme al falegname. Il signore ha la precedenza d'acquisto fino alla scorta obiettivo, poi comprano i civili.
  - Entrano anche l'affumicatore del pescato, la birra della taverna e il vigneto collocabile.
- **VINCOLO RISPETTATO:** poche merci visibili (`wool`, `hides` e l'aggregato «Armi»). I prodotti di bottega restano dentro «Beni L3».
- **IPOTESI:** rese, ricette, prezzi e bisogni civili sono provvisori, da bilanciare con simulazioni multianno.
- **NON DECISO QUI:** effetti delle armi civili su milizia e ordine pubblico (militare, Municipio/CRIME); bonus della Gilda (sessione dedicata, che usa queste ricette).

## D-ART-COLORS-261109 — Opere d'arte: forme fisse, colori scelti alla commissione (09/11/2026)

- **DECISIONE DEL PRODUCT OWNER:** alla commissione di un'opera l'utente sceglie **i colori**; le **forme** restano quelle dell'archetipo grafico (eventuali varianti di forma saranno valutate più avanti).
- **CONTRATTO:** ogni archetipo di `ConquerArtModels.catalog` dichiara i suoi slot colore (`colors`: id, etichetta, chiave di palette, eventuale chiave d'ombra con rapporto `k`, set di tinte suggerite in `swatches`). L'opera commissionata salva solo `{ slotId: '#rrggbb' }` (le differenze dai colori dell'archetipo, `ConquerArtColors.diff`); `ConquerArtColors.paint` la traduce in sostituzioni di palette che il cutaway applica con precedenza su araldica e tinta della pietra. Le tinte suggerite sono pigmenti, lane, dorature e pietre storiche, ma qualsiasi colore esadecimale è accettato.
- **STATO:** codice sul branch `feature/arte-graphics`; manca la UI di commissione in gioco (ART-251105-03), che userà questo contratto.

## D-CI-P24-261109 — Ownership dei test CI con proprietario always-on (09/11/2026)

- **DECISO:** rimuovere un comando deterministico duplicato da un workflow specialistico solo se un owner separato esegue lo stesso controllo in ogni PR pertinente (Runtime integrity per Codex, settlement-qa per routing/main-road).
- **NON RIMUOVERE:** ripetizioni apparentemente simili ma con trigger per percorsi diversi (Combat/CAMP, Economy/Builder/Road, Gate/Cutaway, renderer Main-fixes/WebGPU/Converge), poiché fungono da garanzia su cambiamenti non necessariamente intercettati dall'altro workflow. Restano tutti i controlli browser e la suite completa settimanale/ad alto rischio.
- **REGRESSIONE CI:** owner e assenza duplicati verificate dal guard always-on, nessun cambio ai 26 workflow esistenti, né alle protezioni main (P2.2 sospeso). Valutare benefici reali su campione di PR.


## D-UPGRADE-261109 — Upgrade edilizi e strumenti DEV

- **DECISO:** gli interventi individuali su strutture e livelli delle case usano il motore di costruzione condiviso, con inspector temporaneo, tempo positivo, quota separata e annullamento che ripristina lo stato precedente. Un solo intervento per edificio. Restano distinti i comandi operativi (apri/chiudi, funzioni stanza, rotazione), le politiche edilizie globali e le riparazioni.
- **PREVENTIVI:** gli accessori mantengono il costo dedicato esistente; altezza/tier usano la differenza positiva dei preventivi. Per i livelli civici il costo base vale per ogni livello aggiunto. Le varianti senza prezzo rimangono senza materiale, pagando il lavoro effettivo. Durata generica massima tra 0,5 giorni lavoratore, incremento di durata e 25% della durata dell'edificio; prezzi/tempi dedicati di accessori dove previsti. Valori di bilanciamento espliciti e successivamente affinabili.
- **CASE PRIVATE:** cambiare livello produce un cantiere temporizzato con il finanziamento procedurale esistente; non spende il tesoro del signore. Il motore di promozione autonoma è scorporato; nessuna condizione di ricchezza/felicità inventata in questo fix.
- **DEV:** Free build evita materiali e salari, mantenendo i tempi; Fast build elimina tempi e operai ma rispetta le scorte. Entrambi permettono costruzione gratuita immediata. Agiscono sui progetti nuovi e aperti, soltanto nella sessione corrente; i materiali gratuiti sono marcati nel progetto e non possono generare rimborsi.


## D-BUILD-PRIORITY-261108 — Conferma del cantiere indipendente dalle scorte (08/11/2026)

- **DECISO:** un ghost valido si conferma anche con zero risorse. La stima è un preventivo complessivo, non una condizione economica per collocare la struttura. Il cantiere occupa subito lo spazio e resta selezionabile/salvabile; non diventa operativo prima del completamento. Ogni tipologia di risorsa può essere trasferita indipendentemente: possedere pietra senza legno permette di rifornire la pietra, ma non fa avanzare i lavori oltre la risorsa più carente.
- **SISTEMA UNICO:** nessun inventario parallelo o carovana obbligatoria: `ConquerEconomy` contabilizza il materiale effettivamente destinato al progetto; l'assegnazione è progressiva, ordinata per `Molto basso < Basso < Medio < Alto < Molto alto < Critico`, con divisione equa di ciascun bene a pari priorità; i residui millesimali vanno al cantiere meno rifornito, con ID come ultimo spareggio. Anche i costruttori L1 seguono questo ordine, ma rimangono persone reali già occupate dal JobManager.
- **VINCOLI:** non spendere materiali non posseduti, non produrre progresso di lavoro senza i materiali corrispondenti, non dedurre costi due volte. I salari restano pagati quando il lavoro è realmente eseguito; si può attendere sia i materiali sia la manodopera. Nuovi siti persistono consegne e consumo proporzionale al lavoro; annullare rimborsa solo il consegnato non consumato, mai i salari; salvati preesistenti già pagati restano integralmente riforniti.
- **UI:** un inspector temporaneo con barre lavoro/materiali e selettore delle sei priorità sostituisce i controlli di esercizio fino alla fine del cantiere; l'inspector completato riappare automaticamente. **SCOPE:** non modificare M0–M5, inventario dei beni o logistica fisica ordinaria; eventuale manutenzione/riparazioni/upgrades come progetti progressivi è decisione futura.
## D-MIL-RES-261109 — Caserma come unica riserva di soldati; vedette e Avamposto (09/11/2026)

- **DECISIONE DEL PRODUCT OWNER:** il Corpo di Guardia del castello è un duplicato della Caserma e vi si fonde; `guard` resta solo nel Municipio (guardia cittadina, CRIME). La Caserma alloggia una riserva unica di soldati arruolati tra gli L1 (ingaggio 15 oro, paga L2), spesa come valuta da pattuglie, vedette, presidi di Avamposto e spedizioni.
- **VISTA:** una torre osserva solo con una vedetta assegnata; pattuglie e vedette danno l'allarme automatico.
- **AVAMPOSTO:** upgrade di una torre isolata, con presidio fisso di 4 soldati e 1 cavallo; avvisa con campana, fuoco di segnalazione (nuovo upgrade dei tetti piani, raggio triplo, monouso) o staffetta a cavallo. Niente piccioni né Stazione di Posta.
- **CONTRATTO TECNICO (implementazione):** `ConquerSoldiers` è l'unica fonte della riserva; combattimento, economia e assedio la leggono (`towerWatches`, `enlisted`, `horsesHeld`) senza duplicarla. Ordine di copertura: spedizioni, avamposti, vedette, pattuglie. Il fuoco di segnalazione è un elemento esterno `ROOM_EXTERIOR` con montaggio `deck` (terrazzo piano), da riusare per altri elementi sul terrazzo.
- **STATO:** implementato su `feature/caserma-avamposto` ([BACKLOG](BACKLOG.md), MIL-RES-01), non ancora in `main`. Aggiornamento distruttivo ammesso perché il gioco è in fase di test. ROADMAP invariata.

## D-MIL-CIRCLE-261109 — Gerarchia CIRCLE per assegnazioni militari (09/11/2026)

- **DECISIONE DEL PRODUCT OWNER:** la sottopaletta «Pattuglie e guarnigioni» deve usare l'interfaccia CIRCLE, con assegnazioni da **zone difensive** fino a **torri**; ogni torre principale e le sue sottotorri sono una **sola riga** come macrostruttura difensiva.
- **CONTRATTO:** usare solo i settori chiusi effettivamente rilevati da `ConquerCircle.getSnapshot().compartments` e `sectorForStructure`. L'albero `parentTowerId` raggruppa i figli della torre principale senza doppio conteggio. Il controllo di livello zona distribuisce arcieri ai posti validi delle torri associate; il controllo di livello macrostruttura assegna o richiama arcieri alle postazioni reali di madre/figlie. Stessa contabilità per le squadre delle caserme in `/camp` senza righe figlie duplicate.
- **PATTUGLIE:** il trasferimento da White Zone a CIRCLE imposta un identificatore di settore persistito sull'unità Combat, non recluta una pattuglia nuova. Il pattugliamento segue punti percorribili del compartimento tramite pathfinder militare; nessun teletrasporto. Le zone CIRCLE non disponibili o scomparse non diventano zone inventate.
- **LIMITI:** settori CIRCLE dipendono da perimetri realmente chiusi, quindi finché non lo sono le torri rimangono sotto «Fuori dai compartimenti CIRCLE»; pattugliamento non garantito per compartimenti privi di itinerari militari accessibili. Roadmap immutata.
- **STATO:** codice sul branch `feature/circle-military-zones-macrotowers-20261109`, CI/test live/merge da confermare.


## D-JOBS-MIL-261109 — Sottopalette L1/L2 e Pattuglie e guarnigioni (09/11/2026)

- **DECISO DAL PRODUCT OWNER:** due sottopalette all'interno del Job Manager, denominate «L1» e «L2»; una sottopaletta militare «Pattuglie e guarnigioni».
- **SCELTA DI IMPLEMENTAZIONE:** L1 mantiene le sue mansioni, L2 applica la stessa semantica di priorità drag-and-drop, minimo e AUTO/manuale alla sola classe L2 (campi, cave, miniere). Minimi assegnati prima in ordine di priorità, poi resto solo ai job AUTO; nessun travaso automatico di lavoratori L1 e nessuna variazione a L3/L4. Save legacy intatto prima dell'attivazione L2.
- **CONTATTO CON IL MOTORE MILITARE:** pattuglie esistenti gestite su White Zone da Combat; arcieri nelle torri via postazioni Siege; squadre caserma disponibili dove esiste ConquerCamp (`/camp`). Nessuna nuova formazione, fabbricazione artificiale di soldati o spostamento implicito di unità.
- **STATO:** branch `feature/jobmanager-l2-military-garrisons-20261109`, QA completa/merge ancora da verificare; roadmap invariata.


## D-L1-JOB-261109 — Priorità del lavoro dei popolani L1 (09/11/2026)

- **APPROVATO DAL PRODUCT OWNER:** nel Job Manager L1 le produzioni/mansioni sono righe ordinabili trascinandole, ciascuna con un numero «Minimum worker» da garantire quando i lavoratori sono disponibili e un pulsante AUTO. AUTO disattivato passa la mansione a manuale.
- **CONTRATTO DI IMPLEMENTAZIONE:** i minimi sono distribuiti prima, in ordine di priorità; se la richiesta complessiva supera la popolazione disponibile, i minimi dei job in alto prevalgono. Solo dopo si assegnano lavoratori aggiuntivi ai job AUTO, sempre in ordine di priorità; i job manuali ricevono esclusivamente il minimo. Non si supera la capacità massima del job o la disponibilità di L1.
- **CONFINI:** i pastori necessari alla sicurezza alimentare e i pescatori attivi restano riservati secondo le regole specifiche. L2–L4 non sono toccati. I salvataggi esistenti conservano l'allocatore originale finché un comando della nuova gestione non viene utilizzato; modifiche salvate con `State.economy.l1Jobs` su locale/cloud.
- **STATO:** codice e QA su `feature/l1-jobmanager-priority-20261109`; CI e browser da validare prima del merge. ROADMAP invariata: evoluzione del Job Manager già esistente.


## D-VIS-STONECOLOR-261108 — Pietra coerente per mappa (08/11/2026)

- **APPROVATO DAL PRODUCT OWNER:** scelta casuale iniziale fra Grigio attuale, Arenaria, Tufo, Calcare e Granito; successiva modifica da **Profilo → Ambiente** con applicazione globale agli elementi realmente litici.
- **5 GRADIENTI OBBLIGATORI:** per ogni famiglia luce, sommità, mezzotono, ombra e fessura. Colori esatti nella [scheda approvata](../STONECOLOR-PALETTE-VALIDATION.md). Arenaria beige desaturata e minerale: deve restare distinguibile dal Clay rosso/terracotta delle murature e dalle cave di argilla.
- **SEMANTICA E PERSISTENZA:** famiglia pietra è un aspetto di mappa, non una tipologia di risorsa/costruzione; random deterministico dal seed e stabile in salvataggio locale/cloud. Vecchi salvataggi privi di palette rimangono in grigio.
- **ESCLUSIONI:** legno, brick/clay, acqua, neve, tetti, metallo, vegetazione. Rimangono invariate economia, integrità, collider, geometrie e logistica. Nessuna nuova collezione di SVG/mesh per ogni colore.
- **STATO:** implementazione su `feature/stonecolor`, non automaticamente consegnata su main; passaggio CI e validazione visiva necessari.


## D-VIS-AUTUMN-261107 — Progressione autunnale delle chiome (07/11/2026)

- **DECISO, CODICE SU BRANCH `autumn`:** la chioma degli alberi decidui non passa in un colpo al marrone: dal 1° settembre al 30 novembre cambia gradualmente di aspetto attraverso toni verde/giallo-verde, giallo, oro, arancione, rosso e marrone. Posizione degli alberi e seed producono un anticipo/ritardo stabile della fase, senza sincronizzazione di tutta la foresta.
- **INVARIANTI:** si riusano i sette SVG e le palette verdi estive; inverno senza chiome, pini sempreverdi, salvataggi e bilanci economici immutati. Un override DEV Autunno fuori dal periodo autunnale mostra una fase intermedia. Ottimizzazione: atlante WebGL2 statico, aggiornamento UV per giorno, fallback Canvas aggiornato per foreste e alberi urbani.
- **LIMITE DICHIARATO:** gradazione percepita nel paesaggio tramite sei toni e differimento fra alberi, non interpolazione continua pixel-per-pixel nella stessa chioma e non simulazione di foglie cadute. QA browser/prestazioni richiesta prima di merge.
- **DIREZIONE:** sola rifinitura del P3-21 visivo; ROADMAP M0–M5 invariata.


## D-CI-P23-261106 — CI senza trigger push su branch inesistenti (06/11/2026)

- **DECISO:** eliminare soltanto i push indirizzati a branch GitHub non più presenti; mantenere i test specialistici su PR e i push su `main` quando configurati.
- **LIMITI:** non cancellare né rinominare workflow e check, non cambiare le condizioni `paths`, non rimuovere script QA e non eliminare branch reali. Progettazione P2.2 (protezione `main`) differita su esplicita richiesta; nessuna regola GitHub amministrativa modificata.
- **QA:** proteggere i trigger superstiti con `qa/ci-p1-regression.cjs`; verificare Actions prima dell'integrazione.


## D-CI-P21-261106 — Selezione visuale incrementale, copertura completa periodica (06/11/2026)

- **DECISO, CODICE SU BRANCH `perf/assetlab-p2-incremental-20261106`:** il catalogo runtime resta unica fonte di verità per gli ID da verificare; il planner sceglie solo sorgenti isolate con stato Git modificato. Il selettore non sostituisce e non altera le baseline degli asset.
- **FAIL-SAFE:** incertezza, nuovo/rimosso file, cambi di scena o motore, texture architettoniche e modelli eliminati dalla baseline obbligano l'audit completo. Nessun rilassamento delle verifiche dei render/stati dell'Asset Lab.
- **REGOLE CI:** gallery sempre integrale quando si avvia il browser; audit completo in esecuzione manuale o pianificata la domenica, oltre agli eventi ad alto rischio. Futuri allargamenti dell'allowlist richiedono test sulle dipendenze reali.
- **MOTIVAZIONE:** ridurre rendering e screenshot inutilmente ripetuti su PR con modifiche locali, senza sacrificare la diagnosi di regressioni trasversali. ROADMAP di gioco invariata.


## D-L1-CARTER-261106 — Carrettiere come mestiere L1, trasporto ancora visivo (06/11/2026)

- **DECISO E IMPLEMENTATO SU BRANCH `feature/l1-carter-jobs-market-20261106`:** una rete logistica locale prende **veri lavoratori L1** dal roster `ConquerEconomy.laborAllocation`. Al massimo un carrettiere per piazzale attivo con una consegna raggiungibile (max 4); l'industria essenziale e i cantieri navali hanno precedenza, mentre i cantieri usano soltanto il residuo. Il carrettiere ha la stessa identità del popolano/fondatore: mai contarlo due volte o generare un lavoratore addizionale.
- **SEPARAZIONE DELLE DESTINAZIONI:** la quota reale della produzione contabilizzata come scorta del signore è trasportata visivamente al deposito; le quote registrate come `market lots` e le merci del commercio L3 sono trasportate visivamente al Mercato costruito, senza appropriarsi del materiale privato. Origine operativa = piazzale; il carico avviene dal produttore.
- **IL LEDGER NON CAMBIA:** il lavoro è reale in termini di occupazione L1, il trasporto è estetico. Nessun addebito, consegna ritardata, vendita o consumo aggiuntivo su partenza/arrivo; niente inventario per singolo carretto o magazzino. Su rete viaria interrotta, turno non attivo o carenza L1 si rinuncia all'animazione, non alla produzione. I carri ordinari rimangono non intercettabili; i convogli militari/strategici conservano le loro regole.
- **TURNO:** lunedì-venerdì, fascia .25–.75 della giornata per nuove partenze (i viaggi già avviati completano il ritorno). Sabato mercato civile, domenica riposo; l'allarme non autorizza nuove corse.


## D-CODEX-03 — Vault personale e pubblicazione editoriale (05/11/2026)

- **Richiesta dell'utente:** usare la skill Obsidian per edifici e meccaniche, con vault dedicato nella propria cartella CONQUER. Il vault personale è la fonte di scrittura; il repository conserva una copia di pubblicazione versionata, non un secondo vault da modificare indipendentemente.
- Import a senso unico: non riscrive il vault, controlla la base locale e si ferma su conflitti, salvataggi concorrenti, link o destinazioni non valide. Percorso personale e manifest di sincronizzazione restano locali/ignorati da Git.
- Solo contenuti approved sono compilati. Titolo, alias e corpo si modificano nelle note, mentre costi, tempi e compatibilità restano nel gameplay. ID stabili distinti da nome file e titolo; link di sezione preservati.
- Nessuna pubblicazione automatica dal salvataggio di una nota. Copia Git e artefatto passano da PR/CI e merge autorizzato. [Contratto completo](../CODEX-OBSIDIAN.md). Milestone M0–M5 invariate.

## D-CODEX-02 — Wiki ipertestuale e artefatto pubblico generato (05/11/2026)

- **Richiesta dell'utente:** alcune keywords di sovracategoria nel testo devono rimandare a una pagina. Implementati link HTML reali con destinazioni stabili, match per parole intere e precedenza dei termini specifici; testi e destinazioni verificati dalle QA. Breadcrumb, relazioni e backlink completano la navigazione.
- Una vista per sito e in-game; in-game legge il catalogo live senza snapshot, il sito legge un artefatto JSON generato dalle stesse definizioni. Estensione di D-CODEX-01: l'artefatto viene committato per hosting statico, ma non mantenuto manualmente; CI confronta la rigenerazione e rifiuta dati obsoleti.
- Preventivi pubblici riferiti a configurazioni esplicite, preventivi contestuali dal gioco. Le conoscenze non mappate non diventano sblocchi o stati di possesso fittizi.
- Nessun cambiamento alle milestone M0–M5 né ai contratti di economia/salvataggi. [Implementazione e limiti](../CODEX-WIKI.md), branch `feature/codex-wiki`.

## D-CODEX-01 — Catalogo consultabile sopra i provider del gioco (05/11/2026)

- **Implementazione fase 2 sul branch `feature/codex-normalized-catalog`**, su richiesta di procedere al catalogo normalizzato: sette categorie, ID semantici indipendenti da salvataggi/asset/etichette, metadati e relazioni strutturate. [Contratto v1](../CODEX-CATALOG.md).
- Un core senza DOM e un adapter read-only al gameplay. Costi/tempi leggono i provider reali; nessun secondo listino. Lettura live in gioco, snapshot JSON esplicitamente datato dal processo che lo pubblica per il sito.
- Valori noti distinti da unmapped/context-required/incompatible. La membership nello schema di una variante non certifica l'installabilità. Nessuna meccanica viene abilitata dal Codex.
- Requisiti fisici, funzionali e conoscenze separati. Conoscenze non mappate; nessun albero tecnologico, nessun vincolo inventato.
- Alternativa evitata: duplicare costi e regole nei contenuti Wiki. La UI Wiki e l'export automatico del sito restano fase successiva; milestone sistemiche M0–M5 invariate.

## D-PRESTIGE-01 — Prestigio del castello (05/11/2026)

- **Decisione dell'utente:** la Falconiera dà «prestigio nobiliare» attraverso un valore nuovo del castello, non con un bonus ai cavalieri né alla diplomazia.
- **Contratto:** `ConquerSiege.prestige()` → `{total, by}`, somma di `PRESTIGE[fn]` per ogni stanza ammessa e non catturata (Falconiera 3, Sala del trono 4, Stanze nobili 1, Cappella 1, Tesoro 1). Si mostra nel riepilogo logistico. Gli altri sistemi lo leggeranno in seguito: quali, è aperto in BACKLOG.
- **Estensione di D-ROOM-EXT-01:** una stanza può avere il suo elemento esterno sul tetto (`mount:'roof'`): stessa posizione degli upgrade (campanile), indice = slot della stanza, regola `active` della voce. Prima applicazione: la voliera della Falconiera.
- **Prova:** `qa/falconry-regression.cjs`.

## D-CI-P1-261106 — Ottimizzare la CI senza diminuire la copertura (06/11/2026)

- **DECISO, CODICE SU BRANCH `chore/ci-p1-browser-dedup-20261106`:** un solo owner per la suite completa `qa/*-regression.cjs` (P0) e uno per l'audit visuale `qa/asset-audit.mjs` (Asset Lab). Workflow specifici fanno controlli mirati; full P0 si attiva sulle modifiche ai componenti condivisi, inclusi world3d/castle3d.
- **BROWSER:** una composite action installa Playwright 1.56.1 e Chromium con cache condivisa su Ubuntu 24.04; Asset Lab salta il job visuale solo se la modifica non influenza asset o modelli; WebGPU esegue smoke su renderer e fallback solo quando pertinente, manualmente o su PR.
- **CANCELLAZIONE RUN:** annullare soltanto i job superseded nella stessa PR e nello stesso workflow; mantenere run su main, manuali, schedulati.
- **VINCOLI:** test QA esistenti tutti presenti, Runtime integrity, Economy flows e Context pyramid guard preservati. ROADMAP gameplay invariata.



## D-HAULAGE-261106 — Carretti locali come visualizzazione della produzione, non secondo ledger (06/11/2026)

- **DECISO SU BRANCH `feature/local-production-haulage-20261106`:** generare un viaggio locale soltanto dopo una produzione che il ledger ha effettivamente accreditato alle riserve del signore o dopo una bonifica forestale accreditata una sola volta. I carichi privati e le merci solo di mercato non producono un finto trasporto al magazzino.
- **COERENZA D-007 e D-046:** la logistica locale ordinaria resta contabilmente astratta; nessuna risorsa passa fisicamente di proprietà all'arrivo o può essere accreditata due volte. Si utilizzano i carretti 2D, cavalli 2D, conducenti e lo stesso pathfinding stradale dei convogli esistenti. Non aggiungere bestie o figurine 3D per sostituirli.
- **PERCORSO E LIMITI:** servono segmenti viari completati vicino al produttore e al piazzale; verso il magazzino raggiungibile con tragitto migliore, andata carica e ritorno vuoto. Se non c'è continuità il carico resta per poco in coda visiva, senza impattare le scorte già iscritte. Limite massimo 4 mezzi attivi e 32 richieste in attesa. Pausa del gioco ferma anche i carri. Nessun trasferimento materiali sito-per-sito fra piazzali in questa fase.


## D-CI-P0-261106 — Separazione CI quotidiana e verifica integrale (06/11/2026)

- **DECISO, IMPLEMENTATO SU BRANCH `chore/ci-p0-consolidation-20261106`:** mantenere i 163 script QA ma eliminare 11 workflow dei branch che non esistono più/cleanup monouso. Il full su tutte le PR è sostituito da controlli rapidi (per modifiche isolate) e suite completa nei PR con modifiche al motore comune, nelle esecuzioni manuali e settimanali. Il nome del job esistente viene preservato.
- **VINCOLI:** runtime integrity, economy flows, context governance intatti; non indebolire controlli fondamentali. Non toccare gli altri workflow (Playwright, browser, WebGPU) in P0. Nessuna nuova risorsa runtime, costo di gioco o macro-priorità ROADMAP.
- **RICOSTRUIBILITÀ:** `docs/CI.md` conserva la lista dei workflow rimossi; la storia Git contiene i contenuti e i test rimangono nei percorsi originali.


## D-ORTO-251106 — Il giardino è l'orto di corte del Municipio (06/11/2026)

- Scelta dell'utente tra orto di corte, giardino dei semplici e hortus conclusus: **orto di corte**.
- È un annesso civico del Municipio (`kitchenGarden`), non un edificio autonomo: riusa catalogo, persistenza, cancellazione a cascata e preflight degli annessi. Poiché il Municipio non ha lotto Voronoi, vale la regola «terreno aperto entro 7U, mai su lotti di proprietà».
- Effetto: 2 cibo del signore per giornata lavorativa per orto, senza lavoratori, anche in allarme/assedio (scorta interna che non dipende da pascoli e reti). Primo annesso con resa economica: gli altri annessi restano skeleton.

## D-STOCKYARD-251105 — Il piazzale fondativo è lo stoccaggio del castello (05/11/2026)

- **DECISO, IN CODICE SU BRANCH `feature/founding-storage-yard-20261105`:** il villaggio nasce con un Piazzale 2×2U entro 7U dal primo pozzo, se un lotto edificabile è disponibile. Il capanno taglialegna versa la quota di produzione trattenuta nelle scorte del castello fino alla capienza dei piazzali; la parte non trattenuta e la quota in eccesso raggiungono il mercato.
- **UNICO INVENTARIO:** `ConquerEconomy.state().castle` rimane fonte di verità: il magazzino non duplica le merci, il vecchio charter resta idempotente, la persistenza è quella di `State.structures` e `State.economy`.
- **PRIORITÀ L1:** quando un piazzale è disponibile, un lavoratore L1 viene riservato al Logging Camp anche se sono aperti molti cantieri; le regole esistenti senza piazzale restano invariate.
- **BILANCIAMENTO INIZIALE:** capienza 600/2400/5400 unità per 2×2, 4×4, 6×6U; costi di ampliamento 20 oro + 10 legname e poi 40 oro + 20 legname, pagati subito. Aree di ampliamento soggette a blocchi e collisioni normali. Nuovi piazzali 2×2U costruibili con 20 oro + 10 legname e normale cantiere L1; quello iniziale è gratuito.
- **FUORI SCOPE:** carrettieri e trasferimento individuale del materiale, consumo e assegnazione delle room magazzino, redistribuzione tra depositi su distanze diverse.


## D-FORESTRY-L1-251105 — Pulizia boschi come job di terraforming (05/11/2026)

- **DECISO, IMPLEMENTATO SU BRANCH `fix/forestry-l1-clearing-cost-20261105` (pre-merge):** «Rimuovi foresta» è un lavoro civile L1 e non un click immediato. Richiede un insediamento fondato, si accoda nella stessa persistenza del paesaggio (`State.relief`), usa lavoratori L1 non impegnati nelle costruzioni e il payroll ordinario. Solo a completamento crea una radura, invalida paesaggio/navigation e attribuisce al signore un raccolto di legname sostanziale, una sola volta. Resa/tempo iniziali: 2,5 legname e 0,7 giornate operaio per U² di copertura forestale.
- **Bilanciamento:** capanno del taglialegna massimo 5 legname (35 oro invariati). La rimozione manuale non sostituisce la produzione continuativa dei Logging Camp.
- **Non deciso / fuori scope:** ricrescita forestale e depletion industriale periodica.


## D-ROOM-EXT-01 — Una stanza può cambiare l'esterno del suo edificio (04/11/2026)

- **DECISO (contratto):** una funzione di stanza dichiara il suo elemento esterno in `ROOM_EXTERIOR[fn]` (`src/settlement-room-exterior.js`): `{model, source, mount, breakable?}`. `model` è un modello Blender in `src/assets/*-models.js` (registro `window[source].models[model]`: `parts` con `p/i/c`, `width`, `projection`, `bottom`, `chuteTop`), assi U con +x lungo la faccia (centrato), +y verso l'esterno, +z dal pavimento della stanza.
- **Un'unica geometria:** `roomExteriorPlacement(s, index, fn)` decide dove va l'elemento o restituisce `null`; `roomExteriorElements(s)` elenca gli elementi piazzati; `roomExteriorTriangles(s)` li trasforma in triangoli del mondo `{pts:[{p,z}], hex, key, part}`, lo stesso formato di `pointHoardingTriangles`. Tutti i renderer leggono quei triangoli: 2.5D (`drawAll` dopo i tetti del corpo del castello; `draw(s)` nel cutaway), castle 3D, World 3D e mesh dell'Asset Lab (`bodyMesh` in `settlement-castle3d.js`), cutaway del World 3D (guscio esterno). **Cantiere:** nessun elemento, perché le stanze si assegnano solo a edificio finito. **Crollo:** `collapseParts(e)` → `startCollapse`, quando cade l'edificio o quando cade l'elemento da solo.
- **Montaggio `face` (unico implementato):** facciata esterna di una sezione costruita (`wallExteriorSide`, il comando "Exterior side / windows"), centrato su una cella di feritoia del piano della stanza (la più vicina al centro), ad almeno 0,3 U dagli estremi. Viene scartato se nel suo ingombro c'è un'altra struttura più alta del suo fondo, una bertesca o un ballatoio di torre o porta (sporgenza 0,5 U) o la galleria o le caditoie di un muro. Le feritoie della sua cella, dal suo tetto in giù, cedono il posto (`takesWindow`). Le regole della stanza (`allowed()`) chiedono `placement`: se l'elemento non entra, la stanza non si assegna e i salvataggi la perdono con `sanitizeRooms`.
- **Rottura (`breakable`):** un colpo d'artiglieria entro 0,45 U dall'elemento lo colpisce (`attackStructure` con un punto d'impatto). Gli HP stanno in `s.roomExteriorHp[index]`; a 0 l'elemento crolla, la stanza tiene la funzione ma non serve finché non viene ricostruita (`ConquerSiege.repairRoomExterior`, 6 pietra + 2 oro).
- **Riservati, non implementati:** `mount:'eave'` (Cisterna, gronda o pluviale). Chi lo aggiunge estende `roomExteriorPlacement` con un nuovo ramo e una voce nella tabella. Non deve aggiungere un renderer: basta che i triangoli restino nello stesso formato.
- **Estensione (04/11/2026, branch `feature/alarm-bell`): upgrade di struttura e montaggio `roof`.**
  - **Voci di upgrade:** una voce può essere l'upgrade di una struttura invece di una funzione di stanza: `{upgrade:{variant,value}, active?(s), model, source, mount}`. Vale per ogni struttura con `structureVariant(s,variant)===value` per cui `active(s)` è vero. L'elemento ha `index:'v:'+chiave` al posto dello slot della stanza, gli HP stanno nella stessa `roomExteriorHp`. `roomExteriorSpec(fn)` resta riservata alle funzioni di stanza; `hasRoomExterior(s)` risponde per entrambi i tipi.
  - **`mount:'roof'`:** sull'apice di un tetto a piramide o rotondo, a metà colmo di un tetto a due falde o a padiglione, in cima al tetto Blender di una torre di legno; ruota con la torre (il tetto rotondo resta ad angolo 0). L'ingombro in pianta e l'altezza vengono dal modello.
  - **Prima voce:** `bell`, il campanile della Campana d'allarme. La Colombaia dovrà usare lo stesso montaggio.
  - **Renderer:** le torri di legno disegnano i loro triangoli nella mesh di `settlement-wood3d.js` (il castle 3D e il 2.5D le saltano). Una torre in cutaway tiene il suo tetto, quindi anche l'elemento del tetto.
- **Prima applicazione, Latrina / Garderobe:** solo al piano 2 di una **torre W1 in pietra**, sulla faccia esterna libera che guarda più lontano dal castello (correzione dell'utente del 04/11/2026: mai nelle sezioni costruite, né nelle torri W2–W3 o di legno). Le torri W1 tengono la scala a chiocciola e accettano solo Colombaia, Latrina, Prigione, Tesoro e Armeria. È una scatola di pietra a sbalzo di 0,36 U, larga 0,46 U, su 4 mensole, con lo scarico che macchia il muro fino a terra.
  - **Igiene della guarnigione:** è un bisogno secondario. Il cortile serve 24 soldati, ogni latrina ne serve altri 16 (32 in una stanza grande). L'igiene non scende sotto 40 e cala di 2 al giorno, risale di 5. Sotto 50 si ammala fino al 10% degli arcieri, che lasciano libere le postazioni.
  - **Motivo:** l'utente non vuole che la latrina diventi un sistema obbligatorio; i castelli piccoli non ne risentono.
  - **Prova:** `qa/room-exterior-latrine-regression.cjs`.

## D-COMBAT-RENDER — Confine tecnico del combat (03/11/2026)

ConquerCombatRenderer gestisce soltanto stato di presentazione e disegno. Ordini, visibilità/LOS, percorsi, HP, tempo e code di effetti restano nel dominio combat/regole. Le regole non dipendono da Canvas o dal renderer ed espongono visualEffects() come vista temporanea da non mutare. Il renderer non avanza la simulazione. Il wrapper precedente di draw e lo scheduler condiviso restano unici. Nessuna modifica a D-046 o alle meccaniche; parità verificata su trace e pixel del canvas. Specifica in [COMBAT-RENDERING](../COMBAT-RENDERING.md).

## D-CUT-01 — Cutaway per piani (03/11/2026)

- **DECISO:**
  - **Un piano per volta.** Lo spaccato toglie i piani sopra quello in vista. Il piano si sceglie con ▲ ▼ ancorate sopra l'edificio selezionato e con la stessa riga nell'ispettore.
  - **Un solo modello** per castello (torri, porte, sezioni costruite) ed edifici civici.
  - **Default:** il castello resta con tutti i piani; gli edifici civici aprono il piano terra.
  - **Motivo:** interni ricchi ai piani alti restano leggibili se si vede un piano alla volta. Non si semplificano gli arredi.
- **Conseguenza per il Municipio:** una stanza per piano invece di più sale affiancate. Le stanze sono tante quanti i livelli civici: L1 = 1, il suo P1 resta senza funzione.

## D-GATE-01 — Torri agganciate a una porta: ingresso sul retro della porta (02/11/2026)

- **Regola, sempre:** una torre agganciata a una porta (qualsiasi socket `gate-*`, `parentTowerId` = la porta) ha l'ingresso al piano terra e il lato interno (finestre, porta, arredo del cutaway) verso il **retro della porta**, cioè l'interno della porta, qualunque sia l'angolo della torre o le mura attaccate. Vale per torri quadrate, rotonde e a D; la semitorre ha già la gola aperta sul retro e non riceve una porta. Le torri secondarie di un'altra torre restano senza ingresso al piano terra.
- **Codice:** `towerGateParent` / `gateRearVector` in `settlement-architecture.js`, usati da `structureInteriorVector` e `towerDoorSpecs` (e quindi da disegno 2.5D/3D, torce, navigazione e combattimento). Prova: `qa/gate-tower-entrance-regression.cjs`.
## 2026-11-03 — Consolidamento P0 / P2 / P3

Decisione esplicita dell'utente: P0 bridge, circle, jobmanager e knights; P2 messages; P3 verifica di pertinenza per le altre branch senza PR. Recupero dei soli residui, senza ricreare funzionalità integrate e senza PR superflue. I contratti D-046 (figure 2D), D-049 (unico allocatore economico) e la decisione ancora aperta D-051 restano invariati. Circle conserva le scorte strategiche in State.siege.stock: la conquista non può duplicarle o sottrarre inventario economico del villaggio per supposizione.


## D-CRIME-01 — Skeleton autonomo del sistema criminalità (02/11/2026)

- **DECISO per il laboratorio `/crime/`:** separare criminalità, ordine pubblico e tensione sociale. La severità, gogna e patibolo possono aumentare la deterrenza **ma anche il risentimento**; assistenza/ospizio e presidio agiscono su leve diverse. La sommossa è una fase di escalation, non un generico malus; la rivolta non viene risolta da un secondo sistema di combattimento.
- **CONTRATTO DI SVILUPPO:** solo fixture locali e deterministiche, salvataggio dedicato, nessuna mutazione del `State` canonico o duplicazione di popolazione/risorse. La gestione effettiva riuserà popolazione, economia, stanze e Combat quando sarà integrata.
- **DECISO (03/11/2026):**
  - **Tribunale:** è una stanza del Municipio, che ha una stanza per piano (tante quante i livelli civici, D-CUT-01) con un catalogo civico separato da quello del castello. Il tribunale richiede L2.
  - **Ospizio:** annesso della Chiesa L2.
  - **Guardia e prigione:** sono le funzioni di stanza esistenti (torri T2/T3, porte, sezioni costruite) e anche stanze (piani) del Municipio. La **prigione** sta solo al piano terra (P0), mai nelle porte, e ha **al massimo 5 detenuti per cella** (03/11/2026).
  - **Gogna, forca e patibolo:** tre strutture di piazza distinte e collocabili, sul contratto `eventVenue`, rappresentate vuote e sobrie. Anche in `/crime/` il patibolo è un flag separato dalla forca (prima «Forca / patibolo»); i salvataggi vecchi lo caricano spento.
- **ANCORA PROPOSTO/DA VERIFICARE:** soglie numeriche, eventi e durate; personale delle guardie; lettura delle strutture reali da parte di `/crime/`.
- [Specifica del prototipo](../crime.md). La roadmap strategica attuale resta invariata.


## D-MASTIO-01 — Ingresso rialzato del mastio (02/11/2026)

- L'ingresso rialzato è uno stato della torre mastio (`tower.keepEntrance`), non un nuovo tipo di struttura: progressione scala di legno → scala in pietra, levatoio come accessorio indipendente dalla scala. Solo torri in muratura indipendenti di almeno 2 piani; costruito resta della torre anche se il mastio viene spostato.
- Con l'ingresso rialzato la torre non ha porta a terra: l'unico accesso dal suolo è il piede della scala, e nessuno con il levatoio alzato. Motivo: il mastio è l'ultimo rifugio (D-011), il levatoio lo rende difendibile anche a mura cadute.
- L'ariete non colpisce il battente del mastio: sta al primo piano, fuori portata di un ariete a terra, ed è proprio il motivo storico dell'ingresso rialzato. Contro il mastio chiuso l'assalitore brucia la scala di legno (o, quando ci saranno, porta scale d'assalto al pianerottolo). Il mastio non ha porte verso il cammino di ronda (regola valida per ogni mastio): non si entra dalle mura né lo si attraversa.
- Gli assalitori prendono il mastio chiuso con una scala d'assalto alla porta: il battente alzato ha una resistenza propria e si abbatte a colpi d'ascia (o si brucia); senza battente la porta non oppone resistenza. Non si usa il riempimento dei fossati (serve alle macchine pesanti, non a raggiungere un primo piano).
- Scala o battente distrutti non isolano gli occupanti: calano una scala a pioli dalla porta e la ritirano davanti al nemico.

## D-MARCH-01 — Modalità attacco e conquista facoltativa (30/10/2026)

**VINCOLO DI GAME DESIGN:** il giocatore può guidare una compagnia militare sulla world map al posto di gestire direttamente un feudo. Una volta arrivato può razziare, iniziare un assedio o ritirarsi. Razzia e distruzione anche soltanto parziale sono **persistenti** e non obbligano a terminare l'invasione. Il giocatore può interrompere un'operazione in qualsiasi momento. Anche dopo aver espugnato le difese **l'annessione è un comando volontario**, non l'esito automatico dell'assedio; la campagna può proseguire.

**CODICE DIMOSTRATIVO SOLO SUL BRANCH feature/march-skeleton:** /march/ implementa la sequenza sopra su fixture isolate, non ancora sui feudi della partita. La vittoria è immessa soltanto da un tasto TEST e non è un'assalto simulato. Nella V1 World/Feudal, Combat, Siege, economia e save saranno quelli condivisi: niente doppio ledger o secondo motore d'assedio. [Specifica](../march.md).


## D-PANELS-01 · Centro di controllo del feudo (29/10/2026)

**DESIGN e codice sulla branch `panels`, non su `main`:** i pannelli di controllo sono un livello di osservazione/gestione nel Profilo della partita, non uno stato economico parallelo. Nove aree (Generale, Popolazione, Economia, Proprietà, Scorte, Militare, Cantieri, Diplomazia, Avvisi), usando `ConquerGame.read` e comandi del motore. Lo storico è mostrato solo dove esiste (`balanceHistory` mercato settimanale); nessuna serie fittizia. Distinguere scorte economia/Siege e numero di soldati effettivi/capienza caserme. **Festività, diplomazia avanzata e leve reali restano TBD**, come descritto in [management-panels](../management-panels.md). Nessuna modifica alle priorità della roadmap M0–M5.

## Hardening strade e WebGL (23/10/2026)

**D-FIX-01 · CODICE SU BRANCH `fix/main-founding-dev-webgl-20261023`:** ogni programma shader WebGL2 possiede il proprio VAO: abilitazioni e associazioni degli attributi non passano a programmi diversi quando viene eliminato un buffer di mesh. Rimangono il polling differito di D-038 e il fallback Canvas per errori veri; nessuna nuova query GPU sincrona nel disegno. La riparazione delle arterie prepara segmenti e ponti cedendo il controllo anche durante le scansioni dei fiumi; sostituisce la route e apre i corridoi forestali solo dopo una verifica finale della revisione di navigazione. Annullare la preparazione non pubblica topologia parziale e conserva quella precedente. Il percorso sincrono usa lo stesso generatore di ponti. Motivazioni e prove nel [report](../main-fixes-diagnosis-2026-10-23.md); nessuna modifica al contratto dei default DEV automatici o alla roadmap.

> **Stato codice riconciliato al 23/10/2026:** D-LAB-01 e D-042 sono implementati in `main`. Le specifiche e decisioni sono invariate; cambia soltanto il riferimento di integrazione. [Audit](AUDIT-2026-10-23.md).


> Data di **registrazione**: 2026-10-16. Le date originali di decisione non sono ricostruite dove non verificabili.
> Classi: **VINCOLO** (principio espresso), **DESIGN** (direzione esplicita ma non prova di codice), **CODICE** (contratto osservato), **PROPOSTA**, **APERTO** (conflitto/decisione necessaria).

## Converge — regole assedio (20/10/2026)

**Applicazione D-031/D-032 sulla branch `converge`:** le restrizioni delle armi contro mura, torri e gatehouse sono implementate nel motore attuale, preservando il sistema di campate, le brecce e la separazione fra portone e torre-porta. Test dedicati disponibili, QA su pull request necessaria. La vecchia branch `assedio` non va fusa integralmente.

**Riallineamento PR #61 (23/10/2026):** D-031/D-032 si applicano insieme a D-042: le immunità dei nuclei non proteggono la grata. I colpi alla porta continuano a raggiungere prima la grata abbassata, il fuoco la attraversa; restano tre integrità indipendenti. Conservati gli aggiornamenti di `main` fino a `518e830`, inclusi terrapieni e ridisegno coalescente.

## Asset Lab (23/10/2026)

**D-LAB-01 · CODICE SU MAIN dopo PR #81 (originariamente branch `feat/asset-lab-complete-catalog`):** il Lab non duplica la geometria del castello. Per le strutture che dipendono dall'intero motore (terreno, impronte, merli, tetti) carica il gioco in un iframe nascosto `index.html?assetlab=1`: in questa modalità `window.__CONQUER_ASSET_LAB__` blocca `saveLocal`, legge uno slot vuoto, salta Supabase e telemetria remota. Le varianti mostrate sono quelle di `ConquerSiegePreview.GALLERY`; le nuove varianti si aggiungono lì, non nel Lab.

**D-LAB-02 · CODICE su branch `feat/asset-lab-audit`:** l'audit visivo usa i renderer del Lab e del gioco, mai un renderer parallelo. Gli stati delle fortificazioni sono quelli del gioco (`constructionProgress`, fasi di `galleryPhases` via `ConquerSiege`, `structureCutaway`). La baseline `qa/asset-audit-baseline.json` si aggiorna solo dopo la revisione dei fogli provini; i problemi accettati si registrano come deroghe con motivo, non abbassando le soglie. In sandbox `?assetlab=1` non gira la simulazione e il seed è fisso.

## Aggiornamento clay (19/10/2026) — solo design, non codice

**D-CLAY-01 · DESIGN:** introdurre Argilla (`clay`) come materia prima e mattoni cotti (`brick`) come materiale alternativo alla pietra per costruzioni murarie e fortificazioni; variante rosso/marrone della muratura esistente e **durabilità massima 80%** rispetto alla pietra, senza duplicare geometrie o sistemi di combattimento.

**D-CLAY-02 · DESIGN:** la Cava esistente può produrre `stone` sulla roccia ripida oppure `clay` vicino a fiumi/torrenti/laghi (**entro 6 U**); nessuna nuova cava tipologica né fornace/risorsa `brick`. I lavoratori rimangono L2 e si usa il ledger unico.

**D-CLAY-03 · DESIGN:** la conversione riguarda tutti gli elementi che consumano pietra e ne cambia costi e rendering; materiali selezionabili per singolo elemento costruibile per consentire castelli misti. Porte lignee e strutture in legno restano indipendenti. Vasellame rimandato a un'eventuale specializzazione L3.

**D-CLAY-04 · CONTRATTO TECNICO DA SVILUPPARE:** proteggere la compatibilità con `Civil`: `material` ha già il significato wood/stone su tower/gate e la migrazione attuale non accetta `brick`; `State.resources` e ledger sono separati; nessuna affermazione di implementazione finché non si risolvono questi punti con QA. Guida: [CLAY-DEVELOPMENT](../CLAY-DEVELOPMENT.md), [piano QA](../CLAY-REGRESSION-PLAN.md).

## Aggiornamento Civil (17/10/2026)

**D-CIV-01 · DESIGN esplicito:** chiesa e locanda hanno lotti Voronoi di pertinenza; il mercato non ha un lotto privato. Applicazione attraverso il sistema catastale già condiviso con le abitazioni, senza duplicare recinzioni. La piazza è un nuovo edificio pubblico e non genera un lotto di pertinenza.

**D-CIV-02 · DESIGN esplicito:** tre livelli di sviluppo (L1–L3) per edifici civili esistenti chiesa/locanda/mercato e nuova Piazza; tre varianti di Piazza (pavimentata, fontana, verde). Nella prima iterazione il livello è **skeleton di configurazione**, non un modificatore economico o di servizi; le forme/scale definitive restano future. Fonte tecnica: branch [`Civil`](https://github.com/erykwest/CONQUER/tree/Civil), `src/settlement-core.js`, `src/settlement-urban.js` e pannello `src/settlement-app-rooms.js`.

**D-CIV-03 · DESIGN/CODICE su branch `Civil` (17/10):** ogni annesso civile è una struttura separata con `parentId` verso chiesa, taverna o mercato, tipo da catalogo (`annexType`), footprint e sblocco per `civicLevel`. Chiesa/taverna: costruzione solo dentro il lotto Voronoi; mercato: estensione pubblica vicina al mercato, vietato occupare lotti privati. I figli vengono eliminati insieme al padre; il livello non può scendere sotto il requisito di un annesso esistente. Per ora nessuna produzione, capacità, staff o costo, e rendering 2D/3D provvisorio. Dimensioni, limiti quantitativi e raggi sono valori di skeleton da rivedere al bilanciamento.

**D-CIV-04 · DESIGN/CODICE su branch `Civil` (17/10):** alla chiesa **L1** spetta già un **cimitero interno al lotto Voronoi**, non da costruire manualmente: è una componente derivata del terreno di pertinenza, visibile con tombe schematiche e riservata agli annessi ulteriori. Quando il lotto non offre spazio sufficiente, non esce dai suoi confini. La taverna sblocca a **L2** una **estensione birreria** costruibile, che deve stare vicino alla struttura madre e nello stesso lotto. Resta uno skeleton, senza funerali, produzione di birra o gestione di personale.

## Registro delle decisioni

| ID | Classe | Decisione o regola da preservare | Conseguenza |
|---|---|---|---|
| D-001 | VINCOLO | Sviluppare prima interazioni solide e coerenti; grafica migliorabile in seguito. | La milestone si chiude con comportamento verificato, non con asset. |
| D-002 | DESIGN | Evitare proliferazione di risorse e catene: beni principali Cibo, Legno, Pietra, Metallo; Oro come valuta, Equipaggiamento come trasformato. | Quattro nodi produttivi principali e funzioni nelle strutture; **nota:** il ledger attuale contiene anche `luxury` — non eliminarlo senza decisione. |
| D-003 | CODICE/DESIGN | Economia civile aggregata per coorti L1–L4; figuranti visibili non diventano automaticamente agenti contabili autonomi. | Non duplicare produzione o salario per ogni figurante animato. Fonte: [economy.md](../economy.md). |
| D-004 | DESIGN | `tier` civile e `currentJob` distinti; fallback almeno L2→L1 quando un lavoro specializzato manca. Militari e cavalieri fuori dalla gerarchia civile. | Riassegnazione lavoratori e stagionalità coerenti. |
| D-005 | CODICE | Lavoro ordinario Mon–Ven; sabato mercato, domenica riposo nel ledger attuale. | Calendario unico anche per animazioni e attività, dopo riconciliazione. |
| D-006 | DESIGN | Economia territoriale: bioma e idoneità locale → poli produttivi → villaggi → capitale feudale → capitale regno. | Non introdurre meccaniche di tributo prima del surplus reale. |
| D-007 | DESIGN | Logistica locale ordinaria astratta attraverso connettività; **carovane fisiche** per tributi, tesori e rifornimenti strategici intercettabili. | Ridurre costi simulativi; una carovana deve avere vero carico e transizione World→Combat. |
| D-008 | DESIGN | Quattro poli: Farm Hub, Logging Camp, Cava, Miniera. Fabbro/mercato/servizi e Built Sections coprono funzioni accessorie. | Niente catalogo di 20 strutture intermedie. |
| D-009 | DESIGN | Araldica come **SVG rettangolare indipendente dal supporto**: `patternId+C1+C2+symbolId+C3+C4`; clipping nell'oggetto. | Un singolo editor Profile Panel propaga alle istanze condivise. |
| D-010 | DESIGN | Assedi con tempo continuo, attacco e blocco, consumo delle riserve, accessi multipli indipendenti, sortite, rinforzi e resa. | Bloccare davvero *tutti* gli accessi utili prima di affamare una fortezza. |
| D-011 | DESIGN | Mastio assegnabile a una torre esistente, unico per castello; difesa progressiva e ripiegamento di truppe/civili. | Ultimo obiettivo tattico, non un edificio duplicato. |
| D-012 | DESIGN | Funzioni del castello in Built Sections/tower slot: deposito, granaio, caserma, armeria, scuderie, comando ecc. | Capienza e vincoli di piano/accesso prima dei grandi assedi. |
| D-013 | DESIGN | Fortificazioni: palizzate, fossati, ponti, levatoi, basamenti; materiali/danni localizzati e incendi. Nessuna polvere da sparo. | La struttura è parte della navigazione e della guerra, non solo del renderer. |
| D-014 | DESIGN | Milizia temporanea: civili reclutabili passano da armeria a slot; altri civili si rifugiano; guarnigione regolare ha priorità. | Vincoli di percorso, armi, capienza e costo reale. Regole demografiche specifiche da rifinire. |
| D-015 | DESIGN | Audio contestuale: ambiente dinamico per stagione/meteo/giorno; edifici/unità attivati da selezione o zoom; crossfade e budget voci. | Assets locali sono sorgente, non contenuto automaticamente disponibile a Git. |
| D-016 | DESIGN | Distribuzione indie iniziale leggera, con possibili devlog, pagina gioco, follower, sostegno volontario. | Pubblicazione/Steam/cessione concept non sono decisioni di sprint. |
| D-017 | VINCOLO TECNICO | Simulazione e grafica il più possibile separate; evitare motori duplicati; seed e persistenza compatibili. | Audit moduli e test prima di un refactor ampio. |
| D-018 | VINCOLO OPERATIVO | Modifiche su branch da main, QA, PR e deploy Vercel automatico solo su main. | Fonte prescrittiva: [AGENTS.md](../../AGENTS.md). |
| D-019 | DESIGN ESPLICITO (ECONOMY 12/10) | Proprietà produttive *lord* o settore privato **L4 aggregato**; il singolo figurante non ha capitale/contabilità propria. | Case/attività fisiche, bilanci per coorte. [Fonte](sources/ECONOMY-2026-10-12.md). |
| D-020 | DESIGN ESPLICITO (ECONOMY 12/10) | Quote aggregate vendita **0/25/50/75/100%** per tipo signorile + target riserva; oltre il target si offre l'eccedenza, oro solo a transazione conclusa. | Prezzi da domanda/offerta locale, domanda estera esplicita. [Fonte](sources/ECONOMY-2026-10-12.md). |
| D-021 | DESIGN ESPLICITO (ECONOMY 12/10) | Produzione giornaliera, consumo e scambi settimanali, salari/investimenti mensili, rivalutazione salari e redditività annuali; campi abbandonati dopo 3 annualità negative, altri privati dopo 2. | Guerra interrompe produzione anche per pochi giorni; L4 richiede 20% di margine netto. [Fonte](sources/ECONOMY-2026-10-12.md). |
| D-022 | DIREZIONE TECNICA (VISUAL 14–15/10) | Mantenere araldica e animazioni procedurali condivise; verificare cache/LOD e prestazioni prima di rasterizzare o costruire un nuovo Asset Manager. | I prerender locali non provano deploy. [Fonte](sources/VISUAL-AUDIO-2026-10-14.md). |
| D-023 | PROPOSTA STORICA (VISUAL 15/10) | Valutare prototipo **3D semantico** rispetto a sprite prerenderizzati, considerando torre/mura, cutaway, cantiere, danni e fallback. | **SUPERATA QUANTO ALL'ASSENZA DEL RENDERER** da D-028: un WebGL2 3D ora esiste su main; pipeline definitiva e parità in tutti gli scenari non certificate. [Fonte storica](sources/VISUAL-AUDIO-2026-10-14.md). |
| D-024 | PREFERENZA ESPLICITA (MUSICA 15/10) | Per i prompt Suno: **Style e Lyrics separati**; Lyrics soltanto descrittivo; Style sotto **1000 caratteri**. | Suno Pro dichiarato acquistato, brani/licenze da inventariare; non presume audio integrato. [Fonte](sources/VISUAL-AUDIO-2026-10-14.md). |
| D-025 | PRINCIPIO TECNICO (MINIMAP 15/10) | Il LOD cambia solo la rappresentazione della stessa entità; i marker nemici rispettano la visibilità tattica. | **STATO PR STORICO SUPERATO DA D-029**: [PR #44](https://github.com/erykwest/CONQUER/pull/44) integrata il 16/10; principio invariato. [Fonte storica](sources/MINIMAP-2026-10-15.md). |

| D-026 | PREFERENZA ESPLICITA (AUDIO 14/10) | Ambiente sonoro legato a stagione/meteo/giorno-notte; **SFX di edifici/unità soltanto se selezionati o con zoom almeno 30%** (soglia di ingrandimento). | Dissolvenze, distanza, budget sorgenti e legame con stati reali; [Fonte Pixabay](sources/PIXABAY-SOUNDS-2026-10-14.md). |
| D-027 | DIREZIONE ASSET (AUDIO 14/10) | Libreria SFX **repertoriata su Drive**, non da presumere nel Git: 24 MP3 contati nel thread, senza ascolto qualità; preservare provenienza/licenze file per file. | Evitare distribuzione indistinta di raw file in repo pubblico, testare duplicati e manifest; [Fonte Pixabay](sources/PIXABAY-SOUNDS-2026-10-14.md). |

| D-028 | CODICE SU MAIN (15/10) | Renderer WebGL2 di castello e mondo integrato con [db6857c](https://github.com/erykwest/CONQUER/commit/db6857c2af21b4010077107876f59cc300374697); attivato per default ove disponibile, Canvas fallback/opt-out con [cc6830a](https://github.com/erykwest/CONQUER/commit/cc6830ac2b61d6a0769a4e0a9302ab639295caf0). | La scelta operativa del renderer esiste; **non** certifica import glTF, prestazioni universali o separazione totale stato/disegno. Supera solo la parte fattuale della proposta D-023. |
| D-029 | CODICE SU MAIN (16/10) | [PR #44](https://github.com/erykwest/CONQUER/pull/44) integrata al commit [2e7582d](https://github.com/erykwest/CONQUER/commit/2e7582d33575fcbdfa76605a08b09746327457c9). Minimappa navigabile, LOD militare e marker ostili rispettosi di `spotted()`. | Supera lo **stato storico** della PR aperta indicato in D-025; non chiude QA browser/mobile né autorizza a dichiarare LOD edilizio nella scena principale. |
| D-030 | CODICE SU MAIN (15–16/10) | Illuminazione ambientale per stagioni/meteo/ora ([PR #43](https://github.com/erykwest/CONQUER/pull/43)) e Nightlight WebGL2 emissivo con fallback ([PR #47](https://github.com/erykwest/CONQUER/pull/47)) integrati. | Presentazione basata sullo stato esistente; effetto sulle prestazioni e confronto A/B controllato da validare. |

| D-031 | VINCOLO DI DESIGN ESPLICITO (ASSEDIO 16/10) | **Attacchi ordinari delle unità e frecce non danneggiano mura né torri**: danno strutturale 0. Non basta essere un bersaglio selezionabile; arma/azione e tipo di elemento devono risultare compatibili nella matrice dei danni. | S-05/S-16: vietare la perdita di HP di murature e torri per attacco ordinario, indipendentemente dalla loro integrità; prevedere QA deterministiche contro bypass e impatti incompatibili. Nessuna modifica runtime in questo commit. |
| D-032 | VINCOLO DI DESIGN ESPLICITO (ASSEDIO 16/10) | **Torre-porta e portone possiedono due valori di durabilità separati**: uno per la struttura della torre, uno per il portone vero e proprio. Ogni impatto agisce sulla durabilità del componente effettivamente colpito, non sull'altra per semplice associazione spaziale. | S-22/S-24/S-25: attacco/incendio del portone non rimuove automaticamente HP alla torre-porta; distruzione del portone sblocca il passaggio secondo lo stato della navigazione, senza distruggere la torre. Regole del possibile crollo della struttura da specificare, non inventate. Nessuna modifica runtime in questo commit. |
| D-033 | CODICE + VINCOLO ESPLICITO (TERRAFORMING 19–20/10) | Il Builder offre **Terreno** e **Terrazzamento murato** con ghost non distruttivo; un terrazzamento murato non può sovrapporsi a un altro terrazzamento murato. **Chiarimento definitivo: il terrazzamento è un gradone VERTICALE color muro, con piano superiore piatto.** La collina naturale mantiene i pendii esistenti. Il magnete tiene conto dello spessore delle mura. | Stato persistito in `State.relief.terraforming`; migrazione dei terrazzamenti inclinati al profilo verticale. Canvas e WebGL2 usano facce verticali; il WebGL2 ritaglia il terreno al bordo evitando triangoli inclinati. Mutazione e invalidazione solo alla conferma. QA: `qa/terraforming-regression.cjs`; branch `terraforming`. Superata la precedente interpretazione spiovente del 20/10. |

| D-034 | CONTRATTO TECNICO LOCALE (20/10/2026) | La manutenzione stradale dopo un completamento usa gli stessi generatori e le stesse collisioni del percorso sincrono, con budget cooperativo 6 ms e revisione della navigazione verificata prima del commit. Un completamento non invalida il catasto se non lo modifica; i completamenti delle arterie aggiornano le facciate dense. Il renderer confronta il contenuto dei lotti e attende una fence con polling a timeout zero prima di leggere gli errori GPU. | Motivazione: A* sincrono, texture terreno ricostruite senza necessità e `getError` bloccante riprodotti nell'[audit del 20/10](../construction-performance-audit-2026-10-20.md). Evita riduzioni della risoluzione o rimozione del fallback. Codice locale su `fix/construction-completion-perf`, non su main; QA in `qa/construction-completion-regression.cjs`, `qa/webgl-error-poll-regression.cjs`, `qa/construction-performance.cjs`. |

Le voci DESIGN sono decisioni di *indirizzo/progetto*, **non** affermazioni che il comportamento sia già implementato.

**D-035 · CONTRATTO TECNICO LOCALE (20/10/2026):** danni ai soli HP modificano stato persistito e overlay dinamico, senza invalidare navigazione/catasto o ridisegnare sincronicamente. Nell'app completa fuoco e crolli richiedono un frame al ciclo di simulazione condiviso; il dominio mantiene il proprio comportamento e il fallback standalone. Le macerie ferme usano un buffer GPU per contenuto/rotazione, quelle in caduta restano dinamiche. Il cutaway WebGL riusa la cache composita esistente limitata a 32 MiB per pareti/arredi; occupanti, danni, selezione e propagazione restano guidati dallo stato originale. Motivo e alternative verificate: [audit round 2](../fire-collapse-cutaway-performance-audit-2026-10-20.md). Codice locale su `fix/construction-completion-perf`, non rilasciato; nessuna riduzione di frammenti, collisioni o regole del fuoco. I colli Canvas/brigata rimangono espliciti.

**D-036 · CONTRATTO TECNICO LOCALE (20/10/2026):** i percorsi della brigata usano
lo stesso A* del chiamante sincrono, esposto anche come generatore e consumato con
budget condiviso indicativo di 4 ms. Priorità rotante tra addette e cancellazione
su revisione della navigazione; una rotta fallita non autorizza un segmento diretto
attraverso gli ostacoli. Sagome/costi dei nodi sono memo della singola ricerca;
le tangenti a pozzi/torri tonde richiedono distanza continua dal segmento.
Le macerie Canvas sono memorizzate soltanto quando tutte le mesh sono ferme,
nella cache composita esistente da 32 MiB: ordine del painter preservato, pan
riutilizzabile, nuove mesh/proiezione cambiano chiave. Il raggruppamento di triangoli
consecutivi dello stesso colore riguarda il primo disegno statico; niente culling
né riduzione dei frammenti. Motivo, alternativa scartata e prove:
[audit round 3](../movement-collapse-performance-audit-2026-10-20.md),
`qa/movement-path-performance-regression.cjs` e benchmark browser. Il costo dei
crolli ancora in movimento e la variabilità dei frame restano espliciti. Codice
locale su `fix/construction-completion-perf`, non rilasciato.

**D-037 · CONTRATTO TECNICO LOCALE (21/10/2026):** nel test 40 contro 30 un
fante/arciere individuale è una sola entità e una sola figura, distinto dalle
squadre/pattuglie esistenti. I tipi persistiti includono `infantry` e `archer`;
il profilo dell'arciere non richiede un secondo campo ridondante. Il motore del
tiro è condiviso fra entrambi gli schieramenti tramite argomenti aggiuntivi
opzionali di `ConquerCombatRules.update`, compatibili con i chiamanti precedenti.
I record mobili mantengono il proprietario e non autorizzano un tiro da un morto
o da chi è in mischia/sulle scale. Portata/distanza precedono collisioni e LOS
costose; i loro verdetti restano necessari per le coppie vicine. Nessuna modifica
ai valori di HP, armatura, dado o danno strutturale. Il driver QA invia ordini
attraverso i percorsi reali; non decide morti o danni e non costituisce una nuova
IA strategica. Motivazione e prove: [audit 40/30](../mass-battle-performance-audit-2026-10-21.md).
Codice locale oltre `9e1b6a5`; il picco `getError` rimane aperto, il tentativo di
fence aggiuntive non è stato mantenuto.

**D-038 · CONTRATTO TECNICO LOCALE (21/10/2026):** le animazioni militari in
pausa condividono il ciclo visuale della simulazione con incendi e crolli;
il modulo del combattimento non avvia un secondo RAF per ridisegnare la scena.
Il controllo errori WebGL mantiene la verifica per perdita del contesto a ogni
disegno, ma distanzia le query sincrone `getError` di almeno 1 s. La fence viene
emessa dopo front/luci e mantiene l'età iniziale quando sostituita: dopo 1 s di
attesa il controllo viene comunque eseguito, accettando un possibile blocco
residuo invece di nascondere gli errori sotto carico continuo. Errori, wait
fallita e allocazione sync fallita conservano il fallback Canvas.
Questa scelta riduce i costi cumulativi; **non elimina le singole attese GPU**
né certifica FPS a 1×. Il contratto aggiorna il posizionamento del checkpoint
descritto da D-034; il tentativo di sole fence aggiuntive ricordato in D-037
resta scartato. Nessuna modifica al framebuffer o rinvio dei frame viene
mantenuta. Motivazioni, esperimenti e misure nell'[audit esteso](../mass-battle-performance-audit-2026-10-21.md).
Codice locale oltre `9e1b6a5`, nessuna nuova pubblicazione.

## Nuovi contratti registrati dall'audit del 21/10/2026

**D-039 · VINCOLO OPERATIVO / PR:** quando una pull request (anche con base non `main`) modifica sorgenti, QA, asset o runtime, i cambiamenti della **stessa PR** includono `docs/context/STATUS.md`, `docs/context/BACKLOG.md`, `docs/context/CHANGELOG.md`. `ROADMAP.md` e `DECISIONS.md` devono essere aggiornati **quando** evolvono milestone, architettura o scelte; in assenza di cambi, la PR le dichiara esplicitamente invariate. È attivato un check automatico `Context sync`: verifica la presenza dei tre file nel diff, non la correttezza semantica. [Procedura](PR-WORKFLOW.md). Il blocco *effettivo* del merge richiede che il check sia reso obbligatorio da branch protection/ruleset GitHub; `main` risultava non protetta al 21/10.

**D-040 · CODICE SU MAIN / limite funzionale:** [PR #71](https://github.com/erykwest/CONQUER/pull/71) implementa rappresentazione e utensili dei lavoratori/cantieri; **non** dimostra da sola consumo reale di lavoro L1 e scorte. Tale integrazione è dichiarata in [PR #55](https://github.com/erykwest/CONQUER/pull/55) tuttora OPEN. Animazione = osservabilità; contabilità/squadre disponibili = meccanica, da provare separatamente.

**D-041 · CODICE SU MAIN / limite assedio:** [PR #73](https://github.com/erykwest/CONQUER/pull/73) aggiunge terra di riporto d'assalto compatibile col terrain boolean corrente; **non** implica implementazione di tutte le macchine o condizione di resa per blocco. Requisiti S-01–S-25 rimangono chiusi solo con prova di comportamento di ogni sistema.

## Eventi (branch `events`, 22/10/2026)

**D-044 · VINCOLO DI DESIGN ESPLICITO (EVENTI 22/10; registrata sulla branch come D-042, rinumerata al merge per la collisione con D-042 portoni):** lo spiazzo polivalente per eventi programmati misura **14 × 10 U** (lato lungo sull'asse x locale, fronte a −y), non più 6 × 10 come nello skeleton iniziale. **Motivazione:** il 6 × 10 risultava evidentemente troppo piccolo per giostra, circo e sagra a grandezza reale; con 14 × 10 entrano liste di oltre 10 U con quattro tribune, il tendone con carri e tende, la sagra con quattro bancarelle e otto tavoli, e anche l'arena a U. **Alternative scartate:** 6 × 10 con oggetti rimpiccioliti; taglie multiple (rinviate). **Impatto:** `VENUES.festivalGround` e `SETUPS` in `src/settlement-events3d.js`, `qa/events3d-regression.cjs`, [docs/events/README.md](../events/README.md).

**D-045 · VINCOLO DI DESIGN ESPLICITO (EVENTI 22/10; già D-043 sulla branch):** tribune, arena e palchi seguono l'araldica del regno; tende dei cavalieri, rastrelliere e armature usano coppie casuali tra rosso, blu, giallo, verde e bianco (estesi oltre i primari perché le 8 tende dell'arena superano le 6 coppie possibili), **mai due tende con la stessa coppia nello stesso spazio**; in arena, torneo e circo le tende hanno rotazione casuale ±40° e spostamento fino al 75% della loro misura; merci scatter, rastrelliere e armature in ogni allestimento hanno orientamento libero (scatter) o ±35° e spostamento fino al 200%; ogni spostamento è scartato se urta un altro oggetto o esce dal lotto (si riprova più vicino, al limite resta nella posizione di base); festoni, circo e stoffe del palco degli artisti mantengono colori festosi fissi.

**D-042 · DECISIONE ESPLICITA + CODICE SU MAIN dopo PR #76 (23/10/2026; originariamente branch `portoni`):** la **grata (saracinesca)** è uno **strato difensivo separato**, non un bonus di resistenza della porta. Estende D-032: il portone in pietra con grata ha tre durabilità indipendenti (torre-porta `core`, grata `portcullis` 120 HP, porta `door`). Una grata abbassata assorbe i colpi diretti alla porta (ariete, macchine) finché non è distrutta; il **fuoco** la attraversa e colpisce la porta. Abbassata sbarra il passaggio anche a porta aperta o sfondata; distrutta resta piegata e mezza alzata, non sbarra nulla e va riparata. L'accesso è violato solo con porta sfondata **e** nessuna grata abbassata (`gateBreached`).

## Cavalieri e diplomazia (PR #72 portata su main in 2D, 28/10/2026)

**D-046 · DECISIONE ESPLICITA DELL'UTENTE (28/10/2026):** umani e animali, cavalli compresi, restano **figure 2D** (disegno piano / billboard). Le mesh 3D generate con Blender per figure umane e animali sono scartate: niente `settlement-knights3d.js`, `knight-models.js`, `tools/blender/build_knights.py` né stile «flat» delle mesh 3D. Cavalieri a cavallo e messaggero usano solo `ConquerMounted2D` (`src/settlement-mounted2d.js`, il cavallo 2D approvato di `settlement-animals.js` con l'aggancio `onBody`). **Alternative scartate:** cavaliere 3D disegnato piatto (PR #72) e 3D a facce ombreggiate. **Impatto:** `drawMountedKnight` in `settlement-combat.js` e `ConquerDiplomacy.draw`; `qa/diplomacy-regression.cjs` fallisce se ricompaiono `ConquerKnights3D`/`ConquerKnightModels`. Le carovane della diplomazia restano separate dai convogli dell'economia (#55): l'unificazione è un lavoro successivo, attraverso l'interfaccia `window.ConquerDiplomacy`.


## Economia — lavoro L1 unico (28/10/2026)

Le decisioni D-033…D-038 delle branch #55 e `jobmanager` avevano numeri già usati su `main` per altri temi: sono riportate qui con numeri nuovi.

**D-047 · CODICE SU MAIN dopo #98 (da #55, 19–20/10):** dopo la fondazione il Builder usa le scorte e la tesoreria di `ConquerEconomy`; `State.resources` è solo la proiezione per la UI. La fondazione dà una dotazione una tantum e 4 L1 fondatori senza casa. Bilancio settimanale per bene: prodotto, domanda, soddisfatto, carenza per offerta o per denaro, trend a 4 settimane. Con `?dev=1` il minimo di 10000 si applica alle scorte del castello.

**D-048 · CODICE SU MAIN dopo #98 (da #55, 20/10):** i cantieri manuali avanzano solo con L1 reali: giornate-operaio lun–ven, al massimo 3 L1 per cantiere, percorso pedonale raggiungibile, salario pagato dal signore per il lavoro svolto (cantiere fermo se la tesoreria è vuota). Strade, case e campi procedurali conservano i timer.

**D-049 · CODICE SU MAIN dopo #98 (unifica #55 e `jobmanager`):** un solo allocatore L1, `ConquerEconomy.laborAllocation`. Ordine: industrie; pastori protetti (case `goat`/`shepherd`, almeno uno per gregge, di più se il cibo accessibile copre meno di 14 giorni); cantieri; taglialegna (prima dei cantieri solo con legna bassa); pastori di ritorno al gregge; liberi. Il pascolo produce 0,9 cibo privato per pastore e giorno lavorativo. Non si porta `ConquerJobManager`. **Alternativa scartata:** il modello di cantiere di `jobmanager` (`workRequired` con priorità), che duplicava D-048.

**D-050 · CODICE SU MAIN dopo #98 (da `jobmanager` D-034, 20/10):** il villaggio compra il cibo al mercato; il castello dà razioni solo per ordine del signore, salvato in `State.policies.rations` (`market` predefinito, `half`, `full`; i vecchi valori numerici valgono `market`). Le razioni escono davvero dal magazzino. Felicità separata L1–L4: sale se la classe mangia, scende con fame e mezze razioni, sale con razioni piene; il benessere è la media pesata. Servi L1/L2 vincolati al feudo, L3/L4 liberi: la migrazione non è implementata.

**D-051 · DECISO 05/11/2026:** scelta esplicita dell’utente: i campi sono lavorati esclusivamente dagli L2. Nel branch fix/fields-l2-only allocazione economica e assegnazione fisica escludono gli L1, anche nei salvataggi esistenti. Senza L2 disponibili le lavorazioni agricole restano ferme. Chiusa la scelta residua di jobmanager; archivio conservato nel tag archive/jobmanager.
**D-052 · CODICE SU MAIN dopo #99 (da `jobmanager` D-035/D-036, 20/10):** routine settimanali visuali. Uomini adulti: lavoro fino alle 18:00, poi svago (`LEISURE_VENUES`: locanda, mercato, pozzo); sabato mattina mercato, domenica mattina messa, pomeriggi di svago. Donne adulte: L1/L2 lotto al mattino, L3 mercato, L4 svago; sabato mercato, domenica messa, pomeriggi di svago. Solo strutture completate e raggiungibili, nessun teletrasporto; nessun effetto economico. Lo svago serale e il weekend hanno la precedenza sui pastori.
**D-053 · CODICE SU MAIN dopo #101 (unifica #55 commercio e `feature/autonomous-urban-economy`):** un solo catalogo di botteghe, quello urbano (7 mestieri → 5 Beni L3). Le botteghe nascono da sole nelle case L3 (una per casa, nessun comando del giocatore), con scelta pesata deterministica per seme; i prezzi dei Beni L3 della settimana N usano solo le osservazioni della N-1, aggiornando un bene al giorno. Le vendite spostano monete esistenti dalle famiglie al portafoglio L3. I Beni L3 restano fuori da `ConquerEconomy.GOODS` (UI aggregata «Beni L3»). Ricette e consumo di materie prime non sono ancora simulati. **Alternative scartate:** botteghe registrate a mano di #55 (`registerShop` resta come API) e moduli ES non collegati.
**D-054 · CODICE SU BRANCH `feature/economy-convoys` (unifica #55 convogli e #96 carovane):** un solo sistema, `ConquerConvoys`, salvato in `State.economy.commerce` (`lordConvoys`, `journeys`, `nobleJourneys`). Le carovane della diplomazia sono convogli del signore: oro, merci e provviste escono dal castello in un solo passo alla partenza (o all'accantonamento), altrimenti il convoglio resta bloccato; una merce per carro; scorta entro i posti di caserma. `ConquerDiplomacy` crea e modifica i convogli attraverso questa interfaccia e non tiene più una lista propria. Completa la nota finale di D-046. I cartelli di prova usano la mesh `signpost` di `ConquerScatterModel` e il `settlement-wagons.js` di main.
**D-055 · CODICE SU BRANCH `feature/economy-vehicles` (da `economic-balances-animations`, applica D-046):** i veicoli su strada sono `ConquerVehicles`, solo 2D: instradamento Dijkstra sulle strade completate, moto con accelerazione, curve e frenata, disegno con `ConquerWagons.drawWagon` e cavalli `ConquerAnimals.drawAnimal` alla scala di bestiame e cavalieri. **Alternativa scartata:** mesh 3D di carro e cavalli (`ConquerWagons3D`, `ConquerAnimals3D`, stile «flat») del branch d'origine.
**D-056 · CODICE SU BRANCH `feature/multi-wells` (30/10/2026, richiesta dell'utente):** più pozzi per villaggio. `State.village.wellId` resta il **pozzo fondatore**: unico a fondare il villaggio, a generare le quattro strade maestre verso i bordi, il seme del villaggio e la dotazione dell'economia; demolirlo azzera ancora il villaggio (con i pozzi successivi, rimborsati). Ogni pozzo successivo è un edificio normale: anelli bianco/giallo/verde propri (stessi raggi 20/14/7), centro di crescita per case e campi (distanza dal pozzo più vicino, raggio di crescita comune), squadre antincendio, e **una** strada principale (`routeId 'well-main:<id>'`, `roadClass:'arterial-well'`, `wellFor`) verso il pozzo fondatore, troncata a T sulla prima strada principale che incrocia. Il **centro villaggio** è un ruolo (`State.village.centerWellId`, assente = pozzo fondatore) designabile dall'ispettore come il mastio; porta l'etichetta col nome del villaggio ed è la meta degli emissari senza mastio. I pozzi non centro hanno un nome di quartiere/borgata (`wellName`, max 32 caratteri) mostrato in ispettore e sulla mappa. Salvataggi vecchi: un pozzo, nessun `centerWellId` → centro = fondatore. **Alternative scartate:** spostare strade maestre ed economia sul centro designato (avrebbe rigenerato la rete e il seme a ogni cambio di ruolo); strade maestre anche dai pozzi successivi (contrario alla richiesta).
**D-057 · CODICE SU BRANCH `feature/houses-blender` (scelta dell'utente del 02/11; D-056 è dei pozzi multipli, D-058 e D-059 dei branch `fix/house-fire-collapse` e `feature/l3-workshop-cutaway`):** le case passano al 3D con un **kit modulare Blender** montato dal gioco sulle sue piante procedurali (proporzioni per id, schiere, ali L/T, sporto, `houseFacadePlan`, `houseDoorInfo`, `chimneySpecs` restano le regole); **pilota L3**, poi L1, L2, L4 con lo stesso kit. Il kit vale in World 3D (WebGL2); il fallback Canvas 2.5D conserva il disegno procedurale. **Alternative scartate:** un modello Blender intero per variante scalato sull'impronta (graticcio deformato, misure variabili delle schiere non rispettate); il kit anche nel painter 2.5D (falde e timpani non ordinabili senza depth buffer).
**D-058 · CODICE SU BRANCH `fix/house-fire-collapse` (scelta dell'utente del 02/11; D-056 è dei pozzi multipli, D-057 e D-059 dei branch `feature/houses-blender` e `feature/l3-workshop-cutaway`):** una casa, una locanda o un mercato che un incendio consuma fino in fondo **crolla** (macerie e braci), a qualunque livello. **Alternativa scartata:** lasciarla in piedi con un aspetto «bruciato». Un incendio spento prima resta un danno; i mulini restano sventrati in piedi; fortificazioni in legno invariate.
**D-059 · CODICE SU BRANCH `feature/l3-workshop-cutaway` (completa D-053; D-056 è dei pozzi multipli, D-057 e D-058 dei branch `feature/houses-blender` e `fix/house-fire-collapse`):** la bottega L3 si vede in sezione **solo quando la sua casa è selezionata**, come chiesa e locanda (#90); nessun interruttore né stato salvato. Si apre solo il pianterreno (la bottega su strada); il piano abitato sopra sparisce insieme a tetti e comignoli. L'artigiano viene disegnato al banco solo quando la sua routine lo terrebbe alla porta di casa, quindi le routine (D-052) e la produzione (D-053) restano l'unica fonte di verità. **Alternative scartate:** toggle `cutaway` persistente come per torri e porte (le case sono centinaia e generate dall'urbanistica); interni sempre aperti per tutte le botteghe (illeggibile a scala di città).
**D-FIELD-LEND-261113 · CODICE SU BRANCH `fix/idle-peasants` (scelta dell'utente del 13/11/2026; riscritta lo stesso giorno dopo SOC-CLASS-02, D-SOC-CLASS-261112, che porta i campi su L1):** il contadino che stamattina non ha lavoro al campo non resta fermo né viene pagato per stare a casa. La scelta si fa **una volta per giorno lavorativo, al mattino**: (1) ogni campo in stagione chiede tanti L1 quante sono le strisce **ancora aperte** al primo calcolo del giorno (`fieldMorningDemand`, 0 in crescita o fuori stagione), numero congelato fino a sera; (2) gli L1 non necessari a un campo coprono le strisce aperte di un **altro campo** in stagione; (3) i restanti fanno gli **altri lavori L1** (cantieri, taglialegna, carrettieri, cantiere navale) secondo l'ordine e i minimi del Job Manager L1, oppure restano inattivi. **Chi è al campo:** si disegnano alle strisce esattamente gli L1 che l'economia assegna a quel campo (`assignedL1`), uno per striscia, con assegnazioni per singolo adulto; la squadra di fondazione, senza casa, non coltiva. Chi finisce la striscia a metà turno **rientra a piedi** e viene riassegnato la mattina dopo: nessuno spostato a metà turno, nessun attrezzo su una striscia finita. **Superato:** il prestito degli L2 al pool L1 della prima versione (gli L2 ora sono artigiani). **Alternative scartate:** riassegnazione immediata a metà giornata (squadre rimescolate a metà turno); campo che paga tutte le strisce anche se finite (L1 pagati a casa). Test: `qa/idle-farmers-regression.cjs`, `qa/fields-regression.cjs`.
**Integrazione e status Git:** per l'elenco completo di feature merge e PR ancora aperte vale [AUDIT-2026-10-21](AUDIT-2026-10-21.md). Le righe più vecchie nel registro conservano il significato di *decisione storica* senza riscrivere retroattivamente il loro contesto.

## Conflitti decisionali da risolvere esplicitamente

| ID | Tema | Fonti discordanti | Risoluzione richiesta |
|---|---|---|---|
| O-001 | Produzione miniera | [ECONOMY 12/10](sources/ECONOMY-2026-10-12.md) propone Miniera→Metallo nella filiera V1, ma la richiesta successiva per i placeholder e `src/settlement-industries.js` su main usano intenzionalmente `stone`. | **DESIGN VS PROTOTIPO**, non errore accertato: confermare output definitivo prima di cambiare codice + test + ledger/migrazione. |
| O-002 | Calendario agricolo | `src/settlement-fields.js` stagioni fisiche vs raccolto autunnale nel ledger | Un calendario fonte unica per campo, lavoratori, resa economica, UI e salvataggio. |
| O-003 | Risorse Builder | `State.resources` di test vs riserva/mercato `ConquerEconomy` | Definire source-of-truth e migrazioni; nessun doppio conteggio. |
| O-004 | Branch di sviluppo | Al 16/10 `urban` +97/-24, `sync/urban-main` +78/-24 rispetto a `main` [be14ccf](https://github.com/erykwest/CONQUER/commit/be14ccf521269cd50e36104dd6192f94c6729f99); [PR #19](https://github.com/erykwest/CONQUER/pull/19) aperta. | Confrontare diff, QA e asset prima di ogni integrazione; **non** scegliere per nome né fare merge cieco. |
| O-005 | Calendario mondo | Modello annuale a 12 mesi/365 giorni vs ipotesi mesi abbreviati da 6 giorni | Non modificare il tempo globale finché resa/stagioni/produzione non siano definite. |
| O-006 | Rendering e meccanica | Separazione a moduli esistente, ma rendering e stati condividono talvolta globali | Delimitare un contratto dati/test prima di un refactor di ampia scala. |
| O-007 | Perimetro MVP | Builder/Manager, combat, assedi, feudi e pubblicazione hanno ampiezza diversa | Confermare una vertical slice e relativo Definition of Done, non promettere tutto insieme. |

## Regola per le nuove decisioni

Aggiungere un ID, classe, data di registrazione, **motivazione**, alternative scartate, impatto su file/test, issue/PR/commit. Non sovrascrivere silenziosamente una decisione: segnarla **SUPERATA DA D-xxx**, mantenendo la traccia. Per le proposte usare «PROPOSTA» fino a conferma esplicita.

**D-060 · DECISIONE ESPLICITA + CODICE (05/11/2026, branch `combat-ai`):** le **unità** lasciano la scala HP di Coffee Battles e passano alla scala del gioco; supera D-041 per le sole unità. HP: fante 8, picchieri (squadra) 12, pattuglia 10, arciere 6, cavaliere 20, capitano 16, lupo 12. Danno per colpo andato a segno 1, il cavaliere 2 (carica). Nuova regola di mischia: **un 6 naturale va sempre a segno se il totale vince**, così l'armatura 3 è forte ma non immunità. Dadi D12, combattività, armature, fronte, mira e frecce (1 HP, un tiro ogni 2 s) invariati. **Strutture e macchine invariate per scelta esplicita** (HP base, matrice dei danni, porta, grata): i crolli devono restare molto rari. I salvataggi con la vecchia scala sono riscalati in proporzione al caricamento. Tempi attesi: duello fante-fante ~33 s, 15 arcieri dalle mura abbattono un fante ogni ~4 s, il cavaliere batte un fante in ~12 s.

### CIRCLE — 2026-10-28
2026-10-28 — CIRCLE design: white/yellow/green painted zones remain independent. Defensive compartments close only with fortifications or genuinely impassable natural terrain (cliffs/sea); ordinary civilian buildings excluded. Capture requires military control, not tower collapse. Supplies fill deepest compatible depots first; capture removes local stores. Civilian withdrawal proceeds by reachable secure compartment, not direct teleport to keep. Implementation is skeleton only.


### CIRCLE — decisioni operative 2026-10-29
- La chiusura fisica riguarda **solo** fortificazioni finite e barriere naturali realmente invalicabili. Edifici civili e siepi restano semplici ostacoli di navigazione e non chiudono un compartimento.
- Una porta aperta mantiene la demarcazione *difensiva* ma consente il transito; le porte chiuse non costituiscono collegamento percorribile. I ponti possono interrompere una chiusura naturale.
- L'appartenenza del Mastio viene valutata dal lato dell'ingresso, non dal centro dell'edificio pieno. Per le built sections senza ingresso identificabile, l'attribuzione alle riserve resta non determinata.
- Le cerchie annidate e settori laterali hanno identità logiche distinte. Una breccia modifica la topologia ma non è una conquista automatica: senza un controller militare i settori sono `unassessed`; non devono essere scelti come rifugi per default.
- Il riconoscimento raster attuale è un primo contratto runtime, non sostituisce collisioni, pathfinding e simulazione d'assedio esistenti.


### CIRCLE — controllo militare dei compartimenti — 2026-10-29
- **La condizione `secure` dipende dall'assenza di combattenti ostili effettivamente presenti nel compartimento.** La visibilità della fog of war non è una fonte attendibile di sicurezza: un nemico non avvistato rende comunque insicura la zona.
- **`alert` non significa occupato.** Gli allarmi esistenti (yellow/green e campana) restano indipendenti dalla classificazione di occupazione; `secure` e `alert` restano eleggibili come rifugi nel contratto `/circle`.
- **Scale/torri d'assedio e camminamenti:** salita=`threatened`, ostile sul camminamento=`infiltrated`, scontro tra difensori e assalitori sul camminamento=`contested`. Solo presenza a terra dentro un compartimento genera `invaded`, oppure `contested` se ci sono difensori.
- **`invaded` non equivale a `captured`.** Il controllo definitivo, la perdita delle scorte e la produzione interrotta richiederanno un evento esplicito di conquista confermata; questa iterazione non trasferisce risorse né altera i pennelli e le collisioni esistenti.
- I settori aperti da **brecce d'assedio documentate** vengono conservati in memoria nella sessione corrente come `compromised` (non sicuri) anche dopo la perdita della chiusura geometrica. Il successivo ingresso ostile li classifica `invaded`; la ricostruzione ne rimuove lo stato storico e restituisce un compartimento chiuso. Le demolizioni volontarie non generano automaticamente questi settori storici. **Resta aperta la persistenza** tra caricamenti e l'assegnazione di identità permanenti; `captured` richiede una conferma separata.


### CIRCLE — decisioni logistiche e di cattura — 2026-10-29
- La cattura NON è sinonimo di `invaded`: richiede almeno 0,5 giorni di occupazione nemica a terra continuativa, senza difensori in grado di contestarla (anche sulle mura). Nessuna cattura a gioco fermo. Qualunque breccia, scala o torre d'assedio da sola non trasferisce possesso.
- Il ledger autorevole delle scorte fortificate è `State.siege.stock`. Per evitare duplicazioni non viene creato un secondo ammontare salvato per stanza: la ripartizione fisica virtuale è calcolata dai depositi compatibili e dai livelli difensivi al momento dell'uso. I depositi più profondi si riempiono per primi; la capacità condivisa `materials` copre legno, pietra e metallo.
- **Alla conquista verificata** il quantitativo effettivamente assegnato alle sole stanze del settore viene sottratto una sola volta al magazzino del difensore e registrato in `State.siege.circle.captures[]` (`lost`, `rooms`, `anchors`, `polygon`, `day`). Le altre risorse (`State.resources` Builder e stock mercantile `ConquerEconomy`) NON vengono modificate automaticamente. I depositi non attribuibili con certezza non sono soggetti a sottrazioni ipotetiche.
- Il settore conquistato rimane `captured` finché non è ricontrollato dai difensori per almeno 0,5 giorni di gioco senza ostili. La riconquista riattiva la capacità fisica del deposito ma NON rigenera le merci sottratte.
- Il record di cattura sopravvive a save/load, incluse brecce che eliminano la chiusura topologica; una successiva compartimentazione non può propagare una sola cattura a più settori. Il bottino lato attaccante e la simulazione di trasporti di risorse sono rinviati.



### D-TOWER-SUMMIT-261124 — Porta delle torri su pendio — 2026-11-24
- Su un pendio la porta a terra di una torre indipendente è **rivolta verso la cima ed è sulla cima**: la soglia sta sul pianoro alla quota del pavimento della torre. Il piazzamento ruota la torre (quadrata per quarti di giro, rotonda liberamente, torre a D isolata con il fronte curvo a valle) e rifiuta il sito se la soglia cade sul pendio.
- Esclusi: sottotorri (nessuna porta a terra), torri di porta (porta verso il retro della porta), torri su banchina, torri a D sedute su un muro, ingressi sopraelevati del mastio. In piano nessun vincolo.
- Il pavimento di una torre su pendio è la quota più alta sotto il **corpo** della torre; contrafforti e scarpa scendono fino al terreno e non lo alzano.
- Mura e sezioni costruite possono avere un basamento (scarpa 10° o contrafforti) **solo sul lato esterno**; per ora è estetico e non cambia l'ingombro.
