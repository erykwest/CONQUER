'use strict';
// CAMPAIGN (#339): index.html?campaign=settlement|battle, the game in a frame of march/campaign.html (its page object is
// window.parent.ConquerCampaignPage). Loaded before every script that may touch the storage. Without the parameter it does nothing.
//   settlement  the player's settlement as the campaign knows it: the first time a copy of his local save
//   battle      an empty field and one CAMPAL battle of the campaign (docs/campaign.md, «Uso da #339»)
// Nothing here can write the player's saves: localStorage is replaced, for this page only, by a copy-on-write view. Reads fall
// through to the real one; every write (autosave, new map, seed, journal, backups, settings) stays in an object of the campaign
// page, or of this page for a battle. The game needs no other guard. There is no cloud client (index.html).
(function(){
  const mode=new URLSearchParams(location.search).get('campaign');
  if(!mode)return;
  window.__CONQUER_CAMPAIGN__=mode;
  let page=null;
  try{if(window.parent!==window)page=window.parent.ConquerCampaignPage||null}catch{}
  const visit=mode==='settlement'&&page?page.visit:null,real=window.localStorage,own=visit?visit.save:{},has=k=>Object.hasOwn(own,k);
  own['conquer.dev']=own['conquer.ui.v2']=null;                 // no DEV floor of goods; the classic interface: v2 hides the header, our bar with it
  if(!visit)for(const k of Object.keys(real))if(k.endsWith('settlement.0.0'))own[k]=null;   // a battle starts on empty land
  const view={getItem:k=>has(k)?own[k]:real.getItem(k),setItem(k,v){own[k]=String(v)},removeItem(k){own[k]=null},key:i=>real.key(i),get length(){return real.length}};
  try{Object.defineProperty(window,'localStorage',{configurable:true,value:view})}catch{}
  if(window.localStorage!==view){window.stop();throw new Error('campaign: this browser cannot protect the saves')}   // no script after this one loads
  const $=id=>document.getElementById(id);
  const FOUNDING='conquer.campaign.founding';                   // in «own»: what the village had when it was founded in the campaign
  let battle=null,limitDay=Infinity;

  function add(tag,id,html){const e=document.createElement(tag);e.id=id;e.innerHTML=html;document.body.append(e);return e}
  function bar(html){
    const b=add('div','campaignBar',html);
    // in the settlement it takes the place of the links to the other pages, that would open inside the frame (hidden below)
    if(mode==='settlement')document.querySelector('header a').before(b);
    add('style','campaignCss','body>#campaignBar{position:fixed;left:50%;top:84px;transform:translateX(-50%);z-index:60;width:max-content;max-width:94vw}#campaignBar{display:flex;gap:12px;align-items:center}'+
      'header #campaignBar{flex:none;font-size:13px;white-space:nowrap}@media(max-width:700px){header .brand{display:none}}body>#campaignBar,#campaignExchange{background:#17201bf2;border:1px solid #695a40;border-radius:5px;padding:8px 14px;color:#efe4cf;font:14px/1.4 system-ui,sans-serif}'+
      '#campaignBar button,#campaignExchange button{background:#6e633d;border:1px solid #c7aa67;color:#f3eedc;padding:7px 11px;border-radius:3px;cursor:pointer;font:inherit}'+
      '#campaignBar .warn{background:#563c34;border-color:#b17e6b}#campaignBar [hidden]{display:none}#campaignExchange{padding:18px;width:min(520px,92vw)}#campaignExchange td{padding:4px 10px 4px 0}'+
      '#campaignExchange input{width:7em;font:inherit;background:#263229;color:inherit;border:1px solid #809074;padding:5px}header a,header .sub,#saveBtn,#saveState,#loginBtn,#devTools{display:none!important}'+
      'body.campaign-battle #builder,body.campaign-battle #dayLabel,body.campaign-battle #functionPanel,body.campaign-battle [data-speed="100"],body.campaign-battle header{display:none}');
    return b;
  }

  // Opened by hand: the game behind has nowhere to keep anything, only the way to the campaign shows.
  function alone(){
    const d=add('dialog','campaignBar','<p>Questa pagina si apre dalla campagna. <a href="./march/campaign.html">Vai alla campagna</a></p>');
    d.style.cssText='position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;box-sizing:border-box;border:0;padding:18vh 20px;text-align:center;background:#101714;color:#efe4cf;font:16px/1.5 system-ui,sans-serif';
    d.querySelector('a').style.color='#d6b978';d.onclose=()=>d.showModal();d.showModal();       // Esc closes a dialog, whatever «cancel» answers
  }

  // ---- settlement -------------------------------------------------------------------------------------------------
  // What the settlement has: whole units, the decimals stay home. men = the free soldiers of the Barracks (D-MIL-RES-261109).
  const LABEL={food:'Cibo',wood:'Legno',gold:'Oro',men:'Soldati liberi della Caserma'};
  const stores={
    read(){
      if(!State.village?.founded)return {food:0,wood:0,gold:0,men:0};
      const e=ConquerEconomy.state(),n=v=>Math.max(0,Math.floor(Number(v)||0));
      return {food:n(e.castle.food),wood:n(e.castle.wood),gold:n(e.castleGold),men:n(ConquerSoldiers.free())};
    },
    // + leaves the settlement, - comes in. Men stay residents, on the pay roll and off work: the reserve of the Barracks.
    take(g){
      const e=ConquerEconomy.state();
      if(g.men&&!ConquerSoldiers.reserveExpedition(g.men))return false;
      e.castle.food-=g.food;e.castle.wood-=g.wood;e.castleGold-=g.gold;ConquerEconomy.syncBuilderResources();return true;
    }
  };
  function openSettlement(){
    // a reload of the frame is the same visit: what it had and how long it may live are kept by the campaign page
    const start=visit.start??={day:State.clock.day,have:stores.read()};
    // That stock never leaves: the village lives on it, and clearing the land to found again would coin it each time.
    $('confirmVillageBtn').addEventListener('click',()=>{if(State.village?.founded)own[FOUNDING]=JSON.stringify(stores.read())});
    limitDay=start.day+visit.days;
    const b=bar('<span id="campaignDays"></span><button type="button" id="campaignLeave">Torna alla campagna</button>');
    b.querySelector('button').onclick=()=>{setTimeSpeed(0);exchange(start)};
    daysLeft();
  }
  function daysLeft(){
    const n=(limitDay-State.clock.day).toLocaleString('it-IT',{maximumFractionDigits:1});
    $('campaignDays').textContent='Giorno '+visit.day+' · qui '+(limitDay<=State.clock.day?'il tempo è fermo':n==='1'?'resta 1 giorno':'restano '+n+' giorni');
  }
  function exchange(start){
    const kept=JSON.parse(own[FOUNDING]||'null'),have=stores.read(),founded=!!State.village?.founded,row=k=>{
      const min=k==='men'?0:-visit.stock[k],max=Math.max(0,have[k]-(kept?kept[k]:0)),gain=Math.max(0,Math.min(max,have[k]-start.have[k]));
      return '<tr><td><label for="cx-'+k+'">'+LABEL[k]+'</label></td><td>'+have[k]+(k==='men'?'':' qui, '+visit.stock[k]+' a '+visit.name)+'</td><td><input type="number" required step="1" id="cx-'+k+'" min="'+min+'" max="'+max+'" value="'+gain+'"></td></tr>'};
    $('campaignExchange')?.remove();
    const d=add('dialog','campaignExchange','<form><h2>Che cosa mandi a '+visit.name+'?</h2>'+(founded?'<p>Proposto: ciò che hai guadagnato in questa visita. Un numero negativo porta merci da '+visit.name+' a qui.</p><table>'+
      Object.keys(LABEL).map(row).join('')+'</table>'+(kept?'<p>Le scorte di fondazione restano nel villaggio: '+kept.food+' cibo, '+kept.wood+' legno e '+kept.gold+' oro.</p>':'')+'<p>Gli uomini mandati e non arruolati mangiano se la città è assediata.</p>':'<p>Qui non c’è ancora un insediamento: non c’è nulla da mandare.</p>')+
      '<p><button type="submit" id="cx-go">Torna alla campagna</button> <button type="button" id="cx-stay">Resta qui</button></p></form>');
    d.onkeydown=e=>e.stopPropagation();                         // the shortcuts of the game: Space would start the time again
    $('cx-stay').onclick=()=>d.close();
    d.querySelector('form').onsubmit=e=>{
      e.preventDefault();
      const goods=Object.fromEntries(Object.keys(LABEL).map(k=>[k,founded?$('cx-'+k).valueAsNumber:0]));
      const done=(!founded||stores.take(goods))&&saveLocal()===true;
      page.leaveSettlement(done?goods:null,Math.max(0,State.clock.day-start.day));
    };
    d.showModal();
  }

  // ---- battle -----------------------------------------------------------------------------------------------------
  // What ConquerCampalBattle.build (src/dev-campal-battle.js) does to the session, without its regiments.
  function clearField(units,enemy){
    setTimeSpeed(0);State.clock.day=20.45;
    State.daylightOverride=State.seasonOverride=State.weatherOverride=null;
    setLightOverride('day');setSeason('summer');setWeatherOverride('sun');   // the setters also drop the weather caches
    State.biome='test';State.environment=[];State.relief={hills:[],seed:12345};clearReliefBandCache();
    State.fire=State.siege=null;State.selectedId=null;
    State.village={...State.village,founded:true,wellId:'battle-well',nextGrowthDay:1e9};
    State.structures=[{id:'battle-well',type:'well',x:20,y:20}];
    ConquerSiege.restore(null);ConquerFormationGame.reset();
    ConquerCombat.restore({version:2,units,enemy,zones:false,strokes:[],storms:[],wolvesSpawnedFor:State.seed+':battle-well:packs-v3'});
    ConquerCombat.threatState().lastDay=1e9;      // no random waves
    ConquerCombat.replay.setView({all:true});       // an open field: both armies in sight
    ConquerWallWalk.invalidate();invalidateNavigation();invalidateSceneCache();
  }
  function camera(scene){
    // the longest line of the two armies fits the window
    const xs=scene.blocks.map(b=>w2sRaw({x:b.x,y:b.y})),span=Math.max(...xs.map(p=>p.x))-Math.min(...xs.map(p=>p.x));
    const rect=wrap.getBoundingClientRect();State.view.scale=Math.max(.7,Math.min(1.6,State.view.scale*rect.width*.6/(span||1)));
    for(let i=0;i<4;i++){const p=w2s({x:100,y:100},0);State.view.x+=rect.width/2-p.x;State.view.y+=rect.height/2-p.y}
  }
  function openBattle(){
    const {scene,start,player,foe,liveries,title}=page.battle;
    document.body.classList.add('campaign-battle');
    // the well the field needs can be clicked: its inspector is hidden, and Delete would remove it with both armies
    addEventListener('keydown',e=>{if(e.key==='Delete')e.stopImmediatePropagation()},true);
    clearField(scene.units[player],scene.units[foe]);
    State.heraldry={...State.heraldry,c1:liveries[player].main,c2:liveries[player].alt};window.__conquerHeraldryCanvas?.invalidate();
    ConquerCombatRules.configureFactions({realm:{livery:liveries[player]},dev_hostile:{livery:liveries[foe]}});
    const running=start({formations:ConquerFormationGame,rules:ConquerCombatRules,units:()=>ConquerCombat.units().concat(ConquerCombat.enemy())});
    camera(scene);draw();
    bar('<span id="cb-text"></span><button type="button" id="cb-go">Comincia</button><button type="button" id="cb-captains">Ai capitani: all\'attacco</button><button type="button" class="warn" id="cb-leave">Torna alla mappa</button>');
    battle={running,player,foe,title,at:0,started:false};status(title);
    $('cb-go').onclick=()=>setTimeSpeed(1);
    // The orders of the player's side to the same AI that leads the enemy; any order by hand still wins on its regiment.
    $('cb-captains').onclick=e=>{ConquerFormationGame.ai().setDoctrine('realm','attack');e.target.hidden=true};
    // Before the first instant nothing happened. After it he gives up: his regiments leave the field, the referee of the adapter
    // sees it and closes the battle like any other.
    $('cb-leave').onclick=e=>{
      if(!battle.started)return page.battleOver(null);
      for(const b of scene.blocks){const r=b.side===player&&ConquerFormationGame.engine().get(b.id);if(r&&!r.routed)ConquerFormationGame.engine().rout(b.id,'withdraw')}
      e.target.hidden=true;$('cb-captains').hidden=true;if(State.clock.speed<=0)setTimeSpeed(1)};
    show();
  }
  function show(){
    const v=battle.running.status();
    $('cb-text').textContent=battle.title+' · '+Math.floor(v.time/60)+':'+String(Math.floor(v.time%60)).padStart(2,'0')+' · nei ranghi '+v.ranks[battle.player]+' contro '+v.ranks[battle.foe];
  }
  function finish(outcome){                                       // null = an error: the battle still waits on the map
    const b=battle;battle=null;setTimeSpeed(0);
    $('cb-text').textContent=!outcome?'La battaglia si è interrotta per un errore. Sulla mappa puoi rifarla o risolverla in automatico.':!outcome.winner?'Scende la notte: nessuno ha vinto. Domani si combatte ancora.':outcome.winner===b.player?'Vittoria!':'Sconfitta.';
    $('cb-leave').hidden=$('cb-captains').hidden=true;$('cb-go').hidden=false;$('cb-go').textContent='Torna alla campagna';$('cb-go').onclick=()=>page.battleOver(outcome);
  }

  // Called by the simulation frame (src/settlement-app-simulation.js) after the combat tick, with the seconds that tick advanced.
  function tick(dt){
    if(battle){
      try{
        if(window.__conquerCombatSuspended)throw new Error('combat suspended');
        if(!battle.started){battle.started=true;$('cb-go').hidden=true;$('cb-leave').textContent='Ritirata'}
        if(battle.running.step(dt))return finish(battle.running.outcome());
        if((battle.at+=dt)>=.5){battle.at=0;show()}
      }catch(err){console.error('CONQUER_CAMPAIGN_BATTLE_ERROR',err);finish(null)}
    }else if(State.clock.day>=limitDay){
      State.clock.day=limitDay;setTimeSpeed(0);daysLeft();
      status('L’insediamento ha vissuto tutte le giornate della campagna: torna sulla mappa e chiudine altre.');
    }else if(visit&&(tick.at=(tick.at||0)+dt)>=.5){tick.at=0;daysLeft()}
  }
  window.ConquerCampaignMode={tick,stores};
  // The game is complete (classic scripts and the interface module) at DOMContentLoaded.
  document.addEventListener('DOMContentLoaded',()=>{
    if(window.__CONQUER_SCRIPT_LOAD_FAILURES__?.length)return;      // the wait card of the campaign page still offers the way back
    if(!page||!(mode==='battle'?page.battle:visit)){alone();return}
    if(mode!=='battle'&&saveBlocked()){page.leaveSettlement(null,0);return}   // his save cannot be read: whatever he did here would be lost
    if(mode==='battle')openBattle();else openSettlement();
    page.ready(window);
  });
})();
