'use strict';
// MATCH-REPLAY (src/match-replay.js): wiring in the game, then the recorder and the viewer in a sandbox.
// node qa/match-replay-regression.cjs
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
let passed=0;
const check=(name,fn)=>{fn();passed++;console.log('PASS '+name)};
// Values made inside the sandbox have its own prototypes: compare them as JSON.
const same=(a,b,msg)=>assert.equal(JSON.stringify(a),JSON.stringify(b),msg);

// ---- wiring --------------------------------------------------------------------------------------
const html=read('index.html'),persistence=read('src/settlement-app-persistence.js'),simulation=read('src/settlement-app-simulation.js');
const combat=read('src/settlement-combat.js'),render=read('src/settlement-combat-render.js'),gore=read('src/settlement-gore.js'),treb=read('src/settlement-trebuchets.js');
check('index.html: replay flag before the scripts, module loaded after the game, DEV group',()=>{
  const flag=html.indexOf("window.__CONQUER_REPLAY__ = new URLSearchParams(location.search).get('replay')");
  assert.ok(flag>0,'replay flag');
  assert.ok(flag<html.indexOf('settlement-app-persistence.js'),'flag set before the save code runs');
  assert.match(html,/!window\.__CONQUER_REPLAY__\) import\('https:\/\/esm\.sh\/@supabase/,'no cloud client in the viewer');
  const mod=html.indexOf('<script src="./src/match-replay.js');
  assert.ok(mod>html.indexOf('<script src="./src/settlement-app-bootstrap.js')&&mod>html.indexOf('<script src="./src/settlement-combat.js'),'module after bootstrap and combat');
  for(const id of ['devReplay','devReplayRecord','devReplayList','devReplayImport'])assert.ok(html.includes('id="'+id+'"'),id);
});
check('persistence: the viewer has its own slot and never saves',()=>{
  assert.match(persistence,/if\(window\.__CONQUER_REPLAY__\)return 'conquer\.replay\.sandbox';/);
  assert.match(persistence,/function saveLocal\(snapshot=null\)\{\n  if\(window\.__CONQUER_ASSET_LAB__\)return;\n  if\(window\.__CONQUER_REPLAY__\)return;/);
  assert.match(persistence,/async function saveCloud\(\)\{\n  if\(window\.__CONQUER_ASSET_LAB__\|\|window\.__CONQUER_REPLAY__\)return false;/);
  assert.match(persistence,/async function initSupabase\(\)\{if\(window\.__CONQUER_ASSET_LAB__\)return;if\(window\.__CONQUER_REPLAY__\)return;/);
  assert.match(persistence,/function localSavePayload\(\)\{return captureSettlementSave\(\)\}/);
  assert.match(persistence,/return window\.ConquerSaveSnapshot\.capture\(State,\{schema:LOCAL_STORAGE_SCHEMA,/);
  assert.match(persistence,/localStorage\.setItem\(localStorageKey\(\),snapshot\?\?localSavePayload\(\)\)/,'saveLocal writes the same payload');
});
check('simulation: the viewer branch skips every tick; the recorder samples after the combat tick',()=>{
  const branch=simulation.indexOf('if(replay?.ready){'),tick=simulation.indexOf('}else if(State.clock.speed>0){');
  assert.ok(branch>0&&tick>branch,'viewer branch before the simulation');
  assert.ok(simulation.indexOf('window.ConquerReplay?.tick?.();')>simulation.indexOf('window.ConquerCombat.tick(dt*State.clock.speed)'),'sample after the combat tick');
});
check('simulation: a viewer frame that throws is logged and does not stop the loop',()=>{
  const line=simulation.match(/^ *try\{replay\.frame\(rawDtMs\)\}catch.*$/m)[0],logged=[],err=new Error('broken sample');
  vm.runInNewContext(line,{replay:{frame(){throw err}},rawDtMs:16,console:{error:(...a)=>logged.push(a)}});
  assert.equal(logged.length,1);assert.equal(logged[0][0],'CONQUER_REPLAY_FRAME_ERROR');assert.equal(logged[0][1],err);
});
check('combat, renderer, gore, trebuchets: replay hooks',()=>{
  assert.match(combat,/readState:\(\)=>\(\{combat,selected,selectedIds,selectionDrag,view:replayView\}\)/);
  assert.match(combat,/if\(replayView\?\.side===1\)return hostileObservers\(\);/);
  assert.match(combat,/if\(civilOverride\)return civilOverride\(p,house,resident\);/);
  assert.match(combat,/if\(!window\.__CONQUER_REPLAY__\)updateAlert\(sources\);/,'no alarms raised by the viewer');
  assert.match(combat,/replay:\{get combat\(\)\{return combat\},/);
  assert.match(render,/const seeAll=!!replayView\?\.all,attackerEyes=!seeAll&&replayView\?\.side===1;/);
  assert.match(render,/if\(attackerEyes&&!u\.defeated&&!spotted\(u,ownSources\)\)continue;/);
  assert.match(gore,/if\(tap\)tap\('corpse',c\);return c;/);
  assert.match(treb,/function replace\(items\)\{list\.length=0;/);
});

// ---- engine in a sandbox -------------------------------------------------------------------------
function sandbox(){
  let wall=1000;
  const animCalls=[];
  const combatObj={units:[],enemy:[],storms:[]};
  const anim={clock:null,strike(u,foe,delay){animCalls.push(['strike',u,foe,delay,anim.clock])},hurt(u){animCalls.push(['hurt',u])},fall(u,d,foe){animCalls.push(['fall',u,foe])},
    knock(){},unhorse(){},reset(){animCalls.push(['reset'])},setClock(t){anim.clock=t}};
  const fx={shots:[],stones:[],meleeFlashes:[],elapsed:0};
  const ctx={
    console,JSON,Math,Number,String,Object,Array,Map,Set,WeakSet,WeakMap,Float32Array,Uint8Array,Promise,Buffer,Date,Error,
    performance:{now:()=>wall},setTimeout:()=>0,
    BASE_DAYS_PER_SECOND:1/48,
    State:{clock:{day:10,speed:1},view:{scale:1,x:0,y:0,rotation:0},structures:[{id:'w1',type:'wall',level:2,siegeIntegrity:{core:{hp:100,max:100}}}],
      siege:{ruins:[]},fire:null,seed:7,season:'summer',biome:'test',relief:{hills:[]},environment:[]},
    localSavePayload:()=>JSON.stringify({landscape:{relief:{hills:[],seed:1},environment:[]}}),
    window:{}
  };
  ctx.window=ctx;ctx.globalThis=ctx;
  ctx.ConquerCombat={replay:{combat:combatObj,setView(v){ctx.view=v},setCivil(o,t){ctx.civil={o,t}}},invalidateRoutes(){}};
  ctx.ConquerCombatAnim=anim;
  ctx.ConquerCombatRules={visualEffects:()=>fx};
  ctx.ConquerTrebuchets={list:()=>[],replace(l){ctx.trebs=l},clear(){}};
  ctx.ConquerGore={setTap(f){ctx.goreTap=f},addStain(p,o){(ctx.goreAdded||(ctx.goreAdded=[])).push(o)},addArrow(){},addCorpse(){},reset(){ctx.goreAdded=[]}};
  vm.createContext(ctx);
  vm.runInContext(read('src/match-replay.js'),ctx,{filename:'match-replay.js'});
  return {ctx,R:ctx.ConquerReplay,combat:combatObj,anim,animCalls,fx,advance:(s)=>{ctx.State.clock.day+=s/48;wall+=s*1000/3}};
}
check('visual fields: routes and private fields left out, next step kept',()=>{
  const {R}=sandbox();
  const f=R._forTest.visualFields({id:'a',x:1,y:2,z:0,kind:'infantry',path:[{x:5,y:6},{x:7,y:8}],pathIndex:1,legs:[1],_cache:3,stats:{hp:9},fn(){}},null);
  assert.equal(f.kind,'infantry');assert.equal(f.nx,7);assert.equal(f.ny,8);
  for(const k of ['x','y','z','path','pathIndex','legs','_cache','fn'])assert.ok(!(k in f),k);
  assert.equal(f.stats,'{"hp":9}');
  const a=new Float32Array([1.5,-2,3e3]);assert.deepEqual([...R._forTest.b64ToF32(R._forTest.f32ToB64(a))],[...a]);
});
check('recorder: deltas between checkpoints, rosters, topology, animation events, effects, gore',()=>{
  const {ctx,R,combat,anim,fx}=sandbox(),S=ctx.State;
  const a={id:'a',x:0,y:0,kind:'infantry',stats:{hp:10},engaged:false},b={id:'b',x:10,y:0,kind:'archer',faction:'dev_hostile',stats:{hp:8}};
  combat.units.push(a);combat.enemy.push(b);
  const realStrike=anim.strike;
  assert.equal(R.start({title:'T'}).ok,true);
  assert.notEqual(anim.strike,realStrike,'animation wrapped while recording');
  const step=s=>{ctx.State.clock.day+=s/48;R.tick()};
  // a quarter second later: a moves, b is hit
  step(.25);a.x=1;b.stats.hp=5;R.tick();step(.25);
  anim.strike(a,b,.1);
  fx.shots.push({from:{x:0,y:0,z:0},to:{x:10,y:0,z:0},start:1,duration:.5});fx.elapsed=1.1;
  ctx.goreTap('stain',{x:3,y:4,showAt:5,day:10});
  step(.25);
  // a new man joins, a wall breaks
  const c={id:'c',x:5,y:5,kind:'infantry',stats:{hp:10}};combat.enemy.push(c);
  S.structures[0].level=1;S.structures[0].siegeIntegrity.core.hp=40;
  step(.25);
  for(let i=0;i<20;i++)step(.25);
  const replay=R.stop();
  assert.equal(anim.strike,realStrike,'animation unwrapped after stop');
  const s=replay.samples;
  assert.equal(s[0].cp,1,'first sample is a checkpoint');
  assert.ok(s[0].v&&s[0].v[0].kind==='infantry'&&s[0].v[1].kind==='archer','checkpoint has every field');
  const moved=s.findIndex((x,i)=>i>0&&x.v&&x.v[1]&&x.v[1].stats);
  assert.ok(moved>0,'hp change recorded');
  assert.ok(!s[moved].v[1].kind,'unchanged fields are not repeated');
  assert.equal(replay.rosters.length,2,'new roster when a man joins');
  same(replay.rosters[1][1],['b','c']);
  assert.equal(replay.topos.length,2,'topology snapshot when a wall loses a level');
  assert.ok(s.some(x=>x.i&&x.i.w1&&JSON.parse(x.i.w1).core.hp===40),'damage recorded');
  assert.equal(replay.events.length,1);same(replay.events[0].a,['a','b',.1]);
  assert.ok(s.some(x=>x.x&&x.x[0][0]==='shot'),'arrow recorded');
  assert.ok(s.some(x=>x.g&&x.g[0].k==='stain'),'gore recorded');
  assert.ok(s.filter(x=>x.cp).length>=2,'a checkpoint every 20 samples');
  assert.equal(typeof s[0].p,'string','positions packed');
  assert.equal(replay.meta.format,R.FORMAT);
  assert.equal(R.recording(),false);
  return replay;
});
check('viewer: interpolated positions, fields, roster changes, events, rebuild on a seek back',()=>{
  // record
  const rec=sandbox(),{R}=rec,S=rec.ctx.State;
  const a={id:'a',x:0,y:0,kind:'infantry',stats:{hp:10}},b={id:'b',x:10,y:0,kind:'archer',stats:{hp:8}};
  rec.combat.units.push(a);rec.combat.enemy.push(b);
  R.start({});
  const step=s=>{S.clock.day+=s/48;R.tick()};
  for(let i=1;i<=30;i++){a.x=i;if(i===10)b.stats.hp=0,b.defeated=true;if(i===12)rec.anim.strike(a,b,0);step(.25)}
  const replay=JSON.parse(JSON.stringify(R.stop()));
  // play back in a fresh page
  const view=sandbox(),V=view.R.viewer;
  V.data=view.R._forTest.unpack(replay);V.ready=true;
  const d0=V.data.samples[0].d,q=1/48*.25;
  view.R.seek(d0+q*4.5);
  const ua=view.combat.units[0],ub=view.combat.enemy[0];
  assert.equal(ua.id,'a');assert.ok(Math.abs(ua.x-4.5)<1e-4,'halfway between two samples: '+ua.x);
  assert.equal(ua.kind,'infantry');assert.equal(ub.stats.hp,8);
  assert.equal(view.ctx.State.clock.day,d0+q*4.5,'clock follows');
  view.R.seek(d0+q*20);
  assert.equal(view.combat.enemy[0],ub,'same object while playing forward');
  assert.equal(ub.stats.hp,0);assert.equal(ub.defeated,true);
  assert.ok(view.animCalls.some(c=>c[0]==='strike'&&c[1]===ua&&c[2]===ub),'animation event replayed on the live objects');
  view.R.seek(d0+q*2);
  assert.notEqual(view.combat.units[0],ua,'a seek back rebuilds the men');
  assert.equal(view.combat.enemy[0].stats.hp,8,'state of that instant');
  assert.ok(view.animCalls.some(c=>c[0]==='reset'),'animation state reset on rebuild');
  view.R.setView('attacker');same(view.ctx.view,{side:1,all:false});
  view.R.setView('all');same(view.ctx.view,{side:0,all:true});
});
console.log(passed+' match replay checks passed; 0 failed.');
