'use strict';
// Cavalry breakthrough (decision 21/12/2026, ConquerFormation.BREAK): «uomini buttati a terra e
// fronte scompaginato», «si anche calpestamento», «cambio arma ... da lancia a spada quando ferma
// sul posto», «la cavalleria cerchi di divincolarsi dal combattimento statico prediligendo
// movimenti di attraversamento e circolari per cariche successive», «la capacità di arrestare le
// cariche di cavalleria diventa ... il punto di forza del fronte dei picchieri (con scudo)».
// Engine and battle AI over the pure Formation Engine with a deterministic contact stand-in (no
// damage); the rules (trample, a man down) and the knocked-down pose in a VM.
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const {F,makeWorld,spawnRegiment,run,harness,assert,near}=require('./combat-formation-fixture.cjs');
const AI=require(path.join(__dirname,'..','src','combat-formation','formation-ai.js'));
const {test,done}=harness('combat-formation-breakthrough');
const B=F.BREAK,C=F.CHARGE,W=F.FORM.block.WEAR;

// rules stand-in: contact under 0.75 U marks `engaged` (no damage), as ConquerCombatRules at 10 Hz
function contact(e,gap=.75){
  let k=0;
  return()=>{
    if(++k%2)return;
    const all=[];for(const r of e.regiments)for(const m of r.members)if(!m.defeated){m.engaged=false;all.push([r,m])}
    for(let a=0;a<all.length;a++)for(let b=a+1;b<all.length;b++){
      const [ra,ma]=all[a],[rb,mb]=all[b];if(ra.side===rb.side||ra.routed||rb.routed)continue;
      if(Math.hypot(ma.x-mb.x,ma.y-mb.y)<gap)ma.engaged=mb.engaged=true;
    }
  };
}
// runs the engine with the stand-in, keeping every event; each(t) runs after each tick
function play(e,seconds,each=null,gap=.75){
  const rules=contact(e,gap),events=[];
  const m=run(e,seconds,{onTick:t=>{for(const ev of e.events)events.push(ev);rules();if(each)each(t)}});
  return{events,m,of:type=>events.filter(ev=>ev.type===type)};
}
const meanX=r=>r.members.reduce((s,m)=>s+m.x,0)/r.members.length;

