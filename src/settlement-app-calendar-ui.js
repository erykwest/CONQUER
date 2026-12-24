'use strict';
// Calendar UI, weather controls and new map lifecycle. Extracted verbatim from settlement-app.js.
const CALENDAR_MONTHS=[
  {name:'Gen',days:31},{name:'Feb',days:28},{name:'Mar',days:31},{name:'Apr',days:30},
  {name:'Mag',days:31},{name:'Giu',days:30},{name:'Lug',days:31},{name:'Ago',days:31},
  {name:'Set',days:30},{name:'Ott',days:31},{name:'Nov',days:30},{name:'Dic',days:31}
];
const CALENDAR_EPOCH_DAY_OF_YEAR=151; // Day 0 = 1 June, Year 1.
function calendarDateFromDay(day=State.clock.day){
  const absolute=Math.max(0,Math.floor(Number(day)||0))+CALENDAR_EPOCH_DAY_OF_YEAR;
  const year=Math.floor(absolute/365)+1;
  let dayOfYear=absolute%365,month=0;
  while(month<CALENDAR_MONTHS.length-1&&dayOfYear>=CALENDAR_MONTHS[month].days){
    dayOfYear-=CALENDAR_MONTHS[month].days;
    month++;
  }
  return{year,month,day:dayOfYear+1,name:CALENDAR_MONTHS[month].name};
}
function seasonForMonth(month){
  if(month===11||month<=1)return'winter';
  if(month<=4)return'spring';
  if(month<=7)return'summer';
  return'autumn';
}
let lastAutumnFoliageStep=-1;
function syncAutumnFoliage(){
  const step=autumnFoliageStep();
  if(step===lastAutumnFoliageStep)return false;
  lastAutumnFoliageStep=step;
  // Canvas forest sprites live in landscape; urban corner trees live in base.
  // World3D only re-uploads tree geometry because its atlas signature is unchanged.
  if(step>=0)invalidateSceneCache(['landscape','base']);
  return true;
}
// The winter look (bare / snow / thaw, blizzard on snow days) moves with the day and the weather.
let lastWinterLook=null;
function syncWinterLook(){
  const look=(typeof winterPhase==='function'?winterPhase():null);
  if(look===lastWinterLook)return false;
  lastWinterLook=look;invalidateSceneCache();return true;
}
// Spring undergrowth and meadow flowers change by date while the season stays the same, so track
// the ground key (2D cache + 3D ground bake) and repaint when it flips.
let lastForestGroundKey=null;
function syncSpringUndergrowth(){
  if(typeof forestGroundKey!=='function')return false;
  const key=forestGroundKey()+'|'+treesBare()+'|'+springFlowersOn();
  if(key===lastForestGroundKey)return false;
  lastForestGroundKey=key;
  invalidateSceneCache(['landscape','base']);
  return true;
}
function syncSeasonToCalendar(){
  const next=State.seasonOverride||seasonForMonth(calendarDateFromDay().month);
  if(State.season===next){syncAutumnFoliage();syncWinterLook();syncSpringUndergrowth();return false}
  State.season=next;
  syncAutumnFoliage();
  syncWinterLook();
  syncSpringUndergrowth();
  document.querySelectorAll('[data-season]').forEach(b=>b.classList.toggle('active',b.dataset.season===State.seasonOverride));
  invalidateSceneCache();
  return true;
}
function syncDevButtons(){
  document.querySelectorAll('[data-dev-build]').forEach(b=>{const active=devBuildMode(b.dataset.devBuild);b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
  document.querySelectorAll('[data-private-masonry]').forEach(b=>{
    const active=b.dataset.privateMasonry===(State.village.privateMasonryMaterial||'stone');
    b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
  });
  document.querySelectorAll('[data-build-masonry]').forEach(b=>{
    const active=b.dataset.buildMasonry===State.buildMasonryMaterial;
    b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
  });
  document.querySelectorAll('[data-visual-palette]').forEach(b=>{
    const active=b.dataset.visualPalette===State.visualPalette;
    b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
  });
  document.querySelectorAll('[data-season]').forEach(b=>b.classList.toggle('active',b.dataset.season===State.seasonOverride));
  document.querySelectorAll('[data-light-override]').forEach(b=>b.classList.toggle('active',b.dataset.lightOverride===State.daylightOverride));
  document.querySelectorAll('[data-weather-override]').forEach(b=>b.classList.toggle('active',b.dataset.weatherOverride===State.weatherOverride));
  const cutawayAll=document.getElementById('devCutawayAll');
  if(cutawayAll){
    const eligible=State.structures.filter(cutawayEligible);
    const allOn=eligible.length>0&&eligible.every(structureCutaway);
    cutawayAll.classList.toggle('active',allOn);
    cutawayAll.textContent=allOn?'Cutaway ALL ✓':'Cutaway ALL';
    cutawayAll.disabled=!eligible.length;
  }
}
function solarClockLabel(day=State.clock.day){
  const fraction=((day%1)+1)%1,minutes=Math.floor(fraction*24*60+1e-8);
  return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
}
// Save resource names and values are data, including unknown keys from older saves.
function renderResourceBar(resources,icons){
  const host=document.getElementById('resources'),fragment=document.createDocumentFragment();
  for(const [key,value] of Object.entries(resources)){
    const item=document.createElement('span'),amount=document.createElement('b');
    const name=(typeof RES_NAMES_IT!=='undefined'&&RES_NAMES_IT[key])||key;
    item.className='res';item.title=name;item.setAttribute('aria-label',name);item.textContent=`${Object.hasOwn(icons,key)?icons[key]:key} `;
    amount.textContent=String(value);item.append(amount);fragment.append(item);
  }
  host.replaceChildren(fragment);
}
function renderUI(){syncSeasonToCalendar();const cal=calendarDateFromDay();document.getElementById('seedLabel').textContent=State.seed;document.getElementById('villageLabel').textContent=State.village.name||'—';document.getElementById('biomeLabel').textContent=BIOMES[State.biome]?.label||State.biome;document.getElementById('biomeSelect').value=State.biome;document.getElementById('dayLabel').textContent=`${['Lun','Mar','Mer','Gio','Ven','Sab · Mercato','Dom · Riposo'][window.ConquerEconomy?.weekday(State.clock.day)??0]} · ${cal.day} ${cal.name} · Y${cal.year} · ${solarClockLabel()} · Day ${State.clock.day.toFixed(1)}`;syncDevButtons();const icons={gold:'🪙',population:'👥',food:'🌾',wood:'🪵',stone:'🪨',clay:'🧱',metal:'⛓',equipment:'⚔'};window.ConquerEconomy?.syncBuilderResources?.();renderResourceBar(State.resources,icons);window.ConquerEconomy?.render();const kr=window.ConquerCombat?.knightRecruitment?.();const ks=document.getElementById('knightRoster');if(ks&&kr){ks.textContent=`Cavalieri ${kr.current}/${kr.limit} · Noble room ${kr.rooms} · Stalla ${kr.horses} cavalli`;const btn=document.getElementById('recruitKnight');if(btn)btn.disabled=kr.current>=kr.limit}
  // Update selected construction site without rebuilding the whole room panel.
  const selected=typeof selectedStructure==='function'?selectedStructure():null;
  if(selected?.construction?.version===2){
    const panel=document.getElementById('functionPanel');
    const site=panel?.querySelector('[data-construction-status]');
    if(site&&underConstruction(selected)){
      site.textContent='Under construction · '+constructionWorkStatus(selected)+
        ' · ~'+remainingDays(selected).toFixed(1)+' workdays';
      const fill=site.parentElement?.querySelector('.progress i');
      if(fill)fill.style.width=(constructionProgress(selected)*100).toFixed(1)+'%';
    }
    const wages=panel?.querySelector('[data-site-wages]');
    if(wages&&typeof siteLaborText==='function')
      wages.textContent=siteLaborText(selected);
  }
}
function visibleCanvasCenter(){
  const r=canvas.getBoundingClientRect();
  return{x:r.width/2,y:r.height/2};
}
function rotateCamera(delta){
  const pivot=visibleCanvasCenter(),anchor=s2w(pivot.x,pivot.y);
  State.view.rotation=((State.view.rotation||0)+delta+4)%4;
  const after=w2s(anchor);
  State.view.x+=pivot.x-after.x;State.view.y+=pivot.y-after.y;
  State.draft=null;invalidateSceneCache();saveLocal();draw();status('View rotation: '+cameraRotationDegrees()+'°');
}
// Free camera yaw (middle-mouse drag). `turns` is in quarter-turn units and may be fractional;
// the world point under `pivot` (screen px) stays put. Snaps to 15° steps when asked.
function cameraRotationDegrees(){return Math.round((((State.view.rotation||0)%4+4)%4)*90*10)/10%360}
function setCameraRotation(turns,{pivot=visibleCanvasCenter(),anchor=null,snap=false}={}){
  if(snap)turns=Math.round(turns*6)/6;
  turns=((turns%4)+4)%4;
  if(Math.abs(turns-Math.round(turns))<1e-9)turns=Math.round(turns)%4;
  const a=anchor||s2w(pivot.x,pivot.y);
  State.view.rotation=turns;
  const after=w2s(a);
  State.view.x+=pivot.x-after.x;State.view.y+=pivot.y-after.y;
  State.draft=null;invalidateSceneCache();cameraChanged();
}
function syncPlanToggle(){
  const btn=document.getElementById('planToggle');
  if(btn){btn.classList.toggle('active',isPlanView());btn.title=isPlanView()?'Back to isometric view':'Plan view (top-down) for precise joints'}
}
function togglePlanView(){
  // Keep the world point under the screen centre fixed; isometric → plan is roughly scale-preserving.
  const pivot=visibleCanvasCenter(),anchor=s2w(pivot.x,pivot.y);
  State.view.plan=!isPlanView();
  const after=w2s(anchor);
  State.view.x+=pivot.x-after.x;State.view.y+=pivot.y-after.y;
  State.draft=null;invalidateSceneCache();syncPlanToggle();saveLocal();draw();
  status(isPlanView()?'Plan view: top-down, heights flattened':'Isometric view');
}
function panCamera(dx,dy){
  State.view.x+=dx;State.view.y+=dy;invalidateSceneCache();saveLocal();cameraChanged();
}
function setTimeSpeed(speed){
  speed=Number(speed)||0;
  const wasRunning=State.clock.speed>0;
  if(speed>0)State.clock.lastSpeed=speed;
  else if(State.clock.speed>0)State.clock.lastSpeed=State.clock.speed;
  State.clock.speed=speed;

  // Restart the discrete simulation clock from the exact current day when
  // leaving pause. Otherwise a stale logic cursor could rescan a large time span.
  if(speed>0&&!wasRunning){
    simLogicDay=State.clock.day;
    simLogicAt=performance.now();
    simDrawAt=0;
  }

  document.querySelectorAll('[data-speed]').forEach(x=>x.classList.toggle('active',Number(x.dataset.speed)===speed));
  status(speed===0?'Time paused':`Time ×${speed}`);
}
function togglePause(){
  if(State.clock.speed>0)setTimeSpeed(0);
  else setTimeSpeed(State.clock.lastSpeed||1);
}
function setLightOverride(mode){
  State.daylightOverride=State.daylightOverride===mode?null:mode;
  syncDevButtons();
  status(State.daylightOverride?('FORCE LIGHT: '+State.daylightOverride):'Luce: procedurale');
  draw();
}
function setWeatherOverride(kind){
  if(!['sun','rain','snow','storm','wind','fog'].includes(kind))return;
  State.weatherOverride=State.weatherOverride===kind?null:kind;
  weatherCacheKey='';weatherCacheValue=null;cloudLayerKey='';puddleCacheKey='';
  syncDevButtons();
  invalidateSceneCache('ground');
  draw();
  status(State.weatherOverride?('FORCE METEO: '+State.weatherOverride):'Meteo: procedurale');
  drawWeatherOverlay();
}
function toggleAllCutaways(){
  const eligible=State.structures.filter(cutawayEligible);
  if(!eligible.length){status('No cutaway-eligible structures');syncDevButtons();return}
  const enable=!eligible.every(structureCutaway);
  for(const s of eligible)s.cutaway=enable;
  markDirty(false,['castleBody','castleFront']);
  renderFunctionPanel();syncDevButtons();draw();
  status(enable?('CUTAWAY ALL: '+eligible.length+' structures'):'CUTAWAY ALL: off');
}
function setSeason(season){
  if(!['summer','autumn','winter','spring'].includes(season))return;
  const labels={summer:'Estate',autumn:'Autunno',winter:'Inverno',spring:'Primavera'};
  State.seasonOverride=State.seasonOverride===season?null:season;
  State.season=State.seasonOverride||seasonForMonth(calendarDateFromDay().month);
  syncAutumnFoliage();
  syncDevButtons();
  weatherCacheKey='';weatherCacheValue=null;cloudLayerKey='';puddleCacheKey='';
  invalidateSceneCache();saveLocal();draw();
  drawWeatherOverlay();
  status(State.seasonOverride?'FORCE SEASON: '+labels[State.seasonOverride]+' — clicca di nuovo per tornare al calendario':'Stagione: calendario automatico');
}
function setDevVisualPalette(next){
  if(next!=='stone'&&next!=='clay'||State.visualPalette===next)return;
  State.visualPalette=next;
  try{localStorage.setItem(DEV_VISUAL_PALETTE_KEY,next)}catch{}
  // Never markDirty or mutate resources/structures: this is a DEV visual preference.
  // Rebuild only architectural rasters. The 3D renderer's palette-keyed signatures
  // rebuild building/castle meshes on the next draw without rebaking ground textures.
  invalidateSceneCache(['base','castleBody','castleFront']);
  window.__conquerAssetCompiler?.clearComposite?.();
  syncDevButtons();draw();
  status('PALETTE: '+(next==='clay'?'CLAY · mattone e tegola':'STONE · pietra e antracite'));
}
function setPrivateMasonryMaterial(next){
  if(!['stone','brick'].includes(next)||State.village.privateMasonryMaterial===next)return;
  State.village.privateMasonryMaterial=next;
  markDirty(false,false,true);syncDevButtons();
  status('Nuove case private: '+(next==='brick'?'ARGILLA / MATTONI':'PIETRA')+' · le case esistenti non cambiano');
}
function setDevBuildMode(key){
  if(!['freeBuild','fastBuild'].includes(key))return;
  State.devBuild=State.devBuild||{};State.devBuild[key]=!devBuildMode(key);
  const completed=[];
  for(const s of State.structures.filter(underConstruction)){
    applyConstructionDev(s);if(!underConstruction(s))completed.push(s);
  }
  if(completed.length)runSettlementMaintenance('completion',completed);
  const cleared=window.ConquerForestry?.applyDev?.()||0;   // queued forest clearings too
  if(completed.length||cleared||devBuildMode('freeBuild'))markDirty(false,true);
  syncDevButtons();renderFunctionPanel();renderUI();draw();
}
function ensureDevControls(){
  document.querySelectorAll('[data-dev-build]').forEach(b=>b.onclick=()=>setDevBuildMode(b.dataset.devBuild));
  document.querySelectorAll('[data-private-masonry]').forEach(b=>b.onclick=()=>setPrivateMasonryMaterial(b.dataset.privateMasonry));
  document.querySelectorAll('[data-visual-palette]').forEach(b=>b.onclick=()=>setDevVisualPalette(b.dataset.visualPalette));
  document.querySelectorAll('[data-season]').forEach(b=>b.onclick=()=>setSeason(b.dataset.season));
  const monthSelect=document.getElementById('devMonth');
  if(monthSelect){
    // Jump to the 1st of the chosen month (next occurrence from today) and follow the calendar again.
    monthSelect.value=String(calendarDateFromDay().month);
    monthSelect.onchange=()=>{
      const m=Number(monthSelect.value),now=Math.floor(State.clock.day);
      let target=-1;
      for(let d=now;d<now+400;d++){const c=calendarDateFromDay(d);if(c.month===m&&c.day===1){target=d;break}}
      if(target<0)return;
      State.clock.day=target+(State.clock.day%1);
      State.seasonOverride=null;
      syncSeasonToCalendar();syncDevButtons();invalidateSceneCache();renderUI();draw();
    };
  }
  document.querySelectorAll('[data-light-override]').forEach(b=>b.onclick=()=>setLightOverride(b.dataset.lightOverride));
  document.querySelectorAll('[data-weather-override]').forEach(b=>b.onclick=()=>setWeatherOverride(b.dataset.weatherOverride));
  const cutawayAll=document.getElementById('devCutawayAll');
  if(cutawayAll)cutawayAll.onclick=toggleAllCutaways;
  const toggle=document.getElementById('devToggle'),panel=document.getElementById('devPanel');
  if(toggle&&panel)toggle.onclick=()=>{
    const open=panel.hidden;
    panel.hidden=!open;
    toggle.setAttribute('aria-expanded',String(open));
    toggle.textContent=open?'DEV ▴':'DEV ▾';
  };
  try{
    const key='conquer.devGroups',saved=JSON.parse(localStorage.getItem(key)||'null');
    document.querySelectorAll('#devPanel details.dev-group').forEach(d=>{
      if(saved&&d.dataset.devGroup in saved)d.open=!!saved[d.dataset.devGroup];
      d.addEventListener('toggle',()=>{
        const state={};document.querySelectorAll('#devPanel details.dev-group').forEach(g=>state[g.dataset.devGroup]=g.open);
        try{localStorage.setItem(key,JSON.stringify(state));}catch(_){}
      });
    });
  }catch(_){}
  syncDevButtons();
}
function freshLandscapeSeed(){
  if(window.crypto?.getRandomValues){
    const n=new Uint32Array(1);crypto.getRandomValues(n);
    return Math.max(1,n[0]&0x7fffffff);
  }
  return Math.max(1,Math.floor(Math.random()*2147483647));
}
function generateNewMap(){
  State.loadFailed=false;   // a fresh map may be saved again (the unreadable save stays backed up)
  // New games follow the calendar and procedural daylight/weather by default.
  State.seasonOverride=null;State.season=seasonForMonth(calendarDateFromDay(0).month);
  State.weatherOverride=null;State.daylightOverride=null;
  weatherCacheKey='';weatherCacheValue=null;cloudLayerKey='';puddleCacheKey='';
  window.ConquerSnowTracks?.reset();
  window.ConquerGore?.reset();
  State.clock.speed=0;
  State.clock.day=0;
  State.draft=null;State.selectedId=null;
  State.seed=freshLandscapeSeed();
  State.stonePaletteId=window.ConquerStoneColor?.randomForSeed(State.seed)||'gray';
  State.heraldry=null;
  State.diplomacy=null;
  window.ConquerDiplomacy?.reset();
  window.__conquerHeraldry?.reset();
  if(!window.__CONQUER_REGIONAL_DEMO__)localStorage.setItem('conquer.seed.0.0',String(State.seed));

  // True new-map reset: nothing from the previous settlement survives.
  State.relief=null;
  State.environment=[];
  State.structures=[];
  State.resources={...PROVISIONAL_RESOURCES};
  window.ConquerEconomy?.reset();
  window.ConquerSiege?.restore(null);
  State.combat=null;
  window.ConquerCombat?.restore(null);
  State.pendingWellId=null;
  State.selectedId=null;
  State.draft=null;
  State.village={
    name:null,wellId:null,founded:false,growthVersion:3,accessRoadVersion:0,
    growthStep:0,nextGrowthDay:null,roadPlan:null,baseRoadAngle:null
  };
  peasantPathCache.clear();peasantPathStale.clear();
  peasantPathSignature='';
  fieldWorkAssignmentCache={key:null,map:new Map()};

  clearReliefBandCache();
  generateRelief();
  generateEnvironment();
  invalidateNavigation(false);
  invalidateSceneCache();
  saveLocal();
  markDirty();
  renderUI();
  renderFunctionPanel();
  draw();

  const stats=State.relief?.stats||reliefStats();
  const pct=n=>Math.round((Number(n)||0)*100);
  const steepLevels=[1,2,3,4,5]
    .filter(h=>stats.steepByLevel?.[h])
    .map(h=>`H${h} ${pct(stats.steepByLevel[h].ratio)}%`)
    .join(' · ');
  const l1Gap=stats.minL1Gap==null?'—':Number(stats.minL1Gap).toFixed(1)+'U';
  status(`Nuova mappa · seed ${State.seed} · colline ${pct(stats.coverage)}% · ${steepLevels} · multi ${pct(stats.multiRatio)}% · edge max ${Number(stats.maxEdge||0).toFixed(1)}U · L1 gap ${l1Gap}`);
}
document.getElementById('newMapBtn').onclick=()=>{
  // A Guest world is stored in its own named slot. Never replace that world silently.
  if(window.__CONQUER_GUEST_SLOT__&&!confirm('Replace your current Guest world with a new random map? This will overwrite its local save slot.'))return;
  generateNewMap();
};
document.getElementById('rotateLeft').onclick=()=>rotateCamera(-1);
document.getElementById('rotateRight').onclick=()=>rotateCamera(1);
document.getElementById('planToggle').onclick=togglePlanView;
syncPlanToggle();
document.getElementById('biomeSelect').onchange=e=>{
  // Hills, mountains, water and woods all come from the biome recipe.
  State.biome=BIOMES[e.target.value]?e.target.value:'plains';clearReliefBandCache();generateRelief();State.environment=[];generateEnvironment();invalidateNavigation(false);
  State.structures=State.structures.filter(s=>!s.auto);
  if(State.village.founded){State.village.growthStep=0;State.village.nextGrowthDay=State.clock.day+.75;State.village.roadPlan=null;State.village.baseRoadAngle=null}
  markDirty(true,'all');renderUI();status('Biome: '+BIOMES[State.biome].label+' — automatic settlement growth reset');draw();
};
document.querySelectorAll('[data-speed]').forEach(b=>b.onclick=()=>setTimeSpeed(Number(b.dataset.speed)));
ensureDevControls();
document.getElementById('analyticsExportBtn')?.addEventListener('click',()=>window.__conquerAnalytics?.exportJson());
document.getElementById('analyticsClearBtn')?.addEventListener('click',()=>window.__conquerAnalytics?.clear());
let simLast=performance.now(),simPersistAt=performance.now(),simDrawAt=0,simMaintenanceAt=0,simUiAt=0,simLogicAt=0,simLogicDay=State.clock.day,weatherDrawAt=0,weatherLayerActive=false,lastWorldWeatherKey='',lastShadowPhaseKey=null;
