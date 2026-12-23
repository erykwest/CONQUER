'use strict';
// CIVIL-ROUTES (23/12/2026): the civilians' routes share one obstacle snapshot, keep the answers of
// their segment checks on it, and after a topology change are searched again over several frames
// (old routes stand in until each resident's turn). Runs the navigation module in a sandbox.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const nav=read('src/settlement-population-navigation.js');
const routines=read('src/settlement-population-routines.js');

// ---------- wiring ----------
assert.match(nav,/function sharedPeasantObstacleSnapshot\(/);
assert.match(nav,/function\* findPeasantPathWork[^]*?const obstacleParts=sharedPeasantObstacleSnapshot\(\)/,'grid searches read the shared snapshot');
assert.match(nav,/function roadNetworkPath[^]*?parts=sharedPeasantObstacleSnapshot\(\)[^]*?peasantSegmentClear\(a,p,sourceHouseId,parts\)/,'road routes check their segments on the shared snapshot');
assert.match(nav,/function localRoadConnectorPath[^]*?peasantSegmentClear\(point,anchor,sourceHouseId,sharedPeasantObstacleSnapshot\(\)\)/);
assert.match(nav,/if\(!hard\)return;\s*peasantPathSignature='';\s*retirePeasantPaths\(\);/,'a hard invalidation retires the routes');
for(const fn of ['peasantPath','wellApproachPath','villagerPathBetween','constructionWorkerPath']){
  const body=routines.slice(routines.indexOf('function '+fn+'('));
  const end=body.indexOf('\nfunction ',10);
  const src=body.slice(0,end>0?end:undefined);
  assert.match(src,/if\(peasantRouteDeferred\(key\)\)return peasantPathStale\.get\(key\);/,fn+' defers to the old route');
  assert.match(src,/peasantRouteSpent\(performance\.now\(\)-searchStart\);/,fn+' spends from the frame budget');
}
assert.match(read('src/settlement-app-calendar-ui.js'),/peasantPathCache\.clear\(\);peasantPathStale\.clear\(\);/,'a new game drops the old routes too');

// ---------- behaviour (sandbox) ----------
let now=0,builds=0,work=[];
const sandbox={
  window:{},console,Map,Set,Math,JSON,Number,Object,Array,
  performance:{now:()=>now},
  State:{structures:[{id:'a'}]},
};
vm.createContext(sandbox);
vm.runInContext(nav,sandbox,{filename:'settlement-population-navigation.js'});
// Stubs: count snapshot builds and segment work; a segment is blocked unless its own house is exempted.
vm.runInContext(`
  peasantObstacleSnapshot=()=>{__builds++;return{id:__builds}};
  peasantSegmentClearWork=(a,b,id,parts)=>{__work.push(id);return a.open||id==='own'};
`,Object.assign(sandbox,{__builds:0,__work:work}));
const run=code=>vm.runInContext(code,sandbox);
const snap=()=>run('sharedPeasantObstacleSnapshot()');

// Snapshot rebuild rule: once, then on a navigation change, a structure more, a new list, or 2 s.
const s1=snap(),s2=snap();
assert.equal(s1,s2,'one snapshot between changes');
assert.equal(sandbox.__builds,1);
run('navPerf.navInvalidations=(navPerf.navInvalidations||0)+1');
assert.notEqual(snap(),s1,'rebuilt after a navigation change');
run("State.structures.push({id:'b'})");const s3=snap();
assert.equal(sandbox.__builds,3,'rebuilt with a structure more');
run("State.structures=State.structures.slice()");snap();
assert.equal(sandbox.__builds,4,'rebuilt with a new structure list');
now+=1999;snap();assert.equal(sandbox.__builds,4);
now+=2;snap();assert.equal(sandbox.__builds,5,'rebuilt at the latest every SHARED_OBSTACLES_MS');

// Segment memo: kept on the shared snapshot only; clear-for-everyone is shared, a blocked one is
// re-checked with the walker's own house exempted.
const parts=snap();sandbox.__parts=parts;
work.length=0;
assert.equal(run("peasantSegmentClear({x:0,y:0,open:true},{x:1,y:0},'h1',__parts)"),true);
assert.equal(run("peasantSegmentClear({x:0,y:0,open:true},{x:1,y:0},'h2',__parts)"),true);
assert.deepEqual(work,[null],'a clear segment is checked once, for everyone');
work.length=0;
assert.equal(run("peasantSegmentClear({x:5,y:5},{x:6,y:5},'own',__parts)"),true,'own house exempted');
assert.equal(run("peasantSegmentClear({x:5,y:5},{x:6,y:5},'other',__parts)"),false);
assert.equal(run("peasantSegmentClear({x:5,y:5},{x:6,y:5},null,__parts)"),false);
assert.deepEqual(work,[null,'own','other'],'blocked for everyone: re-checked per exempted house, not for null');
work.length=0;
run("peasantSegmentClear({x:0,y:0,open:true},{x:1,y:0},'h1',{other:true})");
assert.deepEqual(work,['h1'],'another snapshot (or none): no memo');
run('navPerf.navInvalidations++');const fresh=snap();sandbox.__fresh=fresh;work.length=0;
run("peasantSegmentClear({x:0,y:0,open:true},{x:1,y:0},'h1',__fresh)");
assert.deepEqual(work,[null],'the memo goes with the snapshot');

// Frame budget: after the routes are retired, past ROUTE_BUDGET_MS in a window a resident with an
// old route keeps it; one without searches anyway; a new window opens the budget again.
run("peasantPathCache.set('r1',['old1']);peasantPathCache.set('r2',['old2']);retirePeasantPaths()");
assert.equal(run('peasantPathCache.size'),0);
assert.equal(run("peasantPathStale.get('r1')[0]"),'old1');
now+=100;
assert.equal(run("peasantRouteDeferred('r1')"),false,'budget open: search');
run('peasantRouteSpent(ROUTE_BUDGET_MS)');
assert.equal(run("peasantRouteDeferred('r2')"),true,'budget spent: the old route stands in');
assert.equal(run("peasantRouteDeferred('new')"),false,'no old route: search anyway');
now+=run('ROUTE_BUDGET_WINDOW_MS')+1;
assert.equal(run("peasantRouteDeferred('r2')"),false,'a new window: search again');
run('retirePeasantPaths()');
assert.equal(run("peasantPathStale.get('r1')[0]"),'old1','an empty cache does not wipe the stand-ins');

console.log('Civil routes regression: PASS (shared snapshot, segment memo, spread re-routing)');
