# Livello 4 — Indice dei requisiti e backlog inter-sistemi
## 2026-12-18 — CI-ALIGN · Controlli CI allineati

- [x] Versioni delle action uniformi, avvio manuale e timeout su tutti i workflow.
- [x] Asset Lab su 6 shard (lo shard 1 su 4 andava in timeout).
- [x] 70 regressioni orfane collegate in `domain-regressions.yml`; rimosso `animals3d`.
- [ ] Test ripetuti in più workflow (17): tenuti perché i filtri dei percorsi non coincidono; rivedere se si accorpano i workflow.

## 2026-12-16 — BUILDER-FLASH · Flash del vecchio menù e codice zombie

- [x] Vecchio menù Builder invisibile fino alla barra a icone.
- [x] Rimossi link Codex morto, pulsanti `data-lean-material` e 31 funzioni mai chiamate.
- [ ] Valutare il vecchio ispettore `#functionPanel` e i resti del renderer 2.5D.

## 2026-12-16 — STANDARD-WIND · Un solo vento per tutte le bandiere

- [x] Stendardi dei reggimenti sottovento (vento della mappa delle navi), qualunque sia la direzione del portatore; Lab e battaglia.
- [x] Pennoni liberi dei modelli degli eventi (tende, circo, banco, tribuna coperta, aste dell'arena) girati sottovento attorno all'asta; drappi appesi e festoni invariati.
- [ ] Decidere se lo stendardo si stringe di scorcio quando il vento va verso chi guarda (oggi tiene sempre la larghezza approvata).

## 2026-12-15 — BATTLE-AI · IA di battaglia dei reggimenti

- [ ] Merge della PR 331 dopo CI verde.
- [ ] Mappa d'assedio di prova per il ripiegamento per settori (ora solo test Node).
- [ ] Ritirata generale: verificare in partita che gli inseguitori sfruttino la fuga (oggi inseguono solo i reggimenti in Assalto, decisione 15/12).
- [ ] Persistenza di reggimenti e stato IA nei salvataggi (oggi solo sessione).

## 2026-12-14 — TOP-VIEW · Unità viste dall'alto in Plan view

- [x] Fanti, soldati, figure del combattimento e civili come cerchietti (elmo / testa) in Plan view.
- [x] Cavalieri e messaggero: cavallo stilizzato dall'alto con il cerchietto del cavaliere.
- [ ] Stendardi visti dall'alto; voce nel Lab figure e regressione dedicata; verifica dei civili in partita.
## 2026-12-10 — HERALDIC-STANDARDS · Stendardi araldici dei reggimenti

- [x] Arme completa con la carica sugli stendardi (regno da `State.heraldry`, nemici dalla fazione).
- [x] Forma del drappo per ruolo e icona dorata in cima all'asta (tavola 09/12, colonna A, confermata il 14/12).
- [x] Arme nemiche per fazione (opzione E2, confermata il 14/12).
- [x] Onda presa dalle bandiere delle navi; stendardi sempre tile in cache.
- [x] Voci nel Lab (8 viste per ruolo, arme delle fazioni) e regressione.
- [ ] Decidere se a zoom 1,6 ingrandire solo l'icona in cima all'asta (oggi ~3 px, si legge da zoom 3).
- [ ] Arme per le fazioni future (PVP, regni del mondo): `configureFactions` accetta già `livery.arms`.

## 2026-12-09 — URB-HEAT-02 · Sovrapposizione heatmap

- [x] Selettore DEV con 7 canali e ceto/densità per casa, sorgenti dalle strutture.
- [ ] Sorgenti di criminalità e guardie dal sistema Crime/pattuglie; assegnazione ceti/densità da heatmap in gioco (ora solo prova manuale).
- [ ] Crescita del villaggio senza strade secondarie (`candidateBranchOrigins` mai chiamata): le case si fermano a ~60 sulle 4 arterie.

## 2026-12-09 — HOUSE-ARCH-03 · Archetipi casa come regole

- [x] 8 archetipi L1–L4 × D1–D3 come regole sulle piante procedurali, nel Lab con 3 lotti ciascuno.
- [ ] Collegare in partita `socialTier`+`densityLevel` (ricostruzione residenziale) e collisioni/occlusione per i D3 più alti.
- [ ] Audit Asset Lab e baseline; fallback 2.5D; fumo dei comignoli nelle catture del Lab.

## 2026-12-04 — DEV-MENU · Menù DEV riorganizzato

- [x] Sezioni collassabili, testi superflui rimossi, funzioni raggruppate.

## 2026-11-27 — MOUNTAIN-FACETS-261127 · Neve e costoni sfaccettati

- [x] Linea della neve frastagliata con lingue nei canaloni.
- [x] Costoni al piede e placche di vetta divisi in facce di toni diversi.

## 2026-11-27 — MOUNTAIN-STAR-CRAGS · Montagne a stella e costoni

- [x] Base a stella irregolare delle montagne (branch `feature/mountain-star-crags`).
- [x] Costoni di roccia al piede (diradati) con ghiaione e placche rocciose in vetta, 3D e 2D.
- [ ] Taratura densità costoni/placche dopo revisione visiva; i costoni non bloccano ancora il pathing né la costruzione.

## 2026-11-27 — TERRAIN-EDGES-261127 · Bordi frastagliati di rupi, boschi e coste

**FATTO sul branch `feat/ragged-terrain-edges`, NON MERGE.**

- [x] Strati delle colline senza sbalzo sul livello sottostante.
- [x] Rupi: bordi di roccia frastagliati, sassi, ciuffi e cespugli stagionali.
- [x] Boschi: margine del sottobosco frastagliato con ciuffi, sassi e cespugli.
- [x] Coste: spiagge e scogli frastagliati, giunzione scogli/spiaggia a denti con lastre.
- [ ] Radure interne dei boschi e rive di laghi/paludi.
- [ ] Ridisegno parziale della texture: saltare le rupi fuori dal riquadro.

## 2026-11-26 — DEV-FREE-RESTYLE · Restyle gratis in DEV

**FATTO sul branch `feat/dev-free-restyle`, NON MERGE.**

- [x] Stile merlature e pendenza tetti gratis e immediati con freeBuild/fastBuild.
- [ ] Verifica a mano in gioco del click «Adotta · gratis».


## 2026-11-24 — UI-BUILDERICON-02

- [ ] Valutare SVG con `currentColor` al posto del filtro CSS, per tinte esatte in hover/selezione.

## 2026-11-25 — GRAPHSCHIC · Palette GRAFICA

- [x] Pulsante nel Profilo › Generale e palette GRAFICA con Bordi e Gradienti.
- [x] Cambio immediato senza reload per bordi (torri).
- [ ] Verifica visiva del gradiente con lo stesso metodo.
- [ ] Gradienti anche sulle coperture a falda (`gabled`) in `settlement-world3d.js`.
- [ ] Inserire le opzioni nel Lab (AGENTS.md) in una PR successiva.

### 2026-11-24 — TOWER-FRAMED-TOP · Piano alto a graticcio delle torri W3

**IMPLEMENTATO SU BRANCH `feature/framed-top-towers`, NON MERGE.**
- [x] Variante piano alto pietra/graticcio su torri quadrate W3 L2+, solo tetto a falde, a sbalzo.
- [x] Costo: piani bassi in pietra/argilla, piano alto solo legno; resistenza della pietra, vulnerabile al fuoco.
- [x] Sezione costruita W1 L2 con P1 a graticcio a sbalzo (costo L1 + legno, brucia).
- [x] Torre lignea a telaio H3: P3 a graticcio a sbalzo, tetto a falde senza parapetto.
- [ ] Torre H3: posti arcieri e cutaway del P3 da definire.
- [ ] Bilanciamento del costo in legno (45) e del tempo di costruzione; voce wiki/codex da aggiungere.
## 2026-11-25 — PLACEMENT-GHOST · Ghost 3D nell'anteprima di piazzamento

**FATTO sul branch `fix/placement-ghost-3d`, NON MERGE.**

- [x] Anteprima: edificio finito World 3D traslucido sopra l'impronta, solo a terra.
- [x] Torri in muratura, porte in pietra, mura e sezioni: ghost dalla sorgente dell'assemblaggio.
- [x] Verifica con screenshot di ogni voce del Builder.
- [ ] Verifica manuale di rampa e scalinata.
- [ ] CI remota e revisione della PR prima dell'integrazione in main.
## 2026-11-24 — TOWER-HILL-BASES · Torri sul bordo collina

- [x] Porta verso la cima e sulla cima per le torri su pendio (piazzamento + rifiuto).
- [x] Contrafforti e scarpa delle torri fino al terreno; scarpa aperta davanti alla porta.
- [x] Basamento esterno di mura e sezioni costruite (contrafforti / scarpa).
- [x] Scala del mastio nel materiale della torre; ponte levatoio sempre visibile.
- [ ] Migrazione dei salvataggi: riorientare le torri già piazzate su pendio.
- [ ] Decidere se il basamento esterno delle mura incide su collisioni (fossato, scale d'assedio).

## 2026-11-24 — UI-INSPECTOR-SLIM · Icone dell'inspector

- [ ] Disegnare le icone elencate in [docs/inspector-icons.md](../inspector-icons.md) (~13 comuni + ~95 per edificio) e sostituire i testi dei tasti; priorità: comuni → torri → porte/mura → stanze → resto.
- [ ] Compattare allo stesso modo i blocchi dei moduli esterni (logistica castello, convogli, chiesa, gilda, porto).

### 2026-11-24 — WALL-SHEDS-261124 · Lean-to, tettoie e scatter dei muri
- [x] Lean-to come upgrade del muro, niente costruzione libera, demolito col muro.
- [x] Tettoie automatiche lungo la faccia interna dei muri; scatter addossato a muri, sezioni costruite, lean-to e sotto le tettoie.
- [ ] Regressione dedicata alle tettoie e inserimento nel Lab.
- [ ] Lean-to e tettoie quando il muro crolla in assedio.

### 2026-11-24 — WALL-STAIRS-261124 · Scale del camminamento
- [x] Gradini a passo fisso, pianerottolo d'arrivo; H2 a due rampe con pianerottolo intermedio.
- [x] Colori della scala dal materiale del muro.
- [x] Addossato non costruibile su un muro con scala.
- [ ] Verificare che le pattuglie percorrano davvero la nuova scala (oggi validate solo le quote).
- [ ] Addossato come upgrade del muro (oggi struttura separata agganciata).

### 2026-11-24 — WALL-GRID-261124 · Livelli torre e muri
- [x] Griglia unica dei piani delle torri in pietra (1,15 + 1,20), muri H1/H2 sui piani P1/P2.
- [x] Rimosso il ballatoio interno delle porte H1 (sostituito dalla griglia).
- [x] Torre d'assedio L2 sul muro H2 a 2,35.
- [x] Semitorri e porte in pietra sulla griglia; porta piccola rialzata.
- [ ] Porta piccola con piano superiore in legno: solaio a 1,40 da allineare al camminamento H2 (2,35).
- [x] Rigenerare siege-engines-model.js da Blender con le nuove WALLS (SIEGE-HEIGHTS-261125, `fix/siege-heights`).
- [ ] Audit del Lab in CI e baseline aggiornata.

### 2026-11-19 — HARDEN-261119 · Hardening della base main

**IMPLEMENTATO SU `fix/main-hardening-20261119`, NON MERGE.** [Rapporto](../HARDENING-2026-11-19.md).
- [x] Impedire l'upsert cloud prima della lettura iniziale e dopo errori di lettura/migrazione.
- [x] Conservare errore e stato dirty quando il salvataggio locale fallisce; gestire le rejection cloud.
- [x] Trattare nomi/valori delle risorse come testo nella UI legacy; nessuna esecuzione di HTML dal save.
- [x] Regressioni deterministiche per attesa, errori, recupero, CAMP, Lab e payload HTML; incluse nel workflow Runtime integrity.
- [ ] Verifica separata delle policy RLS effettivamente applicate in produzione: in questa passata letto soltanto lo schema versionato.
- [ ] CSP completa e rimozione dipendenze CDN: richiedono inventario e QA browser delle pagine/iframe; non applicate in questa passata.
### 2026-11-24 — CLAY-WATER-ACCESS

Implementato nel branch `fix/territory-clay-stone-access`. Nuove mappe con acqua dolce e sponda utilizzabile per l'argilla nella whitezone. Aggiunta deterministica di un piccolo stagno quando manca un sito accessibile. Cava argilla consentita sui terreni asciutti e pianeggianti del territorio Palude. QA dedicata con piazzamento condiviso, ripetibilità, acqua lontana e bosco fitto. Integrazione su main in attesa.

### 2026-11-24 — BARTIZAN-COUNT · Numero di garitte

**IMPLEMENTATO SU BRANCH `feature/bartizan-count`, NON MERGE.** Richiesta del product owner (24/11/2026).
- [x] Da 1 a 4 garitte per torre, angoli opposti per primi.
- [ ] Verifica a vista nel Lab e asset audit.


## 2026-11-24 — SPRING-FLORA · Primavera e disgelo

**FATTO sul branch `feature/spring-flora-thaw`, NON MERGE.**

- [x] Alberi: un terzo fiorito; cespugli tutti fioriti; sprite con pallini, 12 varianti per tipo.
- [x] Sottobosco marrone a marzo, verde da aprile; fiori nei prati dal 1 marzo.
- [x] Febbraio: neve fino al 21, disgelo dal 22; chiome spente dall'1 al 7 marzo.
- [ ] Verifica visiva a colori della transizione e della primavera (screenshot nel gioco).
- [ ] CI remota e revisione della PR prima dell'integrazione in main.

## 2026-11-19 — UI-BUILDERICON-01 · Iconografia architettonica del Builder

**FATTO sul branch `buildericon`, NON MERGE.**

- [x] 52 voci del Builder con SVG dedicati; categorie, opzioni e comandi nella stessa famiglia.
- [x] Asset Lab, manifest e baseline delle 72 nuove voci; revisione del foglio e audit senza errori.
- [x] QA del vero Builder in Chromium: categorie, caricamento SVG, gestori originali, selezione e viewport mobile.
- [ ] CI remota e revisione della PR prima dell'integrazione in main.
- Owner e dettaglio: [feature-backlog](../feature-backlog.md), [BUILDER-ICONS](../BUILDER-ICONS.md).
### 2026-11-24 — UP-INNER-TOWER · Torretta centrale

**IMPLEMENTATO SU BRANCH `feature/upinnertower`, NON MERGE.** Richiesta del product owner (24/11/2026): torretta di un piano al centro delle torri W2/W3, larga W-1, rotonda o quadrata a scelta, solo come upgrade.
- [x] Variante, regole di esclusione, mesh 3D, cantiere, danni, clay, cutaway, Lab, codex.
- [x] Torretta come piano a sé con una stanza in più, aperta nel cutaway.
- [ ] La scala dalla stanza sotto sbuca sulla piazza nell'angolo della torre, non dentro la torretta.
- [x] Baseline del Lab aggiornata.
- [ ] Costo dell'upgrade (oggi gratuito come il tetto interno).

### 2026-11-20 — SHOP-L2-ROOMS · Piano terra L2

**IMPLEMENTATO SU BRANCH `feature/shops-l2-rooms`, NON MERGE.**
- [x] Casa-bottega L2: bancone, focolare e tavolo, postazione compatta, passaggio libero.
- [ ] Verificare in partita le stanze sulle case a schiera (`urbanDenseParts`).
## 2026-11-20 — WINTER-PHASES · Inverno in quattro fasi

**Implementato sul branch `feature/winter-phases`, non ancora unito a main.** Richiesta del product owner (20/11/2026): primo quarto spoglio con sottobosco marrone, secondo blizzard (neve sui rami) se il meteo è neve, terzo con neve a terra, ultimo spoglio con sottobosco verde e senza neve; «blizard vale sempre in caso di meteo neve».

- [x] Quattro fasi e blizzard; rami secondari degli alberi spogli; retino di neve su rami, cespugli, pini, cenge; versante bianco; scarpate in roccia nuda; neve sui sassi.
- [x] Pini 75% e 1,5x; boschi 1,3x; sottobosco 2x; cespugli di riva 2D legacy.
- [ ] Aperti: la neve sui rami si legge poco a distanza su terreno bianco; i 7 alberi spogli condividono il tronco; asset audit del Lab non eseguito; prestazioni con la nuova densità da misurare.

### 2026-11-19 — SHOP-L3-ADV · Botteghe avanzate L3

**IMPLEMENTATO SU BRANCH `feature/shops-l3-advanced`, NON MERGE.** Dettagli in [STATUS](STATUS.md), decisione D-SHOP-L3-261119.
- [x] Bottega avanzata sulle case L3 mercanti con due artigiani L2, ×2,5 (×1 con uno, ferma senza).
- [x] Salari agli L2, margine al mercante L3; vendite divise per produzione.
- [x] Cutaway, tragitto dei lavoranti, banco e bancone, ispettore, Lab.
- [ ] Stanze del piano terra L2 da ridisegnare (PR successiva).
- [ ] Bilanciamento: con la Gilda il ×2,5 si moltiplica; verificare prezzi e scorte dei Beni L3 su una partita lunga.

### 2026-11-18 — SHOP-CUT-261118 · Botteghe del cutaway

**IMPLEMENTATO SU BRANCH `fix/cutaway-shops`, NON MERGE.** Dettagli in [STATUS](STATUS.md).
- [x] Cutaway, fronte su strada e artigiano al banco sulle case L2 che hanno una bottega.
- [x] Ispettore con la bottega sulla casa L2 che la gestisce.
- [ ] La casa L2 è più piccola della L3: valutare in partita se il banco su strada e la stanza restano leggibili sulle case a schiera (`urbanDenseParts`).

### 2026-11-18 — Microfix: posti per arcieri sulla torre di vedetta lignea

**IMPLEMENTATO SU BRANCH `fix/watchtower-slots`, NON MERGE.** Dettagli in [STATUS](STATUS.md).
- [x] La vedetta ha 2 posti per arcieri sul ballatoio (prima 0): pannello, assegnazione, tiratori in combattimento e figure.
- [ ] Anche la torre lignea a telaio H2 (`frameTower`, ballatoio aperto a 2,66 U) e la torre a palizzata coperta hanno 0 posti: decidere se ne servono.

### 2026-11-18 — WOOD-GATE-SLOTS-261118 · Spazi della porta in legno

**IMPLEMENTATO SU BRANCH `fix/wood-gate-slots`, NON MERGE.** Dettagli in [STATUS](STATUS.md).
- [x] «Gate di legno deve avere slot, ora ne ha 0»: 1 spazio stanza sul ponte sopra il passaggio (porta in pietra L3: 2).
- [ ] La porta in legno non ha cutaway: la stanza assegnata non si vede (già aperto in «APERTO (legno)»).

### 2026-11-18 — PAL-W1-SLOPE · Palizzate W1 sui fianchi delle colline

**IMPLEMENTATO SU BRANCH `fix/palisade-w1-slopes`, NON MERGE.**
- [x] Palizzata W1 costruibile su pendio, paletti seduti sul terreno.
- [ ] Le mura in pietra non controllano il pendio quando si cambia tier (T1 su scosceso → T3): stessa guardia da valutare.

### 2026-11-18 — ROAD-ACCESS-261118 · Strade secondarie per ogni edificio con ingresso

**IMPLEMENTATO SU BRANCH `fix/secondary-roads`.** Dettagli in [STATUS](STATUS.md).
- [x] Taglialegna, cava, cava d'argilla, miniera, mulini e deposito ricevono la strada secondaria al completamento, alla ricarica e nella riconciliazione.
- [x] Regola unica `structureNeedsAccessRoad` con audit dei tipi piazzabili in `qa/access-roads-regression.cjs`: un nuovo tipo di edificio deve essere collegato o dichiarato esente.
- [ ] Miniere e cave su pendio: se il bordo dell'impronta e i 3U attorno sono pendio o montagna (vietati alle strade) la ricerca del percorso fallisce e la strada non nasce; verificarlo in partita su mappe montuose.

### 2026-11-18 — FIX-MILL-HILLS-261118 · Mulino a vento sulle colline

**CORRETTO SU BRANCH `fix/mill-hills`, NON MERGE.** Dettagli in [STATUS](STATUS.md).
- [x] Il mulino a vento si posa e si costruisce su ogni terrazza piana di collina (H+1, H+2, H+3), posato alla quota della terrazza.
- [x] Resta escluso da H0 e dai pendii; mulino ad acqua invariato (riva di fiume o torrente).
- [ ] Mulino a vento su pendio dolce con fondazione (come torri e civici): non richiesto, da valutare se le cime piccole restano scarse.

### 2026-11-18 — WARDROBE-CAL-261118 · Guardaroba stagionale e calendario

- [x] Verificato l'aggancio del guardaroba dei popolani al calendario (mese, stagione, meteo, cambio a runtime).
- [x] Folle delle feste e della giostra vestite per stagione; chiavi delle carte 3D di feste, giostra e interni civici con l'abito.
- [ ] Decisione di prodotto: il pubblico del tribunale e della messa resta senza abiti stagionali (scelta attuale); i mestieri a slot pieni (fabbro, muratore…) non mettono il mantello d'inverno nemmeno all'aperto.

## 2026-11-19 — MOAT-WIDEN · Allargare il fossato

**Implementato sul branch `feature/moat-from-wall`, non ancora unito a main.** Richiesta del product owner (19/11/2026): «se fai upgrade del fossato in larghezza mantieni il lato adiacente al muro/palizzata».

- [x] Allargamento 2/3/4U dal pannello del fossato; contro muro/palizzata/tratto costruito la sponda sul muro resta ferma.
- [ ] Aperti: allargare tutto l'anello in un colpo; un vicino collineare (stesso rettilineo) non segue l'allargamento e resta un gradino; il ponte levatoio su un fossato allargato oltre 1,65U chiede il mezzo ponte a mano.

## 2026-11-19 — ROAD-MOAT-DRAWBRIDGE, ROAD-MAGNET-ROAD · Ponte levatoio e magnete strade

**Implementato sul branch `feature/moat-from-wall`, non ancora unito a main.** Richiesta del product owner (19/11/2026): «magnet per le strade» (scelto: strada su strada) e «se attraverso fossato con strada metti porta con ponte levatoio già installato».

- [x] Strada attraverso muro + fossato: porta con ponte levatoio installato; porta esistente senza ponte: installato.
- [x] Magnete strada su strada: estremi e lati di tutte le strade, raggio più ampio, estremo prioritario, punto illuminato.
- [ ] Aperti: fossato largo o lontano oltre la portata del ponte (oggi nessun mezzo ponte automatico); il secondo pezzo del muro tagliato non risulta legato al fossato (`wallId` resta al primo); muro disegnato sopra una strada che già attraversa un fossato non mette il ponte.

## 2026-11-19 — ROAD-WALL-GATE · Strada che attraversa un muro → porta

**Implementato sul branch `feature/moat-from-wall`, non ancora unito a main.** Richiesta del product owner (19/11/2026): costruendo una strada che attraversa un muro si aggiunge una porta del tipo corrispondente, come quando si costruisce un muro su una strada.

- [x] Strada maestra attraverso muro o palizzata finiti: porta del tipo corrispondente, muro tagliato sui fianchi, strada nel varco; fantasma con la porta.
- [ ] Da decidere: muro ancora in cantiere (oggi la strada è rifiutata). Ponte levatoio sul fossato davanti: fatto in ROAD-MOAT-DRAWBRIDGE.
## 2026-11-18 — FOSSATO-MURO · Fossato costruibile dal muro selezionato

**Implementato sul branch `feature/moat-from-wall`, non ancora unito a main.** Richiesta del product owner (18/11/2026): fossati costruibili anche selezionando muro, palizzata o tratto costruito, attaccati direttamente sul lato esterno.

- [x] Comando «Fossato» (secco / d'acqua) nell'inspector di muro, palizzata e tratto costruito; fossato da 1,5U a filo del lato esterno.
- [x] Raccordo all'angolo col fossato del tratto vicino; varco libero davanti alle porte.
- [ ] Da decidere: fossato anche durante il cantiere del muro (oggi solo a tratto completato); larghezza diversa da 1,5U; scavo dell'intero giro di mura in un clic.
- [ ] Le torri sporgono oltre la faccia del muro: il fossato passa sotto il loro piede agli angoli; valutare se girarci intorno.
## 2026-11-19 — CI-AUDIT-01 · CI più veloce per l'audit del Lab

- [x] Modifiche solo di interfaccia: smoke della galleria al posto dell'audit completo.
- [x] Audit completo in 4 job paralleli per famiglie.
- [ ] Valutare l'audit completo solo dopo il merge o di notte, con l'incrementale/smoke sulle PR.
### 2026-11-18 — PATROL-ROUTE-261118 · Regressione del pathfinding delle pattuglie

**CORRETTO SU BRANCH `fix/patrol-pathfinding`, NON MERGE.**
- [x] Un ostile entro 12 U ma irraggiungibile non azzera più la meta del giro: la pattuglia non salta i waypoint.
- [ ] Da valutare: il nemico addossato a un edificio è irraggiungibile perché `nearestFree` parte da un punto bloccato; avvicinarsi alla cella libera più vicina permetterebbe di ingaggiarlo.
- [ ] Osservato nel banco di prova, uguale prima e dopo la #258: una pattuglia che parte nello stretto corridoio fra due cinte (pozzo nel mezzo) non arriva al bordo della White Zone.

## 2026-11-19 — UI-PROFILE-01 · Pannello Settlement nel PROFILE

- [x] Pannello destro «Settlement» rimosso; contenuti in PROFILE › GENERALE e nuova tab GOVERNO.
- [ ] Tradurre in italiano «Save settlement» e la nota di autosave.
### 2026-11-18 — TORCH-STREAK-261118 · Fasci verticali delle torce

**FIX SU BRANCH `fix/torch-artifact`.** Dettagli in [STATUS](STATUS.md).
- [x] Alone di torce e bracieri procedurale nello shader: nessuna riga verticale a nessuna distanza.
- [x] Margine trasparente attorno alla tessera `__glow` degli aloni delle finestre.

### 2026-11-18 — CARTS-ROADS-261118 · Carri e messaggeri nel verso giusto, sulle strade

**IMPLEMENTATO SU BRANCH `fix/carts-roads`, NON MERGE.** Dettagli in [STATUS](STATUS.md).
- [x] Convogli signorili di ritorno orientati verso casa, carro di testa davanti.
- [x] Messaggero di ritorno orientato nel verso di marcia.
- [x] Messaggero sulle strade anche quando il grafo pedonale rifiuta il percorso.
- [x] Messaggero come card World 3D con collider a scatola, passo in tempo reale e 8 viste dal disegno approvato costruito in Blender (MESSENGER-CARD, `fix/messenger-card`).
- [x] Cavalieri (`drawMountedKnight`) con lo stesso metodo, con le loro parti: gualdrappa, crinet, mantello, scudo, lancia, elmo e cimiero (layer per elmo/scudo/cimiero, carica con lancia in resta).
- [ ] Ridurre il peso di `src/assets/mounted-views.js` (~2,1 MB): viste speculari, semplificazione per layer, caricamento differito.
- [ ] Viste fuori profilo anche per guardia, colpo e caduta del cavaliere (oggi restano sul profilo).
- [x] Carretto, carro e carrozza in 8 viste con collider a scatola (WAGON-VIEWS, `feature/wagon-views`).
- [ ] Conducente dei carri col guardaroba stagionale anche nelle viste ruotate; sobbalzo del carico col passo.
- [x] Fanti a piedi in 8 viste (FOOT-VIEWS-261127, `feature/foot-views`): rotazione in tempo reale della grafica frontale approvata; combattimento e pattuglie delle mura orientati.
- [ ] Passare la direzione anche agli altri chiamanti di `drawSoldierFigure` (scorte dei convogli, guardie di porta, equipaggi del trabucco, anteprima d'assedio).
- [ ] Estendere le 8 viste a popolani e civili (lavori, costumi di ruolo, abiti da mestiere, dame L4) e agli animali 2D.
- [ ] Verifica in partita di battaglie e pattuglie con le nuove viste.
- [x] Popolani, bambini, dame L4, guardaroba stagionale/di ruolo/di mestiere e leva in 8 viste (CIVIL-VIEWS-261127, `feature/civil-views`), orientati sul cammino.
- [ ] 8 viste per le animazioni di lavoro (`settlement-work-anim.js`, oggi profilo sinistra/destra) e per personale, corte, equipaggi e carrettieri (passare `dot.view`/`dot.heading`).
- [ ] 8 viste per gli animali 2D.
- [x] Animazioni di lavoro in 8 viste (WORK-VIEWS-261127, `feature/work-views`): costruttori, boscaioli, cavatori, cantiere navale, campi.
- [ ] Direzione nel mondo anche per botteghe (`shop.facing`), personale e rifugiati, corte, equipaggi e carrettieri; commensali seduti.
- [x] Animali 2D in 8 viste al passo e fermi (ANIMAL-VIEWS-261127, `feature/animal-views`, pipeline Blender come PR 314).
- [ ] Viste fuori profilo anche per pascolo, corsa, allerta, ululato, orso in piedi/che dorme (oggi profilo).
- [ ] Ridurre il peso di `src/assets/animal-views.js` (~1 MB): semplificazione, caricamento differito.
- [ ] Salvataggi con un messaggero già in viaggio su un percorso in linea retta: lo tiene fino all'arrivo (non ricalcolato).

## 2026-11-18 — UI-UPG-01 · Ampliamenti dall'ispettore

**Implementato sul branch `feature/upgrades-in-inspector`, non ancora unito a main.**

- [x] Municipio, Gilda e Bargello fuori dal pannello Costruisci; si avviano dall'ispettore del pozzo.
- [x] Annessi civici (chiesa, taverna, mercato, orto di corte) nell'ispettore UI v2 (prima solo nel pannello legacy).
- [ ] I futuri ampliamenti (Lavatoio, Presidio antincendio) vanno aggiunti a `structureUpgrades`, non al Builder.

## 2026-11-17 — MIL-FIG-01 · Guardie, picchieri e leva distinguibili

**Picchieri con scudo implementati sul branch `fix/squad-pikemen-shield`, non ancora uniti a main.** Richiesta del product owner (17/11/2026): tre figure militari distinte.

- [x] Picchieri (squadra da 5): scudo del regno sul braccio sinistro (nuovo tipo di figura `pikeman`).
- [x] Lancia nella mano **destra del soldato**: la figura guarda chi osserva, quindi la lancia è sul lato sinistro dello schermo e lo scudo sul destro. Vale per tutte le figure con lancia (guardie, picchieri, leva, ostili).
- [x] Lo stendardo lo porta solo l'**araldo del reggimento** (il primo della squadra, figura `herald`), **al posto** della lancia, con lo scudo. Stendardo 3 volte più grande della vecchia bandierina di squadra (`HERALD_STANDARD_SIZE`).
- [ ] Lo stendardo segue lo zoom della vista limitato a 0,55–1,45, non la scala della figura: da lontano resta molto più grande del soldato, da vicino più piccolo. Valutare se legarlo a `militaryScale()`.
- [ ] Guardie (pattuglia da 2): lancia senza scudo; di notte il portatorcia tiene **anche** la lancia (oggi la torcia la sostituisce, figura `unarmed`).
- [x] Leva (popolani all'allarme o in leva straordinaria): abiti di classe del popolano (anche quelli di stagione) e cappuccio araldico (`levyHood`, partito nei due colori dello stemma); lancia e scudo del regno (L1), oppure arco (L2, arcieri di leva).
- [x] Ruolo per classe ([D-MIL-FIG-261117](DECISIONS.md#d-mil-fig-261117--chi-combatte-e-come-si-riconosce-17112026)): L1 fanti di leva, L2 arcieri di leva (arco per gli artigiani, non più uno su tre a caso), L3 uomini d'arme, L4 cavalieri (`combatRole`).
- [x] Uomo d'arme L3 nel Lab (pulsante «Uomo d'arme»): gonnello con lo stemma (variante F); elmo dei cavalieri e arma a due mani (alabarda, ascia, martello, spada) casuali per persona; il gruppo «Uomo d'arme (L3)» del Lab può fissarli.
- [ ] L'uomo d'arme non ha ancora animazioni di attacco proprie (in combattimento resta in guardia).
- [x] Cavalieri: emblema (cimiero) sull'elmo e mantello, a cavallo e a piedi; a piedi spada nella mano destra e scudo.
- [x] Cimiero araldico: torciglio, mantellino e figura (ali, corna di cervo, corna, aquila, corona) casuale per cavaliere; il Lab può fissarla (tendina «Cimiero»).
- [ ] Valutare se legare la figura del cimiero allo stemma della casata invece che al caso.
- [x] Cavalieri smontati nel torneo (prima figura generica `swordsman`) e nel campo di addestramento.
- [ ] Definire come vengono chiamati in campo uomini d'arme L3 e cavalieri L4 (in attesa del product owner); oggi all'allarme si riparano.
- [ ] Statistiche dell'uomo d'arme fra fante e cavaliere (proposta: 14 PV, armatura 2, combattimento 3).

### 2026-11-17 — ROOM-ANIM · Animazioni per stanze

**2026-11-24, branch `feature/cutaway-night-banquet`, NON MERGE:**
- [x] Di notte personale e abitanti delle stanze fermi (anche col tramonto invernale).
- [x] Sala comune: banchetto (seduti, cibo in tavola, dame, giullare, musico, camino acceso); tavoli in funzione della superficie; tavoli lunghi nelle W2.
- [x] Allarme rosso: rifugio in ogni Sala comune, capienza 3× banchetto, parametro e avviso «serve nuovo spazio».
- [ ] Audit del Lab e baseline per le sezioni a 4U/6U e i nuovi arredi.
- [ ] Verifica del pannello Castello (Rifugio) in partita.
- [ ] Passo di camminata vero per chi gira nella sala (oggi scivola).
- [x] Sala del trono: trono in fondo alle sale lunghe, passatoia, niente tavoli, udienza animata.
- [ ] Opere d'arte negli ancoraggi ARTE: i modelli ci sono ma il gioco non le disegna ancora (test nel Lab fatto).

**Sala del trono e Sala comune IMPLEMENTATE SU BRANCH `feat/throne-hall-court`, NON MERGE.**
- [x] Sala del trono: signore sul trono, guardie, araldo, postulante (+ cortigiano nella sala grande); di notte solo le guardie.
- [x] Sala comune: un commensale per panca (soldati e civili che bevono), un servo col cibo in capo a ogni tavolo; vuota di notte.
- [ ] Gilda L1–L3: funzionari al banco (`quill`), archivista, maestri (`speak`); oggi l'unico edificio civico senza persone.
- [ ] Posto di guardia del municipio: guardie come al Bargello.
- [ ] Granaio, deposito materiali, deposito delle decime del Balivo: gesto nuovo per portare i sacchi e le casse.
- [ ] Cisterna (secchio tirato su) e latrina (facoltativa).
- [ ] Il gesto del signore è solo 2D (figura nobile senza card World3D, come le camere nobiliari).

### 2026-11-17 — FIG-HANDS-261117 · Mani e piedi delle figure

**IMPLEMENTATO SU BRANCH `feature/figure-hands-feet`, NON MERGE.** Dettagli in [STATUS](STATUS.md).
- [x] Mani rosa e piedi ovali marroni su civili, lavoratori, soldati (fermi e in combattimento), ostili, nobili.
- [x] Mani rosa ai cavalieri e messaggeri a cavallo; gambe mantenute (scelta del product owner).
- [x] Dame L4: gonna a campana unita al busto in un'unica sagoma, mani sul bordo, punte delle scarpe (variante F scelta dal product owner).
- [x] Dame L4: abito monocromo, copricapi e acconciature medievali, pellicce d'inverno al posto di mantelli e cappucci.
- [ ] Uomini L4: le mani ai fianchi restano staccate dal disco; valutare la variante «mani sul bordo».
- [ ] Il portatore di torcia della pattuglia notturna ha le mani ai fianchi: la torcia parte poco sopra la mano destra, non da dentro.
- [ ] Le figure in cache 3D (`ConquerWorld3D.figure`) si ridisegnano con il nuovo aspetto: verificarlo in partita su una città popolata (non coperto dal Lab).

## 2026-11-11 — D-RENDER-3D-261111 · ritiro del renderer 2.5D

- **FATTO SUL BRANCH (17/11):** rimossi tutti i fallback 2.5D (opt-out del renderer, terreno Canvas, WebGPU, cantieri e ghost 2.5D di ogni edificio, rami `!World3D` dei moduli, funzioni di pittura non più chiamate, strumento «Prerender + test», workflow con `?renderer=canvas2d`).
- **FATTO (17/11):** drappo del Mastio come decal 3D, finestra e drappo del Mastio di legno in 3D.
- **APERTO (17/11):** tende di accampamento e fuorilegge dipinte con `ConquerMesh3D.drawMeshes` sul Canvas (da passare al front pass 3D); contatori `cache.*` della telemetria ormai sempre a zero.
- **FATTO SU BRANCH `fix/construction-ghost` (18/11):** cantieri di industrie/eventi/moli/depositi/pozzi/rampe senza assemblaggio mostrano l'edificio finito in trasparenza invece del solo volume dell'impronta.
- **SU BRANCH `retire-25d-renderer`:** edifici, torri, mura, porte ed esterni delle stanze solo in World 3D; Asset Lab con controllo `renderer-3d`.
- **APERTO:** stato «danneggiata» senza segni visibili in 3D (23 avvisi `danno-visibile`); drappo del Mastio come decal 3D; eliminare le funzioni di pittura 2.5D non più chiamate (castle, castle-structures, room-exterior, cutaway-furniture, architecture finestre/portali); ritirare o portare in 3D lo strumento DEV «Prerender + test»; workflow browser che usano `?renderer=canvas2d` (webgpu-smoke, clay-browser) da riallineare al contratto «senza WebGL2 nessun edificio».

### 2026-11-16 — GORE-01: sangue, frecce e cadaveri sul campo

**IMPLEMENTATO SU BRANCH `feature/gore`, NON MERGE.**
- [x] Macchie di sangue a ogni colpo (frecce, mischia, pietre), orientate dal colpo.
- [x] Frecce mancate conficcate nel terreno; frecce ricevute conficcate nel cadavere.
- [x] Cadaveri con livrea e arma a terra; decapitazioni, squartamenti, braccia mozzate, schiacciati.
- [x] Dissolvenza come le impronte sulla neve, durata doppia (2 giorni di gioco).
- [x] Opzione spegnibile (DEV › VIOLENZA), salvata nel browser.
- [ ] Spostare l'interruttore nelle impostazioni giocatore quando esisterà un menu opzioni fuori dal DEV.
- [ ] Caduti sui cammini di ronda: oggi restano a quota mura e possono essere coperti dalle mura; valutare la caduta ai piedi del muro.
- [ ] Battaglia navale e civili uccisi: non lasciano ancora tracce.

### 2026-11-16 — ASSET-AUDIT-261116 · Audit del Lab

- [x] `sagoma-conservata` misura le aree, non la densità nel riquadro: niente falso errore quando le macerie di un elemento esterno cadono lontano.
- [x] Baseline dell'audit rigenerata dalla CI (Linux) dopo la revisione dei 197 cambiati.
- [ ] BUG: il cantiere 2.5D di molte torri in pietra L2+ nel Lab è vuoto (solo operai) e cambia da una run all'altra; da capire se è il Lab (`ConquerAssetStage.capture`) o il renderer del cantiere in gioco. Causa di gran parte degli avvisi `cantiere-progressivo`.
- [ ] Le catture 2.5D delle fortificazioni in CI cadono in uno di due stati: su cinque run complete (16–17/11) tre coincidono fra loro e due fra loro, e fra i due stati 678 render differiscono (fino a 0,049, solo fortificazioni: intatta, cutaway, danni, pendenze); SVG e modelli 3D restano identici. Non dipende dalla data. La baseline tiene lo stato più frequente: una run nell'altro stato segna 678 «cambiati» (il job resta verde). Trovare la sorgente (ordine di caricamento, cache, GPU del runner) e renderle deterministiche.

## 2026-11-16 — COMBAT-MELEE-01 · Mischia contro più nemici

**IMPLEMENTATO SU BRANCH `fix/outlaw-combat-stats`, NON MERGE.** Dettagli in [STATUS](STATUS.md).
- [x] Tutti i nemici a contatto attaccano; energia una volta per round; niente stallo da sfinimento.
- [x] Lupi più deboli sulla scala D-060 (5 PV, combattimento 2): una squadra batte 4 lupi ~85%, 6 lupi ~57%.
- [x] Orso riscalato (14 PV, combattimento 2, danno 2): il cavaliere lo uccide, una squadra da sola raramente.
- [x] Fuorilegge già alla scala dei soldati con #258 (6/8/5 PV): verificati, invariati.
- [ ] Verificare il ritmo degli scontri in partite reali (a velocità 1 uno scontro dura 1–2 minuti).

### 2026-11-16 — Braciere 3D

- [x] Corpo del braciere di torri e porte in pietra nella mesh del castello (test di profondità), su branch `fix/brazier-3d`.
- [x] Braciere della torre a palizzata di legno nel modello Blender (build_wood_fort.py).
- [x] Bandiere dei tetti a punta e delle bertesche in 3D, come le navi; supporti 3D delle torce delle torri; alone del fuoco non più tagliato dalla facciata.
- [ ] Fumo dei comignoli: resta un effetto 2D (non struttura).

## 2026-11-16 — Assedio: aperti dopo il merge di main

- **APERTO:** fasi di sollevamento della scala e del ponte della torre d'assalto nel combattimento vero (oggi solo nell'anteprima `?siege=`); voce wiki per l'ariete leggero; regola mura/porte verso l'esterno anche al momento della costruzione (oggi al caricamento); assedio lungo con i due arieti e il trabucco; prestazioni delle ricerche di percorso.

## 2026-11-13 — Assedio: difesa dalle mura e arieti

- **FATTO su combat-ai:** copertura di feritoie/merli/tetto dell'ariete, arcieri delle torri bersagliabili e mobili tra le torri, frecce incendiarie sulle macchine, porta più resistente, ariete leggero (4) e coperto (8) validati nell'Asset Lab.
- **APERTO:** assedio lungo con i due arieti; audit completo del Lab e baseline per il nuovo modello `ramLight`; tempo di trasporto/montaggio degli arieti (oggi compaiono davanti alla porta, quindi il leggero non è ancora «più agile»); i trabucchi non prendono fuoco; arcieri in cammino tra le torri non visibili e persi se si ricarica; prestazioni delle ricerche di percorso.

## 2026-11-06 — Verifica estesa

- Prova da 300 s sulla variante concentrica TEST richiesta dall’utente: conclusa con 6 screenshot: 17 assalitori e 3 difensori caduti, 0 conquiste. **Corretti l'11/11:** assalitori fermi nei varchi e pattuglie bloccate in ritirata (in 180 s entrambi i settori catturati). **KO ancora aperto:** ricerche di percorso molto lente (tick p95 6,5 s, massimo 26,8 s). [Report](../qa/combat-ai-circle-300s-2026-11-06.md). La prova precedente da 60 s resta una misura separata. Corrette nella fixture le posizioni iniziali del capitano e di una pattuglia; il runner rifiuta partenze su terreno bloccato. CI circle estesa al controllo sintattico del runner degli screenshot.


## 2026-11-06 — Campagna per settori, branch combat-ai

- **IMPLEMENTATO E TESTATO LOCALMENTE:** integrazione circle con il ledger Siege, cattura/riconquista e salvataggio; agganci di breccia e navigazione; ripresa della campagna dopo ariete/scale/torri; collegamento delle brecce alla porta interna; ripiegamento dalle mura e dalla mischia.
- **QA BROWSER:** variante TEST con due cinte e mastio interno, 43 assalitori / 5 difensori, prova 60 s conclusa: 0 assalitori e 1 difensore caduti, 0 conquiste, settore esterno conteso, mastio sicuro. Tick massimo 10,7 s; [report](../qa/combat-ai-circle-2026-11-06.md). Il layout originale non chiude una cinta per il raster: trattare distintamente i due scenari.
- **RESIDUI:** piazzamento autonomo di scale/torri (oggi il piano arma l'ariete; scale e torri già assegnate sono usate), profilazione dei picchi delle ricerche di percorso, riconciliazione generale con main separata. Nessuna chiusura delle milestone strategiche o dell'assedio completo.

### 2026-11-16 — MOVE-LAG-261116 · Lag sull'ordine di movimento

- [x] L'ordine di movimento con percorso aggirante non blocca più il gioco per secondi (snapshot degli ostacoli nei controlli d'ingombro militari).
- [ ] Restano 0,2–0,6 s per un ordine con aggiramento lungo su una mappa densa (A* sincrono condiviso con i popolani): valutare il calcolo cooperativo su più frame (`findPeasantPathWork`) per gli ordini di gruppo.

### 2026-11-16 — Fix: niente pascolo nei campi

- [x] Il cerchio di pascolo di pecore e mucche non tocca nessun campo coltivato (0,2 U di margine), compresi i campi automatici L1 e quelli in cantiere.
- [x] Un campo piazzato sopra un pascolo già assegnato sposta il gregge.
- [ ] Proposta: escludere i campi anche dal tragitto casa–pascolo (oggi le greggi possono attraversarli camminando, non pascolarci).

### 2026-11-15 — Microfix: messa domenicale visibile

- [x] Cutaway della chiesa: fedeli seduti sui banchi la domenica 6:00–12:00 (ConquerCivic3D.massSlots, ConquerCourtPeople.massInSession).
- [ ] Proposta: legare il numero di fedeli ai residenti serviti (ConquerChurch.servedShare) quando arriverà la messa di CHIESA-01 fase 3.
- [x] Porta verso un muro H1: ballatoio interno fino alla scala a pioli della stanza.
- [ ] Torri tonde: ballatoio curvo fino alla scala (oggi corto con scaletta propria).
- [x] P1 delle torri in pietra allineato al camminamento delle mura (2,10).
- [x] Torre fra due mura: entrambe le porte del cammino di ronda, la finestra della faccia cede il posto; World3D si aggiorna al cambio del mastio.
- [x] Torre quadra d'angolo: niente porta al P0, salvo torre ruotata con il fronte verso l'interno dell'angolo (45°).
- [ ] Porte delle torri d'angolo per le altre forme (tonde, a D): da definire.
- [x] Rimuovi foresta rispetta Fast build (istantaneo) e Free build (senza salari) del menu DEV.
- [x] Cutaway piano per piano: i merli (e caditoie, tetto interno, braciere) spariscono quando il piano in vista non è l'ultimo.
## 2026-11-18 — MSG-FEED-261118 · Messaggi e notifiche funzionanti anche nella UI classica

Branch `fix/messages-notifications`. Dettagli in [STATUS](STATUS.md).
- [x] Avvisi e diario degli eventi anche nella UI classica (default), non solo con `?ui=2`.
- [x] «Mostra sulla mappa» centra la camera (struttura o porta del Mastio dove aspetta il messaggero).
- [x] Dopo un ricarico, un messaggio ancora in attesa non viene scritto due volte nel diario.
- [x] Test: un evento di gioco letto dai watcher arriva nel feed (`qa/ui-alerts-regression.mjs`).
- [ ] Nella UI classica su finestre strette la pila di avvisi può toccare la scheda del diario aperta.


## 2026-11-16 — UI-ALERTS-01 · Avvisi in gioco e diario degli eventi

**IMPLEMENTATO SU BRANCH `feature/alert-feed`, NON MERGE.** Dettagli in [STATUS](STATUS.md).
- [x] Pila di avvisi in alto: titolo, dettagli espandibili, chiusura manuale e automatica se risolto.
- [x] Sezione Gestisci › Diario degli eventi con filtri, persistita per seme.
- [x] Avvisi collegati ai messaggi (messaggeri, colombi, risposte, carovane) con azioni dirette.
- [x] Fix: il messaggero a cavallo si ferma davanti alla porta del Mastio, non dentro la sala comune.
- [ ] Verificare nel gioco la posizione del messaggero con Mastio a ingresso rialzato e a piano terra.
- [ ] Salvare il diario nel salvataggio di partita (oggi solo `localStorage` del browser).
- [x] Centrare la camera sulla struttura con «Mostra sulla mappa» (MSG-FEED-261118: `commands.focus`, anche sul punto del messaggero).
- [ ] Portare i messaggi di stato inglesi dei moduli legacy (`status()`) a chiavi tradotte e farli passare dal centro avvisi.
## 2026-11-16 — THREAT-GEN-01 · Generatore di minacce

**IMPLEMENTATO SU BRANCH `feature/wildlife-outlaws`, NON MERGE.** [D-THREATS-261116](DECISIONS.md#d-threats-261116--generatore-di-minacce-16112026). Dettagli in [STATUS](STATUS.md).
- [x] Tiro giornaliero per tipo con probabilità dipendenti da stagione, ricchezza, popolazione, strade, boschi, edifici isolati.
- [x] Difficoltà a tre livelli salvata nella partita.
- [x] Avviso con «Vai» e registro degli eventi.
- [x] Eventi rari: ~5 l'anno a Normale (orso uno ogni ~3 anni, ~1 razzia e ~1 brigantaggio l'anno), bloccati da test.
- [ ] Verificare il ritmo su partite lunghe reali.
- [ ] Avviso e registro anche nell'interfaccia UI v2 (oggi banner globale + pannello COMBAT del builder).
- [ ] Mostrare la difficoltà alla creazione della partita, non solo nel pannello.

## 2026-11-16 — WILD-OUT-01 · Fauna e fuorilegge in partita

**IMPLEMENTATO SU BRANCH `feature/wildlife-outlaws`, NON MERGE.** [D-OUTLAWS-261116](DECISIONS.md#d-outlaws-261116--fuorilegge-briganti-banditi-predoni-16112026). Dettagli in [STATUS](STATUS.md).
- [x] Lupi caricati nella partita (prima solo in `/camp`).
- [x] Orso solitario e territoriale con tana nel bosco.
- [x] Briganti: strada di confine presidiata, scambi −40% per strada (mercato settimanale e pedaggio).
- [x] Banditi: covo di tende con guardie fisse, pizzo settimanale, bottino recuperato distruggendolo.
- [x] Predoni: saccheggio di edifici isolati, fuga al confine, bottino perso o recuperato.
- [x] Briganti e banditi: 2/3 ascia e scudo tondo, 1/3 arco; arcieri fermi al posto.
- [x] Covo e blocco stradale in 3D con i modelli da campo, nel Lab (`banditLair3/4`, `brigandRoadblock`).
- [ ] Rapinare i convogli del signore che escono dalla strada presidiata (oggi solo calo di mercato e pedaggio).
- [ ] Bilanciare numeri, calendario, pizzo e merci rubate; avviso al giocatore più visibile della sola riga di stato.
- [ ] Verifica a occhio con il gioco in primo piano (notte, World3D, pattuglie che incontrano i briganti).

## 2026-11-16 — QA-DEEP-261116 · Seguiti del test antiregressivo profondo

**FATTO su branch `fix/mastio-h4-load-20261116` (non merge):** il Mastio rimosso dal giocatore resta rimosso; la torre W3 non si piazza più a H4. Dettagli in [STATUS](STATUS.md).

**APERTI**
- Economia: `castleGold`, `wage` e campi simili salvati come stringhe vengono caricati e risalvati così come sono (letti come 0, nessun crash). Andrebbero convertiti in `ensureFlows`. Bassa priorità.
- Bilanciamento (al product owner): con l'allocatore legacy l'industria viene prima dei costruttori, quindi un cantiere con i materiali consegnati può restare senza operai per oltre 120 giorni (stato «In attesa di operai L1 liberi»). Inoltre la crescita del villaggio è lenta (10–34 L1 al giorno 150).
- DEV: un completamento in costruzione rapida dentro `addStructure` non chiama `syncAutoMastio`; lo stato in sessione differisce da quello dopo un caricamento.
- QA locale: sei script browser fissano la porta 4173 senza override; Playwright 1.56.1 non trova il suo Chromium (1194) su questa macchina, quindi serve `QA_CHROME` o `npx playwright install chromium`.

## 2026-11-16 — PERF-261116 · Prestazioni dei terreni regionali

**FATTO su branch `perf/regional-roads-20261116` (non merge):** la pianificazione delle strade e la cottura del terreno tornano sotto i tempi di prima della #162 (dettagli in [STATUS](STATUS.md)). **Aperto:** il costo rimasto nella cottura è soprattutto in `drawRelief` (rocce e fasce), proporzionale al numero di colline.

## 2026-11-15 — BC-251105-05 fix · Tetto interno della torre a D e bracere

**IMPLEMENTATO SU BRANCH `fix/dtower-inner-roof-brazier`, NON MERGE.** Dettagli in [STATUS](STATUS.md).
- [x] Torre a D: tetto interno su colmo (padiglione sul retro, mezzo cono sul davanti), pendenza unica.
- [x] Il tetto interno toglie il bracere (`towerHasBrazier`), che prima veniva disegnato sopra il tetto.
- [ ] Regola: senza bracere gli arcieri della torre non tirano frecce incendiarie. Da applicare quando gli arcieri delle torri avranno le frecce incendiarie (oggi non le tirano mai): chiedere `towerHasBrazier(s)`.

## 2026-11-15 — WALL-FREE-ANGLE · Mura senza vincolo di giunzione a 15°

**IMPLEMENTATO SU BRANCH `fix/wall-free-angle`, NON MERGE.** Mura, palizzate e sezioni costruite si tracciano a qualsiasi angolo; niente gomito automatico verso i magneti. Dettagli in [STATUS](STATUS.md).
- [x] Tratto libero da A a B e aggancio esatto al magnete in un solo tratto.
- [ ] Verificare a occhio, nel gioco, le giunzioni muro-muro e muro-torre ad angoli non multipli di 15°.


### 2026-11-15 — WALL-ROAD-GATE

- Fatto sul branch `feature/wall-road-gates`: porta automatica del tipo corrispondente dove un nuovo muro/palizzata incrocia una strada principale. Aperto: un muro esistente attraversato in seguito da una nuova strada principale non riceve la porta (la strada resta bloccata come prima); livello porta = livello porta di default del costruttore.
## MIL-WALL-01 — Pattuglie sulle mura per giro di mura (15/11/2026)

**IMPLEMENTATO SU BRANCH `fix/wall-patrol-rings`, NON MERGE.** [D-MIL-WALL-261115](DECISIONS.md#d-mil-wall-261115--pattuglie-delle-mura-per-giro-15112026).

- [x] Pattuglie per giro di mura (componente connesso del cammino di ronda), non per segmento.
- [x] 2 soldati della Caserma per pattuglia, coperte dopo le pattuglie White Zone; ritiro automatico se mancano soldati o paga.
- [x] Assegnazione +/− per giro da Militare › Pattuglie e guarnigioni e dall'ispettore del muro (legacy e UI v2); motivo e arruolamento in linea se mancano soldati.
- [x] Salvataggio robusto a brecce e unioni di giri.
- [x] Cache dei posti arcieri per torre (`drawCastleSoldiers` ~9× più veloce).
- [x] Palizzate W2 (camminamento): pattuglie sul camminamento anche negli angoli senza torre — le corsie spostate dietro i pali si uniscono a spigolo (branch `fix/palisade-w2-patrol`, PR verso main).
- [ ] Combattimento: le pattuglie delle mura sono figure disegnate, non unità di `ConquerCombat`; non avvistano né combattono (le vedette e le pattuglie White Zone sì).
- [ ] Torce notturne per le pattuglie delle mura, come per le pattuglie White Zone.

## WORLD-SPEED-01 — Unificare velocità di fanteria, cavalleria, messaggeri e carri (15/11/2026)

**DECISO / NON IMPLEMENTATO:** rapporti **fanteria 1×**, **messaggero a piedi 1×**, **cavalleria 2×**, **messaggero a cavallo 2×**, **carri mercanti/rifornimenti/immigrati 1,5×**; il riferimento è la velocità **strategica** di fanteria nella World Map, non unità/giorno arbitrariamente scelte. [D-WORLD-SPEED-261115](DECISIONS.md#d-world-speed-261115--rapporti-di-velocita-strategica-terrestri-15112026) · [SRS mobile v0.15 draft #222](https://github.com/erykwest/CONQUER/pull/222).

- [ ] Definire un **unico parametro autorevole** `V_fanteria` e calcolare velocità di tutti i cinque tipi come `1×, 1×, 2×, 2×, 1,5×` prima di modificatori di percorso.
- [ ] Usare l'ETA del **messaggero pedone a 1×**, quando non ci sono cavalli; allarmi di invasione, rapporti e ordini devono poter partire senza inventare recapiti anticipati.
- [ ] Armonizzare convogli di **mercanti, rifornimenti e immigrati** sul valore **1,5×**, senza applicarlo automaticamente a imbarcazioni o altri mezzi non inclusi.
- [ ] Verificare le costanti **legacy 22 U/giorno** in `src/settlement-convoys.js` (convogli) e nella branch `messages` (corriere) e predisporre una **migrazione coerente** dei viaggi/ETA persistiti prima di passare al motore unico.
- [ ] QA comparativo su stessa tratta: fanteria/pedone 1×, cavalleria/montato 2× e carri 1,5×, prima degli arrotondamenti del calendario; QA dopo modificatori stradali da specificare.
- [ ] **APERTO:** valore assoluto del riferimento, terreni/strade/meteo, scorte e composizione convogli misti, eccezioni di unità, velocità imbarcazioni e piccioni. Nessuna modifica al runtime da questa decisione.


## MSG-FOOT-01 — Messaggero a piedi se non ci sono cavalli (15/11/2026)

**DECISO / NON IMPLEMENTATO:** oltre al corriere a cavallo, è previsto il **messaggero a piedi** quando non sono disponibili cavalli. L'assenza di cavalcature **non annulla da sola** l'invio di lettere, ordini e **allarmi automatici d'invasione**, se un portatore e una rotta sono disponibili. **Sotto assedio sia pedoni sia montati non entrano/escono**, mentre i piccioni restano distinti. [D-MSG-FOOT-261115](DECISIONS.md#d-msg-foot-261115--messaggero-a-piedi-in-assenza-di-cavalli-15112026) · [SRS mobile v0.14 draft #222](https://github.com/erykwest/CONQUER/pull/222).

- [ ] Modellare disponibilità dei cavalli e modalità del messaggero terrestre: **montato** oppure **pedone**, con fallback al pedone quando il cavallo non è disponibile, se il servizio terrestre rimane praticabile.
- [ ] Calcolare percorso, tempi ed ETA secondo la modalità di trasporto effettiva; nessuna velocità numerica viene stabilita da questo requisito.
- [ ] Applicare stessa scelta anche ai **messaggeri automatici d'allarme per invasione** e alle altre comunicazioni feudali, senza anticipare il loro recapito nella dashboard.
- [ ] Verificare server-side il **blocco bidirezionale in assedio** per entrambe le modalità; QA su cavalli presenti/assenti, consegna ritardata, attacco e assedio.
- [ ] **APERTO:** velocità piedi/cavallo, disponibilità e costi dei portatori, percorso/terreno, rischi e intercettazione in stato invaso, gestione di un cavallo assegnato; il prototipo `messages` non è prova dell'implementazione del vettore a piedi.

## MP-PUBLIC-01 — Visibilità anonima delle campagne (decisione 15/11/2026)

**DECISO / NON IMPLEMENTATO:** nella lobby senza login soltanto statistiche generali **aggregate** per server: capienza, conteggi giocatori/bot, anzianità/fase, stato ingressi, eventuale livello massimo in forma aggregata, posizioni di ingresso idonee come **numero** e orari regionali. **Escluse** mappe politiche e regionali, identità e classifiche nominali, dati dei feudi, eserciti, diplomazia, posta, movimenti e spawn precisi. Home informativa, tutorial e Codex pubblici invariati.

- [ ] Definire i campi del riepilogo anonimo e costruire endpoint pubblico aggregato (nessun record segreto o dato per feudo).
- [ ] Distinguere browser anonimo, account con login non partecipante e partecipante autorizzato; non presumere che login = accesso ai dati di tutti.
- [ ] Test anti-leak di mappe, proprietari, messaggi, unità e dati territoriali nei payload anonimi e nei link/cache.
- [ ] Decidere aggiornamento dei contatori, definizione di «attivo» e visibilità interna secondo ruoli feudali.

**Riferimenti:** D-MP-PUBLIC-261115 e [scope multiplayer §3](../MULTIPLAYER-SERVER-SCOPE.md#3-lobby-e-scoperta-delle-partite). **Solo decisione documentale, nessun codice modificato.**

## 2026-11-13 — AUDIT-261113 · Seguiti dell'audit post-merge

**Correzioni su branch `fix/audit-hardening-20261113`, NON MERGE** (dettagli in [STATUS](STATUS.md)). Restano aperti, in ordine di valore:

**Da decidere (product owner)**
- Falconiera e Cisterna sono ammesse anche nel mastio W4 (`towerTier>=2`), mentre #164/#144 parlavano di W2–W3; la Falconiera W4 non ha voliera sul tetto.
- Da #155 le torri di vedetta lignee W1 accettano stanze (prigione, tesoreria, armeria): DECISIONS cita solo la pietra.
- Una stanza Caserma catturata congeda i soldati per sempre (oro di reclutamento perso).

**Prestazioni**
- `ConquerEconomy.laborAllocation` gira ~4 volte per frame dal disegno (`drawPeasants`, `fieldAvailableHouses`, `drawWorkers`, `constructionCrewAssignments`, 100–165 ms per scenario castello): memorizzarla in `settlement-economy.js` con `structureMemoEpoch()`; `state()` può saltare la migrazione dopo la prima volta.
- Le mesh delle case sono indicizzate su `urbanRevision`: un crollo le ricostruisce tutte. Chiavarle sulla forma della casa.
- Caricamento: 5,6 MB degli 8,5 MB di JS iniziale sono dati di modelli; candidati al lazy load: navi/cantiere/pesca (solo mappe di mare), eventi, macchine d'assedio, forte ligneo; prima mettere `?.` in `settlement-codex.js` (:111, :116).

**Hardening**
- Il frame della simulazione è un solo try: un errore in un sottosistema (crescita, economia, cantieri…) blocca disegno e autosave a ogni frame. Dare a ciascuno contatore di errori e sospensione come il combattimento.
- `?v=` dei salvataggi: nessun controllo di `schema` al load; caricamento locale e cloud ancora divergenti (una sola `applySavedState` condivisa).
- supabase-js e polygon-clipping caricati da `esm.sh` senza SRI né CSP: copiarli in `src/vendor/`.
- Allarme: stato di modulo (`reported`, `riders`, `pending`) non azzerato al caricamento.
- Escaper residui senza `'` in `settlement-convoys.js` e `settlement-soldiers.js`.
- `main` non è protetto: rendere obbligatori Context sync, settlement-qa e Runtime integrity.

**Semplificazione e suddivisione ("chopping")**
- `ConquerUtil`: aggiungere `lerp` (8 copie), `clamp01` (4), `darken` (3), point-in-polygon (5), espansione `parts()` delle mesh (civic3d/house3d/wood3d).
- `jobManager`/`jobManagerL2` quasi identici (limiti diversi); `armories()`/`circleDepots()` su `activeRooms` con opzione `captured`.
- Dividere `settlement-world.js` (strade, pozzi, rilievo, buchi nel bosco), `settlement-combat.js` (assalti → `settlement-siege-assault.js`, nebbia → nuovo modulo), `settlement-core.js` (motore dei cantieri → `settlement-construction.js`), `settlement-economy.js` (allocazione del lavoro → `settlement-labor.js`), `settlement-siege.js` (regole delle stanze → `settlement-room-rules.js`). Ogni divisione richiede di aggiornare gli harness QA che caricano il file per nome.
- Il pittore 2.5D di triangoli è ripetuto in 4 file: eliminarlo con il ritiro del renderer 2.5D.

### 2026-11-15 — Spiaggia sotto le scarpate (branch fix/coastal-cliff-beach-20261115)

- Allineato main `1911369` (hardening #239), senza conflitti. Ripetuti PASS occlusione, coast, water-surface, wooded-relief, tree-bark ed export Wiki; cinque scene ripetute sulla versione integrata. CI da verificare sul nuovo SHA.
- Corretto l'ordine del disegno: sabbia e sponde di mare/lago/acquitrinio precedono i rilievi; acqua e confluenze conservano il proprio passaggio successivo. Stesso percorso per Canvas e texture WebGL. Ricette, larghezze e quote invariate.
- Nuova regressione sul percorso reale terreno/ambiente: prima FAIL (sabbia sulla scarpata), dopo PASS in 16 combinazioni mare/lago, quattro rotazioni, isometria/vista dall'alto. Pixel della texture WebGL verificati; cinque snapshot costieri prima/dopo e cinque scenari idrici PASS. Lab Territorio: 16 invariati, zero errori, cinque avvisi di schema.
- Implementato solo sul branch, non mergiato; CI da verificare sul commit pubblicato. [Prove e riproduzione](SHORE-RELIEF-FIX-2026-11-15.md). Roadmap e decisioni invariate: applicazione del contratto esistente di rilievo.

### 2026-11-15 — Audit post-merge regionale, correzioni su branch

- Merge autorizzato dall'utente: integrato main `1c27aeb` (torre a D), con soli conflitti documentali uniti. Precedente CI `5854c03`: 14 workflow PASS; nuovi controlli da verificare prima del merge definitivo. Restano aperti latenza locale e quota collinare costiera.
- Allineamento finale main `17645c2`; CI Runtime ha rilevato il digest Wiki obsoleto dopo le correzioni: rigenerato solo `sourceDigest`, contenuti invariati. Wiki regression ed export --check PASS locali; nuova CI da verificare.
- Esito consolidato locale: **201/202 PASS**, unico FAIL fondazione (116,07 ms > 100 ms). PR #250 draft, non mergiata. Integrato main `2782fc0` preservando pattuglie/porte stradali; controlli mirati post-integrazione PASS. CI della PR da verificare sul nuovo SHA.
- Base verificata main `50096df` (PR #162); correzioni in `fix/regional-postmerge-20261115`, non mergiate. Riprodotti e corretti drenaggio cancellato da bordo montuoso, chiome perse con cache calda e selettore incoerente con i quattro biomi.
- [Rapporto completo](POSTMERGE-REGRESSION-2026-11-15.md): base 198/199 test PASS dopo quattro ripetizioni LF; resta APERTO il picco della pianificazione stradale oltre 100 ms. Nuovi tre test prima FAIL/dopo PASS e ripetizione completa sul branch.
- Browser: otto scene regionali, cinque idriche e apertura reale dalla regione; screenshot finali rivisti. Asset Lab completo: 1.612 render, zero errori ma 157 avvisi e baseline da riconciliare; Territorio corretto 16 render invariati. Nessuna accettazione massiva delle firme.
- Roadmap/decisioni e bilanciamenti invariati. QA e limiti documentati per il commit regionale; le successive PR di main richiedono verifica propria.

### 2026-11-15 — FIELD-LEND preservato nel merge regionale

- La CI su 6510709 era tutta verde (20 workflow). Durante l'attesa main e avanzato a 6c5ac79 (#212 FIELD-LEND): integrato senza conflitti di codice, unendo STATUS/CHANGELOG e rigenerando il catalogo. PASS locale idle-farmers (7), fields (16), export Wiki. Nuova CI da verificare; nessuna modifica alle ricette regionali.


### 2026-11-15 — Riallineamento prima del merge autorizzato

- Integrato main ecdd630 nel branch regionale. Conservati i quattro biomi e l'isolamento demo insieme a migrazione sociale v2, politiche elmi/scudi, nuove figure e caditoie italiane. Conflitti documentali uniti, versioni cache riconciliate senza duplicare script e catalogo Wiki rigenerato.
- PASS locale regional-demo (inclusa persistenza isolata), save-safety ed export Wiki; regressioni complete e CI sul nuovo commit da ricontrollare. L'autorizzazione al merge del 15 novembre non equivale a merge eseguito: esito definitivo nella PR #162.
- Nessuna nuova regola di bioma o milestone; roadmap invariata. Restano i limiti idrici e di latenza già documentati.


### 2026-11-12 — Esito CI integrazione e budget Sea

- Commit 1f5deb0: 19 workflow CI riusciti, inclusa la suite completa di regressione/routing e Asset Lab. Sea and pier interrotto dal timeout di 10 minuti dopo i controlli di flusso, senza assertion fallite. Budget portato a 15 minuti come la suite routing; nessun test rimosso e nome del check conservato.
- Riproduzione locale Windows: conferma fondazione corretta, ma picco di pianificazione stradale circa 116 ms oltre la soglia 100 ms; stessa suite PASS sul runner CI. Non garantita una soglia di latenza su ogni macchina.
- Nessun merge in main; nuovo esito Sea da verificare.


### 2026-11-12 — Correzioni emerse dalla CI di preparazione

- Test cache di corteccia e magnete ponte aggiornati per accettare il token nella versione composta; test montagne adeguato a Valle alias Colline, senza catene autonome.
- Conferma fondazione: preflight delle chiome limitato alla zona del piazzale, senza generare tutto il bosco al primo clic. Identici RNG, posizioni e attributi; confronto automatico con il layout completo. Caso Foresta 4242: circa 148 ms prima, 22 ms dopo nella riproduzione locale. Test placement e densità PASS.
- La prima CI di integrazione aveva cinque workflow falliti (due condividono il test ponte). Verifica completa e CI successiva ancora necessarie; nessun merge in main.


### 2026-11-12 — Preparazione merge regionale

- Integrato `main` 95e8dd2 nel branch sperimentale. Conflitti risolti conservando documentazione di entrambi i filoni, versioni cache e firme degli asset; catalogo Wiki rigenerato dai provider unificati. Preservati economia ECO-FIL-01, figure, arte, coperture e latrine.
- PASS hills-zone (cinque seed, alias e quattro bordi), landscape-order, regional-demo, regional-surroundings, water-surface, save-safety, economy-industries, Stonecolor, tower-inner-roof, room-exterior-latrine e roof-pitch; sintassi dei moduli integrati ed export Wiki. Normalizzata la lettura dei fine riga nel test latrine per Windows.
- Cinque snapshot integrati `merge-ready-*` rivisti, zero errori JavaScript; quote colline/boschi e torrenti confermati.
- Audit Territorio integrato: 16 render invariati, zero errori, cinque avvisi schematici noti. Nessun nuovo contratto o milestone: ROADMAP e decisioni progettuali invariate. Resta documentato il caso idrico seed 1 con montagna nord e fiume est. Preparazione sul branch, non merge in main; CI remota da verificare dopo il push.


### 2026-11-12 — Montagne regionali +30%

- Raggi delle cime di bordo aumentati da 7–15U a 9.1–19.5U; altezza aumenta nella stessa proporzione, pendenza, numero e centri restano identici. Ingombri usati anche da collisioni e generazione colline.
- Cinque snapshot `mountains-plus30-*` rivisti: quattro orientamenti con seed 1 e nord seed 229. Colline 32.4–33.0%, boschi 24.7–24.8%, 1–2 torrenti; 16 cime per bordo. Audit Territorio: 16 invariati, zero errori, cinque avvisi schematici preesistenti.
- Difetto preesistente riprodotto prima e dopo: HILLS seed 1, bordo montuoso nord + fiume est non genera rete idrica. Da correggere separatamente; non introdotto dall'aumento di scala.
- PASS hills-zone (cinque seed, alias Valle e quattro bordi), organic-hills; cinque snapshot browser e audit Territorio.
- Economia, roadmap e classificazione dei biomi invariate. Modifica sul branch sperimentale, nessun merge in main.


### 2026-11-12 — Rilievi organici e cime disperse

- Rimossa la griglia a due file e la rotazione quasi fissa che causavano la regressione visiva. Colline collocate per tentativi geometrici con rotazioni libere, rapporti fra assi e superfici differenti, contorni più lobati. Numero 4–8 e minimo 30% preservati senza aggiungere rilievi oltre il limite.
- Catene di bordo: posizioni longitudinali irregolari e dispersione trasversale fino a circa ±23U sulla direttrice, raggi delle cime 7–15U; trasformazione coerente per le quattro direzioni. Conservati i corridoi di 7U tra colline e il margine esterno per la rete idrica.
- Risolto anche un punto di instradamento: il raccordo della deviazione non può essere scelto di nuovo dentro un rilievo successivo. Test organic-hills falliva sulla vecchia disposizione a due file e passa sulla nuova; controlli dei quattro bordi, landscape-order e cinque snapshot regionali `organic-relief-*` rivisti.
- Misure snapshot: colline 31.0–34.8%, boschi 24.7–24.9%, 1–3 torrenti. Audit Territorio 16 invariati, zero errori, cinque avvisi schematici preesistenti. Economia e roadmap invariate.

### 2026-11-12 — HILLS regionale corretto e coperture reali

- Esportazione HILLS → hills, biomi terrestri Pianura/Colline/Foresta/Palude. Valle resta alias. Bordi montuosi espliciti (`mountainSides`) esportati dalla regione come fiumi e costa; catene generate sui lati richiesti senza sostituire il bioma.
- Colline: 4–8 rilievi dimensionati per almeno 30% di superficie, H2–3; boschi calibrati al 25% effettivo, entro 20–30%; estrazione torrenti 100%, 1–3. Il vincolo precedente di zero torrenti su isole/penisole resta prioritario.
- Cinque aperture con payload regionali reali riviste: 4/7/8 rilievi e casi con fiume o bordo montuoso. Copertura colline 30.9–32.6%, boschi 24.6–24.9%, torrenti 1–3. Zero montagne senza bordi richiesti; 16 cime sul bordo nord richiesto.
- PASS hills-zone (cinque seed, alias e quattro orientazioni dei bordi), regional-demo (mapping e proprietà trasmesse), ricette biomi (42). Audit Territorio: 16 render invariati, zero errori, cinque avvisi schematici preesistenti. Snapshot `hills-regional-*`.
- Economia e roadmap invariate. Le ricette legacy non fanno parte dei biomi selezionabili; salvataggi esistenti non rigenerati.

### 2026-11-12 — Quantità colline e alias Valle

- Colline e Valle condividono la ricetta 4–8 rilievi, H2–3; Valle non genera più catene montuose o torrenti propri. Seed e pesi regionali normalizzati, colori terreno/minimappa allineati.
- Mare e Lago: probabilità 20%, 1–2 rilievi H1–2. La sagoma del lago viene calcolata anche prima dei rilievi per mantenerli sulle porzioni emerse; selezione regionale dell'acqua invariata.
- PASS ricette biomi (42), equivalenza Valle/Colline su tre seed inclusi 4 e 8 rilievi, colline sporadiche su 3000 seed per cinque biomi (Mare 20.0%, Lago 20.4%), isole/penisole (15). Cinque snapshot `hill-quantities-*` rivisti, conteggi 4/8/7/1/2. Audit Territorio 16 invariati, zero errori, cinque avvisi schematici preesistenti.
- Aggiornata la tabella in BIOME-HILL-QUANTITIES.md. Nessun target sperimentale del 20% di superficie per Colline; quantità soltanto. Economia e roadmap invariate, salvataggi non rigenerati.

### 2026-11-12 — Torrenti esclusi e colline sulla costa

- Isole e penisole marittime/lacustri: stream=0 nella ricetta; esclusi anche torrenti passati alla composizione idrologica e affluenti regionali di tipo stream. I fiumi restano distinti.
- Riposizionamento deterministico dei rilievi lungo le sponde effettive prima dell'idrologia, conservando numero, dimensioni e livelli. Controlli su acqua, distanza fra rilievi e spazio centrale.
- Verifiche: 15 fixture isole/penisole senza torrenti, colline asciutte e a meno di 10U dalla sponda; landscape-order su sei fixture. Cinque scene `coastal-shores-*`: zero torrenti e piedi delle colline a circa 0–4U dalla costa. Audit Territorio: 16 render invariati, zero errori, cinque avvisi schematici preesistenti.
- Economia e roadmap invariate.

### 2026-11-12 — Isole e penisole collinari

- Le terre con tre o quattro lati cardinali sul mare o sul lago ricevono una base di tre colline, con gli stessi livelli 2–3 del bioma Colline (ricetta 3–4 rilievi). Restano valide eventuali colline ereditate dai vicini; i biomi già più montuosi non vengono ridotti.
- Boschi, paludi e corsi d'acqua mantengono le proprie ricette; l'adattamento regionale riposiziona i rilievi tagliati dalla costa prima dei corsi d'acqua. Le zone interne conservano le frequenze sporadiche precedenti.
- Verifiche: isole/coste su 15 fixture con rilievi asciutti e determinismo; colline sporadiche su 9000 estrazioni; confronto esplorativo 48 combinazioni; cinque snapshot `coastal-hills-*` rivisti. Audit Territorio: 16 render invariati, zero errori, cinque avvisi schematici preesistenti.
- Economia e roadmap invariate; regola geografica documentata in DECISIONS.

### 2026-11-12 — Canneti delle paludi quadruplicati

- Conservata la vegetazione di sponda originale, aggiunti tre canneti per ogni canneto esistente su ciascun acquitrinio, con controlli su ostacoli e distanze. Budget paludi separato da quello dei corsi d'acqua.
- Confronto runtime su cinque situazioni: 92→368, 112→448, 29→116, 63→252, 43→172 canneti (4× in tutti i casi); catture `marsh-reeds4-*`. Cespugli, quote dei biomi ed economia invariati.
- Verifiche: scatter-regression (8 controlli), marsh-regression; audit Territorio 16 render invariati, zero errori, cinque avvisi schematici preesistenti. Roadmap e contratti generali invariati.

### 2026-11-12 — Cespugli dei boschi al 50%

- Scala visiva uniforme di larghezza e altezza: 50% con variazione deterministica relativa di ±10% (45–55% della dimensione precedente), in 2D e nei billboard 3D.
- Numero, posizioni, quota e flip preservati; siepi urbane e alberi invariati. Economia e roadmap invariate.
- Verifica: forest-shrubs-regression PASS; cinque scene runtime `small-shrubs-*` riviste (sommità, pendio, scarpate, palude e foresta intera); audit Territorio 16 render, zero errori, cinque avvisi schematici preesistenti.

12/11/2026 - REG-UPRIGHT-SHRUBS: risolto il difetto dei cespugli piatti: nel renderer 3D erano ancora dipinti nel bake del suolo. Ora sono billboard verticali nello stesso atlas degli alberi; il bake non li disegna e il fallback 2D resta corretto. Flip orizzontale deterministico per singolo cespuglio, applicato sia agli UV 3D sia al canvas 2D; posizioni e quantita invariate. PASS forest-shrubs (due orientamenti e nessuna pittura nel bake), tree-density (2.51x), save-safety, cinque scene browser 3D e screenshot upright-shrubs-*.png. Audit Territorio 16 invariati, zero errori, cinque avvisi schematici. Roadmap/economia invariate.

12/11/2026 - REG-REAL-FOREST-SHRUBS: corretta la confusione tra trama del sottobosco e cespugli visibili. Aggiunto strato separato di cespugli SVG riusando i sette asset esistenti delle siepi, con griglia indipendente dagli alberi, quota reale, stagioni e occlusione condivisa. Esclusi acqua/radure e pendii ripidi. Caricamento sprite invalida anche la cache paesaggio. Alberi invariati a circa 2.5x. PASS forest-shrubs (quattro situazioni), wooded-relief, woodland-density, tree-density, scatter (8), save-safety; cinque scene browser con verifica sprite caricati e cespugli effettivamente disegnati. Snapshot forest-shrubs-*.png, primo ravvicinato. Audit Territorio 16 invariati, zero errori, cinque avvisi schematici. Economia e roadmap invariate; nessuna modifica ai salvataggi o alla copertura dei biomi.

12/11/2026 - REG-TREE-DENSITY: alberi circa 2.5x a parita di superficie (griglia 4.4/sqrt(2.5) U, jitter contenuto); misurato 2.51x nel controllo su area fissa. Nessuna variazione a scatter, cespugli o numero di dettagli del sottobosco. Ripristinata la trama completa sui rilievi: luce applicata sopra il dettaglio anziche attenuarlo al 30%. Scarpate ripide sempre escluse, con fascia di rispetto 1.1U per le radici degli alberi. PASS tree-density-balance, wooded-relief, woodland-density, scatter (8), save-safety. Cinque snapshot tree-density-balanced-*.png; audit Territorio 16 invariati, zero errori, cinque avvisi schematici. Roadmap ed economia invariate; nessuna modifica ai poligoni o ai salvataggi.

12/11/2026 - REG-WOODED-RELIEF: boschi ammessi su sommita e pendii dolci; scarpate ripide escluse da alberi e contenimento boschivo. Rimossi divieti totali e radure automatiche sulle colline. Sottobosco proiettato separatamente su terrazze e facce inclinate, con luce direzionale; la campitura piana esclude la sagoma del rilievo. Alberi alla quota reale, diradamento deterministico sui pendii e occlusione dietro le superfici anteriori. PASS wooded-relief (tre seed), density, organic woods, ricette (42), landscape-order, Pianura 20%, Palude 20-30%, surroundings, industrie e save-safety. Cinque snapshot wooded-relief-*.png, inclusi dettagli di sommita, pendio, scarpata e Palude; audit Territorio 16 invariati, zero errori, cinque avvisi schematici. Economia e roadmap invariate; geometrie dei salvataggi non rigenerate.

12/11/2026 - REG-LANDSCAPE-ORDER: generazione con priorita rilievi -> rete idrografica definitiva -> boschi/stagni/acquitrini. Rimosso il calcolo dei torrenti dal piazzamento colline e rimossa la cancellazione dei rilievi nella fase idrologica. Primario deviato attorno a rilievi e montagne con margine di sponda; affluenti e delta rispettano gli stessi ostacoli. Riempimento regionale differito, acquitrini esclusi da fiumi e laghi/mare; boschi e radure costruiti sui percorsi finali e sulle impronte dei rilievi. PASS landscape-order (sei mappe + ostacolo controllato), quote colline, ricette (42), gerarchia, coperture Pianura/Palude, foci, surroundings, isole/penisole (15), montagne regionali, industrie e save-safety. Cinque snapshot landscape-order-*.png; audit Territorio 16 invariati, zero errori, cinque avvisi schematici. Economia e roadmap invariate; nuove generazioni, salvataggi non rigenerati.

11/11/2026 - REG-SPORADIC-HILLS: gate deterministico indipendente per bioma: Pianura 1/3 con 1-2 colline H1-2, Foresta 1/2 con 2-3 colline H2-3, Palude 1/4 con una collina H1-2. Primo rilievo favorito nella zona edificabile, centro insediativo libero; colline ereditate con budget limitato e campionamento indipendente. Acquitrini escludono i rilievi con margine asciutto di 4U, mantenendo il target di copertura. Nessuna modifica a produzione, cave, miniere o risorse: economia gestita nell altro branch. PASS 3000 seed/bioma (33.5%, 49.4%, 24.7%), conteggi finali, rocce, determinismo, ereditarieta, ricette biomi (42), surroundings, hydrology-network, gerarchia e save-safety. Cinque snapshot sporadic-hills-*.png; audit Territorio 16 invariati, zero errori, cinque avvisi schematici. Roadmap invariata; forma dei rilievi esistente e salvataggi non rigenerati.

11/11/2026 - REG-ORGANIC-COAST: isole e penisole marine/lacustri generate con contorno continuo ovale deformato, indipendente dalle quattro fasce rettilinee. Rotazione, numero di lobi (2-4), ampiezza e fase dipendono dal seed; penisole orientate verso il lato di terraferma con asse sinuoso. La costa puo entrare nei margini della buildable zone, mentre il centro resta asciutto. Sponde, collisioni e idrologia usano i poligoni reali. Cinque snapshot coast-organic-*.png (due isole marine, una lacustre, due penisole); audit Territorio 16 invariati, zero errori, cinque avvisi schematici. Roadmap invariata: correzione della forma costiera esistente; salvataggi non rigenerati.

11/11/2026 - REG-SWAMP-BALANCE: Palude con target 25% acquitrini e 25% boschi sulla superficie del bioma; intervallo richiesto 20-30% per ciascuno, restante terreno aperto al netto dei corsi d acqua. Superato il conteggio fisso 2-3 stagni: campo continuo ordinato per area, macchie organiche e seed deterministico. Centro e settori ereditati calibrati separatamente; boschi esclusi da acquitrini e rive. Pianura mantiene 20%. Cinque snapshot swamp-balanced-*.png; audit Territorio 16 invariati, zero errori e cinque avvisi schematici. Roadmap invariata: bilanciamento del bioma esistente; salvataggi non rigenerati.

11/11/2026 — REG-MARSH: acquitrini marrone-verde come sottotipo pond/waterBodyKind=marsh, con sponda fangosa stretta, chiazze galleggianti e canneti/cespugli riusando gli asset esistenti. Stesso colore in minimappa e renderer condiviso 2D/terreno 3D. Palude centrale e settori ereditati producono acqua stagnante distinta da laghi/stagni ordinari; maschere separate e bordi ammorbiditi. Acquitrini centrali adattati alla buildable zone; restano non edificabili e non sono ricevitori automatici delle foci. Mantenute le quantita della ricetta esistente. Mulino ad acqua: il validatore gia accettava solo river/stream; nuovi test negativi per mare/stagno/lago/acquitrino e sovrapposizione con acqua ferma pur vicino a un torrente, piu controlli positivi fiume/torrente. PASS marsh, economy-industries, scatter (8), mills3d, asset-catalog, surroundings, hydrology-network, boschi20, water-surface e save-safety. Cinque snapshot marsh-*.png; audit Territorio 16 invariati, zero errori, cinque avvisi schematici. Nessuna variazione di roadmap; salvataggi non rigenerati.

11/11/2026 — REG-FLOW-30: sostituito il raccordo a T con ingresso a 30 gradi verso valle. Primario orientato dalla foce locale se presente, altrimenti dal vettore regionale derivato dalla distanza lungo la rete da mare/lago o dalle sorgenti; fallback deterministico dal seed quando mancano riferimenti. Export regionale include riverFlow. Affluenti con raccordo cubico continuo e terminale di 9U all angolo richiesto; preservati sbocchi separati, lati alternati e vincoli anti-incrocio/parallelo. PASS river-flow, gerarchia (anche inversione regionale), hydrology-network, stream-count, boschi20, surroundings, regional-demo, water-surface e save-safety. Cinque snapshot runtime streams-30-*.png e audit Territorio: 16 invariati, zero errori, cinque avvisi schematici. Nessun cambio a probabilita, roadmap o paesaggi gia salvati.

10/11/2026 — REG-STREAM-T-HIERARCHY: un solo primario esplicito, sempre il fiume se presente. Gli altri corsi sono affluenti diretti con ultimo tratto normale al primario (T), innesti distanti almeno 28U lungo il percorso e 18U in linea d aria. Curve degli affluenti derivate dallo sbocco, lati alternati e vincoli angolari globali per evitare tratti paralleli o incroci a X; geometrie incompatibili con acqua/rocce/altri corsi scartate. Rimossi i tagli boschivi dei percorsi provvisori preservando radure e stagni naturali. PASS gerarchia/angoli/distanze/determinismo, hydrology-network, stream-count, boschi20, surroundings, water-surface, save-safety. Cinque snapshot runtime in output/playwright/streams-T-*.png; audit Territorio 16 invariati, zero errori, cinque avvisi schematici. Nessun cambio di probabilita o roadmap; salvataggi non rigenerati.

10/11/2026 — REG-STREAMS-0-3: estrazione deterministica uniforme 0–3 dopo il gate del bioma (Pianura .45, Foresta/Montagne/Palude 1). Probabilita effettiva teorica di almeno un torrente: 33.75% / 75%, prima degli scarti geometrici. Massimo tre torrenti complessivi inclusi gli affluenti regionali; fiumi regionali e delta restano distinti. Confluenza al primo incrocio, scarto degli innesti ostruiti per evitare anelli. Tutti i corsi entrano nei vincoli di rilievi/boschi; boschi regionali ricalibrati dopo foci e confluenze per preservare il target del 20%. PASS conteggi/determinismo/confluenze, biomi (42), boschi, water-surface, surroundings e save-safety. Cinque snapshot runtime 0/1/2/3 e palude in output/playwright/streams-0-3-*.png. Audit Territorio: 16 invariati, zero errori, cinque avvisi schematici. Nessuna rigenerazione dei salvataggi; roadmap invariata.

10/11/2026 — REG-WOODLAND-DENSITY: rimosso il minimo di 14 alberi e il conteggio su raggi nominali nei boschi isolati. Stessa griglia jittered 4.4U dei boschi regionali, filtrata sui poligoni reali e sulle radure: densita omogenea anche per macchie piccole, strette o ritagliate. Geometrie e copertura boschiva immutate. Test fallito prima e PASS dopo; cinque snapshot runtime verificati (seed 12345/4242/229/777/90210) in output/playwright/density-fixed-*.png. Audit Lab Territorio: 16 invariati, zero errori, cinque avvisi di schemi illustrativi.

10/11/2026 — REG-PLAINS-WOODS-20: boschi (copertura naturale) distinti dal bioma Foresta. Pianura con target 20% della superficie, non 0–1 macchie. Ricetta autonoma calibrata e composizione regionale calibrata separatamente su centro e settori di pianura ereditata; fasce miscelate. Acque, pendii ripidi e nucleo insediativo restano esclusi. PASS sei seed autonomi e misti con tolleranza raster 1.5 punti percentuali, determinismo e regressioni biomi/idrografia/coste/persistenza. Salvataggi esistenti non rigenerati. Nessuna modifica alla roadmap o ai modelli grafici.

10/11/2026 — REG-COAST-ENDS: conservati gli endpoint delle rive reali sul bordo mondo; esclusi solo gli spigoli artificiali del mare. Tutte le rive separate ricevono spiaggia/rocce e onde con normali locali; coastline principale mantenuta per compatibilita. PASS inherited-coast, coast, regional-surroundings, water-surface e hydrology-network. Verifica browser non eseguita in questo intervento.

10/11/2026 — REG-SEA-DELTA-30: correzione richiesta: foce lacustre diretta, senza distributari; diramazioni solo se il ricevente e mare. Due innesti nel tratto finale del 30% misurato per lunghezza d’arco (70–79% del percorso). Canale principale dominante, rami piu stretti; sponde e bordi continui preservati. Dodici fixture mare/lago e hydrology-network PASS. Riferimento morfologico Seybold/Andrade/Herrmann, Modeling river delta formation, DOI 10.1073/pnas.0705265104; versione autori https://arxiv.org/html/0711.3283v1. Non introdotta una simulazione dinamica di erosione/sedimentazione.

10/11/2026 — REG-WATER-SURFACE: eliminati i bordi chiari interni a confluenze e foci con contorni acqua disegnati prima di tutti i riempimenti. Alberi e montagne mantengono la propria occlusione. Aggiunte sponde ai laghi (anche isole interne), ritagliate al mondo senza spiagge sul bordo artificiale della mappa. Foce fluviale con due rami distributari piu stretti, innestati dall’80–86% della lunghezza reale, ciascuno termina nel ricevente; caricamento preserva le larghezze ridotte. Schiuma marina interrotta agli sbocchi. PASS dodici fixture delta mare/lago, idrografia, test pixel contorni e sponda e cinque scenari browser. Audit Territorio: 16 render invariati, zero errori, cinque avvisi di schemi illustrativi.

10/11/2026 — REG-WATER-CI: rigenerato wiki/catalog.json dopo il riallineamento delle sorgenti gameplay; unica differenza sourceDigest. PASS codex-wiki e export --check. PASS anche 42 biome-recipes, mountain-density e cinque fixture browser sulla versione integrata.

10/11/2026 — REG-WATER-INTEGRATION: allineato il branch sperimentale a main 89e7a2c per risolvere i conflitti della PR e riattivare CI. Preservati Codex, palette Stonecolor, reset Haulage e isolamento completo delle demo nella persistenza. Risolti i renderer mantenendo facce montane ritagliate e fallback della palette. QA locale: regional-demo, hydrology-network, Stonecolor, Haulage (10), Builder menu, stockyard (8), coast, asset-catalog e save-safety PASS. Nessun merge del lavoro regionale in main.

09/11/2026 — REG-WATER-NETWORK (branch): Mare e Lago non selezionabili, neanche via Shift o URL regionale; selezione eliminata se diventa acqua. Scelte locali nuove limitate a Pianura/Foresta/Montagne/Palude; bioma ereditato bloccato nelle mappe aperte dalla regione. Colline/Valle/Fiume/Mare/Lago restano solo compatibilita delle vecchie ricette/demo. Foci geometriche con sbocco reale nel mare o lago, distinto dagli stagni; confluenze fiume/fiume, torrente/fiume e torrente/torrente con endpoint condiviso, sponde e collisioni aggiornate. I nodi regionali a grado >=3 producono affluenti, le curve a grado 2 no. Idrografia prioritaria rispetto ai rilievi nelle nuove mappe regionali. Cinque demo URL e regressioni runtime/browser PASS. Palude resta da bilanciare quantitativamente, mantenendo per ora i valori esistenti.

06/11/2026 — REG-MOUNTAIN-UNIFORM-FIX: riprodotto T297 della regione 1988, seed locale 1555837107, centro e otto campioni tutti Montagne. Il controllo active() disattivava erroneamente la composizione regionale quando tutti i biomi erano uguali, ripristinando la catena legacy su un breve arco. Il contesto montano completo ora compone sempre centro e otto settori. Test dedicato fallito prima della correzione, poi PASS per tutti gli otto settori, centro e ripetibilita; PASS anche surroundings e mountain-density. Mappe prive di contesto regionale completo restano sulle proprie ricette demo.

06/11/2026 — REG-MOUNTAIN-VARIATION (branch): eliminata la posa fissa a doppietti. Cime distribuite lungo tutta la catena con jitter e basi variabili; limitrofi con sagome indipendenti e distanze 6–15 U, fallback compatto solo per vincoli acqua/bioma. Quantita raddoppiata e intersezioni mantenute. Intervallo pendenze ampliato da 40–60 a 37–63 gradi, raggi principali da .52–.60/.54–.62 a .48–.64/.49–.66 settori: maggiore delta di altezza conseguente. QA spaziatura irregolare, densita, intersezioni, tagli e determinismo PASS.

06/11/2026 — REG-MOUNTAIN-DENSITY (branch, non main): raddoppiate le cime principali dei settori montuosi con coppie intersecate (Montagne 8–14, Valle 6–10) e mantenute le secondarie proporzionali. Limitrofi: seconda cima per ogni massiccio accettato, fianchi sovrapposti e apici distanziati (base annidata solo in spazi vincolati); fascia esterna portata al bordo. Non si scartano piu i rilievi che oltrepassano il mondo: impronta collisioni ritagliata e facce roccia/neve tagliate in XYZ con sezioni verticali, condivise da 2D e World3D. Outline originale conservato per quote dei pini. QA densita/intersezioni/tagli/determinismo PASS; demo seed 4242: centrali 4→8 principali, limitrofi 9→18. Audit Territorio: 12 render, zero errori/cambiamenti, cinque avvisi di schemi illustrativi; confronto montano reale eseguito nella demo.

06/11/2026 — REG-DEMO-OVERLAY: rimosso su richiesta il pannello sovrapposto con selettore scenari e metriche. Le demo restano accessibili dai link, isolate dai salvataggi; ritorno regionale tramite il collegamento esistente nell’header.

06/11/2026 — REG-COAST-SHAPES (branch sperimentale): coste deformate in base ai lati cardinali di mare: 1 golfi ampi, 2 adiacenti promontorio roccioso e due fronti a golfo, 3 penisola collegata al lato asciutto, 4 isola con angoli raccordati. Due lati opposti restano due fronti a golfo, senza falso promontorio. Fasce e corner diagonali preservati; geometria condivisa da acqua, rendering e collisioni. Minimappa corretta per i fori terra e le radure, verifica pixel terra/mare PASS. Browser: quattro scenari e selezione mare PASS (eventi DOM). Quattro scenari selezionabili nel pannello demo (gulf/headland/peninsula/island). Mare escluso da clic/Shift e apertura locale; conversione di selezione a mare ripulisce selezione e pannello. QA quattro casi, variazione costa >7 U, rocce, connessione penisola e isola con foro PASS.

06/11/2026 — REG-EIGHT-BIOMES (branch sperimentale, non main): apertura regionale con otto campioni direzionali sulla geometria Voronoi reale. Fasce 25/25/100/25/25 U, corner esterni 25×25 del diagonale e blending a prodotto. Composizione ingame di suolo, boschi, acqua con isole/fori e rilievi; il centro usa la propria ricetta. Fiumi esistenti preservati. Uscite marittime campionate su tutti i settori acqua; compatibilita costa principale mantenuta. Demo Fronte misto disponibile; test determinismo, collisioni, pesi e diagonali PASS. Cache world: mantenuto il prefisso contrattuale bridge-magnet-1 con nuovo suffisso. Browser Chromium: campionamento di tutti i 630 territori PASS, demo mista e apertura da regione verificate. Bilanciamento quantitativo e dorsali continue restano aperti. Le vecchie demo senza campioni vanno riaperte dalla regionale.

05/11/2026 — REG-CENTRAL-BIOME: corretto il bioma centrale in apertura dal territorio. Regole condivise: plain→Pianura, forest→Foresta, hills regionale→Montagne, sea→Mare, swamp→Palude, lake→Lago. Fiume di confine aggiuntivo, non sostitutivo del bioma. Contesto portabile nel link, session storage opzionale; dati mancanti mostrano errore, mai Pianura implicita. Scope scelto: prima il bioma centrale, otto influenze rinviate. QA mapping, ricette e trasferimento tra schede PASS.

05/11/2026 — REG-SINGLE-CELL: correzione della rimozione incompleta dei raggruppamenti. Una cella Voronoi = un territorio: dettaglio fisso 1, pesi territoriali tutti 1; isole ricavate cambiando terreno della singola cella, senza fusioni o territori vuoti. Validazione finale dopo isole/laghi. QA browser su seed 1943/42/229/4242: 630 celle = 630 territori = 630 etichette. Recuperati otto SVG Mountain 1–8 da ARQE nel percorso ICON del repository; tutte le risposte HTTP 200. Vecchie mappe aggregate rigenerate con messaggio esplicito; modifiche associate alla vecchia topologia non riapplicate a ID diversi.

05/11/2026 — REG-NOSUPER: rimossi i raggruppamenti geografici di supercelle dal World Lab: comandi unione/separazione, aggregazioni automatiche dei laghi, nomi/contorni aggregati ed export superCells. Ogni territorio resta indipendente. Import JSON e ritorno dalle demo ignorano i vecchi gruppi, preservando i territori. Selezione multipla per modifica e domini politici restano separati da questo raggruppamento geografico.

05/11/2026 — REG-DEMO: Builder → Mappa regionale → selezione territorio → Apri mappa locale del territorio. Demo isolate senza lettura/scrittura della partita o cloud, seed ripetibile derivato da regione/territorio, ritorno alla stessa regione e selezione. Scenari Pianura/Colline/Foresta/Fiume/Montagne/Costa con ricette attuali e misure di copertura mappa/buildable su griglia 40×40, conteggi delle componenti. Bilanciamento quantitativo ancora da decidere dopo revisione. I confinanti reali sono esposti come contesto; composizione a otto biomi non ancora nel Builder.

05/11/2026 — REG-BIOME-RIVER3: traslazione rigida del fiume generato di 15 U verso il centro lungo la normale del lato selezionato. Forma, raggi e parametri del seed preservati. Offset applicato dopo selezione del candidato per evitare cambi di forma. Nuove mappe/rigenerazione, salvataggi esistenti preservati.

05/11/2026 — REG-BIOME-RIVER2: sostituite le quattro anse Bezier identiche con integrazione della direzione lungo la lunghezza del corso. Raggio delle singole anse 2–3 larghezze, aperture e lunghezze variabili per seed, geometria arrotondata ispirata a Leopold/Wolman e al riferimento fornito. Test precedente: solo 2 forme dopo aver rimosso rotazioni; nuovo test: almeno 60 forme su 64 seed. PASS 64 mappe runtime, 2.000 curve, 42 mappe biomi e save-safety. Penetrazione minima 25 px sul riferimento preservata. Nuove mappe, salvataggi esistenti non rigenerati.

05/11/2026 — REG-BIOME-RIVER ingame su `experiment/regional-biome-sectors` (NON MAIN): `makeEnvWater` genera i nuovi fiumi sul perimetro buildable con quattro ampie anse alternate, penetrazione interna 12 U (36 px riferimento 600 px). Acqua reale nei renderer e nei vincoli di costruzione. QA 42 mappe biomi, 64 mappe fiume con collisioni/determinismo, 36 urban checks PASS. Mappe salvate preservate; applicazione alle mappe rigenerate. Gli otto biomi e le dorsali della fixture non sono ancora integrati nel Builder.

05/11/2026 — Correzione REG-BIOME-PREVIEW: le anse fluviali devono penetrare nella buildable zone. Ampiezza fluviale 24 U dalla direttrice esterna a 12 U dal bordo: penetrazione 12 U, pari a 36 px sul canvas di riferimento 600 px (minimo richiesto 25 px). Dorsale invariata esterna. Verificati tutti gli otto percorsi con entrambi i versi del seed.

05/11/2026 — REG-BIOME-PREVIEW: fiume e dorsale come spline di confine separate dai biomi. Meandri fluviali ampi, dorsale più lineare; otto percorsi per elemento (lati e raccordi ad angolo), ingressi/uscite sul bordo mappa. Rimosso il canale baricentrico del bioma Fiume. QA 16 percorsi: continuità, ripetibilità, estremi e assenza di attraversamento del centro. Quote, foce e collisioni tra elementi ancora aperte; nessuna integrazione Builder.

05/11/2026 — REG-BIOME-PREVIEW: otto ingressi direzionali configurabili, corner esterni 25×25 U al 100% del bioma diagonale; blending a prodotto nelle fasce da 25 U, centro 100×100 U preservato. I diagonali possono essere mare o terra indipendentemente dai lati. Campionamento Voronoi reale ancora aperto; fixture separata dal Builder.

05/11/2026 — Aggiornamento REG-BIOME-PREVIEW su `experiment/regional-biome-sectors`: fasce fisse 25/25/100/25/25 U, blending smoothstep e corner continui con centro + due vicini; centro invariato, collegamento regionale ancora aperto. Verificati pesi, estremi delle fasce e continuità ai corner. Prova separata dal Builder.

05/11/2026 — REG-BIOME-PREVIEW: prova cartografica disponibile su `experiment/regional-biome-sectors`, da valutare visivamente. APERTO: ereditare tutti i confinanti Voronoi (numero variabile), ripartirli lungo i lati, raccordare acqua/quote e integrare il generatore. [Specifica della prova](../REGIONAL-BIOME-SECTORS-PREVIEW.md).



## 2026-11-14 — TOW-MACH-IT · Caditoie all'italiana sulle torri

**IMPLEMENTATO SU BRANCH `feat/caditoie-italiane-torri`, NON MERGE.** Variante estetica delle caditoie solo per le torri in pietra: mensole alte 4× a risalti raccordate da archetti, scelta dal menù del tetto accanto a Merlato / Caditoie / Falde. Dettagli in [STATUS](STATUS.md).
- [x] Torri quadrate, rotonde e a D; 2.5D e 3D; voce nel Lab.
- [ ] Facoltativo: estendere lo stile alle mura con caditoie e alle porte.
- [x] Mensole in un unico pezzo inclinato, archi a tutto sesto (senza scuro sotto) e fascia a filo, sul modello del Castello di San Giorgio (Mantova).
- [x] Cutaway: mensole, archi e fascia del lato aperto tolti, l'ultimo piano resta visibile.
- [ ] Facoltativo: finestrelle o merli tamponati nella fascia, come nel riferimento.
- [x] Botola del piano di copertura disegnata sopra il tetto interno: era il bracere, ora tolto dal tetto interno (`fix/dtower-inner-roof-brazier`).

## SIEGE-ATTACK-ALERTS-01 — Due allerte d'attacco automatiche configurabili (14/11/2026)

**DECISO / NON IMPLEMENTATO:** il signore interessato agli avvisi può configurare **indipendentemente**:
- **«Allerta sempre il signore in caso di attacco»** → avviso aggiuntivo diretto al **signore superiore** nella catena feudale;
- **«Allerta sempre gli alleati in caso di attacco»** → avviso aggiuntivo diretto agli **alleati** della campagna.

Questi **non** sostituiscono l'allarme base automatico d'invasione diretto al governante assente, né costituiscono un sistema di push istantanei. [D-SIEGE-ATTACK-CONFIG-261114](DECISIONS.md#d-siege-attack-config-261114--due-allarmi-dattacco-automatici-configurabili-14112026) · [SRS mobile v0.13 draft PR #222](https://github.com/erykwest/CONQUER/pull/222).

- [ ] Rappresentare **due preferenze separate** con validazione sul server autorevole per chi può impostarle e sul contesto feudale della campagna.
- [ ] Risolvere signore superiore e alleati dalle relazioni reali, producendo **flussi distinti** con invio/consegna simulati, senza esposizione anticipata in UI o push.
- [ ] Rispettare assedio e requisiti del vettore: blocco messaggeri in entrambe le direzioni, piccioni in uscita consentiti e non intercettabili con rete disponibile; nessun invio fittizio.
- [ ] QA per le **quattro combinazioni dei due flag**, diritti di configurazione, isolamento campagne, assenza di legame feudale/alleanza e messaggi duplicati.
- [ ] **APERTO:** semantica evento «attacco» vs «invasione», titolarità/ambito dei flag, default, destinatari multipli e loro percorso, regole di scelta messaggero/piccione. Non introdurre un fallback implicito al superiore né avvisi a tutti sempre attivi.


## SIEGE-ALERT-RECIPIENT-01 — Destinatari per l'allarme automatico di invasione (14/11/2026)

**DECISO / NON IMPLEMENTATO — interpretazione precedente superata:** il messaggero **base** dell'invasione si rivolge al **governante fisicamente assente**. L'avviso al superiore **non è un fallback**: è un **flusso automatico aggiuntivo configurabile** (SIEGE-ATTACK-ALERTS-01), distinto da quello per gli alleati. [D-SIEGE-ATTACK-CONFIG-261114](DECISIONS.md#d-siege-attack-config-261114--due-allarmi-dattacco-automatici-configurabili-14112026) · [SRS mobile v0.13 draft PR #222](https://github.com/erykwest/CONQUER/pull/222).

- [ ] Risolvere il governante del territorio invaso, verificarne la **presenza fisica** e individuare il **superiore nella gerarchia feudale della stessa campagna**.
- [ ] Creare allarme base automatico verso il **governante assente**, con percorso/tempo simulato; nessun fallback implicito al superiore e nessuna conoscenza anticipata via app/mobile/API.
- [ ] QA su governante assente, superiore valido, isolamento tra campagne, recapito reale, destinatario mancante e blocco di assedio se il messaggero non può partire.
- [ ] **APERTO:** comportamento dell'allarme base se il governante è presente, luogo di recapito effettivo e rischi durante invasione. Per avvisi aggiuntivi al superiore/alleati vedere SIEGE-ATTACK-ALERTS-01; **nessuna priorità/fallback** fra allarme base e allarmi opzionali.


## SIEGE-COMMS-02 — Allarme automatico invasione e blocco bidirezionale messaggeri (14/11/2026)

**DECISO / NON IMPLEMENTATO:** ogni evento **nuovo** di invasione territorio genera **partenza automatica del messaggero d'allarme** se permessa. Durante **assedio** messaggeri ordinari **né entrano né escono**; consegne ordinarie non avvengono. I piccioni **in uscita** restano consentiti e non intercettabili se il canale è operativo. [D-SIEGE-COMMS-UPDATE-261114](DECISIONS.md#d-siege-comms-update-261114--blocco-bidirezionale-e-messaggero-automatico-allinvasione-14112026) · [SRS v0.11 PR #222](https://github.com/erykwest/CONQUER/pull/222).

- [ ] Attivare dispatch automatico su **nuova invasione** del territorio: messaggero fisico e recapito simulato, non push/rapporto istantaneo; registrarne esito.
- [ ] Validare lato server **ingresso, uscita e consegna** dei messaggeri contro stato del feudo; assedio attivo blocca tutti e tre.
- [ ] **Proposta QA/idempotenza:** un allarme per evento distinto, non per tick; invasioni distinte generano tentativi distinti; non forzare un messaggero se il blocco è già attivo.
- [ ] Preservare partenza piccioni in assedio, non intercettabilità e tempi di viaggio, senza canali inventati.
- [ ] Testare sequenze invasione→assedio, partenza prima/dopo blocco, inbound senza consegna, UI e API, coerenza browser/mobile.
- [ ] **APERTO:** destinatario e tragitto del messaggero automatico, attacchi contemporanei e ordinamento tick, sorte inbound già in transito, rischi in invasione, disponibilità piccionaie, ordini disponibili durante blocco.


## SIEGE-COMMS-01 — Invasione vs assedio, messaggeri e piccioni (14/11/2026)

**DECISO / NON IMPLEMENTATO:** feudo **INVASO** diverso da **SOTTO ASSEDIO**. Durante l'assedio **non entrano né escono messaggeri ordinari**; i piccioni possono uscire **non intercettabili**, con tempo di recapito simulato e canale disponibile. L'invasione **non** attiva automaticamente quel blocco e **fa partire un messaggero automatico di allarme** quando permesso. [D-SIEGE-COMMS-261114](DECISIONS.md#d-siege-comms-261114--invasione-e-assedio-uscita-di-messaggeri-e-piccioni-14112026).

- [ ] Integrare stato militare autorevole per `invaded` e `besieged` / stage equivalente, con criterio di transizione da decidere; non inferire assedio da semplice presenza ostile.
- [ ] Bloccare **partenza, ingresso e consegna dei messaggeri ordinari** per il feudo sotto assedio, inclusi tentativi da app, browser e API senza duplicare la regola nel client.
- [ ] Consentire **partenza dei piccioni** con vettore/rete operativa e recapito simulato; non applicare intercettazione ai piccioni che escono dal feudo assediato.
- [ ] QA: invasione senza blocco automatico; assedio che rifiuta messaggeri uscenti; piccioni in uscita non intercettabili; impossibilità di spedire con canale assente; coerenza con fog of war.
- [ ] **APERTO:** destino dei messaggeri **già partiti che non possono entrare/consegnare**, rischi dei messaggeri durante invasione, destinatario dell'allarme, prerequisiti/reti dei piccioni, soglia di assedio e ordini ammessi. **Il blocco dell'ingresso è DECISO.**


## MOB-KPI-01 — Home: shortlist preliminare di sei indicatori (14/11/2026)

**PROPOSTA ACCOLTA COME «UN BUON INIZIO», NON ANCORA APPROVATA IN VIA DEFINITIVA.** Q-08 SRS mobile **IN DEFINIZIONE**, [SRS v0.9 nella draft PR #222](https://github.com/erykwest/CONQUER/pull/222).

- [ ] Valutare sei gruppi per ciascuna scheda insediamento: **popolazione**, **tesoreria**, **scorte alimentari/autonomia**, **felicità e lealtà**, **produzione e occupazione**, **sicurezza militare**.
- [ ] Chiarire sottovalori, soglie e segnali di rischio, andamento storico realmente disponibile, ordine per situazione di gioco e densità visiva mobile.
- [ ] Conservare KPI e badge per posta/allarmi distinti, accesso alla dashboard di dettaglio e indicazione di freschezza del dato.
- [ ] Nessun dato live dei vassalli senza rapporto; nessun dato dimostrativo spacciato per partita reale.
- [ ] **Prima della chiusura Q-08:** sottoporre composizione e layout alla conferma del product owner. Nessuna implementazione o milestone assegnata.


## MOB-PLAT-01 — Una codebase condivisa Android/iOS (14/11/2026)

**DECISO / NON IMPLEMENTATO:** la futura app mobile CONQUER sarà sviluppata con **una sola base di codice** per Android e iOS; entrambi i client useranno lo stesso backend e le stesse API del browser. [D-MOB-CODEBASE-261114](DECISIONS.md#d-mob-codebase-261114--unica-codebase-androidios-14112026) · [SRS mobile v0.8 draft #222](https://github.com/erykwest/CONQUER/pull/222).

- [ ] Valutare e selezionare framework cross-platform idoneo alle interfacce gestionali, mappa strategica, notifiche push, store e sicurezza (scelta tecnica ancora aperta).
- [ ] Progettare package di codice condiviso Android/iOS, con soli adapter nativi necessari per autenticazione, permessi/notifiche, distribuzione e lifecycle.
- [ ] Verificare parità delle funzioni di governo remoto e delle autorizzazioni sui due OS, senza divergenza dal backend del browser.
- [ ] QA su dispositivi Android/iOS reali, sessioni, deep link/notifiche e sincronizzazione degli ordini con lo stato server.
- [ ] **APERTO:** condivisione UI con il browser, versioni minime OS, tooling CI/CD, app store.


## MP-08 / RC-CHAR-01 — Un personaggio per campagna, governo multi-feudo con presenza o posta (14/11/2026)

**DECISO / NON IMPLEMENTATO:** un personaggio per account/campagna, capace di possedere e governare più feudi; **ordine diretto solo nel feudo fisicamente raggiunto**. Per feudi lontani servono **spostamento del personaggio o ordine recapitato tramite messaggero/piccione**. [D-FEUD-CHAR-261114](DECISIONS.md#d-feud-char-261114--un-personaggio-per-campagna-governo-tramite-presenza-o-messaggeri-14112026).

- [ ] Modello server: vincolo `user_id+campaign_id` → personaggio singolo, presenza/posizione e stato di viaggio; territori e feudi posseduti multipli, senza slot giocatore aggiuntivi.
- [ ] Gestione presenza: percorso e tempo di viaggio; solo il feudo fisicamente occupato consente comandi diretti al primo tick utile.
- [ ] Ordini da remoto: selezione messaggero/piccione, spedizione/ETA/consegna, valutazione dopo il recapito; nessun comando istantaneo a feudi distanti via web/mobile/API.
- [ ] UI/SRS: indicare posizione, feudo di presenza, possedimenti distanti, ordini in transito e relativi esiti; QA multi-feudo, multi-campagna, cambio schermata senza teletrasporto e isolamento dei permessi.
- [ ] **APERTO:** requisito della piccionaia, velocità/costi/intercettazione, viaggio e sicurezza, deleghe, ordini trasmissibili e visibilità dei dati dei feudi *propri* ma lontani.


## MOB-PUSH-01 — Notifiche push con consenso OS e filtri per categoria (14/11/2026)

**DECISO / NON IMPLEMENTATO:** primo rilascio mobile con autorizzazione push Android/iOS e categorie configurabili dall'utente in app; **nessun push senza consenso OS e categoria abilitata**. [Decisione D-MOB-PUSH-261114](DECISIONS.md#d-mob-push-261114--push-permesso-del-dispositivo-e-filtri-per-categoria-14112026) · [SRS mobile v0.6 draft #222](https://github.com/erykwest/CONQUER/pull/222).

- [ ] Implementare flusso permesso OS e impostazioni di selezione per categoria; consentire disabilitazione e revoca senza bloccare Home, gameplay o avvisi in-app.
- [ ] Integrare servizio eventi/notifiche con identità, campagna, membership, scelta categoria e token dei dispositivi; nessuna fuga di notifiche fra account/feudi o campagne.
- [ ] Generare push solo per eventi già visibili al destinatario (es. messaggi e rapporti solo **dopo** consegna simulata); payload minimizzato per le anteprime del telefono.
- [ ] QA su permesso negato/revocato, categorie attive/spente, più dispositivi, avvisi in-app indipendenti e notifiche che non anticipano i tempi del mondo.
- [ ] **APERTO:** elenco categorie, stato iniziale dei toggle, filtri per singola campagna, modalità silenziosa, anteprime sensibili, momento della richiesta permesso. Nessuna categoria di default approvata.


## RC-PAUSE-01 — Ordini in attesa durante la pausa regionale (13/11/2026)

**DECISO / NON IMPLEMENTATO:** durante la pausa regionale i client possono **predisporre ordini**, ma l'intera simulazione non avanza; la coda è processata al **primo tick utile dopo la ripresa**. [D-RC-PAUSE-261113](DECISIONS.md#d-rc-pause-261113--preparazione-di-ordini-durante-pause-regionali-13112026).

- [ ] Distinguere server **raggiungibile ma in pausa** da server indisponibile e da dispositivo offline; leggere snapshot congelato con indicazione chiara di stato.
- [ ] Permettere preparazione ordini sul proprio feudo mentre la simulazione è ferma, con stati *ricevuto/in attesa* e conferma di applicazione solo dopo il tick.
- [ ] Riprendere tick, applicare solo comandi ancora validi (permessi, prerequisiti, risorse), deduplicare i retry; nessun progresso durante pausa per economia, edifici, movimenti, lettere.
- [ ] QA su ordine validato/rifiutato al riavvio, concorrenza, isolamento di campagna, esito condiviso fra mobile/browser e nessun anticipo di simulazione.
- [ ] **APERTO:** elenco comandi prenotabili, limiti/revoca/priorità, accettazione messaggi in coda, comportamento server irraggiungibile e sincronizzazione offline del telefono.


## RC-REPORT-01 — Rapporti dei vassalli e frequenza dei messaggeri (13/11/2026)

**DECISO / NON IMPLEMENTATO:** KPI del feudo direttamente governato visibili dal server; KPI dei vassalli **non in tempo reale**, disponibili al sovrano solo attraverso **rapporti di messaggeri ricevuti**. Il sovrano può impostare la frequenza dei rapporti. [D-RC-VASSAL-REPORTS-261113](DECISIONS.md#d-rc-vassal-reports-261113--resoconti-dei-vassalli-a-frequenza-impostata-dal-sovrano-13112026).

- [ ] Gestire routine periodiche di report dei vassalli collegate a feudi reali; frequenza configurabile da un sovrano autorizzato, con validazione server e applicazione al tick utile.
- [ ] Generare istantanee non retroattive alla redazione, trasportarle via posta feudale con ETA e consegna simulate, mostrare origine/data di redazione e ricezione.
- [ ] Vietare in UI e API letture live di economia, eserciti o risorse dei feudi dei vassalli, inclusi accessi incrociati con membership su altri server.
- [ ] Test di visibilità del dato vecchio rispetto al nuovo, lettera in transito, modifica della frequenza, tick in pausa e informazioni mancanti.
- [ ] **APERTO:** cadenze ammesse (1/7/30 giorni appartiene al prototipo `messages`, non è requisito approvato), programmazione per vassallo oppure globale, costi, permessi e selezione delle sezioni.


## RC-TIME-01 — Tick locale vs recapito inter-feudo (decisione 13/11/2026)

**DECISO / NON IMPLEMENTATO:** un comando amministrativo al proprio feudo viene applicato al **primo tick utile**, dopo validazione lato server; una comunicazione verso altro feudo viaggia e si consegna **secondo il tempo simulato**. [D-RC-TIME-261113](DECISIONS.md#d-rc-time-261113--due-temporalita-per-gli-ordini-remoti-13112026).

- [ ] Definire stati autorizzati e osservabili: ricevuto, accettato/in attesa di tick, applicato, rifiutato/fallito; vietare false conferme anticipate.
- [ ] Messaggi inter-feudo: spedito/in transito/consegnato/errore, ETA server e accesso al contenuto solo dopo il recapito; nessuna scorciatoia mobile/browser/API.
- [ ] Ordini di spedizione/carovana: acquisizione del comando al tick utile, viaggio e arrivo secondo i tempi del sistema strategico, non istantanei.
- [ ] QA cross-client per comando locale al tick, comunicazione ritardata, pausa del mondo, tentativi anticipati e deduplicazione.
- [ ] Da definire: durata tick, validazioni concorrenti, scheduling durante pausa server e semantica specifica dell'ordine al destinatario.


## MOB-B-01 — Prima release pubblica mobile con remote control completo (decisione 13/11/2026)

**DECISO / NON IMPLEMENTATO:** scelta **B** per Android e iOS; il primo rilascio pubblico deve includere i domini gestionali e strategici già approvati, non solo dashboard o messaggi. [D-MOB-B-261113](DECISIONS.md#d-mob-b-261113--prima-release-pubblica-mobile-controllo-remoto-completo-13112026) · [SRS mobile v0.2 draft PR #222](https://github.com/erykwest/CONQUER/pull/222).

- [ ] **Prerequisiti:** backend multiplayer autorevole per account/campagne/feudi, API di lettura/scrittura e gestione permessi, World/Feudal, messaggistica inter-giocatore effettiva.
- [ ] **Funzioni di release obbligatorie:** lobby e KPI multi-campagna; economia, lavoro/Job Manager, fisco, priorità dei cantieri già localizzati; militare strategico/spedizioni; diplomazia e lettere; tributi/carovane; mappa regionale e operazioni strategiche.
- [ ] **Fuori perimetro mobile:** geometria di edifici e fortificazioni e controllo tattico diretto, riservati al Builder 3D.
- [ ] **Gate rilascio:** test end-to-end su tutti i domini, autorizzazione multi-campagna, sync browser↔mobile, nessun pulsante fittizio o logica simulata solo sul client. Alpha/beta interne progressive consentite; prima release pubblica parziale **non accettata**.
- [ ] **Dettagli aperti:** matrice dei comandi, privilegi feudali, sincronizzazione temporale, UX, tecnologia mobile, push opzionali, offline e target prestazionali. Nessuna data di rilascio fissata.


## 2026-11-13 — Equipaggiamento delle unità: elmi e scudi

**IMPLEMENTATO SU BRANCH `feature/unit-equipment-styles`, NON MERGE.** Scelta feudale dell'elmo e della forma dello scudo dei soldati, dal Centro di controllo › Militare › Equipaggiamento, come merlature e pendenza dei tetti. Dettagli in [STATUS](STATUS.md).
- Cavalieri a cavallo: fatto su `feature/knight-equipment-styles` (15/11/2026), vedi [STATUS](STATUS.md).
- Aperti: valutare un effetto di gioco (oggi solo estetico); audit del Lab da eseguire in CI.

## 2026-11-13 — UI-SEL-01 · Perimetro di selezione fedele al volume

**SU BRANCH `fix/selection-outline-occlusion`, NON MERGE.**

- [x] Nascondere i lati del perimetro dietro il volume dell'edificio (torri, sezioni, case, civici, anche in cutaway).
- [x] Perimetro dei civici al livello corrente (chiesa L1, taverna L1–L2), non al footprint L3.
- [ ] Facoltativo: allineare anche l'area cliccabile dei civici al footprint del livello corrente.
- [ ] Occlusione da parte di altri edifici davanti a quello selezionato (oggi il contorno resta sopra di essi).

## RC-01…RC-07 — Hub, dashboard e remote control multi-campagna (13/11/2026)

**DECISO COME PRODOTTO, NON IMPLEMENTATO.** Specifica [REMOTE-CONTROL-SCOPE](../REMOTE-CONTROL-SCOPE.md); decisione D-RC-261113. Dipendenza MP-07, backend server autorevole e World/Feudal M4.

- [ ] **RC-01:** homepage che unisce lobby delle partite disponibili e campagne del giocatore con navigazione multi-server.
- [ ] **RC-02:** KPI di ogni insediamento / campagna con fonte autorevole, stato e tempi di aggiornamento.
- [ ] **RC-03:** controllo remoto da browser (poi Android/iOS) di economia, fisco, lavoro/Job Manager, priorità e programmazione cantieri già localizzati, militare strategico/spedizioni, diplomazia, messaggi, tributi e carovane; comandi lato server e autorizzazioni. **Esclusi** piazzamento geometrico degli edifici, progettazione spaziale delle fortificazioni e controllo tattico diretto (solo Builder/3D); catalogo granulare dei comandi ancora aperto.
- [ ] **RC-04:** integrare posta, report e routine dalla branch `messages` dopo analisi delle 29 commit avanti / 317 indietro rispetto a `main`; preservare ETA simulati e non duplicare la diplomazia.
- [ ] **RC-05:** unificare diplomazia, spedizioni militari, tributi/convogli e mappa regionale con World/Feudal e permessi.
- [ ] **RC-06:** web responsive e API condivise; app Android/iOS solo in una fase successiva.
- [ ] **RC-07:** QA sicurezza (cross-campaign, permessi sudditi, comandi duplicati/concorrenti), freschezza KPI, offline e tempi di recapito.

**DECISO:** confine gestione remota vs Builder/3D (D-RC-BOUNDARY-261113), doppia temporalità (D-RC-TIME-261113) e preparazione ordini durante pausa regionale con esecuzione solo alla ripresa (D-RC-PAUSE-261113). **APERTO:** permessi, catalogo comandi, durata tick, politica/limiti di coda, modalità offline e filtri dei dati pubblici.


## MP-07 — Profilo globale, partecipazioni multi-server e isolamento dello stato (design 13/11/2026)

**DECISO / DA IMPLEMENTARE:** un account può partecipare simultaneamente a più campagne. Separare identità/autenticazione globale, record di partecipazione `user_id + campaign_id` e progressi/feudi isolati per campagna. Lobby: elenco campagne aperte e già partecipate. Nessun trasferimento fra server di risorse, edifici, armate o progresso. [Specifica](../MULTIPLAYER-SERVER-SCOPE.md#4a-separazione-account--campagna--feudo--decisione-13112026), [decisione](DECISIONS.md#d-mp-account-261113--profilo-globale-e-partecipazioni-multi-campagna-13112026).

- [ ] Definire `campaign_id`, `membership_id`/partecipazione, `settlement_id`/`territory_id`, permessi e isolamento dei salvataggi.
- [ ] Migrare schema cloud corrente: `src/settlement-app-persistence.js` salva con conflitto `user_id,world_cell_x,world_cell_y`, coordinate 0,0 e nessun `campaign_id`.
- [ ] Separare araldica/titoli/relazioni della campagna da impostazioni e identità di account; definire nickname e storico.
- [ ] Testare isolamento cross-campaign, accesso autorizzato, doppia iscrizione, cambio campagna, salvataggi legacy e sicurezza delle query.
- [ ] Decidere numero massimo di campagne contemporanee, identità di personaggio, profilo pubblico e regole per account/abbandono.


## CAM-ROT-01 — Rotazione libera della camera (13/11/2026)

- **FATTO SU BRANCH** `feature/free-camera-rotation`: rotazione a qualsiasi angolo con Shift + tasto centrale, scatti di 15° con Ctrl; pan invariato su tasto centrale/destro; Q/E a 90°.
- **APERTO — fluidità:** durante il trascinamento ogni angolo ricostruisce scena statica e mesh (~150 ms, ~6 fps). Possibili vie: ombreggiatura delle facce in shader invece che nei colori dei vertici, cache statica non invalidata finché si trascina, scena 2D semplificata durante il drag.
- **APERTO — revisione viste discrete:** controllare a angoli intermedi le scelte che oggi presuppongono quarti di giro (facce aperte dei cutaway, lato dei costruttori, anteprima d'assedio che cerca il quarto migliore).

## MP-01…MP-06 — Multiplayer, lobby e colonizzazione feudale (design 13/11/2026)

**STATO: SPECIFICA / DA IMPLEMENTARE.** [Contratto dettagliato e distinzioni deciso/proposto/aperto](../MULTIPLAYER-SERVER-SCOPE.md), decisione [D-MP-261113](DECISIONS.md#d-mp-261113--ingresso-multiplayer-e-colonizzazione-feudale-13112026). Dipendenza World/Feudal (M4); nessuna lobby o sostituzione bot implementata.

- [ ] **MP-01:** capienze indicative 20–100, minimo effettivo di avvio, ciclo di server, ingresso durante la campagna, dati pubblici in lobby.
- [ ] **MP-02:** separare territori rivendicati da villaggi fondati; slot umani distinti da bot e terre non colonizzate, mantenendo una sola sovranità per territorio.
- [ ] **MP-03:** ingresso solo su posizione idonea, con priorità alle terre libere; proprietario può aprire un possedimento alla nuova fondazione umana **come suddito** invece dello sviluppo automatico. Niente takeover di bot né eredità dei loro progressi.
- [ ] **MP-04:** definire mastio come eventuale blocco, spazio edificabile, permessi e diritti dei sudditi, integrazione con imposte/tributi, revoca, sconfitta e nuove iscrizioni.
- [ ] **MP-05:** multiplayer ×1, calibrazione calendario/durata campagne, disponibilità regionale e partecipazione su più server (quest'ultima **proposta**, non decisa).
- [ ] **MP-06:** solo in fase implementativa, QA su capienza, idoneità dello spawn, permessi, persistenza, non sovrapposizione e assenza di trasferimento dati dai bot.


## 2026-11-13 - Preparazione merge PR #206

Preparazione merge PR #206: main aggiornato riconciliato mantenendo moduli e documenti di entrambi i branch. Catalogo Wiki rigenerato. Gilda riferita agli artigiani L2; dazio botteghe e relativo malcontento addebitati a L2 anziche L3, con regressione riprodotta prima del fix. Fondazione: cinque scenari superati isolatamente con Node 22, ma timing intermittente oltre 100 ms nella suite anche su Node 22; verifica Actions ancora necessaria. Nessuna soglia allentata. Suite completa e Actions da completare prima del merge. Nessuna nuova funzione demografica, giudiziaria o archetipo edilizio.

## 2026-11-13 - Verifica CI PR #206

Corretta asserzione livestock obsoleta dopo SOC-CLASS-02. Test comportamentali su selettore agricolo reale, riserve cave, esclusione allevatori e conservazione della vocazione su 400 case migrate superati. Suite completa e CI da completare prima del merge. Nessuna modifica runtime o bilanciamento; ROADMAP e DECISIONS invariate. Demografia, 12 archetipi e funzioni giudiziarie fuori scope.

## 2026-11-12 — SOC-CLASS-02 · Nuove classi sociali L1–L4

**IMPLEMENTATO SU BRANCH PR #206, NON MERGE.** [Contratto](../CIVIL-CLASS-MIGRATION.md), decisione D-SOC-CLASS-261112.

- [x] Ceti nuovi e conversione una tantum di residenti, economie e salvataggi local/cloud, con identità, numeri e monete conservati.
- [x] Fusione del lavoro agricolo/estrattivo L1, vecchie botteghe L3 → artigiani L2, mercanti/scrivani/magistrati/amministratori L3 come ruoli e routine; proprietà private L4.
- [x] Lealtà L4 come dato distinto da felicità L1–L3; nessun trigger militare.
- [x] Regressione dedicata e prima bonifica fixture legacy; CI da validare.
- [ ] Famiglie migranti reali, soddisfazione per ceto e L4 lealtà attiva.
- [ ] Cambio di proprietario/ceto come ricostruzione completa del template con trasferimento/sostituzione abitanti.
- [ ] Template 12 combinazioni, richiesta e densità lotti D1–D3, UI L2 artigiani e lavoro effettivo L3.
- [ ] Approvazione partizione monetaria 25%/75% e collaudi browser, salvataggi reali, CI verde.


## 2026-11-12 — CIV-EVT-01 · Effetti sociali degli eventi

**SKELETON PREVIEW SULLA BRANCH DELLA PR #206; NESSUN TICK ATTIVO.** Contratto: [CIVIC-EVENT-EFFECTS-SKELETON](../CIVIC-EVENT-EFFECTS-SKELETON.md).

- [x] Catalogo iniziale di otto eventi che riusa allestimenti `feast/joust/tourney/circus/theatre`, senza duplicarne il motore.
- [x] Modificatori diversi di felicità L1–L3 e lealtà L4; influenza temporanea sul prestigio e proiezione non invasiva delle heatmap.
- [x] QA dedicata scritta e agganciata alla suite urbana (esito Node/CI da verificare).
- [ ] Adattare la UI degli eventi per distinguere gli allestimenti `feast` con `civicKind` e registrare partecipanti reali.
- [ ] Collegare costi alla fonte economica canonica, felicità/lealtà alla popolazione per insediamento, e la durata al calendario.
- [ ] Implementare immigrazione ed emigrazione L2–L3; L1 servi senza emigrazione, L4 lealtà senza ribellioni armate.
- [ ] Bilanciare costi, modificatori, frequenza, raggio, prerequisiti; verificare QA Node, browser e CI.


## 2026-11-12 — URB-HEAT-01 · Urbanistica a quattro heatmap

**FASE 0 — SOLO SKELETON SU BRANCH, NON MERGE.** Contratto: [URBAN-HEATMAP-SKELETON](../URBAN-HEATMAP-SKELETON.md); decisione [D-URB-HEAT-261112](DECISIONS.md).

- [x] API indipendente dal Builder con griglia deterministica: domanda L1–L4, prestigio, sicurezza e criminalità (7 canali, 4 sistemi).
- [x] Sorgenti locali positive/negative, aree protette poligonali, interpolazione e lettura del lotto senza modificarlo.
- [x] QA del modulo scritta e agganciata a `qa/urban-regression.cjs`; **PASS/FAIL da verificare in CI**.
- [ ] Adapter da strutture, posti di lavoro e percorsi, mura/accessi, guardie e fonte autorevole Crime.
- [ ] Domanda effettiva dei quattro ceti calcolata da famiglie in cerca e disponibilità abitativa.
- [ ] D1–D3 sul lotto con capienza, multi-edificio/sopraelevazione e soglie anti-oscillazione.
- [ ] Prestigio dell'edificio e ricostruzione completa del template al cambio ceto/proprietario.
- [ ] Migrazione dei ceti L1–L4, L3+ e dei sistemi lavoro/economia/popolanI/salvataggi.
- [ ] Quattro overlay debug nel Builder e regressioni browser/salvataggio.


## 2026-11-13 — GILDA-01 · La Gilda: produttività delle botteghe L3

**SPECIFICA APPROVATA. FASE 1 IMPLEMENTATA SU BRANCH `feature/gilda-fase1`, NON MERGE; fase 2 aperta (richiede SCOL-01 fase 3).** La fase 1 comprende il modulo `src/settlement-guild.js` (`ConquerGuild`), il bonus in `ConquerCommerce.daily`, la Gilda unica per villaggio, la scheda Gilda e la riga nel Profilo; dettagli in [STATUS](STATUS.md). Intervista con il product owner del 11–13/11/2026 (sessione «Gilda»). Decisione [D-GILDA-261113](DECISIONS.md). Base verificata: `main` e93b22b5. La Gilda **assorbe la Casa delle Corporazioni**: nessun edificio separato. Usa le ricette di [ECO-FIL-01](BACKLOG.md) e il contratto dei ruoli istruiti [D-SCOL-261112](DECISIONS.md); non tocca imposte né decreti di [FISCO-01](BACKLOG.md).

**Stato live su `main` (verificato nel codice)**
- `guild` è un civico legato a un pozzo (`WELL_CIVIC_TYPES` in `settlement-civic-annexes.js`, uno per tipo e per pozzo entro 9U), livelli L1–L3, costo 180 oro · 110 pietra · 120 legno, 6 giorni di cantiere (`settlement-core.js`). Modelli, cantiere, crollo, incendio (L1–L2 a graticcio) e cutaway esistono. Il cutaway (`settlement-civic3d.js`, `INTERIOR.guild1–3`) ha 2/2/3 scrittoi, banco, casse e pezze di stoffa.
- **Nessun effetto di gioco.** Le botteghe L3 (`settlement-commerce.js`) producono `SHOP_OUTPUT_PER_DAY = 1` nei giorni feriali e vendono il sabato ai borsellini delle famiglie; gli incassi vanno a `wallet.L3`.

**1. Ruolo**
- **Solo produttività.** La Gilda non fissa prezzi né qualità, non crea monopoli o quote di mestiere, non gestisce apprendisti: queste voci sono escluse.
- **Una sola Gilda per villaggio.** Il Builder rifiuta una seconda Gilda. Nei salvataggi che ne hanno più di una conta solo quella di livello più alto (a pari livello la più antica, id minore); le altre restano edifici senza effetto.
- **Raggio: tutto il villaggio.** Il bonus vale per ogni bottega L3 completata, senza distanza dal pozzo della Gilda.

**2. Bonus per livello**
| Livello Gilda | Bonus massimo | Posti funzionari |
| --- | --- | --- |
| L1 | +25% | 1 |
| L2 | +50% | 2 |
| L3 | +100% | 3 |
- **Bonus effettivo = bonus massimo × resa funzionari**, con resa = `ConquerEducated.coverage('guild.official').yield` (`minYield` 0). Esempio: Gilda L3 con 2 funzionari su 3 → +67%; senza funzionari → nessun bonus.
- **Il bonus moltiplica produzione e consumo di materie** (ricette ECO-FIL-01): una bottega produce `1 × (1 + bonus)` unità al giorno feriale e consuma la ricetta in proporzione. Senza materie non produce di più; con scorta parziale produce in proporzione. Le frazioni si accumulano come oggi le scorte di bottega.
- **Botteghe interessate:** fabbro, orafo, vasaio, tessitore, sarto, pellettiere, casaro, affumicatore, falegname (le botteghe L3 di ECO-FIL-01). **Escluse:** officina del castello (è del signore) e birraio della taverna (servizio, non bottega).
- Più offerta abbassa i prezzi con il ritardo di una settimana già nel mercato (`recordMarketWeek`): è un effetto voluto, non compensato.

**3. Funzionari della Gilda (ruolo istruito)**
- Descrittore registrato nel contratto D-SCOL-261112: `{id:'guild.official', branch:'lay', label:'Funzionario della Gilda', owner:'GILDA-01', seats: livello della Gilda attiva (0 senza Gilda completata), minYield:0, payer:'guild'}`.
- Salario standard del contratto: mensile, 2 × `wage.L3` × `wageMul` (cursore dei laici di SCOL-01).
- **`payer:'guild'` è un pagatore nuovo** (modifica a D-SCOL-261112, come `church` per CHIESA-01): addebita la Cassa della Gilda (§4).

**4. Cassa e quota sulle vendite**
- **Cassa della Gilda:** un solo numero, `State.economy.guild.gold`, trattato come un borsellino in più. Nessun libro contabile, prezzo o felicità propri: **non è un secondo ledger**. Il signore non la tocca.
- **Quota sulle vendite delle botteghe L3**, trattenuta il sabato su ogni vendita di Beni L3 e armi delle botteghe, **dopo** tassa sulle vendite e dazio di FISCO-01, su ciò che resta all'artigiano, e versata nella Cassa. Le vendite di servizi e dell'officina del castello non pagano quota.
- **Pareggio automatico:** a inizio mese l'aliquota si ricalcola come `(salari dei funzionari del mese − saldo della Cassa) / vendite delle botteghe del mese precedente`, tra 0 e un **tetto del 15%**. Senza vendite nel mese precedente (Gilda appena aperta) vale il tetto. Il giocatore non ha un cursore.
- **Pagamento a fine mese:** la Cassa paga quanti funzionari può, per intero. Gli altri non sono pagati e **per quel mese non coprono il ruolo** (stessa regola dei chierici di CHIESA-01): la resa, e quindi il bonus, scende. Il resto della Cassa passa al mese dopo e riduce l'aliquota successiva.
- La quota è una contribuzione privata della corporazione, **non un'imposta**: l'Erario non la regola e non entra nell'efficienza di riscossione. Nessun effetto proprio sulla felicità L3.

**5. Stanze e annessi**
- **Nessun annesso e nessun modello nuovo.** Le stanze esistenti del cutaway ricevono un nome per livello: banco dei funzionari (L1), archivio dei marchi (L2), sala dei maestri (L3). Gli scrittoi del cutaway (2/2/3) mostrano i funzionari coperti. L'effetto dipende solo dal livello.

**6. Legame con Municipio ed Erario**
- **Nessun legame.** Nessun decreto nuovo, nessuna esenzione, imposte invariate. L'Erario mostra la quota della Gilda in sola lettura accanto al dazio, per chiarezza.

**7. Interfaccia**
- Scheda **«Gilda»** nell'ispettore: livello, bonus massimo ed effettivo, funzionari coperti/posti, aliquota del mese e sua causa, Cassa, vendite e quota del mese, botteghe ferme «senza materie».
- Riga «Gilda: bonus · funzionari» nel Profilo › Generale. Avviso nel Centro di controllo quando un funzionario non è pagato o il ruolo è scoperto (avviso «scoperto» già previsto da SCOL-01).

**8. Persistenza** (dentro `State.economy`, già salvato in locale e su cloud)
- Blocco `guild`: `gold`, `rate` con la causa, `month` (vendite, quota incassata, salari pagati e non pagati, azzerati a ogni mese) e `lastMonth`.
- **Migrazione lazy** in `state()`: il blocco nasce con `gold 0` e `rate 0` se manca. `economy.version` non cambia, quindi nessun reset.

**Regole transitorie**
- Finché SCOL-01 fase 3 non porta `registerRole`/`coverage`, la resa vale 1 con Gilda completata e la quota resta a 0 (nessun salario da pagare), come per esattori (FISCO-01) e culto (CHIESA-01).
- Finché ECO-FIL-01 fase 2 non introduce il consumo di materie, il bonus moltiplica solo la produzione.

**Dipendenze:** SCOL-01 fase 3 (registro dei ruoli, `coverage`, salari) con l'estensione `payer:'guild'`; ECO-FIL-01 fase 2 (ricette e consumo); FISCO-01 fase B per l'ordine di trattenuta dopo il dazio.

**Valori provvisori da bilanciare:** bonus +25/+50/+100%, posti 1/2/3, tetto della quota 15%.

**Fasi di implementazione proposte (una PR ciascuna, solo dopo conferma):**
1. Gilda attiva unica (regola di collocamento e scelta nei salvataggi), bonus per livello in `ConquerCommerce.daily` con resa transitoria 1, scheda Gilda e riga nel Profilo. Regressione dedicata `qa/guild-regression.cjs`. **Fatta su branch `feature/gilda-fase1`** (il nome della stanza per livello compare già nell'intestazione della scheda).
2. Ruolo `guild.official` con `payer:'guild'`, blocco `guild`, Cassa, quota del sabato in `sellGoods` dopo il dazio, pareggio mensile, pagamento e mancanze, avvisi, riga in sola lettura nell'Erario, nomi delle stanze nel cutaway. Richiede SCOL-01 fase 3.

**Fuori da questa specifica:** monopoli, quote di mestiere, qualità e prezzi fissati dalla Gilda, apprendisti e promozioni, annessi (Magazzino, Scuola d'arte), esenzioni o privilegi per decreto, effetti sulle botteghe dell'officina del castello.

## 2026-11-13 — SCRIPT-01 · Scriptorium: la scuola degli Scolarizzati

**SPECIFICA APPROVATA, NESSUN CODICE.** Intervista con il product owner del 13/11/2026 (sessione «Scriptorium»). Decisione [D-SCRIPT-261113](DECISIONS.md). Base verificata: `main` e93b22b5 (SCOL-01 fase 1 #208, CHIESA-01 fase 1 #205, ARTE grafica #195).

**Confine.** Lo Scriptorium è **la scuola degli Scolarizzati** e non ridefinisce la classe. Da [SCOL-01](#2026-11-12--scol-01--scolarizzati-sottoclasse-istruita-di-l3l4) restano invariati: selettore Laico/Clericale, 4 allievi, corso di 1 anno, retta 20 oro, iscrizione automatica di lavoratori L3 poi L4, perdita degli allievi se lo Scriptorium cade. Da [CHIESA-01](#2026-11-12--chiesa-01--la-chiesa-come-entità-autonoma) restano invariati: in modo Clericale la retta la paga la Cassa, il ruolo `church.scriptoriumMaster` e il Monastero come seconda origine dei chierici. Questa specifica aggiunge solo quanto segue.

**Stato live su `main`:** l'annesso `scriptorium` (Chiesa L2, 2,5×2U, uno per chiesa) ha il modello Blender esterno (`a_scriptorium` in `tools/blender/build_civic.py`), nessun effetto, nessun interno in sezione. `ConquerEducated` (#208) gestisce dati, tetto e ingaggio; corsi e ruoli sono le fasi 2–3 di SCOL-01, non ancora implementate.

**1. Maestro**
- Ogni Scriptorium ha **1 posto da maestro** del ramo del suo selettore:
  - modo Clericale: `church.scriptoriumMaster` (già in D-CHIESA-261112, `payer:'church'`);
  - modo Laico, **nuovo ruolo** `scriptorium.master`: `{branch:'lay', owner:'scriptorium', seats: 1 per Scriptorium Laico completato, minYield: 0, payer:'castle'}`.
- **Senza maestro lo Scriptorium si ferma:** non iscrive nuovi allievi e gli allievi in corso restano sospesi. Il giorno di fine del corso si sposta in avanti di un giorno per ogni giorno senza maestro; nessun allievo si perde e nessuna retta torna. Con il maestro il corso riprende da dove era.
- Il maestro è un ruolo come gli altri: si assegna dalla scheda «L3 · Istruiti» e ha salario mensile secondo SCOL-01 §5.

**2. Il primo chierico: ingaggio con scelta del ramo** (modifica a D-SCOL-261112 §6)
- Il pulsante «Ingaggia scolarizzato» chiede il **ramo**:
  - laico: invariato, 40 oro dal castello, arrivo in 14 giorni;
  - **chierico**: mandato dal vescovo, **60 oro** dal castello, arrivo in 14 giorni.
- Stessa regola dei posti: all'arrivo serve un posto libero nel tetto, altrimenti l'oro torna al castello. Senza questa origine uno Scriptorium Clericale non potrebbe mai partire senza Monastero.

**3. Prestigio**
- **+1 Prestigio per ogni Scriptorium completato e in piedi**, di qualunque modo, anche fermo senza maestro. Si somma in `ConquerSiege.prestige()` con una voce `scriptorium` in `by`, leggendo gli annessi civici (stesso filtro dell'orto di corte: completato, in piedi, chiesa madre viva). Oggi nessun sistema legge il Prestigio: il punto vale quando lo leggerà qualcuno.

**4. Codici miniati (opere ARTE)**
- Nuovo archetipo ARTE **«codice miniato»**: un libro aperto su leggio, con forma fissa e colori scelti alla commissione (D-ART-COLORS-261109). Si colloca negli slot delle stanze come le altre opere ed è un bene unico e persistente (ART-251105-01…05).
- **Solo in uno Scriptorium Clericale con il maestro presente.** Lo realizza il maestro chierico: non servono artisti ARTE.
- Commissione: oro dal castello e tempo di lavoro. Valori provvisori: **80 oro, 60 giorni**. Uno per volta per Scriptorium.
- **La scuola continua** mentre il maestro lavora al codice.
- Se il maestro manca, il lavoro si sospende come il corso. Se lo Scriptorium cade o passa a Laico, la commissione si annulla e l'oro non torna.

**5. Interno in sezione (ultima fase)**
- Cutaway dello Scriptorium come quelli di Chiesa, Locanda, Municipio e Gilda (tabella `INTERIOR` di `settlement-civic3d.js`, `cutawayActive`):
  - arredi: scrittoi, leggii, scaffali di codici, camino;
  - figure: il maestro, se presente, e gli allievi in corso (fino a 4);
  - il codice in lavorazione sul leggio quando c'è una commissione.
- Lo stato si legge a colpo d'occhio: scuola attiva, ferma senza maestro, vuota.
- Arredi e archetipo «codice miniato» entrano nell'Asset Lab con audit e baseline nella stessa PR (AGENTS.md).

**6. Interfaccia**
- Ispettore dello Scriptorium (si aggiunge a quanto previsto da SCOL-01 §9): stato del maestro (presente / scoperto: «scuola ferma»), giorni di sospensione accumulati, codice in lavorazione e giorni mancanti.
- Scheda Istruiti: scelta del ramo nell'ingaggio, con il costo di ciascuno.

**Fuori da questa specifica**
- **Scrivani della diplomazia:** il ruolo resta senza proprietario fino a una sessione Diplomazia.
- Copie e libri come merce L3, pergamena e filiera delle pelli.
- Felicità o altri effetti culturali dello Scriptorium.
- Codici realizzati dai monaci del Monastero o da artisti laici.

**Dipendenze:** SCOL-01 fase 2 (corsi) e fase 3 (registro dei ruoli, scheda Istruiti); CHIESA-01 fase 2 (Cassa che paga il maestro chierico e le rette clericali); ARTE ART-251105-03 (interfaccia di commissione in gioco) per i codici miniati.

**Valori provvisori da bilanciare:** ingaggio del chierico 60 oro; codice miniato 80 oro e 60 giorni; +1 Prestigio.

**Fasi di implementazione proposte (una PR ciascuna, solo dopo conferma):**
1. Maestro: ruolo `scriptorium.master`, sospensione dei corsi senza maestro, avviso nell'ispettore. Insieme a SCOL-01 fase 2–3 o subito dopo.
2. Ingaggio con scelta del ramo (chierico 60 oro), nel motore `ConquerEducated`.
3. Prestigio +1 per Scriptorium.
4. Codici miniati: archetipo ARTE, commissione nello Scriptorium Clericale, Lab e audit. Dopo ART-251105-03.
5. Interno in sezione con arredi e figure, Lab e audit.

## 2026-11-12 — SCOL-01 · Scolarizzati, sottoclasse istruita di L3/L4

**SPECIFICA APPROVATA. FASE 1 IMPLEMENTATA SU BRANCH `feature/scol-01-fase1`, NON MERGE; fasi 2–4 aperte.** La fase 1 comprende `src/settlement-educated.js` (`ConquerEducated`): contatori, tetto, eccedenza senza alloggio, ingaggio, salvataggio, sotto-righe nei pannelli e scheda «L3 · Istruiti». Dettagli e prove in [STATUS](STATUS.md). Intervista con il product owner del 12/11/2026 (sessione dedicata, nata dalla sessione Gilda). Contratto per le altre sessioni: [D-SCOL-261112](DECISIONS.md). Base verificata: `main` 431af30d. Gilda, Scriptorium, FISCO-01 (esattori, giudici), CRIME (tribunale), ARTE (artisti), diplomazia (scrivani) e la futura sessione Chiesa (chierici) **non definiscono la classe**: registrano i loro ruoli in questo contratto.

**Stato live su `main` (verificato nel codice)**
- La classe sociale coincide con il livello della casa: `ConquerEconomy.population()` somma `livello × 3` abitanti per casa completata e non viene salvato. Non esistono cittadini individuali né promozioni automatiche; si cambia classe solo con l'upgrade manuale della casa.
- I lavoratori disponibili sono `floor(L2/3)`, `floor(L3/3)` e `L4` (`laborAllocation`). Oggi solo `KIND.workshop` consuma lavoratori L3; botteghe e servizi L3 sono legati alla casa.
- Borsellini `wallet.L1–L4`, felicità per classe (mossa solo dal cibo, dalle razioni e dall'infermeria), `wage = {L1:1, L2:2, L3:3}` al mese, ricalcolato ogni anno con il benessere. Il ciclo `monthly` non paga mai salari a classi > 2.
- Unico precedente di sottoclasse: i **soldati** (`State.siege.soldiers`), un contatore sottratto ai lavoratori L1, pagato nel `wallet.L1`, senza un secondo ledger.
- Nessuna immigrazione: la popolazione cresce solo con le case L1 automatiche (`processVillageGrowth`).
- Lo Scriptorium è un annesso della Chiesa L2 senza effetti (`settlement-civic-annexes.js`). I gestori di Chiesa e Locanda (`SERVICE_KINDS`, `assignService`) si assegnano solo nei test; non hanno reddito né effetti. Giudici e cancelliere del tribunale sono figure decorative (`ConquerCourtPeople`).

**1. Definizione**
- Gli **Scolarizzati** sono abitanti istruiti delle case L3 e L4, rappresentati da **contatori** come i soldati, non da una quinta classe. Usano il borsellino e la felicità della classe della loro casa: **nessun secondo ledger**.
- **Due rami:** **laici** e **chierici**. Il ramo si cambia solo con un nuovo corso nello Scriptorium del ramo opposto.
- **Tetto:** `posti = floor(abitanti L3 / 3) + floor(abitanti L4 / 3)`, cioè 3 posti per casa L3 (9 abitanti) e 4 per casa L4 (12 abitanti). Scolarizzati e allievi in corso insieme non superano il tetto. Ogni scolarizzato appartiene a L3 o a L4: le nuove entrate occupano prima i posti L3, poi quelli L4.
- Uno scolarizzato **con un ruolo** esce dai lavoratori della sua classe (come i soldati da L1). Uno **senza ruolo** lavora come un L3 comune.

**2. Origini**
| Origine | Regola | Valori provvisori |
| --- | --- | --- |
| **Scriptorium** | Ogni Scriptorium ha un **selettore Laico / Clericale** e forma solo il ramo scelto, mai i due insieme. Il selettore si cambia dopo la costruzione: vale dalle iscrizioni successive, e gli allievi in corso finiscono nel ramo vecchio. **Iscrizione automatica**: quando ci sono posti liberi nel corso e nel tetto, iscrive un lavoratore L3 (poi L4) se il borsellino della sua classe può pagare la retta; senza fondi non iscrive. L'allievo non lavora per tutta la durata del corso. Più Scriptorium per villaggio sono ammessi (oggi è un annesso per chiesa). | 4 allievi per Scriptorium, corso di **1 anno di gioco**, retta 20 oro per allievo |
| **Immigrazione** (mercato del lavoro, §5) | Controllo mensile; arrivano solo laici. Condizioni: felicità L3 ≥ 60 (≥ 50 se il salario è ≥ 150%), almeno una **locanda con gestore**, posti liberi nel tetto. Arrivi = `min(posti liberi, floor(base × moltiplicatore salario))`, con base 1, o 2 se la felicità L3 è ≥ 80. | — |
| **Ingaggio del signore** | Pulsante «Ingaggia scolarizzato» nella scheda Istruiti: si pagano subito dal castello 40 oro e il laico **arriva dopo 2 settimane** (corriere). All'arrivo serve un posto libero, altrimenti l'oro torna al castello. Più ingaggi possono essere in viaggio insieme. | 40 oro, 14 giorni |
- Le nuove partite e i vecchi salvataggi partono con **0 scolarizzati**.

**3. Ruoli**
| Ruolo | Ramo | Proprietario (posti, effetti) | Chi paga |
| --- | --- | --- | --- |
| Chierico: gestore della Chiesa (`SERVICE_KINDS.church`) ed eventuale personale dello Scriptorium | chierici | Sessione **Chiesa** (da aprire), Scriptorium | La Chiesa. Finché la sessione Chiesa non decide, il castello paga per conto della Chiesa |
| Esattore (circa 1 ogni 40 abitanti; Municipio e Bargello) | laici | FISCO-01 (#197) | Castello |
| Giudice (tribunale del Municipio L2; bassa giustizia del Balivo) | laici | FISCO-01 / CRIME | Castello |
| Funzionario della Gilda (`guild.official`, posti 1/2/3 per livello) | laici | GILDA-01 | Cassa della Gilda, alimentata da una quota sulle vendite delle botteghe (`payer:'guild'`, D-GILDA-261113) |
| Artista | laici | ARTE (#195) | A commissione (ARTE), nessun salario mensile |
| Scrivano della diplomazia | laici | Diplomazia (cavalieri, corrieri), da assegnare | Castello |
- Il **gestore della Locanda resta un L3 comune**, non uno scolarizzato.
- Le sessioni proprietarie fissano il numero di posti e l'effetto del ruolo. Questa specifica fissa solo la classe, i rami, l'allocazione, i salari e la regola delle mancanze.

**4. Allocazione e mancanze**
- Nuova scheda **«L3 · Istruiti»** nel Job Manager, accanto a L1 e L2, con due liste (laici, chierici). Ogni ruolo ha priorità, minimo e AUTO, con lo stesso contratto di `l1Jobs` / `l2Jobs`: prima i minimi in ordine di priorità, poi l'eccedenza ai ruoli AUTO. Le assegnazioni si ricalcolano ogni giorno e non si salvano; si salvano solo le politiche.
- **Resa proporzionale con soglia:** ogni ruolo rende `max(resaMinima, coperti / posti)`. La resa minima la sceglie il proprietario (es. FISCO: riscossione al 30% senza esattori).
- Un ruolo con 0 coperti è **«scoperto»**: avviso nel Centro di controllo e nell'ispettore dell'edificio.

**5. Salari e mercato del lavoro**
- Salario mensile di default = **2 × `wage.L3`** (oggi 6 oro), versato al borsellino della classe dello scolarizzato (L3 o L4). Lo paga chi impiega (tabella §3). Chi non ha un ruolo non riceve salario.
- **Cursore del salario dei laici** nella scheda Istruiti, dal **50% al 200%** del default. Il salario dei chierici lo deciderà la sessione Chiesa (fino ad allora resta al 100%).
- Il cursore agisce sulla regola mensile dell'immigrazione (§2) e sulle partenze:
  - con un moltiplicatore **< 0,8** se ne va 1 laico al mese, anche se ha un ruolo (prima quelli senza ruolo);
  - con la felicità L3 **< 40** se ne va 1 laico in più.
- «Cervelli attratti da altri stati» e «emigrati verso altri stati» sono un **aggancio per la diplomazia**: in questa fase non si simulano regni stranieri.

**6. Felicità**
- Nessun bisogno nuovo di merci.
- **Disoccupazione istruita**, controllata il sabato: se più del 25% degli scolarizzati è senza ruolo, la felicità L3 perde 0,5. Se tutti hanno un ruolo, guadagna 0,2.

**7. Perdita delle case**
- Se il tetto scende (incendio, demolizione o retrocessione di case L3/L4), l'eccedenza diventa **«senza alloggio»** per 4 settimane, senza ruolo né salario. Se nel frattempo si libera un posto rientra, altrimenti emigra: prima i laici senza ruolo, poi gli altri.
- Gli allievi in corso non si perdono per mancanza di case. Se si perde lo Scriptorium, si perdono i suoi allievi, e le rette non vengono restituite.

**8. Persistenza** (dentro `State.economy`, già salvato in locale e su cloud)
- Blocco `educated`:
  - `lay` e `clergy`, ciascuno come `{L3, L4}`;
  - `homeless` (eccedenza con il giorno di inizio);
  - `courses[scriptoriumId] = {mode, students:[{cls, branch, endDay}]}`;
  - `hires` (ingaggi in viaggio, con giorno di arrivo e oro pagato);
  - `wageMul`;
  - `roles` (ordine e impostazioni come `l1Jobs`);
  - ultimo controllo mensile.
- **Migrazione lazy** in `state()`: il blocco nasce a zero se manca. `economy.version` non cambia, quindi nessun reset.

**9. Interfaccia**
- Sotto-riga «di cui scolarizzati N (laici / chierici, con ruolo / liberi / in formazione / senza alloggio)» sotto L3 e L4: nel Profilo (Generale, Persone, Job Manager), nel tooltip della popolazione della shell e nella serie settimanale `panelHistory`.
- Ispettore dello Scriptorium: selettore Laico/Clericale, allievi e mesi mancanti.
- Scheda Istruiti: ruoli, coperti/posti, cursore del salario, ingaggio, arrivi e partenze del mese.

**Dipendenze introdotte:** l'immigrazione richiede l'**assegnazione automatica dei gestori** di Chiesa e Locanda (oggi solo nei test). Il gestore della Chiesa diventa un chierico, quello della Locanda resta un L3 comune.

**Valori provvisori da bilanciare:** corso (4 allievi, 1 anno), retta 20, ingaggio 40 oro e 14 giorni, salario 2 × `wage.L3`, intervallo del cursore 50–200%, soglie di felicità 40/50/60/80, ±0,5/0,2 di felicità, 4 settimane senza alloggio.

**Fasi di implementazione proposte (una PR ciascuna, solo dopo conferma):**
1. Modello dati, tetto, salvataggio e migrazione, eccedenza senza alloggio, sotto-righe nei pannelli, ingaggio. **Fatta su branch `feature/scol-01-fase1`.**
2. Scriptorium: selettore, corsi, retta e iscrizione automatica.
3. Registro dei ruoli, scheda Istruiti (priorità, minimo, AUTO), resa e avvisi, salari, felicità. Primo ruolo: gestore della Chiesa, con assegnazione automatica dei gestori di Chiesa e Locanda.
4. Mercato del lavoro: immigrazione ed emigrazione mensili e cursore del salario.
I ruoli di Gilda, FISCO, CRIME, ARTE e diplomazia entrano con le PR delle rispettive sessioni.

**Fuori da questa specifica:** la Chiesa come entità autonoma (tesoro, offerte, decima ecclesiastica, gerarchia, salario dei chierici), che va in una sessione dedicata; i regni stranieri che attirano o cedono scolarizzati; merci come pergamena o libri; specializzazioni oltre i due rami; promozione delle case per istruzione.

## 2026-11-10 — FISCO-01 · Municipio, Erario, Bargello e Palazzo del Balivo

Specifica di progetto concordata con l'utente il 09–10/11/2026. Ordine deciso dall'utente: **prima i modelli, poi le funzioni**. Decisione D-FISCO-261110.

- **Fase A — modelli: IMPLEMENTATO SU BRANCH `feature/bargello-balivo`, NON MERGE.** Bargello L1–L2 (casa a graticcio o in pietra con torretta d'angolo, galleria di vedetta o merli, campanella, banco degli esattori, finestra della cella) e Palazzo del Balivo L1–L2 (magazzino della decima, scala esterna coperta o in pietra con loggia) in `tools/blender/build_civic.py`; voci del Builder, collocamento (pozzo di quartiere / contado), cantiere, crollo, incendio L1, cutaway per piani (sala delle guardie ed esattoria; magazzino della decima e sala della bassa giustizia), Asset Lab e Codex. **Nessun effetto di gioco.**
  - **APERTO (fase A):** campanella del Bargello nella rete delle campane d'allarme (`ConquerAlarmBells`); figure di esattori e guardie nel cutaway; stato «cutaway» dei civici nel Lab (assente per tutti i civici); costi e tempi da bilanciare (proposta 140 oro/90 pietra/60 legno, 5 giorni; Balivo 170/120/80, 6 giorni).
- **Fase B — funzioni: IMPLEMENTATO SULLO STESSO BRANCH (12/11/2026), NON MERGE.** Nuovo modulo `src/settlement-treasury.js` (`ConquerTreasury`), scheda **ERARIO** nel Profilo, regressione `qa/treasury-regression.cjs` (18 controlli). Fatto: quattro imposte nuove con riscossione il sabato dopo il mercato; efficienza per centro, quartiere (Bargello) e contado (Balivo, raggio 30U); sala delle guardie +5%; sospensione in allarme o assedio; sette decreti; leva straordinaria che tiene all'armeria una quota fissa, scelta per seme, degli uomini adulti delle case L1/L2; il cursore `levy` è rimosso. Lo stato vive in `State.economy.treasury`, quindi si salva con l'economia.
  - **APERTO (fase B):**
    - Il pedaggio scatta solo in `ConquerCommerce.confirmArrival` sugli arrivi `external`. Oggi nessun sistema chiama quella funzione, quindi il pedaggio rende 0 finché non arrivano carovane forestiere.
    - CRIME (C-01) non è caricato nel gioco: Coprifuoco e Amnistia agiscono solo sulla felicità. L'amnistia chiama `ConquerCrime.amnesty` se esiste. Le guardie del Bargello e della sala delle guardie non alimentano ancora l'ordine pubblico.
    - Bassa giustizia del Balivo: ruolo `fisco.judge` registrato, nessun effetto finché la proposta Giustizia non è confermata.
    - Gli uomini in leva restano nei turni di lavoro L1/L2 e non entrano ancora nella riserva unica (MIL-RES-01).
    - Esattori e giudici: i ruoli si registrano con `ConquerEducated.registerRole` quando il motore Scolarizzati esiste. Fino ad allora ogni posto conta come coperto (resa 1).
    - Numeri provvisori, da bilanciare: aliquote massime, malumore (−1 a settimana all'aliquota massima), costi e durate dei decreti, tetti di Bargello (65/80%) e Balivo (60/75%), resa dei quartieri senza Bargello (×0,6) e del contado senza Balivo (×0,5).
- **Fase B — specifica (concordata):**
  - **Erario:** nuova scheda di primo livello nel Profilo, accanto a Job Manager e Trade. Un cursore per imposta con anteprima di gettito e felicità per classe. Le aliquote si impostano sempre, anche senza Municipio.
  - **Imposte:** tassa sulle vendite (esistente, globale), testatico L1–L2 settimanale, dazio sugli incassi delle botteghe L3, pedaggio su convogli e carovane in entrata, decima in natura su campi e produttori L4. Ognuna toglie felicità solo alla classe che la paga.
  - **Il Municipio non fa né gestisce le tasse: ne fissa l'efficienza di riscossione.** Incassato = dovuto × efficienza; il resto è evasione persa. Tetto per livello del Municipio del centro L1 60% · L2 75% · L3 85% (massimo assoluto 95%). Esattori (~40 abitanti ciascuno) dalla sala del consiglio — **personale istruito: classe, formazione e salari di esattori e giudici vengono dal contratto «Scolarizzati» (abitanti L3+ istruiti, sessione dedicata, D-… in DECISIONS), non da FISCO-01**; senza esattori 30%. Guardia cittadina +5%, felicità bassa fino a −20%, assedio o allarme sospendono la riscossione.
  - **Bargello (edificio nuovo con torretta, uno per pozzo, solo nei quartieri):** esattori e guardie cittadine del quartiere (L1 2+2, L2 4+4 e cella di sicurezza). Senza Municipio del centro non riscuote. I quartieri lontani senza Bargello rendono meno.
  - **Sala delle guardie del Municipio:** comando delle guardie cittadine (ordine pubblico e arresti per CRIME), +5% nel centro e bonus di coordinamento a tutti i Bargelli. Le guardie cittadine sono civili pagati, distinte dai soldati della Caserma (MIL-RES-01, #193).
  - **Palazzo del Balivo (a sé stante, non legato a un pozzo, nel contado):** decima su campi e produttori fuori dai quartieri, bassa giustizia rurale (le cause gravi al tribunale del Municipio), ordine sulle strade fuori città. Non è la residenza del signore.
  - **Decreti dalla sala del consiglio**, a durata e da rinnovare: Festa patronale (L1), Coprifuoco (L1), Elemosina (L1), Calmiere del pane (L2), Amnistia (L2), Bando di fiera (L3), **Leva straordinaria** (L2, o L1 in assedio/allarme): tiene mobilitata la milizia esistente (armeria → miliziano, `recruitArmory`) anche senza allarme per 2–4 settimane, 10–30% degli uomini L1/L2, entra nella riserva unica, sostituisce il cursore `levy` oggi inattivo; ripetuta entro 8 settimane pesa il doppio sulla felicità.
  - **Giustizia — PROPOSTA, da confermare:** CRIME resta l'unica fonte di criminalità/ordine/tensione (C-01, nessun secondo ledger); tribunale L2 con cursore di severità (multa, gogna, prigione, patibolo), multe nel tesoro; senza tribunale i fermati restano in cella fino a capienza.
- **Fuori scope / idee a parte:** appartamento del signore in visita nel mastio o in una torre; il Palazzo del Balivo non assorbe il Bargello.
- **Osservazioni sullo stato attuale (non corrette qui):** il cambio di livello del Municipio è gratuito e istantaneo; gli annessi (orto di corte) sono gratuiti e istantanei; i posti `watchmen`/`prisoners` sono calcolati ma nessun sistema li legge.


## 2026-11-12 — CHIESA-01 · La Chiesa come entità autonoma

**SPECIFICA APPROVATA. Fase 1 (Cassa, offerte, lasciti, dono, scheda) IMPLEMENTATA SU BRANCH `feature/chiesa-fase1`, NON MERGE; fasi 2–3 aperte.** Intervista con il product owner del 12/11/2026 (sessione «Chiesa», nata dalla sessione Scolarizzati).
- **Fase 1, cosa c'è:** modulo `src/settlement-church.js` (`ConquerChurch`) con blocco `State.economy.church` a migrazione lazy, offerte domenicali, lasciti a fine anno, dono 10/50/100 dal castello con +1 di Favore ogni 10 oro e registro delle cause. Scheda «Chiesa» nell'ispettore (classico e UI v2), riquadro «Chiesa: cassa · favore» nel Profilo › Generale. Agganci in `ConquerEconomy.tick`: domenica (offerte), fine anno (lasciti, contati nel mese che chiude), fine mese (chiusura del mese). Regressione `qa/church-regression.cjs` nel workflow Economy flows.
- **Regola transitoria:** finché SCOL-01 non porta `ConquerEducated.coverage('church.priest')`, una chiesa completata celebra con resa 1. Il Favore, per ora, si muove solo con i doni. Capienza 60/150/300 già usata per la quota di fedeli serviti delle offerte.
- **Fase 1, cosa manca (fasi 2–3):** salari dei chierici e riserva, rette clericali, Monastero, messa, prediche, carità, feste, co-finanziamento dei cantieri, avvisi nel Centro di controllo, altre cause del Favore. Decisione [D-CHIESA-261112](DECISIONS.md). Base verificata: `main` 431af30d. Completa [SCOL-01](BACKLOG.md) (contratto D-SCOL-261112, branch `docs/scolarizzati`, non ancora su `main`): definisce chi paga i chierici (`payer:'church'`) e come si fissa il loro salario. Usa la decima di FISCO-01 (branch `feature/bargello-balivo`, fase B non implementata) solo come fattore del Favore.

**Stato live su `main` (verificato nel codice)**
- `SERVICE_KINDS.church = {operatorTier:3, kind:'worship', income:'not-simulated'}` in `settlement-commerce.js`. Il gestore (`assignService`) è una casa L3 assegnata solo nei test, senza reddito né effetti.
- Annessi della Chiesa (`settlement-civic-annexes.js`): Cimitero (L1, intrinseco), Orto delle erbe e Sagrato (L1), Scriptorium e Ospizio (L2), Monastero e Chiostro (L3). Nessuno ha effetti. Livelli della chiesa L1–L3 (`CIVIC_LEVEL_TYPES`); costo 320 oro, 360 pietra, 110 legno, 18 metallo; 10 giorni di cantiere. Non risulta un limite al numero di chiese.
- Economia (`settlement-economy.js`): borsellini `wallet.L1–L4` e `castleGold`; `monthly` paga solo le classi 1–2; la felicità per classe si aggiorna nel mercato del sabato (`weekday 5`; il giorno 0 è lunedì) e la muovono solo il cibo, le razioni e l'infermeria; `annual` ricalcola `wage`.
- La stanza `chapel` del castello esiste: dà prestigio 1 nell'assedio (`settlement-siege.js`) e nessun altro effetto.

**1. L'istituzione e la Cassa**
- **Una sola istituzione «la Chiesa» per villaggio**, anche con più chiese. Ogni edificio chiesa è una parrocchia. La **sede** è la chiesa di livello più alto; a pari livello vale la più antica (id minore). Il capo della Chiesa locale è un pievano (sede L2) o un arciprete (sede L3).
- **Cassa della Chiesa:** un solo numero, `State.economy.church.gold`, trattato come un borsellino in più. Non ha libri contabili, prezzi, merci o felicità propri, quindi **non è un secondo ledger**. Il signore non può spenderla: vi agisce solo con doni, cantieri e politiche.
- Senza chiese completate la Cassa resta ferma: nessuna entrata, nessuna spesa e salari dei chierici non pagati.

**2. Entrate**
| Voce | Regola | Valori provvisori |
| --- | --- | --- |
| **Offerte** (domenica, `weekday 6`) | Per ogni classe: `abitanti serviti × quota × resa del culto × (0,5 + felicità/100)`. Si tolgono dal borsellino della classe, mai oltre il saldo. Sono servite solo le classi raggiunte da una chiesa con chierici (capienza §5). Il signore non le tocca. | quota L1 0,02 · L2 0,05 · L3 0,1 · L4 0,3 oro |
| **Lasciti** (fine anno, in `annual`) | Il 2% di `wallet.L3` e di `wallet.L4`, ciascuno solo se la felicità della classe è ≥ 50 e c'è almeno una chiesa completata. | 2%, soglia 50 |
| **Dono del signore** | Pulsante «Dona alla Chiesa» (10 / 50 / 100 oro) dal `castleGold`. Alza il Favore (§6). | +1 di Favore ogni 10 oro |
- **Decima:** l'unica è **quella del signore** (FISCO-01, in natura, riscossa dal Balivo). **La Chiesa non riscuote una decima e non ne riceve una quota.** Una decima del signore alta pesa sul Favore (§6).

**3. Spese, in ordine fisso di priorità**
1. **Salari dei chierici** (§4), sempre per primi.
2. **Rette clericali:** quando uno Scriptorium è in modo Clericale, la retta di 20 oro per allievo la paga la Cassa e non il borsellino della classe (modifica SCOL-01 §2). Senza fondi non iscrive. Lo Scriptorium in modo Laico continua a far pagare il borsellino della classe.
3. **Carità** (richiede l'Ospizio): ogni sabato spende 0,05 oro per ogni abitante L1/L2 assistito, fino alla capienza dell'Ospizio. A copertura piena dà +0,2 di felicità a settimana a L1 e L2, in proporzione all'oro speso.
4. **Feste religiose:** al massimo una all'anno, se l'eccedenza sopra la riserva è ≥ 60 oro. Costa 40 oro e dà +1 di felicità una tantum a tutte le classi. Non si somma alla Festa patronale del Municipio (FISCO-01) nella stessa settimana: vale la maggiore.
5. **Co-finanziamento dei cantieri:** quando il signore costruisce o migliora una chiesa o un suo annesso, la Cassa paga fino al 50% dell'oro del preventivo, entro l'eccedenza sopra la riserva. Il resto lo paga il castello.
- **Riserva:** carità, feste e cantieri partono solo con la Cassa sopra **6 mesi di salari dei chierici**. Salari e rette non dipendono dalla riserva.

**4. Chierici e salario**
- I chierici sono gli scolarizzati del ramo `clergy` di SCOL-01. **Li paga la Cassa: il castello smette di pagarli per conto della Chiesa.**
- **Il salario lo decide la Chiesa, una volta all'anno (`annual`), senza cursore per il giocatore.** Base 2 × `wage.L3`. Moltiplicatore 125% se la Cassa copre ≥ 12 mesi di salari, 75% se ne copre < 3, altrimenti 100%. Il moltiplicatore e la causa compaiono nella scheda Chiesa.
- **Mancanza di fondi:** ogni mese la Cassa paga quanti chierici può, per intero e in ordine di priorità dei ruoli. Gli altri restano non pagati e per quel mese **non coprono il ruolo**: la resa scende secondo la regola di SCOL-01.
- **Posti** (ruoli registrati con `payer:'church'`):
  - `church.priest`: per ogni chiesa completata L1 1 · L2 2 · L3 3 (parroco, pievano o arciprete, più i chierici);
  - `church.scriptoriumMaster`: +1 per ogni Scriptorium in modo Clericale (maestro);
  - `church.monk`: +2 per ogni Monastero (L3).
  - `minYield` 0: una chiesa senza chierici non celebra.
- **Monastero come origine dei chierici:** ogni Monastero tiene un corso fisso Clericale di 2 novizi all'anno, **senza retta**, con la stessa iscrizione automatica e lo stesso tetto dello Scriptorium. Aggiunge un'origine a D-SCOL-261112 §6: resta il motore degli scolarizzati a crearli.

**5. Messa e prediche**
- **Messa** (domenica): ogni chiesa con chierici serve una capienza di fedeli (L1 60 · L2 150 · L3 300 abitanti). La quota servita è `min(1, capienza totale / abitanti)` e vale per tutte le classi. Le classi servite guadagnano `+0,2 × resa del culto × quota servita` di felicità a settimana. Resa del culto = `coverage('church.priest').yield`.
- **Prediche**, con chierici presenti:
  - **Favore ≥ 70:** a favore del signore, +0,1 di felicità a settimana a tutte le classi e un modificatore negativo della tensione di CRIME;
  - **Favore ≤ 30:** contro il signore, −0,3 a settimana a L1 e L2 e un modificatore positivo della tensione.
- **Ordine pubblico:** resta di CRIME, unica fonte (C-01). La Chiesa registra solo un modificatore; finché CRIME non lo legge, l'effetto è solo felicità.

**6. Favore della Chiesa verso il signore**
- Un indicatore da 0 a 100, che parte da 50 e si aggiorna il sabato. Il pannello ne elenca le cause.
| Sale | Scende |
| --- | --- |
| Dono del signore: +1 ogni 10 oro | Decima del signore sopra il 10% (FISCO-01): −0,2 a settimana |
| Cappella (`chapel`) nel castello: +0,1 a settimana | Esecuzione al patibolo o alla forca: −2 per evento (quando CRIME le simula) |
| Cassa sopra la riserva: +0,1 a settimana | Ruoli dei chierici scoperti: −0,2 a settimana |
- In questa fase **niente interdetto né scomunica**: restano un aggancio per la diplomazia.

**7. Interfaccia**
- Scheda **«Chiesa»** nell'ispettore di ogni chiesa, uguale per tutte perché l'istituzione è una. Mostra: Cassa e riserva; entrate e uscite del mese per voce; Favore con le cause; posti e coperti dei chierici per ruolo; salario deciso e causa; ultima e prossima festa; pulsante «Dona alla Chiesa».
- Una riga «Chiesa: cassa · favore» nel Profilo › Generale. Avvisi nel Centro di controllo per chierici non pagati e per Favore ≤ 30.

**8. Persistenza** (dentro `State.economy`, già salvato in locale e su cloud)
- Blocco `church`:
  - `gold`, `favor`, `wageMul` con la causa;
  - `month` (entrate e uscite per voce, azzerate a ogni mese) e `lastMonth`;
  - `feast` (anno dell'ultima festa e settimana attiva);
  - `favorLog` (ultime cause, al massimo 8).
- **Migrazione lazy** in `state()`: il blocco nasce con `gold 0` e `favor 50` se manca. `economy.version` non cambia, quindi nessun reset.

**Dipendenze:** fasi 1–3 di SCOL-01 (contatori `clergy`, registro dei ruoli, `coverage`). FISCO-01 fase B per l'aliquota della decima; finché manca, il termine del Favore è inattivo. CRIME per il modificatore di tensione e per le esecuzioni. Decreto Festa patronale (FISCO-01) per la regola di non cumulo.

**Valori provvisori da bilanciare:** quote delle offerte, fattore di felicità, lasciti 2% e soglia 50, doni 10/50/100, soglie del salario 3/12 mesi e moltiplicatori 75/125%, posti 1/2/3 + 1 + 2, capienze 60/150/300, +0,2 di messa, ±0,1/−0,3 di prediche, soglie del Favore 30/70, carità 0,05 e +0,2, festa 40 oro su soglia 60 con +1, co-finanziamento 50%, riserva di 6 mesi, novizi 2 l'anno.

**Fasi di implementazione proposte (una PR ciascuna, solo dopo conferma e dopo SCOL-01 fase 3):**
1. Blocco `church`, migrazione, offerte, lasciti, dono, scheda Chiesa e riga nel Profilo.
2. Ruoli dei chierici con `payer:'church'`, posti per livello, salario dalla Cassa con regola annua e mancanze, rette clericali, corso del Monastero.
3. Messa, Favore, prediche, carità, feste e co-finanziamento dei cantieri; aggancio del modificatore CRIME.
Regressione dedicata: `qa/church-regression.cjs`.

**Fuori da questa specifica:** decima ecclesiastica o quota della decima alla Chiesa (scartate); interdetto, scomunica, vescovo e Chiesa sovraregionale (diplomazia); merci della Chiesa (cera, vino da messa, pergamena); effetti di Chiostro, Orto delle erbe, Sagrato e Cimitero; feste indette dal signore attraverso la Chiesa.

## 2026-11-10 — ECO-FIL-01 · Filiere produttive complete

**SPECIFICA APPROVATA. Fase 1 (miniera → metallo) IMPLEMENTATA SU BRANCH `feature/eco-fil-01-miniera-metallo`, NON MERGE; fasi 2–6 aperte.** Intervista con il product owner del 10/11/2026 (sessione «filiere», nata dalla sessione Gilda). Decisione [D-ECO-FIL-261110](DECISIONS.md). Base verificata: `main` 89e7a2c, non le note della mappa `CONQUER_ECONOMY_ULTIMA_REVISIONE_NOV10` (scritte su `feature/autonomous-urban-economy`). Chiude la decisione aperta «miniera stone/metal» (P0-08, ROADMAP M1) e gli errori di mappatura di `WORKSHOP_OUTPUT`. La Gilda (sessione dedicata) applica il suo +25/+50/+100% a queste ricette: il bonus moltiplica produzione **e** consumo di materie, quindi senza materie non produce di più.

**Regole generali**
- Le botteghe L3 producono 1 unità al giorno lavorativo (Lun–Ven, come oggi) e **consumano** la ricetta qui sotto. Il sabato comprano al mercato del villaggio le scorte per 5 giorni con il portafoglio L3 (stesso schema dei buffer `inputs` di `KIND`). Il magazzino del castello conta solo per la quota che il signore mette in vendita.
- **Nessuna importazione.** Se la materia manca, la bottega resta aperta ma non produce (stato visibile «senza materie»); produce in proporzione alla scorta parziale. La scelta del mestiere (`tradeResources`) usa la disponibilità reale della materia di ogni mestiere.
- **Depositi interni non vendibili**, come `cropStock`: `milkStock` (latte) e `fishStock` (pescato), separati per proprietario. Ciò che non viene lavorato entro il sabato diventa `food` al mercato, come il raccolto non macinato. Il casaro e l'affumicatore pagano il prelievo al proprietario al prezzo corrente del cibo.
- **Interfaccia:** le nuove materie del ledger sono `wool` e `hides`. Le cinque armi si mostrano come voce aggregata «Armi», con dettaglio a richiesta. I nuovi prodotti di bottega restano dentro l'aggregato «Beni L3».

**Materie prime**
| Fonte | Lavoro | Produzione per giorno lavorativo |
| --- | --- | --- |
| Miniera | 2 L2 | **1 `metal`** (fusione implicita; non più `stone`). Le miniere salvate passano al metallo; la pietra resta alla cava |
| Pecore (casa L1 `shepherd`) | pastore L1 | 0,9 `food` (come oggi) + 0,3 `wool` |
| Capre (casa L1 `goat`) | pastore L1 | 0,6 `food` + 0,3 latte + 0,1 `hides` |
| Mucche (casa L2 `cow`) | mandriano L2 (nuova riga «Mandrie» del Job Manager L2) | 0,4 `food` + 0,8 latte + 0,15 `hides` |
| Pesca (esiste su main) | pescatore L1 | 1,2 pescato in `fishStock` (oggi 1,2 `food` diretto) |
| Vigneto (`KIND.vineyard` reso collocabile) | 2 L1 | raccolto d'autunno → `luxury` (vino), resa per area già nel motore |
I cavalli restano solo trasporto. Latte e carne non diventano merci.

**Ricette delle botteghe L3 (per 1 unità prodotta)**
| Mestiere | Prodotto | Ricetta | Prezzo base |
| --- | --- | --- | --- |
| Fabbro | ferramenta `metalGoods` | 0,5 metal + 0,2 wood | 18 |
| Orafo | gioielli `jewelry` | 0,3 metal | 45 |
| Vasaio | ceramica `pottery` | 1 clay + 0,2 wood | 8 |
| Tessitore | tessuti `textiles` | 1 wool | 11 |
| Sarto | **abiti `clothing`** (nuovo) | 1 wool + 0,25 hides | 20 |
| Pellettiere | pelletteria `leatherGoods` | 1 hides (concia implicita, nessuna conceria né cuoio) | 12 |
| **Casaro** (nuovo mestiere) | **formaggi `cheese`** | 2 latte | 9 |
| **Affumicatore** (nuovo mestiere) | **pesce affumicato `smokedFish`** | 2 pescato + 0,2 wood | 7 |
| Falegname | **archi** / **lance** (merci del ledger, non Beni L3) | arco: 1 wood · lancia: 1 wood + 0,2 metal | 8 / 9 |
| Birraio della taverna (gestore L3 del servizio `tavern`) | **birra `beer`** | 1 food | 5 |
Il falegname sceglie ogni giorno tra arco e lancia secondo il prezzo più alto. La birra ha un bisogno proprio anche per L1/L2 (gli altri Beni L3 hanno L1 = 0).

**Armi**
- Cinque merci distinte nel ledger: `bows`, `spears`, `swords`, `lightArmor`, `heavyArmor`. `equipment` cessa di essere una merce: diventa l'aggregato «Armi» dell'interfaccia, della capienza dell'armeria e delle stive. Le scorte salvate si dividono in parti uguali; l'obiettivo di scorta 30 diventa 6 per arma.
- **Officina del castello:** la stanza `workshop` (sotto portico, «officina degli armaioli») diventa il vero `KIND.workshop`. È del signore, ha 1 lavoratore L3 e rende 0,5 unità al giorno. Spada: 1 metal + 0,2 wood. Armatura pesante: 1,5 metal + 0,5 hides. Armatura leggera: 1,5 hides. Fa l'arma con lo scarto più grande rispetto all'obiettivo dell'armeria, altrimenti quella col prezzo più alto.
- **Vendita al sabato:** il signore compra per primo fino all'obiettivo di scorta, poi comprano le famiglie con le proprie monete. Bisogno settimanale civile (valori provvisori): L1 archi e lance 0,005 ciascuno; L2 archi e lance 0,008; L3 spade 0,01 e armature leggere 0,008; L4 spade 0,02, armature pesanti 0,01, armature leggere 0,01, più 1 armatura leggera per mercenario di scorta di ogni carovana L4+.
- Gli incassi delle botteghe vanno al portafoglio L3, non al lotto `private` (L4), che oggi riceve i ricavi di ogni lotto privato.
- Quale arma usi quale truppa lo decide il sistema militare. Gli effetti delle armi possedute dai civili (milizia, ordine pubblico) sono agganci per Municipio/CRIME e militare.

**Migrazione dei salvataggi:** miniere da pietra a metallo; botteghe `carpenter` alle armi, con il vecchio stock `metalGoods` conservato; `equipment` diviso in cinque; nuovi campi `milkStock` e `fishStock` a zero. Nessun reset di monete o scorte.

**Valori provvisori da bilanciare:** tutte le rese, le ricette, i prezzi base, i bisogni civili e i pesi di carico (`CARGO_WEIGHTS`: wool 3, hides 4, ogni arma 3).

**Fasi di implementazione proposte (una PR ciascuna):**
1. Miniera → metallo e migrazione.
2. Ricette e consumo delle botteghe L3, acquisto del sabato, stop senza materie, correzione di `WORKSHOP_OUTPUT` e `tradeResources`.
3. Allevamenti: `wool`/`hides`, `milkStock`, mandriano L2, casaro.
4. Armi: cinque merci al posto di `equipment`, falegname, officina del castello, domanda civile, aggregato «Armi» e armeria.
5. Pesca → `fishStock` e affumicatore; birraio della taverna.
6. Vigneto collocabile: edificio nel Builder (regola di posa da decidere in questa fase), modello e voce nel Lab, audit asset.

**Fuori da questa specifica:** conceria o fonderia come edifici, latte/carne come merci, importazioni, effetti militari e di ordine pubblico delle armi civili, sale/salagione.

BC-251105-05 tetto interno delle torri: **sul branch `feature/tower-inner-roof`, NON MAIN** ([dettaglio](../feature-backlog.md#2026-11-05--builder--castello-upgrade-architettonici-richiesti)). **APERTO:** nessun costo né effetto di gioco (solo estetica); non brucia con gli incendi; nel cutaway del World 3D sparisce come il tetto a falde.
## 2026-11-09 — P2.4 · Responsabilità unica test CI sovrapposti

- **INTERVENTO CODICE:** rimossi nove comandi ripetuti in tre workflow specialistici, trasferendo l'ownership esclusiva a Runtime integrity (Codex, 6) e Settlement routing/spawn (regressioni routing, 3). Nessun test o script eliminato.
- **INVARIATI:** browser Wiki/Builder, browser Main fixes, WebGL e camp gameplay; duplicazioni tra workflow con filtri non sovrapponibili mantenute deliberatamente.
- **PROSSIMO:** validare guard/Actions e confrontare tempi di PR future. Non coinvolto il P2.2 di protezione main, precedentemente sospeso.


## 2026-11-09 — BC-261109-02 · DEV Free/Fast e upgrade temporizzati

- **Riesame CI:** fixture browser d'assedio aggiornata a Fast a pagamento per preparare la porta completa; verificata anche l'allocazione Fast dallo stock provvisorio prima della fondazione. Il comportamento normale resta temporizzato.

- **SU BRANCH `fix/upgrades-dev-build`:** Free build e Fast build separati nel pannello DEV; cantieri per upgrade di strutture, case, civici e accessori edilizi con preventivi già definiti; annullamento reversibile e stato persistente.
- **REGOLA CASE:** ogni cambio di livello attraversa il cantiere, incluse case automatiche. Condizioni e job di promozione autonoma scorporati, da decidere nella chat dedicata.
- **QA:** nuove regressioni dominio/browser locali PASS, regressioni geometriche di accessori aggiornate per usare il vero runtime in modalità Fast a pagamento. Verifica CI richiesta prima di main. Politiche feudali globali di merli/pendenza tetti e riparazioni restano comandi dei rispettivi sistemi.


## 2026-11-09 — BC-261108-01 · Accettazione aggiornata PR #186

- Implementati e provati localmente equità per risorsa a pari priorità, residui senza starvation, consumo distinto dalla consegna e rimborso del solo non consumato. Quote e avanzamento conservati nei salvataggi, inclusi pozzi e frammenti.
- Browser UI1/UI2 e regressioni locali PASS; verifica Actions sul nuovo head richiesta prima dell'integrazione. ROADMAP M0–M5 invariata.


## 2026-11-08 — BC-261108-01 · Cantieri finanziati progressivamente

- **IMPLEMENTATO SUL BRANCH `feature/construction-staged-priority-20261108`:** il vincolo di piazzamento resta soltanto geomorfologico/spaziale. Un preventivo anche superiore alle scorte non blocca la conferma. Il cantiere persistente riceve porzioni di materiale in ordine **Molto basso / Basso / Medio / Alto / Molto alto / Critico** (massima classe prima); a parità vince il più anziano, poi ID. I materiali già destinati non possono essere spesi due volte; il lavoro procede solo in proporzione alle risorse consegnate e ai costruttori L1 disponibili.
- **UI:** inspector di cantiere provvisorio, separato dai controlli dell'edificio completato: barra del progresso, dettagli consegnato/totale, selettore di priorità, indicazione attesa materiali/manodopera. Integrazione UI originale + UI2; pannello Cantieri del Profilo non sostituisce l'inspector.
- **RETROCOMPATIBILITÀ:** i cantieri V2 precedenti non riacquistano i materiali; un nuovo cantiere restituisce in demolizione solo il consegnato. Per edifici ultimati e upgrade storici resta il modello preesistente; non è inclusa una logistica fisica con carrettieri per ogni partita di materiale.
- **QA / ACCETTAZIONE IN SOSPESO:** regressione Node inserita in Runtime integrity, ancora da verificare in CI e nel browser (salvataggio, priorità concorrenti, UI2, low/no stock, ripresa dei lavori, geometria/assedi).


## 2026-11-09 — MIL-RES-01 · Caserma, riserva di soldati, pattuglie, vedette e Avamposto

**IMPLEMENTATO SU BRANCH `feature/caserma-avamposto`, NON MERGE.** Specifica approvata dal product owner il 09/11/2026 (sotto), implementazione confermata lo stesso giorno. Decisione [D-MIL-RES-261109](DECISIONS.md). Sostituisce le voci «Corpo di Guardia» e «Avamposto» del catalogo edifici. Dettagli tecnici e prove in [STATUS](STATUS.md).

- **APERTO (dopo questa tappa):**
  - Bilanciamento: ingaggio 15 oro, paga L2, avamposto 60 oro / 40 pietra / 20 legno / 4 giorni, pira 30 legno, velocità della staffetta 2,6 U/s.
  - La ronda segue le strade completate dentro la Yellow Zone: va allineata con le pattuglie assegnate ai settori CIRCLE (#192), oggi sono due modi distinti.
  - Le unità squadra/capitano di partenza e gli arcieri delle torri non pescano ancora dalla riserva (gli arcieri restano gratuiti).
  - La vedetta si vede solo sui terrazzi aperti; sotto un tetto a falde sta dentro la stanza in cima.
  - Ordine pubblico: la guardia cittadina del Municipio e le ronde non alimentano ancora CRIME (C-01).
  - Spedizioni: `reserveExpedition` / `releaseExpedition` pronte, nessun chiamante finché MARCH non è collegato.
  - Rintocco udibile della campana e crepitio del fuoco: nessun suono.

1. **Il Corpo di Guardia si fonde nella Caserma.** `guard` esce dal castello (torri, porte, sezioni costruite, `PORTICO_FUNCTIONS`) e resta solo in `TOWNHALL_FUNCTION_CATALOG` come guardia cittadina per CRIME. Aggiornamento distruttivo (fase di test): le stanze `guard` del castello si svuotano al caricamento.
2. **Una sola riserva di soldati: i posti della Caserma** (`barracks`, 16 per unità di stanza). I soldati sono uomini adulti L1 arruolati dal giocatore fino ai posti liberi; escono dal lavoro L1. Ingaggio **15 oro**, paga giornaliera da **L2** dall'oro del castello (stesso schema di `ConquerInfirmary.pay`). Senza paga non prestano servizio: pattuglie e vedette rientrano. Cibo come oggi (0,22 al giorno).
3. **I soldati sono una valuta:** ogni soldato è libero o impegnato in pattuglia, vedetta, presidio di Avamposto o spedizione.
4. **Pattuglie: 2 soldati della riserva, partono dalla Caserma.** Due tipi: **esterna** sul bordo della White Zone (quella attuale) e **ronda** lungo le strade della città. Se una pattuglia avvista nemici scatta l'**allarme automatico** (campana, `ConquerAlarmBells`). Da allineare con l'assegnazione a zona di MIL-CIRCLE-02 (#192): la ronda può coincidere con una pattuglia assegnata a un settore CIRCLE interno.
5. **Vedette: 1 soldato su una torre.** **Senza vedetta una torre non osserva** (restano la vista delle unità e quella base); con la vedetta vede come oggi (`16 + 4 × altezza` U, un terzo di notte) e dà l'allarme automatico quando avvista nemici. Figura visibile sul tetto. Cambia l'equilibrio attuale, in cui ogni torre finita vede gratis.
6. **Avamposto: upgrade a pagamento di una torre isolata** (staccata dalle mura, fuori dalla White Zone, dentro l'area edificabile; ammessa la W2 H4). Costo provvisorio 60 oro + 40 pietra + 20 legno, 4 giorni. Presidio fisso di **4 soldati e 1 cavallo** presi dalle riserve, vedetta sempre in servizio; senza soldati o cavallo disponibili l'Avamposto resta inattivo.
7. **Avvisi dall'Avamposto al castello:**
   - **Campana** (upgrade esistente dei tetti a falde).
   - **Fuoco di segnalazione** (nuovo): upgrade dei tetti piani merlati, una pira grande, diversa dal braciere attuale. Passa l'allarme a catena come la campana con **raggio triplo**; si accende **una volta sola**, poi la pira si ricostruisce in cantiere (30 legno).
   - **Staffetta a cavallo** lungo la strada fino al castello: l'allarme scatta all'arrivo.
   - **Esclusi:** piccioni (Colombaia), cambio cavalli per i corrieri diplomatici, Stazione di Posta.
8. **Spedizioni militari:** solo contratto. Prenotano soldati dalla riserva e li restituiscono al rientro; la meccanica resta a MARCH.

**Asset nel Lab:** modello della pira, figura della vedetta sul tetto. **Dettagli lasciati all'implementazione:** la Caserma non entra sotto il portico (restano stalle, officina degli armaioli, magazzino); la vedetta si può mettere su qualunque torre finita. **Chiude:** il seguito della Colombaia «avvisi rapidi tra avamposti e castelli».

## 2026-11-09 — MIL-CIRCLE-02 · Zone CIRCLE e macrostrutture difensive

- **SU BRANCH:** sostituisce il roster piatto delle torri di MIL-PG-01 con **zone difensive CIRCLE → macrostrutture**. Ogni torre madre (`parentTowerId`) integra sottotorri dirette e annidate in **una sola riga**, sommando capienza, assegnati e operativi senza contare due volte. Si assegnano arcieri sia a livello settore sia a livello macrostruttura, reindirizzando i comandi ai singoli slot Siege.
- **PATTUGLIE:** la White Zone resta riserva. Comando di assegnazione a zona sposta una pattuglia esistente e la fa pattugliare i punti percorribili di CIRCLE; il richiamo la rimette sul perimetro White Zone. L'assegnazione persiste nel save Combat; settori invalidi vengono rilasciati senza inventare zone.
- **ACCEPTANCE APERTO:** regressioni GitHub Actions, prova browser e test in partita con castelli annidati, accesso di pattuglie a zone recintate complesse. Non incluso reclutamento automatico di guarnigioni o ridefinizione della topologia CIRCLE.


## 2026-11-09 — JM-L2-01 + MIL-PG-01 · Sottopalette di gestione

- **JM-L2-01 IN BRANCH:** Job Manager suddiviso in L1/L2. Produzioni L2 (campi, cava, miniera) ordinate per priorità drag-and-drop, minimo e AUTO/manuale. Rispetta limiti della manodopera L2 e cicli stagionali; le modifiche sono indipendenti dal roster L1 e persistono nel medesimo save economico. Test `qa/labor-jobs-regression.cjs` estesi.
- **MIL-PG-01 IN BRANCH:** Militare → Pattuglie e guarnigioni, con gestione pattuglie perimetrali Combat, arcieri nelle torri in `ConquerSiege` e squadre caserma attraverso `ConquerCamp` nella sola modalità `/camp`. Guardie decorative ai cancelli e ai camminamenti non diventano fittizi posti di lavoro/combattenti.
- **ACCEPTANCE APERTO:** Actions, prova UI L2 e guarnigioni in browser e controllo nel gioco reale. Non incluso: nuove formazioni, trasferimenti individuali tra caserme, assunzioni a pagamento o simulazione nuove unità.


## 2026-11-09 — JM-L1-01 · Gestione priorità produttive dei popolani L1

- **IN BRANCH:** ordinamento drag-and-drop e su/giù delle mansioni L1; «Minimum worker» numerico; toggle AUTO/manuale, stato del personale e segnalazione dei minimi non soddisfatti.
- **ACCEPTANCE CORE:** due passaggi per i posti (minimi in ordine di priorità, poi eccedenza ai job AUTO in ordine); manuale non assorbe eccedenze; coerenza con pastori/pescatori riservati, carrettieri, cantieri navali e cantieri manuali. Dati persistiti in `State.economy`; risparmio sul legacy finché non si agisce.
- **PROVE/RESIDUI:** regressioni `qa/labor-jobs-regression.cjs` e `qa/panels-regression.cjs` ampliate; sessione JS PASS; attendere CI PR, verifica browser del DnD/mobile e comportamento reale durante il cambio del turno. Fuori scopo assegnazioni L2–L4 e reintegro forzoso di pescatori/pastori.


## 2026-11-09 — Riconciliazione con GitHub (ref `main` `e63f729`)

> **Prevale sulle diciture «SU BRANCH / NON MERGE / pre-merge» delle sezioni sotto.** Verificato con `gh pr list` il 09/11/2026. I requisiti APERTI delle singole sezioni restano validi: cambia solo dove sta il codice.

**Già in `main` (merged), anche se le sezioni sotto dicono «branch»:**

| Area | PR |
|---|---|
| Stanze e funzioni del castello | Colombaia #142 · Infermeria #143 · Cisterna #144 · ROOM_EXTERIOR + Latrina W1 #146 · Latrina nelle torri W1 #155 · Campana d'allarme #148 · Scuderia militare #149 · Falconiera e Prestigio #164 · Cucine solo nelle sezioni #140 |
| Castello e Builder | Cutaway per piani #138 · Portico W1 #147 · Mastio W4 #151 · Long house #154 · Pendenza tetti 30/45/60° #157 e 75° #168 · Scale ai camminamenti #172 · Merlo doppio #170 · Edifici addossati alle mura #169 · Torre W2×H4 #174 · Torre lignea H2 #175 · Rampe e scalinate #173 · Orto di corte #171 · Ballatoi #134 |
| Castello (30/10–03/11) | Semitorri e torri a D #114 · Porta piccola #116 · Muri sui pendii #118 · Garitte e falde #119 · Ingresso rialzato del mastio #120 · Stili di merlatura #115 |
| Civili e città | Municipio e gilda #113 · Più pozzi #111 · Case 3D L1–L4 #136/#141/#145 · Camino L1 #156 · Botteghe L3 cutaway #135 · Incendio case #137 · Piazzale e taglialegna #166/#167 · Carretti locali #177 · Carrettiere L1 #179 · Campi solo L2 #160 |
| CRIME e militare | CRIME skeleton #132 · edifici, tribunale e prigioni #139 · Accampamenti/livree #110 · MARCH skeleton #117 · Combat: separazione presentazione (03/11) |
| Mondo e grafica | MARE #150 · Foglie autunnali #183 · Tronchi scuri #185 · Bivacchi notturni #182 · STONECOLOR #187 · Texture offline #153 · SVG industriali rimossi #152 |
| UI, CODEX, CI | Schede Job Manager e Trade #188 · CODEX/Obsidian #165 · CI P0/P1/P2.1/P2.3 #176/#178/#180/#181 · Audit a griglia #158 |
| Storico 28–30/10 | Centro di controllo #103 · Sala larga #102 · Legno 3D #104 · Scala a chiocciola T1 #106 · Parapetti #107 · Picchi render #97 · Occlusione #94 · Save-safety #93 · Cavalieri/diplomazia #96 · Cutaway junctions #95 · Audio #92 · Cutaway civico Lab #100 · UI Difendi #88 · Abiti stagionali #87 |

**PR aperte:** #186 cantieri avviabili senza scorte con approvvigionamento e priorità (CI verde, da rivedere) · #184 densità foreste e sottobosco (bozza) · #162 biomi regionali e settori (bozza, esperimento).

**Lavoro non pubblicato (worktree locali, nessuna PR):** BC-251105-05 tetto interno dentro i merli (`feature/tower-inner-roof`, 1 commit + modifiche) · BC-251105-09 tetti della Long house (`feature/longhouse-roofs`, solo modifiche non committate) · `figure-billboards` (19 commit) · `combat-ai` (26 commit su remoto, ultima nota: assedio di 5 minuti fallito).

**Catalogo edifici — ancora solo progetto, da confermare prima del codice:** Presidio antincendio, effetti dello Scriptorium, Bagni pubblici, Lavatoio, Approdo fluviale, Cortile domestico, Giardino dei semplici, Carbonaia. Avamposto: fatto con MIL-RES-01. Municipio e Palazzo del Balivo: progettati in FISCO-01 (10/11/2026). Gilda (con la Casa delle Corporazioni): progettata in GILDA-01 (13/11/2026). Il Corpo di Guardia esiste come stanza `guard` e sala del Municipio, senza pattuglie né allarmi propri.

**Catalogo edifici — ancora solo progetto, da confermare prima del codice:** Presidio antincendio, Gilda/Corporazioni, Bagni pubblici, Lavatoio, Approdo fluviale, Cortile domestico, Giardino dei semplici, Carbonaia. Avamposto: fatto con MIL-RES-01. Municipio e Palazzo del Balivo: progettati in FISCO-01 (10/11/2026). Il Corpo di Guardia esiste come stanza `guard` e sala del Municipio, senza pattuglie né allarmi propri.

**Seguiti aperti trasversali:** lanterna della Colombaia sul montaggio `roof` di `ROOM_EXTERIOR`; reclutamento dei cavalieri sullo stock reale dei cavalli; rintocco della campana nel motore audio; cosa legge il Prestigio; gronda e pluviale della Cisterna; assedio strategico S-01/02/03/04/10/15; CRIME C-01 e C-05; MARCH collegato a mappa e salvataggi; navi in gioco (MARE); ARTE: grafica e ancoraggi su branch, commissione/inventario aperti; UI v2 fase 5.

## 2026-11-08 — STONECOLOR · Verifica a cascata delle dipendenze

- **CODICE COLLEGATO:** modelli litici principali e sub-asset (case, civici e cimiteri, torri/mura, cantieri, scalinate, rampe, ponti, cave/miniere, massi/sassi di fiume, coste/reef, banchine, interni/cutaway) e relative chiavi di cache. Assenti copie per palette delle mesh e dei registri Blender.
- **GUARDIA DI MATERIALI:** le palette dei modelli sono interpretate per ruolo `stone*/rock*/paving`, non come tutti i grigi. Esclusi clay/brick, legno, acqua, neve, tetti, muschio, alghe e metallo.
- **APERTO PER CHIUSURA:** esecuzione completa della CI sull'ultimo commit e verifica visiva di cinque colori su Canvas e World3D, con LOD, inverno, cutaway, costruzione e modifiche da Profilo. Nessuna dichiarazione di copertura completa basata soltanto sui test statici.


## 2026-11-08 — STONECOLOR · Materiali litici per mappa

- **PALETTE APPROVATE:** Grigio attuale, Arenaria (beige mineralizzato, distinta dalla terracotta Clay), Tufo ocra, Calcare bianco-grigio, Granito grigio scuro. Cinque tonalità coordinate luce → ombra profonda per ciascuna.
- **IN BRANCH `feature/stonecolor`:** selezione casuale deterministica al nuovo seed, Profilo → Ambiente, persistenza locale/cloud, integrazione colore per murature, ripidi pendii, rocce, montagne, coste/reef, pietre scatter, cava di pietra, banchine; riuso dei modelli esistenti.
- **DA VALIDARE:** test GitHub Actions e confronto visivo nei due renderer per giorno/notte, inverno, stili clay/brick, cutaway e Asset Lab; censimento di qualunque modulo ancora con colori litici hard-coded. Non fare merge solo sulla base dei test statici.
- **FUORI SCOPE:** nuove risorse tipo arenaria/tufo/calcare/granito, biome lock, durabilità diversa, texture aggiuntive o copie degli asset.

## 2026-11-08 — Palette Job Manager / Trade nel Profilo (branch `feature/profile-job-trade-tabs-20261108`)

- **IMPLEMENTATO SU BRANCH:** aggiunte due schede di primo livello accanto a Generale, Araldica e Centro di Controllo, senza replicare ledger, roster o simulatori.
- **JOB MANAGER:** distribuzione L1, popolazione per classe, occupati per attività e andamento settimanale. Allocazione automatica invariata, nessuna assegnazione manuale fittizia.
- **TRADE:** inventario mercato/castello, prezzi, storico, quote di vendita editabili tramite il comando `setSaleShare` già esistente e apertura carovane.
- **QA:** regressione `qa/panels-regression.cjs` estesa. CI e QA visiva da verificare, nessun nuovo asset né schema di salvataggio. ROADMAP/DECISIONS invariate.

## 2026-11-08 — P3-21 · Tronchi e rami uniformati (`fix/dark-tree-bark-20261108`)

- **IMPLEMENTATO SU BRANCH:** il legno visibile di alberi e cespugli SVG è marrone molto scuro **#2B1D16** (7+7 sorgenti), comprese le ramificazioni dei cespugli; nessun cambio alle chiome e alla loro stagionalità. Stesso colore per i pini montani e nei render Canvas/WebGL2.
- **DA VALIDARE:** CI Runtime integrity/Asset Lab e controllo visivo; versioning asset/script per evitare cache precedenti. Nessuna modifica a biomi, gestione foreste, collisioni o salvataggi.

## 2026-11-07 — P3-21 · Finitura stagionale alberi SVG (`autumn`)

- **CODICE SU BRANCH, non ancora merge:** progressione cromatica verde → giallo-verde → giallo → oro → arancione → rosso → marrone dal 1° settembre al 30 novembre, variazione deterministica tra alberi; foreste procedurali e alberi urbani coerenti nel fallback Canvas e in WebGL2. Pini ed inverno invariati.
- **DA VALIDARE:** regressione dedicata in Runtime integrity e controllo a vista WebGL2/Canvas dei passaggi fra agosto, settembre, ottobre, novembre e dicembre, incluse la modalità DEV forzata e le prestazioni di ricostruzione dei buffer.
- **NON COMPRESO:** nuovi asset SVG, sfumature spaziali dentro la singola chioma, caduta/diminuzione del fogliame o biologia per specie; lavoro forestale e produzione legno non modificati.



## 2026-11-07 — CAMP, recupero bivacchi notturni (fix sul branch `fix/camp-bivouac-night-20261107`)

- **CORRETTO SU BRANCH, NON ANCORA MAIN:** unità in `camped` all'esterno della Yellow Zone devono avere una tenda visibile anche quando `ConquerEvents3D.bivouacMeshes()` è vuoto per collisioni/ostacoli; fallback Canvas mirato ai gruppi senza tende e disegno 3D per gli altri.
- **COPERTURA QA AGGIUNTA:** percorso bivacco 3D normale, mesh vuote e gruppi misti (oltre ai controlli esistenti su rientro notturno in caserma, pattuglie White, alba e fuochi). **APERTO:** verifica reale nel browser a notte simulata e riscontro del problema segnalato su una partita preesistente.
- **INVARIATI:** contratto Yellow/White, calendario, comportamento pattuglie, roadmap e decisioni di gioco; nessun nuovo modello né feature richiesta.


## 2026-11-06 — CI P2.3: trigger per branch inesistenti

- **INTERVENTO SU BRANCH `chore/ci-p23-stale-push-triggers-20261106`:** pulizia di 8 occorrenze obsolete (camp, cans, audit-hardening, circle, combat, mare, feature/cutaway-furniture-converge) in 7 workflow. Nessuna branch Git eliminata; PR/main/manuali preservati.
- **VERIFICA:** confermare `qa/ci-p1-regression.cjs` e CI prima del merge; nessuna modifica al gameplay o ai test specialistici.


## 2026-11-06 — P2.1 Asset Lab CI incrementale

- **P2.1 · IMPLEMENTATO SU BRANCH:** gestione PR fail-safe `full/incremental/skip`, selezione ID da `ConquerAssetAudit.catalog()` per un massimo di quattro sorgenti isolate, controllo baseline dei registri e full su modifiche di moduli condivisi o inventario; full manuale/domenicale. Nessun asset eliminato.
- **VERIFICA PR:** test pure-Node e CI GitHub, inclusi report e diagnosi Asset Lab; documentazione in `docs/CI.md`.
- **P2.1 · MISURA SUCCESSIVA:** confrontare durata e numero di render su PR di un singolo SVG o registro, prima di ampliare l'allowlist. La prova full resta obbligatoria sulle variazioni di scena/castello.


## 2026-11-06 — Professione Carrettiere L1 + mercato (branch `feature/l1-carter-jobs-market-20261106`)

- **REALIZZATO SU BRANCH / QA IN CORSO:** il carrettiere è assegnato dal roster L1 reale (uno per piazzale attivo con merci raggiungibili, max 4), dopo personale produttivo essenziale, prima dei cantieri. I membri dell'equipaggio sono i medesimi personaggi già presenti, esclusi dalla routine dei residenti quando sono al volante. Inattività se non c'è lavoro, giorno di riposo o allarme; si rispettano le strade completate.
- **DOPPIA DESTINAZIONE:** la quota del signore realmente accreditata al castello viaggia al Piazzale; le quote private e destinate alla vendita accreditate al ledger `e.lots` e i beni L3 del commercio viaggiano al Mercato completato e connesso. Base → produttore → destinazione → base, carro vuoto durante gli spostamenti senza merce.
- **SOLO ESTETICO:** il lavoratore occupa una posizione reale L1, ma i saldi economici vengono modificati solo da produzione/mercato originari, non da un arrivo animato. Niente lavoratori inventati, niente salario aggiuntivo o costi carburante, niente magazzini secondari con un proprio stock separato.
- **POSSIBILI SVILUPPI:** shift più articolati, gestione di più tipi di destinazione e livelli di impiego, trasporto con tempi effettivi per stock per-piazzale, scambi con villaggi esterni; deliberatamente fuori da questa PR.


06/11/2026 — Integrazione #169 su main c0c720b: mantenuti H4 e funzioni attuali, fixture aggiornata, catalogo Wiki rigenerato. Audit locale Mura: 265 render, 0 errori; 32 nuove voci addossati (legno, scuderia, pietra, mattoni) riviste nei fogli e aggiunte alla baseline; 98 cambiati preesistenti non accettati. Limite conservato: perdita del muro non abbatte automaticamente l'addossato; nessuna nuova regola di crollo introdotta.

BC-251105-03 e BC-251105-10 (edifici addossati alle mura e loro tetto a falda unica) implementati su `feature/wall-buildings`, PR in revisione. **APERTO:** comportamento dell'addossato quando il muro cade in breccia o viene demolito.

06/11/2026 — Integrazione #165 su main 1247cca: aggiunte dal vault autore le schede Falconiera e Orto di corte (138 voci, 153 pagine, 156 note); export gameplay rigenerato. Nuovo workflow Wiki conforme a P1: concurrency PR e setup Chromium condiviso; inventario CI 26 workflow, 6 browser job. ROADMAP e contratti editoriali invariati.

## CODEX — Accesso dal Profilo, 05/11/2026

- **Implementato nel branch `feature/codex-obsidian` / PR #165:** Profilo → CODEX / WIKI, con lettore interno, ritorno al Profilo e barra responsive. Riusa catalogo e vista esistenti; nessun pannello o catalogo duplicato.

## CODEX — Obsidian e testi, 05/11/2026

- **Implementato nel branch `feature/codex-obsidian`:** [vault personale → copia Git → Wiki](../CODEX-OBSIDIAN.md), approvazione delle note, wikilink/alias/sezioni, import sicuro e controllo di freschezza. Le note sono modificabili in Obsidian senza intervenire sui testi JavaScript.
- **Contenuti ampliati:** Torre, Fortificazioni, Costruzioni, Logistica e Navigazione/porti. Restano da approfondire le altre singole voci e gli adapter di professioni/ruoli.
- **Invariato:** tecnologie e stato conosciuto/sbloccato non vengono inventati; pubblicazione segue PR/CI/merge autorizzato, non il semplice salvataggio in Obsidian.

## CODEX — Wiki, 05/11/2026

- **Implementato nel branch `feature/codex-wiki`:** [Wiki pubblica e lettore in-game](../CODEX-WIKI.md), ricerca/filtri, pagine di famiglia/sovracategoria, hyperlink editoriali, relazioni e backlink; link contestuali dal Builder, snapshot pubblico generato e verificato contro il gameplay.
- **Aperto:** espandere testi specialistici e adapter professioni; conoscenze e sblocco effettivo dipendono dalla futura mappatura tecnologica. Non inventare stato del giocatore dai flag di completamento del catalogo.
- **Integrazione:** branch comprende #159/#161 ancora aperte all'avvio; CI e merge da verificare, nessuna pubblicazione anticipata su main.

## CODEX — fase 2, 05/11/2026

- **Implementato nel branch** `feature/codex-normalized-catalog`: core normalizzato e adapter dei registri per sette categorie, ID semantici, relazioni, snapshot portabile; [contratto e limiti](../CODEX-CATALOG.md). Test locale Codex PASS; non dichiarare integrato in main prima del merge.
- **Residui catalogo:** professioni/job individuali, descrizioni strutturate delle regole ancora procedurali, dati non formalizzati di reclutamento/macchine/annessi. Gli stati unmapped/context-required non vanno riempiti con valori arbitrari.
- **Prossima fase:** Wiki condivisa e ricerca/filtri, pagine dettagliate, Builder→Codex, pipeline export sito, contesto conosciuto/disponibile/sbloccato. Tecnologie ancora non mappate.

## CODEX — 05/11/2026

- **Censimento iniziale documentato sul branch** `docs/codex-catalog-audit-20261105`: [audit e inventario per sette famiglie](../CODEX-CATALOG-AUDIT.md), base `main` `bcf3cd7`.
- **Aperto:** adapter normalizzati sui dati effettivi, ID stabili, relazioni e classificazione per elemento; completare verifica comportamentale delle coperture parziali. Nessun duplicato di costi o regole.
- **Successivo:** Wiki condivisa web/in-game, ricerca e collegamenti Builder/Lab. Conoscenze predisposte separatamente da requisiti fisici/funzionali; mappatura tecnologica rinviata alla completezza del catalogo.
- Attenzione a #155: regole latrina/torri ancora fuori dalla base auditata.

## Catalogo strutture: voci da confermare (05/11/2026)

Tutte **DA CONFERMARE dall'utente** prima di qualsiasi codice (effetti, compatibilità, priorità). Nessuna è approvata.

- **Presidio antincendio:** upgrade di Pozzo/Cisterna; secchi e uomini pronti che spengono prima gli incendi nel raggio (sistema fuoco esistente).
- **Avamposto:** ~~torre isolata che evolve Corpo di guardia e Stazione di posta~~ → **implementato su branch il 09/11/2026, vedi MIL-RES-01** (upgrade delle torri isolate; il Corpo di Guardia si fonde nella Caserma).
- **Municipio:** funzioni amministrative → progettate in FISCO-01 (10/11/2026).
- **Gilda:** assorbe la Casa delle Corporazioni.
- **Scriptorium (Chiesa L2):** progettato in [SCRIPT-01](#2026-11-13--script-01--scriptorium-la-scuola-degli-scolarizzati) (13/11/2026).
- **Annessi civici:** Bagni pubblici L1–L3, Lavatoio (civico L1 o upgrade del Pozzo), Approdo fluviale, Cortile domestico (upgrade delle case), Giardino dei semplici (annesso di Chiesa L2 / Ospedale), Carbonaia (annesso del Taglialegna). Palazzo del Balivo → FISCO-01, modelli su `feature/bargello-balivo`.
- **Seguiti aperti:** Colombaia sul montaggio `roof` di `ROOM_EXTERIOR`; reclutamento dei cavalieri sullo stock reale dei cavalli; suono della campana; cosa legge il Prestigio.
- **Scartati, da non riproporre:** Ghiacciaia, Dogana, Stazione di posta (→ Avamposto), Scuola autonoma, Casa delle Corporazioni autonoma, Torre campanaria (→ Campana).

## Falconiera e Prestigio (05/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/falconry`:** stanza Falconiera (caccia: cibo), voliera sul tetto via `ROOM_EXTERIOR`, valore Prestigio del castello.
- **APERTO, da decidere:** cosa legge il Prestigio (diplomazia, cavalieri, popolazione); la Colombaia resta da spostare sul montaggio `roof` di `ROOM_EXTERIOR` come la voliera.

## 2026-11-06 — CI P1 orchestrazione browser e riduzione duplicati

- **P1 · IMPLEMENTATO SU BRANCH `chore/ci-p1-browser-dedup-20261106`:** 25 concurrency group separate per workflow/PR; eliminati tre full deterministici ridondanti; Asset Lab unico proprietario dell'audit visuale, con scope per file; cinque installazioni Chromium unificate da composite + cache Playwright 1.56.1; WebGPU scope renderer + PR/manuale; rimosse copie del save-safety e guard contestuale.
- **P1 · QA IN PR:** `qa/ci-p1-regression.cjs` e workflow GitHub da verificare; non cancellare i test QA, non ridurre runtime/economia/governance.
- **P2 · APERTO:** misurare tempi e cache hit nel periodo successivo, valutare Playwright screenshot coverage end-to-end su navigazione multi-PR. Conservare esecuzione periodica P0 full.



## 2026-11-06 — Logistica locale visuale sui piazzali (branch `feature/local-production-haulage-20261106`)

- **IN BRANCH / DA VERIFICARE:** animazione automatica dei carretti dai luoghi di produzione con quantità realmente trattenuta dal signore (taglialegna/cava/miniera/mulini, ove l'economia rilascia scorte, e bonifica forestale) fino a un piazzale connesso da strade finite. Scelto il piazzale più prossimo sulla rete viabile; carico → viaggio → scarico → ritorno vuoto, scorte contabilizzate solo dal ledger originale.
- **LIMITI DELLA PR:** nessuna spedizione per beni privati/solo mercato; se un sito o piazzale è isolato non vengono disegnati mezzi fittizi. Non è un sistema di trasporto materiale a latenza né richiede acquisto o staffing di un carrettiere. Migliorie eventuali: pedoni di carico/scarico, capienze per singolo deposito, visualizzazione dei trasferimenti del mercato, tabelle rotte e ETA per ogni sito.
- **QA:** `qa/haulage-regression.cjs`; reimpiego di `ConquerVehicles` invece di un secondo pathfinder.


## 2026-11-06 — P0 semplificazione GitHub Actions (branch `chore/ci-p0-consolidation-20261106`)

- **P0 · SU BRANCH:** 11 YAML ritirati (10 branch-only per Civil/Clay/Urban/Events/Sound e un job monouso di cancellazione branch); test conservati, nessun ref GitHub eliminato.
- **P0 · SU BRANCH:** rimpiazzato full suite per ogni PR con cinque smoke per modifiche isolate, full obbligatorio in CI quando sono modificati i moduli condivisi ad alto rischio, full manuale/settimanale. Copertura locale e QA dei singoli sottosistemi invariati.
- **P0 · INVARIATI:** integrità runtime, salvataggi, economia e governance documentale.
- **P1 · APERTO:** deduplicazione cross-workflow, Playwright/WebGPU/Asset Lab, cache e cancellazione dei job superseded. Verificare guardrail sui check per merge, dopo pubblicazione PR.


06/11/2026 — Integrazione #155: fixture CIRCLE aggiornata a torri W2 esplicite per i granai e relativo towerTier; le W1 non ammettono granai secondo la nuova regola. Nessuna variazione alle scorte o alle regole CIRCLE.

## Latrina nelle torri W1 e stanze delle torri piccole (05/11/2026)

- **IMPLEMENTATO SU BRANCH `fix/latrine-towers`:** la latrina passa dalle sezioni costruite W1 alle torri W1 in pietra (piano 2, sbalzo sulla faccia esterna libera). Le torri W1 accettano Colombaia (ultimo piano), Latrina, Prigione, Tesoro e Armeria, con la scala a chiocciola che resta.
- **APERTO:** le correzioni di ordinamento 2.5D dello sbalzo vanno tolte quando il 2.5D sarà dismesso (branch `retire-25d-renderer`); la cattura 3D del Lab ignora la rotazione; un'apertura nel muro tra stanza e sbalzo; un avviso quando un salvataggio perde una latrina da una sezione costruita.

- **APERTO:** nella torre rotonda W1 entrano meno sedili dei tre previsti (stanza di 0,73 U); un'apertura nel muro tra stanza e sbalzo; un avviso quando un salvataggio perde una latrina da una sezione costruita.


06/11/2026 — Integrazione PR #175: riallineata a main b62d0b9 (#173/#174). Risolti conflitti preservando rampe, H4 e torre lignea. Corretto il test costiero intermittente: fixture con seedRand reale, prima assente (3 fallimenti su 20); nessuna modifica al runtime costiero.

## 2026-11-05 — P0: Piazzale deposito e Logging Camp (branch `feature/founding-storage-yard-20261105`)

- **P0-05 · PRODUZIONE LEGNO — FIX IN BRANCH:** con un piazzale e camp attivo almeno un L1 è assegnato prima dei cantieri, evitando produzione zero durante costruzioni simultanee; accantonamento nel magazzino iniziale della quota non venduta, superando il vecchio limite target 70 con scorte iniziali 200; eccedenza al mercato senza duplicazioni. L'output si vede nel pannello del taglialegna e dell'economia. Logistica dei popolani/carrettieri ancora fuori scope.
- **P0-03 / P0-05 · PIAZZALE — IN BRANCH:** spawn garantito solo quando esiste una collocazione edificabile entro 7U dal pozzo; 2×2U, inventario fondativo nel ledger unico, espansione fino a 6×6U, comando nell'ispettore, altra costruzione tramite paletta Produzione, compatibilità salvataggi vecchi.
- **QA in PR:** `qa/storage-yard-regression.cjs`; rischio residuo da collaudare a vista: terreno complesso/biomi e disegno World3D.


## 2026-11-05 — Fix forestry L1 (branch `fix/forestry-l1-clearing-cost-20261105`)

- **P0-02 · FORESTE — IN IMPLEMENTAZIONE SU BRANCH:** nuova azione «Rimuovi foresta» nel Terraforming, lavoro L1 pagato, durata proporzionale alla superficie realmente alberata, apertura di una radura persistente e riconoscimento di legname nel ledger economico al completamento. Non equivale a tree depletion automatica da parte dei Logging Camp; quest'ultima rimane aperta.
- **P0-05 · LOGGING CAMP — FIX SU BRANCH:** costo di costruzione 5 legname e 35 oro, non 25 legname. Lavoratori e produzione ordinaria del Logging Camp non sono cambiati.
- **QA dedicata:** `qa/forestry-regression.cjs` (ghost e coda non istantanei, prevenzione doppio impiego, sabato/domenica, salari, legname una sola volta, persistenza). Esecuzione CI da verificare dopo PR.


Fogli provini dell'audit: impaginazione a griglia per le categorie e sfondo neutro sulle celle vuote (branch `fix/audit-sheet-grid`). **APERTO:** il simbolo «Her 2» dell'araldica è quasi invisibile nel foglio (difetto preesistente, non toccato).

## 2026-11-05 — ARTE: opere commissionabili e decorazione delle stanze

**09/11/2026 · PARTE GRAFICA SU BRANCH `feature/arte-graphics` (non in main):** 19 archetipi in `ConquerArtModels` (ART-251105-01, grafica) e ancoraggi a parete/pavimento per stanza con `ConquerCutawayFurniture.artSlots`/`artFits` (ART-251105-02); colori scelti alla commissione tramite slot colore e `ConquerArtColors` (D-ART-COLORS-261109), già applicabili nel cutaway e provabili nel Lab; QA `qa/art-regression.cjs`. Varianti di forma rinviate. **Ancora aperti:** commissione (03), inventario persistente (04), rimozione/ricollocazione (05) e il rendering delle opere esposte sugli ancoraggi, che dipende da 03/04; da valutare se gli arredi decorativi esistenti (arazzo araldico, drappi) cedano il posto alle opere esposte.

**APERTO · SOLO BACKLOG (nessuna implementazione o QA attestata).** Sottosistema separato da personaggi speciali e ricerca scientifica. Dettaglio canonico: [ARTE nel backlog Builder/Manager](../feature-backlog.md#2026-11-05--arte--commissioni-esposizione-e-circolazione-delle-opere).

- **A-P0 (ART-251105-01…05):** catalogo quadri/arazzi/sculture; slot compatibili nelle stanze; azione «Commissiona opera d'arte» con oro e tempo; inventario individuale persistente; rimozione e ricollocazione.
- **A-P1 (ART-251105-06…07):** valutazione Galleria/Atelier come funzioni delle Built Sections, non edifici autonomi; autori, qualità, provenienza e prestigio (formula da decidere).
- **A-P2 (ART-251105-08…09):** vendita e donazione a feudi/regni stranieri con effettivo trasferimento di proprietà; dipendenze da ledger economico, commercio e diplomazia condivisi.
- **Vincolo:** gli asset decorativi riutilizzano cutaway/furniture/Asset Lab, mentre ogni opera commissionata è un bene univoco, persistente e collocabile in un solo slot. La commissione non richiede obbligatoriamente un Atelier.

## 2026-11-05 — Builder / Castello: upgrade architettonici richiesti

**Richieste aperte al 05/11/2026 — non implementate da questo aggiornamento.** Il dettaglio canonico dei task e degli ID è in [feature-backlog.md](../feature-backlog.md#2026-11-05--builder--castello-upgrade-architettonici-richiesti).

- **Mura/camminamenti:** BC-251105-01 scala lignea e 02 scala lapidea **implementate su `feature/bc-scale` (PR aperta, non in main)**: upgrade del muro T2/T3, accesso wall-walk per le truppe; seguiti aperti: variante per palizzate, salita animata gradino per gradino, uso da parte dei civili. 03 edifici addossati; 04 merlature doppie (distinte dallo stile a doppia falda esistente), su branch feature/double-crenel: merlo doppio (11011011) e doppia fila interna; estensione a porte e torri fuori scope.
- **Torri:** BC-251105-05 inner roof; 06 torre lignea H2 con frame (PR #175, branch); 07 torre W2 × H4 **su branch `feature/tower-w2-h4`** (solo quadrata in pietra W2 indipendente; residui: bilanciamento assedio di scale, gittata e crollo dei piani a quota H4).
- **Coperture:** BC-251105-08 75° (in PR su `feature/roof-pitch-75`, il set 30°/45°/60° è in main); 09 tetti Longhouse; 10 tetti edifici addossati.
- **Ambiente:** BC-251105-11 giardino → deciso **orto di corte** (annesso del Municipio, +2 cibo/giorno lavorativo anche in assedio): implementato su `feature/orto-di-corte`, in attesa di merge. Seguiti possibili: lavoratori dedicati, stagionalità della resa.
- **Terreno/percorsi:** BC-251105-12 rampe per collegare quote e superare pendii ripidi; 13 scalinate pedonali sui dislivelli delle colline, con raccordi a terreno e terrazzamenti. Requisiti di navigabilità/pathfinding e QA; **distinte** dalle scale per i camminamenti delle mura (01/02). Stato: **IMPLEMENTATO su branch `feature/ramps-stairs`** (06/11/2026, non in main): rampe 2U max 1:4 per pedoni e carri, scalinate 1U fino a 45° solo pedoni; vedi [STATUS](STATUS.md).
- **Dipendenze:** `feat/roof-pitch`, `feature/wood-longhouse`, camminamenti e cutaway; nessun completamento o QA attestato da questo inserimento.

## MARE — Porti e molo (branch `mare`, 02/11/2026)

- **SUL BRANCH `mare`, NON MAIN**: mare al 30% della mappa; Molo in legno di 8U sulla costa con due attracchi esposti da `ConquerPier.moorings(s)`.
- **Navi**: 5 modelli Blender pronti (3 piccole, 2 grandi), solo nell'Asset Lab.
- **Navi in gioco**: flotta di test nel menu DEV (non salvata). **DA FARE**: salvataggio, arrivo/partenza in navigazione, selezione della nave nel gioco, ordine con il renderer WebGL invece del livello sovrapposto, picchi di disegno isolati.
- **Assedio per settori**: mancano dal port di circle l'integrazione con l'assedio di main (magazzini per settore, `captureCircleSector`, `markBreach` alle brecce) e l'aggancio di invalidazione in `settlement-population-navigation.js`; arriveranno con il merge di main. Le brecce nelle mura non sono ancora usate come passaggi verso il settore successivo (solo porte e torri d'assalto). Le torri d'assalto/scale non vengono ancora piazzate dal piano degli assalitori, solo l'ariete.
- **Combattimento, prestazioni**: nell'assedio TEST molti tick da 0,5–1,4 s e picchi di 6–12 s (al caricamento e quando la porta cede): profilare `assaultThink`/`planLegs` e le ricerche di percorso.
- **Combattimento**: scala delle unità decisa (D-060). Picco di 4–9 s quando la porta cede (`breakIn` e ricalcoli d'assalto), anche senza la nuova IA: profilare. I difensori sulle mura non scendono da soli a combattere a terra.
- **Performance**: restano 20–40 ms di passata frontale WebGL (`world3dFrontMs`, include la copia del canvas WebGL sul 2D) e la popolazione a zoom alto; misurare con il pannello visibile e un profilo CPU. `lotKindForHouse` è chiamata centinaia di volte per frame.
- **Personaggi 3D**: fatto per contadini, lavoratori, carpentieri e marinai. **DA FARE**: carrettieri sui veicoli e figure della battaglia navale ancora in 2D; i costruttori stanno solo sul lato verso la camera (con la profondità non serve più); misurare con un villaggio grande di giorno (nel test erano visibili solo 4 abitanti).
- **Trabucco**: DA FARE serventi come unità di combattimento (oggi figure, `crewHit` solo via API), salvataggio con la partita, munizioni, il tiro parte a 9U dal bersaglio (volley) invece che dalla macchina; picchi residui ~200 ms nel tick di combattimento all'avvio dell'assalto (12 percorsi A* in un tick: distribuirli su più frame).
- **Performance**: restano 20–40 ms di passata frontale WebGL (`world3dFrontMs`, include la copia del canvas WebGL sul 2D) e la popolazione a zoom alto; misurare con il pannello visibile e un profilo CPU. `lotKindForHouse` è chiamata centinaia di volte per frame.
- **Personaggi 3D**: fatto per contadini, lavoratori, carpentieri e marinai. **DA FARE**: carrettieri sui veicoli e figure della battaglia navale ancora in 2D; i costruttori stanno solo sul lato verso la camera (con la profondità non serve più); misurare con un villaggio grande di giorno (nel test erano visibili solo 4 abitanti).
- **Abiti da mestiere** (`settlement-wardrobe.js` `ROLES`): **IN MAIN** (#213). Hanno abiti propri i 7 bottegai, muratore, taglialegna, cavatore, minatore, carpentiere navale, pastore, carrettiere, carceriere, marinaio/pescatore. Li indossano al lavoro e nel tragitto; la stagione riempie solo gli slot liberi. **DA FARE**: ruoli ancora senza figura (prete, oste, cerusico, esattori, personale del castello, rimboschimento), che avranno abito e gesto quando nasceranno le figure; cocchiere e nobili restano con i colori fissi attuali.
- **Figure dei ruoli mancanti** (`settlement-staff-people.js`): **SU BRANCH** `feature/new-role-figures`. Hanno una figura il personale delle stanze del castello, il prete, l'oste, le guardie e gli esattori del Bargello, i giudici del Balivo e i boscaioli del disboscamento. **DA FARE**: scolarizzati e chierici fuori dalla chiesa, mercante L4 in viaggio, guardia del levatoio, mugnaio (il mulino ha 0 lavoratori), vignaiolo (nessuna struttura); il personale delle stanze è decorativo e non legato ai posti dell'economia.
- **Animazioni di lavoro** (`settlement-work-anim.js`): **IN MAIN** (#207) vasaio (argilla al tornio), tessitore (spola) e sarto (ago e filo); ora tutti i mestieri delle botteghe L3 lavorano. **DA FARE**: rimboschimento senza figure (solo contorno e percentuale; la pala è pronta e mai usata); nei campi si animano solo gli uomini adulti delle case L1–L2 e solo in aratura, semina e raccolta; vigneto e laboratorio di equipaggiamento hanno lavoratori solo nei conti (nessun edificio).

- **Personaggi 3D**: fatto per contadini, lavoratori, carpentieri e marinai; **carri, carretti, carrozze con cavalli e conducenti come carte depth-tested sul branch `feature/vehicles-depth-cards` (12/11/2026, non merge)**. **Cavallo 2D ridisegnato** (proporzioni, passo, gear) sullo stesso branch, con anteprime in gioco `qa/horse-preview.mjs`; **animali 2D (bestiame e fauna) rivisti allo stesso modo** (13/11/2026: zampe a due segmenti che si piegano a ginocchio/garretto, anche sul cavallo; passo per specie, collo di capra e mucca, Lab `Animali 2D`); **capsuloide per la profondità delle figure** (D-CAPSULE-261113: verticale per le persone, orizzontale per gli animali; bestiame e lupi come carte con capsula e collider; 15/11/2026 anche eventi, giostra con i suoi cavalli, gogna/forca/patibolo, tribunale e personale nelle stanze in cutaway; campo eventi senza fondo verde). **DA FARE**: cavalieri in combattimento e messaggero come carte con capsula orizzontale; prigionieri dietro le sbarre (sbarre in 3D) e lancia della giostra ancora 2D; capsula orizzontale anche per il tiro dei carri; verifica in partita con bestiame vicino a case e cutaway; figure della battaglia navale e staffetta a cavallo dell'Avamposto ancora in 2D; cavalieri in combattimento ancora fuori dal depth buffer (disegnati con `withUrbanFigureOcclusion`); i costruttori stanno solo sul lato verso la camera (con la profondità non serve più); misurare con un villaggio grande di giorno (nel test erano visibili solo 4 abitanti).
- **Mura sulla banchina**: fatto il magnete. **DA FARE**: contorno di selezione alla quota della banchina; porte sulla banchina (torri fatte); muro che continua dalla banchina alla terraferma.
- **Attracchi lungo la banchina**: fatto. **DA FARE**: segnare in gioco gli slot liberi/occupati (oggi visibili solo via `ConquerQuay.berths`).
- **Banchina fuori whitezone**: fatto (parte da dentro, prosegue oltre). **DA FARE**: allo spigolo il lastricato delle due banchine si sovrappone (doppio strato, possibile z-fighting); un unico raccordo d'angolo sarebbe più pulito.
- **Battaglia navale**: dimostrazione nel menu DEV fatta. **DA FARE**: battaglie decise dal gioco (ordini, flotte, regni), vincitore che cattura invece di bruciare, uomini in acqua/scialuppe, legame con Combat/Siege ed economia (perdite, bottino).
- **Equipaggi**: civili e militari fatti (marinai, gabbieri, arcieri, armigeri); **DA FARE** marinai visibili in gioco (dipende dalle navi in gioco), legame con popolazione/economia.
- **DA FARE**: regni stranieri con araldica propria dalla mappa del mondo (oggi 3 segnaposto in `ConquerShips.FOREIGN`); navi ormeggiate agli attracchi e in navigazione; audit Asset Lab + baseline delle navi; ruolo economico del porto (commercio via mare, pesca); interazione con assedio/incendio/demolizione del molo; scatter in contesto porto anche sulla riva; audit Asset Lab del modello.
Prestazioni avvio: texture architettoniche preparate offline sul branch `fix/prepare-architecture-textures`. La regressione visiva nel Lab verifica il rendering dei componenti e delle fortificazioni.

Pulizia asset: rimossi dal branch `fix/remove-fossil-industry-svg` i due set di 24 pose industriali e le due viste base obsolete. Il catalogo conserva le anteprime 3D rotabili.

## Pendenza dei tetti di torri e porte (05/11/2026)

- **IN CORSO su branch, NON MERGE:** pendenza globale 30/45/60° con cambio a pagamento. Dettagli in [STATUS](STATUS.md).
- 30/45/60° in main (PR #157). **75° (BC-251105-08) su branch `feature/roof-pitch-75`, NON MERGE**, con regressione `qa/roof-pitch-regression.cjs` su `roofPitchQuote`.
- Aperti: estendere a case, sezioni costruite e garitte se richiesto.

## Long house in legno W1 / W2 (04/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/wood-longhouse`:** sezione costruita in legno larga W1 o W2, solo P0, con le stanze del piano terra in pietra; modello Blender modulare; costruttore, cantiere, cutaway e Lab.
- **APERTO:**
  - Bilanciamento di costi e giorni (proposta 6 oro / 28 legno per U×larghezza, 1,2 + 0,8 giorni).
  - Lato della porta: oggi sempre sul frontone in A; scelta del lato o porta laterale.
  - ~~Fumo dal foro nel colmo per il focolare~~ — **IMPLEMENTATO SU BRANCH `feature/longhouse-roofs` (09/11):** sfiatatoio sul colmo e fumo in 2.5D; nel renderer WebGL il fumo è quello della passata 2D (da verificare).
  - **Coperture (BC-251105-09) IMPLEMENTATO SU BRANCH `feature/longhouse-roofs`:** scandole, paglia, zolle erbose. Aperto: costo/tempo del cambio di copertura (oggi gratuito e immediato); effetto della paglia sugli incendi (`settlement-fire.js`) da decidere.
  - Puntoni esterni che sporgono 0,1U oltre la sezione: verificare gli attacchi a mura e torri.
  - Lab: lo stage delle sezioni larghe (anche la sala larga in pietra) mostra quasi vuoto il cantiere al 25/50/75% (difetto preesistente).
## Mastio W4 · 3U con più stanze per piano (03/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/keep-w4` (NON MAIN, prototipo da provare):** tier W4 solo per torre quadrata in pietra, uno per insediamento, mastio automatico a fine cantiere; pianta per piano (Sala / 2 metà / 1+2 / 4 quarti), tramezzi bassi con porte nel cutaway, una scala per piano; stanze che restano sul loro piano quando cambia la pianta.
- **APERTO:** bilanciamento di costi e giorni (proposta 240 oro / 330 pietra / 75 legno, 18 giorni); scale tra piani più adatte di una scala a pioli; un ingresso rialzato in scala con la facciata 3U; occupanti e IA che attraversano le porte dei tramezzi; garitte a guglia che nel Lab mostrano solo le bandiere (anche sulla T3, difetto preesistente); baseline dell'audit da aggiornare con Playwright.


## Portico delle sezioni W1 (03/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/built-portico`:** un solo layout del porticato per 2.5D, World 3D e cutaway; archi sotto il solaio del piano sopraelevato; portico visibile nel cutaway 3D. Sotto il portico solo stalle, officina degli armaioli, magazzino e corpo di guardia (proposta: l'utente ha indicato stalle e armaioli, le altre due sono da confermare).
- **IMPLEMENTATO SU BRANCH (04/11):** loggia vera in World 3D (piano terra arretrato, pilastri e archi, piano rialzato sopra), anche nel cutaway.
- **IMPLEMENTATO SU BRANCH (04/11, sera):** una stanza arredata per campata, camminamento percorribile lungo i pilastri, visitatori fermi sotto il portico, «Portico» nel pannello.
- **APERTO:** loggia anche nel 2.5D (oggi archi ritagliati nella facciata); figure di lavoro fisse nelle stanze (stalliere, armaiolo) come le guarnigioni del cutaway; cavalli nelle stalle; il box della stalla (0,54U) non entra nella profondità utile (0,56U meno margini) e viene saltato; arredi di notte in piena luce; loggia nell'audit del Lab (oggi cattura il 2.5D); bottega/mercato sotto portico se si vorrà il commercio.
## Campana d'allarme (04/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/alarm-bell`:** allarme che si propaga dalle campane; upgrade `bell` delle torri T1–T2 a falde; campanile su `ROOM_EXTERIOR` (`mount:'roof'`).
- **APERTO:**
  - **Colombaia:** spostare la lanterna sul montaggio `roof` di `ROOM_EXTERIOR` dopo il merge di questa PR.
  - **Falconiera:** nascerà sullo stesso montaggio ed è già esclusa dal tetto con campana (`APEX_ROOMS`).
  - **Suono:** il rintocco udibile non è ancora collegato al motore audio.

## Scuderia militare (04/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/military-stables`:** capienza delle stalle per U nelle sezioni costruite W1 (mai nelle sale larghe W2), cavalli persi con la stalla catturata, macellazione dei cavalli di riserva quando manca il cibo, risposta dei corrieri su un cavallo fresco, arredo militare nel cutaway.
- **NON FATTO (scelta dell'utente):** rimonta (riproduzione dei cavalli) e consumo di foraggio.
- **APERTO:**
  - Il reclutamento dei cavalieri (`ConquerCombat.recruitKnight`) legge la capienza delle stalle e non lo stock reale dei cavalli: un cavaliere si recluta anche senza cavalli in stalla.
  - Elemento esterno (recinto o abbeveratoio) eventualmente via `ROOM_EXTERIOR`.

## Cisterna (04/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/cistern`:** stanza al piano terra delle torri in pietra W2–W3, sempre piena; acqua per 60/120 persone quando l'assedio taglia fuori i pozzi; punto d'acqua della catena dei secchi alla porta della torre; arredo nel cutaway.
- **APERTO — esterno della torre (attende il meccanismo stanza→esterno del branch `feature/room-exterior-latrine`):** quando c'è una cisterna la torre dovrebbe mostrare: **gronda** lungo il bordo del tetto a falde (sui tetti merlati, doccioni nel parapetto); **pluviale** lungo la facciata fino al piede, in linea con l'imbocco già modellato sopra la vasca (`cisternTank`, angolo posteriore); **bocca di presa / piccola vera** in pietra accanto alla porta del piano terra, dove la catena dei secchi attinge (`cisternTaps`).
- **APERTO:** effetto della sete sulla resa o sul morale nel ciclo d'assedio P2 (`siege.thirstDays`); torri senza porta al piano terra (mastio con porta rialzata, torri secondarie): oggi le donne attingono al piede della torre sul lato frontale.
- **FUTURO, non in questo branch:** Presidio antincendio come upgrade di Pozzo e Cisterna.

## Colombaia (04/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/colombaia`:** stanza Colombaia all'ultimo piano delle torri in pietra T2/T3 L2–L3 a falde; lettere per piccione 4× più veloci e risposta senza corriere di ritorno; lanterna sul tetto, arredo cutaway, voci nell'Asset Lab.
- **APERTO:** avvisi rapidi tra avamposti e castelli (aspetta Avamposto / Corpo di Guardia, usare `ConquerDovecote`); migrare la lanterna sul contratto `ROOM_EXTERIOR` quando entra in `main`; Falconiera e Campana d'allarme sullo stesso slot sotto il tetto; spostare la colombaia al nuovo ultimo piano quando la torre sale di livello invece di toglierla; piccione in volo come modello 3D nel World 3D.

## Infermeria nelle sezioni costruite (04/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/infirmary`:** stanza Infermeria (W1 piani 1–2, W2). Ha letti, personale pagato, ricovero dei caduti nella zona gialla con il 60% di sopravvivenza, guarigione dei feriti al 25% al giorno e +1 settimanale di felicità L1/L2 quando la copertura è di un letto ogni 40 abitanti.
- **APERTO:**
  - Epidemie: non esiste ancora un modello dati. Quando arriverà, l'infermeria dovrà ridurne il rischio e la durata tramite `ConquerInfirmary.status().free`.
  - Figure di cerusico e inservienti nel cutaway (oggi il personale è solo economico).
  - Barelle animate che portano i caduti in infermeria.
  - Avviso al giocatore quando una truppa è persa o dimessa.
  - Giardino dei semplici come annesso: fuori scope.

## Elementi esterni delle stanze e Latrina (04/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/room-exterior-latrine`:** il meccanismo `ROOM_EXTERIOR` (D-ROOM-EXT-01) e la latrina a sbalzo al piano 2 delle sezioni W1, con igiene della guarnigione come bisogno secondario.
- **APERTO, per altri owner:**
  - **Colombaia:** montaggio `roof`.
  - **Cisterna:** montaggio `eave`, gronda o pluviale.
  - **Combattimento:** infiltrazione dal condotto della latrina in assedio (precedente storico: Château Gaillard, 1204).
  - **Ospedale:** cura dei malati letti da `ConquerSiege.sickShare()`.
- **APERTO, da decidere:** ~~latrine nelle torri~~ (fatto il 05/11: solo torri W1, vedi sopra); un avviso quando un salvataggio perde una latrina che non entra più per una struttura costruita davanti.

## Cucine solo nelle sezioni costruite (03/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/kitchen-built-only`:** cucina solo al piano terra di sezioni W1 e sale larghe W2; niente torri né porte. I salvataggi perdono al caricamento le cucine in torri e porte.
- **APERTO:** avviso al giocatore quando un salvataggio perde una cucina; eventuale bilanciamento dei pasti per sezione.

## 2026-11-03 — Combat: separazione presentazione completata

- **Implementato su combat e verificato localmente:** canvas tattico, fog/zone, figure/HUD ed effetti in settlement-combat-render.js; regole prive di Canvas. Il precedente residuo di separazione dell'overlay non richiede più di conservare la branch dopo la promozione.
- **Accettazione:** 118 regressioni PASS; cinque scenari con trace grafici identici; confronto browser con pixel overlay identici, Builder e /camp senza errori.
- **Fuori scope:** ulteriori refactor della UI/input, risoluzione avvisi e drift della baseline Asset Lab, nuove meccaniche o figure 3D.

## Cutaway per piani (03/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/cutaway-floors`:** un piano per volta con ▲ ▼ sopra l'edificio e nell'ispettore, per castello (torri, porte, sezioni) e Municipio (2–3 piani).
- **APERTO:** piani alti arredati di taverna e gilda; arredi per piano del Municipio (branch CRIME: una stanza per piano); stato «Cutaway · piano N» nel Lab.

## 2026-11-03 — Audit hardening, CANS e combat

| Branch | Recupero verificato | Residuo |
|---|---|---|
| audit-hardening | Telemetria remota disattivata, diagnostica locale e CI; salvataggi già #93 | Eventuale nuova telemetria autenticata richiede progetto separato |
| cans | Skeleton logico puro, 11 test, specifica e CI | Adapter al gioco, navigazione/animazioni/persistenza reale ancora da sviluppare |
| combat | Regole/pattuglie e disegno popolazione già presenti | Separare overlay tattico conservando tutte le feature correnti; branch mantenuta |

La presenza del motore CANS non chiude i requisiti di popolazione in interni o di movimento tra arredi. Nessun caricamento automatico o cambiamento di gameplay introdotto.


## 2026-11-03 — Residui dei tre branch selezionati

| Branch | Residuo da recuperare | Esito |
|---|---|---|
| assedio | Nessuno dello skeleton storico | Coperto da #61; conservare modello danni attuale e Circle |
| events | Nessuno: diff vuoto contro base comune con main | Coperto da #78 e successive estensioni #110 |
| feature/knights-messenger-caravans | Nessuno compatibile con D-046 | Coperto da #96 in 2D e #105 per convogli/ledger; vecchio 3D escluso |

18 suite pertinenti superate. Le tre branch sono ridondanti e candidate alla rimozione con controllo del commit esatto. ROADMAP e DECISIONS invariate: nessuna nuova decisione di gameplay.


## 2026-11-03 — Priorità esplicite per consolidamento branch

| Priorità | Branch | Stato / prossimo passo |
|---|---|---|
| P0 | bridge | Già coperta da #73; preservare i miglioramenti successivi di main |
| P0 | circle | Riconciliata su main corrente, QA locale 67/67; pubblicazione e CI prima della promozione |
| P0 | jobmanager | Coperta da #98–99; non duplicare D-049. D-051 decisa: campi solo L2 |
| P0 | knights | Renderer 2D già identico su main, #96; 3D escluso da D-046 |
| P2 | messages | Integrare dopo riconciliazione del runtime e documentazione |
| P3 | Tutte le altre branch senza PR | Verificare se i residui sono ancora pertinenti; niente recuperi automatici |

Circle: niente resa automatica del feudo; conquista di settore solo con presenza terrestre ostile incontestata per mezzo giorno simulato, riconquista con difensori. Bottino solo dalle scorte di assedio assegnate alle stanze; ledger economico del villaggio separato e invariato.


## Piazze dei pozzi — municipio e gilda (branch `feature/townhall-guild`, 30/10/2026)

- **IMPLEMENTATO SU BRANCH, NON MERGE:** municipio e gilda L1–L3 legati a un pozzo (uno per tipo e per pozzo, entro 9U), modelli Blender, cutaway, cantiere, crollo; mattoni/argilla applicati a tutti i modelli civici.
- **APERTO:** effetti di gioco (tasse e decreti dal municipio del centro, mestieri e botteghe L3 dalla gilda), lotti Voronoi propri, annessi di piazza; modalità multi-cella del Lab per i cantieri (bitmap riusata).
## Villaggio — più pozzi (branch `feature/multi-wells`, 30/10/2026)

- **IMPLEMENTATO SU BRANCH, NON MERGE:** pozzi successivi come centri di espansione con strada principale verso il fondatore; centro villaggio designabile dall'ispettore; nomi di quartiere/borgata salvati e mostrati sulla mappa. Contratto D-056.
- **APERTO:** raggio di crescita proprio per ogni quartiere (oggi comune a tutti i pozzi); nome del villaggio modificabile dall'ispettore del centro; effetti di gioco del centro oltre a etichetta e meta degli emissari (mercato, feste, tasse); scelta di un nuovo fondatore invece dell'azzeramento quando si demolisce il primo pozzo.

## Economia urbana autonoma — scheletro consolidato (02/11/2026)

- **FATTO (solo codice isolato):** moduli in `src/economy/` per botteghe L3, beni e prezzi, con README e test di base.
- **DA FARE:** collegamento al runtime, case/popolani, calendario, persistenza, risorse effettive, commercio/importazioni e test funzionali. Nessuna funzione economica attivata da questo merge.

## CRIME — criminalità, ordine pubblico e sommosse (02/11/2026)

- **C-00 — IMPLEMENTATO SU BRANCH `feature/crime-skeleton` (solo sandbox):** `/crime/`, motore deterministico disaccoppiato, metriche criminalità / ordine / tensione, progressione e recupero in cinque fasi, politiche sociali e repressive, flag stanza/annesso per guardia, prigione e ospizio, fixture gogna/forca/tribunale, cronaca, storico e salvataggio isolato, test `qa/crime-regression.cjs`.
- **C-01 — APERTO:** sorgente unica per popolazione, felicità, tassazione, razioni e assistenza, senza ledger CRIME alternativo (`ConquerGame` + `ConquerEconomy`).
- **C-02 — IMPLEMENTATO SU BRANCH `feature/crime-buildings` (Builder):**
  - Municipio con una sala per piano, fino al livello civico (consiglio, tribunale da L2, guardia, prigione), arredate nel cutaway.
  - Capienze: prigioni solo al piano terra, 5 detenuti per cella, guardia 4 per unità di stanza.
  - Ospizio come annesso della Chiesa L2, con modello Blender.
  - **APERTO:** personale e routine delle guardie, lettura dal salvataggio in `/crime/` (adapter, vedi C-01).
- **C-03 — IMPLEMENTATO SU BRANCH `feature/crime-buildings`:**
  - Gogna (1 × 1 U), forca (2 × 1,5 U) e patibolo (2,5 × 2 U) collocabili come `eventVenue`, con cantiere, costo e modelli Blender `justicePillory` / `justiceGallows` / `justiceScaffold` nel Lab (*Edifici · Giustizia*). In `/crime/` il patibolo è un flag separato dalla forca.
  - **QA (#139):** audit del Lab completato e baseline aggiornata per i nuovi asset CRIME.
- **C-04 — AVVIATO NELLA PR #139:** tribunale in seduta nel cutaway del Municipio (giudici, cancelliere, prigioniero tra due guardie, pubblico) con costumi di ruolo; persone decorative e provvisorie, sostituibili con `ConquerCourtPeople.setOccupancySource`.
  - Gogna occupata e «giorno di giustizia» su forca e patibolo con boia, magistrato, guardie e folla (sobri).
  - Prigioni occupate nel Municipio e nel castello.
  - **APERTO:** eventi fisici di proteste, arresti e detenzione nelle routine dei popolani; sommossa e rivolta risolte con pattuglie e `ConquerCombat`, senza secondo motore di battaglia.
- **C-05 — APERTO:** bilanciamento, logiche punitive individuali, effetti del giudizio/giustizia, persistenza unica, serie storiche e indicatori nel Centro di controllo, regressioni browser/end-to-end.
- **DIPENDENZE:** M0 economia e popolazione vere → contratti funzioni civiche e guardie → routine e ordine pubblico → esiti militari. Sandbox C-00 non anticipa lo stato implementativo di C-01–C-05. [Design, confini e QA](../crime.md).


## Militare — accampamenti (branch `feature/tent-livery`, 30/10/2026)

- **IMPLEMENTATO SU BRANCH, NON MERGE:** livree a schema dei padiglioni; kit Blender del campo (canadese, tenda di compagnia, tettoia, botti, sacchi, linea dei cavalli, palizzata e porta); bivacco notturno organizzato in `/camp`; accampamento militare come struttura del Builder, dimensionato dall'esercito e fortificabile (steccato → palizzata con porta); tutto nel Lab.
- **IMPLEMENTATO SU BRANCH `feature/camp-spikes` (18/11), NON MERGE:** palizzata del campo rifatta (pali sbozzati, traverse legate, puntelli, terra di scavo); pali anti-carica (`campStakes`) e cavalli di Frisia (`campCheval`) come quarto livello di fortificazione (anello esterno + ingresso a gomito); dal 19/11 anche come strutture del Builder in tutto l'insediamento (`stakeRow`, `chevalFrise`, voce «Opere campali» della nuova interfaccia); nel Lab. **Aperto:** ostacolo per il pathfinding e le collisioni delle unità, effetto sulla cavalleria in carica (stop/danno), passaggio delle truppe dal varco a gomito, usarli anche nel campo d'assedio e nei fortini dei fuorilegge.
- **ANCORA APERTO:** collegare l'accampamento alle truppe reali (oggi l'esercito è impostato a mano nel pannello); controllo collisioni quando il lotto cresce; sentieri disegnati; cavalli 2D alla linea; fossato, terrapieno e torrette di legno come livelli successivi; effetti di gioco (riposo, morale, difesa, assedio dell'accampamento); palette tessile dei colori (garanza, guado, panna, ocra, carbone) al posto delle tinte primarie.

## Castello — ingresso rialzato del mastio (02/11/2026, S-08)

- **IMPLEMENTATO SU BRANCH `feature/mastio-entrance`, NON MERGE:** porta del mastio al primo piano, piano terra cieco; scala di legno → scala in pietra lungo la facciata; levatoio accessorio su entrambe che, alzato, chiude il mastio a chi è a terra (richiamo dei civili compreso). Contributo a S-08 (rifugio finale), che resta PARZIALE.
- **IMPLEMENTATO SU BRANCH (seconda tappa):** levatoio automatico con i nemici a 9U; porte del mastio sul cammino di ronda sbarrate col battente alzato; scala come ostacolo per chi cammina; scala di legno e battente incendiabili, scala bruciata ricostruibile; civili richiamati che salgono la rampa visibilmente. Ariete sul battente escluso per scelta (D-MASTIO-01).
- **IMPLEMENTATO SU BRANCH (terza tappa):** mastio senza porte sul cammino di ronda; battente bruciato che lascia il vuoto; scala a pioli calata/ritirata dagli occupanti con scala o battente bruciati.
- **IMPLEMENTATO SU BRANCH (quarta tappa):** scala d'assalto contro la porta del mastio; battente con resistenza 60 abbattuto a colpi d'ascia (le torce lo bruciano); gli assalitori entrano e il mastio risulta violato.
- **APERTO:** esito dell'ingresso nel mastio (mischia con gli occupanti, resa/conquista, legato al P0 assedio); difensori che respingono la scala; disposizione degli assalitori in cima; `founding-regression` instabile anche su `main` (limite 100 ms).
- **APERTO (storico):** scale d'assalto contro il pianerottolo (serve un tratto di scalata verso `layout().landing`, fuori dal modello `{wallId,t}` del cammino); soldati difensori che usano la scala esterna per entrare nel mastio; resti carbonizzati della scala bruciata (oggi sparisce); drappo araldico del mastio L2 spostato sopra la porta invece di sparire.

## Castello — garitte e forme delle falde (02/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/bartizans`, NON MERGE:** variante `bartizan` (nessuna / merlate / guglia) per le torri grandi T3 quadrate e rotonde in pietra: quattro garitte d'angolo su mensole, 3 tiratori ciascuna con colpo al piede della torre 0–1U, bandiera sulle guglie. Variante `roofShape` (piramide / 2 falde / 4 falde con colmo L/2) per le torri quadrate col tetto a falde, solo estetica, due bandiere quando c'è il colmo.
- **APERTO:** garitte e falde nuove solo nel render 3D (il fallback 2.5D disegna le falde ma non i corpi delle garitte); garitte su torri a D; orientamento del colmo indipendente dalla rotazione della torre; garitte nel render 2.5D della galleria del Lab («Nel gioco»).

## Castello — muri sui pendii (02/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/walls-on-slopes`, NON MERGE:** muri T1 su pendii dolci e scoscesi, T2 solo dolci, T3 solo in piano; il muro sul pendio è una scala (una pedata ogni 0,12U) col parapetto merlato continuo; cammino di ronda, pattuglie, cantiere e brecce sul gradino.
- **APERTO:** soldati in combattimento sul cammino di un T2 in pendio (altezza ai nodi); scale d'assalto contro un T2 in pendio; fallback 2.5D a bande senza Castle 3D; ballatoio e caditoie su muri in pendio (oggi tolti).

## Castello — porta piccola (30/10/2026)

- **IMPLEMENTATO SU BRANCH `feature/small-gate`, NON MERGE:** porta in pietra 1×1U, L1–L2, poco più alta del muro, con saracinesca, ante, torce e stendardi in scala; costo ×0,6 del corpo di porta. Piano alto a graticcio (L2), falde trasversali, cutaway delle porte a due facce.
- **APERTO:** il piano a graticcio non brucia come legno (solo il tetto); 2.5D senza graticcio (mostra la porta in pietra); avviso `danno-visibile` del Lab sul portone incrinato/sfondato della porta piccola (portale più piccolo della soglia); ponte levatoio davanti alla porta piccola da provare su un fossato; instabilità dell'audit (due stati di render alternati senza cambi di codice).

## Castello — semitorri e torri a D (30/10/2026)

- **IMPLEMENTATO SU BRANCH `feature/half-d-towers`, NON MERGE:** semitorre aperta alla gola (T1 piccola, T2 media) e torre a D (T2 media, T3 grande) in pietra; aggancio al muro con retro sul muro e fronte sul lato del puntatore; D sui fianchi della porta con il retro allineato. Semitorre con scala a pioli e botola a ogni piano. Cutaway della D. Costi per forma (tonda ×1,5, D ×1,25, semitorre ×0,5).
- **APERTO:** arredi sui solai della semitorre; collisioni e navigazione usano il rettangolo che le contiene (gli angoli davanti alla D sono pieni); semitorre e D a metà di un muro esistente (oggi solo alla fine di un muro, come le altre torri). Palette clay: monconi, corone spezzate e macerie restano grigi per tutte le torri.

## MARCH — Attacco e campagna militare (skeleton 30/10/2026)

- **SUL BRANCH feature/march-skeleton, NON MAIN**: pagina /march/ e motore UI-independent per spostamento, approccio a un feudo, razzie parziali con bottino, fase assedio, ritirata volontaria senza rollback, vittoria d'assalto simulata solo per test e annessione esplicita. Regressione qa/march-regression.cjs disponibile; CI/browser non ancora certificati.
- **DA INTEGRARE**: world map/feudi reali e salvataggio condiviso; Company con unità del Combat Engine; risoluzione razzie e assalti con danni e scorte reali; accessi, campi, logistica e fame via ConquerSiege; occupazione/governatore e passaggio al Feudo. Non introdurre una seconda economia o nuovi algoritmi indipendenti di assedio.
- **Regole approvate**: razzia e distruzione parziale senza obbligo di completare l'invasione; ritiro sempre possibile; espugnazione ≠ conquista; annessione solo per scelta espressa del giocatore. [Specifica e criteri](../march.md).

## Triage prevalente — 30 ottobre 2026 · ref `main` `cf569992`

> [**AUDIT COMPLETO 30/10**](AUDIT-2026-10-30.md) prevale per la presenza effettiva sul codice rispetto alle sezioni storiche **23–29 ottobre** qui sotto. Non cancellare i vecchi requisiti: le loro note «branch/non su main» sono documentazione storica alle date indicate.

- **FATTO SU MAIN:** #61 danni strutturali, #65 cutaway arredato, #77 cantieri grafici a fasi, #78 eventi 3D, #82 Asset Lab audit, #86–97 ponti/guardaroba/UI/asset/civici/audio/cavalieri/fix GPU/renderer; #98 lavoro **L1 meccanicamente necessario nei cantieri**; #99 routine maschili/femminili; #101 commercio L3 e operatori civici; #105 unico gestore convogli; #108 veicoli 2D; #103 **Centro di controllo a nove viste e serie storiche, merged il 30/10**; #102 sala 2U, #104 legno 3D, #106 scale T1, #107 parapetti. Non proporre come implementazioni da zero.
- **23 ID Builder:** **15 CORE MAIN / 8 PARZIALI**, vedi [owner Builder](../feature-backlog.md). **P0-04 e P1-11 promosse a core** per #98 e #101. **P2-17** resta parziale: locanda/chiesa con operatori sì, **income/bonus non simulati**. I vecchi "No services or economic effects" riguardano gli *annessi*.
- **Incendio delle case (branch `fix/house-fire-collapse`, NON MERGE, D-058):** le case L3/L4 lasciate bruciare restavano in piedi al 2%: ora crollano a fine combustibile. **Da valutare:** se anche le fortificazioni in legno debbano crollare a fine incendio (oggi dipende solo dal danno).
- **Assedio:** S-05/13/16/25 core danni e portone ora **merged #61**; fuoco/scale/macchine/legno già in runtime. Restano **S-01/02/03/04/10/15** come ciclo strategico (blocco rifornimenti, fame→resa automatica, campo persistente, IA). **`No automatic surrender in P0` su main**.
- **Economia residua:** `mine` produce `stone` (non `metal`), `workshop` per `equipment` della Built Section ≠ bottega commerciale L3, nessun `tree depletion`, input botteghe/materiali e capacità fisiche del castello da collaudare; i pannelli **non** sommano `economy.castle` e `siege.stock`. La sequenza M0–M3 può ora concentrarsi su integrazioni, non riscrittura economia.
- **Solo branch/OPEN:** #109 CI suite economia 2–5 (conflitto); #110 Livree/bivacco/campo militare (non assedio strategico completo); #111 multi-pozzo e quartieri (non su main). `messages`, `cans`, `circle` restano filoni separati; il vecchio `jobmanager` e `feature/autonomous-urban-economy` sono stati portati selettivamente/convertiti nelle PR economiche e non vanno duplicati.
- **QA:** CI PASS sulle HEAD di #109/#110/#111 e smoke WebGPU main `cf569992`; non rappresenta un nuovo test browser dell'intero gioco eseguito per questo audit.


## Castello — stili di merlatura del feudo (branch `feat/crenel-styles`, 30/10/2026)

- **IN CORSO su branch, NON MERGE:** tre stili globali (piatta, doppia falda, coda di rondine), cambio a pagamento per merlo dai Cantieri, merli più sottili e angoli a L. Dettagli in [STATUS](STATUS.md).
- Aperti: stile per la merlatura in legno delle porte; eventuale tempo di cantiere per il rifacimento (oggi istantaneo una volta pagato).

## 2026-10-29 — Ristrutturazione e restyling del Centro di controllo · branch `panels`

- `settlement-panels.js` riorganizzato: helper condivisi (card, KPI, tabelle, select), un solo motore di grafici SVG con griglia, etichette giorno intere e tooltip per punto; avvisi calcolati una volta per render.
- Correzioni: la sezione scelta resta attiva alla riapertura; il selettore produzione elenca solo i siti del signore (niente linea a 0 per i privati); le barre delle riserve scalano sul massimo tra scorta e target.
- Aggiornamento live tramite `ConquerGame.subscribe` (throttle 500 ms) più heartbeat di 4 s al posto del ridisegno ogni 1,8 s; scroll orizzontale delle tabelle conservato.
- Restyling `settlement-panels.css`: navigazione su una riga scorrevole con badge avvisi, intestazione di sezione, KPI con accento di stato (ok/attenzione/critico), card larghe per grafici e tabelle, intestazioni tabella fisse. Cache `?v=panels-3`.
- QA: `qa/panels-regression.cjs` (+ sezione persistente e selettore solo signore) e `qa/economy-panel-history-regression.cjs` PASS in locale; verifica visiva nel browser con dati dimostrativi, nessun errore in console. CI non ancora eseguita su questo commit.
## 2026-10-29 — Storici gestionali e anteprime visive · branch `panels`

- Campionamento a ogni mercato settimanale nel ledger economico: fino a 26 rilevazioni persistite di popolazione, felicità media e per classe, prezzi, occupazioni L1 e quantità prodotte per attività con proprietà dell'epoca; nessuna retrodatazione per salvataggi precedenti.
- Grafici storici nel Centro di controllo: welfare generale, felicità per classe, mansioni L1, prezzi selezionabili per risorsa, produzione del signore totale o per singola attività. I dati restano nel campo `State.economy` già persistito.
- Regressioni `qa/panels-regression.cjs` e `qa/economy-panel-history-regression.cjs`; screenshot browser via `qa/panels-browser.mjs` e workflow dedicato, con badge **DATI DIMOSTRATIVI**. Non attribuire screenshot fixture a una partita reale.
- **QA PASS su `38ea7ab`:** 8 check GitHub Actions verdi, regressione storici 26 settimane e browser con 9 catture demo. [Workflow screenshot](https://github.com/erykwest/CONQUER/actions/runs/40800506799). Revisione visiva utente e merge ancora aperti.


## Pannelli gestionali dell’insediamento — branch `panels` (29/10/2026)

- **IN BRANCH, NON MERGE:** nove viste nel Profilo con grafici reali del ledger, istogrammi sociali e di scorte, controlli esistenti (tax/rations/quote vendita/trasferimenti) e indicatori militari/cantieri/diplomazia. [Specifiche](../management-panels.md).
- **FATTO SU BRANCH / QA PASS:** `qa/panels-regression.cjs`, `qa/economy-panel-history-regression.cjs`, suite economica e QA Chromium con 9 screenshot; prova della persistenza storica nel ledger. Revisione visiva utente ancora da acquisire.
- **TBD:** festività straordinarie con effetti veri su felicità e produzione, statistiche occupazione L2–L4, bilanci individuali dei beni del signore, organico militare reale, relazioni diplomatiche e avvisi avanzati. Il pannello non deve introdurre stato duplicato.
## Castello — cutaway delle torri T1 con scala a chiocciola (29/10/2026)

- **IMPLEMENTATO SU BRANCH `feature/cutaway-spiral-stairs`, NON MERGE:** torri T1 in pietra e sottotorri T1 apribili in sezione, con scala a chiocciola al posto delle stanze.
- **APERTO:** torri T1 in pietra nella galleria del Lab (oggi l'audit non le cattura); mastio T1 (Sala comune) in sezione; posti degli occupanti sulla scala.

## Castello — sala larga a doppia altezza (branch `feature/wide-built-hall`, 28/10/2026)

- **IMPLEMENTATO SU BRANCH, NON MERGE:** sezione costruita larga 2U, H2 senza solaio, una stanza LARGE; finestroni Blender a tutta altezza, 5 contrafforti sul lato finestroni, 2 camini, cutaway a piano unico con gli arredi della libreria di main. Stesso profilo a gradoni anche per le torri con base «Contrafforti» (fix del disegno attraverso le facciate).
- **ANCORA APERTO:** effetti di gioco specifici delle sale (per ora valgono le regole generiche delle stanze), figure all'interno nel cutaway (cerimonie, banchetti, udienze), contrafforti nell'impronta di collisione/piazzamento.

## Castello — parapetto delle merlature (branch `feature/battlement-parapet`, 29/10/2026)

- **IN CORSO su branch, NON MERGE:** parapetto continuo tra i merli di torri, porte e mura in pietra; più merli sulle torri tonde. Dettagli in [STATUS](STATUS.md).
- **Aperto:** la firma 12×12 dell'audit del Lab non vede dettagli di questa scala (0 render cambiati): valutare una griglia più fine o un ritaglio sulla corona.

## Render 3D — fortificazioni in legno da Blender (28/10/2026)

- **IMPLEMENTATO SU BRANCH, NON MERGE (`feature/wood-fortifications-3d`):** palizzate T1–T3, torre di vedetta, torri a palizzata e porta in legno come modelli Blender nel renderer 3D; chiuso l'ultimo residuo 2.5D del castello nel world3d Cantieri del legno montati pezzo per pezzo dai modelli; cutaway della torre a palizzata con gli arredi delle stanze; bandiere e drappi araldici (statici, senza vento).
- **APERTO (legno):** cutaway della porta in legno (le porte in pietra lo hanno da #65); nel Lab le celle «Cantiere» non mostrano il montaggio (cattura prima del ridisegno in cache, vale anche per la pietra).
- **APERTO:** stati di danno visibili per il legno (oggi assenti anche in 2.5D); cantiere del legno ancora col fantasma traslucido; percorso Canvas 2.5D non usa i nuovi modelli (fallback invariato).
- **PROSSIMO (deciso il 28/10):** arredi del cutaway come modelli Blender, dopo aver portato il cutaway nel 3D. Niente modelli 3D per umani e animali: lo stile 3D delle figure è stato scartato.
## Economia — porting di #55 e `jobmanager` in 5 tappe (28/10/2026)

- **TAPPA 1 SU MAIN (#98, `a29e8e7`):** ledger settimanale, dotazione di fondazione, cantieri pagati con L1 reali, allocatore L1 unico con pascolo sorvegliato e taglio legna, razioni del signore e felicità L1–L4.
- **DECISO 05/11/2026:** D-051, campi riservati agli L2.
- **TAPPA 2 SU MAIN (#99, `cdb2af9`):** routine settimanali di uomini e donne.
- **TAPPA 3 SU MAIN (#101, `e1fdb20`):** botteghe L3 autonome, Beni L3 con prezzi a ritardo settimanale, servizi L3, manifesti L4+.
- **APERTO (economia L3):** ricette dei Beni L3 da validare (oggi nessun consumo di materie prime), importazioni per i mestieri mancanti, incasso della locanda. Su branch `feature/l3-workshop-cutaway` (NON MERGE): interno in sezione (fase 1), vetrina a ante e insegna a bandiera con emblema del mestiere (fase 2); residui: luce notturna dell'insegna, mesh Blender per ante e insegna, insegna visibile in 2.5D anche con la facciata di spalle.
- **FATTO (tappa 4, #105, 29/10/2026):** un solo sistema di convogli (carovane della diplomazia comprese), cartelli di prova, convogli visibili sulla strada maestra.
- **IN MERGE (CI, #109):** le nuove regressioni economiche (routines, commerce, urban-workshops, convoys, road-sign, diplomacy, vehicles) entrano in `.github/workflows/economy-flows-regression.yml`. Rations, labor-jobs e save-safety erano già in CI.
- **FATTO (tappa 5, #108, 29/10/2026):** veicoli instradati sulle strade, solo 2D.
- **APERTO:** traffico automatico di carri e carrozze senza convoglio (oggi solo convogli reali, prove e carrozza dimostrativa); decidere se rimuovere da main i moduli 3D di animali e carri non usati dal gioco. Leva (`levy`) resta senza effetti.
## Prestazioni — picchi di rendering (branch `perf/render-spikes-v2`, 28/10/2026)

- **IMPLEMENTATO SU BRANCH, NON MERGE:** ricottura a tessere del terreno 3D, nebbia con firma di contenuto, evento di telemetria `RENDERER`.
- **ANCORA APERTO:** leggere il P95 reale nella telemetria `RENDERER` dopo il merge; verificare la nebbia in una partita di combattimento; le altre cause di frame lenti viste nelle misure (fase `population` fino a secondi dopo un piazzamento, cache di scena 2D da 100–300 ms in World 3D, ricucitura strade di diversi secondi su `addStructure`) restano da diagnosticare.

## Castello — cutaway arredato di torri, porte e sezioni (PR #65, mergiata 28/10/2026)

## QA visiva — occlusione e scene intere (da #18, 28/10/2026)

- **FATTO SU BRANCH `fix/occlusion-clip-union`, NON MERGE:** clip di occlusione separati per sagoma (niente più dettagli che riappaiono dove due occlusori si sovrappongono).
- **APERTO (deciso il 28/10, da fare dopo):** portare il runner di regressione a scena intera di #18 (12 scene × 4 rotazioni, maschere di occlusione) come complemento all'audit per singolo asset del Lab; baseline da rigenerare.
- **APERTO:** separare il disegno della sovrapposizione di combattimento (`drawMapCircle`, `renderOverlay`) da `settlement-combat.js` (idea del vecchio branch `combat`, chiuso).

## Persistenza e telemetria (audit #16, 28/10/2026)

- **FATTO SU BRANCH `fix/save-safety`, NON MERGE:** autosave locale resistente agli errori di storage; minimo 10000 risorse al caricamento solo in DEV.
- **APERTO (escluso per scelta dell'utente il 28/10):** `/api/telemetry` espone in GET gli ultimi 120 campioni senza autenticazione e accetta POST senza limiti; `sendRemote()` scrive su `simulation_telemetry` con la chiave pubblica, policy RLS non versionata. Versioning coerente degli script in `index.html`.

## Combat / feudi — capitano, cavalieri e diplomazia (branch `feature/knights-diplomacy-2d`, 28/10/2026)

- **IMPLEMENTATO SU BRANCH, IN MERGE (sostituisce #72):** capitano con identità propria e raggio di comando 16U; cavalieri a cavallo reclutabili fino a min(stanze nobili, posti in scuderia) — C-04 in parte; messaggero a cavallo periodico verso il mastio, richiesta di 100 monete, accetta/rifiuta, pianificatore di carovane con carico, scorta, partenza e provviste — prototipo di F-05; tutte le figure a cavallo in 2D (D-046).
- **FATTO:** carovane unificate con i convogli dell'economia (tappa 4, #105, 29/10/2026); visibili sulle strade con la tappa 5 (#108).
- **ANCORA APERTO:** carovane intercettabili (F-06); le province esterne sono astratte (collegamento convenzionale di 40U fuori mappa); il messaggero in attesa sta al centro del mastio e si disegna sopra la torre; nessun costo di mantenimento dei cavalieri.

## Castello — cutaway arredato di torri, porte e sezioni (PR #65, riallineata 28/10/2026)

- **SU MAIN (`e9a89c6`):** 50 arredi Blender nelle stanze in sezione, stanze WebGL2 con depth test e luce notturna, 6 prese per le sottotorri delle porte, arcieri alle feritoie; convive con il cutaway civico di chiesa e locanda.
- **IN CORSO su `fix/cutaway-junctions`, NON MERGE:** le tre correzioni rimaste sulla vecchia branch locale `feature/cutaway-furniture`: porta dalla torre madre sul tetto della sottotorre più bassa, merli sepolti in una torre o porta attaccata più alta, niente drappo sul mastio in cutaway.

## Presentazione — audio e musica (branch `sound`, riallineato 28/10/2026)

- **IMPLEMENTATO SU BRANCH, NON MERGE:** mixer a 4 livelli, ambiente da stagione/meteo, suoni locali degli edifici, colonna sonora stagionale; controlli solo DEV, audio spento di default.
- **ANCORA APERTO:** controlli audio per il giocatore nella UI (UI v2), campioni per autunno e notte, effetti di battaglia, assedio e cantiere, eventuale caricamento differito dei brani per ridurre il peso della pagina.

## Civili — cutaway di chiesa e locanda (su `main` con #90, 23–28/10/2026)

- **SU MAIN:** sezione dell'edificio civico selezionato con arredi; contorno di selezione a terra; mura e edifici rispettano foreste e chiome.
- **FIX SU BRANCH `fix/civic-cutaway-lab`, NON MERGE:** lastra del primo piano che copriva il pianterreno delle locande.
- **APERTO:** il Lab non ha uno stato «cutaway» per gli edifici civici (lo stage copre solo torri, mura, porte): la verifica è stata fatta a mano con lo stesso metodo.
- **ANCORA APERTO:** cutaway per gli altri edifici civici (mercato, mulini) e persone all'interno durante le attività. **Botteghe L3: fase 1 su branch `feature/l3-workshop-cutaway`, NON MERGE** (sezione per mestiere e artigiano al banco, vedi STATUS 02/11); residui: scala dell'artigiano nella stanza piccola, luci notturne, clienti, mesh Blender dedicate (telaio, tornio, forno) al posto delle scatole procedurali.

## UX — UI v2 «Isole» (opt-in `?ui=2`, 26/10/2026)

- **FASI 1–3 SU MAIN (`5ddefa6`):** guscio, API di gioco, Costruisci, Gestisci, comandi struttura.
- **FASE 4 SU MAIN (`ebdf084`, PR #88):** modalità Difendi (comando, zone, pattuglie, allarme; prove d'assedio solo DEV).
- **FIX RAPIDI SU BRANCH `fix/ui-v2-quickfixes`, NON MERGE (10/11/2026):** Argilla nella barra risorse; stato senza id grezzi (`select`) e frasi legacy più frequenti in italiano; indicatore di salvataggio con stato «errore»; tooltip delle barre in alto aperti verso il basso e trattenuti nella finestra; barre in alto senza sovrapposizione sotto 1220px; valori composti di Panoramica a capo; circa 35 stringhe di `shell.js` spostate in `i18n-it.js`.
- **ISPETTORE — FIX RAPIDI SU BRANCH `fix/inspector-quickfixes`, NON MERGE (15/11/2026):** crash del disegno degli animali (raggio negativo) che svuotava mappa e UI v2; etichette e avviso di capienza del piazzale magazzino; ispettore visibile anche in Gestisci e Difendi; niente blocco stanze vuoto su mura e moli; motivo delle opzioni grigie nel tooltip; conferma prima di demolire o annullare un cantiere; «Costo di costruzione» nel piè di scheda.
- **ANCORA APERTO — ispettore (review 15/11):** schede interne Funzioni/Difesa/Aspetto/Struttura (la torre ha 17 righe, il doppio dell'altezza visibile); anteprima di costo e giorni prima delle modifiche a pagamento; pannelli per molo, banchina e industrie (produzione, scorte, resa); motivi di blocco restituiti in italiano da `ConquerSoldiers.outpostBlocker` e dagli altri moduli.
- **ANCORA APERTO — parità con la legacy (review 10/11):** torre L4, luoghi per eventi, deposito, accampamento, cantieri navali, rimozione foresta, scelta bioma; ispettori di porte, pontile, banchina, rotazione industrie. Catalogo strumenti unico al posto delle tre copie (`index.html`, `settlement-builder-ux.js`, `shell.js`) e comandi veri in `game-api.js` al posto di `press(selector)`.
- **ANCORA APERTO — fase 5:** messaggi di stato/log tradotti, pannello attraversamenti come dati, UI v2 default, rimozione `settlement-builder-ux.js` e aggiornamento degli id usati da `qa/ui-combat-regression.mjs`.

## Hardening: cause strade / DEV / WebGL (23/10/2026)

- **FIX IMPLEMENTATI E VERIFICATI IN LOCALE**, non ancora su main, in `fix/main-founding-dev-webgl-20261023` basata su `bc82dbe`: [prove e cause](../main-fixes-diagnosis-2026-10-23.md). WebGL: VAO per shader, renderer attivo anche dopo rebuild; strade: preparazione cooperativa e commit atomico con cancellazione; DEV: test dei default automatici e dei pulsanti di override.
- 68 suite deterministiche, sintassi, WebGL reale con fallback per perdita del contesto e UI/Combat PASS; nuovo workflow di CI sulla branch. Rimangono separati i 49 avvisi preesistenti del Lab e i picchi GPU su hardware reale: questo fix non attesta FPS o assenza di ogni pausa. Nessuna milestone modificata; D-FIX-01 documenta i contratti tecnici.

## S-05 / S-16 / S-25 — riallineamento converge (#61, 23/10/2026)

- **IMPLEMENTATO SU BRANCH, NON MERGE:** restrizioni armi sui nuclei, validazione forze/componenti/campate e persistenza dei danni, integrate con main `bc82dbe`. Compatibilità con GATE-06/D-042: la grata resta una terza difesa danneggiabile; non può essere aggirata dal nuovo guard dei componenti.
- **PROVE:** regressioni danni, grate, brecce, crolli, scheduler, terrapieni e terraforming PASS. Batteria locale 67/68; FAIL temporale di fondazione strade riprodotto anche su main. QA browser assedio PASS gameplay Canvas + avvio WebGL, con possibile fallback grafico preesistente verificato sulla main; suite UI/Combat legacy ferma sul default DEV, stesso FAIL su main. CI da verificare sul commit pubblicato (vedi PR #61).
- **ANCORA APERTO:** GATE-07 (scelta tattica IA), S-17/S-24 end-to-end e vertical slice di assedio con scorte/guarnigione/blocco/resa. Non chiusi da questa PR. ROADMAP invariata: stesso ordine M0–M3; aggiornato il solo contratto d'integrazione D-031/D-032 con D-042.
- **FOLLOW-UP MERGE AUTORIZZATO:** recuperati i 4 commit della main fino a `bc82dbe`; nuovo audit Asset Lab e relativi residui preservati. Nessuna ulteriore modifica alle regole/renderer. CI da ripetere sulla nuova integrazione.

## UX/QA — Asset Lab come motore di audit (23/10/2026)

- **IN CORSO in `feat/asset-lab-audit`:** stati delle fortificazioni nel Lab (cantiere, danno, cutaway), audit automatico di ogni asset con baseline e deroghe, runner e CI, accesso diretto `/lab` senza partita. Chiude il residuo «fasi di danno non esposte nel Lab» della voce del 23/10 sotto.
- **APERTO — trovato dall'audit, da correggere nel gioco:**
  - **Cantiere non progressivo:** torri quadrate, mura, palizzate, porte e sezione costruita mostrano lo stesso cantiere a 25/50/75% (`cantiere-progressivo`, 26 avvisi). La muratura dovrebbe salire con `constructionProgress`.
  - **Danno al portone (regressione di #76):** «portone incrinato» e «portone sfondato» non si vedono più su nessuna porta (`danno-visibile`); prima di #76 lo sfondato era visibile sulle porte in pietra. Le nuove ante animate devono mostrare l'integrità del portone.
  - **Legno con rendering software:** con SwiftShader forzato il legno danneggiato o in costruzione scompare (riprodotto in Chromium headless); verificare il percorso di disegno su macchine senza GPU.
- **FATTO in `fix/lab-export-normals` (26/10):** facce bicolori dovute all'ordine dei vertici incoerente negli export Blender (shading da `|nz|`); export PNG 512 dal Lab. Possibile seguito: le falde opposte di un tetto ora hanno lo stesso tono, e si potrebbe ombreggiarle in base all'esposizione.
- **APERTO — difetti di geometria visti nella revisione a 512 (26/10), da correggere in Blender:**
  - coperchi di botti e secchi con spicchi grigi (cerchio e coperchio complanari): `barrelGroup`, `buckets`, `cargoBarrel`, `goodsMixed`;
  - pannelli a patchwork sulle torri d'assedio: `tower`, `tower2`;
  - fessure e spicchi nei tetti: `tavern1`, `stables`, `storage`, `loggia`, angolo interno di `cloister`, `watermill`.
- **APERTO:** il fallback Canvas 2D del gioco usa ancora il painter e taglia telai e finestre; valutare una correzione del painter o sprite pre-renderizzati.
- **FATTO (26/10):** occupazione forzata nel Lab. Il pulsante «Occupazione» passa tra tre modi: no, occlusione corretta (figure provate contro il depth buffer) e come nel gioco (figure disegnate sopra). I popolani sono su una griglia di 0,6 U su terreno, pavimenti e portici con spazio libero; l'export PNG 512 rispetta il modo scelto. Non usa ancora gli slot CANS o degli eventi (non su `main`).
- **APERTO:** nel gioco le figure sono uno strato 2D sopra gli edifici: il modo «come nel gioco» mostra popolani sui tetti e davanti ai muri che dovrebbero coprirli.
- **Case in 3D, kit Blender (D-057), su main:** L3 (#136, con le botteghe di #135), L1 e L2 (#141), L4 con torrette e abbaini (#145). **Camino laterale delle L1 su branch `fix/l1-chimney`, NON MERGE:** un solo camino in pietra sulla testata (prima uno ogni 1,5 U di colmo: due sulle casette da 2 U). **Da fare:** torrette L4 in cantiere non provate (servono incroci stradali); voce «casa intera» del kit nel Lab (oggi ci sono i soli pezzi). Cantiere col kit fatto (World 3D).
- **APERTO (incendio, già su `main`, emerso nella riverifica del 02/11):** un incendio consuma il combustibile della casa in ~55 s e la lascia al 2% di integrità, in piedi e senza segni di bruciatura; serve una seconda accensione per abbatterla. Decidere se una casa bruciata deve crollare o mostrare uno stato «bruciata».
- **APERTO (colore dei cantieri in World 3D):** il cantiere è dipinto dal Canvas, la casa finita da WebGL con la luce calda: al completamento le falde passano da grigio a bruno.
- **Residui dell'audit:** gli schemi (case, pozzo, campi, strade, fiumi, foresta, rilievo) restano non-gioco (`render-del-gioco`); ponti, levatoi, fossati, terrapieni non ancora nella sandbox.

## Igiene Git — esito e finalizzazione (23/10/2026)

- Il run [#39982707805](https://github.com/erykwest/CONQUER/actions/runs/39982707805) ha eliminato **otto ref** con successo; il secondo trigger pulisce anche le due branch tecniche dell'operazione stessa (la seconda soltanto se GitHub conferma la PR merged con SHA uguale alla HEAD remota). **La rimozione effettiva delle ultime due va verificata sul run della PR successiva.** Nessuna modifica alle feature.

## Igiene Git — pulizia branch obsolete (23/10/2026)

- **Operazione infrastrutturale separata dal gameplay:** otto ref candidati a rimozione con workflow condizionale, SHA fissa, ricontrollo PR aperte e presenza del merge. Nessun branch attivo/PR OPEN viene eliminato intenzionalmente; i branch divergenti o con commit non attribuiti restano da analizzare, **non automaticamente classificati come obsoleti**.
- **Rif.:** `.github/workflows/prune-obsolete-branches-20261023.yml`; vedere l'esito dell'Action dopo il merge. Il backlog di funzionalità e la roadmap M0–M5 non cambiano.

## Audit live del 23/10/2026 — stato prevalente

> **Main `518e830`** dopo [#76](https://github.com/erykwest/CONQUER/pull/76), [#79](https://github.com/erykwest/CONQUER/pull/79), [#80](https://github.com/erykwest/CONQUER/pull/80), [#81](https://github.com/erykwest/CONQUER/pull/81). Inventario complessivo e prove in [AUDIT-2026-10-23.md](AUDIT-2026-10-23.md), da leggere prima delle sezioni storiche.

- **FATTO SU MAIN:** portoni con magneti su strada e viabilità, ante 3D animate, grata autonoma con HP/costo/riparazione/blocco, drappi e torce (**GATE-01/01b/02/03/04/06**, PR #76); Asset Lab catalogo di modelli reali, viewer ±15°, 22 fortificazioni in pietra montate dal motore, 7 azioni di lavoro consultabili, manifest generato e sandbox senza save/cloud (**#79/#80/#81**).
- **APERTO:** GATE-05 portone ligneo e GATE-07 IA informata delle difese; #61 danni riallineata ma **non mergiata**; Asset Lab #82 (audit visivo dei 227 asset, 456 render, fasi danno/cantiere/cutaway) **NON SU MAIN**; cantieri progressivi #77, eventi #78, interni #65, L1/ledger #55 e cavalieri #72 **NON MERGIATI**.
- **QA mirata:** #82 segnala, *sul proprio branch*, mancanza di differenza visiva tra cantieri 25/50/75% e possibile regressione delle ante `damaged/broken` dopo #76: verificare su `main` prima di accettare la catena visuale. Non spacciare l'osservazione di #82 per bug qui riprodotto.
- **Priorità economica invariata:** singolo ledger fra Builder/economia/assedio, operai L1 realmente necessari, miniera `stone` vs `metal`, bonus civici, blocco/fame/resa. Le **13 feature core Builder** marcate `[x]` rimangono core già esistenti; nessuna di queste PR chiude automaticamente i 10 residui del backlog Builder.

## UX — Asset Lab / catalogo completo (#81 MERGED su main, 23/10/2026)

- **FATTO SU MAIN con PR #81** (sviluppato in `feat/asset-lab-complete-catalog`): fortificazioni in pietra montate dal motore di gioco (sandbox `index.html?assetlab=1`, `ConquerSiegePreview.assetMesh`), 7 animazioni di lavoro, manifest dei file generato con i set di rotazione, ricerca senza «undefined». Chiude il residuo del 22/10 sulle «fortificazioni effettivamente montate». PR [#81](https://github.com/erykwest/CONQUER/pull/81) **merged**; Asset Lab regression + controlli di CI su SHA `2e133d73` **PASS**. Il nuovo strumento di audit delle fasi è invece [#82](https://github.com/erykwest/CONQUER/pull/82) OPEN.
- **Residui aperti:** (1) varianti in legno (torri, porta lignea, palizzate) senza volume 3D: servono una mesh `ConquerCastle3D` o una cattura 2.5D isolata; (2) fasi di danno della galleria distruzione (danneggiata, crollo, distrutta) non ancora esposte nel Lab; (3) case, pozzo, campi, strade, fiumi restano SCHEMA: valutare la stessa sandbox con i renderer urbani; (4) ponti, levatoi, fossati e terrapieni non catalogati.

## UX — Asset Lab / rotazione viewer e categorizzazione (integrato su main tramite #80, 22/10/2026)

- **FATTO:** viewer a destra con comandi manuali di ±15° per modelli 3D e anteprime native animate; comandi nascosti per PNG/SVG, schemi 2D e figure piane. QA statiche + browser per angolo effettivo e reversibilità.
- **Revisione tassonomia:** le texture architettoniche isolate non sono fortificazioni complete. Rimossi i 13 schemi illustrativi di fortificazioni; file reali nella categoria «Componenti». Strutture del Builder invariate.
- **Residuo (ripreso il 23/10):** un catalogo di fortificazioni complete richiede strutture **effettivamente montate** dal gioco, non un collage di sottopezzi.

## UX — Asset Lab / catalogo visivo (integrato su main tramite #79, 22/10/2026)

- **FATTO nella prima versione:** catalogo visivo derivato dalle sorgenti presenti; SVG/PNG, 3D, figure animate, araldica e schemi parametrici distinti con etichetta SCHEMA; navigazione categoria/famiglia/formato/ricerca e pannello di dettaglio.
- **Evidenza:** PR #79 fusa in `main`, regressioni e Chromium **PASS** al momento del merge. Le correzioni di questa iterazione hanno test propri non ancora verificati al momento della stesura.
- **Miglioramento futuro:** sostituire gli schemi delle strutture puramente procedurali con miniature renderizzate direttamente dal Builder, senza reinventare componenti che non esistono come asset autonomi.

> Raccoglie *idee, requisiti e dipendenze*. Un requisito elencato qui **non prova** assenza né completamento nel software.
> Non duplicare il backlog di 22 feature del Builder già mantenuto in [docs/feature-backlog.md](../feature-backlog.md): quello rimane il riferimento dettagliato per territorio/urbanistica/economia locale/araldica.

## Stato di riferimento al 22/10/2026 — snapshot storico, superato dal 23/10 per merge successivi

**Audit statico su `main` `c52b537`:** [riconciliazione integrale dei 23 ID Builder, dei 25 S-ID assedio, Clay, feudi, UX e note voice](AUDIT-2026-10-22.md). I requisiti progettuali riportati più sotto **non** vanno letti come assenza del codice; quando una feature è già implementata, il solo lavoro residuo è indicato nell'audit.

- **MAIN già implementato (non ricreare):** P0-01a/03/07; P1-12/13; P2-14/15/16/18/19/20; P3-21/22. Sono su main anche base economia, foreste, industrie, campi, mulini, Built Sections, mercato, incendio, danni, macchine d'assedio e mobilitazione, ma alcune dipendenze sono **PARZIALI**.
- **Integrazioni prioritarie:** PR #55 ancora draft (L1 cantieri e scorte), #61 aperta (danni), #65 aperta (cutaway arredato), #72 aperta **verso `knights`**, #18/#16 draft. Né la presenza di un asset né di una QA equivalgono a meccanica completa o test superato oggi.
- **Clay rettificato:** la cava `clay` entro 6 U dall'acqua, il costo `brick` in argilla, la palette e l'80% degli HP sono **ora presenti su main**, non più solo documentati su `clay`. Rimane da collaudare la catena completa e l'unificazione degli inventari.
- **Assedi:** slot, Mastio, portone separato, danni, propagazione incendio, macchine, terrapieni già hanno codice. **Non risultano dimostrati blocco completo di ogni accesso, resa automatica, IA strategica d'assedio e continuità delle scorte.**
- **P2-17/servizi civici:** taverna e chiesa + annessi hanno già modello, pannello e routine; **l'effetto economico/sociale non è implementato** (il pannello dice "No services or economic effects"). È un task di design/meccanica piccolo, non una nuova modellazione.
- **Lungo periodo invariato:** criminalità/giustizia avanzata, economie multi-feudo, navigazione, varianti regionali, mercato interregionale; non promuoverli a M0–M3.

## Triage su main del 21/10/2026 (snapshot storico)

La [ricognizione dello stato Git](AUDIT-2026-10-21.md) prevale sugli snapshot storici riportati più in basso.

- **FATTO SU MAIN (merge, non accettazione completa):** minimappa/LOD [#44](https://github.com/erykwest/CONQUER/pull/44), pattuglie/lupi/camp [#53](https://github.com/erykwest/CONQUER/pull/53), ciclo solare [#54](https://github.com/erykwest/CONQUER/pull/54), mulini [#57](https://github.com/erykwest/CONQUER/pull/57)/[#58](https://github.com/erykwest/CONQUER/pull/58), terraforming [#63–69](https://github.com/erykwest/CONQUER/pull/69), prestazioni [#70](https://github.com/erykwest/CONQUER/pull/70), **animazioni lavoro con 7 attrezzi** [#71](https://github.com/erykwest/CONQUER/pull/71), terrapieni d'assalto [#73](https://github.com/erykwest/CONQUER/pull/73).
- **IN CORSO / NON MERGE:** **L1 costruttori con lavoro meccanico e scorte reali** + commercio/convogli [#55](https://github.com/erykwest/CONQUER/pull/55); regole danni [#61](https://github.com/erykwest/CONQUER/pull/61); arredi/cutaway [#65](https://github.com/erykwest/CONQUER/pull/65); cavalieri e messaggeri [#72](https://github.com/erykwest/CONQUER/pull/72) su base `knights`.
- **APERTO:** QA browser interattiva, prestazioni picchi GPU e visual QA [#18](https://github.com/erykwest/CONQUER/pull/18); ledger unico/agricoltura; matrimonio danni→accessibilità→assedio/blocco/resa; filiera metallo; sistema feudale completo.
- La presenza di un modulo o di un check non trasforma le righe S-xx in **FATTO**: valutare la sequenza di combattimento completa contro i criteri di accettazione.

## Eventi — spazi e allestimenti (branch `events`, 22/10/2026)

**MODELLI 3D PRESENTI SU `events`, GAMEPLAY NON IMPLEMENTATO.** Contratto in [docs/events/README.md](../events/README.md).

| ID | Requisito | Stato | Dipendenze |
|---|---|---|---|
| EV-3D | Modelli e rendering di podio, palco (players / herald), spiazzo 14 × 10 con allestimenti giostra / torneo / circo / sagra (+ accampamento, teatro, arena) | CODICE + QA locale | `settlement-events3d.js`, renderer |
| EV-P0 | Registro spazi, posizionamento dal Builder, riserva del terreno senza cantiere, spostamento a evento inattivo | Builder, piazzamento, riserva e salvataggio FATTI; spostamento libero a evento inattivo DA FARE (oggi demolisci e ripiazza) | placement, Builder, save/load |
| EV-P1 | Calendario e ciclo `planned → preparing → active → clearing → idle`, `progress` durante montaggio e smontaggio | Avvio / chiusura manuale e ciclo sull'orologio FATTI; calendario programmato (`planned`) e costi/effetti economici DA FARE | orologio di gioco |
| EV-P2 | Pubblico e artisti tramite routine esistenti (punti `seats`, `performers`, `speaker` nei meta dei modelli) | DA FARE | popolazione, navigazione |
| EV-P3 | Taglia dello spiazzo: 14 × 10 U (D-044); eventuali taglie multiple | 14 × 10 DECISO, taglie multiple PROPOSTE | decisione di design |
| EV-P6 | Tende non allineate (±40°, 75%; scatter 200%; senza collisioni né uscite dal lotto) e scatter/attrezzature disordinati e colori unici per spazio | CODICE + QA locale | `settlement-events3d.js` |
| EV-A1 | Animazioni ambientali: bandiere, festoni e stendardi al vento | CODICE + QA locale | strato dinamico, meteo |
| EV-A2 | Animazioni di persone: tutti gli spazi e allestimenti FATTI su slot e registro occupanti allineati a CANS (sorgente provvisoria); cavalli della giostra bardati | IN CORSO | `settlement-events-people.js` |
| EV-A3 | Occlusione del pubblico: balaustre, drappi, schienali e pareti dell'arena sopra le figure FATTO; figure sotto gli edifici di altre strutture davanti allo spazio DA FARE | IN CORSO | `settlement-events-people.js`, overlay popolazione |
| EV-C1 | Adapter CANS: occupanti reali (residenti) al posto della sorgente provvisoria, prenotazione, arrivo e uscita dagli accessi | DA FARE, dipende dallo skeleton CANS | branch `cans` |
| EV-P5 | Arena a U arricchita e lotto dedicato `arenaLot` 18 × 14 | CODICE + QA locale; posizionamento da Builder DA FARE | design, placement |
| EV-P4 | Stemma del regno dipinto sui decal (`arms` di tribune e stendardi) | DA FARE | araldica SVG |

## Portoni — accessori integrati su main con PR #76 (23/10/2026)

**CODICE SU MAIN**, merge [#76](https://github.com/erykwest/CONQUER/pull/76), con nuovo modulo `ConquerGates`. QA sulla HEAD `a504ea65`: workflow routing, builder, camp, work animation, earthworks, context sync **PASS**. Restano GATE-05/GATE-07 e verifiche di stati danneggiati segnalate in #82. Prove e limiti originari in [STATUS](STATUS.md#portoni--magnete-strade-ante-grata-drappi-e-torce-22102026).

| ID | Requisito | Stato |
|---|---|---|
| GATE-01 | Magnete del portone sulle strade esistenti: centro sulla mezzeria, passaggio allineato, strada mantenuta e percorribile | **MAIN · PR #76**; QA della PR |
| GATE-01b | Magnete delle strade principali sulle due bocche del portone, con accesso dritto e nodo comune al centro | **MAIN · PR #76**; QA della PR |
| GATE-02 | Ante del portone animate tra aperto e chiuso (pannello, chiusura notturna), passaggio voltato visibile nel 3D | **MAIN · PR #76**; QA della PR |
| GATE-03 | Grata (saracinesca) come upgrade del solo portone in pietra, animata; abbassata blocca il passaggio | **MAIN · PR #76**; QA della PR |
| GATE-04 | Due drappi araldici ai lati del portale e due torce accese di notte sul fronte esterno | **MAIN · PR #76**; QA della PR |
| GATE-05 | Ante, grata, drappi e torce per il portone di legno (oggi solo il magnete) | APERTO |
| GATE-06 | Grata come strato difensivo separato (D-042): HP propri, colpita prima della porta, il fuoco passa, distrutta e riparabile, sbarra anche a porta sfondata | **MAIN · PR #76**; QA della PR |
| GATE-07 | IA d'assedio che sceglie fra ariete sulla grata, fuoco sulla porta e altri accessi; riparazione della grata durante l'assedio | APERTO, dipende da S-15 |

## Ponti — magnete strade (branch `feat/bridge-road-magnets`, 23/10/2026)

**CODICE SU BRANCH, NON SU MAIN.** Prove e limiti in [STATUS](STATUS.md#ponti--magnete-strade-23102026).

| ID | Requisito | Stato |
|---|---|---|
| BRIDGE-01 | Magnete delle strade principali sulle due testate di ogni ponte (legno, pietra, in costruzione, ponti automatici delle strade principali, mezzoponti dei levatoi); la strada che parte o arriva sulla testata non è una sovrapposizione | BRANCH + QA + controllo browser |
| BRIDGE-02 | Strada attraverso portone + ponte levatoio sopra un fossato: l'accesso dritto del magnete portone finisce a metà impalcato e il fossato può bloccare il tracciato | DA VERIFICARE |

## Clay — specifica storica della branch `clay` (19/10); runtime più recente su main

**NOTA STORICA:** il documento progettuale nacque su `Civil/clay` senza runtime; **sullo snapshot main del 22/10 buona parte è implementata** (`settlement-industries.js`, `settlement-core.js`, `settlement-siege.js`, `qa/clay-material-regression.cjs`). La tabella seguente specifica requisiti originali, **non una lista di attività totalmente mancanti**. Contratto completo in [CLAY-DEVELOPMENT](../CLAY-DEVELOPMENT.md) e verifiche in [CLAY-REGRESSION-PLAN](../CLAY-REGRESSION-PLAN.md).

| ID | Requisito | Dipendenze |
|---|---|---|
| CLAY-P0 | Cava con modalità pietra/argilla, idoneità argilla ≤ 6 U da rive di fiumi/torrenti/laghi | industrie, terreno, piazzamento |
| CLAY-P1 | Bene economico `clay` e uso costruttivo in sostituzione di `stone` | ledger, `State.resources`, UI |
| CLAY-P2 | `brick` selezionabile per ogni elemento murario, geometria riusata, palette marrone/terracotta Canvas + WebGL2 | Builder, renderer, save/migration |
| CLAY-P3 | HP max componenti murarie `brick` pari all'80% di `stone`, gate/anta separati | integrità, matrice danni, assedi |
| CLAY-P4 | Suite regressione e test visuali, senza rotture dello skeleton `Civil` | QA economia, placement, save/load |
| CLAY-FUT | Vasellame eventualmente nella Bottega L3; nessuna filiera produttiva obbligatoria ora | futura scelta di scope |

**Verifica 22/10:** CLAY-P0/P1/P2/P3 = **base MAIN**; CLAY-P4 = **QA disponibile, non rieseguita**; CLAY-FUT = **futuro**. Vedi [audit 22/10](AUDIT-2026-10-22.md#b-requisiti-clay--rettifica-di-uno-snapshot-superato).

## Builder, Landscape ed economia (dettaglio esistente)

- **P0-01…08:** orografia; foreste funzionali; Village Core; abitazioni/tier; logging camp; Farm Hub; cava; miniera.
- **P0-01a Terraforming:** **CODICE SU MAIN** dopo integrazioni [#63–69](https://github.com/erykwest/CONQUER/pull/69) e [#73](https://github.com/erykwest/CONQUER/pull/73) per earthworks; restano da verificare i casi visuali e compatibilità con strutture/routing. La nota su `terraforming fa9ef0d` è storica.
- **P1-09…13:** Built Sections; fabbro; mercato; palizzate; ponti.
- **P2-14…20:** fossati, levatoi, basamenti, servizi, araldica SVG e propagazione.
- **P3-21…22:** sette alberi SVG e circa 25 scatter antropici.
- Ogni item è definito con criteri di accettazione in [feature-backlog.md](../feature-backlog.md), non qui.

### Requisiti agricoli di dettaglio

`src/settlement-fields.js` e la sua QA implementano / testano regole concrete: campo quadrilatero Voronoi con lati 1–6 U; slot `floor(area/4)`; serpentina parallela al lato lungo, passo 0,5 U; aratura 1 U × worker/giorno, semina 3 U × worker/giorno; crescita visiva estrusa H 0,1 U e raccolta. Chiarire se le velocità riguardano area, distanza o lavoro economico prima di rifattorizzare la resa.

Confini di lotti e campi: staccionate, muretti e siepi con pesi di progetto **50% / 30% / 20%**; verificare regole esatte per i lati condivisi, varchi e ostacoli fisici. Non trasformare automaticamente decorazioni in collider.

### Asset e ambiente

- Sette famiglie di scatter: carri, merci, segnali, rottami di carri, cataste, agricolo, arredi da lavoro. Distribuzione guidata dal contesto (strade, cantieri, incroci, periferia), non random uniforme.
- Foreste come masse procedurali con varietà di chiome, densità e resa economica; esecuzione e rigenerazione vanno provate.
- Meteo/stagioni, illuminazione, tracce sulla neve e ambientazione sonora come presentazione contestuale, non sistemi economici separati.

## Difesa del castello, presidio e assedio

| ID | Requisito da verificare/sviluppare | Dipende da | Stato conoscitivo |
|---|---|---|---|
| S-01 | Assedio continuo con accelerazione del tempo; attacco diretto o blocco; anche fuori vista | calendario e Simulation tick | PARZIALE MAIN · blocco continuo/fuori vista APERTO |
| S-02 | Scorte, consumi, autonomia, fame e condizioni di resa per entrambi | ledger, granai, magazzini | PARZIALE MAIN · stock e fame sì, resa no |
| S-03 | Uno o più accessi indipendenti, controllo accessi; blocco valido solo quando tutti i collegamenti utili sono isolati | accessibilità, ponti, guardie | PARZIALE MAIN · accessi sì, accerchiamento no |
| S-04 | Campo assedianti, sortite, rinforzi e ritirata degli attaccanti | World + Combat | PARZIALE MAIN · camp sì, sortite/rinforzi no |
| S-05 | **Matrice danni per bersaglio:** attacchi ordinari delle unità e frecce causano **0 danni a mura e torri**; i danni strutturali sono ammessi solo da sorgenti/attacchi esplicitamente compatibili. La torre-porta e il portone sono bersagli distinti con durabilità indipendenti (D-031/D-032). | castle model + Combat | PARZIALE MAIN · matrice presente; #61 OPEN |
| S-06 | Scale, arieti, catapulte, trabucchi e materiali necessari; IA riconosce breach e punti deboli | S-03,S-05 | PARZIALE MAIN · macchine/scale presenti, IA incompleta |
| S-07 | Fuoco, propagazione, spegnimento con acqua/pozzo, rischi di legno e palizzate | fuoco + lavoro/percorsi | MAIN BASE · fuoco e brigata; QA integrazione |
| S-08 | Mastio come attributo di una torre (uno), cerchie difensive rilevate dalla geometria; ripiegamento guarnigione/civili | zone, pathfinding, castle | PARZIALE MAIN · Mastio sì, ritirata completa no |
| S-09 | Hoardings funzionali e caditoie, manutenzione, vulnerabilità a incendi | S-05,S-07 | PARZIALE MAIN · hoardings sui muri sì, manutenzione no · BRANCH `feature/tower-hoardings`: ballatoio montabile/smontabile su torri e porte in pietra (porte: solo fronte); torri agganciate alle porte con ingresso sul retro della porta (D-GATE-01) (modello Blender, tetto invariato, brucia); ancora aperti su torri e porte: tempo e costo di montaggio, lancio di pietre dalle caditoie, blocco scale/ponti, integrità separata |
| S-10 | «Piano di Difesa» con upgrade predisposti, materiali, tempi di montaggio e preview | Builder + S-02 | DESIGN · Piano di Difesa da realizzare |
| S-11 | Slot di torri/feritoie/tetto presidiati, priorità archi/balestre, tetti tagliati/cutaway, altezza/visibilità | Built Sections + roster | PARZIALE MAIN · slot arcieri già presenti |
| S-12 | Chiamata alle armi/milizia via armeria, ordine di presidio, rifugio in sala comune | agenti/nav, capienza | PARZIALE MAIN · mobilitazione da integrare |
| S-13 | Danno strutturale per stati: integro → crepe/merlature → breccia/angolo → tetto crollato con ricadute sugli occupanti; **nessuna perdita di HP per colpi ordinari o frecce contro mura/torri** | S-05,S-11 | MAIN BASE · stati danni/crolli; #61 OPEN |
| S-14 | Pattuglie e controllo territoriale; nemici/wildlife con stance neutrale, aggressiva, elusiva e notte | Combat + territorio | MAIN BASE · pattuglie/lupi #53 |
| S-15 | IA di assalto sceglie assalto, attesa, costruzione, blocco, ripiegamento in base a informazioni vere | S-01…S-14 | DESIGN · IA strategica ancora aperta |

### Nuove richieste esplicite — assedio (16 ottobre 2026; triage runtime 22/10)

**Stato originale: IDEA (16/10). Audit 22/10: molte voci dispongono di asset e meccaniche sul main; tabella qui sotto aggiornata per stato conoscitivo, senza certificare la chiusura funzionale.** Le voci seguenti dettagliano S-05 (matrice danni), S-06 (macchine e scale), S-07 (incendi) e S-13 (distruzione localizzata). **Non** sostituiscono i requisiti precedenti; per lo stato attuale consultare l'[audit 22/10](AUDIT-2026-10-22.md).

| ID | Funzionalità richiesta | Dipendenze e criterio minimo da verificare | Stato |
|---|---|---|---|
| **S-16** | **Danni a mura e torri** | S-05, S-13: **attacchi ordinari delle unità e frecce non danneggiano mura né torri (0 HP rimossi)**. Solo sorgenti di danno strutturale compatibili possono degradare i singoli elementi; effetti reali su ostacoli/accessibilità, protezione e presidio. Le animazioni rispecchiano lo stato meccanico. | MAIN BASE · danni selettivi; #61 OPEN |
| **S-17** | **Fuoco** | S-07: uno stato d'incendio condiviso per gli oggetti interessati; propagazione (*fire spread*) determinata da regole di suscettibilità/prossimità; danno nel tempo e possibilità di estinzione. Velocità, intensità, condizioni meteo e materiali sono parametri **da definire**, non già concordati. | MAIN BASE · incendi/propagazione presenti |
| **S-18** | **Mantelletti** | S-06, Combat: protezioni mobili per assedianti contro il tiro difensivo; verificarne ingombro, collocazione, copertura effettiva e interazione con proiettili e incendi. | PARZIALE MAIN · modello mantlet, meccanica da collaudare |
| **S-19** | **Mangani** | S-05, S-06, S-16: macchina da lancio distinta dal trabucco; equipaggio, posizionamento, tiro e impatti che applicano la stessa matrice di danno a strutture e altri bersagli validi. | PARZIALE MAIN · modello mangano; ciclo intero aperto |
| **S-20** | **Trabucchi** | S-05, S-06, S-16: macchina da lancio con comportamento proprio rispetto al mangano; equipaggio, posizionamento, tiro e danni effettivi alle strutture. Differenze di gittata, cadenza, precisione e costo **da bilanciare**. | PARZIALE MAIN · modello trabucco; supply/IA aperte |
| **S-21** | **Torri mobili d'assedio** | S-03, S-06, S-11: movimento e ingombro sul terreno reale; accostamento valido alle mura e accesso delle unità alla sommità solo se effettivamente raggiungibile. | PARZIALE MAIN · torri mobili; IA/trasporto aperti |
| **S-22** | **Arieti scoperti e coperti** | S-03, S-05, S-06, S-25: due varianti dello stesso tipo di macchina, utilizzate da personale e dirette contro il **portone come componente separata** dalla torre-porta; distinguere l'effetto della copertura sulla protezione degli operatori e applicare i danni al bersaglio corretto. | PARZIALE MAIN · ariete porta; varianti e logistica aperte |
| **S-23** | **Scale d'assedio** | S-03, S-06, S-11: posa su tratti di muro compatibili; attraversamento reale per le unità, con difese e collisioni rispettate. | PARZIALE MAIN · scale d'assalto; integrazione IA aperta |
| **S-24** | **Attacchi con fiaccole a strutture civili e porte, con fire spread** | S-07, S-17, S-25: unità attaccanti raggiungono un bersaglio valido (edificio civile o **portone**), innescano un incendio e utilizzano **lo stesso** sistema di propagazione/danno del fuoco. Il danno al portone **non viene attribuito automaticamente alla torre-porta**. | PARZIALE MAIN · torch/fire; ordini end-to-end aperti |

| **S-25** | **Doppia durabilità della porta (torre-porta + portone)** | S-03, S-05, S-16: ogni accesso con torre-porta/portone ha **due valori meccanici indipendenti**: integrità della **torre/struttura** e integrità del **portone**. Un impatto deve identificare il componente colpito e modificare soltanto la relativa durabilità. La perdita della durabilità del portone apre l'accesso secondo le regole di navigazione, **senza azzerare automaticamente quella della torre**. Comportamento in caso di crollo della torre ancora da definire. | MAIN BASE · portone separato; #61 OPEN |

**Regola di danno confermata (16/10/2026):** attacchi normali corpo a corpo delle unità e **frecce** non diminuiscono la durabilità di **mura o torri** (compresa la struttura della torre-porta). Non basta colpire una struttura: l'azione/arma deve essere compatibile con quel bersaglio. Il **portone è un componente differente dalla torre**; la sua vulnerabilità e la tipologia di attacchi ammessi richiedono regole dedicate, senza inferire automaticamente che ogni attacco normale sia efficace. Gli attacchi incendiari con fiaccola già previsti contro il portone passano da S-17/S-24.

**Criteri di accettazione per S-05/S-16/S-25 (da verificare in implementazione):**
1. Un'unità con attacco ordinario colpisce una muratura o una torre: durabilità invariata; una freccia contro gli stessi bersagli: durabilità invariata.
2. Una sorgente **esplicitamente abilitata** ai danni strutturali colpisce una muratura/torre: viene modificato soltanto il componente effettivamente bersagliato.
3. L'accesso con torre-porta espone due durabilità separate: colpire il portone non sottrae HP alla torre; colpire la torre non sottrae HP al portone senza una regola specifica.
4. L'eventuale distruzione del portone modifica attraversabilità e stato del passaggio, non distrugge per ciò stesso la torre-porta.
5. Il medesimo stato meccanico deve essere osservabile dai sistemi di simulazione, combattimento, navigazione e dalle viste Canvas/WebGL2; QA automatica per casi consentiti/vietati e persistenza delle due durabilità.

**Sequenza tecnica proposta (non modifica le priorità M0–M3):** prima danni localizzati a mura/torri (**S-16**) e contratto unico d'incendio (**S-17**); poi fiaccole e propagazione (**S-24**) e ariete/scale (**S-22/23**) per una vertical slice; quindi mantelletti (**S-18**), mangani/trabucchi (**S-19/20**) e torri mobili (**S-21**) secondo le dipendenze di navigazione, proiettili e protezione.

**Vincoli di integrazione:** usare i sistemi già presenti di Castle/Combat, pathfinding, materiali, tick e persistenza; verificare un'unica fonte di danni/incendi e nessuna duplicazione tra renderer WebGL2 e fallback Canvas. Per passare da IDEA a IN CORSO servono specifica delle interazioni, criterio d'accettazione, QA deterministica e branch/commit di riferimento. La pianificazione delle macchine non implica che il motore d'assedio completo sia già operativo.

**Ambito di partenza consigliato:** vertical slice difesa di una fortezza con **una porta + scorte + guarnigione + danno controllato + resa**. Scale/mastio/assedi multi-accesso sono espansioni testabili successive. Le 12 funzioni di Built Sections discusse includono granaio, magazzino materiali, armeria, scuderie, cucine, officina, caserma, alloggi, cappella, sala comune, sala del trono e tesoreria: funzioni negli edifici esistenti, non necessariamente 12 nuovi edifici.

## Economia feudale e mappa del mondo (triage verificato 22/10)

| ID | Requisito | Dipende da | Stato |
|---|---|---|---|
| F-01 | Bioma determina cap/produttività, con correttivo locale; non elimina completamente beni base | M0/M1 | APERTO · biomi visivi già presenti |
| F-02 | Sviluppo di piccoli insediamenti intorno a poli economici e strade | Village Core + produzione | PARZIALE · nuclei urbani sì |
| F-03 | Capitale feudale raccoglie, immagazzina, trasforma e redistribuisce; castello presidia | M1 + stock | PARZIALE · castello/stock locali sì |
| F-04 | Più feudi versano tributi alla capitale del regno e contingenti militari | F-03 | FUTURO · tributi multi-feudo |
| F-05 | Tributi e rifornimenti importanti viaggiano come convogli con inventario e scorta | F-04 + World nav | PARZIALE · carovane della diplomazia (ex #72) in merge; convogli #55 OPEN, da unificare |
| F-06 | Intercettazione/imboscata carovana passa al Combat; bottino modifica davvero le scorte | F-05 + Combat stabile | FUTURO · trasferimento World→Combat→stock |
| F-07 | Import/export e mercato inter-feudale, eventi economici, eventuale scarsità/prezzi | F-03 + test | FUTURO · mercato locale già presente |

## Combat / world e comportamento

- **C-01 — Pattuglie:** zone controllate, sorveglianza, rotte e visione sensibili a boschi, dislivelli, costruzioni, ora del giorno.
- **C-02 — Unità e ordini:** spostamenti, formazione/ingombri, accesso alle strutture; combattimento, morale, rotta e rincorsa senza attraversare ostacoli.
- **C-03 — Wildlife:** branchi e posture che cambiano con l'ora; evitare aggressività senza causa in situazioni che richiedono neutralità.
- **C-04 — Mobilitazione:** distinguere guarnigione permanente, cavalieri alloggiati al castello e leva temporanea.
- **C-05 — Accoppiamento simulazione:** eventi World→Combat→World e assedi non visualizzati conservano identico esito delle risorse.

La presenza di `src/settlement-combat.js` prova un prototipo tattico, non tutti questi criteri. **Non importare automaticamente** regole da altri videogiochi/progetti.

## Presentazione, accessibilità, pubblicazione

- **X-01 — Renderer e performance:** modulare logica e disegno, usare SVG/Canvas e cache/culling, mantenendo una fonte sola per coordinate, z e proiezione.
- **X-02 — Illuminazione/stagioni:** **codice su main** per color grading meteorologico/stagionale [PR #43](https://github.com/erykwest/CONQUER/pull/43) e luci emissive WebGL2 [PR #47](https://github.com/erykwest/CONQUER/pull/47); **non ancora convalidato** collegamento tattico tra luce e visibilità (riduzione notturna del raggio: proposta).
- **X-03 — Suoni:** tre canali (ambiente, località/oggetti, eventi) con layer clima/stagioni e giornata; audio locale per selezione **oppure zoom ≥30%**, dissolvenze, attenuazione e limite voci. Il thread [Pixabay/Drive](sources/PIXABAY-SOUNDS-2026-10-14.md) riporta 24 MP3 repertoriati ma non ascoltati; gli asset **non sono nel repository/deployment fino a import verificato**.
- **X-04 — QA visuale:** fixture, più rotazioni camera, controlli di occlusione, verifiche manuali descritte, regressioni automatiche.
- **X-05 — Pubblicazione:** pagina CONQUER, devlog, feedback/follower, donazioni opzionali, itch.io; Steam possibile più avanti.

## Nuovi requisiti documentati negli export 12–15/10

Fonti precise: [ECONOMY](sources/ECONOMY-2026-10-12.md), [VISUAL/AUDIO](sources/VISUAL-AUDIO-2026-10-14.md), [MINIMAP](sources/MINIMAP-2026-10-15.md). I codici seguenti non sono implementazioni automaticamente confermate.

- **E-01 — Economia mista:** confermare nell'end-to-end la proprietà *lord* vs capitale L4 aggregato, compravendita delle imprese e scorte con quota 0/25/50/75/100%; **parziale nel codice**, niente agente contabile individuale.
- **E-02 — Filiera e mercato:** fonti `food/wood/stone/metal/equipment/luxury`, oro valuta; varianti pregiate **tag**, non nuovi contatori obbligatori; export solo con domanda/costi reali; **regole e motore base esistono, catena completa da validare**.
- **E-03 — Tempo e feedback militare:** giorno di lavoro → output reale, mercato sabato, riposo domenica, bilanci annuali; assedio/incursione deve interrompere la produzione senza inventari concorrenti.
- **V-01 — Renderer 3D WebGL2 vs sprite:** **CODICE SU MAIN**: castello/scena [db6857c](https://github.com/erykwest/CONQUER/commit/db6857c2af21b4010077107876f59cc300374697) e default WebGL2 con fallback Canvas [cc6830a](https://github.com/erykwest/CONQUER/commit/cc6830ac2b61d6a0769a4e0a9302ab639295caf0). **RESTANO DA VERIFICARE**: confronti ripetibili su cutaway, stati di cantiere, danni, prestazioni RAM/VRAM, e pipeline finale di asset.
- **V-02 — Cache e prestazioni:** misurare 192 voci bitmap e 32 MiB nominali dei compositi, ora confrontando **WebGL2 3D predefinito e Canvas fallback**; identificare VRAM/RAM, eviction e perf prima di creare loader concorrenti.
- **V-03 — Animazioni lavoro popolani:** **MERGED SU MAIN** con sette utensili e fasi contestuali in [#71](https://github.com/erykwest/CONQUER/pull/71); restano QA visiva/performance; accessori stagionali **CODICE SU BRANCH** `feature/seasonal-clothing` (overlay guardaroba, braccio col colore del mantello). Non confondere animazioni con lavoro economico/operai L1 della #55.
- **V-04 — Audio:** streaming musica current+next, SFX e ambience on demand, crossfade, controllo licenze/tracce Suno; **DIREZIONE**, non audio già pubblicato. Fonte SFX distinta: [playlist Pixabay e inventario Drive](sources/PIXABAY-SOUNDS-2026-10-14.md), da verificare file per file.
- **UI-01 — Minimappa + LOD:** **CODICE MERGIATO SU MAIN** il 16/10 via [PR #44](https://github.com/erykwest/CONQUER/pull/44) ([2e7582d](https://github.com/erykwest/CONQUER/commit/2e7582d33575fcbdfa76605a08b09746327457c9)); **DA VALIDARE** nel browser ISO/plan, rotazioni, selezione, fog, mobile e benchmark. Il Building LOD semplificato è nella minimappa, **non** nel mondo 3D principale.

## Requisiti per promuovere un'idea al lavoro

1. Identificare il *contratto/sistema* già esistente da riutilizzare.
2. Dare ID, proprietario di modulo, milestone, dipendenze, criterio di accettazione e test.
3. Verificare se una branch o PR ne contiene già una parte; indicare **HEAD SHA**.
4. Aggiornare la [roadmap](ROADMAP.md) solo se cambia davvero l'ordine delle priorità.
5. Chiudere soltanto con prova riportata in [STATUS.md](STATUS.md).

## Nota voice — 21 ottobre 2026 — priorità per ciclo giocabile

> Annotazione progettuale, **non implementazione né certificazione QA**. Tenere distinte funzionalità su `main`, PR aperte e test superati.

- **Core loop verticale:** territorio e risorse → popolazione e produzione → cantieri e castello → difesa e assedio → conseguenze persistenti e ricostruzione. Obiettivo: una partita completa, non sottosistemi isolati.
- **P0 economia/cantieri:** riconciliare ledger e `State.resources`, resa e calendario agricolo, assegnazione effettiva L1 ai cantieri (PR #55 aperta nello snapshot), consumo reale di risorse e tempo; impedire completamento senza operai.
- **P0 castello funzionale:** collaudare accessibilità, capienze e stock di Built Sections, magazzini, armerie, presidi e percorsi interni; geometria e accessi devono influire sulla difesa.
- **P0 assedio end-to-end:** collegare danni, terrapieni, accessi, blocco rifornimenti, fame, sortite, ripiegamento verso Mastio, conquista/resa e ricostruzione. Le meccaniche isolate già integrate non equivalgono a un assedio completo.
- **QA estensiva:** simulazione headless multi-seed e pluriennale, test di pathfinding e ricalcolo ostacoli, centinaia di scontri/assedî automatizzati, save/load in ogni stato critico, benchmark WebGL/Canvas e carichi simultanei; monitorare spike GPU rilevati in audit.
- **Design ancora da definire:** condizioni di vittoria/sconfitta, progressione della partita, IA strategica avversaria, leggibilità delle cause nei pannelli, recupero dalle sconfitte.
- **Differenziatori:** castello progettato dal giocatore come campo di battaglia fisicamente significativo; insediamenti che emergono da territorio/lavoro; guerra e assedi con conseguenze economiche persistenti.
- **Scope:** rinviare diplomazia avanzata, filiere lunghe, professioni/materiali aggiuntivi e polish grafico non necessario. Feudi/tributi/carovane solo dopo economia locale stabile.
- **Criterio di demo:** il giocatore sviluppa un insediamento, costruisce e rifornisce una fortezza, affronta un assedio con esito motivato e continua nel mondo modificato.

## Nota voice — ordine pubblico, criminalità e giustizia cittadina

> Proposta di design da valutare, **non implementata**. Trattare le punizioni pubbliche come elemento storico-sociale contestualizzato, non spettacolo grafico.

- **Criminalità urbana:** indicatore locale dinamico, influenzato da povertà, disoccupazione, carestie, densità, ricchezza commerciale, presenza di ronde e capacità di applicare le leggi. Distinguere furti, aggressioni, contrabbando e disordini senza simulare ogni reato individualmente.
- **Effetti economici:** criminalità elevata scoraggia l'insediamento di mercanti e artigiani, riduce afflusso di carovane, entrate fiscali e disponibilità di beni; sicurezza e reputazione commerciale favoriscono il mercato. Prevedere inerzia temporale, non variazioni istantanee.
- **Forze comunali:** introdurre guardie civiche o milizia urbana assegnabile a ronde interne, pattuglie delle porte, presidio del mercato, sorveglianza notturna e intervento su disordini; costo in personale, salari ed equipaggiamento; sottrazione di uomini ad altri incarichi.
- **Ordine pubblico leggibile:** eventi e feedback visibili (furto al mercato, commerciante che rinuncia a stabilirsi, pattuglia che interviene), mappa delle zone a rischio, copertura delle ronde e registro delle decisioni.
- **Giustizia e punizioni pubbliche:** possibilità di tribunale/giudizio cittadino, bandi e ammonimenti, multe, gogna, detenzione e — dove coerente con ambientazione e scelte di design — esecuzioni pubbliche. Rappresentazione sobria e non grafica; preferire evento narrativo/animazione distante, senza dettagli cruenti.
- **Conseguenze e compromessi:** sanzioni possono aumentare deterrenza nel breve periodo, ma repressione eccessiva può diminuire consenso, fiducia e immigrazione; efficacia legata anche a legittimità, proporzionalità e capacità amministrativa. Evitare la regola semplicistica 'più esecuzioni = meno crimine'.
- **Integrazioni:** connettere ordine pubblico a popolani, lavoro, economia, commercio, guardie, allarmi, calendario giorno/notte e reputazione cittadina; non creare un minigioco separato.
- **Priorità:** prima modello aggregato di criminalità, guardie/ronde e impatto sul commercio; poi eventi di giustizia e rappresentazione pubblica. QA con simulazioni su più stagioni e test di equilibrio fra sicurezza, costo delle guardie e prosperità.

## Nota voice — filiera alimentare, colture e foraggio invernale

> Proposta progettuale da valutare, **non implementata**.

- **Risorsa cibo articolata:** mantenere `cibo` come categoria aggregata per i bisogni alimentari, distinguendo sotto-risorse **carne, pesce, cereali e ortaggi**. Conservare quantità e disponibilità delle singole categorie per produzione, stoccaggio, consumo e commercio.
- **Colture e raccolto:** i campi producono una risorsa agricola grezza (`crop`/raccolto), distinta dal prodotto alimentare trasformato. Definire per tipo di coltura la destinazione: cereali per alimentazione, foraggio per animali, eventuale semina futura; non assumere che ogni raccolto richieda molitura.
- **Mulino:** introdurre una trasformazione esplicita per i raccolti cerealicoli destinati al consumo umano (raccolto grezzo → prodotto macinato/farina, oppure cereali alimentari secondo la nomenclatura finale), con resa, capacità e tempi di lavoro. La macinazione non deve essere obbligatoria per il foraggio.
- **Pascoli e allevamento:** durante la stagione favorevole il bestiame può pascolare all'aperto; durante l'inverno resta nei recinti/lotti/stalle e consuma scorte di `crop` grezzo destinato a **foraggio**, senza passare dal mulino.
- **Scorte stagionali:** bilanciare raccolto, consumo umano, mangime animale e riserva per semina. Se il foraggio non basta, conseguenze su salute, mortalità e produttività degli animali; impatto successivo sulla disponibilità di carne e altri prodotti zootecnici.
- **Dipendenze:** integrare campi, calendario e inverno, magazzini, mulini, allevamenti, consumo popolazione, mercato e ledger economico unico. Evitare duplicazione tra risorse visuali e contabili.
- **Test richiesti:** simulazioni multianno di semina/raccolta, capacità di molitura, approvvigionamento alimentare e sopravvivenza del bestiame durante inverni lunghi; verificare che i cicli siano sostenibili senza microgestione eccessiva.

## Nota voice — controlli DEV e progressione visiva dei cantieri

> Richieste di sviluppo, **non ancora implementate**. I toggle DEV non devono alterare le regole delle partite normali.

- **DEV — Instant Build:** pulsante/toggle per completare immediatamente cantieri e strutture durante i test, senza attesa del tempo di costruzione; deve valere anche per le stanze e gli allestimenti interni del castello.
- **DEV — No Resource Consumption:** secondo pulsante/toggle indipendente per disattivare il consumo delle risorse durante costruzioni, ampliamenti e allestimenti; combinabile con Instant Build per test rapidi.
- **Tempi di costruzione reali:** le stanze del castello e i loro allestimenti, attualmente istantanei secondo la segnalazione, devono entrare nel normale sistema dei cantieri con durata, costo e requisiti di lavoro, coerenti con le altre strutture.
- **Progressione visiva universale:** tutte le categorie di edifici, sia del giocatore sia delle altre fazioni/insediamenti, devono mostrare fasi costruttive progressive legate all'avanzamento effettivo, non un modello completo che appare alla fine.
- **Progressione visiva — montaggio pezzo per pezzo (prototipo su branch `feature/construction-props`, 2026-10-22):** [`settlement-construction-assembly.js`](../../src/settlement-construction-assembly.js) sostituisce il fantasma traslucido con l'edificio finito tagliato da una quota di cantiere che sale: muratura a corsi interi con l'ultimo corso posato concio per concio; telaio ligneo delle case L2+ in anticipo sul tamponamento; tetto in ritardo (puntoni → listelli → tegole dalla gronda al colmo); al 100% superficie identica all'edificio finito. Sorgenti: volumi del castello (`ConquerCastle3D.structureWorld`), modelli civici Blender, case urbane. Impalcature e gru seguono la quota reale e l'altezza locale di ogni lato (navata vs campanile; gru sul campanile). Provati: torre quadrata T2 H2, chiesa L2, casa L3 (QA statica + browser). Integrato il branch `case` (case L1–L4 con sporto, timpano su strada, torrette d'angolo, abbaini, tettoie): il montaggio usa la stessa costruzione della casa di `settlement-world3d.js` (`ConquerWorld3D.addHouse`, con etichette opzionali), riprovato su L1–L4; torrette d'angolo non provate in cantiere (richiedono incroci stradali). Estese le prove (22/10): torre tonda, porta (varco del passaggio ritagliato, ponteggi solo sui fianchi), muro e palizzata con **avanzamento orizzontale** a tratti lungo l'asse (palizzata palo per palo, geometria ricostruita da `drawPalisadePostLine`), sezione `built` (timpani distinti dal tetto), taverna, mercato. Torri e porte hanno ponteggi **su tutti i lati**: edificio e oggetti sono dipinti come un'unica immagine ordinata per profondità e messa in cache (`ConquerMesh3D.drawCached`), ridisegnata un cantiere per frame; con 10 cantieri il frame passa da ~1 s a 2–6 ms. Restano col fantasma traslucido: torri e porte in legno; camminamento/terrapieno delle palizzate T2/T3 compaiono solo a fine lavori. **Residui:** dettagli 2.5D del castello (finestre, portali, texture) assenti durante il cantiere; mura, porte, `built`, mercato, taverna e case L1/L2 non provati; nessuna animazione di posa del pezzo; nessuna verifica di prestazioni con molti cantieri.
- **Elementi di cantiere animati:** impalcature e ponteggi, gru, carrucole, sollevamento e posa di materiali, lavoratori e attrezzi; comparsa/rimozione per fase e tipologia di edificio, senza animazioni scollegate dallo stato reale del cantiere.
  - **CODICE SU BRANCH `feature/construction-props` (2026-10-22):** kit Blender [`build_construction.py`](../../tools/blender/build_construction.py) → `src/assets/construction-models.js` (scale, campata di impalcatura modulare, cumulo materiali, banco del carpentiere con sega ad arco, banco del tagliapietre, paranco, gru a ruota) e [`settlement-construction-props.js`](../../src/settlement-construction-props.js): fasi `prep` (<12%: materiali e banchi), `raise` (12–90%: impalcatura impilata da terra piano per piano con l'avanzamento sui lati verso la camera (il budget di moduli accorcia le campate, mai i piani bassi), scale per piano, paranco a terra o gru a ruota posata sopra la muratura alla quota raggiunta e rialzata con essa), `finish` (≥90%: solo impalcatura), rimozione al completamento. Pietra/mattoni seguono `masonryMaterial`; carpentiere per legno. QA statica `qa/construction-props-regression.cjs` PASS; smoke browser locale su torre, torre tonda e muro.
  - **RESIDUI:** oggetti statici (nessuna animazione di sollevamento/posa); case e strutture `auto` del villaggio escluse; nessun legame con operai L1 effettivamente assegnati (PR #55) né con le risorse consegnate; geometria della struttura non ancora progressiva (il volume finale semitrasparente avvolge la gru in quota).
- **Integrazione e QA:** sincronizzare percentuale di avanzamento, geometria, operai assegnati e risorse effettivamente spese; verificare che i due toggle DEV funzionino separatamente e insieme, non contaminino i salvataggi normali e permettano il ripristino della simulazione standard.

## Nota voice — tempi di scavo per terraforming e fossati

> Requisito progettuale da implementare; **non indica funzionalità già completata**.

- **Terraforming non istantaneo:** ogni modifica del terreno richiede un tempo di lavoro/scavo proporzionato all'entità dell'intervento; applicare la stessa logica ai **fossati**, oggi segnalati senza tempi di realizzazione.
- **Nessun consumo di risorse materiali:** il terraforming non deve consumare legno, pietra, metallo o altre risorse economiche; il suo costo fondamentale è il **tempo**, deliberatamente elevato.
- **Forte disincentivo alle modifiche estese:** rendere molto onerosi temporalmente scavi e rimodellamenti massicci, così da favorire interventi mirati a rinforzare, proteggere o adattare posizioni strategiche, invece di riscrivere liberamente il paesaggio.
- **Avanzamento effettivo:** collegare la durata a volume di terra movimentata, estensione/profondità e disponibilità di lavoratori, in coerenza con il sistema cantieri; mostrare lo scavo in fasi progressive, senza completamento istantaneo nella partita ordinaria.
- **Modalità DEV:** `Instant Build` può saltare l'attesa per test; `No Resource Consumption` non modifica i tempi di scavo, dato che il terraforming non consuma materiali già di suo.
- **QA:** verificare durata e proporzionalità per fossati piccoli/grandi e lavori di terra, sospensione/ripresa dei cantieri, save/load, navigabilità e aggiornamento delle difese durante e dopo lo scavo.

## Nota voice — meteo con effetti reali su cantieri e lavoratori

> Requisito progettuale da sviluppare, **non implementazione confermata**.

- **Meteo simulato:** condizioni meteorologiche variabili (sereno, pioggia, pioggia intensa, neve, gelo, vento forte) con durata e stagionalità, collegate al calendario già presente.
- **Impatto prioritario sui cantieri:** il maltempo deve **rallentare l'avanzamento effettivo** delle costruzioni e prolungare i tempi di completamento, senza limitarsi a effetti grafici. Intensità e tipo di fenomeno determinano penalità differenti; eventi estremi possono sospendere temporaneamente specifici lavori all'aperto.
- **Lavoratori:** produttività ridotta per attività esterne durante condizioni avverse, distinguendo dove utile i lavori al coperto da quelli esposti; evitare di penalizzare indiscriminatamente tutte le professioni.
- **Terraforming e fossati:** scavi esposti particolarmente sensibili a piogge intense, gelo e neve, sommando l'impatto meteorologico ai tempi già volutamente elevati.
- **Feedback al giocatore:** mostrare causa e peso del rallentamento nei pannelli del cantiere (es. `Rallentato dalla pioggia`) e aggiornare le stime di completamento in modo comprensibile.
- **Modalità DEV:** `Instant Build` deve permettere test immediati anche con meteo avverso; in partita normale il meteo incide sempre sulla produttività.
- **QA/bilanciamento:** simulare cantieri in tutte le stagioni e condizioni, verificare accumulo corretto dell'avanzamento, pause/riprese, salvataggi e assenza di blocchi permanenti; evitare che il clima renda impossibile la progressione.

## Nota voice — spedizioni militari, convogli di rifornimento e accampamenti d'assedio

> Proposta progettuale da sviluppare, **non implementazione confermata**. Riutilizzare dove possibile il sistema esistente di accampamento notturno delle truppe.

- **Invio di contingenti:** introdurre una meccanica per organizzare e spedire contingenti militari fuori dall'insediamento, con destinazione, percorso, composizione, tempi di marcia e ordini di missione, inclusi attacco e assedio.
- **Carri di rifornimento:** consentire carri logistici che accompagnano le colonne militari, trasportando provviste e materiali; scorte finite, consumo durante marcia e permanenza, possibilità di rifornimento e vulnerabilità dei convogli.
- **Due modalità di campo:** distinguere l'**accampamento notturno automatico**, temporaneo e leggero, da un **accampamento militare persistente** che il comandante attaccante può scegliere di insediare vicino all'obiettivo e mantenere durante un assedio.
- **Campo d'assedio costruibile:** offrire un sottoinsieme deliberatamente limitato del Builder: tende/zone di riposo, area deposito e carri, **palizzate leggere**, **torri di avvistamento** e pochi accessi difensivi. Non replicare l'intero catalogo di edifici e fortificazioni del castello.
- **Costruzione e vincoli:** realizzazione progressiva con tempo, lavoratori/soldati assegnati e materiali trasportati o reperiti; la posizione e il perimetro del campo influiscono su visibilità, sicurezza, percorsi e capacità di lanciare attacchi.
- **Assedio integrato:** il campo persistente diventa base operativa dell'attaccante per presidiare il territorio, organizzare sortite/assalti, accumulare rifornimenti e mantenere un blocco; il difensore può tentare incursioni contro campo e carri, interrompendo la logistica.
- **Persistenza e UX:** il campo resta finché non viene smantellato, abbandonato o distrutto; distinguere chiaramente nel comando UI 'bivacco notturno' da 'stabilisci campo d'assedio'.
- **QA:** testare spedizioni, consumo scorte, continuità dei carri, costruzione delle difese leggere, pathfinding di grandi colonne, assalti/sortite, interruzione rifornimenti e save/load durante assedi lunghi.

## Nota voice — navigazione mercantile e militare (orizzonte futuro)

> **Backlog di lungo periodo**, non priorità per il ciclo giocabile attuale; nessuna implementazione richiesta ora.

- **Navi mercantili:** prima versione navale orientata a trasporto e commercio, riutilizzando per quanto possibile le dinamiche logistiche già previste per i carri (carico, scorte, itinerario, trasferimento di risorse, destinazioni, rischio/intercettazione). Capacità indicativa di **circa dieci carri per nave**, valore iniziale da bilanciare.
- **Vincoli di navigazione:** porti e punti d'imbarco/sbarco, percorsi sull'acqua, tempi di viaggio, capacità di carico e collegamento al sistema economico; preferire una prima iterazione senza combattimento navale.
- **Navi militarizzate:** evoluzione successiva con **baliste** imbarcate e trasporto di truppe, inclusi **arcieri e fanti**; imbarco/sbarco, spazio disponibile e supporto alle operazioni militari costiere.
- **Combattimento navale:** riconosciuto come sottosistema complesso (movimento, ingaggi, armi di bordo, unità trasportate e possibile abbordaggio). Rimandare progettazione dettagliata e implementazione a una fase successiva, evitando che blocchi economia, cantieri e assedi terrestri.
- **Sequenza suggerita:** commercio marittimo e navi-cargo → trasporto truppe → armamento e scontri navali. Testare a ogni fase la compatibilità con convogli terrestri, risorse e persistenza.

## Nota voice — varianti regionali e commercio interregionale (lungo periodo)

> **Visione di lungo periodo, non implementata.** Distinguere quattro ambientazioni/istanze di gioco da quattro server fisici: l'eventuale architettura di hosting va decisa solo in seguito, in base a necessità reali.

- **Core comune:** mantenere un unico motore e le medesime meccaniche di base, variando anzitutto asset, materiali, architetture, vegetazione e atmosfera per area geografico-culturale; introdurre solo in seguito differenze leggere di produzione e disponibilità delle risorse.
- **Ambito regionale:** attuale riferimento visivo **Europa centrale**; possibile variante **Europa mediterranea** (Italia/Spagna, già in parte suggerita dagli edifici in `clay`); possibile variante **area araba/mediorientale** con proprio repertorio edilizio e ambientale. La proposta cita **quattro istanze principali**, ma definisce per ora solo tre ambiti: **quarta regione da definire**, senza inventarla.
- **Beni locali ed esotici:** valutare produzione regionale di **vino** e altri beni distintivi, oltre a merci importate come **spezie** e vini di altre regioni; le merci esotiche possono esistere inizialmente solo come prodotti di commercio, senza richiedere una filiera locale completa.
- **Geografia commerciale:** attribuire rilevanza alle rotte marittime e ai collegamenti verso regioni/climi più settentrionali o meridionali; disponibilità, prezzo e convenienza dei beni dipendono da provenienza, accessibilità e trasporto.
- **Architettura e scope:** preferire configurazioni/data pack regionali sopra una simulazione condivisa, evitando quattro fork divergenti del codice. Prima consolidare economia, trasporti e gameplay locale; poi introdurre asset regionali, mercati interregionali e infine eventuali piccole differenze meccaniche.

## Nota voice — revisione urgente pannelli amministrativi e dashboard storiche

> **Priorità alta, richiesta di sviluppo; non ancora implementata.** I grafici devono rappresentare dati reali della simulazione, non valori fittizi.

- **Riorganizzazione pannelli amministrativi:** dashboard leggibili, ispirate ai gestionali strategici, per comprendere rapidamente stato, cause e tendenze dell'insediamento.
- **Economia nel tempo:** grafici storici dei flussi di produzione, consumo, importazioni, esportazioni, scorte, entrate e uscite; evidenziare surplus, deficit e colli di bottiglia per risorsa.
- **Mercato:** andamento nel tempo dei prezzi delle singole merci, disponibilità, domanda/offerta e oscillazioni; distinguere chiaramente prezzo attuale e storico e spiegare quando la variazione è dovuta a carenza o abbondanza.
- **Popolazione:** andamento pluriennale della popolazione con nascite, morti, immigrazione/emigrazione e, se già disponibili nella simulazione, categorie sociali/lavorative; visualizzare crescita o declino e relative cause.
- **Interazione e leggibilità:** filtri per risorsa e periodo, scale temporali coerenti con calendario del gioco, tooltip e indicatori sintetici con collegamento ai dettagli.
- **Prerequisito tecnico:** verificare quali serie storiche esistono davvero; aggiungere raccolta periodica e persistenza di snapshot aggregati solo dove mancano, usando un unico ledger economico affidabile. Evitare grafici che inventino storico o prezzi in assenza di meccaniche reali.
- **QA e prestazioni:** confrontare valori dei grafici con stato effettivo della simulazione, testare salvataggio/caricamento e anni multipli, mantenere basso il costo di aggiornamento UI.
- **Sequenza suggerita:** prima pannelli economia/mercato/popolazione con serie disponibili, poi approfondimenti e strumenti di confronto; la complessità UI può essere contenuta, ma va verificata la disponibilità dei dati storici.

## Nota voice — abbigliamento stagionale e meteo degli abitanti

> **CODICE SU BRANCH `feature/seasonal-clothing` (23/10/2026), non ancora su main.** Scelta: **overlay a strati** sopra la figura procedurale, non skin alternative. Catalogo di 9 capi in `src/settlement-wardrobe.js`, visibile nell'Asset Lab (formato «Abbigliamento»). Restano aperti: QA visiva in partita con molti abitanti, performance misurata, la «temperatura» (oggi solo mese + meteo) e le divise/attrezzi professionali (i soldati non indossano capi stagionali).
>
> - **Pioggia/temporale:** mantella cerata + cappuccio per tutti, in ogni stagione.
> - **Inverno:** mantello per classe (pelle di pecora popolani, lana artigiani, pelliccia mercanti) aperto sul davanti per lasciare visibile la tunica di classe; berretto di pelliccia o cappuccio di lana; con neve tutti col cappuccio.
> - **Estate serena:** cappello di paglia (75% popolani, 45% artigiani, 30% mercanti); niente con la nebbia.
> - **Mezze stagioni ventose/nebbiose:** scialle di lana per circa il 45%.
> - **Colori per classe (tuniche e capi in tessuto):** L1 grigio/beige, L2 verde/marrone, L3 colori primari desaturati, L4 colori primari accesi. Cappucci di lana, mantelli, scialli e mantelle cerate (più scure) prendono la palette della classe ed evitano il colore della tunica; paglia, pelliccia e pelle di pecora restano nei colori naturali. Lavoratori anonimi e brigata antincendio sono L1.
> - **Transizioni:** novembre e marzo vestono ~45% degli abitanti per l'inverno, maggio e settembre ~40% per l'estate; chi indossa il mantello a novembre lo tiene a dicembre. Il meteo cambia per giorno, quindi la pioggia veste tutti insieme.

- **Skin stagionali dei popolani:** in inverno usare pelli, tuniche pesanti e mantelli; in estate cappelli di paglia e tuniche corte/leggere.
- **Pioggia:** aggiungere mantelli antipioggia o coperture appropriate durante le precipitazioni, indipendentemente dalla stagione.
- **Selezione automatica:** variare l'abbigliamento in funzione di stagione, temperatura e meteo corrente, senza richiedere microgestione al giocatore; conservare ruolo e riconoscibilità del personaggio.
- **Integrazione grafica:** riutilizzare animazioni e scheletri esistenti, prevedendo varianti di equipaggiamento/overlay compatibili con movimento e lavoro; evitare cambi istantanei visivamente incoerenti se possibile.
- **Priorità e QA:** miglioramento visivo successivo alla meccanica del meteo; verificare performance con molti abitanti, corrette transizioni stagionali e nessuna interferenza con divise/attrezzi professionali.

## Nota voice — overlay DEV FPS e grafico prestazioni (30 secondi)

> Funzionalità richiesta per il backlog; **non implementata**.

- **Overlay in gioco:** visualizzare in alto a sinistra un contatore FPS aggiornato in tempo reale e un piccolo grafico scorrevole degli **ultimi 30 secondi**.
- **Controllo DEV:** aggiungere un toggle nel pannello DEV per mostrare/nascondere l'overlay senza riavviare la partita; disattivabile per non interferire con l'interfaccia ordinaria.
- **Rilevazione lag:** rendere evidenti cali improvvisi di FPS e picchi di frame time; privilegiare una traccia dei tempi per frame (ms) oppure affiancarla agli FPS per distinguere meglio gli spike.
- **Impatto minimo:** campionamento e rendering dell'overlay leggeri, buffer temporale limitato a 30 secondi e nessun costo significativo quando disattivato.
- **QA:** verificare accuratezza, comportamento in pausa e a differenti frame rate, corretto reset della finestra temporale e funzionamento su renderer supportati.
- Navi: salvare la livrea con la nave quando la flotta verrà persistita (oggi è solo runtime).
- Pescatori: pesce come bene a parte e pescheria al mercato; percorso delle barche che evita moli e altre navi; il pescatore a piedi tra casa e molo.
- Uscite via mare: navi mercantili che entrano ed escono dalle 3 uscite di mare; rimuovere nei salvataggi vecchi la strada già costruita verso il mare.
- Cantiere navale: annullare un ordine; navi straniere e mercantili che usano le uscite via mare.
- Navi mercantili: carovane mercantili L4 via mare quando i viaggi L4 diventeranno fisici.
- DEV: togliere il blocco `Fai arrivare qui` dal pannello del molo (`ConquerFleet.devPierHtml`) quando non serve più.
- Navigazione: evitamento laterale (oggi chi sta dietro aspetta e basta); rotte ricalcolate se un molo viene costruito mentre una nave è in viaggio.
- Navi militari: più battaglie navali insieme (oggi una sola alla volta), scorta dei convogli, comandi dal pannello (segui; Attracca fatto).


### CIRCLE — 2026-10-28
2026-10-28 — CIRCLE skeleton (branch `circle`): domain states, barrier eligibility, compartment/depot contracts, deep-first storage, capture ledger and civilian fallback added. TODO: actual geometry loops, natural terrain impassability, gate/access orientation, siege control, civilian pathfinding, persistence, runtime integration, visual and automated regression.


### CIRCLE — avanzamento 2026-10-29 (branch `circle`)
- **Fatto nel branch:** detector di compartimenti chiusi (fortificazioni complete, scarpate ripide, mare/montagne, terraforming), due settori laterali, cerchie annidate, taglio brecce, accessi gate aperto/chiuso, ponti praticabili, profondità e collegamenti, API `window.ConquerCircle`.
- **Aperto:** verifica visuale e prestazionale su scenari reali; interfaccia debug/overlay; identità persistente dei compartimenti; aggancio a controllo militare/ingressi nemici (scale, torri d'assedio); scelta sicura delle destinazioni di fuga e relativa IA; accessi lato costruzioni, deposito interno per built senza ingresso certo; scorte fisiche e produzione settoriale; QA end-to-end e protezione regressioni di navigazione.
- **Vincolo:** edifici civili, recinti e siepi non chiudono compartimenti; le zone dipinte white/yellow/green non vengono sostituite. Le brecce non implicano automaticamente conquista.


### CIRCLE — stato invaso/sicuro — 2026-10-29
- **Branch `circle` presente:** classificazione militare sulle posizioni reali delle unità, con distinzioni minaccia da scala, infiltrazione sulle mura, invasione a terra, contesa con difensori, allerta e sicuro; readout Combat e API read-only; refresh durante tick, spawn, eliminazione nemici, pennelli/allarmi. Test di controllo, topologia e adapter aggiunti. **Presente nel branch:** `markBreach` conserva un compartimento assediato come `compromised`, non sicuro, fino alla ricostruzione; la presenza nemica lo porta a `invaded` senza conquistarlo.
- **Da completare:** serializzazione e identità stabile tra salvataggi dei compartimenti compromessi (il mantenimento dopo breccia d'assedio funziona solo nella sessione attiva); controllo e cattura confermata, riconquista e ripristino della sicurezza; connessione all'IA ritirata civili e al sistema economico (depositi localizzati, perdita scorte solo alla conquista, produzione residuale), test browser, regressione reale e profiling. Distinguere effetti delle truppe sulle mura da vera occupazione a terra.
- **Non cambiare:** white/yellow/green zone territoriali e gestione della nebbia di guerra non definiscono il possesso militare.


### CIRCLE — prossimo lavoro dopo la conquista (29 ottobre 2026)
- **Fatto solo su `circle`:** certificazione automatica dopo occupazione non contestata per 0,5 giorni di gioco, persistenza `captured`, perdita one-shot delle scorte assegnate alle stanze conquistate, capacità disabilitata fino a riconquista; ricattura dopo 0,5 giorni con difensori presenti, senza restituire le risorse sottratte.
- **Ancora da fare:** A) ritirata progressiva dei civili attraverso i portali effettivamente aperti verso il compartimento contiguo più sicuro; B) produzione residua negli edifici dei compartimenti non invasi e riduzione della manodopera disponibile; C) bottino lato assalitore e pannello logistico per singolo deposito; D) browser QA reale, benchmark performance, ID di settore di lunga durata oltre la ricostruzione procedurale, verifica collisioni/porte e scenari complessi di assedi simultanei.
- **NOTA:** la distribuzione dello stock per stanza è un'allocazione deterministica, non una simulazione di trasporto con popolani; l'economia `ConquerEconomy` e le risorse builder NON sono state fuse.


### CIRCLE — QA baseline 29 ottobre 2026
- **Verificato:** Node 22 CI [run #40912609993](https://github.com/erykwest/CONQUER/actions/runs/40912609993), 65/65 PASS; workflow automatico attivo su `circle`.
- **QA aperta:** prova gameplay browser sulla branch `circle`, assedio contemporaneo di cerchie concentriche/radiali, salvataggi dopo molte campagne, prestazioni della topologia raster e controllo UI in pausa.


## Campi L2 — 05/11/2026

D-051 risolta per scelta dell’utente: campi solo L2. Recupero residuo jobmanager nel branch fix/fields-l2-only; chiusura dopo merge e rimozione della branch storica.

- **FIELD-LEND · CODICE SU BRANCH `fix/idle-peasants` (13/11/2026, [D-FIELD-LEND-261113](DECISIONS.md)):** contadini senza lavoro al campo, rifatta dopo SOC-CLASS-02 (#206, campi L1). Ogni mattina lavorativa il campo chiede solo le strisce ancora aperte (0 in crescita o fuori stagione); gli L1 in più vanno a un altro campo in stagione, poi agli altri lavori L1 (cantieri, taglialegna, carrettieri…) secondo il Job Manager. Al campo si disegnano esattamente gli L1 che l'economia paga lì, uno per striscia; la squadra di fondazione non coltiva. Chi finisce a metà turno rientra a piedi e viene riassegnato la mattina dopo.
  - **DA VERIFICARE:** prova in partita reale (maggio con un cantiere aperto: i contadini L1 compaiono al cantiere; ottobre a striscia finita: rientro a piedi). CI del branch.
  - **APERTO, non in questa PR:** il salario dei campi si paga ancora sul personale presente nel giorno di paga (fuori stagione 0); resa autunnale e calendario fisico restano O-002.

## 2026-11-11 — Integrazione urgente figure-billboards (pre-merge)

Recuperati i cinque commit residui 31cb32d, 2408397, 8e541fd, e4b06cc, 0ff543d sulla base main e4230db. La parte navale precedente era già in #150. Civili, lavoratori, carpentieri e marinai entrano nel depth buffer World3D; atlante 2048 con caselle 64px, 1024 posti, pose condivise, riuso LRU e upload incrementale. Conservati LOD militare, addOutbuilding, ingresso del mastio, arte e guarnigioni. Recuperati layout TEST, cache accesso pozzi, traslazione mesh navi, indice spaziale ostacoli e Trabucco DEV con scenario QA.

QA locale: 165 regressioni deterministiche PASS. Aggiunta prova browser sul painter reale dei civili, occlusione da murature, riuso atlante, picking militare e fallback Canvas; inserita nel workflow Main fixes. Audit Lab completo: 1473 render, 0 errori; rivisti Popolazione, Truppe e confronto browser dietro la torre. Firme di queste categorie invariate; annotata la revisione nella baseline, senza accettare i 184 cambiati locali o i 15 stati tetto nuovi estranei a questa integrazione. Prova browser dedicata PASS. CI remota da completare prima del merge. Nessun nuovo modello, nessuna modifica alle priorità ROADMAP. Restano i limiti originari del Trabucco: non persistito, serventi colpibili solo via API, munizioni non simulate.


## 2026-11-15 — Integrazione PR #199 (pre-merge)

Riallineata UI2 quickfix alla main 6c5ac79; conflitto solo nel diario, mantenute entrambe le voci. PASS locale Builder menu, 5 runtime-integrity test, export Wiki fresco. Browser Chromium PASS: Argilla, barre senza sovrapposizioni a 1024/1180/1440px, saved/error/unsaved (anche errore cloud), nessun pageerror. CI del nuovo HEAD da verificare prima del merge. ROADMAP e DECISIONS invariate: nessuna nuova regola di simulazione.


## 2026-11-15 — Integrazione PR #162 dopo UI2 (pre-merge)

Riallineato il branch regionale alla main a0ed0c7, preservando FIELD-LEND #212 e UI2 #199. Merge automatico senza conflitti di codice; regole regionali e limiti gia documentati invariati. Verifica finale affidata alla CI del nuovo HEAD (suite completa, Sea and pier, browser e Asset Lab) prima dello squash. ROADMAP e DECISIONS invariate rispetto alla PR: nessun requisito aggiunto in integrazione.
# Livello 4 — Indice dei requisiti e backlog inter-sistemi
## 2026-11-26 — THREAT-ALERTS-261126 · Minacce nel centro avvisi

**FATTO sul branch `fix/threat-alerts-261126`, NON MERGE.**

- [x] Banner delle minacce sostituito dal centro avvisi, con «Vai» e ×.
- [x] Causa `open` per la sete: avviso «Insediamento non chiuso / protetto».
- [ ] Verifica in gioco dell'avviso con una cinta reale e un nemico nei paraggi.

## 2026-12-02 — CAMPAL-BATTLE · Scenario DEV e prestazioni

**FATTO sul branch `feature/combat-formation`, NON MERGE.**

- [x] Layout di prova DEV «CAMPAL» (245 contro 245, 28 reggimenti) nel selettore in fondo al pannello DEV, condiviso con il benchmark della PR #326.
- [x] Gore/frecce a terra in layer cotti; cache pose per leve e armigeri; `sighted` indicizzato; `getError` meno sincrono (1,37 → 4,66 FPS).
- [x] Cavalieri montati e cartelli stradali da tile; atlante unico LRU per le pose a piedi (mischia +25% nell'A/B).
- [x] Ricarica casuale per arciere (1,3–2,7 s, media 2 s): niente più raffiche sincrone a ondate.
- [x] Pozze dei cadaveri; punti della minimappa; `shoot` delle regole.
- [x] Regole di mischia su griglia 1 U invece di O(amici×nemici).
- [x] Figure a piedi WebGL anche in mischia (budget 24 tile/frame, card precedente come sostituto); leve in 3 tuniche (marrone, beige, grigio).
- [x] Contatore FPS accanto a Seleziona; cadenza di disegno corretta (20–24 → 28–30 FPS a parità di draw).
- [ ] 30 FPS stabili: draw medio sotto 20 ms anche in mischia densa (oggi 11–25 ms).
- [x] Bug LOD: le carte non vengono mai ingrandite oltre la loro risoluzione; da vicino figure dal vivo a pieno dettaglio; figure fuori schermo scartate.
- [x] Zoom alto: cache nitida per livello di zoom (pagine liberate allontanandosi), nessun tetto al dettaglio.
- [ ] Occlusione delle file coperte (proposta, non decisa).
- [x] Raffinamento progressivo durante zoom/rotazione/pan (autorizzato 03/12): livello vicino ingrandito al massimo 2×, nitido 0,15 s dopo l'arresto (`ConquerLOD.cameraMoving`).
- [x] Livello di zoom successivo preparato nei tempi morti, solo con camera ferma e scena leggera (draw medio < 16 ms).
- [x] Sangue, pozze e frecce a terra come decal WebGL nella passata di fondo: coperti da edifici e mura, nitidi a ogni zoom.
- [x] Cadaveri come card WebGL con profondità: coperti da edifici e mura, coprono le gambe di chi sta dietro (stesse tile del 2D; restano 2D solo al livello «punto»).
- [ ] Card dei cadaveri in un atlante (oggi una texture e un draw per cadavere; costo misurato basso, non prioritario).
- [x] Rotazione: al massimo 4 pose nuove per frame a camera in movimento, raster e invio delle altre nei tempi morti.
- [ ] Rotazione: preparare in anticipo le viste vicine delle pose visibili (a camera ferma e scena leggera) — solo dopo aver aumentato la capacità dell'atlante.
- [x] Atlante delle pose 4096² (4.096 pose, prima 1.024 sempre piene): zero espulsioni, +24% frame a camera ferma; +85 MB GPU, approvato dall'utente.
- [x] Atlante delle pose su canvas GPU, invio del solo pezzo dal canvas: provato e scartato, più lento in rotazione (21,7 contro 25,5 FPS) perché la rasterizzazione passa nella coda GPU del frame (STATUS).
- [x] Mipmap dell'atlante senza rigenerare il 4096² a ogni invio: mipmap calcolate per pezzo (STATUS).
- [ ] A/B di FPS a macchina scarica per misurare le mipmap per pezzo sul frame in battaglia.
- [x] Livree e araldica nello shader: misurato, inutile in CAMPAL (2 livree, 14 pose su 1069). Fatto invece: pose degli armigeri per equipaggiamento, non per uomo (−5%).
- [ ] ~~Tuniche delle leve colorate nello shader~~: NON INTERESSATO (decisione utente 09/12: copricapo e viso devono restare per individuo; −31% pose misurato).
- [ ] Livree e araldica nello shader (meno varianti di posa).
- [ ] Zoom ancora sotto 30 disegni/s in mischia densa (cadaveri e figure da ridipingere al cambio di livello).
- [x] Un disegno per frame durante i gesti della camera (rotella, pan, rotazione): prima gestore + simulazione, due disegni per frame (STATUS 09/12).
- [x] Movimento della camera deciso una volta per disegno; l'input non ancora applicato conta come movimento.
- [x] Cadaveri in movimento: al massimo 16 tile nuove per frame.
- [x] Precarico a 2 livelli di zoom: provato e ritirato (pagine insufficienti, ricostruzioni continue a camera ferma).
- [x] Soldati oltre 2× durante il movimento: (a) carte dei soldati ingrandibili fino a 4× mentre la camera si muove, nitide 150 ms dopo (autorizzato 09/12, «1 ok»; i cadaveri restano a 2×).
- [x] (b) Carte da 256 px a camera ferma tra scala × dpr 4 e 8 (~335 MB di GPU, 1024 posti), oltre restano le pagine 2D; fermo vicino in mischia 5–15 → 19–29 FPS (autorizzato 09/12, «Sì, costruisci (b)»).
- [ ] Scatto di 110–310 ms allo stop della camera vicino (le carte lasciano il posto alle pagine 2D nitide): c'era già con il 2×.
- [ ] Rotazione vicina in mischia (13–30 FPS secondo il giro): processo GPU saturo di raster 2D sui canvas accelerati (overlay del combattimento, tile dei cavalieri, cartelli di prova, pulizie); confronto per fonte da fare prima di spostare questi disegni su canvas CPU o in WebGL (STATUS 09/12).
- [x] Cartelli stradali come mesh World 3D (prima ~430–2800 riempimenti 2D per frame a ogni movimento della camera).
- [x] Cavalieri come carte World 3D (accodati prima della passata frontale; stessa chiave e stesso disegno della tile 2D, ora nascosti da mura ed edifici come i fanti). A/B in rotazione vicina inconcludente (FPS e tempo GPU nella stessa forbice). Cadute, dissolvenze e zoom oltre scala x dpr 8 restano 2D.
- [ ] Cartelli stradali: fix futuro segnalato dall’utente il 09/12, da definire.
- [x] Sprite di stendardi e portali delle porte: ridipinti a ogni frame finché l’arme non era dipingibile; ora al più due volte al secondo.
- [x] Proiettili e lampi di mischia raggruppati in pochi tratti (~66 → 4,7 per frame); cadute come carte escluse per misura (0–0,8 figure dal vivo per frame; rivisto il 14/12: in mischia 1–2,6 e 2–10 ms di GPU per frame, voce sotto).
- [x] ~~Copie del canvas WebGL sul 2D sostituite da canvas sovrapposti~~: provato e ritirato il 14/12 («Sì, canvas sovrapposti»). Passate su canvas della pagina senza copia (contesto su OffscreenCanvas, framebuffer multicampione proprio, `transferToImageBitmap` verso canvas `bitmaprenderer`, 2D dopo la passata frontale su un terzo canvas): in rotazione vicina +1–4 ms di GPU per frame in due giri (16,1 → 17,3 e 23,0 → 27,2, quattro coppie alternate ciascuno, FPS uguali): i tre livelli in più costano al compositore più delle due copie. Patch conservata fuori dal repository. Neanche la copia unica regge: nel 92% dei frame di battaglia c'è 2D tra le due passate (~63 operazioni per frame: figure dipinte dal vivo, sangue).
- [x] ~~Velature della luce ambiente fuse in un solo riempimento~~: misurato il 14/12 («Sì, misura»), non è una leva. Di giorno sono due riempimenti a schermo intero (stagione, meteo); in rotazione vicina, alternando 2, 20 e 0 riempimenti, i 20 non costano in modo misurabile più dei 2 (≤ ~0,2 ms l'uno, sotto la deriva della battaglia). Lasciate come sono.
- [x] Cadute come carte ruotate attorno ai piedi, costruite il 14/12 («Sì, costruiscila»): carta della posa a riposo ruotata (`card.roll`, capsula ruotata), rinculo come spostamento, sangue in 2D sotto; A/B in rotazione vicina −2…−28 ms di GPU per frame (~−10 in media, 8 coppie su 8), FPS sotto il tetto +3–6; stesso disegno a fotogramma fermo salvo antialias e lampo del colpo su tutta la figura (come le carte in piedi). Indagine e proposta (14/12, «Sì, indaga»): tra le due passate 3D si dipingono dal vivo solo i soldati nei primi ~0,3 s della caduta (per scelta: la carta arriva a caduta ≥ 0,95 e spruzzo finito); in mischia 1–2,6 per frame, 2–10 ms di GPU per frame (A/B saltandole), ~1–3 ms l'una; il costo è il corpo (path e i 3–5 ritagli propri dell'arte del soldato), non il sangue né il ritaglio di occlusione urbana (in CAMPAL non scatta mai: toglierlo non cambia nulla), e un canvas a parte non lo toglie (software: 2–3 ms a figura sul thread principale; GPU: peggio). Proposta: carta della posa a riposo (attacco e guardia a 0, come la dipinge la caduta) ruotata in World 3D attorno ai piedi dell'angolo di caduta, capsula di profondità ruotata con lei, sangue e spruzzo in 2D. Stesso dettaglio delle carte in piedi; poche tile nuove (in mischia l'ultima carta di un soldato è di solito in guardia, la posa a riposo può mancare); da approvare. Le cadute a scatti (poche pose di caduta come carte) toglierebbero fluidità e servirebbero ~8 tile nuove per morte: sconsigliate.
- [x] Thread principale con molte truppe (`perf/main-thread-load`, 15/12, STATUS MAIN-THREAD-LOAD):
  - allarmi senza scansione di tutti gli osservatori;
  - griglia spaziale condivisa (`src/spatial-grid.js`) per i bersagli degli arcieri e per «chi vede chi»;
  - carte World 3D istanziate;
  - istantanea per tick in array tipizzati (`src/unit-store.js`) con il canale verso un worker;
  - pilota GPU della visibilità (`src/gpu-visibility.js`, non caricato dal gioco);
  - nebbia accesa di default.
  - Risultato a 980 uomini, nebbia accesa: da 12,6 a 16,0 FPS nella vista larga e da 9,2 a 14,9 nella vicina; a 1960 uomini da 7,5 a 17,0 e da 6,9 a 15,6.
- [ ] WORKERS-W1, pose dei soldati in un worker (`perf/worker-tiles`, 16–18/12, STATUS WORKERS-W1). CODICE su branch e prove verdi; il criterio di uscita sulle FPS (guadagno oltre la banda A/A) non è dimostrato. Una figura che ha una carta lascia la posa nuova al worker (`src/figure-tile-worker.js`) e tiene la carta finché non arriva. Interruttori `ConquerWorld3D.perfSwitch.tileImage` e `tileWorker`. Decisioni del product owner del 16/12:
  - tile su `OffscreenCanvas` anche sul thread principale (approvato);
  - stemma «crema, in percorsi Canvas» (approvato dopo il confronto).
  - Immagine: le tile del worker sono identiche al pixel a quelle del thread principale. La battaglia a camera ferma è identica al pixel allo stesso percorso dipinto sul thread principale.
  - Ritardo delle pose: 1–2 frame di mediana. Con la macchina carica arriva fino a 3 frame (p90), al massimo 8; in tempo, p90 fino a ~460 ms con la macchina satura.
- [ ] WORKERS-W2, cavalieri nel worker (`perf/worker-tiles`, 18–20/12, STATUS WORKERS-W2). CODICE su branch e prove verdi; FPS al bordo della banda A/A (3 mediane su 4 a 1,04–1,05), tempo GPU per frame giù nella vista vicina, non dimostrato nella vista larga. Una posa nuova di un cavaliere con una carta va al worker. Cambio delle carte dei cavalieri (OffscreenCanvas, stemma a percorsi) approvato il 18/12.
- [ ] Caricamento delle tile del worker una volta per frame (PROPOSTO, pista per la vista larga): oggi ogni messaggio del worker fa `texSubImage2D` e le mip (framebuffer collegato e scollegato) fuori dal frame. Raccogliere gli arrivi e caricarli una volta all'inizio di `drawFront`, poi rimisurare solo la vista larga a 980 uomini (GPU per frame A/B).
- [ ] WORKERS-W2b: cadaveri e civili nel worker (dopo W2).
- [ ] WORKERS-W1b (PROPOSTO, serve l'OK del product owner): camera ferma dopo uno zoom. Le tile da 256 px mancano tutte insieme e oggi si dipingono sul thread principale, perché a riposo una carta da 128 non fa da controfigura (regola sul dettaglio). Proposta: la carta da 128 resta per i 1–3 frame che il worker impiega. È una riduzione temporanea del dettaglio a riposo, quindi va autorizzata.
- [ ] Bordo delle carte dipendente dallo slot (PROPOSTO): con il filtro lineare il bordo di una carta legge la tile vicina nell'atlante. Due ordini di slot diversi danno qualche centinaio di pixel diversi sul bordo delle carte (`pixel-ab`, 16/12), anche senza worker. Un margine trasparente di un texel o le coordinate rientrate di mezzo texel lo toglierebbero; è un cambio dell'immagine, da approvare.
- [ ] Movimento delle formazioni con molte truppe (dopo MAIN-THREAD-LOAD): `stepMembers`, `blocked` di `formation-game` e `prepareFootMovement` pesano ~140 ms/s a 980 uomini. È ora la parte più grande della simulazione: separazione e controlli del passo sui dati della `SpatialHash` o di `ConquerUnitStore`.
- [ ] Raster su CPU delle tile di pose nuove (`getImageData` in `uploadAtlas`, ~95–105 ms/s a 980–1960 uomini), la voce più grande rimasta. Non è l'atlante su canvas GPU, già scartato il 04/12. Con WORKERS-W1 e W2 le pose di fanti e cavalieri con una carta vanno nel worker: a 980 uomini `getImageData` scende da 65 a 39 ms/s. Restano le figure senza carta e la tile da 256 px alla fermata della camera (W1b).
- [ ] Cache prudente per cella di dirupi e ostacoli per `safeMilitarySegment` e `pointBlockedForPeasant` (~35 ms/s a 980 uomini). Una cache esatta non esiste: i controlli dipendono dalla posizione continua e da fuoco, porte, macerie e recinti. Serve una maschera «cella sicuramente libera», invalidata da navigazione, terreno e costruzioni, con un test di equivalenza.
- [ ] Aggiornamenti scaglionati di bersagli e viste (tappa 3 del piano): non applicati, perché dopo la griglia costano ~40–50 ms/s. Da riprendere solo se servono, con l'OK del product owner: cambiano di poco chi viene colpito.
- [ ] Nebbia calcolata sulla GPU nel gioco: il pilota WebGL2 coincide con la CPU. Va deciso se collegarlo al render della nebbia, con la bitmap tenuta sulla GPU e lettura asincrona per `spotted`, e se gestire le case urbane. Decisione su WebGPU in D-GPU-COMPUTE-261215 (PROPOSTO: non ora).
- [ ] Copia del canvas WebGL sfocata di mezzo pixel: con `#wrap` alto 842 px a DPR 1,25 l'immagine 3D (1053 righe) è copiata in 1052,5 righe e ricampionata (bordi ~4% meno contrastati). Copia 1:1 in pixel quando le dimensioni coincidono: più nitida, scarto ≤ 0,5 px tra 2D e 3D in fondo allo schermo.
- [x] Uomini d'arme e leve con arco animati spostando la carta (tile −67% per gli uomini d'arme), direzioni −4/+4 unificate, riuso da fermi delle tile più nitide dei cadaveri.
- [x] ~~Leve con lancia a strati~~ (corpo e armi su carte separate): provato e ritirato il 09/12 («Ritira gli strati»): disegno identico (0 pixel diversi su 40 casi nel Lab) ma tile nuove a camera ferma 67/81 → 91/63 al secondo e FPS invariati, con fino al doppio delle carte (ogni aspetto era già condiviso da ~12 leve). Tenuto: anche l'arciere animato spostando la carta (0 pixel diversi).
- [ ] Densità minima 2 delle tile di cadaveri e corpi: provare la densità reale dello schermo (−60% pixel a DPR 1,25), da giudicare a occhio (antialias).
- [x] Soldati che muoiono come carte: caduti (fall ≥ 0,95, finiti gli schizzi) come carte che sfumano, senza pozza propria (c’è il decal del gore), capsula orizzontale, nessun collider; Lab «Militari · caduti» (autorizzato 09/12, «3 ok»).
- [x] Carte dei soldati a risoluzione doppia: atlante 128 px (8192×4096, ~171 MB GPU), nitide fino a scala × dpr 4 (autorizzato 09/12, «4 ok»). Corretto anche il precarico, che dipingeva le tile di combattimento al doppio della dimensione.
- [ ] ~~Civili oltre scala ~3,2~~: NON INTERESSATO per ora (decisione utente 09/12): le carte dei civili restano come sono.
- [ ] Memoria delle tile dei cadaveri (400–600 MB in battaglia).
- [x] Araldica del nemico nero-blu.


Esito verificato (2026-12-02): preflight browser PASS con 28 reggimenti, 28 alfieri e tutti i 490 uomini/guardaroba; 38 suite locali PASS, audit Lab mirato 16 elementi senza errori o avvisi. Prova sul codice 7e610ec5: 1,38 FPS medi, 0,63 FPS 1% low, 30 s simulati / 87,38 s reali attivi, arresto al primo aggiornamento oltre il 50% di caduti (128 superstiti D, 118 A). 1.050 frecce per esercito e partecipazione in mischia di armigeri/cavalieri su entrambi i lati. Restano sincronizzazione degli arcieri, rilascio del tiro non collegato e discontinuita LOD/pose: registrate, non ottimizzate. Report e dati: pacchetto locale eserciti-corretti-20261202.


## 2026-12-02 — Scenario simmetrico con reggimenti e identita delle truppe

Branch bench/symmetric-armies: integrazione locale delle PR #322 e #325, senza merge in main. Scenario versionato qa/symmetric-armies-scenario.cjs: 245 persone, 14 reggimenti e 14 alfieri per lato; composizione 5x20 leve, 3x15 fanti, 2x20 arcieri di leva, 2x15 arcieri, 20 armigeri e 10 cavalieri. Il Formation Engine possiede entrambi gli eserciti, usa ordini condivisi e sottrae i membri alla ricerca bersagli/movimento individuale. Gli alfieri sono membri esistenti, con trasferimento dello stendardo se cadono. Ruolo esplicito, guardaroba civile delle leve, kit degli armigeri e dei cavalieri condivisi fra renderer e cadavere; colori di fazione su cappucci e stendardi. Riutilizzate le figure gia presenti nel Lab. Nessuna ottimizzazione, modifica delle statistiche o nuova regola di danno. Nuovi test di appartenenza ostile, stendardi e identita dei corpi. Validazione browser e misura separate; risultati nel report dello scenario. ROADMAP e DECISIONS invariate: collegamento di capacita esistenti per lo scenario richiesto.


## 2026-12-01 — COMBAT-FORMATION · Movimento in formazione

**FATTO sul branch `feature/combat-formation`, NON MERGE.** Dettagli in [docs/combat-formation/STATUS.md](../combat-formation/STATUS.md).

- [x] Core formazioni e movimento (T01–T05, T12, T17).
- [x] Navigazione dinamica: strettoie, ponti, ostacoli, traffico, irraggiungibile (T06–T10, T18, T19).
- [x] Formazione in combattimento: rimpiazzo, carica, ritirata, rotta/raduno, ordini a più reggimenti (T11, T13–T16).
- [x] Benchmark simulazione T20 (100–10 000 soldati).
- [ ] UI: creare reggimenti, trascinare il fronte, schieramento su linea disegnata, anteprima disegnata.
- [ ] Precedenza laterale nell'incrocio frontale; porte/ponti levatoi/brecce specifici.
- [ ] Salvataggio dei reggimenti; ranghi nelle regole di mischia; verifica in partita.


2026-12-02 — Rimossi su richiesta i cerchi rossi permanenti attorno ai nemici dal Canvas tattico. Figure, torce, collider e indicatori di selezione restano gestiti dai percorsi esistenti. Modifica sul branch perf/combat-gpu-animation, PR #325.


Esito finale — pose complete in cache anche per il disegno Canvas, preriscaldamento GPU nei tempi liberi con coda deduplicata e batch quando tutte le pose vive sono pronte. Durante il preriscaldamento i due eserciti condividono il medesimo painter e conservano i collider per la selezione. Cache delle pose limitata a 512 immagini. Lampo come attributo GPU continuo. Nuovi test su riuso delle pose complete, ripristino dello zoom e assenza di doppio disegno. Confronto finale con due coppie alternate di 30 s, oltre alla verifica dello schieramento fitto da 10 s e a 14 scale di zoom. 33 suite combat e controlli locali su mani/piedi, cache, renderer in pausa e Wiki PASS. Dati grezzi salvati negli artefatti locali e risultati nel report dedicato. Aggregati finali dei campioni da 30 s, FPS 19,97 → 21,52, 1% low 7,78 → 10,28, frame p95 76,50 → 67,40 ms. Heap JS massimo campionato 139,05 → 204,61 MiB. Restano scatti e non sono certificati 30 FPS stabili. Zoom verificato sia a riposo sia nella posa di attacco.

Verifica CI Asset Lab — timeout del clic di rotazione della cattura di torre danneggiata riprodotto anche sul controllo c1205704. Il test concede ora fino a 120 s soltanto a questa cattura sincrona su renderer software, conserva l'assert sulla rotazione e registra la durata. Corretto anche il terzo argomento dell'attesa engineReady: il limite previsto di 90 s era passato come dato della funzione e non come opzione. Nessuna modifica runtime o alle misure prestazionali in questo intervento.

Aggiornamento della verifica — lampi dei colpi come attributo GPU continuo, senza nuove tile. La composizione frontale diretta come layer DOM è stata provata e rimossa per regressione prestazionale. Rimangono saltati i passaggi vuoti. Provata e poi rimossa anche la modifica dello scheduler, perché i campioni reali non hanno dimostrato un vantaggio. Il codice finale usa la cadenza originale. Ripristinata compatibilità della cache con Asset Lab e aggiornato il digest del catalogo generato richiesto dalla CI. Il report finale è docs/combat-gpu-performance-2026-12-02.md.

## 2026-12-02 — Combat, pose complete condivise e batch WebGL

Branch `perf/combat-gpu-animation`, base `c1205704` (PR #324). I fanti, picchieri, araldi, arcieri e uomini con ascia usano tile complete condivise per vista, livrea e fase della posa. Il batch World3D conserva gli ID e le capsule dei singoli combattenti. Il corpo a corpo continua a usare le stesse unità e i timer autonomi. Caduta, sangue, cavalieri e capitano conservano il disegno procedurale previsto. I soldati accettati nel batch non vengono ridisegnati nel Canvas tattico. Le tile condivise sono indipendenti dallo zoom e usano il depth test della scena, senza maschere architettoniche precalcolate.

Saltati il passaggio/copia frontale senza geometria e il passaggio luci senza sorgenti. I marker nemici scalano con lo zoom e si attenuano gradualmente. Verifica zoom su 14 scale 0,18–3, inclusa la soglia 0,38, con ID, tile e 200 collider stabili. Test locali 33 suite combat PASS, mani/piedi, cache e scheduler in pausa PASS. Confronto prestazionale limitato a 60 s simulati per campione, con medesimo movimento tra baseline e candidato. Le misure preliminari sono seguite dal confronto finale alternato con campioni da 30 s nel report dedicato.

Su richiesta dell'utente ridotto anche il vuoto fra le file opposte. I fanti possono finire l'avvicinamento durante l'ingaggio fino al limite fisico 0,30 U. Nuovo test, distanza finale fra 0,299 e 0,40 U senza compenetrazione. Regole dei dadi invariate. ROADMAP e DECISIONS invariate. Stato di branch.

## 2026-12-01 — Cadenze autonome delle mischie

Branch `fix/combat-individual-attack-timing`, basato su `fix/infantry-frontage-render` (`ed8c48c7`, PR #323). Rimosso il battito globale che risolveva tutte le mischie insieme. Ogni ingaggio usa un conto alla rovescia con fase iniziale deterministica per ID e cadenza 0,85–1,15 s. Le animazioni dei due soldati hanno offset personali fino a 0,18 s, con flash, sangue e caduta allineati al colpo opposto. Dadi contrapposti, danni e costo energetico dello scambio restano quelli esistenti. I timer sono transitori, si azzerano con il reset e al disingaggio, e non accumulano raffiche durante gli intervalli senza bersaglio. Un eventuale frame lento esegue al massimo uno scambio per timer.

QA — nuovi controlli con 100 ingaggi verificano distribuzione temporale, cooldown, offset, reset e riacquisizione. Nuova verifica animazione con partenza ritardata. Regressioni su bilanciamento lupi/orso/briganti e superiorità numerica PASS. Benchmark FPS e controllo visivo browser non ripetuti in questo intervento. ROADMAP e DECISIONS invariate, modifica della cadenza nello scope del combattimento esistente. Stato di branch.

## 2026-12-01 — File di fanti più serrate

Su richiesta dell'utente, distanza minima fra centri ridotta da 0,60 a 0,30 U (-50%). I controlli verificano che gli uomini arrivino sotto 0,40 U conservando almeno 0,30 U e continuino a infliggere danni. Test combat-engage 11/11 e mass-battle 7/7 PASS, sintassi e diff check PASS. Le misure FPS e distanze pubblicate nella sezione precedente riguardano la configurazione da 0,60 U. Benchmark browser completo non ripetuto per questa regolazione. ROADMAP e DECISIONS invariate.

## 2026-12-01 — Fanti, spazio personale e costo del rendering

Branch `fix/infantry-frontage-render`, base `83730b52`. Il movimento dei singoli fanti a terra rispetta 0,60 U di spazio personale con indice spaziale, conservazione degli ordini e scorrimento laterale se libero. Gli overlap dei vecchi salvataggi si risolvono gradualmente attraverso spazio percorribile. La soglia resta entro la portata di mischia di 1 U. Fazioni amiche e ostili condividono l'ordine di profondità nel renderer. Torso, gambe e casco dei fanti vengono rasterizzati in cache per scala/vista/livrea, mentre armi e animazioni restano aggiornate.

Verifica iniziale 100 vs 100 fino a eliminazione, seed 12345, Chrome 158 visibile con Intel Iris Xe. Baseline 2,52 FPS, prima correzione 11,18 FPS. Massimo di coppie vive sotto 0,50 U da 535 a zero. La battaglia dura più a lungo perché combattono le prime file. Versione completa fino a eliminazione, 9,54 FPS medi, 1% low 0,99 FPS e frame p95 148,30 ms. Zero coppie sotto 0,50 U e zero errori del motore. Cache anche per i caduti con dissolvenza live. Confronti sequenziali e carico macchina variabile, persistono picchi. Dati e limiti in docs/combat-infantry-performance-2026-12-01.md. Nuove regressioni su spazio, danno, vecchi overlap, profondità fra fazioni e riuso della cache. Gli altri tipi di formazione e i percorsi sopraelevati conservano la gestione specifica. ROADMAP e DECISIONS invariate. Stato di branch, integrazione su main da approvare.
## 2026-11-27 — MOUNTAIN-FACETS-261127 · Neve e costoni sfaccettati

- [x] Linea della neve frastagliata con lingue nei canaloni.
- [x] Costoni al piede e placche di vetta divisi in facce di toni diversi.

## 2026-11-27 — MOUNTAIN-STAR-CRAGS · Montagne a stella e costoni

- [x] Base a stella irregolare delle montagne (branch `feature/mountain-star-crags`).
- [x] Costoni di roccia al piede (diradati) con ghiaione e placche rocciose in vetta, 3D e 2D.
- [ ] Taratura densità costoni/placche dopo revisione visiva; i costoni non bloccano ancora il pathing né la costruzione.

## 2026-11-27 — TERRAIN-EDGES-261127 · Bordi frastagliati di rupi, boschi e coste

**FATTO sul branch `feat/ragged-terrain-edges`, NON MERGE.**

- [x] Strati delle colline senza sbalzo sul livello sottostante.
- [x] Rupi: bordi di roccia frastagliati, sassi, ciuffi e cespugli stagionali.
- [x] Boschi: margine del sottobosco frastagliato con ciuffi, sassi e cespugli.
- [x] Coste: spiagge e scogli frastagliati, giunzione scogli/spiaggia a denti con lastre.
- [ ] Radure interne dei boschi e rive di laghi/paludi.
- [ ] Ridisegno parziale della texture: saltare le rupi fuori dal riquadro.

## 2026-11-26 — DEV-FREE-RESTYLE · Restyle gratis in DEV

**FATTO sul branch `feat/dev-free-restyle`, NON MERGE.**

- [x] Stile merlature e pendenza tetti gratis e immediati con freeBuild/fastBuild.
- [ ] Verifica a mano in gioco del click «Adotta · gratis».


## 2026-11-24 — UI-BUILDERICON-02

- [ ] Valutare SVG con `currentColor` al posto del filtro CSS, per tinte esatte in hover/selezione.

## 2026-11-25 — GRAPHSCHIC · Palette GRAFICA

- [x] Pulsante nel Profilo › Generale e palette GRAFICA con Bordi e Gradienti.
- [x] Cambio immediato senza reload per bordi (torri).
- [ ] Verifica visiva del gradiente con lo stesso metodo.
- [ ] Gradienti anche sulle coperture a falda (`gabled`) in `settlement-world3d.js`.
- [ ] Inserire le opzioni nel Lab (AGENTS.md) in una PR successiva.

### 2026-11-24 — TOWER-FRAMED-TOP · Piano alto a graticcio delle torri W3

**IMPLEMENTATO SU BRANCH `feature/framed-top-towers`, NON MERGE.**
- [x] Variante piano alto pietra/graticcio su torri quadrate W3 L2+, solo tetto a falde, a sbalzo.
- [x] Costo: piani bassi in pietra/argilla, piano alto solo legno; resistenza della pietra, vulnerabile al fuoco.
- [x] Sezione costruita W1 L2 con P1 a graticcio a sbalzo (costo L1 + legno, brucia).
- [x] Torre lignea a telaio H3: P3 a graticcio a sbalzo, tetto a falde senza parapetto.
- [ ] Torre H3: posti arcieri e cutaway del P3 da definire.
- [ ] Bilanciamento del costo in legno (45) e del tempo di costruzione; voce wiki/codex da aggiungere.
## 2026-11-25 — PLACEMENT-GHOST · Ghost 3D nell'anteprima di piazzamento

**FATTO sul branch `fix/placement-ghost-3d`, NON MERGE.**

- [x] Anteprima: edificio finito World 3D traslucido sopra l'impronta, solo a terra.
- [x] Torri in muratura, porte in pietra, mura e sezioni: ghost dalla sorgente dell'assemblaggio.
- [x] Verifica con screenshot di ogni voce del Builder.
- [ ] Verifica manuale di rampa e scalinata.
- [ ] CI remota e revisione della PR prima dell'integrazione in main.
## 2026-11-24 — TOWER-HILL-BASES · Torri sul bordo collina

- [x] Porta verso la cima e sulla cima per le torri su pendio (piazzamento + rifiuto).
- [x] Contrafforti e scarpa delle torri fino al terreno; scarpa aperta davanti alla porta.
- [x] Basamento esterno di mura e sezioni costruite (contrafforti / scarpa).
- [x] Scala del mastio nel materiale della torre; ponte levatoio sempre visibile.
- [ ] Migrazione dei salvataggi: riorientare le torri già piazzate su pendio.
- [ ] Decidere se il basamento esterno delle mura incide su collisioni (fossato, scale d'assedio).

## 2026-11-24 — UI-INSPECTOR-SLIM · Icone dell'inspector

- [ ] Disegnare le icone elencate in [docs/inspector-icons.md](../inspector-icons.md) (~13 comuni + ~95 per edificio) e sostituire i testi dei tasti; priorità: comuni → torri → porte/mura → stanze → resto.
- [ ] Compattare allo stesso modo i blocchi dei moduli esterni (logistica castello, convogli, chiesa, gilda, porto).

### 2026-11-24 — WALL-SHEDS-261124 · Lean-to, tettoie e scatter dei muri
- [x] Lean-to come upgrade del muro, niente costruzione libera, demolito col muro.
- [x] Tettoie automatiche lungo la faccia interna dei muri; scatter addossato a muri, sezioni costruite, lean-to e sotto le tettoie.
- [ ] Regressione dedicata alle tettoie e inserimento nel Lab.
- [ ] Lean-to e tettoie quando il muro crolla in assedio.

### 2026-11-24 — WALL-STAIRS-261124 · Scale del camminamento
- [x] Gradini a passo fisso, pianerottolo d'arrivo; H2 a due rampe con pianerottolo intermedio.
- [x] Colori della scala dal materiale del muro.
- [x] Addossato non costruibile su un muro con scala.
- [ ] Verificare che le pattuglie percorrano davvero la nuova scala (oggi validate solo le quote).
- [ ] Addossato come upgrade del muro (oggi struttura separata agganciata).

### 2026-11-24 — WALL-GRID-261124 · Livelli torre e muri
- [x] Griglia unica dei piani delle torri in pietra (1,15 + 1,20), muri H1/H2 sui piani P1/P2.
- [x] Rimosso il ballatoio interno delle porte H1 (sostituito dalla griglia).
- [x] Torre d'assedio L2 sul muro H2 a 2,35.
- [x] Semitorri e porte in pietra sulla griglia; porta piccola rialzata.
- [ ] Porta piccola con piano superiore in legno: solaio a 1,40 da allineare al camminamento H2 (2,35).
- [x] Rigenerare siege-engines-model.js da Blender con le nuove WALLS (SIEGE-HEIGHTS-261125, `fix/siege-heights`).
- [ ] Audit del Lab in CI e baseline aggiornata.

### 2026-11-19 — HARDEN-261119 · Hardening della base main

**IMPLEMENTATO SU `fix/main-hardening-20261119`, NON MERGE.** [Rapporto](../HARDENING-2026-11-19.md).
- [x] Impedire l'upsert cloud prima della lettura iniziale e dopo errori di lettura/migrazione.
- [x] Conservare errore e stato dirty quando il salvataggio locale fallisce; gestire le rejection cloud.
- [x] Trattare nomi/valori delle risorse come testo nella UI legacy; nessuna esecuzione di HTML dal save.
- [x] Regressioni deterministiche per attesa, errori, recupero, CAMP, Lab e payload HTML; incluse nel workflow Runtime integrity.
- [ ] Verifica separata delle policy RLS effettivamente applicate in produzione: in questa passata letto soltanto lo schema versionato.
- [ ] CSP completa e rimozione dipendenze CDN: richiedono inventario e QA browser delle pagine/iframe; non applicate in questa passata.
### 2026-11-24 — CLAY-WATER-ACCESS

Implementato nel branch `fix/territory-clay-stone-access`. Nuove mappe con acqua dolce e sponda utilizzabile per l'argilla nella whitezone. Aggiunta deterministica di un piccolo stagno quando manca un sito accessibile. Cava argilla consentita sui terreni asciutti e pianeggianti del territorio Palude. QA dedicata con piazzamento condiviso, ripetibilità, acqua lontana e bosco fitto. Integrazione su main in attesa.

### 2026-11-24 — BARTIZAN-COUNT · Numero di garitte

**IMPLEMENTATO SU BRANCH `feature/bartizan-count`, NON MERGE.** Richiesta del product owner (24/11/2026).
- [x] Da 1 a 4 garitte per torre, angoli opposti per primi.
- [ ] Verifica a vista nel Lab e asset audit.


## 2026-11-24 — SPRING-FLORA · Primavera e disgelo

**FATTO sul branch `feature/spring-flora-thaw`, NON MERGE.**

- [x] Alberi: un terzo fiorito; cespugli tutti fioriti; sprite con pallini, 12 varianti per tipo.
- [x] Sottobosco marrone a marzo, verde da aprile; fiori nei prati dal 1 marzo.
- [x] Febbraio: neve fino al 21, disgelo dal 22; chiome spente dall'1 al 7 marzo.
- [ ] Verifica visiva a colori della transizione e della primavera (screenshot nel gioco).
- [ ] CI remota e revisione della PR prima dell'integrazione in main.

## 2026-11-19 — UI-BUILDERICON-01 · Iconografia architettonica del Builder

**FATTO sul branch `buildericon`, NON MERGE.**

- [x] 52 voci del Builder con SVG dedicati; categorie, opzioni e comandi nella stessa famiglia.
- [x] Asset Lab, manifest e baseline delle 72 nuove voci; revisione del foglio e audit senza errori.
- [x] QA del vero Builder in Chromium: categorie, caricamento SVG, gestori originali, selezione e viewport mobile.
- [ ] CI remota e revisione della PR prima dell'integrazione in main.
- Owner e dettaglio: [feature-backlog](../feature-backlog.md), [BUILDER-ICONS](../BUILDER-ICONS.md).
### 2026-11-24 — UP-INNER-TOWER · Torretta centrale

**IMPLEMENTATO SU BRANCH `feature/upinnertower`, NON MERGE.** Richiesta del product owner (24/11/2026): torretta di un piano al centro delle torri W2/W3, larga W-1, rotonda o quadrata a scelta, solo come upgrade.
- [x] Variante, regole di esclusione, mesh 3D, cantiere, danni, clay, cutaway, Lab, codex.
- [x] Torretta come piano a sé con una stanza in più, aperta nel cutaway.
- [ ] La scala dalla stanza sotto sbuca sulla piazza nell'angolo della torre, non dentro la torretta.
- [x] Baseline del Lab aggiornata.
- [ ] Costo dell'upgrade (oggi gratuito come il tetto interno).

### 2026-11-20 — SHOP-L2-ROOMS · Piano terra L2

**IMPLEMENTATO SU BRANCH `feature/shops-l2-rooms`, NON MERGE.**
- [x] Casa-bottega L2: bancone, focolare e tavolo, postazione compatta, passaggio libero.
- [ ] Verificare in partita le stanze sulle case a schiera (`urbanDenseParts`).
## 2026-11-20 — WINTER-PHASES · Inverno in quattro fasi

**Implementato sul branch `feature/winter-phases`, non ancora unito a main.** Richiesta del product owner (20/11/2026): primo quarto spoglio con sottobosco marrone, secondo blizzard (neve sui rami) se il meteo è neve, terzo con neve a terra, ultimo spoglio con sottobosco verde e senza neve; «blizard vale sempre in caso di meteo neve».

- [x] Quattro fasi e blizzard; rami secondari degli alberi spogli; retino di neve su rami, cespugli, pini, cenge; versante bianco; scarpate in roccia nuda; neve sui sassi.
- [x] Pini 75% e 1,5x; boschi 1,3x; sottobosco 2x; cespugli di riva 2D legacy.
- [ ] Aperti: la neve sui rami si legge poco a distanza su terreno bianco; i 7 alberi spogli condividono il tronco; asset audit del Lab non eseguito; prestazioni con la nuova densità da misurare.

### 2026-11-19 — SHOP-L3-ADV · Botteghe avanzate L3

**IMPLEMENTATO SU BRANCH `feature/shops-l3-advanced`, NON MERGE.** Dettagli in [STATUS](STATUS.md), decisione D-SHOP-L3-261119.
- [x] Bottega avanzata sulle case L3 mercanti con due artigiani L2, ×2,5 (×1 con uno, ferma senza).
- [x] Salari agli L2, margine al mercante L3; vendite divise per produzione.
- [x] Cutaway, tragitto dei lavoranti, banco e bancone, ispettore, Lab.
- [ ] Stanze del piano terra L2 da ridisegnare (PR successiva).
- [ ] Bilanciamento: con la Gilda il ×2,5 si moltiplica; verificare prezzi e scorte dei Beni L3 su una partita lunga.

### 2026-11-18 — SHOP-CUT-261118 · Botteghe del cutaway

**IMPLEMENTATO SU BRANCH `fix/cutaway-shops`, NON MERGE.** Dettagli in [STATUS](STATUS.md).
- [x] Cutaway, fronte su strada e artigiano al banco sulle case L2 che hanno una bottega.
- [x] Ispettore con la bottega sulla casa L2 che la gestisce.
- [ ] La casa L2 è più piccola della L3: valutare in partita se il banco su strada e la stanza restano leggibili sulle case a schiera (`urbanDenseParts`).

### 2026-11-18 — Microfix: posti per arcieri sulla torre di vedetta lignea

**IMPLEMENTATO SU BRANCH `fix/watchtower-slots`, NON MERGE.** Dettagli in [STATUS](STATUS.md).
- [x] La vedetta ha 2 posti per arcieri sul ballatoio (prima 0): pannello, assegnazione, tiratori in combattimento e figure.
- [ ] Anche la torre lignea a telaio H2 (`frameTower`, ballatoio aperto a 2,66 U) e la torre a palizzata coperta hanno 0 posti: decidere se ne servono.

### 2026-11-18 — WOOD-GATE-SLOTS-261118 · Spazi della porta in legno

**IMPLEMENTATO SU BRANCH `fix/wood-gate-slots`, NON MERGE.** Dettagli in [STATUS](STATUS.md).
- [x] «Gate di legno deve avere slot, ora ne ha 0»: 1 spazio stanza sul ponte sopra il passaggio (porta in pietra L3: 2).
- [ ] La porta in legno non ha cutaway: la stanza assegnata non si vede (già aperto in «APERTO (legno)»).

### 2026-11-18 — PAL-W1-SLOPE · Palizzate W1 sui fianchi delle colline

**IMPLEMENTATO SU BRANCH `fix/palisade-w1-slopes`, NON MERGE.**
- [x] Palizzata W1 costruibile su pendio, paletti seduti sul terreno.
- [ ] Le mura in pietra non controllano il pendio quando si cambia tier (T1 su scosceso → T3): stessa guardia da valutare.

### 2026-11-18 — ROAD-ACCESS-261118 · Strade secondarie per ogni edificio con ingresso

**IMPLEMENTATO SU BRANCH `fix/secondary-roads`.** Dettagli in [STATUS](STATUS.md).
- [x] Taglialegna, cava, cava d'argilla, miniera, mulini e deposito ricevono la strada secondaria al completamento, alla ricarica e nella riconciliazione.
- [x] Regola unica `structureNeedsAccessRoad` con audit dei tipi piazzabili in `qa/access-roads-regression.cjs`: un nuovo tipo di edificio deve essere collegato o dichiarato esente.
- [ ] Miniere e cave su pendio: se il bordo dell'impronta e i 3U attorno sono pendio o montagna (vietati alle strade) la ricerca del percorso fallisce e la strada non nasce; verificarlo in partita su mappe montuose.

### 2026-11-18 — FIX-MILL-HILLS-261118 · Mulino a vento sulle colline

**CORRETTO SU BRANCH `fix/mill-hills`, NON MERGE.** Dettagli in [STATUS](STATUS.md).
- [x] Il mulino a vento si posa e si costruisce su ogni terrazza piana di collina (H+1, H+2, H+3), posato alla quota della terrazza.
- [x] Resta escluso da H0 e dai pendii; mulino ad acqua invariato (riva di fiume o torrente).
- [ ] Mulino a vento su pendio dolce con fondazione (come torri e civici): non richiesto, da valutare se le cime piccole restano scarse.

### 2026-11-18 — WARDROBE-CAL-261118 · Guardaroba stagionale e calendario

- [x] Verificato l'aggancio del guardaroba dei popolani al calendario (mese, stagione, meteo, cambio a runtime).
- [x] Folle delle feste e della giostra vestite per stagione; chiavi delle carte 3D di feste, giostra e interni civici con l'abito.
- [ ] Decisione di prodotto: il pubblico del tribunale e della messa resta senza abiti stagionali (scelta attuale); i mestieri a slot pieni (fabbro, muratore…) non mettono il mantello d'inverno nemmeno all'aperto.

## 2026-11-19 — MOAT-WIDEN · Allargare il fossato

**Implementato sul branch `feature/moat-from-wall`, non ancora unito a main.** Richiesta del product owner (19/11/2026): «se fai upgrade del fossato in larghezza mantieni il lato adiacente al muro/palizzata».

- [x] Allargamento 2/3/4U dal pannello del fossato; contro muro/palizzata/tratto costruito la sponda sul muro resta ferma.
- [ ] Aperti: allargare tutto l'anello in un colpo; un vicino collineare (stesso rettilineo) non segue l'allargamento e resta un gradino; il ponte levatoio su un fossato allargato oltre 1,65U chiede il mezzo ponte a mano.

## 2026-11-19 — ROAD-MOAT-DRAWBRIDGE, ROAD-MAGNET-ROAD · Ponte levatoio e magnete strade

**Implementato sul branch `feature/moat-from-wall`, non ancora unito a main.** Richiesta del product owner (19/11/2026): «magnet per le strade» (scelto: strada su strada) e «se attraverso fossato con strada metti porta con ponte levatoio già installato».

- [x] Strada attraverso muro + fossato: porta con ponte levatoio installato; porta esistente senza ponte: installato.
- [x] Magnete strada su strada: estremi e lati di tutte le strade, raggio più ampio, estremo prioritario, punto illuminato.
- [ ] Aperti: fossato largo o lontano oltre la portata del ponte (oggi nessun mezzo ponte automatico); il secondo pezzo del muro tagliato non risulta legato al fossato (`wallId` resta al primo); muro disegnato sopra una strada che già attraversa un fossato non mette il ponte.

## 2026-11-19 — ROAD-WALL-GATE · Strada che attraversa un muro → porta

**Implementato sul branch `feature/moat-from-wall`, non ancora unito a main.** Richiesta del product owner (19/11/2026): costruendo una strada che attraversa un muro si aggiunge una porta del tipo corrispondente, come quando si costruisce un muro su una strada.

- [x] Strada maestra attraverso muro o palizzata finiti: porta del tipo corrispondente, muro tagliato sui fianchi, strada nel varco; fantasma con la porta.
- [ ] Da decidere: muro ancora in cantiere (oggi la strada è rifiutata). Ponte levatoio sul fossato davanti: fatto in ROAD-MOAT-DRAWBRIDGE.
## 2026-11-18 — FOSSATO-MURO · Fossato costruibile dal muro selezionato

**Implementato sul branch `feature/moat-from-wall`, non ancora unito a main.** Richiesta del product owner (18/11/2026): fossati costruibili anche selezionando muro, palizzata o tratto costruito, attaccati direttamente sul lato esterno.

- [x] Comando «Fossato» (secco / d'acqua) nell'inspector di muro, palizzata e tratto costruito; fossato da 1,5U a filo del lato esterno.
- [x] Raccordo all'angolo col fossato del tratto vicino; varco libero davanti alle porte.
- [ ] Da decidere: fossato anche durante il cantiere del muro (oggi solo a tratto completato); larghezza diversa da 1,5U; scavo dell'intero giro di mura in un clic.
- [ ] Le torri sporgono oltre la faccia del muro: il fossato passa sotto il loro piede agli angoli; valutare se girarci intorno.
## 2026-11-19 — CI-AUDIT-01 · CI più veloce per l'audit del Lab

- [x] Modifiche solo di interfaccia: smoke della galleria al posto dell'audit completo.
- [x] Audit completo in 4 job paralleli per famiglie.
- [ ] Valutare l'audit completo solo dopo il merge o di notte, con l'incrementale/smoke sulle PR.
### 2026-11-18 — PATROL-ROUTE-261118 · Regressione del pathfinding delle pattuglie

**CORRETTO SU BRANCH `fix/patrol-pathfinding`, NON MERGE.**
- [x] Un ostile entro 12 U ma irraggiungibile non azzera più la meta del giro: la pattuglia non salta i waypoint.
- [ ] Da valutare: il nemico addossato a un edificio è irraggiungibile perché `nearestFree` parte da un punto bloccato; avvicinarsi alla cella libera più vicina permetterebbe di ingaggiarlo.
- [ ] Osservato nel banco di prova, uguale prima e dopo la #258: una pattuglia che parte nello stretto corridoio fra due cinte (pozzo nel mezzo) non arriva al bordo della White Zone.

## 2026-11-19 — UI-PROFILE-01 · Pannello Settlement nel PROFILE

- [x] Pannello destro «Settlement» rimosso; contenuti in PROFILE › GENERALE e nuova tab GOVERNO.
- [ ] Tradurre in italiano «Save settlement» e la nota di autosave.
### 2026-11-18 — TORCH-STREAK-261118 · Fasci verticali delle torce

**FIX SU BRANCH `fix/torch-artifact`.** Dettagli in [STATUS](STATUS.md).
- [x] Alone di torce e bracieri procedurale nello shader: nessuna riga verticale a nessuna distanza.
- [x] Margine trasparente attorno alla tessera `__glow` degli aloni delle finestre.

### 2026-11-18 — CARTS-ROADS-261118 · Carri e messaggeri nel verso giusto, sulle strade

**IMPLEMENTATO SU BRANCH `fix/carts-roads`, NON MERGE.** Dettagli in [STATUS](STATUS.md).
- [x] Convogli signorili di ritorno orientati verso casa, carro di testa davanti.
- [x] Messaggero di ritorno orientato nel verso di marcia.
- [x] Messaggero sulle strade anche quando il grafo pedonale rifiuta il percorso.
- [x] Messaggero come card World 3D con collider a scatola, passo in tempo reale e 8 viste dal disegno approvato costruito in Blender (MESSENGER-CARD, `fix/messenger-card`).
- [x] Cavalieri (`drawMountedKnight`) con lo stesso metodo, con le loro parti: gualdrappa, crinet, mantello, scudo, lancia, elmo e cimiero (layer per elmo/scudo/cimiero, carica con lancia in resta).
- [ ] Ridurre il peso di `src/assets/mounted-views.js` (~2,1 MB): viste speculari, semplificazione per layer, caricamento differito.
- [ ] Viste fuori profilo anche per guardia, colpo e caduta del cavaliere (oggi restano sul profilo).
- [x] Carretto, carro e carrozza in 8 viste con collider a scatola (WAGON-VIEWS, `feature/wagon-views`).
- [ ] Conducente dei carri col guardaroba stagionale anche nelle viste ruotate; sobbalzo del carico col passo.
- [x] Fanti a piedi in 8 viste (FOOT-VIEWS-261127, `feature/foot-views`): rotazione in tempo reale della grafica frontale approvata; combattimento e pattuglie delle mura orientati.
- [ ] Passare la direzione anche agli altri chiamanti di `drawSoldierFigure` (scorte dei convogli, guardie di porta, equipaggi del trabucco, anteprima d'assedio).
- [ ] Estendere le 8 viste a popolani e civili (lavori, costumi di ruolo, abiti da mestiere, dame L4) e agli animali 2D.
- [ ] Verifica in partita di battaglie e pattuglie con le nuove viste.
- [x] Popolani, bambini, dame L4, guardaroba stagionale/di ruolo/di mestiere e leva in 8 viste (CIVIL-VIEWS-261127, `feature/civil-views`), orientati sul cammino.
- [ ] 8 viste per le animazioni di lavoro (`settlement-work-anim.js`, oggi profilo sinistra/destra) e per personale, corte, equipaggi e carrettieri (passare `dot.view`/`dot.heading`).
- [ ] 8 viste per gli animali 2D.
- [x] Animazioni di lavoro in 8 viste (WORK-VIEWS-261127, `feature/work-views`): costruttori, boscaioli, cavatori, cantiere navale, campi.
- [ ] Direzione nel mondo anche per botteghe (`shop.facing`), personale e rifugiati, corte, equipaggi e carrettieri; commensali seduti.
- [x] Animali 2D in 8 viste al passo e fermi (ANIMAL-VIEWS-261127, `feature/animal-views`, pipeline Blender come PR 314).
- [ ] Viste fuori profilo anche per pascolo, corsa, allerta, ululato, orso in piedi/che dorme (oggi profilo).
- [ ] Ridurre il peso di `src/assets/animal-views.js` (~1 MB): semplificazione, caricamento differito.
- [ ] Salvataggi con un messaggero già in viaggio su un percorso in linea retta: lo tiene fino all'arrivo (non ricalcolato).

## 2026-11-18 — UI-UPG-01 · Ampliamenti dall'ispettore

**Implementato sul branch `feature/upgrades-in-inspector`, non ancora unito a main.**

- [x] Municipio, Gilda e Bargello fuori dal pannello Costruisci; si avviano dall'ispettore del pozzo.
- [x] Annessi civici (chiesa, taverna, mercato, orto di corte) nell'ispettore UI v2 (prima solo nel pannello legacy).
- [ ] I futuri ampliamenti (Lavatoio, Presidio antincendio) vanno aggiunti a `structureUpgrades`, non al Builder.

## 2026-11-17 — MIL-FIG-01 · Guardie, picchieri e leva distinguibili

**Picchieri con scudo implementati sul branch `fix/squad-pikemen-shield`, non ancora uniti a main.** Richiesta del product owner (17/11/2026): tre figure militari distinte.

- [x] Picchieri (squadra da 5): scudo del regno sul braccio sinistro (nuovo tipo di figura `pikeman`).
- [x] Lancia nella mano **destra del soldato**: la figura guarda chi osserva, quindi la lancia è sul lato sinistro dello schermo e lo scudo sul destro. Vale per tutte le figure con lancia (guardie, picchieri, leva, ostili).
- [x] Lo stendardo lo porta solo l'**araldo del reggimento** (il primo della squadra, figura `herald`), **al posto** della lancia, con lo scudo. Stendardo 3 volte più grande della vecchia bandierina di squadra (`HERALD_STANDARD_SIZE`).
- [ ] Lo stendardo segue lo zoom della vista limitato a 0,55–1,45, non la scala della figura: da lontano resta molto più grande del soldato, da vicino più piccolo. Valutare se legarlo a `militaryScale()`.
- [ ] Guardie (pattuglia da 2): lancia senza scudo; di notte il portatorcia tiene **anche** la lancia (oggi la torcia la sostituisce, figura `unarmed`).
- [x] Leva (popolani all'allarme o in leva straordinaria): abiti di classe del popolano (anche quelli di stagione) e cappuccio araldico (`levyHood`, partito nei due colori dello stemma); lancia e scudo del regno (L1), oppure arco (L2, arcieri di leva).
- [x] Ruolo per classe ([D-MIL-FIG-261117](DECISIONS.md#d-mil-fig-261117--chi-combatte-e-come-si-riconosce-17112026)): L1 fanti di leva, L2 arcieri di leva (arco per gli artigiani, non più uno su tre a caso), L3 uomini d'arme, L4 cavalieri (`combatRole`).
- [x] Uomo d'arme L3 nel Lab (pulsante «Uomo d'arme»): gonnello con lo stemma (variante F); elmo dei cavalieri e arma a due mani (alabarda, ascia, martello, spada) casuali per persona; il gruppo «Uomo d'arme (L3)» del Lab può fissarli.
- [ ] L'uomo d'arme non ha ancora animazioni di attacco proprie (in combattimento resta in guardia).
- [x] Cavalieri: emblema (cimiero) sull'elmo e mantello, a cavallo e a piedi; a piedi spada nella mano destra e scudo.
- [x] Cimiero araldico: torciglio, mantellino e figura (ali, corna di cervo, corna, aquila, corona) casuale per cavaliere; il Lab può fissarla (tendina «Cimiero»).
- [ ] Valutare se legare la figura del cimiero allo stemma della casata invece che al caso.
- [x] Cavalieri smontati nel torneo (prima figura generica `swordsman`) e nel campo di addestramento.
- [ ] Definire come vengono chiamati in campo uomini d'arme L3 e cavalieri L4 (in attesa del product owner); oggi all'allarme si riparano.
- [ ] Statistiche dell'uomo d'arme fra fante e cavaliere (proposta: 14 PV, armatura 2, combattimento 3).

### 2026-11-17 — ROOM-ANIM · Animazioni per stanze

**2026-11-24, branch `feature/cutaway-night-banquet`, NON MERGE:**
- [x] Di notte personale e abitanti delle stanze fermi (anche col tramonto invernale).
- [x] Sala comune: banchetto (seduti, cibo in tavola, dame, giullare, musico, camino acceso); tavoli in funzione della superficie; tavoli lunghi nelle W2.
- [x] Allarme rosso: rifugio in ogni Sala comune, capienza 3× banchetto, parametro e avviso «serve nuovo spazio».
- [ ] Audit del Lab e baseline per le sezioni a 4U/6U e i nuovi arredi.
- [ ] Verifica del pannello Castello (Rifugio) in partita.
- [ ] Passo di camminata vero per chi gira nella sala (oggi scivola).
- [x] Sala del trono: trono in fondo alle sale lunghe, passatoia, niente tavoli, udienza animata.
- [ ] Opere d'arte negli ancoraggi ARTE: i modelli ci sono ma il gioco non le disegna ancora (test nel Lab fatto).

**Sala del trono e Sala comune IMPLEMENTATE SU BRANCH `feat/throne-hall-court`, NON MERGE.**
- [x] Sala del trono: signore sul trono, guardie, araldo, postulante (+ cortigiano nella sala grande); di notte solo le guardie.
- [x] Sala comune: un commensale per panca (soldati e civili che bevono), un servo col cibo in capo a ogni tavolo; vuota di notte.
- [ ] Gilda L1–L3: funzionari al banco (`quill`), archivista, maestri (`speak`); oggi l'unico edificio civico senza persone.
- [ ] Posto di guardia del municipio: guardie come al Bargello.
- [ ] Granaio, deposito materiali, deposito delle decime del Balivo: gesto nuovo per portare i sacchi e le casse.
- [ ] Cisterna (secchio tirato su) e latrina (facoltativa).
- [ ] Il gesto del signore è solo 2D (figura nobile senza card World3D, come le camere nobiliari).

### 2026-11-17 — FIG-HANDS-261117 · Mani e piedi delle figure

**IMPLEMENTATO SU BRANCH `feature/figure-hands-feet`, NON MERGE.** Dettagli in [STATUS](STATUS.md).
- [x] Mani rosa e piedi ovali marroni su civili, lavoratori, soldati (fermi e in combattimento), ostili, nobili.
- [x] Mani rosa ai cavalieri e messaggeri a cavallo; gambe mantenute (scelta del product owner).
- [x] Dame L4: gonna a campana unita al busto in un'unica sagoma, mani sul bordo, punte delle scarpe (variante F scelta dal product owner).
- [x] Dame L4: abito monocromo, copricapi e acconciature medievali, pellicce d'inverno al posto di mantelli e cappucci.
- [ ] Uomini L4: le mani ai fianchi restano staccate dal disco; valutare la variante «mani sul bordo».
- [ ] Il portatore di torcia della pattuglia notturna ha le mani ai fianchi: la torcia parte poco sopra la mano destra, non da dentro.
- [ ] Le figure in cache 3D (`ConquerWorld3D.figure`) si ridisegnano con il nuovo aspetto: verificarlo in partita su una città popolata (non coperto dal Lab).

## 2026-11-11 — D-RENDER-3D-261111 · ritiro del renderer 2.5D

- **FATTO SUL BRANCH (17/11):** rimossi tutti i fallback 2.5D (opt-out del renderer, terreno Canvas, WebGPU, cantieri e ghost 2.5D di ogni edificio, rami `!World3D` dei moduli, funzioni di pittura non più chiamate, strumento «Prerender + test», workflow con `?renderer=canvas2d`).
- **FATTO (17/11):** drappo del Mastio come decal 3D, finestra e drappo del Mastio di legno in 3D.
- **APERTO (17/11):** tende di accampamento e fuorilegge dipinte con `ConquerMesh3D.drawMeshes` sul Canvas (da passare al front pass 3D); contatori `cache.*` della telemetria ormai sempre a zero.
- **FATTO SU BRANCH `fix/construction-ghost` (18/11):** cantieri di industrie/eventi/moli/depositi/pozzi/rampe senza assemblaggio mostrano l'edificio finito in trasparenza invece del solo volume dell'impronta.
- **SU BRANCH `retire-25d-renderer`:** edifici, torri, mura, porte ed esterni delle stanze solo in World 3D; Asset Lab con controllo `renderer-3d`.
- **APERTO:** stato «danneggiata» senza segni visibili in 3D (23 avvisi `danno-visibile`); drappo del Mastio come decal 3D; eliminare le funzioni di pittura 2.5D non più chiamate (castle, castle-structures, room-exterior, cutaway-furniture, architecture finestre/portali); ritirare o portare in 3D lo strumento DEV «Prerender + test»; workflow browser che usano `?renderer=canvas2d` (webgpu-smoke, clay-browser) da riallineare al contratto «senza WebGL2 nessun edificio».

### 2026-11-16 — GORE-01: sangue, frecce e cadaveri sul campo

**IMPLEMENTATO SU BRANCH `feature/gore`, NON MERGE.**
- [x] Macchie di sangue a ogni colpo (frecce, mischia, pietre), orientate dal colpo.
- [x] Frecce mancate conficcate nel terreno; frecce ricevute conficcate nel cadavere.
- [x] Cadaveri con livrea e arma a terra; decapitazioni, squartamenti, braccia mozzate, schiacciati.
- [x] Dissolvenza come le impronte sulla neve, durata doppia (2 giorni di gioco).
- [x] Opzione spegnibile (DEV › VIOLENZA), salvata nel browser.
- [ ] Spostare l'interruttore nelle impostazioni giocatore quando esisterà un menu opzioni fuori dal DEV.
- [ ] Caduti sui cammini di ronda: oggi restano a quota mura e possono essere coperti dalle mura; valutare la caduta ai piedi del muro.
- [ ] Battaglia navale e civili uccisi: non lasciano ancora tracce.

### 2026-11-16 — ASSET-AUDIT-261116 · Audit del Lab

- [x] `sagoma-conservata` misura le aree, non la densità nel riquadro: niente falso errore quando le macerie di un elemento esterno cadono lontano.
- [x] Baseline dell'audit rigenerata dalla CI (Linux) dopo la revisione dei 197 cambiati.
- [ ] BUG: il cantiere 2.5D di molte torri in pietra L2+ nel Lab è vuoto (solo operai) e cambia da una run all'altra; da capire se è il Lab (`ConquerAssetStage.capture`) o il renderer del cantiere in gioco. Causa di gran parte degli avvisi `cantiere-progressivo`.
- [ ] Le catture 2.5D delle fortificazioni in CI cadono in uno di due stati: su cinque run complete (16–17/11) tre coincidono fra loro e due fra loro, e fra i due stati 678 render differiscono (fino a 0,049, solo fortificazioni: intatta, cutaway, danni, pendenze); SVG e modelli 3D restano identici. Non dipende dalla data. La baseline tiene lo stato più frequente: una run nell'altro stato segna 678 «cambiati» (il job resta verde). Trovare la sorgente (ordine di caricamento, cache, GPU del runner) e renderle deterministiche.

## 2026-11-16 — COMBAT-MELEE-01 · Mischia contro più nemici

**IMPLEMENTATO SU BRANCH `fix/outlaw-combat-stats`, NON MERGE.** Dettagli in [STATUS](STATUS.md).
- [x] Tutti i nemici a contatto attaccano; energia una volta per round; niente stallo da sfinimento.
- [x] Lupi più deboli sulla scala D-060 (5 PV, combattimento 2): una squadra batte 4 lupi ~85%, 6 lupi ~57%.
- [x] Orso riscalato (14 PV, combattimento 2, danno 2): il cavaliere lo uccide, una squadra da sola raramente.
- [x] Fuorilegge già alla scala dei soldati con #258 (6/8/5 PV): verificati, invariati.
- [ ] Verificare il ritmo degli scontri in partite reali (a velocità 1 uno scontro dura 1–2 minuti).

### 2026-11-16 — Braciere 3D

- [x] Corpo del braciere di torri e porte in pietra nella mesh del castello (test di profondità), su branch `fix/brazier-3d`.
- [x] Braciere della torre a palizzata di legno nel modello Blender (build_wood_fort.py).
- [x] Bandiere dei tetti a punta e delle bertesche in 3D, come le navi; supporti 3D delle torce delle torri; alone del fuoco non più tagliato dalla facciata.
- [ ] Fumo dei comignoli: resta un effetto 2D (non struttura).

## 2026-11-16 — Assedio: aperti dopo il merge di main

- **APERTO:** fasi di sollevamento della scala e del ponte della torre d'assalto nel combattimento vero (oggi solo nell'anteprima `?siege=`); voce wiki per l'ariete leggero; regola mura/porte verso l'esterno anche al momento della costruzione (oggi al caricamento); assedio lungo con i due arieti e il trabucco; prestazioni delle ricerche di percorso.

## 2026-11-13 — Assedio: difesa dalle mura e arieti

- **FATTO su combat-ai:** copertura di feritoie/merli/tetto dell'ariete, arcieri delle torri bersagliabili e mobili tra le torri, frecce incendiarie sulle macchine, porta più resistente, ariete leggero (4) e coperto (8) validati nell'Asset Lab.
- **APERTO:** assedio lungo con i due arieti; audit completo del Lab e baseline per il nuovo modello `ramLight`; tempo di trasporto/montaggio degli arieti (oggi compaiono davanti alla porta, quindi il leggero non è ancora «più agile»); i trabucchi non prendono fuoco; arcieri in cammino tra le torri non visibili e persi se si ricarica; prestazioni delle ricerche di percorso.

## 2026-11-06 — Verifica estesa

- Prova da 300 s sulla variante concentrica TEST richiesta dall’utente: conclusa con 6 screenshot: 17 assalitori e 3 difensori caduti, 0 conquiste. **Corretti l'11/11:** assalitori fermi nei varchi e pattuglie bloccate in ritirata (in 180 s entrambi i settori catturati). **KO ancora aperto:** ricerche di percorso molto lente (tick p95 6,5 s, massimo 26,8 s). [Report](../qa/combat-ai-circle-300s-2026-11-06.md). La prova precedente da 60 s resta una misura separata. Corrette nella fixture le posizioni iniziali del capitano e di una pattuglia; il runner rifiuta partenze su terreno bloccato. CI circle estesa al controllo sintattico del runner degli screenshot.


## 2026-11-06 — Campagna per settori, branch combat-ai

- **IMPLEMENTATO E TESTATO LOCALMENTE:** integrazione circle con il ledger Siege, cattura/riconquista e salvataggio; agganci di breccia e navigazione; ripresa della campagna dopo ariete/scale/torri; collegamento delle brecce alla porta interna; ripiegamento dalle mura e dalla mischia.
- **QA BROWSER:** variante TEST con due cinte e mastio interno, 43 assalitori / 5 difensori, prova 60 s conclusa: 0 assalitori e 1 difensore caduti, 0 conquiste, settore esterno conteso, mastio sicuro. Tick massimo 10,7 s; [report](../qa/combat-ai-circle-2026-11-06.md). Il layout originale non chiude una cinta per il raster: trattare distintamente i due scenari.
- **RESIDUI:** piazzamento autonomo di scale/torri (oggi il piano arma l'ariete; scale e torri già assegnate sono usate), profilazione dei picchi delle ricerche di percorso, riconciliazione generale con main separata. Nessuna chiusura delle milestone strategiche o dell'assedio completo.

### 2026-11-16 — MOVE-LAG-261116 · Lag sull'ordine di movimento

- [x] L'ordine di movimento con percorso aggirante non blocca più il gioco per secondi (snapshot degli ostacoli nei controlli d'ingombro militari).
- [ ] Restano 0,2–0,6 s per un ordine con aggiramento lungo su una mappa densa (A* sincrono condiviso con i popolani): valutare il calcolo cooperativo su più frame (`findPeasantPathWork`) per gli ordini di gruppo.

### 2026-11-16 — Fix: niente pascolo nei campi

- [x] Il cerchio di pascolo di pecore e mucche non tocca nessun campo coltivato (0,2 U di margine), compresi i campi automatici L1 e quelli in cantiere.
- [x] Un campo piazzato sopra un pascolo già assegnato sposta il gregge.
- [ ] Proposta: escludere i campi anche dal tragitto casa–pascolo (oggi le greggi possono attraversarli camminando, non pascolarci).

### 2026-11-15 — Microfix: messa domenicale visibile

- [x] Cutaway della chiesa: fedeli seduti sui banchi la domenica 6:00–12:00 (ConquerCivic3D.massSlots, ConquerCourtPeople.massInSession).
- [ ] Proposta: legare il numero di fedeli ai residenti serviti (ConquerChurch.servedShare) quando arriverà la messa di CHIESA-01 fase 3.
- [x] Porta verso un muro H1: ballatoio interno fino alla scala a pioli della stanza.
- [ ] Torri tonde: ballatoio curvo fino alla scala (oggi corto con scaletta propria).
- [x] P1 delle torri in pietra allineato al camminamento delle mura (2,10).
- [x] Torre fra due mura: entrambe le porte del cammino di ronda, la finestra della faccia cede il posto; World3D si aggiorna al cambio del mastio.
- [x] Torre quadra d'angolo: niente porta al P0, salvo torre ruotata con il fronte verso l'interno dell'angolo (45°).
- [ ] Porte delle torri d'angolo per le altre forme (tonde, a D): da definire.
- [x] Rimuovi foresta rispetta Fast build (istantaneo) e Free build (senza salari) del menu DEV.
- [x] Cutaway piano per piano: i merli (e caditoie, tetto interno, braciere) spariscono quando il piano in vista non è l'ultimo.
## 2026-11-18 — MSG-FEED-261118 · Messaggi e notifiche funzionanti anche nella UI classica

Branch `fix/messages-notifications`. Dettagli in [STATUS](STATUS.md).
- [x] Avvisi e diario degli eventi anche nella UI classica (default), non solo con `?ui=2`.
- [x] «Mostra sulla mappa» centra la camera (struttura o porta del Mastio dove aspetta il messaggero).
- [x] Dopo un ricarico, un messaggio ancora in attesa non viene scritto due volte nel diario.
- [x] Test: un evento di gioco letto dai watcher arriva nel feed (`qa/ui-alerts-regression.mjs`).
- [ ] Nella UI classica su finestre strette la pila di avvisi può toccare la scheda del diario aperta.


## 2026-11-16 — UI-ALERTS-01 · Avvisi in gioco e diario degli eventi

**IMPLEMENTATO SU BRANCH `feature/alert-feed`, NON MERGE.** Dettagli in [STATUS](STATUS.md).
- [x] Pila di avvisi in alto: titolo, dettagli espandibili, chiusura manuale e automatica se risolto.
- [x] Sezione Gestisci › Diario degli eventi con filtri, persistita per seme.
- [x] Avvisi collegati ai messaggi (messaggeri, colombi, risposte, carovane) con azioni dirette.
- [x] Fix: il messaggero a cavallo si ferma davanti alla porta del Mastio, non dentro la sala comune.
- [ ] Verificare nel gioco la posizione del messaggero con Mastio a ingresso rialzato e a piano terra.
- [ ] Salvare il diario nel salvataggio di partita (oggi solo `localStorage` del browser).
- [x] Centrare la camera sulla struttura con «Mostra sulla mappa» (MSG-FEED-261118: `commands.focus`, anche sul punto del messaggero).
- [ ] Portare i messaggi di stato inglesi dei moduli legacy (`status()`) a chiavi tradotte e farli passare dal centro avvisi.
## 2026-11-16 — THREAT-GEN-01 · Generatore di minacce

**IMPLEMENTATO SU BRANCH `feature/wildlife-outlaws`, NON MERGE.** [D-THREATS-261116](DECISIONS.md#d-threats-261116--generatore-di-minacce-16112026). Dettagli in [STATUS](STATUS.md).
- [x] Tiro giornaliero per tipo con probabilità dipendenti da stagione, ricchezza, popolazione, strade, boschi, edifici isolati.
- [x] Difficoltà a tre livelli salvata nella partita.
- [x] Avviso con «Vai» e registro degli eventi.
- [x] Eventi rari: ~5 l'anno a Normale (orso uno ogni ~3 anni, ~1 razzia e ~1 brigantaggio l'anno), bloccati da test.
- [ ] Verificare il ritmo su partite lunghe reali.
- [ ] Avviso e registro anche nell'interfaccia UI v2 (oggi banner globale + pannello COMBAT del builder).
- [ ] Mostrare la difficoltà alla creazione della partita, non solo nel pannello.

## 2026-11-16 — WILD-OUT-01 · Fauna e fuorilegge in partita

**IMPLEMENTATO SU BRANCH `feature/wildlife-outlaws`, NON MERGE.** [D-OUTLAWS-261116](DECISIONS.md#d-outlaws-261116--fuorilegge-briganti-banditi-predoni-16112026). Dettagli in [STATUS](STATUS.md).
- [x] Lupi caricati nella partita (prima solo in `/camp`).
- [x] Orso solitario e territoriale con tana nel bosco.
- [x] Briganti: strada di confine presidiata, scambi −40% per strada (mercato settimanale e pedaggio).
- [x] Banditi: covo di tende con guardie fisse, pizzo settimanale, bottino recuperato distruggendolo.
- [x] Predoni: saccheggio di edifici isolati, fuga al confine, bottino perso o recuperato.
- [x] Briganti e banditi: 2/3 ascia e scudo tondo, 1/3 arco; arcieri fermi al posto.
- [x] Covo e blocco stradale in 3D con i modelli da campo, nel Lab (`banditLair3/4`, `brigandRoadblock`).
- [ ] Rapinare i convogli del signore che escono dalla strada presidiata (oggi solo calo di mercato e pedaggio).
- [ ] Bilanciare numeri, calendario, pizzo e merci rubate; avviso al giocatore più visibile della sola riga di stato.
- [ ] Verifica a occhio con il gioco in primo piano (notte, World3D, pattuglie che incontrano i briganti).

## 2026-11-16 — QA-DEEP-261116 · Seguiti del test antiregressivo profondo

**FATTO su branch `fix/mastio-h4-load-20261116` (non merge):** il Mastio rimosso dal giocatore resta rimosso; la torre W3 non si piazza più a H4. Dettagli in [STATUS](STATUS.md).

**APERTI**
- Economia: `castleGold`, `wage` e campi simili salvati come stringhe vengono caricati e risalvati così come sono (letti come 0, nessun crash). Andrebbero convertiti in `ensureFlows`. Bassa priorità.
- Bilanciamento (al product owner): con l'allocatore legacy l'industria viene prima dei costruttori, quindi un cantiere con i materiali consegnati può restare senza operai per oltre 120 giorni (stato «In attesa di operai L1 liberi»). Inoltre la crescita del villaggio è lenta (10–34 L1 al giorno 150).
- DEV: un completamento in costruzione rapida dentro `addStructure` non chiama `syncAutoMastio`; lo stato in sessione differisce da quello dopo un caricamento.
- QA locale: sei script browser fissano la porta 4173 senza override; Playwright 1.56.1 non trova il suo Chromium (1194) su questa macchina, quindi serve `QA_CHROME` o `npx playwright install chromium`.

## 2026-11-16 — PERF-261116 · Prestazioni dei terreni regionali

**FATTO su branch `perf/regional-roads-20261116` (non merge):** la pianificazione delle strade e la cottura del terreno tornano sotto i tempi di prima della #162 (dettagli in [STATUS](STATUS.md)). **Aperto:** il costo rimasto nella cottura è soprattutto in `drawRelief` (rocce e fasce), proporzionale al numero di colline.

## 2026-11-15 — BC-251105-05 fix · Tetto interno della torre a D e bracere

**IMPLEMENTATO SU BRANCH `fix/dtower-inner-roof-brazier`, NON MERGE.** Dettagli in [STATUS](STATUS.md).
- [x] Torre a D: tetto interno su colmo (padiglione sul retro, mezzo cono sul davanti), pendenza unica.
- [x] Il tetto interno toglie il bracere (`towerHasBrazier`), che prima veniva disegnato sopra il tetto.
- [ ] Regola: senza bracere gli arcieri della torre non tirano frecce incendiarie. Da applicare quando gli arcieri delle torri avranno le frecce incendiarie (oggi non le tirano mai): chiedere `towerHasBrazier(s)`.

## 2026-11-15 — WALL-FREE-ANGLE · Mura senza vincolo di giunzione a 15°

**IMPLEMENTATO SU BRANCH `fix/wall-free-angle`, NON MERGE.** Mura, palizzate e sezioni costruite si tracciano a qualsiasi angolo; niente gomito automatico verso i magneti. Dettagli in [STATUS](STATUS.md).
- [x] Tratto libero da A a B e aggancio esatto al magnete in un solo tratto.
- [ ] Verificare a occhio, nel gioco, le giunzioni muro-muro e muro-torre ad angoli non multipli di 15°.


### 2026-11-15 — WALL-ROAD-GATE

- Fatto sul branch `feature/wall-road-gates`: porta automatica del tipo corrispondente dove un nuovo muro/palizzata incrocia una strada principale. Aperto: un muro esistente attraversato in seguito da una nuova strada principale non riceve la porta (la strada resta bloccata come prima); livello porta = livello porta di default del costruttore.
## MIL-WALL-01 — Pattuglie sulle mura per giro di mura (15/11/2026)

**IMPLEMENTATO SU BRANCH `fix/wall-patrol-rings`, NON MERGE.** [D-MIL-WALL-261115](DECISIONS.md#d-mil-wall-261115--pattuglie-delle-mura-per-giro-15112026).

- [x] Pattuglie per giro di mura (componente connesso del cammino di ronda), non per segmento.
- [x] 2 soldati della Caserma per pattuglia, coperte dopo le pattuglie White Zone; ritiro automatico se mancano soldati o paga.
- [x] Assegnazione +/− per giro da Militare › Pattuglie e guarnigioni e dall'ispettore del muro (legacy e UI v2); motivo e arruolamento in linea se mancano soldati.
- [x] Salvataggio robusto a brecce e unioni di giri.
- [x] Cache dei posti arcieri per torre (`drawCastleSoldiers` ~9× più veloce).
- [x] Palizzate W2 (camminamento): pattuglie sul camminamento anche negli angoli senza torre — le corsie spostate dietro i pali si uniscono a spigolo (branch `fix/palisade-w2-patrol`, PR verso main).
- [ ] Combattimento: le pattuglie delle mura sono figure disegnate, non unità di `ConquerCombat`; non avvistano né combattono (le vedette e le pattuglie White Zone sì).
- [ ] Torce notturne per le pattuglie delle mura, come per le pattuglie White Zone.

## WORLD-SPEED-01 — Unificare velocità di fanteria, cavalleria, messaggeri e carri (15/11/2026)

**DECISO / NON IMPLEMENTATO:** rapporti **fanteria 1×**, **messaggero a piedi 1×**, **cavalleria 2×**, **messaggero a cavallo 2×**, **carri mercanti/rifornimenti/immigrati 1,5×**; il riferimento è la velocità **strategica** di fanteria nella World Map, non unità/giorno arbitrariamente scelte. [D-WORLD-SPEED-261115](DECISIONS.md#d-world-speed-261115--rapporti-di-velocita-strategica-terrestri-15112026) · [SRS mobile v0.15 draft #222](https://github.com/erykwest/CONQUER/pull/222).

- [ ] Definire un **unico parametro autorevole** `V_fanteria` e calcolare velocità di tutti i cinque tipi come `1×, 1×, 2×, 2×, 1,5×` prima di modificatori di percorso.
- [ ] Usare l'ETA del **messaggero pedone a 1×**, quando non ci sono cavalli; allarmi di invasione, rapporti e ordini devono poter partire senza inventare recapiti anticipati.
- [ ] Armonizzare convogli di **mercanti, rifornimenti e immigrati** sul valore **1,5×**, senza applicarlo automaticamente a imbarcazioni o altri mezzi non inclusi.
- [ ] Verificare le costanti **legacy 22 U/giorno** in `src/settlement-convoys.js` (convogli) e nella branch `messages` (corriere) e predisporre una **migrazione coerente** dei viaggi/ETA persistiti prima di passare al motore unico.
- [ ] QA comparativo su stessa tratta: fanteria/pedone 1×, cavalleria/montato 2× e carri 1,5×, prima degli arrotondamenti del calendario; QA dopo modificatori stradali da specificare.
- [ ] **APERTO:** valore assoluto del riferimento, terreni/strade/meteo, scorte e composizione convogli misti, eccezioni di unità, velocità imbarcazioni e piccioni. Nessuna modifica al runtime da questa decisione.


## MSG-FOOT-01 — Messaggero a piedi se non ci sono cavalli (15/11/2026)

**DECISO / NON IMPLEMENTATO:** oltre al corriere a cavallo, è previsto il **messaggero a piedi** quando non sono disponibili cavalli. L'assenza di cavalcature **non annulla da sola** l'invio di lettere, ordini e **allarmi automatici d'invasione**, se un portatore e una rotta sono disponibili. **Sotto assedio sia pedoni sia montati non entrano/escono**, mentre i piccioni restano distinti. [D-MSG-FOOT-261115](DECISIONS.md#d-msg-foot-261115--messaggero-a-piedi-in-assenza-di-cavalli-15112026) · [SRS mobile v0.14 draft #222](https://github.com/erykwest/CONQUER/pull/222).

- [ ] Modellare disponibilità dei cavalli e modalità del messaggero terrestre: **montato** oppure **pedone**, con fallback al pedone quando il cavallo non è disponibile, se il servizio terrestre rimane praticabile.
- [ ] Calcolare percorso, tempi ed ETA secondo la modalità di trasporto effettiva; nessuna velocità numerica viene stabilita da questo requisito.
- [ ] Applicare stessa scelta anche ai **messaggeri automatici d'allarme per invasione** e alle altre comunicazioni feudali, senza anticipare il loro recapito nella dashboard.
- [ ] Verificare server-side il **blocco bidirezionale in assedio** per entrambe le modalità; QA su cavalli presenti/assenti, consegna ritardata, attacco e assedio.
- [ ] **APERTO:** velocità piedi/cavallo, disponibilità e costi dei portatori, percorso/terreno, rischi e intercettazione in stato invaso, gestione di un cavallo assegnato; il prototipo `messages` non è prova dell'implementazione del vettore a piedi.

## MP-PUBLIC-01 — Visibilità anonima delle campagne (decisione 15/11/2026)

**DECISO / NON IMPLEMENTATO:** nella lobby senza login soltanto statistiche generali **aggregate** per server: capienza, conteggi giocatori/bot, anzianità/fase, stato ingressi, eventuale livello massimo in forma aggregata, posizioni di ingresso idonee come **numero** e orari regionali. **Escluse** mappe politiche e regionali, identità e classifiche nominali, dati dei feudi, eserciti, diplomazia, posta, movimenti e spawn precisi. Home informativa, tutorial e Codex pubblici invariati.

- [ ] Definire i campi del riepilogo anonimo e costruire endpoint pubblico aggregato (nessun record segreto o dato per feudo).
- [ ] Distinguere browser anonimo, account con login non partecipante e partecipante autorizzato; non presumere che login = accesso ai dati di tutti.
- [ ] Test anti-leak di mappe, proprietari, messaggi, unità e dati territoriali nei payload anonimi e nei link/cache.
- [ ] Decidere aggiornamento dei contatori, definizione di «attivo» e visibilità interna secondo ruoli feudali.

**Riferimenti:** D-MP-PUBLIC-261115 e [scope multiplayer §3](../MULTIPLAYER-SERVER-SCOPE.md#3-lobby-e-scoperta-delle-partite). **Solo decisione documentale, nessun codice modificato.**

## 2026-11-13 — AUDIT-261113 · Seguiti dell'audit post-merge

**Correzioni su branch `fix/audit-hardening-20261113`, NON MERGE** (dettagli in [STATUS](STATUS.md)). Restano aperti, in ordine di valore:

**Da decidere (product owner)**
- Falconiera e Cisterna sono ammesse anche nel mastio W4 (`towerTier>=2`), mentre #164/#144 parlavano di W2–W3; la Falconiera W4 non ha voliera sul tetto.
- Da #155 le torri di vedetta lignee W1 accettano stanze (prigione, tesoreria, armeria): DECISIONS cita solo la pietra.
- Una stanza Caserma catturata congeda i soldati per sempre (oro di reclutamento perso).

**Prestazioni**
- `ConquerEconomy.laborAllocation` gira ~4 volte per frame dal disegno (`drawPeasants`, `fieldAvailableHouses`, `drawWorkers`, `constructionCrewAssignments`, 100–165 ms per scenario castello): memorizzarla in `settlement-economy.js` con `structureMemoEpoch()`; `state()` può saltare la migrazione dopo la prima volta.
- Le mesh delle case sono indicizzate su `urbanRevision`: un crollo le ricostruisce tutte. Chiavarle sulla forma della casa.
- Caricamento: 5,6 MB degli 8,5 MB di JS iniziale sono dati di modelli; candidati al lazy load: navi/cantiere/pesca (solo mappe di mare), eventi, macchine d'assedio, forte ligneo; prima mettere `?.` in `settlement-codex.js` (:111, :116).

**Hardening**
- Il frame della simulazione è un solo try: un errore in un sottosistema (crescita, economia, cantieri…) blocca disegno e autosave a ogni frame. Dare a ciascuno contatore di errori e sospensione come il combattimento.
- `?v=` dei salvataggi: nessun controllo di `schema` al load; caricamento locale e cloud ancora divergenti (una sola `applySavedState` condivisa).
- supabase-js e polygon-clipping caricati da `esm.sh` senza SRI né CSP: copiarli in `src/vendor/`.
- Allarme: stato di modulo (`reported`, `riders`, `pending`) non azzerato al caricamento.
- Escaper residui senza `'` in `settlement-convoys.js` e `settlement-soldiers.js`.
- `main` non è protetto: rendere obbligatori Context sync, settlement-qa e Runtime integrity.

**Semplificazione e suddivisione ("chopping")**
- `ConquerUtil`: aggiungere `lerp` (8 copie), `clamp01` (4), `darken` (3), point-in-polygon (5), espansione `parts()` delle mesh (civic3d/house3d/wood3d).
- `jobManager`/`jobManagerL2` quasi identici (limiti diversi); `armories()`/`circleDepots()` su `activeRooms` con opzione `captured`.
- Dividere `settlement-world.js` (strade, pozzi, rilievo, buchi nel bosco), `settlement-combat.js` (assalti → `settlement-siege-assault.js`, nebbia → nuovo modulo), `settlement-core.js` (motore dei cantieri → `settlement-construction.js`), `settlement-economy.js` (allocazione del lavoro → `settlement-labor.js`), `settlement-siege.js` (regole delle stanze → `settlement-room-rules.js`). Ogni divisione richiede di aggiornare gli harness QA che caricano il file per nome.
- Il pittore 2.5D di triangoli è ripetuto in 4 file: eliminarlo con il ritiro del renderer 2.5D.

### 2026-11-15 — Spiaggia sotto le scarpate (branch fix/coastal-cliff-beach-20261115)

- Allineato main `1911369` (hardening #239), senza conflitti. Ripetuti PASS occlusione, coast, water-surface, wooded-relief, tree-bark ed export Wiki; cinque scene ripetute sulla versione integrata. CI da verificare sul nuovo SHA.
- Corretto l'ordine del disegno: sabbia e sponde di mare/lago/acquitrinio precedono i rilievi; acqua e confluenze conservano il proprio passaggio successivo. Stesso percorso per Canvas e texture WebGL. Ricette, larghezze e quote invariate.
- Nuova regressione sul percorso reale terreno/ambiente: prima FAIL (sabbia sulla scarpata), dopo PASS in 16 combinazioni mare/lago, quattro rotazioni, isometria/vista dall'alto. Pixel della texture WebGL verificati; cinque snapshot costieri prima/dopo e cinque scenari idrici PASS. Lab Territorio: 16 invariati, zero errori, cinque avvisi di schema.
- Implementato solo sul branch, non mergiato; CI da verificare sul commit pubblicato. [Prove e riproduzione](SHORE-RELIEF-FIX-2026-11-15.md). Roadmap e decisioni invariate: applicazione del contratto esistente di rilievo.

### 2026-11-15 — Audit post-merge regionale, correzioni su branch

- Merge autorizzato dall'utente: integrato main `1c27aeb` (torre a D), con soli conflitti documentali uniti. Precedente CI `5854c03`: 14 workflow PASS; nuovi controlli da verificare prima del merge definitivo. Restano aperti latenza locale e quota collinare costiera.
- Allineamento finale main `17645c2`; CI Runtime ha rilevato il digest Wiki obsoleto dopo le correzioni: rigenerato solo `sourceDigest`, contenuti invariati. Wiki regression ed export --check PASS locali; nuova CI da verificare.
- Esito consolidato locale: **201/202 PASS**, unico FAIL fondazione (116,07 ms > 100 ms). PR #250 draft, non mergiata. Integrato main `2782fc0` preservando pattuglie/porte stradali; controlli mirati post-integrazione PASS. CI della PR da verificare sul nuovo SHA.
- Base verificata main `50096df` (PR #162); correzioni in `fix/regional-postmerge-20261115`, non mergiate. Riprodotti e corretti drenaggio cancellato da bordo montuoso, chiome perse con cache calda e selettore incoerente con i quattro biomi.
- [Rapporto completo](POSTMERGE-REGRESSION-2026-11-15.md): base 198/199 test PASS dopo quattro ripetizioni LF; resta APERTO il picco della pianificazione stradale oltre 100 ms. Nuovi tre test prima FAIL/dopo PASS e ripetizione completa sul branch.
- Browser: otto scene regionali, cinque idriche e apertura reale dalla regione; screenshot finali rivisti. Asset Lab completo: 1.612 render, zero errori ma 157 avvisi e baseline da riconciliare; Territorio corretto 16 render invariati. Nessuna accettazione massiva delle firme.
- Roadmap/decisioni e bilanciamenti invariati. QA e limiti documentati per il commit regionale; le successive PR di main richiedono verifica propria.

### 2026-11-15 — FIELD-LEND preservato nel merge regionale

- La CI su 6510709 era tutta verde (20 workflow). Durante l'attesa main e avanzato a 6c5ac79 (#212 FIELD-LEND): integrato senza conflitti di codice, unendo STATUS/CHANGELOG e rigenerando il catalogo. PASS locale idle-farmers (7), fields (16), export Wiki. Nuova CI da verificare; nessuna modifica alle ricette regionali.


### 2026-11-15 — Riallineamento prima del merge autorizzato

- Integrato main ecdd630 nel branch regionale. Conservati i quattro biomi e l'isolamento demo insieme a migrazione sociale v2, politiche elmi/scudi, nuove figure e caditoie italiane. Conflitti documentali uniti, versioni cache riconciliate senza duplicare script e catalogo Wiki rigenerato.
- PASS locale regional-demo (inclusa persistenza isolata), save-safety ed export Wiki; regressioni complete e CI sul nuovo commit da ricontrollare. L'autorizzazione al merge del 15 novembre non equivale a merge eseguito: esito definitivo nella PR #162.
- Nessuna nuova regola di bioma o milestone; roadmap invariata. Restano i limiti idrici e di latenza già documentati.


### 2026-11-12 — Esito CI integrazione e budget Sea

- Commit 1f5deb0: 19 workflow CI riusciti, inclusa la suite completa di regressione/routing e Asset Lab. Sea and pier interrotto dal timeout di 10 minuti dopo i controlli di flusso, senza assertion fallite. Budget portato a 15 minuti come la suite routing; nessun test rimosso e nome del check conservato.
- Riproduzione locale Windows: conferma fondazione corretta, ma picco di pianificazione stradale circa 116 ms oltre la soglia 100 ms; stessa suite PASS sul runner CI. Non garantita una soglia di latenza su ogni macchina.
- Nessun merge in main; nuovo esito Sea da verificare.


### 2026-11-12 — Correzioni emerse dalla CI di preparazione

- Test cache di corteccia e magnete ponte aggiornati per accettare il token nella versione composta; test montagne adeguato a Valle alias Colline, senza catene autonome.
- Conferma fondazione: preflight delle chiome limitato alla zona del piazzale, senza generare tutto il bosco al primo clic. Identici RNG, posizioni e attributi; confronto automatico con il layout completo. Caso Foresta 4242: circa 148 ms prima, 22 ms dopo nella riproduzione locale. Test placement e densità PASS.
- La prima CI di integrazione aveva cinque workflow falliti (due condividono il test ponte). Verifica completa e CI successiva ancora necessarie; nessun merge in main.


### 2026-11-12 — Preparazione merge regionale

- Integrato `main` 95e8dd2 nel branch sperimentale. Conflitti risolti conservando documentazione di entrambi i filoni, versioni cache e firme degli asset; catalogo Wiki rigenerato dai provider unificati. Preservati economia ECO-FIL-01, figure, arte, coperture e latrine.
- PASS hills-zone (cinque seed, alias e quattro bordi), landscape-order, regional-demo, regional-surroundings, water-surface, save-safety, economy-industries, Stonecolor, tower-inner-roof, room-exterior-latrine e roof-pitch; sintassi dei moduli integrati ed export Wiki. Normalizzata la lettura dei fine riga nel test latrine per Windows.
- Cinque snapshot integrati `merge-ready-*` rivisti, zero errori JavaScript; quote colline/boschi e torrenti confermati.
- Audit Territorio integrato: 16 render invariati, zero errori, cinque avvisi schematici noti. Nessun nuovo contratto o milestone: ROADMAP e decisioni progettuali invariate. Resta documentato il caso idrico seed 1 con montagna nord e fiume est. Preparazione sul branch, non merge in main; CI remota da verificare dopo il push.


### 2026-11-12 — Montagne regionali +30%

- Raggi delle cime di bordo aumentati da 7–15U a 9.1–19.5U; altezza aumenta nella stessa proporzione, pendenza, numero e centri restano identici. Ingombri usati anche da collisioni e generazione colline.
- Cinque snapshot `mountains-plus30-*` rivisti: quattro orientamenti con seed 1 e nord seed 229. Colline 32.4–33.0%, boschi 24.7–24.8%, 1–2 torrenti; 16 cime per bordo. Audit Territorio: 16 invariati, zero errori, cinque avvisi schematici preesistenti.
- Difetto preesistente riprodotto prima e dopo: HILLS seed 1, bordo montuoso nord + fiume est non genera rete idrica. Da correggere separatamente; non introdotto dall'aumento di scala.
- PASS hills-zone (cinque seed, alias Valle e quattro bordi), organic-hills; cinque snapshot browser e audit Territorio.
- Economia, roadmap e classificazione dei biomi invariate. Modifica sul branch sperimentale, nessun merge in main.


### 2026-11-12 — Rilievi organici e cime disperse

- Rimossa la griglia a due file e la rotazione quasi fissa che causavano la regressione visiva. Colline collocate per tentativi geometrici con rotazioni libere, rapporti fra assi e superfici differenti, contorni più lobati. Numero 4–8 e minimo 30% preservati senza aggiungere rilievi oltre il limite.
- Catene di bordo: posizioni longitudinali irregolari e dispersione trasversale fino a circa ±23U sulla direttrice, raggi delle cime 7–15U; trasformazione coerente per le quattro direzioni. Conservati i corridoi di 7U tra colline e il margine esterno per la rete idrica.
- Risolto anche un punto di instradamento: il raccordo della deviazione non può essere scelto di nuovo dentro un rilievo successivo. Test organic-hills falliva sulla vecchia disposizione a due file e passa sulla nuova; controlli dei quattro bordi, landscape-order e cinque snapshot regionali `organic-relief-*` rivisti.
- Misure snapshot: colline 31.0–34.8%, boschi 24.7–24.9%, 1–3 torrenti. Audit Territorio 16 invariati, zero errori, cinque avvisi schematici preesistenti. Economia e roadmap invariate.

### 2026-11-12 — HILLS regionale corretto e coperture reali

- Esportazione HILLS → hills, biomi terrestri Pianura/Colline/Foresta/Palude. Valle resta alias. Bordi montuosi espliciti (`mountainSides`) esportati dalla regione come fiumi e costa; catene generate sui lati richiesti senza sostituire il bioma.
- Colline: 4–8 rilievi dimensionati per almeno 30% di superficie, H2–3; boschi calibrati al 25% effettivo, entro 20–30%; estrazione torrenti 100%, 1–3. Il vincolo precedente di zero torrenti su isole/penisole resta prioritario.
- Cinque aperture con payload regionali reali riviste: 4/7/8 rilievi e casi con fiume o bordo montuoso. Copertura colline 30.9–32.6%, boschi 24.6–24.9%, torrenti 1–3. Zero montagne senza bordi richiesti; 16 cime sul bordo nord richiesto.
- PASS hills-zone (cinque seed, alias e quattro orientazioni dei bordi), regional-demo (mapping e proprietà trasmesse), ricette biomi (42). Audit Territorio: 16 render invariati, zero errori, cinque avvisi schematici preesistenti. Snapshot `hills-regional-*`.
- Economia e roadmap invariate. Le ricette legacy non fanno parte dei biomi selezionabili; salvataggi esistenti non rigenerati.

### 2026-11-12 — Quantità colline e alias Valle

- Colline e Valle condividono la ricetta 4–8 rilievi, H2–3; Valle non genera più catene montuose o torrenti propri. Seed e pesi regionali normalizzati, colori terreno/minimappa allineati.
- Mare e Lago: probabilità 20%, 1–2 rilievi H1–2. La sagoma del lago viene calcolata anche prima dei rilievi per mantenerli sulle porzioni emerse; selezione regionale dell'acqua invariata.
- PASS ricette biomi (42), equivalenza Valle/Colline su tre seed inclusi 4 e 8 rilievi, colline sporadiche su 3000 seed per cinque biomi (Mare 20.0%, Lago 20.4%), isole/penisole (15). Cinque snapshot `hill-quantities-*` rivisti, conteggi 4/8/7/1/2. Audit Territorio 16 invariati, zero errori, cinque avvisi schematici preesistenti.
- Aggiornata la tabella in BIOME-HILL-QUANTITIES.md. Nessun target sperimentale del 20% di superficie per Colline; quantità soltanto. Economia e roadmap invariate, salvataggi non rigenerati.

### 2026-11-12 — Torrenti esclusi e colline sulla costa

- Isole e penisole marittime/lacustri: stream=0 nella ricetta; esclusi anche torrenti passati alla composizione idrologica e affluenti regionali di tipo stream. I fiumi restano distinti.
- Riposizionamento deterministico dei rilievi lungo le sponde effettive prima dell'idrologia, conservando numero, dimensioni e livelli. Controlli su acqua, distanza fra rilievi e spazio centrale.
- Verifiche: 15 fixture isole/penisole senza torrenti, colline asciutte e a meno di 10U dalla sponda; landscape-order su sei fixture. Cinque scene `coastal-shores-*`: zero torrenti e piedi delle colline a circa 0–4U dalla costa. Audit Territorio: 16 render invariati, zero errori, cinque avvisi schematici preesistenti.
- Economia e roadmap invariate.

### 2026-11-12 — Isole e penisole collinari

- Le terre con tre o quattro lati cardinali sul mare o sul lago ricevono una base di tre colline, con gli stessi livelli 2–3 del bioma Colline (ricetta 3–4 rilievi). Restano valide eventuali colline ereditate dai vicini; i biomi già più montuosi non vengono ridotti.
- Boschi, paludi e corsi d'acqua mantengono le proprie ricette; l'adattamento regionale riposiziona i rilievi tagliati dalla costa prima dei corsi d'acqua. Le zone interne conservano le frequenze sporadiche precedenti.
- Verifiche: isole/coste su 15 fixture con rilievi asciutti e determinismo; colline sporadiche su 9000 estrazioni; confronto esplorativo 48 combinazioni; cinque snapshot `coastal-hills-*` rivisti. Audit Territorio: 16 render invariati, zero errori, cinque avvisi schematici preesistenti.
- Economia e roadmap invariate; regola geografica documentata in DECISIONS.

### 2026-11-12 — Canneti delle paludi quadruplicati

- Conservata la vegetazione di sponda originale, aggiunti tre canneti per ogni canneto esistente su ciascun acquitrinio, con controlli su ostacoli e distanze. Budget paludi separato da quello dei corsi d'acqua.
- Confronto runtime su cinque situazioni: 92→368, 112→448, 29→116, 63→252, 43→172 canneti (4× in tutti i casi); catture `marsh-reeds4-*`. Cespugli, quote dei biomi ed economia invariati.
- Verifiche: scatter-regression (8 controlli), marsh-regression; audit Territorio 16 render invariati, zero errori, cinque avvisi schematici preesistenti. Roadmap e contratti generali invariati.

### 2026-11-12 — Cespugli dei boschi al 50%

- Scala visiva uniforme di larghezza e altezza: 50% con variazione deterministica relativa di ±10% (45–55% della dimensione precedente), in 2D e nei billboard 3D.
- Numero, posizioni, quota e flip preservati; siepi urbane e alberi invariati. Economia e roadmap invariate.
- Verifica: forest-shrubs-regression PASS; cinque scene runtime `small-shrubs-*` riviste (sommità, pendio, scarpate, palude e foresta intera); audit Territorio 16 render, zero errori, cinque avvisi schematici preesistenti.

12/11/2026 - REG-UPRIGHT-SHRUBS: risolto il difetto dei cespugli piatti: nel renderer 3D erano ancora dipinti nel bake del suolo. Ora sono billboard verticali nello stesso atlas degli alberi; il bake non li disegna e il fallback 2D resta corretto. Flip orizzontale deterministico per singolo cespuglio, applicato sia agli UV 3D sia al canvas 2D; posizioni e quantita invariate. PASS forest-shrubs (due orientamenti e nessuna pittura nel bake), tree-density (2.51x), save-safety, cinque scene browser 3D e screenshot upright-shrubs-*.png. Audit Territorio 16 invariati, zero errori, cinque avvisi schematici. Roadmap/economia invariate.

12/11/2026 - REG-REAL-FOREST-SHRUBS: corretta la confusione tra trama del sottobosco e cespugli visibili. Aggiunto strato separato di cespugli SVG riusando i sette asset esistenti delle siepi, con griglia indipendente dagli alberi, quota reale, stagioni e occlusione condivisa. Esclusi acqua/radure e pendii ripidi. Caricamento sprite invalida anche la cache paesaggio. Alberi invariati a circa 2.5x. PASS forest-shrubs (quattro situazioni), wooded-relief, woodland-density, tree-density, scatter (8), save-safety; cinque scene browser con verifica sprite caricati e cespugli effettivamente disegnati. Snapshot forest-shrubs-*.png, primo ravvicinato. Audit Territorio 16 invariati, zero errori, cinque avvisi schematici. Economia e roadmap invariate; nessuna modifica ai salvataggi o alla copertura dei biomi.

12/11/2026 - REG-TREE-DENSITY: alberi circa 2.5x a parita di superficie (griglia 4.4/sqrt(2.5) U, jitter contenuto); misurato 2.51x nel controllo su area fissa. Nessuna variazione a scatter, cespugli o numero di dettagli del sottobosco. Ripristinata la trama completa sui rilievi: luce applicata sopra il dettaglio anziche attenuarlo al 30%. Scarpate ripide sempre escluse, con fascia di rispetto 1.1U per le radici degli alberi. PASS tree-density-balance, wooded-relief, woodland-density, scatter (8), save-safety. Cinque snapshot tree-density-balanced-*.png; audit Territorio 16 invariati, zero errori, cinque avvisi schematici. Roadmap ed economia invariate; nessuna modifica ai poligoni o ai salvataggi.

12/11/2026 - REG-WOODED-RELIEF: boschi ammessi su sommita e pendii dolci; scarpate ripide escluse da alberi e contenimento boschivo. Rimossi divieti totali e radure automatiche sulle colline. Sottobosco proiettato separatamente su terrazze e facce inclinate, con luce direzionale; la campitura piana esclude la sagoma del rilievo. Alberi alla quota reale, diradamento deterministico sui pendii e occlusione dietro le superfici anteriori. PASS wooded-relief (tre seed), density, organic woods, ricette (42), landscape-order, Pianura 20%, Palude 20-30%, surroundings, industrie e save-safety. Cinque snapshot wooded-relief-*.png, inclusi dettagli di sommita, pendio, scarpata e Palude; audit Territorio 16 invariati, zero errori, cinque avvisi schematici. Economia e roadmap invariate; geometrie dei salvataggi non rigenerate.

12/11/2026 - REG-LANDSCAPE-ORDER: generazione con priorita rilievi -> rete idrografica definitiva -> boschi/stagni/acquitrini. Rimosso il calcolo dei torrenti dal piazzamento colline e rimossa la cancellazione dei rilievi nella fase idrologica. Primario deviato attorno a rilievi e montagne con margine di sponda; affluenti e delta rispettano gli stessi ostacoli. Riempimento regionale differito, acquitrini esclusi da fiumi e laghi/mare; boschi e radure costruiti sui percorsi finali e sulle impronte dei rilievi. PASS landscape-order (sei mappe + ostacolo controllato), quote colline, ricette (42), gerarchia, coperture Pianura/Palude, foci, surroundings, isole/penisole (15), montagne regionali, industrie e save-safety. Cinque snapshot landscape-order-*.png; audit Territorio 16 invariati, zero errori, cinque avvisi schematici. Economia e roadmap invariate; nuove generazioni, salvataggi non rigenerati.

11/11/2026 - REG-SPORADIC-HILLS: gate deterministico indipendente per bioma: Pianura 1/3 con 1-2 colline H1-2, Foresta 1/2 con 2-3 colline H2-3, Palude 1/4 con una collina H1-2. Primo rilievo favorito nella zona edificabile, centro insediativo libero; colline ereditate con budget limitato e campionamento indipendente. Acquitrini escludono i rilievi con margine asciutto di 4U, mantenendo il target di copertura. Nessuna modifica a produzione, cave, miniere o risorse: economia gestita nell altro branch. PASS 3000 seed/bioma (33.5%, 49.4%, 24.7%), conteggi finali, rocce, determinismo, ereditarieta, ricette biomi (42), surroundings, hydrology-network, gerarchia e save-safety. Cinque snapshot sporadic-hills-*.png; audit Territorio 16 invariati, zero errori, cinque avvisi schematici. Roadmap invariata; forma dei rilievi esistente e salvataggi non rigenerati.

11/11/2026 - REG-ORGANIC-COAST: isole e penisole marine/lacustri generate con contorno continuo ovale deformato, indipendente dalle quattro fasce rettilinee. Rotazione, numero di lobi (2-4), ampiezza e fase dipendono dal seed; penisole orientate verso il lato di terraferma con asse sinuoso. La costa puo entrare nei margini della buildable zone, mentre il centro resta asciutto. Sponde, collisioni e idrologia usano i poligoni reali. Cinque snapshot coast-organic-*.png (due isole marine, una lacustre, due penisole); audit Territorio 16 invariati, zero errori, cinque avvisi schematici. Roadmap invariata: correzione della forma costiera esistente; salvataggi non rigenerati.

11/11/2026 - REG-SWAMP-BALANCE: Palude con target 25% acquitrini e 25% boschi sulla superficie del bioma; intervallo richiesto 20-30% per ciascuno, restante terreno aperto al netto dei corsi d acqua. Superato il conteggio fisso 2-3 stagni: campo continuo ordinato per area, macchie organiche e seed deterministico. Centro e settori ereditati calibrati separatamente; boschi esclusi da acquitrini e rive. Pianura mantiene 20%. Cinque snapshot swamp-balanced-*.png; audit Territorio 16 invariati, zero errori e cinque avvisi schematici. Roadmap invariata: bilanciamento del bioma esistente; salvataggi non rigenerati.

11/11/2026 — REG-MARSH: acquitrini marrone-verde come sottotipo pond/waterBodyKind=marsh, con sponda fangosa stretta, chiazze galleggianti e canneti/cespugli riusando gli asset esistenti. Stesso colore in minimappa e renderer condiviso 2D/terreno 3D. Palude centrale e settori ereditati producono acqua stagnante distinta da laghi/stagni ordinari; maschere separate e bordi ammorbiditi. Acquitrini centrali adattati alla buildable zone; restano non edificabili e non sono ricevitori automatici delle foci. Mantenute le quantita della ricetta esistente. Mulino ad acqua: il validatore gia accettava solo river/stream; nuovi test negativi per mare/stagno/lago/acquitrino e sovrapposizione con acqua ferma pur vicino a un torrente, piu controlli positivi fiume/torrente. PASS marsh, economy-industries, scatter (8), mills3d, asset-catalog, surroundings, hydrology-network, boschi20, water-surface e save-safety. Cinque snapshot marsh-*.png; audit Territorio 16 invariati, zero errori, cinque avvisi schematici. Nessuna variazione di roadmap; salvataggi non rigenerati.

11/11/2026 — REG-FLOW-30: sostituito il raccordo a T con ingresso a 30 gradi verso valle. Primario orientato dalla foce locale se presente, altrimenti dal vettore regionale derivato dalla distanza lungo la rete da mare/lago o dalle sorgenti; fallback deterministico dal seed quando mancano riferimenti. Export regionale include riverFlow. Affluenti con raccordo cubico continuo e terminale di 9U all angolo richiesto; preservati sbocchi separati, lati alternati e vincoli anti-incrocio/parallelo. PASS river-flow, gerarchia (anche inversione regionale), hydrology-network, stream-count, boschi20, surroundings, regional-demo, water-surface e save-safety. Cinque snapshot runtime streams-30-*.png e audit Territorio: 16 invariati, zero errori, cinque avvisi schematici. Nessun cambio a probabilita, roadmap o paesaggi gia salvati.

10/11/2026 — REG-STREAM-T-HIERARCHY: un solo primario esplicito, sempre il fiume se presente. Gli altri corsi sono affluenti diretti con ultimo tratto normale al primario (T), innesti distanti almeno 28U lungo il percorso e 18U in linea d aria. Curve degli affluenti derivate dallo sbocco, lati alternati e vincoli angolari globali per evitare tratti paralleli o incroci a X; geometrie incompatibili con acqua/rocce/altri corsi scartate. Rimossi i tagli boschivi dei percorsi provvisori preservando radure e stagni naturali. PASS gerarchia/angoli/distanze/determinismo, hydrology-network, stream-count, boschi20, surroundings, water-surface, save-safety. Cinque snapshot runtime in output/playwright/streams-T-*.png; audit Territorio 16 invariati, zero errori, cinque avvisi schematici. Nessun cambio di probabilita o roadmap; salvataggi non rigenerati.

10/11/2026 — REG-STREAMS-0-3: estrazione deterministica uniforme 0–3 dopo il gate del bioma (Pianura .45, Foresta/Montagne/Palude 1). Probabilita effettiva teorica di almeno un torrente: 33.75% / 75%, prima degli scarti geometrici. Massimo tre torrenti complessivi inclusi gli affluenti regionali; fiumi regionali e delta restano distinti. Confluenza al primo incrocio, scarto degli innesti ostruiti per evitare anelli. Tutti i corsi entrano nei vincoli di rilievi/boschi; boschi regionali ricalibrati dopo foci e confluenze per preservare il target del 20%. PASS conteggi/determinismo/confluenze, biomi (42), boschi, water-surface, surroundings e save-safety. Cinque snapshot runtime 0/1/2/3 e palude in output/playwright/streams-0-3-*.png. Audit Territorio: 16 invariati, zero errori, cinque avvisi schematici. Nessuna rigenerazione dei salvataggi; roadmap invariata.

10/11/2026 — REG-WOODLAND-DENSITY: rimosso il minimo di 14 alberi e il conteggio su raggi nominali nei boschi isolati. Stessa griglia jittered 4.4U dei boschi regionali, filtrata sui poligoni reali e sulle radure: densita omogenea anche per macchie piccole, strette o ritagliate. Geometrie e copertura boschiva immutate. Test fallito prima e PASS dopo; cinque snapshot runtime verificati (seed 12345/4242/229/777/90210) in output/playwright/density-fixed-*.png. Audit Lab Territorio: 16 invariati, zero errori, cinque avvisi di schemi illustrativi.

10/11/2026 — REG-PLAINS-WOODS-20: boschi (copertura naturale) distinti dal bioma Foresta. Pianura con target 20% della superficie, non 0–1 macchie. Ricetta autonoma calibrata e composizione regionale calibrata separatamente su centro e settori di pianura ereditata; fasce miscelate. Acque, pendii ripidi e nucleo insediativo restano esclusi. PASS sei seed autonomi e misti con tolleranza raster 1.5 punti percentuali, determinismo e regressioni biomi/idrografia/coste/persistenza. Salvataggi esistenti non rigenerati. Nessuna modifica alla roadmap o ai modelli grafici.

10/11/2026 — REG-COAST-ENDS: conservati gli endpoint delle rive reali sul bordo mondo; esclusi solo gli spigoli artificiali del mare. Tutte le rive separate ricevono spiaggia/rocce e onde con normali locali; coastline principale mantenuta per compatibilita. PASS inherited-coast, coast, regional-surroundings, water-surface e hydrology-network. Verifica browser non eseguita in questo intervento.

10/11/2026 — REG-SEA-DELTA-30: correzione richiesta: foce lacustre diretta, senza distributari; diramazioni solo se il ricevente e mare. Due innesti nel tratto finale del 30% misurato per lunghezza d’arco (70–79% del percorso). Canale principale dominante, rami piu stretti; sponde e bordi continui preservati. Dodici fixture mare/lago e hydrology-network PASS. Riferimento morfologico Seybold/Andrade/Herrmann, Modeling river delta formation, DOI 10.1073/pnas.0705265104; versione autori https://arxiv.org/html/0711.3283v1. Non introdotta una simulazione dinamica di erosione/sedimentazione.

10/11/2026 — REG-WATER-SURFACE: eliminati i bordi chiari interni a confluenze e foci con contorni acqua disegnati prima di tutti i riempimenti. Alberi e montagne mantengono la propria occlusione. Aggiunte sponde ai laghi (anche isole interne), ritagliate al mondo senza spiagge sul bordo artificiale della mappa. Foce fluviale con due rami distributari piu stretti, innestati dall’80–86% della lunghezza reale, ciascuno termina nel ricevente; caricamento preserva le larghezze ridotte. Schiuma marina interrotta agli sbocchi. PASS dodici fixture delta mare/lago, idrografia, test pixel contorni e sponda e cinque scenari browser. Audit Territorio: 16 render invariati, zero errori, cinque avvisi di schemi illustrativi.

10/11/2026 — REG-WATER-CI: rigenerato wiki/catalog.json dopo il riallineamento delle sorgenti gameplay; unica differenza sourceDigest. PASS codex-wiki e export --check. PASS anche 42 biome-recipes, mountain-density e cinque fixture browser sulla versione integrata.

10/11/2026 — REG-WATER-INTEGRATION: allineato il branch sperimentale a main 89e7a2c per risolvere i conflitti della PR e riattivare CI. Preservati Codex, palette Stonecolor, reset Haulage e isolamento completo delle demo nella persistenza. Risolti i renderer mantenendo facce montane ritagliate e fallback della palette. QA locale: regional-demo, hydrology-network, Stonecolor, Haulage (10), Builder menu, stockyard (8), coast, asset-catalog e save-safety PASS. Nessun merge del lavoro regionale in main.

09/11/2026 — REG-WATER-NETWORK (branch): Mare e Lago non selezionabili, neanche via Shift o URL regionale; selezione eliminata se diventa acqua. Scelte locali nuove limitate a Pianura/Foresta/Montagne/Palude; bioma ereditato bloccato nelle mappe aperte dalla regione. Colline/Valle/Fiume/Mare/Lago restano solo compatibilita delle vecchie ricette/demo. Foci geometriche con sbocco reale nel mare o lago, distinto dagli stagni; confluenze fiume/fiume, torrente/fiume e torrente/torrente con endpoint condiviso, sponde e collisioni aggiornate. I nodi regionali a grado >=3 producono affluenti, le curve a grado 2 no. Idrografia prioritaria rispetto ai rilievi nelle nuove mappe regionali. Cinque demo URL e regressioni runtime/browser PASS. Palude resta da bilanciare quantitativamente, mantenendo per ora i valori esistenti.

06/11/2026 — REG-MOUNTAIN-UNIFORM-FIX: riprodotto T297 della regione 1988, seed locale 1555837107, centro e otto campioni tutti Montagne. Il controllo active() disattivava erroneamente la composizione regionale quando tutti i biomi erano uguali, ripristinando la catena legacy su un breve arco. Il contesto montano completo ora compone sempre centro e otto settori. Test dedicato fallito prima della correzione, poi PASS per tutti gli otto settori, centro e ripetibilita; PASS anche surroundings e mountain-density. Mappe prive di contesto regionale completo restano sulle proprie ricette demo.

06/11/2026 — REG-MOUNTAIN-VARIATION (branch): eliminata la posa fissa a doppietti. Cime distribuite lungo tutta la catena con jitter e basi variabili; limitrofi con sagome indipendenti e distanze 6–15 U, fallback compatto solo per vincoli acqua/bioma. Quantita raddoppiata e intersezioni mantenute. Intervallo pendenze ampliato da 40–60 a 37–63 gradi, raggi principali da .52–.60/.54–.62 a .48–.64/.49–.66 settori: maggiore delta di altezza conseguente. QA spaziatura irregolare, densita, intersezioni, tagli e determinismo PASS.

06/11/2026 — REG-MOUNTAIN-DENSITY (branch, non main): raddoppiate le cime principali dei settori montuosi con coppie intersecate (Montagne 8–14, Valle 6–10) e mantenute le secondarie proporzionali. Limitrofi: seconda cima per ogni massiccio accettato, fianchi sovrapposti e apici distanziati (base annidata solo in spazi vincolati); fascia esterna portata al bordo. Non si scartano piu i rilievi che oltrepassano il mondo: impronta collisioni ritagliata e facce roccia/neve tagliate in XYZ con sezioni verticali, condivise da 2D e World3D. Outline originale conservato per quote dei pini. QA densita/intersezioni/tagli/determinismo PASS; demo seed 4242: centrali 4→8 principali, limitrofi 9→18. Audit Territorio: 12 render, zero errori/cambiamenti, cinque avvisi di schemi illustrativi; confronto montano reale eseguito nella demo.

06/11/2026 — REG-DEMO-OVERLAY: rimosso su richiesta il pannello sovrapposto con selettore scenari e metriche. Le demo restano accessibili dai link, isolate dai salvataggi; ritorno regionale tramite il collegamento esistente nell’header.

06/11/2026 — REG-COAST-SHAPES (branch sperimentale): coste deformate in base ai lati cardinali di mare: 1 golfi ampi, 2 adiacenti promontorio roccioso e due fronti a golfo, 3 penisola collegata al lato asciutto, 4 isola con angoli raccordati. Due lati opposti restano due fronti a golfo, senza falso promontorio. Fasce e corner diagonali preservati; geometria condivisa da acqua, rendering e collisioni. Minimappa corretta per i fori terra e le radure, verifica pixel terra/mare PASS. Browser: quattro scenari e selezione mare PASS (eventi DOM). Quattro scenari selezionabili nel pannello demo (gulf/headland/peninsula/island). Mare escluso da clic/Shift e apertura locale; conversione di selezione a mare ripulisce selezione e pannello. QA quattro casi, variazione costa >7 U, rocce, connessione penisola e isola con foro PASS.

06/11/2026 — REG-EIGHT-BIOMES (branch sperimentale, non main): apertura regionale con otto campioni direzionali sulla geometria Voronoi reale. Fasce 25/25/100/25/25 U, corner esterni 25×25 del diagonale e blending a prodotto. Composizione ingame di suolo, boschi, acqua con isole/fori e rilievi; il centro usa la propria ricetta. Fiumi esistenti preservati. Uscite marittime campionate su tutti i settori acqua; compatibilita costa principale mantenuta. Demo Fronte misto disponibile; test determinismo, collisioni, pesi e diagonali PASS. Cache world: mantenuto il prefisso contrattuale bridge-magnet-1 con nuovo suffisso. Browser Chromium: campionamento di tutti i 630 territori PASS, demo mista e apertura da regione verificate. Bilanciamento quantitativo e dorsali continue restano aperti. Le vecchie demo senza campioni vanno riaperte dalla regionale.

05/11/2026 — REG-CENTRAL-BIOME: corretto il bioma centrale in apertura dal territorio. Regole condivise: plain→Pianura, forest→Foresta, hills regionale→Montagne, sea→Mare, swamp→Palude, lake→Lago. Fiume di confine aggiuntivo, non sostitutivo del bioma. Contesto portabile nel link, session storage opzionale; dati mancanti mostrano errore, mai Pianura implicita. Scope scelto: prima il bioma centrale, otto influenze rinviate. QA mapping, ricette e trasferimento tra schede PASS.

05/11/2026 — REG-SINGLE-CELL: correzione della rimozione incompleta dei raggruppamenti. Una cella Voronoi = un territorio: dettaglio fisso 1, pesi territoriali tutti 1; isole ricavate cambiando terreno della singola cella, senza fusioni o territori vuoti. Validazione finale dopo isole/laghi. QA browser su seed 1943/42/229/4242: 630 celle = 630 territori = 630 etichette. Recuperati otto SVG Mountain 1–8 da ARQE nel percorso ICON del repository; tutte le risposte HTTP 200. Vecchie mappe aggregate rigenerate con messaggio esplicito; modifiche associate alla vecchia topologia non riapplicate a ID diversi.

05/11/2026 — REG-NOSUPER: rimossi i raggruppamenti geografici di supercelle dal World Lab: comandi unione/separazione, aggregazioni automatiche dei laghi, nomi/contorni aggregati ed export superCells. Ogni territorio resta indipendente. Import JSON e ritorno dalle demo ignorano i vecchi gruppi, preservando i territori. Selezione multipla per modifica e domini politici restano separati da questo raggruppamento geografico.

05/11/2026 — REG-DEMO: Builder → Mappa regionale → selezione territorio → Apri mappa locale del territorio. Demo isolate senza lettura/scrittura della partita o cloud, seed ripetibile derivato da regione/territorio, ritorno alla stessa regione e selezione. Scenari Pianura/Colline/Foresta/Fiume/Montagne/Costa con ricette attuali e misure di copertura mappa/buildable su griglia 40×40, conteggi delle componenti. Bilanciamento quantitativo ancora da decidere dopo revisione. I confinanti reali sono esposti come contesto; composizione a otto biomi non ancora nel Builder.

05/11/2026 — REG-BIOME-RIVER3: traslazione rigida del fiume generato di 15 U verso il centro lungo la normale del lato selezionato. Forma, raggi e parametri del seed preservati. Offset applicato dopo selezione del candidato per evitare cambi di forma. Nuove mappe/rigenerazione, salvataggi esistenti preservati.

05/11/2026 — REG-BIOME-RIVER2: sostituite le quattro anse Bezier identiche con integrazione della direzione lungo la lunghezza del corso. Raggio delle singole anse 2–3 larghezze, aperture e lunghezze variabili per seed, geometria arrotondata ispirata a Leopold/Wolman e al riferimento fornito. Test precedente: solo 2 forme dopo aver rimosso rotazioni; nuovo test: almeno 60 forme su 64 seed. PASS 64 mappe runtime, 2.000 curve, 42 mappe biomi e save-safety. Penetrazione minima 25 px sul riferimento preservata. Nuove mappe, salvataggi esistenti non rigenerati.

05/11/2026 — REG-BIOME-RIVER ingame su `experiment/regional-biome-sectors` (NON MAIN): `makeEnvWater` genera i nuovi fiumi sul perimetro buildable con quattro ampie anse alternate, penetrazione interna 12 U (36 px riferimento 600 px). Acqua reale nei renderer e nei vincoli di costruzione. QA 42 mappe biomi, 64 mappe fiume con collisioni/determinismo, 36 urban checks PASS. Mappe salvate preservate; applicazione alle mappe rigenerate. Gli otto biomi e le dorsali della fixture non sono ancora integrati nel Builder.

05/11/2026 — Correzione REG-BIOME-PREVIEW: le anse fluviali devono penetrare nella buildable zone. Ampiezza fluviale 24 U dalla direttrice esterna a 12 U dal bordo: penetrazione 12 U, pari a 36 px sul canvas di riferimento 600 px (minimo richiesto 25 px). Dorsale invariata esterna. Verificati tutti gli otto percorsi con entrambi i versi del seed.

05/11/2026 — REG-BIOME-PREVIEW: fiume e dorsale come spline di confine separate dai biomi. Meandri fluviali ampi, dorsale più lineare; otto percorsi per elemento (lati e raccordi ad angolo), ingressi/uscite sul bordo mappa. Rimosso il canale baricentrico del bioma Fiume. QA 16 percorsi: continuità, ripetibilità, estremi e assenza di attraversamento del centro. Quote, foce e collisioni tra elementi ancora aperte; nessuna integrazione Builder.

05/11/2026 — REG-BIOME-PREVIEW: otto ingressi direzionali configurabili, corner esterni 25×25 U al 100% del bioma diagonale; blending a prodotto nelle fasce da 25 U, centro 100×100 U preservato. I diagonali possono essere mare o terra indipendentemente dai lati. Campionamento Voronoi reale ancora aperto; fixture separata dal Builder.

05/11/2026 — Aggiornamento REG-BIOME-PREVIEW su `experiment/regional-biome-sectors`: fasce fisse 25/25/100/25/25 U, blending smoothstep e corner continui con centro + due vicini; centro invariato, collegamento regionale ancora aperto. Verificati pesi, estremi delle fasce e continuità ai corner. Prova separata dal Builder.

05/11/2026 — REG-BIOME-PREVIEW: prova cartografica disponibile su `experiment/regional-biome-sectors`, da valutare visivamente. APERTO: ereditare tutti i confinanti Voronoi (numero variabile), ripartirli lungo i lati, raccordare acqua/quote e integrare il generatore. [Specifica della prova](../REGIONAL-BIOME-SECTORS-PREVIEW.md).



## 2026-11-14 — TOW-MACH-IT · Caditoie all'italiana sulle torri

**IMPLEMENTATO SU BRANCH `feat/caditoie-italiane-torri`, NON MERGE.** Variante estetica delle caditoie solo per le torri in pietra: mensole alte 4× a risalti raccordate da archetti, scelta dal menù del tetto accanto a Merlato / Caditoie / Falde. Dettagli in [STATUS](STATUS.md).
- [x] Torri quadrate, rotonde e a D; 2.5D e 3D; voce nel Lab.
- [ ] Facoltativo: estendere lo stile alle mura con caditoie e alle porte.
- [x] Mensole in un unico pezzo inclinato, archi a tutto sesto (senza scuro sotto) e fascia a filo, sul modello del Castello di San Giorgio (Mantova).
- [x] Cutaway: mensole, archi e fascia del lato aperto tolti, l'ultimo piano resta visibile.
- [ ] Facoltativo: finestrelle o merli tamponati nella fascia, come nel riferimento.
- [x] Botola del piano di copertura disegnata sopra il tetto interno: era il bracere, ora tolto dal tetto interno (`fix/dtower-inner-roof-brazier`).

## SIEGE-ATTACK-ALERTS-01 — Due allerte d'attacco automatiche configurabili (14/11/2026)

**DECISO / NON IMPLEMENTATO:** il signore interessato agli avvisi può configurare **indipendentemente**:
- **«Allerta sempre il signore in caso di attacco»** → avviso aggiuntivo diretto al **signore superiore** nella catena feudale;
- **«Allerta sempre gli alleati in caso di attacco»** → avviso aggiuntivo diretto agli **alleati** della campagna.

Questi **non** sostituiscono l'allarme base automatico d'invasione diretto al governante assente, né costituiscono un sistema di push istantanei. [D-SIEGE-ATTACK-CONFIG-261114](DECISIONS.md#d-siege-attack-config-261114--due-allarmi-dattacco-automatici-configurabili-14112026) · [SRS mobile v0.13 draft PR #222](https://github.com/erykwest/CONQUER/pull/222).

- [ ] Rappresentare **due preferenze separate** con validazione sul server autorevole per chi può impostarle e sul contesto feudale della campagna.
- [ ] Risolvere signore superiore e alleati dalle relazioni reali, producendo **flussi distinti** con invio/consegna simulati, senza esposizione anticipata in UI o push.
- [ ] Rispettare assedio e requisiti del vettore: blocco messaggeri in entrambe le direzioni, piccioni in uscita consentiti e non intercettabili con rete disponibile; nessun invio fittizio.
- [ ] QA per le **quattro combinazioni dei due flag**, diritti di configurazione, isolamento campagne, assenza di legame feudale/alleanza e messaggi duplicati.
- [ ] **APERTO:** semantica evento «attacco» vs «invasione», titolarità/ambito dei flag, default, destinatari multipli e loro percorso, regole di scelta messaggero/piccione. Non introdurre un fallback implicito al superiore né avvisi a tutti sempre attivi.


## SIEGE-ALERT-RECIPIENT-01 — Destinatari per l'allarme automatico di invasione (14/11/2026)

**DECISO / NON IMPLEMENTATO — interpretazione precedente superata:** il messaggero **base** dell'invasione si rivolge al **governante fisicamente assente**. L'avviso al superiore **non è un fallback**: è un **flusso automatico aggiuntivo configurabile** (SIEGE-ATTACK-ALERTS-01), distinto da quello per gli alleati. [D-SIEGE-ATTACK-CONFIG-261114](DECISIONS.md#d-siege-attack-config-261114--due-allarmi-dattacco-automatici-configurabili-14112026) · [SRS mobile v0.13 draft PR #222](https://github.com/erykwest/CONQUER/pull/222).

- [ ] Risolvere il governante del territorio invaso, verificarne la **presenza fisica** e individuare il **superiore nella gerarchia feudale della stessa campagna**.
- [ ] Creare allarme base automatico verso il **governante assente**, con percorso/tempo simulato; nessun fallback implicito al superiore e nessuna conoscenza anticipata via app/mobile/API.
- [ ] QA su governante assente, superiore valido, isolamento tra campagne, recapito reale, destinatario mancante e blocco di assedio se il messaggero non può partire.
- [ ] **APERTO:** comportamento dell'allarme base se il governante è presente, luogo di recapito effettivo e rischi durante invasione. Per avvisi aggiuntivi al superiore/alleati vedere SIEGE-ATTACK-ALERTS-01; **nessuna priorità/fallback** fra allarme base e allarmi opzionali.


## SIEGE-COMMS-02 — Allarme automatico invasione e blocco bidirezionale messaggeri (14/11/2026)

**DECISO / NON IMPLEMENTATO:** ogni evento **nuovo** di invasione territorio genera **partenza automatica del messaggero d'allarme** se permessa. Durante **assedio** messaggeri ordinari **né entrano né escono**; consegne ordinarie non avvengono. I piccioni **in uscita** restano consentiti e non intercettabili se il canale è operativo. [D-SIEGE-COMMS-UPDATE-261114](DECISIONS.md#d-siege-comms-update-261114--blocco-bidirezionale-e-messaggero-automatico-allinvasione-14112026) · [SRS v0.11 PR #222](https://github.com/erykwest/CONQUER/pull/222).

- [ ] Attivare dispatch automatico su **nuova invasione** del territorio: messaggero fisico e recapito simulato, non push/rapporto istantaneo; registrarne esito.
- [ ] Validare lato server **ingresso, uscita e consegna** dei messaggeri contro stato del feudo; assedio attivo blocca tutti e tre.
- [ ] **Proposta QA/idempotenza:** un allarme per evento distinto, non per tick; invasioni distinte generano tentativi distinti; non forzare un messaggero se il blocco è già attivo.
- [ ] Preservare partenza piccioni in assedio, non intercettabilità e tempi di viaggio, senza canali inventati.
- [ ] Testare sequenze invasione→assedio, partenza prima/dopo blocco, inbound senza consegna, UI e API, coerenza browser/mobile.
- [ ] **APERTO:** destinatario e tragitto del messaggero automatico, attacchi contemporanei e ordinamento tick, sorte inbound già in transito, rischi in invasione, disponibilità piccionaie, ordini disponibili durante blocco.


## SIEGE-COMMS-01 — Invasione vs assedio, messaggeri e piccioni (14/11/2026)

**DECISO / NON IMPLEMENTATO:** feudo **INVASO** diverso da **SOTTO ASSEDIO**. Durante l'assedio **non entrano né escono messaggeri ordinari**; i piccioni possono uscire **non intercettabili**, con tempo di recapito simulato e canale disponibile. L'invasione **non** attiva automaticamente quel blocco e **fa partire un messaggero automatico di allarme** quando permesso. [D-SIEGE-COMMS-261114](DECISIONS.md#d-siege-comms-261114--invasione-e-assedio-uscita-di-messaggeri-e-piccioni-14112026).

- [ ] Integrare stato militare autorevole per `invaded` e `besieged` / stage equivalente, con criterio di transizione da decidere; non inferire assedio da semplice presenza ostile.
- [ ] Bloccare **partenza, ingresso e consegna dei messaggeri ordinari** per il feudo sotto assedio, inclusi tentativi da app, browser e API senza duplicare la regola nel client.
- [ ] Consentire **partenza dei piccioni** con vettore/rete operativa e recapito simulato; non applicare intercettazione ai piccioni che escono dal feudo assediato.
- [ ] QA: invasione senza blocco automatico; assedio che rifiuta messaggeri uscenti; piccioni in uscita non intercettabili; impossibilità di spedire con canale assente; coerenza con fog of war.
- [ ] **APERTO:** destino dei messaggeri **già partiti che non possono entrare/consegnare**, rischi dei messaggeri durante invasione, destinatario dell'allarme, prerequisiti/reti dei piccioni, soglia di assedio e ordini ammessi. **Il blocco dell'ingresso è DECISO.**


## MOB-KPI-01 — Home: shortlist preliminare di sei indicatori (14/11/2026)

**PROPOSTA ACCOLTA COME «UN BUON INIZIO», NON ANCORA APPROVATA IN VIA DEFINITIVA.** Q-08 SRS mobile **IN DEFINIZIONE**, [SRS v0.9 nella draft PR #222](https://github.com/erykwest/CONQUER/pull/222).

- [ ] Valutare sei gruppi per ciascuna scheda insediamento: **popolazione**, **tesoreria**, **scorte alimentari/autonomia**, **felicità e lealtà**, **produzione e occupazione**, **sicurezza militare**.
- [ ] Chiarire sottovalori, soglie e segnali di rischio, andamento storico realmente disponibile, ordine per situazione di gioco e densità visiva mobile.
- [ ] Conservare KPI e badge per posta/allarmi distinti, accesso alla dashboard di dettaglio e indicazione di freschezza del dato.
- [ ] Nessun dato live dei vassalli senza rapporto; nessun dato dimostrativo spacciato per partita reale.
- [ ] **Prima della chiusura Q-08:** sottoporre composizione e layout alla conferma del product owner. Nessuna implementazione o milestone assegnata.


## MOB-PLAT-01 — Una codebase condivisa Android/iOS (14/11/2026)

**DECISO / NON IMPLEMENTATO:** la futura app mobile CONQUER sarà sviluppata con **una sola base di codice** per Android e iOS; entrambi i client useranno lo stesso backend e le stesse API del browser. [D-MOB-CODEBASE-261114](DECISIONS.md#d-mob-codebase-261114--unica-codebase-androidios-14112026) · [SRS mobile v0.8 draft #222](https://github.com/erykwest/CONQUER/pull/222).

- [ ] Valutare e selezionare framework cross-platform idoneo alle interfacce gestionali, mappa strategica, notifiche push, store e sicurezza (scelta tecnica ancora aperta).
- [ ] Progettare package di codice condiviso Android/iOS, con soli adapter nativi necessari per autenticazione, permessi/notifiche, distribuzione e lifecycle.
- [ ] Verificare parità delle funzioni di governo remoto e delle autorizzazioni sui due OS, senza divergenza dal backend del browser.
- [ ] QA su dispositivi Android/iOS reali, sessioni, deep link/notifiche e sincronizzazione degli ordini con lo stato server.
- [ ] **APERTO:** condivisione UI con il browser, versioni minime OS, tooling CI/CD, app store.


## MP-08 / RC-CHAR-01 — Un personaggio per campagna, governo multi-feudo con presenza o posta (14/11/2026)

**DECISO / NON IMPLEMENTATO:** un personaggio per account/campagna, capace di possedere e governare più feudi; **ordine diretto solo nel feudo fisicamente raggiunto**. Per feudi lontani servono **spostamento del personaggio o ordine recapitato tramite messaggero/piccione**. [D-FEUD-CHAR-261114](DECISIONS.md#d-feud-char-261114--un-personaggio-per-campagna-governo-tramite-presenza-o-messaggeri-14112026).

- [ ] Modello server: vincolo `user_id+campaign_id` → personaggio singolo, presenza/posizione e stato di viaggio; territori e feudi posseduti multipli, senza slot giocatore aggiuntivi.
- [ ] Gestione presenza: percorso e tempo di viaggio; solo il feudo fisicamente occupato consente comandi diretti al primo tick utile.
- [ ] Ordini da remoto: selezione messaggero/piccione, spedizione/ETA/consegna, valutazione dopo il recapito; nessun comando istantaneo a feudi distanti via web/mobile/API.
- [ ] UI/SRS: indicare posizione, feudo di presenza, possedimenti distanti, ordini in transito e relativi esiti; QA multi-feudo, multi-campagna, cambio schermata senza teletrasporto e isolamento dei permessi.
- [ ] **APERTO:** requisito della piccionaia, velocità/costi/intercettazione, viaggio e sicurezza, deleghe, ordini trasmissibili e visibilità dei dati dei feudi *propri* ma lontani.


## MOB-PUSH-01 — Notifiche push con consenso OS e filtri per categoria (14/11/2026)

**DECISO / NON IMPLEMENTATO:** primo rilascio mobile con autorizzazione push Android/iOS e categorie configurabili dall'utente in app; **nessun push senza consenso OS e categoria abilitata**. [Decisione D-MOB-PUSH-261114](DECISIONS.md#d-mob-push-261114--push-permesso-del-dispositivo-e-filtri-per-categoria-14112026) · [SRS mobile v0.6 draft #222](https://github.com/erykwest/CONQUER/pull/222).

- [ ] Implementare flusso permesso OS e impostazioni di selezione per categoria; consentire disabilitazione e revoca senza bloccare Home, gameplay o avvisi in-app.
- [ ] Integrare servizio eventi/notifiche con identità, campagna, membership, scelta categoria e token dei dispositivi; nessuna fuga di notifiche fra account/feudi o campagne.
- [ ] Generare push solo per eventi già visibili al destinatario (es. messaggi e rapporti solo **dopo** consegna simulata); payload minimizzato per le anteprime del telefono.
- [ ] QA su permesso negato/revocato, categorie attive/spente, più dispositivi, avvisi in-app indipendenti e notifiche che non anticipano i tempi del mondo.
- [ ] **APERTO:** elenco categorie, stato iniziale dei toggle, filtri per singola campagna, modalità silenziosa, anteprime sensibili, momento della richiesta permesso. Nessuna categoria di default approvata.


## RC-PAUSE-01 — Ordini in attesa durante la pausa regionale (13/11/2026)

**DECISO / NON IMPLEMENTATO:** durante la pausa regionale i client possono **predisporre ordini**, ma l'intera simulazione non avanza; la coda è processata al **primo tick utile dopo la ripresa**. [D-RC-PAUSE-261113](DECISIONS.md#d-rc-pause-261113--preparazione-di-ordini-durante-pause-regionali-13112026).

- [ ] Distinguere server **raggiungibile ma in pausa** da server indisponibile e da dispositivo offline; leggere snapshot congelato con indicazione chiara di stato.
- [ ] Permettere preparazione ordini sul proprio feudo mentre la simulazione è ferma, con stati *ricevuto/in attesa* e conferma di applicazione solo dopo il tick.
- [ ] Riprendere tick, applicare solo comandi ancora validi (permessi, prerequisiti, risorse), deduplicare i retry; nessun progresso durante pausa per economia, edifici, movimenti, lettere.
- [ ] QA su ordine validato/rifiutato al riavvio, concorrenza, isolamento di campagna, esito condiviso fra mobile/browser e nessun anticipo di simulazione.
- [ ] **APERTO:** elenco comandi prenotabili, limiti/revoca/priorità, accettazione messaggi in coda, comportamento server irraggiungibile e sincronizzazione offline del telefono.


## RC-REPORT-01 — Rapporti dei vassalli e frequenza dei messaggeri (13/11/2026)

**DECISO / NON IMPLEMENTATO:** KPI del feudo direttamente governato visibili dal server; KPI dei vassalli **non in tempo reale**, disponibili al sovrano solo attraverso **rapporti di messaggeri ricevuti**. Il sovrano può impostare la frequenza dei rapporti. [D-RC-VASSAL-REPORTS-261113](DECISIONS.md#d-rc-vassal-reports-261113--resoconti-dei-vassalli-a-frequenza-impostata-dal-sovrano-13112026).

- [ ] Gestire routine periodiche di report dei vassalli collegate a feudi reali; frequenza configurabile da un sovrano autorizzato, con validazione server e applicazione al tick utile.
- [ ] Generare istantanee non retroattive alla redazione, trasportarle via posta feudale con ETA e consegna simulate, mostrare origine/data di redazione e ricezione.
- [ ] Vietare in UI e API letture live di economia, eserciti o risorse dei feudi dei vassalli, inclusi accessi incrociati con membership su altri server.
- [ ] Test di visibilità del dato vecchio rispetto al nuovo, lettera in transito, modifica della frequenza, tick in pausa e informazioni mancanti.
- [ ] **APERTO:** cadenze ammesse (1/7/30 giorni appartiene al prototipo `messages`, non è requisito approvato), programmazione per vassallo oppure globale, costi, permessi e selezione delle sezioni.


## RC-TIME-01 — Tick locale vs recapito inter-feudo (decisione 13/11/2026)

**DECISO / NON IMPLEMENTATO:** un comando amministrativo al proprio feudo viene applicato al **primo tick utile**, dopo validazione lato server; una comunicazione verso altro feudo viaggia e si consegna **secondo il tempo simulato**. [D-RC-TIME-261113](DECISIONS.md#d-rc-time-261113--due-temporalita-per-gli-ordini-remoti-13112026).

- [ ] Definire stati autorizzati e osservabili: ricevuto, accettato/in attesa di tick, applicato, rifiutato/fallito; vietare false conferme anticipate.
- [ ] Messaggi inter-feudo: spedito/in transito/consegnato/errore, ETA server e accesso al contenuto solo dopo il recapito; nessuna scorciatoia mobile/browser/API.
- [ ] Ordini di spedizione/carovana: acquisizione del comando al tick utile, viaggio e arrivo secondo i tempi del sistema strategico, non istantanei.
- [ ] QA cross-client per comando locale al tick, comunicazione ritardata, pausa del mondo, tentativi anticipati e deduplicazione.
- [ ] Da definire: durata tick, validazioni concorrenti, scheduling durante pausa server e semantica specifica dell'ordine al destinatario.


## MOB-B-01 — Prima release pubblica mobile con remote control completo (decisione 13/11/2026)

**DECISO / NON IMPLEMENTATO:** scelta **B** per Android e iOS; il primo rilascio pubblico deve includere i domini gestionali e strategici già approvati, non solo dashboard o messaggi. [D-MOB-B-261113](DECISIONS.md#d-mob-b-261113--prima-release-pubblica-mobile-controllo-remoto-completo-13112026) · [SRS mobile v0.2 draft PR #222](https://github.com/erykwest/CONQUER/pull/222).

- [ ] **Prerequisiti:** backend multiplayer autorevole per account/campagne/feudi, API di lettura/scrittura e gestione permessi, World/Feudal, messaggistica inter-giocatore effettiva.
- [ ] **Funzioni di release obbligatorie:** lobby e KPI multi-campagna; economia, lavoro/Job Manager, fisco, priorità dei cantieri già localizzati; militare strategico/spedizioni; diplomazia e lettere; tributi/carovane; mappa regionale e operazioni strategiche.
- [ ] **Fuori perimetro mobile:** geometria di edifici e fortificazioni e controllo tattico diretto, riservati al Builder 3D.
- [ ] **Gate rilascio:** test end-to-end su tutti i domini, autorizzazione multi-campagna, sync browser↔mobile, nessun pulsante fittizio o logica simulata solo sul client. Alpha/beta interne progressive consentite; prima release pubblica parziale **non accettata**.
- [ ] **Dettagli aperti:** matrice dei comandi, privilegi feudali, sincronizzazione temporale, UX, tecnologia mobile, push opzionali, offline e target prestazionali. Nessuna data di rilascio fissata.


## 2026-11-13 — Equipaggiamento delle unità: elmi e scudi

**IMPLEMENTATO SU BRANCH `feature/unit-equipment-styles`, NON MERGE.** Scelta feudale dell'elmo e della forma dello scudo dei soldati, dal Centro di controllo › Militare › Equipaggiamento, come merlature e pendenza dei tetti. Dettagli in [STATUS](STATUS.md).
- Cavalieri a cavallo: fatto su `feature/knight-equipment-styles` (15/11/2026), vedi [STATUS](STATUS.md).
- Aperti: valutare un effetto di gioco (oggi solo estetico); audit del Lab da eseguire in CI.

## 2026-11-13 — UI-SEL-01 · Perimetro di selezione fedele al volume

**SU BRANCH `fix/selection-outline-occlusion`, NON MERGE.**

- [x] Nascondere i lati del perimetro dietro il volume dell'edificio (torri, sezioni, case, civici, anche in cutaway).
- [x] Perimetro dei civici al livello corrente (chiesa L1, taverna L1–L2), non al footprint L3.
- [ ] Facoltativo: allineare anche l'area cliccabile dei civici al footprint del livello corrente.
- [ ] Occlusione da parte di altri edifici davanti a quello selezionato (oggi il contorno resta sopra di essi).

## RC-01…RC-07 — Hub, dashboard e remote control multi-campagna (13/11/2026)

**DECISO COME PRODOTTO, NON IMPLEMENTATO.** Specifica [REMOTE-CONTROL-SCOPE](../REMOTE-CONTROL-SCOPE.md); decisione D-RC-261113. Dipendenza MP-07, backend server autorevole e World/Feudal M4.

- [ ] **RC-01:** homepage che unisce lobby delle partite disponibili e campagne del giocatore con navigazione multi-server.
- [ ] **RC-02:** KPI di ogni insediamento / campagna con fonte autorevole, stato e tempi di aggiornamento.
- [ ] **RC-03:** controllo remoto da browser (poi Android/iOS) di economia, fisco, lavoro/Job Manager, priorità e programmazione cantieri già localizzati, militare strategico/spedizioni, diplomazia, messaggi, tributi e carovane; comandi lato server e autorizzazioni. **Esclusi** piazzamento geometrico degli edifici, progettazione spaziale delle fortificazioni e controllo tattico diretto (solo Builder/3D); catalogo granulare dei comandi ancora aperto.
- [ ] **RC-04:** integrare posta, report e routine dalla branch `messages` dopo analisi delle 29 commit avanti / 317 indietro rispetto a `main`; preservare ETA simulati e non duplicare la diplomazia.
- [ ] **RC-05:** unificare diplomazia, spedizioni militari, tributi/convogli e mappa regionale con World/Feudal e permessi.
- [ ] **RC-06:** web responsive e API condivise; app Android/iOS solo in una fase successiva.
- [ ] **RC-07:** QA sicurezza (cross-campaign, permessi sudditi, comandi duplicati/concorrenti), freschezza KPI, offline e tempi di recapito.

**DECISO:** confine gestione remota vs Builder/3D (D-RC-BOUNDARY-261113), doppia temporalità (D-RC-TIME-261113) e preparazione ordini durante pausa regionale con esecuzione solo alla ripresa (D-RC-PAUSE-261113). **APERTO:** permessi, catalogo comandi, durata tick, politica/limiti di coda, modalità offline e filtri dei dati pubblici.


## MP-07 — Profilo globale, partecipazioni multi-server e isolamento dello stato (design 13/11/2026)

**DECISO / DA IMPLEMENTARE:** un account può partecipare simultaneamente a più campagne. Separare identità/autenticazione globale, record di partecipazione `user_id + campaign_id` e progressi/feudi isolati per campagna. Lobby: elenco campagne aperte e già partecipate. Nessun trasferimento fra server di risorse, edifici, armate o progresso. [Specifica](../MULTIPLAYER-SERVER-SCOPE.md#4a-separazione-account--campagna--feudo--decisione-13112026), [decisione](DECISIONS.md#d-mp-account-261113--profilo-globale-e-partecipazioni-multi-campagna-13112026).

- [ ] Definire `campaign_id`, `membership_id`/partecipazione, `settlement_id`/`territory_id`, permessi e isolamento dei salvataggi.
- [ ] Migrare schema cloud corrente: `src/settlement-app-persistence.js` salva con conflitto `user_id,world_cell_x,world_cell_y`, coordinate 0,0 e nessun `campaign_id`.
- [ ] Separare araldica/titoli/relazioni della campagna da impostazioni e identità di account; definire nickname e storico.
- [ ] Testare isolamento cross-campaign, accesso autorizzato, doppia iscrizione, cambio campagna, salvataggi legacy e sicurezza delle query.
- [ ] Decidere numero massimo di campagne contemporanee, identità di personaggio, profilo pubblico e regole per account/abbandono.


## CAM-ROT-01 — Rotazione libera della camera (13/11/2026)

- **FATTO SU BRANCH** `feature/free-camera-rotation`: rotazione a qualsiasi angolo con Shift + tasto centrale, scatti di 15° con Ctrl; pan invariato su tasto centrale/destro; Q/E a 90°.
- **APERTO — fluidità:** durante il trascinamento ogni angolo ricostruisce scena statica e mesh (~150 ms, ~6 fps). Possibili vie: ombreggiatura delle facce in shader invece che nei colori dei vertici, cache statica non invalidata finché si trascina, scena 2D semplificata durante il drag.
- **APERTO — revisione viste discrete:** controllare a angoli intermedi le scelte che oggi presuppongono quarti di giro (facce aperte dei cutaway, lato dei costruttori, anteprima d'assedio che cerca il quarto migliore).

## MP-01…MP-06 — Multiplayer, lobby e colonizzazione feudale (design 13/11/2026)

**STATO: SPECIFICA / DA IMPLEMENTARE.** [Contratto dettagliato e distinzioni deciso/proposto/aperto](../MULTIPLAYER-SERVER-SCOPE.md), decisione [D-MP-261113](DECISIONS.md#d-mp-261113--ingresso-multiplayer-e-colonizzazione-feudale-13112026). Dipendenza World/Feudal (M4); nessuna lobby o sostituzione bot implementata.

- [ ] **MP-01:** capienze indicative 20–100, minimo effettivo di avvio, ciclo di server, ingresso durante la campagna, dati pubblici in lobby.
- [ ] **MP-02:** separare territori rivendicati da villaggi fondati; slot umani distinti da bot e terre non colonizzate, mantenendo una sola sovranità per territorio.
- [ ] **MP-03:** ingresso solo su posizione idonea, con priorità alle terre libere; proprietario può aprire un possedimento alla nuova fondazione umana **come suddito** invece dello sviluppo automatico. Niente takeover di bot né eredità dei loro progressi.
- [ ] **MP-04:** definire mastio come eventuale blocco, spazio edificabile, permessi e diritti dei sudditi, integrazione con imposte/tributi, revoca, sconfitta e nuove iscrizioni.
- [ ] **MP-05:** multiplayer ×1, calibrazione calendario/durata campagne, disponibilità regionale e partecipazione su più server (quest'ultima **proposta**, non decisa).
- [ ] **MP-06:** solo in fase implementativa, QA su capienza, idoneità dello spawn, permessi, persistenza, non sovrapposizione e assenza di trasferimento dati dai bot.


## 2026-11-13 - Preparazione merge PR #206

Preparazione merge PR #206: main aggiornato riconciliato mantenendo moduli e documenti di entrambi i branch. Catalogo Wiki rigenerato. Gilda riferita agli artigiani L2; dazio botteghe e relativo malcontento addebitati a L2 anziche L3, con regressione riprodotta prima del fix. Fondazione: cinque scenari superati isolatamente con Node 22, ma timing intermittente oltre 100 ms nella suite anche su Node 22; verifica Actions ancora necessaria. Nessuna soglia allentata. Suite completa e Actions da completare prima del merge. Nessuna nuova funzione demografica, giudiziaria o archetipo edilizio.

## 2026-11-13 - Verifica CI PR #206

Corretta asserzione livestock obsoleta dopo SOC-CLASS-02. Test comportamentali su selettore agricolo reale, riserve cave, esclusione allevatori e conservazione della vocazione su 400 case migrate superati. Suite completa e CI da completare prima del merge. Nessuna modifica runtime o bilanciamento; ROADMAP e DECISIONS invariate. Demografia, 12 archetipi e funzioni giudiziarie fuori scope.

## 2026-11-12 — SOC-CLASS-02 · Nuove classi sociali L1–L4

**IMPLEMENTATO SU BRANCH PR #206, NON MERGE.** [Contratto](../CIVIL-CLASS-MIGRATION.md), decisione D-SOC-CLASS-261112.

- [x] Ceti nuovi e conversione una tantum di residenti, economie e salvataggi local/cloud, con identità, numeri e monete conservati.
- [x] Fusione del lavoro agricolo/estrattivo L1, vecchie botteghe L3 → artigiani L2, mercanti/scrivani/magistrati/amministratori L3 come ruoli e routine; proprietà private L4.
- [x] Lealtà L4 come dato distinto da felicità L1–L3; nessun trigger militare.
- [x] Regressione dedicata e prima bonifica fixture legacy; CI da validare.
- [ ] Famiglie migranti reali, soddisfazione per ceto e L4 lealtà attiva.
- [ ] Cambio di proprietario/ceto come ricostruzione completa del template con trasferimento/sostituzione abitanti.
- [ ] Template 12 combinazioni, richiesta e densità lotti D1–D3, UI L2 artigiani e lavoro effettivo L3.
- [ ] Approvazione partizione monetaria 25%/75% e collaudi browser, salvataggi reali, CI verde.


## 2026-11-12 — CIV-EVT-01 · Effetti sociali degli eventi

**SKELETON PREVIEW SULLA BRANCH DELLA PR #206; NESSUN TICK ATTIVO.** Contratto: [CIVIC-EVENT-EFFECTS-SKELETON](../CIVIC-EVENT-EFFECTS-SKELETON.md).

- [x] Catalogo iniziale di otto eventi che riusa allestimenti `feast/joust/tourney/circus/theatre`, senza duplicarne il motore.
- [x] Modificatori diversi di felicità L1–L3 e lealtà L4; influenza temporanea sul prestigio e proiezione non invasiva delle heatmap.
- [x] QA dedicata scritta e agganciata alla suite urbana (esito Node/CI da verificare).
- [ ] Adattare la UI degli eventi per distinguere gli allestimenti `feast` con `civicKind` e registrare partecipanti reali.
- [ ] Collegare costi alla fonte economica canonica, felicità/lealtà alla popolazione per insediamento, e la durata al calendario.
- [ ] Implementare immigrazione ed emigrazione L2–L3; L1 servi senza emigrazione, L4 lealtà senza ribellioni armate.
- [ ] Bilanciare costi, modificatori, frequenza, raggio, prerequisiti; verificare QA Node, browser e CI.


## 2026-11-12 — URB-HEAT-01 · Urbanistica a quattro heatmap

**FASE 0 — SOLO SKELETON SU BRANCH, NON MERGE.** Contratto: [URBAN-HEATMAP-SKELETON](../URBAN-HEATMAP-SKELETON.md); decisione [D-URB-HEAT-261112](DECISIONS.md).

- [x] API indipendente dal Builder con griglia deterministica: domanda L1–L4, prestigio, sicurezza e criminalità (7 canali, 4 sistemi).
- [x] Sorgenti locali positive/negative, aree protette poligonali, interpolazione e lettura del lotto senza modificarlo.
- [x] QA del modulo scritta e agganciata a `qa/urban-regression.cjs`; **PASS/FAIL da verificare in CI**.
- [ ] Adapter da strutture, posti di lavoro e percorsi, mura/accessi, guardie e fonte autorevole Crime.
- [ ] Domanda effettiva dei quattro ceti calcolata da famiglie in cerca e disponibilità abitativa.
- [ ] D1–D3 sul lotto con capienza, multi-edificio/sopraelevazione e soglie anti-oscillazione.
- [ ] Prestigio dell'edificio e ricostruzione completa del template al cambio ceto/proprietario.
- [ ] Migrazione dei ceti L1–L4, L3+ e dei sistemi lavoro/economia/popolanI/salvataggi.
- [ ] Quattro overlay debug nel Builder e regressioni browser/salvataggio.


## 2026-11-13 — GILDA-01 · La Gilda: produttività delle botteghe L3

**SPECIFICA APPROVATA. FASE 1 IMPLEMENTATA SU BRANCH `feature/gilda-fase1`, NON MERGE; fase 2 aperta (richiede SCOL-01 fase 3).** La fase 1 comprende il modulo `src/settlement-guild.js` (`ConquerGuild`), il bonus in `ConquerCommerce.daily`, la Gilda unica per villaggio, la scheda Gilda e la riga nel Profilo; dettagli in [STATUS](STATUS.md). Intervista con il product owner del 11–13/11/2026 (sessione «Gilda»). Decisione [D-GILDA-261113](DECISIONS.md). Base verificata: `main` e93b22b5. La Gilda **assorbe la Casa delle Corporazioni**: nessun edificio separato. Usa le ricette di [ECO-FIL-01](BACKLOG.md) e il contratto dei ruoli istruiti [D-SCOL-261112](DECISIONS.md); non tocca imposte né decreti di [FISCO-01](BACKLOG.md).

**Stato live su `main` (verificato nel codice)**
- `guild` è un civico legato a un pozzo (`WELL_CIVIC_TYPES` in `settlement-civic-annexes.js`, uno per tipo e per pozzo entro 9U), livelli L1–L3, costo 180 oro · 110 pietra · 120 legno, 6 giorni di cantiere (`settlement-core.js`). Modelli, cantiere, crollo, incendio (L1–L2 a graticcio) e cutaway esistono. Il cutaway (`settlement-civic3d.js`, `INTERIOR.guild1–3`) ha 2/2/3 scrittoi, banco, casse e pezze di stoffa.
- **Nessun effetto di gioco.** Le botteghe L3 (`settlement-commerce.js`) producono `SHOP_OUTPUT_PER_DAY = 1` nei giorni feriali e vendono il sabato ai borsellini delle famiglie; gli incassi vanno a `wallet.L3`.

**1. Ruolo**
- **Solo produttività.** La Gilda non fissa prezzi né qualità, non crea monopoli o quote di mestiere, non gestisce apprendisti: queste voci sono escluse.
- **Una sola Gilda per villaggio.** Il Builder rifiuta una seconda Gilda. Nei salvataggi che ne hanno più di una conta solo quella di livello più alto (a pari livello la più antica, id minore); le altre restano edifici senza effetto.
- **Raggio: tutto il villaggio.** Il bonus vale per ogni bottega L3 completata, senza distanza dal pozzo della Gilda.

**2. Bonus per livello**
| Livello Gilda | Bonus massimo | Posti funzionari |
| --- | --- | --- |
| L1 | +25% | 1 |
| L2 | +50% | 2 |
| L3 | +100% | 3 |
- **Bonus effettivo = bonus massimo × resa funzionari**, con resa = `ConquerEducated.coverage('guild.official').yield` (`minYield` 0). Esempio: Gilda L3 con 2 funzionari su 3 → +67%; senza funzionari → nessun bonus.
- **Il bonus moltiplica produzione e consumo di materie** (ricette ECO-FIL-01): una bottega produce `1 × (1 + bonus)` unità al giorno feriale e consuma la ricetta in proporzione. Senza materie non produce di più; con scorta parziale produce in proporzione. Le frazioni si accumulano come oggi le scorte di bottega.
- **Botteghe interessate:** fabbro, orafo, vasaio, tessitore, sarto, pellettiere, casaro, affumicatore, falegname (le botteghe L3 di ECO-FIL-01). **Escluse:** officina del castello (è del signore) e birraio della taverna (servizio, non bottega).
- Più offerta abbassa i prezzi con il ritardo di una settimana già nel mercato (`recordMarketWeek`): è un effetto voluto, non compensato.

**3. Funzionari della Gilda (ruolo istruito)**
- Descrittore registrato nel contratto D-SCOL-261112: `{id:'guild.official', branch:'lay', label:'Funzionario della Gilda', owner:'GILDA-01', seats: livello della Gilda attiva (0 senza Gilda completata), minYield:0, payer:'guild'}`.
- Salario standard del contratto: mensile, 2 × `wage.L3` × `wageMul` (cursore dei laici di SCOL-01).
- **`payer:'guild'` è un pagatore nuovo** (modifica a D-SCOL-261112, come `church` per CHIESA-01): addebita la Cassa della Gilda (§4).

**4. Cassa e quota sulle vendite**
- **Cassa della Gilda:** un solo numero, `State.economy.guild.gold`, trattato come un borsellino in più. Nessun libro contabile, prezzo o felicità propri: **non è un secondo ledger**. Il signore non la tocca.
- **Quota sulle vendite delle botteghe L3**, trattenuta il sabato su ogni vendita di Beni L3 e armi delle botteghe, **dopo** tassa sulle vendite e dazio di FISCO-01, su ciò che resta all'artigiano, e versata nella Cassa. Le vendite di servizi e dell'officina del castello non pagano quota.
- **Pareggio automatico:** a inizio mese l'aliquota si ricalcola come `(salari dei funzionari del mese − saldo della Cassa) / vendite delle botteghe del mese precedente`, tra 0 e un **tetto del 15%**. Senza vendite nel mese precedente (Gilda appena aperta) vale il tetto. Il giocatore non ha un cursore.
- **Pagamento a fine mese:** la Cassa paga quanti funzionari può, per intero. Gli altri non sono pagati e **per quel mese non coprono il ruolo** (stessa regola dei chierici di CHIESA-01): la resa, e quindi il bonus, scende. Il resto della Cassa passa al mese dopo e riduce l'aliquota successiva.
- La quota è una contribuzione privata della corporazione, **non un'imposta**: l'Erario non la regola e non entra nell'efficienza di riscossione. Nessun effetto proprio sulla felicità L3.

**5. Stanze e annessi**
- **Nessun annesso e nessun modello nuovo.** Le stanze esistenti del cutaway ricevono un nome per livello: banco dei funzionari (L1), archivio dei marchi (L2), sala dei maestri (L3). Gli scrittoi del cutaway (2/2/3) mostrano i funzionari coperti. L'effetto dipende solo dal livello.

**6. Legame con Municipio ed Erario**
- **Nessun legame.** Nessun decreto nuovo, nessuna esenzione, imposte invariate. L'Erario mostra la quota della Gilda in sola lettura accanto al dazio, per chiarezza.

**7. Interfaccia**
- Scheda **«Gilda»** nell'ispettore: livello, bonus massimo ed effettivo, funzionari coperti/posti, aliquota del mese e sua causa, Cassa, vendite e quota del mese, botteghe ferme «senza materie».
- Riga «Gilda: bonus · funzionari» nel Profilo › Generale. Avviso nel Centro di controllo quando un funzionario non è pagato o il ruolo è scoperto (avviso «scoperto» già previsto da SCOL-01).

**8. Persistenza** (dentro `State.economy`, già salvato in locale e su cloud)
- Blocco `guild`: `gold`, `rate` con la causa, `month` (vendite, quota incassata, salari pagati e non pagati, azzerati a ogni mese) e `lastMonth`.
- **Migrazione lazy** in `state()`: il blocco nasce con `gold 0` e `rate 0` se manca. `economy.version` non cambia, quindi nessun reset.

**Regole transitorie**
- Finché SCOL-01 fase 3 non porta `registerRole`/`coverage`, la resa vale 1 con Gilda completata e la quota resta a 0 (nessun salario da pagare), come per esattori (FISCO-01) e culto (CHIESA-01).
- Finché ECO-FIL-01 fase 2 non introduce il consumo di materie, il bonus moltiplica solo la produzione.

**Dipendenze:** SCOL-01 fase 3 (registro dei ruoli, `coverage`, salari) con l'estensione `payer:'guild'`; ECO-FIL-01 fase 2 (ricette e consumo); FISCO-01 fase B per l'ordine di trattenuta dopo il dazio.

**Valori provvisori da bilanciare:** bonus +25/+50/+100%, posti 1/2/3, tetto della quota 15%.

**Fasi di implementazione proposte (una PR ciascuna, solo dopo conferma):**
1. Gilda attiva unica (regola di collocamento e scelta nei salvataggi), bonus per livello in `ConquerCommerce.daily` con resa transitoria 1, scheda Gilda e riga nel Profilo. Regressione dedicata `qa/guild-regression.cjs`. **Fatta su branch `feature/gilda-fase1`** (il nome della stanza per livello compare già nell'intestazione della scheda).
2. Ruolo `guild.official` con `payer:'guild'`, blocco `guild`, Cassa, quota del sabato in `sellGoods` dopo il dazio, pareggio mensile, pagamento e mancanze, avvisi, riga in sola lettura nell'Erario, nomi delle stanze nel cutaway. Richiede SCOL-01 fase 3.

**Fuori da questa specifica:** monopoli, quote di mestiere, qualità e prezzi fissati dalla Gilda, apprendisti e promozioni, annessi (Magazzino, Scuola d'arte), esenzioni o privilegi per decreto, effetti sulle botteghe dell'officina del castello.

## 2026-11-13 — SCRIPT-01 · Scriptorium: la scuola degli Scolarizzati

**SPECIFICA APPROVATA, NESSUN CODICE.** Intervista con il product owner del 13/11/2026 (sessione «Scriptorium»). Decisione [D-SCRIPT-261113](DECISIONS.md). Base verificata: `main` e93b22b5 (SCOL-01 fase 1 #208, CHIESA-01 fase 1 #205, ARTE grafica #195).

**Confine.** Lo Scriptorium è **la scuola degli Scolarizzati** e non ridefinisce la classe. Da [SCOL-01](#2026-11-12--scol-01--scolarizzati-sottoclasse-istruita-di-l3l4) restano invariati: selettore Laico/Clericale, 4 allievi, corso di 1 anno, retta 20 oro, iscrizione automatica di lavoratori L3 poi L4, perdita degli allievi se lo Scriptorium cade. Da [CHIESA-01](#2026-11-12--chiesa-01--la-chiesa-come-entità-autonoma) restano invariati: in modo Clericale la retta la paga la Cassa, il ruolo `church.scriptoriumMaster` e il Monastero come seconda origine dei chierici. Questa specifica aggiunge solo quanto segue.

**Stato live su `main`:** l'annesso `scriptorium` (Chiesa L2, 2,5×2U, uno per chiesa) ha il modello Blender esterno (`a_scriptorium` in `tools/blender/build_civic.py`), nessun effetto, nessun interno in sezione. `ConquerEducated` (#208) gestisce dati, tetto e ingaggio; corsi e ruoli sono le fasi 2–3 di SCOL-01, non ancora implementate.

**1. Maestro**
- Ogni Scriptorium ha **1 posto da maestro** del ramo del suo selettore:
  - modo Clericale: `church.scriptoriumMaster` (già in D-CHIESA-261112, `payer:'church'`);
  - modo Laico, **nuovo ruolo** `scriptorium.master`: `{branch:'lay', owner:'scriptorium', seats: 1 per Scriptorium Laico completato, minYield: 0, payer:'castle'}`.
- **Senza maestro lo Scriptorium si ferma:** non iscrive nuovi allievi e gli allievi in corso restano sospesi. Il giorno di fine del corso si sposta in avanti di un giorno per ogni giorno senza maestro; nessun allievo si perde e nessuna retta torna. Con il maestro il corso riprende da dove era.
- Il maestro è un ruolo come gli altri: si assegna dalla scheda «L3 · Istruiti» e ha salario mensile secondo SCOL-01 §5.

**2. Il primo chierico: ingaggio con scelta del ramo** (modifica a D-SCOL-261112 §6)
- Il pulsante «Ingaggia scolarizzato» chiede il **ramo**:
  - laico: invariato, 40 oro dal castello, arrivo in 14 giorni;
  - **chierico**: mandato dal vescovo, **60 oro** dal castello, arrivo in 14 giorni.
- Stessa regola dei posti: all'arrivo serve un posto libero nel tetto, altrimenti l'oro torna al castello. Senza questa origine uno Scriptorium Clericale non potrebbe mai partire senza Monastero.

**3. Prestigio**
- **+1 Prestigio per ogni Scriptorium completato e in piedi**, di qualunque modo, anche fermo senza maestro. Si somma in `ConquerSiege.prestige()` con una voce `scriptorium` in `by`, leggendo gli annessi civici (stesso filtro dell'orto di corte: completato, in piedi, chiesa madre viva). Oggi nessun sistema legge il Prestigio: il punto vale quando lo leggerà qualcuno.

**4. Codici miniati (opere ARTE)**
- Nuovo archetipo ARTE **«codice miniato»**: un libro aperto su leggio, con forma fissa e colori scelti alla commissione (D-ART-COLORS-261109). Si colloca negli slot delle stanze come le altre opere ed è un bene unico e persistente (ART-251105-01…05).
- **Solo in uno Scriptorium Clericale con il maestro presente.** Lo realizza il maestro chierico: non servono artisti ARTE.
- Commissione: oro dal castello e tempo di lavoro. Valori provvisori: **80 oro, 60 giorni**. Uno per volta per Scriptorium.
- **La scuola continua** mentre il maestro lavora al codice.
- Se il maestro manca, il lavoro si sospende come il corso. Se lo Scriptorium cade o passa a Laico, la commissione si annulla e l'oro non torna.

**5. Interno in sezione (ultima fase)**
- Cutaway dello Scriptorium come quelli di Chiesa, Locanda, Municipio e Gilda (tabella `INTERIOR` di `settlement-civic3d.js`, `cutawayActive`):
  - arredi: scrittoi, leggii, scaffali di codici, camino;
  - figure: il maestro, se presente, e gli allievi in corso (fino a 4);
  - il codice in lavorazione sul leggio quando c'è una commissione.
- Lo stato si legge a colpo d'occhio: scuola attiva, ferma senza maestro, vuota.
- Arredi e archetipo «codice miniato» entrano nell'Asset Lab con audit e baseline nella stessa PR (AGENTS.md).

**6. Interfaccia**
- Ispettore dello Scriptorium (si aggiunge a quanto previsto da SCOL-01 §9): stato del maestro (presente / scoperto: «scuola ferma»), giorni di sospensione accumulati, codice in lavorazione e giorni mancanti.
- Scheda Istruiti: scelta del ramo nell'ingaggio, con il costo di ciascuno.

**Fuori da questa specifica**
- **Scrivani della diplomazia:** il ruolo resta senza proprietario fino a una sessione Diplomazia.
- Copie e libri come merce L3, pergamena e filiera delle pelli.
- Felicità o altri effetti culturali dello Scriptorium.
- Codici realizzati dai monaci del Monastero o da artisti laici.

**Dipendenze:** SCOL-01 fase 2 (corsi) e fase 3 (registro dei ruoli, scheda Istruiti); CHIESA-01 fase 2 (Cassa che paga il maestro chierico e le rette clericali); ARTE ART-251105-03 (interfaccia di commissione in gioco) per i codici miniati.

**Valori provvisori da bilanciare:** ingaggio del chierico 60 oro; codice miniato 80 oro e 60 giorni; +1 Prestigio.

**Fasi di implementazione proposte (una PR ciascuna, solo dopo conferma):**
1. Maestro: ruolo `scriptorium.master`, sospensione dei corsi senza maestro, avviso nell'ispettore. Insieme a SCOL-01 fase 2–3 o subito dopo.
2. Ingaggio con scelta del ramo (chierico 60 oro), nel motore `ConquerEducated`.
3. Prestigio +1 per Scriptorium.
4. Codici miniati: archetipo ARTE, commissione nello Scriptorium Clericale, Lab e audit. Dopo ART-251105-03.
5. Interno in sezione con arredi e figure, Lab e audit.

## 2026-11-12 — SCOL-01 · Scolarizzati, sottoclasse istruita di L3/L4

**SPECIFICA APPROVATA. FASE 1 IMPLEMENTATA SU BRANCH `feature/scol-01-fase1`, NON MERGE; fasi 2–4 aperte.** La fase 1 comprende `src/settlement-educated.js` (`ConquerEducated`): contatori, tetto, eccedenza senza alloggio, ingaggio, salvataggio, sotto-righe nei pannelli e scheda «L3 · Istruiti». Dettagli e prove in [STATUS](STATUS.md). Intervista con il product owner del 12/11/2026 (sessione dedicata, nata dalla sessione Gilda). Contratto per le altre sessioni: [D-SCOL-261112](DECISIONS.md). Base verificata: `main` 431af30d. Gilda, Scriptorium, FISCO-01 (esattori, giudici), CRIME (tribunale), ARTE (artisti), diplomazia (scrivani) e la futura sessione Chiesa (chierici) **non definiscono la classe**: registrano i loro ruoli in questo contratto.

**Stato live su `main` (verificato nel codice)**
- La classe sociale coincide con il livello della casa: `ConquerEconomy.population()` somma `livello × 3` abitanti per casa completata e non viene salvato. Non esistono cittadini individuali né promozioni automatiche; si cambia classe solo con l'upgrade manuale della casa.
- I lavoratori disponibili sono `floor(L2/3)`, `floor(L3/3)` e `L4` (`laborAllocation`). Oggi solo `KIND.workshop` consuma lavoratori L3; botteghe e servizi L3 sono legati alla casa.
- Borsellini `wallet.L1–L4`, felicità per classe (mossa solo dal cibo, dalle razioni e dall'infermeria), `wage = {L1:1, L2:2, L3:3}` al mese, ricalcolato ogni anno con il benessere. Il ciclo `monthly` non paga mai salari a classi > 2.
- Unico precedente di sottoclasse: i **soldati** (`State.siege.soldiers`), un contatore sottratto ai lavoratori L1, pagato nel `wallet.L1`, senza un secondo ledger.
- Nessuna immigrazione: la popolazione cresce solo con le case L1 automatiche (`processVillageGrowth`).
- Lo Scriptorium è un annesso della Chiesa L2 senza effetti (`settlement-civic-annexes.js`). I gestori di Chiesa e Locanda (`SERVICE_KINDS`, `assignService`) si assegnano solo nei test; non hanno reddito né effetti. Giudici e cancelliere del tribunale sono figure decorative (`ConquerCourtPeople`).

**1. Definizione**
- Gli **Scolarizzati** sono abitanti istruiti delle case L3 e L4, rappresentati da **contatori** come i soldati, non da una quinta classe. Usano il borsellino e la felicità della classe della loro casa: **nessun secondo ledger**.
- **Due rami:** **laici** e **chierici**. Il ramo si cambia solo con un nuovo corso nello Scriptorium del ramo opposto.
- **Tetto:** `posti = floor(abitanti L3 / 3) + floor(abitanti L4 / 3)`, cioè 3 posti per casa L3 (9 abitanti) e 4 per casa L4 (12 abitanti). Scolarizzati e allievi in corso insieme non superano il tetto. Ogni scolarizzato appartiene a L3 o a L4: le nuove entrate occupano prima i posti L3, poi quelli L4.
- Uno scolarizzato **con un ruolo** esce dai lavoratori della sua classe (come i soldati da L1). Uno **senza ruolo** lavora come un L3 comune.

**2. Origini**
| Origine | Regola | Valori provvisori |
| --- | --- | --- |
| **Scriptorium** | Ogni Scriptorium ha un **selettore Laico / Clericale** e forma solo il ramo scelto, mai i due insieme. Il selettore si cambia dopo la costruzione: vale dalle iscrizioni successive, e gli allievi in corso finiscono nel ramo vecchio. **Iscrizione automatica**: quando ci sono posti liberi nel corso e nel tetto, iscrive un lavoratore L3 (poi L4) se il borsellino della sua classe può pagare la retta; senza fondi non iscrive. L'allievo non lavora per tutta la durata del corso. Più Scriptorium per villaggio sono ammessi (oggi è un annesso per chiesa). | 4 allievi per Scriptorium, corso di **1 anno di gioco**, retta 20 oro per allievo |
| **Immigrazione** (mercato del lavoro, §5) | Controllo mensile; arrivano solo laici. Condizioni: felicità L3 ≥ 60 (≥ 50 se il salario è ≥ 150%), almeno una **locanda con gestore**, posti liberi nel tetto. Arrivi = `min(posti liberi, floor(base × moltiplicatore salario))`, con base 1, o 2 se la felicità L3 è ≥ 80. | — |
| **Ingaggio del signore** | Pulsante «Ingaggia scolarizzato» nella scheda Istruiti: si pagano subito dal castello 40 oro e il laico **arriva dopo 2 settimane** (corriere). All'arrivo serve un posto libero, altrimenti l'oro torna al castello. Più ingaggi possono essere in viaggio insieme. | 40 oro, 14 giorni |
- Le nuove partite e i vecchi salvataggi partono con **0 scolarizzati**.

**3. Ruoli**
| Ruolo | Ramo | Proprietario (posti, effetti) | Chi paga |
| --- | --- | --- | --- |
| Chierico: gestore della Chiesa (`SERVICE_KINDS.church`) ed eventuale personale dello Scriptorium | chierici | Sessione **Chiesa** (da aprire), Scriptorium | La Chiesa. Finché la sessione Chiesa non decide, il castello paga per conto della Chiesa |
| Esattore (circa 1 ogni 40 abitanti; Municipio e Bargello) | laici | FISCO-01 (#197) | Castello |
| Giudice (tribunale del Municipio L2; bassa giustizia del Balivo) | laici | FISCO-01 / CRIME | Castello |
| Funzionario della Gilda (`guild.official`, posti 1/2/3 per livello) | laici | GILDA-01 | Cassa della Gilda, alimentata da una quota sulle vendite delle botteghe (`payer:'guild'`, D-GILDA-261113) |
| Artista | laici | ARTE (#195) | A commissione (ARTE), nessun salario mensile |
| Scrivano della diplomazia | laici | Diplomazia (cavalieri, corrieri), da assegnare | Castello |
- Il **gestore della Locanda resta un L3 comune**, non uno scolarizzato.
- Le sessioni proprietarie fissano il numero di posti e l'effetto del ruolo. Questa specifica fissa solo la classe, i rami, l'allocazione, i salari e la regola delle mancanze.

**4. Allocazione e mancanze**
- Nuova scheda **«L3 · Istruiti»** nel Job Manager, accanto a L1 e L2, con due liste (laici, chierici). Ogni ruolo ha priorità, minimo e AUTO, con lo stesso contratto di `l1Jobs` / `l2Jobs`: prima i minimi in ordine di priorità, poi l'eccedenza ai ruoli AUTO. Le assegnazioni si ricalcolano ogni giorno e non si salvano; si salvano solo le politiche.
- **Resa proporzionale con soglia:** ogni ruolo rende `max(resaMinima, coperti / posti)`. La resa minima la sceglie il proprietario (es. FISCO: riscossione al 30% senza esattori).
- Un ruolo con 0 coperti è **«scoperto»**: avviso nel Centro di controllo e nell'ispettore dell'edificio.

**5. Salari e mercato del lavoro**
- Salario mensile di default = **2 × `wage.L3`** (oggi 6 oro), versato al borsellino della classe dello scolarizzato (L3 o L4). Lo paga chi impiega (tabella §3). Chi non ha un ruolo non riceve salario.
- **Cursore del salario dei laici** nella scheda Istruiti, dal **50% al 200%** del default. Il salario dei chierici lo deciderà la sessione Chiesa (fino ad allora resta al 100%).
- Il cursore agisce sulla regola mensile dell'immigrazione (§2) e sulle partenze:
  - con un moltiplicatore **< 0,8** se ne va 1 laico al mese, anche se ha un ruolo (prima quelli senza ruolo);
  - con la felicità L3 **< 40** se ne va 1 laico in più.
- «Cervelli attratti da altri stati» e «emigrati verso altri stati» sono un **aggancio per la diplomazia**: in questa fase non si simulano regni stranieri.

**6. Felicità**
- Nessun bisogno nuovo di merci.
- **Disoccupazione istruita**, controllata il sabato: se più del 25% degli scolarizzati è senza ruolo, la felicità L3 perde 0,5. Se tutti hanno un ruolo, guadagna 0,2.

**7. Perdita delle case**
- Se il tetto scende (incendio, demolizione o retrocessione di case L3/L4), l'eccedenza diventa **«senza alloggio»** per 4 settimane, senza ruolo né salario. Se nel frattempo si libera un posto rientra, altrimenti emigra: prima i laici senza ruolo, poi gli altri.
- Gli allievi in corso non si perdono per mancanza di case. Se si perde lo Scriptorium, si perdono i suoi allievi, e le rette non vengono restituite.

**8. Persistenza** (dentro `State.economy`, già salvato in locale e su cloud)
- Blocco `educated`:
  - `lay` e `clergy`, ciascuno come `{L3, L4}`;
  - `homeless` (eccedenza con il giorno di inizio);
  - `courses[scriptoriumId] = {mode, students:[{cls, branch, endDay}]}`;
  - `hires` (ingaggi in viaggio, con giorno di arrivo e oro pagato);
  - `wageMul`;
  - `roles` (ordine e impostazioni come `l1Jobs`);
  - ultimo controllo mensile.
- **Migrazione lazy** in `state()`: il blocco nasce a zero se manca. `economy.version` non cambia, quindi nessun reset.

**9. Interfaccia**
- Sotto-riga «di cui scolarizzati N (laici / chierici, con ruolo / liberi / in formazione / senza alloggio)» sotto L3 e L4: nel Profilo (Generale, Persone, Job Manager), nel tooltip della popolazione della shell e nella serie settimanale `panelHistory`.
- Ispettore dello Scriptorium: selettore Laico/Clericale, allievi e mesi mancanti.
- Scheda Istruiti: ruoli, coperti/posti, cursore del salario, ingaggio, arrivi e partenze del mese.

**Dipendenze introdotte:** l'immigrazione richiede l'**assegnazione automatica dei gestori** di Chiesa e Locanda (oggi solo nei test). Il gestore della Chiesa diventa un chierico, quello della Locanda resta un L3 comune.

**Valori provvisori da bilanciare:** corso (4 allievi, 1 anno), retta 20, ingaggio 40 oro e 14 giorni, salario 2 × `wage.L3`, intervallo del cursore 50–200%, soglie di felicità 40/50/60/80, ±0,5/0,2 di felicità, 4 settimane senza alloggio.

**Fasi di implementazione proposte (una PR ciascuna, solo dopo conferma):**
1. Modello dati, tetto, salvataggio e migrazione, eccedenza senza alloggio, sotto-righe nei pannelli, ingaggio. **Fatta su branch `feature/scol-01-fase1`.**
2. Scriptorium: selettore, corsi, retta e iscrizione automatica.
3. Registro dei ruoli, scheda Istruiti (priorità, minimo, AUTO), resa e avvisi, salari, felicità. Primo ruolo: gestore della Chiesa, con assegnazione automatica dei gestori di Chiesa e Locanda.
4. Mercato del lavoro: immigrazione ed emigrazione mensili e cursore del salario.
I ruoli di Gilda, FISCO, CRIME, ARTE e diplomazia entrano con le PR delle rispettive sessioni.

**Fuori da questa specifica:** la Chiesa come entità autonoma (tesoro, offerte, decima ecclesiastica, gerarchia, salario dei chierici), che va in una sessione dedicata; i regni stranieri che attirano o cedono scolarizzati; merci come pergamena o libri; specializzazioni oltre i due rami; promozione delle case per istruzione.

## 2026-11-10 — FISCO-01 · Municipio, Erario, Bargello e Palazzo del Balivo

Specifica di progetto concordata con l'utente il 09–10/11/2026. Ordine deciso dall'utente: **prima i modelli, poi le funzioni**. Decisione D-FISCO-261110.

- **Fase A — modelli: IMPLEMENTATO SU BRANCH `feature/bargello-balivo`, NON MERGE.** Bargello L1–L2 (casa a graticcio o in pietra con torretta d'angolo, galleria di vedetta o merli, campanella, banco degli esattori, finestra della cella) e Palazzo del Balivo L1–L2 (magazzino della decima, scala esterna coperta o in pietra con loggia) in `tools/blender/build_civic.py`; voci del Builder, collocamento (pozzo di quartiere / contado), cantiere, crollo, incendio L1, cutaway per piani (sala delle guardie ed esattoria; magazzino della decima e sala della bassa giustizia), Asset Lab e Codex. **Nessun effetto di gioco.**
  - **APERTO (fase A):** campanella del Bargello nella rete delle campane d'allarme (`ConquerAlarmBells`); figure di esattori e guardie nel cutaway; stato «cutaway» dei civici nel Lab (assente per tutti i civici); costi e tempi da bilanciare (proposta 140 oro/90 pietra/60 legno, 5 giorni; Balivo 170/120/80, 6 giorni).
- **Fase B — funzioni: IMPLEMENTATO SULLO STESSO BRANCH (12/11/2026), NON MERGE.** Nuovo modulo `src/settlement-treasury.js` (`ConquerTreasury`), scheda **ERARIO** nel Profilo, regressione `qa/treasury-regression.cjs` (18 controlli). Fatto: quattro imposte nuove con riscossione il sabato dopo il mercato; efficienza per centro, quartiere (Bargello) e contado (Balivo, raggio 30U); sala delle guardie +5%; sospensione in allarme o assedio; sette decreti; leva straordinaria che tiene all'armeria una quota fissa, scelta per seme, degli uomini adulti delle case L1/L2; il cursore `levy` è rimosso. Lo stato vive in `State.economy.treasury`, quindi si salva con l'economia.
  - **APERTO (fase B):**
    - Il pedaggio scatta solo in `ConquerCommerce.confirmArrival` sugli arrivi `external`. Oggi nessun sistema chiama quella funzione, quindi il pedaggio rende 0 finché non arrivano carovane forestiere.
    - CRIME (C-01) non è caricato nel gioco: Coprifuoco e Amnistia agiscono solo sulla felicità. L'amnistia chiama `ConquerCrime.amnesty` se esiste. Le guardie del Bargello e della sala delle guardie non alimentano ancora l'ordine pubblico.
    - Bassa giustizia del Balivo: ruolo `fisco.judge` registrato, nessun effetto finché la proposta Giustizia non è confermata.
    - Gli uomini in leva restano nei turni di lavoro L1/L2 e non entrano ancora nella riserva unica (MIL-RES-01).
    - Esattori e giudici: i ruoli si registrano con `ConquerEducated.registerRole` quando il motore Scolarizzati esiste. Fino ad allora ogni posto conta come coperto (resa 1).
    - Numeri provvisori, da bilanciare: aliquote massime, malumore (−1 a settimana all'aliquota massima), costi e durate dei decreti, tetti di Bargello (65/80%) e Balivo (60/75%), resa dei quartieri senza Bargello (×0,6) e del contado senza Balivo (×0,5).
- **Fase B — specifica (concordata):**
  - **Erario:** nuova scheda di primo livello nel Profilo, accanto a Job Manager e Trade. Un cursore per imposta con anteprima di gettito e felicità per classe. Le aliquote si impostano sempre, anche senza Municipio.
  - **Imposte:** tassa sulle vendite (esistente, globale), testatico L1–L2 settimanale, dazio sugli incassi delle botteghe L3, pedaggio su convogli e carovane in entrata, decima in natura su campi e produttori L4. Ognuna toglie felicità solo alla classe che la paga.
  - **Il Municipio non fa né gestisce le tasse: ne fissa l'efficienza di riscossione.** Incassato = dovuto × efficienza; il resto è evasione persa. Tetto per livello del Municipio del centro L1 60% · L2 75% · L3 85% (massimo assoluto 95%). Esattori (~40 abitanti ciascuno) dalla sala del consiglio — **personale istruito: classe, formazione e salari di esattori e giudici vengono dal contratto «Scolarizzati» (abitanti L3+ istruiti, sessione dedicata, D-… in DECISIONS), non da FISCO-01**; senza esattori 30%. Guardia cittadina +5%, felicità bassa fino a −20%, assedio o allarme sospendono la riscossione.
  - **Bargello (edificio nuovo con torretta, uno per pozzo, solo nei quartieri):** esattori e guardie cittadine del quartiere (L1 2+2, L2 4+4 e cella di sicurezza). Senza Municipio del centro non riscuote. I quartieri lontani senza Bargello rendono meno.
  - **Sala delle guardie del Municipio:** comando delle guardie cittadine (ordine pubblico e arresti per CRIME), +5% nel centro e bonus di coordinamento a tutti i Bargelli. Le guardie cittadine sono civili pagati, distinte dai soldati della Caserma (MIL-RES-01, #193).
  - **Palazzo del Balivo (a sé stante, non legato a un pozzo, nel contado):** decima su campi e produttori fuori dai quartieri, bassa giustizia rurale (le cause gravi al tribunale del Municipio), ordine sulle strade fuori città. Non è la residenza del signore.
  - **Decreti dalla sala del consiglio**, a durata e da rinnovare: Festa patronale (L1), Coprifuoco (L1), Elemosina (L1), Calmiere del pane (L2), Amnistia (L2), Bando di fiera (L3), **Leva straordinaria** (L2, o L1 in assedio/allarme): tiene mobilitata la milizia esistente (armeria → miliziano, `recruitArmory`) anche senza allarme per 2–4 settimane, 10–30% degli uomini L1/L2, entra nella riserva unica, sostituisce il cursore `levy` oggi inattivo; ripetuta entro 8 settimane pesa il doppio sulla felicità.
  - **Giustizia — PROPOSTA, da confermare:** CRIME resta l'unica fonte di criminalità/ordine/tensione (C-01, nessun secondo ledger); tribunale L2 con cursore di severità (multa, gogna, prigione, patibolo), multe nel tesoro; senza tribunale i fermati restano in cella fino a capienza.
- **Fuori scope / idee a parte:** appartamento del signore in visita nel mastio o in una torre; il Palazzo del Balivo non assorbe il Bargello.
- **Osservazioni sullo stato attuale (non corrette qui):** il cambio di livello del Municipio è gratuito e istantaneo; gli annessi (orto di corte) sono gratuiti e istantanei; i posti `watchmen`/`prisoners` sono calcolati ma nessun sistema li legge.


## 2026-11-12 — CHIESA-01 · La Chiesa come entità autonoma

**SPECIFICA APPROVATA. Fase 1 (Cassa, offerte, lasciti, dono, scheda) IMPLEMENTATA SU BRANCH `feature/chiesa-fase1`, NON MERGE; fasi 2–3 aperte.** Intervista con il product owner del 12/11/2026 (sessione «Chiesa», nata dalla sessione Scolarizzati).
- **Fase 1, cosa c'è:** modulo `src/settlement-church.js` (`ConquerChurch`) con blocco `State.economy.church` a migrazione lazy, offerte domenicali, lasciti a fine anno, dono 10/50/100 dal castello con +1 di Favore ogni 10 oro e registro delle cause. Scheda «Chiesa» nell'ispettore (classico e UI v2), riquadro «Chiesa: cassa · favore» nel Profilo › Generale. Agganci in `ConquerEconomy.tick`: domenica (offerte), fine anno (lasciti, contati nel mese che chiude), fine mese (chiusura del mese). Regressione `qa/church-regression.cjs` nel workflow Economy flows.
- **Regola transitoria:** finché SCOL-01 non porta `ConquerEducated.coverage('church.priest')`, una chiesa completata celebra con resa 1. Il Favore, per ora, si muove solo con i doni. Capienza 60/150/300 già usata per la quota di fedeli serviti delle offerte.
- **Fase 1, cosa manca (fasi 2–3):** salari dei chierici e riserva, rette clericali, Monastero, messa, prediche, carità, feste, co-finanziamento dei cantieri, avvisi nel Centro di controllo, altre cause del Favore. Decisione [D-CHIESA-261112](DECISIONS.md). Base verificata: `main` 431af30d. Completa [SCOL-01](BACKLOG.md) (contratto D-SCOL-261112, branch `docs/scolarizzati`, non ancora su `main`): definisce chi paga i chierici (`payer:'church'`) e come si fissa il loro salario. Usa la decima di FISCO-01 (branch `feature/bargello-balivo`, fase B non implementata) solo come fattore del Favore.

**Stato live su `main` (verificato nel codice)**
- `SERVICE_KINDS.church = {operatorTier:3, kind:'worship', income:'not-simulated'}` in `settlement-commerce.js`. Il gestore (`assignService`) è una casa L3 assegnata solo nei test, senza reddito né effetti.
- Annessi della Chiesa (`settlement-civic-annexes.js`): Cimitero (L1, intrinseco), Orto delle erbe e Sagrato (L1), Scriptorium e Ospizio (L2), Monastero e Chiostro (L3). Nessuno ha effetti. Livelli della chiesa L1–L3 (`CIVIC_LEVEL_TYPES`); costo 320 oro, 360 pietra, 110 legno, 18 metallo; 10 giorni di cantiere. Non risulta un limite al numero di chiese.
- Economia (`settlement-economy.js`): borsellini `wallet.L1–L4` e `castleGold`; `monthly` paga solo le classi 1–2; la felicità per classe si aggiorna nel mercato del sabato (`weekday 5`; il giorno 0 è lunedì) e la muovono solo il cibo, le razioni e l'infermeria; `annual` ricalcola `wage`.
- La stanza `chapel` del castello esiste: dà prestigio 1 nell'assedio (`settlement-siege.js`) e nessun altro effetto.

**1. L'istituzione e la Cassa**
- **Una sola istituzione «la Chiesa» per villaggio**, anche con più chiese. Ogni edificio chiesa è una parrocchia. La **sede** è la chiesa di livello più alto; a pari livello vale la più antica (id minore). Il capo della Chiesa locale è un pievano (sede L2) o un arciprete (sede L3).
- **Cassa della Chiesa:** un solo numero, `State.economy.church.gold`, trattato come un borsellino in più. Non ha libri contabili, prezzi, merci o felicità propri, quindi **non è un secondo ledger**. Il signore non può spenderla: vi agisce solo con doni, cantieri e politiche.
- Senza chiese completate la Cassa resta ferma: nessuna entrata, nessuna spesa e salari dei chierici non pagati.

**2. Entrate**
| Voce | Regola | Valori provvisori |
| --- | --- | --- |
| **Offerte** (domenica, `weekday 6`) | Per ogni classe: `abitanti serviti × quota × resa del culto × (0,5 + felicità/100)`. Si tolgono dal borsellino della classe, mai oltre il saldo. Sono servite solo le classi raggiunte da una chiesa con chierici (capienza §5). Il signore non le tocca. | quota L1 0,02 · L2 0,05 · L3 0,1 · L4 0,3 oro |
| **Lasciti** (fine anno, in `annual`) | Il 2% di `wallet.L3` e di `wallet.L4`, ciascuno solo se la felicità della classe è ≥ 50 e c'è almeno una chiesa completata. | 2%, soglia 50 |
| **Dono del signore** | Pulsante «Dona alla Chiesa» (10 / 50 / 100 oro) dal `castleGold`. Alza il Favore (§6). | +1 di Favore ogni 10 oro |
- **Decima:** l'unica è **quella del signore** (FISCO-01, in natura, riscossa dal Balivo). **La Chiesa non riscuote una decima e non ne riceve una quota.** Una decima del signore alta pesa sul Favore (§6).

**3. Spese, in ordine fisso di priorità**
1. **Salari dei chierici** (§4), sempre per primi.
2. **Rette clericali:** quando uno Scriptorium è in modo Clericale, la retta di 20 oro per allievo la paga la Cassa e non il borsellino della classe (modifica SCOL-01 §2). Senza fondi non iscrive. Lo Scriptorium in modo Laico continua a far pagare il borsellino della classe.
3. **Carità** (richiede l'Ospizio): ogni sabato spende 0,05 oro per ogni abitante L1/L2 assistito, fino alla capienza dell'Ospizio. A copertura piena dà +0,2 di felicità a settimana a L1 e L2, in proporzione all'oro speso.
4. **Feste religiose:** al massimo una all'anno, se l'eccedenza sopra la riserva è ≥ 60 oro. Costa 40 oro e dà +1 di felicità una tantum a tutte le classi. Non si somma alla Festa patronale del Municipio (FISCO-01) nella stessa settimana: vale la maggiore.
5. **Co-finanziamento dei cantieri:** quando il signore costruisce o migliora una chiesa o un suo annesso, la Cassa paga fino al 50% dell'oro del preventivo, entro l'eccedenza sopra la riserva. Il resto lo paga il castello.
- **Riserva:** carità, feste e cantieri partono solo con la Cassa sopra **6 mesi di salari dei chierici**. Salari e rette non dipendono dalla riserva.

**4. Chierici e salario**
- I chierici sono gli scolarizzati del ramo `clergy` di SCOL-01. **Li paga la Cassa: il castello smette di pagarli per conto della Chiesa.**
- **Il salario lo decide la Chiesa, una volta all'anno (`annual`), senza cursore per il giocatore.** Base 2 × `wage.L3`. Moltiplicatore 125% se la Cassa copre ≥ 12 mesi di salari, 75% se ne copre < 3, altrimenti 100%. Il moltiplicatore e la causa compaiono nella scheda Chiesa.
- **Mancanza di fondi:** ogni mese la Cassa paga quanti chierici può, per intero e in ordine di priorità dei ruoli. Gli altri restano non pagati e per quel mese **non coprono il ruolo**: la resa scende secondo la regola di SCOL-01.
- **Posti** (ruoli registrati con `payer:'church'`):
  - `church.priest`: per ogni chiesa completata L1 1 · L2 2 · L3 3 (parroco, pievano o arciprete, più i chierici);
  - `church.scriptoriumMaster`: +1 per ogni Scriptorium in modo Clericale (maestro);
  - `church.monk`: +2 per ogni Monastero (L3).
  - `minYield` 0: una chiesa senza chierici non celebra.
- **Monastero come origine dei chierici:** ogni Monastero tiene un corso fisso Clericale di 2 novizi all'anno, **senza retta**, con la stessa iscrizione automatica e lo stesso tetto dello Scriptorium. Aggiunge un'origine a D-SCOL-261112 §6: resta il motore degli scolarizzati a crearli.

**5. Messa e prediche**
- **Messa** (domenica): ogni chiesa con chierici serve una capienza di fedeli (L1 60 · L2 150 · L3 300 abitanti). La quota servita è `min(1, capienza totale / abitanti)` e vale per tutte le classi. Le classi servite guadagnano `+0,2 × resa del culto × quota servita` di felicità a settimana. Resa del culto = `coverage('church.priest').yield`.
- **Prediche**, con chierici presenti:
  - **Favore ≥ 70:** a favore del signore, +0,1 di felicità a settimana a tutte le classi e un modificatore negativo della tensione di CRIME;
  - **Favore ≤ 30:** contro il signore, −0,3 a settimana a L1 e L2 e un modificatore positivo della tensione.
- **Ordine pubblico:** resta di CRIME, unica fonte (C-01). La Chiesa registra solo un modificatore; finché CRIME non lo legge, l'effetto è solo felicità.

**6. Favore della Chiesa verso il signore**
- Un indicatore da 0 a 100, che parte da 50 e si aggiorna il sabato. Il pannello ne elenca le cause.
| Sale | Scende |
| --- | --- |
| Dono del signore: +1 ogni 10 oro | Decima del signore sopra il 10% (FISCO-01): −0,2 a settimana |
| Cappella (`chapel`) nel castello: +0,1 a settimana | Esecuzione al patibolo o alla forca: −2 per evento (quando CRIME le simula) |
| Cassa sopra la riserva: +0,1 a settimana | Ruoli dei chierici scoperti: −0,2 a settimana |
- In questa fase **niente interdetto né scomunica**: restano un aggancio per la diplomazia.

**7. Interfaccia**
- Scheda **«Chiesa»** nell'ispettore di ogni chiesa, uguale per tutte perché l'istituzione è una. Mostra: Cassa e riserva; entrate e uscite del mese per voce; Favore con le cause; posti e coperti dei chierici per ruolo; salario deciso e causa; ultima e prossima festa; pulsante «Dona alla Chiesa».
- Una riga «Chiesa: cassa · favore» nel Profilo › Generale. Avvisi nel Centro di controllo per chierici non pagati e per Favore ≤ 30.

**8. Persistenza** (dentro `State.economy`, già salvato in locale e su cloud)
- Blocco `church`:
  - `gold`, `favor`, `wageMul` con la causa;
  - `month` (entrate e uscite per voce, azzerate a ogni mese) e `lastMonth`;
  - `feast` (anno dell'ultima festa e settimana attiva);
  - `favorLog` (ultime cause, al massimo 8).
- **Migrazione lazy** in `state()`: il blocco nasce con `gold 0` e `favor 50` se manca. `economy.version` non cambia, quindi nessun reset.

**Dipendenze:** fasi 1–3 di SCOL-01 (contatori `clergy`, registro dei ruoli, `coverage`). FISCO-01 fase B per l'aliquota della decima; finché manca, il termine del Favore è inattivo. CRIME per il modificatore di tensione e per le esecuzioni. Decreto Festa patronale (FISCO-01) per la regola di non cumulo.

**Valori provvisori da bilanciare:** quote delle offerte, fattore di felicità, lasciti 2% e soglia 50, doni 10/50/100, soglie del salario 3/12 mesi e moltiplicatori 75/125%, posti 1/2/3 + 1 + 2, capienze 60/150/300, +0,2 di messa, ±0,1/−0,3 di prediche, soglie del Favore 30/70, carità 0,05 e +0,2, festa 40 oro su soglia 60 con +1, co-finanziamento 50%, riserva di 6 mesi, novizi 2 l'anno.

**Fasi di implementazione proposte (una PR ciascuna, solo dopo conferma e dopo SCOL-01 fase 3):**
1. Blocco `church`, migrazione, offerte, lasciti, dono, scheda Chiesa e riga nel Profilo.
2. Ruoli dei chierici con `payer:'church'`, posti per livello, salario dalla Cassa con regola annua e mancanze, rette clericali, corso del Monastero.
3. Messa, Favore, prediche, carità, feste e co-finanziamento dei cantieri; aggancio del modificatore CRIME.
Regressione dedicata: `qa/church-regression.cjs`.

**Fuori da questa specifica:** decima ecclesiastica o quota della decima alla Chiesa (scartate); interdetto, scomunica, vescovo e Chiesa sovraregionale (diplomazia); merci della Chiesa (cera, vino da messa, pergamena); effetti di Chiostro, Orto delle erbe, Sagrato e Cimitero; feste indette dal signore attraverso la Chiesa.

## 2026-11-10 — ECO-FIL-01 · Filiere produttive complete

**SPECIFICA APPROVATA. Fase 1 (miniera → metallo) IMPLEMENTATA SU BRANCH `feature/eco-fil-01-miniera-metallo`, NON MERGE; fasi 2–6 aperte.** Intervista con il product owner del 10/11/2026 (sessione «filiere», nata dalla sessione Gilda). Decisione [D-ECO-FIL-261110](DECISIONS.md). Base verificata: `main` 89e7a2c, non le note della mappa `CONQUER_ECONOMY_ULTIMA_REVISIONE_NOV10` (scritte su `feature/autonomous-urban-economy`). Chiude la decisione aperta «miniera stone/metal» (P0-08, ROADMAP M1) e gli errori di mappatura di `WORKSHOP_OUTPUT`. La Gilda (sessione dedicata) applica il suo +25/+50/+100% a queste ricette: il bonus moltiplica produzione **e** consumo di materie, quindi senza materie non produce di più.

**Regole generali**
- Le botteghe L3 producono 1 unità al giorno lavorativo (Lun–Ven, come oggi) e **consumano** la ricetta qui sotto. Il sabato comprano al mercato del villaggio le scorte per 5 giorni con il portafoglio L3 (stesso schema dei buffer `inputs` di `KIND`). Il magazzino del castello conta solo per la quota che il signore mette in vendita.
- **Nessuna importazione.** Se la materia manca, la bottega resta aperta ma non produce (stato visibile «senza materie»); produce in proporzione alla scorta parziale. La scelta del mestiere (`tradeResources`) usa la disponibilità reale della materia di ogni mestiere.
- **Depositi interni non vendibili**, come `cropStock`: `milkStock` (latte) e `fishStock` (pescato), separati per proprietario. Ciò che non viene lavorato entro il sabato diventa `food` al mercato, come il raccolto non macinato. Il casaro e l'affumicatore pagano il prelievo al proprietario al prezzo corrente del cibo.
- **Interfaccia:** le nuove materie del ledger sono `wool` e `hides`. Le cinque armi si mostrano come voce aggregata «Armi», con dettaglio a richiesta. I nuovi prodotti di bottega restano dentro l'aggregato «Beni L3».

**Materie prime**
| Fonte | Lavoro | Produzione per giorno lavorativo |
| --- | --- | --- |
| Miniera | 2 L2 | **1 `metal`** (fusione implicita; non più `stone`). Le miniere salvate passano al metallo; la pietra resta alla cava |
| Pecore (casa L1 `shepherd`) | pastore L1 | 0,9 `food` (come oggi) + 0,3 `wool` |
| Capre (casa L1 `goat`) | pastore L1 | 0,6 `food` + 0,3 latte + 0,1 `hides` |
| Mucche (casa L2 `cow`) | mandriano L2 (nuova riga «Mandrie» del Job Manager L2) | 0,4 `food` + 0,8 latte + 0,15 `hides` |
| Pesca (esiste su main) | pescatore L1 | 1,2 pescato in `fishStock` (oggi 1,2 `food` diretto) |
| Vigneto (`KIND.vineyard` reso collocabile) | 2 L1 | raccolto d'autunno → `luxury` (vino), resa per area già nel motore |
I cavalli restano solo trasporto. Latte e carne non diventano merci.

**Ricette delle botteghe L3 (per 1 unità prodotta)**
| Mestiere | Prodotto | Ricetta | Prezzo base |
| --- | --- | --- | --- |
| Fabbro | ferramenta `metalGoods` | 0,5 metal + 0,2 wood | 18 |
| Orafo | gioielli `jewelry` | 0,3 metal | 45 |
| Vasaio | ceramica `pottery` | 1 clay + 0,2 wood | 8 |
| Tessitore | tessuti `textiles` | 1 wool | 11 |
| Sarto | **abiti `clothing`** (nuovo) | 1 wool + 0,25 hides | 20 |
| Pellettiere | pelletteria `leatherGoods` | 1 hides (concia implicita, nessuna conceria né cuoio) | 12 |
| **Casaro** (nuovo mestiere) | **formaggi `cheese`** | 2 latte | 9 |
| **Affumicatore** (nuovo mestiere) | **pesce affumicato `smokedFish`** | 2 pescato + 0,2 wood | 7 |
| Falegname | **archi** / **lance** (merci del ledger, non Beni L3) | arco: 1 wood · lancia: 1 wood + 0,2 metal | 8 / 9 |
| Birraio della taverna (gestore L3 del servizio `tavern`) | **birra `beer`** | 1 food | 5 |
Il falegname sceglie ogni giorno tra arco e lancia secondo il prezzo più alto. La birra ha un bisogno proprio anche per L1/L2 (gli altri Beni L3 hanno L1 = 0).

**Armi**
- Cinque merci distinte nel ledger: `bows`, `spears`, `swords`, `lightArmor`, `heavyArmor`. `equipment` cessa di essere una merce: diventa l'aggregato «Armi» dell'interfaccia, della capienza dell'armeria e delle stive. Le scorte salvate si dividono in parti uguali; l'obiettivo di scorta 30 diventa 6 per arma.
- **Officina del castello:** la stanza `workshop` (sotto portico, «officina degli armaioli») diventa il vero `KIND.workshop`. È del signore, ha 1 lavoratore L3 e rende 0,5 unità al giorno. Spada: 1 metal + 0,2 wood. Armatura pesante: 1,5 metal + 0,5 hides. Armatura leggera: 1,5 hides. Fa l'arma con lo scarto più grande rispetto all'obiettivo dell'armeria, altrimenti quella col prezzo più alto.
- **Vendita al sabato:** il signore compra per primo fino all'obiettivo di scorta, poi comprano le famiglie con le proprie monete. Bisogno settimanale civile (valori provvisori): L1 archi e lance 0,005 ciascuno; L2 archi e lance 0,008; L3 spade 0,01 e armature leggere 0,008; L4 spade 0,02, armature pesanti 0,01, armature leggere 0,01, più 1 armatura leggera per mercenario di scorta di ogni carovana L4+.
- Gli incassi delle botteghe vanno al portafoglio L3, non al lotto `private` (L4), che oggi riceve i ricavi di ogni lotto privato.
- Quale arma usi quale truppa lo decide il sistema militare. Gli effetti delle armi possedute dai civili (milizia, ordine pubblico) sono agganci per Municipio/CRIME e militare.

**Migrazione dei salvataggi:** miniere da pietra a metallo; botteghe `carpenter` alle armi, con il vecchio stock `metalGoods` conservato; `equipment` diviso in cinque; nuovi campi `milkStock` e `fishStock` a zero. Nessun reset di monete o scorte.

**Valori provvisori da bilanciare:** tutte le rese, le ricette, i prezzi base, i bisogni civili e i pesi di carico (`CARGO_WEIGHTS`: wool 3, hides 4, ogni arma 3).

**Fasi di implementazione proposte (una PR ciascuna):**
1. Miniera → metallo e migrazione.
2. Ricette e consumo delle botteghe L3, acquisto del sabato, stop senza materie, correzione di `WORKSHOP_OUTPUT` e `tradeResources`.
3. Allevamenti: `wool`/`hides`, `milkStock`, mandriano L2, casaro.
4. Armi: cinque merci al posto di `equipment`, falegname, officina del castello, domanda civile, aggregato «Armi» e armeria.
5. Pesca → `fishStock` e affumicatore; birraio della taverna.
6. Vigneto collocabile: edificio nel Builder (regola di posa da decidere in questa fase), modello e voce nel Lab, audit asset.

**Fuori da questa specifica:** conceria o fonderia come edifici, latte/carne come merci, importazioni, effetti militari e di ordine pubblico delle armi civili, sale/salagione.

BC-251105-05 tetto interno delle torri: **sul branch `feature/tower-inner-roof`, NON MAIN** ([dettaglio](../feature-backlog.md#2026-11-05--builder--castello-upgrade-architettonici-richiesti)). **APERTO:** nessun costo né effetto di gioco (solo estetica); non brucia con gli incendi; nel cutaway del World 3D sparisce come il tetto a falde.
## 2026-11-09 — P2.4 · Responsabilità unica test CI sovrapposti

- **INTERVENTO CODICE:** rimossi nove comandi ripetuti in tre workflow specialistici, trasferendo l'ownership esclusiva a Runtime integrity (Codex, 6) e Settlement routing/spawn (regressioni routing, 3). Nessun test o script eliminato.
- **INVARIATI:** browser Wiki/Builder, browser Main fixes, WebGL e camp gameplay; duplicazioni tra workflow con filtri non sovrapponibili mantenute deliberatamente.
- **PROSSIMO:** validare guard/Actions e confrontare tempi di PR future. Non coinvolto il P2.2 di protezione main, precedentemente sospeso.


## 2026-11-09 — BC-261109-02 · DEV Free/Fast e upgrade temporizzati

- **Riesame CI:** fixture browser d'assedio aggiornata a Fast a pagamento per preparare la porta completa; verificata anche l'allocazione Fast dallo stock provvisorio prima della fondazione. Il comportamento normale resta temporizzato.

- **SU BRANCH `fix/upgrades-dev-build`:** Free build e Fast build separati nel pannello DEV; cantieri per upgrade di strutture, case, civici e accessori edilizi con preventivi già definiti; annullamento reversibile e stato persistente.
- **REGOLA CASE:** ogni cambio di livello attraversa il cantiere, incluse case automatiche. Condizioni e job di promozione autonoma scorporati, da decidere nella chat dedicata.
- **QA:** nuove regressioni dominio/browser locali PASS, regressioni geometriche di accessori aggiornate per usare il vero runtime in modalità Fast a pagamento. Verifica CI richiesta prima di main. Politiche feudali globali di merli/pendenza tetti e riparazioni restano comandi dei rispettivi sistemi.


## 2026-11-09 — BC-261108-01 · Accettazione aggiornata PR #186

- Implementati e provati localmente equità per risorsa a pari priorità, residui senza starvation, consumo distinto dalla consegna e rimborso del solo non consumato. Quote e avanzamento conservati nei salvataggi, inclusi pozzi e frammenti.
- Browser UI1/UI2 e regressioni locali PASS; verifica Actions sul nuovo head richiesta prima dell'integrazione. ROADMAP M0–M5 invariata.


## 2026-11-08 — BC-261108-01 · Cantieri finanziati progressivamente

- **IMPLEMENTATO SUL BRANCH `feature/construction-staged-priority-20261108`:** il vincolo di piazzamento resta soltanto geomorfologico/spaziale. Un preventivo anche superiore alle scorte non blocca la conferma. Il cantiere persistente riceve porzioni di materiale in ordine **Molto basso / Basso / Medio / Alto / Molto alto / Critico** (massima classe prima); a parità vince il più anziano, poi ID. I materiali già destinati non possono essere spesi due volte; il lavoro procede solo in proporzione alle risorse consegnate e ai costruttori L1 disponibili.
- **UI:** inspector di cantiere provvisorio, separato dai controlli dell'edificio completato: barra del progresso, dettagli consegnato/totale, selettore di priorità, indicazione attesa materiali/manodopera. Integrazione UI originale + UI2; pannello Cantieri del Profilo non sostituisce l'inspector.
- **RETROCOMPATIBILITÀ:** i cantieri V2 precedenti non riacquistano i materiali; un nuovo cantiere restituisce in demolizione solo il consegnato. Per edifici ultimati e upgrade storici resta il modello preesistente; non è inclusa una logistica fisica con carrettieri per ogni partita di materiale.
- **QA / ACCETTAZIONE IN SOSPESO:** regressione Node inserita in Runtime integrity, ancora da verificare in CI e nel browser (salvataggio, priorità concorrenti, UI2, low/no stock, ripresa dei lavori, geometria/assedi).


## 2026-11-09 — MIL-RES-01 · Caserma, riserva di soldati, pattuglie, vedette e Avamposto

**IMPLEMENTATO SU BRANCH `feature/caserma-avamposto`, NON MERGE.** Specifica approvata dal product owner il 09/11/2026 (sotto), implementazione confermata lo stesso giorno. Decisione [D-MIL-RES-261109](DECISIONS.md). Sostituisce le voci «Corpo di Guardia» e «Avamposto» del catalogo edifici. Dettagli tecnici e prove in [STATUS](STATUS.md).

- **APERTO (dopo questa tappa):**
  - Bilanciamento: ingaggio 15 oro, paga L2, avamposto 60 oro / 40 pietra / 20 legno / 4 giorni, pira 30 legno, velocità della staffetta 2,6 U/s.
  - La ronda segue le strade completate dentro la Yellow Zone: va allineata con le pattuglie assegnate ai settori CIRCLE (#192), oggi sono due modi distinti.
  - Le unità squadra/capitano di partenza e gli arcieri delle torri non pescano ancora dalla riserva (gli arcieri restano gratuiti).
  - La vedetta si vede solo sui terrazzi aperti; sotto un tetto a falde sta dentro la stanza in cima.
  - Ordine pubblico: la guardia cittadina del Municipio e le ronde non alimentano ancora CRIME (C-01).
  - Spedizioni: `reserveExpedition` / `releaseExpedition` pronte, nessun chiamante finché MARCH non è collegato.
  - Rintocco udibile della campana e crepitio del fuoco: nessun suono.

1. **Il Corpo di Guardia si fonde nella Caserma.** `guard` esce dal castello (torri, porte, sezioni costruite, `PORTICO_FUNCTIONS`) e resta solo in `TOWNHALL_FUNCTION_CATALOG` come guardia cittadina per CRIME. Aggiornamento distruttivo (fase di test): le stanze `guard` del castello si svuotano al caricamento.
2. **Una sola riserva di soldati: i posti della Caserma** (`barracks`, 16 per unità di stanza). I soldati sono uomini adulti L1 arruolati dal giocatore fino ai posti liberi; escono dal lavoro L1. Ingaggio **15 oro**, paga giornaliera da **L2** dall'oro del castello (stesso schema di `ConquerInfirmary.pay`). Senza paga non prestano servizio: pattuglie e vedette rientrano. Cibo come oggi (0,22 al giorno).
3. **I soldati sono una valuta:** ogni soldato è libero o impegnato in pattuglia, vedetta, presidio di Avamposto o spedizione.
4. **Pattuglie: 2 soldati della riserva, partono dalla Caserma.** Due tipi: **esterna** sul bordo della White Zone (quella attuale) e **ronda** lungo le strade della città. Se una pattuglia avvista nemici scatta l'**allarme automatico** (campana, `ConquerAlarmBells`). Da allineare con l'assegnazione a zona di MIL-CIRCLE-02 (#192): la ronda può coincidere con una pattuglia assegnata a un settore CIRCLE interno.
5. **Vedette: 1 soldato su una torre.** **Senza vedetta una torre non osserva** (restano la vista delle unità e quella base); con la vedetta vede come oggi (`16 + 4 × altezza` U, un terzo di notte) e dà l'allarme automatico quando avvista nemici. Figura visibile sul tetto. Cambia l'equilibrio attuale, in cui ogni torre finita vede gratis.
6. **Avamposto: upgrade a pagamento di una torre isolata** (staccata dalle mura, fuori dalla White Zone, dentro l'area edificabile; ammessa la W2 H4). Costo provvisorio 60 oro + 40 pietra + 20 legno, 4 giorni. Presidio fisso di **4 soldati e 1 cavallo** presi dalle riserve, vedetta sempre in servizio; senza soldati o cavallo disponibili l'Avamposto resta inattivo.
7. **Avvisi dall'Avamposto al castello:**
   - **Campana** (upgrade esistente dei tetti a falde).
   - **Fuoco di segnalazione** (nuovo): upgrade dei tetti piani merlati, una pira grande, diversa dal braciere attuale. Passa l'allarme a catena come la campana con **raggio triplo**; si accende **una volta sola**, poi la pira si ricostruisce in cantiere (30 legno).
   - **Staffetta a cavallo** lungo la strada fino al castello: l'allarme scatta all'arrivo.
   - **Esclusi:** piccioni (Colombaia), cambio cavalli per i corrieri diplomatici, Stazione di Posta.
8. **Spedizioni militari:** solo contratto. Prenotano soldati dalla riserva e li restituiscono al rientro; la meccanica resta a MARCH.

**Asset nel Lab:** modello della pira, figura della vedetta sul tetto. **Dettagli lasciati all'implementazione:** la Caserma non entra sotto il portico (restano stalle, officina degli armaioli, magazzino); la vedetta si può mettere su qualunque torre finita. **Chiude:** il seguito della Colombaia «avvisi rapidi tra avamposti e castelli».

## 2026-11-09 — MIL-CIRCLE-02 · Zone CIRCLE e macrostrutture difensive

- **SU BRANCH:** sostituisce il roster piatto delle torri di MIL-PG-01 con **zone difensive CIRCLE → macrostrutture**. Ogni torre madre (`parentTowerId`) integra sottotorri dirette e annidate in **una sola riga**, sommando capienza, assegnati e operativi senza contare due volte. Si assegnano arcieri sia a livello settore sia a livello macrostruttura, reindirizzando i comandi ai singoli slot Siege.
- **PATTUGLIE:** la White Zone resta riserva. Comando di assegnazione a zona sposta una pattuglia esistente e la fa pattugliare i punti percorribili di CIRCLE; il richiamo la rimette sul perimetro White Zone. L'assegnazione persiste nel save Combat; settori invalidi vengono rilasciati senza inventare zone.
- **ACCEPTANCE APERTO:** regressioni GitHub Actions, prova browser e test in partita con castelli annidati, accesso di pattuglie a zone recintate complesse. Non incluso reclutamento automatico di guarnigioni o ridefinizione della topologia CIRCLE.


## 2026-11-09 — JM-L2-01 + MIL-PG-01 · Sottopalette di gestione

- **JM-L2-01 IN BRANCH:** Job Manager suddiviso in L1/L2. Produzioni L2 (campi, cava, miniera) ordinate per priorità drag-and-drop, minimo e AUTO/manuale. Rispetta limiti della manodopera L2 e cicli stagionali; le modifiche sono indipendenti dal roster L1 e persistono nel medesimo save economico. Test `qa/labor-jobs-regression.cjs` estesi.
- **MIL-PG-01 IN BRANCH:** Militare → Pattuglie e guarnigioni, con gestione pattuglie perimetrali Combat, arcieri nelle torri in `ConquerSiege` e squadre caserma attraverso `ConquerCamp` nella sola modalità `/camp`. Guardie decorative ai cancelli e ai camminamenti non diventano fittizi posti di lavoro/combattenti.
- **ACCEPTANCE APERTO:** Actions, prova UI L2 e guarnigioni in browser e controllo nel gioco reale. Non incluso: nuove formazioni, trasferimenti individuali tra caserme, assunzioni a pagamento o simulazione nuove unità.


## 2026-11-09 — JM-L1-01 · Gestione priorità produttive dei popolani L1

- **IN BRANCH:** ordinamento drag-and-drop e su/giù delle mansioni L1; «Minimum worker» numerico; toggle AUTO/manuale, stato del personale e segnalazione dei minimi non soddisfatti.
- **ACCEPTANCE CORE:** due passaggi per i posti (minimi in ordine di priorità, poi eccedenza ai job AUTO in ordine); manuale non assorbe eccedenze; coerenza con pastori/pescatori riservati, carrettieri, cantieri navali e cantieri manuali. Dati persistiti in `State.economy`; risparmio sul legacy finché non si agisce.
- **PROVE/RESIDUI:** regressioni `qa/labor-jobs-regression.cjs` e `qa/panels-regression.cjs` ampliate; sessione JS PASS; attendere CI PR, verifica browser del DnD/mobile e comportamento reale durante il cambio del turno. Fuori scopo assegnazioni L2–L4 e reintegro forzoso di pescatori/pastori.


## 2026-11-09 — Riconciliazione con GitHub (ref `main` `e63f729`)

> **Prevale sulle diciture «SU BRANCH / NON MERGE / pre-merge» delle sezioni sotto.** Verificato con `gh pr list` il 09/11/2026. I requisiti APERTI delle singole sezioni restano validi: cambia solo dove sta il codice.

**Già in `main` (merged), anche se le sezioni sotto dicono «branch»:**

| Area | PR |
|---|---|
| Stanze e funzioni del castello | Colombaia #142 · Infermeria #143 · Cisterna #144 · ROOM_EXTERIOR + Latrina W1 #146 · Latrina nelle torri W1 #155 · Campana d'allarme #148 · Scuderia militare #149 · Falconiera e Prestigio #164 · Cucine solo nelle sezioni #140 |
| Castello e Builder | Cutaway per piani #138 · Portico W1 #147 · Mastio W4 #151 · Long house #154 · Pendenza tetti 30/45/60° #157 e 75° #168 · Scale ai camminamenti #172 · Merlo doppio #170 · Edifici addossati alle mura #169 · Torre W2×H4 #174 · Torre lignea H2 #175 · Rampe e scalinate #173 · Orto di corte #171 · Ballatoi #134 |
| Castello (30/10–03/11) | Semitorri e torri a D #114 · Porta piccola #116 · Muri sui pendii #118 · Garitte e falde #119 · Ingresso rialzato del mastio #120 · Stili di merlatura #115 |
| Civili e città | Municipio e gilda #113 · Più pozzi #111 · Case 3D L1–L4 #136/#141/#145 · Camino L1 #156 · Botteghe L3 cutaway #135 · Incendio case #137 · Piazzale e taglialegna #166/#167 · Carretti locali #177 · Carrettiere L1 #179 · Campi solo L2 #160 |
| CRIME e militare | CRIME skeleton #132 · edifici, tribunale e prigioni #139 · Accampamenti/livree #110 · MARCH skeleton #117 · Combat: separazione presentazione (03/11) |
| Mondo e grafica | MARE #150 · Foglie autunnali #183 · Tronchi scuri #185 · Bivacchi notturni #182 · STONECOLOR #187 · Texture offline #153 · SVG industriali rimossi #152 |
| UI, CODEX, CI | Schede Job Manager e Trade #188 · CODEX/Obsidian #165 · CI P0/P1/P2.1/P2.3 #176/#178/#180/#181 · Audit a griglia #158 |
| Storico 28–30/10 | Centro di controllo #103 · Sala larga #102 · Legno 3D #104 · Scala a chiocciola T1 #106 · Parapetti #107 · Picchi render #97 · Occlusione #94 · Save-safety #93 · Cavalieri/diplomazia #96 · Cutaway junctions #95 · Audio #92 · Cutaway civico Lab #100 · UI Difendi #88 · Abiti stagionali #87 |

**PR aperte:** #186 cantieri avviabili senza scorte con approvvigionamento e priorità (CI verde, da rivedere) · #184 densità foreste e sottobosco (bozza) · #162 biomi regionali e settori (bozza, esperimento).

**Lavoro non pubblicato (worktree locali, nessuna PR):** BC-251105-05 tetto interno dentro i merli (`feature/tower-inner-roof`, 1 commit + modifiche) · BC-251105-09 tetti della Long house (`feature/longhouse-roofs`, solo modifiche non committate) · `figure-billboards` (19 commit) · `combat-ai` (26 commit su remoto, ultima nota: assedio di 5 minuti fallito).

**Catalogo edifici — ancora solo progetto, da confermare prima del codice:** Presidio antincendio, effetti dello Scriptorium, Bagni pubblici, Lavatoio, Approdo fluviale, Cortile domestico, Giardino dei semplici, Carbonaia. Avamposto: fatto con MIL-RES-01. Municipio e Palazzo del Balivo: progettati in FISCO-01 (10/11/2026). Gilda (con la Casa delle Corporazioni): progettata in GILDA-01 (13/11/2026). Il Corpo di Guardia esiste come stanza `guard` e sala del Municipio, senza pattuglie né allarmi propri.

**Catalogo edifici — ancora solo progetto, da confermare prima del codice:** Presidio antincendio, Gilda/Corporazioni, Bagni pubblici, Lavatoio, Approdo fluviale, Cortile domestico, Giardino dei semplici, Carbonaia. Avamposto: fatto con MIL-RES-01. Municipio e Palazzo del Balivo: progettati in FISCO-01 (10/11/2026). Il Corpo di Guardia esiste come stanza `guard` e sala del Municipio, senza pattuglie né allarmi propri.

**Seguiti aperti trasversali:** lanterna della Colombaia sul montaggio `roof` di `ROOM_EXTERIOR`; reclutamento dei cavalieri sullo stock reale dei cavalli; rintocco della campana nel motore audio; cosa legge il Prestigio; gronda e pluviale della Cisterna; assedio strategico S-01/02/03/04/10/15; CRIME C-01 e C-05; MARCH collegato a mappa e salvataggi; navi in gioco (MARE); ARTE: grafica e ancoraggi su branch, commissione/inventario aperti; UI v2 fase 5.

## 2026-11-08 — STONECOLOR · Verifica a cascata delle dipendenze

- **CODICE COLLEGATO:** modelli litici principali e sub-asset (case, civici e cimiteri, torri/mura, cantieri, scalinate, rampe, ponti, cave/miniere, massi/sassi di fiume, coste/reef, banchine, interni/cutaway) e relative chiavi di cache. Assenti copie per palette delle mesh e dei registri Blender.
- **GUARDIA DI MATERIALI:** le palette dei modelli sono interpretate per ruolo `stone*/rock*/paving`, non come tutti i grigi. Esclusi clay/brick, legno, acqua, neve, tetti, muschio, alghe e metallo.
- **APERTO PER CHIUSURA:** esecuzione completa della CI sull'ultimo commit e verifica visiva di cinque colori su Canvas e World3D, con LOD, inverno, cutaway, costruzione e modifiche da Profilo. Nessuna dichiarazione di copertura completa basata soltanto sui test statici.


## 2026-11-08 — STONECOLOR · Materiali litici per mappa

- **PALETTE APPROVATE:** Grigio attuale, Arenaria (beige mineralizzato, distinta dalla terracotta Clay), Tufo ocra, Calcare bianco-grigio, Granito grigio scuro. Cinque tonalità coordinate luce → ombra profonda per ciascuna.
- **IN BRANCH `feature/stonecolor`:** selezione casuale deterministica al nuovo seed, Profilo → Ambiente, persistenza locale/cloud, integrazione colore per murature, ripidi pendii, rocce, montagne, coste/reef, pietre scatter, cava di pietra, banchine; riuso dei modelli esistenti.
- **DA VALIDARE:** test GitHub Actions e confronto visivo nei due renderer per giorno/notte, inverno, stili clay/brick, cutaway e Asset Lab; censimento di qualunque modulo ancora con colori litici hard-coded. Non fare merge solo sulla base dei test statici.
- **FUORI SCOPE:** nuove risorse tipo arenaria/tufo/calcare/granito, biome lock, durabilità diversa, texture aggiuntive o copie degli asset.

## 2026-11-08 — Palette Job Manager / Trade nel Profilo (branch `feature/profile-job-trade-tabs-20261108`)

- **IMPLEMENTATO SU BRANCH:** aggiunte due schede di primo livello accanto a Generale, Araldica e Centro di Controllo, senza replicare ledger, roster o simulatori.
- **JOB MANAGER:** distribuzione L1, popolazione per classe, occupati per attività e andamento settimanale. Allocazione automatica invariata, nessuna assegnazione manuale fittizia.
- **TRADE:** inventario mercato/castello, prezzi, storico, quote di vendita editabili tramite il comando `setSaleShare` già esistente e apertura carovane.
- **QA:** regressione `qa/panels-regression.cjs` estesa. CI e QA visiva da verificare, nessun nuovo asset né schema di salvataggio. ROADMAP/DECISIONS invariate.

## 2026-11-08 — P3-21 · Tronchi e rami uniformati (`fix/dark-tree-bark-20261108`)

- **IMPLEMENTATO SU BRANCH:** il legno visibile di alberi e cespugli SVG è marrone molto scuro **#2B1D16** (7+7 sorgenti), comprese le ramificazioni dei cespugli; nessun cambio alle chiome e alla loro stagionalità. Stesso colore per i pini montani e nei render Canvas/WebGL2.
- **DA VALIDARE:** CI Runtime integrity/Asset Lab e controllo visivo; versioning asset/script per evitare cache precedenti. Nessuna modifica a biomi, gestione foreste, collisioni o salvataggi.

## 2026-11-07 — P3-21 · Finitura stagionale alberi SVG (`autumn`)

- **CODICE SU BRANCH, non ancora merge:** progressione cromatica verde → giallo-verde → giallo → oro → arancione → rosso → marrone dal 1° settembre al 30 novembre, variazione deterministica tra alberi; foreste procedurali e alberi urbani coerenti nel fallback Canvas e in WebGL2. Pini ed inverno invariati.
- **DA VALIDARE:** regressione dedicata in Runtime integrity e controllo a vista WebGL2/Canvas dei passaggi fra agosto, settembre, ottobre, novembre e dicembre, incluse la modalità DEV forzata e le prestazioni di ricostruzione dei buffer.
- **NON COMPRESO:** nuovi asset SVG, sfumature spaziali dentro la singola chioma, caduta/diminuzione del fogliame o biologia per specie; lavoro forestale e produzione legno non modificati.



## 2026-11-07 — CAMP, recupero bivacchi notturni (fix sul branch `fix/camp-bivouac-night-20261107`)

- **CORRETTO SU BRANCH, NON ANCORA MAIN:** unità in `camped` all'esterno della Yellow Zone devono avere una tenda visibile anche quando `ConquerEvents3D.bivouacMeshes()` è vuoto per collisioni/ostacoli; fallback Canvas mirato ai gruppi senza tende e disegno 3D per gli altri.
- **COPERTURA QA AGGIUNTA:** percorso bivacco 3D normale, mesh vuote e gruppi misti (oltre ai controlli esistenti su rientro notturno in caserma, pattuglie White, alba e fuochi). **APERTO:** verifica reale nel browser a notte simulata e riscontro del problema segnalato su una partita preesistente.
- **INVARIATI:** contratto Yellow/White, calendario, comportamento pattuglie, roadmap e decisioni di gioco; nessun nuovo modello né feature richiesta.


## 2026-11-06 — CI P2.3: trigger per branch inesistenti

- **INTERVENTO SU BRANCH `chore/ci-p23-stale-push-triggers-20261106`:** pulizia di 8 occorrenze obsolete (camp, cans, audit-hardening, circle, combat, mare, feature/cutaway-furniture-converge) in 7 workflow. Nessuna branch Git eliminata; PR/main/manuali preservati.
- **VERIFICA:** confermare `qa/ci-p1-regression.cjs` e CI prima del merge; nessuna modifica al gameplay o ai test specialistici.


## 2026-11-06 — P2.1 Asset Lab CI incrementale

- **P2.1 · IMPLEMENTATO SU BRANCH:** gestione PR fail-safe `full/incremental/skip`, selezione ID da `ConquerAssetAudit.catalog()` per un massimo di quattro sorgenti isolate, controllo baseline dei registri e full su modifiche di moduli condivisi o inventario; full manuale/domenicale. Nessun asset eliminato.
- **VERIFICA PR:** test pure-Node e CI GitHub, inclusi report e diagnosi Asset Lab; documentazione in `docs/CI.md`.
- **P2.1 · MISURA SUCCESSIVA:** confrontare durata e numero di render su PR di un singolo SVG o registro, prima di ampliare l'allowlist. La prova full resta obbligatoria sulle variazioni di scena/castello.


## 2026-11-06 — Professione Carrettiere L1 + mercato (branch `feature/l1-carter-jobs-market-20261106`)

- **REALIZZATO SU BRANCH / QA IN CORSO:** il carrettiere è assegnato dal roster L1 reale (uno per piazzale attivo con merci raggiungibili, max 4), dopo personale produttivo essenziale, prima dei cantieri. I membri dell'equipaggio sono i medesimi personaggi già presenti, esclusi dalla routine dei residenti quando sono al volante. Inattività se non c'è lavoro, giorno di riposo o allarme; si rispettano le strade completate.
- **DOPPIA DESTINAZIONE:** la quota del signore realmente accreditata al castello viaggia al Piazzale; le quote private e destinate alla vendita accreditate al ledger `e.lots` e i beni L3 del commercio viaggiano al Mercato completato e connesso. Base → produttore → destinazione → base, carro vuoto durante gli spostamenti senza merce.
- **SOLO ESTETICO:** il lavoratore occupa una posizione reale L1, ma i saldi economici vengono modificati solo da produzione/mercato originari, non da un arrivo animato. Niente lavoratori inventati, niente salario aggiuntivo o costi carburante, niente magazzini secondari con un proprio stock separato.
- **POSSIBILI SVILUPPI:** shift più articolati, gestione di più tipi di destinazione e livelli di impiego, trasporto con tempi effettivi per stock per-piazzale, scambi con villaggi esterni; deliberatamente fuori da questa PR.


06/11/2026 — Integrazione #169 su main c0c720b: mantenuti H4 e funzioni attuali, fixture aggiornata, catalogo Wiki rigenerato. Audit locale Mura: 265 render, 0 errori; 32 nuove voci addossati (legno, scuderia, pietra, mattoni) riviste nei fogli e aggiunte alla baseline; 98 cambiati preesistenti non accettati. Limite conservato: perdita del muro non abbatte automaticamente l'addossato; nessuna nuova regola di crollo introdotta.

BC-251105-03 e BC-251105-10 (edifici addossati alle mura e loro tetto a falda unica) implementati su `feature/wall-buildings`, PR in revisione. **APERTO:** comportamento dell'addossato quando il muro cade in breccia o viene demolito.

06/11/2026 — Integrazione #165 su main 1247cca: aggiunte dal vault autore le schede Falconiera e Orto di corte (138 voci, 153 pagine, 156 note); export gameplay rigenerato. Nuovo workflow Wiki conforme a P1: concurrency PR e setup Chromium condiviso; inventario CI 26 workflow, 6 browser job. ROADMAP e contratti editoriali invariati.

## CODEX — Accesso dal Profilo, 05/11/2026

- **Implementato nel branch `feature/codex-obsidian` / PR #165:** Profilo → CODEX / WIKI, con lettore interno, ritorno al Profilo e barra responsive. Riusa catalogo e vista esistenti; nessun pannello o catalogo duplicato.

## CODEX — Obsidian e testi, 05/11/2026

- **Implementato nel branch `feature/codex-obsidian`:** [vault personale → copia Git → Wiki](../CODEX-OBSIDIAN.md), approvazione delle note, wikilink/alias/sezioni, import sicuro e controllo di freschezza. Le note sono modificabili in Obsidian senza intervenire sui testi JavaScript.
- **Contenuti ampliati:** Torre, Fortificazioni, Costruzioni, Logistica e Navigazione/porti. Restano da approfondire le altre singole voci e gli adapter di professioni/ruoli.
- **Invariato:** tecnologie e stato conosciuto/sbloccato non vengono inventati; pubblicazione segue PR/CI/merge autorizzato, non il semplice salvataggio in Obsidian.

## CODEX — Wiki, 05/11/2026

- **Implementato nel branch `feature/codex-wiki`:** [Wiki pubblica e lettore in-game](../CODEX-WIKI.md), ricerca/filtri, pagine di famiglia/sovracategoria, hyperlink editoriali, relazioni e backlink; link contestuali dal Builder, snapshot pubblico generato e verificato contro il gameplay.
- **Aperto:** espandere testi specialistici e adapter professioni; conoscenze e sblocco effettivo dipendono dalla futura mappatura tecnologica. Non inventare stato del giocatore dai flag di completamento del catalogo.
- **Integrazione:** branch comprende #159/#161 ancora aperte all'avvio; CI e merge da verificare, nessuna pubblicazione anticipata su main.

## CODEX — fase 2, 05/11/2026

- **Implementato nel branch** `feature/codex-normalized-catalog`: core normalizzato e adapter dei registri per sette categorie, ID semantici, relazioni, snapshot portabile; [contratto e limiti](../CODEX-CATALOG.md). Test locale Codex PASS; non dichiarare integrato in main prima del merge.
- **Residui catalogo:** professioni/job individuali, descrizioni strutturate delle regole ancora procedurali, dati non formalizzati di reclutamento/macchine/annessi. Gli stati unmapped/context-required non vanno riempiti con valori arbitrari.
- **Prossima fase:** Wiki condivisa e ricerca/filtri, pagine dettagliate, Builder→Codex, pipeline export sito, contesto conosciuto/disponibile/sbloccato. Tecnologie ancora non mappate.

## CODEX — 05/11/2026

- **Censimento iniziale documentato sul branch** `docs/codex-catalog-audit-20261105`: [audit e inventario per sette famiglie](../CODEX-CATALOG-AUDIT.md), base `main` `bcf3cd7`.
- **Aperto:** adapter normalizzati sui dati effettivi, ID stabili, relazioni e classificazione per elemento; completare verifica comportamentale delle coperture parziali. Nessun duplicato di costi o regole.
- **Successivo:** Wiki condivisa web/in-game, ricerca e collegamenti Builder/Lab. Conoscenze predisposte separatamente da requisiti fisici/funzionali; mappatura tecnologica rinviata alla completezza del catalogo.
- Attenzione a #155: regole latrina/torri ancora fuori dalla base auditata.

## Catalogo strutture: voci da confermare (05/11/2026)

Tutte **DA CONFERMARE dall'utente** prima di qualsiasi codice (effetti, compatibilità, priorità). Nessuna è approvata.

- **Presidio antincendio:** upgrade di Pozzo/Cisterna; secchi e uomini pronti che spengono prima gli incendi nel raggio (sistema fuoco esistente).
- **Avamposto:** ~~torre isolata che evolve Corpo di guardia e Stazione di posta~~ → **implementato su branch il 09/11/2026, vedi MIL-RES-01** (upgrade delle torri isolate; il Corpo di Guardia si fonde nella Caserma).
- **Municipio:** funzioni amministrative → progettate in FISCO-01 (10/11/2026).
- **Gilda:** assorbe la Casa delle Corporazioni.
- **Scriptorium (Chiesa L2):** progettato in [SCRIPT-01](#2026-11-13--script-01--scriptorium-la-scuola-degli-scolarizzati) (13/11/2026).
- **Annessi civici:** Bagni pubblici L1–L3, Lavatoio (civico L1 o upgrade del Pozzo), Approdo fluviale, Cortile domestico (upgrade delle case), Giardino dei semplici (annesso di Chiesa L2 / Ospedale), Carbonaia (annesso del Taglialegna). Palazzo del Balivo → FISCO-01, modelli su `feature/bargello-balivo`.
- **Seguiti aperti:** Colombaia sul montaggio `roof` di `ROOM_EXTERIOR`; reclutamento dei cavalieri sullo stock reale dei cavalli; suono della campana; cosa legge il Prestigio.
- **Scartati, da non riproporre:** Ghiacciaia, Dogana, Stazione di posta (→ Avamposto), Scuola autonoma, Casa delle Corporazioni autonoma, Torre campanaria (→ Campana).

## Falconiera e Prestigio (05/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/falconry`:** stanza Falconiera (caccia: cibo), voliera sul tetto via `ROOM_EXTERIOR`, valore Prestigio del castello.
- **APERTO, da decidere:** cosa legge il Prestigio (diplomazia, cavalieri, popolazione); la Colombaia resta da spostare sul montaggio `roof` di `ROOM_EXTERIOR` come la voliera.

## 2026-11-06 — CI P1 orchestrazione browser e riduzione duplicati

- **P1 · IMPLEMENTATO SU BRANCH `chore/ci-p1-browser-dedup-20261106`:** 25 concurrency group separate per workflow/PR; eliminati tre full deterministici ridondanti; Asset Lab unico proprietario dell'audit visuale, con scope per file; cinque installazioni Chromium unificate da composite + cache Playwright 1.56.1; WebGPU scope renderer + PR/manuale; rimosse copie del save-safety e guard contestuale.
- **P1 · QA IN PR:** `qa/ci-p1-regression.cjs` e workflow GitHub da verificare; non cancellare i test QA, non ridurre runtime/economia/governance.
- **P2 · APERTO:** misurare tempi e cache hit nel periodo successivo, valutare Playwright screenshot coverage end-to-end su navigazione multi-PR. Conservare esecuzione periodica P0 full.



## 2026-11-06 — Logistica locale visuale sui piazzali (branch `feature/local-production-haulage-20261106`)

- **IN BRANCH / DA VERIFICARE:** animazione automatica dei carretti dai luoghi di produzione con quantità realmente trattenuta dal signore (taglialegna/cava/miniera/mulini, ove l'economia rilascia scorte, e bonifica forestale) fino a un piazzale connesso da strade finite. Scelto il piazzale più prossimo sulla rete viabile; carico → viaggio → scarico → ritorno vuoto, scorte contabilizzate solo dal ledger originale.
- **LIMITI DELLA PR:** nessuna spedizione per beni privati/solo mercato; se un sito o piazzale è isolato non vengono disegnati mezzi fittizi. Non è un sistema di trasporto materiale a latenza né richiede acquisto o staffing di un carrettiere. Migliorie eventuali: pedoni di carico/scarico, capienze per singolo deposito, visualizzazione dei trasferimenti del mercato, tabelle rotte e ETA per ogni sito.
- **QA:** `qa/haulage-regression.cjs`; reimpiego di `ConquerVehicles` invece di un secondo pathfinder.


## 2026-11-06 — P0 semplificazione GitHub Actions (branch `chore/ci-p0-consolidation-20261106`)

- **P0 · SU BRANCH:** 11 YAML ritirati (10 branch-only per Civil/Clay/Urban/Events/Sound e un job monouso di cancellazione branch); test conservati, nessun ref GitHub eliminato.
- **P0 · SU BRANCH:** rimpiazzato full suite per ogni PR con cinque smoke per modifiche isolate, full obbligatorio in CI quando sono modificati i moduli condivisi ad alto rischio, full manuale/settimanale. Copertura locale e QA dei singoli sottosistemi invariati.
- **P0 · INVARIATI:** integrità runtime, salvataggi, economia e governance documentale.
- **P1 · APERTO:** deduplicazione cross-workflow, Playwright/WebGPU/Asset Lab, cache e cancellazione dei job superseded. Verificare guardrail sui check per merge, dopo pubblicazione PR.


06/11/2026 — Integrazione #155: fixture CIRCLE aggiornata a torri W2 esplicite per i granai e relativo towerTier; le W1 non ammettono granai secondo la nuova regola. Nessuna variazione alle scorte o alle regole CIRCLE.

## Latrina nelle torri W1 e stanze delle torri piccole (05/11/2026)

- **IMPLEMENTATO SU BRANCH `fix/latrine-towers`:** la latrina passa dalle sezioni costruite W1 alle torri W1 in pietra (piano 2, sbalzo sulla faccia esterna libera). Le torri W1 accettano Colombaia (ultimo piano), Latrina, Prigione, Tesoro e Armeria, con la scala a chiocciola che resta.
- **APERTO:** le correzioni di ordinamento 2.5D dello sbalzo vanno tolte quando il 2.5D sarà dismesso (branch `retire-25d-renderer`); la cattura 3D del Lab ignora la rotazione; un'apertura nel muro tra stanza e sbalzo; un avviso quando un salvataggio perde una latrina da una sezione costruita.

- **APERTO:** nella torre rotonda W1 entrano meno sedili dei tre previsti (stanza di 0,73 U); un'apertura nel muro tra stanza e sbalzo; un avviso quando un salvataggio perde una latrina da una sezione costruita.


06/11/2026 — Integrazione PR #175: riallineata a main b62d0b9 (#173/#174). Risolti conflitti preservando rampe, H4 e torre lignea. Corretto il test costiero intermittente: fixture con seedRand reale, prima assente (3 fallimenti su 20); nessuna modifica al runtime costiero.

## 2026-11-05 — P0: Piazzale deposito e Logging Camp (branch `feature/founding-storage-yard-20261105`)

- **P0-05 · PRODUZIONE LEGNO — FIX IN BRANCH:** con un piazzale e camp attivo almeno un L1 è assegnato prima dei cantieri, evitando produzione zero durante costruzioni simultanee; accantonamento nel magazzino iniziale della quota non venduta, superando il vecchio limite target 70 con scorte iniziali 200; eccedenza al mercato senza duplicazioni. L'output si vede nel pannello del taglialegna e dell'economia. Logistica dei popolani/carrettieri ancora fuori scope.
- **P0-03 / P0-05 · PIAZZALE — IN BRANCH:** spawn garantito solo quando esiste una collocazione edificabile entro 7U dal pozzo; 2×2U, inventario fondativo nel ledger unico, espansione fino a 6×6U, comando nell'ispettore, altra costruzione tramite paletta Produzione, compatibilità salvataggi vecchi.
- **QA in PR:** `qa/storage-yard-regression.cjs`; rischio residuo da collaudare a vista: terreno complesso/biomi e disegno World3D.


## 2026-11-05 — Fix forestry L1 (branch `fix/forestry-l1-clearing-cost-20261105`)

- **P0-02 · FORESTE — IN IMPLEMENTAZIONE SU BRANCH:** nuova azione «Rimuovi foresta» nel Terraforming, lavoro L1 pagato, durata proporzionale alla superficie realmente alberata, apertura di una radura persistente e riconoscimento di legname nel ledger economico al completamento. Non equivale a tree depletion automatica da parte dei Logging Camp; quest'ultima rimane aperta.
- **P0-05 · LOGGING CAMP — FIX SU BRANCH:** costo di costruzione 5 legname e 35 oro, non 25 legname. Lavoratori e produzione ordinaria del Logging Camp non sono cambiati.
- **QA dedicata:** `qa/forestry-regression.cjs` (ghost e coda non istantanei, prevenzione doppio impiego, sabato/domenica, salari, legname una sola volta, persistenza). Esecuzione CI da verificare dopo PR.


Fogli provini dell'audit: impaginazione a griglia per le categorie e sfondo neutro sulle celle vuote (branch `fix/audit-sheet-grid`). **APERTO:** il simbolo «Her 2» dell'araldica è quasi invisibile nel foglio (difetto preesistente, non toccato).

## 2026-11-05 — ARTE: opere commissionabili e decorazione delle stanze

**09/11/2026 · PARTE GRAFICA SU BRANCH `feature/arte-graphics` (non in main):** 19 archetipi in `ConquerArtModels` (ART-251105-01, grafica) e ancoraggi a parete/pavimento per stanza con `ConquerCutawayFurniture.artSlots`/`artFits` (ART-251105-02); colori scelti alla commissione tramite slot colore e `ConquerArtColors` (D-ART-COLORS-261109), già applicabili nel cutaway e provabili nel Lab; QA `qa/art-regression.cjs`. Varianti di forma rinviate. **Ancora aperti:** commissione (03), inventario persistente (04), rimozione/ricollocazione (05) e il rendering delle opere esposte sugli ancoraggi, che dipende da 03/04; da valutare se gli arredi decorativi esistenti (arazzo araldico, drappi) cedano il posto alle opere esposte.

**APERTO · SOLO BACKLOG (nessuna implementazione o QA attestata).** Sottosistema separato da personaggi speciali e ricerca scientifica. Dettaglio canonico: [ARTE nel backlog Builder/Manager](../feature-backlog.md#2026-11-05--arte--commissioni-esposizione-e-circolazione-delle-opere).

- **A-P0 (ART-251105-01…05):** catalogo quadri/arazzi/sculture; slot compatibili nelle stanze; azione «Commissiona opera d'arte» con oro e tempo; inventario individuale persistente; rimozione e ricollocazione.
- **A-P1 (ART-251105-06…07):** valutazione Galleria/Atelier come funzioni delle Built Sections, non edifici autonomi; autori, qualità, provenienza e prestigio (formula da decidere).
- **A-P2 (ART-251105-08…09):** vendita e donazione a feudi/regni stranieri con effettivo trasferimento di proprietà; dipendenze da ledger economico, commercio e diplomazia condivisi.
- **Vincolo:** gli asset decorativi riutilizzano cutaway/furniture/Asset Lab, mentre ogni opera commissionata è un bene univoco, persistente e collocabile in un solo slot. La commissione non richiede obbligatoriamente un Atelier.

## 2026-11-05 — Builder / Castello: upgrade architettonici richiesti

**Richieste aperte al 05/11/2026 — non implementate da questo aggiornamento.** Il dettaglio canonico dei task e degli ID è in [feature-backlog.md](../feature-backlog.md#2026-11-05--builder--castello-upgrade-architettonici-richiesti).

- **Mura/camminamenti:** BC-251105-01 scala lignea e 02 scala lapidea **implementate su `feature/bc-scale` (PR aperta, non in main)**: upgrade del muro T2/T3, accesso wall-walk per le truppe; seguiti aperti: variante per palizzate, salita animata gradino per gradino, uso da parte dei civili. 03 edifici addossati; 04 merlature doppie (distinte dallo stile a doppia falda esistente), su branch feature/double-crenel: merlo doppio (11011011) e doppia fila interna; estensione a porte e torri fuori scope.
- **Torri:** BC-251105-05 inner roof; 06 torre lignea H2 con frame (PR #175, branch); 07 torre W2 × H4 **su branch `feature/tower-w2-h4`** (solo quadrata in pietra W2 indipendente; residui: bilanciamento assedio di scale, gittata e crollo dei piani a quota H4).
- **Coperture:** BC-251105-08 75° (in PR su `feature/roof-pitch-75`, il set 30°/45°/60° è in main); 09 tetti Longhouse; 10 tetti edifici addossati.
- **Ambiente:** BC-251105-11 giardino → deciso **orto di corte** (annesso del Municipio, +2 cibo/giorno lavorativo anche in assedio): implementato su `feature/orto-di-corte`, in attesa di merge. Seguiti possibili: lavoratori dedicati, stagionalità della resa.
- **Terreno/percorsi:** BC-251105-12 rampe per collegare quote e superare pendii ripidi; 13 scalinate pedonali sui dislivelli delle colline, con raccordi a terreno e terrazzamenti. Requisiti di navigabilità/pathfinding e QA; **distinte** dalle scale per i camminamenti delle mura (01/02). Stato: **IMPLEMENTATO su branch `feature/ramps-stairs`** (06/11/2026, non in main): rampe 2U max 1:4 per pedoni e carri, scalinate 1U fino a 45° solo pedoni; vedi [STATUS](STATUS.md).
- **Dipendenze:** `feat/roof-pitch`, `feature/wood-longhouse`, camminamenti e cutaway; nessun completamento o QA attestato da questo inserimento.

## MARE — Porti e molo (branch `mare`, 02/11/2026)

- **SUL BRANCH `mare`, NON MAIN**: mare al 30% della mappa; Molo in legno di 8U sulla costa con due attracchi esposti da `ConquerPier.moorings(s)`.
- **Navi**: 5 modelli Blender pronti (3 piccole, 2 grandi), solo nell'Asset Lab.
- **Navi in gioco**: flotta di test nel menu DEV (non salvata). **DA FARE**: salvataggio, arrivo/partenza in navigazione, selezione della nave nel gioco, ordine con il renderer WebGL invece del livello sovrapposto, picchi di disegno isolati.
- **Assedio per settori**: mancano dal port di circle l'integrazione con l'assedio di main (magazzini per settore, `captureCircleSector`, `markBreach` alle brecce) e l'aggancio di invalidazione in `settlement-population-navigation.js`; arriveranno con il merge di main. Le brecce nelle mura non sono ancora usate come passaggi verso il settore successivo (solo porte e torri d'assalto). Le torri d'assalto/scale non vengono ancora piazzate dal piano degli assalitori, solo l'ariete.
- **Combattimento, prestazioni**: nell'assedio TEST molti tick da 0,5–1,4 s e picchi di 6–12 s (al caricamento e quando la porta cede): profilare `assaultThink`/`planLegs` e le ricerche di percorso.
- **Combattimento**: scala delle unità decisa (D-060). Picco di 4–9 s quando la porta cede (`breakIn` e ricalcoli d'assalto), anche senza la nuova IA: profilare. I difensori sulle mura non scendono da soli a combattere a terra.
- **Performance**: restano 20–40 ms di passata frontale WebGL (`world3dFrontMs`, include la copia del canvas WebGL sul 2D) e la popolazione a zoom alto; misurare con il pannello visibile e un profilo CPU. `lotKindForHouse` è chiamata centinaia di volte per frame.
- **Personaggi 3D**: fatto per contadini, lavoratori, carpentieri e marinai. **DA FARE**: carrettieri sui veicoli e figure della battaglia navale ancora in 2D; i costruttori stanno solo sul lato verso la camera (con la profondità non serve più); misurare con un villaggio grande di giorno (nel test erano visibili solo 4 abitanti).
- **Trabucco**: DA FARE serventi come unità di combattimento (oggi figure, `crewHit` solo via API), salvataggio con la partita, munizioni, il tiro parte a 9U dal bersaglio (volley) invece che dalla macchina; picchi residui ~200 ms nel tick di combattimento all'avvio dell'assalto (12 percorsi A* in un tick: distribuirli su più frame).
- **Performance**: restano 20–40 ms di passata frontale WebGL (`world3dFrontMs`, include la copia del canvas WebGL sul 2D) e la popolazione a zoom alto; misurare con il pannello visibile e un profilo CPU. `lotKindForHouse` è chiamata centinaia di volte per frame.
- **Personaggi 3D**: fatto per contadini, lavoratori, carpentieri e marinai. **DA FARE**: carrettieri sui veicoli e figure della battaglia navale ancora in 2D; i costruttori stanno solo sul lato verso la camera (con la profondità non serve più); misurare con un villaggio grande di giorno (nel test erano visibili solo 4 abitanti).
- **Abiti da mestiere** (`settlement-wardrobe.js` `ROLES`): **IN MAIN** (#213). Hanno abiti propri i 7 bottegai, muratore, taglialegna, cavatore, minatore, carpentiere navale, pastore, carrettiere, carceriere, marinaio/pescatore. Li indossano al lavoro e nel tragitto; la stagione riempie solo gli slot liberi. **DA FARE**: ruoli ancora senza figura (prete, oste, cerusico, esattori, personale del castello, rimboschimento), che avranno abito e gesto quando nasceranno le figure; cocchiere e nobili restano con i colori fissi attuali.
- **Figure dei ruoli mancanti** (`settlement-staff-people.js`): **SU BRANCH** `feature/new-role-figures`. Hanno una figura il personale delle stanze del castello, il prete, l'oste, le guardie e gli esattori del Bargello, i giudici del Balivo e i boscaioli del disboscamento. **DA FARE**: scolarizzati e chierici fuori dalla chiesa, mercante L4 in viaggio, guardia del levatoio, mugnaio (il mulino ha 0 lavoratori), vignaiolo (nessuna struttura); il personale delle stanze è decorativo e non legato ai posti dell'economia.
- **Animazioni di lavoro** (`settlement-work-anim.js`): **IN MAIN** (#207) vasaio (argilla al tornio), tessitore (spola) e sarto (ago e filo); ora tutti i mestieri delle botteghe L3 lavorano. **DA FARE**: rimboschimento senza figure (solo contorno e percentuale; la pala è pronta e mai usata); nei campi si animano solo gli uomini adulti delle case L1–L2 e solo in aratura, semina e raccolta; vigneto e laboratorio di equipaggiamento hanno lavoratori solo nei conti (nessun edificio).

- **Personaggi 3D**: fatto per contadini, lavoratori, carpentieri e marinai; **carri, carretti, carrozze con cavalli e conducenti come carte depth-tested sul branch `feature/vehicles-depth-cards` (12/11/2026, non merge)**. **Cavallo 2D ridisegnato** (proporzioni, passo, gear) sullo stesso branch, con anteprime in gioco `qa/horse-preview.mjs`; **animali 2D (bestiame e fauna) rivisti allo stesso modo** (13/11/2026: zampe a due segmenti che si piegano a ginocchio/garretto, anche sul cavallo; passo per specie, collo di capra e mucca, Lab `Animali 2D`); **capsuloide per la profondità delle figure** (D-CAPSULE-261113: verticale per le persone, orizzontale per gli animali; bestiame e lupi come carte con capsula e collider; 15/11/2026 anche eventi, giostra con i suoi cavalli, gogna/forca/patibolo, tribunale e personale nelle stanze in cutaway; campo eventi senza fondo verde). **DA FARE**: cavalieri in combattimento e messaggero come carte con capsula orizzontale; prigionieri dietro le sbarre (sbarre in 3D) e lancia della giostra ancora 2D; capsula orizzontale anche per il tiro dei carri; verifica in partita con bestiame vicino a case e cutaway; figure della battaglia navale e staffetta a cavallo dell'Avamposto ancora in 2D; cavalieri in combattimento ancora fuori dal depth buffer (disegnati con `withUrbanFigureOcclusion`); i costruttori stanno solo sul lato verso la camera (con la profondità non serve più); misurare con un villaggio grande di giorno (nel test erano visibili solo 4 abitanti).
- **Mura sulla banchina**: fatto il magnete. **DA FARE**: contorno di selezione alla quota della banchina; porte sulla banchina (torri fatte); muro che continua dalla banchina alla terraferma.
- **Attracchi lungo la banchina**: fatto. **DA FARE**: segnare in gioco gli slot liberi/occupati (oggi visibili solo via `ConquerQuay.berths`).
- **Banchina fuori whitezone**: fatto (parte da dentro, prosegue oltre). **DA FARE**: allo spigolo il lastricato delle due banchine si sovrappone (doppio strato, possibile z-fighting); un unico raccordo d'angolo sarebbe più pulito.
- **Battaglia navale**: dimostrazione nel menu DEV fatta. **DA FARE**: battaglie decise dal gioco (ordini, flotte, regni), vincitore che cattura invece di bruciare, uomini in acqua/scialuppe, legame con Combat/Siege ed economia (perdite, bottino).
- **Equipaggi**: civili e militari fatti (marinai, gabbieri, arcieri, armigeri); **DA FARE** marinai visibili in gioco (dipende dalle navi in gioco), legame con popolazione/economia.
- **DA FARE**: regni stranieri con araldica propria dalla mappa del mondo (oggi 3 segnaposto in `ConquerShips.FOREIGN`); navi ormeggiate agli attracchi e in navigazione; audit Asset Lab + baseline delle navi; ruolo economico del porto (commercio via mare, pesca); interazione con assedio/incendio/demolizione del molo; scatter in contesto porto anche sulla riva; audit Asset Lab del modello.
Prestazioni avvio: texture architettoniche preparate offline sul branch `fix/prepare-architecture-textures`. La regressione visiva nel Lab verifica il rendering dei componenti e delle fortificazioni.

Pulizia asset: rimossi dal branch `fix/remove-fossil-industry-svg` i due set di 24 pose industriali e le due viste base obsolete. Il catalogo conserva le anteprime 3D rotabili.

## Pendenza dei tetti di torri e porte (05/11/2026)

- **IN CORSO su branch, NON MERGE:** pendenza globale 30/45/60° con cambio a pagamento. Dettagli in [STATUS](STATUS.md).
- 30/45/60° in main (PR #157). **75° (BC-251105-08) su branch `feature/roof-pitch-75`, NON MERGE**, con regressione `qa/roof-pitch-regression.cjs` su `roofPitchQuote`.
- Aperti: estendere a case, sezioni costruite e garitte se richiesto.

## Long house in legno W1 / W2 (04/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/wood-longhouse`:** sezione costruita in legno larga W1 o W2, solo P0, con le stanze del piano terra in pietra; modello Blender modulare; costruttore, cantiere, cutaway e Lab.
- **APERTO:**
  - Bilanciamento di costi e giorni (proposta 6 oro / 28 legno per U×larghezza, 1,2 + 0,8 giorni).
  - Lato della porta: oggi sempre sul frontone in A; scelta del lato o porta laterale.
  - ~~Fumo dal foro nel colmo per il focolare~~ — **IMPLEMENTATO SU BRANCH `feature/longhouse-roofs` (09/11):** sfiatatoio sul colmo e fumo in 2.5D; nel renderer WebGL il fumo è quello della passata 2D (da verificare).
  - **Coperture (BC-251105-09) IMPLEMENTATO SU BRANCH `feature/longhouse-roofs`:** scandole, paglia, zolle erbose. Aperto: costo/tempo del cambio di copertura (oggi gratuito e immediato); effetto della paglia sugli incendi (`settlement-fire.js`) da decidere.
  - Puntoni esterni che sporgono 0,1U oltre la sezione: verificare gli attacchi a mura e torri.
  - Lab: lo stage delle sezioni larghe (anche la sala larga in pietra) mostra quasi vuoto il cantiere al 25/50/75% (difetto preesistente).
## Mastio W4 · 3U con più stanze per piano (03/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/keep-w4` (NON MAIN, prototipo da provare):** tier W4 solo per torre quadrata in pietra, uno per insediamento, mastio automatico a fine cantiere; pianta per piano (Sala / 2 metà / 1+2 / 4 quarti), tramezzi bassi con porte nel cutaway, una scala per piano; stanze che restano sul loro piano quando cambia la pianta.
- **APERTO:** bilanciamento di costi e giorni (proposta 240 oro / 330 pietra / 75 legno, 18 giorni); scale tra piani più adatte di una scala a pioli; un ingresso rialzato in scala con la facciata 3U; occupanti e IA che attraversano le porte dei tramezzi; garitte a guglia che nel Lab mostrano solo le bandiere (anche sulla T3, difetto preesistente); baseline dell'audit da aggiornare con Playwright.


## Portico delle sezioni W1 (03/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/built-portico`:** un solo layout del porticato per 2.5D, World 3D e cutaway; archi sotto il solaio del piano sopraelevato; portico visibile nel cutaway 3D. Sotto il portico solo stalle, officina degli armaioli, magazzino e corpo di guardia (proposta: l'utente ha indicato stalle e armaioli, le altre due sono da confermare).
- **IMPLEMENTATO SU BRANCH (04/11):** loggia vera in World 3D (piano terra arretrato, pilastri e archi, piano rialzato sopra), anche nel cutaway.
- **IMPLEMENTATO SU BRANCH (04/11, sera):** una stanza arredata per campata, camminamento percorribile lungo i pilastri, visitatori fermi sotto il portico, «Portico» nel pannello.
- **APERTO:** loggia anche nel 2.5D (oggi archi ritagliati nella facciata); figure di lavoro fisse nelle stanze (stalliere, armaiolo) come le guarnigioni del cutaway; cavalli nelle stalle; il box della stalla (0,54U) non entra nella profondità utile (0,56U meno margini) e viene saltato; arredi di notte in piena luce; loggia nell'audit del Lab (oggi cattura il 2.5D); bottega/mercato sotto portico se si vorrà il commercio.
## Campana d'allarme (04/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/alarm-bell`:** allarme che si propaga dalle campane; upgrade `bell` delle torri T1–T2 a falde; campanile su `ROOM_EXTERIOR` (`mount:'roof'`).
- **APERTO:**
  - **Colombaia:** spostare la lanterna sul montaggio `roof` di `ROOM_EXTERIOR` dopo il merge di questa PR.
  - **Falconiera:** nascerà sullo stesso montaggio ed è già esclusa dal tetto con campana (`APEX_ROOMS`).
  - **Suono:** il rintocco udibile non è ancora collegato al motore audio.

## Scuderia militare (04/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/military-stables`:** capienza delle stalle per U nelle sezioni costruite W1 (mai nelle sale larghe W2), cavalli persi con la stalla catturata, macellazione dei cavalli di riserva quando manca il cibo, risposta dei corrieri su un cavallo fresco, arredo militare nel cutaway.
- **NON FATTO (scelta dell'utente):** rimonta (riproduzione dei cavalli) e consumo di foraggio.
- **APERTO:**
  - Il reclutamento dei cavalieri (`ConquerCombat.recruitKnight`) legge la capienza delle stalle e non lo stock reale dei cavalli: un cavaliere si recluta anche senza cavalli in stalla.
  - Elemento esterno (recinto o abbeveratoio) eventualmente via `ROOM_EXTERIOR`.

## Cisterna (04/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/cistern`:** stanza al piano terra delle torri in pietra W2–W3, sempre piena; acqua per 60/120 persone quando l'assedio taglia fuori i pozzi; punto d'acqua della catena dei secchi alla porta della torre; arredo nel cutaway.
- **APERTO — esterno della torre (attende il meccanismo stanza→esterno del branch `feature/room-exterior-latrine`):** quando c'è una cisterna la torre dovrebbe mostrare: **gronda** lungo il bordo del tetto a falde (sui tetti merlati, doccioni nel parapetto); **pluviale** lungo la facciata fino al piede, in linea con l'imbocco già modellato sopra la vasca (`cisternTank`, angolo posteriore); **bocca di presa / piccola vera** in pietra accanto alla porta del piano terra, dove la catena dei secchi attinge (`cisternTaps`).
- **APERTO:** effetto della sete sulla resa o sul morale nel ciclo d'assedio P2 (`siege.thirstDays`); torri senza porta al piano terra (mastio con porta rialzata, torri secondarie): oggi le donne attingono al piede della torre sul lato frontale.
- **FUTURO, non in questo branch:** Presidio antincendio come upgrade di Pozzo e Cisterna.

## Colombaia (04/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/colombaia`:** stanza Colombaia all'ultimo piano delle torri in pietra T2/T3 L2–L3 a falde; lettere per piccione 4× più veloci e risposta senza corriere di ritorno; lanterna sul tetto, arredo cutaway, voci nell'Asset Lab.
- **APERTO:** avvisi rapidi tra avamposti e castelli (aspetta Avamposto / Corpo di Guardia, usare `ConquerDovecote`); migrare la lanterna sul contratto `ROOM_EXTERIOR` quando entra in `main`; Falconiera e Campana d'allarme sullo stesso slot sotto il tetto; spostare la colombaia al nuovo ultimo piano quando la torre sale di livello invece di toglierla; piccione in volo come modello 3D nel World 3D.

## Infermeria nelle sezioni costruite (04/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/infirmary`:** stanza Infermeria (W1 piani 1–2, W2). Ha letti, personale pagato, ricovero dei caduti nella zona gialla con il 60% di sopravvivenza, guarigione dei feriti al 25% al giorno e +1 settimanale di felicità L1/L2 quando la copertura è di un letto ogni 40 abitanti.
- **APERTO:**
  - Epidemie: non esiste ancora un modello dati. Quando arriverà, l'infermeria dovrà ridurne il rischio e la durata tramite `ConquerInfirmary.status().free`.
  - Figure di cerusico e inservienti nel cutaway (oggi il personale è solo economico).
  - Barelle animate che portano i caduti in infermeria.
  - Avviso al giocatore quando una truppa è persa o dimessa.
  - Giardino dei semplici come annesso: fuori scope.

## Elementi esterni delle stanze e Latrina (04/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/room-exterior-latrine`:** il meccanismo `ROOM_EXTERIOR` (D-ROOM-EXT-01) e la latrina a sbalzo al piano 2 delle sezioni W1, con igiene della guarnigione come bisogno secondario.
- **APERTO, per altri owner:**
  - **Colombaia:** montaggio `roof`.
  - **Cisterna:** montaggio `eave`, gronda o pluviale.
  - **Combattimento:** infiltrazione dal condotto della latrina in assedio (precedente storico: Château Gaillard, 1204).
  - **Ospedale:** cura dei malati letti da `ConquerSiege.sickShare()`.
- **APERTO, da decidere:** ~~latrine nelle torri~~ (fatto il 05/11: solo torri W1, vedi sopra); un avviso quando un salvataggio perde una latrina che non entra più per una struttura costruita davanti.

## Cucine solo nelle sezioni costruite (03/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/kitchen-built-only`:** cucina solo al piano terra di sezioni W1 e sale larghe W2; niente torri né porte. I salvataggi perdono al caricamento le cucine in torri e porte.
- **APERTO:** avviso al giocatore quando un salvataggio perde una cucina; eventuale bilanciamento dei pasti per sezione.

## 2026-11-03 — Combat: separazione presentazione completata

- **Implementato su combat e verificato localmente:** canvas tattico, fog/zone, figure/HUD ed effetti in settlement-combat-render.js; regole prive di Canvas. Il precedente residuo di separazione dell'overlay non richiede più di conservare la branch dopo la promozione.
- **Accettazione:** 118 regressioni PASS; cinque scenari con trace grafici identici; confronto browser con pixel overlay identici, Builder e /camp senza errori.
- **Fuori scope:** ulteriori refactor della UI/input, risoluzione avvisi e drift della baseline Asset Lab, nuove meccaniche o figure 3D.

## Cutaway per piani (03/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/cutaway-floors`:** un piano per volta con ▲ ▼ sopra l'edificio e nell'ispettore, per castello (torri, porte, sezioni) e Municipio (2–3 piani).
- **APERTO:** piani alti arredati di taverna e gilda; arredi per piano del Municipio (branch CRIME: una stanza per piano); stato «Cutaway · piano N» nel Lab.

## 2026-11-03 — Audit hardening, CANS e combat

| Branch | Recupero verificato | Residuo |
|---|---|---|
| audit-hardening | Telemetria remota disattivata, diagnostica locale e CI; salvataggi già #93 | Eventuale nuova telemetria autenticata richiede progetto separato |
| cans | Skeleton logico puro, 11 test, specifica e CI | Adapter al gioco, navigazione/animazioni/persistenza reale ancora da sviluppare |
| combat | Regole/pattuglie e disegno popolazione già presenti | Separare overlay tattico conservando tutte le feature correnti; branch mantenuta |

La presenza del motore CANS non chiude i requisiti di popolazione in interni o di movimento tra arredi. Nessun caricamento automatico o cambiamento di gameplay introdotto.


## 2026-11-03 — Residui dei tre branch selezionati

| Branch | Residuo da recuperare | Esito |
|---|---|---|
| assedio | Nessuno dello skeleton storico | Coperto da #61; conservare modello danni attuale e Circle |
| events | Nessuno: diff vuoto contro base comune con main | Coperto da #78 e successive estensioni #110 |
| feature/knights-messenger-caravans | Nessuno compatibile con D-046 | Coperto da #96 in 2D e #105 per convogli/ledger; vecchio 3D escluso |

18 suite pertinenti superate. Le tre branch sono ridondanti e candidate alla rimozione con controllo del commit esatto. ROADMAP e DECISIONS invariate: nessuna nuova decisione di gameplay.


## 2026-11-03 — Priorità esplicite per consolidamento branch

| Priorità | Branch | Stato / prossimo passo |
|---|---|---|
| P0 | bridge | Già coperta da #73; preservare i miglioramenti successivi di main |
| P0 | circle | Riconciliata su main corrente, QA locale 67/67; pubblicazione e CI prima della promozione |
| P0 | jobmanager | Coperta da #98–99; non duplicare D-049. D-051 decisa: campi solo L2 |
| P0 | knights | Renderer 2D già identico su main, #96; 3D escluso da D-046 |
| P2 | messages | Integrare dopo riconciliazione del runtime e documentazione |
| P3 | Tutte le altre branch senza PR | Verificare se i residui sono ancora pertinenti; niente recuperi automatici |

Circle: niente resa automatica del feudo; conquista di settore solo con presenza terrestre ostile incontestata per mezzo giorno simulato, riconquista con difensori. Bottino solo dalle scorte di assedio assegnate alle stanze; ledger economico del villaggio separato e invariato.


## Piazze dei pozzi — municipio e gilda (branch `feature/townhall-guild`, 30/10/2026)

- **IMPLEMENTATO SU BRANCH, NON MERGE:** municipio e gilda L1–L3 legati a un pozzo (uno per tipo e per pozzo, entro 9U), modelli Blender, cutaway, cantiere, crollo; mattoni/argilla applicati a tutti i modelli civici.
- **APERTO:** effetti di gioco (tasse e decreti dal municipio del centro, mestieri e botteghe L3 dalla gilda), lotti Voronoi propri, annessi di piazza; modalità multi-cella del Lab per i cantieri (bitmap riusata).
## Villaggio — più pozzi (branch `feature/multi-wells`, 30/10/2026)

- **IMPLEMENTATO SU BRANCH, NON MERGE:** pozzi successivi come centri di espansione con strada principale verso il fondatore; centro villaggio designabile dall'ispettore; nomi di quartiere/borgata salvati e mostrati sulla mappa. Contratto D-056.
- **APERTO:** raggio di crescita proprio per ogni quartiere (oggi comune a tutti i pozzi); nome del villaggio modificabile dall'ispettore del centro; effetti di gioco del centro oltre a etichetta e meta degli emissari (mercato, feste, tasse); scelta di un nuovo fondatore invece dell'azzeramento quando si demolisce il primo pozzo.

## Economia urbana autonoma — scheletro consolidato (02/11/2026)

- **FATTO (solo codice isolato):** moduli in `src/economy/` per botteghe L3, beni e prezzi, con README e test di base.
- **DA FARE:** collegamento al runtime, case/popolani, calendario, persistenza, risorse effettive, commercio/importazioni e test funzionali. Nessuna funzione economica attivata da questo merge.

## CRIME — criminalità, ordine pubblico e sommosse (02/11/2026)

- **C-00 — IMPLEMENTATO SU BRANCH `feature/crime-skeleton` (solo sandbox):** `/crime/`, motore deterministico disaccoppiato, metriche criminalità / ordine / tensione, progressione e recupero in cinque fasi, politiche sociali e repressive, flag stanza/annesso per guardia, prigione e ospizio, fixture gogna/forca/tribunale, cronaca, storico e salvataggio isolato, test `qa/crime-regression.cjs`.
- **C-01 — APERTO:** sorgente unica per popolazione, felicità, tassazione, razioni e assistenza, senza ledger CRIME alternativo (`ConquerGame` + `ConquerEconomy`).
- **C-02 — IMPLEMENTATO SU BRANCH `feature/crime-buildings` (Builder):**
  - Municipio con una sala per piano, fino al livello civico (consiglio, tribunale da L2, guardia, prigione), arredate nel cutaway.
  - Capienze: prigioni solo al piano terra, 5 detenuti per cella, guardia 4 per unità di stanza.
  - Ospizio come annesso della Chiesa L2, con modello Blender.
  - **APERTO:** personale e routine delle guardie, lettura dal salvataggio in `/crime/` (adapter, vedi C-01).
- **C-03 — IMPLEMENTATO SU BRANCH `feature/crime-buildings`:**
  - Gogna (1 × 1 U), forca (2 × 1,5 U) e patibolo (2,5 × 2 U) collocabili come `eventVenue`, con cantiere, costo e modelli Blender `justicePillory` / `justiceGallows` / `justiceScaffold` nel Lab (*Edifici · Giustizia*). In `/crime/` il patibolo è un flag separato dalla forca.
  - **QA (#139):** audit del Lab completato e baseline aggiornata per i nuovi asset CRIME.
- **C-04 — AVVIATO NELLA PR #139:** tribunale in seduta nel cutaway del Municipio (giudici, cancelliere, prigioniero tra due guardie, pubblico) con costumi di ruolo; persone decorative e provvisorie, sostituibili con `ConquerCourtPeople.setOccupancySource`.
  - Gogna occupata e «giorno di giustizia» su forca e patibolo con boia, magistrato, guardie e folla (sobri).
  - Prigioni occupate nel Municipio e nel castello.
  - **APERTO:** eventi fisici di proteste, arresti e detenzione nelle routine dei popolani; sommossa e rivolta risolte con pattuglie e `ConquerCombat`, senza secondo motore di battaglia.
- **C-05 — APERTO:** bilanciamento, logiche punitive individuali, effetti del giudizio/giustizia, persistenza unica, serie storiche e indicatori nel Centro di controllo, regressioni browser/end-to-end.
- **DIPENDENZE:** M0 economia e popolazione vere → contratti funzioni civiche e guardie → routine e ordine pubblico → esiti militari. Sandbox C-00 non anticipa lo stato implementativo di C-01–C-05. [Design, confini e QA](../crime.md).


## Militare — accampamenti (branch `feature/tent-livery`, 30/10/2026)

- **IMPLEMENTATO SU BRANCH, NON MERGE:** livree a schema dei padiglioni; kit Blender del campo (canadese, tenda di compagnia, tettoia, botti, sacchi, linea dei cavalli, palizzata e porta); bivacco notturno organizzato in `/camp`; accampamento militare come struttura del Builder, dimensionato dall'esercito e fortificabile (steccato → palizzata con porta); tutto nel Lab.
- **IMPLEMENTATO SU BRANCH `feature/camp-spikes` (18/11), NON MERGE:** palizzata del campo rifatta (pali sbozzati, traverse legate, puntelli, terra di scavo); pali anti-carica (`campStakes`) e cavalli di Frisia (`campCheval`) come quarto livello di fortificazione (anello esterno + ingresso a gomito); dal 19/11 anche come strutture del Builder in tutto l'insediamento (`stakeRow`, `chevalFrise`, voce «Opere campali» della nuova interfaccia); nel Lab. **Aperto:** ostacolo per il pathfinding e le collisioni delle unità, effetto sulla cavalleria in carica (stop/danno), passaggio delle truppe dal varco a gomito, usarli anche nel campo d'assedio e nei fortini dei fuorilegge.
- **ANCORA APERTO:** collegare l'accampamento alle truppe reali (oggi l'esercito è impostato a mano nel pannello); controllo collisioni quando il lotto cresce; sentieri disegnati; cavalli 2D alla linea; fossato, terrapieno e torrette di legno come livelli successivi; effetti di gioco (riposo, morale, difesa, assedio dell'accampamento); palette tessile dei colori (garanza, guado, panna, ocra, carbone) al posto delle tinte primarie.

## Castello — ingresso rialzato del mastio (02/11/2026, S-08)

- **IMPLEMENTATO SU BRANCH `feature/mastio-entrance`, NON MERGE:** porta del mastio al primo piano, piano terra cieco; scala di legno → scala in pietra lungo la facciata; levatoio accessorio su entrambe che, alzato, chiude il mastio a chi è a terra (richiamo dei civili compreso). Contributo a S-08 (rifugio finale), che resta PARZIALE.
- **IMPLEMENTATO SU BRANCH (seconda tappa):** levatoio automatico con i nemici a 9U; porte del mastio sul cammino di ronda sbarrate col battente alzato; scala come ostacolo per chi cammina; scala di legno e battente incendiabili, scala bruciata ricostruibile; civili richiamati che salgono la rampa visibilmente. Ariete sul battente escluso per scelta (D-MASTIO-01).
- **IMPLEMENTATO SU BRANCH (terza tappa):** mastio senza porte sul cammino di ronda; battente bruciato che lascia il vuoto; scala a pioli calata/ritirata dagli occupanti con scala o battente bruciati.
- **IMPLEMENTATO SU BRANCH (quarta tappa):** scala d'assalto contro la porta del mastio; battente con resistenza 60 abbattuto a colpi d'ascia (le torce lo bruciano); gli assalitori entrano e il mastio risulta violato.
- **APERTO:** esito dell'ingresso nel mastio (mischia con gli occupanti, resa/conquista, legato al P0 assedio); difensori che respingono la scala; disposizione degli assalitori in cima; `founding-regression` instabile anche su `main` (limite 100 ms).
- **APERTO (storico):** scale d'assalto contro il pianerottolo (serve un tratto di scalata verso `layout().landing`, fuori dal modello `{wallId,t}` del cammino); soldati difensori che usano la scala esterna per entrare nel mastio; resti carbonizzati della scala bruciata (oggi sparisce); drappo araldico del mastio L2 spostato sopra la porta invece di sparire.

## Castello — garitte e forme delle falde (02/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/bartizans`, NON MERGE:** variante `bartizan` (nessuna / merlate / guglia) per le torri grandi T3 quadrate e rotonde in pietra: quattro garitte d'angolo su mensole, 3 tiratori ciascuna con colpo al piede della torre 0–1U, bandiera sulle guglie. Variante `roofShape` (piramide / 2 falde / 4 falde con colmo L/2) per le torri quadrate col tetto a falde, solo estetica, due bandiere quando c'è il colmo.
- **APERTO:** garitte e falde nuove solo nel render 3D (il fallback 2.5D disegna le falde ma non i corpi delle garitte); garitte su torri a D; orientamento del colmo indipendente dalla rotazione della torre; garitte nel render 2.5D della galleria del Lab («Nel gioco»).

## Castello — muri sui pendii (02/11/2026)

- **IMPLEMENTATO SU BRANCH `feature/walls-on-slopes`, NON MERGE:** muri T1 su pendii dolci e scoscesi, T2 solo dolci, T3 solo in piano; il muro sul pendio è una scala (una pedata ogni 0,12U) col parapetto merlato continuo; cammino di ronda, pattuglie, cantiere e brecce sul gradino.
- **APERTO:** soldati in combattimento sul cammino di un T2 in pendio (altezza ai nodi); scale d'assalto contro un T2 in pendio; fallback 2.5D a bande senza Castle 3D; ballatoio e caditoie su muri in pendio (oggi tolti).

## Castello — porta piccola (30/10/2026)

- **IMPLEMENTATO SU BRANCH `feature/small-gate`, NON MERGE:** porta in pietra 1×1U, L1–L2, poco più alta del muro, con saracinesca, ante, torce e stendardi in scala; costo ×0,6 del corpo di porta. Piano alto a graticcio (L2), falde trasversali, cutaway delle porte a due facce.
- **APERTO:** il piano a graticcio non brucia come legno (solo il tetto); 2.5D senza graticcio (mostra la porta in pietra); avviso `danno-visibile` del Lab sul portone incrinato/sfondato della porta piccola (portale più piccolo della soglia); ponte levatoio davanti alla porta piccola da provare su un fossato; instabilità dell'audit (due stati di render alternati senza cambi di codice).

## Castello — semitorri e torri a D (30/10/2026)

- **IMPLEMENTATO SU BRANCH `feature/half-d-towers`, NON MERGE:** semitorre aperta alla gola (T1 piccola, T2 media) e torre a D (T2 media, T3 grande) in pietra; aggancio al muro con retro sul muro e fronte sul lato del puntatore; D sui fianchi della porta con il retro allineato. Semitorre con scala a pioli e botola a ogni piano. Cutaway della D. Costi per forma (tonda ×1,5, D ×1,25, semitorre ×0,5).
- **APERTO:** arredi sui solai della semitorre; collisioni e navigazione usano il rettangolo che le contiene (gli angoli davanti alla D sono pieni); semitorre e D a metà di un muro esistente (oggi solo alla fine di un muro, come le altre torri). Palette clay: monconi, corone spezzate e macerie restano grigi per tutte le torri.

## MARCH — Attacco e campagna militare (skeleton 30/10/2026)

- **SUL BRANCH feature/march-skeleton, NON MAIN**: pagina /march/ e motore UI-independent per spostamento, approccio a un feudo, razzie parziali con bottino, fase assedio, ritirata volontaria senza rollback, vittoria d'assalto simulata solo per test e annessione esplicita. Regressione qa/march-regression.cjs disponibile; CI/browser non ancora certificati.
- **DA INTEGRARE**: world map/feudi reali e salvataggio condiviso; Company con unità del Combat Engine; risoluzione razzie e assalti con danni e scorte reali; accessi, campi, logistica e fame via ConquerSiege; occupazione/governatore e passaggio al Feudo. Non introdurre una seconda economia o nuovi algoritmi indipendenti di assedio.
- **Regole approvate**: razzia e distruzione parziale senza obbligo di completare l'invasione; ritiro sempre possibile; espugnazione ≠ conquista; annessione solo per scelta espressa del giocatore. [Specifica e criteri](../march.md).

## Triage prevalente — 30 ottobre 2026 · ref `main` `cf569992`

> [**AUDIT COMPLETO 30/10**](AUDIT-2026-10-30.md) prevale per la presenza effettiva sul codice rispetto alle sezioni storiche **23–29 ottobre** qui sotto. Non cancellare i vecchi requisiti: le loro note «branch/non su main» sono documentazione storica alle date indicate.

- **FATTO SU MAIN:** #61 danni strutturali, #65 cutaway arredato, #77 cantieri grafici a fasi, #78 eventi 3D, #82 Asset Lab audit, #86–97 ponti/guardaroba/UI/asset/civici/audio/cavalieri/fix GPU/renderer; #98 lavoro **L1 meccanicamente necessario nei cantieri**; #99 routine maschili/femminili; #101 commercio L3 e operatori civici; #105 unico gestore convogli; #108 veicoli 2D; #103 **Centro di controllo a nove viste e serie storiche, merged il 30/10**; #102 sala 2U, #104 legno 3D, #106 scale T1, #107 parapetti. Non proporre come implementazioni da zero.
- **23 ID Builder:** **15 CORE MAIN / 8 PARZIALI**, vedi [owner Builder](../feature-backlog.md). **P0-04 e P1-11 promosse a core** per #98 e #101. **P2-17** resta parziale: locanda/chiesa con operatori sì, **income/bonus non simulati**. I vecchi "No services or economic effects" riguardano gli *annessi*.
- **Incendio delle case (branch `fix/house-fire-collapse`, NON MERGE, D-058):** le case L3/L4 lasciate bruciare restavano in piedi al 2%: ora crollano a fine combustibile. **Da valutare:** se anche le fortificazioni in legno debbano crollare a fine incendio (oggi dipende solo dal danno).
- **Assedio:** S-05/13/16/25 core danni e portone ora **merged #61**; fuoco/scale/macchine/legno già in runtime. Restano **S-01/02/03/04/10/15** come ciclo strategico (blocco rifornimenti, fame→resa automatica, campo persistente, IA). **`No automatic surrender in P0` su main**.
- **Economia residua:** `mine` produce `stone` (non `metal`), `workshop` per `equipment` della Built Section ≠ bottega commerciale L3, nessun `tree depletion`, input botteghe/materiali e capacità fisiche del castello da collaudare; i pannelli **non** sommano `economy.castle` e `siege.stock`. La sequenza M0–M3 può ora concentrarsi su integrazioni, non riscrittura economia.
- **Solo branch/OPEN:** #109 CI suite economia 2–5 (conflitto); #110 Livree/bivacco/campo militare (non assedio strategico completo); #111 multi-pozzo e quartieri (non su main). `messages`, `cans`, `circle` restano filoni separati; il vecchio `jobmanager` e `feature/autonomous-urban-economy` sono stati portati selettivamente/convertiti nelle PR economiche e non vanno duplicati.
- **QA:** CI PASS sulle HEAD di #109/#110/#111 e smoke WebGPU main `cf569992`; non rappresenta un nuovo test browser dell'intero gioco eseguito per questo audit.


## Castello — stili di merlatura del feudo (branch `feat/crenel-styles`, 30/10/2026)

- **IN CORSO su branch, NON MERGE:** tre stili globali (piatta, doppia falda, coda di rondine), cambio a pagamento per merlo dai Cantieri, merli più sottili e angoli a L. Dettagli in [STATUS](STATUS.md).
- Aperti: stile per la merlatura in legno delle porte; eventuale tempo di cantiere per il rifacimento (oggi istantaneo una volta pagato).

## 2026-10-29 — Ristrutturazione e restyling del Centro di controllo · branch `panels`

- `settlement-panels.js` riorganizzato: helper condivisi (card, KPI, tabelle, select), un solo motore di grafici SVG con griglia, etichette giorno intere e tooltip per punto; avvisi calcolati una volta per render.
- Correzioni: la sezione scelta resta attiva alla riapertura; il selettore produzione elenca solo i siti del signore (niente linea a 0 per i privati); le barre delle riserve scalano sul massimo tra scorta e target.
- Aggiornamento live tramite `ConquerGame.subscribe` (throttle 500 ms) più heartbeat di 4 s al posto del ridisegno ogni 1,8 s; scroll orizzontale delle tabelle conservato.
- Restyling `settlement-panels.css`: navigazione su una riga scorrevole con badge avvisi, intestazione di sezione, KPI con accento di stato (ok/attenzione/critico), card larghe per grafici e tabelle, intestazioni tabella fisse. Cache `?v=panels-3`.
- QA: `qa/panels-regression.cjs` (+ sezione persistente e selettore solo signore) e `qa/economy-panel-history-regression.cjs` PASS in locale; verifica visiva nel browser con dati dimostrativi, nessun errore in console. CI non ancora eseguita su questo commit.
## 2026-10-29 — Storici gestionali e anteprime visive · branch `panels`

- Campionamento a ogni mercato settimanale nel ledger economico: fino a 26 rilevazioni persistite di popolazione, felicità media e per classe, prezzi, occupazioni L1 e quantità prodotte per attività con proprietà dell'epoca; nessuna retrodatazione per salvataggi precedenti.
- Grafici storici nel Centro di controllo: welfare generale, felicità per classe, mansioni L1, prezzi selezionabili per risorsa, produzione del signore totale o per singola attività. I dati restano nel campo `State.economy` già persistito.
- Regressioni `qa/panels-regression.cjs` e `qa/economy-panel-history-regression.cjs`; screenshot browser via `qa/panels-browser.mjs` e workflow dedicato, con badge **DATI DIMOSTRATIVI**. Non attribuire screenshot fixture a una partita reale.
- **QA PASS su `38ea7ab`:** 8 check GitHub Actions verdi, regressione storici 26 settimane e browser con 9 catture demo. [Workflow screenshot](https://github.com/erykwest/CONQUER/actions/runs/40800506799). Revisione visiva utente e merge ancora aperti.


## Pannelli gestionali dell’insediamento — branch `panels` (29/10/2026)

- **IN BRANCH, NON MERGE:** nove viste nel Profilo con grafici reali del ledger, istogrammi sociali e di scorte, controlli esistenti (tax/rations/quote vendita/trasferimenti) e indicatori militari/cantieri/diplomazia. [Specifiche](../management-panels.md).
- **FATTO SU BRANCH / QA PASS:** `qa/panels-regression.cjs`, `qa/economy-panel-history-regression.cjs`, suite economica e QA Chromium con 9 screenshot; prova della persistenza storica nel ledger. Revisione visiva utente ancora da acquisire.
- **TBD:** festività straordinarie con effetti veri su felicità e produzione, statistiche occupazione L2–L4, bilanci individuali dei beni del signore, organico militare reale, relazioni diplomatiche e avvisi avanzati. Il pannello non deve introdurre stato duplicato.
## Castello — cutaway delle torri T1 con scala a chiocciola (29/10/2026)

- **IMPLEMENTATO SU BRANCH `feature/cutaway-spiral-stairs`, NON MERGE:** torri T1 in pietra e sottotorri T1 apribili in sezione, con scala a chiocciola al posto delle stanze.
- **APERTO:** torri T1 in pietra nella galleria del Lab (oggi l'audit non le cattura); mastio T1 (Sala comune) in sezione; posti degli occupanti sulla scala.

## Castello — sala larga a doppia altezza (branch `feature/wide-built-hall`, 28/10/2026)

- **IMPLEMENTATO SU BRANCH, NON MERGE:** sezione costruita larga 2U, H2 senza solaio, una stanza LARGE; finestroni Blender a tutta altezza, 5 contrafforti sul lato finestroni, 2 camini, cutaway a piano unico con gli arredi della libreria di main. Stesso profilo a gradoni anche per le torri con base «Contrafforti» (fix del disegno attraverso le facciate).
- **ANCORA APERTO:** effetti di gioco specifici delle sale (per ora valgono le regole generiche delle stanze), figure all'interno nel cutaway (cerimonie, banchetti, udienze), contrafforti nell'impronta di collisione/piazzamento.

## Castello — parapetto delle merlature (branch `feature/battlement-parapet`, 29/10/2026)

- **IN CORSO su branch, NON MERGE:** parapetto continuo tra i merli di torri, porte e mura in pietra; più merli sulle torri tonde. Dettagli in [STATUS](STATUS.md).
- **Aperto:** la firma 12×12 dell'audit del Lab non vede dettagli di questa scala (0 render cambiati): valutare una griglia più fine o un ritaglio sulla corona.

## Render 3D — fortificazioni in legno da Blender (28/10/2026)

- **IMPLEMENTATO SU BRANCH, NON MERGE (`feature/wood-fortifications-3d`):** palizzate T1–T3, torre di vedetta, torri a palizzata e porta in legno come modelli Blender nel renderer 3D; chiuso l'ultimo residuo 2.5D del castello nel world3d Cantieri del legno montati pezzo per pezzo dai modelli; cutaway della torre a palizzata con gli arredi delle stanze; bandiere e drappi araldici (statici, senza vento).
- **APERTO (legno):** cutaway della porta in legno (le porte in pietra lo hanno da #65); nel Lab le celle «Cantiere» non mostrano il montaggio (cattura prima del ridisegno in cache, vale anche per la pietra).
- **APERTO:** stati di danno visibili per il legno (oggi assenti anche in 2.5D); cantiere del legno ancora col fantasma traslucido; percorso Canvas 2.5D non usa i nuovi modelli (fallback invariato).
- **PROSSIMO (deciso il 28/10):** arredi del cutaway come modelli Blender, dopo aver portato il cutaway nel 3D. Niente modelli 3D per umani e animali: lo stile 3D delle figure è stato scartato.
## Economia — porting di #55 e `jobmanager` in 5 tappe (28/10/2026)

- **TAPPA 1 SU MAIN (#98, `a29e8e7`):** ledger settimanale, dotazione di fondazione, cantieri pagati con L1 reali, allocatore L1 unico con pascolo sorvegliato e taglio legna, razioni del signore e felicità L1–L4.
- **DECISO 05/11/2026:** D-051, campi riservati agli L2.
- **TAPPA 2 SU MAIN (#99, `cdb2af9`):** routine settimanali di uomini e donne.
- **TAPPA 3 SU MAIN (#101, `e1fdb20`):** botteghe L3 autonome, Beni L3 con prezzi a ritardo settimanale, servizi L3, manifesti L4+.
- **APERTO (economia L3):** ricette dei Beni L3 da validare (oggi nessun consumo di materie prime), importazioni per i mestieri mancanti, incasso della locanda. Su branch `feature/l3-workshop-cutaway` (NON MERGE): interno in sezione (fase 1), vetrina a ante e insegna a bandiera con emblema del mestiere (fase 2); residui: luce notturna dell'insegna, mesh Blender per ante e insegna, insegna visibile in 2.5D anche con la facciata di spalle.
- **FATTO (tappa 4, #105, 29/10/2026):** un solo sistema di convogli (carovane della diplomazia comprese), cartelli di prova, convogli visibili sulla strada maestra.
- **IN MERGE (CI, #109):** le nuove regressioni economiche (routines, commerce, urban-workshops, convoys, road-sign, diplomacy, vehicles) entrano in `.github/workflows/economy-flows-regression.yml`. Rations, labor-jobs e save-safety erano già in CI.
- **FATTO (tappa 5, #108, 29/10/2026):** veicoli instradati sulle strade, solo 2D.
- **APERTO:** traffico automatico di carri e carrozze senza convoglio (oggi solo convogli reali, prove e carrozza dimostrativa); decidere se rimuovere da main i moduli 3D di animali e carri non usati dal gioco. Leva (`levy`) resta senza effetti.
## Prestazioni — picchi di rendering (branch `perf/render-spikes-v2`, 28/10/2026)

- **IMPLEMENTATO SU BRANCH, NON MERGE:** ricottura a tessere del terreno 3D, nebbia con firma di contenuto, evento di telemetria `RENDERER`.
- **ANCORA APERTO:** leggere il P95 reale nella telemetria `RENDERER` dopo il merge; verificare la nebbia in una partita di combattimento; le altre cause di frame lenti viste nelle misure (fase `population` fino a secondi dopo un piazzamento, cache di scena 2D da 100–300 ms in World 3D, ricucitura strade di diversi secondi su `addStructure`) restano da diagnosticare.

## Castello — cutaway arredato di torri, porte e sezioni (PR #65, mergiata 28/10/2026)

## QA visiva — occlusione e scene intere (da #18, 28/10/2026)

- **FATTO SU BRANCH `fix/occlusion-clip-union`, NON MERGE:** clip di occlusione separati per sagoma (niente più dettagli che riappaiono dove due occlusori si sovrappongono).
- **APERTO (deciso il 28/10, da fare dopo):** portare il runner di regressione a scena intera di #18 (12 scene × 4 rotazioni, maschere di occlusione) come complemento all'audit per singolo asset del Lab; baseline da rigenerare.
- **APERTO:** separare il disegno della sovrapposizione di combattimento (`drawMapCircle`, `renderOverlay`) da `settlement-combat.js` (idea del vecchio branch `combat`, chiuso).

## Persistenza e telemetria (audit #16, 28/10/2026)

- **FATTO SU BRANCH `fix/save-safety`, NON MERGE:** autosave locale resistente agli errori di storage; minimo 10000 risorse al caricamento solo in DEV.
- **APERTO (escluso per scelta dell'utente il 28/10):** `/api/telemetry` espone in GET gli ultimi 120 campioni senza autenticazione e accetta POST senza limiti; `sendRemote()` scrive su `simulation_telemetry` con la chiave pubblica, policy RLS non versionata. Versioning coerente degli script in `index.html`.

## Combat / feudi — capitano, cavalieri e diplomazia (branch `feature/knights-diplomacy-2d`, 28/10/2026)

- **IMPLEMENTATO SU BRANCH, IN MERGE (sostituisce #72):** capitano con identità propria e raggio di comando 16U; cavalieri a cavallo reclutabili fino a min(stanze nobili, posti in scuderia) — C-04 in parte; messaggero a cavallo periodico verso il mastio, richiesta di 100 monete, accetta/rifiuta, pianificatore di carovane con carico, scorta, partenza e provviste — prototipo di F-05; tutte le figure a cavallo in 2D (D-046).
- **FATTO:** carovane unificate con i convogli dell'economia (tappa 4, #105, 29/10/2026); visibili sulle strade con la tappa 5 (#108).
- **ANCORA APERTO:** carovane intercettabili (F-06); le province esterne sono astratte (collegamento convenzionale di 40U fuori mappa); il messaggero in attesa sta al centro del mastio e si disegna sopra la torre; nessun costo di mantenimento dei cavalieri.

## Castello — cutaway arredato di torri, porte e sezioni (PR #65, riallineata 28/10/2026)

- **SU MAIN (`e9a89c6`):** 50 arredi Blender nelle stanze in sezione, stanze WebGL2 con depth test e luce notturna, 6 prese per le sottotorri delle porte, arcieri alle feritoie; convive con il cutaway civico di chiesa e locanda.
- **IN CORSO su `fix/cutaway-junctions`, NON MERGE:** le tre correzioni rimaste sulla vecchia branch locale `feature/cutaway-furniture`: porta dalla torre madre sul tetto della sottotorre più bassa, merli sepolti in una torre o porta attaccata più alta, niente drappo sul mastio in cutaway.

## Presentazione — audio e musica (branch `sound`, riallineato 28/10/2026)

- **IMPLEMENTATO SU BRANCH, NON MERGE:** mixer a 4 livelli, ambiente da stagione/meteo, suoni locali degli edifici, colonna sonora stagionale; controlli solo DEV, audio spento di default.
- **ANCORA APERTO:** controlli audio per il giocatore nella UI (UI v2), campioni per autunno e notte, effetti di battaglia, assedio e cantiere, eventuale caricamento differito dei brani per ridurre il peso della pagina.

## Civili — cutaway di chiesa e locanda (su `main` con #90, 23–28/10/2026)

- **SU MAIN:** sezione dell'edificio civico selezionato con arredi; contorno di selezione a terra; mura e edifici rispettano foreste e chiome.
- **FIX SU BRANCH `fix/civic-cutaway-lab`, NON MERGE:** lastra del primo piano che copriva il pianterreno delle locande.
- **APERTO:** il Lab non ha uno stato «cutaway» per gli edifici civici (lo stage copre solo torri, mura, porte): la verifica è stata fatta a mano con lo stesso metodo.
- **ANCORA APERTO:** cutaway per gli altri edifici civici (mercato, mulini) e persone all'interno durante le attività. **Botteghe L3: fase 1 su branch `feature/l3-workshop-cutaway`, NON MERGE** (sezione per mestiere e artigiano al banco, vedi STATUS 02/11); residui: scala dell'artigiano nella stanza piccola, luci notturne, clienti, mesh Blender dedicate (telaio, tornio, forno) al posto delle scatole procedurali.

## UX — UI v2 «Isole» (opt-in `?ui=2`, 26/10/2026)

- **FASI 1–3 SU MAIN (`5ddefa6`):** guscio, API di gioco, Costruisci, Gestisci, comandi struttura.
- **FASE 4 SU MAIN (`ebdf084`, PR #88):** modalità Difendi (comando, zone, pattuglie, allarme; prove d'assedio solo DEV).
- **FIX RAPIDI SU BRANCH `fix/ui-v2-quickfixes`, NON MERGE (10/11/2026):** Argilla nella barra risorse; stato senza id grezzi (`select`) e frasi legacy più frequenti in italiano; indicatore di salvataggio con stato «errore»; tooltip delle barre in alto aperti verso il basso e trattenuti nella finestra; barre in alto senza sovrapposizione sotto 1220px; valori composti di Panoramica a capo; circa 35 stringhe di `shell.js` spostate in `i18n-it.js`.
- **ISPETTORE — FIX RAPIDI SU BRANCH `fix/inspector-quickfixes`, NON MERGE (15/11/2026):** crash del disegno degli animali (raggio negativo) che svuotava mappa e UI v2; etichette e avviso di capienza del piazzale magazzino; ispettore visibile anche in Gestisci e Difendi; niente blocco stanze vuoto su mura e moli; motivo delle opzioni grigie nel tooltip; conferma prima di demolire o annullare un cantiere; «Costo di costruzione» nel piè di scheda.
- **ANCORA APERTO — ispettore (review 15/11):** schede interne Funzioni/Difesa/Aspetto/Struttura (la torre ha 17 righe, il doppio dell'altezza visibile); anteprima di costo e giorni prima delle modifiche a pagamento; pannelli per molo, banchina e industrie (produzione, scorte, resa); motivi di blocco restituiti in italiano da `ConquerSoldiers.outpostBlocker` e dagli altri moduli.
- **ANCORA APERTO — parità con la legacy (review 10/11):** torre L4, luoghi per eventi, deposito, accampamento, cantieri navali, rimozione foresta, scelta bioma; ispettori di porte, pontile, banchina, rotazione industrie. Catalogo strumenti unico al posto delle tre copie (`index.html`, `settlement-builder-ux.js`, `shell.js`) e comandi veri in `game-api.js` al posto di `press(selector)`.
- **ANCORA APERTO — fase 5:** messaggi di stato/log tradotti, pannello attraversamenti come dati, UI v2 default, rimozione `settlement-builder-ux.js` e aggiornamento degli id usati da `qa/ui-combat-regression.mjs`.

## Hardening: cause strade / DEV / WebGL (23/10/2026)

- **FIX IMPLEMENTATI E VERIFICATI IN LOCALE**, non ancora su main, in `fix/main-founding-dev-webgl-20261023` basata su `bc82dbe`: [prove e cause](../main-fixes-diagnosis-2026-10-23.md). WebGL: VAO per shader, renderer attivo anche dopo rebuild; strade: preparazione cooperativa e commit atomico con cancellazione; DEV: test dei default automatici e dei pulsanti di override.
- 68 suite deterministiche, sintassi, WebGL reale con fallback per perdita del contesto e UI/Combat PASS; nuovo workflow di CI sulla branch. Rimangono separati i 49 avvisi preesistenti del Lab e i picchi GPU su hardware reale: questo fix non attesta FPS o assenza di ogni pausa. Nessuna milestone modificata; D-FIX-01 documenta i contratti tecnici.

## S-05 / S-16 / S-25 — riallineamento converge (#61, 23/10/2026)

- **IMPLEMENTATO SU BRANCH, NON MERGE:** restrizioni armi sui nuclei, validazione forze/componenti/campate e persistenza dei danni, integrate con main `bc82dbe`. Compatibilità con GATE-06/D-042: la grata resta una terza difesa danneggiabile; non può essere aggirata dal nuovo guard dei componenti.
- **PROVE:** regressioni danni, grate, brecce, crolli, scheduler, terrapieni e terraforming PASS. Batteria locale 67/68; FAIL temporale di fondazione strade riprodotto anche su main. QA browser assedio PASS gameplay Canvas + avvio WebGL, con possibile fallback grafico preesistente verificato sulla main; suite UI/Combat legacy ferma sul default DEV, stesso FAIL su main. CI da verificare sul commit pubblicato (vedi PR #61).
- **ANCORA APERTO:** GATE-07 (scelta tattica IA), S-17/S-24 end-to-end e vertical slice di assedio con scorte/guarnigione/blocco/resa. Non chiusi da questa PR. ROADMAP invariata: stesso ordine M0–M3; aggiornato il solo contratto d'integrazione D-031/D-032 con D-042.
- **FOLLOW-UP MERGE AUTORIZZATO:** recuperati i 4 commit della main fino a `bc82dbe`; nuovo audit Asset Lab e relativi residui preservati. Nessuna ulteriore modifica alle regole/renderer. CI da ripetere sulla nuova integrazione.

## UX/QA — Asset Lab come motore di audit (23/10/2026)

- **IN CORSO in `feat/asset-lab-audit`:** stati delle fortificazioni nel Lab (cantiere, danno, cutaway), audit automatico di ogni asset con baseline e deroghe, runner e CI, accesso diretto `/lab` senza partita. Chiude il residuo «fasi di danno non esposte nel Lab» della voce del 23/10 sotto.
- **APERTO — trovato dall'audit, da correggere nel gioco:**
  - **Cantiere non progressivo:** torri quadrate, mura, palizzate, porte e sezione costruita mostrano lo stesso cantiere a 25/50/75% (`cantiere-progressivo`, 26 avvisi). La muratura dovrebbe salire con `constructionProgress`.
  - **Danno al portone (regressione di #76):** «portone incrinato» e «portone sfondato» non si vedono più su nessuna porta (`danno-visibile`); prima di #76 lo sfondato era visibile sulle porte in pietra. Le nuove ante animate devono mostrare l'integrità del portone.
  - **Legno con rendering software:** con SwiftShader forzato il legno danneggiato o in costruzione scompare (riprodotto in Chromium headless); verificare il percorso di disegno su macchine senza GPU.
- **FATTO in `fix/lab-export-normals` (26/10):** facce bicolori dovute all'ordine dei vertici incoerente negli export Blender (shading da `|nz|`); export PNG 512 dal Lab. Possibile seguito: le falde opposte di un tetto ora hanno lo stesso tono, e si potrebbe ombreggiarle in base all'esposizione.
- **APERTO — difetti di geometria visti nella revisione a 512 (26/10), da correggere in Blender:**
  - coperchi di botti e secchi con spicchi grigi (cerchio e coperchio complanari): `barrelGroup`, `buckets`, `cargoBarrel`, `goodsMixed`;
  - pannelli a patchwork sulle torri d'assedio: `tower`, `tower2`;
  - fessure e spicchi nei tetti: `tavern1`, `stables`, `storage`, `loggia`, angolo interno di `cloister`, `watermill`.
- **APERTO:** il fallback Canvas 2D del gioco usa ancora il painter e taglia telai e finestre; valutare una correzione del painter o sprite pre-renderizzati.
- **FATTO (26/10):** occupazione forzata nel Lab. Il pulsante «Occupazione» passa tra tre modi: no, occlusione corretta (figure provate contro il depth buffer) e come nel gioco (figure disegnate sopra). I popolani sono su una griglia di 0,6 U su terreno, pavimenti e portici con spazio libero; l'export PNG 512 rispetta il modo scelto. Non usa ancora gli slot CANS o degli eventi (non su `main`).
- **APERTO:** nel gioco le figure sono uno strato 2D sopra gli edifici: il modo «come nel gioco» mostra popolani sui tetti e davanti ai muri che dovrebbero coprirli.
- **Case in 3D, kit Blender (D-057), su main:** L3 (#136, con le botteghe di #135), L1 e L2 (#141), L4 con torrette e abbaini (#145). **Camino laterale delle L1 su branch `fix/l1-chimney`, NON MERGE:** un solo camino in pietra sulla testata (prima uno ogni 1,5 U di colmo: due sulle casette da 2 U). **Da fare:** torrette L4 in cantiere non provate (servono incroci stradali); voce «casa intera» del kit nel Lab (oggi ci sono i soli pezzi). Cantiere col kit fatto (World 3D).
- **APERTO (incendio, già su `main`, emerso nella riverifica del 02/11):** un incendio consuma il combustibile della casa in ~55 s e la lascia al 2% di integrità, in piedi e senza segni di bruciatura; serve una seconda accensione per abbatterla. Decidere se una casa bruciata deve crollare o mostrare uno stato «bruciata».
- **APERTO (colore dei cantieri in World 3D):** il cantiere è dipinto dal Canvas, la casa finita da WebGL con la luce calda: al completamento le falde passano da grigio a bruno.
- **Residui dell'audit:** gli schemi (case, pozzo, campi, strade, fiumi, foresta, rilievo) restano non-gioco (`render-del-gioco`); ponti, levatoi, fossati, terrapieni non ancora nella sandbox.

## Igiene Git — esito e finalizzazione (23/10/2026)

- Il run [#39982707805](https://github.com/erykwest/CONQUER/actions/runs/39982707805) ha eliminato **otto ref** con successo; il secondo trigger pulisce anche le due branch tecniche dell'operazione stessa (la seconda soltanto se GitHub conferma la PR merged con SHA uguale alla HEAD remota). **La rimozione effettiva delle ultime due va verificata sul run della PR successiva.** Nessuna modifica alle feature.

## Igiene Git — pulizia branch obsolete (23/10/2026)

- **Operazione infrastrutturale separata dal gameplay:** otto ref candidati a rimozione con workflow condizionale, SHA fissa, ricontrollo PR aperte e presenza del merge. Nessun branch attivo/PR OPEN viene eliminato intenzionalmente; i branch divergenti o con commit non attribuiti restano da analizzare, **non automaticamente classificati come obsoleti**.
- **Rif.:** `.github/workflows/prune-obsolete-branches-20261023.yml`; vedere l'esito dell'Action dopo il merge. Il backlog di funzionalità e la roadmap M0–M5 non cambiano.

## Audit live del 23/10/2026 — stato prevalente

> **Main `518e830`** dopo [#76](https://github.com/erykwest/CONQUER/pull/76), [#79](https://github.com/erykwest/CONQUER/pull/79), [#80](https://github.com/erykwest/CONQUER/pull/80), [#81](https://github.com/erykwest/CONQUER/pull/81). Inventario complessivo e prove in [AUDIT-2026-10-23.md](AUDIT-2026-10-23.md), da leggere prima delle sezioni storiche.

- **FATTO SU MAIN:** portoni con magneti su strada e viabilità, ante 3D animate, grata autonoma con HP/costo/riparazione/blocco, drappi e torce (**GATE-01/01b/02/03/04/06**, PR #76); Asset Lab catalogo di modelli reali, viewer ±15°, 22 fortificazioni in pietra montate dal motore, 7 azioni di lavoro consultabili, manifest generato e sandbox senza save/cloud (**#79/#80/#81**).
- **APERTO:** GATE-05 portone ligneo e GATE-07 IA informata delle difese; #61 danni riallineata ma **non mergiata**; Asset Lab #82 (audit visivo dei 227 asset, 456 render, fasi danno/cantiere/cutaway) **NON SU MAIN**; cantieri progressivi #77, eventi #78, interni #65, L1/ledger #55 e cavalieri #72 **NON MERGIATI**.
- **QA mirata:** #82 segnala, *sul proprio branch*, mancanza di differenza visiva tra cantieri 25/50/75% e possibile regressione delle ante `damaged/broken` dopo #76: verificare su `main` prima di accettare la catena visuale. Non spacciare l'osservazione di #82 per bug qui riprodotto.
- **Priorità economica invariata:** singolo ledger fra Builder/economia/assedio, operai L1 realmente necessari, miniera `stone` vs `metal`, bonus civici, blocco/fame/resa. Le **13 feature core Builder** marcate `[x]` rimangono core già esistenti; nessuna di queste PR chiude automaticamente i 10 residui del backlog Builder.

## UX — Asset Lab / catalogo completo (#81 MERGED su main, 23/10/2026)

- **FATTO SU MAIN con PR #81** (sviluppato in `feat/asset-lab-complete-catalog`): fortificazioni in pietra montate dal motore di gioco (sandbox `index.html?assetlab=1`, `ConquerSiegePreview.assetMesh`), 7 animazioni di lavoro, manifest dei file generato con i set di rotazione, ricerca senza «undefined». Chiude il residuo del 22/10 sulle «fortificazioni effettivamente montate». PR [#81](https://github.com/erykwest/CONQUER/pull/81) **merged**; Asset Lab regression + controlli di CI su SHA `2e133d73` **PASS**. Il nuovo strumento di audit delle fasi è invece [#82](https://github.com/erykwest/CONQUER/pull/82) OPEN.
- **Residui aperti:** (1) varianti in legno (torri, porta lignea, palizzate) senza volume 3D: servono una mesh `ConquerCastle3D` o una cattura 2.5D isolata; (2) fasi di danno della galleria distruzione (danneggiata, crollo, distrutta) non ancora esposte nel Lab; (3) case, pozzo, campi, strade, fiumi restano SCHEMA: valutare la stessa sandbox con i renderer urbani; (4) ponti, levatoi, fossati e terrapieni non catalogati.

## UX — Asset Lab / rotazione viewer e categorizzazione (integrato su main tramite #80, 22/10/2026)

- **FATTO:** viewer a destra con comandi manuali di ±15° per modelli 3D e anteprime native animate; comandi nascosti per PNG/SVG, schemi 2D e figure piane. QA statiche + browser per angolo effettivo e reversibilità.
- **Revisione tassonomia:** le texture architettoniche isolate non sono fortificazioni complete. Rimossi i 13 schemi illustrativi di fortificazioni; file reali nella categoria «Componenti». Strutture del Builder invariate.
- **Residuo (ripreso il 23/10):** un catalogo di fortificazioni complete richiede strutture **effettivamente montate** dal gioco, non un collage di sottopezzi.

## UX — Asset Lab / catalogo visivo (integrato su main tramite #79, 22/10/2026)

- **FATTO nella prima versione:** catalogo visivo derivato dalle sorgenti presenti; SVG/PNG, 3D, figure animate, araldica e schemi parametrici distinti con etichetta SCHEMA; navigazione categoria/famiglia/formato/ricerca e pannello di dettaglio.
- **Evidenza:** PR #79 fusa in `main`, regressioni e Chromium **PASS** al momento del merge. Le correzioni di questa iterazione hanno test propri non ancora verificati al momento della stesura.
- **Miglioramento futuro:** sostituire gli schemi delle strutture puramente procedurali con miniature renderizzate direttamente dal Builder, senza reinventare componenti che non esistono come asset autonomi.

> Raccoglie *idee, requisiti e dipendenze*. Un requisito elencato qui **non prova** assenza né completamento nel software.
> Non duplicare il backlog di 22 feature del Builder già mantenuto in [docs/feature-backlog.md](../feature-backlog.md): quello rimane il riferimento dettagliato per territorio/urbanistica/economia locale/araldica.

## Stato di riferimento al 22/10/2026 — snapshot storico, superato dal 23/10 per merge successivi

**Audit statico su `main` `c52b537`:** [riconciliazione integrale dei 23 ID Builder, dei 25 S-ID assedio, Clay, feudi, UX e note voice](AUDIT-2026-10-22.md). I requisiti progettuali riportati più sotto **non** vanno letti come assenza del codice; quando una feature è già implementata, il solo lavoro residuo è indicato nell'audit.

- **MAIN già implementato (non ricreare):** P0-01a/03/07; P1-12/13; P2-14/15/16/18/19/20; P3-21/22. Sono su main anche base economia, foreste, industrie, campi, mulini, Built Sections, mercato, incendio, danni, macchine d'assedio e mobilitazione, ma alcune dipendenze sono **PARZIALI**.
- **Integrazioni prioritarie:** PR #55 ancora draft (L1 cantieri e scorte), #61 aperta (danni), #65 aperta (cutaway arredato), #72 aperta **verso `knights`**, #18/#16 draft. Né la presenza di un asset né di una QA equivalgono a meccanica completa o test superato oggi.
- **Clay rettificato:** la cava `clay` entro 6 U dall'acqua, il costo `brick` in argilla, la palette e l'80% degli HP sono **ora presenti su main**, non più solo documentati su `clay`. Rimane da collaudare la catena completa e l'unificazione degli inventari.
- **Assedi:** slot, Mastio, portone separato, danni, propagazione incendio, macchine, terrapieni già hanno codice. **Non risultano dimostrati blocco completo di ogni accesso, resa automatica, IA strategica d'assedio e continuità delle scorte.**
- **P2-17/servizi civici:** taverna e chiesa + annessi hanno già modello, pannello e routine; **l'effetto economico/sociale non è implementato** (il pannello dice "No services or economic effects"). È un task di design/meccanica piccolo, non una nuova modellazione.
- **Lungo periodo invariato:** criminalità/giustizia avanzata, economie multi-feudo, navigazione, varianti regionali, mercato interregionale; non promuoverli a M0–M3.

## Triage su main del 21/10/2026 (snapshot storico)

La [ricognizione dello stato Git](AUDIT-2026-10-21.md) prevale sugli snapshot storici riportati più in basso.

- **FATTO SU MAIN (merge, non accettazione completa):** minimappa/LOD [#44](https://github.com/erykwest/CONQUER/pull/44), pattuglie/lupi/camp [#53](https://github.com/erykwest/CONQUER/pull/53), ciclo solare [#54](https://github.com/erykwest/CONQUER/pull/54), mulini [#57](https://github.com/erykwest/CONQUER/pull/57)/[#58](https://github.com/erykwest/CONQUER/pull/58), terraforming [#63–69](https://github.com/erykwest/CONQUER/pull/69), prestazioni [#70](https://github.com/erykwest/CONQUER/pull/70), **animazioni lavoro con 7 attrezzi** [#71](https://github.com/erykwest/CONQUER/pull/71), terrapieni d'assalto [#73](https://github.com/erykwest/CONQUER/pull/73).
- **IN CORSO / NON MERGE:** **L1 costruttori con lavoro meccanico e scorte reali** + commercio/convogli [#55](https://github.com/erykwest/CONQUER/pull/55); regole danni [#61](https://github.com/erykwest/CONQUER/pull/61); arredi/cutaway [#65](https://github.com/erykwest/CONQUER/pull/65); cavalieri e messaggeri [#72](https://github.com/erykwest/CONQUER/pull/72) su base `knights`.
- **APERTO:** QA browser interattiva, prestazioni picchi GPU e visual QA [#18](https://github.com/erykwest/CONQUER/pull/18); ledger unico/agricoltura; matrimonio danni→accessibilità→assedio/blocco/resa; filiera metallo; sistema feudale completo.
- La presenza di un modulo o di un check non trasforma le righe S-xx in **FATTO**: valutare la sequenza di combattimento completa contro i criteri di accettazione.

## Eventi — spazi e allestimenti (branch `events`, 22/10/2026)

**MODELLI 3D PRESENTI SU `events`, GAMEPLAY NON IMPLEMENTATO.** Contratto in [docs/events/README.md](../events/README.md).

| ID | Requisito | Stato | Dipendenze |
|---|---|---|---|
| EV-3D | Modelli e rendering di podio, palco (players / herald), spiazzo 14 × 10 con allestimenti giostra / torneo / circo / sagra (+ accampamento, teatro, arena) | CODICE + QA locale | `settlement-events3d.js`, renderer |
| EV-P0 | Registro spazi, posizionamento dal Builder, riserva del terreno senza cantiere, spostamento a evento inattivo | Builder, piazzamento, riserva e salvataggio FATTI; spostamento libero a evento inattivo DA FARE (oggi demolisci e ripiazza) | placement, Builder, save/load |
| EV-P1 | Calendario e ciclo `planned → preparing → active → clearing → idle`, `progress` durante montaggio e smontaggio | Avvio / chiusura manuale e ciclo sull'orologio FATTI; calendario programmato (`planned`) e costi/effetti economici DA FARE | orologio di gioco |
| EV-P2 | Pubblico e artisti tramite routine esistenti (punti `seats`, `performers`, `speaker` nei meta dei modelli) | DA FARE | popolazione, navigazione |
| EV-P3 | Taglia dello spiazzo: 14 × 10 U (D-044); eventuali taglie multiple | 14 × 10 DECISO, taglie multiple PROPOSTE | decisione di design |
| EV-P6 | Tende non allineate (±40°, 75%; scatter 200%; senza collisioni né uscite dal lotto) e scatter/attrezzature disordinati e colori unici per spazio | CODICE + QA locale | `settlement-events3d.js` |
| EV-A1 | Animazioni ambientali: bandiere, festoni e stendardi al vento | CODICE + QA locale | strato dinamico, meteo |
| EV-A2 | Animazioni di persone: tutti gli spazi e allestimenti FATTI su slot e registro occupanti allineati a CANS (sorgente provvisoria); cavalli della giostra bardati | IN CORSO | `settlement-events-people.js` |
| EV-A3 | Occlusione del pubblico: balaustre, drappi, schienali e pareti dell'arena sopra le figure FATTO; figure sotto gli edifici di altre strutture davanti allo spazio DA FARE | IN CORSO | `settlement-events-people.js`, overlay popolazione |
| EV-C1 | Adapter CANS: occupanti reali (residenti) al posto della sorgente provvisoria, prenotazione, arrivo e uscita dagli accessi | DA FARE, dipende dallo skeleton CANS | branch `cans` |
| EV-P5 | Arena a U arricchita e lotto dedicato `arenaLot` 18 × 14 | CODICE + QA locale; posizionamento da Builder DA FARE | design, placement |
| EV-P4 | Stemma del regno dipinto sui decal (`arms` di tribune e stendardi) | DA FARE | araldica SVG |

## Portoni — accessori integrati su main con PR #76 (23/10/2026)

**CODICE SU MAIN**, merge [#76](https://github.com/erykwest/CONQUER/pull/76), con nuovo modulo `ConquerGates`. QA sulla HEAD `a504ea65`: workflow routing, builder, camp, work animation, earthworks, context sync **PASS**. Restano GATE-05/GATE-07 e verifiche di stati danneggiati segnalate in #82. Prove e limiti originari in [STATUS](STATUS.md#portoni--magnete-strade-ante-grata-drappi-e-torce-22102026).

| ID | Requisito | Stato |
|---|---|---|
| GATE-01 | Magnete del portone sulle strade esistenti: centro sulla mezzeria, passaggio allineato, strada mantenuta e percorribile | **MAIN · PR #76**; QA della PR |
| GATE-01b | Magnete delle strade principali sulle due bocche del portone, con accesso dritto e nodo comune al centro | **MAIN · PR #76**; QA della PR |
| GATE-02 | Ante del portone animate tra aperto e chiuso (pannello, chiusura notturna), passaggio voltato visibile nel 3D | **MAIN · PR #76**; QA della PR |
| GATE-03 | Grata (saracinesca) come upgrade del solo portone in pietra, animata; abbassata blocca il passaggio | **MAIN · PR #76**; QA della PR |
| GATE-04 | Due drappi araldici ai lati del portale e due torce accese di notte sul fronte esterno | **MAIN · PR #76**; QA della PR |
| GATE-05 | Ante, grata, drappi e torce per il portone di legno (oggi solo il magnete) | APERTO |
| GATE-06 | Grata come strato difensivo separato (D-042): HP propri, colpita prima della porta, il fuoco passa, distrutta e riparabile, sbarra anche a porta sfondata | **MAIN · PR #76**; QA della PR |
| GATE-07 | IA d'assedio che sceglie fra ariete sulla grata, fuoco sulla porta e altri accessi; riparazione della grata durante l'assedio | APERTO, dipende da S-15 |

## Ponti — magnete strade (branch `feat/bridge-road-magnets`, 23/10/2026)

**CODICE SU BRANCH, NON SU MAIN.** Prove e limiti in [STATUS](STATUS.md#ponti--magnete-strade-23102026).

| ID | Requisito | Stato |
|---|---|---|
| BRIDGE-01 | Magnete delle strade principali sulle due testate di ogni ponte (legno, pietra, in costruzione, ponti automatici delle strade principali, mezzoponti dei levatoi); la strada che parte o arriva sulla testata non è una sovrapposizione | BRANCH + QA + controllo browser |
| BRIDGE-02 | Strada attraverso portone + ponte levatoio sopra un fossato: l'accesso dritto del magnete portone finisce a metà impalcato e il fossato può bloccare il tracciato | DA VERIFICARE |

## Clay — specifica storica della branch `clay` (19/10); runtime più recente su main

**NOTA STORICA:** il documento progettuale nacque su `Civil/clay` senza runtime; **sullo snapshot main del 22/10 buona parte è implementata** (`settlement-industries.js`, `settlement-core.js`, `settlement-siege.js`, `qa/clay-material-regression.cjs`). La tabella seguente specifica requisiti originali, **non una lista di attività totalmente mancanti**. Contratto completo in [CLAY-DEVELOPMENT](../CLAY-DEVELOPMENT.md) e verifiche in [CLAY-REGRESSION-PLAN](../CLAY-REGRESSION-PLAN.md).

| ID | Requisito | Dipendenze |
|---|---|---|
| CLAY-P0 | Cava con modalità pietra/argilla, idoneità argilla ≤ 6 U da rive di fiumi/torrenti/laghi | industrie, terreno, piazzamento |
| CLAY-P1 | Bene economico `clay` e uso costruttivo in sostituzione di `stone` | ledger, `State.resources`, UI |
| CLAY-P2 | `brick` selezionabile per ogni elemento murario, geometria riusata, palette marrone/terracotta Canvas + WebGL2 | Builder, renderer, save/migration |
| CLAY-P3 | HP max componenti murarie `brick` pari all'80% di `stone`, gate/anta separati | integrità, matrice danni, assedi |
| CLAY-P4 | Suite regressione e test visuali, senza rotture dello skeleton `Civil` | QA economia, placement, save/load |
| CLAY-FUT | Vasellame eventualmente nella Bottega L3; nessuna filiera produttiva obbligatoria ora | futura scelta di scope |

**Verifica 22/10:** CLAY-P0/P1/P2/P3 = **base MAIN**; CLAY-P4 = **QA disponibile, non rieseguita**; CLAY-FUT = **futuro**. Vedi [audit 22/10](AUDIT-2026-10-22.md#b-requisiti-clay--rettifica-di-uno-snapshot-superato).

## Builder, Landscape ed economia (dettaglio esistente)

- **P0-01…08:** orografia; foreste funzionali; Village Core; abitazioni/tier; logging camp; Farm Hub; cava; miniera.
- **P0-01a Terraforming:** **CODICE SU MAIN** dopo integrazioni [#63–69](https://github.com/erykwest/CONQUER/pull/69) e [#73](https://github.com/erykwest/CONQUER/pull/73) per earthworks; restano da verificare i casi visuali e compatibilità con strutture/routing. La nota su `terraforming fa9ef0d` è storica.
- **P1-09…13:** Built Sections; fabbro; mercato; palizzate; ponti.
- **P2-14…20:** fossati, levatoi, basamenti, servizi, araldica SVG e propagazione.
- **P3-21…22:** sette alberi SVG e circa 25 scatter antropici.
- Ogni item è definito con criteri di accettazione in [feature-backlog.md](../feature-backlog.md), non qui.

### Requisiti agricoli di dettaglio

`src/settlement-fields.js` e la sua QA implementano / testano regole concrete: campo quadrilatero Voronoi con lati 1–6 U; slot `floor(area/4)`; serpentina parallela al lato lungo, passo 0,5 U; aratura 1 U × worker/giorno, semina 3 U × worker/giorno; crescita visiva estrusa H 0,1 U e raccolta. Chiarire se le velocità riguardano area, distanza o lavoro economico prima di rifattorizzare la resa.

Confini di lotti e campi: staccionate, muretti e siepi con pesi di progetto **50% / 30% / 20%**; verificare regole esatte per i lati condivisi, varchi e ostacoli fisici. Non trasformare automaticamente decorazioni in collider.

### Asset e ambiente

- Sette famiglie di scatter: carri, merci, segnali, rottami di carri, cataste, agricolo, arredi da lavoro. Distribuzione guidata dal contesto (strade, cantieri, incroci, periferia), non random uniforme.
- Foreste come masse procedurali con varietà di chiome, densità e resa economica; esecuzione e rigenerazione vanno provate.
- Meteo/stagioni, illuminazione, tracce sulla neve e ambientazione sonora come presentazione contestuale, non sistemi economici separati.

## Difesa del castello, presidio e assedio

| ID | Requisito da verificare/sviluppare | Dipende da | Stato conoscitivo |
|---|---|---|---|
| S-01 | Assedio continuo con accelerazione del tempo; attacco diretto o blocco; anche fuori vista | calendario e Simulation tick | PARZIALE MAIN · blocco continuo/fuori vista APERTO |
| S-02 | Scorte, consumi, autonomia, fame e condizioni di resa per entrambi | ledger, granai, magazzini | PARZIALE MAIN · stock e fame sì, resa no |
| S-03 | Uno o più accessi indipendenti, controllo accessi; blocco valido solo quando tutti i collegamenti utili sono isolati | accessibilità, ponti, guardie | PARZIALE MAIN · accessi sì, accerchiamento no |
| S-04 | Campo assedianti, sortite, rinforzi e ritirata degli attaccanti | World + Combat | PARZIALE MAIN · camp sì, sortite/rinforzi no |
| S-05 | **Matrice danni per bersaglio:** attacchi ordinari delle unità e frecce causano **0 danni a mura e torri**; i danni strutturali sono ammessi solo da sorgenti/attacchi esplicitamente compatibili. La torre-porta e il portone sono bersagli distinti con durabilità indipendenti (D-031/D-032). | castle model + Combat | PARZIALE MAIN · matrice presente; #61 OPEN |
| S-06 | Scale, arieti, catapulte, trabucchi e materiali necessari; IA riconosce breach e punti deboli | S-03,S-05 | PARZIALE MAIN · macchine/scale presenti, IA incompleta |
| S-07 | Fuoco, propagazione, spegnimento con acqua/pozzo, rischi di legno e palizzate | fuoco + lavoro/percorsi | MAIN BASE · fuoco e brigata; QA integrazione |
| S-08 | Mastio come attributo di una torre (uno), cerchie difensive rilevate dalla geometria; ripiegamento guarnigione/civili | zone, pathfinding, castle | PARZIALE MAIN · Mastio sì, ritirata completa no |
| S-09 | Hoardings funzionali e caditoie, manutenzione, vulnerabilità a incendi | S-05,S-07 | PARZIALE MAIN · hoardings sui muri sì, manutenzione no · BRANCH `feature/tower-hoardings`: ballatoio montabile/smontabile su torri e porte in pietra (porte: solo fronte); torri agganciate alle porte con ingresso sul retro della porta (D-GATE-01) (modello Blender, tetto invariato, brucia); ancora aperti su torri e porte: tempo e costo di montaggio, lancio di pietre dalle caditoie, blocco scale/ponti, integrità separata |
| S-10 | «Piano di Difesa» con upgrade predisposti, materiali, tempi di montaggio e preview | Builder + S-02 | DESIGN · Piano di Difesa da realizzare |
| S-11 | Slot di torri/feritoie/tetto presidiati, priorità archi/balestre, tetti tagliati/cutaway, altezza/visibilità | Built Sections + roster | PARZIALE MAIN · slot arcieri già presenti |
| S-12 | Chiamata alle armi/milizia via armeria, ordine di presidio, rifugio in sala comune | agenti/nav, capienza | PARZIALE MAIN · mobilitazione da integrare |
| S-13 | Danno strutturale per stati: integro → crepe/merlature → breccia/angolo → tetto crollato con ricadute sugli occupanti; **nessuna perdita di HP per colpi ordinari o frecce contro mura/torri** | S-05,S-11 | MAIN BASE · stati danni/crolli; #61 OPEN |
| S-14 | Pattuglie e controllo territoriale; nemici/wildlife con stance neutrale, aggressiva, elusiva e notte | Combat + territorio | MAIN BASE · pattuglie/lupi #53 |
| S-15 | IA di assalto sceglie assalto, attesa, costruzione, blocco, ripiegamento in base a informazioni vere | S-01…S-14 | DESIGN · IA strategica ancora aperta |

### Nuove richieste esplicite — assedio (16 ottobre 2026; triage runtime 22/10)

**Stato originale: IDEA (16/10). Audit 22/10: molte voci dispongono di asset e meccaniche sul main; tabella qui sotto aggiornata per stato conoscitivo, senza certificare la chiusura funzionale.** Le voci seguenti dettagliano S-05 (matrice danni), S-06 (macchine e scale), S-07 (incendi) e S-13 (distruzione localizzata). **Non** sostituiscono i requisiti precedenti; per lo stato attuale consultare l'[audit 22/10](AUDIT-2026-10-22.md).

| ID | Funzionalità richiesta | Dipendenze e criterio minimo da verificare | Stato |
|---|---|---|---|
| **S-16** | **Danni a mura e torri** | S-05, S-13: **attacchi ordinari delle unità e frecce non danneggiano mura né torri (0 HP rimossi)**. Solo sorgenti di danno strutturale compatibili possono degradare i singoli elementi; effetti reali su ostacoli/accessibilità, protezione e presidio. Le animazioni rispecchiano lo stato meccanico. | MAIN BASE · danni selettivi; #61 OPEN |
| **S-17** | **Fuoco** | S-07: uno stato d'incendio condiviso per gli oggetti interessati; propagazione (*fire spread*) determinata da regole di suscettibilità/prossimità; danno nel tempo e possibilità di estinzione. Velocità, intensità, condizioni meteo e materiali sono parametri **da definire**, non già concordati. | MAIN BASE · incendi/propagazione presenti |
| **S-18** | **Mantelletti** | S-06, Combat: protezioni mobili per assedianti contro il tiro difensivo; verificarne ingombro, collocazione, copertura effettiva e interazione con proiettili e incendi. | PARZIALE MAIN · modello mantlet, meccanica da collaudare |
| **S-19** | **Mangani** | S-05, S-06, S-16: macchina da lancio distinta dal trabucco; equipaggio, posizionamento, tiro e impatti che applicano la stessa matrice di danno a strutture e altri bersagli validi. | PARZIALE MAIN · modello mangano; ciclo intero aperto |
| **S-20** | **Trabucchi** | S-05, S-06, S-16: macchina da lancio con comportamento proprio rispetto al mangano; equipaggio, posizionamento, tiro e danni effettivi alle strutture. Differenze di gittata, cadenza, precisione e costo **da bilanciare**. | PARZIALE MAIN · modello trabucco; supply/IA aperte |
| **S-21** | **Torri mobili d'assedio** | S-03, S-06, S-11: movimento e ingombro sul terreno reale; accostamento valido alle mura e accesso delle unità alla sommità solo se effettivamente raggiungibile. | PARZIALE MAIN · torri mobili; IA/trasporto aperti |
| **S-22** | **Arieti scoperti e coperti** | S-03, S-05, S-06, S-25: due varianti dello stesso tipo di macchina, utilizzate da personale e dirette contro il **portone come componente separata** dalla torre-porta; distinguere l'effetto della copertura sulla protezione degli operatori e applicare i danni al bersaglio corretto. | PARZIALE MAIN · ariete porta; varianti e logistica aperte |
| **S-23** | **Scale d'assedio** | S-03, S-06, S-11: posa su tratti di muro compatibili; attraversamento reale per le unità, con difese e collisioni rispettate. | PARZIALE MAIN · scale d'assalto; integrazione IA aperta |
| **S-24** | **Attacchi con fiaccole a strutture civili e porte, con fire spread** | S-07, S-17, S-25: unità attaccanti raggiungono un bersaglio valido (edificio civile o **portone**), innescano un incendio e utilizzano **lo stesso** sistema di propagazione/danno del fuoco. Il danno al portone **non viene attribuito automaticamente alla torre-porta**. | PARZIALE MAIN · torch/fire; ordini end-to-end aperti |

| **S-25** | **Doppia durabilità della porta (torre-porta + portone)** | S-03, S-05, S-16: ogni accesso con torre-porta/portone ha **due valori meccanici indipendenti**: integrità della **torre/struttura** e integrità del **portone**. Un impatto deve identificare il componente colpito e modificare soltanto la relativa durabilità. La perdita della durabilità del portone apre l'accesso secondo le regole di navigazione, **senza azzerare automaticamente quella della torre**. Comportamento in caso di crollo della torre ancora da definire. | MAIN BASE · portone separato; #61 OPEN |

**Regola di danno confermata (16/10/2026):** attacchi normali corpo a corpo delle unità e **frecce** non diminuiscono la durabilità di **mura o torri** (compresa la struttura della torre-porta). Non basta colpire una struttura: l'azione/arma deve essere compatibile con quel bersaglio. Il **portone è un componente differente dalla torre**; la sua vulnerabilità e la tipologia di attacchi ammessi richiedono regole dedicate, senza inferire automaticamente che ogni attacco normale sia efficace. Gli attacchi incendiari con fiaccola già previsti contro il portone passano da S-17/S-24.

**Criteri di accettazione per S-05/S-16/S-25 (da verificare in implementazione):**
1. Un'unità con attacco ordinario colpisce una muratura o una torre: durabilità invariata; una freccia contro gli stessi bersagli: durabilità invariata.
2. Una sorgente **esplicitamente abilitata** ai danni strutturali colpisce una muratura/torre: viene modificato soltanto il componente effettivamente bersagliato.
3. L'accesso con torre-porta espone due durabilità separate: colpire il portone non sottrae HP alla torre; colpire la torre non sottrae HP al portone senza una regola specifica.
4. L'eventuale distruzione del portone modifica attraversabilità e stato del passaggio, non distrugge per ciò stesso la torre-porta.
5. Il medesimo stato meccanico deve essere osservabile dai sistemi di simulazione, combattimento, navigazione e dalle viste Canvas/WebGL2; QA automatica per casi consentiti/vietati e persistenza delle due durabilità.

**Sequenza tecnica proposta (non modifica le priorità M0–M3):** prima danni localizzati a mura/torri (**S-16**) e contratto unico d'incendio (**S-17**); poi fiaccole e propagazione (**S-24**) e ariete/scale (**S-22/23**) per una vertical slice; quindi mantelletti (**S-18**), mangani/trabucchi (**S-19/20**) e torri mobili (**S-21**) secondo le dipendenze di navigazione, proiettili e protezione.

**Vincoli di integrazione:** usare i sistemi già presenti di Castle/Combat, pathfinding, materiali, tick e persistenza; verificare un'unica fonte di danni/incendi e nessuna duplicazione tra renderer WebGL2 e fallback Canvas. Per passare da IDEA a IN CORSO servono specifica delle interazioni, criterio d'accettazione, QA deterministica e branch/commit di riferimento. La pianificazione delle macchine non implica che il motore d'assedio completo sia già operativo.

**Ambito di partenza consigliato:** vertical slice difesa di una fortezza con **una porta + scorte + guarnigione + danno controllato + resa**. Scale/mastio/assedi multi-accesso sono espansioni testabili successive. Le 12 funzioni di Built Sections discusse includono granaio, magazzino materiali, armeria, scuderie, cucine, officina, caserma, alloggi, cappella, sala comune, sala del trono e tesoreria: funzioni negli edifici esistenti, non necessariamente 12 nuovi edifici.

## Economia feudale e mappa del mondo (triage verificato 22/10)

| ID | Requisito | Dipende da | Stato |
|---|---|---|---|
| F-01 | Bioma determina cap/produttività, con correttivo locale; non elimina completamente beni base | M0/M1 | APERTO · biomi visivi già presenti |
| F-02 | Sviluppo di piccoli insediamenti intorno a poli economici e strade | Village Core + produzione | PARZIALE · nuclei urbani sì |
| F-03 | Capitale feudale raccoglie, immagazzina, trasforma e redistribuisce; castello presidia | M1 + stock | PARZIALE · castello/stock locali sì |
| F-04 | Più feudi versano tributi alla capitale del regno e contingenti militari | F-03 | FUTURO · tributi multi-feudo |
| F-05 | Tributi e rifornimenti importanti viaggiano come convogli con inventario e scorta | F-04 + World nav | PARZIALE · carovane della diplomazia (ex #72) in merge; convogli #55 OPEN, da unificare |
| F-06 | Intercettazione/imboscata carovana passa al Combat; bottino modifica davvero le scorte | F-05 + Combat stabile | FUTURO · trasferimento World→Combat→stock |
| F-07 | Import/export e mercato inter-feudale, eventi economici, eventuale scarsità/prezzi | F-03 + test | FUTURO · mercato locale già presente |

## Combat / world e comportamento

- **C-01 — Pattuglie:** zone controllate, sorveglianza, rotte e visione sensibili a boschi, dislivelli, costruzioni, ora del giorno.
- **C-02 — Unità e ordini:** spostamenti, formazione/ingombri, accesso alle strutture; combattimento, morale, rotta e rincorsa senza attraversare ostacoli.
- **C-03 — Wildlife:** branchi e posture che cambiano con l'ora; evitare aggressività senza causa in situazioni che richiedono neutralità.
- **C-04 — Mobilitazione:** distinguere guarnigione permanente, cavalieri alloggiati al castello e leva temporanea.
- **C-05 — Accoppiamento simulazione:** eventi World→Combat→World e assedi non visualizzati conservano identico esito delle risorse.

La presenza di `src/settlement-combat.js` prova un prototipo tattico, non tutti questi criteri. **Non importare automaticamente** regole da altri videogiochi/progetti.

## Presentazione, accessibilità, pubblicazione

- **X-01 — Renderer e performance:** modulare logica e disegno, usare SVG/Canvas e cache/culling, mantenendo una fonte sola per coordinate, z e proiezione.
- **X-02 — Illuminazione/stagioni:** **codice su main** per color grading meteorologico/stagionale [PR #43](https://github.com/erykwest/CONQUER/pull/43) e luci emissive WebGL2 [PR #47](https://github.com/erykwest/CONQUER/pull/47); **non ancora convalidato** collegamento tattico tra luce e visibilità (riduzione notturna del raggio: proposta).
- **X-03 — Suoni:** tre canali (ambiente, località/oggetti, eventi) con layer clima/stagioni e giornata; audio locale per selezione **oppure zoom ≥30%**, dissolvenze, attenuazione e limite voci. Il thread [Pixabay/Drive](sources/PIXABAY-SOUNDS-2026-10-14.md) riporta 24 MP3 repertoriati ma non ascoltati; gli asset **non sono nel repository/deployment fino a import verificato**.
- **X-04 — QA visuale:** fixture, più rotazioni camera, controlli di occlusione, verifiche manuali descritte, regressioni automatiche.
- **X-05 — Pubblicazione:** pagina CONQUER, devlog, feedback/follower, donazioni opzionali, itch.io; Steam possibile più avanti.

## Nuovi requisiti documentati negli export 12–15/10

Fonti precise: [ECONOMY](sources/ECONOMY-2026-10-12.md), [VISUAL/AUDIO](sources/VISUAL-AUDIO-2026-10-14.md), [MINIMAP](sources/MINIMAP-2026-10-15.md). I codici seguenti non sono implementazioni automaticamente confermate.

- **E-01 — Economia mista:** confermare nell'end-to-end la proprietà *lord* vs capitale L4 aggregato, compravendita delle imprese e scorte con quota 0/25/50/75/100%; **parziale nel codice**, niente agente contabile individuale.
- **E-02 — Filiera e mercato:** fonti `food/wood/stone/metal/equipment/luxury`, oro valuta; varianti pregiate **tag**, non nuovi contatori obbligatori; export solo con domanda/costi reali; **regole e motore base esistono, catena completa da validare**.
- **E-03 — Tempo e feedback militare:** giorno di lavoro → output reale, mercato sabato, riposo domenica, bilanci annuali; assedio/incursione deve interrompere la produzione senza inventari concorrenti.
- **V-01 — Renderer 3D WebGL2 vs sprite:** **CODICE SU MAIN**: castello/scena [db6857c](https://github.com/erykwest/CONQUER/commit/db6857c2af21b4010077107876f59cc300374697) e default WebGL2 con fallback Canvas [cc6830a](https://github.com/erykwest/CONQUER/commit/cc6830ac2b61d6a0769a4e0a9302ab639295caf0). **RESTANO DA VERIFICARE**: confronti ripetibili su cutaway, stati di cantiere, danni, prestazioni RAM/VRAM, e pipeline finale di asset.
- **V-02 — Cache e prestazioni:** misurare 192 voci bitmap e 32 MiB nominali dei compositi, ora confrontando **WebGL2 3D predefinito e Canvas fallback**; identificare VRAM/RAM, eviction e perf prima di creare loader concorrenti.
- **V-03 — Animazioni lavoro popolani:** **MERGED SU MAIN** con sette utensili e fasi contestuali in [#71](https://github.com/erykwest/CONQUER/pull/71); restano QA visiva/performance; accessori stagionali **CODICE SU BRANCH** `feature/seasonal-clothing` (overlay guardaroba, braccio col colore del mantello). Non confondere animazioni con lavoro economico/operai L1 della #55.
- **V-04 — Audio:** streaming musica current+next, SFX e ambience on demand, crossfade, controllo licenze/tracce Suno; **DIREZIONE**, non audio già pubblicato. Fonte SFX distinta: [playlist Pixabay e inventario Drive](sources/PIXABAY-SOUNDS-2026-10-14.md), da verificare file per file.
- **UI-01 — Minimappa + LOD:** **CODICE MERGIATO SU MAIN** il 16/10 via [PR #44](https://github.com/erykwest/CONQUER/pull/44) ([2e7582d](https://github.com/erykwest/CONQUER/commit/2e7582d33575fcbdfa76605a08b09746327457c9)); **DA VALIDARE** nel browser ISO/plan, rotazioni, selezione, fog, mobile e benchmark. Il Building LOD semplificato è nella minimappa, **non** nel mondo 3D principale.

## Requisiti per promuovere un'idea al lavoro

1. Identificare il *contratto/sistema* già esistente da riutilizzare.
2. Dare ID, proprietario di modulo, milestone, dipendenze, criterio di accettazione e test.
3. Verificare se una branch o PR ne contiene già una parte; indicare **HEAD SHA**.
4. Aggiornare la [roadmap](ROADMAP.md) solo se cambia davvero l'ordine delle priorità.
5. Chiudere soltanto con prova riportata in [STATUS.md](STATUS.md).

## Nota voice — 21 ottobre 2026 — priorità per ciclo giocabile

> Annotazione progettuale, **non implementazione né certificazione QA**. Tenere distinte funzionalità su `main`, PR aperte e test superati.

- **Core loop verticale:** territorio e risorse → popolazione e produzione → cantieri e castello → difesa e assedio → conseguenze persistenti e ricostruzione. Obiettivo: una partita completa, non sottosistemi isolati.
- **P0 economia/cantieri:** riconciliare ledger e `State.resources`, resa e calendario agricolo, assegnazione effettiva L1 ai cantieri (PR #55 aperta nello snapshot), consumo reale di risorse e tempo; impedire completamento senza operai.
- **P0 castello funzionale:** collaudare accessibilità, capienze e stock di Built Sections, magazzini, armerie, presidi e percorsi interni; geometria e accessi devono influire sulla difesa.
- **P0 assedio end-to-end:** collegare danni, terrapieni, accessi, blocco rifornimenti, fame, sortite, ripiegamento verso Mastio, conquista/resa e ricostruzione. Le meccaniche isolate già integrate non equivalgono a un assedio completo.
- **QA estensiva:** simulazione headless multi-seed e pluriennale, test di pathfinding e ricalcolo ostacoli, centinaia di scontri/assedî automatizzati, save/load in ogni stato critico, benchmark WebGL/Canvas e carichi simultanei; monitorare spike GPU rilevati in audit.
- **Design ancora da definire:** condizioni di vittoria/sconfitta, progressione della partita, IA strategica avversaria, leggibilità delle cause nei pannelli, recupero dalle sconfitte.
- **Differenziatori:** castello progettato dal giocatore come campo di battaglia fisicamente significativo; insediamenti che emergono da territorio/lavoro; guerra e assedi con conseguenze economiche persistenti.
- **Scope:** rinviare diplomazia avanzata, filiere lunghe, professioni/materiali aggiuntivi e polish grafico non necessario. Feudi/tributi/carovane solo dopo economia locale stabile.
- **Criterio di demo:** il giocatore sviluppa un insediamento, costruisce e rifornisce una fortezza, affronta un assedio con esito motivato e continua nel mondo modificato.

## Nota voice — ordine pubblico, criminalità e giustizia cittadina

> Proposta di design da valutare, **non implementata**. Trattare le punizioni pubbliche come elemento storico-sociale contestualizzato, non spettacolo grafico.

- **Criminalità urbana:** indicatore locale dinamico, influenzato da povertà, disoccupazione, carestie, densità, ricchezza commerciale, presenza di ronde e capacità di applicare le leggi. Distinguere furti, aggressioni, contrabbando e disordini senza simulare ogni reato individualmente.
- **Effetti economici:** criminalità elevata scoraggia l'insediamento di mercanti e artigiani, riduce afflusso di carovane, entrate fiscali e disponibilità di beni; sicurezza e reputazione commerciale favoriscono il mercato. Prevedere inerzia temporale, non variazioni istantanee.
- **Forze comunali:** introdurre guardie civiche o milizia urbana assegnabile a ronde interne, pattuglie delle porte, presidio del mercato, sorveglianza notturna e intervento su disordini; costo in personale, salari ed equipaggiamento; sottrazione di uomini ad altri incarichi.
- **Ordine pubblico leggibile:** eventi e feedback visibili (furto al mercato, commerciante che rinuncia a stabilirsi, pattuglia che interviene), mappa delle zone a rischio, copertura delle ronde e registro delle decisioni.
- **Giustizia e punizioni pubbliche:** possibilità di tribunale/giudizio cittadino, bandi e ammonimenti, multe, gogna, detenzione e — dove coerente con ambientazione e scelte di design — esecuzioni pubbliche. Rappresentazione sobria e non grafica; preferire evento narrativo/animazione distante, senza dettagli cruenti.
- **Conseguenze e compromessi:** sanzioni possono aumentare deterrenza nel breve periodo, ma repressione eccessiva può diminuire consenso, fiducia e immigrazione; efficacia legata anche a legittimità, proporzionalità e capacità amministrativa. Evitare la regola semplicistica 'più esecuzioni = meno crimine'.
- **Integrazioni:** connettere ordine pubblico a popolani, lavoro, economia, commercio, guardie, allarmi, calendario giorno/notte e reputazione cittadina; non creare un minigioco separato.
- **Priorità:** prima modello aggregato di criminalità, guardie/ronde e impatto sul commercio; poi eventi di giustizia e rappresentazione pubblica. QA con simulazioni su più stagioni e test di equilibrio fra sicurezza, costo delle guardie e prosperità.

## Nota voice — filiera alimentare, colture e foraggio invernale

> Proposta progettuale da valutare, **non implementata**.

- **Risorsa cibo articolata:** mantenere `cibo` come categoria aggregata per i bisogni alimentari, distinguendo sotto-risorse **carne, pesce, cereali e ortaggi**. Conservare quantità e disponibilità delle singole categorie per produzione, stoccaggio, consumo e commercio.
- **Colture e raccolto:** i campi producono una risorsa agricola grezza (`crop`/raccolto), distinta dal prodotto alimentare trasformato. Definire per tipo di coltura la destinazione: cereali per alimentazione, foraggio per animali, eventuale semina futura; non assumere che ogni raccolto richieda molitura.
- **Mulino:** introdurre una trasformazione esplicita per i raccolti cerealicoli destinati al consumo umano (raccolto grezzo → prodotto macinato/farina, oppure cereali alimentari secondo la nomenclatura finale), con resa, capacità e tempi di lavoro. La macinazione non deve essere obbligatoria per il foraggio.
- **Pascoli e allevamento:** durante la stagione favorevole il bestiame può pascolare all'aperto; durante l'inverno resta nei recinti/lotti/stalle e consuma scorte di `crop` grezzo destinato a **foraggio**, senza passare dal mulino.
- **Scorte stagionali:** bilanciare raccolto, consumo umano, mangime animale e riserva per semina. Se il foraggio non basta, conseguenze su salute, mortalità e produttività degli animali; impatto successivo sulla disponibilità di carne e altri prodotti zootecnici.
- **Dipendenze:** integrare campi, calendario e inverno, magazzini, mulini, allevamenti, consumo popolazione, mercato e ledger economico unico. Evitare duplicazione tra risorse visuali e contabili.
- **Test richiesti:** simulazioni multianno di semina/raccolta, capacità di molitura, approvvigionamento alimentare e sopravvivenza del bestiame durante inverni lunghi; verificare che i cicli siano sostenibili senza microgestione eccessiva.

## Nota voice — controlli DEV e progressione visiva dei cantieri

> Richieste di sviluppo, **non ancora implementate**. I toggle DEV non devono alterare le regole delle partite normali.

- **DEV — Instant Build:** pulsante/toggle per completare immediatamente cantieri e strutture durante i test, senza attesa del tempo di costruzione; deve valere anche per le stanze e gli allestimenti interni del castello.
- **DEV — No Resource Consumption:** secondo pulsante/toggle indipendente per disattivare il consumo delle risorse durante costruzioni, ampliamenti e allestimenti; combinabile con Instant Build per test rapidi.
- **Tempi di costruzione reali:** le stanze del castello e i loro allestimenti, attualmente istantanei secondo la segnalazione, devono entrare nel normale sistema dei cantieri con durata, costo e requisiti di lavoro, coerenti con le altre strutture.
- **Progressione visiva universale:** tutte le categorie di edifici, sia del giocatore sia delle altre fazioni/insediamenti, devono mostrare fasi costruttive progressive legate all'avanzamento effettivo, non un modello completo che appare alla fine.
- **Progressione visiva — montaggio pezzo per pezzo (prototipo su branch `feature/construction-props`, 2026-10-22):** [`settlement-construction-assembly.js`](../../src/settlement-construction-assembly.js) sostituisce il fantasma traslucido con l'edificio finito tagliato da una quota di cantiere che sale: muratura a corsi interi con l'ultimo corso posato concio per concio; telaio ligneo delle case L2+ in anticipo sul tamponamento; tetto in ritardo (puntoni → listelli → tegole dalla gronda al colmo); al 100% superficie identica all'edificio finito. Sorgenti: volumi del castello (`ConquerCastle3D.structureWorld`), modelli civici Blender, case urbane. Impalcature e gru seguono la quota reale e l'altezza locale di ogni lato (navata vs campanile; gru sul campanile). Provati: torre quadrata T2 H2, chiesa L2, casa L3 (QA statica + browser). Integrato il branch `case` (case L1–L4 con sporto, timpano su strada, torrette d'angolo, abbaini, tettoie): il montaggio usa la stessa costruzione della casa di `settlement-world3d.js` (`ConquerWorld3D.addHouse`, con etichette opzionali), riprovato su L1–L4; torrette d'angolo non provate in cantiere (richiedono incroci stradali). Estese le prove (22/10): torre tonda, porta (varco del passaggio ritagliato, ponteggi solo sui fianchi), muro e palizzata con **avanzamento orizzontale** a tratti lungo l'asse (palizzata palo per palo, geometria ricostruita da `drawPalisadePostLine`), sezione `built` (timpani distinti dal tetto), taverna, mercato. Torri e porte hanno ponteggi **su tutti i lati**: edificio e oggetti sono dipinti come un'unica immagine ordinata per profondità e messa in cache (`ConquerMesh3D.drawCached`), ridisegnata un cantiere per frame; con 10 cantieri il frame passa da ~1 s a 2–6 ms. Restano col fantasma traslucido: torri e porte in legno; camminamento/terrapieno delle palizzate T2/T3 compaiono solo a fine lavori. **Residui:** dettagli 2.5D del castello (finestre, portali, texture) assenti durante il cantiere; mura, porte, `built`, mercato, taverna e case L1/L2 non provati; nessuna animazione di posa del pezzo; nessuna verifica di prestazioni con molti cantieri.
- **Elementi di cantiere animati:** impalcature e ponteggi, gru, carrucole, sollevamento e posa di materiali, lavoratori e attrezzi; comparsa/rimozione per fase e tipologia di edificio, senza animazioni scollegate dallo stato reale del cantiere.
  - **CODICE SU BRANCH `feature/construction-props` (2026-10-22):** kit Blender [`build_construction.py`](../../tools/blender/build_construction.py) → `src/assets/construction-models.js` (scale, campata di impalcatura modulare, cumulo materiali, banco del carpentiere con sega ad arco, banco del tagliapietre, paranco, gru a ruota) e [`settlement-construction-props.js`](../../src/settlement-construction-props.js): fasi `prep` (<12%: materiali e banchi), `raise` (12–90%: impalcatura impilata da terra piano per piano con l'avanzamento sui lati verso la camera (il budget di moduli accorcia le campate, mai i piani bassi), scale per piano, paranco a terra o gru a ruota posata sopra la muratura alla quota raggiunta e rialzata con essa), `finish` (≥90%: solo impalcatura), rimozione al completamento. Pietra/mattoni seguono `masonryMaterial`; carpentiere per legno. QA statica `qa/construction-props-regression.cjs` PASS; smoke browser locale su torre, torre tonda e muro.
  - **RESIDUI:** oggetti statici (nessuna animazione di sollevamento/posa); case e strutture `auto` del villaggio escluse; nessun legame con operai L1 effettivamente assegnati (PR #55) né con le risorse consegnate; geometria della struttura non ancora progressiva (il volume finale semitrasparente avvolge la gru in quota).
- **Integrazione e QA:** sincronizzare percentuale di avanzamento, geometria, operai assegnati e risorse effettivamente spese; verificare che i due toggle DEV funzionino separatamente e insieme, non contaminino i salvataggi normali e permettano il ripristino della simulazione standard.

## Nota voice — tempi di scavo per terraforming e fossati

> Requisito progettuale da implementare; **non indica funzionalità già completata**.

- **Terraforming non istantaneo:** ogni modifica del terreno richiede un tempo di lavoro/scavo proporzionato all'entità dell'intervento; applicare la stessa logica ai **fossati**, oggi segnalati senza tempi di realizzazione.
- **Nessun consumo di risorse materiali:** il terraforming non deve consumare legno, pietra, metallo o altre risorse economiche; il suo costo fondamentale è il **tempo**, deliberatamente elevato.
- **Forte disincentivo alle modifiche estese:** rendere molto onerosi temporalmente scavi e rimodellamenti massicci, così da favorire interventi mirati a rinforzare, proteggere o adattare posizioni strategiche, invece di riscrivere liberamente il paesaggio.
- **Avanzamento effettivo:** collegare la durata a volume di terra movimentata, estensione/profondità e disponibilità di lavoratori, in coerenza con il sistema cantieri; mostrare lo scavo in fasi progressive, senza completamento istantaneo nella partita ordinaria.
- **Modalità DEV:** `Instant Build` può saltare l'attesa per test; `No Resource Consumption` non modifica i tempi di scavo, dato che il terraforming non consuma materiali già di suo.
- **QA:** verificare durata e proporzionalità per fossati piccoli/grandi e lavori di terra, sospensione/ripresa dei cantieri, save/load, navigabilità e aggiornamento delle difese durante e dopo lo scavo.

## Nota voice — meteo con effetti reali su cantieri e lavoratori

> Requisito progettuale da sviluppare, **non implementazione confermata**.

- **Meteo simulato:** condizioni meteorologiche variabili (sereno, pioggia, pioggia intensa, neve, gelo, vento forte) con durata e stagionalità, collegate al calendario già presente.
- **Impatto prioritario sui cantieri:** il maltempo deve **rallentare l'avanzamento effettivo** delle costruzioni e prolungare i tempi di completamento, senza limitarsi a effetti grafici. Intensità e tipo di fenomeno determinano penalità differenti; eventi estremi possono sospendere temporaneamente specifici lavori all'aperto.
- **Lavoratori:** produttività ridotta per attività esterne durante condizioni avverse, distinguendo dove utile i lavori al coperto da quelli esposti; evitare di penalizzare indiscriminatamente tutte le professioni.
- **Terraforming e fossati:** scavi esposti particolarmente sensibili a piogge intense, gelo e neve, sommando l'impatto meteorologico ai tempi già volutamente elevati.
- **Feedback al giocatore:** mostrare causa e peso del rallentamento nei pannelli del cantiere (es. `Rallentato dalla pioggia`) e aggiornare le stime di completamento in modo comprensibile.
- **Modalità DEV:** `Instant Build` deve permettere test immediati anche con meteo avverso; in partita normale il meteo incide sempre sulla produttività.
- **QA/bilanciamento:** simulare cantieri in tutte le stagioni e condizioni, verificare accumulo corretto dell'avanzamento, pause/riprese, salvataggi e assenza di blocchi permanenti; evitare che il clima renda impossibile la progressione.

## Nota voice — spedizioni militari, convogli di rifornimento e accampamenti d'assedio

> Proposta progettuale da sviluppare, **non implementazione confermata**. Riutilizzare dove possibile il sistema esistente di accampamento notturno delle truppe.

- **Invio di contingenti:** introdurre una meccanica per organizzare e spedire contingenti militari fuori dall'insediamento, con destinazione, percorso, composizione, tempi di marcia e ordini di missione, inclusi attacco e assedio.
- **Carri di rifornimento:** consentire carri logistici che accompagnano le colonne militari, trasportando provviste e materiali; scorte finite, consumo durante marcia e permanenza, possibilità di rifornimento e vulnerabilità dei convogli.
- **Due modalità di campo:** distinguere l'**accampamento notturno automatico**, temporaneo e leggero, da un **accampamento militare persistente** che il comandante attaccante può scegliere di insediare vicino all'obiettivo e mantenere durante un assedio.
- **Campo d'assedio costruibile:** offrire un sottoinsieme deliberatamente limitato del Builder: tende/zone di riposo, area deposito e carri, **palizzate leggere**, **torri di avvistamento** e pochi accessi difensivi. Non replicare l'intero catalogo di edifici e fortificazioni del castello.
- **Costruzione e vincoli:** realizzazione progressiva con tempo, lavoratori/soldati assegnati e materiali trasportati o reperiti; la posizione e il perimetro del campo influiscono su visibilità, sicurezza, percorsi e capacità di lanciare attacchi.
- **Assedio integrato:** il campo persistente diventa base operativa dell'attaccante per presidiare il territorio, organizzare sortite/assalti, accumulare rifornimenti e mantenere un blocco; il difensore può tentare incursioni contro campo e carri, interrompendo la logistica.
- **Persistenza e UX:** il campo resta finché non viene smantellato, abbandonato o distrutto; distinguere chiaramente nel comando UI 'bivacco notturno' da 'stabilisci campo d'assedio'.
- **QA:** testare spedizioni, consumo scorte, continuità dei carri, costruzione delle difese leggere, pathfinding di grandi colonne, assalti/sortite, interruzione rifornimenti e save/load durante assedi lunghi.

## Nota voice — navigazione mercantile e militare (orizzonte futuro)

> **Backlog di lungo periodo**, non priorità per il ciclo giocabile attuale; nessuna implementazione richiesta ora.

- **Navi mercantili:** prima versione navale orientata a trasporto e commercio, riutilizzando per quanto possibile le dinamiche logistiche già previste per i carri (carico, scorte, itinerario, trasferimento di risorse, destinazioni, rischio/intercettazione). Capacità indicativa di **circa dieci carri per nave**, valore iniziale da bilanciare.
- **Vincoli di navigazione:** porti e punti d'imbarco/sbarco, percorsi sull'acqua, tempi di viaggio, capacità di carico e collegamento al sistema economico; preferire una prima iterazione senza combattimento navale.
- **Navi militarizzate:** evoluzione successiva con **baliste** imbarcate e trasporto di truppe, inclusi **arcieri e fanti**; imbarco/sbarco, spazio disponibile e supporto alle operazioni militari costiere.
- **Combattimento navale:** riconosciuto come sottosistema complesso (movimento, ingaggi, armi di bordo, unità trasportate e possibile abbordaggio). Rimandare progettazione dettagliata e implementazione a una fase successiva, evitando che blocchi economia, cantieri e assedi terrestri.
- **Sequenza suggerita:** commercio marittimo e navi-cargo → trasporto truppe → armamento e scontri navali. Testare a ogni fase la compatibilità con convogli terrestri, risorse e persistenza.

## Nota voice — varianti regionali e commercio interregionale (lungo periodo)

> **Visione di lungo periodo, non implementata.** Distinguere quattro ambientazioni/istanze di gioco da quattro server fisici: l'eventuale architettura di hosting va decisa solo in seguito, in base a necessità reali.

- **Core comune:** mantenere un unico motore e le medesime meccaniche di base, variando anzitutto asset, materiali, architetture, vegetazione e atmosfera per area geografico-culturale; introdurre solo in seguito differenze leggere di produzione e disponibilità delle risorse.
- **Ambito regionale:** attuale riferimento visivo **Europa centrale**; possibile variante **Europa mediterranea** (Italia/Spagna, già in parte suggerita dagli edifici in `clay`); possibile variante **area araba/mediorientale** con proprio repertorio edilizio e ambientale. La proposta cita **quattro istanze principali**, ma definisce per ora solo tre ambiti: **quarta regione da definire**, senza inventarla.
- **Beni locali ed esotici:** valutare produzione regionale di **vino** e altri beni distintivi, oltre a merci importate come **spezie** e vini di altre regioni; le merci esotiche possono esistere inizialmente solo come prodotti di commercio, senza richiedere una filiera locale completa.
- **Geografia commerciale:** attribuire rilevanza alle rotte marittime e ai collegamenti verso regioni/climi più settentrionali o meridionali; disponibilità, prezzo e convenienza dei beni dipendono da provenienza, accessibilità e trasporto.
- **Architettura e scope:** preferire configurazioni/data pack regionali sopra una simulazione condivisa, evitando quattro fork divergenti del codice. Prima consolidare economia, trasporti e gameplay locale; poi introdurre asset regionali, mercati interregionali e infine eventuali piccole differenze meccaniche.

## Nota voice — revisione urgente pannelli amministrativi e dashboard storiche

> **Priorità alta, richiesta di sviluppo; non ancora implementata.** I grafici devono rappresentare dati reali della simulazione, non valori fittizi.

- **Riorganizzazione pannelli amministrativi:** dashboard leggibili, ispirate ai gestionali strategici, per comprendere rapidamente stato, cause e tendenze dell'insediamento.
- **Economia nel tempo:** grafici storici dei flussi di produzione, consumo, importazioni, esportazioni, scorte, entrate e uscite; evidenziare surplus, deficit e colli di bottiglia per risorsa.
- **Mercato:** andamento nel tempo dei prezzi delle singole merci, disponibilità, domanda/offerta e oscillazioni; distinguere chiaramente prezzo attuale e storico e spiegare quando la variazione è dovuta a carenza o abbondanza.
- **Popolazione:** andamento pluriennale della popolazione con nascite, morti, immigrazione/emigrazione e, se già disponibili nella simulazione, categorie sociali/lavorative; visualizzare crescita o declino e relative cause.
- **Interazione e leggibilità:** filtri per risorsa e periodo, scale temporali coerenti con calendario del gioco, tooltip e indicatori sintetici con collegamento ai dettagli.
- **Prerequisito tecnico:** verificare quali serie storiche esistono davvero; aggiungere raccolta periodica e persistenza di snapshot aggregati solo dove mancano, usando un unico ledger economico affidabile. Evitare grafici che inventino storico o prezzi in assenza di meccaniche reali.
- **QA e prestazioni:** confrontare valori dei grafici con stato effettivo della simulazione, testare salvataggio/caricamento e anni multipli, mantenere basso il costo di aggiornamento UI.
- **Sequenza suggerita:** prima pannelli economia/mercato/popolazione con serie disponibili, poi approfondimenti e strumenti di confronto; la complessità UI può essere contenuta, ma va verificata la disponibilità dei dati storici.

## Nota voice — abbigliamento stagionale e meteo degli abitanti

> **CODICE SU BRANCH `feature/seasonal-clothing` (23/10/2026), non ancora su main.** Scelta: **overlay a strati** sopra la figura procedurale, non skin alternative. Catalogo di 9 capi in `src/settlement-wardrobe.js`, visibile nell'Asset Lab (formato «Abbigliamento»). Restano aperti: QA visiva in partita con molti abitanti, performance misurata, la «temperatura» (oggi solo mese + meteo) e le divise/attrezzi professionali (i soldati non indossano capi stagionali).
>
> - **Pioggia/temporale:** mantella cerata + cappuccio per tutti, in ogni stagione.
> - **Inverno:** mantello per classe (pelle di pecora popolani, lana artigiani, pelliccia mercanti) aperto sul davanti per lasciare visibile la tunica di classe; berretto di pelliccia o cappuccio di lana; con neve tutti col cappuccio.
> - **Estate serena:** cappello di paglia (75% popolani, 45% artigiani, 30% mercanti); niente con la nebbia.
> - **Mezze stagioni ventose/nebbiose:** scialle di lana per circa il 45%.
> - **Colori per classe (tuniche e capi in tessuto):** L1 grigio/beige, L2 verde/marrone, L3 colori primari desaturati, L4 colori primari accesi. Cappucci di lana, mantelli, scialli e mantelle cerate (più scure) prendono la palette della classe ed evitano il colore della tunica; paglia, pelliccia e pelle di pecora restano nei colori naturali. Lavoratori anonimi e brigata antincendio sono L1.
> - **Transizioni:** novembre e marzo vestono ~45% degli abitanti per l'inverno, maggio e settembre ~40% per l'estate; chi indossa il mantello a novembre lo tiene a dicembre. Il meteo cambia per giorno, quindi la pioggia veste tutti insieme.

- **Skin stagionali dei popolani:** in inverno usare pelli, tuniche pesanti e mantelli; in estate cappelli di paglia e tuniche corte/leggere.
- **Pioggia:** aggiungere mantelli antipioggia o coperture appropriate durante le precipitazioni, indipendentemente dalla stagione.
- **Selezione automatica:** variare l'abbigliamento in funzione di stagione, temperatura e meteo corrente, senza richiedere microgestione al giocatore; conservare ruolo e riconoscibilità del personaggio.
- **Integrazione grafica:** riutilizzare animazioni e scheletri esistenti, prevedendo varianti di equipaggiamento/overlay compatibili con movimento e lavoro; evitare cambi istantanei visivamente incoerenti se possibile.
- **Priorità e QA:** miglioramento visivo successivo alla meccanica del meteo; verificare performance con molti abitanti, corrette transizioni stagionali e nessuna interferenza con divise/attrezzi professionali.

## Nota voice — overlay DEV FPS e grafico prestazioni (30 secondi)

> Funzionalità richiesta per il backlog; **non implementata**.

- **Overlay in gioco:** visualizzare in alto a sinistra un contatore FPS aggiornato in tempo reale e un piccolo grafico scorrevole degli **ultimi 30 secondi**.
- **Controllo DEV:** aggiungere un toggle nel pannello DEV per mostrare/nascondere l'overlay senza riavviare la partita; disattivabile per non interferire con l'interfaccia ordinaria.
- **Rilevazione lag:** rendere evidenti cali improvvisi di FPS e picchi di frame time; privilegiare una traccia dei tempi per frame (ms) oppure affiancarla agli FPS per distinguere meglio gli spike.
- **Impatto minimo:** campionamento e rendering dell'overlay leggeri, buffer temporale limitato a 30 secondi e nessun costo significativo quando disattivato.
- **QA:** verificare accuratezza, comportamento in pausa e a differenti frame rate, corretto reset della finestra temporale e funzionamento su renderer supportati.
- Navi: salvare la livrea con la nave quando la flotta verrà persistita (oggi è solo runtime).
- Pescatori: pesce come bene a parte e pescheria al mercato; percorso delle barche che evita moli e altre navi; il pescatore a piedi tra casa e molo.
- Uscite via mare: navi mercantili che entrano ed escono dalle 3 uscite di mare; rimuovere nei salvataggi vecchi la strada già costruita verso il mare.
- Cantiere navale: annullare un ordine; navi straniere e mercantili che usano le uscite via mare.
- Navi mercantili: carovane mercantili L4 via mare quando i viaggi L4 diventeranno fisici.
- DEV: togliere il blocco `Fai arrivare qui` dal pannello del molo (`ConquerFleet.devPierHtml`) quando non serve più.
- Navigazione: evitamento laterale (oggi chi sta dietro aspetta e basta); rotte ricalcolate se un molo viene costruito mentre una nave è in viaggio.
- Navi militari: più battaglie navali insieme (oggi una sola alla volta), scorta dei convogli, comandi dal pannello (segui; Attracca fatto).


### CIRCLE — 2026-10-28
2026-10-28 — CIRCLE skeleton (branch `circle`): domain states, barrier eligibility, compartment/depot contracts, deep-first storage, capture ledger and civilian fallback added. TODO: actual geometry loops, natural terrain impassability, gate/access orientation, siege control, civilian pathfinding, persistence, runtime integration, visual and automated regression.


### CIRCLE — avanzamento 2026-10-29 (branch `circle`)
- **Fatto nel branch:** detector di compartimenti chiusi (fortificazioni complete, scarpate ripide, mare/montagne, terraforming), due settori laterali, cerchie annidate, taglio brecce, accessi gate aperto/chiuso, ponti praticabili, profondità e collegamenti, API `window.ConquerCircle`.
- **Aperto:** verifica visuale e prestazionale su scenari reali; interfaccia debug/overlay; identità persistente dei compartimenti; aggancio a controllo militare/ingressi nemici (scale, torri d'assedio); scelta sicura delle destinazioni di fuga e relativa IA; accessi lato costruzioni, deposito interno per built senza ingresso certo; scorte fisiche e produzione settoriale; QA end-to-end e protezione regressioni di navigazione.
- **Vincolo:** edifici civili, recinti e siepi non chiudono compartimenti; le zone dipinte white/yellow/green non vengono sostituite. Le brecce non implicano automaticamente conquista.


### CIRCLE — stato invaso/sicuro — 2026-10-29
- **Branch `circle` presente:** classificazione militare sulle posizioni reali delle unità, con distinzioni minaccia da scala, infiltrazione sulle mura, invasione a terra, contesa con difensori, allerta e sicuro; readout Combat e API read-only; refresh durante tick, spawn, eliminazione nemici, pennelli/allarmi. Test di controllo, topologia e adapter aggiunti. **Presente nel branch:** `markBreach` conserva un compartimento assediato come `compromised`, non sicuro, fino alla ricostruzione; la presenza nemica lo porta a `invaded` senza conquistarlo.
- **Da completare:** serializzazione e identità stabile tra salvataggi dei compartimenti compromessi (il mantenimento dopo breccia d'assedio funziona solo nella sessione attiva); controllo e cattura confermata, riconquista e ripristino della sicurezza; connessione all'IA ritirata civili e al sistema economico (depositi localizzati, perdita scorte solo alla conquista, produzione residuale), test browser, regressione reale e profiling. Distinguere effetti delle truppe sulle mura da vera occupazione a terra.
- **Non cambiare:** white/yellow/green zone territoriali e gestione della nebbia di guerra non definiscono il possesso militare.


### CIRCLE — prossimo lavoro dopo la conquista (29 ottobre 2026)
- **Fatto solo su `circle`:** certificazione automatica dopo occupazione non contestata per 0,5 giorni di gioco, persistenza `captured`, perdita one-shot delle scorte assegnate alle stanze conquistate, capacità disabilitata fino a riconquista; ricattura dopo 0,5 giorni con difensori presenti, senza restituire le risorse sottratte.
- **Ancora da fare:** A) ritirata progressiva dei civili attraverso i portali effettivamente aperti verso il compartimento contiguo più sicuro; B) produzione residua negli edifici dei compartimenti non invasi e riduzione della manodopera disponibile; C) bottino lato assalitore e pannello logistico per singolo deposito; D) browser QA reale, benchmark performance, ID di settore di lunga durata oltre la ricostruzione procedurale, verifica collisioni/porte e scenari complessi di assedi simultanei.
- **NOTA:** la distribuzione dello stock per stanza è un'allocazione deterministica, non una simulazione di trasporto con popolani; l'economia `ConquerEconomy` e le risorse builder NON sono state fuse.


### CIRCLE — QA baseline 29 ottobre 2026
- **Verificato:** Node 22 CI [run #40912609993](https://github.com/erykwest/CONQUER/actions/runs/40912609993), 65/65 PASS; workflow automatico attivo su `circle`.
- **QA aperta:** prova gameplay browser sulla branch `circle`, assedio contemporaneo di cerchie concentriche/radiali, salvataggi dopo molte campagne, prestazioni della topologia raster e controllo UI in pausa.


## Campi L2 — 05/11/2026

D-051 risolta per scelta dell’utente: campi solo L2. Recupero residuo jobmanager nel branch fix/fields-l2-only; chiusura dopo merge e rimozione della branch storica.

- **FIELD-LEND · CODICE SU BRANCH `fix/idle-peasants` (13/11/2026, [D-FIELD-LEND-261113](DECISIONS.md)):** contadini senza lavoro al campo, rifatta dopo SOC-CLASS-02 (#206, campi L1). Ogni mattina lavorativa il campo chiede solo le strisce ancora aperte (0 in crescita o fuori stagione); gli L1 in più vanno a un altro campo in stagione, poi agli altri lavori L1 (cantieri, taglialegna, carrettieri…) secondo il Job Manager. Al campo si disegnano esattamente gli L1 che l'economia paga lì, uno per striscia; la squadra di fondazione non coltiva. Chi finisce a metà turno rientra a piedi e viene riassegnato la mattina dopo.
  - **DA VERIFICARE:** prova in partita reale (maggio con un cantiere aperto: i contadini L1 compaiono al cantiere; ottobre a striscia finita: rientro a piedi). CI del branch.
  - **APERTO, non in questa PR:** il salario dei campi si paga ancora sul personale presente nel giorno di paga (fuori stagione 0); resa autunnale e calendario fisico restano O-002.

## 2026-11-11 — Integrazione urgente figure-billboards (pre-merge)

Recuperati i cinque commit residui 31cb32d, 2408397, 8e541fd, e4b06cc, 0ff543d sulla base main e4230db. La parte navale precedente era già in #150. Civili, lavoratori, carpentieri e marinai entrano nel depth buffer World3D; atlante 2048 con caselle 64px, 1024 posti, pose condivise, riuso LRU e upload incrementale. Conservati LOD militare, addOutbuilding, ingresso del mastio, arte e guarnigioni. Recuperati layout TEST, cache accesso pozzi, traslazione mesh navi, indice spaziale ostacoli e Trabucco DEV con scenario QA.

QA locale: 165 regressioni deterministiche PASS. Aggiunta prova browser sul painter reale dei civili, occlusione da murature, riuso atlante, picking militare e fallback Canvas; inserita nel workflow Main fixes. Audit Lab completo: 1473 render, 0 errori; rivisti Popolazione, Truppe e confronto browser dietro la torre. Firme di queste categorie invariate; annotata la revisione nella baseline, senza accettare i 184 cambiati locali o i 15 stati tetto nuovi estranei a questa integrazione. Prova browser dedicata PASS. CI remota da completare prima del merge. Nessun nuovo modello, nessuna modifica alle priorità ROADMAP. Restano i limiti originari del Trabucco: non persistito, serventi colpibili solo via API, munizioni non simulate.


## 2026-11-15 — Integrazione PR #199 (pre-merge)

Riallineata UI2 quickfix alla main 6c5ac79; conflitto solo nel diario, mantenute entrambe le voci. PASS locale Builder menu, 5 runtime-integrity test, export Wiki fresco. Browser Chromium PASS: Argilla, barre senza sovrapposizioni a 1024/1180/1440px, saved/error/unsaved (anche errore cloud), nessun pageerror. CI del nuovo HEAD da verificare prima del merge. ROADMAP e DECISIONS invariate: nessuna nuova regola di simulazione.


## 2026-11-15 — Integrazione PR #162 dopo UI2 (pre-merge)

Riallineato il branch regionale alla main a0ed0c7, preservando FIELD-LEND #212 e UI2 #199. Merge automatico senza conflitti di codice; regole regionali e limiti gia documentati invariati. Verifica finale affidata alla CI del nuovo HEAD (suite completa, Sea and pier, browser e Asset Lab) prima dello squash. ROADMAP e DECISIONS invariate rispetto alla PR: nessun requisito aggiunto in integrazione.
