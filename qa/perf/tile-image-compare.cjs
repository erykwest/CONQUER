'use strict';
// W1 image decisions (workers): how do the soldier pose tiles change if (a) the main thread paints them on an
// OffscreenCanvas, the canvas type a worker has, and (b) the kingdom's arms come from a shared raster instead
// of the SVG drawn as a vector? For real poses of both armies (CAMPAL, lib.cjs, HOLD) at 256 px, four
// variants: today (page canvas, SVG arms), canvas only (OffscreenCanvas, SVG arms), canvas + arms raster
// 320 x 200, canvas + arms raster 1280 x 800 (the SVG drawn on a canvas of that size), and for reference the
// arms from createImageBitmap of the SVG. Prints per variant the share of differing pixels against today
// and the largest difference; writes OUT/tile-compare.png: one row per pose, today | proposed | differences
// (red), cropped to the figure and enlarged 4x without smoothing, and OUT/tile-compare-actual.png at the
// size a card has on screen at the closest zoom (scale 4: half the 256 px tile).
// [MAX=12] [VARIANT=raster320|raster1280] [OUT=<dir>] [ROOT=<checkout>] node qa/perf/tile-image-compare.cjs
const fs=require('node:fs'),path=require('node:path');
const {open,startBattle,waitContact,pause}=require('./lib.cjs');
const MAX=+(process.env.MAX||12),VARIANT=process.env.VARIANT||'raster1280',OUT=process.env.OUT||'';
(async()=>{
  const h=await open();
  try{
    await startBattle(h.page,1,'on');await waitContact(h.page,true);await pause(1500);
    const out=await h.page.evaluate(async([MAX,VARIANT])=>{
      State.clock.speed=0;
      const anim=ConquerCombatAnim,w3=ConquerWorld3D,look=window.ConquerCombatAppearance,spec=w3.tileSpec(),T=256;
      // jobs: one of each (side, type), still and in a blow, views S and SW
      const groups=new Map();
      for(const u of [...State.combat.units,...State.combat.enemy]){if(u.defeated||(u.kind!=='infantry'&&u.kind!=='archer'))continue;
        const hostile=State.combat.enemy.includes(u),base=u.kind==='archer'?'archer':'spearman',type=look?.typeOf(u,base)||base,k=(hostile?'enemy ':'')+type+(u.standardBearer?' (standard)':'');
        if(!groups.has(k))groups.set(k,{u,hostile,type,label:k})}
      const jobs=[];
      for(const g of groups.values())for(const [view,attack] of [['S',0],['SW',.5]]){
        if(jobs.length>=MAX)break;
        const livery=g.hostile?window.ConquerCombatRules?.liveryOf(g.u.faction||'dev_hostile'):null,a=view==='S'?Math.PI/2:Math.PI*.75;
        const pose={dirX:Math.cos(a),dirY:Math.sin(a),attack,flash:0,ready:1,bob:0,fall:0,alpha:1,blood:0,spray:0,appearance:look?.lookOf(g.u)};
        const tile=anim._tileForTest(g.type,livery,pose,view,false);if(tile)jobs.push({tile,label:g.label+' · '+view+(attack?' colpo':'')});
      }
      const heraldry=window.__conquerHeraldryCanvas,img=heraldry.image();
      // the arms raster: the SVG drawn by the page's own drawImage on a canvas of that size (createImageBitmap of the SVG loses the charge's colours)
      const raster=(w,hh)=>{const c=new OffscreenCanvas(w,hh);c.getContext('2d').drawImage(img,0,0,w,hh);return c};
      const bmp320=raster(320,200),bmp1280=raster(1280,800),bmpSvg=await createImageBitmap(img);
      const keepPaint=heraldry.paint;
      const paintOn=(canvas,paint,arms)=>{
        const g=canvas.getContext('2d',{willReadFrequently:true}),keep=State.view,keepW=w2s;
        State.view={...keep,scale:spec.SOLDIER_SR*(T/spec.SOLDIER_TILE)/2};w2s=()=>({x:T/2,y:T*spec.SOLDIER_FEET});
        if(arms)heraldry.paint=(c,x,y,w,hh)=>{c.drawImage(arms,x,y,w,hh);return true};
        g.save();g.beginPath();g.rect(0,0,T,T);g.clip();
        try{withRenderContext(g,()=>paint(g,0,0))}finally{State.view=keep;w2s=keepW;heraldry.paint=keepPaint;g.restore()}
        return g.getImageData(0,0,T,T).data};
      const variants={canvas:null,bitmapSvg:bmpSvg,raster320:bmp320,raster1280:bmp1280};
      const stats={canvas:{px:0,max:0,over32:0},bitmapSvg:{px:0,max:0,over32:0},raster320:{px:0,max:0,over32:0},raster1280:{px:0,max:0,over32:0}};
      const rows=[];
      for(const j of jobs){
        const today=w3._paintTileForTest(j.tile.paint,2,2).data;
        const res={};
        for(const [k,arms] of Object.entries(variants)){
          const d=paintOn(new OffscreenCanvas(T,T),j.tile.paint,arms);res[k]=d;
          for(let i=0;i<d.length;i+=4){let m=0;for(let z=0;z<4;z++)m=Math.max(m,Math.abs(d[i+z]-today[i+z]));if(m){stats[k].px++;stats[k].max=Math.max(stats[k].max,m);if(m>32)stats[k].over32++}}
        }
        rows.push({label:j.label,today,proposed:res[VARIANT]});
      }
      // composite: crop the figure, enlarge 3x (nearest), today | proposed | differences
      const cx=76,cy=120,cw=104,ch=112,Z=4,pad=8,labelH=18;
      const toCanvas=(d)=>{const c=new OffscreenCanvas(T,T);c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d),T,T),0,0);return c};
      const diffOf=(a,b)=>{const d=new Uint8ClampedArray(a.length);for(let i=0;i<a.length;i+=4){let m=0;for(let z=0;z<4;z++)m=Math.max(m,Math.abs(a[i+z]-b[i+z]));
        if(m){d[i]=255;d[i+1]=0;d[i+2]=0;d[i+3]=255}else{const al=a[i+3]/255;d[i]=a[i]*.35*al+235*(1-al);d[i+1]=a[i+1]*.35*al+235*(1-al);d[i+2]=a[i+2]*.35*al+235*(1-al);d[i+3]=255}}return d};
      const W=3*(cw*Z+pad)+pad,H=rows.length*(ch*Z+labelH+pad)+pad+28;
      const comp=new OffscreenCanvas(W,H),cg=comp.getContext('2d');cg.fillStyle='#f3efe6';cg.fillRect(0,0,W,H);cg.imageSmoothingEnabled=false;
      cg.fillStyle='#222';cg.font='bold 16px sans-serif';
      ['Oggi','Proposta','Pixel diversi (rosso)'].forEach((t,i)=>cg.fillText(t,pad+i*(cw*Z+pad)+4,20));
      rows.forEach((r,ri)=>{const y0=28+ri*(ch*Z+labelH+pad);cg.fillStyle='#444';cg.font='13px sans-serif';cg.fillText(r.label,pad+4,y0+13);
        [r.today,r.proposed,diffOf(r.today,r.proposed)].forEach((d,ci)=>{const c=toCanvas(d),x=pad+ci*(cw*Z+pad),y=y0+labelH;
          cg.fillStyle=ci===2?'#ebebeb':'#d9d3c4';cg.fillRect(x,y,cw*Z,ch*Z);cg.drawImage(c,cx,cy,cw,ch,x,y,cw*Z,ch*Z)})});
      // actual size: the card at scale 4 is half the tile (128 px), today | proposed side by side for every pose
      const aw=128,act=new OffscreenCanvas(rows.length*(aw*2+12)+12,aw+40),ag=act.getContext('2d');ag.fillStyle='#d9d3c4';ag.fillRect(0,0,act.width,act.height);
      ag.fillStyle='#222';ag.font='12px sans-serif';ag.fillText('Dimensione reale alla zoom massimo (scala 4): a coppie, oggi | proposta',8,14);
      rows.forEach((r,i)=>{const x=12+i*(aw*2+12);ag.imageSmoothingEnabled=true;ag.imageSmoothingQuality='high';ag.drawImage(toCanvas(r.today),x,22,aw,aw);ag.drawImage(toCanvas(r.proposed),x+aw,22,aw,aw)});
      const url=async c=>{const b=await c.convertToBlob({type:'image/png'});return await new Promise(res=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.readAsDataURL(b)})};
      const tiles=jobs.length,pixels=tiles*T*T;
      return{tiles,pixels,stats,labels:rows.map(r=>r.label),png:await url(comp),actual:await url(act)};
    },[MAX,VARIANT]);
    console.log('poses',out.tiles,'(256 px):',out.labels.join(' | '));
    for(const [k,s] of Object.entries(out.stats))console.log(' ',k.padEnd(11),'differing pixels against today',(100*s.px/out.pixels).toFixed(3)+'%',' largest difference',s.max,' beyond 32 levels',s.over32,'pixels (',(s.over32/out.tiles).toFixed(1),'per pose)');
    if(OUT){fs.mkdirSync(OUT,{recursive:true});
      fs.writeFileSync(path.join(OUT,'tile-compare.png'),Buffer.from(out.png.split(',')[1],'base64'));
      fs.writeFileSync(path.join(OUT,'tile-compare-actual.png'),Buffer.from(out.actual.split(',')[1],'base64'));
      console.log('  written',path.join(OUT,'tile-compare.png'),'and tile-compare-actual.png (proposed =',VARIANT+')')}
    console.log('  ERRORS',JSON.stringify(h.errors.slice(0,3)).slice(0,300));
  }finally{await h.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
