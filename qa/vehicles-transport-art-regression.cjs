'use strict';
// D-CARGO-261221 pictures: every land mean of the scale is drawn as itself, flat 2D in the approved
// style (D-HAULAGE-261106: no 3D beasts or figures). Mule and ox species, ox team under a yoke,
// covered wagon tilt, pack string with its muleteer, porter with gerla or sack in the villager's
// eight views, the L3 traveller on horseback; the convoy cards and the 2D painter use them.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const test=(name,fn)=>{fn();console.log('PASS '+name)};
// A canvas context that accepts every call and records a few.
function recorder(){
  const log=[];
  const g=new Proxy({},{get:(t,k)=>k in t?t[k]:(...a)=>{log.push(k)},set:(t,k,v)=>{t[k]=v;return true}});
  return{g,log};
}
class Path2D{moveTo(){}lineTo(){}rect(){}closePath(){}}
function painters(){
  const window={ConquerUtil:{smoothstep:x=>x*x*(3-2*x)}};
  const c=vm.createContext({window,Math,Object,Number,Array,Map,Set,String,JSON,Path2D});
  for(const f of ['src/settlement-animals.js','src/settlement-wagons.js','src/settlement-mounted2d.js'])
    vm.runInContext(read(f),c,{filename:f});
  return window;
}

