'use strict';
// D-MIGR-261221: families arrive, leave and move house by the mean of their class.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
let passed=0;
const test=(label,body)=>{body();passed++;console.log('PASS '+label)};

function world({outlaws=[]}={}){
  const house=(id,x,lvl,extra={})=>({id,type:'house',x,y:100,houseLevel:lvl,w:1.5,h:1,...extra});
  const State={clock:{day:0,speed:1},view:{scale:.75,rotation:0},
    structures:[{id:'well',type:'well',x:100,y:100},
      {id:'road',type:'road',a:{x:20,y:100},b:{x:180,y:100}},
      house('h1',104,1),house('h2',108,1),house('h3',112,2),house('h4',116,3),house('h5',120,4)],
    village:{founded:true,wellId:'well',foundingWorkers:4,borderEntries:[{edge:'west',x:20,y:100,id:'w'},{edge:'east',x:180,y:100,id:'e'}]},
    policies:{rations:'market',tax:10},resources:{},dirty:false};
  const drawn=[];
  const window={ConquerOutlaws:{active:t=>outlaws.includes(t)},
    ConquerWagons:{drawWagon:(ctx,x,y,s,o)=>drawn.push({...o})}};
  const ctx=vm.createContext({State,window,console,Math,Number,Object,Array,Map,Set,String,Date,JSON,
    WORLD:200,terrainElevation:()=>0,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),
    houseLevel:s=>Math.max(1,Math.min(4,Math.round(Number(s?.houseLevel)||1))),
    fieldLayout:()=>({cells:[{index:0}],area:4}),
    underConstruction:s=>!!s.construction&&s.construction.workDone<s.construction.workRequired,
    calendarDateFromDay:day=>({month:0,year:1,day:day+1}),document:{getElementById:()=>null},
    ctx:{},w2s:p=>p,w2sRaw:p=>p,worldPointVisible:()=>true,performance:{now:()=>0}});
  for(const f of ['src/settlement-social-classes.js','src/settlement-economy.js','src/settlement-urban-economy.js',
    'src/settlement-market-economy.js','src/settlement-commerce.js','src/settlement-path.js','src/settlement-vehicles.js','src/settlement-migration.js'])
    vm.runInContext(read(f),ctx,{filename:f});
  const h=id=>State.structures.find(s=>s.id===id);
  const M=window.ConquerMigration,E=window.ConquerEconomy;
  // Run the migration days from the current one to `to` (inclusive), as the economy tick does.
  const run=to=>{for(let d=Math.floor(State.clock.day);d<=to;d++){State.clock.day=d;M.daily(d)}State.clock.day=to};
  return{State,window,ctx,drawn,h,M,E,run};
}
const SAT=5;   // day 5 is the first Saturday (day 0 is Monday)

