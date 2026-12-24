'use strict';
// Save safety (ported from audit-hardening #16): local saves survive storage failures and loads
// never inflate resources outside DEV.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const src=fs.readFileSync(__dirname+'/../src/settlement-app-persistence.js','utf8');

assert.match(src,/function saveLocal\(snapshot=null\)\{[\s\S]*?try\{localStorage\.setItem/,'saveLocal must trap setItem failures');
assert.match(src,/CONQUER local save failed/);
assert.doesNotMatch(src,/Math\.max\(10000,/,'no unconditional 10000 resource floor on load');
assert.equal((src.match(/restoreSavedResources\((?:x|saved)\.resources\)/g)||[]).length,2,'local and cloud loads use the shared DEV-only normalization');

// loadResourceFloor: 10000 only with ?dev=1 or the remembered conquer.dev flag.
const fnSrc=src.match(/function loadResourceFloor\(\)\{[\s\S]*?\n\}/)[0];
function floor(search,stored,throws){
  const ctx={URLSearchParams,location:{search},localStorage:{getItem:k=>{if(throws)throw new Error('blocked');return k==='conquer.dev'?stored:null}}};
  return vm.runInNewContext(fnSrc+';loadResourceFloor()',ctx);
}
assert.equal(floor('',null),0);
assert.equal(floor('?dev=1',null),10000);
assert.equal(floor('?dev=0','1'),0);
assert.equal(floor('','1'),10000);
assert.equal(floor('',null,true),0);

// saveLocal returns false (and does not throw) when storage is full.
const saveSrc=src.match(/function saveLocal\(snapshot=null\)\{[\s\S]*?\n\}/)[0];
const captureSrc=src.match(/function captureSettlementSave\(savedAt=Date\.now\(\)\)\{[\s\S]*?\n\}/)[0];
const reportSrc=src.match(/function reportLocalSaveFailure\(error\)\{[\s\S]*?\n\}/)[0];
const snapshotSrc=fs.readFileSync(__dirname+'/../src/settlement-save-snapshot.js','utf8');
const guardSrc=src.slice(src.indexOf('function markLoadFailed('),src.indexOf('let localSaveTimer='));
const indicator={textContent:''};
const ctx={window:{},performance,console:{warn(){}},document:{getElementById:()=>indicator},
  localStorage:{setItem(){throw new Error('QuotaExceededError')}},localStorageKey:()=>'k',LOCAL_STORAGE_SCHEMA:1,
  LANDSCAPE_GENERATION_VERSION:1,State:new Proxy({},{get:(t,k)=>k==='clock'?{day:0}:k==='view'?{}:undefined})};
assert.equal(vm.runInNewContext(snapshotSrc+captureSrc+reportSrc+guardSrc+saveSrc+';saveLocal()',ctx),false);
assert.equal(indicator.textContent,'local save failed');

// A load that throws half-way keeps the stored save: it is backed up once, autosave refuses to write
// over it, the player is told in Italian; a new map (new seed) or a good load lets saving resume.
const store=new Map(),msgs=[];
const ls={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k),
  key:i=>[...store.keys()][i]??null,get length(){return store.size}};
const good=JSON.stringify({seed:7,structures:[{id:'t',type:'tower'}],village:{founded:true}});
store.set('k',good);
const lctx=vm.createContext({window:{},performance,console:{warn(){}},document:{getElementById:()=>indicator},localStorage:ls,
  localStorageKey:()=>'k',LOCAL_STORAGE_SCHEMA:2,LANDSCAPE_GENERATION_VERSION:1,BIOMES:{},status:m=>msgs.push(m),
  migrateStructures:()=>{throw new Error('broken record')},
  State:{seed:1,clock:{day:0},view:{},resources:{},policies:{},village:{},structures:[]}});
const loadSrc=src.slice(src.indexOf('function loadLocal(){'),src.indexOf('async function initSupabase('));
vm.runInContext(snapshotSrc+captureSrc+reportSrc+guardSrc+saveSrc+'\n'+src.slice(src.indexOf('function restoreSavedSeason('),src.indexOf('function loadLocal(){'))+loadSrc,lctx);
const backups=()=>[...store.keys()].filter(k=>k.startsWith('k.corrupt.'));
vm.runInContext('loadLocal()',lctx);
assert.ok(lctx.State.loadFailed,'the failed load is flagged');
assert.equal(vm.runInContext('saveLocal()',lctx),false,'autosave refuses to write');
assert.equal(store.get('k'),good,'the stored save is not overwritten');
assert.equal(backups().length,1);assert.equal(store.get(backups()[0]),good,'a copy is set aside');
assert.match(msgs.join('\n'),/Salvataggio non caricato/,'the player is told');
vm.runInContext('loadLocal()',lctx);assert.equal(backups().length,1,'the same broken save is not copied twice');
store.set('k.corrupt.1','old1');store.set('k.corrupt.2','old2');vm.runInContext('loadLocal()',lctx);
assert.equal(backups().length,2,'at most the latest 2 copies');assert.ok(backups().every(k=>k!=='k.corrupt.1'));
// Cloud read/write state, rejected migrations and acknowledgements are exercised
// end-to-end by tests/extended-save.test.mjs, using the actual adapters.
// The replay viewer (MATCH-REPLAY) returns before any save; then the guard is the first check.
assert.match(src,/async function saveCloud\(\)\{\s*if\(window\.__CONQUER_ASSET_LAB__\|\|window\.__CONQUER_REPLAY__\)return false;\s*if\(window\.__CONQUER_REGIONAL_DEMO__\)\{[^}]*\}\s*if\(saveBlocked\(\)\)/,'cloud save refuses too');
lctx.State.seed=99;   // generateNewMap draws a fresh seed
assert.equal(vm.runInContext('saveLocal()',lctx),true,'a new map saves again');
assert.equal(lctx.State.loadFailed,false);assert.notEqual(store.get('k'),good);

// A DEV battle (src/dev-campal-battle.js, the real build()) replaces the settlement of the session: no
// automatic path writes it over the player's game, the player's own save does.
(async()=>{
  const read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8'),games=new Map(),timers=[];
  const shell=read('src/ui/shell.js');
  const settlement=()=>Array.from({length:167},(_,i)=>({id:'s'+i,type:i?'house':'well'}));
  const bctx=vm.createContext({performance,console,document:{getElementById:()=>indicator},status(){},
    localStorage:{setItem:(k,v)=>games.set(k,String(v)),getItem:k=>games.get(k)??null},localStorageKey:()=>'k',
    LOCAL_STORAGE_SCHEMA:2,LANDSCAPE_GENERATION_VERSION:1,cloudRead:{status:'idle',userId:null,generation:0},
    setTimeout:fn=>timers.push(fn),
    State:{seed:7,biome:'sea',clock:{day:3,speed:1},view:{x:0,y:0},resources:{},policies:{},village:{founded:true,name:'Prova'},structures:settlement()},
    // The battle's collaborators, only as far as build() needs them.
    clearReliefBandCache(){},invalidateNavigation(){},invalidateSceneCache(){},draw(){},w2s:()=>({x:0,y:0}),
    wrap:{getBoundingClientRect:()=>({width:800,height:600})},manAtArmsKit:()=>null,knightCrestKind:()=>null,
    ConquerCombatAppearance:{levyLook:()=>({})},ConquerSiege:{restore(){}},ConquerWallWalk:{invalidate(){}},
    alertCenter:{exportJournal:()=>[{id:'battle'}]},journalSeed:'7'});
  bctx.window=bctx;   // the page's globals: window.X and X are the same
  bctx.ConquerCombat={restore(c){bctx.State.combat={units:c.units,enemy:c.enemy}},threatState:()=>({}),serialize:()=>bctx.State.combat};
  const man=id=>[...bctx.State.combat.units,...bctx.State.combat.enemy].find(u=>u.id===id);
  bctx.ConquerFormationGame={reset(){},owns:()=>true,formRegiment(ids,o){man(o.standardBearerId).standardBearer=true;return{ok:true,size:ids.length}}};
  const run=code=>vm.runInContext(code,bctx);
  run(snapshotSrc);
  run(src.slice(src.indexOf('function markLoadFailed('),src.indexOf('function loadLocal(){'))+
    src.slice(src.indexOf('function captureSettlementSave('),src.indexOf("document.getElementById('saveBtn')")));
  run(read('src/dev-campal-battle.js'));
  run(shell.match(/const JOURNAL_KEY = [^\n]*\n/)[0]+shell.match(/const saveJournal = [^\n]*\n/)[0]);
  const stored=()=>JSON.parse(games.get('k'));
  run('saveLocal()');bctx.State.village.name='Modificata';run('scheduleLocalSave()');   // an edit whose save is still pending
  assert.equal(timers.length,1);
  run('ConquerCampalBattle.build()');
  assert.equal(bctx.State.structures.length,1,'the session is the battle field');
  assert.equal(stored().structures.length,167,'the stored game is still the settlement');
  assert.equal(stored().village.name,'Modificata','with the edits made just before the battle');
  const before=games.get('k');
  timers.shift()();                                                                    // the save scheduled before the battle
  assert.notEqual(run('saveLocal()'),true,'the cycle autosave does not write the battle');
  run('scheduleLocalSave()');timers.shift()();
  run('ConquerCampalBattle.build();saveLocal()');                                      // a second battle in the same session
  assert.equal(games.get('k'),before,'no automatic path writes over the settlement');
  assert.equal(indicator.textContent,'unsaved','the player sees that the battle is not saved');
  run('saveJournal()');assert.ok(!games.has('conquer.journal.7'),"the battle's alerts stay out of the settlement's journal");
  assert.equal(await run('saveCloud()'),true,'the player can save the battle');
  assert.equal(stored().structures.length,1);assert.equal(stored().combat.enemy.length,245);
  bctx.State.village.name='Dopo';assert.equal(run('saveLocal()'),true,'from then on the battle is the stored game: autosave as usual');
  assert.equal(stored().village.name,'Dopo');
  run('saveJournal()');assert.ok(games.has('conquer.journal.7'));games.delete('conquer.journal.7');
  run('ConquerCampalBattle.build()');bctx.State.seed=99;                               // generateNewMap draws a fresh seed
  assert.equal(run('saveLocal()'),true,'a new map saves again');
  run('saveJournal()');assert.ok(!games.has('conquer.journal.7'),"leaving the battle does not write its alerts in the old map's journal");
  assert.match(src,/State\.loadFailed=false;State\.unsavedBattle=null;cloudRead\.status='ready'/,'a loaded cloud game saves again');

  console.log('save-safety regression PASS');
})().catch(e=>{console.error(e);process.exit(1)});
