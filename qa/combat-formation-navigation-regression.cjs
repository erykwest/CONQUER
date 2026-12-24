'use strict';
// Formation Engine M2 — dynamic navigation (T06–T10, T18, T19).
// Whole-footprint passability, frontage squeeze (block -> column -> block), traffic between
// regiments, unreachable goals, deadlock prevention. Node only, deterministic, no GPU.
const {F,makeWorld,spawnRegiment,run,settled,harness,assert,near}=require('./combat-formation-fixture.cjs');
const {test,done}=harness('combat-formation-navigation');

// a wall at x=10..11 with a gap of `gap` U centred on y=0
const gateWorld=(gap=2)=>makeWorld({boxes:[{x0:10,y0:-40,x1:11,y1:-gap/2},{x0:10,y0:gap/2,x1:11,y1:40}]});
const insideWall=(world,r)=>r.members.filter(m=>world.blocked(m.x,m.y,.01)).length;
function passage(e,world,id,{until=90,min=Infinity}={}){
  let minFront=Infinity,inWall=0;const r=e.get(id);
  const out=run(e,until,{until:settled(e,[id]),onTick:()=>{minFront=Math.min(minFront,e.state(id).frontage);inWall=Math.max(inWall,insideWall(world,r))}});
  return{...out,minFront,inWall};
}

