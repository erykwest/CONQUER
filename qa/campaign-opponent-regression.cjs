'use strict';
// CAMPAIGN scripted opponent regression (P2-d, issue #337): pure Node, deterministic, no browser. OPP=<file> swaps the
// opponent (mutation checks). Requiring this file runs no test and exports the scripted players, to measure more games.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const M=path.resolve(__dirname,'../march')+'/';
const C=require('../march/campaign-engine.js'),Sc=require('../march/campaign-scenarios.js'),OPP=path.resolve(process.env.OPP||M+'campaign-opponent.js'),O=require(OPP);
const SEEDS=[1,2,3,42,20261216,0xDEADBEEF],N=120,J=JSON.stringify,copy=x=>JSON.parse(J(x));
const deepFreeze=o=>{if(o&&typeof o==='object'){Object.freeze(o);for(const k of Object.keys(o))deepFreeze(o[k]);}return o;};
const fresh=seed=>C.newCampaign(Sc.get('valle-del-guado'),{seed:seed===undefined?42:seed}),S=(s,id)=>C.settlement(s,id),A=(s,id)=>C.army(s,id);
const other=f=>f==='azure'?'crimson':'azure',seen=[];
// Fixtures: nobody left to arm anywhere; an extra army with full provisions; does the plan send army id to that region?
const dry=s=>{for(const st of s.settlements)st.stock.population=0;return s;};
function add(s,id,factionId,regionId,men,role='infantry',order=null){
  const a={id,name:id,factionId,regionId,regiments:[{id:id+'-r',role,men}],provisions:0,morale:100,hungryDays:0,order};
  a.provisions=C.provisionCapacity(s,a);s.armies.push(a);return a;
}
const scale=(s,id,n)=>{const a=A(s,id);a.regiments.forEach(r=>{r.men*=n;});a.provisions=C.provisionCapacity(s,a);return a;};
const goes=(s,f,id,to)=>answer(s,f).some(o=>o.type==='march'&&o.armyId===id&&o.to===to),marches=(s,f)=>answer(s,f).filter(o=>o.type==='march').map(o=>o.armyId+' '+o.to);
// The estimate the opponent makes of a fight, and of the battle for Guadonero with every army of s in it.
const rate=(input,side)=>{const T=O.TUNING;let n=0;for(let k=1;k<=T.fights;k++)if(C.resolveBattle({...input,seed:k*T.seedStep}).winner===side)n++;return 100*n/T.fights;};
const allThere=s=>{const x=copy(s);for(const a of x.armies)Object.assign(a,{regionId:'guadonero',order:null});return rate(C.battleInput(x,'guadonero'),'defender');};
// The opponent plans on a frozen copy of the state; its orders must all be accepted, and none draws from s.rng.
function answer(s,f){
  const j=J(s),orders=O.opponentTurn(deepFreeze(JSON.parse(j)),f);
  seen.push([j,f,J(orders)]);
  const rng=J(s.rng);
  for(const o of orders){assert.equal(o.factionId,f);const r=C.command(s,o);assert.ok(r.ok,'refused '+J(o)+' '+r.reason);}
  assert.equal(J(s.rng),rng,'orders drew from s.rng');
  return orders;
}
// ---- scripted players: they give their orders straight to the state, like a person would; refusals are harmless
const kit=(s,f)=>({do:(type,args)=>C.command(s,{type,...args,factionId:f}).ok,
  mine:()=>s.armies.filter(a=>a.factionId===f).sort((p,q)=>p.id<q.id?-1:1),foes:()=>s.armies.filter(a=>a.factionId!==f),
  own:()=>s.settlements.filter(x=>x.factionId===f),enemy:()=>s.settlements.filter(x=>x.factionId!==f)});
const near=(s,from,list)=>list.map(x=>({x,c:C.pathfind(s,from,x.regionId).cost})).sort((p,q)=>p.c-q.c)[0].x;
function enrol(k,roles){for(const st of k.own())for(const role of roles)while(k.do('recruit',{settlementId:st.id,role}));}
function annex(s,k){for(const st of k.enemy())if(st.siege&&st.siege.stage!=='blockade'){
  const a=C.besiegers(s,st.id).map(id=>A(s,id)).sort((p,q)=>C.armyMen(q)-C.armyMen(p))[0];
  k.do('conquer',{armyId:a.id,mode:'occupy'})||k.do('conquer',{armyId:a.id,mode:'sack'});if(s.outcome)return;}}
