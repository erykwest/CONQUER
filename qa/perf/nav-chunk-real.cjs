'use strict';
// Offline real-geometry probe; actual navigation predicates and travel cost. No runtime wiring.
const fs=require('node:fs'),path=require('node:path');
const qa=path.resolve(__dirname,'..');
const harness=fs.readFileSync(path.join(qa,'urban-regression.cjs'),'utf8').split('let passed=0;')[0];
const core=String.raw`
for(const n of ['coast','crossings','collapse','fire','wallwalk','slopeways'])run(moduleFile(n));
const layout=JSON.parse(fs.readFileSync(__dirname+'/../layouts/TEST.json','utf8'));
const siegeSource=fs.readFileSync(__dirname+'/../src/dev-siege-scenario.js','utf8');
const Geo= siegeSource.slice(0,siegeSource.indexOf('  // Wall ids by role'));
assert.ok(Geo.includes('function castleRoads()'));
run(Geo+'globalThis.qaCastle=castle;globalThis.qaCastleRoads=castleRoads;globalThis.qaInCastle=inBoxPlaceholder;function inBoxPlaceholder(p){return p&&p.x>=CASTLE_BOX.x0&&p.x<=CASTLE_BOX.x1&&p.y>=CASTLE_BOX.y0&&p.y<=CASTLE_BOX.y1}})();');
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const elapsed=fn=>{const t=performance.now(),value=fn();return {ms:performance.now()-t,value}};
const round=x=>Number(x.toFixed(3));
const chooseMedian=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
function setup(mode){
 sandbox.layout=JSON.parse(JSON.stringify(layout));
 run('State.seed=layout.seed;State.biome=layout.biome;State.season=layout.season;State.structures=layout.structures;State.relief=layout.landscape.relief;State.environment=layout.landscape.environment;State.village=layout.village;State.clock.day=layout.clock.day;State.fire=null;window.ConquerSiege.restore(layout.siege);invalidateNavigation()');
 if(mode!=='TEST'){
  run('State.structures=State.structures.filter(s=>!([\"tower\",\"gate\",\"wall\"].includes(s.type)||s.type===\"training\"||s.siegeTestBay||s.type===\"eventVenue\"&&s.siegeScenario)&&!(s.type===\"road\"&&s.a&&s.b&&(qaInCastle(s.a)||qaInCastle(s.b))));State.structures.push(...qaCastle(),...qaCastleRoads());window.ConquerSiege.restore(null);invalidateNavigation()');
  if(mode==='ASSEDIO-closed')run('for(const s of State.structures.filter(s=>s.type===\"gate\"))s.closed=true;invalidateNavigation()');
 }
 return currentOracle();
}
function currentOracle(){
 const parts=run('peasantObstacleSnapshot()');
 sandbox.parts=parts;
 const blocked=run('(p)=>pointBlockedForPeasant(p,null,parts)');
 const clear=run('(a,b)=>peasantSegmentClearWork(a,b,null,parts)');
 const cost=run('peasantSegmentTravelCost');
 const route=run('(a,b)=>{const road=roadNetworkPath(a,b,null);if(road)return {path:road,kind:\"road\"};if(peasantSegmentClear(a,b,null,sharedPeasantObstacleSnapshot()))return {path:[a,b],kind:\"direct\"};return {path:findPeasantPath(a,b,null,8),kind:\"astar\"}}');
 return {blocked,clear,cost,route,parts,structures:run('State.structures'),gates:run('State.structures.filter(s=>s.type===\"gate\").map(s=>({id:s.id,closed:window.ConquerSiege.gateClosed(s)}))')};
}
class Heap{
 constructor(){this.a=[]}
 push(v){const a=this.a;a.push(v);for(let i=a.length-1;i>0;){const p=(i-1)>>1;if(a[p][0]<=v[0])break;a[i]=a[p];i=p;a[i]=v}}
 pop(){const a=this.a,first=a[0],last=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let j=i*2+1;if(j+1<a.length&&a[j+1][0]<a[j][0])j++;if(a[j][0]>=last[0])break;a[i]=a[j];i=j}a[i]=last}return first}
}
const X0=68,X1=132,Y0=54,Y1=141,C=8,R=9;
const pointKey=p=>p.x+','+p.y;
const edgeKey=(a,b)=>{const x=pointKey(a),y=pointKey(b);return x<y?x+'|'+y:y+'|'+x};
// Conservative: all chunks in the segment AABB, including those crossed by edges whose endpoints are outside.
function dirtySegment(a,b,dirty){for(let x=Math.floor(Math.min(a.x,b.x)/C);x<=Math.floor(Math.max(a.x,b.x)/C);x++)for(let y=Math.floor(Math.min(a.y,b.y)/C);y<=Math.floor(Math.max(a.y,b.y)/C);y++)if(dirty.has(x+','+y))return true;return false;}
class Router{
 constructor(o,previous=null,dirty=null,deferred=false){
  this.o=o;this.nodes=[];this.cells=new Map();this.trees=new Map();this.keys=new Set();this.edges=0;this.pairs=new Map();this.reused=0;this.tested=0;this.retired=false;
  if(previous){previous.retired=true;previous.trees.clear()}
  const work=this.buildWork(previous,dirty);
  if(deferred)this.work=work;else for(const _ of work){}
 }
 *buildWork(previous,dirty){
  const o=this.o;
  // Re-enumerate candidate nodes globally: local edge repairs are the expensive part under test.
  for(let x=X0;x<=X1;x+=7)for(let y=Y0;y<=Y1;y+=7){this.add({x,y});yield 'anchor'}
  for(const s of o.structures){
   if(s.type==='road'&&s.a&&s.b){let n=Math.max(1,Math.ceil(distance(s.a,s.b)/7));for(let i=0;i<=n;i++){this.add({x:s.a.x+(s.b.x-s.a.x)*i/n,y:s.a.y+(s.b.y-s.a.y)*i/n});yield 'anchor'}continue}
   const parts=o.parts.get(s);
   if(parts?.length){for(const poly of parts){const center=poly.points.reduce((m,p)=>({x:m.x+p.x/poly.points.length,y:m.y+p.y/poly.points.length}),{x:0,y:0});for(const p of poly.points){let a=Math.atan2(p.y-center.y,p.x-center.x);this.add({x:p.x+.57*Math.cos(a),y:p.y+.57*Math.sin(a)});yield 'anchor'}}continue}
   if(s.type==='gate'){for(let t=-3;t<=3;t+=.75){this.add({x:s.x+Math.cos(s.angle||0)*t,y:s.y+Math.sin(s.angle||0)*t});yield 'anchor'}continue}
   if(s.a&&s.b&&['wall','palisade','built'].includes(s.type)){for(const p of [s.a,s.b])for(let k=0;k<8;k++){let a=k*Math.PI/4,d=(s.width||.5)/2+.36;this.add({x:p.x+d*Math.cos(a),y:p.y+d*Math.sin(a)});yield 'anchor'}continue}
   if(['well','tower','ruin'].includes(s.type))for(let k=0;k<8;k++){let a=k*Math.PI/4,d=Math.max(.65,s.r||0,(s.size||0)*.71)+.38;this.add({x:s.x+d*Math.cos(a),y:s.y+d*Math.sin(a)});yield 'anchor'}
  }
  for(let i=0;i<this.nodes.length;i++)for(const j of this.near(this.nodes[i].p))if(j>i){
   const a=this.nodes[i],b=this.nodes[j],key=edgeKey(a.p,b.p);let w;
   // Both accepted and rejected pairs are cached. New nodes or intersecting dirty chunks must be checked.
   if(previous&&dirty&&previous.pairs.has(key)&&!dirtySegment(a.p,b.p,dirty)){w=previous.pairs.get(key);this.reused++}
   else{const visible=distance(a.p,b.p)>=.15&&o.clear(a.p,b.p);yield 'collision';w=visible?o.cost(a.p,b.p):null;this.tested++}
   this.pairs.set(key,w);if(w!==null){a.edges.push([j,w]);b.edges.push([i,w]);this.edges++}yield 'pair';
  }
 }
 add(p){
   if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<X0||p.x>X1||p.y<Y0||p.y>Y1)return;
   // Quantize candidate anchors only; the precise runtime collision oracle is applied after snapping.
   p={x:Math.round(p.x*4)/4,y:Math.round(p.y*4)/4};let key=p.x+','+p.y;
   if(this.keys.has(key)||this.o.blocked(p))return;this.keys.add(key);
   const i=this.nodes.length;this.nodes.push({p,edges:[]});key=Math.floor(p.x/C)+','+Math.floor(p.y/C);if(!this.cells.has(key))this.cells.set(key,[]);this.cells.get(key).push(i);
 }
 *near(p){for(let x=Math.floor((p.x-R)/C);x<=Math.floor((p.x+R)/C);x++)for(let y=Math.floor((p.y-R)/C);y<=Math.floor((p.y+R)/C);y++)for(const i of this.cells.get(x+','+y)||[])if(distance(this.nodes[i].p,p)<=R)yield i}
 tree(goal){
  const k=goal.x+','+goal.y;if(this.trees.has(k))return this.trees.get(k);
  const n=this.nodes.length,d=new Float64Array(n).fill(Infinity),next=new Int32Array(n).fill(-2),heap=new Heap();
  for(const i of this.near(goal))if(this.o.clear(this.nodes[i].p,goal)){d[i]=this.o.cost(this.nodes[i].p,goal);next[i]=-1;heap.push([d[i],i])}
  while(heap.a.length){const [v,i]=heap.pop();if(v!==d[i])continue;for(const [j,w] of this.nodes[i].edges){let c=v+w;if(c<d[j]){d[j]=c;next[j]=i;heap.push([c,j])}}}
  const tree={d,next};this.trees.set(k,tree);return tree;
 }
 route(a,b){
  if(this.retired)return null;const o=this.o;if(o.blocked(a)||o.blocked(b))return null;
  let best=o.clear(a,b)?o.cost(a,b):Infinity,i=-1;
  const t=this.tree(b);
  for(const j of this.near(a)){const p=this.nodes[j].p;if(!Number.isFinite(t.d[j])||!o.clear(a,p))continue;const c=o.cost(a,p)+t.d[j];if(c<best){best=c;i=j}}
  if(i<0)return Number.isFinite(best)?[a,b]:null;
  const p=[a];for(let n=0;i>=0&&n<=this.nodes.length;n++){p.push(this.nodes[i].p);i=t.next[i]}
  if(i!==-1)return null;p.push(b);return p.slice(1).every((q,j)=>o.clear(p[j],q))?p:null;
 }
}
function costOf(o,p){return p.slice(1).reduce((s,b,i)=>s+o.cost(p[i],b),0)}
function valid(o,p,a,z){return !!p&&distance(p[0],a)<.01&&distance(p.at(-1),z)<.01&&p.slice(1).every((b,i)=>o.clear(p[i],b))}
function queries(o,mode){
 const goals=mode==='TEST'?[{x:100,y:85},{x:100,y:106},{x:107,y:76}]:[{x:100,y:103},{x:100.5,y:117},{x:100,y:95},{x:116,y:111}];
 const starts=[{x:78,y:62},{x:82,y:65},{x:90,y:70},{x:94,y:75},{x:105,y:67},{x:112,y:84},{x:118,y:95},{x:100,y:94},{x:100,y:96},{x:100,y:105},{x:100.5,y:115},{x:100.5,y:120}];
 const out=[];
 for(let i=0;i<starts.length;i++){let a=starts[i],b=goals[i%goals.length];if(!o.blocked(a)&&!o.blocked(b)&&!o.clear(a,b))out.push([a,b])}
 // Explicit outside/inside pair: must fail when both rings are closed.
 if(mode!=='TEST'){const a={x:100,y:96},b={x:100.5,y:117};if(!o.blocked(a)&&!o.blocked(b))out.push([a,b])}
 return out;
}
`;
const benchmark=String.raw`
for(const mode of ['TEST','ASSEDIO-open','ASSEDIO-closed']){
 const o=setup(mode),q=queries(o,mode);
 assert.ok(q.length>=3,mode+' insufficient queries');
 const b=elapsed(()=>new Router(o)),router=b.value;
 console.log(JSON.stringify({mode,structures:o.structures.length,gates:o.gates,queries:q.length,nodes:router.nodes.length,edges:router.edges,buildMs:round(b.ms)}));
 const rows=[];
 for(let i=0;i<q.length;i++){
  const [a,z]=q[i];let base,cand;
  if(i%2){cand=elapsed(()=>router.route(a,z));base=elapsed(()=>o.route(a,z))}else{base=elapsed(()=>o.route(a,z));cand=elapsed(()=>router.route(a,z))}
  const p=base.value.path,c=cand.value,baseValid=valid(o,p,a,z),candidateValid=valid(o,c,a,z);
  if(c)assert.equal(candidateValid,true,mode+' candidate crossed obstacle');
  const ratio=baseValid&&candidateValid?costOf(o,c)/costOf(o,p):null;
  rows.push({a,z,base:round(base.ms),candidate:round(cand.ms),kind:base.value.kind,baseValid,candidateValid,ratio:ratio==null?null:round(ratio)});
 }
 const ratios=rows.map(r=>r.ratio).filter(r=>r!=null);
 console.log(JSON.stringify({mode,baseMs:round(rows.reduce((s,r)=>s+r.base,0)),candidateMs:round(rows.reduce((s,r)=>s+r.candidate,0)),both:ratios.length,baseOnly:rows.filter(r=>r.baseValid&&!r.candidateValid).length,candidateOnly:rows.filter(r=>!r.baseValid&&r.candidateValid).length,neither:rows.filter(r=>!r.baseValid&&!r.candidateValid).length,ratios,rows}));
 const warm=elapsed(()=>q.map(([a,z])=>router.route(a,z)));assert.deepEqual(warm.value.map((p,i)=>!!p),rows.map(r=>r.candidateValid));console.log(JSON.stringify({mode,warmCandidateMs:round(warm.ms)}));
 if(mode==='ASSEDIO-closed')assert.equal(router.route({x:100,y:96},{x:100.5,y:117}),null,'closed rings must never leak');
}
`;
function runProbe(extra=benchmark){return new Function('require','__dirname',harness+core+'\n'+extra)(require,qa)}
module.exports={runProbe};
if(require.main===module)runProbe();
