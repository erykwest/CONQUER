# CONQUER · Pose condivise, GPU e file ravvicinate

Verifica del 2 dicembre 2026 sul branch `perf/combat-gpu-animation`, PR #325. Codice misurato corrispondente ai file runtime di `067a46c2652e2907cefafba573a10434dcde1188`. La PR dipende dalla #324 e dalla #323.

Nei due confronti brevi alternati, gli FPS medi aggregati passano da **19,97 a 21,52**, variazione **7,79%**. L'1% low passa da **7,78 a 10,28 FPS**. Le due singole ripetizioni mostrano entrambe un aumento degli FPS medi e dell'1% low. La variabilità rimane alta e questi campioni non certificano 30 FPS stabili.

## Confronto finale

Ogni campione contiene 6 s di schieramento in pausa e poi **30 s simulati a 1×**. La tabella usa solo la finestra attiva. Le prove terminano al raggiungimento della durata. Gli aggregati riuniscono gli intervalli delle due ripetizioni per versione.

| Versione / prova | FPS medi | 1% low | Frame p50 / p95 / p99 ms | Tick p95 ms | Heap JS max campionato MiB |
| --- | --- | --- | --- | --- | --- |
| Controllo 1 | 19,22 | 7,45 | 49,80 / 81,90 / 103,70 | 5,20 | 139,05 |
| Ottimizzato 1 | 21,87 | 10,77 | 48,90 / 63,60 / 85,00 | 3,90 | 123,49 |
| Controllo 2 | 20,71 | 8,71 | 49,30 / 71,10 / 90,20 | 4,20 | 100,37 |
| Ottimizzato 2 | 21,17 | 10,00 | 49,20 / 69,50 / 87,80 | 4,70 | 204,61 |
| Controllo | 19,97 | 7,78 | 49,60 / 76,50 / 94,20 | 4,60 | 139,05 |
| Ottimizzato | 21,52 | 10,28 | 49,00 / 67,40 / 85,30 | 4,30 | 204,61 |

## Cambiamenti verificati

1. Pose complete condivise per vista, livrea e fotogramma. Il disegno Canvas usa una cache limitata a 512 immagini, così una posa già disponibile richiede un solo disegno bitmap per soldato. Il lampo del colpo è un attributo continuo del batch GPU.
2. Preriscaldamento delle tile GPU nei tempi liberi, con coda deduplicata. I combattenti entrano nel batch quando le pose vive sono pronte. Durante il preriscaldamento i due eserciti usano insieme il painter Canvas, con le stesse immagini e i collider per la selezione. Questo evita sia l'invio in blocco di nuove tile nel frame caldo sia un ordine incoerente fra le due fazioni. Cadute, sangue e figure speciali mantengono il proprio disegno procedurale.
3. Passaggi frontali vuoti e luci senza sorgenti saltano le copie superflue. Il controllo browser conta **una copia WebGL→Canvas** nella scena vuota o con figure servite dalla cache Canvas e **due** con il passaggio GPU popolato. I passaggi con geometria conservano l'ordine rispetto agli elementi 2D.

Il numero di comandi draw del solo contesto WebGL nella finestra attiva è compreso fra 4 al p50 e 4 al massimo nella versione ottimizzata. I disegni Canvas 2D non rientrano in questo contatore. I tempi CPU sono durate trascorse e comprendono eventuali pause e attese.

## Zoom e distanza fra le file

La verifica passa sia a riposo sia con la posa di attacco su **14 scale da 0,18 a 3**, comprese 0,379, 0,38 e 0,381. Gli ID, le tile e i 200 collider restano stabili nella scena riscaldata. Anche forzando il painter Canvas rimangono 200 collider e la selezione tramite il raggio della camera funziona. I marker nemici scalano con lo zoom e si attenuano gradualmente. Le immagini condivise usano una risoluzione canonica indipendente dallo zoom. Il controllo misura continuità delle ancore, identità e rappresentazione, con revisione delle schermate, senza certificare ogni possibile configurazione del mondo.

I fanti possono ora completare l'avvicinamento mentre sono già ingaggiati. Il limite fisico resta 0,30 U e il test di due file opposte arriva fra 0,299 e 0,40 U. Il controllo delle coppie a meno di 0,24 U restituisce zero nei campioni finali. La griglia iniziale standard dei confronti resta 0,90 × 1,15 U per mantenere confrontabilità. Una verifica separata, fermata a 10 s simulati, usa la griglia più compatta **0,36 × 0,40 U**. Questa prova qualitativa usa Chrome headless con il backend nativo registrato nei metadati e non viene inclusa nella tabella FPS.

Schermate conservate negli artefatti locali della consegna.

## Metodo e limiti

- 100 fanti individuali contro 100 fanti identici, 8 HP e profili originali, seed 12345, terreno aperto piano, estate, giorno e sole forzati, camera fissa, zoom 1,65, nebbia tattica disattivata. Il motore reale decide percorsi, attacchi, danni e morti. Il passo viene dal ciclo del gioco.
- Chrome 158.0.8127.89 visibile, viewport 1440×900, DPR 1, ANGLE Intel Iris Xe via Direct3D 11. Browser e profilo temporaneo nuovi per ogni campione. Richieste esterne bloccate. Dati del backend e hash dei sorgenti sono conservati per ogni prova.
- Ordine di esecuzione alternato controllo 1, ottimizzato 1, controllo 2, ottimizzato 2. Il controllo parte da c1205704 con i due moduli di combattimento aggiornati per lo stesso avvicinamento ravvicinato. I loro hash e quello dello scheduler coincidono fra controllo e candidato. Il carico delle altre applicazioni, le temperature e la politica energetica del computer restano variabili non controllate.
- Gli FPS usano gli intervalli fra inizi di disegni reali. 1% low è 1000 diviso la media del peggior 1% degli intervalli in ms. Percentili empirici al rango superiore. Le query temporali GPU sono disattivate in tutte le prove finali, per cui non si riportano ms GPU o utilizzo del dispositivo in questa campagna. La memoria è il solo heap JS campionato una volta al secondo.
- Tutti i campioni finali completano la finestra con zero errori raccolti, zero fault o sospensioni del combattimento, renderer WebGL attivo e roster originari di 100 entità per lato, caduti inclusi. Due ripetizioni brevi mostrano il comportamento iniziale della mischia. I dati non coprono l'intera battaglia né una mappa con un insediamento esteso.

## Verifiche e tentativi esclusi

33 suite locali del workflow combattimento PASS, più controlli di mani/piedi, cache, renderer in pausa e catalogo Wiki. Nuove regressioni verificano riuso delle pose complete, intensità del colpo per card, ripristino dello zoom, collider e assenza di doppio disegno. Browser e schermate verificano zoom, selezione, copie del passaggio frontale e transizioni giorno/notte.

Sono state scartate la composizione frontale come layer DOM e la modifica della fase dello scheduler visuale, perché i campioni non hanno dimostrato un vantaggio. Lo scheduler finale conserva il comportamento originale. Le prove preliminari con invio immediato delle tile GPU mostravano picchi di caricamento e hanno portato al preriscaldamento nei tempi liberi e alla cache Canvas completa. I loro risultati non vengono mescolati con la tabella finale.

## Artefatti locali\n\nPacchetto consegna-gpu-20261202.zip. Include CSV, JSON grezzi, metadati con hash dei sorgenti, screenshot, verifiche e runner con scenari a durata fissa.\n