'use strict';
// Coffee Battles charge (decision 18/12/2026, «sì, porta la carica di coffee battles con lo shock»):
// the charge runs at its own speed, and on first contact the regiment hit loses 25% of its morale
// x side (front 1, flank 2, rear 3) x 2 for cavalry, once per charge order; for one second it is
// suppressed (-1 combat, lands no blow) and the charger gets 2 x frontage extra contests of its
// own. Two charges meeting head-on: no impact. A siege keep garrison never routs on it.
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const {F,makeWorld,spawnRegiment,run,harness,assert,near}=require('./combat-formation-fixture.cjs');
const {test,done}=harness('combat-formation-charge');
const C=F.CHARGE,W=F.FORM.block.WEAR;   // the regiments hit stand in block: a frontal shock counts WEAR

// rules stand-in: contact under 0.75 U marks `engaged` (no damage), as ConquerCombatRules at 10 Hz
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
// steps the engine with the stand-in, collecting impact events and the charger's top speed
function charge(e,id,target,{seconds=20,until=null}={}){
  const rules=contact(e),impacts=[];let maxV=0;
  e.orderCharge(id,target);
  const m=run(e,seconds,{onTick:()=>{for(const ev of e.events)if(ev.type==='impact')impacts.push(ev);maxV=Math.max(maxV,e.state(id).speed);rules()},until});
  return{impacts,maxV,m};
}
const hit=(impacts,id,target)=>impacts.filter(ev=>ev.id===id&&ev.target===target);

test('cavalry charges infantry in front: half its morale, once, at the cavalry charge speed',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1});
  const d=spawnRegiment(e,{id:'D',n:20,frontage:10,x:12,y:0,heading:Math.PI});
  spawnRegiment(e,{id:'K',n:8,frontage:4,x:0,y:0,heading:0,unitClass:'cavalry',side:'enemy'});
  let seenSuppressed=false,afterImpact=null;
  const res=charge(e,'K','D',{seconds:15,until:()=>{seenSuppressed=seenSuppressed||d.suppressT>0;if(afterImpact===null&&d.suppressT>0)afterImpact=d.morale;return false}});
  const h=hit(res.impacts,'K','D');
  assert.equal(h.length,1,'one impact over the whole melee: '+JSON.stringify(res.impacts));
  assert.equal(h[0].side,'front');near(h[0].loss,C.HIT*C.CAV_SHOCK*W,1e-9,'loss');
  // right after the impact: half its morale (later the riders inside its ranks drain it further)
  near(afterImpact,1-C.HIT*C.CAV_SHOCK*W,.02,'morale after the impact');
  assert.ok(!d.routed,'half its morale does not break it: '+d.morale.toFixed(3));
  assert.ok(seenSuppressed,'suppressed after the impact');
  assert.ok(d.suppressT===0&&e.get('K').chargeT===0,'the window lasts one second');
  assert.ok(res.maxV>=F.CLASSES.cavalry.charge*.9,'charges at '+res.maxV.toFixed(2)+' U/s (walk '+F.CLASSES.cavalry.walk+')');
  assert.ok(res.m.maxStepRatio<=1.01,'no man faster than the charge speed: '+res.m.maxStepRatio.toFixed(3));
});
test('a cavalry charge on the flank breaks the regiment at once',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1});
  const d=spawnRegiment(e,{id:'D',n:20,frontage:10,x:0,y:0,heading:0});
  spawnRegiment(e,{id:'K',n:8,frontage:4,x:-.5,y:12,heading:-Math.PI/2,unitClass:'cavalry',side:'enemy'});
  const res=charge(e,'K','D',{seconds:12,until:()=>d.routed});
  const h=hit(res.impacts,'K','D');
  assert.equal(h.length,1);assert.equal(h[0].side,'flank');near(h[0].loss,1,1e-9);
  assert.ok(d.routed,'routed');
});
test('infantry in the rear: three quarters of its morale; in front: a quarter',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1});
  const d=spawnRegiment(e,{id:'D',n:20,frontage:10,x:0,y:0,heading:0});
  spawnRegiment(e,{id:'A',n:20,frontage:10,x:-10,y:0,heading:0,side:'enemy'});
  let h=hit(charge(e,'A','D',{seconds:12}).impacts,'A','D');
  assert.equal(h.length,1);assert.equal(h[0].side,'rear');near(h[0].loss,.75,1e-9);
  const e2=F.createEngine({world:makeWorld(),seed:1});
  const d2=spawnRegiment(e2,{id:'D',n:20,frontage:10,x:10,y:0,heading:Math.PI});
  spawnRegiment(e2,{id:'A',n:20,frontage:10,x:0,y:0,heading:0,side:'enemy'});
  const res=charge(e2,'A','D',{seconds:12});
  h=hit(res.impacts,'A','D');
  assert.equal(h.length,1);assert.equal(h[0].side,'front');near(h[0].loss,.25*W,1e-9);
  assert.ok(d2.morale<=1-.25*W+1e-9&&d2.morale>.7,'morale '+d2.morale.toFixed(2));
  assert.ok(res.maxV>F.CLASSES.infantry.run,'the infantry charge is faster than its run: '+res.maxV.toFixed(2));
});
test('a new charge after breaking contact hits again',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1});
  spawnRegiment(e,{id:'D',n:20,frontage:10,x:10,y:0,heading:Math.PI});
  spawnRegiment(e,{id:'A',n:20,frontage:10,x:0,y:0,heading:0,side:'enemy'});
  const first=charge(e,'A','D',{seconds:10}).impacts;
  e.orderRetreat('A',{x:e.state('A').x-6,y:0});
  run(e,20,{onTick:contact(e),until:()=>e.state('A').state==='idle'});
  e.get('A').energy=F.FATIGUE.MAX;   // rested (a spent regiment walks in without an impact: fatigue regression)
  const second=charge(e,'A','D',{seconds:10}).impacts;
  assert.equal(hit(first,'A','D').length,1);assert.equal(hit(second,'A','D').length,1,'second charge: '+JSON.stringify(second));
});
test('two charges meeting head-on: no impact either way',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1});
  const a=spawnRegiment(e,{id:'A',n:20,frontage:10,x:0,y:0,heading:0});
  const b=spawnRegiment(e,{id:'B',n:20,frontage:10,x:12,y:0,heading:Math.PI,side:'enemy'});
  e.orderCharge('B','A');
  const res=charge(e,'A','B',{seconds:10});
  assert.ok(res.impacts.length>=1&&res.impacts.every(ev=>ev.countered&&ev.loss===0),JSON.stringify(res.impacts));
  assert.ok(a.morale>.95&&b.morale>.95,'morale '+a.morale.toFixed(2)+' / '+b.morale.toFixed(2));
});
test('the keep garrison does not rout even when a flank charge breaks its morale',()=>{
  const world=makeWorld();world.canRout=r=>r.id!=='D';
  const e=F.createEngine({world,seed:1});
  const d=spawnRegiment(e,{id:'D',n:20,frontage:10,x:0,y:0,heading:0});
  spawnRegiment(e,{id:'K',n:8,frontage:4,x:-.5,y:12,heading:-Math.PI/2,unitClass:'cavalry',side:'enemy'});
  const res=charge(e,'K','D',{seconds:12});
  assert.equal(hit(res.impacts,'K','D')[0]?.side,'flank');
  assert.ok(d.morale<=F.MORALE.ROUT&&!d.routed,'morale '+d.morale.toFixed(2)+', routed '+d.routed);
});

