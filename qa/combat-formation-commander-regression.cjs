'use strict';
// Army commander (formation-commander.js) over the battle AI and the pure Formation Engine:
// fog of war, wings / centre / reserve, reserve commit, general withdraw at 50% lost, siege
// defence sector by sector with no retreat from the keep, and the player's orders winning.
const path=require('node:path');
const {F,makeWorld,spawnRegiment,harness,assert}=require('./combat-formation-fixture.cjs');
const A=require(path.join(__dirname,'..','src','combat-formation','formation-ai.js'));
const G=require(path.join(__dirname,'..','src','combat-formation','formation-group.js'));
const K=require(path.join(__dirname,'..','src','combat-formation','formation-commander.js'));
const {test,done}=harness('combat-formation-commander');

// The doctrines as stances of the single regiments are the general of level 1 (ai.setLevel); from level
// 2 the same doctrines are missions of commanded groups: qa/combat-formation-strategist-regression.cjs.
function setup(level=3,shared=false){
  const world=makeWorld();
  const e=F.createEngine({world,seed:5});
  const ai=A.createBattleAI(e,{archerRange:()=>15});
  const groups=shared?G.createGroups(e,ai):null,k=K.createCommander(e,ai,shared?{groups}:{});
  ai.setLevel('blue',level);ai.setLevel('red',level);
  world.canRally=r=>ai.canRally(r);world.canRout=r=>k.canRout(r);
  const step=(s,until)=>{for(let t=0,n=Math.round(s/.05);t<n;t++){e.tick(.05);ai.tick(.05);groups?.tick(.05);k.tick(.05);if(until&&until())return t*.05}return s};
  return{e,ai,k,groups,step};
}
const cx=r=>r.centreX(),cy=r=>r.centreY();
function kill(r,share){let n=Math.round(r.members.length*share);for(const m of r.members){if(n<=0)break;if(!m.defeated){m.defeated=true;n--}}}
// a line of `n` regiments at x0, spaced 12 U along y
function line(e,side,n,x0,o={}){const out=[];for(let i=0;i<n;i++)out.push(spawnRegiment(e,{id:side+i,n:o.men||16,x:x0,y:(i-(n-1)/2)*12,heading:o.heading??0,frontage:8,side,unitClass:o.cls?.(i)||'infantry'}));return out}

test('fog of war: knows only enemies its regiments see, remembers them a while, then forgets',()=>{
  const {e,ai,k,step}=setup();
  const b=spawnRegiment(e,{id:'B',n:16,x:0,y:0,frontage:8,side:'blue'});
  spawnRegiment(e,{id:'NEAR',n:16,x:30,y:0,heading:Math.PI,frontage:8,side:'red'});
  spawnRegiment(e,{id:'FAR',n:16,x:K.CFG.SIGHT_U+30,y:30,heading:Math.PI,frontage:8,side:'red'});
  ai.setDoctrine('blue','commander');ai.setStance('NEAR','hold');ai.setStance('FAR','hold');
  k.configure('blue',{doctrine:'hold_line'});
  step(2);
  assert.deepEqual(k.known('blue').map(x=>x.id),['NEAR'],'only the enemy in sight is known');
  // the player marches B far away: NEAR drops out of sight but is remembered, then forgotten
  ai.manualMove(['B']);e.orderMove('B',{x:-60,y:0},{run:true});
  step(12,()=>Math.hypot(cx(b)-30,cy(b))>K.CFG.SIGHT_U+2);
  step(2);
  assert.equal(k.known('blue').length,1,'remembered just after losing sight');
  step(K.CFG.MEMORY_S+2);
  assert.equal(k.known('blue').length,0,'contact forgotten after MEMORY_S out of sight');
});

