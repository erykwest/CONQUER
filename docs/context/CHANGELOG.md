# Livello 5 — Diario delle variazioni del contesto
### 2026-12-18 — WORKERS-W2 · Anche i cavalieri dal worker (`perf/worker-tiles`, NON MERGE)

- **Cosa cambia nel gioco:** la posa nuova di un cavaliere che ha già una carta la dipinge il worker; il cavaliere tiene la carta finché non arriva.
- **Immagine:** le carte dei cavalieri passano a `OffscreenCanvas` con lo stemma a percorsi. Il cambio è approvato dal product owner il 18/12: a dimensione reale è indistinguibile.
- **Prove:** in `qa/tile-worker-browser.mjs`, 24 pose di cavaliere identiche al pixel tra worker e thread principale. Nuova sonda `qa/perf/knight-tile-compare.cjs`.
- **Documenti:** ROADMAP e DECISIONS invariate.

### 2026-12-16 — WORKERS-W1 · Le pose dei soldati dipinte da un worker nel gioco (`perf/worker-tiles`, NON MERGE)

- **Cosa cambia nel gioco:**
  - un fante che ha già una carta lascia la posa nuova al worker delle tile e la mostra quando arriva, di solito al frame dopo;
  - il thread principale non dipinge e non legge più quei pixel;
  - dietro gli interruttori `ConquerWorld3D.perfSwitch.tileImage` e `tileWorker`, accesi.
- **Immagine:** con l'OK del product owner (16/12), le tile da 128 e 256 px si dipingono su `OffscreenCanvas` e lo stemma del regno è in percorsi Canvas: il leone resta crema. Il worker dà le stesse tile al pixel.
- **Prove:** test nuovo `qa/tile-worker-browser.mjs` nel job `tile-worker` di `main-fixes`; blocco W1 in `combat-anim-regression`.
- **Documenti:** BACKLOG con W2 e due proposte da approvare (W1b, bordo delle carte). ROADMAP e DECISIONS invariate: le due scelte sull'immagine sono registrate nella voce STATUS.

### 2026-12-16 — WORKERS-W0 · Pilota della pittura delle pose dei soldati in un worker (`perf/worker-tiles`, NON MERGE)

- **Cosa fa il pilota:** un worker carica i pittori delle figure del gioco e dipinge le pose dei soldati su un `OffscreenCanvas` su CPU. Il gioco non lo usa ancora.
- **Risultati:**
  - identico al thread principale su `OffscreenCanvas` per tutte le pose senza lo stemma del regno; lo stemma differisce perché nella pagina è vettoriale;
  - il canvas della pagina differisce da `OffscreenCanvas` sullo 0,18% dei pixel;
  - la pittura nel worker costa 0,12–0,56 ms per tile, contro 0,8–2,25 ms sul thread principale;
  - durante la pittura nel worker il processo GPU non lavora di più.
- **Documenti:** due decisioni sull'immagine da prendere prima di W1. ROADMAP e DECISIONS invariate.

### 2026-12-16 — STANDARD-WIND · Un solo vento per tutte le bandiere (`fix/standard-wind`)

Gli stendardi volano dal lato sottovento del vento della mappa, come le bandiere delle navi e delle torri, invece di girare con l'araldo; i pennoni delle tende e delle tribune degli eventi e degli accampamenti girano sottovento attorno all'asta invece di seguire la tenda. Regola registrata in DECISIONS (`D-WIND-261216`); ROADMAP invariata.

### 2026-12-15 — MAIN-THREAD-LOAD · Meno carico sul thread principale nelle battaglie grandi (`perf/main-thread-load`, unita su main il 16/12/2026, PR #341, squash `b027a4a3`)

- **Cosa cambia nel gioco:**
  - **Nebbia:** la nebbia di guerra è accesa di default in combattimento e lo spegnimento passa nel pannello DEV (D-FOG-261215).
  - **Battaglie grandi:** gli allarmi non confrontano più ogni intruso con ogni osservatore. Una griglia spaziale condivisa sceglie i bersagli degli arcieri e risponde a «chi vede chi». Le carte dei soldati sono istanziate. Una istantanea per tick in array tipizzati prepara worker e GPU.
  - **Risultato** a 980 uomini con nebbia accesa e mischia che tiene: da 12,6 a 16,0 FPS nella vista larga e da 9,2 a 14,9 nella vicina; a 1960 uomini da 7,5 a 17,0 e da 6,9 a 15,6.
  - **Equivalenza:** gli stessi allarmi, bersagli e viste sono verificati da test di equivalenza; le stesse immagini da `qa/perf/pixel-ab`.
- **Pilota GPU della visibilità in WebGL2:** non è caricato dal gioco; la decisione su WebGPU («non ora», confermata il 16/12; si procede sui worker) è in D-GPU-COMPUTE-261215.
- **Strumenti di misura:** in `qa/perf/`, fuori dalla CI.
- **Documenti:** ROADMAP invariata; DECISIONS con due voci nuove (D-FOG-261215 e D-GPU-COMPUTE-261215, entrambe decise).

### 2026-12-15 — BATTLE-AI · IA di battaglia, generale e comandi dei reggimenti (`feature/battle-ai`, PR 331, NON MERGE)

IA di reparto portata da COFFEE_BATTLES (attitudini, bersaglio fisso, carica, inseguimento, morale di reggimento e panico), generale IA (dottrine, ali/centro/riserva, ritirata generale al 50%, assedio per settori), nebbia di guerra (reggimenti 25 U, generale 45 U), ritirata dalla mischia come fuga con vantaggio di chi insegue nelle regole, layout di prova CAMPAL·IA, barra comandi a icone in basso a sinistra. DECISIONS aggiornate nelle note di STATUS del combattimento; ROADMAP invariata.

### 2026-12-14 — TOP-VIEW · Unità viste dall'alto in Plan view (`feature/topdown-units`)

In Plan view le unità non sono più carte viste di fianco: cerchietti per soldati e civili, cavallo stilizzato con il cavaliere per le unità a cavallo. ROADMAP e DECISIONS invariati.
### 2026-12-10 — HERALDIC-STANDARDS · Stendardi araldici dei reggimenti (`feature/heraldic-standards`)

Gli stendardi portano l'arme completa con la carica, dipinta subito dai dati araldici condivisi (come le bandiere delle navi) e mossa con l'onda delle navi; forma del drappo e icona dorata in cima all'asta per ruolo (tavola del 09/12, colonna A); i nemici hanno un'arme di fazione (E2). Scelte confermate dall'utente il 14/12 e registrate in DECISIONS (`D-STANDARDS-261214`). Restano tile in cache. ROADMAP invariata.

### 2026-12-09 — URB-HEAT-02 · Heatmap nel Builder (`feature/house-archetypes-d1d3`)

Le heatmap urbane diventano visibili dal pannello DEV, calcolate dalle strutture della partita; nessun effetto sul gioco. ROADMAP e DECISIONS invariate.

### 2026-12-09 — HOUSE-ARCH-03 · Archetipi casa come regole (`feature/house-archetypes-d1d3`)

Gli 8 archetipi ceto × densità diventano regole applicate alle piante procedurali delle case, che conservano dimensioni e forma per lotto. Solo Lab e anteprime; case in partita invariate. Nuova decisione in DECISIONS non ancora scritta; ROADMAP invariata.

### 2026-12-04 — DEV-MENU · Menù DEV a sezioni collassabili (`feat/dev-menu-collapsible`)

Il pannello DEV passa a 7 sezioni `<details>` (Costruzione e mappa, Combattimento, Navi, Luce/stagione/meteo, Grafica, Audio e musica, Diagnostica); testi esplicativi spostati nei tooltip; stato aperto/chiuso salvato in `localStorage`. ROADMAP e DECISIONS invariate.

### 2026-11-27 — ANIMAL-VIEWS · Animali 2D in 8 viste (`feature/animal-views`)

Gli animali 2D ottengono le 6 viste fuori profilo con la pipeline Blender della PR 314 (asset generato ~1 MB); al passo e fermi la card del mondo 3D sceglie la vista dalla direzione. ROADMAP e DECISIONS invariate.

### 2026-11-27 — WORK-VIEWS · Lavori in 8 viste (`feature/work-views`)

Le animazioni di lavoro passano dal profilo sinistra/destra alle 8 viste per costruttori, boscaioli, cavatori, cantiere navale e campi; il disegno di lato resta per chi non passa una direzione. ROADMAP e DECISIONS invariate.

### 2026-11-27 — CIVIL-VIEWS · Popolani in 8 viste (`feature/civil-views`)

Popolani, bambini, dame e leva ruotano come i fanti (S invariata), con il guardaroba che nasconde da dietro i capi frontali. Il verso viene dal cammino reale della figura. ROADMAP e DECISIONS invariate.

### 2026-11-27 — FOOT-VIEWS · Fanti in 8 viste (`feature/foot-views`)

I fanti a piedi passano dalla sola vista frontale a 8 viste, ruotando in tempo reale le forme della grafica approvata (S invariata). Direzione presa da percorso/nemico in battaglia e dal giro delle pattuglie sulle mura. Voci Lab e regressione nuove. ROADMAP e DECISIONS invariate.


### 2026-11-27 — WAGON-VIEWS · Carri in 8 viste con collider (`feature/wagon-views`)

Carretto, carro e carrozza seguono la strada in 8 viste: il profilo resta il disegno 2D, le altre 6 sono lo stesso veicolo costruito in Blender dai numeri del pittore (ruote che girano, tiro che cammina, conducente) con il carico come layer. Collider a scatola sulle card dei veicoli. ROADMAP e DECISIONS invariati.

### 2026-11-25 — MESSENGER-CARD · Il messaggero a cavallo è una card World 3D (`fix/messenger-card`)

Il messaggero del corriere e dei relay delle torri-vedetta era fermo e di profilo, senza collider: regressione dell'overlay 2D, con il passo sul clock di gioco. Ora è una card World 3D (`ConquerMounted2D.card`) con collider a scatola orientata, passo in tempo reale e 8 viste: E/W sono il disegno 2D approvato, le altre 6 lo stesso disegno costruito in 3D parte per parte in Blender e ritracciato (`tools/blender/`, `src/assets/mounted-views.js`). Lo stesso per i cavalieri in battaglia, con gualdrappa, crinet, mantello, lancia (anche in resta in carica) e i layer di elmo, scudo e cimiero. Collo dei quadrupedi chiuso da un terminale arrotondato (niente taglio dietro la nuca). Nuova `qa/messenger-card-regression.cjs`, registrata in `combat-regression.yml`. ROADMAP e DECISIONS invariati: correzione di comportamento visivo.

### 2026-11-27 — MOUNTAIN-FACETS-261127 · Neve e costoni sfaccettati (`feat/ragged-terrain-edges`)

Integrata la PR 318. Il confine tra roccia e neve delle montagne non e piu una retta: si spezza in denti irregolari, scende nei canaloni e risale sulle creste. Costoni al piede e placche di roccia in vetta sono sfaccettati in triangoli di toni diversi. Solo resa grafica. ROADMAP e DECISIONS invariate.

### 2026-11-27 — MOUNTAIN-STAR-CRAGS · Montagne a stella con costoni di roccia

`feature/mountain-star-crags`: la base delle montagne passa da poligono quasi circolare a stella irregolare (4–6 braccia, creste e valli alternate con variazione casuale). Costoni di roccia riusando la grafica delle cliff: fascia frastagliata al piede su circa un terzo delle facce, con ghiaione di massi, e placche di roccia nuda alte sulla punta. ROADMAP e DECISIONS invariate: modifica solo visiva del paesaggio. QA: `mountain-density`, `regional-surroundings`, `p1-terrain` PASS in locale.

### 2026-11-27 — TERRAIN-EDGES-261127 · Bordi frastagliati di rupi, boschi e coste (`feat/ragged-terrain-edges`)

Strati delle colline senza sbalzo: il pendio di un livello non esce dal livello sottostante. Attorno alle rupi, ai margini dei boschi e lungo spiagge e scogli i passaggi di materiale sono frastagliati (profilo irregolare, nessuna sfumatura), con sassi, ciuffi d'erba e cespugli 3D che seguono la stagione; tra scogli e spiaggia la roccia si spezza a denti con lastre sulla sabbia. Solo resa grafica: alberi, percorribilita e zone costiere invariati. ROADMAP e DECISIONS invariate. QA: regressioni di rilievo, boschi e coste PASS in locale; CI remota da verificare.

### 2026-11-26 — DEV-FREE-RESTYLE · Restyle gratis in DEV (`feat/dev-free-restyle`)

Con freeBuild o fastBuild DEV attivi, il cambio globale dello stile delle merlature e della pendenza dei tetti di torri e porte è gratuito (preventivo vuoto in `crenelRestyleQuote`/`roofPitchQuote`) oltre che immediato. Nessuna regola di gioco cambia fuori dalle modalità DEV. ROADMAP e DECISIONS invariate. QA: roof-pitch e battlement-parapet regression PASS in locale.


### 2026-11-25 — SIEGE-HEIGHTS-261125 · Macchine d'assedio alle nuove altezze dei muri

`fix/siege-heights`: src/assets/siege-engines-model.js rigenerato in Blender 4.4 da tools/blender/build_siege_engines.py con le WALLS della griglia (H1 1,15, H2 2,35): cambia solo la torre d'assedio di livello 2 (camminamento 2,35, ponte 2,50, cima di combattimento 3,28, base 0,25 più lunga con ruote e serventi spostati). Tolto l'adattamento a runtime (fitAssaultTowers). Torri d'assedio: L1 con piano di base e ponte, senza parapetto posteriore in cima; L2 con piano di base, un pianerottolo intermedio, ponte e cima di combattimento (build_siege_engines.py). Scala d'assalto invariata, solo per H1: test aggiornato al limite H2 2,35.

### 2026-11-24 — UI-BUILDERICON-02 · Colori legacy delle icone del Builder (`fix/builder-icon-color`)

Ripristinato l'aspetto precedente a #284: tasti marroni (`--btn`) con icona beige; gli SVG neri sono tinti via `filter` CSS, scuri sul tasto selezionato arancione. Selettore Pietra/Argilla della Configurazione: solo icona della risorsa, nome nel tooltip. Rimosso lo sfondo beige chiaro (`#e8ddc6`) da tasti e glifi delle opzioni. SVG invariati, quindi audit del Lab non necessario. ROADMAP e DECISIONS invariate. QA: builder-menu-regression PASS in locale; CI remota non eseguita.

### 2026-11-25 — GRAPHSCHIC · Palette GRAFICA: bordi e gradienti (`GRAPHSCHIC`)

Nuova palette GRAFICA nel Profilo (tab Generale, pulsante «Apri palette GRAFICA»), con due interruttori: Bordi (contorni scuri per faccia) e Gradienti (pareti più scure alla base). Preferenze locali in `localStorage` (`settlement-graphics.js`), non fanno parte della partita; con le opzioni spente l'output è identico. Applicate alle torri (`settlement-castle3d.js`) e alle prisms (`settlement-world3d.js`). Il cambio si applica subito, senza reload (verificato: 672 linee spente, 5472 accese). Nessuna regola di gioco cambiata. Verifica visiva fatta in gioco, non nell'Asset Lab, su richiesta esplicita.

### 2026-11-24 — TOWER-FRAMED-TOP · Framed top per le torri quadrate W3

`feature/framed-top-towers`: le torri quadrate in pietra W3 (L2+) possono avere l'ultimo piano a graticcio, leggermente a sbalzo e sempre con tetto a falde; costa la torre un livello più bassa più 45 legno; resiste come la pietra ma il piano in legno brucia e, consumato, la torre perde quel piano. Anche le sezioni costruite W1 L2 possono avere il P1 a graticcio a sbalzo (anche sui lati corti). Al P0 delle sezioni W1 standard porta e finestre doppie sul lato cortile al posto delle feritoie. Camini delle sezioni W1 dimezzati; nel Lab mura e sezioni rispettano le lunghezze massime del gioco. Nuova torre lignea a telaio H3: sopra la H2 un P3 a graticcio intonacato a sbalzo con tetto a falde senza parapetto. Nuova `qa/tower-framed-top-regression.cjs`.
### 2026-11-25 — PLACEMENT-GHOST · Torna il ghost dell'edificio nel piazzamento

`fix/placement-ghost-3d`: dopo il ritiro del 2.5D (#204) l'anteprima di piazzamento era solo un prisma tratteggiato. Ora mostra l'edificio finito World 3D traslucido sopra l'impronta, evidenziata solo a terra; le parti in muratura del castello (torri, porte, mura, sezioni) prendono la mesh dalla sorgente dell'assemblaggio di cantiere. ROADMAP e DECISIONS invariati: ripristino di un comportamento visivo.
### 2026-11-24 — TOWER-HILL-BASES · Torri sul bordo collina, basamenti esterni di mura e sezioni (`fix/tower-hill-bases`)

Nuova regola (D-TOWER-SUMMIT-261124): su un pendio la porta a terra di una torre indipendente è rivolta verso la cima e si apre sul pianoro alla quota del pavimento; il piazzamento ruota la torre (quadrata a quarti di giro, rotonda libera, D isolata con la porta posteriore a monte) e rifiuta i siti con la soglia sul pendio. Il pavimento si legge sotto il corpo della torre (contrafforti e scarpa non lo alzano). Basamenti su pendio: contrafforti fino al terreno (sezione −30%, sfalsati sulla porta delle rotonde), scarpa 10° che continua giù dal pendio e si apre davanti alla porta. Mura e sezioni costruite: variante `baseStyle` (standard / contrafforti ogni ~1U / scarpa 10°) solo sul lato esterno, anche sui muri a gradoni. Scala in muratura del mastio nel materiale della torre (stonecolor/laterizio); ponte levatoio senza `progress` disegnato a riposo. Lab: famiglia «Torri su bordo collina» (27 varianti). Test: `qa/tower-summit-entrance-regression.cjs`. ROADMAP invariata; DECISIONS: nuova D-TOWER-SUMMIT-261124.

### 2026-11-24 — UI-INSPECTOR-SLIM · Inspector compatto (`feature/inspector-slim`)

Inspector legacy degli edifici (`renderFunctionPanel`) snellito: nome dell'edificio nel titolo (niente riga «Selected»), via costo di costruzione degli edifici finiti, riga «Rooms», note «skeleton/prototype» e step 0/23; spiegazioni nascoste dietro il tasto ⓘ (`.legend.live` resta per lo stato corrente); motivi dei tasti disabilitati nel tooltip; tasti alti 24px, etichette brevi in italiano; test d'assedio solo con DEV attivo. Lista icone in `docs/inspector-icons.md` e prompt di generazione in `docs/inspector-icons-prompt.md`. Nomi delle risorse sostituiti da icone (`resIcon`, nome nel tooltip) nell'inspector e nella barra in alto. Logistica del castello spostata in Profilo › Scorte (card «Rifornisci il castello»); test ascia/ariete/trabucco spostati nel pannello DEV (Assedio · test sulla struttura selezionata); le stanze restano nell'inspector. ROADMAP e DECISIONS invariate: solo presentazione, nessuna regola nuova. QA locali PASS (panels, builder-placement, cutaway-floors, snow-scale-rooms, shops-l3, caserma-avamposto, wall-patrol, falconry, refactor-app-population); CI remota non eseguita.

### 2026-11-24 — ROOM-ANIM-AUDIENCE · Udienza nella Sala del trono

`feature/cutaway-night-banquet`: nelle sale lunghe il trono sta sulla parete corta in fondo, con la passatoia per tutta la sala e senza tavoli; di giorno i postulanti fanno la fila, uno alla volta si inginocchiano davanti al signore che risponde, poi escono lungo il lato. ROADMAP e DECISIONS invariate.

### 2026-11-24 — ROOM-ANIM-NIGHT/BANQUET/SHELTER · Notte, banchetto e rifugio nelle sale comuni

`feature/cutaway-night-banquet`: di notte (anche col tramonto invernale) personale e abitanti delle stanze del castello non si animano; banchetto nella Sala comune con commensali seduti, cibo in tavola (modelli Blender), dame, giullare e musico, camino acceso; numero di tavoli in funzione della superficie, tavoli da 4,4 m nelle sale W2. Allarme rosso: rifugio in ogni Sala comune (mastio per primo) con capienza 3× il banchetto, parametro Rifugio nel pannello Castello e avviso quando serve nuovo spazio. Lab: sezioni costruite e long house a 4U/6U. DECISIONS: nuova D-SHELTER-261124 (rifugio in ogni Sala comune, capienza 3× il banchetto, notte, tavoli lunghi W2); ROADMAP invariata.
### 2026-11-24 — WALL-SHEDS-261124 · Lean-to come upgrade, tettoie e scatter addossati

`fix/wall-heights-follow-towers`: il lean-to non si costruisce più da solo (tolto il pulsante della barra): è un upgrade del muro dal pannello (Nessuno/Legno/Pietra/Mattoni), se ne va col muro (rimborso) ed esclude la scala del camminamento e viceversa. Tettoie aperte su pali automatiche lungo la faccia interna dei muri finiti senza scala (settlement-wall-sheds.js, modello delle tettoie dei cortili L3+): da 0 a 4 per muro, misure variabili, 30% in paglia, evitano il tratto del lean-to. Scatter nuovo contesto «wall»: oggetti appoggiati (profondità reale del modello + 1,5 cm) alla faccia interna dei muri e delle sezioni costruite, al fronte dei lean-to e sotto le tettoie.

### 2026-11-24 — WALL-STAIRS-261124 · Scale del camminamento a gradini, addossati

`fix/wall-heights-follow-towers`: le scale del camminamento non sono più un modello scalato con l'altezza del muro: gradini pieni di alzata fissa (~0,18 U, pedata 0,28), pianerottolo d'arrivo a filo della sommità del muro. H1: una rampa lungo il muro. H2: rampa sul lato interno, pianerottolo intermedio a metà altezza esteso fino al muro, rampa di ritorno contro il muro che parte dal bordo del pianerottolo. Colori dal muro (PAL.stone mappato dal renderer: famiglie di pietra, clay, mattoni). Niente più corrimano sopra il cammino. L'addossato è rifiutato su un muro che ha la scala (stessa faccia interna).

### 2026-11-24 — WALL-GRID-261124 · I livelli torre comandano le altezze dei muri

`fix/wall-heights-follow-towers`: le torri in pietra hanno una griglia unica di piani: piano terra basso, P1 a 1,15 e poi piani da 1,20 (1,15 / 2,35 / 3,55 / 4,75), terrazza all'altezza della torre (invariata). Una torre di livello L ha L+1 piani nel cutaway. I muri prendono il camminamento dalla griglia: H1 = P1 (1,15, invariato), H2 = P2 = terrazza della torre L1 (2,35, prima 2,10). Rimosso il ballatoio interno delle porte H1 (landingSpecs/landingsWorld); ogni piano senza stanza ha comunque la sua scala a pioli. Torre d'assedio L2 alzata a 2,35 (fitAssaultTowers in settlement-siege-engines3d.js; build_siege_engines.py aggiornato). Porte: i piani sopra il passaggio seguono quelli della torre sopra il camminamento H2. Verifica visiva di tutte le forme: anche le semitorri seguono la griglia (prima H·k/L), le porte in pietra hanno P1 a 2,35 e piani da 1,20 anche senza torre accanto, la porta piccola sale a 2,65 (L1) / 3,85 (L2) per restare 0,30 sopra il muro H2.

### 2026-11-19 — HARDEN-261119 (branch `fix/main-hardening-20261119`, non merge)

Hardening su base main `168b993b`: blocco scritture cloud senza lettura riuscita, errori di salvataggio locali/CAMP non mascherati, gestione rejection cloud, esclusione Asset Lab, barra risorse con nodi di testo. 11 nuovi test comportamentali nel workflow Runtime integrity; 5 test runtime e 15 suite locali PASS. [Rapporto e limiti](../HARDENING-2026-11-19.md). ROADMAP e DECISIONS invariate: nessun nuovo contratto di gameplay o priorità.
### 2026-11-24 — Acqua dolce garantita e argilla in Palude

Allineamento a main `aca8c3bd` con icone Builder e aggiornamento della relativa etichetta accessibile nel catalogo. Ripetuti freshwater, industrie, menu Builder e Wiki dopo la risoluzione dei conflitti.

Branch `fix/territory-clay-stone-access`, base main `fe665fe`. Le nuove mappe ricevono un piccolo stagno quando manca una sponda interna utilizzabile per una cava nella whitezone. La Palude consente cave argilla su qualsiasi terrazza asciutta edificabile. Aggiornati aiuti Builder, scheda cava e catalogo Wiki. Aggiunta regressione su generazione e piazzamento reale alla CI. Decisione D-CLAY-WATER-261124. Roadmap invariata.

### 2026-11-24 — BARTIZAN-COUNT · Numero di garitte selezionabile

`feature/bartizan-count`: le torri T3 con garitte scelgono quante metterne (1–4, default 4 come prima); con 2 stanno sulla diagonale, con 3 resta libero un angolo. Tiratori di conseguenza.


### 2026-11-24 — SPRING-FLORA · Primavera: fiori, sottobosco e disgelo (`feature/spring-flora-thaw`)

Primavera più distinta dall'estate: un albero su tre ha la chioma fiorita (pallini di un colore per albero, dodici disposizioni per tipo, scelte per pianta); tutti i cespugli fioriscono con sprite dedicati. Sottobosco marrone a marzo, verde da aprile; fiori nei prati dal 1 marzo. Disgelo: da 22 febbraio sottobosco marrone e niente neve (fase `thaw` di `winterPhase`), neve fino al 21 febbraio; chiome spente dall'1 all'7 marzo. DEV: selettore del mese. ROADMAP e DECISIONS invariate: aggiustamento visivo e del calendario invernale, nessuna regola di gameplay nuova. QA: controlli sintattici e timeline verificata in locale; CI remota non ancora eseguita.

### 2026-11-19 — UI-BUILDERICON-01 · Icone medievali geometriche nel Builder

`buildericon` da `67a1b1e8`: sostituiti i glifi outline del Builder con 52 SVG specifici e icone complementari nere su trasparenza; superfici chiare e selezione arancione. Aggiunti al Lab 72 SVG in Interfaccia / Icone Builder; audit mirato 72/72 senza errori o avvisi e baseline aggiornata dopo revisione. Regressioni del Builder e QA Chromium desktop/mobile PASS in locale; CI remota da eseguire. Nessun merge/deploy; roadmap, contratti di gameplay e decisioni esistenti invariati.
### 2026-11-24 — UP-INNER-TOWER · Torretta centrale sulle torri W2/W3

`feature/upinnertower`: nuovo upgrade delle torri in pietra W2/W3 con merli o caditoie, «Torretta centrale» rotonda o quadrata (indipendente dalla forma della torre), un piano, larga quanto la torre del taglio inferiore, con tetto a punta. Esclude tetto interno, arma e pira; toglie il bracere. Non è nel menu di costruzione. La torretta è un piano in più con una stanza assegnabile, che si apre nel cutaway piano per piano. Ammessa anche sulle torri a falde (piramide/cono): il tetto si tronca intorno alla torretta. 6 voci nel Lab, test in `qa/tower-up-inner-tower-regression.cjs`. ROADMAP e DECISIONS invariate.

### 2026-11-20 — SHOP-L2-ROOMS · Piano terra L2 come casa-bottega

`feature/shops-l2-rooms` (base `feature/shops-l3-advanced`, #293): il cutaway delle botteghe L2 ha stanze proprie (`LAYOUTS_L2`): bancone su strada lontano dalla porta, angolo della famiglia (focolare con paiolo, tavolino, due sgabelli) sul fondo del lato bancone, postazione compatta del mestiere sul fondo del lato porta; passaggio dalla porta libero. Le case L3 tengono la bottega completa. Baseline del Lab aggiornata per i 21 render «Botteghe L2». ROADMAP invariata; DECISIONS: completa D-SHOP-L3-261119 (stanze L2).
### 2026-11-20 — WINTER-PHASES · Inverno in quattro fasi, blizzard, neve a retino

`feature/winter-phases`: l'inverno (1 dic – 28 feb) ha quattro quarti: alberi e cespugli spogli con sottobosco marrone, due quarti di neve a terra, poi spogli con sottobosco verde e senza neve; con meteo neve, in qualunque giorno d'inverno, è blizzard (neve a terra e retino di neve sui rami). Alberi spogli con rami secondari; neve a retino su rami, cespugli, pini e cenge; versante della montagna bianco con neve a terra; scarpate ripide in roccia nuda; neve sui sassi di riva e costa. Pini 75% e 1,5x, boschi 1,3x, sottobosco 2x; cespugli di riva 2D legacy al posto dei modelli 3D; billboard 3D con profondità verticale. Test in `qa/winter-phases-regression.cjs`. ROADMAP e DECISIONS invariate.

### 2026-11-18 — MSG-FEED-261118 · Messaggi e notifiche anche nella UI classica

`fix/messages-notifications`: gli avvisi di UI-ALERTS-01 (#256) comparivano solo con `?ui=2`; ora pila di avvisi e diario degli eventi sono montati anche nella UI classica (default). «Mostra sulla mappa» centra la camera (`ConquerGame.commands.focus`), anche sul punto dove aspetta il messaggero; nessun doppione nel diario dopo un ricarico. Test end-to-end watcher → feed in `qa/ui-alerts-regression.mjs`. ROADMAP e DECISIONS invariate: correzione della consegna di UI-ALERTS-01, nessun contratto nuovo.

### 2026-11-19 — SHOP-L3-ADV · Botteghe avanzate L3 (D-SHOP-L3-261119)

`feature/shops-l3-advanced` (base `fix/cutaway-shops`, #277): le case L3 dei mercanti aprono botteghe avanzate con due artigiani L2 assunti (secondo adulto delle case L2 più vicine), produzione ×2,5 (×1 con un solo artigiano, ferma senza), salari agli L2 e margine al mercante L3. Cutaway, fronte su strada, tragitto degli artigiani verso la bottega (banco e bancone), ispettore su L3 e L2, Lab (famiglia «Botteghe avanzate L3», 21 render in baseline). Nuova `qa/shops-l3-advanced-regression.cjs`. DECISIONS: nuova D-SHOP-L3-261119. ROADMAP invariata.

### 2026-11-18 — SHOP-CUT-261118 · Botteghe del cutaway di nuovo funzionanti

`fix/cutaway-shops`: dopo SOC-CLASS-02 (#206) le botteghe stanno sulle case L2 (artigiani), ma il cutaway, il fronte su strada (vetrina, insegna) e l'artigiano al banco chiedevano ancora una casa L3, e l'ispettore mostrava la bottega solo sulle L3 («no workshop yet» per sempre). Ora seguono la classe L2 di ConquerCommerce; voci del Lab rinominate `bottega-l2-*` (famiglia «Botteghe L2») e baseline dell'audit aggiornata per i 21 render. ROADMAP e DECISIONS invariate: si applica la decisione esistente di SOC-CLASS-02.

### 2026-11-18 — Microfix: posti per arcieri sulla torre di vedetta

`fix/watchtower-slots`: la torre di vedetta lignea aveva 0 posti per arcieri; ora ne ha 2 sul ballatoio (1,46 U), assegnabili dal pannello e usati dal combattimento. Nuova `qa/watchtower-slots-regression.cjs` nel workflow `tower-variants-regression`. ROADMAP e DECISIONS invariate: correzione di un contratto esistente (ogni torre finita con un piano di tiro ha posti), nessuna decisione nuova.

### 2026-11-18 — WOOD-GATE-SLOTS-261118 · La porta in legno ha uno spazio stanza

`fix/wood-gate-slots`: la porta in legno (fissa H1) aveva 0 spazi stanza perché `functionCapacity` dava alle porte `livello − 1`. Ora ha 1 spazio sul ponte di combattimento sopra il passaggio (la porta in pietra L3 ne ha 2), con le regole delle porte in pietra (caserma, armeria sì; prigione, stalle, bottega no). Nuova `qa/wood-gate-slots-regression.cjs` nel workflow `gate-six-sockets-regression`. ROADMAP e DECISIONS invariate: correzione di una regola, nessun contratto nuovo.

### 2026-11-18 — PAL-W1-SLOPE · Palizzate W1 sui fianchi delle colline

`fix/palisade-w1-slopes`: le palizzate W1 si costruiscono su pendii dolci e scoscesi (prima ogni palizzata voleva un terrazzo piano); W2-W3 restano solo in piano, anche come upgrade. Paletti 3D e di cantiere poggiati sul terreno più basso sotto ciascuno. Nuova `qa/palisade-slope-regression.cjs`. ROADMAP e DECISIONS invariate.

### 2026-11-18 — ROAD-ACCESS-261118 · Strade secondarie per ogni edificio

`fix/secondary-roads`: le strade secondarie di accesso erano limitate a case, campi e civici; ora ogni edificio con ingresso (anche taglialegna, cave, miniere, mulini, depositi) è collegato alla rete principale tramite la regola unica `structureNeedsAccessRoad`. Nuova `qa/access-roads-regression.cjs` nel workflow `road-magnet-regression`. ROADMAP e DECISIONS invariate: correzione della regola esistente, nessun contratto nuovo.

### 2026-11-18 — FIX-MILL-HILLS-261118 · Il mulino a vento si costruisce sulle colline

`fix/mill-hills`: il mulino a vento accetta ogni terrazza piana di collina (H+1, H+2, H+3 in cima), non più solo H+1, ed è posato all'altezza della terrazza; resta escluso dalla pianura H0 e dai pendii. Mulino ad acqua invariato (riva di fiume o torrente). Nuova `qa/windmill-hills-regression.cjs` su colline procedurali reali. ROADMAP e DECISIONS invariate: correzione di una regola di posa, nessun contratto cambiato.

### 2026-11-18 — WARDROBE-CAL-261118 · Guardaroba stagionale e calendario

`fix/seasonal-wardrobe`: verificato che il guardaroba dei popolani segue il calendario a runtime; corrette le folle delle feste e della giostra (pittore senza guardaroba) e le chiavi delle carte 3D senza abito (feste, giostra, tribunale/chiesa/osteria). Nuova `qa/seasonal-wardrobe-regression.cjs` nel workflow del guardaroba. ROADMAP e DECISIONS invariate: nessun contratto cambiato.

### 2026-11-19 — MOAT-WIDEN · Allargare il fossato tenendo la sponda sul muro

`feature/moat-from-wall`: il pannello del fossato finito offre «Widen» a 2 / 3 / 4U (si paga solo la differenza, come lavoro di ampliamento). Un fossato contro un muro, una palizzata o un tratto costruito (il suo `wallId`, o un tratto parallelo a filo della sponda) tiene la sponda sulla faccia esterna e cresce verso fuori; un fossato libero cresce sui due lati. Il fossato unito all'angolo resta unito (incrocio delle linee centrali). Test in `qa/wall-moat-regression.cjs`. ROADMAP e DECISIONS invariate.

### 2026-11-19 — ROAD-MOAT-DRAWBRIDGE, ROAD-MAGNET-ROAD · Ponte levatoio sulla strada, magnete strada su strada

`feature/moat-from-wall`: una strada maestra che attraversa un muro e il fossato davanti apre la porta con il ponte levatoio già installato (costo del ponte nel cantiere della porta); attraverso una porta esistente finita senza ponte levatoio, lo installa. La strada passa sul fossato solo sul ponte levatoio della porta che attraversa (`manualRoadConflict`); un fossato senza porta resta un ostacolo. Il magnete della strada maestra prende estremi e lati di tutte le strade (anche secondarie e automatiche) con raggio più ampio (≥1,5U, segue lo zoom); un estremo vicino vince sul lato; il punto agganciato si illumina. Test in `qa/wall-road-gate-regression.cjs` (13). ROADMAP e DECISIONS invariate.

### 2026-11-19 — ROAD-WALL-GATE · La strada maestra che attraversa un muro apre una porta

`feature/moat-from-wall`: il contrario di WALL-ROAD-GATE. Una strada maestra tracciata attraverso un muro o una palizzata finiti apre una porta del tipo corrispondente (palizzata → porta di legno, muro W1 → porta piccola, W2-W3 → porta grande, nella muratura del muro), taglia il muro sui fianchi della porta e passa nel varco; il fantasma mostra la porta e il suo costo. Un muro ancora in cantiere rifiuta la strada. Test in `qa/wall-road-gate-regression.cjs`. ROADMAP e DECISIONS invariate.
### 2026-11-18 — FOSSATO-MURO · Fossato dal muro selezionato

`feature/moat-from-wall`: selezionando un muro, una palizzata o un tratto costruito l'inspector offre «Fossato» (secco / d'acqua): il fossato da 1,5U si scava attaccato al lato esterno (quello di «Lato esterno»), si unisce all'angolo al fossato del tratto vicino e lascia libero il varco delle porte; d'acqua solo a quota 0, e un fossato secco già scavato si allaga dallo stesso comando. Nuovo `qa/wall-moat-regression.cjs` (workflow «Wall moat regression»). ROADMAP e DECISIONS invariate.
### 2026-11-18 — CAMP-SPIKES · Palizzate del campo e pali anti-carica

`feature/camp-spikes`: palizzata dell'accampamento rifatta in Blender (pali grezzi sbozzati, traverse legate, puntelli, terra di scavo); nuovi modelli `campStakes` (file di pali anti-carica inclinati verso l'esterno) e `campCheval` (cavallo di Frisia). Nuovo livello di fortificazione del campo «palizzata e pali anti-carica»: anello di pali fuori dalla palizzata e due cavalli di Frisia sfalsati davanti alla porta. Tutto nel Lab (composizione `encampmentSpiked`). Il 19/11 pali e cavallo di Frisia diventano anche strutture costruibili ovunque nell'insediamento (`stakeRow` a tratti da 1,4 U, `chevalFrise`), con la voce «Opere campali» nella nuova interfaccia (che ora raggiunge anche l'accampamento militare) e le note del Codex. In BACKLOG restano aperti gli effetti di gioco contro la carica. ROADMAP e DECISIONS invariate.

### 2026-11-19 — CI-AUDIT-01 · Audit del Lab: smoke per l'interfaccia, completo in 4 shard

`ci/asset-audit-ui-scope-shards`: `asset-audit-scope.cjs` riconosce le modifiche di sola interfaccia (modalità `smoke`: solo test della galleria); `asset-audit.mjs --shard=N/4` divide l'audit completo per famiglie in 4 job paralleli. Aggiornati `docs/ASSET-LAB-AUDIT.md` e `docs/CI.md`. ROADMAP e DECISIONS invariate.
### 2026-11-18 — MIL-WALL-01 · pattuglie sulle palizzate W2

`fix/palisade-w2-patrol`: un recinto di palizzate W2 è un giro di pattuglia anche negli angoli senza torre (corsie del camminamento unite a spigolo); le guardie stanno all'altezza del camminamento. Nuova `qa/palisade-patrol-regression.cjs`. ROADMAP e DECISIONS invariate: si applica D-MIL-WALL-261115 così com'è.

### 2026-11-18 — PATROL-ROUTE-261118 · Pattuglie fedeli al giro

`fix/patrol-pathfinding`: un ostile entro portata ma irraggiungibile non fa più saltare i waypoint del giro alle pattuglie della White Zone (regressione della #258 in `defenderThink`). Nuova `qa/patrol-route-regression.cjs` nel workflow combat. ROADMAP e DECISIONS invariate: si ripristina il comportamento previsto, nessun contratto cambiato.

### 2026-11-18 — Ghost dei cantieri non più vuoti

`fix/construction-ghost`: i cantieri senza assemblaggio pezzo per pezzo (industrie, depositi, pozzi, moli, banchine, rampe, annessi civici, luoghi degli eventi) mostrano di nuovo l'edificio finito in trasparenza (World 3D, alpha 0,42) invece del solo contorno dell'impronta lasciato da D-RENDER-3D-261111. Nuova `qa/construction-ghost-regression.cjs` nel workflow Construction props. Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: ripristino visivo, nessun contratto cambiato.

### 2026-11-19 — UI-PROFILE-01 · Pannello Settlement nel PROFILE

`feature/settlement-panel-into-profile`: rimosso il pannello destro `#policy`; dati partita, bioma, parametri mappa e salvataggio in PROFILE › GENERALE, politiche, case private, forze nobiliari ed economia nella nuova tab GOVERNO. ROADMAP e DECISIONS invariate: nessun contratto di gioco cambiato.
### 2026-11-18 — TORCH-STREAK-261118 · Niente fasci verticali dalle torce

`fix/torch-artifact`: l'alone notturno di torce e bracieri non campiona più l'atlante delle decal (che a mipmap faceva entrare le tessere vicine come righe verticali) ma è calcolato nello shader dall'angolo del quadrato; margine trasparente sulla tessera `__glow` delle finestre. Controllo nuovo in `qa/tower-fittings-regression.cjs`. ROADMAP e DECISIONS invariate: correzione grafica, nessun contratto cambiato.

### 2026-11-18 — CARTS-ROADS-261118 · Carri e messaggeri nel verso giusto, sulle strade

`fix/carts-roads`: i convogli signorili di ritorno e il messaggero che riparte scorrevano all'indietro sul percorso d'andata con l'orientamento dell'andata (modello girato al contrario, carro di testa in coda); ora percorrono la strada invertita e guardano dove vanno. Il messaggero, quando il grafo pedonale rifiuta il percorso, usa il grafo stradale dei carri invece della linea retta fino al pozzo. Test in `qa/diplomacy-regression.cjs` e `qa/road-sign-convoy-regression.cjs`. ROADMAP e DECISIONS invariate: correzione di comportamento, nessun contratto cambiato.

### 2026-11-18 — UI-UPG-01 · Ampliamenti nell'ispettore, non nel Builder

`feature/upgrades-in-inspector`: Municipio, Gilda e Bargello (edifici del pozzo) escono dal pannello Costruisci (UI v2 e palette legacy) e si avviano dall'ispettore del pozzo, blocco «Ampliamenti»; nell'ispettore UI v2 lo stesso blocco elenca anche gli annessi di chiesa, taverna, mercato e municipio. ROADMAP e DECISIONS invariate: le regole di piazzamento non cambiano.

### 2026-11-17 — MIL-FIG-01 · Picchieri con scudo, araldo con lo stendardo

`fix/squad-pikemen-shield`: lancia nella mano destra del soldato (lato sinistro dello schermo, la figura guarda chi osserva) per tutte le figure con lancia. I picchieri della squadra hanno lo scudo del regno (figura `pikeman`); il primo è l'araldo del reggimento (figura `herald`), l'unico con lo stendardo, che porta al posto della lancia; lo stendardo è 3 volte la vecchia bandierina di squadra. Le guardie di pattuglia restano senza scudo. Il Lab ha le voci «Picchiere» e «Araldo». La leva non veste più la livrea: abiti di classe del popolano più un cappuccio coi colori dello stemma, con lancia e scudo (L1) oppure con l'arco (L2). Ruolo dei maschi per classe: L1 fanti di leva, L2 arcieri di leva, L3 uomini d'arme, L4 cavalieri (`combatRole`, decisione D-MIL-FIG-261117 in DECISIONS); come si chiamano in campo L3 e L4 è ancora da definire. Uomo d'arme (L3) con gonnello con lo stemma, elmo dei cavalieri e arma a due mani casuali per persona. Cavalieri (L4) con mantello e cimiero araldico (torciglio, mantellino e figura fra ali, corna di cervo, corna, aquila, corona), a cavallo e a piedi; smontati con spada e scudo nel torneo e nel campo di addestramento. In BACKLOG resta aperta la torcia in più della lancia per le guardie di notte. ROADMAP invariata. DECISIONS: nuova D-MIL-FIG-261117.

### 2026-11-17 — ROOM-ANIM-COMMON · Soldati e servitù nella Sala comune

`feat/throne-hall-court`: nella Sala comune in sezione siede un commensale per panca (soldati e civili che bevono) e un servo porta il cibo in capo a ogni tavolo; vuota di notte e durante un allarme. Nuovo mestiere `servant` nel guardaroba (voce del Lab e baseline). Test in `qa/staff-people-regression.cjs`. ROADMAP e DECISIONS invariate.

### 2026-11-17 — ROOM-ANIM-THRONE · La corte nella Sala del trono

`feat/throne-hall-court`: nella Sala del trono in sezione ci sono il signore seduto sul trono, due guardie, l'araldo e un postulante (più un cortigiano nella sala grande); di notte solo le guardie. Nuovi `ConquerCutawayFurniture.roomPieces/roomContains`, nuovo mestiere `herald` nel guardaroba (voce del Lab e baseline). Test in `qa/staff-people-regression.cjs`. ROADMAP e DECISIONS invariate: figure solo visive, nessun contratto di gioco cambiato.

### 2026-11-17 — FIG-HANDS-261117 · Mani e piedi delle figure

`feature/figure-hands-feet`: mani rosa (cerchietti con bordo) e piedi marroni (ovali orizzontali) su civili, lavoratori, soldati fermi e in combattimento, ostili e nobili; mani rosa anche ai cavalieri e messaggeri a cavallo, che tengono le gambe. Le dame L4 hanno una gonna a campana unita al busto, con le punte delle scarpe sotto l'orlo, abito monocromo, copricapi e acconciature medievali (tavola di riferimento del product owner) e pellicce d'inverno. Scelta del product owner dopo le prove A–E e S1/S2 nel Lab (gambette scartate, gambe dei cavalieri mantenute). Nuova `qa/figure-hands-feet-regression.cjs` nel workflow delle animazioni di lavoro; baseline dell'audit aggiornata per 58 render di Popolazione e Truppe. ROADMAP e DECISIONS invariate: è un dettaglio grafico, nessun contratto cambiato.

17/11/2026 — `retire-25d-renderer`: D-RENDER-3D-261111 esteso, via tutti i fallback 2.5D (World 3D sempre attivo senza opt-out, niente terreno Canvas né WebGPU, cantieri e ghost di ogni edificio da mesh o impronta, funzioni di pittura non più chiamate eliminate, strumento «Prerender + test» rimosso). Controllo antiregressivo visivo contro `main`: il drappo araldico del Mastio (prima overlay 2D sopra il 3D) torna come decal World 3D, e il Mastio di legno ritrova finestra e drappo. Piramide: STATUS, BACKLOG, DECISIONS (estensione della decisione). ROADMAP invariata.
11/11/2026 — `retire-25d-renderer`: D-RENDER-3D-261111, edifici e fortificazioni solo in World 3D; rimossi cache Canvas del castello, rasterizzatore opt-in castle3d, residui 2.5D di legno e merli, luci notturne Canvas; Asset Lab con controllo `renderer-3d`. Piramide: STATUS, BACKLOG, DECISIONS (nuova decisione). ROADMAP invariata.

05/11/2026 — `feature/tower-inner-roof`: BC-251105-05, tetto interno dentro i merli delle torri in pietra T2+ (variante `innerRoof`), nel Builder, nel 2.5D, nel 3D e nel Lab. Piramide: STATUS, BACKLOG, feature-backlog. ROADMAP e DECISIONS invariate: nuova variante estetica, nessun contratto cambiato (le stanze sotto il tetto restano legate al tetto a falde).
09/11/2026 — CI P2.4 (`perf/ci-p24-specialist-test-ownership-20261109`): rimosse 9 invocazioni test duplicate da Codex Wiki, Main fixes e CAMP, mantenendo owner di regressione in Runtime integrity e settlement-qa (always-on PR). Codex Wiki mantiene Playwright e filtri dei suoi check browser, Main fixes mantiene WebGL/render e UI/Combat, CAMP conserva animali e pattuglie. Aggiunta guardia P2.4 in `qa/ci-p1-regression.cjs`; suite completa P0 e tutte le baseline/test immutate.

### 2026-11-16 — GORE-01: sangue, frecce, cadaveri e mutilazioni sul campo (opzione)

- Nuovo `src/settlement-gore.js` (ConquerGore): macchie di sangue a ogni colpo, frecce mancate conficcate nel terreno, frecce nei corpi, cadaveri, decapitazioni, squartamenti, braccia mozzate, schiacciati dalle pietre. Dissolvenza lineare come le impronte sulla neve ma in 2 giorni di gioco. Interruttore nel pannello DEV (sezione VIOLENZA), salvato in `localStorage` `conquer.gore.v1`; spento toglie anche il sangue delle cadute. Voci nel Lab (famiglia «Campo di battaglia»). Test `qa/gore-regression.cjs`. ROADMAP e DECISIONS invariate: stato visivo transitorio, nessun salvataggio cambiato.

### 2026-11-16 — ASSET-AUDIT-261116 · Audit del Lab di nuovo verde

`fix/asset-audit-baseline`: il controllo `sagoma-conservata` confronta le aree disegnate invece della densità nel riquadro (falso errore sulla torre tonda con latrina crollata); baseline `qa/asset-audit-baseline.json` rigenerata dal report della CI dopo la revisione dei render cambiati dal 12/11. Segnalato in BACKLOG il cantiere vuoto delle torri in pietra L2+ nel Lab. ROADMAP e DECISIONS invariate: nessun contratto di gioco cambiato.

## 2026-11-16 — COMBAT-MELEE-01 · Nessuno moriva coi lupi

Regole della mischia corrette: ogni nemico a contatto attacca, l'energia si consuma una volta per round, gli sfiniti continuano a colpire (prima lo scontro si bloccava per sempre). Bilanciamento sulla scala D-060 di #258: lupo 5 PV combattimento 2, orso 14 PV combattimento 2; fuorilegge di #258 invariati. Nuova `qa/melee-outnumbered-regression.cjs` con i tassi di vittoria. STATUS, BACKLOG, DECISIONS aggiornati; ROADMAP invariata.

### 2026-11-16 — Bandiere, torce e braciere della palizzata in 3D

- Asset Lab: il controllo «sagoma conservata» esclude anche lo stato «elemento esterno crollato» (rosso su main dalla #251).
- Bandiere delle torri come quelle delle navi, supporti 3D delle torce delle torri, alone del fuoco non più tagliato, braciere della torre a palizzata dal modello Blender. Test in qa/tower-fittings-regression.cjs. Roadmap e decisioni invariate.

### 2026-11-16 — Braciere delle torri in 3D

- Il corpo del braciere su torri e porte in pietra entra nella mesh del castello con test di profondità; il canvas lo dipinge solo dove la mesh non c'è. Test in qa/tower-inner-roof-regression.cjs. Roadmap e decisioni invariate.

## 2026-11-16 — combat-ai: fortificazioni verso l'esterno, merge di main, fionda del trabucco

- `faceFortificationsOut` (settlement-castle-structures.js, chiamata da `migrateStructures`): le mura di una cinta guardano fuori dal recinto e le porte tra due tratti hanno il passaggio attraverso il muro verso l'esterno; i muri sul molo restano rivolti all'acqua.
- Merge di `origin/main` in combat-ai; scala delle unità rinumerata D-060; disegno del combattimento portato in `settlement-combat-render.js` (squadre dell'ariete senza armi, fiamme sulle macchine, macchine bruciate nascoste).
- Trabucco: `ConquerFire.volley(s,'stone',origin,{from})` lancia la pietra dal punto reale della fionda al rilascio (`ConquerTrebuchets` legge il modello 3D), con arco 3D e tempo di volo dalla distanza.
- L'ariete leggero segue il ciclo dell'ariete invece di una voce propria in `CYCLE` (il codex della wiki elenca `CYCLE`); `wiki/catalog.json` rigenerato.

## 2026-11-06 — Runner assedio con screenshot periodici

- Aggiunto `SIEGE_SCREENSHOT_INTERVAL`: pause di acquisizione ai checkpoint simulati, screenshot in gioco e JSON progressivo con unità, porte, perdite e settori. Completata prova di 300,2 s con 6 screenshot: 43→26 assalitori, 5→2 difensori mobili, 0 conquiste. Esito funzionale KO (stallo nei varchi e ritirata incompleta), tick massimo 21,34 s. [Report](../qa/combat-ai-circle-300s-2026-11-06.md). Nessuna modifica al comportamento del gioco. Corrette nella fixture le posizioni iniziali del capitano e di una pattuglia; il runner rifiuta partenze su terreno bloccato. CI circle estesa al controllo sintattico del runner degli screenshot.


## 2026-11-06 — combat-ai: completamento del port circle e regressioni

- Port selettivo dell'integrazione Siege/circle da main: scorte fisiche per settore, cattura, riconquista, persistenza, brecce e invalidazione della navigazione. Ripristinati i 2 test d'integrazione esclusi nel primo port.
- Corretti il mancato ritorno alla campagna dopo gli assalti, il collegamento dei settori compromessi ai portali interni e il ripiegamento da mura/mischia. La regressione di attraversamento ora non dipende da frecce casuali delle porte.
- 67 test circle e regressioni pertinenti PASS; runner browser TEST/variante concentrica di 60 s con perdite e settori, CI sul branch. Browser 60 s sulla variante concentrica: 43→43 assalitori vivi, 5→4 difensori, porta esterna sfondata, 0 settori conquistati (esterno conteso), mastio sicuro, 0 errori JS; picchi fino a 10,7 s. [Report](../qa/combat-ai-circle-2026-11-06.md). CI PASS su `a3ebb86`. Branch non integrato in main.


## 2026-11-13 — Difesa dalle mura, fuoco sulle macchine e due arieti

- Copertura dalle frecce in `settlement-combat-rules.js`: feritoia 90%, merli (cammino di ronda e tetto delle torri) 70%, tetto dell'ariete coperto 90%. Gli arcieri delle torri (posti `occupiedArcherSlots`) diventano bersagli: un colpo che supera la copertura toglie un arciere dalla torre.
- Arcieri senza bersaglio da 6 s: uno per torre ogni 4 s si sposta (1,2 U/s) nella torre libera più vicina al nemico entro 15 U.
- Frecce incendiarie dai posti sul tetto delle torri: 25% di innesco su un ariete, una torre d'assalto o una scala entro 3 U dal bersaglio. Il fuoco cresce (scala al doppio, pioggia al 30%), la squadra libera lo spegne finché è piccolo, a fuoco pieno la macchina è persa e un nuovo ariete per la stessa porta arriva dopo 40 s. Le pietre dei ballatoi ignorano gli uomini sotto il tetto.
- Ariete: forza per uomo 0,04 (circa 90 colpi, 2,7 min con 4 uomini, per la porta da 85 HP). Due varianti: `light` (4 uomini, nuovo modello Blender `ramLight`: trave corta all'altezza delle mani con due traverse) e `covered` (8 uomini, modello attuale, due file per lato sotto il tetto). Con almeno 8 fanti liberi gli assalitori montano il coperto. Le squadre al loro posto sono disegnate senza armi (`atRam`).
- Asset Lab: «Ariete coperto» e «Ariete leggero» con azione «Colpo». Runner dell'assedio: `SIEGE_SPEED`, `SIEGE_FOCUS`, `SIEGE_ZOOM`, stato delle macchine e arcieri per torre negli snapshot; nella fixture concentrica 5 arcieri e mura con `flip` (merli all'esterno).

## 2026-11-11 — Assedio concentrico: blocco nei varchi

- Chi resta nel varco di una porta (che non appartiene a nessun settore) prosegue dritto verso il lato più profondo; prima era trattato come «fuori» e rimandato alla porta esterna.
- L'imbocco di una porta si sceglie dal settore in cui si trova l'unità, non dalla distanza in linea d'aria: accanto a una cinta l'imbocco più vicino può essere dietro il muro (causa delle pattuglie ferme nella prova di 5 minuti).
- Se il percorso con l'ingombro della formazione non raggiunge l'imbocco: dritti entro 3 U, altrimenti a un punto davanti all'imbocco, come ultima risorsa a fila singola.
- Dopo un percorso fallito: attesa di 4 s (assalitori) o 3 s (ritirata); dopo 4 fallimenti la pattuglia tiene la posizione per 20 s invece di ricalcolare all'infinito.

## 2026-11-02 — Mare al 30% e Molo (branch `mare`)

- Assedio per settori concentrici (logica simmetrica su /circle). Portati da `main` solo `src/settlement-circle.js`, `src/circle/*.mjs`, 5 test `qa/circle-*.test.mjs` e il workflow (senza merge: 18 conflitti); agganci in `settlement-app-simulation.js` (`updateControl`, `tickOccupation`, `invalidate` a costruzione completata) e invalidazione dal combattimento quando la cinta cambia. **Assalitori** (`campaignThink`): vogliono il mastio e attraversano i settori uno alla volta lungo i portali di circle; combattono i difensori dello stesso settore, passano dalle porte aperte o sfondate, per una porta chiusa armano un ariete con gli armigeri più vicini mentre gli altri aspettano fuori (arcieri a 10U). **Difensori** (`fallbackThink`): tengono il settore più esterno; se cade (invaso, compromesso, preso) o sono due contro uno ripiegano nel settore interno, aprono la porta interna se serve e la richiudono dopo l'ultimo; in ritirata non ingaggiano; il mastio è l'ultimo baluardo.
- Scala delle unità (D-060, supera D-041 per le unità): HP fante 8, picchieri 12, pattuglia 10, arciere 6, cavaliere 20, capitano 16; il cavaliere colpisce per 2; in mischia un 6 naturale va a segno se il totale vince. Strutture e macchine invariate (crolli molto rari). Salvataggi con la vecchia scala riscalati in proporzione al caricamento (`ConquerCombatRules.ensure`).
- Combattimento: difensori e assalitori si cercano (`settlement-combat.js`, `defenderThink`/`raidThink`). Prima la mischia scattava solo sotto 1U e nessuno si avvicinava: la guarnigione restava ai suoi posti mentre gli assalitori passavano. Ora un difensore libero a terra va contro l'ostile più vicino nel suo raggio (pattuglie 12U, squadre e capitano 18U, cavalieri 22U), un assalitore senza compito d'assalto va contro il difensore più vicino (arcieri fermi a 10U, gli altri al contatto); un ordine del giocatore non viene mai scavalcato. Raggiungibilità con una mappa ad aree (griglia 0,5U della cinta: mura, torri, porte chiuse) così nessuno cerca un percorso attraverso le mura (una ricerca A* fallita costava secondi); al più 3 ricerche per tick; attraverso una porta aperta o sfondata si passa con tappe nel passaggio, come l'ariete. Valori di HP, armature, dadi invariati (D-041).

### 2026-11-16 — MOVE-LAG-261116 · Ordine di movimento senza lag

`fix/move-order-lag`: l'A* passa il suo snapshot degli ostacoli ad `allowedAt` e gli ordini militari lo riusano in tutti i controlli d'ingombro; un ordine con aggiramento passa da 6–10 s a 0,2–0,6 s su una scena densa, con percorsi identici. Test in qa/movement-path-performance-regression.cjs. ROADMAP e DECISIONS invariate: nessun contratto di gioco cambiato.

### 2026-11-16 — Fix: le greggi non pascolano nei campi coltivati

- `pastureBuildingAllowed` ora tratta i campi (`fieldPoints`) come ostacoli invece di saltarli; i pascoli in cache vengono riverificati quando cambia l'elenco delle strutture. Test in qa/urban-livestock-regression.cjs; versione cache di settlement-livestock.js aggiornata. ROADMAP e DECISIONS invariate.

### 2026-11-15 — Microfix: fedeli alla messa nel cutaway della chiesa

- Aggiunti i popolani seduti sui banchi della chiesa durante la messa domenicale (6:00–12:00); test in qa/staff-people-regression.cjs. Roadmap e decisioni invariate.
- 16/11: porta verso un muro H1 con ballatoio interno fino alla scala a pioli; test in qa/cutaway-furniture-regression.cjs.
- 16/11: P1 delle torri in pietra a 2,10, a filo del camminamento delle mura; piani superiori ridistribuiti; soglia della porta del cammino di ronda sul pavimento del P1 (niente glitch visto da dentro). Test in qa/cutaway-floors-regression.cjs; audit Lab da CI.
- 16/11: la finestra cede il posto alla porta del cammino di ronda sulla stessa faccia; World3D si aggiorna al cambio del mastio. Test in qa/gate-tower-entrance-regression.cjs.
- 16/11: torre quadra d'angolo senza porta al P0 (salvo rotazione a 45° verso l'interno); test in qa/gate-tower-entrance-regression.cjs.
- Rimuovi foresta usa i bypass DEV Fast build e Free build; versioni cache degli script toccati aggiornate. Test in qa/forestry-regression.cjs.
- Il selettore ▲/▼ del cutaway ora toglie anche la cresta merlata e il braciere del tetto quando si scende sotto l'ultimo piano; test in qa/cutaway-floors-regression.cjs.

## 2026-11-16 — UI-ALERTS-01 · Avvisi in gioco e diario degli eventi

`feature/alert-feed`: pila di avvisi in alto al centro (UI v2) con titolo, dettagli espandibili, chiusura manuale e chiusura automatica (eventi dopo 9 s, 20 s se gravi; condizioni solo dopo la risoluzione, con 4 s di tolleranza contro lo sfarfallio). Nuova sezione Gestisci › Diario degli eventi con filtri per gravità e categoria, persistita per seme nel browser. Moduli `src/ui/alerts.js` (logica pura) e `src/ui/alert-watchers.js`; test `qa/ui-alerts-regression.mjs` e workflow `UI alerts regression`. Gli avvisi sono collegati ai messaggi (messaggero/colombo in arrivo, lettera in attesa con «Leggi il messaggio», risposta accettata/rifiutata, stati delle carovane). Fix: il messaggero a cavallo si ferma fuori, davanti alla porta del Mastio (o ai piedi della scala dell'ingresso rialzato), invece di entrare nella sala comune; i salvataggi vecchi vengono spostati sulla soglia. ROADMAP e DECISIONS invariate: nessun contratto di gioco cambiato, la UI legge solo lo stato.

## 2026-11-16 — THREAT-GEN-01 · Minacce rare

Probabilità del generatore ridotte di circa 8 volte, grazia e quiete allungate: a Normale ~5 eventi l'anno invece di ~42 (orso uno ogni ~3 anni, ~1 razzia l'anno). Tassi bloccati in `qa/threats-regression.cjs`. STATUS, BACKLOG, DECISIONS aggiornati; ROADMAP invariata.

## 2026-11-16 — THREAT-GEN-01 · Generatore di minacce

Nuovo `settlement-threats.js`: ogni giorno di gioco tira per lupi, orso, briganti, banditi e predoni con probabilità legate a stagione, ricchezza, popolazione, strade, boschi ed edifici isolati; difficoltà Tranquilla/Normale/Dura; avviso con «Vai» e registro. I fuorilegge perdono il calendario fisso. Nuova `qa/threats-regression.cjs`. STATUS, BACKLOG, DECISIONS (D-THREATS-261116) aggiornati; ROADMAP invariata.

## 2026-11-16 — WILD-OUT-01 · Lupi, orso e tre tipi di fuorilegge in partita

`feature/wildlife-outlaws`: i lupi tornano in partita (il modulo era caricato solo da `/camp`); nuovo orso territoriale con tana nel bosco; nuovo `settlement-outlaws.js` con briganti (strada presidiata, scambi −40%), banditi (covo di tende con guardie, pizzo settimanale) e predoni (saccheggio di edifici isolati e fuga). Briganti e banditi armati 2/3 ascia e scudo tondo, 1/3 arco. Covo e blocco stradale composti con i modelli 3D da campo (tende, tettoia, carro, botti, palizzata) e registrati nel Lab. Nuova `qa/outlaws-regression.cjs`, `qa/wolves-regression.cjs` estesa all'orso. STATUS, BACKLOG, DECISIONS aggiornati; ROADMAP invariata (nessuna milestone cambia).

## 2026-11-16 — QA-DEEP-261116 · Test antiregressivo profondo e fix di salvataggio

16/11/2026 — `fix/mastio-h4-load-20261116` (pre-merge):
- Verifiche su `main` 1911369a: suite node (214 script), 17 script browser, partite headless da 120–190 giorni, compatibilità con i salvataggi di 3 build precedenti, salvataggi corrotti. Nessuna regressione di #239.
- Correzioni: il Mastio rimosso non torna al caricamento e non svuota più una stanza; la torre W3 non viene piazzata a H4.
- Seguiti in BACKLOG (stringhe nell'economia salvata, bilanciamento costruttori/industria).

STATUS, BACKLOG e CHANGELOG aggiornati; DECISIONS e ROADMAP invariate (correzioni a regole già decise: H4 solo W2 da #174, Mastio scelto dal giocatore).

## 2026-11-16 — PERF-261116 · Regressione di prestazioni della #162

16/11/2026 — `perf/regional-roads-20261116` (pre-merge): la bisezione individua nella #162 il rallentamento della pianificazione delle strade (×2,6) e del disegno del castello a regime (×2,5). Il fix è a output identico: la pendenza delle foreste si calcola solo dentro il poligono, e gusci e occlusori una volta per passata. Dopo il fix: strade 1,0–1,1 s (erano 5,7), disegno 10 ms (erano 29). Nuova guardia `qa/environment-contains-perf-regression.cjs`.

STATUS, BACKLOG e CHANGELOG aggiornati; DECISIONS e ROADMAP invariate.

## 2026-11-15 — Tetto interno: torre a D e bracere

`fix/dtower-inner-roof-brazier`: il tetto interno della torre a D corre ora su un colmo (padiglione sul retro, mezzo cono sul davanti) con pendenza unica; il tetto interno toglie il bracere (prima veniva disegnato sopra il tetto, scambiato per una botola). Regola di prodotto registrata: senza bracere gli arcieri della torre non tirano frecce incendiarie (`towerHasBrazier`, da applicare quando le torri avranno frecce incendiarie). Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: nessun contratto cambiato.

## 2026-11-15 — WALL-FREE-ANGLE · Mura ad angolo libero

Tolto il vincolo di giunzione a 15° per mura, palizzate e sezioni costruite: il tratto segue l'angolo del mouse e raggiunge un magnete in linea retta, senza il gomito automatico a due tratti. Torri e porte mantengono la rotazione a 15°. Branch `fix/wall-free-angle`. ROADMAP e DECISIONS invariati (nessuna decisione registrata sul reticolo delle mura).

### 2026-11-15 — Capsuloide per eventi e giustizia; campo eventi senza verde (`feature/figure-capsules-events`)

Le figure di eventi, giostra, gogna, forca, patibolo, tribunale e personale in cutaway entrano nelle carte con capsula di World3D; il campo eventi perde il fondo verde. DECISIONS: D-CAPSULE-261113 estesa. Nuova prova `qa/event-figure-cards-browser.mjs` nel workflow Main fixes. ROADMAP invariata.


### 2026-11-15 — WALL-ROAD-GATE

- Nuova regola di costruzione: muro/palizzata che incrocia una strada principale → porta sull'incrocio (legno / piccola W1 / grande W2-W3), muro tagliato sui fianchi. Test `qa/wall-road-gate-regression.cjs` collegato al workflow Road magnet. ROADMAP e DECISIONS invariati (regola di piazzamento locale, nessun contratto nuovo).
## 2026-11-15 — MIL-WALL-01 · Pattuglie sulle mura per giro

15/11/2026 — `fix/wall-patrol-rings` (pre-merge): le pattuglie sulle mura non sono più una o due figure per ogni tratto, ma appartengono al giro di mura intero (mura e palizzate unite da torri e porte). Ogni pattuglia è di 2 soldati della Caserma e percorre tutto il giro; un giro nuovo parte senza pattuglie e il giocatore le assegna da Militare › Pattuglie e guarnigioni o dall'ispettore del muro, con arruolamento in linea se mancano soldati. Le assegnazioni si salvano e resistono alle brecce. Cache dei posti arcieri per torre: `drawCastleSoldiers` da 40 a 4,5 ms per frame. Nuovo modulo `settlement-wall-patrols.js`, test `qa/wall-patrol-regression.cjs`. STATUS, BACKLOG, DECISIONS aggiornati; ROADMAP invariata.

## 2026-11-15 — Equipaggiamento delle unità · cavalieri a cavallo

15/11/2026 — `feature/knight-equipment-styles` (pre-merge): i cavalieri a cavallo del feudo (`settlement-mounted2d.js`) indossano l'elmo e portano lo scudo scelti in Militare › Equipaggiamento (5 elmi, 5 forme). Finché il giocatore non sceglie, e per i nemici e il messaggero, restano grande elmo e scudo appuntito originali. Nel Lab i selettori Elmo/Scudo valgono anche per «Cavaliere a cavallo», con l'opzione «Originale». Corretta la caduta: il cavaliere disarcionato non resta più sopra il fianco del cavallo, ma cade dietro la groppa e giace a terra; la lancia cade stesa davanti al cavallo. STATUS, BACKLOG e CHANGELOG aggiornati; ROADMAP e DECISIONS invariate.

## 2026-11-15 — WORLD-SPEED-01 · Rapporti di velocità strategica (solo design)

Fissati dal product owner i rapporti sul riferimento **fanteria standard 1×**: **messaggero a piedi 1×**, **cavalleria standard e messaggero a cavallo 2×**, **carri per mercanti, rifornimenti e immigrati 1,5×**, a parità di percorso e condizioni. Riconosciuto il debito di integrazione: `src/settlement-convoys.js` e prototipo `messages` utilizzano ancora velocità convenzionali di 22 U/giorno, non una scala World/Feudal unificata. Aggiornati REMOTE-CONTROL-SCOPE, MARCH, convoys-skeleton, D-WORLD-SPEED-261115, backlog WORLD-SPEED-01 e SRS mobile v0.15 in draft PR #222. **Solo documentazione, nessun runtime/salvataggio modificato.**

## 2026-11-15 — UI v2: ispettore dell'edificio selezionato, fix rapidi (branch `fix/inspector-quickfixes`)

- Revisione dell'ispettore su `main` e layout TEST: crash del disegno animali, piazzale senza etichette, ispettore assente fuori da Costruisci, blocchi stanze vuoti, opzioni grigie senza motivo, demolizione senza conferma. Tutti corretti su branch; schede interne e anteprima dei costi restano aperte nel [BACKLOG](BACKLOG.md). Stato e prove in [STATUS](STATUS.md). ROADMAP e DECISIONS invariate.

## 2026-11-15 — MSG-FOOT-01 · Messaggero a piedi senza cavalli (solo design)

Chiarito il sistema delle comunicazioni feudali: in assenza di cavalli, **messaggi, ordini e allarmi automatici d'invasione** possono viaggiare con un **messaggero a piedi**, con tempi simulati propri ancora da parametrizzare. L'assenza della cavalcatura non è motivo sufficiente per sopprimere un allarme. Sotto assedio entrata e uscita dei messaggeri terrestri restano vietate **sia a piedi sia a cavallo**; i piccioni conservano le regole precedenti. Aggiornate SRS mobile v0.14 nella draft PR #222, REMOTE-CONTROL-SCOPE, MARCH, D-MSG-FOOT-261115 e backlog MSG-FOOT-01. **Nessun runtime/SQL modificato.**

## 2026-11-15 — MP-PUBLIC-01 · Lobby pubblica limitata a KPI generali server (solo documentazione)

Il product owner ha approvato **solo statistiche aggregate dei server senza login**, escludendo mappe politiche, classifiche nominali e dettagli strategici/gestionali delle campagne in corso. Codex/Wiki e sito informativo restano pubblici. Inserito il vincolo di autorizzazione per dati individuali anche dopo login; aggiornati `docs/MULTIPLAYER-SERVER-SCOPE.md`, `docs/REMOTE-CONTROL-SCOPE.md`, decisione D-MP-PUBLIC-261115 e backlog MP-PUBLIC-01. **Nessuna funzionalità o API implementata; ROADMAP/STATUS invariati.**

## 2026-11-13 — AUDIT-261113 · Audit post-merge, hardening e semplificazione

13/11/2026 — `fix/audit-hardening-20261113` (pre-merge):
- Audit delle 82 PR mergiate dal 30/10: nessuna sovrascritta; corretti i bug trovati (upgrade automatici fermi, disboscamento senza operai col Job Manager, torre H4 troncata al load, load fallito sovrascritto dall'autosave, latrina verificata sul mondo sbagliato, riserva dei soldati, decreti del sabato, cache del render, XSS dai nomi di quartiere).
- Prestazioni: cache di feritoie e stanze esterne, ricerca del mare, roster dei carrettieri, ombreggiatura delle mesh.
- Semplificazione a comportamento invariato: `src/settlement-util.js`, politiche L1/L2 unificate, `activeRooms`, Dijkstra delle campane unico, `InstitutionPanel`; rimossa la copia morta `src/economy/` (STATUS e BACKLOG che la citano restano come storia).
- CI: suite completa su ogni PR non documentale, sintassi anche dei `.mjs`, permessi in sola lettura, run settimanali dei test browser, `perf.yml`, guardia degli script orfani, Context sync esteso.
- Seguiti in BACKLOG (decisioni sulle stanze, `laborAllocation` per frame, lazy load dei modelli, divisione dei file grandi).

STATUS, BACKLOG e CHANGELOG aggiornati; DECISIONS e ROADMAP invariate (correzioni e refactor senza nuove regole di gioco; il free build ristretto ai cantieri riallinea il comportamento allo scopo dichiarato da #194).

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

05/11/2026 — `experiment/regional-biome-sectors`: laboratorio separato con bioma centrale, quattro fasce cardinali, quattro corner quadrati di blending, seed e confronto schema/paesaggio. Fixture, non integrazione regionale o Builder. QA sintassi, pesi e browser; roadmap invariata, proposta regionale documentata senza modificare contratti approvati.

## 2026-11-13 — FIELD-LEND · Contadini senza lavoro al campo (rifatta su SOC-CLASS-02)

13/11/2026 — `fix/idle-peasants` (pre-merge), riallineata a main 965d42c3 dopo SOC-CLASS-02 (campi L1):
- Abbandonato il prestito L2 → L1 della prima versione: con #206 i campi sono L1 e i contadini senza lavoro restano nel pool L1.
- Il campo chiede ogni giorno solo le strisce aperte al mattino (`fieldMorningDemand`), congelate fino a sera; in crescita o fuori stagione chiede 0.
- I contadini disegnati alle strisce sono esattamente gli L1 che l'economia assegna al campo (`assignedL1`), una striscia per adulto (assegnazioni per id residente); la squadra di fondazione non va ai campi.
- Chi finisce la striscia a metà turno rientra a piedi; nessuna riassegnazione a metà turno; niente attrezzo su una striscia finita.
- `qa/idle-farmers-regression.cjs` riscritta (7 casi) e `qa/fields-regression.cjs` riconciliata; entrambe nel workflow economico.

STATUS, BACKLOG, CHANGELOG e DECISIONS (D-FIELD-LEND-261113, riscritta) aggiornati; ROADMAP invariata.

## 2026-11-14 — TOW-MACH-IT · Caditoie all'italiana sulle torri

Nuova opzione estetica nel menù del tetto delle torri in pietra: «Caditoie all'italiana», sul modello del Castello di San Giorgio a Mantova: mensole snelle e fitte, ognuna un unico pezzo inclinato (banda 4× l'altezza delle caditoie attuali), archi a tutto sesto senza riempimento scuro e muratura a filo sopra gli archi. In cutaway il lato aperto perde mensole e archi, così l'ultimo piano resta visibile. Stesse regole delle caditoie standard (solo aspetto). Branch `feat/caditoie-italiane-torri`; Lab, test di regressione e baseline dell'audit aggiornati. ROADMAP e DECISIONS invariati (variante estetica, nessun contratto nuovo).

## 2026-11-14 — SIEGE-ATTACK-ALERTS-01 · Allarmi configurabili verso signore e alleati (solo design)

Il product owner ha corretto l'interpretazione precedente: il **messaggero base** all'invasione avvisa il **governante se assente**. In aggiunta il signore può impostare **due allerte automatiche distinte**, «Allerta sempre il signore in caso di attacco» (al signore superiore) e «Allerta sempre gli alleati in caso di attacco» (agli alleati), **indipendenti e non mutuamente esclusive**. Le comunicazioni rispettano i tempi e il blocco dei vettori del mondo, non equivalgono a push istantanei. Trigger esatto di attacco e titolarità/ambito della configurazione da definire. Aggiornati REMOTE-CONTROL-SCOPE, MARCH, D-SIEGE-ATTACK-CONFIG-261114, backlog SIEGE-ATTACK-ALERTS-01, SRS v0.13 nella draft PR #222. **Nessuna modifica runtime.**


## 2026-11-14 — SIEGE-ALERT-RECIPIENT-01 · Destinatari feudali allarme invasione (solo design)

Per i messaggeri d'allarme che partono automaticamente a ogni nuova invasione, il product owner ha indicato **chi governa il territorio se assente fisicamente, oppure il suo signore superiore nella catena feudale**. Identità e presenza devono provenire dal mondo autorevole; avviso consegnato solo dopo il tempo simulato. Priorità/escalation/copie multiple fra i destinatari ancora aperte. Integrate SRS mobile v0.12 nella draft PR #222, REMOTE-CONTROL-SCOPE, MARCH, decisione D-SIEGE-ALERT-RECIPIENT-261114 e backlog SIEGE-ALERT-RECIPIENT-01. Nessun runtime modificato.


## 2026-11-14 — SIEGE-COMMS-02 · Allarme automatico invasione e blocco completo messaggeri (solo design)

Il product owner ha precisato Q-09: durante **assedio** il blocco dei **messaggeri ordinari** è **sia in entrata sia in uscita**, compreso il divieto di consegnare all'interno. Alla **nuova invasione di un territorio** parte **automaticamente un messaggero d'allarme** se la partenza è consentita; recapito con tempi simulati, non informazione live. I piccioni in uscita restano non intercettabili durante assedio, con rete disponibile. Salvaguardia proposta: un invio per evento d'invasione e non a ogni tick. Aggiornati REMOTE-CONTROL-SCOPE, MARCH, decisione D-SIEGE-COMMS-UPDATE-261114, backlog SIEGE-COMMS-02 e SRS mobile v0.11 nella PR draft #222. **Solo documenti, nessun runtime.**


## 2026-11-14 — SIEGE-COMMS-01 · Due fasi militari e blocco dei messaggeri in assedio (solo design)

Chiarita Q-09 **in parte**: **INVASO** e **SOTTO ASSEDIO** sono stati diversi. In stato di assedio i **messaggeri ordinari non possono uscire** dal feudo; **i piccioni possono uscire e non sono intercettabili**, rispettando la disponibilità del canale e il tempo di recapito simulato. Durante invasione il blocco d'assedio non si applica automaticamente; ingresso dei messaggeri e condizioni di transizione ancora aperti. Specifiche aggiornate: REMOTE-CONTROL-SCOPE, MARCH, decisione D-SIEGE-COMMS-261114, backlog SIEGE-COMMS-01 e SRS mobile v0.10 nella draft PR #222. **Nessuna modifica a runtime o schema.**


## 2026-11-14 — MOB-KPI-01 · Shortlist iniziale KPI Home (solo design preliminare)

Il product owner ha considerato **«un buon inizio»** la proposta di sei gruppi KPI nella Home multi-insediamento: popolazione, tesoreria, scorte alimentari/autonomia, felicità/lealtà, produzione/occupazione e sicurezza militare. La **Q-08 rimane in definizione**, perché numeri/soglie, priorità e layout non sono approvati. Aggiornate SRS mobile v0.9 (draft PR #222), REMOTE-CONTROL-SCOPE e BACKLOG MOB-KPI-01. Nessun codice, mock definitivo o milestone modificati.


## 2026-11-14 — MOB-PLAT-01 · Una sola codebase Android/iOS (solo design)

Q-07 SRS mobile chiusa dal product owner: **un'unica base di codice applicativa condivisa** per Android e iOS, con gli stessi contratti API e backend autorevole del browser. Nessun doppio client sviluppato separatamente; framework, UI web condivisa e versioni OS ancora aperti. Aggiornate SRS mobile v0.8 nella draft PR #222, REMOTE-CONTROL-SCOPE, D-MOB-CODEBASE-261114 e backlog MOB-PLAT-01. **Solo documentazione, nessun runtime/SQL modificato.**


## 2026-11-14 — MP-08 / RC-CHAR-01 · Personaggio unico e governo fisico dei feudi (solo design)

Il product owner ha deciso **un personaggio per account/campagna**, che può governare più feudi solo **spostandosi fisicamente** per la gestione diretta o **trasmettendo ordini tramite messaggeri/piccioni**. Precisato il contratto: il primo tick utile vale per comandi nel feudo di presenza; un feudo lontano non si governa istantaneamente cambiando schermata nel browser/mobile. Aggiornati MULTIPLAYER-SERVER-SCOPE, REMOTE-CONTROL-SCOPE, decisione D-FEUD-CHAR-261114 e backlog MP-08/RC-CHAR-01; SRS mobile v0.7 nella draft PR #222 (Q-06 risolta). **Solo documentazione; runtime, schema e roadmap invariati.**


## 2026-11-14 — MOB-PUSH-01 · Push autorizzati dal sistema e selezionabili per categoria (solo design)

Il product owner ha chiuso Q-05: notifiche push soggette al consenso Android/iOS e **filtrabili per categoria nelle impostazioni dell'app**. L'invio richiede entrambi i livelli abilitati; la posta e gli avvisi in-app restano consultabili anche senza permesso push. Le notifiche non anticipano lettere/rapporti non ancora recapitati. Aggiornati REMOTE-CONTROL-SCOPE, D-MOB-PUSH-261114, backlog MOB-PUSH-01 e SRS v0.6 nella draft PR #222. Categorie e stato iniziale dei filtri ancora aperti. Solo documentazione, nessun runtime/SQL.


## 2026-11-13 — RC-PAUSE-01 · Preparazione ordini durante pause regionali (solo design)

Decisione confermata: una campagna **in pausa regionale** resta completamente ferma, ma se raggiungibile consente **ordini preparati/in attesa** da browser e app; l'applicazione è rimandata al **primo tick utile alla ripresa**, senza anticipare produzioni, viaggi o consegne. Retry e convalida al riavvio sono salvaguardie progettuali; modalità offline del dispositivo distinta e non ancora definita. Aggiornati REMOTE-CONTROL-SCOPE, D-RC-PAUSE-261113, backlog RC-PAUSE-01 e SRS mobile v0.5 nella PR draft #222. **Nessun codice o schema modificato.**


## 2026-11-13 — RC-REPORT-01 · Resoconti dei vassalli programmabili (solo design)

Il product owner ha deciso che **il sovrano non vede i KPI dei vassalli live**: riceve snapshot prodotti e **recapitati da messaggeri**, con **frequenza di resoconto da lui impostabile**. Lo stato del proprio feudo resta consultabile direttamente. Le routine 1/7/30 giorni della branch `messages` sono un precedente tecnico, non frequenze definitive approvate. Aggiornati SRS mobile v0.4 nella draft PR #222, REMOTE-CONTROL-SCOPE, D-RC-VASSAL-REPORTS-261113 e backlog RC-REPORT-01. **Solo documentazione, nessun codice.**


## 2026-11-13 — RC-TIME-01 · Temporalità degli ordini remoti (solo design)

Confermato dal product owner: **ordini sul proprio feudo applicati al primo tick utile dopo validazione**; **lettere e comunicazioni inter-feudo recapitate secondo il tempo simulato**, senza accelerazione via browser o app. Distinti accettazione ed esecuzione; marcia e trasporto reali restano soggetti a durata di viaggio. Aggiornati `REMOTE-CONTROL-SCOPE.md`, decisione D-RC-TIME-261113 e backlog RC-TIME-01. La SRS mobile nella draft PR #222 è aggiornata a v0.3 (Q-02 risolta). **Solo documentazione, nessuna modifica a codice o schema.**


## 2026-11-13 — MOB-B-01 · App mobile, primo rilascio pubblico con controllo completo (solo design)

Il product owner ha selezionato **B**: la prima release Android/iOS deve supportare l'intero governo remoto — economia, lavoratori, fisco, cantieri localizzati, spedizioni/militare strategico, diplomazia/messaggi, tributi/carovane, mappa regionale, oltre a lobby e KPI multi-campagna. Alpha/beta interne progressive possibili, ma **nessun MVP pubblico read-only o gestionale parziale**. Riferimenti: D-MOB-B-261113 e SRS v0.2 nella draft PR #222. Stack e requisiti granulari restano aperti; nessun codice, schema o runtime modificato.


## 2026-11-13 — Equipaggiamento delle unità · elmi e scudi

13/11/2026 — `feature/unit-equipment-styles` (pre-merge):
- Nuove scelte globali `State.policies.unitHelmet` (cervelliera di base, cappello d'arme, elmo a nasale, barbuta, elmo a staio) e `State.policies.unitShield` (ovale di base, rotella, triangolare, a mandorla, pavese), persistite in locale e cloud.
- Centro di controllo › Militare › nuova sottoscheda «Equipaggiamento», sul modello di merlature e pendenza dei tetti: anteprima, costo e «Adotta». Costo per posto soldato delle caserme (`UNIT_HELMET_COST`, `UNIT_SHIELD_COST`). Comandi `ConquerGame.commands.unitEquipmentQuote/setUnitEquipment`.
- Le figure 2D dei soldati del feudo (fermi e in combattimento) disegnano l'elmo e lo scudo scelti; i nemici restano con cervelliera e scudo ovale. Selettori Elmo/Scudo nel Lab delle figure.

STATUS, BACKLOG e CHANGELOG aggiornati; ROADMAP e DECISIONS invariate (estende lo schema esistente delle scelte feudali in `State.policies`).

## 2026-11-13 — Figure dei ruoli mancanti

Branch `feature/new-role-figures`. I ruoli che esistevano solo nei conti ora hanno una figura con l'abito del mestiere e un gesto: il personale delle stanze del castello (cuoco, stalliere, armaiolo, cappellano, tesoriere, cerusico e inservienti, falconiere, colombaro, consiglieri), il prete, l'oste, le guardie e gli esattori del Bargello, i giudici del Balivo, i boscaioli del disboscamento. Il lavoro aggiunge 9 gesti, 8 pezzi di guardaroba, 12 abiti, voci nel Lab e una nuova regressione. ROADMAP e DECISIONS invariate.

Prova in partita (22 scene di stanze e interni civici, più il disboscamento): tutto al suo posto. Corretto il falco del falconiere, che si confondeva con la tunica: ora ha il dorso grigio e il petto chiaro.

## 2026-11-13 — Selezione edifici · perimetro senza lati posteriori e al livello corrente

`drawCastleSelection` non disegna più i lati del perimetro a terra nascosti dal volume dell'edificio: un lato è posteriore se appena sotto di esso sullo schermo c'è il footprint di un corpo con altezza reale. Vale per torri, mura, sezioni costruite, case e civici, anche in cutaway, con la vista ruotata e con la camera libera di CAM-ROT-01 (i lati visti di taglio restano nascosti dalla parete). Campi, cantieri, piazze e corpi bassi (cortili, industrie aperte, pozzi) mantengono il perimetro completo. I civici seguono ciò che sta in piedi al livello corrente (`ConquerCivic3D.builtParts`, tabella `BUILT`): la chiesa L1 non mostra più la croce L3. Regressione in `qa/mastio-selection-zoom-regression.cjs`. ROADMAP e DECISIONS invariate.

## 2026-11-13 — Abiti da mestiere

Branch `feature/role-outfits`. Il guardaroba ha 11 nuovi pezzi da lavoro (grembiuli di cuoio, di tela e del vasaio, farsetto, mantelletta, calotta, cuffia, cappello di feltro, tocco, berretto da marinaio, chiavi) e 16 abiti per mestiere. Le figure al lavoro li indossano: bottegai, lavoratori anonimi, costruttori e taglialegna nominati, pastore, carrettiere, carceriere e marinai. Ci sono voci nuove nell'Asset Lab (famiglia «Abiti da mestiere»), una regressione estesa e la baseline dell'audit aggiornata solo per queste voci. ROADMAP e DECISIONS invariate.

## 2026-11-13 — RC-03 · Confine funzionale del remote control (solo design)

Confermato dal product owner il perimetro: gestione da browser (futuro Android/iOS) di economia, fisco, lavoratori, pianificazione/priorità di cantieri già localizzati, strategia militare/spedizioni, diplomazia, posta, tributi, carovane e mappa regionale. Riservati al Builder/3D il piazzamento geometrico, la progettazione spaziale delle fortificazioni e il controllo tattico diretto. Specifica `docs/REMOTE-CONTROL-SCOPE.md` §2a, D-RC-BOUNDARY-261113 e RC-03 aggiornati. Solo documentazione, nessun codice o QA runtime; ROADMAP/STATUS invariati.


## 2026-11-13 — Capsuloide delle figure (`feature/vehicles-depth-cards`)

Le carte figura in World3D prendono la profondità per pixel dal capsuloide: verticale per le persone, orizzontale lungo il corpo per gli animali. Bestiame e lupi diventano carte con capsula e collider. Nuova decisione D-CAPSULE-261113 in DECISIONS; nuova prova `qa/animal-capsule-browser.mjs` nel workflow Main fixes. ROADMAP invariata.

## 2026-11-13 — Animali 2D rivisti come il cavallo (`feature/vehicles-depth-cards`)

Bestiame e fauna 2D passano alle zampe articolate del nuovo cavallo con passo ridotto per specie; capra e mucca ricevono il collo articolato, così al pascolo la testa resta attaccata. Tutte le zampe, cavallo compreso, sono ora articolate al ginocchio/garretto e si piegano nella fase di volo del passo e del galoppo. Nuova famiglia `Animali 2D` nel Lab con baseline e strumento `qa/animal-preview.mjs`. D-046 invariata (sempre figure 2D); ROADMAP e DECISIONS invariate.

## 2026-11-12 — Cavallo 2D ridisegnato e anteprime in gioco (`feature/vehicles-depth-cards`)

Il cavallo 2D, condiviso da ogni uso in gioco, passa da sagoma tozza da asino a proporzioni di cavallo (zampe lunghe articolate, collo pieno, testa fine), con passo meno a forbice; gear dei cavalieri adattato. Nuovi strumenti `qa/horse-gallery.js` e `qa/horse-preview.mjs` per le anteprime in gioco di tutti gli usi; cinque voci 2D del cavallo aggiunte al Lab con baseline. D-046 invariata (sempre figure 2D); ROADMAP invariata.

## 2026-11-12 — Veicoli con profondità in World3D (`feature/vehicles-depth-cards`)

Chiusura di `economic-balances-animations`: verificato che economia, veicoli 2D e cartelli sono già in main (#108, D-054, D-055) e che i file residui sono superati. Completato l'unico residuo dopo #201: carri, carretti e carrozze (cavalli e conducente compresi) entrano nel depth buffer come carte 2D dell'atlante figure (`figure()` con `card={span,ox}`), occlusi da murature e case; convogli dei cartelli disegnati con la popolazione. Nuove prove `vehicles-regression` (caso WebGL) e `vehicle-cards-browser.mjs` nel workflow Main fixes. Decisione D-VEH-CARDS-261112 (applica D-046). ROADMAP invariata. Nessun nuovo modello né asset: il Lab mostra già il carro 2D usato dalla carta, audit asset non necessario.

## 2026-11-13 — RC-01…RC-07 · Hub/lobby e remote control (solo documentazione)

Definita main page multi-campagna con lobby e partite in corso, KPI aggregati per insediamento e gestione remota da browser, in futuro da app Android/iOS. Portata funzionale: messaggi, diplomazia, spedizioni, tributi, mappa regionale e controllo del feudo. Riletti centro pannelli su main e branch `messages` divergente (29 avanti / 317 indietro); riportata necessità di porting selettivo e API autorevoli senza simulatore duplicato. Specifica `docs/REMOTE-CONTROL-SCOPE.md`, D-RC-261113 e backlog RC-01…RC-07. **Nessun codice, test o asset modificato. ROADMAP e STATUS invariati.**


## 2026-11-13 — MP-07 · Account separato dalle campagne (solo design)

Confermato dal product owner: lo stesso account può partecipare a più server/campagne contemporaneamente. Separazione documentata tra identità globale, partecipazione `user_id + campaign_id` e progresso di feudi/mondo isolato per campagna. Evidenziato il gap concreto nei salvataggi Supabase attuali (`settlements` con `user_id,world_cell_x,world_cell_y`, senza `campaign_id`). Aggiornati specifica multiplayer, decisione D-MP-ACCOUNT-261113 e backlog MP-07. **Solo documentazione: nessuna migrazione SQL, codice o QA gameplay. ROADMAP e STATUS invariati.**


## 2026-11-13 — CAM-ROT-01 · Rotazione libera della camera

13/11/2026 — `feature/free-camera-rotation` (pre-merge):
- La vista ruota a qualsiasi angolo: Shift + tasto centrale trascinato, con Ctrl a scatti di 15°. Tasto centrale/destro da soli restano pan; Q/E e pulsanti girano di 90°.
- Proiezione 2D, shader WebGL e ombreggiatura delle facce accettano angoli frazionari; i quarti interi usano lo stesso percorso esatto di prima.
- QA: 51 regressioni Node PASS; prova in gioco sul layout `TEST` a 22,5°, 30°, 45° e 105°.
- Limite: trascinamento a ~6 fps (ogni angolo ricostruisce scena e mesh).

STATUS, BACKLOG e CHANGELOG aggiornati; ROADMAP e DECISIONS invariate (comando di camera, nessun contratto toccato).

## 2026-11-13 — MP-01…MP-06 · Scope multiplayer e colonizzazione feudale (solo documentazione)

Registrato il modello con posti umani separati dai bot e dai territori non colonizzati, ingresso su nuovi villaggi senza sostituzione bot, priorità delle terre libere e possedimenti aperti alla fondazione di sudditi, configurabili dal signore in alternativa all'autosviluppo. Esempio 100 territori / 30 posti umani / 30 bot non vincolante; lobby informativa, ×1 multiplayer e punti aperti su avvio, mastio, permessi e durata. Specifica [MULTIPLAYER-SERVER-SCOPE](../MULTIPLAYER-SERVER-SCOPE.md), decisione D-MP-261113, backlog MP-01…MP-06. **Nessun codice o QA runtime modificato/eseguito. ROADMAP invariata: World/Feudal resta M4.**


## 2026-11-13 - Preparazione merge PR #206

Preparazione merge PR #206: main aggiornato riconciliato mantenendo moduli e documenti di entrambi i branch. Catalogo Wiki rigenerato. Gilda riferita agli artigiani L2; dazio botteghe e relativo malcontento addebitati a L2 anziche L3, con regressione riprodotta prima del fix. Fondazione: cinque scenari superati isolatamente con Node 22, ma timing intermittente oltre 100 ms nella suite anche su Node 22; verifica Actions ancora necessaria. Nessuna soglia allentata. Suite completa e Actions da completare prima del merge. Nessuna nuova funzione demografica, giudiziaria o archetipo edilizio.

## 2026-11-13 - Verifica CI PR #206

Corretta asserzione livestock obsoleta dopo SOC-CLASS-02. Test comportamentali su selettore agricolo reale, riserve cave, esclusione allevatori e conservazione della vocazione su 400 case migrate superati. Suite completa e CI da completare prima del merge. Nessuna modifica runtime o bilanciamento; ROADMAP e DECISIONS invariate. Demografia, 12 archetipi e funzioni giudiziarie fuori scope.

## 2026-11-12 — SOC-CLASS-02 · Migrazione ceti sul branch PR #206

Migratore puro `ConquerSocialClasses` e applicazione una tantum ai save locali/cloud; census house L1+ex-L2 con abitanti conservati, L2 artigiani e L3 istruiti/mercanti, L4 nobiltà. Riassegnate professioni economiche, botteghe, routine sociali e fondi commerciali; nuova lealtà nobiliare; QA dedicata e regressioni aggiornate. Partizione 25/75 del vecchio portafoglio L4 da approvare. Codice su branch, non merge, CI completa da verificare; immigrazione/ricostruzione D1–D3 NON attivate. [Specifiche](../CIVIL-CLASS-MIGRATION.md).


## 2026-11-12 — CIV-EVT-01 · Skeleton degli effetti civili (branch PR #206)

Aggiunto `ConquerCivicEventEffects`, API read-only per 8 tipi di eventi civili con bonus differenziati di felicità L1–L3, lealtà L4, ripetizione e prestigio temporaneo; collegamento di anteprima alle heatmap PR #206. Riutilizzati allestimenti/fasi esistenti, nessun mutamento di salvataggi, costi o popolazione. Aggiunta regressione alla suite urbana, [contratto](../CIVIC-EVENT-EFFECTS-SKELETON.md) e decisione D-CIV-EVT-261112. Sul branch, non merge: Node/browser/CI da verificare.


## 2026-11-12 — URB-HEAT-01 · Skeleton territoriale (branch feature)

Aggiunto modulo isolato `ConquerUrbanHeatmaps` con quattro mappe concettuali (domanda L1–L4, prestigio, sicurezza, crimine), sette canali e lettura del lotto; script caricato senza simulazione attiva. Aggiunta regressione richiamata da QA urbana e specifica `docs/URBAN-HEATMAP-SKELETON.md`. **Sul branch, non merge; QA/CI da verificare; nessuna migrazione o modifica gameplay.** Contratti in D-URB-HEAT-261112. ROADMAP invariata: nessuna milestone ripianificata.


## 2026-11-13 — GILDA-01 fase 1 · Bonus delle botteghe e Gilda unica

13/11/2026 — `feature/gilda-fase1` (pre-merge):
- Nuovo modulo `ConquerGuild`: una Gilda attiva per villaggio, bonus +25/+50/+100% sulla produzione delle botteghe L3, scalato dalla resa dei funzionari (1 finché SCOL-01 non porta i ruoli).
- Il Builder rifiuta una seconda Gilda; nei vecchi salvataggi lavora solo la migliore.
- Scheda Gilda nell'ispettore (classico e UI2) e KPI nel Profilo.
- Regressione `qa/guild-regression.cjs` nel workflow economico.

STATUS, BACKLOG e CHANGELOG aggiornati; DECISIONS e ROADMAP invariate (la fase segue D-GILDA-261113).

## 2026-11-13 — GILDA-01 · Gilda (solo specifica)

13/11/2026 — `docs/gilda-01`: specifica della Gilda approvata dal product owner.
- Solo produttività: +25/+50/+100% per livello su produzione e consumo delle botteghe L3, una Gilda attiva per villaggio.
- Funzionari laici `guild.official` (posti 1/2/3, nessun bonus senza funzionari).
- Cassa della Gilda alimentata da una quota sulle vendite a pareggio automatico (tetto 15%), dopo il dazio.
- Nuovo pagatore `payer:'guild'` nel contratto D-SCOL-261112; nessun legame con Municipio ed Erario.
- La Casa delle Corporazioni è assorbita: tolta dal catalogo «da confermare».

BACKLOG, DECISIONS, STATUS e CHANGELOG aggiornati; ROADMAP invariata.

13/11/2026 — `docs/scriptorium-effects`: specifica SCRIPT-01 approvata dal product owner (maestro laico `scriptorium.master`, scuola ferma senza maestro, ingaggio del chierico a 60 oro come modifica a D-SCOL-261112 §6, +1 Prestigio, codici miniati ARTE solo nello Scriptorium Clericale, interno in sezione come ultima fase). Nuova decisione D-SCRIPT-261113; voci di catalogo dello Scriptorium aggiornate. Nessun codice, test o asset modificato; ROADMAP invariata.

## 2026-11-12 — SCOL-01 fase 1 · Scolarizzati: dati, tetto e ingaggio

12/11/2026 — `feature/scol-01-fase1` (pre-merge):
- Nuovo modulo `ConquerEducated`: contatori laici/chierici nelle case L3/L4 dentro `State.economy`, con migrazione lazy.
- Tetto di 3 posti per casa L3 e 4 per casa L4. Eccedenza senza alloggio che rientra o emigra dopo 4 settimane.
- Ingaggio del signore a 40 oro con arrivo in 14 giorni e rimborso se non c'è posto.
- Sotto-righe nei pannelli e scheda «L3 · Istruiti» nel Job Manager.
- Regressione `qa/educated-regression.cjs` aggiunta al workflow economico.
- Nessun effetto sul lavoro finché non arrivano i ruoli (fase 3).

Corretta nella specifica la frase «3 posti per casa»: la formula approvata dà 4 posti alle case L4. STATUS, BACKLOG, CHANGELOG e DECISIONS aggiornati; ROADMAP invariata.

## 2026-11-12 — SCOL-01 · Scolarizzati (solo specifica)

12/11/2026 — `docs/scolarizzati`: specifica della sottoclasse «Scolarizzati» approvata dal product owner.
- Contatori laici/chierici sulle case L3/L4, senza secondo ledger.
- Tre origini: Scriptorium con selettore Laico/Clericale, 4 allievi e 1 anno; immigrazione mensile; ingaggio a 40 oro con arrivo in 2 settimane.
- Ruoli registrati dalle sessioni proprietarie, con resa proporzionale e soglia.
- Salario 2 × L3 con cursore 50–200% che muove arrivi e partenze.
- Penalità per disoccupazione istruita; eccedenza senza alloggio per 4 settimane.
- Contratto D-SCOL-261112 in DECISIONS per Gilda, Scriptorium, FISCO-01, CRIME, ARTE, diplomazia e la futura sessione Chiesa.

12/11/2026 — `feature/bargello-balivo` (FISCO-01 fase B, pre-merge):
- Nuovo modulo Erario (`ConquerTreasury`) e scheda ERARIO nel Profilo, con cursori, efficienza e decreti.
- Imposte nuove: testatico, dazio delle botteghe L3, pedaggio e decima in natura, riscosse con l'efficienza del Municipio del centro, dei Bargelli e dei Balivi.
- Sette decreti del consiglio. La leva straordinaria tiene armata una quota di uomini L1/L2 senza allarme; il cursore `levy` è rimosso.
- `qa/treasury-regression.cjs` aggiunto in CI. Contratto tecnico in D-FISCO-261110. ROADMAP invariata.

12/11/2026 — `feature/bargello-balivo`: FISCO-01 rimanda al futuro contratto «Scolarizzati» per classe, formazione e salari di esattori e giudici (prima: «nuovo mestiere L2»). Solo documentazione.

10/11/2026 — `feature/bargello-balivo` (FISCO-01 fase A, pre-merge): specifica fiscale concordata con l'utente (Erario, cinque imposte, efficienza di riscossione del Municipio, Bargello, sala delle guardie, Palazzo del Balivo, decreti con leva straordinaria; giustizia ancora proposta) in BACKLOG e D-FISCO-261110. Implementati solo i modelli: Bargello e Palazzo del Balivo L1–L2 da Blender, Builder, collocamento, cantiere, crollo, incendio, cutaway, Lab, Codex. Nessun effetto di gioco. ROADMAP invariata.

09/11/2026 — CI P2.4 (`perf/ci-p24-specialist-test-ownership-20261109`): rimosse 9 invocazioni test duplicate da Codex Wiki, Main fixes e CAMP, mantenendo owner di regressione in Runtime integrity e settlement-qa (always-on PR). Codex Wiki mantiene Playwright e filtri dei suoi check browser, Main fixes mantiene WebGL/render e UI/Combat, CAMP conserva animali e pattuglie. Aggiunta guardia P2.4 in `qa/ci-p1-regression.cjs`; suite completa P0 e tutte le baseline/test immutate.



## 2026-11-12 — CHIESA-01 fase 1 · Cassa della Chiesa

12/11/2026 — `feature/chiesa-fase1`: la Chiesa ha una sua Cassa.
- Ogni domenica le offerte arrivano dai borsellini delle classi servite da una chiesa.
- A fine anno arrivano i lasciti di L3 e L4, se le due classi sono contente.
- Il signore può donare 10, 50 o 100 oro e guadagna Favore.
- Scheda «Chiesa» nell'ispettore di ogni chiesa e riquadro nel Profilo › Generale.
- Nuova regressione `qa/church-regression.cjs`.

STATUS, BACKLOG e DECISIONS (regola transitoria della resa del culto) aggiornati; ROADMAP invariata.

## 2026-11-12 — CHIESA-01 · La Chiesa come entità autonoma (solo specifica)

12/11/2026 — `docs/chiesa`: il product owner ha approvato la specifica della Chiesa come istituzione distinta dal castello.
- Una sola istituzione per villaggio, con una Cassa che non è un secondo ledger.
- Entrate: offerte domenicali, lasciti annui e doni del signore. Nessuna decima ecclesiastica.
- Spese in ordine fisso: salari dei chierici, rette clericali, carità, feste, co-finanziamento dei cantieri.
- La Chiesa decide ogni anno il salario dei chierici e smette di farli pagare al castello.
- Posti per livello della chiesa; il Monastero forma 2 novizi l'anno.
- Favore 0–100 verso il signore, che muove le prediche; messa domenicale con capienza.
- Modifiche al contratto D-SCOL-261112 descritte in D-CHIESA-261112.

BACKLOG, STATUS e DECISIONS aggiornati; ROADMAP invariata; nessun codice.

## 2026-11-10 — UI v2: fix rapidi dalla review dell'interfaccia (branch `fix/ui-v2-quickfixes`)

- Review completa delle due UI: la v2 su `main` comanda ancora i pulsanti legacy nascosti e ogni strumento è definito in tre file; elenco dei buchi di parità nel [BACKLOG](BACKLOG.md#ux--ui-v2-isole-opt-in-ui2-26102026).
- Fix: Argilla nella barra risorse, stato senza id grezzi e con le frasi legacy più frequenti in italiano, stato di salvataggio «errore», tooltip delle barre in alto verso il basso, barre in alto senza sovrapposizione a 1024px, Panoramica senza troncamenti, stringhe di `shell.js` in `i18n-it.js`. Stato e prove in [STATUS](STATUS.md). ROADMAP e DECISIONS invariate: nessun contratto di simulazione toccato.

## 2026-11-13 — Bottegai al lavoro: vasaio, tessitore, sarto

Branch `feature/shop-artisan-tools`. Tre nuovi attrezzi nelle animazioni di lavoro (argilla al tornio, spola, ago e filo): ora tutti i mestieri delle botteghe L3 lavorano invece di stare fermi. Voci nuove nell'Asset Lab, test e baseline dell'audit aggiornati. Il BACKLOG elenca le animazioni di lavoro ancora mancanti (rimboschimento, campi). ROADMAP e DECISIONS invariate: è un completamento visivo senza nuovi contratti.


## 2026-11-09 — BC-261109-02 · DEV e cantieri di ristrutturazione

- **Prove aggiuntive PASS:** regressione d'assedio reale Canvas/WebGL e perdita contesto WebGL; annullamento di upgrade conserva i danni subiti durante il cantiere.

- **Riesame CI:** fixture browser d'assedio aggiornata a Fast a pagamento per preparare la porta completa; verificata anche l'allocazione Fast dallo stock provvisorio prima della fondazione. Il comportamento normale resta temporizzato.

Branch `fix/upgrades-dev-build`: Free/Fast build indipendenti, cantieri con quota incrementale e rollback per upgrade edilizi, regola condivisa per cambi livello delle case automatiche. Materiali DEV non rimborsabili e opzioni non salvate. Test locali e browser UI1/UI2 PASS; CI da verificare. ROADMAP invariata.


## 2026-11-09 — PR #186 · Cantieri: equità, consumo e verifica browser

Completata la branch dei cantieri senza prefinanziamento: ripartizione equa per bene, rimborso dei soli materiali non consumati, salvataggio pozzi e apportionamento dei frammenti, ghost lineari coerenti. Test locali e Chromium UI1/UI2 PASS, workflow browser ampliato. Stato: branch, Actions del nuovo head da verificare.


08/11/2026 — `feature/construction-staged-priority-20261108` (pre-merge): conferma ghost senza pagamento integrale; costi fissi come preventivi e trasferimenti parziali dal ledger canonico in ordine di sei priorità, coerenti con gli assegnamenti dei costruttori L1. Inspector provvisorio con due progressi e quantità consegnate, anche su UI2. Compatibilità con vecchi cantieri già prepagati; rimborsi parziali dei nuovi; regressione dedicata `qa/construction-priority-regression.cjs` nel Runtime integrity. CI e controllo visivo ancora da verificare; nessuna carovana materiale separata, ROADMAP M0–M5 invariata.

09/11/2026 — `feature/caserma-avamposto` (pre-merge): implementata MIL-RES-01. Riserva unica di soldati nella Caserma (arruolamento L1 a 15 oro, paga L2), pattuglie esterne e ronde che consumano 2 soldati, vedette obbligatorie perché una torre veda, allarme automatico da vedette e pattuglie, Avamposto come upgrade delle torri isolate con segnali a catena e staffetta a cavallo, fuoco di segnalazione con modello Blender della pira. Il corpo di guardia esce dal castello (resta nel Municipio). Nuova regressione e test aggiornati; STATUS, BACKLOG e DECISIONS aggiornati; ROADMAP invariata.

09/11/2026 — `docs/caserma-avamposto-spec`: specifica approvata MIL-RES-01 (Corpo di Guardia fuso nella Caserma, riserva unica di soldati L1 come valuta, pattuglie esterne e ronde con allarme automatico, vedette obbligatorie per la vista delle torri, Avamposto come upgrade delle torri isolate, fuoco di segnalazione, staffetta). Nuova decisione D-MIL-RES-261109. Solo documentazione: nessun codice, test o asset; ROADMAP invariata.

09/11/2026 — `feature/circle-military-zones-macrotowers-20261109` (pre-merge): gestione militare CIRCLE con compartimenti difensivi effettivi, stato e profondità per zona; assegnazioni arcieri per settore e per torre madre; sottotorri e sottotorri annidate aggregate in una riga, con slots Siege sommati una sola volta. Le pattuglie si assegnano/ritirano dai settori usando il roster Combat già esistente e percorsi militari locali: nessuna nuova unità creata dal trasferimento. QA dedicata e test di pannello/browser; in attesa CI prima del merge. Decisione D-MIL-CIRCLE-261109; ROADMAP invariata.


09/11/2026 — `feature/jobmanager-l2-military-garrisons-20261109` (pre-merge): palette Job Manager ripartita in L1/L2. L2 ora usa l'algoritmo con priorità/minimo/AUTO, indipendente da L1 e persistito dentro `State.economy`; supporta campi/cave/miniere e mantiene il comportamento legacy fino alla prima modifica. Centro di controllo → Militare integra sottopaletta «Pattuglie e guarnigioni» con pattuglie White Zone, archi delle torri tramite Siege e caserme `/camp`, senza forzare asset o unità simulate. Regresioni motore/pannelli e browser estese; QA JS isolata PASS, CI da verificare. Decisione D-JOBS-MIL-261109, ROADMAP invariata.


09/11/2026 — `feature/l1-jobmanager-priority-20261109` (pre-merge): Job Manager L1 reso modificabile con ordine drag-and-drop, controlli su/giù, Minimum worker e toggle AUTO/manuale. `ConquerEconomy` assegna prima i minimi (priorità) e successivamente la capacità AUTO; i job manuali rispettano il tetto e gli inattivi non vengono erroneamente offerti ai cantieri. Politiche conservate nel save dell'economia locale/cloud; legacy automatico intatto fino alla prima modifica. QA lavoro/pannelli estesa, prove isolate PASS, CI e verifica visiva ancora da effettuare. ROADMAP invariata, decisione D-L1-JOB-261109.


09/11/2026 — `docs/backlog-sync-20261109`: riconciliato il BACKLOG con le PR effettivamente merged in `main` (`e63f729`); nuova sezione in testa che prevale sulle diciture «su branch / non merge», elenco delle PR aperte, del lavoro locale non pubblicato e delle voci di catalogo ancora da confermare. STATUS aggiornato. Nessun codice, test o asset modificato; ROADMAP e DECISIONS invariate.

08/11/2026 — `feature/stonecolor` audit dipendenze: aggiunti agganci semantici del colore pietra a case/civici, pavimentazioni, ponti, rampe/scalinate, materiali di cantiere, cutaway e relative cache; corretto il riconoscimento errato Clay in House3D, mantenute alghe e muschio negli asset rocciosi, unione Canvas mura forzata a pietra; bust URL stonecolor2 e QA estesa. Nessuna geometria, economia o colore degli oggetti non minerali intenzionalmente modificato. Verifica visuale e CI finale aperte.


08/11/2026 — `feature/stonecolor`: palette cromatiche **approvate** in SVG dal product owner. Implementato registro a cinque scale di ombreggiatura, selezione seed-based per mappa, nuova scheda Profilo → Ambiente, save locale/cloud, tintura semantica di murature e componenti rocciose Canvas/World3D senza convertire Clay, legno e tetti. Aggiornate cache e versioni asset; test stonecolor nel workflow Runtime integrity. PR/Actions/QA visiva da verificare prima del merge.

08/11/2026 — branch `feature/profile-job-trade-tabs-20261108` (pre-merge): schede Job Manager e Trade accanto alle schede Profilo; viste sui dati occupazione/mercato esistenti, quote vendita e gestione carovane ancora instradate ai comandi correnti. Regressione pannelli estesa, CI/browser da verificare. Nessuna modifica a gameplay, risorse o save; ROADMAP e DECISIONS invariate.

08/11/2026 — branch `fix/dark-tree-bark-20261108` (pre-merge): 14 asset SVG con tronchi di alberi e rami di cespugli in **#2B1D16**, stessa tinta per i pini montani; conversione cespugli aggiornata, chiome e progressione autunnale inalterate. Cache-busting sprite e script, `qa/tree-bark-regression.cjs` aggiunta a Runtime integrity. CI e verifica visiva browser ancora da confermare; ROADMAP/DECISIONS invariati.

07/11/2026 — branch `autumn` (pre-merge): sostituite le chiome brune uniformi con evoluzione di 91 giorni da verde estivo a giallo, oro, arancione, rosso e marrone, asincrona per posizione/seed. Canvas invalida due cache statiche al cambio del giorno autunnale; WebGL2 riutilizza l'atlante e ricostruisce solo i vertici UV, senza nuovi SVG. Aggiunto `qa/autumn-foliage-regression.cjs` a Runtime integrity, cache-busting script, STATUS/BACKLOG/DECISIONS e feature-backlog. Parsing JS e prova logica in sessione, CI/browser da verificare. Nessun merge in `main` e ROADMAP invariata.



07/11/2026 — fix CAMP `fix/camp-bivouac-night-20261107` (pre-merge): ripristinata la visibilità delle tende durante i bivacchi notturni anche con mesh 3D vuote o parzialmente eliminate dal filtro ostacoli; modello Canvas di sicurezza per le sole unità senza tenda, con gli altri bivacchi che mantengono il 3D. Cache aggiornata per seed/livrea/numero strutture; regressione `qa/camp-regression.cjs` ampliata a render 3D normale, vuoto e misto. QA Actions da verificare; nessuna variazione alle regole Yellow/White, pattuglie o a modelli grafici.


06/11/2026 — P2.3 CI (`chore/ci-p23-stale-push-triggers-20261106`): rimossi 8 trigger push per 7 branch inesistenti da 7 workflow; invariati i trigger PR, push su main e workflow manuali. Aggiornato `qa/ci-p1-regression.cjs` come guardia anti-regressione. Nessun test/asset/branch eliminato.


06/11/2026 — `perf/assetlab-p2-incremental-20261106` (pre-merge): esteso Asset Lab con audit incrementale limitato ai file SVG/PNG indipendenti e registri 3D esplicitamente consentiti; risoluzione runtime via catalogo e controllo baseline con fallback a full per modelli spariti, file sconosciuti e mutazioni strutturali. Aggiunti full manuale/domenicale, pianificazione PR fail-safe, test `qa/asset-audit-scope-regression.cjs` e note `docs/CI.md`. Asset esistenti invariati; ROADMAP gameplay invariata.


06/11/2026 — branch `feature/l1-carter-jobs-market-20261106` (pre-merge): promosso il traffico `ConquerHaulage` da sola animazione a professione **Carrettiere L1**, con assegnazioni del JobManager, sede operativa al Piazzale, un dipendente per deposito attivo, esclusione dalle altre mansioni e soppressione della figura doppia quando conduce. Rotte reali: partenza a vuoto dal deposito, carico dal sito produttivo, consegna al deposito signorile o al Mercato per le quote private/vendute, ritorno vuoto. Visualizza anche le produzioni delle botteghe L3 tramite eventi dopo l'accredito nei loro beni; nessuna duplicazione dei ledger. Pannelli aggiornati, QA dedicata `qa/l1-carter-market-regression.cjs` nel workflow Economy flows; STATUS/BACKLOG/DECISIONS/feature-backlog allineati. ROADMAP invariata.


06/11/2026 — Integrazione #169 su main c0c720b: mantenuti H4 e funzioni attuali, fixture aggiornata, catalogo Wiki rigenerato. Audit locale Mura: 265 render, 0 errori; 32 nuove voci addossati (legno, scuderia, pietra, mattoni) riviste nei fogli e aggiunte alla baseline; 98 cambiati preesistenti non accettati. Limite conservato: perdita del muro non abbatte automaticamente l'addossato; nessuna nuova regola di crollo introdotta.

05/11/2026 — `feature/wall-buildings`: edificio addossato alle mura (sezione W1, una stanza, contro muri H2) con tetto a falda unica sotto il camminamento. Di default in legno con tetto in paglia, a scelta pietra o mattoni. Piramide: STATUS, BACKLOG; backlog Builder: BC-251105-03/10.

06/11/2026 — Integrazione #165 su main 1247cca: aggiunte dal vault autore le schede Falconiera e Orto di corte (138 voci, 153 pagine, 156 note); export gameplay rigenerato. Nuovo workflow Wiki conforme a P1: concurrency PR e setup Chromium condiviso; inventario CI 26 workflow, 6 browser job. ROADMAP e contratti editoriali invariati.

## 2026-11-05 — Pulsante CODEX / WIKI nel Profilo

Richiesta dell'utente: accesso visibile dentro Profilo. Aggiunto pulsante di apertura del lettore esistente e collegamento nel bridge; barra Profilo con wrap e versioni cache aggiornate. Regressione browser estesa a entrambe le UI, chiusura/Escape, ritorno focus e mobile. Nessuna modifica a gameplay o salvataggi; ROADMAP/DECISIONS invariate, accesso UI sul contratto Wiki esistente.

## 2026-11-05 — Wiki da contenuti Obsidian (branch feature)

Migrati titoli, alias e testi di 151 pagine in note Markdown; aggiunti indice, guida e modello. Il vault personale è l'ambiente di scrittura e la copia Git è importata con baseline/conflitti e validazione preventiva. Generato artefatto editoriale per sito e gioco, preservando costi/regole dai provider. Supportati link a sezioni, paragrafi/titoli/liste/formattazione sicura. Ampliate cinque note di contenuto; test editoriali/import e browser PASS locali. D-CODEX-03 e documentazione aggiornati, nessun merge/deploy implicito.

## 2026-11-05 — Wiki Codex navigabile (branch feature)

Aggiunti `/wiki/`, vista condivisa, contenuti editoriali con autolink di keywords verso sovracategorie e schede, ricerca e filtri con URL, backlink, dati/quote dal catalogo. Lettore modale in-game e accessi Builder/UI2; export pubblico deterministico da sorgenti e CI contro dati obsoleti. Test locali e browser PASS, screenshot desktop/mobile revisionati. D-CODEX-02 documenta i link e il ciclo di pubblicazione generato. Nessun nuovo asset, tecnologia o dato personale pubblicato.

## 2026-11-05 — CODEX normalizzato v1 (branch feature)

Aggiunti `src/codex-catalog.js` (contratto portabile, copie congelate, ID/relazioni, quote e snapshot) e `src/settlement-codex.js` (adapter read-only, 136 record) in index. Preventivi dalle funzioni del Builder e dai registri, compatibilità da predicati esistenti o esplicitamente non mappata. Nessuna modifica a salvataggi, economia, asset o tecnologie. Test Codex e regressioni Builder/economia/save/runtime PASS in locale; API verificata nel browser. Suite aggiunta a Runtime integrity. Audit #159 incorporato; documentato D-CODEX-01. Nessun merge/deploy implicito.

## 2026-11-05 — Censimento iniziale CONQUER CODEX

Branch documentale `docs/codex-catalog-audit-20261105`, base `main` `bcf3cd7`. Aggiunto `docs/CODEX-CATALOG-AUDIT.md` con registri, chiavi, proprietari e limiti delle sette famiglie; distinto Asset Lab da catalogo gameplay e stato delle PR aperte. Aggiornati STATUS/BACKLOG e indice README. Nessuna modifica runtime/asset/bilanciamento; suite gameplay e browser non eseguite. ROADMAP e DECISIONS invariate: questa fase documenta fonti e prossimi passi senza cambiare milestone né introdurre contratti runtime.

05/11/2026 — `feature/falconry`: nuova stanza Falconiera (torri in pietra W2–W3 a falde, ultimo piano) con caccia di 4 razioni al giorno e voliera Blender sul tetto montata da `ROOM_EXTERIOR` (montaggio `roof` per le stanze); nuovo valore Prestigio del castello dalle stanze di corte. Piramide: STATUS, BACKLOG, DECISIONS (D-ROOM-EXT-01 esteso alle stanze sul tetto; D-PRESTIGE-01). ROADMAP invariata: la Falconiera era già approvata nel catalogo.

06/11/2026 — `chore/ci-p1-browser-dedup-20261106` (pre-merge): introdotta concurrency per tutti i 25 workflow (cancel run superati solo PR), eliminati full suite duplicati in Main fixes/Gate/WebGPU, unificato Playwright 1.56.1/Chromium con cache in composite action, concentrato audit visivo in Asset Lab (browser condizionale ai file visivi), limitato WebGPU a modifiche renderer e lancio manuale, preservate integrità/economia/guard documentale e ampliato P0 full a world3d/castle3d. Test di regressione `qa/ci-p1-regression.cjs` e documentazione `docs/CI.md` aggiornati. ROADMAP invariata.



06/11/2026 — branch `feature/local-production-haulage-20261106` (pre-merge): introdotto `ConquerHaulage`, traffico visivo reale delle merci trattenute dall'economia locale e del legname da bonifica fino ai Piazzali magazzino. Percorsi tramite `ConquerVehicles` sulle strade terminate, scelta del deposito connesso migliore, attesa in mancanza di route, carro carico in andata e vuoto in ritorno, sincronizzato alla pausa e al calendario. Kit carro, cavalli e conducenti 2D già esistenti; nessuna nuova risorsa, inventario o modello 3D. Aggiunti pannello Piazzale, QA e workflow Economy flows. Documenti STATUS/BACKLOG/DECISIONS/feature-backlog aggiornati; ROADMAP invariata.


06/11/2026 — `chore/ci-p0-consolidation-20261106` (pre-merge): CI P0. Ritirati 11 workflow obsoleti/monouso senza cancellare test. `settlement-routing-spawn.yml` mantiene ID check ma passa da full `qa/*-regression.cjs` su qualsiasi PR a smoke veloci sulle PR isolate, full pre-merge su cambiamenti nei moduli condivisi e full domenicale/manuale. Conservati runtime integrity, economy, governance. Aggiunti `qa/ci-p0-regression.cjs` e `docs/CI.md`. ROADMAP di gioco invariata; P1 Playwright/dedup ancora aperto.


06/11/2026 — Integrazione #155: fixture CIRCLE aggiornata a torri W2 esplicite per i granai e relativo towerTier; le W1 non ammettono granai secondo la nuova regola. Nessuna variazione alle scorte o alle regole CIRCLE.

## 2026-11-05 — Latrina nelle torri W1 (branch `fix/latrine-towers`)

- Correzione dell'utente: la latrina va al piano 2 delle torri W1 in pietra, con lo sbalzo sulla faccia esterna libera; non va più nelle sezioni costruite.
- Validazione con l'utente (12/11): falda a lastra unica con gronda corta (5 cm davanti, 3 ai lati) appoggiata su timpani in pietra; panca a 3 fori dentro lo sbalzo (Blender), non più sedili nella stanza. 2.5D: lo sbalzo dietro la torre si disegna prima del corpo del castello (la torre lo copre); nel cutaway quello sul lato tagliato perde solo la facciata, scarichi e fori sotto lo sbalzo spariscono; torre madre e sottotorri si coprono solo quando una sta davvero davanti. Lab: variante «Grande quadrata L3 + sottotorre W1 latrina» (lo stage accetta `attach` per le sottotorri).
- Falda dello sbalzo rivista con l'utente (11/11): una lastra unica, il doppio di pendenza (0,24 U) e di sporgenza (12 cm davanti, 8 ai lati). Decisione dell'utente: il renderer 2.5D sarà dismesso (tranne scatter e personaggi), lavoro in un branch a parte; gli asset si verificano in 3D.

- Revisione: con una stanza assegnata la torre W1 perde la scala a chiocciola; latrina comune a 3 fori, meno sporgente, falda corretta, stanza arredata; sbalzo leggibile nel cutaway. Deroga d'audit motivata per «sagoma-conservata» sullo sbalzo crollato della torre quadrata.
- Le torri W1 ricevono una stanza per piano, ma con la scala a chiocciola accettano solo Colombaia (ultimo piano), Latrina, Prigione, Tesoro e Armeria.
- `ROOM_EXTERIOR` monta l'elemento `face` anche sulle torri; le feritoie della faccia gli lasciano il posto. Asset Lab: tre varianti di torre W1 nuove, la variante della sezione con latrina rimossa; baseline aggiornata.
- Piramide: STATUS, BACKLOG, DECISIONS (D-ROOM-EXT-01, prima applicazione). ROADMAP invariata.


05/11/2026 — `feature/roof-pitch-75` (BC-251105-08): pendenza dei tetti a 75° aggiunta al set 30/45/60° (`ROOF_PITCHES`, `ROOF_PITCH_COST[75]` = 9 legno · 3 oro · 1 pietra per tetto), opzione nella scheda «Pendenza dei tetti». Asset Lab: torri e porte a falde in pietra hanno gli stati «Tetto 30°/60°/75°» (gruppo `pendenza`, cattura con `State.policies.roofPitch` temporaneo). Nuova `qa/roof-pitch-regression.cjs` (in CI `tower-variants-regression`). Piramide: STATUS, BACKLOG, feature-backlog. ROADMAP e DECISIONS invariate: estende un contratto già esistente.

06/11/2026 — `feature/orto-di-corte` (pre-merge): BC-251105-11 deciso dall'utente come **orto di corte**. Nuovo annesso `kitchenGarden` del Municipio (3×2U, L1, max 2, su terreno aperto entro 7U, mai su lotti altrui); ogni orto completo produce 2 cibo del signore per giornata lavorativa, anche in allarme/assedio. Modello Blender `kitchenGarden` in `civic-models.js` e nell'Asset Lab (audit: 0 errori, baseline aggiornata solo per la nuova voce). Test in `civic-annex-regression` e `labor-jobs-regression`. Aggiornati STATUS/BACKLOG/DECISIONS, feature-backlog e guida annessi civili; ROADMAP invariata.


05/11/2026 — `feature/bc-scale`: BC-251105-01 scala lignea e BC-251105-02 scala lapidea ai camminamenti (upgrade del muro dall'ispettore, modelli Blender, accesso della rete wall-walk per le truppe, crollo in breccia, Asset Lab). Piramide: STATUS, BACKLOG, feature-backlog. ROADMAP e DECISIONS invariate: nuovo upgrade dentro il contratto esistente dei camminamenti.

06/11/2026 — Integrazione PR #175: riallineata a main b62d0b9 (#173/#174). Risolti conflitti preservando rampe, H4 e torre lignea. Corretto il test costiero intermittente: fixture con seedRand reale, prima assente (3 fallimenti su 20); nessuna modifica al runtime costiero.

06/11/2026 — `feature/wood-tower-h2` (BC-251105-06): nuova **torre lignea a telaio H2** nel Builder (Torri › Legno › «Telaio H2»), 1,5×1,5U, sempre coperta. Modello Blender `frameTower` (`tools/blender/build_wood_fort.py`): piano terra chiuso in tronchi, P1 con telaio controventato a vista e tamponamenti chiari, ballatoio con parapetto, tetto a padiglione e bandiera. Se è il mastio accetta l'ingresso rialzato (scala lignea/lapidea e ponte levatoio) con porta al P1. Cantiere, cutaway e Lab inclusi. Costo 55 oro / 130 legno, 6,5 giorni. Piramide: STATUS, BACKLOG, feature-backlog. ROADMAP e DECISIONS invariate: è una variante di una famiglia esistente.

06/11/2026 — `feature/tower-w2-h4` (pre-merge): BC-251105-07 valutata e approvata. La torre quadrata in pietra W2 indipendente sale fino a H4 (`towerH4Allowed`, `maxStructureLevel` 4): altezza 5,95 U più il tier, costo livello ×3,35. Pulsante «4 levels (W2)» nel menu torri, due varianti W2 H4 nell'Asset Lab, nuova `qa/tower-h4-regression.cjs`. STATUS, BACKLOG e feature-backlog aggiornati; ROADMAP e DECISIONS invariate (estensione di un limite, nessun contratto nuovo).


06/11/2026 — `feature/ramps-stairs`: BC-251105-12/13 rampe e scalinate sui dislivelli (`src/settlement-slopeways.js`), costruibili, percorribili dal pathfinding (carri e mezzi pesanti solo sulle rampe), nel Lab con audit; test `qa/slopeways-regression.cjs`. Piramide: STATUS, BACKLOG, feature-backlog. ROADMAP e DECISIONS invariate: nuova struttura dentro contratti esistenti (attraversamenti come i ponti).

05/11/2026 — `feature/founding-storage-yard-20261105` (pre-merge): aggiunto il tipo `storageYard` «Piazzale · Magazzino», 2×2U, fondazione entro 7U dal primo pozzo, espandibile a 4×4/6×6 con costi e collisioni, inventario visualizzato direttamente dal ledger unico del castello. Garantito un L1 al taglialegna con piazzale anche in presenza di saturazione cantieri; risolta la mancata crescita apparente del legname: quota trattenuta della produzione Logging Camp ora nel magazzino entro capienza, eccedenza sul mercato, anziché restare azzerata dall'obiettivo riserva 70 a fronte di stock iniziale 200. Salvataggi vecchi migrati senza stock duplicato; Canvas, World3D e tre mesh in Asset Lab (categoria Produzione); test specifici e CI Economy flows. ROADMAP invariata, DECISIONS/BACKLOG/STATUS e feature-backlog aggiornati.


05/11/2026 — `fix/forestry-l1-clearing-cost-20261105` (pre-merge): capanno del taglialegna ridotto da 25 a 5 legname (35 oro invariati); nuovo tool Terraforming «Rimuovi foresta», che crea un job L1 persistente e pagato. La rimozione del bosco e l'accredito della resa in legname nel castello avvengono solo alla fine del lavoro. Aggiunti regressione dedicata e hook CI Economy flows. ROADMAP invariata; aggiornati STATUS/BACKLOG/DECISIONS e backlog Builder. CI e merge da verificare su GitHub.


05/11/2026 — `fix/audit-sheet-grid`: i fogli provini per categoria vanno a griglia da 8 colonne. Lo sfondo neutro evita che le celle vuote sembrino un esito verde. Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: è uno strumento di QA, non cambia contratti.

## 2026-11-09 — Coperture della long house (branch `feature/longhouse-roofs`)

- BC-251105-09: la long house lignea W1/W2 ha tre manti a scelta nel pannello (scandole, paglia, zolle erbose), generati nel modello Blender, e uno sfiatatoio nel colmo da cui esce il fumo del focolare. Quattro varianti nuove nell'Asset Lab. Piramide: STATUS, BACKLOG, CHANGELOG e `feature-backlog.md`. ROADMAP e DECISIONS invariate: nessun contratto nuovo, solo un campo di variante.

05/11/2026 — `feature/double-crenel` (BC-251105-04): nuovi stili delle merlature «Merlo doppio» (merli lunghi il doppio sulle mura, sequenza 11011011) e «Doppia fila» (seconda fila di merli sul lato interno del cammino delle mura). Entrambi selezionabili nel Centro di controllo › Cantieri, presente nel Lab. Piramide: STATUS, BACKLOG, CHANGELOG, feature-backlog. ROADMAP e DECISIONS invariate: estende un contratto esistente (`State.policies.crenelStyle`).

## 2026-11-02 — Mare al 30% e Molo (branch `mare`)

- **Trabucco come unità** (`src/settlement-trebuchets.js`): pulsante *Assault · trebuchet* nel pannello Combat, si piazza fuori dalle mura e punta la fortificazione più vicina entro 28U; montaggio di 6 s (animazione del modello), poi una pietra infuocata per ciclo (6 s) con danno reale (`attackStructure` arma trebuchet, forza 0,5) e nuovo bersaglio quando il primo crolla; 4 serventi, fermo senza serventi. Test `qa/trebuchet-regression.cjs`.
- Performance assedio: `pointBlockedForPeasant` usa un indice spaziale delle strutture (celle 4U) nella fotografia degli ostacoli; stessi risultati su 20.000 punti, 17× più veloce. Il primo tick dell'assalto sul layout TEST passa da 63 s a ~0,9 s.
- Layout TEST: mura con `flip` (cammino di ronda e lato esterno corretti: torre d'assedio fuori dalle mura) e porta girata verso nord.
- Performance (layout TEST, 166 strutture, 6 navi, 163 abitanti): da ~940 ms a ~30–75 ms per frame. (1) Gli artigiani senza bottega né mercato ricalcolavano a ogni frame la strada fino al pozzo (`structureAccessPoint`, ~30 ms ciascuno): ora il punto è in cache fino al cambio di navigazione. (2) Le navi ricostruivano la mesh a ogni frame per rollio e beccheggio (~19 ms una nave grande): ora la mesh si costruisce una volta nel sistema della nave e si sposta con una trasformazione rigida (flotta da 58 a 6 ms). (3) Atlante delle figure con riquadri da 64 px (1024 posti), canvas `willReadFrequently` per la rilettura delle caselle, pre-caricamento dei marinai solo per le pose ferma e camminata.
- DEV **Carica layout**: layout di prova salvati in `layouts/<nome>.json` (stesso formato del salvataggio locale) e richiamabili dal menu DEV. Primo layout `TEST`: Portoreale, villaggio medio con castello a 4 torri in cutaway con stanze e arcieri, mura T3 pattugliate, porta con guardie, campo d'addestramento, molo militare e commerciale, 6 navi, pattuglie di picchieri.
- Personaggi con profondità in WebGL: contadini, lavoratori con attrezzo, carpentieri e marinai passano dal meccanismo dei soldati (carta con test di profondità). Ogni posa si dipinge una volta in un atlante 2048 (riquadri 96 px, 441 posti, sfratto dei meno usati), le animazioni sono divise in 8 fasi, la direzione è la stessa carta ribaltata, alla GPU va solo la casella nuova. Le pose degli equipaggi si preparano nei tempi morti. Ora uno scafo, una vela o un molo davanti nascondono il personaggio.
- Banchina perpendicolare alla riva: pontili su entrambi i lati, approdo ridotto a 0,3U sulla banchina; test del molo esteso.
- Magnete delle mura sui lati della banchina: muro dritto all'esterno, addossato alla faccia, alla quota della banchina su zoccolo.
- Gabbiani (`src/settlement-gulls.js`, sprite 2D, solo grafica): stormi che girano sopra costa, moli e acqua vicina, con battiti d'ala, planate e ombra; altri posati su scogli, spiagge e teste dei moli. Di notte non volano, con la tempesta sono la metà.
- Onde (`ConquerCoast.drawWaves`, solo grafica, tempo reale, entrambi i renderer): creste di schiuma a tratti che salgono sulla spiaggia e si ritirano, spruzzi sugli scogli, riflessi in mare aperto. Il meteo cambia la forza (calma 0,6, vento 1, tempesta 1,6); di notte restano deboli riflessi.
- Moli commerciali e militari: un selettore nel pannello del molo (Commerciale di default). Le navi militari del giocatore attraccano solo ai moli militari; mercantili, convogli e pescatori solo ai commerciali e alle banchine. Nuovo pulsante **Attracca** nei comandi: le navi selezionate vanno all'attracco militare libero più vicino.
- Le bandiere delle navi sventolano tutte dalla stessa parte, sottovento: un vento per mappa (`ConquerShips.windHeading`, dal seme), e la rotta della nave non le fa più girare.
- Comandi unità per le navi militari del giocatore (`settlement-fleet.js`, agganciati agli ordini di `settlement-combat.js`). Si selezionano con un clic o un riquadro (Shift per aggiungere) e un riquadro giallo le evidenzia. Clic sul mare: la nave salpa lungo la rotta e resta all'ancora lì; più navi si mettono in fila. Clic su una nave straniera: la nave le si avvicina e a 16U parte la battaglia navale. Clic su un molo: la nave va a ormeggiare a un attracco libero. Le navi all'ancora vengono salvate nel punto in cui si trovano.
- Fix: il pagliolo delle barche aperte (barca da pesca, barca da carico, barchetta) era sotto o vicino alla linea di galleggiamento e il mare si vedeva dentro lo scafo, soprattutto con il rollio. Ora sta circa 0,35 m sopra l'acqua (`floor` in `build_ships.py`); un test controlla che ogni nave resti asciutta col rollio massimo.
- Navigazione in mare (`src/settlement-sea-nav.js`): griglia di 1U sul mare che esclude terra, scogli, banchine, moli e scali, con lo spazio libero di ogni cella per la larghezza dello scafo. Rotte A* lisciate; le navi si muovono a velocità reale e girano gradualmente; chi sta dietro aspetta se il suo scafo sta per toccare un'altra nave, con un limite di attesa. Pescatori e navi mercantili dei convogli seguono queste rotte. Tutte le navi hanno rollio e beccheggio (più le barche piccole e in navigazione).
- Pescatori: metà delle famiglie usa la barchetta a remi (remi separati in Blender che vogano) e metà la barca a vela; sul punto di pesca la rete (`castNet`, kit Blender pesca) viene calata, lasciata e salpata a ciclo; i punti di pesca stanno a 10U l'uno dall'altro.
- Cantiere navale: i carpentieri si vedono al lavoro lungo lo scafo sullo scalo (martello e ascia, animazioni dei cantieri edili), di giorno nei giorni feriali, tanti quanti l'economia ne assegna allo scalo.
- Costa (`src/settlement-coast.js`): spiaggia nelle insenature, costruibile; scogli sui promontori (vertici della costa che sporgono più di 1,2U verso il mare rispetto ai vicini). Gli scogli formano una fascia di 2,6U a terra e 1,2U in mare che le unità non attraversano e dove strade ed edifici non si possono costruire, tranne la banchina. Il terreno è dipinto a sabbia o pietra; scogli, secche, barche tirate a secco e legni portati dal mare vengono dal kit Blender waterside (`waterside-models.js`).
- Navi mercantili come carovane: nuovi mezzi `shipSmall` (300 punti = 3 carri) e `shipLarge` (900 = 9 carri) in `settlement-commerce.js`. I convogli del Mastio possono partire via mare se c'è un molo o una banchina, scegliendo un'uscita via mare; in mare il viaggio è più veloce (40U/giorno). Le navi (`src/settlement-sea-convoys.js`) si vedono lasciare il porto all'andata e rientrare al ritorno.
- DEV: nel pannello di un molo selezionato, `Fai arrivare qui` ormeggia a quel molo una nave del tipo e della bandiera scelti (da rimuovere poi).
- Cantiere navale (`src/settlement-shipyard.js`, molo con `yard:1|2`): si aggancia alla costa dal menu Porto. L1 ha lo scalo di 7U in mare e 5U a terra e costruisce barca, carico e caravella; L2 ha 10U in mare, 12U di piazzale e una gru a ruota, e costruisce anche cocca e nave latina. Si ordina una nave alla volta dal pannello (tipo e bandiera, costo pagato subito); fino a 3 carpentieri L1 lavorano nei giorni feriali e lo scafo cresce in fasi (ossatura, fasciame, ponte e castelli, alberi). Poi c'è il varo lungo lo scalo e la nave entra nella flotta. Kit Blender `tools/blender/build_shipyard.py` → `src/assets/shipyard-models.js` (scalo L1/L2, tettoia, ossatura), nell'Asset Lab sotto Produzione/Cantiere navale.
- La flotta si salva con il villaggio (`State.village.fleet`: tipo, bandiera, livrea, attracco) e si ricarica; le barche dei pescatori seguono le loro famiglie.
- Pescatori (`src/settlement-fishers.js`): le case L1 entro 14U da un molo o da una banchina diventano famiglie di pescatori, una per attracco libero, le più vicine prima. Ognuna ha una barca da pesca ormeggiata, che esce all'alba nei giorni feriali verso una zona di pesca al largo e rientra nel pomeriggio; il pescato vale 1,2 di cibo privato per pescatore per giorno lavorativo. Sul lotto ci sono rete stesa, rastrelliera del pesce e ceste (Blender `tools/blender/build_fishing.py` → `src/assets/fishing-models.js`, nell'Asset Lab sotto Produzione/Pescatori).
- Rotte commerciali col mare: niente strada principale né cartello sul lato mare; 3 uscite via mare (centro del lato mare e moncherini di mare dei due lati adiacenti) in `State.village.seaEntries` e in `ConquerConvoys.availableExits()` con `mode:'sea'`. Le uscite stradali non finiscono più sui moncherini di mare.
- Livrea casuale delle navi: ogni nave alla creazione prende a caso pittura dello scafo (fascia e pannelli, 7 colori) e tono del fasciame (5), passabili come `livery` a `ConquerFleet.spawn`.
- Attracchi lungo la banchina (ogni 5U, disattivati entro 4U da un pontile, sotto le mura, vicino alle torri); la flotta li usa dopo i pontili con controllo dello scafo.
- Regola: i muri di banchina mostrano sempre l'esterno all'acqua (flip forzato, anche sulle partite salvate; inversione manuale rifiutata).
- Angoli delle banchine chiusi (prolungamento alle estremità collegate, muri d'angolo sovrapposti); banchine, mura, torri e pontili da banchina possono proseguire oltre la white zone se partono da dentro.
- Torri sulla banchina (lati e vertici, porta verso la banchina, quota della banchina su zoccolo); magnete tra banchine (estremità e facce); texture a blocchi di pietra con giunti e lastricato.
- Navi nel WebGL (mesh dinamiche); pontili da banchina a ≥4U dalla riva e ≥5U tra loro; gru, paranchi e merci sulla banchina.

- Equipaggio militare (arcieri sui castelli, armigeri sul ponte) e battaglia navale dimostrativa: avvicinamento, frecce anche incendiarie, passerella e abbordaggio, incendio e affondamento (`settlement-naval-battle.js`, `qa/naval-battle-regression.cjs`). `settlement-fire.js` esporta `flame`/`smoke`.

- Porto: moli L4/L12, piazzamento solo costa + whitezone; banchina in pietra a due clic con moli agganciati; navi di test nel menu DEV (ormeggio con vele alzate, alla fonda, ordini alle vele). Toppe araldiche 16×10 e bandiere 10×6 per contenere il costo di disegno.

- Mare: copertura massima dal 20% al 30%, la costa arriva nella whitezone per permettere i porti.
- Nuovo Molo (`settlement-pier.js`): legno su pali, 8U sul mare, merci sulle tavole, due attracchi sinistra/destra; agganciato a menu, anteprima, validazione, costi, render 2D/WebGL e inspector.
- Cinque navi modellate in Blender (`build_ships.py`): barca, barca da carico, caravella (piccole); cocca, nave latina (grandi). Registrate nell'Asset Lab, regressione `qa/ships-regression.cjs`. Vele alzate per ogni nave e animazione di alzata/ammainata (morph tra i due stati Blender), con anteprima animata nel Lab. Araldica navale: bandiere e armi sulle vele per navi del giocatore e di regni stranieri, solo bandiera per le mercantili; partizioni araldiche spostate in `heraldry-shapes.js` (condivise con l'editor). Equipaggi civili: marinai che camminano sul ponte e gabbieri che salgono sugli alberi per manovrare le vele (`settlement-ship-crew.js`, dati da Blender, `qa/ship-crew-regression.cjs`). Cantiere del molo: materiali solo sull'approdo, nessun oggetto di cantiere in acqua, materiali in legno.
- Nuova regressione `qa/pier-regression.cjs` e workflow `sea-regression.yml`. ROADMAP e DECISIONS invariati (nessun nuovo contratto oltre la struttura `pier`).
## 2026-11-05 — Pendenza dei tetti di torri e porte (branch `feat/roof-pitch`)

- Nuova scelta globale `State.policies.roofPitch` (30°, 45° default, 60°; persistita locale e cloud) per tutti i tetti a falde in pietra di torri (piramide, due falde, padiglione, rotonde, a D) e porte (grande e piccola). La salita è `tan(pendenza) × semiluce` (raggio sulle rotonde, lato corto sulle quadrate); il piano in legno della porta piccola mantiene il suo colmo fisso.
- Cambio a pagamento dal Centro di controllo › Cantieri, scheda «Pendenza dei tetti»: costo per tetto (`ROOF_PITCH_COST`: 3 legno / 4 legno + 1 oro / 6 legno + 2 oro), cantieri esclusi; le nuove costruzioni seguono la pendenza. Comandi `ConquerGame.commands.roofPitchQuote/setRoofPitch`.
- Correzione cache: la firma del bitmap del corpo castello e quella degli sprite struttura includono ora stile delle merlature e pendenza, così il cambio si vede senza ricaricare.
- QA: Lab con le tre pendenze su torre quadrata, rotonda, due falde, porta grande e piccola; regressioni Node PASS tranne `asset-catalog-regression`, che fallisce identica su main. Asset audit 1081 render, 0 falliti, baseline aggiornata. CI non ancora eseguita.

## 2026-11-05 — Camino laterale delle case L1 (branch `fix/l1-chimney`)

- Le casette L1 hanno un solo camino, in pietra, addossato a una testata, da terra oltre la paglia (prima due camini sul colmo sulle casette da 2 U). La finestra della testata lascia il posto al camino. Nuovo pezzo `chimneySide` nel kit Blender e nel Lab.
- Piramide: STATUS, BACKLOG. DECISIONS e ROADMAP invariate (correzione visiva dentro D-057).

## 2026-11-04 — Long house in legno W1 / W2 (branch `feature/wood-longhouse`)

- Nuova long house lignea: una sezione costruita (`built`) con `material:'wood'`, larga come la W1 (1U) o la W2 (2U), solo piano terra (P0) con le stesse stanze della sezione in pietra al piano terra.
- Modello Blender in `tools/blender/build_wood_fort.py` (campata da 1U ripetuta lungo a→b, testata con porta e testata cieca, tetto a scandole, assi incrociate sui frontoni) → `src/assets/wood-fort-models.js`; i modelli lignei esistenti sono rigenerati identici.
- Asset Lab: 4 varianti nella famiglia Mura e 7 voci nel catalogo strutture; baseline dell'audit estesa con i 32 render nuovi.
- Cutaway corretto: in World 3D ora si apre dal comando, nel 2.5D la stanza non passa più dai compositi del castello in pietra, e il tetto si toglie tutto.
- Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: nuova variante di un tipo esistente, non cambia milestone né contratti.
04/11/2026 — `fix/prepare-architecture-textures`: ridotte le texture architettoniche al formato già usato dal renderer e rimossa la preparazione Canvas all’avvio.

04/11/2026 — `fix/remove-fossil-industry-svg`: rimossi 50 SVG obsoleti di cava e campo taglialegna. Manifest, baseline e regressione del Lab aggiornati alle anteprime 3D.

## 2026-11-03 — Mastio W4 · 3U, più stanze per piano (branch `feature/keep-w4`)

- Nuovo tier W4 (3×3U) per il mastio: piante per piano con 1–4 stanze, tramezzi e porte nel cutaway, stanze assegnate per piano. Lab: 5 righe nella galleria fortificazioni e 16 voci nel catalogo.
- Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: è un prototipo da provare, non cambia milestone né contratti.


## 2026-11-03 — Portico delle sezioni W1 (branch `feature/built-portico`)

- Porticato W1 corretto: stessa geometria in 2.5D, World 3D e cutaway, archi sotto il piano sopraelevato, portico visibile nel cutaway 3D.
- In World 3D il portico W1 è una loggia vera: piano terra arretrato, pilastri e archi, piano rialzato sopra (anche nel cutaway).
- Sotto il portico solo stalle, officina degli armaioli, magazzino e corpo di guardia.
- Il portico ha una stanza arredata per campata, sempre visibile in 3D, e un camminamento lungo i pilastri percorso dalle figure.
- Nuova `qa/built-portico-regression.cjs`; variante «Sezione porticata L2» nel Lab e in baseline.
- Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: correzione di resa e regola sulle stanze, non cambia milestone né contratti.
## 2026-11-04 — Campana d'allarme (branch `feature/alarm-bell`)

- L'allarme del villaggio si propaga dalle campane (chiesa, Municipio, torri T1–T2 a falde con l'upgrade `bell`): raggio d'ascolto, catena di campane, passaparola oltre i raggi. Le case lontane lo sentono più tardi.
- Campanile Blender sul tetto, montato con `ROOM_EXTERIOR`, esteso agli upgrade di struttura e al montaggio `roof`. Il tetto è esclusivo con Colombaia e Falconiera.
- Asset Lab: 6 varianti di torre e il modello; baseline dell'audit aggiornata. Nuova `qa/alarm-bell-regression.cjs`.
- Piramide: STATUS, BACKLOG, DECISIONS (estensione di D-ROOM-EXT-01). ROADMAP invariata: la Campana era già approvata nel catalogo delle stanze.

## 2026-11-04 — Scuderia militare (branch `feature/military-stables`)

- `stables` nelle sezioni costruite W1: 5 cavalli per U, poste in fila nel cutaway. Le sale larghe W2 non ammettono più la scuderia. Una stalla catturata perde i cavalli; senza cibo si macellano quelli di riserva. Le risposte ai messaggeri ripartono a cavallo, 1,5× più veloci.
- Nuova `qa/military-stables-regression.cjs`; una variante nel Lab con la sua baseline.
- Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: è l'estensione di una stanza esistente nella direzione già decisa, senza nuovi contratti.

## 2026-11-04 — Cisterna (branch `feature/cistern`)

- Nuova stanza Cisterna al piano terra delle torri in pietra W2–W3: sempre piena, disseta 60 persone (120 nelle torri grandi) quando i nemici tagliano fuori i pozzi; altrimenti cresce la sete (`thirstDays`). La catena dei secchi attinge alla porta della torre.
- Arredo cutaway (vasca, botola con argano, secchi) da due nuovi pezzi Blender; due righe nella galleria dell'Asset Lab; baseline dell'audit aggiornata.
- Nuova `qa/cistern-regression.cjs`; estese `qa/cutaway-furniture-regression.cjs` e `qa/multi-wells-regression.cjs`.
- Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: è una stanza della direzione già decisa (stanze e annessi al posto di edifici nuovi), senza nuovi contratti.

## 2026-11-04 — Colombaia nelle torri a falde (branch `feature/colombaia`)

- Nuova stanza `dovecote` (Colombaia): ultimo piano di torri in pietra T2/T3 L2–L3 con tetto a falde. Lettere per colombo viaggiatore 4× più veloci verso la torre-colombaia, risposta immediata senza corriere di ritorno.
- Lanterna Blender sull'apice del tetto (3D e 2.5D), parete dei nidi e posatoio nel cutaway, registri lanterna e arredi nell'Asset Lab, tre varianti di galleria; baseline dell'audit aggiornata.
- Nuova `qa/dovecote-regression.cjs` nel workflow delle varianti di torre.
- Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: la Colombaia era già approvata come idea nel catalogo delle stanze e torri; la regola «una sola funzione sotto il tetto» è annotata in STATUS.

## 2026-11-04 — Infermeria nelle sezioni costruite (branch `feature/infirmary`)

- Nuova stanza Infermeria, solo nelle sezioni costruite (piano terra e primo piano della W1, sala larga W2).
  - Ogni giorno, con il personale pagato, ricovera i caduti nella zona gialla (60% di sopravvivenza, ritorno dopo 3 giorni a metà vita) e cura i feriti.
  - I letti liberi danno +1 di felicità settimanale a L1 e L2.
- Nuovi arredi Blender: letto d'infermeria (testiera al muro, letti perpendicolari, 6 per stanza normale e 12 per la grande) e scaffale delle erbe. Gli arredi del cutaway entrano nell'Asset Lab, che ora ha anche due varianti di infermeria nel palco del motore.
- Nuova `qa/infirmary-regression.cjs`; `cutaway-furniture-regression.cjs` copre il nuovo ruolo.
- Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: la stanza segue la direzione già concordata (ampliare gli edifici con stanze, con effetti reali sulla simulazione) e non cambia contratti.

## 2026-11-04 — Elementi esterni delle stanze e Latrina (branch `feature/room-exterior-latrine`)

- Nuovo contratto `ROOM_EXTERIOR`: una stanza può aggiungere un elemento all'esterno dell'edificio, disegnato da tutti i renderer con un'unica geometria e incluso nel crollo.
- Prima applicazione: la latrina (garderobe) a sbalzo su mensole al piano 2 delle sezioni W1, con lo scarico verso terra. Effetto in gioco: igiene della guarnigione, con fino al 10% degli arcieri malati quando mancano latrine per una guarnigione grande. La latrina è rompibile dall'artiglieria e si può ricostruire.
- Nuovi `src/settlement-room-exterior.js`, `tools/blender/build_garderobe.py`, `src/assets/garderobe-models.js`, il pezzo d'arredo `latrineSeat` e `qa/room-exterior-latrine-regression.cjs`. Nel Lab: la variante e il modello.
- Piramide: STATUS, BACKLOG, DECISIONS (D-ROOM-EXT-01). ROADMAP invariata: la latrina era già approvata nel catalogo delle stanze, quindi non cambia milestone.
- CI: il modello della garderobe è nel Lab sotto «Edifici», come il kit case, perché «Fortificazioni» contiene solo mesh del motore. Il job browser di `main-fixes-regression.yml` è fissato su `ubuntu-24.04` come gli altri job browser: Playwright 1.56 non ha Chromium per `ubuntu-latest` (26.04).

## 2026-11-03 — Tribunale in seduta (branch `feature/crime-tribunal-scene`, su `feature/crime-buildings`)

- **Scena:** quando il Municipio selezionato mostra il piano del tribunale, nei giorni feriali dalle 9 alle 17 e senza allarme, la sala si riempie di persone.
  - **Chi:** giudici in toga e berretto rossi (quello che presiede alza la mano), cancelliere che scrive, prigioniero a mani legate tra due guardie, pubblico sulle panche.
  - **Come:** nuovo modulo `src/settlement-court-people.js`; i posti vengono da `ConquerCivic3D.roomSlots`, che condivide il layout con l'arredo.
- **Prigioni occupate:** al piano terra, da 1 a 5 detenuti per cella (alle sbarre o seduti sulla paglia, sbarre ridisegnate davanti) e carceriere al tavolo nel Municipio; lo stesso nelle prigioni del castello. A ogni ora.
- **Gogna, forca e patibolo in uso:** gogna occupata (lun–sab, 8–17) con capannello che schernisce; «giorno di giustizia» (venerdì 10–12) con boia incappucciato sul palco, magistrato che legge sul patibolo, guardie alla scala e folla. Scene sobrie, senza condannato sul palco né esecuzione.
- **Costumi di ruolo:** catalogo separato `ConquerWardrobe.ROLE_PIECES` (giudice, cancelliere, prigioniero, boia), mai assegnato per stagione. Nel Lab sotto *Costumi di ruolo*.
- **Prove:** nuova `qa/court-people-regression.cjs`, anche nel workflow CRIME. Specifica in [crime.md](../crime.md).
- **Piramide:** STATUS, BACKLOG (C-04 avviato). ROADMAP e DECISIONS invariate: è la prima scena visiva di C-04 e non cambia contratti.

## 2026-11-03 — Edifici e stanze di CRIME nel Builder (branch `feature/crime-buildings`)

- **Municipio:** una stanza per piano (tante quante i livelli) con consiglio, tribunale (L2+), corpo di guardia e prigione, arredate sull'intero piano e viste un piano per volta col cutaway per piani (unito da `feature/cutaway-floors`).
- **Capienze:** detenuti (5 per cella) e sentinelle in `ConquerSiege.capacity()`; prigioni solo al piano terra (P0), nel castello e nel Municipio.
- **Ospizio:** annesso della Chiesa L2, casa lunga a due piani (4,5 × 2,4 U) nello stile delle case con ballatoio al P1.
- **Gogna, forca e patibolo:** tre strutture di piazza collocabili, con modelli Blender, nel Lab e nel Builder; in `/crime/` il patibolo è separato dalla forca.
- **Prove:** nuova regressione `qa/crime-buildings-regression.cjs`, anche in CI. Specifica in [crime.md](../crime.md).
- **Piramide:** STATUS, BACKLOG (C-02 e C-03 su branch), DECISIONS (tribunale nel Municipio). ROADMAP invariata.

## 2026-11-04 — Case L4 in 3D con il kit Blender (branch `feature/houses-blender-l4`)

- Le case L4 in World 3D usano il kit: torrette d'angolo tonde e quadrate (muri in pietra e graticcio, finestre del kit, tetto conico o a piramide con pinnacolo, nuovi pezzi Blender) e abbaini con finestra del kit. Kit a 11 pezzi; 2 voci nuove nel Lab.
- Piramide: STATUS, BACKLOG. DECISIONS invariata (applica D-057: pilota L3, poi gli altri livelli); ROADMAP invariata.

## 2026-11-03 — Case L1 e L2 in 3D con il kit Blender (branch `feature/houses-blender-l1`)

- Anche le case L2 in World 3D usano il kit (gli stessi pezzi delle L3, su un corpo solo, come nel disegno procedurale).
- Tetti corretti: le falde del kit mostravano il sottotetto bruno sopra l'ardesia e la paglia (falde avvolte al contrario nel builder Blender); ora ardesia grigia su L2/L3 e paglia sulle L1. Verificata l'argilla: mattoni, coppi e dettagli del kit coerenti, senza pietra o ardesia grigie.

- Le casette L1 in World 3D sono costruite col kit: tetto di paglia, finestre rustiche con anta, porta a tavole, telaio di pali e travi, comignoli. Kit a 9 pezzi; corrette le chiavi della baseline dell'audit per il kit (prima non venivano mai riconosciute).
- Piramide: STATUS, BACKLOG. DECISIONS invariata (applica D-057: pilota L3, poi gli altri livelli); ROADMAP invariata.
## 2026-11-03 — Cucine solo nelle sezioni costruite (branch `feature/kitchen-built-only`)

- La cucina si assegna solo al piano terra delle sezioni costruite (W1 sezione, W2 sala larga), non più in torri o porte; i salvataggi esistenti perdono le cucine fuori regola al caricamento.
- Nuova `qa/kitchen-rooms-regression.cjs`.
- Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: è una regola di gioco sulle stanze, non cambia milestone né contratti.

## 2026-11-02 — Case L3 in 3D con kit Blender, pilota (branch `feature/houses-blender`)

- Le case L3 in World 3D sono costruite con un kit Blender (finestre, porta, tetto a 60°, comignolo, travi dello sporto) montato sulle piante procedurali del gioco: graticcio e finestre su tutti i lati. Il fallback 2.5D resta invariato.
- Nuovi `tools/blender/build_houses.py`, `src/assets/house-models.js`, `src/settlement-house3d.js`, `qa/house3d-regression.cjs`; 6 voci nel Lab.
- Piramide: STATUS, BACKLOG, DECISIONS (D-057). ROADMAP invariata: è una scelta di resa grafica delle case, non cambia milestone né la priorità P1 economia.
## 2026-11-03 — Combat: chiuso il refactor del renderer

- Recuperato il residuo della branch combat a partire dal runtime main f603d514: presentazione tattica separata, nessuna regressione al prototipo vecchio. Disegno di frecce/pietre/lampi spostato fuori dalle regole.
- Aggiornati Builder, /camp e harness di test; aggiunti test del confine stato/disegno, CI e documentazione del contratto. 118 suite PASS, trace equivalenti in cinque scenari e pixel browser identici prima/dopo. Lab: 784 render e zero fail; avvisi/drift registrati separatamente.
- Cleanup combat previsto solo dopo promozione del commit verificato. Nessuna nuova PR. Roadmap di prodotto invariata; contratto tecnico registrato in DECISIONS.

## 2026-11-03 — Cutaway per piani (branch `feature/cutaway-floors`)

- Lo spaccato mostra un piano per volta: ▲ ▼ sopra l'edificio selezionato e nell'ispettore (nuovo e vecchio) tolgono o rimettono i piani superiori. Un solo comando, `StructureCommands.stepCutawayFloor`, e un campo `s.cutawayFloor`.
- **Castello** (torri, porte, sezioni costruite): per default tutti i piani come prima. Scendendo, muri, finestre, solai, arredi, scale a pioli e occupanti si fermano al soffitto del piano in vista; la sottotorre segue la madre. Sia in 2.5D sia in WebGL.
- **Edifici civici:** per default il piano terra come prima. Il Municipio apre anche i piani superiori del suo modello (L1–L2: 2 piani, L3: 3), con pavimento di tavole, pareti di fondo tagliate al soffitto e torre a moncone. Gli altri edifici civici hanno un solo piano finché non hanno interni ai piani alti.
- **Prove:** nuova `qa/cutaway-floors-regression.cjs` con workflow dedicato.
- **Piramide:** STATUS, BACKLOG, DECISIONS (D-CUT-01). ROADMAP invariata.

## 2026-11-03 — Hardening e skeleton CANS, senza ripristino del vecchio combat

- **Browser locale PASS:** avvio con WebGL senza errori, diagnostica locale senza fetch, CANS assente dal bootstrap e caricato solo su richiesta con prenotazione esclusiva funzionante. 107 controlli di sintassi PASS.
- Recuperati da audit-hardening soltanto i residui mancanti: API telemetria disattivata e rimozione dell'invio pubblico diretto; mantenute diagnostica locale e implementazione salvataggi attuale #93. Nuovi test comportamentali e workflow Runtime integrity.
- Conservato lo skeleton CANS opt-in con specifica, 11 regressioni e workflow anche per main; nessun adapter o cittadino reale dichiarato completo.
- Combat conserva un residuo utile: separazione del renderer overlay da riconciliare sul runtime attuale; nessun rollback di capitano, battaglie, animazioni o pattuglie. Branch conservata.
- QA locale: 5 runtime test e 116 suite di regressione verificate; guard statico Lab allineato alla telemetria sempre locale. Prevista pulizia di cans/audit-hardening solo dopo promozione verificata. ROADMAP e DECISIONS invariate nei contratti; dettaglio in STATUS.


## 2026-11-03 — Consolidamento assedio, events e messaggeri senza 3D

- Confrontati i tre branch selezionati con main 49831855: nessun residuo utile da integrare; assedio coperto da #61, eventi da #78/#110, cavalieri/messaggeri 2D da #96 e convogli da #105.
- 18/18 regressioni pertinenti superate. Il codice 3D del vecchio branch cavalieri resta escluso (D-046); nessuna regressione al vecchio inventario o al vecchio modello danni.
- Workflow di pulizia limitato ai tre commit verificati, con protezione dei ref aggiornati e delle PR aperte. Nessuna nuova PR o modifica al runtime.


## 2026-11-02 — Ballatoi di torri e porte (branch `feature/tower-hoardings`)

- Ballatoio di legno come aggiunta temporanea (Montato / Smontato) sulle torri in pietra (quadrata, rotonda, a D) e sulle porte in pietra grande e piccola, merlate o a falde: il tetto resta quello costruito, sotto le falde il ballatoio pende sotto la gronda. Sulle porte solo sul fronte esterno; sulle torri si interrompe contro porte e torri attaccate più alte. Nuova regola D-GATE-01: le torri agganciate a una porta hanno ingresso e lato interno sempre sul retro della porta. Modello Blender (`tools/blender/build_hoarding.py`) ripetuto lungo il profilo; brucia, esclude le macchine in cima alla torre. Stato e prove in [STATUS](STATUS.md). ROADMAP invariata; DECISIONS: aggiunta D-GATE-01; nuova variante `hoarding` dei tipi `tower` e `gate`, nessun tipo nuovo.
## 2026-11-02 — Fronte bottega e insegna a bandiera, fase 2 (branch `feature/l3-workshop-cutaway`)

- Le case L3 con bottega mostrano su strada una vetrina a ante (banco e tettoia di giorno, ante chiuse la notte e la domenica) e un'insegna a bandiera di ferro accanto alla porta, con l'emblema del mestiere; la finestra del pianterreno dietro la vetrina sparisce.
- Asset Lab: stato «Bottega chiusa»; corretti nello stage la cache urbana non invalidata (catture delle case senza travi e finestre) e la maschera che ritagliava le travi scure. Baseline delle 21 voci «Botteghe L3» rifatta. Nessuna regressione nel rendering del gioco: verificato sul fotogramma senza maschera.
- Piramide: STATUS, BACKLOG (insegne e merci in facciata in fase 2 su branch). DECISIONS e ROADMAP invariate: è il completamento visivo già previsto da D-053/D-059.


## 2026-11-02 — Cutaway delle botteghe L3, fase 1 (branch `feature/l3-workshop-cutaway`)

- La casa L3 selezionata con una bottega mostra il pianterreno in sezione, arredato per mestiere, con il banco su strada e l'artigiano al lavoro durante l'orario di bottega. Modulo `src/settlement-shop-cutaway.js`; agganci in 2.5D, WebGL, facciate, fumo, occlusione delle figure e passaggio della popolazione.
- Asset Lab: 7 voci «Botteghe L3» (stati «Nel gioco» e «Cutaway»), 14 voci aggiunte alla baseline dopo la revisione del foglio provini; i 140 «cambiati» delle fortificazioni (deriva di luce, tutti più chiari) non sono stati riscritti. Nuova regressione `qa/shop-cutaway-regression.cjs`.
- Piramide: STATUS, BACKLOG (chiusa in fase 1 la voce «cutaway delle botteghe e persone all'interno»), DECISIONS (D-059). ROADMAP invariata: è un completamento visivo di #101, non cambia milestone né priorità P1 economia.

## 2026-11-03 — Le case bruciate crollano (branch `fix/house-fire-collapse`)

- Un incendio lasciato bruciare fino in fondo abbatte case (di ogni livello), locande e mercati, con macerie e braci; prima le case L3/L4 restavano in piedi al 2% di integrità. Regressione dell'incendio estesa.
- Piramide: STATUS, BACKLOG, DECISIONS (D-058, scelta dell'utente). ROADMAP invariata.
## 2026-11-03 — Priorità P0 e riconciliazione circle

- CI CIRCLE estesa a main e alle dipendenze core/stanze/ingresso mastio; fixture VM portabili anche con checkout CRLF Windows.
- Ordine richiesto dall'utente: P0 bridge/circle/jobmanager/knights, P2 messages, P3 pertinenza delle altre branch senza PR.
- Recupero dei soli residui di circle sulla main d8c89556: conflitto script risolto preservando economia/convogli, integrazione mastio rialzato e reset al cambio salvataggio. Nessuna reintegrazione di bridge, JobManager parallelo o cavalieri 3D.
- QA locale: 67 test circle e 113 suite di regressione superati; founding richiede esecuzione isolata dopo fallimento temporale sotto carico. Stato pubblicazione/merge da risolvere tramite SHA Git remoto.

## 2026-11-03 — Economia: regressioni delle tappe 2–5 in CI (PR #109)

- `economy-flows-regression.yml` esegue anche routine, commercio, botteghe L3, convogli, cartelli, diplomazia e veicoli. Corretti in STATUS e BACKLOG gli stati delle tappe 4 (#105) e 5 (#108), già mergiate.

## 2026-10-30 — Stili di merlatura del feudo · branch `feat/crenel-styles`

- Nuova scelta globale in `State.policies.crenelStyle` (persistita locale e cloud): **piatta** (default), **doppia falda** (colmo lungo il muro), **coda di rondine** (corna a V e feritoia sul lato visibile). Vale per tutti i merli in pietra di torri, porte e mura; le nuove costruzioni seguono lo stile scelto.
- Cambio a pagamento dal Centro di controllo › Cantieri, scheda «Stile delle merlature»: costo per merlo dello stile di arrivo (`CRENEL_STYLE_COST`: 1 pietra / 2 pietra + 1 oro / 3 pietra + 2 oro), argilla al posto della pietra sulle strutture in mattone, cantieri esclusi. Comandi `ConquerGame.commands.crenelQuote/setCrenelStyle`.
- Geometria: corona dei merli in `merlonStyleParts`, disegnata identica dal renderer 2.5D e da `settlement-castle3d.js`. Merli più sottili nello spessore del muro (`MERLON_DEPTH_SCALE` 0,72, parapetti allineati) e merlo d'angolo a L su torri quadrate e porte, con pilastro condiviso per le rondini e testata a padiglione per la falda.
- QA: verifica visiva nel Lab dei tre stili su torre quadrata, rotonda, caditoie e porta; `node qa/asset-audit.mjs` 487 render, 0 falliti, avvisi invariati (cantiere progressivo, schemi illustrativi); baseline aggiornata per il nuovo merlo di default. CI non ancora eseguita.
## 2026-10-30 — Municipio e gilda sulle piazze dei pozzi (branch `feature/townhall-guild`)

- Nuovi edifici civici L1–L3 legati ai pozzi: municipio con torre civica centrale, campana e meridiana (orologio al L3), gilda; modelli Blender, cutaway, cantiere e crollo. I modelli civici ora rispettano mattoni/argilla. Stato e prove in [STATUS](STATUS.md); ROADMAP e DECISIONS invariate (estende D-056 senza cambiarne il contratto).
## 2026-10-30 — Più pozzi per villaggio (branch `feature/multi-wells`)

- Dopo la fondazione si possono costruire altri pozzi: ognuno è un centro di espansione (zone, case, campi, antincendio) collegato al primo pozzo con una strada principale, senza nuove strade maestre. Il centro villaggio si designa dall'ispettore come il mastio; i pozzi non centro hanno un nome di quartiere mostrato sulla mappa. Stato e prove in [STATUS](STATUS.md). D-056 in DECISIONS; ROADMAP invariata.

## 2026-11-02 — Moduli isolati economia urbana autonoma integrati

- Recuperato lo scheletro `feature/autonomous-urban-economy`: quattro file `src/economy/` su `main`, senza attivare il runtime. Aggiornati STATUS e BACKLOG con limiti e dipendenze; ROADMAP e DECISIONS invariate.

## 2026-11-02 — CRIME: skeleton criminalità / ordine pubblico (branch `feature/crime-skeleton`)

- Aggiunta route isolata `/crime/`: simulator deterministico a tre indicatori, cinque fasi (malcontento→rivolta), controlli sociali e repressivi, guardie/prigione/ospizio/gogna/patibolo/tribunale come fixture, arresti dimostrativi, grafico storico, cronaca e localStorage separato. Aggiunti `docs/crime.md` e `qa/crime-regression.cjs`.
- Stato: **solo branch**, motore e regressioni isolati verificati in harness JS; Node CLI, CI e browser non ancora verificati al momento del commit. Nessun modello 3D, nuovo tipo di edificio in Builder, NPC reale o integrazione Combat. La roadmap M0–M5 non cambia; decisione del perimetro sandbox in D-CRIME-01.


## 2026-10-30 — Accampamenti: livree, bivacco, accampamento militare fortificabile (branch `feature/tent-livery`)

- Padiglioni con livree a schema e contrasto tra vicini; nuovo kit Blender del campo; bivacco notturno organizzato; accampamento militare a quartieri come struttura del Builder, fortificabile a livelli; modelli e composizioni nel Lab. Stato e prove in [STATUS](STATUS.md). AGENTS.md: verifica visiva nel Lab e obbligo di inserire ogni nuovo modello nel Lab. ROADMAP e DECISIONS invariate: l'accampamento riusa il contratto `eventVenue` (nuova venue `armyCamp`), nessuna decisione architetturale nuova.

## 2026-11-02 — Ingresso rialzato del mastio (branch `feature/mastio-entrance`)

- Il mastio può avere la porta al primo piano con una scala esterna: legno, poi pietra lungo la facciata, e un levatoio dedicato su entrambe che, alzato, chiude il mastio a chi sta a terra. Piano terra cieco, finestra e drappo lasciano il posto alla porta sul suo piano, civili e strade di servizio passano dal piede della scala. Stato e prove in [STATUS](STATUS.md). ROADMAP invariata; DECISIONS: nuova D-MASTIO-01.
- Seconda tappa: il levatoio si alza da solo quando i nemici si avvicinano alla scala e sbarra le porte del mastio sul cammino di ronda; la scala è un ostacolo per chi cammina; scala di legno e battente bruciano (la scala bruciata si ricostruisce); i civili richiamati salgono la rampa a vista prima di entrare. L'ariete non arriva al battente (scelta in D-MASTIO-01).
- Quarta tappa: gli assalitori prendono il mastio con una scala d'assalto alla porta; il battente alzato ha resistenza 60 e cade a colpi d'ascia (o bruciato); chi entra lascia il campo e il mastio risulta violato.
- Terza tappa: il mastio non ha porte sul cammino di ronda; il battente bruciato lascia il vuoto; con scala o battente bruciati gli occupanti calano (e ritirano) una scala a pioli dalla porta.

## 2026-11-02 — Garitte e forme delle falde (branch `feature/bartizans`)

- Torri grandi (T3) quadrate e rotonde in pietra: quattro garitte d'angolo su mensole, merlate o con guglia e bandiera; 3 tiratori per garitta che colpiscono anche il piede della torre fino a 1U. Torri quadrate col tetto a falde: piramide, 2 falde con timpani o 4 falde con colmo lungo metà del tetto (solo estetica, stesso costo; con il colmo due bandiere). Stato e prove in [STATUS](STATUS.md). ROADMAP invariata; DECISIONS invariate: due nuove varianti del tipo `tower`, nessun tipo nuovo.

## 2026-11-02 — Muri sui pendii (branch `feature/walls-on-slopes`)

- I muri si possono costruire sui pendii secondo lo spessore (T1 dolci e scoscesi, T2 dolci, T3 solo in piano) e il muro stesso diventa una scala (una pedata ogni 0,12U) col parapetto merlato che corre accanto, come sulle mura di Sintra. Corretta anche la quota del crollo dei muri su terrazze alte. Stato e prove in [STATUS](STATUS.md). ROADMAP invariata; DECISIONS invariate (regola di posa e disegno dei muri esistenti, nessun tipo nuovo).

## 2026-10-30 — Porta piccola (branch `feature/small-gate`)

- Seconda taglia della porta in pietra: 1×1U, L1–L2, altezze 2,4 / 3,6, costo ×0,6. Portale, ante, grata, torce, stendardi, merli e tetto in scala con la fronte; il corpo di porta 1,5U resta invariato. Stato e prove in [STATUS](STATUS.md). ROADMAP invariata; DECISIONS invariate: nuovo valore di `size` del tipo `gate`, nessun tipo nuovo.
- 02/11: piano alto a graticcio per la porta piccola L2 (legno e intonaco come le case, a sbalzo, costo L1 + 8 oro e 18 legno), falde della porta piccola girate (timpani sui fianchi), cutaway di tutte le porte con le due facce verso la camera aperte.

## 2026-10-30 — Semitorri e torri a D (branch `feature/half-d-towers`)

- Due nuove forme di torre in pietra, orientate verso l'esterno: semitorre aperta alla gola (piccola/media) e torre a D (media/grande). Si agganciano alla fine di un muro con il retro sul muro e, sui fianchi di una porta, formano la porta a due torri tonde con il retro allineato. Stato e prove in [STATUS](STATUS.md). ROADMAP invariata; DECISIONS invariate: nuove varianti di `shape` del tipo `tower`, nessun tipo nuovo.
- Semitorre: scala a pioli a ogni piano, attraverso una botola nel solaio, visibile dalla gola aperta.
- Cantiere e crolli: il ponteggio della D segue la sua pianta; monconi e corone spezzate della semitorre restano aperti dietro.
- Cutaway della torre a D con solai, arredi e scale dentro la pianta a D. Costi per forma: tonda ×1,5, D ×1,25, semitorre ×0,5 rispetto alla quadrata.
- Feritoie laterali della D spostate in avanti, sul mezzo tondo: accanto a una porta restano libere.
- Porte in pietra: una fila di finestre per stanza (L1 nessuna, L2 una, L3 due), non più una per livello a partire dal passaggio.
- Porte: finestra sempre sul retro, due feritoie affiancate sul fronte, aperture visibili anche nel cutaway. Finestre notturne di torri e porte: il vetro illuminato segue la sagoma della finestra invece di un rettangolo.
- Cutaway: finestre e feritoie viste da dentro con lo sprite vero invece di quadrati colorati; i solai delle porte si allineano a quelli delle torri che le fiancheggiano.

## 2026-10-30 — Skeleton /march (branch feature/march-skeleton)

- Creata pagina /march/ con demo isolata: click sulla mappa per ordine di marcia, giornate e viveri, quattro feudi statici, razzie parziali e persistenti, inizio assedio, ritirata volontaria, test esito positivo e conquista opzionale. Codice separato tra engine e UI; salvataggio solo dello scenario demo.
- Nuova regressione qa/march-regression.cjs; verifiche rapide di sintassi e percorso deterministico passate in runtime JS isolato; Node, browser e CI ancora da verificare.
- Documentati in docs/march.md limiti e contratto di integrazione: i feudi della demo **non** sono World/Feudal, il tasto d'assalto è un test e non simula Combat/Siege.
- Aggiornata la piramide di contesto nello stesso branch. Nessuna modifica al Builder, al ledger principale o alla produzione su main.

## 2026-10-30 — Audit integrale aggiornato alla HEAD `cf569992`

- Riletto live `main`, tree, 53 branch, PR recenti e CI. Nuova fotografia: [AUDIT-2026-10-30](AUDIT-2026-10-30.md). **Tre PR ancora aperte: #109/#110/#111; #103 Centro di controllo mergiata 30/10**. Nessun test Node/Chromium eseguito nella presente revisione, solo esiti CI/QA già tracciati.
- Corrette due false attività Builder: **P0-04 L1 cantieri e routine** ora core con #98/#99; **P1-11 mercato/ledger e Beni L3** core con #101. Totale **15 core / 8 parziali**, su 23 ID. `workshop` della Built Section ed operatori civici/bonus restano oggetti distinti dalle botteghe e servizi già presenti.
- Registrati come **MERGED** #61 danni, #65 cutaway, #77 cantieri visivi, #78 eventi, #82 Asset Lab audit, #86–108 (UI, 3D, audio, affidabilità, economia in 5 tappe, pannelli, geometrie). Rettificati riferimenti «solo branch» dei rispettivi snapshot datati.
- Riconfermato `mine.good='stone'`, `No automatic surrender in P0`, assenza di `tree depletion`, e `SERVICE_KINDS.income='not-simulated'`. Stock economico e siege separati, correttamente non sommati nel Centro di controllo.
- Aggiornati **feature-backlog**, **STATUS**, **BACKLOG**, **ROADMAP**, **README** e changelog; **DECISIONS invariato** perché non introduce nuovi contratti o scelte di design. Nessuna modifica runtime né merge delle tre PR funzionali aperte.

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
- QA 29/10: PASS 8/8 check GitHub Actions su `38ea7ab`, inclusi regressione store 26 settimane e screenshot Chromium 9 immagini da fixture dichiarata demo. [Run](https://github.com/erykwest/CONQUER/actions/runs/40800506799). Non ancora su main.

## 2026-10-29 — Centro di controllo degli insediamenti (branch `panels`)

- Creati nove pannelli sotto Profilo (generale, popolazione, economia, proprietà, scorte, militare, cantieri, diplomazia, avvisi), CSS responsive, grafici alimentari da storico settimanale e controlli già supportati dal motore.
- Separati esplicitamente magazzino economico e scorte assedio; organico presente e capacità edifici; valori effettivi e placeholder futuri. Aggiunto test fixture `qa/panels-regression.cjs` e design [management-panels](../management-panels.md).
- Stato: codice sulla branch, non su main. Parsing JS, regressioni Node/CI e acquisizione Chromium PASS; revisione visiva dell'utente ancora attesa. ROADMAP invariata: pannelli di osservazione, non nuove regole economiche.
## 2026-10-29 — Cutaway delle torri piccole con scala a chiocciola (branch `feature/cutaway-spiral-stairs`)

- Le torri T1 in pietra, comprese le sottotorri, si aprono in sezione e mostrano una scala a chiocciola in pietra dalla porta alla cima: tonda nelle torri tonde, quadrata nelle torri quadrate. Stato e prove in [STATUS](STATUS.md). ROADMAP e DECISIONS invariate.

## 2026-10-28 — Sala larga (branch `feature/wide-built-hall`)

- Nuova variante della sezione costruita: larga 2U, H2 di default, solo piano terra a doppia altezza, per sale comuni, cappelle e sale del trono. Finestrone a lancetta modellato in Blender, 5 contrafforti a due stadi tra le lancette, 2 camini, cutaway a piano unico (arredi della libreria cutaway di main). Stato e prove in [STATUS](STATUS.md).
- Fix: i contrafforti delle torri in pietra usano lo stesso profilo a gradoni e non attraversano più le facciate dal retro.
- ROADMAP invariata. DECISIONS invariate: la variante segue il contratto esistente «varianti, non tipi duplicati» (`span` sul tipo `built`).

## 2026-10-29 — Economia, tappa 5: carri, carrozze e carretti sulle strade, cavalli 2D (PR #108)

- I convogli percorrono davvero la rete stradale dal mastio (o dal mercato) al confine con carri, carretti e carrozze disegnati in 2D e cavalli 2D. Scartato il 3D del branch d'origine. Stato e prove in [STATUS](STATUS.md). ROADMAP invariata; D-055 in DECISIONS.

## 2026-10-29 — Parapetto delle merlature (branch `feature/battlement-parapet`)

- Torri, porte e mura in pietra hanno un parapetto continuo tra i merli invece di soli blocchi isolati; le torri tonde hanno più merli (8/12/18). Stato e prove in [STATUS](STATUS.md). ROADMAP e DECISIONS invariate: dettaglio visivo, nessun contratto toccato.

## 2026-10-29 — Economia, tappa 4: un solo sistema di convogli (branch `feature/economy-convoys`)

- Carovane della diplomazia, convogli del mastio, manifesti mercantili e carrozze nobiliari sono un solo sistema (`ConquerConvoys`) che preleva davvero dal castello; corretto il tributo gratuito introdotto con #98. Quattro cartelli di prova sulle arterie e convogli visibili sulla strada maestra. Stato e prove in [STATUS](STATUS.md). D-054 in DECISIONS; ROADMAP invariata.

## 2026-10-29 — Economia, tappa 3: commercio e botteghe L3 autonome (branch `feature/economy-commerce`)

- Il commercio di #55 e l'economia urbana autonoma sono un solo sistema collegato al calendario: le case L3 aprono botteghe da sole, producono Beni L3 venduti il sabato con i prezzi della settimana prima. Stato e prove in [STATUS](STATUS.md). D-053 in DECISIONS; ROADMAP invariata.

## 2026-10-28 — Fortificazioni in legno in 3D (branch)

- Su `feature/wood-fortifications-3d`: vedetta, torri a palizzata, porta in legno e palo di palizzata modellati in Blender (`tools/blender/build_wood_fort.py`) e posati dal nuovo `settlement-wood3d.js`; le palizzate seguono il layout del gioco con camminamento e terrapieno. Il world3d non ridisegna più il legno in 2.5D a ogni frame. Stato e prove in [STATUS](STATUS.md#fortificazioni-in-legno-in-3d-branch-featurewood-fortifications-3d-28102026).
- Cantieri del legno montati pezzo per pezzo (torri, porte, palizzate) invece del fantasma traslucido.
- Bandiere araldiche su torre coperta e vedetta, due drappi ai lati della porta in legno.
- Cutaway della torre a palizzata in legno sul cutaway WebGL di #65: lati verso la camera aperti, pavimento, scala e arredi della funzione. Il fallback WebGL con soldati di ronda, riprodotto qui, è risolto in main da #91 (VAO per programma): il fix locale è stato tolto al merge.
- Asset Lab: legno e palizzate ora con «Modello 3D»; baseline estesa con i 12 render nuovi. ROADMAP e DECISIONS invariate: promozione visiva sullo schema già deciso per i modelli Blender (civili, industrie, assedio), nessun nuovo contratto.

## 2026-10-28 — Cutaway civico: verifica nel Lab e fix delle locande (branch `fix/civic-cutaway-lab`)

- Foglio provini del cutaway di chiesa e locanda (L1–L3, 4 rotazioni) sul palco del Lab: nelle locande la faccia inferiore del primo piano copriva il pianterreno; tolta, con nuovo controllo in `civic3d-regression`. Audit del Lab su `main` senza errori. Stato in [STATUS](STATUS.md#cutaway-civico-e-contorno-di-selezione-su-main-con-90-54a7508-fix-fixcivic-cutaway-lab-28102026).
- ROADMAP e DECISIONS invariate: correzione grafica, nessun contratto toccato.

## 2026-10-28 — Economia, tappa 2: routine settimanali (branch `feature/economy-routines`)

- Uomini e donne L1–L4 hanno la settimana di `jobmanager`: svago maschile dalle 18, mercato il sabato e messa la domenica, lavoro femminile nei lotti. Solo visuale. Stato e prove in [STATUS](STATUS.md). ROADMAP invariata; D-052 in DECISIONS.

## 2026-10-28 — Economia, tappa 1: lavoro L1 e cantieri (branch `feature/economy-labour`)

- Portata su `main` la parte economica di #55 (bilancio settimanale, fondazione con 4 L1, Builder che paga dal castello, cantieri a giornate-operaio pagati dal signore) unita a `jobmanager` (pastori protetti, taglio legna, razioni, felicità per ceto) in un solo allocatore L1. Stato e prove in [STATUS](STATUS.md). Nuove decisioni D-047…D-051 in [DECISIONS](DECISIONS.md#economia--lavoro-l1-unico-28102026); ROADMAP invariata.

## 2026-10-28 — Rendering: niente più picchi dal terreno 3D e dalla nebbia (branch `perf/render-spikes-v2`)

- Una modifica a strade, campi, case o lotti ricuoce solo le tessere da 512 px toccate, una per frame, invece delle due texture 4096² del terreno. Terraforming, stagione, rilievo e foreste rifanno ancora tutto. La nebbia di combattimento rifà il raycast ogni 12 s solo se il contenuto è cambiato. La telemetria remota dice quale renderer è attivo (evento `RENDERER`). Misure e confronti in [STATUS](STATUS.md#rendering--picchi-del-terreno-3d-e-della-nebbia-branch-perfrender-spikes-v2-28102026): P95 del frame dopo una modifica dimezzato (115 → 56 ms).
- Corretto un bug: strade e campi del terreno 3D ricevevano l'indice dell'array come `preview`; l'aspetto resta quello di prima.
- ROADMAP e DECISIONS invariate: ottimizzazione di rendering, nessun contratto toccato. Sostituisce il branch `fix/render-spikes`.

## 2026-10-28 — Giunzioni delle sottotorri (branch `fix/cutaway-junctions`)

- Dopo il merge di #65, portate su `main` le tre correzioni rimaste solo sulla vecchia branch `feature/cutaway-furniture`: porta sul tetto della sottotorre più bassa, niente merli sepolti nella struttura attaccata più alta, niente drappo sul mastio in cutaway. Stato e prove in [STATUS](STATUS.md).
- ROADMAP e DECISIONS invariate.

## 2026-10-28 — Occlusione 2.5D: sagome sovrapposte (branch `fix/occlusion-clip-union`)

- Ripresa da #18 (visual-qa) ed estesa a tutte le 6 funzioni di occlusione: un clip per sagoma invece di un unico percorso even-odd. Stato e prove in [STATUS](STATUS.md#occlusione-25d--sagome-sovrapposte-branch-fixocclusion-clip-union-28102026-da-18). Il runner a scene intere di #18 resta nel BACKLOG; #18 viene chiusa. Riconciliazione branch del 28/10: chiusi senza porting `assedio`, `combat`, `feature/landscape-forests`, `fix/forest-water-road-routing-20261014`, `docs/context-sync-pr-governance-20261021` (superati da `main`; commit conservati nei tag `archive/*`).
- ROADMAP e DECISIONS invariate.

## 2026-10-28 — Salvataggi sicuri (branch `fix/save-safety`)

- Ripresa da #16 (audit-hardening) solo la parte salvataggi: autosave che non si interrompe con lo storage pieno e minimo 10000 risorse al caricamento limitato a DEV. Telemetria esclusa per scelta. Stato e prove in [STATUS](STATUS.md#salvataggi-sicuri-branch-fixsave-safety-28102026-porting-parziale-di-16). La PR #16 viene chiusa.
- ROADMAP e DECISIONS invariate.

## 2026-10-28 — Capitano, cavalieri e diplomazia portati su `main`, solo 2D (sostituisce PR #72)

- Il gameplay della PR #72 (`feature/knights-messenger-caravans`, che contiene `knights`) è portato in modo selettivo su un branch nuovo da `main`: capitano distinto dai cavalieri, cavalieri a cavallo limitati da stanze nobili e scuderie, messaggero periodico con richiesta di tributo e pianificatore di carovane, `State.diplomacy` salvato. Comandi nella UI v2 (Difendi › Pattuglie, Gestisci › Scorte del castello). Stato e prove in [STATUS](STATUS.md).
- Scartate le figure 3D della PR #72 (modelli Blender di cavalieri, `ConquerKnights3D`, stile «flat» delle mesh): cavalieri e messaggero usano il cavallo 2D approvato. Nuova decisione [D-046](DECISIONS.md#cavalieri-e-diplomazia-pr-72-portata-su-main-in-2d-28102026). ROADMAP invariata.

## 2026-10-28 — Cutaway arredato riallineato a `main` (PR #65)

- Merge di `main` `1194f5e`: il cutaway arredato del castello e il cutaway civico (#90) disegnano insieme in WebGL2; strade alle porte secondo la logica di main (`gateRoadPort`), test del branch adeguato. Baseline dell'audit del Lab con i 4 nuovi cutaway delle porte in pietra. Stato e prove in [STATUS](STATUS.md).
- ROADMAP e DECISIONS invariate: nessun contratto cambiato.

## 2026-10-21 — Cutaway arredato e WebGL2, branch di convergenza

- Integrati catalogo mobili generato da Blender, disposizione funzionale delle stanze e arredi non sovrapposti, mantenendo le postazioni degli arcieri e il corridoio delle porte.
- Aggiunti interni depth-tested nel renderer WebGL2 con mesh separate per ambienti, guscio e superfici luminose, cache su rotazione, pass notturno e fallback Canvas.
- Contenuti della vecchia branch `feature/cutaway-furniture` portati su `feature/cutaway-furniture-converge` aggiornata con le novità Terraforming di `main`. PR #65, GitHub Actions suite integrale [#39508539592](https://github.com/erykwest/CONQUER/actions/runs/39508539592) **PASS**, CAMP e Builder PASS. Validazione visuale browser ancora aperta.

## 2026-10-28 — Audio e colonna sonora stagionale (branch `sound`)

- Branch del 17–19/10 riallineato a `main` `5ddefa6` (350 commit): mixer Web Audio a 4 livelli, ambiente da stagione e meteo, suoni degli edifici vicini, 9 brani stagionali; controlli nel pannello DEV, audio spento di default. Stato e prove in [STATUS](STATUS.md#audio--mixer-a-4-livelli-e-colonna-sonora-stagionale-branch-sound-1719102026-riallineato-2810).
- ROADMAP e DECISIONS invariate: presentazione, nessun contratto di simulazione toccato.

## 2026-10-25 — Eventi: pubblico nascosto da balaustre e schienali

- Le figure sulle tribune (giostra, torneo, teatro) e nell'arena vengono coperte dalla balaustra, dai drappi e dallo schienale. Questi pezzi vengono ridisegnati in ordine di profondità insieme alle figure: ogni pezzo si ordina sul bordo della tribuna, spinto di 0,4 U verso l'esterno. Le figure vengono disegnate a gruppi tra un occlusore e l'altro, così un fotogramma della giostra costa circa 14 ms. QA in `event-people-regression`.
- Resta aperto: le figure sono disegnate sopra gli edifici di altre strutture che stanno davanti allo spazio (sovrapposizione 2D, come i paesani).

## 2026-10-25 — Eventi: accampamento affollato

- L'accampamento dei cavalieri ha tre coppie che si allenano, un gruppo di tre persone che chiacchiera davanti a ogni tenda (slot `chat`) e due inservienti a ogni rastrelliera e armatura (slot `tend`), oltre agli scudieri: oltre 40 persone. QA estesa.

## 2026-10-23 — Eventi: bardatura dei cavalli, torneo, accampamento e teatro animati

- I cavalli della giostra hanno una gualdrappa (drappo partito, orlo dorato, crinale e pennacchio) disegnata sul cavallo 2D con la **stessa coppia di colori casuali del cavaliere**. Nuovi slot `fight` per tre coppie nel recinto del torneo e una coppia che si allena nell'accampamento, `prepare` davanti alle tende di torneo e accampamento, `perform`/`wait` per attori e quinte del teatro; scene animate dello spiazzo per torneo, accampamento e teatro. QA estese; verifica nel browser.

## 2026-10-23 — Eventi: costruibili dal Builder

- Nuova categoria **Eventi e svago** nel Builder con pulpito, palco, spiazzo eventi e arena; piazzamento a due clic con il preflight comune; agganci per impronta, nome, costo e durata; ispettore con veste del palco e scelta / avvio / chiusura dell'evento sullo spiazzo, ciclo `preparing → active → clearing → idle` sull'orologio di gioco. Spiazzo gratuito e senza cantiere; palco, pulpito e arena con costi in legno/oro e cantiere. QA `events-builder-regression`; collaudo nel browser con clic reali (piazzamento, selezione, avvio giostra, montaggio progressivo, persistenza dopo ricarica).

## 2026-10-23 — Eventi: persone in arena, palco e pulpito

- Nuovi slot CANS `fight` (due combattenti nella sabbia dell'arena) e `prepare` (uno scudiero per tenda del lotto arena). Scena `venueScene` per lotto arena, palco (attori e pubblico / banditore e folla) e pulpito (musico e cantastorie con ascoltatori), sempre animata; il pubblico dell'arena esulta a ogni colpo. Biglietteria del lotto arena girata verso l'interno perché la coda resti nel lotto. QA `event-people-regression` estesa; verifica Canvas nel browser.

## 2026-10-23 — Eventi: persone allineate a CANS, sagra e circo animati

- Nuovo `settlement-events-people.js`: slot con ID stabile, ruolo `guest`/`worker` e azione ricavati dai modelli (dominio = spazio evento) e registro occupanti con invarianti CANS (un occupante per slot e uno slot per occupante); sorgente **provvisoria** deterministica di figuranti marcati `provisional`, sostituibile da un adapter CANS. Giostra, sagra e circo disegnano solo occupanti registrati. Sagra: commensali, venditori, attori, cantastorie e pubblico, clienti che passeggiano tra le bancarelle; circo: imbonitore, giocoliere, biglietterie, code e ingresso nel tendone. QA `event-people-regression` e `joust-regression` PASS; verifica Canvas nel browser. Nessun runtime CANS implementato.

## 2026-10-23 — Eventi: giostra animata

- Nuovo `settlement-events-joust.js`: pubblico sugli spalti (≈2/3 dei posti, esulta all'impatto), due cavalieri che caricano lungo le corsie e a ogni corsa uno viene disarcionato (cade, resta a terra, si rialza, torna al cavallo), corse alternate tra le testate; stallieri con cavalli di riserva e scudieri che portano lance e scudi tra tende e testate. Figure 2D (popolani, soldati, cavallo 2D `drawAnimal`): i modelli 3D degli animali sono superati (indicazione dell'utente). QA `joust-regression` (12 corse); verifica Canvas nel browser.

## 2026-10-23 — Eventi: CI della PR #78

- Le stoffe degli eventi entrano nello strato dinamico WebGL con un ciclo proprio, lasciando invariata la lista sorgente verificata da `qa/mills3d-regression.cjs` (causa dei fallimenti di `menu-regression` e `settlement-qa`); dopo la correzione entrambi i check PASS in CI. `refactor-app-population` e `wall-bays` falliscono solo in checkout Windows con `core.autocrlf=true` (i test cercano frammenti con fine riga LF): con checkout LF, come in CI, passano anche su `main`. Non sono fallimenti del codice

2026-10-22 — Eventi: disposizione casuale senza collisioni

- Il jitter di tende, scatter e attrezzature prova spostamenti decrescenti e scarta quelli che urtano oggetti già piazzati, posizioni di base degli oggetti successivi o il perimetro; in mancanza resta nella posizione di base (validata). QA su 25 seed per tutti gli allestimenti: nessuna collisione né uscita, 91% degli oggetti spostabili ancora spostati.

## 2026-10-22 — Eventi: bandiere al vento

- Pennoni, festoni, gonfaloni e stendardi ondeggiano: pesi di stoffa esportati dal builder (parte `f`), strato dinamico come le pale dei mulini (WebGL e 2.5D), ampiezza legata al vento del meteo, fermi a gioco in pausa. Costo misurato ~0,6 ms per frame sul lotto arena (916 triangoli di stoffa). QA `events3d-regression` estesa; nel browser verificati movimento e assenza di errori (pannello nascosto: frame forzati a mano).

## 2026-10-22 — Eventi: disposizione più casuale

- Jitter delle tende portato a ±40° / 75% (prima 12%), scatter e attrezzature fino al 200% (su richiesta esplicita, possibili contatti tra oggetti); esteso a scatter, rastrelliere e armature in tutti gli allestimenti (D-045).

## 2026-10-22 — Eventi: tende non allineate e tutte diverse

- In arena, torneo e circo le tende ruotano di ±25° e si spostano fino al 5% della loro misura (deterministico per partita). Le coppie di colori delle tende sono uniche in ogni spazio, su cinque smalti (D-045 aggiornata). QA estesa.

## 2026-10-22 — Eventi: arena arricchita in lotto dedicato

- `arenaU` ora ha campo in sabbia, palco d'onore coperto con gonfaloni araldici e torri d'ingresso con stendardi. Nuovo spazio permanente `arenaLot` 18 × 14 U con 8 tende dei partecipanti, rastrelliere, armature, carri e merci scatter; l'arena esce dagli allestimenti dello spiazzo 14 × 10. QA aggiornata, verifica Canvas nel browser.

## 2026-10-22 — Eventi: torneo, circo e sagra ampliati, catalogo leisure

- Nuovo allestimento `tourney` (campo recintato, 4 tribune, 4 tende); circo con biglietterie, giocoliere, festoni e merci scatter; sagra con 16 tavoli. Nuovi modelli `circusBooth`, `propBunting`, `propFence`; gli allestimenti possono usare asset scatter (`sc:`). Catalogo illustrato in docs/events. QA aggiornata.

## 2026-10-22 — Eventi: spiazzo polivalente 14 × 10

- Lo spiazzo eventi passa da 6 × 10 a 14 × 10 U su richiesta esplicita (D-044); ridisegnati a grandezza piena i layout di giostra, circo, sagra, accampamento, teatro e arena. Registrate in DECISIONS anche le regole di livrea (D-045). QA `events3d-regression` aggiornata (tutti gli allestimenti nel 14 × 10, nessuno nel 6 × 10).

## 2026-10-22 — Eventi: modelli 3D di podio, palchi e spiazzo polivalente

- Su `events` aggiunti catalogo Blender (`tools/blender/build_events.py`, `src/assets/event-models.js`), modulo `src/settlement-events3d.js`, agganci nei renderer 2.5D e WebGL, QA `events3d-regression` e relativa Action.
- [docs/events/README.md](../events/README.md) descrive il contratto `eventVenue`, gli allestimenti e le regole di livrea; STATUS e BACKLOG distinguono i modelli presenti dal gameplay ancora da fare.
- ROADMAP e DECISIONS invariati: le taglie dello spiazzo oltre 6 × 10 restano una proposta (EV-P3)

## 2026-10-28 — Cutaway di chiesa e locanda (branch `feature/civic-cutaway`)

- La chiesa o la locanda selezionata si apre in sezione con arredi; il contorno di selezione segue l'impronta a terra; mura ed edifici non si piazzano più dentro le foreste o sotto le chiome. Allineato a `main` `5ddefa6`. Stato e prove in [STATUS](STATUS.md#cutaway-civico-e-contorno-di-selezione-branch-featurecivic-cutaway-23102026).
- ROADMAP e DECISIONS invariate: estende il cutaway esistente agli edifici civici, nessun nuovo contratto.

## 2026-10-26 — Mesh: niente più facce bicolori; export PNG 512 dal Lab

- `ConquerMesh3D.shadeFactor` riconosce le facce superiori da `|nz|`. Gli export di Blender non hanno un ordine dei vertici coerente, quindi metà dei triangoli di uno stesso tetto (taverna, birrificio, loggia…) risultava scura (0,5). Ora il tono è uniforme in Canvas 2D, WebGL e Lab. Audit del Lab: 465 render, 0 errori, 128 cambiati; baseline aggiornata dopo la revisione.
- Il Lab disegna i modelli con un depth buffer software (2× supersample), come la WebGL del gioco. Il painter 2.5D ordina per triangolo e tagliava i telai a graticcio e le finestre quasi complanari ai muri, quindi mostrava difetti che in WebGL non ci sono; restano solo nel fallback Canvas 2D del gioco. Revisione a 512 di tutti i 109 modelli; audit: 0 errori, baseline aggiornata.
- Asset Lab: occupazione forzata («Occupazione»: no / occlusione corretta / come nel gioco), con popolani su terreno, pavimenti e portici, per verificare l'occlusione delle figure.
- Asset Lab: pulsante «Esporta PNG 512», che esporta l'anteprima corrente (stato e rotazione) in 512 × 512, e la funzione `ConquerAssetCatalog.exportImage`.

## 2026-10-28 — UI v2: modalità Difendi (branch `feature/ui-defend`)

- Quarta fase della UI v2 opt-in (`?ui=2`): modalità Difendi con rail e scheda, stato del combattimento letto da `ConquerCombat.uiState()`. Registrate anche le fasi 1–3 già su `main` (`5ddefa6`) che non avevano voce nella piramide. Stato e prove in [STATUS](STATUS.md#ui-v2-isole--modalità-difendi-branch-featureui-defend-26102026), fasi aperte nel [BACKLOG](BACKLOG.md#ux--ui-v2-isole-opt-in-ui2-26102026).
- ROADMAP e DECISIONS invariate: la UI v2 resta opt-in, nessun contratto di simulazione toccato.

## 2026-10-23 — Fix fondazione strade, DEV e fallback WebGL nel branch

- Riallineata `fix/main-founding-dev-webgl-20261023` a main `bc82dbe`, conservando gli aggiornamenti Lab e manutenzione.
- Isolati gli attributi GPU con VAO per shader; preparati in modo cooperativo strade/ponti prima della sostituzione atomica; aggiornata la QA DEV ai default automatici con prova dei controlli reali.
- Nuove regressioni per lavoro geometrico per avanzamento, annullamento senza effetti parziali, renderer ancora attivo dopo rebuild e fallback da vera perdita del contesto. 68 suite, 152 controlli di sintassi e due suite browser PASS locali; audit Lab 456 render/0 errori/49 avvisi/11 firme cambiate preesistenti, fogli fortificazioni rivisti e baseline invariata.
- Aggiunta CI di branch/PR con regressioni complete, browser, audit e Context sync. STATUS/BACKLOG aggiornati e D-FIX-01 registrato; ROADMAP invariata perché sono correzioni, non nuove milestone. Nessun merge in main o deploy.

## 2026-10-23 — Diagnosi dei tre problemi sulla branch di fix

- Riallineata la copia di lavoro alla main `b79ea99` e documentate le cause di fallback WebGL, test DEV e tempi della fondazione strade nel [report](../main-fixes-diagnosis-2026-10-23.md), con riproduzioni e prove A/B.
- Aggiornati STATUS e BACKLOG: nessun sorgente runtime/test permanente modificato, nessun fix dichiarato completo. ROADMAP e DECISIONS invariati; nessuna nuova PR, merge o pubblicazione.

## 2026-10-23 — Ponti: magnete strade

- Branch `feat/bridge-road-magnets`: le strade principali si agganciano alle due testate di ogni ponte e una strada su una testata non è più rifiutata come sovrapposizione. Stato e prove in [STATUS](STATUS.md#ponti--magnete-strade-23102026); requisiti BRIDGE-01/02 nel [BACKLOG](BACKLOG.md#ponti--magnete-strade-branch-featbridge-road-magnets-23102026).
- ROADMAP e DECISIONS invariate: estensione del magnete esistente dei portoni, nessun nuovo contratto.

## 2026-10-23 — Guardaroba stagionale dei popolani (branch)

- Su `feature/seasonal-clothing`: catalogo di 9 overlay di abbigliamento (pioggia, inverno, estate, mezze stagioni ventose) sopra la figura procedurale dei popolani, scelti automaticamente da mese e meteo, con transizioni graduali nei mesi di passaggio. Scelto l'overlay a strati invece delle skin alternative: i capi si combinano e la sagoma/colore di classe resta leggibile.
- Colori dell'abbigliamento per classe: L1 grigio/beige, L2 verde/marrone, L3 primari desaturati, L4 primari accesi, condivisi da tuniche e capi in tessuto.
- Voci nell'Asset Lab e selettore stagione/meteo nel lab animato; nuova regressione `wardrobe`. **CI e merge ancora da verificare.** Invariati ROADMAP e DECISIONS: miglioramento solo visivo, nessun contratto di simulazione toccato.

## 2026-10-23 — Converge: preparazione merge #61 sulla main aggiornata

- Integrata main `518e830` nel branch `converge` (9 commit propri, 37 da recuperare), risolvendo i conflitti assedio/decisioni senza sostituire i moduli moderni. Preservati grata/porta/core indipendenti, terrapieni e ottimizzazioni di rendering; aggiunti guard compatibili con `portcullis`.
- Rafforzate regressioni su grate, input invalidi, persistenza e scheduler; nuova QA del pannello reale PASS gameplay Canvas + avvio WebGL, con fallback grafico preesistente riprodotto sulla main e registrato nel report. Test locali 67/68 PASS; stesso FAIL temporale su fondazione strade presente anche sulla main (66/67). UI/Combat legacy fallisce sul default DEV anche in main. CI da attestare sulla PR prima del merge.
- Aggiornati STATUS/BACKLOG/DECISIONS. ROADMAP invariata (nessun cambio di milestone/priorità). PR #61 ancora aperta; nessun merge in main e nessun deploy.
- **FOLLOW-UP:** merge autorizzato; prima della esecuzione recuperati altri 4 commit della main fino a `bc82dbe` (Asset Lab #82 e manutenzione), preservando codice e note recenti. CI da ripetere prima del merge effettivo.

## 2026-10-23 — Asset Lab: motore di audit visivo (branch `feat/asset-lab-audit`)

- Il Lab diventa il motore di audit: `ConquerAssetStage` cattura ogni fortificazione negli stati di cantiere, danno e cutaway con il render del gioco; `ConquerAssetAudit` controlla tutti gli asset, confronta con la baseline revisionata e gestisce le deroghe; `qa/asset-audit.mjs` produce report e fogli provini anche in CI.
- `/lab` apre il Lab direttamente; la sandbox `?assetlab=1` non avvia la simulazione e usa un mondo fisso.
- Nuova procedura [ASSET-LAB-AUDIT](../ASSET-LAB-AUDIT.md) e regola in `AGENTS.md`. Riscontri del primo audit registrati nel BACKLOG (cantiere non progressivo, danno al portone, legno con SwiftShader). DECISIONS: D-LAB-02. ROADMAP invariata

2026-10-23 — Pulizia Git verificata e finalizzazione

- Workflow [#39982707805](https://github.com/erykwest/CONQUER/actions/runs/39982707805) completato **SUCCESS** e otto branch non più presenti nell'elenco remoto.
- Aggiornato lo stesso workflow per eliminare anche la branch della prima PR di manutenzione #84 e **autocancellare** la propria branch sorgente solo dopo controllo GitHub PR merged e confronto SHA, evitando di lasciare branch tecniche aggiuntive. Nessun nuovo gameplay o cambiamento di scope; ROADMAP/DECISIONS invariati.

## 2026-10-23 — Workflow per eliminare branch obsolete in modo sicuro

- Ricontrollate tutte le branch remote rispetto a `main`, PR aperte e merge. Pianificata la rimozione di **otto ref** già merge/totalmente assorbiti; i ref con HEAD post-merge, PR aperte o commit esclusivi sono deliberatamente preservati.
- Aggiunto workflow a trigger unico su merge in `main`, con lista esplicita nome + SHA, controllo PR merge o vera discendenza Git, e confronto HEAD prima di eseguire ogni DELETE. I risultati reali della rimozione devono essere letti nei log GitHub Actions; **questo changelog non anticipa il risultato**.
- Nessun ref viene cancellato o forzato dal solo aggiornamento documentale; nessuna modifica al gameplay. ROADMAP/DECISIONS invariati.

## 2026-10-23 — Nuovo audit main dopo le PR #76 e #79–81

- HEAD `main` `518e830`, **sei commit** successivi al merge documentale #75, quattro PR funzionali **MERGED**: #76 Portoni, #79 Asset Lab unificato, #80 rotazione 3D, #81 22 fortificazioni reali/manifest/lavori. Audit documentato in [AUDIT-2026-10-23](AUDIT-2026-10-23.md).
- Corrette in `BACKLOG` e `STATUS` le diciture **«solo branch»** diventate false dopo i merge. GATE-01/01b/02/03/04/06 ora MAIN, GATE-05/GATE-07 ancora aperti; Asset Lab #81 MAIN, audit #82 ancora OPEN.
- Segnalati residui ancora su PR #61 (danni), #77 (montaggio per fasi + case), #78 (Eventi), #82 (audit visuale), #55 (costruttori/ledger), #65 (interni), #72 (cavalieri su `knights`), #18/#16 (draft).
- **Rischio non riprodotto qui:** #82 segnala, sulla propria branch, portoni danneggiati/sfondati visivamente mancanti dopo #76 e cantieri con 25/50/75% quasi identici: riportati come **test da fare su main**, non come guasto confermato.
- Riconfermato che **13 core Builder** sono presenti e **10 residui** restano di integrazione; roadmap M0–M5 invariata. CI #76 e #81 verificate PASS sulle rispettive HEAD; nessun nuovo test runtime/browser eseguito per questo audit. Nessuna decisione progettuale nuova.

## 2026-10-23 — Asset Lab: catalogo completo (branch `feat/asset-lab-complete-catalog`)

- Fortificazioni in pietra reintrodotte con geometria reale: il Lab apre il gioco in sandbox (`index.html?assetlab=1`, senza salvataggi, cloud né telemetria) e chiede a `ConquerSiegePreview.assetMesh` le mesh `ConquerCastle3D` di ogni variante della galleria distruzione. Le 7 varianti in legno sono escluse e dichiarate.
- Aggiunte le 7 animazioni di lavoro; il manifest dei file è generato da `tools/build-asset-manifest.cjs` (controllato in CI) e include i set di rotazione di campo taglialegna e cava.
- Corretti ricerca («undefined»), codice morto di `renderSchema`, schede della griglia schiacciate. Aggiornati STATUS e BACKLOG; DECISIONS con il contratto della sandbox (D-LAB-01). ROADMAP invariata: strumento DEV, nessun cambio di priorità.
- Corretto lo stato di #80 in STATUS: era indicato «non ancora `main`» ma è integrato (`bf548ca`).

## 2026-10-22 — Asset Lab: rotazione ±15° e rimozione pseudo-fortificazioni (branch)

- Su `fix/asset-lab-rotation-and-components`: comandi di rotazione sotto la preview dell'inspector, proiezione 3D orientabile a intervalli di 15°, rotazione delle anteprime native animate e disattivazione del giro automatico su interazione.
- Eliminata la categoria «Fortificazioni» che sovrastimava semplici sottopezzi; sprite PNG reali riclassificati «Componenti», 13 schemi generici di fortificazione esclusi dalla griglia.
- Rafforzate QA statiche e Chromium (rotazione effettiva, reversibilità, animazioni e categorie). **Esito CI nuovo ramo e merge ancora da verificare.** Invariati ROADMAP e DECISIONS: correzione di sola UX/accuratezza del catalogo.

## 2026-10-22 — Asset Lab unificato (merge #79 su main)

- Catalogo visuale in `figures-lab.html`, classificazione asset e modelli nativi; filtri, anteprime SVG/PNG, modelli 3D e figure animate.
- Browser Chromium e regressione dedicata **PASS** sulla PR #79; squash merge `f576ac5` in `main`. I diagrammi SCHEMA delle strutture procedurali non certificavano modelli completi, problema affrontato nella nuova iterazione.

Il changelog descrive **modifiche della documentazione e della direzione**, non sostituisce la cronologia dei commit o le note di release del gioco.

## 2026-10-22 — Oggetti di cantiere per fase (branch `feature/construction-props`)

- Scelto come ambito del backlog la **progressione visiva dei cantieri**; prima tappa: kit modulare di oggetti Blender e loro comparsa/rimozione per fase (`prep`/`raise`/`finish`). Aggiornati [BACKLOG](BACKLOG.md) (voce *Elementi di cantiere animati*, con residui) e [STATUS](STATUS.md). ROADMAP e DECISIONS invariati: nessun contratto o priorità cambiati.
- Allineato a `main` dopo #76 (portoni), #79/#80 (Asset Lab): conflitti in `index.html`, `STATUS.md`, `CHANGELOG.md` risolti tenendo entrambe le parti; le porte in cantiere usano ora il corpo scavato di `ConquerGates.addGateBody` (il ritaglio del varco del montaggio resta solo come ripiego).
- Montaggio esteso a torre tonda, porta, muro, palizzata, `built`, taverna e mercato; avanzamento orizzontale per muri e palizzate; ponteggi su tutti i lati di torri e porte; cache a immagine per cantiere (prestazioni da ~1 s a 2–6 ms per frame con 10 cantieri).
- Unito il branch `case` in `feature/construction-props` (conflitti solo in `index.html` e `STATUS.md`, tenute entrambe le parti); il montaggio delle case ora riusa `ConquerWorld3D.addHouse`.
- Aggiunto il prototipo di **montaggio pezzo per pezzo** (quota di cantiere che taglia l'edificio finito) provato su torre T2 H2, chiesa L2 e casa L3; registrati in BACKLOG e STATUS i residui (dettagli 2.5D, tipi non provati, animazione di posa, prestazioni).

## 2026-10-22 — Portoni: magnete strade e accessori

- Branch `portoni`: magnete del portone sulle strade, passaggio voltato 3D con ante animate, upgrade grata per il portone in pietra, drappi araldici e torce notturne. Stato, prove e limiti in [STATUS](STATUS.md#portoni--magnete-strade-ante-grata-drappi-e-torce-22102026); requisiti GATE-01…06 nel [BACKLOG](BACKLOG.md#portoni--accessori-del-portone-branch-portoni-22102026).
- Aggiunto il magnete delle strade principali sulle due bocche del portone (GATE-01b).
- Decisa e implementata la grata come strato difensivo separato con HP propri (D-042, GATE-06); aperto GATE-07 per l'IA d'assedio. ROADMAP invariata.

## 2026-10-22 — Revisione integrale backlog vs codice main

- Audit **statico** della HEAD `c52b537` (sorgenti, 23 ID Builder, 25 requisiti S, CLAY, F/C/X, voice backlog, QA presente, PR aperte). Evidenze e limiti in [AUDIT-2026-10-22](AUDIT-2026-10-22.md).
- Corretti falsi TODO: P2-16 basamenti; P2-18/19/20 araldica; P3-21 alberi sette SVG già collegati; P3-22 scatter contestuale 7 famiglie e ≥25 modelli; ponti, fossati, levatoi, palizzate. **13 nuclei Builder** su main e **10 voci** con residui meccanici/integrazione o QA. Una casella chiusa ora significa base di codice presente, non browser PASS.
- Riconciliato **CLAY**: modalità cava argilla, `brick` e costi materiali, palette e durabilità 80% già codificati su main; precedente etichetta "DESIGN NON IMPLEMENTATO" rimane solo come nota storica 19/10.
- Corretto il backlog assedi: Mastio, stock/capienze, HP, porte, fire spread, macchine e terrapieni sono implementazioni/prototipi reali; **blocco completo, resa automatica e strategia IA** non verificati e rimangono aperti.
- Confermato output miniera `stone` su main, non `metal`; economia `State.resources` / `State.economy` / `State.siege.stock` separata; #55 draft, #61/#65 aperte, #72 con base `knights`. Nessuna PR è stata mergiata per questa sola revisione documentale.
- Aggiornati [feature-backlog](../feature-backlog.md), [BACKLOG](BACKLOG.md), [STATUS](STATUS.md), [ROADMAP](ROADMAP.md). **Non rieseguite** suite QA e browser durante l'audit; non cambiate decisioni di design, solo stati verificati.

## 2026-10-21 — Audit live main e guardia di coerenza per ogni PR

- Ricontrollata la base `main` [7d9328a](https://github.com/erykwest/CONQUER/commit/7d9328ace504234ad34e0b4d89a662af456832e2), merge effettivi e PR aperte. Creata la [ricognizione datata](AUDIT-2026-10-21.md), senza trasformare report di PR in nuove QA eseguite.
- **Mergiati:** `/camp` #53, solare #54, minimappa/LOD #44, mulini #57/#58, terraforming #63–69, performance #70, animazioni lavoro #71, terrapieni d'assalto #73. Superate le descrizioni precedenti delle rispettive branch come non integrate.
- **PR aperte:** #55 ledger/cantieri L1/commercio/convogli, #61 danni, #65 cutaway arredato, #72 cavalieri/messaggero (base `knights`), oltre a #18 visual QA e #16 hardening. Queste non sono in `main`.
- Aggiornati `STATUS`, `ROADMAP`, `BACKLOG`, [backlog Builder](../feature-backlog.md), `DECISIONS`, indice e [protocollo delle pull request](PR-WORKFLOW.md), con preservazione delle milestone M0–M5.
- Aggiunti [GitHub Action](../../.github/workflows/context-governance.yml), [guardia JS](../../tools/context-guard.cjs), [test guardia](../../qa/context-guard-regression.cjs) e [template PR](../../.github/pull_request_template.md): ogni PR operativa verso qualunque branch deve **modificare STATUS + BACKLOG + CHANGELOG**. `ROADMAP`/`DECISIONS` condizionali. Si verificano i file nel diff, non la verità delle asserzioni.
- **Attenzione:** `main` non aveva status checks obbligatori; l'Action segnala un fallimento, ma per bloccare il merge servirà protezione di `main`. Nessun gameplay modificato da questo lavoro; QA della guardia e check Actions da verificare separatamente.

## 2026-10-21 — Integrazione performance prima del merge richiesto

- Sincronizzato il branch performance con `origin/main` `c94bdc1`, preservando terraforming, mulini e le ottimizzazioni dei quattro audit; risolti i conflitti in firma terreno e macerie/renderer Canvas.
- 60/62 suite PASS, con i due fallimenti sorgente preesistenti. Ripetuta fino all'eliminazione la battaglia su entrambi i renderer: stesso esito e verifiche di animazione/fallback PASS. I picchi GPU residui restano espliciti.

## 2026-10-21 — Riduzione dei ridisegni e dei controlli GPU

- Esteso l'audit 40/30 con baseline strumentata, due campagne finali, tempi dei singoli metodi GPU e verifica browser di animazioni in pausa/fallback.
- Combattimento in pausa nel ciclo visuale comune; errori GL distanziati e checkpoint emesso dopo gli ultimi passaggi, senza permettere rinvii infiniti.
- Rendering cumulativo WebGL ridotto del 72–82% nelle due prove; i blocchi isolati fino a circa 400 ms rimangono dichiarati. Framebuffer e rinvio dei frame scartati dopo misure, senza cambiare qualità grafica o danni. D-038, stato locale non pubblicato.
- Batteria conclusiva 57/59 suite PASS; restano i due fallimenti preesistenti su main. Sintassi, whitespace e corrispondenza degli hash runtime alle misure PASS.

## 2026-10-21 — Battaglia 40 contro 30 fino all'eliminazione

- Aggiunti [audit](../mass-battle-performance-audit-2026-10-21.md), harness browser a 70 entità e sette controlli di regressione.
- Corretti roster dei tipi individuali, tiro degli arcieri mobili su entrambi i lati, velocità della cavalleria ostile e controlli costosi applicati fuori portata.
- Verificata eliminazione reale di tutti gli attaccanti a 298,1 secondi simulati su Canvas/WebGL; 37 difensori superstiti. Logica P95 circa 1 ms, picchi grafici WebGL ancora aperti e profilati in `getError`.
- Base pubblicata `9e1b6a5`; nuove modifiche nel working tree, nessun nuovo commit/push/deploy. Roadmap invariata.

## 2026-10-20 — Terzo audit: Canvas, percorsi e assalto

- Aggiunti [audit round 3](../movement-collapse-performance-audit-2026-10-20.md), benchmark browser e regressioni dei percorsi cooperativi.
- Cache delle macerie Canvas ferme e brigata con budget condiviso, priorità rotante e collisioni rispettate anche quando una rotta fallisce. Corretto il blocco al pozzo dovuto a tangenti non rilevate dal campionamento.
- Verificati cavaliere/cinque squadre in salita e discesa e 20 assalitori con combattimento, su Canvas/WebGL e con rendering continuo. Documentati i residui: primo disegno Canvas ancora fino a 3 s, caduta attiva e intervalli RAF variabili. D-036 e stato aggiornati; nessun rilascio.
- Batteria completa 55/57 suite PASS, con i due fallimenti sorgente preesistenti; sintassi e whitespace PASS.

## 2026-10-20 — Secondo audit: incendio, distruzione e stanze

- Aggiunti [audit round 2](../fire-collapse-cutaway-performance-audit-2026-10-20.md) e benchmark con incendio esteso, crolli, cutaway, brigata e incendio naturale fino alla distruzione delle case.
- Eliminati i disegni sincroni e le invalidazioni per i soli HP; richieste visuali raccolte dal ciclo comune; macerie ferme su buffer GPU e superfici/arredi del cutaway nella cache esistente.
- 54/56 suite locali PASS, due fallimenti preesistenti; dichiarati i residui su Canvas, pathfinding della brigata e composizione. Working tree locale senza rilascio. D-035 e stato aggiornati; roadmap invariata.

## 2026-10-20 — Audit locale completamenti e freeze

- Riprodotti e profilati i picchi al completamento di torri/portali su main `996b4a4`; aggiunto [audit ripetibile](../construction-performance-audit-2026-10-20.md).
- Sul branch locale `fix/construction-completion-perf`: strade differite con generatori esistenti, cache del catasto preservata quando possibile e lettura errori WebGL2 dopo fence pronta.
- Aggiornati contratto D-034 e stato con distinzione fra codice locale, prove e problemi già presenti su main. Priorità e milestone della roadmap invariate; nessun rilascio.

## 2026-10-20 — Chiarimento definitivo: gradone verticale color muro

- Recepita la correzione esplicita: collina naturale invariata; terrazzamento verticale color muro con piano superiore piatto.
- Eliminata completamente l'inclinazione; migrazione dei terrazzamenti inclinati già salvati. Mesh WebGL2 ritagliata al perimetro e chiusa con facce verticali.
- Dieci controlli dedicati, inclusa verifica della mesh contro rampe spurie, buchi e sovrapposizione del suolo.

## 2026-10-20 — Scarpata murata spiovente (interpretazione superata)

- Sostituito il bordo quasi verticale del terrazzamento murato con una scarpata inclinata, larga almeno 1,25 U e proporzionale al dislivello.
- Allineata la scarpata alla palette laterale delle mura; il piano superiore resta terreno calpestabile.
- Aggiunta migrazione dei terrazzamenti già persistiti e portata la regressione dedicata a 9 controlli.

## 2026-10-19 — Terraforming con ghost e terrazzamento murato

- Implementato sul branch `terraforming` (commit `fa9ef0d`) il terreno modificabile con scavo/innalzamento e il terrazzamento murato, entrambi anticipati da ghost non distruttivo.
- Reso vincolante il divieto di sovrapporre un terrazzamento murato a un altro; aggiunto magnete bidirezionale fra bordo del terrazzamento e faccia del muro, compensando metà dello spessore.
- Integrata la quota modificata nel contratto comune del terreno, nel rendering Canvas e nella mesh WebGL2, con persistenza dentro `State.relief` e invalidazione solo al commit.
- Verifica locale: intera batteria `qa/*.cjs` PASS, 7 controlli Terraforming, sintassi JS e whitespace PASS; prova Chromium via HTTP di ghost, rifiuto sovrapposizione, reload e muro a filo PASS.
- Stato distribuzione: branch soltanto; `main`, PR e deploy non modificati

2026-10-19 — clay: palette DEV Stone/Clay

- Aggiunto selettore globale DEV con visualizzazione alternativa mattone/tegola e piani terra delle case L2–L4, colori condivisi tra Canvas e WebGL2, preference locale e invalidazione della scena; nessun cambiamento economico o all'integrità.
- Aggiunta regressione e workflow GitHub Actions dedicata alla branch `clay`, preservando la suite `Civil`; [CI 39271126852](https://github.com/erykwest/CONQUER/actions/runs/39271126852) **PASS** sulla HEAD `bbe5a27`. Corretto il mock degli annessi civili nella QA industriale, senza alterare il runtime.

## 2026-10-19 — clay: nuove istruzioni di sviluppo (solo Markdown)

- Creato ramo `clay` dalla HEAD di `Civil`, senza introdurre modifiche al codice o merge verso `main`.
- Preparati [`docs/CLAY-DEVELOPMENT.md`](../CLAY-DEVELOPMENT.md) e [`docs/CLAY-REGRESSION-PLAN.md`](../CLAY-REGRESSION-PLAN.md) con specifiche di Cava argilla entro 6 U, materiali e costi alternativi, palette, integrità all'80%, migrazioni e QA.
- Aggiornati indice, decisioni, backlog, stato ed economia come **design non implementato**. Nessuna nuova suite runtime eseguita.

## 2026-10-19 — Civil: guida tecnica per sviluppo annessi

- Aggiunto [`docs/CIVIL-ANNEX-DEVELOPMENT.md`](../CIVIL-ANNEX-DEVELOPMENT.md) sulla branch `Civil`: stato reale del catalogo, differenza cimitero intrinseco / birreria costruibile, punti di estensione nei moduli, vincoli Voronoi e placement, renderer, persistenza, test, criteri di completamento e decisioni da prendere prima di sviluppare meccaniche economiche.
- Inserito un collegamento dalla piramide del contesto. **Solo documentazione; nessuna nuova funzione di gioco introdotta da questo commit.**

## 2026-10-17 — Civil: cimitero L1 e birreria L2

- **Chiesa L1:** cimitero automaticamente incluso nella proprietà; area di sepoltura ricavata dal lotto Voronoi, riserva anti-sovrapposizioni e segnali tombali 2D/3D. È parte del lotto, non un annesso collocabile manualmente; in lotti troppo stretti rimane senza area fisica fino a spazio disponibile.
- **Taverna L2:** nuova estensione `brewery` nel menu annessi, posizionabile vicino all'edificio madre e all'interno del lotto. Solo skeleton visivo e dati, senza produzione di birra.
- Catalogo: 14 voci totali (13 costruibili + cimitero intrinseco). Corretto anche il filtro di migrazione dei figli orfani nel caricamento dei salvataggi.
- Verifica: [GitHub Actions 39033162718](https://github.com/erykwest/CONQUER/actions/runs/39033162718) PASS, compresi test di lotto Voronoi reale, limiti L2 e collisioni. Nessun merge in `main`, nessun collaudo browser.

## 2026-10-17 — Civil: skeleton degli edifici annessi

- Catalogo di 12 annessi con relazione strutturale `parentId`, collocabili dal pannello chiesa, taverna e mercato. L1–L3 sbloccano categorie, non creano automaticamente i figli.
- I figli di chiesa/taverna usano il lotto Voronoi del padre; le estensioni del mercato occupano spazio pubblico entro 9U e rispettano proprietà private e collisioni. Eliminazione padre→figli, blocco rotazione padre con figli, migrazione file salvati.
- Placeholder geometrici Canvas/WebGL2, hit test, navigazione e ombre; nessuna nuova simulazione economica o gestione ospiti. Regressione dedicata `qa/civic-annex-regression.cjs` nella CI `Civil` ([ultima CI verde, run 39023749740](https://github.com/erykwest/CONQUER/actions/runs/39023749740), inclusa la protezione dei lotti privati).
- Solo branch `Civil`; QA browser/visiva non effettuata.

## 2026-10-17 — Civil: lotti di pertinenza e skeleton Piazza

- **Branch `Civil` da `main`**: riusati Voronoi, bordi e accessi esistenti per assegnare lotti di pertinenza a chiesa e locanda; il mercato ne rimane escluso.
- **Skeleton sviluppo L1–L3**: `civicLevel` per chiesa, locanda e mercato; aggiunta Piazza `plaza` 5×5 U con varianti `paved`, `fountain`, `garden` e tre livelli, con Builder, persistenza e mesh Canvas/WebGL2. Strade e pedoni possono attraversare la piazza.
- **Prove:** syntax check dei moduli modificati, verifica geometrica isolata su due lotti civici con impronte contenute; nuove regressioni Urban e Builder incluse nella CI `Civil skeleton regression` ([primo run verde](https://github.com/erykwest/CONQUER/actions/runs/39021863368)). I successivi push vengono verificati dallo stesso workflow; collaudo browser manuale ancora aperto.
- **Confine intenzionale**: nessun bonus economico/sociale, nessuna espansione funzionale delle routine; `main` non modificato.

## 2026-10-16 — Diagnosi condivisa /main e /camp: crescita bloccata dalla pianificazione arteriale

- Individuato su `main` il medesimo blocco di crescita già corretto su `camp`: la ricerca in background delle quattro strade perimetrali impediva lo spawn delle case, anche sulle arterie completate.
- Preparata [PR #52](https://github.com/erykwest/CONQUER/pull/52) su branch `fix/main-growth-during-road-planning-20261016` dal `main` `39caf15`: spawn sulle strade già pronte e impulsi di crescita non consumati in assenza di percorsi utilizzabili.
- Comandi militari `main`: messaggi espliciti per distanza cavaliere 16U, percorsi non traversabili e simulazione in pausa; non è stato rimosso il vincolo tattico.
- [CI 38948914788](https://github.com/erykwest/CONQUER/actions/runs/38948914788) **PASS**; verifica browser/partita persistita ancora aperta. `main` e produzione non modificati.

## 2026-10-16 — Correzione dei contratti di danno negli assedi

- Recepita una **correzione esplicita**: gli **attacchi ordinari delle unità** e le **frecce** non danneggiano mura o torri (**D-031**, S-05/S-16); eventuali danni strutturali richiedono una sorgente compatibile, non un attacco generico.
- Definita la **doppia durabilità** per gli accessi con torre-porta: un valore per la struttura della torre, un valore per il **portone** (**D-032**, S-25). Gli impatti contro un componente non riducono automaticamente l'altro; distruggere il portone non equivale a distruggere la torre.
- Precisati i requisiti degli **arieti** (S-22, bersaglio portone) e delle **fiaccole** (S-24, incendio sul componente), e aggiunti criteri di accettazione e QA a livello di specifica. Le regole di vulnerabilità delle singole tipologie di attacco al portone rimangono da dettagliare.
- **Solo documentazione:** nessuna modifica alla simulazione o al rendering, nessuna QA runtime eseguita; roadmap e stato di avanzamento delle milestone invariati.

## 2026-10-16 — Riconciliazione piramide con main e bilancio settimanale

- **Base verificata:** `main` al commit [be14ccf](https://github.com/erykwest/CONQUER/commit/be14ccf521269cd50e36104dd6192f94c6729f99) (16/10, 15:16 UTC); aggiornati ingresso, stato, roadmap, decisioni e backlog. Questa operazione è **solo documentale**: nessuna nuova QA runtime/browser eseguita.
- **Merger reali 13–16/10:** economico/industrie [PR #22](https://github.com/erykwest/CONQUER/pull/22); base fortificazioni/logistica e Mastio [PR #21](https://github.com/erykwest/CONQUER/pull/21); refactor castle/render/population/app [PR #38](https://github.com/erykwest/CONQUER/pull/38); foreste e attraversamenti [PR #39](https://github.com/erykwest/CONQUER/pull/39)/[PR #42](https://github.com/erykwest/CONQUER/pull/42); ambient light [PR #43](https://github.com/erykwest/CONQUER/pull/43); Nightlight [PR #47](https://github.com/erykwest/CONQUER/pull/47); minimappa e LOD **mergiati** [PR #44](https://github.com/erykwest/CONQUER/pull/44) al commit [2e7582d](https://github.com/erykwest/CONQUER/commit/2e7582d33575fcbdfa76605a08b09746327457c9).
- **Renderer:** WebGL2 scena/castello [db6857c](https://github.com/erykwest/CONQUER/commit/db6857c2af21b4010077107876f59cc300374697), poi impostato come default con fallback Canvas [cc6830a](https://github.com/erykwest/CONQUER/commit/cc6830ac2b61d6a0769a4e0a9302ab639295caf0). Non esiste prova qui di import glTF completo o parità visiva in tutte le funzioni.
- **Urban e rilievi:** lotti/tetti/facciate [d3ca98e](https://github.com/erykwest/CONQUER/commit/d3ca98e6dc1d75d651aade3af6bfffa1585e4e48), biomi [ee671e6](https://github.com/erykwest/CONQUER/commit/ee671e6f8af97a5dd3f55be72122a186ecb26ef9), continuità pedemontana e soglie neve/pini [be14ccf](https://github.com/erykwest/CONQUER/commit/be14ccf521269cd50e36104dd6192f94c6729f99). Materiali `urban` ancora da riconciliare separatamente.
- **Branch e backlog:** `main...urban` diverged **+97/-24**; `main...sync/urban-main-2026-10-16` **+78/-24**; [PR #19](https://github.com/erykwest/CONQUER/pull/19) ancora aperta. Priorità invariata: calendario campi ↔ ledger, unico inventario economico/costruttivo, output miniera e vertical slice di assedio prima di nuove grandi feature.
- **Correzione della documentazione storica:** i paragrafi sottostanti che dicevano «PR #44 aperta» descrivono uno snapshot precedente nella giornata del 16/10, **non** lo stato corrente.

## 2026-10-16 — Acquisizione suoni Pixabay / Drive

- Importata come quarto digest la conversazione del 14/10 [Valuta suoni Pixabay](sources/PIXABAY-SOUNDS-2026-10-14.md); registrata SRC-CHAT-006 in [EXTERNAL-SOURCES](EXTERNAL-SOURCES.md).
- Conservata decisione esplicita **ambienti stagionali/meteo + effetti selezione/zoom ≥30%**; chiarita la proposta di tre canali sonori, fades e numero massimo di fonti contemporanee.
- Inventario **storico riferito dal thread**, non audit corrente: **24 MP3 su Drive**, 10 ambienti e 14 effetti, con possibili nomi duplicati di pioggia. Qualità, loop, licenze individuali e runtime non verificati; **nessun audio importato in Git**.
- Roadmap, codice e deployment invariati.

## 2026-10-16 — Importazione trascrizioni e prove Git

- Letti gli export **ECONOMY (12–13/10)**, **Direzione animazioni/audio (14–15/10)** e **Minimappa LOD (15/10)**; creati tre digest in [sources](sources/) anziché pubblicare le chat integrali.
- Aggiornato [registro fonti](EXTERNAL-SOURCES.md): SRC-CHAT-001/002/005 **LETTO**, SRC-CHAT-003/004 **IN ATTESA DI TESTO**. Un allegato non pertinente è stato escluso.
- Verificato stato repository: economia presente su `main` con merge storico [2b8e8239](https://github.com/erykwest/CONQUER/commit/2b8e8239d2009fd813b92ff8f7e18e05bfb625b7); minimappa e LOD in **PR #44 ancora aperta**. Nessun runtime test eseguito per questo import.
- Consolidati i contratti: economia L4 aggregata; quote vendita e obiettivi scorte; orari annuali/mensili/settimanali; differenza fra **design miniera→metallo** e **codice main miniera→pietra** ancora aperta.
- Registrati stato cache Bitmap/WebGPU, asset PNG locali non verificati, opzione prototipo 3D vs sprite, animazioni procedurali e creazione musica Suno Pro (uso/licenze da controllare).
- Roadmap **invariata nel percorso principale M0–M3**; introdotta soltanto una traccia trasversale a basso rischio per leggibilità/benchmark, senza promettere conversioni 3D o audio già disponibili.

## 2026-10-16 — Inizializzazione piramide

- Creato punto d'ingresso a più livelli per vision, roadmap, stato, decisioni, backlog e protocollo.
- Recuperato il backlog P0–P3 Builder/Manager già su main, **senza ricopiarne tutte le checklist**.
- Integrati temi inter-sistemi discussi: economia feudale, carovane, combattimento, routine popolazione, difesa, assedi, ambientazione e pubblicazione.
- Registrati i conflitti da risolvere prima del prossimo ciclo: **miniera stone/metal, calendario agricolo, ledger vs risorse costruttive, branch main/urban divergenti**.
- Baseline documentale: `main` **9b7d05db597b592b78c9b4647181cb39f2cb2a9d**. Ricognizione statica: **non certifica l'esecuzione dei test**.

## Modello per le prossime righe

```m

YYYY-MM-DD — [evento]
- Roadmap: Mx → My (motivo).
- Stato: ID, branch, commit e QA [PASS/FAIL/NON ESEGUITA].
- Decisioni: D-xxx / O-xxx risolto (link).
- Scope: aggiunte, rimozioni o rinvii con motivazione.
```

Non archiviare nuove idee indistintamente come «implementazioni»: mantenere separati backlog, decisioni e prove.

## 2026-10-16 — CAMP (branch `camp`, non integrato)

- **CODICE / BRANCH**: percorso isolato `/camp` con pulsante per ciascuna stanza caserma; gestione armigeri in squadre da cinque entro capacità stanza, salvataggio locale indipendente.
- **CODICE / BRANCH**: al tramonto squadre entro zona gialla richiamate lungo percorsi validi alla propria caserma, squadre fuori zona accampate sul posto (tenda e braciere per unità, un solo soldato di guardia visibile). All'alba ripristino delle squadre. Nessun cambio a `/urban`.
- **CODICE / BRANCH**: cutaway caserma sincronizzato con le truppe effettivamente rientrate, nessun soldato fittizio in stanza vuota.
- **VERIFICA DA ESEGUIRE**: test browser su percorso, UI mobile, ritorni ostacolati, campi in elevazione, salvataggi e rendering WebGL2/Canvas; le sorgenti da sole non dimostrano QA superata.


### CIRCLE — 2026-10-28
2026-10-28 — `circle` branch: add isolated defensive-compartment model and QA fixture. Not integrated in gameplay; QA not executed.


### 2026-10-29 — CIRCLE — branch `circle`
- Motore di riconoscimento topologico indipendente dalla navigazione: rasterizza mura/palizzate/torri/porte/built sections realmente costruite e ostacoli naturali effettivamente invalicabili. Identifica cerchie e compartimenti laterali, profondità, portali e ingresso del Mastio. Tiene aperta la distinzione tra accesso e conquista.
- Hook runtime `window.ConquerCircle`, caricamento in `index.html`, invalidazione su variazioni topologiche e cantieri completati, test topologia 11/11 e adapter runtime 5/5 PASS nel harness JavaScript isolato.
- Limitazioni: non cablato a IA civile, occupazione militare, scorte economiche reali o overlay; test browser/Node CLI non eseguiti; `main` invariata.


### 2026-10-29 — /circle — stati militari dei compartimenti (branch `circle`)
- Introdotto `src/circle/defensive-control.mjs`, valutatore deterministico di `secure`/`alert`/`threatened`/`infiltrated`/`invaded`/`contested` basato su nemici e difensori presenti realmente, inclusi combattimenti sui camminamenti. `captured` non viene attribuito automaticamente.
- Collegato a `ConquerCombat` via `window.ConquerCircle`; aggiornamenti periodici e su modifiche esplicite, transizioni evento, riepilogo nel pannello Combat. Corretta sincronizzazione quando si cancellano i nemici o si disegnano allarmi a gioco fermo. Allineato il vocabolario degli stati dello skeleton. `ConquerSiege.breach` segnala il segmento a `ConquerCircle.markBreach`: il vecchio settore rimane temporaneamente `compromised` (non conquistato), può diventare `invaded` e ritorna settore ordinario dopo la ricostruzione; salvare l'identità tra sessioni resta fuori scope.
- Verifiche: 43/43 test isolati PASS e parsing JS dei moduli runtime; Node CLI e prova browser NON eseguiti. Nessuna modifica a `main`.


### 2026-10-29 — /circle: conquista e approvvigionamenti (branch `circle`)
- Integrati `src/circle/defensive-logistics.mjs`, `ConquerCircle.tickOccupation` e `ConquerSiege.captureCircleSector/releaseCircleSector/circleStoreInventory`: conferma conquista dopo 0,5 giorni di controllo nemico incontrastato; riconquista simmetrica dopo 0,5 giorni in controllo difensore.
- Magazzini veri delle strutture fortificate: deposito prioritario all'interno, materiali con capienza condivisa, riserva globale `siege.stock` autoritativa; perdita one-shot per ogni stanza in compartimento conquistato; riconquista non rimborsa i viveri persi. Capacità delle stanze conquistate sospesa. Facciata interna delle `built` usata per assegnare il settore.
- Salvataggi: record di cattura e stanze perdute all'interno di `State.siege.circle`; ripristino in `ConquerSiege.restore`, compatibile con il payload locale/cloud. La mappa riporta i compartimenti conquistati anche dopo salvataggio di una breccia; una suddivisione successiva non segna automaticamente tutti i settori eredi come conquistati.
- QA: 65/65 test isolati PASS inclusi i moduli veri di assedio e controllo, syntax checks PASS; Node nativo, CI e test browser ancora non eseguiti. `main` invariata.


### 2026-10-29 — CIRCLE QA GitHub Actions
- Creato workflow `.github/workflows/circle-regression.yml` per test Node.js 22 e syntax checks ad ogni push rilevante su `circle`. [Run #40912609993](https://github.com/erykwest/CONQUER/actions/runs/40912609993) su codice `68533977`: **PASS 65/65 test**. Restano da eseguire smoke test browser/UI e profiling dinamico.


## Campi L2 — 05/11/2026

Branch fix/fields-l2-only — scelta utente campi solo L2, sincronizzazione ledger e figure, regressioni su esclusione L1 e prenotazioni L2. Chiusura residuo jobmanager e pulizia dopo merge.

## 2026-11-11 — Integrazione urgente figure-billboards (pre-merge)

Recuperati i cinque commit residui 31cb32d, 2408397, 8e541fd, e4b06cc, 0ff543d sulla base main e4230db. La parte navale precedente era già in #150. Civili, lavoratori, carpentieri e marinai entrano nel depth buffer World3D; atlante 2048 con caselle 64px, 1024 posti, pose condivise, riuso LRU e upload incrementale. Conservati LOD militare, addOutbuilding, ingresso del mastio, arte e guarnigioni. Recuperati layout TEST, cache accesso pozzi, traslazione mesh navi, indice spaziale ostacoli e Trabucco DEV con scenario QA.

QA locale: 165 regressioni deterministiche PASS. Aggiunta prova browser sul painter reale dei civili, occlusione da murature, riuso atlante, picking militare e fallback Canvas; inserita nel workflow Main fixes. Audit Lab completo: 1473 render, 0 errori; rivisti Popolazione, Truppe e confronto browser dietro la torre. Firme di queste categorie invariate; annotata la revisione nella baseline, senza accettare i 184 cambiati locali o i 15 stati tetto nuovi estranei a questa integrazione. Prova browser dedicata PASS. CI remota da completare prima del merge. Nessun nuovo modello, nessuna modifica alle priorità ROADMAP. Restano i limiti originari del Trabucco: non persistito, serventi colpibili solo via API, munizioni non simulate.


10/11/2026 — ECO-FIL-01 fase 1 (`feature/eco-fil-01-miniera-metallo`): la miniera produce metallo (1 al giorno con 2 L2) invece di pietra, migrando i salvataggi. Etichetta Builder, Wiki e catalogo aggiornati. Suite economia locale PASS, CI da verificare. ROADMAP invariata nei contenuti: la voce M1 «scegliere output `mine`» è ora implementata sul branch. DECISIONS invariata: D-ECO-FIL-261110 copre già questa fase.

10/11/2026 — ECO-FIL-01 (`docs/filiere-produttive`): specifica approvata delle filiere produttive. Prevede:
- miniera → metallo;
- lana, pelli e latte (con il casaro) dagli allevamenti;
- ricette e consumo delle botteghe L3, senza importazioni;
- correzioni dei mestieri: falegname su archi e lance, sarto su abiti, pellettiere su pelli;
- cinque armi con domanda civile e officina del castello;
- affumicatore, birra della taverna e vigneto collocabile.

Nessun codice. Aggiornati BACKLOG, STATUS e DECISIONS (D-ECO-FIL-261110); ROADMAP invariata (la voce M1 «scegliere output `mine`» resta, ora decisa, da implementare).

09/11/2026 — `feature/arte-graphics` (pre-merge): parte grafica di ARTE. Generatore `tools/blender/build_art.py` e registro `ConquerArtModels` con 19 archetipi (quadri e arazzi in due taglie, busto, statua in marmo/pietra/bronzo, santo ligneo in tabernacolo) e catalogo dei metadati; Asset Lab con tre famiglie «Opere d'arte». Ancoraggi a parete e a pavimento calcolati per ogni stanza del cutaway (`artSlots`, `artFits`), senza esporre opere né cambiare le stanze. Nuova `qa/art-regression.cjs`. ART-251105-01 fatto per la parte grafica, ART-251105-02 per gli slot; commissione, inventario e ricollocazione restano aperti. Poi: colori parametrici delle opere (forme fisse, colori a commissione), con slot colore nel catalogo, `src/art-colors.js`, applicazione nel cutaway (`artWorkFaces`) e selettore «Colori della commissione» nel Lab. Nuova decisione D-ART-COLORS-261109; ROADMAP invariata.


05/11/2026 — `feature/tower-inner-roof`: BC-251105-05, tetto interno dentro i merli delle torri in pietra T2+ (variante `innerRoof`), nel Builder, nel 2.5D, nel 3D e nel Lab. Piramide: STATUS, BACKLOG, feature-backlog. ROADMAP e DECISIONS invariate: nuova variante estetica, nessun contratto cambiato (le stanze sotto il tetto restano legate al tetto a falde).
09/11/2026 — CI P2.4 (`perf/ci-p24-specialist-test-ownership-20261109`): rimosse 9 invocazioni test duplicate da Codex Wiki, Main fixes e CAMP, mantenendo owner di regressione in Runtime integrity e settlement-qa (always-on PR). Codex Wiki mantiene Playwright e filtri dei suoi check browser, Main fixes mantiene WebGL/render e UI/Combat, CAMP conserva animali e pattuglie. Aggiunta guardia P2.4 in `qa/ci-p1-regression.cjs`; suite completa P0 e tutte le baseline/test immutate.


## 2026-11-15 — Integrazione PR #199 (pre-merge)

Riallineata UI2 quickfix alla main 6c5ac79; conflitto solo nel diario, mantenute entrambe le voci. PASS locale Builder menu, 5 runtime-integrity test, export Wiki fresco. Browser Chromium PASS: Argilla, barre senza sovrapposizioni a 1024/1180/1440px, saved/error/unsaved (anche errore cloud), nessun pageerror. CI del nuovo HEAD da verificare prima del merge. ROADMAP e DECISIONS invariate: nessuna nuova regola di simulazione.


## 2026-11-15 — Integrazione PR #162 dopo UI2 (pre-merge)

Riallineato il branch regionale alla main a0ed0c7, preservando FIELD-LEND #212 e UI2 #199. Merge automatico senza conflitti di codice; regole regionali e limiti gia documentati invariati. Verifica finale affidata alla CI del nuovo HEAD (suite completa, Sea and pier, browser e Asset Lab) prima dello squash. ROADMAP e DECISIONS invariate rispetto alla PR: nessun requisito aggiunto in integrazione.
# Livello 5 — Diario delle variazioni del contesto
### 2026-12-15 — ZOOM-WARMUP · Tre test CI riallineati al gioco (`perf/zoom-warmup`)

Terzo test, nascosto finora dal guasto dei veicoli nello stesso job `browser`: `ui-combat-regression` non trovava visibile il pulsante «☀︎ Giorno» perché dalla #327 il pannello DEV ha sezioni chiudibili e «Luce, stagione, meteo» parte chiusa. Ora il test apre la sezione cliccandone il titolo, come un giocatore. Passa in locale.

### 2026-12-15 — ZOOM-WARMUP · Due test CI riallineati al gioco (`perf/zoom-warmup`)

`vehicle-cards-browser` (job `browser`) e `builder-icons-browser` fallivano su tutte le PR e su main. Il primo chiedeva ancora la diligenza diretta a ovest specchiata, mentre dalla #314 un veicolo in diagonale usa la vista ruotata (NO o SO, carta spostata a sinistra): ora accetta l'una o l'altra. Il secondo chiedeva i tasti beige, mentre la #310 li ha voluti marroni (`--btn`) con l'icona resa beige da un filtro: ora controlla tasto marrone e filtro. Codice di gioco invariato; entrambi passano in locale.

### 2026-12-15 — ZOOM-WARMUP · Profilo del thread principale a 980 uomini (`perf/zoom-warmup`)

Con 980 uomini il thread principale è pieno: simulazione ~25%, preparazione delle figure ~19%, passata 3D ~18%, chi vede chi ~16%. Direzione registrata in BACKLOG per una sessione dedicata: griglia spaziale, meno calcoli inutili, instancing, poi un pilota su GPU. Codice invariato.

### 2026-12-15 — ZOOM-WARMUP · FPS con metà e doppio delle truppe (`perf/zoom-warmup`)

Battaglia CAMPAL con reggimenti a metà, come ora e doppi: 250 uomini ~25 FPS, 490 ~17, 980 ~9. Con molte truppe il limite è il thread principale (`draw()` 55–110 ms per frame a 980 uomini, GPU al 18–41%). Codice invariato.

### 2026-12-14 — ZOOM-WARMUP · Cadute come carte ruotate (`perf/zoom-warmup`)

Il soldato che cade non è più ridipinto a ogni frame: è la carta World 3D della sua posa a riposo, ruotata attorno ai piedi dell'angolo di caduta (con la capsula di profondità), e il sangue resta in 2D sotto. Stesso disegno a fotogramma fermo (salvo antialias e il lampo del colpo su tutta la figura, come le carte in piedi). In rotazione vicina in mischia: ~10 ms di GPU in meno per frame in media (8 coppie su 8), FPS sotto il tetto +3–6.

### 2026-12-14 — ZOOM-WARMUP · Figure dal vivo tra le passate 3D: solo cadute (`perf/zoom-warmup`)

Tra le due passate 3D si dipingono dal vivo solo i soldati nei primi ~0,3 s della caduta (per scelta). In mischia sono 1–2,6 per frame e costano 2–10 ms di GPU per frame, quasi tutto nel corpo (path e ritagli); un canvas a parte non aiuta. Proposta in BACKLOG: la carta in piedi ruotata attorno ai piedi, da approvare. Codice invariato.

### 2026-12-14 — ZOOM-WARMUP · Velature della luce ambiente misurate (`perf/zoom-warmup`)

Di giorno la luce ambiente stende due velature a schermo intero per frame: 20 non costano in modo misurabile più di 2 (≤ ~0,2 ms l'una). Fonderle non serve; codice invariato.

### 2026-12-14 — ZOOM-WARMUP · Canvas sovrapposti provati e ritirati (`perf/zoom-warmup`)

Le passate 3D mostrate su canvas della pagina invece di essere copiate sul 2D costano 1–4 ms di GPU per frame in più (due giri in rotazione vicina, FPS uguali): ritirate, codice invariato. Misurato anche che nel 92% dei frame di battaglia c'è disegno 2D tra le due passate, e che la copia attuale è ricampionata di mezzo pixel a DPR 1,25.

### 2026-12-14 — ZOOM-WARMUP · Proiettili in pochi tratti (`perf/zoom-warmup`)

Frecce in volo in un solo tratto e lampi di mischia raggruppati per dissolvenza: da ~66 a ~5 tratti per frame sul canvas del combattimento a battaglia avanzata. Le cadute restano dal vivo: misurate 0–0,8 figure per frame.

### 2026-12-14 — ZOOM-WARMUP · Sprite delle porte, costo delle copie WebGL (`perf/zoom-warmup`)

Gli sprite di stendardo e portale delle porte non si ridipingono più a ogni frame mentre l’arme non è pronta. Misurato il costo delle copie del canvas WebGL sul canvas 2D: ~7–9 ms di GPU per frame in rotazione vicina.

### 2026-12-09 — ZOOM-WARMUP · Cavalieri come carte (`perf/zoom-warmup`)

I cavalieri in battaglia sono carte World 3D (atlante da 128 px, nitide fino a scala x dpr 8) accodate con i fanti prima della passata frontale: stesso disegno della tile 2D, ora con la profondità della scena. Nessun guadagno di FPS misurabile nella rotazione vicina.

### 2026-12-09 — ZOOM-WARMUP · Fonti del raster 2D, cartelli in 3D (`perf/zoom-warmup`)

Misurato fonte per fonte il lavoro del processo GPU in rotazione vicina (overlay, proiettili, cavalieri, ripiego 2D: ~11 ms su ~44 per frame). I cartelli stradali, che ridipingevano ~700 triangoli per palo a ogni movimento della camera, sono ora mesh World 3D: riempimenti 2D per frame 436 → 4, aspetto invariato.

### 2026-12-09 — ZOOM-WARMUP · Meno tile per la mischia (`perf/zoom-warmup`)

Uomini d'arme e leve con arco: il colpo sposta la carta invece di creare una tile nuova (stesso disegno, 0 pixel diversi); direzioni equivalenti unificate; cadaveri: riuso da fermi delle tile più nitide. Tile distinte in rotazione larga 1190 → 953. Anche l'arciere sposta la carta. Provati e ritirati i fanti a strati: stesso disegno ma nessun guadagno misurato.

### 2026-12-09 — ZOOM-WARMUP · Revisione esterna verificata (`perf/zoom-warmup`)

Corretto il precarico che non distingueva la stessa posa a 128 e 256 px. Smentiti con misure due suggerimenti (limite di tile più basso allo stop, cadaveri come causa); il collo di bottiglia della rotazione vicina è il raster 2D nel processo GPU, non le carte. Nuovi interruttori di prova per cadaveri e atlanti.

### 2026-12-09 — ZOOM-WARMUP · (b) carte da 256 px a camera ferma (`perf/zoom-warmup`)

Con la camera ferma tra scala × dpr 4 e 8 i soldati usano carte da 256 px (atlante 8192×8192, 1024 posti, ~335 MB di GPU; oltre restano le pagine 2D); in movimento la tile da 256 px se pronta, altrimenti quella da 128 px. Ritocchi: il limite di tile per frame si paga una volta per tile e non per figura; mip sulla GPU e una lettura per striscia (tile da 256 px 4,6 → ~1,2–2,5 ms); al più 64 tile da 256 px per frame. Prova: fermo vicino in mischia 5–15 → 19–29 FPS (alternanza nella stessa sessione), 2,2–2,7 → 7,4–11 con input vero su una macchina più carica.

### 2026-12-09 — ZOOM-WARMUP · Carte dei soldati a risoluzione doppia, caduti come carte, 4× in movimento (`perf/zoom-warmup`)

Decisioni dell'utente del 09/12 (DECISIONS D-BATTLE-DETAIL-261209). Le carte dei soldati in combattimento passano a un atlante da 128 px (nitide fino a scala × dpr 4, ~171 MB di GPU); i soldati caduti, finita la caduta e gli schizzi, sono carte che sfumano (la pozza è il decal del gore, nuova famiglia del Lab «Militari · caduti»); in movimento le carte dei soldati possono ingrandirsi fino a 4×, nitide 150 ms dopo lo stop. Corretto il precarico che dipingeva le tile di combattimento al doppio della dimensione. Prova (CAMPAL, input vero, 3 giri alternati): zoom con la rotella 14–18 → 29 FPS, fermo largo 15–17 → 30, rotazione larga 7–17 → 19, rotazione vicina 3–4 → 9; fermo vicino invariato (~4–7), dove (b) è misurato e in attesa di decisione. Tuniche nello shader e civili oltre scala 3,2: rifiutati.

### 2026-12-09 — ZOOM-WARMUP · Analisi dello zoom in battaglia, un disegno per frame (`perf/zoom-warmup`)

Analizzato lo zoom lento nella battaglia CAMPAL: GPU satura dal raster del Canvas 2D (soldati dipinti dal vivo oltre la risoluzione delle carte e soldati che muoiono), due disegni completi per frame durante i gesti, precarico a 2 livelli dannoso (ritirato). Confronto a parità di figure: i soldati fermi costano come i civili, il costo è la mischia. Corretto: un disegno per frame per i movimenti della camera, movimento deciso una volta per disegno, al massimo 16 tile di cadaveri nuove per frame in movimento. Aperte (STATUS, BACKLOG): soldati oltre 2× in movimento (scelta dell'utente), morti come carte, risoluzione delle carte, memoria dei cadaveri.

### 2026-12-02 — CAMPAL-BATTLE · Scenario DEV e battaglia 3,4× più fluida (`feature/combat-formation`)

Integrata la PR #326; lo scenario simmetrico diventa il layout di prova DEV «CAMPAL» (selettore «Layout di prova» in fondo al pannello DEV). Profilata la battaglia: il collo di bottiglia era la rasterizzazione Canvas 2D nel processo GPU. Gore e frecce a terra in layer cotti, cache delle pose per i nuovi ruoli, avvistamenti indicizzati, controllo errori WebGL meno sincrono: 1,37 → 4,66 FPS. 04/12: atlante su canvas GPU provato e scartato (rotazione più lenta); mipmap delle pose calcolate per pezzo invece di rigenerare l'atlante 4096² a ogni invio (GPU 9,6–15,5 → 4,1–4,7 ms per 24 pezzi). Livree nello shader scartate dopo la misura (2 livree in CAMPAL); pose degli armigeri condivise per equipaggiamento (−5%). CI prima del merge: `wiki/catalog.json` rigenerato; test sul codice aggiornati (`dot.z??.10`, overlay del combattimento spostato in combat-render, atlante 2048 o 4096). Secondo passo: cavalieri montati e cartelli da tile, atlante LRU delle pose a piedi, layer gore senza ricostruzioni a ogni rimozione (A/B mischia 2,45 → 3,05 FPS). Arcieri: ricarica casuale per tiratore (1,3–2,7 s, media invariata a 2 s), fine delle raffiche sincrone; test di regressione dedicato. Terzo passo (03/12): figure a piedi WebGL anche in mischia, leve in 3 tuniche, stendardi e pozze da tile, mischia su griglia, contatore FPS accanto a Seleziona e cadenza di disegno corretta (prima 20–24 FPS con limite 30). Corretto il bug LOD: da vicino le figure tornano a pieno dettaglio invece di carte ingrandite; figure fuori schermo scartate; cache nitida per livello di zoom (draw a scala 10: 143 → 8,8 ms). Araldica del nemico nero-blu. Zoom e rotazione: cadaveri e stendardi per livello di zoom, cache figure multi-livello, strati a terra trasportati durante il movimento senza ingrandimento (zoom 4 → 6,5, rotazione 10 → 15 disegni/s). Le 3 proposte per lo zoom (autorizzate): raffinamento progressivo durante il movimento (≤2×, nitido 0,15 s dopo), prefetch del livello successivo solo a scena leggera, sangue/pozze/frecce a terra come decal WebGL coperti dagli edifici (A/B: rotazione 5,3 → 22, zoom 4,0 → 6,6 disegni/s). Cadaveri come card WebGL coperte da muri ed edifici. Profilo logica/grafica: la logica (pathfinding compreso) pesa 5–20% del thread, il limite è la grafica; in rotazione meno pose nuove per frame a camera in movimento, raster e invio delle altre nei tempi morti. Atlante delle pose 4096² (zero espulsioni in mischia). ROADMAP e DECISIONS invariate.


Esito verificato (2026-12-02): preflight browser PASS con 28 reggimenti, 28 alfieri e tutti i 490 uomini/guardaroba; 38 suite locali PASS, audit Lab mirato 16 elementi senza errori o avvisi. Prova sul codice 7e610ec5: 1,38 FPS medi, 0,63 FPS 1% low, 30 s simulati / 87,38 s reali attivi, arresto al primo aggiornamento oltre il 50% di caduti (128 superstiti D, 118 A). 1.050 frecce per esercito e partecipazione in mischia di armigeri/cavalieri su entrambi i lati. Restano sincronizzazione degli arcieri, rilascio del tiro non collegato e discontinuita LOD/pose: registrate, non ottimizzate. Report e dati: pacchetto locale eserciti-corretti-20261202.


## 2026-12-02 — Scenario simmetrico con reggimenti e identita delle truppe

Branch bench/symmetric-armies: integrazione locale delle PR #322 e #325, senza merge in main. Scenario versionato qa/symmetric-armies-scenario.cjs: 245 persone, 14 reggimenti e 14 alfieri per lato; composizione 5x20 leve, 3x15 fanti, 2x20 arcieri di leva, 2x15 arcieri, 20 armigeri e 10 cavalieri. Il Formation Engine possiede entrambi gli eserciti, usa ordini condivisi e sottrae i membri alla ricerca bersagli/movimento individuale. Gli alfieri sono membri esistenti, con trasferimento dello stendardo se cadono. Ruolo esplicito, guardaroba civile delle leve, kit degli armigeri e dei cavalieri condivisi fra renderer e cadavere; colori di fazione su cappucci e stendardi. Riutilizzate le figure gia presenti nel Lab. Nessuna ottimizzazione, modifica delle statistiche o nuova regola di danno. Nuovi test di appartenenza ostile, stendardi e identita dei corpi. Validazione browser e misura separate; risultati nel report dello scenario. ROADMAP e DECISIONS invariate: collegamento di capacita esistenti per lo scenario richiesto.


### 2026-12-01 — COMBAT-FORMATION · Movimento in formazione a reggimenti (`feature/combat-formation`)

Nuovo Formation Engine di sola simulazione (`src/combat-formation/`) agganciato al Combat Engine con hook protetti: reggimenti di soldati individuali, percorso condiviso, wheeling, strettoie, traffico, carica/ritirata/rotta. Codice portato da progetti MIT tracciato in PROVENANCE e THIRD_PARTY_NOTICES. ROADMAP e DECISIONS invariate: nuova capacità di simulazione senza UI, nessun contratto esistente cambiato.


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
### 2026-11-27 — ANIMAL-VIEWS · Animali 2D in 8 viste (`feature/animal-views`)

Gli animali 2D ottengono le 6 viste fuori profilo con la pipeline Blender della PR 314 (asset generato ~1 MB); al passo e fermi la card del mondo 3D sceglie la vista dalla direzione. ROADMAP e DECISIONS invariate.

### 2026-11-27 — WORK-VIEWS · Lavori in 8 viste (`feature/work-views`)

Le animazioni di lavoro passano dal profilo sinistra/destra alle 8 viste per costruttori, boscaioli, cavatori, cantiere navale e campi; il disegno di lato resta per chi non passa una direzione. ROADMAP e DECISIONS invariate.

### 2026-11-27 — CIVIL-VIEWS · Popolani in 8 viste (`feature/civil-views`)

Popolani, bambini, dame e leva ruotano come i fanti (S invariata), con il guardaroba che nasconde da dietro i capi frontali. Il verso viene dal cammino reale della figura. ROADMAP e DECISIONS invariate.

### 2026-11-27 — FOOT-VIEWS · Fanti in 8 viste (`feature/foot-views`)

I fanti a piedi passano dalla sola vista frontale a 8 viste, ruotando in tempo reale le forme della grafica approvata (S invariata). Direzione presa da percorso/nemico in battaglia e dal giro delle pattuglie sulle mura. Voci Lab e regressione nuove. ROADMAP e DECISIONS invariate.


### 2026-11-27 — WAGON-VIEWS · Carri in 8 viste con collider (`feature/wagon-views`)

Carretto, carro e carrozza seguono la strada in 8 viste: il profilo resta il disegno 2D, le altre 6 sono lo stesso veicolo costruito in Blender dai numeri del pittore (ruote che girano, tiro che cammina, conducente) con il carico come layer. Collider a scatola sulle card dei veicoli. ROADMAP e DECISIONS invariati.
### 2026-11-26 — THREAT-ALERTS-261126 · Minacce nel centro avvisi, acqua e insediamento aperto (`fix/threat-alerts-261126`)

Gli avvisi di minaccia (lupi, orso, briganti, banditi, predoni) non usano più il banner rosso separato: vanno nel centro avvisi con «Vai» (centra la mappa tramite `commands.focus`) e × standard. Il pannello log usa lo stesso comando. Con nemici in campo e pozzi fuori da ogni settore, la sete mostra «Insediamento non chiuso / protetto» (causa `open` in `water()`), invece di «Sete nel castello»; rottura di settore e assenza di pozzi restano sull'avviso precedente. Nessuna regola di gioco cambiata. QA: cistern-regression, threats-regression e ui-alerts-regression PASS in locale; CI remota da verificare.

### 2026-11-25 — MESSENGER-CARD · Il messaggero a cavallo è una card World 3D (`fix/messenger-card`)

Il messaggero del corriere e dei relay delle torri-vedetta era fermo e di profilo, senza collider: regressione dell'overlay 2D, con il passo sul clock di gioco. Ora è una card World 3D (`ConquerMounted2D.card`) con collider a scatola orientata, passo in tempo reale e 8 viste: E/W sono il disegno 2D approvato, le altre 6 lo stesso disegno costruito in 3D parte per parte in Blender e ritracciato (`tools/blender/`, `src/assets/mounted-views.js`). Lo stesso per i cavalieri in battaglia, con gualdrappa, crinet, mantello, lancia (anche in resta in carica) e i layer di elmo, scudo e cimiero. Collo dei quadrupedi chiuso da un terminale arrotondato (niente taglio dietro la nuca). Nuova `qa/messenger-card-regression.cjs`, registrata in `combat-regression.yml`. ROADMAP e DECISIONS invariati: correzione di comportamento visivo.

### 2026-11-27 — MOUNTAIN-FACETS-261127 · Neve e costoni sfaccettati (`feat/ragged-terrain-edges`)

Integrata la PR 318. Il confine tra roccia e neve delle montagne non e piu una retta: si spezza in denti irregolari, scende nei canaloni e risale sulle creste. Costoni al piede e placche di roccia in vetta sono sfaccettati in triangoli di toni diversi. Solo resa grafica. ROADMAP e DECISIONS invariate.

### 2026-11-27 — MOUNTAIN-STAR-CRAGS · Montagne a stella con costoni di roccia

`feature/mountain-star-crags`: la base delle montagne passa da poligono quasi circolare a stella irregolare (4–6 braccia, creste e valli alternate con variazione casuale). Costoni di roccia riusando la grafica delle cliff: fascia frastagliata al piede su circa un terzo delle facce, con ghiaione di massi, e placche di roccia nuda alte sulla punta. ROADMAP e DECISIONS invariate: modifica solo visiva del paesaggio. QA: `mountain-density`, `regional-surroundings`, `p1-terrain` PASS in locale.

### 2026-11-27 — TERRAIN-EDGES-261127 · Bordi frastagliati di rupi, boschi e coste (`feat/ragged-terrain-edges`)

Strati delle colline senza sbalzo: il pendio di un livello non esce dal livello sottostante. Attorno alle rupi, ai margini dei boschi e lungo spiagge e scogli i passaggi di materiale sono frastagliati (profilo irregolare, nessuna sfumatura), con sassi, ciuffi d'erba e cespugli 3D che seguono la stagione; tra scogli e spiaggia la roccia si spezza a denti con lastre sulla sabbia. Solo resa grafica: alberi, percorribilita e zone costiere invariati. ROADMAP e DECISIONS invariate. QA: regressioni di rilievo, boschi e coste PASS in locale; CI remota da verificare.

### 2026-11-26 — DEV-FREE-RESTYLE · Restyle gratis in DEV (`feat/dev-free-restyle`)

Con freeBuild o fastBuild DEV attivi, il cambio globale dello stile delle merlature e della pendenza dei tetti di torri e porte è gratuito (preventivo vuoto in `crenelRestyleQuote`/`roofPitchQuote`) oltre che immediato. Nessuna regola di gioco cambia fuori dalle modalità DEV. ROADMAP e DECISIONS invariate. QA: roof-pitch e battlement-parapet regression PASS in locale.


### 2026-11-25 — SIEGE-HEIGHTS-261125 · Macchine d'assedio alle nuove altezze dei muri

`fix/siege-heights`: src/assets/siege-engines-model.js rigenerato in Blender 4.4 da tools/blender/build_siege_engines.py con le WALLS della griglia (H1 1,15, H2 2,35): cambia solo la torre d'assedio di livello 2 (camminamento 2,35, ponte 2,50, cima di combattimento 3,28, base 0,25 più lunga con ruote e serventi spostati). Tolto l'adattamento a runtime (fitAssaultTowers). Torri d'assedio: L1 con piano di base e ponte, senza parapetto posteriore in cima; L2 con piano di base, un pianerottolo intermedio, ponte e cima di combattimento (build_siege_engines.py). Scala d'assalto invariata, solo per H1: test aggiornato al limite H2 2,35.

### 2026-11-24 — UI-BUILDERICON-02 · Colori legacy delle icone del Builder (`fix/builder-icon-color`)

Ripristinato l'aspetto precedente a #284: tasti marroni (`--btn`) con icona beige; gli SVG neri sono tinti via `filter` CSS, scuri sul tasto selezionato arancione. Selettore Pietra/Argilla della Configurazione: solo icona della risorsa, nome nel tooltip. Rimosso lo sfondo beige chiaro (`#e8ddc6`) da tasti e glifi delle opzioni. SVG invariati, quindi audit del Lab non necessario. ROADMAP e DECISIONS invariate. QA: builder-menu-regression PASS in locale; CI remota non eseguita.

### 2026-11-25 — GRAPHSCHIC · Palette GRAFICA: bordi e gradienti (`GRAPHSCHIC`)

Nuova palette GRAFICA nel Profilo (tab Generale, pulsante «Apri palette GRAFICA»), con due interruttori: Bordi (contorni scuri per faccia) e Gradienti (pareti più scure alla base). Preferenze locali in `localStorage` (`settlement-graphics.js`), non fanno parte della partita; con le opzioni spente l'output è identico. Applicate alle torri (`settlement-castle3d.js`) e alle prisms (`settlement-world3d.js`). Il cambio si applica subito, senza reload (verificato: 672 linee spente, 5472 accese). Nessuna regola di gioco cambiata. Verifica visiva fatta in gioco, non nell'Asset Lab, su richiesta esplicita.

### 2026-11-24 — TOWER-FRAMED-TOP · Framed top per le torri quadrate W3

`feature/framed-top-towers`: le torri quadrate in pietra W3 (L2+) possono avere l'ultimo piano a graticcio, leggermente a sbalzo e sempre con tetto a falde; costa la torre un livello più bassa più 45 legno; resiste come la pietra ma il piano in legno brucia e, consumato, la torre perde quel piano. Anche le sezioni costruite W1 L2 possono avere il P1 a graticcio a sbalzo (anche sui lati corti). Al P0 delle sezioni W1 standard porta e finestre doppie sul lato cortile al posto delle feritoie. Camini delle sezioni W1 dimezzati; nel Lab mura e sezioni rispettano le lunghezze massime del gioco. Nuova torre lignea a telaio H3: sopra la H2 un P3 a graticcio intonacato a sbalzo con tetto a falde senza parapetto. Nuova `qa/tower-framed-top-regression.cjs`.
### 2026-11-25 — PLACEMENT-GHOST · Torna il ghost dell'edificio nel piazzamento

`fix/placement-ghost-3d`: dopo il ritiro del 2.5D (#204) l'anteprima di piazzamento era solo un prisma tratteggiato. Ora mostra l'edificio finito World 3D traslucido sopra l'impronta, evidenziata solo a terra; le parti in muratura del castello (torri, porte, mura, sezioni) prendono la mesh dalla sorgente dell'assemblaggio di cantiere. ROADMAP e DECISIONS invariati: ripristino di un comportamento visivo.
### 2026-11-24 — TOWER-HILL-BASES · Torri sul bordo collina, basamenti esterni di mura e sezioni (`fix/tower-hill-bases`)

Nuova regola (D-TOWER-SUMMIT-261124): su un pendio la porta a terra di una torre indipendente è rivolta verso la cima e si apre sul pianoro alla quota del pavimento; il piazzamento ruota la torre (quadrata a quarti di giro, rotonda libera, D isolata con la porta posteriore a monte) e rifiuta i siti con la soglia sul pendio. Il pavimento si legge sotto il corpo della torre (contrafforti e scarpa non lo alzano). Basamenti su pendio: contrafforti fino al terreno (sezione −30%, sfalsati sulla porta delle rotonde), scarpa 10° che continua giù dal pendio e si apre davanti alla porta. Mura e sezioni costruite: variante `baseStyle` (standard / contrafforti ogni ~1U / scarpa 10°) solo sul lato esterno, anche sui muri a gradoni. Scala in muratura del mastio nel materiale della torre (stonecolor/laterizio); ponte levatoio senza `progress` disegnato a riposo. Lab: famiglia «Torri su bordo collina» (27 varianti). Test: `qa/tower-summit-entrance-regression.cjs`. ROADMAP invariata; DECISIONS: nuova D-TOWER-SUMMIT-261124.

### 2026-11-24 — UI-INSPECTOR-SLIM · Inspector compatto (`feature/inspector-slim`)

Inspector legacy degli edifici (`renderFunctionPanel`) snellito: nome dell'edificio nel titolo (niente riga «Selected»), via costo di costruzione degli edifici finiti, riga «Rooms», note «skeleton/prototype» e step 0/23; spiegazioni nascoste dietro il tasto ⓘ (`.legend.live` resta per lo stato corrente); motivi dei tasti disabilitati nel tooltip; tasti alti 24px, etichette brevi in italiano; test d'assedio solo con DEV attivo. Lista icone in `docs/inspector-icons.md` e prompt di generazione in `docs/inspector-icons-prompt.md`. Nomi delle risorse sostituiti da icone (`resIcon`, nome nel tooltip) nell'inspector e nella barra in alto. Logistica del castello spostata in Profilo › Scorte (card «Rifornisci il castello»); test ascia/ariete/trabucco spostati nel pannello DEV (Assedio · test sulla struttura selezionata); le stanze restano nell'inspector. ROADMAP e DECISIONS invariate: solo presentazione, nessuna regola nuova. QA locali PASS (panels, builder-placement, cutaway-floors, snow-scale-rooms, shops-l3, caserma-avamposto, wall-patrol, falconry, refactor-app-population); CI remota non eseguita.

### 2026-11-24 — ROOM-ANIM-AUDIENCE · Udienza nella Sala del trono

`feature/cutaway-night-banquet`: nelle sale lunghe il trono sta sulla parete corta in fondo, con la passatoia per tutta la sala e senza tavoli; di giorno i postulanti fanno la fila, uno alla volta si inginocchiano davanti al signore che risponde, poi escono lungo il lato. ROADMAP e DECISIONS invariate.

### 2026-11-24 — ROOM-ANIM-NIGHT/BANQUET/SHELTER · Notte, banchetto e rifugio nelle sale comuni

`feature/cutaway-night-banquet`: di notte (anche col tramonto invernale) personale e abitanti delle stanze del castello non si animano; banchetto nella Sala comune con commensali seduti, cibo in tavola (modelli Blender), dame, giullare e musico, camino acceso; numero di tavoli in funzione della superficie, tavoli da 4,4 m nelle sale W2. Allarme rosso: rifugio in ogni Sala comune (mastio per primo) con capienza 3× il banchetto, parametro Rifugio nel pannello Castello e avviso quando serve nuovo spazio. Lab: sezioni costruite e long house a 4U/6U. DECISIONS: nuova D-SHELTER-261124 (rifugio in ogni Sala comune, capienza 3× il banchetto, notte, tavoli lunghi W2); ROADMAP invariata.
### 2026-11-24 — WALL-SHEDS-261124 · Lean-to come upgrade, tettoie e scatter addossati

`fix/wall-heights-follow-towers`: il lean-to non si costruisce più da solo (tolto il pulsante della barra): è un upgrade del muro dal pannello (Nessuno/Legno/Pietra/Mattoni), se ne va col muro (rimborso) ed esclude la scala del camminamento e viceversa. Tettoie aperte su pali automatiche lungo la faccia interna dei muri finiti senza scala (settlement-wall-sheds.js, modello delle tettoie dei cortili L3+): da 0 a 4 per muro, misure variabili, 30% in paglia, evitano il tratto del lean-to. Scatter nuovo contesto «wall»: oggetti appoggiati (profondità reale del modello + 1,5 cm) alla faccia interna dei muri e delle sezioni costruite, al fronte dei lean-to e sotto le tettoie.

### 2026-11-24 — WALL-STAIRS-261124 · Scale del camminamento a gradini, addossati

`fix/wall-heights-follow-towers`: le scale del camminamento non sono più un modello scalato con l'altezza del muro: gradini pieni di alzata fissa (~0,18 U, pedata 0,28), pianerottolo d'arrivo a filo della sommità del muro. H1: una rampa lungo il muro. H2: rampa sul lato interno, pianerottolo intermedio a metà altezza esteso fino al muro, rampa di ritorno contro il muro che parte dal bordo del pianerottolo. Colori dal muro (PAL.stone mappato dal renderer: famiglie di pietra, clay, mattoni). Niente più corrimano sopra il cammino. L'addossato è rifiutato su un muro che ha la scala (stessa faccia interna).

### 2026-11-24 — WALL-GRID-261124 · I livelli torre comandano le altezze dei muri

`fix/wall-heights-follow-towers`: le torri in pietra hanno una griglia unica di piani: piano terra basso, P1 a 1,15 e poi piani da 1,20 (1,15 / 2,35 / 3,55 / 4,75), terrazza all'altezza della torre (invariata). Una torre di livello L ha L+1 piani nel cutaway. I muri prendono il camminamento dalla griglia: H1 = P1 (1,15, invariato), H2 = P2 = terrazza della torre L1 (2,35, prima 2,10). Rimosso il ballatoio interno delle porte H1 (landingSpecs/landingsWorld); ogni piano senza stanza ha comunque la sua scala a pioli. Torre d'assedio L2 alzata a 2,35 (fitAssaultTowers in settlement-siege-engines3d.js; build_siege_engines.py aggiornato). Porte: i piani sopra il passaggio seguono quelli della torre sopra il camminamento H2. Verifica visiva di tutte le forme: anche le semitorri seguono la griglia (prima H·k/L), le porte in pietra hanno P1 a 2,35 e piani da 1,20 anche senza torre accanto, la porta piccola sale a 2,65 (L1) / 3,85 (L2) per restare 0,30 sopra il muro H2.

### 2026-11-19 — HARDEN-261119 (branch `fix/main-hardening-20261119`, non merge)

Hardening su base main `168b993b`: blocco scritture cloud senza lettura riuscita, errori di salvataggio locali/CAMP non mascherati, gestione rejection cloud, esclusione Asset Lab, barra risorse con nodi di testo. 11 nuovi test comportamentali nel workflow Runtime integrity; 5 test runtime e 15 suite locali PASS. [Rapporto e limiti](../HARDENING-2026-11-19.md). ROADMAP e DECISIONS invariate: nessun nuovo contratto di gameplay o priorità.
### 2026-11-24 — Acqua dolce garantita e argilla in Palude

Allineamento a main `aca8c3bd` con icone Builder e aggiornamento della relativa etichetta accessibile nel catalogo. Ripetuti freshwater, industrie, menu Builder e Wiki dopo la risoluzione dei conflitti.

Branch `fix/territory-clay-stone-access`, base main `fe665fe`. Le nuove mappe ricevono un piccolo stagno quando manca una sponda interna utilizzabile per una cava nella whitezone. La Palude consente cave argilla su qualsiasi terrazza asciutta edificabile. Aggiornati aiuti Builder, scheda cava e catalogo Wiki. Aggiunta regressione su generazione e piazzamento reale alla CI. Decisione D-CLAY-WATER-261124. Roadmap invariata.

### 2026-11-24 — BARTIZAN-COUNT · Numero di garitte selezionabile

`feature/bartizan-count`: le torri T3 con garitte scelgono quante metterne (1–4, default 4 come prima); con 2 stanno sulla diagonale, con 3 resta libero un angolo. Tiratori di conseguenza.


### 2026-11-24 — SPRING-FLORA · Primavera: fiori, sottobosco e disgelo (`feature/spring-flora-thaw`)

Primavera più distinta dall'estate: un albero su tre ha la chioma fiorita (pallini di un colore per albero, dodici disposizioni per tipo, scelte per pianta); tutti i cespugli fioriscono con sprite dedicati. Sottobosco marrone a marzo, verde da aprile; fiori nei prati dal 1 marzo. Disgelo: da 22 febbraio sottobosco marrone e niente neve (fase `thaw` di `winterPhase`), neve fino al 21 febbraio; chiome spente dall'1 all'7 marzo. DEV: selettore del mese. ROADMAP e DECISIONS invariate: aggiustamento visivo e del calendario invernale, nessuna regola di gameplay nuova. QA: controlli sintattici e timeline verificata in locale; CI remota non ancora eseguita.

### 2026-11-19 — UI-BUILDERICON-01 · Icone medievali geometriche nel Builder

`buildericon` da `67a1b1e8`: sostituiti i glifi outline del Builder con 52 SVG specifici e icone complementari nere su trasparenza; superfici chiare e selezione arancione. Aggiunti al Lab 72 SVG in Interfaccia / Icone Builder; audit mirato 72/72 senza errori o avvisi e baseline aggiornata dopo revisione. Regressioni del Builder e QA Chromium desktop/mobile PASS in locale; CI remota da eseguire. Nessun merge/deploy; roadmap, contratti di gameplay e decisioni esistenti invariati.
### 2026-11-24 — UP-INNER-TOWER · Torretta centrale sulle torri W2/W3

`feature/upinnertower`: nuovo upgrade delle torri in pietra W2/W3 con merli o caditoie, «Torretta centrale» rotonda o quadrata (indipendente dalla forma della torre), un piano, larga quanto la torre del taglio inferiore, con tetto a punta. Esclude tetto interno, arma e pira; toglie il bracere. Non è nel menu di costruzione. La torretta è un piano in più con una stanza assegnabile, che si apre nel cutaway piano per piano. Ammessa anche sulle torri a falde (piramide/cono): il tetto si tronca intorno alla torretta. 6 voci nel Lab, test in `qa/tower-up-inner-tower-regression.cjs`. ROADMAP e DECISIONS invariate.

### 2026-11-20 — SHOP-L2-ROOMS · Piano terra L2 come casa-bottega

`feature/shops-l2-rooms` (base `feature/shops-l3-advanced`, #293): il cutaway delle botteghe L2 ha stanze proprie (`LAYOUTS_L2`): bancone su strada lontano dalla porta, angolo della famiglia (focolare con paiolo, tavolino, due sgabelli) sul fondo del lato bancone, postazione compatta del mestiere sul fondo del lato porta; passaggio dalla porta libero. Le case L3 tengono la bottega completa. Baseline del Lab aggiornata per i 21 render «Botteghe L2». ROADMAP invariata; DECISIONS: completa D-SHOP-L3-261119 (stanze L2).
### 2026-11-20 — WINTER-PHASES · Inverno in quattro fasi, blizzard, neve a retino

`feature/winter-phases`: l'inverno (1 dic – 28 feb) ha quattro quarti: alberi e cespugli spogli con sottobosco marrone, due quarti di neve a terra, poi spogli con sottobosco verde e senza neve; con meteo neve, in qualunque giorno d'inverno, è blizzard (neve a terra e retino di neve sui rami). Alberi spogli con rami secondari; neve a retino su rami, cespugli, pini e cenge; versante della montagna bianco con neve a terra; scarpate ripide in roccia nuda; neve sui sassi di riva e costa. Pini 75% e 1,5x, boschi 1,3x, sottobosco 2x; cespugli di riva 2D legacy al posto dei modelli 3D; billboard 3D con profondità verticale. Test in `qa/winter-phases-regression.cjs`. ROADMAP e DECISIONS invariate.

### 2026-11-18 — MSG-FEED-261118 · Messaggi e notifiche anche nella UI classica

`fix/messages-notifications`: gli avvisi di UI-ALERTS-01 (#256) comparivano solo con `?ui=2`; ora pila di avvisi e diario degli eventi sono montati anche nella UI classica (default). «Mostra sulla mappa» centra la camera (`ConquerGame.commands.focus`), anche sul punto dove aspetta il messaggero; nessun doppione nel diario dopo un ricarico. Test end-to-end watcher → feed in `qa/ui-alerts-regression.mjs`. ROADMAP e DECISIONS invariate: correzione della consegna di UI-ALERTS-01, nessun contratto nuovo.

### 2026-11-19 — SHOP-L3-ADV · Botteghe avanzate L3 (D-SHOP-L3-261119)

`feature/shops-l3-advanced` (base `fix/cutaway-shops`, #277): le case L3 dei mercanti aprono botteghe avanzate con due artigiani L2 assunti (secondo adulto delle case L2 più vicine), produzione ×2,5 (×1 con un solo artigiano, ferma senza), salari agli L2 e margine al mercante L3. Cutaway, fronte su strada, tragitto degli artigiani verso la bottega (banco e bancone), ispettore su L3 e L2, Lab (famiglia «Botteghe avanzate L3», 21 render in baseline). Nuova `qa/shops-l3-advanced-regression.cjs`. DECISIONS: nuova D-SHOP-L3-261119. ROADMAP invariata.

### 2026-11-18 — SHOP-CUT-261118 · Botteghe del cutaway di nuovo funzionanti

`fix/cutaway-shops`: dopo SOC-CLASS-02 (#206) le botteghe stanno sulle case L2 (artigiani), ma il cutaway, il fronte su strada (vetrina, insegna) e l'artigiano al banco chiedevano ancora una casa L3, e l'ispettore mostrava la bottega solo sulle L3 («no workshop yet» per sempre). Ora seguono la classe L2 di ConquerCommerce; voci del Lab rinominate `bottega-l2-*` (famiglia «Botteghe L2») e baseline dell'audit aggiornata per i 21 render. ROADMAP e DECISIONS invariate: si applica la decisione esistente di SOC-CLASS-02.

### 2026-11-18 — Microfix: posti per arcieri sulla torre di vedetta

`fix/watchtower-slots`: la torre di vedetta lignea aveva 0 posti per arcieri; ora ne ha 2 sul ballatoio (1,46 U), assegnabili dal pannello e usati dal combattimento. Nuova `qa/watchtower-slots-regression.cjs` nel workflow `tower-variants-regression`. ROADMAP e DECISIONS invariate: correzione di un contratto esistente (ogni torre finita con un piano di tiro ha posti), nessuna decisione nuova.

### 2026-11-18 — WOOD-GATE-SLOTS-261118 · La porta in legno ha uno spazio stanza

`fix/wood-gate-slots`: la porta in legno (fissa H1) aveva 0 spazi stanza perché `functionCapacity` dava alle porte `livello − 1`. Ora ha 1 spazio sul ponte di combattimento sopra il passaggio (la porta in pietra L3 ne ha 2), con le regole delle porte in pietra (caserma, armeria sì; prigione, stalle, bottega no). Nuova `qa/wood-gate-slots-regression.cjs` nel workflow `gate-six-sockets-regression`. ROADMAP e DECISIONS invariate: correzione di una regola, nessun contratto nuovo.

### 2026-11-18 — PAL-W1-SLOPE · Palizzate W1 sui fianchi delle colline

`fix/palisade-w1-slopes`: le palizzate W1 si costruiscono su pendii dolci e scoscesi (prima ogni palizzata voleva un terrazzo piano); W2-W3 restano solo in piano, anche come upgrade. Paletti 3D e di cantiere poggiati sul terreno più basso sotto ciascuno. Nuova `qa/palisade-slope-regression.cjs`. ROADMAP e DECISIONS invariate.

### 2026-11-18 — ROAD-ACCESS-261118 · Strade secondarie per ogni edificio

`fix/secondary-roads`: le strade secondarie di accesso erano limitate a case, campi e civici; ora ogni edificio con ingresso (anche taglialegna, cave, miniere, mulini, depositi) è collegato alla rete principale tramite la regola unica `structureNeedsAccessRoad`. Nuova `qa/access-roads-regression.cjs` nel workflow `road-magnet-regression`. ROADMAP e DECISIONS invariate: correzione della regola esistente, nessun contratto nuovo.

### 2026-11-18 — FIX-MILL-HILLS-261118 · Il mulino a vento si costruisce sulle colline

`fix/mill-hills`: il mulino a vento accetta ogni terrazza piana di collina (H+1, H+2, H+3 in cima), non più solo H+1, ed è posato all'altezza della terrazza; resta escluso dalla pianura H0 e dai pendii. Mulino ad acqua invariato (riva di fiume o torrente). Nuova `qa/windmill-hills-regression.cjs` su colline procedurali reali. ROADMAP e DECISIONS invariate: correzione di una regola di posa, nessun contratto cambiato.

### 2026-11-18 — WARDROBE-CAL-261118 · Guardaroba stagionale e calendario

`fix/seasonal-wardrobe`: verificato che il guardaroba dei popolani segue il calendario a runtime; corrette le folle delle feste e della giostra (pittore senza guardaroba) e le chiavi delle carte 3D senza abito (feste, giostra, tribunale/chiesa/osteria). Nuova `qa/seasonal-wardrobe-regression.cjs` nel workflow del guardaroba. ROADMAP e DECISIONS invariate: nessun contratto cambiato.

### 2026-11-19 — MOAT-WIDEN · Allargare il fossato tenendo la sponda sul muro

`feature/moat-from-wall`: il pannello del fossato finito offre «Widen» a 2 / 3 / 4U (si paga solo la differenza, come lavoro di ampliamento). Un fossato contro un muro, una palizzata o un tratto costruito (il suo `wallId`, o un tratto parallelo a filo della sponda) tiene la sponda sulla faccia esterna e cresce verso fuori; un fossato libero cresce sui due lati. Il fossato unito all'angolo resta unito (incrocio delle linee centrali). Test in `qa/wall-moat-regression.cjs`. ROADMAP e DECISIONS invariate.

### 2026-11-19 — ROAD-MOAT-DRAWBRIDGE, ROAD-MAGNET-ROAD · Ponte levatoio sulla strada, magnete strada su strada

`feature/moat-from-wall`: una strada maestra che attraversa un muro e il fossato davanti apre la porta con il ponte levatoio già installato (costo del ponte nel cantiere della porta); attraverso una porta esistente finita senza ponte levatoio, lo installa. La strada passa sul fossato solo sul ponte levatoio della porta che attraversa (`manualRoadConflict`); un fossato senza porta resta un ostacolo. Il magnete della strada maestra prende estremi e lati di tutte le strade (anche secondarie e automatiche) con raggio più ampio (≥1,5U, segue lo zoom); un estremo vicino vince sul lato; il punto agganciato si illumina. Test in `qa/wall-road-gate-regression.cjs` (13). ROADMAP e DECISIONS invariate.

### 2026-11-19 — ROAD-WALL-GATE · La strada maestra che attraversa un muro apre una porta

`feature/moat-from-wall`: il contrario di WALL-ROAD-GATE. Una strada maestra tracciata attraverso un muro o una palizzata finiti apre una porta del tipo corrispondente (palizzata → porta di legno, muro W1 → porta piccola, W2-W3 → porta grande, nella muratura del muro), taglia il muro sui fianchi della porta e passa nel varco; il fantasma mostra la porta e il suo costo. Un muro ancora in cantiere rifiuta la strada. Test in `qa/wall-road-gate-regression.cjs`. ROADMAP e DECISIONS invariate.
### 2026-11-18 — FOSSATO-MURO · Fossato dal muro selezionato

`feature/moat-from-wall`: selezionando un muro, una palizzata o un tratto costruito l'inspector offre «Fossato» (secco / d'acqua): il fossato da 1,5U si scava attaccato al lato esterno (quello di «Lato esterno»), si unisce all'angolo al fossato del tratto vicino e lascia libero il varco delle porte; d'acqua solo a quota 0, e un fossato secco già scavato si allaga dallo stesso comando. Nuovo `qa/wall-moat-regression.cjs` (workflow «Wall moat regression»). ROADMAP e DECISIONS invariate.
### 2026-11-18 — CAMP-SPIKES · Palizzate del campo e pali anti-carica

`feature/camp-spikes`: palizzata dell'accampamento rifatta in Blender (pali grezzi sbozzati, traverse legate, puntelli, terra di scavo); nuovi modelli `campStakes` (file di pali anti-carica inclinati verso l'esterno) e `campCheval` (cavallo di Frisia). Nuovo livello di fortificazione del campo «palizzata e pali anti-carica»: anello di pali fuori dalla palizzata e due cavalli di Frisia sfalsati davanti alla porta. Tutto nel Lab (composizione `encampmentSpiked`). Il 19/11 pali e cavallo di Frisia diventano anche strutture costruibili ovunque nell'insediamento (`stakeRow` a tratti da 1,4 U, `chevalFrise`), con la voce «Opere campali» nella nuova interfaccia (che ora raggiunge anche l'accampamento militare) e le note del Codex. In BACKLOG restano aperti gli effetti di gioco contro la carica. ROADMAP e DECISIONS invariate.

### 2026-11-19 — CI-AUDIT-01 · Audit del Lab: smoke per l'interfaccia, completo in 4 shard

`ci/asset-audit-ui-scope-shards`: `asset-audit-scope.cjs` riconosce le modifiche di sola interfaccia (modalità `smoke`: solo test della galleria); `asset-audit.mjs --shard=N/4` divide l'audit completo per famiglie in 4 job paralleli. Aggiornati `docs/ASSET-LAB-AUDIT.md` e `docs/CI.md`. ROADMAP e DECISIONS invariate.
### 2026-11-18 — MIL-WALL-01 · pattuglie sulle palizzate W2

`fix/palisade-w2-patrol`: un recinto di palizzate W2 è un giro di pattuglia anche negli angoli senza torre (corsie del camminamento unite a spigolo); le guardie stanno all'altezza del camminamento. Nuova `qa/palisade-patrol-regression.cjs`. ROADMAP e DECISIONS invariate: si applica D-MIL-WALL-261115 così com'è.

### 2026-11-18 — PATROL-ROUTE-261118 · Pattuglie fedeli al giro

`fix/patrol-pathfinding`: un ostile entro portata ma irraggiungibile non fa più saltare i waypoint del giro alle pattuglie della White Zone (regressione della #258 in `defenderThink`). Nuova `qa/patrol-route-regression.cjs` nel workflow combat. ROADMAP e DECISIONS invariate: si ripristina il comportamento previsto, nessun contratto cambiato.

### 2026-11-18 — Ghost dei cantieri non più vuoti

`fix/construction-ghost`: i cantieri senza assemblaggio pezzo per pezzo (industrie, depositi, pozzi, moli, banchine, rampe, annessi civici, luoghi degli eventi) mostrano di nuovo l'edificio finito in trasparenza (World 3D, alpha 0,42) invece del solo contorno dell'impronta lasciato da D-RENDER-3D-261111. Nuova `qa/construction-ghost-regression.cjs` nel workflow Construction props. Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: ripristino visivo, nessun contratto cambiato.

### 2026-11-19 — UI-PROFILE-01 · Pannello Settlement nel PROFILE

`feature/settlement-panel-into-profile`: rimosso il pannello destro `#policy`; dati partita, bioma, parametri mappa e salvataggio in PROFILE › GENERALE, politiche, case private, forze nobiliari ed economia nella nuova tab GOVERNO. ROADMAP e DECISIONS invariate: nessun contratto di gioco cambiato.
### 2026-11-18 — TORCH-STREAK-261118 · Niente fasci verticali dalle torce

`fix/torch-artifact`: l'alone notturno di torce e bracieri non campiona più l'atlante delle decal (che a mipmap faceva entrare le tessere vicine come righe verticali) ma è calcolato nello shader dall'angolo del quadrato; margine trasparente sulla tessera `__glow` delle finestre. Controllo nuovo in `qa/tower-fittings-regression.cjs`. ROADMAP e DECISIONS invariate: correzione grafica, nessun contratto cambiato.

### 2026-11-18 — CARTS-ROADS-261118 · Carri e messaggeri nel verso giusto, sulle strade

`fix/carts-roads`: i convogli signorili di ritorno e il messaggero che riparte scorrevano all'indietro sul percorso d'andata con l'orientamento dell'andata (modello girato al contrario, carro di testa in coda); ora percorrono la strada invertita e guardano dove vanno. Il messaggero, quando il grafo pedonale rifiuta il percorso, usa il grafo stradale dei carri invece della linea retta fino al pozzo. Test in `qa/diplomacy-regression.cjs` e `qa/road-sign-convoy-regression.cjs`. ROADMAP e DECISIONS invariate: correzione di comportamento, nessun contratto cambiato.

### 2026-11-18 — UI-UPG-01 · Ampliamenti nell'ispettore, non nel Builder

`feature/upgrades-in-inspector`: Municipio, Gilda e Bargello (edifici del pozzo) escono dal pannello Costruisci (UI v2 e palette legacy) e si avviano dall'ispettore del pozzo, blocco «Ampliamenti»; nell'ispettore UI v2 lo stesso blocco elenca anche gli annessi di chiesa, taverna, mercato e municipio. ROADMAP e DECISIONS invariate: le regole di piazzamento non cambiano.

### 2026-11-17 — MIL-FIG-01 · Picchieri con scudo, araldo con lo stendardo

`fix/squad-pikemen-shield`: lancia nella mano destra del soldato (lato sinistro dello schermo, la figura guarda chi osserva) per tutte le figure con lancia. I picchieri della squadra hanno lo scudo del regno (figura `pikeman`); il primo è l'araldo del reggimento (figura `herald`), l'unico con lo stendardo, che porta al posto della lancia; lo stendardo è 3 volte la vecchia bandierina di squadra. Le guardie di pattuglia restano senza scudo. Il Lab ha le voci «Picchiere» e «Araldo». La leva non veste più la livrea: abiti di classe del popolano più un cappuccio coi colori dello stemma, con lancia e scudo (L1) oppure con l'arco (L2). Ruolo dei maschi per classe: L1 fanti di leva, L2 arcieri di leva, L3 uomini d'arme, L4 cavalieri (`combatRole`, decisione D-MIL-FIG-261117 in DECISIONS); come si chiamano in campo L3 e L4 è ancora da definire. Uomo d'arme (L3) con gonnello con lo stemma, elmo dei cavalieri e arma a due mani casuali per persona. Cavalieri (L4) con mantello e cimiero araldico (torciglio, mantellino e figura fra ali, corna di cervo, corna, aquila, corona), a cavallo e a piedi; smontati con spada e scudo nel torneo e nel campo di addestramento. In BACKLOG resta aperta la torcia in più della lancia per le guardie di notte. ROADMAP invariata. DECISIONS: nuova D-MIL-FIG-261117.

### 2026-11-17 — ROOM-ANIM-COMMON · Soldati e servitù nella Sala comune

`feat/throne-hall-court`: nella Sala comune in sezione siede un commensale per panca (soldati e civili che bevono) e un servo porta il cibo in capo a ogni tavolo; vuota di notte e durante un allarme. Nuovo mestiere `servant` nel guardaroba (voce del Lab e baseline). Test in `qa/staff-people-regression.cjs`. ROADMAP e DECISIONS invariate.

### 2026-11-17 — ROOM-ANIM-THRONE · La corte nella Sala del trono

`feat/throne-hall-court`: nella Sala del trono in sezione ci sono il signore seduto sul trono, due guardie, l'araldo e un postulante (più un cortigiano nella sala grande); di notte solo le guardie. Nuovi `ConquerCutawayFurniture.roomPieces/roomContains`, nuovo mestiere `herald` nel guardaroba (voce del Lab e baseline). Test in `qa/staff-people-regression.cjs`. ROADMAP e DECISIONS invariate: figure solo visive, nessun contratto di gioco cambiato.

### 2026-11-17 — FIG-HANDS-261117 · Mani e piedi delle figure

`feature/figure-hands-feet`: mani rosa (cerchietti con bordo) e piedi marroni (ovali orizzontali) su civili, lavoratori, soldati fermi e in combattimento, ostili e nobili; mani rosa anche ai cavalieri e messaggeri a cavallo, che tengono le gambe. Le dame L4 hanno una gonna a campana unita al busto, con le punte delle scarpe sotto l'orlo, abito monocromo, copricapi e acconciature medievali (tavola di riferimento del product owner) e pellicce d'inverno. Scelta del product owner dopo le prove A–E e S1/S2 nel Lab (gambette scartate, gambe dei cavalieri mantenute). Nuova `qa/figure-hands-feet-regression.cjs` nel workflow delle animazioni di lavoro; baseline dell'audit aggiornata per 58 render di Popolazione e Truppe. ROADMAP e DECISIONS invariate: è un dettaglio grafico, nessun contratto cambiato.

17/11/2026 — `retire-25d-renderer`: D-RENDER-3D-261111 esteso, via tutti i fallback 2.5D (World 3D sempre attivo senza opt-out, niente terreno Canvas né WebGPU, cantieri e ghost di ogni edificio da mesh o impronta, funzioni di pittura non più chiamate eliminate, strumento «Prerender + test» rimosso). Controllo antiregressivo visivo contro `main`: il drappo araldico del Mastio (prima overlay 2D sopra il 3D) torna come decal World 3D, e il Mastio di legno ritrova finestra e drappo. Piramide: STATUS, BACKLOG, DECISIONS (estensione della decisione). ROADMAP invariata.
11/11/2026 — `retire-25d-renderer`: D-RENDER-3D-261111, edifici e fortificazioni solo in World 3D; rimossi cache Canvas del castello, rasterizzatore opt-in castle3d, residui 2.5D di legno e merli, luci notturne Canvas; Asset Lab con controllo `renderer-3d`. Piramide: STATUS, BACKLOG, DECISIONS (nuova decisione). ROADMAP invariata.

05/11/2026 — `feature/tower-inner-roof`: BC-251105-05, tetto interno dentro i merli delle torri in pietra T2+ (variante `innerRoof`), nel Builder, nel 2.5D, nel 3D e nel Lab. Piramide: STATUS, BACKLOG, feature-backlog. ROADMAP e DECISIONS invariate: nuova variante estetica, nessun contratto cambiato (le stanze sotto il tetto restano legate al tetto a falde).
09/11/2026 — CI P2.4 (`perf/ci-p24-specialist-test-ownership-20261109`): rimosse 9 invocazioni test duplicate da Codex Wiki, Main fixes e CAMP, mantenendo owner di regressione in Runtime integrity e settlement-qa (always-on PR). Codex Wiki mantiene Playwright e filtri dei suoi check browser, Main fixes mantiene WebGL/render e UI/Combat, CAMP conserva animali e pattuglie. Aggiunta guardia P2.4 in `qa/ci-p1-regression.cjs`; suite completa P0 e tutte le baseline/test immutate.

### 2026-11-16 — GORE-01: sangue, frecce, cadaveri e mutilazioni sul campo (opzione)

- Nuovo `src/settlement-gore.js` (ConquerGore): macchie di sangue a ogni colpo, frecce mancate conficcate nel terreno, frecce nei corpi, cadaveri, decapitazioni, squartamenti, braccia mozzate, schiacciati dalle pietre. Dissolvenza lineare come le impronte sulla neve ma in 2 giorni di gioco. Interruttore nel pannello DEV (sezione VIOLENZA), salvato in `localStorage` `conquer.gore.v1`; spento toglie anche il sangue delle cadute. Voci nel Lab (famiglia «Campo di battaglia»). Test `qa/gore-regression.cjs`. ROADMAP e DECISIONS invariate: stato visivo transitorio, nessun salvataggio cambiato.

### 2026-11-16 — ASSET-AUDIT-261116 · Audit del Lab di nuovo verde

`fix/asset-audit-baseline`: il controllo `sagoma-conservata` confronta le aree disegnate invece della densità nel riquadro (falso errore sulla torre tonda con latrina crollata); baseline `qa/asset-audit-baseline.json` rigenerata dal report della CI dopo la revisione dei render cambiati dal 12/11. Segnalato in BACKLOG il cantiere vuoto delle torri in pietra L2+ nel Lab. ROADMAP e DECISIONS invariate: nessun contratto di gioco cambiato.

## 2026-11-16 — COMBAT-MELEE-01 · Nessuno moriva coi lupi

Regole della mischia corrette: ogni nemico a contatto attacca, l'energia si consuma una volta per round, gli sfiniti continuano a colpire (prima lo scontro si bloccava per sempre). Bilanciamento sulla scala D-060 di #258: lupo 5 PV combattimento 2, orso 14 PV combattimento 2; fuorilegge di #258 invariati. Nuova `qa/melee-outnumbered-regression.cjs` con i tassi di vittoria. STATUS, BACKLOG, DECISIONS aggiornati; ROADMAP invariata.

### 2026-11-16 — Bandiere, torce e braciere della palizzata in 3D

- Asset Lab: il controllo «sagoma conservata» esclude anche lo stato «elemento esterno crollato» (rosso su main dalla #251).
- Bandiere delle torri come quelle delle navi, supporti 3D delle torce delle torri, alone del fuoco non più tagliato, braciere della torre a palizzata dal modello Blender. Test in qa/tower-fittings-regression.cjs. Roadmap e decisioni invariate.

### 2026-11-16 — Braciere delle torri in 3D

- Il corpo del braciere su torri e porte in pietra entra nella mesh del castello con test di profondità; il canvas lo dipinge solo dove la mesh non c'è. Test in qa/tower-inner-roof-regression.cjs. Roadmap e decisioni invariate.

## 2026-11-16 — combat-ai: fortificazioni verso l'esterno, merge di main, fionda del trabucco

- `faceFortificationsOut` (settlement-castle-structures.js, chiamata da `migrateStructures`): le mura di una cinta guardano fuori dal recinto e le porte tra due tratti hanno il passaggio attraverso il muro verso l'esterno; i muri sul molo restano rivolti all'acqua.
- Merge di `origin/main` in combat-ai; scala delle unità rinumerata D-060; disegno del combattimento portato in `settlement-combat-render.js` (squadre dell'ariete senza armi, fiamme sulle macchine, macchine bruciate nascoste).
- Trabucco: `ConquerFire.volley(s,'stone',origin,{from})` lancia la pietra dal punto reale della fionda al rilascio (`ConquerTrebuchets` legge il modello 3D), con arco 3D e tempo di volo dalla distanza.
- L'ariete leggero segue il ciclo dell'ariete invece di una voce propria in `CYCLE` (il codex della wiki elenca `CYCLE`); `wiki/catalog.json` rigenerato.

## 2026-11-06 — Runner assedio con screenshot periodici

- Aggiunto `SIEGE_SCREENSHOT_INTERVAL`: pause di acquisizione ai checkpoint simulati, screenshot in gioco e JSON progressivo con unità, porte, perdite e settori. Completata prova di 300,2 s con 6 screenshot: 43→26 assalitori, 5→2 difensori mobili, 0 conquiste. Esito funzionale KO (stallo nei varchi e ritirata incompleta), tick massimo 21,34 s. [Report](../qa/combat-ai-circle-300s-2026-11-06.md). Nessuna modifica al comportamento del gioco. Corrette nella fixture le posizioni iniziali del capitano e di una pattuglia; il runner rifiuta partenze su terreno bloccato. CI circle estesa al controllo sintattico del runner degli screenshot.


## 2026-11-06 — combat-ai: completamento del port circle e regressioni

- Port selettivo dell'integrazione Siege/circle da main: scorte fisiche per settore, cattura, riconquista, persistenza, brecce e invalidazione della navigazione. Ripristinati i 2 test d'integrazione esclusi nel primo port.
- Corretti il mancato ritorno alla campagna dopo gli assalti, il collegamento dei settori compromessi ai portali interni e il ripiegamento da mura/mischia. La regressione di attraversamento ora non dipende da frecce casuali delle porte.
- 67 test circle e regressioni pertinenti PASS; runner browser TEST/variante concentrica di 60 s con perdite e settori, CI sul branch. Browser 60 s sulla variante concentrica: 43→43 assalitori vivi, 5→4 difensori, porta esterna sfondata, 0 settori conquistati (esterno conteso), mastio sicuro, 0 errori JS; picchi fino a 10,7 s. [Report](../qa/combat-ai-circle-2026-11-06.md). CI PASS su `a3ebb86`. Branch non integrato in main.


## 2026-11-13 — Difesa dalle mura, fuoco sulle macchine e due arieti

- Copertura dalle frecce in `settlement-combat-rules.js`: feritoia 90%, merli (cammino di ronda e tetto delle torri) 70%, tetto dell'ariete coperto 90%. Gli arcieri delle torri (posti `occupiedArcherSlots`) diventano bersagli: un colpo che supera la copertura toglie un arciere dalla torre.
- Arcieri senza bersaglio da 6 s: uno per torre ogni 4 s si sposta (1,2 U/s) nella torre libera più vicina al nemico entro 15 U.
- Frecce incendiarie dai posti sul tetto delle torri: 25% di innesco su un ariete, una torre d'assalto o una scala entro 3 U dal bersaglio. Il fuoco cresce (scala al doppio, pioggia al 30%), la squadra libera lo spegne finché è piccolo, a fuoco pieno la macchina è persa e un nuovo ariete per la stessa porta arriva dopo 40 s. Le pietre dei ballatoi ignorano gli uomini sotto il tetto.
- Ariete: forza per uomo 0,04 (circa 90 colpi, 2,7 min con 4 uomini, per la porta da 85 HP). Due varianti: `light` (4 uomini, nuovo modello Blender `ramLight`: trave corta all'altezza delle mani con due traverse) e `covered` (8 uomini, modello attuale, due file per lato sotto il tetto). Con almeno 8 fanti liberi gli assalitori montano il coperto. Le squadre al loro posto sono disegnate senza armi (`atRam`).
- Asset Lab: «Ariete coperto» e «Ariete leggero» con azione «Colpo». Runner dell'assedio: `SIEGE_SPEED`, `SIEGE_FOCUS`, `SIEGE_ZOOM`, stato delle macchine e arcieri per torre negli snapshot; nella fixture concentrica 5 arcieri e mura con `flip` (merli all'esterno).

## 2026-11-11 — Assedio concentrico: blocco nei varchi

- Chi resta nel varco di una porta (che non appartiene a nessun settore) prosegue dritto verso il lato più profondo; prima era trattato come «fuori» e rimandato alla porta esterna.
- L'imbocco di una porta si sceglie dal settore in cui si trova l'unità, non dalla distanza in linea d'aria: accanto a una cinta l'imbocco più vicino può essere dietro il muro (causa delle pattuglie ferme nella prova di 5 minuti).
- Se il percorso con l'ingombro della formazione non raggiunge l'imbocco: dritti entro 3 U, altrimenti a un punto davanti all'imbocco, come ultima risorsa a fila singola.
- Dopo un percorso fallito: attesa di 4 s (assalitori) o 3 s (ritirata); dopo 4 fallimenti la pattuglia tiene la posizione per 20 s invece di ricalcolare all'infinito.

## 2026-11-02 — Mare al 30% e Molo (branch `mare`)

- Assedio per settori concentrici (logica simmetrica su /circle). Portati da `main` solo `src/settlement-circle.js`, `src/circle/*.mjs`, 5 test `qa/circle-*.test.mjs` e il workflow (senza merge: 18 conflitti); agganci in `settlement-app-simulation.js` (`updateControl`, `tickOccupation`, `invalidate` a costruzione completata) e invalidazione dal combattimento quando la cinta cambia. **Assalitori** (`campaignThink`): vogliono il mastio e attraversano i settori uno alla volta lungo i portali di circle; combattono i difensori dello stesso settore, passano dalle porte aperte o sfondate, per una porta chiusa armano un ariete con gli armigeri più vicini mentre gli altri aspettano fuori (arcieri a 10U). **Difensori** (`fallbackThink`): tengono il settore più esterno; se cade (invaso, compromesso, preso) o sono due contro uno ripiegano nel settore interno, aprono la porta interna se serve e la richiudono dopo l'ultimo; in ritirata non ingaggiano; il mastio è l'ultimo baluardo.
- Scala delle unità (D-060, supera D-041 per le unità): HP fante 8, picchieri 12, pattuglia 10, arciere 6, cavaliere 20, capitano 16; il cavaliere colpisce per 2; in mischia un 6 naturale va a segno se il totale vince. Strutture e macchine invariate (crolli molto rari). Salvataggi con la vecchia scala riscalati in proporzione al caricamento (`ConquerCombatRules.ensure`).
- Combattimento: difensori e assalitori si cercano (`settlement-combat.js`, `defenderThink`/`raidThink`). Prima la mischia scattava solo sotto 1U e nessuno si avvicinava: la guarnigione restava ai suoi posti mentre gli assalitori passavano. Ora un difensore libero a terra va contro l'ostile più vicino nel suo raggio (pattuglie 12U, squadre e capitano 18U, cavalieri 22U), un assalitore senza compito d'assalto va contro il difensore più vicino (arcieri fermi a 10U, gli altri al contatto); un ordine del giocatore non viene mai scavalcato. Raggiungibilità con una mappa ad aree (griglia 0,5U della cinta: mura, torri, porte chiuse) così nessuno cerca un percorso attraverso le mura (una ricerca A* fallita costava secondi); al più 3 ricerche per tick; attraverso una porta aperta o sfondata si passa con tappe nel passaggio, come l'ariete. Valori di HP, armature, dadi invariati (D-041).

### 2026-11-16 — MOVE-LAG-261116 · Ordine di movimento senza lag

`fix/move-order-lag`: l'A* passa il suo snapshot degli ostacoli ad `allowedAt` e gli ordini militari lo riusano in tutti i controlli d'ingombro; un ordine con aggiramento passa da 6–10 s a 0,2–0,6 s su una scena densa, con percorsi identici. Test in qa/movement-path-performance-regression.cjs. ROADMAP e DECISIONS invariate: nessun contratto di gioco cambiato.

### 2026-11-16 — Fix: le greggi non pascolano nei campi coltivati

- `pastureBuildingAllowed` ora tratta i campi (`fieldPoints`) come ostacoli invece di saltarli; i pascoli in cache vengono riverificati quando cambia l'elenco delle strutture. Test in qa/urban-livestock-regression.cjs; versione cache di settlement-livestock.js aggiornata. ROADMAP e DECISIONS invariate.

### 2026-11-15 — Microfix: fedeli alla messa nel cutaway della chiesa

- Aggiunti i popolani seduti sui banchi della chiesa durante la messa domenicale (6:00–12:00); test in qa/staff-people-regression.cjs. Roadmap e decisioni invariate.
- 16/11: porta verso un muro H1 con ballatoio interno fino alla scala a pioli; test in qa/cutaway-furniture-regression.cjs.
- 16/11: P1 delle torri in pietra a 2,10, a filo del camminamento delle mura; piani superiori ridistribuiti; soglia della porta del cammino di ronda sul pavimento del P1 (niente glitch visto da dentro). Test in qa/cutaway-floors-regression.cjs; audit Lab da CI.
- 16/11: la finestra cede il posto alla porta del cammino di ronda sulla stessa faccia; World3D si aggiorna al cambio del mastio. Test in qa/gate-tower-entrance-regression.cjs.
- 16/11: torre quadra d'angolo senza porta al P0 (salvo rotazione a 45° verso l'interno); test in qa/gate-tower-entrance-regression.cjs.
- Rimuovi foresta usa i bypass DEV Fast build e Free build; versioni cache degli script toccati aggiornate. Test in qa/forestry-regression.cjs.
- Il selettore ▲/▼ del cutaway ora toglie anche la cresta merlata e il braciere del tetto quando si scende sotto l'ultimo piano; test in qa/cutaway-floors-regression.cjs.

## 2026-11-16 — UI-ALERTS-01 · Avvisi in gioco e diario degli eventi

`feature/alert-feed`: pila di avvisi in alto al centro (UI v2) con titolo, dettagli espandibili, chiusura manuale e chiusura automatica (eventi dopo 9 s, 20 s se gravi; condizioni solo dopo la risoluzione, con 4 s di tolleranza contro lo sfarfallio). Nuova sezione Gestisci › Diario degli eventi con filtri per gravità e categoria, persistita per seme nel browser. Moduli `src/ui/alerts.js` (logica pura) e `src/ui/alert-watchers.js`; test `qa/ui-alerts-regression.mjs` e workflow `UI alerts regression`. Gli avvisi sono collegati ai messaggi (messaggero/colombo in arrivo, lettera in attesa con «Leggi il messaggio», risposta accettata/rifiutata, stati delle carovane). Fix: il messaggero a cavallo si ferma fuori, davanti alla porta del Mastio (o ai piedi della scala dell'ingresso rialzato), invece di entrare nella sala comune; i salvataggi vecchi vengono spostati sulla soglia. ROADMAP e DECISIONS invariate: nessun contratto di gioco cambiato, la UI legge solo lo stato.

## 2026-11-16 — THREAT-GEN-01 · Minacce rare

Probabilità del generatore ridotte di circa 8 volte, grazia e quiete allungate: a Normale ~5 eventi l'anno invece di ~42 (orso uno ogni ~3 anni, ~1 razzia l'anno). Tassi bloccati in `qa/threats-regression.cjs`. STATUS, BACKLOG, DECISIONS aggiornati; ROADMAP invariata.

## 2026-11-16 — THREAT-GEN-01 · Generatore di minacce

Nuovo `settlement-threats.js`: ogni giorno di gioco tira per lupi, orso, briganti, banditi e predoni con probabilità legate a stagione, ricchezza, popolazione, strade, boschi ed edifici isolati; difficoltà Tranquilla/Normale/Dura; avviso con «Vai» e registro. I fuorilegge perdono il calendario fisso. Nuova `qa/threats-regression.cjs`. STATUS, BACKLOG, DECISIONS (D-THREATS-261116) aggiornati; ROADMAP invariata.

## 2026-11-16 — WILD-OUT-01 · Lupi, orso e tre tipi di fuorilegge in partita

`feature/wildlife-outlaws`: i lupi tornano in partita (il modulo era caricato solo da `/camp`); nuovo orso territoriale con tana nel bosco; nuovo `settlement-outlaws.js` con briganti (strada presidiata, scambi −40%), banditi (covo di tende con guardie, pizzo settimanale) e predoni (saccheggio di edifici isolati e fuga). Briganti e banditi armati 2/3 ascia e scudo tondo, 1/3 arco. Covo e blocco stradale composti con i modelli 3D da campo (tende, tettoia, carro, botti, palizzata) e registrati nel Lab. Nuova `qa/outlaws-regression.cjs`, `qa/wolves-regression.cjs` estesa all'orso. STATUS, BACKLOG, DECISIONS aggiornati; ROADMAP invariata (nessuna milestone cambia).

## 2026-11-16 — QA-DEEP-261116 · Test antiregressivo profondo e fix di salvataggio

16/11/2026 — `fix/mastio-h4-load-20261116` (pre-merge):
- Verifiche su `main` 1911369a: suite node (214 script), 17 script browser, partite headless da 120–190 giorni, compatibilità con i salvataggi di 3 build precedenti, salvataggi corrotti. Nessuna regressione di #239.
- Correzioni: il Mastio rimosso non torna al caricamento e non svuota più una stanza; la torre W3 non viene piazzata a H4.
- Seguiti in BACKLOG (stringhe nell'economia salvata, bilanciamento costruttori/industria).

STATUS, BACKLOG e CHANGELOG aggiornati; DECISIONS e ROADMAP invariate (correzioni a regole già decise: H4 solo W2 da #174, Mastio scelto dal giocatore).

## 2026-11-16 — PERF-261116 · Regressione di prestazioni della #162

16/11/2026 — `perf/regional-roads-20261116` (pre-merge): la bisezione individua nella #162 il rallentamento della pianificazione delle strade (×2,6) e del disegno del castello a regime (×2,5). Il fix è a output identico: la pendenza delle foreste si calcola solo dentro il poligono, e gusci e occlusori una volta per passata. Dopo il fix: strade 1,0–1,1 s (erano 5,7), disegno 10 ms (erano 29). Nuova guardia `qa/environment-contains-perf-regression.cjs`.

STATUS, BACKLOG e CHANGELOG aggiornati; DECISIONS e ROADMAP invariate.

## 2026-11-15 — Tetto interno: torre a D e bracere

`fix/dtower-inner-roof-brazier`: il tetto interno della torre a D corre ora su un colmo (padiglione sul retro, mezzo cono sul davanti) con pendenza unica; il tetto interno toglie il bracere (prima veniva disegnato sopra il tetto, scambiato per una botola). Regola di prodotto registrata: senza bracere gli arcieri della torre non tirano frecce incendiarie (`towerHasBrazier`, da applicare quando le torri avranno frecce incendiarie). Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: nessun contratto cambiato.

## 2026-11-15 — WALL-FREE-ANGLE · Mura ad angolo libero

Tolto il vincolo di giunzione a 15° per mura, palizzate e sezioni costruite: il tratto segue l'angolo del mouse e raggiunge un magnete in linea retta, senza il gomito automatico a due tratti. Torri e porte mantengono la rotazione a 15°. Branch `fix/wall-free-angle`. ROADMAP e DECISIONS invariati (nessuna decisione registrata sul reticolo delle mura).

### 2026-11-15 — Capsuloide per eventi e giustizia; campo eventi senza verde (`feature/figure-capsules-events`)

Le figure di eventi, giostra, gogna, forca, patibolo, tribunale e personale in cutaway entrano nelle carte con capsula di World3D; il campo eventi perde il fondo verde. DECISIONS: D-CAPSULE-261113 estesa. Nuova prova `qa/event-figure-cards-browser.mjs` nel workflow Main fixes. ROADMAP invariata.


### 2026-11-15 — WALL-ROAD-GATE

- Nuova regola di costruzione: muro/palizzata che incrocia una strada principale → porta sull'incrocio (legno / piccola W1 / grande W2-W3), muro tagliato sui fianchi. Test `qa/wall-road-gate-regression.cjs` collegato al workflow Road magnet. ROADMAP e DECISIONS invariati (regola di piazzamento locale, nessun contratto nuovo).
## 2026-11-15 — MIL-WALL-01 · Pattuglie sulle mura per giro

15/11/2026 — `fix/wall-patrol-rings` (pre-merge): le pattuglie sulle mura non sono più una o due figure per ogni tratto, ma appartengono al giro di mura intero (mura e palizzate unite da torri e porte). Ogni pattuglia è di 2 soldati della Caserma e percorre tutto il giro; un giro nuovo parte senza pattuglie e il giocatore le assegna da Militare › Pattuglie e guarnigioni o dall'ispettore del muro, con arruolamento in linea se mancano soldati. Le assegnazioni si salvano e resistono alle brecce. Cache dei posti arcieri per torre: `drawCastleSoldiers` da 40 a 4,5 ms per frame. Nuovo modulo `settlement-wall-patrols.js`, test `qa/wall-patrol-regression.cjs`. STATUS, BACKLOG, DECISIONS aggiornati; ROADMAP invariata.

## 2026-11-15 — Equipaggiamento delle unità · cavalieri a cavallo

15/11/2026 — `feature/knight-equipment-styles` (pre-merge): i cavalieri a cavallo del feudo (`settlement-mounted2d.js`) indossano l'elmo e portano lo scudo scelti in Militare › Equipaggiamento (5 elmi, 5 forme). Finché il giocatore non sceglie, e per i nemici e il messaggero, restano grande elmo e scudo appuntito originali. Nel Lab i selettori Elmo/Scudo valgono anche per «Cavaliere a cavallo», con l'opzione «Originale». Corretta la caduta: il cavaliere disarcionato non resta più sopra il fianco del cavallo, ma cade dietro la groppa e giace a terra; la lancia cade stesa davanti al cavallo. STATUS, BACKLOG e CHANGELOG aggiornati; ROADMAP e DECISIONS invariate.

## 2026-11-15 — WORLD-SPEED-01 · Rapporti di velocità strategica (solo design)

Fissati dal product owner i rapporti sul riferimento **fanteria standard 1×**: **messaggero a piedi 1×**, **cavalleria standard e messaggero a cavallo 2×**, **carri per mercanti, rifornimenti e immigrati 1,5×**, a parità di percorso e condizioni. Riconosciuto il debito di integrazione: `src/settlement-convoys.js` e prototipo `messages` utilizzano ancora velocità convenzionali di 22 U/giorno, non una scala World/Feudal unificata. Aggiornati REMOTE-CONTROL-SCOPE, MARCH, convoys-skeleton, D-WORLD-SPEED-261115, backlog WORLD-SPEED-01 e SRS mobile v0.15 in draft PR #222. **Solo documentazione, nessun runtime/salvataggio modificato.**

## 2026-11-15 — UI v2: ispettore dell'edificio selezionato, fix rapidi (branch `fix/inspector-quickfixes`)

- Revisione dell'ispettore su `main` e layout TEST: crash del disegno animali, piazzale senza etichette, ispettore assente fuori da Costruisci, blocchi stanze vuoti, opzioni grigie senza motivo, demolizione senza conferma. Tutti corretti su branch; schede interne e anteprima dei costi restano aperte nel [BACKLOG](BACKLOG.md). Stato e prove in [STATUS](STATUS.md). ROADMAP e DECISIONS invariate.

## 2026-11-15 — MSG-FOOT-01 · Messaggero a piedi senza cavalli (solo design)

Chiarito il sistema delle comunicazioni feudali: in assenza di cavalli, **messaggi, ordini e allarmi automatici d'invasione** possono viaggiare con un **messaggero a piedi**, con tempi simulati propri ancora da parametrizzare. L'assenza della cavalcatura non è motivo sufficiente per sopprimere un allarme. Sotto assedio entrata e uscita dei messaggeri terrestri restano vietate **sia a piedi sia a cavallo**; i piccioni conservano le regole precedenti. Aggiornate SRS mobile v0.14 nella draft PR #222, REMOTE-CONTROL-SCOPE, MARCH, D-MSG-FOOT-261115 e backlog MSG-FOOT-01. **Nessun runtime/SQL modificato.**

## 2026-11-15 — MP-PUBLIC-01 · Lobby pubblica limitata a KPI generali server (solo documentazione)

Il product owner ha approvato **solo statistiche aggregate dei server senza login**, escludendo mappe politiche, classifiche nominali e dettagli strategici/gestionali delle campagne in corso. Codex/Wiki e sito informativo restano pubblici. Inserito il vincolo di autorizzazione per dati individuali anche dopo login; aggiornati `docs/MULTIPLAYER-SERVER-SCOPE.md`, `docs/REMOTE-CONTROL-SCOPE.md`, decisione D-MP-PUBLIC-261115 e backlog MP-PUBLIC-01. **Nessuna funzionalità o API implementata; ROADMAP/STATUS invariati.**

## 2026-11-13 — AUDIT-261113 · Audit post-merge, hardening e semplificazione

13/11/2026 — `fix/audit-hardening-20261113` (pre-merge):
- Audit delle 82 PR mergiate dal 30/10: nessuna sovrascritta; corretti i bug trovati (upgrade automatici fermi, disboscamento senza operai col Job Manager, torre H4 troncata al load, load fallito sovrascritto dall'autosave, latrina verificata sul mondo sbagliato, riserva dei soldati, decreti del sabato, cache del render, XSS dai nomi di quartiere).
- Prestazioni: cache di feritoie e stanze esterne, ricerca del mare, roster dei carrettieri, ombreggiatura delle mesh.
- Semplificazione a comportamento invariato: `src/settlement-util.js`, politiche L1/L2 unificate, `activeRooms`, Dijkstra delle campane unico, `InstitutionPanel`; rimossa la copia morta `src/economy/` (STATUS e BACKLOG che la citano restano come storia).
- CI: suite completa su ogni PR non documentale, sintassi anche dei `.mjs`, permessi in sola lettura, run settimanali dei test browser, `perf.yml`, guardia degli script orfani, Context sync esteso.
- Seguiti in BACKLOG (decisioni sulle stanze, `laborAllocation` per frame, lazy load dei modelli, divisione dei file grandi).

STATUS, BACKLOG e CHANGELOG aggiornati; DECISIONS e ROADMAP invariate (correzioni e refactor senza nuove regole di gioco; il free build ristretto ai cantieri riallinea il comportamento allo scopo dichiarato da #194).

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

05/11/2026 — `experiment/regional-biome-sectors`: laboratorio separato con bioma centrale, quattro fasce cardinali, quattro corner quadrati di blending, seed e confronto schema/paesaggio. Fixture, non integrazione regionale o Builder. QA sintassi, pesi e browser; roadmap invariata, proposta regionale documentata senza modificare contratti approvati.

## 2026-11-13 — FIELD-LEND · Contadini senza lavoro al campo (rifatta su SOC-CLASS-02)

13/11/2026 — `fix/idle-peasants` (pre-merge), riallineata a main 965d42c3 dopo SOC-CLASS-02 (campi L1):
- Abbandonato il prestito L2 → L1 della prima versione: con #206 i campi sono L1 e i contadini senza lavoro restano nel pool L1.
- Il campo chiede ogni giorno solo le strisce aperte al mattino (`fieldMorningDemand`), congelate fino a sera; in crescita o fuori stagione chiede 0.
- I contadini disegnati alle strisce sono esattamente gli L1 che l'economia assegna al campo (`assignedL1`), una striscia per adulto (assegnazioni per id residente); la squadra di fondazione non va ai campi.
- Chi finisce la striscia a metà turno rientra a piedi; nessuna riassegnazione a metà turno; niente attrezzo su una striscia finita.
- `qa/idle-farmers-regression.cjs` riscritta (7 casi) e `qa/fields-regression.cjs` riconciliata; entrambe nel workflow economico.

STATUS, BACKLOG, CHANGELOG e DECISIONS (D-FIELD-LEND-261113, riscritta) aggiornati; ROADMAP invariata.

## 2026-11-14 — TOW-MACH-IT · Caditoie all'italiana sulle torri

Nuova opzione estetica nel menù del tetto delle torri in pietra: «Caditoie all'italiana», sul modello del Castello di San Giorgio a Mantova: mensole snelle e fitte, ognuna un unico pezzo inclinato (banda 4× l'altezza delle caditoie attuali), archi a tutto sesto senza riempimento scuro e muratura a filo sopra gli archi. In cutaway il lato aperto perde mensole e archi, così l'ultimo piano resta visibile. Stesse regole delle caditoie standard (solo aspetto). Branch `feat/caditoie-italiane-torri`; Lab, test di regressione e baseline dell'audit aggiornati. ROADMAP e DECISIONS invariati (variante estetica, nessun contratto nuovo).

## 2026-11-14 — SIEGE-ATTACK-ALERTS-01 · Allarmi configurabili verso signore e alleati (solo design)

Il product owner ha corretto l'interpretazione precedente: il **messaggero base** all'invasione avvisa il **governante se assente**. In aggiunta il signore può impostare **due allerte automatiche distinte**, «Allerta sempre il signore in caso di attacco» (al signore superiore) e «Allerta sempre gli alleati in caso di attacco» (agli alleati), **indipendenti e non mutuamente esclusive**. Le comunicazioni rispettano i tempi e il blocco dei vettori del mondo, non equivalgono a push istantanei. Trigger esatto di attacco e titolarità/ambito della configurazione da definire. Aggiornati REMOTE-CONTROL-SCOPE, MARCH, D-SIEGE-ATTACK-CONFIG-261114, backlog SIEGE-ATTACK-ALERTS-01, SRS v0.13 nella draft PR #222. **Nessuna modifica runtime.**


## 2026-11-14 — SIEGE-ALERT-RECIPIENT-01 · Destinatari feudali allarme invasione (solo design)

Per i messaggeri d'allarme che partono automaticamente a ogni nuova invasione, il product owner ha indicato **chi governa il territorio se assente fisicamente, oppure il suo signore superiore nella catena feudale**. Identità e presenza devono provenire dal mondo autorevole; avviso consegnato solo dopo il tempo simulato. Priorità/escalation/copie multiple fra i destinatari ancora aperte. Integrate SRS mobile v0.12 nella draft PR #222, REMOTE-CONTROL-SCOPE, MARCH, decisione D-SIEGE-ALERT-RECIPIENT-261114 e backlog SIEGE-ALERT-RECIPIENT-01. Nessun runtime modificato.


## 2026-11-14 — SIEGE-COMMS-02 · Allarme automatico invasione e blocco completo messaggeri (solo design)

Il product owner ha precisato Q-09: durante **assedio** il blocco dei **messaggeri ordinari** è **sia in entrata sia in uscita**, compreso il divieto di consegnare all'interno. Alla **nuova invasione di un territorio** parte **automaticamente un messaggero d'allarme** se la partenza è consentita; recapito con tempi simulati, non informazione live. I piccioni in uscita restano non intercettabili durante assedio, con rete disponibile. Salvaguardia proposta: un invio per evento d'invasione e non a ogni tick. Aggiornati REMOTE-CONTROL-SCOPE, MARCH, decisione D-SIEGE-COMMS-UPDATE-261114, backlog SIEGE-COMMS-02 e SRS mobile v0.11 nella PR draft #222. **Solo documenti, nessun runtime.**


## 2026-11-14 — SIEGE-COMMS-01 · Due fasi militari e blocco dei messaggeri in assedio (solo design)

Chiarita Q-09 **in parte**: **INVASO** e **SOTTO ASSEDIO** sono stati diversi. In stato di assedio i **messaggeri ordinari non possono uscire** dal feudo; **i piccioni possono uscire e non sono intercettabili**, rispettando la disponibilità del canale e il tempo di recapito simulato. Durante invasione il blocco d'assedio non si applica automaticamente; ingresso dei messaggeri e condizioni di transizione ancora aperti. Specifiche aggiornate: REMOTE-CONTROL-SCOPE, MARCH, decisione D-SIEGE-COMMS-261114, backlog SIEGE-COMMS-01 e SRS mobile v0.10 nella draft PR #222. **Nessuna modifica a runtime o schema.**


## 2026-11-14 — MOB-KPI-01 · Shortlist iniziale KPI Home (solo design preliminare)

Il product owner ha considerato **«un buon inizio»** la proposta di sei gruppi KPI nella Home multi-insediamento: popolazione, tesoreria, scorte alimentari/autonomia, felicità/lealtà, produzione/occupazione e sicurezza militare. La **Q-08 rimane in definizione**, perché numeri/soglie, priorità e layout non sono approvati. Aggiornate SRS mobile v0.9 (draft PR #222), REMOTE-CONTROL-SCOPE e BACKLOG MOB-KPI-01. Nessun codice, mock definitivo o milestone modificati.


## 2026-11-14 — MOB-PLAT-01 · Una sola codebase Android/iOS (solo design)

Q-07 SRS mobile chiusa dal product owner: **un'unica base di codice applicativa condivisa** per Android e iOS, con gli stessi contratti API e backend autorevole del browser. Nessun doppio client sviluppato separatamente; framework, UI web condivisa e versioni OS ancora aperti. Aggiornate SRS mobile v0.8 nella draft PR #222, REMOTE-CONTROL-SCOPE, D-MOB-CODEBASE-261114 e backlog MOB-PLAT-01. **Solo documentazione, nessun runtime/SQL modificato.**


## 2026-11-14 — MP-08 / RC-CHAR-01 · Personaggio unico e governo fisico dei feudi (solo design)

Il product owner ha deciso **un personaggio per account/campagna**, che può governare più feudi solo **spostandosi fisicamente** per la gestione diretta o **trasmettendo ordini tramite messaggeri/piccioni**. Precisato il contratto: il primo tick utile vale per comandi nel feudo di presenza; un feudo lontano non si governa istantaneamente cambiando schermata nel browser/mobile. Aggiornati MULTIPLAYER-SERVER-SCOPE, REMOTE-CONTROL-SCOPE, decisione D-FEUD-CHAR-261114 e backlog MP-08/RC-CHAR-01; SRS mobile v0.7 nella draft PR #222 (Q-06 risolta). **Solo documentazione; runtime, schema e roadmap invariati.**


## 2026-11-14 — MOB-PUSH-01 · Push autorizzati dal sistema e selezionabili per categoria (solo design)

Il product owner ha chiuso Q-05: notifiche push soggette al consenso Android/iOS e **filtrabili per categoria nelle impostazioni dell'app**. L'invio richiede entrambi i livelli abilitati; la posta e gli avvisi in-app restano consultabili anche senza permesso push. Le notifiche non anticipano lettere/rapporti non ancora recapitati. Aggiornati REMOTE-CONTROL-SCOPE, D-MOB-PUSH-261114, backlog MOB-PUSH-01 e SRS v0.6 nella draft PR #222. Categorie e stato iniziale dei filtri ancora aperti. Solo documentazione, nessun runtime/SQL.


## 2026-11-13 — RC-PAUSE-01 · Preparazione ordini durante pause regionali (solo design)

Decisione confermata: una campagna **in pausa regionale** resta completamente ferma, ma se raggiungibile consente **ordini preparati/in attesa** da browser e app; l'applicazione è rimandata al **primo tick utile alla ripresa**, senza anticipare produzioni, viaggi o consegne. Retry e convalida al riavvio sono salvaguardie progettuali; modalità offline del dispositivo distinta e non ancora definita. Aggiornati REMOTE-CONTROL-SCOPE, D-RC-PAUSE-261113, backlog RC-PAUSE-01 e SRS mobile v0.5 nella PR draft #222. **Nessun codice o schema modificato.**


## 2026-11-13 — RC-REPORT-01 · Resoconti dei vassalli programmabili (solo design)

Il product owner ha deciso che **il sovrano non vede i KPI dei vassalli live**: riceve snapshot prodotti e **recapitati da messaggeri**, con **frequenza di resoconto da lui impostabile**. Lo stato del proprio feudo resta consultabile direttamente. Le routine 1/7/30 giorni della branch `messages` sono un precedente tecnico, non frequenze definitive approvate. Aggiornati SRS mobile v0.4 nella draft PR #222, REMOTE-CONTROL-SCOPE, D-RC-VASSAL-REPORTS-261113 e backlog RC-REPORT-01. **Solo documentazione, nessun codice.**


## 2026-11-13 — RC-TIME-01 · Temporalità degli ordini remoti (solo design)

Confermato dal product owner: **ordini sul proprio feudo applicati al primo tick utile dopo validazione**; **lettere e comunicazioni inter-feudo recapitate secondo il tempo simulato**, senza accelerazione via browser o app. Distinti accettazione ed esecuzione; marcia e trasporto reali restano soggetti a durata di viaggio. Aggiornati `REMOTE-CONTROL-SCOPE.md`, decisione D-RC-TIME-261113 e backlog RC-TIME-01. La SRS mobile nella draft PR #222 è aggiornata a v0.3 (Q-02 risolta). **Solo documentazione, nessuna modifica a codice o schema.**


## 2026-11-13 — MOB-B-01 · App mobile, primo rilascio pubblico con controllo completo (solo design)

Il product owner ha selezionato **B**: la prima release Android/iOS deve supportare l'intero governo remoto — economia, lavoratori, fisco, cantieri localizzati, spedizioni/militare strategico, diplomazia/messaggi, tributi/carovane, mappa regionale, oltre a lobby e KPI multi-campagna. Alpha/beta interne progressive possibili, ma **nessun MVP pubblico read-only o gestionale parziale**. Riferimenti: D-MOB-B-261113 e SRS v0.2 nella draft PR #222. Stack e requisiti granulari restano aperti; nessun codice, schema o runtime modificato.


## 2026-11-13 — Equipaggiamento delle unità · elmi e scudi

13/11/2026 — `feature/unit-equipment-styles` (pre-merge):
- Nuove scelte globali `State.policies.unitHelmet` (cervelliera di base, cappello d'arme, elmo a nasale, barbuta, elmo a staio) e `State.policies.unitShield` (ovale di base, rotella, triangolare, a mandorla, pavese), persistite in locale e cloud.
- Centro di controllo › Militare › nuova sottoscheda «Equipaggiamento», sul modello di merlature e pendenza dei tetti: anteprima, costo e «Adotta». Costo per posto soldato delle caserme (`UNIT_HELMET_COST`, `UNIT_SHIELD_COST`). Comandi `ConquerGame.commands.unitEquipmentQuote/setUnitEquipment`.
- Le figure 2D dei soldati del feudo (fermi e in combattimento) disegnano l'elmo e lo scudo scelti; i nemici restano con cervelliera e scudo ovale. Selettori Elmo/Scudo nel Lab delle figure.

STATUS, BACKLOG e CHANGELOG aggiornati; ROADMAP e DECISIONS invariate (estende lo schema esistente delle scelte feudali in `State.policies`).

## 2026-11-13 — Figure dei ruoli mancanti

Branch `feature/new-role-figures`. I ruoli che esistevano solo nei conti ora hanno una figura con l'abito del mestiere e un gesto: il personale delle stanze del castello (cuoco, stalliere, armaiolo, cappellano, tesoriere, cerusico e inservienti, falconiere, colombaro, consiglieri), il prete, l'oste, le guardie e gli esattori del Bargello, i giudici del Balivo, i boscaioli del disboscamento. Il lavoro aggiunge 9 gesti, 8 pezzi di guardaroba, 12 abiti, voci nel Lab e una nuova regressione. ROADMAP e DECISIONS invariate.

Prova in partita (22 scene di stanze e interni civici, più il disboscamento): tutto al suo posto. Corretto il falco del falconiere, che si confondeva con la tunica: ora ha il dorso grigio e il petto chiaro.

## 2026-11-13 — Selezione edifici · perimetro senza lati posteriori e al livello corrente

`drawCastleSelection` non disegna più i lati del perimetro a terra nascosti dal volume dell'edificio: un lato è posteriore se appena sotto di esso sullo schermo c'è il footprint di un corpo con altezza reale. Vale per torri, mura, sezioni costruite, case e civici, anche in cutaway, con la vista ruotata e con la camera libera di CAM-ROT-01 (i lati visti di taglio restano nascosti dalla parete). Campi, cantieri, piazze e corpi bassi (cortili, industrie aperte, pozzi) mantengono il perimetro completo. I civici seguono ciò che sta in piedi al livello corrente (`ConquerCivic3D.builtParts`, tabella `BUILT`): la chiesa L1 non mostra più la croce L3. Regressione in `qa/mastio-selection-zoom-regression.cjs`. ROADMAP e DECISIONS invariate.

## 2026-11-13 — Abiti da mestiere

Branch `feature/role-outfits`. Il guardaroba ha 11 nuovi pezzi da lavoro (grembiuli di cuoio, di tela e del vasaio, farsetto, mantelletta, calotta, cuffia, cappello di feltro, tocco, berretto da marinaio, chiavi) e 16 abiti per mestiere. Le figure al lavoro li indossano: bottegai, lavoratori anonimi, costruttori e taglialegna nominati, pastore, carrettiere, carceriere e marinai. Ci sono voci nuove nell'Asset Lab (famiglia «Abiti da mestiere»), una regressione estesa e la baseline dell'audit aggiornata solo per queste voci. ROADMAP e DECISIONS invariate.

## 2026-11-13 — RC-03 · Confine funzionale del remote control (solo design)

Confermato dal product owner il perimetro: gestione da browser (futuro Android/iOS) di economia, fisco, lavoratori, pianificazione/priorità di cantieri già localizzati, strategia militare/spedizioni, diplomazia, posta, tributi, carovane e mappa regionale. Riservati al Builder/3D il piazzamento geometrico, la progettazione spaziale delle fortificazioni e il controllo tattico diretto. Specifica `docs/REMOTE-CONTROL-SCOPE.md` §2a, D-RC-BOUNDARY-261113 e RC-03 aggiornati. Solo documentazione, nessun codice o QA runtime; ROADMAP/STATUS invariati.


## 2026-11-13 — Capsuloide delle figure (`feature/vehicles-depth-cards`)

Le carte figura in World3D prendono la profondità per pixel dal capsuloide: verticale per le persone, orizzontale lungo il corpo per gli animali. Bestiame e lupi diventano carte con capsula e collider. Nuova decisione D-CAPSULE-261113 in DECISIONS; nuova prova `qa/animal-capsule-browser.mjs` nel workflow Main fixes. ROADMAP invariata.

## 2026-11-13 — Animali 2D rivisti come il cavallo (`feature/vehicles-depth-cards`)

Bestiame e fauna 2D passano alle zampe articolate del nuovo cavallo con passo ridotto per specie; capra e mucca ricevono il collo articolato, così al pascolo la testa resta attaccata. Tutte le zampe, cavallo compreso, sono ora articolate al ginocchio/garretto e si piegano nella fase di volo del passo e del galoppo. Nuova famiglia `Animali 2D` nel Lab con baseline e strumento `qa/animal-preview.mjs`. D-046 invariata (sempre figure 2D); ROADMAP e DECISIONS invariate.

## 2026-11-12 — Cavallo 2D ridisegnato e anteprime in gioco (`feature/vehicles-depth-cards`)

Il cavallo 2D, condiviso da ogni uso in gioco, passa da sagoma tozza da asino a proporzioni di cavallo (zampe lunghe articolate, collo pieno, testa fine), con passo meno a forbice; gear dei cavalieri adattato. Nuovi strumenti `qa/horse-gallery.js` e `qa/horse-preview.mjs` per le anteprime in gioco di tutti gli usi; cinque voci 2D del cavallo aggiunte al Lab con baseline. D-046 invariata (sempre figure 2D); ROADMAP invariata.

## 2026-11-12 — Veicoli con profondità in World3D (`feature/vehicles-depth-cards`)

Chiusura di `economic-balances-animations`: verificato che economia, veicoli 2D e cartelli sono già in main (#108, D-054, D-055) e che i file residui sono superati. Completato l'unico residuo dopo #201: carri, carretti e carrozze (cavalli e conducente compresi) entrano nel depth buffer come carte 2D dell'atlante figure (`figure()` con `card={span,ox}`), occlusi da murature e case; convogli dei cartelli disegnati con la popolazione. Nuove prove `vehicles-regression` (caso WebGL) e `vehicle-cards-browser.mjs` nel workflow Main fixes. Decisione D-VEH-CARDS-261112 (applica D-046). ROADMAP invariata. Nessun nuovo modello né asset: il Lab mostra già il carro 2D usato dalla carta, audit asset non necessario.

## 2026-11-13 — RC-01…RC-07 · Hub/lobby e remote control (solo documentazione)

Definita main page multi-campagna con lobby e partite in corso, KPI aggregati per insediamento e gestione remota da browser, in futuro da app Android/iOS. Portata funzionale: messaggi, diplomazia, spedizioni, tributi, mappa regionale e controllo del feudo. Riletti centro pannelli su main e branch `messages` divergente (29 avanti / 317 indietro); riportata necessità di porting selettivo e API autorevoli senza simulatore duplicato. Specifica `docs/REMOTE-CONTROL-SCOPE.md`, D-RC-261113 e backlog RC-01…RC-07. **Nessun codice, test o asset modificato. ROADMAP e STATUS invariati.**


## 2026-11-13 — MP-07 · Account separato dalle campagne (solo design)

Confermato dal product owner: lo stesso account può partecipare a più server/campagne contemporaneamente. Separazione documentata tra identità globale, partecipazione `user_id + campaign_id` e progresso di feudi/mondo isolato per campagna. Evidenziato il gap concreto nei salvataggi Supabase attuali (`settlements` con `user_id,world_cell_x,world_cell_y`, senza `campaign_id`). Aggiornati specifica multiplayer, decisione D-MP-ACCOUNT-261113 e backlog MP-07. **Solo documentazione: nessuna migrazione SQL, codice o QA gameplay. ROADMAP e STATUS invariati.**


## 2026-11-13 — CAM-ROT-01 · Rotazione libera della camera

13/11/2026 — `feature/free-camera-rotation` (pre-merge):
- La vista ruota a qualsiasi angolo: Shift + tasto centrale trascinato, con Ctrl a scatti di 15°. Tasto centrale/destro da soli restano pan; Q/E e pulsanti girano di 90°.
- Proiezione 2D, shader WebGL e ombreggiatura delle facce accettano angoli frazionari; i quarti interi usano lo stesso percorso esatto di prima.
- QA: 51 regressioni Node PASS; prova in gioco sul layout `TEST` a 22,5°, 30°, 45° e 105°.
- Limite: trascinamento a ~6 fps (ogni angolo ricostruisce scena e mesh).

STATUS, BACKLOG e CHANGELOG aggiornati; ROADMAP e DECISIONS invariate (comando di camera, nessun contratto toccato).

## 2026-11-13 — MP-01…MP-06 · Scope multiplayer e colonizzazione feudale (solo documentazione)

Registrato il modello con posti umani separati dai bot e dai territori non colonizzati, ingresso su nuovi villaggi senza sostituzione bot, priorità delle terre libere e possedimenti aperti alla fondazione di sudditi, configurabili dal signore in alternativa all'autosviluppo. Esempio 100 territori / 30 posti umani / 30 bot non vincolante; lobby informativa, ×1 multiplayer e punti aperti su avvio, mastio, permessi e durata. Specifica [MULTIPLAYER-SERVER-SCOPE](../MULTIPLAYER-SERVER-SCOPE.md), decisione D-MP-261113, backlog MP-01…MP-06. **Nessun codice o QA runtime modificato/eseguito. ROADMAP invariata: World/Feudal resta M4.**


## 2026-11-13 - Preparazione merge PR #206

Preparazione merge PR #206: main aggiornato riconciliato mantenendo moduli e documenti di entrambi i branch. Catalogo Wiki rigenerato. Gilda riferita agli artigiani L2; dazio botteghe e relativo malcontento addebitati a L2 anziche L3, con regressione riprodotta prima del fix. Fondazione: cinque scenari superati isolatamente con Node 22, ma timing intermittente oltre 100 ms nella suite anche su Node 22; verifica Actions ancora necessaria. Nessuna soglia allentata. Suite completa e Actions da completare prima del merge. Nessuna nuova funzione demografica, giudiziaria o archetipo edilizio.

## 2026-11-13 - Verifica CI PR #206

Corretta asserzione livestock obsoleta dopo SOC-CLASS-02. Test comportamentali su selettore agricolo reale, riserve cave, esclusione allevatori e conservazione della vocazione su 400 case migrate superati. Suite completa e CI da completare prima del merge. Nessuna modifica runtime o bilanciamento; ROADMAP e DECISIONS invariate. Demografia, 12 archetipi e funzioni giudiziarie fuori scope.

## 2026-11-12 — SOC-CLASS-02 · Migrazione ceti sul branch PR #206

Migratore puro `ConquerSocialClasses` e applicazione una tantum ai save locali/cloud; census house L1+ex-L2 con abitanti conservati, L2 artigiani e L3 istruiti/mercanti, L4 nobiltà. Riassegnate professioni economiche, botteghe, routine sociali e fondi commerciali; nuova lealtà nobiliare; QA dedicata e regressioni aggiornate. Partizione 25/75 del vecchio portafoglio L4 da approvare. Codice su branch, non merge, CI completa da verificare; immigrazione/ricostruzione D1–D3 NON attivate. [Specifiche](../CIVIL-CLASS-MIGRATION.md).


## 2026-11-12 — CIV-EVT-01 · Skeleton degli effetti civili (branch PR #206)

Aggiunto `ConquerCivicEventEffects`, API read-only per 8 tipi di eventi civili con bonus differenziati di felicità L1–L3, lealtà L4, ripetizione e prestigio temporaneo; collegamento di anteprima alle heatmap PR #206. Riutilizzati allestimenti/fasi esistenti, nessun mutamento di salvataggi, costi o popolazione. Aggiunta regressione alla suite urbana, [contratto](../CIVIC-EVENT-EFFECTS-SKELETON.md) e decisione D-CIV-EVT-261112. Sul branch, non merge: Node/browser/CI da verificare.


## 2026-11-12 — URB-HEAT-01 · Skeleton territoriale (branch feature)

Aggiunto modulo isolato `ConquerUrbanHeatmaps` con quattro mappe concettuali (domanda L1–L4, prestigio, sicurezza, crimine), sette canali e lettura del lotto; script caricato senza simulazione attiva. Aggiunta regressione richiamata da QA urbana e specifica `docs/URBAN-HEATMAP-SKELETON.md`. **Sul branch, non merge; QA/CI da verificare; nessuna migrazione o modifica gameplay.** Contratti in D-URB-HEAT-261112. ROADMAP invariata: nessuna milestone ripianificata.


## 2026-11-13 — GILDA-01 fase 1 · Bonus delle botteghe e Gilda unica

13/11/2026 — `feature/gilda-fase1` (pre-merge):
- Nuovo modulo `ConquerGuild`: una Gilda attiva per villaggio, bonus +25/+50/+100% sulla produzione delle botteghe L3, scalato dalla resa dei funzionari (1 finché SCOL-01 non porta i ruoli).
- Il Builder rifiuta una seconda Gilda; nei vecchi salvataggi lavora solo la migliore.
- Scheda Gilda nell'ispettore (classico e UI2) e KPI nel Profilo.
- Regressione `qa/guild-regression.cjs` nel workflow economico.

STATUS, BACKLOG e CHANGELOG aggiornati; DECISIONS e ROADMAP invariate (la fase segue D-GILDA-261113).

## 2026-11-13 — GILDA-01 · Gilda (solo specifica)

13/11/2026 — `docs/gilda-01`: specifica della Gilda approvata dal product owner.
- Solo produttività: +25/+50/+100% per livello su produzione e consumo delle botteghe L3, una Gilda attiva per villaggio.
- Funzionari laici `guild.official` (posti 1/2/3, nessun bonus senza funzionari).
- Cassa della Gilda alimentata da una quota sulle vendite a pareggio automatico (tetto 15%), dopo il dazio.
- Nuovo pagatore `payer:'guild'` nel contratto D-SCOL-261112; nessun legame con Municipio ed Erario.
- La Casa delle Corporazioni è assorbita: tolta dal catalogo «da confermare».

BACKLOG, DECISIONS, STATUS e CHANGELOG aggiornati; ROADMAP invariata.

13/11/2026 — `docs/scriptorium-effects`: specifica SCRIPT-01 approvata dal product owner (maestro laico `scriptorium.master`, scuola ferma senza maestro, ingaggio del chierico a 60 oro come modifica a D-SCOL-261112 §6, +1 Prestigio, codici miniati ARTE solo nello Scriptorium Clericale, interno in sezione come ultima fase). Nuova decisione D-SCRIPT-261113; voci di catalogo dello Scriptorium aggiornate. Nessun codice, test o asset modificato; ROADMAP invariata.

## 2026-11-12 — SCOL-01 fase 1 · Scolarizzati: dati, tetto e ingaggio

12/11/2026 — `feature/scol-01-fase1` (pre-merge):
- Nuovo modulo `ConquerEducated`: contatori laici/chierici nelle case L3/L4 dentro `State.economy`, con migrazione lazy.
- Tetto di 3 posti per casa L3 e 4 per casa L4. Eccedenza senza alloggio che rientra o emigra dopo 4 settimane.
- Ingaggio del signore a 40 oro con arrivo in 14 giorni e rimborso se non c'è posto.
- Sotto-righe nei pannelli e scheda «L3 · Istruiti» nel Job Manager.
- Regressione `qa/educated-regression.cjs` aggiunta al workflow economico.
- Nessun effetto sul lavoro finché non arrivano i ruoli (fase 3).

Corretta nella specifica la frase «3 posti per casa»: la formula approvata dà 4 posti alle case L4. STATUS, BACKLOG, CHANGELOG e DECISIONS aggiornati; ROADMAP invariata.

## 2026-11-12 — SCOL-01 · Scolarizzati (solo specifica)

12/11/2026 — `docs/scolarizzati`: specifica della sottoclasse «Scolarizzati» approvata dal product owner.
- Contatori laici/chierici sulle case L3/L4, senza secondo ledger.
- Tre origini: Scriptorium con selettore Laico/Clericale, 4 allievi e 1 anno; immigrazione mensile; ingaggio a 40 oro con arrivo in 2 settimane.
- Ruoli registrati dalle sessioni proprietarie, con resa proporzionale e soglia.
- Salario 2 × L3 con cursore 50–200% che muove arrivi e partenze.
- Penalità per disoccupazione istruita; eccedenza senza alloggio per 4 settimane.
- Contratto D-SCOL-261112 in DECISIONS per Gilda, Scriptorium, FISCO-01, CRIME, ARTE, diplomazia e la futura sessione Chiesa.

12/11/2026 — `feature/bargello-balivo` (FISCO-01 fase B, pre-merge):
- Nuovo modulo Erario (`ConquerTreasury`) e scheda ERARIO nel Profilo, con cursori, efficienza e decreti.
- Imposte nuove: testatico, dazio delle botteghe L3, pedaggio e decima in natura, riscosse con l'efficienza del Municipio del centro, dei Bargelli e dei Balivi.
- Sette decreti del consiglio. La leva straordinaria tiene armata una quota di uomini L1/L2 senza allarme; il cursore `levy` è rimosso.
- `qa/treasury-regression.cjs` aggiunto in CI. Contratto tecnico in D-FISCO-261110. ROADMAP invariata.

12/11/2026 — `feature/bargello-balivo`: FISCO-01 rimanda al futuro contratto «Scolarizzati» per classe, formazione e salari di esattori e giudici (prima: «nuovo mestiere L2»). Solo documentazione.

10/11/2026 — `feature/bargello-balivo` (FISCO-01 fase A, pre-merge): specifica fiscale concordata con l'utente (Erario, cinque imposte, efficienza di riscossione del Municipio, Bargello, sala delle guardie, Palazzo del Balivo, decreti con leva straordinaria; giustizia ancora proposta) in BACKLOG e D-FISCO-261110. Implementati solo i modelli: Bargello e Palazzo del Balivo L1–L2 da Blender, Builder, collocamento, cantiere, crollo, incendio, cutaway, Lab, Codex. Nessun effetto di gioco. ROADMAP invariata.

09/11/2026 — CI P2.4 (`perf/ci-p24-specialist-test-ownership-20261109`): rimosse 9 invocazioni test duplicate da Codex Wiki, Main fixes e CAMP, mantenendo owner di regressione in Runtime integrity e settlement-qa (always-on PR). Codex Wiki mantiene Playwright e filtri dei suoi check browser, Main fixes mantiene WebGL/render e UI/Combat, CAMP conserva animali e pattuglie. Aggiunta guardia P2.4 in `qa/ci-p1-regression.cjs`; suite completa P0 e tutte le baseline/test immutate.



## 2026-11-12 — CHIESA-01 fase 1 · Cassa della Chiesa

12/11/2026 — `feature/chiesa-fase1`: la Chiesa ha una sua Cassa.
- Ogni domenica le offerte arrivano dai borsellini delle classi servite da una chiesa.
- A fine anno arrivano i lasciti di L3 e L4, se le due classi sono contente.
- Il signore può donare 10, 50 o 100 oro e guadagna Favore.
- Scheda «Chiesa» nell'ispettore di ogni chiesa e riquadro nel Profilo › Generale.
- Nuova regressione `qa/church-regression.cjs`.

STATUS, BACKLOG e DECISIONS (regola transitoria della resa del culto) aggiornati; ROADMAP invariata.

## 2026-11-12 — CHIESA-01 · La Chiesa come entità autonoma (solo specifica)

12/11/2026 — `docs/chiesa`: il product owner ha approvato la specifica della Chiesa come istituzione distinta dal castello.
- Una sola istituzione per villaggio, con una Cassa che non è un secondo ledger.
- Entrate: offerte domenicali, lasciti annui e doni del signore. Nessuna decima ecclesiastica.
- Spese in ordine fisso: salari dei chierici, rette clericali, carità, feste, co-finanziamento dei cantieri.
- La Chiesa decide ogni anno il salario dei chierici e smette di farli pagare al castello.
- Posti per livello della chiesa; il Monastero forma 2 novizi l'anno.
- Favore 0–100 verso il signore, che muove le prediche; messa domenicale con capienza.
- Modifiche al contratto D-SCOL-261112 descritte in D-CHIESA-261112.

BACKLOG, STATUS e DECISIONS aggiornati; ROADMAP invariata; nessun codice.

## 2026-11-10 — UI v2: fix rapidi dalla review dell'interfaccia (branch `fix/ui-v2-quickfixes`)

- Review completa delle due UI: la v2 su `main` comanda ancora i pulsanti legacy nascosti e ogni strumento è definito in tre file; elenco dei buchi di parità nel [BACKLOG](BACKLOG.md#ux--ui-v2-isole-opt-in-ui2-26102026).
- Fix: Argilla nella barra risorse, stato senza id grezzi e con le frasi legacy più frequenti in italiano, stato di salvataggio «errore», tooltip delle barre in alto verso il basso, barre in alto senza sovrapposizione a 1024px, Panoramica senza troncamenti, stringhe di `shell.js` in `i18n-it.js`. Stato e prove in [STATUS](STATUS.md). ROADMAP e DECISIONS invariate: nessun contratto di simulazione toccato.

## 2026-11-13 — Bottegai al lavoro: vasaio, tessitore, sarto

Branch `feature/shop-artisan-tools`. Tre nuovi attrezzi nelle animazioni di lavoro (argilla al tornio, spola, ago e filo): ora tutti i mestieri delle botteghe L3 lavorano invece di stare fermi. Voci nuove nell'Asset Lab, test e baseline dell'audit aggiornati. Il BACKLOG elenca le animazioni di lavoro ancora mancanti (rimboschimento, campi). ROADMAP e DECISIONS invariate: è un completamento visivo senza nuovi contratti.


## 2026-11-09 — BC-261109-02 · DEV e cantieri di ristrutturazione

- **Prove aggiuntive PASS:** regressione d'assedio reale Canvas/WebGL e perdita contesto WebGL; annullamento di upgrade conserva i danni subiti durante il cantiere.

- **Riesame CI:** fixture browser d'assedio aggiornata a Fast a pagamento per preparare la porta completa; verificata anche l'allocazione Fast dallo stock provvisorio prima della fondazione. Il comportamento normale resta temporizzato.

Branch `fix/upgrades-dev-build`: Free/Fast build indipendenti, cantieri con quota incrementale e rollback per upgrade edilizi, regola condivisa per cambi livello delle case automatiche. Materiali DEV non rimborsabili e opzioni non salvate. Test locali e browser UI1/UI2 PASS; CI da verificare. ROADMAP invariata.


## 2026-11-09 — PR #186 · Cantieri: equità, consumo e verifica browser

Completata la branch dei cantieri senza prefinanziamento: ripartizione equa per bene, rimborso dei soli materiali non consumati, salvataggio pozzi e apportionamento dei frammenti, ghost lineari coerenti. Test locali e Chromium UI1/UI2 PASS, workflow browser ampliato. Stato: branch, Actions del nuovo head da verificare.


08/11/2026 — `feature/construction-staged-priority-20261108` (pre-merge): conferma ghost senza pagamento integrale; costi fissi come preventivi e trasferimenti parziali dal ledger canonico in ordine di sei priorità, coerenti con gli assegnamenti dei costruttori L1. Inspector provvisorio con due progressi e quantità consegnate, anche su UI2. Compatibilità con vecchi cantieri già prepagati; rimborsi parziali dei nuovi; regressione dedicata `qa/construction-priority-regression.cjs` nel Runtime integrity. CI e controllo visivo ancora da verificare; nessuna carovana materiale separata, ROADMAP M0–M5 invariata.

09/11/2026 — `feature/caserma-avamposto` (pre-merge): implementata MIL-RES-01. Riserva unica di soldati nella Caserma (arruolamento L1 a 15 oro, paga L2), pattuglie esterne e ronde che consumano 2 soldati, vedette obbligatorie perché una torre veda, allarme automatico da vedette e pattuglie, Avamposto come upgrade delle torri isolate con segnali a catena e staffetta a cavallo, fuoco di segnalazione con modello Blender della pira. Il corpo di guardia esce dal castello (resta nel Municipio). Nuova regressione e test aggiornati; STATUS, BACKLOG e DECISIONS aggiornati; ROADMAP invariata.

09/11/2026 — `docs/caserma-avamposto-spec`: specifica approvata MIL-RES-01 (Corpo di Guardia fuso nella Caserma, riserva unica di soldati L1 come valuta, pattuglie esterne e ronde con allarme automatico, vedette obbligatorie per la vista delle torri, Avamposto come upgrade delle torri isolate, fuoco di segnalazione, staffetta). Nuova decisione D-MIL-RES-261109. Solo documentazione: nessun codice, test o asset; ROADMAP invariata.

09/11/2026 — `feature/circle-military-zones-macrotowers-20261109` (pre-merge): gestione militare CIRCLE con compartimenti difensivi effettivi, stato e profondità per zona; assegnazioni arcieri per settore e per torre madre; sottotorri e sottotorri annidate aggregate in una riga, con slots Siege sommati una sola volta. Le pattuglie si assegnano/ritirano dai settori usando il roster Combat già esistente e percorsi militari locali: nessuna nuova unità creata dal trasferimento. QA dedicata e test di pannello/browser; in attesa CI prima del merge. Decisione D-MIL-CIRCLE-261109; ROADMAP invariata.


09/11/2026 — `feature/jobmanager-l2-military-garrisons-20261109` (pre-merge): palette Job Manager ripartita in L1/L2. L2 ora usa l'algoritmo con priorità/minimo/AUTO, indipendente da L1 e persistito dentro `State.economy`; supporta campi/cave/miniere e mantiene il comportamento legacy fino alla prima modifica. Centro di controllo → Militare integra sottopaletta «Pattuglie e guarnigioni» con pattuglie White Zone, archi delle torri tramite Siege e caserme `/camp`, senza forzare asset o unità simulate. Regresioni motore/pannelli e browser estese; QA JS isolata PASS, CI da verificare. Decisione D-JOBS-MIL-261109, ROADMAP invariata.


09/11/2026 — `feature/l1-jobmanager-priority-20261109` (pre-merge): Job Manager L1 reso modificabile con ordine drag-and-drop, controlli su/giù, Minimum worker e toggle AUTO/manuale. `ConquerEconomy` assegna prima i minimi (priorità) e successivamente la capacità AUTO; i job manuali rispettano il tetto e gli inattivi non vengono erroneamente offerti ai cantieri. Politiche conservate nel save dell'economia locale/cloud; legacy automatico intatto fino alla prima modifica. QA lavoro/pannelli estesa, prove isolate PASS, CI e verifica visiva ancora da effettuare. ROADMAP invariata, decisione D-L1-JOB-261109.


09/11/2026 — `docs/backlog-sync-20261109`: riconciliato il BACKLOG con le PR effettivamente merged in `main` (`e63f729`); nuova sezione in testa che prevale sulle diciture «su branch / non merge», elenco delle PR aperte, del lavoro locale non pubblicato e delle voci di catalogo ancora da confermare. STATUS aggiornato. Nessun codice, test o asset modificato; ROADMAP e DECISIONS invariate.

08/11/2026 — `feature/stonecolor` audit dipendenze: aggiunti agganci semantici del colore pietra a case/civici, pavimentazioni, ponti, rampe/scalinate, materiali di cantiere, cutaway e relative cache; corretto il riconoscimento errato Clay in House3D, mantenute alghe e muschio negli asset rocciosi, unione Canvas mura forzata a pietra; bust URL stonecolor2 e QA estesa. Nessuna geometria, economia o colore degli oggetti non minerali intenzionalmente modificato. Verifica visuale e CI finale aperte.


08/11/2026 — `feature/stonecolor`: palette cromatiche **approvate** in SVG dal product owner. Implementato registro a cinque scale di ombreggiatura, selezione seed-based per mappa, nuova scheda Profilo → Ambiente, save locale/cloud, tintura semantica di murature e componenti rocciose Canvas/World3D senza convertire Clay, legno e tetti. Aggiornate cache e versioni asset; test stonecolor nel workflow Runtime integrity. PR/Actions/QA visiva da verificare prima del merge.

08/11/2026 — branch `feature/profile-job-trade-tabs-20261108` (pre-merge): schede Job Manager e Trade accanto alle schede Profilo; viste sui dati occupazione/mercato esistenti, quote vendita e gestione carovane ancora instradate ai comandi correnti. Regressione pannelli estesa, CI/browser da verificare. Nessuna modifica a gameplay, risorse o save; ROADMAP e DECISIONS invariate.

08/11/2026 — branch `fix/dark-tree-bark-20261108` (pre-merge): 14 asset SVG con tronchi di alberi e rami di cespugli in **#2B1D16**, stessa tinta per i pini montani; conversione cespugli aggiornata, chiome e progressione autunnale inalterate. Cache-busting sprite e script, `qa/tree-bark-regression.cjs` aggiunta a Runtime integrity. CI e verifica visiva browser ancora da confermare; ROADMAP/DECISIONS invariati.

07/11/2026 — branch `autumn` (pre-merge): sostituite le chiome brune uniformi con evoluzione di 91 giorni da verde estivo a giallo, oro, arancione, rosso e marrone, asincrona per posizione/seed. Canvas invalida due cache statiche al cambio del giorno autunnale; WebGL2 riutilizza l'atlante e ricostruisce solo i vertici UV, senza nuovi SVG. Aggiunto `qa/autumn-foliage-regression.cjs` a Runtime integrity, cache-busting script, STATUS/BACKLOG/DECISIONS e feature-backlog. Parsing JS e prova logica in sessione, CI/browser da verificare. Nessun merge in `main` e ROADMAP invariata.



07/11/2026 — fix CAMP `fix/camp-bivouac-night-20261107` (pre-merge): ripristinata la visibilità delle tende durante i bivacchi notturni anche con mesh 3D vuote o parzialmente eliminate dal filtro ostacoli; modello Canvas di sicurezza per le sole unità senza tenda, con gli altri bivacchi che mantengono il 3D. Cache aggiornata per seed/livrea/numero strutture; regressione `qa/camp-regression.cjs` ampliata a render 3D normale, vuoto e misto. QA Actions da verificare; nessuna variazione alle regole Yellow/White, pattuglie o a modelli grafici.


06/11/2026 — P2.3 CI (`chore/ci-p23-stale-push-triggers-20261106`): rimossi 8 trigger push per 7 branch inesistenti da 7 workflow; invariati i trigger PR, push su main e workflow manuali. Aggiornato `qa/ci-p1-regression.cjs` come guardia anti-regressione. Nessun test/asset/branch eliminato.


06/11/2026 — `perf/assetlab-p2-incremental-20261106` (pre-merge): esteso Asset Lab con audit incrementale limitato ai file SVG/PNG indipendenti e registri 3D esplicitamente consentiti; risoluzione runtime via catalogo e controllo baseline con fallback a full per modelli spariti, file sconosciuti e mutazioni strutturali. Aggiunti full manuale/domenicale, pianificazione PR fail-safe, test `qa/asset-audit-scope-regression.cjs` e note `docs/CI.md`. Asset esistenti invariati; ROADMAP gameplay invariata.


06/11/2026 — branch `feature/l1-carter-jobs-market-20261106` (pre-merge): promosso il traffico `ConquerHaulage` da sola animazione a professione **Carrettiere L1**, con assegnazioni del JobManager, sede operativa al Piazzale, un dipendente per deposito attivo, esclusione dalle altre mansioni e soppressione della figura doppia quando conduce. Rotte reali: partenza a vuoto dal deposito, carico dal sito produttivo, consegna al deposito signorile o al Mercato per le quote private/vendute, ritorno vuoto. Visualizza anche le produzioni delle botteghe L3 tramite eventi dopo l'accredito nei loro beni; nessuna duplicazione dei ledger. Pannelli aggiornati, QA dedicata `qa/l1-carter-market-regression.cjs` nel workflow Economy flows; STATUS/BACKLOG/DECISIONS/feature-backlog allineati. ROADMAP invariata.


06/11/2026 — Integrazione #169 su main c0c720b: mantenuti H4 e funzioni attuali, fixture aggiornata, catalogo Wiki rigenerato. Audit locale Mura: 265 render, 0 errori; 32 nuove voci addossati (legno, scuderia, pietra, mattoni) riviste nei fogli e aggiunte alla baseline; 98 cambiati preesistenti non accettati. Limite conservato: perdita del muro non abbatte automaticamente l'addossato; nessuna nuova regola di crollo introdotta.

05/11/2026 — `feature/wall-buildings`: edificio addossato alle mura (sezione W1, una stanza, contro muri H2) con tetto a falda unica sotto il camminamento. Di default in legno con tetto in paglia, a scelta pietra o mattoni. Piramide: STATUS, BACKLOG; backlog Builder: BC-251105-03/10.

06/11/2026 — Integrazione #165 su main 1247cca: aggiunte dal vault autore le schede Falconiera e Orto di corte (138 voci, 153 pagine, 156 note); export gameplay rigenerato. Nuovo workflow Wiki conforme a P1: concurrency PR e setup Chromium condiviso; inventario CI 26 workflow, 6 browser job. ROADMAP e contratti editoriali invariati.

## 2026-11-05 — Pulsante CODEX / WIKI nel Profilo

Richiesta dell'utente: accesso visibile dentro Profilo. Aggiunto pulsante di apertura del lettore esistente e collegamento nel bridge; barra Profilo con wrap e versioni cache aggiornate. Regressione browser estesa a entrambe le UI, chiusura/Escape, ritorno focus e mobile. Nessuna modifica a gameplay o salvataggi; ROADMAP/DECISIONS invariate, accesso UI sul contratto Wiki esistente.

## 2026-11-05 — Wiki da contenuti Obsidian (branch feature)

Migrati titoli, alias e testi di 151 pagine in note Markdown; aggiunti indice, guida e modello. Il vault personale è l'ambiente di scrittura e la copia Git è importata con baseline/conflitti e validazione preventiva. Generato artefatto editoriale per sito e gioco, preservando costi/regole dai provider. Supportati link a sezioni, paragrafi/titoli/liste/formattazione sicura. Ampliate cinque note di contenuto; test editoriali/import e browser PASS locali. D-CODEX-03 e documentazione aggiornati, nessun merge/deploy implicito.

## 2026-11-05 — Wiki Codex navigabile (branch feature)

Aggiunti `/wiki/`, vista condivisa, contenuti editoriali con autolink di keywords verso sovracategorie e schede, ricerca e filtri con URL, backlink, dati/quote dal catalogo. Lettore modale in-game e accessi Builder/UI2; export pubblico deterministico da sorgenti e CI contro dati obsoleti. Test locali e browser PASS, screenshot desktop/mobile revisionati. D-CODEX-02 documenta i link e il ciclo di pubblicazione generato. Nessun nuovo asset, tecnologia o dato personale pubblicato.

## 2026-11-05 — CODEX normalizzato v1 (branch feature)

Aggiunti `src/codex-catalog.js` (contratto portabile, copie congelate, ID/relazioni, quote e snapshot) e `src/settlement-codex.js` (adapter read-only, 136 record) in index. Preventivi dalle funzioni del Builder e dai registri, compatibilità da predicati esistenti o esplicitamente non mappata. Nessuna modifica a salvataggi, economia, asset o tecnologie. Test Codex e regressioni Builder/economia/save/runtime PASS in locale; API verificata nel browser. Suite aggiunta a Runtime integrity. Audit #159 incorporato; documentato D-CODEX-01. Nessun merge/deploy implicito.

## 2026-11-05 — Censimento iniziale CONQUER CODEX

Branch documentale `docs/codex-catalog-audit-20261105`, base `main` `bcf3cd7`. Aggiunto `docs/CODEX-CATALOG-AUDIT.md` con registri, chiavi, proprietari e limiti delle sette famiglie; distinto Asset Lab da catalogo gameplay e stato delle PR aperte. Aggiornati STATUS/BACKLOG e indice README. Nessuna modifica runtime/asset/bilanciamento; suite gameplay e browser non eseguite. ROADMAP e DECISIONS invariate: questa fase documenta fonti e prossimi passi senza cambiare milestone né introdurre contratti runtime.

05/11/2026 — `feature/falconry`: nuova stanza Falconiera (torri in pietra W2–W3 a falde, ultimo piano) con caccia di 4 razioni al giorno e voliera Blender sul tetto montata da `ROOM_EXTERIOR` (montaggio `roof` per le stanze); nuovo valore Prestigio del castello dalle stanze di corte. Piramide: STATUS, BACKLOG, DECISIONS (D-ROOM-EXT-01 esteso alle stanze sul tetto; D-PRESTIGE-01). ROADMAP invariata: la Falconiera era già approvata nel catalogo.

06/11/2026 — `chore/ci-p1-browser-dedup-20261106` (pre-merge): introdotta concurrency per tutti i 25 workflow (cancel run superati solo PR), eliminati full suite duplicati in Main fixes/Gate/WebGPU, unificato Playwright 1.56.1/Chromium con cache in composite action, concentrato audit visivo in Asset Lab (browser condizionale ai file visivi), limitato WebGPU a modifiche renderer e lancio manuale, preservate integrità/economia/guard documentale e ampliato P0 full a world3d/castle3d. Test di regressione `qa/ci-p1-regression.cjs` e documentazione `docs/CI.md` aggiornati. ROADMAP invariata.



06/11/2026 — branch `feature/local-production-haulage-20261106` (pre-merge): introdotto `ConquerHaulage`, traffico visivo reale delle merci trattenute dall'economia locale e del legname da bonifica fino ai Piazzali magazzino. Percorsi tramite `ConquerVehicles` sulle strade terminate, scelta del deposito connesso migliore, attesa in mancanza di route, carro carico in andata e vuoto in ritorno, sincronizzato alla pausa e al calendario. Kit carro, cavalli e conducenti 2D già esistenti; nessuna nuova risorsa, inventario o modello 3D. Aggiunti pannello Piazzale, QA e workflow Economy flows. Documenti STATUS/BACKLOG/DECISIONS/feature-backlog aggiornati; ROADMAP invariata.


06/11/2026 — `chore/ci-p0-consolidation-20261106` (pre-merge): CI P0. Ritirati 11 workflow obsoleti/monouso senza cancellare test. `settlement-routing-spawn.yml` mantiene ID check ma passa da full `qa/*-regression.cjs` su qualsiasi PR a smoke veloci sulle PR isolate, full pre-merge su cambiamenti nei moduli condivisi e full domenicale/manuale. Conservati runtime integrity, economy, governance. Aggiunti `qa/ci-p0-regression.cjs` e `docs/CI.md`. ROADMAP di gioco invariata; P1 Playwright/dedup ancora aperto.


06/11/2026 — Integrazione #155: fixture CIRCLE aggiornata a torri W2 esplicite per i granai e relativo towerTier; le W1 non ammettono granai secondo la nuova regola. Nessuna variazione alle scorte o alle regole CIRCLE.

## 2026-11-05 — Latrina nelle torri W1 (branch `fix/latrine-towers`)

- Correzione dell'utente: la latrina va al piano 2 delle torri W1 in pietra, con lo sbalzo sulla faccia esterna libera; non va più nelle sezioni costruite.
- Validazione con l'utente (12/11): falda a lastra unica con gronda corta (5 cm davanti, 3 ai lati) appoggiata su timpani in pietra; panca a 3 fori dentro lo sbalzo (Blender), non più sedili nella stanza. 2.5D: lo sbalzo dietro la torre si disegna prima del corpo del castello (la torre lo copre); nel cutaway quello sul lato tagliato perde solo la facciata, scarichi e fori sotto lo sbalzo spariscono; torre madre e sottotorri si coprono solo quando una sta davvero davanti. Lab: variante «Grande quadrata L3 + sottotorre W1 latrina» (lo stage accetta `attach` per le sottotorri).
- Falda dello sbalzo rivista con l'utente (11/11): una lastra unica, il doppio di pendenza (0,24 U) e di sporgenza (12 cm davanti, 8 ai lati). Decisione dell'utente: il renderer 2.5D sarà dismesso (tranne scatter e personaggi), lavoro in un branch a parte; gli asset si verificano in 3D.

- Revisione: con una stanza assegnata la torre W1 perde la scala a chiocciola; latrina comune a 3 fori, meno sporgente, falda corretta, stanza arredata; sbalzo leggibile nel cutaway. Deroga d'audit motivata per «sagoma-conservata» sullo sbalzo crollato della torre quadrata.
- Le torri W1 ricevono una stanza per piano, ma con la scala a chiocciola accettano solo Colombaia (ultimo piano), Latrina, Prigione, Tesoro e Armeria.
- `ROOM_EXTERIOR` monta l'elemento `face` anche sulle torri; le feritoie della faccia gli lasciano il posto. Asset Lab: tre varianti di torre W1 nuove, la variante della sezione con latrina rimossa; baseline aggiornata.
- Piramide: STATUS, BACKLOG, DECISIONS (D-ROOM-EXT-01, prima applicazione). ROADMAP invariata.


05/11/2026 — `feature/roof-pitch-75` (BC-251105-08): pendenza dei tetti a 75° aggiunta al set 30/45/60° (`ROOF_PITCHES`, `ROOF_PITCH_COST[75]` = 9 legno · 3 oro · 1 pietra per tetto), opzione nella scheda «Pendenza dei tetti». Asset Lab: torri e porte a falde in pietra hanno gli stati «Tetto 30°/60°/75°» (gruppo `pendenza`, cattura con `State.policies.roofPitch` temporaneo). Nuova `qa/roof-pitch-regression.cjs` (in CI `tower-variants-regression`). Piramide: STATUS, BACKLOG, feature-backlog. ROADMAP e DECISIONS invariate: estende un contratto già esistente.

06/11/2026 — `feature/orto-di-corte` (pre-merge): BC-251105-11 deciso dall'utente come **orto di corte**. Nuovo annesso `kitchenGarden` del Municipio (3×2U, L1, max 2, su terreno aperto entro 7U, mai su lotti altrui); ogni orto completo produce 2 cibo del signore per giornata lavorativa, anche in allarme/assedio. Modello Blender `kitchenGarden` in `civic-models.js` e nell'Asset Lab (audit: 0 errori, baseline aggiornata solo per la nuova voce). Test in `civic-annex-regression` e `labor-jobs-regression`. Aggiornati STATUS/BACKLOG/DECISIONS, feature-backlog e guida annessi civili; ROADMAP invariata.


05/11/2026 — `feature/bc-scale`: BC-251105-01 scala lignea e BC-251105-02 scala lapidea ai camminamenti (upgrade del muro dall'ispettore, modelli Blender, accesso della rete wall-walk per le truppe, crollo in breccia, Asset Lab). Piramide: STATUS, BACKLOG, feature-backlog. ROADMAP e DECISIONS invariate: nuovo upgrade dentro il contratto esistente dei camminamenti.

06/11/2026 — Integrazione PR #175: riallineata a main b62d0b9 (#173/#174). Risolti conflitti preservando rampe, H4 e torre lignea. Corretto il test costiero intermittente: fixture con seedRand reale, prima assente (3 fallimenti su 20); nessuna modifica al runtime costiero.

06/11/2026 — `feature/wood-tower-h2` (BC-251105-06): nuova **torre lignea a telaio H2** nel Builder (Torri › Legno › «Telaio H2»), 1,5×1,5U, sempre coperta. Modello Blender `frameTower` (`tools/blender/build_wood_fort.py`): piano terra chiuso in tronchi, P1 con telaio controventato a vista e tamponamenti chiari, ballatoio con parapetto, tetto a padiglione e bandiera. Se è il mastio accetta l'ingresso rialzato (scala lignea/lapidea e ponte levatoio) con porta al P1. Cantiere, cutaway e Lab inclusi. Costo 55 oro / 130 legno, 6,5 giorni. Piramide: STATUS, BACKLOG, feature-backlog. ROADMAP e DECISIONS invariate: è una variante di una famiglia esistente.

06/11/2026 — `feature/tower-w2-h4` (pre-merge): BC-251105-07 valutata e approvata. La torre quadrata in pietra W2 indipendente sale fino a H4 (`towerH4Allowed`, `maxStructureLevel` 4): altezza 5,95 U più il tier, costo livello ×3,35. Pulsante «4 levels (W2)» nel menu torri, due varianti W2 H4 nell'Asset Lab, nuova `qa/tower-h4-regression.cjs`. STATUS, BACKLOG e feature-backlog aggiornati; ROADMAP e DECISIONS invariate (estensione di un limite, nessun contratto nuovo).


06/11/2026 — `feature/ramps-stairs`: BC-251105-12/13 rampe e scalinate sui dislivelli (`src/settlement-slopeways.js`), costruibili, percorribili dal pathfinding (carri e mezzi pesanti solo sulle rampe), nel Lab con audit; test `qa/slopeways-regression.cjs`. Piramide: STATUS, BACKLOG, feature-backlog. ROADMAP e DECISIONS invariate: nuova struttura dentro contratti esistenti (attraversamenti come i ponti).

05/11/2026 — `feature/founding-storage-yard-20261105` (pre-merge): aggiunto il tipo `storageYard` «Piazzale · Magazzino», 2×2U, fondazione entro 7U dal primo pozzo, espandibile a 4×4/6×6 con costi e collisioni, inventario visualizzato direttamente dal ledger unico del castello. Garantito un L1 al taglialegna con piazzale anche in presenza di saturazione cantieri; risolta la mancata crescita apparente del legname: quota trattenuta della produzione Logging Camp ora nel magazzino entro capienza, eccedenza sul mercato, anziché restare azzerata dall'obiettivo riserva 70 a fronte di stock iniziale 200. Salvataggi vecchi migrati senza stock duplicato; Canvas, World3D e tre mesh in Asset Lab (categoria Produzione); test specifici e CI Economy flows. ROADMAP invariata, DECISIONS/BACKLOG/STATUS e feature-backlog aggiornati.


05/11/2026 — `fix/forestry-l1-clearing-cost-20261105` (pre-merge): capanno del taglialegna ridotto da 25 a 5 legname (35 oro invariati); nuovo tool Terraforming «Rimuovi foresta», che crea un job L1 persistente e pagato. La rimozione del bosco e l'accredito della resa in legname nel castello avvengono solo alla fine del lavoro. Aggiunti regressione dedicata e hook CI Economy flows. ROADMAP invariata; aggiornati STATUS/BACKLOG/DECISIONS e backlog Builder. CI e merge da verificare su GitHub.


05/11/2026 — `fix/audit-sheet-grid`: i fogli provini per categoria vanno a griglia da 8 colonne. Lo sfondo neutro evita che le celle vuote sembrino un esito verde. Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: è uno strumento di QA, non cambia contratti.

## 2026-11-09 — Coperture della long house (branch `feature/longhouse-roofs`)

- BC-251105-09: la long house lignea W1/W2 ha tre manti a scelta nel pannello (scandole, paglia, zolle erbose), generati nel modello Blender, e uno sfiatatoio nel colmo da cui esce il fumo del focolare. Quattro varianti nuove nell'Asset Lab. Piramide: STATUS, BACKLOG, CHANGELOG e `feature-backlog.md`. ROADMAP e DECISIONS invariate: nessun contratto nuovo, solo un campo di variante.

05/11/2026 — `feature/double-crenel` (BC-251105-04): nuovi stili delle merlature «Merlo doppio» (merli lunghi il doppio sulle mura, sequenza 11011011) e «Doppia fila» (seconda fila di merli sul lato interno del cammino delle mura). Entrambi selezionabili nel Centro di controllo › Cantieri, presente nel Lab. Piramide: STATUS, BACKLOG, CHANGELOG, feature-backlog. ROADMAP e DECISIONS invariate: estende un contratto esistente (`State.policies.crenelStyle`).

## 2026-11-02 — Mare al 30% e Molo (branch `mare`)

- **Trabucco come unità** (`src/settlement-trebuchets.js`): pulsante *Assault · trebuchet* nel pannello Combat, si piazza fuori dalle mura e punta la fortificazione più vicina entro 28U; montaggio di 6 s (animazione del modello), poi una pietra infuocata per ciclo (6 s) con danno reale (`attackStructure` arma trebuchet, forza 0,5) e nuovo bersaglio quando il primo crolla; 4 serventi, fermo senza serventi. Test `qa/trebuchet-regression.cjs`.
- Performance assedio: `pointBlockedForPeasant` usa un indice spaziale delle strutture (celle 4U) nella fotografia degli ostacoli; stessi risultati su 20.000 punti, 17× più veloce. Il primo tick dell'assalto sul layout TEST passa da 63 s a ~0,9 s.
- Layout TEST: mura con `flip` (cammino di ronda e lato esterno corretti: torre d'assedio fuori dalle mura) e porta girata verso nord.
- Performance (layout TEST, 166 strutture, 6 navi, 163 abitanti): da ~940 ms a ~30–75 ms per frame. (1) Gli artigiani senza bottega né mercato ricalcolavano a ogni frame la strada fino al pozzo (`structureAccessPoint`, ~30 ms ciascuno): ora il punto è in cache fino al cambio di navigazione. (2) Le navi ricostruivano la mesh a ogni frame per rollio e beccheggio (~19 ms una nave grande): ora la mesh si costruisce una volta nel sistema della nave e si sposta con una trasformazione rigida (flotta da 58 a 6 ms). (3) Atlante delle figure con riquadri da 64 px (1024 posti), canvas `willReadFrequently` per la rilettura delle caselle, pre-caricamento dei marinai solo per le pose ferma e camminata.
- DEV **Carica layout**: layout di prova salvati in `layouts/<nome>.json` (stesso formato del salvataggio locale) e richiamabili dal menu DEV. Primo layout `TEST`: Portoreale, villaggio medio con castello a 4 torri in cutaway con stanze e arcieri, mura T3 pattugliate, porta con guardie, campo d'addestramento, molo militare e commerciale, 6 navi, pattuglie di picchieri.
- Personaggi con profondità in WebGL: contadini, lavoratori con attrezzo, carpentieri e marinai passano dal meccanismo dei soldati (carta con test di profondità). Ogni posa si dipinge una volta in un atlante 2048 (riquadri 96 px, 441 posti, sfratto dei meno usati), le animazioni sono divise in 8 fasi, la direzione è la stessa carta ribaltata, alla GPU va solo la casella nuova. Le pose degli equipaggi si preparano nei tempi morti. Ora uno scafo, una vela o un molo davanti nascondono il personaggio.
- Banchina perpendicolare alla riva: pontili su entrambi i lati, approdo ridotto a 0,3U sulla banchina; test del molo esteso.
- Magnete delle mura sui lati della banchina: muro dritto all'esterno, addossato alla faccia, alla quota della banchina su zoccolo.
- Gabbiani (`src/settlement-gulls.js`, sprite 2D, solo grafica): stormi che girano sopra costa, moli e acqua vicina, con battiti d'ala, planate e ombra; altri posati su scogli, spiagge e teste dei moli. Di notte non volano, con la tempesta sono la metà.
- Onde (`ConquerCoast.drawWaves`, solo grafica, tempo reale, entrambi i renderer): creste di schiuma a tratti che salgono sulla spiaggia e si ritirano, spruzzi sugli scogli, riflessi in mare aperto. Il meteo cambia la forza (calma 0,6, vento 1, tempesta 1,6); di notte restano deboli riflessi.
- Moli commerciali e militari: un selettore nel pannello del molo (Commerciale di default). Le navi militari del giocatore attraccano solo ai moli militari; mercantili, convogli e pescatori solo ai commerciali e alle banchine. Nuovo pulsante **Attracca** nei comandi: le navi selezionate vanno all'attracco militare libero più vicino.
- Le bandiere delle navi sventolano tutte dalla stessa parte, sottovento: un vento per mappa (`ConquerShips.windHeading`, dal seme), e la rotta della nave non le fa più girare.
- Comandi unità per le navi militari del giocatore (`settlement-fleet.js`, agganciati agli ordini di `settlement-combat.js`). Si selezionano con un clic o un riquadro (Shift per aggiungere) e un riquadro giallo le evidenzia. Clic sul mare: la nave salpa lungo la rotta e resta all'ancora lì; più navi si mettono in fila. Clic su una nave straniera: la nave le si avvicina e a 16U parte la battaglia navale. Clic su un molo: la nave va a ormeggiare a un attracco libero. Le navi all'ancora vengono salvate nel punto in cui si trovano.
- Fix: il pagliolo delle barche aperte (barca da pesca, barca da carico, barchetta) era sotto o vicino alla linea di galleggiamento e il mare si vedeva dentro lo scafo, soprattutto con il rollio. Ora sta circa 0,35 m sopra l'acqua (`floor` in `build_ships.py`); un test controlla che ogni nave resti asciutta col rollio massimo.
- Navigazione in mare (`src/settlement-sea-nav.js`): griglia di 1U sul mare che esclude terra, scogli, banchine, moli e scali, con lo spazio libero di ogni cella per la larghezza dello scafo. Rotte A* lisciate; le navi si muovono a velocità reale e girano gradualmente; chi sta dietro aspetta se il suo scafo sta per toccare un'altra nave, con un limite di attesa. Pescatori e navi mercantili dei convogli seguono queste rotte. Tutte le navi hanno rollio e beccheggio (più le barche piccole e in navigazione).
- Pescatori: metà delle famiglie usa la barchetta a remi (remi separati in Blender che vogano) e metà la barca a vela; sul punto di pesca la rete (`castNet`, kit Blender pesca) viene calata, lasciata e salpata a ciclo; i punti di pesca stanno a 10U l'uno dall'altro.
- Cantiere navale: i carpentieri si vedono al lavoro lungo lo scafo sullo scalo (martello e ascia, animazioni dei cantieri edili), di giorno nei giorni feriali, tanti quanti l'economia ne assegna allo scalo.
- Costa (`src/settlement-coast.js`): spiaggia nelle insenature, costruibile; scogli sui promontori (vertici della costa che sporgono più di 1,2U verso il mare rispetto ai vicini). Gli scogli formano una fascia di 2,6U a terra e 1,2U in mare che le unità non attraversano e dove strade ed edifici non si possono costruire, tranne la banchina. Il terreno è dipinto a sabbia o pietra; scogli, secche, barche tirate a secco e legni portati dal mare vengono dal kit Blender waterside (`waterside-models.js`).
- Navi mercantili come carovane: nuovi mezzi `shipSmall` (300 punti = 3 carri) e `shipLarge` (900 = 9 carri) in `settlement-commerce.js`. I convogli del Mastio possono partire via mare se c'è un molo o una banchina, scegliendo un'uscita via mare; in mare il viaggio è più veloce (40U/giorno). Le navi (`src/settlement-sea-convoys.js`) si vedono lasciare il porto all'andata e rientrare al ritorno.
- DEV: nel pannello di un molo selezionato, `Fai arrivare qui` ormeggia a quel molo una nave del tipo e della bandiera scelti (da rimuovere poi).
- Cantiere navale (`src/settlement-shipyard.js`, molo con `yard:1|2`): si aggancia alla costa dal menu Porto. L1 ha lo scalo di 7U in mare e 5U a terra e costruisce barca, carico e caravella; L2 ha 10U in mare, 12U di piazzale e una gru a ruota, e costruisce anche cocca e nave latina. Si ordina una nave alla volta dal pannello (tipo e bandiera, costo pagato subito); fino a 3 carpentieri L1 lavorano nei giorni feriali e lo scafo cresce in fasi (ossatura, fasciame, ponte e castelli, alberi). Poi c'è il varo lungo lo scalo e la nave entra nella flotta. Kit Blender `tools/blender/build_shipyard.py` → `src/assets/shipyard-models.js` (scalo L1/L2, tettoia, ossatura), nell'Asset Lab sotto Produzione/Cantiere navale.
- La flotta si salva con il villaggio (`State.village.fleet`: tipo, bandiera, livrea, attracco) e si ricarica; le barche dei pescatori seguono le loro famiglie.
- Pescatori (`src/settlement-fishers.js`): le case L1 entro 14U da un molo o da una banchina diventano famiglie di pescatori, una per attracco libero, le più vicine prima. Ognuna ha una barca da pesca ormeggiata, che esce all'alba nei giorni feriali verso una zona di pesca al largo e rientra nel pomeriggio; il pescato vale 1,2 di cibo privato per pescatore per giorno lavorativo. Sul lotto ci sono rete stesa, rastrelliera del pesce e ceste (Blender `tools/blender/build_fishing.py` → `src/assets/fishing-models.js`, nell'Asset Lab sotto Produzione/Pescatori).
- Rotte commerciali col mare: niente strada principale né cartello sul lato mare; 3 uscite via mare (centro del lato mare e moncherini di mare dei due lati adiacenti) in `State.village.seaEntries` e in `ConquerConvoys.availableExits()` con `mode:'sea'`. Le uscite stradali non finiscono più sui moncherini di mare.
- Livrea casuale delle navi: ogni nave alla creazione prende a caso pittura dello scafo (fascia e pannelli, 7 colori) e tono del fasciame (5), passabili come `livery` a `ConquerFleet.spawn`.
- Attracchi lungo la banchina (ogni 5U, disattivati entro 4U da un pontile, sotto le mura, vicino alle torri); la flotta li usa dopo i pontili con controllo dello scafo.
- Regola: i muri di banchina mostrano sempre l'esterno all'acqua (flip forzato, anche sulle partite salvate; inversione manuale rifiutata).
- Angoli delle banchine chiusi (prolungamento alle estremità collegate, muri d'angolo sovrapposti); banchine, mura, torri e pontili da banchina possono proseguire oltre la white zone se partono da dentro.
- Torri sulla banchina (lati e vertici, porta verso la banchina, quota della banchina su zoccolo); magnete tra banchine (estremità e facce); texture a blocchi di pietra con giunti e lastricato.
- Navi nel WebGL (mesh dinamiche); pontili da banchina a ≥4U dalla riva e ≥5U tra loro; gru, paranchi e merci sulla banchina.

- Equipaggio militare (arcieri sui castelli, armigeri sul ponte) e battaglia navale dimostrativa: avvicinamento, frecce anche incendiarie, passerella e abbordaggio, incendio e affondamento (`settlement-naval-battle.js`, `qa/naval-battle-regression.cjs`). `settlement-fire.js` esporta `flame`/`smoke`.

- Porto: moli L4/L12, piazzamento solo costa + whitezone; banchina in pietra a due clic con moli agganciati; navi di test nel menu DEV (ormeggio con vele alzate, alla fonda, ordini alle vele). Toppe araldiche 16×10 e bandiere 10×6 per contenere il costo di disegno.

- Mare: copertura massima dal 20% al 30%, la costa arriva nella whitezone per permettere i porti.
- Nuovo Molo (`settlement-pier.js`): legno su pali, 8U sul mare, merci sulle tavole, due attracchi sinistra/destra; agganciato a menu, anteprima, validazione, costi, render 2D/WebGL e inspector.
- Cinque navi modellate in Blender (`build_ships.py`): barca, barca da carico, caravella (piccole); cocca, nave latina (grandi). Registrate nell'Asset Lab, regressione `qa/ships-regression.cjs`. Vele alzate per ogni nave e animazione di alzata/ammainata (morph tra i due stati Blender), con anteprima animata nel Lab. Araldica navale: bandiere e armi sulle vele per navi del giocatore e di regni stranieri, solo bandiera per le mercantili; partizioni araldiche spostate in `heraldry-shapes.js` (condivise con l'editor). Equipaggi civili: marinai che camminano sul ponte e gabbieri che salgono sugli alberi per manovrare le vele (`settlement-ship-crew.js`, dati da Blender, `qa/ship-crew-regression.cjs`). Cantiere del molo: materiali solo sull'approdo, nessun oggetto di cantiere in acqua, materiali in legno.
- Nuova regressione `qa/pier-regression.cjs` e workflow `sea-regression.yml`. ROADMAP e DECISIONS invariati (nessun nuovo contratto oltre la struttura `pier`).
## 2026-11-05 — Pendenza dei tetti di torri e porte (branch `feat/roof-pitch`)

- Nuova scelta globale `State.policies.roofPitch` (30°, 45° default, 60°; persistita locale e cloud) per tutti i tetti a falde in pietra di torri (piramide, due falde, padiglione, rotonde, a D) e porte (grande e piccola). La salita è `tan(pendenza) × semiluce` (raggio sulle rotonde, lato corto sulle quadrate); il piano in legno della porta piccola mantiene il suo colmo fisso.
- Cambio a pagamento dal Centro di controllo › Cantieri, scheda «Pendenza dei tetti»: costo per tetto (`ROOF_PITCH_COST`: 3 legno / 4 legno + 1 oro / 6 legno + 2 oro), cantieri esclusi; le nuove costruzioni seguono la pendenza. Comandi `ConquerGame.commands.roofPitchQuote/setRoofPitch`.
- Correzione cache: la firma del bitmap del corpo castello e quella degli sprite struttura includono ora stile delle merlature e pendenza, così il cambio si vede senza ricaricare.
- QA: Lab con le tre pendenze su torre quadrata, rotonda, due falde, porta grande e piccola; regressioni Node PASS tranne `asset-catalog-regression`, che fallisce identica su main. Asset audit 1081 render, 0 falliti, baseline aggiornata. CI non ancora eseguita.

## 2026-11-05 — Camino laterale delle case L1 (branch `fix/l1-chimney`)

- Le casette L1 hanno un solo camino, in pietra, addossato a una testata, da terra oltre la paglia (prima due camini sul colmo sulle casette da 2 U). La finestra della testata lascia il posto al camino. Nuovo pezzo `chimneySide` nel kit Blender e nel Lab.
- Piramide: STATUS, BACKLOG. DECISIONS e ROADMAP invariate (correzione visiva dentro D-057).

## 2026-11-04 — Long house in legno W1 / W2 (branch `feature/wood-longhouse`)

- Nuova long house lignea: una sezione costruita (`built`) con `material:'wood'`, larga come la W1 (1U) o la W2 (2U), solo piano terra (P0) con le stesse stanze della sezione in pietra al piano terra.
- Modello Blender in `tools/blender/build_wood_fort.py` (campata da 1U ripetuta lungo a→b, testata con porta e testata cieca, tetto a scandole, assi incrociate sui frontoni) → `src/assets/wood-fort-models.js`; i modelli lignei esistenti sono rigenerati identici.
- Asset Lab: 4 varianti nella famiglia Mura e 7 voci nel catalogo strutture; baseline dell'audit estesa con i 32 render nuovi.
- Cutaway corretto: in World 3D ora si apre dal comando, nel 2.5D la stanza non passa più dai compositi del castello in pietra, e il tetto si toglie tutto.
- Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: nuova variante di un tipo esistente, non cambia milestone né contratti.
04/11/2026 — `fix/prepare-architecture-textures`: ridotte le texture architettoniche al formato già usato dal renderer e rimossa la preparazione Canvas all’avvio.

04/11/2026 — `fix/remove-fossil-industry-svg`: rimossi 50 SVG obsoleti di cava e campo taglialegna. Manifest, baseline e regressione del Lab aggiornati alle anteprime 3D.

## 2026-11-03 — Mastio W4 · 3U, più stanze per piano (branch `feature/keep-w4`)

- Nuovo tier W4 (3×3U) per il mastio: piante per piano con 1–4 stanze, tramezzi e porte nel cutaway, stanze assegnate per piano. Lab: 5 righe nella galleria fortificazioni e 16 voci nel catalogo.
- Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: è un prototipo da provare, non cambia milestone né contratti.


## 2026-11-03 — Portico delle sezioni W1 (branch `feature/built-portico`)

- Porticato W1 corretto: stessa geometria in 2.5D, World 3D e cutaway, archi sotto il piano sopraelevato, portico visibile nel cutaway 3D.
- In World 3D il portico W1 è una loggia vera: piano terra arretrato, pilastri e archi, piano rialzato sopra (anche nel cutaway).
- Sotto il portico solo stalle, officina degli armaioli, magazzino e corpo di guardia.
- Il portico ha una stanza arredata per campata, sempre visibile in 3D, e un camminamento lungo i pilastri percorso dalle figure.
- Nuova `qa/built-portico-regression.cjs`; variante «Sezione porticata L2» nel Lab e in baseline.
- Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: correzione di resa e regola sulle stanze, non cambia milestone né contratti.
## 2026-11-04 — Campana d'allarme (branch `feature/alarm-bell`)

- L'allarme del villaggio si propaga dalle campane (chiesa, Municipio, torri T1–T2 a falde con l'upgrade `bell`): raggio d'ascolto, catena di campane, passaparola oltre i raggi. Le case lontane lo sentono più tardi.
- Campanile Blender sul tetto, montato con `ROOM_EXTERIOR`, esteso agli upgrade di struttura e al montaggio `roof`. Il tetto è esclusivo con Colombaia e Falconiera.
- Asset Lab: 6 varianti di torre e il modello; baseline dell'audit aggiornata. Nuova `qa/alarm-bell-regression.cjs`.
- Piramide: STATUS, BACKLOG, DECISIONS (estensione di D-ROOM-EXT-01). ROADMAP invariata: la Campana era già approvata nel catalogo delle stanze.

## 2026-11-04 — Scuderia militare (branch `feature/military-stables`)

- `stables` nelle sezioni costruite W1: 5 cavalli per U, poste in fila nel cutaway. Le sale larghe W2 non ammettono più la scuderia. Una stalla catturata perde i cavalli; senza cibo si macellano quelli di riserva. Le risposte ai messaggeri ripartono a cavallo, 1,5× più veloci.
- Nuova `qa/military-stables-regression.cjs`; una variante nel Lab con la sua baseline.
- Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: è l'estensione di una stanza esistente nella direzione già decisa, senza nuovi contratti.

## 2026-11-04 — Cisterna (branch `feature/cistern`)

- Nuova stanza Cisterna al piano terra delle torri in pietra W2–W3: sempre piena, disseta 60 persone (120 nelle torri grandi) quando i nemici tagliano fuori i pozzi; altrimenti cresce la sete (`thirstDays`). La catena dei secchi attinge alla porta della torre.
- Arredo cutaway (vasca, botola con argano, secchi) da due nuovi pezzi Blender; due righe nella galleria dell'Asset Lab; baseline dell'audit aggiornata.
- Nuova `qa/cistern-regression.cjs`; estese `qa/cutaway-furniture-regression.cjs` e `qa/multi-wells-regression.cjs`.
- Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: è una stanza della direzione già decisa (stanze e annessi al posto di edifici nuovi), senza nuovi contratti.

## 2026-11-04 — Colombaia nelle torri a falde (branch `feature/colombaia`)

- Nuova stanza `dovecote` (Colombaia): ultimo piano di torri in pietra T2/T3 L2–L3 con tetto a falde. Lettere per colombo viaggiatore 4× più veloci verso la torre-colombaia, risposta immediata senza corriere di ritorno.
- Lanterna Blender sull'apice del tetto (3D e 2.5D), parete dei nidi e posatoio nel cutaway, registri lanterna e arredi nell'Asset Lab, tre varianti di galleria; baseline dell'audit aggiornata.
- Nuova `qa/dovecote-regression.cjs` nel workflow delle varianti di torre.
- Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: la Colombaia era già approvata come idea nel catalogo delle stanze e torri; la regola «una sola funzione sotto il tetto» è annotata in STATUS.

## 2026-11-04 — Infermeria nelle sezioni costruite (branch `feature/infirmary`)

- Nuova stanza Infermeria, solo nelle sezioni costruite (piano terra e primo piano della W1, sala larga W2).
  - Ogni giorno, con il personale pagato, ricovera i caduti nella zona gialla (60% di sopravvivenza, ritorno dopo 3 giorni a metà vita) e cura i feriti.
  - I letti liberi danno +1 di felicità settimanale a L1 e L2.
- Nuovi arredi Blender: letto d'infermeria (testiera al muro, letti perpendicolari, 6 per stanza normale e 12 per la grande) e scaffale delle erbe. Gli arredi del cutaway entrano nell'Asset Lab, che ora ha anche due varianti di infermeria nel palco del motore.
- Nuova `qa/infirmary-regression.cjs`; `cutaway-furniture-regression.cjs` copre il nuovo ruolo.
- Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: la stanza segue la direzione già concordata (ampliare gli edifici con stanze, con effetti reali sulla simulazione) e non cambia contratti.

## 2026-11-04 — Elementi esterni delle stanze e Latrina (branch `feature/room-exterior-latrine`)

- Nuovo contratto `ROOM_EXTERIOR`: una stanza può aggiungere un elemento all'esterno dell'edificio, disegnato da tutti i renderer con un'unica geometria e incluso nel crollo.
- Prima applicazione: la latrina (garderobe) a sbalzo su mensole al piano 2 delle sezioni W1, con lo scarico verso terra. Effetto in gioco: igiene della guarnigione, con fino al 10% degli arcieri malati quando mancano latrine per una guarnigione grande. La latrina è rompibile dall'artiglieria e si può ricostruire.
- Nuovi `src/settlement-room-exterior.js`, `tools/blender/build_garderobe.py`, `src/assets/garderobe-models.js`, il pezzo d'arredo `latrineSeat` e `qa/room-exterior-latrine-regression.cjs`. Nel Lab: la variante e il modello.
- Piramide: STATUS, BACKLOG, DECISIONS (D-ROOM-EXT-01). ROADMAP invariata: la latrina era già approvata nel catalogo delle stanze, quindi non cambia milestone.
- CI: il modello della garderobe è nel Lab sotto «Edifici», come il kit case, perché «Fortificazioni» contiene solo mesh del motore. Il job browser di `main-fixes-regression.yml` è fissato su `ubuntu-24.04` come gli altri job browser: Playwright 1.56 non ha Chromium per `ubuntu-latest` (26.04).

## 2026-11-03 — Tribunale in seduta (branch `feature/crime-tribunal-scene`, su `feature/crime-buildings`)

- **Scena:** quando il Municipio selezionato mostra il piano del tribunale, nei giorni feriali dalle 9 alle 17 e senza allarme, la sala si riempie di persone.
  - **Chi:** giudici in toga e berretto rossi (quello che presiede alza la mano), cancelliere che scrive, prigioniero a mani legate tra due guardie, pubblico sulle panche.
  - **Come:** nuovo modulo `src/settlement-court-people.js`; i posti vengono da `ConquerCivic3D.roomSlots`, che condivide il layout con l'arredo.
- **Prigioni occupate:** al piano terra, da 1 a 5 detenuti per cella (alle sbarre o seduti sulla paglia, sbarre ridisegnate davanti) e carceriere al tavolo nel Municipio; lo stesso nelle prigioni del castello. A ogni ora.
- **Gogna, forca e patibolo in uso:** gogna occupata (lun–sab, 8–17) con capannello che schernisce; «giorno di giustizia» (venerdì 10–12) con boia incappucciato sul palco, magistrato che legge sul patibolo, guardie alla scala e folla. Scene sobrie, senza condannato sul palco né esecuzione.
- **Costumi di ruolo:** catalogo separato `ConquerWardrobe.ROLE_PIECES` (giudice, cancelliere, prigioniero, boia), mai assegnato per stagione. Nel Lab sotto *Costumi di ruolo*.
- **Prove:** nuova `qa/court-people-regression.cjs`, anche nel workflow CRIME. Specifica in [crime.md](../crime.md).
- **Piramide:** STATUS, BACKLOG (C-04 avviato). ROADMAP e DECISIONS invariate: è la prima scena visiva di C-04 e non cambia contratti.

## 2026-11-03 — Edifici e stanze di CRIME nel Builder (branch `feature/crime-buildings`)

- **Municipio:** una stanza per piano (tante quante i livelli) con consiglio, tribunale (L2+), corpo di guardia e prigione, arredate sull'intero piano e viste un piano per volta col cutaway per piani (unito da `feature/cutaway-floors`).
- **Capienze:** detenuti (5 per cella) e sentinelle in `ConquerSiege.capacity()`; prigioni solo al piano terra (P0), nel castello e nel Municipio.
- **Ospizio:** annesso della Chiesa L2, casa lunga a due piani (4,5 × 2,4 U) nello stile delle case con ballatoio al P1.
- **Gogna, forca e patibolo:** tre strutture di piazza collocabili, con modelli Blender, nel Lab e nel Builder; in `/crime/` il patibolo è separato dalla forca.
- **Prove:** nuova regressione `qa/crime-buildings-regression.cjs`, anche in CI. Specifica in [crime.md](../crime.md).
- **Piramide:** STATUS, BACKLOG (C-02 e C-03 su branch), DECISIONS (tribunale nel Municipio). ROADMAP invariata.

## 2026-11-04 — Case L4 in 3D con il kit Blender (branch `feature/houses-blender-l4`)

- Le case L4 in World 3D usano il kit: torrette d'angolo tonde e quadrate (muri in pietra e graticcio, finestre del kit, tetto conico o a piramide con pinnacolo, nuovi pezzi Blender) e abbaini con finestra del kit. Kit a 11 pezzi; 2 voci nuove nel Lab.
- Piramide: STATUS, BACKLOG. DECISIONS invariata (applica D-057: pilota L3, poi gli altri livelli); ROADMAP invariata.

## 2026-11-03 — Case L1 e L2 in 3D con il kit Blender (branch `feature/houses-blender-l1`)

- Anche le case L2 in World 3D usano il kit (gli stessi pezzi delle L3, su un corpo solo, come nel disegno procedurale).
- Tetti corretti: le falde del kit mostravano il sottotetto bruno sopra l'ardesia e la paglia (falde avvolte al contrario nel builder Blender); ora ardesia grigia su L2/L3 e paglia sulle L1. Verificata l'argilla: mattoni, coppi e dettagli del kit coerenti, senza pietra o ardesia grigie.

- Le casette L1 in World 3D sono costruite col kit: tetto di paglia, finestre rustiche con anta, porta a tavole, telaio di pali e travi, comignoli. Kit a 9 pezzi; corrette le chiavi della baseline dell'audit per il kit (prima non venivano mai riconosciute).
- Piramide: STATUS, BACKLOG. DECISIONS invariata (applica D-057: pilota L3, poi gli altri livelli); ROADMAP invariata.
## 2026-11-03 — Cucine solo nelle sezioni costruite (branch `feature/kitchen-built-only`)

- La cucina si assegna solo al piano terra delle sezioni costruite (W1 sezione, W2 sala larga), non più in torri o porte; i salvataggi esistenti perdono le cucine fuori regola al caricamento.
- Nuova `qa/kitchen-rooms-regression.cjs`.
- Piramide: STATUS, BACKLOG. ROADMAP e DECISIONS invariate: è una regola di gioco sulle stanze, non cambia milestone né contratti.

## 2026-11-02 — Case L3 in 3D con kit Blender, pilota (branch `feature/houses-blender`)

- Le case L3 in World 3D sono costruite con un kit Blender (finestre, porta, tetto a 60°, comignolo, travi dello sporto) montato sulle piante procedurali del gioco: graticcio e finestre su tutti i lati. Il fallback 2.5D resta invariato.
- Nuovi `tools/blender/build_houses.py`, `src/assets/house-models.js`, `src/settlement-house3d.js`, `qa/house3d-regression.cjs`; 6 voci nel Lab.
- Piramide: STATUS, BACKLOG, DECISIONS (D-057). ROADMAP invariata: è una scelta di resa grafica delle case, non cambia milestone né la priorità P1 economia.
## 2026-11-03 — Combat: chiuso il refactor del renderer

- Recuperato il residuo della branch combat a partire dal runtime main f603d514: presentazione tattica separata, nessuna regressione al prototipo vecchio. Disegno di frecce/pietre/lampi spostato fuori dalle regole.
- Aggiornati Builder, /camp e harness di test; aggiunti test del confine stato/disegno, CI e documentazione del contratto. 118 suite PASS, trace equivalenti in cinque scenari e pixel browser identici prima/dopo. Lab: 784 render e zero fail; avvisi/drift registrati separatamente.
- Cleanup combat previsto solo dopo promozione del commit verificato. Nessuna nuova PR. Roadmap di prodotto invariata; contratto tecnico registrato in DECISIONS.

## 2026-11-03 — Cutaway per piani (branch `feature/cutaway-floors`)

- Lo spaccato mostra un piano per volta: ▲ ▼ sopra l'edificio selezionato e nell'ispettore (nuovo e vecchio) tolgono o rimettono i piani superiori. Un solo comando, `StructureCommands.stepCutawayFloor`, e un campo `s.cutawayFloor`.
- **Castello** (torri, porte, sezioni costruite): per default tutti i piani come prima. Scendendo, muri, finestre, solai, arredi, scale a pioli e occupanti si fermano al soffitto del piano in vista; la sottotorre segue la madre. Sia in 2.5D sia in WebGL.
- **Edifici civici:** per default il piano terra come prima. Il Municipio apre anche i piani superiori del suo modello (L1–L2: 2 piani, L3: 3), con pavimento di tavole, pareti di fondo tagliate al soffitto e torre a moncone. Gli altri edifici civici hanno un solo piano finché non hanno interni ai piani alti.
- **Prove:** nuova `qa/cutaway-floors-regression.cjs` con workflow dedicato.
- **Piramide:** STATUS, BACKLOG, DECISIONS (D-CUT-01). ROADMAP invariata.

## 2026-11-03 — Hardening e skeleton CANS, senza ripristino del vecchio combat

- **Browser locale PASS:** avvio con WebGL senza errori, diagnostica locale senza fetch, CANS assente dal bootstrap e caricato solo su richiesta con prenotazione esclusiva funzionante. 107 controlli di sintassi PASS.
- Recuperati da audit-hardening soltanto i residui mancanti: API telemetria disattivata e rimozione dell'invio pubblico diretto; mantenute diagnostica locale e implementazione salvataggi attuale #93. Nuovi test comportamentali e workflow Runtime integrity.
- Conservato lo skeleton CANS opt-in con specifica, 11 regressioni e workflow anche per main; nessun adapter o cittadino reale dichiarato completo.
- Combat conserva un residuo utile: separazione del renderer overlay da riconciliare sul runtime attuale; nessun rollback di capitano, battaglie, animazioni o pattuglie. Branch conservata.
- QA locale: 5 runtime test e 116 suite di regressione verificate; guard statico Lab allineato alla telemetria sempre locale. Prevista pulizia di cans/audit-hardening solo dopo promozione verificata. ROADMAP e DECISIONS invariate nei contratti; dettaglio in STATUS.


## 2026-11-03 — Consolidamento assedio, events e messaggeri senza 3D

- Confrontati i tre branch selezionati con main 49831855: nessun residuo utile da integrare; assedio coperto da #61, eventi da #78/#110, cavalieri/messaggeri 2D da #96 e convogli da #105.
- 18/18 regressioni pertinenti superate. Il codice 3D del vecchio branch cavalieri resta escluso (D-046); nessuna regressione al vecchio inventario o al vecchio modello danni.
- Workflow di pulizia limitato ai tre commit verificati, con protezione dei ref aggiornati e delle PR aperte. Nessuna nuova PR o modifica al runtime.


## 2026-11-02 — Ballatoi di torri e porte (branch `feature/tower-hoardings`)

- Ballatoio di legno come aggiunta temporanea (Montato / Smontato) sulle torri in pietra (quadrata, rotonda, a D) e sulle porte in pietra grande e piccola, merlate o a falde: il tetto resta quello costruito, sotto le falde il ballatoio pende sotto la gronda. Sulle porte solo sul fronte esterno; sulle torri si interrompe contro porte e torri attaccate più alte. Nuova regola D-GATE-01: le torri agganciate a una porta hanno ingresso e lato interno sempre sul retro della porta. Modello Blender (`tools/blender/build_hoarding.py`) ripetuto lungo il profilo; brucia, esclude le macchine in cima alla torre. Stato e prove in [STATUS](STATUS.md). ROADMAP invariata; DECISIONS: aggiunta D-GATE-01; nuova variante `hoarding` dei tipi `tower` e `gate`, nessun tipo nuovo.
## 2026-11-02 — Fronte bottega e insegna a bandiera, fase 2 (branch `feature/l3-workshop-cutaway`)

- Le case L3 con bottega mostrano su strada una vetrina a ante (banco e tettoia di giorno, ante chiuse la notte e la domenica) e un'insegna a bandiera di ferro accanto alla porta, con l'emblema del mestiere; la finestra del pianterreno dietro la vetrina sparisce.
- Asset Lab: stato «Bottega chiusa»; corretti nello stage la cache urbana non invalidata (catture delle case senza travi e finestre) e la maschera che ritagliava le travi scure. Baseline delle 21 voci «Botteghe L3» rifatta. Nessuna regressione nel rendering del gioco: verificato sul fotogramma senza maschera.
- Piramide: STATUS, BACKLOG (insegne e merci in facciata in fase 2 su branch). DECISIONS e ROADMAP invariate: è il completamento visivo già previsto da D-053/D-059.


## 2026-11-02 — Cutaway delle botteghe L3, fase 1 (branch `feature/l3-workshop-cutaway`)

- La casa L3 selezionata con una bottega mostra il pianterreno in sezione, arredato per mestiere, con il banco su strada e l'artigiano al lavoro durante l'orario di bottega. Modulo `src/settlement-shop-cutaway.js`; agganci in 2.5D, WebGL, facciate, fumo, occlusione delle figure e passaggio della popolazione.
- Asset Lab: 7 voci «Botteghe L3» (stati «Nel gioco» e «Cutaway»), 14 voci aggiunte alla baseline dopo la revisione del foglio provini; i 140 «cambiati» delle fortificazioni (deriva di luce, tutti più chiari) non sono stati riscritti. Nuova regressione `qa/shop-cutaway-regression.cjs`.
- Piramide: STATUS, BACKLOG (chiusa in fase 1 la voce «cutaway delle botteghe e persone all'interno»), DECISIONS (D-059). ROADMAP invariata: è un completamento visivo di #101, non cambia milestone né priorità P1 economia.

## 2026-11-03 — Le case bruciate crollano (branch `fix/house-fire-collapse`)

- Un incendio lasciato bruciare fino in fondo abbatte case (di ogni livello), locande e mercati, con macerie e braci; prima le case L3/L4 restavano in piedi al 2% di integrità. Regressione dell'incendio estesa.
- Piramide: STATUS, BACKLOG, DECISIONS (D-058, scelta dell'utente). ROADMAP invariata.
## 2026-11-03 — Priorità P0 e riconciliazione circle

- CI CIRCLE estesa a main e alle dipendenze core/stanze/ingresso mastio; fixture VM portabili anche con checkout CRLF Windows.
- Ordine richiesto dall'utente: P0 bridge/circle/jobmanager/knights, P2 messages, P3 pertinenza delle altre branch senza PR.
- Recupero dei soli residui di circle sulla main d8c89556: conflitto script risolto preservando economia/convogli, integrazione mastio rialzato e reset al cambio salvataggio. Nessuna reintegrazione di bridge, JobManager parallelo o cavalieri 3D.
- QA locale: 67 test circle e 113 suite di regressione superati; founding richiede esecuzione isolata dopo fallimento temporale sotto carico. Stato pubblicazione/merge da risolvere tramite SHA Git remoto.

## 2026-11-03 — Economia: regressioni delle tappe 2–5 in CI (PR #109)

- `economy-flows-regression.yml` esegue anche routine, commercio, botteghe L3, convogli, cartelli, diplomazia e veicoli. Corretti in STATUS e BACKLOG gli stati delle tappe 4 (#105) e 5 (#108), già mergiate.

## 2026-10-30 — Stili di merlatura del feudo · branch `feat/crenel-styles`

- Nuova scelta globale in `State.policies.crenelStyle` (persistita locale e cloud): **piatta** (default), **doppia falda** (colmo lungo il muro), **coda di rondine** (corna a V e feritoia sul lato visibile). Vale per tutti i merli in pietra di torri, porte e mura; le nuove costruzioni seguono lo stile scelto.
- Cambio a pagamento dal Centro di controllo › Cantieri, scheda «Stile delle merlature»: costo per merlo dello stile di arrivo (`CRENEL_STYLE_COST`: 1 pietra / 2 pietra + 1 oro / 3 pietra + 2 oro), argilla al posto della pietra sulle strutture in mattone, cantieri esclusi. Comandi `ConquerGame.commands.crenelQuote/setCrenelStyle`.
- Geometria: corona dei merli in `merlonStyleParts`, disegnata identica dal renderer 2.5D e da `settlement-castle3d.js`. Merli più sottili nello spessore del muro (`MERLON_DEPTH_SCALE` 0,72, parapetti allineati) e merlo d'angolo a L su torri quadrate e porte, con pilastro condiviso per le rondini e testata a padiglione per la falda.
- QA: verifica visiva nel Lab dei tre stili su torre quadrata, rotonda, caditoie e porta; `node qa/asset-audit.mjs` 487 render, 0 falliti, avvisi invariati (cantiere progressivo, schemi illustrativi); baseline aggiornata per il nuovo merlo di default. CI non ancora eseguita.
## 2026-10-30 — Municipio e gilda sulle piazze dei pozzi (branch `feature/townhall-guild`)

- Nuovi edifici civici L1–L3 legati ai pozzi: municipio con torre civica centrale, campana e meridiana (orologio al L3), gilda; modelli Blender, cutaway, cantiere e crollo. I modelli civici ora rispettano mattoni/argilla. Stato e prove in [STATUS](STATUS.md); ROADMAP e DECISIONS invariate (estende D-056 senza cambiarne il contratto).
## 2026-10-30 — Più pozzi per villaggio (branch `feature/multi-wells`)

- Dopo la fondazione si possono costruire altri pozzi: ognuno è un centro di espansione (zone, case, campi, antincendio) collegato al primo pozzo con una strada principale, senza nuove strade maestre. Il centro villaggio si designa dall'ispettore come il mastio; i pozzi non centro hanno un nome di quartiere mostrato sulla mappa. Stato e prove in [STATUS](STATUS.md). D-056 in DECISIONS; ROADMAP invariata.

## 2026-11-02 — Moduli isolati economia urbana autonoma integrati

- Recuperato lo scheletro `feature/autonomous-urban-economy`: quattro file `src/economy/` su `main`, senza attivare il runtime. Aggiornati STATUS e BACKLOG con limiti e dipendenze; ROADMAP e DECISIONS invariate.

## 2026-11-02 — CRIME: skeleton criminalità / ordine pubblico (branch `feature/crime-skeleton`)

- Aggiunta route isolata `/crime/`: simulator deterministico a tre indicatori, cinque fasi (malcontento→rivolta), controlli sociali e repressivi, guardie/prigione/ospizio/gogna/patibolo/tribunale come fixture, arresti dimostrativi, grafico storico, cronaca e localStorage separato. Aggiunti `docs/crime.md` e `qa/crime-regression.cjs`.
- Stato: **solo branch**, motore e regressioni isolati verificati in harness JS; Node CLI, CI e browser non ancora verificati al momento del commit. Nessun modello 3D, nuovo tipo di edificio in Builder, NPC reale o integrazione Combat. La roadmap M0–M5 non cambia; decisione del perimetro sandbox in D-CRIME-01.


## 2026-10-30 — Accampamenti: livree, bivacco, accampamento militare fortificabile (branch `feature/tent-livery`)

- Padiglioni con livree a schema e contrasto tra vicini; nuovo kit Blender del campo; bivacco notturno organizzato; accampamento militare a quartieri come struttura del Builder, fortificabile a livelli; modelli e composizioni nel Lab. Stato e prove in [STATUS](STATUS.md). AGENTS.md: verifica visiva nel Lab e obbligo di inserire ogni nuovo modello nel Lab. ROADMAP e DECISIONS invariate: l'accampamento riusa il contratto `eventVenue` (nuova venue `armyCamp`), nessuna decisione architetturale nuova.

## 2026-11-02 — Ingresso rialzato del mastio (branch `feature/mastio-entrance`)

- Il mastio può avere la porta al primo piano con una scala esterna: legno, poi pietra lungo la facciata, e un levatoio dedicato su entrambe che, alzato, chiude il mastio a chi sta a terra. Piano terra cieco, finestra e drappo lasciano il posto alla porta sul suo piano, civili e strade di servizio passano dal piede della scala. Stato e prove in [STATUS](STATUS.md). ROADMAP invariata; DECISIONS: nuova D-MASTIO-01.
- Seconda tappa: il levatoio si alza da solo quando i nemici si avvicinano alla scala e sbarra le porte del mastio sul cammino di ronda; la scala è un ostacolo per chi cammina; scala di legno e battente bruciano (la scala bruciata si ricostruisce); i civili richiamati salgono la rampa a vista prima di entrare. L'ariete non arriva al battente (scelta in D-MASTIO-01).
- Quarta tappa: gli assalitori prendono il mastio con una scala d'assalto alla porta; il battente alzato ha resistenza 60 e cade a colpi d'ascia (o bruciato); chi entra lascia il campo e il mastio risulta violato.
- Terza tappa: il mastio non ha porte sul cammino di ronda; il battente bruciato lascia il vuoto; con scala o battente bruciati gli occupanti calano (e ritirano) una scala a pioli dalla porta.

## 2026-11-02 — Garitte e forme delle falde (branch `feature/bartizans`)

- Torri grandi (T3) quadrate e rotonde in pietra: quattro garitte d'angolo su mensole, merlate o con guglia e bandiera; 3 tiratori per garitta che colpiscono anche il piede della torre fino a 1U. Torri quadrate col tetto a falde: piramide, 2 falde con timpani o 4 falde con colmo lungo metà del tetto (solo estetica, stesso costo; con il colmo due bandiere). Stato e prove in [STATUS](STATUS.md). ROADMAP invariata; DECISIONS invariate: due nuove varianti del tipo `tower`, nessun tipo nuovo.

## 2026-11-02 — Muri sui pendii (branch `feature/walls-on-slopes`)

- I muri si possono costruire sui pendii secondo lo spessore (T1 dolci e scoscesi, T2 dolci, T3 solo in piano) e il muro stesso diventa una scala (una pedata ogni 0,12U) col parapetto merlato che corre accanto, come sulle mura di Sintra. Corretta anche la quota del crollo dei muri su terrazze alte. Stato e prove in [STATUS](STATUS.md). ROADMAP invariata; DECISIONS invariate (regola di posa e disegno dei muri esistenti, nessun tipo nuovo).

## 2026-10-30 — Porta piccola (branch `feature/small-gate`)

- Seconda taglia della porta in pietra: 1×1U, L1–L2, altezze 2,4 / 3,6, costo ×0,6. Portale, ante, grata, torce, stendardi, merli e tetto in scala con la fronte; il corpo di porta 1,5U resta invariato. Stato e prove in [STATUS](STATUS.md). ROADMAP invariata; DECISIONS invariate: nuovo valore di `size` del tipo `gate`, nessun tipo nuovo.
- 02/11: piano alto a graticcio per la porta piccola L2 (legno e intonaco come le case, a sbalzo, costo L1 + 8 oro e 18 legno), falde della porta piccola girate (timpani sui fianchi), cutaway di tutte le porte con le due facce verso la camera aperte.

## 2026-10-30 — Semitorri e torri a D (branch `feature/half-d-towers`)

- Due nuove forme di torre in pietra, orientate verso l'esterno: semitorre aperta alla gola (piccola/media) e torre a D (media/grande). Si agganciano alla fine di un muro con il retro sul muro e, sui fianchi di una porta, formano la porta a due torri tonde con il retro allineato. Stato e prove in [STATUS](STATUS.md). ROADMAP invariata; DECISIONS invariate: nuove varianti di `shape` del tipo `tower`, nessun tipo nuovo.
- Semitorre: scala a pioli a ogni piano, attraverso una botola nel solaio, visibile dalla gola aperta.
- Cantiere e crolli: il ponteggio della D segue la sua pianta; monconi e corone spezzate della semitorre restano aperti dietro.
- Cutaway della torre a D con solai, arredi e scale dentro la pianta a D. Costi per forma: tonda ×1,5, D ×1,25, semitorre ×0,5 rispetto alla quadrata.
- Feritoie laterali della D spostate in avanti, sul mezzo tondo: accanto a una porta restano libere.
- Porte in pietra: una fila di finestre per stanza (L1 nessuna, L2 una, L3 due), non più una per livello a partire dal passaggio.
- Porte: finestra sempre sul retro, due feritoie affiancate sul fronte, aperture visibili anche nel cutaway. Finestre notturne di torri e porte: il vetro illuminato segue la sagoma della finestra invece di un rettangolo.
- Cutaway: finestre e feritoie viste da dentro con lo sprite vero invece di quadrati colorati; i solai delle porte si allineano a quelli delle torri che le fiancheggiano.

## 2026-10-30 — Skeleton /march (branch feature/march-skeleton)

- Creata pagina /march/ con demo isolata: click sulla mappa per ordine di marcia, giornate e viveri, quattro feudi statici, razzie parziali e persistenti, inizio assedio, ritirata volontaria, test esito positivo e conquista opzionale. Codice separato tra engine e UI; salvataggio solo dello scenario demo.
- Nuova regressione qa/march-regression.cjs; verifiche rapide di sintassi e percorso deterministico passate in runtime JS isolato; Node, browser e CI ancora da verificare.
- Documentati in docs/march.md limiti e contratto di integrazione: i feudi della demo **non** sono World/Feudal, il tasto d'assalto è un test e non simula Combat/Siege.
- Aggiornata la piramide di contesto nello stesso branch. Nessuna modifica al Builder, al ledger principale o alla produzione su main.

## 2026-10-30 — Audit integrale aggiornato alla HEAD `cf569992`

- Riletto live `main`, tree, 53 branch, PR recenti e CI. Nuova fotografia: [AUDIT-2026-10-30](AUDIT-2026-10-30.md). **Tre PR ancora aperte: #109/#110/#111; #103 Centro di controllo mergiata 30/10**. Nessun test Node/Chromium eseguito nella presente revisione, solo esiti CI/QA già tracciati.
- Corrette due false attività Builder: **P0-04 L1 cantieri e routine** ora core con #98/#99; **P1-11 mercato/ledger e Beni L3** core con #101. Totale **15 core / 8 parziali**, su 23 ID. `workshop` della Built Section ed operatori civici/bonus restano oggetti distinti dalle botteghe e servizi già presenti.
- Registrati come **MERGED** #61 danni, #65 cutaway, #77 cantieri visivi, #78 eventi, #82 Asset Lab audit, #86–108 (UI, 3D, audio, affidabilità, economia in 5 tappe, pannelli, geometrie). Rettificati riferimenti «solo branch» dei rispettivi snapshot datati.
- Riconfermato `mine.good='stone'`, `No automatic surrender in P0`, assenza di `tree depletion`, e `SERVICE_KINDS.income='not-simulated'`. Stock economico e siege separati, correttamente non sommati nel Centro di controllo.
- Aggiornati **feature-backlog**, **STATUS**, **BACKLOG**, **ROADMAP**, **README** e changelog; **DECISIONS invariato** perché non introduce nuovi contratti o scelte di design. Nessuna modifica runtime né merge delle tre PR funzionali aperte.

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
- QA 29/10: PASS 8/8 check GitHub Actions su `38ea7ab`, inclusi regressione store 26 settimane e screenshot Chromium 9 immagini da fixture dichiarata demo. [Run](https://github.com/erykwest/CONQUER/actions/runs/40800506799). Non ancora su main.

## 2026-10-29 — Centro di controllo degli insediamenti (branch `panels`)

- Creati nove pannelli sotto Profilo (generale, popolazione, economia, proprietà, scorte, militare, cantieri, diplomazia, avvisi), CSS responsive, grafici alimentari da storico settimanale e controlli già supportati dal motore.
- Separati esplicitamente magazzino economico e scorte assedio; organico presente e capacità edifici; valori effettivi e placeholder futuri. Aggiunto test fixture `qa/panels-regression.cjs` e design [management-panels](../management-panels.md).
- Stato: codice sulla branch, non su main. Parsing JS, regressioni Node/CI e acquisizione Chromium PASS; revisione visiva dell'utente ancora attesa. ROADMAP invariata: pannelli di osservazione, non nuove regole economiche.
## 2026-10-29 — Cutaway delle torri piccole con scala a chiocciola (branch `feature/cutaway-spiral-stairs`)

- Le torri T1 in pietra, comprese le sottotorri, si aprono in sezione e mostrano una scala a chiocciola in pietra dalla porta alla cima: tonda nelle torri tonde, quadrata nelle torri quadrate. Stato e prove in [STATUS](STATUS.md). ROADMAP e DECISIONS invariate.

## 2026-10-28 — Sala larga (branch `feature/wide-built-hall`)

- Nuova variante della sezione costruita: larga 2U, H2 di default, solo piano terra a doppia altezza, per sale comuni, cappelle e sale del trono. Finestrone a lancetta modellato in Blender, 5 contrafforti a due stadi tra le lancette, 2 camini, cutaway a piano unico (arredi della libreria cutaway di main). Stato e prove in [STATUS](STATUS.md).
- Fix: i contrafforti delle torri in pietra usano lo stesso profilo a gradoni e non attraversano più le facciate dal retro.
- ROADMAP invariata. DECISIONS invariate: la variante segue il contratto esistente «varianti, non tipi duplicati» (`span` sul tipo `built`).

## 2026-10-29 — Economia, tappa 5: carri, carrozze e carretti sulle strade, cavalli 2D (PR #108)

- I convogli percorrono davvero la rete stradale dal mastio (o dal mercato) al confine con carri, carretti e carrozze disegnati in 2D e cavalli 2D. Scartato il 3D del branch d'origine. Stato e prove in [STATUS](STATUS.md). ROADMAP invariata; D-055 in DECISIONS.

## 2026-10-29 — Parapetto delle merlature (branch `feature/battlement-parapet`)

- Torri, porte e mura in pietra hanno un parapetto continuo tra i merli invece di soli blocchi isolati; le torri tonde hanno più merli (8/12/18). Stato e prove in [STATUS](STATUS.md). ROADMAP e DECISIONS invariate: dettaglio visivo, nessun contratto toccato.

## 2026-10-29 — Economia, tappa 4: un solo sistema di convogli (branch `feature/economy-convoys`)

- Carovane della diplomazia, convogli del mastio, manifesti mercantili e carrozze nobiliari sono un solo sistema (`ConquerConvoys`) che preleva davvero dal castello; corretto il tributo gratuito introdotto con #98. Quattro cartelli di prova sulle arterie e convogli visibili sulla strada maestra. Stato e prove in [STATUS](STATUS.md). D-054 in DECISIONS; ROADMAP invariata.

## 2026-10-29 — Economia, tappa 3: commercio e botteghe L3 autonome (branch `feature/economy-commerce`)

- Il commercio di #55 e l'economia urbana autonoma sono un solo sistema collegato al calendario: le case L3 aprono botteghe da sole, producono Beni L3 venduti il sabato con i prezzi della settimana prima. Stato e prove in [STATUS](STATUS.md). D-053 in DECISIONS; ROADMAP invariata.

## 2026-10-28 — Fortificazioni in legno in 3D (branch)

- Su `feature/wood-fortifications-3d`: vedetta, torri a palizzata, porta in legno e palo di palizzata modellati in Blender (`tools/blender/build_wood_fort.py`) e posati dal nuovo `settlement-wood3d.js`; le palizzate seguono il layout del gioco con camminamento e terrapieno. Il world3d non ridisegna più il legno in 2.5D a ogni frame. Stato e prove in [STATUS](STATUS.md#fortificazioni-in-legno-in-3d-branch-featurewood-fortifications-3d-28102026).
- Cantieri del legno montati pezzo per pezzo (torri, porte, palizzate) invece del fantasma traslucido.
- Bandiere araldiche su torre coperta e vedetta, due drappi ai lati della porta in legno.
- Cutaway della torre a palizzata in legno sul cutaway WebGL di #65: lati verso la camera aperti, pavimento, scala e arredi della funzione. Il fallback WebGL con soldati di ronda, riprodotto qui, è risolto in main da #91 (VAO per programma): il fix locale è stato tolto al merge.
- Asset Lab: legno e palizzate ora con «Modello 3D»; baseline estesa con i 12 render nuovi. ROADMAP e DECISIONS invariate: promozione visiva sullo schema già deciso per i modelli Blender (civili, industrie, assedio), nessun nuovo contratto.

## 2026-10-28 — Cutaway civico: verifica nel Lab e fix delle locande (branch `fix/civic-cutaway-lab`)

- Foglio provini del cutaway di chiesa e locanda (L1–L3, 4 rotazioni) sul palco del Lab: nelle locande la faccia inferiore del primo piano copriva il pianterreno; tolta, con nuovo controllo in `civic3d-regression`. Audit del Lab su `main` senza errori. Stato in [STATUS](STATUS.md#cutaway-civico-e-contorno-di-selezione-su-main-con-90-54a7508-fix-fixcivic-cutaway-lab-28102026).
- ROADMAP e DECISIONS invariate: correzione grafica, nessun contratto toccato.

## 2026-10-28 — Economia, tappa 2: routine settimanali (branch `feature/economy-routines`)

- Uomini e donne L1–L4 hanno la settimana di `jobmanager`: svago maschile dalle 18, mercato il sabato e messa la domenica, lavoro femminile nei lotti. Solo visuale. Stato e prove in [STATUS](STATUS.md). ROADMAP invariata; D-052 in DECISIONS.

## 2026-10-28 — Economia, tappa 1: lavoro L1 e cantieri (branch `feature/economy-labour`)

- Portata su `main` la parte economica di #55 (bilancio settimanale, fondazione con 4 L1, Builder che paga dal castello, cantieri a giornate-operaio pagati dal signore) unita a `jobmanager` (pastori protetti, taglio legna, razioni, felicità per ceto) in un solo allocatore L1. Stato e prove in [STATUS](STATUS.md). Nuove decisioni D-047…D-051 in [DECISIONS](DECISIONS.md#economia--lavoro-l1-unico-28102026); ROADMAP invariata.

## 2026-10-28 — Rendering: niente più picchi dal terreno 3D e dalla nebbia (branch `perf/render-spikes-v2`)

- Una modifica a strade, campi, case o lotti ricuoce solo le tessere da 512 px toccate, una per frame, invece delle due texture 4096² del terreno. Terraforming, stagione, rilievo e foreste rifanno ancora tutto. La nebbia di combattimento rifà il raycast ogni 12 s solo se il contenuto è cambiato. La telemetria remota dice quale renderer è attivo (evento `RENDERER`). Misure e confronti in [STATUS](STATUS.md#rendering--picchi-del-terreno-3d-e-della-nebbia-branch-perfrender-spikes-v2-28102026): P95 del frame dopo una modifica dimezzato (115 → 56 ms).
- Corretto un bug: strade e campi del terreno 3D ricevevano l'indice dell'array come `preview`; l'aspetto resta quello di prima.
- ROADMAP e DECISIONS invariate: ottimizzazione di rendering, nessun contratto toccato. Sostituisce il branch `fix/render-spikes`.

## 2026-10-28 — Giunzioni delle sottotorri (branch `fix/cutaway-junctions`)

- Dopo il merge di #65, portate su `main` le tre correzioni rimaste solo sulla vecchia branch `feature/cutaway-furniture`: porta sul tetto della sottotorre più bassa, niente merli sepolti nella struttura attaccata più alta, niente drappo sul mastio in cutaway. Stato e prove in [STATUS](STATUS.md).
- ROADMAP e DECISIONS invariate.

## 2026-10-28 — Occlusione 2.5D: sagome sovrapposte (branch `fix/occlusion-clip-union`)

- Ripresa da #18 (visual-qa) ed estesa a tutte le 6 funzioni di occlusione: un clip per sagoma invece di un unico percorso even-odd. Stato e prove in [STATUS](STATUS.md#occlusione-25d--sagome-sovrapposte-branch-fixocclusion-clip-union-28102026-da-18). Il runner a scene intere di #18 resta nel BACKLOG; #18 viene chiusa. Riconciliazione branch del 28/10: chiusi senza porting `assedio`, `combat`, `feature/landscape-forests`, `fix/forest-water-road-routing-20261014`, `docs/context-sync-pr-governance-20261021` (superati da `main`; commit conservati nei tag `archive/*`).
- ROADMAP e DECISIONS invariate.

## 2026-10-28 — Salvataggi sicuri (branch `fix/save-safety`)

- Ripresa da #16 (audit-hardening) solo la parte salvataggi: autosave che non si interrompe con lo storage pieno e minimo 10000 risorse al caricamento limitato a DEV. Telemetria esclusa per scelta. Stato e prove in [STATUS](STATUS.md#salvataggi-sicuri-branch-fixsave-safety-28102026-porting-parziale-di-16). La PR #16 viene chiusa.
- ROADMAP e DECISIONS invariate.

## 2026-10-28 — Capitano, cavalieri e diplomazia portati su `main`, solo 2D (sostituisce PR #72)

- Il gameplay della PR #72 (`feature/knights-messenger-caravans`, che contiene `knights`) è portato in modo selettivo su un branch nuovo da `main`: capitano distinto dai cavalieri, cavalieri a cavallo limitati da stanze nobili e scuderie, messaggero periodico con richiesta di tributo e pianificatore di carovane, `State.diplomacy` salvato. Comandi nella UI v2 (Difendi › Pattuglie, Gestisci › Scorte del castello). Stato e prove in [STATUS](STATUS.md).
- Scartate le figure 3D della PR #72 (modelli Blender di cavalieri, `ConquerKnights3D`, stile «flat» delle mesh): cavalieri e messaggero usano il cavallo 2D approvato. Nuova decisione [D-046](DECISIONS.md#cavalieri-e-diplomazia-pr-72-portata-su-main-in-2d-28102026). ROADMAP invariata.

## 2026-10-28 — Cutaway arredato riallineato a `main` (PR #65)

- Merge di `main` `1194f5e`: il cutaway arredato del castello e il cutaway civico (#90) disegnano insieme in WebGL2; strade alle porte secondo la logica di main (`gateRoadPort`), test del branch adeguato. Baseline dell'audit del Lab con i 4 nuovi cutaway delle porte in pietra. Stato e prove in [STATUS](STATUS.md).
- ROADMAP e DECISIONS invariate: nessun contratto cambiato.

## 2026-10-21 — Cutaway arredato e WebGL2, branch di convergenza

- Integrati catalogo mobili generato da Blender, disposizione funzionale delle stanze e arredi non sovrapposti, mantenendo le postazioni degli arcieri e il corridoio delle porte.
- Aggiunti interni depth-tested nel renderer WebGL2 con mesh separate per ambienti, guscio e superfici luminose, cache su rotazione, pass notturno e fallback Canvas.
- Contenuti della vecchia branch `feature/cutaway-furniture` portati su `feature/cutaway-furniture-converge` aggiornata con le novità Terraforming di `main`. PR #65, GitHub Actions suite integrale [#39508539592](https://github.com/erykwest/CONQUER/actions/runs/39508539592) **PASS**, CAMP e Builder PASS. Validazione visuale browser ancora aperta.

## 2026-10-28 — Audio e colonna sonora stagionale (branch `sound`)

- Branch del 17–19/10 riallineato a `main` `5ddefa6` (350 commit): mixer Web Audio a 4 livelli, ambiente da stagione e meteo, suoni degli edifici vicini, 9 brani stagionali; controlli nel pannello DEV, audio spento di default. Stato e prove in [STATUS](STATUS.md#audio--mixer-a-4-livelli-e-colonna-sonora-stagionale-branch-sound-1719102026-riallineato-2810).
- ROADMAP e DECISIONS invariate: presentazione, nessun contratto di simulazione toccato.

## 2026-10-25 — Eventi: pubblico nascosto da balaustre e schienali

- Le figure sulle tribune (giostra, torneo, teatro) e nell'arena vengono coperte dalla balaustra, dai drappi e dallo schienale. Questi pezzi vengono ridisegnati in ordine di profondità insieme alle figure: ogni pezzo si ordina sul bordo della tribuna, spinto di 0,4 U verso l'esterno. Le figure vengono disegnate a gruppi tra un occlusore e l'altro, così un fotogramma della giostra costa circa 14 ms. QA in `event-people-regression`.
- Resta aperto: le figure sono disegnate sopra gli edifici di altre strutture che stanno davanti allo spazio (sovrapposizione 2D, come i paesani).

## 2026-10-25 — Eventi: accampamento affollato

- L'accampamento dei cavalieri ha tre coppie che si allenano, un gruppo di tre persone che chiacchiera davanti a ogni tenda (slot `chat`) e due inservienti a ogni rastrelliera e armatura (slot `tend`), oltre agli scudieri: oltre 40 persone. QA estesa.

## 2026-10-23 — Eventi: bardatura dei cavalli, torneo, accampamento e teatro animati

- I cavalli della giostra hanno una gualdrappa (drappo partito, orlo dorato, crinale e pennacchio) disegnata sul cavallo 2D con la **stessa coppia di colori casuali del cavaliere**. Nuovi slot `fight` per tre coppie nel recinto del torneo e una coppia che si allena nell'accampamento, `prepare` davanti alle tende di torneo e accampamento, `perform`/`wait` per attori e quinte del teatro; scene animate dello spiazzo per torneo, accampamento e teatro. QA estese; verifica nel browser.

## 2026-10-23 — Eventi: costruibili dal Builder

- Nuova categoria **Eventi e svago** nel Builder con pulpito, palco, spiazzo eventi e arena; piazzamento a due clic con il preflight comune; agganci per impronta, nome, costo e durata; ispettore con veste del palco e scelta / avvio / chiusura dell'evento sullo spiazzo, ciclo `preparing → active → clearing → idle` sull'orologio di gioco. Spiazzo gratuito e senza cantiere; palco, pulpito e arena con costi in legno/oro e cantiere. QA `events-builder-regression`; collaudo nel browser con clic reali (piazzamento, selezione, avvio giostra, montaggio progressivo, persistenza dopo ricarica).

## 2026-10-23 — Eventi: persone in arena, palco e pulpito

- Nuovi slot CANS `fight` (due combattenti nella sabbia dell'arena) e `prepare` (uno scudiero per tenda del lotto arena). Scena `venueScene` per lotto arena, palco (attori e pubblico / banditore e folla) e pulpito (musico e cantastorie con ascoltatori), sempre animata; il pubblico dell'arena esulta a ogni colpo. Biglietteria del lotto arena girata verso l'interno perché la coda resti nel lotto. QA `event-people-regression` estesa; verifica Canvas nel browser.

## 2026-10-23 — Eventi: persone allineate a CANS, sagra e circo animati

- Nuovo `settlement-events-people.js`: slot con ID stabile, ruolo `guest`/`worker` e azione ricavati dai modelli (dominio = spazio evento) e registro occupanti con invarianti CANS (un occupante per slot e uno slot per occupante); sorgente **provvisoria** deterministica di figuranti marcati `provisional`, sostituibile da un adapter CANS. Giostra, sagra e circo disegnano solo occupanti registrati. Sagra: commensali, venditori, attori, cantastorie e pubblico, clienti che passeggiano tra le bancarelle; circo: imbonitore, giocoliere, biglietterie, code e ingresso nel tendone. QA `event-people-regression` e `joust-regression` PASS; verifica Canvas nel browser. Nessun runtime CANS implementato.

## 2026-10-23 — Eventi: giostra animata

- Nuovo `settlement-events-joust.js`: pubblico sugli spalti (≈2/3 dei posti, esulta all'impatto), due cavalieri che caricano lungo le corsie e a ogni corsa uno viene disarcionato (cade, resta a terra, si rialza, torna al cavallo), corse alternate tra le testate; stallieri con cavalli di riserva e scudieri che portano lance e scudi tra tende e testate. Figure 2D (popolani, soldati, cavallo 2D `drawAnimal`): i modelli 3D degli animali sono superati (indicazione dell'utente). QA `joust-regression` (12 corse); verifica Canvas nel browser.

## 2026-10-23 — Eventi: CI della PR #78

- Le stoffe degli eventi entrano nello strato dinamico WebGL con un ciclo proprio, lasciando invariata la lista sorgente verificata da `qa/mills3d-regression.cjs` (causa dei fallimenti di `menu-regression` e `settlement-qa`); dopo la correzione entrambi i check PASS in CI. `refactor-app-population` e `wall-bays` falliscono solo in checkout Windows con `core.autocrlf=true` (i test cercano frammenti con fine riga LF): con checkout LF, come in CI, passano anche su `main`. Non sono fallimenti del codice

2026-10-22 — Eventi: disposizione casuale senza collisioni

- Il jitter di tende, scatter e attrezzature prova spostamenti decrescenti e scarta quelli che urtano oggetti già piazzati, posizioni di base degli oggetti successivi o il perimetro; in mancanza resta nella posizione di base (validata). QA su 25 seed per tutti gli allestimenti: nessuna collisione né uscita, 91% degli oggetti spostabili ancora spostati.

## 2026-10-22 — Eventi: bandiere al vento

- Pennoni, festoni, gonfaloni e stendardi ondeggiano: pesi di stoffa esportati dal builder (parte `f`), strato dinamico come le pale dei mulini (WebGL e 2.5D), ampiezza legata al vento del meteo, fermi a gioco in pausa. Costo misurato ~0,6 ms per frame sul lotto arena (916 triangoli di stoffa). QA `events3d-regression` estesa; nel browser verificati movimento e assenza di errori (pannello nascosto: frame forzati a mano).

## 2026-10-22 — Eventi: disposizione più casuale

- Jitter delle tende portato a ±40° / 75% (prima 12%), scatter e attrezzature fino al 200% (su richiesta esplicita, possibili contatti tra oggetti); esteso a scatter, rastrelliere e armature in tutti gli allestimenti (D-045).

## 2026-10-22 — Eventi: tende non allineate e tutte diverse

- In arena, torneo e circo le tende ruotano di ±25° e si spostano fino al 5% della loro misura (deterministico per partita). Le coppie di colori delle tende sono uniche in ogni spazio, su cinque smalti (D-045 aggiornata). QA estesa.

## 2026-10-22 — Eventi: arena arricchita in lotto dedicato

- `arenaU` ora ha campo in sabbia, palco d'onore coperto con gonfaloni araldici e torri d'ingresso con stendardi. Nuovo spazio permanente `arenaLot` 18 × 14 U con 8 tende dei partecipanti, rastrelliere, armature, carri e merci scatter; l'arena esce dagli allestimenti dello spiazzo 14 × 10. QA aggiornata, verifica Canvas nel browser.

## 2026-10-22 — Eventi: torneo, circo e sagra ampliati, catalogo leisure

- Nuovo allestimento `tourney` (campo recintato, 4 tribune, 4 tende); circo con biglietterie, giocoliere, festoni e merci scatter; sagra con 16 tavoli. Nuovi modelli `circusBooth`, `propBunting`, `propFence`; gli allestimenti possono usare asset scatter (`sc:`). Catalogo illustrato in docs/events. QA aggiornata.

## 2026-10-22 — Eventi: spiazzo polivalente 14 × 10

- Lo spiazzo eventi passa da 6 × 10 a 14 × 10 U su richiesta esplicita (D-044); ridisegnati a grandezza piena i layout di giostra, circo, sagra, accampamento, teatro e arena. Registrate in DECISIONS anche le regole di livrea (D-045). QA `events3d-regression` aggiornata (tutti gli allestimenti nel 14 × 10, nessuno nel 6 × 10).

## 2026-10-22 — Eventi: modelli 3D di podio, palchi e spiazzo polivalente

- Su `events` aggiunti catalogo Blender (`tools/blender/build_events.py`, `src/assets/event-models.js`), modulo `src/settlement-events3d.js`, agganci nei renderer 2.5D e WebGL, QA `events3d-regression` e relativa Action.
- [docs/events/README.md](../events/README.md) descrive il contratto `eventVenue`, gli allestimenti e le regole di livrea; STATUS e BACKLOG distinguono i modelli presenti dal gameplay ancora da fare.
- ROADMAP e DECISIONS invariati: le taglie dello spiazzo oltre 6 × 10 restano una proposta (EV-P3)

## 2026-10-28 — Cutaway di chiesa e locanda (branch `feature/civic-cutaway`)

- La chiesa o la locanda selezionata si apre in sezione con arredi; il contorno di selezione segue l'impronta a terra; mura ed edifici non si piazzano più dentro le foreste o sotto le chiome. Allineato a `main` `5ddefa6`. Stato e prove in [STATUS](STATUS.md#cutaway-civico-e-contorno-di-selezione-branch-featurecivic-cutaway-23102026).
- ROADMAP e DECISIONS invariate: estende il cutaway esistente agli edifici civici, nessun nuovo contratto.

## 2026-10-26 — Mesh: niente più facce bicolori; export PNG 512 dal Lab

- `ConquerMesh3D.shadeFactor` riconosce le facce superiori da `|nz|`. Gli export di Blender non hanno un ordine dei vertici coerente, quindi metà dei triangoli di uno stesso tetto (taverna, birrificio, loggia…) risultava scura (0,5). Ora il tono è uniforme in Canvas 2D, WebGL e Lab. Audit del Lab: 465 render, 0 errori, 128 cambiati; baseline aggiornata dopo la revisione.
- Il Lab disegna i modelli con un depth buffer software (2× supersample), come la WebGL del gioco. Il painter 2.5D ordina per triangolo e tagliava i telai a graticcio e le finestre quasi complanari ai muri, quindi mostrava difetti che in WebGL non ci sono; restano solo nel fallback Canvas 2D del gioco. Revisione a 512 di tutti i 109 modelli; audit: 0 errori, baseline aggiornata.
- Asset Lab: occupazione forzata («Occupazione»: no / occlusione corretta / come nel gioco), con popolani su terreno, pavimenti e portici, per verificare l'occlusione delle figure.
- Asset Lab: pulsante «Esporta PNG 512», che esporta l'anteprima corrente (stato e rotazione) in 512 × 512, e la funzione `ConquerAssetCatalog.exportImage`.

## 2026-10-28 — UI v2: modalità Difendi (branch `feature/ui-defend`)

- Quarta fase della UI v2 opt-in (`?ui=2`): modalità Difendi con rail e scheda, stato del combattimento letto da `ConquerCombat.uiState()`. Registrate anche le fasi 1–3 già su `main` (`5ddefa6`) che non avevano voce nella piramide. Stato e prove in [STATUS](STATUS.md#ui-v2-isole--modalità-difendi-branch-featureui-defend-26102026), fasi aperte nel [BACKLOG](BACKLOG.md#ux--ui-v2-isole-opt-in-ui2-26102026).
- ROADMAP e DECISIONS invariate: la UI v2 resta opt-in, nessun contratto di simulazione toccato.

## 2026-10-23 — Fix fondazione strade, DEV e fallback WebGL nel branch

- Riallineata `fix/main-founding-dev-webgl-20261023` a main `bc82dbe`, conservando gli aggiornamenti Lab e manutenzione.
- Isolati gli attributi GPU con VAO per shader; preparati in modo cooperativo strade/ponti prima della sostituzione atomica; aggiornata la QA DEV ai default automatici con prova dei controlli reali.
- Nuove regressioni per lavoro geometrico per avanzamento, annullamento senza effetti parziali, renderer ancora attivo dopo rebuild e fallback da vera perdita del contesto. 68 suite, 152 controlli di sintassi e due suite browser PASS locali; audit Lab 456 render/0 errori/49 avvisi/11 firme cambiate preesistenti, fogli fortificazioni rivisti e baseline invariata.
- Aggiunta CI di branch/PR con regressioni complete, browser, audit e Context sync. STATUS/BACKLOG aggiornati e D-FIX-01 registrato; ROADMAP invariata perché sono correzioni, non nuove milestone. Nessun merge in main o deploy.

## 2026-10-23 — Diagnosi dei tre problemi sulla branch di fix

- Riallineata la copia di lavoro alla main `b79ea99` e documentate le cause di fallback WebGL, test DEV e tempi della fondazione strade nel [report](../main-fixes-diagnosis-2026-10-23.md), con riproduzioni e prove A/B.
- Aggiornati STATUS e BACKLOG: nessun sorgente runtime/test permanente modificato, nessun fix dichiarato completo. ROADMAP e DECISIONS invariati; nessuna nuova PR, merge o pubblicazione.

## 2026-10-23 — Ponti: magnete strade

- Branch `feat/bridge-road-magnets`: le strade principali si agganciano alle due testate di ogni ponte e una strada su una testata non è più rifiutata come sovrapposizione. Stato e prove in [STATUS](STATUS.md#ponti--magnete-strade-23102026); requisiti BRIDGE-01/02 nel [BACKLOG](BACKLOG.md#ponti--magnete-strade-branch-featbridge-road-magnets-23102026).
- ROADMAP e DECISIONS invariate: estensione del magnete esistente dei portoni, nessun nuovo contratto.

## 2026-10-23 — Guardaroba stagionale dei popolani (branch)

- Su `feature/seasonal-clothing`: catalogo di 9 overlay di abbigliamento (pioggia, inverno, estate, mezze stagioni ventose) sopra la figura procedurale dei popolani, scelti automaticamente da mese e meteo, con transizioni graduali nei mesi di passaggio. Scelto l'overlay a strati invece delle skin alternative: i capi si combinano e la sagoma/colore di classe resta leggibile.
- Colori dell'abbigliamento per classe: L1 grigio/beige, L2 verde/marrone, L3 primari desaturati, L4 primari accesi, condivisi da tuniche e capi in tessuto.
- Voci nell'Asset Lab e selettore stagione/meteo nel lab animato; nuova regressione `wardrobe`. **CI e merge ancora da verificare.** Invariati ROADMAP e DECISIONS: miglioramento solo visivo, nessun contratto di simulazione toccato.

## 2026-10-23 — Converge: preparazione merge #61 sulla main aggiornata

- Integrata main `518e830` nel branch `converge` (9 commit propri, 37 da recuperare), risolvendo i conflitti assedio/decisioni senza sostituire i moduli moderni. Preservati grata/porta/core indipendenti, terrapieni e ottimizzazioni di rendering; aggiunti guard compatibili con `portcullis`.
- Rafforzate regressioni su grate, input invalidi, persistenza e scheduler; nuova QA del pannello reale PASS gameplay Canvas + avvio WebGL, con fallback grafico preesistente riprodotto sulla main e registrato nel report. Test locali 67/68 PASS; stesso FAIL temporale su fondazione strade presente anche sulla main (66/67). UI/Combat legacy fallisce sul default DEV anche in main. CI da attestare sulla PR prima del merge.
- Aggiornati STATUS/BACKLOG/DECISIONS. ROADMAP invariata (nessun cambio di milestone/priorità). PR #61 ancora aperta; nessun merge in main e nessun deploy.
- **FOLLOW-UP:** merge autorizzato; prima della esecuzione recuperati altri 4 commit della main fino a `bc82dbe` (Asset Lab #82 e manutenzione), preservando codice e note recenti. CI da ripetere prima del merge effettivo.

## 2026-10-23 — Asset Lab: motore di audit visivo (branch `feat/asset-lab-audit`)

- Il Lab diventa il motore di audit: `ConquerAssetStage` cattura ogni fortificazione negli stati di cantiere, danno e cutaway con il render del gioco; `ConquerAssetAudit` controlla tutti gli asset, confronta con la baseline revisionata e gestisce le deroghe; `qa/asset-audit.mjs` produce report e fogli provini anche in CI.
- `/lab` apre il Lab direttamente; la sandbox `?assetlab=1` non avvia la simulazione e usa un mondo fisso.
- Nuova procedura [ASSET-LAB-AUDIT](../ASSET-LAB-AUDIT.md) e regola in `AGENTS.md`. Riscontri del primo audit registrati nel BACKLOG (cantiere non progressivo, danno al portone, legno con SwiftShader). DECISIONS: D-LAB-02. ROADMAP invariata

2026-10-23 — Pulizia Git verificata e finalizzazione

- Workflow [#39982707805](https://github.com/erykwest/CONQUER/actions/runs/39982707805) completato **SUCCESS** e otto branch non più presenti nell'elenco remoto.
- Aggiornato lo stesso workflow per eliminare anche la branch della prima PR di manutenzione #84 e **autocancellare** la propria branch sorgente solo dopo controllo GitHub PR merged e confronto SHA, evitando di lasciare branch tecniche aggiuntive. Nessun nuovo gameplay o cambiamento di scope; ROADMAP/DECISIONS invariati.

## 2026-10-23 — Workflow per eliminare branch obsolete in modo sicuro

- Ricontrollate tutte le branch remote rispetto a `main`, PR aperte e merge. Pianificata la rimozione di **otto ref** già merge/totalmente assorbiti; i ref con HEAD post-merge, PR aperte o commit esclusivi sono deliberatamente preservati.
- Aggiunto workflow a trigger unico su merge in `main`, con lista esplicita nome + SHA, controllo PR merge o vera discendenza Git, e confronto HEAD prima di eseguire ogni DELETE. I risultati reali della rimozione devono essere letti nei log GitHub Actions; **questo changelog non anticipa il risultato**.
- Nessun ref viene cancellato o forzato dal solo aggiornamento documentale; nessuna modifica al gameplay. ROADMAP/DECISIONS invariati.

## 2026-10-23 — Nuovo audit main dopo le PR #76 e #79–81

- HEAD `main` `518e830`, **sei commit** successivi al merge documentale #75, quattro PR funzionali **MERGED**: #76 Portoni, #79 Asset Lab unificato, #80 rotazione 3D, #81 22 fortificazioni reali/manifest/lavori. Audit documentato in [AUDIT-2026-10-23](AUDIT-2026-10-23.md).
- Corrette in `BACKLOG` e `STATUS` le diciture **«solo branch»** diventate false dopo i merge. GATE-01/01b/02/03/04/06 ora MAIN, GATE-05/GATE-07 ancora aperti; Asset Lab #81 MAIN, audit #82 ancora OPEN.
- Segnalati residui ancora su PR #61 (danni), #77 (montaggio per fasi + case), #78 (Eventi), #82 (audit visuale), #55 (costruttori/ledger), #65 (interni), #72 (cavalieri su `knights`), #18/#16 (draft).
- **Rischio non riprodotto qui:** #82 segnala, sulla propria branch, portoni danneggiati/sfondati visivamente mancanti dopo #76 e cantieri con 25/50/75% quasi identici: riportati come **test da fare su main**, non come guasto confermato.
- Riconfermato che **13 core Builder** sono presenti e **10 residui** restano di integrazione; roadmap M0–M5 invariata. CI #76 e #81 verificate PASS sulle rispettive HEAD; nessun nuovo test runtime/browser eseguito per questo audit. Nessuna decisione progettuale nuova.

## 2026-10-23 — Asset Lab: catalogo completo (branch `feat/asset-lab-complete-catalog`)

- Fortificazioni in pietra reintrodotte con geometria reale: il Lab apre il gioco in sandbox (`index.html?assetlab=1`, senza salvataggi, cloud né telemetria) e chiede a `ConquerSiegePreview.assetMesh` le mesh `ConquerCastle3D` di ogni variante della galleria distruzione. Le 7 varianti in legno sono escluse e dichiarate.
- Aggiunte le 7 animazioni di lavoro; il manifest dei file è generato da `tools/build-asset-manifest.cjs` (controllato in CI) e include i set di rotazione di campo taglialegna e cava.
- Corretti ricerca («undefined»), codice morto di `renderSchema`, schede della griglia schiacciate. Aggiornati STATUS e BACKLOG; DECISIONS con il contratto della sandbox (D-LAB-01). ROADMAP invariata: strumento DEV, nessun cambio di priorità.
- Corretto lo stato di #80 in STATUS: era indicato «non ancora `main`» ma è integrato (`bf548ca`).

## 2026-10-22 — Asset Lab: rotazione ±15° e rimozione pseudo-fortificazioni (branch)

- Su `fix/asset-lab-rotation-and-components`: comandi di rotazione sotto la preview dell'inspector, proiezione 3D orientabile a intervalli di 15°, rotazione delle anteprime native animate e disattivazione del giro automatico su interazione.
- Eliminata la categoria «Fortificazioni» che sovrastimava semplici sottopezzi; sprite PNG reali riclassificati «Componenti», 13 schemi generici di fortificazione esclusi dalla griglia.
- Rafforzate QA statiche e Chromium (rotazione effettiva, reversibilità, animazioni e categorie). **Esito CI nuovo ramo e merge ancora da verificare.** Invariati ROADMAP e DECISIONS: correzione di sola UX/accuratezza del catalogo.

## 2026-10-22 — Asset Lab unificato (merge #79 su main)

- Catalogo visuale in `figures-lab.html`, classificazione asset e modelli nativi; filtri, anteprime SVG/PNG, modelli 3D e figure animate.
- Browser Chromium e regressione dedicata **PASS** sulla PR #79; squash merge `f576ac5` in `main`. I diagrammi SCHEMA delle strutture procedurali non certificavano modelli completi, problema affrontato nella nuova iterazione.

Il changelog descrive **modifiche della documentazione e della direzione**, non sostituisce la cronologia dei commit o le note di release del gioco.

## 2026-10-22 — Oggetti di cantiere per fase (branch `feature/construction-props`)

- Scelto come ambito del backlog la **progressione visiva dei cantieri**; prima tappa: kit modulare di oggetti Blender e loro comparsa/rimozione per fase (`prep`/`raise`/`finish`). Aggiornati [BACKLOG](BACKLOG.md) (voce *Elementi di cantiere animati*, con residui) e [STATUS](STATUS.md). ROADMAP e DECISIONS invariati: nessun contratto o priorità cambiati.
- Allineato a `main` dopo #76 (portoni), #79/#80 (Asset Lab): conflitti in `index.html`, `STATUS.md`, `CHANGELOG.md` risolti tenendo entrambe le parti; le porte in cantiere usano ora il corpo scavato di `ConquerGates.addGateBody` (il ritaglio del varco del montaggio resta solo come ripiego).
- Montaggio esteso a torre tonda, porta, muro, palizzata, `built`, taverna e mercato; avanzamento orizzontale per muri e palizzate; ponteggi su tutti i lati di torri e porte; cache a immagine per cantiere (prestazioni da ~1 s a 2–6 ms per frame con 10 cantieri).
- Unito il branch `case` in `feature/construction-props` (conflitti solo in `index.html` e `STATUS.md`, tenute entrambe le parti); il montaggio delle case ora riusa `ConquerWorld3D.addHouse`.
- Aggiunto il prototipo di **montaggio pezzo per pezzo** (quota di cantiere che taglia l'edificio finito) provato su torre T2 H2, chiesa L2 e casa L3; registrati in BACKLOG e STATUS i residui (dettagli 2.5D, tipi non provati, animazione di posa, prestazioni).

## 2026-10-22 — Portoni: magnete strade e accessori

- Branch `portoni`: magnete del portone sulle strade, passaggio voltato 3D con ante animate, upgrade grata per il portone in pietra, drappi araldici e torce notturne. Stato, prove e limiti in [STATUS](STATUS.md#portoni--magnete-strade-ante-grata-drappi-e-torce-22102026); requisiti GATE-01…06 nel [BACKLOG](BACKLOG.md#portoni--accessori-del-portone-branch-portoni-22102026).
- Aggiunto il magnete delle strade principali sulle due bocche del portone (GATE-01b).
- Decisa e implementata la grata come strato difensivo separato con HP propri (D-042, GATE-06); aperto GATE-07 per l'IA d'assedio. ROADMAP invariata.

## 2026-10-22 — Revisione integrale backlog vs codice main

- Audit **statico** della HEAD `c52b537` (sorgenti, 23 ID Builder, 25 requisiti S, CLAY, F/C/X, voice backlog, QA presente, PR aperte). Evidenze e limiti in [AUDIT-2026-10-22](AUDIT-2026-10-22.md).
- Corretti falsi TODO: P2-16 basamenti; P2-18/19/20 araldica; P3-21 alberi sette SVG già collegati; P3-22 scatter contestuale 7 famiglie e ≥25 modelli; ponti, fossati, levatoi, palizzate. **13 nuclei Builder** su main e **10 voci** con residui meccanici/integrazione o QA. Una casella chiusa ora significa base di codice presente, non browser PASS.
- Riconciliato **CLAY**: modalità cava argilla, `brick` e costi materiali, palette e durabilità 80% già codificati su main; precedente etichetta "DESIGN NON IMPLEMENTATO" rimane solo come nota storica 19/10.
- Corretto il backlog assedi: Mastio, stock/capienze, HP, porte, fire spread, macchine e terrapieni sono implementazioni/prototipi reali; **blocco completo, resa automatica e strategia IA** non verificati e rimangono aperti.
- Confermato output miniera `stone` su main, non `metal`; economia `State.resources` / `State.economy` / `State.siege.stock` separata; #55 draft, #61/#65 aperte, #72 con base `knights`. Nessuna PR è stata mergiata per questa sola revisione documentale.
- Aggiornati [feature-backlog](../feature-backlog.md), [BACKLOG](BACKLOG.md), [STATUS](STATUS.md), [ROADMAP](ROADMAP.md). **Non rieseguite** suite QA e browser durante l'audit; non cambiate decisioni di design, solo stati verificati.

## 2026-10-21 — Audit live main e guardia di coerenza per ogni PR

- Ricontrollata la base `main` [7d9328a](https://github.com/erykwest/CONQUER/commit/7d9328ace504234ad34e0b4d89a662af456832e2), merge effettivi e PR aperte. Creata la [ricognizione datata](AUDIT-2026-10-21.md), senza trasformare report di PR in nuove QA eseguite.
- **Mergiati:** `/camp` #53, solare #54, minimappa/LOD #44, mulini #57/#58, terraforming #63–69, performance #70, animazioni lavoro #71, terrapieni d'assalto #73. Superate le descrizioni precedenti delle rispettive branch come non integrate.
- **PR aperte:** #55 ledger/cantieri L1/commercio/convogli, #61 danni, #65 cutaway arredato, #72 cavalieri/messaggero (base `knights`), oltre a #18 visual QA e #16 hardening. Queste non sono in `main`.
- Aggiornati `STATUS`, `ROADMAP`, `BACKLOG`, [backlog Builder](../feature-backlog.md), `DECISIONS`, indice e [protocollo delle pull request](PR-WORKFLOW.md), con preservazione delle milestone M0–M5.
- Aggiunti [GitHub Action](../../.github/workflows/context-governance.yml), [guardia JS](../../tools/context-guard.cjs), [test guardia](../../qa/context-guard-regression.cjs) e [template PR](../../.github/pull_request_template.md): ogni PR operativa verso qualunque branch deve **modificare STATUS + BACKLOG + CHANGELOG**. `ROADMAP`/`DECISIONS` condizionali. Si verificano i file nel diff, non la verità delle asserzioni.
- **Attenzione:** `main` non aveva status checks obbligatori; l'Action segnala un fallimento, ma per bloccare il merge servirà protezione di `main`. Nessun gameplay modificato da questo lavoro; QA della guardia e check Actions da verificare separatamente.

## 2026-10-21 — Integrazione performance prima del merge richiesto

- Sincronizzato il branch performance con `origin/main` `c94bdc1`, preservando terraforming, mulini e le ottimizzazioni dei quattro audit; risolti i conflitti in firma terreno e macerie/renderer Canvas.
- 60/62 suite PASS, con i due fallimenti sorgente preesistenti. Ripetuta fino all'eliminazione la battaglia su entrambi i renderer: stesso esito e verifiche di animazione/fallback PASS. I picchi GPU residui restano espliciti.

## 2026-10-21 — Riduzione dei ridisegni e dei controlli GPU

- Esteso l'audit 40/30 con baseline strumentata, due campagne finali, tempi dei singoli metodi GPU e verifica browser di animazioni in pausa/fallback.
- Combattimento in pausa nel ciclo visuale comune; errori GL distanziati e checkpoint emesso dopo gli ultimi passaggi, senza permettere rinvii infiniti.
- Rendering cumulativo WebGL ridotto del 72–82% nelle due prove; i blocchi isolati fino a circa 400 ms rimangono dichiarati. Framebuffer e rinvio dei frame scartati dopo misure, senza cambiare qualità grafica o danni. D-038, stato locale non pubblicato.
- Batteria conclusiva 57/59 suite PASS; restano i due fallimenti preesistenti su main. Sintassi, whitespace e corrispondenza degli hash runtime alle misure PASS.

## 2026-10-21 — Battaglia 40 contro 30 fino all'eliminazione

- Aggiunti [audit](../mass-battle-performance-audit-2026-10-21.md), harness browser a 70 entità e sette controlli di regressione.
- Corretti roster dei tipi individuali, tiro degli arcieri mobili su entrambi i lati, velocità della cavalleria ostile e controlli costosi applicati fuori portata.
- Verificata eliminazione reale di tutti gli attaccanti a 298,1 secondi simulati su Canvas/WebGL; 37 difensori superstiti. Logica P95 circa 1 ms, picchi grafici WebGL ancora aperti e profilati in `getError`.
- Base pubblicata `9e1b6a5`; nuove modifiche nel working tree, nessun nuovo commit/push/deploy. Roadmap invariata.

## 2026-10-20 — Terzo audit: Canvas, percorsi e assalto

- Aggiunti [audit round 3](../movement-collapse-performance-audit-2026-10-20.md), benchmark browser e regressioni dei percorsi cooperativi.
- Cache delle macerie Canvas ferme e brigata con budget condiviso, priorità rotante e collisioni rispettate anche quando una rotta fallisce. Corretto il blocco al pozzo dovuto a tangenti non rilevate dal campionamento.
- Verificati cavaliere/cinque squadre in salita e discesa e 20 assalitori con combattimento, su Canvas/WebGL e con rendering continuo. Documentati i residui: primo disegno Canvas ancora fino a 3 s, caduta attiva e intervalli RAF variabili. D-036 e stato aggiornati; nessun rilascio.
- Batteria completa 55/57 suite PASS, con i due fallimenti sorgente preesistenti; sintassi e whitespace PASS.

## 2026-10-20 — Secondo audit: incendio, distruzione e stanze

- Aggiunti [audit round 2](../fire-collapse-cutaway-performance-audit-2026-10-20.md) e benchmark con incendio esteso, crolli, cutaway, brigata e incendio naturale fino alla distruzione delle case.
- Eliminati i disegni sincroni e le invalidazioni per i soli HP; richieste visuali raccolte dal ciclo comune; macerie ferme su buffer GPU e superfici/arredi del cutaway nella cache esistente.
- 54/56 suite locali PASS, due fallimenti preesistenti; dichiarati i residui su Canvas, pathfinding della brigata e composizione. Working tree locale senza rilascio. D-035 e stato aggiornati; roadmap invariata.

## 2026-10-20 — Audit locale completamenti e freeze

- Riprodotti e profilati i picchi al completamento di torri/portali su main `996b4a4`; aggiunto [audit ripetibile](../construction-performance-audit-2026-10-20.md).
- Sul branch locale `fix/construction-completion-perf`: strade differite con generatori esistenti, cache del catasto preservata quando possibile e lettura errori WebGL2 dopo fence pronta.
- Aggiornati contratto D-034 e stato con distinzione fra codice locale, prove e problemi già presenti su main. Priorità e milestone della roadmap invariate; nessun rilascio.

## 2026-10-20 — Chiarimento definitivo: gradone verticale color muro

- Recepita la correzione esplicita: collina naturale invariata; terrazzamento verticale color muro con piano superiore piatto.
- Eliminata completamente l'inclinazione; migrazione dei terrazzamenti inclinati già salvati. Mesh WebGL2 ritagliata al perimetro e chiusa con facce verticali.
- Dieci controlli dedicati, inclusa verifica della mesh contro rampe spurie, buchi e sovrapposizione del suolo.

## 2026-10-20 — Scarpata murata spiovente (interpretazione superata)

- Sostituito il bordo quasi verticale del terrazzamento murato con una scarpata inclinata, larga almeno 1,25 U e proporzionale al dislivello.
- Allineata la scarpata alla palette laterale delle mura; il piano superiore resta terreno calpestabile.
- Aggiunta migrazione dei terrazzamenti già persistiti e portata la regressione dedicata a 9 controlli.

## 2026-10-19 — Terraforming con ghost e terrazzamento murato

- Implementato sul branch `terraforming` (commit `fa9ef0d`) il terreno modificabile con scavo/innalzamento e il terrazzamento murato, entrambi anticipati da ghost non distruttivo.
- Reso vincolante il divieto di sovrapporre un terrazzamento murato a un altro; aggiunto magnete bidirezionale fra bordo del terrazzamento e faccia del muro, compensando metà dello spessore.
- Integrata la quota modificata nel contratto comune del terreno, nel rendering Canvas e nella mesh WebGL2, con persistenza dentro `State.relief` e invalidazione solo al commit.
- Verifica locale: intera batteria `qa/*.cjs` PASS, 7 controlli Terraforming, sintassi JS e whitespace PASS; prova Chromium via HTTP di ghost, rifiuto sovrapposizione, reload e muro a filo PASS.
- Stato distribuzione: branch soltanto; `main`, PR e deploy non modificati

2026-10-19 — clay: palette DEV Stone/Clay

- Aggiunto selettore globale DEV con visualizzazione alternativa mattone/tegola e piani terra delle case L2–L4, colori condivisi tra Canvas e WebGL2, preference locale e invalidazione della scena; nessun cambiamento economico o all'integrità.
- Aggiunta regressione e workflow GitHub Actions dedicata alla branch `clay`, preservando la suite `Civil`; [CI 39271126852](https://github.com/erykwest/CONQUER/actions/runs/39271126852) **PASS** sulla HEAD `bbe5a27`. Corretto il mock degli annessi civili nella QA industriale, senza alterare il runtime.

## 2026-10-19 — clay: nuove istruzioni di sviluppo (solo Markdown)

- Creato ramo `clay` dalla HEAD di `Civil`, senza introdurre modifiche al codice o merge verso `main`.
- Preparati [`docs/CLAY-DEVELOPMENT.md`](../CLAY-DEVELOPMENT.md) e [`docs/CLAY-REGRESSION-PLAN.md`](../CLAY-REGRESSION-PLAN.md) con specifiche di Cava argilla entro 6 U, materiali e costi alternativi, palette, integrità all'80%, migrazioni e QA.
- Aggiornati indice, decisioni, backlog, stato ed economia come **design non implementato**. Nessuna nuova suite runtime eseguita.

## 2026-10-19 — Civil: guida tecnica per sviluppo annessi

- Aggiunto [`docs/CIVIL-ANNEX-DEVELOPMENT.md`](../CIVIL-ANNEX-DEVELOPMENT.md) sulla branch `Civil`: stato reale del catalogo, differenza cimitero intrinseco / birreria costruibile, punti di estensione nei moduli, vincoli Voronoi e placement, renderer, persistenza, test, criteri di completamento e decisioni da prendere prima di sviluppare meccaniche economiche.
- Inserito un collegamento dalla piramide del contesto. **Solo documentazione; nessuna nuova funzione di gioco introdotta da questo commit.**

## 2026-10-17 — Civil: cimitero L1 e birreria L2

- **Chiesa L1:** cimitero automaticamente incluso nella proprietà; area di sepoltura ricavata dal lotto Voronoi, riserva anti-sovrapposizioni e segnali tombali 2D/3D. È parte del lotto, non un annesso collocabile manualmente; in lotti troppo stretti rimane senza area fisica fino a spazio disponibile.
- **Taverna L2:** nuova estensione `brewery` nel menu annessi, posizionabile vicino all'edificio madre e all'interno del lotto. Solo skeleton visivo e dati, senza produzione di birra.
- Catalogo: 14 voci totali (13 costruibili + cimitero intrinseco). Corretto anche il filtro di migrazione dei figli orfani nel caricamento dei salvataggi.
- Verifica: [GitHub Actions 39033162718](https://github.com/erykwest/CONQUER/actions/runs/39033162718) PASS, compresi test di lotto Voronoi reale, limiti L2 e collisioni. Nessun merge in `main`, nessun collaudo browser.

## 2026-10-17 — Civil: skeleton degli edifici annessi

- Catalogo di 12 annessi con relazione strutturale `parentId`, collocabili dal pannello chiesa, taverna e mercato. L1–L3 sbloccano categorie, non creano automaticamente i figli.
- I figli di chiesa/taverna usano il lotto Voronoi del padre; le estensioni del mercato occupano spazio pubblico entro 9U e rispettano proprietà private e collisioni. Eliminazione padre→figli, blocco rotazione padre con figli, migrazione file salvati.
- Placeholder geometrici Canvas/WebGL2, hit test, navigazione e ombre; nessuna nuova simulazione economica o gestione ospiti. Regressione dedicata `qa/civic-annex-regression.cjs` nella CI `Civil` ([ultima CI verde, run 39023749740](https://github.com/erykwest/CONQUER/actions/runs/39023749740), inclusa la protezione dei lotti privati).
- Solo branch `Civil`; QA browser/visiva non effettuata.

## 2026-10-17 — Civil: lotti di pertinenza e skeleton Piazza

- **Branch `Civil` da `main`**: riusati Voronoi, bordi e accessi esistenti per assegnare lotti di pertinenza a chiesa e locanda; il mercato ne rimane escluso.
- **Skeleton sviluppo L1–L3**: `civicLevel` per chiesa, locanda e mercato; aggiunta Piazza `plaza` 5×5 U con varianti `paved`, `fountain`, `garden` e tre livelli, con Builder, persistenza e mesh Canvas/WebGL2. Strade e pedoni possono attraversare la piazza.
- **Prove:** syntax check dei moduli modificati, verifica geometrica isolata su due lotti civici con impronte contenute; nuove regressioni Urban e Builder incluse nella CI `Civil skeleton regression` ([primo run verde](https://github.com/erykwest/CONQUER/actions/runs/39021863368)). I successivi push vengono verificati dallo stesso workflow; collaudo browser manuale ancora aperto.
- **Confine intenzionale**: nessun bonus economico/sociale, nessuna espansione funzionale delle routine; `main` non modificato.

## 2026-10-16 — Diagnosi condivisa /main e /camp: crescita bloccata dalla pianificazione arteriale

- Individuato su `main` il medesimo blocco di crescita già corretto su `camp`: la ricerca in background delle quattro strade perimetrali impediva lo spawn delle case, anche sulle arterie completate.
- Preparata [PR #52](https://github.com/erykwest/CONQUER/pull/52) su branch `fix/main-growth-during-road-planning-20261016` dal `main` `39caf15`: spawn sulle strade già pronte e impulsi di crescita non consumati in assenza di percorsi utilizzabili.
- Comandi militari `main`: messaggi espliciti per distanza cavaliere 16U, percorsi non traversabili e simulazione in pausa; non è stato rimosso il vincolo tattico.
- [CI 38948914788](https://github.com/erykwest/CONQUER/actions/runs/38948914788) **PASS**; verifica browser/partita persistita ancora aperta. `main` e produzione non modificati.

## 2026-10-16 — Correzione dei contratti di danno negli assedi

- Recepita una **correzione esplicita**: gli **attacchi ordinari delle unità** e le **frecce** non danneggiano mura o torri (**D-031**, S-05/S-16); eventuali danni strutturali richiedono una sorgente compatibile, non un attacco generico.
- Definita la **doppia durabilità** per gli accessi con torre-porta: un valore per la struttura della torre, un valore per il **portone** (**D-032**, S-25). Gli impatti contro un componente non riducono automaticamente l'altro; distruggere il portone non equivale a distruggere la torre.
- Precisati i requisiti degli **arieti** (S-22, bersaglio portone) e delle **fiaccole** (S-24, incendio sul componente), e aggiunti criteri di accettazione e QA a livello di specifica. Le regole di vulnerabilità delle singole tipologie di attacco al portone rimangono da dettagliare.
- **Solo documentazione:** nessuna modifica alla simulazione o al rendering, nessuna QA runtime eseguita; roadmap e stato di avanzamento delle milestone invariati.

## 2026-10-16 — Riconciliazione piramide con main e bilancio settimanale

- **Base verificata:** `main` al commit [be14ccf](https://github.com/erykwest/CONQUER/commit/be14ccf521269cd50e36104dd6192f94c6729f99) (16/10, 15:16 UTC); aggiornati ingresso, stato, roadmap, decisioni e backlog. Questa operazione è **solo documentale**: nessuna nuova QA runtime/browser eseguita.
- **Merger reali 13–16/10:** economico/industrie [PR #22](https://github.com/erykwest/CONQUER/pull/22); base fortificazioni/logistica e Mastio [PR #21](https://github.com/erykwest/CONQUER/pull/21); refactor castle/render/population/app [PR #38](https://github.com/erykwest/CONQUER/pull/38); foreste e attraversamenti [PR #39](https://github.com/erykwest/CONQUER/pull/39)/[PR #42](https://github.com/erykwest/CONQUER/pull/42); ambient light [PR #43](https://github.com/erykwest/CONQUER/pull/43); Nightlight [PR #47](https://github.com/erykwest/CONQUER/pull/47); minimappa e LOD **mergiati** [PR #44](https://github.com/erykwest/CONQUER/pull/44) al commit [2e7582d](https://github.com/erykwest/CONQUER/commit/2e7582d33575fcbdfa76605a08b09746327457c9).
- **Renderer:** WebGL2 scena/castello [db6857c](https://github.com/erykwest/CONQUER/commit/db6857c2af21b4010077107876f59cc300374697), poi impostato come default con fallback Canvas [cc6830a](https://github.com/erykwest/CONQUER/commit/cc6830ac2b61d6a0769a4e0a9302ab639295caf0). Non esiste prova qui di import glTF completo o parità visiva in tutte le funzioni.
- **Urban e rilievi:** lotti/tetti/facciate [d3ca98e](https://github.com/erykwest/CONQUER/commit/d3ca98e6dc1d75d651aade3af6bfffa1585e4e48), biomi [ee671e6](https://github.com/erykwest/CONQUER/commit/ee671e6f8af97a5dd3f55be72122a186ecb26ef9), continuità pedemontana e soglie neve/pini [be14ccf](https://github.com/erykwest/CONQUER/commit/be14ccf521269cd50e36104dd6192f94c6729f99). Materiali `urban` ancora da riconciliare separatamente.
- **Branch e backlog:** `main...urban` diverged **+97/-24**; `main...sync/urban-main-2026-10-16` **+78/-24**; [PR #19](https://github.com/erykwest/CONQUER/pull/19) ancora aperta. Priorità invariata: calendario campi ↔ ledger, unico inventario economico/costruttivo, output miniera e vertical slice di assedio prima di nuove grandi feature.
- **Correzione della documentazione storica:** i paragrafi sottostanti che dicevano «PR #44 aperta» descrivono uno snapshot precedente nella giornata del 16/10, **non** lo stato corrente.

## 2026-10-16 — Acquisizione suoni Pixabay / Drive

- Importata come quarto digest la conversazione del 14/10 [Valuta suoni Pixabay](sources/PIXABAY-SOUNDS-2026-10-14.md); registrata SRC-CHAT-006 in [EXTERNAL-SOURCES](EXTERNAL-SOURCES.md).
- Conservata decisione esplicita **ambienti stagionali/meteo + effetti selezione/zoom ≥30%**; chiarita la proposta di tre canali sonori, fades e numero massimo di fonti contemporanee.
- Inventario **storico riferito dal thread**, non audit corrente: **24 MP3 su Drive**, 10 ambienti e 14 effetti, con possibili nomi duplicati di pioggia. Qualità, loop, licenze individuali e runtime non verificati; **nessun audio importato in Git**.
- Roadmap, codice e deployment invariati.

## 2026-10-16 — Importazione trascrizioni e prove Git

- Letti gli export **ECONOMY (12–13/10)**, **Direzione animazioni/audio (14–15/10)** e **Minimappa LOD (15/10)**; creati tre digest in [sources](sources/) anziché pubblicare le chat integrali.
- Aggiornato [registro fonti](EXTERNAL-SOURCES.md): SRC-CHAT-001/002/005 **LETTO**, SRC-CHAT-003/004 **IN ATTESA DI TESTO**. Un allegato non pertinente è stato escluso.
- Verificato stato repository: economia presente su `main` con merge storico [2b8e8239](https://github.com/erykwest/CONQUER/commit/2b8e8239d2009fd813b92ff8f7e18e05bfb625b7); minimappa e LOD in **PR #44 ancora aperta**. Nessun runtime test eseguito per questo import.
- Consolidati i contratti: economia L4 aggregata; quote vendita e obiettivi scorte; orari annuali/mensili/settimanali; differenza fra **design miniera→metallo** e **codice main miniera→pietra** ancora aperta.
- Registrati stato cache Bitmap/WebGPU, asset PNG locali non verificati, opzione prototipo 3D vs sprite, animazioni procedurali e creazione musica Suno Pro (uso/licenze da controllare).
- Roadmap **invariata nel percorso principale M0–M3**; introdotta soltanto una traccia trasversale a basso rischio per leggibilità/benchmark, senza promettere conversioni 3D o audio già disponibili.

## 2026-10-16 — Inizializzazione piramide

- Creato punto d'ingresso a più livelli per vision, roadmap, stato, decisioni, backlog e protocollo.
- Recuperato il backlog P0–P3 Builder/Manager già su main, **senza ricopiarne tutte le checklist**.
- Integrati temi inter-sistemi discussi: economia feudale, carovane, combattimento, routine popolazione, difesa, assedi, ambientazione e pubblicazione.
- Registrati i conflitti da risolvere prima del prossimo ciclo: **miniera stone/metal, calendario agricolo, ledger vs risorse costruttive, branch main/urban divergenti**.
- Baseline documentale: `main` **9b7d05db597b592b78c9b4647181cb39f2cb2a9d**. Ricognizione statica: **non certifica l'esecuzione dei test**.

## Modello per le prossime righe

```m

YYYY-MM-DD — [evento]
- Roadmap: Mx → My (motivo).
- Stato: ID, branch, commit e QA [PASS/FAIL/NON ESEGUITA].
- Decisioni: D-xxx / O-xxx risolto (link).
- Scope: aggiunte, rimozioni o rinvii con motivazione.
```

Non archiviare nuove idee indistintamente come «implementazioni»: mantenere separati backlog, decisioni e prove.

## 2026-10-16 — CAMP (branch `camp`, non integrato)

- **CODICE / BRANCH**: percorso isolato `/camp` con pulsante per ciascuna stanza caserma; gestione armigeri in squadre da cinque entro capacità stanza, salvataggio locale indipendente.
- **CODICE / BRANCH**: al tramonto squadre entro zona gialla richiamate lungo percorsi validi alla propria caserma, squadre fuori zona accampate sul posto (tenda e braciere per unità, un solo soldato di guardia visibile). All'alba ripristino delle squadre. Nessun cambio a `/urban`.
- **CODICE / BRANCH**: cutaway caserma sincronizzato con le truppe effettivamente rientrate, nessun soldato fittizio in stanza vuota.
- **VERIFICA DA ESEGUIRE**: test browser su percorso, UI mobile, ritorni ostacolati, campi in elevazione, salvataggi e rendering WebGL2/Canvas; le sorgenti da sole non dimostrano QA superata.


### CIRCLE — 2026-10-28
2026-10-28 — `circle` branch: add isolated defensive-compartment model and QA fixture. Not integrated in gameplay; QA not executed.


### 2026-10-29 — CIRCLE — branch `circle`
- Motore di riconoscimento topologico indipendente dalla navigazione: rasterizza mura/palizzate/torri/porte/built sections realmente costruite e ostacoli naturali effettivamente invalicabili. Identifica cerchie e compartimenti laterali, profondità, portali e ingresso del Mastio. Tiene aperta la distinzione tra accesso e conquista.
- Hook runtime `window.ConquerCircle`, caricamento in `index.html`, invalidazione su variazioni topologiche e cantieri completati, test topologia 11/11 e adapter runtime 5/5 PASS nel harness JavaScript isolato.
- Limitazioni: non cablato a IA civile, occupazione militare, scorte economiche reali o overlay; test browser/Node CLI non eseguiti; `main` invariata.


### 2026-10-29 — /circle — stati militari dei compartimenti (branch `circle`)
- Introdotto `src/circle/defensive-control.mjs`, valutatore deterministico di `secure`/`alert`/`threatened`/`infiltrated`/`invaded`/`contested` basato su nemici e difensori presenti realmente, inclusi combattimenti sui camminamenti. `captured` non viene attribuito automaticamente.
- Collegato a `ConquerCombat` via `window.ConquerCircle`; aggiornamenti periodici e su modifiche esplicite, transizioni evento, riepilogo nel pannello Combat. Corretta sincronizzazione quando si cancellano i nemici o si disegnano allarmi a gioco fermo. Allineato il vocabolario degli stati dello skeleton. `ConquerSiege.breach` segnala il segmento a `ConquerCircle.markBreach`: il vecchio settore rimane temporaneamente `compromised` (non conquistato), può diventare `invaded` e ritorna settore ordinario dopo la ricostruzione; salvare l'identità tra sessioni resta fuori scope.
- Verifiche: 43/43 test isolati PASS e parsing JS dei moduli runtime; Node CLI e prova browser NON eseguiti. Nessuna modifica a `main`.


### 2026-10-29 — /circle: conquista e approvvigionamenti (branch `circle`)
- Integrati `src/circle/defensive-logistics.mjs`, `ConquerCircle.tickOccupation` e `ConquerSiege.captureCircleSector/releaseCircleSector/circleStoreInventory`: conferma conquista dopo 0,5 giorni di controllo nemico incontrastato; riconquista simmetrica dopo 0,5 giorni in controllo difensore.
- Magazzini veri delle strutture fortificate: deposito prioritario all'interno, materiali con capienza condivisa, riserva globale `siege.stock` autoritativa; perdita one-shot per ogni stanza in compartimento conquistato; riconquista non rimborsa i viveri persi. Capacità delle stanze conquistate sospesa. Facciata interna delle `built` usata per assegnare il settore.
- Salvataggi: record di cattura e stanze perdute all'interno di `State.siege.circle`; ripristino in `ConquerSiege.restore`, compatibile con il payload locale/cloud. La mappa riporta i compartimenti conquistati anche dopo salvataggio di una breccia; una suddivisione successiva non segna automaticamente tutti i settori eredi come conquistati.
- QA: 65/65 test isolati PASS inclusi i moduli veri di assedio e controllo, syntax checks PASS; Node nativo, CI e test browser ancora non eseguiti. `main` invariata.


### 2026-10-29 — CIRCLE QA GitHub Actions
- Creato workflow `.github/workflows/circle-regression.yml` per test Node.js 22 e syntax checks ad ogni push rilevante su `circle`. [Run #40912609993](https://github.com/erykwest/CONQUER/actions/runs/40912609993) su codice `68533977`: **PASS 65/65 test**. Restano da eseguire smoke test browser/UI e profiling dinamico.


## Campi L2 — 05/11/2026

Branch fix/fields-l2-only — scelta utente campi solo L2, sincronizzazione ledger e figure, regressioni su esclusione L1 e prenotazioni L2. Chiusura residuo jobmanager e pulizia dopo merge.

## 2026-11-11 — Integrazione urgente figure-billboards (pre-merge)

Recuperati i cinque commit residui 31cb32d, 2408397, 8e541fd, e4b06cc, 0ff543d sulla base main e4230db. La parte navale precedente era già in #150. Civili, lavoratori, carpentieri e marinai entrano nel depth buffer World3D; atlante 2048 con caselle 64px, 1024 posti, pose condivise, riuso LRU e upload incrementale. Conservati LOD militare, addOutbuilding, ingresso del mastio, arte e guarnigioni. Recuperati layout TEST, cache accesso pozzi, traslazione mesh navi, indice spaziale ostacoli e Trabucco DEV con scenario QA.

QA locale: 165 regressioni deterministiche PASS. Aggiunta prova browser sul painter reale dei civili, occlusione da murature, riuso atlante, picking militare e fallback Canvas; inserita nel workflow Main fixes. Audit Lab completo: 1473 render, 0 errori; rivisti Popolazione, Truppe e confronto browser dietro la torre. Firme di queste categorie invariate; annotata la revisione nella baseline, senza accettare i 184 cambiati locali o i 15 stati tetto nuovi estranei a questa integrazione. Prova browser dedicata PASS. CI remota da completare prima del merge. Nessun nuovo modello, nessuna modifica alle priorità ROADMAP. Restano i limiti originari del Trabucco: non persistito, serventi colpibili solo via API, munizioni non simulate.


10/11/2026 — ECO-FIL-01 fase 1 (`feature/eco-fil-01-miniera-metallo`): la miniera produce metallo (1 al giorno con 2 L2) invece di pietra, migrando i salvataggi. Etichetta Builder, Wiki e catalogo aggiornati. Suite economia locale PASS, CI da verificare. ROADMAP invariata nei contenuti: la voce M1 «scegliere output `mine`» è ora implementata sul branch. DECISIONS invariata: D-ECO-FIL-261110 copre già questa fase.

10/11/2026 — ECO-FIL-01 (`docs/filiere-produttive`): specifica approvata delle filiere produttive. Prevede:
- miniera → metallo;
- lana, pelli e latte (con il casaro) dagli allevamenti;
- ricette e consumo delle botteghe L3, senza importazioni;
- correzioni dei mestieri: falegname su archi e lance, sarto su abiti, pellettiere su pelli;
- cinque armi con domanda civile e officina del castello;
- affumicatore, birra della taverna e vigneto collocabile.

Nessun codice. Aggiornati BACKLOG, STATUS e DECISIONS (D-ECO-FIL-261110); ROADMAP invariata (la voce M1 «scegliere output `mine`» resta, ora decisa, da implementare).

09/11/2026 — `feature/arte-graphics` (pre-merge): parte grafica di ARTE. Generatore `tools/blender/build_art.py` e registro `ConquerArtModels` con 19 archetipi (quadri e arazzi in due taglie, busto, statua in marmo/pietra/bronzo, santo ligneo in tabernacolo) e catalogo dei metadati; Asset Lab con tre famiglie «Opere d'arte». Ancoraggi a parete e a pavimento calcolati per ogni stanza del cutaway (`artSlots`, `artFits`), senza esporre opere né cambiare le stanze. Nuova `qa/art-regression.cjs`. ART-251105-01 fatto per la parte grafica, ART-251105-02 per gli slot; commissione, inventario e ricollocazione restano aperti. Poi: colori parametrici delle opere (forme fisse, colori a commissione), con slot colore nel catalogo, `src/art-colors.js`, applicazione nel cutaway (`artWorkFaces`) e selettore «Colori della commissione» nel Lab. Nuova decisione D-ART-COLORS-261109; ROADMAP invariata.


05/11/2026 — `feature/tower-inner-roof`: BC-251105-05, tetto interno dentro i merli delle torri in pietra T2+ (variante `innerRoof`), nel Builder, nel 2.5D, nel 3D e nel Lab. Piramide: STATUS, BACKLOG, feature-backlog. ROADMAP e DECISIONS invariate: nuova variante estetica, nessun contratto cambiato (le stanze sotto il tetto restano legate al tetto a falde).
09/11/2026 — CI P2.4 (`perf/ci-p24-specialist-test-ownership-20261109`): rimosse 9 invocazioni test duplicate da Codex Wiki, Main fixes e CAMP, mantenendo owner di regressione in Runtime integrity e settlement-qa (always-on PR). Codex Wiki mantiene Playwright e filtri dei suoi check browser, Main fixes mantiene WebGL/render e UI/Combat, CAMP conserva animali e pattuglie. Aggiunta guardia P2.4 in `qa/ci-p1-regression.cjs`; suite completa P0 e tutte le baseline/test immutate.


## 2026-11-15 — Integrazione PR #199 (pre-merge)

Riallineata UI2 quickfix alla main 6c5ac79; conflitto solo nel diario, mantenute entrambe le voci. PASS locale Builder menu, 5 runtime-integrity test, export Wiki fresco. Browser Chromium PASS: Argilla, barre senza sovrapposizioni a 1024/1180/1440px, saved/error/unsaved (anche errore cloud), nessun pageerror. CI del nuovo HEAD da verificare prima del merge. ROADMAP e DECISIONS invariate: nessuna nuova regola di simulazione.


## 2026-11-15 — Integrazione PR #162 dopo UI2 (pre-merge)

Riallineato il branch regionale alla main a0ed0c7, preservando FIELD-LEND #212 e UI2 #199. Merge automatico senza conflitti di codice; regole regionali e limiti gia documentati invariati. Verifica finale affidata alla CI del nuovo HEAD (suite completa, Sea and pier, browser e Asset Lab) prima dello squash. ROADMAP e DECISIONS invariate rispetto alla PR: nessun requisito aggiunto in integrazione.
