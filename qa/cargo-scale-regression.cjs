'use strict';
// D-CARGO-261221: weight (peso) and bulk (ingombro) of goods, and the scale of means of transport.
// Land: a spalla → mulo/i con bisacce → carretto a due ruote → carro a buoi; sea: nave piccola →
// nave grande. A mean is chosen as the smallest that takes the whole load by BOTH limits; the
// number of vehicles is the stricter of the two. Travellers move by social class.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
let passed=0;
const test=(label,body)=>{body();passed++;console.log('PASS '+label)};

function world({commerce=true}={}){
  const yard={id:'yard',type:'storageYard',x:110,y:100,w:2,h:2,yardSize:2};
  const camp={id:'camp',type:'loggingCamp',x:100,y:100,economicOwner:'lord'};
  const State={clock:{day:.25,speed:1},view:{scale:.75,rotation:0},
    structures:[{id:'well',type:'well',x:100,y:100},{id:'keep',type:'tower',isMastio:true,x:96,y:96},yard,camp,
      {id:'road-a',type:'road',a:{x:99,y:100},b:{x:105,y:100}},{id:'road-b',type:'road',a:{x:105,y:100},b:{x:115,y:100}}],
    village:{founded:true,wellId:'well',foundingWorkers:4},policies:{rations:'market',tax:10},resources:{},dirty:false};
  const artwork=[],window={ConquerWagons:{drawWagon:(ctx,x,y,scale,opts)=>artwork.push({...opts})},
    ConquerSiege:{mastio:()=>State.structures[1],capacity:()=>({soldiers:6})}};
  const ctx=vm.createContext({State,window,console,Math,Number,Object,Array,Map,Set,String,Date,JSON,
    terrainElevation:()=>0,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),houseLevel:s=>s.houseLevel||1,
    fieldLayout:()=>({cells:[{index:0}],area:4}),
    underConstruction:s=>!!s.construction&&s.construction.workDone<s.construction.workRequired,
    calendarDateFromDay:day=>({month:0,year:1,day:day+1}),
    document:{getElementById:()=>null},
    ctx:{},w2s:p=>p,w2sRaw:p=>p,worldPointVisible:()=>true,
    rectWorldPoints:(x,y,w,h)=>[{x:x-w/2,y:y-h/2},{x:x+w/2,y:y-h/2},{x:x+w/2,y:y+h/2},{x:x-w/2,y:y+h/2}],
    syncPrimaryRoadBridges:()=>{},invalidateSceneCache:()=>{}
  });
  const files=['src/settlement-economy.js',
    ...(commerce?['src/settlement-urban-economy.js','src/settlement-market-economy.js','src/settlement-commerce.js','src/settlement-convoys.js']:[]),
    'src/settlement-storage-yard.js','src/settlement-path.js','src/settlement-vehicles.js','src/settlement-haulage.js'];
  for(const f of files)vm.runInContext(read(f),ctx,{filename:f});
  return{State,window,artwork,E:window.ConquerEconomy,C:window.ConquerCommerce,CV:window.ConquerConvoys,
    V:window.ConquerVehicles,H:window.ConquerHaulage};
}
const pick=(C,good,qty,route='land')=>C.chooseVehicle(C.measureCargo([{good,qty}]),route);