test('a vacant house holds nobody: the population counts only families that live there',()=>{
  const w=world(),before=w.E.population();
  w.h('h1').vacant={tier:1,since:0,reason:'test'};
  assert.equal(w.window.ConquerSocialClasses.capacity(w.h('h1')),0);
  assert.equal(w.E.population().L1,before.L1-3);
});
test('newcomers come only when their class is fed and content; outlaws keep everyone away',()=>{
  const w=world(),e=w.E.state();
  assert.equal(w.M.welcome(1).ok,true);
  e.happiness.L1=40;assert.match(w.M.welcomeBlocker(1),/felicità L1/);
  e.happiness.L1=60;e.lastFed={L1:.8};assert.match(w.M.welcomeBlocker(1),/fame/);
  e.lastFed={L1:1};assert.equal(w.M.welcome(1).ok,true);
  const d=world({outlaws:['raiders']});
  assert.match(d.M.welcomeBlocker(2),/pericolo/);
  assert.match(d.M.welcomeBlocker(4),/pericolo/,'not even nobles come through a raid');
  assert.equal(world({outlaws:['wolves']}).M.dangerNow(),false,'wolves are not a reason to flee');
});
test('L1 growth: a house is raised only for a family that comes, or for a homeless one',()=>{
  const w=world(),e=w.E.state();
  assert.equal(w.M.l1Growth().allow,true);
  e.happiness.L1=30;
  const g=w.M.l1Growth();assert.equal(g.allow,false);assert.match(g.why,/felicità/);
  w.M.state().homeless.push({tier:1,since:0});
  assert.equal(w.M.l1Growth().allow,true,'a homeless family always gets its house');
});
test('a new L1 house waits for its family, who walk in from the nearest border',()=>{
  const w=world(),home={id:'new',type:'house',x:60,y:100,houseLevel:1,construction:{workRequired:5,workDone:5}};
  w.State.structures.push(home);
  assert.equal(w.M.onHouseSpawned(home),true);
  assert.equal(home.vacant.tier,1);
  const t=w.M.state().travellers[0];
  assert.equal(t.kind,'arrive');assert.equal(t.mean,'onFoot');
  assert.deepEqual({...t.from},{x:20,y:100},'from the west entry, the nearer one');
  assert.ok(t.arrive>t.depart);
  w.run(Math.ceil(t.arrive));
  assert.equal(home.vacant,undefined,'the family has arrived');
  assert.equal(w.M.state().month.arrived.L1,1);
});
test('raising a house: its L1 family is left homeless, an L2 family comes by covered wagon',()=>{
  const w=world(),house=w.h('h1');
  house.houseLevel=2;
  assert.equal(w.M.onHouseLevelChanged(house,1,2),true);
  assert.equal(house.vacant.tier,2);
  assert.deepEqual([...w.M.state().homeless.map(x=>x.tier)],[1]);
  w.run(1);
  const t=w.M.state().travellers.find(x=>x.houseId==='h1');
  assert.equal(t.kind,'arrive');assert.equal(t.tier,2);assert.equal(t.mean,'coveredWagon');
  w.run(Math.ceil(t.arrive));
  assert.equal(house.vacant,undefined);assert.equal(w.M.state().month.arrived.L2,1);
  // The homeless L1 family gets the next L1 house of the village.
  const home={id:'next',type:'house',x:90,y:100,houseLevel:1};
  w.State.structures.push(home);w.M.onHouseSpawned(home);
  const move=w.M.state().travellers.find(x=>x.houseId==='next');
  assert.equal(move.kind,'move');assert.equal(w.M.state().homeless.length,0);
});
test('raising a house when a vacant house of the same class exists: the family moves in there',()=>{
  const w=world();
  w.h('h2').vacant={tier:1,since:0,reason:'test'};
  w.h('h1').houseLevel=2;w.M.onHouseLevelChanged(w.h('h1'),1,2);
  const move=w.M.state().travellers.find(x=>x.kind==='move');
  assert.equal(move.houseId,'h2');assert.equal(w.M.state().homeless.length,0);
  w.run(Math.ceil(move.arrive)+1);
  assert.equal(w.h('h2').vacant,undefined);assert.equal(w.M.state().month.moved,1);
});
test('the house is filled only when the works are done',()=>{
  const w=world(),house=w.h('h3');
  house.houseLevel=3;house.construction={workRequired:10,workDone:0};
  w.M.onHouseLevelChanged(house,2,3);
  w.run(3);
  assert.equal(w.M.state().travellers.filter(x=>x.houseId==='h3').length,0,'nobody comes to a building site');
  house.construction.workDone=10;w.M.daily(3);
  const t=w.M.state().travellers.find(x=>x.houseId==='h3');
  assert.equal(t.tier,3);assert.equal(t.mean,'horse','an L3 family comes on horseback');
});
test('weeks of discontent: an L2 family leaves by covered wagon; L1 servants never leave',()=>{
  const w=world(),e=w.E.state();
  e.happiness.L1=10;e.happiness.L2=20;
  w.run(SAT+14);
  assert.equal(w.h('h3').vacant?.reason,'malcontento','third Saturday under 35');
  const t=w.M.state().travellers.find(x=>x.kind==='leave');
  assert.equal(t.mean,'coveredWagon');assert.deepEqual({...t.to},{x:180,y:100},'towards the nearer border');
  assert.equal(w.M.state().month.left.L2,1);
  assert.ok(!w.h('h1').vacant&&!w.h('h2').vacant,'servants stay');
  assert.equal(w.M.welcome(2).ok,false,'and nobody comes to replace them while it lasts');
});
test('a workshop without a sale for three weeks: that household goes',()=>{
  const w=world();
  const C=w.window.ConquerCommerce;
  assert.equal(C.registerShop('h3','weaver'),true);
  C.state().shops.h3.revenue=10;
  w.run(SAT+14);
  assert.equal(w.h('h3').vacant?.reason,'bottega senza clienti');
  const v=world(),CV=v.window.ConquerCommerce;CV.registerShop('h3','weaver');
  let rev=0;for(let d=0;d<=SAT+14;d++){v.State.clock.day=d;CV.state().shops.h3.revenue=(rev+=1);v.M.daily(d)}
  assert.equal(v.h('h3').vacant,undefined,'a shop that sells keeps its family');
});
test('two weeks with raiders on the land: an L2 and an L3 family flee',()=>{
  const w=world({outlaws:['raiders']});
  w.run(SAT+7);
  assert.equal(w.h('h3').vacant?.reason,'pericolo');
  assert.equal(w.h('h4').vacant?.reason,'pericolo');
  assert.equal(w.h('h4').vacant.tier,3);
  assert.ok(!w.h('h5').vacant,'nobles do not flee');
  assert.equal(w.M.state().travellers.find(x=>x.houseId==='h4').mean,'horse');
});
test('homeless artisans emigrate after four weeks; homeless nobles cost loyalty',()=>{
  const w=world(),e=w.E.state();
  w.M.state().homeless.push({tier:2,since:0},{tier:4,since:0});
  const loyal=e.loyaltyL4;
  w.run(28);
  assert.equal(w.M.state().homeless.some(x=>x.tier===2),false);
  assert.equal(w.M.state().month.left.L2,1);
  assert.ok(e.loyaltyL4<loyal);
  assert.equal(w.M.state().homeless.some(x=>x.tier===4),true,'nobles wait for a house');
});
test('the pace follows the mean: on horseback faster than by covered wagon',()=>{
  const w=world();
  const a=w.h('h3'),b=w.h('h4');
  a.vacant={tier:2,since:0,reason:'t'};b.vacant={tier:3,since:0,reason:'t'};
  w.run(0);
  const [wagon,rider]=['h3','h4'].map(id=>w.M.state().travellers.find(x=>x.houseId===id));
  const per=t=>(t.arrive-t.depart)/Math.hypot(t.to.x-t.from.x,t.to.y-t.from.y);
  assert.ok(per(rider)<per(wagon));
});
test('journeys and vacancies survive a save',()=>{
  const w=world();w.h('h3').vacant={tier:2,since:0,reason:'t'};w.run(0);
  const saved=JSON.parse(JSON.stringify({e:w.State.economy,s:w.State.structures}));
  assert.equal(saved.e.migration.travellers.length,1);
  assert.equal(saved.s.find(s=>s.id==='h3').vacant.tier,2);
});
test('on the map: families walk, the L2 wagon drives the roads',()=>{
  const w=world();w.h('h3').vacant={tier:2,since:0,reason:'t'};w.run(0);
  const t=w.M.state().travellers[0];
  w.State.clock.day=(t.depart+t.arrive)/2;
  assert.equal(w.M.onMap().length,1);
  let drawn=null;
  w.window.ConquerVehicles={...w.window.ConquerVehicles,draw:(c,pts)=>{drawn={c,pts};return 1}};
  assert.equal(w.M.draw(),1);
  assert.equal(drawn.c.vehicle,'coveredWagon');assert.equal(drawn.c.emptyReturn,true);
});
test('on the map: an L3 family rides as the civilian traveller, on the 2D map and as a 3D card',()=>{
  const w=world();w.h('h4').vacant={tier:3,since:0,reason:'t'};w.run(0);
  const t=w.M.state().travellers[0];assert.equal(t.mean,'horse');
  w.State.clock.day=(t.depart+t.arrive)/2;
  const flat=[],cards=[];
  w.window.ConquerMounted2D={draw:(c,x,y,size,o)=>flat.push(o),card:(p,z,id,o)=>cards.push(o)};
  assert.equal(w.M.draw(),1);assert.equal(flat[0].kind,'traveller');
  w.window.ConquerWorld3D={active:()=>true};
  assert.equal(w.M.draw(),1);assert.equal(cards[0].kind,'traveller');
  assert.match(read('src/settlement-mounted2d.js'),/o\.kind==='traveller'/,'the figure exists');
});
test('the game wires migration into growth, upgrades, the economy, the panel and the render',()=>{
  const world=read('src/settlement-world.js'),app=read('src/settlement-app.js'),econ=read('src/settlement-economy.js');
  assert.match(world,/ConquerMigration\?\.l1Growth\?\.\(\)\.allow!==false/);
  assert.match(world,/ConquerMigration\?\.onHouseSpawned\?\.\(h\)/);
  assert.match(app,/ConquerMigration\?\.onHouseLevelChanged\?\.\(target,tierBefore,/);
  assert.match(econ,/ConquerMigration\?\.daily\?\.\(day\)/);
  assert.match(econ,/ConquerMigration\?\.monthly\?\.\(day\)/);
  assert.match(econ,/ConquerMigration\?\.panelHtml\?\.\(\)/);
  assert.match(read('src/settlement-render.js'),/ConquerMigration\?\.draw\?\.\(\)/);
  const index=read('index.html');
  assert.ok(index.indexOf('settlement-migration.js')>index.indexOf('settlement-commerce.js'));
  assert.ok(index.indexOf('settlement-migration.js')<index.indexOf('settlement-app-simulation.js'));
  assert.match(read('src/settlement-social-classes.js'),/if\(h\?\.vacant\)return 0;/);
});
console.log(passed+' migration regression checks passed.');
