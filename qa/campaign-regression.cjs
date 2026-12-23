'use strict';
// CAMPAIGN engine regression (P2-a, issue #334): pure Node, deterministic, no browser. Battles (#335) are tested in
// qa/campaign-battle-regression.cjs; here they only change the stand-off tests, which postpone them (NO_BATTLE).
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const C=require('../march/campaign-engine.js');
const Sc=require('../march/campaign-scenarios.js');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const engineSrc=read('march/campaign-engine.js');
const scenarioSrc=read('march/campaign-scenarios.js');

const D=()=>Sc.get('valle-del-guado');
const fresh=(o={})=>C.newCampaign(D(),{seed:42,...o});
const ev=(list,t)=>list.filter(e=>e.type===t);
const A=s=>C.army(s,'azure-host');
const S=(s,id)=>C.settlement(s,id);
const J=s=>JSON.stringify(s);
const ok=r=>{assert.equal(r&&r.ok,true,'expected ok, got '+J(r));return r;};
const checkValid=s=>assert.deepEqual(C.validate(s),[]);
// Event without its seq and day, for payload comparisons.
const bare=e=>{const o={...e};delete o.seq;delete o.day;return o;};
function rejects(s,fn,reason){
  const before=J(s);
  assert.deepEqual(fn(),{ok:false,reason},'expected rejection '+reason);
  assert.ok(C.REASONS.includes(reason),reason+' is not in REASONS');
  assert.equal(J(s),before,'rejection '+reason+' mutated the state');
}
function assertDeepFrozen(o,where){
  if(!o||typeof o!=='object')return;
  assert.ok(Object.isFrozen(o),where+' must be frozen');
  for(const k of Object.keys(o))assertDeepFrozen(o[k],where+'.'+k);
}
function deepFreeze(o){if(o&&typeof o==='object'){Object.freeze(o);for(const k of Object.keys(o))deepFreeze(o[k]);}return o;}
// Since #335 a contested region fights in the battles phase; postponing every battle reproduces the #334 stand-off.
const NO_BATTLE=Object.freeze({resolveBattle:()=>null});

// ---------------------------------------------------------------- T0 hygiene and UMD
for(const re of [/Math\.random/,/Date\.now/,/new Date/,/performance\.now/,/document\./,/localStorage/,/State\./,/setTimeout/])
  assert.doesNotMatch(engineSrc,re,'campaign engine must not use '+re);
