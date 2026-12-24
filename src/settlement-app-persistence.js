'use strict';
// Save migrations, persistence and cloud sync. Extracted verbatim from settlement-app.js.
function migrateStructures(list){
  const migrated=(list||[]).map(s=>{
    if(['moat','bridge'].includes(s.type))window.ConquerCrossings?.normalise(s);
    if(window.ConquerSlopeways?.is(s))window.ConquerSlopeways.normalise(s);   // keeps the surveyed za/zb
    // Migrate old windmill A/B save records before industry recognition.
    if(s.type==='windmillA'||s.type==='windmillB')s.type='windmill';
    if(window.ConquerIndustries?.is(s))window.ConquerIndustries.normalizeFootprint(s);
    if(s.type==='house'){s.houseLevel=houseLevel(s);window.ConquerLotMerge?.normalize(s)}
    normalizeCivicDevelopment(s);
    if(s.type==='built'){
      if(s.span!=='wide')delete s.span;
      s.width=builtWidth(s);
      if(!Number.isFinite(s.length))s.length=dist(s.a,s.b);
      s.level=clamp(Math.round(Number(s.level)||1),1,2);
      // Timber longhouse: ground floor only, plain skin.
      if(s.material==='wood'){s.level=1;s.skin='standard';if(longhouseCover(s)==='shingle')delete s.roofCover}
      else{delete s.material;delete s.roofCover}
    }
    if(s.type==='wall'){
      s.width=Number.isFinite(Number(s.width))?Number(s.width):.5;
      s.tier=wallTier(s);
      s.width=wallWidthForTier(s.tier);
      s.level=clamp(Math.round(Number(s.level)||1),1,2);
    }
    if(s.type==='palisade'){
      s.width=Number.isFinite(Number(s.width))?Number(s.width):.5;
      s.tier=wallTier(s);
      s.width=wallWidthForTier(s.tier);
      s.level=1;
      s.flip=!!s.flip;
    }
    if(s.type==='tower'){
      s.material=s.material==='wood'?'wood':'stone';
      if(!Number.isFinite(Number(s.orientationOffset)))s.orientationOffset=0;
      s.orientationOffset=snapStructureAngle(s.orientationOffset);
      if(s.material==='wood'){
        s.woodStyle=WOOD_TOWER_STYLES.includes(s.woodStyle)?s.woodStyle:'palisadeTower';
        s.shape='square';s.level=woodTowerLevel(s.woodStyle);
        s.size=woodTowerSize(s.woodStyle);
        s.woodRoof=s.woodStyle!=='palisadeTower'?'pitched':(s.woodRoof==='pitched'?'pitched':'open');
      }else{
        // W2 towers may rise to H4 (#174): clamp to the tower's own ceiling, not to 3.
        s.level=clamp(Math.round(Number(s.level)||1),1,typeof maxStructureLevel==='function'?maxStructureLevel(s):3);
      }
      s.tier=towerTier(s);
      applyStructureTier(s,s.tier);
      s.wallColliderSyncSignature=null;
    }
    if(s.type==='gate'){
      s.material=s.material==='wood'?'wood':'stone';
      if(s.material==='wood'){
        s.shape='square';s.level=1;s.size=1.5;s.w=1;s.h=1.5;s.roofStyle='flat';
      }else{
        s.size=isSmallGate(s)?GATE_SIZES.small:GATE_SIZES.large;
        s.level=clamp(Math.round(Number(s.level)||1),1,maxStructureLevel(s));
        delete s.w;delete s.h;
      }
    }
    if(s.type==='road'&&s.a&&s.b&&!Number.isFinite(Number(s.length)))s.length=dist(s.a,s.b);
    if(s.type==='well'){
      if(!s.construction?.materialsDelivered)delete s.construction;
      // Quarter names of later wells (older saves have none: one well = the village centre).
      const name=sanitizeWellName(s.wellName);if(name)s.wellName=name;else delete s.wellName;
    }
    if(['tower','gate'].includes(s.type)&&!Number.isFinite(s.angle))s.angle=0;
    if(structureUsesDiscreteAngle(s))normalizeStructureRotation(s);
    if(['wall','palisade','built'].includes(s.type)&&s.a&&s.b){
      const rawAngle=Math.atan2(s.b.y-s.a.y,s.b.x-s.a.x),snapped=snapStructureAngle(rawAngle);
      const delta=Math.abs(Math.atan2(Math.sin(rawAngle-snapped),Math.cos(rawAngle-snapped)));
      s.rotationStep=delta<1e-6?structureRotationStep(snapped):null;
    }

    // Legacy structures default to stone. Existing wood variants remain wood.
    s.masonryMaterial=s.masonryMaterial==='brick'?'brick':'stone';
    // V1 visual-variant migration. Legacy structures keep today's appearance.
    normalizeStructureVariants(s);

    if(['tower','gate','built'].includes(s.type))normalizeFunctions(s);
    if(s.type==='tower')window.ConquerKeepEntrance?.normalise(s);
    return s;
  });

  // Walls and gates face out of the enclosure they form (settlement-castle-structures.js).
  if(typeof faceFortificationsOut==='function')faceFortificationsOut(migrated);
  // Walls against a quay always face out to the water (settlement-quay.js rule).
  for(const s of migrated)window.ConquerQuay?.faceWallOut(s,migrated);

  // Remove annexes whose parent no longer exists and repair dimensions from catalog.
  const parentIndex=new Map(migrated.map(s=>[s.id,s]));
  const cleaned=migrated.filter(s=>!isCivicAnnex(s)||normalizeCivicAnnex(s,parentIndex.get(s.parentId)));
  const byId=new Map(cleaned.map(s=>[s.id,s]));
  for(const s of cleaned){
    if(s.type!=='tower'||!s.parentTowerId)continue;
    const parent=byId.get(s.parentTowerId);
    if(!parent||!['tower','gate'].includes(parent.type)||isWoodGate(parent)||(parent.type==='tower'&&towerTier(s)>=towerTier(parent))){
      delete s.parentTowerId;delete s.subtowerSocket;delete s.subtowerAngle;delete s.parentType;
      continue;
    }
    s.parentType=parent.type;
    // Recompute persisted attachment coordinates so legacy subtowers move
    // immediately onto the new center-based node model after load.
    const attachment=subtowerAttachmentAtSocket(parent,s,s.subtowerSocket,s.subtowerAngle);
    if(attachment){
      s.x=attachment.point.x;s.y=attachment.point.y;
      if(s.shape==='square'||isOrientedTower(s))s.angle=attachment.angle;
      s.subtowerSocket=attachment.subtowerSocket;
      s.subtowerAngle=attachment.subtowerAngle;
    }
  }
  // Rooms are checked against the world being loaded, not the one still open: the latrine rule
  // (ConquerRoomExterior.placement) scans State.structures for what stands in front of a face.
  const open=State.structures;
  try{State.structures=cleaned;for(const s of cleaned)if(['tower','gate','built'].includes(s.type))window.ConquerSiege?.sanitizeRooms(s)}
  finally{State.structures=open}
  const keep=cleaned.find(s=>s.type==='tower'&&s.isMastio);for(const s of cleaned)if(s.isMastio&&s!==keep)s.isMastio=false;
  return cleaned;
}
const LOCAL_STORAGE_SCHEMA=2;
function localStorageBranch(){
  if(!location.hostname.endsWith('github.io'))return null;
  const parts=location.pathname.split('/').filter(Boolean);
  const buildIndex=parts.indexOf('_builds');
  if(buildIndex>=0&&parts[buildIndex+1])return parts[buildIndex+1];
  const repoIndex=parts.indexOf('CONQUER');
  return repoIndex>=0&&parts[repoIndex+1]?parts[repoIndex+1]:'main';
}
// SAVED GAMES (D-UI-SMALTI-261224). One place per game: the village everybody already has is «main» and keeps its
// key; a game started from the entry (src/ui/smalti-entry.js) has its own, key+'.slot.'+id. sessionStorage says which
// game this tab is playing, so F5 and a layout reload come back to it; it is read once, so another tab can never
// send this one's saves elsewhere. The cloud holds one settlement only and stays with «main».
const PLAY_KEY='conquer.play',NEW_GAME_KEY='conquer.play.new',MAIN_GAME='main',GAME_ID=/^g[0-9a-z]{8,20}$/;
// A frame of the campaign (src/campaign-mode.js) shares this tab's sessionStorage but knows only the first village.
let playedGame=(()=>{if(window.__CONQUER_CAMPAIGN__||window.__CONQUER_PUBLIC_LAUNCH__)return null;try{const id=sessionStorage.getItem(PLAY_KEY);return id===MAIN_GAME||GAME_ID.test(id||'')?id:null}catch{return null}})();
// The entry opens the page only with ?ui=3 (in the address, or remembered by src/ui/shell.js), and not on the tab
// that is already playing. window.__CONQUER_ENTRY__: 'title' over a loaded game; 'land' when State is only a
// preview (no game yet, or the land being chosen). Nothing is saved from either (saveBlocked).
window.__CONQUER_ENTRY__=(()=>{
  if(playedGame||window.__CONQUER_PUBLIC_LAUNCH__||window.__CONQUER_ASSET_LAB__||window.__CONQUER_REPLAY__||window.__CONQUER_REGIONAL_DEMO__||window.__CONQUER_CAMP_MODE__||window.__CONQUER_ATTACK_MODE__||window.__CONQUER_CAMPAIGN__)return null;
  try{
    if((new URLSearchParams(location.search).get('ui')||localStorage.getItem('conquer.ui.v2'))!=='3')return null;
    playedGame=savedGames().find(g=>!g.broken)?.id||null;
  }catch{return null}
  return playedGame?'title':'land';
})();
function gameKey(id){
  const pagesBranch=localStorageBranch(),key=pagesBranch
    ?`conquer.pages.${pagesBranch}.schema${LOCAL_STORAGE_SCHEMA}.settlement.0.0`
    :'conquer.settlement.0.0';
  return id&&id!==MAIN_GAME?key+'.slot.'+id:key;
}
// What the entry shows of each saved game, latest first, read from the saves themselves (no index to keep in step).
function savedGames(){
  const base=gameKey(MAIN_GAME),out=[],ids=[MAIN_GAME];
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i),id=k?.startsWith(base+'.slot.')?k.slice(base.length+6):'';if(GAME_ID.test(id))ids.push(id)}
  for(const id of ids){
    const raw=localStorage.getItem(gameKey(id));if(!raw)continue;
    let x;try{x=JSON.parse(raw)}catch{out.push({id,broken:true,savedAt:0});continue}
    // «main» exists as soon as the classic page opens: an empty map nobody has touched is not a game.
    if(!x||id===MAIN_GAME&&!x.village?.founded&&!x.structures?.some?.(s=>!s.auto))continue;
    out.push({id,name:x.village?.founded&&x.village.name||null,seed:x.seed,biome:x.biome,day:Math.max(0,Number(x.clock?.day)||0),
      difficulty:x.combat?.threats?.difficulty||'normal',heraldry:x.heraldry||null,savedAt:Number(x.savedAt)||0});
  }
  return out.sort((a,b)=>b.savedAt-a.savedAt||(b.id===MAIN_GAME)-(a.id===MAIN_GAME));
}
function playGame(id){playedGame=id;try{sessionStorage.setItem(PLAY_KEY,id);return true}catch{return false}}   // false: a reload would not find it
window.ConquerSaves=Object.freeze({
  current:()=>playedGame||MAIN_GAME,
  list:()=>{try{return savedGames()}catch{return[]}},
  play:playGame,
  // Back to the title: F5 opens the entry again. The page still holds this game, and its saves still go to its own place.
  leave:()=>{try{sessionStorage.removeItem(PLAY_KEY)}catch{}},
  // A new game waits for the reload that gives it a clean page (takeNewGame, at boot).
  request:game=>{try{sessionStorage.setItem(NEW_GAME_KEY,JSON.stringify(game));return true}catch{return false}},
  newId:()=>'g'+Date.now().toString(36)+Math.random().toString(36).slice(2,6).padEnd(4,'0'),
  // The save, its set-aside copies and its journal. The entry reloads after deleting the game under the title.
  remove(id){
    if(id!==MAIN_GAME&&!GAME_ID.test(id||''))return false;
    const key=gameKey(id),seed=id===MAIN_GAME&&savedGames().find(g=>g.id===id)?.seed,dead=[];   // journals: src/ui/shell.js
    for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k===key||k?.startsWith(key+'.corrupt.')||k===`conquer.journal.${seed}`||id!==MAIN_GAME&&k?.startsWith(`conquer.journal.${id}.`))dead.push(k)}
    dead.forEach(k=>localStorage.removeItem(k));return dead.length>0;
  }
});
function takeNewGame(){
  try{
    const raw=sessionStorage.getItem(NEW_GAME_KEY);if(!raw)return null;
    sessionStorage.removeItem(NEW_GAME_KEY);
    const x=JSON.parse(raw);return x&&GAME_ID.test(x.id||'')&&x.id===playedGame&&!localStorage.getItem(gameKey(x.id))?x:null;
  }catch{return null}
}
function localStorageKey(){
  if(window.__CONQUER_GUEST_SLOT__&&/^[a-z0-9-]{12,60}$/i.test(window.__CONQUER_GUEST_SLOT__))return 'conquer.guest.'+window.__CONQUER_GUEST_SLOT__+'.schema'+LOCAL_STORAGE_SCHEMA+'.settlement.0.0';
  if(window.__CONQUER_REGIONAL_DEMO__)return 'conquer.regional-demo.sandbox';
  // Asset Lab sandbox: reads an empty slot, so the player's own settlement is never loaded or touched.
  if(window.__CONQUER_ASSET_LAB__)return 'conquer.assetlab.sandbox';
  // MATCH-REPLAY: a replay page loads the recording's opening snapshot from its own slot and never saves.
  if(window.__CONQUER_REPLAY__)return 'conquer.replay.sandbox';
  if(window.__CONQUER_CAMP_MODE__)return 'conquer.camp.schema'+LOCAL_STORAGE_SCHEMA+'.settlement.0.0';
  // /assedio: the besieged enemy castle lives in its own slot, never the player's settlement.
  if(window.__CONQUER_ATTACK_MODE__)return 'conquer.assedio.schema'+LOCAL_STORAGE_SCHEMA+'.'+(window.__CONQUER_ATTACK_FIEF__||'portoreale');
  return gameKey(playedGame);
}
// DEV sessions keep the old 10000 starting floor on load; players get exactly what was saved.
function loadResourceFloor(){
  const p=new URLSearchParams(location.search);
  if(p.has('dev'))return p.get('dev')==='1'?10000:0;
  try{return localStorage.getItem('conquer.dev')==='1'?10000:0}catch{return 0}
}
// A save that throws while loading is set aside (latest 2 copies, key+'.corrupt.'+time) and the half-
// loaded game never writes over it: saving stays off until a good load or a new map (a new seed).
function markLoadFailed(raw,err){
  console.warn('CONQUER save not loaded',err);
  State.loadFailed={seed:State.seed};
  try{
    const prefix=localStorageKey()+'.corrupt.',old=[];
    for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k?.startsWith(prefix))old.push(k)}
    old.sort((a,b)=>Number(a.slice(prefix.length))-Number(b.slice(prefix.length)));
    const fresh=!old.length||localStorage.getItem(old[old.length-1])!==raw;   // the same broken save is copied once
    old.slice(0,Math.max(0,old.length-(fresh?1:2))).forEach(k=>localStorage.removeItem(k));
    if(fresh)localStorage.setItem(prefix+Date.now(),raw);
  }catch(e){console.warn('CONQUER corrupt save backup failed',e)}
  try{
    const indicator=document.getElementById('saveState');if(indicator)indicator.textContent='salvataggio non caricato';
    status('Salvataggio non caricato: la partita salvata è conservata intatta e non verrà sovrascritta. Avvia una nuova mappa per ricominciare a salvare.');
  }catch{}
  window.__conquerAnalytics?.event?.('LOAD_ERROR',{message:String(err)},'error',30000);
}
function saveBlocked(){
  if(window.__CONQUER_SCRIPT_LOAD_FAILURES__?.length)return true;   // a page script did not arrive (index.html guard): never save a half-built game
  // The title only shows the game (another tab may be playing it on), a land being chosen is nobody's, a battle is never saved.
  if(window.__CONQUER_ENTRY__||window.__CONQUER_BATTLE__)return true;
  if(State.loadFailed&&State.loadFailed.seed!==State.seed)State.loadFailed=false;   // a new map was generated
  return !!State.loadFailed;
}
// A DEV battle (src/dev-campal-battle.js) replaces the settlement of the session, not the player's game.
// holdAutosave() stores the settlement as it stands, then no automatic write (saveLocal: cycle, scheduled,
// camera…; the alert journal, src/ui/shell.js) goes over it until the player saves (saveCloud), makes a
// new map (a new seed) or the cloud game is loaded.
function holdAutosave(){saveLocal();State.unsavedBattle={seed:State.seed}}
function autosaveHeld(seed=State.seed){return !!State.unsavedBattle&&String(State.unsavedBattle.seed)===String(seed)}
// The local save as a string (MATCH-REPLAY: a recording starts from this same snapshot).
function localSavePayload(){return JSON.stringify({schema:LOCAL_STORAGE_SCHEMA,savedAt:Date.now(),ambientAutoV1:true,buildMasonryMaterial:State.buildMasonryMaterial,stonePaletteId:State.stonePaletteId,seed:State.seed,biome:State.biome,season:State.season,seasonOverride:State.seasonOverride||null,neighborBiomes:State.neighborBiomes,landscape:{version:LANDSCAPE_GENERATION_VERSION,relief:State.relief,environment:State.environment},structures:State.structures,resources:State.resources,economy:State.economy||null,diplomacy:State.diplomacy||null,siege:State.siege||null,policies:State.policies,heraldry:State.heraldry||null,village:State.village,clock:{day:State.clock.day,speed:0},view:State.view,combat:window.ConquerCombat?.serialize()||State.combat})}
let localSaveTimer=null;
// Guest slots are local identities for singleplayer worlds, not auth users.
function updateGuestSaveIndex(){
  const id=window.__CONQUER_GUEST_SLOT__;
  if(!id)return;
  const key='conquer.guest.slots.v1';
  try{
    const entries=JSON.parse(localStorage.getItem(key)||'[]');
    if(!Array.isArray(entries))return;
    const entry=entries.find(x=>x&&x.id===id);
    if(!entry)return;
    const name=State.village?.name||'New settlement';
    if(entry.seed===State.seed&&entry.biome===State.biome&&entry.title===name)return;
    entry.seed=State.seed;entry.biome=State.biome;entry.title=name;
    localStorage.setItem(key,JSON.stringify(entries));
  }catch(error){console.warn('Guest save slot metadata unavailable',error)}
}
function saveLocal(){
  if(window.__CONQUER_ASSET_LAB__)return;
  if(window.__CONQUER_REPLAY__)return;
  if(window.__CONQUER_REGIONAL_DEMO__)return;
  if(saveBlocked()){const indicator=document.getElementById('saveState');if(indicator)indicator.textContent='salvataggio bloccato';return false}
  if(autosaveHeld()){const indicator=document.getElementById('saveState');if(indicator)indicator.textContent='unsaved';return false}
  window.ConquerEconomy?.syncBuilderResources?.();
  const t0=performance.now();
  try{localStorage.setItem(localStorageKey(),localSavePayload());}catch(error){
    console.warn('CONQUER local save failed',error);
    const indicator=document.getElementById('saveState');if(indicator)indicator.textContent='local save failed';
    window.__conquerAnalytics?.event?.('LOCAL_SAVE_ERROR',{message:String(error)},'error',30000);
    return false;
  }
  if(window.__CONQUER_GUEST_SLOT__)updateGuestSaveIndex();
  if(window.__conquerPerf)window.__conquerPerf.lastSaveMs=performance.now()-t0;
  window.__conquerAnalytics?.measure('SAVE',performance.now()-t0);
  return true;
}
function scheduleLocalSave(delay=700){
  if(localSaveTimer)return;
  localSaveTimer=setTimeout(()=>{localSaveTimer=null;saveLocal()},delay);
}
function loadLocal(){if(window.__CONQUER_REGIONAL_DEMO__)return;let raw=null;try{const key=localStorageKey();raw=localStorage.getItem(key);const x=JSON.parse(raw||'null');if(x){window.ConquerHaulage?.reset?.();State.seed=x.seed??State.seed;State.stonePaletteId=window.ConquerStoneColor?.normalized(x.stonePaletteId)||'gray';State.buildMasonryMaterial=x.buildMasonryMaterial==='brick'?'brick':'stone';State.economy=x.economy||null;State.diplomacy=x.diplomacy||null;State.biome=BIOMES[x.biome]?x.biome:State.biome;State.season=['summer','autumn','winter','spring'].includes(x.season)?x.season:'summer';State.seasonOverride=['summer','autumn','winter','spring'].includes(x.seasonOverride)&&(x.ambientAutoV1===true||x.seasonOverride!=='summer')?x.seasonOverride:null;State.neighborBiomes=x.neighborBiomes||{};State.combat=x.combat||null;const socialMigration=window.ConquerSocialClasses?.migrateSave?.(x.structures||[],State.economy,{alreadyV2:x.village?.socialSchemaVersion===2});if(socialMigration)State.economy=socialMigration.economy;State.structures=migrateStructures(socialMigration?.structures||x.structures);window.ConquerSiege?.restore(x.siege);State.resources={...State.resources,...x.resources};for(const k of Object.keys(State.resources))State.resources[k]=Math.max(loadResourceFloor(),Number(State.resources[k])||0);if(x.view&&Number.isFinite(x.view.rotation))State.view.rotation=((x.view.rotation%4)+4)%4;State.policies={...State.policies,...x.policies};State.heraldry=x.heraldry||null;const legacyGrowth=x.village?.growthVersion!==3;State.village={...State.village,...x.village,socialSchemaVersion:2};if(legacyGrowth)State.village.growthVersion=1;State.village.privateMasonryMaterial=State.village.privateMasonryMaterial==='brick'?'brick':'stone';State.clock.day=Math.max(0,Number(x.clock?.day)||0);State.clock.speed=0;State.clock.lastSpeed=1;State.daylightOverride=null;State.weatherOverride=null;resetLegacyVillageGrowth();if(State.village.founded){
    window.ConquerEconomy?.foundingCharter?.(State.village.wellId||State.structures.find(s=>s.type==='well')?.id);
    window.ConquerEconomy?.applyDevFloor?.(loadResourceFloor());
    window.ConquerEconomy?.syncBuilderResources?.();
  }else State.resources={...PROVISIONAL_RESOURCES};
  window.ConquerSiege?.syncAutoMastio?.();const savedLandscape=x.landscape;if(savedLandscape?.version===LANDSCAPE_GENERATION_VERSION&&Array.isArray(savedLandscape.relief?.hills)&&Array.isArray(savedLandscape.environment)){State.relief=savedLandscape.relief;State.environment=savedLandscape.environment;widenWatercourses();clearReliefBandCache()}else{State.relief=null;State.environment=[];ensureStaticLandscape();saveLocal()}window.ConquerStorageYard?.ensureForWell?.();ensureBorderEntrySelection();syncPrimaryRoadBridges();for(const structure of State.structures)if(window.ConquerIndustries?.is(structure))window.ConquerIndustries.normalizeFootprint(structure);if(State.village.founded)connectBorderMainRoadsInFrames(()=>{markDirty(true,['ground','base']);renderUI();draw()});rebuildSecondaryRoadsOnLoad();reconcileReactiveRoadNetwork();syncCompletedTowerWallColliders(true);reconcileGateMainConnections(true);reconcileSettlementAccessRoads(Infinity,true);invalidateSceneCache();['tax','rations'].forEach(k=>document.getElementById(k).value=State.policies[k])}}catch(err){console.warn('Local state ignored',err);if(raw)markLoadFailed(raw,err)}}
