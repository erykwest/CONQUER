'use strict';
// Keyboard shortcuts and application bootstrap. Extracted verbatim from settlement-app.js.
window.addEventListener('keydown',e=>{
  if(window.__CONQUER_SCRIPT_LOAD_FAILURES__?.length)return;   // half-built page (index.html guard): no shortcuts, Space must not unpause it
  if(window.__CONQUER_ENTRY__)return;   // title and set-up pages: the game underneath stays still
  const tag=e.target?.tagName?.toLowerCase(),typing=tag==='input'||tag==='select'||tag==='textarea'||e.target?.isContentEditable;
  if(typing)return;
  const k=e.key.toLowerCase();
  if(e.code==='Space'){e.preventDefault();togglePause();return}
  if(k==='q'){e.preventDefault();rotateCamera(-1);return}
  if(k==='e'){e.preventDefault();rotateCamera(1);return}
  const panStep=e.shiftKey?72:36;
  if(k==='w'){e.preventDefault();panCamera(0,panStep);return}
  if(k==='s'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();panCamera(0,-panStep);return}
  if(k==='a'){e.preventDefault();panCamera(panStep,0);return}
  if(k==='d'){e.preventDefault();panCamera(-panStep,0);return}
  if(e.key==='Escape'){if(document.getElementById('foundVillageModal').classList.contains('open')){document.getElementById('cancelVillageBtn').click();return}State.draft=null;State.selectedId=null;renderFunctionPanel();setTool({kind:'select',label:'Select'});draw();return}
  if(e.key==='Delete'&&State.selectedId){deleteStructure(State.selectedId);return}
  if((e.ctrlKey||e.metaKey)&&k==='s'){e.preventDefault();saveCloud()}
});
window.addEventListener('polygon-clipping-ready',()=>{invalidateSceneCache(['ground','castleBody']);draw()});
window.addEventListener('resize',resize);
// The land of a new game, on a State no game has used (D-UI-SMALTI-261224): the entry calls it to show the land being
// chosen, the boot to start the game, so what was shown is what is played. The day starts at eight, not at midnight.
function layLand(game){
  State.seed=game.seed;State.biome=BIOMES[game.biome]?game.biome:'plains';State.neighborBiomes={};
  State.stonePaletteId=window.ConquerStoneColor?.randomForSeed(State.seed)||'gray';
  State.heraldry=game.heraldry?{...game.heraldry}:null;
  // settlement-combat.js takes this at load; its other fields are filled in there.
  State.combat={version:2,threats:{version:1,difficulty:game.difficulty||'normal',lastDay:null,foundedDay:null,last:{},log:[]}};
  State.clock.day=8/24;State.structures=[];State.relief=null;State.environment=[];
  clearReliefBandCache();
}
// A page script that did not arrive (index.html script-load guard) leaves the runtime half-built: load,
// repair and save nothing, so the stored game stays intact until the reload the alert asks for.
// With no game to go back to, the entry opens on a State nobody has touched and startGame waits for beginGame.
function startGame(){window.ConquerEconomy?.bind();if(ensureStaticLandscape())saveLocal();ensureBorderEntrySelection();renderUI();resize();fit();initSupabase();}
if(!window.__CONQUER_SCRIPT_LOAD_FAILURES__?.length&&window.__CONQUER_ENTRY__!=='land'){const fresh=window.ConquerSaves&&takeNewGame();if(fresh)layLand(fresh);else loadLocal();startGame();}
// The entry, on the first visit: the chosen land becomes the game without loading the page again. The modules that
// read State while the page loads are told here. False: the browser refused the save.
function beginGame(game){
  window.ConquerSaves.play(game.id);window.__CONQUER_ENTRY__=null;
  layLand(game);window.ConquerCombat?.restore(State.combat);window.__conquerHeraldry?.restore();window.__conquerHeraldryCanvas?.invalidate();
  startGame();return saveLocal()!==false;
}