const PLAYERS={
  passive:()=>{},
  // Never moves: on the days an enemy army stands before an unbesieged settlement it arms one levy regiment there.
  gate(s,f){const k=kit(s,f);for(const st of k.own())if(!st.siege&&k.foes().some(a=>a.regionId===st.regionId))k.do('recruit',{settlementId:st.id,role:'levySpear'});},
  // Enrols everybody and waits behind the walls.
  turtle(s,f){enrol(kit(s,f),['manAtArms','infantry','levySpear']);},
  // Every army runs to the nearest enemy settlement, besieges and storms as soon as it may; never defends.
  raider(s,f){
    const k=kit(s,f);annex(s,k);if(s.outcome)return;
    enrol(k,['manAtArms','infantry','levySpear']);
    for(const a of k.mine()){
      if(C.settlementIn(s,a.regionId).factionId!==f){k.do('besiege',{armyId:a.id})||k.do('assault',{armyId:a.id});continue;}
      if(a.order)continue;
      k.do('resupply',{armyId:a.id});k.do('march',{armyId:a.id,to:near(s,a.regionId,k.enemy()).regionId});
    }
  },
  // One host: relieves its invaded settlements, attacks when it has at least as many men as the enemy armies, else goes home.
  marshal(s,f){
    const k=kit(s,f);annex(s,k);if(s.outcome)return;
    enrol(k,['manAtArms','levySpear']);
    const men=l=>l.reduce((n,a)=>n+C.armyMen(a),0),us=men(k.mine()),them=men(k.foes()),seat=k.own().find(x=>x.capital)||k.own()[0];
    const hurt=k.own().find(x=>x.siege||k.foes().some(e=>e.regionId===x.regionId));
    const goal=(hurt&&us*10>=them*8?hurt:us>=them?near(s,seat.regionId,k.enemy()):seat).regionId;
    for(const a of k.mine()){
      const to=a.order&&a.order.type==='march'?a.order.path[a.order.path.length-1]:null;
      if(a.order&&a.order.type==='siege'){if(hurt&&goal!==a.regionId)k.do('march',{armyId:a.id,to:goal});else k.do('assault',{armyId:a.id});}
      else if(a.regionId===goal)k.do('besiege',{armyId:a.id});
      else if(to!==goal){k.do('resupply',{armyId:a.id});k.do('march',{armyId:a.id,to:goal});}
    }
  }
};
// A whole game, day by day. first = who gives the orders first; player 'opponent' = the opponent on both sides.
function game(seed,ai,player,first,days,s=fresh(seed)){
  while(!s.outcome&&s.day<days){
    for(const f of [first,other(first)])if(!s.outcome){if(f===ai||player==='opponent')answer(s,f);else PLAYERS[player](s,f);}
    if(!s.outcome)C.advance(s,1);
  }
  return s;
}
module.exports={PLAYERS,game,fresh,SEEDS,N};
if(require.main!==module)return;
let failed=0;
const test=(name,fn)=>{const t=Date.now();try{fn();console.log('PASS '+name+' ('+(Date.now()-t)+' ms)');}catch(e){failed++;console.log('FAIL '+name+' - '+String(e.message).split('\n')[0]);}};

