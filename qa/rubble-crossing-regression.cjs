'use strict';
// Soldiers climb over collapse rubble; civilians do not (ASSEDIO 22/12/2026: attackers stood
// stuck on the heap of a fallen tower mixed with a breach, "Cliff or obstruction blocks unit
// footprint"). A stone tower is brought down to its stump in an empty world, then:
//  - the heap's high core still blocks a civilian (pointBlockedForPeasant), not a soldier
//    (withMilitaryNav); the stump itself blocks both;
//  - a soldier caught under the heap walks out, and one sent across it gets there, slowed;
//  - burning rubble blocks soldiers too.
//   node qa/rubble-crossing-regression.cjs   (QA_CHROME: a Chrome/Chromium executable; CI: workflow converge-regression)
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
// A browser test: where Playwright is not installed (the generic loop over qa/*-regression.cjs in
// settlement-routing-spawn.yml) it is skipped; workflow converge-regression installs it and runs it.
let chromium;try{({chromium}=require('playwright'))}catch{console.log('SKIP rubble-crossing: Playwright not installed (runs in converge-regression)');process.exit(0)}
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return}
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end();return}res.setHeader('Content-Type',({'.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');res.end(data)});
});
async function main(){
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const launch={headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']};
  if(process.env.QA_CHROME)launch.executablePath=process.env.QA_CHROME;else if(!process.env.CI)launch.channel='chrome';   // CI: the cached Playwright Chromium
  const browser=await chromium.launch(launch),errors=[];
  try{
    const context=await browser.newContext({viewport:{width:1280,height:800}});
    await context.route(/supabase\.co\//,r=>r.abort());
    await context.addInitScript(()=>{localStorage.setItem('conquer.seed.0.0','12345');let s=12345;Math.random=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)});
    const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html`,{waitUntil:'networkidle'});
    await page.waitForFunction(()=>window.ConquerCombat&&window.ConquerSiege&&typeof withMilitaryNav==='function'&&typeof State!=='undefined',null,{timeout:60000});
    const r=await page.evaluate(()=>{
      State.clock.speed=0;State.clock.day=20;State.environment=[];State.relief={hills:[],seed:12345};clearReliefBandCache();
      State.village={founded:true,wellId:'well',nextGrowthDay:1e9};State.fire=null;
      State.structures=[{id:'T',type:'tower',shape:'square',size:2.4,x:100,y:100,level:3,material:'stone'},{id:'well',type:'well',x:114,y:114}];
      ConquerSiege.restore(null);ConquerCombat.restore({version:2,units:[],enemy:[],strokes:[],storms:[],zones:false});
      invalidateNavigation();
      for(let i=0;i<12&&State.structures[0].type!=='ruin';i++)ConquerSiege.attackStructure('T','trebuchet',1e5,'core');
      const out={ruined:State.structures[0].type==='ruin',core:0,soldierFree:0,stumpBlocksSoldier:false};
      const soldier=p=>withMilitaryNav(()=>pointBlockedForPeasant(p));
      out.stumpBlocksSoldier=soldier({x:100,y:100});
      // Cells of the heap's high core outside the stump.
      const core=[];
      for(let x=94;x<=106;x+=.25)for(let y=94;y<=106;y+=.25){
        const p={x,y};if(!ConquerSiege.rubbleBlocks(p)||Math.hypot(x-100,y-100)<2.2)continue;
        out.core++;if(pointBlockedForPeasant(p)&&!soldier(p)){out.soldierFree++;core.push(p)}
      }
      out.civilianBlocked=core.every(p=>pointBlockedForPeasant(p));
      // The segments remembered on the shared snapshot (CIVIL-ROUTES) keep the two answers apart, whoever asks first.
      const seg=p=>[{x:p.x-.1,y:p.y},{x:p.x+.1,y:p.y}],clear=p=>peasantSegmentClear(...seg(p),null,sharedPeasantObstacleSnapshot());
      const probe=core.filter(p=>withMilitaryNav(()=>peasantSegmentClear(...seg(p),null,peasantObstacleSnapshot()))).slice(0,20);
      const asked=militaryFirst=>{invalidateNavigation();return probe.every(p=>{let m,c;if(militaryFirst){m=withMilitaryNav(()=>clear(p));c=clear(p)}else{c=clear(p);m=withMilitaryNav(()=>clear(p))}return m&&!c})};
      out.memory={probes:probe.length,militaryFirst:asked(true),civilianFirst:asked(false)};
      // Burning rubble: blocks soldiers too.
      const hot=core[0];
      if(hot&&window.ConquerFire){const old=ConquerFire.blocks;ConquerFire.blocks=p=>Math.hypot(p.x-hot.x,p.y-hot.y)<.3;out.burningBlocksSoldier=soldier(hot);ConquerFire.blocks=old}
      // A soldier caught under the heap, sent away across it; another sent from clear ground
      // straight over the heap to the far side.
      const start=core.sort((a,b)=>Math.hypot(b.x-100,b.y-100)-Math.hypot(a.x-100,a.y-100))[0];
      const away={x:100+(start.x-100)*2.4,y:100+(start.y-100)*2.4};
      const across={x:start.x+(start.x-100)*.9,y:start.y+(start.y-100)*.9},from={x:100+(start.x-100)*1.25+(start.y-100)*.9,y:100+(start.y-100)*1.25-(start.x-100)*.9};
      // One at a time (the two would see each other and fight); the attacker is scripted (no AI).
      out.rubbleSlow=ConquerSiege.rubbleFactor(start);out.planned={};
      const original=performance.now,t0=original.call(performance);let sim=0;performance.now=()=>t0+sim*1000;
      const walk=(u,goal)=>{u.legs=ConquerCombat.planLegs(u,{ground:goal});out.planned[u.id]=!!u.legs?.length;
        for(let i=0;i<240;i++){sim+=.25;ConquerCombat.tick(.25);if(Math.hypot(u.x-goal.x,u.y-goal.y)<.4)return i*.25}return null};
      let caught,over;
      try{
        State.combat.enemy.push({id:'caught',x:start.x,y:start.y,kind:'infantry',combatKind:'infantry',faction:'dev_hostile',scripted:true});
        caught=ConquerCombat.enemy().find(u=>u.id==='caught');out.caughtAt=walk(caught,away);
        State.combat.enemy.length=0;
        State.combat.units.push({id:'over',kind:'infantry',x:from.x,y:from.y,target:null});
        over=ConquerCombat.units().find(u=>u.id==='over');out.overAt=walk(over,across);
      }finally{performance.now=original}
      out.caughtDist=+Math.hypot(caught.x-away.x,caught.y-away.y).toFixed(2);out.overDist=+Math.hypot(over.x-across.x,over.y-across.y).toFixed(2);
      out.straightOver=+Math.hypot(across.x-from.x,across.y-from.y).toFixed(2);
      return out;
    });
    console.log(JSON.stringify(r));
    assert.deepEqual(errors,[],'no page errors');
    assert.ok(r.ruined,'the tower stands as a ruined stump');
    assert.ok(r.core>0&&r.soldierFree===r.core,'the heap has a high core, and a soldier may stand on all of it');
    assert.ok(r.civilianBlocked,'a civilian may not');
    assert.ok(r.stumpBlocksSoldier,'the stump is still solid');
    assert.ok(r.memory.probes>0&&r.memory.militaryFirst&&r.memory.civilianFirst,'the remembered segments keep soldiers and civilians apart: '+JSON.stringify(r.memory));
    assert.ok(r.burningBlocksSoldier!==false,'burning rubble blocks soldiers too');
    assert.ok(r.planned.caught&&r.planned.over,'routes are found over the rubble');
    assert.equal(r.rubbleSlow,.5,'rubble halves the pace');
    assert.ok(r.caughtAt!=null,'the soldier caught under the heap walks out ('+r.caughtDist+' U short)');
    assert.ok(r.overAt!=null,'the soldier sent across the heap gets there ('+r.overDist+' U short)');
    console.log(`PASS rubble: soldiers climb the heap (out in ${r.caughtAt} s, across in ${r.overAt} s), civilians and the stump still blocked`);
  }finally{await browser.close();server.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1;server.close()});
