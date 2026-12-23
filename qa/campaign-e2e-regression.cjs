'use strict';
// End-to-end campaign game (P2-c, issue #336): a complete game of «La Valle del Guado» played to victory with no UI.
// Both sides are a scripted sequence of commands written in this test; only the public API is used (newCampaign,
// command with factionId on every order, advance, queries, serialize/restore, outcomeFor). Every command is asserted
// ok except the intended rejections, validate() is [] after every step, and every planned decisive fight has a
// pre-luck strength ratio of at least 1.6 under a reference formula written here, so the script plays the same game
// with every seed of the shared battle suite. Spec: docs/campaign.md, «Assedio di campagna (P2-c, #336)».
// Milestones (days pinned below): A. field battle at Guadonero, INVASO then siege, early and repeated assault orders
// rejected, assault that storms Torre del Guado, occupation; B. Crimson besieges Castagneto, Azure relieves it; C. battle
// at Colle Rosso, Rocca Rossa surrenders to hunger, sack, a second blockade on the empty granary, occupation; D. a second
// Azure army, the Crimson armies destroyed without retreat, a joint siege of Vettalta with a withdrawal to resupply and a
// return, surrender to hunger, occupation and the end of the campaign.
// Extra checks: restore mid-blockade continues byte for byte; s.armies reversed gives the same canonical game; the
// external path (every battle and assault postponed, then applied with the battle-outcome command) gives the same game.
const assert=require('node:assert/strict');
const C=require('../march/campaign-engine.js');
const Sc=require('../march/campaign-scenarios.js');
const Suite=require('./campaign-battle-suite.cjs');

const J=v=>JSON.stringify(v);
const B=C.CONFIG.battle;
const SEEDS=[...new Set([...Suite.SEEDS,42])];
const DEBUG=process.env.CAMPAIGN_E2E_DEBUG==='1';
const MIN_RATIO=1.6;
// Reference strength formula (docs/campaign.md, «Battaglie» steps 1-2, plus the walls of #336), written independently of
// the engine: pre-luck scores of the two sides and the favoured side.
function preLuck(input){
  const t=input.terrain;
  const side=x=>x.armies.reduce((sum,f)=>{
    let raw=0;
    for(const g of f.regiments)raw+=g.men*B.power[g.role]*B.terrainPct[g.combatKind][t];
    return sum+Math.floor(raw*(B.moraleFloorPct+Math.floor((100-B.moraleFloorPct)*f.morale/100))/100);
  },0);
  const A=side(input.attacker);
  const D=Math.floor(Math.floor(side(input.defender)*(input.neutral===true?100:B.defenderPct[t])/100)*(input.fortificationPct===undefined?100:input.fortificationPct)/100);
  return {A,D,ratio:Math.max(A,D)/Math.max(1,Math.min(A,D)),favoured:A>D?'attacker':'defender'};
}
const bare=e=>{const o={...e};delete o.seq;if(o.armyIds)o.armyIds=[...o.armyIds].sort();return o;};

