'use strict';
// Battle AI (formation-ai.js) over the pure Formation Engine: stances, sticky targets,
// auto-charge, archers keeping range, cavalry flanking, pursuit with a cap, regiment morale,
// allied-rout panic and the Army AI. A deterministic stand-in marks contact (no damage),
// so behaviour is tested without the browser game or Math.random.
const path=require('node:path');
const {F,makeWorld,spawnRegiment,harness,assert}=require('./combat-formation-fixture.cjs');
const A=require(path.join(__dirname,'..','src','combat-formation','formation-ai.js'));
const {test,done}=harness('combat-formation-ai');

function contactRules(e){
  return()=>{
    const all=[];for(const r of e.regiments)for(const m of r.members)if(!m.defeated){m.engaged=false;all.push([r,m])}
    for(let a=0;a<all.length;a++)for(let b=a+1;b<all.length;b++){
      const [ra,ma]=all[a],[rb,mb]=all[b];if(ra.side===rb.side||ma.routing||mb.routing||ra.routed||rb.routed)continue;
      if(Math.abs(ma.x-mb.x)<.75&&Math.hypot(ma.x-mb.x,ma.y-mb.y)<.75)ma.engaged=mb.engaged=true;
    }
  };
}
function setup(o={}){
  const world=makeWorld();
  world.rallyDistance=o.rallyDistance??10;world.rallyDelay=o.rallyDelay??2;
  const e=F.createEngine({world,seed:3});
  const ai=A.createBattleAI(e,{archerRange:()=>15});
  world.canRally=r=>ai.canRally(r);
  const rules=contactRules(e);
  const step=(s,until)=>{for(let t=0,n=Math.round(s/.05);t<n;t++){e.tick(.05);rules();ai.tick(.05);if(until&&until())return t*.05}return s};
  return{e,ai,step,world};
}
const cx=r=>r.centreX(),cy=r=>r.centreY();
const dist=(a,b)=>Math.hypot(cx(a)-cx(b),cy(a)-cy(b));

test('hold: never advances, only turns to face the enemy',()=>{
  const {e,ai,step}=setup();
  const a=spawnRegiment(e,{id:'A',n:24,x:0,y:0,heading:Math.PI/2,frontage:8,side:'blue'});
  spawnRegiment(e,{id:'B',n:24,x:14,y:0,heading:Math.PI,frontage:8,side:'red'});
  ai.setStance('A','hold');ai.setStance('B','hold');
  const x0=cx(a),y0=cy(a);
  step(8);
  assert.ok(Math.hypot(cx(a)-x0,cy(a)-y0)<.8,'stayed: moved '+Math.hypot(cx(a)-x0,cy(a)-y0).toFixed(2));
  assert.ok(Math.abs(F.angDiff(a.h,0))<.4,'faces the enemy (heading '+a.h.toFixed(2)+')');
  assert.equal(ai.info('A').stance,'hold');
});

test('aggressive: walks up, charges inside the charge range, ends in melee',()=>{
  const {e,ai,step}=setup();
  const a=spawnRegiment(e,{id:'A',n:24,x:0,y:0,frontage:8,side:'blue'});
  spawnRegiment(e,{id:'B',n:24,x:30,y:0,heading:Math.PI,frontage:8,side:'red'});
  ai.setStance('A','aggressive');ai.setStance('B','hold');
  ai.setObjective('blue',{x:30,y:0});   // B starts beyond sight: the side knows where it is
  let charged=-1,approach=false;
  const t=step(60,()=>{const i=ai.info('A');if(i.phase==='approach')approach=true;if(charged<0&&a.charging==='B')charged=dist(a,e.get('B'));return a.engagedCount>0});
  assert.ok(approach,'walked before charging');
  assert.ok(charged>0,'charged');
  const half=r=>Math.max(r.slots.width,r.slots.depth)/2+r.radius;
  assert.ok(charged-half(a)-half(e.get('B'))<=A.CFG.CHARGE_U.infantry+1.2,'charge started inside the range ('+charged.toFixed(1)+')');
  assert.ok(a.engagedCount>0,'in contact after '+t.toFixed(1)+' s');
});

