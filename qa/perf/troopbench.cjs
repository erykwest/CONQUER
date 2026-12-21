'use strict';
// FPS against the number of troops: CAMPAL battle with every regiment scaled (lib.cjs startBattle).
// After first contact: segments wide (scale 1.6, still) / close (scale 4, rotating), wide, close.
// FPS = draw() calls per second, CPU ms per draw(), GPU ms per frame and GPU busy % from CrGpuMain.
// [HOLD=1 steady melee, see lib.cjs] [ROOT=<checkout>] [SEG=5000] [FOG=on|off|keep] [GPU=0 no trace] node qa/perf/troopbench.cjs <factor>
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {open,startBattle,waitContact,installSegments,gpuBusy}=require('./lib.cjs');
const FACTOR=+(process.argv[2]||1),SEG=+(process.env.SEG||5000),FOG=process.env.FOG||'keep',GPU=process.env.GPU!=='0';
(async()=>{
  const h=await open();
  try{
    const setup=await startBattle(h.page,FACTOR,FOG),contact=await waitContact(h.page,process.env.HOLD==='1');
    await installSegments(h.page);
    const tf=path.join(os.tmpdir(),'conquer-troopbench-'+process.pid+'.json');
    if(GPU)await h.browser.startTracing(h.page,{path:tf,categories:['toplevel','gpu','blink.user_timing']});
    const segs=[];for(const v of ['wide','close','wide','close'])segs.push(await h.page.evaluate(([v,ms])=>window.__perfSeg(v,ms),[v,SEG]));
    if(GPU)await h.browser.stopTracing();
    const gpu=GPU?await gpuBusy(tf):()=>NaN;try{fs.unlinkSync(tf)}catch{}
    console.log('factor',FACTOR,'soldiers',setup.soldiers,'regiments',setup.regiments,'fog',setup.fog?'on':'off','contact after',contact.ms,'ms (engaged',contact.engaged+')');
    for(const s of segs){const g=gpu(s.i),fr=Math.max(1,s.frames);
      console.log('  '+s.view.padEnd(5),'alive',String(s.alive).padStart(4),'fps',(s.frames/s.secs).toFixed(1),'cpuMs/draw',(s.cpuMs/fr).toFixed(1),'gpuMs/frame',(g/fr).toFixed(1),'gpuBusy%',(g/s.secs/10).toFixed(0),s.throttled?'THROTTLED (window hidden or covered: segment not valid)':'')}
    console.log('  ERRORS',JSON.stringify(h.errors.slice(0,3)).slice(0,300));
  }finally{await h.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