test('groups: rearmost regiments are the reserve and trail the line; the rest are wings and centre',()=>{
  const {e,ai,k,step}=setup(1);
  line(e,'blue',8,0);
  spawnRegiment(e,{id:'RES0',n:16,x:-20,y:-6,frontage:8,side:'blue'});
  spawnRegiment(e,{id:'RES1',n:16,x:-20,y:6,frontage:8,side:'blue'});
  line(e,'red',6,40,{heading:Math.PI});
  for(const r of e.regiments)if(r.side==='red')ai.setStance(r.id,'hold');
  ai.setDoctrine('blue','commander');k.configure('blue',{doctrine:'center_wings'});
  step(3);
  const g=k.info('blue').groups;
  assert.equal(g.RES0,'reserve');assert.equal(g.RES1,'reserve');
  const kinds=new Set(Object.values(g));for(const w of ['left','center','right'])assert.ok(kinds.has(w),'has '+w);
  assert.equal(ai.info('RES0').stance,'hold','reserve waits');
  assert.equal(ai.info('blue0').stance,'aggressive','centre_wings line attacks');
  step(12);
  const lineX=e.regiments.filter(r=>r.side==='blue'&&!/RES/.test(r.id)).reduce((s,r)=>s+cx(r),0)/8;
  assert.ok(cx(e.get('RES0'))<lineX-K.CFG.RESERVE_TRAIL_U+5,'reserve stays behind the line ('+cx(e.get('RES0')).toFixed(1)+' vs line '+lineX.toFixed(1)+')');
  assert.ok(cx(e.get('RES0'))>-20+3,'reserve follows the advancing line');
});

test('reserve: committed when the line is in contact and its morale drops',()=>{
  const {e,ai,k,step}=setup(1);
  const own=line(e,'blue',6,0);
  spawnRegiment(e,{id:'RES',n:16,x:-20,y:0,frontage:8,side:'blue'});
  line(e,'red',6,30,{heading:Math.PI});
  for(const r of e.regiments)if(r.side==='red')ai.setStance(r.id,'hold');
  ai.setDoctrine('blue','commander');k.configure('blue',{doctrine:'defense_depth'});
  step(3);
  assert.equal(k.info('blue').groups.RES,'reserve');assert.equal(ai.info('RES').stance,'hold');
  // the line touches and its regiments are shaken (one morale per regiment)
  for(const r of own)e.shakeMorale(r.id,.6);
  for(let i=0;i<60;i++){e.tick(.05);own[2].engagedCount=1;ai.tick(.05);k.tick(.05)}
  assert.ok(k.info('blue').reserveIn,'reserve committed: plan '+k.info('blue').plan);
  assert.equal(ai.info('RES').stance,'aggressive');
});

test('field battle: general withdraw at 50% strength lost, the army marches back elusive',()=>{
  const {e,ai,k,step}=setup();
  const own=line(e,'blue',4,0);
  line(e,'red',4,30,{heading:Math.PI});
  for(const r of e.regiments)if(r.side==='red')ai.setStance(r.id,'hold');
  ai.setDoctrine('blue','commander');k.configure('blue',{doctrine:'hold_line'});
  step(2);
  assert.ok(!k.info('blue').withdrawing);
  kill(own[0],.45);kill(own[1],.45);step(2);
  assert.ok(!k.info('blue').withdrawing,'not yet at 22% lost');
  kill(own[2],1);kill(own[3],.2);step(2);
  const i=k.info('blue');
  assert.ok(i.withdrawing,'withdrawing: '+i.plan);
  const x0=cx(own[0]);step(15);
  assert.equal(ai.info(own[0].id).stance,'elusive');
  assert.ok(cx(own[0])<x0-8,'marched back: '+x0.toFixed(1)+' -> '+cx(own[0]).toFixed(1));
});

