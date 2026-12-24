'use strict';
// UI-SMALTI entry: one place per saved game, and nothing saved while the entry shows a land nobody has
// chosen (src/settlement-app-persistence.js, src/settlement-app-bootstrap.js, D-UI-SMALTI-261224).
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(__dirname+'/../'+p,'utf8');
const src=read('src/settlement-app-persistence.js'),boot=read('src/settlement-app-bootstrap.js');
const head=src.slice(src.indexOf('const LOCAL_STORAGE_SCHEMA='),src.indexOf('// DEV sessions keep'));
const guard=src.slice(src.indexOf('function saveBlocked('),src.indexOf('// The local save as a string'));
const MAIN='conquer.settlement.0.0';
let checks=0;const check=(name,fn)=>{fn();checks++;console.log('ok',name)};

function storage(entries={}){
  const m=new Map(Object.entries(entries));
  return {m,getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),key:i=>[...m.keys()][i]??null,get length(){return m.size}};
}
function page({local={},session={},search='?ui=3',host='127.0.0.1',path='/index.html',flags={}}={}){
  const ctx=vm.createContext({window:{...flags},location:{hostname:host,pathname:path,search},URLSearchParams,localStorage:storage(local),sessionStorage:storage(session),State:{seed:1},Date,Math,JSON});
  vm.runInContext(head+guard,ctx);
  return {ctx,run:code=>vm.runInContext(code,ctx),saves:ctx.window.ConquerSaves,entry:ctx.window.__CONQUER_ENTRY__,local:ctx.localStorage.m,session:ctx.sessionStorage.m};
}
const plain=x=>JSON.parse(JSON.stringify(x));
const save=(o={})=>JSON.stringify({schema:2,seed:7,biome:'plains',structures:[{id:'w',type:'well'}],village:{founded:true,name:'Rocca'},clock:{day:3.5},savedAt:1000,...o});
const A='gaaaaaaaaaa',B='gbbbbbbbbbb',slot=id=>MAIN+'.slot.'+id;

