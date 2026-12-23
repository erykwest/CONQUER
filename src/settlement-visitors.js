'use strict';
// CONQUER visitors (D-VISIT-261221): people from outside who come, stay a while and go home,
// each by the mean of their class or, for merchants, of their load (ConquerCommerce scale).
//   merchants   Friday evening to Sunday morning, for the Saturday market (they set out on Thursday):
//               they pay the toll at
//               the gate, sleep at the inn, buy workshop goods with their own coins;
//   pilgrims    on foot to the church for Sunday: they sleep at the almshouse (Ospizio) when
//               there is one and leave an offering to the Church;
//   noble guests by coach to the castle, now and then (more often with more prestige): the
//               castle feeds them, L4 loyalty rises when they leave content;
//   travellers  L2 by covered wagon or L3 on horseback, from one border to another: they pay
//               the toll and stop one night at the inn if there is a bed;
//   tourists    on the days a festival (joust, tourney, feast, circus, theatre) is under way,
//               groups of every class come for the day and spend at the stalls.
// Nobody comes while outlaws or a battle hold the land. Merchants and travellers are the
// external journeys of ConquerCommerce (toll at confirmArrival, inn beds at checkIn).
// The journey on the map is drawn with ConquerMigration.travel; money moves once, by day.
(() => {
  const RULES=Object.freeze({
    // Merchants set out on Thursday to be in town on Friday evening (an ox wagon is slow).
    merchants:Object.freeze({max:4,perResidents:40,arrive:1.62,leave:3.3,shopping:.2}),
    innNight:1,                     // gold per party per night, into the L3 purse (the innkeeper's class)
    pilgrims:Object.freeze({offering:.5,max:4,almshouseBeds:8}),
    nobles:Object.freeze({minDays:10,maxDays:40,perPrestige:3,stay:3,foodPerDay:1,loyalty:2}),
    travellers:Object.freeze({chance:.4}),
    tourists:Object.freeze({spend:1,groups:Object.freeze({joust:[1,1,2,3,4],tourney:[1,1,2,3,4],
      feast:[1,1,1,2],circus:[1,1,2],theatre:[1,2]})}),
    maxParties:30
  });
  const KINDS=Object.freeze(['merchant','pilgrim','noble','traveller','tourist']);
  const finite=(n,d=0)=>Number.isFinite(+n)?+n:d;
  const round=n=>Math.round((n+Number.EPSILON)*1000)/1000;
  const dayNow=()=>finite(State.clock?.day);
  const E=()=>window.ConquerEconomy,C=()=>window.ConquerCommerce,M=()=>window.ConquerMigration;
  const T=()=>M()?.travel;
  const built=s=>!!s&&!s.destroyed&&!s.abandoned&&!(typeof underConstruction==='function'&&underConstruction(s));
  const all=type=>(State.structures||[]).filter(s=>s?.type===type&&built(s));
  const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
  const rand=(day,salt)=>(hash((State.seed||1)+'|'+day+'|'+salt)%10000)/10000;
  const at=s=>({x:+s.x,y:+s.y});
  const weekBlank=()=>({merchant:0,pilgrim:0,noble:0,traveller:0,tourist:0,toll:0,inn:0,offerings:0,spent:0});
  function state(){
    const e=E()?.state?.();
    if(!e)return null;
    const v=e.visitors&&typeof e.visitors==='object'?e.visitors:(e.visitors={version:1,seq:0,parties:[],nextNoble:null,
      week:weekBlank(),lastWeek:null,weekIndex:null,lastPlanned:null});
    if(!Array.isArray(v.parties))v.parties=[];
    if(!v.week)v.week=weekBlank();
    return v;
  }
  // ---------- places
  const entries=()=>(State.village?.borderEntries||[]).filter(e=>Number.isFinite(e?.x)&&Number.isFinite(e?.y));
  const entryNear=p=>M()?.entryNear?.(p)||entries()[0]||{x:0,y:p.y};
  const centre=()=>{const w=(State.structures||[]).find(s=>String(s.id)===String(State.village?.wellId));return w?at(w):{x:100,y:100}};
  const localId=()=>String(State.village?.wellId||'');
  function inns(){return all('tavern')}
  // Beds still free at an inn, counting the parties already booked there.
  function freeBeds(v,inn){
    const beds=finite(C()?.occupancy?.(inn.id)?.beds);
    const booked=v.parties.filter(p=>p.lodging==='inn'&&p.lodgeId===String(inn.id)&&!p.left).length;
    return Math.max(0,beds-booked);
  }
  const innWithBed=(v,near)=>inns().filter(s=>freeBeds(v,s)>0)
    .sort((a,b)=>Math.hypot(a.x-near.x,a.y-near.y)-Math.hypot(b.x-near.x,b.y-near.y))[0]||null;
  function almshouses(){
    return(State.structures||[]).filter(s=>s?.type==='civicAnnex'&&s.annexType==='almshouse'&&built(s)&&
      built((State.structures||[]).find(p=>p.id===s.parentId)));
  }
  function nobleRooms(){
    const S=window.ConquerSiege;
    return S?.mastio?.()&&typeof S.activeRooms==='function'?S.activeRooms(f=>f==='nobleRoom').length:0;
  }
  const danger=()=>!!M()?.dangerNow?.();
  const residents=()=>{const p=E()?.population?.()||{};return finite(p.L1)+finite(p.L2)+finite(p.L3)+finite(p.L4)};

  // ---------- a party: from a border to a place, a stay, back to a border
  // entry/exit: the borders (default: the nearest one); overnight: one night where they lodge,
  // leaving the morning after they actually arrive.
  function plan(v,day,{kind,tier,mean,dest,destId,arrive,leave,minStay=0,overnight=false,lodging=null,lodgeId=null,
    entry:from=null,exit=null,members=null,good=null,qty=0,vehicles=1}){
    if(v.parties.length>=RULES.maxParties)return null;
    const tr=T();if(!tr)return null;
    const id='vis-'+(++v.seq),entry=at(from||entryNear(dest)),out=at(exit||entryNear(dest));
    const inLen=tr.route(id+':in',entry,dest).len,outLen=tr.route(id+':out',dest,out).len;
    const tin=tr.travelDays(inLen,mean),tout=tr.travelDays(outLen,mean);
    const t1=Math.max(arrive,day+tin),t2=overnight?Math.floor(t1)+1.3:Math.max(leave,t1+minStay);
    const p={id,kind,tier,mean,entry,exit:out,dest:at(dest),destId:destId?String(destId):null,
      t0:t1-tin,t1,t2,t3:t2+tout,lodging,lodgeId:lodgeId?String(lodgeId):null,
      nights:Math.max(0,Math.floor(t2)-Math.floor(t1)),members,good,qty,vehicles,
      arrived:false,left:false,journeyId:null};
    v.parties.push(p);v.week[kind]++;State.dirty=true;
    return p;
  }
  // Merchants and travellers are external journeys of ConquerCommerce (toll, inn beds).
  function openJourney(p,cargo){
    const c=C();if(!c?.planJourney)return;
    const edge=(entries().find(e=>e.x===p.entry.x&&e.y===p.entry.y)?.edge)||'border';
    if(c.planJourney({id:p.id,originId:'province-'+edge,destinationId:localId(),source:'external',
      cargo,vehicle:'land',tier:p.tier}))p.journeyId=p.id;
  }
  function closeJourney(p){
    const c=C();if(!p.journeyId||!c)return;
    c.depart?.(p.journeyId);
    const st=c.state?.();if(st?.journeys?.[p.journeyId]?.status==='departed')delete st.journeys[p.journeyId];
    p.journeyId=null;
  }

  // ---------- who comes today
  function planMerchants(v,day){
    const market=all('market')[0];if(!market)return;
    const trade=Math.max(0,Math.min(1,finite(window.ConquerOutlaws?.tradeFactor?.()??1)));
    const n=Math.round(Math.min(RULES.merchants.max,1+Math.floor(residents()/RULES.merchants.perResidents))*trade);
    const goods=E()?.GOODS||[];
    for(let i=0;i<n;i++){
      const good=goods[hash(day+'|m'+i)%Math.max(1,goods.length)],qty=2+hash(day+'|q'+i)%24;
      const cargo=good?[{good,qty}]:[];
      const load=C()?.measureCargo?.(cargo),mean=load?C().chooseVehicle(load,'land'):'cart';
      const units=load?Math.max(1,C().unitsFor(mean,load)?.units||1):1;
      const inn=innWithBed(v,at(market));
      const p=plan(v,day,{kind:'merchant',tier:3,mean,dest:at(market),destId:market.id,
        arrive:day+RULES.merchants.arrive+i*.04,leave:day+RULES.merchants.leave+i*.03,
        lodging:inn?'inn':null,lodgeId:inn?.id,good,qty,vehicles:units});
      if(p)openJourney(p,cargo);
    }
  }
  function planPilgrims(v,day){
    const church=all('church')[0];if(!church)return;
    const halls=almshouses(),beds=halls.length*RULES.pilgrims.almshouseBeds;
    const groups=Math.min(RULES.pilgrims.max,all('church').length+(halls.length?1:0));
    for(let i=0;i<groups;i++){
      // Planned on Friday: with a bed they come on Saturday evening, otherwise on Sunday morning.
      const stay=i*2<beds;      // two pilgrims a group
      plan(v,day,{kind:'pilgrim',tier:1,mean:'onFoot',dest:at(church),destId:church.id,
        arrive:day+(stay?1.65:2.25)+i*.03,leave:day+2.7+i*.02,lodging:stay?'almshouse':null,
        lodgeId:stay?halls[0].id:null,members:[['male','adult',0],['female','adult',.45]]});
    }
  }
  function nobleInterval(){
    const prestige=finite(window.ConquerSiege?.prestige?.()?.total);
    return Math.max(RULES.nobles.minDays,RULES.nobles.maxDays-RULES.nobles.perPrestige*prestige);
  }
  function planNoble(v,day){
    const keep=window.ConquerSiege?.mastio?.();
    if(!keep||nobleRooms()<1){v.nextNoble=null;return}
    if(v.nextNoble==null){v.nextNoble=day+nobleInterval();return}
    if(day<v.nextNoble)return;
    v.nextNoble=day+nobleInterval();
    plan(v,day,{kind:'noble',tier:4,mean:'coach',dest:at(keep),destId:keep.id,
      arrive:day+.5,leave:day+.5+RULES.nobles.stay,lodging:'castle',lodgeId:keep.id});
  }
  function planTraveller(v,day){
    const list=entries();
    if(list.length<2||rand(day,'traveller')>=RULES.travellers.chance)return;
    const a=list[hash(day+'|a')%list.length],b=list.filter(e=>e!==a)[hash(day+'|b')%(list.length-1)];
    const tier=rand(day,'tier')<.5?2:3,mean=C()?.travelMeanFor?.(tier)||'onFoot';
    const inn=innWithBed(v,centre()),dest=inn?at(inn):centre();
    const arrive=day+.45+rand(day,'t')*.3;
    const p=plan(v,day,{kind:'traveller',tier,mean,dest,destId:inn?.id,arrive,leave:arrive,overnight:!!inn,
      lodging:inn?'inn':null,lodgeId:inn?.id,entry:a,exit:b});
    if(p)openJourney(p,[]);
  }
  function planTourists(v,day){
    for(const g of all('eventVenue')){
      if(g.venue!=='festivalGround'||g.event?.phase!=='active')continue;
      const groups=RULES.tourists.groups[g.event.setup]||[];
      groups.forEach((tier,i)=>{
        const mean=C()?.travelMeanFor?.(tier)||'onFoot';
        plan(v,day,{kind:'tourist',tier,mean,dest:at(g),destId:g.id,arrive:day+.3+i*.03,leave:day+.82+i*.02,minStay:.35});
      });
    }
  }

  // ---------- arrivals, stays and departures (money moves here, once)
  function settle(v,day){
    const e=E()?.state?.();if(!e)return;
    for(let i=v.parties.length-1;i>=0;i--){
      const p=v.parties[i];
      if(!p.arrived&&p.t1<=day){
        p.arrived=true;
        if(p.journeyId){
          const c=C();
          if(c?.confirmArrival?.(p.journeyId)){const toll=finite(c.state?.()?.journeys?.[p.journeyId]?.toll);v.week.toll=round(v.week.toll+toll)}
          if(p.lodging==='inn'&&!c?.checkIn?.(p.journeyId,p.lodgeId)){p.lodging=null;p.nights=0}
        }
        if(p.kind==='pilgrim'){
          const got=finite(window.ConquerChurch?.pilgrims?.(RULES.pilgrims.offering));
          v.week.offerings=round(v.week.offerings+got);
        }
        if(p.kind==='tourist'){
          e.wallet.L2=round(finite(e.wallet.L2)+RULES.tourists.spend);
          v.week.spent=round(v.week.spent+RULES.tourists.spend);
        }
      }
      if(p.arrived&&!p.left&&p.t2<=day){
        p.left=true;
        if(p.lodging==='inn'&&p.nights>0){
          const fee=round(RULES.innNight*p.nights);
          e.wallet.L3=round(finite(e.wallet.L3)+fee);v.week.inn=round(v.week.inn+fee);
        }
        if(p.kind==='noble'){
          // The castle fed its guests; they leave content if it could.
          const need=RULES.nobles.foodPerDay*Math.max(1,Math.round(p.t2-p.t1));
          const food=finite(e.castle?.food);
          e.castle.food=round(Math.max(0,food-need));
          if(food>=need)e.loyaltyL4=Math.min(100,finite(e.loyaltyL4,50)+RULES.nobles.loyalty);
          window.ConquerEconomy?.syncBuilderResources?.();
        }
        closeJourney(p);
      }
      if(p.left&&p.t3<=day){v.parties.splice(i,1);continue}
    }
  }
  // ConquerEconomy.tick, after the migration step.
  function daily(day){
    const v=state();
    if(!v||!State.village?.founded)return;
    const week=Math.floor(day/7);
    if(v.weekIndex!==week){if(v.weekIndex!=null)v.lastWeek=v.week;v.week=weekBlank();v.weekIndex=week}
    settle(v,day);
    if(v.lastPlanned===day)return;
    v.lastPlanned=day;
    if(danger())return;
    const dow=((Math.floor(day)%7)+7)%7;
    if(dow===3)planMerchants(v,day);   // Thursday, for the Saturday market
    if(dow===4)planPilgrims(v,day);    // Friday, for Sunday
    planNoble(v,day);
    planTraveller(v,day);
    planTourists(v,day);
  }
  // Workshop goods the visitors buy at a market day (ConquerCommerce sellGoods): units of each
  // L3 good, before its trade weight. Merchants in town that day.
  function shoppers(day){
    const v=state();if(!v)return 0;
    const t=finite(day)+.5;
    return round(v.parties.filter(p=>p.kind==='merchant'&&p.t1<=t&&t<p.t2).length*RULES.merchants.shopping);
  }

  // ---------- picture
  function onMap(){
    const v=state(),day=dayNow(),tr=T();
    if(!v||!tr)return[];
    const out=[];
    for(const p of v.parties){
      if(p.t0<=day&&day<p.t1){
        const path=tr.route(p.id+':in',p.entry,p.dest);
        out.push({p,path,s:(day-p.t0)/Math.max(1e-6,p.t1-p.t0)*path.len});
      }else if(p.t2<=day&&day<p.t3){
        const path=tr.route(p.id+':out',p.dest,p.exit);
        out.push({p,path,s:(day-p.t2)/Math.max(1e-6,p.t3-p.t2)*path.len});
      }
    }
    return out;
  }
  function draw(){
    const tr=T();if(!tr)return 0;
    let n=0;
    for(const {p,path,s} of onMap()){
      // Merchants drive their load to the market and home empty.
      const loaded=p.kind==='merchant'&&!p.arrived?{good:p.good,qty:p.qty}:{};
      if(tr.drawJourney({id:p.id,mean:p.mean,tier:p.tier,members:p.members,vehicles:p.vehicles,...loaded},path,s))n++;
    }
    return n;
  }

  // ---------- panel
  const LABEL=Object.freeze({merchant:'mercanti',pilgrim:'pellegrini',noble:'ospiti nobili',traveller:'viaggiatori',tourist:'turisti'});
  function summary(){
    const v=state();if(!v)return null;
    const day=dayNow(),present={};
    for(const k of KINDS)present[k]=v.parties.filter(p=>p.kind===k&&p.t1<=day&&day<p.t2).length;
    return{week:{...v.week},lastWeek:v.lastWeek?{...v.lastWeek}:null,present,onRoad:onMap().length,
      nextNoble:v.nextNoble,danger:danger()};
  }
  function panelHtml(){
    const s=summary();if(!s)return'';
    const w=s.week,n=k=>w[k]||0;
    return'<div class="kv"><span>Visitatori della settimana: mercanti · pellegrini · ospiti nobili · viaggiatori · turisti</span><b>'+
      KINDS.map(n).join(' · ')+'</b></div>'+
      '<div class="kv"><span>Ora in paese · in viaggio</span><b>'+KINDS.reduce((t,k)=>t+s.present[k],0)+' · '+s.onRoad+'</b></div>'+
      '<div class="kv"><span>Dai visitatori questa settimana: pedaggi · locanda · offerte · feste</span><b>'+
      [w.toll,w.inn,w.offerings,w.spent].map(x=>round(x||0)).join(' · ')+' oro</b></div>'+
      (s.danger?'<div class="legend">Nessun visitatore: banditi, predoni o battaglia sulle strade</div>':'');
  }
  window.ConquerVisitors=Object.freeze({RULES,KINDS,LABEL,state,daily,shoppers,summary,panelHtml,draw,onMap});
})();
