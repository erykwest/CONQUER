'use strict';
// GPU pilot of the fog-of-war visibility (MAIN-THREAD-LOAD, before any WebGPU decision).
// The scaled CAMPAL battle (lib.cjs, HOLD) after first contact; then, for each scene, the CPU raster
// (settlement-combat.js refreshFog, via ConquerCombat._fogInputsForTest) and the WebGL2 shader of
// src/gpu-visibility.js on the same inputs, compared cell by cell. Scenes: the flat field by day, then
// two hills and a wood under the battle by day and by night (no urban houses: not in the pilot).
// Times (median of 7): CPU raster (refreshFog, ms); GPU with an immediate read back (the main thread
// waits: draw + readPixels); GPU read back asynchronously (fence, polled per animation frame: latency
// in ms, the main thread does not wait). Then the observers repeated x4 and x16 (GPU only).
// [HOLD=1] [FOG=on|off|keep] [ROOT=<checkout>] node qa/perf/gpu-fog-probe.cjs <factor>
const {open,startBattle,waitContact,pause}=require('./lib.cjs');
const FACTOR=+(process.argv[2]||1),FOG=process.env.FOG||'on';
(async()=>{
  const h=await open();
  try{
    const setup=await startBattle(h.page,FACTOR,FOG);await waitContact(h.page,process.env.HOLD!=='0');await pause(2000);
    const out=await h.page.evaluate(async()=>{
      (0,eval)(await (await fetch('/src/gpu-visibility.js')).text());
      State.clock.speed=0;
      const med=a=>{const s=[...a].sort((p,q)=>p-q);return s[s.length>>1]};
      const scenes=[];
      const hills=()=>({seed:20261215,hills:[
        {id:'probe-hill-a',levels:[{id:'probe-hill-a-1',z0:0,z1:2,gentleBase:3,steepBase:.8,top:[{x:80,y:70},{x:105,y:70},{x:105,y:90},{x:80,y:90}],center:{x:92,y:80},edgeKinds:['gentle','gentle','steep','gentle']},
          {id:'probe-hill-a-2',z0:2,z1:4,gentleBase:2,steepBase:.6,top:[{x:86,y:75},{x:99,y:75},{x:99,y:85},{x:86,y:85}],center:{x:92,y:80},edgeKinds:['gentle','gentle','gentle','gentle']}]},
        {id:'probe-hill-b',levels:[{id:'probe-hill-b-1',z0:0,z1:3,gentleBase:3,steepBase:.8,top:[{x:110,y:110},{x:130,y:110},{x:130,y:125},{x:110,y:125}],center:{x:120,y:117},edgeKinds:['steep','gentle','gentle','gentle']}]}]});
      const wood=[{type:'forest',points:[{x:60,y:95},{x:85,y:92},{x:90,y:120},{x:62,y:118}]}];
      for(const sc of ['flat day','hills and wood, day','hills and wood, night']){
        if(sc!=='flat day'){State.relief=hills();State.environment=wood;if(typeof clearReliefBandCache==='function')clearReliefBandCache()}
        State.daylightOverride=sc.endsWith('night')?'night':'day';
        const cpu=[];let inp=null;
        for(let k=0;k<7;k++){inp=ConquerCombat._fogInputsForTest();cpu.push(inp.cpuMs)}
        const g=window.__gpuFog||(window.__gpuFog=ConquerGpuVisibility.create(inp.N));g.step=inp.STEP;
        g.setTerrain(inp.heights,inp.forests,inp.deep);
        const runs=obs=>{g.setObservers(obs,inp.sightU,inp.sight);g.runSync();const sync=[];let v=null;
          for(let k=0;k<7;k++){const t=performance.now();v=g.runSync();sync.push(performance.now()-t)}return{v,sync:med(sync)}};
        const r=runs(inp.observers);
        const lat=[];for(let k=0;k<7;k++){const t=performance.now();await g.runAsync();lat.push(performance.now()-t)}
        let diff=0,cpuSeen=0,gpuSeen=0;const where=[];
        for(let i=0;i<r.v.length;i++){cpuSeen+=inp.cpuVisible[i];gpuSeen+=r.v[i];if(r.v[i]!==inp.cpuVisible[i]){diff++;if(where.length<6)where.push([i%inp.N,Math.floor(i/inp.N),inp.cpuVisible[i]])}}
        const scale=[4,16].map(k=>{const obs=[];for(let j=0;j<k;j++)for(const s of inp.observers)obs.push({...s,x:s.x+(j%4)*.37,y:s.y+Math.floor(j/4)*.37});return{k,men:obs.length,sync:runs(obs).sync}});
        scenes.push({sc,N:inp.N,observers:inp.observers.length,cells:r.v.length,cpuSeen,gpuSeen,diff,where,cpu:med(cpu),gpuSync:r.sync,gpuAsync:med(lat),scale});
      }
      State.daylightOverride='day';
      return{renderer:(()=>{const gl=window.__gpuFog.gl,e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'?'})(),scenes};
    });
    console.log('factor',FACTOR,'soldiers',setup.soldiers,'| GPU',out.renderer);
    for(const s of out.scenes){
      console.log(' ',s.sc.padEnd(22),'cells',s.cells,'('+s.N+'x'+s.N+') observers',s.observers,'| seen CPU',s.cpuSeen,'GPU',s.gpuSeen,'| differ',s.diff,s.where.length?JSON.stringify(s.where):'');
      console.log('    ms: CPU raster',s.cpu?.toFixed(2),'| GPU read back at once',s.gpuSync.toFixed(2),'| GPU async latency',s.gpuAsync.toFixed(1),'|',s.scale.map(x=>'x'+x.k+' ('+x.men+' observers) '+x.sync.toFixed(2)).join(', '));
    }
    console.log('  ERRORS',JSON.stringify(h.errors.slice(0,3)).slice(0,300));
  }finally{await h.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
