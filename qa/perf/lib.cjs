'use strict';
// Shared harness of the battle performance probes (qa/perf). Not part of CI: they need a real Chrome
// with a window (channel 'chrome', 1440x900 at DPR 1.25), as the measuring method in
// docs/context/STATUS.md (ZOOM-WARMUP, MAIN-THREAD-LOAD) requires.
// A window covered by others is not treated as hidden (CalculateNativeWinOcclusion off): the PC may be
// in use during a run. A minimized one still is (segments flagged throttled).
// ROOT=<checkout> measures another checkout (e.g. a main worktree for the base) with this playwright.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(process.env.ROOT||path.join(__dirname,'..','..'));
const {chromium}=require('playwright');
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const pause=ms=>new Promise(r=>setTimeout(r,ms));

async function open(){
  const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(file,(e,b)=>{if(e)return res.writeHead(404).end();res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(b)})});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({channel:'chrome',headless:false,args:['--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-features=CalculateNativeWinOcclusion']});
  const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1.25});
  await context.route('**/*',r=>new URL(r.request().url()).origin!==origin?r.abort():r.continue());
  // CPU_CANVAS=1: every 2D canvas of the page rasterizes on the CPU (willReadFrequently), the game's own canvas
  // too (tile worker pilot: cache canvases the GPU backs are resampled differently when copied).
  if(process.env.CPU_CANVAS==='1')await context.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,o){return get.call(this,type,type==='2d'?{...(o||{}),willReadFrequently:true}:o)}});
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  // Console errors too (a World 3D draw failure or a tile paint error is logged, not thrown); blocked
  // external resources are left out.
  page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_FAILED|net::/.test(m.text()))errors.push('console: '+m.text())});
  await page.goto(origin+'/index.html?world3d=1',{waitUntil:'networkidle',timeout:90000});
  await page.waitForFunction(()=>window.ConquerCampalBattle&&typeof draw==='function',null,{timeout:60000});
  await page.bringToFront();await pause(1500);
  const close=async()=>{try{await browser.close()}finally{server.close()}};
  return{root,origin,browser,context,page,errors,close};
}

// CAMPAL battle with every regiment scaled by factor (0.5 = half the men, 1 = as now, 2 = double; 28
// regiments always): dev-campal-battle.js is re-evaluated in the page with GROUPS sizes scaled (depths
// x factor above 1, so the deeper blocks do not overlap). fog: 'on' | 'off' | 'keep' (the scenario's own).
async function startBattle(page,factor,fog='keep'){
  return page.evaluate(async([F,fog])=>{
    const src=await (await fetch('/src/dev-campal-battle.js')).text();
    const a=src.indexOf('const GROUPS=Object.freeze(['),b=src.indexOf('].map(g=>Object.freeze(g)));',a);
    if(a<0||b<0)throw Error('GROUPS block not found');
    window.__campalGroups=ConquerCampalBattle.GROUPS.map(g=>({...g,centers:[...g.centers],size:Math.max(1,Math.round(g.size*F)),depth:F>1?g.depth*F:g.depth}));
    (0,eval)(src.slice(0,a)+'const GROUPS=Object.freeze(window.__campalGroups'+src.slice(b+1));
    State.daylightOverride='day';const roster=ConquerCampalBattle.start();
    if(fog!=='keep')State.combat.fog=fog==='on';
    return{soldiers:roster.soldiers.length,regiments:roster.regiments.length,fog:!!State.combat.fog};
  },[factor,fog]);
}

// Resolves after the first contact (>= 10 men engaged) or 45 s.
// hold: the melee holds (A/B on a steady load): every frame, a man whose stats the rules have made
// (they are made at the first rules tick after the scene settles) gets 1e6 hit points once, so nobody
// falls during the measure; blows, targets, sight, poses and morale run as usual (morale is capped by
// the rules and drops 1 per blow taken). The same few microseconds in both arms of an A/B. Without it
// the scaled battle collapses (980 -> ~300 alive in a minute) and segments a few seconds apart measure
// different scenes.
function waitContact(page,hold=false){
  return page.evaluate(async hold=>{const s=performance.now();
    const all=()=>[...State.combat.units,...State.combat.enemy];
    if(hold&&!window.__perfHold){window.__perfHold=0;const keep=()=>{for(const list of [State.combat.units,State.combat.enemy])for(const u of list)
      if(u.stats&&u.stats.hp>0&&u.stats.hp<1e5){u.stats.hp=1e6;window.__perfHold++}requestAnimationFrame(keep)};requestAnimationFrame(keep)}
    return await new Promise(res=>{const f=()=>{const n=all().filter(u=>u.engaged&&!u.defeated).length;
      if(n>=10||performance.now()-s>45000)res({engaged:n,ms:Math.round(performance.now()-s),held:window.__perfHold||0});else requestAnimationFrame(f)};requestAnimationFrame(f)})},hold);
}

