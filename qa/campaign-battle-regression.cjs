'use strict';
// CAMPAIGN battle regression (P2-b, issue #335): automatic battle resolution and its integration in the campaign
// engine. Pure Node, deterministic, no browser. The resolver is tested through the public API (formula conformance,
// guarantees, monotonicity, terrain and role effects, outcome validation) and through the shared scenario suite
// qa/campaign-battle-suite.cjs, which the CAMPAL adapter (#338) will run too. Spec: docs/campaign.md, «Battaglie».
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const C=require('../march/campaign-engine.js');
const Sc=require('../march/campaign-scenarios.js');
const Suite=require('./campaign-battle-suite.cjs');
const engineSrc=fs.readFileSync(path.resolve(__dirname,'..','march/campaign-engine.js'),'utf8');

const D=()=>Sc.get('valle-del-guado');
const fresh=(o={})=>C.newCampaign(D(),{seed:42,...o});
const ev=(list,t)=>list.filter(e=>e.type===t);
const J=v=>JSON.stringify(v);
const copy=v=>JSON.parse(J(v));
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
function mulberry(seed){let a=seed|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function deepFreeze(o){if(o&&typeof o==='object'){Object.freeze(o);for(const k of Object.keys(o))deepFreeze(o[k]);}return o;}
function assertDeepFrozen(o,where){
  if(!o||typeof o!=='object')return;
  assert.ok(Object.isFrozen(o),where+' must be frozen');
  for(const k of Object.keys(o))assertDeepFrozen(o[k],where+'.'+k);
}
const nextState=(state,steps=1)=>{let x=state;for(let i=0;i<steps;i++)x=(x+0x6D2B79F5)>>>0;return x;};
// Postponing every battle reproduces the #334 stand-off (a CAMPAL battle still to be played).
const NO_BATTLE=Object.freeze({resolveBattle:()=>null});
const B=C.CONFIG.battle,SIDES=['attacker','defender'];
const ROLES=Object.keys(C.CONFIG.roles),TERRAINS=Object.keys(C.CONFIG.terrain);
const other=side=>side==='attacker'?'defender':'attacker';
const reg=(id,role,men)=>({id,role,combatKind:C.CONFIG.roles[role].combatKind,men});
const force=(armyId,regiments,morale=100)=>({armyId,morale,regiments});
const battle=(terrain,attackers,defenders,seed=1)=>({terrain,seed,attacker:{factionId:'azure',armies:attackers},defender:{factionId:'crimson',armies:defenders}});
const scenario=id=>Suite.SCENARIOS.find(x=>x.id===id);
const menOf=side=>side.armies.reduce((sum,f)=>sum+f.regiments.reduce((t,g)=>t+g.men,0),0);
const lossesOf=(side,out)=>side.armies.reduce((sum,f)=>sum+f.regiments.reduce((t,g)=>t+out.lossesByRegiment[g.id],0),0);
// Outcome built by hand (forced external results, independent of the balance numbers).
function makeOutcome(input,{winner='attacker',retreat=winner===null?null:other(winner),loss=()=>0,morale=f=>f.morale}={}){
  const losses=[],fm=[];
  for(const k of SIDES)for(const f of input[k].armies){fm.push([f.armyId,morale(f,k)]);for(const g of f.regiments)losses.push([g.id,loss(g,k,f)]);}
  return {winner,lossesByRegiment:Object.fromEntries(losses),finalMorale:Object.fromEntries(fm),retreat};
}
const forcing=opts=>({resolveBattle:i=>makeOutcome(i,opts)});
// The documented formula (docs/campaign.md, 8 steps), written independently of the engine: pre-luck scores A and D,
// post-luck scores a and d, and the full outcome.
function reference(input){
  const t=input.terrain,neutral=input.neutral===true;
  const side=x=>x.armies.reduce((sum,f)=>{
    let raw=0;
    for(const g of f.regiments)raw+=g.men*B.power[g.role]*B.terrainPct[g.combatKind][t];
    return sum+Math.floor(raw*(B.moraleFloorPct+Math.floor((100-B.moraleFloorPct)*f.morale/100))/100);
  },0);
  const A=side(input.attacker),Dd=Math.floor(side(input.defender)*(neutral?100:B.defenderPct[t])/100);
  const probe={rng:{seed:0,state:input.seed}},draw=()=>100-B.luckPct+C.randomInt(probe,2*B.luckPct+1);
  // Neutral ground: the lower factionId draws first and a tie is decided by a third draw (0 = the first drawer).
  const defenderFirst=neutral&&input.defender.factionId<input.attacker.factionId;
  let la,ld;
  if(defenderFirst){ld=draw();la=draw();}else{la=draw();ld=draw();}
  const a=Math.max(1,Math.floor(A*la/100)),d=Math.max(1,Math.floor(Dd*ld/100));
  const tieWinner=!neutral?'defender':(C.randomInt(probe,2)===0)===defenderFirst?'defender':'attacker';
  const winner=a>d?'attacker':a<d?'defender':tieWinner,W=Math.max(a,d),L=Math.min(a,d);
  const winnerPct=Math.floor(B.winnerLossPct*2*L/(W+L));
  const loserPct=B.loserLossMinPct+Math.floor((B.loserLossMaxPct-B.loserLossMinPct)*(W-L)/(W+L));
  const clamp=v=>Math.max(0,Math.min(100,v));
  const outcome=makeOutcome(input,{winner,
    loss:(g,k)=>Math.min(g.men,Math.floor((g.men*(k===winner?winnerPct:loserPct)*B.exposurePct[g.role]+5000)/10000)),
    morale:(f,k)=>k===winner?clamp(f.morale+B.winMoraleGain-Math.floor(winnerPct*B.moralePerLossPct/100))
      :clamp(f.morale-B.lossMoraleBase-Math.floor(loserPct*B.moralePerLossPct/100))});
  return {A,D:Dd,a,d,winnerPct,loserPct,outcome};
}
// Random battle input; extremes = 1 man, MAX_MEN, morale 0 and 100.
// neutral: 'random' draws absent / true / false (other values: the key is absent).
function randomInput(rand,{maxArmies=3,maxRegiments=4,menMax=60,extremes=false,neutral=null}={}){
  const int=(lo,hi)=>lo+Math.floor(rand()*(hi-lo+1)),pick=list=>list[Math.floor(rand()*list.length)];
  const side=(factionId,prefix)=>({factionId,armies:Array.from({length:int(1,maxArmies)},(_,i)=>force(prefix+i,
    Array.from({length:int(1,maxRegiments)},(_,j)=>reg(prefix+i+'-r'+j,pick(ROLES),extremes?pick([1,C.MAX_MEN,int(1,C.MAX_MEN)]):int(1,menMax))),
    extremes?pick([0,100,int(0,100)]):int(0,100)))});
  const x={regionId:'campo',terrain:pick(TERRAINS),seed:Math.floor(rand()*4294967296),attacker:side('azure','a'),defender:side('crimson','d')};
  if(neutral==='random'){const v=pick([undefined,true,false]);if(v!==undefined)x.neutral=v;}
  return x;
}
// The same battle with the labels swapped (attacker <-> defender), and an outcome with its labels swapped.
const swapSides=x=>({...copy(x),attacker:copy(x.defender),defender:copy(x.attacker)});
const swapOutcome=o=>({...o,winner:o.winner===null?null:other(o.winner),retreat:o.retreat===null?null:other(o.retreat)});
function shuffle(rand,list){for(let i=list.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[list[i],list[j]]=[list[j],list[i]];}return list;}
// Valle del Guado opening of the tests: Crimson waits in Guadonero, Azure marches into it (contact on day 7).
function contactGame(mutate){
  const d=D();if(mutate)mutate(d);
  const s=C.newCampaign(d,{seed:42});
  ok(C.command(s,{type:'march',armyId:'crimson-host',to:'guadonero'}));
  ok(C.march(s,{armyId:'azure-host',to:'montevetta'}));
  return s;
}
// The same, with the battle of day 7 postponed and its input captured (a pending CAMPAL battle).
function pendingGame(mutate){
  const x=contactGame(mutate);let input=null;
  ok(C.advance(x,6,{resolveBattle:i=>{input=i;return null;}}));
  assert.ok(input,'the battle of day 7 was offered to the hook');
  return {x,input};
}
// A campaign from a hand-written list of armies on the Valle map (or on another map).
function custom(armies,edit){
  const d=D();d.armies=armies.map(a=>({name:a.id,regiments:[{role:'levySpear',men:20}],...a}));
  if(edit)edit(d);
  const s=C.newCampaign(d,{seed:42});
  assert.ok(s,'custom campaign '+J(C.validateDescriptor(d)));
  return s;
}
// Square map of T2: nord, est, ovest, sud on plains, four roads of equal cost (40).
function square(d,settlements,reversedRoads){
  d.regions=['nord','est','ovest','sud'].map((id,i)=>({id,name:id,terrain:'plains',x:i,y:0}));
  d.roads=[{a:'nord',b:'est',leagues:4},{a:'nord',b:'ovest',leagues:4},{a:'est',b:'sud',leagues:4},{a:'ovest',b:'sud',leagues:4}];
  if(reversedRoads)d.roads.reverse();
  d.settlements=settlements.map(([id,regionId,factionId])=>({id,name:id,regionId,factionId}));
}

// ---------------------------------------------------------------- B0 hygiene and constants
assertDeepFrozen(B,'CONFIG.battle');
for(const k of ['resolveBattle','validateBattleInput','validateBattleOutcome','retreatDestination','applyBattle'])
  assert.equal(typeof C[k],'function',k+' exported');
assert.equal(C.VERSION,2,'#335 adds no state field; #336 bumps VERSION to 2 (siege)');
assert.deepEqual(Object.keys(B.power),ROLES,'power for every role');
assert.deepEqual(Object.keys(B.exposurePct),ROLES,'exposure for every role');
assert.deepEqual(Object.keys(B.terrainPct).sort(),[...new Set(ROLES.map(r=>C.CONFIG.roles[r].combatKind))].sort(),'terrainPct per combatKind');
for(const kind of Object.keys(B.terrainPct))assert.deepEqual(Object.keys(B.terrainPct[kind]),TERRAINS,kind+' covers every terrain');
assert.deepEqual(Object.keys(B.defenderPct),TERRAINS,'defenderPct covers every terrain');
for(const v of [...Object.values(B.power),...Object.values(B.exposurePct),...Object.values(B.defenderPct),
  ...Object.values(B.terrainPct).flatMap(Object.values)])assert.ok(Number.isSafeInteger(v)&&v>0);
// Relative strengths consistent with the combat rules (knight hp20/armor3 > infantry hp8/armor1; gold per man 40/25/15/2).
const P=B.power,T=B.terrainPct;
assert.ok(P.levySpear<P.infantry&&P.infantry<P.manAtArms&&P.manAtArms<P.knight,'levy < infantry < man-at-arms < knight');
assert.ok(P.levyArcher<P.archer,'levy archer < archer');
assert.ok(T.knight.plains>100&&100>T.knight.marsh&&100>T.knight.forest,'knights strong on plains, weak in marsh and forest');
// ... weak per man, not only per cost: in forest, marsh and mountains a knight is worth less than a man-at-arms and
// between one and 1.2 foot soldiers, on plains more than two men-at-arms.
for(const t of ['forest','marsh','mountains']){
  const knight=P.knight*T.knight[t],foot=P.infantry*T.infantry[t];
  assert.ok(knight<P.manAtArms*T.infantry[t],'a knight is worth less than a man-at-arms per man in '+t);
  assert.ok(foot<=knight&&knight*5<=foot*6,'a knight is worth about a foot soldier per man in '+t);
}
assert.ok(P.knight*T.knight.plains>2*P.manAtArms*T.infantry.plains,'a knight is worth more than two men-at-arms on plains');
assert.ok(T.archer.hills>T.archer.plains&&T.archer.plains>T.archer.forest,'archers best on hills, worst in forest');
for(const t of TERRAINS)assert.ok(B.defenderPct[t]>100,'holding the region helps on '+t);
assert.ok(B.defenderPct.forest>B.defenderPct.plains&&B.defenderPct.mountains>B.defenderPct.plains,'closed ground helps the defender more');
const exposures=Object.values(B.exposurePct);
assert.ok(B.winnerLossPct*Math.max(...exposures)<B.loserLossMinPct*Math.min(...exposures),'a winner never loses a larger share than a loser');
assert.ok(B.winnerLossPct*Math.max(...exposures)<10000/5,'a winner loses at most a fifth: every winning regiment survives');
assert.ok(B.luckPct>=0&&B.luckPct<100&&B.moraleFloorPct>0&&B.moraleFloorPct<=100);
assert.ok(B.loserLossMinPct<=B.loserLossMaxPct&&B.loserLossMaxPct*Math.max(...exposures)<=10000*1.2);
assert.ok(C.MAX_MEN*Math.max(...Object.values(P))*Math.max(...Object.values(T).flatMap(Object.values))<=1.3e7,'raw per regiment <= 1.3e7');
assert.deepEqual(copy(C.OVERRIDE_RANGE),{startMorale:[0,100],minMoraleToMarch:[0,100],provisionDays:[1,365],hungerMoraleLoss:[0,100],
  hungerLossPerMille:[0,1000],fedMoraleGain:[0,100],restMoraleGain:[0,100],maxAdvanceDays:[1,1000],eventLimit:[1,10000],
  surrenderHungerDays:[1,365]},'no battle override (#336 adds only surrenderHungerDays)');
assert.equal(C.newCampaign(D(),{seed:1,config:{battle:{}}}),null,'the battle table is never overridden per campaign');
for(const t of ['battle-resolved','army-retreated'])assert.ok(C.EVENT_TYPES.includes(t),t+' is emitted');
assert.deepEqual([...C.RESERVED_EVENT_TYPES],[],'#336 emits every reserved name');
for(const t of ['raid-resolved','siege-started','assault-resolved','operation-withdrawn','fief-annexed'])assert.ok(C.EVENT_TYPES.includes(t),t+' is emitted (#336)');
for(const r of ['invalid-hooks','no-battle','stale-battle','invalid-outcome'])assert.ok(C.REASONS.includes(r),r+' in REASONS');
assert.doesNotMatch(engineSrc,/campaign-battle/,'the resolver lives in the engine, which still has no dependencies');

// ---------------------------------------------------------------- B1 validateBattleInput
const baseInput=()=>copy(Suite.inputOf(scenario('three-armies-vs-two'),7));
assert.deepEqual(C.validateBattleInput(baseInput()),[]);
assert.ok(C.resolveBattle(baseInput()));
const badInputs=[
  ['null',()=>null,'input: must be a plain object'],
  ['empty object',()=>({}),'terrain: unknown'],
  ['number',()=>42,'input: must be a plain object'],
  ['array',()=>[],'input: must be a plain object'],
  ['seed missing',x=>{delete x.seed;},'seed:'],
  ['seed -1',x=>{x.seed=-1;},'seed:'],
  ['seed 1.5',x=>{x.seed=1.5;},'seed:'],
  ['seed 2^32',x=>{x.seed=2**32;},'seed:'],
  ['seed -0',x=>{x.seed=-0;},'seed:'],
  ['seed string',x=>{x.seed='7';},'seed:'],
  ['unknown terrain',x=>{x.terrain='lava';},'terrain: unknown'],
  ['prototype terrain',x=>{x.terrain='toString';},'terrain: unknown'],
  ['neutral string',x=>{x.neutral='yes';},'neutral: true or false'],
  ['neutral 1',x=>{x.neutral=1;},'neutral: true or false'],
  ['neutral null',x=>{x.neutral=null;},'neutral: true or false'],
  ['neutral undefined',x=>{x.neutral=undefined;},'neutral: true or false'],
  ['same faction',x=>{x.defender.factionId='azure';},'defender.factionId: must differ'],
  ['bad faction id',x=>{x.attacker.factionId='bad id!';},'attacker.factionId: invalid'],
  ['side missing',x=>{delete x.defender;},'defender: must be an object'],
  ['extra side key',x=>{x.attacker.banner='blue';},'attacker: keys must be exactly'],
  ['empty armies',x=>{x.attacker.armies=[];},'attacker.armies: must be a non-empty array'],
  ['armies not an array',x=>{x.defender.armies={};},'defender.armies: must be a non-empty array'],
  ['empty regiments',x=>{x.attacker.armies[1].regiments=[];},'attacker.armies[1].regiments: must be a non-empty array'],
  ['extra force key',x=>{x.attacker.armies[0].provisions=3;},'attacker.armies[0]: keys must be exactly'],
  ['bad army id',x=>{x.attacker.armies[0].armyId='bad id!';},'attacker.armies[0].armyId: invalid'],
  ['duplicate army id across sides',x=>{x.defender.armies[0].armyId='a1';},'defender.armies[0].armyId: duplicate a1'],
  ['duplicate regiment id in a side',x=>{x.attacker.armies[1].regiments[0].id='a1-r1';},'attacker.armies[1].regiments[0].id: duplicate'],
  ['duplicate regiment id across sides',x=>{x.defender.armies[0].regiments[0].id='a1-r1';},'defender.armies[0].regiments[0].id: duplicate'],
  ['regiment id equal to an army id',x=>{x.defender.armies[1].regiments[0].id='a2';},'defender.armies[1].regiments[0].id: duplicate a2'],
  ['extra regiment key',x=>{x.attacker.armies[0].regiments[0].armor=3;},'attacker.armies[0].regiments[0]: keys must be exactly'],
  ['unknown role',x=>{x.attacker.armies[0].regiments[0].role='dragon';},'.role: unknown'],
  ['prototype role',x=>{x.attacker.armies[0].regiments[0].role='toString';},'.role: unknown'],
  ['wrong combatKind',x=>{x.attacker.armies[0].regiments[0].combatKind='knight';},'.combatKind: must be infantry'],
  ['men 0',x=>{x.defender.armies[0].regiments[2].men=0;},'.men: integer 1..'],
  ['men over MAX_MEN',x=>{x.defender.armies[0].regiments[2].men=C.MAX_MEN+1;},'.men: integer 1..'],
  ['men 1.5',x=>{x.defender.armies[0].regiments[2].men=1.5;},'.men: integer 1..'],
  ['morale 101',x=>{x.attacker.armies[2].morale=101;},'attacker.armies[2].morale: integer 0..100'],
  ['morale -0',x=>{x.attacker.armies[2].morale=-0;},'attacker.armies[2].morale: integer 0..100'],
  ['morale -1',x=>{x.attacker.armies[2].morale=-1;},'attacker.armies[2].morale: integer 0..100'],
  ['cycle',x=>{x.attacker.armies[0].regiments[0]=x.attacker.armies[0];},'keys must be exactly'],
  ['cycle at the top',x=>{x.attacker=x;},'attacker: keys must be exactly'],
  ['throwing getter',x=>{Object.defineProperty(x,'terrain',{get(){throw new Error('trap');},enumerable:true});},'input: unreadable']
];
for(const [label,mutate,expected] of badInputs){
  let x=baseInput();
  const replaced=mutate(x);
  if(replaced!==undefined)x=replaced;
  let errors,out;
  assert.doesNotThrow(()=>{errors=C.validateBattleInput(x);out=C.resolveBattle(x);},label+': never throws');
  assert.ok(errors.some(e=>e.includes(expected)),label+': expected '+expected+', got '+J(errors));
  assert.equal(out,null,label+': resolveBattle gives null');
  assert.deepEqual(C.validateBattleOutcome(x,C.resolveBattle(baseInput())).filter(e=>!e.startsWith('input-')),[],label+': outcome errors are only input errors');
  assert.ok(C.validateBattleOutcome(x,C.resolveBattle(baseInput())).length>0,label+': outcome validation reports the input');
}
{
  // Accepted: regionId and other top-level keys (room for #336, e.g. defenseBonusPct), even cyclic ones; another realm;
  // a deep-frozen input (never mutated).
  const x=baseInput(),reference0=C.resolveBattle(baseInput());
  x.defenseBonusPct=20;x.self=x;
  assert.deepEqual(C.validateBattleInput(x),[]);
  assert.deepStrictEqual(C.resolveBattle(x),reference0,'extra top-level keys are ignored');
  delete x.self;delete x.defenseBonusPct;delete x.regionId;
  assert.deepStrictEqual(C.resolveBattle(x),reference0,'regionId is optional');
  const foreign=vm.runInNewContext('JSON.parse(j)',{j:J(baseInput())});
  assert.notEqual(Object.getPrototypeOf(foreign),Object.prototype);
  assert.deepEqual(C.validateBattleInput(foreign),[]);
  assert.deepStrictEqual(C.resolveBattle(foreign),reference0,'input of another realm');
  const frozen=deepFreeze(baseInput()),snap=J(frozen);
  assert.deepStrictEqual(C.resolveBattle(frozen),reference0);
  assert.equal(J(frozen),snap);
  assert.deepEqual(C.validateBattleInput({...baseInput(),seed:0}),[],'seed 0');
  for(const neutral of [true,false])assert.deepEqual(C.validateBattleInput({...baseInput(),neutral}),[],'neutral '+neutral);
  assert.deepStrictEqual(C.resolveBattle({...baseInput(),neutral:false}),reference0,'neutral:false = no neutral key');
  assert.deepStrictEqual(C.resolveBattle({...baseInput(),neutral:true}),reference({...baseInput(),neutral:true}).outcome,'neutral:true follows the neutral formula');
  assert.deepEqual(C.validateBattleInput({...baseInput(),seed:0xFFFFFFFF}),[],'seed 2^32-1');
}

// ---------------------------------------------------------------- B2 validateBattleOutcome
{
  const input=baseInput(),out=C.resolveBattle(input);
  assert.deepEqual(C.validateBattleOutcome(input,out),[]);
  assert.deepEqual(Object.keys(out),['winner','lossesByRegiment','finalMorale','retreat'],'outcome key order');
  assert.deepEqual(Object.keys(out.lossesByRegiment),input.attacker.armies.concat(input.defender.armies).flatMap(f=>f.regiments.map(g=>g.id)));
  assert.deepEqual(Object.keys(out.finalMorale),input.attacker.armies.concat(input.defender.armies).map(f=>f.armyId));
  const w=out.winner,l=other(w);
  const badOutcomes=[
    ['null',()=>null,'outcome: must be a plain object'],
    ['number',()=>5,'outcome: must be a plain object'],
    ['array',()=>[],'outcome: must be a plain object'],
    ['extra key',o=>{o.loot=3;},'outcome: keys must be exactly'],
    ...['winner','lossesByRegiment','finalMorale','retreat'].map(k=>['missing '+k,o=>{delete o[k];},'outcome: keys must be exactly']),
    ['winner draw',o=>{o.winner='draw';},'outcome.winner:'],
    ['winner undefined',o=>{o.winner=undefined;},'outcome.winner:'],
    ['retreat both',o=>{o.retreat='both';},'outcome.retreat:'],
    ['retreat = winner',o=>{o.retreat=o.winner;},'outcome.retreat: only the beaten side retreats'],
    ['retreat without a winner',o=>{o.winner=null;},'outcome.retreat: must be null without a winner'],
    ['loss over men',o=>{o.lossesByRegiment['a1-r1']=21;},'outcome.lossesByRegiment.a1-r1: integer 0..20'],
    ['loss -1',o=>{o.lossesByRegiment['a1-r1']=-1;},'outcome.lossesByRegiment.a1-r1:'],
    ['loss 1.5',o=>{o.lossesByRegiment['a1-r1']=1.5;},'outcome.lossesByRegiment.a1-r1:'],
    ['loss -0',o=>{o.lossesByRegiment['a1-r1']=-0;},'outcome.lossesByRegiment.a1-r1:'],
    ['loss NaN',o=>{o.lossesByRegiment['a1-r1']=NaN;},'outcome.lossesByRegiment.a1-r1:'],
    ['loss string',o=>{o.lossesByRegiment['a1-r1']='3';},'outcome.lossesByRegiment.a1-r1:'],
    ['missing regiment',o=>{delete o.lossesByRegiment['d2-r3'];},'outcome.lossesByRegiment: missing d2-r3'],
    ['extra regiment',o=>{o.lossesByRegiment['ghost-r1']=0;},'outcome.lossesByRegiment: unexpected key'],
    ['losses as an array',o=>{o.lossesByRegiment=Object.values(o.lossesByRegiment);},'outcome.lossesByRegiment: must be a plain object'],
    ['losses null',o=>{o.lossesByRegiment=null;},'outcome.lossesByRegiment: must be a plain object'],
    ['morale 101',o=>{o.finalMorale.a1=101;},'outcome.finalMorale.a1: integer 0..100'],
    ['morale -1',o=>{o.finalMorale.a1=-1;},'outcome.finalMorale.a1:'],
    ['missing army',o=>{delete o.finalMorale.d2;},'outcome.finalMorale: missing d2'],
    ['extra army',o=>{o.finalMorale.ghost=50;},'outcome.finalMorale: unexpected key'],
    ['morale keyed by regiment',o=>{o.finalMorale={...o.lossesByRegiment};},'outcome.finalMorale: unexpected key']
  ];
  for(const [label,mutate,expected] of badOutcomes){
    let o=copy(out);
    const replaced=mutate(o);
    if(replaced!==undefined||label==='null')o=replaced===undefined?null:replaced;
    const errors=C.validateBattleOutcome(input,o);
    assert.ok(errors.some(e=>e.startsWith(expected)),label+': expected '+expected+', got '+J(errors));
  }
  assert.ok(C.validateBattleOutcome({...input,seed:-1},out).every(e=>e.startsWith('input-')),'input errors are prefixed input-');
  assert.ok(C.validateBattleOutcome({...input,seed:-1},out).length>0);
  // Accepted: a draw (external only), a winner without a retreat, an annihilated winner, another realm, other key orders.
  assert.deepEqual(C.validateBattleOutcome(input,{...copy(out),winner:null,retreat:null}),[],'draw');
  assert.deepEqual(C.validateBattleOutcome(input,{...copy(out),retreat:null}),[],'winner without a retreat');
  assert.deepEqual(C.validateBattleOutcome(input,makeOutcome(input,{winner:w,loss:(g,k)=>k===w?g.men:0,morale:()=>0})),[],'annihilated winner');
  assert.deepEqual(C.validateBattleOutcome(input,makeOutcome(input,{winner:w,loss:g=>g.men,morale:()=>100})),[],'everybody dies');
  assert.deepEqual(C.validateBattleOutcome(input,vm.runInNewContext('JSON.parse(j)',{j:J(out)})),[],'outcome of another realm');
  const shuffled={retreat:out.retreat,finalMorale:out.finalMorale,winner:out.winner,lossesByRegiment:out.lossesByRegiment};
  assert.deepEqual(C.validateBattleOutcome(input,shuffled),[],'key order is free');
  assert.equal(l,out.retreat);
}
{
  // '__proto__' is a valid id (ID_RE): maps are read as own keys and built without assignment.
  for(const [armyId,regId] of [['__proto__','p-r1'],['a9','__proto__']]){
    const input=battle('plains',[force(armyId,[reg(regId,'knight',10),reg('p-r2','levySpear',20)])],[force('d1',[reg('d1-r1','levySpear',20)])],3);
    assert.deepEqual(C.validateBattleInput(input),[]);
    const out=C.resolveBattle(input);
    assert.ok(Object.hasOwn(out.finalMorale,armyId)&&Object.hasOwn(out.lossesByRegiment,regId),'own key '+armyId+'/'+regId);
    assert.deepEqual(C.validateBattleOutcome(input,out),[]);
    assert.deepEqual(C.validateBattleOutcome(input,JSON.parse(J(out))),[],'JSON round trip keeps the own key');
    const missing=JSON.parse(J(out));delete missing.finalMorale[armyId];delete missing.lossesByRegiment[regId];
    assert.equal(C.validateBattleOutcome(input,missing).length,2,'a missing __proto__ key is reported');
    assert.deepEqual(out,reference(input).outcome);
  }
  // ... and applied correctly by the engine: an army called '__proto__' (descriptor) and a regiment called '__proto__'.
  const s=custom([{id:'__proto__',factionId:'azure',regionId:'guadonero',regiments:[{role:'knight',men:10},{role:'levySpear',men:20}]},
    {id:'crimson-host',factionId:'crimson',regionId:'guadonero',regiments:[{role:'levySpear',men:20}]}]);
  const raw=C.serialize(custom([{id:'azure-host',factionId:'azure',regionId:'guadonero',regiments:[{role:'knight',men:10}]},
    {id:'crimson-host',factionId:'crimson',regionId:'guadonero',regiments:[{role:'levySpear',men:20},{role:'archer',men:15}]}]));
  raw.armies[1].regiments[0].id='__proto__'; // ids share one namespace: no army may be called so in the same state
  const t=C.restore(raw);
  assert.ok(t,'a regiment may be called __proto__');
  for(const x of [s,t]){
    let seen=null;
    const r=ok(C.advance(x,1,{resolveBattle:i=>{seen=i;return undefined;}}));
    const out=C.resolveBattle(seen);
    assert.equal(ev(r.events,'battle-resolved').length,1);
    for(const k of SIDES)for(const f of seen[k].armies){
      const a=C.army(x,f.armyId);
      if(!a)continue;
      assert.equal(a.morale,out.finalMorale[f.armyId]);
      assert.deepEqual(a.regiments.map(g=>[g.id,g.men]),f.regiments.map(g=>[g.id,g.men-out.lossesByRegiment[g.id]]).filter(p=>p[1]>0));
    }
    checkValid(x);
    assert.ok(C.restore(C.serialize(x)));
  }
}

// ---------------------------------------------------------------- B3 shared scenario suite
assert.equal(Suite.FORMAT,'conquer.campaign.battle-suite');
assert.equal(Suite.VERSION,1);
assert.ok(Object.isFrozen(Suite));
assertDeepFrozen(Suite.SCENARIOS,'SCENARIOS');
assert.deepEqual([...Suite.SEEDS],[1,2,3,42,20261216,0xDEADBEEF]);
assert.equal(new Set(Suite.SCENARIOS.map(x=>x.id)).size,Suite.SCENARIOS.length,'scenario ids are unique');
for(const sc of Suite.SCENARIOS){
  assert.deepEqual(Object.keys(sc),['id','title','terrain','neutral','attacker','defender','expect','expectAuto']);
  assert.equal(typeof sc.neutral,'boolean');
  assert.ok(typeof sc.title==='string'&&sc.title.length>0);
  assert.deepEqual([sc.attacker.factionId,sc.defender.factionId],['azure','crimson']);
  for(const k of SIDES)for(const f of sc[k].armies)f.regiments.forEach((g,i)=>{
    assert.equal(g.id,f.armyId+'-r'+(i+1));
    assert.equal(g.combatKind,C.CONFIG.roles[g.role].combatKind);
  });
}
{
  const g=scenario('garrison-assault');
  assert.deepEqual(g.defender.armies.map(f=>f.armyId),['roccalta'],'#336 shape: the garrison is a force named after its settlement');
  assert.deepEqual(g.defender.armies[0].regiments.map(x=>[x.role,x.men]),Sc.get('valle-del-guado').settlements[0].garrison.map(x=>[x.role,x.men]));
  const input=Suite.inputOf(scenario('three-armies-vs-two'),5),rev=Suite.reversed(input);
  assertDeepFrozen(input,'inputOf');assertDeepFrozen(rev,'reversed');
  assert.deepEqual(Object.keys(input),['regionId','terrain','attacker','defender','seed'],'same keys the engine gives to hooks');
  const open=Suite.inputOf(scenario('mirror-open-ground'),5);
  assert.deepEqual(Object.keys(open),['regionId','terrain','neutral','attacker','defender','seed'],'neutral ground: the engine adds neutral:true');
  assert.equal(open.neutral,true);
  assert.deepEqual(Suite.SCENARIOS.filter(x=>x.neutral).map(x=>x.id),['mirror-open-ground']);
  // Universal expectations bind every resolver (CAMPAL included): each keeps a pre-luck strength ratio of at least 1.6
  // under CONFIG.battle (the «twice the men» margin, 2/1.25), well above the luck threshold 115/85 = 1.353, so a retune
  // of the automatic resolver cannot quietly push one onto the threshold.
  let universal=0;
  for(const sc of Suite.SCENARIOS)if(sc.expect.winner){
    const {A,D:Dd}=reference(Suite.inputOf(sc,1)),[w,l]=sc.expect.winner==='attacker'?[A,Dd]:[Dd,A];
    assert.ok(w*10>=l*16,sc.id+': universal expectation with a pre-luck ratio of '+(w/l).toFixed(3)+' < 1.6');
    universal++;
  }
  assert.equal(universal,4,'four universal expectations');
  {
    const {A,D:Dd}=reference(Suite.inputOf(scenario('garrison-assault'),1));
    assert.deepEqual([A,Dd],[37250,16950],'garrison-assault: two hosts and knights against the garrison with the hills bonus');
  }
  assert.deepEqual(rev.attacker.armies.map(f=>f.armyId),['a3','a2','a1']);
  assert.deepEqual(rev.attacker.armies[2].regiments.map(x=>x.id),['a1-r3','a1-r2','a1-r1']);
}
const AUTO_SEEDS=[...Array.from({length:25},(_,i)=>i+1),...Suite.SEEDS];
assert.equal(Suite.run(C.resolveBattle,{label:'auto',scope:'auto',seeds:AUTO_SEEDS}),Suite.SCENARIOS.length*AUTO_SEEDS.length);
assert.equal(Suite.run(C.resolveBattle),Suite.SCENARIOS.length*Suite.SEEDS.length,'universal scope, default seeds');
{
  // Meta-tests: the suite catches what it promises to catch.
  const isAssertion=e=>e instanceof assert.AssertionError;
  const swapped=i=>{const o=C.resolveBattle(i);return {...o,winner:o.retreat,retreat:o.winner};};
  assert.throws(()=>Suite.run(swapped,{label:'swapped'}),isAssertion,'a resolver that swaps the winner fails');
  const mirror=scenario('mirror-plains');
  assert.throws(()=>Suite.run(C.resolveBattle,{scope:'auto',seeds:[1],scenarios:[mirror]}),isAssertion,'bothWinners with one winner fails');
  assert.throws(()=>Suite.run(C.resolveBattle,{scenarios:[{...mirror,expect:{winner:'attacker',margin:2}}]}),
    e=>isAssertion(e)&&/unknown expect key/.test(e.message),'unknown expect key');
  assert.throws(()=>Suite.run(C.resolveBattle,{scenarios:[{...mirror,expectAuto:{loser:'attacker'}}]}),
    e=>isAssertion(e)&&/unknown expectAuto key/.test(e.message),'unknown expectAuto key');
  assert.throws(()=>Suite.run(i=>({...C.resolveBattle(i),winner:'draw'})),isAssertion,'an invalid outcome fails');
  const costlyWin=i=>{const o=C.resolveBattle(i);return makeOutcome(i,{winner:o.winner,loss:(g,k)=>k===o.winner?g.men:0});};
  assert.throws(()=>Suite.run(costlyWin,{scenarios:[scenario('two-hosts-vs-one')]}),
    e=>isAssertion(e)&&/smaller share/.test(e.message),'a winner losing a larger share than the loser fails P5');
  const draw=i=>({...C.resolveBattle(i),winner:null,retreat:null});
  assert.throws(()=>Suite.run(draw,{seeds:[1]}),isAssertion,'a draw fails where a winner is expected');
  assert.throws(()=>Suite.run(draw,{scope:'auto',seeds:[1],scenarios:[scenario('tiny')]}),isAssertion,'auto scope: no draws');
  assert.equal(Suite.run(draw,{seeds:[1],scenarios:[scenario('tiny'),scenario('three-armies-vs-two')]}),2,'universal scope admits draws');
  const firstArmyWins=i=>{const o=C.resolveBattle(i),w=i.attacker.armies[0].armyId==='a1'?'attacker':'defender';return {...o,winner:w,retreat:other(w)};};
  assert.throws(()=>Suite.run(firstArmyWins,{scenarios:[scenario('three-armies-vs-two')]}),isAssertion,'order dependence fails P4');
  assert.equal(Suite.run(firstArmyWins,{scenarios:[scenario('three-armies-vs-two')],orderIndependent:false}),Suite.SEEDS.length);
  let calls=0;
  assert.throws(()=>Suite.run(i=>{calls++;return calls%2?C.resolveBattle(i):swapped(i);},{scenarios:[scenario('tiny')]}),isAssertion,'non-determinism fails P3');
}

// ---------------------------------------------------------------- B4 resolver properties
{
  const rand=mulberry(335);
  // Conformance with the documented formula, on ordinary and extreme inputs.
  for(let i=0;i<300;i++){const x=randomInput(rand);assert.deepEqual(C.resolveBattle(x),reference(x).outcome,'formula '+i);}
  // Neutral ground (a region without a settlement): no defender bonus and the labels do not matter. Swapping attacker
  // and defender gives the same result for each faction with every seed (lower factionId draws first, ties drawn).
  for(let i=0;i<400;i++){
    const x=randomInput(rand,{neutral:'random'});
    assert.deepEqual(C.resolveBattle(x),reference(x).outcome,'neutral formula '+i);
    if(x.neutral!==true)continue;
    assert.deepStrictEqual(C.resolveBattle(swapSides(x)),swapOutcome(C.resolveBattle(x)),'neutral ground: labels swapped '+i);
  }
  {
    // Factions named so that the defender has the lower id: it draws first; still label-free.
    const x=battle('forest',[force('a1',[reg('a1-r1','knight',10)])],[force('d1',[reg('d1-r1','infantry',30)])],77);
    x.attacker.factionId='zeta';x.defender.factionId='alfa';x.neutral=true;
    assert.deepEqual(C.resolveBattle(x),reference(x).outcome);
    assert.deepStrictEqual(C.resolveBattle(swapSides(x)),swapOutcome(C.resolveBattle(x)));
    // Outside neutral ground the defender keeps its bonus: with equal hosts the winning faction depends on who holds.
    const winnerFaction=y=>y[C.resolveBattle(y).winner].factionId,mirror=Suite.inputOf(scenario('mirror-plains'),0);
    let differ=0;
    for(let seed=1;seed<=50;seed++){const y={...copy(mirror),seed};if(winnerFaction(swapSides(y))!==winnerFaction(y))differ++;}
    assert.ok(differ>=25,'the holder of the region matters outside neutral ground ('+differ+'/50)');
    for(let seed=1;seed<=50;seed++){const y={...copy(mirror),neutral:true,seed};assert.equal(winnerFaction(swapSides(y)),winnerFaction(y));}
  }
  // Extremes: 1 man, MAX_MEN, morale 0 and 100, many regiments: valid outcomes, safe integers, winners survive.
  for(let i=0;i<500;i++){
    const x=randomInput(rand,{extremes:true,maxArmies:4,maxRegiments:8}),out=C.resolveBattle(x);
    assert.deepEqual(C.validateBattleOutcome(x,out),[],'extreme '+i);
    assert.deepEqual(out,reference(x).outcome,'extreme formula '+i);
    for(const f of x[out.winner].armies)for(const g of f.regiments)assert.ok(out.lossesByRegiment[g.id]<g.men,'a winning regiment survives');
    assert.equal(out.retreat,other(out.winner));
  }
  {
    const big=p=>Array.from({length:3},(_,i)=>force(p+i,Array.from({length:50},(_,j)=>reg(p+i+'-r'+j,'knight',C.MAX_MEN))));
    const x=battle('plains',big('a'),big('d'),99),out=C.resolveBattle(x);
    assert.deepEqual(C.validateBattleOutcome(x,out),[],'3 x 50 regiments of MAX_MEN knights');
    assert.deepEqual(out,reference(x).outcome);
    assert.ok(Number.isSafeInteger(reference(x).A*100));
  }
  // The same forces with twice the men always win, on any terrain, morale, side and seed (2/1.25 = 1.6 > 115/85).
  for(let i=0;i<500;i++){
    const base=randomInput(rand,{menMax:C.MAX_MEN/2}),strong=rand()<0.5?'attacker':'defender';
    const x=copy(base);
    x.defender.armies=base.attacker.armies.map(f=>force('d'+f.armyId,f.regiments.map(g=>reg('d'+g.id,g.role,g.men)),f.morale));
    for(const f of x[strong].armies)for(const g of f.regiments)g.men*=2;
    assert.equal(C.resolveBattle(x).winner,strong,'twice the men '+i+' '+J(x));
  }
  // 115/85 rule: floor(A*85/100) > floor(D*115/100) wins with every seed (and symmetrically).
  let sure={attacker:0,defender:0};
  for(let i=0;i<300;i++){
    const x=randomInput(rand,{menMax:200}),{A,D:Dd}=reference(x);
    const hi=100+B.luckPct,lo=100-B.luckPct;
    const side=Math.floor(A*lo/100)>Math.floor(Dd*hi/100)?'attacker':Math.floor(Dd*lo/100)>=Math.floor(A*hi/100)?'defender':null;
    if(!side)continue;
    sure[side]++;
    for(let k=0;k<5;k++)assert.equal(C.resolveBattle({...x,seed:Math.floor(rand()*4294967296)}).winner,side,'115/85 rule '+i);
  }
  assert.ok(sure.attacker>=30&&sure.defender>=30,'the 115/85 rule saw both sides: '+J(sure));
  // Monotonicity: one more regiment or more morale for the winner never reverses the outcome (same seed).
  for(let i=0;i<1000;i++){
    const x=randomInput(rand),w=C.resolveBattle(x).winner,y=copy(x),f=y[w].armies[Math.floor(rand()*y[w].armies.length)];
    if(rand()<0.5){const role=ROLES[Math.floor(rand()*ROLES.length)];f.regiments.push(reg('extra-'+i,role,1+Math.floor(rand()*60)));}
    else f.morale=Math.min(100,f.morale+1+Math.floor(rand()*50));
    assert.equal(C.resolveBattle(y).winner,w,'monotonicity '+i);
  }
  // Order independence: shuffled armies and regiments give the same outcome.
  for(let i=0;i<100;i++){
    const x=randomInput(rand,{maxArmies:4,maxRegiments:5}),y=copy(x);
    for(const k of SIDES){shuffle(rand,y[k].armies);for(const f of y[k].armies)shuffle(rand,f.regiments);}
    assert.deepStrictEqual(C.resolveBattle(y),C.resolveBattle(x),'shuffle '+i);
  }
  // Terrain, role and morale effects, seed by seed.
  const share=(input,k)=>{const out=C.resolveBattle(input);return [lossesOf(input[k],out),menOf(input[k])];};
  let archersHills=0,archersPlains=0,moraleLosses=[0,0,0];
  for(let seed=1;seed<=50;seed++){
    const kl=Suite.inputOf(scenario('knights-levies-plains'),seed);
    const [plainsLost]=share(kl,'attacker'),[marshLost]=share({...kl,terrain:'marsh'},'attacker');
    assert.ok(plainsLost<marshLost,'knights lose less on plains than in the marsh (seed '+seed+')');
    for(const t of ['forest','mountains'])assert.equal(C.resolveBattle({...kl,terrain:t}).winner,'defender','knights fail in '+t);
    const ah=Suite.inputOf(scenario('archers-hold-hills'),seed);
    const [hillsLost]=share(ah,'defender'),[flatLost]=share({...ah,terrain:'plains'},'defender');
    assert.ok(hillsLost<=flatLost,'defending archers lose no more on hills than on plains (seed '+seed+')');
    archersHills+=hillsLost;archersPlains+=flatLost;
    const host=Suite.inputOf(scenario('broken-morale'),seed);
    const lost=[100,50,10].map(m=>{const x=copy(host);x.attacker.armies[0].morale=m;return share(x,'attacker')[0];});
    assert.ok(lost[0]<=lost[1]&&lost[1]<=lost[2],'lower morale, no fewer losses (seed '+seed+'): '+lost);
    lost.forEach((v,j)=>{moraleLosses[j]+=v;});
  }
  assert.ok(archersHills<archersPlains,'archers lose strictly less on hills over 50 seeds');
  assert.ok(moraleLosses[0]<moraleLosses[1]&&moraleLosses[1]<moraleLosses[2],'morale effect over 50 seeds: '+moraleLosses);
  // The beaten side loses a share of its men at least as large as the winner's (half a man per regiment of rounding).
  for(let i=0;i<500;i++){
    const x=randomInput(rand),out=C.resolveBattle(x),w=x[out.winner],l=x[out.retreat];
    const regs=w.armies.concat(l.armies).reduce((n,f)=>n+f.regiments.length,0);
    assert.ok(lossesOf(l,out)/menOf(l)+regs/(2*Math.min(menOf(l),menOf(w)))>=lossesOf(w,out)/menOf(w),'loser share '+i);
  }
  // An exact tie of the final scores goes to the defender: a mirror battle with luck 110 against 100 (110 * 13000 = 100 * 14300).
  const mirror=Suite.inputOf(scenario('mirror-plains'),0);
  let tieSeed=-1;
  for(let seed=0;seed<200000&&tieSeed<0;seed++){const r=reference({...mirror,seed});if(r.a===r.d)tieSeed=seed;}
  assert.ok(tieSeed>=0,'a tie seed exists');
  assert.equal(C.resolveBattle({...mirror,seed:tieSeed}).winner,'defender','a tie holds for the defender');
  // On neutral ground a tie is decided by a third draw on the local stream (0 = the side that drew first, here azure,
  // the attacker): both outcomes occur, and every one matches the reference.
  {
    const open=Suite.inputOf(scenario('mirror-open-ground'),0),third={attacker:0,defender:0};
    for(let seed=0;seed<400000&&(third.attacker<3||third.defender<3);seed++){
      const r=reference({...open,seed});
      if(r.a!==r.d)continue;
      const out=C.resolveBattle({...open,seed});
      assert.deepEqual(out,r.outcome,'neutral tie '+seed);
      const probe={rng:{seed:0,state:seed}};C.randomInt(probe,31);C.randomInt(probe,31);
      assert.equal(out.winner,C.randomInt(probe,2)===0?'attacker':'defender','neutral tie '+seed+': third draw');
      third[out.winner]++;
    }
    assert.ok(third.attacker>=3&&third.defender>=3,'neutral ties go both ways: '+J(third));
    // Exact odds of an equal fight on neutral ground: the 31 x 31 luck pairs (plus the fair tie draw) give 50%.
    const S=reference(open).A;let wins=0,ties=0;
    for(let la=100-B.luckPct;la<=100+B.luckPct;la++)for(let ld=100-B.luckPct;ld<=100+B.luckPct;ld++){
      const a=Math.floor(S*la/100),d=Math.floor(S*ld/100);if(a>d)wins++;else if(a===d)ties++;}
    assert.equal(2*wins+ties,31*31,'equal hosts on neutral ground: exactly 50%');
    let measured=0;for(let seed=1;seed<=200;seed++)if(C.resolveBattle({...open,seed}).winner==='attacker')measured++;
    assert.ok(measured>=80&&measured<=120,'equal hosts on neutral ground, seeds 1..200: '+measured);
  }
  // Knights weak per man in closed ground: 40 knights attacking 40 men-at-arms holding forest, marsh or mountains lose
  // with every seed, and against 40 foot soldiers holding them each side wins on some seed; on plains they win always.
  {
    const forty=(p,role)=>force(p,[reg(p+'-r1',role,20),reg(p+'-r2',role,20)]);
    for(const terrain of ['forest','marsh','mountains']){
      const foot={attacker:0,defender:0};
      for(let seed=1;seed<=100;seed++){
        assert.equal(C.resolveBattle(battle(terrain,[forty('a1','knight')],[forty('d1','manAtArms')],seed)).winner,'defender','knights vs men-at-arms in '+terrain);
        foot[C.resolveBattle(battle(terrain,[forty('a1','knight')],[forty('d1','infantry')],seed)).winner]++;
      }
      assert.ok(foot.attacker>=10&&foot.defender>=10,'knights vs foot in '+terrain+': '+J(foot));
    }
    for(let seed=1;seed<=100;seed++)assert.equal(C.resolveBattle(battle('plains',[forty('a1','knight')],[forty('d1','manAtArms')],seed)).winner,'attacker');
  }
  // Examples at equal forces (docs): winner about 7/50, loser 18/50, morale about 100 and 70.
  const ex=C.resolveBattle(Suite.inputOf(scenario('mirror-plains'),1));
  assert.deepEqual(ex,{winner:'attacker',lossesByRegiment:{'a1-r1':3,'a1-r2':2,'a1-r3':2,'d1-r1':8,'d1-r2':5,'d1-r3':5},
    finalMorale:{a1:100,d1:69},retreat:'defender'});
}

// ---------------------------------------------------------------- B5 integration in the Valle del Guado (seed 42)
let s=contactGame(),r=ok(C.advance(s,6));
assert.deepEqual(r.events,[
  {seq:4,day:5,type:'movement-arrived',armyId:'crimson-host',factionId:'crimson',regionId:'guadonero'},
  {seq:5,day:7,type:'region-invaded',regionId:'guadonero',settlementId:'torreguado',ownerFactionId:'crimson',invaderFactionId:'azure',armyId:'azure-host'},
  {seq:6,day:7,type:'encounter',regionId:'guadonero',armyIds:['azure-host','crimson-host']},
  {seq:7,day:7,type:'battle-resolved',regionId:'guadonero',terrain:'marsh',seed:2581720956,source:'auto',winner:'defender',
    retreat:'attacker',retreatTo:'pratolungo',attackerFactionId:'azure',defenderFactionId:'crimson',armyIds:['azure-host','crimson-host'],
    attackerMen:50,defenderMen:50,attackerLosses:18,defenderLosses:7},
  {seq:8,day:7,type:'army-retreated',armyId:'azure-host',factionId:'azure',from:'guadonero',to:'pratolungo'}
],'contact, then the battle the same day, then its effects');
assert.deepEqual(s.armies.map(a=>[a.id,a.regionId,a.order,a.morale,a.regiments.map(g=>g.men)]),
  [['azure-host','pratolungo',null,69,[12,10,10]],['crimson-host','guadonero',null,100,[17,13,13]]]);
assert.deepEqual(C.contested(s),[]);
assert.equal(s.rng.state,nextState(42),'one draw: the battle seed');
assert.deepEqual(s.settlements.map(x=>x.factionId),D().settlements.map(x=>x.factionId),'a battle never changes an owner');
checkValid(s);
const afterAuto=J(s);
{
  // A spy hook that returns undefined (built-in resolver) sees battleInput + seed, the next draw of the state.
  const x=contactGame(),seen=[];
  const spy={resolveBattle(i){seen.push(i);return undefined;}};
  ok(C.advance(x,5,spy));
  assert.equal(seen.length,0,'no battle before the contact');
  assert.equal(x.rng.state,42,'no draw while the armies are fed and apart');
  const post=C.restore(C.serialize(x));
  ok(C.advance(post,1,NO_BATTLE));
  const expectedSeed=Math.round(mulberry(42)()*4294967296);
  r=ok(C.advance(x,1,spy));
  assert.equal(seen.length,1);
  assert.deepEqual(Object.keys(seen[0]),['regionId','terrain','attacker','defender','seed']);
  assert.equal(seen[0].seed,expectedSeed);
  assert.equal(seen[0].seed,2581720956);
  assert.deepEqual(seen[0],{...C.battleInput(post,'guadonero'),seed:expectedSeed},'battleInput after the movement, plus the seed');
  assert.equal(J(x),afterAuto,'undefined from the hook = the built-in resolver');
  // The state is what resolveBattle(spied input) says.
  const out=C.resolveBattle(seen[0]);
  for(const k of SIDES)for(const f of seen[0][k].armies){
    const a=C.army(x,f.armyId);
    assert.equal(a.morale,out.finalMorale[f.armyId]);
    assert.deepEqual(a.regiments.map(g=>g.men),f.regiments.map(g=>g.men-out.lossesByRegiment[g.id]).filter(m=>m>0));
  }
  assert.equal(out.retreat,'attacker');
  // Crimson beaten instead (forced outcome): it falls back to Colle Rosso (70), not Montevetta (135).
  const y=contactGame();ok(C.advance(y,5));
  r=ok(C.advance(y,1,forcing({winner:'attacker'})));
  assert.deepEqual(ev(r.events,'army-retreated').map(bare),[{type:'army-retreated',armyId:'crimson-host',factionId:'crimson',from:'guadonero',to:'collerosso'}]);
  assert.equal(ev(r.events,'battle-resolved')[0].source,'hook');
  assert.equal(ev(r.events,'battle-resolved')[0].retreatTo,'collerosso');
  assert.deepEqual([C.army(y,'azure-host').regionId,C.army(y,'crimson-host').regionId],['guadonero','collerosso']);
  assert.deepEqual(C.contested(y),[]);
  checkValid(y);
  // Continuation across the battle: a restored copy taken the day before plays the same day.
  const z=contactGame();ok(C.advance(z,5));
  const z2=C.restore(J(C.serialize(z)));
  assert.deepEqual(ok(C.advance(z2,3)),ok(C.advance(z,3)));
  assert.equal(J(z2),J(z));
}
{
  // A #334 state with a stand-off (no battle events) is still a valid v1 state: its stand-off is fought on the first tick.
  const x=contactGame();ok(C.advance(x,6,NO_BATTLE));
  assert.ok(!x.events.some(e=>e.type==='battle-resolved'));
  const y=C.restore(J(C.serialize(x)));
  assert.deepStrictEqual(y,x);
  r=ok(C.advance(y,1));
  assert.equal(ev(r.events,'battle-resolved').length,1);
  assert.equal(ev(r.events,'encounter').length,0,'a stand-off that is fought is not a new encounter');
}

// ---------------------------------------------------------------- B6 one code path for auto, hook and external outcomes
{
  const runs=[];
  let a=contactGame();runs.push([ok(C.advance(a,6)).events,a,'auto']);
  a=contactGame();runs.push([ok(C.advance(a,6,{resolveBattle:i=>C.resolveBattle(i)})).events,a,'hook']);
  for(const via of ['applyBattle','command']){
    const {x,input}=pendingGame(),outcome=C.resolveBattle(input);
    const before=x.events.length;
    const res=via==='applyBattle'?ok(C.applyBattle(x,{input,outcome})):ok(C.command(x,{type:'battle-outcome',input,outcome}));
    assert.deepEqual(res.events,x.events.slice(before),'applyBattle returns copies of the events it emitted');
    assert.deepEqual(res.events.map(e=>e.type),['battle-resolved','army-retreated']);
    const all=x.events.filter(e=>e.seq>=4);
    runs.push([all,x,'external']);
  }
  const strip=list=>list.map(e=>{const o={...e};delete o.seq;delete o.source;return o;});
  for(const [events,x,source] of runs){
    assert.equal(J(x.armies),J(runs[0][1].armies),source+': armies');
    assert.equal(J(x.settlements),J(runs[0][1].settlements),source+': settlements');
    assert.deepEqual(x.rng,runs[0][1].rng,source+': rng (the seed is drawn even when the battle is postponed)');
    assert.equal(x.day,7);
    assert.deepEqual(strip(events),strip(runs[0][0]),source+': events');
    assert.equal(ev(events,'battle-resolved')[0].source,source);
    checkValid(x);
  }
}

// ---------------------------------------------------------------- B7 postponed battles and applyBattle
{
  const {x,input}=pendingGame();
  checkValid(x);
  assert.ok(C.serialize(x),'a pending battle is a valid, saveable v1 state');
  assert.deepEqual(C.contested(x).map(k=>k.regionId),['guadonero']);
  const outcome=C.resolveBattle(input);
  // Stand-off while postponed: one draw per contested region per day, no losses.
  {
    const y=C.restore(C.serialize(x)),state0=y.rng.state,men=J(y.armies.map(a=>a.regiments));
    let calls=0;
    r=ok(C.advance(y,4,{resolveBattle:()=>{calls++;return null;}}));
    assert.equal(calls,4,'offered again every day');
    assert.equal(y.rng.state,nextState(state0,4));
    assert.equal(ev(r.events,'battle-resolved').length,0);
    assert.equal(J(y.armies.map(a=>a.regiments)),men);
    assert.equal(C.contested(y).length,1);
  }
  // Rejections, in order.
  rejects(x,()=>C.applyBattle(x,null),'unknown-region');
  rejects(x,()=>C.applyBattle(x,{input:null,outcome}),'unknown-region');
  rejects(x,()=>C.applyBattle(x,{input:{...input,regionId:'atlantide'},outcome}),'unknown-region');
  rejects(x,()=>C.applyBattle(x,{input:{...input,regionId:'toString'},outcome}),'unknown-region');
  rejects(x,()=>C.applyBattle(x,{get input(){throw new Error('trap');},outcome}),'unknown-region');
  rejects(x,()=>C.applyBattle(x,{input:{...input,regionId:'altopiano'},outcome}),'no-battle');
  {
    const tampered=copy(input);tampered.attacker.armies[0].regiments[0].men=5;
    rejects(x,()=>C.applyBattle(x,{input:tampered,outcome}),'stale-battle');
    const relabelled=copy(input);relabelled.terrain='plains';
    rejects(x,()=>C.applyBattle(x,{input:relabelled,outcome}),'stale-battle');
  }
  rejects(x,()=>C.applyBattle(x,{input,outcome:{}}),'invalid-outcome');
  rejects(x,()=>C.applyBattle(x,{input,outcome:null}),'invalid-outcome');
  rejects(x,()=>C.applyBattle(x,{input,outcome:{...outcome,winner:'draw'}}),'invalid-outcome');
  {
    const noSeed=copy(input);delete noSeed.seed;
    rejects(x,()=>C.applyBattle(x,{input:noSeed,outcome}),'invalid-outcome');
    rejects(x,()=>C.applyBattle(x,{input:{...input,seed:-1},outcome}),'invalid-outcome');
  }
  rejects(x,()=>C.command(x,{type:'battle-outcome',input,outcome:{}}),'invalid-outcome');
  rejects(x,()=>C.command(x,{type:'battle-outcome'}),'unknown-region');
  // A battle outcome belongs to the host (view, CAMPAL adapter), never to an order source speaking for a faction
  // (scripted opponent #337): any factionId is refused, even one of the two sides, before every other check but game-over.
  for(const factionId of ['azure','crimson','nobody-faction',null,'']){
    rejects(x,()=>C.applyBattle(x,{input,outcome,factionId}),'not-owner');
    rejects(x,()=>C.command(x,{type:'battle-outcome',factionId,input,outcome}),'not-owner');
  }
  rejects(x,()=>C.command(x,{type:'battle-outcome',factionId:'azure'}),'not-owner');
  rejects(x,()=>C.applyBattle(x,{get factionId(){throw new Error('trap');},input,outcome}),'not-owner');
  {
    const y=C.restore(C.serialize(x));
    ok(C.applyBattle(y,{input,outcome,factionId:undefined})); // an absent factionId, as for the other commands
  }
  // The comparison with battleInput ignores key order and the order of armies and regiments (the resolver contract makes
  // them irrelevant); the engine still applies its own copy, so the result is the one of the engine's input.
  {
    const reference=C.restore(C.serialize(x));ok(C.applyBattle(reference,{input,outcome}));
    const rebuilt=i=>{const o={seed:i.seed,defender:{},attacker:{},terrain:i.terrain,regionId:i.regionId};
      for(const k of SIDES){o[k]={armies:i[k].armies.slice().reverse().map(f=>({regiments:f.regiments.slice().reverse().map(g=>({men:g.men,combatKind:g.combatKind,id:g.id,role:g.role})),
        morale:f.morale,armyId:f.armyId})),factionId:i[k].factionId};}
      return o;};
    const y=C.restore(C.serialize(x));
    ok(C.applyBattle(y,{input:rebuilt(input),outcome}));
    assert.equal(J(y),J(reference),'a rebuilt input (keys and lists in another order) applies like the original');
    const z=C.restore(C.serialize(x));
    ok(C.applyBattle(z,{input:{...copy(input),neutral:false},outcome}));
    assert.equal(J(z),J(reference),'neutral:false = no neutral key');
    rejects(x,()=>C.applyBattle(x,{input:{...copy(input),neutral:true},outcome}),'stale-battle');
    const swapped={...copy(input),attacker:copy(input.defender),defender:copy(input.attacker)};
    rejects(x,()=>C.applyBattle(x,{input:swapped,outcome}),'stale-battle');
    const twice=copy(input);twice.attacker.armies[0].regiments[0].id=twice.attacker.armies[0].regiments[1].id;
    rejects(x,()=>C.applyBattle(x,{input:twice,outcome}),'stale-battle');
    const extra=copy(input);extra.attacker.armies[0].banner='blue';
    rejects(x,()=>C.applyBattle(x,{input:extra,outcome}),'stale-battle');
    const cyclic=copy(input);cyclic.attacker.armies[0].regiments[0].self=cyclic;
    rejects(x,()=>C.applyBattle(x,{input:cyclic,outcome}),'stale-battle');
  }
  {
    // Several armies per side: reversed armies and regiments still match; a regiment moved to another army does not.
    const game=()=>custom([{id:'A1',factionId:'azure',regionId:'guadonero',regiments:[{role:'levySpear',men:20},{role:'archer',men:15}]},
      {id:'A2',factionId:'azure',regionId:'guadonero',regiments:[{role:'knight',men:10},{role:'infantry',men:15}]},
      {id:'B',factionId:'crimson',regionId:'guadonero',regiments:[{role:'manAtArms',men:20},{role:'levyArcher',men:20}]}]);
    const auto=game();ok(C.advance(auto,1));
    const y=game();let held=null;
    ok(C.advance(y,1,{resolveBattle:i=>{held=i;return null;}}));
    assert.deepEqual(held.attacker.armies.map(f=>f.armyId),['A1','A2']);
    const out=C.resolveBattle(held);
    rejects(y,()=>C.applyBattle(y,{input:Suite.reversed(held),outcome:{...out,winner:'draw'}}),'invalid-outcome');
    const moved=copy(held);moved.attacker.armies[1].regiments.push(moved.attacker.armies[0].regiments.pop());
    rejects(y,()=>C.applyBattle(y,{input:moved,outcome:out}),'stale-battle');
    ok(C.applyBattle(y,{input:Suite.reversed(held),outcome:out}));
    const strip=list=>list.map(e=>{const o={...e};delete o.source;return o;});
    assert.equal(J(y.armies),J(auto.armies),'reversed lists: same armies as the automatic path');
    assert.deepEqual(strip(y.events),strip(auto.events),'same events, in the engine order');
  }
  // The seed of an external outcome is the one the caller declares (the engine keeps no record of the seeds it drew for
  // postponed battles): any valid seed is accepted and recorded as such, with source 'external'.
  {
    const y=C.restore(C.serialize(x));
    const declared=input.seed===123?124:123;
    const res=ok(C.applyBattle(y,{input:{...copy(input),seed:declared},outcome}));
    assert.deepEqual([res.events[0].seed,res.events[0].source],[declared,'external']);
  }
  {
    // A recruit joins Crimson's host: the forces changed.
    const y=C.restore(C.serialize(x));
    assert.equal(ok(C.recruit(y,{settlementId:'torreguado',role:'levySpear'})).armyId,'crimson-host');
    rejects(y,()=>C.applyBattle(y,{input,outcome}),'stale-battle');
  }
  {
    // A day passed (postponed again): Crimson rested at home and its morale changed.
    const p=pendingGame(d=>{d.armies[1].morale=50;});
    assert.equal(p.input.defender.armies[0].morale,80);
    ok(C.advance(p.x,1,NO_BATTLE));
    rejects(p.x,()=>C.applyBattle(p.x,{input:p.input,outcome:C.resolveBattle(p.input)}),'stale-battle');
  }
  {
    const y=C.restore(C.serialize(x));
    for(const id of ['torreguado','rocca-rossa','vettalta'])ok(C.transferSettlement(y,id,'azure'));
    rejects(y,()=>C.applyBattle(y,{input,outcome}),'game-over');
    rejects(y,()=>C.command(y,{type:'battle-outcome',input,outcome}),'game-over');
  }
  {
    // A draw (external only) leaves the region contested: it is fought again on the next tick.
    const y=C.restore(C.serialize(x));
    const draw=makeOutcome(input,{winner:null,loss:()=>1,morale:f=>f.morale-5});
    r=ok(C.applyBattle(y,{input,outcome:draw}));
    assert.deepEqual(r.events.map(bare),[{type:'battle-resolved',regionId:'guadonero',terrain:'marsh',seed:input.seed,source:'external',
      winner:null,retreat:null,retreatTo:null,attackerFactionId:'azure',defenderFactionId:'crimson',armyIds:['azure-host','crimson-host'],
      attackerMen:50,defenderMen:50,attackerLosses:3,defenderLosses:3}]);
    assert.deepEqual(y.armies.map(a=>[a.regionId,a.morale,C.armyMen(a)]),[['guadonero',95,47],['guadonero',95,47]]);
    assert.deepEqual(C.contested(y).map(k=>k.regionId),['guadonero']);
    let calls=0;
    r=ok(C.advance(y,1,{resolveBattle:()=>{calls++;return undefined;}}));
    assert.equal(calls,1);
    assert.equal(ev(r.events,'battle-resolved')[0].source,'auto');
    assert.deepEqual(C.contested(y),[]);
    checkValid(y);
  }
  {
    // A pending battle survives serialize/restore: applying the outcome to both states gives the same JSON.
    const a=C.restore(C.serialize(x)),b=C.restore(J(C.serialize(x)));
    assert.deepEqual(ok(C.applyBattle(b,{input:copy(input),outcome:copy(outcome)})),ok(C.applyBattle(a,{input,outcome})));
    assert.equal(J(a),J(b));
    checkValid(a);
    // The caller's input is never used for the update: mutating it afterwards changes nothing.
    rejects(a,()=>C.applyBattle(a,{input,outcome}),'no-battle');
  }
}

// ---------------------------------------------------------------- B8 hooks
{
  const {x}=pendingGame();
  for(const h of [null,5,'x',[],()=>null,{resolveBattle:5},{resolveBattle:'f'},{resolveBattle:null}])rejects(x,()=>C.advance(x,1,h),'invalid-hooks');
  rejects(x,()=>C.advance(x,0,5),'invalid-days');
  {
    const over=C.restore(C.serialize(x));
    for(const id of ['torreguado','rocca-rossa','vettalta'])ok(C.transferSettlement(over,id,'azure'));
    rejects(over,()=>C.advance(over,1,5),'invalid-hooks');
    rejects(over,()=>C.advance(over,1,NO_BATTLE),'game-over');
  }
  // Empty hooks behave as no hooks.
  {
    const results=[undefined,{},{resolveBattle:undefined}].map(h=>{const y=C.restore(C.serialize(x));const q=ok(C.advance(y,2,h));return J([q,y]);});
    assert.equal(results[1],results[0]);assert.equal(results[2],results[0]);
  }
  // An invalid outcome on day 3 of advance(6) rolls the whole call back.
  const before=J(x);
  let calls=0;
  assert.deepEqual(C.advance(x,6,{resolveBattle:()=>++calls<3?null:{winner:'attacker'}}),{ok:false,reason:'invalid-outcome'});
  assert.equal(calls,3);
  assert.equal(J(x),before,'byte for byte as before the call');
  for(const bad of [i=>({...C.resolveBattle(i),retreat:'both'}),()=>5,()=>'x',i=>i,()=>Promise.resolve(null),()=>{const o={};o.self=o;return o;}])
    rejects(x,()=>C.advance(x,2,{resolveBattle:bad}),'invalid-outcome');
  // A throwing hook: the state is restored and the error rethrown.
  const boom=new Error('hook failed');calls=0;
  assert.throws(()=>C.advance(x,6,{resolveBattle:()=>{if(++calls===2)throw boom;return null;}}),e=>e===boom);
  assert.equal(J(x),before);
  checkValid(x);
  // A hook gets a copy: mutating it never touches the state, nor the input the engine resolves.
  {
    const y=C.restore(C.serialize(x)),men=J(y.armies);
    ok(C.advance(y,1,{resolveBattle(i){i.attacker.armies[0].regiments[0].men=9999;i.defender.factionId='x';i.seed=0;return null;}}));
    assert.equal(J(y.armies.map(a=>a.regiments)),J(JSON.parse(men).map(a=>a.regiments)));
    const z=contactGame();ok(C.advance(z,5));
    ok(C.advance(z,1,{resolveBattle(i){for(const k of SIDES)for(const f of i[k].armies){f.morale=0;for(const g of f.regiments)g.men=C.MAX_MEN;}i.seed=7;}}));
    assert.equal(J(z),afterAuto,'the built-in resolver used the engine\'s own input');
  }
  // Two battles on the same day, in s.regions order, one seed each: postponing one never skips the other.
  {
    const two=()=>custom([{id:'A1',factionId:'azure',regionId:'guadonero'},{id:'B1',factionId:'crimson',regionId:'guadonero'},
      {id:'B2',factionId:'crimson',regionId:'collerosso'},{id:'A2',factionId:'azure',regionId:'collerosso'}]);
    const y=two(),state0=y.rng.state,seen=[];
    r=ok(C.advance(y,1,{resolveBattle:i=>{seen.push([i.regionId,i.seed]);return i.regionId==='guadonero'?null:undefined;}}));
    const probe={rng:{seed:0,state:state0}};
    assert.deepEqual(seen,[['guadonero',C.randomSeed(probe)],['collerosso',C.randomSeed(probe)]]);
    assert.deepEqual(ev(r.events,'battle-resolved').map(e=>e.regionId),['collerosso']);
    assert.deepEqual(C.contested(y).map(k=>k.regionId),['guadonero']);
    assert.equal(y.rng.state,nextState(state0,2));
    const z=two();
    r=ok(C.advance(z,1));
    assert.deepEqual(ev(r.events,'battle-resolved').map(e=>[e.regionId,e.seed]),seen,'auto: both, in region order');
    assert.deepEqual(C.contested(z),[]);
    checkValid(y);checkValid(z);
  }
  // A hook's outcome is copied before validation: a getter is read once.
  {
    const y=C.restore(C.serialize(x));let reads=0;
    r=ok(C.advance(y,1,{resolveBattle(i){const o=makeOutcome(i,{winner:'attacker'});let w='attacker';
      Object.defineProperty(o,'winner',{enumerable:true,get(){reads++;const v=w;w='defender';return v;}});return o;}}));
    assert.equal(reads,1);
    assert.equal(ev(r.events,'battle-resolved')[0].winner,'attacker');
  }
}

// ---------------------------------------------------------------- B9 retreat and destruction (forced outcomes)
{
  s=fresh();
  assert.equal(C.retreatDestination(s,'guadonero','crimson'),'collerosso','cheapest friendly neighbour (70 < 135)');
  assert.equal(C.retreatDestination(s,'guadonero','azure'),'pratolungo');
  assert.equal(C.retreatDestination(s,'montevetta','azure'),null,'no friendly neighbour');
  assert.equal(C.retreatDestination(s,'atlantide','azure'),null);
  const blocked=custom([{id:'A1',factionId:'azure',regionId:'guadonero'},{id:'B',factionId:'crimson',regionId:'guadonero'},
    {id:'A2',factionId:'azure',regionId:'collerosso'}]);
  assert.equal(C.retreatDestination(blocked,'guadonero','crimson'),'montevetta','a neighbour held by the enemy is not a refuge');
  // Both refuges held by Azure: Crimson's army is destroyed.
  const trapped=custom([{id:'A1',factionId:'azure',regionId:'guadonero'},{id:'B',factionId:'crimson',regionId:'guadonero'},
    {id:'A2',factionId:'azure',regionId:'collerosso'},{id:'A3',factionId:'azure',regionId:'montevetta'}]);
  assert.equal(C.retreatDestination(trapped,'guadonero','crimson'),null);
  r=ok(C.advance(trapped,1,forcing({winner:'attacker'})));
  assert.deepEqual(r.events.map(e=>e.type),['battle-resolved','army-destroyed']);
  assert.equal(r.events[0].retreatTo,null,'nobody reaches a refuge');
  assert.equal(r.events[0].retreat,'defender');
  assert.deepEqual(bare(r.events[1]),{type:'army-destroyed',armyId:'B',factionId:'crimson',regionId:'guadonero',cause:'no-retreat'});
  assert.equal(C.army(trapped,'B'),null);
  checkValid(trapped);
  // Equal costs: the lower region index wins, whatever the road order (square map).
  for(const reversedRoads of [false,true]){
    const x=custom([{id:'A',factionId:'azure',regionId:'nord'},{id:'B',factionId:'crimson',regionId:'nord'}],
      d=>square(d,[['n','nord','azure'],['e','est','crimson'],['o','ovest','crimson'],['s','sud','crimson']],reversedRoads));
    assert.equal(C.retreatDestination(x,'nord','crimson'),'est');
    r=ok(C.advance(x,1,forcing({winner:'defender'})));
    assert.deepEqual(ev(r.events,'army-retreated').map(e=>e.to),['est'],'tie broken by region index');
  }
  // A neighbour without a settlement is never a refuge, even when empty.
  {
    const x=custom([{id:'A',factionId:'azure',regionId:'nord'},{id:'B',factionId:'crimson',regionId:'nord'}],
      d=>square(d,[['n','nord','azure'],['s','sud','crimson']]));
    assert.equal(C.retreatDestination(x,'nord','crimson'),null);
    r=ok(C.advance(x,1,forcing({winner:'defender'})));
    assert.deepEqual(ev(r.events,'army-destroyed').map(e=>[e.armyId,e.cause]),[['B','no-retreat']]);
  }
  // A beaten side with several armies: all of them fall back to the same region and lose their orders.
  {
    const x=custom([{id:'A1',factionId:'azure',regionId:'guadonero'},{id:'A2',factionId:'azure',regionId:'guadonero'},
      {id:'B',factionId:'crimson',regionId:'guadonero'}]);
    ok(C.march(x,{armyId:'A1',to:'montevetta'}));ok(C.march(x,{armyId:'A2',to:'collerosso'}));
    r=ok(C.advance(x,1,forcing({winner:'defender'})));
    assert.deepEqual(ev(r.events,'army-retreated').map(bare),[
      {type:'army-retreated',armyId:'A1',factionId:'azure',from:'guadonero',to:'pratolungo'},
      {type:'army-retreated',armyId:'A2',factionId:'azure',from:'guadonero',to:'pratolungo'}]);
    assert.deepEqual(['A1','A2'].map(id=>[C.army(x,id).regionId,C.army(x,id).order]),[['pratolungo',null],['pratolungo',null]]);
    assert.deepEqual(C.army(x,'B').order,null);
    assert.equal(ev(r.events,'battle-resolved')[0].retreatTo,'pratolungo');
  }
  // The winner, holding the region on its way out, keeps its order and progress and leaves the next day.
  {
    const x=custom([{id:'A',factionId:'azure',regionId:'pratolungo'},{id:'B',factionId:'crimson',regionId:'guadonero'}]);
    ok(C.march(x,{armyId:'B',to:'montevetta'}));ok(C.march(x,{armyId:'A',to:'guadonero'}));
    r=ok(C.advance(x,3,forcing({winner:'defender'})));
    assert.equal(ev(r.events,'battle-resolved').length,1,'A entered while B was still on its leg (120 < 135)');
    assert.deepEqual(C.army(x,'B').order,{type:'march',path:['montevetta'],progress:120},'the winner keeps its order');
    assert.deepEqual([C.army(x,'A').regionId,C.army(x,'A').order],['pratolungo',null]);
    r=ok(C.advance(x,1));
    assert.deepEqual(ev(r.events,'movement-arrived').map(e=>[e.armyId,e.regionId]),[['B','montevetta']]);
  }
  // A regiment at 0 is removed; an army left without regiments is destroyed (cause 'battle'), even on the winning side.
  {
    const x=custom([{id:'A1',factionId:'azure',regionId:'guadonero',regiments:[{role:'levySpear',men:20},{role:'archer',men:15}]},
      {id:'A2',factionId:'azure',regionId:'guadonero',regiments:[{role:'knight',men:10}]},{id:'B',factionId:'crimson',regionId:'guadonero'}]);
    const [g1,g2]=C.army(x,'A1').regiments.map(g=>g.id),g3=C.army(x,'A2').regiments[0].id;
    r=ok(C.advance(x,1,forcing({winner:'attacker',loss:g=>g.id===g1||g.id===g3?g.men:g.id===g2?4:0,morale:(f,k)=>k==='attacker'?90:30})));
    assert.deepEqual(r.events.map(e=>[e.type,e.armyId||e.regionId,e.cause]),
      [['battle-resolved','guadonero',undefined],['army-destroyed','A2','battle'],['army-retreated','B',undefined]]);
    assert.deepEqual(r.events[0].attackerLosses,20+4+10);
    assert.deepEqual(C.army(x,'A1').regiments.map(g=>[g.id,g.men]),[[g2,11]]);
    assert.deepEqual([C.army(x,'A1').morale,C.army(x,'B').morale],[90,30]);
    assert.equal(C.army(x,'A2'),null);
    checkValid(x);
  }
  // An external winner may be annihilated: the engine destroys it; a beaten side wiped out by the losses retreats nowhere.
  {
    const x=custom([{id:'A',factionId:'azure',regionId:'guadonero'},{id:'B',factionId:'crimson',regionId:'guadonero'}]);
    r=ok(C.advance(x,1,forcing({winner:'attacker',loss:g=>g.men})));
    assert.deepEqual(r.events.map(e=>[e.type,e.armyId,e.cause]),[['battle-resolved',undefined,undefined],['army-destroyed','A','battle'],['army-destroyed','B','battle']]);
    assert.equal(r.events[0].retreatTo,null);
    assert.deepEqual(x.armies,[]);
    checkValid(x);
  }
}

// ---------------------------------------------------------------- B10 several armies, recruits and army order
{
  // Two Azure armies against Crimson's host: losses and morale on both, every army listed, a common retreat.
  const m=fresh();
  const x=ok(C.recruit(m,{settlementId:'borgoprati',role:'levySpear'})).armyId;
  ok(C.march(m,{armyId:'azure-host',to:'pratolungo'}));ok(C.march(m,{armyId:'crimson-host',to:'guadonero'}));
  ok(C.advance(m,4));
  ok(C.march(m,{armyId:'azure-host',to:'guadonero'}));ok(C.march(m,{armyId:x,to:'guadonero'}));
  let seen=null;
  r=ok(C.advance(m,3,{resolveBattle:i=>{seen=i;return undefined;}}));
  assert.deepEqual(seen.attacker.armies.map(f=>f.armyId),['azure-host',x]);
  const out=C.resolveBattle(seen),bt=ev(r.events,'battle-resolved')[0];
  assert.deepEqual(bt.armyIds,['azure-host',x,'crimson-host']);
  assert.deepEqual([bt.attackerMen,bt.defenderMen],[70,50]);
  for(const k of SIDES)for(const f of seen[k].armies){
    const a=C.army(m,f.armyId);
    assert.equal(a.morale,out.finalMorale[f.armyId]);
    assert.deepEqual(a.regiments.map(g=>g.men),f.regiments.map(g=>g.men-out.lossesByRegiment[g.id]).filter(v=>v>0));
  }
  const beaten=seen[out.retreat].armies.map(f=>f.armyId),refuge=out.retreat==='attacker'?'pratolungo':'collerosso';
  assert.deepEqual(ev(r.events,'army-retreated').map(e=>[e.armyId,e.to]),beaten.map(id=>[id,refuge]));
  for(const id of beaten)assert.equal(C.army(m,id).regionId,refuge);
  checkValid(m);
}
{
  // A recruit in a contested region fights on the next tick, without an encounter.
  const m=fresh();
  ok(C.march(m,{armyId:'crimson-host',to:'pratolungo'}));
  ok(C.advance(m,10));
  const k=ok(C.recruit(m,{settlementId:'borgoprati',role:'levySpear'}));
  assert.equal(C.contested(m).length,1);
  r=ok(C.advance(m,1));
  assert.equal(ev(r.events,'encounter').length,0);
  const bt=ev(r.events,'battle-resolved');
  assert.equal(bt.length,1);
  assert.deepEqual([bt[0].regionId,bt[0].attackerFactionId,bt[0].defenderFactionId,bt[0].armyIds],['pratolungo','crimson','azure',['crimson-host',k.armyId]]);
  assert.deepEqual(C.contested(m),[]);
}
{
  // In a region without a settlement the defender label goes to the faction with the lower index in s.factions (Azure),
  // whatever the order of s.armies (#335 rule; #334 took the first army); the input is neutral (no defender bonus).
  const states=[false,true].map(rev=>{
    const armies=[{id:'B',factionId:'crimson',regionId:'est',regiments:[{role:'knight',men:10}]},{id:'A',factionId:'azure',regionId:'est'}];
    return custom(rev?armies.reverse():armies,d=>square(d,[['n','nord','azure'],['s','sud','crimson']]));
  });
  for(const x of states)assert.deepEqual(C.contested(x).map(k=>[k.defender.factionId,k.attacker.factionId]),[['azure','crimson']]);
  for(const x of states)assert.deepEqual(Object.keys(C.battleInput(x,'est')),['regionId','terrain','neutral','attacker','defender']);
  assert.equal(C.battleInput(states[0],'est').neutral,true);
  {
    const x=contactGame();ok(C.advance(x,6,NO_BATTLE));
    assert.deepEqual(Object.keys(C.battleInput(x,'guadonero')),['regionId','terrain','attacker','defender'],'a region with a settlement is not neutral');
  }
  // Regiment ids follow the descriptor order, so the comparison uses roles and men.
  const runs=states.map(x=>{
    const q=ok(C.advance(x,1));
    return {events:q.events.map(e=>{const o=bare(e);if(o.armyIds)o.armyIds=[...o.armyIds].sort();return J(o);}).sort(),
      armies:x.armies.map(a=>J([a.id,a.regionId,a.order,a.morale,a.provisions,a.regiments.map(g=>[g.role,g.men])])).sort(),rng:x.rng};
  });
  assert.equal(runs[0].events.filter(e=>e.includes('"battle-resolved"')).length,1);
  assert.deepEqual(runs[1],runs[0],'same events (up to the order of armyIds), armies and rng');
}
{
  // Neutral ground is nobody's: map A (Azure) - W (no settlement, plains) - B (Crimson), Crimson waits in W and Azure
  // marches in. Listing the factions the other way round swaps the labels but changes nothing for either faction, with
  // every seed; with equal hosts the invader wins about half of the battles (#334-style index defender: 153/200).
  const host=[{role:'levySpear',men:20},{role:'infantry',men:15},{role:'archer',men:15}];
  const line=(seed,reverseFactions)=>{
    const d=D();
    d.regions=[{id:'A',name:'A',terrain:'plains',x:0,y:0},{id:'W',name:'W',terrain:'plains',x:1,y:0},{id:'B',name:'B',terrain:'plains',x:2,y:0}];
    d.roads=[{a:'A',b:'W',leagues:4},{a:'W',b:'B',leagues:4}];
    d.settlements=[{id:'sa',name:'sa',regionId:'A',factionId:'azure'},{id:'sb',name:'sb',regionId:'B',factionId:'crimson'}];
    d.armies=[{id:'az',name:'az',factionId:'azure',regionId:'A',regiments:host},{id:'cr',name:'cr',factionId:'crimson',regionId:'W',regiments:host}];
    if(reverseFactions)d.factions.reverse();
    const x=C.newCampaign(d,{seed});
    ok(C.march(x,{armyId:'az',to:'W'}));
    const res=ok(C.advance(x,2));
    const bt=ev(res.events,'battle-resolved');
    assert.equal(bt.length,1);
    const k=bt[0],winnerFaction=k.winner==='attacker'?k.attackerFactionId:k.defenderFactionId;
    return {labels:[k.attackerFactionId,k.defenderFactionId],winnerFaction,retreatTo:k.retreatTo,
      losses:{[k.attackerFactionId]:k.attackerLosses,[k.defenderFactionId]:k.defenderLosses},
      armies:x.armies.map(a=>J([a.id,a.regionId,a.morale,a.regiments.map(g=>g.men)])).sort(),rng:x.rng.state};
  };
  let invaderWins=0;
  for(let seed=1;seed<=200;seed++){
    const p=line(seed,false),q=line(seed,true);
    assert.deepEqual([p.labels,q.labels],[['crimson','azure'],['azure','crimson']],'the labels follow the faction order');
    const strip=o=>({...o,labels:undefined});
    assert.deepEqual(strip(q),strip(p),'seed '+seed+': the faction order changes nothing on neutral ground');
    if(p.winnerFaction==='azure')invaderWins++;
  }
  assert.ok(invaderWins>=80&&invaderWins<=120,'equal hosts on neutral ground: the invader wins '+invaderWins+'/200');
}
{
  // duel() of T7 with battles active: reversing the descriptor's armies gives the same canonical states and events.
  const canon=x=>({armies:x.armies.map(a=>[a.id,a.regionId,J(a.order),a.morale,a.provisions,J(a.regiments.map(g=>[g.role,g.men]))]).sort(),
    contested:J(C.contested(x)),settlements:J(x.settlements),rng:J(x.rng)});
  const canonEvents=list=>list.map(e=>{const o=bare(e);if(o.armyIds)o.armyIds=[...o.armyIds].sort();return J(o);}).sort();
  function duel(a,b,days){
    const runs=[false,true].map(rev=>{
      const d=D();
      d.armies=[{id:'A',name:'A',factionId:'azure',regionId:a.from,regiments:a.regiments},{id:'B',name:'B',factionId:'crimson',regionId:b.from,regiments:b.regiments}];
      if(rev)d.armies.reverse();
      const x=C.newCampaign(d,{seed:9});
      ok(C.march(x,{armyId:'A',to:a.to}));ok(C.march(x,{armyId:'B',to:b.to}));
      const daily=[];
      for(let i=0;i<days;i++)daily.push(canonEvents(ok(C.advance(x,1)).events));
      checkValid(x);
      return {x,daily,canon:canon(x)};
    });
    assert.deepEqual(runs[1].daily,runs[0].daily,'same events whatever the army order');
    assert.deepEqual(runs[1].canon,runs[0].canon,'same final state whatever the army order');
    return runs[0];
  }
  const knights=[{role:'knight',men:10}],levies=[{role:'levySpear',men:20}];
  let run=duel({from:'pratolungo',to:'montevetta',regiments:knights},{from:'guadonero',to:'pratolungo',regiments:levies},4);
  assert.ok(run.daily[1].some(e=>e.includes('"battle-resolved"')),'A meets B on its leg out: battle');
  run=duel({from:'pratolungo',to:'guadonero',regiments:knights},{from:'collerosso',to:'guadonero',regiments:levies},3);
  assert.ok(run.daily[1].some(e=>e.includes('"battle-resolved"')),'both arrive: battle');
  assert.deepEqual(C.contested(run.x),[]);
  run=duel({from:'pratolungo',to:'guadonero',regiments:[...knights,...levies]},{from:'montevetta',to:'pratolungo',regiments:levies},12);
  assert.ok(run.daily.flat().some(e=>e.includes('"battle-resolved"')));
}

{
  // The supply phase serves armies in id order, not in s.armies order, so hunger (which feeds the battles) never depends
  // on the array either. A shared granary short of food feeds the lower id first...
  for(const rev of [false,true]){
    const armies=[{id:'zz',factionId:'azure',regionId:'altopiano',provisions:0},{id:'aa',factionId:'azure',regionId:'altopiano',provisions:0}];
    const x=custom(rev?armies.reverse():armies,d=>{d.settlements[0].stock.food=C.dailyFood(null,{regiments:[{role:'levySpear',men:20}]});});
    r=ok(C.advance(x,1));
    assert.deepEqual(ev(r.events,'army-starving').map(e=>e.armyId),['zz'],'the lower id eats first (array reversed: '+rev+')');
    assert.deepEqual([C.army(x,'aa').morale,C.army(x,'zz').morale],[100,90]);
  }
  // ... and a fuzz with scarce food, recruits and marches: each day, the state with the array reversed evolves to the same
  // canonical state (armies by id, settlements, rng), through hunger draws, shared granaries and battles.
  const canonState=x=>J({armies:x.armies.map(a=>J(a)).sort(),settlements:x.settlements,rng:x.rng,day:x.day,outcome:x.outcome});
  // Documented exceptions: the order of armyIds and the armyId of an alert raised by several armies at once.
  const canonEvents=list=>list.map(e=>{const o=bare(e);if(o.armyIds)o.armyIds=[...o.armyIds].sort();if(o.type==='region-invaded')delete o.armyId;return J(o);}).sort();
  const REGION_IDS=D().regions.map(x=>x.id),SETTLEMENT_IDS=D().settlements.map(x=>x.id);
  let hungryDays=0,battles=0,shared=0;
  for(let seed=1;seed<=40;seed++){
    const rand=mulberry(seed*7919+335),d=D();
    for(const st of d.settlements)Object.assign(st.stock,{food:Math.floor(rand()*300),population:400,gold:20000,equipment:2000,wood:2000,horses:200});
    const x=C.newCampaign(d,{seed});
    for(let day=0;day<30;day++){
      for(let k=0;k<2;k++){
        const kind=Math.floor(rand()*4),a=x.armies[Math.floor(rand()*x.armies.length)],to=REGION_IDS[Math.floor(rand()*REGION_IDS.length)];
        const st=SETTLEMENT_IDS[Math.floor(rand()*SETTLEMENT_IDS.length)],role=ROLES[Math.floor(rand()*ROLES.length)];
        if(kind===0)C.recruit(x,{settlementId:st,role});
        else if(kind<3&&a)C.march(x,{armyId:a.id,to});
        else if(a&&rand()<0.2)C.resupply(x,{armyId:a.id});
      }
      const y=copy(x);y.armies.reverse();
      const home=new Map();
      for(const a of x.armies){const s0=C.settlementIn(x,a.regionId);if(s0&&s0.factionId===a.factionId)home.set(s0.id,(home.get(s0.id)||0)+1);}
      if([...home.values()].some(n=>n>1))shared++;
      const p=ok(C.advance(x,1)),q=ok(C.advance(y,1));
      assert.deepEqual(canonEvents(q.events),canonEvents(p.events),'seed '+seed+' day '+x.day+': events');
      assert.equal(canonState(y),canonState(x),'seed '+seed+' day '+x.day+': state');
      if(x.armies.some(a=>a.hungryDays>0))hungryDays++;
      battles+=ev(p.events,'battle-resolved').length;
      checkValid(x);
    }
  }
  assert.ok(hungryDays>=200&&battles>=20&&shared>=100,'the fuzz saw hunger, battles and shared granaries: '+J({hungryDays,battles,shared}));
}

// ---------------------------------------------------------------- B11 purity and ownership
{
  const saved={random:Math.random,now:Date.now};
  const boom=name=>()=>{throw new Error(name+' used by the campaign engine');};
  Math.random=boom('Math.random');Date.now=boom('Date.now');performance.now=boom('performance.now');
  let battles=0;
  try{
    const x=fresh();
    ok(C.recruit(x,{settlementId:'roccalta',role:'knight'}));
    ok(C.march(x,{armyId:'crimson-host',to:'pratolungo'}));ok(C.march(x,{armyId:'azure-host',to:'guadonero'}));
    for(let i=0;i<3;i++)battles+=ev(ok(C.advance(x,10)).events,'battle-resolved').length;
    checkValid(x);
    assert.ok(C.restore(C.serialize(x)));
    assert.ok(Suite.run(C.resolveBattle,{scope:'auto'})>0);
  }finally{Math.random=saved.random;Date.now=saved.now;delete performance.now;}
  assert.ok(battles>=1,'the pure run fought at least one battle');
  assert.equal(typeof performance.now(),'number');
}
{
  // 30 days of battles never change an owner nor end the campaign (conquest is voluntary, #336).
  const x=fresh(),owners=J(x.settlements.map(st=>st.factionId));
  for(const [id,role] of [['roccalta','knight'],['roccalta','archer'],['vettalta','infantry'],['vettalta','levySpear']])ok(C.recruit(x,{settlementId:id,role}));
  for(const a of x.armies.slice())ok(C.march(x,{armyId:a.id,to:a.factionId==='azure'?'montevetta':'altopiano'}));
  let battles=0;
  for(let day=0;day<30;day++){
    battles+=ev(ok(C.advance(x,1)).events,'battle-resolved').length;
    for(const a of x.armies)if(!a.order&&a.morale>=1&&a.regionId!==(a.factionId==='azure'?'montevetta':'altopiano'))
      C.march(x,{armyId:a.id,to:a.factionId==='azure'?'montevetta':'altopiano'});
    assert.equal(J(x.settlements.map(st=>st.factionId)),owners);
    assert.equal(x.outcome,null);
    checkValid(x);
  }
  assert.ok(battles>=2,'several battles in 30 days ('+battles+')');
}

// ---------------------------------------------------------------- B12 continuation fuzz with battles and hooks
{
  const REGION_IDS=[...D().regions.map(x=>x.id),'atlantide'],SETTLEMENT_IDS=D().settlements.map(x=>x.id);
  // Hook behaviours are functions of their input only, so two copies of a campaign behave the same.
  const HOOKS=[undefined,NO_BATTLE,{resolveBattle:i=>C.resolveBattle(i)},{resolveBattle:i=>i.seed%3?undefined:null},
    {resolveBattle:i=>{const o=C.resolveBattle(i);return {...o,winner:o.retreat,retreat:o.winner};}},
    {resolveBattle:i=>makeOutcome(i,{winner:null,loss:g=>Math.min(g.men,1)})},{resolveBattle:i=>i.seed%2?{winner:'attacker'}:undefined}];
  // Every random choice is drawn before the step runs, so the same step replays on the restored copy.
  const step=(rand,state)=>{
    const pick=list=>list[Math.floor(rand()*list.length)],kind=Math.floor(rand()*7);
    const armyId=pick([...state.armies.map(a=>a.id),'ghost']),settlementId=pick(SETTLEMENT_IDS),role=pick(ROLES),to=pick(REGION_IDS);
    const garbage=rand()<0.2,days=1+Math.floor(rand()*6),hooks=pick(HOOKS),capture=rand()<0.3;
    if(kind===0)return x=>C.recruit(x,{settlementId,role});
    if(kind===1||kind===2)return x=>C.march(x,{armyId,to});
    if(kind===3)return (x,mm)=>mm.input?C.applyBattle(x,{input:mm.input,outcome:garbage?{winner:'x'}:C.resolveBattle(mm.input)}):C.halt(x,{armyId});
    return (x,mm)=>C.advance(x,days,capture?{resolveBattle:i=>{mm.input=i;return null;}}:hooks);
  };
  let battles=0,rollbacks=0,external=0;
  for(let seed=1;seed<=12;seed++){
    const x=C.newCampaign(D(),{seed}),rand=mulberry(seed*104729+7),owners=J(x.settlements.map(st=>st.factionId)),mx={},k=5+seed%20;
    let y=null,my=null;
    for(let i=0;i<60;i++){
      if(i===k){y=C.restore(J(C.serialize(x)));my=copy(mx);assert.deepStrictEqual(y,x);}
      const f=step(rand,x),before=J(x),res=f(x,mx);
      if(y){assert.deepEqual(f(y,my),res,'seed '+seed+' step '+i);assert.equal(J(y),J(x),'seed '+seed+' step '+i+': continuation diverged');}
      assert.deepEqual(C.validate(x),[],'seed '+seed+' step '+i);
      if(!res.ok){assert.ok(C.REASONS.includes(res.reason));assert.equal(J(x),before,'a rejection leaves the state untouched');if(res.reason==='invalid-outcome')rollbacks++;}
      else if(res.events){battles+=ev(res.events,'battle-resolved').length;external+=ev(res.events,'battle-resolved').filter(e=>e.source==='external').length;}
      assert.equal(J(x.settlements.map(st=>st.factionId)),owners,'battles never change an owner');
      for(const a of x.armies)assert.ok(a.regiments.length>0);
    }
  }
  assert.ok(battles>=20&&rollbacks>=1&&external>=1,'the fuzz fought battles, rolled back and applied external outcomes: '+J({battles,rollbacks,external}));
}

console.log('CAMPAIGN battles (#335): resolver contract and formula, shared suite ('+Suite.SCENARIOS.length+' scenarios), guarantees, engine integration, retreat, hooks, applyBattle PASS');
