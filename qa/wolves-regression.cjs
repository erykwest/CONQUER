'use strict';
// Integrated camp wolves: retain original animation art and verify real
// simulation (spawn, neutrality, pursuit, hostile combat, return to daytime).
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const art=read('src/settlement-animals.js');
const wolvesSrc=read('src/settlement-wolves.js');
const combatSrc=read('src/settlement-combat.js')+'\n'+read('src/settlement-combat-render.js');
const rulesSrc=read('src/settlement-combat-rules.js');
const html=read('camp/index.html');
assert.match(html,/settlement-animals\.js/);
assert.match(html,/settlement-wolves\.js/);
assert.ok(html.indexOf('settlement-animals.js')<html.indexOf('settlement-wolves.js'));
assert.match(combatSrc,/ConquerWolves\?\.tick\(dt\)/);
assert.match(combatSrc,/ConquerWolves\?\.draw\(g,soldier\.p\)/);
// The game itself, not only /camp, loads the fauna after the combat module.
const game=read('index.html');
assert.ok(game.indexOf('settlement-combat.js')>0&&game.indexOf('settlement-combat.js')<game.indexOf('settlement-wolves.js'),
  'index.html loads the fauna after combat');
assert.ok(game.indexOf('settlement-animals.js')<game.indexOf('settlement-wolves.js'));
let night=false,token=null,wolves=[],fauna=[],registerCount=0,artCalls=[];
const soldiers=[];
const win={ConquerCombat:{
  enemy:()=>fauna,units:()=>soldiers,
  areaState:p=>({yellow:Math.hypot(p.x-100,p.y-100)<14}),
  wolfSpawnedFor:()=>token,
  registerWolves:(id,pack)=>{
    if(id===token)return false;
    token=id;fauna=pack;wolves=pack.filter(w=>w.kind==='wolf');registerCount++;return true
  }
}};
const state={
  seed:31415,village:{founded:true,wellId:'well-a'},
  structures:[{id:'well-a',type:'well',x:100,y:100}],
  view:{scale:1}
};
const context=vm.createContext({
  window:win,Math,Map,Set,Array,Number,Object,String,State:state,WORLD:200,
  solarIsNight:()=>night,
  peasantHash:id=>[...String(id)].reduce((h,c)=>(Math.imul(h,33)+c.charCodeAt(0))>>>0,5381),
  pointBlockedForPeasant:()=>false,terrainSegmentCrossesCliff:()=>false,
  peasantSegmentClear:()=>true,findPeasantPath:()=>null,
  w2s:p=>({x:p.x,y:p.y}),militaryScale:()=>state.view.scale*.5,
  clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),
  withUrbanFigureOcclusion:(_p,_z,fn)=>fn(),performance:{now:()=>12345}
});
vm.runInContext(read('src/settlement-util.js'),context,{filename:'settlement-util.js'});
vm.runInContext(art,context,{filename:'settlement-animals.js'});
assert.ok(win.ConquerAnimals.SPECIES.wolf,'wolf SVG was transferred from animation');
assert.equal(win.ConquerAnimals.SPECIES.wolf.modes.map(m=>m[0]).join(','),
  'walk,run,howl,idle','original wolf walk/run/howl animation modes are retained');
vm.runInContext(wolvesSrc,context,{filename:'settlement-wolves.js'});
const api=win.ConquerWolves;
assert.ok(api);
assert.equal(registerCount,1,'wolves spawned once around founded settlement');
const packs=new Map();
for(const wolf of wolves){
  if(!packs.has(wolf.wolfPackId))packs.set(wolf.wolfPackId,[]);
  packs.get(wolf.wolfPackId).push(wolf);
}
assert.equal(packs.size,2,'wolves are generated into two distinct packs');
assert.ok([...packs.values()].every(m=>m.length>=3&&m.length<=6),'each pack has 3–6 wolves');
assert.equal(wolves.length,[...packs.values()].reduce((n,m)=>n+m.length,0));
assert.equal(new Set(wolves.map(w=>w.id)).size,wolves.length,'all pack members have unique IDs');
assert.ok(wolves.every(w=>w.kind==='wolf'&&w.combatKind==='wolf'&&w.faction==='wildlife'));
assert.ok(wolves.every(w=>w.neutral),'daytime wolves are neutral');
assert.ok(wolves.every(w=>Math.hypot(w.x-100,w.y-100)>=14),'wolves spawn outside yellow territory');
for(const [id,members] of packs){
  const den=members[0].home;
  assert.ok(members.every(w=>w.wolfPackId===id&&w.home.x===den.x&&w.home.y===den.y),
    'pack members share a single den and group identity');
  assert.ok(members.every(w=>Math.hypot(w.x-den.x,w.y-den.y)<4),
    'pack members spawn together rather than scattered around the village');
}
assert.equal(win.ConquerCombat.wolfSpawnedFor().endsWith('packs-v3'),true,
  'new pack schema upgrades older saves exactly once');
