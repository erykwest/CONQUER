'use strict';
// Main roads planned while the village name is typed (planFoundingRoadsAhead): same roads as when
// they are planned after the confirmation, nothing touched before it, dropped on cancel. Also the
// incremental woodland layouts (trimForestLayouts) against a cold rebuild.
const fs=require('node:fs');
const harness=fs.readFileSync(__dirname+'/urban-regression.cjs','utf8').split('let passed=0;')[0];
eval(harness+`
const queue=[];
sandbox.setTimeout=fn=>{queue.push(fn);return queue.length};
run("function markDirty(){};function renderUI(){};let draws=0;function draw(){draws++}");
run(moduleFile('placement'));
run(moduleFile('storage-yard'));
const app=moduleFile('app');
run(app.slice(app.indexOf("document.getElementById('confirmVillageBtn').onclick"),app.indexOf("document.getElementById('cancelVillageBtn').onclick")));
run("document.getElementById('foundVillageModal').classList??={add(){},remove(){}};document.getElementById('villageNameInput').focus=()=>{}");
let passed=0;
function check(name,body){body();passed++;console.log('PASS '+name)}
function prepare(seed,biome){
 queue.length=0;
 run("foundingRoadJob=null;foundingDraft=null;clearForestLayoutCache();State.seed="+seed+";State.biome='"+biome+"';State.structures=[];State.village={};State.environment=[];State.relief=null;clearReliefBandCache()");
 run('ensureStaticLandscape()');
 run("State.structures=[{id:'well',type:'well',x:100,y:100}];State.clock.day=0;invalidateNavigation()");
}
const tick=()=>queue.shift()();
const drain=()=>{let n=0;while(queue.length){assert.ok(n++<20000,'planning must finish');tick()}return n};
const open=()=>{run('openVillageModal(State.structures[0])');doc.getElementById('villageNameInput').value='New town'};
const confirm=()=>run("draws=0;document.getElementById('confirmVillageBtn').onclick()");
const roads=()=>run("JSON.stringify({roads:roadList().map(r=>[r.routeId,r.routeSeq,r.a,r.b]),bridges:State.structures.filter(s=>s.primaryBridgeFor).map(s=>[s.a,s.b]),yard:State.structures.filter(s=>s.type==='storageYard').map(s=>[s.x,s.y]),plan:ensureRoadPlan().map(r=>[r.id,r.edge,r.target,r.connected,!!r.unreachable]),holes:State.environment.map(f=>f.holes?.length||0)})");
for(const [seed,biome] of [[12345,'plains'],[4242,'forest'],[77,'hills']])check('same roads planned ahead, half ahead or afterwards on '+biome,()=>{
 // Afterwards (no draft).
 prepare(seed,biome);run("State.pendingWellId='well'");doc.getElementById('villageNameInput').value='New town';confirm();drain();
 const expected=roads();assert.ok(JSON.parse(expected).roads.length>0);
 // Fully ahead: State untouched until the name is confirmed, then no search is left.
 prepare(seed,biome);
 const before=run('JSON.stringify([State.structures,State.village,State.environment.map(f=>f.holes?.length||0)])');
 open();drain();
 assert.equal(run('JSON.stringify([State.structures,State.village,State.environment.map(f=>f.holes?.length||0)])'),before,'planning ahead must not touch the game');
 assert.equal(run('foundingRoadsReady(State.structures[0])'),true);
 run('globalThis.__searches=0;globalThis.__search=findRoadRepairWork;findRoadRepairWork=function*(...a){__searches++;return yield* __search(...a)}');
 confirm();
 assert.equal(run('roadList().length'),0,'roads are laid by the job, not inside the name handler');
 assert.equal(run('draws'),0,'one redraw, with the roads');
 drain();
 assert.equal(run('__searches'),0,'no path is searched again after the confirmation');
 run('findRoadRepairWork=__search');
 assert.equal(roads(),expected);
 assert.ok(run('draws')>=1);
 // Confirmed half way: the search goes on from where it was.
 prepare(seed,biome);open();
 const total=(()=>{let n=0;while(n<3&&queue.length){tick();n++}return n})();
 confirm();drain();
 assert.equal(roads(),expected,'confirmed after '+total+' slices');
});
check('cancelling the name drops the plan',()=>{
 prepare(12345,'plains');open();tick();
 run('closeVillageModal();State.structures=[]');drain();
 assert.equal(run('foundingDraft'),null);
 assert.equal(run('roadList().length'),0);assert.equal(run('State.village.founded'),undefined);
});
check('a building placed before the confirmation is still avoided',()=>{
 prepare(12345,'plains');open();drain();
 run("State.structures.push({id:'new-building',type:'barracks',x:100,y:90,w:4,h:4,angle:0});invalidateNavigation()");
 confirm();drain();
 assert.equal(run('ensureRoadPlan().filter(r=>arterialRouteContinuous(r.id)).length'),4);
 assert.equal(run('roadList().every(r=>roadRepairSegmentClear(r.a,r.b,r.width,[State.village.wellId],null,true))'),true);
});
check('a changed landscape drops a stale plan',()=>{
 prepare(12345,'plains');open();drain();
 run('environmentRevision++');assert.equal(run('foundingRoadsReady(State.structures[0])'),false);
 confirm();drain();assert.equal(run('ensureRoadPlan().filter(r=>arterialRouteContinuous(r.id)).length'),4);
});
check('woodland layouts after the road grooves equal a cold rebuild',()=>{
 prepare(4242,'forest');
 const layouts='JSON.stringify(State.environment.filter(f=>f.type==="forest").map(f=>[forestTreeLayout(f),forestShrubLayout(f)]))';
 const first=run(layouts);open();drain();confirm();drain();
 const trimmed=run(layouts);assert.notEqual(trimmed,first,'the roads must cut grooves in this wood');
 run('clearForestLayoutCache()');assert.equal(run(layouts),trimmed);
});
console.log(passed+' founding-ahead regression checks passed.');
`);
