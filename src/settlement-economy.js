'use strict';
// CONQUER Economy V1: aggregate cohorts, deterministic periodic accounting.
// Castle goods and treasury are the source of truth for manual construction.
(() => {
  const GOODS = Object.freeze(['food','wood','stone','clay','metal','equipment','luxury']);
  const BASE = Object.freeze({food:2,wood:3,stone:4,clay:3,metal:7,equipment:17,luxury:20});
  const TARGET = Object.freeze({food:100,wood:70,stone:70,clay:70,metal:35,equipment:30,luxury:10});
  // A one-time settlement charter, not recurring or counted as production.
  // Keep a small local market food supply: households cannot buy castle reserves.
  const FOUNDING_CHARTER=Object.freeze({
    castle:Object.freeze({food:45,wood:200,stone:180,clay:0,metal:16,equipment:0,luxury:0}),
    market:Object.freeze({food:55,wood:20}),gold:400,workers:4
  });
  // Weekly household requirements, by resident. Wood represents domestic fuel/maintenance.
  // Values are balancing placeholders; unsold strategic goods have no invented consumers.
  const HOUSEHOLD_NEEDS = Object.freeze({
    L1:Object.freeze({food:.55,wood:.06}),
    L2:Object.freeze({food:.55,wood:.08}),
    L3:Object.freeze({food:.55,wood:.10,luxury:.08}),
    L4:Object.freeze({food:.55,wood:.12,luxury:.25})
  });
  // Lord's castle food order. 'market' is the default: no entitlement to castle stores.
  const RATIONS = Object.freeze({market:0,half:.5,full:1});
  const HAPPINESS_GROUPS = Object.freeze(['L1','L2','L3','L4']);
  // Supervised grazing: food per herding L1 per working day.
  const HERD_FOOD_PER_DAY = .9;
  // A fisherman's catch per working day (settlement-fishers.js).
  const FISH_FOOD_PER_DAY = 1.2;
  // Orto di corte (BC-251105-11): each town hall kitchen garden, tended by the
  // court's household, yields lord's food per working day. Unlike herds and nets
  // it lies by the town hall, so it keeps producing under alarm and siege.
  const KITCHEN_GARDEN_FOOD_PER_DAY = 2;
  const KIND = Object.freeze({
    field:{good:'food',classId:1,workers:1,build:20},
    loggingCamp:{good:'wood',classId:1,workers:2,rate:2,build:45},
    quarry:{good:'stone',classId:1,workers:2,rate:2,build:65},
    // ECO-FIL-01: the mine yields metal only (smelting implicit); stone stays at the quarry.
    mine:{good:'metal',classId:1,workers:2,rate:1,build:95},
    // Optional mills process unmarketed crop stock. No additional tradeable good.
    windmill:{good:'food',classId:1,workers:0,rate:12,build:40},
    watermill:{good:'food',classId:1,workers:0,rate:12,build:45},
    workshop:{good:'equipment',classId:2,workers:1,rate:.5,inputs:{metal:.6,wood:.3},build:130},
    vineyard:{good:'luxury',classId:1,workers:2,build:90}
  });
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  const finite=(v,d=0)=>Number.isFinite(+v)?+v:d;
  const round=n=>Math.round(n*1000)/1000;
  const empty=()=>Object.fromEntries(GOODS.map(k=>[k,0]));
  const weekday=day=>((Math.floor(day)%7)+7)%7; // day 0 is Monday
  const classKey=n=>'L'+n;
  const dateAt=day=>typeof calendarDateFromDay==='function'?calendarDateFromDay(day):{month:0,year:1,day:1};
  const complete=s=>!(typeof underConstruction==='function'&&underConstruction(s));
  // Families whose lots are being merged stay home during the works (LOT-MERGE).
  const lived=h=>complete(h)||typeof houseInhabited==='function'&&houseInhabited(h);
  const foundingWorkers=()=>State.village?.founded?
    Math.max(0,Math.floor(finite(State.village?.foundingWorkers))):0;
  const population=()=>{
    const counts={L1:foundingWorkers(),L2:0,L3:0,L4:0};
    for(const h of State.structures||[])if(h.type==='house'&&lived(h)){
      const lvl=window.ConquerSocialClasses?.tierOfHouse?.(h)??clamp(Math.floor(finite(h.houseLevel,1)),1,4);
      counts[classKey(lvl)]+=window.ConquerSocialClasses?.capacity?.(h)??lvl*3;
    }
    return counts;
  };
  function makeState(){
    return {
      version:1,lastDay:Math.floor(finite(State.clock?.day))-1,castleGold:300,
      castle:empty(),target:{...TARGET},saleShare:Object.fromEntries(GOODS.map(g=>[g,50])),
      lots:Object.fromEntries(GOODS.map(g=>[g,[]])),
      prices:{...BASE},externalDemand:empty(),externalOffers:empty(),
      wallet:{L1:24,L2:40,L3:60,L4:300},welfare:50,
      happiness:{L1:50,L2:50,L3:50,L4:50},loyaltyL4:50,
      wage:{L1:1,L2:2,L3:3},activities:{},cropStock:{lord:0,private:0},
      books:{},annual:{},negativeYears:{},lastTrade:{},events:[],
      constructionPayroll:{total:0,bySite:{}},weekCarterPeak:0,
      weeks:0,months:0,years:0,
      weekProduced:empty(),weekConsumed:empty(),weekBuildDemand:empty(),
      weekRecovered:empty(),balanceHistory:[],panelHistory:[],weekProducedSites:{},lastBalance:null,foundingCharterId:null
    };
  }
  function state(){
    if(!State.economy||State.economy.version!==1)State.economy=makeState();
    // Upgrade pre-clay economy saves without erasing stocks, activities or historical books.
    const e=State.economy;
    for(const good of GOODS){
      e.castle??={};e.target??={};e.saleShare??={};e.lots??={};
      e.prices??={};e.externalDemand??={};e.externalOffers??={};
      if(!Number.isFinite(e.castle[good]))e.castle[good]=0;
      if(!Number.isFinite(e.target[good]))e.target[good]=TARGET[good];
      if(!Number.isFinite(e.saleShare[good]))e.saleShare[good]=50;
      if(!Array.isArray(e.lots[good]))e.lots[good]=[];
      if(!Number.isFinite(e.prices[good]))e.prices[good]=BASE[good];
      if(!Number.isFinite(e.externalDemand[good]))e.externalDemand[good]=0;
      if(!Number.isFinite(e.externalOffers[good]))e.externalOffers[good]=0;
    }
    // Four class happiness tracks; older saves start from their aggregate welfare.
    if(!e.happiness||typeof e.happiness!=='object')e.happiness={};
    for(const group of HAPPINESS_GROUPS)
      e.happiness[group]=clamp(finite(e.happiness[group],finite(e.welfare,50)),0,100);
    e.loyaltyL4=clamp(finite(e.loyaltyL4,50),0,100);
    if(!Array.isArray(e.panelHistory))e.panelHistory=[];
    if(!Number.isFinite(e.weekCarterPeak))e.weekCarterPeak=0;
    if(!e.weekProducedSites||typeof e.weekProducedSites!=='object')e.weekProducedSites={};
    // Optional L1 job policy lives inside the economy save (local and cloud).
    // Legacy saves keep their original allocator until the player edits a job.
    if(!e.l1Jobs||typeof e.l1Jobs!=='object')e.l1Jobs={enabled:false,order:[],settings:{}};
    if(!Array.isArray(e.l1Jobs.order))e.l1Jobs.order=[];
    if(!e.l1Jobs.settings||typeof e.l1Jobs.settings!=='object')e.l1Jobs.settings={};
    // L2 is separately managed; migrating old saves never activates overrides.
    if(!e.l2Jobs||typeof e.l2Jobs!=='object')e.l2Jobs={enabled:false,order:[],settings:{}};
    if(!Array.isArray(e.l2Jobs.order))e.l2Jobs.order=[];
    if(!e.l2Jobs.settings||typeof e.l2Jobs.settings!=='object')e.l2Jobs.settings={};
    return e;
  }
  // Existing version-1 saves migrate lazily without resetting wallets or inventories.
  function ensureFlows(e){
    if(!e.weekProduced)e.weekProduced=empty();
    if(!e.weekConsumed)e.weekConsumed=empty();
    if(!e.weekBuildDemand)e.weekBuildDemand=empty();
    if(!e.weekRecovered)e.weekRecovered=empty();
    if(!Array.isArray(e.balanceHistory))e.balanceHistory=[];
    if(!Array.isArray(e.panelHistory))e.panelHistory=[];
    if(!e.weekProducedSites||typeof e.weekProducedSites!=='object')e.weekProducedSites={};
    return e;
  }
  function reset(){window.ConquerHaulage?.reset?.();State.economy=makeState();render(true)}
  // State.policies.rations holds the order; legacy numeric slider values mean 'market'.
  function rationMode(){
    const policies=State.policies||(State.policies={});
    if(!Object.hasOwn(RATIONS,policies.rations))policies.rations='market';
    return policies.rations;
  }
  function rationFactor(){return RATIONS[rationMode()]}
  function foundingCharter(wellId){
    if(!wellId)return false;
    const e=ensureFlows(state());
    if(e.foundingCharterId)return false;
    // Existing saved stock is conserved; legacy UI test stock is NOT imported.
    for(const good of GOODS){
      e.castle[good]=round(Math.max(0,finite(e.castle[good]))+(FOUNDING_CHARTER.castle[good]||0));
      const marketQty=FOUNDING_CHARTER.market[good]||0;
      if(marketQty>0)e.lots[good].push({id:'charter:'+wellId+':'+good,owner:'lord',qty:marketQty});
    }
    e.castleGold=round(Math.max(0,finite(e.castleGold))+FOUNDING_CHARTER.gold);
    e.foundingCharterId=String(wellId);
    note(e,'Founding charter funded for '+wellId);
    syncBuilderResources();render(true);return true;
  }
  function syncBuilderResources(){
    if(!State.village?.founded)return;
    const e=state();
    const stock=State.resources||(State.resources={});
    stock.gold=round(Math.max(0,finite(e.castleGold)));
    for(const good of GOODS)stock[good]=round(Math.max(0,finite(e.castle[good])));
    stock.population=Object.values(population()).reduce((a,b)=>a+b,0);
  }
  // DEV sessions keep a resource floor on load; once founded the castle store is that floor.
  function applyDevFloor(min){
    const floor=Math.max(0,finite(min));
    if(!floor||!State.village?.founded)return false;
    const e=state();
    e.castleGold=round(Math.max(finite(e.castleGold),floor));
    for(const good of GOODS)e.castle[good]=round(Math.max(finite(e.castle[good]),floor));
    return true;
  }
  function canBuild(cost){
    const e=state();
    return Object.entries(cost||{}).every(([good,qty])=>{
      if(!Number.isFinite(+qty)||+qty<0)return false;
      if(good==='gold')return finite(e.castleGold)>=+qty;
      return GOODS.includes(good)&&finite(e.castle[good])>=+qty;
    });
  }
  function spendBuild(cost){
    if(!canBuild(cost))return false;
    const e=ensureFlows(state());
    for(const [good,value] of Object.entries(cost||{})){
      const qty=round(+value);
      if(good==='gold')e.castleGold=round(e.castleGold-qty);
      else{
        e.castle[good]=round(e.castle[good]-qty);
        e.weekBuildDemand[good]=round((e.weekBuildDemand[good]||0)+qty);
        e.weekConsumed[good]=round((e.weekConsumed[good]||0)+qty);
      }
    }
    syncBuilderResources();return true;
  }
  // L1 wages are 1 gold per month by default. An average month has 20
  // production shifts; booking per WORKER-day keeps wages proportional to
  // actual effort instead of charging a second fixed fee at placement.
  function constructionWagePerWorkday(){
    return Math.max(0,finite(state().wage?.L1,1))/20;
  }
  function payConstructionWork(site,requestedWork){
    const c=site?.construction,e=state();
    const request=Math.max(0,finite(requestedWork));
    // Automatic growth is self-financed; a lord-ordered upgrade of an
    // automatic structure (bridge, moat...) is paid like any manual site.
    if(!State.village?.founded||site.auto&&!c?.upgrade||c?.version!==2||!request)
      return{work:0,paid:0};
    const rate=constructionWagePerWorkday();
    if(rate<=0)return{work:request,paid:0};
    const available=Math.max(0,finite(e.castleGold));
    if(available<1e-8)return{work:0,paid:0};
    const work=Math.min(request,available/rate);
    if(work<1e-9)return{work:0,paid:0};
    const precise=n=>Math.round(n*1e8)/1e8;
    const paid=Math.min(available,precise(work*rate));
    if(paid<=0)return{work:0,paid:0};
    e.castleGold=precise(Math.max(0,available-paid));
    e.wallet.L1=precise(finite(e.wallet.L1)+paid);
    c.wagesPaid=precise(Math.max(0,finite(c.wagesPaid))+paid);
    const payroll=e.constructionPayroll||(e.constructionPayroll={total:0,bySite:{}});
    payroll.total=precise(finite(payroll.total)+paid);
    payroll.bySite[site.id]=precise(finite(payroll.bySite[site.id])+paid);
    syncBuilderResources();
    return{work,paid};
  }
  function spontaneousSpawnQuote(workdays){
    const days=Math.max(0,finite(workdays));
    return{laborDays:round(days),laborGold:round(days*constructionWagePerWorkday())};
  }
  // Felling produces a one-time lord-owned haul, not a recurring market activity.
  function creditForestryWood(amount,id){
    const quantity=round(Math.max(0,finite(amount)));
    if(!State.village?.founded||!quantity)return false;
    const e=ensureFlows(state());
    e.castle.wood=round(finite(e.castle.wood)+quantity);
    e.weekProduced.wood=round(finite(e.weekProduced.wood)+quantity);
    note(e,'Forest clearance '+id+': +'+quantity+' wood');
    syncBuilderResources();
    const origin=window.ConquerForestry?.jobs?.().find(j=>j.id===id)?.center;
    if(origin)window.ConquerHaulage?.record?.({siteId:id,origin,good:'wood',qty:quantity,day:State.clock?.day});
    return true;
  }
  function refundBuild(cost){
    const e=ensureFlows(state());
    for(const [good,value] of Object.entries(cost||{})){
      if(!Number.isFinite(+value)||+value<0)continue;
      const qty=round(+value);
      if(good==='gold')e.castleGold=round(e.castleGold+qty);
      else if(GOODS.includes(good)){
        e.castle[good]=round(Math.max(0,finite(e.castle[good]))+qty);
        e.weekRecovered[good]=round((e.weekRecovered[good]||0)+qty);
      }
    }
    syncBuilderResources();return true;
  }
  function note(e,label){
    e.events.unshift({day:e.lastDay,label});if(e.events.length>25)e.events.length=25;
  }
  function activeStructures(){
    return(State.structures||[]).filter(s=>KIND[s.type]&&complete(s));
  }
  function sync(){
    const e=state();
    e.cropStock||={lord:0,private:0}; // migrate earlier saved economies in place
    const present=new Set((State.structures||[]).filter(s=>KIND[s.type]).map(s=>s.id));
    for(const id of Object.keys(e.activities))if(!present.has(id))delete e.activities[id];
    for(const s of activeStructures()){
      if(!e.activities[s.id]){
        e.activities[s.id]={type:s.type,owner:s.economicOwner==='lord'?'lord':'private',inputs:empty(),cyclesSeen:finite(s.crop?.cycles),lastHarvestYear:0};
      }
      const a=e.activities[s.id];
      if(a.type!==s.type)a.type=s.type;
    }
    return e;
  }
  function put(e,good,quantity,owner,id){
    if(!GOODS.includes(good)||quantity<=0)return;
    ensureFlows(e);
    e.weekProduced[good]=round((e.weekProduced[good]||0)+quantity);
    // Preserve the actual productive site without fabricating output for a silent building.
    if(e.activities?.[id]){
      const site=e.weekProducedSites[id]||(e.weekProducedSites[id]={});
      const ownerGoods=site[owner]||(site[owner]={});
      ownerGoods[good]=round((ownerGoods[good]||0)+quantity);
    }
    if(owner==='lord'){
      const keep=quantity*(100-(e.saleShare[good]||0))/100;
      // With a stockyard, logging output has a tangible local reserve.
      // The charter starts at 200 wood while the old target is only 70:
      // otherwise the castle's visible stock never grows despite production.
      const lumberYard=good==='wood'&&e.activities?.[id]?.type==='loggingCamp'&&
        (window.ConquerStorageYard?.capacity?.()||0)>0;
      const headroom=lumberYard?window.ConquerStorageYard.free():
        Math.max(0,(e.target[good]||0)-(e.castle[good]||0));
      const received=Math.min(keep,headroom);
      e.castle[good]=round(e.castle[good]+received);
      if(received>0)window.ConquerHaulage?.record?.({siteId:id,good,qty:received,day:e.lastDay,destination:'yard'});
      quantity-=received;
    }
    if(quantity>0){
      const existing=e.lots[good].find(l=>l.id===id&&l.owner===owner);
      if(existing)existing.qty=round(existing.qty+quantity);
      else e.lots[good].push({id,owner,qty:round(quantity)});
      // The lot now exists in the sole market ledger. A private product or
      // the lord's sale share is delivered visually to the market, not the yard.
      if(e.activities?.[id])window.ConquerHaulage?.record?.({siteId:id,good,qty:quantity,
        day:e.lastDay,destination:'market'});
    }
  }
  function book(e,id,field,value){
    const b=e.books[id]||(e.books[id]={revenue:0,cost:0,tax:0,wages:0});
    b[field]=round((b[field]||0)+value);
  }
  function workerDemand(s){
    const spec=KIND[s.type];
    if(s.type==='field'){
      let slots=1;
      if(typeof fieldLayout==='function'){
        slots=Math.max(1,fieldLayout(s).cells.length);
        // D-FIELD-LEND: an in-season field employs only the strips still open
        // this morning; the other farmers are free for another field or any
        // L1 job for the whole day.
        if(fieldIdleToday(s))return {tier:spec.classId,count:slots};
        if(typeof fieldMorningDemand==='function')slots=Math.max(1,fieldMorningDemand(s));
      }
      return {tier:spec.classId,count:slots};
    }
    return {tier:spec.classId,count:spec.workers};
  }
  // A field with no open strip this morning (growing, out of season, or its
  // phase already done) employs nobody today.
  function fieldIdleToday(s,day=State.clock?.day){
    if(s.type!=='field')return false;
    if(typeof fieldMorningDemand==='function')return fieldMorningDemand(s,day)<=0;
    return typeof fieldCropReady==='function'&&!fieldCropReady(s,day);
  }
  // A disabled, destroyed or abandoned site, or a field idle today, draws no workers.
  function siteInactive(e,s,day){
    return !!(s.economyDisabled||s.destroyed||s.abandoned||e.activities[s.id]?.abandoned||fieldIdleToday(s,day));
  }

  // One ordered list for every controllable L1 occupation. Protected herders
  // and fishermen have their own rules and cannot be double-booked here.
  function l1Tasks(day=State.clock?.day){
    const e=state();
    const sites=activeStructures().filter(s=>KIND[s.type].classId===1&&workerDemand(s).count>0)
      .sort((a,b)=>String(a.id).localeCompare(String(b.id)));
    const labels={loggingCamp:'Taglialegna',vineyard:'Vigneto',field:'Campi',quarry:'Cava',mine:'Miniera'};
    const tasks=sites.map(s=>{
      const capacity=workerDemand(s).count;
      return {key:'site:'+s.id,kind:'site',id:String(s.id),
        label:(labels[s.type]||s.type)+' · '+s.id,capacity,demand:siteInactive(e,s,day)?0:capacity};
    });
    for(const s of window.ConquerShipyard?.demand?.()||[]){
      const capacity=Math.max(0,Math.floor(finite(window.ConquerShipyard.WORKERS)));
      tasks.push({key:'ship:'+s.id,kind:'ship',id:String(s.id),
        label:'Cantiere navale · '+s.id,capacity,demand:capacity});
    }
    const carterDemand=Math.max(0,Math.floor(finite(window.ConquerHaulage?.workerDemand?.(day))));
    tasks.push({key:'carter',kind:'carter',label:'Carrettieri',capacity:carterDemand,demand:carterDemand});
    const buildDemand=Math.max(0,constructionDemand(day)+forestryDemand(day));
    tasks.push({key:'builders',kind:'builders',label:'Costruttori',capacity:buildDemand,demand:buildDemand});
    return tasks;
  }
  // Shared L1/L2 Job Manager policy: tier 1 → l1Tasks/l1Jobs, tier 2 → l2Tasks/l2Jobs.
  function tierTasks(tier,day){return (tier===2?l2Tasks:l1Tasks)(day)}
  function tierJobs(tier){return state()[tier===2?'l2Jobs':'l1Jobs']}
  function orderedTierTasks(tier,day){
    const tasks=tierTasks(tier,day),priorities=new Map(tierJobs(tier).order.map((key,i)=>[key,i]));
    return tasks.sort((a,b)=>(priorities.get(a.key)??Infinity)-(priorities.get(b.key)??Infinity));
  }
  function setTierMinimum(tier,key,value){
    const task=tierTasks(tier).find(t=>t.key===key),n=Number(value);
    if(!task||!Number.isInteger(n)||n<0)return false;
    const jobs=tierJobs(tier);
    jobs.settings[key]={...(jobs.settings[key]||{}),minimum:clamp(n,0,task.capacity)};
    jobs.enabled=true;return true;
  }
  function setTierAuto(tier,key,enabled){
    if(typeof enabled!=='boolean'||!tierTasks(tier).some(t=>t.key===key))return false;
    const jobs=tierJobs(tier);
    jobs.settings[key]={...(jobs.settings[key]||{}),auto:enabled};
    jobs.enabled=true;return true;
  }
  function setTierOrder(tier,order){
    const keys=tierTasks(tier).map(t=>t.key);
    if(!Array.isArray(order)||order.length!==keys.length||
      new Set(order).size!==order.length||order.some(key=>!keys.includes(key)))return false;
    const jobs=tierJobs(tier);jobs.order=order.slice();jobs.enabled=true;return true;
  }
  // Two-pass rank-order staffing. Pass 1 guarantees minima (high-priority jobs
  // win when the minima exceed the workforce); pass 2 lets AUTO fill demand,
  // MANUAL stays capped at its minimum. available() bounds each grant; grant()
  // may return how many it actually staffed (fewer than asked), else all n count.
  function staffTasks(jobs,tasks,available,grant){
    const assigned=Object.fromEntries(tasks.map(t=>[t.key,0]));
    for(let pass=0;pass<2;pass++)for(const task of tasks){
      const setting=jobs.settings[task.key]||{},already=assigned[task.key];
      const minimum=clamp(Math.floor(finite(setting.minimum)),0,task.demand);
      const wanted=pass===0?Math.max(0,minimum-already):
        setting.auto===false?0:Math.max(0,task.demand-already);
      const n=Math.min(wanted,available());
      if(n<=0)continue;
      const got=grant(task,n);assigned[task.key]+=got??n;
    }
  }
  function orderedL1Tasks(day){return orderedTierTasks(1,day)}
  function orderedL2Tasks(day){return orderedTierTasks(2,day)}
  function jobManager(day=State.clock?.day){
    const e=state(),labor=laborAllocation(day);
    return {managed:!!e.l1Jobs.enabled,available:labor.limits.L1,
      protectedHerders:labor.herders.length,fishers:labor.fishers.length,
      tasks:orderedL1Tasks(day).map(t=>{
        const setting=e.l1Jobs.settings[t.key]||{};
        const workers=t.kind==='site'?labor.allocated[t.id]||0:
          t.kind==='ship'?labor.shipwrights[t.id]||0:
          t.kind==='carter'?labor.carters.length:labor.builders?.length??labor.spareL1.length-labor.idle.length;
        return {...t,workers,minimum:clamp(Math.floor(finite(setting.minimum)),0,999),
          auto:setting.auto!==false};
      })};
  }
  function setL1Minimum(key,value){return setTierMinimum(1,key,value)}
  function setL1Auto(key,enabled){return setTierAuto(1,key,enabled)}
  function setL1Order(order){return setTierOrder(1,order)}


  // L2 jobs share the L1 priority/minimum/AUTO contract but use only the
  // aggregate L2 workforce. Fields, quarries and mines never draw on L1.
  function l2Tasks(day=State.clock?.day){
    const e=state(),labels={field:'Campi',quarry:'Cava',mine:'Miniera'};
    return activeStructures().filter(s=>KIND[s.type].classId===2)
      .sort((a,b)=>String(a.id).localeCompare(String(b.id)))
      .map(s=>{
        const capacity=workerDemand(s).count;
        return {key:'site:'+s.id,kind:'site',id:String(s.id),
          label:(labels[s.type]||s.type)+' · '+s.id,capacity,demand:siteInactive(e,s,day)?0:capacity};
      });
  }
  function jobManagerL2(day=State.clock?.day){
    const e=state(),labor=laborAllocation(day);
    const tasks=orderedL2Tasks(day).map(t=>{
      const settings=e.l2Jobs.settings[t.key]||{};
      return {...t,workers:labor.allocated[t.id]||0,
        minimum:clamp(Math.floor(finite(settings.minimum)),0,t.capacity),
        auto:settings.auto!==false};
    });
    return {managed:!!e.l2Jobs.enabled,available:labor.limits.L2,
      assigned:tasks.reduce((n,t)=>n+t.workers,0),tasks};
  }
  function setL2Minimum(key,value){return setTierMinimum(2,key,value)}
  function setL2Auto(key,enabled){return setTierAuto(2,key,enabled)}
  function setL2Order(order){return setTierOrder(2,order)}

  // Field strips are worked by named household adults (drawn at their strip by
  // fieldWorkAssignments); the founding crew has no house and never farms.
  function takeWorkers(pool,n,site){
    if(site?.type!=='field')return pool.splice(0,n);
    const out=[];
    for(let i=0;i<pool.length&&out.length<n;)
      if(pool[i].founderIndex==null)out.push(...pool.splice(i,1));else i++;
    return out;
  }
  function laborAllocation(day=State.clock?.day){
    const pop=population(),limits={
      L1:Math.floor((pop.L1-foundingWorkers())/3)+foundingWorkers(),
      L2:Math.floor(pop.L2/3),L3:Math.floor(pop.L3/3),L4:pop.L4
    };
    const remaining={...limits},allocated={},assignedL1={};
    const houses=(State.structures||[]).filter(s=>s.type==='house'&&lived(s)&&
      (window.ConquerSocialClasses?.tierOfHouse?.(s)??clamp(Math.floor(finite(s.houseLevel,1)),1,4))===1).sort((a,b)=>
      typeof peasantHash==='function'?
        peasantHash(String(a.id))-peasantHash(String(b.id)):
        String(a.id).localeCompare(String(b.id)));
    const wellId=State.village?.wellId||'well';
    // IDs represent the same household's single working adult and the four
    // founding laborers. The economic accounting remains aggregate.
    // Goat and sheep households are qualified herders: they join the pool last,
    // so other L1 take industry and construction jobs before a flock is left.
    const herdHouse=h=>['goat','shepherd'].includes(window.ConquerLivestock?.lotKindForHouse?.(h));
    const workers=h=>(window.ConquerSocialClasses?.householdHeadIds?.(h)||[String(h.id)+':m:0'])
      .map(id=>({id,houseId:h.id}));
    // One adult stays with a flock/fishing boat; other adults remain assignable.
    // Two herding families on a merged lot (LOT-MERGE) keep a herder each.
    const herdsOf=h=>h.mergedLot?.herds===2?2:1;
    const herdPool=houses.filter(herdHouse).flatMap(h=>workers(h).slice(0,herdsOf(h)));
    // On a merged lot only the herding families' adults go back to the flock, not their neighbours.
    const strangers=new Set(houses.filter(h=>h.mergedLot&&herdHouse(h)).flatMap(h=>workers(h).slice(herdsOf(h)).map(w=>w.id)));
    const herds=w=>herdIds.has(w.houseId)&&!strangers.has(w.id);
    // Fishermen go out with their boat every working day: never in the L1 job pool.
    const fishHouse=h=>!!window.ConquerFishers?.isFisher(h),fishers=houses.filter(fishHouse).flatMap(h=>workers(h).slice(0,1));
    const l1Available=[
      ...houses.flatMap(h=>workers(h).filter((_,i)=>i>=(herdHouse(h)?herdsOf(h):1)||(!herdHouse(h)&&!fishHouse(h)))), 
      ...Array.from({length:foundingWorkers()},(_,i)=>({
        id:'founder:'+wellId+':'+i,founderIndex:i
      }))
    ];
    // Supervised grazing protects a 14-day food cover: at least one herder
    // stays with any existing flock, more while accessible food runs short.
    const e=state(),foodWeekly=Object.entries(HOUSEHOLD_NEEDS)
      .reduce((sum,[group,needs])=>sum+pop[group]*(needs.food||0),0);
    const foodGap=Math.max(0,foodWeekly*2-accessibleFood(e));
    const herdReserve=herdPool.length?
      clamp(Math.ceil(foodGap/(HERD_FOOD_PER_DAY*10)),1,herdPool.length):0;
    const herders=herdPool.splice(0,herdReserve);
    // Enlisted soldiers (settlement-soldiers.js) are L1 men who left their work for the Barracks.
    const enlistable=l1Available.length;
    const soldiers=l1Available.splice(0,Math.min(enlistable,window.ConquerSoldiers?.enlisted?.()||0));
    l1Available.push(...herdPool);
    remaining.L1=Math.min(remaining.L1,l1Available.length);
    const herdIds=new Set(houses.filter(herdHouse).map(h=>h.id));
    // L2 has its own independent staffing policy. Allocate exactly once,
    // regardless of whether L1 is managed or uses the legacy algorithm.
    const allocateL2=()=>{
      if(!e.l2Jobs.enabled)return;
      staffTasks(e.l2Jobs,orderedL2Tasks(day),()=>remaining.L2,(task,count)=>{
        remaining.L2-=count;allocated[task.id]=(allocated[task.id]||0)+count;
      });
    };
    // Edited Job Manager policies take over ONLY the configurable L1 pool.
    // L2/L3 production, protected herders and fishermen retain their own rules.
    if(e.l1Jobs.enabled){
      for(const s of activeStructures()){
        const req=workerDemand(s),group=classKey(req.tier);
        if(group==='L1'){allocated[s.id]=0;assignedL1[s.id]=[];continue;}
        if(group==='L2'&&e.l2Jobs.enabled){allocated[s.id]=0;continue;}
        const count=siteInactive(e,s,day)?0:Math.min(req.count,remaining[group]);
        remaining[group]-=count;allocated[s.id]=count;
      }
      allocateL2();
      const shipwrights={},carters=[],builders=[];
      // Fields take only household adults (takeWorkers), so a grant may fall short of the request.
      const siteOf=new Map(activeStructures().map(s=>[String(s.id),s]));
      staffTasks(e.l1Jobs,orderedL1Tasks(day),()=>Math.min(remaining.L1,l1Available.length),(task,want)=>{
        const workers=takeWorkers(l1Available,want,task.kind==='site'?siteOf.get(task.id):null),n=workers.length;
        if(n<=0)return 0;
        remaining.L1-=n;
        if(task.kind==='site'){
          (assignedL1[task.id]??=[]).push(...workers);
          allocated[task.id]=(allocated[task.id]||0)+n;
        }else if(task.kind==='ship'){
          (assignedL1[task.id]??=[]).push(...workers);
          shipwrights[task.id]=(shipwrights[task.id]||0)+n;
          allocated[task.id]=(allocated[task.id]||0)+n;
        }else if(task.kind==='carter')carters.push(...workers);
        else if(task.kind==='builders')builders.push(...workers);
        return n;
      });
      const idle=[];
      for(const w of l1Available)(herds(w)?herders:idle).push(w);
      // Construction receives ONLY its own roster: manual limits cannot be
      // bypassed by the generic spare-L1 fallback used in legacy mode.
      remaining.L1=builders.length;
      return {allocated,remaining,limits,assignedL1,spareL1:builders,builders,
        herders,herdReserve,fishers,shipwrights,carters,idle,
        soldiers,enlistable,foodWeekly:round(foodWeekly),managedL1:true};
    }
    const logging=[],woodLow=woodStock(e)<Math.min(20,finite(e.target?.wood,20));
    // A settlement with an actual stockyard must keep at least one lumber
    // producer working even while several construction sites compete for all
    // founding L1. Without a stockyard, keep the older construction-first rule.
    let woodReserve=woodLow?2:((window.ConquerStorageYard?.capacity?.()||0)>0?1:0);
    // Industry positions are staffed before assigning only spare L1 to manual
    // construction. An out-of-season field does not reserve a worker forever.
    for(const s of activeStructures().sort((a,b)=>(a.type==='field'?1:0)-(b.type==='field'?1:0)||String(a.id).localeCompare(String(b.id)))){
      if(siteInactive(e,s,day)){allocated[s.id]=0;continue;}
      const req=workerDemand(s),group=classKey(req.tier);
      if(group==='L2'&&e.l2Jobs.enabled){allocated[s.id]=0;continue;}
      // Logging is essential only while wood is low; otherwise camps take
      // the L1 still free once construction crews have been reserved.
      const wanted=s.type==='loggingCamp'?Math.min(req.count,woodReserve):req.count;
      let count=Math.min(wanted,remaining[group]);
      remaining[group]-=count;
      if(s.type==='loggingCamp'){woodReserve-=count;logging.push(s)}
      if(group==='L1'){
        assignedL1[s.id]=takeWorkers(l1Available,count,s);
        remaining[group]+=count-assignedL1[s.id].length;count=assignedL1[s.id].length;
      }
      allocated[s.id]=count;
    }
    allocateL2();
    // Shipwrights: up to three L1 at each shipyard with a ship on its slipway.
    const shipwrights={};
    for(const s of window.ConquerShipyard?.demand?.()||[]){
      const n=Math.min(window.ConquerShipyard.WORKERS,l1Available.length,remaining.L1);
      assignedL1[s.id]=l1Available.splice(0,n);allocated[s.id]=n;shipwrights[s.id]=n;remaining.L1-=n;
    }
    // L1 cart drivers: one named employee per active stockyard, only if an
    // actual road-connected delivery is pending/running. Industry and ships
    // retain precedence; builders use the remaining L1 without double counting.
    const carterDemand=window.ConquerHaulage?.workerDemand?.(day)||0;
    const carters=l1Available.splice(0,Math.min(carterDemand,remaining.L1,l1Available.length));
    remaining.L1-=carters.length;
    const builders=l1Available.splice(0,Math.min(l1Available.length,constructionDemand(day)));
    for(const s of logging){
      const free=Math.min(KIND.loggingCamp.workers-allocated[s.id],l1Available.length);
      if(free<=0)continue;
      assignedL1[s.id].push(...l1Available.splice(0,free));
      allocated[s.id]+=free;remaining.L1-=free;
    }
    // Unneeded herders return to their flocks; everyone else waits as idle labor.
    const idle=[];
    for(const w of l1Available)(herds(w)?herders:idle).push(w);
    remaining.L1=Math.max(0,Math.min(remaining.L1,builders.length+idle.length));
    return{allocated,remaining,limits,assignedL1,spareL1:[...builders,...idle],builders,
      herders,herdReserve,fishers,shipwrights,carters,idle,
      soldiers,enlistable,foodWeekly:round(foodWeekly)};
  }
  // Food the households can actually reach: market lots, plus castle stores
  // only while the lord orders full or half rations.
  function accessibleFood(e){
    const market=(e.lots?.food||[]).reduce((sum,l)=>sum+finite(l.qty),0);
    return market+(rationFactor()>0?finite(e.castle?.food):0);
  }
  function woodStock(e){
    return finite(e.castle?.wood)+(e.lots?.wood||[]).reduce((sum,l)=>sum+finite(l.qty),0);
  }
  // Open manual sites can each take up to three L1 (core CONSTRUCTION_MAX_WORKERS).
  function constructionDemand(day){
    if(!State.village?.founded||!buildersFunded()||
        (window.ConquerCombat?.alarmMode?.()||'off')!=='off')return 0;
    const perSite=typeof CONSTRUCTION_MAX_WORKERS==='number'?CONSTRUCTION_MAX_WORKERS:3;
    // Only workable sites, as in constructionCrewAssignments: one still waiting
    // for materials must not hold builders while the loggers starve.
    const supplied=s=>typeof constructionMaterialInfo!=='function'||typeof constructionProgress!=='function'||
      constructionMaterialInfo(s).progress>constructionProgress(s)+1e-9;
    return(State.structures||[]).filter(s=>s.construction?.version===2&&!(s.auto&&!s.construction.upgrade)&&
      !complete(s)&&finite(s.construction.startedDay)<=finite(day)&&supplied(s)).length*perSite;
  }
  // Managed L1 only: forest clearance shares the builder roster (legacy mode
  // already lends it every spare adult), three crew per open clearing.
  function forestryDemand(day){
    if(!State.village?.founded||!buildersFunded()||
        (window.ConquerCombat?.alarmMode?.()||'off')!=='off')return 0;
    return(window.ConquerForestry?.jobs?.()||[]).filter(j=>finite(j.construction?.workDone)<finite(j.construction?.workRequired)&&
      finite(j.construction?.startedDay)<=finite(day)).length*3;
  }
  function activeCapacity(){return laborAllocation().allocated}
  function buildersFunded(){
    if(typeof devBuildMode==='function'&&devBuildMode('freeBuild'))return true;
    return constructionWagePerWorkday()<=0||finite(state().castleGold)>1e-8;
  }
  function availableBuilderIds(day=State.clock?.day){
    if(!State.village?.founded||!buildersFunded()||
        ((window.ConquerCombat?.alarmMode?.()||'off')!=='off'))return [];
    return laborAllocation(day).spareL1;
  }
  function availableBuilders(day=State.clock?.day){
    if(!State.village?.founded||!buildersFunded()||
        ((window.ConquerCombat?.alarmMode?.()||'off')!=='off'))return 0;
    // Construction never takes the same L1 counted at a workplace.
    return Math.max(0,laborAllocation(day).remaining.L1);
  }
  function daily(day){
    const e=sync();if(weekday(day)>=5)return;
    const labor=laborAllocation(day),staffing=labor.allocated,date=dateAt(day);
    // Supervised grazing is L1 husbandry: each herder's flock yields private food.
    if((window.ConquerCombat?.alarmMode?.()||'off')==='off')
      for(const w of labor.herders)put(e,'food',HERD_FOOD_PER_DAY,'private',w.houseId+':herd');
    window.ConquerShipyard?.daily?.(labor.shipwrights);
    // The catch: private food for each fisherman's household.
    if((window.ConquerCombat?.alarmMode?.()||'off')==='off')
      for(const w of labor.fishers)put(e,'food',FISH_FOOD_PER_DAY,'private',w.houseId+':fish');
    if(typeof kitchenGardens==='function')
      for(const g of kitchenGardens())put(e,'food',KITCHEN_GARDEN_FOOD_PER_DAY,'lord',g.id);
    const active=activeStructures(),hasMill=active.some(s=>
      ['windmill','watermill'].includes(s.type)&&
      !s.economyDisabled&&!s.destroyed&&!s.abandoned&&!s.burnt);
    for(const s of active){
      const a=e.activities[s.id],spec=KIND[s.type],staff=staffing[s.id]||0;
      if(s.economyDisabled||s.destroyed||s.abandoned||a.abandoned||s.burnt)continue;
      if(['windmill','watermill'].includes(s.type)){
        // Milling is an optional service, even when no workforce is free.
        // Rural auto-fields are often privately owned while player mills
        // belong to the lord. A mill serves both owners without confiscating
        // their produce: each converted lot keeps the original crop owner.
        let capacity=spec.rate;
        for(const cropOwner of [a.owner,a.owner==='lord'?'private':'lord']){
          const available=Math.max(0,e.cropStock[cropOwner]||0);
          const amount=round(Math.min(capacity,available));
          if(amount<=0)continue;
          e.cropStock[cropOwner]=round(available-amount);
          put(e,'food',amount,cropOwner,s.id);
          capacity=round(capacity-amount);
          if(capacity<=0)break;
        }
        continue;
      }
      if(!staff)continue;
      if(s.type!=='field'&&(window.ConquerCombat?.alarmMode?.()||'off')!=='off')continue;
      if(s.type==='field'||s.type==='vineyard'){
        // Field visual cycles are tracked independently. Economic harvest occurs
        // at most once per autumn, provided a completed cultivation cycle exists.
        if(date.month<8||date.month>9||a.lastHarvestYear===date.year)continue;
        if(s.type==='field'&&finite(s.crop?.cycles)<=a.cyclesSeen)continue;
        const area=s.type==='field'&&typeof fieldLayout==='function'
          ?fieldLayout(s).area:Math.max(4,finite(s.w,3)*finite(s.h,2));
        const quantity=round(area*(s.type==='field'?2.5:1.1)*Math.min(1,staff/workerDemand(s).count));
        if(quantity<=0)continue;
        // FISCO-01: the tithe takes its share in kind from private harvests.
        const kept=a.owner==='private'&&window.ConquerTreasury?window.ConquerTreasury.tithe(e,spec.good,quantity,s):quantity;
        if(s.type==='field'&&hasMill){
          e.cropStock[a.owner]=round((e.cropStock[a.owner]||0)+kept);
        }else put(e,spec.good,kept,a.owner,s.id);
        a.cyclesSeen=finite(s.crop?.cycles,a.cyclesSeen);
        a.lastHarvestYear=date.year;
        continue;
      }
      let produced=round(spec.rate*staff/Math.max(1,spec.workers));
      if(spec.inputs){
        for(const [good,need] of Object.entries(spec.inputs)){
          produced=Math.min(produced,(a.inputs[good]||0)/need*spec.rate);
        }
        produced=Math.max(0,produced);
        for(const [good,need] of Object.entries(spec.inputs)){
          const used=produced/spec.rate*need;
          a.inputs[good]=round(Math.max(0,(a.inputs[good]||0)-used));
          ensureFlows(e);
          e.weekConsumed[good]=round((e.weekConsumed[good]||0)+used);
        }
      }
      if(produced>0){
        const good=s.type==='quarry'&&s.extractionMode==='clay'?'clay':spec.good;
        // FISCO-01: the tithe on private (L4) producers, in kind.
        const kept=a.owner==='private'&&window.ConquerTreasury?window.ConquerTreasury.tithe(e,good,produced,s):produced;
        if(kept>0)put(e,good,kept,a.owner,s.id);
      }
    }
  }
  function fulfill(e,good,amount,consumer){
    let remaining=amount,spent=0;
    const price=e.prices[good];
    for(const lot of e.lots[good]){
      if(remaining<=.000001)break;
      const affordable=consumer?Math.max(0,e.wallet[consumer]||0)/Math.max(.01,price):Infinity;
      const sold=Math.min(remaining,lot.qty,affordable);
      if(sold<=0)continue;
      lot.qty=round(Math.max(0,lot.qty-sold));
      const gross=round(sold*price);
      const tax=round(gross*clamp(finite(State.policies?.tax,0),0,100)/100);
      if(consumer)e.wallet[consumer]=round(Math.max(0,e.wallet[consumer]-gross));
      if(lot.owner==='lord')e.castleGold=round(finite(e.castleGold)+gross);
      else e.wallet.L4=round(e.wallet.L4+gross-tax);
      e.castleGold=round(finite(e.castleGold)+tax*(lot.owner==='private'?1:0));
      book(e,lot.id,'revenue',gross);
      if(lot.owner==='private')book(e,lot.id,'tax',tax);
      spent+=gross;remaining-=sold;
    }
    e.lots[good]=e.lots[good].filter(l=>l.qty>.000001);
    // A failed purchase is not necessarily missing supply: distinguish empty shelves
    // from households/industries that lack money despite unsold stock.
    const unsold=e.lots[good].reduce((sum,l)=>sum+l.qty,0);
    const unmetBudget=Math.min(remaining,unsold);
    return{sold:round(amount-remaining),spent,
      unmetBudget:round(unmetBudget),unmetSupply:round(Math.max(0,remaining-unmetBudget))};
  }
  function market(day){
    const e=ensureFlows(sync()),pop=population(),staffing=activeCapacity();
    // Mills are never required to sustain the food economy.
    for(const owner of ['lord','private']){
      const raw=Math.max(0,e.cropStock[owner]||0);
      if(raw>0){put(e,'food',raw,owner,'unmilled-'+owner);e.cropStock[owner]=0}
    }
    const demand=empty(),fulfilled=empty(),supplyGap=empty(),budgetGap=empty();
    const plannedInputs={};
    // Needs are physical weekly quantities; ability to pay is evaluated separately.
    for(const [group,needs] of Object.entries(HOUSEHOLD_NEEDS))
      for(const [good,perResident] of Object.entries(needs))
        demand[good]=round(demand[good]+pop[group]*perResident);
    for(const s of activeStructures()){
      const a=e.activities[s.id],spec=KIND[s.type],staff=staffing[s.id]||0;
      if(!spec.inputs||!staff||s.economyDisabled||s.destroyed||s.abandoned||a.abandoned)continue;
      plannedInputs[s.id]={};
      for(const [good,need] of Object.entries(spec.inputs)){
        const wanted=Math.max(0,need*5*staff/Math.max(1,spec.workers)-(a.inputs[good]||0));
        plannedInputs[s.id][good]=round(wanted);
        demand[good]=round(demand[good]+wanted);
      }
    }
    // Construction is paid immediately at placement, not again on market day.
    for(const good of GOODS)demand[good]=round(demand[good]+(e.weekBuildDemand[good]||0));
    const offered=empty();
    for(const good of GOODS){
      offered[good]=round(e.lots[good].reduce((sum,l)=>sum+l.qty,0));
      const pressure=(demand[good]+Math.max(0,finite(e.externalDemand[good]))+1)/(offered[good]+1);
      e.prices[good]=round(BASE[good]*clamp(Math.sqrt(pressure),.4,2.5));
      // FISCO-01: the Calmiere del pane caps food at its base price.
      if(window.ConquerTreasury)e.prices[good]=round(window.ConquerTreasury.priceCap(good,e.prices[good],BASE[good]));
    }
    // Castle rations are issued only on the lord's order and really leave the store.
    const mode=rationMode(),factor=RATIONS[mode];
    const foodNeed=Object.fromEntries(HAPPINESS_GROUPS.map(g=>[g,round(pop[g]*(HOUSEHOLD_NEEDS[g].food||0))]));
    const ordered=HAPPINESS_GROUPS.reduce((sum,g)=>sum+foodNeed[g]*factor,0);
    const share=ordered>0?Math.min(1,Math.max(0,finite(e.castle.food))/ordered):0;
    const rationed={L1:0,L2:0,L3:0,L4:0};
    for(const g of HAPPINESS_GROUPS){
      rationed[g]=round(Math.min(Math.max(0,finite(e.castle.food)),foodNeed[g]*factor*share));
      e.castle.food=round(Math.max(0,finite(e.castle.food)-rationed[g]));
      e.weekConsumed.food=round((e.weekConsumed.food||0)+rationed[g]);
    }
    const last={day,rationMode:mode,castleRations:{...rationed},marketFoodByClass:{},domestic:{},exports:{},unmet:{},unmetSupply:empty(),unmetBudget:empty()};
    for(const good of GOODS)fulfilled[good]=round(e.weekBuildDemand[good]||0);
    fulfilled.food=round(fulfilled.food+Object.values(rationed).reduce((a,b)=>a+b,0));
    const fedFood={L1:0,L2:0,L3:0,L4:0};
    for(let tier=1;tier<=4;tier++){
      const group=classKey(tier),count=pop[group];
      for(const [good,perResident] of Object.entries(HOUSEHOLD_NEEDS[group])){
        const want=good==='food'?round(Math.max(0,count*perResident-rationed[group])):round(count*perResident);
        const bought=fulfill(e,good,want,group);
        if(good==='food'){fedFood[group]=round(rationed[group]+bought.sold);last.marketFoodByClass[group]=bought.sold}
        fulfilled[good]=round(fulfilled[good]+bought.sold);
        e.weekConsumed[good]=round((e.weekConsumed[good]||0)+bought.sold);
        last.domestic[good]=round((last.domestic[good]||0)+bought.sold);
        last.unmet[group]=round((last.unmet[group]||0)+want-bought.sold);
        supplyGap[good]=round(supplyGap[good]+bought.unmetSupply);
        budgetGap[good]=round(budgetGap[good]+bought.unmetBudget);
      }
    }
    // Intermediate input purchases move inventory into workshop buffers.
    // They are not physical consumption until production actually uses them.
    for(const s of activeStructures()){
      const a=e.activities[s.id],spec=KIND[s.type],needs=plannedInputs[s.id];
      if(!needs)continue;
      for(const good of Object.keys(needs)){
        const wanted=needs[good],buyer=a.owner==='lord'?'castle':'L4';
        const available=buyer==='castle'?finite(e.castleGold):finite(e.wallet.L4);
        const affordable=Math.min(wanted,Math.max(0,available)/Math.max(.01,e.prices[good]));
        const purchased=fulfill(e,good,affordable,null);
        if(purchased.spent>0){
          if(buyer==='castle')e.castleGold=round(finite(e.castleGold)-purchased.spent);
          else e.wallet.L4=round(Math.max(0,e.wallet.L4-purchased.spent));
          book(e,s.id,'cost',purchased.spent);
        }
        a.inputs[good]=round((a.inputs[good]||0)+purchased.sold);
        fulfilled[good]=round(fulfilled[good]+purchased.sold);
        last.domestic[good]=round((last.domestic[good]||0)+purchased.sold);
        supplyGap[good]=round(supplyGap[good]+purchased.unmetSupply);
        budgetGap[good]=round(budgetGap[good]+purchased.unmetBudget+wanted-affordable);
      }
    }
    // Foreign buyers must be explicitly configured; no fictitious surplus exports.
    for(const good of GOODS){
      const exports=fulfill(e,good,Math.max(0,finite(e.externalDemand[good])),null);
      last.exports[good]=round(exports.sold);
    }
    const goods={};
    for(const good of GOODS){
      const produced=round(e.weekProduced[good]||0),needed=round(demand[good]);
      const met=round(fulfilled[good]),consumed=round(e.weekConsumed[good]||0);
      const unsatisfied=round(Math.max(0,needed-met));
      const marketStock=round(e.lots[good].reduce((sum,l)=>sum+l.qty,0));
      const inputStock=round(Object.values(e.activities).reduce((sum,a)=>sum+(a.inputs?.[good]||0),0));
      goods[good]={
        produced,demand:needed,fulfilled:met,consumed,exported:last.exports[good],
        construction:round(e.weekBuildDemand[good]||0),recovered:round(e.weekRecovered[good]||0),
        unmet:unsatisfied,unmetSupply:round(supplyGap[good]),unmetBudget:round(budgetGap[good]),
        netProduction:round(produced-needed),
        netPhysical:round(produced+(e.weekRecovered[good]||0)-consumed-last.exports[good]),
        marketStock,castleStock:round(e.castle[good]||0),inputStock,
        reserveGap:round(Math.max(0,(e.target[good]||0)-(e.castle[good]||0)))
      };
      last.unmetSupply[good]=goods[good].unmetSupply;
      last.unmetBudget[good]=goods[good].unmetBudget;
    }
    e.balanceHistory.push({day,goods});
    if(e.balanceHistory.length>8)e.balanceHistory.splice(0,e.balanceHistory.length-8);
    const recent=e.balanceHistory.slice(-4);
    for(const good of GOODS){
      const average=key=>round(recent.reduce((sum,w)=>sum+w.goods[good][key],0)/recent.length);
      const avgProduction=average('produced'),avgDemand=average('demand');
      const net=round(avgProduction-avgDemand),tolerance=Math.max(.1,avgDemand*.1);
      const g=goods[good];
      // Signal is descriptive, not permission to create an enterprise.
      g.trend={weeks:recent.length,production:avgProduction,demand:avgDemand,net};
      g.signal=g.unmetSupply>.001?'supply-shortage':
        g.unmetBudget>.001?'purchasing-power':
        net< -tolerance?'production-deficit':
        net>tolerance?'surplus':'balanced';
    }
    e.lastBalance={day,goods};
    e.weekProduced=empty();e.weekConsumed=empty();e.weekBuildDemand=empty();e.weekRecovered=empty();
    e.lastTrade=last;e.weeks++;
    syncBuilderResources();
    // Each class keeps its own happiness: hunger hurts, half rations hurt morale,
    // full castle rations please, a staffed infirmary with beds to spare cares for L1/L2.
    // Welfare is the resident-weighted average.
    const residents=HAPPINESS_GROUPS.reduce((sum,g)=>sum+pop[g],0);
    for(const g of HAPPINESS_GROUPS){
      if(!(pop[g]>0)||!(foodNeed[g]>0))continue;
      const fed=clamp(fedFood[g]/foodNeed[g],0,1);
      const hunger=fed>=.999?.2:-Math.max(.5,5*(1-fed));
      const order=mode==='half'?-1.2:mode==='full'?.8*clamp(rationed[g]/foodNeed[g],0,1):0;
      const care=window.ConquerInfirmary?.care(g,e.happiness[g],residents)||0;
      e.happiness[g]=clamp(round(e.happiness[g]+hunger+order+care),0,100);
      (e.lastFed||(e.lastFed={}))[g]=round(fed);   // ConquerMigration: hungry classes do not attract newcomers
    }
    if(residents>0)e.welfare=round(HAPPINESS_GROUPS.reduce((sum,g)=>sum+e.happiness[g]*pop[g],0)/residents);
    // Historical panels capture at the end of each real Saturday market, after
    // prices, trade and weighted happiness are updated. No sampling per render frame.
    const worker=jobSummary(day);
    const siteOutput=Object.entries(e.weekProducedSites||{}).flatMap(([id,owners])=>{
      const a=e.activities[id];
      return a?Object.entries(owners).map(([owner,goods])=>({
        id,type:a.type,owner,goods:{...goods}
      })):[];
    });
    e.panelHistory.push({
      day,population:{...pop},welfare:round(e.welfare),happiness:{...e.happiness},
      educated:window.ConquerEducated?.summary?.()?.total??null,
      prices:{...e.prices},jobs:{
        herding:worker.herding,logging:worker.logging,industry:worker.industry,
        building:worker.building,carter:Math.max(worker.carter,finite(e.weekCarterPeak)),idle:worker.idle
      },
      production:siteOutput
    });
    if(e.panelHistory.length>26)e.panelHistory.splice(0,e.panelHistory.length-26);
    e.weekProducedSites={};
    e.weekCarterPeak=0; // count weekday job occupancy, not Saturday's off-duty roster
  }
  function monthly(day){
    const e=sync(),staff=activeCapacity(),grouped={L1:0,L2:0},pop=population();
    for(const s of activeStructures()){
      const spec=KIND[s.type],a=e.activities[s.id];
      if(!a||spec.classId>2)continue;
      const group=classKey(spec.classId),due=round((staff[s.id]||0)*e.wage[group]);
      if(!due)continue;
      const available=a.owner==='lord'?finite(e.castleGold):finite(e.wallet.L4);
      const paid=Math.min(due,Math.max(0,available));
      if(a.owner==='lord')e.castleGold=round(finite(e.castleGold)-paid);
      else e.wallet.L4=round(Math.max(0,e.wallet.L4-paid));
      grouped[group]+=paid;book(e,s.id,'wages',paid);
    }
    for(const [group,paid] of Object.entries(grouped))e.wallet[group]=round(e.wallet[group]+paid);
    e.months++;
    // L4 reviews opportunities monthly but no off-map businesses are fabricated.
    // New enterprise building placement is a separate world/urban feature.
    // A capital balance alone cannot start local enterprises without L4 owners.
    e.investmentCapacity=pop.L4>0?round(Math.max(0,e.wallet.L4-50)):0;
    e.populationSnapshot=pop;
  }
  function annual(day){
    const e=sync(),summary={};
    for(const [id,a] of Object.entries(e.activities)){
      const b=e.books[id]||{revenue:0,cost:0,tax:0,wages:0};
      const profit=round(b.revenue-b.cost-b.tax-b.wages);
      const margin=b.revenue>0?profit/b.revenue:-1;
      const negative=profit<0||(a.type==='workshop'&&profit<e.wage.L2);
      a.negativeYears=negative?(a.negativeYears||0)+1:0;
      a.margin=round(margin);a.profit=profit;
      const limit=a.type==='field'?3:2;
      if(a.owner==='private'&&a.negativeYears>=limit){a.abandoned=true;note(e,a.type+' '+id+' abandoned after '+limit+' years')}
      summary[id]={profit,margin:a.margin,negativeYears:a.negativeYears};
    }
    e.annual=summary;e.books={};e.years++;
    const factor=.5+e.welfare/100;
    e.wage={L1:round(factor),L2:round(2*factor),L3:round(3*factor)};
  }
  function tick(from,to){
    const e=sync(),end=Math.floor(finite(to));
    let start=Math.max(e.lastDay+1,0);
    if(end-start>3650){start=end-3650;note(e,'Economy backlog truncated to ten years')}
    for(let day=start;day<=end;day++){
      e.lastDay=day;
      daily(day);
      window.ConquerEducated?.daily?.(day); // SCOL-01: educated cap, overflow, hire arrivals
      if(weekday(day)===5)market(day); // Saturday market; no civilian production
      window.ConquerCommerce?.daily?.(day); // L2 workshops and their L3 goods market
      window.ConquerTreasury?.daily?.(day); // FISCO-01: Saturday tax collection, decrees
      window.ConquerChurch?.daily?.(day); // CHIESA-01: Sunday offerings into the Church treasury
      window.ConquerMigration?.daily?.(day); // D-MIGR-261221: families arrive, leave, move house
      window.ConquerVisitors?.daily?.(day); // D-VISIT-261221: merchants, pilgrims, guests, travellers, tourists
      const today=dateAt(day),tomorrow=dateAt(day+1);
      if(today.year!==tomorrow.year)window.ConquerChurch?.annual?.(day); // bequests, booked in the closing month
      if(today.month!==tomorrow.month||today.year!==tomorrow.year){monthly(day);window.ConquerChurch?.monthly?.(day);window.ConquerMigration?.monthly?.(day)}
      if(today.year!==tomorrow.year)annual(day);
    }
    window.ConquerStorageYard?.refreshVisual?.();
  }
  function setRations(mode){
    if(!Object.hasOwn(RATIONS,mode))return false;
    const e=state();
    if(rationMode()!==mode){
      State.policies.rations=mode;
      note(e,mode==='market'?'Castle rationing ended':mode==='full'?'Full rations authorized':'Half rations authorized');
      if(typeof markDirty==='function')markDirty(false,false,true);
    }
    render(true);return true;
  }
  // Daily L1 job roster, for the panels: same allocation the simulation uses.
  function jobSummary(day=State.clock?.day){
    const labor=laborAllocation(day),loggers=Object.entries(labor.assignedL1)
      .filter(([id])=>State.structures.find(s=>s.id===id)?.type==='loggingCamp')
      .reduce((n,[,list])=>n+list.length,0);
    const industry=Object.values(labor.assignedL1).reduce((n,list)=>n+list.length,0)-loggers;
    const builders=labor.builders?.length??labor.spareL1.length-labor.idle.length;
    return{herding:labor.herders.length,protectedHerders:labor.herdReserve,logging:loggers,industry,
      building:builders,carter:labor.carters.length,idle:labor.idle.length,foodWeekly:labor.foodWeekly,
      foodStock:round(accessibleFood(state())),
      foodRisk:accessibleFood(state())+labor.herders.length*HERD_FOOD_PER_DAY*10<labor.foodWeekly*2};
  }
  function setShare(good,pct){
    if(!GOODS.includes(good)||![0,25,50,75,100].includes(+pct))return false;
    const e=state();e.saleShare[good]=+pct;render(true);return true;
  }
  function setTarget(good,value){
    if(!GOODS.includes(good))return false;
    state().target[good]=clamp(Math.round(finite(value)),0,100000);render(true);return true;
  }
  function setExternalDemand(good,qty){
    if(!GOODS.includes(good))return false;
    state().externalDemand[good]=Math.max(0,finite(qty));return true;
  }
  function assetValue(activity){const a=activity;return Math.max(1,Math.round(KIND[a.type].build*(1+clamp(finite(a.margin),-.5,1))))}
  function transfer(id,owner){
    const e=sync(),a=e.activities[id],s=State.structures.find(x=>x.id===id);
    if(!a||!s||!['private','lord'].includes(owner)||a.owner===owner)return false;
    const price=assetValue(a);
    const buyer=owner==='lord'?'castleGold':'L4',seller=a.owner==='lord'?'castleGold':'L4';
    const funds=buyer==='castleGold'?finite(e.castleGold):finite(e.wallet.L4);
    if(funds<price)return false;
    if(buyer==='castleGold')e.castleGold=round(funds-price);
    else e.wallet.L4=round(funds-price);
    if(seller==='castleGold')e.castleGold=round(finite(e.castleGold)+price);
    else e.wallet.L4=round(e.wallet.L4+price);
    a.owner=owner;s.economicOwner=owner;
    note(e,'Transferred '+a.type+' for '+price+' gold');render(true);return true;
  }
  function snapshot(){
    const e=sync();
    const stocks=Object.fromEntries(GOODS.map(g=>[g,round(e.lots[g].reduce((sum,l)=>sum+l.qty,0))]));
    const spontaneous=(State.structures||[]).filter(s=>s.auto&&s.spawnCost);
    const spontaneousLabor=round(spontaneous.reduce((sum,s)=>sum+finite(s.spawnCost.laborGold),0));
    return{day:e.lastDay,weekday:weekday(Math.max(0,e.lastDay)),population:population(),
      prices:{...e.prices},castle:{...e.castle},market:stocks,wage:{...e.wage},
      capital:round(e.wallet.L4),castleGold:round(finite(e.castleGold)),
      constructionPayroll:round(finite(e.constructionPayroll?.total)),
      spontaneousSpawnLabor:spontaneousLabor,spontaneousSpawnCount:spontaneous.length,
      welfare:e.welfare,happiness:{...e.happiness},loyaltyL4:e.loyaltyL4,rationMode:rationMode(),
      castleFoodIssued:round(Object.values(e.lastTrade?.castleRations||{}).reduce((a,b)=>a+finite(b),0)),
      activities:Object.keys(e.activities).length,
      stockyard:window.ConquerStorageYard?{
        capacity:window.ConquerStorageYard.capacity(),
        used:window.ConquerStorageYard.used(),
        free:window.ConquerStorageYard.free(),
        count:window.ConquerStorageYard.active().length
      }:null,
      balance:e.lastBalance||null,investmentCapacity:round(finite(e.investmentCapacity)),
      commerce:window.ConquerCommerce?.snapshot?.()||null,
      weeks:e.weeks,months:e.months,years:e.years,panelHistory:e.panelHistory?.slice(-26)||[]};
  }
  function render(force=false){
    const target=typeof document!=='undefined'?document.getElementById('economyOverview'):null;
    if(!target)return;
    const e=sync(),s=snapshot();
    const policy=document.getElementById('rations');
    if(policy&&policy.value!==s.rationMode)policy.value=s.rationMode;
    const stamp=s.day+'|'+Object.keys(e.activities).length+'|'+s.welfare+'|'+s.rationMode+'|'+(s.commerce?Object.values(s.commerce).join('|'):'no-commerce')+'|'+s.castleGold+'|'+s.constructionPayroll+'|'+s.spontaneousSpawnCount+'|'+(target.dataset.force||'');
    if(!force&&target.dataset.stamp===stamp)return;
    target.dataset.stamp=stamp;
    const fmt=n=>Number(n).toLocaleString('it-IT',{maximumFractionDigits:1});
    const info=g=>s.balance?.goods?.[g];
    const jobs=jobSummary();
    target.innerHTML='<div class="kv"><span>Average happiness / L4 capital</span><b>'+fmt(s.welfare)+' / '+fmt(s.capital)+' gold</b></div>'+
      '<div class="kv"><span>Felicità L1 servi · L2 artigiani · L3 istruiti</span><b>'+['L1','L2','L3'].map(g=>fmt(s.happiness[g])).join(' · ')+'</b></div>'+
      '<div class="kv"><span>Lealtà L4 nobiltà</span><b>'+fmt(s.loyaltyL4)+'</b></div>'+
      (window.ConquerMigration?.panelHtml?.()||'')+
      (window.ConquerVisitors?.panelHtml?.()||'')+
      '<div class="kv"><span>Food policy · castle food issued</span><b>'+({market:'Market only',full:'Full rations',half:'Half rations'}[s.rationMode])+' · '+fmt(s.castleFoodIssued)+'</b></div>'+
      '<div class="kv"><span>L1 costruttori / pastori / boscaioli / carrettieri / inattivi</span><b>'+jobs.building+' / '+jobs.herding+' / '+jobs.logging+' / '+jobs.carter+' / '+jobs.idle+'</b></div>'+
      (jobs.foodRisk?'<div class="legend">⚠ Food supply at risk · protected herders: '+jobs.protectedHerders+'</div>':'')+
      (s.stockyard?'<div class="kv"><span>Piazzale · magazzino (scorte del castello)</span><b>'+fmt(s.stockyard.used)+' / '+fmt(s.stockyard.capacity)+' · '+s.stockyard.count+' piazzali</b></div>':'')+
      '<div class="kv"><span>Castle economic gold</span><b>'+fmt(s.castleGold)+'</b></div>'+
      '<div class="kv"><span>L1 builders paid by lord</span><b>'+fmt(s.constructionPayroll)+' gold</b></div>'+
      '<div class="kv"><span>Spontaneous spawn labor (embedded estimate)</span><b>'+fmt(s.spontaneousSpawnLabor)+' gold</b></div>'+
      '<div class="kv"><span>L4 investment capacity</span><b>'+fmt(s.investmentCapacity)+' gold</b></div>'+
      '<div class="kv"><span>Population L1–L4</span><b>'+Object.values(s.population).join(' · ')+'</b></div>'+
      (s.commerce?
        '<div class="kv"><span>L2 botteghe / L3 servizi</span><b>'+s.commerce.l3Shops+' / '+s.commerce.l3Services+'</b></div>'+
        '<div class="kv"><span>L3 goods in stock · reference value</span><b>'+fmt(s.commerce.l3Goods)+' · '+fmt(s.commerce.l3GoodsValue)+' gold</b></div>'+
        '<div class="kv"><span>L3 mercanti in viaggio / presenti</span><b>'+s.commerce.l4PlusPlanned+' / '+s.commerce.l4PlusPresent+'</b></div>'+
        '<div class="kv"><span>Inn beds available</span><b>'+Math.max(0,s.commerce.innBeds-s.commerce.innOccupied)+' / '+s.commerce.innBeds+'</b></div>':'')+
      '<div class="legend">Mon–Fri work · Saturday market · Sunday rest. Wages monthly, rates/returns yearly.</div>'+
      '<div class="economy-goods">'+GOODS.map(g=>
        '<div class="economy-good"><b>'+g+'</b><small>Price '+fmt(s.prices[g])+' · market '+fmt(s.market[g])+
        ' · castle '+fmt(s.castle[g])+(info(g)?' · weekly produced '+fmt(info(g).produced)+
        ' / needed '+fmt(info(g).demand)+' · unmet '+fmt(info(g).unmet)+
        ' (supply '+fmt(info(g).unmetSupply)+', budget '+fmt(info(g).unmetBudget)+')'+
        ' · '+info(g).signal:'')+'</small><label>Sell <select data-econ-sale="'+g+'">'+
        [0,25,50,75,100].map(n=>'<option value="'+n+'"'+(e.saleShare[g]===n?' selected':'')+'>'+n+'%</option>').join('')+
        '</select></label><label>Reserve <input data-econ-target="'+g+'" type="number" min="0" step="10" value="'+e.target[g]+'"></label></div>'
      ).join('')+'</div><div class="legend">Private property is held by the aggregate L4 sector. Trading transfers whole activities, never named citizens.</div>'+
      '<div class="economy-assets">'+Object.entries(e.activities).filter(([id])=>State.structures.some(s=>s.id===id)).slice(0,12).map(([id,a])=>
        '<div class="economy-asset">'+a.type+' · '+(a.owner==='lord'?'Lord':'L4')+' · '+assetValue(a)+' gold '+
        '<button type="button" data-econ-transfer="'+id+'" data-econ-owner="'+(a.owner==='lord'?'private':'lord')+'">'+(a.owner==='lord'?'Sell to L4':'Buy for lord')+'</button></div>'
      ).join('')+'</div>';
  }
  function bind(){
    const target=document.getElementById('economyOverview');
    if(!target)return;
    const policy=document.getElementById('rations');
    if(policy)policy.addEventListener('change',event=>{
      if(setRations(event.target.value)&&typeof scheduleLocalSave==='function')scheduleLocalSave(200);
    });
    target.addEventListener('change',event=>{
      const node=event.target;
      const good=node.dataset.econSale||node.dataset.econTarget;
      if(node.dataset.econSale)setShare(good,node.value);
      else if(node.dataset.econTarget)setTarget(good,node.value);
      if(typeof scheduleLocalSave==='function')scheduleLocalSave(200);
    });
    target.addEventListener('click',event=>{const button=event.target.closest('[data-econ-transfer]');if(!button)return;
      if(!transfer(button.dataset.econTransfer,button.dataset.econOwner)){if(typeof status==='function')status('Insufficient economic capital for enterprise transfer');return}
      if(typeof scheduleLocalSave==='function')scheduleLocalSave(200);
    });
    render(true);
  }
  window.ConquerEconomy=Object.freeze({GOODS,KIND,HOUSEHOLD_NEEDS,FOUNDING_CHARTER,KITCHEN_GARDEN_FOOD_PER_DAY,
    weekday,state,reset,sync,tick,render,bind,staffing:activeCapacity,
    foundingCharter,foundingWorkers,syncBuilderResources,applyDevFloor,canBuild,spendBuild,creditForestryWood,refundBuild,
    constructionWagePerWorkday,payConstructionWork,spontaneousSpawnQuote,
    availableBuilders,availableBuilderIds,laborAllocation,jobSummary,jobManager,
    setL1Minimum,setL1Auto,setL1Order,jobManagerL2,setL2Minimum,setL2Auto,setL2Order,
    RATIONS,HERD_FOOD_PER_DAY,rationMode,setRations,
    setShare,setTarget,setExternalDemand,transfer,assetValue,snapshot,population});
})();