assert.doesNotMatch(engineSrc,/\brequire\(/,'campaign engine has no dependencies');
assert.doesNotMatch(engineSrc,/campaign-scenarios|ConquerCampaignScenarios/,'engine must not depend on the scenarios file');
const winE={},winS={};
vm.runInNewContext(engineSrc,{window:winE});
vm.runInNewContext(scenarioSrc,{window:winS});
assert.equal(typeof winE.ConquerCampaign.newCampaign,'function','UMD global ConquerCampaign');
assert.equal(J(winS.ConquerCampaignScenarios.ids),'["valle-del-guado"]','UMD global ConquerCampaignScenarios');
// Cross-realm descriptor and engine give the very same campaign.
assert.equal(J(winE.ConquerCampaign.newCampaign(winS.ConquerCampaignScenarios.get('valle-del-guado'),{seed:42})),J(fresh()));
assert.ok(Object.isFrozen(C)&&Object.isFrozen(Sc),'APIs are frozen');
assertDeepFrozen(C.CONFIG,'CONFIG');
for(const k of ['STOCK_KEYS','REASONS','EVENT_TYPES','OVERRIDABLE','RESERVED_EVENT_TYPES'])assert.ok(Object.isFrozen(C[k]),k+' frozen');
assertDeepFrozen(C.OVERRIDE_RANGE,'OVERRIDE_RANGE');
assert.deepEqual([...C.OVERRIDABLE],Object.keys(C.OVERRIDE_RANGE),'every overridable key has a range');
for(const k of C.OVERRIDABLE){
  const [lo,hi]=C.OVERRIDE_RANGE[k];
  assert.ok(lo<=C.CONFIG[k]&&C.CONFIG[k]<=hi,k+' default inside its range');
}
assert.deepEqual([...C.STOCK_KEYS],['population','food','wood','gold','equipment','horses']);
assert.equal(new Set(C.REASONS).size,C.REASONS.length);
assert.ok(C.RESERVED_EVENT_TYPES.every(t=>!C.EVENT_TYPES.includes(t)),'reserved event names are not emitted in v1');
// D-WORLD-SPEED-261115 lock: horse 2x foot, cart 1.5x foot.
const SP=C.CONFIG.speedPoints;
assert.equal(SP.horse,2*SP.foot);
assert.equal(2*SP.cart,3*SP.foot);
// Roles map 1:1 onto the CAMPAL groups (role, combat kind, block size) and the combat profiles.
assert.deepEqual(Object.keys(C.CONFIG.roles),['levySpear','levyArcher','infantry','archer','manAtArms','knight']);
// Only the standard GROUPS array: other DEV scenarios in the same file (e.g. CROSSBOW_GROUPS, #353) add roles such as
// crossbowman that are not campaign roles yet (docs/campaign.md, «Limiti noti»).
const campalSrc=read('src/dev-campal-battle.js'),groupsAt=campalSrc.indexOf('const GROUPS=');
assert.ok(groupsAt>=0,'dev-campal-battle GROUPS not found');
const groupsSrc=campalSrc.slice(groupsAt,campalSrc.indexOf('].map(',groupsAt));
const groups=[...groupsSrc.matchAll(/role:'(\w+)',kind:'(\w+)',blocks:\d+,size:(\d+)/g)]
  .map(m=>({role:m[1],kind:m[2],size:Number(m[3])}));
assert.equal(groups.length,6,'dev-campal-battle GROUPS changed shape');
for(const g of groups){
  const r=C.CONFIG.roles[g.role];
  assert.ok(r,'missing campaign role '+g.role);
  assert.equal(r.size,g.size,g.role+' size = CAMPAL block');
  assert.equal(r.combatKind,g.kind,g.role+' combat kind');
}
const rulesSrc=read('src/settlement-combat-rules.js'),appearanceSrc=read('src/settlement-combat-appearance.js');
for(const [id,r] of Object.entries(C.CONFIG.roles)){
  assert.ok(['infantry','archer','knight'].includes(r.combatKind));
  assert.match(rulesSrc,new RegExp('\\n\\s+'+r.combatKind+':Object\\.freeze\\(\\{hp:'),r.combatKind+' must be a PROFILES key');
  assert.match(appearanceSrc,new RegExp('TYPES=\\{[^}]*\\b'+id+':'),id+' must be a troopRole');
  assert.ok(Object.hasOwn(SP,r.speedClass));
  for(const k of Object.keys(r.cost))assert.ok(C.STOCK_KEYS.includes(k),id+' cost key '+k);
}
// RNG parity with ConquerUtil.rng (mulberry32), including seeds with the high bit set.
const utilCtx={window:{}};
vm.runInNewContext(read('src/settlement-util.js'),utilCtx);
for(const seed of [42,1,0xDEADBEEF]){
  const ref=utilCtx.window.ConquerUtil.rng(seed),probe={rng:{seed:seed>>>0,state:seed>>>0}};
  for(let i=0;i<5;i++)assert.equal(C.random(probe),ref(),'rng parity seed '+seed);
}

// ---------------------------------------------------------------- T1 new campaign
let s=fresh();
assert.ok(s,'new campaign from the scenario descriptor');
checkValid(s);
assert.equal(s.factions.length,2);
assert.equal(s.regions.length,6);
assert.equal(s.roads.length,8);
assert.equal(s.settlements.length,6);
assert.equal(new Set(s.settlements.map(x=>x.regionId)).size,6,'one settlement per region');
for(const f of ['azure','crimson'])assert.equal(s.settlements.filter(x=>x.factionId===f).length,3);
assert.equal(s.armies.length,2);
assert.equal(s.day,1);
assert.equal(s.outcome,null);
assert.equal(s.events.length,1);
assert.deepEqual(s.events[0],{seq:1,day:1,type:'campaign-started',scenarioId:'valle-del-guado',playerFactionId:'azure'});
assert.equal(S(s,'roccalta').capital,true);
assert.equal(S(s,'borgoprati').capital,false,'capital defaults to false');
assert.equal(s.nextId,17);
assert.equal(s.nextEventSeq,2);
assert.deepEqual(s.rng,{seed:42,state:42});
assert.deepEqual(s.config,{});
assert.deepEqual(A(s).regiments.map(r=>r.id),['reg-1','reg-2','reg-3']);
assert.deepEqual(C.army(s,'crimson-host').regiments.map(r=>r.id),['reg-4','reg-5','reg-6']);
assert.deepEqual(S(s,'roccalta').garrison.map(r=>r.id),['reg-7','reg-8','reg-9']);
assert.deepEqual(S(s,'vettalta').garrison.map(r=>r.id),['reg-14','reg-15','reg-16']);
assert.deepEqual(Object.keys(S(s,'castagneto').stock),[...C.STOCK_KEYS]);
assert.equal(C.armyMen(A(s)),50);
assert.equal(C.dailyFood(s,A(s)),10);
assert.equal(A(s).provisions,120);
assert.equal(C.provisionCapacity(s,A(s)),120);
assert.equal(A(s).morale,100);
assert.equal(C.outcomeFor(s,'azure'),null);
assert.deepEqual(C.effectiveConfig(s),{...C.CONFIG});
assert.ok(Object.isFrozen(C.effectiveConfig(s)));
// A deep-frozen descriptor is never mutated (strict mode would throw) and gives the same campaign.
const frozenDesc=deepFreeze(D());
assert.equal(J(C.newCampaign(frozenDesc,{seed:42})),J(s));
assert.equal(J(frozenDesc),J(D()));
assert.equal(J(fresh()),J(fresh()),'same seed, same campaign');
{
  const b=fresh({seed:43});
  assert.notEqual(J(b),J(s));
  b.rng={seed:42,state:42};
  assert.equal(J(b),J(s),'another seed only changes the rng');
}
{
  const o=fresh({config:{provisionDays:6}});
  assert.deepEqual(o.config,{provisionDays:6});
  assert.equal(A(o).provisions,60,'override shapes provision capacity');
  const d=D();d.config={hungerMoraleLoss:5};
  assert.deepEqual(C.newCampaign(d,{seed:1,config:{fedMoraleGain:2}}).config,{hungerMoraleLoss:5,fedMoraleGain:2});
}
function badDescriptor(mutate,code){
  const d=D();mutate(d);
  assert.equal(C.newCampaign(d,{seed:42}),null,code+': campaign must not start');
  const errors=C.validateDescriptor(d);
  assert.ok(errors.some(e=>e.startsWith(code+':')),code+' expected, got '+J(errors));
}
badDescriptor(d=>{d.regions[0].terrain='lava';},'region-terrain');
badDescriptor(d=>{d.roads.push({a:'altopiano',b:'atlantide',leagues:3});},'road-unknown-region');
badDescriptor(d=>{d.roads[0].leagues=0;},'road-leagues');
badDescriptor(d=>{d.roads.push({a:'pratolungo',b:'altopiano',leagues:5});},'road-duplicate');
badDescriptor(d=>{d.roads.push({a:'altopiano',b:'altopiano',leagues:5});},'road-self');
badDescriptor(d=>{d.regions.push({id:'isola',name:'Isola',terrain:'plains',x:9,y:9});},'graph-disconnected');
badDescriptor(d=>{d.settlements[1].regionId='altopiano';},'settlement-region-taken');
badDescriptor(d=>{for(const x of d.settlements)x.factionId='azure';},'faction-without-settlement');
badDescriptor(d=>{d.factions[0].livery.main='blue';},'faction-livery');
badDescriptor(d=>{d.factions.push({id:'viridian',name:'Casa Verde',livery:{main:'#2e8b57',alt:'#ffffff'}});},'factions-count');
badDescriptor(d=>{d.armies[0].regiments[0].role='dragon';},'army-role');
badDescriptor(d=>{d.armies[0].regiments[0].men=0;},'army-men');
badDescriptor(d=>{d.armies[0].id='roccalta';},'army-duplicate');
badDescriptor(d=>{d.playerFactionId='viridian';},'player-faction-unknown');
badDescriptor(d=>{d.settlements[0].stock.food=-5;},'settlement-stock');
badDescriptor(d=>{d.settlements[0].garrison[0].role='dragon';},'garrison-role');
badDescriptor(d=>{d.armies[0].morale=101;},'army-morale');
badDescriptor(d=>{d.format='other';},'descriptor-format');
badDescriptor(d=>{d.regions.push({...d.regions[0]});},'region-duplicate');
badDescriptor(d=>{d.factions[1].id='azure';},'faction-duplicate');
badDescriptor(d=>{d.settlements[0].garrison[0].men=0;},'garrison-men');
badDescriptor(d=>{d.settlements[0].garrison[0].men=C.MAX_MEN+1;},'garrison-men');
badDescriptor(d=>{d.armies[0].regiments[0].men=C.MAX_MEN+1;},'army-men');
badDescriptor(d=>{d.settlements[0].stock.gold=C.MAX_STOCK+1;},'settlement-stock');
badDescriptor(d=>{d.regions[0].x=1.5;},'region-pos');
badDescriptor(d=>{d.armies[0].provisions=-1;},'army-provisions');
badDescriptor(d=>{d.config={provisionDays:2**50};},'config-value');
{
  // Missing stock keys default to 0; descriptor ids that look generated are skipped by the id generator.
  const d=D();
  d.settlements[2].stock={food:5};
  d.armies[0].id='reg-1';d.settlements[1].id='reg-2';d.armies[1].id='army-20';
  const x=C.newCampaign(d,{seed:42});
  assert.ok(x,'generated-looking descriptor ids');
  assert.deepEqual(S(x,'castagneto').stock,{population:0,food:5,wood:0,gold:0,equipment:0,horses:0});
  assert.deepEqual(C.army(x,'reg-1').regiments.map(g=>g.id),['reg-3','reg-4','reg-5'],'reg-1 and reg-2 are taken');
  assert.equal(x.nextId,19);
  ok(C.march(x,{armyId:'reg-1',to:'pratolungo'}));
  const k=ok(C.recruit(x,{settlementId:'roccalta',role:'levySpear'}));
  assert.deepEqual([k.regimentId,k.armyId,k.newArmy],['reg-19','army-21',true],'army-20 is taken');
  checkValid(x);
}
for(const k of C.OVERRIDABLE){
  // Both ends of every range are accepted, one step outside is rejected.
  const [lo,hi]=C.OVERRIDE_RANGE[k];
  for(const v of [lo,hi])assert.deepEqual(C.newCampaign(D(),{seed:1,config:{[k]:v}}).config,{[k]:v},k+'='+v);
  for(const v of [lo-1,hi+1]){
    assert.equal(C.newCampaign(D(),{seed:1,config:{[k]:v}}),null,k+'='+v);
    badDescriptor(d=>{d.config={[k]:v};},'config-value');
  }
}
{
  // The largest accepted magnitudes still build a valid campaign (food needs and capacities stay safe integers).
  const d=D();
  d.config={provisionDays:C.OVERRIDE_RANGE.provisionDays[1]};
  for(const a of d.armies)a.regiments=Array.from({length:50},()=>({role:'knight',men:C.MAX_MEN}));
  for(const st of d.settlements)for(const key of C.STOCK_KEYS)st.stock[key]=C.MAX_STOCK;
  const x=C.newCampaign(d,{seed:1});
  assert.ok(x,'largest accepted descriptor');
  assert.equal(A(x).provisions,50*C.MAX_MEN*60/100*365);
  checkValid(x);
  ok(C.advance(x,30));
  checkValid(x);
}
{
  // Property: validateDescriptor accepts a descriptor if and only if newCampaign builds a campaign from it.
  const rand=mulberry(2024);
  const pick=list=>list[Math.floor(rand()*list.length)];
  const VALUES=[-1,0,1,2,20,99,100,101,365,366,1000,1001,10000,10001,C.MAX_STOCK,C.MAX_STOCK+1,2**50,1.5,'7',null];
  const FIELDS=[
    (d,v)=>{d.config={[pick(C.OVERRIDABLE)]:v};},
    (d,v)=>{pick(d.armies).regiments[0].men=v;},
    (d,v)=>{pick(d.armies).provisions=v;},
    (d,v)=>{pick(d.armies).morale=v;},
    (d,v)=>{pick(d.settlements).stock[pick(C.STOCK_KEYS)]=v;},
    (d,v)=>{pick(d.settlements).garrison[0].men=v;},
    (d,v)=>{pick(d.roads).leagues=v;},
    (d,v)=>{pick(d.regions).x=v;}
  ];
  let accepted=0;
  for(let i=0;i<300;i++){
    const d=D();
    for(let j=1+Math.floor(rand()*3);j>0;j--)pick(FIELDS)(d,pick(VALUES));
    const errors=C.validateDescriptor(d),x=C.newCampaign(d,{seed:i});
    assert.equal(errors.length===0,x!==null,'accepted <=> built: '+J(errors));
    if(x){accepted++;checkValid(x);}
  }
  assert.ok(accepted>20&&accepted<280,'the property saw both outcomes ('+accepted+')');
}
assert.equal(C.newCampaign(D(),{seed:1.5}),null,'seed must be a safe integer');
for(const [over,code] of [[{foo:1},'config-key'],[{hungerLossPerMille:2000},'config-value'],[{provisionDays:2.5},'config-value']]){
  assert.equal(C.newCampaign(D(),{seed:42,config:over}),null,'override '+J(over));
  badDescriptor(d=>{d.config=over;},code);
}
for(const junk of [null,undefined,42,'x',[],{factions:{}},{format:'conquer.campaign.descriptor',formatVersion:1,regions:[null]}]){
  const errors=C.validateDescriptor(junk);
  assert.ok(Array.isArray(errors)&&errors.length>0,'junk descriptor rejected without throwing');
  assert.equal(C.newCampaign(junk),null);
}
assert.deepEqual(Sc.get('atlantide'),null);
checkValid(s);

// ---------------------------------------------------------------- T2 travel times and paths
s=fresh();
assert.deepEqual(s.roads.map(r=>C.legCost(s,r.a,r.b)),[100,120,50,120,150,70,135,120]);
assert.deepEqual(s.roads.map(r=>C.legCost(s,r.b,r.a)),[100,120,50,120,150,70,135,120],'leg cost is symmetric');
assert.equal(C.legCost(s,'altopiano','montevetta'),null);
assert.equal(C.legCost(s,'altopiano','atlantide'),null);
assert.deepEqual(C.pathfind(s,'altopiano','guadonero'),{path:['pratolungo','guadonero'],cost:220});
assert.deepEqual(C.pathfind(s,'altopiano','montevetta'),{path:['pratolungo','guadonero','montevetta'],cost:355});
assert.deepEqual(C.pathfind(s,'collerosso','collerosso'),{path:[],cost:0});
assert.equal(C.pathfind(s,'altopiano','atlantide'),null);
assert.equal(C.pathfind(s,'atlantide','altopiano'),null);
assert.deepEqual(C.neighbors(s,'guadonero'),[
  {regionId:'pratolungo',leagues:8,cost:120},{regionId:'collerosso',leagues:4,cost:70},{regionId:'montevetta',leagues:6,cost:135}]);
assert.deepEqual(C.neighbors(s,'atlantide'),[]);
checkValid(s);
{
  // Leg cost rounds up: 3 leagues of plains (10) to forest (15) = 37.5 -> 38.
  const d=D();
  d.regions=[{id:'piana',name:'Piana',terrain:'plains',x:0,y:0},{id:'bosco',name:'Bosco',terrain:'forest',x:1,y:0}];
  d.roads=[{a:'piana',b:'bosco',leagues:3}];
  d.settlements=[{id:'p',name:'P',regionId:'piana',factionId:'azure'},{id:'b',name:'B',regionId:'bosco',factionId:'crimson'}];
  d.armies=[];
  const x=C.newCampaign(d,{seed:1});
  assert.equal(C.legCost(x,'piana','bosco'),38);
  assert.deepEqual(C.neighbors(x,'bosco'),[{regionId:'piana',leagues:3,cost:38}]);
  assert.deepEqual(S(x,'b').stock,{population:0,food:0,wood:0,gold:0,equipment:0,horses:0},'no stock at all = zeros');
  checkValid(x);
}
// Dijkstra ties: equal-cost routes resolve to the lower region index, whatever the road order.
for(const reversed of [false,true]){
  const d=D();
  d.regions=['nord','est','ovest','sud'].map((id,i)=>({id,name:id,terrain:'plains',x:i,y:0}));
  d.roads=[{a:'nord',b:'est',leagues:4},{a:'nord',b:'ovest',leagues:4},{a:'est',b:'sud',leagues:4},{a:'ovest',b:'sud',leagues:4}];
  if(reversed)d.roads.reverse();
  d.settlements=[{id:'n',name:'N',regionId:'nord',factionId:'azure'},{id:'s',name:'S',regionId:'sud',factionId:'crimson'}];
  d.armies=[];
  const sq=C.newCampaign(d,{seed:1});
  assert.ok(sq,'square map');
  assert.deepEqual(C.pathfind(sq,'nord','sud'),{path:['est','sud'],cost:80},'tie broken by region index');
  assert.deepEqual(C.pathfind(sq,'sud','nord'),{path:['est','nord'],cost:80});
  checkValid(sq);
}

// ---------------------------------------------------------------- T3 recruitment and speed
s=fresh();
let r=ok(C.recruit(s,{settlementId:'roccalta',role:'knight'}));
assert.deepEqual(r,{ok:true,armyId:'azure-host',regimentId:'reg-17',newArmy:false});
assert.deepEqual(S(s,'roccalta').stock,{population:190,food:3000,wood:400,gold:1100,equipment:100,horses:10});
assert.equal(ev(s.events,'regiment-recruited').length,1);
assert.deepEqual(bare(s.events.at(-1)),{type:'regiment-recruited',settlementId:'roccalta',armyId:'azure-host',regimentId:'reg-17',
  role:'knight',men:10,factionId:'azure',newArmy:false});
assert.equal(A(s).morale,100,'joining does not change morale');
assert.equal(C.armySpeedPoints(s,A(s)),40,'an army moves at its slowest regiment');
assert.equal(ok(C.march(s,{armyId:'azure-host',to:'pratolungo'})).eta,3);
r=ok(C.recruit(s,{settlementId:'roccalta',role:'knight'}));
assert.equal(r.newArmy,true,'the marching army cannot absorb recruits');
assert.match(r.armyId,/^army-\d+$/);
const cavalry=C.army(s,r.armyId);
assert.equal(cavalry.name,'Esercito di Roccalta');
assert.equal(cavalry.provisions,0);
assert.equal(cavalry.morale,100);
assert.deepEqual(bare(s.events.at(-1)),{type:'regiment-recruited',settlementId:'roccalta',armyId:cavalry.id,regimentId:r.regimentId,
  role:'knight',men:10,factionId:'azure',newArmy:true});
assert.equal(C.armySpeedPoints(s,cavalry),80);
assert.equal(ok(C.march(s,{armyId:cavalry.id,to:'pratolungo'})).eta,2,'cavalry 2x');
r=ok(C.advance(s,2));
assert.equal(r.days,2);
assert.equal(cavalry.regionId,'pratolungo');
assert.equal(cavalry.order,null);
assert.ok(ev(r.events,'movement-arrived').some(e=>e.armyId===cavalry.id));
assert.equal(A(s).regionId,'altopiano');
assert.equal(A(s).order.progress,80);
rejects(s,()=>C.recruit(s,{settlementId:'roccalta',role:'knight'}),'insufficient-horses');
// Stock is checked in STOCK_KEYS order: Borgo dei Prati runs out of gold (300 < 400) before horses.
rejects(s,()=>C.recruit(s,{settlementId:'borgoprati',role:'knight'}),'insufficient-gold');
rejects(s,()=>C.recruit(s,{settlementId:'roccalta',role:'pikeman'}),'invalid-role');
rejects(s,()=>C.recruit(s,{settlementId:'roccalta',role:'toString'}),'invalid-role');
rejects(s,()=>C.recruit(s,{settlementId:'atlantide',role:'levySpear'}),'unknown-settlement');
rejects(s,()=>C.recruit(s,{settlementId:'roccalta',role:'levySpear',factionId:'crimson'}),'not-owner');
rejects(s,()=>C.recruit(s,null),'unknown-settlement');
const c1=ok(C.recruit(s,{settlementId:'castagneto',role:'levySpear'}));
assert.equal(c1.newArmy,true);
for(let i=0;i<2;i++){const c=ok(C.recruit(s,{settlementId:'castagneto',role:'levySpear',factionId:'azure'}));assert.equal(c.armyId,c1.armyId);assert.equal(c.newArmy,false);}
assert.equal(S(s,'castagneto').stock.population,0);
assert.equal(S(s,'castagneto').stock.gold,80);
assert.equal(C.armyMen(C.army(s,c1.armyId)),60);
rejects(s,()=>C.recruit(s,{settlementId:'castagneto',role:'levySpear'}),'insufficient-population');
checkValid(s);
{
  // A recruit never joins an enemy army idle in the same region: it forms a new army of the settlement's faction.
  const m=fresh();
  ok(C.march(m,{armyId:'crimson-host',to:'pratolungo'}));
  ok(C.advance(m,10));
  const enemy=C.army(m,'crimson-host');
  assert.deepEqual([enemy.regionId,enemy.order],['pratolungo',null]);
  const before=J(enemy.regiments);
  const k=ok(C.recruit(m,{settlementId:'borgoprati',role:'levySpear'}));
  assert.equal(k.newArmy,true);
  assert.notEqual(k.armyId,'crimson-host');
  assert.deepEqual([C.army(m,k.armyId).factionId,C.army(m,k.armyId).regionId],['azure','pratolungo']);
  assert.equal(J(C.army(m,'crimson-host').regiments),before,'the enemy army is untouched');
  assert.deepEqual(C.contested(m),[{regionId:'pratolungo',terrain:'plains',
    attacker:{factionId:'crimson',armyIds:['crimson-host']},defender:{factionId:'azure',armyIds:[k.armyId]}}]);
  checkValid(m);
}
{
  // startMorale override: descriptor armies without morale and recruited armies start there.
  const m=fresh({config:{startMorale:60}});
  assert.deepEqual(m.armies.map(a=>a.morale),[60,60]);
  const d=D();d.armies[1].morale=80;
  assert.deepEqual(C.newCampaign(d,{seed:1,config:{startMorale:60}}).armies.map(a=>a.morale),[60,80],'explicit morale wins');
  ok(C.march(m,{armyId:'azure-host',to:'pratolungo'}));
  assert.equal(C.army(m,ok(C.recruit(m,{settlementId:'roccalta',role:'levySpear'})).armyId).morale,60);
}
{
  // The slowest regiment sets the pace even when the cavalry came first.
  const m=fresh();
  ok(C.march(m,{armyId:'azure-host',to:'pratolungo'}));
  const k=ok(C.recruit(m,{settlementId:'roccalta',role:'knight'}));
  assert.equal(C.armySpeedPoints(m,C.army(m,k.armyId)),80);
  assert.equal(ok(C.recruit(m,{settlementId:'roccalta',role:'levySpear'})).armyId,k.armyId);
  assert.deepEqual(C.army(m,k.armyId).regiments.map(g=>g.role),['knight','levySpear']);
  assert.equal(C.armySpeedPoints(m,C.army(m,k.armyId)),40);
  assert.equal(C.dailyFood(m,C.army(m,k.armyId)),10,'ceil((10*60+20*20)/100)');
  checkValid(m);
}

// ---------------------------------------------------------------- T4 march, arrival, invasion alerts, re-orders
s=fresh();
assert.deepEqual(ok(C.march(s,{armyId:'azure-host',to:'guadonero'})),{ok:true,path:['pratolungo','guadonero'],eta:6});
assert.equal(ev(s.events,'march-ordered').length,1);
assert.deepEqual(s.events.at(-1),{seq:2,day:1,type:'march-ordered',armyId:'azure-host',path:['pratolungo','guadonero'],eta:6});
ok(C.advance(s,2));
assert.equal(A(s).regionId,'altopiano');
assert.equal(C.eta(s,'azure-host'),4);
ok(C.advance(s,1));
assert.equal(A(s).regionId,'pratolungo');
assert.equal(s.day,4);
assert.deepEqual(A(s).order,{type:'march',path:['guadonero'],progress:20},'the leftover (120-100) carries over to the next leg');
assert.equal(C.eta(s,'azure-host'),3,'ceil((120-20)/40)');
r=ok(C.advance(s,3));
assert.equal(A(s).regionId,'guadonero');
assert.equal(A(s).order,null);
assert.equal(C.eta(s,'azure-host'),0);
assert.deepEqual(ev(r.events,'movement-arrived').map(bare),[{type:'movement-arrived',armyId:'azure-host',factionId:'azure',regionId:'guadonero'}]);
let inv=ev(r.events,'region-invaded');
assert.equal(inv.length,1);
assert.deepEqual({...inv[0],seq:0,day:0},{seq:0,day:0,type:'region-invaded',regionId:'guadonero',settlementId:'torreguado',
  ownerFactionId:'crimson',invaderFactionId:'azure',armyId:'azure-host'});
r=ok(C.advance(s,5));
assert.equal(ev(r.events,'region-invaded').length,0,'staying does not renew the alert');
const second=C.army(s,ok(C.recruit(s,{settlementId:'borgoprati',role:'levySpear'})).armyId);
assert.equal(C.provisionCapacity(s,second),48);
assert.equal(ok(C.resupply(s,{armyId:second.id})).loaded,48);
assert.deepEqual(bare(s.events.at(-1)),{type:'army-resupplied',armyId:second.id,settlementId:'borgoprati',loaded:48});
ok(C.march(s,{armyId:second.id,to:'guadonero'}));
r=ok(C.advance(s,3));
assert.equal(second.regionId,'guadonero');
assert.equal(ev(r.events,'region-invaded').length,0,'reinforcing an ongoing invasion is not a new one');
ok(C.march(s,{armyId:'azure-host',to:'pratolungo'}));
ok(C.march(s,{armyId:second.id,to:'pratolungo'}));
r=ok(C.advance(s,3));
assert.equal(A(s).regionId,'pratolungo');
assert.equal(second.regionId,'pratolungo');
ok(C.march(s,{armyId:'azure-host',to:'guadonero'}));
r=ok(C.advance(s,3));
assert.equal(A(s).regionId,'guadonero');
assert.equal(ev(r.events,'region-invaded').length,1,'leaving and coming back later is a new invasion');
inv=ev(s.events,'region-invaded');
assert.equal(inv.length,2);
assert.ok(inv.every(e=>e.regionId==='guadonero'),'no alert for own regions');
checkValid(s);
// Progress on the first leg survives a re-order along the same leg, is reset otherwise and lost on halt.
s=fresh();
ok(C.march(s,{armyId:'azure-host',to:'guadonero'}));
ok(C.advance(s,2));
assert.equal(A(s).order.progress,80);
r=ok(C.march(s,{armyId:'azure-host',to:'pratolungo'}));
assert.equal(A(s).order.progress,80);
assert.equal(r.eta,1);
assert.deepEqual(bare(s.events.at(-1)),{type:'march-ordered',armyId:'azure-host',path:['pratolungo'],eta:1});
r=ok(C.march(s,{armyId:'azure-host',to:'selvascura'}));
assert.deepEqual(r.path,['selvascura']);
assert.equal(A(s).order.progress,0);
assert.equal(r.eta,3);
ok(C.advance(s,1));
assert.equal(A(s).order.progress,40);
assert.deepEqual(ok(C.halt(s,{armyId:'azure-host',factionId:'azure'})),{ok:true});
assert.equal(A(s).regionId,'altopiano');
assert.equal(A(s).order,null);
assert.deepEqual(bare(s.events.at(-1)),{type:'army-halted',armyId:'azure-host',factionId:'azure',regionId:'altopiano'});
rejects(s,()=>C.halt(s,{armyId:'azure-host'}),'no-order');
rejects(s,()=>C.halt(s,{armyId:'ghost'}),'unknown-army');
rejects(s,()=>C.march(s,{armyId:'azure-host',to:'altopiano'}),'same-region');
rejects(s,()=>C.march(s,{armyId:'azure-host',to:'atlantide'}),'unknown-region');
rejects(s,()=>C.march(s,{armyId:'ghost',to:'pratolungo'}),'unknown-army');
rejects(s,()=>C.march(s,{armyId:'azure-host',to:'pratolungo',factionId:'crimson'}),'not-owner');
rejects(s,()=>C.halt(s,{armyId:'crimson-host',factionId:'azure'}),'not-owner');
rejects(s,()=>C.resupply(s,{armyId:'azure-host',factionId:'crimson'}),'not-owner');
rejects(s,()=>C.resupply(s,{armyId:'azure-host'}),'nothing-to-load');
rejects(s,()=>C.resupply(s,{armyId:'ghost'}),'unknown-army');
ok(C.march(s,{armyId:'azure-host',to:'selvascura'}));
ok(C.advance(s,3));
assert.equal(A(s).regionId,'selvascura');
assert.equal(ev(s.events,'region-invaded').length,0,'entering an own region is not an invasion');
checkValid(s);

// ---------------------------------------------------------------- T5 food from the own granary, then provisions
s=fresh();
ok(C.advance(s,1));
assert.equal(S(s,'roccalta').stock.food,2990);
assert.equal(A(s).provisions,120);
assert.equal(A(s).morale,100);
ok(C.march(s,{armyId:'azure-host',to:'guadonero'}));
ok(C.advance(s,6));
assert.equal(A(s).regionId,'guadonero');
assert.equal(S(s,'roccalta').stock.food,2960);
assert.equal(S(s,'borgoprati').stock.food,1170);
assert.equal(A(s).provisions,120,'own granaries feed the army on the way');
assert.equal(s.rng.state,42,'no randomness while fed');
ok(C.advance(s,12));
assert.equal(A(s).provisions,0);
assert.equal(A(s).hungryDays,0);
assert.equal(A(s).morale,100);
assert.equal(s.rng.state,42);
rejects(s,()=>C.resupply(s,{armyId:'azure-host'}),'no-own-settlement');
checkValid(s);
{
  // Morale recovery on a fed day: fedMoraleGain away from own land, restMoraleGain at home; both overridable.
  const moraleAfterOneDay=(regionId,over)=>{
    const d=D();d.armies[0].regionId=regionId;d.armies[0].morale=50;
    const x=C.newCampaign(d,{seed:42,config:over});
    ok(C.advance(x,1));
    assert.equal(A(x).hungryDays,0);
    return A(x).morale;
  };
  assert.equal(moraleAfterOneDay('guadonero',{}),51,'fed in enemy land: +1');
  assert.equal(moraleAfterOneDay('guadonero',{fedMoraleGain:2}),52);
  assert.equal(moraleAfterOneDay('altopiano',{}),55,'fed at home: +5');
  assert.equal(moraleAfterOneDay('altopiano',{restMoraleGain:3}),53);
  assert.equal(moraleAfterOneDay('altopiano',{restMoraleGain:3,fedMoraleGain:20}),53,'rest replaces the fed gain');
}

// ---------------------------------------------------------------- T6 hunger and attrition (continues T5)
r=ok(C.advance(s,1));
assert.equal(A(s).hungryDays,1);
assert.equal(A(s).morale,90);
assert.equal(ev(r.events,'army-starving').length,1);
assert.deepEqual(ev(r.events,'army-starving').map(bare),[{type:'army-starving',armyId:'azure-host',factionId:'azure',regionId:'guadonero'}]);
const men=C.armyMen(A(s));
assert.ok(men>=47&&men<=50,'attrition of at most one man per regiment: '+men);
assert.notEqual(s.rng.state,42,'fractional losses draw from the seeded rng');
A(s).regiments.forEach((g,i)=>assert.ok([[19,20],[14,15],[14,15]][i].includes(g.men),'regiment '+i+' men '+g.men));
r=ok(C.advance(s,2));
assert.equal(A(s).morale,70);
assert.equal(ev(r.events,'army-starving').length,0,'one starving alert per hungry spell');
ok(C.march(s,{armyId:'azure-host',to:'pratolungo'}));
r=ok(C.advance(s,3));
assert.equal(A(s).regionId,'pratolungo');
assert.equal(A(s).morale,40,'hunger on the road');
r=ok(C.advance(s,1));
assert.equal(A(s).hungryDays,0,'fed by the Borgo dei Prati granary');
assert.equal(A(s).morale,45);
{
  const granary=S(s,'borgoprati').stock.food,cap=C.provisionCapacity(s,A(s));
  assert.equal(ok(C.resupply(s,{armyId:'azure-host'})).loaded,cap);
  assert.equal(A(s).provisions,cap);
  assert.equal(S(s,'borgoprati').stock.food,granary-cap);
  assert.equal(s.events.at(-1).type,'army-resupplied');
  rejects(s,()=>C.resupply(s,{armyId:'azure-host'}),'nothing-to-load');
}
checkValid(s);
function starving(over,seed=42){
  const d=D();d.armies[0].regionId='guadonero';d.armies[0].provisions=0;
  return C.newCampaign(d,{seed,config:over});
}
s=starving({hungerMoraleLoss:7});
ok(C.advance(s,1));
assert.equal(A(s).morale,93,'hungerMoraleLoss override');
s=starving({hungerMoraleLoss:20});
assert.deepEqual(s.config,{hungerMoraleLoss:20});
ok(C.advance(s,4));
assert.equal(A(s).morale,20);
ok(C.march(s,{armyId:'azure-host',to:'collerosso'}));
r=ok(C.advance(s,1));
assert.equal(s.day,6);
assert.equal(A(s).morale,0);
assert.deepEqual(ev(r.events,'army-exhausted').map(bare),[{type:'army-exhausted',armyId:'azure-host'}]);
assert.equal(A(s).order.progress,0,'an exhausted army does not advance');
rejects(s,()=>C.march(s,{armyId:'azure-host',to:'pratolungo'}),'exhausted');
ok(C.advance(s,3));
assert.equal(A(s).regionId,'guadonero');
assert.deepEqual(A(s).order,{type:'march',path:['collerosso'],progress:0},'the order is kept');
assert.equal(ev(s.events,'army-exhausted').length,1);
assert.equal(ev(s.events,'region-invaded').length,0,'no alert for starting positions');
checkValid(s);
{
  // minMoraleToMarch override: below it march() is refused and an army already marching stops advancing.
  const d=D();d.armies[0].regionId='guadonero';d.armies[0].provisions=0;d.armies[0].morale=55;
  const x=C.newCampaign(d,{seed:42,config:{minMoraleToMarch:50}});
  ok(C.march(x,{armyId:'azure-host',to:'collerosso'}));
  ok(C.advance(x,1));
  assert.equal(A(x).morale,45);
  assert.equal(A(x).order.progress,0,'45 < 50: no progress');
  rejects(x,()=>C.march(x,{armyId:'azure-host',to:'montevetta'}),'exhausted');
  // maxAdvanceDays override.
  const y=fresh({config:{maxAdvanceDays:5}});
  rejects(y,()=>C.advance(y,6),'invalid-days');
  assert.equal(ok(C.advance(y,5)).days,5);
}
s=starving({hungerLossPerMille:1000});
r=ok(C.advance(s,1));
assert.equal(ev(r.events,'army-destroyed').length,1);
assert.deepEqual({...ev(r.events,'army-destroyed')[0],seq:0,day:0},
  {seq:0,day:0,type:'army-destroyed',armyId:'azure-host',factionId:'azure',regionId:'guadonero',cause:'hunger'});
assert.equal(A(s),null);
assert.deepEqual(s.armies.map(a=>a.id),['crimson-host']);
assert.equal(s.rng.state,42,'whole losses never draw from the rng');
checkValid(s);
{
  const menAfter=seed=>{const x=starving({},seed);ok(C.advance(x,5));return A(x).regiments.map(g=>g.men).join(',');};
  assert.equal(menAfter(7),menAfter(7),'same seed, same losses');
  const outcomes=new Set();
  for(let seed=1;seed<=20;seed++)outcomes.add(menAfter(seed));
  assert.ok(outcomes.size>=2,'the seed drives attrition');
  // Boundary of the fractional loss: a man is lost iff randomInt(s,1000) < remainder.
  const draw=C.randomInt({rng:{seed:42,state:42}},1000);
  for(const [perMille,lost] of [[draw,0],[draw+1,1]]){
    if(perMille<1||perMille>999)continue;
    const d=D();d.armies[0].regionId='guadonero';d.armies[0].provisions=0;d.armies[0].regiments=[{role:'levySpear',men:1}];
    const x=C.newCampaign(d,{seed:42,config:{hungerLossPerMille:perMille}});
    ok(C.advance(x,1));
    assert.equal(A(x)?C.armyMen(A(x)):0,1-lost,'remainder '+perMille+' against draw '+draw);
  }
}

// ---------------------------------------------------------------- T7 contact seam (stand-off while the battle is postponed)
s=fresh();
ok(C.command(s,{type:'march',armyId:'crimson-host',to:'guadonero'}));
assert.equal(ok(C.march(s,{armyId:'azure-host',to:'montevetta'})).eta,9);
r=ok(C.advance(s,5,NO_BATTLE));
assert.equal(C.army(s,'crimson-host').regionId,'guadonero');
assert.ok(ev(r.events,'movement-arrived').some(e=>e.armyId==='crimson-host'));
assert.equal(ev(r.events,'region-invaded').length,0,'own region');
assert.equal(A(s).regionId,'pratolungo');
r=ok(C.advance(s,1,NO_BATTLE));
assert.equal(A(s).regionId,'guadonero');
assert.equal(A(s).order,null,'contact stops the march towards montevetta');
assert.equal(ev(r.events,'region-invaded').length,1);
assert.deepEqual(ev(r.events,'encounter').map(bare),[{type:'encounter',regionId:'guadonero',armyIds:['azure-host','crimson-host']}]);
assert.deepEqual(ev(r.events,'movement-arrived'),[],'contact at the destination is not an arrival');
assert.deepEqual(C.contested(s),[{regionId:'guadonero',terrain:'marsh',
  attacker:{factionId:'azure',armyIds:['azure-host']},defender:{factionId:'crimson',armyIds:['crimson-host']}}]);
{
  const bi=C.battleInput(s,'guadonero');
  assert.deepEqual(Object.keys(bi),['regionId','terrain','attacker','defender'],'no seed: #335 adds randomSeed(s)');
  assert.equal(bi.terrain,'marsh');
  for(const side of [bi.attacker,bi.defender]){
    assert.equal(side.armies.length,1);
    assert.equal(side.armies[0].regiments.length,3);
    for(const g of side.armies[0].regiments)assert.deepEqual(Object.keys(g),['id','role','combatKind','men']);
  }
  assert.deepEqual(bi.attacker.armies[0].regiments[0],{id:'reg-1',role:'levySpear',combatKind:'infantry',men:20});
  assert.equal(bi.defender.factionId,'crimson');
  const snap=J(s);
  bi.attacker.armies[0].regiments[0].men=0;bi.defender.armies[0].morale=0;
  assert.equal(J(s),snap,'battleInput is a deep copy');
  assert.equal(C.battleInput(s,'altopiano'),null);
  // Stub of the #335 interface: battleInput + randomSeed(s) is the whole input. The engine now applies outcomes itself
  // (qa/campaign-battle-regression.cjs); this stub only checks the seed.
  const copy=C.restore(C.serialize(s)),seen=[];
  const stubResolveBattle=input=>{seen.push(input);return {winner:'defender',lossesByRegiment:{},finalMorale:{},retreat:null};};
  const expectedSeed=Math.round(mulberry(copy.rng.state)()*4294967296),nextState=(copy.rng.state+0x6D2B79F5)>>>0;
  const result=stubResolveBattle({...C.battleInput(copy,'guadonero'),seed:C.randomSeed(copy)});
  assert.deepEqual(Object.keys(result),['winner','lossesByRegiment','finalMorale','retreat']);
  assert.equal(seen[0].seed,expectedSeed,'randomSeed is the next mulberry32 draw of the saved state');
  assert.equal(copy.rng.state,nextState,'randomSeed advances the rng by one step');
  assert.equal(J(s),snap,'the stub runs on a restored copy');
  assert.deepEqual(C.validateBattleOutcome(seen[0],C.resolveBattle(seen[0])),[],'the built-in resolver honours the contract');
  // battleInput reports each army's current morale.
  const hurt=C.restore(C.serialize(s));
  C.army(hurt,'azure-host').morale=77;C.army(hurt,'crimson-host').morale=33;
  checkValid(hurt);
  const hb=C.battleInput(hurt,'guadonero');
  assert.deepEqual([hb.attacker.armies[0].morale,hb.defender.armies[0].morale],[77,33]);
}
const menBefore=s.armies.map(C.armyMen);
r=ok(C.advance(s,3,NO_BATTLE));
assert.equal(ev(r.events,'encounter').length,0,'one encounter per contact, not per day');
assert.deepEqual(s.armies.map(C.armyMen),menBefore,'postponed battle: no losses');
ok(C.march(s,{armyId:'azure-host',to:'pratolungo'}));
ok(C.advance(s,3,NO_BATTLE));
assert.equal(A(s).regionId,'pratolungo');
assert.deepEqual(C.contested(s),[]);
checkValid(s);
{
  // Two armies of the same faction entering the same contested region on the same day: one alert, one encounter.
  const m=fresh();
  const x=ok(C.recruit(m,{settlementId:'borgoprati',role:'levySpear'})).armyId;
  ok(C.march(m,{armyId:'azure-host',to:'pratolungo'}));
  ok(C.march(m,{armyId:'crimson-host',to:'guadonero'}));
  ok(C.advance(m,4));
  assert.equal(A(m).regionId,'pratolungo');
  assert.equal(C.army(m,'crimson-host').regionId,'guadonero');
  ok(C.march(m,{armyId:'azure-host',to:'guadonero'}));
  ok(C.march(m,{armyId:x,to:'guadonero'}));
  const q=ok(C.advance(m,3,NO_BATTLE));
  assert.deepEqual(m.armies.map(a=>[a.id,a.regionId,a.order]),[['azure-host','guadonero',null],['crimson-host','guadonero',null],[x,'guadonero',null]]);
  assert.equal(ev(q.events,'region-invaded').length,1,'same-day reinforcement is the same invasion');
  assert.equal(ev(q.events,'encounter').length,1,'one encounter per region per day');
  assert.deepEqual(ev(q.events,'encounter')[0].armyIds,['azure-host','crimson-host',x],'every army present after the movement');
  assert.deepEqual(C.contested(m)[0].attacker.armyIds,['azure-host',x]);
  checkValid(m);
}

{
  // Movement never depends on the order of s.armies: contact is checked only against armies that hold their region for
  // the whole phase (no leg completed today), so armies moving on the same day never stop each other.
  const canon=x=>({armies:x.armies.map(a=>[a.id,a.regionId,J(a.order),a.morale,a.provisions,J(a.regiments.map(g=>[g.role,g.men]))]).sort(),
    contested:J(C.contested(x)),settlements:J(x.settlements),rng:J(x.rng)});
  const canonEvents=list=>list.map(e=>e.type==='region-invaded'?[e.type,e.regionId,e.invaderFactionId].join('|'):
    e.type==='encounter'?[e.type,e.regionId,[...e.armyIds].sort().join(',')].join('|'):
    [e.type,e.armyId,e.regionId].join('|')).sort();
  function duel(a,b,days,hooks){
    const runs=[false,true].map(reversed=>{
      const d=D();
      d.armies=[{id:'A',name:'A',factionId:'azure',regionId:a.from,regiments:a.regiments},
        {id:'B',name:'B',factionId:'crimson',regionId:b.from,regiments:b.regiments}];
      if(reversed)d.armies.reverse();
      const x=C.newCampaign(d,{seed:9});
      ok(C.march(x,{armyId:'A',to:a.to}));ok(C.march(x,{armyId:'B',to:b.to}));
      const daily=[];
      for(let i=0;i<days;i++)daily.push(canonEvents(ok(C.advance(x,1,hooks)).events));
      checkValid(x);
      return {x,daily,canon:canon(x)};
    });
    assert.deepEqual(runs[1].daily,runs[0].daily,'same events whatever the army order');
    assert.deepEqual(runs[1].canon,runs[0].canon,'same final state whatever the army order');
    return runs[0];
  }
  const knights=[{role:'knight',men:10}],levies=[{role:'levySpear',men:20}];
  // A passes through Guadonero on the day B leaves it: no contact, A reaches Montevetta.
  let run=duel({from:'pratolungo',to:'montevetta',regiments:knights},{from:'guadonero',to:'collerosso',regiments:levies},6,NO_BATTLE);
  assert.deepEqual([C.army(run.x,'A').regionId,C.army(run.x,'B').regionId],['montevetta','collerosso']);
  assert.ok(run.daily.flat().every(e=>!e.startsWith('encounter')),'no phantom encounter');
  // Same road, opposite directions, same day: they cross without meeting.
  run=duel({from:'pratolungo',to:'guadonero',regiments:levies},{from:'guadonero',to:'pratolungo',regiments:levies},4,NO_BATTLE);
  assert.deepEqual([C.army(run.x,'A').regionId,C.army(run.x,'B').regionId],['guadonero','pratolungo']);
  assert.ok(run.daily.flat().every(e=>!e.startsWith('encounter')));
  assert.equal(run.daily[2].filter(e=>e.startsWith('movement-arrived')).length,2,'both arrive on day 4');
  // A enters Guadonero while B is still on its leg out (accounted there): A stops, B leaves the next day.
  run=duel({from:'pratolungo',to:'montevetta',regiments:knights},{from:'guadonero',to:'pratolungo',regiments:levies},3,NO_BATTLE);
  assert.deepEqual(run.daily[1],['encounter|guadonero|A,B','region-invaded|guadonero|azure']);
  assert.deepEqual(run.daily[2],['movement-arrived|B|pratolungo','region-invaded|pratolungo|crimson']);
  assert.deepEqual([C.army(run.x,'A').regionId,C.army(run.x,'A').order],['guadonero',null]);
  // Both reach the same destination on the same day: both arrive, the region is contested, one encounter.
  run=duel({from:'pratolungo',to:'guadonero',regiments:knights},{from:'collerosso',to:'guadonero',regiments:levies},2,NO_BATTLE);
  assert.deepEqual(run.daily,[[],['encounter|guadonero|A,B','movement-arrived|A|guadonero','movement-arrived|B|guadonero','region-invaded|guadonero|azure']]);
  assert.deepEqual(C.contested(run.x).map(k=>k.regionId),['guadonero']);
}
{
  // Property: with fed armies (no rng draw) reversing s.armies never changes what happens.
  const rand=mulberry(77);
  const pick=list=>list[Math.floor(rand()*list.length)];
  const REGIONS=D().regions.map(x=>x.id),ROLES=Object.keys(C.CONFIG.roles);
  for(let trial=0;trial<25;trial++){
    const armies=Array.from({length:3+Math.floor(rand()*4)},(_,i)=>({id:'q'+i,name:'Q'+i,factionId:pick(['azure','crimson']),
      regionId:pick(REGIONS),regiments:[{role:pick(ROLES),men:10}],provisions:100000}));
    const orders=armies.map(a=>pick(REGIONS.filter(r=>r!==a.regionId)));
    const play=reversed=>{
      const d=D();
      for(const st of d.settlements)st.stock.food=100000;
      d.armies=reversed?armies.slice().reverse():armies.slice();
      const x=C.newCampaign(d,{seed:trial});
      armies.forEach((a,i)=>ok(C.march(x,{armyId:a.id,to:orders[i]})));
      const log=[];
      for(let day=0;day<10;day++)log.push(ok(C.advance(x,1)).events.filter(e=>e.type!=='region-invaded').map(e=>J(bare(e))).sort());
      const side=k=>[k.factionId,[...k.armyIds].sort()];
      return {log,state:J(x.armies.map(a=>[a.id,a.regionId,a.order,a.provisions]).sort()),
        contested:J(C.contested(x).map(k=>[k.regionId,side(k.attacker),side(k.defender)]))};
    };
    const p=play(false),q=play(true);
    const sortIds=list=>list.map(day=>day.map(e=>e.replace(/"armyIds":\[([^\]]*)\]/,(m,ids)=>'"armyIds":['+ids.split(',').sort().join(',')+']')).sort());
    assert.deepEqual(sortIds(q.log),sortIds(p.log),'trial '+trial+': events');
    assert.equal(q.state,p.state,'trial '+trial+': positions');
    assert.equal(q.contested,p.contested,'trial '+trial+': contested');
  }
}