test('cavalry rides into an unbraced front: men thrown down, the front disordered, they get up',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1});
  const d=spawnRegiment(e,{id:'D',n:30,frontage:10,x:12,y:0,heading:Math.PI});
  const k=spawnRegiment(e,{id:'K',n:8,frontage:4,x:0,y:0,heading:0,unitClass:'cavalry',side:'enemy'});
  e.orderCharge('K','D');
  let maxAx=-1e9,disordered=false,lying=null,lyingMoved=0;
  const res=play(e,12,()=>{
    maxAx=Math.max(maxAx,k.ax);disordered=disordered||d.disorderT>0;
    if(!lying){const m=d.members.find(m=>m.knockT>0&&m.knockDur-m.knockT>.2);if(m)lying={m,x:m.x,y:m.y}}
    else if(lying.m.knockT>0)lyingMoved=Math.max(lyingMoved,Math.hypot(lying.m.x-lying.x,lying.m.y-lying.y));
  });
  const br=res.of('breakthrough');
  assert.equal(br.length,1,JSON.stringify(br));assert.equal(br[0].side,'front');near(br[0].length,B.FRONT_U,1e-9,'rides FRONT_U in');
  const knocks=res.of('knock');
  assert.ok(knocks.length>=3,'men thrown down: '+knocks.length);
  assert.ok(knocks.every(ev=>ev.target==='D'&&ev.unit.regimentId==='D'&&ev.by.regimentId==='K'),'the regiment hit, by its riders');
  assert.ok(res.of('trample').every(ev=>ev.unit.regimentId==='D'),'trampled are men of the regiment hit');
  assert.ok(maxAx>=12+.6,'past the front rank: anchor reached x '+maxAx.toFixed(2));
  assert.ok(disordered,'the front is disordered');
  assert.ok(lying&&lyingMoved<1e-9,'a man down lies still (moved '+lyingMoved+')');
  assert.ok(d.members.every(m=>!(m.knockT>0)),'all up again by the end');
  assert.ok(res.m.maxStepRatio<=1.01,'no man faster than his pace (but those a horse moves): '+res.m.maxStepRatio.toFixed(3));
  assert.equal(k.state,'engaged','spent inside the front: it fights where it stands');
});
test('a thin line is ridden through and out; a flank is ridden through',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1});
  spawnRegiment(e,{id:'D',n:10,frontage:10,x:12,y:0,heading:Math.PI});
  const k=spawnRegiment(e,{id:'K',n:8,frontage:4,x:0,y:0,heading:0,unitClass:'cavalry',side:'enemy'});
  e.orderCharge('K','D');
  const res=play(e,9);
  const br=res.of('breakthrough');
  assert.equal(br.length,1);assert.ok(br[0].length>B.FRONT_U,'through, not FRONT_U: '+br[0].length.toFixed(2));
  assert.equal(res.of('through').length,1,'out the other side');
  assert.ok(Math.min(...k.members.map(m=>m.x))>12+.3,'every rider past the line');
  assert.ok(!k.charging&&k.state!=='engaged','the charge is over, no standing melee');
  const e2=F.createEngine({world:makeWorld(),seed:1});
  const d2=spawnRegiment(e2,{id:'D',n:20,frontage:10,x:0,y:0,heading:0});
  spawnRegiment(e2,{id:'K',n:8,frontage:4,x:-.5,y:12,heading:-Math.PI/2,unitClass:'cavalry',side:'enemy'});
  e2.orderCharge('K','D');
  const b2=play(e2,6).of('breakthrough');
  assert.equal(b2[0]?.side,'flank');assert.ok(b2[0].length>=d2.slots.depth+e2.get('K').slots.depth,'rides through the flank: '+b2[0].length.toFixed(2));
});
test('a braced pike front stops the charge dead: no shock on the pikes, the riders take it',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1});
  const d=spawnRegiment(e,{id:'P',n:30,frontage:10,x:12,y:0,heading:Math.PI});d.brace=1;
  const k=spawnRegiment(e,{id:'K',n:8,frontage:4,x:0,y:0,heading:0,unitClass:'cavalry',side:'enemy'});
  e.orderCharge('K','P');
  let maxAx=-1e9,window=false,kMorale=null;
  const res=play(e,8,()=>{maxAx=Math.max(maxAx,k.ax);if(d.chargeT>0&&d.chargeHit.has(k))window=true;if(kMorale===null&&k.suppressT>0)kMorale=k.morale});
  const im=res.of('impact');
  assert.equal(im.length,1);assert.ok(im[0].braced&&im[0].loss===0,JSON.stringify(im[0]));
  assert.equal(res.of('breakthrough').length,0,'no breakthrough');assert.equal(res.of('knock').length,0,'nobody thrown down');
  assert.ok(d.morale>.95,'pikes unshaken: '+d.morale.toFixed(2));
  near(kMorale,1-C.HIT*C.CAV_SHOCK*B.BRACE_COUNTER,.02,'the riders lose their share');
  assert.ok(window,'the pikes get the charge window on the riders');
  assert.ok(maxAx<=12+.05,'stopped at the pike front: anchor reached '+maxAx.toFixed(2));
});
test('pikes hit on the flank, or marching, do not stop it',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1});
  const d=spawnRegiment(e,{id:'P',n:20,frontage:10,x:0,y:0,heading:0});d.brace=1;
  spawnRegiment(e,{id:'K',n:8,frontage:4,x:-.5,y:12,heading:-Math.PI/2,unitClass:'cavalry',side:'enemy'});
  e.orderCharge('K','P');
  const res=play(e,6);
  assert.equal(res.of('breakthrough')[0]?.side,'flank');assert.ok(!res.of('impact')[0].braced);
  const e2=F.createEngine({world:makeWorld(),seed:1});
  const d2=spawnRegiment(e2,{id:'P',n:30,frontage:10,x:16,y:0,heading:Math.PI});d2.brace=1;
  spawnRegiment(e2,{id:'K',n:8,frontage:4,x:0,y:0,heading:0,unitClass:'cavalry',side:'enemy'});
  e2.orderMove('P',{x:6,y:0},{heading:Math.PI});   // marching on the riders: not set to receive them
  e2.orderCharge('K','P');
  const r2=play(e2,8);
  assert.ok(r2.of('impact').length>=1&&!r2.of('impact')[0].braced,'not set: '+JSON.stringify(r2.of('impact')[0]));
});
test('two cavalry charges meeting head-on: half the shock each, they ride through each other',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1});
  const a=spawnRegiment(e,{id:'A',n:8,frontage:4,x:0,y:0,heading:0,unitClass:'cavalry'});
  const b=spawnRegiment(e,{id:'B',n:8,frontage:4,x:16,y:0,heading:Math.PI,unitClass:'cavalry',side:'enemy'});
  e.orderCharge('A','B');e.orderCharge('B','A');
  const res=play(e,8);
  const im=res.of('impact');
  assert.equal(im.length,2,JSON.stringify(im));
  assert.ok(im.every(ev=>ev.clash&&!ev.countered&&Math.abs(ev.loss-C.HIT*C.CAV_SHOCK*.5*W)<1e-9),JSON.stringify(im));
  assert.equal(res.of('through').length,2,'both out the other side');
  assert.ok(meanX(a)>11&&meanX(b)<5,'passed: A at '+meanX(a).toFixed(1)+', B at '+meanX(b).toFixed(1));
  assert.ok(a.state!=='engaged'&&b.state!=='engaged','no standing melee on the spot');
});
test('disengage: riders in a standing melee break contact and ride off',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1});
  const d=spawnRegiment(e,{id:'D',n:30,frontage:10,x:12,y:0,heading:Math.PI});
  const k=spawnRegiment(e,{id:'K',n:8,frontage:4,x:0,y:0,heading:0,unitClass:'cavalry',side:'enemy'});
  e.orderCharge('K','D');
  play(e,7);
  assert.equal(k.state,'engaged');
  const res=e.orderDisengage('K',[{x:k.ax-4,y:0},{x:k.ax-8,y:-2}]);
  assert.ok(res.ok&&k.disengaging,'riding off');
  play(e,8);
  const gap=Math.min(...k.members.map(m=>Math.min(...d.members.filter(x=>!x.defeated).map(x=>Math.hypot(x.x-m.x,x.y-m.y)))));
  assert.ok(gap>1.5,'out of contact: nearest foe at '+gap.toFixed(2));
  assert.ok(!k.disengaging&&k.state==='idle','arrived: '+k.state);
});
test('panic: levies, or shaken infantry, rout before the horses arrive; pikes and steady men hold',()=>{
  const go=(setup)=>{
    const e=F.createEngine({world:makeWorld(),seed:1});
    const d=spawnRegiment(e,{id:'D',n:30,frontage:10,x:16,y:0,heading:Math.PI});setup(d);
    const k=spawnRegiment(e,{id:'K',n:8,frontage:4,x:0,y:0,heading:0,unitClass:'cavalry',side:'enemy'});
    e.orderCharge('K','D');
    let routedAt=null;
    const res=play(e,8,()=>{
      if(routedAt===null&&d.routed)routedAt=Math.min(...k.members.map(m=>Math.min(...d.members.map(x=>Math.hypot(x.x-m.x,x.y-m.y)))));
    });
    return{d,k,res,routedAt};
  };
  const levy=go(d=>{d.levy=true});
  assert.equal(levy.res.of('panic').length,1,'levies panic');assert.ok(levy.d.routed);
  assert.equal(levy.res.of('impact').filter(ev=>ev.target==='D').length,0,'routed before any impact');
  assert.ok(levy.routedAt>1&&levy.routedAt<=B.PANIC_U+1.5,'broke with the horses '+levy.routedAt.toFixed(1)+' U away');
  const shaken=go(d=>{d.morale=.4});   // (it recovers a little while the riders come on)
  assert.equal(shaken.res.of('panic').length,1,'shaken infantry panics');
  const pikes=go(d=>{d.levy=true;d.morale=.45;d.brace=1});
  assert.equal(pikes.res.of('panic').length,0,'pikes never panic');assert.ok(pikes.res.of('impact')[0]?.braced);
  const steady=go(()=>{});
  assert.equal(steady.res.of('panic').length,0,'steady men hold');assert.equal(steady.res.of('impact').length,1);
});
test('detach: a knight pulled from the saddle leaves his regiment, which loses a little morale',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1});
  const k=spawnRegiment(e,{id:'K',n:8,frontage:4,x:0,y:0,heading:0,unitClass:'cavalry'});
  run(e,1);
  const m=k.members[0],m0=k.morale;
  assert.ok(e.detach(m));
  assert.ok(m.detached&&m.regimentId==null&&!e.owns(m),'out of the regiment');
  assert.equal(e.events.filter(ev=>ev.type==='unhorse').length,1);
  near(k.morale,m0-B.UNHORSE_MORALE,1e-9,'morale: a small loss');
  run(e,1);
  assert.equal(k.alive,7,'7 men left');assert.equal(k.unhorsed,1);
  assert.ok(k.morale>=m0-B.UNHORSE_MORALE-1e-9,'not drained as a death: '+k.morale.toFixed(3));
  assert.ok(!e.detach(m),'only once');
});
// cavalry against cavalry: two regiments charging each other head-on, A from the west, B from the east
function clash(setup,seconds=8){
  const e=F.createEngine({world:makeWorld(),seed:1});
  const a=spawnRegiment(e,{id:'A',n:10,frontage:5,x:0,y:0,heading:0,unitClass:'cavalry'});
  const b=spawnRegiment(e,{id:'B',n:10,frontage:5,x:18,y:0,heading:Math.PI,unitClass:'cavalry',side:'enemy'});
  setup(a,b,e);
  const res=play(e,seconds);return{e,a,b,res,imp:id=>res.of('impact').find(ev=>ev.id===id)};
}
test('cavalry vs cavalry, panic: shaken cavalry turns away before the clash; fresh cavalry standing holds',()=>{
  const p=clash((a,b,e)=>{b.morale=.45;e.orderCharge('A','B')});
  assert.equal(p.res.of('panic').filter(ev=>ev.target==='B').length,1,'B panics');assert.ok(p.b.routed);
  assert.equal(p.res.of('impact').filter(ev=>ev.target==='B').length,0,'before any impact');
  const h=clash((a,b,e)=>{e.orderCharge('A','B')});
  assert.equal(h.res.of('panic').length,0,'fresh, standing: holds');assert.ok(h.imp('A'),'impact');
});
test('cavalry vs cavalry, ride-down: the stronger rides through, the weaker is stopped dead, horses go down',()=>{
  const r=clash((a,b,e)=>{
    // B: fewer riders left, shaken and disordered
    for(const m of b.members.slice(0,5))m.defeated=true;b.morale=.9;b.disorderT=20;
    e.orderCharge('A','B');e.orderCharge('B','A');
  });
  const ia=r.imp('A'),ib=r.imp('B');
  assert.equal(ia?.outcome,'win',JSON.stringify(r.res.of('impact').concat(r.res.of('panic'))));assert.equal(ib?.outcome,'lose',JSON.stringify(ib)||'none');
  near(ia.loss,C.HIT*C.CAV_SHOCK*W,1e-9,'the full cavalry shock on the loser');
  assert.equal(r.res.of('breakthrough').filter(ev=>ev.id==='B').length,0,'the loser does not ride on');
  assert.equal(r.res.of('through').filter(ev=>ev.id==='A').length,1,'the winner rides through');
  assert.ok(r.res.of('collide').length>=1&&r.res.of('collide').every(ev=>ev.unit.regimentId==='B'&&ev.by.regimentId==='A'),'horses of the loser go down: '+r.res.of('collide').length);
});
test('cavalry vs cavalry, even: half the shock each and through (unchanged)',()=>{
  const r=clash((a,b,e)=>{e.orderCharge('A','B');e.orderCharge('B','A')});
  assert.equal(r.imp('A')?.outcome,'even');assert.equal(r.imp('B')?.outcome,'even');
  assert.equal(r.res.of('through').length,2);
});
test('cavalry vs cavalry, stall: both too slow, they lock in a swirling melee, riders circling their foes',()=>{
  let moved=0,swirl=false;const last=new Map();
  const r=clash((a,b,e)=>{for(const x of [a,b]){x.run=1.4;x.chargeSpeed=1.8}e.orderCharge('A','B');e.orderCharge('B','A')},10);
  assert.equal(r.imp('A')?.outcome,'stall');assert.equal(r.imp('B')?.outcome,'stall');
  near(r.imp('A').loss,C.HIT*C.CAV_SHOCK*.25*W,1e-9,'a quarter of the shock');
  assert.equal(r.res.of('breakthrough').length,0,'nobody rides through');
  // replay with a watch on the riders while they swirl
  const e=F.createEngine({world:makeWorld(),seed:1});
  const a=spawnRegiment(e,{id:'A',n:10,frontage:5,x:0,y:0,heading:0,unitClass:'cavalry'});
  const b=spawnRegiment(e,{id:'B',n:10,frontage:5,x:18,y:0,heading:Math.PI,unitClass:'cavalry',side:'enemy'});
  for(const x of [a,b]){x.run=1.4;x.chargeSpeed=1.8}e.orderCharge('A','B');e.orderCharge('B','A');
  play(e,20,()=>{
    if(a.swirlT>0){swirl=true;for(const m of a.members){if(m.engaged){const p=last.get(m);if(p)moved+=Math.hypot(m.x-p.x,m.y-p.y)}last.set(m,{x:m.x,y:m.y})}}
  },1);
  assert.ok(swirl,'swirling');assert.ok(moved>3,'engaged riders keep moving round their foes: '+moved.toFixed(1)+' U');
  assert.ok(a.swirlT===0,'the swirl ends after SWIRL_S');
});

