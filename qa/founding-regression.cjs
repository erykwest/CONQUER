'use strict';
const fs=require('node:fs');
// Reuse the real game modules and DOM/canvas stubs, without the flat-world tests.
const harness=fs.readFileSync(__dirname+'/urban-regression.cjs','utf8').split('let passed=0;')[0];
eval(harness+`
const queue=[];
sandbox.setTimeout=fn=>{queue.push(fn);return queue.length};
run("function markDirty(){};function renderUI(){};function draw(){}");
run(moduleFile('placement'));
run(moduleFile('storage-yard'));
const app=moduleFile('app');
run(app.slice(app.indexOf("document.getElementById('confirmVillageBtn').onclick"),app.indexOf("document.getElementById('cancelVillageBtn').onclick")));
let passed=0;
function check(name,body){body();passed++;console.log('PASS '+name)}
function prepare(seed,biome,landscape=true,at={x:100,y:100}){
 queue.length=0;
 run("foundingRoadJob=null;State.seed="+seed+";State.biome='"+biome+"';State.structures=[];State.village={};State.environment=[];State.relief=null;clearReliefBandCache()");
 if(landscape)run('ensureStaticLandscape()');
 run("State.structures=[{id:'well',type:'well',x:"+at.x+",y:"+at.y+"}];State.pendingWellId='well';State.clock.day=0;invalidateNavigation()");
 doc.getElementById('villageNameInput').value='New town';
}
function confirm(){
 const start=performance.now();
 vm.runInContext("document.getElementById('confirmVillageBtn').onclick()",context,{timeout:250});
 assert.ok(performance.now()-start<100,'name confirmation must return promptly');
 assert.equal(run('State.village.founded'),true);
 assert.equal(run('State.village.foundingWorkers'),4,'Founding must leave four L1 workers available before any house');
 assert.equal(run("State.structures.filter(s=>s.type==='storageYard').length"),1,'a physical stockyard must spawn on founding');
 assert.equal(run("(()=>{const w=State.structures.find(s=>s.id==='well');return State.structures.filter(s=>s.type==='storageYard').every(s=>Math.hypot(s.x-w.x,s.y-w.y)<=7&&s.w===2&&s.h===2)})()"),true,'stockyard must fit within 7U of founding well');

 assert.equal(run('roadList().length'),0,'planning must not run inside the name handler');
 assert.ok(queue.length>0);
}
function tick(){
 sandbox.__qaTick=queue.shift();
 const start=performance.now();
 vm.runInContext('__qaTick()',context,{timeout:250});
 return performance.now()-start;
}
function drain(){
 let count=0,max=0;
 while(queue.length){assert.ok(count++<20000,'planning must finish');max=Math.max(max,tick())}
 assert.ok(max<100,'a road planning slice must not stall the UI: '+max+'ms');
 return {count,max:Math.round(max)};
}
for(const [seed,biome] of [[12345,'plains'],[4242,'forest']])check('actual name confirmation stays responsive on '+biome+' terrain',()=>{
 prepare(seed,biome);confirm();
 assert.equal(run('processVillageGrowth()'),0);
 const timing=drain();
 assert.equal(run('foundingRoadJob'),null);
 const routeCount=run('ensureRoadPlan().filter(r=>arterialRouteContinuous(r.id)).length');
 if(routeCount!==4)console.log('UNCONNECTED_ROUTE_DIAGNOSTICS',JSON.stringify(run("ensureRoadPlan().map(r=>({id:r.id,edge:r.edge,roads:routeRoads(r.id).length,continuous:arterialRouteContinuous(r.id),target:r.target}))")));
 assert.equal(routeCount,4);
 const clear=run('roadList().every(r=>roadRepairSegmentClear(r.a,r.b,r.width,[State.village.wellId]))');
 if(!clear)console.log('blocked samples',JSON.stringify(run('roadList().filter(r=>!roadRepairSegmentClear(r.a,r.b,r.width,[State.village.wellId])).map(r=>({a:r.a,b:r.b,route:r.routeId,blocked:Array.from({length:51},(_,i)=>{const t=i/50,p={x:r.a.x+(r.b.x-r.a.x)*t,y:r.a.y+(r.b.y-r.a.y)*t};return [t,environmentBlocksPoint(p,"road"),terrainSlopeKind(p)]}).filter(q=>q[1]||q[2])}))')));
 assert.equal(clear,true);
 console.log('  planning slices',timing);
});
check('a new building invalidates an in-progress route and is avoided',()=>{
 prepare(12345,'plains');confirm();tick();
 run("State.structures.push({id:'new-building',type:'barracks',x:100,y:90,w:4,h:4,angle:0});invalidateNavigation()");
 drain();
 assert.equal(run('ensureRoadPlan().filter(r=>arterialRouteContinuous(r.id)).length'),4);
 assert.equal(run('roadList().every(r=>roadRepairSegmentClear(r.a,r.b,r.width,[State.village.wellId]))'),true);
});
check('a finished border route survives map changes made while it was planned',()=>{
 // At high speed sites and houses complete every few slices, and each completion bumps the
 // navigation revision. The planner used to throw every finished path away and search again,
 // so no main road (hence no house) appeared for tens of game days, or ever.
 prepare(4242,'forest');confirm();
 let ticks=0;
 while(queue.length&&ticks<1500&&!run('primaryRoadList(true).length')){if(ticks%20===0)run('invalidateNavigation()');tick();ticks++}
 assert.ok(run('primaryRoadList(true).length')>0,'a main road must be committed despite a navigation change every 20 slices ('+ticks+' slices)');
 assert.equal(run('roadList().every(r=>roadRepairSegmentClear(r.a,r.b,r.width,[State.village.wellId],null,true))'),true);
 run('foundingRoadJob=null');queue.length=0;
});
check('a well on an isolated plateau gives up on the borders at once and still grows',()=>{
 // Seed 4004, TEST biome: (136,132) is on an H2 plateau ringed by relief bands, which main
 // roads may not cross, so no map edge can be reached. The planner used to spend 4 routes x
 // (3 corridors + 18 alternate entries) of searches on it (still running on game day 158 in
 // the browser), and with no main road spawnHouse never placed a house.
 prepare(4004,'test',true,{x:136,y:132});
 assert.equal(run('terrainElevation({x:136,y:132})')>0,true,'the fixture well must stand on a plateau');
 confirm();
 let ticks=0;while(queue.length&&ticks<300){tick();ticks++}
 assert.equal(run('foundingRoadJob'),null,'the border planner must give up on an enclosed plateau within 300 slices');
 assert.equal(run('ensureRoadPlan().every(r=>r.unreachable&&!routeRoads(r.id).length)'),true,'every border route is marked unreachable');
 assert.ok(run("routeRoads('village-main').length")>0,'the village gets its own main street');
 assert.equal(run("new Set(routeRoads('village-main').map(r=>Math.round((Math.atan2(r.b.y-r.a.y,r.b.x-r.a.x)+2*Math.PI)%Math.PI/(Math.PI/4))%4)).size"),2,'two streets cross at the well, like the arterials of a connected village');
 assert.equal(run("routeRoads('village-main').every(r=>!underConstruction(r)&&isPrimaryRoad(r)&&roadRepairSegmentClear(r.a,r.b,r.width,[State.village.wellId],null,true))"),true);
 run('State.clock.day=4;processVillageGrowth()');
 assert.ok(run("autoList('house').length")>=1,'houses are laid along the main street');
 assert.equal(run('ensureVillageMainStreet()'),0,'the street is built once');
 // Terraforming or earthworks change the relief (clearReliefBandCache): the flagged routes are planned again, once.
 run('clearReliefBandCache();processVillageGrowth()');
 assert.ok(run('!!foundingRoadJob'),'a relief change plans the unreachable border routes again');
 ticks=0;while(queue.length&&ticks<300){tick();ticks++}
 assert.equal(run('foundingRoadJob'),null);
 assert.equal(run('ensureRoadPlan().every(r=>r.unreachable)'),true,'the same relief keeps them unreachable');
 run('State.clock.day=7;processVillageGrowth()');
 assert.equal(run('foundingRoadJob'),null,'no replanning while the relief is unchanged');
});
check('clearing the city cancels pending roads without recreating structures',()=>{
 prepare(12345,'plains');confirm();tick();
 run('State.structures=[];State.village={founded:false}');drain();
 assert.equal(run('foundingRoadJob'),null);
 assert.equal(run('State.structures.length'),0);
});
check('spatial slope queries preserve brute-force results and cache invalidation',()=>{
 prepare(77,'plains');
 assert.equal(run("(()=>{const all=reliefLevels().flatMap(l=>reliefEdgeBands(l));for(let x=0;x<=WORLD;x+=1.3)for(let y=0;y<=WORLD;y+=1.7){const p={x,y},bands=all.filter(b=>pointInPolygon(p,b.poly));const kind=bands.some(b=>b.kind==='steep')?'steep':bands.length?'gentle':null;if(terrainSlopeKind(p)!==kind)return false;}return true})()"),true);
 run("State.relief={hills:[]};clearReliefBandCache()");
 assert.equal(run('terrainSlopeKind({x:100,y:100})'),null);
});
console.log(passed+' founding regression checks passed.');
`);