// ---------------------------------------------------------------- T8 victory and defeat
s=fresh();
let t=ok(C.transferSettlement(s,'torreguado','azure'));
assert.equal(ev(t.events,'settlement-transferred')[0].cause,'test');
assert.deepEqual({...t.events[0],seq:0,day:0},{seq:0,day:0,type:'settlement-transferred',settlementId:'torreguado',
  regionId:'guadonero',from:'crimson',to:'azure',cause:'test'});
assert.equal(s.outcome,null);
ok(C.transferSettlement(s,'rocca-rossa','azure'));
assert.equal(s.outcome,null);
assert.equal(ev(s.events,'settlement-transferred').length,2);
ok(C.advance(s,2));
t=ok(C.transferSettlement(s,'vettalta','azure'));
assert.deepEqual(s.outcome,{winnerFactionId:'azure',day:3});
const ended=ev(t.events,'campaign-ended');
assert.equal(ended.length,1);
assert.equal(ended[0].winnerFactionId,'azure');
assert.deepEqual(ended[0].loserFactionIds,['crimson']);
assert.equal(C.outcomeFor(s,'azure'),'victory');
assert.equal(C.outcomeFor(s,'crimson'),'defeat');
assert.equal(C.outcomeFor(s,'viridian'),null);
assert.ok(C.army(s,'crimson-host'),'the loser\'s armies stay, inert');
checkValid(s);
rejects(s,()=>C.advance(s,1),'game-over');
rejects(s,()=>C.recruit(s,{settlementId:'roccalta',role:'levySpear'}),'game-over');
rejects(s,()=>C.march(s,{armyId:'azure-host',to:'pratolungo'}),'game-over');
rejects(s,()=>C.halt(s,{armyId:'azure-host'}),'game-over');
rejects(s,()=>C.resupply(s,{armyId:'azure-host'}),'game-over');
rejects(s,()=>C.command(s,{type:'recruit',settlementId:'roccalta',role:'levySpear'}),'game-over');
rejects(s,()=>C.transferSettlement(s,'vettalta','crimson'),'game-over');
s=fresh();
for(const id of ['roccalta','borgoprati','castagneto'])ok(C.transferSettlement(s,id,'crimson','annex'));
assert.equal(C.outcomeFor(s,'azure'),'defeat');
assert.equal(C.outcomeFor(s,'crimson'),'victory');
assert.equal(ev(s.events,'settlement-transferred')[0].cause,'annex');
checkValid(s);
s=fresh();
rejects(s,()=>C.transferSettlement(s,'roccalta','azure'),'same-owner');
rejects(s,()=>C.transferSettlement(s,'roccalta','viridian'),'unknown-faction');
rejects(s,()=>C.transferSettlement(s,'atlantide','azure'),'unknown-settlement');
rejects(s,()=>C.command(s,{type:'teleport'}),'unknown-command');
rejects(s,()=>C.command(s,null),'unknown-command');
rejects(s,()=>C.command(s,{type:'transfer',settlementId:'vettalta',toFactionId:'azure'}),'unknown-command');
for(const days of [0,-1,1.5,101,'3',NaN])rejects(s,()=>C.advance(s,days),'invalid-days');
assert.equal(ok(C.advance(s)).days,1,'advance defaults to one day');
checkValid(s);
{
  // The log keeps the newest eventLimit events; advance still returns everything it emitted.
  const m=fresh({config:{eventLimit:2}});
  assert.equal(m.events.length,1);
  ok(C.march(m,{armyId:'azure-host',to:'guadonero'}));
  ok(C.march(m,{armyId:'crimson-host',to:'guadonero'}));
  assert.deepEqual(m.events.map(e=>e.seq),[2,3]);
  const q=ok(C.advance(m,6,NO_BATTLE));
  assert.deepEqual(q.events.map(e=>e.type),['movement-arrived','region-invaded','encounter']);
  assert.deepEqual(m.events.map(e=>e.type),['region-invaded','encounter']);
  assert.equal(m.events.at(-1).seq,m.nextEventSeq-1);
  checkValid(m);
}