test('defensive: holds while the enemy is far, counter-charges when it comes within reach',()=>{
  const {e,ai,step}=setup();
  const d=spawnRegiment(e,{id:'D',n:24,x:0,y:0,frontage:8,side:'blue'});
  const b=spawnRegiment(e,{id:'B',n:24,x:22,y:0,heading:Math.PI,frontage:8,side:'red'});
  ai.setStance('D','defensive');ai.setStance('B','hold');
  const x0=cx(d);step(5);
  assert.ok(Math.abs(cx(d)-x0)<.6,'holds while the enemy is far');
  ai.manualMove(['B']);e.orderMove('B',{x:cx(d)+6.5,y:0});   // walk B up close
  let counter=false;
  step(25,()=>{if(d.charging==='B')counter=true;return counter});
  assert.ok(counter,'counter-charged (gap '+dist(d,b).toFixed(1)+')');
});

test('archers: stop in bow range and face; fall back from melee that closes in',()=>{
  const {e,ai,step}=setup();
  const ar=spawnRegiment(e,{id:'AR',n:20,x:0,y:0,frontage:10,unitClass:'archer',side:'blue'});
  const foe=spawnRegiment(e,{id:'F',n:20,x:40,y:0,heading:Math.PI,frontage:10,side:'red'});
  ai.setStance('AR','aggressive');ai.setStance('F','hold');
  ai.setObjective('blue',{x:40,y:0});
  step(60,()=>ai.info('AR').phase==='shoot');
  assert.equal(ai.info('AR').phase,'shoot');
  assert.ok(dist(ar,foe)<=15,'within range: '+dist(ar,foe).toFixed(1));
  assert.ok(dist(ar,foe)>8,'did not walk into melee: '+dist(ar,foe).toFixed(1));
  step(3);
  assert.ok(ar.phaseCount===0||ar.state==='turning','stopped to shoot ('+ar.state+')');
  ai.setStance('F','aggressive');
  let fell=false;const h0=ar.h;
  step(20,()=>{if(ai.info('AR').phase==='fallback')fell=true;return fell});
  assert.ok(fell,'fell back');
  assert.ok(ar.retreating,'backstep retreat (keeps facing the enemy)');
  assert.ok(Math.abs(F.angDiff(ar.h,h0))<.5,'facing kept while falling back');
});

test('sticky lock target: keeps its target although another enemy is closer',()=>{
  const {e,ai,step}=setup();
  const a=spawnRegiment(e,{id:'A',n:16,x:0,y:0,frontage:8,side:'blue'});
  spawnRegiment(e,{id:'NEAR',n:16,x:12,y:-12,heading:Math.PI,frontage:8,side:'red'});
  spawnRegiment(e,{id:'FAR',n:16,x:30,y:14,heading:Math.PI,frontage:8,side:'red'});
  ai.setStance(['NEAR','FAR'],'hold');
  assert.equal(ai.attack('A','FAR'),1);
  step(6);
  const i=ai.info('A');
  assert.equal(i.lockId,'FAR');assert.equal(i.targetId,'FAR');
  assert.ok(a.h>0&&a.h<1.2,'heads for FAR, not NEAR (heading '+a.h.toFixed(2)+')');
  e.removeRegiment('FAR');ai.setStance('A','aggressive');step(1.5);
  assert.equal(ai.info('A').lockId,null);
  assert.equal(ai.info('A').targetId,'NEAR','falls back to the nearest enemy');
});

test('cavalry: an enemy already in melee is hit on the flank or rear',()=>{
  const {e,ai,step}=setup();
  spawnRegiment(e,{id:'I',n:24,x:0,y:0,frontage:8,side:'blue'});
  const foe=spawnRegiment(e,{id:'F',n:24,x:6,y:0,heading:Math.PI,frontage:8,side:'red'});
  const cav=spawnRegiment(e,{id:'C',n:8,x:-6,y:-18,heading:0,frontage:4,unitClass:'cavalry',side:'blue'});
  ai.setStance(['I','F'],'aggressive');ai.setStance('C','aggressive');
  let flanked=false,hit=null;
  // the cavalry's charge impact on F (decision 18/12/2026): where it lands
  step(60,()=>{if(ai.info('C').phase==='flank')flanked=true;hit=hit||e.events.find(ev=>ev.type==='impact'&&ev.id==='C'&&ev.target==='F');return!!hit});
  assert.ok(flanked,'went round first');
  assert.ok(hit,'cavalry charged home');
  assert.ok(hit.side!=='front','flank/rear hit: '+hit.side);
  step(.5);assert.ok(foe.routed,'a cavalry charge on the flank breaks the regiment at once');
});