// ---------------------------------------------------------------- the game runner
// opts.reverse: s.armies reversed right after newCampaign. opts.external: every battle and assault is postponed by the
// hook and applied at once with {type:'battle-outcome', input, outcome: resolveBattle(input)} (an outcome belongs to the
// host, never to a side: that command alone carries no factionId).
function newGame(seed,opts={}){
  const s=C.newCampaign(Sc.get('valle-del-guado'),{seed});
  assert.ok(s);
  if(opts.reverse)s.armies.reverse();
  // CAMPAIGN_E2E_DEBUG=1 prints the main run of the first seed, day by day.
  return {s,seed,opts,events:[],lastSeq:s.nextEventSeq-1,memo:{},fights:[],log:{push:DEBUG&&seed===SEEDS[0]&&!opts.reverse&&!opts.external?x=>console.log(x):()=>{}}};
}
function collect(g){
  const fresh=g.s.events.filter(e=>e.seq>g.lastSeq);
  if(fresh.length)g.lastSeq=fresh[fresh.length-1].seq;
  g.events.push(...fresh);
  assert.deepEqual(C.validate(g.s),[],'seed '+g.seed+' day '+g.s.day+': validate');
  if(DEBUG)for(const e of fresh)if(e.type!=='encounter')g.log.push(e.day+' '+e.type+' '+J(bare(e)));
  return fresh;
}
function cmd(g,c){
  assert.equal(typeof c.factionId,'string','every order carries its factionId');
  const r=C.command(g.s,c);
  assert.equal(r&&r.ok,true,'seed '+g.seed+' day '+g.s.day+': '+J(c)+' -> '+J(r));
  const fresh=collect(g);
  if(r.events)assert.deepEqual(r.events,fresh,'command events = new state events');
  return r;
}
function reject(g,c,reason){
  assert.equal(typeof c.factionId,'string','every order carries its factionId');
  const before=J(g.s);
  assert.deepEqual(C.command(g.s,c),{ok:false,reason},'seed '+g.seed+' day '+g.s.day+': '+J(c));
  assert.equal(J(g.s),before,'a rejection leaves the state untouched');
  collect(g);
}
function day(g){
  const rec=[];
  const hooks=g.opts.external?{resolveBattle:i=>{rec.push(i);return null;}}:{resolveBattle:i=>{g.fights.push(i);return undefined;}};
  const r=C.advance(g.s,1,hooks);
  assert.equal(r.ok,true,'advance '+J(r));
  const fresh=collect(g);
  assert.deepEqual(r.events,fresh,'advance returns the events it emitted');
  for(const input of rec){
    g.fights.push(input);
    const q=C.command(g.s,{type:'battle-outcome',input,outcome:C.resolveBattle(input)});
    assert.equal(q.ok,true,'external outcome '+J(q));
    assert.deepEqual(q.events,collect(g));
  }
  if(DEBUG)g.log.push('--- day '+g.s.day+' | '+g.s.armies.map(a=>a.id+'@'+a.regionId+' men'+C.armyMen(a)+' m'+a.morale+' p'+a.provisions+'/'+C.provisionCapacity(g.s,a)+' '+(a.order?a.order.type:'-')).join(' | ')
    +' || '+g.s.settlements.map(x=>x.id+':'+x.factionId[0]+':'+x.stock.food+(x.siege?'['+x.siege.stage+' h'+x.siege.hungryDays+' m'+x.siege.garrisonMorale+']':'')).join(' '));
}
function until(g,pred,maxDays,what){
  for(let i=0;i<maxDays;i++){if(pred(g.s))return;day(g);}
  assert.ok(pred(g.s),'seed '+g.seed+': '+what+' not reached within '+maxDays+' days (day '+g.s.day+')');
}
const lastOf=(g,type)=>{for(let i=g.events.length-1;i>=0;i--)if(g.events[i].type===type)return g.events[i];return null;};
const decisive=(input,expected,what)=>{
  const p=preLuck(input);
  assert.ok(p.ratio>=MIN_RATIO,what+': pre-luck ratio '+p.ratio.toFixed(3)+' < '+MIN_RATIO+' '+J(p));
  assert.equal(p.favoured,expected,what+': favoured side');
  return p;
};
const A=(s,id)=>C.army(s,id), S=(s,id)=>C.settlement(s,id);
const AZ='azure',CR='crimson';

// ---------------------------------------------------------------- the script (both sides)
// Each step is (g) => void and reads the state only through the public API, so the script can resume on a restored
// state from any step. The pinned days hold for every seed (movement and food are seed independent; every fight is
// decisive).
const PIN={battleGuadonero:7,stormTorre:10,crimsonAtCastagneto:11,relief:16,battleCollerosso:21,roccaSurrender1:33,
  roccaSurrender2:38,battleMontevetta:48,vettaltaSurrender:60};
