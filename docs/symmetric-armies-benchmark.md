# Scenario simmetrico a reggimenti

Branch di verifica bench/symmetric-armies, basato su PR #325 e PR #322. Nessun merge in main, nessuna ottimizzazione. Le modifiche collegano la formazione a entrambi i lati e il ruolo visivo ai guardaroba esistenti, compreso il cadavere. Non cambiano i dadi, i profili numerici o la cadenza degli attacchi.

Ogni esercito ha 245 individui e 14 reggimenti: 5 × 20 leve con lancia, 3 × 15 fanti con picca/scudo, 2 × 20 arcieri di leva, 2 × 15 arcieri, 20 armigeri e 10 cavalieri montati. Un membro per reggimento porta lo stendardo; non si aggiungono persone. Alla sua caduta uno dei superstiti lo rileva. L'ordine e il percorso appartengono al reggimento, mentre danni, bersagli e colpi rimangono individuali.

Il ruolo troopRole seleziona levySpear, pikeman/herald, levyArcher, archer, manAtArms o knight. lookId e i dati espliciti del guardaroba mantengono uguali i vestiti/kit fra individui speculari; cambiano i colori delle fazioni. Le leve usano i pittori dei popolani L1/L2 e il cappuccio della leva; gli armigeri usano il kit approvato; i cavalieri hanno elmo, scudo, cimiero e cavallo. Il corpo persistente conserva i dati del guardaroba. Non sono introdotti nuovi bonus o profili di danno per queste categorie.

Il benchmark contiene tre file sotto qa/: symmetric-armies-scenario.cjs, symmetric-armies-benchmark.cjs e symmetric-armies-verify.cjs. Si avvia con Node passando al runner il percorso del checkout; BENCH_OUT sceglie la cartella dei dati. Playwright deve essere disponibile nel checkout. L'opzione --check valida e fotografa lo schieramento senza eseguire il combattimento.

Prima di misurare, il runner richiede 28 reggimenti e 28 stendardi, 470 figure a piedi con i sei guardaroba corretti e 20 cavalieri nel percorso montato, 490 posizioni dentro la camera e statistiche speculari. I reparti sono abbastanza vicini da essere tutti visibili secondo la LOS reale: spegnere la nebbia non estende la vista.

I reparti da mischia ricevono cariche speculari, gli arcieri ordini di gruppo verso una posizione in portata. Queste sono disposizioni esplicite dello scenario, non una nuova IA. La logica di rotta del Formation Engine è per reggimento e legge il morale esistente; in assenza di rotta d'armata si termina a 123 morti su uno dei due lati. Le verifiche di LOD, animazioni, gore e cooldown sono separate dalla misura FPS.

Limiti: la UI e il salvataggio dei reggimenti della PR #322 restano fuori da questa verifica; il corpo persistente del cavaliere è disarcionato, senza un nuovo modello di carcassa del cavallo. Non vengono corretti qui il timer sincronizzabile degli arcieri o altri difetti di animazione emersi durante il controllo.
