// Browser regression of the campaign page and of its bridge with the settlement (P2-f, #339): march/campaign.html and the game in
// its frame (src/campaign-mode.js). One page, one tab; clicks on the buttons, waits on conditions, battles fought by manual ticks
// at stopped time: nothing depends on the speed of the machine.
// Run: python3 -m http.server 4173 --bind 127.0.0.1 (from the root), then node qa/campaign-browser.mjs
//   CONQUER_QA_URL another address, QA_CHROME another Chromium.
// The saves are compared from the campaign page: inside the frame localStorage is the copy-on-write view of campaign-mode.js.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {chromium} from 'playwright';
const require=createRequire(import.meta.url),C=require('../march/campaign-engine.js'),V=require('../march/campaign-view.js');
const base=process.env.CONQUER_QA_URL||'http://127.0.0.1:4173',KEY='conquer.campaign.v1',LOAD=150000;
const out='output/playwright/campaign';fs.mkdirSync(out,{recursive:true});
const SAVE=fs.readFileSync(new URL('../layouts/TEST.json',import.meta.url),'utf8');
// No Supabase, polygon-clipping or fonts from the network: refused at once, the same on every machine. Not page.route, which
// turns the HTTP cache off and makes every frame a first load.
const nowhere=['esm.sh','fonts.googleapis.com','fonts.gstatic.com'].map(h=>'MAP '+h+' 127.0.0.1:9').join(', ');
const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROME||undefined,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-webgl','--disable-accelerated-2d-canvas','--host-resolver-rules='+nowhere]});
const T0=Date.now(),log=(...a)=>console.log(((Date.now()-T0)/1000).toFixed(1).padStart(6)+' s',...a);
const errors=[];
let page;
try{
  page=await (await browser.newContext({viewport:{width:1366,height:768}})).newPage();
  page.setDefaultTimeout(30000);page.setDefaultNavigationTimeout(LOAD);
  page.on('pageerror',e=>errors.push(String(e.stack||e)));
  page.on('console',m=>{if(m.type()==='error'&&!/net::ERR_|Failed to load resource/.test(m.text()))errors.push(m.text());});
  let asked=0;page.on('dialog',d=>{if(d.type()==='beforeunload')asked++;d.accept().catch(()=>{});});   // a reload in the middle of a game asks

  const stored=()=>page.evaluate(()=>JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
  const game=()=>page.evaluate(k=>JSON.parse(sessionStorage.getItem(k)),KEY);
  const roccalta=g=>g.s.settlements.find(x=>x.id==='roccalta').stock;
  const text=async sel=>(await page.innerText(sel)).replace(/\s+/g,' ').trim();
  async function play(g){                           // the page with this game
    assert.deepEqual(C.validate(g.s),[],'the injected state is valid');
    await page.evaluate(([k,v])=>sessionStorage.setItem(k,v),[KEY,JSON.stringify(g)]);
    await page.reload();
    assert.deepEqual((await game()).s,g.s,'the page plays the injected game');
  }
  // Clicks a button that opens the game, waits until it is ready: the frame.
  async function enter(button){
    await page.click(button);
    const frame=await (await page.waitForSelector('#frame',{state:'attached'})).contentFrame();
    await page.waitForFunction(()=>!document.getElementById('loading').open,null,{timeout:LOAD});
    assert.ok(await page.evaluate(()=>[...document.querySelectorAll('header,main')].every(e=>e.inert)),'the map behind the frame does not answer');
    return frame;
  }
  const closed=()=>page.waitForSelector('#frame',{state:'detached'});
  const stores=f=>f.evaluate(()=>ConquerCampaignMode.stores.read());
  // Ticks the battle by hand, at stopped time, until it is over (or for n ticks): the sentence of the bar.
  const fight=(f,n=3300)=>f.evaluate(async n=>{
    setTimeSpeed(0);const bar=id=>document.getElementById(id);
    for(let i=1;i<=n&&(bar('cb-go').hidden||bar('cb-go').textContent!=='Torna alla campagna');i++){
      ConquerCombat.tick(.1);ConquerCampaignMode.tick(.1);
      if(i%50===0)await new Promise(r=>setTimeout(r));        // lets the page breathe
    }
    return bar('cb-text').textContent;
  },n);

  // ---- B1. the player's saves, before anything
  await page.goto(base+'/march/campaign.html?seed=4');
  await page.evaluate(save=>{
    const put={'conquer.settlement.0.0':save,'conquer.seed.0.0':'12345','conquer.dev':'1','conquer.ui.v2':'1',
      'conquer.pages.main.schema2.settlement.0.0':save,['conquer.journal.'+JSON.parse(save).seed]:'[]'};
    for(const [k,v] of Object.entries(put))localStorage.setItem(k,v);
  },SAVE);
  const saves=await stored(),untouched=async when=>assert.equal(await stored(),saves,'the saves of the player changed: '+when);
  assert.equal(await text('#day'),'1');
  log('B1 page open, saves photographed ('+saves.length+' characters)');
  // Every width: the map stays in its panel, and no button or list lies under something else (it once covered «Marcia»).
  for(const width of [1366,1180,1024,900,851,700,390]){
    await page.setViewportSize({width,height:800});
    const hidden=await page.evaluate(()=>{
      const bad=[],map=document.getElementById('map'),m=map.getBoundingClientRect(),panel=map.closest('.panel'),p=panel.getBoundingClientRect();
      if(m.left<p.left||m.right>p.right-parseFloat(getComputedStyle(panel).paddingRight)+1)bad.push('map '+Math.round(m.width)+' px wide in a panel of '+Math.round(p.width));
      for(const e of document.querySelectorAll('main button,main select')){
        if(!e.offsetParent||map.contains(e))continue;
        e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();
        for(const at of [.1,.5,.9]){const top=document.elementFromPoint(r.left+r.width*at,r.top+r.height/2);if(!e.contains(top)){bad.push(e.textContent.trim().slice(0,30)+' under '+(top?.closest('[id]')?.id||top?.tagName));break;}}
      }
      scrollTo(0,0);return bad;
    });
    assert.deepEqual(hidden,[],'layout at '+width+' px');
  }
  await page.setViewportSize({width:1366,height:768});
  log('B1 PASS: map and buttons at seven widths');

  // ---- B2. what the settlement earns pays a recruitment that was impossible: nothing is credited by the test
  const levy='#regionPanel [data-do=recruit][data-role=levySpear][data-settlement=roccalta]',cost=C.CONFIG.roles.levySpear.cost.gold;
  let g=V.newGame(4);roccalta(g).gold=0;await play(g);
  assert.ok(await page.isDisabled(levy),'no gold, no levies');
  assert.match(await text('#regionPanel tr:has([data-role=levySpear]) .why'),/^Manca l'oro\.$/);
  for(let day=2;day<=4;day++){await page.click('#endDay');assert.equal(await text('#day'),String(day));}
  let f=await enter('#toSettlement');log('B2 settlement open');
  let before=await stores(f);
  assert.equal(await f.evaluate(()=>document.body.classList.contains('ui2')),false,'the classic interface, where the bar shows');
  assert.ok(await f.isVisible('#campaignLeave'));assert.ok(!await f.isVisible('#devTools'),'no DEV tools');
  assert.match(await f.innerText('#campaignDays'),/^Giorno 4 · qui restano 3 giorni$/);
  const start=await f.evaluate(()=>State.clock.day),stopped=()=>f.waitForFunction(()=>State.clock.speed===0,null,{timeout:LOAD});
  for(const when of ['the first time','again']){     // a second press does not pass the limit
    await f.click('[data-speed="100"]');await stopped();
    assert.equal(await f.evaluate(()=>State.clock.day),start+3,'three days, not one more: '+when);
  }
  assert.match(await f.innerText('#campaignDays'),/il tempo è fermo/);
  let after=await stores(f);
  await f.click('#campaignLeave');
  const goods=await f.evaluate(()=>Object.fromEntries(['food','wood','gold','men'].map(k=>[k,document.getElementById('cx-'+k).valueAsNumber])));
  for(const k in goods)assert.equal(goods[k],Math.max(0,after[k]-before[k]),'proposed '+k+': what this visit earned');
  assert.ok(goods.gold>=cost,'three days of the settlement pay for a levy ('+goods.gold+' gold)');
  await page.screenshot({path:out+'/exchange.png'});
  let stock=roccalta(await game());
  await f.click('#cx-go');await closed();
  g=await game();
  assert.deepEqual(roccalta(g),{...stock,food:stock.food+goods.food,wood:stock.wood+goods.wood,gold:goods.gold,population:stock.population+goods.men});
  assert.equal(g.home.days,0,'the days are spent');assert.match(await text('#status'),/Dall'insediamento a Roccalta: .*\d+ oro/);
  assert.ok(await page.isEnabled(levy),'now the levies can be paid');await page.click(levy);
  assert.match(await text('#status'),/Roccalta arruola 20 leve\./);assert.equal(roccalta(await game()).gold,goods.gold-cost);
  await untouched('after a visit of three days');
  log('B2 PASS: '+goods.gold+' gold earned in three days, 20 levies raised');

  // ---- B3, B4. a second visit: the settlement remembers the first; goods in both directions, soldiers of the Barracks
  f=await enter('#toSettlement');before=await stores(f);
  for(const k in goods)assert.equal(before[k],after[k]-goods[k],'the settlement remembers what it gave: '+k);
  await f.evaluate(()=>{for(let i=0;i<5;i++)ConquerSoldiers.recruit();});
  after=await stores(f);assert.equal(after.men,before.men+5);assert.equal(after.gold,before.gold-75,'enlisted at 15 gold each');
  await f.click('#campaignLeave');
  await f.fill('#cx-gold',String(after.gold+1));await f.click('#cx-go');
  assert.ok(await f.isVisible('#campaignExchange'),'more than there is: the form refuses');
  await f.fill('#cx-gold','0');await f.fill('#cx-food',String(-roccalta(await game()).food-1));await f.click('#cx-go');
  assert.ok(await f.isVisible('#campaignExchange'),'more than the capital has: the form refuses');
  await f.press('#cx-stay',' ');assert.equal(await f.evaluate(()=>State.clock.speed),0,'the shortcuts of the game sleep behind the form');
  await f.click('#campaignLeave');
  const swap={food:-500,wood:3,gold:100,men:5};
  for(const k in swap)await f.fill('#cx-'+k,String(swap[k]));
  stock=roccalta(await game());
  await f.click('#cx-go');await closed();
  g=await game();
  assert.deepEqual(roccalta(g),{...stock,food:stock.food-500,wood:stock.wood+3,gold:stock.gold+100,population:stock.population+5});
  assert.match(await text('#status'),/Dall'insediamento a Roccalta: 3 legno, 100 oro e 5 uomini\. Da Roccalta all'insediamento: 500 cibo\./);
  log('B3 PASS: goods in both directions');
  await page.click('#endDay');g=await game();f=await enter('#toSettlement');
  assert.equal(await f.innerText('#campaignDays'),'Giorno 5 · qui resta 1 giorno');
  const have=await stores(f);
  for(const k in swap)assert.equal(have[k],after[k]-swap[k],'third visit: '+k);
  await f.evaluate(()=>{ConquerSoldiers.recruit();ConquerEconomy.state().castle.wood+=50;saveLocal();});
  await page.reload();
  assert.deepEqual(await game(),g,'a reload during a visit: the visit never happened');assert.equal(await page.locator('#frame').count(),0);
  await untouched('after the exchanges and a reload in a visit');
  log('B4 a reload cancels the visit');
  // a visit is a transaction: it ends well, or nothing of it stays; a reload of the frame alone goes on with the same visit
  f=await enter('#toSettlement');
  await f.evaluate(()=>{State.clock.day+=.5;ConquerSoldiers.recruit();ConquerEconomy.state().castle.wood+=50;saveLocal();});
  await f.evaluate(()=>{window.old=true;location.reload();});await page.waitForFunction(()=>{const w=document.getElementById('frame').contentWindow;return !w.old&&w.document.getElementById('campaignLeave');},null,{timeout:LOAD});
  assert.equal(await f.innerText('#campaignDays'),'Giorno 5 · qui restano 0,5 giorni','the same visit, with the same limit');
  assert.equal((await stores(f)).wood,have.wood+50);
  await f.evaluate(()=>{State.loadFailed={seed:State.seed};});await f.click('#campaignLeave');await f.fill('#cx-wood','40');await f.click('#cx-go');await closed();   // the save fails now
  assert.match(await text('#status'),/^La visita è annullata: .*Non è cambiato nulla\.$/);await page.click('.region[data-region=pratolungo]');
  assert.deepEqual(await game(),g,'not saved: no goods, no day spent, no change in the settlement');
  f=await enter('#toSettlement');assert.deepEqual(await stores(f),have,'the next visit finds the settlement as it was');
  // a village founded in the campaign keeps what it is born with: else clearing the land would coin 700 gold each time
  const born=await f.evaluate(()=>{
    const well=State.structures.find(s=>s.id===State.village.wellId);document.getElementById('clearBtn').click();const cleared=!State.village.founded;
    State.structures.push({...well,id:'qa-well'});openVillageModal(State.structures[0]);document.getElementById('villageNameInput').value='Nuova';document.getElementById('confirmVillageBtn').click();
    return cleared&&State.village.founded&&ConquerCampaignMode.stores.read();
  });
  assert.ok(born.gold>0&&born.wood>0);await f.evaluate(()=>{ConquerEconomy.state().castleGold+=7;});await f.click('#campaignLeave');
  assert.deepEqual(await f.evaluate(()=>['food','wood','gold'].map(k=>document.getElementById('cx-'+k)).map(e=>[+e.max,+e.value])),[[0,0],[0,0],[7,7]],'only what is above the founding stock may leave');
  await f.click('#cx-go');await closed();assert.equal(await text('#status'),"Dall'insediamento a Roccalta: 7 oro.");
  await untouched('after a visit that failed and a new village');
  log('B4 PASS: a visit ends well or it never happened');

  // ---- B5. a battle on the field: two hosts of ours march on the enemy, he waits in Guadonero
  const meeting=()=>{
    const g=V.newGame(1),ours=C.army(g.s,'azure-host'),foe=C.army(g.s,'crimson-host');
    ours.regionId='pratolungo';for(const r of ours.regiments)r.men*=2;ours.provisions=C.provisionCapacity(g.s,ours);foe.regionId='guadonero';
    V.order(g,{type:'march',armyId:ours.id,to:'guadonero'});ours.order.progress=C.legCost(g.s,'pratolungo','guadonero')-1;
    return g;
  };
  const waiting=async when=>{
    assert.equal((await game()).pending.length,1,'the battle still waits: '+when);assert.equal(await page.locator('#frame').count(),0,when);
    assert.ok(await page.isVisible('#battle [data-do=campal]'),'its dialog is open again: '+when);
  };
  await play(meeting());await page.click('#endDay');
  assert.match(await text('#battle'),/Battaglia a Guadonero.*palude.*In automatico.*Sul campo comandi tu\. Il terreno e il tempo non contano/);
  const chance=V.oddsText(V.odds((await game()).pending[0],'attacker'));
  assert.ok((await text('#battle')).includes('In automatico '+chance+'. Se perdi ripieghi a Pratolungo.'),'the odds and the way back are ours: '+chance);
  await waiting('at first');await page.screenshot({path:out+'/battle-dialog.png'});await page.reload();await waiting('after a reload');
  await page.click('[data-do=campal]');await page.click('#loading [data-do=cancel]');await waiting('given up while the field loads');
  await page.click('[data-do=campal]');await page.keyboard.press('Escape');await waiting('given up with Esc');
  f=await enter('[data-do=campal]');
  const field=await f.evaluate(()=>({structures:State.structures.length,engines:ConquerFieldArtillery.dynamicMeshes?.()?.length||0,speed:State.clock.speed,
    ours:ConquerCombat.units().length,foes:ConquerCombat.enemy().length,woods:State.environment.length,hills:State.relief.hills.length,waves:ConquerCombat.threatState().lastDay,
    arms:State.heraldry.c1,inside:(l=>{const r=document.getElementById('c').getBoundingClientRect(),x=l.map(p=>p.x/r.width),y=l.map(p=>p.y/r.height);return Math.min(...x,...y)>0&&Math.max(...x,...y)<1&&Math.max(...x)-Math.min(...x)>.25;})(ConquerCombat.units().concat(ConquerCombat.enemy()).map(u=>w2s(u))),
    weather:currentWeather().kind,season:State.season,light:State.daylightOverride,
    // the weather of the settlement never reaches the battle (PR #375, #376): checked as soon as these functions exist
    combat:typeof weatherCombat==='function'?weatherCombat():null,ground:typeof weatherGroundFactor==='function'?weatherGroundFactor(true):1,
    wet:typeof weatherGroundWet==='function'?weatherGroundWet():false,wind:typeof weatherFireWind==='function'?weatherFireWind():1}));
  const {ours,foes,combat,...ground}=field,{attacker,defender}=(await game()).pending[0],men=k=>k.armies.reduce((n,a)=>n+a.regiments.reduce((m,r)=>m+r.men,0),0);
  assert.deepEqual(ground,{structures:1,engines:0,speed:0,woods:0,hills:0,waves:1e9,arms:V.newGame(1).s.factions.find(x=>x.id==='azure').livery.main,inside:true,weather:'sun',season:'summer',light:'day',ground:1,wet:false,wind:1},'an empty field, by day, in the sun, both armies in sight and not two dots');
  if(combat)assert.deepEqual(combat,{sight:1,range:0,aim:0},'neutral weather for the soldiers');
  assert.deepEqual([ours,foes],[men(attacker),men(defender)],'our men are the ones the player commands');
  for(const hidden of ['#devTools','[data-weather-override=rain]','[data-speed="100"]','header'])assert.ok(!await f.isVisible(hidden),hidden+' is not for a battle');
  await f.evaluate(()=>selectStructure(State.structures[0]));await page.keyboard.press('Delete');       // the well of the field: it would take both armies with it
  assert.deepEqual(await f.evaluate(()=>[State.structures.length,ConquerCombat.units().length,ConquerCombat.enemy().length]),[1,ours,foes]);assert.ok(!await f.isVisible('#functionPanel'));
  await page.screenshot({path:out+'/battle-start.png'});
  await f.click('#cb-leave');await closed();await waiting('left before the first instant');
  log('B5 given up three times: the battle waits');
  f=await enter('[data-do=campal]');
  assert.match(await f.evaluate(()=>{window.__conquerCombatSuspended=true;ConquerCampaignMode.tick(.1);return document.getElementById('cb-text').textContent;}),/interrotta per un errore/);
  assert.match(errors.pop()||'',/CONQUER_CAMPAIGN_BATTLE_ERROR/);
  await f.click('#cb-go');await closed();await waiting('after an error');
  log('B5 an error leaves the battle to decide');
  f=await enter('[data-do=campal]');await f.click('#cb-captains');await f.click('#cb-go');       // «Comincia»: the clock of the game
  await f.waitForFunction(()=>document.getElementById('cb-leave').textContent==='Ritirata',null,{timeout:LOAD});
  const end=await fight(f);assert.match(end,/^(Vittoria!|Sconfitta\.)$/,'two armies that attack do not wait for the night');
  assert.equal(await f.evaluate(()=>currentWeather().kind),'sun','neutral to the end');
  await page.screenshot({path:out+'/battle-end.png'});await f.click('#cb-go');await closed();
  const result=await text('#battle');assert.match(result,/La battaglia è finita/);
  assert.match(result,end==='Vittoria!'?/Vittoria a Guadonero/:/Sconfitta a Guadonero/);
  await page.click('[data-do=continue]');g=await game();
  let fought=g.s.events.find(e=>e.type==='battle-resolved');
  assert.equal(g.pending.length,0);assert.deepEqual([fought.attackerMen,fought.defenderMen],[ours,foes]);
  assert.equal(fought.winner,end==='Vittoria!'?'attacker':'defender');
  assert.ok(fought.attackerLosses>0&&fought.defenderLosses>0,'both sides fought');
  assert.equal(C.armyMen(C.army(g.s,'azure-host')||{regiments:[]}),ours-fought.attackerLosses,'the dead of the field are dead on the map');
  log('B5 fought: '+result);
  // the enemy attacks: the player leads the defenders, then gives up
  g=V.newGame(1);for(const id of ['azure-host','crimson-host']){const a=C.army(g.s,id);a.regionId='pratolungo';a.provisions=C.provisionCapacity(g.s,a);}
  for(const r of C.army(g.s,'crimson-host').regiments)r.men*=2;
  await play(g);await page.click('#endDay');const attack=(await game()).pending[0];assert.deepEqual([attack.attacker.factionId,attack.defender.factionId],['crimson','azure']);
  assert.ok((await text('#battle')).includes('In automatico '+V.oddsText(V.odds(attack,'defender'))+'.'));f=await enter('[data-do=campal]');
  assert.deepEqual(await f.evaluate(()=>[ConquerCombat.units().length,ConquerCombat.enemy().length]),[men(attack.defender),men(attack.attacker)],'he commands the defenders');
  await fight(f,10);assert.equal(await f.innerText('#cb-leave'),'Ritirata');await f.click('#cb-leave');assert.ok(await f.evaluate(()=>State.clock.speed)>0,'the time runs, or the retreat would never end');
  assert.equal(await fight(f),'Sconfitta.');await f.click('#cb-go');await closed();
  assert.match(await text('#battle'),/Sconfitta a Pratolungo: perdi \d+ uomin.*Ripieghi a Selvascura/);await page.click('[data-do=continue]');
  g=await game();fought=g.s.events.find(e=>e.type==='battle-resolved');
  assert.equal(fought.winner,'attacker');assert.equal(C.army(g.s,'azure-host').regionId,'selvascura');
  await untouched('after the battles');
  log('B5 PASS: a retreat costs '+fought.defenderLosses+' men');

  // ---- B6. the other controls of the map, each on a game made for it
  await play(meeting());await page.click('#endDay');await page.click('#battle [data-do=look]');await page.click('#abandon');
  assert.equal(await text('#endingTitle'),'Campagna abbandonata');await page.reload();
  assert.ok(await page.isVisible('#ending')&&!await page.isVisible('#battle'),'given up: its battle is not offered any more');assert.ok(await page.isDisabled('#toSettlement'));
  await page.click('#ending [data-do=new]');assert.equal(await text('#day'),'1');g=await game();assert.deepEqual([g.left,g.pending.length,g.diary.length],[undefined,0,1]);
  await page.goto(base+'/march/campaign.html?new&seed=5');await page.click('#endDay');await page.reload();g=await game();assert.deepEqual([g.s.rng.seed,g.s.day],[5,2],'?new starts one game, not one at every reload');
  const notice=await text('#notice');await page.evaluate(()=>{window.set=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new Error('full');};});await page.click('#endDay');
  assert.match(await text('#notice'),/^Questa partita non sopravvive a un ricaricamento/);await page.evaluate(()=>{Storage.prototype.setItem=window.set;});await page.click('#endDay');assert.equal(await text('#notice'),notice);
  // the capital besieged: nobody enters
  const siege=(s,town,stage)=>{C.settlement(s,town).siege={factionId:'crimson',stage,startedDay:1,hungryDays:0,garrisonMorale:100,assaultOrdered:false,assaultSeed:null};const a=C.army(s,'crimson-host');a.regionId=C.settlement(s,town).regionId;a.order={type:'siege',settlementId:town};};
  g=V.newGame(1);C.army(g.s,'azure-host').regionId='selvascura';siege(g.s,'roccalta','blockade');await play(g);
  assert.ok(await page.isDisabled('#toSettlement'));assert.equal(await text('#homeNote'),V.reasonText('besieged'));assert.match(await text('.region[data-region=altopiano]'),/SOTTO ASSEDIO/);
  // two hosts of ours before a town that has fallen: one leaves, the other sacks it
  g=V.newGame(1);C.army(g.s,'azure-host').regionId='guadonero';const second=V.order(g,{type:'recruit',settlementId:'roccalta',role:'levySpear'}).armyId;
  for(const id of [second,'azure-host']){const a=C.army(g.s,id);a.regionId='guadonero';a.provisions=C.provisionCapacity(g.s,a);assert.ok(V.order(g,{type:'besiege',armyId:id}).ok);}
  C.settlement(g.s,'torreguado').siege.stage='surrendered';await play(g);
  await page.click('.pick[data-army='+second+']');assert.ok(await page.isChecked('#together'),'together, unless he says otherwise');await page.uncheck('#together');
  await page.click('#armyPanel [data-do=withdraw]');assert.equal(await text('#status'),"Esercito di Roccalta lascia l'assedio di Torre del Guado.");
  assert.deepEqual((await game()).s.armies.filter(a=>a.factionId==='azure').map(a=>!!a.order),[true,false]);
  await page.click('.pick[data-army=azure-host]');await page.click('#armyPanel [data-do=sack]');
  assert.match(await text('#status'),/^Saccheggi Torre del Guado: .* e 1 cavallo, portati a Borgo dei Prati\. Le mura restano al nemico\.$/);assert.equal(C.settlement((await game()).s,'torreguado').factionId,'crimson');
  // the last town falls while we besiege one of theirs, and that region is on the panel
  g=V.newGame(1);for(const id of ['borgoprati','castagneto'])C.transferSettlement(g.s,id,'crimson');
  C.army(g.s,'azure-host').regionId='collerosso';assert.ok(V.order(g,{type:'besiege',armyId:'azure-host'}).ok);siege(g.s,'roccalta','surrendered');await play(g);
  await page.click('.region[data-region=collerosso]');assert.ok(await page.isVisible('#forecast'));await page.click('#endDay');
  assert.equal(await text('#endingTitle'),'Sconfitta');assert.equal(await text('#held'),'0 di 6');assert.match(await text('#status'),/Il nemico occupa Roccalta/);assert.ok((await game()).s.outcome,'the defeat is kept');
  await page.click('#ending [data-do=look]');await page.click('.region[data-region=collerosso]');assert.equal(await page.locator('#forecast').count(),0);
  // too many regiments for the field
  g=meeting();C.army(g.s,'azure-host').regiments=Array.from({length:170},(_,i)=>({id:'reg-x'+i,role:'infantry',men:1}));await play(g);await page.click('#endDay');
  assert.ok(await page.isDisabled('[data-do=campal]')&&await page.isEnabled('[data-do=auto]'));assert.match(await text('#battle'),/Troppi reggimenti per il campo/);
  log('B6 the other controls of the map');

  // ---- a whole game, clicks only, to the victory. A host seven times as big against a house without reserves: the test proves
  // that the page brings a game to its end, not that the game is easy.
  g=V.newGame(1);
  const host=C.army(g.s,'azure-host');for(const r of host.regiments)r.men*=7;host.provisions=C.provisionCapacity(g.s,host);
  for(const t of g.s.settlements)if(t.factionId===g.foe)Object.assign(t.stock,{population:0,gold:0});
  await play(g);
  let clicks=0;const click=async sel=>{clicks++;await page.click(sel);},panel=v=>'#armyPanel [data-do='+v+']:not(:disabled)';
  while(!await page.isVisible('#ending')){
    assert.ok(clicks<200,'no victory after '+clicks+' clicks, day '+await text('#day'));
    if(await page.isVisible('#battle')){await click(await page.locator('[data-do=auto]').count()?'[data-do=auto]':'[data-do=continue]');continue;}
    const does=v=>page.locator(panel(v)).count();
    let verb=null;for(const v of ['occupy','assault','besiege'])if(!verb&&await does(v))verb=v;
    if(verb){await click(panel(verb));continue;}
    if(!await does('halt')&&!await does('withdraw')){
      const goal=await page.evaluate(()=>['guadonero','montevetta','collerosso','pratolungo','selvascura','altopiano'].find(r=>document.querySelector('.region.foe[data-region='+r+']')));
      if(goal){await click('.region[data-region='+goal+']');if(await does('march'))await click(panel('march'));}
    }
    if(await page.isEnabled('#advance'))await click('#advance');
  }
  assert.equal(await text('#endingTitle'),'Vittoria');assert.equal(await text('#held'),'6 di 6');
  await page.screenshot({path:out+'/victory.png'});g=await game();
  assert.deepEqual(await page.$$eval('#finalStats td:last-child',l=>l.map(x=>x.textContent)),[g.s.outcome.day,g.stats.recruited,g.stats.battlesWon+' / '+g.stats.battlesLost,g.stats.lost+' / '+g.stats.killed,g.stats.taken+' / '+g.stats.ceded].map(String));
  assert.equal(await page.locator('#diary li').count(),g.diary.length);
  assert.deepEqual([g.s.outcome.winnerFactionId,g.stats.taken-g.stats.ceded],['azure',3]);assert.deepEqual(C.validate(g.s),[]);
  await page.click('#ending [data-do=look]');
  assert.equal(await text('#endDay'),'Esito della campagna');assert.ok(await page.isDisabled('#toSettlement'));
  log('B6 PASS: victory on day '+g.s.outcome.day+', '+clicks+' clicks');

  // ---- B7. a phone; the game page opened by hand; the saves are what they were
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth)<=390,'no horizontal scroll at 390 px');assert.ok(asked>0,'a reload in the middle of a game asks');
  await page.screenshot({path:out+'/phone.png'});await page.setViewportSize({width:1366,height:768});
  await page.goto(base+'/index.html?campaign=settlement');
  for(let i=0;i<2;i++)await page.keyboard.press('Escape');
  await page.waitForFunction(()=>document.getElementById('campaignBar').open);assert.equal(await text('#campaignBar'),'Questa pagina si apre dalla campagna. Vai alla campagna');
  assert.equal(await page.evaluate(()=>{const ok=saveLocal();localStorage.setItem('conquer.seed.0.0','9');localStorage.removeItem('conquer.dev');localStorage.direct='x';return ok;}),true);
  await page.click('#campaignBar a');await page.waitForSelector('#endDay');
  assert.equal(await text('#endingTitle'),'Vittoria','the game of this tab is still there');
  await untouched('after the game page opened by hand');
  // a save the game cannot read: the visit ends at once, before he builds what nobody would keep
  await page.goto(base+'/march/campaign.html?new');await page.evaluate(()=>localStorage.setItem('conquer.settlement.0.0','{"schema":2,'));const broken=await stored();
  await page.click('#toSettlement');await page.waitForFunction(()=>/annullata/.test(document.getElementById('status').textContent),null,{timeout:LOAD});await closed();
  assert.equal(await page.locator('dialog[open]').count(),0);assert.equal(await stored(),broken,'an unreadable save stays as it is');
  assert.deepEqual(errors,[],'page errors');
  log('B7 PASS. PASS campaign page: bridge, exchange, battles, victory; the saves of the player never change.');
}catch(e){
  if(errors.length)console.error('page errors:',errors);
  await page?.screenshot({path:out+'/failure.png'}).catch(()=>{});
  throw e;
}finally{await browser.close();}
