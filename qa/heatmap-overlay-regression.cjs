'use strict';
// URB-HEAT-02: heatmap overlay sources come from the live structures; the grid covers the
// settlement and reads the expected gradients. Read-only: structures are never changed.
const assert=require('assert');
const HM=require('../src/settlement-urban-heatmaps.js');
const O=require('../src/settlement-heatmap-overlay.js');
const well={id:'w',type:'well',x:100,y:100};
const structures=[well,
  {id:'r1',type:'road',a:{x:100,y:100},b:{x:130,y:100}},
  {id:'f1',type:'field',points:[{x:125,y:120},{x:131,y:120},{x:131,y:126},{x:125,y:126}]},
  {id:'q',type:'quarry',x:70,y:130},
  {id:'k',type:'tower',x:80,y:75},
  {id:'m',type:'market',x:104,y:96},
  {id:'h1',type:'house',x:103,y:103,socialTier:3,densityLevel:2},
  {id:'h2',type:'house',x:124,y:104,shopKind:'blacksmith',socialTier:2},
  {id:'gone',type:'market',x:0,y:0,destroyed:true}];
const frozen=JSON.stringify(structures);
const src=O.sourcesFrom(structures);
const kinds=k=>src.filter(s=>s.kind===k);
assert.strictEqual(kinds('plaza').length,1,'well → plaza');
assert.strictEqual(kinds('road').length,10,'30U road → one source every 3U');
assert.deepStrictEqual(kinds('workplace').map(s=>[s.x,s.y]),[[128,123]],'field centre');
assert.strictEqual(kinds('industry').length,1,'quarry → industry');
assert.strictEqual(kinds('castle').length,1);assert.strictEqual(kinds('guard').length,1,'tower → castle + guard');
assert.strictEqual(kinds('market').length,1,'destroyed structures ignored');
assert.strictEqual(kinds('workshop').length,1,'shop house → workshop');
assert.ok(src.every(s=>HM.LANDMARKS[s.kind]),'every source kind is a known landmark');
assert.ok(O.sourcesFrom([{type:'watermill',x:1,y:1},{type:'foo',x:2,y:2}],{isIndustry:s=>s.type==='foo'}).length===2,'isIndustry hook');
const ext=O.extentOf(structures);
assert.ok(ext.originX<=103-12&&ext.originX+ext.width*ext.cellSize>=124+12,'extent covers houses with margin');
assert.strictEqual(O.extentOf([{type:'road',a:{x:0,y:0},b:{x:1,y:1}}]),null,'no settlement, no grid');
const huge=O.extentOf([{type:'house',x:0,y:0},{type:'house',x:2000,y:2000}]);
assert.ok(huge.width*huge.height<=65536&&huge.cellSize>2,'large settlements coarsen the cells');
const g=O.buildGrid(HM,structures);
const at=(ch,x,y)=>HM.sample(g,x,y)[ch];
assert.ok(at('prestige',100,100)>at('prestige',100,130),'prestige peaks at the well');
assert.ok(at('demandL1',128,123)>at('demandL1',100,135),'fields raise L1 demand');
assert.ok(at('prestige',70,130)<at('prestige',100,130),'industry lowers prestige');
assert.ok(at('security',80,75)>at('security',120,120),'castle guards raise security');
for(const [k,[lo,hi]] of Object.entries(g.range))assert.ok(lo<=hi&&lo>=0&&hi<=1,k+' range');
assert.strictEqual(JSON.stringify(structures),frozen,'structures untouched');
assert.deepStrictEqual(O.MODES.slice(0,1),['off']);
console.log('heatmap-overlay-regression PASS ('+src.length+' sources, grid '+g.width+'x'+g.height+')');
