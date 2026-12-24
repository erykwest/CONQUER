'use strict';
// Hex territories against rules written for the 200U square map: the border reachability proof
// (borderReachabilityWork) must know 'hex:<id>' edges, and the guaranteed pond with its dry plot
// (ensureSettlementFreshwater) must stay inside the buildable cell, not in its bounding square.
const fs=require('node:fs');
const harness=fs.readFileSync(__dirname+'/urban-regression.cjs','utf8').split('let passed=0;')[0]
  .replace("for(const n of ['core',","sandbox.window.ConquerLocalShape=hexApi();\nfor(const n of ['core',");
function hexApi(){
  const S=require('../src/regional-local-shape.js'),R=10,W=Math.sqrt(3)*R;
  const hex=(cx,cy)=>Array.from({length:6},(_,i)=>{const a=Math.PI/180*(60*i-90);return{x:cx+R*Math.cos(a),y:cy+R*Math.sin(a)}});
  const shape=S.create({polygon:hex(0,0),neighbors:[[W,0],[W/2,1.5*R],[-W/2,1.5*R],[-W,0],[-W/2,-1.5*R],[W/2,-1.5*R]]
    .map(([x,y],i)=>({id:'n'+i,terrain:'t'+i,biome:'plains',polygon:hex(x,y)}))});
  return{...S,current:()=>shape,worldSize:()=>shape.world};
}
eval(harness+`
let passed=0;
function check(name,body){body();passed++;console.log('PASS '+name)}
const EDGES="localShape().sectors.map(s=>'hex:'+s.id)";
check('the harness really runs on a hex map',()=>{
 assert.equal(run('WORLD'),240);assert.equal(run(EDGES+'.length'),6);
});
check('open ground reaches all six hex borders',()=>{
 run("State.structures=[];State.environment=[];State.relief=null");
 assert.equal(run("finishRoadWork(borderReachabilityWork({x:WORLD/2,y:WORLD/2},"+EDGES+")).size"),6);
});
check('an enclosed well reaches no hex border',()=>{
 run("globalThis.qaBlocked=primaryRoadTerrainBlocked;primaryRoadTerrainBlocked=p=>{const d=Math.hypot(p.x-WORLD/2,p.y-WORLD/2);return d>20&&d<23}");
 try{assert.equal(run("finishRoadWork(borderReachabilityWork({x:WORLD/2,y:WORLD/2},"+EDGES+")).size"),0)}
 finally{run("primaryRoadTerrainBlocked=qaBlocked")}
});
check('the guaranteed pond and its dry plot lie inside the hex cell',()=>{
 for(let seed=1;seed<=60;seed++){
  run("State.seed="+seed+";State.biome='plains';globalThis.qaEnv=[];ensureSettlementFreshwater(qaEnv)");
  assert.equal(run("qaEnv.length"),1,'a pond is added on dry land, seed '+seed);
  assert.equal(run("qaEnv[0].points.every(p=>inBuildZone(p))&&inBuildZone({x:qaEnv[0].x+6,y:qaEnv[0].y},-2)"),true,'pond inside the cell, seed '+seed);
 }
});
console.log(passed+' hex founding border checks passed');
`);