test('pursuit: runs after a routed enemy, gives up after the cap; no rally while pursued',()=>{
  const {e,ai,step}=setup({rallyDistance:8,rallyDelay:1});
  spawnRegiment(e,{id:'A',n:16,x:0,y:0,frontage:8,side:'blue'});
  const b=spawnRegiment(e,{id:'B',n:16,x:10,y:0,heading:Math.PI,frontage:8,side:'red'});
  ai.setStance('A','aggressive');ai.setStance('B','hold');
  step(1);
  assert.ok(e.rout('B','test'));
  let pursued=false,rallyWhilePursued=false;
  step(80,()=>{
    const p=ai.info('A').pursuing;if(p==='B')pursued=true;
    if(p==='B'&&!b.routed)rallyWhilePursued=true;
    return pursued&&!ai.info('A').pursuing;
  });
  assert.ok(pursued,'pursued');
  assert.ok(!rallyWhilePursued,'did not rally while pursued');
  assert.equal(ai.info('A').pursuing,null,'pursuit ended');
  assert.ok(ai.log.some(l=>l.id==='A'&&/insegu/.test(l.text)),'log mentions the pursuit');
});

test('morale: an allied rout nearby shakes the regiment; a wavering regiment does not charge; low morale routs',()=>{
  const {e,ai,step}=setup();
  const a=spawnRegiment(e,{id:'A',n:16,x:0,y:0,frontage:8,side:'blue'});
  spawnRegiment(e,{id:'B',n:16,x:0,y:8,frontage:8,side:'blue'});
  spawnRegiment(e,{id:'E',n:16,x:40,y:4,heading:Math.PI,frontage:8,side:'red'});
  ai.setStance(['A','B','E'],'hold');
  step(.5);
  e.rout('B','test');step(.3);
  // the blow falls off with distance (B is 8 U away) and comes at most once every ALLY_ROUT_GAP_S
  const shaken=1-A.CFG.ALLY_ROUT_PANIC*(1-8/A.CFG.ALLY_ROUT_U);
  assert.ok(Math.abs(ai.info('A').morale-shaken)<.01,'regiment morale shaken: '+ai.info('A').morale.toFixed(3)+' vs '+shaken.toFixed(3));
  spawnRegiment(e,{id:'C',n:16,x:0,y:-8,frontage:8,side:'blue'});ai.setStance('C','hold');step(.3);
  e.rout('C','test');step(.3);
  assert.ok(ai.info('A').morale>=shaken-.005,'a second rout within the gap does not shake it again: '+ai.info('A').morale.toFixed(3));
  e.shakeMorale('A',ai.info('A').morale-.2);   // the regiment at 0.20: wavering
  step(.5);
  assert.equal(ai.info('A').moraleState,'wavering');
  ai.setStance('A','aggressive');const x0=cx(a);step(6);
  assert.ok(Math.abs(cx(a)-x0)<.8&&!a.charging,'a wavering regiment stays put');
  e.shakeMorale('A',ai.info('A').morale-.05);step(.6);
  assert.ok(a.routed,'routed on regiment morale');
  assert.equal(ai.info('A').moraleState,'rout');
  assert.ok(a.members.every(m=>!m.routing&&m.stats.brain===150),'the men keep no morale of their own');
});

