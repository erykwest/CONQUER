'use strict';
// Formation Engine M3 — formation in combat + commands (T11, T13–T16, drag, line deploy,
// preview, multi-regiment orders). The real melee/morale rules live in
// settlement-combat-rules.js; here a tiny deterministic stand-in sets `engaged` on contact,
// so the formation behaviour is tested without the browser game.
const {F,makeWorld,spawnRegiment,run,settled,harness,assert,near}=require('./combat-formation-fixture.cjs');
const {test,done}=harness('combat-formation-combat');

// rules stand-in: men of opposite sides within 0.75 U are engaged (reset every call, like
// ConquerCombatRules.update at 10 Hz)
function contactRules(e,{damage=0,seed=9}={}){
  const rng=F.makeRng(seed);let k=0;
  return()=>{
    if(++k%2)return;
    const all=[];for(const r of e.regiments)for(const m of r.members)if(!m.defeated){m.engaged=false;all.push([r,m])}
    for(let a=0;a<all.length;a++)for(let b=a+1;b<all.length;b++){
      const [ra,ma]=all[a],[rb,mb]=all[b];if(ra.side===rb.side||ma.routing||mb.routing)continue;
      if(Math.hypot(ma.x-mb.x,ma.y-mb.y)<.75){ma.engaged=mb.engaged=true;
        if(damage&&rng()<damage){const v=rng()<.5?ma:mb;v.stats.hp-=4;if(v.stats.hp<=0)v.defeated=true}}
    }
  };
}

