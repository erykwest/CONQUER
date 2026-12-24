'use strict';
// CONQUER migration (D-MIGR-261221): families arrive, leave and move house, each by the mean
// of its class (ConquerCommerce.travelMeanFor: L1 on foot, L2 covered wagon, L3 on horseback,
// L4 by coach). Classes are fixed identities (D-SOC-CLASS): nobody changes class with a house.
//
//  - A house without its family is VACANT (`house.vacant`, saved with the structure): it holds
//    no residents (ConquerSocialClasses.capacity is 0) until a family of the house's class
//    arrives and walks in.
//  - L1 servi come only when it suits them (food and L1 happiness): the village grows a house
//    for each family that comes. They never leave of their own will.
//  - L2 artigiani and L3 istruiti come to vacant houses of their class while their class is
//    content, and leave after weeks of discontent, after weeks without customers, or when
//    the land is unsafe (outlaw bands, raiders, a battle).
//  - L4 nobili come by coach to an L4 house; they never emigrate (their loyalty suffers instead).
//  - Raising or lowering a house: its family moves to a vacant house of its own class, or is
//    left homeless; a new family of the new class comes when the works are done. Homeless
//    families are housed before newcomers; homeless L2/L3 emigrate after four weeks.
// Only the day of arrival changes the population: the journey on the map is its picture.
(() => {
  const RULES=Object.freeze({
    welcome:Object.freeze({L1:45,L2:50,L3:50}),   // minimum class happiness for newcomers
    fedMin:.95,                                     // share of last week's food need that was met
    unhappy:35,unhappyWeeks:3,                      // L2/L3 leave after 3 weeks below 35
    idleWeeks:3,                                    // a workshop without a sale for 3 weeks
    dangerWeeks:2,                                  // 2 weeks running with outlaws or a battle
    homelessDays:28,                                // homeless L2/L3 emigrate after 4 weeks
    dispatchPerDay:2,                               // families sent towards vacant houses each day
    paceUPerDay:72,                                 // walking pace on the map (about 1.5 U per real second)
    minTravelDays:.15
  });
  // Pace on the road against a walker (D-WORLD-SPEED-261115 and the scale of D-CARGO-261221).
  const MEAN_SPEED=Object.freeze({onFoot:1,horse:2});
  const DANGER_BANDS=Object.freeze(['brigands','bandits','raiders']);
  const finite=(n,d=0)=>Number.isFinite(+n)?+n:d;
  const key=t=>'L'+t;
  const dayNow=()=>finite(State.clock?.day);
  const E=()=>window.ConquerEconomy;
  const tierOf=h=>window.ConquerSocialClasses?.tierOfHouse?.(h)??
    (typeof houseLevel==='function'?houseLevel(h):Math.max(1,Math.min(4,Math.floor(finite(h?.houseLevel,1)))));
  const built=h=>!!h&&!h.destroyed&&!h.abandoned&&!(typeof underConstruction==='function'&&underConstruction(h));
  // A merged lot (LOT-MERGE) houses two families.
  const familiesOf=h=>window.ConquerLotMerge?.familiesOf?.(h)||1;
  const houses=()=>(State.structures||[]).filter(s=>s?.type==='house'&&!s.destroyed&&!s.abandoned);
  const byId=id=>(State.structures||[]).find(s=>String(s.id)===String(id));
  const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
  function blank(){
    return{version:1,seq:0,travellers:[],homeless:[],lastWeek:null,
      streak:{unhappyL2:0,unhappyL3:0,danger:0},dangerDays:0,idle:{},
      month:{arrived:{L1:0,L2:0,L3:0,L4:0},left:{L2:0,L3:0},moved:0},lastMonth:null,log:[]};
  }
  // Lazy block inside State.economy (saved locally and in the cloud with the economy).
  function state(){
    const e=E()?.state?.();
    if(!e)return null;
    const m=e.migration&&typeof e.migration==='object'?e.migration:(e.migration=blank());
    const b=blank();
    for(const k of Object.keys(b))if(m[k]===undefined)m[k]=b[k];
    if(!Array.isArray(m.travellers))m.travellers=[];
    if(!Array.isArray(m.homeless))m.homeless=[];
    return m;
  }
  function note(m,text){m.log.push({day:Math.floor(dayNow()),text});if(m.log.length>40)m.log.splice(0,m.log.length-40)}

  // ---------- conditions
  function dangerNow(){
    const O=window.ConquerOutlaws;
    if(O?.active&&DANGER_BANDS.some(t=>O.active(t)))return true;
    const c=window.ConquerCombat?.uiState?.();
    return !!(c?.active&&c.hostiles>0);
  }
  // Why families of a class would not come now (null: they come).
  function welcomeBlocker(tier){
    if(!State.village?.founded)return'villaggio non fondato';
    if(dangerNow())return'pericolo: banditi, predoni o battaglia';
    const e=E()?.state?.(),m=state();
    if(!e)return'economia assente';
    if(tier===4)return null;
    if(m?.streak?.danger>0)return'pericolo nelle ultime settimane';
    const happy=finite(e.happiness?.[key(tier)],50),min=RULES.welcome[key(tier)];
    if(happy<min)return'felicità '+key(tier)+' sotto '+min;
    const fed=e.lastFed?.[key(tier)];
    if(Number.isFinite(fed)&&fed<RULES.fedMin)return'fame: cibo insufficiente';
    return null;
  }
  const welcome=tier=>({ok:!welcomeBlocker(tier),why:welcomeBlocker(tier)});

  // ---------- journeys
  const meanFor=tier=>window.ConquerCommerce?.travelMeanFor?.(tier)||'onFoot';
  function speedOf(mean){
    return MEAN_SPEED[mean]??window.ConquerCommerce?.VEHICLES?.[mean]?.speed??1;
  }
  const centre=()=>{const w=byId(State.village?.wellId);return w?{x:w.x,y:w.y}:{x:100,y:100}};
  // The land border entry nearest to a point (the edge of the map when there is none).
  function entryNear(p){
    const list=(State.village?.borderEntries||[]).filter(e=>Number.isFinite(e?.x)&&Number.isFinite(e?.y));
    if(list.length)return list.reduce((a,b)=>Math.hypot(b.x-p.x,b.y-p.y)<Math.hypot(a.x-p.x,a.y-p.y)?b:a);
    // A hex territory among waters has no land entry either: its own border, not the square canvas around it.
    const shape=typeof localShape==='function'?localShape():null;
    if(shape)return shape.outer.map((a,i)=>{
      const b=shape.outer[(i+1)%shape.outer.length],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));
      return{x:a.x+dx*t,y:a.y+dy*t};
    }).reduce((a,b)=>Math.hypot(b.x-p.x,b.y-p.y)<Math.hypot(a.x-p.x,a.y-p.y)?b:a);
    const W=typeof WORLD==='number'?WORLD:200,c={x:p.x,y:p.y};
    const d=[[p.x,{x:0,y:p.y}],[W-p.x,{x:W,y:p.y}],[p.y,{x:p.x,y:0}],[W-p.y,{x:p.x,y:W}]].sort((a,b)=>a[0]-b[0]);
    return d[0]?.[1]||c;
  }
  // Road path between two points (snapped onto the road network), cached by journey id.
  const pathCache=new Map();
  function route(id,from,to){
    let p=pathCache.get(id);
    if(p)return p;
    const V=window.ConquerVehicles,road=V?.route?.(from,to);
    const pts=road?.length?[from,...road,to]:[from,to];
    p={pts,len:pts.reduce((n,q,i)=>i?n+Math.hypot(q.x-pts[i-1].x,q.y-pts[i-1].y):0,0)};
    if(pathCache.size>300)pathCache.clear();
    pathCache.set(id,p);return p;
  }
  const pathOf=t=>route(t.id,t.from,t.to);
  // Days on the road for a path length and a mean.
  const travelDays=(len,mean)=>Math.max(RULES.minTravelDays,len/(RULES.paceUPerDay*speedOf(mean)));
  // families: households travelling together; rehoused: how many of them were homeless here.
  function dispatch(m,{kind,tier,house,from,to,families=1,rehoused=0}){
    const mean=meanFor(tier),day=dayNow();
    const t={id:'fam-'+(++m.seq),kind,tier,houseId:house?String(house.id):null,
      from:{x:+from.x,y:+from.y},to:{x:+to.x,y:+to.y},mean,depart:day,arrive:day,...(families>1?{families}:{}),...(rehoused?{rehoused}:{})};
    t.arrive=day+travelDays(pathOf(t).len,mean);
    m.travellers.push(t);State.dirty=true;
    return t;
  }
  const targeted=(m,h)=>m.travellers.some(t=>t.kind!=='leave'&&t.houseId===String(h.id));
  // A family leaves its house for the border (L2/L3 only).
  function leave(m,h,reason){
    const tier=tierOf(h);
    if(!h||h.vacant||![2,3].includes(tier))return false;
    h.vacant={tier,since:dayNow(),reason};
    const from={x:h.x,y:h.y};
    const families=familiesOf(h);
    dispatch(m,{kind:'leave',tier,house:h,from,to:entryNear(from),families});
    m.month.left[key(tier)]=(m.month.left[key(tier)]||0)+families;
    note(m,(families>1?'Due famiglie '+key(tier)+' se ne vanno (':'Una famiglia '+key(tier)+' se ne va (')+reason+')');
    if(typeof markDirty==='function')markDirty(false,false,true);
    return true;
  }
  // The family of a vacant house that is not yet on its way: homeless first, then newcomers.
  function fill(m,h,budget){
    if(budget.n<=0||!built(h)||targeted(m,h))return;
    const tier=tierOf(h),i=m.homeless.findIndex(x=>x.tier===tier),families=familiesOf(h);
    if(families>1){
      // Two dwellings: homeless families first, newcomers for the rest; they walk in together.
      const waiting=m.homeless.filter(x=>x.tier===tier).slice(0,families);
      if(waiting.length<families&&!welcome(tier).ok)return;
      m.homeless=m.homeless.filter(x=>!waiting.includes(x));
      const to={x:h.x,y:h.y},moving=waiting.length===families;
      dispatch(m,{kind:moving?'move':'arrive',tier,house:h,from:moving?centre():entryNear(to),to,families,rehoused:moving?0:waiting.length});
      budget.n--;return;
    }
    if(i>=0){
      m.homeless.splice(i,1);
      dispatch(m,{kind:'move',tier,house:h,from:centre(),to:{x:h.x,y:h.y}});budget.n--;return;
    }
    if(!welcome(tier).ok)return;
    const to={x:h.x,y:h.y};
    dispatch(m,{kind:'arrive',tier,house:h,from:entryNear(to),to});budget.n--;
  }
  // Families of a journey that already lived in the village: they are homeless again if it fails.
  const localFamilies=t=>t.kind==='move'?t.families||1:t.rehoused||0;
  function arriveAll(m,day){
    for(let i=m.travellers.length-1;i>=0;i--){
      const t=m.travellers[i];
      if(t.arrive>day)continue;
      m.travellers.splice(i,1);pathCache.delete(t.id);
      if(t.kind==='leave')continue;
      const h=byId(t.houseId);
      if(!h||h.destroyed||h.abandoned||tierOf(h)!==t.tier){
        // The house is gone or changed class on the way: a moving family is homeless again.
        for(let k=localFamilies(t);k>0;k--)m.homeless.push({tier:t.tier,since:day});
        continue;
      }
      delete h.vacant;
      const back=localFamilies(t),fresh=(t.families||1)-back;
      if(fresh)m.month.arrived[key(t.tier)]=(m.month.arrived[key(t.tier)]||0)+fresh;
      m.month.moved+=back;
      if(typeof markDirty==='function')markDirty(false,false,true);
    }
  }
  // ---------- the village and the lord
  // ConquerWorld growth asks before raising an L1 house: homeless L1 always get one;
  // newcomers only when the village suits them.
  function l1Growth(){
    const m=state();
    if(!m)return{allow:true,why:null};
    if(m.homeless.some(x=>x.tier===1))return{allow:true,why:null};
    const why=welcomeBlocker(1);
    return{allow:!why,why};
  }
  // A new L1 house is raised for a family that sets out at once (it waits at the site).
  function onHouseSpawned(h){
    const m=state();
    if(!m||!h||h.type!=='house')return false;
    h.vacant={tier:1,since:dayNow(),reason:'new'};
    const i=m.homeless.findIndex(x=>x.tier===1);
    if(i>=0){m.homeless.splice(i,1);dispatch(m,{kind:'move',tier:1,house:h,from:centre(),to:{x:h.x,y:h.y}})}
    else{const to={x:h.x,y:h.y};dispatch(m,{kind:'arrive',tier:1,house:h,from:entryNear(to),to})}
    return true;
  }
  // The lord raised or lowered a house: its family moves out, a family of the new class will come.
  function onHouseLevelChanged(h,oldTier,newTier){
    const m=state();
    if(!m||!h||oldTier===newTier)return false;
    const day=dayNow();
    // A family still on its way to the old house turns back: moving families become homeless.
    for(let i=m.travellers.length-1;i>=0;i--){
      const t=m.travellers[i];
      if(t.kind!=='leave'&&t.houseId===String(h.id)){
        m.travellers.splice(i,1);pathCache.delete(t.id);
        for(let k=localFamilies(t);k>0;k--)m.homeless.push({tier:t.tier,since:day});
      }
    }
    if(!h.vacant)for(let k=familiesOf(h);k>0;k--){
      const free=houses().filter(x=>x!==h&&x.vacant&&built(x)&&familiesOf(x)===1&&tierOf(x)===oldTier&&!targeted(m,x))
        .sort((a,b)=>Math.hypot(a.x-h.x,a.y-h.y)-Math.hypot(b.x-h.x,b.y-h.y))[0];
      if(free)dispatch(m,{kind:'move',tier:oldTier,house:free,from:{x:h.x,y:h.y},to:{x:free.x,y:free.y}});
      else{m.homeless.push({tier:oldTier,since:day});note(m,'Una famiglia '+key(oldTier)+' resta senza casa')}
    }
    h.vacant={tier:newTier,since:day,reason:'upgrade'};
    State.dirty=true;return true;
  }
  // ---------- the week
  function shopRevenue(id){return finite(window.ConquerCommerce?.state?.()?.shops?.[id]?.revenue,NaN)}
  function weekly(m,day){
    const e=E()?.state?.();if(!e)return;
    const danger=m.dangerDays>0;m.dangerDays=0;
    m.streak.danger=danger?m.streak.danger+1:0;
    for(const t of [2,3]){
      const k='unhappy'+key(t);
      m.streak[k]=finite(e.happiness?.[key(t)],50)<RULES.unhappy?m.streak[k]+1:0;
    }
    const occupied=t=>houses().filter(h=>built(h)&&!h.vacant&&tierOf(h)===t)
      .sort((a,b)=>hash(a.id+'|'+day)-hash(b.id+'|'+day));
    // Workshops without a sale: that household goes.
    const seen=new Set();
    for(const h of houses()){
      const t=tierOf(h),rev=shopRevenue(String(h.id));
      if(![2,3].includes(t)||!built(h)||h.vacant||!Number.isFinite(rev))continue;
      const id=String(h.id),rec=m.idle[id]||(m.idle[id]={revenue:rev,weeks:0});seen.add(id);
      rec.weeks=rev>rec.revenue+1e-9?0:rec.weeks+1;rec.revenue=rev;
      if(rec.weeks>=RULES.idleWeeks){delete m.idle[id];leave(m,h,'bottega senza clienti')}
    }
    for(const id of Object.keys(m.idle))if(!seen.has(id))delete m.idle[id];
    for(const t of [2,3]){
      if(m.streak['unhappy'+key(t)]>=RULES.unhappyWeeks){const h=occupied(t)[0];if(h)leave(m,h,'malcontento')}
      if(m.streak.danger>=RULES.dangerWeeks){const h=occupied(t)[0];if(h)leave(m,h,'pericolo')}
    }
    // Homeless servants weigh on L1 happiness; homeless nobles on their loyalty.
    if(m.homeless.some(x=>x.tier===1))e.happiness.L1=Math.max(0,finite(e.happiness.L1,50)-1);
    if(m.homeless.some(x=>x.tier===4))e.loyaltyL4=Math.max(0,finite(e.loyaltyL4,50)-1);
  }
  // ---------- the day (ConquerEconomy.tick, after the Saturday market)
  function daily(day){
    const m=state();
    if(!m||!State.village?.founded)return;
    arriveAll(m,day);
    if(dangerNow())m.dangerDays++;
    const week=Math.floor(day/7);
    if((((Math.floor(day)%7)+7)%7)===5&&m.lastWeek!==week){m.lastWeek=week;weekly(m,day)}
    // Homeless artisans and educated give up after four weeks.
    for(let i=m.homeless.length-1;i>=0;i--){
      const x=m.homeless[i];
      if([2,3].includes(x.tier)&&day-x.since>=RULES.homelessDays){
        m.homeless.splice(i,1);
        const from=centre();
        dispatch(m,{kind:'leave',tier:x.tier,house:null,from,to:entryNear(from)});
        m.month.left[key(x.tier)]=(m.month.left[key(x.tier)]||0)+1;
        note(m,'Una famiglia '+key(x.tier)+' senza casa emigra');
      }
    }
    const budget={n:RULES.dispatchPerDay};
    for(const h of houses())if(h.vacant)fill(m,h,budget);
  }
  function monthly(){
    const m=state();if(!m)return;
    m.lastMonth=JSON.parse(JSON.stringify(m.month));
    m.month=blank().month;
  }

  // ---------- picture: the family on its way, on the map
  const FAMILY=Object.freeze({
    1:{kind:'peasant',colors:['#8a6a48','#5d4632']},
    2:{kind:'artisan',colors:['#6d5a3a','#a07a4a']}
  });
  function along(path,s){
    const pts=path.pts;let acc=0;
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],L=Math.hypot(b.x-a.x,b.y-a.y);
      if(acc+L>=s||i===pts.length-1){const f=L>1e-9?Math.max(0,Math.min(1,(s-acc)/L)):0;
        return{p:{x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f},h:{x:b.x-a.x,y:b.y-a.y}}}
      acc+=L;
    }
    return{p:{...pts[0]},h:{x:1,y:0}};
  }
  function onMap(){
    const day=dayNow(),m=state();
    if(!m)return[];
    return m.travellers.filter(t=>t.arrive>t.depart&&day>=t.depart&&day<t.arrive).map(t=>{
      const path=pathOf(t),s=(day-t.depart)/(t.arrive-t.depart)*path.len;
      return{t,path,s};
    });
  }
  function drawFamily(t,path,s){
    if(typeof drawVillagerFigure!=='function')return;
    const look=FAMILY[t.tier]||FAMILY[1];
    const members=t.members||[['male','adult',0],['female','adult',.45],['male','child',.8]];
    for(const [sex,age,back] of members){
      const at=along(path,Math.max(0,s-back));
      drawVillagerFigure({id:t.id+':'+sex+age,kind:look.kind,sex,age,colors:look.colors,p:at.p,heading:at.h});
    }
  }
  // The L3 rider: the civilian traveller, no livery and no weapons (D-CARGO-261221).
  const RIDER_KIND='traveller';
  function drawRider(t,path,s){
    const M2=window.ConquerMounted2D;if(!M2)return;
    const a=along(path,s),b=along(path,s+.3);
    if(window.ConquerWorld3D?.active?.()&&M2.card){
      M2.card(a.p,.1,'migr:'+t.id,{kind:RIDER_KIND,heading:{x:b.p.x-a.p.x,y:b.p.y-a.p.y},mode:'walk',seed:hash(t.id)%7,coat:'brown'});
      return;
    }
    if(typeof w2s!=='function'||typeof w2sRaw!=='function'||typeof ctx==='undefined')return;
    const sp=w2s(a.p,.1),pa=w2sRaw(a.p,0),pb=w2sRaw(b.p,0);
    M2.draw(ctx,sp.x,sp.y,Math.max(1.5,(State.view?.scale||1)*5.75),{kind:RIDER_KIND,facing:pb.x>=pa.x?1:-1,
      mode:'walk',from:'walk',blend:1,t:performance.now()/1000,seed:hash(t.id)%7,coat:'brown'});
  }
  // Any traveller ({id, mean, tier, members?, good?, qty?}) at distance s along a path; false off screen.
  function drawJourney(t,path,s){
    if(typeof worldPointVisible==='function'&&!worldPointVisible(along(path,s).p,.15,70))return false;
    if(t.mean==='onFoot')drawFamily(t,path,s);
    else if(t.mean==='horse')drawRider(t,path,s);
    else window.ConquerVehicles?.draw?.({id:'migr-'+t.id,vehicle:t.mean,vehicles:t.vehicles||1,distance:s,speed:1,
      good:t.good||'',qty:t.qty||0,emptyReturn:!t.good,guards:0,seed:hash(t.id)%4},path.pts);
    return true;
  }
  function draw(){
    let n=0;
    for(const {t,path,s} of onMap())if(drawJourney(t,path,s))n++;
    return n;
  }

  // ---------- panels
  const IT={L1:'servi',L2:'artigiani',L3:'istruiti',L4:'nobili'};
  function summary(){
    const m=state();
    if(!m)return null;
    const count=(list,pred)=>list.filter(pred).length;
    const vacant={L1:0,L2:0,L3:0,L4:0};
    for(const h of houses())if(h.vacant&&built(h))vacant[key(tierOf(h))]++;
    const homeless={L1:0,L2:0,L3:0,L4:0};
    for(const x of m.homeless)homeless[key(x.tier)]++;
    return{arriving:count(m.travellers,t=>t.kind==='arrive'),moving:count(m.travellers,t=>t.kind==='move'),
      leaving:count(m.travellers,t=>t.kind==='leave'),vacant,homeless,
      month:m.month,lastMonth:m.lastMonth,
      blockers:{L1:welcomeBlocker(1),L2:welcomeBlocker(2),L3:welcomeBlocker(3),L4:welcomeBlocker(4)},
      log:m.log.slice(-5)};
  }
  function panelHtml(){
    const s=summary();if(!s)return'';
    const four=o=>['L1','L2','L3','L4'].map(k=>o[k]||0).join(' · ');
    const why=['L1','L2','L3'].filter(k=>s.blockers[k]).map(k=>k+': '+s.blockers[k]);
    return'<div class="kv"><span>Famiglie in arrivo · traslochi · in partenza</span><b>'+s.arriving+' · '+s.moving+' · '+s.leaving+'</b></div>'+
      '<div class="kv"><span>Case vuote L1 · L2 · L3 · L4</span><b>'+four(s.vacant)+'</b></div>'+
      (Object.values(s.homeless).some(Boolean)?'<div class="kv"><span>Famiglie senza casa L1 · L2 · L3 · L4</span><b>'+four(s.homeless)+'</b></div>':'')+
      '<div class="kv"><span>Questo mese: arrivate L1 · L2 · L3 · L4 / partite L2 · L3</span><b>'+four(s.month.arrived)+' / '+(s.month.left.L2||0)+' · '+(s.month.left.L3||0)+'</b></div>'+
      (why.length?'<div class="legend">Non arriva nessuno · '+why.join(' · ')+'</div>':'');
  }
  window.ConquerMigration=Object.freeze({RULES,IT,state,welcome,welcomeBlocker,dangerNow,l1Growth,onHouseSpawned,
    onHouseLevelChanged,leave:(h,reason)=>{const m=state();return m?leave(m,h,reason):false},
    daily,monthly,summary,panelHtml,draw,onMap,entryNear,meanFor,
    // Shared with ConquerVisitors: road paths, days on the road, the picture of a traveller.
    travel:Object.freeze({route,travelDays,along,drawJourney,speedOf,hash})});
})();
