#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {planChanges,resolveTargets,formatOutput,REGISTRY_SOURCES,COST,entryCost,shardIds,familyTimes}=require('./asset-audit-scope.cjs');
const root=path.resolve(__dirname,'..');
const mode=diff=>planChanges(diff).mode;
assert.equal(mode('M\tsrc/assets/forest/tree_01_tonda.svg\n'),'incremental');
assert.deepEqual(planChanges('M\tsrc/assets/forest/tree_01_tonda.svg\n').sources,
  ['src/assets/forest/tree_01_tonda.svg']);
assert.equal(mode('M\tsrc/assets/industry-models.js\n'),'incremental');
assert.equal(mode('M\tsrc/assets/animal-models.js\nM\tdocs/CI.md\n'),'incremental');
assert.equal(mode('M\tsrc/assets/bushes/bush_01_tondo.svg\nM\tsrc/assets/heraldry/her1.svg\n'),'incremental');
assert.equal(mode('M\tsrc/assets/sounds/freesound_community-market-74496.mp3\n'),'skip');
assert.equal(mode('M\tdocs/CI.md\n'),'skip');
assert.equal(mode('M\tsrc/assets/architecture/gate_portal.png\n'),'full');
assert.equal(mode('M\tsrc/assets/wood-fort-models.js\n'),'full');
assert.equal(mode('M\tindex.html\n'),'full');
// Interface-only changes: gallery smoke, no visual audit.
const uiPatch='--- a/index.html\n+++ b/index.html\n@@ -1 +1 @@\n-<aside id="policy" class="panel"><h2>Settlement</h2>\n+<section class="profile-section" id="profileGovernance" hidden>\n';
const plan=(d,p)=>planChanges(d,{indexHtmlPatch:p}).mode;
assert.equal(plan('M\tindex.html\nM\tsrc/settlement-heraldry.js\nM\tsrc/settlement.css\nM\tsrc/ui/theme.css\nM\tdocs/context/STATUS.md\n',uiPatch),'smoke');
assert.equal(plan('M\tsrc/ui/shell.js\n'),'smoke');
assert.equal(plan('M\tindex.html\n',uiPatch+'+<script src="./src/new.js"></script>\n'),'full');
assert.equal(plan('M\tindex.html\n',uiPatch+'-<link rel="stylesheet" href="./src/x.css">\n'),'full');
assert.equal(plan('M\tindex.html\n',uiPatch+'+<canvas id="x"></canvas>\n'),'full');
assert.equal(plan('M\tindex.html\n',''),'full');
assert.equal(plan('A\tsrc/ui/new.js\n'),'full');
assert.equal(plan('M\tsrc/ui/theme.css\nM\tsrc/settlement-world3d.js\n'),'full');
assert.equal(plan('M\tsrc/ui/theme.css\nM\tsrc/assets/industry-models.js\n'),'incremental');
assert.match(formatOutput(planChanges('M\tsrc/ui/theme.css\n')),/visual_needed=true\naudit_mode=smoke/);
// Shards: every entry exactly once, the levels of a variant together, equal measured time.
// A catalogue shaped like the real one: one tower family worth half of the work, 650 cheap views.
const states=n=>[{id:'3d'},...Array.from({length:n},(_,i)=>({id:'s'+i}))],big=[];
for(let i=0;i<650;i++)big.push({id:'model:m'+i,category:'C'+(i%9),family:'f'+(i%40),kind:'model',levelGroup:null,states:null});
const castles=(family,n,captures)=>{for(let i=0;i<n;i++)big.push({id:'castle:'+family+'-'+i,category:'Fortificazioni',family,kind:'castle',
  // Every third variant exists in two levels, listed far apart in the catalogue.
  levelGroup:family+'#'+(i%3===0&&i>=n/2?i-3*Math.floor(n/6):i),states:states(captures+i%3)})};
