'use strict';
// Archer cadence (02/12/2026, «troppo uniformi ad ondate i lanci»): archers who find the target
// together must not loose in synchronous volleys. Real combat rules, seeded Math.random:
//  · the reload is rolled per shot in [1.3, 2.7] s;
//  · the mean rate stays one arrow every 2 s;
//  · 70 archers acquiring the same target at the same instant spread their releases.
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
const R=rules(7),DT=.1,STEPS=600;   // 60 s
const target={id:'target',kind:'knight',x:5,y:0};R.ensure(target,'knight');
const owners=Array.from({length:70},(_,i)=>({id:'a'+i,kind:'archer',x:0,y:i*.01}));
owners.forEach(u=>R.ensure(u,'archer'));
const shots=[];let step=0;
const shooters=owners.map(owner=>({id:owner.id,owner,x:owner.x,y:owner.y,h:0,clock:0,terrainAt:()=>0,
  onLoose:()=>shots.push({step,id:owner.id})}));
for(step=1;step<=STEPS;step++){
  target.stats.hp=target.stats.maxHp||20;target.defeated=false;target.routing=false;
  R.update(DT,owners,[target],shooters,()=>true,()=>false);
}
// Mean rate: one arrow per archer every 2 s (60 s → ~30 each, within 10%).
const perArcher=shots.length/owners.length;
assert.ok(perArcher>27&&perArcher<33,'mean reload stays 2 s: '+perArcher.toFixed(2)+' shots per archer in 60 s');
// Per-archer intervals vary within [1.3, 2.7] s (+ one tick of quantisation).
const byArcher=new Map();for(const s of shots){if(!byArcher.has(s.id))byArcher.set(s.id,[]);byArcher.get(s.id).push(s.step)}
const gaps=[];for(const list of byArcher.values())for(let i=1;i<list.length;i++)gaps.push((list[i]-list[i-1])*DT);
assert.ok(Math.min(...gaps)>=1.3-1e-9&&Math.max(...gaps)<=2.8+1e-9,'reload within [1.3, 2.7] s: '+Math.min(...gaps)+'..'+Math.max(...gaps));
assert.ok(new Set(gaps.map(g=>g.toFixed(1))).size>=10,'reloads are not all the same');
// First volley: the 70 archers do not all loose on the same tick.
const firstTicks=[...byArcher.values()].map(l=>l[0]);
const crowd=Math.max(...[...new Set(firstTicks)].map(t=>firstTicks.filter(x=>x===t).length));
assert.ok(crowd<=12,'first releases spread over several ticks (largest group '+crowd+' of 70)');
// After 20 s the releases are spread across the cycle: no 0.1 s tick holds more than 15% of the
// archers (a synchronous volley would put all 70 on one tick).
const late=shots.filter(s=>s.step>200);
const perTick=new Map();for(const s of late)perTick.set(s.step,(perTick.get(s.step)||0)+1);
const peak=Math.max(...perTick.values());
assert.ok(peak<=Math.ceil(.15*owners.length),'no volley wave after 20 s: peak '+peak+' arrows in one tick');
console.log('archer-cadence: PASS ('+perArcher.toFixed(2)+' shots/archer/60 s, reload '+Math.min(...gaps).toFixed(1)+'..'+Math.max(...gaps).toFixed(1)+' s, first-tick crowd '+crowd+', late peak '+peak+')');