test('manual move: the stance waits until the regiment arrives',()=>{
  const {e,ai,step}=setup();
  const a=spawnRegiment(e,{id:'A',n:16,x:0,y:0,frontage:8,side:'blue'});
  spawnRegiment(e,{id:'E',n:16,x:20,y:0,heading:Math.PI,frontage:8,side:'red'});
  ai.setStance('A','aggressive');ai.setStance('E','hold');
  ai.manualMove(['A']);e.orderMove('A',{x:0,y:-14});
  step(9);   // ~5 s to wheel round to face south, then marching
  assert.equal(a.charging,null,'no charge during the manual move');
  assert.ok(cy(a)<-1,'moving towards the ordered point');
  step(40,()=>a.charging==='E'||a.engagedCount>0);
  assert.ok(a.charging==='E'||a.engagedCount>0,'after arriving the stance resumes');
});

test('Army AI: attack doctrine sends the line, keeps cavalry back until contact; defend holds',()=>{
  const {e,ai,step}=setup();
  spawnRegiment(e,{id:'I',n:16,x:0,y:0,frontage:8,side:'blue'});
  spawnRegiment(e,{id:'C',n:8,x:-4,y:-14,frontage:4,unitClass:'cavalry',side:'blue'});
  spawnRegiment(e,{id:'R',n:16,x:30,y:0,heading:Math.PI,frontage:8,side:'red'});
  ai.setDoctrine('blue','attack');ai.setDoctrine('red','defend');
  step(.2);
  assert.equal(ai.info('I').stance,'aggressive');
  assert.equal(ai.info('C').stance,'defensive','cavalry waits');
  assert.equal(ai.info('R').stance,'defensive');
  step(60,()=>e.get('R').engagedCount>0);
  step(2.5);
  assert.equal(ai.info('C').stance,'aggressive','cavalry released once the lines touch');
  ai.setStance('I','hold');step(4.5);
  assert.equal(ai.info('I').stance,'hold','a stance the player sets survives the Army AI refresh');
  ai.setDoctrine('blue',null);
  assert.deepEqual(ai.doctrine(),{red:'defend'});
});

test('cost: 28 regiments thinking for 30 s stay well under 1 ms per tick of AI',()=>{
  const {e,ai}=setup();
  for(let k=0;k<14;k++){
    const cls=k<9?'infantry':k<13?'archer':'cavalry';
    spawnRegiment(e,{id:'B'+k,n:15,x:-10,y:(k-7)*5,frontage:5,side:'blue',unitClass:cls});
    spawnRegiment(e,{id:'R'+k,n:15,x:10,y:(k-7)*5,heading:Math.PI,frontage:5,side:'red',unitClass:cls});
  }
  ai.setDoctrine('blue','attack');ai.setDoctrine('red','defend');
  const rules=contactRules(e);let aiMs=0;
  for(let t=0;t<600;t++){e.tick(.05);if(t%2)rules();const t0=performance.now();ai.tick(.05);aiMs+=performance.now()-t0}
  const per=aiMs/600;console.log('  AI ms/tick',per.toFixed(3),'route requests',e.stats.routeRequests);
  assert.ok(per<1,'AI '+per.toFixed(3)+' ms/tick');
});

test('fog of war: a regiment ignores enemies beyond its sight; with an objective it searches, then attacks what it sees',()=>{
  const {e,ai,step}=setup();
  const a=spawnRegiment(e,{id:'A',n:16,x:0,y:0,frontage:8,side:'blue'});
  const far=spawnRegiment(e,{id:'FAR',n:16,x:A.CFG.SIGHT_U+15,y:0,heading:Math.PI,frontage:8,side:'red'});
  ai.setStance('A','aggressive');ai.setStance('FAR','hold');
  const x0=cx(a);step(5);
  assert.ok(Math.abs(cx(a)-x0)<.6,'nothing in sight, no objective: stays');
  assert.equal(ai.info('A').targetId,null);
  ai.setObjective('blue',{x:cx(far),y:0});
  let searched=false;
  step(60,()=>{if(ai.info('A').phase==='search')searched=true;return a.charging==='FAR'||a.engagedCount>0});
  assert.ok(searched,'marched on the objective');
  assert.ok(a.charging==='FAR'||a.engagedCount>0,'attacked once in sight');
  assert.ok(ai.sees(a,far));
});

done();
