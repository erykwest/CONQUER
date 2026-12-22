'use strict';
// CONQUER campaign engine (P2-a, issue #334, PRD #333): the authoritative world state of one campaign.
// Pure and deterministic evolution of the MARCH prototype (march/engine.js stays the unchanged V0 skeleton):
// no DOM, no storage, no access to the settlement game state, no module-level mutable state. Every function works
// on the plain JSON state it receives; the only randomness is the seeded generator stored in s.rng.
// Out of scope here, with seams kept open: battles (#335), sieges/annexation (#336), scripted opponent (#337),
// CAMPAL adapter (#338), view and settlement bridge (#339), save integration (#340). See docs/campaign.md.
(function(root){
  // ------------------------------------------------------------------ 1. constants
  const SCHEMA='conquer.campaign', VERSION=1, DESCRIPTOR_FORMAT='conquer.campaign.descriptor';
  // Resource ids of the settlement economy (population = men available for recruitment).
  const STOCK_KEYS=Object.freeze(['population','food','wood','gold','equipment','horses']);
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
    eventLimit:200
  });
  // Scalar keys a campaign may override (stored in s.config), with their inclusive integer range. The tables above are
  // never overridden per campaign. The bounds keep every accepted campaign inside safe-integer arithmetic.
  const OVERRIDE_RANGE=deepFreeze({startMorale:[0,100],minMoraleToMarch:[0,100],provisionDays:[1,365],hungerMoraleLoss:[0,100],
    hungerLossPerMille:[0,1000],fedMoraleGain:[0,100],restMoraleGain:[0,100],maxAdvanceDays:[1,1000],eventLimit:[1,10000]});
  const OVERRIDABLE=Object.freeze(Object.keys(OVERRIDE_RANGE));
  // Closed list of stable rejection codes returned as {ok:false, reason}.
  const REASONS=Object.freeze(['game-over','unknown-command','unknown-settlement','unknown-army','unknown-region',
    'unknown-faction','not-owner','invalid-role','insufficient-population','insufficient-food','insufficient-wood',
    'insufficient-gold','insufficient-equipment','insufficient-horses','exhausted','same-region','no-path','no-order',
    'no-own-settlement','nothing-to-load','invalid-days','same-owner']);
  const EVENT_TYPES=Object.freeze(['campaign-started','regiment-recruited','march-ordered','army-halted',
    'army-resupplied','movement-arrived','region-invaded','encounter','army-starving','army-exhausted',
    'army-destroyed','settlement-transferred','campaign-ended']);
  // Reserved for later slices, never emitted by v1: #335 battles, #336 operations (names from docs/march.md).
  const RESERVED_EVENT_TYPES=Object.freeze(['battle-resolved','army-retreated','raid-resolved','siege-started',
    'assault-resolved','operation-withdrawn','fief-annexed']);
  // MIGRATIONS[n](state of version n) -> state of version n+1. Empty in v1.
  const MIGRATIONS=Object.freeze({});
  const ID_RE=/^[a-zA-Z0-9_-]{1,48}$/, COLOR_RE=/^#[0-9a-fA-F]{6}$/, MAX_LEAGUES=99;
  // Magnitude caps (descriptor and state): with them food needs and provision capacities stay safe integers.
  const MAX_MEN=10000, MAX_STOCK=1000000000;
  const STATE_KEYS=['schema','version','scenarioId','playerFactionId','day','rng','nextId','nextEventSeq','config',
    'factions','regions','roads','settlements','armies','events','outcome'];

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
  // Days to destination under the movement rule (progress carries over legs): 0 without an order.
  function eta(s,armyId){
    const a=army(s,armyId);
    if(!a)return null;
    if(!a.order)return 0;
    let total=0,from=a.regionId;
    for(const step of a.order.path){const c=legCost(s,from,step);if(c===null)return null;total+=c;from=step;}
    return Math.ceil((total-a.order.progress)/armySpeedPoints(s,a));
  }
  // Regions (in s.regions order) holding armies of two factions. Defender = settlement owner, else first army's faction.
  function contested(s){
    const res=[];
    for(const r of s.regions){
      const here=armiesIn(s,r.id),fids=[];
      for(const a of here)if(!fids.includes(a.factionId))fids.push(a.factionId);
      if(fids.length<2)continue;
      const st=settlementIn(s,r.id);
      const def=st&&fids.includes(st.factionId)?st.factionId:here[0].factionId;
      const att=fids.find(f=>f!==def);
      const side=f=>({factionId:f,armyIds:here.filter(a=>a.factionId===f).map(a=>a.id)});
      res.push({regionId:r.id,terrain:r.terrain,attacker:side(att),defender:side(def)});
    }
    return res;
  }
  // Shared input of the auto-resolver (#335, which adds seed: randomSeed(s)) and of the CAMPAL adapter (#338). Deep copy.
  function battleInput(s,regionId){
    const k=contested(s).find(x=>x.regionId===regionId);
    if(!k)return null;
    const side=x=>({factionId:x.factionId,armies:x.armyIds.map(id=>{
      const a=army(s,id);
      return {armyId:a.id,morale:a.morale,regiments:a.regiments.map(r=>({id:r.id,role:r.role,combatKind:CONFIG.roles[r.role].combatKind,men:r.men}))};
    })});
    return {regionId:k.regionId,terrain:k.terrain,attacker:side(k.attacker),defender:side(k.defender)};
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
          stock,garrison:(st.garrison||[]).map(g=>({id:null,role:g.role,men:g.men}))};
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
    // Re-ordering along the same first leg keeps the progress already made on it.
    const progress=a.order&&a.order.path[0]===route.path[0]?a.order.progress:0;
    a.order={type:'march',path:route.path.slice(),progress};
    const days=eta(s,a.id);
    emit(s,null,'march-ordered',{armyId:a.id,path:route.path.slice(),eta:days});
    return {ok:true,path:route.path.slice(),eta:days};
  }
  // #336 extends this verb (or adds withdraw) to lift a siege.
  function halt(s,cmd){
    const o=isPlain(cmd)?cmd:{};
    if(s.outcome)return fail('game-over');
    const a=army(s,o.armyId);
    if(!a)return fail('unknown-army');
    if(notOwner(o,a.factionId))return fail('not-owner');
    if(!a.order)return fail('no-order');
    a.order=null; // progress on the current leg is lost; the army stays in its accounted region
    emit(s,null,'army-halted',{armyId:a.id,factionId:a.factionId,regionId:a.regionId});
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
    const loaded=Math.min(provisionCapacity(s,a)-a.provisions,st.stock.food);
    if(loaded<=0)return fail('nothing-to-load');
    a.provisions+=loaded;st.stock.food-=loaded;
    emit(s,null,'army-resupplied',{armyId:a.id,settlementId:st.id,loaded});
    return {ok:true,loaded};
  }
  // JSON order dispatcher (scripted opponent #337, replays, server).
  function command(s,cmd){
    switch(cmd&&cmd.type){
      case 'recruit':return recruit(s,cmd);
      case 'march':return march(s,cmd);
      case 'halt':return halt(s,cmd);
      case 'resupply':return resupply(s,cmd);
      default:return fail('unknown-command');
    }
  }
  function advance(s,days){
    const n=days===undefined?1:days;
    if(!Number.isInteger(n)||n<1||n>cfg(s).maxAdvanceDays)return fail('invalid-days');
    if(s.outcome)return fail('game-over');
    const out=[];let done=0;
    for(;done<n&&!s.outcome;done++)tick(s,out);
    return {ok:true,days:done,events:jsonCopy(out)};
  }

  // ------------------------------------------------------------------ 6. daily tick
  function tick(s,out){
    const c=cfg(s);
    s.day++;
    supply(s,out,c);
    move(s,out,c);
    // #335 battles(s,out,hooks): resolve contested(s) via hooks.resolveBattle(battleInput + randomSeed(s)), apply results.
    // #336 sieges(s,out): blockade, surrender, assault; ownership still changes only through transfer().
  }
  // Own granary first (region whose settlement is the army's faction), then provisions; hunger costs morale and men.
  function supply(s,out,c){
    const destroyed=[];
    for(const a of s.armies){
      const st=settlementIn(s,a.regionId),home=!!st&&st.factionId===a.factionId;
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
    if(destroyed.length)s.armies=s.armies.filter(a=>!destroyed.includes(a.id));
  }
  // Two passes, so the outcome never depends on the order of s.armies. Pass 1 adds each marching army's daily points
  // and counts the legs it completes today; an army that completes none is a holder: it stays in regionId for the whole
  // phase (an army on a leg is still accounted there: it eats, counts and is seen there). Pass 2 applies the entries.
  // Contact is checked only against hostile holders: armies that move on the same day never stop each other (crossing
  // on a road they do not meet); if they end the phase in the same region, that region is contested all the same.
  function move(s,out,c){
    const present=new Set(s.armies.map(a=>a.regionId+'|'+a.factionId)),alerted=new Set(),entering=new Map();
    for(const a of s.armies){
      if(!a.order||a.morale<c.minMoraleToMarch)continue; // exhausted armies keep their order but do not advance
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
        // Contact: stop on entering a region held by a hostile army. Until #335 the armies stand off without losses.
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

  // ------------------------------------------------------------------ 7. ownership seam
  // The only owner mutator. Not in the dispatcher: #336 calls transfer() from the voluntary annex command.
  function transfer(s,settlementId,toFactionId,cause,out){
    const st=settlement(s,settlementId),from=st.factionId;
    st.factionId=toFactionId; // garrison and stock unchanged (what survives a capture is #336's job)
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
        if(!exactKeys(st,['id','name','regionId','factionId','capital','stock','garrison'],p,e))return;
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
          const q=p+'.order';
          if(!exactKeys(a.order,['type','path','progress'],q,e))return;
          if(a.order.type!=='march')e.push(q+'.type: must be march');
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
    validateDescriptor,newCampaign,validate,valid,serialize,restore,
    recruit,march,halt,resupply,command,advance,transferSettlement,
    army,settlement,region,settlementIn,armiesIn,neighbors,legCost,pathfind,armyMen,armySpeedPoints,dailyFood,
    provisionCapacity,eta,contested,battleInput,outcomeFor,effectiveConfig,
    random,randomInt,randomSeed});
  root.ConquerCampaign=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
