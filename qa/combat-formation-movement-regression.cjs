'use strict';
// Formation Engine M1 — formation core + movement (T01–T05, T12, T17) and core invariants.
// Node only, deterministic, no GPU. Metrics: slot error, overlaps, per-tick displacement
// (no teleport), heading continuity, stuck soldiers.
const {F,makeWorld,spawnRegiment,run,settled,harness,assert,near}=require('./combat-formation-fixture.cjs');
const {test,done}=harness('combat-formation-movement');
const DT=.05;
const engineWith=(world=makeWorld(),seed=7)=>F.createEngine({world,seed});
const crossings=r=>{
  // count pairs of members whose straight paths to their slots cross
  const segs=[];const p={x:0,y:0};
  for(let i=0;i<r.members.length;i++){const k=r.slotOf[i];if(k<0)continue;r.slotWorld(k,p);segs.push([r.members[i].x,r.members[i].y,p.x,p.y])}
  const ccw=(ax,ay,bx,by,cx,cy)=>(cy-ay)*(bx-ax)-(by-ay)*(cx-ax);
  let n=0;
  for(let a=0;a<segs.length;a++)for(let b=a+1;b<segs.length;b++){
    const [x1,y1,x2,y2]=segs[a],[x3,y3,x4,y4]=segs[b];
    const d1=ccw(x3,y3,x4,y4,x1,y1),d2=ccw(x3,y3,x4,y4,x2,y2),d3=ccw(x1,y1,x2,y2,x3,y3),d4=ccw(x1,y1,x2,y2,x4,y4);
    if(((d1>1e-9&&d2<-1e-9)||(d1<-1e-9&&d2>1e-9))&&((d3>1e-9&&d4<-1e-9)||(d3<-1e-9&&d4>1e-9)))n++;
  }
  return n;
};