async function initSupabase(){if(window.__CONQUER_ASSET_LAB__)return;if(window.__CONQUER_REPLAY__)return;if(window.__CONQUER_GUEST_SLOT__)return;if(window.__CONQUER_REGIONAL_DEMO__)return;if(window.__CONQUER_CAMP_MODE__){document.getElementById('dbNote').textContent='CAMP · Salvataggio locale separato';return;}if(window.__CONQUER_ATTACK_MODE__){document.getElementById('dbNote').textContent='ASSEDIO · Salvataggio locale separato';return;}if(window.__CONQUER_ENTRY__==='land'||playedGame&&playedGame!==MAIN_GAME)return;for(let i=0;i<30&&!window.__createSupabaseClient;i++)await new Promise(r=>setTimeout(r,50));if(!window.__createSupabaseClient)return;State.supabase=window.__createSupabaseClient(SUPABASE_URL,SUPABASE_KEY);const {data}=await State.supabase.auth.getSession();State.user=data?.session?.user||null;if(State.user){document.getElementById('dbNote').textContent='Supabase authenticated — loading cloud save.';document.getElementById('saveState').textContent='cloud loading';if(await loadCloud())document.getElementById('dbNote').textContent='Supabase authenticated — cloud save enabled.'}else document.getElementById('dbNote').textContent='Local autosave active. Sign-in can be added next; RLS already protects cloud rows.'}
// Cloud writes require a successful read, including a confirmed empty slot.
let cloudLoadState='idle';
function cloudReadFailed(error){
  cloudLoadState='error';
  console.warn('CONQUER cloud load failed',error);
  document.getElementById('saveState').textContent='cloud load failed';
  status('Cloud non caricato: scrittura cloud bloccata. Ricarica per riprovare; la partita locale resta disponibile.');
}
async function loadCloud(){if(window.__CONQUER_REGIONAL_DEMO__)return;if(!State.user)return;cloudLoadState='loading';let result;try{result=await State.supabase.from('settlements').select('*').eq('world_cell_x',0).eq('world_cell_y',0).maybeSingle()}catch(error){cloudReadFailed(error);return false}const {data,error}=result;if(error){cloudReadFailed(error);return false}if(data){let repairedLandscape=false;try{window.ConquerHaulage?.reset?.();State.seed=data.terrain_seed;State.stonePaletteId=window.ConquerStoneColor?.normalized(data.policies?.stonePaletteId)||'gray';State.buildMasonryMaterial=data.policies?.buildMasonryMaterial==='brick'?'brick':'stone';State.biome=BIOMES[data.biome]?data.biome:State.biome;State.neighborBiomes=data.neighbor_biomes||{};State.structures=data.structures||[];window.ConquerSiege?.restore(data.policies?.siege);State.resources={...State.resources,...data.resources};for(const k of Object.keys(State.resources))State.resources[k]=Math.max(loadResourceFloor(),Number(State.resources[k])||0);if(data.camera&&Number.isFinite(data.camera.rotation))State.view.rotation=((data.camera.rotation%4)+4)%4;const cloudPolicies=data.policies||{};State.economy=cloudPolicies.economy||null;const socialMigration=window.ConquerSocialClasses?.migrateSave?.(State.structures,State.economy,{alreadyV2:cloudPolicies.village?.socialSchemaVersion===2});if(socialMigration)State.economy=socialMigration.economy;State.structures=migrateStructures(socialMigration?.structures||State.structures);State.diplomacy=cloudPolicies.diplomacy||null;State.combat=cloudPolicies.combat||null;State.heraldry=cloudPolicies.heraldry||State.heraldry||null;window.ConquerCombat?.restore(State.combat);State.policies={...State.policies,tax:cloudPolicies.tax??State.policies.tax,rations:cloudPolicies.rations??State.policies.rations,levy:cloudPolicies.levy??State.policies.levy,crenelStyle:cloudPolicies.crenelStyle??State.policies.crenelStyle,roofPitch:cloudPolicies.roofPitch??State.policies.roofPitch,unitHelmet:cloudPolicies.unitHelmet??State.policies.unitHelmet,unitShield:cloudPolicies.unitShield??State.policies.unitShield};State.season=['summer','autumn','winter','spring'].includes(cloudPolicies.season)?cloudPolicies.season:'summer';State.seasonOverride=['summer','autumn','winter','spring'].includes(cloudPolicies.seasonOverride)&&(cloudPolicies.ambientAutoV1===true||cloudPolicies.seasonOverride!=='summer')?cloudPolicies.seasonOverride:null;const legacyGrowth=cloudPolicies.village?.growthVersion!==3;State.village={...State.village,...(cloudPolicies.village||{}),socialSchemaVersion:2};if(legacyGrowth)State.village.growthVersion=1;State.village.privateMasonryMaterial=State.village.privateMasonryMaterial==='brick'?'brick':'stone';State.clock.day=Math.max(0,Number(cloudPolicies.clock?.day)||State.clock.day);
  State.daylightOverride=null;State.weatherOverride=null;
  resetLegacyVillageGrowth();if(State.village.founded){
    window.ConquerEconomy?.foundingCharter?.(State.village.wellId||State.structures.find(s=>s.type==='well')?.id);
    window.ConquerEconomy?.applyDevFloor?.(loadResourceFloor());
    window.ConquerEconomy?.syncBuilderResources?.();
  }else State.resources={...PROVISIONAL_RESOURCES};
  window.ConquerSiege?.syncAutoMastio?.();const cloudLandscape=cloudPolicies.landscape;if(cloudLandscape?.version===LANDSCAPE_GENERATION_VERSION&&Array.isArray(cloudLandscape.relief?.hills)&&Array.isArray(cloudLandscape.environment)){State.relief=cloudLandscape.relief;State.environment=cloudLandscape.environment;widenWatercourses();clearReliefBandCache();repairedLandscape=ensureStaticLandscape()}else{State.relief=null;State.environment=[];ensureStaticLandscape();repairedLandscape=true}window.ConquerStorageYard?.ensureForWell?.();ensureBorderEntrySelection();syncPrimaryRoadBridges();for(const structure of State.structures)if(window.ConquerIndustries?.is(structure))window.ConquerIndustries.normalizeFootprint(structure);if(State.village.founded)connectBorderMainRoadsInFrames(()=>{markDirty(true,['ground','base']);renderUI();draw()});rebuildSecondaryRoadsOnLoad();reconcileReactiveRoadNetwork();syncCompletedTowerWallColliders(true);reconcileGateMainConnections(true);reconcileSettlementAccessRoads(Infinity,true);invalidateSceneCache()}catch(err){cloudLoadState='error';markLoadFailed(JSON.stringify(data),err);return false}State.loadFailed=false;State.unsavedBattle=null;cloudLoadState='ready';if(repairedLandscape)await saveCloud();else saveLocal();renderUI();renderFunctionPanel();draw()}else cloudLoadState='ready';return true}
