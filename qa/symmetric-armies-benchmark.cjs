'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),os=require('node:os'),cp=require('node:child_process');
const root=path.resolve(process.argv[2]),out=path.resolve(process.env.BENCH_OUT||__dirname);
const {chromium}=require(path.join(root,'node_modules/playwright'));
const {install,setup}=require('./symmetric-armies-scenario.cjs');
const {verify}=require('./symmetric-armies-verify.cjs');
fs.mkdirSync(out,{recursive:true});
const save=(n,d)=>fs.writeFileSync(path.join(out,n+'.json'),JSON.stringify(d));
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(file,(e,b)=>{if(e)return res.writeHead(404).end();res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(b)})});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const args=['--enable-precise-memory-info','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-timer-throttling'];
 const browser=await chromium.launch({channel:'chrome',headless:false,args});
 try{
  const sys=await browser.newBrowserCDPSession(),info=await sys.send('SystemInfo.getInfo');
  const c=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1});
  const errors=[],missing=new Set(),blocked=new Set();
  await c.addInitScript(install);
  await c.route('**/*',r=>{const url=new URL(r.request().url());if(url.origin!==origin){blocked.add(url.origin);return r.abort()}return r.continue()});
  const page=await c.newPage();page.on('pageerror',e=>errors.push({type:'page',message:e.message}));
  page.on('console',m=>{if(['error','warning'].includes(m.type())&&/CONQUER_.*ERROR|Uncaught|CONTEXT_LOST|WebGL.*INVALID/i.test(m.text()))errors.push({type:m.type(),message:m.text().slice(0,700)})});
  page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(origin))missing.add(new URL(r.url()).pathname)});
  const cdp=await c.newCDPSession(page);await cdp.send('Performance.enable');
  await page.goto(origin+'/index.html?world3d=1',{waitUntil:'networkidle',timeout:90000});
  await page.waitForFunction(()=>window.ConquerCombat&&window.ConquerWorld3D&&typeof draw==='function',null,{timeout:60000});
  await page.bringToFront();const config=await page.evaluate(setup,{disableTimer:true});
  const files=['src/combat-formation/formation-core.js','src/combat-formation/formation-game.js','src/settlement-combat-appearance.js','src/settlement-combat.js','src/settlement-combat-rules.js','src/settlement-combat-render.js','src/settlement-combat-anim.js','src/settlement-world3d.js','src/settlement-gore.js','src/settlement-wardrobe.js','src/settlement-lod.js','src/settlement-population-figures.js','src/settlement-mounted2d.js','src/settlement-app-simulation.js','index.html'];
  save('environment',{utc:new Date().toISOString(),commit:cp.execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),gitStatus:cp.execFileSync('git',['status','--short'],{cwd:root,encoding:'utf8'}).trim(),browser:browser.version(),playwright:require(path.join(root,'node_modules/playwright/package.json')).version,os:{release:os.release(),arch:os.arch(),cpu:os.cpus()[0],logicalCPUs:os.cpus().length,totalMemory:os.totalmem()},args,gpu:info.gpu,hashes:Object.fromEntries(files.map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex')]))});
  save('config',config);console.log('READY',JSON.stringify({gpu:config.gpu,visible:config.visibleCenters,total:config.initial.length}));
  await page.screenshot({path:path.join(out,'schieramento.png'),timeout:60000});
  const preflight=await page.evaluate(()=>{
    const calls=[],standards=[],mounted=[];const anim=ConquerCombatAnim,paint=anim.drawFigure,queue=anim.queueFigure,banner=drawHeraldStandard,M2=ConquerMounted2D,mDraw=M2.draw,mView=M2.drawView;
    anim.drawFigure=function(...a){if(a[3]!=='COMBAT_TILE')calls.push({id:a[3],type:a[2],look:a[6]?.appearance});return paint.apply(this,a)};
    // Foot soldiers drawn as World3D cards (settlement-combat-render.js drawWorldFigures) count too.
    anim.queueFigure=function(...a){const ok=queue.apply(this,a);if(ok&&!a[8])calls.push({id:a[3],type:a[2],look:a[6]?.appearance,card:true});return ok};
    drawHeraldStandard=function(...a){standards.push({id:a[2],livery:a[4]});return banner.apply(this,a)};
    // Cached standards (settlement-combat-render.js standardTile) only read their sway each frame.
    const sway=heraldStandardWave;heraldStandardWave=function(...a){standards.push({id:a[0],cached:true});return sway.apply(this,a)};
    M2.draw=function(...a){mounted.push({mode:'profile',equipment:a[4]});return mDraw.apply(this,a)};
    M2.drawView=function(...a){mounted.push({mode:'view',equipment:a[4]});return mView.apply(this,a)};
    try{draw()}finally{anim.drawFigure=paint;anim.queueFigure=queue;drawHeraldStandard=banner;heraldStandardWave=sway;M2.draw=mDraw;M2.drawView=mView}
    return {calls,standards,mounted,regiments:ConquerFormationGame.regiments(),flags:State.combat.units.concat(State.combat.enemy).filter(u=>u.standardBearer).map(u=>u.id),world:ConquerWorld3D.status()};
  });
  save('preflight',preflight);
  const types=preflight.calls.reduce((r,x)=>(r[x.type]=(r[x.type]||0)+1,r),{});
  if(preflight.regiments.length!==28||preflight.flags.length!==28||new Set(preflight.standards.map(x=>x.id)).size!==28||preflight.calls.length!==470)throw Error('Incorrect scenario '+JSON.stringify({regiments:preflight.regiments.length,flags:preflight.flags.length,standards:preflight.standards.length,foot:preflight.calls.length,types}));
  if(types.levySpear!==200||types.levyArcher!==80||types.manAtArms!==40||types.pikeman!==84||types.herald!==6||types.archer!==60)throw Error('Incorrect wardrobes '+JSON.stringify(types));
  await page.screenshot({path:path.join(out,'schieramento-verificato.png'),timeout:60000});
  console.log('PREFLIGHT PASS',JSON.stringify({regiments:28,flags:28,foot:470,types}));
  if(process.argv.includes('--check')){save('preflight-errors',{errors,missing:[...missing]});return}
  const before=await cdp.send('Performance.getMetrics');await page.evaluate(()=>bench.start());
  let last=-1,phase='';
  while(true){
   await pause(2500);const s=await page.evaluate(()=>({done:bench.done,reason:bench.reason,sim:bench.sim,phase:bench.phase,wall:(performance.now()-bench.started)/1000,counts:bench.timeline.at(-1),faults:window.__conquerCombatFaults||0}));
   if(s.done||s.phase!==phase||s.wall-last>=25){console.log('BATTLE',JSON.stringify(s));last=s.wall;phase=s.phase}
   if(s.done)break;if(s.faults||s.wall>1200)throw Error('Watchdog '+JSON.stringify(s));
  }
  const after=await cdp.send('Performance.getMetrics');
  const raw=await page.evaluate(()=>({...bench,start:undefined,pending:bench.pending.length,runtime:{world:ConquerWorld3D.status(),combatFaults:window.__conquerCombatFaults||0,suspended:!!window.__conquerCombatSuspended,roster:[State.combat.units.length,State.combat.enemy.length]}}));
  Object.assign(raw,{errors,missingLocal:[...missing],blockedOrigins:[...blocked],cdp:{before:before.metrics,after:after.metrics}});
  save('battle',raw);await pause(2500);await page.evaluate(()=>draw());await page.screenshot({path:path.join(out,'esito.png'),timeout:60000});
  console.log('SAVED',JSON.stringify({reason:raw.reason,sim:raw.sim,counts:raw.finalCounts,errors,missing:[...missing]}));
  // Frozen post-battle zoom and animation checks are separate from FPS samples.
  await verify(page,out,save,pause);
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