api.ensure();assert.equal(registerCount,1,'subsequent render must not respawn pack');
api.tick(.25);
assert.ok(wolves.every(w=>w.neutral),'daytime roaming does not turn wolves hostile');
night=true;api.ensure();
assert.ok(wolves.every(w=>!w.neutral),'transition to night enables hostility');
const hunter=wolves[0];
soldiers.push({id:'patrol',kind:'patrol',x:hunter.x+3,y:hunter.y,defeated:false});
const before=Math.hypot(hunter.x-soldiers[0].x,hunter.y-soldiers[0].y);
for(let i=0;i<8;i++)api.tick(.25);
const after=Math.hypot(hunter.x-soldiers[0].x,hunter.y-soldiers[0].y);
assert.ok(after<before-.4,'wolf actually advances toward an approaching patrol at night');
assert.equal(hunter.wolfState,'hunting','wolf actively hunts patrols at night');
assert.equal(hunter.wolfTargetId,'patrol');
const samePack=wolves.find(w=>w.wolfPackId===hunter.wolfPackId&&w.id!==hunter.id);
assert.ok(samePack,'lead wolf has a packmate');
assert.equal(samePack.wolfTargetId,'patrol','packmates coordinate on one target at night');
const savedWolf=hunter;
api.ensure();assert.equal(wolves[0],savedWolf,'day/night updates do not replace persisted wolf entities');
night=false;api.ensure();api.tick(.25);
assert.ok(wolves.every(w=>w.neutral),'sunrise resets combat hostility');
assert.ok(wolves.every(w=>w.wolfTargetId===null),'wolves stop targeting troops in daylight');
win.ConquerAnimals.drawAnimal=(...args)=>artCalls.push(args);
api.draw({},hunter);
assert.equal(artCalls[0][0],'wolf','render uses imported animated wolf, not infantry placeholder');
assert.ok(['walk','idle','howl','run'].includes(artCalls[0][5].mode));
assert.equal(win.ConquerAnimals.SPECIES.wolf.scale,undefined,
 'wolf SVG art must not apply a second species-level resize');
const humanHeight=9.064*(state.view.scale*.5),expectedWolfHeight=humanHeight*.7;
const apparentWolfHeight=api.wolfDrawSize()*180/256;
assert.ok(Math.abs(apparentWolfHeight-expectedWolfHeight)<1e-9,
 'wolf render height is 70% of a soldier (not arbitrarily clamped)');
