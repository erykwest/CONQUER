'use strict';
// P0 isolated concurrency probe; Node worker_threads is not a browser FPS test.
const {runProbe}=require('./nav-chunk-real.cjs');
const shared=String.raw`
function revision(){return run('[(navPerf.navInvalidations||0),urbanRevision].join(":")')}
function snapshot(){return run('JSON.stringify({seed:State.seed,biome:State.biome,season:State.season,structures:State.structures,relief:State.relief,environment:State.environment,village:State.village,clock:State.clock,fire:State.fire,siege:State.siege,policies:State.policies})')}
function restoreSnapshot(raw){
 sandbox.qaSnap=JSON.parse(raw);
 run('Object.assign(State,qaSnap);window.ConquerSiege.restore(qaSnap.siege);invalidateNavigation()');
 return currentOracle();
}
function buildPayload(raw,rev){
 const t=performance.now(),o=restoreSnapshot(raw);
 const lots=elapsed(()=>run('urbanLots().length'));
 const segments=elapsed(()=>run('urbanFenceSegments().length'));
 const index=elapsed(()=>run('urbanFenceNavigationIndex().size'));
 const graph=elapsed(()=>new Router(o)),g=graph.value;
 const fenceTiles=run('Array.from(urbanFenceNavigationIndex())');
 return {rev,profile:{lotsMs:round(lots.ms),segmentsMs:round(segments.ms),indexMs:round(index.ms),lots:lots.value,segments:segments.value,tiles:index.value,graphMs:round(graph.ms),totalMs:round(performance.now()-t)},nodes:g.nodes,cells:[...g.cells],keys:[...g.keys],pairs:[...g.pairs],edges:g.edges,fenceTiles};
}
function adopt(payload){
 if(payload.rev!==revision())return null;
 sandbox.qaFenceTiles=payload.fenceTiles;
 run('urbanFenceNavCache={revision:urbanRevision,tiles:new Map(qaFenceTiles)}');
 const g=new Router(currentOracle(),null,null,true);g.work=null;
 Object.assign(g,{nodes:payload.nodes,cells:new Map(payload.cells),keys:new Set(payload.keys),pairs:new Map(payload.pairs),edges:payload.edges});
 return g;
}
`;
const main=String.raw`
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const workerPath=require('node:path').join(__dirname,'perf','nav-chunk-worker.cjs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function heartbeat(){
 let last=performance.now(),gaps=[];
 const timer=setInterval(()=>{let now=performance.now();gaps.push(now-last);last=now},8);
 return async()=>{await sleep(20);clearInterval(timer);gaps.sort((a,b)=>a-b);return {samples:gaps.length,p95:round(gaps[Math.min(gaps.length-1,Math.floor(gaps.length*.95))]||0),max:round(gaps.at(-1)||0)}};
}
function launch(raw,rev){
 const t=performance.now(),worker=new Worker(workerPath,{workerData:{raw,rev}}),startedMs=performance.now()-t;
 return {startedMs,promise:new Promise((resolve,reject)=>{worker.once('message',payload=>resolve({payload,wallMs:performance.now()-t}));worker.once('error',reject);worker.once('exit',code=>{if(code)reject(Error('worker exited '+code))})})};
}
function compare(g,reference,q){
 assert.equal(JSON.stringify([...g.pairs]),JSON.stringify([...reference.pairs]),'every accepted/rejected pair');
 assert.equal(JSON.stringify(g.nodes),JSON.stringify(reference.nodes),'all weights and nodes');
 const paths=q.map(([a,b])=>{const p=g.route(a,b),r=reference.route(a,b);assert.equal(JSON.stringify(p),JSON.stringify(r));if(p)assert.ok(valid(g.o,p,a,b));return !!p});
 return {pairs:g.pairs.size,queries:q.length,valid:paths.filter(Boolean).length};
}
return (async()=>{
 if(!isMainThread){parentPort.postMessage(buildPayload(workerData.raw,workerData.rev));return}
 for(const mode of ['TEST','ASSEDIO-open']){
  setup(mode);
  const snap=elapsed(snapshot),rev=revision();
  const stop=heartbeat();await sleep(20);
  const job=launch(snap.value,rev);
  const {payload,wallMs}=await job.promise;
  const installation=elapsed(()=>adopt(payload));assert.ok(installation.value);
  const bg=await stop();
  const installedFence=run('JSON.stringify(Array.from(urbanFenceNavigationIndex()))');
  run('invalidateUrbanGeometry()');
  const stopRef=heartbeat();await sleep(20);
  const ref=elapsed(()=>new Router(currentOracle()));
  const fg=await stopRef();
  const freshFence=run('JSON.stringify(Array.from(urbanFenceNavigationIndex()))');
  assert.equal(installedFence,freshFence,'urban fence tile parity');
  const q=queries(currentOracle(),mode),parity=compare(installation.value,ref.value,q);
  console.log(JSON.stringify({mode,snapshotBytes:Buffer.byteLength(snap.value),snapshotMs:round(snap.ms),payloadBytes:Buffer.byteLength(JSON.stringify(payload)),workerStartMs:round(job.startedMs),workerWallMs:round(wallMs),installMs:round(installation.ms),worker:payload.profile,mainColdMs:round(ref.ms),heartbeatWorker:bg,heartbeatMain:fg,...parity}));
 }
 setup('ASSEDIO-open');const job=launch(snapshot(),revision());
 run('for(const s of State.structures.filter(s=>s.type==="gate"))s.closed=true;invalidateNavigation()');
 const stale=(await job.promise).payload;assert.equal(adopt(stale),null);assert.ok(run('urbanFenceNavCache===null'),'stale result must not alter cache');
 const closed=(await launch(snapshot(),revision()).promise).payload,g=adopt(closed);assert.ok(g);
 assert.equal(g.route({x:100,y:96},{x:100.5,y:117}),null,'closed rings must never leak');
 run('invalidateUrbanGeometry()');const ref=new Router(currentOracle());
 const parity=compare(g,ref,queries(currentOracle(),'ASSEDIO-closed'));
 console.log(JSON.stringify({mode:'ASSEDIO-closed',staleRejected:true,closedRingLeak:false,...parity}));
})();
`;
module.exports={shared};
if(require.main===module)runProbe(shared+main).catch(e=>{console.error(e);process.exitCode=1});