const STEPS=[
  // ---- A. Azure: knights and men-at-arms join the host at Roccalta; Crimson waits at the ford.
  function a1(g){
    for(const role of ['knight','manAtArms'])
      assert.equal(cmd(g,{type:'recruit',settlementId:'roccalta',role,factionId:AZ}).armyId,'azure-host','recruits join azure-host');
    assert.ok(cmd(g,{type:'resupply',armyId:'azure-host',factionId:AZ}).loaded>0);
    cmd(g,{type:'march',armyId:'azure-host',to:'guadonero',factionId:AZ});
    cmd(g,{type:'march',armyId:'crimson-host',to:'guadonero',factionId:CR});
  },
  function a2(g){
    until(g,s=>A(s,'azure-host').regionId==='guadonero',10,'Azure at Guadonero');
    assert.equal(g.s.day,PIN.battleGuadonero);
    const battle=lastOf(g,'battle-resolved');
    assert.equal(battle.day,PIN.battleGuadonero);
    assert.deepEqual([battle.regionId,battle.winner,battle.retreat,battle.retreatTo,battle.attackerFactionId],['guadonero','attacker','defender','collerosso',AZ]);
    const invaded=lastOf(g,'region-invaded');
    assert.deepEqual([invaded.day,invaded.settlementId,invaded.invaderFactionId],[PIN.battleGuadonero,'torreguado',AZ]);
    // INVASO is not ASSEDIO: the region is invaded, the settlement is not besieged.
    assert.equal(S(g.s,'torreguado').siege,null);
    assert.equal(A(g.s,'crimson-host').regionId,'collerosso');
  },
  function a3(g){
    const r=cmd(g,{type:'besiege',armyId:'azure-host',factionId:AZ});
    assert.deepEqual([r.settlementId,r.joined],['torreguado',false]);
    assert.deepEqual(bare(lastOf(g,'siege-started')),{day:PIN.battleGuadonero,type:'siege-started',settlementId:'torreguado',regionId:'guadonero',
      factionId:AZ,ownerFactionId:CR,armyId:'azure-host',joined:false});
    reject(g,{type:'recruit',settlementId:'torreguado',role:'levySpear',factionId:CR},'besieged');
    reject(g,{type:'assault',armyId:'azure-host',factionId:AZ},'siege-not-ready');
    // Crimson goes for Castagneto.
    cmd(g,{type:'march',armyId:'crimson-host',to:'selvascura',factionId:CR});
  },
  function a4(g){
    day(g);day(g);
    const plan=C.assaultInput(g.s,'torreguado');
    assert.deepEqual(Object.keys(plan),['regionId','terrain','settlementId','fortificationPct','attacker','defender']);
    g.memo.assaultPlan=decisive(plan,'attacker','assault on Torre del Guado (assaultInput before the order)');
    assert.deepEqual(cmd(g,{type:'assault',armyId:'azure-host',factionId:AZ}),{ok:true,resolvesOnDay:PIN.stormTorre});
    reject(g,{type:'assault',armyId:'azure-host',factionId:AZ},'assault-pending');
    day(g);
    const a=lastOf(g,'assault-resolved');
    assert.deepEqual([a.day,a.settlementId,a.result,a.winner,a.source,a.fortificationPct],[PIN.stormTorre,'torreguado','stormed','attacker',g.opts.external?'external':'auto',200]);
    assert.equal(S(g.s,'torreguado').siege.stage,'stormed');
    assert.equal(S(g.s,'torreguado').factionId,CR,'an assault never changes the owner');
  },
  function a5(g){
    const r=cmd(g,{type:'conquer',armyId:'azure-host',mode:'occupy',factionId:AZ});
    assert.deepEqual(r.events.map(e=>e.type),['fief-annexed','settlement-transferred']);
    assert.equal(r.events[1].cause,'annex');
    const st=S(g.s,'torreguado');
    assert.equal(st.factionId,AZ);
    assert.equal(st.garrison.reduce((n,x)=>n+x.men,0),C.CONFIG.siege.occupyGarrisonMen);
    assert.equal(st.siege,null);
  },
  // ---- B. Crimson besieges Castagneto (and raises a second army at Vettalta); Azure relieves it.
  function b1(g){
    until(g,s=>A(s,'crimson-host').regionId==='selvascura',6,'Crimson at Selvascura');
    assert.equal(g.s.day,PIN.crimsonAtCastagneto);
    assert.equal(cmd(g,{type:'besiege',armyId:'crimson-host',factionId:CR}).joined,false);
    reject(g,{type:'recruit',settlementId:'castagneto',role:'levySpear',factionId:AZ},'besieged');
    g.memo.crimson2=cmd(g,{type:'recruit',settlementId:'vettalta',role:'levySpear',factionId:CR}).armyId;
    assert.notEqual(g.memo.crimson2,'crimson-host');
    g.memo.castagnetoFood=S(g.s,'castagneto').stock.food;
    cmd(g,{type:'march',armyId:'azure-host',to:'selvascura',factionId:AZ});
  },
  function b2(g){
    until(g,s=>S(s,'castagneto').siege===null,8,'relief of Castagneto');
    assert.equal(g.s.day,PIN.relief);
    const battle=lastOf(g,'battle-resolved');
    assert.deepEqual([battle.day,battle.regionId,battle.defenderFactionId,battle.winner,battle.retreatTo],[PIN.relief,'selvascura',AZ,'defender','collerosso']);
    assert.deepEqual(bare(lastOf(g,'operation-withdrawn')),{day:PIN.relief,type:'operation-withdrawn',settlementId:'castagneto',regionId:'selvascura',
      factionId:CR,ownerFactionId:AZ,stage:'blockade',startedDay:PIN.crimsonAtCastagneto,cause:'relief'});
    const food=S(g.s,'castagneto').stock.food;
    assert.equal(food,g.memo.castagnetoFood-4*C.siegeFood(g.s,'castagneto'),'four days of blockade were eaten and are not restored');
  },
  // ---- C. Battle at Colle Rosso, Rocca Rossa starved twice: sack, then occupation.
  function c1(g){
    day(g);
    cmd(g,{type:'march',armyId:'azure-host',to:'collerosso',factionId:AZ});
    until(g,s=>A(s,'azure-host').regionId==='collerosso',6,'Azure at Colle Rosso');
    assert.equal(g.s.day,PIN.battleCollerosso);
    const battle=lastOf(g,'battle-resolved');
    assert.deepEqual([battle.day,battle.regionId,battle.winner,battle.retreatTo],[PIN.battleCollerosso,'collerosso','attacker','montevetta']);
    cmd(g,{type:'besiege',armyId:'azure-host',factionId:AZ});
  },
  function c2(g){
    until(g,s=>S(s,'rocca-rossa').siege.stage==='surrendered',14,'Rocca Rossa surrenders');
    assert.equal(g.s.day,PIN.roccaSurrender1);
    assert.deepEqual(bare(lastOf(g,'settlement-surrendered')),{day:PIN.roccaSurrender1,type:'settlement-surrendered',settlementId:'rocca-rossa',
      regionId:'collerosso',factionId:AZ,ownerFactionId:CR,cause:'hunger',hungryDays:C.CONFIG.surrenderHungerDays});
    const before=J(S(g.s,'rocca-rossa').stock),r=cmd(g,{type:'conquer',armyId:'azure-host',mode:'sack',factionId:AZ});
    const raid=r.events[0];
    assert.equal(raid.type,'raid-resolved');
    assert.deepEqual(raid.loot,Object.fromEntries(C.LOOT_KEYS.map(k=>[k,Math.floor(JSON.parse(before)[k]*C.CONFIG.siege.sackPct/100)])));
    assert.equal(raid.toSettlementId,'torreguado','the loot goes to the nearest own settlement');
    assert.equal(S(g.s,'rocca-rossa').factionId,CR,'a sack leaves the owner');
    assert.equal(S(g.s,'rocca-rossa').stock.food,0);
    assert.equal(cmd(g,{type:'besiege',armyId:'azure-host',factionId:AZ}).joined,false,'a new siege on the empty granary');
  },
  function c3(g){
    until(g,s=>S(s,'rocca-rossa').siege.stage==='surrendered',8,'Rocca Rossa surrenders again');
    assert.equal(g.s.day,PIN.roccaSurrender2,'hungry from the first day');
    const r=cmd(g,{type:'conquer',armyId:'azure-host',mode:'occupy',factionId:AZ});
    assert.deepEqual(r.events.map(e=>e.type),['fief-annexed','settlement-transferred']);
    assert.equal(S(g.s,'rocca-rossa').factionId,AZ);
  },
  // ---- D. A second Azure army; the Crimson armies destroyed; Vettalta besieged by both, starved and occupied.
  function d1(g){
    // The host goes back to the Torre granary; a second army is raised at Roccalta (no Azure army waits there, so the
    // first recruit opens a new army and the others join it) and meets the host at Guadonero.
    cmd(g,{type:'march',armyId:'azure-host',to:'guadonero',factionId:AZ});
    const r=cmd(g,{type:'recruit',settlementId:'roccalta',role:'manAtArms',factionId:AZ});
    assert.equal(r.newArmy,true);
    g.memo.azure2=r.armyId;
    for(let i=0;i<2;i++)assert.equal(cmd(g,{type:'recruit',settlementId:'roccalta',role:'levySpear',factionId:AZ}).armyId,g.memo.azure2);
    cmd(g,{type:'resupply',armyId:g.memo.azure2,factionId:AZ});
    cmd(g,{type:'march',armyId:g.memo.azure2,to:'guadonero',factionId:AZ});
    until(g,s=>A(s,'azure-host').regionId==='guadonero',4,'azure-host back at Guadonero');
    cmd(g,{type:'resupply',armyId:'azure-host',factionId:AZ});
    until(g,s=>A(s,g.memo.azure2).regionId==='guadonero',8,'the second army at Guadonero');
    for(const id of ['azure-host',g.memo.azure2])cmd(g,{type:'march',armyId:id,to:'montevetta',factionId:AZ});
  },
  function d2(g){
    until(g,s=>A(s,'azure-host').regionId==='montevetta',6,'Azure at Montevetta');
    assert.equal(g.s.day,PIN.battleMontevetta);
    const battle=lastOf(g,'battle-resolved');
    assert.deepEqual([battle.day,battle.regionId,battle.winner,battle.retreat,battle.retreatTo],[PIN.battleMontevetta,'montevetta','attacker','defender',null]);
    const destroyed=g.events.filter(e=>e.type==='army-destroyed'&&e.day===PIN.battleMontevetta).map(e=>[e.armyId,e.cause]).sort();
    assert.deepEqual(destroyed,[['crimson-host','no-retreat'],[g.memo.crimson2,'no-retreat']].sort(),'every Crimson army destroyed without retreat');
    assert.equal(g.s.armies.filter(a=>a.factionId===CR).length,0);
    assert.equal(cmd(g,{type:'besiege',armyId:'azure-host',factionId:AZ}).joined,false);
    assert.equal(cmd(g,{type:'besiege',armyId:g.memo.azure2,factionId:AZ}).joined,true);
    assert.deepEqual(C.besiegers(g.s,'vettalta').sort(),['azure-host',g.memo.azure2].sort());
  },
  function d3(g){
    day(g);day(g);
    assert.deepEqual(cmd(g,{type:'withdraw',armyId:g.memo.azure2,factionId:AZ}),{ok:true,lifted:false});
    cmd(g,{type:'march',armyId:g.memo.azure2,to:'guadonero',factionId:AZ});
  },
  // (checkpoint of the restore check: here, mid-blockade with one besieger away)
  function d4(g){
    until(g,s=>A(s,g.memo.azure2).regionId==='guadonero',6,'azure2 at Guadonero');
    assert.equal(S(g.s,'vettalta').siege.stage,'blockade','the siege holds with one besieger');
    cmd(g,{type:'resupply',armyId:g.memo.azure2,factionId:AZ});
    cmd(g,{type:'march',armyId:g.memo.azure2,to:'montevetta',factionId:AZ});
    until(g,s=>A(s,g.memo.azure2).regionId==='montevetta',6,'azure2 back at Montevetta');
    assert.equal(cmd(g,{type:'besiege',armyId:g.memo.azure2,factionId:AZ}).joined,true);
  },
  function d5(g){
    until(g,s=>S(s,'vettalta').siege.stage==='surrendered',16,'Vettalta surrenders');
    assert.equal(g.s.day,PIN.vettaltaSurrender);
    assert.equal(lastOf(g,'settlement-surrendered').cause,'hunger');
    const r=cmd(g,{type:'conquer',armyId:g.memo.azure2,mode:'occupy',factionId:AZ});
    assert.deepEqual(r.events.map(e=>e.type),['fief-annexed','settlement-transferred','campaign-ended']);
  }
];
const CHECKPOINT=STEPS.findIndex(f=>f.name==='d4');

