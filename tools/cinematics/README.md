# CONQUER Cinematics — tooling offline
Pipeline di regia ricostruita dagli script del teaser del 21/12/2026. Non modifica il runtime, non usa salvataggi utente e non è una dimostrazione di assedio giocabile completo: le sequenze d'assalto sono la coreografia dev già implementata in CONQUER. Nessun download o video generato è versionato.

## Produzione
- Node.js 20+, Playwright (installare separatamente nel proprio checkout), Chromium con WebGL2 e Blender 4.x con supporto FFmpeg.
- Da root: `npm install --no-save playwright` (solo ambiente di sviluppo) e `npx playwright install chromium`.
- `node tools/cinematics/render.cjs --sample`: salva tre frame per inquadratura in una nuova directory, senza codifica. Verificare visivamente e correggere camera se necessario.
- `node tools/cinematics/render.cjs --blender /path/to/blender`: 24 s, 1920×1080, 24 fps, H.264/AAC. `--out` opzionale (directory nuova); `CINEMA_CHROME` opzionale. Server effimero localhost e profilo browser isolato; le richieste esterne sono bloccate.
- `node tools/cinematics/regression.cjs`: test deterministici indipendenti dal browser.
- Prima della pubblicazione, rivedere il video e ascoltare la colonna sonora; non usare un video che mostra attraversamenti dei muri, macchine sovrapposte alle case o animazioni bloccate.

## Regia
- `shots.json`: timeline unica. Apertura castello/città, porto dopo; finale d'assedio. I frame 474–479 sono uno stacco a nero, logo al 480. Gli ID sono i riferimenti per la revisione.
- `layout.cjs`, `set.js`: strade concentriche e radiali, lotti irregolari, gate con socket intersecati, fronte H1 compatibile con scale. Solo fixture TEST.
- `actors.js`, `camera.js`, `siege.js`: cattura in-game, coreografie ram/tower/ladder dal preview esistente e modello/proiettile fire del trabucco; bagliore di postproduzione, nessun danno simulato aggiuntivo. 
- `sound.js`: sound IDs espliciti del catalogo, niente gabbiani o richiami non identificati. `post.js`: grading, titoli e stemma a corona ricreato localmente (la risorsa originale non è ancora nel repository); `mux.py`: codifica.
- Baseline originale: CONQUER_Teaser.mp4, 24 s (21/12/2026); non è più necessario conservare la sessione REPL per variare la timeline. Il v2 rimane **non validato visivamente** fino alla cattura completa.

## GitHub Actions — CINEMATICS
Workflow solo workflow_dispatch: deve essere presente sul branch predefinito per il primo avvio. Actions → CINEMATICS → Run workflow → scegliere ramo e modalità. Prima controllare budget Actions. storyboard: 42 JPEG e tavola 3×14; preview: 720p12; production: 1080p24. Entrambi i video usano la cattura completa (preview non riduce il costo di cattura), --frames-only e FFmpeg invece di Blender. Artifact per 7 giorni; timeout 60 minuti. Verificare esito job, report, apice del lancio, raccordi, stemma e ascoltare il mix prima della pubblicazione.