test('T06 narrow gate: frontage squeezes to fit, every man passes, nobody in the wall',()=>{
  const world=gateWorld(2),e=F.createEngine({world,seed:2});
  spawnRegiment(e,{id:'a',n:40,frontage:10,x:2,y:0});
  const res=e.orderMove('a',{x:24,y:0});assert.ok(res.ok);
  const m=passage(e,world,'a');
  assert.ok(m.minFront<=3,'squeezed into a column: '+m.minFront);
  assert.equal(m.inWall,0,'whole footprint respected');
  assert.ok(e.get('a').members.every(mm=>mm.x>11.2),'all through the gate');
  assert.equal(m.maxStuck,0,'stuck');assert.deepEqual(m.metrics.deadlocked,[]);
  assert.ok(m.maxStepRatio<=1.01,'no teleport');
  assert.ok(world.routeCalls()<=2,'one shared route per regiment order (wide, then narrow): '+world.routeCalls());
});
test('T07 bridge: a 2.6 U deck over water, the column stays on the deck',()=>{
  const world=makeWorld({boxes:[{x0:8,y0:-40,x1:18,y1:-1.3},{x0:8,y0:1.3,x1:18,y1:40}]});
  const e=F.createEngine({world,seed:2});
  spawnRegiment(e,{id:'a',n:36,frontage:9,x:3,y:0});
  e.orderMove('a',{x:28,y:0});
  const m=passage(e,world,'a');
  assert.equal(m.inWall,0,'nobody in the water');
  assert.ok(m.minFront<=4,'narrowed for the deck: '+m.minFront);
  assert.ok(e.get('a').members.every(mm=>mm.x>18.2),'all across');
  assert.equal(m.maxStuck,0);assert.deepEqual(m.metrics.deadlocked,[]);
});
test('T08 obstacle: one shared path around a block, formation re-forms behind it',()=>{
  const world=makeWorld({boxes:[{x0:8,y0:-2.5,x1:12,y1:2.5}]});
  const e=F.createEngine({world,seed:2});
  spawnRegiment(e,{id:'a',n:30,frontage:6,x:0,y:0});
  e.orderMove('a',{x:22,y:0});
  const m=passage(e,world,'a');
  assert.ok(e.get('a').pathLen===0&&e.state('a').state==='idle','arrived');
  near(e.state('a').x,22,.05);near(e.state('a').y,0,.05);
  assert.equal(m.inWall,0);assert.equal(m.maxStuck,0);assert.ok(m.metrics.slotErrorMean<.12);
  assert.equal(world.routeCalls(),1,'single route request for the whole regiment');
});
test('T09 recomposition after a narrow passage: original frontage restored once clear',()=>{
  const world=gateWorld(2.2),e=F.createEngine({world,seed:2});
  spawnRegiment(e,{id:'a',n:40,frontage:10,x:2,y:0});
  e.orderMove('a',{x:26,y:0});
  let lastSqueeze=-1,cleared=-1,formed=-1;const r=e.get('a');
  const m=run(e,90,{until:settled(e,['a']),onTick:k=>{
    if(e.state('a').squeeze)lastSqueeze=k;
    if(cleared<0&&r.members.every(mm=>mm.x>11.2))cleared=k;
    if(cleared>=0&&formed<0&&e.state('a').squeeze===0&&e.state('a').lag<.35)formed=k;
  }});
  const s=e.state('a');
  assert.equal(s.frontage,10,'frontage back to 10');assert.equal(s.squeeze,0);
  assert.ok(lastSqueeze>0,'was squeezed');assert.ok(cleared>0&&formed>=cleared,'cleared then formed');
  const recompose=(formed-cleared)*.05;
  assert.ok(recompose<10,'recomposition time after the last man clears the gate '+recompose.toFixed(1)+' s');
  assert.ok(m.metrics.slotErrorMean<.12);assert.equal(m.maxStuck,0);
  console.log('  T09 recomposition time',recompose.toFixed(2),'s, frontage changes',s.frontageChanges);
});
test('T10 two regiments crossing paths: no deadlock, both arrive formed',()=>{
  const world=makeWorld(),e=F.createEngine({world,seed:4});
  spawnRegiment(e,{id:'a',n:30,frontage:6,x:0,y:0,heading:0});
  spawnRegiment(e,{id:'b',n:30,frontage:6,x:10,y:-10,heading:Math.PI/2});
  e.orderMove('a',{x:22,y:0});e.orderMove('b',{x:10,y:12});
  const m=run(e,120,{until:settled(e,['a','b'])});
  near(e.state('a').x,22,.05);near(e.state('b').y,12,.05);
  assert.deepEqual(m.metrics.deadlocked,[]);assert.equal(m.maxStuck,0);
  assert.ok(m.metrics.slotErrorMean<.12);
  assert.ok(m.maxOverlaps<=2,'regiments yield instead of interpenetrating: '+m.maxOverlaps);
  console.log('  T10 time',m.time.toFixed(1),'s, max transient overlaps',m.maxOverlaps);
});
test('T10b head-on on the same line: they slide past each other, no deadlock',()=>{
  const world=makeWorld(),e=F.createEngine({world,seed:4});
  spawnRegiment(e,{id:'a',n:24,frontage:6,x:0,y:0,heading:0});
  spawnRegiment(e,{id:'b',n:24,frontage:6,x:20,y:0,heading:Math.PI});
  e.orderMove('a',{x:20,y:0});e.orderMove('b',{x:0,y:0});
  const m=run(e,240,{until:settled(e,['a','b'])});
  assert.equal(e.state('a').state,'idle');assert.equal(e.state('b').state,'idle');
  near(e.state('a').x,20,.05);near(e.state('b').x,0,.05);
  assert.deepEqual(m.metrics.deadlocked,[]);assert.equal(m.maxStuck,0);assert.ok(m.metrics.slotErrorMean<.12);
  console.log('  T10b time',m.time.toFixed(1),'s, overlaps',m.maxOverlaps,'breaks',e.state('a').deadlockBreaks+'/'+e.state('b').deadlockBreaks);
});
test('T18 unreachable destination: partial route, stops at the nearest point, no retry storm',()=>{
  // target inside a closed pen
  const world=makeWorld({boxes:[{x0:14,y0:-4,x1:22,y1:-3},{x0:14,y0:3,x1:22,y1:4},{x0:14,y0:-4,x1:15,y1:4},{x0:21,y0:-4,x1:22,y1:4}]});
  const e=F.createEngine({world,seed:2});
  spawnRegiment(e,{id:'a',n:20,frontage:5,x:0,y:0});
  const res=e.orderMove('a',{x:18,y:0});
  assert.ok(res.ok&&res.partial,'partial route accepted');
  const m=run(e,60,{until:settled(e,['a'])});
  const s=e.state('a');
  assert.ok(s.unreachable,'flagged unreachable');assert.equal(s.state,'idle');
  assert.ok(!(s.x>14&&s.x<22&&s.y>-4&&s.y<4),'stopped outside the pen: '+s.x+','+s.y);
  assert.ok(Math.hypot(s.x-18,s.y)<5,'as close as the walls allow');
  assert.ok(world.routeCalls()<=2,'no repeated route requests: '+world.routeCalls());
  assert.equal(m.maxStuck,0);assert.deepEqual(m.metrics.deadlocked,[]);
  // a goal with no route at all (adapter returns null) is refused and nobody moves
  const e2=F.createEngine({world:{route:()=>null}});
  const reg=spawnRegiment(e2,{id:'b',n:6,frontage:3,x:1,y:0});
  const before=reg.members.map(mm=>mm.x+','+mm.y).join(';');
  const r2=e2.orderMove('b',{x:10,y:0});assert.equal(r2.ok,false);assert.equal(r2.reason,'unreachable');
  run(e2,5);assert.equal(reg.members.map(mm=>mm.x+','+mm.y).join(';'),before,'no movement');
  assert.equal(e2.state('b').state,'idle');
});
test('T19 three regiments through one gap: no deadlock, all through, queue in order',()=>{
  const world=gateWorld(2.4),e=F.createEngine({world,seed:5});
  spawnRegiment(e,{id:'a',n:24,frontage:6,x:3,y:-6});
  spawnRegiment(e,{id:'b',n:24,frontage:6,x:3,y:0});
  spawnRegiment(e,{id:'c',n:24,frontage:6,x:3,y:6});
  e.orderMove('a',{x:24,y:-6});e.orderMove('b',{x:24,y:0});e.orderMove('c',{x:24,y:6});
  let inWall=0;
  const m=run(e,240,{until:settled(e,['a','b','c']),onTick:()=>{for(const id of ['a','b','c'])inWall=Math.max(inWall,insideWall(world,e.get(id)))}});
  for(const id of ['a','b','c']){assert.equal(e.state(id).state,'idle',id);assert.ok(e.get(id).members.every(mm=>mm.x>11.2),id+' through')}
  assert.equal(inWall,0);assert.deepEqual(m.metrics.deadlocked,[]);assert.equal(m.maxStuck,0);
  assert.ok(m.metrics.slotErrorMean<.12);
  console.log('  T19 time',m.time.toFixed(1),'s, deadlock breaks',['a','b','c'].map(id=>e.state(id).deadlockBreaks).join('/'));
});
done();