for(const cameraScale of [.18,.72,1.5,3]){
  state.view.scale=cameraScale;
  assert.ok(Math.abs(api.wolfDrawSize()*180/256/(9.064*cameraScale*.5)-.7)<1e-9,
    'wolf-human size ratio stays 70% through camera zoom');
}
state.view.scale=1;
assert.match(combatSrc,/if\(intruder\.neutral\|\|intruder\.defeated/,'neutral wolves never trigger settlement alert');
assert.match(combatSrc,/if\(e\.neutral\|\|e\.defeated/,'neutral wolves do not appear as enemy contacts');
assert.match(rulesSrc,/if\(!living\(b\)\|\|(?:b\.routing|isFleeing\(b\))\|\|b\.neutral/,'melee ignores neutral creatures');
assert.match(rulesSrc,/if\(!living\(e\)\|\|e\.routing\|\|e\.neutral/,'archers ignore neutral creatures');
// Exercise the real combat rules so a wolf is inert by day, a melee target
// at night. These checks don't depend on random dice damage.
const ctx=vm.createContext({window:{},Math});
vm.runInContext(rulesSrc,ctx,{filename:'settlement-combat-rules.js'});
const rules=ctx.window.ConquerCombatRules;
assert.equal(rules.PROFILES.wolf.hp,5,'wolves have their own combat profile (D-060 scale: less than a footman)');
const trooper={id:'guard',kind:'patrol',x:0,y:0,target:{x:1,y:1}};
const beast={id:'test-wolf',kind:'wolf',combatKind:'wolf',x:.6,y:0,neutral:true};
rules.update(.25,[trooper],[beast],[],()=>true);
assert.equal(trooper.engaged,false,'wolf causes no melee engagement while neutral');
beast.neutral=false;
rules.update(.25,[trooper],[beast],[],()=>true);
assert.equal(trooper.engaged,true,'hostile wolf enters melee contact at night');
assert.equal(beast.engaged,true,'wolf becomes a real target in melee');

// Nighttime performance regression: obstructed wolves must not retry A* every
// frame. Two packs of 3–6 wolves still share one route-planning slot per tick.
let attempts=0,civilianSearches=0;
context.peasantSegmentClear=()=>{attempts++;return false};
context.findPeasantPath=()=>{civilianSearches++;throw Error('wolf must not call civilian A*')};
night=true;api.ensure();
for(const wolf of wolves){wolf.wolfDecisionIn=0;wolf.wolfPath=null;}
const initialChecks=attempts;
const baselineRoutes=win.__conquerPerf?.wolfRouteAttempts||0;
api.tick(.05);
const firstChecks=attempts-initialChecks;
assert.ok(firstChecks>0,'one wolf attempts a bounded route');
assert.ok(firstChecks<70,'bounded detours have fixed maximum work');
let laterChecks=attempts;
for(let i=0;i<16;i++)api.tick(.05);
assert.ok(attempts-laterChecks<180,'no per-frame replan storm when paths fail');
assert.equal(civilianSearches,0,'wolf pursuit never invokes expensive civilian pathfinder');
assert.ok(win.__conquerPerf.wolfRouteAttempts-baselineRoutes<=17,
 'at most one wolf route may be planned in each of 17 simulated ticks');
assert.ok(win.__conquerPerf.wolfRouteFailures>0,'blocked routes get counted');
assert.ok(Number.isFinite(win.__conquerPerf.wolfAiMs),'wolf AI perf instrumentation is populated');

// Rendering regression: the heavy SVG pose is drawn only when the animation
// frame changes; intermediate tactical redraws reuse the cached bitmap.
let renderClock=1000,svgPaints=0,bitmapDraws=0;
context.performance.now=()=>renderClock;
const fakeCanvas={
  width:0,height:0,
  getContext:()=>({clearRect:()=>{}})
};
context.document={createElement:()=>fakeCanvas};
const fakeG={drawImage:()=>{bitmapDraws++}};
win.ConquerAnimals.drawAnimal=()=>{svgPaints++};
api.draw(fakeG,hunter);
api.draw(fakeG,hunter);
assert.equal(svgPaints,1,'same animation frame reuses cached wolf sprite');
assert.equal(bitmapDraws,2,'moving wolf is drawn on each visual frame');
renderClock+=140;
api.draw(fakeG,hunter);
assert.equal(svgPaints,2,'sprite refreshes for next animated gait frame');


console.log('PASS imported wolf SVG, stable spawning, daytime neutral, nocturnal hunt/melee, dawn release');

// ---- The bear: one, solitary, territorial (not a hunter) ----
context.peasantSegmentClear=()=>true;
context.performance.now=()=>12345;
const bears=fauna.filter(b=>b.kind==='bear');
assert.equal(bears.length,1,'exactly one bear is spawned with the packs');
const bear=bears[0];
assert.equal(bear.faction,'wildlife');assert.equal(bear.combatKind,'bear');
assert.ok(Math.hypot(bear.x-100,bear.y-100)>=28,'the bear dens far from the well');
assert.ok(!bear.wolfPackId,'the bear belongs to no pack');
assert.equal(rules.PROFILES.bear.hp>rules.PROFILES.wolf.hp,true,'a bear is much tougher than a wolf');
soldiers.length=0;night=false;
const den={...bear.home};
// A soldier passing at a distance is ignored, day or night.
soldiers.push({id:'far',kind:'patrol',x:den.x+15,y:den.y,defeated:false});
for(let i=0;i<4;i++)api.tick(.25);
assert.equal(bear.neutral,true,'a distant soldier does not disturb the bear');
assert.equal(bear.wolfTargetId,null);
// At night it sleeps at its den.
night=true;bear.x=den.x;bear.y=den.y;bear.wolfPath=null;
api.tick(.25);
assert.equal(bear.wolfMode,'sleep','at night the bear sleeps at its den');
// A soldier who comes near the den wakes it: it charges.
soldiers[0]={id:'near',kind:'patrol',x:den.x+3,y:den.y,defeated:false};
const gap0=Math.hypot(bear.x-soldiers[0].x,bear.y-soldiers[0].y);
for(let i=0;i<8;i++)api.tick(.25);
assert.equal(bear.neutral,false,'trespassing near the den makes the bear hostile');
assert.equal(bear.wolfTargetId,'near');
assert.ok(Math.hypot(bear.x-soldiers[0].x,bear.y-soldiers[0].y)<gap0-.3,'the bear charges the intruder');
// Once the intruder is out of its territory it gives up and calms down.
soldiers[0].x=den.x+30;
api.tick(.25);
assert.equal(bear.neutral,true,'the bear does not chase beyond its territory');
assert.equal(bear.wolfTargetId,null);
artCalls=[];win.ConquerAnimals.drawAnimal=(...args)=>artCalls.push(args);
context.document=undefined;
api.draw({},bear);
assert.equal(artCalls[0][0],'bear','the bear is drawn with its own art');
console.log('PASS solitary bear: den in the wild, ignores passers-by, sleeps at night, charges trespassers, leash');

// ---- On demand, for the threat generator ----
win.ConquerCombat.addEnemies=list=>{fauna.push(...list);wolves=fauna.filter(w=>w.kind==='wolf');return true};
win.ConquerCombat.removeEnemies=pred=>{const n=fauna.length;fauna=fauna.filter(e=>!pred(e));wolves=fauna.filter(w=>w.kind==='wolf');return n-fauna.length};
night=false;
const census0=api.census();
assert.equal(census0.bears,1);assert.equal(census0.packs,2);
const extra=api.spawnPack({size:4,key:'qa-pack'});
assert.ok(extra&&extra.size===4,'a new pack of the requested size');
assert.equal(api.census().packs,3,'counted as a third pack');
const newcomers=fauna.filter(w=>w.wolfPackId===extra.packId);
assert.ok(newcomers.every(w=>w.neutral&&Math.hypot(w.x-100,w.y-100)>=28),'daytime newcomers are neutral, out in the wild');
assert.equal(api.spawnBear({key:'qa-bear'}),null,'never a second living bear');
bear.defeated=true;
const cub=api.spawnBear({key:'qa-bear'});
assert.ok(cub,'a new bear once the old one is dead');
assert.ok(!fauna.includes(bear),'the dead are cleared when a newcomer arrives');
assert.equal(api.census().bears,1);
console.log('PASS fauna on demand: new packs, a new bear only when none lives, census');

// ---- Obstacle snapshot (2026-12-22 loop profile) ----
// Wolf and bear collision checks share one peasantObstacleSnapshot instead of scanning every
// structure per sample; it is rebuilt when the structure list, its length or the navigation
// topology change, and every 200 wildlife ticks. Without one (these stubs above) they get null.
{
  let builds=0;const seen=[];
  context.navPerf={navInvalidations:0};
  context.peasantObstacleSnapshot=()=>({build:++builds});
  context.peasantSegmentClear=(a,b,id,parts)=>{seen.push(parts);return true};
  night=true;
  const roam=()=>{for(const w of wolves){w.wolfDecisionIn=0;w.wolfPath=null}api.tick(.05)};
  roam();roam();roam();
  assert.equal(builds,1,'one snapshot serves every wildlife check across ticks');
  assert.ok(seen.length>0&&seen.every(p=>p&&p.build===1),'every segment check gets the snapshot');
  context.navPerf.navInvalidations++;roam();
  assert.equal(builds,2,'a navigation change rebuilds it');
  state.structures.push({id:'qa-hut',type:'house',x:150,y:150});roam();
  assert.equal(builds,3,'a structure added rebuilds it');
  state.structures.pop();roam();
  assert.equal(builds,4,'a structure removed rebuilds it');
  state.structures=state.structures.slice();roam();
  assert.equal(builds,5,'a new structure list (a load) rebuilds it');
  for(let i=0;i<201;i++)api.tick(.05);
  seen.length=0;roam();
  assert.equal(builds,6,'it is refreshed after 200 wildlife ticks');
  assert.ok(seen.length>0&&seen.every(p=>p&&p.build===6),'later checks use the newest snapshot');
  delete context.peasantObstacleSnapshot;delete context.navPerf;context.peasantSegmentClear=()=>true;night=false;
}
console.log('PASS wildlife collision checks share the obstacle snapshot, rebuilt on topology changes');
