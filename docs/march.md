# CONQUER — MARCH (modalità attacco)

Stato: **skeleton V0 su branch feature/march-skeleton**, 30 ottobre 2026.
Pagina: /march/ (file march/index.html). Non è un nuovo motore economico o un nuovo mondo persistente.

## Decisioni di design approvate

- Il giocatore può controllare una compagnia militare itinerante, anziché gestire direttamente un feudo.
- La compagnia si sposta nella World Map; raggiungendo un feudo ostile può razziare o assediare.
- **L'invasione è interrompibile in qualsiasi momento**: razzie e danni parziali rimangono anche quando l'esercito riparte.
- Espugnare il castello non implica annetterlo. **Conquista e amministrazione sono volontarie**.
- La campagna militare può proseguire dopo la conquista di uno o più feudi.
- I due stili di gioco usano lo **stesso stato persistente** del mondo quando World/Feudal sarà integrato.

## Decisione di design 14/11/2026 — INVASO vs SOTTO ASSEDIO (solo futuro World/Feudal)

**DECISO:** distinguere semanticamente **invasione** del territorio e **assedio effettivo** del feudo. Razzia/presenza nemica sul territorio non equivalgono automaticamente a blocco postale dell'assedio.

- **INVASO:** ogni **nuova invasione del territorio** innesca automaticamente la **partenza di un messaggero d'allarme** quando consentita dallo stato del mondo, senza comando manuale. Il **messaggero base** è diretto al **governante del territorio, se fisicamente assente**; gli avvisi al **signore superiore** e agli **alleati** sono invece **due flussi automatici aggiuntivi configurabili separatamente** (vedi sotto). Recapito nei tempi simulati. Non applicare il divieto d'assedio sulla sola base dell'invasione. **APERTO:** che fare se il governante è presente, percorso, rischi e intercettazioni durante l'invasione; il superiore non è fallback implicito.
- **SOTTO ASSEDIO:** il feudo **non può far entrare né partire messaggeri ordinari**, quindi nessuna consegna di messaggero in ingresso. I **piccioni possono invece uscire e non sono intercettabili**, mantenendo requisiti del canale e tempi di trasporto simulati.
- La distinzione deve essere applicata dal **server autorevole**, non solo dalla UI. Il blocco di assedio riguarda **partenze e ingressi**; per i messaggeri già in viaggio è **deciso il divieto di entrare/consegnare**, ma **aperto** se attendono all'esterno, deviano o tornano.
- Transizioni tra invasione e assedio, **criteri e ambito delle due allerte aggiuntive configurabili** (verso superiore e alleati), prerequisiti piccionaie, costi/ETA, ordini remoti e fog of war restano da specificare. **Proposta tecnica:** un allarme per **evento d'invasione distinto**, non ogni tick/retry. Se la partenza è già vietata da assedio, non forzare il messaggero. Non dedurre piccioni disponibili senza rete operativa.

**DECISO — impostazioni separate di allarme per attacco:** il signore interessato alla ricezione degli avvisi può configurare **«Allerta sempre il signore in caso di attacco»** e **«Allerta sempre gli alleati in caso di attacco»**. Il primo invia una comunicazione aggiuntiva al superiore feudale; il secondo agli alleati della campagna. **Non** sono una scelta esclusiva e **non** sostituiscono il messaggero base per l'invasione quando il governante è assente. **APERTO:** regola precisa per l'evento «attacco» (non necessariamente coincidente con invasione), titolarità e ambito dei flag, messaggero/piccione e criteri di selezione degli alleati. Nessun bypass del blocco d'assedio.

**DECISO (15/11/2026) — messaggeri terrestri alternativi:** se non ci sono **cavalli disponibili**, il messaggio o l'**allarme automatico d'invasione** può essere trasportato da **un messaggero a piedi**, anziché a cavallo, purché un vettore terrestre e una via siano disponibili. La consegna richiede **tempo di viaggio simulato** appropriato al vettore; non inventare velocità, costi o ETA numeriche. Durante **assedio**, il blocco di entrata/uscita vale per **entrambi**: a piedi **non** significa poter attraversare le linee d'assedio. I piccioni operativi conservano le proprie regole. Il prototipo di posta non prova che questa opzione sia già integrata nel motore multiplayer.

