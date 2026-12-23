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
// W1 (16/12): the arms as Canvas paths (ConquerHeraldryShapes.paintArms), outline STROKES wide, in the
// caller's space (paths<w>) or in tile pixels (pathsDev<w>); each also against the canvas-only variant
// (the same canvas, the SVG arms): what the paths alone change. TILE=128 for the 128 px tiles.
// VIEWS: the views of each pose (still, then a blow, alternating), S and SW by default.
// [MAX=12] [TILE=256] [STROKES=1,1.5] [VIEWS=S,SW] [VARIANT=raster320|raster1280|paths1.5|...] [OUT=<dir>] [ROOT=<checkout>] node qa/perf/tile-image-compare.cjs
const fs=require('node:fs'),path=require('node:path');
const {open,startBattle,waitContact,pause}=require('./lib.cjs');
const MAX=+(process.env.MAX||12),VARIANT=process.env.VARIANT||'raster1280',OUT=process.env.OUT||'',TILE=+(process.env.TILE||256),STROKES=(process.env.STROKES||'1,1.5').split(',').map(Number),VIEWS=(process.env.VIEWS||'S,SW').split(',');
(async()=>{
  const h=await open();
  try{
    await startBattle(h.page,1,'on');await waitContact(h.page,true);await pause(1500);
    await h.page.waitForFunction(()=>ConquerWorld3D.atlasStats().hi.on,null,{timeout:30000});   // World 3D has drawn: the 128/256 px atlases are known
    const out=await h.page.evaluate(async([MAX,VARIANT,T,STROKES,VIEWS])=>{
      State.clock.speed=0;
      const anim=ConquerCombatAnim,w3=ConquerWorld3D,look=window.ConquerCombatAppearance,spec=w3.tileSpec();
      // today: the page canvas and the SVG arms (perfSwitch.tileImage off); game: the tile as the game paints it now.
      const keepImage=w3.perfSwitch.tileImage;w3.perfSwitch.tileImage=false;
      // jobs: one of each (side, type), still and in a blow, views S and SW
      const groups=new Map();
      for(const u of [...State.combat.units,...State.combat.enemy]){if(u.defeated||(u.kind!=='infantry'&&u.kind!=='archer'))continue;
        const hostile=State.combat.enemy.includes(u),base=u.kind==='archer'?'archer':'spearman',type=look?.typeOf(u,base)||base,k=(hostile?'enemy ':'')+type+(u.standardBearer?' (standard)':'');
        if(!groups.has(k))groups.set(k,{u,hostile,type,label:k})}
      const jobs=[];
      const DEG={E:0,SE:45,S:90,SW:135,W:180,NW:225,N:270,NE:315};
      for(const g of groups.values())for(const [view,attack] of VIEWS.map((v,i)=>[v,i%2?.5:0])){
        if(jobs.length>=MAX)break;
        const livery=g.hostile?window.ConquerCombatRules?.liveryOf(g.u.faction||'dev_hostile'):null,a=DEG[view]*Math.PI/180;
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
        if(typeof arms==='function')heraldry.paint=arms;
        else if(arms)heraldry.paint=(c,x,y,w,hh)=>{c.drawImage(arms,x,y,w,hh);return true};
        g.save();g.beginPath();g.rect(0,0,T,T);g.clip();
        try{withRenderContext(g,()=>paint(g,0,0))}finally{State.view=keep;w2s=keepW;heraldry.paint=keepPaint;g.restore()}
        return g.getImageData(0,0,T,T).data};
      const SH=window.ConquerHeraldryShapes;
      // pathsDev: the same paths with the outline in tile pixels (the canvas transform taken out).
      const devArms=sw=>(c,x,y,w,hh)=>{const A={...SH.DEFAULT,...(State.heraldry||{})},ch=SH.chargePath(A.symbol);
        c.save();c.translate(x,y);c.scale(w/160,hh/100);c.save();c.scale(1.6,1);c.fillStyle=A.c2;c.fillRect(0,0,100,100);const f=SH.PATTERNS[A.pattern];if(f){c.fillStyle=A.c1;c.fill(new Path2D(f))}c.restore();
        if(ch){const [bx,by,bw,bh]=ch.viewBox,s=Math.min(66/bw,66/bh),ox=47+(66-bw*s)/2-bx*s,oy=17+(66-bh*s)/2-by*s;c.beginPath();c.rect(47,17,66,66);c.clip();
          const m=c.getTransform().translate(ox,oy).scale(s),p=new Path2D();p.addPath(ch.path,m);c.setTransform(1,0,0,1,0,0);
          c.fillStyle=A.c3;c.fill(p);c.strokeStyle=A.c4;c.lineWidth=sw;c.lineJoin='round';c.lineCap='round';c.stroke(p)}
        c.restore();return true};
      const variants={canvas:null,bitmapSvg:bmpSvg,raster320:bmp320,raster1280:bmp1280};
      for(const sw of STROKES){variants['paths'+sw]=(c,x,y,w,hh)=>{SH.paintArms(c,x,y,w,hh,State.heraldry,sw);return true};variants['pathsDev'+sw]=devArms(sw)}
      const stats={},vsCanvas={};for(const k of Object.keys(variants)){stats[k]={px:0,max:0,over32:0};vsCanvas[k]={px:0,max:0,over32:0}}
      const rows=[],hires=T>=256?2:1,gameVsPaths={px:0,max:0,over32:0};
      const acc=(s,d,ref)=>{for(let i=0;i<d.length;i+=4){let m=0;for(let z=0;z<4;z++)m=Math.max(m,Math.abs(d[i+z]-ref[i+z]));if(m){s.px++;s.max=Math.max(s.max,m);if(m>32)s.over32++}}};
      for(const j of jobs){
        const ref=w3._paintTileForTest(j.tile.paint,hires,2);if(ref.T!==T)throw Error("atlas tile "+ref.T+" px, not "+T+": "+JSON.stringify(w3.atlasStats()));const today=ref.data;
        const res={};
        for(const [k,arms] of Object.entries(variants)){
          const d=paintOn(new OffscreenCanvas(T,T),j.tile.paint,arms);res[k]=d;acc(stats[k],d,today);
        }
        for(const k of Object.keys(variants))acc(vsCanvas[k],res[k],res.canvas);
        if(res['paths1.5']){w3.perfSwitch.tileImage=true;const gm=w3._paintTileForTest(j.tile.paint,hires,2).data;w3.perfSwitch.tileImage=false;acc(gameVsPaths,gm,res['paths1.5'])}
        rows.push({label:j.label,today,proposed:res[VARIANT]||res.canvas});
      }
      // composite: crop the figure, enlarge 3x (nearest), today | proposed | differences
      const k2=T/256,cx=Math.round(76*k2),cy=Math.round(120*k2),cw=Math.round(104*k2),ch=Math.round(112*k2),Z=4/k2,pad=8,labelH=18;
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
      const aw=T/2,act=new OffscreenCanvas(rows.length*(aw*2+12)+12,aw+40),ag=act.getContext('2d');ag.fillStyle='#d9d3c4';ag.fillRect(0,0,act.width,act.height);
      ag.fillStyle='#222';ag.font='12px sans-serif';ag.fillText('Dimensione reale alla zoom massimo (scala 4): a coppie, oggi | proposta',8,14);
      rows.forEach((r,i)=>{const x=12+i*(aw*2+12);ag.imageSmoothingEnabled=true;ag.imageSmoothingQuality='high';ag.drawImage(toCanvas(r.today),x,22,aw,aw);ag.drawImage(toCanvas(r.proposed),x+aw,22,aw,aw)});
      const url=async c=>{const b=await c.convertToBlob({type:'image/png'});return await new Promise(res=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.readAsDataURL(b)})};
      const tiles=jobs.length,pixels=tiles*T*T;
      w3.perfSwitch.tileImage=keepImage;
      return{tiles,pixels,stats,vsCanvas,gameVsPaths,labels:rows.map(r=>r.label),png:await url(comp),actual:await url(act)};
    },[MAX,VARIANT,TILE,STROKES,VIEWS]);
    console.log('poses',out.tiles,'('+TILE+' px):',out.labels.join(' | '));
    for(const [k,s] of Object.entries(out.stats)){const c=out.vsCanvas[k];console.log(' ',k.padEnd(13),'against today',(100*s.px/out.pixels).toFixed(3)+'%','max',s.max,'beyond 32:',s.over32,'px (',(s.over32/out.tiles).toFixed(1),'per pose) | against canvas only',(100*c.px/out.pixels).toFixed(3)+'%','max',c.max,'beyond 32:',(c.over32/out.tiles).toFixed(1),'per pose')}
    console.log('  the game now (perfSwitch.tileImage) against paths1.5: differing pixels',out.gameVsPaths.px,'max',out.gameVsPaths.max);
    if(OUT){fs.mkdirSync(OUT,{recursive:true});
      fs.writeFileSync(path.join(OUT,'tile-compare.png'),Buffer.from(out.png.split(',')[1],'base64'));
      fs.writeFileSync(path.join(OUT,'tile-compare-actual.png'),Buffer.from(out.actual.split(',')[1],'base64'));
      console.log('  written',path.join(OUT,'tile-compare.png'),'and tile-compare-actual.png (proposed =',VARIANT+')')}
    console.log('  ERRORS',JSON.stringify(h.errors.slice(0,3)).slice(0,300));
  }finally{await h.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
