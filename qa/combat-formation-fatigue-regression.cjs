'use strict';
// Regiment fatigue (Coffee Battles Resources, decision 22/12/2026 «su coffebattles è un po più
// strutturata e inficia movimento efficacia in combat e morale»): one energy per regiment, 0..150.
// Moving drains PACE x V/180 x M a second (cavalry x0.5, charging x0.25 at M6), fighting the share of the
// front in contact x FRONT_U, resting recovers V/15. At 0: no movement, combat 0, morale drain in combat.
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const {F,makeWorld,spawnRegiment,run,harness,assert,near}=require('./combat-formation-fixture.cjs');
const {test,done}=harness('combat-formation-fatigue');
const G=F.FATIGUE,P=G.PACE;
function contact(e){
  let k=0;
  return()=>{
    if(++k%2)return;
    const all=[];for(const r of e.regiments)for(const m of r.members)if(!m.defeated){m.engaged=false;all.push([r,m])}
    for(let a=0;a<all.length;a++)for(let b=a+1;b<all.length;b++){
      const [ra,ma]=all[a],[rb,mb]=all[b];if(ra.side===rb.side||ra.routed||rb.routed)continue;
      if(Math.hypot(ma.x-mb.x,ma.y-mb.y)<.75)ma.engaged=mb.engaged=true;
    }
  };
}
test('marching drains V/180 a second; resting recovers V/15',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1});
  const r=spawnRegiment(e,{id:'I',n:20,frontage:5,x:-40,y:0});
  e.orderMove('I',{x:30,y:0});
  run(e,6);const e0=r.energy;run(e,20);
  near((e0-r.energy)/20,P*G.HP.infantry/G.MOVE_DIV,.15,'march drain per second');
  e.orderStop('I');run(e,1);const e1=r.energy;assert.ok(e1<G.MAX-8,'tired: '+e1.toFixed(1));run(e,1);
  near((r.energy-e1)/1,P*G.HP.infantry/G.REST_DIV,2.5,'rest recovery per second');
  run(e,30);assert.equal(r.energy,G.MAX,'never above MAX');
});
test('cavalry tires less: march x0.5, charge M6 x0.25',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1});
  const k=spawnRegiment(e,{id:'K',n:8,frontage:4,x:-50,y:0,unitClass:'cavalry'});
  e.orderMove('K',{x:50,y:0});run(e,4);let e0=k.energy;run(e,10);
  near((e0-k.energy)/10,P*G.HP.cavalry/G.MOVE_DIV*G.MOVE_FACTOR.cavalry,.06,'cavalry march drain');
  e.orderCharge('K',{x:55,y:0});run(e,3);e0=k.energy;run(e,6);
  near((e0-k.energy)/6,P*G.HP.cavalry/G.MOVE_DIV*G.CHARGE_MULT.cavalry*G.CHARGE_FACTOR.cavalry,.09,'cavalry charge drain');
});
test('fighting drains FRONT_U x the front in contact; exhausted in combat it loses morale',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1});
  const a=spawnRegiment(e,{id:'A',n:20,frontage:5,x:0,y:0,heading:0});
  spawnRegiment(e,{id:'B',n:20,frontage:5,x:2.2,y:0,heading:Math.PI,side:'enemy'});
  e.orderCharge('A','B');
  const rules=contact(e);let e0=null,t0=0;
  run(e,30,{onTick:t=>{rules();if(e0===null&&a.engagedCount>=4&&a.chargeT<=0){e0=a.energy;t0=t}}});
  assert.ok(e0!==null,'in contact');
  assert.ok(e0-a.energy>30,'melee drains: '+(e0-a.energy).toFixed(1)+' in '+((1500-t0)*.05).toFixed(0)+' s');
  const ex=F.createEngine({world:makeWorld(),seed:1});
  const x=spawnRegiment(ex,{id:'A',n:20,frontage:5,x:0,y:0,heading:0});
  spawnRegiment(ex,{id:'B',n:20,frontage:5,x:2.2,y:0,heading:Math.PI,side:'enemy'});
  ex.orderCharge('A','B');const r2=contact(ex);run(ex,5,{onTick:r2});
  x.energy=0;const m0=x.morale;run(ex,10,{onTick:()=>{r2();x.energy=0}});
  assert.ok(m0-x.morale>=10*P*G.EXHAUSTED_MORALE*.8,'exhausted morale loss '+(m0-x.morale).toFixed(3));
});
test('out of breath it halts and refuses to move; routing it neither tires nor recovers',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1});
  const r=spawnRegiment(e,{id:'I',n:20,frontage:5,x:-40,y:0});
  r.energy=1;e.orderMove('I',{x:30,y:0});
  let ex=0;run(e,6,{onTick:()=>{for(const v of e.events)if(v.type==='exhausted')ex++}});
  assert.equal(ex,1,'exhausted event');assert.equal(r.phaseCount,0,'halted');
  r.energy=0;assert.equal(e.orderMove('I',{x:0,y:0}).reason,'exhausted');
  run(e,1);assert.ok(r.energy>0,'standing, it recovers');assert.ok(e.orderMove('I',{x:0,y:0}).ok,'then it may move');
  e.rout('I');r.energy=50;run(e,3);assert.equal(r.energy,50,'routing: no change');
});
// rules (VM): a regiment member whose regiment has no energy fights at 0
const window={};
const ctx=vm.createContext({window,Math,Number,Object,WeakMap,Map,Set,U:12,soldierHelmetStyle:()=>'cap',performance:{now:()=>0}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','src','settlement-combat-rules.js'),'utf8'),ctx);
const R=window.ConquerCombatRules;
test('rules: an exhausted regiment lands no blow; with energy it fights normally',()=>{
  const blows=en=>{
    window.ConquerFormationGame={moraleOf:u=>u.id==='a'?1:null,energyOf:u=>u.id==='a'?en:null,suppressedOf:()=>false,chargingAgainst:()=>false};
    let toA=0,toB=0;
    for(let k=0;k<300;k++){
      const a={id:'a',kind:'infantry',faction:'realm',x:10,y:10},b={id:'b',kind:'infantry',faction:'dev_hostile',x:10.6,y:10};
      R.ensure(a,'infantry');R.ensure(b,'infantry');R.reset();
      for(let i=0;i<8;i++)R.update(.25,[a],[b],[],()=>true);
      toA+=a.stats.maxHp-a.stats.hp;toB+=b.stats.maxHp-b.stats.hp;
    }
    return{toA,toB};
  };
  const fresh=blows(100),spent=blows(0);
  assert.ok(fresh.toB>50,'fresh: '+JSON.stringify(fresh));
  assert.equal(spent.toB,0,'exhausted: no blow lands');assert.ok(spent.toA>fresh.toA,'and he is hit more: '+JSON.stringify(spent));
});
done();