test('T0 hygiene, UMD, frozen API',()=>{
  const src=fs.readFileSync(OPP,'utf8'),code=src.replace(/^\s*\/\/.*$/gm,'').replace(/\s\/\/ .*$/gm,'');
  for(const re of [/Math\.random/,/\bDate\b/,/performance/,/document\b/,/localStorage/,/State\./,/setTimeout/,/\.rng\b/,/randomInt|randomSeed|\brandom\(/,/battle-outcome|applyBattle|transferSettlement|\.advance\(/])assert.doesNotMatch(code,re);
  assert.deepEqual(code.match(/require\([^)]*\)/g),["require('./campaign-engine.js')"]);
  const win={};
  vm.runInNewContext(fs.readFileSync(M+'campaign-engine.js','utf8'),{window:win});const before=Object.keys(win);
  vm.runInNewContext(src,{window:win});
  assert.deepEqual(Object.keys(win).filter(k=>!before.includes(k)),['ConquerCampaignOpponent']);
  assert.equal(J(win.ConquerCampaignOpponent.opponentTurn(fresh(),'crimson')),J(O.opponentTurn(fresh(),'crimson')));
  assert.deepEqual(Object.keys(O).sort(),['TUNING','opponentTurn']);assert.ok(Object.isFrozen(O)&&Object.isFrozen(O.TUNING)&&Object.isFrozen(O.TUNING.roles));
  assert.deepEqual([...O.TUNING.roles].sort(),Object.keys(C.CONFIG.roles).sort());
});
test('T1 no orders: null state, unknown faction, finished game; no throw without armies',()=>{
  const s=fresh();assert.deepEqual(O.opponentTurn(null,'crimson'),[]);assert.deepEqual(O.opponentTurn(s,'nobody'),[]);
  const e=fresh();e.outcome={winnerFactionId:'azure',day:1};assert.deepEqual(O.opponentTurn(e,'crimson'),[]);
  s.armies=[];answer(s,'crimson');answer(s,'azure');
});
// ---- acceptance 1: defence
const FRONT={crimson:{town:'torreguado',region:'guadonero',host:'collerosso'},azure:{town:'castagneto',region:'selvascura',host:'pratolungo'}};
// The enemy host blockades a town of f, or only invades one that has nobody left to arm; the host of f stands next door.
function besieged(f,scale=1,invadedOnly=false){
  const s=fresh(),a=A(s,other(f)+'-host'),h=A(s,f+'-host'),F=FRONT[f];
  a.regionId=F.region;a.regiments.forEach(r=>{r.men*=scale;});a.provisions=C.provisionCapacity(s,a);
  h.regionId=F.host;h.regiments.forEach(r=>{r.men*=2;});h.provisions=C.provisionCapacity(s,h);
  if(invadedOnly)S(s,F.town).stock.population=0;else assert.ok(C.command(s,{type:'besiege',armyId:a.id,factionId:a.factionId}).ok);
  assert.deepEqual(C.validate(s),[]);
  return s;
}
for(const f of ['crimson','azure'])for(const threat of ['besieged','invaded'])test('T2 DEFENCE '+f+': '+threat+' town relieved and kept; with nobody defending it is lost',()=>{
  const F=FRONT[f],make=()=>besieged(f,1,threat==='invaded'),s=make(),lost=make(),town=x=>S(x,F.town),fall=x=>{while(town(x).factionId===f&&x.day<20){PLAYERS.raider(x,other(f));C.advance(x,1);}return x.day;};
  assert.ok(fall(lost)<20,'control: the threat is not real');
  assert.ok(answer(s,f).some(o=>o.type==='march'&&o.to===F.region),'no relief march');
  const events=[];
  for(let d=0;d<lost.day+5;d++){PLAYERS.raider(s,other(f));events.push(...C.advance(s,1).events);answer(s,f);}
  assert.ok(events.some(e=>e.type==='battle-resolved'&&e.regionId===F.region),'no relief battle');
  assert.ok(events.some(e=>e.type==='operation-withdrawn'&&e.settlementId===F.town&&e.cause==='relief'),'siege not lifted');
  assert.equal(town(s).factionId,f);
});
test('T3 DEFENCE: no relief against a host it cannot beat; a lone weak army leaves instead of waiting to be destroyed',()=>{
  const s=besieged('crimson',12);assert.ok(!answer(s,'crimson').some(o=>o.type==='march'&&o.to==='guadonero'));
  const e=fresh(),a=A(e,'azure-host'),h=A(e,'crimson-host');for(const st of e.settlements)st.stock.population=0;
  h.regionId='guadonero';h.regiments.length=1;a.regionId='pratolungo';a.regiments.forEach(r=>{r.men*=6;});
  a.order={type:'march',path:['guadonero'],progress:40};assert.deepEqual(C.validate(e),[]);
  const m=answer(e,'crimson').find(o=>o.type==='march');assert.ok(m&&m.armyId==='crimson-host','no evacuation');assert.equal(m.to,'collerosso','not the nearest refuge');
  // the nearest refuge is itself in danger: the next one. 100 azure men on the road, n crimson men there: they stay from 35 on 100
  const n=(men,other)=>{const s=dry(fresh()),road=to=>({type:'march',path:[to],progress:40});s.armies=[];add(s,'army-90','crimson','guadonero',men);add(s,'army-91','azure','pratolungo',100,'infantry',road('guadonero'));if(other)add(s,'army-92','azure','selvascura',300,'infantry',road('collerosso'));return s;};
  assert.deepEqual(marches(n(20,true),'crimson'),['army-90 montevetta']);
  const at=(lo,hi)=>{let men=20;while(allThere(n(men))<lo)men++;assert.ok(allThere(n(men))<hi);return marches(n(men),'crimson');};
  assert.deepEqual(at(10,O.TUNING.standOdds),['army-90 collerosso']);assert.deepEqual(at(O.TUNING.standOdds+5,O.TUNING.defendOdds),[]);
});
test('T3b DEFENCE: a relief and the army that stands there count together only if they fight the same battle, and then both hold day after day',()=>{
  // 100 azure men reach Guadonero on day 4; 50 crimson men stand there, 50 more come: either part alone loses, together they win.
  const make=from=>{const s=dry(fresh());add(s,'army-90','crimson','guadonero',1);const l=A(s,'army-90');l.regiments=A(s,'crimson-host').regiments.map((r,i)=>({...r,id:'army-90-'+i}));l.provisions=120;
    A(s,'crimson-host').regionId=from;scale(s,'azure-host',2);Object.assign(A(s,'azure-host'),{regionId:'pratolungo',order:{type:'march',path:['guadonero'],progress:10}});assert.deepEqual(C.validate(s),[]);return s;};
  const s=make('collerosso'),fights=[];
  for(let d=1;d<=3;d++){const m=marches(s,'crimson');assert.deepEqual(m,d===1?['crimson-host guadonero']:[],'day '+d);fights.push(...C.advance(s,1).events.filter(e=>e.type==='battle-resolved'));}
  assert.deepEqual(fights.map(e=>[e.day,e.regionId,e.armyIds.length]),[[4,'guadonero',3]]);
  assert.deepEqual(marches(make('montevetta'),'crimson'),['army-90 collerosso'],'a relief that comes a day late does not help, and nobody waits for it');
  const strong=make('montevetta');scale(strong,'crimson-host',2);assert.deepEqual(marches(strong,'crimson').sort(),['army-90 collerosso','crimson-host guadonero'],'a relief that wins alone a day later');
  const close=make('collerosso');assert.equal(marches(close,'crimson').length,1);C.advance(close,1);while(allThere(close)>=O.TUNING.defendOdds)A(close,'azure-host').regiments[0].men++;
  assert.ok(allThere(close)>=O.TUNING.keepOdds,'no middle odds');assert.deepEqual(marches(close,'crimson'),[],'both hold from 50 on 100 once the relief is on the way');
});
test('T3c DEFENCE: a relief on the way goes on against the enemies it will find there, and turns back from a host it cannot beat',()=>{
  const make=(there,behind,order,from='montevetta')=>{const s=dry(fresh()),h=scale(s,'crimson-host',2);h.order=order;h.regionId=from;s.armies=[h];if(there)add(s,'army-91','azure','guadonero',there);
    if(behind)add(s,'army-92','azure','pratolungo',behind,'infantry',{type:'march',path:['guadonero'],progress:10});assert.deepEqual(C.validate(s),[]);return s;};
  const road=()=>({type:'march',path:['guadonero'],progress:60}),to=s=>{answer(s,'crimson');const o=A(s,'crimson-host').order;return !!o&&o.path[o.path.length-1]==='guadonero';};
  assert.ok(to(make(60,0,road())),'control: a relief that wins goes on');assert.ok(!to(make(600,0,road())),'walks into a host twelve times its size');
  assert.ok(to(make(60,600,road())),'gives up the first enemies for a host that arrives later');assert.ok(!to(make(60,600,null,'collerosso')),'sets out against more than it can beat');assert.ok(to(make(60,0,null,'collerosso')),'control');
});
test('T4 DEFENCE: a siege is called back by a besieged town, not by a raid',()=>{
  const make=()=>{ // 200 azure men starve a strong Torreguado; 20 crimson men stand in Borgo dei Prati
    const s=besieged('crimson',4),h=A(s,'crimson-host');for(const st of s.settlements)st.stock.population=st.id==='torreguado'?60:0;
    S(s,'torreguado').garrison[0].men=120;h.regionId='pratolungo';h.regiments.length=1;h.regiments[0].men=20;return s;};
  const back=s=>answer(s,'azure').some(o=>o.type==='march'&&o.armyId==='azure-host'&&o.to==='pratolungo');
  const raid=make(),siege=make();assert.ok(C.command(siege,{type:'besiege',armyId:'crimson-host'}).ok);
  assert.ok(!back(raid),'siege abandoned for a raid');assert.ok(A(raid,'azure-host').order.type==='siege');assert.ok(back(siege),'besieged town not relieved');
  // a march at home, Montevetta to Colle Rosso, is called back by a town where the enemy already stands, not by an enemy on the road
  const home=(region,theirs,order)=>{const s=dry(fresh());scale(s,'crimson-host',3).order=order;Object.assign(A(s,'azure-host'),{regionId:region,order:theirs});S(s,'torreguado').garrison[0].men=90;return goes(s,'crimson','crimson-host','guadonero');};
  const mine=()=>({type:'march',path:['collerosso'],progress:10}),theirs=()=>({type:'march',path:['guadonero'],progress:40});
  assert.ok(home('guadonero',null,mine()),'invaded town next door not relieved');assert.ok(home('pratolungo',theirs(),null),'control: an idle army answers the alarm');assert.ok(!home('pratolungo',theirs(),mine()),'march dropped for an alarm');
});
test('T4b an enemy march ordered today (progress 0) is not known; once on the road it raises the alarm',()=>{
  const orders=order=>{const s=fresh();A(s,'azure-host').regionId='pratolungo';A(s,'azure-host').order=order;return J(answer(s,'crimson'));};
  const still=orders(null);assert.equal(orders({type:'march',path:['guadonero'],progress:0}),still);assert.notEqual(orders({type:'march',path:['guadonero'],progress:40}),still);
});
test('T4c DEFENCE: the nearest column that wins; a besieged town before an invaded one; nobody if it falls first or if a siege is about to end',()=>{
  const two=besieged('azure');add(two,'army-90','azure','altopiano',100);const o=answer(two,'azure').filter(x=>x.type==='march'&&x.to==='selvascura');
  assert.deepEqual(o.map(x=>x.armyId),['azure-host']);
  // Torre del Guado is only invaded, Rocca Rossa (later in the map) is besieged: the one host, mounted, could save either
  const both=()=>{const s=besieged('crimson',1,true),h=A(s,'crimson-host');for(const st of s.settlements)st.stock.population=0;h.regionId='montevetta';h.regiments=[{...h.regiments[0],role:'knight',men:100}];h.provisions=720;add(s,'army-91','azure','collerosso',50);
    assert.ok(C.command(s,{type:'besiege',armyId:'army-91'}).ok);return s;};
  assert.ok(goes(both(),'crimson','crimson-host','collerosso'),'the besieged town does not come first');
  const one=both();one.armies=one.armies.filter(a=>a.id!=='army-91');S(one,'rocca-rossa').siege=null;assert.ok(goes(one,'crimson','crimson-host','guadonero'),'control: the invaded town alone is relieved');
  const late=both();S(late,'rocca-rossa').stock.food=0;Object.assign(S(late,'rocca-rossa').siege,{hungryDays:4});late.day=5;assert.ok(!goes(late,'crimson','crimson-host','collerosso'),'relief that arrives after the fall');
  const end=besieged('crimson',4),h=A(end,'crimson-host');for(const st of end.settlements)st.stock.population=0;h.regionId='pratolungo';h.regiments.length=1;h.regiments[0].men=20;
  assert.ok(C.command(end,{type:'besiege',armyId:h.id}).ok);assert.ok(!goes(end,'azure','azure-host','pratolungo'),'siege abandoned on the eve of the assault');
  const seat=dry(fresh());seat.armies=[];add(seat,'army-90','crimson','collerosso',160);add(seat,'army-91','azure','montevetta',60);add(seat,'army-92','azure','guadonero',60);assert.deepEqual(marches(seat,'crimson'),['army-90 montevetta'],'the capital comes before the other invaded towns');
  const near=dry(fresh());near.armies=[];add(near,'army-90','crimson','montevetta',160);add(near,'army-91','azure','collerosso',60);add(near,'army-92','azure','pratolungo',60,'infantry',{type:'march',path:['guadonero'],progress:40});assert.deepEqual(marches(near,'crimson'),['army-90 collerosso'],'an invaded town comes before one only approached');
  // Montevetta is 4 days from Guadonero: too late if the town can be stormed on the third, in time if its garrison is strong
  const far=men=>{const s=dry(fresh());scale(s,'crimson-host',4);A(s,'azure-host').regionId='guadonero';S(s,'torreguado').garrison[0].men=men;assert.ok(C.command(s,{type:'besiege',armyId:'azure-host'}).ok);return goes(s,'crimson','crimson-host','guadonero');};
  assert.ok(!far(20),'relief that arrives after the assault');assert.ok(far(90),'control: the walls hold');
});
test('T4d DEFENCE: a capital about to surrender by hunger is not left for a siege that can wait; it is when the relief would come too late, or while it still has food',()=>{
  // 60 crimson men starve Roccalta (hunger 4 days of 5 unless told); one azure man besieges Torre del Guado, 6 days away, whose food lasts wait days
  const make=(wait,hungry,food,men=1,provisions=144)=>{const s=fresh();s.day=30;for(const st of s.settlements)for(const k of C.STOCK_KEYS)st.stock[k]=0;
    const h=A(s,'crimson-host'),z=A(s,'azure-host'),cap=S(s,'roccalta');h.regionId='altopiano';h.regiments=[{...h.regiments[0],men:60}];h.provisions=provisions;z.regionId='guadonero';z.regiments=[{...z.regiments[0],men}];z.provisions=4;
    for(const a of [h,z])assert.ok(C.command(s,{type:'besiege',armyId:a.id}).ok);Object.assign(cap.siege,{startedDay:15,hungryDays:hungry});cap.stock.food=food;S(s,'torreguado').stock.food=4*wait;assert.deepEqual(C.validate(s),[]);return goes(s,'crimson','crimson-host','guadonero');};
  assert.ok(!make(170,4,0),'siege of the capital thrown away on its last day');assert.ok(!make(170,1,0),'siege thrown away with the hunger started');
  assert.ok(!make(2,4,0),'control: one more day, then six of march, are in time');assert.ok(make(2,3,0),'the relief would come too late');assert.ok(make(170,0,1000),'a siege with food left comes after');
  assert.ok(!make(170,3,0,20),'control: 20 besiegers, provisions for 12 days');assert.ok(make(170,3,0,20,12),'a siege whose besiegers starve first');
});
test('T5 marches on the weakest reachable settlement',()=>{
  const to=change=>{const s=fresh(),h=A(s,'crimson-host');for(const st of s.settlements)st.stock.population=0;
    h.regionId='collerosso';h.regiments.forEach(r=>{r.men*=3;});h.provisions=360;change(s);const m=answer(s,'crimson').find(o=>o.type==='march');return m&&m.to;};
  assert.equal(to(()=>{}),'selvascura','equal strength: the nearer');
  assert.equal(to(s=>{S(s,'castagneto').garrison[0].men=40;}),'pratolungo','the weaker one');
  assert.equal(to(s=>{S(s,'castagneto').garrison[0].men=40;A(s,'azure-host').regionId='pratolungo';}),'selvascura','an army there counts');
  assert.equal(to(s=>{S(s,'castagneto').garrison[0].men=40;A(s,'azure-host').regionId='pratolungo';A(s,'azure-host').regiments=[{...A(s,'azure-host').regiments[0],men:30}];}),'pratolungo','30 men in the field weigh less than 20 more behind the walls');
});
test('T5b a capital it can storm comes first; an enemy army that can reach the siege in time counts',()=>{
  const s=fresh(),h=A(s,'crimson-host');for(const st of s.settlements)st.stock.population=0;S(s,'borgoprati').factionId='crimson';
  h.regionId='pratolungo';h.regiments.forEach(r=>{r.men*=8;});h.provisions=960;s.armies=[h];
  assert.equal(answer(s,'crimson').find(o=>o.type==='march').to,'altopiano');
  const near=(region,men)=>{const x=fresh(),c=A(x,'crimson-host'),z=A(x,'azure-host');for(const st of x.settlements)st.stock.population=0;
    c.regionId='collerosso';c.regiments.forEach(r=>{r.men*=3;});c.provisions=360;z.regionId=region;z.regiments.forEach(r=>{r.men*=men;});
    return answer(x,'crimson').some(o=>o.type==='march'&&o.to==='selvascura');};
  assert.ok(near('pratolungo',1));assert.ok(!near('pratolungo',8),'marched next to a host that beats it');assert.ok(near('guadonero',8),'held back by a host five days away');
});
test('T5c a march that makes no sense any more is dropped; no attack that neither the walls nor hunger can end in time',()=>{
  const make=()=>{const s=fresh(),h=A(s,'crimson-host');for(const st of s.settlements)st.stock.population=0;h.regionId='collerosso';h.regiments.forEach(r=>{r.men*=3;});h.provisions=360;return s;};
  const on=scale=>{const s=make(),z=A(s,'azure-host');A(s,'crimson-host').order={type:'march',path:['selvascura'],progress:40};z.regionId='selvascura';z.regiments.forEach(r=>{r.men*=scale;});
    answer(s,'crimson');const o=A(s,'crimson-host').order;return !!o&&o.path[o.path.length-1]==='selvascura';};
  assert.ok(on(1),'march dropped for nothing');assert.ok(!on(8),'goes on to its destruction');
  const starve=food=>{const s=make();for(const st of s.settlements)if(st.factionId==='azure'){st.garrison[0].men=400;st.stock.food=food;}return answer(s,'crimson').filter(o=>o.type==='march').map(o=>o.to);};
  assert.deepEqual(starve(0),['selvascura']);assert.deepEqual(starve(3000),[]);
  assert.deepEqual(starve(240),['selvascura'],'8 days to the surrender, 12 of provisions, 4 on the road');assert.deepEqual(starve(400),[],'the days on the road are not counted');
  // g = the largest garrison 100 men attack while 40 enemies stand at Altopiano. If these stand before the town the battle leaves too few; with a siege already there a larger one is attacked too
  const attacks=(garrison,where='altopiano',ours=0,men=100)=>{const s=dry(fresh());s.armies=[];add(s,'army-90','crimson','collerosso',men);add(s,'army-91','azure',where,40);S(s,'castagneto').garrison[0].men=garrison;S(s,'castagneto').stock.food=3000;S(s,'borgoprati').garrison[0].men=S(s,'roccalta').garrison[0].men=900;S(s,'borgoprati').stock.food=9000;
    if(ours){add(s,'army-92','crimson','selvascura',ours);assert.ok(C.command(s,{type:'besiege',armyId:'army-92'}).ok);}return marches(s,'crimson').includes('army-90 selvascura');};
  let g=20;while(attacks(g+1))g++;assert.ok(attacks(20,'selvascura'),'control: 40 men in the field are no obstacle');assert.ok(!attacks(g,'selvascura'),'the losses of the battle are not counted');assert.ok(!attacks(g+4)&&attacks(g+4,'altopiano',30),'the besiegers already there are not counted');
  assert.ok(attacks(1,'guadonero',0,21)&&!attacks(1,'guadonero',0,20),'20 men cannot leave a garrison');
});
test('T5d only the main column attacks; spent armies neither march nor hold the others back',()=>{
  const two=()=>{const s=dry(fresh());s.armies=[];add(s,'army-90','crimson','collerosso',400);add(s,'army-91','crimson','guadonero',300);return s;};
  assert.deepEqual(marches(two(),'crimson'),['army-90 selvascura']);
  const low=two();A(low,'army-90').morale=20;assert.deepEqual(marches(low,'crimson'),['army-91 pratolungo'],'morale does not count');
  const tired=two();A(tired,'army-90').morale=0;A(tired,'army-90').provisions=9;A(tired,'army-91').regiments[0].men=150;const o=answer(tired,'crimson');assert.ok(o.some(x=>x.type==='march'&&x.armyId==='army-91'&&x.to==='pratolungo'),'held back by a stronger army that cannot march');assert.ok(!o.some(x=>x.armyId==='army-90'),'orders to an army that can only rest');
  const road=dry(fresh());road.armies=[];add(road,'army-90','crimson','collerosso',100,'infantry',{type:'march',path:['selvascura'],progress:40}).morale=0;add(road,'army-91','azure','selvascura',900);assert.deepEqual(answer(road,'crimson'),[]);
  const help=dry(fresh());help.armies=[];add(help,'army-90','crimson','collerosso',150).morale=0;add(help,'army-91','crimson','montevetta',150);add(help,'army-92','azure','guadonero',60);S(help,'torreguado').garrison[0].men=90;assert.deepEqual(marches(help,'crimson'),['army-91 guadonero'],'the relief is an army that cannot march');
  // 200 spent men and 25 fresh ones: nobody leaves on the strength of men who cannot follow; a day of rest later they go together
  const s=dry(fresh()),h=A(s,'crimson-host');h.regionId='collerosso';h.regiments=[{...h.regiments[0],men:200}];h.morale=0;h.provisions=480;add(s,'army-90','crimson','collerosso',25,'levySpear');
  assert.deepEqual(marches(s,'crimson'),[]);C.advance(s,1);assert.deepEqual(marches(s,'crimson').sort(),['army-90 selvascura','crimson-host selvascura']);
});
test('T5e a host that finds recruits before the town it has reached fights them and then besieges; it leaves only if it would lose',()=>{
  const make=()=>{const s=fresh(),h=scale(s,'crimson-host',3);for(const st of s.settlements)if(st.factionId==='crimson')st.stock.population=0;h.regionId='pratolungo';return s;};
  const s=make(),h=A(s,'crimson-host'),won=[];
  for(let d=0;d<3;d++){assert.ok(C.command(s,{type:'recruit',settlementId:'borgoprati',role:'levySpear'}).ok);assert.deepEqual(marches(s,'crimson'),[],'marches away from 20 levies');won.push(...C.advance(s,1).events.filter(e=>e.type==='battle-resolved').map(e=>e.winner));}
  assert.deepEqual(won,['attacker','attacker','attacker']);answer(s,'crimson');assert.equal(h.order&&h.order.type,'siege');
  const lost=make();scale(lost,'azure-host',8).regionId='pratolungo';assert.ok(answer(lost,'crimson').some(o=>o.type==='march'&&o.armyId==='crimson-host'),'waits for its destruction');
  const both=dry(fresh());both.armies=[];add(both,'army-90','crimson','pratolungo',45);add(both,'army-91','crimson','pratolungo',60).morale=0;add(both,'army-92','azure','pratolungo',60);assert.deepEqual(marches(both,'crimson'),[],'leaves a spent army alone in a battle they win together');
});
test('T6 siege verbs: besiege, assault from day +2 with good odds, occupy; sack only when nobody can leave a garrison',()=>{
  const s=fresh(),h=A(s,'crimson-host');for(const st of s.settlements)st.stock.population=0;
  h.regionId='selvascura';h.regiments.forEach(r=>{r.men*=3;});h.provisions=360;
  assert.deepEqual(answer(s,'crimson').map(o=>o.type),['besiege']);C.advance(s,1);assert.deepEqual(answer(s,'crimson'),[]);C.advance(s,1);
  assert.deepEqual(answer(s,'crimson').map(o=>o.type),['assault']);C.advance(s,1);
  assert.equal(S(s,'castagneto').siege.stage,'stormed');const few=copy(s);
  assert.deepEqual(answer(s,'crimson').slice(0,1).map(o=>o.mode),['occupy']);assert.equal(S(s,'castagneto').factionId,'crimson');
  A(few,'crimson-host').regiments=[{...A(few,'crimson-host').regiments[0],men:20}];assert.deepEqual(answer(few,'crimson').slice(0,1).map(o=>o.mode),['sack']);
  // 20 men have taken it, but 100 more can come and leave a garrison: no sack, they are sent for
  const wait=dry(fresh()),w=A(wait,'crimson-host');w.regionId='selvascura';w.regiments=[{...w.regiments[0],men:20}];w.provisions=48;add(wait,'army-90','crimson','collerosso',100);assert.ok(C.command(wait,{type:'besiege',armyId:w.id}).ok);S(wait,'castagneto').siege.stage='surrendered';
  const o=answer(wait,'crimson');assert.ok(!o.some(x=>x.type==='conquer'),'sacked with a garrison on the way');assert.ok(o.some(x=>x.type==='march'&&x.armyId==='army-90'&&x.to==='selvascura'));
});
test('T6b too strong for an assault: starved out if the provisions last, then occupied; otherwise the siege is left for home',()=>{
  const make=(food,provisions)=>{const s=fresh(),h=A(s,'crimson-host');for(const st of s.settlements)st.stock.population=0;s.armies=[h];s.armies.push({...A(fresh(),'azure-host'),regionId:'altopiano'});
    h.regionId='selvascura';h.provisions=provisions;S(s,'castagneto').garrison[0].men=400;S(s,'castagneto').stock.food=food;assert.ok(C.command(s,{type:'besiege',armyId:h.id}).ok);return s;};
  const s=make(80,120),types=[];for(let d=0;d<12&&S(s,'castagneto').factionId==='azure';d++){types.push(...answer(s,'crimson').map(o=>o.type));if(S(s,'castagneto').factionId==='azure')C.advance(s,1);}
  assert.equal(S(s,'castagneto').factionId,'crimson','not starved out');assert.ok(!types.includes('assault'),'hopeless assault');assert.equal(s.day,7);
  const m=answer(make(3000,40),'crimson').find(o=>o.type==='march');assert.ok(m&&['guadonero','collerosso','montevetta'].includes(m.to),'hopeless siege not left');
  // home is not reached through the enemy: with hosts at Pratolungo and Colle Rosso every road is closed
  const shut=make(3000,40);add(shut,'army-91','azure','pratolungo',400);add(shut,'army-92','azure','collerosso',400);assert.deepEqual(marches(shut,'crimson'),[]);
  // with no enemy army left the siege may last 40 days longer than the provisions (12 days), not more; the shortest provisions count
  const long=(days,few)=>{const s=make(days*80,120);s.armies=s.armies.filter(a=>a.factionId==='crimson');S(s,'roccalta').stock.population=few?20:200;if(few){add(s,'army-90','crimson','selvascura',21).provisions=0;add(s,'army-91','azure','altopiano',60);assert.ok(C.command(s,{type:'besiege',armyId:'army-90'}).ok);}return marches(s,'crimson').length===0;};
  assert.ok(long(40),'siege left although nobody can lift it');assert.ok(!long(60),'siege without end');assert.ok(long(0),'control');assert.ok(!long(0,true),'an army without provisions kept in a siege');
});
test('T6d an assault at 50-69 on 100: when hunger takes too long, or with empty granaries; otherwise it waits for the surrender',()=>{
  const make=(men,theirs,ours,provisions)=>{const s=dry(fresh()),h=A(s,'crimson-host');h.regionId='selvascura';h.regiments=[{...h.regiments[0],men}];h.provisions=provisions*C.dailyFood(s,h);
    for(const st of s.settlements)st.stock.food=st.factionId==='azure'?theirs:ours;assert.ok(C.command(s,{type:'besiege',armyId:h.id}).ok);s.day+=2;return s;};
  const T=O.TUNING,odds=s=>rate(C.assaultInput(s,'castagneto'),'attacker');
  let men=21;while(odds(make(men,0,900,12))<55)men++;assert.ok(odds(make(men,0,900,12))<T.attackOdds,'no middle odds');
  const storms=(...a)=>answer(make(men,...a),'crimson').some(o=>o.type==='assault');
  assert.ok(!storms(0,900,12),'starving town stormed');assert.ok(storms(0,0,12),'not stormed with empty granaries at home');assert.ok(storms(3000,900,5),'not stormed when hunger takes too long');
  const shut=make(men,0,0,12);S(shut,'torreguado').stock.food=900;const z=A(shut,'azure-host');z.regionId='guadonero';z.regiments=[{...z.regiments[0],men:1}];assert.ok(C.command(shut,{type:'besiege',armyId:z.id}).ok);
  assert.ok(answer(shut,'crimson').some(o=>o.type==='assault'),'a besieged granary feeds nobody');
});
test('T6c the garrison of an occupation comes from the army whose men are worth the least',()=>{
  const s=fresh(),h=A(s,'crimson-host');for(const st of s.settlements)st.stock.population=0;h.regionId='selvascura';h.regiments=[{...h.regiments[0],role:'knight',men:60}];h.provisions=C.provisionCapacity(s,h);
  s.armies.push({...copy(h),id:'army-90',name:'army-90',regiments:[{id:'army-90-r',role:'levySpear',men:30}],provisions:72});
  for(const id of [h.id,'army-90'])assert.ok(C.command(s,{type:'besiege',armyId:id}).ok);S(s,'castagneto').siege.stage='surrendered';assert.deepEqual(C.validate(s),[]);
  assert.equal(answer(s,'crimson').find(o=>o.type==='conquer').armyId,'army-90');
});
test('T7 recruiting: one regiment a day per settlement in peace, everybody under threat; nobody without gold, food or a chance',()=>{
  const n=l=>l.filter(o=>o.type==='recruit').length;assert.equal(n(answer(fresh(),'crimson')),3);assert.ok(n(answer(besieged('crimson'),'crimson'))>6);
  const all=(key,v)=>{const s=fresh();for(const st of s.settlements)st.stock[key]=v;return n(answer(s,'crimson'));};
  assert.equal(all('gold',39),0);assert.equal(all('population',9),0);assert.equal(all('food',35),0);assert.equal(all('food',48),3);
  // the enemy already stands in the region: the recruits fight tomorrow, so only if all together they win
  const front=regiments=>{const s=fresh(),z=A(s,'azure-host');z.regionId='guadonero';z.regiments.length=regiments;return answer(s,'crimson').some(o=>o.type==='recruit'&&o.settlementId==='torreguado');};
  assert.ok(front(1),'a weak raid');assert.ok(!front(3),'recruits thrown away');
});
test('T7b mobilisation ends whatever the stocks: the first attack comes within 20 days, on day 10 with those of the Valle',()=>{
  const first=n=>{const s=fresh();for(const st of s.settlements)for(const k of C.STOCK_KEYS)st.stock[k]*=n;
    for(;s.day<60;C.advance(s,1))if(answer(s,'crimson').some(o=>o.type==='march'&&C.settlementIn(s,o.to).factionId==='azure'))break;return s.day;};
  assert.equal(first(1),10);for(const n of [3,10,50])assert.ok(first(n)<=20,'stocks x'+n+': day '+first(n));
});
test('T8 a helpless enemy is stormed at low odds, not watched for ever',()=>{
  const make=men=>{const s=fresh(),h=A(s,'crimson-host');A(s,'azure-host').regionId='montevetta';for(const st of s.settlements){st.stock.population=0;if(st.factionId==='azure'&&!st.capital)st.factionId='crimson';}
    h.regionId='altopiano';h.regiments=[{...h.regiments[0],role:'manAtArms',men}];h.provisions=C.provisionCapacity(s,h);
    C.command(s,{type:'besiege',armyId:h.id});s.day+=2;return s;};
  // the smallest host with 15 <= odds < 50 on the walls of Roccalta
  const odds=s=>{let n=0;const i=C.assaultInput(s,'roccalta');for(let k=1;k<=100;k++)if(C.resolveBattle({...i,seed:k*7919}).winner==='attacker')n++;return n;};
  let men=40;while(odds(make(men))<30)men++;
  const has=s=>answer(s,'crimson').some(o=>o.type==='assault');
  const alone=make(men);alone.armies=alone.armies.filter(a=>a.factionId!=='azure');assert.ok(has(alone),'helpless enemy not stormed with '+men+' men');
  const alive=make(men);assert.ok(!has(alive),'stormed at low odds with an enemy army alive');
  let few=men;const bare=n=>{const s=make(n);s.armies=s.armies.filter(a=>a.factionId!=='azure');return s;};while(rate(C.assaultInput(bare(few),'roccalta'),'attacker')>=O.TUNING.desperateOdds)few--;
  assert.ok(rate(C.assaultInput(bare(few),'roccalta'),'attacker')>0&&!has(bare(few)),'an assault with less than 15 on 100');
});
// ---- acceptance 2: whole games
const days={};
for(const p of Object.keys(PLAYERS))test('T9 GAME '+p+' vs opponent: both sides, both turn orders, '+SEEDS.length+' seeds, a winner (the opponent) within '+N+' days',()=>{
  for(const seed of SEEDS)for(const ai of ['crimson','azure'])for(const first of ['azure','crimson']){
    const s=game(seed,ai,p,first,N),id=p+' seed '+seed+' opponent '+ai+' first '+first;(days[p]=days[p]||[]).push(s.day);
    assert.ok(s.outcome,id+': no winner in '+N+' days');assert.equal(C.outcomeFor(s,ai),'victory',id);assert.deepEqual(C.validate(s),[]);
  }
});
// Two equal opponents may wear each other out without a winner (docs/campaign.md, "Limiti dell'avversario"): only legality is asserted.
test('T10 opponent vs opponent, 100 days, both turn orders: no refused order, valid state',()=>{for(const first of ['azure','crimson'])assert.deepEqual(C.validate(game(42,'crimson','opponent',first,100)),[]);});
test('T11 a saved and restored game goes on identically',()=>{const a=game(3,'crimson','raider','azure',20),b=C.restore(C.serialize(a));assert.ok(b);game(3,'crimson','raider','azure',N,a);game(3,'crimson','raider','azure',N,b);assert.equal(J(a),J(b));});
const pick=seen.filter((x,i)=>i%9===0);
test('T12 same state, same orders, for any order of s.armies, any s.rng and any log ('+pick.length+' of the '+seen.length+' states met so far)',()=>{
  let several=0;
  for(const [j,f,o] of pick){
    const s=JSON.parse(j);if(s.armies.filter(a=>a.factionId===f&&!a.order).length>1)several++;
    assert.equal(J(O.opponentTurn(s,f)),o);s.armies.reverse();s.rng.state^=0x5bd1e99;s.rng.state>>>=0;s.events=[];
    const orders=O.opponentTurn(s,f);assert.equal(J(orders),o);for(const c of orders)assert.ok(C.command(s,c).ok,'refused with s.armies reversed');
  }
  assert.ok(several>50,'only '+several+' states with several idle armies');
});
test('T13 recruits joining one of several idle armies of different morale: the plan does not depend on which is first in the array',()=>{
  const s=fresh();for(const st of s.settlements)for(const k of C.STOCK_KEYS)st.stock[k]=0;
  Object.assign(S(s,'torreguado').stock,{population:40,food:662,wood:150,gold:210,equipment:10,horses:2});
  const z=A(s,'azure-host');z.regionId='pratolungo';z.regiments=[{...z.regiments[0],men:140}];z.provisions=0;z.order={type:'march',path:['guadonero'],progress:60};
  const h=A(s,'crimson-host');h.regionId='collerosso';h.provisions=0;
  const add=(id,role,men,morale)=>s.armies.push({id,name:id,factionId:'crimson',regionId:'guadonero',regiments:[{id:id+'-r',role,men}],provisions:0,morale,hungryDays:0,order:null});
  add('army-23','infantry',5,58);add('army-33','levySpear',20,100);assert.deepEqual(C.validate(s),[]);
  const r=copy(s);r.armies.reverse();const orders=answer(s,'crimson');assert.ok(orders.some(o=>o.type==='recruit'));assert.equal(J(orders),J(answer(r,'crimson')));
});
console.log('days (min-max): '+Object.entries(days).map(([k,v])=>k+' '+Math.min(...v)+'-'+Math.max(...v)).join(', '));
console.log(failed?failed+' FAILED':'CAMPAIGN opponent regression: PASS');process.exitCode=failed?1:0;