test('every good has a weight and a bulk; the weights are the old 100-point table',()=>{
  const {C,E}=world();
  for(const g of E.GOODS){
    assert.ok(C.CARGO_LOAD[g].weight>0&&C.CARGO_LOAD[g].volume>0,g);
    assert.equal(C.CARGO_WEIGHTS[g],C.CARGO_LOAD[g].weight,g+' keeps its old weight');
  }
  for(const g of ['leatherGoods','metalGoods','pottery','textiles','jewelry'])assert.ok(C.CARGO_LOAD[g],g+' (L3 goods) measured too');
  assert.deepEqual({...C.measureCargo([{good:'wood',qty:2}])},{weight:10,volume:16});
  assert.equal(C.measureCargo([{good:'gold',qty:1}]),null,'coins are not cargo');
  assert.equal(C.measureCargo([{good:'wood',qty:-1}]),null);
});
test('the stricter limit decides: stone fills a wagon by weight, logs by bulk',()=>{
  const {C}=world();
  const stone=C.unitsFor('wagon',C.measureCargo([{good:'stone',qty:10}]));
  assert.equal(stone.units,1);assert.equal(stone.limitedBy,'weight');
  assert.equal(C.unitsFor('wagon',C.measureCargo([{good:'stone',qty:11}])).units,2);
  const logs=C.unitsFor('wagon',C.measureCargo([{good:'wood',qty:13}]));
  assert.equal(logs.byWeight,1,'13 logs weigh 65: one wagon by weight');
  assert.equal(logs.byVolume,2,'13 logs take 104 of bulk: two wagons');
  assert.equal(logs.units,2);assert.equal(logs.limitedBy,'volume');
  assert.equal(C.maxQtyFor('wagon','wood'),12.5);
  assert.equal(C.maxQtyFor('wagon','stone'),10);
  assert.equal(C.maxQtyFor('porter','stone'),.3,'a block of stone is too heavy for one man');
});
test('land scale: a spalla, mulo/i, carretto, carro a buoi (smallest mean that takes it all)',()=>{
  const {C}=world();
  assert.deepEqual([...C.MEANS_BY_ROUTE.land],['porter','mule','cart','wagon']);
  assert.equal(pick(C,'food',1),'porter','pochissime: one sack on the back');
  assert.equal(pick(C,'food',2),'mule','poche: the bulk is too much for a man');
  assert.equal(pick(C,'food',8),'mule','two mules led on foot');
  assert.equal(pick(C,'food',10),'cart','alcune: three mules would be needed, so the cart');
  assert.equal(pick(C,'food',16),'cart');
  assert.equal(pick(C,'food',17),'wagon','gran quantità: past the cart bed');
  assert.equal(pick(C,'wood',1),'mule','one log does not fit a basket');
  assert.equal(pick(C,'stone',1),'mule');
  assert.equal(pick(C,'stone',3),'cart');
  assert.equal(pick(C,'stone',5),'wagon');
  assert.equal(pick(C,'stone',500),'wagon','past the largest: more of the largest');
  assert.equal(pick(C,'jewelry',10),'porter','a casket of jewels goes on foot');
});
test('sea scale: nave piccola for molte, nave grande for moltissime',()=>{
  const {C}=world();
  assert.deepEqual([...C.MEANS_BY_ROUTE.sea],['shipSmall','shipLarge']);
  assert.equal(pick(C,'stone',30,'sea'),'shipSmall');
  assert.equal(pick(C,'stone',31,'sea'),'shipLarge');
  assert.equal(pick(C,'wood',37,'sea'),'shipSmall','296 of bulk still fits the small ship');
  assert.equal(pick(C,'wood',38,'sea'),'shipLarge','304 of bulk does not');
  const q=C.caravanQuote([{good:'stone',qty:200}],0,{vehicle:'sea'});
  assert.equal(q.mode,'shipLarge');assert.equal(q.wagons,3);
});
test('a quote by route reports the mean, both loads and the limit that decides',()=>{
  const {C}=world();
  const q=C.caravanQuote([{good:'wood',qty:3}],0,{vehicle:'land'});
  assert.equal(q.mode,'mule');assert.equal(q.wagons,2);
  assert.equal(q.loadWeight,15);assert.equal(q.loadVolume,24);assert.equal(q.limitedBy,'volume');
  assert.equal(q.goldPerDay,.12);
  assert.equal(C.caravanQuote([],5,{vehicle:'land'}).mode,'porter','a coin chest alone goes on foot');
  assert.equal(C.caravanQuote([{good:'food',qty:1}],0,{vehicle:'coach'}),null,'passenger means carry no goods');
  assert.equal(C.caravanQuote([{good:'food',qty:1}],0,{vehicle:'coveredWagon'}),null);
  assert.equal(C.caravanQuote([{good:'food',qty:1}],0,{vehicle:'air'}),null);
});
test('the freight wagon is drawn by two oxen, the mule string by one muleteer',()=>{
  const {C}=world(),v=C.VEHICLES;
  assert.equal(v.wagon.animal,'ox');assert.equal(v.wagon.animals,2);assert.equal(v.wagon.horses,0);
  assert.equal(v.mule.maxUnits,2);assert.equal(v.porter.animal,null);
  assert.ok(v.wagon.speed<v.cart.speed,'oxen are slower than the horse cart');
});
test('travellers move by class: L1 on foot, L2 covered wagon, L3 on horseback, L4 by coach',()=>{
  const {C}=world();
  assert.equal(C.travelMeanFor(1),'onFoot');
  assert.equal(C.travelMeanFor('L2'),'coveredWagon');
  assert.equal(C.travelMeanFor(3),'horse');
  assert.equal(C.travelMeanFor(4),'coach');
  assert.equal(C.travelMeanFor(5),null);
  assert.ok(C.VEHICLES.coveredWagon.passengers>0&&C.VEHICLES.coveredWagon.capacity===0);
});
test('lord convoys by land take one mean from the scale; an edit chooses again',()=>{
  const {CV,E}=world(),e=E.state();e.castle.stone=40;e.castleGold=50;
  assert.equal(CV.planLordConvoy({id:'small',kind:'gift',destinationId:'far',cargo:[{good:'stone',qty:1}]}),true);
  const j=CV.state().lordConvoys.small;
  assert.equal(j.route,'land');assert.equal(j.transport.mode,'mule');assert.equal(j.transport.wagons,1);
  assert.equal(CV.updateLordConvoy('small',{cargo:[{good:'stone',qty:25}]}),true);
  assert.equal(j.transport.mode,'wagon');assert.equal(j.transport.wagons,3);assert.equal(j.transport.limitedBy,'weight');
  assert.equal(CV.planLordConvoy({id:'fixed',kind:'gift',destinationId:'far',cargo:[{good:'stone',qty:1}],vehicle:'wagon'}),true);
  assert.equal(CV.state().lordConvoys.fixed.route,null,'a named mean stays that mean');
});
test('local haulage uses the scale and moves a big load a wagonful at a time',()=>{
  const h=world();
  assert.equal(h.H.record({siteId:'camp',good:'wood',qty:1}),true);
  h.H.tick(.8);
  const small=h.H.snapshot().trips[0];
  assert.equal(small.vehicle,'mule');assert.equal(small.qty,1);
  const g=world();
  assert.equal(g.H.record({siteId:'forest-clear-1',origin:{x:101,y:100},good:'wood',qty:100}),true);
  g.H.tick(.8);
  const big=g.H.snapshot().trips[0];
  assert.equal(big.vehicle,'wagon');assert.equal(big.qty,12.5,'one ox wagon holds 12.5 logs');
  assert.equal(g.H.snapshot().pending,1,'the rest of the logs wait for the next trip');
});
test('without the commerce catalogue haulage keeps the old cart/wagon rule',()=>{
  const h=world({commerce:false});
  h.H.record({siteId:'camp',good:'wood',qty:1});h.H.tick(.8);
  assert.equal(h.H.snapshot().trips[0].vehicle,'wagon');
});
test('every land mean of the scale is drawn as itself: porter, mule string, ox wagon, covered wagon',()=>{
  const {V}=world();
  for(const k of ['porter','mule','cart','wagon','coveredWagon','coach'])assert.equal(V.drawnKind(k),k,k+' has its own picture');
  assert.deepEqual(Object.keys(V.DRAWN_AS),[],'no stand-in left');
  assert.equal(V.drawnKind('unknown'),'wagon','an unknown kind still falls back on the wagon');
  const path=[{x:0,y:0},{x:20,y:0}];
  const lay=V.layout({vehicle:'mule',vehicles:2,distance:10,speed:1,good:'wood',qty:3},path);
  assert.equal(lay.vehicles.length,1,'two mules are one string led by one muleteer');
  assert.equal(lay.vehicles[0].spec.chassis,'pack');assert.equal(lay.vehicles[0].spec.team.length,2);
  assert.equal(lay.vehicles[0].spec.teamSpecies,'mule');
  const porter=V.layout({vehicle:'porter',vehicles:1,distance:5,speed:1,good:'stone',qty:.3},path).vehicles[0].spec;
  assert.equal(porter.chassis,'porter');assert.equal(porter.team.length,0);assert.ok(porter.cargo.length>=1&&porter.cargo.length<=3);
  const wagons=V.layout({vehicle:'wagon',vehicles:2,distance:10,speed:1,good:'stone',qty:20},path);
  assert.equal(wagons.vehicles.length,2);
  assert.equal(wagons.vehicles[0].spec.teamSpecies,'ox','the freight wagon is drawn by a pair of oxen');
  assert.equal(wagons.vehicles[0].spec.team.length,2);
  const covered=V.layout({vehicle:'coveredWagon',vehicles:1,distance:6,speed:1},path).vehicles[0].spec;
  assert.equal(covered.covered,true);assert.equal(covered.teamSpecies,'ox');assert.deepEqual([...covered.cargo],[]);
  assert.equal(V.layout({vehicle:'cart',vehicles:1,distance:6,speed:1,good:'food',qty:5},path).vehicles[0].spec.teamSpecies,'horse');
});
test('the mastio panel lets the load choose the mean, by land or by sea',()=>{
  const convoys=read('src/settlement-convoys.js');
  assert.match(convoys,/<option value="land">Via terra<\/option><option value="sea">Via mare<\/option>/);
  assert.match(convoys,/limite: peso/);assert.match(convoys,/limite: ingombro/);
});
console.log(passed+' cargo scale regression checks passed.');
