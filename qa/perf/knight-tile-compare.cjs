'use strict';
// WORKERS-W2 image check: the knights' card tiles (128 px, ConquerMounted2D.drawView) as on main (page
// canvas, the realm arms as the SVG image) and with W1/W2 (OffscreenCanvas, arms as Canvas paths), for real
// knights of the CAMPAL battle (lib.cjs, HOLD) seen from several camera turns. Prints the share of differing
// pixels and the largest difference; writes OUT/knight-compare.png (today | W2 | differences in red, 4x,
// no smoothing) and OUT/knight-compare-actual.png (pairs at card size).
// [MAX=12] [OUT=<dir>] [ROOT=<checkout>] node qa/perf/knight-tile-compare.cjs
const fs=require('node:fs'),path=require('node:path');
const {open,startBattle,waitContact,installSegments,pause}=require('./lib.cjs');
const MAX=+(process.env.MAX||12),OUT=process.env.OUT||'';
(async()=>{
  const h=await open();
  try{
    await startBattle(h.page,1,'on');await waitContact(h.page,true);await installSegments(h.page);await pause(1500);
    await h.page.waitForFunction(()=>ConquerWorld3D.atlasStats().hi.on,null,{timeout:30000});
    const out=await h.page.evaluate(async MAX=>{
      State.clock.speed=0;
      const w3=ConquerWorld3D,caps=new Map(),keep=w3.figure;
      // The knights' cards queued while the camera turns: key and paint closure, one per key.
      w3.figure=function(p,z,key,paint,id,mirror,card){if(String(key).startsWith('knight|')&&!caps.has(key)&&caps.size<MAX*4)caps.set(key,paint);return keep.apply(this,arguments)};
      window.__perfFrame('close');const r0=State.view.rotation||0;
      try{for(let i=0;i<16;i++){setCameraRotation(r0+i*Math.PI/8);draw();await new Promise(r=>setTimeout(r,30))}}finally{w3.figure=keep;setCameraRotation(r0)}
      // one per view and action, up to MAX
      const picked=[],seen=new Set();for(const [key,paint] of caps){const k=key.split('|'),tag=k[1]+'|'+k.slice(-3).join(',');if(seen.has(tag))continue;seen.add(tag);picked.push({key,paint,label:'cavaliere · '+k[1]+(k[3]&&k[3]!=='idle'?' · '+k[3]:'')+(k[2]&&k[2]!=='null'?' fase '+k[2]:'')});if(picked.length>=MAX)break}
      const keepImage=w3.perfSwitch.tileImage,rows=[];let px=0,max=0,over32=0,total=0;
      // canvas only: OffscreenCanvas with the SVG arms (no paintArms to swap in): what the canvas alone changes.
      const SH=window.ConquerHeraldryShapes,co={vsToday:{px:0,max:0,over32:0},w2VsCanvas:{px:0,max:0,over32:0}};
      const acc=(st,a,b)=>{for(let i=0;i<a.length;i+=4){let m=0;for(let z=0;z<4;z++)m=Math.max(m,Math.abs(a[i+z]-b[i+z]));if(m){st.px++;st.max=Math.max(st.max,m);if(m>32)st.over32++}}};
      for(const j of picked){
        w3.perfSwitch.tileImage=false;const today=w3._paintTileForTest(j.paint,1,1);
        w3.perfSwitch.tileImage=true;const now=w3._paintTileForTest(j.paint,1,1);
        window.ConquerHeraldryShapes={...SH,paintArms:undefined};let canvasOnly;try{canvasOnly=w3._paintTileForTest(j.paint,1,1)}finally{window.ConquerHeraldryShapes=SH}
        acc(co.vsToday,canvasOnly.data,today.data);acc(co.w2VsCanvas,now.data,canvasOnly.data);
        const a=today.data,b=now.data;for(let i=0;i<a.length;i+=4){let m=0;for(let z=0;z<4;z++)m=Math.max(m,Math.abs(a[i+z]-b[i+z]));if(m){px++;max=Math.max(max,m);if(m>32)over32++}}
        total+=a.length/4;rows.push({label:j.label,T:today.T,today:a,proposed:b,paths:now.paths});
      }
      w3.perfSwitch.tileImage=keepImage;
      const T=rows[0]?.T||128,Z=4,pad=8,labelH=18,cw=T,ch=T;
      const toCanvas=d=>{const c=new OffscreenCanvas(T,T);c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d),T,T),0,0);return c};
      const diffOf=(a,b)=>{const d=new Uint8ClampedArray(a.length);for(let i=0;i<a.length;i+=4){let m=0;for(let z=0;z<4;z++)m=Math.max(m,Math.abs(a[i+z]-b[i+z]));
        if(m){d[i]=255;d[i+1]=0;d[i+2]=0;d[i+3]=255}else{const al=a[i+3]/255;d[i]=a[i]*.35*al+235*(1-al);d[i+1]=a[i+1]*.35*al+235*(1-al);d[i+2]=a[i+2]*.35*al+235*(1-al);d[i+3]=255}}return d};
      const W=3*(cw*Z+pad)+pad,H=rows.length*(ch*Z+labelH+pad)+pad+28,comp=new OffscreenCanvas(W,H),cg=comp.getContext('2d');
      cg.fillStyle='#f3efe6';cg.fillRect(0,0,W,H);cg.imageSmoothingEnabled=false;cg.fillStyle='#222';cg.font='bold 16px sans-serif';
      ['Oggi (main)','W2 (OffscreenCanvas, stemma a percorsi)','Pixel diversi (rosso)'].forEach((t,i)=>cg.fillText(t,pad+i*(cw*Z+pad)+4,20));
      rows.forEach((r,ri)=>{const y0=28+ri*(ch*Z+labelH+pad);cg.fillStyle='#444';cg.font='13px sans-serif';cg.fillText(r.label,pad+4,y0+13);
        [r.today,r.proposed,diffOf(r.today,r.proposed)].forEach((d,ci)=>{const x=pad+ci*(cw*Z+pad),y=y0+labelH;cg.fillStyle=ci===2?'#ebebeb':'#d9d3c4';cg.fillRect(x,y,cw*Z,ch*Z);cg.drawImage(toCanvas(d),0,0,T,T,x,y,cw*Z,ch*Z)})});
      const aw=T/2,act=new OffscreenCanvas(rows.length*(aw*2+12)+12,aw+40),ag=act.getContext('2d');ag.fillStyle='#d9d3c4';ag.fillRect(0,0,act.width,act.height);
      ag.fillStyle='#222';ag.font='12px sans-serif';ag.fillText('Dimensione della carta alla zoom massimo: a coppie, oggi | W2',8,14);
      rows.forEach((r,i)=>{const x=12+i*(aw*2+12);ag.imageSmoothingEnabled=true;ag.imageSmoothingQuality='high';ag.drawImage(toCanvas(r.today),x,22,aw,aw);ag.drawImage(toCanvas(r.proposed),x+aw,22,aw,aw)});
      const url=async c=>{const b=await c.convertToBlob({type:'image/png'});return await new Promise(res=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.readAsDataURL(b)})};
      return{co,captured:caps.size,tiles:rows.length,labels:rows.map(r=>r.label),px,max,over32,total,paths:rows.every(r=>r.paths),png:rows.length?await url(comp):null,actual:rows.length?await url(act):null};
    },MAX);
    console.log('knight cards captured',out.captured,'| compared',out.tiles,'(128 px):',out.labels.join(' | '));
    console.log('  W2 against today: differing pixels',(100*out.px/Math.max(1,out.total)).toFixed(3)+'%','largest difference',out.max,'| beyond 32 levels',out.over32,'(',(out.over32/Math.max(1,out.tiles)).toFixed(1),'per tile) | arms as paths',out.paths);
    for(const [k,st] of Object.entries(out.co))console.log('  '+(k==='vsToday'?'canvas only against today':'W2 against canvas only (the arms as paths)')+': differing pixels',(100*st.px/Math.max(1,out.total)).toFixed(3)+'%','largest',st.max,'| beyond 32',st.over32,'(',(st.over32/Math.max(1,out.tiles)).toFixed(1),'per tile)');
    if(OUT&&out.png){fs.mkdirSync(OUT,{recursive:true});
      fs.writeFileSync(path.join(OUT,'knight-compare.png'),Buffer.from(out.png.split(',')[1],'base64'));
      fs.writeFileSync(path.join(OUT,'knight-compare-actual.png'),Buffer.from(out.actual.split(',')[1],'base64'));
      console.log('  written',path.join(OUT,'knight-compare.png'),'and knight-compare-actual.png')}
    console.log('  ERRORS',JSON.stringify(h.errors.slice(0,3)).slice(0,300));
  }finally{await h.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
