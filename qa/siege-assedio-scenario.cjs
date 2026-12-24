'use strict';
// DEV scenario ASSEDIO (src/dev-siege-scenario.js) in headless Chrome: Portoreale (layouts/TEST.json)
// with the concentric castle, 300 attackers against 60 defenders and the levy. Runs ASSEDIO_SECONDS
// of game time at ASSEDIO_SPEED and logs the director's phases, a summary every ASSEDIO_EVERY
// game seconds (two screenshots: the castle close up and the wide view with the camp) and the
// final outcome; at the end <label>-flipbook.html pages through the shots with a time slider.
// The shots are taken from the match's REPLAY (src/match-replay.js, PR 377), not during the match:
// the match runs with nothing but its numbers read at each checkpoint (screenshots there cost
// seconds of real time and dragged the FPS readings down), then the replay is opened in a second
// tab and seeked to each checkpoint's game day for the two views, fog off. The recording is also
// written next to the shots as <label>.conquer-replay (DEV > Replay > import, to watch it again).
//   node qa/siege-assedio-scenario.cjs [label]
//   env: ASSEDIO_SECONDS (default 540), ASSEDIO_SPEED (default 4), ASSEDIO_EVERY (default 15),
//   ASSEDIO_REPLAY=0 (old way: shots taken live during the match), QA_CHROME (a Chrome/Chromium executable).
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const zlib=require('node:zlib');
const root=path.resolve(__dirname,'..'),label=process.argv[2]||'local';
const out=path.join(root,'output/playwright/siege-assedio');fs.mkdirSync(out,{recursive:true});
const useReplay=process.env.ASSEDIO_REPLAY!=='0';
const seconds=Number(process.env.ASSEDIO_SECONDS||540),speed=Math.max(1,Number(process.env.ASSEDIO_SPEED)||4),every=Math.max(10,Number(process.env.ASSEDIO_EVERY)||15);
const server=http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return}
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end();return}res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'})[path.extname(file)]||'application/octet-stream');res.end(data)});
});
// A self-contained page next to the shots: a time slider, the two views side by side, the
// checkpoint's numbers and the director's events up to that moment.
function writeFlipbook(checkpoints,log){
  const data=JSON.stringify(checkpoints.map(c=>({t:c.t,phase:c.phase,attackers:c.attackers,defenders:c.defenders,towerArchers:c.towerArchers,
    levy:c.levy,walls:c.walls,retreating:c.retreating,innerRing:c.innerRing,fps:c.fps,realPerGame:c.realPerGame,retreating:c.retreating,innerRing:c.innerRing,inside:c.inside,sectors:(c.sectors||[]).map(s=>s.id+': '+s.state).join(' · '),
    doors:(c.doors||[]).map(d=>d.id+' '+d.stage+(d.closed?' (sbarrata)':'')).join(' · '),shots:c.shots})));
  const events=JSON.stringify((log||[]).map(e=>({t:e.t,event:e.event})));
  const html=`<!DOCTYPE html><html lang="it"><meta charset="utf-8"><title>ASSEDIO ${label}</title>
<style>body{margin:0;font:14px system-ui;background:#1b1712;color:#eee}header{padding:10px 16px;display:flex;gap:16px;align-items:center}
input{flex:1}main{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:0 6px}img{width:100%;display:block}
#info{padding:8px 16px;line-height:1.6}#ev{padding:0 16px 16px;color:#bbb;font-size:12px}</style>
<header><b>ASSEDIO · ${label}</b><button id="play">▶</button><input id="s" type="range" min="0" value="0"><span id="t"></span></header>
<main><img id="a"><img id="b"></main><div id="info"></div><div id="ev"></div>
<script>const C=${data},E=${events},s=document.getElementById('s');s.max=C.length-1;
function show(i){const c=C[i];document.getElementById('t').textContent=c.t+' s · '+c.phase;
document.getElementById('a').src=c.shots.castle||'';document.getElementById('b').src=c.shots.wide||'';
document.getElementById('info').innerHTML='Invasori <b>'+c.attackers+'</b> (dentro le mura '+c.inside+') · difensori <b>'+c.defenders+'</b> (sulle mura '+c.walls+') · arcieri nelle torri <b>'+c.towerArchers+'</b> · in ripiegamento '+c.retreating+' · nella cerchia interna '+c.innerRing+' · leva '+c.levy+'<br>FPS '+(c.fps?Math.round(c.fps.fps)+' (disegno '+Math.round(c.fps.drawMs)+' ms, peggiore '+Math.round(c.fps.worstMs)+' ms)':'n/d')+' · '+c.realPerGame+' s reali per s di gioco<br>'+c.sectors+'<br>'+c.doors;
document.getElementById('ev').textContent=E.filter(e=>e.t<=c.t).map(e=>e.t+' s '+e.event).join(' · ')}
s.oninput=()=>show(+s.value);let timer=null;document.getElementById('play').onclick=()=>{if(timer){clearInterval(timer);timer=null;return}
timer=setInterval(()=>{s.value=(+s.value+1)%C.length;show(+s.value)},700)};show(0)</script></html>`;
  fs.writeFileSync(path.join(out,label+'-flipbook.html'),html);
}
// The recording is stopped and saved (IndexedDB of this browser context), written next to the shots,
// then opened in the viewer in a second tab: each checkpoint's game day, the two views, fog off.
async function shootFromReplay(context,page,checkpoints,errors){
  const saved=await page.evaluate(async()=>{
    State.clock.speed=0;const stats=ConquerReplay.stats(),replay=ConquerReplay.stop();
    if(!replay)return{ok:false};
    const id=await ConquerReplay.save(replay);
    return{ok:true,id,stats,meta:replay.meta,json:JSON.stringify(replay)};
  });
  if(!saved.ok){errors.push('replay: nothing recorded');return}
  const gz=zlib.gzipSync(Buffer.from(saved.json));
  fs.writeFileSync(path.join(out,label+'.conquer-replay'),gz);
  console.log('REPLAY '+JSON.stringify({id:saved.id,samples:saved.meta.samples,duration:+saved.meta.duration.toFixed(1),mb:+(gz.length/1048576).toFixed(2),record:saved.stats}));
  const viewer=await context.newPage();
  viewer.on('pageerror',e=>errors.push('viewer: '+e.message));
  viewer.on('console',m=>{const t=m.text();if(m.type()==='error'&&/^CONQUER_|Uncaught/.test(t))errors.push('viewer: '+t)});
  await viewer.goto(page.url().replace(/\?.*$/,'')+'?replay='+encodeURIComponent(saved.id),{waitUntil:'networkidle'});
  await viewer.waitForFunction(()=>window.ConquerReplay?.viewer?.ready,null,{timeout:180000});
  await viewer.addStyleTag({content:'.u2-alert,.u2-alerts-more{display:none!important}'});   // the alert cards cover the castle
  for(const cp of checkpoints){
    for(const view of ['castle','wide']){
      await viewer.evaluate(([day,v])=>{ConquerReplay.pause();ConquerReplay.setView('all');ConquerReplay.seek(day);ConquerSiegeScenario.frame(v)},[cp.day,view]);
      await viewer.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      const shot=`${cp.stamp}-${view}.png`;
      await viewer.screenshot({path:path.join(out,shot),timeout:60000}).then(()=>{cp.shots[view]=shot},e=>errors.push('screenshot '+e.message.split('\n')[0]));
    }
  }
  return saved.id;
}
async function main(){
  const layout=fs.readFileSync(path.join(root,'layouts/TEST.json'),'utf8');
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const launch={headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']};
  if(process.env.QA_CHROME)launch.executablePath=process.env.QA_CHROME;else launch.channel='chrome';
  const browser=await chromium.launch(launch),errors=[];
  try{
    const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1});
    await context.route(/supabase\.co\//,r=>r.abort());
    await context.addInitScript(json=>{
      if(new URLSearchParams(location.search).has('replay'))return;   // the viewer keeps its own slot
      if(!sessionStorage.getItem('assedio-loaded')){localStorage.clear();localStorage.setItem('conquer.settlement.0.0',json);sessionStorage.setItem('assedio-loaded','1')}
      let s=12345;Math.random=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
    },layout);
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{const t=m.text();if(t.startsWith('[ASSEDIO]'))console.log(t);if(m.type()==='error'&&/^CONQUER_|Uncaught/.test(t))errors.push(t)});
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html`+(process.env.ASSEDIO_WORLD3D?"?world3d=1":""),{waitUntil:'networkidle'});
    await page.waitForFunction(()=>typeof draw==='function'&&!!window.ConquerSiegeScenario&&window.ConquerCircle?.getStatus?.().ready&&State.village?.founded&&State.structures.length>50,null,{timeout:90000});
    const setup=await page.evaluate(([speed,useReplay,label])=>{
      const r=ConquerSiegeScenario.start();
      r.replay=useReplay?window.ConquerReplay?.start({title:'ASSEDIO '+label})||{ok:false,reason:'ConquerReplay assente'}:null;
      State.clock.speed=speed;
      const C=ConquerCombat;
      return{...r,blocked:C.units().concat(C.enemy()).filter(u=>pointBlockedForPeasant(u,u.id)).map(u=>u.id).slice(0,20)};
    },[speed,useReplay,label]);
    if(useReplay&&!setup.replay?.ok)errors.push('replay not started: '+(setup.replay?.reason||'?'));
    console.log('SETUP '+JSON.stringify(setup));
    const checkpoints=[];let lastWall=Date.now(),lastGame=0;
    for(let target=every;target<=seconds+1e-6;target+=every){
      const ok=await page.waitForFunction(n=>(ConquerSiegeScenario.state()?.t||0)>=n||ConquerSiegeScenario.state()?.ended,target,{timeout:Math.max(900000,every*20000),polling:500}).then(()=>true,()=>false);
      const cp=await page.evaluate(()=>{const v=State.clock.speed;State.clock.speed=0;const s=ConquerSiegeScenario.summary();
        s.walls=ConquerCombat.units().filter(u=>u.wall&&!u.defeated).length;s.inside=ConquerCombat.enemy().filter(e=>!e.defeated&&e.x>80&&e.x<122&&e.y>100&&e.y<136).length;
        const D=ConquerCircle.getSnapshot?.(),live=ConquerCombat.units().filter(u=>!u.defeated);s.retreating=live.filter(u=>u.retreatTo).length;s.innerRing=D?.sectorAt?live.filter(u=>D.sectorAt(u)==='circle-2').length:null;s.fps=window.ConquerFpsCounter?.stats?.()||null;{const g=State.structures.find(x=>x.id==='sgi'),now=performance.now(),h={};for(const u of live.filter(u=>u.retreatTo)){const k=[u.wall?'muro':'terra',u.legs?.length?'tratti'+u.legs.length:'fermo',u.engaged?'mischia':'',u.retreatFails?'falliti'+u.retreatFails:'',(u.retreatRetryAt||0)>now?'attesa':'','d'+Math.round(Math.hypot(u.x-g.x,u.y-g.y)/5)*5].filter(Boolean).join(' ');h[k]=(h[k]||0)+1}s.retreatHist=h;}s.civiliansMoving=0;window.__v=v;return s});
      // Real seconds per game second since the last checkpoint (at ASSEDIO_SPEED the target is 1/speed).
      {const now=Date.now();cp.realPerGame=+(((now-lastWall)/1000)/Math.max(.001,cp.t-lastGame)).toFixed(2);lastWall=now;lastGame=cp.t}
      const stamp=`${label}-${String(Math.round(cp.t)).padStart(3,'0')}s`;cp.shots={};
      cp.day=await page.evaluate(()=>State.clock.day);cp.stamp=stamp;
      if(!useReplay)for(const view of ['castle','wide']){
        await page.evaluate(v=>ConquerSiegeScenario.frame(v),view);
        const shot=`${stamp}-${view}.png`;
        await page.screenshot({path:path.join(out,shot),timeout:60000}).then(()=>{cp.shots[view]=shot},e=>errors.push('screenshot '+e.message.split('\n')[0]));
      }
      await page.evaluate(()=>{State.clock.speed=window.__v});
      checkpoints.push(cp);
      console.log('[CHECKPOINT] '+JSON.stringify(cp));
      if(!ok){errors.push('timeout before '+target+' s');break}
      if(cp.phase&&(await page.evaluate(()=>!!ConquerSiegeScenario.state()?.ended)))break;
    }
    const log=await page.evaluate(()=>ConquerSiegeScenario.log());
    if(useReplay)await shootFromReplay(context,page,checkpoints,errors);
    fs.writeFileSync(path.join(out,label+'.json'),JSON.stringify({label,setup,checkpoints,log,errors},null,2));
    console.log('LOG '+JSON.stringify(log));
    writeFlipbook(checkpoints,log);
  }finally{await browser.close();server.close()}
  if(errors.length){console.log('errors:',JSON.stringify(errors.slice(0,8)));process.exitCode=1}
}
main().catch(e=>{console.error(e);server.close();process.exitCode=1});
