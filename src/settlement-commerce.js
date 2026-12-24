'use strict';
// CONQUER Commerce: autonomous L2 (artisan) street workshops producing "Beni L3" priced
// weekly with a one-week lag, L3 services, L4 productive-site capital and L4+
// intercity traveler manifests. Workshop rules come from ConquerUrbanEconomy,
// goods and prices from ConquerMarketEconomy. Sales move real household coins.
(() => {
  const Urban=window.ConquerUrbanEconomy,Market=window.ConquerMarketEconomy;
  // One workshop catalog: the autonomous urban trades and their L3 goods.
  const WORKSHOP_KINDS=Object.freeze(Object.fromEntries(Object.entries(Urban.WORKSHOP_TYPES).map(([type,spec])=>
    [type,Object.freeze({label:spec.label,demand:spec.demand,outputs:[Market.WORKSHOP_OUTPUT[type]],channel:'local'})])));
  // Earlier #55 blueprint trades map onto the urban catalog.
  const LEGACY_KINDS=Object.freeze({tanner:'leatherworker',smith:'blacksmith',jeweler:'goldsmith',herbalist:'potter'});
  // Weekly L3 goods wanted per resident, by class (before tradeWeight).
  const L3_GOODS_NEED=Object.freeze({L1:0,L2:.04,L3:.08,L4:.2});
  const SHOP_OUTPUT_PER_DAY=1;
  // SHOP-L3-ADV (D-SHOP-L3-261119): a merchant L3 house runs an advanced workshop staffed by two
  // L2 artisans (the second adult of an L2 household; the first keeps his own shop at home).
  // Two hands: 2.5x a home shop; one: 1x; none: shut. Takings pay the artisans' wage first
  // (monthly L2 wage over 20 shifts, per worker-day), the rest is the L3 owner's margin.
  const ADVANCED=Object.freeze({workers:2,output:2.5,outputShort:1,shiftsPerMonth:20});
  const SERVICE_KINDS=Object.freeze({
    tavern:Object.freeze({operatorTier:3,kind:'lodging',income:'not-simulated'}),
    church:Object.freeze({operatorTier:3,kind:'worship',income:'not-simulated'})
  });
  const PRIMARY_KINDS=Object.freeze(['field','loggingCamp','quarry','mine','vineyard']);
  // A physical gold CHEST travels with the convoy, not as a market commodity.
  // Coins occupy negligible trading-bed capacity, but remain real money.
  // One shipment = one type of merchandise; coins are the only permitted
  // companion.
  //
  // PESO E INGOMBRO (D-CARGO-261221). A load has two measures, weight (peso) and bulk
  // (ingombro), and every mean of transport two limits: it takes as many vehicles as
  // the stricter of the two asks. Stone fills a wagon by weight long before its bed is
  // full; logs fill the bed long before the axles are loaded. Both measures use the
  // same scale: the ox wagon carries 100 of each. `capacity` stays the weight limit
  // (the old single "points" scale), `volume` is the bulk limit. Numbers are a
  // balancing proposal.
  //
  // The scale of means (product owner, 21/12/2026), smallest first:
  //   land: pochissime a spalla (zaino, cesto, sacco) · poche a dorso di mulo, con le
  //         bisacce, condotto a piedi (uno o due muli) · alcune sul carretto a due ruote ·
  //         gran quantità sul carro a quattro ruote con due buoi;
  //   sea:  molte sulla nave piccola · moltissime sulla nave grande.
  // `animal`/`animals` are the draught or pack beasts the mean needs; `maxUnits` is how
  // many of them one carrier leads (a muleteer leads up to two mules); `speed` is the
  // strategic pace against standard infantry = 1 (D-WORLD-SPEED-261115), recorded and
  // not yet used by the convoy ETA.
  const WAGON_CAPACITY=100, WAGON_DAY_COST=0.2;
  const INN_BEDS=Object.freeze({base:4,perLodging:6});
  const VEHICLES=Object.freeze({
    porter:Object.freeze({capacity:3,volume:3,goldPerDay:.03,horses:0,animal:null,animals:0,passengers:0,
      use:'on-foot-small-cargo',route:'land',rank:1,maxUnits:1,speed:1,label:'A spalla'}),
    mule:Object.freeze({capacity:12,volume:12,goldPerDay:.06,horses:0,animal:'mule',animals:1,passengers:0,
      use:'pack-animal',route:'land',rank:2,maxUnits:2,speed:1,label:'Mulo con bisacce'}),
    cart:Object.freeze({capacity:40,volume:40,goldPerDay:.10,horses:1,animal:'horse',animals:1,passengers:0,
      use:'local-small-cargo',route:'land',rank:3,maxUnits:1,speed:1.5,label:'Carretto a due ruote'}),
    wagon:Object.freeze({capacity:100,volume:100,goldPerDay:.20,horses:0,animal:'ox',animals:2,passengers:0,
      use:'freight',route:'land',rank:4,maxUnits:1,speed:.8,label:'Carro a buoi'}),
    // L2 families on the move: the four-wheel wagon under a canvas tilt, people and their
    // tools, no trade goods. Team provisional (same as the freight wagon, still open).
    coveredWagon:Object.freeze({capacity:0,volume:0,goldPerDay:.20,horses:0,animal:'ox',animals:2,passengers:6,
      use:'family-passengers',route:'land',speed:.8,label:'Carro coperto telato'}),
    coach:Object.freeze({capacity:0,goldPerDay:.30,horses:2,passengers:2,use:'noble-passengers',route:'land',speed:1.5,label:'Carrozza'}),
    // Merchant ships (settlement-sea-convoys.js): a small ship holds three wagons, a large one nine.
    shipSmall:Object.freeze({capacity:300,volume:300,goldPerDay:.45,horses:0,passengers:0,use:'sea-freight',ship:true,
      wagonsEach:3,model:'caravella',route:'sea',rank:1,maxUnits:1,label:'Nave piccola'}),
    shipLarge:Object.freeze({capacity:900,volume:900,goldPerDay:1.1,horses:0,passengers:0,use:'sea-freight',ship:true,
      wagonsEach:9,model:'cocca',route:'sea',rank:2,maxUnits:1,label:'Nave grande'})
  });
  // Weight and bulk of ONE unit of each good. Weights are the old 100-point table;
  // bulk is new: dense goods (stone, clay, metal) are limited by weight, light and
  // awkward ones (logs, sacks, gear, cloth, pottery) by bulk.
  const CARGO_LOAD=Object.freeze({
    food:Object.freeze({weight:2,volume:2.5}),       // grain in sacks
    wood:Object.freeze({weight:5,volume:8}),         // logs
    stone:Object.freeze({weight:10,volume:4}),       // dressed blocks
    clay:Object.freeze({weight:10,volume:5}),
    metal:Object.freeze({weight:8,volume:2}),        // bars and ingots
    equipment:Object.freeze({weight:3,volume:4}),    // weapons, armour, tools
    luxury:Object.freeze({weight:1,volume:1.5}),     // cloth, spices, wine in casks
    // L3 goods of the workshops (ConquerMarketEconomy.COMMODITIES)
    leatherGoods:Object.freeze({weight:1,volume:2}),
    metalGoods:Object.freeze({weight:4,volume:2}),
    pottery:Object.freeze({weight:3,volume:4}),
    textiles:Object.freeze({weight:1,volume:2}),
    jewelry:Object.freeze({weight:.2,volume:.1})
  });
  const CARGO_WEIGHTS=Object.freeze(Object.fromEntries(
    ['food','wood','stone','clay','metal','equipment','luxury'].map(g=>[g,CARGO_LOAD[g].weight])));
  // Visitors, immigrants and emigrants travel by social class (L1 servi … L4 nobili).
  const TRAVEL_BY_CLASS=Object.freeze({L1:'onFoot',L2:'coveredWagon',L3:'horse',L4:'coach'});
  const MEANS_BY_ROUTE=Object.freeze({
    land:Object.freeze(Object.keys(VEHICLES).filter(k=>VEHICLES[k].route==='land'&&VEHICLES[k].rank).sort((a,b)=>VEHICLES[a].rank-VEHICLES[b].rank)),
    sea:Object.freeze(Object.keys(VEHICLES).filter(k=>VEHICLES[k].route==='sea'&&VEHICLES[k].rank).sort((a,b)=>VEHICLES[a].rank-VEHICLES[b].rank))
  });
  const roundGold=n=>Math.round((n+Number.EPSILON)*1000)/1000;
  const round3=n=>Math.round((n+Number.EPSILON)*1000)/1000;
  const validCoins=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&
    n<=1e9&&Math.abs(n-roundGold(n))<1e-8;
  // Weight and bulk of cargo lines [{good,qty}]; null for an unknown good or a bad quantity.
  function measureCargo(cargo=[]){
    if(!Array.isArray(cargo))return null;
    let weight=0,volume=0;
    for(const line of cargo){
      const unit=line&&Object.prototype.hasOwnProperty.call(CARGO_LOAD,line.good)?CARGO_LOAD[line.good]:null;
      if(!unit||!Number.isFinite(line.qty)||line.qty<0)return null;
      weight+=line.qty*unit.weight;volume+=line.qty*unit.volume;
    }
    if(!Number.isFinite(weight)||!Number.isFinite(volume)||weight>1e9||volume>1e9)return null;
    return{weight:round3(weight),volume:round3(volume)};
  }
  // How many of a mean a load needs: the stricter of weight and bulk.
  function unitsFor(vehicle,load){
    const v=VEHICLES[vehicle];
    if(!v||!(v.capacity>0)||!load)return null;
    const vol=v.volume??v.capacity,w=load.weight/v.capacity,b=load.volume/vol;
    const byWeight=w>0?Math.ceil(w-1e-9):0,byVolume=b>0?Math.ceil(b-1e-9):0;
    return{units:Math.max(byWeight,byVolume),byWeight,byVolume,
      limitedBy:w<=0&&b<=0?null:w>=b?'weight':'volume'};
  }
  // How a traveller of a social class (1..4 or 'L1'..'L4') moves: on foot, covered wagon, horse, coach.
  const travelMeanFor=tier=>TRAVEL_BY_CLASS[typeof tier==='number'?'L'+tier:tier]||null;
  // The scale: the smallest mean of the route that takes the whole load in one go
  // (within its maxUnits); past the largest, as many of the largest as needed.
  function chooseVehicle(load,route='land'){
    const list=MEANS_BY_ROUTE[route];
    if(!list||!load)return null;
    for(const k of list){
      const u=unitsFor(k,load);
      if(u&&u.units<=VEHICLES[k].maxUnits)return k;
    }
    return list[list.length-1];
  }
  // How much of one good a single unit of a mean carries (both limits respected).
  function maxQtyFor(vehicle,good){
    const v=VEHICLES[vehicle],unit=CARGO_LOAD[good];
    if(!v||!unit||!(v.capacity>0))return 0;
    return Math.min(v.capacity/unit.weight,(v.volume??v.capacity)/unit.volume);
  }
  // vehicle: a mean of VEHICLES, or 'land'/'sea' to let the scale choose.
  function caravanQuote(cargo=[],coinGold=0,{legacyMixed=false,vehicle='wagon'}={}){
    if(!Array.isArray(cargo)||(!legacyMixed&&cargo.length>1)||
      !validCoins(coinGold)||cargo.some(line=>
        !line||!Object.prototype.hasOwnProperty.call(CARGO_WEIGHTS,line.good)||
        !window.ConquerEconomy?.GOODS?.includes(line.good)||
        !Number.isFinite(line.qty)||line.qty<=0))return null;
    const load=measureCargo(cargo);
    if(!load)return null;
    if(MEANS_BY_ROUTE[vehicle])vehicle=chooseVehicle(load,vehicle);
    const v=VEHICLES[vehicle];
    if(!v||!(v.capacity>0))return null;
    const fit=unitsFor(vehicle,load);
    // A coin-funded buying expedition brings an EMPTY vehicle for purchases.
    // Coin weight is intentionally independent from the bed's limits.
    const wagons=fit.units>0?fit.units:coinGold>0?1:0;
    const cap=v.capacity,vol=v.volume??v.capacity;
    return{mode:vehicle,capacity:cap,volumeCapacity:vol,
      loadPoints:load.weight,loadWeight:load.weight,loadVolume:load.volume,limitedBy:fit.limitedBy,
      wagons,freePoints:round3(wagons*cap-load.weight),freeVolume:round3(wagons*vol-load.volume),
      goldPerDay:roundGold(wagons*v.goldPerDay)};
  }
  const validId=id=>typeof id==='string'&&id.length>0&&id.length<=128;
  const finite=n=>Number.isFinite(+n)?+n:0;
  const completed=s=>!!s&&!s.destroyed&&!s.abandoned&&
    !(typeof underConstruction==='function'&&underConstruction(s));
  const localId=()=>State.village?.founded?String(State.village.wellId||''):'';
  const structure=id=>(State.structures||[]).find(s=>String(s.id)===String(id));
  const houseOfTier=(id,tier)=>{
    const h=structure(id);
    return h?.type==='house'&&(completed(h)||typeof houseInhabited==='function'&&!h.destroyed&&!h.abandoned&&houseInhabited(h))&&
      (window.ConquerSocialClasses?.tierOfHouse?.(h)??
        (typeof houseLevel==='function'?houseLevel(h):Number(h.houseLevel||1)))===tier?h:null;
  };
  const l2House=id=>houseOfTier(id,2);
  const l3House=id=>houseOfTier(id,3);
  // Only merchant households (not scribes or magistrates) run an advanced workshop.
  const merchantHouse=id=>{
    const h=l3House(id),SC=window.ConquerSocialClasses;
    if(!h)return null;
    return (SC?.educatedProfession?SC.educatedProfession(h,State.structures||[]):'merchant')==='merchant'?h:null;
  };
  const advanced=shop=>shop?.grade==='advanced';
  // The shop's house still fits its grade: home shops on L2, advanced shops on merchant L3.
  const shopHouse=(id,shop)=>advanced(shop)?merchantHouse(id):l2House(id);
  // The L2 household member an advanced workshop can hire: the second adult man.
  function hireableId(h){
    const SC=window.ConquerSocialClasses;
    const heads=SC?.householdHeadIds?SC.householdHeadIds(h):[String(h.id)+':m:0',String(h.id)+':m:1'];
    return heads.length>=2?heads[1]:null;
  }
  function state(){
    const econ=window.ConquerEconomy?.state?.();
    if(!econ)return null;
    const c=econ.commerce||(econ.commerce={
      version:4,shops:{},services:{},journeys:{}
    });
    // Add fields to older economic saves, without rewriting legacy inventory.
    if(!c.shops||typeof c.shops!=='object')c.shops={};
    for(const shop of Object.values(c.shops)){
      if(LEGACY_KINDS[shop.kind])shop.kind=LEGACY_KINDS[shop.kind];
      if(shop.status==='blueprint')shop.status='active';
      shop.state??='closed';shop.revenue=finite(shop.revenue);shop.produced=finite(shop.produced);
      if(shop.grade!=='advanced')shop.grade='basic';
      if(advanced(shop)){
        if(!Array.isArray(shop.workers))shop.workers=[];
        shop.wagesDue=finite(shop.wagesDue);shop.wagesPaid=finite(shop.wagesPaid);shop.margin=finite(shop.margin);
      }
    }
    if(!c.goods||typeof c.goods!=='object')c.goods={};
    for(const id of Object.keys(Market.COMMODITIES))c.goods[id]=Math.max(0,finite(c.goods[id]));
    if(!c.market||typeof c.market!=='object')
      c.market=Market.createMarketState(localId()||'local',
        Object.fromEntries(Object.entries(Market.COMMODITIES).map(([id,item])=>[id,item.basePrice])));
    if(!c.week||typeof c.week!=='object')c.week={index:null,supply:{},demand:{},sold:{}};
    if(!c.services||typeof c.services!=='object')c.services={};
    if(!c.journeys||typeof c.journeys!=='object')c.journeys={};
    // Migration must be visible even to callers that read state() without
    // invoking sync(). Old manifests did not have a money payload.
    for(const j of Object.values(c.journeys)){
      if(!j.chest){
        // V2 saves held real L4 coins as 'purse.reservedGold'. Preserve the
        // ledger hold in place and rename exactly once, without refund/mint.
        j.chest=j.purse?{gold:j.purse.gold||0,reservedGold:j.purse.reservedGold||0}:
          {gold:0,reservedGold:0};
      }
      delete j.purse;
      if(!j.transport)j.transport=caravanQuote(j.cargo||[],j.chest.gold,{legacyMixed:true});
    }
    c.version=4;
    return c;
  }
  function sync(){
    const c=state();
    if(!c)return null;
    for(const [id,shop] of Object.entries(c.shops)){
      if(!WORKSHOP_KINDS[shop.kind]){delete c.shops[id];continue}
      // A home shop whose house became a merchant L3 house grows into an advanced workshop.
      if(!advanced(shop)&&!l2House(id)&&merchantHouse(id))makeAdvanced(shop,id);
      if(!shopHouse(id,shop)){delete c.shops[id];continue}
      // Hands whose household is gone, or no longer L2, leave the workshop.
      if(advanced(shop)){
        const hands=new Set((State.structures||[]).filter(h=>h.type==='house'&&l2House(h.id)).map(hireableId));
        shop.workers=shop.workers.filter(w=>hands.has(w));shop.artisanId=shop.workers[0]||null;
      }
    }
    for(const [id,entry] of Object.entries(c.services)){
      const s=structure(id);
      if(!s||!completed(s)||!SERVICE_KINDS[s.type]){
        delete c.services[id];continue;
      }
      entry.type=s.type;
      if(entry.operatorHouseId&&!l3House(entry.operatorHouseId))
        entry.operatorHouseId=null;
      entry.guestCapacity=s.type==='tavern'?
        (entry.bedsSet?Math.max(0,Math.floor(finite(entry.guestCapacity))):defaultInnBeds(s)):0;
    }
    for(const s of State.structures||[]){
      if(!completed(s)||!SERVICE_KINDS[s.type])continue;
      if(!c.services[s.id])c.services[s.id]={
        structureId:String(s.id),type:s.type,operatorHouseId:null,
        // D-VISIT-261221: an inn has beds even before anyone sets them.
        bedsSet:s.type==='tavern'&&Number.isFinite(+s.guestCapacity)&&s.guestCapacity!=null,
        guestCapacity:s.type==='tavern'?
          (Number.isFinite(+s.guestCapacity)&&s.guestCapacity!=null?Math.max(0,Math.floor(+s.guestCapacity)):defaultInnBeds(s)):0
      };
    }
    for(const j of Object.values(c.journeys)){
      if(j.lodgingId&&!c.services[j.lodgingId]){
        j.lodgingId=null;
        if(j.status==='lodged')j.status='arrived';
      }
    }
    return c;
  }
  function openShop(c,id,kind,source,day,grade='basic'){
    c.shops[id]={houseId:id,kind,ownerTier:2,channel:'local',status:'active',source,grade:'basic',
      artisanId:id+':m:0',state:'closed',createdDay:Math.floor(finite(day)),revenue:0,produced:0};
    if(grade==='advanced')makeAdvanced(c.shops[id],id);
  }
  function makeAdvanced(shop,id){
    Object.assign(shop,{grade:'advanced',ownerTier:3,ownerHouseId:String(id),
      workers:Array.isArray(shop.workers)?shop.workers:[],artisanId:null,
      wagesDue:finite(shop.wagesDue),wagesPaid:finite(shop.wagesPaid),margin:finite(shop.margin)});
  }
  // Every hired hand, by resident id.
  function hires(c){
    const out=new Map();
    for(const shop of Object.values(c.shops))if(advanced(shop))for(const w of shop.workers)out.set(w,shop);
    return out;
  }
  // Fill the advanced workshops' benches from the nearest L2 households (id order breaks ties).
  function staffAdvanced(c){
    const taken=hires(c);
    const pool=(State.structures||[]).filter(h=>h.type==='house'&&l2House(h.id)).map(h=>({h,id:hireableId(h)}))
      .filter(x=>x.id&&!taken.has(x.id));
    for(const [houseId,shop] of Object.entries(c.shops).sort(([a],[b])=>a.localeCompare(b))){
      if(!advanced(shop)||shop.workers.length>=ADVANCED.workers)continue;
      const home=structure(houseId);if(!home)continue;
      pool.sort((a,b)=>Math.hypot(a.h.x-home.x,a.h.y-home.y)-Math.hypot(b.h.x-home.x,b.h.y-home.y)||String(a.h.id).localeCompare(String(b.h.id)));
      while(shop.workers.length<ADVANCED.workers&&pool.length){
        const x=pool.shift();shop.workers.push(x.id);taken.set(x.id,shop);
      }
      shop.artisanId=shop.workers[0]||null;
    }
  }
  // Workshop output per workday relative to a home shop (before the guild bonus).
  function outputFactor(shop){
    if(!advanced(shop))return 1;
    const n=shop.workers?.length||0;
    return n>=ADVANCED.workers?ADVANCED.output:n>0?ADVANCED.outputShort:0;
  }
  // Explicit registration (tests, future UI); the simulation spawns autonomously.
  function registerShop(houseId,kind){
    const c=sync(),id=String(houseId);
    if(!c||!validId(id)||!l2House(id)||!WORKSHOP_KINDS[kind])return false;
    if(Object.values(c.services).some(s=>s.operatorHouseId===id))return false;
    openShop(c,id,kind,'registered',State.clock?.day);
    State.dirty=true;return true;
  }
  // Explicit advanced workshop on a merchant L3 house (tests, future UI); staffed on the next day.
  function registerAdvancedShop(houseId,kind){
    const c=sync(),id=String(houseId);
    if(!c||!validId(id)||!merchantHouse(id)||!WORKSHOP_KINDS[kind]||c.shops[id])return false;
    if(Object.values(c.services).some(s=>s.operatorHouseId===id))return false;
    openShop(c,id,kind,'registered',State.clock?.day,'advanced');
    staffAdvanced(c);
    State.dirty=true;return true;
  }
  // The advanced workshop an L2 resident is hired at: {shop, structure, index} or null.
  function hireOf(residentId){
    const c=state();if(!c)return null;
    for(const [id,shop] of Object.entries(c.shops)){
      if(!advanced(shop))continue;
      const index=shop.workers.indexOf(String(residentId));
      if(index>=0){const s=structure(id);return s?{shop,structure:s,index}:null}
    }
    return null;
  }
  // Deterministic per seed, house and day: reloading never reshuffles trades.
  function seededRandom(key){
    let h=2166136261;
    for(const ch of String(State.seed)+'|'+key){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)>>>0}
    return(h%100000)/100000;
  }
  function residents(){return window.ConquerEconomy?.population?.()||{L1:0,L2:0,L3:0,L4:0}}
  function sectorDemand(pop){
    const total=Math.max(1,pop.L1+pop.L2+pop.L3+pop.L4),urban=(pop.L2+pop.L3+pop.L4)/total;
    return{clothing:urban,household:urban,tools:Math.min(1,(pop.L1+pop.L2)/total+.2),luxury:pop.L4/total};
  }
  // Input availability per trade from real castle + market stocks (0..1).
  function tradeResources(){
    const e=window.ConquerEconomy?.state?.();
    const stock=g=>finite(e?.castle?.[g])+(e?.lots?.[g]||[]).reduce((n,l)=>n+finite(l.qty),0);
    const level=g=>Math.min(1,stock(g)/40);
    return{blacksmith:level('metal'),goldsmith:level('metal'),carpenter:level('wood'),
      leatherworker:level('wood'),potter:level('clay')||.5,weaver:.5,tailor:.5};
  }
  // Each completed L2 house without a shop or service gets an autonomous
  // workshop on a workday: one per house, trade drawn with soft weights.
  function spawnWorkshops(c,day){
    const busy=new Set([...Object.keys(c.shops),...Object.values(c.services).map(s=>s.operatorHouseId).filter(Boolean)]);
    const houses=(State.structures||[]).filter(h=>h.type==='house'&&l2House(h.id)&&!busy.has(String(h.id)))
      .sort((a,b)=>String(a.id).localeCompare(String(b.id)));
    const pop=residents(),welfare=finite(window.ConquerEconomy?.state?.()?.welfare)/100;
    const existing=Object.values(c.shops).map(s=>({houseId:s.houseId,artisanId:s.artisanId,type:s.kind}));
    let opened=0;
    // Merchant L3 houses open an advanced workshop when an L2 hand can be hired for it.
    const free=(State.structures||[]).filter(h=>h.type==='house'&&l2House(h.id)).map(hireableId)
      .filter(id=>id&&!hires(c).has(id)).length;
    const merchants=(State.structures||[]).filter(h=>h.type==='house'&&merchantHouse(h.id)&&!busy.has(String(h.id)))
      .sort((a,b)=>String(a.id).localeCompare(String(b.id))).slice(0,free);
    for(const h of merchants){
      const type=Urban.chooseWorkshopType({demand:sectorDemand(pop),resources:tradeResources(),prosperity:welfare,
        registry:Urban.workshopRegistry(existing),random:()=>seededRandom(h.id+'|adv|'+Math.floor(day))});
      if(!type)continue;
      openShop(c,String(h.id),type,'autonomous',day,'advanced');
      existing.push({houseId:String(h.id),artisanId:null,type});
      opened++;
    }
    for(const h of houses){
      const proposal=Urban.proposeWorkshops({
        houses:[{id:String(h.id),level:2}],artisans:[{id:String(h.id)+':m:0',tier:2}],existing,
        demand:sectorDemand(pop),resources:tradeResources(),prosperity:welfare,
        random:()=>seededRandom(h.id+'|'+Math.floor(day)),day:Math.floor(day)})[0];
      if(!proposal)continue;
      openShop(c,String(h.id),proposal.type,'autonomous',day);
      existing.push({houseId:proposal.houseId,artisanId:proposal.artisanId,type:proposal.type});
      opened++;
    }
    if(opened)State.dirty=true;
    return opened;
  }
  // Saturday: households buy L3 goods with their own coins, richest first;
  // artisans (wallet L2) receive the takings. No coin is created by residents; visiting
  // merchants (ConquerVisitors, D-VISIT-261221) buy last with coins from outside.
  function sellGoods(c,e,day=State.clock?.day){
    const shoppers=Math.max(0,finite(window.ConquerVisitors?.shoppers?.(day)));
    const pop=residents(),prices=c.market.prices,sold={},demand={};
    // OUTLAWS: brigands holding a road keep merchants away; fewer goods change hands.
    const trade=Math.max(0,Math.min(1,finite(window.ConquerOutlaws?.tradeFactor?.()??1)));
    for(const [id,item] of Object.entries(Market.COMMODITIES)){
      demand[id]=0;sold[id]=0;
      for(const group of ['L4','L3','L2','L1','visitors']){
        const outside=group==='visitors';
        const want=outside?shoppers*item.tradeWeight:pop[group]*L3_GOODS_NEED[group]*item.tradeWeight;
        demand[id]+=want;
        const price=Math.max(.01,finite(prices[id]||item.basePrice));
        const qty=Math.min(want*trade,c.goods[id],outside?Infinity:Math.max(0,finite(e.wallet[group]))/price);
        if(!(qty>1e-6))continue;
        const paid=roundGold(qty*price);
        if(outside)c.week.visitorSales=roundGold(finite(c.week.visitorSales)+paid);
        else e.wallet[group]=roundGold(Math.max(0,finite(e.wallet[group])-paid));
        c.goods[id]=roundGold(c.goods[id]-qty);sold[id]+=qty;
        const makers=Object.values(c.shops).filter(s=>Market.WORKSHOP_OUTPUT[s.kind]===id);
        // Takings follow each shop's output (an advanced workshop makes 2.5x); goods left by a
        // closed shop are sold for the artisans at large.
        const weight=s=>outputFactor(s)||0,total=makers.reduce((n,s)=>n+weight(s),0);
        if(!total)e.wallet.L2=roundGold(finite(e.wallet.L2)+paid);
        for(const s of makers){
          if(!total)break;
          const share=paid*weight(s)/total;
          s.revenue=roundGold(s.revenue+share);
          if(advanced(s)){
            // Wages owed to the hired L2 hands first, the rest is the L3 owner's margin.
            const wages=Math.min(share,finite(s.wagesDue)),margin=share-wages;
            s.wagesDue=roundGold(finite(s.wagesDue)-wages);s.wagesPaid=roundGold(finite(s.wagesPaid)+wages);
            s.margin=roundGold(finite(s.margin)+margin);
            e.wallet.L2=roundGold(finite(e.wallet.L2)+wages);
            e.wallet.L3=roundGold(finite(e.wallet.L3)+margin);
          }else e.wallet.L2=roundGold(finite(e.wallet.L2)+share);
          // FISCO-01: workshop dues accrue on the takings, where the shop stands.
          if(share>0)window.ConquerTreasury?.accrueDues?.(share,State.structures?.find(x=>x.id===s.houseId)||null);
        }
      }
      demand[id]=roundGold(demand[id]);sold[id]=roundGold(sold[id]);
    }
    return{demand,sold};
  }
  // Daily step from ConquerEconomy.tick: open/close shops, produce on
  // workdays, reprice one commodity per day, close the week on Saturday.
  function daily(day){
    const c=sync(),e=window.ConquerEconomy?.state?.();
    if(!c||!e||!State.village?.founded)return;
    const dow=((Math.floor(day)%7)+7)%7,week=Math.floor(day/7);
    if(c.week.index!==week)c.week={index:week,supply:{},demand:{},sold:{}};
    const alarm=(window.ConquerCombat?.alarmMode?.()||'off')!=='off';
    if(dow<5&&!alarm)spawnWorkshops(c,day);
    staffAdvanced(c);
    const demand=sectorDemand(residents());
    // GILDA-01: the active guild multiplies every workshop's daily output.
    const base=SHOP_OUTPUT_PER_DAY*(1+Math.max(0,finite(window.ConquerGuild?.bonus?.())));
    const wageDay=Math.max(0,finite(e.wage?.L2,2))/ADVANCED.shiftsPerMonth;
    for(const shop of Object.values(c.shops)){
      const good=Market.WORKSHOP_OUTPUT[shop.kind],kind=WORKSHOP_KINDS[shop.kind];
      if(!good||!kind)continue;
      const working=dow<5&&!alarm,factor=outputFactor(shop),out=roundGold(base*factor);
      // Sunday rest: shops stay shut; Saturday they sell at the market. An advanced
      // workshop without hands stands vacant.
      Object.assign(shop,Urban.updateWorkshop(shop,{hour:dow===6?0:12,demand:demand[kind.demand]??.5,
        visitors:dow===5?1:0,artisanAvailable:!alarm&&factor>0}));
      if(!working||!(out>0))continue;
      if(advanced(shop))shop.wagesDue=roundGold(finite(shop.wagesDue)+wageDay*shop.workers.length);
      c.goods[good]=roundGold(c.goods[good]+out);
      c.week.supply[good]=roundGold(finite(c.week.supply[good])+out);
      shop.produced=roundGold(shop.produced+out);
      // L3 artisan goods are booked above; the L1 carter only depicts their
      // physical delivery to the market, never an extra economic transaction.
      window.ConquerHaulage?.record?.({siteId:shop.houseId,good,qty:out,
        day,destination:'market'});
    }
    // Week N prices only see week N-1: one commodity per day, at most once a week.
    c.market=Market.stepMarket(c.market,{week});
    if(dow===5){
      const result=sellGoods(c,e,day);
      c.week.demand=result.demand;c.week.sold=result.sold;
      c.market=Market.recordMarketWeek(c.market,{week,demand:result.demand,supply:c.week.supply});
    }
  }
  function assignService(structureId,houseId){
    const c=sync(),s=structure(structureId),id=String(houseId);
    if(!c||!s||!completed(s)||!SERVICE_KINDS[s.type]||
      !l3House(id)||c.shops[id]||
      Object.values(c.services).some(v=>v.structureId!==String(s.id)&&v.operatorHouseId===id))
      return false;
    c.services[s.id].operatorHouseId=id;
    State.dirty=true;return true;
  }
  // D-VISIT-261221: a completed inn sleeps INN_BEDS.base guests, plus INN_BEDS.perLodging for each
  // completed guest-lodging annex (`civicAnnex` `inn`), until the lord sets its beds himself.
  function defaultInnBeds(s){
    const lodgings=(State.structures||[]).filter(a=>a?.type==='civicAnnex'&&a.annexType==='inn'&&
      String(a.parentId)===String(s.id)&&completed(a)).length;
    return INN_BEDS.base+INN_BEDS.perLodging*lodgings;
  }
  function configureInnCapacity(structureId,beds){
    const c=sync(),s=structure(structureId);
    if(!c||s?.type!=='tavern'||!completed(s)||!Number.isSafeInteger(beds)||
      beds<0||beds>200)return false;
    const occupied=Object.values(c.journeys).filter(j=>j.lodgingId===String(s.id)&&j.status==='lodged').length;
    if(beds<occupied)return false;
    c.services[s.id].guestCapacity=beds;c.services[s.id].bedsSet=true;
    State.dirty=true;return true;
  }
  function occupancy(innId){
    const c=sync(),s=structure(innId);
    if(!c||s?.type!=='tavern'||!completed(s))return null;
    const beds=c.services[s.id]?.guestCapacity||0;
    const occupied=Object.values(c.journeys).filter(j=>j.lodgingId===String(s.id)&&j.status==='lodged').length;
    return{beds,occupied,available:Math.max(0,beds-occupied)};
  }
  // Journeys are manifests waiting for future route/caravan code. Neither
  // cash nor goods are moved by planning an entry in this registry.
  function planJourney({id,originId,destinationId,source='external',houseId=null,
    cargo=[],coinGold=0,vehicle='wagon',mercenaryCount=0,tier=3}={}){
    const c=sync(),local=localId();
    // D-VISIT-261221: external travellers may be L2 (covered wagon) as well as L3.
    if(![2,3].includes(tier)||source==='resident'&&tier!==3)return false;
    if(!c||!local||!validId(id)||c.journeys[id]||
      !validId(originId)||!validId(destinationId)||originId===destinationId||
      !['resident','external'].includes(source))return false;
    const quote=caravanQuote(cargo,coinGold,{vehicle});
    if(!Number.isSafeInteger(mercenaryCount)||mercenaryCount<0||mercenaryCount>40)return false;
    if(!quote)return false;
    if(source==='resident'&&
      (originId!==local||!l3House(houseId)))return false;
    if(source==='external'&&
      (destinationId!==local||houseId!==null))return false;
    const manifest=cargo.map(line=>({good:line.good,qty:line.qty}));
    c.journeys[id]={id,originId,destinationId,source,
      sourceHouseId:source==='resident'?String(houseId):null,
      // Resident journeys are L3 merchants; external travellers may be L2 (D-VISIT-261221).
      ...(source==='resident'?{tier:3,role:'L3'}:{tier,role:'L'+tier}),cargo:manifest,
      chest:{gold:roundGold(coinGold),reservedGold:0},
      escort:{type:'mercenary',count:mercenaryCount,armor:'leather',
        heraldry:'neutral-brown',employer:'merchant',wageMultiplier:2},
      transport:quote,status:'planned',lodgingId:null};
    State.dirty=true;return true;
  }
  // Funds are held in the L4+ chest only on an explicit local funding step;
  // merely planning a journey must not clone a wallet balance into cargo.
  // External travelers have NO access to the local L4 wallet.
  function reserveJourneyCoins(journeyId){
    const c=sync(),j=c?.journeys[journeyId],e=window.ConquerEconomy?.state?.();
    if(!e||!j||j.status!=='planned'||j.source!=='resident'||
      j.originId!==localId()||!j.chest||
      j.chest.reservedGold>0||j.chest.gold<=0)return false;
    const due=j.chest.gold,balance=Number(e.wallet?.L3);
    if(!Number.isFinite(balance)||balance<due)return false;
    // This is an internal wallet-to-cargo hold, not a trade or expense.
    e.wallet.L3=roundGold(balance-due);
    j.chest.reservedGold=due;
    State.dirty=true;return true;
  }
  // Before departure, cancellation is a true reversal of a local cash hold.
  // No new currency is issued, and a second cancellation cannot refund twice.
  function cancelPlannedJourney(journeyId){
    const c=sync(),j=c?.journeys[journeyId];
    if(!j||j.status!=='planned')return false;
    if(j.source==='resident'&&j.chest?.reservedGold>0){
      const e=window.ConquerEconomy.state();
      e.wallet.L3=roundGold(Number(e.wallet.L3||0)+j.chest.reservedGold);
    }
    delete c.journeys[journeyId];
    State.dirty=true;return true;
  }
  // External transport system must explicitly confirm an inbound arrival.
  // Nothing calls this automatically, so there are no phantom travelers.
  function confirmArrival(journeyId){
    const c=sync(),j=c?.journeys[journeyId];
    if(!j||j.status!=='planned'||j.destinationId!==localId())return false;
    j.status='arrived';State.dirty=true;
    // FISCO-01: the toll is paid at the gates by merchants coming from outside.
    if(j.source==='external')j.toll=window.ConquerTreasury?.toll?.(journeyId)||0;
    return true;
  }
  function checkIn(journeyId,innId){
    const c=sync(),j=c?.journeys[journeyId],beds=occupancy(innId);
    if(!j||j.status!=='arrived'||j.destinationId!==localId()||
      !beds||beds.available<1)return false;
    j.status='lodged';j.lodgingId=String(innId);
    State.dirty=true;return true;
  }
  function depart(journeyId){
    const c=sync(),j=c?.journeys[journeyId];
    if(!j||!['arrived','lodged'].includes(j.status))return false;
    j.lodgingId=null;j.status='departed';
    State.dirty=true;return true;
  }
  function worksiteForHouse(houseId){
    const c=state(),id=String(houseId);
    if(!c)return null;
    if(c.shops[id]&&l2House(id))
      return{kind:'shop',structure:structure(id),shop:c.shops[id]};
    const service=Object.values(c.services).find(entry=>entry.operatorHouseId===id);
    const building=service&&structure(service.structureId);
    if(service&&l3House(id)&&completed(building))
      return{kind:'service',structure:building,service};
    return null;
  }
  // Read-only primary ownership view. Existing L4 economic ownership remains
  // in ConquerEconomy.activities; this does not fabricate new private sites.
  function primaryPortfolio(){
    const activities=window.ConquerEconomy?.state?.()?.activities||{};
    return Object.entries(activities).filter(([id,a])=>
      PRIMARY_KINDS.includes(a.type)&&completed(structure(id))).
      map(([id,a])=>({structureId:id,type:a.type,
        owner:a.owner==='lord'?'lord':'L4',ownerTier:a.owner==='lord'?null:4}));
  }
  function snapshot(){
    const c=sync();
    if(!c)return null;
    const journeys=Object.values(c.journeys);
    const lodging=Object.values(c.services).filter(s=>s.type==='tavern');
    return{
      l3Shops:Object.keys(c.shops).length, // legacy field name: every workshop (L2 home + L3 advanced)
      l3AdvancedShops:Object.values(c.shops).filter(advanced).length,
      l3AdvancedHands:Object.values(c.shops).filter(advanced).reduce((n,s)=>n+s.workers.length,0),
      l3Goods:roundGold(Market.aggregateGoods(c.goods).quantity),
      l3GoodsValue:roundGold(Market.aggregateGoods(c.goods).referenceValue),
      l3Revenue:roundGold(Object.values(c.shops).reduce((n,s)=>n+finite(s.revenue),0)),
      l3Services:Object.keys(c.services).length,
      l3OperatedServices:Object.values(c.services).filter(s=>s.operatorHouseId).length,
      l4PrimarySites:primaryPortfolio().filter(s=>s.ownerTier===4).length,
      l4PlusPlanned:journeys.filter(j=>j.status==='planned').length,
      l4PlusPresent:journeys.filter(j=>j.status==='arrived'||j.status==='lodged').length,
      l4PlusDeclaredGold:roundGold(journeys.reduce((n,j)=>n+(j.chest?.gold||0),0)),
      l4PlusHeldGold:roundGold(journeys.reduce((n,j)=>n+(j.chest?.reservedGold||0),0)),
      l4PlusWagons:journeys.reduce((n,j)=>n+(j.transport?.wagons||0),0),
      innBeds:lodging.reduce((n,s)=>n+s.guestCapacity,0),
      innOccupied:journeys.filter(j=>j.status==='lodged').length
    };
  }
  window.ConquerCommerce=Object.freeze({
    WORKSHOP_KINDS,WORKSHOP_STATES:Urban.WORKSHOP_STATES,LEGACY_KINDS,L3_GOODS_NEED,SERVICE_KINDS,PRIMARY_KINDS,daily,
    WAGON_CAPACITY,WAGON_DAY_COST,VEHICLES,CARGO_WEIGHTS,caravanQuote,
    INN_BEDS,defaultInnBeds,CARGO_LOAD,MEANS_BY_ROUTE,TRAVEL_BY_CLASS,measureCargo,unitsFor,chooseVehicle,maxQtyFor,travelMeanFor,
    ADVANCED,outputFactor,registerAdvancedShop,hireOf,
    state,sync,registerShop,assignService,configureInnCapacity,occupancy,worksiteForHouse,
    planJourney,reserveJourneyCoins,cancelPlannedJourney,
    confirmArrival,checkIn,depart,primaryPortfolio,snapshot
  });
})();
