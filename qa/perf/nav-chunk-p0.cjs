'use strict';
// Research-only probe. No runtime wiring. Node benchmark, not a browser FPS test.
// Uses the actual CONQUER A* and smoothing, with a shared simplified flat rectangle oracle.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks'),path=require('node:path');
const src=fs.readFileSync(path.resolve(__dirname,'../../src/settlement-population-navigation.js'),'utf8');
const W=42,CHUNK=8,REACH=18,PAD=8,EPS=.10;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const length=p=>p.slice(1).reduce((s,b,i)=>s+dist(p[i],b),0);
function intersects(a,b,r){
  let lo=0,hi=1;
  for(const [k,min,max] of [['x',r.x1,r.x2],['y',r.y1,r.y2]]){
    const d=b[k]-a[k];if(Math.abs(d)<1e-12){if(a[k]<min||a[k]>max)return false;continue}
    const u=(min-a[k])/d,v=(max-a[k])/d;
    lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));if(lo>hi)return false;
  }
  return true;
}
const rect=(x1,y1,x2,y2)=>({x1:x1-.22,y1:y1-.22,x2:x2+.22,y2:y2+.22});
const ck=(x,y)=>x+','+y;
function oracle(rects){
  const cells=new Map();
  for(const r of rects)for(let x=Math.floor(r.x1/CHUNK);x<=Math.floor(r.x2/CHUNK);x++)for(let y=Math.floor(r.y1/CHUNK);y<=Math.floor(r.y2/CHUNK);y++){
    const k=ck(x,y);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(r);
  }
  const inBounds=p=>p.x>=0&&p.x<=W&&p.y>=0&&p.y<=W;
  const blocked=p=>!inBounds(p)||(cells.get(ck(Math.floor(p.x/CHUNK),Math.floor(p.y/CHUNK)))||[]).some(r=>intersects(p,p,r));
  function clear(a,b){
    if(!inBounds(a)||!inBounds(b))return false;
    for(let x=Math.floor(Math.min(a.x,b.x)/CHUNK);x<=Math.floor(Math.max(a.x,b.x)/CHUNK);x++)for(let y=Math.floor(Math.min(a.y,b.y)/CHUNK);y<=Math.floor(Math.max(a.y,b.y)/CHUNK);y++)
      for(const r of cells.get(ck(x,y))||[])if(intersects(a,b,r))return false;
    return true;
  }
  return {blocked,clear,rects};
}
function engine(o){
  const ctx=vm.createContext({window:{},State:{structures:[]},performance,dist,console,o});
  vm.runInContext(src,ctx);
  vm.runInContext('sharedPeasantObstacleSnapshot=()=>({});pointBlockedForPeasant=p=>o.blocked(p);peasantSegmentClear=(a,b)=>o.clear(a,b);peasantTerrainCost=()=>1;',ctx);
  const aStar=vm.runInContext('findPeasantPath',ctx);
  return (a,b)=>o.clear(a,b)?[a,b]:aStar(a,b,null,PAD);
}
class Heap{
  constructor(){this.a=[]}
  push(v){const a=this.a;a.push(v);for(let i=a.length-1;i>0;){const p=(i-1)>>1;if(a[p][0]<=v[0])break;a[i]=a[p];i=p;a[i]=v}}
  pop(){const a=this.a,first=a[0],last=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let j=i*2+1;if(j+1<a.length&&a[j+1][0]<a[j][0])j++;if(a[j][0]>=last[0])break;a[i]=a[j];i=j}a[i]=last}return first}
}
class ChunkRouter{
  constructor(o){this.o=o;this.nodes=[];this.cells=new Map();this.trees=new Map();this.edges=0;this.build()}
  build(){
    const seen=new Set(),add=p=>{const key=p.x.toFixed(5)+','+p.y.toFixed(5);if(seen.has(key)||this.o.blocked(p))return;seen.add(key);const i=this.nodes.length;this.nodes.push({p,edges:[]});const k=ck(Math.floor(p.x/CHUNK),Math.floor(p.y/CHUNK));if(!this.cells.has(k))this.cells.set(k,[]);this.cells.get(k).push(i)};
    for(let x=2;x<W;x+=6)for(let y=2;y<W;y+=6)add({x,y});
    for(const r of this.o.rects)for(const x of [r.x1-EPS,r.x2+EPS])for(const y of [r.y1-EPS,r.y2+EPS])add({x,y});
    for(let i=0;i<this.nodes.length;i++)for(const j of this.near(this.nodes[i].p))if(j>i){
      const a=this.nodes[i],b=this.nodes[j],d=dist(a.p,b.p);
      if(this.o.clear(a.p,b.p)){a.edges.push([j,d]);b.edges.push([i,d]);this.edges++}
    }
  }
  *near(p){
    for(let x=Math.floor((p.x-REACH)/CHUNK);x<=Math.floor((p.x+REACH)/CHUNK);x++)for(let y=Math.floor((p.y-REACH)/CHUNK);y<=Math.floor((p.y+REACH)/CHUNK);y++)
      for(const i of this.cells.get(ck(x,y))||[])if(dist(p,this.nodes[i].p)<=REACH)yield i;
  }
  tree(goal){
    const k=goal.x+','+goal.y;if(this.trees.has(k))return this.trees.get(k);
    const n=this.nodes.length,d=new Float64Array(n).fill(Infinity),next=new Int32Array(n).fill(-2),heap=new Heap();
    for(const i of this.near(goal))if(this.o.clear(this.nodes[i].p,goal)){d[i]=dist(this.nodes[i].p,goal);next[i]=-1;heap.push([d[i],i])}
    while(heap.a.length){const [cost,i]=heap.pop();if(cost!==d[i])continue;for(const [j,w] of this.nodes[i].edges){const c=cost+w;if(c<d[j]){d[j]=c;next[j]=i;heap.push([c,j])}}}
    const t={d,next};this.trees.set(k,t);return t;
  }
  route(a,b){
    if(this.o.blocked(a)||this.o.blocked(b))return null;if(this.o.clear(a,b))return [a,b];
    const t=this.tree(b);let best=Infinity,i=-1;
    for(const j of this.near(a)){const p=this.nodes[j].p,c=dist(a,p)+t.d[j];if(c<best&&this.o.clear(a,p)){best=c;i=j}}
    if(i<0)return null;const p=[a];
    for(let n=0;i>=0&&n<=this.nodes.length;n++){p.push(this.nodes[i].p);i=t.next[i]}
    if(i!==-1)return null;p.push(b);
    // Every returned segment checked against the exact same oracle.
    if(!p.slice(1).every((q,j)=>this.o.clear(p[j],q)))return null;
    return p;
  }
}
function random(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function querySet(o,seed,count){
  const r=random(seed),point=()=>{for(let i=0;i<10000;i++){const p={x:Math.round((1+r()*40)*2)/2,y:Math.round((1+r()*40)*2)/2};if(!o.blocked(p))return p}throw Error('no free point')};
  const goals=Array.from({length:4},point);
  return Array.from({length:count},(_,i)=>[point(),i%4===0?point():goals[i%4]]);
}
const village=[];for(let x=6;x<38;x+=8)for(let y=6;y<38;y+=8)village.push(rect(x,y,x+3,y+3));
const siege=[rect(11,0,12,17),rect(11,21,12,42),rect(27,0,28,12),rect(27,16,28,42),rect(16,23,23,24),rect(23,24,24,33)];
const concave=[rect(10,9,12,30),rect(12,9,30,11),rect(28,11,30,30),rect(16,16,18,24),rect(22,18,25,20)];
const fixtures=[['village',village],['siege',siege],['concave',concave]];
function measure(fn){const t=performance.now(),value=fn();return {value,ms:performance.now()-t}}
function median(xs){return xs.slice().sort((a,b)=>a-b)[Math.floor(xs.length/2)]}
function p95(xs){return xs.slice().sort((a,b)=>a-b)[Math.ceil(xs.length*.95)-1]}
function valid(o,p){return p&&p.slice(1).every((b,i)=>o.clear(p[i],b))}
const results=[];
for(let f=0;f<fixtures.length;f++){
  const [name,rects]=fixtures[f],o=oracle(rects),q=querySet(o,113+f,48).filter(([a,b])=>!o.clear(a,b));
  const baseline=engine(o);
  const runs=[];
  for(let trial=0;trial<3;trial++){
    const build=measure(()=>new ChunkRouter(o)),router=build.value;
    let base,cand;
    const runBase=()=>q.map(([a,b])=>measure(()=>baseline(a,b)));
    const runCand=()=>q.map(([a,b])=>measure(()=>router.route(a,b)));
    if(trial%2){cand=runCand();base=runBase()}else{base=runBase();cand=runCand()}
    let fallback=0,unsafe=0,baseUnsafe=0,both=0,onlyBase=0,onlyCand=0,miss=0,ratios=[],hybridMs=0;
    for(let i=0;i<q.length;i++){
      const a=base[i].value,b=cand[i].value;
      if(a&&!valid(o,a))baseUnsafe++;
      if(b&&!valid(o,b))unsafe++;
      if(a&&b){both++;ratios.push(length(b)/length(a))}
      else if(a)onlyBase++;else if(b)onlyCand++;else miss++;
      hybridMs+=cand[i].ms;
      if(!b){fallback++;hybridMs+=base[i].ms}
    }
    assert.equal(unsafe,0); // candidate must never route through an obstacle, even if reference does
    runs.push({buildMs:build.ms,nodes:router.nodes.length,edges:router.edges,trees:router.trees.size,
      baseMs:base.reduce((s,r)=>s+r.ms,0),candidateMs:cand.reduce((s,r)=>s+r.ms,0),hybridMs,
      baselineP95:p95(base.map(r=>r.ms)),candidateP95:p95(cand.map(r=>r.ms)),fallback,unsafe,baseUnsafe,both,onlyBase,onlyCand,miss,
      ratioMedian:median(ratios),ratioMax:Math.max(...ratios),over15:ratios.filter(r=>r>1.15).length});
  }
  const med={};for(const k of Object.keys(runs[0]))med[k]=+median(runs.map(r=>r[k])).toFixed(3);
  results.push({name,queries:q.length,...med});
}
// Dynamic edit: a full-width wall with one gate. Old graph must not be used after closing.
// The demonstrator rebuilds the full graph on topology change, not incremental chunks.
const open=oracle([rect(20,0,21,18),rect(20,24,21,W)]),closed=oracle([...open.rects,rect(20,18,21,24)]);
const start={x:5,y:21},goal={x:35,y:21};
const old=new ChunkRouter(open);assert.ok(valid(open,old.route(start,goal)));
const closedBuild=measure(()=>new ChunkRouter(closed));
assert.equal(closedBuild.value.route(start,goal),null);
assert.equal(engine(closed)(start,goal),null);
const reopened=new ChunkRouter(open);assert.ok(valid(open,reopened.route(start,goal)));
console.log(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,scenes:results,gate:{closedRebuildMs:+closedBuild.ms.toFixed(3),openCloseReopen:'PASS'},note:'blocked-only routes; 3 alternating trials; median timing incl cold goal trees, build separate; synthetic exact rectangle geometry, flat cost; no browser FPS'},null,2));
