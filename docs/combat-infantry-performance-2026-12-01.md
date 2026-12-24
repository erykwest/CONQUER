# Fanti, spazio personale e rendering — 1 dicembre 2026

Branch `fix/infantry-frontage-render`, base `83730b52`. Battaglie reali 100 fanti contro 100 fanti identici, seed 12345, ciclo interattivo 1×. Chrome 158 visibile, Intel Iris Xe via ANGLE D3D11, viewport 1440×900, DPR 1. Metodologia e fixture del benchmark precedente. Nuovo campionamento delle distanze fra tutti i fanti vivi ogni secondo.

| Versione | FPS medi | 1% low | Frame p95 ms | Tick p95 ms | Durata simulata s | Max coppie sotto 0,50 U |
| --- | --- | --- | --- | --- | --- | --- |
| base-1 | 2.52 | 1.56 | 555.50 | 10.00 | 61.58 | 535 |
| nuova-1 | 11.18 | 2.06 | 243.40 | 2.40 | 256.29 | 0 |
| finale-1 | 3.44 | 0.92 | 1015.80 | 7.20 | 249.48 | 0 |
| completa-1 | 9.54 | 0.99 | 148.30 | 12.80 | 239.45 | 0 |

La prima correzione è stata misurata prima dell'aggiunta del recupero graduale degli overlap dei vecchi salvataggi. La prova finale-1 include questo recupero, ma precede la cache dei caduti. La versione completa-1 include anche la cache dei caduti. I confronti sono sequenziali e il carico della macchina varia. Sono tre battaglie corrette e una baseline nuova, oltre alle tre baseline del report precedente. I risultati non certificano 30 FPS stabili.

I costi rilevati nelle sonde della scena ferma scendono da circa 4 FPS a 60 togliendo il solo disegno dei fanti. La correzione rasterizza e riusa torso, gambe e casco per vista, livrea e scala. Armi, mani e pose restano aggiornate. Le due fazioni vengono ordinate insieme per profondità prima del disegno.

Il movimento dei singoli fanti a terra usa celle spaziali e mantiene 0,60 U fra centri. Gli ordini rimangono in coda quando la fila davanti è occupata. Un percorso laterale viene usato quando libero e percorribile. La mischia resta possibile entro 1 U. Le posizioni già sovrapposte vengono allontanate gradualmente. Squadre composite, cavalieri, fauna, equipaggi d'assedio e camminamenti conservano le proprie regole. La durata del combattimento aumenta perché le retrovie attendono spazio.

QA eseguita — 32 suite del workflow combat-regression PASS, 11 controlli combat-engage PASS, sintassi dei tre sorgenti modificati e git diff --check PASS. Aggiunti controlli di occupazione, danni delle prime file, vecchi overlap, profondità fra fazioni e riuso delle tile. Schieramenti browser ispezionati e nessun errore raccolto nelle battaglie.

Dati grezzi, metadati con hash dei sorgenti, screenshot e runner sono salvati nella cartella locale `misure` accanto agli artefatti del lavoro. Gli FPS misurano intervalli fra draw reali, il 1% low usa la media degli intervalli peggiori. I tempi CPU sono inclusivi. Il campionamento delle coppie fotografa la scena una volta al secondo e la regressione di movimento controlla invece ogni tick.

La cache aggiuntiva conserva la rasterizzazione di ogni caduto, con invalidazione su scala, vista, stemma e dettagli del corpo. La dissolvenza viene applicata al disegno della tile. Restano variabilità e carico della macchina, per cui queste prove non certificano fluidità costante. ROADMAP e DECISIONS invariate. Modifica sul branch, integrazione in main soggetta ad autorizzazione.

Regolazione successiva richiesta dall'utente — distanza ridotta a 0,30 U. Le misure sopra si riferiscono a 0,60 U. Verifiche aggiornate combat-engage 11/11 e mass-battle 7/7 PASS. Nessuna nuova misura FPS per questa regolazione.
