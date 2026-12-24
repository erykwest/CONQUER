'use strict';
// Reverse siege (/assedio, ATTACK-261117) end to end in headless Chrome: the page seeds its own slot
// with layouts/TEST.json (Portoreale), the player's army (MARCH roster) deploys outside, the AI
// garrison holds the castle. The script plays the commander: the spearmen take an assault tower to
// the east wall (H2: a ladder must be refused), then the general assault; it waits for the outcome
// and checks that the army shares its route searches, the handoff to MARCH and that the player's own settlement save is never touched.
//   node qa/attack-siege-scenario.cjs
//   env: QA_CHROME (Chrome/Chromium executable), ATTACK_SECONDS (wall-clock cap, default 600)
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const out=path.join(root,'output/playwright/attack-siege');fs.mkdirSync(out,{recursive:true});
const cap=(Number(process.env.ATTACK_SECONDS)||600)*1000;
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/\/$/,'/index.html'));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return}
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end();return}res.setHeader('Content-Type',TYPES[path.extname(file)]||'application/octet-stream');res.end(data)});
});
async function main(){
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const launch={headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']};
  // CI: Playwright's own Chromium (.github/actions/playwright-setup); locally QA_CHROME if set.
  if(process.env.QA_CHROME)launch.executablePath=process.env.QA_CHROME;
  const browser=await chromium.launch(launch),errors=[];
  try{
    const context=await browser.newContext({viewport:{width:1280,height:800}});
    await context.route(/supabase\.co\//,r=>r.abort());
    // The player's own settlement: must survive the siege untouched.
    await context.addInitScript(()=>{if(!sessionStorage.getItem('qa-own')){localStorage.clear();localStorage.setItem('conquer.settlement.0.0','{"own":"settlement"}');sessionStorage.setItem('qa-own','1')}
      let s=4242;Math.random=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)});
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    const base=`http://127.0.0.1:${server.address().port}`;
    const q='from=march&fief=hollowmere&spearmen=24&archers=12&knights=6&garrison=22&launch=qa-1';
    await page.goto(base+'/assedio/?'+q,{waitUntil:'commit'});
    await page.waitForURL(/index\.html\?.*assedio=1/,{waitUntil:'commit'});
    await page.waitForFunction(()=>window.ConquerCombat?.attackState?.()?.phase==='battle'&&window.ConquerCircle?.getStatus?.().ready,null,{timeout:90000});
    const setup=await page.evaluate(()=>{
      const C=window.ConquerCombat,A=window.ConquerAttack,a=C.attackState();
      return{a,key:localStorageKey(),army:C.army().length,kinds:C.army().reduce((m,e)=>(m[e.combatKind]=(m[e.combatKind]||0)+1,m),{}),
        garrison:A.tally().garrison,towers:A.tally().towerArchers,gates:State.structures.filter(s=>s.type==='gate').map(g=>window.ConquerSiege.gateClosed(g)),
        outsideWalls:C.army().every(e=>!(e.x>89&&e.x<111&&e.y>101&&e.y<123)),own:localStorage.getItem('conquer.settlement.0.0'),
        hud:!!document.getElementById('attackHud')}
    });
    console.log('setup',JSON.stringify(setup));
    assert.equal(setup.key,'conquer.assedio.schema2.hollowmere','the castle lives in its own slot per fief');
    assert.equal(setup.army,42);assert.deepEqual(setup.kinds,{infantry:24,archer:12,knight:6});
    assert.equal(setup.garrison+setup.towers,22,'the MARCH garrison mans the castle');
    assert.ok(setup.gates.every(Boolean),'the gates are shut');assert.ok(setup.outsideWalls,'the army deploys outside');
    assert.equal(setup.own,'{"own":"settlement"}');assert.ok(setup.hud);
    const plan=await page.evaluate(()=>{
      const C=window.ConquerCombat,spear=C.army().filter(e=>e.combatKind==='infantry');
      C.selectUnits(spear);
      // A route search around the castle costs up to a second: the men of one order share it.
      const find=findPeasantPath;window.__searches=0;findPeasantPath=function(...a){if(String(a[2]).startsWith('army-'))window.__searches++;return find.apply(this,a)};
      C.armyGroupMove({x:100,y:92});
      const order={marching:spear.filter(e=>e.order).length,searches:window.__searches};window.__searches=0;
      const ladder=C.addStorm('ladder',{wallId:'wE',t:.45});
      const tower=C.addStorm('tower',{wallId:'wE',t:.45});
      return{order,ladder:!!ladder,tower:tower&&{kind:tower.kind,level:tower.level},crew:C.army().filter(e=>e.assault===tower?.id).length,
        idle:C.army().filter(e=>!e.assault).length}
    });
    console.log('plan',JSON.stringify(plan));
    assert.equal(plan.order.marching,24);assert.ok(plan.order.searches<=2,'one move order for 24 men searches at most twice, not once a man: '+plan.order.searches);
    assert.equal(plan.ladder,false,'no ladder reaches the H2 walls');
    assert.equal(plan.tower?.level,2);assert.equal(plan.crew,24,'only the men selected go to the tower');assert.equal(plan.idle,18);
    // The mantlet, as the player does it: its button in the panel, then a click on the gate. With nobody
    // selected the nearest archers take it, though they had been told to hold.
    await page.evaluate(()=>window.ConquerCombat.clearSelection());
    await page.click('#attackHud [data-a="engine:mantlet"]');
    const aim=await page.evaluate(()=>{
      const g=State.structures.find(s=>s.type==='gate'),r=wrap.getBoundingClientRect();State.view.scale=3;
      for(let k=0;k<4;k++){const c=w2s(g,0);State.view.x+=r.width*.6-c.x;State.view.y+=r.height*.5-c.y}draw();
      const c=w2s(g,.8);return{x:r.left+c.x,y:r.top+c.y,tool:State.tool.stormKind,lit:document.querySelector('#attackHud [data-a="engine:mantlet"]').className};
    });
    assert.equal(aim.tool,'mantlet');assert.match(aim.lit,/active/,'the button shows the tool in hand');
    await page.mouse.click(aim.x,aim.y);
    const mantlet=await page.evaluate(()=>{const m=State.combat.storms.find(s=>s.kind==='mantlet');
      return m&&{gate:m.gateId,men:window.ConquerCombat.army().filter(e=>e.assault===m.id).map(e=>e.combatKind),tool:State.tool.kind}});
    console.log('mantlet',JSON.stringify(mantlet));
    assert.ok(mantlet?.gate,'set before the gate clicked');assert.deepEqual(mantlet.men,Array(9).fill('archer'));
    assert.notEqual(mantlet.tool,'combat-storm','the tool is put down');
    // Headless Chrome renders the 3D world in software at a few frames a second: the battle is
    // stepped here instead, the game clock paused. Each step is 0.25 s of combat (the engine's dt
    // cap) with the page's clock moved on as much, so the AI's think timers keep pace.
    await page.evaluate(()=>{
      setTimeSpeed(0);
      const real=performance.now.bind(performance);let off=0;performance.now=()=>real()+off;
      window.__step=(seconds)=>{
        const C=window.ConquerCombat;
        for(let i=0;i<seconds*4&&C.attackState().phase==='battle';i++){
          off+=250;State.clock.day+=.25/48;C.tick(.25);window.ConquerCircle.tickOccupation(State.clock.day);
        }
        const t=window.ConquerAttack.tally(),a=C.attackState();
        return{phase:a.phase,result:a.outcome?.result,army:t.armyLeft,garrison:t.garrison,sector:t.sector?.state,
          armyOnWall:C.army().filter(e=>e.wall).length,defendersToWall:C.units().filter(u=>u.defendStorm&&u.defendStorm!=='none').length};
      };
    });
    let s=await page.evaluate(()=>window.__step(30));
    console.log('[ATTACK 30s]',JSON.stringify(s));
    assert.ok(s.defendersToWall>0,'the garrison sends men onto the stormed wall');
    for(let n=0;n<6&&!s.armyOnWall;n++)s=await page.evaluate(()=>window.__step(20));
    assert.ok(s.armyOnWall>0,'the assault party crosses onto the wall');
    // The camp is 30 U from the gate: ~45 s on foot, then they push it to its place.
    s=await page.evaluate(()=>window.__step(30));
    const cover=await page.evaluate(()=>{const m=State.combat.storms.find(s=>s.kind==='mantlet');return{done:!!m.done,burnt:!!m.burnt,covered:window.ConquerCombat.army().filter(e=>e.shield).length}});
    console.log('cover',JSON.stringify(cover));
    assert.ok(cover.covered>=6||cover.burnt||cover.done,'the archers stand behind it');
    await page.screenshot({path:path.join(out,'attack-siege-mantlet.png')}).catch(()=>{});
    await page.evaluate(()=>window.ConquerAttack.generalAssault());
    const t0=Date.now();let combat=0;
    while(Date.now()-t0<cap&&combat<1800){
      s=await page.evaluate(()=>window.__step(60));combat+=60;
      console.log('[ATTACK '+combat+'s]',JSON.stringify(s));
      if(s.phase==='ended')break;
    }
    const searches=await page.evaluate(()=>{draw();return window.__searches});
    console.log('route searches in the battle',searches);
    assert.ok(searches<=40,'the general assault does not search the same way every second: '+searches);
    await page.screenshot({path:path.join(out,'attack-siege.png')}).catch(()=>{});
    const end=await page.evaluate(()=>({a:window.ConquerCombat.attackState(),handoff:JSON.parse(localStorage.getItem('conquer.march.assaultOutcome')||'null'),
      own:localStorage.getItem('conquer.settlement.0.0'),archers:State.structures.filter(s=>s.type==='tower').reduce((n,t)=>n+(t.archerCount||0),0),hud:document.getElementById('attackHud')?.innerText||''}));
    console.log('end',JSON.stringify({result:end.a.outcome,handoff:!!end.handoff}));
    assert.equal(end.a.phase,'ended','the battle reaches an outcome');
    // With the men-at-arms in, archers and knights waited at the closed gate for ever: no outcome.
    assert.ok(['victory','defeat'].includes(end.a.outcome.result));
    assert.ok(combat<=600,'the assault is decided, no stalemate outside the gate');
    assert.deepEqual(end.handoff,end.a.outcome,'the outcome is handed to MARCH');
    assert.equal(end.own,'{"own":"settlement"}','the player\'s settlement save is untouched');
    if(end.a.outcome.result==='victory'){assert.equal(end.archers,0,'the tower archers surrender');assert.match(end.hud,/Vittoria/)}
    assert.match(end.hud,/Torna alla campagna/);
    assert.deepEqual(errors,[],'no page errors');
    console.log('PASS reverse siege: own slot, MARCH roster and garrison, H2 refuses ladders, tower crew = selection, mantlet from the panel, wall defence, outcome handed to MARCH');
  }finally{await browser.close();server.close()}
}
main().catch(e=>{console.error(e);server.close();process.exitCode=1});
