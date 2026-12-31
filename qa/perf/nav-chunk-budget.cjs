'use strict';
// Research-only simulated-frame scheduler. No browser/runtime hook.
const {runProbe}=require('./nav-chunk-real.cjs');
runProbe(String.raw`
const version=()=>run('navPerf.navInvalidations||0');
// Profile the existing lazy, synchronous urban fence index on cache misses.
sandbox.fenceEvents=[];
run('globalThis.qaOriginalFenceIndex=urbanFenceNavigationIndex;urbanFenceNavigationIndex=function(){const cold=urbanFenceNavCache?.revision!==urbanRevision,t=performance.now(),v=qaOriginalFenceIndex();if(cold)fenceEvents.push(performance.now()-t);return v}');
const keepUrban=process.env.NAV_CHUNK_KEEP_GATE_URBAN==='1';
const gateInvalidate=keepUrban?'invalidateNavigation(true,{urban:false})':'invalidateNavigation()';
const union=(a,b)=>a===null||b===null?null:new Set([...a,...b]);
class BudgetRouter{
 constructor(){this.generation=0;this.version=version();this.stable=null;this.ready=null;this.pending=false;this.dirty=null;this.job=null;this.canceled=0;this.publications=0}
 request(dirty=null){
  this.version=version();this.generation++;
  if(this.job){this.canceled++;this.job.graph.work=null;this.job=null}
  this.dirty=this.pending?union(this.dirty,dirty):dirty===null?null:new Set(dirty);
  this.pending=true;
  if(this.stable){this.stable.retired=true;this.stable.trees.clear()}
  this.ready=null;
 }
 guard(){if(version()!==this.version)this.request(null)}
 route(a,b){
  this.guard();
  if(!this.ready)return {kind:'fallback',reason:'pending'};
  const p=this.ready.route(a,b);
  return p?{kind:'nav-chunk',path:p,generation:this.generation}:{kind:'fallback',reason:'miss'};
 }
 step(budgetMs){
  assert.ok(budgetMs>0);
  const started=performance.now();this.guard();
  let units=0,atomicMax=0,phaseMax='',snapshotMs=0;
  const observe=(before,phase)=>{const d=performance.now()-before;if(d>atomicMax){atomicMax=d;phaseMax=phase}};
  if(!this.pending)return {ms:performance.now()-started,units,atomicMax,phaseMax,snapshotMs};
  if(!this.job){
   const before=performance.now();
   const graph=new Router(currentOracle(),this.stable,this.dirty,true);
   this.job={generation:this.generation,graph,lastYield:null};
   snapshotMs=performance.now()-before;observe(before,'snapshot');
  }
  while(true){
   // Reserve headroom for the next indivisible primitive (cost follows collision).
   // Permit one primitive per slice when the snapshot has not already exhausted it.
   const reserve=Math.min(budgetMs*.7,this.job.lastYield==='collision'?1.5:.65);
   const spent=performance.now()-started;
   if(spent>=budgetMs||(units>0&&spent>=budgetMs-reserve))break;
   const before=performance.now(),next=this.job.graph.work.next();units++;
   this.job.lastYield=next.value;observe(before,next.done?'publish':next.value);
   if(next.done){
    const job=this.job;this.job=null;job.graph.work=null;
    // Publication is atomic and only the active generation may publish.
    if(job.generation===this.generation&&version()===this.version){
     this.stable=job.graph;this.ready=job.graph;this.pending=false;this.dirty=null;this.publications++;
    }else this.request(null);
    break;
   }
  }
  return {ms:performance.now()-started,units,atomicMax,phaseMax,snapshotMs};
 }
}
const chunks=(x0,y0,x1,y1,pad)=>{const s=new Set();for(let x=Math.floor((x0-pad)/C);x<=Math.floor((x1+pad)/C);x++)for(let y=Math.floor((y0-pad)/C);y<=Math.floor((y1+pad)/C);y++)s.add(x+','+y);return s};
const outer=chunks(100,100,100,100,6),innerGate=chunks(100.5,112,100.5,112,6),wallDirty=chunks(97,105,103,105,2);
const wall={id:'qa-budget-wall',type:'wall',a:{x:97,y:105},b:{x:103,y:105},width:.6,level:1,tier:2,material:'stone',length:6,skin:'standard',variantVersion:2};
const a={x:100,y:96},b={x:100.5,y:117};
const pairs=[[a,b],[a,{x:100,y:103}],[{x:100,y:103},b],[{x:112,y:84},b],[{x:90,y:70},{x:100,y:95}],[{x:94,y:75},{x:116,y:111}]];
function fullCheck(manager,label){
 // Force the unoptimized urban reference after every publication: cached gate-only
 // mode must match fresh urban geometry, not simply share an old fence cache.
 run('invalidateUrbanGeometry()');
 const o=currentOracle(),reference=new Router(o),actual=manager.ready;
 assert.ok(actual&&!actual.retired,label+' no published graph');
 assert.equal(actual.keys.size,reference.keys.size,label+' anchors');
 for(const k of reference.keys)assert.ok(actual.keys.has(k),label+' missing anchor '+k);
 assert.equal(actual.pairs.size,reference.pairs.size,label+' pairs');
 for(const [k,v] of reference.pairs){const w=actual.pairs.get(k);assert.ok(w!==undefined&&(v===null)===(w===null)&&(v===null||Math.abs(v-w)<1e-8),label+' pair mismatch '+k)}
 let validCount=0;
 for(const [from,to] of pairs){
  const p=reference.route(from,to),q=manager.route(from,to);
  assert.equal(q.kind==='nav-chunk',!!p,label+' reachability');
  if(p){assert.ok(valid(o,q.path,from,to));assert.ok(Math.abs(costOf(o,p)-costOf(o,q.path))<1e-6);assert.equal(q.generation,manager.generation);validCount++}
 }
 return {checkedPairs:reference.pairs.size,validCount};
}
function drain(manager,budget,label){
 const times=[],atomic=[],phases={};let slices=0,snapshotMs=0,units=0;const fenceStart=sandbox.fenceEvents.length;
 while(manager.pending){
  assert.ok(++slices<20000,'job failed to finish');
  const ts=performance.now(),s=manager.step(budget);times.push(performance.now()-ts);atomic.push(s.atomicMax);
  if(s.phaseMax)phases[s.phaseMax]=Math.max(phases[s.phaseMax]||0,s.atomicMax);
  snapshotMs+=s.snapshotMs;units+=s.units;
  if(manager.pending){assert.equal(manager.ready,null,'partial graph published');assert.equal(manager.route(a,b).kind,'fallback','pending graph may not answer')}
 }
 const sorted=times.slice().sort((x,y)=>x-y),p95=sorted[Math.ceil(sorted.length*.95)-1];
 const result={label,budget,slices,workMs:round(times.reduce((x,y)=>x+y,0)),p95:round(p95),max:round(Math.max(...times)),overBudget:times.filter(x=>x>budget).length,over4:times.filter(x=>x>4).length,maxAtomic:round(Math.max(...atomic)),snapshotMs:round(snapshotMs),units,phases:Object.fromEntries(Object.entries(phases).map(([k,v])=>[k,round(v)])),generation:manager.generation,published:manager.publications,reused:manager.ready.reused,tested:manager.ready.tested,projected60HzSec:round(slices/60),fenceRebuilds:sandbox.fenceEvents.slice(fenceStart).map(round),keepUrban};
 console.log(JSON.stringify(result));return result;
}
const all=[];
for(const budget of (process.env.NAV_CHUNK_BUDGET? [Number(process.env.NAV_CHUNK_BUDGET)] : [2,4])){
 setup('ASSEDIO-open');
 const m=new BudgetRouter();m.request(null);
 assert.equal(m.route(a,b).kind,'fallback');
 all.push(drain(m,budget,'cold'));const initial=fullCheck(m,'initial');assert.equal(m.route(a,b).kind,'nav-chunk');
 const old=m.ready,publications=m.publications;
 run('State.structures.find(s=>s.id==="sgo").closed=true;'+gateInvalidate);m.request(outer);
 assert.equal(old.route(a,b),null);assert.equal(m.route(a,b).kind,'fallback');
 // Simulate cancellation during active work: second change on a different chunk
 // before the first graph is complete; must merge dirty regions relative to original stable graph.
 for(let i=0;i<5;i++){m.step(budget);assert.ok(m.pending,'repair completed too early for cancellation fixture')}
 run('State.structures.find(s=>s.id==="sgi").closed=true;'+gateInvalidate);m.request(innerGate);
 assert.equal(m.canceled,1);assert.equal(m.publications,publications);assert.equal(m.route(a,b).kind,'fallback');
 all.push(drain(m,budget,'close both (cancel/restart)'));const closed=fullCheck(m,'both closed');
 assert.equal(m.route(a,b).kind,'fallback');assert.equal(m.route(a,b).reason,'miss');
 assert.equal(m.publications,publications+1,'obsolete generation published');
 // Reopen both gates, local union.
 run('for(const s of State.structures.filter(s=>s.type==="gate"))s.closed=false;'+gateInvalidate);m.request(union(outer,innerGate));
 all.push(drain(m,budget,'reopen both'));const opened=fullCheck(m,'reopened');assert.equal(m.route(a,b).kind,'nav-chunk');
 // Unknown mutation is detected even if the caller omits request, forcing full rebuild.
 sandbox.qaBudgetWall=wall;run('State.structures.push(qaBudgetWall);invalidateNavigation()');
 assert.equal(m.route(a,b).kind,'fallback','generation guard failed');assert.equal(m.dirty,null);
 all.push(drain(m,budget,'unknown wall placement'));const unknown=fullCheck(m,'unknown wall');assert.equal(m.ready.reused,0);
 console.log(JSON.stringify({budget,checks:'PASS',canceled:m.canceled,publications:m.publications,verifiedPairs:initial.checkedPairs+closed.checkedPairs+opened.checkedPairs+unknown.checkedPairs,queries:pairs.length*4,validQueries:initial.validCount+closed.validCount+opened.validCount+unknown.validCount}));
}
console.log(JSON.stringify({result:'PASS',budgets:[...new Set(all.map(x=>x.budget))],keepUrban,phases:all.length,note:'simulated frame slices, no browser/real frame spacing; soft budget, atomic operations can overshoot; fallback is a signal not a synchronous A* call'}));
`);