test('slot frame: heading 0 faces east, right flank is south, ranks behind are west',()=>{
  const e=engineWith();const r=spawnRegiment(e,{id:'f',n:6,frontage:3,heading:0});
  const p={x:0,y:0};
  // slot 2 = front rank, rightmost (lat +.6)
  r.slotWorld(2,p);near(p.x,0,1e-9,'front x');near(p.y,.6,1e-9,'right flank y');
  r.slotWorld(4,p);near(p.x,-.7,1e-9,'second rank x');
  r.h=Math.PI/2;r.slotWorld(2,p);near(p.x,-.6,1e-9,'facing south, right flank is west');
});
test('slot generators: every type yields n distinct slots, rank-major ordered',()=>{
  for(const type of F.TYPES)for(const n of [1,5,12,40,97]){
    const t=F.slotTable(n);F.buildSlots(type,n,0,.6,.7,t);
    const keys=new Set();for(let k=0;k<n;k++){keys.add(t.lat[k].toFixed(4)+','+t.back[k].toFixed(4));if(k)assert.ok(t.back[k]>t.back[k-1]-1e-9,type+' rank order')}
    assert.equal(keys.size,n,`${type} n=${n} distinct slots`);
  }
  const w=F.slotTable(9);F.buildSlots('wedge',9,0,.6,.7,w);assert.deepEqual([...w.rank],[0,1,1,1,2,2,2,2,2]);
  const c=F.slotTable(40);F.buildSlots('column',40,0,.6,.7,c);assert.equal(c.frontage,4);
  const l=F.slotTable(40);F.buildSlots('line',40,0,.6,.7,l);assert.equal(l.ranks,2);
  const b=F.slotTable(23);F.buildSlots('block',23,6,.6,.7,b);near(b.lat[18]+b.lat[22],0,1e-9,'last incomplete rank is centred');
});
test('hungarian assignment equals brute force on small instances',()=>{
  const rng=F.makeRng(3);
  for(let trial=0;trial<30;trial++){
    const n=5,cost=new Float64Array(n*n);for(let i=0;i<n*n;i++)cost[i]=Math.floor(rng()*100);
    const res=F.hungarian(n,cost,new Int32Array(n));let got=0;for(let i=0;i<n;i++)got+=cost[i*n+res[i]];
    let best=Infinity;const perm=[0,1,2,3,4];
    const rec=k=>{if(k===n){let s=0;for(let i=0;i<n;i++)s+=cost[i*n+perm[i]];best=Math.min(best,s);return}for(let i=k;i<n;i++){[perm[k],perm[i]]=[perm[i],perm[k]];rec(k+1);[perm[k],perm[i]]=[perm[i],perm[k]]}};rec(0);
    assert.equal(got,best);
  }
});
test('determinism: same state + orders + seed => identical positions',()=>{
  const sim=()=>{const e=engineWith(makeWorld({boxes:[{x0:6,y0:-1,x1:8,y1:6}]}));spawnRegiment(e,{id:'a',n:30});e.orderMove('a',{x:16,y:4},{heading:Math.PI/2});run(e,25);
    return e.get('a').members.map(m=>m.x.toFixed(9)+','+m.y.toFixed(9)).join(';')};
  assert.equal(sim(),sim());
});
test('T01 straight march: arrives formed, no teleport, no overlaps, nobody stuck',()=>{
  const e=engineWith();spawnRegiment(e,{id:'a',n:40,frontage:8});
  let worst=0;
  const out=run(e,40,{until:settled(e,['a']),onTick:t=>{if(t>20&&t%5===0)worst=Math.max(worst,e.metrics('a').slotErrorMean)}});
  // anchor never moved because no order yet: now order
  e.orderMove('a',{x:15,y:0});
  const m=run(e,40,{until:settled(e,['a']),onTick:t=>{if(t%5===0)worst=Math.max(worst,e.metrics('a').slotErrorMean)}});
  const s=e.state('a');
  near(s.x,15,.05,'anchor x');near(s.y,0,.05,'anchor y');near(s.heading,0,1e-6,'heading kept');
  assert.ok(m.metrics.slotErrorMean<.12,'formed at the end: '+m.metrics.slotErrorMean);
  assert.ok(worst<.35,'stays in formation while marching: '+worst);
  assert.ok(m.maxStepRatio<=1.01,'no soldier faster than running pace: '+m.maxStepRatio);
  assert.equal(m.maxOverlaps,0,'overlaps');assert.equal(m.maxStuck,0,'stuck');
  assert.ok(m.time<15/.8+6,'reasonable march time '+m.time);
  assert.equal(out.metrics.overlaps,0);
});
test('T02 rotation 90° on the centre: smooth, centre fixed, outer man within walking pace',()=>{
  const e=engineWith();const r=spawnRegiment(e,{id:'a',n:40,frontage:10});
  const c0={x:r.centreX(),y:r.centreY()};
  e.orderFace('a',Math.PI/2);
  const m=run(e,30,{until:settled(e,['a'])});
  near(e.state('a').heading,Math.PI/2,1e-6,'final heading');
  near(r.centreX(),c0.x,1e-6,'centre x');near(r.centreY(),c0.y,1e-6,'centre y');
  assert.ok(m.maxHeadingStep<.06,'no instant rotation: '+m.maxHeadingStep);
  assert.ok(m.maxStepRatio<=1.01,'outer files within pace: '+m.maxStepRatio);
  assert.equal(m.maxOverlaps,0);assert.ok(m.metrics.slotErrorMean<.12);
  assert.ok(m.time>2,'a 6 m wide block cannot pivot in under 2 s: '+m.time);
});
test('T03 rotation 180°: about-face, every man turns where he stands',()=>{
  const e=engineWith();const r=spawnRegiment(e,{id:'a',n:40,frontage:10});
  const start=r.members.map(m=>({x:m.x,y:m.y}));
  e.orderFace('a',Math.PI);
  const m=run(e,4);
  near(Math.abs(e.state('a').heading),Math.PI,1e-6,'heading reversed');
  const moved=Math.max(...r.members.map((mm,i)=>Math.hypot(mm.x-start[i].x,mm.y-start[i].y)));
  assert.ok(moved<.05,'nobody relocates: '+moved);
  // the old rear rank is the new front rank
  const front=r.members.filter((mm,i)=>r.slots.rank[r.slotOf[i]]===0);
  assert.ok(front.every(mm=>mm.x<-1.3),'old rear rank leads');
  assert.ok(front.every(mm=>Math.abs(F.angDiff(mm.facing,Math.PI))<.05),'men face the new front');
  assert.equal(m.maxOverlaps,0);
});
test('T04 wheel on the right flank: outer flank walks farther, pivot holds, no overlap',()=>{
  const e=engineWith();const r=spawnRegiment(e,{id:'a',n:30,frontage:10});
  // front rank: slot 0 = left (north) flank, slot 9 = right (south) flank
  const outer=r.members[r.memberAt[0]],inner=r.members[r.memberAt[9]];
  const p0={x:inner.x,y:inner.y};let dOuter=0,dInner=0,lo={x:outer.x,y:outer.y},li={x:inner.x,y:inner.y};
  e.orderWheel('a',Math.PI/2,'right');
  const m=run(e,40,{until:settled(e,['a']),onTick:()=>{dOuter+=Math.hypot(outer.x-lo.x,outer.y-lo.y);dInner+=Math.hypot(inner.x-li.x,inner.y-li.y);lo={x:outer.x,y:outer.y};li={x:inner.x,y:inner.y}}});
  near(e.state('a').heading,Math.PI/2,1e-6,'wheeled 90°');
  assert.ok(dOuter>4*Math.max(dInner,.05),`outer ${dOuter.toFixed(2)} vs inner ${dInner.toFixed(2)}`);
  near(dOuter,Math.PI/2*5.4,1.2,'outer flank covers a quarter circle of radius = frontage');
  assert.ok(Math.hypot(inner.x-p0.x,inner.y-p0.y)<.25,'pivot man stays put');
  assert.ok(m.maxHeadingStep<.03,'gradual wheel: '+m.maxHeadingStep);
  assert.ok(m.maxStepRatio<=1.01);assert.equal(m.maxOverlaps,0);assert.ok(m.metrics.slotErrorMean<.12);
});
test('T05 curve: heading follows the bend gradually, formation holds, outer flank within pace',()=>{
  // route adapter returns a quarter arc of radius 12 (a road bend)
  const arc=[];for(let k=0;k<=12;k++){const a=-Math.PI/2+k/12*Math.PI/2;arc.push({x:12*Math.cos(a),y:12+12*Math.sin(a)})}
  const world={route:()=>arc.map(p=>({...p}))};
  const e=F.createEngine({world,seed:1});const r=spawnRegiment(e,{id:'a',n:32,frontage:8,x:0,y:0});
  e.orderMove('a',arc[arc.length-1]);
  let worst=0;
  const m=run(e,60,{until:settled(e,['a']),onTick:t=>{if(t%5===0)worst=Math.max(worst,e.metrics('a').slotErrorMean)}});
  near(e.state('a').x,12,.05);near(e.state('a').y,12,.05);
  near(e.state('a').heading,Math.PI/2,.2,'faces along the road at the end');
  assert.ok(worst<.45,'formation holds on the bend: '+worst);
  assert.ok(m.maxHeadingStep<.03);assert.ok(m.maxStepRatio<=1.01);assert.equal(m.maxOverlaps,0);
});
test('T12 frontage change: 10 -> 5 -> 12 without crossing paths, reforms in place',()=>{
  const e=engineWith();const r=spawnRegiment(e,{id:'a',n:40,frontage:10});
  e.setFrontage('a',5);
  assert.equal(crossings(r),0,'n<=48 uses the optimal assignment');
  let m=run(e,30,{until:settled(e,['a'])});
  assert.equal(e.state('a').frontage,5);assert.equal(e.state('a').ranks,8);
  assert.equal(m.maxOverlaps,0);assert.ok(m.maxStepRatio<=1.01);assert.ok(m.metrics.slotErrorMean<.12);
  e.setFrontage('a',12);assert.equal(crossings(r),0);
  m=run(e,30,{until:settled(e,['a'])});
  assert.equal(e.state('a').frontage,12);assert.equal(m.maxOverlaps,0);
  // large regiment: sorted rank/file matching (O(n log n)) keeps crossings rare
  const e2=engineWith();const big=spawnRegiment(e2,{id:'b',n:120,frontage:20});
  e2.setFrontage('b',10);const cr=crossings(big);
  assert.equal(cr,0,'sorted matching + 2-opt leaves no crossing');
  m=run(e2,40,{until:settled(e2,['b'])});assert.ok(m.metrics.slotErrorMean<.12);assert.equal(m.maxStuck,0);
});
test('T17 new order during a wheel: no heading jump, no teleport, new goal reached',()=>{
  const e=engineWith();spawnRegiment(e,{id:'a',n:30,frontage:10});
  e.orderWheel('a',Math.PI/2,'right');
  let m=run(e,2);
  assert.equal(e.state('a').state,'wheeling');
  e.orderMove('a',{x:-6,y:-10},{heading:-Math.PI/2});
  m=run(e,80,{until:settled(e,['a'])});
  near(e.state('a').x,-6,.05);near(e.state('a').y,-10,.05);near(e.state('a').heading,-Math.PI/2,1e-6);
  assert.ok(m.maxHeadingStep<.06,'continuous heading: '+m.maxHeadingStep);
  assert.ok(m.maxStepRatio<=1.01);assert.equal(m.maxOverlaps,0);assert.equal(m.maxStuck,0);
});
test('formation types: line/column/wedge/square/loose all march and reform',()=>{
  for(const type of ['line','column','wedge','square','loose']){
    const e=engineWith();spawnRegiment(e,{id:'a',n:24,formation:type});
    e.orderMove('a',{x:10,y:3},{heading:.3});
    const m=run(e,60,{until:settled(e,['a'])});
    assert.equal(e.state('a').state,'idle',type);assert.ok(m.metrics.slotErrorMean<.12,type+' '+m.metrics.slotErrorMean);
    assert.equal(m.maxOverlaps,0,type);
  }
});
test('set formation block -> wedge keeps the centre and reassigns without crossings',()=>{
  const e=engineWith();const r=spawnRegiment(e,{id:'a',n:25,frontage:5});
  const cx=r.centreX();e.setFormation('a','wedge');
  near(r.centreX(),cx,1e-9);assert.equal(crossings(r),0);
  const m=run(e,30,{until:settled(e,['a'])});assert.ok(m.metrics.slotErrorMean<.12);assert.equal(m.maxOverlaps,0);
});
// D-SIEGE-MOAT-261224: slow ground (a moat) holds back each man in it, and the regiment keeps together.
test('slow ground: every man wades it, the regiment waits for its rear ranks and arrives formed',()=>{
  const cross=(k,unitClass='infantry')=>{
    const speedAt=k<1?x=>x>5&&x<6.5?k:1:null,e=engineWith(makeWorld({speedAt})),r=spawnRegiment(e,{id:'w'+k,n:24,frontage:6,unitClass});
    e.orderMove('w'+k,{x:14,y:0});let t=0,over=0,worst=0,spread=0;
    for(;t<120&&(r.ax<13.9||r.state!=='idle');t+=DT){
      const from=r.members.map(m=>({x:m.x,y:m.y}));e.tick(DT);
      r.members.forEach((m,i)=>{const p=from[i];if(p.x>5.1&&p.x<6.4&&m.x>5.1&&m.x<6.4){const v=Math.hypot(m.x-p.x,m.y-p.y)/DT;if(v>r.run*k+1e-6)over++}});
      if(r.ax>4&&r.ax<12)worst=Math.max(worst,e.metrics('w'+k).slotErrorMean);
    }
    return{t,over,worst,formed:e.metrics('w'+k).slotErrorMean};
  };
  const even=cross(1),dry=cross(.5),wet=cross(.25);
  assert.equal(dry.over+wet.over,0,'nobody crosses faster than the ground allows ('+dry.over+', '+wet.over+')');
  assert.ok(dry.t>even.t+3&&wet.t>dry.t+5,'even '+even.t.toFixed(1)+' s, half pace '+dry.t.toFixed(1)+', a quarter '+wet.t.toFixed(1));
  assert.ok(dry.worst<.6&&wet.worst<.6,'in ranks while wading: '+dry.worst.toFixed(2)+', '+wet.worst.toFixed(2));
  assert.ok(dry.formed<.15&&wet.formed<.15,'formed at the end');
  const horse=cross(1,'cavalry'),ford=cross(.5,'cavalry');assert.ok(ford.t>horse.t+1&&!ford.over,'riders too');
});
done();
