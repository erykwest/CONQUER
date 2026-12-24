'use strict';
// Rules of the game written for the 200U square map, on a hex territory: bushes and travellers stop at the border of the
// territory, not at the square canvas around it, and a match is not recorded for a viewer that could only lay it on a square.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replace(/\r\n/g,'\n');
const S=require('../src/regional-local-shape.js'),R=10,W=Math.sqrt(3)*R;
const hex=(cx,cy)=>Array.from({length:6},(_,i)=>{const a=Math.PI/180*(60*i-90);return{x:cx+R*Math.cos(a),y:cy+R*Math.sin(a)}});
const shape=S.create({polygon:hex(0,0),neighbors:[[W,0],[W/2,1.5*R],[-W/2,1.5*R],[-W,0],[-W/2,-1.5*R],[W/2,-1.5*R]]
  .map(([x,y],i)=>({id:'n'+i,terrain:'sea',biome:'sea',polygon:hex(x,y)}))});
let n=0;const check=(name,body)=>{body();n++;console.log('PASS '+name)};

check('bushes of coasts, cliffs and woodland edges ask the border of the territory',()=>{
  const coast=read('src/settlement-coast.js'),land=read('src/settlement-landscape.js');
  assert.equal([...(coast+land).matchAll(/const blocked=p=>!inWorldZone\(p,-1\)\|\|/g)].length,3);
  assert.ok(!/p\.x>199|p\.x>WORLD-1\|\|p\.y>WORLD-1/.test(coast+land),'a fixed limit is left');
});
check('with no land entry, travellers start on the border of the territory; the square map is unchanged',()=>{
  const src=read('src/settlement-migration.js').match(/  function entryNear\(p\)\{\n[\s\S]*?\n  \}\n/)[0];
  const entry=(local,world,p)=>vm.runInNewContext(src+';entryNear('+JSON.stringify(p)+')',{State:{village:{borderEntries:[]}},WORLD:world,localShape:()=>local});
  for(let a=0;a<6.28;a+=.4){
    const c=shape.world/2,p={x:c+30*Math.cos(a),y:c+30*Math.sin(a)},q=entry(shape,shape.world,p);
    assert.ok(Math.abs(S.geometry.signedDistance(q,shape.outer))<1e-6,'on the border');
    assert.ok(Math.hypot(q.x-p.x,q.y-p.y)<=S.geometry.ringDistance(p,shape.outer)+1e-6,'the nearest point of it');
  }
  assert.deepEqual({...entry(null,200,{x:30,y:90})},{x:0,y:90});
});
check('a match on a hex territory is not recorded, and the player is told why',()=>{
  const src=read('src/match-replay.js'),i=src.indexOf('  function start(opts={}){'),head=src.slice(i,src.indexOf('let base;',i))+'return {ok:true}}';
  const start=local=>vm.runInNewContext('let rec=null;'+head+';start()',{window:{},localSavePayload:()=>'{}',localShape:()=>local});
  assert.equal(start(shape).ok,false);assert.match(start(shape).reason,/esagonali/);assert.equal(start(null).ok,true);
});
console.log(n+' hex rule checks passed');
