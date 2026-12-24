'use strict';
// Every main road keeps a deck on every river it crosses, on the square map and on a hex territory: (1) after a repair, when
// the new route crosses where the old one did; (2) when a vertex of the route stands exactly on the centreline of the river;
// (3) when two routes share a deck and one of them is rebuilt. The fords are counted here, not by the code under test.
const fs=require('node:fs');
const base=fs.readFileSync(__dirname+'/urban-regression.cjs','utf8').split('let passed=0;')[0];
function hexApi(){
  const S=require('../src/regional-local-shape.js'),R=10,W=Math.sqrt(3)*R;
  const hex=(cx,cy)=>Array.from({length:6},(_,i)=>{const a=Math.PI/180*(60*i-90);return{x:cx+R*Math.cos(a),y:cy+R*Math.sin(a)}});
  const shape=S.create({polygon:hex(0,0),neighbors:[[W,0],[W/2,1.5*R],[-W/2,1.5*R],[-W,0],[-W/2,-1.5*R],[W/2,-1.5*R]]
    .map(([x,y],i)=>({id:'n'+i,terrain:'t'+i,biome:'plains',polygon:hex(x,y)}))});
  return{...S,current:()=>shape,worldSize:()=>shape.world};
}
const body=String.raw`
const failures=[];
const check=(name,body)=>{try{body();console.log('PASS '+map+': '+name)}catch(e){failures.push(name);console.log('FAIL '+map+': '+name+' - '+e.message.split('\n')[0])}};
run(${JSON.stringify(`
function qaCrossings(roads){                       // where the roads cut the centreline, a shared vertex once
  const out=[];
  for(const r of roads)for(const f of State.environment)for(let i=1;i<f.points.length;i++){
    const a=r.a,b=r.b,u=f.points[i-1],v=f.points[i],rx=b.x-a.x,ry=b.y-a.y,sx=v.x-u.x,sy=v.y-u.y,den=rx*sy-ry*sx;if(Math.abs(den)<1e-9)continue;
    const qx=u.x-a.x,qy=u.y-a.y,t=(qx*sy-qy*sx)/den,w=(qx*ry-qy*rx)/den;
    if(t>=0&&t<1&&w>=0&&w<1)out.push({x:a.x+t*rx,y:a.y+t*ry});
  }
  return out;
}
function qaFords(roads){return qaCrossings(roads).filter(p=>!State.structures.some(s=>s.type==='bridge'&&s.a&&s.b&&pointSegmentDistance(p,s.a,s.b)<.8))}
function qaMap(points){
  State.seed=777;State.relief={hills:[]};clearReliefBandCache();State.structures=[{id:'well',type:'well',x:WORLD/2,y:WORLD/2}];
  State.village={founded:true,wellId:'well'};State.environment=[{id:'water',type:'river',width:3.2,points}];invalidateNavigation();ensureRoadPlan();
}
function qaBuild(id){const r=State.village.roadPlan.find(r=>r.id===id);r.planningToBorder=true;rebuildArterialRoute(id,[]);delete r.planningToBorder;r.connected=arterialRouteContinuous(id);return routeRoads(id)}
// Towers built over a route, with the calls addStructure makes: the number of road pieces they take away.
function qaTowers(list){
  const roads=[];for(const t of list){const tower={type:'tower',shape:'round',level:1,...t};roads.push(...removeOverlappingAuto(tower).roads);State.structures.push(tower)}
  repairDisplacedRoads(roads,null);return roads.length;
}
function qaTower(id,at){
  const list=routeRoads(id),s=list[Math.min(list.length-1,Math.floor(list.length*at))],l=dist(s.a,s.b);
  return qaTowers([{id:'T'+at,r:1,x:(s.a.x+s.b.x)/2-(s.b.y-s.a.y)/l*.6,y:(s.a.y+s.b.y)/2+(s.b.x-s.a.x)/l*.6}]);
}
const qaOrphans=()=>State.structures.filter(s=>s.primaryBridgeFor&&!State.structures.some(r=>r.id===s.primaryBridgeFor)).length;
`)});
const W=run('WORLD'),J=JSON.stringify,fords=roads=>run('qaFords('+roads+').map(p=>p.x.toFixed(1)+","+p.y.toFixed(1)).join(" ")');
// A winding river 18U east of the well, from edge to edge, off the 0.5U lattice of the search.
const winding=Array.from({length:41},(_,i)=>({x:W/2+18.13+2*Math.sin(i*.7),y:i*W/40}));
const crossing=points=>{run('qaMap('+J(points)+')');return run('State.village.roadPlan.map(r=>r.id)').filter(id=>{run('qaMap('+J(points)+')');return run('qaCrossings(qaBuild('+J(id)+')).length')>0})};
check('a repaired main road keeps its bridge',()=>{
  const id=crossing(winding)[0];assert.ok(id,'a route crosses the river');
  for(const at of [.75,.9]){
    run('qaMap('+J(winding)+');qaBuild('+J(id)+')');assert.equal(run('qaFords(routeRoads('+J(id)+')).length'),0,'a bridge before the repair');
    assert.ok(run('qaTower('+J(id)+','+at+')')>0,'the tower displaces the road');
    assert.equal(run('arterialRouteContinuous('+J(id)+')'),true,'the road is repaired');
    assert.equal(fords('routeRoads('+J(id)+')'),'','no ford after the repair, tower at '+at);
    assert.equal(run('qaOrphans()'),0,'no deck without its road');
  }
  // The piece that owns the deck is the one taken away: a tower on the bank, over its end.
  run('qaMap('+J(winding)+');qaBuild('+J(id)+')');
  assert.ok(run("(()=>{const d=State.structures.find(s=>s.primaryBridgeFor),r=State.structures.find(s=>s.id===d.primaryBridgeFor),l=dist(r.a,r.b);return qaTowers([{id:'O',r:1,x:r.b.x-(r.b.y-r.a.y)/l*.9,y:r.b.y+(r.b.x-r.a.x)/l*.9}])})()")>0);
  assert.equal(run('arterialRouteContinuous('+J(id)+')'),true);assert.equal(fords('routeRoads('+J(id)+')'),'','a deck for the new piece');assert.equal(run('qaOrphans()'),0,'the old deck went with its road');
});
check('a vertex exactly on the centreline is still a crossing, with its bridge',()=>{
  // River points on the lattice of the search, a tower on the straight line that forces the search.
  const lattice=Array.from({length:81},(_,i)=>{const y=i*W/80;return{x:Math.round((W/2+18+(y-W/2)*.2)*2)/2,y:Math.round(y*2)/2}});
  let seen=0;
  for(const id of run('qaMap('+J(lattice)+');State.village.roadPlan.map(r=>r.id)')){
    run('qaMap('+J(lattice)+')');
    run("(()=>{const r=State.village.roadPlan.find(r=>r.id==="+J(id)+"),c=WORLD/2,d=Math.hypot(r.target.x-c,r.target.y-c);State.structures.push({id:'T',type:'tower',shape:'round',r:2,level:1,x:c+(r.target.x-c)/d*14,y:c+(r.target.y-c)/d*14});invalidateNavigation()})()");
    const n=run('qaCrossings(qaBuild('+J(id)+')).length');seen+=n;
    assert.equal(fords('routeRoads('+J(id)+')'),'','no ford on '+id);
    const pts='[routeRoads('+J(id)+')[0].a,...routeRoads('+J(id)+').map(r=>r.b)]';
    assert.equal(run('finishRoadWork(polylineRiverCrossingsWork('+pts+'))'),n,'the search counts every crossing of '+id);
  }
  assert.ok(seen>0,'some route crosses the river');
  // The function itself: through a vertex once, touching the line without passing no crossing at all.
  const count=points=>run('State.environment[0].points=[{x:100,y:0},{x:100,y:100},{x:100,y:200}];finishRoadWork(polylineRiverCrossingsWork('+J(points)+'))');
  assert.equal(count([{x:95,y:50},{x:100,y:50},{x:105,y:50}])%2,1,'through a vertex on the line');
  assert.equal(count([{x:95,y:100},{x:100,y:100},{x:105,y:100}])%2,1,'through a vertex on a vertex of the river');
  assert.equal(count([{x:95,y:50},{x:100,y:50},{x:95,y:55}])%2,0,'to the line and back');
});
check('a road that crosses on the deck of another route gets its own when that route moves away',()=>{
  const plan=run('State.village.roadPlan.map(r=>r.id)'),id=crossing(winding)[0],other=plan.find(p=>p!==id),S="State.structures.filter(s=>s.id==='S')";
  run('qaMap('+J(winding)+');qaBuild('+J(id)+')');
  run("(()=>{globalThis.P=qaCrossings(routeRoads("+J(id)+"))[0];const r={id:'S',type:'road',auto:true,roadClass:'arterial',routeId:"+J(other)+",routeSeq:0,a:{x:P.x-3,y:P.y-.2},b:{x:P.x+3,y:P.y+.2},width:.62};State.structures.push(r);autoPrimaryRoadBridges(r)})()");
  assert.equal(run("State.structures.filter(s=>s.primaryBridgeFor==='S').length"),0,'the deck is shared');assert.equal(fords(S),'','and spans both');
  // Towers along the bank, before the old crossing: the first route has to go round them.
  run("qaTowers([-3,-2,-1,0,1,2,3].map(k=>({id:'B'+k,r:1.6,x:P.x-7,y:P.y+k*3})))");
  const moved=run("(()=>{const p=qaCrossings(routeRoads("+J(id)+"))[0];return p?Math.hypot(p.x-P.x,p.y-P.y):-1})()");
  assert.ok(moved>1.2,'the first route crosses further away than a deck is wide: '+moved.toFixed(1));
  assert.equal(fords('routeRoads('+J(id)+')'),'','with a bridge of its own');assert.equal(fords(S),'','the other road still has one');
});
return failures.length;`;
let failed=0;
for(const map of ['square','hex']){
  const harness=map==='hex'?base.replace("for(const n of ['core',","sandbox.window.ConquerLocalShape=hexApi();\nfor(const n of ['core',"):base;
  if(map==='hex'&&harness===base)throw Error('the harness no longer loads the core as expected');
  failed+=new Function('require','__dirname','hexApi','map',harness+body)(require,__dirname,hexApi,map);
}
if(failed){console.error(failed+' failed');process.exit(1)}
console.log('Main roads and river bridges: PASS');
