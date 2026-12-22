'use strict';
// What each formation is good and bad for (decision 22/12/2026, ConquerFormation.FORM): «quella a
// cuneo per la cavalleria per massimizzare l'impatto e lo scompaginamento», «quella in linea per
// permettere di tirare a più arceri (inserendo il limite che sparano solo le prime 2 file)», «quella
// standard neutra ma riduce il logoramento del morale», «quella in colonna da un piccolo vantaggio
// al movimento». Engine and battle AI with a deterministic contact stand-in (no damage); the fire
// ranks through the real adapter.
const path=require('node:path');
const {F,makeWorld,spawnRegiment,run,harness,assert,near}=require('./combat-formation-fixture.cjs');
const AI=require(path.join(__dirname,'..','src','combat-formation','formation-ai.js'));
const {test,done}=harness('combat-formation-traits');
const T=F.FORM,C=F.CHARGE,B=F.BREAK;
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
function chargeOn(formation,{seed=1,brace=0,target='block',flank=false}={}){
  const e=F.createEngine({world:makeWorld(),seed});
  const d=spawnRegiment(e,{id:'D',n:40,frontage:target==='block'?10:0,formation:target,x:14,y:0,heading:flank?Math.PI/2:Math.PI});d.brace=brace;
  const k=spawnRegiment(e,{id:'K',n:10,frontage:formation==='block'?5:0,formation,x:0,y:0,heading:0,unitClass:'cavalry',side:'enemy'});
  const rules=contact(e),ev=[];let disorder=0;
  e.orderCharge('K','D');
  const m=run(e,8,{onTick:()=>{ev.push(...e.events);rules();disorder=Math.max(disorder,d.disorderT)}});
  const of=t=>ev.filter(x=>x.type===t);
  return{d,k,m,disorder,of,knocks:of('knock').length,impact:of('impact')[0],length:of('breakthrough')[0]?.length||0};
}
test('wedge: harder shock, deeper, more men down, longer disorder than the same riders in block',()=>{
  const w=chargeOn('wedge'),b=chargeOn('block');
  near(w.impact.loss,C.HIT*C.CAV_SHOCK*T.block.WEAR*T.wedge.HIT,1e-9);near(b.impact.loss,C.HIT*C.CAV_SHOCK*T.block.WEAR,1e-9);
  assert.ok(w.length>=b.length+1,'depth '+w.length.toFixed(2)+' vs '+b.length.toFixed(2));
  assert.ok(w.disorder>b.disorder*1.3,'disorder '+w.disorder.toFixed(1)+' vs '+b.disorder.toFixed(1));
  let kw=0,kb=0;for(let seed=1;seed<=12;seed++){kw+=chargeOn('wedge',{seed}).knocks;kb+=chargeOn('block',{seed}).knocks}
  console.log('  men down over 12 charges: wedge '+kw+', block '+kb);
  assert.ok(kw>kb*1.15,'men down '+kw+' vs '+kb);
  assert.ok(w.m.maxStepRatio<=1.01,'step ratio '+w.m.maxStepRatio);
});
test('pikes stop a wedge too, and it pays more',()=>{
  const w=chargeOn('wedge',{brace:1}),b=chargeOn('block',{brace:1});
  assert.ok(w.impact.braced&&w.impact.loss===0&&w.length===0&&w.knocks===0,JSON.stringify(w.impact));
  near(w.impact.counter,b.impact.counter*T.wedge.STOP,1e-9);
});
test('the wedge is a cavalry formation: foot in wedge gains and loses nothing',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1}),r=spawnRegiment(e,{id:'a',n:20,formation:'wedge'});
  for(const k of Object.keys(T.wedge))assert.equal(r.trait(k),1,k);
});
test('a column hit on the flank is shaken more; a line in front has no morale shelter',()=>{
  const e=chargeOn('block',{target:'column',flank:true});
  assert.equal(e.impact.side,'flank');near(e.impact.loss,C.HIT*2*C.CAV_SHOCK*T.column.FLANK,1e-9);
  const l=chargeOn('block',{target:'line'});near(l.impact.loss,C.HIT*C.CAV_SHOCK,1e-9);
});
test('block: wounds and dead wear its morale less than any other formation',()=>{
  const left=formation=>{
    const e=F.createEngine({world:makeWorld(),seed:1}),r=spawnRegiment(e,{id:'a',n:20,formation});
    run(e,.5);r.members.slice(0,3).forEach(m=>{m.stats.hp=0;m.defeated=true});run(e,.3);return 1-e.state('a').morale;
  };
  near(left('block')/left('line'),T.block.WEAR,.04);
});
test('column: marches PACE faster than a block, never faster than it may',()=>{
  const time=formation=>{
    const e=F.createEngine({world:makeWorld(),seed:1});spawnRegiment(e,{id:'a',n:24,formation,x:0,y:0});
    e.orderMove('a',{x:30,y:0});const m=run(e,60,{until:()=>e.state('a').state==='idle'});
    assert.ok(m.maxStepRatio<=1.01,formation+' step ratio '+m.maxStepRatio);return m.time;
  };
  const c=time('column'),b=time('block');near(b/c,T.column.PACE,.03,'march time '+b.toFixed(1)+' vs '+c.toFixed(1));
});
test('riders ride closer together and still do not overlap',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1}),c=F.CLASSES.cavalry;
  assert.ok(c.sx<=.9&&c.sx>c.radius*2&&c.sy<=1.3,'spacing '+c.sx+' x '+c.sy);
  for(const [i,f] of ['block','wedge','line'].entries())spawnRegiment(e,{id:f,n:15,formation:f,x:0,y:i*18,unitClass:'cavalry'});
  for(const f of ['block','wedge','line'])e.orderMove(f,{x:20,y:e.get(f).ay},{run:true});
  const m=run(e,25);assert.equal(m.maxOverlaps,0);assert.ok(m.metrics.slotErrorMean<.12,'slot error '+m.metrics.slotErrorMean);
});
// ---- battle AI
function ai(o={}){
  const e=F.createEngine({world:makeWorld(),seed:3}),a=AI.createBattleAI(e,{archerRange:()=>15}),rules=contact(e);
  return{e,a,step:s=>{for(let t=0;t<s/.05;t++){e.tick(.05);rules();a.tick(.05)}}};
}
test('AI: a commanded army takes the wedge against foot, keeps the block against pikes, archers in line',()=>{
  for(const brace of [0,1]){
    const {e,a,step}=ai();
    spawnRegiment(e,{id:'D',n:30,frontage:10,x:16,y:0,heading:Math.PI,side:'red'}).brace=brace;
    spawnRegiment(e,{id:'K',n:10,frontage:5,unitClass:'cavalry',side:'blue'});
    spawnRegiment(e,{id:'R',n:20,frontage:5,x:0,y:10,unitClass:'archer',side:'blue'});
    a.setStance('D','hold');a.setDoctrine('blue','attack');step(1);
    assert.equal(e.get('K').type,brace?'block':'wedge');
    assert.equal(e.get('R').type,'line');assert.equal(e.get('R').slots.ranks,2);
  }
});
test('AI: column for a long march, block with its own front again near the enemy',()=>{
  const {e,a,step}=ai();
  const r=spawnRegiment(e,{id:'F',n:20,frontage:5,side:'blue'});spawnRegiment(e,{id:'D',n:20,frontage:5,x:45,y:0,heading:Math.PI,side:'red'});
  a.setStance('D','hold');a.setDoctrine('blue','attack');
  let column=false,t=0;for(;t<60&&!r.engagedCount;t++){step(1);if(r.type==='column')column=true}
  assert.ok(column,'marched in column');assert.ok(r.engagedCount,'reached the enemy');
  assert.equal(r.type,'block');assert.equal(r.requestedFrontage,5);
});
test('AI: ordered to charge from beyond the wedge range, the riders still arrive in wedge',()=>{
  const {e,a,step}=ai();
  const k=spawnRegiment(e,{id:'K',n:10,frontage:5,unitClass:'cavalry',side:'blue'});
  spawnRegiment(e,{id:'D',n:20,frontage:5,x:30,y:0,heading:Math.PI,side:'red'});
  a.setStance('D','hold');a.autoForm(['K']);a.attack(['K'],'D',{charge:true});step(1);
  assert.ok(k.charging);assert.equal(k.type,'wedge');
});
test('AI: the player keeps his own formations',()=>{
  const {e,a,step}=ai();
  const k=spawnRegiment(e,{id:'K',n:10,frontage:5,unitClass:'cavalry',side:'realm'});
  spawnRegiment(e,{id:'D',n:20,x:16,y:0,heading:Math.PI,side:'red'});a.setStance('D','hold');
  step(2);assert.equal(k.type,'block','no doctrine: never touched');
  a.setDoctrine('realm','attack');a.pinForm('K');step(2);assert.equal(k.type,'block','pinned: never touched');
});
done();