// ---------------------------------------------------------------- T9 serialize / restore
const checkpoints=[];
checkpoints.push(['day 1',fresh()]);
s=fresh();ok(C.march(s,{armyId:'azure-host',to:'guadonero'}));ok(C.advance(s,2));
checkpoints.push(['mid-leg',s]);
s=starving({});ok(C.advance(s,3));assert.notEqual(s.rng.state,42);
checkpoints.push(['hunger',s]);
s=fresh();ok(C.march(s,{armyId:'crimson-host',to:'guadonero'}));ok(C.march(s,{armyId:'azure-host',to:'montevetta'}));ok(C.advance(s,6,NO_BATTLE));
assert.equal(C.contested(s).length,1); // postponed: the continuation below (no hooks) fights it after restore
checkpoints.push(['contact',s]);
s=fresh();ok(C.advance(s,4));ok(C.transferSettlement(s,'torreguado','azure'));
checkpoints.push(['after transfer',s]);
s=fresh();for(const id of ['torreguado','rocca-rossa','vettalta'])ok(C.transferSettlement(s,id,'azure'));
checkpoints.push(['after outcome',s]);
const SCRIPT=[
  x=>C.march(x,{armyId:'crimson-host',to:'guadonero'}),
  x=>C.advance(x,5),
  (x,m)=>{const q=C.recruit(x,{settlementId:'vettalta',role:'levySpear'});m.army=q.ok?q.armyId:'crimson-host';return q;},
  (x,m)=>C.march(x,{armyId:m.army,to:'collerosso'}),
  x=>C.advance(x,10),
  (x,m)=>C.resupply(x,{armyId:m.army}),
  x=>C.advance(x,20)
];
for(const [label,a] of checkpoints){
  const plain=C.serialize(a);
  assert.ok(plain,label+': serialize');
  assert.equal(J(plain),J(a));
  const b=C.restore(JSON.stringify(plain));
  assert.deepStrictEqual(b,a,label+': restore(serialize(s)) equals s');
  assert.deepStrictEqual(C.restore(plain),a,label+': restore accepts objects');
  const snap=J(a);
  b.day+=1;b.settlements[0].stock.food+=1;b.armies[0].regiments[0].men+=1;b.events.push({});
  assert.equal(J(a),snap,label+': no shared references');
  const x=C.restore(C.serialize(a)),y=C.restore(C.serialize(a)),mx={},my={};
  SCRIPT.forEach((step,i)=>{
    assert.deepEqual(step(y,my),step(x,mx),label+': same result at step '+i);
    assert.equal(J(y),J(x),label+': identical continuation at step '+i);
  });
  checkValid(x);
}
const baseState=()=>C.serialize(fresh());
const corruptions=[
  ['version 3',x=>{x.version=3;}],
  ['version 0',x=>{x.version=0;}],
  ['schema',x=>{x.schema='x';}],
  ['morale 101',x=>{x.armies[0].morale=101;}],
  ['negative stock',x=>{x.settlements[0].stock.food=-1;}],
  ['float morale',x=>{x.armies[0].morale=1.5;}],
  ['path not adjacent',x=>{x.armies[0].order={type:'march',path:['montevetta'],progress:0};}],
  ['progress >= legCost',x=>{x.armies[0].order={type:'march',path:['pratolungo'],progress:100};}],
  ['unknown role',x=>{x.armies[0].regiments[0].role='dragon';}],
  ['config key',x=>{x.config={foo:1};}],
  ['config value',x=>{x.config={eventLimit:0};}],
  ['config not an object',x=>{x.config=5;}],
  ['disconnected map',x=>{x.roads=x.roads.filter(r=>r.a!=='montevetta'&&r.b!=='montevetta');}],
  ['unknown terrain',x=>{x.regions[0].terrain='lava';}],
  ['two settlements in a region',x=>{x.settlements[1].regionId='altopiano';}],
  ['rng state not uint32',x=>{x.rng.state=-1;}],
  ['event from the future',x=>{x.events[0].day=2;}],
  ['army without regiments',x=>{x.armies[0].regiments=[];}],
  ['duplicate id',x=>{x.armies[1].id='roccalta';}],
  ['duplicate regiment id',x=>{x.armies[1].regiments[0].id='reg-1';}],
  ['events over the limit',x=>{for(let i=0;i<200;i++)x.events.push({seq:x.nextEventSeq++,day:1,type:'army-halted',armyId:'azure-host',factionId:'azure',regionId:'altopiano'});}],
  ['event seq not below nextEventSeq',x=>{x.nextEventSeq=1;}],
  ['inconsistent outcome',x=>{x.outcome={winnerFactionId:'azure',day:1};}],
  ['faction without settlement',x=>{for(const st of x.settlements)st.factionId='azure';}],
  ['extra key',x=>{x.armies[0].cargo=0;}],
  ['missing stock key',x=>{delete x.settlements[0].stock.horses;}],
  ['three factions',x=>{x.factions.push({id:'viridian',name:'V',livery:{main:'#000000',alt:'#ffffff'}});}],
  ['negative hungryDays',x=>{x.armies[0].hungryDays=-1;}],
  ['negative provisions',x=>{x.armies[0].provisions=-1;}],
  ['unknown order type',x=>{x.armies[0].order={type:'raid',path:['pratolungo'],progress:0};}],
  ['capital not boolean',x=>{x.settlements[0].capital='yes';}],
  ['outcome day in the future',x=>{for(const st of x.settlements)st.factionId='azure';x.outcome={winnerFactionId:'azure',day:x.day+1};}],
  ['unknown event type',x=>{x.events[0].type='dragon-sighted';}],
  ['unknown player faction',x=>{x.playerFactionId='viridian';}],
  ['bad scenario id',x=>{x.scenarioId='bad id!';}],
  ['nextId 0',x=>{x.nextId=0;}],
  ['day 0',x=>{x.day=0;x.events=[];}],
  ['road of 0 leagues',x=>{x.roads[0].leagues=0;}],
  ['road over MAX_LEAGUES',x=>{x.roads[0].leagues=100;}],
  ['regiment of 0 men',x=>{x.armies[0].regiments[0].men=0;}],
  ['regiment over MAX_MEN',x=>{x.armies[0].regiments[0].men=C.MAX_MEN+1;}],
  ['garrison over MAX_MEN',x=>{x.settlements[0].garrison[0].men=C.MAX_MEN+1;}],
  ['stock over MAX_STOCK',x=>{x.settlements[0].stock.gold=C.MAX_STOCK+1;}],
  ['config over its range',x=>{x.config={provisionDays:366};}],
  ['livery not a color',x=>{x.factions[0].livery.main='blue';}]
];
{
  // Sanity of the corruption fixtures: each base state is valid and the boundary values just inside are accepted.
  checkValid(baseState());
  for(const mutate of [x=>{x.day=1;x.events=[];},x=>{x.roads[0].leagues=99;},x=>{x.armies[0].regiments[0].men=C.MAX_MEN;},
    x=>{x.settlements[0].stock.gold=C.MAX_STOCK;},x=>{x.config={provisionDays:365};},x=>{x.armies[0].provisions=0;}]){
    const x=baseState();mutate(x);checkValid(x);
  }
}
for(const [label,mutate] of corruptions){
  const x=baseState();mutate(x);
  assert.equal(C.valid(x),false,label+': valid');
  assert.ok(C.validate(x).length>0,label+': validate');
  assert.equal(C.restore(JSON.stringify(x)),null,label+': restore(string)');
  assert.equal(C.restore(x),null,label+': restore(object)');
  assert.equal(C.serialize(x),null,label+': serialize');
}
for(const [label,value] of [['-0',-0],['NaN',NaN],['Infinity',Infinity],['undefined',undefined],['function',()=>1]]){
  const x=baseState();x.armies[0].morale=value; // only hand-built objects can carry these (JSON cannot)
  assert.equal(C.restore(x),null,label+': restore');
  assert.equal(C.serialize(x),null,label+': serialize');
}
for(const raw of [null,undefined,'{','hello','null','[]',42,[],{schema:'conquer.campaign'}])assert.equal(C.restore(raw),null,'restore '+J(raw));
{
  const cyclic=baseState();cyclic.self=cyclic;
  assert.equal(C.restore(cyclic),null,'cyclic objects never throw');
  assert.ok(C.validate(cyclic).length>0);
}

