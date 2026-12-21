'use strict';
// A/B of a perf switch in one session (the battle changes a lot by itself over time: only alternation
// compares). After first contact, ROUNDS rounds; each round measures the wide view (scale 1.6, still) and
// the close one (scale 4, rotating), each as a pair of segments A (switch on) and B (switch off), in
// alternating order (AB BA / BA AB ...) so a drift of the battle cancels out. The switch is set by a JS
// snippet run in the page with `on` true or false, e.g. 'ConquerCombat.perf.fastAlert=on'; an A/A
// test ('void on') gives the noise band. Per view: mean FPS, CPU ms per draw(), GPU ms per frame for
// each arm, and the paired FPS ratio A/B (mean, min, max). With the tile worker (WORKERS-W1) each segment
// also counts the poses it painted and their delay (drawn frames and ms from the request to the arrival).
// [HOLD=1 steady melee, see lib.cjs] [ROUNDS=4] [SEG=3000] [FOG=on|off|keep] [GPU=0 no trace] [ROOT=<checkout>] node qa/perf/troop-ab.cjs <factor> '<js using on>'
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {open,startBattle,waitContact,installSegments,gpuBusy}=require('./lib.cjs');
const FACTOR=+(process.argv[2]||2),SET=process.argv[3]||'void on',ROUNDS=+(process.env.ROUNDS||4),SEG=+(process.env.SEG||3000),FOG=process.env.FOG||'keep',GPU=process.env.GPU!=='0';
const mean=a=>a.reduce((s,x)=>s+x,0)/Math.max(1,a.length);
(async()=>{
  const h=await open();
  try{
    const setup=await startBattle(h.page,FACTOR,FOG),contact=await waitContact(h.page,process.env.HOLD==='1');
    await installSegments(h.page);
    const tf=path.join(os.tmpdir(),'conquer-troop-ab-'+process.pid+'.json');
    if(GPU)await h.browser.startTracing(h.page,{path:tf,categories:['toplevel','gpu','blink.user_timing']});
    const segs=[];
    for(let r=0;r<ROUNDS;r++)['wide','close'].forEach((v,vi)=>{for(const arm of (r+vi)%2?['B','A']:['A','B'])segs.push({r,v,arm})});
    for(const s of segs){
      await h.page.evaluate(([set,on])=>{new Function('on',set)(on);window.ConquerWorld3D?.tileWorkerStats?.(true);window.__standIn0=window.__conquerPerf?.figureStandIns||0},[SET,s.arm==='A']);
      Object.assign(s,await h.page.evaluate(([v,ms])=>window.__perfSeg(v,ms),[s.v,SEG]));
      s.tw=await h.page.evaluate(()=>window.ConquerWorld3D?.tileWorkerStats?.()||null);
      s.standIns=await h.page.evaluate(()=>(window.__conquerPerf?.figureStandIns||0)-window.__standIn0);
      // World 3D still drawing, the tile worker's state, a lost WebGL context: a segment without them is not a measure of the switch.
      s.w3=await h.page.evaluate(()=>({active:!!window.ConquerWorld3D?.active?.(),worker:window.ConquerWorld3D?.tileWorkerStats?.()?.state||'-',lost:/context-lost|WebGL2 required/i.test(document.body.innerText)}));
    }
    await h.page.evaluate(set=>new Function('on',set)(true),SET);
    if(GPU)await h.browser.stopTracing();
    const gpu=GPU?await gpuBusy(tf):()=>NaN;try{fs.unlinkSync(tf)}catch{}
    for(const s of segs){const fr=Math.max(1,s.frames);s.fps=s.frames/s.secs;s.cpu=s.cpuMs/fr;s.gpu=gpu(s.i)/fr}
    console.log('factor',FACTOR,'soldiers',setup.soldiers,'fog',setup.fog?'on':'off','contact after',contact.ms,'ms; held',contact.held,'; switch:',SET);
    const twText=t=>t&&t.requested?'| worker poses '+t.arrived+'/'+t.requested+' delay frames p50 '+t.delayFrames.p50+' p90 '+t.delayFrames.p90+' max '+t.delayFrames.max+', ms p50 '+t.delayMs.p50+' p90 '+t.delayMs.p90+', upload '+t.uploadMs+' ms, in flight max '+t.maxPending+(t.busy?', busy '+t.busy:''):'';
    for(const s of segs)console.log('  r'+s.r,s.v.padEnd(5),s.arm,'alive',String(s.alive).padStart(4),'fps',s.fps.toFixed(1),'cpuMs/draw',s.cpu.toFixed(1),'gpuMs/frame',s.gpu.toFixed(1),'old poses/frame',(s.standIns/Math.max(1,s.frames)).toFixed(1),'w3',s.w3.active?'on':'OFF','worker',s.w3.worker,s.w3.lost?'CONTEXT LOST':'',twText(s.tw),s.throttled?'THROTTLED (window hidden or covered: segment not valid)':'');
    for(const v of ['wide','close']){
      // A pair with a throttled segment is left out (lib.cjs: the window was hidden or covered).
      const valid=r=>!segs.some(s=>s.v===v&&s.r===r&&s.throttled),skipped=ROUNDS-[...Array(ROUNDS).keys()].filter(valid).length;
      if(skipped)console.log('  '+v+': '+skipped+' throttled pair(s) left out');
      if(skipped===ROUNDS)continue;
      const A=segs.filter(s=>s.v===v&&s.arm==='A'&&valid(s.r)),B=segs.filter(s=>s.v===v&&s.arm==='B'&&valid(s.r));
      const ratios=A.map(a=>a.fps/B.find(b=>b.r===a.r).fps),cpuRatios=A.map(a=>a.cpu/B.find(b=>b.r===a.r).cpu);
      const med=a=>{const s=[...a].sort((x,y)=>x-y);return s.length%2?s[s.length>>1]:(s[s.length/2-1]+s[s.length/2])/2};
      const old=L=>(L.reduce((n,s)=>n+s.standIns,0)/Math.max(1,L.reduce((n,s)=>n+s.frames,0))).toFixed(1);
      console.log(' ',v.padEnd(5),'old poses/frame A',old(A),'B',old(B));
      console.log(' ',v.padEnd(5),'A fps',mean(A.map(s=>s.fps)).toFixed(1),'cpu',mean(A.map(s=>s.cpu)).toFixed(1),'gpu',mean(A.map(s=>s.gpu)).toFixed(1),
        '| B fps',mean(B.map(s=>s.fps)).toFixed(1),'cpu',mean(B.map(s=>s.cpu)).toFixed(1),'gpu',mean(B.map(s=>s.gpu)).toFixed(1),
        '| A/B fps mean',mean(ratios).toFixed(3),'median',med(ratios).toFixed(3),'['+Math.min(...ratios).toFixed(3)+', '+Math.max(...ratios).toFixed(3)+']',
        '| A/B cpu/draw median',med(cpuRatios).toFixed(3));
    }
    console.log('  ERRORS',JSON.stringify(h.errors.slice(0,3)).slice(0,300));
  }finally{await h.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
