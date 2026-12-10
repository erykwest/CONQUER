# Scenario simmetrico a reggimenti

Branch di verifica bench/symmetric-armies, basato su PR #325 e PR #322. Nessun merge in main, nessuna ottimizzazione. Le modifiche collegano la formazione a entrambi i lati e il ruolo visivo ai guardaroba esistenti, compreso il cadavere. Non cambiano i dadi, i profili numerici o la cadenza degli attacchi.

Ogni esercito ha 245 individui e 14 reggimenti: 5 × 20 leve con lancia, 3 × 15 fanti con picca/scudo, 2 × 20 arcieri di leva, 2 × 15 arcieri, 20 armigeri e 10 cavalieri montati. Un membro per reggimento porta lo stendardo; non si aggiungono persone. Alla sua caduta uno dei superstiti lo rileva. L'ordine e il percorso appartengono al reggimento, mentre danni, bersagli e colpi rimangono individuali.

Il ruolo troopRole seleziona levySpear, pikeman/herald, levyArcher, archer, manAtArms o knight. lookId e i dati espliciti del guardaroba mantengono uguali i vestiti/kit fra individui speculari; cambiano i colori delle fazioni. Le leve usano i pittori dei popolani L1/L2 e il cappuccio della leva; gli armigeri usano il kit approvato; i cavalieri hanno elmo, scudo, cimiero e cavallo. Il corpo persistente conserva i dati del guardaroba. Non sono introdotti nuovi bonus o profili di danno per queste categorie.

Il benchmark contiene tre file sotto qa/: symmetric-armies-scenario.cjs, symmetric-armies-benchmark.cjs e symmetric-armies-verify.cjs. Si avvia con Node passando al runner il percorso del checkout; BENCH_OUT sceglie la cartella dei dati. Playwright deve essere disponibile nel checkout. L'opzione --check valida e fotografa lo schieramento senza eseguire il combattimento.

Prima di misurare, il runner richiede 28 reggimenti e 28 stendardi, 470 figure a piedi con i sei guardaroba corretti e 20 cavalieri nel percorso montato, 490 posizioni dentro la camera e statistiche speculari. I reparti sono abbastanza vicini da essere tutti visibili secondo la LOS reale: spegnere la nebbia non estende la vista.

I reparti da mischia ricevono cariche speculari, gli arcieri ordini di gruppo verso una posizione in portata. Queste sono disposizioni esplicite dello scenario, non una nuova IA. La logica di rotta del Formation Engine è per reggimento e legge il morale esistente; in assenza di rotta d'armata si termina a 123 morti su uno dei due lati. Le verifiche di LOD, animazioni, gore e cooldown sono separate dalla misura FPS.

Limiti: la UI e il salvataggio dei reggimenti della PR #322 restano fuori da questa verifica; il corpo persistente del cavaliere è disarcionato, senza un nuovo modello di carcassa del cavallo. Non vengono corretti qui il timer sincronizzabile degli arcieri o altri difetti di animazione emersi durante il controllo.

## Esito della prova

Esito verificato (2026-12-02): preflight browser PASS con 28 reggimenti, 28 alfieri e tutti i 490 uomini/guardaroba; 38 suite locali PASS, audit Lab mirato 16 elementi senza errori o avvisi. Prova sul codice 7e610ec5: 1,38 FPS medi, 0,63 FPS 1% low, 30 s simulati / 87,38 s reali attivi, arresto al primo aggiornamento oltre il 50% di caduti (128 superstiti D, 118 A). 1.050 frecce per esercito e partecipazione in mischia di armigeri/cavalieri su entrambi i lati. Restano sincronizzazione degli arcieri, rilascio del tiro non collegato e discontinuita LOD/pose: registrate, non ottimizzate. Report e dati: pacchetto locale eserciti-corretti-20261202.

Il report locale completo comprende screenshot dello schieramento, provini di ogni guardaroba/cadavere, JSON grezzi, CSV e metadati degli hash. La prova precedente da 4,31 FPS e classificata come scenario generico errato e non costituisce un confronto prima/dopo.

## Scenario DEV e prestazioni (2026-12-02)

La costruzione della battaglia vive ora in `src/dev-campal-battle.js` ed è il layout di prova DEV «CAMPAL» (selettore in fondo al pannello DEV); il benchmark la richiama (`ConquerCampalBattle.build()`/`orders()`).

Profilo (Chrome trace + CPU profile, Intel Iris Xe): il thread principale era inattivo/fermo su `gl.getError` per ~70%; il processo GPU impiegava ~9,2 s su 10 a rasterizzare il Canvas 2D (`RasterCHROMIUM`) e 0,7 s per il WebGL. Circa 100 000 chiamate 2D per frame: macchie di sangue ~21k, frecce a terra ~11k, figure a vettori ~40k (i ruoli `levySpear`/`levyArcher`/`manAtArms` non entravano nella cache delle pose).

| Misura | Prima (0bfb5af0) | Dopo |
|---|---|---|
| FPS medi | 1,37 | 4,66 |
| Mischia FPS / 1% low | 1,25 / 0,75 | 3,39 / 1,40 |
| Schieramento FPS | 1,96 | 9,97 |
| Draw CPU mediana / p95 ms | 131 / 1 033 | 42 / 93 |
| Tick combattimento mediana / p95 ms | 53 / 132 | 31 / 80 |
| Chiamate Canvas 2D per frame | ~100 000 | ~42 000 |

Una prova per stato, laptop non controllato.

### Secondo passo: cavalieri, cartelli, atlante delle pose

Nel campione di mischia le tile 64×64 delle pose ricevevano ~17 000 chiamate 2D per frame: con gli aspetti individuali delle leve la cache a inserimento andava in thrashing e quasi ogni figura veniva ridisegnata a vettori in un canvas nuovo (una texture in più per la GPU). Correzioni: atlante unico 4096² con slot LRU, varianti flash copiate dallo slot, massimo 40 nuove tile per frame (oltre si disegna dal vivo), attacco quantizzato a 1/4; cavalieri montati da tile raster (`drawRiderTile`, `settlement-combat-render.js`); cartelli stradali cotti per vista; layer del gore ricostruito solo al cambio di camera o di fascia 0,05 giorni.

| A/B nello stesso momento | Base d65b8d15 | Dopo |
|---|---|---|
| Mischia FPS / 1% low | 2,45 / 1,36 | 3,05 / 1,62 |
| Schieramento FPS | 4,72 | 14–48 (tre prove) |
| Draw CPU p95 ms | 114 | 89 |

In mischia la CPU resta inattiva ~57%: il limite è ancora la rasterizzazione GPU. Il laptop in questa sessione è più lento della prova precedente (base 2,45 contro 3,39), quindi conta il confronto A/B, non il valore assoluto.