async function saveCloud(){if(window.__CONQUER_ASSET_LAB__)return;if(window.__CONQUER_REPLAY__)return;if(window.__CONQUER_REGIONAL_DEMO__){State.dirty=false;return;}if(saveBlocked()){status(window.__CONQUER_SCRIPT_LOAD_FAILURES__?.length?'Salvataggio bloccato: il gioco non si è caricato del tutto. Ricarica la pagina.':'Salvataggio bloccato: la partita salvata non è stata caricata ed è conservata. Avvia una nuova mappa per salvare di nuovo.');return}State.unsavedBattle=null;const localSaved=saveLocal();if(window.__CONQUER_CAMP_MODE__||window.__CONQUER_ATTACK_MODE__||!State.user){if(localSaved){document.getElementById('saveState').textContent=window.__CONQUER_CAMP_MODE__?'saved camp local':'saved local';State.dirty=false}return localSaved}if(cloudLoadState!=='ready'){document.getElementById('saveState').textContent='cloud save blocked';status('Scrittura cloud bloccata: caricamento cloud non completato. Ricarica per riprovare.');return false}const payload={user_id:State.user.id,world_cell_x:0,world_cell_y:0,terrain_seed:State.seed,biome:State.biome,neighbor_biomes:State.neighborBiomes,resources:State.resources,policies:{...State.policies,ambientAutoV1:true,buildMasonryMaterial:State.buildMasonryMaterial,stonePaletteId:State.stonePaletteId,economy:State.economy||null,diplomacy:State.diplomacy||null,siege:State.siege||null,combat:window.ConquerCombat?.serialize()||State.combat,heraldry:State.heraldry||null,season:State.season,seasonOverride:State.seasonOverride||null,village:State.village,clock:{day:State.clock.day},landscape:{version:LANDSCAPE_GENERATION_VERSION,relief:State.relief,environment:State.environment}},structures:State.structures,camera:State.view,updated_at:new Date().toISOString()};try{const {error}=await State.supabase.from('settlements').upsert(payload,{onConflict:'user_id,world_cell_x,world_cell_y'});if(error)throw error;State.dirty=false;document.getElementById('saveState').textContent='saved cloud';return true}catch(error){document.getElementById('saveState').textContent='cloud error';console.error(error);return false}}
document.getElementById('saveBtn').onclick=saveCloud;
// DEV: saved test layouts (layouts/<name>.json, the same format as the local save) replace the
// local game and reload it.
async function loadLayout(name){
  const res=await fetch('layouts/'+encodeURIComponent(name)+'.json',{cache:'no-store'});
  if(!res.ok){status('Layout '+name+' non trovato');return false}
  const text=await res.text();JSON.parse(text);
  localStorage.setItem(localStorageKey(),text);location.reload();return true;
}
// Scenario layouts are built by code instead of a saved file: CAMPAL (src/dev-campal-battle.js)
// needs its regiments formed and their opening orders, which a save does not carry.
const SCENARIO_LAYOUTS={CAMPAL:()=>window.ConquerCampalBattle?.start(),CAMPAL_AI:()=>window.ConquerCampalBattle?.startAI(),BALESTRE:()=>window.ConquerCampalBattle?.startCrossbow(),LEGGERI:()=>window.ConquerCampalBattle?.startLight(),CARICHE:()=>window.ConquerCampalBattle?.startCharges(),GIOSTRE:()=>window.ConquerCampalBattle?.startJousts(),ASSEDIO:()=>window.ConquerSiegeScenario?.load(),ARTIGLIERIA:()=>window.ConquerCampalBattle?.startArtillery()};
document.getElementById('devLayoutLoad')?.addEventListener('click',()=>{
  const name=document.getElementById('devLayoutName')?.value||'TEST';
  if(SCENARIO_LAYOUTS[name]){
    if(confirm('Caricare il layout '+name+'? La scena della sessione viene sostituita (non salvata finché non salvi).'))
      try{SCENARIO_LAYOUTS[name]()}catch(e){status('Layout '+name+': '+e.message)}
    return;
  }
  if(confirm('Caricare il layout '+name+'? La partita locale attuale viene sostituita.'))loadLayout(name).catch(e=>status('Layout non valido: '+e.message));
});
