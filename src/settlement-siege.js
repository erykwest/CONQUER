'use strict';
// CONQUER /assedio P0: siege domain (no rendering-driven combat rules).
(function(){
  function redraw(){if(typeof requestSceneDraw==='function')requestSceneDraw();else if(typeof draw==='function')draw()}
  const CAPACITY=Object.freeze({granary:{food:240},storage:{materials:240},armory:{equipment:80},
    stables:{horses:5},treasury:{gold:1200},kitchen:{meals:80},barracks:{soldiers:16},
    nobleRoom:{knights:1},quarters:{soldiers:16},
    // Cistern: always full; water is the number of people it keeps drinking when the wells are cut off.
    cistern:{water:60},
    // Public order (crime skeleton): five prisoners per cell (a large room has two cells, the town
    // hall's prison floor one per cell, ConquerCivic3D.prisonCellCount); a guard post 4 watchmen.
    prison:{prisoners:5},guard:{watchmen:4}});
  const WEAPONS=Object.freeze({
    sword:{stone:0,wood:0,door:0},
    spear:{stone:0,wood:0,door:0,portcullis:0},
    arrow:{stone:0,wood:0,door:0},
    bow:{stone:0,wood:0,door:0},
    crossbow:{stone:0,wood:0,door:0},
    axe:{stone:0,wood:.45,door:.65,portcullis:.1},
    ram:{stone:0,wood:2.5,door:6,portcullis:4},
    torch:{stone:0,wood:2,door:2.5,portcullis:0},
    catapult:{stone:3,wood:3.8,door:3.5,portcullis:2.5},
    trebuchet:{stone:7,wood:8,door:7,portcullis:6}
  });
  const PORTCULLIS_HEALTH=120;
  const BASE_HEALTH=Object.freeze({tower:260,gate:250,wall:130,built:170,palisade:75,
    house:90,market:70,tavern:140,church:240,townhall:220,guild:150,bargello:160,balivo:170,windmill:110,watermill:120});
  const isMill=s=>['windmill','watermill'].includes(s?.type);
  // Structural cores require siege artillery: blades, arrows, rams and torches
  // cannot demolish walls, towers, gatehouses or built sections, even in wood.
  // Palisades, portoni and civilian buildings keep their own vulnerabilities.
  const STRUCTURAL_CORES=new Set(['wall','tower','gate','built']);
  const NON_STRUCTURAL_WEAPONS=new Set(['sword','spear','axe','arrow','bow','crossbow','ram','torch']);
  const STOCK_KEYS=['food','wood','stone','metal','equipment','horses','gold'];
  const MATERIAL_KEYS=['wood','stone','metal'];
  const CIRCLE_DEPOT_GROUP=Object.freeze({
    granary:'food',storage:'materials',armory:'equipment',
    stables:'horses',treasury:'gold'
  });
  const fmt=n=>Math.max(0,Math.round(Number(n)||0));
  // Military stables (extends `stables`, no new room type): a tower stable holds one stall block
  // (5 horses); in a W1 built section the stalls run its length, 5 horses per U of room. Never in a
  // W2 wide hall (user decision, 04/11/2026). When the food runs out, the horses no knight rides
  // are slaughtered: each one feeds HORSE_FOOD rations.
  const HORSE_FOOD=20;
  function stableUnits(s){
    if(s?.type!=='built')return 1;
    return Math.max(1,Math.floor(Number(s.length)||1));
  }
  const roomUnits=(s,fn,index)=>fn==='stables'?stableUnits(s,index):functionSlotUnits(s,index);
  // Garrison hygiene: the courtyard and chamber pots serve a small garrison; each latrine serves
  // 16 more (32 in a large room). An unserved garrison loses hygiene down to a floor of 40; below
  // 50 up to a tenth of the archers fall sick and leave their posts. A secondary need, not a gate.
  const SANITATION_FREE=24,LATRINE_SOLDIERS=16,HYGIENE_FLOOR=40,SICK_BELOW=50,SICK_MAX=.1;
  // Falconry hunting: game brought in every day, siege or not, up to the granaries' room.
  const MEWS_FOOD=4;
  const PRESTIGE=Object.freeze({mews:3,throneHall:4,nobleRoom:1,chapel:1,treasury:1});
  const ROOM_EXTERIOR_REPAIR=Object.freeze({stone:6,gold:2});
  const within=(v,a,b)=>Math.max(a,Math.min(b,v));
  function initial(){return{version:1,stock:Object.fromEntries(STOCK_KEYS.map(k=>[k,0])),
    lastDay:State.clock.day,starvationDays:0,thirstDays:0,hygiene:100,ruins:[],earthworks:[],
    circle:{captures:[],capturedRoomIds:[]},soldiers:{enlisted:0,paid:true,expedition:0,wallPatrols:[]}}}
  // The soldiers' reserve (settlement-soldiers.js): enlisted L1 men, whether they were paid, men out on expedition,
  // patrols assigned to each ring of walls (settlement-wall-patrols.js: the walls of the ring and how many).
  function soldierState(raw){
    const n=v=>Math.max(0,Math.floor(Number(v)||0));
    const wallPatrols=(Array.isArray(raw?.wallPatrols)?raw.wallPatrols:[])
      .filter(e=>e&&Array.isArray(e.walls)&&e.walls.length&&n(e.n)>0).slice(0,200)
      .map(e=>({walls:e.walls.slice(0,500).map(String),n:n(e.n)}));
    return{enlisted:n(raw?.enlisted),paid:raw?.paid!==false,expedition:n(raw?.expedition),wallPatrols};
  }
  function state(){
    if(!State.siege||typeof State.siege!=='object')State.siege=initial();
    const x=State.siege;
    if(!x.stock||typeof x.stock!=='object')x.stock={};
    for(const k of STOCK_KEYS)x.stock[k]=Math.max(0,Number(x.stock[k])||0);
    if(!Array.isArray(x.ruins))x.ruins=[];
    if(!Array.isArray(x.earthworks))x.earthworks=[];
    if(!x.circle||typeof x.circle!=='object')x.circle={captures:[],capturedRoomIds:[]};
    if(!Array.isArray(x.circle.captures))x.circle.captures=[];
    if(!Array.isArray(x.circle.capturedRoomIds))x.circle.capturedRoomIds=[];
    if(!Number.isFinite(x.lastDay))x.lastDay=State.clock.day;
    if(!Number.isFinite(x.starvationDays))x.starvationDays=0;
    if(!Number.isFinite(x.thirstDays))x.thirstDays=0;
    x.hygiene=Number.isFinite(x.hygiene)?within(x.hygiene,0,100):100;
    if(!x.soldiers||typeof x.soldiers!=='object')x.soldiers=soldierState(null);
    return x;
  }
  function restore(raw){
    const previous=Array.isArray(State.siege?.ruins)?State.siege.ruins:[],loaded=Array.isArray(raw?.ruins)?raw.ruins:[];
    for(const r of [...previous,...loaded])if(r?.id)window.ConquerCollapse?.forget(r.id);
    started.clear();heapCache.clear();rubbleCache.clear();stumpCache.clear();crownCache.clear();
    State.siege=raw&&typeof raw==='object'?{
      version:1,stock:{...(raw.stock||{})},lastDay:Number(raw.lastDay),
      starvationDays:Number(raw.starvationDays)||0,thirstDays:Number(raw.thirstDays)||0,horsesSlaughtered:Number(raw.horsesSlaughtered)||0,hygiene:Number.isFinite(Number(raw.hygiene))?Number(raw.hygiene):100,ruins:Array.isArray(raw.ruins)?raw.ruins.slice(-200):[],
      earthworks:Array.isArray(raw.earthworks)?raw.earthworks.slice(-100):[],
      soldiers:soldierState(raw.soldiers),
      circle:{
        // Never discard an ACTIVE conquest when loading a long campaign.
        captures:Array.isArray(raw.circle?.captures)?raw.circle.captures.filter(
          (r,i,all)=>r&&!r.reclaimed||i>=all.length-100
        ):[],
        capturedRoomIds:Array.isArray(raw.circle?.capturedRoomIds)?
          [...new Set(raw.circle.capturedRoomIds.filter(id=>typeof id==='string'))]:[]
      }
    }:initial();
    state();normalizeMastio();
    window.ConquerCircle?.reset?.();
    rubbleGrid=null;                                  // rubble of the loaded game
  }
  function eligibleRoom(s){return !!s&&['tower','gate','built'].includes(s.type)&&!underConstruction(s)}
  // Storey of a room (1 = ground); the W4 keep has several rooms per storey.
  function floor(s,index){return typeof isKeepW4==='function'&&isKeepW4(s)?functionSlotFloor(s,index)+1:index+1}
  function allowed(s,index,fn){
    if(!fn)return true;
    // Town hall: one room per floor, as many as the civic level; the tribunal needs L2.
    if(s?.type==='townhall')return !underConstruction(s)&&index>=0&&index<functionCapacity(s)
      &&TOWNHALL_FUNCTION_CATALOG.includes(fn)&&(fn!=='tribunal'||civicLevel(s)>=2)&&(fn!=='prison'||index===0);
    // Civic rooms, town hall only. The castle guard post merged into the Barracks (D-MIL-RES-261109):
    // saved castle guard rooms are emptied by sanitizeRooms.
    if(fn==='council'||fn==='tribunal'||fn==='guard')return false;
    if(!eligibleRoom(s)||index<0||index>=functionCapacity(s))return false;
    const l=floor(s,index),top=structureLevel(s);
    // Small (W1) towers: the spiral stair fills the shaft, only a few rooms fit (W1_TOWER_FUNCTIONS).
    if(s.type==='tower'&&towerTier(s)===1&&!s.isMastio&&!W1_TOWER_FUNCTIONS.includes(fn))return false;

    // The portico of a W1 section is an open ground floor: only what lives under arches fits there.
    if(l===1&&s.type==='built'&&typeof isBuiltPortico==='function'&&isBuiltPortico(s)&&!PORTICO_FUNCTIONS.includes(fn))return false;
    // Stables: ground floor of a tower or of a W1 built section, never a W2 wide hall.
    if(fn==='stables')return l===1&&s.type!=='gate'&&!s.parentTowerId&&!(s.type==='built'&&isWideBuilt(s));
    if(fn==='workshop')return l===1&&s.type!=='gate'&&!s.parentTowerId;
    // Prisons on the ground floor only (a gate's ground floor is its passage).
    if(fn==='prison')return l===1&&s.type!=='gate';
    // Kitchens: ground floor of built sections only (W1 section or W2 wide hall), never towers or gates.
    if(fn==='kitchen')return l===1&&s.type==='built';
    // Cistern: ground floor of medium or large (W2/W3) stone towers.
    if(fn==='cistern')return l===1&&s.type==='tower'&&!isWoodTower(s)&&towerTier(s)>=2;
    if(fn==='dovecote')return l===top&&towerDovecoteAllowed(s);
    // Falconry: the same top room under a pitched roof. One roof, one apex element: it takes the place
    // of a bell (APEX_ROOMS in settlement-alarm-bells.js) and of a dovecote (same room).
    if(fn==='mews')return l===top&&towerMewsAllowed(s);
    // Infirmary: ground or first floor of built sections (stretchers do not climb towers).
    if(fn==='infirmary')return l<=2&&s.type==='built';
    // Latrine: first upper floor of a small (W1) stone tower, where its garderobe fits on a free outer face.
    if(fn==='latrine')return l===2&&s.type==='tower'&&!isWoodTower(s)&&towerTier(s)===1&&!!window.ConquerRoomExterior?.placement(s,index,fn);
    if(['granary','storage','commonHall'].includes(fn))
      return l===1||(l===2&&top>=3);
    return true;
  }
  function ensureMastioHall(tower,replace=false){
    if(!eligibleRoom(tower)||tower.type!=='tower'||!functionCapacity(tower))return false;
    normalizeFunctions(tower);
    if(tower.functions.some((fn,i)=>fn==='commonHall'&&allowed(tower,i,fn)))return true;
    let index=tower.functions.findIndex((fn,i)=>!fn&&allowed(tower,i,'commonHall'));
    // Repair legacy saves without silently replacing an occupied room on a new designation.
    if(index<0&&replace)index=tower.functions.findIndex((fn,i)=>allowed(tower,i,'commonHall'));
    if(index<0)return false;
    tower.functions[index]='commonHall';
    return true;
  }
  function mastio(){
    return State.structures.find(s=>s.type==='tower'&&s.isMastio&&!s.destroyed&&!underConstruction(s)
      &&s.functions?.includes('commonHall'))||null;
  }
  // Red alarm shelters: every standing, finished structure with a Common Hall (Mastio, towers, built
  // sections, longhouses), the Mastio first. A hall shelters 3x its banquet: the banquet seats one
  // diner per bench (settlement-staff-people.js commonHallScene), the shelter three people per bench
  // place. Without the furniture layout the banquet is estimated from the floor: one table with two
  // benches per ~9 m² (settlement-cutaway-furniture.js hallTableCount).
  const SHELTER_PER_SEAT=3,BANQUET_M2_PER_TABLE=9;
  function shelters(){
    const keep=mastio();
    const list=State.structures.filter(s=>eligibleRoom(s)&&!s.destroyed&&!underConstruction(s)
      &&s.functions?.some((fn,i)=>fn==='commonHall'&&allowed(s,i,fn)));
    return keep?[keep,...list.filter(s=>s!==keep)]:list;
  }
  function banquetSeats(s){
    const slots=typeof cutawayRoomSlots==='function'?cutawayRoomSlots(s).filter(x=>x.role==='commonHall'):[];
    if(!slots.length)return 0;
    const CF=window.ConquerCutawayFurniture;
    // A 1.6 m bench seats one diner, the 3.2 m bench of a long banquet table two.
    const benches=CF?.roomPieces?slots.reduce((n,x)=>n+(CF.roomPieces(s,x,'bench')||[]).length+2*(CF.roomPieces(s,x,'benchLong')||[]).length,0):0;
    if(benches>0)return benches;
    const m2=slots.reduce((n,x)=>n+(x.basis?.w||0)*(x.basis?.h||0)*12.25,0);
    return 2*Math.max(1,Math.round(m2/BANQUET_M2_PER_TABLE));
  }
  function shelterCapacity(s){return SHELTER_PER_SEAT*banquetSeats(s)}
  // Who must shelter at the red alarm: women, children and L3/L4 men (L1/L2 men are the levy,
  // settlement-combat.js combatRole), from the households of the finished houses.
  function shelterNeed(){
    if(typeof completedSettlement!=='function'||typeof houseResidents!=='function')return 0;
    let n=0;
    for(const house of completedSettlement('house')){
      const level=Math.round(Number(house?.houseLevel)||1);
      for(const r of houseResidents(house))if(r.age!=='adult'||r.sex!=='male'||level>=3)n++;
    }
    return n;
  }
  // The shelter as a castle parameter: places in all the Common Halls against the people to shelter;
  // missing > 0 tells the player a new Common Hall is needed.
  function shelterStatus(){
    const halls=shelters(),capacity=halls.reduce((n,s)=>n+shelterCapacity(s),0),need=shelterNeed();
    return{halls:halls.length,capacity,need,missing:Math.max(0,need-capacity)};
  }
  function armories(){
    return State.structures.filter(s=>eligibleRoom(s)&&!s.destroyed
      &&s.functions?.some((fn,i)=>fn==='armory'&&allowed(s,i,fn)));
  }
  function sanitizeRooms(s){
    if(!s||!['tower','gate','built'].includes(s.type))return false;
    normalizeFunctions(s);let changed=false;
    s.functions.forEach((fn,i)=>{if(fn&&!allowed(s,i,fn)){s.functions[i]=null;changed=true}});
    if(s.type==='tower'&&s.isMastio&&!ensureMastioHall(s,true)){
      s.isMastio=false;changed=true;
    }
    return changed;
  }
  function mastioEligible(s){
    return !!s&&s.type==='tower'&&!s.parentTowerId&&!s.destroyed
      &&(!isWoodTower(s)||woodTowerStyle(s)!=='watchtower');
  }
  function normalizeMastio(){
    let chosen=false;
    for(const s of State.structures){
      if(!s.isMastio)continue;
      if(mastioEligible(s)&&!chosen){
        if(underConstruction(s)||ensureMastioHall(s,true)){chosen=true;continue}
      }
      s.isMastio=false;
    }
  }
  function syncAutoMastio(){
    // A finished W4 keep is the Mastio: it takes the title from any earlier tower once.
    const w4=typeof isKeepW4==='function'&&State.structures.find(s=>isKeepW4(s)&&mastioEligible(s)&&!underConstruction(s));
    if(w4&&!w4.isMastio&&!w4.mastioAuto){
      w4.mastioAuto=true;
      for(const s of State.structures)if(s.type==='tower')s.isMastio=false;
      w4.isMastio=true;
      if(!ensureMastioHall(w4,true))w4.isMastio=false;
      markDirty(false,['base','castleBody','castleFront']);
      return true;
    }
    // The first independent finished tower is the keep, regardless of whether
    // it is wood, round stone or square stone. Gates/watchtowers are excluded.
    if(State.structures.some(s=>s.type==='tower'&&s.isMastio&&mastioEligible(s)))return false;
    // The player removed the designation: do not hand it back on the next load or completion.
    if(State.village?.mastioDeclined)return false;
    const eligible=State.structures.filter(s=>mastioEligible(s)&&!underConstruction(s));
    if(!eligible.length)return false;
    eligible.sort((a,b)=>{
      const t=s=>Number.isFinite(s.construction?.completeDay)?s.construction.completeDay:0;
      return t(a)-t(b)||State.structures.indexOf(a)-State.structures.indexOf(b);
    });
    const first=eligible[0];
    first.isMastio=true;
    // Automatic designation only takes a free room: it never empties one the player assigned.
    if(!ensureMastioHall(first)){first.isMastio=false;return false}
    markDirty(false,['base','castleBody','castleFront']);
    window.__conquerAnalytics?.event('MASTIO_AUTO_DESIGNATED',{
      towerId:first.id,material:isWoodTower(first)?'wood':'stone',
      shape:first.shape||'square',day:State.clock.day
    });
    return true;
  }
  function assignMastio(id){
    const selected=State.structures.find(s=>s.id===id&&mastioEligible(s)&&!underConstruction(s));
    if(!selected)return false;
    const already=!!selected.isMastio;
    if(!already){
      selected.isMastio=true;
      if(!ensureMastioHall(selected)){
        selected.isMastio=false;
        status('Mastio requires an available room for the Common Hall.');
        return false;
      }
    }
    for(const s of State.structures)if(s.type==='tower'&&s!==selected)s.isMastio=false;
    if(already)selected.isMastio=false;
    // Remember the player's choice (saved with the village): syncAutoMastio must not undo it.
    if(State.village){if(already)State.village.mastioDeclined=true;else delete State.village.mastioDeclined}
    markDirty(false,['base','castleBody','castleFront']);
    renderFunctionPanel();redraw();
    status(already?'Mastio designation removed':'Mastio designated — Common Hall secured');
    return true;
  }
  function capturedRoomIds(){
    return new Set(state().circle.capturedRoomIds);
  }
  // Working rooms: every allowed function of a finished, standing tower/gate/built section whose room
  // the enemy has not captured. `want`: a function name, a predicate on it, or nothing for all.
  function activeRooms(want){
    const lost=capturedRoomIds(),match=typeof want==='function'?want:fn=>!want||fn===want,out=[];
    for(const s of State.structures){
      if(!eligibleRoom(s)||s.destroyed||!Array.isArray(s.functions))continue;
      s.functions.forEach((fn,index)=>{if(fn&&match(fn)&&allowed(s,index,fn)&&!lost.has(s.id+':'+index))out.push({s,index,fn})});
    }
    return out;
  }
  function circleCaptureRecords(){
    return state().circle.captures.filter(r=>r&&r.reclaimed!==true);
  }
  function circleDepots(){
    const circle=window.ConquerCircle,levelById=new Map(
      (circle?.getSnapshot?.()?.compartments||[]).map(c=>[c.id,c.depth])
    );
    const rooms=[];
    for(const s of State.structures){
      if(!eligibleRoom(s)||s.destroyed)continue;
      normalizeFunctions(s);
      const sectorId=circle?.sectorForStructure?.(s)||null;
      s.functions.forEach((fn,index)=>{
        if(!fn||!allowed(s,index,fn)||!CIRCLE_DEPOT_GROUP[fn])return;
        rooms.push({id:s.id+':'+index,structureId:s.id,index,kind:fn,
          sectorId,depth:sectorId?levelById.get(sectorId)||0:0,
          capacity:CAPACITY[fn][CIRCLE_DEPOT_GROUP[fn]]*roomUnits(s,fn,index)
        });
      });
    }
    return rooms;
  }
  // Independent deterministic distribution: no extra bank or second source
  // of truth. The existing siege.stock remains the only resource balance.
  function circleStoreInventory(){
    const distribute=window.ConquerCircle?.distributeStores;
    if(!distribute)return null;
    return distribute(state().stock,circleDepots(),state().circle.capturedRoomIds);
  }
  function captureCircleSector(sector){
    if(!sector?.id||sector.state!=='invaded'||sector.captured||
       !(sector.control?.groundEnemies>0)||
       sector.control?.groundDefenders>0||sector.control?.wallDefenders>0)
      return{ok:false,reason:'Sector is not under uncontested ground occupation'};
    const circle=window.ConquerCircle,fn=circle?.captureStores;
    if(typeof fn!=='function')return{ok:false,reason:'Circle stock ledger not ready'};
    const siege=state(),records=siege.circle.captures;
    if(records.some(r=>r&&!r.reclaimed&&r.originId===sector.id))
      return{ok:false,reason:'Sector already captured'};
    const ledger=fn({sectorId:sector.id,stock:siege.stock,
      depots:circleDepots(),capturedRoomIds:siege.circle.capturedRoomIds});
    if(!ledger?.stock||!Array.isArray(ledger.rooms))
      return{ok:false,reason:'Physical depot distribution unavailable'};
    const record={
      id:'captured-'+State.clock.day.toFixed(5)+'-'+records.length,
      originId:sector.id,day:State.clock.day,depth:sector.depth,
      polygon:sector.polygon,boundaries:sector.boundaries,
      anchors:sector.anchors||[sector.centroid],rooms:ledger.rooms,lost:ledger.lost
    };
    siege.stock=ledger.stock;
    siege.circle.capturedRoomIds=ledger.capturedRoomIds;
    siege.circle.captures.push(record);
    // Bound completed history only. Active captures and their ownership
    // evidence must survive regardless of campaign duration.
    const history=siege.circle.captures.filter(r=>r.reclaimed);
    if(history.length>100){
      const evict=new Set(history.slice(0,history.length-100));
      siege.circle.captures=siege.circle.captures.filter(r=>!evict.has(r));
    }
    if(typeof markDirty==='function')markDirty(false,false,true);
    if(typeof renderUI==='function')renderUI();
    circle?.invalidateControl?.();
    return{ok:true,record,lost:ledger.lost};
  }
  function releaseCircleSector(recordId){
    const siege=state();
    const record=siege.circle.captures.find(r=>r.id===recordId&&!r.reclaimed);
    if(!record)return{ok:false,reason:'Unknown captured sector'};
    record.reclaimed=true;record.reclaimedDay=State.clock.day;
    const activeRooms=new Set(siege.circle.captures.filter(r=>r&&!r.reclaimed)
      .flatMap(r=>r.rooms||[]));
    siege.circle.capturedRoomIds=siege.circle.capturedRoomIds
      .filter(id=>activeRooms.has(id));
    // Reclaim opens the empty rooms; stolen goods do not reappear.
    if(typeof markDirty==='function')markDirty(false,false,true);
    window.ConquerCircle?.invalidateControl?.();
    return{ok:true,record};
  }
  function capacity(){
    const unavailable=capturedRoomIds();
    const out={food:0,materials:0,equipment:0,horses:0,gold:0,meals:0,soldiers:0,knights:0,water:0,prisoners:0,watchmen:0};
    for(const s of State.structures){
      if(!(eligibleRoom(s)||s.type==='townhall'&&!underConstruction(s))||s.destroyed)continue;
      normalizeFunctions(s);
      s.functions.forEach((fn,i)=>{
        const spec=CAPACITY[fn];
        if(!spec||!allowed(s,i,fn)||unavailable.has(s.id+':'+i))return;
        const units=fn==='stables'?stableUnits(s,i):fn==='nobleRoom'?1:fn==='prison'&&s.type==='townhall'?window.ConquerCivic3D?.prisonCellCount?.(s)||1:functionSlotUnits(s,i);
        for(const [k,v] of Object.entries(spec))out[k]+=v*units;
      });
    }
    return out;
  }
  function used(key){
    const stock=state().stock;
    return key==='materials'?MATERIAL_KEYS.reduce((sum,k)=>sum+stock[k],0):stock[key]||0;
  }
  function transfer(key,requested=50){
    if(!STOCK_KEYS.includes(key))return{accepted:0,reason:'Unsupported supply'};
    const max=capacity(),group=MATERIAL_KEYS.includes(key)?'materials':key;
    const from=Math.max(0,Number(State.resources[key])||0);
    const remaining=Math.max(0,(max[group]||0)-used(group));
    const accepted=Math.floor(Math.max(0,Math.min(Number(requested)||0,from,remaining)));
    if(accepted<=0)return{accepted:0,reason:remaining<=0?'No storage capacity':'No available settlement resource'};
    State.resources[key]-=accepted;state().stock[key]+=accepted;
    markDirty(false,false,true);renderUI();renderFunctionPanel();
    return{accepted};
  }
  function civilians(){
    return State.structures.reduce((sum,s)=>sum+(s.type==='house'&&(!underConstruction(s)||typeof houseInhabited==='function'&&houseInhabited(s))?housePopulationCapacity(s).total:0),0);
  }
  function dailyFoodDemand(){
    const cap=capacity(),civ=civilians();
    // Barracks and noble rooms represent stationed forces until unit accounting is linked.
    return +(civ*.12+cap.soldiers*.22+cap.knights*.35).toFixed(4);
  }
  // Horses in the stables that no mounted knight needs.
  function spareHorses(x=state()){
    const knights=(window.ConquerCombat?.units?.()||[]).filter(u=>u.kind==='knight'&&!u.defeated).length;
    // Outposts keep their relay horse (settlement-soldiers.js).
    const relays=window.ConquerSoldiers?.horsesHeld?.()||0;
    return Math.max(0,Math.floor(x.stock.horses)-knights-relays);
  }
  // Out of food: slaughter just enough spare horses to cover the shortfall; their meat goes to the stock.
  function slaughterHorses(x,shortfall){
    const n=Math.min(spareHorses(x),Math.ceil(shortfall/HORSE_FOOD));
    if(n<=0)return 0;
    x.stock.horses-=n;x.stock.food+=n*HORSE_FOOD;
    x.horsesSlaughtered=(Number(x.horsesSlaughtered)||0)+n;
    return n;
  }
  // ---------- water: wells while they can be reached, then the cisterns
  function hostilesInField(){
    return (window.ConquerCombat?.enemy?.()||[]).some(e=>e&&e.kind!=='wolf'&&!e.defeated&&!(e.hp<=0));
  }
  // With enemies about, a well outside the walls, or in a sector that is no longer safe, is cut off.
  function wellReachable(w){
    if(!hostilesInField())return true;
    const C=window.ConquerCircle;
    if(!C?.getSnapshot?.()?.compartments?.length)return true;   // no enclosure: nothing to be cut off from
    const id=C.sectorAt({x:w.x,y:w.y});
    return !!id&&C.controlState?.(id)?.safe!==false;
  }
  // Why the wells are cut off: 'open' when they lie outside every enclosed sector (the settlement
  // is not closed or protected), 'breach' when their sector is no longer safe, 'nowell' with none.
  function water(){
    const cap=capacity(),people=civilians()+cap.soldiers+cap.knights;
    const wells=State.structures.filter(s=>s.type==='well'&&!underConstruction(s));
    if(!hostilesInField()||wells.some(wellReachable))return{people,source:'wells',served:people,short:0,cause:null};
    const served=Math.min(people,cap.water);
    const short=people>0?(people-served)/people:0;
    const sectorless=wells.every(w=>!window.ConquerCircle?.sectorAt?.({x:w.x,y:w.y}));
    const cause=!wells.length?'nowell':sectorless?'open':'breach';
    return{people,source:served>0?'cistern':'none',served,short,cause:short>0?cause:null};
  }
  // Where the bucket brigade draws water from a cistern: just outside its tower's ground door.
  function cisternTaps(){
    const out=[];
    for(const s of new Set(activeRooms('cistern').map(r=>r.s))){
      if(s.type!=='tower')continue;
      const door=(typeof towerDoorSpecs==='function'?towerDoorSpecs(s):[]).find(d=>d.baseZ<.2);
      const r=s.shape==='round'?(Number(s.r)||.75):(Number(s.size)||1.5)/2,a=Number(s.angle)||0;
      const at=door?{x:door.contact.x+door.outward.x*.35,y:door.contact.y+door.outward.y*.35}
        :{x:s.x+Math.cos(a)*(r+.35),y:s.y+Math.sin(a)*(r+.35)};
      out.push({id:s.id,type:'cistern',x:at.x,y:at.y,tap:at});
    }
    return out;
  }
  function garrison(){
    const c=capacity();
    return c.soldiers+c.knights+State.structures.reduce((t,s)=>t+(s.type==='tower'&&!underConstruction(s)?stationedArchers(s):0),0);
  }
  // Soldiers served by working latrines: an allowed room, not captured, its garderobe standing.
  function latrineCapacity(){
    let total=0;
    for(const {s,index} of activeRooms('latrine'))
      if(!window.ConquerRoomExterior?.broken(s,index))total+=LATRINE_SOLDIERS*functionSlotUnits(s,index);
    return total;
  }
  // Working falconries: an allowed room, not captured, its tower standing.
  function mewsCount(){return activeRooms('mews').length}
  // Castle prestige (user, 05/11/2026): what the lord's household shows off. Points per working room;
  // the falconry is its first source, the others are the rooms of the court. Read by the panel now,
  // by other systems later.
  function prestige(){
    const by={};let total=0;
    for(const {fn} of activeRooms(f=>!!PRESTIGE[f])){const p=PRESTIGE[fn];by[fn]=(by[fn]||0)+p;total+=p}
    return{total,by};
  }
  function hygieneTarget(){
    const g=garrison();
    return g<=0?100:within(100*(SANITATION_FREE+latrineCapacity())/g,HYGIENE_FLOOR,100);
  }
  function sickShare(){return within((SICK_BELOW-state().hygiene)/100,0,SICK_MAX)}
  function tick(before,after){
    gateNightWatch();bridgeAlarm();window.ConquerKeepEntrance?.alarmTick?.();
    const x=state(),elapsed=Math.max(0,Number(after)-Math.max(Number(before)||0,x.lastDay));
    x.lastDay=after;
    if(elapsed)window.ConquerEarthworks?.tick(elapsed);
    if(elapsed)window.ConquerInfirmary?.tick(after-elapsed,after);
    if(elapsed)window.ConquerSoldiers?.tick(after-elapsed,after);
    if(!elapsed)return;
    const w=water();
    if(w.short>0)x.thirstDays+=elapsed*w.short;
    else x.thirstDays=Math.max(0,x.thirstDays-elapsed*.5);
    // Hygiene drifts towards what the latrines can serve: slowly down, faster back up.
    const target=hygieneTarget(),was=sickShare();
    x.hygiene=within(x.hygiene+within(target-x.hygiene,-2*elapsed,5*elapsed),0,100);
    if(sickShare()!==was)window.ConquerCombat?.invalidateArchers?.();
    // The falcons hunt: game into the store, never beyond what the granaries hold.
    const hunt=mewsCount()*MEWS_FOOD*elapsed;
    if(hunt>0)x.stock.food=Math.max(x.stock.food,Math.min(capacity().food,x.stock.food+hunt));
    const demand=dailyFoodDemand()*elapsed;
    if(demand<=0)return;
    if(x.stock.food<demand)slaughterHorses(x,demand-x.stock.food);
    const consumed=Math.min(x.stock.food,demand);
    x.stock.food=Math.max(0,x.stock.food-consumed);
    if(consumed<demand)x.starvationDays+=elapsed*(demand-consumed)/demand;
    else x.starvationDays=Math.max(0,x.starvationDays-elapsed*.2);
    // No automatic surrender in P0: the actual siege/occupation loop is P2.
    if(Math.floor(before)!==Math.floor(after))scheduleLocalSave(500);
  }
  // The same ordered tower slots drive UI, visible soldiers and combat fire.
  // Priority: usable roof, then embrasures from highest to lowest floor.
  // archerSlots runs every frame for every tower (drawing, combat, panels) and walks all the
  // structures several times per face and floor: keep the result per tower while the tower and
  // the walls/towers attached to it are unchanged (one pass over the structures per call).
  const slotCache=new WeakMap();
  const WATCHTOWER_DECK_Z=1.46,WATCHTOWER_DECK_SPOTS=Object.freeze([[0,.03],[.2,-.2]]);
  function slotKey(tower){
    const own=JSON.stringify(tower,(k,v)=>k==='siegeIntegrity'||k==='archerCount'?undefined:v);
    let near='';
    for(const o of State.structures){
      if(o===tower)continue;
      if(o.aSnap===tower.id||o.bSnap===tower.id||o.id===tower.parentTowerId||o.parentTowerId===tower.id)
        near+=o.id+(underConstruction(o)?'u':'c')+(o.level||1)+(o.tier||'')+(o.a?.x)+','+(o.a?.y)+','+(o.b?.x)+','+(o.b?.y)+(o.x)+','+(o.y)+';';
    }
    return own+'|'+near+'|'+(window.ConquerRoomExterior?'x':'');
  }
  function archerSlots(tower){
    if(!tower||tower.type!=='tower'||underConstruction(tower)||tower.destroyed)return[];
    const hit=slotCache.get(tower),key=slotKey(tower);
    if(hit&&hit.key===key)return hit.slots.slice();
    const slots=computeArcherSlots(tower);
    slotCache.set(tower,{key,slots});
    return slots.slice();
  }
  function computeArcherSlots(tower){
    const result=[],center={x:tower.x,y:tower.y};
    const wood=isWoodTower(tower);
    const openDeck=wood?woodTowerStyle(tower)==='palisadeTower'&&woodTowerRoof(tower)==='open'
      :['battlement','machicolation'].includes(towerRoofStyle(tower));
    const top=wood?1:structureLevel(tower);
    const ground=placementGroundZ(tower);
    if(wood&&woodTowerStyle(tower)==='watchtower'){
      // The watchtower is a guard deck (build_wood_fort.py: planks to 1.46 U, rail to 1.72,
      // open sides under the hip roof): two archers, the first mid-deck (the lookout's spot),
      // the second in a free corner: clear of the ladder hatch (-.22,-.22) and of the lookout's
      // corner (+,+, settlement-soldiers.js lookoutPose).
      const z=WATCHTOWER_DECK_Z;
      WATCHTOWER_DECK_SPOTS.forEach(([x,y],i)=>result.push({id:tower.id+':roof'+(i?':'+i:''),kind:'roof',floor:top,
        p:woodTowerLocal(tower,x,y),z,h:ground+top,visualZ:ground+z}));
      return result;
    }
    if(openDeck){
      const p=wood?woodTowerLocal(tower,0,.03):{...center};
      const z=wood?1.82:structureHeight(tower)+.08;
      result.push({id:tower.id+':roof',kind:'roof',floor:top,p,z,
        h:ground+top,visualZ:ground+z});
    }
    if(wood)return result; // Wooden towers have no stone arrow slits.
    // Bartizans: three shooters in each turret, behind its merlons or its loopholes, facing out
    // along the diagonal; they also strike the foot of the tower, 0-1 U out (combat bartizanDrops).
    towerBartizans(tower).forEach((b,i)=>{
      const tx=-b.ny,ty=b.nx;
      for(let k=0;k<BARTIZAN_SLOTS;k++){
        const side=(k-1)*.14,back=k===1?-.08:.06,p={x:b.center.x+b.nx*back+tx*side,y:b.center.y+b.ny*back+ty*side};
        result.push({id:tower.id+':bartizan:'+i+':'+k,kind:'bartizan',bartizan:i,floor:top,nx:b.nx,ny:b.ny,p,
          z:b.deckZ+.08,h:ground+top,visualZ:ground+b.deckZ+.08,foot:{x:b.center.x,y:b.center.y,r:b.r,reach:BARTIZAN_REACH}});
      }
    });
    // Exactly the faces and heights where towerWindowRows draws an arrow slit: the
    // archer stands on that floor just inside the wall, and shoots from the slit.
    const half=tower.shape==='round'?(Number(tower.r)||.5):(tower.size||1)/2;
    const radius=Math.max(.13,half-cutawayWallThickness(tower)-.1);
    for(const row of towerWindowRows(tower).slice().reverse()){
      if(row.floor<2)continue;   // P1 has no arrow slits
      const floor=row.floor,feet=towerFloorZ(tower,floor);
      for(const dir of towerFaceDirections(tower)){
        if(!towerSlitFace(tower,dir.face,floor))continue;
        // A slit with its own spot (D tower sides): the archer stands just inside it.
        const back=cutawayWallThickness(tower)+.1;
        const p=dir.at?{x:dir.at.x-dir.nx*back,y:dir.at.y-dir.ny*back}:{x:tower.x+dir.nx*radius,y:tower.y+dir.ny*radius};
        result.push({id:tower.id+':slit:'+floor+':'+dir.face,kind:'slit',
          floor,face:dir.face,nx:dir.nx,ny:dir.ny,p,z:feet,slitZ:row.z,h:ground+floor,visualZ:ground+row.z});
      }
    }
    return result;
  }
  function stationedArchers(tower,slots=archerSlots(tower)){
    const n=Number(tower?.archerCount);
    return Math.min(slots.length,Number.isFinite(n)?Math.max(0,Math.floor(n)):0);
  }
  // Sick archers (poor garrison hygiene) leave their posts empty.
  function occupiedArcherSlots(tower){const slots=archerSlots(tower),n=stationedArchers(tower,slots);return slots.slice(0,n-Math.round(n*sickShare()))}
  function changeArchers(id,delta){
    const tower=State.structures.find(s=>s.id===id&&s.type==='tower');
    if(!tower||underConstruction(tower))return false;
    const slots=archerSlots(tower),before=stationedArchers(tower);
    const next=Math.max(0,Math.min(slots.length,before+Math.sign(Number(delta)||0)));
    if(before===next)return false;
    tower.archerCount=next;
    window.ConquerCombat?.invalidateArchers?.();
    markDirty(false,false,true);
    renderFunctionPanel();redraw();
    status('Archers assigned: '+next+' / '+slots.length+' · '+(next?slots[Math.max(0,next-1)].kind:'empty'));
    return true;
  }
  function healthMaximum(s){
    const base=BASE_HEALTH[s.type]||0;
    const material=s.material==='wood'||(typeof isTimberLeanTo==='function'&&isTimberLeanTo(s))?.60:s.masonryMaterial==='brick'?.80:1;
    const scale=['wall','built','palisade'].includes(s.type)?Math.max(1,Number(s.length)||1)
      :s.type==='house'?1+(houseLevel(s)-1)*.4:1;
    const tier=s.type==='tower'?towerTier(s):['wall','palisade'].includes(s.type)?wallTier(s):2;
    return Math.round(base*material*scale*(.65+tier*.175)*(1+(structureLevel(s)-1)*.30));
  }
  function integrity(s){
    if(!s||!BASE_HEALTH[s.type])return null;
    const max=healthMaximum(s);
    const existing=s.siegeIntegrity&&typeof s.siegeIntegrity==='object'?s.siegeIntegrity:null;
    if(!existing)s.siegeIntegrity={core:{hp:max,max},door:s.type==='gate'?{hp:85,max:85}:null};
    else{
      if(!existing.core||typeof existing.core!=='object')existing.core={hp:max,max};
      // Keep absolute damage across upgrades and preserve destroyed (hp=0) parts
      // on legacy/save reloads. Missing or corrupt values must not heal damage.
      const previous=Number(existing.core.max);
      const oldMax=Number.isFinite(previous)&&previous>0?previous:max;
      const rawHp=Number(existing.core.hp);
      const hp=Number.isFinite(rawHp)?Math.max(0,Math.min(oldMax,rawHp)):oldMax;
      existing.core.max=max;existing.core.hp=Math.max(0,max-(oldMax-hp));
      if(s.type==='gate'){
        if(!existing.door||typeof existing.door!=='object')existing.door={hp:85,max:85};
        const doorMax=Number(existing.door.max);
        existing.door.max=Number.isFinite(doorMax)&&doorMax>0?doorMax:85;
        const doorHp=Number(existing.door.hp);
        existing.door.hp=Number.isFinite(doorHp)
          ?Math.max(0,Math.min(existing.door.max,doorHp)):existing.door.max;
      }
    }
    // An installed portcullis is a defence layer of its own, in front of the door.
    const grate=s.type==='gate'&&window.ConquerGates?.portcullis?.(s);
    if(grate&&!s.siegeIntegrity.portcullis)s.siegeIntegrity.portcullis={hp:grate.wrecked?0:PORTCULLIS_HEALTH,max:PORTCULLIS_HEALTH};
    else if(!grate)delete s.siegeIntegrity.portcullis;
    return s.siegeIntegrity;
  }
  // The section a blow at a gate's way in lands on: a lowered portcullis shields the door
  // from everything but fire, which reaches the timber through the bars.
  function gateSection(s,part,weapon){
    if(part!=='door'||s.type!=='gate')return'core';
    return weapon!=='torch'&&window.ConquerGates?.portcullisBlocks?.(s)?'portcullis':'door';
  }
  // The way in is open once the door is broken and no portcullis bars it.
  function gateBreached(g){return doorStage(g)==='broken'&&!window.ConquerGates?.portcullisBlocks?.(g)}
  function targetMaterial(s,part='core'){
    if(part==='portcullis'&&s.type==='gate')return'portcullis';
    if(part==='door'&&s.type==='gate')return'door';
    // Houses, markets and taverns are timber-framed; the church is masonry.
    return s.type==='palisade'||s.material==='wood'||['house','market','tavern'].includes(s.type)||isMill(s)?'wood':'stone';
  }
  function effectiveness(weapon,s,part='core'){
    if(!s||!BASE_HEALTH[s.type]||(part!=='core'&&!(s.type==='gate'&&['door','portcullis'].includes(part))))return 0;
    if(part==='core'&&STRUCTURAL_CORES.has(s.type)&&NON_STRUCTURAL_WEAPONS.has(weapon))return 0;
    return Math.max(0,WEAPONS[weapon]?.[targetMaterial(s,part)]||0);
  }
  // ---------- wall bays and breaches ----------
  // Walls and palisades take damage bay by bay (~2.5 U each, laid out along a->b) so
  // a breach opens where the blows land. When a bay falls the wall is split there:
  // the standing stretches become separate walls (same ids for towers' links, own
  // bays and costs) and the gap holds rubble, so navigation, colliders and both
  // renderers see the opening with no special case.
  const BAY_TARGET=2.5;
  const isLinear=s=>!!s&&['wall','palisade'].includes(s.type);
  const lengthOf=s=>Math.hypot(s.b.x-s.a.x,s.b.y-s.a.y);
  const sum=(list,key)=>list.reduce((t,b)=>t+b[key],0);
  function bays(s){
    if(!isLinear(s))return null;
    const stats=integrity(s);if(!stats)return null;
    const L=lengthOf(s),total=stats.core.max;
    let list=Array.isArray(stats.bays)&&stats.bays.length?stats.bays:null;
    if(!list){
      // First use (or a legacy save): even bays, damage already taken spread evenly.
      const n=Math.max(1,Math.round(L/BAY_TARGET)),damage=Math.max(0,total-stats.core.hp);
      list=[...Array(n).keys()].map(i=>({from:L*i/n,to:L*(i+1)/n,max:total/n,hp:Math.max(0,(total-damage)/n)}));
    }else if(Math.abs((list[list.length-1].to||L)-L)>1e-6||Math.abs(sum(list,'max')-total)>1e-6){
      // A tower re-snapping the end or an upgrade: rescale, keep each bay's absolute damage.
      const old=list[list.length-1].to||L;
      list=list.map(b=>{
        const max=total*(b.to-b.from)/old,damage=Math.max(0,(Number(b.max)||max)-(Number(b.hp)||0));
        return{from:b.from*L/old,to:b.to*L/old,max,hp:Math.max(0,max-damage)};
      });
    }
    stats.bays=list;stats.core.hp=sum(list,'hp');
    return list;
  }
  function bayIndexAt(s,p){
    const list=bays(s),L=lengthOf(s)||1;
    const along=((p.x-s.a.x)*(s.b.x-s.a.x)+(p.y-s.a.y)*(s.b.y-s.a.y))/L;
    const i=list.findIndex(b=>along<b.to);
    return i<0?list.length-1:i;
  }
  function attackWall(s,weapon,force,where){
    const list=bays(s),factor=effectiveness(weapon,s,'core');
    if(!factor)return{ok:false,damage:0,reason:'Weapon cannot damage this material'};
    let i=Number.isInteger(where)?where:where&&Number.isFinite(where.x)?bayIndexAt(s,where):Math.floor((list.length-1)/2);
    i=Math.max(0,Math.min(list.length-1,i));
    const bay=list[i];
    if(bay.hp<=0)return{ok:false,damage:0,reason:'Bay already breached'};
    const damage=Math.min(bay.hp,Math.max(0,Number(force)||0)*factor);
    if(!damage)return{ok:false,damage:0,reason:'No force applied'};
    bay.hp=Math.max(0,bay.hp-damage);s.siegeIntegrity.core.hp=sum(list,'hp');
    if(bay.hp===0){
      const pieces=breach(s,i);
      return{ok:true,part:'bay',bay:i,damage,remaining:0,max:bay.max,destroyed:true,breach:true,pieces};
    }
    // HP-only damage is painted by the dynamic cracks overlay. It changes no
    // footprint, road, parcel or static castle geometry.
    markDirty(false,false,true);redraw();
    return{ok:true,part:'bay',bay:i,damage,remaining:bay.hp,max:bay.max,destroyed:false};
  }
  function breach(s,i){
    const list=s.siegeIntegrity.bays,L=lengthOf(s),ux=(s.b.x-s.a.x)/L,uy=(s.b.y-s.a.y)/L;
    const at=d=>({x:s.a.x+ux*d,y:s.a.y+uy*d}),bay=list[i],p0=at(bay.from),p1=at(bay.to);
    const piece=(a,b,aSnap,bSnap,kept,offset)=>{
      const len=Math.hypot(b.x-a.x,b.y-a.y);
      if(!kept.length||len<(typeof WALL_BREAK_MIN==='number'?WALL_BREAK_MIN:.1))return null;
      const f=wallFragmentFrom(s,a,b,aSnap,bSnap,len/L),own=kept.map(k=>({from:k.from-offset,to:k.to-offset,max:k.max,hp:k.hp}));
      f.siegeIntegrity={core:{hp:sum(own,'hp'),max:sum(own,'max')},door:null,bays:own};
      return f;
    };
    const left=piece(s.a,p0,s.aSnap,null,list.slice(0,i),0),right=piece(p1,s.b,null,s.bSnap,list.slice(i+1),bay.to);
    const pieces=[left,right].filter(Boolean);
    // A wall-walk stair stays on the stretch that still holds its whole flight, at the same place;
    // one standing in the bay comes down with it (settlement-wall-stairs.js).
    window.ConquerWallStairs?.splitOnBreach?.(s,bay.from,bay.to,left,right);
    // The bay comes down: its masonry (and merlons) falls into the gap.
    // A stepped wall comes down from the ground of the section the bay opens in.
    const stepped=typeof wallGroundAt==='function'?wallGroundAt(s,(bay.from+bay.to)/2/L):null;
    const hw=(Number(s.width)||.5)/2,nx=-uy*hw,ny=ux*hw,g=Number.isFinite(stepped)?stepped:groundOf(s);
    startCollapse(s,g,g+structureHeight(s)+.18,{cause:'breach',a:p0,b:p1,
      parts:[[{x:p0.x+nx,y:p0.y+ny},{x:p1.x+nx,y:p1.y+ny},{x:p1.x-nx,y:p1.y-ny},{x:p0.x-nx,y:p0.y-ny}]]});
    // What overhangs the bay on the outer face comes down with it: the timber gallery of a
    // hoarding as beams and planks, a machicolation's corbels and parapet as stone.
    const skin=s.type==='wall'&&typeof wallSkin==='function'?wallSkin(s):'standard';
    if(skin==='hoarding'||skin==='machicolation'){
      const side=typeof wallExteriorSide==='function'?wallExteriorSide(s):1,ex=-uy*side,ey=ux*side,H=structureHeight(s);
      const [o0,o1,z0,z1]=skin==='hoarding'?[hw-.02,hw+.42,H-.05,H+.66]:[hw-.035,hw+.145,H-.23,H+.4];
      const strip=[{x:p0.x+ex*o0,y:p0.y+ey*o0},{x:p1.x+ex*o0,y:p1.y+ey*o0},{x:p1.x+ex*o1,y:p1.y+ey*o1},{x:p0.x+ex*o1,y:p0.y+ey*o1}];
      startCollapse(s,g+z0,g+z1,{cause:'breach-'+skin,parts:[strip],
        ...(skin==='hoarding'?{material:'wood',palette:{side:['#7a5534','#5e4128','#8a6a42','#6b4a2e'],top:['#6b4a2e','#7a5534']}}:{})});
    }
    // Remember the sector this specific hostile breach exposed before the
    // bay geometry is removed; ordinary Builder deletions do not claim land.
    window.ConquerCircle?.markBreach?.(s,p0,p1);
    const idx=State.structures.findIndex(t=>t.id===s.id);
    if(idx>=0)State.structures.splice(idx,1,...pieces);
    // Towers keep their links: the a end now belongs to the left stretch, the b end to the right.
    for(const t of State.structures)if(Array.isArray(t.wallConnections))
      t.wallConnections=t.wallConnections.flatMap(c=>c.wallId!==s.id?[c]:c.end==='a'?(left?[{...c,wallId:left.id}]:[]):(right?[{...c,wallId:right.id}]:[]));
    if(State.selectedId===s.id)State.selectedId=pieces[0]?.id||null;
    if(typeof invalidateCastleColliderGeometry==='function')invalidateCastleColliderGeometry(...pieces);
    window.ConquerWallWalk?.invalidate();                 // the breach cuts the wall walk
    if(typeof invalidateNavigation==='function')invalidateNavigation(true);
    invalidateSceneCache();markDirty(true,true,true);
    renderFunctionPanel();redraw();
    return pieces.map(p=>p.id);
  }
  // Ladders and assault towers need somewhere to rest: not on thin (T1) walls, and
  // hoardings keep them off. Ladders only reach the low (H1) wall top; a tower
  // reaches walls up to its own level. Machicolations do not stop an assault.
  function assaultCheck(wall,engine,level=1){
    // The ram is set against a gate's door (stone walls shrug it off).
    if(engine==='ram'){
      if(wall?.type!=='gate'||underConstruction(wall))return{ok:false,reason:'The ram is set against a gate'};
      if(doorStage(wall)==='broken')return{ok:false,reason:'This gate is already broken in'};
      return{ok:true};
    }
    if(!isLinear(wall))return{ok:false,reason:'Only walls can be stormed'};
    if(wallTier(wall)<2)return{ok:false,reason:'Thin wall (T1): no ladder or bridge can rest on it'};
    if(wall.type==='wall'&&wallSkin(wall)==='hoarding')return{ok:false,reason:'Hoardings keep ladders and bridges off the wall'};
    const h=structureLevel(wall);
    if(engine==='ladder'&&h>1)return{ok:false,reason:'Ladders only reach low (H1) walls'};
    if(engine==='tower'&&(Number(level)||1)<h)return{ok:false,reason:'A level '+h+' assault tower is needed for this wall'};
    if(!['ladder','tower'].includes(engine))return{ok:false,reason:'Not an assault engine'};
    return{ok:true};
  }
  // Rubble in breaches: broken blocks spilled across the gap (static meshes, world units).
  const rubbleCache=new Map();
  function rubbleMesh(r){
    let m=rubbleCache.get(r.id);if(m)return m;
    const pos=[],col=[],COLORS=['#9a8e82','#8a7f74','#a89c8f','#7d7266'];
    let seed=0;for(const ch of String(r.id))seed=(seed*31+ch.charCodeAt(0))>>>0;
    const rnd=()=>(seed=(Math.imul(seed,1103515245)+12345)>>>0)/4294967296;
    const L=Math.hypot(r.b.x-r.a.x,r.b.y-r.a.y)||1,ux=(r.b.x-r.a.x)/L,uy=(r.b.y-r.a.y)/L,nx=-uy,ny=ux;
    const spread=(r.width||.5)/2+.45,peak=(r.height||1.15)*.32,g=typeof terrainElevation==='function'?terrainElevation(r):0;
    const box=(cx,cy,z0,sx,sy,sz,yaw,c)=>{
      const ca=Math.cos(yaw),sa=Math.sin(yaw),P=[];
      for(const dx of [-sx,sx])for(const dy of [-sy,sy])for(const z of [z0,z0+2*sz])P.push([cx+dx*ca-dy*sa,cy+dx*sa+dy*ca,z]);
      for(const [a,b,c2,d] of [[0,2,6,4],[1,5,7,3],[0,4,5,1],[2,3,7,6],[0,1,3,2],[4,6,7,5]])
        for(const tri of [[a,b,c2],[a,c2,d]]){for(const k of tri)pos.push(...P[k]);col.push(c)}
    };
    const n=Math.max(8,Math.round(L*14*(r.width||.5)+L*6));
    for(let k=0;k<n;k++){
      const t=(rnd()*.9+.05)*L,s=(rnd()*2-1)*spread,mound=peak*Math.max(0,1-Math.abs(s)/spread)*(.6+.4*Math.sin(Math.PI*t/L));
      const size=.05+rnd()*.09,z=g+Math.max(0,mound*rnd()-size*.5);
      box(r.a.x+ux*t+nx*s,r.a.y+uy*t+ny*s,z,size*(1+rnd()),size,size*(.6+rnd()*.5),rnd()*Math.PI,COLORS[Math.floor(rnd()*COLORS.length)]);
    }
    m={pos,col};rubbleCache.set(r.id,m);return m;
  }
  // ---------- collapses ----------
  // A collapse keeps its spec in the ruins list: the falling blocks while it plays (this
  // session only, real time), then the heap they settle in, rebuilt from the spec on load.
  const started=new Map(),now=()=>performance.now()/1000;
  const C=()=>window.ConquerCollapse;
  // Point structures: their foundation; walls (no foundation): their terrace, else the terrain at
  // the middle (placementGroundZ is null for them, and null used to read as 0: a collapse on a
  // raised terrace started at the foot of the hill).
  function groundOf(s){
    const z=typeof placementGroundZ==='function'?placementGroundZ(s):null;
    if(Number.isFinite(z))return z;
    if(Number.isFinite(s.groundZ))return Number(s.groundZ);
    const c=s.x!==undefined?s:{x:(s.a.x+s.b.x)/2,y:(s.a.y+s.b.y)/2};
    return typeof terrainElevation==='function'?terrainElevation(c):0;
  }
  function collapseParts(s){
    if(s.type==='house'&&typeof houseFootprintParts==='function')return houseFootprintParts(s).map(p=>p.points);
    if(typeof isCivic==='function'&&isCivic(s)&&typeof civicParts==='function')return civicParts(s).map(p=>p.points);
    const fp=typeof footprintPoints==='function'?footprintPoints(s):[];
    return fp.length>=3?[fp]:[];
  }
  const STONE={side:['#635951','#514a44','#7d736b','#9a8e82'],top:['#9a8e82','#8a7f74']};
  const BRICK={side:['#8a4e36','#6f3f2c','#a25d40','#b8704c'],top:['#a25d40','#8a4e36']};
  // Wood breaks into beams and planks, timber-framed buildings into plaster and beams
  // under a roof of boards, masonry into blocks.
  function collapseMaterial(s){
    if(s.type==='palisade'||s.material==='wood'||(s.type==='bridge'&&s.variant!=='stone')||(s.type==='tower'&&isWoodTower(s))||(s.type==='gate'&&typeof isWoodGate==='function'&&isWoodGate(s)))return'wood';
    if(s.type==='house'||s.type==='tavern'||s.type==='market')return'timber';
    // Timber-framed guild halls (L1-L2) and the L1 town hall; their masonry levels fall as stone.
    if(s.type==='guild'&&civicLevel(s)<3||['townhall','bargello','balivo'].includes(s.type)&&civicLevel(s)===1)return'timber';
    return'stone';
  }
  function collapsePalette(s){
    const m=collapseMaterial(s);
    if(m==='wood')return{side:['#7a5534','#5e4128','#8a6a42','#6b4a2e'],top:['#6b4a2e','#7a5534']};
    if(m==='timber')return{side:['#c9b896','#a8946f','#b7a582'],top:['#7a4a38','#5b3d30','#6b4a2e'],beam:['#4e392d','#5e4128']};
    return typeof masonryMaterial==='function'&&masonryMaterial(s)==='brick'?BRICK:STONE;
  }
  function startCollapse(s,z0,z1,opts={}){
    const x=state(),parts=opts.parts||collapseParts(s);
    if(!parts.length||!(z1>z0))return null;
    // Rubble left on this structure's stump by an earlier storey falls with it.
    for(const r of x.ruins)if(r.spec?.stump&&r.id.startsWith(s.id+':storey:')){r.spec.stump=false;C()?.forget(r.id);heapCache.delete(r.id);rubbleGrid=null}
    const pts=parts.flat(),cx=pts.reduce((t,p)=>t+p.x,0)/pts.length,cy=pts.reduce((t,p)=>t+p.y,0)/pts.length;
    const id=s.id+':'+(opts.cause||'collapse')+':'+x.ruins.length+':'+State.clock.day+':'+Math.round(z1*100);
    const spec={id,parts:parts.map(p=>p.map(q=>({x:+q.x.toFixed(3),y:+q.y.toFixed(3)}))),z0,z1,ground:opts.ground??groundOf(s),
      ...(opts.delay?{delay:opts.delay}:{}),seed:id,palette:opts.palette||collapsePalette(s),material:opts.material||collapseMaterial(s),lean:opts.lean||null,stump:opts.cause==='storey'||opts.cause==='ruin',hollow:s.type==='house'||(typeof isCivic==='function'&&isCivic(s))};
    const ruin={id,type:'collapse',cause:opts.cause||'destroyed',structure:s.type,x:cx,y:cy,day:State.clock.day,spec};
    if(opts.a)Object.assign(ruin,{a:opts.a,b:opts.b,width:Number(s.width)||.5,height:structureHeight(s)});
    x.ruins.push(ruin);
    if(x.ruins.length>200)for(const old of x.ruins.splice(0,x.ruins.length-200)){
      started.delete(old.id);heapCache.delete(old.id);rubbleCache.delete(old.id);C()?.forget(old.id);
    }
    rubbleGrid=null;
    started.set(id,now());animate();
    return ruin;
  }
  let raf=0;
  function animate(){
    if(typeof requestSceneDraw==='function'){requestSceneDraw();return}
    if(raf||typeof requestAnimationFrame!=='function')return;
    const step=()=>{raf=0;if(playing().length){draw();raf=requestAnimationFrame(step)}else started.clear()};
    raf=requestAnimationFrame(step);
  }
  function playing(){
    if(!C())return[];
    return state().ruins.filter(r=>{
      if(!r.spec||!started.has(r.id))return false;
      if(C().finished(r.spec,now()-started.get(r.id))){started.delete(r.id);return false}
      return true;
    });
  }
  const heapCache=new Map();
  function ruinMesh(r){
    if(r.spec&&C()){
      if(started.has(r.id)){const t=now()-started.get(r.id);if(t<C().duration(r.spec))return C().mesh(r.spec,t)}
      if(r.spec.transient)return null;      // only the fall is shown: the ruin model has its own rubble
      let m=heapCache.get(r.id);if(!m){m=C().mesh(r.spec,Infinity);m.static=true;heapCache.set(r.id,m)}
      return m;
    }
    return r.type==='breach'&&r.a&&r.b?rubbleMesh(r):null;   // breaches saved before collapses
  }
  // ---------- ruined stumps ----------
  // A stone tower or gatehouse never falls whole: its top half to two thirds comes down
  // and a ruined stump stays, still a solid obstacle holding the walls that lean on it
  // (same id, so their links hold), with no rooms or posts. A fallen gatehouse thus
  // closes its passage instead of opening a way through the walls.
  function ruinStructure(s,from){
    const g=groundOf(s),H=structureHeight(s);
    let seed=0;for(const ch of String(s.id))seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
    const keep=H*(.34+.16*((seed%1000)/1000));             // a third to a half stays standing
    startCollapse(s,g+keep,g+H+.35,{cause:'ruin',lean:from?{x:s.x-from.x,y:s.y-from.y}:null});
    const stump={id:s.id,type:'ruin',ruinOf:s.type,shape:s.shape,size:s.size,r:s.r,w:s.w,h:s.h,x:s.x,y:s.y,
      angle:s.angle||0,rotationStep:s.rotationStep,material:s.material,masonryMaterial:s.masonryMaterial,ruinHeight:+keep.toFixed(3),
      wallConnections:s.wallConnections,ruinDay:State.clock.day};
    for(const k of Object.keys(s))delete s[k];
    for(const [k,v] of Object.entries(stump))if(v!==undefined)s[k]=v;   // same object: selection and links hold
    window.ConquerCombat?.invalidateArchers?.();window.ConquerWallWalk?.invalidate();
    if(typeof invalidateNavigation==='function')invalidateNavigation(true);
    invalidateSceneCache();markDirty(true,true,true);renderFunctionPanel();redraw();
  }
  // A semitower stands as its three walls (the gorge stays open); anything else as its footprint.
  function masonryPieces(s){
    return s.shape==='half'&&typeof halfTowerBodyPieces==='function'?halfTowerBodyPieces(s):[footprintPoints(s)];
  }
  const stumpCache=new Map();
  function stumpMesh(s){
    const key=s.id+':'+s.ruinHeight,ck=key+':'+(stumpClay(s)?'c':'s');let m=stumpCache.get(ck);if(m)return m;
    const pos=[],col=[];
    masonryPieces(s).forEach((base,i)=>stumpPiece(s,i?key+':'+i:key,base,pos,col));
    m={pos,col,static:true};stumpCache.set(ck,m);return m;
  }
  // Brick masonry (and the DEV clay palette) leaves a brick stump, as its falling blocks.
  function stumpClay(s){return State.visualPalette==='clay'||typeof masonryMaterial==='function'&&masonryMaterial(s)==='brick'}
  function stumpPiece(s,key,base,pos,col){
    const clay=stumpClay(s),sideA=clay?'#8a4e36':'#6f665d',sideB=clay?'#a25d40':'#7d736b',topC=clay?'#a25d40':'#8a7f74';
    const g=groundOf(s),H=Number(s.ruinHeight)||.8;
    let seed=0;for(const ch of key)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
    const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    // Edges split every ~0.25 U so the broken top can be ragged.
    const ring=[];
    for(let i=0;i<base.length;i++){
      const a=base[i],b=base[(i+1)%base.length],n=Math.max(1,Math.round(Math.hypot(b.x-a.x,b.y-a.y)/.25));
      for(let k=0;k<n;k++)ring.push({x:a.x+(b.x-a.x)*k/n,y:a.y+(b.y-a.y)*k/n});
    }
    const tops=ring.map((_,i)=>H*(rnd()<.18?.55+rnd()*.2:.82+rnd()*.18));
    const cx=ring.reduce((t,p)=>t+p.x,0)/ring.length,cy=ring.reduce((t,p)=>t+p.y,0)/ring.length;
    const tri=(a,b,c,colr)=>{pos.push(...a,...b,...c);col.push(colr)};
    for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length,a=ring[i],b=ring[j],ha=g+tops[i],hb=g+tops[j];
      const sideCol=i%3===0?sideA:sideB;
      tri([a.x,a.y,g],[b.x,b.y,g],[b.x,b.y,hb],sideCol);tri([a.x,a.y,g],[b.x,b.y,hb],[a.x,a.y,ha],sideCol);
      // Broken top: rubble-filled, sloping in from the ragged rim (faces up).
      const c=[cx,cy,g+H*.72],p=[a.x,a.y,ha],q=[b.x,b.y,hb];
      const up=(q[0]-c[0])*(p[1]-c[1])-(q[1]-c[1])*(p[0]-c[0]);
      if(up>0)tri(c,q,p,topC);else tri(c,p,q,topC);
    }
  }
  // ---------- rubble on the ground ----------
  // Where the pieces settled, on a 0.25 U grid: the heap height there. A high core (over
  // ~1 m) cannot be crossed on foot; elsewhere rubble halves infantry speed; heavy engines
  // cannot cross any of it. A breach is the exception: its heap is a way in, never a wall.
  const RUBBLE_CELL=.25,RUBBLE_WALL=.3;
  let rubbleGrid=null;
  function rubbleIndex(){
    if(rubbleGrid)return rubbleGrid;
    rubbleGrid=new Map();
    if(!C())return rubbleGrid;
    for(const r of state().ruins){
      if(!r.spec||r.spec.transient)continue;
      // A breach's heap (and the gallery that fell with it) is a way in, never a wall.
      const g=r.spec.ground||0,breach=String(r.cause||'').startsWith('breach');
      for(const b of C().blocks(r.spec)){
        const q=C().pose(b,Infinity),h=q.z-g+Math.min(...b.s),L=b.s[0],ca=Math.cos(b.yaw),sa=Math.sin(b.yaw);
        if(h<=.01)continue;
        for(let d=-L/2;d<=L/2+1e-9;d+=RUBBLE_CELL*.8){
          const k=Math.floor((q.x+ca*d)/RUBBLE_CELL)+','+Math.floor((q.y+sa*d)/RUBBLE_CELL),cur=rubbleGrid.get(k);
          if(!cur||h>cur.h)rubbleGrid.set(k,{h,breach:breach&&(!cur||cur.breach)});
          else if(!breach&&cur.breach)cur.breach=false;
        }
      }
    }
    return rubbleGrid;
  }
  // No rubble (most of the time): no key to build (pointBlockedForPeasant asks it for every sample).
  function rubbleAt(p){const g=rubbleIndex();if(!g.size)return null;return g.get(Math.floor(p.x/RUBBLE_CELL)+','+Math.floor(p.y/RUBBLE_CELL))||null}
  // Burning rubble blocks everyone while it burns, even in a breach (ConquerFire).
  function rubbleBlocks(p){if(window.ConquerFire?.blocks(p))return true;const r=rubbleAt(p);return !!r&&r.h>=RUBBLE_WALL&&!r.breach}
  function rubbleFactor(p,heavy=false){const r=rubbleAt(p);return !r?1:heavy?0:.5}
  // Extra meshes for the 3D world renderer: falling blocks, rubble heaps, ruined stumps.
  // Broken crown on a tower or gatehouse that lost its top storey: ragged masonry around
  // the rim, rubble filling the top (towerRoofStyle/gateRoofStyle report 'broken').
  const crownCache=new Map();
  function crownMesh(s){
    const g=groundOf(s),H=structureHeight(s),key=s.id+':'+H.toFixed(3)+':'+g.toFixed(3),ck=key+':'+(stumpClay(s)?'c':'s');   // seed: key; cache: + material
    let m=crownCache.get(ck);if(m)return m;
    const pos=[],col=[];
    masonryPieces(s).forEach((base,i)=>crownPiece(i?key+':'+i:key,base,g,H,pos,col,stumpClay(s)));
    m={pos,col,static:true};crownCache.set(ck,m);return m;
  }
  function crownPiece(key,base,g,H,pos,col,clay=false){
    const sideA=clay?'#8a4e36':'#6f665d',sideB=clay?'#a25d40':'#7d736b',topC=clay?'#a25d40':'#8a7f74';
    let seed=0;for(const ch of key)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
    const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    const ring=[];
    for(let i=0;i<base.length;i++){
      const a=base[i],b=base[(i+1)%base.length],n=Math.max(1,Math.round(Math.hypot(b.x-a.x,b.y-a.y)/.2));
      for(let k=0;k<n;k++)ring.push({x:a.x+(b.x-a.x)*k/n,y:a.y+(b.y-a.y)*k/n});
    }
    // Stubs of the fallen storey: mostly low, a few teeth standing higher.
    const tops=ring.map(()=>rnd()<.22?.32+rnd()*.38:.04+rnd()*.16);
    const cx=ring.reduce((t,p)=>t+p.x,0)/ring.length,cy=ring.reduce((t,p)=>t+p.y,0)/ring.length;
    const tri=(a,b,c,colr)=>{pos.push(...a,...b,...c);col.push(colr)};
    for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length,a=ring[i],b=ring[j],z0=g+H-.02,ha=g+H+tops[i],hb=g+H+tops[j];
      const sideCol=i%3===0?sideA:sideB;
      tri([a.x,a.y,z0],[b.x,b.y,z0],[b.x,b.y,hb],sideCol);tri([a.x,a.y,z0],[b.x,b.y,hb],[a.x,a.y,ha],sideCol);
      const c=[cx,cy,g+H+.1],p=[a.x,a.y,ha],q=[b.x,b.y,hb];
      const up=(q[0]-c[0])*(p[1]-c[1])-(q[1]-c[1])*(p[0]-c[0]);
      if(up>0)tri(c,q,p,topC);else tri(c,p,q,topC);
    }
  }
  function dynamicMeshes(){
    const out=state().ruins.map(ruinMesh).filter(Boolean);
    for(const s of State.structures)if(s.type==='ruin')out.push(['windmill','watermill'].includes(s.ruinOf)&&window.ConquerIndustries3D?.has(s)
      ?window.ConquerIndustries3D.triangles(s,Number(s.groundZ)||groundOf(s)):stumpMesh(s));
    for(const s of State.structures){
      const m=s.type==='gate'?window.ConquerCrossings?.drawbridgeMesh?.(s):s.type==='bridge'?window.ConquerCrossings?.bridgeMesh?.(s):null;
      if(m)out.push(m);
    }
    out.push(...(window.ConquerEarthworks?.meshes?.()||[]));
    for(const s of State.structures)if(s.brokenTop&&['tower','gate'].includes(s.type)&&!underConstruction(s))out.push(crownMesh(s));
    return out;
  }
  // ---------- gates: leaves that close, a door that can be battered in ----------
  // A gate stands open unless it is closed from its panel (gate.closed). Closed and
  // whole it blocks the passage for everyone; the ram (or heavy shot) wears the door
  // down: 'damaged' below 2/3, 'broken' at zero, and the passage then stays open for
  // good. A raised drawbridge is the first shield: it takes the blows and goes with it.
  function doorStage(g){
    if(!g||g.type!=='gate')return null;
    const d=g.siegeIntegrity?.door;
    if(!d||d.hp>d.max*2/3)return'intact';
    return d.hp<=0?'broken':'damaged';
  }
  function gateClosed(g){return !!g&&g.type==='gate'&&!!g.closed&&!underConstruction(g)&&doorStage(g)!=='broken'}
  function setGateClosed(id,closed){
    const g=State.structures.find(s=>s.id===id&&s.type==='gate');
    if(!g||underConstruction(g))return false;
    if(closed&&doorStage(g)==='broken'){status('The door is broken in: the gate cannot be closed');return false}
    g.closed=!!closed;
    // A hand on the gate overrides the night watch until the next morning.
    if(isNight()){g.nightOverride=true;delete g.nightClosed}
    if(typeof invalidateNavigation==='function')invalidateNavigation(true);
    markDirty(true,true,true);renderFunctionPanel();redraw();
    status(g.closed?'Gate closed: nobody passes':'Gate open');
    return true;
  }
  // Night watch: a gate set to close at night (the default) shuts at dusk and opens at
  // dawn, unless someone opened or closed it by hand that night; a gate closed by hand
  // in the day stays closed. Closed, its two guards go inside.
  function isNight(){try{return typeof nightFactor==='function'&&nightFactor()>.5}catch{return false}}
  let wasNight=null;
  function gateNightWatch(){
    const night=isNight();if(night===wasNight)return;wasNight=night;
    let changed=false;
    for(const g of State.structures){
      if(g.type!=='gate'||underConstruction(g))continue;
      if(!night){
        if(g.nightClosed&&!g.nightOverride){g.closed=false;changed=true}
        delete g.nightClosed;delete g.nightOverride;continue;
      }
      if(g.nightClose===false||g.nightOverride||g.closed||doorStage(g)==='broken')continue;
      g.closed=true;g.nightClosed=true;changed=true;
    }
    if(changed){
      if(typeof invalidateNavigation==='function')invalidateNavigation(true);
      markDirty(true,true,true);renderFunctionPanel();redraw();
      status(night?'Night: the gates are shut':'Morning: the gates open');
    }
  }
  // Red alarm: the defenders pull their wooden half-bridges down into the moat.
  function bridgeAlarm(){
    if(window.ConquerCombat?.alarmMode?.()!=='hall')return;
    for(const b of State.structures.filter(s=>s.type==='bridge'&&s.halfBridgeFor&&s.variant!=='stone'&&s.autoDemolish!==false&&!underConstruction(s)))
      window.ConquerCrossings?.demolishBridge(b);
  }
  // A wooden bridge pulled down: its planks and beams fall into the moat.
  function collapseBridge(b){
    // A cascade: the deck gives way span by span from one end, each piece falling from
    // deck height to whatever lies under it (a moat bed, a valley floor), and the trestles
    // or piers beneath fold up just after the span they carried.
    const deck=Number(b.groundZ)||groundOf(b),L=Math.hypot(b.b.x-b.a.x,b.b.y-b.a.y)||1;
    const ux=(b.b.x-b.a.x)/L,uy=(b.b.y-b.a.y)/L,w=(Number(b.width)||1)/2,n=Math.max(1,Math.round(L/1.5));
    const at=(t,c)=>({x:b.a.x+ux*t*L-uy*c,y:b.a.y+uy*t*L+ux*c});
    const under=p=>typeof terrainElevation==='function'?terrainElevation(p):0;
    let first=null;
    for(let i=0;i<n;i++){
      const t0=i/n,t1=(i+1)/n,mid=at((t0+t1)/2,0),g=Math.min(deck,under(mid)),delay=i*.22;
      const lean={x:-uy*(Math.sin(i*2.3)*.6)+ux*.2,y:ux*(Math.sin(i*2.3)*.6)+uy*.2};
      const r=startCollapse(b,deck-.15,deck+.22,{cause:'demolished',parts:[[at(t0,-w),at(t1,-w),at(t1,w),at(t0,w)]],ground:g,delay,lean});
      first=first||r;
      if(deck-g>.5)startCollapse(b,g,deck-.15,{cause:'demolished',parts:[[at(t0,-w*.8),at(t1,-w*.8),at(t1,w*.8),at(t0,w*.8)]],ground:g,delay:delay+.35,lean});
    }
    return first;
  }
  function breakDoor(g){
    delete g.drawbridge;                       // a raised drawbridge is smashed with the door
    g.closed=false;
    if(typeof invalidateNavigation==='function')invalidateNavigation(true);
    invalidateStructureScene(g);invalidateSceneCache();markDirty(true,true,true);renderFunctionPanel();redraw();
    status('The gate is broken in');
  }
  // World 3D gate decals follow the door's state (DECAL_KEYS in settlement-world3d.js).
  const DOOR_ASSETS={gatePortalDamaged:'./src/assets/architecture/gate_portal_damaged.png',
    gatePortalBroken:'./src/assets/architecture/gate_portal_broken.png'};
  function doorAsset(g){const st=doorStage(g);return st==='broken'?'gatePortalBroken':st==='damaged'?'gatePortalDamaged':'gatePortal'}
  function loadDoorAssets(){
    if(typeof Image!=='function'||typeof architectureSprites==='undefined')return;
    for(const [key,path] of Object.entries(DOOR_ASSETS)){
      const img=new Image();
      img.onload=()=>{
        architectureSprites[key]=img;
        invalidateSceneCache();redraw();
      };
      img.src=path+'?v=prepared-1';
    }
  }
  window.addEventListener?.('DOMContentLoaded',loadDoorAssets);
  function attackStructure(id,weapon,force=1,part='core'){
    const s=State.structures.find(x=>x.id===id);
    if(!s||underConstruction(s)||!BASE_HEALTH[s.type])return{ok:false,damage:0,reason:'Invalid or unfinished fortification'};
    const power=Number(force);
    if(!Number.isFinite(power)||power<=0)return{ok:false,damage:0,reason:'Invalid attack force'};
    // Walls/palisades retain their per-bay hit positions. Reject invalid targets
    // rather than silently redirecting a miss or a non-existent door to the core.
    if(isLinear(s)){
      const where=part==='core'?null:part;
      const valid=where===null||
        (Number.isInteger(where)&&where>=0&&where<bays(s).length)||
        (where&&typeof where==='object'&&Number.isFinite(where.x)&&Number.isFinite(where.y));
      if(!valid)return{ok:false,damage:0,reason:'Invalid wall bay or impact point'};
      return attackWall(s,weapon,power,where);
    }
    // A finite world-space hit point is a valid CORE target for a tower or
    // building and supplies the impact direction to storey/ruin collapses.
    const impactPoint=part&&typeof part==='object'&&Number.isFinite(part.x)&&Number.isFinite(part.y);
    if(part!=='core'&&!(part==='door'&&s.type==='gate')&&!impactPoint)
      return{ok:false,damage:0,reason:'Invalid structure component'};
    // A hit next to a room's exterior element (the garderobe box) brings that down first.
    const ext=impactPoint&&window.ConquerRoomExterior?.at(s,part);
    if(ext)return attackRoomExterior(s,ext,weapon,power);
    const stats=integrity(s),section=gateSection(s,part,weapon),hp=stats[section];
    const factor=effectiveness(weapon,s,section);
    if(!factor)return{ok:false,damage:0,reason:'Weapon cannot damage this material'};
    if(!hp||hp.hp<=0)return{ok:false,damage:0,reason:'Section already destroyed'};
    const damage=Math.min(hp.hp,power*factor);
    if(!damage)return{ok:false,damage:0,reason:'No force applied'};
    const stageBefore=doorStage(s);
    hp.hp=Math.max(0,hp.hp-damage);
    const from=impactPoint?part:null;
    if(section==='portcullis'){
      if(hp.hp===0)window.ConquerGates?.wreckPortcullis?.(s);
      else{markDirty(false,false,true);redraw()}
    }
    else if(section==='door'&&hp.hp===0)breakDoor(s);
    else if(section==='door'&&doorStage(s)!==stageBefore){invalidateStructureScene(s);markDirty(false,false,true);redraw()}
    else if(section==='core'&&hp.hp===0)destroyStructure(s,from);
    else if(section==='core'&&storeyCollapse(s,from)){}
    else{
      markDirty(false,false,true);redraw();
    }
    return{ok:true,part:section,damage,remaining:hp.hp,max:hp.max,destroyed:hp.hp===0};
  }
  // The element falls on its own: its room keeps the function but serves nobody until repaired.
  function attackRoomExterior(s,e,weapon,power){
    const RE=window.ConquerRoomExterior,factor=effectiveness(weapon,s,'core');
    if(!factor)return{ok:false,damage:0,reason:'Weapon cannot damage this material'};
    const hp=RE.hp(s,e),damage=Math.min(hp.hp,power*factor);
    s.roomExteriorHp[e.index]=hp.hp-damage;
    if(hp.hp-damage<=0){
      const c=RE.collapseParts(e),g=groundOf(s);
      if(c)startCollapse(s,g+c.z0,g+c.z1,{cause:'room-exterior-'+e.index,parts:c.parts});
      invalidateStructureScene(s);invalidateSceneCache();markDirty(true,true,true);renderFunctionPanel();
    }else markDirty(false,false,true);
    redraw();
    return{ok:true,part:'roomExterior',fn:e.fn,index:e.index,damage,remaining:Math.max(0,hp.hp-damage),max:hp.max,destroyed:hp.hp-damage<=0};
  }
  function repairRoomExterior(id,index){
    const s=State.structures.find(x=>x.id===id),cost=ROOM_EXTERIOR_REPAIR;
    if(!s||!window.ConquerRoomExterior?.broken(s,index))return false;
    if(Object.entries(cost).some(([k,v])=>(State.resources[k]||0)<v)){status('Not enough resources to repair');return false}
    for(const [k,v] of Object.entries(cost))State.resources[k]-=v;
    window.ConquerRoomExterior.repair(s,index);
    invalidateStructureScene(s);invalidateSceneCache();markDirty(true,true,true);renderUI();renderFunctionPanel();redraw();
    return true;
  }
  // Towers and gatehouses fail a storey at a time: at 2/3 and 1/3 of their health the
  // top storey comes down (the structure loses a level, its rooms and slots up there),
  // what is left is a sound lower tower with the health it still had.
  function storeyCollapse(s,from){
    if(!['tower','gate'].includes(s.type))return false;
    const hp=s.siegeIntegrity.core;let fell=false;
    for(let L=structureLevel(s);L>1&&hp.hp/hp.max<=(L-1)/L+1e-9;L=structureLevel(s)){
      const f=hp.hp/hp.max,g=groundOf(s),oldH=structureHeight(s);
      s.level=L-1;s.brokenTop=true;                 // the crown is gone: no roof, merlons or deck
      const newH=structureHeight(s),max=healthMaximum(s);
      hp.max=max;hp.hp=Math.min(max,max*f*L/(L-1));
      if(typeof normalizeFunctions==='function')normalizeFunctions(s);
      startCollapse(s,g+newH,g+oldH+.35,{cause:'storey',lean:from?{x:s.x-from.x,y:s.y-from.y}:null});
      fell=true;
    }
    if(!fell)return false;
    window.ConquerCombat?.invalidateArchers?.();
    window.ConquerWallWalk?.invalidate();
    invalidateStructureScene(s);invalidateSceneCache();markDirty(true,true,true);renderFunctionPanel();redraw();
    return true;
  }
  // A fallen mill stays where it stood as its own ruin model (ConquerIndustries3D):
  // the cap and sails, or the upper floor and roof, come down in a timber collapse.
  function ruinMill(s,from){
    // Heights in U (1 U = 3.5 m): the stump keeps ~2.5 m of tower or ~1.8 m of walls.
    const g=Number(s.groundZ)||groundOf(s),wind=s.type==='windmill';
    const fall=startCollapse(s,g+(wind?.7:.5),g+(wind?2.35:1.75),{cause:'ruin',palette:collapsePalette({type:'house'}),material:'timber',
      lean:from?{x:s.x-from.x,y:s.y-from.y}:null});
    if(fall){fall.spec.transient=true;fall.spec.stump=false}
    const stump={id:s.id,type:'ruin',ruinOf:s.type,w:s.w,h:s.h,x:s.x,y:s.y,angle:s.angle||0,rotationStep:s.rotationStep,
      groundZ:s.groundZ,ruinHeight:wind?.8:.55,ruinDay:State.clock.day};
    for(const k of Object.keys(s))delete s[k];
    for(const [k,v] of Object.entries(stump))if(v!==undefined)s[k]=v;
    if(typeof invalidateNavigation==='function')invalidateNavigation(true);
    invalidateSceneCache();markDirty(true,true,true);renderFunctionPanel();redraw();
  }
  function destroyStructure(s,from=null){
    if(isMill(s))return ruinMill(s,from);
    // Stone towers and gatehouses are left as ruined stumps (they keep closing the walls).
    if(['tower','gate'].includes(s.type)&&!(s.type==='tower'&&isWoodTower(s))&&!(typeof isWoodGate==='function'&&isWoodGate(s)))return ruinStructure(s,from);
    // Everything standing comes down; walls that leant on it stay as open ends.
    const g=groundOf(s),H=structureHeight(s)+(['tower','gate'].includes(s.type)?.35:0);
    // The town hall comes down hall first, then its taller civic tower from its own height.
    // The Bargello the same way, its turret after the house.
    if((s.type==='townhall'||s.type==='bargello')&&typeof civicParts==='function'){
      const L=civicLevel(s),lean=from?{x:s.x-from.x,y:s.y-from.y}:null,bar=s.type==='bargello';
      for(const part of civicParts(s)){const tower=part.role==='tower';
        startCollapse(s,g,g+(bar?(tower?[3.9,4.9]:[2.4,2.7]):(tower?[3.9,5.8,8.2]:[2.8,2.9,3.8]))[L-1],{parts:[part.points],lean,cause:tower?'collapse-tower':'collapse',...(tower?{delay:.3}:{})})}
    }else if(!isLinear(s)&&H>.2)startCollapse(s,g,g+H,{lean:from?{x:(s.x??0)-from.x,y:(s.y??0)-from.y}:null});
    else{const x=state();x.ruins.push({id:s.id,type:s.type,x:s.x??(s.a.x+s.b.x)/2,y:s.y??(s.a.y+s.b.y)/2,day:State.clock.day})}
    // Exterior elements of its rooms (a garderobe on its corbels) come down with it.
    for(const e of window.ConquerRoomExterior?.elements(s)||[]){
      const c=window.ConquerRoomExterior.collapseParts(e);
      if(c)startCollapse(s,g+c.z0,g+c.z1,{cause:'room-exterior-'+e.index,parts:c.parts,delay:.2});
    }
    for(const w of State.structures){
      if(w.aSnap===s.id)w.aSnap=null;
      if(w.bSnap===s.id)w.bSnap=null;
    }
    // Houses live in the urban geometry cache: drop it or the fallen house stays drawn.
    if(s.type==='house'&&typeof invalidateUrbanGeometry==='function')invalidateUrbanGeometry();
    if(s.type==='tower'&&typeof detachSubtowerChildren==='function')detachSubtowerChildren(s.id);
    State.structures=State.structures.filter(x=>x.id!==s.id);
    window.ConquerWallWalk?.invalidate();
    if(State.selectedId===s.id)State.selectedId=null;
    if(typeof invalidateNavigation==='function')invalidateNavigation(true);
    invalidateSceneCache();
    markDirty(true,true,true);
    renderFunctionPanel();redraw();
  }
  function crack(origin,z,k){
    const p=w2s(origin,z),s=.6+k;
    ctx.strokeStyle='rgba(45,24,18,.9)';ctx.lineWidth=Math.max(1,State.view.scale*2);
    ctx.beginPath();ctx.moveTo(p.x-5*s,p.y-5*s);ctx.lineTo(p.x+2*s,p.y+s);
    ctx.lineTo(p.x-2*s,p.y+7*s);ctx.lineTo(p.x+6*s,p.y+12*s);ctx.stroke();
  }
  function drawOverlay(){
    ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
    for(const s of State.structures){
      const hp=s.siegeIntegrity?.core;
      if(!hp||hp.hp>=hp.max||hp.hp<=0)continue;
      // Walls crack bay by bay, where they were hit.
      if(isLinear(s)&&Array.isArray(s.siegeIntegrity.bays)){
        const L=lengthOf(s)||1;
        for(const b of s.siegeIntegrity.bays)if(b.hp<b.max){
          const m=(b.from+b.to)/2/L;crack({x:s.a.x+(s.b.x-s.a.x)*m,y:s.a.y+(s.b.y-s.a.y)*m},structureHeight(s)*.55,1-b.hp/b.max);
        }
        continue;
      }
      crack(s.x!==undefined?s:{x:(s.a.x+s.b.x)/2,y:(s.a.y+s.b.y)/2},structureHeight(s)*.55,.4);
    }
    // Collapses: dust over the falling blocks (the blocks and heaps are World 3D meshes).
    if(C()){
      for(const r of playing()){
        for(const d of C().dust(r.spec,now()-started.get(r.id))){
          const p=w2sRaw(d,d.z),q=w2sRaw({x:d.x+d.r,y:d.y},d.z),rad=Math.max(2,Math.hypot(q.x-p.x,q.y-p.y));
          ctx.fillStyle='rgba(190,176,152,'+d.a.toFixed(3)+')';ctx.beginPath();ctx.ellipse(p.x,p.y,rad,rad*.72,0,0,Math.PI*2);ctx.fill();
        }
      }
    }
    for(const r of state().ruins){
      if(r.spec)continue;
      if(r.type==='breach'&&r.a&&r.b)continue;   // drawn as 3D rubble (dynamicMeshes)
      const p=w2s(r,0),z=State.view.scale;
      ctx.fillStyle='#796653';ctx.strokeStyle='#49372c';ctx.lineWidth=1;
      ctx.beginPath();ctx.ellipse(p.x,p.y,Math.max(3,8*z),Math.max(2,4*z),0,0,Math.PI*2);ctx.fill();ctx.stroke();
    }
    ctx.restore();
    window.ConquerFire?.draw();                         // flames, smoke, burning shots
  }
  function summaryHtml(){
    const c=capacity(),x=state(),f=x.stock.food,d=dailyFoodDemand();
    const days=d>0?Math.floor(f/d):null,material=used('materials');
    const fmtDays=days===null?'∞':days+' d';
    const R=k=>typeof resIcon==='function'?resIcon(k):k;
    const buttons=['food','wood','stone','metal','equipment','gold','horses'].map(key=>{
      const group=MATERIAL_KEYS.includes(key)?'materials':key;
      const disabled=(c[group]||0)<=used(group)||(State.resources[key]||0)<=0;
      return '<button data-siege-transfer="'+key+'" '+(disabled?'disabled':'')+' title="Trasferisci al castello">+'+R(key)+'</button>';
    }).join('');
    return '<div class="slot"><div class="slot-label">Castle logistics · allocated stores</div>'+
      '<div class="legend live">'+R('food')+' '+fmt(f)+'/'+fmt(c.food)+' · '+fmtDays+' autonomy · Daily '+d.toFixed(1)+
      '<br>'+R('materials')+' '+fmt(material)+'/'+fmt(c.materials)+' · '+R('equipment')+' '+fmt(x.stock.equipment)+'/'+fmt(c.equipment)+
      '<br>'+R('horses')+' '+fmt(x.stock.horses)+'/'+fmt(c.horses)+' · '+R('gold')+' '+fmt(x.stock.gold)+'/'+fmt(c.gold)+
      '<br>Kitchen '+fmt(c.meals)+' meals/d · Barracks '+fmt(c.soldiers)+' · Knights '+fmt(c.knights)+
      '<br>Cisterns '+fmt(c.water)+' people'+
      (()=>{const p=prestige(),m=mewsCount();return'<br>Prestige '+fmt(p.total)+(m?' · Falconry hunts '+fmt(m*MEWS_FOOD)+' food/d':'')})()+
      (x.starvationDays>0?'<br>⚠ Supply shortfall '+x.starvationDays.toFixed(1)+' d':'')+
      (x.thirstDays>0?'<br>⚠ Water shortfall '+x.thirstDays.toFixed(1)+' d':'')+
      '<br>Hygiene '+fmt(x.hygiene)+' · Latrines serve '+fmt(SANITATION_FREE+latrineCapacity())+' / garrison '+fmt(garrison())+
      (sickShare()>0?' · ⚠ '+Math.round(sickShare()*100)+'% archers sick':'')+
      (x.horsesSlaughtered>0?'<br>⚠ Horses slaughtered for food '+fmt(x.horsesSlaughtered):'')+'</div>'+
      '<div class="grid3">'+buttons+'</div><div class="legend">Transfer up to 50 from settlement resources per click. Supply capacity depends on rooms.</div></div>';
  }
  // A fallen garderobe on this structure: its room is out of use until rebuilt.
  function roomExteriorHtml(s){
    const RE=window.ConquerRoomExterior;if(!RE||!s)return'';
    const broken=RE.elements(s,{broken:true}).filter(e=>e.broken);if(!broken.length)return'';
    const cost=Object.entries(ROOM_EXTERIOR_REPAIR).map(([k,v])=>v+' '+k).join(' · ');
    return broken.map(e=>'<div class="slot"><div class="slot-label">'+(FUNCTION_LABELS[e.fn]||e.fn)+' · floor '+(e.index+1)+' · collapsed</div>'+
      '<button data-room-exterior-repair="'+e.index+'" type="button">Rebuild ('+cost+')</button>'+
      '<div class="legend">The room serves nobody until its exterior element is rebuilt.</div></div>').join('');
  }
  function bindPanel(slots){
    slots.querySelectorAll('[data-room-exterior-repair]').forEach(btn=>btn.onclick=()=>{
      const s=selectedStructure();if(s&&repairRoomExterior(s.id,Number(btn.dataset.roomExteriorRepair)))status('Rebuilt');
    });
    slots.querySelectorAll('[data-siege-archer]').forEach(btn=>btn.onclick=()=>{
      const tower=selectedStructure();
      if(tower?.type==='tower')changeArchers(tower.id,Number(btn.dataset.siegeArcher));
    });
    slots.querySelectorAll('[data-siege-transfer]').forEach(btn=>btn.onclick=()=>{
      const out=transfer(btn.dataset.siegeTransfer);
      if(!out.accepted)status(out.reason);
      else status('Stored '+out.accepted+' '+btn.dataset.siegeTransfer);
    });
    slots.querySelectorAll('[data-siege-mastio]').forEach(btn=>btn.onclick=()=>assignMastio(btn.dataset.siegeMastio));
    slots.querySelectorAll('[data-siege-bay]').forEach(btn=>btn.onclick=()=>{
      const s=selectedStructure();if(!isLinear(s))return;
      const out=attackStructure(s.id,'trebuchet',10,Number(btn.dataset.siegeBay));
      status(out.ok?(out.breach?'Breccia aperta nella campata '+(out.bay+1):'Campata '+(out.bay+1)+' colpita · '+out.damage.toFixed(1)):out.reason);
      renderFunctionPanel();
    });
    slots.querySelectorAll('[data-gate-night]').forEach(btn=>btn.onclick=()=>{
      const s=selectedStructure();if(s?.type!=='gate')return;
      s.nightClose=btn.dataset.gateNight==='1';markDirty(false,false,true);renderFunctionPanel();
    });
    slots.querySelectorAll('[data-gate-closed]').forEach(btn=>btn.onclick=()=>{
      const s=selectedStructure();if(s?.type==='gate')setGateClosed(s.id,btn.dataset.gateClosed==='1');
    });
    slots.querySelectorAll('[data-siege-test]').forEach(btn=>btn.onclick=()=>{
      const s=selectedStructure();if(!s)return;
      const part=s.type==='gate'&&btn.dataset.siegeTest!=='trebuchet'?'door':'core';
      const out=attackStructure(s.id,btn.dataset.siegeTest,10,part);
      status(out.ok?(out.destroyed?(out.part==='portcullis'?'Portcullis wrecked · ':'Defence breached · '):(out.part==='portcullis'?'Portcullis hit · ':'Damage dealt · '))+out.damage.toFixed(1):out.reason);
      renderFunctionPanel();
    });
  }
  // DEV › Assedio: damage tests on the selected structure (moved out of the inspector).
  function siegeTest(tool){
    const s=selectedStructure();if(!s){status('Seleziona una struttura');return}
    const out=attackStructure(s.id,tool,10,s.type==='gate'&&tool!=='trebuchet'?'door':'core');
    status(out.ok?(out.destroyed?'Difesa sfondata · ':'Danno · ')+(out.damage||0).toFixed(1):out.reason);
    renderFunctionPanel();
  }
  if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('click',ev=>{
    const b=ev.target?.closest?.('#devPanel [data-siege-test]');if(b)siegeTest(b.dataset.siegeTest);
  });
  window.ConquerSiege={siegeTest,restore,state,initial,assignMastio,normalizeMastio,syncAutoMastio,ensureMastioHall,mastio,shelters,shelterCapacity,banquetSeats,shelterNeed,shelterStatus,armories,allowed,sanitizeRooms,
    capacity,used,transfer,civilians,dailyFoodDemand,water,wellReachable,cisternTaps,tick,stableUnits,spareHorses,slaughterHorses,HORSE_FOOD,mewsCount,prestige,PRESTIGE,MEWS_FOOD,integrity,effectiveness,attackStructure,
    drawOverlay,summaryHtml,bindPanel,WEAPONS,healthMaximum,
    circleCaptureRecords,circleDepots,circleStoreInventory,captureCircleSector,activeRooms,
    releaseCircleSector,
    bays,bayIndexAt,assaultCheck,dynamicMeshes,BAY_TARGET,doorStage,gateClosed,gateBreached,PORTCULLIS_HEALTH,setGateClosed,doorAsset,collapseBridge,isNight,gateNightWatch,startCollapse,rubbleAt,rubbleBlocks,rubbleFactor,collapsing:()=>playing().map(r=>r.id),needsAnimation:()=>playing().length>0,
    archerSlots,stationedArchers:tower=>stationedArchers(tower),occupiedArcherSlots,changeArchers,
    garrison,latrineCapacity,hygieneTarget,sickShare,roomExteriorHtml,repairRoomExterior};
})();
