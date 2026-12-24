'use strict';
// CONQUER campaign page (P2-f, issue #339): draws the game of campaign-view.js and turns clicks into orders. Rules, texts and
// the daily protocol are not here. Every control is a real button with data-do (what) and data-* (on what): the browser test
// uses the same attributes. The settlement and a CAMPAL battle are the game itself in a frame:
// index.html?campaign=settlement|battle, src/campaign-mode.js, which talks to window.ConquerCampaignPage (below).
(()=>{
  const C=window.ConquerCampaign,V=window.ConquerCampaignView,KEY='conquer.campaign.v1',$=id=>document.getElementById(id);
  // ?seed=N of the next new game (test), ?new = a new game even if this tab has one. Once: a reload must not start another.
  const query=new URLSearchParams(location.search),seed=()=>Number(query.get('seed'))>>>0||Date.now()>>>0;
  let g=null,lines=[],armyId=null,regionId=null,together=true;   // lines and choices: not in the game, a reload forgets them
  try{g=V.restore(sessionStorage.getItem(KEY));}catch(_){}
  if(!g||query.has('new'))start();
  if(query.has('new')){query.delete('new');history.replaceState(null,'','?'+query);}
  // This tab only: enough for a reload, it is not a save (#340).
  const lasting=$('notice').textContent;
  function keep(){
    let kept=true;try{sessionStorage.setItem(KEY,JSON.stringify(g));}catch(_){kept=false;}
    $('notice').textContent=kept?lasting:'Questa partita non sopravvive a un ricaricamento della pagina: lo spazio del browser è finito.';
  }
  function start(){g=V.newGame(seed());lines=[{text:'Ogni giorno: dai i tuoi ordini, poi chiudi la giornata. Arruola a '+list(own())+', raduna gli eserciti e non attaccare alla pari: chi difende vince circa 3 volte su 4.'}];armyId=regionId=null;}

  // ------------------------------------------------------------------ helpers
  function h(tag,props,...kids){
    const e=document.createElement(tag);
    for(const [k,v] of Object.entries(props||{}))if(v!==null&&v!==undefined&&v!==false){
      if(k==='text')e.textContent=v;else if(k==='vars')for(const [n,x] of Object.entries(v))e.style.setProperty(n,x);else e.setAttribute(k,v===true?'':v);}
    e.append(...kids.flat().filter(x=>x!==null&&x!==undefined&&x!==false));
    return e;
  }
  const p=(text,cls)=>h('p',{text,class:cls}),low=t=>t[0].toLowerCase()+t.slice(1);
  const button=(what,text,o={})=>h('button',{type:'button',class:'action '+(o.cls||''),'data-do':what,disabled:!!o.why,...o.data},text);
  function own(){return g.s.settlements.filter(x=>x.factionId===me());}
  function me(){return g.s.playerFactionId;}
  function list(l){const n=l.map(x=>x.name);return n.length<2?n.join(''):n.slice(0,-1).join(', ')+' e '+n[n.length-1];}
  const men=l=>l.reduce((n,a)=>n+C.armyMen(a),0),livery=f=>{const x=g.s.factions.find(y=>y.id===f).livery;return {'--main':x.main,'--alt':x.alt};};
  const mine=()=>g.s.armies.filter(a=>a.factionId===me()),over=()=>!!g.s.outcome||!!g.left;
  const marching=a=>!!a.order&&a.order.type==='march';
  // The armies an order goes to: the selected one, and with «insieme» those of ours in the same place doing the same.
  const alike=a=>mine().filter(b=>b.regionId===a.regionId&&marching(b)===marching(a));
  const group=()=>{const a=C.army(g.s,armyId);return !a?[]:together?[a,...alike(a).filter(b=>b!==a)]:[a];};

  // ------------------------------------------------------------------ map: positions in %, the same for the svg and the buttons
  const xs=g.s.regions.map(r=>r.x),ys=g.s.regions.map(r=>r.y),X0=Math.min(...xs)-1,X1=Math.max(...xs)+1,Y0=Math.min(...ys)-.5,Y1=Math.max(...ys)+.85;
  const at=r=>({x:100*(r.x-X0)/(X1-X0),y:100*(r.y-Y0)/(Y1-Y0)}),pos=q=>'left:'+q.x.toFixed(2)+'%;top:'+q.y.toFixed(2)+'%';
  const mid=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  function drawMap(){
    const s=g.s,svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),out=[svg];
    svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
    const line=(a,b,cls)=>{const l=document.createElementNS(svg.namespaceURI,'line');for(const [k,v] of Object.entries({x1:a.x,y1:a.y,x2:b.x,y2:b.y,class:cls}))l.setAttribute(k,v);svg.append(l);};
    const where=id=>at(C.region(s,id)),chosen=C.army(s,armyId);
    for(const r of s.roads){
      const a=where(r.a),b=where(r.b);line(a,b,'');
      out.push(h('span',{class:'road','aria-hidden':true,style:pos(mid(a,b,.5)),text:Math.ceil(C.legCost(s,r.a,r.b)/C.CONFIG.speedPoints.foot)+' g'}));
    }
    if(chosen&&marching(chosen))chosen.order.path.reduce((a,b)=>{line(where(a),where(b),'route');return b;},chosen.regionId);
    for(const r of s.regions){
      const st=C.settlementIn(s,r.id),note=st?V.status(s,st):'',foe=!st||st.factionId!==me();
      out.push(h('button',{type:'button',class:'region '+r.terrain+(foe?' foe':''),style:pos(at(r)),vars:st?livery(st.factionId):{},'data-do':'region','data-region':r.id,'aria-pressed':String(r.id===regionId),
        'aria-label':r.name+', '+V.TERRAIN[r.terrain]+(st?', '+st.name+' di '+V.house(s,st.factionId):'')+(note?', '+note.toLowerCase():'')},
        h('b',{text:st?(st.capital?'★ ':'')+st.name:r.name}),h('span',{text:st?r.name:V.TERRAIN[r.terrain]}),note?h('em',{text:note.toUpperCase()}):null));
    }
    // one banner for the armies of a house in the same place, or on the same stretch of road
    const banners=new Map();
    for(const a of s.armies){
      const k=[a.factionId,a.regionId,marching(a)?a.order.path[0]+a.order.progress:''].join('|');
      banners.has(k)?banners.get(k).push(a):banners.set(k,[a]);
    }
    for(const l of banners.values()){
      const a=l[0],us=a.factionId===me(),from=where(a.regionId);let q;
      if(marching(a)){
        const to=where(a.order.path[0]);q=mid(from,to,.3+.45*a.order.progress/C.legCost(s,a.regionId,a.order.path[0]));
        // not on the name of a town: above or below its box, on the inner side of the map for a level road; between two boxes it stays
        const near=[from,to].filter(c=>Math.abs(q.x-c.x)<18&&Math.abs(q.y-c.y)<14),c=near[0];
        if(near.length===1||c&&from.y===to.y)q.y=c.y+((q.y===c.y?c.y<50:q.y>c.y)?14:-14);
      }
      else q={x:from.x+(us?-5:5),y:from.y+14};
      out.push(h('button',{type:'button',class:'host'+(us?'':' foe'),style:pos(q),vars:livery(a.factionId),'data-do':'army','data-army':a.id,'aria-pressed':String(l.some(x=>x.id===armyId)),
        'aria-label':(l.length>1?l.length+' eserciti':V.armyName(s,a))+' di '+V.house(s,a.factionId)+', '+V.menText(men(l))+'. '+V.orderText(s,a)},(marching(a)?'➤ ':'⚑ ')+men(l)));
    }
    $('map').replaceChildren(...out);
  }

  // ------------------------------------------------------------------ panels
  function drawStats(){
    const s=g.s,foe=s.armies.filter(a=>a.factionId!==me()),sum=k=>own().reduce((n,x)=>n+x.stock[k],0);
    const box=(id,v,label,cls='')=>h('div',{class:'stat '+cls},h('strong',{id,text:v}),h('span',{text:label}));
    $('stats').replaceChildren(box('day',s.day,'Giorno'),box('held',own().length+' di '+s.settlements.length,'Insediamenti tuoi'),
      box('men',men(mine())+' / '+men(foe),'Uomini in campo: tu / nemico'),box('gold',sum('gold'),'Oro','wide'),box('food',sum('food'),'Cibo nei granai','wide'));
  }
  function verb(what,text,cmd,cls){   // a siege or army order, with the reason when the engine would refuse it
    const why=over()?'game-over':firstWhy(cmd);
    return {b:button(what,text,{cls,why}),why:why?text+': '+V.reasonText(why)+(why==='siege-not-ready'?' Pronte il giorno '+readyDay()+'.':''):null};
  }
  const readyDay=()=>{const st=C.settlementIn(g.s,C.army(g.s,armyId).regionId);return st.siege.startedDay+C.CONFIG.siege.assaultPrepDays;};
  const firstWhy=cmd=>{let why=null;for(const a of group()){const w=V.refusal(g,{...cmd,armyId:a.id});if(!w)return null;why=why||w;}return why||'unknown-army';};
  function drawArmy(){
    const s=g.s,a=C.army(s,armyId),box=[h('h2',{text:'I tuoi eserciti'})];
    if(!mine().length)box.push(p('Non hai eserciti in campo. Scegli un tuo insediamento sulla mappa e arruola.','muted'));
    box.push(h('div',{class:'hosts'},...mine().map(x=>h('button',{type:'button',class:'pick','data-do':'army','data-army':x.id,'aria-pressed':String(x.id===armyId)},
      h('span',{text:V.armyName(s,x)+' · '+C.armyMen(x)}),h('span',{text:V.orderText(s,x)})))));
    if(a){
      const all=alike(a),st=C.settlementIn(s,a.regionId),home=st&&st.factionId===me(),verbs=[];
      box.push(h('h3',{text:V.armyName(s,a)}),h('div',{class:'facts'},p(V.composition(a.regiments)),
        p('Morale '+a.morale+' · viveri per '+V.days(V.foodDays(s,a))+(home&&!marching(a)?' con il granaio':'')+' ('+a.provisions+' nei carri)')));
      if(all.length>1)box.push(h('label',{class:'all'},h('input',{type:'checkbox',id:'together',checked:together}),'Ordini a tutti e '+all.length+' gli eserciti qui ('+V.menText(men(all))+')'));
      if(marching(a))verbs.push(verb('halt','Fermati',{type:'halt'}));
      if(home&&!over()&&!firstWhy({type:'resupply'}))verbs.push(verb('resupply','Rifornisci',{type:'resupply'}));   // a march loads by itself
      if(st&&!home){
        const sieging=a.order&&a.order.type==='siege',fallen=st.siege&&st.siege.stage!=='blockade';
        if(!sieging)verbs.push(verb('besiege','Assedia '+st.name,{type:'besiege'},'primary'));
        else if(!fallen)verbs.push(verb('assault',"Ordina l'assalto",{type:'assault'},'primary'));
        else verbs.push(verb('occupy','Occupa',{type:'conquer',mode:'occupy'},'primary'),verb('sack','Saccheggia',{type:'conquer',mode:'sack'},'warn'));
        if(sieging)verbs.push(verb('withdraw',fallen?'Lasciala al nemico':"Togli l'assedio",{type:'withdraw'}));
      }
      const goal=regionId&&regionId!==a.regionId?regionId:C.neighbors(s,a.regionId)[0].regionId,plan=V.plan(g,group().map(x=>x.id),goal);
      box.push(h('div',{class:'buttons'},verbs.map(v=>v.b)),...verbs.filter(v=>v.why).map(v=>p(v.why,'why')));
      box.push(h('div',{class:'buttons'},h('label',{for:'goal2',text:'Marcia a'}),h('select',{id:'goal2'},s.regions.filter(r=>r.id!==a.regionId).map(r=>h('option',{value:r.id,selected:r.id===goal,text:r.name+(C.settlementIn(s,r.id)?' ('+C.settlementIn(s,r.id).name+')':'')}))),
        button('march','Marcia',{cls:'primary',why:over()?'game-over':plan.reason,data:{'data-to':goal}})));
      box.push(p(plan.text,plan.reason||plan.hungry?'why':'muted'));
    }
    $('armyPanel').replaceChildren(...box);
  }
  function drawRegion(){
    const s=g.s,r=C.region(s,regionId),st=C.settlementIn(s,regionId),box=[h('h2',{text:st?st.name:r.name})];
    if(st){
      const us=st.factionId===me(),note=V.status(s,st),q=st.siege,facts=[p((st.capital?'Capitale di ':'Città di ')+V.house(s,st.factionId)+' · '+r.name+', '+V.TERRAIN[r.terrain]+(note?' · '+note:''))];
      facts.push(p('Guarnigione: '+(V.composition(st.garrison)||'nessuna')));
      facts.push(p('Scorte: '+C.STOCK_KEYS.map(k=>V.STOCK[k]+' '+st.stock[k]).join(', ')));
      if(q&&q.stage==='blockade'){facts.push(p("Assedio dal giorno "+q.startedDay+'. Resa per fame prevista il giorno '+V.surrenderDay(s,st)+'.'+(q.assaultOrdered?' Assalto ordinato per domani.':''),us?'bad':'good'));}
      const foes=s.armies.filter(a=>a.regionId===r.id&&a.factionId!==me());
      for(const a of foes)facts.push(p(V.armyName(s,a)+' (nemico): '+V.composition(a.regiments)+' · morale '+a.morale+' · '+low(V.orderText(s,a)),'bad'));
      box.push(h('div',{class:'facts'},facts));
      const f=group().length?V.forecast(s,group(),r.id):null;
      if(f)box.push(h('div',{class:'facts',id:'forecast'},h('h3',{text:'Se combatti qui oggi con '+(group().length>1?'questi '+group().length+' eserciti':V.armyName(s,group()[0]))}),
        p([f.field===null?'Nessun esercito nemico nella regione':'In campo '+V.oddsText(f.field),f.walls===null?null:f.walls>=100?'le mura cedono di sicuro':f.walls<=0?'le mura non cedono':"all'assalto "+V.oddsText(f.walls)].filter(Boolean).join('; ')+'.'),
        p('Stima della risoluzione automatica, con le forze di oggi.','muted')));
      if(us&&!over()){
        box.push(h('h3',{text:'Arruola'}),h('table',{class:'recruit'},h('tbody',{},Object.entries(C.CONFIG.roles).map(([role,R])=>{
          const why=V.refusal(g,{type:'recruit',settlementId:st.id,role}),name=V.ROLES[role];
          return h('tr',{},h('td',{},R.size+' '+name[1]+' ',h('small',{text:Object.entries(R.cost).filter(([k])=>k!=='population').map(([k,n])=>V.amount(n,k)).join(', ')}),why?h('div',{class:'why',text:V.reasonText(why)}):null),
            h('td',{},button('recruit','Arruola',{why,data:{'data-role':role,'data-settlement':st.id,'aria-label':'Arruola '+R.size+' '+name[1]+' a '+st.name}})));
        }))));
      }
    }
    $('regionPanel').replaceChildren(...box);
  }
  function drawBattle(result){
    const s=g.s,box=$('battle'),input=g.pending[0];
    if(result){box.replaceChildren(h('h2',{id:'battleTitle',text:'La battaglia è finita'}),...result.map(x=>p(x.text,x.tone)),h('div',{class:'buttons'},button('continue','Continua',{cls:'primary'})));return show(box);}
    if(!input)return;
    const us=input.attacker.factionId===me()?'attacker':'defender',them=us==='attacker'?'defender':'attacker';
    const side=k=>h('div',{vars:livery(input[k].factionId)},h('h3',{text:V.house(s,input[k].factionId)+(k==='attacker'?' attacca':' difende')}),
      p(V.menText(input[k].armies.reduce((n,f)=>n+f.regiments.reduce((m,x)=>m+x.men,0),0))),p(V.composition(input[k].armies.flatMap(f=>f.regiments)),'muted'),p('Morale '+[...new Set(input[k].armies.map(f=>f.morale))].join(', '),'muted'));
    const back=k=>C.retreatDestination(s,input.regionId,input[k].factionId),bonus=C.CONFIG.battle.defenderPct[input.terrain]-100;
    const campal=window.ConquerCampaignCampal.buildScene(input);
    box.replaceChildren(h('h2',{id:'battleTitle',text:'Battaglia '+V.ad(V.land(s,input.regionId))}),p('Terreno: '+V.TERRAIN[input.terrain]+(input.neutral?'.':', +'+bonus+'% a chi difende.'),'muted'),h('div',{class:'versus'},side(us),side(them)),
      p('In automatico '+V.oddsText(V.odds(input,us))+'.'),p(back(us)?'Se perdi ripieghi '+V.ad(V.land(s,back(us)))+'.':'Se perdi non hai dove ripiegare: gli eserciti sono perduti.',back(us)?'':'bad'),
      p(back(them)?'Se vinci il nemico ripiega '+V.ad(V.land(s,back(them)))+'.':'Se vinci il nemico non ha dove ripiegare: è distrutto.',back(them)?'':'good'),
      h('div',{class:'buttons'},button('campal','Combatti sul campo (CAMPAL)',{why:campal?null:'x'}),button('auto','Risolvi in automatico',{cls:'primary'}),button('look','Guarda la mappa',{cls:'ghost'})),
      p(campal?'Sul campo comandi tu. Il terreno e il tempo non contano, la stima qui sopra non vale, e i blocchi non sono i tuoi reggimenti: uomini di reggimenti diversi possono stare insieme.':'Troppi reggimenti per il campo: decide la risoluzione automatica.','muted'));
    show(box);
  }
  function drawEnding(){
    const s=g.s,t=g.stats,won=C.outcomeFor(s,me())==='victory',box=$('ending'),row=(k,v)=>h('tr',{},h('td',{text:k}),h('td',{text:v}));
    box.replaceChildren(h('h2',{id:'endingTitle',text:s.outcome?(won?'Vittoria':'Sconfitta'):'Campagna abbandonata'}),
      p(!s.outcome?'Nessun vincitore dopo '+V.days(s.day)+'.':won?'Il giorno '+s.outcome.day+' ogni insediamento è di '+V.house(s,me())+'.':'Il giorno '+s.outcome.day+' '+V.house(s,s.outcome.winnerFactionId)+' ha preso il tuo ultimo insediamento.'),
      h('table',{id:'finalStats'},h('tbody',{},row('Giorni',s.outcome?s.outcome.day:s.day),row('Uomini arruolati',t.recruited),row('Battaglie vinte / perse',t.battlesWon+' / '+t.battlesLost),row('Uomini persi / uccisi in combattimento',t.lost+' / '+t.killed),row('Insediamenti presi / ceduti',t.taken+' / '+t.ceded))),
      h('div',{class:'buttons'},button('new','Nuova campagna',{cls:'primary'}),button('look','Guarda la mappa',{cls:'ghost'})));
    show(box);
  }
  function show(d){if(!d.open)d.showModal();}

  // ------------------------------------------------------------------ render, keeping the focus on the same control
  const keyOf=e=>e&&e.dataset&&e.dataset.do?[e.dataset.do,e.dataset.army,e.dataset.region,e.dataset.role,e.dataset.settlement].join('|')+(e.closest('aside')?'a':''):null;
  function render(){
    const s=g.s,f=document.activeElement,key=keyOf(f),id=f&&f.id;
    if(!C.army(s,armyId)||C.army(s,armyId).factionId!==me())armyId=(mine().find(a=>a.regionId===regionId)||mine()[0]||{}).id||null;
    if(!regionId)regionId=(own().find(x=>x.capital)||own()[0]||s.settlements[0]).regionId;
    drawStats();drawMap();drawArmy();drawRegion();
    const line=t=>h('p',{text:t.text,class:t.tone||null});
    $('status').replaceChildren(...lines.map(line));
    $('diary').replaceChildren(...g.diary.map(d=>h('li',{},h('span',{text:'Giorno '+d.day}),h('div',{text:d.text,class:d.tone||null}))));
    $('endDay').textContent=over()?'Esito della campagna':g.pending.length?'Decidi la battaglia':'Fine giornata';
    $('advance').disabled=over()||g.pending.length>0;$('abandon').disabled=over();
    if(key){const e=[...document.querySelectorAll('[data-do]')].find(x=>keyOf(x)===key);if(e&&!e.disabled)e.focus();}else if(id&&$(id)&&f!==$(id))$(id).focus();
    const why=V.closed(g),days=g.home.days;
    $('toSettlement').disabled=!!why;$('homeNote').textContent=why?(why==='game-over'?'':V.reasonText(why)):days?'Giornate che può vivere: '+days.toLocaleString('it-IT',{maximumFractionDigits:1}):'Il suo tempo è fermo: chiudi una giornata.';
    keep();
  }
  function after(r,done){lines=!r.ok?[{text:V.reasonText(r.reason),tone:'bad'}]:done.length?done:lines;render();}
  function give(cmd,one){   // to the whole group; «one»: to the first army of it that may
    const ids=group().map(a=>a.id),to=one?[ids.find(armyId=>!V.refusal(g,{...cmd,armyId}))||ids[0]]:ids,r=V.order(g,...to.map(armyId=>({...cmd,armyId})));
    after(r,r.lines||[]);return r.ok;
  }
  function pass(n){
    const r=V.advance(g,n);
    after(r,r.ok&&!r.stops.length?[{text:n>1?V.days(r.days)+' senza novità.':'Giorno '+g.s.day+': nessuna novità.'}]:r.stops||[]);
    if(g.pending.length){regionId=g.pending[0].regionId;render();drawBattle();}else if(g.s.outcome)drawEnding();
  }
  function decided(outcome){
    const r=V.decide(g,outcome);after(r,r.stops||[]);
    drawBattle(r.ok?r.stops:[{text:V.reasonText(r.reason),tone:'bad'}]);
  }
  // ------------------------------------------------------------------ the game in a frame
  let frame=null;
  const inert=on=>{for(const e of document.querySelectorAll('header,main'))e.inert=on;};
  function openFrame(mode,data){
    if(frame)return;
    for(const d of document.querySelectorAll('dialog[open]'))d.close();   // a dialog would stay above the frame
    Object.assign(page,{visit:null,battle:null},data);
    frame=h('iframe',{id:'frame',title:mode==='battle'?'Battaglia':'Insediamento',src:'../index.html?campaign='+mode});document.body.append(frame);
    inert(true);$('loadingText').textContent=mode==='battle'?'Schiero gli eserciti…':"Apro l'insediamento…";show($('loading'));
  }
  function closeFrame(){
    frame.remove();frame=null;inert(false);
    if($('loading').open)$('loading').close();
  }
  // Left without a result (the wait card, Esc, before the first instant of a battle, an error): nothing happened.
  function giveUp(){
    if(!frame)return;
    closeFrame();render();if(g.pending.length)drawBattle();
  }
  // What the page in the frame may see and call (src/campaign-mode.js).
  const page=window.ConquerCampaignPage={visit:null,battle:null,
    ready(w){$('loading').close();w.focus();},
    leaveSettlement(goods,lived){                       // goods null = the settlement was not saved: the visit never happened
      closeFrame();
      const r=goods?V.leave(g,goods,{save:page.visit.save,lived}):{ok:false,reason:'not-saved'};
      after(r,r.ok&&!r.lines.length?[{text:'Sei tornato dall’insediamento: nessuno scambio.'}]:r.lines||[]);
    },
    battleOver(outcome){if(outcome){closeFrame();decided(outcome);}else giveUp();}   // null = the battle still waits
  };
  function enter(){
    const st=C.settlement(g.s,g.home.id),{food,wood,gold}=st.stock;
    openFrame('settlement',{visit:{day:g.s.day,days:g.home.days,name:st.name,stock:{food,wood,gold},save:{...g.home.save}}});
  }
  function fight(){
    const input=g.pending[0],scene=window.ConquerCampaignCampal.buildScene(input),player=input.attacker.factionId===me()?'attacker':'defender',foe=player==='attacker'?'defender':'attacker';
    const liv=k=>g.s.factions.find(f=>f.id===input[k].factionId).livery;
    openFrame('battle',{battle:{scene,player,foe,title:'Battaglia '+V.ad(V.land(g.s,input.regionId)),liveries:{[player]:liv(player),[foe]:liv(foe)},
      start:host=>window.ConquerCampaignCampal.startBattle(scene,host,{factions:{[player]:'realm',[foe]:'dev_hostile'},player})}});
  }
  $('loading').addEventListener('cancel',giveUp);
  addEventListener('beforeunload',e=>{if(g.s.day>1&&!over())e.preventDefault();});
  const DO={
    region:d=>{regionId=d.region;const a=C.army(g.s,armyId),here=mine().find(x=>x.regionId===regionId);if(!a&&here)armyId=here.id;render();},
    army:d=>{const a=C.army(g.s,d.army);if(a.factionId===me())armyId=a.id;regionId=a.regionId;render();},
    recruit:d=>{const r=V.order(g,{type:'recruit',settlementId:d.settlement,role:d.role});if(r.ok&&!armyId)armyId=r.armyId;after(r,r.lines);},
    march:d=>{const r=V.marchAll(g,group().map(a=>a.id),d.to);after(r,r.lines||[]);},
    halt:()=>give({type:'halt'}),resupply:()=>give({type:'resupply'}),besiege:()=>give({type:'besiege'}),
    withdraw:()=>{   // the engine speaks only when the last besieger leaves
      const a=C.army(g.s,armyId),left=V.armyName(g.s,a)+" lascia l'assedio di "+C.settlementIn(g.s,a.regionId).name+'.',told=g.diary.length;
      if(give({type:'withdraw'})&&g.diary.length===told){lines=[{text:left}];render();}
    },
    assault:()=>{const st=C.settlementIn(g.s,C.army(g.s,armyId).regionId);if(give({type:'assault'},true)){lines=[{text:'Assalto '+V.ad(st.name)+' ordinato: si combatte domani.'}];render();}},
    occupy:()=>{if(give({type:'conquer',mode:'occupy'},true)&&g.s.outcome)drawEnding();},sack:()=>give({type:'conquer',mode:'sack'},true),
    auto:()=>decided(),campal:fight,enter,cancel:giveUp,
    look:(d,b)=>b.closest('dialog').close(),
    continue:()=>{$('battle').close();if(g.pending.length)drawBattle();else if(g.s.outcome)drawEnding();},
    new:()=>{$('ending').close();start();render();}
  };
  document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b&&!b.disabled)DO[b.dataset.do](b.dataset,b);});
  document.addEventListener('change',e=>{if(e.target.id==='together'){together=e.target.checked;render();}if(e.target.id==='goal2'){regionId=e.target.value;render();}});
  $('endDay').addEventListener('click',()=>{if(over())drawEnding();else if(g.pending.length)drawBattle();else pass(1);});
  $('advance').addEventListener('click',()=>pass(10));
  $('abandon').addEventListener('click',()=>{if(window.confirm('Abbandonare la campagna? Non si può riprendere.')){g.left=true;render();drawEnding();}});
  $('mapTitle').textContent=window.ConquerCampaignScenarios.get(g.s.scenarioId).name;
  $('goal').textContent='Vinci quando ogni insediamento è tuo.';
  $('legend').replaceChildren(...g.s.factions.map(f=>h('span',{},h('i',{class:'swatch'+(f.id===me()?'':' foe'),vars:livery(f.id)}),f.name+(f.id===me()?' (tu)':''))),h('span',{text:'★ capitale'}),h('span',{text:'⚑ uomini fermi · ➤ in marcia'}),h('span',{text:'3 g = giorni a piedi'}));
  render();
  if(over())drawEnding();else if(g.pending.length)drawBattle();
})();
