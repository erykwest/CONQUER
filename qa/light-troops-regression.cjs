'use strict';
// Light troops (23/12/2026, Coffee Battles light_infantry / horse_archer; AI enemies only for now):
//  · profiles: javelin men throw at 7 U every 10/3 s and fight hand to hand; horse archers shoot at
//    10 U every 7/3 s; both unarmoured, kind 'archer' to shoot;
//  · the shooter's own profile governs reach: a target at 8 U is out of javelin reach, in bow reach.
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
const R=rules(3),J=R.PROFILES.javelin,H=R.PROFILES.horseArcher;
assert.equal(J.range,7);assert.equal(J.armor,0);assert.equal(J.combat,2);
assert.equal(H.range,10);assert.equal(H.armor,0);
assert.equal(R.rangedProfile({owner:{id:'j',kind:'archer',profile:'javelin'}}),J);
assert.equal(R.rangedProfile({owner:{id:'h',kind:'archer',profile:'horseArcher'}}),H);
function looses(profile,dist,seconds,DT=.1){
  const Rx=rules(5),owner={id:'o-'+profile,kind:'archer',profile,x:0,y:0},target={id:'t',kind:'infantry',x:dist,y:0};
  Rx.ensure(owner,profile);Rx.ensure(target,'infantry');let n=0;
  const shooter={id:owner.id,owner,x:0,y:0,h:0,clock:0,terrainAt:()=>0,onLoose:()=>n++};
  for(let i=0;i<seconds/DT;i++){target.stats.hp=target.stats.maxHp;target.defeated=false;target.routing=false;Rx.update(DT,[owner],[target],[shooter],()=>true,()=>false)}
  return n;
}
assert.equal(looses('javelin',8,20),0,'8 U is beyond a javelin');
assert.ok(looses('horseArcher',8,20)>0,'8 U is within a horse archer\'s bow');
const j=looses('javelin',4,600),h=looses('horseArcher',8,600);
assert.ok(j>160&&j<200,'javelin every ~3.3 s: '+j+' in 600 s');
assert.ok(h>230&&h<290,'horse archer every ~2.3 s: '+h+' in 600 s');
console.log('light-troops: PASS (javelins '+j+', horse arrows '+h+' in 600 s)');
// Damage: a javelin that lands takes 2 hp, an arrow 1 (user, 23/12/2026).
{
  function hpLost(profile){
    const Rx=rules(9),owner={id:'d-'+profile,kind:'archer',profile,x:0,y:0},target={id:'dt',kind:'infantry',x:3,y:0};
    Rx.ensure(owner,profile);Rx.ensure(target,'infantry');let hits=0,lost=0;
    const shooter={id:owner.id,owner,x:0,y:0,h:0,clock:0,terrainAt:()=>0,onLoose:(t,hit)=>{if(hit)hits++}};
    for(let i=0;i<3000;i++){const before=target.stats.hp;Rx.update(.1,[owner],[target],[shooter],()=>true,()=>false);lost+=Math.max(0,before-target.stats.hp);target.stats.hp=target.stats.maxHp;target.defeated=false;target.routing=false}
    return lost/Math.max(1,hits);
  }
  assert.equal(R.PROFILES.javelin.dmg,2);assert.equal(R.PROFILES.archer.dmg,1);
  const j=hpLost('javelin'),a=hpLost('archer');
  assert.equal(j,2,'a javelin hit takes 2 hp: '+j);assert.equal(a,1,'an arrow hit takes 1 hp: '+a);
  console.log('light-troops: damage PASS (javelin 2, arrow 1 per hit)');
}
