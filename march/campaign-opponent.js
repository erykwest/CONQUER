'use strict';
// CONQUER campaign: minimal scripted opponent (P2-d, issue #337, PRD #333 US 32-33). NOT the lord AI of WORLD-07, which
// replaces this file behind the same function: opponentTurn(s, factionId) -> [{type, ..., factionId}], the orders of one
// day, to be given in this order to ConquerCampaign.command(s, order) before advance(s, 1).
// Pure: it plans on a private copy with the engine's own commands and returns only the orders the copy accepted, so a
// deep-frozen state is welcome and nothing is refused later. It reads neither s.rng nor s.events, keeps no memory
// (Math.random, clock, module state) and does not depend on the order of s.armies. Two factions, full information (no fog
// of war), except that an enemy march ordered today (progress 0) is not known yet. Loads after campaign-engine.js.
(function(root){
  const C=typeof module!=='undefined'&&module.exports?require('./campaign-engine.js'):root.ConquerCampaign;
  // Behaviour of this opponent, not rules of the game (those stay in the engine's CONFIG, read from there).
  // PROPOSTA TECNICA #337 da confermare: measured on the Valle del Guado only (docs/campaign.md).
  const TUNING=Object.freeze({
    roles:Object.freeze(['manAtArms','knight','infantry','archer','levySpear','levyArcher']), // recruiting preference
    calmRecruits:1,      // regiments a day per settlement while nobody threatens; no limit under threat
    musterRegiments:20,  // a column with this many regiments no longer waits for recruits
    attackOdds:70,       // % of simulated fights to win before starting an attack or an assault
    keepOdds:50,         // % to carry on with a march already started, and for an assault that cannot wait
    defendOdds:60,       // % to send a relief, or to recruit in front of the enemy
    standOdds:35,        // under this % an army leaves the settlement it cannot hold
    desperateOdds:15,    // % accepted when the food is about to end, or when the enemy cannot fight back
    larderDays:25,       // days of food (open granaries + provisions) under which it is desperate
    cowedPct:20,cowedDays:40, // enemy field armies at or under this % of ours: a siege may outlast the provisions this long
    moveGranaryDays:3,newGranaryDays:10, // leave a granary with fewer days than the first for one with at least the second
    fights:32,sureFights:8,seedStep:1000003 // odds estimate: local seeds seedStep*1..fights, early stop when unanimous
  });

  function opponentTurn(s,factionId){
    if(!s||s.outcome||!s.factions.some(f=>f.id===factionId))return [];
    const T=TUNING,K=C.CONFIG,PREP=K.siege.assaultPrepDays+1,GARRISON=K.siege.occupyGarrisonMen;
    const byId=(p,q)=>p.id<q.id?-1:p.id>q.id?1:0;
    const w=JSON.parse(JSON.stringify(Object.assign({},s,{events:[],armies:s.armies.slice().sort(byId)})));
    const cfg=C.effectiveConfig(w),orders=[],busy=new Set(),loaded=new Set(),memo=new Map();
    const give=(type,args)=>{
      const cmd=Object.assign({type},args,{factionId}),ok=C.command(w,cmd).ok;
      if(ok)orders.push(cmd);
      return ok;
    };

    // ---- lookups (canonical order: armies by id, regions by index)
    const sum=(l,f)=>l.reduce((n,x)=>n+f(x),0);
    const mine=()=>w.armies.filter(a=>a.factionId===factionId).sort(byId),foes=()=>w.armies.filter(a=>a.factionId!==factionId).sort(byId);
    const own=()=>w.settlements.filter(x=>x.factionId===factionId),enemy=()=>w.settlements.filter(x=>x.factionId!==factionId);
    const at=(l,r)=>l.filter(a=>a.regionId===r),index=r=>w.regions.findIndex(x=>x.id===r),place=r=>C.settlementIn(w,r);
    const isMine=r=>{const st=place(r);return !!st&&st.factionId===factionId;};
    const dest=a=>a.order&&a.order.type==='march'?a.order.path[a.order.path.length-1]:null;
    const sieging=a=>!!a.order&&a.order.type==='siege',spent=a=>a.morale<cfg.minMoraleToMarch; // spent: it cannot march
    const onRoad=(a,r)=>dest(a)!==null&&a.order.progress>0&&a.order.path[0]===r;
    const facing=r=>foes().filter(a=>a.regionId===r||onRoad(a,r)),threat=st=>facing(st.regionId); // there, or already on the last leg
    const standing=r=>at(mine(),r).filter(a=>!dest(a));
    const daily=l=>sum(l,a=>C.dailyFood(w,a)),carried=l=>sum(l,a=>a.provisions),days=(food,eat)=>Math.floor(food/Math.max(1,eat));
    const clear=p=>!!p&&!p.path.some(r=>at(foes(),r).length); // no enemy army on the path

    // ---- strength (only to rank) and odds (to decide): the engine's own resolver on local seeds
    const worth=regs=>sum(regs,r=>r.men*K.battle.power[r.role]),power=l=>sum(l,a=>Math.floor(worth(a.regiments)*(100+a.morale)/200));
    const walls=st=>K.siege.fortificationPct[st.capital?'capital':'town'];
    const troops=regs=>regs.map(r=>({id:r.id,role:r.role,combatKind:K.roles[r.role].combatKind,men:r.men}));
    const side=(f,l)=>({factionId:f,armies:l.map(a=>({armyId:a.id,morale:a.morale,regiments:troops(a.regiments)}))});
    function fight(input,us){ // {odds: % of fights won, won: the first outcome we won}
      const key=us+JSON.stringify(input);
      if(memo.has(key))return memo.get(key);
      let n=0,i=0,won=null;
      while(i<T.fights&&!(i===T.sureFights&&(n===0||n===i))){
        const o=C.resolveBattle(Object.assign({seed:++i*T.seedStep},input));
        if(o.winner===us){n++;won=won||o;}
      }
      const res={odds:Math.floor(100*n/i),won};
      memo.set(key,res);
      return res;
    }
    function field(r,us,them){ // the battle in region r; after = our armies once it is won
      if(!them.length||!us.length)return {odds:us.length?100:0,after:us};
      const home=isMine(r),me=side(factionId,us),he=side(them[0].factionId,them);
      const input={terrain:C.region(w,r).terrain,attacker:home?he:me,defender:home?me:he};
      if(!place(r))input.neutral=true;
      const {odds,won}=fight(input,home?'defender':'attacker');
      return {odds,after:!won?us:us.map(a=>Object.assign({},a,{morale:won.finalMorale[a.id],
        regiments:a.regiments.map(g=>Object.assign({},g,{men:g.men-won.lossesByRegiment[g.id]})).filter(g=>g.men>0)})).filter(a=>a.regiments.length)};
    }
    function storm(st,us){ // % of assaults on the garrison of st won by us
      if(!st.garrison.length||!us.length)return us.length?100:0;
      return fight({terrain:C.region(w,st.regionId).terrain,settlementId:st.id,fortificationPct:walls(st),attacker:side(us[0].factionId,us),
        defender:side(st.factionId,[{id:st.id,morale:st.siege?st.siege.garrisonMorale:cfg.startMorale,regiments:st.garrison}])},'attacker').odds;
    }
    const canOccupy=l=>l.some(a=>C.armyMen(a)>GARRISON);
    const hunger=st=>days(st.stock.food,C.siegeFood(w,st.id))+cfg.surrenderHungerDays-(st.siege?st.siege.hungryDays:0); // days to a surrender
    const holds=(st,them)=>Math.min(hunger(st),storm(st,them)<50?Infinity:st.siege?Math.max(1,st.siege.startedDay+PREP-w.day):PREP); // days our settlement holds

    // ---- columns: armies that stand, or march, together; the spent ones apart, since they cannot follow
    function columns(list){
      const m=new Map();
      for(const a of list){
        const to=dest(a),key=a.regionId+(spent(a)?'~':'')+(to?'>'+a.order.path[0]+a.order.progress+to:'');
        if(!m.has(key))m.set(key,{key,regionId:a.regionId,to,spent:spent(a),armies:[]});
        m.get(key).armies.push(a);
      }
      const l=[...m.values()];
      for(const c of l)c.power=power(c.armies);
      return l.sort((p,q)=>q.power-p.power||(p.key<q.key?-1:1));
    }
    const free=()=>columns(mine().filter(a=>!busy.has(a.id)));
    function eta(c,to){ // days to a region, with the progress made on the same first leg
      const p=C.pathfind(w,c.regionId,to);
      if(!p||(c.spent&&p.path.length))return Infinity;
      return Math.max(...c.armies.map(a=>Math.ceil((p.cost-(p.path.length&&dest(a)&&a.order.path[0]===p.path[0]?a.order.progress:0))/C.armySpeedPoints(w,a))));
    }
    const keep=l=>{for(const a of l)busy.add(a.id);};
    function send(l,to){ // march there with full provisions, or stop there
      keep(l);
      for(const a of l){
        if(a.regionId===to){if(dest(a))give('halt',{armyId:a.id});}
        else if(dest(a)!==to){if(!loaded.has(a.id))give('resupply',{armyId:a.id});give('march',{armyId:a.id,to});}
      }
    }
    // Nearest own settlement that is neither besieged nor threatened, on a path free of enemies.
    const refuge=(r,ok)=>own().filter(x=>x.regionId!==r&&!x.siege&&!threat(x).length&&(!ok||ok(x))).map(x=>({r:x.regionId,p:C.pathfind(w,r,x.regionId)}))
      .filter(o=>clear(o.p)).sort((p,q)=>p.p.cost-q.p.cost||index(p.r)-index(q.r)).map(o=>o.r)[0]||null;

    // 1. CONQUER what has fallen: the garrison comes from the army where those men are worth the least. Sack only if no
    //    army of ours can leave a garrison.
    const price=a=>{let n=GARRISON,v=0;for(const r of a.regiments){const m=Math.min(n,r.men);v+=m*K.battle.power[r.role];n-=m;}return C.armyMen(a)>GARRISON?v:Infinity;};
    for(const st of enemy()){
      if(!st.siege||st.siege.stage==='blockade'||at(foes(),st.regionId).length)continue;
      const best=C.besiegers(w,st.id).map(id=>C.army(w,id))
        .sort((p,q)=>(price(p)<price(q)?-1:price(p)>price(q)?1:0)||C.armyMen(q)-C.armyMen(p)||byId(p,q))[0];
      if(!give('conquer',{armyId:best.id,mode:'occupy'})&&!canOccupy(mine()))give('conquer',{armyId:best.id,mode:'sack'});
      if(w.outcome)return orders;
    }

    // 2. RECRUIT the best role that can be fed and leaves enough gold to arm the rest of the population as levies.
    const affords=(st,role)=>Object.entries(K.roles[role].cost).every(([k,n])=>st.stock[k]>=n);
    function choose(st){
      const levy=K.roles.levySpear.cost;
      return T.roles.find(role=>{
        const R=K.roles[role];
        return affords(st,role)&&st.stock.food>=Math.ceil(R.size*R.foodPerManHundredths*cfg.provisionDays/100)&&
          (role.startsWith('levy')||st.stock.gold-R.cost.gold>=Math.floor((st.stock.population-R.cost.population)/levy.population)*levy.gold);
      })||null;
    }
    const alarm=own().some(st=>threat(st).length);
    for(const st of own()){
      if(st.siege)continue;
      const here=at(foes(),st.regionId);
      if(here.length){ // they fight tomorrow: recruit only if all together they win
        const x=JSON.parse(JSON.stringify(w));
        for(let role;(role=choose(C.settlement(x,st.id)));)C.command(x,{type:'recruit',settlementId:st.id,role});
        if(field(st.regionId,at(x.armies.filter(a=>a.factionId===factionId),st.regionId),here).odds<T.defendOdds)continue;
      }
      // The engine gives recruits to the first idle army of the array: with several here, load them before, so that no
      // order depends on which one it is.
      const idle=at(mine(),st.regionId).filter(a=>!a.order);
      if(idle.length>1)for(const a of idle){give('resupply',{armyId:a.id});loaded.add(a.id);}
      for(let n=alarm?Infinity:T.calmRecruits,role;n>0&&(role=choose(st));n--)give('recruit',{settlementId:st.id,role});
    }

    // 3. MOOD: the odds required. Nothing is ever produced, so waiting with an empty larder only starves the army; and an
    //    enemy with no army and nobody left to arm cannot punish a failed assault.
    const eat=daily(mine());
    const desperate=eat>0&&days(sum(own().filter(st=>!st.siege),st=>st.stock.food)+carried(mine()),eat)<T.larderDays;
    const helpless=!foes().length&&enemy().every(st=>!T.roles.some(role=>affords(st,role)));
    const need=desperate||helpless?T.desperateOdds:T.attackOdds;
    const stormNeed=helpless?T.desperateOdds:desperate?T.keepOdds:T.attackOdds;
    const patience=(them,us)=>power(them)*100<=power(us)*T.cowedPct?T.cowedDays:0; // extra days of siege without provisions

    const starves=(st,us)=>hunger(st)<=Math.min(...us.map(a=>days(a.provisions,C.dailyFood(w,a))))+patience(foes(),mine()); // it gives up before our provisions end

    // 4. DEFEND: besieged first, then invaded, then the capital. The nearest column that wins and arrives in time goes.
    //    Marches and sieges in enemy land are called back only for a besieged settlement, never by a mere raid; a march at
    //    home also for a town where the enemy already stands.
    const threats=own().map(st=>({st,them:threat(st),here:at(foes(),st.regionId).length>0})).filter(x=>x.them.length)
      .sort((p,q)=>(q.st.siege?1:0)-(p.st.siege?1:0)||(q.here?1:0)-(p.here?1:0)||(q.st.capital?1:0)-(p.st.capital?1:0)||index(p.st.regionId)-index(q.st.regionId));
    // About to end its siege: by assault; or by hunger, once the granary is empty (the hungry days start again from zero if
    // we leave), if it can still reach r in time afterwards.
    function finishing(c,r,limit){
      const st=place(c.regionId);
      if(!st||st.factionId===factionId||!st.siege||c.to)return false;
      return st.siege.stage!=='blockade'||storm(st,c.armies)>=T.attackOdds||
        (hunger(st)<=cfg.surrenderHungerDays&&hunger(st)+eta(c,r)<=limit&&starves(st,c.armies));
    }
    // Column c in the battle for our region r. The armies that stand there count only if it arrives before they fight. To set
    // out it must beat the whole threat; once on the way, the enemies it will find there.
    const due=(a,r)=>a.regionId===r?1:Math.ceil((C.legCost(w,a.regionId,r)-a.order.progress)/C.armySpeedPoints(w,a));
    function relief(c,r,them){
      const d=eta(c,r),first=Math.min(...them.map(a=>due(a,r))),joint=d<=first;
      const us=c.armies.concat(joint?standing(r).filter(a=>!c.armies.includes(a)):[]),met=c.to===r?them.filter(a=>due(a,r)<=Math.max(d,first)):them;
      return {c,d,joint,odds:field(r,us,met).odds};
    }
    for(const {st,them,here} of threats){
      const r=st.regionId,limit=holds(st,them)+(here?0:1),inside=c=>c.regionId===r&&!c.to;
      const local=free().filter(inside).flatMap(c=>c.armies);
      const best=free().filter(c=>inside(c)||(!finishing(c,r,limit)&&(st.siege||c.to===r||(isMine(c.regionId)&&(!c.to||(here&&isMine(c.to)))))))
        .map(c=>relief(c,r,them)).filter(x=>x.odds>=(x.c.to===r?T.keepOdds:T.defendOdds)&&x.d<=limit)
        .sort((p,q)=>p.d-q.d||p.c.power-q.c.power||(p.c.key<q.c.key?-1:1))[0];
      if(best)send(best.c.armies,r);
      // Who stands there waits for a relief that fights at its side; alone and too weak, it does not throw itself away.
      const out=!(best&&best.joint)&&field(r,local,them).odds<T.standOdds?refuge(r):null;
      if(out)send(local,out);else keep(local);
    }

    // 5. The other columns, strongest first: carry on, BESIEGE, wait for recruits, ATTACK, gather, go home.
    function evaluate(c,st){ // {st, odds, prize, strength, d} of an attack of column c on the enemy settlement st, or null
      const r=st.regionId,p=C.pathfind(w,c.regionId,r);
      if(!p||p.path.slice(0,-1).some(y=>(place(y)&&!isMine(y))||at(foes(),y).length))return null; // only the first enemy settlement on the way
      const us=c.armies.concat(at(mine(),r).filter(a=>sieging(a)&&!c.armies.includes(a)));
      if(!canOccupy(us))return null;
      const them=facing(r),rest=foes().filter(a=>!them.includes(a)),f=field(r,us,them),d=eta(c,r),walled=storm(st,f.after);
      const granary=isMine(c.regionId)&&!place(c.regionId).siege?place(c.regionId).stock.food:0;
      const food=Math.min(cfg.provisionDays,days(granary+carried(c.armies),daily(c.armies)))-d;
      if(walled<stormNeed&&hunger(st)>food+patience(rest,us))return null; // neither the walls nor hunger give way in time
      let odds=f.odds; // the worst battle: there, or against a column that can arrive before an assault
      for(const h of columns(rest))if(eta(h,r)<=PREP)odds=Math.min(odds,field(r,us,h.armies).odds);
      return {st,odds,d,prize:st.capital&&walled>=T.attackOdds?1:0,strength:power(them)+Math.floor(worth(st.garrison)*walls(st)/100)};
    }
    function besiege(c,st){ // false = not worth staying
      for(const a of c.armies)if(!sieging(a))give('besiege',{armyId:a.id});
      if(st.siege&&st.siege.stage==='blockade'){
        const us=C.besiegers(w,st.id).map(id=>C.army(w,id)).sort(byId),odds=storm(st,us),hungry=starves(st,us);
        if(odds>=stormNeed||(!hungry&&odds>=T.keepOdds))give('assault',{armyId:us[0].id});
        else if(!hungry)return false;
      }
      keep(c.armies);
      return true;
    }
    for(const c of free()){
      const here=place(c.regionId),home=isMine(c.regionId);
      if(c.to){ // the march order is the only memory: keep it while it makes sense
        const st=place(c.to),them=facing(c.to),e=!st?null:!isMine(c.to)?evaluate(c,st):them.length?relief(c,c.to,them):{odds:100};
        if(e&&e.odds>=Math.min(need,T.keepOdds)){keep(c.armies);continue;}
      }else if(!home){ // enemies there: fight them tomorrow, if we win; nobody: besiege
        const them=at(foes(),c.regionId);
        if(them.length?field(c.regionId,standing(c.regionId),them).odds>=T.keepOdds:here&&besiege(c,here)){keep(c.armies);continue;}
      }
      if(c.spent){keep(c.armies);continue;} // it can only rest
      if(!c.to&&home&&!here.siege&&choose(here)&&sum(c.armies,a=>a.regiments.length)<T.musterRegiments){keep(c.armies);continue;} // it still arms men here: wait
      const others=columns(mine()).filter(x=>x.key!==c.key),stronger=x=>!x.spent&&(x.power>c.power||(x.power===c.power&&x.key<c.key));
      if(!others.some(stronger)){ // only the main column attacks: a capital it can storm (it decides the war), else the weakest target
        const t=enemy().filter(st=>st.regionId!==c.regionId||c.to).map(st=>evaluate(c,st)).filter(e=>e&&e.odds>=need)
          .sort((p,q)=>q.prize-p.prize||p.strength-q.strength||p.d-q.d||index(p.st.regionId)-index(q.st.regionId))[0];
        if(t){send(c.armies,t.st.regionId);continue;}
      }
      const main=others.find(x=>!x.to&&stronger(x)&&(isMine(x.regionId)||x.armies.some(sieging)));
      if(main&&clear(C.pathfind(w,c.regionId,main.regionId))){send(c.armies,main.regionId);continue;}
      let to=c.regionId;
      if(!home)to=refuge(to)||to;
      else{ // a fuller granary, when this one is running out
        const eats=daily(at(mine(),to).filter(a=>!dest(a)));
        if(here.stock.food<eats*T.moveGranaryDays)to=refuge(to,x=>x.stock.food>=eats*T.newGranaryDays)||to;
      }
      send(c.armies,to);
    }
    return orders;
  }

  const api=Object.freeze({opponentTurn,TUNING});
  root.ConquerCampaignOpponent=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