function play(seed,opts={},from=null){
  const g=from||newGame(seed,opts);
  for(let i=from?from.next:0;i<STEPS.length;i++){
    if(opts.onStep)opts.onStep(g,i);
    STEPS[i](g);
  }
  return g;
}
function finalChecks(g){
  const s=g.s;
  assert.equal(C.outcomeFor(s,AZ),'victory');
  assert.equal(C.outcomeFor(s,CR),'defeat');
  const ended=lastOf(g,'campaign-ended');
  assert.equal(s.outcome.day,ended.day);
  assert.equal(s.outcome.day,PIN.vettaltaSurrender);
  for(const t of ['raid-resolved','siege-started','assault-resolved','operation-withdrawn','fief-annexed','settlement-surrendered','movement-arrived'])
    assert.ok(g.events.some(e=>e.type===t),t+' appears in the game');
  for(const c of [{type:'recruit',settlementId:'roccalta',role:'levySpear',factionId:AZ},{type:'march',armyId:'azure-host',to:'altopiano',factionId:AZ},
    {type:'besiege',armyId:'azure-host',factionId:AZ},{type:'assault',armyId:'azure-host',factionId:AZ},{type:'withdraw',armyId:'azure-host',factionId:AZ},
    {type:'conquer',armyId:'azure-host',mode:'occupy',factionId:AZ},{type:'halt',armyId:'azure-host',factionId:AZ},
    {type:'resupply',armyId:'azure-host',factionId:AZ},{type:'battle-outcome',input:{},outcome:{},factionId:AZ}])reject(g,c,'game-over');
  assert.deepEqual(C.advance(s,1),{ok:false,reason:'game-over'});
  // Every fight of the script was planned decisive.
  for(const input of g.fights)decisive(input,input.settlementId?'attacker':input.regionId==='selvascura'?'defender':'attacker','fight at '+input.regionId);
}
const canonState=s=>J({armies:s.armies.map(a=>J(a)).sort(),settlements:s.settlements,rng:s.rng,day:s.day,outcome:s.outcome,nextId:s.nextId});
const canonEvents=list=>list.map(e=>J(bare(e))).sort();