test('T11 front-rank losses: the man behind in the same file steps up, line stays full',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1});const r=spawnRegiment(e,{id:'a',n:40,frontage:10});
  const front=()=>r.members.filter((m,i)=>r.living(m)&&r.slotOf[i]>=0&&r.slots.rank[r.slotOf[i]]===0);
  // kill 4 men of the front rank (files 1, 3, 4, 8)
  const victims=[1,3,4,8].map(f=>r.members[r.memberAt[f]]);
  const behind=[1,3,4,8].map(f=>r.members[r.memberAt[10+f]]);
  const lat0=behind.map(m=>({x:m.x,y:m.y}));
  victims.forEach(m=>{m.defeated=true});
  const m=run(e,10,{until:settled(e,['a'])});
  assert.equal(e.state('a').alive,36);assert.equal(e.state('a').losses,4);
  assert.equal(front().length,10,'front rank still 10 wide');
  behind.forEach((mm,j)=>{
    assert.equal(r.slots.rank[r.slotOf[r.members.indexOf(mm)]],0,'second-rank man of the same file is now in front');
    near(mm.y,lat0[j].y,.05,'he stepped straight forward along his file');
  });
  assert.equal(e.state('a').ranks,4);assert.ok(m.metrics.slotErrorMean<.12);assert.equal(m.maxOverlaps,0);
  // heavy losses: the front stays complete as long as there are men behind
  r.members.filter((mm,i)=>r.living(mm)&&r.slots.rank[r.slotOf[i]]===0).slice(0,7).forEach(mm=>{mm.defeated=true});
  run(e,10,{until:settled(e,['a'])});
  assert.equal(front().length,10,'still 10 wide with 29 men');
});
test('T13 infantry and cavalry ordered together: relative positions kept, arrive together',()=>{
  const e=F.createEngine({world:makeWorld(),seed:3});
  spawnRegiment(e,{id:'inf',n:40,frontage:10,x:0,y:0});
  spawnRegiment(e,{id:'cav',n:12,frontage:6,x:0,y:9,unitClass:'cavalry'});
  const off0={x:e.state('cav').x-e.state('inf').x,y:e.state('cav').y-e.state('inf').y};
  e.orderGroup(['inf','cav'],{x:20,y:4},{heading:0});
  const arrived={};
  const m=run(e,90,{until:settled(e,['inf','cav']),onTick:t=>{for(const id of ['inf','cav'])if(arrived[id]==null&&e.state(id).state==='idle')arrived[id]=t*.05}});
  const off1={x:e.state('cav').x-e.state('inf').x,y:e.state('cav').y-e.state('inf').y};
  near(off1.x,off0.x,.05,'relative x');near(off1.y,off0.y,.05,'relative y');
  assert.ok(Math.abs(arrived.inf-arrived.cav)<2.5,'arrive together: '+JSON.stringify(arrived));
  assert.equal(m.maxOverlaps,0);assert.ok(m.metrics.slotErrorMean<.12);
  // rotated group order: the layout turns with the group
  e.orderGroup(['inf','cav'],{x:20,y:20},{heading:Math.PI/2});
  run(e,120,{until:settled(e,['inf','cav'])});
  const off2={x:e.state('cav').x-e.state('inf').x,y:e.state('cav').y-e.state('inf').y};
  near(off2.x,-off0.y,.1,'layout rotated x');near(off2.y,off0.x,.1,'layout rotated y');
});
test('T14 charge and engage: runs in, front men engage individually, rear ranks keep slots',()=>{
  const e=F.createEngine({world:makeWorld(),seed:3});
  const a=spawnRegiment(e,{id:'a',n:30,frontage:10,x:0,y:0});
  spawnRegiment(e,{id:'foe',n:30,frontage:10,x:14,y:0,heading:Math.PI,side:'enemy'});
  const rules=contactRules(e);
  const res=e.orderCharge('a','foe');assert.ok(res.ok);
  let maxV=0,contactAt=-1;
  const m=run(e,30,{onTick:t=>{rules();maxV=Math.max(maxV,e.state('a').speed);if(contactAt<0&&e.state('a').state==='engaged')contactAt=t*.05}});
  assert.ok(maxV>F.CLASSES.infantry.walk*1.2,'charges at a run: '+maxV);
  assert.ok(contactAt>0&&contactAt<16,'contact made: '+contactAt);
  const engaged=a.members.filter(mm=>mm.engaged).length;
  assert.ok(engaged>=8,'front rank engaged individually: '+engaged);
  // men stay leashed to the formation, rear ranks are not drawn into a scrum
  const p={x:0,y:0};
  for(let i=0;i<a.members.length;i++){
    const mm=a.members[i];a.slotWorld(a.slotOf[i],p);const d=Math.hypot(mm.x-p.x,mm.y-p.y);
    assert.ok(d<=a.leash+a.engageR+.3,'leash '+d);
    if(a.slots.rank[a.slotOf[i]]>=2)assert.ok(d<.6,'rear ranks hold: '+d);
  }
  assert.equal(e.state('a').state,'engaged');
});
test('T15 orderly retreat: backs off facing the enemy, breaks contact, stays formed, no rout',()=>{
  const e=F.createEngine({world:makeWorld(),seed:3});
  const a=spawnRegiment(e,{id:'a',n:30,frontage:10,x:0,y:0});
  spawnRegiment(e,{id:'foe',n:30,frontage:10,x:14,y:0,heading:Math.PI,side:'enemy'});
  const rules=contactRules(e);
  e.orderCharge('a','foe');run(e,30,{onTick:rules});
  assert.equal(e.state('a').state,'engaged');
  const h0=e.state('a').heading;
  // a fresh regiment (fatigue, D-FATIGUE-261222: after 30 s of melee it would be too spent to retreat;
  // qa/combat-formation-fatigue-regression.cjs covers that)
  e.get('a').energy=F.FATIGUE.MAX;
  e.orderRetreat('a',{x:e.state('a').x-10,y:e.state('a').y});
  let maxTurn=0;
  const m=run(e,60,{until:settled(e,['a']),onTick:()=>{rules();maxTurn=Math.max(maxTurn,Math.abs(F.angDiff(h0,e.state('a').heading)))}});
  assert.ok(maxTurn<.05,'keeps facing the enemy: '+maxTurn);
  assert.equal(e.state('a').routed,false);
  const foes=e.get('foe').members;
  const closest=Math.min(...a.members.map(mm=>Math.min(...foes.map(f=>Math.hypot(f.x-mm.x,f.y-mm.y)))));
  assert.ok(closest>5,'contact broken: '+closest);
  assert.ok(a.members.every(mm=>!mm.engaged));
  assert.ok(m.metrics.slotErrorMean<.12,'formed: '+m.metrics.slotErrorMean);
  assert.equal(e.state('a').state,'idle');
});
test('T16 rout and rally: one regiment morale, flight, rally and rejoining',()=>{
  const world=makeWorld();
  world.rallyDelay=6;world.rallyDistance=16;
  const e=F.createEngine({world,seed:3});
  const a=spawnRegiment(e,{id:'a',n:30,frontage:10,x:0,y:0});
  spawnRegiment(e,{id:'foe',n:20,frontage:10,x:6,y:0,heading:Math.PI,side:'enemy'});
  // the regiment's morale breaks (decision 16/12/2026: one morale per regiment)
  e.shakeMorale('a',.95);
  let routedAt=-1,ralliedAt=-1,maxDist=0;
  run(e,40,{onTick:t=>{
    const st=e.state('a');
    if(routedAt<0&&st.routed)routedAt=t;
    if(routedAt>=0&&ralliedAt<0&&!st.routed)ralliedAt=t;
    const live=a.members.filter(mm=>!mm.defeated),mx=live.reduce((v,mm)=>v+mm.x,0)/live.length,my=live.reduce((v,mm)=>v+mm.y,0)/live.length;
    maxDist=Math.max(maxDist,Math.hypot(mx-e.get('foe').centreX(),my-e.get('foe').centreY()));
  },until:()=>ralliedAt>=0});
  assert.ok(routedAt>=0,'regiment routed when its morale broke');
  assert.ok(ralliedAt>routedAt,'rallied');
  assert.ok(maxDist>=16,'fled away from the enemy before rallying: '+maxDist);
  assert.ok(a.members.every(m=>!m.routing&&m.stats.brain===150),'the men never routed alone; their stats are untouched');
  near(e.state('a').morale,F.MORALE.RALLY,.02,'rallied at the rally morale');
  near(Math.abs(e.state('a').heading),0,.6,'re-formed facing the enemy');
  // rejoin: reform and march back to the line
  e.orderMove('a',{x:-4,y:0},{heading:0});
  const m=run(e,90,{until:settled(e,['a'])});
  near(e.state('a').x,-4,.05);assert.ok(m.metrics.slotErrorMean<.12);assert.equal(m.maxOverlaps,0);
});
test('commands: drag the front, deploy several regiments along a drawn line, preview',()=>{
  const e=F.createEngine({world:makeWorld({boxes:[{x0:30,y0:30,x1:32,y1:32}]}),seed:1});
  spawnRegiment(e,{id:'a',n:24,frontage:6});
  // drag left->right along y=10 (east): the regiment faces north (heading -90°)
  const f=e.frontFromDrag('a',{x:0,y:10},{x:4.2,y:10});
  assert.equal(f.frontage,8);near(f.heading,-Math.PI/2,1e-9);near(f.x,2.1,1e-9);
  e.orderDrag('a',{x:0,y:10},{x:4.2,y:10});
  run(e,80,{until:settled(e,['a'])});
  const s=e.state('a');assert.equal(s.frontage,8);near(s.heading,-Math.PI/2,1e-6);near(s.x,2.1,.05);near(s.y,10,.05);
  // line deployment of three regiments left to right
  spawnRegiment(e,{id:'b',n:24,frontage:6,x:0,y:-8});spawnRegiment(e,{id:'c',n:24,frontage:6,x:0,y:-16});
  const out=e.deployAlongLine(['a','b','c'],[{x:-10,y:-20},{x:14,y:-20}]);
  assert.equal(out.length,3);assert.ok(out.every(o=>o.ok));
  const m=run(e,150,{until:settled(e,['a','b','c'])});
  const xs=['a','b','c'].map(id=>e.state(id).x);
  assert.ok(xs[0]<xs[1]&&xs[1]<xs[2],'in drawn order: '+xs);
  for(const id of ['a','b','c']){near(e.state(id).y,-20,.05);near(e.state(id).heading,-Math.PI/2,1e-6)}
  assert.equal(m.maxOverlaps,0,'no overlap between neighbours');
  // preview: slots + footprint, blocked slots reported
  const pv=e.preview('a',{x:31,y:31},{heading:0});
  assert.equal(pv.slots.length,24);assert.equal(pv.corners.length,4);assert.ok(pv.blockedSlots>0);
  assert.equal(e.preview('a',{x:0,y:40},{heading:0}).blockedSlots,0);
});
test('stop and new orders while engaged: no teleport, state machine consistent',()=>{
  const e=F.createEngine({world:makeWorld(),seed:3});
  spawnRegiment(e,{id:'a',n:20,frontage:10,x:0,y:0});
  spawnRegiment(e,{id:'foe',n:20,frontage:10,x:10,y:0,heading:Math.PI,side:'enemy'});
  const rules=contactRules(e);
  e.orderCharge('a','foe');run(e,4,{onTick:rules});
  assert.equal(e.state('a').state,'charging');
  e.orderStop('a');
  const m=run(e,3,{onTick:rules});
  assert.ok(m.maxStepRatio<=1.01);assert.notEqual(e.state('a').state,'charging');
});
done();