check('the village everybody has keeps its key; the others have their own',()=>{
  assert.equal(page({search:''}).run('localStorageKey()'),MAIN);
  assert.equal(page({session:{'conquer.play':A}}).run('localStorageKey()'),slot(A));
  assert.equal(page({session:{'conquer.play':A},host:'x.github.io',path:'/CONQUER/dev/index.html'}).run('localStorageKey()'),'conquer.pages.dev.schema2.settlement.0.0.slot.'+A);
  assert.equal(page({session:{'conquer.play':'../evil'}}).run('localStorageKey()'),MAIN,'an unknown id is not a key');
  for(const [flag,key] of [['__CONQUER_REPLAY__','conquer.replay.sandbox'],['__CONQUER_ASSET_LAB__','conquer.assetlab.sandbox'],['__CONQUER_CAMP_MODE__','conquer.camp.schema2.settlement.0.0'],['__CONQUER_ATTACK_MODE__','conquer.assedio.schema2.portoreale']]){
    const p=page({session:{'conquer.play':A},flags:{[flag]:true}});
    assert.equal(p.run('localStorageKey()'),key);
    assert.equal(page({flags:{[flag]:true}}).entry,null,flag+' has no entry');
  }
});
check('a frame of the campaign shares the tab, not the game played in it',()=>{
  const p=page({session:{'conquer.play':A},local:{'conquer.ui.v2':'3',[slot(A)]:save()},search:'?campaign=settlement',flags:{__CONQUER_CAMPAIGN__:'settlement'}});
  assert.equal(p.run('localStorageKey()'),MAIN);assert.equal(p.entry,null);assert.equal(p.saves.current(),'main');
});
check('the entry opens with ?ui=3 only, and not on the tab that is already playing',()=>{
  assert.equal(page().entry,'land','no game yet: State is only a preview');
  assert.equal(page({local:{[MAIN]:save()}}).entry,'title');
  assert.equal(page({search:'',local:{'conquer.ui.v2':'3',[MAIN]:save()}}).entry,'title','remembered choice');
  assert.equal(page({search:'?ui=1',local:{'conquer.ui.v2':'3'}}).entry,null,'the address wins');
  assert.equal(page({search:''}).entry,null);
  assert.equal(page({session:{'conquer.play':'main'}}).entry,null,'F5 goes on playing');
});
check('the title loads the last game played, from its own place',()=>{
  const p=page({local:{[MAIN]:save(),[slot(A)]:save({savedAt:3000,village:{founded:true,name:'Nuova'}}),[slot(B)]:save({savedAt:2000})}});
  assert.equal(p.saves.current(),A);assert.equal(p.run('localStorageKey()'),slot(A));
  assert.deepEqual(plain(p.saves.list()).map(g=>g.id),[A,B,'main']);
  assert.deepEqual(plain(p.saves.list()[0]),{id:A,name:'Nuova',seed:7,biome:'plains',day:3.5,difficulty:'normal',heraldry:null,savedAt:3000});
});
check('an untouched classic map is not a game; an unreadable save is shown, never opened by itself',()=>{
  const empty=save({village:{founded:false},structures:[{id:'r',type:'road',auto:true}]});
  assert.deepEqual(plain(page({local:{[MAIN]:empty}}).saves.list()),[]);assert.equal(page({local:{[MAIN]:empty}}).entry,'land');
  assert.equal(page({local:{[slot(A)]:empty}}).saves.list().length,1,'a land chosen in the entry is a game before its village');
  const p=page({local:{[MAIN]:save(),[slot(A)]:'{broken'}});
  assert.equal(p.saves.current(),'main');assert.equal(p.saves.list().find(g=>g.id===A).broken,true);
  assert.equal(page({local:{[slot(A)]:'{broken'}}).entry,'land');
});
check('nothing is saved from the title, while a land is being chosen, or from a battle; a game in play saves',()=>{
  assert.equal(page().run('saveBlocked()'),true);
  const p=page({local:{[MAIN]:save()}});assert.equal(p.entry,'title');assert.equal(p.run('saveBlocked()'),true);
  p.ctx.window.__CONQUER_ENTRY__='land';assert.equal(p.run('saveBlocked()'),true);
  p.ctx.window.__CONQUER_ENTRY__=null;assert.equal(p.run('saveBlocked()'),false);p.ctx.window.__CONQUER_BATTLE__=true;assert.equal(p.run('saveBlocked()'),true);
});
check('another tab cannot send this one\'s saves elsewhere, nor can leaving to the title',()=>{
  const p=page({session:{'conquer.play':A}});
  p.session.set('conquer.play',B);assert.equal(p.run('localStorageKey()'),slot(A));
  p.saves.leave();assert.equal(p.session.has('conquer.play'),false);assert.equal(p.run('localStorageKey()'),slot(A),'the page still holds that game');
});
check('deleting a game leaves every other key as it was',()=>{
  const keep={[MAIN]:save(),[slot(B)]:save(),[MAIN+'.corrupt.5']:'x','conquer.journal.7':'[]',['conquer.journal.'+B+'.7']:'[]','conquer.sound.mixer.v1':'{}'};
  const p=page({local:{...keep,[slot(A)]:save(),[slot(A)+'.corrupt.9']:'y',['conquer.journal.'+A+'.7']:'[1]'}});
  assert.equal(p.saves.remove(A),true);assert.deepEqual(Object.fromEntries(p.local),keep);
  assert.equal(p.saves.remove('settlement'),false);assert.deepEqual(Object.fromEntries(p.local),keep);
  assert.equal(p.saves.remove('main'),true);
  assert.deepEqual([...p.local.keys()].sort(),[slot(B),'conquer.journal.'+B+'.7','conquer.sound.mixer.v1'].sort());
});
check('a requested new game starts once, in its own empty place only',()=>{
  const ask=JSON.stringify({id:A,seed:5,biome:'hills',difficulty:'hard'});
  const p=page({session:{'conquer.play':A,'conquer.play.new':ask}});
  assert.equal(p.run('takeNewGame()').seed,5);assert.equal(p.run('takeNewGame()'),null,'F5 does not start it again');
  assert.equal(page({session:{'conquer.play':'main','conquer.play.new':ask}}).run('takeNewGame()'),null);
  assert.equal(page({session:{'conquer.play':A,'conquer.play.new':ask},local:{[slot(A)]:save()}}).run('takeNewGame()'),null,'never over a save');
  assert.match(page().saves.newId(),/^g[0-9a-z]{8,20}$/);
});
check('the one cloud settlement belongs to the first village',()=>{
  const line=src.match(/async function initSupabase\(\)\{.*/)[0];
  assert.match(line,/if\(window\.__CONQUER_ENTRY__==='land'\|\|playedGame&&playedGame!==MAIN_GAME\)return;for\(/);
});

// ---- boot ----
function runBoot(flags,fresh){
  const calls=[],handlers={},note=name=>(...a)=>{calls.push(name);return a[0]};
  const ctx=vm.createContext({State:{clock:{day:0},structures:[1],village:{}},BIOMES:{plains:{},hills:{}},document:{getElementById:()=>({classList:{contains:()=>false}})},
    window:{addEventListener:(t,fn)=>{handlers[t]=fn},ConquerEconomy:{bind:note('bind')},ConquerCombat:{restore:note('combat')},ConquerSaves:{play:note('play')},...flags}});
  for(const n of ['loadLocal','ensureBorderEntrySelection','renderUI','resize','fit','initSupabase','togglePause','clearReliefBandCache'])ctx[n]=note(n);
  ctx.ensureStaticLandscape=()=>{calls.push('landscape');return true};ctx.saveLocal=()=>{calls.push('saveLocal');return true};ctx.takeNewGame=()=>fresh||null;
  vm.runInContext(boot,ctx);
  return {ctx,calls,handlers};
}
check('with no game the page waits: State stays untouched until a land is chosen, then boots as usual',()=>{
  const {ctx,calls,handlers}=runBoot({__CONQUER_ENTRY__:'land'});
  assert.deepEqual(calls,[]);
  handlers.keydown({key:' ',code:'Space',target:{tagName:'BODY'},preventDefault(){}});assert.deepEqual(calls,[],'no game shortcuts on the entry');
  ctx.game={id:A,seed:42,biome:'hills',difficulty:'hard',heraldry:{pattern:'pale'}};
  assert.equal(vm.runInContext('beginGame(game)',ctx),true);
  assert.deepEqual(calls,['play','clearReliefBandCache','combat','bind','landscape','saveLocal','ensureBorderEntrySelection','renderUI','resize','fit','initSupabase','saveLocal']);
  assert.equal(ctx.window.__CONQUER_ENTRY__,null);
});
check('a new game: its land, arms and threats, at eight in the morning',()=>{
  const {ctx,calls}=runBoot({},{id:A,seed:42,biome:'hills',difficulty:'hard',heraldry:{pattern:'pale'}}),S=ctx.State;
  assert.ok(!calls.includes('loadLocal'));
  assert.deepEqual([S.seed,S.biome,S.combat.threats.difficulty,S.heraldry.pattern,S.clock.day*24,S.structures.length],[42,'hills','hard','pale',8,0]);
  assert.equal(runBoot({},{id:A,seed:1,biome:'moon'}).ctx.State.biome,'plains');
});
check('an existing game boots exactly as before',()=>assert.deepEqual(runBoot({__CONQUER_ENTRY__:'title'}).calls,['loadLocal','bind','landscape','saveLocal','ensureBorderEntrySelection','renderUI','resize','fit','initSupabase']));
console.log(checks+' saved-games checks passed');