// The second after the impact, in the real rules (settlement-combat-rules.js) with the adapter's
// two reads stubbed: suppressedOf (the defender's regiment) and chargingAgainst (the charger).
const window={};
const ctx=vm.createContext({window,Math,Number,Object,WeakMap,Map,Set,U:12,soldierHelmetStyle:()=>'cap',performance:{now:()=>0}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','src','settlement-combat-rules.js'),'utf8'),ctx);
const R=window.ConquerCombatRules;
window.ConquerFormationGame={moraleOf:()=>null,suppressedOf:u=>!!u.sup,chargingAgainst:(a,b)=>!!a.chg&&b.id==='b'};
const pair=(o={})=>{const a={id:'a',kind:'infantry',faction:'realm',x:10,y:10,...o.a},b={id:'b',kind:'infantry',faction:'dev_hostile',x:10.6,y:10,...o.b};R.ensure(a,'infantry');R.ensure(b,'infantry');return{a,b}};
function blows(o,n=600){
  let toA=0,toB=0;
  for(let k=0;k<n;k++){
    const {a,b}=pair(o);R.reset();
    for(let i=0;i<8;i++)R.update(.25,[a],[b],[],()=>true);   // two seconds: about two exchanges each
    toA+=a.stats.maxHp-a.stats.hp;toB+=b.stats.maxHp-b.stats.hp;
  }
  return{toA,toB};
}
test('rules: the suppressed side lands no blow and fights at -1',()=>{
  const base=blows({}),sup=blows({b:{sup:true}});
  assert.ok(base.toA>50&&base.toB>50,'both sides land blows normally: '+JSON.stringify(base));
  assert.equal(sup.toA,0,'the suppressed man never hurts the charger');
  assert.ok(sup.toB>base.toB*.8,'the charger still hits him: '+JSON.stringify(sup));
});
test('rules: the charger gets twice his frontage in extra contests of his own',()=>{
  const base=blows({}),chg=blows({a:{chg:true}});
  const ratio=chg.toB/base.toB;
  assert.ok(ratio>2.2&&ratio<3.8,'blows landed x'+ratio.toFixed(2)+' ('+JSON.stringify({base,chg})+')');
  assert.ok(Math.abs(chg.toA-base.toA)<base.toA*.35,'the extra contests are one-sided: '+chg.toA+' vs '+base.toA);
});
done();