// ---- battle AI --------------------------------------------------------------------------------
function aiSetup(gap=.75){
  const e=F.createEngine({world:makeWorld(),seed:3}),ai=AI.createBattleAI(e,{archerRange:()=>15}),rules=contact(e,gap),events=[];
  // e.events holds this tick's engine events and the orders the AI gave after it, until the next tick
  const step=s=>{for(let t=0,n=Math.round(s/.05);t<n;t++){e.tick(.05);rules();ai.tick(.05);for(const ev of e.events)events.push(ev)}};
  return{e,ai,step,events,of:type=>events.filter(ev=>ev.type===type)};
}
test('AI: cavalry breaks off a standing melee, rides round and charges again',()=>{
  const {e,ai,step,of}=aiSetup();
  const d=spawnRegiment(e,{id:'D',n:30,frontage:10,x:14,y:0,heading:Math.PI,side:'red'});
  const k=spawnRegiment(e,{id:'K',n:8,frontage:4,x:0,y:0,heading:0,unitClass:'cavalry',side:'blue'});
  ai.setStance('D','hold');ai.attack('K','D');
  let far=0,dis=null,first=null;
  for(let s=0;s<40;s++){
    step(1);
    if(first===null&&of('impact').length)first=s;
    if(dis===null&&of('disengage').length)dis=s;
    if(dis!==null&&of('impact').length<2)far=Math.max(far,Math.hypot(k.centreX()-d.centreX(),k.centreY()-d.centreY()));
  }
  const im=of('impact').filter(ev=>ev.id==='K'&&ev.target==='D');
  // (counted in whole seconds: CAV_STATIC_S of standing melee after the impact, give or take one)
  assert.ok(dis!==null&&dis-first>=AI.CFG.CAV_STATIC_S-1&&dis-first<=AI.CFG.CAV_STATIC_S+3,'broke off after the standing melee (impact '+first+' s, off '+dis+' s)');
  assert.ok(im.length>=2,'charged again: '+im.length+' impacts');
  assert.ok(far>=AI.CFG.CAV_RUNUP_U+4,'rode off for a run-up: '+far.toFixed(1)+' U from the enemy centre');
});
test('AI: two cavalry regiments pass through each other and turn for another pass',()=>{
  const {e,ai,step,of}=aiSetup();
  spawnRegiment(e,{id:'A',n:8,frontage:4,x:0,y:0,heading:0,unitClass:'cavalry',side:'blue'});
  spawnRegiment(e,{id:'B',n:8,frontage:4,x:20,y:0,heading:Math.PI,unitClass:'cavalry',side:'red'});
  ai.attack('A','B');ai.attack('B','A');
  step(16);
  const passes=id=>of('through').filter(ev=>ev.id===id).length;
  assert.ok(passes('A')>=2&&passes('B')>=2,'passes A '+passes('A')+', B '+passes('B'));
  assert.equal(of('impact').filter(ev=>ev.countered).length,0,'never stopped head-on');
});
test('AI: in a swirling melee the weaker heart breaks off first',()=>{
  const {e,ai,step,of}=aiSetup(1);   // (the rules' 1 U contact: two horses cannot come within .75)
  const a=spawnRegiment(e,{id:'A',n:10,frontage:5,x:0,y:0,heading:0,unitClass:'cavalry',side:'blue'});
  const b=spawnRegiment(e,{id:'B',n:10,frontage:5,x:18,y:0,heading:Math.PI,unitClass:'cavalry',side:'red'});
  for(const x of [a,b]){x.run=1.4;x.chargeSpeed=1.8}a.morale=.95;b.morale=.7;
  ai.attack('A','B');ai.attack('B','A');
  let first=null,stallAt=null;
  for(let s=0;s<30&&!first;s+=.25){step(.25);if(stallAt===null&&of('impact').some(ev=>ev.outcome==='stall'))stallAt=s;const d=of('disengage');if(d.length)first={id:d[0].id,s}}
  assert.ok(stallAt!==null,'they stalled');
  assert.equal(first?.id,'B','the weaker breaks off first: '+JSON.stringify(first));
  assert.ok(first.s-stallAt>=AI.CFG.CAV_SWIRL_S-1,'after the swirl: '+(first.s-stallAt).toFixed(2)+' s');
});
test('AI: thrown back by pikes, the cavalry trots back to its lines, regroups and charges again',()=>{
  const {e,ai,step,of}=aiSetup();
  const p=spawnRegiment(e,{id:'P',n:30,frontage:10,x:14,y:0,heading:Math.PI,side:'red'});p.brace=1;
  const k=spawnRegiment(e,{id:'K',n:8,frontage:4,x:0,y:0,heading:0,unitClass:'cavalry',side:'blue'});
  ai.setStance('P','hold');ai.attack('K','P');
  let first=null,off=null,far=0,regroup=false,maxV=0;
  for(let s=0;s<40;s+=.25){
    step(.25);
    const im=of('impact').filter(ev=>ev.braced);
    if(first===null&&im.length)first=s;
    if(off===null&&of('disengage').length)off=s;
    if(off!==null&&im.length<2){far=Math.max(far,Math.hypot(k.centreX()-p.centreX(),k.centreY()-p.centreY()));if(k.disengaging)maxV=Math.max(maxV,k.v)}
    if(ai.info('K').phase==='regroup')regroup=true;
  }
  const im=of('impact').filter(ev=>ev.id==='K'&&ev.target==='P');
  assert.ok(im[0]?.braced,'stopped by the pikes');
  assert.ok(off!==null&&off-first<=AI.CFG.CAV_CLASH_S+.75,'no standing melee: off '+(off-first).toFixed(2)+' s after the impact');
  assert.ok(far>=AI.CFG.CAV_RETIRE_U,'back towards its own lines: '+far.toFixed(1)+' U from the pikes');
  assert.ok(maxV<=k.walk+1e-6,'at a trot: '+maxV.toFixed(2)+' U/s');
  assert.ok(regroup,'regrouped');
  assert.ok(im.length>=2,'charged again: '+im.length);
});
// ---- rules and pose (VM) ----------------------------------------------------------------------
const window={};
const ctx=vm.createContext({window,Math,Number,Object,WeakMap,Map,Set,U:12,soldierHelmetStyle:()=>'cap',performance:{now:()=>0}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','src','settlement-combat-anim.js'),'utf8'),ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','src','settlement-combat-rules.js'),'utf8'),ctx);
const R=window.ConquerCombatRules,A=window.ConquerCombatAnim;
window.ConquerFormationGame={moraleOf:()=>null,suppressedOf:()=>false,chargingAgainst:()=>false};
test('rules: a man down lands no blow and fights at -1',()=>{
  let toA=0,toB=0;
  for(let k=0;k<400;k++){
    const a={id:'a',kind:'infantry',faction:'realm',x:10,y:10},b={id:'b',kind:'infantry',faction:'dev_hostile',x:10.6,y:10,knockT:3,knockDur:3};
    R.ensure(a,'infantry');R.ensure(b,'infantry');R.reset();
    for(let i=0;i<8;i++)R.update(.25,[a],[b],[],()=>true);
    toA+=a.stats.maxHp-a.stats.hp;toB+=b.stats.maxHp-b.stats.hp;
  }
  assert.equal(toA,0,'never hurts his foe');assert.ok(toB>200,'and is hit: '+toB);
});
test('rules: trample lands on die + rider combat >= 5 + armour, 4 hp (8 on a natural 6), and kills',()=>{
  let hits=0,sum=0,max=0,kills=0;const N=3000;
  for(let k=0;k<N;k++){
    const rider={id:'k',kind:'knight',faction:'dev_hostile'},man={id:'m',kind:'infantry',faction:'realm'};
    R.ensure(rider,'knight');R.ensure(man,'infantry');man.stats.hp=4;
    const dmg=R.trample(rider,man);if(dmg){hits++;sum+=dmg;max=Math.max(max,dmg)}
    if(man.defeated)kills++;
  }
  near(hits/N,.75,.04,'hit rate (knight 3 vs armour 1: die >= 3)');
  near(sum/hits,(8*4+8)/9,.25,'mean damage of a hit');
  assert.equal(max,2*R.TRAMPLE_DMG,'a natural 6 doubles it');
  assert.equal(kills,hits,'a man with 4 hp left dies of every trample that lands');
});
test('rules: the lance of a cavalry charge goes through a knight\'s armour (LANCE_DMG)',()=>{
  let hits=0;const N=3000;
  for(let k=0;k<N;k++){
    const a={id:'a',kind:'knight',faction:'realm'},b={id:'b',kind:'knight',faction:'dev_hostile'};
    R.ensure(a,'knight');R.ensure(b,'knight');
    const d=R.lance(a,b);if(d){hits++;assert.equal(b.stats.maxHp-b.stats.hp,R.LANCE_DMG)}
  }
  // knight vs knight, armour 3 pierced to 0: any win of the roll lands (no armour margin needed)
  assert.ok(hits/N>.35&&hits/N<.5,'lance hit rate '+(hits/N).toFixed(2));
});
test('engine: two cavalry charges passing strike each other with the lance',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1});
  spawnRegiment(e,{id:'A',n:8,frontage:4,x:0,y:0,heading:0,unitClass:'cavalry'});
  spawnRegiment(e,{id:'B',n:8,frontage:4,x:16,y:0,heading:Math.PI,unitClass:'cavalry',side:'enemy'});
  e.orderCharge('A','B');e.orderCharge('B','A');
  const l=play(e,8).of('lance');
  assert.ok(l.length>=4&&l.some(ev=>ev.id==='A')&&l.some(ev=>ev.id==='B'),'lance blows both ways: '+l.length);
  assert.ok(l.every(ev=>ev.unit.regimentId!==ev.by.regimentId),'on the enemy');
});
test('rules: a lance blow that lands may throw the knight from the saddle (half the blow, alive)',()=>{
  const thrown=[];window.ConquerFormationGame.unhorse=(u,by)=>{thrown.push(u);u.dismounted=true;return true};
  let hits=0,un=0;const N=3000;
  for(let k=0;k<N;k++){
    const a={id:'a',kind:'knight',faction:'realm'},b={id:'b',kind:'knight',faction:'dev_hostile'};
    R.ensure(a,'knight');R.ensure(b,'knight');b.stats.hp=6;
    const d=R.lance(a,b);if(!d)continue;hits++;
    if(b.dismounted){un++;assert.equal(d,R.LANCE_DMG/2);assert.ok(b.stats.hp>=1&&!b.defeated,'thrown, alive')}
    else assert.ok(b.defeated,'a full lance blow kills a knight with 6 hp');
  }
  near(un/hits,R.LANCE_UNHORSE_P,.05,'share thrown from the saddle');
  delete window.ConquerFormationGame.unhorse;
});
test('rules: an entangled knight fights at -1, the men on foot pierce his armour and pull him down',()=>{
  const thrown=[];window.ConquerFormationGame.unhorse=(u,by)=>{thrown.push(u);u.dismounted=true;return true};
  const N=600;let toKnight=0,toKnightFree=0,un=0,hitsOn=0;
  for(const ent of [false,true])for(let k=0;k<N;k++){
    const m={id:'m',kind:'infantry',faction:'realm',x:10,y:10},kn={id:'k',kind:'knight',faction:'dev_hostile',x:10.6,y:10,entangled:ent};
    R.ensure(m,'infantry');R.ensure(kn,'knight');R.reset();
    for(let i=0;i<8;i++)R.update(.25,[m],[kn],[],()=>true);
    const lost=kn.stats.maxHp-kn.stats.hp;
    if(ent){toKnight+=lost;if(kn.dismounted)un++;if(lost||kn.dismounted)hitsOn++}else toKnightFree+=lost;
  }
  assert.ok(toKnight>toKnightFree*2,'armour pierced: '+toKnight+' vs '+toKnightFree+' hp');
  assert.ok(un>0&&un<=hitsOn,'pulled from the saddle '+un+' times in '+hitsOn+' fights where he was hit');
  assert.ok(thrown.every(u=>u.entangled),'only the entangled');
  delete window.ConquerFormationGame.unhorse;
});
test('rules: a horse killed under its rider (arrow, pike): thrown, 2 hp, never fatal; only mounted riders of a regiment',()=>{
  const FGs=window.ConquerFormationGame,calls=[];
  FGs.moraleOf=u=>u.inReg?1:null;FGs.unhorse=(u,by,o)=>{calls.push(o);u.dismounted=true;return true};
  const mk=o=>{const k={id:'k',kind:'knight',faction:'dev_hostile',inReg:true,...o};R.ensure(k,'knight');return k};
  const k=mk({});k.stats.hp=2;
  assert.ok(R.horseKilled(k,{id:'p'},'pike'));assert.equal(calls[0].killed,true);assert.equal(calls[0].cause,'pike');
  assert.equal(k.stats.hp,1,'the fall hurts, never kills');assert.ok(!k.defeated);
  assert.ok(!R.horseKilled(mk({inReg:false}),null,'arrow'),'not outside a regiment');
  assert.ok(!R.horseKilled(mk({dismounted:true}),null,'arrow'),'not on foot');
  let n=0;const N=4000;for(let i=0;i<N;i++)if(R.pikeHorse(mk({}),{id:'p'}))n++;
  near(n/N,R.PIKE_HORSE_P,.03,'pike kill rate');
  // arrows: of the hits on a mounted knight, ARROW_HORSE_P kill the horse instead of wounding him
  // (about one shot in twelve hits: 15000 shots keep the .04 tolerance above 4 standard deviations; with 3000 it was 2)
  let killed=0,wounded=0;
  for(let i=0;i<15000;i++){
    const kn=mk({x:10,y:10,h:0}),archer={id:'a',kind:'archer',faction:'realm',x:10,y:15,h:0,clock:99,reload:0};R.ensure(archer,'archer');
    calls.length=0;R._shootForTest(.1,[archer],[kn],()=>true);
    if(calls.length)killed++;else if(kn.stats.hp<kn.stats.maxHp)wounded++;
  }
  near(killed/(killed+wounded),R.ARROW_HORSE_P,.04,'share of hits that kill the horse');
  assert.ok(calls.length===0||calls[0].cause==='arrow');
  FGs.moraleOf=()=>null;delete FGs.unhorse;
});
test('anim: the killed horse collapses, then lies dead and fades; blood on the ground; the rider hidden while thrown',()=>{
  const stains=[];window.ConquerGore={addStain:(p,o)=>{stains.push({p,o});return{}},enabled:()=>true,hit(){},died(){}};
  A.setClock(200);
  const u={id:'kk',x:5,y:5},by={id:'pk',x:6,y:5};
  A.unhorse(u,by,{heading:0,killed:true,cause:'pike',from:{x:4,y:5}});
  let h=A.riderless().find(x=>x.unit===u);
  assert.ok(h&&h.killed&&h.falling&&h.kill<.05&&h.x===4,'collapsing where it was struck');
  assert.ok(A.unhorsing(u),'the rider is drawn by the fall');
  A.setClock(200.5);h=A.riderless().find(x=>x.unit===u);assert.ok(h.kill>.4&&h.kill<.7);
  A.setClock(201);h=A.riderless().find(x=>x.unit===u);assert.ok(!h.falling&&h.kill===1&&h.alpha===1,'lying dead');assert.ok(!A.unhorsing(u),'he lies on foot now');
  A.setClock(208.5);h=A.riderless().find(x=>x.unit===u);assert.ok(h.alpha<1,'fading');
  A.setClock(210);assert.ok(!A.riderless().some(x=>x.unit===u),'gone');
  assert.ok(stains.length>=5&&stains.some(s=>s.o.size>=3),'spray, trail and a pool: '+stains.length);
  delete window.ConquerGore;
});
test('rules: horses meeting head on: the rider goes down, half the time with his horse killed',()=>{
  const FGs=window.ConquerFormationGame,calls=[];
  FGs.moraleOf=u=>1;FGs.unhorse=(u,by,o)=>{calls.push(o||{});u.dismounted=true;return true};
  for(let i=0;i<2000;i++){const k={id:'k'+i,kind:'knight',faction:'realm'};R.ensure(k,'knight');assert.ok(R.collide({id:'w'},k))}
  near(calls.filter(o=>o.killed&&o.cause==='collision').length/calls.length,R.COLLIDE_KILL_P,.04,'horses killed');
  FGs.moraleOf=()=>null;delete FGs.unhorse;
});
test('pose: knocked down he falls, lies and gets up with his knockT; killed down he stays down',()=>{
  A.setClock(50);
  const u={id:'u',x:0,y:0,knockT:3,knockDur:3},rider={id:'r',x:1,y:0};
  A.knock(u,rider);
  assert.ok(A.pose(u).fall<.05,'starts falling');
  u.knockT=3-.2;assert.ok(A.pose(u).fall>.5&&A.pose(u).fall<1,'falling');
  u.knockT=1.5;const lying=A.pose(u);assert.equal(lying.fall,1);assert.equal(lying.alpha,1);assert.equal(lying.blood,0);assert.equal(lying.ready,0);
  u.knockT=.3;assert.ok(A.pose(u).fall<1&&A.pose(u).fall>0,'getting up');
  u.knockT=0;assert.equal(A.pose(u).fall,0,'up');
  const v={id:'v',knockT:2,knockDur:3};A.knock(v,rider);A.fall(v,0,rider);
  A.setClock(50.05);assert.equal(A.pose(v).fall,1,'trampled to death: already on the ground');
});
done();
