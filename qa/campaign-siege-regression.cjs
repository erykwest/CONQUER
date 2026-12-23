'use strict';
// CAMPAIGN siege regression (P2-c, issue #336): the abstract campaign siege of march/campaign-engine.js (state v2).
// Pure Node, deterministic, no browser. S0 constants; S1 migration v1 -> v2 on genuine v1 states (qa/campaign-v1-states.cjs);
// S2 blockade, ration and surrender; S3 assault through resolveBattle (auto, hook, external); S4 the battle contract keys
// fortificationPct and settlementId; S5 lifting (withdrawal, relief, starvation); S6 conquer (occupy, sack); S7 validate;
// S8 serialize/restore mid-siege; S9 determinism; S10 fuzz. The complete game is qa/campaign-e2e-regression.cjs.
// Spec: docs/campaign.md, «Assedio di campagna (P2-c, #336)».
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const C=require('../march/campaign-engine.js');
const Sc=require('../march/campaign-scenarios.js');
const V1=require('./campaign-v1-states.cjs');
const engineSrc=fs.readFileSync(path.resolve(__dirname,'..','march/campaign-engine.js'),'utf8');

const D=()=>Sc.get('valle-del-guado');
const J=v=>JSON.stringify(v);
const copy=v=>JSON.parse(J(v));
const ev=(list,t)=>list.filter(e=>e.type===t);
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
function mulberry(seed){let a=seed|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const NO_BATTLE=Object.freeze({resolveBattle:()=>null});
const SG=C.CONFIG.siege;
const HOST=[{role:'levySpear',men:20},{role:'infantry',men:15},{role:'archer',men:15}];
const STRONG=[...HOST,{role:'manAtArms',men:20},{role:'manAtArms',men:20}];
const LEVY=[{role:'levySpear',men:20}];
// A Valle campaign with hand-written armies (provisions 10000 unless given: no besieger hunger in long tests).
function game(armies,{edit,seed=42,config={}}={}){
  const d=D();
  d.armies=armies.map(a=>({name:a.id,regiments:HOST,provisions:10000,...a}));
  if(edit)edit(d);
  const s=C.newCampaign(d,{seed,config});
  assert.ok(s,'custom campaign '+J(C.validateDescriptor(d)));
  return s;
}
// Torre del Guado (guadonero, marsh, crimson, 20 levies, food 700, need 124) besieged on day 1 by the azure army 'b';
// the crimson army 'c' waits at Montevetta (4 days of march from Guadonero).
function torre({b=STRONG,c=HOST,extra=[],edit,config,seed,besiege=true}={}){
  const s=game([{id:'b',factionId:'azure',regionId:'guadonero',regiments:b},{id:'c',factionId:'crimson',regionId:'montevetta',regiments:c},...extra],{edit,config,seed});
  if(besiege)ok(C.besiege(s,{armyId:'b',factionId:'azure'}));
  return s;
}
const T=s=>C.settlement(s,'torreguado');
const men=list=>list.reduce((n,r)=>n+r.men,0);
// Outcome built by hand (forced external results).
function makeOutcome(input,{winner='attacker',retreat=null,loss=()=>0,morale=f=>f.morale}={}){
  const losses=[],fm=[];
  for(const k of ['attacker','defender'])for(const f of input[k].armies){fm.push([f.armyId,morale(f,k)]);for(const g of f.regiments)losses.push([g.id,loss(g,k,f)]);}
  return {winner,lossesByRegiment:Object.fromEntries(losses),finalMorale:Object.fromEntries(fm),retreat};
}
// The assault input offered to the hook on the next day (postponed: the order stays and siege.assaultSeed records the
// offer, the only assault the external path may apply).
function pendingAssault(s){
  let input=null;
  ok(C.advance(s,1,{resolveBattle:i=>{if(i.settlementId)input=i;return null;}}));
  assert.ok(input,'an assault was offered to the hook');
  return input;
}

// ---------------------------------------------------------------- S0 constants
assert.equal(C.VERSION,2);
for(const re of [/Math\.random/,/Date\.now/,/new Date/,/performance\.now/,/\brequire\(/])assert.doesNotMatch(engineSrc,re,'engine must not use '+re);
assertDeepFrozen(SG,'CONFIG.siege');
assert.deepEqual(Object.keys(SG),['civilFoodHundredths','assaultPrepDays','fortificationPct','occupyGarrisonMen','sackPct']);
assert.deepEqual(Object.keys(SG.fortificationPct),['town','capital']);
assert.ok(SG.fortificationPct.capital>=SG.fortificationPct.town&&SG.fortificationPct.town>=100,'capital walls >= town walls >= 100');
assert.ok(SG.fortificationPct.capital<=C.MAX_FORTIFICATION_PCT);
assert.equal(C.MAX_FORTIFICATION_PCT,1000);
for(const k of ['civilFoodHundredths','assaultPrepDays','occupyGarrisonMen','sackPct'])assert.ok(Number.isSafeInteger(SG[k])&&SG[k]>0,k);
assert.ok(SG.sackPct<=100);
assert.deepEqual([...C.SIEGE_STAGES],['blockade','surrendered','stormed']);
assert.deepEqual([...C.LOOT_KEYS],C.STOCK_KEYS.filter(k=>k!=='population'));
for(const k of ['SIEGE_STAGES','LOOT_KEYS','RESERVED_EVENT_TYPES'])assert.ok(Object.isFrozen(C[k]),k+' frozen');
assert.deepEqual([...C.RESERVED_EVENT_TYPES],[]);
const NEW_REASONS=['besieged','no-target','contested','already-besieging','not-besieging','siege-not-ready','assault-pending',
  'already-fallen','not-fallen','invalid-mode','insufficient-men'];
assert.deepEqual(C.REASONS.slice(-NEW_REASONS.length),NEW_REASONS,'#336 reasons appended in order');
assert.equal(new Set(C.REASONS).size,C.REASONS.length);
const NEW_EVENTS=['siege-started','settlement-surrendered','assault-resolved','operation-withdrawn','fief-annexed','raid-resolved'];
assert.deepEqual(C.EVENT_TYPES.slice(-NEW_EVENTS.length),NEW_EVENTS,'#336 events appended in order');
assert.equal(new Set(C.EVENT_TYPES).size,C.EVENT_TYPES.length);
for(const t of ['raid-resolved','siege-started','assault-resolved','operation-withdrawn','fief-annexed'])assert.ok(C.EVENT_TYPES.includes(t),t+' (march.md)');
for(const k of ['besiege','assault','withdraw','conquer','besiegers','siegeFood','assaultInput'])assert.equal(typeof C[k],'function',k+' exported');
// The configurable threshold: overridable within [1, 365], also through the descriptor; the siege table is not.
assert.deepEqual([...C.OVERRIDE_RANGE.surrenderHungerDays],[1,365]);
assert.equal(C.CONFIG.surrenderHungerDays,5);
for(const v of [1,365])assert.equal(C.newCampaign(D(),{config:{surrenderHungerDays:v}}).config.surrenderHungerDays,v);
for(const v of [0,366,1.5,'5'])assert.equal(C.newCampaign(D(),{config:{surrenderHungerDays:v}}),null,'surrenderHungerDays '+J(v));
{
  const d=D();d.config={surrenderHungerDays:365};
  assert.deepEqual(C.validateDescriptor(d),[]);
  assert.equal(C.newCampaign(d).config.surrenderHungerDays,365);
  d.config.surrenderHungerDays=1;
  assert.equal(C.newCampaign(d).config.surrenderHungerDays,1);
  for(const v of [0,366]){
    d.config.surrenderHungerDays=v;
    assert.deepEqual(C.validateDescriptor(d),['config-value: surrenderHungerDays='+v]);
    assert.equal(C.newCampaign(d),null);
  }
  assert.equal(C.newCampaign(D(),{config:{siege:{}}}),null,'CONFIG.siege is never overridden per campaign');
}
// Valle numbers: daily need under blockade and surrender day with the default threshold and the descriptor's stock.
const VALLE_FOOD={roccalta:410,borgoprati:164,castagneto:124,torreguado:124,'rocca-rossa':164,vettalta:410};
const VALLE_SURRENDER={roccalta:12,borgoprati:12,castagneto:11,torreguado:10,'rocca-rossa':12,vettalta:12};
{
  const s=C.newCampaign(D(),{seed:42});
  for(const st of s.settlements)assert.equal(C.siegeFood(s,st.id),VALLE_FOOD[st.id],st.id+' siegeFood');
  assert.equal(C.siegeFood(s,'atlantide'),null);
  for(const st of D().settlements){
    const foe=st.factionId==='azure'?'crimson':'azure',home=D().settlements.find(x=>x.factionId===st.factionId&&x.id!==st.id).regionId;
    const x=game([{id:'b',factionId:foe,regionId:st.regionId},{id:'o',factionId:st.factionId,regionId:home}]);
    ok(C.besiege(x,{armyId:'b',factionId:foe}));
    const start=x.day,food=C.settlement(x,st.id).stock.food;
    let day=null;
    for(let i=0;i<20&&day===null;i++)if(ev(ok(C.advance(x,1)).events,'settlement-surrendered').length)day=x.day-start;
    assert.equal(day,VALLE_SURRENDER[st.id],st.id+' surrender day');
    assert.equal(day,Math.floor(food/VALLE_FOOD[st.id])+C.CONFIG.surrenderHungerDays,st.id+' = fed days + threshold');
    checkValid(x);
  }
}

// ---------------------------------------------------------------- S1 migration v1 -> v2 (genuine v1 states)
assert.equal(V1.format,'conquer.campaign.v1-fixtures');
assert.equal(V1.version,1);
assertDeepFrozen(V1,'v1 fixtures');
assert.deepEqual(V1.states.map(x=>x.id),['day-1','mid-leg','contested-postponed','after-retreat','hunger-trimmed-log','after-transfer','game-over']);
// The v1 -> v2 lift, built here independently of the engine: version 2 and siege:null appended to every settlement.
const lift=v1=>{const x=copy(v1);x.version=2;x.settlements=x.settlements.map(st=>({...st,siege:null}));return x;};
function replay(recipe){
  let s=null;
  for(const step of recipe){
    if(step.op==='new'){s=C.newCampaign(D(),{seed:step.seed,config:step.config?copy(step.config):{}});continue;}
    if(step.op==='command')ok(C.command(s,copy(step.cmd)));
    else if(step.op==='advance')ok(C.advance(s,step.days,step.hooks==='postpone'?NO_BATTLE:undefined));
    else if(step.op==='transferSettlement')ok(C.transferSettlement(s,step.settlementId,step.toFactionId));
    else assert.fail('unknown recipe op '+step.op);
  }
  return s;
}
for(const F of V1.states){
  assert.equal(F.state.version,1,F.id);
  assert.ok(F.state.settlements.every(st=>!Object.hasOwn(st,'siege')),F.id+' is a genuine v1 state');
  const want=lift(F.state);
  const fromString=C.restore(J(F.state)),fromObject=C.restore(F.state);
  assert.equal(J(fromString),J(want),F.id+': migrated state = the independent lift');
  assert.equal(J(fromObject),J(want),F.id+': object path = string path');
  assert.deepEqual(Object.keys(fromString.settlements[0]),['id','name','regionId','factionId','capital','stock','garrison','siege'],F.id+': key order of newCampaign');
  checkValid(fromString);
  // Replaying the recipe on the v2 engine gives the migrated state: without sieges, v2 behaves as v1.
  assert.equal(J(replay(F.recipe)),J(want),F.id+': v2 replay = migrated v1 state');
  if(F.continuation){
    const r=ok(C.advance(fromString,10));
    assert.equal(r.days,10);
    assert.equal(J(fromString),J(lift(F.continuation)),F.id+': v2 continuation = lifted v1 continuation');
  }else{
    assert.ok(fromString.outcome);
    rejects(fromString,()=>C.besiege(fromString,{armyId:'azure-host',factionId:'azure'}),'game-over');
  }
  // The input is never mutated.
  const raw=copy(F.state),before=J(raw);
  C.restore(raw);
  assert.equal(J(raw),before,F.id+': the migration does not mutate its input');
}
{
  // A siege started after the migration works.
  const s=C.restore(V1.states.find(x=>x.id==='mid-leg').state);
  ok(C.advance(s,4));
  assert.equal(C.army(s,'azure-host').regionId,'guadonero');
  ok(C.besiege(s,{armyId:'azure-host',factionId:'azure'}));
  const food=T(s).stock.food;
  ok(C.advance(s,1));
  assert.equal(T(s).stock.food,food-C.siegeFood(s,'torreguado'));
  checkValid(s);
  assert.deepEqual(C.restore(C.serialize(s)),s);
}
{
  // Refusals: not a genuine v1 state, or a version without a migration path.
  const base=()=>copy(V1.states.find(x=>x.id==='contested-postponed').state);
  assert.ok(C.restore(base()));
  const refusals=[
    ['settlements not an array',x=>{x.settlements={};}],
    ['armies not an array',x=>{x.armies=null;}],
    ['events not an array',x=>{x.events='[]';}],
    ['a settlement with siege:null',x=>{x.settlements[0].siege=null;}],
    ['a settlement with a siege',x=>{x.settlements[3].siege={factionId:'azure',startedDay:1,stage:'blockade',hungryDays:0,garrisonMorale:100,assaultOrdered:false,assaultSeed:null};}],
    ['a siege order',x=>{x.armies[0].order={type:'siege',settlementId:'torreguado'};}],
    ['an order of unknown type',x=>{x.armies[0].order={type:'raid',path:['pratolungo'],progress:0};}],
    ['config surrenderHungerDays',x=>{x.config={surrenderHungerDays:5};}],
    ...NEW_EVENTS.map(t=>['event '+t,x=>{x.events[0].type=t;}]),
    ['version 0',x=>{x.version=0;}],
    ['version 3',x=>{x.version=3;}],
    ['version 1.5',x=>{x.version=1.5;}],
    ['version "1"',x=>{x.version='1';}]
  ];
  for(const [label,mutate] of refusals){
    const x=base();mutate(x);
    assert.equal(C.restore(x),null,label+': restore(object)');
    assert.equal(C.restore(J(x)),null,label+': restore(string)');
  }
  // A v2 state relabelled version 1 is refused (it carries siege keys), with or without a siege.
  for(const s of [C.newCampaign(D(),{seed:42}),torre()]){const x=C.serialize(s);x.version=1;assert.equal(C.restore(x),null,'v2 relabelled v1');}
}

// ---------------------------------------------------------------- S2 blockade, ration, surrender
{
  // INVASO alone: an army in an enemy region raises region-invaded; no siege until the besiege order.
  const s=C.newCampaign(D(),{seed:42});
  ok(C.march(s,{armyId:'azure-host',to:'guadonero',factionId:'azure'}));
  const r=ok(C.advance(s,6));
  assert.equal(ev(r.events,'region-invaded').length,1);
  assert.equal(T(s).siege,null);
  assert.deepEqual(C.assaultInput(s,'torreguado'),null);
  assert.deepEqual(C.besiegers(s,'torreguado'),[]);
  // ... and the besiege order turns it into a siege (siege-started, the army's order, the siege object).
  const before=s.events.length;
  assert.deepEqual(ok(C.command(s,{type:'besiege',armyId:'azure-host',factionId:'azure'})),{ok:true,settlementId:'torreguado',joined:false});
  assert.equal(s.events.length,before+1);
  assert.deepEqual(bare(s.events.at(-1)),{type:'siege-started',settlementId:'torreguado',regionId:'guadonero',factionId:'azure',
    ownerFactionId:'crimson',armyId:'azure-host',joined:false});
  assert.deepEqual(C.army(s,'azure-host').order,{type:'siege',settlementId:'torreguado'});
  assert.deepEqual(T(s).siege,{factionId:'azure',startedDay:7,stage:'blockade',hungryDays:0,garrisonMorale:100,assaultOrdered:false,assaultSeed:null});
  assert.equal(C.eta(s,'azure-host'),0,'eta of a siege order');
  checkValid(s);
}
{
  // besiege rejections, in order, each leaving the state untouched.
  const d0=game([{id:'b',factionId:'azure',regionId:'guadonero'},{id:'c',factionId:'crimson',regionId:'montevetta'}]);
  let s=copy(d0);
  rejects(s,()=>C.besiege(s,{armyId:'ghost',factionId:'azure'}),'unknown-army');
  rejects(s,()=>C.besiege(s,{armyId:'b',factionId:'crimson'}),'not-owner');
  rejects(s,()=>C.besiege(s,{armyId:'c',factionId:'azure'}),'not-owner'); // not-owner comes before no-target
  rejects(s,()=>C.besiege(s,{armyId:'c',factionId:'crimson'}),'no-target'); // own settlement
  rejects(s,()=>C.command(s,{type:'besiege',armyId:'c'}),'no-target');
  {
    // A region without a settlement is no target either.
    const x=game([{id:'b',factionId:'azure',regionId:'selvascura'},{id:'c',factionId:'crimson',regionId:'montevetta'}],
      {edit:d=>{d.settlements=d.settlements.filter(st=>st.id!=='castagneto');}});
    rejects(x,()=>C.besiege(x,{armyId:'b'}),'no-target');
  }
  ok(C.besiege(s,{armyId:'b',factionId:'azure'}));
  rejects(s,()=>C.besiege(s,{armyId:'b',factionId:'azure'}),'already-besieging');
  // contested (a postponed relief battle): before already-besieging; an own army in its own region is still no-target.
  ok(C.march(s,{armyId:'c',to:'guadonero',factionId:'crimson'}));
  ok(C.advance(s,4,NO_BATTLE));
  assert.equal(C.army(s,'c').regionId,'guadonero');
  assert.equal(C.contested(s).length,1);
  rejects(s,()=>C.besiege(s,{armyId:'b',factionId:'azure'}),'contested');
  rejects(s,()=>C.besiege(s,{armyId:'c',factionId:'crimson'}),'no-target');
  checkValid(s);
  // game-over comes first.
  s=C.newCampaign(D(),{seed:42});
  for(const id of ['torreguado','rocca-rossa','vettalta'])ok(C.transferSettlement(s,id,'azure'));
  rejects(s,()=>C.besiege(s,{armyId:'ghost'}),'game-over');
}
{
  // Joining: a second army of the faction joins (joined:true) and replaces its march order (progress lost).
  const s=torre({extra:[{id:'b2',factionId:'azure',regionId:'guadonero',regiments:LEVY}]});
  ok(C.march(s,{armyId:'b2',to:'montevetta',factionId:'azure'}));
  ok(C.advance(s,1));
  assert.equal(C.army(s,'b2').order.progress,40);
  assert.equal(C.eta(s,'b2'),3);
  assert.deepEqual(C.besiege(s,{armyId:'b2',factionId:'azure'}),{ok:true,settlementId:'torreguado',joined:true});
  assert.deepEqual(C.army(s,'b2').order,{type:'siege',settlementId:'torreguado'});
  assert.equal(s.events.at(-1).joined,true);
  assert.deepEqual(C.besiegers(s,'torreguado'),['b','b2']);
  assert.equal(T(s).siege.startedDay,1,'joining keeps the siege');
  // Armies of the faction merely present do not besiege.
  const x=torre({extra:[{id:'b3',factionId:'azure',regionId:'guadonero',regiments:LEVY}]});
  assert.deepEqual(C.besiegers(x,'torreguado'),['b']);
  checkValid(s);checkValid(x);
}
{
  // The daily ration (= siegeFood) from the settlement's own granary; hunger; surrender at the threshold and not before.
  const s=torre(),garrison=copy(T(s).garrison);
  const need=C.siegeFood(s,'torreguado');
  assert.equal(need,124);
  const r=ok(C.advance(s,1));
  assert.deepEqual(r.events,[],'no daily siege event');
  assert.equal(T(s).stock.food,700-need);
  assert.equal(T(s).siege.hungryDays,0);
  ok(C.advance(s,4));
  assert.equal(T(s).stock.food,700-5*need);
  assert.deepEqual(T(s).siege,{factionId:'azure',startedDay:1,stage:'blockade',hungryDays:0,garrisonMorale:100,assaultOrdered:false,assaultSeed:null});
  ok(C.advance(s,1)); // partial day: 80 left of 124
  assert.equal(T(s).stock.food,0);
  assert.equal(T(s).siege.hungryDays,1);
  assert.equal(T(s).siege.garrisonMorale,100-C.CONFIG.hungerMoraleLoss);
  ok(C.advance(s,3));
  assert.deepEqual([T(s).siege.stage,T(s).siege.hungryDays,T(s).siege.garrisonMorale],['blockade',4,60],'not before the threshold');
  const q=ok(C.advance(s,1));
  assert.equal(s.day,11);
  assert.deepEqual(q.events.map(bare),[{type:'settlement-surrendered',settlementId:'torreguado',regionId:'guadonero',factionId:'azure',
    ownerFactionId:'crimson',cause:'hunger',hungryDays:5}]);
  assert.deepEqual(T(s).siege,{factionId:'azure',startedDay:1,stage:'surrendered',hungryDays:5,garrisonMorale:50,assaultOrdered:false,assaultSeed:null});
  assert.equal(T(s).factionId,'crimson','a surrender never changes the owner');
  assert.deepEqual(T(s).garrison,garrison,'the garrison stays, disarmed');
  // Nothing happens while fallen: no ration, no hunger.
  const fallen=J(T(s));
  ok(C.advance(s,5));
  assert.equal(J(T(s)),fallen);
  checkValid(s);
}
{
  // Rounding of the ration: ceil of the hundredths. 3 levies (60) + 1 household (200) = 260 -> 3 a day; 1 levy alone,
  // no population (20) -> 1 a day; and the day's ration eaten is that value.
  const at=(garrison,population)=>torre({edit:d=>{d.settlements[3].garrison=garrison;d.settlements[3].stock.population=population;}});
  assert.equal(C.siegeFood(at([{role:'levySpear',men:3}],1),'torreguado'),3);
  const s=at([{role:'levySpear',men:1}],0);
  assert.equal(C.siegeFood(s,'torreguado'),1);
  ok(C.advance(s,1));
  assert.equal(T(s).stock.food,700-1);
}
{
  // Boundary: food exactly equal to the ration feeds the day; the next day is hungry.
  const s=torre({edit:d=>{d.settlements[3].stock.food=124;}});
  ok(C.advance(s,1));
  assert.deepEqual([T(s).stock.food,T(s).siege.hungryDays,T(s).siege.garrisonMorale],[0,0,100]);
  ok(C.advance(s,1));
  assert.deepEqual([T(s).stock.food,T(s).siege.hungryDays,T(s).siege.garrisonMorale],[0,1,90]);
}
{
  // A fed day resets hungryDays (food put back by hand: the static stock never grows by itself).
  const s=torre({edit:d=>{d.settlements[3].stock.food=100;}});
  ok(C.advance(s,2));
  assert.equal(T(s).siege.hungryDays,2);
  T(s).stock.food=1000;checkValid(s);
  ok(C.advance(s,1));
  assert.deepEqual([T(s).siege.hungryDays,T(s).stock.food,T(s).siege.garrisonMorale],[0,876,80],'fed: hungry days reset, morale kept');
}
for(const [threshold,day] of [[1,7],[5,11],[365,null]]){
  // The configurable threshold: fed 5 days (700/124), then hungry until hungryDays reaches it.
  const s=torre({config:{surrenderHungerDays:threshold}});
  let surrendered=null;
  for(let i=0;i<40&&surrendered===null;i++)if(ev(ok(C.advance(s,1)).events,'settlement-surrendered').length)surrendered=s.day;
  assert.equal(surrendered,day,'threshold '+threshold);
  if(day===null)assert.deepEqual([T(s).siege.stage,T(s).siege.hungryDays,T(s).siege.garrisonMorale],['blockade',35,0]);
  checkValid(s);
}
{
  // The hungerMoraleLoss override shows in the garrison morale of assaultInput.
  const s=torre({config:{hungerMoraleLoss:7},edit:d=>{d.settlements[3].stock.food=0;}});
  ok(C.advance(s,2));
  assert.equal(C.assaultInput(s,'torreguado').defender.armies[0].morale,86);
  // ... and startMorale is the garrison morale of a new siege.
  const x=torre({config:{startMorale:60}});
  assert.equal(T(x).siege.garrisonMorale,60);
}
{
  // Without a siege nobody eats from a settlement but its own armies at home: 30 days leave every stock unchanged except
  // the granaries of Roccalta and Vettalta, where the two hosts rest.
  const s=C.newCampaign(D(),{seed:42}),start=copy(s.settlements);
  ok(C.advance(s,30));
  s.settlements.forEach((st,i)=>{
    const want={...start[i].stock};
    if(st.id==='roccalta'||st.id==='vettalta')want.food-=30*10;
    assert.deepEqual(st.stock,want,st.id);
  });
}
{
  // The closed granary: the owner's relief army in a contested besieged region eats its provisions, not the granary;
  // recruit, resupply and transferSettlement are refused with 'besieged' (after their earlier guards).
  const s=torre({c:LEVY,edit:d=>{d.armies[1].provisions=50;}});
  ok(C.march(s,{armyId:'c',to:'guadonero',factionId:'crimson'}));
  ok(C.advance(s,4,NO_BATTLE));
  assert.equal(C.contested(s).length,1);
  const food=T(s).stock.food,prov=C.army(s,'c').provisions,hungry=T(s).siege.hungryDays;
  ok(C.advance(s,1,NO_BATTLE));
  assert.equal(C.army(s,'c').provisions,prov-C.dailyFood(s,C.army(s,'c')),'the owner eats its provisions');
  assert.equal(T(s).stock.food,food,'no ration while the region is contested, and the granary is closed');
  assert.equal(T(s).siege.hungryDays,hungry);
  rejects(s,()=>C.recruit(s,{settlementId:'torreguado',role:'levySpear',factionId:'azure'}),'not-owner');
  rejects(s,()=>C.recruit(s,{settlementId:'torreguado',role:'levySpear',factionId:'crimson'}),'besieged');
  rejects(s,()=>C.recruit(s,{settlementId:'torreguado',role:'dragon'}),'besieged');
  rejects(s,()=>C.resupply(s,{armyId:'b',factionId:'azure'}),'no-own-settlement');
  rejects(s,()=>C.resupply(s,{armyId:'c',factionId:'crimson'}),'besieged');
  rejects(s,()=>C.transferSettlement(s,'torreguado','crimson'),'same-owner');
  rejects(s,()=>C.transferSettlement(s,'torreguado','azure'),'besieged');
  checkValid(s);
}
{
  // An ungarrisoned settlement surrenders at once ('undefended'): no ration that day.
  const s=torre({edit:d=>{d.settlements[3].garrison=[];}});
  const q=ok(C.advance(s,1));
  assert.deepEqual(q.events.map(bare),[{type:'settlement-surrendered',settlementId:'torreguado',regionId:'guadonero',factionId:'azure',
    ownerFactionId:'crimson',cause:'undefended',hungryDays:0}]);
  assert.equal(T(s).stock.food,700);
  assert.equal(C.assaultInput(s,'torreguado'),null);
}

// ---------------------------------------------------------------- S3 assault
{
  const s=torre();
  rejects(s,()=>C.assault(s,{armyId:'ghost'}),'unknown-army');
  rejects(s,()=>C.assault(s,{armyId:'b',factionId:'crimson'}),'not-owner');
  rejects(s,()=>C.assault(s,{armyId:'c',factionId:'crimson'}),'not-besieging');
  rejects(s,()=>C.assault(s,{armyId:'b',factionId:'azure'}),'siege-not-ready'); // day 1 < 1 + 2
  ok(C.advance(s,1));
  rejects(s,()=>C.command(s,{type:'assault',armyId:'b',factionId:'azure'}),'siege-not-ready');
  ok(C.advance(s,1));
  // assaultInput: exactly the documented keys and forces.
  const plan=C.assaultInput(s,'torreguado');
  assert.deepEqual(Object.keys(plan),['regionId','terrain','settlementId','fortificationPct','attacker','defender']);
  assert.deepEqual(plan.attacker,{factionId:'azure',armies:[{armyId:'b',morale:C.army(s,'b').morale,
    regiments:C.army(s,'b').regiments.map(r=>({id:r.id,role:r.role,combatKind:C.CONFIG.roles[r.role].combatKind,men:r.men}))}]});
  assert.deepEqual(plan.defender,{factionId:'crimson',armies:[{armyId:'torreguado',morale:100,
    regiments:T(s).garrison.map(r=>({id:r.id,role:r.role,combatKind:C.CONFIG.roles[r.role].combatKind,men:r.men}))}]});
  assert.deepEqual([plan.regionId,plan.terrain,plan.settlementId,plan.fortificationPct],['guadonero','marsh','torreguado',SG.fortificationPct.town]);
  assert.equal(Object.hasOwn(plan,'neutral'),false);
  assert.deepEqual(C.validateBattleInput({...plan,seed:1}),[]);
  plan.attacker.armies[0].morale=0;
  assert.notEqual(C.assaultInput(s,'torreguado').attacker.armies[0].morale,0,'assaultInput is a deep copy');
  assert.deepEqual(C.assault(s,{armyId:'b',factionId:'azure'}),{ok:true,resolvesOnDay:4});
  assert.equal(T(s).siege.assaultOrdered,true);
  rejects(s,()=>C.assault(s,{armyId:'b',factionId:'azure'}),'assault-pending');
  checkValid(s);
  // The seed seen by a spy hook is the next draw of s.rng (one draw per resolution: the ration draws nothing).
  const probe={rng:{seed:0,state:s.rng.state}},want=C.randomSeed(probe);
  let seen=null;
  const x=copy(s);
  const r=ok(C.advance(s,1,{resolveBattle:i=>{seen=i;return undefined;}}));
  assert.equal(seen.seed,want);
  assert.equal(s.rng.state,probe.rng.state,'exactly one draw');
  assert.deepEqual(Object.keys(seen),['regionId','terrain','settlementId','fortificationPct','attacker','defender','seed']);
  // Stormed: losses of both sides, garrison morale = finalMorale, retreat ignored, owner unchanged.
  const out=C.resolveBattle(seen);
  assert.equal(out.winner,'attacker');
  assert.equal(out.retreat,'defender');
  const a=ev(r.events,'assault-resolved')[0];
  const sum=(side,f)=>side.armies.reduce((n,force)=>n+force.regiments.reduce((m,g)=>m+f(g),0),0);
  assert.deepEqual(bare(a),{type:'assault-resolved',settlementId:'torreguado',regionId:'guadonero',terrain:'marsh',seed:want,source:'auto',
    result:'stormed',winner:'attacker',fortificationPct:200,factionId:'azure',ownerFactionId:'crimson',armyIds:['b'],
    attackerMen:sum(seen.attacker,g=>g.men),garrisonMen:20,attackerLosses:sum(seen.attacker,g=>out.lossesByRegiment[g.id]),
    garrisonLosses:sum(seen.defender,g=>out.lossesByRegiment[g.id])});
  assert.deepEqual(r.events.map(e=>e.type),['assault-resolved']);
  assert.deepEqual(T(s).garrison,seen.defender.armies[0].regiments.map(g=>({id:g.id,role:g.role,men:g.men-out.lossesByRegiment[g.id]})).filter(g=>g.men>0));
  assert.deepEqual(C.army(s,'b').regiments,seen.attacker.armies[0].regiments.map(g=>({id:g.id,role:g.role,men:g.men-out.lossesByRegiment[g.id]})));
  assert.equal(C.army(s,'b').morale,out.finalMorale.b);
  assert.deepEqual(T(s).siege,{factionId:'azure',startedDay:1,stage:'stormed',hungryDays:0,garrisonMorale:out.finalMorale.torreguado,assaultOrdered:false,assaultSeed:null});
  assert.deepEqual([C.army(s,'b').regionId,C.army(s,'b').order.type,T(s).factionId],['guadonero','siege','crimson'],'retreat ignored, owner unchanged');
  rejects(s,()=>C.assault(s,{armyId:'b',factionId:'azure'}),'already-fallen');
  checkValid(s);
  // Postponed (hook null): the order stays, the rng stream is the automatic one; applied at once it gives the
  // automatic state except for the source.
  const input=pendingAssault(x);
  assert.equal(x.rng.state,s.rng.state,'the seed is drawn even when the assault is postponed');
  assert.equal(T(x).siege.assaultOrdered,true);
  assert.equal(input.seed,want);
  assert.equal(T(x).siege.assaultSeed,want,'the postponed offer is recorded');
  checkValid(x);
  const y=copy(x);
  const applied=ok(C.applyBattle(x,{input,outcome:C.resolveBattle(input)}));
  assert.equal(T(x).siege.assaultSeed,null,'the offer is consumed');
  assert.deepEqual(applied.events.map(e=>({...bare(e),source:'auto'})),ev(r.events,'assault-resolved').map(bare));
  const sourceless=v=>J(v).replace(/"source":"(auto|external)"/g,'"source":""');
  assert.equal(sourceless(x),sourceless(s),'postponed then applied = automatic, source aside');
  ok(C.command(y,{type:'battle-outcome',input,outcome:C.resolveBattle(input)}));
  assert.equal(J(y),J(x),'the battle-outcome command = applyBattle');
  // A postponed assault is retried the next day with a new seed.
  const z=torre();ok(C.advance(z,2));ok(C.assault(z,{armyId:'b'}));
  const i1=pendingAssault(z),i2=pendingAssault(z);
  assert.notEqual(i1.seed,i2.seed);
  assert.equal(T(z).siege.assaultOrdered,true);
  // The newer offer replaces the older one: only its seed is accepted by the external path.
  assert.equal(T(z).siege.assaultSeed,i2.seed);
  rejects(z,()=>C.applyBattle(z,{input:i1,outcome:C.resolveBattle(i1)}),'stale-battle');
  ok(C.advance(z,1));
  assert.equal(T(z).siege.stage,'stormed');
}
{
  // Repulsed: a weak besieger loses, stays at its lines; the blockade goes on and a new assault may be ordered at once.
  const s=torre({b:LEVY});
  ok(C.advance(s,2));ok(C.assault(s,{armyId:'b'}));
  const r=ok(C.advance(s,1));
  const a=ev(r.events,'assault-resolved')[0];
  assert.deepEqual([a.result,a.winner],['repulsed','defender']);
  assert.deepEqual([T(s).siege.stage,T(s).siege.assaultOrdered,C.army(s,'b').order.type],['blockade',false,'siege']);
  assert.ok(T(s).siege.garrisonMorale>100-1,'the winning garrison keeps its morale');
  ok(C.assault(s,{armyId:'b'}));
  checkValid(s);
}
{
  // contested and already-fallen take precedence over the timing guards.
  const s=torre({c:LEVY});
  ok(C.march(s,{armyId:'c',to:'guadonero',factionId:'crimson'}));
  ok(C.advance(s,4,NO_BATTLE));
  rejects(s,()=>C.assault(s,{armyId:'b'}),'contested');
  assert.equal(C.assaultInput(s,'torreguado'),null,'no assault input in a contested region');
  const x=torre({edit:d=>{d.settlements[3].garrison=[];}});
  ok(C.advance(x,1));
  rejects(x,()=>C.assault(x,{armyId:'b'}),'already-fallen');
}
{
  // Hooks: an invalid outcome rolls the whole advance back byte for byte; a throwing hook too, and rethrows.
  const s=torre();ok(C.advance(s,2));ok(C.assault(s,{armyId:'b'}));
  const before=J(s);
  assert.deepEqual(C.advance(s,3,{resolveBattle:i=>i.settlementId?{winner:'attacker'}:undefined}),{ok:false,reason:'invalid-outcome'});
  assert.equal(J(s),before);
  assert.throws(()=>C.advance(s,2,{resolveBattle:()=>{throw new Error('campal crashed');}}),/campal crashed/);
  assert.equal(J(s),before);
  // A valid hook outcome is applied with source 'hook' (here a draw: repulsed, no winner).
  const r=ok(C.advance(s,1,{resolveBattle:i=>makeOutcome(i,{winner:null})}));
  const a=ev(r.events,'assault-resolved')[0];
  assert.deepEqual([a.source,a.result,a.winner,T(s).siege.stage],['hook','repulsed',null,'blockade']);
  checkValid(s);
}
{
  // External path: every rejection of the assault path of applyBattle, in order.
  const s=torre({extra:[{id:'b2',factionId:'azure',regionId:'guadonero',regiments:LEVY}]});
  ok(C.besiege(s,{armyId:'b2'}));
  ok(C.advance(s,2));ok(C.assault(s,{armyId:'b2'}));
  const input=pendingAssault(s),outcome=C.resolveBattle(input);
  assert.deepEqual(input.attacker.armies.map(f=>f.armyId),['b','b2'],'every besieger fights');
  rejects(s,()=>C.applyBattle(s,{input,outcome,factionId:'azure'}),'not-owner');
  rejects(s,()=>C.applyBattle(s,{input:{...input,regionId:'atlantide'},outcome}),'unknown-region');
  rejects(s,()=>C.applyBattle(s,{input:{...input,settlementId:'atlantide'},outcome}),'unknown-settlement');
  rejects(s,()=>C.applyBattle(s,{input:{...input,settlementId:'vettalta'},outcome}),'unknown-settlement');
  rejects(s,()=>C.applyBattle(s,{input:{...input,settlementId:7},outcome}),'unknown-settlement');
  rejects(s,()=>C.applyBattle(s,{input:{...input,fortificationPct:300},outcome}),'stale-battle');
  {
    const x=copy(input);x.defender.armies[0].morale--;
    rejects(s,()=>C.applyBattle(s,{input:x,outcome}),'stale-battle');
    const y=copy(input);y.attacker.armies[1].regiments.push(y.attacker.armies[0].regiments.pop());
    rejects(s,()=>C.applyBattle(s,{input:y,outcome}),'stale-battle');
    const w=copy(input);delete w.fortificationPct;
    rejects(s,()=>C.applyBattle(s,{input:w,outcome}),'stale-battle');
    // Key order and the order of armies and regiments do not count.
    const v=copy(input);v.attacker.armies.reverse();for(const f of v.attacker.armies)f.regiments.reverse();
    const u=copy(s);ok(C.applyBattle(u,{input:v,outcome}));
    // The seed must be the offered one (siege.assaultSeed): another seed, or none, is not the pending assault.
    rejects(s,()=>C.applyBattle(s,{input:{...input,seed:(input.seed+1)>>>0},outcome}),'stale-battle');
    const n=copy(input);delete n.seed;
    rejects(s,()=>C.applyBattle(s,{input:n,outcome}),'stale-battle');
  }
  rejects(s,()=>C.applyBattle(s,{input,outcome:{...outcome,retreat:'attacker'}}),'invalid-outcome');
  rejects(s,()=>C.applyBattle(s,{input,outcome:{}}),'invalid-outcome');
  const x=copy(s);
  ok(C.applyBattle(s,{input,outcome}));
  assert.equal(ev(s.events,'assault-resolved').at(-1).seed,input.seed,'the seed of the event is the verified offer');
  assert.equal(ev(s.events,'assault-resolved').at(-1).source,'external');
  assert.equal(T(s).siege.stage,'stormed');
  rejects(s,()=>C.applyBattle(s,{input,outcome}),'no-battle'); // stormed: no assault input (the pending offer is consumed too)
  // Annihilated besiegers (external): destroyed, and the siege is lifted with cause 'assault', whatever the winner.
  for(const winner of ['attacker','defender']){
    const y=copy(x);
    const r=ok(C.applyBattle(y,{input,outcome:makeOutcome(input,{winner,loss:(g,k)=>k==='attacker'?g.men:0})}));
    assert.deepEqual(r.events.map(e=>e.type),['assault-resolved','army-destroyed','army-destroyed','operation-withdrawn']);
    assert.deepEqual(r.events.slice(1,3).map(e=>[e.armyId,e.cause]),[['b','battle'],['b2','battle']]);
    assert.deepEqual(bare(r.events[3]),{type:'operation-withdrawn',settlementId:'torreguado',regionId:'guadonero',factionId:'azure',
      ownerFactionId:'crimson',stage:winner==='attacker'?'stormed':'blockade',startedDay:1,cause:'assault'});
    assert.equal(T(y).siege,null);
    assert.equal(T(y).factionId,'crimson');
    checkValid(y);
  }
}
{
  // External path: only an assault that a sieges phase has offered and postponed (siege.assaultSeed) can be applied, so
  // the external path keeps the rules of the assault command (resolved on a later day, after that day's ration, at most
  // one per offer). A weak besieger is repulsed, so the blockade goes on and the assault can be ordered again at once.
  const s=torre({b:LEVY});
  const now=x=>({...C.assaultInput(x,'torreguado'),seed:1});
  const tryApply=x=>{const i=now(x);return C.applyBattle(x,{input:i,outcome:makeOutcome(i,{winner:'defender',loss:(g,k)=>k==='defender'?1:0})});};
  ok(C.advance(s,1));
  assert.ok(C.assaultInput(s,'torreguado'),'the forces exist on day 2');
  rejects(s,()=>tryApply(s),'no-battle'); // in blockade, before assaultPrepDays, no assault ordered
  ok(C.advance(s,1));
  rejects(s,()=>tryApply(s),'no-battle'); // assaultPrepDays reached, still no assault ordered
  assert.deepEqual(ok(C.assault(s,{armyId:'b'})).resolvesOnDay,4);
  rejects(s,()=>tryApply(s),'no-battle'); // ordered on day 3: not offered before the sieges phase of day 4
  {
    // ... not even with the seed the engine will draw next.
    const probe={rng:{seed:0,state:s.rng.state}},i={...C.assaultInput(s,'torreguado'),seed:C.randomSeed(probe)};
    rejects(s,()=>C.applyBattle(s,{input:i,outcome:C.resolveBattle(i)}),'no-battle');
  }
  const food=T(s).stock.food,input=pendingAssault(s);
  assert.deepEqual([s.day,T(s).stock.food,T(s).siege.assaultSeed],[4,food-124,input.seed],'offered on day 4, after the ration');
  const r=ok(C.applyBattle(s,{input,outcome:C.resolveBattle(input)}));
  assert.deepEqual(ev(r.events,'assault-resolved').map(e=>[e.result,e.day]),[['repulsed',4]]);
  assert.deepEqual([T(s).siege.stage,T(s).siege.assaultOrdered,T(s).siege.assaultSeed],['blockade',false,null]);
  // Ordered again at once: the same day it cannot be applied again, whatever the seed (one assault per offer).
  ok(C.assault(s,{armyId:'b'}));
  rejects(s,()=>C.applyBattle(s,{input:{...C.assaultInput(s,'torreguado'),seed:input.seed},outcome:makeOutcome(C.assaultInput(s,'torreguado'))}),'no-battle');
  for(let i=0;i<5;i++)rejects(s,()=>tryApply(s),'no-battle');
  // The next day's offer can; after a restore the input is rebuilt from assaultInput and siege.assaultSeed (#340 seam).
  const next=pendingAssault(s),saved=C.restore(C.serialize(s));
  assert.equal(s.day,5);
  const rebuilt={...C.assaultInput(saved,'torreguado'),seed:T(saved).siege.assaultSeed};
  assert.equal(J(rebuilt),J(next),'the pending assault input is rebuilt from the saved state');
  ok(C.applyBattle(saved,{input:rebuilt,outcome:C.resolveBattle(rebuilt)}));
  ok(C.applyBattle(s,{input:next,outcome:C.resolveBattle(next)}));
  assert.equal(J(saved),J(s));
  assert.equal(ev(s.events,'assault-resolved').length,2,'two offers, two assaults');
  checkValid(s);
}
{
  // A surrender cancels a pending offer: the order and the seed go, and the external outcome is refused.
  const s=torre({b:LEVY,config:{surrenderHungerDays:4},edit:d=>{d.settlements[3].stock.food=0;}});
  ok(C.advance(s,2));ok(C.assault(s,{armyId:'b'}));
  const input=pendingAssault(s);
  assert.deepEqual([T(s).siege.hungryDays,T(s).siege.assaultSeed],[3,input.seed]);
  const r=ok(C.advance(s,1,NO_BATTLE));
  assert.deepEqual(r.events.map(e=>[e.type,e.cause]),[['settlement-surrendered','hunger']]);
  assert.deepEqual([T(s).siege.stage,T(s).siege.assaultOrdered,T(s).siege.assaultSeed],['surrendered',false,null]);
  rejects(s,()=>C.applyBattle(s,{input,outcome:C.resolveBattle(input)}),'no-battle');
  checkValid(s);
}

// ---------------------------------------------------------------- S4 battle contract: fortificationPct and settlementId
{
  const Suite=require('./campaign-battle-suite.cjs');
  const base=()=>({...copy(Suite.inputOf(Suite.SCENARIOS.find(x=>x.id==='garrison-assault'),7)),fortificationPct:300,settlementId:'roccalta'});
  assert.deepEqual(C.validateBattleInput(base()),[]);
  assert.ok(C.resolveBattle(base()));
  const bad=[
    ['fortificationPct 99',x=>{x.fortificationPct=99;},'fortificationPct: integer 100..1000'],
    ['fortificationPct 1001',x=>{x.fortificationPct=1001;},'fortificationPct: integer 100..1000'],
    ['fortificationPct 1.5',x=>{x.fortificationPct=1.5;},'fortificationPct: integer'],
    ['fortificationPct "300"',x=>{x.fortificationPct='300';},'fortificationPct: integer'],
    ['fortificationPct -0',x=>{x.fortificationPct=-0;},'fortificationPct: integer'],
    ['fortificationPct undefined',x=>{x.fortificationPct=undefined;},'fortificationPct: integer'],
    ['fortificationPct on neutral ground',x=>{x.neutral=true;delete x.settlementId;},'fortificationPct: not allowed on neutral ground'],
    ['settlementId on neutral ground',x=>{x.neutral=true;delete x.fortificationPct;},'settlementId: not allowed on neutral ground'],
    ['settlementId invalid',x=>{x.settlementId='bad id!';},'settlementId: invalid'],
    ['settlementId not the defender',x=>{x.settlementId='vettalta';},'settlementId: the defender must be the single force vettalta'],
    ['two defending forces',x=>{x.defender.armies.push({armyId:'d2',morale:100,regiments:[{id:'d2-r1',role:'levySpear',combatKind:'infantry',men:5}]});},
      'settlementId: the defender must be the single force roccalta']
  ];
  for(const [label,mutate,msg] of bad){
    const x=base();mutate(x);
    const errors=C.validateBattleInput(x);
    assert.ok(errors.some(e=>e.startsWith(msg)),label+': '+J(errors));
    assert.equal(C.resolveBattle(x),null,label+': resolveBattle');
    assert.ok(C.validateBattleOutcome(x,C.resolveBattle(base())).some(e=>e.startsWith('input-')),label+': outcome contract');
  }
  // neutral:false is compatible with both keys; deep-frozen inputs welcome.
  assert.ok(C.resolveBattle(Object.freeze({...base(),neutral:false})));
  // fortificationPct 100 is an exact identity; more walls never turn a defender win into a loss with the same seed.
  const rand=mulberry(336),ROLES=Object.keys(C.CONFIG.roles),TERRAINS=Object.keys(C.CONFIG.terrain);
  const int=(lo,hi)=>lo+Math.floor(rand()*(hi-lo+1)),pick=l=>l[Math.floor(rand()*l.length)];
  const side=(factionId,prefix,n)=>({factionId,armies:Array.from({length:n},(_,i)=>({armyId:prefix+i,morale:int(0,100),
    regiments:Array.from({length:int(1,4)},(_,j)=>{const role=pick(ROLES);return {id:prefix+i+'r'+j,role,combatKind:C.CONFIG.roles[role].combatKind,men:int(1,80)};})}))});
  let flips=0,defenderWins=0;
  for(let i=0;i<1200;i++){
    const x={terrain:pick(TERRAINS),seed:Math.floor(rand()*4294967296),attacker:side('azure','a',int(1,3)),defender:side('crimson','d',1)};
    if(i%2)x.settlementId=x.defender.armies[0].armyId='st';
    const plain=C.resolveBattle(x);
    assert.deepEqual(C.resolveBattle({...x,fortificationPct:100}),plain,'fortificationPct 100 = no key');
    let prev=plain;
    for(const f of [150,200,300,1000]){
      const w=C.resolveBattle({...x,fortificationPct:f});
      if(prev.winner==='defender')assert.equal(w.winner,'defender','walls '+f+' turned a defender win into a loss');
      if(w.winner!==plain.winner)flips++;
      prev=w;
    }
    if(plain.winner==='defender')defenderWins++;
  }
  assert.ok(flips>100&&defenderWins>100,'the walls matter: '+J({flips,defenderWins}));
  // The walls multiply the defender's score after defenderPct and before luck (documented formula).
  const B=C.CONFIG.battle;
  const x={terrain:'hills',seed:5,attacker:{factionId:'azure',armies:[{armyId:'a',morale:100,regiments:[{id:'ar',role:'infantry',combatKind:'infantry',men:60}]}]},
    defender:{factionId:'crimson',armies:[{armyId:'st',morale:100,regiments:[{id:'dr',role:'infantry',combatKind:'infantry',men:30}]}]},settlementId:'st'};
  // A = 60*3*100 = 18000 against D = 30*3*100 = 9000 * 120% = 10800: with walls 300, 32400 (luck 85..115 decides nothing).
  assert.ok(Math.floor(18000*(100-B.luckPct)/100)>Math.floor(10800*(100+B.luckPct)/100));
  assert.ok(Math.floor(18000*(100+B.luckPct)/100)<Math.floor(32400*(100-B.luckPct)/100));
  for(let seed=0;seed<50;seed++){
    assert.equal(C.resolveBattle({...x,seed}).winner,'attacker');
    assert.equal(C.resolveBattle({...x,seed,fortificationPct:300}).winner,'defender');
  }
}

// ---------------------------------------------------------------- S5 lifting
{
  // withdraw: rejections, then at blockade (siege lifted, effects persist) and when fallen («do not annex»).
  const s=torre();
  rejects(s,()=>C.withdraw(s,{armyId:'ghost'}),'unknown-army');
  rejects(s,()=>C.withdraw(s,{armyId:'b',factionId:'crimson'}),'not-owner');
  rejects(s,()=>C.withdraw(s,{armyId:'c',factionId:'crimson'}),'not-besieging');
  ok(C.advance(s,3));
  const garrison=J(T(s).garrison),food=T(s).stock.food;
  assert.equal(food,700-3*124);
  assert.deepEqual(C.command(s,{type:'withdraw',armyId:'b',factionId:'azure'}),{ok:true,lifted:true});
  assert.deepEqual(bare(s.events.at(-1)),{type:'operation-withdrawn',settlementId:'torreguado',regionId:'guadonero',factionId:'azure',
    ownerFactionId:'crimson',stage:'blockade',startedDay:1,cause:'withdraw'});
  assert.deepEqual([T(s).siege,T(s).factionId,J(T(s).garrison),T(s).stock.food,C.army(s,'b').order],[null,'crimson',garrison,food,null],'the food eaten is not restored');
  rejects(s,()=>C.withdraw(s,{armyId:'b'}),'not-besieging');
  // Lifted: the granary is open again to its owner and nobody besieges.
  ok(C.advance(s,1));
  assert.equal(T(s).stock.food,food);
  checkValid(s);
  // When fallen (stormed): the owner keeps the settlement and the surviving garrison.
  const x=torre();ok(C.advance(x,2));ok(C.assault(x,{armyId:'b'}));ok(C.advance(x,1));
  assert.equal(T(x).siege.stage,'stormed');
  const left=J(T(x).garrison);
  assert.deepEqual(ok(C.withdraw(x,{armyId:'b'})).lifted,true);
  assert.equal(x.events.at(-1).stage,'stormed');
  assert.deepEqual([T(x).factionId,J(T(x).garrison),T(x).siege],['crimson',left,null]);
  ok(C.recruit(x,{settlementId:'torreguado',role:'levySpear',factionId:'crimson'}));
  checkValid(x);
  // game-over first; a leftover siege stays inert and valid (Crimson besieges Castagneto while it loses its last town).
  const y=game([{id:'c',factionId:'crimson',regionId:'selvascura'},{id:'a',factionId:'azure',regionId:'altopiano'}]);
  ok(C.besiege(y,{armyId:'c',factionId:'crimson'}));
  for(const id of ['torreguado','rocca-rossa','vettalta'])ok(C.transferSettlement(y,id,'azure'));
  assert.equal(C.outcomeFor(y,'azure'),'victory');
  assert.equal(C.settlement(y,'castagneto').siege.stage,'blockade');
  checkValid(y);
  rejects(y,()=>C.withdraw(y,{armyId:'c'}),'game-over');
  rejects(y,()=>C.conquer(y,{armyId:'c',mode:'sack'}),'game-over');
  assert.deepEqual(C.restore(C.serialize(y)),y);
}
{
  // One of two besiegers leaves: the siege goes on, no event. Then march or halt of the last one lifts it.
  for(const leave of ['march','halt']){
    const s=torre({extra:[{id:'b2',factionId:'azure',regionId:'guadonero',regiments:LEVY}]});
    ok(C.besiege(s,{armyId:'b2'}));
    const n=s.events.length;
    assert.deepEqual(C.withdraw(s,{armyId:'b2'}),{ok:true,lifted:false});
    assert.equal(s.events.length,n);
    assert.deepEqual(C.besiegers(s,'torreguado'),['b']);
    ok(C.advance(s,1));
    assert.equal(T(s).siege.stage,'blockade');
    if(leave==='march'){
      const r=ok(C.march(s,{armyId:'b',to:'pratolungo',factionId:'azure'}));
      assert.equal(r.eta,3,'a siege order has no path: the progress starts at 0');
      assert.deepEqual(s.events.slice(-2).map(e=>e.type),['march-ordered','operation-withdrawn']);
    }else{
      ok(C.halt(s,{armyId:'b',factionId:'azure'}));
      assert.deepEqual(s.events.slice(-2).map(e=>e.type),['army-halted','operation-withdrawn']);
    }
    assert.equal(s.events.at(-1).cause,'withdraw');
    assert.equal(T(s).siege,null);
    checkValid(s);
  }
}
{
  // A relief won by the owner lifts the siege the same day ('relief', after the battle and the retreat).
  const s=torre({b:LEVY,c:STRONG});
  ok(C.march(s,{armyId:'c',to:'guadonero',factionId:'crimson'}));
  const r=ok(C.advance(s,4));
  assert.equal(s.day,5);
  assert.deepEqual(r.events.map(e=>e.type),['encounter','battle-resolved','army-retreated','operation-withdrawn']);
  const [,battle,retreat,lift]=r.events;
  assert.deepEqual([battle.defenderFactionId,battle.winner,retreat.armyId,retreat.to],['crimson','defender','b','pratolungo']);
  assert.deepEqual(bare(lift),{type:'operation-withdrawn',settlementId:'torreguado',regionId:'guadonero',factionId:'azure',
    ownerFactionId:'crimson',stage:'blockade',startedDay:1,cause:'relief'});
  assert.equal(T(s).stock.food,700-3*124,'three days eaten (days 2-4), none on the day of the relief');
  checkValid(s);
}
{
  // A relief lost by the owner: the siege goes on and an assault ordered the day before resolves the same day.
  const s=torre({c:LEVY});
  ok(C.march(s,{armyId:'c',to:'guadonero',factionId:'crimson'}));
  ok(C.advance(s,3));
  ok(C.assault(s,{armyId:'b'}));
  const r=ok(C.advance(s,1));
  assert.deepEqual(r.events.map(e=>e.type),['encounter','battle-resolved','army-retreated','assault-resolved']);
  assert.deepEqual([r.events[1].winner,r.events[2].armyId,r.events[2].to,r.events[3].result],['attacker','c','collerosso','stormed']);
  checkValid(s);
}
{
  // Besiegers destroyed by hunger: the siege is lifted in the supply phase ('starvation').
  const s=torre({b:LEVY,config:{hungerLossPerMille:1000},edit:d=>{d.armies[0].provisions=0;}});
  const r=ok(C.advance(s,1));
  assert.deepEqual(r.events.map(e=>e.type),['army-starving','army-destroyed','operation-withdrawn']);
  assert.deepEqual([r.events[1].cause,r.events[2].cause],['hunger','starvation']);
  assert.equal(T(s).stock.food,700,'lifted before the sieges phase');
  checkValid(s);
}
{
  // A postponed relief suspends the siege: no ration, no hunger, no surrender, no assault (the order waits).
  const s=torre({c:LEVY});
  ok(C.march(s,{armyId:'c',to:'guadonero',factionId:'crimson'}));
  ok(C.advance(s,3));
  ok(C.assault(s,{armyId:'b'}));
  const frozen=J(T(s));
  let offered=0;
  ok(C.advance(s,2,{resolveBattle:i=>{offered++;assert.equal(i.settlementId,undefined,'no assault is offered');return null;}}));
  assert.equal(offered,2,'the relief battle is postponed twice');
  assert.equal(J(T(s)),frozen,'the siege is suspended while the region is contested');
  ok(C.advance(s,1));
  assert.deepEqual(s.events.slice(-3).map(e=>e.type),['battle-resolved','army-retreated','assault-resolved']);
}
{
  // A beaten army never retreats into an own besieged region (it hosts the besiegers): Crimson beaten at Guadonero
  // falls back to Montevetta (135) instead of Colle Rosso (70) while Rocca Rossa is besieged.
  const s=game([{id:'b',factionId:'azure',regionId:'collerosso',regiments:LEVY},{id:'a',factionId:'azure',regionId:'pratolungo',regiments:STRONG},
    {id:'c',factionId:'crimson',regionId:'guadonero',regiments:LEVY}]);
  ok(C.besiege(s,{armyId:'b'}));
  assert.equal(C.retreatDestination(s,'guadonero','crimson'),'montevetta');
  ok(C.march(s,{armyId:'a',to:'guadonero',factionId:'azure'}));
  const r=ok(C.advance(s,3));
  assert.deepEqual(ev(r.events,'army-retreated').map(e=>[e.armyId,e.to]),[['c','montevetta']]);
  checkValid(s);
}

// ---------------------------------------------------------------- S6 conquer
{
  const s=torre({b:[{role:'levySpear',men:20},{role:'infantry',men:15},{role:'archer',men:15}]});
  rejects(s,()=>C.conquer(s,{armyId:'ghost',mode:'occupy'}),'unknown-army');
  rejects(s,()=>C.conquer(s,{armyId:'b',mode:'occupy',factionId:'crimson'}),'not-owner');
  rejects(s,()=>C.conquer(s,{armyId:'c',mode:'occupy',factionId:'crimson'}),'not-besieging');
  rejects(s,()=>C.conquer(s,{armyId:'b',mode:'raze'}),'invalid-mode');
  rejects(s,()=>C.conquer(s,{armyId:'b'}),'invalid-mode');
  rejects(s,()=>C.conquer(s,{armyId:'b',mode:'occupy'}),'not-fallen');
  rejects(s,()=>C.command(s,{type:'conquer',armyId:'b',mode:'sack',factionId:'azure'}),'not-fallen');
}
{
  // Occupy, whole detachment: the first regiment (20 levies) becomes the garrison with its id.
  const s=torre();
  ok(C.advance(s,10));
  assert.equal(T(s).siege.stage,'surrendered');
  const b=C.army(s,'b'),first=copy(b.regiments[0]),stock=copy(T(s).stock),old=men(T(s).garrison);
  const r=ok(C.command(s,{type:'conquer',armyId:'b',mode:'occupy',factionId:'azure'}));
  assert.deepEqual(r.events.map(bare),[
    {type:'fief-annexed',settlementId:'torreguado',regionId:'guadonero',armyId:'b',from:'crimson',to:'azure',garrisonMen:20,disbandedMen:old},
    {type:'settlement-transferred',settlementId:'torreguado',regionId:'guadonero',from:'crimson',to:'azure',cause:'annex'}]);
  assert.equal(r.mode,'occupy');
  assert.deepEqual(T(s).garrison,[first]);
  assert.deepEqual(T(s).stock,stock,'residual stock');
  assert.deepEqual([T(s).siege,T(s).factionId,C.army(s,'b').order,C.armyMen(C.army(s,'b'))],[null,'azure',null,90-20]);
  checkValid(s);
  // The occupiers are now at home: they eat the granary the next day, not their provisions (an undefended surrender
  // leaves the granary full).
  const x=torre({edit:d=>{d.settlements[3].garrison=[];}});
  ok(C.advance(x,1));
  const r2=ok(C.conquer(x,{armyId:'b',mode:'occupy',factionId:'azure'}));
  assert.equal(r2.events[0].disbandedMen,0);
  const prov=C.army(x,'b').provisions,food=T(x).stock.food;
  assert.equal(food,700);
  ok(C.advance(x,1));
  assert.equal(C.army(x,'b').provisions,prov);
  assert.equal(T(x).stock.food,food-C.dailyFood(x,C.army(x,'b')));
  checkValid(x);
}
{
  // Occupy, split detachment: 15 + 5 men; the detached part gets a fresh id, the rest keeps the original one.
  const s=torre({b:[{role:'infantry',men:15},{role:'archer',men:15},{role:'knight',men:10}]});
  ok(C.advance(s,2));ok(C.assault(s,{armyId:'b'}));
  ok(C.advance(s,1,{resolveBattle:i=>makeOutcome(i,{winner:'attacker',loss:(g,k)=>k==='defender'?g.men:0})}));
  assert.equal(T(s).siege.stage,'stormed');
  assert.deepEqual(T(s).garrison,[],'the garrison was wiped out');
  const [inf,arc,kn]=C.army(s,'b').regiments.map(copy),fresh='reg-'+s.nextId;
  ok(C.conquer(s,{armyId:'b',mode:'occupy'}));
  assert.deepEqual(T(s).garrison,[inf,{id:fresh,role:'archer',men:5}]);
  assert.deepEqual(C.army(s,'b').regiments,[{...arc,men:10},kn]);
  assert.equal(s.events.at(-2).disbandedMen,0);
  checkValid(s);
}
{
  // insufficient-men (the commanding army must keep at least one man), contested, and the last settlement ends the game.
  const s=torre({b:LEVY,extra:[{id:'b2',factionId:'azure',regionId:'guadonero',regiments:STRONG}],edit:d=>{d.settlements[3].garrison=[];}});
  ok(C.besiege(s,{armyId:'b2'}));
  ok(C.advance(s,1));
  rejects(s,()=>C.conquer(s,{armyId:'b',mode:'occupy'}),'insufficient-men');
  const x=copy(s);
  ok(C.march(x,{armyId:'c',to:'guadonero',factionId:'crimson'}));
  ok(C.advance(x,4,NO_BATTLE));
  rejects(x,()=>C.conquer(x,{armyId:'b2',mode:'occupy'}),'contested');
  rejects(x,()=>C.conquer(x,{armyId:'b2',mode:'sack'}),'contested');
  ok(C.conquer(s,{armyId:'b',mode:'sack'}),'a sack needs no men');
  for(const id of ['rocca-rossa','vettalta'])ok(C.transferSettlement(s,id,'azure'));
  ok(C.besiege(s,{armyId:'b2'}));ok(C.advance(s,1));
  const r=ok(C.conquer(s,{armyId:'b2',mode:'occupy'}));
  assert.deepEqual(r.events.map(e=>e.type),['fief-annexed','settlement-transferred','campaign-ended']);
  assert.deepEqual([C.outcomeFor(s,'azure'),C.outcomeFor(s,'crimson'),s.outcome.day],['victory','defeat',s.day]);
  checkValid(s);
}
{
  // Sack: floor(sackPct) of every LOOT_KEYS stock, population untouched; food into the commanding army's provisions
  // first, the rest to the nearest own settlement that is not besieged (Borgo dei Prati, 120 from Guadonero).
  const s=torre({edit:d=>{d.armies[0].provisions=200;}}); // capacity 216 (18 a day): some room after three days
  ok(C.advance(s,2));ok(C.assault(s,{armyId:'b'}));ok(C.advance(s,1));
  assert.equal(T(s).siege.stage,'stormed');
  const stock=copy(T(s).stock),garrison=J(T(s).garrison),b=C.army(s,'b'),room=C.provisionCapacity(s,b)-b.provisions;
  const borgo=copy(C.settlement(s,'borgoprati').stock);
  const loot=Object.fromEntries(C.LOOT_KEYS.map(k=>[k,Math.floor(stock[k]*SG.sackPct/100)]));
  assert.ok(loot.food>room&&room>0,'the provisions take part of the food');
  const r=ok(C.conquer(s,{armyId:'b',mode:'sack',factionId:'azure'}));
  assert.deepEqual(r.events.map(bare),[{type:'raid-resolved',settlementId:'torreguado',regionId:'guadonero',armyId:'b',factionId:'azure',
    ownerFactionId:'crimson',loot,provisionsLoaded:room,toSettlementId:'borgoprati'}]);
  for(const k of C.STOCK_KEYS)assert.equal(T(s).stock[k],stock[k]-(loot[k]||0),k);
  assert.equal(T(s).stock.population,stock.population);
  for(const k of C.STOCK_KEYS)assert.equal(C.settlement(s,'borgoprati').stock[k],borgo[k]+(loot[k]||0)-(k==='food'?room:0),'borgo '+k);
  assert.equal(C.army(s,'b').provisions,C.provisionCapacity(s,C.army(s,'b')),'filled up to its capacity');
  assert.deepEqual([T(s).factionId,J(T(s).garrison),T(s).siege,C.army(s,'b').order],['crimson',garrison,null,null]);
  // The same army may besiege again.
  assert.equal(ok(C.besiege(s,{armyId:'b'})).joined,false);
  checkValid(s);
}
{
  // Sack rounding and full provisions: odd stocks are halved down (floor); an army whose provisions already exceed its
  // capacity (10000 against 216 here) loads nothing and keeps them, and the whole food loot reaches the destination.
  const s=torre({edit:d=>{d.settlements[3].garrison=[];Object.assign(d.settlements[3].stock,{food:701,wood:55,gold:333,equipment:7,horses:1});}});
  ok(C.advance(s,1)); // undefended: surrendered with the granary untouched
  assert.equal(T(s).siege.stage,'surrendered');
  const b=C.army(s,'b'),provisions=b.provisions,borgo=copy(C.settlement(s,'borgoprati').stock);
  assert.ok(provisions>C.provisionCapacity(s,b),'provisions above capacity');
  const r=ok(C.conquer(s,{armyId:'b',mode:'sack'}));
  const loot={food:350,wood:27,gold:166,equipment:3,horses:0};
  assert.deepEqual(r.events[0].loot,loot,'floor of every odd stock');
  assert.deepEqual([r.events[0].provisionsLoaded,C.army(s,'b').provisions,r.events[0].toSettlementId],[0,provisions,'borgoprati']);
  assert.deepEqual(T(s).stock,{population:T(s).stock.population,food:351,wood:28,gold:167,equipment:4,horses:1});
  for(const k of C.LOOT_KEYS)assert.equal(C.settlement(s,'borgoprati').stock[k],borgo[k]+loot[k],'borgo '+k);
  checkValid(s);
}
{
  // Sack destination: a besieged own settlement is skipped; a cost tie goes to the lower s.regions index; MAX_STOCK caps
  // each key; with no candidate the loot is lost. Square map: nord, est, ovest, sud (four plain roads of cost 40).
  const square=(regionOrder,owners,{gold=0}={})=>d=>{
    d.regions=regionOrder.map((id,i)=>({id,name:id,terrain:'plains',x:i,y:0}));
    d.roads=[{a:'nord',b:'est',leagues:4},{a:'nord',b:'ovest',leagues:4},{a:'est',b:'sud',leagues:4},{a:'ovest',b:'sud',leagues:4}];
    d.settlements=owners.map(([id,regionId,factionId])=>({id,name:id,regionId,factionId,stock:{food:100,gold:id==='N'?100:gold},garrison:[]}));
  };
  const run=(regionOrder,owners,armies,opts)=>{
    const s=game(armies,{edit:square(regionOrder,owners,opts)});
    ok(C.besiege(s,{armyId:'b'}));
    for(const a of armies.slice(1))if(a.besiege)ok(C.besiege(s,{armyId:a.id}));
    ok(C.advance(s,1));
    return {s,r:ok(C.conquer(s,{armyId:'b',mode:'sack'}))};
  };
  const owners=[['N','nord','crimson'],['E','est','azure'],['O','ovest','azure'],['S','sud','crimson']];
  const B0={id:'b',factionId:'azure',regionId:'nord',regiments:LEVY};
  assert.equal(run(['nord','est','ovest','sud'],owners,[B0]).r.events[0].toSettlementId,'E','tie: lower region index');
  assert.equal(run(['nord','ovest','est','sud'],owners,[B0]).r.events[0].toSettlementId,'O','tie: lower region index');
  const besieged=run(['nord','est','ovest','sud'],owners,[B0,{id:'x',factionId:'crimson',regionId:'est',regiments:LEVY,besiege:true}]);
  assert.equal(besieged.r.events[0].toSettlementId,'O','a besieged settlement receives nothing');
  const capped=run(['nord','est','ovest','sud'],owners,[B0],{gold:C.MAX_STOCK});
  assert.equal(capped.r.events[0].loot.gold,50);
  assert.equal(C.settlement(capped.s,'E').stock.gold,C.MAX_STOCK,'MAX_STOCK cap, the excess is lost');
  checkValid(capped.s);
  const lost=run(['nord','est','ovest','sud'],[['N','nord','crimson'],['E','est','azure'],['S','sud','crimson']],
    [B0,{id:'x',factionId:'crimson',regionId:'est',regiments:LEVY,besiege:true}]);
  assert.equal(lost.r.events[0].toSettlementId,null,'no candidate: the loot is lost');
  assert.equal(C.settlement(lost.s,'E').stock.gold,0);
  checkValid(lost.s);
}

// ---------------------------------------------------------------- S7 validate: one corruption per new branch
const siegeState=()=>{const s=torre({extra:[{id:'b2',factionId:'azure',regionId:'guadonero',regiments:LEVY}]});ok(C.advance(s,3));ok(C.assault(s,{armyId:'b'}));return C.serialize(s);};
{
  checkValid(siegeState());
  // Boundary values just inside are accepted.
  for(const mutate of [x=>{x.settlements[3].siege.hungryDays=x.day-1;},x=>{x.settlements[3].siege.startedDay=x.day;x.settlements[3].siege.hungryDays=0;},
    x=>{x.settlements[3].siege.garrisonMorale=0;},x=>{x.config={surrenderHungerDays:1};},x=>{x.settlements[3].siege.hungryDays=x.day-1;x.config={surrenderHungerDays:1};},
    x=>{x.settlements[3].siege.stage='stormed';x.settlements[3].siege.assaultOrdered=false;},
    x=>{x.settlements[3].siege.assaultSeed=0;},x=>{x.settlements[3].siege.assaultSeed=4294967295;}]){
    const x=siegeState();mutate(x);checkValid(x);
  }
}
{
  // Two branches pinned by corruptions that trip nothing else (each also refused by restore and serialize).
  const pinned=[
    // A joined besieger (b2) moved to another region while keeping its siege order: b still besieges Torre.
    ['state.armies[2].order.settlementId: not in the army region',x=>{
      const b2=x.armies.find(a=>a.id==='b2');b2.order={type:'siege',settlementId:'torreguado'};b2.regionId='collerosso';}],
    // A siege by the owner, whose co-located army is the only besieger (the azure army stays without orders).
    ['state.settlements[3].siege.factionId: a known faction other than the owner',x=>{
      const c=x.armies.find(a=>a.id==='c');x.armies.find(a=>a.id==='b').order=null;
      c.regionId='guadonero';c.order={type:'siege',settlementId:'torreguado'};x.settlements[3].siege.factionId='crimson';}]
  ];
  {
    // The same states without the corruption are valid: b2 joined in Guadonero; Crimson in Guadonero beside an idle Azure army.
    const x=siegeState();x.armies.find(a=>a.id==='b2').order={type:'siege',settlementId:'torreguado'};checkValid(x);
    const y=siegeState();y.armies.find(a=>a.id==='c').regionId='guadonero';checkValid(y);
  }
  for(const [error,mutate] of pinned){
    const x=siegeState();mutate(x);
    assert.deepEqual(C.validate(x),[error]);
    assert.equal(C.restore(J(x)),null,error);
    assert.equal(C.serialize(x),null,error);
  }
}
const siegeCorruptions=[
  ['settlement without siege key',x=>{delete x.settlements[0].siege;}],
  ['siege extra key',x=>{x.settlements[3].siege.walls=1;}],
  ['siege missing key',x=>{delete x.settlements[3].siege.hungryDays;}],
  ['siege not an object',x=>{x.settlements[3].siege='blockade';}],
  ['siege by the owner',x=>{x.settlements[3].siege.factionId='crimson';}],
  ['siege by an unknown faction',x=>{x.settlements[3].siege.factionId='viridian';}],
  ['startedDay 0',x=>{x.settlements[3].siege.startedDay=0;}],
  ['startedDay in the future',x=>{x.settlements[3].siege.startedDay=x.day+1;}],
  ['unknown stage',x=>{x.settlements[3].siege.stage='breached';}],
  ['negative hungryDays',x=>{x.settlements[3].siege.hungryDays=-1;}],
  ['hungryDays over day - startedDay',x=>{x.settlements[3].siege.hungryDays=x.day;}],
  ['garrisonMorale 101',x=>{x.settlements[3].siege.garrisonMorale=101;}],
  ['assaultOrdered not boolean',x=>{x.settlements[3].siege.assaultOrdered=1;}],
  ['assault ordered on a fallen settlement',x=>{x.settlements[3].siege.stage='surrendered';}],
  ['assaultSeed negative',x=>{x.settlements[3].siege.assaultSeed=-1;}],
  ['assaultSeed over uint32',x=>{x.settlements[3].siege.assaultSeed=4294967296;}],
  ['assaultSeed not a number',x=>{x.settlements[3].siege.assaultSeed='7';}],
  ['assaultSeed without an ordered assault',x=>{x.settlements[3].siege.assaultOrdered=false;x.settlements[3].siege.assaultSeed=7;}],
  ['siege order extra key',x=>{x.armies[0].order.progress=0;}],
  ['siege order of an unknown settlement',x=>{x.armies[0].order.settlementId='atlantide';}],
  ['siege order of another region',x=>{x.armies[0].order.settlementId='vettalta';}],
  ['siege order without a siege',x=>{x.settlements[3].siege=null;}],
  ['siege order of the wrong faction',x=>{x.armies[1].order={type:'siege',settlementId:'vettalta'};}],
  ['unknown order type',x=>{x.armies[0].order={type:'raid',settlementId:'torreguado'};}],
  ['siege without besiegers',x=>{for(const a of x.armies)a.order=null;}],
  ['v2 event of unknown type',x=>{x.events[0].type='siege-lifted';}]
];
for(const [label,mutate] of siegeCorruptions){
  const x=siegeState();mutate(x);
  assert.ok(C.validate(x).length>0,label+': validate');
  assert.equal(C.restore(J(x)),null,label+': restore(string)');
  assert.equal(C.restore(x),null,label+': restore(object)');
  assert.equal(C.serialize(x),null,label+': serialize');
}

// ---------------------------------------------------------------- S8 serialize / restore mid-siege
{
  const points=[];
  let s=torre();ok(C.advance(s,2));points.push(['blockade',s]);
  s=torre();ok(C.advance(s,2));ok(C.assault(s,{armyId:'b'}));points.push(['pending assault',s]);
  s=torre();ok(C.advance(s,2));ok(C.assault(s,{armyId:'b'}));ok(C.advance(s,1));assert.equal(T(s).siege.stage,'stormed');points.push(['stormed',s]);
  s=torre();ok(C.advance(s,10));assert.equal(T(s).siege.stage,'surrendered');points.push(['surrendered',s]);
  s=torre();ok(C.advance(s,10));ok(C.conquer(s,{armyId:'b',mode:'sack'}));points.push(['after sack',s]);
  s=torre();ok(C.advance(s,10));ok(C.conquer(s,{armyId:'b',mode:'occupy'}));points.push(['after occupy',s]);
  s=torre();ok(C.advance(s,2));ok(C.assault(s,{armyId:'b'}));pendingAssault(s);points.push(['postponed assault',s]);
  const SCRIPT=[
    x=>C.advance(x,1),
    x=>C.assault(x,{armyId:'b',factionId:'azure'}),
    x=>C.besiege(x,{armyId:'b',factionId:'azure'}),
    x=>C.advance(x,2),
    x=>C.conquer(x,{armyId:'b',mode:'occupy',factionId:'azure'}),
    x=>C.march(x,{armyId:'c',to:'guadonero',factionId:'crimson'}),
    x=>C.advance(x,6),
    x=>C.withdraw(x,{armyId:'b',factionId:'azure'}),
    x=>C.advance(x,12)
  ];
  for(const [label,a] of points){
    const plain=C.serialize(a);
    assert.ok(plain,label);
    assert.equal(J(plain),J(a));
    assert.deepStrictEqual(C.restore(J(plain)),a,label+': restore(serialize(s)) = s');
    const x=C.restore(J(plain)),y=C.restore(plain);
    SCRIPT.forEach((step,i)=>{
      assert.deepEqual(step(y),step(x),label+': same result at step '+i);
      assert.equal(J(y),J(x),label+': identical continuation at step '+i);
    });
    checkValid(x);
  }
}

// ---------------------------------------------------------------- S9 determinism
{
  // s.armies reversed (after newCampaign, or in the middle of a siege): the same canonical game day by day.
  const canonState=x=>J({armies:x.armies.map(a=>J(a)).sort(),settlements:x.settlements,rng:x.rng,day:x.day,outcome:x.outcome,nextId:x.nextId});
  const canonEvents=list=>list.map(e=>{const o=bare(e);if(o.armyIds)o.armyIds=[...o.armyIds].sort();if(o.type==='region-invaded')delete o.armyId;return J(o);}).sort();
  const SCRIPT=[
    x=>C.besiege(x,{armyId:'b2',factionId:'azure'}),
    x=>C.advance(x,3),
    x=>C.assault(x,{armyId:'b',factionId:'azure'}),
    x=>C.march(x,{armyId:'c',to:'guadonero',factionId:'crimson'}),
    x=>C.advance(x,1),
    x=>C.march(x,{armyId:'c2',to:'collerosso',factionId:'crimson'}),
    x=>C.advance(x,2),
    x=>C.besiege(x,{armyId:'b3',factionId:'azure'}),
    x=>C.advance(x,4),
    x=>C.conquer(x,{armyId:'b2',mode:'sack',factionId:'azure'}),
    x=>C.besiege(x,{armyId:'b2',factionId:'azure'}),
    x=>C.besiege(x,{armyId:'b',factionId:'azure'}),
    x=>C.advance(x,12),
    x=>C.conquer(x,{armyId:'b',mode:'occupy',factionId:'azure'}),
    x=>C.advance(x,5)
  ];
  for(const seed of [1,2,3,42]){
    const make=()=>torre({seed,b:HOST,c:LEVY,extra:[{id:'b2',factionId:'azure',regionId:'guadonero',regiments:STRONG},
      {id:'b3',factionId:'azure',regionId:'collerosso',regiments:LEVY,provisions:0},{id:'c2',factionId:'crimson',regionId:'montevetta',regiments:LEVY}],
      edit:d=>{d.settlements[4].stock.food=300;}});
    const runs=[0,1,2].map(mode=>{
      const x=make();if(mode===1)x.armies.reverse();
      const daily=[];
      SCRIPT.forEach((step,i)=>{
        if(mode===2&&i===3)x.armies.reverse();
        const before=x.nextEventSeq,r=step(x);
        daily.push([r.ok,r.reason||null,canonEvents(x.events.filter(e=>e.seq>=before)),canonState(x)]);
        checkValid(x);
      });
      return daily;
    });
    assert.deepEqual(runs[1],runs[0],'seed '+seed+': reversed after newCampaign');
    assert.deepEqual(runs[2],runs[0],'seed '+seed+': reversed in the middle of the siege');
    const flat=runs[0].flatMap(d=>d[2]).join(' ');
    for(const t of ['assault-resolved','battle-resolved','raid-resolved','settlement-surrendered','fief-annexed'])assert.ok(flat.includes('"'+t+'"'),'seed '+seed+': '+t);
  }
}
{
  // Purity: no global time or randomness during 40 days of sieges.
  const saved={random:Math.random,now:Date.now};
  const boom=name=>()=>{throw new Error(name+' used by the campaign engine');};
  Math.random=boom('Math.random');Date.now=boom('Date.now');performance.now=boom('performance.now');
  try{
    const s=torre({c:LEVY,extra:[{id:'b2',factionId:'azure',regionId:'collerosso',regiments:LEVY,provisions:20}]});
    ok(C.besiege(s,{armyId:'b2'}));
    ok(C.advance(s,3));ok(C.assault(s,{armyId:'b'}));
    ok(C.march(s,{armyId:'c',to:'guadonero',factionId:'crimson'}));
    for(let i=0;i<4;i++)ok(C.advance(s,10));
    assert.equal(s.day,44);
    checkValid(s);
    assert.ok(C.restore(C.serialize(s)));
  }finally{Math.random=saved.random;Date.now=saved.now;delete performance.now;}
  assert.equal(typeof performance.now(),'number');
}

// ---------------------------------------------------------------- S10 fuzz
{
  const REGION_IDS=D().regions.map(x=>x.id),SETTLEMENT_IDS=D().settlements.map(x=>x.id),ROLE_IDS=Object.keys(C.CONFIG.roles);
  const SETTLEMENT_REGIONS={azure:D().settlements.filter(x=>x.factionId==='azure').map(x=>x.regionId),crimson:D().settlements.filter(x=>x.factionId==='crimson').map(x=>x.regionId)};
  // A random outcome for any input (forced external results: draws, annihilations, absurd morale).
  function randomOutcome(rand,input){
    const w=[null,'attacker','defender'][Math.floor(rand()*3)];
    const loser=w===null?null:w==='attacker'?'defender':'attacker';
    return makeOutcome(input,{winner:w,retreat:loser&&rand()<0.7?loser:null,loss:g=>Math.floor(rand()*(g.men+1)),morale:()=>Math.floor(rand()*101)});
  }
  function randomHooks(rand){
    const k=Math.floor(rand()*6);
    if(k===0)return {resolveBattle:()=>null};
    if(k===1)return {resolveBattle:i=>rand()<0.5?randomOutcome(rand,i):undefined};
    if(k===2)return {resolveBattle:i=>rand()<0.1?{winner:'attacker'}:undefined}; // invalid now and then: rollback
    return undefined;
  }
  // Biased towards meaningful orders: siege verbs mostly go to besiegers, besiege mostly to armies in enemy regions,
  // and the factionId is mostly the army's own (or absent).
  function randomStep(rand,s){
    const pick=list=>list[Math.floor(rand()*list.length)];
    const kind=Math.floor(rand()*12);
    const sieging=s.armies.filter(a=>a.order!==null&&a.order.type==='siege');
    const invading=s.armies.filter(a=>{const st=C.settlementIn(s,a.regionId);return st&&st.factionId!==a.factionId&&(a.order===null||a.order.type!=='siege');});
    const pool=kind===4||kind===5?invading:kind>=6&&kind<=8?sieging:[];
    const a=pool.length&&rand()<0.8?pick(pool):pick([...s.armies,{id:'ghost',factionId:'azure'}]);
    const armyId=a.id,r=rand(),factionId=r<0.15?pick(['azure','crimson','viridian']):r<0.45?undefined:a.factionId;
    const withFaction=cmd=>factionId===undefined?cmd:{...cmd,factionId};
    if(kind===0)return {cmd:withFaction({type:'recruit',settlementId:pick(SETTLEMENT_IDS),role:pick(ROLE_IDS)})};
    if(kind===1)return {cmd:withFaction({type:'march',armyId,to:rand()<0.5?pick(SETTLEMENT_REGIONS[a.factionId==='azure'?'crimson':'azure']):pick(REGION_IDS)})};
    if(kind===2)return {cmd:withFaction({type:'halt',armyId})};
    if(kind===3)return {cmd:withFaction({type:'resupply',armyId})};
    if(kind===4||kind===5)return {cmd:withFaction({type:'besiege',armyId})};
    if(kind===6)return {cmd:withFaction({type:'assault',armyId})};
    if(kind===7)return {cmd:withFaction({type:'withdraw',armyId})};
    if(kind===8)return {cmd:withFaction({type:'conquer',armyId,mode:pick(['occupy','sack','occupy','raze'])})};
    return {days:1+Math.floor(rand()*5),hookSeed:Math.floor(rand()*1e9)};
  }
  const applyStep=(s,step)=>step.cmd?C.command(s,step.cmd):C.advance(s,step.days,randomHooks(mulberry(step.hookSeed)));
  const seen={};
  for(let seed=1;seed<=40;seed++){
    const rand=mulberry(seed*7919+336),d=D();
    for(const st of d.settlements)Object.assign(st.stock,{population:400,gold:20000,equipment:2000,wood:2000,horses:200,food:200+Math.floor(rand()*1500)});
    const s=C.newCampaign(d,{seed});
    let clone=null;
    for(let i=0;i<150;i++){
      if(i===40){clone=C.restore(J(C.serialize(s)));assert.deepStrictEqual(clone,s);}
      const step=randomStep(rand,s),before=J(s);
      let res;
      try{res=applyStep(s,step);}catch(ex){assert.fail('seed '+seed+' step '+i+' threw '+ex.message);}
      if(clone){assert.deepEqual(applyStep(clone,step),res);assert.equal(J(clone),J(s),'seed '+seed+' step '+i+': continuation diverged');}
      assert.deepEqual(C.validate(s),[],'seed '+seed+' step '+i+' '+J(step));
      // A retreat never enters a besieged region (it hosts the besiegers).
      for(const r of REGION_IDS)for(const f of ['azure','crimson']){
        const dest=C.retreatDestination(s,r,f);
        if(dest!==null)assert.equal(C.settlementIn(s,dest).siege,null,'seed '+seed+' step '+i+': retreat into a besieged region');
      }
      // Owners change only through conquer 'occupy'.
      if(J(s.settlements.map(x=>x.factionId))!==J(JSON.parse(before).settlements.map(x=>x.factionId))){
        assert.ok(step.cmd&&step.cmd.type==='conquer'&&res.ok&&res.mode==='occupy','owner changed by '+J(step));
        assert.deepEqual(res.events.slice(0,2).map(e=>e.type),['fief-annexed','settlement-transferred']);
      }
      if(!res.ok){
        assert.ok(C.REASONS.includes(res.reason),res.reason);
        assert.equal(J(s),before,'seed '+seed+' step '+i+': a rejection leaves the state untouched ('+res.reason+')');
      }
      const key=step.cmd?step.cmd.type+':'+(res.ok?'ok':res.reason):'advance:'+(res.ok?'ok':res.reason);
      seen[key]=(seen[key]||0)+1;
    }
    // Ownership changes only through conquer: every settlement-transferred is an 'annex' right after its fief-annexed.
    s.events.forEach((e,k)=>{
      if(e.type!=='settlement-transferred')return;
      assert.equal(e.cause,'annex');
      if(k>0){const p=s.events[k-1];assert.deepEqual([p.type,p.settlementId,p.to],['fief-annexed',e.settlementId,e.to]);}
    });
  }
  for(const k of ['besiege:ok','assault:ok','withdraw:ok','conquer:ok','advance:ok','advance:invalid-outcome','besiege:no-target','conquer:not-fallen','assault:siege-not-ready'])
    assert.ok(seen[k]>0,'the fuzz exercised '+k+' '+J(seen));
}

console.log('CAMPAIGN sieges (#336): constants, v1 -> v2 migration on genuine v1 states, blockade and surrender, assault (auto, hook, external), '+
  'battle contract walls, lifting, occupy and sack, validate, save/restore, determinism, fuzz PASS');
