'use strict';
// Does a perf switch change the picture? The scaled CAMPAL battle (lib.cjs, HOLD by default) runs WAIT ms
// after first contact, then the game and the figures' animation clock are frozen and the scene is drawn
// in each view: switch off twice (the noise of two identical draws), then on. The game canvas is read
// after each draw and the pixels that differ are counted (and the largest channel difference); a PNG
// of the differences per view goes to OUT when given. Views: wide (scale 1.6), close (scale 4),
// close turned (scale 4, rotation +0.4), top (plan view at scale 4).
// GORE=off switches blood, arrows and corpses off (they follow their own clock: noise between draws).
// Tile worker (WORKERS-W1): every shot waits for the poses the worker paints (ConquerWorld3D.tileWorkerIdle)
// and draws again; e.g. 'ConquerWorld3D._clearAtlasesForTest();ConquerWorld3D.perfSwitch.tileWorker=on;
// ConquerWorld3D.perfSwitch.tileWorkerAll=on' repaints every pose, from the worker in the on arm.
// [HOLD=1] [GORE=off] [PRESET=<js>] [FOG=on|off|keep] [WAIT=6000] [OUT=<dir>] [ROOT=<checkout>]
//   node qa/perf/pixel-ab.cjs <factor> '<switch js using on>'
const fs=require('node:fs'),path=require('node:path');
const {open,startBattle,waitContact,installSegments,pause}=require('./lib.cjs');
const FACTOR=+(process.argv[2]||1),SET=process.argv[3]||'void on',WAIT=+(process.env.WAIT||6000),FOG=process.env.FOG||'keep',OUT=process.env.OUT||'',GORE=process.env.GORE||'keep';
(async()=>{
  const h=await open();
  try{
    const setup=await startBattle(h.page,FACTOR,FOG);
    // PRESET: JS run once right after the start (e.g. a switch held off for the whole battle).
    if(process.env.PRESET)await h.page.evaluate(js=>new Function(js)(),process.env.PRESET);
    await waitContact(h.page,process.env.HOLD!=='0');
    await installSegments(h.page);await pause(WAIT);
    const views=[['wide',0],['close',0],['close',.4],['top',0]];
    console.log('factor',FACTOR,'soldiers',setup.soldiers,'fog',setup.fog?'on':'off','| switch:',SET);
    for(const [view,turn] of views){
      const res=await h.page.evaluate(async([SET,view,turn,GORE])=>{
        const set=new Function('on',SET);
        State.clock.speed=0;if(GORE==='off')window.ConquerGore?.setEnabled?.(false);State.view.plan=view==='top';window.__perfFrame(view==='top'?'close':view);if(turn)setCameraRotation((State.view.rotation||0)+turn);
        const t=performance.now()/1000;window.ConquerCombatAnim?.setClock?.(t);
        await new Promise(r=>setTimeout(r,500));   // past the camera settle time: every figure sharp
        // A pose left to the tile worker (WORKERS-W1) arrives after the draw that asked for it: each shot
        // waits until none is pending, then draws again (with no worker the wait returns at once).
        let worker=null;
        const shot=async on=>{set(on);draw();const idle=await window.ConquerWorld3D?.tileWorkerIdle?.();if(on)worker=idle;draw();draw();const g=canvas.getContext('2d');return g.getImageData(0,0,canvas.width,canvas.height).data};
        const a=await shot(false),b=await shot(false),inst0=window.__conquerPerf?.cardInstances||0,w0=window.ConquerWorld3D?.tileWorkerStats?.(true),c=await shot(true),inst=(window.__conquerPerf?.cardInstances||0)-inst0,ws=window.ConquerWorld3D?.tileWorkerStats?.();
        // inner: the differing pixels without the canvas's last row (it changes between two identical draws).
        const last=(canvas.height-1)*canvas.width;
        const cmp=(x,y)=>{let n=0,max=0,inner=0;for(let i=0;i<x.length;i+=4){const d=Math.max(Math.abs(x[i]-y[i]),Math.abs(x[i+1]-y[i+1]),Math.abs(x[i+2]-y[i+2]));if(d){n++;if(i/4<last)inner++;if(d>max)max=d}}return{n,max,inner}};
        const noise=cmp(a,b),diff=cmp(b,c);
        let png=null;
        if(diff.n){const cv=document.createElement('canvas');cv.width=canvas.width;cv.height=canvas.height;const g=cv.getContext('2d'),im=g.createImageData(cv.width,cv.height);
          for(let i=0;i<b.length;i+=4){const d=Math.max(Math.abs(b[i]-c[i]),Math.abs(b[i+1]-c[i+1]),Math.abs(b[i+2]-c[i+2]));im.data[i]=d?255:b[i]*.3;im.data[i+1]=d?0:b[i+1]*.3;im.data[i+2]=d?0:b[i+2]*.3;im.data[i+3]=255}
          g.putImageData(im,0,0);png=cv.toDataURL('image/png')}
        set(true);window.ConquerCombatAnim?.setClock?.(null);State.view.plan=false;
        return{pixels:a.length/4,noise,diff,png,inst,lost:/context-lost/.test(document.body.innerText),worker:ws&&ws.requested?{arrived:ws.arrived,pending:ws.pending,dropped:ws.dropped,state:ws.state}:null};
      },[SET,view,turn,GORE]);
      console.log(' ',(view+(turn?' turned':'')).padEnd(13),'pixels',res.pixels,'| off/off differ',res.noise.n,'(max',res.noise.max+'; without the last row',res.noise.inner+') | off/on differ',res.diff.n,'(max',res.diff.max+'; without the last row',res.diff.inner+')',res.inst?'| instanced cards drawn '+res.inst:'',res.worker?'| poses from the tile worker '+JSON.stringify(res.worker):'',res.lost?'| WEBGL CONTEXT LOST':'');
      if(OUT&&res.png){fs.mkdirSync(OUT,{recursive:true});const f=path.join(OUT,'pixel-ab-'+view+(turn?'-turned':'')+'.png');fs.writeFileSync(f,Buffer.from(res.png.split(',')[1],'base64'));console.log('   differences:',f)}
    }
    console.log('  ERRORS',JSON.stringify(h.errors.slice(0,3)).slice(0,300));
  }finally{await h.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
