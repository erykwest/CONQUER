'use strict';
// Shared battle scenario suite (P2-b, issue #335): the same scenarios and checks run against every implementation of
// the battle interface resolveBattle(input) -> outcome. Today: the built-in automatic resolver of
// march/campaign-engine.js (qa/campaign-battle-regression.cjs); tomorrow: the CAMPAL adapter (#338), e.g.
//   Suite.run(campalResolve, {label:'campal', scope:'universal', seeds:[1,2,3]})
// This is a helper module, not a *-regression.cjs test. Format and contract: docs/campaign.md, «Battaglie».
// - expect: holds for EVERY resolver (CAMPAL included), so it is set only where the numbers are overwhelming (the
//   regression checks a pre-luck strength ratio of at least 1.6 under CONFIG.battle for each of them).
// - expectAuto: holds only for the automatic resolver (scope 'auto'): quality, terrain and morale effects that CAMPAL
//   does not model today (levySpear, infantry and manAtArms share the infantry profile; the CAMPAL field is open).
// Loosening a universal expectation is a documented change of this file and of docs/context/DECISIONS.md.
const assert=require('node:assert/strict');
const C=require('../march/campaign-engine.js');

const FORMAT='conquer.campaign.battle-suite', VERSION=1;
const SEEDS=Object.freeze([1,2,3,42,20261216,0xDEADBEEF]);
const SIDES=['attacker','defender'];
// Closed vocabulary of the expectations: an unknown key makes run() fail.
const EXPECT_KEYS=Object.freeze({expect:['winner'],expectAuto:['winner','bothWinners']});

function deepFreeze(o){
  if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const k of Object.keys(o))deepFreeze(o[k]);}
  return o;
}
const copy=v=>JSON.parse(JSON.stringify(v));
// Force {armyId, morale, regiments}: regiment ids '<armyId>-r<n>', combatKind from CONFIG.roles, morale 100 by default.
function force(armyId,regiments,morale=100){
  return {armyId,morale,regiments:regiments.map(([role,men],i)=>({id:armyId+'-r'+(i+1),role,combatKind:C.CONFIG.roles[role].combatKind,men}))};
}
const HOST=[['levySpear',20],['infantry',15],['archer',15]]; // the Valle host and capital garrison
const KNIGHTS=[['knight',10],['knight',10]], LEVIES=[['levySpear',20],['levySpear',20],['levySpear',20],['levySpear',20]];
// neutral = a region without a settlement (no defender bonus; the engine then adds neutral:true to the input).
function scenario(id,title,terrain,attackers,defenders,expect={},expectAuto={},neutral=false){
  return {id,title,terrain,neutral,attacker:{factionId:'azure',armies:attackers},defender:{factionId:'crimson',armies:defenders},expect,expectAuto};
}
const SCENARIOS=deepFreeze([
  scenario('mirror-plains','Due osti uguali in pianura','plains',[force('a1',HOST)],[force('d1',HOST)],{},{bothWinners:true}),
  scenario('mirror-open-ground','Due osti uguali in una pianura senza insediamento','plains',[force('a1',HOST)],[force('d1',HOST)],
    {},{bothWinners:true},true),
  scenario('two-hosts-vs-one','Due osti contro una in pianura','plains',[force('a1',HOST),force('a2',HOST)],[force('d1',HOST)],
    {winner:'attacker'}),
  scenario('one-host-vs-two-hills','Un\'oste contro due in collina','hills',[force('a1',HOST)],[force('d1',HOST),force('d2',HOST)],
    {winner:'defender'}),
  scenario('knights-levies-plains','20 cavalieri contro 80 leve in pianura','plains',[force('a1',KNIGHTS)],[force('d1',LEVIES)],
    {},{winner:'attacker'}),
  scenario('knights-levies-marsh','20 cavalieri contro 80 leve in palude','marsh',[force('a1',KNIGHTS)],[force('d1',LEVIES)],
    {},{winner:'defender'}),
  scenario('men-at-arms-vs-levies','40 uomini d\'arme contro 60 leve','plains',[force('a1',[['manAtArms',20],['manAtArms',20]])],
    [force('d1',[['levySpear',20],['levySpear',20],['levyArcher',20]])],{},{winner:'attacker'}),
  scenario('broken-morale','Oste a morale 10 contro oste intatta','plains',[force('a1',HOST,10)],[force('d1',HOST)],{},{winner:'defender'}),
  scenario('archers-hold-hills','45 arcieri tengono la collina contro 45 fanti','hills',
    [force('a1',[['infantry',15],['infantry',15],['infantry',15]])],[force('d1',[['archer',15],['archer',15],['archer',15]])],
    {},{winner:'defender'}),
  // The #336 shape: the garrison of a settlement defends as a force whose armyId is the settlement id. Universal, so
  // decisive: two hosts and ten knights against the capital garrison (pre-luck ratio about 2.2 in the automatic resolver).
  scenario('garrison-assault','Due osti e cavalieri assaltano la guarnigione di Roccalta','hills',
    [force('a1',[...HOST,['knight',10]]),force('a2',HOST)],[force('roccalta',HOST)],{winner:'attacker'}),
  scenario('lone-survivor','60 uomini d\'arme contro una leva sola','plains',
    [force('a1',[['manAtArms',20],['manAtArms',20],['manAtArms',20]])],[force('d1',[['levySpear',1]])],{winner:'attacker'}),
  scenario('three-armies-vs-two','Tre eserciti contro due nel bosco','forest',
    [force('a1',HOST),force('a2',[['knight',10],['archer',15]]),force('a3',[['manAtArms',20],['levyArcher',20]],80)],
    [force('d1',HOST),force('d2',[['infantry',15],['levyArcher',20],['knight',10]],90)]),
  scenario('tiny','Un cavaliere contro una leva','plains',[force('a1',[['knight',1]])],[force('d1',[['levySpear',1]])])
]);