let games=0;
for(const seed of SEEDS){
  let saved=null;
  const g=play(seed,{onStep:(x,i)=>{if(i===CHECKPOINT)saved={json:J(C.serialize(x.s)),memo:J(x.memo),events:x.events.length,lastSeq:x.lastSeq};}});
  finalChecks(g);
  assert.equal(g.fights.filter(i=>!i.settlementId).length,4,'four field battles');
  assert.equal(g.fights.filter(i=>i.settlementId).length,1,'one assault');
  // 1. restore mid-blockade and continue with the rest of the script: byte-identical final state.
  assert.ok(saved);
  const r=C.restore(saved.json);
  assert.ok(r);
  assert.equal(r.settlements.find(x=>x.id==='vettalta').siege.stage,'blockade');
  const resumed={s:r,seed,opts:{},events:g.events.slice(0,saved.events),lastSeq:saved.lastSeq,memo:JSON.parse(saved.memo),fights:[],log:{push:()=>{}},next:CHECKPOINT};
  play(seed,{},resumed);
  assert.equal(J(resumed.s),J(g.s),'seed '+seed+': restore mid-blockade continues byte for byte');
  // 2. s.armies reversed after newCampaign: the same canonical game.
  const rev=play(seed,{reverse:true});
  assert.equal(canonState(rev.s),canonState(g.s),'seed '+seed+': reversed armies, same canonical state');
  assert.deepEqual(canonEvents(rev.events),canonEvents(g.events),'seed '+seed+': reversed armies, same events');
  // 3. external path: every battle and assault postponed, then applied with battle-outcome.
  const ext=play(seed,{external:true});
  finalChecks(ext);
  for(const k of ['rng','outcome'])assert.equal(J(ext.s[k]),J(g.s[k]),'seed '+seed+': external path '+k);
  assert.equal(J(ext.s.settlements.map(x=>[x.id,x.factionId,x.garrison,x.stock,x.siege])),J(g.s.settlements.map(x=>[x.id,x.factionId,x.garrison,x.stock,x.siege])),
    'seed '+seed+': external path owners, garrisons and stocks');
  assert.equal(J(ext.s.armies),J(g.s.armies),'seed '+seed+': external path armies');
  const noSource=list=>list.map(e=>{const o=bare(e);delete o.source;return J(o);}).sort();
  assert.deepEqual(noSource(ext.events),noSource(g.events),'seed '+seed+': external path events (seq and source aside)');
  games+=4;
}
console.log('CAMPAIGN e2e (#336): '+SEEDS.length+' seeds x '+games/SEEDS.length+' runs (main, resumed, reversed, external), Valle del Guado played to an Azure victory on day '+PIN.vettaltaSurrender
  +' with no UI (battle, INVASO -> siege, assault, occupation, relief, sack, starvation, joint siege, campaign end) PASS');
