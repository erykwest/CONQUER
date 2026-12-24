'use strict';
// LOT-MERGE (D-LOT-MERGE-261224): two neighbouring lots become one, with the leftover land around
// them. Runs the real urban, construction, economy and migration code in the shared VM harness.
const fs=require('node:fs');
const harness=fs.readFileSync(__dirname+'/urban-regression.cjs','utf8').split('let passed=0;')[0];
const check=new Function('require','__dirname',harness+`
for(const n of ['social-classes','economy','urban-economy','market-economy','commerce','path','vehicles','migration','placement','lot-merge'])run(moduleFile(n));
run("function renderUI(){}");
const persistence=moduleFile('app-persistence');
run(persistence.slice(persistence.indexOf('function migrateStructures('),persistence.indexOf('\\nfunction ',persistence.indexOf('function migrateStructures(')+10)));
run(appSource.slice(appSource.indexOf('function rotatePointStructure('),appSource.indexOf('\\n}',appSource.indexOf('function rotatePointStructure('))+2));
let passed=0;
function test(name,body){body();passed++;console.log('PASS '+name)}
const json=s=>JSON.parse(run('JSON.stringify('+s+')'));
// A flat village: a main road along y=100, the well at (100,96), cottages on the y>100 side.
// Lots reach from the road verge to 3.4U behind each house.
function village(houses,extra=[]){
 run("State.seed=12345;State.clock.day=10;State.environment=[];State.relief=null;State.selectedId=null;State.economy=null;State.structures="+JSON.stringify([
  {id:'well',type:'well',x:100,y:96},
  {id:'main',type:'road',auto:true,roadClass:'arterial',routeId:'arterial-0',routeSeq:0,a:{x:50,y:100},b:{x:150,y:100},width:.62},
  ...houses.map(([id,x,o={}])=>({id,type:'house',auto:true,x,y:102.4,w:1.5,h:1,angle:0,doorSide:-1,houseLevel:1,...o})),...extra])+
  ";State.village={founded:true,wellId:'well',growthStep:60,borderEntries:[{edge:'west',x:50,y:100,id:'w'}]};State.combat.strokes=[];State.combat.units=[];State.combat.enemy=[];clearReliefBandCache();invalidateUrbanGeometry();invalidateNavigation()");
}
const why=(a,b)=>run("(()=>{const f=id=>State.structures.find(s=>s.id===id),p=window.ConquerLotMerge.plan(f('"+a+"'),f('"+b+"'));return p.ok?'':p.reason})()");
const lot=id=>json("urbanLots().find(l=>l.houseId==='"+id+"')||null");
const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a.x*b.y-b.x*a.y},0)/2);
const convex=p=>{const n=p.length,s=p.map((a,i)=>{const b=p[(i+1)%n],c=p[(i+2)%n];return(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x)});return s.every(v=>v>-1e-6)||s.every(v=>v<1e-6)};
const overlap=(p,q)=>run('urbanPolygonIntersectionArea('+JSON.stringify(p)+','+JSON.stringify(q)+')');
const begin=(a,b)=>run("(()=>{const f=id=>State.structures.find(s=>s.id===id);return window.ConquerLotMerge.begin(window.ConquerLotMerge.plan(f('"+a+"'),f('"+b+"')))})()");
const house=id=>json("State.structures.find(s=>s.id==='"+id+"')||null");
const people=()=>run('window.ConquerEconomy.population().L1');
const row4=[['a',94],['b',98],['c',102],['d',106]];

test('two neighbours on the same main road can join: one convex lot, larger than the two, clear of roads and neighbours',()=>{
 village(row4);assert.equal(why('b','c'),'');
 const before=['a','b','c','d'].map(lot);assert.ok(before.every(Boolean));
 assert.equal(begin('b','c'),true);
 const m=lot('b');assert.ok(m&&m.merged);assert.equal(lot('c'),null,'one lot, one owner');
 assert.ok(convex(m.points),'a merged lot stays convex');
 for(const l of [before[1],before[2]])for(const p of l.points)assert.ok(run('urbanContains('+JSON.stringify(m.points)+','+JSON.stringify(p)+',-.01)'),'both parcels are inside');
 const gained=area(m.points)-area(before[1].points)-area(before[2].points);
 assert.ok(gained>4,'the leftover land behind is taken in: '+gained.toFixed(1));
 assert.deepEqual(lot('a').points,before[0].points,'the neighbours keep their borders');
 assert.deepEqual(lot('d').points,before[3].points);
 for(const id of ['a','d'])assert.ok(overlap(m.points,lot(id).points)<1e-3);
 assert.equal(run("urbanRoadsTouch("+JSON.stringify(m.points)+",primaryRoadList())"),false);
 const deepest=Math.max(...m.points.map(p=>p.y)),was=Math.max(...before[1].points.map(p=>p.y));
 assert.ok(deepest-was>1&&deepest-was<=2.001,'at most 2U deep: '+(deepest-was).toFixed(2));
});
test('each agreed condition is needed',()=>{
 village([['a',94],['b',98,{houseLevel:2}]]);assert.equal(why('a','b'),'ceti diversi');
 village([['a',95,{houseLevel:4}],['b',101,{houseLevel:4}]]);assert.match(why('a','b'),/nobile/);
 village([['a',90],['b',98]]);assert.match(why('a','b'),/confine comune troppo corto/);
 village([['a',94],['b',98,{vacant:{tier:1,since:0,reason:'new'}}]]);assert.match(why('a','b'),/vuota/);
 village([['a',94],['b',98,{siegeIntegrity:{core:{hp:1,max:9}}}]]);assert.match(why('a','b'),/danneggiata/);
 // Merely looking at a house records its integrity at full health: that is not damage.
 village([['a',94],['b',98,{siegeIntegrity:{core:{hp:9,max:9},door:null}}]]);assert.equal(why('a','b'),'');
 village([['a',94],['b',98,{construction:{startedDay:9,completeDay:20}}]]);assert.match(why('a','b'),/non abitabile/);
 village(row4);begin('b','c');run('State.clock.day=20');assert.match(why('b','a'),/già unito/,'a lot joins once');
 // Across the road: no shared side, whatever the distance.
 village([['a',110],['b',110,{y:97.6,doorSide:1}]]);assert.match(why('a','b'),/confine comune/);
});
test('hand-placed houses follow the same rules, with works of their own',()=>{
 for(const autos of [[false,false],[undefined,true]]){
  village([['a',90],['b',98,{auto:autos[0],buildCost:{wood:20,gold:5}}],['c',102,{auto:autos[1]}],['d',110]]);
  assert.equal(why('b','c'),'');const wood=run('window.ConquerEconomy.state().castle.wood'),before=json('State.structures');
  assert.equal(begin('b','c'),true);const h=house('b');
  assert.equal(h.auto,autos[0]);assert.equal(h.construction.version,undefined,'never a site of the lord');
  assert.equal(people(),4*3);
  run("deleteStructure('b')");assert.equal(run('window.ConquerEconomy.state().castle.wood'),wood,'nothing to refund');
  assert.deepEqual(house('b'),before.find(s=>s.id==='b'));assert.deepEqual(house('c'),before.find(s=>s.id==='c'));
  begin('b','c');assert.equal(house('b').mergedLot,undefined,'the cancelled pair is not reopened');
 }
});
test('one family can take the neighbouring lots, again and again: same parcel rules, no row, one household',()=>{
 village([['a',90],['n',94,{houseLevel:4}],['c',98],['d',102],['e',106]]);
 const annex=(o,x)=>run("(()=>{const f=id=>State.structures.find(s=>s.id===id),p=window.ConquerLotMerge.annex(f('"+o+"'),f('"+x+"'));if(!p.ok)return p.reason;"+
  "State.structures=State.structures.filter(s=>s.id!=='"+x+"');f('"+o+"').mergedLot=p.mergedLot;invalidateUrbanGeometry();return ''})()");
 const pure=json('State.structures');run("window.ConquerLotMerge.annex(...['n','c'].map(id=>State.structures.find(s=>s.id===id)))");
 assert.deepEqual(json('State.structures'),pure,'asking changes nothing');
 const a0=lot('a').points,e0=lot('e').points,n0=house('n');let size=area(lot('n').points);
 for(const [i,x] of ['c','d'].entries()){
  assert.equal(annex('n',x),'');const l=lot('n');
  assert.ok(convex(l.points));assert.ok(area(l.points)>size+10,'the noble plot grows');size=area(l.points);
  assert.equal(house('n').mergedLot.sites.length,i+2);assert.equal(house('n').mergedLot.row,undefined);
  for(const o of ['a','e'])assert.ok(overlap(l.points,lot(o).points)<1e-3);
 }
 assert.deepEqual(lot('a').points,a0,'the neighbours keep their borders');assert.deepEqual(lot('e').points,e0);
 assert.deepEqual([house('n').x,house('n').y],[n0.x,n0.y],'his house stays where it is');
 assert.equal(run("window.ConquerLotMerge.familiesOf(State.structures.find(s=>s.id==='n'))"),1);
 assert.equal(run("window.ConquerSocialClasses.capacity(State.structures.find(s=>s.id==='n'))"),12,'one noble household');
 const l=lot('n');run("State.structures=migrateStructures(JSON.parse(JSON.stringify(State.structures)));invalidateUrbanGeometry()");assert.deepEqual(lot('n'),l);
 assert.match(why('n','e'),/già unito/,'he never shares a row');
 // Two families in a row do not take a third lot.
 village([...row4,['e',110]]);begin('b','c');run('State.clock.day=20;invalidateUrbanGeometry()');assert.match(annex('b','d'),/più famiglie/);
});
test('the two lots must face the same main road',()=>{
 village(row4);
 run("State.structures.find(s=>s.id==='main').b={x:100,y:100};State.structures.push({id:'main2',type:'road',auto:true,roadClass:'arterial',routeId:'arterial-1',routeSeq:0,a:{x:100,y:100},b:{x:150,y:100},width:.62});invalidateUrbanGeometry()");
 assert.match(why('b','c'),/stessa strada/);assert.equal(why('a','b'),'');
});
test('two workshops never merge; with one, that house keeps its id and its shop',()=>{
 village([['a',94,{houseLevel:2}],['b',98,{houseLevel:2}]]);
 run("window.ConquerCommerce.registerShop('a','smith')||window.ConquerCommerce.registerShop('a',Object.keys(window.ConquerCommerce.WORKSHOP_KINDS||{baker:1})[0])");
 const kinds=json("Object.keys(window.ConquerCommerce.state().shops)");
 assert.deepEqual(kinds,['a'],'fixture: a shop in a');
 run("const k=window.ConquerCommerce.state().shops.a.kind;window.ConquerCommerce.registerShop('b',k)");
 assert.match(why('a','b'),/bottega/);
 run("delete window.ConquerCommerce.state().shops.a");
 assert.equal(why('a','b'),'');assert.equal(run("window.ConquerLotMerge.plan(...['a','b'].map(id=>State.structures.find(s=>s.id===id))).keep.id"),'b');
 begin('a','b');run('window.ConquerCommerce.sync?.()');
 assert.ok(json('window.ConquerCommerce.state().shops').b,'the shop stays open through the works');
});
test('a building, a field, another path or a free plot along the road stop the leftover strip',()=>{
 village(row4);begin('b','c');const open=lot('b');
 village(row4,[{id:'f',type:'field',auto:true,x:100,y:108.6,w:12,h:3,angle:0,points:[{x:94,y:106.9},{x:106,y:106.9},{x:106,y:110},{x:94,y:110}]}]);
 begin('b','c');const m=lot('b');assert.ok(area(m.points)<area(open.points)-1);
 assert.ok(overlap(m.points,[{x:94,y:106.9},{x:106,y:106.9},{x:106,y:110},{x:94,y:110}])<1e-6,'never over a field');
 village(row4,[{id:'p',type:'road',auto:true,roadClass:'access-primary',accessFor:'zz',a:{x:90,y:106.6},b:{x:110,y:106.6},width:.3}]);
 begin('b','c');assert.ok(Math.max(...lot('b').points.map(p=>p.y))<106.5,'never over a path');
 // c and d gone: 8U of free roadside to the right of b. A new house fits there, so it is not leftover.
 village([['a',94],['b',98]]);const right=Math.max(...lot('b').points.map(p=>p.x));
 begin('a','b');const roadside=lot('a').points.filter(p=>p.y<103).map(p=>p.x);
 assert.ok(Math.max(...roadside)<=right+1e-6,'a plot-wide gap along the road is left to a new house');
});
test('the works: both families stay and are counted, timed like a new house, nothing charged; cancelling restores everything',()=>{
 village(row4);
 const before=json('State.structures'),pop=people(),lots=['a','b','c','d'].map(lot),gold=run('window.ConquerEconomy.state().castleGold');
 begin('b','c');
 const h=house('b');assert.equal(house('c'),null);
 assert.equal(run("underConstruction(State.structures.find(s=>s.id==='b'))"),true);
 assert.ok(Math.abs(h.construction.completeDay-10-run('BUILD_DAYS.house'))<1e-9);
 assert.equal(h.construction.version,undefined,'private works: no lord materials or wages');
 assert.equal(run('window.ConquerEconomy.state().castleGold'),gold);
 assert.equal(people(),pop,'nobody leaves the count during the works');
 assert.equal(run("completedSettlement('house').some(s=>s.id==='b')"),true,'the families go about their day');
 assert.equal(run("window.ConquerLotMerge.grow()"),false,'one worksite at a time');
 run("deleteStructure('b')");
 const after=json('State.structures').filter(s=>s.type!=='road'||!s.accessFor),byId=l=>Object.fromEntries(l.map(s=>[s.id,s]));
 assert.deepEqual(byId(after),byId(before),'both houses are back as they were');
 assert.deepEqual(['a','b','c','d'].map(lot),lots);assert.equal(people(),pop);
 assert.match(why('b','c'),/annullata/,'the village does not reopen the works the lord cancelled');
 assert.equal(why('a','b'),'','other pairs are still free to join');
});
test('finished: one row of two dwellings, two doors, two hearths, a blind party wall, six residents',()=>{
 village(row4);const pop=people();begin('b','c');run('State.clock.day=20;invalidateUrbanGeometry()');
 const h=house('b');assert.equal(run("underConstruction(State.structures.find(s=>s.id==='b'))"),false);
 assert.equal(run("window.ConquerSocialClasses.capacity(State.structures.find(s=>s.id==='b'))"),6);assert.equal(people(),pop);
 const r=json("(()=>{const s=State.structures.find(s=>s.id==='b'),parts=urbanHouseGeometry().find(e=>e.house.id==='b').parts,d=houseDoors(s);return{bodies:parts.filter(p=>p.kind==='body').length,parts:parts.map(p=>p.points),doors:d.map(x=>x.surface),n:d.map(x=>x.normal.y),stacks:chimneySpecs(s).length,plans:parts.filter(p=>p.kind==='body').map(p=>p.points.map((a,i)=>houseFacadePlan(s,p,{a,b:p.points[(i+1)%4],index:i}).windows.length))}})()");
 assert.equal(r.bodies,2);assert.equal(r.doors.length,2);assert.equal(r.stacks,2);
 assert.ok(r.n.every(y=>y<0),'both doors open on the street');
 assert.ok(Math.hypot(r.doors[0].x-r.doors[1].x,r.doors[0].y-r.doors[1].y)>.9,'one door per dwelling');
 assert.equal(r.plans[0][1],0);assert.equal(r.plans[1][3],0);
 for(const poly of r.parts)for(const p of poly)assert.ok(run('urbanContains('+JSON.stringify(lot('b').core)+','+JSON.stringify(p)+',.1)'));
 assert.equal(overlap(r.parts[0],r.parts[1])<1e-6,true,'the dwellings touch, they do not overlap');
 // Turning the row across the parcel would push it over the street or the border: refused.
 run("State.structures.find(s=>s.id==='b').mergedLot.row.w=[3.2,3.2];invalidateUrbanGeometry()");
 assert.ok(lot('b'),'fixture: a long row that still fits lengthwise');
 assert.equal(run("rotatePointStructure(State.structures.find(s=>s.id==='b'),6)"),false);assert.equal(house('b').angle,0);assert.ok(lot('b'));
 assert.equal(new Set(json("houseResidents(State.structures.find(s=>s.id==='b')).map(r=>r.id)")).size,6);
});
test('the absorbed family keeps its trade: a flock is never lost, two flocks stay two',()=>{
 const labor=()=>json("(()=>{const l=window.ConquerEconomy.laborAllocation(10);return{herders:l.herders.length,all:[...l.herders,...l.idle].length}})()");
 run("globalThis.kinds={};window.ConquerLivestock={lotKindForHouse:h=>kinds[h.id]||'garden'}");
 try{
  village(row4);run("kinds={c:'goat'}");let was=labor();assert.equal(was.herders,1,'fixture');
  begin('b','c');assert.ok(house('c')&&!house('b'),'the herding house keeps its id');assert.deepEqual(labor(),was);
  village(row4);run("kinds={b:'goat',c:'shepherd'}");was=labor();assert.equal(was.herders,2,'fixture');
  begin('b','c');assert.deepEqual(labor(),was,'one herder per family, same number of workers');
  run('State.clock.day=20');assert.deepEqual(labor(),was);
 }finally{run("delete window.ConquerLivestock")}
});
test('growth joins two lots only after three pulses without room, and only while the village is well',()=>{
 village(row4);
 run("globalThis.o={spawnHouse,spawnRoad,spawnField,ensureRoadPlan};spawnHouse=()=>false;spawnRoad=()=>false;spawnField=()=>false;ensureRoadPlan=()=>[];State.village.roadPlan=[];State.village.nextGrowthDay=10;State.clock.day=10");
 try{
  const merged=()=>run('State.structures.filter(s=>s.mergedLot).length');
  run('processVillageGrowth()');run('State.clock.day=12.5;processVillageGrowth()');
  assert.equal(run('State.village.houseMisses'),2);assert.equal(merged(),0,'two pulses are not enough');
  run("window.ConquerEconomy.state().happiness.L1=30;State.clock.day=15;processVillageGrowth()");
  assert.equal(merged(),0,'no merge in an unhappy village');
  run("window.ConquerEconomy.state().happiness.L1=60;State.clock.day=17.5;processVillageGrowth()");
  assert.equal(merged(),1);assert.equal(run('State.village.houseMisses'),0,'the count starts again');
  run("spawnHouse=()=>true;State.village.houseMisses=2;State.clock.day=20;processVillageGrowth()");
  assert.equal(run('State.village.houseMisses'),0,'a new house clears the count');
 }finally{run('({spawnHouse,spawnRoad,spawnField,ensureRoadPlan}=o)')}
});
test('save and load keep the merged lot, also during the works; damaged data falls back to a plain house',()=>{
 village(row4);begin('b','c');const l=lot('b');
 run("State.structures=migrateStructures(JSON.parse(JSON.stringify(State.structures)));invalidateUrbanGeometry()");
 assert.deepEqual(lot('b'),l);
 run("deleteStructure('b')");assert.ok(house('b')&&house('c'),'works opened before the save can still be cancelled');
 village(row4);begin('b','c');run('State.clock.day=20');
 run("State.structures=migrateStructures(JSON.parse(JSON.stringify(State.structures)));State.structures.find(s=>s.id==='b').mergedLot.sites.pop();State.structures=migrateStructures(State.structures);invalidateUrbanGeometry()");
 assert.equal(house('b').mergedLot,undefined);assert.ok(lot('b'));
});
test("the lord's building takes the leftover strip and spares the house; on the lot itself the house goes",()=>{
 village(row4);begin('b','c');run('State.clock.day=20;invalidateUrbanGeometry()');
 const m=lot('b'),strip={x:100,y:Math.max(...m.points.map(p=>p.y))-.5},shed=y=>"{id:'t',type:'tower',material:'stone',shape:'square',level:1,tier:1,size:1,x:100,y:"+y+",angle:0}";
 assert.ok(Math.max(...m.core.map(p=>p.y))<strip.y-.55,'fixture: the tower stands on the strip');
 run("globalThis.t="+shed(strip.y)+";removeOverlappingAuto(t);State.structures.push(t)");
 assert.ok(house('b'),'the house stays');const n=lot('b');assert.ok(n);
 assert.ok(area(n.points)<area(m.points)-.5,'the strip draws back');
 assert.ok(overlap(n.points,json('urbanBuildingPolygons(t)[0]'))<1e-6);
 village(row4);begin('b','c');run('State.clock.day=20;invalidateUrbanGeometry()');
 run("globalThis.t="+shed(105.2)+";removeOverlappingAuto(t);State.structures.push(t)");
 assert.equal(house('b'),null);
});
test('another class for a merged lot: two families move out, two come',()=>{
 village(row4);begin('b','c');run('State.clock.day=20;invalidateUrbanGeometry()');
 run("changeHouseDensity(State.structures.find(s=>s.id==='b'),2)");
 const m=json('window.ConquerMigration.state()'),h=house('b');
 assert.equal(h.houseLevel,2);assert.equal(h.householdResidents,12);
 assert.equal(m.homeless.filter(x=>x.tier===1).length,2);assert.equal(h.vacant.tier,2);
 run("State.clock.day=24;const e=window.ConquerEconomy.state();e.happiness.L2=80;e.lastFed={L1:1,L2:1,L3:1};window.ConquerMigration.daily(24)");
 const t=json('window.ConquerMigration.state().travellers').filter(t=>t.houseId==='b');
 assert.equal(t.length,1);assert.equal(t[0].families,2);
 run("State.clock.day=40;window.ConquerMigration.daily(40)");
 assert.equal(house('b').vacant,undefined);assert.equal(run('window.ConquerMigration.state().month.arrived.L2'),2);
 assert.equal(run("window.ConquerSocialClasses.capacity(State.structures.find(s=>s.id==='b'))"),12);
});
test('a house built later beside a merged lot never overlaps it',()=>{
 village([['a',94],['b',98]]);begin('a','b');run('State.clock.day=20;invalidateUrbanGeometry()');
 run("State.structures.push({id:'n',type:'house',auto:true,x:102.2,y:102.4,w:1.5,h:1,angle:0,doorSide:-1,houseLevel:1});invalidateUrbanGeometry()");
 assert.ok(lot('n')&&lot('a'));assert.ok(overlap(lot('n').points,lot('a').points)<1e-3);
 run("State.structures.push({id:'back',type:'house',auto:true,x:96,y:109,w:1.5,h:1,angle:0,doorSide:-1,houseLevel:1});invalidateUrbanGeometry()");
 if(lot('back'))assert.ok(overlap(lot('back').points,lot('a').points)<1e-3);
});
test('irregular villages: every merged lot is convex, holds its row and stays off roads and other lots',()=>{
 let merged=0,seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(let k=0;k<8;k++){
  const hs=[];for(let i=0,x=91+rnd()*2;x<109;i++,x+=2.9+rnd()*1.6)hs.push(['h'+i,+x.toFixed(2),{y:+(101.9+rnd()*1.1).toFixed(2),angle:(Math.floor(rnd()*3)-1)*Math.PI/12}]);
  village(hs,[{id:'bend',type:'road',auto:true,roadClass:'arterial',routeId:'arterial-0',routeSeq:1,a:{x:109,y:100},b:{x:112,y:106},width:.62}]);
  for(let n=0;n<4&&run('window.ConquerLotMerge.grow()');n++){merged++;run('State.clock.day+=5;invalidateUrbanGeometry()')}
  const lots=json('urbanLots()'),roads='primaryRoadList()';
  for(const m of lots.filter(l=>l.merged)){
   assert.ok(convex(m.points)&&convex(m.core));
   assert.equal(run('urbanRoadsTouch('+JSON.stringify(m.points)+','+roads+')'),false);
   for(const o of lots)if(o.id!==m.id)assert.ok(overlap(m.points,o.points)<1e-2,'overlap '+m.id+' '+o.id+' '+overlap(m.points,o.points));
   for(const poly of json("houseFootprintParts(State.structures.find(s=>s.id==='"+m.houseId+"')).map(p=>p.points)"))
    for(const p of poly)assert.ok(run('urbanContains('+JSON.stringify(m.core)+','+JSON.stringify(p)+',.1)'));
  }
 }
 assert.ok(merged>=6,'fixture: enough merges ('+merged+')');
});
console.log(passed+' lot merge checks passed.');
`);
check(require,__dirname);