// ---------------------------------------------------------------- T10 continuation fuzz and purity
function mulberry(seed){let a=seed|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const REGION_IDS=[...D().regions.map(x=>x.id),'atlantide'];
const SETTLEMENT_IDS=[...D().settlements.map(x=>x.id),'atlantide'];
const ROLE_IDS=[...Object.keys(C.CONFIG.roles),'dragon'];
const FACTION_ARGS=[undefined,undefined,'azure','crimson','viridian'];
function randomStep(rand,state){
  const pick=list=>list[Math.floor(rand()*list.length)];
  const kind=Math.floor(rand()*6),factionId=pick(FACTION_ARGS),armyId=pick([...state.armies.map(a=>a.id),'ghost']);
  const withFaction=cmd=>factionId===undefined?cmd:{...cmd,factionId};
  if(kind===0)return {cmd:withFaction({type:'recruit',settlementId:pick(SETTLEMENT_IDS),role:pick(ROLE_IDS)})};
  if(kind===1)return {cmd:withFaction({type:'march',armyId,to:pick(REGION_IDS)})};
  if(kind===2)return {cmd:withFaction({type:'halt',armyId})};
  if(kind===3)return {cmd:withFaction({type:'resupply',armyId})};
  return {days:1+Math.floor(rand()*10)};
}
const applyStep=(state,step)=>step.cmd?C.command(state,step.cmd):C.advance(state,step.days);
const stockSum=(state,k)=>state.settlements.reduce((sum,x)=>sum+x.stock[k],0);
const totalMen=state=>state.armies.reduce((sum,a)=>sum+C.armyMen(a),0);
const owners=state=>J(state.settlements.map(x=>x.factionId));
let fuzzCommands=0,fuzzRejections=0;
for(let seed=1;seed<=10;seed++){
  s=C.newCampaign(D(),{seed});
  const rand=mulberry(seed*7919+1),startOwners=owners(s),k=10+seed%30;
  let clone=null;
  for(let i=0;i<60;i++){
    if(i===k){clone=C.restore(C.serialize(s));assert.deepStrictEqual(clone,s);}
    const step=randomStep(rand,s),beforeJson=J(s),prev=JSON.parse(beforeJson);
    const res=applyStep(s,step);
    if(clone){assert.deepEqual(applyStep(clone,step),res);assert.equal(J(clone),J(s),'seed '+seed+' step '+i+': continuation diverged');}
    assert.deepEqual(C.validate(s),[],'seed '+seed+' step '+i+' '+J(step));
    assert.ok(s.day>=prev.day);
    for(const key of C.STOCK_KEYS)assert.ok(stockSum(s,key)<=stockSum(prev,key),'stock '+key+' grew');
    if(step.cmd&&step.cmd.type==='recruit'&&res.ok){
      fuzzCommands++;
      assert.equal(totalMen(s),totalMen(prev)+C.CONFIG.roles[step.cmd.role].size);
    }else assert.ok(totalMen(s)<=totalMen(prev),'men appear only by recruitment');
    for(let e=1;e<s.events.length;e++)assert.ok(s.events[e].seq>s.events[e-1].seq);
    if(!res.ok){
      fuzzRejections++;
      assert.ok(C.REASONS.includes(res.reason),res.reason);
      assert.equal(J(s),beforeJson,'a rejection leaves the state untouched');
    }
  }
  assert.equal(owners(s),startOwners,'no dispatcher command ever changes a settlement owner');
}
assert.ok(fuzzCommands>0&&fuzzRejections>0,'the fuzz exercised both accepted recruits and rejections');
{
  const makeRun=seed=>{const state=C.newCampaign(D(),{seed}),rand=mulberry(seed);return {state,step:()=>applyStep(state,randomStep(rand,state))};};
  const solo=[3,4].map(seed=>{const run=makeRun(seed);for(let i=0;i<60;i++)run.step();return J(run.state);});
  const x=makeRun(3),y=makeRun(4);
  for(let i=0;i<60;i++){x.step();y.step();}
  assert.equal(J(x.state),solo[0],'interleaved campaigns do not share state');
  assert.equal(J(y.state),solo[1]);
}
{
  const saved={random:Math.random,now:Date.now};
  const boom=name=>()=>{throw new Error(name+' used by the campaign engine');};
  Math.random=boom('Math.random');Date.now=boom('Date.now');performance.now=boom('performance.now');
  try{
    s=starving({});
    ok(C.recruit(s,{settlementId:'roccalta',role:'knight'}));
    ok(C.march(s,{armyId:'crimson-host',to:'guadonero'}));
    for(let i=0;i<4;i++)ok(C.advance(s,10));
    assert.equal(s.day,41);
    checkValid(s);
    assert.ok(C.restore(C.serialize(s)));
  }finally{Math.random=saved.random;Date.now=saved.now;delete performance.now;}
  assert.equal(typeof performance.now(),'number');
}

console.log('CAMPAIGN engine: descriptor, recruitment, march, food & attrition, invasion alerts, contact seam, victory/defeat, serialize/restore PASS');
