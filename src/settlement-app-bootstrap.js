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
// The game opened from the public website (?launch=1): settlement-game-entry.js calls this once the player has chosen.
function bootConquer(selection=null){
  const guest=selection?.guest===true;
  if(guest){
    const id=String(selection.slot||'');
    if(!/^[a-z0-9-]{12,60}$/i.test(id))throw new Error('Invalid guest save slot');
    window.__CONQUER_GUEST_SLOT__=id;
    State.user=null;
    if(selection.mode==='resume')loadLocal();
    else if(selection.mode==='new'){
      const seed=Number(selection.seed);
      if(!Number.isInteger(seed)||seed<1||seed>2147483647)throw new Error('Invalid world seed');
      if(!['plains','hills','forest','swamp'].includes(selection.biome))throw new Error('Unsupported biome');
      State.loadFailed=false;
      layLand({seed,biome:selection.biome});
      State.economy=null;State.diplomacy=null;
      State.village={...State.village,name:null,founded:false,wellId:null,growthStep:0,nextGrowthDay:null,roadPlan:null};
      State.resources={...PROVISIONAL_RESOURCES};
      State.clock.day=.5;State.clock.speed=0; // Start the public Builder in daylight (12:00) rather than midnight.
      // The modules that read State while the page loaded are told here, as in beginGame.
      window.ConquerCombat?.restore(State.combat);window.__conquerHeraldry?.restore();window.__conquerHeraldryCanvas?.invalidate();
    }else throw new Error('Invalid guest start mode');
  }else loadLocal();
  window.ConquerEconomy?.bind();
  if(guest&&selection.mode==='resume'&&State.loadFailed)return false;
  const landscapeBuilt=ensureStaticLandscape();
  const persisted=landscapeBuilt||guest&&selection.mode==='new'?saveLocal():true;
  if(guest&&persisted===false)return false; // Do not dismiss the splash when browser storage is full.
  ensureBorderEntrySelection();renderUI();resize();fit();
  if(!guest)initSupabase(); // Guest is always local singleplayer, never cloud or multiplayer.
  if(window.ConquerGameEntry?.requested){
    let exit=document.getElementById('conquerExitToSite');
    if(!exit){
      exit=document.createElement('button');
      exit.type='button';
      exit.id='conquerExitToSite';
      exit.textContent='Back to website';
      exit.setAttribute('aria-label','Save progress and return to the CONQUER website');
      document.body.appendChild(exit);
    }
    exit.onclick=async()=>{
      if(saveLocal()===false){alert('Your world could not be saved. Check storage and try again before leaving.');return;}
      if(!guest&&State.user){
        try{await saveCloud()}catch(error){console.warn('Exit cloud save failed',error)}
        if(['cloud error','cloud save blocked'].includes(document.getElementById('saveState')?.textContent)){
          alert('Cloud save is unavailable. A local copy was saved, but please retry syncing before leaving.');
          return;
        }
      }
      location.assign('./gamesite/play.html');
    };
  }
  return true;
}
if(window.ConquerGameEntry?.requested){if(!window.__CONQUER_SCRIPT_LOAD_FAILURES__?.length)window.ConquerGameEntry.mount(bootConquer)}
else if(!window.__CONQUER_SCRIPT_LOAD_FAILURES__?.length&&window.__CONQUER_ENTRY__!=='land'){const fresh=window.ConquerSaves&&takeNewGame();if(fresh)layLand(fresh);else loadLocal();startGame();}
// The entry, on the first visit: the chosen land becomes the game without loading the page again. The modules that
// read State while the page loads are told here. False: the browser refused the save.
function beginGame(game){
  window.ConquerSaves.play(game.id);window.__CONQUER_ENTRY__=null;
  layLand(game);window.ConquerCombat?.restore(State.combat);window.__conquerHeraldry?.restore();window.__conquerHeraldryCanvas?.invalidate();
  startGame();return saveLocal()!==false;
}

