'use strict';
// CAMPAIGN view and settlement bridge regression (P2-f, issue #339): pure Node, deterministic, no browser. The page itself is
// tested by qa/campaign-browser.mjs. VIEW=<file> swaps the view (mutation checks).
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const C=require('../march/campaign-engine.js'),Sc=require('../march/campaign-scenarios.js'),O=require('../march/campaign-opponent.js');
const V=require(path.resolve(process.env.VIEW||path.join(root,'march/campaign-view.js'))),{PLAYERS}=require('./campaign-opponent-regression.cjs');
const J=JSON.stringify,copy=x=>JSON.parse(J(x)),me='azure',SEAT='roccalta';
const deepFreeze=o=>{if(o&&typeof o==='object'){Object.freeze(o);for(const k of Object.keys(o))deepFreeze(o[k]);}return o;};
const stock=g=>C.settlement(g.s,SEAT).stock,sound=g=>assert.deepEqual(C.validate(g.s),[]);
let failed=0;
const test=(name,fn)=>{try{fn();console.log('PASS '+name);}catch(e){failed++;console.log('FAIL '+name+' - '+String(e.stack).split('\n').slice(0,4).join('\n     '));}};
// A line of Italian for the player: no hole, no code of the engine.
const line=(t,what)=>{assert.equal(typeof t,'string',what);assert.ok(t.length>3,what+': '+t);assert.doesNotMatch(t,/\b(undefined|null|NaN)\b|\?|\[object|[a-z]-[a-z]|:\s*$/,what+': '+t);return t;};

// ---- texts
test('T1 a text for every reason, role, terrain and stock of the engine',()=>{
  for(const code of C.REASONS){assert.ok(Object.hasOwn(V.REASON,code),'no text for '+code);line(V.reasonText(code),code);assert.match(V.REASON[code],/[.]$/);}
  for(const code of ['pending','under-way','lost','invalid-goods','stock-full','not-saved'])line(V.reasonText(code),code);   // the view's own
  assert.deepEqual(Object.keys(V.ROLES),Object.keys(C.CONFIG.roles));for(const [r,names] of Object.entries(V.ROLES)){assert.equal(names.length,2);names.forEach(n=>line(n,r));}
  assert.deepEqual(Object.keys(V.TERRAIN).sort(),Object.keys(C.CONFIG.battle.defenderPct).sort());assert.deepEqual(Object.keys(V.STOCK),[...C.STOCK_KEYS]);
});
test('T2 a sentence for every event, seen from both sides',()=>{
  const g=V.newGame(1),s=g.s,foe=g.foe,names={'azure-host':'Esercito di Roccalta','crimson-host':'Esercito di Vettalta'};
  const host={azure:'azure-host',crimson:'crimson-host'},town={azure:SEAT,crimson:'vettalta'},land={azure:'altopiano',crimson:'montevetta'};
  const sides=(us,them)=>[{f:us,o:them},{f:them,o:us}];
  const battle={terrain:'hills',seed:1,source:'auto',attackerMen:50,defenderMen:40,attackerLosses:1,defenderLosses:12};
  const loot={food:10,wood:0,gold:5,equipment:0,horses:0},none={food:0,wood:0,gold:0,equipment:0,horses:0};
  // every event with its data as in docs/campaign.md, «Eventi di dominio»
  const events={
    'campaign-started':()=>[{scenarioId:s.scenarioId,playerFactionId:me}],
    'regiment-recruited':(f)=>Object.keys(V.ROLES).map(role=>({settlementId:town[f],armyId:host[f],regimentId:'r',role,men:20,factionId:f,newArmy:true})),
    'march-ordered':(f)=>[{armyId:host[f],path:['pratolungo','guadonero'],eta:1},{armyId:host[f],path:['pratolungo'],eta:5}],
    'army-halted':(f)=>[{armyId:host[f],factionId:f,regionId:land[f]}],
    'army-resupplied':(f)=>[{armyId:host[f],settlementId:town[f],loaded:100}],
    'movement-arrived':(f)=>[{armyId:host[f],factionId:f,regionId:'guadonero'}],
    'region-invaded':(f,o)=>[{regionId:land[o],settlementId:town[o],ownerFactionId:o,invaderFactionId:f,armyId:host[f]}],
    encounter:()=>[{regionId:'guadonero',armyIds:Object.values(host)}],
    'army-starving':(f)=>[{armyId:host[f],factionId:f,regionId:'guadonero'}],
    'army-exhausted':(f)=>[{armyId:host[f]}],
    'army-destroyed':(f)=>['hunger','battle','no-retreat'].map(cause=>({armyId:host[f],factionId:f,regionId:'guadonero',cause})),
    'settlement-transferred':(f,o)=>[{settlementId:town[o],regionId:land[o],from:o,to:f,cause:'annex'}],
    'campaign-ended':(f,o)=>[{winnerFactionId:f,loserFactionIds:[o]}],
    'battle-resolved':(f,o)=>[null,'attacker','defender'].flatMap(winner=>[null,'pratolungo'].map(retreatTo=>
      ({...battle,regionId:'guadonero',winner,retreat:winner&&(winner==='attacker'?'defender':'attacker'),retreatTo,attackerFactionId:f,defenderFactionId:o,armyIds:Object.values(host)}))),
    'army-retreated':(f)=>[{armyId:host[f],factionId:f,from:'guadonero',to:'pratolungo'}],
    'siege-started':(f,o)=>[true,false].map(joined=>({settlementId:town[o],regionId:land[o],factionId:f,ownerFactionId:o,armyId:host[f],joined})),
    'settlement-surrendered':(f,o)=>['hunger','undefended'].map(cause=>({settlementId:town[o],regionId:land[o],factionId:f,ownerFactionId:o,cause,hungryDays:3})),
    'assault-resolved':(f,o)=>['stormed','repulsed'].map(result=>({settlementId:town[o],regionId:land[o],terrain:'hills',seed:1,source:'auto',result,winner:result==='stormed'?'attacker':'defender',
      fortificationPct:150,factionId:f,ownerFactionId:o,armyIds:[host[f]],attackerMen:50,garrisonMen:20,attackerLosses:9,garrisonLosses:1})),
    'operation-withdrawn':(f,o)=>['withdraw','relief','starvation','assault'].map(cause=>({settlementId:town[o],regionId:land[o],factionId:f,ownerFactionId:o,stage:'blockade',startedDay:2,cause})),
    'fief-annexed':(f,o)=>[{settlementId:town[o],regionId:land[o],armyId:host[f],from:o,to:f,garrisonMen:20,disbandedMen:0}],
    'raid-resolved':(f,o)=>[[loot,town[f]],[loot,null],[none,null]].map(([l,to])=>({settlementId:town[o],regionId:land[o],armyId:host[f],factionId:f,ownerFactionId:o,loot:l,provisionsLoaded:0,toSettlementId:to}))
  };
  assert.deepEqual(Object.keys(events).sort(),[...C.EVENT_TYPES].sort(),'the table knows every event of the engine');
  const silent=['encounter','army-retreated','settlement-transferred'];   // another event of the same moment says it
  let sentences=0;
  for(const [type,make] of Object.entries(events)){
    let told=0;
    for(const {f,o} of sides(me,foe))for(const data of make(f,o))for(const met of [names,{}]){
      const d=V.describe(s,{seq:1,day:3,type,...data},met);if(d===null)continue;
      told++;sentences++;line(d.text,type+' '+J(data));assert.match(d.text,/[.]$/);assert.ok(['','good','bad'].includes(d.tone)&&typeof d.stop==='boolean');
      if(d.many)line(d.many(3),type+' x3');
    }
    assert.equal(told>0,!silent.includes(type),type+': '+told+' sentences');
  }
  assert.ok(sentences>60);
  // of the enemy only what the map shows: battles, sieges, conquests
  for(const type of ['regiment-recruited','march-ordered','army-resupplied','army-starving','army-exhausted','movement-arrived'])
    for(const data of events[type](foe,me))assert.equal(V.describe(s,{seq:1,day:3,type,...data},names),null,'the enemy '+type+' is told');
  // who won and who lost what, word for word: with the two sides swapped every sentence would still be good Italian
  const told=(type,data)=>V.describe(s,{seq:1,day:3,type,...data},names).text,fight={...battle,attackerLosses:9,regionId:'guadonero',armyIds:[],retreat:null,retreatTo:null};
  const weAttack={...fight,attackerFactionId:me,defenderFactionId:foe},weDefend={...fight,attackerFactionId:foe,defenderFactionId:me};
  assert.equal(told('battle-resolved',{...weAttack,winner:'attacker'}),'Vittoria a Guadonero: perdi 9 uomini su 50, il nemico 12 su 40.');
  assert.equal(told('battle-resolved',{...weAttack,winner:'defender'}),'Sconfitta a Guadonero: perdi 9 uomini su 50, il nemico 12 su 40.');
  assert.equal(told('battle-resolved',{...weDefend,winner:'defender'}),'Vittoria a Guadonero: perdi 12 uomini su 40, il nemico 9 su 50.');
  assert.equal(told('battle-resolved',{...weDefend,winner:'attacker'}),'Sconfitta a Guadonero: perdi 12 uomini su 40, il nemico 9 su 50.');
  assert.equal(told('fief-annexed',events['fief-annexed'](me,foe)[0]),'Vettalta passa sotto le tue insegne: 20 uomini restano di guarnigione.');
  assert.equal(told('fief-annexed',events['fief-annexed'](foe,me)[0]),'Il nemico occupa Roccalta.');
  assert.equal(told('raid-resolved',{...events['raid-resolved'](me,foe)[1],loot:{...none,food:344,horses:1}}),'Saccheggi Vettalta: 344 cibo e 1 cavallo. Le mura restano al nemico.');
  assert.deepEqual([V.amount(1,'population'),V.amount(2,'population'),V.amount(1,'horses'),V.amount(1,'gold')],['1 uomo','2 uomini','1 cavallo','1 oro']);
});

// ---- the day of the host
// The asynchronous protocol of docs/campaign.md («Protocollo giornaliero per l'ospite», «Hook e percorso esterno») by hand.
function dayByHand(s,foe){
  for(const o of O.opponentTurn(s,foe))C.command(s,o);
  const waiting=[];
  if(!s.outcome)C.advance(s,1,{resolveBattle:input=>{if(input.settlementId!==undefined)return undefined;waiting.push(input);return null;}});
  for(const input of waiting)C.applyBattle(s,{input,outcome:C.resolveBattle(input)});
  return waiting.length;
}
const states=[];   // games met on the way, for the tests below
test('T3 endDay and decide are the documented protocol, day by day, until a house has won',()=>{
  let fought=0,ended=0,days=0;
  for(const player of ['gate','raider','marshal'])for(const seed of [1,2,3]){
    const g=V.newGame(seed),s=C.newCampaign(Sc.get('valle-del-guado'),{seed});
    for(let d=0;d<90&&!s.outcome;d++){
      PLAYERS[player](g.s,me);PLAYERS[player](s,me);
      const r=V.endDay(g);assert.ok(r.ok);assert.ok(Array.isArray(r.stops));days++;
      if(d%9===0||g.pending.length)states.push(copy(g));
      const n=g.pending.length;while(g.pending.length)assert.ok(V.decide(g).ok);
      assert.equal(dayByHand(s,g.foe),n);fought+=n;
      assert.deepEqual(g.s,s,player+' '+seed+' day '+s.day);
    }
    if(s.outcome){ended++;assert.deepEqual(V.endDay(g),{ok:false,reason:'game-over'});}
    for(const d of g.diary)line(d.text,d.type);
    // the final table, counted again from the events
    const t={recruited:0,battlesWon:0,battlesLost:0,lost:0,killed:0,taken:0,ceded:0};
    for(const e of s.events){
      const sum=(us,them)=>{t.lost+=us;t.killed+=them;};
      if(e.type==='regiment-recruited'&&e.factionId===me)t.recruited+=e.men;
      if(e.type==='settlement-transferred')t[e.to===me?'taken':'ceded']++;
      if(e.type==='assault-resolved')e.factionId===me?sum(e.attackerLosses,e.garrisonLosses):sum(e.garrisonLosses,e.attackerLosses);
      if(e.type==='battle-resolved'){
        const attack=e.attackerFactionId===me;attack?sum(e.attackerLosses,e.defenderLosses):sum(e.defenderLosses,e.attackerLosses);
        if(e.winner)t[(e.winner==='attacker')===attack?'battlesWon':'battlesLost']++;
      }
    }
    assert.deepEqual(g.stats,t);
  }
  assert.ok(fought>10&&ended>5,fought+' battles, '+ended+' games ended');console.log('     '+days+' days, '+fought+' battles to decide, '+ended+' of 9 games ended');
});
test('T4 «Avanza» stops at the first news; a battle to decide stops everything',()=>{
  const g=V.newGame(1);let r=V.advance(g,3);assert.deepEqual([r.ok,r.days,g.s.day],[true,3,4]);
  while(!g.pending.length&&!g.s.outcome){
    const x=copy(g);r=V.advance(g,10);assert.ok(r.ok&&r.days>=1&&r.days<=10&&(r.days===10||r.stops.length));
    for(let d=1;d<=r.days;d++)assert.equal(V.endDay(x).stops.length>0,d===r.days&&r.stops.length>0,'day '+d+' of '+r.days+': only the last one has news');
    assert.deepEqual(x,g);PLAYERS.marshal(g.s,me);
  }
  assert.ok(g.pending.length&&/^Battaglia ad? /.test(r.stops[0].text));
  const was=J(g),id=g.s.armies.find(a=>a.factionId===me).id,no={ok:false,reason:'pending'};
  assert.deepEqual(V.endDay(g),no);assert.deepEqual(V.advance(g,5),no);assert.deepEqual(V.order(g,{type:'recruit',settlementId:SEAT,role:'levySpear'}),no);
  assert.deepEqual(V.marchAll(g,[id],'pratolungo'),no);assert.equal(V.plan(g,[id],'pratolungo').reason,'pending');
  assert.equal(V.refusal(g,{type:'halt',armyId:id}),'pending');assert.equal(V.closed(g),'pending');assert.equal(J(g),was,'a refused order changed the game');
  // a wrong outcome is refused, the battle still waits
  assert.deepEqual(V.decide(g,{winner:'attacker'}),{ok:false,reason:'invalid-outcome'});assert.equal(J(g),was);
  assert.ok(V.decide(g,C.resolveBattle(g.pending[0])).ok);assert.equal(g.pending.length,0);assert.equal(g.s.events.findLast(e=>e.type==='battle-resolved').source,'external');
  assert.deepEqual(V.decide(g),{ok:false,reason:'no-battle'});
  // forces that changed meanwhile: the battle leaves the list, or the page would offer it for ever
  const old=JSON.parse(was);C.army(old.s,id).regiments[0].men++;assert.deepEqual(V.decide(old),{ok:false,reason:'stale-battle'});assert.equal(old.pending.length,0);
  // a campaign given up with a battle to decide is over
  const left=JSON.parse(was);left.left=true;const shut=J(left);assert.deepEqual(V.decide(left),{ok:false,reason:'game-over'});assert.equal(J(left),shut);
});
test('T5 an order is offered if and only if the engine accepts it; asking changes nothing',()=>{
  let yes=0,no=0;const seen=new Set();
  for(const raw of states){
    const g=deepFreeze(copy(raw)),s=g.s,mine=s.armies.filter(a=>a.factionId===me),ids=mine.map(a=>a.id);
    const cmds=s.settlements.flatMap(t=>['levySpear','knight'].map(role=>({type:'recruit',settlementId:t.id,role})));
    for(const armyId of s.armies.map(a=>a.id))cmds.push(...['halt','resupply','besiege','assault','withdraw'].map(type=>({type,armyId})),
      ...['occupy','sack'].map(mode=>({type:'conquer',mode,armyId})),...s.regions.map(r=>({type:'march',to:r.id,armyId})));
    for(const cmd of cmds){
      const why=V.refusal(g,cmd),r=V.order(copy(raw),cmd);assert.equal(r.ok,why===null,J(cmd)+' '+why);
      if(why===null)yes++;else{no++;seen.add(why);assert.equal(r.reason,why);}
    }
    for(const r of s.regions){   // on a frozen game: a write would throw
      for(const l of [ids,ids.slice(0,1)])if(l.length){
        const p=V.plan(g,l,r.id);line(p.text,'plan');
        if(!p.reason){const x=copy(raw);assert.ok(V.marchAll(x,l,r.id).ok);assert.equal(Math.max(...l.map(id=>C.eta(x.s,id))),p.eta);assert.equal(p.hungry,p.food<p.eta);}
      }
      const f=mine.length?V.forecast(s,mine,r.id):null;if(f)for(const p of [f.field,f.walls])assert.ok(p===null||p>=0&&p<=100);
    }
    for(const a of s.armies){line(V.orderText(s,a),'orderText');line(V.armyName(s,a),'armyName');assert.ok(V.foodDays(s,a)>=0);}
    for(const t of s.settlements){assert.equal(typeof V.status(s,t),'string');if(t.siege&&t.siege.stage==='blockade')assert.ok(V.surrenderDay(s,t)>=s.day);}
    V.notices(s).forEach(n=>line(n.text,n.key));V.closed(g);
  }
  assert.ok(yes>200&&no>500&&seen.size>8,yes+' accepted, '+no+' refused, reasons '+[...seen]);
});
test('T6 the odds never use the seed of the real battle',()=>{
  const g=states.find(x=>x.pending.length),input=g.pending[0],p=V.odds(input,'attacker');
  assert.equal(V.odds({...input,seed:input.seed^0xABCDEF},'attacker'),p);assert.ok(p>=0&&p<=100);
  assert.deepEqual([V.oddsText(100),V.oddsText(0),V.oddsText(31)],['vittoria sicura','sconfitta sicura','vinci circa 31 volte su 100']);
});
// Our first host made k times as big (rounded), where it stands or besieging the town of a region.
const sized=(k,region)=>{
  const g=V.newGame(1),a=C.army(g.s,'azure-host');for(const r of a.regiments)r.men=Math.round(r.men*k);a.provisions=C.provisionCapacity(g.s,a);
  if(region){a.regionId=region;assert.ok(V.order(g,{type:'besiege',armyId:a.id}).ok);}sound(g);return {g,s:g.s,a};
};
test('T6b the forecast is ours: a great host wins, a small one loses, a starving garrison yields; none when the game is over',()=>{
  const field=k=>{const {s,a}=sized(k);return V.forecast(s,[a],'montevetta').field;},walls=k=>{const {s,a}=sized(k);return V.forecast(s,[a],'guadonero').walls;};
  assert.ok(field(10)>=95&&field(.2)<=5,'in the field');assert.ok(walls(10)>=95&&walls(.2)<=5,'against the walls');
  const {s,a}=sized(.5,'collerosso'),town=C.settlement(s,'rocca-rossa'),said=[];
  for(const morale of [100,60,20]){
    town.siege.garrisonMorale=morale;const f=V.forecast(s,[a],'collerosso');
    assert.deepEqual(f,{field:null,walls:V.odds(C.assaultInput(s,town.id),'attacker')});said.push(f.walls);
  }
  assert.ok(said[0]<said[1]&&said[1]<said[2],'the morale of the garrison counts: '+said);
  // the last town falls while we besiege: the page still draws the region of that siege
  s.outcome={winnerFactionId:'crimson',day:s.day};deepFreeze(s);assert.equal(V.forecast(s,[a],'collerosso'),null);
});
test('T6c the facts of the panels, on known cases',()=>{
  // days of food: with the open granary of the region, or only the provisions
  const {g,s,a}=sized(1),eat=C.dailyFood(s,a),seat=C.settlement(s,SEAT);
  assert.equal(V.foodDays(s,a),Math.floor((a.provisions+seat.stock.food)/eat));
  const blockade={factionId:g.foe,stage:'blockade',startedDay:1,hungryDays:0,garrisonMorale:100,assaultOrdered:false,assaultSeed:null};
  seat.siege=blockade;assert.equal(V.foodDays(s,a),Math.floor(a.provisions/eat),'the granary is closed');seat.siege=null;
  // a march loads the wagons first, from that granary
  a.provisions=0;const had=seat.stock.food,p=V.plan(g,[a.id],'pratolungo');assert.ok(V.marchAll(g,[a.id],'pratolungo').ok);
  assert.equal(a.provisions,C.provisionCapacity(s,a));assert.equal(seat.stock.food,had-a.provisions);assert.equal(p.food,Math.floor(a.provisions/eat));
  assert.equal(V.foodDays(s,a),Math.floor(a.provisions/eat),'on the march it leaves the granary');
  // our march says where it goes, an enemy one only the next region
  C.army(s,'crimson-host').order={type:'march',path:['guadonero','pratolungo'],progress:0};
  assert.equal(V.orderText(s,C.army(s,'crimson-host')),'In marcia verso Guadonero');assert.equal(V.orderText(s,a),'In marcia per Pratolungo: 3 giorni');
  // the label of a town on the map
  const town=C.settlement(s,'borgoprati'),label=(where,siege)=>{C.army(s,'crimson-host').regionId=where[0];a.regionId=where[1];town.siege=siege;return V.status(s,town);};
  assert.equal(label(['montevetta','altopiano'],null),'');assert.equal(label(['pratolungo','altopiano'],null),'Invasa');assert.equal(label(['pratolungo','pratolungo'],null),'Contesa');
  assert.equal(label(['pratolungo','altopiano'],blockade),'Sotto assedio');assert.equal(label(['pratolungo','altopiano'],{...blockade,stage:'surrendered'}),'Caduta');
});
test('T6d the news the engine does not announce come on their day: ladders, food for two days; the surrender when it was foreseen',()=>{
  const alone=x=>{x.s.armies=[x.a];for(const t of x.s.settlements)if(t.factionId!==me)Object.assign(t.stock,{population:0,gold:0});sound(x.g);return x;};   // no relief comes
  const {g,s,a}=alone(sized(1,'collerosso')),ready=s.day+C.CONFIG.siege.assaultPrepDays;
  while(s.day<ready+1){
    const {stops}=V.endDay(g);assert.equal(stops.some(x=>/^Scale pronte davanti a Rocca Rossa/.test(x.text)),s.day===ready,'day '+s.day);
    assert.equal(V.refusal(g,{type:'assault',armyId:a.id})===null,s.day>=ready);
  }
  const eat=C.dailyFood(s,a),hungry=n=>{a.provisions=eat*n;return V.notices(s).some(x=>x.key==='food '+a.id);};
  assert.deepEqual([hungry(3),hungry(2),hungry(0)],[false,true,true]);
  a.provisions=eat*4;const r=V.advance(g,10);assert.equal(r.days,2,'«Avanza» stops when two days are left');assert.match(r.stops[0].text,/ha viveri per 2 giorni\.$/);
  const x=alone(sized(4,'collerosso')),town=C.settlement(x.s,'rocca-rossa'),day=V.surrenderDay(x.s,town);town.garrison=[{id:'reg-g',role:'infantry',men:20}];town.stock.food=C.siegeFood(x.s,town.id)*3+1;
  const due=V.surrenderDay(x.s,town);assert.ok(due<day);
  while(town.siege.stage==='blockade'){assert.equal(V.surrenderDay(x.s,town),due,'day '+x.s.day);x.a.provisions=C.provisionCapacity(x.s,x.a);C.advance(x.s,1);assert.ok(x.s.day<=due);}
  assert.equal(x.s.day,due);
});
test('T7 restore: the same game, its battle still to decide; anything else is null',()=>{
  for(const g of states)assert.deepEqual(V.restore(J(g)),g);
  const g=V.restore(J(states.find(x=>x.pending.length)));assert.ok(V.decide(g).ok);sound(g);
  for(const raw of [undefined,null,'','null','{}','[]','"x"','{',J({s:g.s})])assert.equal(V.restore(raw),null,String(raw));
  const spoil=fn=>{const x=V.newGame(1);fn(x);return V.restore(J(x));};
  for(const fn of [x=>{x.s.version=99;},x=>{delete x.s;},x=>{x.foe='nobody';},x=>{x.pending={};},x=>{x.pending=[{}];},x=>{delete x.diary;},x=>{delete x.names;},x=>{delete x.stats;},x=>{delete x.seq;},
    x=>{delete x.home;},x=>{x.home.id='atlantis';},x=>{x.home.days=-1;},x=>{x.home.days='many';},x=>{x.home.save=null;},
    // the shape of an older release, in a tab left open: the page would stop at every reload
    x=>{x.diary=[null];},x=>{x.diary[0].text=7;},x=>{delete x.diary[0].day;},x=>{x.names={a:{}};},x=>{x.stats={};},x=>{x.stats.lost='3';},x=>{x.home.save={'conquer.settlement.0.0':{x:1}};}])assert.equal(spoil(fn),null,String(fn));
  assert.ok(spoil(()=>{}));
});

// ---- the bridge with the settlement
const NOTHING={food:0,wood:0,gold:0,men:0},visit=()=>({save:{'conquer.settlement.0.0':'S'},lived:0});
test('T8 closed: over, a battle to decide, the capital lost, the capital besieged, in this order',()=>{
  const g=V.newGame(1),seat=C.settlement(g.s,SEAT);assert.equal(g.home.id,SEAT);assert.equal(V.closed(g),null);
  const no=(why,when)=>{assert.equal(V.closed(g),why,when);const was=J(g);assert.deepEqual(V.leave(g,NOTHING,visit()),{ok:false,reason:why});assert.equal(J(g),was);line(V.reasonText(why),why);};
  seat.siege={factionId:g.foe,stage:'blockade',startedDay:1,hungryDays:0,garrisonMorale:100,assaultOrdered:false,assaultSeed:null};no('besieged');
  seat.factionId=g.foe;no('lost');g.pending=[{}];no('pending');g.left=true;no('game-over','given up');delete g.left;g.s.outcome={winnerFactionId:me,day:1};no('game-over','won');
});
test('T9 leave: whatever is not a whole exchange is refused and changes nothing',()=>{
  const refused=(goods,v,reason,g=V.newGame(1))=>{const was=J(g);assert.deepEqual(V.leave(g,goods,v),{ok:false,reason},J(goods)+' '+J(v));assert.equal(J(g),was);sound(g);};
  const M=C.MAX_STOCK,w=x=>({...NOTHING,...x});
  for(const goods of [undefined,null,'x',7,[],{},{food:1,wood:1,gold:1},w({iron:1}),w({food:1.5}),w({food:NaN}),w({food:Infinity}),w({gold:'3'}),w({wood:null}),w({men:true}),w({men:-1}),w({food:M+1}),w({gold:-M-1})])
    refused(goods,visit(),'invalid-goods');
  for(const v of [undefined,null,{},{lived:0},{save:null,lived:0},{save:{}},...['1',NaN,Infinity,-1,null,undefined].map(lived=>({save:{},lived}))])refused(NOTHING,v,'invalid-goods');
  const has=stock(V.newGame(1));
  for(const k of ['food','wood','gold']){refused(w({[k]:-has[k]-1}),visit(),'insufficient-'+k);refused(w({[k]:M}),visit(),'stock-full');}
  refused(w({men:M}),visit(),'stock-full');
  // the last good fails: the first ones have not moved
  refused({food:10,wood:10,gold:-has.gold-1,men:5},visit(),'insufficient-gold');
});
test('T10 leave: what one side gives the other gets, both ways; the save and the days are kept',()=>{
  const g=V.newGame(1);V.endDay(g);V.endDay(g);assert.equal(g.home.days,2);
  const was={...stock(g)},rest=J({...g.s,settlements:0}),v={save:{'conquer.settlement.0.0':'after'},lived:1.5},r=V.leave(g,{food:-500,wood:60,gold:400,men:5},v);
  assert.deepEqual(stock(g),{...was,food:was.food-500,wood:was.wood+60,gold:was.gold+400,population:was.population+5});assert.equal(J({...g.s,settlements:0}),rest,'only the stock changes');sound(g);
  assert.deepEqual(g.home,{id:SEAT,days:.5,save:v.save});
  assert.deepEqual(r.lines.map(l=>l.text),["Dall'insediamento a Roccalta: 60 legno, 400 oro e 5 uomini.","Da Roccalta all'insediamento: 500 cibo."]);
  assert.deepEqual(g.diary.slice(0,2).map(d=>[d.day,d.type,d.text]),r.lines.map(l=>[g.s.day,'exchange',l.text]).reverse());
  assert.deepEqual(V.restore(J(g)),g);
  // nothing exchanged, -0 included: accepted, no line; more days than it had: none left
  const d=g.diary.length;for(const zero of [NOTHING,{food:-0,wood:0,gold:-0,men:-0}])assert.deepEqual(V.leave(g,zero,{save:{},lived:3}),{ok:true,lines:[]});
  assert.equal(g.diary.length,d);assert.equal(g.home.days,0);sound(g);assert.ok(!Object.values(stock(g)).some(n=>Object.is(n,-0)));
  // to the last unit, both ways
  const all={...stock(g)};assert.ok(V.leave(g,{food:-all.food,wood:-all.wood,gold:-all.gold,men:0},visit()).ok);assert.deepEqual([stock(g).food,stock(g).wood,stock(g).gold],[0,0,0]);
  assert.ok(V.leave(g,{food:C.MAX_STOCK,wood:0,gold:0,men:0},visit()).ok);assert.equal(stock(g).food,C.MAX_STOCK);sound(g);
});
test('T11 a day for the settlement for every day of the campaign, none under siege or while the capital is lost',()=>{
  let besieged=0,lost=0,quiet=0;
  for(const player of ['gate','passive'])for(const seed of [1,2]){
    const g=V.newGame(seed);
    while(!g.s.outcome&&g.s.day<120){
      PLAYERS[player](g.s,me);const was=g.home.days;V.endDay(g);
      const seat=C.settlement(g.s,SEAT),mine=seat.factionId===me;
      if(mine&&!seat.siege){assert.equal(g.home.days,was+1);quiet++;}else{assert.equal(g.home.days,was);mine?besieged++:lost++;}
      while(g.pending.length)V.decide(g);
    }
  }
  assert.ok(quiet>20&&besieged>5,[quiet,besieged,lost]+' days');
  const g=V.newGame(1);C.transferSettlement(g.s,SEAT,g.foe);V.endDay(g);assert.equal(g.home.days,0,'the capital is lost');
});

// ---- src/campaign-mode.js: the page of the game inside the campaign
const MODE=read('src/campaign-mode.js');
// Storage as the browser shows it: the keys are its own properties, the methods are not.
function storage(data){
  const s=Object.create({getItem(k){return Object.hasOwn(this,k)?this[k]:null;},setItem(k,v){this[k]=String(v);},removeItem(k){delete this[k];},key(i){return Object.keys(this)[i]??null;},get length(){return Object.keys(this).length;}});
  return Object.assign(s,data);
}
const SAVES={'conquer.settlement.0.0':'mine','conquer.pages.main.schema2.settlement.0.0':'other branch','conquer.seed.0.0':'7','conquer.dev':'1','conquer.ui.v2':'1','conquer.graphics':'high'};
function gamePage(search,{page,real=storage(SAVES),lock=false,globals={}}={}){
  const window={stop(){window.stopped=true;}},ready=[];window.parent=page===undefined?window:{ConquerCampaignPage:page};
  Object.defineProperty(window,'localStorage',{configurable:!lock,enumerable:true,get:()=>real});
  const context={window,location:{search},URLSearchParams,console,document:{addEventListener:(type,fn)=>ready.push(type)},...globals};
  const run=()=>vm.runInNewContext(MODE,context,{filename:'campaign-mode.js'});
  return {window,real,run,ready};
}
test('T12 campaign-mode: without the parameter the page is the game, untouched',()=>{
  for(const search of ['','?campaign=','?replay=x&dev=1']){
    const p=gamePage(search),before=Object.getOwnPropertyNames(p.window);p.run();
    assert.deepEqual(Object.getOwnPropertyNames(p.window),before);assert.equal(p.window.localStorage,p.real);assert.deepEqual(p.ready,[]);assert.deepEqual({...p.real},SAVES);
  }
});
test('T13 campaign-mode: no write reaches the storage of the browser',()=>{
  const save={},page={visit:{save},battle:null};
  const cases=[['?campaign=settlement',page],['?campaign=battle',{visit:null,battle:{}}],['?campaign=settlement',undefined],['?campaign=battle',undefined],['?campaign=x',undefined]];
  for(const [search,owner] of cases){
    const p=gamePage(search,{page:owner});p.run();const L=p.window.localStorage,visiting=owner===page;
    assert.notEqual(L,p.real);assert.equal(L.getItem('conquer.graphics'),'high','the settings of the player are read');
    assert.equal(L.getItem('conquer.dev'),null,'no DEV floor');assert.equal(L.getItem('conquer.ui.v2'),null,'the classic interface');
    for(const k of ['conquer.settlement.0.0','conquer.pages.main.schema2.settlement.0.0'])assert.equal(L.getItem(k),visiting?SAVES[k]:null,search+' '+k);
    L.setItem('conquer.settlement.0.0',{toString:()=>'new'});assert.equal(L.getItem('conquer.settlement.0.0'),'new');
    L.removeItem('conquer.seed.0.0');assert.equal(L.getItem('conquer.seed.0.0'),null);L.direct='x';L.setItem('conquer.new','1');delete L['conquer.graphics'];
    assert.equal(L.length,Object.keys(SAVES).length);assert.equal(L.key(0),Object.keys(SAVES)[0]);
    assert.deepEqual({...p.real},SAVES,'the storage of the browser changed: '+search);assert.ok(p.window.ConquerCampaignMode&&p.window.__CONQUER_CAMPAIGN__);
  }
  // a visit: every write is in the object the campaign page gave it, plain JSON, and the next visit starts from it
  assert.deepEqual(copy(save),{'conquer.dev':null,'conquer.ui.v2':null,'conquer.settlement.0.0':'new','conquer.seed.0.0':null,'conquer.new':'1'});
  const again=gamePage('?campaign=settlement',{page:{visit:{save:copy(save)}}});again.run();
  assert.deepEqual(['conquer.settlement.0.0','conquer.seed.0.0','conquer.new','conquer.graphics'].map(k=>again.window.localStorage.getItem(k)),['new',null,'1','high']);
});
test('T14 campaign-mode: a browser that does not let it protect the saves stops the page',()=>{
  const p=gamePage('?campaign=settlement',{lock:true});assert.throws(p.run,/cannot protect the saves/);
  assert.ok(p.window.stopped,'the scripts after it must not load');assert.equal(p.window.ConquerCampaignMode,undefined);assert.deepEqual({...p.real},SAVES);
});
test('T15 campaign-mode: the stores are whole units; taking is all or nothing',()=>{
  let free=7.9,reserved=0,synced=0;const economy={castle:{food:12.7,wood:'3',gold:1},castleGold:-4};
  const State={village:{founded:true}},globals={State,ConquerEconomy:{state:()=>economy,syncBuilderResources(){synced++;}},
    ConquerSoldiers:{free:()=>free,reserveExpedition(n){if(n>free)return false;free-=n;reserved+=n;return true;}}};
  const p=gamePage('?campaign=settlement',{page:{visit:{save:{}}},globals});p.run();const {read,take}=p.window.ConquerCampaignMode.stores;
  assert.deepEqual({...read()},{food:12,wood:3,gold:0,men:7});economy.castle.wood=NaN;assert.equal(read().wood,0);economy.castle.wood=3;economy.castleGold=50;
  assert.equal(take({food:12,wood:-40,gold:20,men:8}),false,'more soldiers than free');assert.deepEqual([economy.castle.food,economy.castle.wood,economy.castleGold,reserved,synced],[12.7,3,50,0,0]);
  assert.equal(take({food:12,wood:-40,gold:20,men:7}),true);assert.deepEqual([+economy.castle.food.toFixed(6),economy.castle.wood,economy.castleGold,reserved,synced],[.7,43,30,7,1]);
  State.village.founded=false;assert.deepEqual({...read()},{food:0,wood:0,gold:0,men:0},'not founded: nothing');
});

// ---- the sources
const bare=src=>src.replace(/^\s*\/\/.*$/gm,'').replace(/\s\/\/ .*$/gm,'');
test('T16 the view is pure and the campaign pages never name the persistent storage',()=>{
  const view=bare(read('march/campaign-view.js'));
  for(const re of [/\bdocument\b/,/localStorage|sessionStorage|indexedDB/,/Math\.random/,/\bDate\b/,/performance\./,/setTimeout/,/addEventListener/])assert.doesNotMatch(view,re);
  for(const file of ['march/campaign.html','march/campaign-ui.js','march/campaign-view.js'])assert.doesNotMatch(bare(read(file)),/localStorage|indexedDB|document\.cookie|supabase|fetch\(/i,file);
  const page=read('march/campaign.html'),scripts=[...page.matchAll(/<script src="\.\/([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(scripts,['campaign-engine.js','campaign-scenarios.js','campaign-opponent.js','campaign-campal.js','campaign-view.js','campaign-ui.js']);
  // the same view as a browser script
  const window={};for(const f of ['campaign-engine.js','campaign-scenarios.js','campaign-opponent.js','campaign-view.js'])vm.runInNewContext(read('march/'+f),{window});
  const g=window.ConquerCampaignView.newGame(5),n=V.newGame(5);for(let i=0;i<5;i++){window.ConquerCampaignView.endDay(g);V.endDay(n);}assert.equal(J(g),J(n));
});
test('T17 the game: protected before the first script that may touch the storage, no cloud, the referee on the clock of the combat',()=>{
  const html=read('index.html'),at=html.indexOf('<script src="./src/campaign-mode.js');assert.ok(at>0);
  const before=[...html.slice(0,at).matchAll(/<script(?:\s+src="\.\/([^"?]+)[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]?read(m[1]):m[2]);
  assert.ok(before.length>=3);for(const src of before)assert.doesNotMatch(src,/localStorage|indexedDB/);
  assert.match(html,/if \([^)]*&&!window\.__CONQUER_CAMPAIGN__&&[^)]*\) import\('https:\/\/esm\.sh\/@supabase/,'no cloud client in the campaign');
  assert.match(html,/<a href="\.\/march\/campaign\.html"[^>]*>Campagna<\/a>/);
  // campaign-mode.js itself did not arrive: nothing protects the saves, so the page stops before anything else
  const inline=[...html.slice(at).matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1],run=(search,mode)=>{
    const window={stop(){window.stopped=true;},__CONQUER_CAMPAIGN__:mode};vm.runInNewContext(inline.slice(0,inline.indexOf('(() =>')),{window,location:{search},URLSearchParams});return window;};
  for(const search of ['?campaign=settlement','?campaign=battle&x=1'])assert.throws(()=>run(search),/campaign-mode\.js is missing/);
  assert.match(inline,/!window\.__CONQUER_CAMPAIGN__\) \{ window\.stop\(\); throw /);
  assert.equal(run('?campaign=settlement','settlement').stopped,undefined);assert.equal(run('').stopped,undefined);assert.equal(run('?campaign=').stopped,undefined);
  const frame=read('src/settlement-app-simulation.js'),combat=frame.indexOf('window.ConquerCombat.tick(dt*State.clock.speed)'),referee=frame.indexOf('window.ConquerCampaignMode?.tick(Math.min(.25,dt*State.clock.speed));');
  assert.ok(combat>0&&referee>combat,'after the combat tick, on the same seconds');
  assert.match(read('src/settlement-combat.js'),/\n  function tick\(dt\)\{[^}]*?dt=Math\.min\(dt,\.25\);/,'the combat tick no longer takes at most .25 s: align the line of campaign-mode in settlement-app-simulation.js');
});
console.log(failed?failed+' FAILED':'CAMPAIGN view regression: PASS');process.exitCode=failed?1:0;