// In-page helpers installed once: draw() counted and timed inside the renderer, the camera framed on
// the battle centre (wide: scale 1.6 still, the DEV view; close: scale 4 rotating), one measured segment.
function installSegments(page){
  return page.evaluate(()=>{
    if(window.__perfSeg)return;
    const st={draws:0,cpu:0,T:0};const orig=window.draw;
    window.draw=function(){const t=performance.now();try{return orig.apply(this,arguments)}finally{st.draws++;st.cpu+=performance.now()-t}};
    const CX=100,CY=100,r0=State.view.rotation||0;
    const frame=scale=>{setCameraRotation(r0);const rect=wrap.getBoundingClientRect();State.view.scale=scale;
      for(let i=0;i<4;i++){const p=w2s({x:CX,y:CY},0);State.view.x+=rect.width/2-p.x;State.view.y+=rect.height/2-p.y}cameraChanged()};
    window.__perfFrame=view=>frame(view==='wide'?1.6:4);
    let n=0;
    window.__perfSeg=async(view,ms,settle=400)=>{
      frame(view==='wide'?1.6:4);const pivot=visibleCanvasCenter(),anchor=s2w(pivot.x,pivot.y);
      await new Promise(r=>setTimeout(r,settle));
      const alive=[...State.combat.units,...State.combat.enemy].filter(u=>!u.defeated).length;
      const d0=st.draws,c0=st.cpu,t0=performance.now(),i=n++;performance.mark('seg-start:'+i);
      await new Promise(res=>{const f=now=>{st.T+=1/60;if(view==='close')setCameraRotation(r0+Math.sin(st.T*1.2)*.5,{pivot,anchor});if(now-t0<ms)requestAnimationFrame(f);else res()};requestAnimationFrame(f)});
      performance.mark('seg-end:'+i);
      const frames=st.draws-d0,cpuMs=st.cpu-c0,secs=(performance.now()-t0)/1000;
      // throttled: Chrome slowed the page down (window hidden or covered while the PC is in use: ~1 FPS with an idle main thread).
      return{i,view,alive,frames,cpuMs,secs,throttled:document.visibilityState!=='visible'||(frames/secs<3&&cpuMs/secs<300)};
    };
  });
}

// The events of a Chrome trace file, one at a time, without reading it into one string (a minute of a
// big battle is over Node's string limit): objects of the traceEvents array split by brace depth.
async function eachTraceEvent(file,fn){
  let depth=0,inStr=false,esc=false,buf=[],started=false;
  for await(const chunk of fs.createReadStream(file,{encoding:'utf8',highWaterMark:1<<20})){
    let from=-1;
    for(let i=0;i<chunk.length;i++){
      const c=chunk[i];
      if(inStr){if(esc)esc=false;else if(c==='\\')esc=true;else if(c==='"')inStr=false;continue}
      if(c==='"'){inStr=true;continue}
      if(c==='['&&!started&&depth===1){started=true;continue}
      if(c==='{'){if(started&&depth===1)from=i;depth++}
      else if(c==='}'){depth--;if(started&&depth===1){buf.push(chunk.slice(from<0?0:from,i+1));fn(JSON.parse(buf.join('')));buf=[];from=-1}}
      else if(c===']'&&depth===1&&started)started=false;
    }
    if(started&&depth>1)buf.push(chunk.slice(from<0?0:from));
  }
}
// GPU-process busy time between the segment marks (CrGpuMain top-level events, overlaps merged), ms.
async function gpuBusy(traceFile){
  const names=new Map(),byThread=new Map(),marks=new Map();
  await eachTraceEvent(traceFile,e=>{
    if(e.ph==='M'&&e.name==='thread_name')names.set(e.pid+':'+e.tid,e.args.name);
    else if(typeof e.name==='string'&&e.name.startsWith('seg-'))marks.set(e.name,e.ts);
    else if(e.ph==='X'&&e.dur>0){const k=e.pid+':'+e.tid;let a=byThread.get(k);if(!a){a=[];byThread.set(k,a)}a.push(e.ts,e.dur)}
  });
  const gk=[...names].find(([,v])=>v==='CrGpuMain')?.[0],flat=byThread.get(gk)||[],ev=[];
  for(let i=0;i<flat.length;i+=2)ev.push([flat[i],flat[i+1]]);
  ev.sort((a,b)=>a[0]-b[0]);const top=[];let end=-1;
  for(const e of ev){if(e[0]>=end){top.push(e);end=e[0]+e[1]}}
  const busy=(a,b)=>top.reduce((s,[ts,dur])=>s+Math.max(0,Math.min(b,ts+dur)-Math.max(a,ts)),0)/1000;
  return i=>{const a=marks.get('seg-start:'+i),b=marks.get('seg-end:'+i);return a!=null&&b!=null?busy(a,b):NaN};
}

module.exports={root,open,startBattle,waitContact,installSegments,gpuBusy,pause};
