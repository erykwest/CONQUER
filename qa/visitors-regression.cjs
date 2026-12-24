'use strict';
// D-VISIT-261221: merchants, pilgrims, noble guests, travellers passing through and festival tourists.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
let passed=0;
const test=(label,body)=>{body();passed++;console.log('PASS '+label)};

function world({outlaws=[],festival='joust',almshouse=true,nobleRooms=1}={}){
  const keep={id:'keep',type:'tower',isMastio:true,x:96,y:92};
  const State={clock:{day:0,speed:1},view:{scale:.75,rotation:0},seed:7,
    structures:[{id:'well',type:'well',x:100,y:100},
      {id:'road',type:'road',a:{x:20,y:100},b:{x:180,y:100}},
      {id:'market',type:'market',x:100,y:104},{id:'inn',type:'tavern',x:106,y:104},
      {id:'church',type:'church',x:94,y:104},keep,
      ...(almshouse?[{id:'alms',type:'civicAnnex',annexType:'almshouse',parentId:'church',x:92,y:107}]:[]),
      ...(festival?[{id:'fest',type:'eventVenue',venue:'festivalGround',x:120,y:108,event:{setup:festival,phase:'active'}}]:[]),
      {id:'h1',type:'house',x:104,y:96,houseLevel:1},{id:'h2',type:'house',x:110,y:96,houseLevel:2},
      {id:'h3',type:'house',x:116,y:96,houseLevel:3},{id:'h4',type:'house',x:122,y:96,houseLevel:4}],
    village:{founded:true,wellId:'well',foundingWorkers:4,
      borderEntries:[{edge:'west',x:20,y:100,id:'w'},{edge:'east',x:180,y:100,id:'e'}]},
    policies:{rations:'market',tax:10},resources:{},dirty:false};
  const tolls=[],offerings=[],drawn=[];
  const window={ConquerOutlaws:{active:t=>outlaws.includes(t),tradeFactor:()=>1},
    ConquerTreasury:{toll:id=>{tolls.push(id);return 2}},
    ConquerChurch:{pilgrims:x=>{offerings.push(x);return x}},
    ConquerSiege:{mastio:()=>keep,activeRooms:()=>Array.from({length:nobleRooms},()=>({fn:'nobleRoom'})),prestige:()=>({total:2})},
    ConquerWagons:{drawWagon:(c,x,y,s,o)=>drawn.push(o)}};
  const ctx=vm.createContext({State,window,console,Math,Number,Object,Array,Map,Set,String,Date,JSON,Infinity,
    WORLD:200,terrainElevation:()=>0,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),
    houseLevel:s=>Math.max(1,Math.min(4,Math.round(Number(s?.houseLevel)||1))),
    fieldLayout:()=>({cells:[{index:0}],area:4}),
    underConstruction:s=>!!s.construction&&s.construction.workDone<s.construction.workRequired,
    calendarDateFromDay:day=>({month:0,year:1,day:day+1}),document:{getElementById:()=>null},
    ctx:{},w2s:p=>p,w2sRaw:p=>p,worldPointVisible:()=>true,performance:{now:()=>0}});
  for(const f of ['src/settlement-social-classes.js','src/settlement-economy.js','src/settlement-urban-economy.js',
    'src/settlement-market-economy.js','src/settlement-commerce.js','src/settlement-path.js','src/settlement-vehicles.js',
    'src/settlement-migration.js','src/settlement-visitors.js'])
    vm.runInContext(read(f),ctx,{filename:f});
  const V=window.ConquerVisitors,C=window.ConquerCommerce,E=window.ConquerEconomy;
  // Each economy day: the visitors step, as ConquerEconomy.tick calls it.
  const run=(from,to)=>{for(let d=from;d<=to;d++){State.clock.day=d;V.daily(d)}};
  return{State,window,ctx,V,C,E,run,tolls,offerings,drawn,parties:()=>V.state().parties};
}
const plain=x=>JSON.parse(JSON.stringify(x));

