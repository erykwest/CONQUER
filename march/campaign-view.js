'use strict';
// CONQUER campaign view, the part without a page (P2-f, issue #339): the daily protocol of the host, which orders are
// available, the exchange with the player's settlement and every Italian text of the campaign. No DOM, clock or storage:
// tested in Node (qa/campaign-view-regression.cjs). The page is march/campaign-ui.js. Contract: docs/campaign.md, «Vista e ponte».
// Loads after campaign-engine.js, campaign-scenarios.js and campaign-opponent.js.
//   game g = {s, foe, pending, diary, names, seq, stats, home, left?}: plain JSON. s is the engine state, the rest is the view's:
//     pending  inputs of the field battles to decide        left  true = given up
//     home     {id, days, save}: the capital that is the player's settlement, the days it may still live, what it saved
//   order(g, cmd)        one order of the player      endDay(g) / advance(g, n)  the opponent plays, then a day passes
//   decide(g, outcome)   the outcome of the first pending battle (undefined = automatic)
//   closed(g)            why nobody may enter the settlement now, or null
//   leave(g, goods, visit)  the end of a visit: goods change hands, the settlement's save and days are kept; all or nothing
(function(root){
  const node=typeof module!=='undefined'&&module.exports;
  const C=node?require('./campaign-engine.js'):root.ConquerCampaign,O=node?require('./campaign-opponent.js'):root.ConquerCampaignOpponent;
  const Sc=node?require('./campaign-scenarios.js'):root.ConquerCampaignScenarios;
  const copy=v=>JSON.parse(JSON.stringify(v));

  // ------------------------------------------------------------------ texts
  const ROLES={levySpear:['Leve','leve'],levyArcher:['Arcieri di leva','arcieri di leva'],infantry:['Fanti','fanti'],archer:['Arcieri','arcieri'],
    manAtArms:["Uomini d'arme","uomini d'arme"],knight:['Cavalieri','cavalieri']};
  const TERRAIN={plains:'pianura',forest:'bosco',hills:'colline',marsh:'palude',mountains:'montagne'};
  const STOCK={population:'uomini',food:'cibo',wood:'legno',gold:'oro',equipment:'equipaggiamento',horses:'cavalli'},ONE={population:'uomo',horses:'cavallo'};
  const amount=(n,k)=>n+' '+(n===1&&ONE[k]||STOCK[k]);
  const REASON={
    'game-over':'La campagna è finita.','unknown-command':'Ordine sconosciuto.','unknown-settlement':'Insediamento sconosciuto.',
    'unknown-army':'Questo esercito non esiste più.','unknown-region':'Regione sconosciuta.','unknown-faction':'Casata sconosciuta.',
    'not-owner':'Non è ai tuoi ordini.','invalid-role':'Truppa sconosciuta.',
    'insufficient-population':'Mancano uomini da arruolare.','insufficient-food':'Manca il cibo.','insufficient-wood':'Manca il legno.',
    'insufficient-gold':"Manca l'oro.",'insufficient-equipment':"Manca l'equipaggiamento.",'insufficient-horses':'Mancano i cavalli.',
    exhausted:"L'esercito è esausto: deve mangiare e riposare prima di marciare.",'same-region':"L'esercito è già qui.",'no-path':'Nessuna strada porta fin lì.',
    'no-order':"L'esercito non ha ordini da annullare.",'no-own-settlement':'Qui non c’è un tuo granaio.','nothing-to-load':'Provviste già piene, o granaio vuoto.',
    'invalid-days':'Numero di giorni non valido.','same-owner':'È già di questa casata.','invalid-hooks':'Errore interno.','no-battle':'Non c’è più nessuna battaglia da decidere qui.',
    'stale-battle':'Le forze sono cambiate: la battaglia va riproposta.','invalid-outcome':'Esito di battaglia non valido.',
    besieged:"L'insediamento è assediato: granaio e porte chiusi.",'no-target':'Qui non c’è un insediamento nemico.',contested:'C’è un esercito nemico nella regione: prima la battaglia.',
    'already-besieging':"L'esercito assedia già questo insediamento.",'not-besieging':"L'esercito non sta assediando.",'siege-not-ready':'Le scale non sono ancora pronte.',
    'assault-pending':"L'assalto è già ordinato: si combatte domani.",'already-fallen':"L'insediamento è già caduto.",'not-fallen':"L'insediamento resiste ancora.",
    'invalid-mode':'Scelta non valida.','insufficient-men':'Per occupare servono più di '+C.CONFIG.siege.occupyGarrisonMen+' uomini: tanti restano di guarnigione.',
    pending:'Prima decidi la battaglia in sospeso.','under-way':'È già in marcia per questa regione.',
    lost:'La capitale non è più tua: finché non la riprendi non puoi entrarci.','invalid-goods':'Quantità non valide.','stock-full':'I magazzini della capitale sono pieni.',
    'not-saved':'La visita è annullata: l’insediamento non si è caricato o non si è potuto conservare. Non è cambiato nulla.'   // the codes of the view
  };
  const reasonText=code=>REASON[code]||'Ordine non disponibile ('+code+').';
  const count=(n,one,many)=>n+' '+(n===1?one:many);
  const days=n=>count(n,'giorno','giorni'),menText=n=>count(n,'uomo','uomini');
  const by=(l,id)=>l.find(x=>x.id===id)||null;
  const place=(s,id)=>(by(s.settlements,id)||{name:'?'}).name,land=(s,id)=>(by(s.regions,id)||{name:'?'}).name,house=(s,id)=>(by(s.factions,id)||{name:'?'}).name;
  // The engine gives every new army of a town the same name: «Esercito di Roccalta», «Esercito di Roccalta II».
  const ROMAN=['','',' II',' III',' IV',' V',' VI',' VII',' VIII',' IX',' X'];
  function armyName(s,a){const same=s.armies.filter(x=>x.name===a.name&&x.factionId===a.factionId),i=same.indexOf(a)+1;return a.name+(ROMAN[i]===undefined?' '+i:ROMAN[i]);}
  const composition=regs=>Object.keys(ROLES).map(r=>[regs.reduce((n,g)=>n+(g.role===r?g.men:0),0),ROLES[r][1]]).filter(x=>x[0]).map(x=>x.join(' ')).join(' · ');
  const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' e '+a[a.length-1];

  // Event -> {text, tone: 'good'|'bad'|'', stop, many} or null (not shown); many(n) = the same line for n armies of ours on one day.
  // names = the armies met so far (a destroyed one is no longer in the state). Of the enemy only what the map shows anyway:
  // battles, sieges, conquests. Towns and armies are masculine and feminine: no participle agrees with a name.
  const ad=name=>(/^a/i.test(name)?'ad ':'a ')+name;
  function describe(s,e,names={}){
    const me=s.playerFactionId,us=e.factionId===me,army=id=>names[id]||'Un esercito',say=(text,tone='',stop=true,many=null)=>({text,tone,stop,many});
    const st=e.settlementId?place(s,e.settlementId):'',at=e.regionId?ad(land(s,e.regionId)):'',mine=e.ownerFactionId===me,ours=(by(s.armies,e.armyId)||{}).factionId===me;
    switch(e.type){
      case 'campaign-started':return say('La campagna comincia: '+house(s,me)+' contro '+list(s.factions.filter(f=>f.id!==me).map(f=>f.name))+'.','',false);
      case 'regiment-recruited':return us?say(st+' arruola '+e.men+' '+ROLES[e.role][1]+'.','',false):null;
      case 'march-ordered':{const to=' verso '+land(s,e.path[e.path.length-1])+': '+days(e.eta)+' di marcia.';return ours?say(army(e.armyId)+' parte'+to,'',false,n=>n+' eserciti partono'+to):null;}
      case 'army-halted':return us?say(army(e.armyId)+' si ferma '+at+'.','',false):null;
      case 'army-resupplied':return ours?say(army(e.armyId)+' carica '+e.loaded+' viveri '+ad(st)+'.','',false):null;
      case 'movement-arrived':return us?say(army(e.armyId)+' arriva '+at+'.','',true,n=>n+' eserciti arrivano '+at+'.'):null;
      case 'region-invaded':return mine?say('Allarme: '+army(e.armyId)+' entra '+at+', terra di '+st+'.','bad')
        :e.invaderFactionId===me?say('Entri '+at+', davanti '+ad(st)+'.','',false):null;
      case 'encounter':return null;             // battle-resolved, or the battle dialog, says it better
      case 'army-retreated':return null;        // so does battle-resolved
      case 'settlement-transferred':return null;// fief-annexed says it
      case 'army-starving':return us?say(army(e.armyId)+' ha finito i viveri '+at+': da oggi perde uomini e morale.','bad',true,n=>n+' eserciti hanno finito i viveri '+at+': da oggi perdono uomini e morale.'):null;
      case 'army-exhausted':return ours?say(army(e.armyId)+' non ha più forze: non marcia finché non mangia.','bad'):null;
      case 'army-destroyed':return say(army(e.armyId)+({hunger:' muore di fame ',battle:" cade fino all'ultimo uomo ",'no-retreat':' si disperde, senza un posto dove ripiegare, '})[e.cause]+at+'.',us?'bad':'good');
      case 'battle-resolved':{
        const side=e.attackerFactionId===me?'attacker':'defender',foe=side==='attacker'?'defender':'attacker',to=e.retreatTo?ad(land(s,e.retreatTo)):'';
        const losses='perdi '+menText(e[side+'Losses'])+' su '+e[side+'Men']+', il nemico '+e[foe+'Losses']+' su '+e[foe+'Men']+'.';
        return e.winner===null?say(at[0].toUpperCase()+at.slice(1)+' cala la notte senza un vincitore: '+losses+' Domani si combatte ancora.')
          :e.winner===side?say('Vittoria '+at+': '+losses+(to?' Il nemico ripiega '+to+'.':''),'good'):say('Sconfitta '+at+': '+losses+(to?' Ripieghi '+to+'.':''),'bad');
      }
      case 'siege-started':return us?say(army(e.armyId)+(e.joined?" si unisce all'assedio di ":' assedia ')+st+'.','',false,n=>n+' eserciti assediano '+st+'.'):e.joined?null:say(st+' è sotto assedio.','bad');
      case 'settlement-surrendered':return us?say(st+' si arrende'+(e.cause==='hunger'?' per fame':', senza guarnigione')+': scegli se occupare o saccheggiare.','good')
        :say(st+' si arrende al nemico'+(e.cause==='hunger'?' per fame':'')+'. Finché non la occupa puoi ancora soccorrerla.','bad');
      case 'assault-resolved':{
        const losses=us?'perdi '+menText(e.attackerLosses)+' su '+e.attackerMen+', la guarnigione '+e.garrisonLosses+' su '+e.garrisonMen
          :'la guarnigione perde '+menText(e.garrisonLosses)+' su '+e.garrisonMen+', il nemico '+e.attackerLosses+' su '+e.attackerMen;
        if(us)return e.result==='stormed'?say(st+" cede all'assalto: "+losses+'. Scegli se occupare o saccheggiare.','good'):say('Assalto respinto '+ad(st)+': '+losses+'.','bad');
        return e.result==='stormed'?say(st+" cede all'assalto nemico: "+losses+'.','bad'):say(st+" respinge l'assalto: "+losses+'.','good');
      }
      case 'operation-withdrawn':{
        const why={withdraw:'',relief:us?': un soccorso ha vinto':'',starvation:': gli assedianti sono morti di fame',assault:": gli assalitori sono caduti"}[e.cause];
        return say("L'assedio di "+st+' è tolto'+why+'.',us?'':'good',!us||e.cause!=='withdraw');
      }
      case 'fief-annexed':return e.to===me?say(st+' passa sotto le tue insegne: '+menText(e.garrisonMen)+' restano di guarnigione.','good',false):say('Il nemico occupa '+st+'.','bad');
      case 'raid-resolved':{
        const loot=Object.keys(e.loot).filter(k=>e.loot[k]).map(k=>amount(e.loot[k],k)),took=loot.length?': '+list(loot):': non c’era più nulla';
        return us?say('Saccheggi '+st+took+(e.toSettlementId?', portati '+ad(place(s,e.toSettlementId)):'')+'. Le mura restano al nemico.','good',false):say('Il nemico saccheggia '+st+took+'.','bad');
      }
      case 'campaign-ended':return say(e.winnerFactionId===me?'Vittoria: ogni insediamento è tuo.':'Sconfitta: hai perso ogni insediamento.',e.winnerFactionId===me?'good':'bad');
      default:return say(e.type,'',false);
    }
  }

  // ------------------------------------------------------------------ the game
  const NO_STATS={recruited:0,battlesWon:0,battlesLost:0,lost:0,killed:0,taken:0,ceded:0};
  function newGame(seed,scenario='valle-del-guado'){
    const s=C.newCampaign(Sc.get(scenario),{seed});if(!s)return null;
    const g={s,foe:s.factions.find(f=>f.id!==s.playerFactionId).id,pending:[],diary:[],names:{},seq:0,home:{id:s.settlements.find(x=>x.capital&&x.factionId===s.playerFactionId).id,days:0,save:{}},stats:{...NO_STATS}};
    record(g);
    return g;
  }
  function meet(g){for(const a of g.s.armies)g.names[a.id]=armyName(g.s,a);}
  // New events of the engine -> diary, statistics. Returns the new lines [{text, tone, stop}], oldest first; three armies that do
  // the same thing at once make one line.
  function record(g){
    const s=g.s,me=s.playerFactionId,t=g.stats,lines=[],met=new Map();meet(g);
    for(const e of s.events){
      if(e.seq<=g.seq)continue;
      g.seq=e.seq;
      const d=describe(s,e,g.names),key=d&&d.many&&[e.day,e.type,e.regionId,e.settlementId,e.path].join('|'),same=met.get(key);
      if(same)same.text=d.many(++same.n);
      else if(d){const x={day:e.day,type:e.type,text:d.text,tone:d.tone,stop:d.stop,n:1};lines.push(x);if(key)met.set(key,x);}
      if(e.type==='regiment-recruited'&&e.factionId===me)t.recruited+=e.men;
      if(e.type==='battle-resolved'){
        const us=e.attackerFactionId===me?'attacker':'defender',them=us==='attacker'?'defender':'attacker';
        if(e.winner===us)t.battlesWon++;else if(e.winner)t.battlesLost++;
        t.lost+=e[us+'Losses'];t.killed+=e[them+'Losses'];
      }
      if(e.type==='assault-resolved'){const us=e.factionId===me;t.lost+=us?e.attackerLosses:e.garrisonLosses;t.killed+=us?e.garrisonLosses:e.attackerLosses;}
      if(e.type==='settlement-transferred')e.to===me?t.taken++:t.ceded++;
    }
    for(const {day,type,text,tone} of lines)g.diary.unshift({day,type,text,tone});
    return lines;
  }
  // null = the order would be accepted, else its reason: the engine itself decides, on a copy.
  function refusal(g,cmd){
    if(g.pending.length)return 'pending';
    const r=C.command(copy({...g.s,events:[]}),{...cmd,factionId:g.s.playerFactionId});
    return r.ok?null:r.reason;
  }
  // The same order for some armies (or one recruitment). ok = at least one obeys; lines = what the diary says.
  function order(g,...cmds){
    if(g.pending.length)return {ok:false,reason:'pending'};
    const r=cmds.map(cmd=>C.command(g.s,{...cmd,factionId:g.s.playerFactionId})),lines=record(g);
    return {...(r.find(x=>x.ok)||r[0]||{ok:false,reason:'unknown-army'}),lines};
  }
  // A march: each army loads its provisions first, when it stands on an open granary of ours. Recruits bring none: without this
  // the first march of a beginner starves.
  function marchAll(g,ids,to){
    if(g.pending.length)return {ok:false,reason:'pending'};
    for(const armyId of ids)C.command(g.s,{type:'resupply',armyId,factionId:g.s.playerFactionId});
    return order(g,...ids.map(armyId=>({type:'march',armyId,to})));
  }
  // That march before it is ordered: {reason} or {eta, food (days of provisions when it leaves), hungry}, with its text.
  function plan(g,ids,to){
    if(g.pending.length)return {reason:'pending',text:reasonText('pending')};
    if(ids.every(id=>{const o=C.army(g.s,id).order;return o&&o.type==='march'&&o.path[o.path.length-1]===to;}))return {reason:'under-way',text:reasonText('under-way')};
    const x={...g,s:copy({...g.s,events:[]}),diary:[],names:{},stats:{...g.stats},seq:Infinity},r=marchAll(x,ids,to);
    if(!r.ok)return {reason:r.reason,text:reasonText(r.reason)};
    const armies=ids.map(id=>C.army(x.s,id)),eta=Math.max(...armies.map(a=>C.eta(x.s,a.id))),food=Math.min(...armies.map(a=>Math.floor(a.provisions/Math.max(1,C.dailyFood(x.s,a)))));
    return {eta,food,hungry:food<eta,text:days(eta)+' di marcia via '+list(r.path.map(id=>land(g.s,id)))+'. Provviste alla partenza: '+days(food)+(food<eta?', non bastano.':'.')};
  }
  // The day is over: the opponent plays, once, then a day passes. A field battle of the player waits for decide(); assaults, and
  // nothing else, are left to the automatic resolver.
  function endDay(g){
    const s=g.s;
    if(s.outcome)return {ok:false,reason:'game-over'};
    if(g.pending.length)return {ok:false,reason:'pending'};
    for(const o of O.opponentTurn(s,g.foe))C.command(s,o);
    meet(g);
    const waiting=[],before=notices(s);
    if(!s.outcome)C.advance(s,1,{resolveBattle:input=>{
      if(input.settlementId!==undefined)return undefined;
      waiting.push(input);return null;
    }});
    g.pending=waiting;
    const seat=C.settlement(s,g.home.id);
    if(seat.factionId===s.playerFactionId&&!seat.siege)g.home.days++;   // a day the settlement may live: none under siege or while lost
    const stops=record(g).filter(x=>x.stop),old=new Set(before.map(n=>n.key));
    for(const input of waiting)stops.unshift({text:'Battaglia '+ad(land(s,input.regionId))+'.',tone:'bad'});
    for(const n of notices(s))if(!old.has(n.key))stops.push(n);
    return {ok:true,stops};
  }
  // «Avanza fino al prossimo evento»
  function advance(g,max){
    let n=0,stops=[];
    while(n<max&&!stops.length){const r=endDay(g);if(!r.ok)return n?{ok:true,days:n,stops}:r;n++;stops=r.stops;}
    return {ok:true,days:n,stops};
  }
  // What the engine does not announce but the player must hear: an assault that may be ordered, provisions about to end.
  function notices(s){
    const me=s.playerFactionId,out=[];
    if(s.outcome)return out;
    for(const st of s.settlements)if(st.siege&&st.siege.factionId===me&&st.siege.stage==='blockade'&&s.day>=st.siege.startedDay+C.CONFIG.siege.assaultPrepDays)
      out.push({key:'ready '+st.id+' '+st.siege.startedDay,text:'Scale pronte davanti a '+st.name+": puoi ordinare l'assalto.",tone:'good'});
    for(const a of s.armies)if(a.factionId===me&&foodDays(s,a)<=2)out.push({key:'food '+a.id,text:armyName(s,a)+' ha viveri per '+days(foodDays(s,a))+'.',tone:'bad'});
    return out;
  }
  function decide(g,outcome){
    const input=g.pending[0];
    if(g.left)return {ok:false,reason:'game-over'};
    if(!input)return {ok:false,reason:'no-battle'};
    const r=C.applyBattle(g.s,{input,outcome:outcome||C.resolveBattle(input)});
    if(r.ok||r.reason==='no-battle'||r.reason==='stale-battle')g.pending.shift();
    return r.ok?{ok:true,stops:record(g).filter(x=>x.stop)}:r;
  }
  // ------------------------------------------------------------------ the bridge with the player's settlement
  // The settlement is the capital his house starts with.
  function closed(g){
    const seat=C.settlement(g.s,g.home.id);
    return g.s.outcome||g.left?'game-over':g.pending.length?'pending':seat.factionId!==g.s.playerFactionId?'lost':seat.siege?'besieged':null;
  }
  // goods = {food, wood, gold, men}, whole units: + from the settlement to the capital, - the other way; men only leave the
  // settlement. visit = {save, lived}: what the settlement saved and the days it lived.
  function leave(g,goods,visit){
    const why=closed(g),stock=C.settlement(g.s,g.home.id).stock,no=reason=>({ok:false,reason});
    if(why)return no(why);
    const KEYS={food:'food',wood:'wood',gold:'gold',men:'population'};
    if(!goods||typeof goods!=='object'||Object.keys(goods).length!==4||!Object.keys(KEYS).every(k=>Number.isSafeInteger(goods[k])&&Math.abs(goods[k])<=C.MAX_STOCK)||goods.men<0
      ||!visit||!visit.save||!Number.isFinite(visit.lived)||visit.lived<0)return no('invalid-goods');
    for(const k in KEYS){const n=stock[KEYS[k]]+goods[k];if(n<0)return no('insufficient-'+KEYS[k]);if(n>C.MAX_STOCK)return no('stock-full');}
    for(const k in KEYS)stock[KEYS[k]]+=goods[k];
    g.home={id:g.home.id,days:Math.max(0,g.home.days-visit.lived),save:visit.save};
    const say=sign=>list(Object.keys(KEYS).filter(k=>goods[k]*sign>0).map(k=>amount(goods[k]*sign,KEYS[k]))),name=place(g.s,g.home.id),lines=[];
    if(say(1))lines.push({text:"Dall'insediamento "+ad(name)+': '+say(1)+'.',tone:'good'});
    if(say(-1))lines.push({text:'Da '+name+" all'insediamento: "+say(-1)+'.',tone:''});
    for(const x of lines)g.diary.unshift({day:g.s.day,type:'exchange',...x});
    return {ok:true,lines};
  }
  // The JSON of a game, that a page keeps for its tab. null = not a game: the caller starts a new one.
  function restore(raw){
    try{
      const g=JSON.parse(raw),s=C.restore(g.s),text=x=>typeof x==='string',all=(o,ok)=>!!o&&typeof o==='object'&&Object.values(o).every(ok);
      return s&&by(s.factions,g.foe)&&Array.isArray(g.pending)&&g.pending.every(x=>!C.validateBattleInput(x).length)&&Array.isArray(g.diary)&&g.diary.every(d=>Number.isFinite(d.day)&&text(d.text))
        &&all(g.names,text)&&Object.keys(NO_STATS).every(k=>Number.isFinite(g.stats[k]))&&Number.isFinite(g.seq)
        &&C.settlement(s,g.home.id)&&Number.isFinite(g.home.days)&&g.home.days>=0&&all(g.home.save,x=>x===null||text(x))?{...g,s}:null;
    }catch(_){return null;}
  }

  // ------------------------------------------------------------------ what the player sees
  // Days of food: the open granary of the region, if ours, then the provisions.
  function foodDays(s,a){
    const st=C.settlementIn(s,a.regionId),eat=Math.max(1,C.dailyFood(s,a));
    const home=st&&st.factionId===a.factionId&&!st.siege&&!(a.order&&a.order.type==='march');
    return Math.floor((a.provisions+(home?st.stock.food:0))/eat);
  }
  // % of battles won by a side with the automatic resolver, on local seeds: never the seed of the real battle.
  function odds(input,side){
    let n=0;const N=200;
    for(let k=1;k<=N;k++)if(C.resolveBattle({...input,seed:Math.imul(k,0x9E3779B1)>>>0}).winner===side)n++;
    return Math.round(100*n/N);
  }
  const oddsText=p=>p>=100?'vittoria sicura':p<=0?'sconfitta sicura':'vinci circa '+p+' volte su 100';
  // The fight of these armies of ours if they stood in the region today: {field, walls} in %, null = nobody to fight there, or
  // no game any more (the engine refuses every order: the siege below could not be laid).
  function forecast(s,armies,regionId){
    if(s.outcome)return null;
    const x=copy({...s,events:[]}),me=s.playerFactionId,ids=new Set(armies.map(a=>a.id)),st=C.settlementIn(x,regionId);
    x.armies=x.armies.filter(a=>ids.has(a.id)||(a.factionId!==me&&a.regionId===regionId));
    for(const a of x.armies)if(ids.has(a.id)){a.regionId=regionId;a.order=null;}
    const battle=C.battleInput(x,regionId),field=battle?odds(battle,battle.attacker.factionId===me?'attacker':'defender'):null;
    if(!st||st.factionId===me||(st.siege&&st.siege.stage!=='blockade'))return battle?{field,walls:null}:null;
    const morale=st.siege&&st.siege.garrisonMorale;
    x.armies=x.armies.filter(a=>ids.has(a.id));st.siege=null;
    for(const a of x.armies)C.command(x,{type:'besiege',armyId:a.id});
    if(morale)st.siege.garrisonMorale=morale;
    const walls=C.assaultInput(x,st.id);
    return {field,walls:walls?odds(walls,'attacker'):100};
  }
  // Day of the surrender by hunger, while the garrison does not change.
  const surrenderDay=(s,st)=>s.day+Math.floor(st.stock.food/Math.max(1,C.siegeFood(s,st.id)))+C.effectiveConfig(s).surrenderHungerDays-st.siege.hungryDays;
  function orderText(s,a){
    const o=a.order,mine=a.factionId===s.playerFactionId;
    if(!o)return 'In sosta '+ad(land(s,a.regionId));
    if(o.type==='siege')return 'Assedia '+place(s,o.settlementId);
    // no fog of war, but of an enemy march only the next region is seen, as the opponent sees ours
    return mine?'In marcia per '+land(s,o.path[o.path.length-1])+': '+days(C.eta(s,a.id)):'In marcia verso '+land(s,o.path[0]);
  }
  function status(s,st){
    const foes=s.armies.some(a=>a.regionId===st.regionId&&a.factionId!==st.factionId),own=s.armies.some(a=>a.regionId===st.regionId&&a.factionId===st.factionId);
    if(foes&&own)return 'Contesa';
    if(st.siege)return st.siege.stage==='blockade'?'Sotto assedio':'Caduta';
    return foes?'Invasa':'';
  }
  const api=Object.freeze({ROLES,TERRAIN,STOCK,REASON,amount,reasonText,describe,newGame,restore,refusal,order,marchAll,plan,endDay,advance,decide,notices,closed,leave,
    foodDays,odds,oddsText,forecast,surrenderDay,orderText,status,armyName,composition,days,menText,ad,place,land,house});
  root.ConquerCampaignView=api;
  if(node)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
