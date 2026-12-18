'use strict';
// Crossbowmen + armorPiercing (18/12/2026, P0 from the Coffee Battles unit catalogue). Real combat
// rules, seeded Math.random:
//  · a crossbowman (kind 'archer', profile 'crossbow') looses with his own profile: range 13,
//    aim 3, reload mean 14/3 s; an archer keeps range 15, aim 2, reload 2 s;
//  · armorPiercing 1 takes one point off the target's armour, never below 0;
//  · against a knight (armour 3) a bolt lands far more often than an arrow.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const src=fs.readFileSync(path.join(__dirname,'..','src','settlement-combat-rules.js'),'utf8');
function rules(seed){
  let s=seed>>>0;
  const M=Object.create(Math);
  M.random=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
  const ctx=vm.createContext({window:{},Math:M});
  vm.runInContext(src,ctx);
  return ctx.window.ConquerCombatRules;
}
const R=rules(11);
const xb={id:'xb',kind:'archer',profile:'crossbow',x:0,y:0};
const bow={id:'bow',kind:'archer',x:0,y:0};
R.ensure(xb,'crossbow');R.ensure(bow,'archer');
const P=R.PROFILES.crossbow;
assert.equal(P.range,13);assert.equal(P.aim,3);assert.equal(P.armorPiercing,1);assert.equal(xb.stats.armor,1);
assert.equal(R.rangedProfile({owner:xb}),P,'a shooter takes his owner\'s profile');
assert.equal(R.rangedProfile({owner:bow}),R.PROFILES.archer);
assert.equal(R.rangedProfile({post:{}}),R.PROFILES.archer,'a post with no shooting owner shoots as an archer');
assert.equal(R.armorAgainst(3,P),2);assert.equal(R.armorAgainst(0,P),0);assert.equal(R.armorAgainst(2,R.PROFILES.archer),2);
function shotsAt(owner,target,seconds,DT=.1){
  const Rx=rules(5);Rx.ensure(owner,owner.profile||'archer');Rx.ensure(target,target.kind);
  let hits=0,looses=0;
  const shooter={id:owner.id,owner,x:owner.x,y:owner.y,h:0,clock:0,terrainAt:()=>0,onLoose:(t,hit)=>{looses++;if(hit)hits++}};
  for(let i=0;i<seconds/DT;i++){target.stats.hp=target.stats.maxHp;target.defeated=false;target.routing=false;
    Rx.update(DT,[owner],[target],[shooter],()=>true,()=>false)}
  return{hits,looses};
}
// Range: 14 U is within the bow (15), beyond the crossbow (13).
assert.equal(shotsAt({id:'x1',kind:'archer',profile:'crossbow',x:0,y:0},{id:'t',kind:'infantry',x:14,y:0},20).looses,0,'14 U is beyond the crossbow');
assert.ok(shotsAt({id:'b1',kind:'archer',x:0,y:0},{id:'t',kind:'infantry',x:14,y:0},20).looses>0,'14 U is within the bow');
// Cadence and hit chance against a knight (armour 3).
// Arrow: die+2>=9 → only a 6 → 1/12. Bolt: armour 2, die+3>=8 → 5 or 6 → 3/12.
const B=shotsAt({id:'xb2',kind:'archer',profile:'crossbow',x:0,y:0},{id:'k',kind:'knight',x:8,y:0},600);
const A=shotsAt({id:'bow2',kind:'archer',x:0,y:0},{id:'k',kind:'knight',x:8,y:0},600);
assert.ok(B.looses>110&&B.looses<150,'crossbow reload ~4.7 s: '+B.looses+' bolts in 600 s');
assert.ok(A.looses>270&&A.looses<330,'bow reload stays 2 s: '+A.looses+' arrows in 600 s');
const rateB=B.hits/B.looses,rateA=A.hits/A.looses;
assert.ok(rateB>.15&&rateB<.36,'bolt vs knight ~25%: '+rateB.toFixed(2));
assert.ok(rateA<.15,'arrow vs knight ~8%: '+rateA.toFixed(2));
console.log('crossbow-armor-piercing: PASS (bolts '+B.looses+' hit '+rateB.toFixed(2)+', arrows '+A.looses+' hit '+rateA.toFixed(2)+' vs knight)');
// Trajectory: a bolt flies straight (shot.flat), an arrow arcs.
{
  const Rx=rules(3),o1={id:'f1',kind:'archer',profile:'crossbow',x:0,y:0},o2={id:'f2',kind:'archer',x:0,y:1},t={id:'tt',kind:'infantry',x:6,y:0};
  [o1,o2].forEach(o=>Rx.ensure(o,o.profile||'archer'));Rx.ensure(t,'infantry');
  const sh=[o1,o2].map(owner=>({id:owner.id,owner,x:owner.x,y:owner.y,h:0,clock:0,terrainAt:()=>0}));
  const seen={};
  for(let i=0;i<100;i++){t.stats.hp=t.stats.maxHp;t.defeated=false;Rx.update(.1,[o1,o2],[t],sh,()=>true,()=>false);
    for(const s of Rx.visualEffects().shots)seen[s.from.y===0?'bolt':'arrow']=s.flat}
  assert.equal(seen.bolt,true,'crossbow bolt is flat');assert.equal(seen.arrow,false,'arrow arcs');
  console.log('crossbow-armor-piercing: trajectory PASS (bolt flat, arrow arced)');
}