test('mule and ox are 2D species of their own: mule from the horse, ox from the cow',()=>{
  const {ConquerAnimals:A}=painters(),S=A.SPECIES;
  assert.ok(S.mule&&S.ox,'both species exist');
  assert.ok(S.mule.scale<S.horse.scale,'the mule is smaller than the horse');
  assert.equal(S.mule.legs,S.horse.legs,'the mule keeps the horse legs (same back line for the pack saddle)');
  assert.ok(S.mule.headParts.some(p=>p.fill==='ear')&&S.mule.headParts.some(p=>p.fill==='muzzle'),'long ears and a pale muzzle');
  assert.ok(S.ox.horn&&S.ox.yoke,'the ox has horns and a yoke point');
  assert.ok(S.ox.scale>S.cow.scale,'the ox is heavier than the cow');
  for(const sp of ['mule','ox']){
    assert.equal(S[sp].legList.length,4,sp+' legs jointed');
    for(const coat of ['brown','black','grey','white'])assert.ok(S[sp].coatColors[coat],sp+' coat '+coat);
    const {g}=recorder();
    for(const mode of ['walk','browse'])A.drawAnimal(sp,g,0,0,40,{mode,t:.3,coat:'grey'});
  }
});
test('the ox wagon: two oxen under a yoke, the pole to the yoke, the team ahead of the bed',()=>{
  const W=painters(),W2=W.ConquerWagons,A=W.ConquerAnimals;
  const horse=W2.wagonLayout({chassis:'wagon',team:[{},{}]}),ox=W2.wagonLayout({chassis:'wagon',team:[{},{}],teamSpecies:'ox'});
  assert.equal(horse.species,'horse');assert.equal(ox.species,'ox');
  assert.equal(horse.front,Math.max(...horse.horses.map(h=>h.x))+132,'horse composition ends where it always did');
  assert.ok(ox.horses[1].x>W2.CHASSIS.wagon.bed[1]*W2.WAGON_SCALE+40,'oxen stand clear of the bed');
  const seen=[],keep=A.drawAnimal;A.drawAnimal=(sp,...rest)=>{seen.push(sp);return keep(sp,...rest)};
  const {g}=recorder();
  W2.drawWagon(g,0,0,40,{chassis:'wagon',teamSpecies:'ox',team:[{coat:'grey'},{coat:'white'}],cargo:['logs'],moving:true,t:.2,distance:10});
  assert.deepEqual(seen,['ox','ox'],'the team is a pair of oxen');
  seen.length=0;W2.drawWagon(g,0,0,40,{chassis:'cart',team:[{}],cargo:['sack']});
  assert.deepEqual(seen,['horse'],'the cart keeps its horse');
});
test('the covered wagon: a canvas tilt over the bed, no load in sight',()=>{
  const W2=painters().ConquerWagons;
  const open=recorder(),covered=recorder(),spec={chassis:'wagon',teamSpecies:'ox',team:[{},{}],cargo:['crate','crate']};
  W2.drawWagon(open.g,0,0,40,spec);W2.drawWagon(covered.g,0,0,40,{...spec,covered:true});
  assert.ok(covered.log.filter(k=>k==='fill').length>open.log.filter(k=>k==='fill').length,'the tilt adds the canvas faces');
  assert.ok(W2.TILT.x1<W2.CHASSIS.wagon.seat.x,'the tilt ends behind the driver seat');
});
test('pack string: one or two mules, a muleteer at the head, saddlebags on every mule',()=>{
  const W=painters(),W2=W.ConquerWagons,A=W.ConquerAnimals;
  assert.equal(W2.packLayout({team:[{}]}).mules.length,1);assert.equal(W2.packLayout({team:[{},{},{}]}).mules.length,2,'a muleteer leads at most two');
  const one=W2.packExtent({team:[{}]}),two=W2.packExtent({team:[{},{}]});
  assert.ok(two.x0<one.x0&&two.x1===one.x1,'the second mule walks behind the first');
  assert.equal(JSON.stringify(W2.packLoad(['sack','sack','sack'])),'{"kind":"sack","full":1}');
  assert.equal(JSON.stringify(W2.packLoad([])),'{"kind":null,"full":0}','the empty way back');
  const mules=[],views=[],keep=A.drawAnimal;
  A.drawAnimal=(sp,g,x,y,size,o)=>{mules.push({sp,gear:typeof o.onBody==='function'});return keep(sp,g,x,y,size,o)};
  const {g}=recorder();
  W2.drawPackTrain(g,0,0,40,{facing:-1,team:[{coat:'brown'},{coat:'grey'}],cargo:['logs','logs'],moving:true,t:.4,leader:(gg,x,y,s,view)=>views.push(view)});
  assert.equal(mules.length,2);assert.ok(mules.every(m=>m.sp==='mule'&&m.gear),'two mules, each with pack saddle and bags');
  assert.deepEqual(views,['W'],'one muleteer, walking the way the string goes');
});
test('porter: the villager with the load on his back, in all eight views',()=>{
  const W2=painters().ConquerWagons;
  for(const [view,first] of [['S','load'],['N','walker'],['E','walker'],['SW','load']]){
    const order=[],{g}=recorder();
    const g2=new Proxy(g,{get:(t,k)=>k==='fill'?()=>order.push('load'):t[k]});
    W2.drawPorter(g2,0,0,40,{view,cargo:['logs','logs'],walker:(gg,x,y,s,v)=>{order.push('walker');assert.equal(v,view)}});
    assert.equal(order[0],first,view+': the load is '+(first==='load'?'behind':'in front of or beside')+' him');
  }
  const {g}=recorder();
  W2.drawPorter(g,0,0,40,{view:'E',cargo:['sack','sack']});W2.drawPorter(g,0,0,40,{view:'S',cargo:[]});
});
test('L3 traveller on horseback: civilian, no livery, no weapons, profile only',()=>{
  const W=painters(),M2=W.ConquerMounted2D;
  const {g,log}=recorder();
  M2.draw(g,0,0,60,{kind:'traveller',mode:'walk',t:.2,facing:1,coat:'brown'});
  assert.ok(log.length>50,'horse, saddle, bedroll and rider drawn');
  W.ConquerMountedViews={messenger:{views:{S:{frames:[[]]}},poses:['idle'],parts:[]}};
  const r=recorder();
  M2.drawView(r.g,0,0,60,{kind:'traveller',view:'S',phase:null,coat:'brown'});
  assert.ok(r.log.length>50,'no Blender views of his own: the profile is drawn instead of the messenger views');
  const src=read('src/settlement-mounted2d.js');
  assert.match(src,/kind==='traveller'\?null:window\.ConquerMountedViews/);
});
test('convoys draw the real mean: porter and mule cards, the ox wagon keeps its profile',()=>{
  const State={structures:[],clock:{day:3},view:{scale:2,rotation:0}},window={},cards=[],painted=[];
  const c=vm.createContext({window,State,Math,Number,Array,Object,Map,WeakMap,Set,String,U:12,
    terrainElevation:()=>0,underConstruction:()=>false,w2s:(p,z=0)=>({x:(p?.x||0)*5,y:(p?.y||0)*5-z*5}),w2sRaw:(p,z=0)=>({x:p.x*5,y:p.y*5-z*5}),
    rotateViewPoint:p=>p,drawSoldierFigure:()=>{},drawVillagerFigureUnmasked:d=>painted.push(d.view||'S'),withProjectionGroundZ:(z,f)=>f(),ctx:{}});
  vm.runInContext(read('src/settlement-path.js'),c);
  vm.runInContext(read('src/settlement-vehicles.js'),c);
  const W2={WAGON_SCALE:1.6,DEPTH:{x:10,y:-16},wagonLayout:()=>({bed:[-105,105],chassis:{wheels:[]},horses:[{x:300}],front:440}),
    packExtent:()=>({x0:-260,x1:150}),drawWagon:(g,x,y,s,o)=>painted.push('wagon:'+o.teamSpecies+(o.covered?':tilt':'')),
    drawPorter:(g,x,y,s,o)=>{painted.push('porter:'+o.view);o.walker(g,x,y,s,o.view)},
    drawPackTrain:(g,x,y,s,o)=>{painted.push('pack:'+o.team.length);o.leader(g,x,y,s,'E')}};
  window.ConquerWagons=W2;
  window.ConquerWorld3D={FIGURE_CARD_U:64/(12*4),figure:(p,z,key,paint,id,mirror,card)=>{cards.push({key,paint,mirror,card});return true}};
  // Blender views exist for the horse-drawn wagon: the ox wagon must not borrow them.
  window.ConquerMountedViews={'vehicle:wagon':{views:{S:{}}},'vehicle:cart':{views:{S:{}}}};
  window.ConquerMounted2D={viewAt:()=>'S',drawVehicleView:()=>painted.push('turned')};
  const V=window.ConquerVehicles,east=[{x:0,y:0},{x:30,y:0}],west=[{x:30,y:0},{x:0,y:0}];
  V.draw({id:'p',vehicle:'porter',vehicles:1,distance:4,speed:3,good:'stone',qty:.3},east);
  assert.match(cards[0].key,/^veh\|porter\|/);assert.equal(cards[0].mirror,false,'the porter turns, never mirrored');
  cards[0].paint({});assert.deepEqual(painted.splice(0),['porter:S','S'],'the porter faces the view, the villager too');
  V.draw({id:'m',vehicle:'mule',vehicles:2,distance:6,speed:3,good:'food',qty:20},west);
  assert.equal(cards.length,2,'two mules are one card');assert.match(cards[1].key,/^veh\|pack\|/);assert.equal(cards[1].mirror,true);
  cards[1].paint({});assert.deepEqual(painted.splice(0),['pack:2','E'],'one string of two mules, its muleteer walking ahead');
  V.draw({id:'w',vehicle:'wagon',vehicles:1,distance:6,speed:3,good:'wood',qty:10},east);
  cards[2].paint({});assert.deepEqual(painted.splice(0,1),['wagon:ox'],'the freight wagon: oxen, profile (no horse views)');
  assert.match(cards[2].key,/\|ox\|$/);
  V.draw({id:'cw',vehicle:'coveredWagon',vehicles:1,distance:6,speed:3},east);
  cards[3].paint({});assert.deepEqual(painted.splice(0,1),['wagon:ox:tilt']);assert.match(cards[3].key,/\|ox\|tilt$/);
  V.draw({id:'k',vehicle:'cart',vehicles:1,distance:6,speed:3,good:'stone',qty:10},east);
  cards[4].paint({});assert.equal(painted.splice(0,1)[0],'turned','the cart still turns with its Blender views');
  // Outside a 3D frame the plain 2D painter draws the same means.
  window.ConquerWorld3D.figure=()=>false;painted.length=0;
  V.draw({id:'p2',vehicle:'porter',vehicles:1,distance:4,speed:3,good:'wood',qty:.3},east);
  V.draw({id:'m2',vehicle:'mule',vehicles:1,distance:4,speed:3,good:'wood',qty:1},east);
  assert.deepEqual(painted,['porter:S','S','pack:1','E']);
});
test('the Asset Lab lists every new picture, drawn by the game painter',()=>{
  const cat=read('src/asset-catalog.js'),lab=read('figures-lab.html');
  for(const id of ['transport:porter','transport:mule','transport:wagon','transport:coveredWagon','traveller2d'])assert.ok(cat.includes("'"+id+"'"),id);
  assert.match(cat,/\['mule','Mulo'\],\['ox','Bue'\]/);
  assert.match(cat,/V\.paintVehicle\(g,x,y,size/);
  assert.ok(lab.includes('settlement-path.js')&&lab.indexOf('settlement-path.js')<lab.indexOf('settlement-vehicles.js'),'the Lab loads the path module the vehicles need');
  assert.ok(lab.indexOf('settlement-wagons.js')<lab.indexOf('settlement-vehicles.js'),'the Lab loads the vehicles painter after the wagons');
  const base=JSON.parse(read('qa/asset-audit-baseline.json')).entries;
  for(const id of ['transport:porter','transport:mule','transport:wagon','transport:coveredWagon','traveller2d','mule2d','ox2d'])
    assert.ok(base['figure:'+id+'|'],'reviewed render in the audit baseline: '+id);
});
console.log('Transport art regression: all checks passed.');
