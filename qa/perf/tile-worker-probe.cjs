'use strict';
// W0 pilot: can the soldier pose tiles be painted in a worker (src/figure-tile-worker.js)?
// The CAMPAL battle (lib.cjs, HOLD) after first contact. Poses of real men (types, looks, liveries of
// both sides) in 8 views, still / guard / blow / full blow / fallen, become tile jobs
// (ConquerCombatAnim._tileForTest). Each tile is painted on the main thread as the atlas paints it
// (ConquerWorld3D._paintTileForTest: 128 px and 256 px) and in the worker; the RGBA pixels are compared.
// Then a burst of worker painting is traced: the GPU process must not get busier than at rest (the
// worker's canvas rasterizes on the CPU, not in the GPU process).
// Prints: tiles, identical / differing (by type, the largest channel difference), main-thread ms per tile,
// worker ms per tile, round trip of a batch, GPU-process busy ms at rest and during the burst.
// [MAX=400] [FOG=on|off|keep] [ROOT=<checkout>] node qa/perf/tile-worker-probe.cjs <factor>
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {open,startBattle,waitContact,installSegments,gpuBusy,pause}=require('./lib.cjs');
const FACTOR=+(process.argv[2]||1),MAX=+(process.env.MAX||400),FOG=process.env.FOG||'on';
(async()=>{
  const h=await open();
  try{
    const setup=await startBattle(h.page,FACTOR,FOG);await waitContact(h.page,true);await installSegments(h.page);await pause(1500);
    const tf=path.join(os.tmpdir(),'conquer-tile-worker-'+process.pid+'.json');
    await h.browser.startTracing(h.page,{path:tf,categories:['toplevel','gpu','blink.user_timing']});
    const out=await h.page.evaluate(async MAX=>{
      State.clock.speed=0;
      const anim=ConquerCombatAnim,w3=ConquerWorld3D,look=window.ConquerCombatAppearance;
      const VIEWS=['S','SE','E','NE','N','NW','W','SW'];
      const POSES=[{attack:0,ready:0},{attack:0,ready:1},{attack:.5,ready:1},{attack:1,ready:1},{fall:1,dying:true}];
      const men=[...State.combat.units,...State.combat.enemy].filter(u=>!u.defeated&&(u.kind==='infantry'||u.kind==='archer'));
      const jobs=[],seen=new Set(),groups=new Map();
      for(const u of men){const hostile=State.combat.enemy.includes(u),base=u.kind==='archer'?'archer':'spearman',type=look?.typeOf(u,base)||base,k=(hostile?'H':'R')+type;if(!groups.has(k))groups.set(k,[]);groups.get(k).push({u,hostile,type})}
      const lists=[...groups.values()];let round=0;
      while(jobs.length<MAX&&round<200){let any=false;
        for(const l of lists){const m=l[round*7%l.length];if(!m||round>=l.length)continue;any=true;
          const livery=m.hostile?window.ConquerCombatRules?.liveryOf(m.u.faction||'dev_hostile'):null;
          for(const view of VIEWS)for(const ps of POSES){
            const a=(VIEWS.indexOf(view)*45+30)*Math.PI/180;
            const pose={dirX:Math.cos(a),dirY:Math.sin(a),attack:ps.attack||0,flash:0,ready:ps.ready||0,bob:0,fall:ps.fall||0,alpha:1,blood:0,spray:0,appearance:look?.lookOf(m.u)};
            const tile=anim._tileForTest(m.type,livery,pose,view,!!ps.dying);
            if(!tile||seen.has(tile.key)||jobs.length>=MAX)continue;seen.add(tile.key);jobs.push({tile,type:(m.hostile?'enemy ':'')+m.type});
          }}
        if(!any)break;round++}
      // Main thread on an OffscreenCanvas (CPU), the worker's canvas type: the same steps as paintTileAt.
      const spec0=w3.tileSpec(),offRef=new Map();
      const paintOff=(paint,T,clip)=>{const c=new OffscreenCanvas(T,T),g=c.getContext('2d',{willReadFrequently:true}),keep=State.view,keepW=w2s;
        State.view={...keep,scale:spec0.SOLDIER_SR*(T/spec0.SOLDIER_TILE)/2};w2s=()=>({x:T/2,y:T*spec0.SOLDIER_FEET});if(clip){g.save();g.beginPath();g.rect(0,0,T,T);g.clip()}
        try{withRenderContext(g,()=>paint(g,0,0))}finally{State.view=keep;w2s=keepW;if(clip)g.restore()}return g.getImageData(0,0,T,T).data};
      // Main thread: the atlas's own painting, 128 px and 256 px.
      const ref=new Map();let mainMs=0;
      for(const hires of [1,2])for(const j of jobs){const t0=performance.now();const r=w3._paintTileForTest(j.tile.paint,hires,2);mainMs+=performance.now()-t0;ref.set(j.tile.key+'@'+hires,r)}
      let offMs=0;for(const hires of [1,2])for(const j of jobs){const r=ref.get(j.tile.key+'@'+hires);const t0=performance.now();offRef.set(j.tile.key+'@'+hires,paintOff(j.tile.paint,r.T,r.staged));offMs+=performance.now()-t0}
      // Worker: same scripts (page ?v=), the page's constants and helpers, the heraldry raster.
      const src=name=>[...document.scripts].map(s=>s.src).find(s=>s.includes('/src/'+name+'?')||s.endsWith('/src/'+name));
      const scripts=['settlement-util.js','settlement-wardrobe.js','heraldry-shapes.js','settlement-population-figures.js','settlement-combat-appearance.js','settlement-combat-anim.js'].map(src);
      const values={devicePixelRatio:window.devicePixelRatio};for(const n of ['U','VILLAGER_SKIN','HAIR_COLORS','REIGN_COLOR_1','REIGN_COLOR_2','REIGN_COLOR_1_DARK','REIGN_COLOR_2_DARK']){try{values[n]=(0,eval)(n)}catch{}}
      const fns={};for(const n of ['peasantHash','biomeHash','villagerHair','hashString']){try{const f=(0,eval)(n);if(typeof f==='function')fns[n]=f.toString()}catch{}}
      const returns={};for(const n of ['unitHelmet','unitShield']){try{const f=(0,eval)(n);if(typeof f==='function')returns[n]=f()}catch{}}
      const state={view:{...State.view},heraldry:State.heraldry,policies:State.policies,clock:{...State.clock},seed:State.seed,biome:State.biome};
      const img=window.__conquerHeraldryCanvas?.image?.(),heraldry=img?await createImageBitmap(img):null;
      const workerUrl=src('figure-tile-worker.js')||'/src/figure-tile-worker.js';
      const w=new Worker(workerUrl);
      const call=(msg,transfer=[])=>new Promise((res,rej)=>{w.onmessage=e=>e.data.type==='error'?rej(Error(e.data.message)):res(e.data);w.postMessage(msg,transfer)});
      await call({type:'init',scripts,values,fns,returns,state,spec:w3.tileSpec(),heraldry},heraldry?[heraldry]:[]);
      const compare=[],byType={},dumps=[];let sameAsOff=0,offVsHtml=0;const offDiffByType={};let pxDiff=0,pxMax=0,pxTotal=0,bigPx=0;let workerMs=0,rt=0;
      for(const hires of [1,2]){
        const batch=jobs.map(j=>{const r=ref.get(j.tile.key+'@'+hires);return{key:j.tile.key,T:r.T,span:2,clip:r.staged,job:j.tile.job}});
        const t0=performance.now();const res=await call({type:'paint',id:hires,tiles:batch});rt+=performance.now()-t0;
        res.tiles.forEach((t,i)=>{workerMs+=t.ms;const a=ref.get(t.key+'@'+hires).data,b=new Uint8ClampedArray(t.data);let n=0,max=0;
          for(let k=0;k<a.length;k++){const d=Math.abs(a[k]-b[k]);if(d){n++;if(d>max)max=d}}
          {const o=offRef.get(t.key+'@'+hires);let m=0;for(let k=0;k<o.length;k++)if(o[k]!==b[k])m++;if(!m)sameAsOff++;else{const ty=jobs[i].type;offDiffByType[ty]=(offDiffByType[ty]||0)+1}let q=0,qm=0,qp=0;for(let k=0;k<o.length;k+=4){let dd=0;for(let z=0;z<4;z++)dd=Math.max(dd,Math.abs(o[k+z]-a[k+z]));if(dd){qp++;qm=Math.max(qm,dd);if(dd>32)bigPx++}}if(qp)offVsHtml++;pxDiff+=qp;pxMax=Math.max(pxMax,qm);pxTotal+=o.length/4}
          const ty=jobs[i].type,s=byType[ty]||(byType[ty]={tiles:0,differ:0,max:0});s.tiles++;if(n){s.differ++;s.max=Math.max(s.max,max)}
          if(hires===2&&!dumps.some(d=>d.type===jobs[i].type)){const png=d=>{const c=document.createElement('canvas');c.width=t.T;c.height=t.T;c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d),t.T,t.T),0,0);return c.toDataURL()};const df=new Uint8ClampedArray(a.length);for(let k=0;k<a.length;k+=4){const d=Math.max(Math.abs(a[k]-b[k]),Math.abs(a[k+1]-b[k+1]),Math.abs(a[k+2]-b[k+2]),Math.abs(a[k+3]-b[k+3]));df[k]=d?255:a[k]*.3;df[k+1]=d?0:a[k+1]*.3;df[k+2]=d?0:a[k+2]*.3;df[k+3]=255}dumps.push({type:jobs[i].type,n,key:t.key,main:png(a),worker:png(b),diff:png(df)})}
          compare.push(n)});
      }
      // GPU check: 2 s at rest, then a burst of worker painting (the 256 px batch, 3 times).
      performance.mark('seg-start:0');await new Promise(r=>setTimeout(r,2000));performance.mark('seg-end:0');
      const big=jobs.map(j=>({key:j.tile.key,T:256,span:2,clip:true,job:j.tile.job}));
      performance.mark('seg-start:1');const tb=performance.now();for(let k=0;k<3;k++)await call({type:'paint',id:10+k,tiles:big});const burst=performance.now()-tb;performance.mark('seg-end:1');
      w.terminate();State.clock.speed=1;
      return{pxDiff,pxMax,pxTotal,bigPx,offDiffByType,sameAsOff,offVsHtml,offMs,dumps,jobs:jobs.length,tiles:compare.length,identical:compare.filter(n=>!n).length,byType,mainMs,workerMs,rt,burst,burstTiles:big.length*3,heraldry:!!heraldry,scripts:scripts.filter(Boolean).length};
    },MAX);
    await h.browser.stopTracing();
    const gpu=await gpuBusy(tf);try{fs.unlinkSync(tf)}catch{}
    console.log('factor',FACTOR,'soldiers',setup.soldiers,'| jobs',out.jobs,'| scripts',out.scripts,'| heraldry raster',out.heraldry);
    console.log('  tiles compared',out.tiles,'(128 and 256 px) | identical',out.identical,'| differing',out.tiles-out.identical);
    console.log('  worker tiles identical to the main thread painting on an OffscreenCanvas:',out.sameAsOff,'of',out.tiles,'| main OffscreenCanvas vs main page canvas: differing',out.offVsHtml,'| main OffscreenCanvas ms per tile',(out.offMs/out.tiles).toFixed(2),'| still differing by type',JSON.stringify(out.offDiffByType));
    console.log('  page canvas vs OffscreenCanvas on the main thread: pixels differing',(100*out.pxDiff/out.pxTotal).toFixed(3)+'% of all tile pixels, largest difference',out.pxMax,'levels,',out.bigPx,'pixels beyond 32 levels');
    for(const [t,s] of Object.entries(out.byType))console.log('   ',t.padEnd(12),'tiles',s.tiles,'differing',s.differ,s.differ?'(largest channel difference '+s.max+')':'');
    console.log('  ms per tile: main thread (paint + read)',(out.mainMs/out.tiles).toFixed(2),'| worker (paint)',(out.workerMs/out.tiles).toFixed(2),'| batch round trip',out.rt.toFixed(0),'ms for',out.tiles,'tiles');
    console.log('  GPU process busy: 2 s at rest',gpu(0).toFixed(0),'ms | worker burst',out.burstTiles,'tiles of 256 px in',out.burst.toFixed(0),'ms:',gpu(1).toFixed(0),'ms busy');
    if(process.env.DUMP){fs.mkdirSync(process.env.DUMP,{recursive:true});out.dumps.forEach((d,i)=>{for(const k of ['main','worker','diff'])fs.writeFileSync(path.join(process.env.DUMP,'tile-'+d.type.replace(/ /g,'_')+'-'+k+'.png'),Buffer.from(d[k].split(',')[1],'base64'))});console.log('  dumped',out.dumps.length,'pairs to',process.env.DUMP,out.dumps.map(d=>d.type+': '+d.n+' channel values differ').join(' | '))}
    console.log('  ERRORS',JSON.stringify(h.errors.slice(0,3)).slice(0,400));
  }finally{await h.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