// Deep-frozen battle input of a scenario, in the key order the engine gives to hooks.resolveBattle (neutral only when true).
function inputOf(sc,seed){
  const x={regionId:sc.id,terrain:sc.terrain};
  if(sc.neutral)x.neutral=true;
  x.attacker=copy(sc.attacker);x.defender=copy(sc.defender);x.seed=seed;
  return deepFreeze(x);
}
// The same battle with armies and regiments in reverse order on both sides (deep-frozen).
function reversed(input){
  const x=copy(input);
  for(const k of SIDES){x[k].armies.reverse();for(const f of x[k].armies)f.regiments.reverse();}
  return deepFreeze(x);
}
function assertDeepFrozen(o,where){
  if(!o||typeof o!=='object')return;
  assert.ok(Object.isFrozen(o),where+' must stay frozen');
  for(const k of Object.keys(o))assertDeepFrozen(o[k],where+'.'+k);
}
const menOf=side=>side.armies.reduce((sum,f)=>sum+f.regiments.reduce((t,g)=>t+g.men,0),0);
const lossesOf=(side,out)=>side.armies.reduce((sum,f)=>sum+f.regiments.reduce((t,g)=>t+out.lossesByRegiment[g.id],0),0);
function checkVocabulary(sc,where){
  for(const [field,allowed] of Object.entries(EXPECT_KEYS)){
    const e=sc[field]===undefined?{}:sc[field];
    assert.ok(e&&typeof e==='object'&&!Array.isArray(e),where+': '+field+' must be an object');
    for(const k of Object.keys(e))assert.ok(allowed.includes(k),where+': unknown '+field+' key '+JSON.stringify(k));
    if(e.winner!==undefined)assert.ok(SIDES.includes(e.winner),where+': '+field+'.winner must be attacker or defender');
    if(e.bothWinners!==undefined)assert.equal(e.bothWinners,true,where+': '+field+'.bothWinners must be true');
    assert.ok(!(e.winner!==undefined&&e.bothWinners),where+': '+field+' cannot ask for a winner and for both winners');
  }
}

// Runs every scenario on every seed against resolve(input) -> outcome. Throws an AssertionError at the first failure;
// returns the number of battles run. scope 'universal' checks P1-P5; scope 'auto' adds expectAuto, no draws and
// retreat = beaten side. scenarios defaults to SCENARIOS (other lists are for the suite's own meta-tests).
function run(resolve,{label='resolver',scope='universal',seeds=SEEDS,orderIndependent=true,scenarios=SCENARIOS}={}){
  assert.equal(typeof resolve,'function',label+': resolve must be a function');
  assert.ok(scope==='universal'||scope==='auto',label+': scope must be universal or auto');
  assert.ok(Array.isArray(seeds)&&seeds.length>0,label+': seeds must be a non-empty array');
  let battles=0;
  for(const sc of scenarios){
    checkVocabulary(sc,label+' '+sc.id);
    const winners=new Set();
    for(const seed of seeds){
      const where=label+' '+sc.id+' seed '+seed,input=inputOf(sc,seed),before=JSON.stringify(input);
      // P1: valid input, valid outcome (the single format contract).
      assert.deepEqual(C.validateBattleInput(input),[],where+': suite input');
      const out=resolve(input);
      assert.deepEqual(C.validateBattleOutcome(input,out),[],where+': outcome '+JSON.stringify(out));
      // P2: the input is neither mutated nor unfrozen.
      assertDeepFrozen(input,where+': input');
      assert.equal(JSON.stringify(input),before,where+': the resolver mutated its input');
      // P3: deterministic with the seed.
      assert.deepStrictEqual(resolve(input),out,where+': same input and seed, different outcome');
      // P4: independent of the order of armies and regiments.
      if(orderIndependent)assert.deepStrictEqual(resolve(reversed(input)),out,where+': the outcome depends on the order of armies or regiments');
      // Retreat: nobody, or the beaten side.
      const loser=out.winner===null?null:out.winner==='attacker'?'defender':'attacker';
      assert.ok(out.retreat===null||out.retreat===loser,where+': only the beaten side retreats');
      // P5: an overwhelming side wins, and the beaten side loses a share of its men at least as large as the winner's.
      if(sc.expect.winner){
        assert.equal(out.winner,sc.expect.winner,where+': expected winner');
        const w=input[out.winner],l=input[loser];
        assert.ok(lossesOf(l,out)*menOf(w)>=lossesOf(w,out)*menOf(l),where+': the beaten side lost a smaller share of its men');
      }
      if(scope==='auto'){
        assert.notEqual(out.winner,null,where+': the automatic resolver never gives a draw');
        assert.equal(out.retreat,loser,where+': the automatic resolver always sends the beaten side back');
        if(sc.expectAuto.winner)assert.equal(out.winner,sc.expectAuto.winner,where+': expected winner (auto)');
      }
      winners.add(out.winner);
      battles++;
    }
    if(scope==='auto'&&sc.expectAuto.bothWinners)
      assert.ok(winners.has('attacker')&&winners.has('defender'),label+' '+sc.id+': both sides must win on some seed, got '+[...winners].join(','));
  }
  return battles;
}

module.exports=Object.freeze({FORMAT,VERSION,SEEDS,SCENARIOS,inputOf,reversed,run});