test('withdraw: a regiment caught in melee does not step back in order, it flees',()=>{
  const {e,ai,k,step}=setup();
  const own=line(e,'blue',3,0);
  line(e,'red',3,30,{heading:Math.PI});
  ai.setDoctrine('blue','commander');k.configure('blue',{doctrine:'hold_line'});
  step(1);
  // own[1] is in melee (the rules' engaged flag on its men)
  const stuck=()=>{for(const m of own[1].members)if(!m.defeated)m.engaged=true};
  // half the army lost; own[2] (a quarter of its men) is shaken, also by own[1] fleeing nearby,
  // but does not break
  kill(own[0],1);kill(own[1],.25);kill(own[2],.25);
  for(let t=0;t<60;t++){stuck();e.tick(.05);ai.tick(.05);k.tick(.05)}
  assert.ok(k.info('blue').withdrawing);
  assert.ok(own[1].routed,'the engaged regiment fled (regiment rout)');
  assert.ok(!own[2].routed,'the one out of melee withdraws in order');
  assert.equal(ai.info(own[2].id).stance,'elusive');
});
test('siege defender: never a general withdraw; a lost sector falls back inward; the keep holds',()=>{
  const {e,ai,k,step}=setup();
  const wall=spawnRegiment(e,{id:'W',n:20,x:30,y:0,frontage:10,side:'blue'});
  const inner=spawnRegiment(e,{id:'I',n:20,x:12,y:0,frontage:10,side:'blue'});
  const keep=spawnRegiment(e,{id:'K',n:20,x:-6,y:0,frontage:10,side:'blue'});
  spawnRegiment(e,{id:'R',n:20,x:60,y:0,heading:Math.PI,frontage:10,side:'red'});ai.setStance('R','hold');
  ai.setDoctrine('blue','commander');
  k.configure('blue',{siege:{defender:true,sectors:[
    {id:'mura',x:30,y:0,r:8,fallback:'cerchia'},{id:'cerchia',x:12,y:0,r:8,fallback:'mastio'},{id:'mastio',x:-6,y:0,r:8,keep:true}]}});
  step(2);
  assert.equal(k.info('blue').sectors.W,'mura');
  // 55% lost: below half its men (the sector falls) but its morale does not break
  kill(wall,.55);kill(inner,.3);step(2);
  let i=k.info('blue');
  assert.ok(!i.withdrawing,'no general withdraw in a siege');
  assert.deepEqual(i.fallen,['mura']);assert.equal(i.sectors.W,'cerchia','wall men fall back to the inner ring');
  step(20);
  assert.ok(Math.hypot(cx(wall)-12,cy(wall))<10,'wall regiment reached the inner ring ('+cx(wall).toFixed(1)+')');
  kill(inner,.25);kill(wall,.6);step(2);
  i=k.info('blue');assert.ok(i.fallen.includes('cerchia'),'inner ring lost: '+i.fallen);assert.equal(i.sectors.I,'mastio');
  const kx=cx(keep);kill(keep,.9);
  let low=1,routedK=false;step(10,()=>{low=Math.min(low,keep.morale);routedK=routedK||keep.routed;return false});
  i=k.info('blue');
  assert.ok(!i.fallen.includes('mastio'),'the keep never falls back');
  assert.ok(low<=F.MORALE.ROUT&&!routedK,'the keep garrison holds even with its morale broken ('+low.toFixed(2)+')');
  assert.ok(Math.abs(cx(keep)-kx)<3,'keep garrison stays');
  assert.equal(ai.info('K').stance,'defensive');
});

for(const level of [1,3])test('player wins: a regiment the player commands is left alone; no commander unless asked (level '+level+')',()=>{
  const {e,ai,k,step}=setup(level);
  line(e,'blue',4,0);line(e,'red',4,30,{heading:Math.PI});
  step(3);
  assert.equal(k.info('blue').plan,'','no commander on a side the AI was not given');
  ai.setDoctrine('blue','commander');k.configure('blue',{doctrine:'center_wings'});
  ai.setStance('blue1','hold');
  step(3);
  assert.equal(ai.info('blue1').stance,'hold','player stance kept');
  if(level===1)assert.equal(ai.info('blue0').stance,'aggressive','others follow the general');
  else assert.ok(k.groups.list('blue').some(g=>g.mission==='assault'&&g.ids.includes('blue0')),'others follow the general');
  const x=cx(e.get('blue1'));step(4);assert.ok(Math.abs(cx(e.get('blue1'))-x)<.3,'the player\'s regiment stays where he put it');
});

test('cost: two generals over 28 regiments stay well under 1 ms per commander think',()=>{
  // wired as in the game: the groups tick on their own (their cost: combat-formation-strategist-regression)
  const {e,ai,k,groups,step}=setup(3,true);
  const cls=i=>i%5===0?'cavalry':i%4===0?'archer':'infantry';
  line(e,'blue',14,0,{cls});line(e,'red',14,40,{heading:Math.PI,cls});
  ai.setDoctrine('blue','commander');ai.setDoctrine('red','commander');k.configure('red',{doctrine:'defense_depth'});
  step(1);
  let ms=0;
  for(let i=0;i<200;i++){e.tick(.05);ai.tick(.05);groups.tick(.05);const t=process.hrtime.bigint();k.tick(.05);ms+=Number(process.hrtime.bigint()-t)/1e6}
  const perThink=ms/(200*.05/K.CFG.THINK_S);
  assert.ok(perThink<1,'commander think '+perThink.toFixed(3)+' ms');
});

done();
