'use strict';
// Every storey of a stone tower above the ground floor has its openings, the top one included: the
// stone grid gives a tower of level L L+1 storeys (towerStoreyCount), and rows counted by level left
// the top storey blind. A slit gives way to a wall-walk door and to a building that covers it.
const fs=require('node:fs');
const harness=fs.readFileSync(__dirname+'/urban-regression.cjs','utf8').split('let passed=0;')[0];
eval(harness+`
for(const f of ['settlement-util.js','settlement-tower-shapes.js','settlement-architecture.js'])run(fs.readFileSync(__dirname+'/../src/'+f,'utf8'));
let passed=0;
function check(name,body){body();passed++;console.log('PASS '+name)}
const near=(a,b,m)=>assert.ok(Math.abs(a-b)<1e-9,m+': '+a+' / '+b);
const put=list=>{run('State.structures='+JSON.stringify(list));return run('State.structures[0]')};
const tower=(o={})=>({id:'t',type:'tower',shape:'square',size:1.5,x:100,y:100,level:2,material:'stone',angle:0,functions:[],roofStyle:'battlement',...o});
const SHAPES={square:{},round:{shape:'round',size:undefined,r:.75},half:{shape:'half'},dee:{shape:'dee'}};
const rows=s=>run('towerWindowRows')(s),floorsOf=s=>[...rows(s)].map(r=>r.floor).join(' '),slits=(s,floor)=>run('towerFaceDirections')(s).filter(d=>run('towerSlitFace')(s,d.face,floor)).length;

check('one row per storey above the ground floor, on its floor and under the top',()=>{
  for(const [name,shape] of Object.entries(SHAPES))for(const level of name==='square'?[1,2,3,4]:[1,2,3]){
    const s=put([tower({...shape,level})]),label=name+' L'+level,floors=run('cutawayFloorLevels')(s),R=rows(s);
    assert.equal(run('structureLevel')(s),level,label+' keeps its level');
    assert.equal(floorsOf(s),[...floors.keys()].slice(1).map(i=>i+1).join(' '),label+': no blind storey');
    R.forEach((r,i)=>near(r.z,floors[i+1].z+.44,label+' floor '+r.floor+' at eye height'));
    assert.ok(R.at(-1).z+.3<run('structureHeight')(s),label+': the top slit stays under the crown');
    for(const r of R)assert.ok(slits(s,r.floor)>=2,label+' floor '+r.floor+' has its slits');
  }
});
check('the ground floor stays blind, the first keep included',()=>{
  for(const isMastio of [false,true])assert.equal(floorsOf(put([tower({level:1,isMastio})])),'2');
});
check('a framed top storey has house windows, the stone storeys below keep their rows',()=>{
  for(const level of [2,3]){
    const s=put([tower({size:2,level,upper:'timber'})]),floor=run('towerTimberFloorZ')(s),top=run('structureHeight')(s);
    assert.ok(run('towerTimberUpper')(s));assert.equal(floorsOf(s),level===2?'2':'2 3');
    for(const r of rows(s))assert.ok(r.z+.3<floor,'L'+level+': the masonry openings stay below the frame');
    const faces=run('towerTimberFacade')(s);assert.equal(faces.length,4);
    for(const f of faces){
      assert.ok(f.windows.length>0,'L'+level+': windows on every face');
      for(const w of f.windows)assert.ok(w.z>floor&&w.z<top,'L'+level+': inside the timber storey');
    }
  }
});
// What runs into the +x face, and the floors of that face left with a slit.
const east=(level,link)=>{
  const s=put([tower({level}),{id:'w',width:.5,functions:[],a:{x:100.75,y:100},b:{x:104,y:100},length:3.25,aSnap:'t',...link}]);
  const face=run('towerFaceDirections')(s).find(d=>d.nx>.9);
  assert.ok(!face.interior,'the field side');
  return[...rows(s)].map(r=>r.floor).filter(f=>run('towerSlitFace')(s,face.face,f)).join(' ');
};
check('a wall covers the storeys below its walk and its door takes the slit of the next one',()=>{
  assert.equal(east(3,{type:'wall',level:2}),'4','H2 wall: floor 2 covered, door on floor 3');
  assert.equal(east(2,{type:'wall',level:2}),'','H2 wall on an L2 tower: the door is on its top storey');
  assert.equal(east(2,{type:'wall',level:1}),'3','H1 wall: door on floor 2');
});
check('a built section covers the slits up to its real height',()=>{
  assert.equal(east(3,{type:'built',width:1,level:2}),'4','L2 section (2.80): floors 2 and 3');
  assert.equal(east(3,{type:'built',width:1,level:1}),'3 4','L1 section (1.75): floor 2');
});
console.log(passed+' tower opening checks passed');
`);