**IMPORTANTE:** lo skeleton MARCH V0 descritto sotto non implementa questo blocco postale. Il suo stadio `siege` è un riferimento di progettazione, non prova dell'integrazione multiplayer. Tracciamento: [SRS mobile v0.14](https://github.com/erykwest/CONQUER/pull/222), [Remote Control](REMOTE-CONTROL-SCOPE.md) e D-SIEGE-COMMS-261114.

## Movimento strategico standard — decisione 15/11/2026

Nel futuro motore condiviso World/Feudal, la **fanteria standard** stabilisce la velocità base **1×**. Nella stessa tratta e a parità di condizioni: **messaggero a piedi 1×**, **cavalleria standard e messaggero a cavallo 2×**, **carri mercantili, di rifornimento e degli immigrati 1,5×**.

Questi sono **rapporti di velocità strategica**: non stabiliscono né una distanza assoluta/giorno né la velocità di animazione o del Combat tattico. Un allarme d'invasione che deve partire a piedi perché non ci sono cavalli viaggia a **1×**, non a 2×. In assedio, il blocco degli ingressi e delle uscite si applica a entrambi i messaggeri terrestri.

**NON ANCORA INTEGRATO:** lo skeleton MARCH attuale non costituisce il modello autorevole della World Map; le durate locali e convenzionali dei convogli e della branch `messages` dovranno convergere sul riferimento `V_fanteria`. [Scope remote control §3g](REMOTE-CONTROL-SCOPE.md), [SRS mobile v0.15](https://github.com/erykwest/CONQUER/pull/222).

## Cosa contiene concretamente lo skeleton

- Interfaccia HTML autonoma, mappa schematica a celle, quattro feudi **fixture demo**.
- Compagnia con roster statico, rifornimenti e capacità di bottino; ordini di marcia a tappe.
- Stato operazione: approach → raiding e/o siege → breached (esito ricevuto) → conquer o withdraw.
- Razzia che sottrae da scorte effettive **della fixture**, accumula bottino, registra danni civili parziali.
- Ritiro in qualsiasi fase; nessun reset dei danni/scorte, nessuna conquista per semplice assedio.
- Conquista consentita **soltanto** dopo esito di assalto favorevole (in V0: bottone esplicito di test).
- Save/load locale separato: chiave browser conquer.march.prototype.v1; non tocca il save del Builder.
- Regressione qa/march-regression.cjs: route, razzia, ritirata, assedio, annessione facoltativa, persistenza.

## Confine tecnico — ciò che NON è ancora collegato

1. **World/Feudal:** la mappa 9×7 è *solo un mock*. In futuro servirà un adapter che legga ID, coordinate, terreno percorribile, proprietari e scorte dai feudi reali, senza generare una seconda mappa.
2. **Combat:** il roster V0 è un dato di scenario, non un insieme di unità e perdite reali; non esiste ancora il passaggio World → Combat.
3. **Siege:** nessun risultato inventato. Dal 17/11/2026 (branch `feature/reverse-siege`, D-ATTACK-261117) il pulsante **«Assalto tattico ▸»** apre `/assedio/`: la battaglia si gioca nel motore ConquerCombat/ConquerSiege con il giocatore al comando degli assedianti e l'IA che difende, e l'esito (vittoria, sconfitta, ritirata, con le perdite reali) torna a MARCH tramite `ConquerMarch.applyAssaultOutcome`. Il castello è per ora Portoreale (`layouts/TEST.json`) per tutti i feudi. Il comando «Esito assalto: successo (TEST)» resta come scorciatoia di sviluppo. Attesa, fame e resa automatica rimangono assenti.
4. **Economia:** scorte e danni delle fixture appartengono solo allo scenario MARCH; in produzione l'autorità sarebbe il ledger del feudo e l'integrità localizzata delle strutture. Non duplicare stock reali in un secondo motore.
5. **Camp/strutture:** bivacco, accampamento e macchine d'assedio devono riusare i sottosistemi già presenti e il lavoro dedicato, non queste fixture.

## Contratto proposto per la prossima integrazione

- Company: id, ownerId, commanderId, rosterRefs, position, route, carriedStock, provisions, morale.
- MilitaryOperation: id, companyId, targetFiefId, stage, startedAtDay, siegeRef (facoltativo).
- Eventi del dominio condiviso: movement-arrived, raid-resolved, siege-started, assault-resolved, operation-withdrawn, fief-annexed.
- **raid-resolved** registra delta di inventario e danni strutturali/civili in una transazione del feudo; **operation-withdrawn** cancella solo i comandi dell'operazione, non i suoi effetti.
- **assault-resolved(victory)** non cambia owner; **fief-annexed** è un comando esplicito successivo.
- Persistenza e velocità del mondo condivise, inclusa simulazione fuori vista; il layer MARCH legge e invia ordini, non ricrea l'economia.

## Evoluzione P2: motore di campagna (15/12/2026)

Lo skeleton descritto sopra resta il **prototipo V0, invariato** (`march/engine.js`, `march/ui.js`, `qa/march-regression.cjs`). Il contratto proposto prende forma nel nuovo **motore di campagna** `march/campaign-engine.js` (P2-a, issue #334, PRD #333), in main con PR #342 (21/12/2026):

- la *Company* diventa l'**esercito** (fazione, regione, reggimenti, provviste, morale, ordine); i feudi `player|enemy` diventano **insediamenti** con `factionId`, guarnigione e scorte;
- marcia fra regioni a punti interi con i rapporti di velocità di questa pagina: applicati fanteria 1× e cavalleria 2× (l'esercito va al passo del più lento); carri 1,5× definiti ma non usati (nessun convoglio), messaggeri non simulati;
- un allarme `region-invaded` per **invasione distinta**, emesso subito (messaggero non ancora simulato);
- conquista sempre **volontaria**: il proprietario cambia solo con il seam `transferSettlement`, che chiamerà l'annessione di #336;
- `movement-arrived` già emesso; `raid-resolved`, `siege-started`, `assault-resolved`, `operation-withdrawn` e `fief-annexed` erano nomi riservati a #336, che ora li emette (vedi sotto).
- Battaglie (P2-b, #335, PR #345, in main): `battle-resolved` e `army-retreated` ora sono emessi (risoluzione automatica nella fase dopo il movimento, sconfitto in ritirata o distrutto); una battaglia vinta non cambia mai proprietario: la conquista resta volontaria.
- Assedio di campagna (P2-c, #336, PR #361): la *MilitaryOperation* prende forma nello stato v2. `id`/`targetFiefId` → `settlementId` (un assedio per insediamento, `settlement.siege`); `companyId` → gli eserciti con ordine `siege` (anche più d'uno); `stage` → `siege.stage`; `startedAtDay` → `startedDay`; `siegeRef` → seam futuro verso ConquerSiege. Stadi V0: `approach` = INVASO (derivato, non salvato), `raiding` = **rinviato** (nessuna razzia prima della breccia), `siege` = `blockade` (fame e resa per soglia configurabile), `breached` = `surrendered` | `stormed` (resa o assalto vinto, **senza** cambio di proprietario), `conquer` = comando `conquer` con `occupy` (annessione: `fief-annexed`, poi `settlement-transferred`) o `sack` (saccheggio: `raid-resolved`, proprietario invariato), `withdraw` = `withdraw` in ogni fase, con effetti che restano (`operation-withdrawn`). Il «reportAssaultVictory» di V0 diventa l'esito di un assalto, automatico o esterno (`battle-outcome` con `settlementId`). I cinque nomi di questa pagina sono emessi; nuovo solo `settlement-surrendered`. Lo skeleton V0 qui sopra resta invariato.

Specifica completa, API, scenario e limiti: [campaign.md](campaign.md).

## Criteri di accettazione per la V1 integrata

- Feudo danneggiato e saccheggiato conserva scorte e integrità nel Builder dopo ritirata.
- Assedio interrotto non causa resa/conquista retroattiva.
- Espugnazione + scelta «non annettere» lascia invariata la proprietà del feudo.
- Espugnazione + scelta «annettere» aggiorna un unico ownerId riconosciuto da World/Feudo e la compagnia continua a muoversi.
- Le perdite militari, gli assalti e il bottino provengono dai motori condivisi, con salvataggio unico e QA end-to-end.
