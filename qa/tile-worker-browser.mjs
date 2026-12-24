import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
// WORKERS-W1 (16/12/2026): soldier pose tiles painted in src/figure-tile-worker.js.
// 1. The arms as Canvas paths: the contours each charge leaves out of its source sheet paint nothing
//    inside it: the whole sheet clipped and the kept contours plus the cut ones moved far away paint the
//    same pixels (every symbol, three sizes, a foreshortened view). Against the whole sheet the crop
//    itself may differ in a few outline pixels of a tiny foreshortened charge: Skia strokes a path by its
//    complexity (the cut contours moved off the canvas change them alike). The arms stay close to the SVG.
// 2. Real poses of the CAMPAL armies: the worker's tiles are the same to the pixel as the tiles the game
//    paints on the main thread (OffscreenCanvas, arms as paths), at 128 and 256 px.
// 3. In the battle, every pose repainted by the worker (perfSwitch.tileWorkerAll) gives the same picture,
//    to the pixel, as the same path painted on the main thread (tileWorkerLocal): slots, upload, mips.
const base=process.env.CONQUER_QA_URL||'http://127.0.0.1:4173';
const out='output/playwright/tile-worker';fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROME||undefined,args:['--use-angle=swiftshader','--enable-webgl']});
try{
  const page=await browser.newPage({viewport:{width:1100,height:760}}),errors=[];
  page.on('pageerror',e=>errors.push(String(e.stack||e)));
  page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text())});
  await page.goto(base+'/index.html?world3d=1',{waitUntil:'load',timeout:120000});
  await page.waitForFunction(()=>window.ConquerCampalBattle&&typeof draw==='function'&&!!window.ConquerWorld3D?.paintLater&&!!window.__conquerHeraldryCanvas?.image?.(),null,{timeout:60000});

  // 1. Arms
  const arms=await page.evaluate(()=>{
    const SH=window.ConquerHeraldryShapes,res=[];
    const paintCharge=(g,path,box,sw)=>{const [bx,by,bw,bh]=box,s=Math.min(66/bw,66/bh);g.save();g.beginPath();g.rect(47,17,66,66);g.clip();
      g.translate(47+(66-bw*s)/2-bx*s,17+(66-bh*s)/2-by*s);g.scale(s,s);g.fillStyle='#111111';g.fill(path);g.strokeStyle='#f5e8c8';g.lineWidth=sw/s;g.lineJoin='round';g.lineCap='round';g.stroke(path);g.restore()};
    for(const sym of window.CONQUER_HERALDRY_SYMBOLS){
      const ch=SH.chargePath(sym.id),whole=new Path2D(window.CONQUER_HERALDRY_SOURCES[sym.source].path);
      const moved=new Path2D(ch.d);moved.addPath(new Path2D(ch.cut()),new DOMMatrix([1,0,0,1,1e5,1e5]));
      for(const [w,h,sx] of [[160,100,1],[40,25,1],[22,29,.42]]){
        const shot=path=>{const c=new OffscreenCanvas(w,h),g=c.getContext('2d',{willReadFrequently:true});g.scale(sx*w/160,h/100);paintCharge(g,path,ch.viewBox,1.5*160/w);return g.getImageData(0,0,w,h).data};
        const cmp=(a,b)=>{let n=0,max=0;for(let i=0;i<a.length;i+=4){let m=0;for(let z=0;z<4;z++)m=Math.max(m,Math.abs(a[i+z]-b[i+z]));if(m){n++;max=Math.max(max,m)}}return{n,max}};
        const W=shot(whole),crop=cmp(shot(ch.path),W),cut=cmp(shot(moved),W);
        res.push({id:sym.id,w,h,sx,kept:ch.contours,of:ch.of,cut:cut.n,differ:crop.n,max:crop.max,pixels:w*h});
      }
    }
    // The arms as paths against the SVG raster at 320 x 200 (the editor's own size): the same layout.
    const img=window.__conquerHeraldryCanvas.image(),W=320,H=200;
    const svg=new OffscreenCanvas(W,H),gs=svg.getContext('2d',{willReadFrequently:true});gs.drawImage(img,0,0,W,H);
    const pth=new OffscreenCanvas(W,H),gp=pth.getContext('2d',{willReadFrequently:true});SH.paintArms(gp,0,0,W,H,State.heraldry);
    const A=gs.getImageData(0,0,W,H).data,B=gp.getImageData(0,0,W,H).data;let far=0;for(let i=0;i<A.length;i+=4){let m=0;for(let z=0;z<3;z++)m=Math.max(m,Math.abs(A[i+z]-B[i+z]));if(m>64)far++}
    return{res,far,pixels:W*H};
  });
  const bad=arms.res.filter(r=>r.cut),exact=arms.res.filter(r=>!r.differ).length;
  assert.equal(bad.length,0,'the contours a charge leaves out paint nothing inside it: '+JSON.stringify(bad.slice(0,4)));
  assert.ok(arms.res.every(r=>r.kept>0&&r.kept<r.of),'each charge keeps a part of its sheet');
  assert.ok(arms.far/arms.pixels<.01,'the arms as paths follow the SVG layout ('+arms.far+' pixels far off of '+arms.pixels+')');
  console.log('PASS arms as Canvas paths: '+arms.res.length+' charges, the contours cut out paint nothing inside ('+exact+' of the crops identical to the whole sheet as they are, largest outline difference '+Math.max(...arms.res.map(r=>r.max))+' levels in '+Math.max(...arms.res.map(r=>r.differ))+' pixels); '+(100*arms.far/arms.pixels).toFixed(2)+'% far from the SVG at 320x200');

  // 2. Worker tiles against main-thread tiles
  await page.evaluate(()=>{State.daylightOverride='day';ConquerCampalBattle.start();State.clock.speed=0;draw()});
  await page.waitForFunction(()=>ConquerWorld3D.active(),null,{timeout:30000});
  // start() sets the game clock running by itself (speed 1) once the scene is calm, up to 4 s or more
  // later on a slow runner: pausing before that is undone and the armies march between two pictures.
  // So the pause comes after it, and the pictures below check that it held.
  await page.waitForFunction(()=>State.clock.speed>0,null,{timeout:60000});
  await page.evaluate(()=>setTimeSpeed(0));
  const tiles=await page.evaluate(async()=>{
    const anim=ConquerCombatAnim,w3=ConquerWorld3D,look=window.ConquerCombatAppearance,jobs=[],seen=new Set();
    const men=[...State.combat.units,...State.combat.enemy].filter(u=>!u.defeated&&(u.kind==='infantry'||u.kind==='archer'));
    for(const u of men){if(jobs.length>=40)break;const hostile=State.combat.enemy.includes(u),base=u.kind==='archer'?'archer':'spearman',type=look?.typeOf(u,base)||base;
      const livery=hostile?window.ConquerCombatRules?.liveryOf(u.faction||'dev_hostile'):null;
      for(const [view,attack,a] of [['S',0,90],['SW',.5,135],['E',1,0]]){const r=a*Math.PI/180;
        const tile=anim._tileForTest(type,livery,{dirX:Math.cos(r),dirY:Math.sin(r),attack,flash:0,ready:1,bob:0,fall:0,alpha:1,blood:0,spray:0,appearance:look?.lookOf(u)},view,false);
        if(tile&&!seen.has(tile.key)){seen.add(tile.key);jobs.push(tile)}}}
    const init=w3._tileWorkerInitForTest(),w=new Worker(init.url);
    const call=msg=>new Promise((res,rej)=>{w.onmessage=e=>e.data.type==='error'?rej(Error(e.data.message)):res(e.data);w.postMessage(msg)});
    await call(init.message);
    const out=[];
    for(const hires of [1,2]){
      const ref=jobs.map(j=>w3._paintTileForTest(j.paint,hires,2));
      if(!ref[0].paths){out.push({hires,skipped:'atlas '+ref[0].T+' px is not staged on this GPU'});continue}
      const got=await call({type:'paint',id:hires,tiles:jobs.map((j,i)=>({key:j.key,T:ref[i].T,span:2,clip:true,job:j.job}))});
      let differ=0;got.tiles.forEach((t,i)=>{const a=ref[i].data,b=new Uint8ClampedArray(t.data);for(let k=0;k<a.length;k++)if(a[k]!==b[k]){differ++;break}});
      out.push({hires,T:ref[0].T,tiles:jobs.length,differ});
    }
    w.terminate();
    return out;
  });
  // 2b. Knights (WORKERS-W2): the eight views, still and at a walk and a charge phase, realm arms and a livery.
  const knights=await page.evaluate(async()=>{
    const w3=ConquerWorld3D,init=w3._tileWorkerInitForTest();
    if(!init.knights)return{skipped:'no knight painters on this page'};
    const jobs=[];
    for(const view of window.ConquerMounted2D.VIEW_NAMES)for(const [mode,phase,paint] of [['walk',null,true],['walk',3,true],['run',5,false]])
      jobs.push({kind:'knight',sizeU:5.75,o:{kind:'knight',facing:view==='E'||view==='NE'||view==='SE'?1:-1,mode,from:mode,blend:1,t:0,seed:3,coat:'grey',
        pose:{attack:0,ready:0,flash:0,fall:0,alpha:1},livery:paint?{main:'#b53636',alt:'#eac15b'}:{main:'#2f5d8a',alt:'#1c1c1c'},paint,crest:null,helmet:null,shield:null,view,phase}});
    const ref=jobs.map(j=>w3._paintJobForTest(j,1,1));
    if(!ref[0].paths)return{skipped:'the 128 px atlas is not staged on this GPU'};
    const w=new Worker(init.url),call=msg=>new Promise((res,rej)=>{w.onmessage=e=>e.data.type==='error'?rej(Error(e.data.message)):res(e.data);w.postMessage(msg)});
    await call(init.message);
    const got=await call({type:'paint',id:'k',tiles:jobs.map((j,i)=>({key:'k'+i,T:ref[i].T,span:1,clip:true,job:j}))});w.terminate();
    let differ=0,ink=0;got.tiles.forEach((t,i)=>{const a=ref[i].data,b=new Uint8ClampedArray(t.data);let n=0;for(let k=0;k<a.length;k++)if(a[k]!==b[k])n++;if(n)differ++;for(let k=3;k<a.length;k+=4)if(a[k])ink++});
    return{tiles:jobs.length,differ,ink,T:ref[0].T};
  });
  if(knights.skipped)console.log('SKIP knight tiles: '+knights.skipped);
  else{
    assert.ok(knights.ink>knights.tiles*500,'the knight tiles are painted ('+knights.ink+' opaque pixels)');
    assert.equal(knights.differ,0,'knight tiles from the worker identical to the main thread ('+knights.differ+' of '+knights.tiles+' differ)');
    console.log('PASS knight tiles identical to the main thread: '+knights.tiles+' poses (8 views, walk and charge) at '+knights.T+' px');
  }
  for(const t of tiles){
    if(t.skipped){console.log('SKIP worker tiles at tier '+t.hires+': '+t.skipped);continue}
    assert.equal(t.differ,0,'worker tiles identical to the main thread at '+t.T+' px ('+t.differ+' of '+t.tiles+' differ)');
    console.log('PASS worker tiles identical to the main thread: '+t.tiles+' poses at '+t.T+' px');
  }

  // 3. The battle picture: every pose repainted by the worker against the same path on the main thread.
  // The forced daylight eases in: the shots wait until the light is steady.
  await page.waitForFunction(()=>!window.ConquerAmbientLight?.isTransitioning?.(),null,{timeout:60000});
  const game=await page.evaluate(async()=>{
    // The battle is paused (above); the figures' animation clock stops too.
    const day=State.clock.day;
    const w3=ConquerWorld3D,s=w3.perfSwitch,rect=wrap.getBoundingClientRect(),t=performance.now()/1000;
    ConquerCombatAnim.setClock(t);window.ConquerGore?.setEnabled?.(false);
    const frame=scale=>{State.view.scale=scale;for(let i=0;i<4;i++){const p=w2s({x:100,y:100},0);State.view.x+=rect.width/2-p.x;State.view.y+=rect.height/2-p.y}cameraChanged()};
    const res=[];
    for(const scale of [1.6,6]){   // 128 px tiles; 256 px (scale x dpr above 4)
      frame(scale);await new Promise(r=>setTimeout(r,700));   // past the camera settle time
      const shot=async local=>{await w3.tileWorkerIdle();w3._clearAtlasesForTest();s.tileWorker=true;s.tileWorkerAll=true;s.tileWorkerLocal=local;w3.tileWorkerStats(true);
        draw();const st=await w3.tileWorkerIdle();draw();draw();const g=canvas.getContext('2d');return{data:g.getImageData(0,0,canvas.width,canvas.height).data,st}};
      const L=await shot(true),W=await shot(false),L2=await shot(true);
      const last0=(canvas.height-1)*canvas.width;let noise=0;for(let i=0;i<last0*4;i+=4)if(L.data[i]!==L2.data[i]||L.data[i+1]!==L2.data[i+1]||L.data[i+2]!==L2.data[i+2])noise++;
      s.tileWorkerAll=false;s.tileWorkerLocal=false;
      const last=(canvas.height-1)*canvas.width;let n=0;for(let i=0;i<last*4;i+=4)if(L.data[i]!==W.data[i]||L.data[i+1]!==W.data[i+1]||L.data[i+2]!==W.data[i+2])n++;
      // On a difference, the pictures and a mask of it (red) for the CI artifact.
      const png=(a,b)=>{const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;const g=c.getContext('2d'),im=g.createImageData(c.width,c.height);
        for(let i=0;i<a.length;i+=4){const d=a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2];im.data[i]=d?255:a[i]*.35;im.data[i+1]=d?0:a[i+1]*.35;im.data[i+2]=d?0:a[i+2]*.35;im.data[i+3]=255}
        g.putImageData(im,0,0);return c.toDataURL('image/png')};
      res.push({scale,moved:State.clock.speed!==0||State.clock.day!==day,differ:n,noise,local:L.st,worker:W.st,noisePng:noise?png(L.data,L2.data):null,diffPng:n?png(L.data,W.data):null});
    }
    ConquerCombatAnim.setClock(null);
    return res;
  });
  for(const r of game)for(const k of ['noisePng','diffPng'])if(r[k])fs.writeFileSync(out+'/battle-'+r.scale+'-'+k.replace('Png','')+'.png',Buffer.from(r[k].split(',')[1],'base64'));
  for(const r of game){
    assert.equal(r.worker.state,'ready','the worker started ('+r.worker.state+')');
    assert.ok(r.worker.arrived>0&&r.worker.pending===0,'poses arrived from the worker at scale '+r.scale+': '+JSON.stringify(r.worker));
    assert.equal(r.moved,false,'battle at scale '+r.scale+': the game clock stayed paused');
    assert.equal(r.noise,0,'battle at scale '+r.scale+': two main-thread pictures are the same ('+r.noise+' pixels differ: the scene is not still)');
    assert.equal(r.differ,0,'battle at scale '+r.scale+': the worker picture is the main-thread picture ('+r.differ+' pixels differ)');
    console.log('PASS battle at scale '+r.scale+': '+r.worker.arrived+' poses from the worker, picture identical to the same path on the main thread');
  }
  assert.deepEqual(errors,[],'no page errors');
}finally{await browser.close()}