test('Thursday: merchants set out for the market, each with its load on the mean the scale picks',()=>{
  const w=world();
  w.run(3,3);
  const m=w.parties().filter(p=>p.kind==='merchant');
  assert.ok(m.length>=1&&m.length<=4);
  for(const p of m){
    const load=w.C.measureCargo([{good:p.good,qty:p.qty}]);
    assert.equal(p.mean,w.C.chooseVehicle(load,'land'));
    assert.equal(p.tier,3);assert.equal(p.destId,'market');
    assert.equal(w.C.state().journeys[p.id].source,'external','an external journey of commerce');
  }
  assert.equal(m[0].lodging,'inn','the first one gets a bed');
});
test('Saturday: they paid the toll, sleep at the inn and buy workshop goods with outside coins',()=>{
  const w=world();w.run(3,5);
  const m=w.parties().filter(p=>p.kind==='merchant');
  assert.ok(m.every(p=>p.t1<5),'all in town by Friday night');
  assert.equal(w.tolls.length,m.length,'one toll per merchant at the gate');
  assert.equal(w.V.state().week.toll,2*m.length);
  assert.ok(w.C.occupancy('inn').occupied>=1);
  assert.ok(w.V.shoppers(5)>0);
  const c=w.C.state(),e=w.E.state();
  c.goods.textiles=10;const before={...e.wallet};
  w.C.daily(5);
  assert.ok(c.week.visitorSales>0,'visitors bought');
  assert.ok(e.wallet.L2>before.L2,'the artisans were paid');
});
test('Sunday: they leave, the inn is paid for its nights, the journeys are closed',()=>{
  const w=world();w.run(3,3);
  const ids=w.parties().filter(p=>p.kind==='merchant').map(p=>p.id);
  w.run(4,8);
  const e=w.E.state();
  assert.equal(w.parties().filter(p=>p.kind==='merchant'&&!p.left).length,0);
  assert.ok(w.V.state().week.inn>0||w.V.state().lastWeek?.inn>0);
  assert.equal(ids.filter(id=>w.C.state().journeys[id]).length,0,'their journeys are closed');
  assert.ok(e.wallet.L3>60,'the innkeepers took the nights');
});
test('pilgrims walk in on Saturday evening to the Ospizio, leave an offering and go on Sunday',()=>{
  const w=world();w.run(4,4);
  const p=w.parties().filter(x=>x.kind==='pilgrim');
  assert.equal(p.length,2,'one church and an almshouse: two groups');
  assert.equal(p[0].mean,'onFoot');assert.equal(p[0].lodging,'almshouse');
  assert.ok(p[0].t1<6,'they arrive the evening before');
  w.run(6,6);assert.equal(w.offerings.length,2);
  const bare=world({almshouse:false});bare.run(4,4);
  const q=bare.parties().filter(x=>x.kind==='pilgrim');
  assert.equal(q.length,1);assert.equal(q[0].lodging,null);assert.ok(q[0].t1>6,'without beds they come on Sunday morning');
});
test('a noble guest comes by coach now and then, eats from the castle and leaves L4 more loyal',()=>{
  const w=world({festival:null}),e=w.E.state();
  w.run(0,0);
  const next=w.V.state().nextNoble;
  assert.equal(next,34,'40 days minus 3 per prestige point');
  const loyal=e.loyaltyL4,food=e.castle.food=50;
  w.run(1,next+5);
  const n=w.V.state().week.noble+(w.V.state().lastWeek?.noble||0);
  assert.ok(n>=1);
  assert.ok(e.loyaltyL4>loyal);assert.ok(e.castle.food<food);
  const none=world({nobleRooms:0,festival:null});none.run(0,60);
  assert.equal(none.parties().filter(p=>p.kind==='noble').length,0,'no noble room, no guests');
});
test('travellers cross the land from one border to the other and stop a night at the inn',()=>{
  const w=world({festival:null});
  let t=null;for(let d=0;d<30&&!t;d++){w.run(d,d);t=w.parties().find(p=>p.kind==='traveller')}
  assert.ok(t,'someone passes within a month');
  assert.equal(t.mean,t.tier===2?'coveredWagon':'horse');
  assert.notDeepEqual(plain(t.entry),plain(t.exit),'in by one border, out by the other');
  assert.equal(t.lodging,'inn');assert.equal(t.nights,1);
  assert.ok(w.C.state().journeys[t.id]);
});
test('a festival under way brings day visitors of every class, who spend at the stalls',()=>{
  const w=world(),e=w.E.state();
  w.run(1,1);
  const tour=w.parties().filter(p=>p.kind==='tourist');
  assert.deepEqual([...tour.map(p=>p.mean)],['onFoot','onFoot','coveredWagon','horse','coach'],'a joust draws all classes');
  const l2=e.wallet.L2;w.run(2,3);
  // Groups that have come and gone leave the list; the week's ledger keeps what they spent.
  const spent=w.V.state().week.spent;
  assert.ok(spent>=5*w.V.RULES.tourists.spend,'the first five groups came (the slow wagons a day later)');
  assert.equal(e.wallet.L2,l2+spent,'what they spent went to the stalls, once');
  const feast=world({festival:'feast'});feast.run(1,1);
  assert.equal(feast.parties().filter(p=>p.kind==='tourist').length,4);
});
test('nobody comes while raiders hold the roads',()=>{
  const w=world({outlaws:['raiders']});
  w.run(0,10);
  assert.equal(w.parties().length,0);
  assert.match(w.V.panelHtml(),/Nessun visitatore/);
});
test('on the map: the merchant drives his load in and goes home empty',()=>{
  const w=world({festival:null});w.run(3,3);
  const p=w.parties().find(x=>x.kind==='merchant');
  let got=null;w.window.ConquerVehicles={...w.window.ConquerVehicles,draw:c=>{got=c;return 1}};
  w.State.clock.day=(p.t0+p.t1)/2;
  if(p.mean!=='onFoot'&&p.mean!=='horse'){w.V.draw();assert.equal(got.good,p.good);assert.equal(got.emptyReturn,false)}
  w.State.clock.day=(p.t2+p.t3)/2;
  assert.ok(w.V.onMap().some(x=>x.p.id===p.id),'on the way home');
});
test('external journeys may be L2 travellers; residents stay L3 merchants',()=>{
  const w=world();
  assert.equal(w.C.planJourney({id:'x2',originId:'province-w',destinationId:'well',source:'external',tier:2}),true);
  assert.equal(w.C.state().journeys.x2.role,'L2');
  assert.equal(w.C.planJourney({id:'x5',originId:'province-w',destinationId:'well',source:'external',tier:5}),false);
});
test('an inn sleeps 4, plus 6 for each guest lodging, until its beds are set',()=>{
  const w=world();
  assert.equal(w.C.defaultInnBeds(w.State.structures.find(s=>s.id==='inn')),4);
  w.State.structures.push({id:'lodge',type:'civicAnnex',annexType:'inn',parentId:'inn',x:108,y:107});
  assert.equal(w.C.defaultInnBeds(w.State.structures.find(s=>s.id==='inn')),10);
});
test('the game wires the visitors into the economy, the market, the church, the panel and the render',()=>{
  const econ=read('src/settlement-economy.js');
  assert.match(econ,/ConquerVisitors\?\.daily\?\.\(day\)/);
  assert.match(econ,/ConquerVisitors\?\.panelHtml\?\.\(\)/);
  assert.match(read('src/settlement-commerce.js'),/ConquerVisitors\?\.shoppers\?\.\(day\)/);
  assert.match(read('src/settlement-church.js'),/function pilgrims\(amount\)/);
  assert.match(read('src/settlement-render.js'),/ConquerVisitors\?\.draw\?\.\(\)/);
  const index=read('index.html');
  assert.ok(index.indexOf('settlement-visitors.js')>index.indexOf('settlement-migration.js'));
  assert.ok(index.indexOf('settlement-visitors.js')<index.indexOf('settlement-app-simulation.js'));
});
console.log(passed+' visitors regression checks passed.');