castles('Mura',36,7);castles('Torri',84,8);castles('Porte',13,10);castles('Torri su bordo collina',27,1);
const N=6,shards=Array.from({length:N},(_,i)=>shardIds(big,i,N)),byId=new Map(big.map(x=>[x.id,x]));
assert.deepEqual(shards.flat().sort(),big.map(x=>x.id).sort(),'every entry in exactly one shard');
const where=new Map(shards.flatMap((ids,i)=>ids.map(id=>[id,i])));
const levels=new Map();for(const x of big)if(x.levelGroup)levels.set(x.levelGroup,[...(levels.get(x.levelGroup)||[]),x.id]);
assert.ok([...levels.values()].filter(g=>g.length>1).length>=10,'the fixture must contain variants with more levels');
for(const [g,ids] of levels)assert.equal(new Set(ids.map(id=>where.get(id))).size,1,'levels of one variant split across shards: '+g);
// A family is split only where a cut falls: its shards are neighbours, and never more than it needs.
for(const f of new Set(big.map(x=>x.family))){
  const at=[...new Set(big.filter(x=>x.family===f).map(x=>where.get(x.id)))].sort();
  assert.equal(at.at(-1)-at[0]+1,at.length,'family scattered: '+f+' in '+at);
}
const seconds=shards.map((ids,i)=>ids.reduce((a,id)=>a+entryCost(byId.get(id)),0)+(i===N-1?COST.gallery:0));
const mean=seconds.reduce((a,b)=>a+b,0)/N;
assert.ok(Math.max(...seconds)<mean*1.1&&Math.min(...seconds)>mean*.9,'unbalanced shards (s): '+seconds.map(Math.round));
// A capture weighs its measured seconds; a 3D mesh, a model or a file almost nothing.
assert.equal(entryCost({category:'X',family:'Y',kind:'castle',states:states(2)}).toFixed(2),(2*COST.capture+COST.view).toFixed(2));
assert.equal(entryCost({category:'X',family:'Y',kind:'model',states:null}),COST.view);
assert.ok(COST.capture>20*COST.view);
assert.deepEqual(shardIds(big,0,1),big.map(x=>x.id).sort());
// The gallery test, counted in the last shard, must run there; the matrix must list every shard.
const workflow=fs.readFileSync(path.join(root,'.github/workflows/asset-lab-regression.yml'),'utf8');
const matrix=JSON.parse(/'list=(\["1\/[^']+\])'/.exec(workflow)[1]);
assert.deepEqual(matrix,matrix.map((_,i)=>(i+1)+'/'+matrix.length),'the matrix must cover the whole catalogue');
assert.ok(workflow.includes("matrix.shard == '"+matrix.at(-1)+"'\n        run: node qa/asset-catalog-browser.mjs"),'the gallery test runs in the last shard');
// The audit engine itself says which entries it compares: same variant, other level.
const engine={window:{ConquerAssetCatalog:{items:[
  {id:'castle:a1',kind:'castle',mesh:{},spec:{type:'gate',level:1}},{id:'castle:a2',kind:'castle',mesh:{},spec:{type:'gate',level:2}},
  {id:'castle:b2',kind:'castle',mesh:{},spec:{type:'gate',small:true,level:2}},{id:'castle:c',kind:'castle',mesh:{},spec:{type:'pit'}},
  {id:'model:m',kind:'model'}]}},document:{getElementById:()=>null}};
vm.runInNewContext(fs.readFileSync(path.join(root,'src/asset-audit.js'),'utf8'),engine);
const [a1,a2,b2,c,m]=engine.window.ConquerAssetAudit.catalog().map(x=>x.levelGroup);
assert.ok(a1&&a1===a2&&b2&&b2!==a1&&c===null&&m===null,'levelGroup joins the levels of one variant only');
// Measured times in the report.
assert.deepEqual(familyTimes([
  {id:'model:m',category:'C',family:'F',kind:'model',state:null,ms:40},
  {id:'castle:a',category:'T',family:'G',kind:'castle',state:'3d',ms:100},
  {id:'castle:a',category:'T',family:'G',kind:'castle',state:'intact',ms:2000},
  {id:'castle:b',category:'T',family:'G',kind:'castle',state:'intact',ms:3000},
  {id:'castle:b',category:'T',family:'G',kind:'castle',state:'cutaway'}]),[
  {family:'T|G',captures:3,views:1,entries:2,seconds:5.1,secondsPerCapture:1.67},
  {family:'C|F',captures:0,views:1,entries:1,seconds:0,secondsPerCapture:null}]);
