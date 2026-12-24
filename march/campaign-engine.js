'use strict';
// CONQUER campaign engine (P2-a, issue #334, PRD #333): the authoritative world state of one campaign.
// Pure and deterministic evolution of the MARCH prototype (march/engine.js stays the unchanged V0 skeleton):
// no DOM, no storage, no access to the settlement game state, no module-level mutable state. Every function works
// on the plain JSON state it receives; the only randomness is the seeded generator stored in s.rng.
// P2-b (issue #335): automatic battle resolution (resolveBattle) and the battles phase that applies losses, morale and
// retreat; externally computed outcomes (CAMPAL #338, played by the view #339) go through the same code path.
// P2-c (issue #336): abstract campaign siege (state v2): blockade with explicit garrison and civil food, surrender by
// hunger, assault through resolveBattle with the garrison as defender, lifting (withdrawal, relief, starvation, assault)
// and the voluntary conquest of a fallen settlement (occupy = annex through transfer(), or sack). MIGRATIONS[1] v1 -> v2.
// Out of scope here, with seams kept open: scripted opponent (#337), CAMPAL adapter (#338), view and settlement bridge
// (#339), save integration (#340), the local siege of ConquerSiege (src/settlement-siege.js). See docs/campaign.md.
(function(root){
  // ------------------------------------------------------------------ 1. constants
  const SCHEMA='conquer.campaign', VERSION=2, DESCRIPTOR_FORMAT='conquer.campaign.descriptor';
  // Resource ids of the settlement economy (population = men available for recruitment).
  const STOCK_KEYS=Object.freeze(['population','food','wood','gold','equipment','horses']);
  // What a sack takes (#336): every stock key but population, in STOCK_KEYS order.
  const LOOT_KEYS=Object.freeze(['food','wood','gold','equipment','horses']);
  // Stages of settlement.siege (#336): the blockade (SOTTO ASSEDIO), then the two fallen stages that allow conquer.
  const SIEGE_STAGES=Object.freeze(['blockade','surrendered','stormed']);
  // Upper bound of the fortificationPct key of a battle input (#336 assaults).
  const MAX_FORTIFICATION_PCT=1000;
  // The single balance object. Every value is PROVISIONAL (see docs/campaign.md).
  const CONFIG=deepFreeze({
    // role id = troopRole (settlement-combat-appearance TYPES); combatKind = settlement-combat-rules PROFILES key;
    // size = one CAMPAL block (dev-campal-battle GROUPS); speedClass -> speedPoints (D-WORLD-SPEED-261115).
    roles:{
      levySpear: {combatKind:'infantry',size:20,speedClass:'foot', foodPerManHundredths:20,cost:{population:20,gold:40}},
      levyArcher:{combatKind:'archer',  size:20,speedClass:'foot', foodPerManHundredths:20,cost:{population:20,gold:40,wood:20}},
      infantry:  {combatKind:'infantry',size:15,speedClass:'foot', foodPerManHundredths:20,cost:{population:15,gold:225,equipment:15}},
      archer:    {combatKind:'archer',  size:15,speedClass:'foot', foodPerManHundredths:20,cost:{population:15,gold:225,equipment:15,wood:15}},
      manAtArms: {combatKind:'infantry',size:20,speedClass:'foot', foodPerManHundredths:20,cost:{population:20,gold:500,equipment:40}},
      knight:    {combatKind:'knight',  size:10,speedClass:'horse',foodPerManHundredths:60,cost:{population:10,gold:400,equipment:20,horses:10}}
    },
    speedPoints:{foot:40,cart:60,horse:80},   // 1x / 1.5x / 2x; absolute scale provisional (D-WORLD-SPEED open); cart: no role uses it yet (convoys open)
    terrain:{plains:10,forest:15,hills:15,marsh:20,mountains:25}, // move cost per league
    startMorale:100,
    minMoraleToMarch:1,
    provisionDays:12,          // provision capacity = dailyFood * provisionDays
    hungerMoraleLoss:10,
    hungerLossPerMille:30,     // per regiment per hungry day
    fedMoraleGain:1,           // fed day away from own land
    restMoraleGain:5,          // fed day in a region whose settlement is own faction (replaces fedMoraleGain)
    maxAdvanceDays:100,
    eventLimit:200,
    surrenderHungerDays:5,     // a blockaded settlement surrenders when its hungry days reach this threshold (#336)
    // Automatic battle resolution (#335): an abstract integer formula, not a simulation (docs/campaign.md, «Battaglie»).
    // A table like roles and terrain: never overridden per campaign, so resolveBattle stays a pure function of its input.
    battle:{
      power:{levySpear:2,levyArcher:2,infantry:3,archer:3,manAtArms:5,knight:10},               // strength per man, by role
      exposurePct:{levySpear:120,levyArcher:120,infantry:100,archer:100,manAtArms:80,knight:70}, // share of the side's loss rate (armour, horse)
      // effectiveness by combatKind and terrain; in forest, marsh and mountains a knight is worth about one foot soldier
      // per man (10 x 35/30/35 against 3 x 100/90/100), below a man-at-arms (5 x 100/90/100)
      terrainPct:{
        infantry:{plains:100,forest:100,hills:100,marsh:90, mountains:100},
        archer:  {plains:100,forest:75, hills:125,marsh:100,mountains:110},
        knight:  {plains:130,forest:35, hills:90, marsh:30, mountains:35}
      },
      // the side whose settlement is in the region; no bonus on neutral ground (a region without a settlement)
      defenderPct:{plains:110,forest:115,hills:120,marsh:110,mountains:125},
      moraleFloorPct:50,  // morale 0 fights at 50% of its strength, morale 100 at 100%
      luckPct:15,         // each side's luck is drawn between 100-15 and 100+15 percent
      winnerLossPct:15,loserLossMinPct:30,loserLossMaxPct:70, // side loss rates (percent of men, before exposure)
      winMoraleGain:10,lossMoraleBase:15,moralePerLossPct:50  // morale after the battle
    },
    // Abstract campaign siege (#336): a table like battle, never overridden per campaign (surrenderHungerDays is).
    // The garrison morale at the start of a siege is startMorale; each hungry day costs it hungerMoraleLoss.
    siege:{
      civilFoodHundredths:200,                 // daily food of each stock.population unit (a household) under blockade
      assaultPrepDays:2,                       // an assault may be ordered from day startedDay + assaultPrepDays
      fortificationPct:{town:200,capital:300}, // garrison strength multiplier of an assault, by settlement.capital
      occupyGarrisonMen:20,                    // men detached from the commanding army into the garrison of an occupation
      sackPct:50                               // share of every LOOT_KEYS stock taken by a sack
    }
  });
  // Scalar keys a campaign may override (stored in s.config), with their inclusive integer range. The tables above are
  // never overridden per campaign. The bounds keep every accepted campaign inside safe-integer arithmetic.
  const OVERRIDE_RANGE=deepFreeze({startMorale:[0,100],minMoraleToMarch:[0,100],provisionDays:[1,365],hungerMoraleLoss:[0,100],
    hungerLossPerMille:[0,1000],fedMoraleGain:[0,100],restMoraleGain:[0,100],maxAdvanceDays:[1,1000],eventLimit:[1,10000],
    surrenderHungerDays:[1,365]});
  const OVERRIDABLE=Object.freeze(Object.keys(OVERRIDE_RANGE));
  // Closed list of stable rejection codes returned as {ok:false, reason}.
  const REASONS=Object.freeze(['game-over','unknown-command','unknown-settlement','unknown-army','unknown-region',
    'unknown-faction','not-owner','invalid-role','insufficient-population','insufficient-food','insufficient-wood',
    'insufficient-gold','insufficient-equipment','insufficient-horses','exhausted','same-region','no-path','no-order',
    'no-own-settlement','nothing-to-load','invalid-days','same-owner','invalid-hooks','no-battle','stale-battle','invalid-outcome',
    'besieged','no-target','contested','already-besieging','not-besieging','siege-not-ready','assault-pending',
    'already-fallen','not-fallen','invalid-mode','insufficient-men']);
  // Event types introduced by state v2 (#336); the first five names come from docs/march.md.
  const V2_EVENT_TYPES=Object.freeze(['siege-started','settlement-surrendered','assault-resolved','operation-withdrawn',
    'fief-annexed','raid-resolved']);
  const EVENT_TYPES=Object.freeze(['campaign-started','regiment-recruited','march-ordered','army-halted',
    'army-resupplied','movement-arrived','region-invaded','encounter','army-starving','army-exhausted',
    'army-destroyed','settlement-transferred','campaign-ended','battle-resolved','army-retreated',...V2_EVENT_TYPES]);
  // Every name reserved by #334 is emitted since #336; the constant stays (empty) for API stability.
  const RESERVED_EVENT_TYPES=Object.freeze([]);
  // MIGRATIONS[n](state of version n) -> state of version n+1.
  const MIGRATIONS=Object.freeze({1:migrateV1toV2});
  const ID_RE=/^[a-zA-Z0-9_-]{1,48}$/, COLOR_RE=/^#[0-9a-fA-F]{6}$/, MAX_LEAGUES=99;
  // Magnitude caps (descriptor and state): with them food needs and provision capacities stay safe integers.
  const MAX_MEN=10000, MAX_STOCK=1000000000;
  const STATE_KEYS=['schema','version','scenarioId','playerFactionId','day','rng','nextId','nextEventSeq','config',
    'factions','regions','roads','settlements','armies','events','outcome'];
  const SETTLEMENT_KEYS=Object.freeze(['id','name','regionId','factionId','capital','stock','garrison','siege']);
  const SIEGE_KEYS=Object.freeze(['factionId','startedDay','stage','hungryDays','garrisonMorale','assaultOrdered','assaultSeed']);
  const CONQUER_MODES=Object.freeze(['occupy','sack']);

  // ------------------------------------------------------------------ 2. helpers
  function deepFreeze(o){
    if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const k of Object.keys(o))deepFreeze(o[k]);}
    return o;
  }
  // Plain object of any realm (prototype is null or a root Object.prototype).
  function isPlain(v){
    if(v===null||typeof v!=='object'||Array.isArray(v))return false;
    const p=Object.getPrototypeOf(v);
    return p===null||Object.getPrototypeOf(p)===null;
  }
  const isInt=v=>Number.isSafeInteger(v)&&!Object.is(v,-0);
  const isU32=v=>isInt(v)&&v>=0&&v<=0xFFFFFFFF;
  const isId=v=>typeof v==='string'&&ID_RE.test(v);
  const isRole=v=>typeof v==='string'&&Object.hasOwn(CONFIG.roles,v);
  const isName=v=>typeof v==='string'&&v.length>0;
  const has=(o,k)=>Object.hasOwn(o,k);
  const jsonCopy=v=>JSON.parse(JSON.stringify(v));
  const fail=reason=>({ok:false,reason});
  function show(v){try{const j=JSON.stringify(v);return j===undefined?typeof v:j;}catch(_){return typeof v;}}
  // Deep copy that keeps -0, NaN, undefined and foreign objects visible to validate() (JSON would hide them).
  function cloneData(v,depth){
    if(depth>64)throw new RangeError('too deep');
    if(Array.isArray(v))return v.map(x=>cloneData(x,depth+1));
    if(isPlain(v)){
      const o={};
      for(const k of Object.keys(v))Object.defineProperty(o,k,{value:cloneData(v[k],depth+1),enumerable:true,writable:true,configurable:true});
      return o;
    }
    return v;
  }
  // Config problem for one override: null if valid, 'key' if not overridable, 'value' if out of range.
  function configProblem(k,v){
    if(!OVERRIDABLE.includes(k))return 'key';
    const range=OVERRIDE_RANGE[k];
    return isInt(v)&&v>=range[0]&&v<=range[1]?null:'value';
  }
  const isMen=v=>isInt(v)&&v>=1&&v<=MAX_MEN;
  const isStock=v=>isInt(v)&&v>=0&&v<=MAX_STOCK;
  // Effective config: module CONFIG plus the scalar overrides stored in the state.
  const cfg=s=>Object.assign({},CONFIG,s.config);
  function usedIds(s){
    const used=new Set();
    for(const st of s.settlements){used.add(st.id);for(const r of st.garrison)used.add(r.id);}
    for(const a of s.armies){used.add(a.id);for(const r of a.regiments)used.add(r.id);}
    return used;
  }
  function freshId(s,prefix){
    const used=usedIds(s);let id;
    do id=prefix+'-'+(s.nextId++);while(used.has(id));
    return id;
  }
  function emit(s,out,type,payload){
    const ev=Object.assign({seq:s.nextEventSeq++,day:s.day,type},payload);
    s.events.push(ev);
    const limit=cfg(s).eventLimit;
    if(s.events.length>limit)s.events.splice(0,s.events.length-limit);
    if(out)out.push(ev);
    return ev;
  }
  // mulberry32 with its 32-bit state in s.rng.state: same sequence as ConquerUtil.rng(seed) (settlement-util.js).
  function nextU32(s){
    const a=(s.rng.state+0x6D2B79F5)|0;s.rng.state=a>>>0;
    let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;
    return (t^t>>>14)>>>0;
  }
  const random=s=>nextU32(s)/4294967296, randomInt=(s,n)=>Math.floor(random(s)*n), randomSeed=s=>nextU32(s);

  // ------------------------------------------------------------------ 3. lookups and queries (pure)
  const faction=(s,id)=>s.factions.find(f=>f.id===id)||null;
  const region=(s,id)=>s.regions.find(r=>r.id===id)||null;
  const settlement=(s,id)=>s.settlements.find(x=>x.id===id)||null;
  const army=(s,id)=>s.armies.find(a=>a.id===id)||null;
  const settlementIn=(s,regionId)=>s.settlements.find(x=>x.regionId===regionId)||null;
  const armiesIn=(s,regionId)=>s.armies.filter(a=>a.regionId===regionId);
  const roadCost=(s,road)=>Math.ceil(road.leagues*(CONFIG.terrain[region(s,road.a).terrain]+CONFIG.terrain[region(s,road.b).terrain])/2);
  const roadBetween=(s,a,b)=>s.roads.find(r=>(r.a===a&&r.b===b)||(r.a===b&&r.b===a))||null;
  function legCost(s,a,b){
    const road=roadBetween(s,a,b);
    return road&&region(s,a)&&region(s,b)?roadCost(s,road):null;
  }
  function neighbors(s,regionId){
    const res=[];
    for(const r of s.roads){
      const other=r.a===regionId?r.b:r.b===regionId?r.a:null;
      if(other!==null)res.push({regionId:other,leagues:r.leagues,cost:roadCost(s,r)});
    }
    return res;
  }
  // Dijkstra on leg costs; extraction ties broken by the lower index in s.regions, predecessor only on strict improvement.
  function pathfind(s,from,to){
    const ids=s.regions.map(r=>r.id),ia=ids.indexOf(from),ib=ids.indexOf(to);
    if(ia<0||ib<0)return null;
    if(ia===ib)return {path:[],cost:0};
    const n=ids.length,dist=new Array(n).fill(-1),prev=new Array(n).fill(-1),done=new Array(n).fill(false);
    dist[ia]=0;
    for(;;){
      let u=-1;
      for(let i=0;i<n;i++)if(!done[i]&&dist[i]>=0&&(u<0||dist[i]<dist[u]))u=i;
      if(u<0)return null;
      if(u===ib)break;
      done[u]=true;
      for(const nb of neighbors(s,ids[u])){
        const v=ids.indexOf(nb.regionId);
        if(done[v])continue;
        const d=dist[u]+nb.cost;
        if(dist[v]<0||d<dist[v]){dist[v]=d;prev[v]=u;}
      }
    }
    const path=[];
    for(let v=ib;v!==ia;v=prev[v])path.unshift(ids[v]);
    return {path,cost:dist[ib]};
  }
  const armyMen=a=>a.regiments.reduce((sum,r)=>sum+r.men,0);
  function armySpeedPoints(s,a){
    let min=-1;
    for(const r of a.regiments){const p=CONFIG.speedPoints[CONFIG.roles[r.role].speedClass];if(min<0||p<min)min=p;}
    return min<0?0:min;
  }
  function dailyFood(s,a){
    let sum=0;
    for(const r of a.regiments)sum+=r.men*CONFIG.roles[r.role].foodPerManHundredths;
    return Math.ceil(sum/100);
  }
  const provisionCapacity=(s,a)=>dailyFood(s,a)*cfg(s).provisionDays;
  // Days to destination under the movement rule (progress carries over legs): 0 without a march order (siege included).
  function eta(s,armyId){
    const a=army(s,armyId);
    if(!a)return null;
    if(!a.order||a.order.type!=='march')return 0;
    let total=0,from=a.regionId;
    for(const step of a.order.path){const c=legCost(s,from,step);if(c===null)return null;total+=c;from=step;}
    return Math.ceil((total-a.order.progress)/armySpeedPoints(s,a));
  }
  // Regions (in s.regions order) holding armies of two factions. Defender = settlement owner; in a region without a
  // settlement (neutral ground) the labels are a convention: defender = the present faction with the lower index in
  // s.factions (#335: never the order of s.armies), and battleInput marks the battle neutral, so neither side gains.
  function contested(s){
    const res=[];
    for(const r of s.regions){
      const here=armiesIn(s,r.id),fids=[];
      for(const a of here)if(!fids.includes(a.factionId))fids.push(a.factionId);
      if(fids.length<2)continue;
      const st=settlementIn(s,r.id);
      const def=st&&fids.includes(st.factionId)?st.factionId:s.factions.map(f=>f.id).find(f=>fids.includes(f));
      const att=fids.find(f=>f!==def);
      const side=f=>({factionId:f,armyIds:here.filter(a=>a.factionId===f).map(a=>a.id)});
      res.push({regionId:r.id,terrain:r.terrain,attacker:side(att),defender:side(def)});
    }
    return res;
  }
  // Shared battle input without the seed: the battles phase adds seed = randomSeed(s) (#335); the CAMPAL adapter (#338)
  // receives the same object through hooks.resolveBattle. Deep copy; armies of each side in s.armies order. neutral:true
  // (only in a region without a settlement) = nobody holds the region: no defender bonus, the labels do not matter.
  function battleInput(s,regionId){
    const k=contested(s).find(x=>x.regionId===regionId);
    if(!k)return null;
    const side=x=>({factionId:x.factionId,armies:x.armyIds.map(id=>{
      const a=army(s,id);
      return {armyId:a.id,morale:a.morale,regiments:a.regiments.map(r=>({id:r.id,role:r.role,combatKind:CONFIG.roles[r.role].combatKind,men:r.men}))};
    })});
    const input={regionId:k.regionId,terrain:k.terrain};
    if(!settlementIn(s,regionId))input.neutral=true;
    input.attacker=side(k.attacker);input.defender=side(k.defender);
    return input;
  }
  // ---- #336 siege queries. INVASO (a hostile army in the region of a settlement whose siege is null) is derived, never
  // stored; SOTTO ASSEDIO = siege.stage 'blockade'; fallen = 'surrendered' or 'stormed' (conquer allowed).
  const isContested=(s,regionId)=>{const here=armiesIn(s,regionId);return here.some(a=>a.factionId!==here[0].factionId);};
  const garrisonMen=st=>st.garrison.reduce((sum,r)=>sum+r.men,0);
  // The armies besieging a settlement: those whose order is a siege of it, in s.armies order (ids).
  const besiegers=(s,settlementId)=>s.armies.filter(a=>a.order!==null&&a.order.type==='siege'&&a.order.settlementId===settlementId).map(a=>a.id);
  // Daily food of a settlement under blockade: its garrison (role food) plus a household per stock.population unit.
  function siegeNeed(st){
    let sum=st.stock.population*CONFIG.siege.civilFoodHundredths;
    for(const r of st.garrison)sum+=r.men*CONFIG.roles[r.role].foodPerManHundredths;
    return Math.ceil(sum/100);
  }
  function siegeFood(s,settlementId){
    const st=settlement(s,settlementId);
    return st?siegeNeed(st):null;
  }
  const fortificationOf=st=>CONFIG.siege.fortificationPct[st.capital?'capital':'town'];
  // Assault input without the seed (the sieges phase adds seed = randomSeed(s)), or null: the battle contract of #335
  // plus the top-level keys settlementId and fortificationPct (no neutral key: defenderPct of the terrain applies on top
  // of the walls). Attacker = the besiegers in s.armies order; defender = the garrison as one Force whose armyId is the
  // settlement id, with the siege's garrison morale. null unless the stage is blockade, the garrison is not empty, there
  // is a besieger and the region is not contested. Deep copy.
  function assaultInput(s,settlementId){
    const st=settlement(s,settlementId);
    if(!st||!st.siege||st.siege.stage!=='blockade'||!st.garrison.length)return null;
    const ids=besiegers(s,st.id);
    if(!ids.length||isContested(s,st.regionId))return null;
    const regs=list=>list.map(r=>({id:r.id,role:r.role,combatKind:CONFIG.roles[r.role].combatKind,men:r.men}));
    return {regionId:st.regionId,terrain:region(s,st.regionId).terrain,settlementId:st.id,fortificationPct:fortificationOf(st),
      attacker:{factionId:st.siege.factionId,armies:ids.map(id=>{const a=army(s,id);return {armyId:a.id,morale:a.morale,regiments:regs(a.regiments)};})},
      defender:{factionId:st.factionId,armies:[{armyId:st.id,morale:st.siege.garrisonMorale,regiments:regs(st.garrison)}]}};
  }
  function outcomeFor(s,factionId){
    if(!s.outcome||!faction(s,factionId))return null;
    return s.outcome.winnerFactionId===factionId?'victory':'defeat';
  }
  const effectiveConfig=s=>Object.freeze(cfg(s));

  // ------------------------------------------------------------------ 4. descriptor and new campaign
  // Error list 'code: detail' ([] = valid). Never throws.
  function validateDescriptor(desc){
    const e=[],err=(code,detail)=>e.push(code+': '+detail);
    try{
      if(!isPlain(desc)){err('descriptor-type','descriptor must be a plain object');return e;}
      if(desc.format!==DESCRIPTOR_FORMAT||desc.formatVersion!==1)err('descriptor-format','format must be '+DESCRIPTOR_FORMAT+' version 1');
      if(!isId(desc.id))err('descriptor-format','id must match '+ID_RE);
      if(desc.config!==undefined){
        if(!isPlain(desc.config))err('config-key','config must be a plain object');
        else for(const k of Object.keys(desc.config)){
          const p=configProblem(k,desc.config[k]);
          if(p)err('config-'+p,k+'='+show(desc.config[k]));
        }
      }
      const factions=Array.isArray(desc.factions)?desc.factions:[];
      if(factions.length!==2)err('factions-count','exactly 2 factions required, got '+(Array.isArray(desc.factions)?factions.length:'none'));
      const fids=new Set();
      factions.forEach((f,i)=>{
        if(!isPlain(f)||!isId(f.id)){err('faction-id','factions['+i+']');return;}
        if(fids.has(f.id)){err('faction-duplicate',f.id);return;}
        fids.add(f.id);
        if(!isPlain(f.livery)||typeof f.livery.main!=='string'||typeof f.livery.alt!=='string'||
          !COLOR_RE.test(f.livery.main)||!COLOR_RE.test(f.livery.alt))err('faction-livery',f.id+' needs livery {main, alt} as #rrggbb');
      });
      if(!fids.has(desc.playerFactionId))err('player-faction-unknown',show(desc.playerFactionId));
      if(!Array.isArray(desc.regions))err('descriptor-format','regions must be an array');
      const rids=new Set(),order=[];
      (Array.isArray(desc.regions)?desc.regions:[]).forEach((r,i)=>{
        if(!isPlain(r)||!isId(r.id)){err('region-id','regions['+i+']');return;}
        if(rids.has(r.id)){err('region-duplicate',r.id);return;}
        rids.add(r.id);order.push(r.id);
        if(typeof r.terrain!=='string'||!has(CONFIG.terrain,r.terrain))err('region-terrain',r.id+' '+show(r.terrain));
        if(!isInt(r.x)||!isInt(r.y))err('region-pos',r.id+' x,y must be integers');
      });
      if(!Array.isArray(desc.roads))err('descriptor-format','roads must be an array');
      const pairs=new Set(),adj=new Map(order.map(id=>[id,[]]));
      (Array.isArray(desc.roads)?desc.roads:[]).forEach((r,i)=>{
        if(!isPlain(r)||!rids.has(r.a)||!rids.has(r.b)){err('road-unknown-region','roads['+i+'] '+show(r&&r.a)+'-'+show(r&&r.b));return;}
        if(r.a===r.b){err('road-self',r.a);return;}
        const key=r.a<r.b?r.a+'|'+r.b:r.b+'|'+r.a;
        if(pairs.has(key)){err('road-duplicate',key);return;}
        pairs.add(key);
        if(!isInt(r.leagues)||r.leagues<1||r.leagues>MAX_LEAGUES)err('road-leagues',key+' '+show(r.leagues));
        adj.get(r.a).push(r.b);adj.get(r.b).push(r.a);
      });
      if(order.length){
        const seen=new Set([order[0]]),queue=[order[0]];
        for(let i=0;i<queue.length;i++)for(const n of adj.get(queue[i]))if(!seen.has(n)){seen.add(n);queue.push(n);}
        const lost=order.filter(id=>!seen.has(id));
        if(lost.length)err('graph-disconnected','unreachable from '+order[0]+': '+lost.join(','));
      }
      if(!Array.isArray(desc.settlements))err('descriptor-format','settlements must be an array');
      const ids=new Set(),taken=new Set(),owners=new Set();
      (Array.isArray(desc.settlements)?desc.settlements:[]).forEach((st,i)=>{
        if(!isPlain(st)||!isId(st.id)){err('settlement-id','settlements['+i+']');return;}
        if(ids.has(st.id)){err('settlement-duplicate',st.id);return;}
        ids.add(st.id);
        if(!rids.has(st.regionId))err('settlement-region-unknown',st.id+' '+show(st.regionId));
        else if(taken.has(st.regionId))err('settlement-region-taken',st.id+' '+st.regionId);
        else taken.add(st.regionId);
        if(!fids.has(st.factionId))err('settlement-faction-unknown',st.id+' '+show(st.factionId));
        else owners.add(st.factionId);
        if(st.stock!==undefined){
          if(!isPlain(st.stock))err('settlement-stock',st.id+' stock must be a plain object');
          else for(const k of Object.keys(st.stock)){
            if(!STOCK_KEYS.includes(k))err('settlement-stock',st.id+' unknown key '+k);
            else if(!isStock(st.stock[k]))err('settlement-stock',st.id+'.'+k+'='+show(st.stock[k])+' (integer 0..'+MAX_STOCK+')');
          }
        }
        if(st.garrison!==undefined){
          if(!Array.isArray(st.garrison))err('garrison-role',st.id+' garrison must be an array');
          else st.garrison.forEach((g,j)=>{
            if(!isPlain(g)||!isRole(g.role))err('garrison-role',st.id+'['+j+'] '+show(g&&g.role));
            else if(!isMen(g.men))err('garrison-men',st.id+'['+j+'] '+show(g.men)+' (integer 1..'+MAX_MEN+')');
          });
        }
      });
      for(const f of fids)if(!owners.has(f))err('faction-without-settlement',f);
      if(desc.armies!==undefined&&!Array.isArray(desc.armies))err('descriptor-format','armies must be an array');
      (Array.isArray(desc.armies)?desc.armies:[]).forEach((a,i)=>{
        if(!isPlain(a)||!isId(a.id)){err('army-id','armies['+i+']');return;}
        if(ids.has(a.id)){err('army-duplicate',a.id);return;}
        ids.add(a.id);
        if(!fids.has(a.factionId))err('army-faction-unknown',a.id+' '+show(a.factionId));
        if(!rids.has(a.regionId))err('army-region-unknown',a.id+' '+show(a.regionId));
        if(!Array.isArray(a.regiments)||!a.regiments.length)err('army-regiments-empty',a.id);
        else a.regiments.forEach((g,j)=>{
          if(!isPlain(g)||!isRole(g.role))err('army-role',a.id+'['+j+'] '+show(g&&g.role));
          else if(!isMen(g.men))err('army-men',a.id+'['+j+'] '+show(g.men)+' (integer 1..'+MAX_MEN+')');
        });
        if(a.provisions!==undefined&&(!isInt(a.provisions)||a.provisions<0))err('army-provisions',a.id+' '+show(a.provisions));
        if(a.morale!==undefined&&(!isInt(a.morale)||a.morale<0||a.morale>100))err('army-morale',a.id+' '+show(a.morale));
      });
    }catch(ex){err('descriptor-type','unreadable descriptor ('+(ex&&ex.message)+')');}
    return e;
  }
  // New campaign state from a descriptor, or null. Never mutates the descriptor.
  function newCampaign(desc,opts){
    const o=opts===undefined?{}:opts;
    if(!isPlain(o)||!isPlain(desc))return null;
    const seed=o.seed===undefined?1:o.seed,over=o.config===undefined?{}:o.config;
    if(!Number.isSafeInteger(seed)||!isPlain(over))return null;
    const descConfig=desc.config===undefined?{}:desc.config;
    if(!isPlain(descConfig))return null;
    const merged=Object.assign({},descConfig,over);
    if(validateDescriptor(Object.assign({},desc,{config:merged})).length)return null;
    const config={};
    for(const k of OVERRIDABLE)if(has(merged,k))config[k]=merged[k];
    const c=Object.assign({},CONFIG,config);
    const s={schema:SCHEMA,version:VERSION,scenarioId:desc.id,playerFactionId:desc.playerFactionId,day:1,
      rng:{seed:seed>>>0,state:seed>>>0},nextId:1,nextEventSeq:1,config,
      factions:desc.factions.map(f=>({id:f.id,name:isName(f.name)?f.name:f.id,livery:{main:f.livery.main,alt:f.livery.alt}})),
      regions:desc.regions.map(r=>({id:r.id,name:isName(r.name)?r.name:r.id,terrain:r.terrain,x:r.x,y:r.y})),
      roads:desc.roads.map(r=>({a:r.a,b:r.b,leagues:r.leagues})),
      settlements:desc.settlements.map(st=>{
        const stock={};
        for(const k of STOCK_KEYS)stock[k]=st.stock&&has(st.stock,k)?st.stock[k]:0;
        return {id:st.id,name:isName(st.name)?st.name:st.id,regionId:st.regionId,factionId:st.factionId,capital:st.capital===true,
          stock,garrison:(st.garrison||[]).map(g=>({id:null,role:g.role,men:g.men})),siege:null};
      }),
      armies:(desc.armies||[]).map(a=>({id:a.id,name:isName(a.name)?a.name:a.id,factionId:a.factionId,regionId:a.regionId,
        regiments:a.regiments.map(g=>({id:null,role:g.role,men:g.men})),provisions:0,
        morale:a.morale===undefined?c.startMorale:a.morale,hungryDays:0,order:null})),
      events:[],outcome:null};
    // Regiment ids: armies first, then garrisons, in descriptor order.
    for(const a of s.armies)for(const r of a.regiments)r.id=freshId(s,'reg');
    for(const st of s.settlements)for(const r of st.garrison)r.id=freshId(s,'reg');
    s.armies.forEach((a,i)=>{const p=desc.armies[i].provisions;a.provisions=p===undefined?provisionCapacity(s,a):p;});
    // No invasion alert for starting positions.
    emit(s,null,'campaign-started',{scenarioId:s.scenarioId,playerFactionId:s.playerFactionId});
    return validate(s).length?null:s;
  }

  // ------------------------------------------------------------------ 5. commands (validate everything, then mutate)
  // The optional factionId is the authority check for the scripted opponent (#337) and the future server.
  const notOwner=(o,factionId)=>o.factionId!==undefined&&o.factionId!==factionId;
  function recruit(s,cmd){
    const o=isPlain(cmd)?cmd:{};
    if(s.outcome)return fail('game-over');
    const st=settlement(s,o.settlementId);
    if(!st)return fail('unknown-settlement');
    if(notOwner(o,st.factionId))return fail('not-owner');
    if(st.siege!==null)return fail('besieged');
    if(!isRole(o.role))return fail('invalid-role');
    const role=CONFIG.roles[o.role];
    for(const k of STOCK_KEYS)if(has(role.cost,k)&&st.stock[k]<role.cost[k])return fail('insufficient-'+k);
    for(const k of STOCK_KEYS)if(has(role.cost,k))st.stock[k]-=role.cost[k];
    const reg={id:freshId(s,'reg'),role:o.role,men:role.size};
    let a=s.armies.find(x=>x.factionId===st.factionId&&x.regionId===st.regionId&&x.order===null)||null;
    const newArmy=!a;
    if(newArmy){
      a={id:freshId(s,'army'),name:'Esercito di '+st.name,factionId:st.factionId,regionId:st.regionId,regiments:[],
        provisions:0,morale:cfg(s).startMorale,hungryDays:0,order:null};
      s.armies.push(a);
    }
    a.regiments.push(reg); // joining never changes the army's morale
    emit(s,null,'regiment-recruited',{settlementId:st.id,armyId:a.id,regimentId:reg.id,role:reg.role,men:reg.men,
      factionId:st.factionId,newArmy});
    return {ok:true,armyId:a.id,regimentId:reg.id,newArmy};
  }
  function march(s,cmd){
    const o=isPlain(cmd)?cmd:{};
    if(s.outcome)return fail('game-over');
    const a=army(s,o.armyId);
    if(!a)return fail('unknown-army');
    if(notOwner(o,a.factionId))return fail('not-owner');
    if(a.morale<cfg(s).minMoraleToMarch)return fail('exhausted');
    if(!region(s,o.to))return fail('unknown-region');
    if(o.to===a.regionId)return fail('same-region');
    const route=pathfind(s,a.regionId,o.to);
    if(!route)return fail('no-path');
    // Re-ordering along the same first leg keeps the progress already made on it (a siege order has no path: progress 0).
    const progress=a.order&&a.order.type==='march'&&a.order.path[0]===route.path[0]?a.order.progress:0;
    const besieging=a.order!==null&&a.order.type==='siege';
    a.order={type:'march',path:route.path.slice(),progress};
    const days=eta(s,a.id);
    emit(s,null,'march-ordered',{armyId:a.id,path:route.path.slice(),eta:days});
    if(besieging)liftAbandoned(s,null,'withdraw'); // a besieger that marches away leaves its siege (#336)
    return {ok:true,path:route.path.slice(),eta:days};
  }
  // Clears any order; a besieger that halts leaves its siege (#336), which is lifted if it was the last besieger.
  function halt(s,cmd){
    const o=isPlain(cmd)?cmd:{};
    if(s.outcome)return fail('game-over');
    const a=army(s,o.armyId);
    if(!a)return fail('unknown-army');
    if(notOwner(o,a.factionId))return fail('not-owner');
    if(!a.order)return fail('no-order');
    const besieging=a.order.type==='siege';
    a.order=null; // progress on the current leg is lost; the army stays in its accounted region
    emit(s,null,'army-halted',{armyId:a.id,factionId:a.factionId,regionId:a.regionId});
    if(besieging)liftAbandoned(s,null,'withdraw');
    return {ok:true};
  }
  function resupply(s,cmd){
    const o=isPlain(cmd)?cmd:{};
    if(s.outcome)return fail('game-over');
    const a=army(s,o.armyId);
    if(!a)return fail('unknown-army');
    if(notOwner(o,a.factionId))return fail('not-owner');
    const st=settlementIn(s,a.regionId);
    if(!st||st.factionId!==a.factionId)return fail('no-own-settlement');
    if(st.siege!==null)return fail('besieged'); // a besieged granary is closed, at every stage (#336)
    const loaded=Math.min(provisionCapacity(s,a)-a.provisions,st.stock.food);
    if(loaded<=0)return fail('nothing-to-load');
    a.provisions+=loaded;st.stock.food-=loaded;
    emit(s,null,'army-resupplied',{armyId:a.id,settlementId:st.id,loaded});
    return {ok:true,loaded};
  }
  // ---- #336 siege commands (the verbs of the scripted opponent #337 too). Shared guards, in order: game-over,
  // unknown-army, not-owner; then each verb's own. A rejection leaves the state untouched.
  function ownArmy(s,cmd){
    const o=isPlain(cmd)?cmd:{};
    if(s.outcome)return {err:fail('game-over')};
    const a=army(s,o.armyId);
    if(!a)return {err:fail('unknown-army')};
    if(notOwner(o,a.factionId))return {err:fail('not-owner')};
    return {o,a};
  }
  // The settlement an army besieges, or null (not-besieging).
  const besieged=(s,a)=>a.order!==null&&a.order.type==='siege'?settlement(s,a.order.settlementId):null;
  // besiege: INVASO -> SOTTO ASSEDIO. The army's order becomes a siege of the settlement of its region (a march order is
  // replaced, its progress lost). The first besieger opens settlement.siege; a later one joins it at any stage.
  function besiege(s,cmd){
    const {err,a}=ownArmy(s,cmd);
    if(err)return err;
    const st=settlementIn(s,a.regionId);
    if(!st||st.factionId===a.factionId)return fail('no-target');
    if(isContested(s,a.regionId))return fail('contested');
    if(a.order!==null&&a.order.type==='siege')return fail('already-besieging');
    // With 2 factions a hostile siege of st is always one of a's faction (validate checks every siege order).
    const joined=st.siege!==null;
    a.order={type:'siege',settlementId:st.id};
    if(!joined)st.siege={factionId:a.factionId,startedDay:s.day,stage:'blockade',hungryDays:0,garrisonMorale:cfg(s).startMorale,
      assaultOrdered:false,assaultSeed:null};
    emit(s,null,'siege-started',{settlementId:st.id,regionId:st.regionId,factionId:a.factionId,ownerFactionId:st.factionId,armyId:a.id,joined});
    return {ok:true,settlementId:st.id,joined};
  }
  // assault: ordered now, resolved in the sieges phase of the next day by every besieger, at most one per day; after a
  // repulse it may be ordered again at once. No event until it is resolved. The external path (applyBattle) can only
  // apply an assault that a sieges phase has offered and postponed (siege.assaultSeed), so it keeps both rules.
  function assault(s,cmd){
    const {err,a}=ownArmy(s,cmd);
    if(err)return err;
    const st=besieged(s,a);
    if(!st)return fail('not-besieging');
    const g=st.siege;
    if(g.stage!=='blockade')return fail('already-fallen');
    if(isContested(s,st.regionId))return fail('contested');
    if(s.day<g.startedDay+CONFIG.siege.assaultPrepDays)return fail('siege-not-ready');
    if(g.assaultOrdered)return fail('assault-pending');
    g.assaultOrdered=true;
    return {ok:true,resolvesOnDay:s.day+1};
  }
  // withdraw: the army leaves its siege at any stage (on a fallen settlement it means «do not annex»); the siege is
  // lifted when it was the last besieger. Its effects (food eaten, losses, morale) stay.
  function withdraw(s,cmd){
    const {err,a}=ownArmy(s,cmd);
    if(err)return err;
    const st=besieged(s,a);
    if(!st)return fail('not-besieging');
    a.order=null;
    liftAbandoned(s,null,'withdraw');
    return {ok:true,lifted:st.siege===null};
  }
  // conquer: the voluntary choice after a surrender or a successful assault (march.md). 'occupy' annexes the settlement
  // through transfer() with a garrison detached from the commanding army; 'sack' takes loot and leaves the owner.
  function conquer(s,cmd){
    const {err,o,a}=ownArmy(s,cmd);
    if(err)return err;
    const st=besieged(s,a);
    if(!st)return fail('not-besieging');
    if(!CONQUER_MODES.includes(o.mode))return fail('invalid-mode');
    if(st.siege.stage==='blockade')return fail('not-fallen');
    if(isContested(s,st.regionId))return fail('contested');
    const S=CONFIG.siege,out=[];
    if(o.mode==='occupy'){
      if(armyMen(a)<=S.occupyGarrisonMen)return fail('insufficient-men'); // the commanding army always survives
      // Exactly occupyGarrisonMen men, regiments in the army's order: a regiment taken whole keeps its id; the detached
      // part of a split regiment gets a fresh id and the rest keeps the original one.
      const garrison=[],kept=[];let need=S.occupyGarrisonMen,splitId=null;
      for(const r of a.regiments){
        if(need>0&&r.men<=need){garrison.push(r);need-=r.men;continue;}
        if(need>0){splitId=freshId(s,'reg');garrison.push({id:splitId,role:r.role,men:need});r.men-=need;need=0;}
        kept.push(r);
      }
      const from=st.factionId,disbandedMen=garrisonMen(st);
      a.regiments=kept;
      st.garrison=garrison; // the old garrison is disbanded; the stock stays as the siege left it
      for(const b of s.armies)if(b.order!==null&&b.order.type==='siege'&&b.order.settlementId===st.id)b.order=null;
      st.siege=null;
      emit(s,out,'fief-annexed',{settlementId:st.id,regionId:st.regionId,armyId:a.id,from,to:a.factionId,
        garrisonMen:S.occupyGarrisonMen,disbandedMen});
      transfer(s,st.id,a.factionId,'annex',out);
      return {ok:true,mode:'occupy',events:jsonCopy(out)};
    }
    // sack: sackPct of every LOOT_KEYS stock (never population). Food fills the commanding army's provisions first, up
    // to its capacity; the rest reaches at once the nearest settlement of the faction that is not besieged (minimum
    // pathfind cost, ties to the lower s.regions index), each key capped at MAX_STOCK; without one it is lost.
    const loot={};
    for(const k of LOOT_KEYS)loot[k]=Math.floor(st.stock[k]*S.sackPct/100);
    const provisionsLoaded=Math.max(0,Math.min(provisionCapacity(s,a)-a.provisions,loot.food));
    let dest=null,bestCost=0,bestIndex=0;
    for(const x of s.settlements){
      if(x.factionId!==a.factionId||x.siege!==null)continue;
      const route=pathfind(s,st.regionId,x.regionId),index=s.regions.findIndex(r=>r.id===x.regionId);
      if(route&&(dest===null||route.cost<bestCost||(route.cost===bestCost&&index<bestIndex))){dest=x;bestCost=route.cost;bestIndex=index;}
    }
    for(const k of LOOT_KEYS)st.stock[k]-=loot[k];
    a.provisions+=provisionsLoaded;
    if(dest)for(const k of LOOT_KEYS)dest.stock[k]=Math.min(MAX_STOCK,dest.stock[k]+loot[k]-(k==='food'?provisionsLoaded:0));
    for(const b of s.armies)if(b.order!==null&&b.order.type==='siege'&&b.order.settlementId===st.id)b.order=null;
    st.siege=null; // owner and garrison unchanged; the same armies may besiege it again
    emit(s,out,'raid-resolved',{settlementId:st.id,regionId:st.regionId,armyId:a.id,factionId:a.factionId,ownerFactionId:st.factionId,
      loot,provisionsLoaded,toSettlementId:dest?dest.id:null});
    return {ok:true,mode:'sack',events:jsonCopy(out)};
  }
  // Lifts every siege left without besiegers (settlements in s.settlements order): operation-withdrawn, siege = null.
  // Its effects persist (food eaten, losses, morale, a fallen garrison stays the owner's). cause: 'withdraw' (withdraw,
  // march, halt), 'relief' (after a field battle), 'starvation' (besiegers destroyed by hunger), 'assault'.
  function liftAbandoned(s,out,cause){
    for(const st of s.settlements){
      const g=st.siege;
      if(g===null||besiegers(s,st.id).length)continue;
      emit(s,out,'operation-withdrawn',{settlementId:st.id,regionId:st.regionId,factionId:g.factionId,ownerFactionId:st.factionId,
        stage:g.stage,startedDay:g.startedDay,cause});
      st.siege=null;
    }
  }
  // JSON order dispatcher (scripted opponent #337, replays, server).
  function command(s,cmd){
    switch(cmd&&cmd.type){
      case 'recruit':return recruit(s,cmd);
      case 'march':return march(s,cmd);
      case 'halt':return halt(s,cmd);
      case 'resupply':return resupply(s,cmd);
      case 'besiege':return besiege(s,cmd);
      case 'assault':return assault(s,cmd);
      case 'withdraw':return withdraw(s,cmd);
      case 'conquer':return conquer(s,cmd);
      case 'battle-outcome':return applyBattle(s,cmd);
      default:return fail('unknown-command');
    }
  }
  // hooks (optional, plain object): {resolveBattle(input)} where input = battleInput + seed (a copy), or assaultInput +
  // seed for an assault of the sieges phase (#336: input.settlementId is present). The hook returns
  // undefined (built-in automatic resolver), null (battle postponed: no mutation, the region stays contested and is
  // fought again on the next tick) or an outcome, validated with validateBattleOutcome. An invalid outcome rolls the
  // whole advance back ({ok:false, reason:'invalid-outcome'}); a throwing hook rolls it back and rethrows. Hooks are
  // synchronous and must not call commands on s.
  function advance(s,days,hooks){
    const n=days===undefined?1:days;
    if(!Number.isInteger(n)||n<1||n>cfg(s).maxAdvanceDays)return fail('invalid-days');
    let resolver;
    if(hooks!==undefined){
      if(!isPlain(hooks))return fail('invalid-hooks');
      try{resolver=hooks.resolveBattle;}catch(_){return fail('invalid-hooks');}
      if(resolver!==undefined&&typeof resolver!=='function')return fail('invalid-hooks');
    }
    if(s.outcome)return fail('game-over');
    const call=resolver?input=>resolver.call(hooks,input):null;
    const snapshot=call?jsonCopy(s):null;
    const out=[];let done=0;
    try{
      for(;done<n&&!s.outcome;done++){
        if(!tick(s,out,call)){rollback(s,snapshot);return fail('invalid-outcome');}
      }
    }catch(ex){
      if(snapshot)rollback(s,snapshot);
      throw ex;
    }
    return {ok:true,days:done,events:jsonCopy(out)};
  }
  // In-place restore that keeps the identity of s and the key order of STATE_KEYS (references to inner objects go stale).
  function rollback(s,snapshot){
    for(const k of Object.keys(s))delete s[k];
    Object.assign(s,snapshot);
  }

  // ------------------------------------------------------------------ 6. daily tick
  // false = a hook gave an invalid outcome (advance rolls the whole call back).
  function tick(s,out,call){
    const c=cfg(s);
    s.day++;
    supply(s,out,c);
    move(s,out,c);
    if(!battles(s,out,call))return false;
    // #336: blockade, surrender, assault (garrison as defender via resolveBattle); ownership still changes only through
    // transfer(), called by the voluntary conquer command.
    return sieges(s,out,call,c);
  }
  // Own granary first (region whose settlement is the army's faction and is not besieged), then provisions; hunger costs
  // morale and men. Armies are served in id order (code units, not locale), not in s.armies order: who eats first from a
  // shared granary and which regiment takes which hunger draw never depend on the order of the array (#335: battles
  // follow). A besieged granary feeds no army at any stage, the owner's included (#336).
  function supply(s,out,c){
    const destroyed=[];
    const served=s.armies.slice().sort((p,q)=>p.id<q.id?-1:p.id>q.id?1:0);
    for(const a of served){
      const st=settlementIn(s,a.regionId),home=!!st&&st.factionId===a.factionId&&st.siege===null;
      let left=dailyFood(s,a);
      if(home){const t=Math.min(left,st.stock.food);st.stock.food-=t;left-=t;}
      const p=Math.min(left,a.provisions);a.provisions-=p;left-=p;
      if(left===0){
        a.hungryDays=0;
        a.morale=Math.min(100,a.morale+(home?c.restMoraleGain:c.fedMoraleGain));
        continue;
      }
      a.provisions=0;a.hungryDays++;
      if(a.hungryDays===1)emit(s,out,'army-starving',{armyId:a.id,factionId:a.factionId,regionId:a.regionId});
      const before=a.morale;
      a.morale=Math.max(0,a.morale-c.hungerMoraleLoss);
      if(before>0&&a.morale===0)emit(s,out,'army-exhausted',{armyId:a.id});
      for(const r of a.regiments){
        const x=r.men*c.hungerLossPerMille,rest=x%1000;
        let loss=Math.floor(x/1000);
        if(rest>0&&randomInt(s,1000)<rest)loss++; // the RNG is drawn only for a fractional loss
        r.men-=Math.min(r.men,loss);
      }
      a.regiments=a.regiments.filter(r=>r.men>0);
      if(!a.regiments.length){
        destroyed.push(a.id);
        emit(s,out,'army-destroyed',{armyId:a.id,factionId:a.factionId,regionId:a.regionId,cause:'hunger'});
      }
    }
    if(destroyed.length){
      s.armies=s.armies.filter(a=>!destroyed.includes(a.id));
      liftAbandoned(s,out,'starvation'); // a siege whose besiegers all died of hunger is lifted
    }
  }
  // Two passes, so the outcome never depends on the order of s.armies. Pass 1 adds each marching army's daily points
  // and counts the legs it completes today; an army that completes none is a holder: it stays in regionId for the whole
  // phase (an army on a leg is still accounted there: it eats, counts and is seen there). Pass 2 applies the entries.
  // Contact is checked only against hostile holders: armies that move on the same day never stop each other (crossing
  // on a road they do not meet); if they end the phase in the same region, that region is contested all the same.
  function move(s,out,c){
    const present=new Set(s.armies.map(a=>a.regionId+'|'+a.factionId)),alerted=new Set(),entering=new Map();
    for(const a of s.armies){
      // Exhausted armies keep their order but do not advance; besiegers (siege order) hold their region.
      if(!a.order||a.order.type!=='march'||a.morale<c.minMoraleToMarch)continue;
      const path=a.order.path;
      let progress=a.order.progress+armySpeedPoints(s,a),from=a.regionId,legs=0;
      while(legs<path.length){
        const cost=legCost(s,from,path[legs]);
        if(progress<cost)break;
        progress-=cost;from=path[legs++];
      }
      if(legs)entering.set(a.id,{legs,progress});
      else a.order.progress=progress;
    }
    const hostileHolder=(regionId,factionId)=>s.armies.some(b=>!entering.has(b.id)&&b.regionId===regionId&&b.factionId!==factionId);
    for(const a of s.armies){
      const plan=entering.get(a.id);
      if(!plan)continue;
      for(let i=0;i<plan.legs;i++){
        a.regionId=a.order.path.shift();
        // One alert per distinct invasion: staying, reinforcing or re-entering the same day does not renew it.
        const st=settlementIn(s,a.regionId),key=a.regionId+'|'+a.factionId;
        if(st&&st.factionId!==a.factionId&&!present.has(key)&&!alerted.has(key)){
          alerted.add(key);
          emit(s,out,'region-invaded',{regionId:a.regionId,settlementId:st.id,ownerFactionId:st.factionId,
            invaderFactionId:a.factionId,armyId:a.id});
        }
        // Contact: stop on entering a region held by a hostile army; the battles phase resolves it the same day.
        if(hostileHolder(a.regionId,a.factionId)){a.order=null;break;}
        if(!a.order.path.length){
          a.order=null; // leftover progress is lost on arrival
          emit(s,out,'movement-arrived',{armyId:a.id,factionId:a.factionId,regionId:a.regionId});
          break;
        }
      }
      if(a.order)a.order.progress=plan.progress;
    }
    // One encounter per region contested after the movement and entered today, listing every army present.
    for(const k of contested(s)){
      const here=armiesIn(s,k.regionId);
      if(here.some(b=>entering.has(b.id)))emit(s,out,'encounter',{regionId:k.regionId,armyIds:here.map(b=>b.id)});
    }
  }

  // ------------------------------------------------------------------ 6b. battles (#335)
  // Battle input: battleInput(s, regionId) + seed, i.e. {regionId?, terrain, neutral?, seed, attacker, defender} with
  // side = {factionId, armies:[{armyId, morale, regiments:[{id, role, combatKind, men}]}]}; neutral is a boolean, absent
  // = false (the defender holds the region). Two optional top-level keys come from #336 assaults (assaultInput):
  // fortificationPct (integer 100..MAX_FORTIFICATION_PCT, the walls, multiplied into the defender's score; absent = 100)
  // and settlementId (the defender is then exactly one force whose armyId is the settlement id: the garrison); neither
  // is allowed with neutral:true. Other top-level keys are ignored.
  // Outcome (exactly these keys, JSON only): {winner:'attacker'|'defender'|null, lossesByRegiment:{[regimentId]: men lost},
  // finalMorale:{[armyId]: absolute morale 0..100}, retreat:'attacker'|'defender'|null (the side that leaves; the
  // engine picks the region)}. A draw (winner null, retreat null) can only come from an external source.
  const SIDES=Object.freeze(['attacker','defender']);
  const OUTCOME_KEYS=Object.freeze(['winner','lossesByRegiment','finalMorale','retreat']);
  // Error list 'path: reason' ([] = valid). Never throws; accepts objects of another realm.
  function validateBattleInput(input){
    const e=[];
    try{
      if(!isPlain(input))return ['input: must be a plain object'];
      if(typeof input.terrain!=='string'||!has(CONFIG.terrain,input.terrain))e.push('terrain: unknown '+show(input.terrain));
      if(has(input,'neutral')&&input.neutral!==true&&input.neutral!==false)e.push('neutral: true or false');
      if(!isU32(input.seed))e.push('seed: integer 0..4294967295');
      const neutral=input.neutral===true;
      if(has(input,'fortificationPct')){
        const f=input.fortificationPct;
        if(!isInt(f)||f<100||f>MAX_FORTIFICATION_PCT)e.push('fortificationPct: integer 100..'+MAX_FORTIFICATION_PCT);
        else if(neutral)e.push('fortificationPct: not allowed on neutral ground');
      }
      if(has(input,'settlementId')){
        const d=input.defender,id=input.settlementId;
        if(!isId(id))e.push('settlementId: invalid');
        else if(neutral)e.push('settlementId: not allowed on neutral ground');
        else if(!isPlain(d)||!Array.isArray(d.armies)||d.armies.length!==1||!isPlain(d.armies[0])||d.armies[0].armyId!==id)
          e.push('settlementId: the defender must be the single force '+id);
      }
      const ids=new Set(),fids=[];
      for(const k of SIDES){
        const side=input[k];
        if(!exactKeys(side,['factionId','armies'],k,e))continue;
        if(!isId(side.factionId))e.push(k+'.factionId: invalid');
        else fids.push(side.factionId);
        const list=side.armies;
        if(!Array.isArray(list)||!list.length){e.push(k+'.armies: must be a non-empty array');continue;}
        for(let i=0;i<list.length;i++){
          const f=list[i],p=k+'.armies['+i+']';
          if(!exactKeys(f,['armyId','morale','regiments'],p,e))continue;
          if(!isId(f.armyId))e.push(p+'.armyId: invalid');
          else if(ids.has(f.armyId))e.push(p+'.armyId: duplicate '+f.armyId);
          else ids.add(f.armyId);
          if(!isInt(f.morale)||f.morale<0||f.morale>100)e.push(p+'.morale: integer 0..100');
          const regs=f.regiments;
          if(!Array.isArray(regs)||!regs.length){e.push(p+'.regiments: must be a non-empty array');continue;}
          for(let j=0;j<regs.length;j++){
            const g=regs[j],q=p+'.regiments['+j+']';
            if(!exactKeys(g,['id','role','combatKind','men'],q,e))continue;
            if(!isId(g.id))e.push(q+'.id: invalid');
            else if(ids.has(g.id))e.push(q+'.id: duplicate '+g.id);
            else ids.add(g.id);
            if(!isRole(g.role))e.push(q+'.role: unknown '+show(g.role));
            else if(g.combatKind!==CONFIG.roles[g.role].combatKind)e.push(q+'.combatKind: must be '+CONFIG.roles[g.role].combatKind);
            if(!isMen(g.men))e.push(q+'.men: integer 1..'+MAX_MEN);
          }
        }
      }
      if(fids.length===2&&fids[0]===fids[1])e.push('defender.factionId: must differ from the attacker');
    }catch(ex){e.push('input: unreadable ('+(ex&&ex.message)+')');}
    return e;
  }
  // Own enumerable keys of m must be exactly keys; every value an integer in range(key).
  function checkMap(m,path,keys,range,e){
    if(!isPlain(m)){e.push(path+': must be a plain object');return;}
    const own=new Set(Object.keys(m)),want=new Set(keys);
    for(const k of own)if(!want.has(k))e.push(path+': unexpected key '+show(k));
    for(const k of keys){
      if(!own.has(k)){e.push(path+': missing '+k);continue;}
      const v=m[k],[lo,hi]=range(k);
      if(!isInt(v)||v<lo||v>hi)e.push(path+'.'+k+': integer '+lo+'..'+hi);
    }
  }
  // The single format contract of an outcome (hooks, applyBattle, shared suite, CAMPAL #338). Input errors come first,
  // prefixed 'input-'. Never throws.
  function validateBattleOutcome(input,outcome){
    const e=validateBattleInput(input).map(x=>'input-'+x);
    if(e.length)return e;
    try{
      if(!isPlain(outcome))return ['outcome: must be a plain object'];
      const own=Object.keys(outcome);
      if(own.length!==OUTCOME_KEYS.length||!OUTCOME_KEYS.every(k=>own.includes(k)))return ['outcome: keys must be exactly '+OUTCOME_KEYS.join(',')];
      const w=outcome.winner,r=outcome.retreat;
      if(w!==null&&!SIDES.includes(w))e.push('outcome.winner: attacker, defender or null');
      if(r!==null&&!SIDES.includes(r))e.push('outcome.retreat: attacker, defender or null');
      else if(r!==null&&w===null)e.push('outcome.retreat: must be null without a winner');
      else if(r!==null&&r===w)e.push('outcome.retreat: only the beaten side retreats');
      const men=new Map(),armyIds=[];
      for(const k of SIDES)for(const f of input[k].armies){armyIds.push(f.armyId);for(const g of f.regiments)men.set(g.id,g.men);}
      checkMap(outcome.lossesByRegiment,'outcome.lossesByRegiment',[...men.keys()],id=>[0,men.get(id)],e);
      checkMap(outcome.finalMorale,'outcome.finalMorale',armyIds,()=>[0,100],e);
    }catch(ex){e.push('outcome: unreadable ('+(ex&&ex.message)+')');}
    return e;
  }
  // Strength of one side: sum over its armies of floor(raw * morale factor / 100), raw = sum men * power * terrainPct.
  function sideStrength(side,terrain,b){
    let total=0;
    for(const f of side.armies){
      let raw=0;
      for(const g of f.regiments)raw+=g.men*b.power[g.role]*b.terrainPct[g.combatKind][terrain];
      total+=Math.floor(raw*(b.moraleFloorPct+Math.floor((100-b.moraleFloorPct)*f.morale/100))/100);
    }
    return total;
  }
  // Built-in automatic resolver: deterministic, integers only, never a draw, independent of the order of armies and
  // regiments. Uses only input.seed: two draws on a local stream (attacker first), plus a third one only for a tie on
  // neutral ground. On neutral ground there is no defender bonus and the side with the lower factionId (code-unit order)
  // draws first, so swapping the labels gives the same result for each faction with every seed. The walls of an assault
  // (fortificationPct, #336) multiply the defender's score after defenderPct and before luck; absent = 100, an exact
  // identity, so every field battle is unchanged. Pure: never mutates the input (deep-frozen inputs welcome) and returns
  // null for an invalid input.
  function resolveBattle(input){
    let x;
    try{
      if(!isPlain(input))return null;
      const src={terrain:input.terrain,seed:input.seed,attacker:input.attacker,defender:input.defender};
      if(has(input,'neutral'))src.neutral=input.neutral;
      if(has(input,'fortificationPct'))src.fortificationPct=input.fortificationPct;
      if(has(input,'settlementId'))src.settlementId=input.settlementId;
      x=cloneData(src,0);
    }catch(_){return null;}
    if(validateBattleInput(x).length)return null;
    const b=CONFIG.battle,t=x.terrain,neutral=x.neutral===true,probe={rng:{state:x.seed}};
    const fort=has(x,'fortificationPct')?x.fortificationPct:100;
    const luck=()=>100-b.luckPct+randomInt(probe,2*b.luckPct+1);
    const first=neutral&&x.defender.factionId<x.attacker.factionId?'defender':'attacker',second=first==='attacker'?'defender':'attacker';
    const l={};l[first]=luck();l[second]=luck();
    const A=Math.max(1,Math.floor(sideStrength(x.attacker,t,b)*l.attacker/100));
    const D=Math.max(1,Math.floor(Math.floor(Math.floor(sideStrength(x.defender,t,b)*(neutral?100:b.defenderPct[t])/100)*fort/100)*l.defender/100));
    // A tie holds for the defender of the region; on neutral ground a third draw decides (0 = the side that drew first).
    const winner=A>D?'attacker':A<D?'defender':neutral?(randomInt(probe,2)===0?first:second):'defender';
    const loser=winner==='attacker'?'defender':'attacker';
    const W=winner==='attacker'?A:D,L=winner==='attacker'?D:A;
    const winnerPct=Math.floor(b.winnerLossPct*2*L/(W+L));
    const loserPct=b.loserLossMinPct+Math.floor((b.loserLossMaxPct-b.loserLossMinPct)*(W-L)/(W+L));
    const clamp=v=>v<0?0:v>100?100:v;
    const losses=[],morale=[];
    for(const k of SIDES){
      const won=k===winner,pct=won?winnerPct:loserPct;
      for(const f of x[k].armies){
        morale.push([f.armyId,won?clamp(f.morale+b.winMoraleGain-Math.floor(winnerPct*b.moralePerLossPct/100))
          :clamp(f.morale-b.lossMoraleBase-Math.floor(loserPct*b.moralePerLossPct/100))]);
        // Round half up, no RNG; a winner loses at most ~18% (+ half a man), so every winning regiment survives.
        for(const g of f.regiments)losses.push([g.id,Math.min(g.men,Math.floor((g.men*pct*b.exposurePct[g.role]+5000)/10000))]);
      }
    }
    return {winner,lossesByRegiment:Object.fromEntries(losses),finalMorale:Object.fromEntries(morale),retreat:loser};
  }
  // Region a beaten faction falls back to from regionId: an adjacent region whose settlement belongs to factionId and
  // that hosts no army of another faction (a region without a settlement is never friendly); the cheapest leg wins,
  // ties to the lower index in s.regions (the pathfind rule). null if there is none.
  function retreatDestination(s,regionId,factionId){
    let best=null,bestCost=0,bestIndex=0;
    for(const nb of neighbors(s,regionId)){
      const st=settlementIn(s,nb.regionId);
      if(!st||st.factionId!==factionId)continue;
      if(s.armies.some(a=>a.regionId===nb.regionId&&a.factionId!==factionId))continue;
      const index=s.regions.findIndex(r=>r.id===nb.regionId);
      if(best===null||nb.cost<bestCost||(nb.cost===bestCost&&index<bestIndex)){best=nb.regionId;bestCost=nb.cost;bestIndex=index;}
    }
    return best;
  }
  // The single writer of a battle outcome (auto, hook, external). input and outcome are already validated.
  function applyOutcome(s,out,input,outcome,source){
    const lost=outcome.lossesByRegiment,total={attacker:[0,0],defender:[0,0]},survivors=new Set();
    for(const k of SIDES)for(const f of input[k].armies){
      let left=0;
      for(const g of f.regiments){total[k][0]+=g.men;total[k][1]+=lost[g.id];left+=g.men-lost[g.id];}
      if(left>0)survivors.add(f.armyId);
    }
    const side=outcome.retreat;
    const dest=side?retreatDestination(s,input.regionId,input[side].factionId):null;
    const leaving=side?input[side].armies.some(f=>survivors.has(f.armyId)&&army(s,f.armyId)):false;
    emit(s,out,'battle-resolved',{regionId:input.regionId,terrain:input.terrain,seed:input.seed,source,
      winner:outcome.winner,retreat:side,retreatTo:leaving?dest:null,
      attackerFactionId:input.attacker.factionId,defenderFactionId:input.defender.factionId,
      armyIds:input.attacker.armies.concat(input.defender.armies).map(f=>f.armyId),
      attackerMen:total.attacker[0],defenderMen:total.defender[0],attackerLosses:total.attacker[1],defenderLosses:total.defender[1]});
    applyCasualties(s,out,input,outcome);
    if(side)applyRetreat(s,out,input[side],dest);
    // #336 relief: besiegers destroyed or in retreat (order cleared) no longer besiege; a siege left without them is lifted.
    liftAbandoned(s,out,'relief');
  }
  // Losses and morale on every army of the input, in s.armies order; an army left without regiments is destroyed
  // (cause 'battle'), whatever its side. Forces that are not armies (a #336 garrison) are left to their caller.
  function applyCasualties(s,out,input,outcome){
    const ids=new Set(),lost=outcome.lossesByRegiment,destroyed=[];
    for(const k of SIDES)for(const f of input[k].armies)ids.add(f.armyId);
    for(const a of s.armies){
      if(!ids.has(a.id))continue;
      for(const g of a.regiments)if(has(lost,g.id))g.men-=lost[g.id];
      a.regiments=a.regiments.filter(g=>g.men>0);
      a.morale=outcome.finalMorale[a.id];
      if(!a.regiments.length){
        destroyed.push(a.id);
        emit(s,out,'army-destroyed',{armyId:a.id,factionId:a.factionId,regionId:a.regionId,cause:'battle'});
      }
    }
    if(destroyed.length)s.armies=s.armies.filter(a=>!destroyed.includes(a.id));
  }
  // Every surviving army of the beaten side moves at once to dest (order and leg progress lost; no movement points,
  // no minimum morale, no alert: the region is friendly and free of enemies), or is destroyed (cause 'no-retreat').
  function applyRetreat(s,out,side,dest){
    const ids=new Set(side.armies.map(f=>f.armyId)),destroyed=[];
    for(const a of s.armies){
      if(!ids.has(a.id))continue;
      if(dest){
        const from=a.regionId;
        a.regionId=dest;a.order=null;
        emit(s,out,'army-retreated',{armyId:a.id,factionId:a.factionId,from,to:dest});
      }else{
        destroyed.push(a.id);
        emit(s,out,'army-destroyed',{armyId:a.id,factionId:a.factionId,regionId:a.regionId,cause:'no-retreat'});
      }
    }
    if(destroyed.length)s.armies=s.armies.filter(a=>!destroyed.includes(a.id));
  }
  const cloneOutcome=v=>{try{return cloneData(v,0);}catch(_){return undefined;}};
  // Battles phase, after the movement: one battle per region contested now (list taken once, in s.regions order). A seed
  // is always drawn, even when the battle is postponed or resolved by a hook, so the rng stream never depends on who
  // resolves. A retreat only enters an own region free of enemies, which is not contested: the list stays valid.
  // Returns false when a hook gives an invalid outcome.
  function battles(s,out,call){
    for(const k of contested(s)){
      const input=battleInput(s,k.regionId);
      if(!input)continue;
      input.seed=randomSeed(s);
      let outcome=null,source='auto';
      if(call){
        const given=call(jsonCopy(input));
        if(given===null)continue;
        if(given!==undefined){
          outcome=cloneOutcome(given);
          if(validateBattleOutcome(input,outcome).length)return false;
          source='hook';
        }
      }
      applyOutcome(s,out,input,outcome||resolveBattle(input),source);
    }
    return true;
  }

  // ------------------------------------------------------------------ 6c. sieges (#336)
  // Sieges phase, after the battles: each settlement whose siege is at stage 'blockade', in s.settlements order. A
  // contested region (a postponed field battle, an external draw) suspends its siege for the day: no ration, no hunger,
  // no surrender, no assault, no seed. Otherwise: an empty garrison surrenders ('undefended'); then the day's ration
  // (siegeNeed) from the settlement's own stock.food (enough: eaten, hungryDays = 0; short: the food left is eaten,
  // hungryDays + 1 and the garrison morale loses hungerMoraleLoss; no attrition, no RNG); hungryDays >= surrenderHungerDays
  // surrenders ('hunger', a pending assault is cancelled); otherwise an ordered assault is fought: seed = randomSeed(s),
  // always drawn, and the same three-state hook as the battles phase. A postponed assault (hook null) keeps its order and
  // records the offer in siege.assaultSeed: the only assault applyBattle accepts, until it is applied (any source),
  // replaced by the next offer or cancelled by a surrender. Returns false when a hook gives an invalid outcome.
  function sieges(s,out,call,c){
    for(const st of s.settlements){
      const g=st.siege;
      if(g===null||g.stage!=='blockade'||isContested(s,st.regionId))continue;
      if(!st.garrison.length){surrender(s,out,st,'undefended');continue;}
      const need=siegeNeed(st);
      if(st.stock.food>=need){st.stock.food-=need;g.hungryDays=0;}
      else{st.stock.food=0;g.hungryDays++;g.garrisonMorale=Math.max(0,g.garrisonMorale-c.hungerMoraleLoss);}
      if(g.hungryDays>=c.surrenderHungerDays){surrender(s,out,st,'hunger');continue;}
      if(!g.assaultOrdered)continue;
      const input=assaultInput(s,st.id);
      if(!input)continue; // unreachable: stage, garrison, besiegers and an uncontested region are already checked
      input.seed=randomSeed(s);
      let outcome=null,source='auto';
      if(call){
        const given=call(jsonCopy(input));
        // postponed: the order stays and is fought again the next day, with a new seed; this offer is the one the
        // external path may apply (an older pending offer is replaced)
        if(given===null){g.assaultSeed=input.seed;continue;}
        if(given!==undefined){
          outcome=cloneOutcome(given);
          if(validateBattleOutcome(input,outcome).length)return false;
          source='hook';
        }
      }
      applyAssault(s,out,st,input,outcome||resolveBattle(input),source);
    }
    return true;
  }
  // The owner does not change and the garrison stays in place, disarmed while the settlement is fallen.
  function surrender(s,out,st,cause){
    const g=st.siege;
    g.stage='surrendered';g.assaultOrdered=false;g.assaultSeed=null;
    emit(s,out,'settlement-surrendered',{settlementId:st.id,regionId:st.regionId,factionId:g.factionId,ownerFactionId:st.factionId,
      cause,hungryDays:g.hungryDays});
  }
  // The single writer of an assault outcome (auto, hook, external); input = assaultInput + seed and outcome are already
  // validated. Losses and morale of the besiegers go through applyCasualties (an annihilated besieger is destroyed, cause
  // 'battle'); the garrison loses its men and its morale becomes finalMorale. outcome.retreat is IGNORED (an exception
  // to #335): the assailants fall back to their lines and the garrison stays inside the walls. A winning attacker storms
  // the settlement; a defender win or an external draw repulses the assault and the blockade goes on. Never changes the
  // owner: the conquest is the later conquer command.
  function applyAssault(s,out,st,input,outcome,source){
    const lost=outcome.lossesByRegiment,g=st.siege;
    let attackerMen=0,attackerLosses=0,garrisonMen=0,garrisonLosses=0;
    for(const f of input.attacker.armies)for(const r of f.regiments){attackerMen+=r.men;attackerLosses+=lost[r.id];}
    for(const r of input.defender.armies[0].regiments){garrisonMen+=r.men;garrisonLosses+=lost[r.id];}
    const stormed=outcome.winner==='attacker';
    emit(s,out,'assault-resolved',{settlementId:st.id,regionId:st.regionId,terrain:input.terrain,seed:input.seed,source,
      result:stormed?'stormed':'repulsed',winner:outcome.winner,fortificationPct:input.fortificationPct,
      factionId:input.attacker.factionId,ownerFactionId:input.defender.factionId,armyIds:input.attacker.armies.map(f=>f.armyId),
      attackerMen,garrisonMen,attackerLosses,garrisonLosses});
    applyCasualties(s,out,input,outcome); // skips the garrison force: no army has the settlement's id
    for(const r of st.garrison)if(has(lost,r.id))r.men-=lost[r.id];
    st.garrison=st.garrison.filter(r=>r.men>0);
    g.garrisonMorale=outcome.finalMorale[st.id];
    g.assaultOrdered=false;g.assaultSeed=null;
    if(stormed)g.stage='stormed';
    liftAbandoned(s,out,'assault');
  }
  // Canonical text of the forces of a battle input (terrain, neutral, sides; regionId and seed excluded): independent of
  // key order and of the order of armies and regiments, which the resolver contract makes irrelevant. With the #336 keys
  // fortificationPct or settlementId it ends with [fortificationPct|null, settlementId|null] (only then: the key of a
  // field battle is the #335 one). null when the forces are not well formed. Never throws.
  function forcesKey(input){
    try{
      if(!isPlain(input))return null;
      const src={terrain:input.terrain,seed:0,attacker:input.attacker,defender:input.defender};
      if(has(input,'neutral'))src.neutral=input.neutral;
      const walls=has(input,'fortificationPct'),place=has(input,'settlementId');
      if(walls)src.fortificationPct=input.fortificationPct;
      if(place)src.settlementId=input.settlementId;
      const x=cloneData(src,0);
      if(validateBattleInput(x).length)return null;
      const byId=(p,q)=>p[0]<q[0]?-1:p[0]>q[0]?1:0;
      const side=k=>[x[k].factionId,x[k].armies.map(f=>[f.armyId,f.morale,f.regiments.map(g=>[g.id,g.role,g.men]).sort(byId)]).sort(byId)];
      const key=[x.terrain,x.neutral===true,side('attacker'),side('defender')];
      if(walls||place)key.push([walls?x.fortificationPct:null,place?x.settlementId:null]);
      return JSON.stringify(key);
    }catch(_){return null;}
  }
  // Externally computed outcome (e.g. a CAMPAL battle played by the player, asynchronous): {input, outcome} where input
  // is the one the engine gave (seed included). Rejections in order: game-over; not-owner when the command carries a
  // factionId (a battle outcome belongs to the host, i.e. the view or the CAMPAL adapter, never to an order source that
  // speaks for a faction, such as the scripted opponent #337); unknown-region; no-battle; stale-battle (the forces are
  // no longer those of battleInput(s, regionId); key order and the order of armies and regiments do not count);
  // invalid-outcome. Validates everything, then applies through applyOutcome (source 'external'); the engine keeps
  // using its own copy of the input, never the caller's. The seed of a field battle is the one the caller declares,
  // recorded as such in the event: the engine keeps no record of the seeds it drew for postponed field battles.
  // Assault path (#336): an input with an own settlementId key is an assault. After unknown-region come unknown-settlement
  // (missing, or not in input.regionId) and no-battle (no pending offer: siege.assaultSeed is null, i.e. no sieges phase
  // has offered and postponed an ordered assault since the last one was applied, or assaultInput(s, settlementId) is
  // null); stale-battle also compares the walls, the settlementId and the garrison (morale included), and the seed, which
  // must be the offered one (siege.assaultSeed: verified, unlike a field battle's). So the external path keeps the rules of
  // the assault command: resolved in a sieges phase after the order, after that day's ration, at most one per offer. It is
  // then applied by applyAssault (source 'external'), the writer of the automatic path.
  function applyBattle(s,cmd){
    if(s.outcome)return fail('game-over');
    let factionId,input,raw,regionId,isAssault=false,settlementId;
    try{factionId=isPlain(cmd)?cmd.factionId:undefined;}catch(_){factionId=null;}
    if(factionId!==undefined)return fail('not-owner');
    try{
      const o=isPlain(cmd)?cmd:{};
      input=o.input;raw=o.outcome;
      if(isPlain(input)){
        regionId=input.regionId;
        isAssault=has(input,'settlementId');
        if(isAssault)settlementId=input.settlementId;
      }
    }catch(_){regionId=undefined;isAssault=false;}
    if(typeof regionId!=='string'||!region(s,regionId))return fail('unknown-region');
    let st=null,current;
    if(isAssault){
      st=typeof settlementId==='string'?settlement(s,settlementId):null;
      if(!st||st.regionId!==regionId)return fail('unknown-settlement');
      current=st.siege!==null&&st.siege.assaultSeed!==null?assaultInput(s,st.id):null;
    }else current=battleInput(s,regionId);
    if(!current)return fail('no-battle');
    let seed;
    try{seed=input.seed;}catch(_){seed=undefined;}
    if(forcesKey(input)!==forcesKey(current))return fail('stale-battle');
    if(st&&seed!==st.siege.assaultSeed)return fail('stale-battle'); // not the pending offer (an older one, or no seed)
    current.seed=seed;
    const outcome=cloneOutcome(raw);
    if(validateBattleOutcome(current,outcome).length)return fail('invalid-outcome');
    const out=[];
    if(st)applyAssault(s,out,st,current,outcome,'external');
    else applyOutcome(s,out,current,outcome,'external');
    return {ok:true,events:jsonCopy(out)};
  }

  // ------------------------------------------------------------------ 7. ownership seam
  // The only owner mutator. Not in the dispatcher: the voluntary conquer command (#336, mode 'occupy') calls transfer()
  // with cause 'annex' after it has set the garrison and cleared the siege.
  function transfer(s,settlementId,toFactionId,cause,out){
    const st=settlement(s,settlementId),from=st.factionId;
    st.factionId=toFactionId; // garrison and stock unchanged here (conquer sets them)
    emit(s,out,'settlement-transferred',{settlementId:st.id,regionId:st.regionId,from,to:toFactionId,cause});
    const owners=s.factions.filter(f=>s.settlements.some(x=>x.factionId===f.id));
    if(owners.length===1){
      const w=owners[0].id;
      s.outcome={winnerFactionId:w,day:s.day};
      emit(s,out,'campaign-ended',{winnerFactionId:w,loserFactionIds:s.factions.filter(f=>f.id!==w).map(f=>f.id)});
    }
  }
  function transferSettlement(s,settlementId,toFactionId,cause){
    if(s.outcome)return fail('game-over');
    const st=settlement(s,settlementId);
    if(!st)return fail('unknown-settlement');
    if(!faction(s,toFactionId))return fail('unknown-faction');
    if(st.factionId===toFactionId)return fail('same-owner');
    // A besieged settlement changes owner only through conquer (and a siege by its own owner cannot exist).
    if(st.siege!==null)return fail('besieged');
    const out=[];
    transfer(s,st.id,toFactionId,isName(cause)?cause:'test',out);
    return {ok:true,events:jsonCopy(out)};
  }

  // ------------------------------------------------------------------ 8. validate / serialize / restore
  function walkJson(v,path,e,depth){
    if(e.length>=50)return;
    if(depth>32){e.push(path+': nested too deeply');return;}
    if(v===null||typeof v==='string'||typeof v==='boolean')return;
    if(typeof v==='number'){if(!isInt(v))e.push(path+': not a safe integer ('+(Object.is(v,-0)?'-0':String(v))+')');return;}
    if(Array.isArray(v)){for(let i=0;i<v.length;i++)walkJson(v[i],path+'['+i+']',e,depth+1);return;}
    if(isPlain(v)){for(const k of Object.keys(v))walkJson(v[k],path+'.'+k,e,depth+1);return;}
    e.push(path+': unsupported '+typeof v);
  }
  function exactKeys(o,keys,path,e){
    if(!isPlain(o)){e.push(path+': must be an object');return false;}
    const own=Object.keys(o),ok=own.length===keys.length&&keys.every(k=>has(o,k));
    if(!ok)e.push(path+': keys must be exactly '+keys.join(','));
    return ok;
  }
  function validRegiments(list,path,ids,e){
    if(!Array.isArray(list)){e.push(path+': must be an array');return;}
    list.forEach((r,i)=>{
      const p=path+'['+i+']';
      if(!exactKeys(r,['id','role','men'],p,e))return;
      if(!isId(r.id))e.push(p+'.id: invalid');
      else if(ids.has(r.id))e.push(p+'.id: duplicate '+r.id);
      else ids.add(r.id);
      if(!isRole(r.role))e.push(p+'.role: unknown '+show(r.role));
      if(!isMen(r.men))e.push(p+'.men: integer 1..'+MAX_MEN);
    });
  }
  // Error list 'path: reason' ([] = valid). Never throws.
  function validate(s){
    const e=[];
    try{
      if(!isPlain(s))return ['state: must be a plain object'];
      walkJson(s,'state',e,0);
      if(e.length)return e;
      if(!exactKeys(s,STATE_KEYS,'state',e))return e;
      if(s.schema!==SCHEMA)e.push('state.schema: expected '+SCHEMA);
      if(s.version!==VERSION)e.push('state.version: expected '+VERSION);
      if(e.length)return e;
      if(!isId(s.scenarioId))e.push('state.scenarioId: invalid');
      if(!isInt(s.day)||s.day<1)e.push('state.day: integer >= 1');
      if(!exactKeys(s.rng,['seed','state'],'state.rng',e)||!isU32(s.rng.seed)||!isU32(s.rng.state))e.push('state.rng: seed and state must be uint32');
      if(!isInt(s.nextId)||s.nextId<1)e.push('state.nextId: integer >= 1');
      if(!isInt(s.nextEventSeq)||s.nextEventSeq<1)e.push('state.nextEventSeq: integer >= 1');
      let configOk=isPlain(s.config);
      if(!configOk)e.push('state.config: must be an object');
      else for(const k of Object.keys(s.config)){
        const p=configProblem(k,s.config[k]);
        if(p){configOk=false;e.push('state.config.'+k+': '+(p==='key'?'not overridable':'invalid value'));}
      }
      const c=configOk?cfg(s):CONFIG;
      for(const k of ['factions','regions','roads','settlements','armies','events'])if(!Array.isArray(s[k]))e.push('state.'+k+': must be an array');
      if(e.length)return e;
      // factions
      const fids=new Set();
      if(s.factions.length!==2)e.push('state.factions: exactly 2 factions');
      s.factions.forEach((f,i)=>{
        const p='state.factions['+i+']';
        if(!exactKeys(f,['id','name','livery'],p,e))return;
        if(!isId(f.id)||fids.has(f.id))e.push(p+'.id: invalid or duplicate');
        fids.add(f.id);
        if(typeof f.name!=='string')e.push(p+'.name: must be a string');
        if(!exactKeys(f.livery,['main','alt'],p+'.livery',e)||!COLOR_RE.test(f.livery.main)||!COLOR_RE.test(f.livery.alt))e.push(p+'.livery: #rrggbb colors');
      });
      if(!fids.has(s.playerFactionId))e.push('state.playerFactionId: unknown faction');
      // regions and roads
      const rids=new Set();
      s.regions.forEach((r,i)=>{
        const p='state.regions['+i+']';
        if(!exactKeys(r,['id','name','terrain','x','y'],p,e))return;
        if(!isId(r.id)||rids.has(r.id))e.push(p+'.id: invalid or duplicate');
        rids.add(r.id);
        if(typeof r.name!=='string')e.push(p+'.name: must be a string');
        if(typeof r.terrain!=='string'||!has(CONFIG.terrain,r.terrain))e.push(p+'.terrain: unknown '+show(r.terrain));
        if(!isInt(r.x)||!isInt(r.y))e.push(p+': x,y must be integers');
      });
      const pairs=new Set(),adj=new Map([...rids].map(id=>[id,[]]));
      s.roads.forEach((r,i)=>{
        const p='state.roads['+i+']';
        if(!exactKeys(r,['a','b','leagues'],p,e))return;
        if(!rids.has(r.a)||!rids.has(r.b)||r.a===r.b){e.push(p+': endpoints must be two existing regions');return;}
        const key=r.a<r.b?r.a+'|'+r.b:r.b+'|'+r.a;
        if(pairs.has(key))e.push(p+': duplicate road '+key);
        pairs.add(key);
        if(!isInt(r.leagues)||r.leagues<1||r.leagues>MAX_LEAGUES)e.push(p+'.leagues: integer 1..'+MAX_LEAGUES);
        adj.get(r.a).push(r.b);adj.get(r.b).push(r.a);
      });
      if(rids.size){
        const first=[...rids][0],seen=new Set([first]),queue=[first];
        for(let i=0;i<queue.length;i++)for(const n of adj.get(queue[i]))if(!seen.has(n)){seen.add(n);queue.push(n);}
        if(seen.size!==rids.size)e.push('state.roads: region graph is disconnected');
      }
      if(e.length)return e; // the checks below rely on a sound map
      // settlements (ids share one namespace with armies and regiments)
      const ids=new Set(),taken=new Set();
      s.settlements.forEach((st,i)=>{
        const p='state.settlements['+i+']';
        if(!exactKeys(st,SETTLEMENT_KEYS,p,e))return;
        if(!isId(st.id)||ids.has(st.id))e.push(p+'.id: invalid or duplicate');
        ids.add(st.id);
        if(typeof st.name!=='string')e.push(p+'.name: must be a string');
        if(!rids.has(st.regionId))e.push(p+'.regionId: unknown');
        else if(taken.has(st.regionId))e.push(p+'.regionId: region already has a settlement');
        taken.add(st.regionId);
        if(!fids.has(st.factionId))e.push(p+'.factionId: unknown');
        if(typeof st.capital!=='boolean')e.push(p+'.capital: must be boolean');
        if(exactKeys(st.stock,STOCK_KEYS,p+'.stock',e))for(const k of STOCK_KEYS)if(!isStock(st.stock[k]))e.push(p+'.stock.'+k+': integer 0..'+MAX_STOCK);
        validRegiments(st.garrison,p+'.garrison',ids,e);
        // #336 siege. Not enforced: hungryDays < surrenderHungerDays (a retuned threshold must not invalidate saves).
        const g=st.siege,q=p+'.siege';
        if(g!==null&&exactKeys(g,SIEGE_KEYS,q,e)){
          if(!fids.has(g.factionId)||g.factionId===st.factionId)e.push(q+'.factionId: a known faction other than the owner');
          const started=isInt(g.startedDay)&&g.startedDay>=1&&g.startedDay<=s.day;
          if(!started)e.push(q+'.startedDay: integer 1..day');
          if(!SIEGE_STAGES.includes(g.stage))e.push(q+'.stage: unknown '+show(g.stage));
          if(!isInt(g.hungryDays)||g.hungryDays<0||(started&&g.hungryDays>s.day-g.startedDay))e.push(q+'.hungryDays: integer 0..day-startedDay');
          if(!isInt(g.garrisonMorale)||g.garrisonMorale<0||g.garrisonMorale>100)e.push(q+'.garrisonMorale: integer 0..100');
          if(typeof g.assaultOrdered!=='boolean'||(g.assaultOrdered&&g.stage!=='blockade'))e.push(q+'.assaultOrdered: boolean, true only in blockade');
          if(g.assaultSeed!==null&&(!isU32(g.assaultSeed)||g.assaultOrdered!==true))e.push(q+'.assaultSeed: null, or uint32 with an ordered assault');
        }
      });
      // armies
      s.armies.forEach((a,i)=>{
        const p='state.armies['+i+']';
        if(!exactKeys(a,['id','name','factionId','regionId','regiments','provisions','morale','hungryDays','order'],p,e))return;
        if(!isId(a.id)||ids.has(a.id))e.push(p+'.id: invalid or duplicate');
        ids.add(a.id);
        if(typeof a.name!=='string')e.push(p+'.name: must be a string');
        if(!fids.has(a.factionId))e.push(p+'.factionId: unknown');
        if(!rids.has(a.regionId))e.push(p+'.regionId: unknown');
        if(!Array.isArray(a.regiments)||!a.regiments.length)e.push(p+'.regiments: must not be empty');
        else validRegiments(a.regiments,p+'.regiments',ids,e);
        if(!isInt(a.provisions)||a.provisions<0)e.push(p+'.provisions: integer >= 0');
        if(!isInt(a.morale)||a.morale<0||a.morale>100)e.push(p+'.morale: integer 0..100');
        if(!isInt(a.hungryDays)||a.hungryDays<0)e.push(p+'.hungryDays: integer >= 0');
        if(a.order!==null){
          const q=p+'.order',type=isPlain(a.order)?a.order.type:undefined;
          if(type==='siege'){
            // #336: a siege of the settlement of the army's region, which has a siege of the army's faction.
            if(!exactKeys(a.order,['type','settlementId'],q,e))return;
            const st=s.settlements.find(x=>isPlain(x)&&x.id===a.order.settlementId);
            if(!st)e.push(q+'.settlementId: unknown settlement');
            else if(st.regionId!==a.regionId)e.push(q+'.settlementId: not in the army region');
            else if(!isPlain(st.siege)||st.siege.factionId!==a.factionId)e.push(q+'.settlementId: no siege of the army faction');
            return;
          }
          if(!exactKeys(a.order,['type','path','progress'],q,e))return;
          if(type!=='march')e.push(q+'.type: must be march or siege');
          if(!Array.isArray(a.order.path)||!a.order.path.length){e.push(q+'.path: must not be empty');return;}
          let from=a.regionId;
          for(const step of a.order.path){
            if(!rids.has(from)||!rids.has(step)||legCost(s,from,step)===null){e.push(q+'.path: '+show(from)+'->'+show(step)+' not adjacent');return;}
            from=step;
          }
          const first=legCost(s,a.regionId,a.order.path[0]);
          if(!isInt(a.order.progress)||a.order.progress<0||a.order.progress>=first)e.push(q+'.progress: integer 0..'+(first-1));
        }
      });
      // #336: every siege has at least one army whose order besieges it.
      s.settlements.forEach((st,i)=>{
        if(isPlain(st)&&isPlain(st.siege)&&!s.armies.some(a=>isPlain(a)&&isPlain(a.order)&&a.order.type==='siege'&&a.order.settlementId===st.id))
          e.push('state.settlements['+i+'].siege: no army besieges it');
      });
      // events
      if(s.events.length>c.eventLimit)e.push('state.events: more than eventLimit ('+c.eventLimit+')');
      let last=0;
      s.events.forEach((ev,i)=>{
        const p='state.events['+i+']';
        if(!isPlain(ev)){e.push(p+': must be an object');return;}
        if(!isInt(ev.seq)||ev.seq<=last||ev.seq>=s.nextEventSeq)e.push(p+'.seq: strictly increasing and < nextEventSeq');
        else last=ev.seq;
        if(!isInt(ev.day)||ev.day<1||ev.day>s.day)e.push(p+'.day: 1..day');
        if(!EVENT_TYPES.includes(ev.type))e.push(p+'.type: unknown '+show(ev.type));
      });
      // outcome
      const owning=s.factions.filter(f=>s.settlements.some(x=>x.factionId===f.id)).map(f=>f.id);
      if(s.outcome===null){
        if(owning.length!==s.factions.length)e.push('state.outcome: null while a faction owns no settlement');
      }else if(exactKeys(s.outcome,['winnerFactionId','day'],'state.outcome',e)){
        if(!fids.has(s.outcome.winnerFactionId))e.push('state.outcome.winnerFactionId: unknown');
        if(!isInt(s.outcome.day)||s.outcome.day<1||s.outcome.day>s.day)e.push('state.outcome.day: 1..day');
        if(owning.length!==1||owning[0]!==s.outcome.winnerFactionId)e.push('state.outcome: only the winner may own settlements');
      }
    }catch(ex){e.push('state: unreadable ('+(ex&&ex.message)+')');}
    return e;
  }
  // MIGRATIONS[1] (#336), v1 -> v2: every settlement gains siege:null (after garrison, the v2 key order of newCampaign).
  // Pure (new objects, the input untouched) and strict: a v1 state cannot hold a siege, a siege order, the
  // surrenderHungerDays override or a v2 event type; any of them means the input is not a genuine v1 state and the
  // migration throws (restore then returns null) instead of laundering it into v2. Everything else is left to validate.
  function migrateV1toV2(v1){
    if(!Array.isArray(v1.settlements)||!Array.isArray(v1.armies)||!Array.isArray(v1.events))
      throw new TypeError('v1: settlements, armies and events must be arrays');
    for(const st of v1.settlements)if(isPlain(st)&&has(st,'siege'))throw new TypeError('v1: settlement.siege is a v2 key');
    for(const a of v1.armies)if(isPlain(a)&&a.order!==null&&!(isPlain(a.order)&&a.order.type==='march'))throw new TypeError('v1: only march orders');
    if(isPlain(v1.config)&&has(v1.config,'surrenderHungerDays'))throw new TypeError('v1: surrenderHungerDays is a v2 override');
    for(const ev of v1.events)if(isPlain(ev)&&V2_EVENT_TYPES.includes(ev.type))throw new TypeError('v1: '+ev.type+' is a v2 event');
    return Object.assign({},v1,{version:2,settlements:v1.settlements.map(st=>isPlain(st)?Object.assign({},st,{siege:null}):st)});
  }
  const valid=s=>validate(s).length===0;
  // Pure JSON copy of a valid state, or null.
  const serialize=s=>valid(s)?jsonCopy(s):null;
  // State from an object or a JSON string, migrated to VERSION, or null. Never falls back to a new campaign.
  function restore(raw){
    let s;
    try{s=typeof raw==='string'?JSON.parse(raw):cloneData(raw,0);}catch(_){return null;}
    if(!isPlain(s)||s.schema!==SCHEMA)return null;
    try{
      while(Number.isInteger(s.version)&&s.version<VERSION&&has(MIGRATIONS,s.version))s=MIGRATIONS[s.version](s);
    }catch(_){return null;}
    if(!isPlain(s)||s.version!==VERSION)return null;
    return valid(s)?s:null;
  }

  // ------------------------------------------------------------------ 9. export
  const api=Object.freeze({SCHEMA,VERSION,DESCRIPTOR_FORMAT,STOCK_KEYS,CONFIG,OVERRIDABLE,OVERRIDE_RANGE,MAX_MEN,MAX_STOCK,REASONS,EVENT_TYPES,RESERVED_EVENT_TYPES,
    SIEGE_STAGES,LOOT_KEYS,MAX_FORTIFICATION_PCT,
    validateDescriptor,newCampaign,validate,valid,serialize,restore,
    recruit,march,halt,resupply,besiege,assault,withdraw,conquer,command,advance,applyBattle,transferSettlement,
    army,settlement,region,settlementIn,armiesIn,neighbors,legCost,pathfind,armyMen,armySpeedPoints,dailyFood,
    provisionCapacity,eta,contested,battleInput,retreatDestination,outcomeFor,effectiveConfig,besiegers,siegeFood,assaultInput,
    resolveBattle,validateBattleInput,validateBattleOutcome,
    random,randomInt,randomSeed});
  root.ConquerCampaign=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
