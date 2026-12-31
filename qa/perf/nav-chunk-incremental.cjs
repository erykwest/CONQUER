'use strict';
// Research-only incremental edge rebuild. Run against real TEST/ASSEDIO geometry.
// Full graph is the independent oracle; every node/pair (including rejected pairs) is compared.
const {runProbe}=require('./nav-chunk-real.cjs');
runProbe(String.raw`
function chunksFor(bounds,pad){
 const out=new Set();
 for(let x=Math.floor((bounds.x0-pad)/C);x<=Math.floor((bounds.x1+pad)/C);x++)
  for(let y=Math.floor((bounds.y0-pad)/C);y<=Math.floor((bounds.y1+pad)/C);y++)out.add(x+','+y);
 return out;
}
const pointBox=p=>({x0:p.x,x1:p.x,y0:p.y,y1:p.y});
const segmentBox=(a,b)=>({x0:Math.min(a.x,b.x),x1:Math.max(a.x,b.x),y0:Math.min(a.y,b.y),y1:Math.max(a.y,b.y)});
const wall={id:'qa-local-wall',type:'wall',a:{x:97,y:105},b:{x:103,y:105},width:.6,level:1,tier:2,material:'stone',length:6,skin:'standard',variantVersion:2};
const road={id:'qa-local-road',type:'road',a:{x:106,y:104},b:{x:113,y:109},width:.62,appeal:1};
const edits=[
 {name:'outer gate closes',bounds:pointBox({x:100,y:100}),pad:6,gate:false,apply:()=>run('State.structures.find(s=>s.id==="sgo").closed=true;invalidateNavigation()')},
 {name:'outer gate reopens',bounds:pointBox({x:100,y:100}),pad:6,gate:true,apply:()=>run('State.structures.find(s=>s.id==="sgo").closed=false;invalidateNavigation()')},
 {name:'wall placed',bounds:segmentBox(wall.a,wall.b),pad:2,apply:()=>{sandbox.qaEdit=wall;run('State.structures.push(qaEdit);invalidateNavigation()')}},
 {name:'wall removed',bounds:segmentBox(wall.a,wall.b),pad:2,apply:()=>run('State.structures=State.structures.filter(s=>s.id!=="qa-local-wall");invalidateNavigation()')},
 {name:'road placed',bounds:segmentBox(road.a,road.b),pad:2,apply:()=>{sandbox.qaEdit=road;run('State.structures.push(qaEdit);invalidateNavigation()')}},
 {name:'road removed',bounds:segmentBox(road.a,road.b),pad:2,apply:()=>run('State.structures=State.structures.filter(s=>s.id!=="qa-local-road");invalidateNavigation()')}
];
const queryPairs=[
 [{x:100,y:96},{x:100.5,y:117}],
 [{x:100,y:96},{x:100,y:103}],
 [{x:100,y:103},{x:100.5,y:111}],
 [{x:101,y:103},{x:101,y:108}],
 [{x:105,y:104},{x:116,y:111}],
 [{x:108,y:103},{x:114,y:109}],
 [{x:112,y:84},{x:100.5,y:117}],
 [{x:82,y:65},{x:100.5,y:117}],
 [{x:94,y:75},{x:116,y:111}],
 [{x:90,y:70},{x:100,y:95}],
 [{x:100,y:94},{x:116,y:111}],
 [{x:78,y:62},{x:100,y:103}]
];
const [start,goal]=queryPairs[0];
function compareGraphs(local,full){
 assert.equal(local.keys.size,full.keys.size,'anchor count');
 for(const k of full.keys)assert.ok(local.keys.has(k),'missing anchor '+k);
 assert.equal(local.pairs.size,full.pairs.size,'pair count');
 let different=0,examples=[];
 for(const [k,v] of full.pairs){
  const w=local.pairs.get(k);
  if(w===undefined||(v===null)!==(w===null)||(v!==null&&Math.abs(v-w)>1e-8)){
    different++;if(examples.length<5)examples.push({pair:k,full:v,local:w});
  }
 }
 assert.equal(different,0,JSON.stringify({different,examples}));
 assert.equal(local.edges,full.edges,'accepted edges');
}
function comparePaths(o,local,full){
 let validCount=0,nullCount=0;
 for(const [a,b] of queryPairs){
  const l=local.route(a,b),f=full.route(a,b);
  assert.equal(!!l,!!f,'reachability '+JSON.stringify([a,b]));
  if(!l){nullCount++;continue}
  assert.ok(valid(o,l,a,b),'local route invalid');
  assert.ok(valid(o,f,a,b),'reference route invalid');
  assert.ok(Math.abs(costOf(o,l)-costOf(o,f))<1e-6,'weighted path costs differ');
  validCount++;
 }
 return {validCount,nullCount};
}
let o=setup('ASSEDIO-open'),first=elapsed(()=>new Router(o)),local=first.value;
assert.ok(valid(o,local.route(start,goal),start,goal),'opening route must exist');
console.log(JSON.stringify({initialMs:round(first.ms),nodes:local.nodes.length,pairs:local.pairs.size,edges:local.edges}));
let totalRepair=0,totalFull=0,totalTested=0,totalReused=0,nValid=0,nNull=0;
for(let i=0;i<edits.length;i++){
 const edit=edits[i],old=local,priorPath=old.route(start,goal);
 edit.apply();o=currentOracle();
 const dirty=chunksFor(edit.bounds,edit.pad);
 // Alternate execution order to reduce warmup bias. Both see the same post-edit topology.
 let repaired,rebuilt;
 if(i%2){rebuilt=elapsed(()=>new Router(o));repaired=elapsed(()=>new Router(o,old,dirty))}
 else{repaired=elapsed(()=>new Router(o,old,dirty));rebuilt=elapsed(()=>new Router(o))}
 local=repaired.value;const full=rebuilt.value;
 assert.ok(old.retired);assert.equal(old.trees.size,0);assert.equal(old.route(start,goal),null,'retired graph cannot answer');
 compareGraphs(local,full);const paths=comparePaths(o,local,full);
 if(edit.gate===false){assert.ok(priorPath&&!valid(o,priorPath,start,goal),'old open route must become invalid');assert.equal(local.route(start,goal),null)}
 if(edit.gate===true)assert.ok(valid(o,local.route(start,goal),start,goal),'route must return after reopening');
 totalRepair+=repaired.ms;totalFull+=rebuilt.ms;totalTested+=local.tested;totalReused+=local.reused;nValid+=paths.validCount;nNull+=paths.nullCount;
 console.log(JSON.stringify({edit:edit.name,dirtyChunks:dirty.size,repairMs:round(repaired.ms),fullMs:round(rebuilt.ms),nodes:local.nodes.length,pairs:local.pairs.size,tested:local.tested,reused:local.reused,edges:local.edges,differentPairs:0,...paths}));
}
// Unknown or non-local change is deliberately not allowed to reuse any pair.
const conservative=elapsed(()=>new Router(o,local,null));
compareGraphs(conservative.value,new Router(o));
assert.equal(conservative.value.reused,0);assert.equal(conservative.value.tested,conservative.value.pairs.size);
console.log(JSON.stringify({unknownInvalidation:'PASS',reused:0,ms:round(conservative.ms)}));
console.log(JSON.stringify({result:'PASS',edits:edits.length,queries:edits.length*queryPairs.length,valid:nValid,unreachable:nNull,repairMs:round(totalRepair),fullMs:round(totalFull),speedup:round(totalFull/totalRepair),testedPairs:totalTested,reusedPairs:totalReused,fullPairEquivalence:true,retiredGraphsRejected:true}));
`);