assert.throws(()=>shardIds(big,4,4));
assert.equal(mode('M\tsrc/settlement-castle3d.js\n'),'full');
assert.equal(mode('M\tqa/asset-audit.mjs\n'),'full');
assert.equal(mode('M\t.github/workflows/asset-lab-regression.yml\n'),'full');
assert.equal(mode('M\tsrc/assets/industry-models.js\nM\tsrc/settlement-world3d.js\n'),'full');
assert.equal(mode('A\tsrc/assets/forest/new_tree.svg\n'),'full');
assert.equal(mode('D\tsrc/assets/forest/tree_01_tonda.svg\n'),'full');
assert.equal(mode('R100\tsrc/assets/forest/a.svg\tsrc/assets/forest/b.svg\n'),'full');
assert.equal(mode('T\tsrc/assets/forest/tree_01_tonda.svg\n'),'full');
assert.equal(mode(''),'full');
assert.equal(mode('unknown data'),'full');
assert.equal(mode(['a','b','c','d','e'].map(s=>'M\tsrc/assets/forest/'+s+'.svg').join('\n')+'\n'),'full');
assert.ok(Object.keys(REGISTRY_SOURCES).length>=6,'model source inventory must remain meaningful');
assert.match(formatOutput(planChanges('M\tsrc/assets/forest/tree_01_tonda.svg\n')),/visual_needed=true/);
assert.match(formatOutput(planChanges('M\tdocs\/CI.md\n')),/visual_needed=false/);
const cat=[
  {id:'file:src/assets/forest/tree_01_tonda.svg',source:'src/assets/forest/tree_01_tonda.svg',kind:'file',family:'forest'},
  {id:'model:ConquerIndustryModels:quarry',source:'src/assets/industry-models.js',kind:'model',family:'Industrie'},
  {id:'model:ConquerIndustryModels:loggingCamp',source:'src/assets/industry-models.js',kind:'model',family:'Industrie'},
  {id:'model:ConquerScatterModel:rock',source:'src/assets/scatter-model.js',kind:'model',family:'Rocce'},
  {id:'model:ConquerScatterModel:barrel',source:'src/assets/scatter-model.js',kind:'model',family:'Arredi'}
];
const baseline={
  'model:ConquerIndustryModels:quarry|':{signature:[]},
  'model:ConquerIndustryModels:loggingCamp|':{signature:[]},
  'model:ConquerScatterModel:rock|':{signature:[]},
  'model:ConquerScatterModel:barrel|':{signature:[]}
};
assert.deepEqual(resolveTargets(cat,['src/assets/forest/tree_01_tonda.svg'],baseline).ids,
  ['file:src/assets/forest/tree_01_tonda.svg']);
assert.deepEqual(resolveTargets(cat,['src/assets/industry-models.js'],baseline).ids,
  ['model:ConquerIndustryModels:loggingCamp','model:ConquerIndustryModels:quarry']);
assert.deepEqual(resolveTargets(cat,['src/assets/scatter-model.js'],baseline).ids,
  ['model:ConquerScatterModel:barrel','model:ConquerScatterModel:rock']);
assert.equal(resolveTargets(cat,['src/assets/architecture/gate_portal.png'],baseline).mode,'full');
assert.equal(resolveTargets(cat,['src/assets/forest/tree_99_deleted.svg'],baseline).mode,'full');
assert.equal(resolveTargets(cat,['src/assets/industry-models.js'],{
  ...baseline,'model:ConquerIndustryModels:deleted|':{signature:[]}}).mode,'full');
assert.equal(resolveTargets(cat,['src/assets/industry-models.js'],{}).mode,'full');
assert.equal(resolveTargets(cat,[],baseline).mode,'full');
assert.equal(resolveTargets([],['src/assets/industry-models.js'],baseline).mode,'full');
console.log('PASS Asset Lab P2.1: isolated images/registries, grouped sources, full fallback on unknown/add/delete/rename/shared changes, reviewed catalog mapping and disappeared models.');
