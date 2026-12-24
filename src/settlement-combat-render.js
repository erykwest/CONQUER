'use strict';
// Combat presentation: canvases, fog/zone masks, figures, HUD and visual effects.
// Consumes current domain state; never advances combat or writes persistent units.
(function(){
  function drawEffects(g,project,effects){
    if(!effects)return;
    const {shots,stones,meleeFlashes,elapsed}=effects;
    g.save();
    // Missiles in flight: a short dark shaft of fixed length (world U) with a pale tip, not a streak
    // that grows with the distance. Batched per style: one path and one stroke per kind (a stroke is a
    // raster op in Chrome's GPU process: ~40 a frame late in the CAMPAL melee, 12/2026).
    if(shots.length){
      const STYLE={arrow:{len:.55,w:1.2,c:'#4a3b2a'},bolt:{len:.35,w:1.6,c:'#3a3128'},javelin:{len:1.1,w:1.8,c:'#5b4631'}};
      const at=(p,lift,t)=>project({x:p.from.x+(p.to.x-p.from.x)*t,y:p.from.y+(p.to.y-p.from.y)*t},
        p.from.z+(p.to.z-p.from.z)*t+Math.sin(Math.PI*t)*lift);
      const tips=[];
      for(const kind in STYLE){
        const st=STYLE[kind];let any=false;
        for(const p of shots){
          if((p.kind||'arrow')!==kind)continue;
          const t=Math.min(1,(elapsed-p.start)/p.duration),dist=Math.max(.01,Math.hypot(p.to.x-p.from.x,p.to.y-p.from.y));
          // An arrow or a javelin arcs; a crossbow bolt (flat) flies in a straight line.
          const lift=p.flat?0:Math.min(3,dist*.20),tail=Math.max(0,t-st.len/dist);
          const head=at(p,lift,t),back=at(p,lift,tail);
          if(!any){g.strokeStyle=st.c;g.lineWidth=st.w;g.lineCap='round';g.beginPath();any=true}
          g.moveTo(back.x,back.y);g.lineTo(head.x,head.y);tips.push(head);
        }
        if(any)g.stroke();
      }
      g.fillStyle='#b9b2a6';g.beginPath();
      for(const h of tips){g.moveTo(h.x+1,h.y);g.arc(h.x,h.y,1,0,Math.PI*2)}
      g.fill();g.lineCap='butt';
    }
    for(const s of stones){
      // Falls with gravity from the gallery; a puff where it lands.
      const t=Math.min(1,(elapsed-s.start)/s.duration),k=t*t;
      const at=project({x:s.from.x+(s.to.x-s.from.x)*t,y:s.from.y+(s.to.y-s.from.y)*t},s.from.z+(s.to.z-s.from.z)*k);
      if(t<1){g.globalAlpha=1;g.fillStyle='#8e877c';g.strokeStyle='#4a453f';g.lineWidth=1;g.beginPath();g.arc(at.x,at.y,3.2,0,Math.PI*2);g.fill();g.stroke()}
      else{const age=(elapsed-s.start-s.duration)/.25;g.globalAlpha=Math.max(0,.6-age*.6);g.fillStyle='#c9bda7';g.beginPath();g.arc(at.x,at.y,4+age*6,0,Math.PI*2);g.fill();g.globalAlpha=1}
    }
    // Melee flashes: one stroke per fade step (1/16), not one per flash (~45 a frame late in a melee).
    const fades=new Map();
    for(const f of meleeFlashes){
      const age=(elapsed-f.at)/.65,a=Math.round(Math.max(0,1-age)*16)/16;if(a<=0)continue;
      let list=fades.get(a);if(!list)fades.set(a,list=[]);list.push([project(f,.16),age]);
    }
    if(fades.size){g.strokeStyle='#f3dcc0';g.lineWidth=1.8}
    for(const [a,list] of fades){
      g.globalAlpha=a;g.beginPath();
      for(const [at,age] of list){g.moveTo(at.x-5,at.y-11-age*5);g.lineTo(at.x+6,at.y-3-age*5)}
      g.stroke();
    }
    g.restore();
  }
  function create({worldSize,visionSize,readState,activeWell,refreshFog,circles,observers,spotted,wallWalk}){
  const WORLD=worldSize,N=visionSize,WW=wallWalk;
  const COLORS={allow:'#ddd8bf',yellow:'#e6b845',green:'#65bc83'};
  let combat=null,selected=null,selectedIds=null,selectionDrag=null,replayView=null;
  const canvasLayer=document.createElement('canvas');
  canvasLayer.id='combatCanvas';
  canvasLayer.setAttribute('aria-hidden','true');
  wrap.appendChild(canvasLayer);
  const g=canvasLayer.getContext('2d');
  const fog=document.createElement('canvas');fog.width=N;fog.height=N;
  const fogCtx=fog.getContext('2d');
  // Masks are raster unions of auto-generated regions and manual brush marks.
  // They are projected as a single surface per color: no overlapping circle
  // outlines, no doubling alpha, and subtractive strokes cut real holes.
  // Double the mask resolution for smoothly projected union borders.
  // Fog retains its lightweight coarse grid; only zone masks are detailed.
  const ZONE_PIXELS=8, ZONE_SIZE=WORLD*ZONE_PIXELS;
  const zoneImages={};
  for(const mode of ['allow','yellow','green']){
    const surface=document.createElement('canvas'),outline=document.createElement('canvas');
    surface.width=outline.width=ZONE_SIZE;surface.height=outline.height=ZONE_SIZE;
    zoneImages[mode]={surface,outline,ctx:surface.getContext('2d'),outlineCtx:outline.getContext('2d')};
  }
  let zoneSignature='',zoneRevision=0,fogRevision=0;
  // Render static FoW + merged brush masks once into a shared atlas rather
  // than drawing seven large bitmaps into the isometric screen every frame.
  const backdrop=document.createElement('canvas');
  backdrop.width=backdrop.height=ZONE_SIZE;
  const backdropCtx=backdrop.getContext('2d');
  let backdropSignature='';
  function paintFogBitmap(memory,visible){
    const image=fogCtx.createImageData(N,N);
    for(let i=0;i<visible.length;i++){
      const k=i*4,a=visible[i]?0:memory[i]?158:232;
      image.data[k]=8;image.data[k+1]=12;image.data[k+2]=16;image.data[k+3]=a;
    }
    fogCtx.putImageData(image,0,0);
    fogRevision++;
  }
  function drawMapCircle(c,strokeOnly=false){
    const steps=48;
    g.beginPath();
    for(let i=0;i<=steps;i++){
      const a=i*Math.PI*2/steps,p=w2sRaw({x:c.x+Math.cos(a)*c.r,y:c.y+Math.sin(a)*c.r},Number.isFinite(c.groundZ)?c.groundZ:0);
      if(i===0)g.moveTo(p.x,p.y);else g.lineTo(p.x,p.y);
    }
    g.closePath();
    if(!strokeOnly)g.fill();g.stroke();
  }

  function updateZoneUnion(){
    const automatic=circles(),brushes=combat.strokes;
    const signature=automatic.map(c=>[c.x,c.y,c.r,c.mode,c.id].join(':')).join('|')+
      '|brush:'+brushes.length+':'+(brushes.at(-1)?Object.values(brushes.at(-1)).join(':'):'');
    if(signature===zoneSignature)return;
    zoneSignature=signature;zoneRevision++;
    for(const region of Object.values(zoneImages)){
      region.ctx.clearRect(0,0,ZONE_SIZE,ZONE_SIZE);
      region.ctx.globalCompositeOperation='source-over';
    }
    for(const stroke of automatic.concat(brushes)){
      const type=stroke.mode;
      const erase=type==='deny'||type==='eraseYellow'||type==='eraseGreen';
      const layer=erase?(type==='deny'?'allow':type==='eraseYellow'?'yellow':'green'):type;
      const region=zoneImages[layer];if(!region)continue;
      const z=region.ctx;z.globalCompositeOperation=erase?'destination-out':'source-over';
      z.fillStyle=erase?'#000':COLORS[layer];
      z.beginPath();z.arc(stroke.x*ZONE_PIXELS,stroke.y*ZONE_PIXELS,stroke.r*ZONE_PIXELS,0,Math.PI*2);z.fill();
    }
    for(const {surface,ctx,outlineCtx} of Object.values(zoneImages)){
      ctx.globalCompositeOperation='source-over';
      outlineCtx.clearRect(0,0,ZONE_SIZE,ZONE_SIZE);
      for(const [x,y] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]]){
        outlineCtx.drawImage(surface,x,y);
      }
      outlineCtx.globalCompositeOperation='destination-out';
      outlineCtx.drawImage(surface,0,0);
      outlineCtx.globalCompositeOperation='source-over';
    }
  }
  function renderTacticalBackdrop(pixelRatio){
    if(combat.zones&&activeWell())updateZoneUnion();
    // «Smalti» shows the land behind its title, and the one still waiting for its well, without the veil
    // (src/ui/smalti-entry.js). Only the drawing changes: the fog is on, and who is seen stays the same.
    const veil=combat.fog&&!window.__CONQUER_CLEAR_LAND__?.();
    const signature=(veil?fogRevision:'off')+'|'+(combat.zones?zoneRevision:'off')+
      '|'+!!activeWell();
    // Fog alone (the default) is its coarse grid enlarged: drawn straight from that small canvas,
    // same cells, without pushing the whole atlas (3376 px a side on a 422U hex map) every frame.
    const fogOnly=combat.fog&&!(combat.zones&&activeWell());
    if(!fogOnly&&signature!==backdropSignature){
      backdropSignature=signature;
      const c=backdropCtx,t0=performance.now();
      c.setTransform(1,0,0,1,0,0);
      c.clearRect(0,0,ZONE_SIZE,ZONE_SIZE);
      if(veil){
        c.imageSmoothingEnabled=false;
        c.globalAlpha=1;
        c.drawImage(fog,0,0,ZONE_SIZE,ZONE_SIZE);
      }
      if(combat.zones&&activeWell()){
        c.imageSmoothingEnabled=true;
        c.imageSmoothingQuality='high';
        for(const mode of ['allow','yellow','green']){
          const mask=zoneImages[mode];
          c.globalAlpha=mode==='allow'?.055:mode==='yellow'?.07:.10;
          c.drawImage(mask.surface,0,0);
          c.globalAlpha=.85;
          c.drawImage(mask.outline,0,0);
        }
      }
      c.globalAlpha=1;
      const ms=performance.now()-t0;
      if(window.__conquerPerf)window.__conquerPerf.combatBackdropMs=ms;
      if(ms>30)window.__conquerAnalytics?.event('COMBAT_BACKDROP_SLOW',{ms:+ms.toFixed(1)},'warn',3000);
    }
    if(!veil&&!combat.zones)return;
    const a=w2sRaw({x:0,y:0},0),bx=w2sRaw({x:1/ZONE_PIXELS,y:0},0),by=w2sRaw({x:0,y:1/ZONE_PIXELS},0);
    g.save();
    g.setTransform(pixelRatio*(bx.x-a.x),pixelRatio*(bx.y-a.y),pixelRatio*(by.x-a.x),pixelRatio*(by.y-a.y),pixelRatio*a.x,pixelRatio*a.y);
    // A hex territory ends at its own border, not at the square canvas that contains it.
    const shape=typeof localShape==='function'?localShape():null;
    if(shape){g.beginPath();shape.outer.forEach((p,i)=>i?g.lineTo(p.x*ZONE_PIXELS,p.y*ZONE_PIXELS):g.moveTo(p.x*ZONE_PIXELS,p.y*ZONE_PIXELS));g.closePath();g.clip()}
    if(fogOnly){g.imageSmoothingEnabled=false;g.drawImage(fog,0,0,ZONE_SIZE,ZONE_SIZE)}
    else{
      g.imageSmoothingEnabled=true;
      g.imageSmoothingQuality='high';
      g.drawImage(backdrop,0,0);
    }
    g.restore();
  }
  // The regiment's standard (drawHeraldStandard, settlement-population-figures.js), waving with the day.
  // view (FOOT-VIEWS): the herald's view; the standard is a card in his right hand.
  // The cloth and its arms (heraldry canvas, clipped) cost ~20 canvas calls a standard, re-rasterised
  // every frame (CAMPAL-BATTLE profile: 28 standards were the costliest overlay item). The sway is
  // quantised to STANDARD_SWAYS steps and each step drawn once per livery, arms and zoom tier
  // (steps of 2^(1/4), rounded up: drawn at most ~19% smaller, never enlarged; keyed on the exact
  // zoom, all 28 standards were repainted at every wheel step).
  // Heraldic standards (09/12/2026): the troop role picks the cloth shape and the finial, so it is part
  // of the key; up to 6 roles x 2 sides x 9 sways per zoom tier, hence the larger cap.
  // A heraldic bake costs ~0.5 ms (arms, folds, wave strips): crossing a zoom tier at the CAMPAL opening
  // baked 26 at once (+13 ms in one frame, 10/12/2026). At most STANDARD_BAKES_PER_FRAME new tiles a
  // frame; the other standards show their last tile, scaled, until their turn.
  const standardTiles=new Map(),standardLatest=new Map(),STANDARD_SWAYS=4,STANDARD_TILES_MAX=512,STANDARD_BAKES_PER_FRAME=6;
  let standardBakes=0;
  const zoomTier=s=>Math.pow(2,Math.ceil(Math.log2(Math.max(s,.05))*4-1e-6)/4);
  function standardTile(id,livery,regiment,role=null){
    if(typeof heraldStandardWave!=='function'||typeof document==='undefined')return null;
    const sway=Math.round(heraldStandardWave(id,visualCycleDay()*18)*STANDARD_SWAYS)/STANDARD_SWAYS;
    const density=Math.max(1,Math.min(devicePixelRatio||1,2)),s=zoomTier(Math.max(State.view.scale,.2));
    const look=[sway,JSON.stringify(livery),regiment,role,livery?'':JSON.stringify(State.heraldry||null),density].join('|'),key=look+'|'+s;
    let tile=standardTiles.get(key);
    if(tile){standardTiles.delete(key);standardTiles.set(key,tile);standardLatest.set(look,tile);return tile}
    const stale=standardLatest.get(look);
    if(stale&&standardBakes>=STANDARD_BAKES_PER_FRAME)return stale;
    standardBakes++;
    const view=State.view;
    try{
      State.view={...view,scale:s};
      // Room around the foot point: the mast stands at the spear hand, the cloth flies to its left.
      const e=typeof heraldStandardExtent==='function'?heraldStandardExtent(regiment,role):{left:30*s+12,up:46*s+12,right:20*s+12,down:8};
      const ox=Math.ceil(e.left),oy=Math.ceil(e.up),w=ox+Math.ceil(e.right),h=oy+Math.ceil(e.down);
      const canvas=document.createElement('canvas');canvas.width=Math.ceil(w*density);canvas.height=Math.ceil(h*density);
      const tg=canvas.getContext('2d');tg.scale(density,density);
      drawHeraldStandard(tg,{x:ox,y:oy},id,0,livery,regiment,sway,role);
      tile={canvas,ox,oy,w,h,s,look};
    }finally{State.view=view}
    if(standardTiles.size>=STANDARD_TILES_MAX){
      const [oldKey,old]=standardTiles.entries().next().value;standardTiles.delete(oldKey);
      if(standardLatest.get(old.look)===old)standardLatest.delete(old.look);
    }
    standardTiles.set(key,tile);standardLatest.set(look,tile);return tile;
  }
  function drawSquadStandard(p,id,z=.08,view='S',livery=null,regiment=false,role=null){
    const base=w2s(p,z),t=typeof footTurn==='function'?footTurn(view):null;
    const tile=standardTile(id,livery,regiment,role);
    const k=tile?State.view.scale/tile.s:1;
    const draw=tile?()=>g.drawImage(tile.canvas,base.x-tile.ox*k,base.y-tile.oy*k,tile.w*k,tile.h*k)
      :()=>drawHeraldStandard(g,base,id,visualCycleDay()*18,livery,regiment,null,role);
    // STANDARD-WIND: the mast turns with the herald, the cloth flies downwind (one wind for all flags).
    if(typeof withStandardWind==='function')withStandardWind(g,t,base,p,5.4*militaryScale()*.1,draw);
    else if(t)withFootCard(g,t,base.x,5.4*militaryScale()*.1,draw);else draw();
  }
  // Foot soldiers' view (FOOT-VIEWS, settlement-population-figures.js): along the path while moving,
  // toward the foe while engaged, else facing the viewer (S, the approved art).
  function footView(p,unit,foe){
    if(typeof footViewOf!=='function'||!unit||unit.defeated)return'S';
    if(unit.regimentId&&Number.isFinite(unit.facing)&&!unit.engaged)
      return footViewOf(p,{x:Math.cos(unit.facing),y:Math.sin(unit.facing)});
    const next=unit.path?.[unit.pathIndex],moving=!!next&&State.clock.speed>0;
    const aim=moving?next:foe&&!foe.defeated&&unit.engaged?foe:null;
    if(!aim||!Number.isFinite(unit.x)||Math.hypot(aim.x-unit.x,aim.y-unit.y)<=.05)return'S';
    return footViewOf(p,{x:aim.x-unit.x,y:aim.y-unit.y});
  }
  // One torch-bearer per two-man patrol: the light is held above the leading
  // soldier's right hand, rather than being a stationary world fixture.
  function drawPatrolTorch(p,id,z=.08){
    const base=w2s(p,z),figureScale=militaryScale();
    const scale=clamp(State.view.scale*.72,.45,1.5);
    const grip={x:base.x+5.4*figureScale*.55,y:base.y-1.25*figureScale};
    const tip={x:grip.x+1.2*figureScale,y:grip.y-15*figureScale};
    g.save();
    g.strokeStyle='#63472d';g.lineWidth=Math.max(1,1.65*figureScale);
    g.beginPath();g.moveTo(grip.x,grip.y);g.lineTo(tip.x,tip.y);g.stroke();
    g.fillStyle='#49372b';g.fillRect(tip.x-1.8*figureScale,tip.y-1.5*figureScale,3.6*figureScale,3*figureScale);
    const glow=g.createRadialGradient(tip.x,tip.y,0,tip.x,tip.y,9*scale);
    glow.addColorStop(0,'rgba(255,189,79,.48)');
    glow.addColorStop(.5,'rgba(247,134,40,.21)');
    glow.addColorStop(1,'rgba(247,134,40,0)');
    g.globalCompositeOperation='screen';g.fillStyle=glow;
    g.beginPath();g.arc(tip.x,tip.y,9*scale,0,Math.PI*2);g.fill();
    g.restore();
    drawScreenFlame(tip,scale,id+':patrol-hand-torch');
  }
  function drawPosedFigure(p,type,id,livery,unit,index=0,z=.08){
    const anim=window.ConquerCombatAnim;
    if(!anim)return drawSoldierFigure(p,z,type,id,State.clock.day,livery);
    // Facing only needs the flat projection; terrain-aware w2s is costly per figure.
    const foe=anim.foeOf(unit);
    const pose=anim.pose(unit,index||0,w2sRaw(p,0),foe?w2sRaw(foe,0):null);
    pose.appearance=window.ConquerCombatAppearance?.lookOf(unit);
    // a knight pulled from the saddle: drawn by his falling horse until he lands, then on foot
    if(type==='knight'&&unit?.dismounted){if(anim.unhorsing?.(unit))return'S';anim.drawFigure(p,z,'knight',id,State.clock.day,livery,pose,footView(p,unit,foe));return'S'}
    if((type==='knight'||type==='horseArcher')&&drawMountedKnight(p,id,livery,unit,pose,foe,z))return'S';
    const view=footView(p,unit,foe);
    // The captain commands on foot, drawn as the knight figure.
    if(type==='captain'){anim.drawFigure(p,z,'knight',id,State.clock.day,livery,pose,view);return view}
    anim.drawFigure(p,z,type,id,State.clock.day,livery,pose,view);
    return view;
  }
  // Knights ride (settlement-mounted2d.js): the flat 2D horse with caparison, lance
  // and shield in the realm's arms, in the foot soldiers' style. Heading follows the
  // path, then the foe (the figure faces left or right on screen); the gait follows
  // movement (a charge when moving engaged).
  const riders=new WeakMap(),HORSE_COATS=['brown','black','grey','white'];
  // Mounted knights are ~1.5k canvas calls each when drawn as vectors (CAMPAL-BATTLE profile): at
  // battle zoom they come from a raster tile per view, stride phase and quantised pose, drawn once
  // at a reference size. Falls, fades and close zoom (size above the reference) stay live.
  const riderTiles=new Map(),RIDER_REF=40,RIDER_TILES_MAX=512;
  function drawRiderTile(M2,s,size,opts,view,r,pose){
    const density=Math.max(1,Math.min(devicePixelRatio||1,2));
    if(size*density>RIDER_REF||(pose&&(pose.fall>0||(pose.alpha??1)<1)))return false;
    const phase=r.mode==='idle'?null:M2.phaseOf(r.t,r.mode);
    const attack=Math.round((pose?.attack||0)*4)/4,ready=pose&&pose.ready>.05?1:0,flash=Math.round(Math.max(0,Math.min(1,pose?.flash||0))*3)/3;
    const key=[view,phase,r.mode,opts.coat,opts.seed,JSON.stringify(opts.livery),opts.paint?window.__conquerHeraldryCanvas?.signature?.():'',
      opts.crest,opts.helmet,opts.shield,attack,ready,flash,opts.weapon||''].join('|');
    let tile=riderTiles.get(key);
    if(tile){riderTiles.delete(key);riderTiles.set(key,tile)}   // LRU
    else{
      const S=RIDER_REF;tile=document.createElement('canvas');tile.width=5*S;tile.height=3*S;
      const tilePose=pose?{...pose,attack,ready,flash,alpha:1,fall:0}:pose;
      M2.drawView(tile.getContext("2d"),2.5*S,2.2*S,S,{...opts,pose:tilePose,view,phase});
      if(riderTiles.size>=RIDER_TILES_MAX)riderTiles.delete(riderTiles.keys().next().value);
      riderTiles.set(key,tile);
    }
    const k=size/RIDER_REF;
    ctx.drawImage(tile,s.x-2.5*RIDER_REF*k,s.y-2.2*RIDER_REF*k,5*RIDER_REF*k,3*RIDER_REF*k);
    return true;
  }
  // World 3D: a knight is a depth-tested card like the foot soldiers (and the messenger's
  // ConquerMounted2D.card), in the 128 px atlas: span 1 painted at view scale 8, sharp up to scale x dpr
  // 8 (or within the soldier motion magnify while the camera moves); same key and picture as the rider
  // tile. Before, each new rider tile (~1.5k canvas calls) was rasterised on a GPU canvas in Chrome's
  // GPU process, ~4 per draw in a rotation (09/12 profile). Falls, fades and closer zoom keep the 2D
  // path; no collider, as before.
  // WORKERS-W2: the key of each knight's last card. A knight whose new pose is missing keeps that card
  // while the tile worker paints the pose (ConquerWorld3D.paintLater), as the foot soldiers do; with no
  // card yet he is painted here, as before.
  const knightShown=new Map();
  function knightCard(M2,p,z,id,opts,view,r,pose,heading){
    const W=window.ConquerWorld3D,A=window.ConquerAnimals;
    if(!knightCardsOn||!W?.figure||!W.cardViewScale||!A?.capsule||(pose&&(pose.fall>0||(pose.alpha??1)<1)))return false;
    const dpr=Math.max(1,Math.min(devicePixelRatio||1,3)),L=window.ConquerLOD,mag=L?.cameraMoving?.()?(L.soldierMotionMaxMagnify||1):1;
    if(State.view.scale*dpr>2*W.cardViewScale()*mag+1e-6)return false;
    const phase=r.mode==='idle'?null:M2.phaseOf(r.t,r.mode);
    const attack=Math.round((pose?.attack||0)*4)/4,ready=pose&&pose.ready>.05?1:0,flash=Math.round(Math.max(0,Math.min(1,pose?.flash||0))*3)/3;
    let key=[opts.bow?'horseArcher':'knight',view,phase,r.mode,opts.coat,opts.seed,JSON.stringify(opts.livery),opts.paint?window.__conquerHeraldryCanvas?.signature?.():'',
      opts.crest,opts.helmet,opts.shield,attack,ready,flash,opts.weapon||''].join('|');
    const tilePose=pose?{...pose,attack,ready,flash,alpha:1,fall:0}:pose,o={...opts,pose:tilePose,view,phase,paint:!!opts.paint};
    // The arms are looked up when the tile is painted: a tile of the 128 px atlas draws them as Canvas
    // paths (WORKERS-W1), as the tile worker does.
    const paint=g=>{const s=w2s({x:0,y:0},0);M2.drawView(g,s.x,s.y,Math.max(1.5,State.view.scale*5.75),{...o,paint:o.paint?window.__conquerHeraldryCanvas?.paint:null})};
    if(W.paintLater&&!W.figureReady(key,1)){
      const last=knightShown.get(id);
      if(last&&W.figureReady(last,1)&&W.paintLater(key,{kind:'knight',sizeU:5.75,o},1,1))key=last;
    }
    const queued=W.figure(p,z,key,paint,id,false,{span:1,hires:1,collide:false,capsule:{...A.capsule('horse',5.75,heading),box:true}});
    if(queued){if(knightShown.size>4096)knightShown.clear();knightShown.set(id,key)}
    return queued;
  }
  // cardOnly (drawWorldFigures, before the World 3D front pass): queue the card or report false; the
  // overlay then draws the knights that are not cards.
  function drawMountedKnight(p,id,livery,unit,pose,foe,z=.08,cardOnly=false){
    const M2=window.ConquerMounted2D;
    if(!M2||!window.ConquerAnimals||window.ConquerLOD?.militaryTier()==='dot')return false;
    let r=riders.get(unit);
    // Start in a three-quarter view rather than facing the camera head-on.
    if(!r){r={heading:Math.PI/4+1.05,t:0,last:performance.now()/1000};riders.set(unit,r)}
    const now=performance.now()/1000,dt=Math.min(.1,Math.max(0,now-r.last));r.last=now;
    const next=unit.path?.[unit.pathIndex],moving=(!!next||unit.formationMoving)&&!unit.defeated&&State.clock.speed>0;
    const aim=moving?next:foe&&!foe.defeated?foe:null;
    if(unit.regimentId&&Number.isFinite(unit.facing))r.heading=unit.facing;
    if(aim&&Math.hypot(aim.x-unit.x,aim.y-unit.y)>.05){
      const want=Math.atan2(aim.y-unit.y,aim.x-unit.x),d=Math.atan2(Math.sin(want-r.heading),Math.cos(want-r.heading));
      r.heading+=d*Math.min(1,dt*6);
    }
    const mode=moving?(unit.engaged?'run':'walk'):'idle';
    if(mode!==r.mode){r.from=r.mode||mode;r.mode=mode;r.blend=0}
    r.blend=Math.min(1,(r.blend??1)+dt/.45);r.t+=dt*(moving?Math.min(2,.6+State.clock.speed*.1):1);
    const paint=livery?null:window.__conquerHeraldryCanvas?.paint,lookId=unit.lookId||id;
    r.livery=livery;r.lookId=lookId;r.id=id;
    const a=w2sRaw(p,0),b=w2sRaw({x:p.x+Math.cos(r.heading),y:p.y+Math.sin(r.heading)},0);
    // A horse archer (profile 'horseArcher') rides the messenger's light art with a bow.
    const archer=unit.profile==='horseArcher';
    const opts={kind:archer?'messenger':'knight',bow:archer,facing:b.x>=a.x?1:-1,
      mode:r.mode,from:r.from,blend:r.blend,t:r.t,seed:peasantHash(lookId)%7,coat:HORSE_COATS[peasantHash(lookId)%7%4],
      pose,livery:livery||soldierLivery(id),paint,crest:unit.equipment?.crest||(typeof knightCrestKind==='function'?knightCrestKind(lookId):null),
      // The realm's own knights wear the feudal equipment once one is chosen (until then, and for
      // foes with a livery override, the original great helm and pointed shield).
      helmet:unit.equipment?.helmet||(livery?null:State.policies?.unitHelmet||null),shield:unit.equipment?.shield||(livery?null:State.policies?.unitShield||null),
      // standing in a melee the knight has drawn his sword (formation-game.js, decision 21/12/2026);
      // engaged he is always drawn in profile (the 2D art), where the sword exists
      weapon:unit.mountedWeapon==='sword'?'sword':null};
    // Eight views (settlement-mounted2d.js drawView): the profile is the 2D art itself; the other six
    // come from the same art built in 3D. Short actions (guard, blow, flash, fall) keep the profile.
    // Plan view (TOP-VIEW): World 3D draws the knight from above (stylised horse, rider's circle).
    if(typeof isPlanView==='function'&&isPlanView()&&M2.card&&!(pose&&pose.fall>0)&&
      M2.card(p,z,id,{kind:opts.kind,coat:opts.coat,livery:opts.livery,heading:{x:Math.cos(r.heading),y:Math.sin(r.heading)}}))return true;
    const view=M2.viewAt?M2.viewAt(p,{x:Math.cos(r.heading),y:Math.sin(r.heading)}):'E';
    // (the sword exists only in the profile art: a knight with his sword drawn keeps the profile too)
    const action=opts.weapon==='sword'||pose&&(pose.ready>.05||Math.abs(pose.attack||0)>.05||pose.flash>.05||pose.fall>0||(pose.alpha??1)<1);
    if(M2.drawView&&knightCard(M2,p,z,id,opts,action?(opts.facing>0?'E':'W'):view,r,pose,{x:Math.cos(r.heading),y:Math.sin(r.heading)}))return true;
    if(cardOnly)return false;
    withUrbanFigureOcclusion(p,z,()=>{
      const s=w2s(p,z),size=Math.max(1.5,State.view.scale*5.75);
      if(M2.drawView&&drawRiderTile(M2,s,size,opts,action?(opts.facing>0?'E':'W'):view,r,pose))return;
      if(!action&&view!=='E'&&view!=='W'&&M2.drawView)
        M2.drawView(ctx,s.x,s.y,size,{...opts,view,phase:r.mode==='idle'?null:M2.phaseOf(r.t,r.mode)});
      else M2.draw(ctx,s.x,s.y,size,opts);
    });
    return true;
  }
  // Knights pulled from the saddle (decision 22/12/2026, ConquerCombatAnim.riderless): first the
  // rider tipping back off his horse (the mounted fall art), then the horse bolting away riderless
  // and fading. Same coat and livery as the knight had.
  function drawRiderless(g){
    const A=window.ConquerCombatAnim,M2=window.ConquerMounted2D,AN=window.ConquerAnimals;
    const list=A?.riderless?.();if(!list?.length||!M2||!AN)return;
    for(const h of list){
      const u=h.unit,r=riders.get(u)||{},lookId=r.lookId||u.lookId||u.id,size=Math.max(1.5,State.view.scale*5.75);
      const s=w2s({x:h.x,y:h.y},.08),b=w2sRaw({x:h.x+h.dx,y:h.y+h.dy},0),a0=w2sRaw({x:h.x,y:h.y},0);
      const facing=h.falling?(r.heading!=null?(w2sRaw({x:h.x+Math.cos(r.heading),y:h.y+Math.sin(r.heading)},0).x>=a0.x?1:-1):1):b.x>=a0.x?1:-1;
      const coat=HORSE_COATS[peasantHash(lookId)%7%4];
      g.save();g.globalAlpha*=h.alpha;
      if(h.killed){
        // the horse collapsing (then lying dead) where it was struck; the rider thrown ahead lands
        // where the knight now lies (land: that distance in the art's units)
        const hf=w2sRaw({x:h.x+Math.cos(h.heading),y:h.y+Math.sin(h.heading)},0),kf=hf.x>=a0.x?1:-1;
        const art=size*1.9/256,us=w2sRaw(u,0),land=Math.max(60,Math.hypot(us.x-a0.x,us.y-a0.y)/art);
        M2.draw(g,s.x,s.y,size,{kind:'knight',facing:kf,mode:'idle',t:0,seed:peasantHash(lookId)%7,coat,kill:h.kill,killedBy:h.cause,
          thrown:h.falling?{f:h.kill,land}:null,riderless:!h.falling,livery:r.livery||soldierLivery(r.id||u.id),paint:r.livery?null:window.__conquerHeraldryCanvas?.paint,
          helmet:u.equipment?.helmet||null,shield:u.equipment?.shield||null,crest:u.equipment?.crest||null});
      }else if(h.falling)M2.draw(g,s.x,s.y,size,{kind:'knight',facing,mode:'idle',t:0,seed:peasantHash(lookId)%7,coat,
        pose:{fall:h.fall},livery:r.livery||soldierLivery(r.id||u.id),paint:r.livery?null:window.__conquerHeraldryCanvas?.paint,
        helmet:u.equipment?.helmet||null,shield:u.equipment?.shield||null,crest:u.equipment?.crest||null});
      else AN.drawAnimal('horse',g,s.x,s.y,size,{t:h.age,seed:peasantHash(lookId)%7,coat,facing,mode:'run',from:'run',blend:1});
      g.restore();
    }
  }
  let worldCharacters=null;
  const FIGURE_TILE_BUDGET=24,FIGURE_TILE_BUDGET_MOVING=4;
  const queuedFigures=new Set();
  function collectCharacters(){
    const anim=window.ConquerCombatAnim;
    const characters=[];
    // MATCH-REPLAY view: all = every figure (no fog); side 1 = the attacker's eyes (observers() are the
    // hostiles then): the defender's men show only where a hostile sees them, the hostiles always.
    const seeAll=!!replayView?.all,attackerEyes=!seeAll&&replayView?.side===1;
    const ownSources=attackerEyes?observers():null;
    for(const u of combat.units){
      if(u.campState==='barracks')continue;
      if(attackerEyes&&!u.defeated&&!spotted(u,ownSources))continue;
      // Defeated units stay on screen while their fall animation plays.
      if(u.defeated&&!anim?.dying(u))continue;
      // a field engine's crewman at work is posed and drawn by settlement-field-artillery.js
      if(u.artilleryCrew&&window.ConquerFieldArtillery?.drawsCrew(u))continue;
      const z=.08+(u.z||0);
      if(u.campState==='camped'&&!u.defeated){
        // Preserve the cavalry figure for a lone knight; larger formations
        // leave just one visible sentry while the remainder rests in tents.
        const soloKnight=u.kind==='knight'||u.kind==='captain';
        characters.push({p:soloKnight?u:{x:u.x+.15,y:u.y+.85},
          type:soloKnight?u.kind:'spearman',id:u.id+':camp-guard',unit:u,index:0,z:.08});
        continue;
      }
      if(u.kind==='knight'||u.kind==='captain')characters.push({p:u,type:u.kind,id:u.id,unit:u,z});
      else if(u.kind==='archer'||u.kind==='infantry')characters.push({p:u,type:window.ConquerCombatAppearance?.typeOf(u,u.kind==='archer'?'archer':'spearman')||(u.kind==='archer'?'archer':'spearman'),id:u.id,unit:u,z});
      else{
        const count=u.kind==='patrol'?2:5;
        // On a wall walk the men stand in file along the wall.
        const f=!u.climbing&&u.wall?WW()?.frame(u.wall):null;
        for(let i=0;i<count;i++){
          let p;
          if(f){const o=(i-(count-1)/2)*.42;p={x:u.x+f.ux*o,y:u.y+f.uy*o}}
          else{
            const row=Math.floor(i/3),col=i%3,spacing=.55;
            const offset=count===2?(i?spacing/2:-spacing/2):(col-1)*spacing;
            p={x:u.x+offset,y:u.y+(row-.4)*spacing};
          }
          const torch=u.kind==='patrol'&&i===0&&window.ConquerCamp?.isNight();
          // Battle squad: pikemen with shields, the first man is the regiment's herald (standard
          // instead of the spear). Patrol guards: spear only.
          const squadType=i===0?'herald':'pikeman';
          characters.push({p,type:torch?'unarmed':u.kind==='squad'?squadType:'spearman',id:u.id+':'+i,
            flag:u.kind==='squad'&&i===0,torch,unit:u,index:i,z});
        }
      }
    }
    const sightSources=combat.enemy.length&&!seeAll&&!attackerEyes?observers():null;
    for(const e of combat.enemy){
      const down=e.defeated||e.stats?.hp<=0;
      if(down&&!anim?.dying(e))continue;
      if(e.kind==='wolf'||e.faction==='wildlife'){
        if(!down&&(seeAll||attackerEyes||!combat.fog||spotted(e,sightSources)))characters.push({p:e,wildlife:true,z:0});
        continue;
      }
      const own=!!window.__CONQUER_ATTACK_MODE__&&e.faction==='player_army';
      if(!seeAll&&!attackerEyes&&!own&&!spotted(e,sightSources))continue;
      if(e.artilleryCrew&&window.ConquerFieldArtillery?.drawsCrew(e))continue;
      const baseType=e.atRam?'unarmed':e.kind==='knight'||e.combatKind==='knight'?'knight':e.kind==='archer'||e.combatKind==='archer'?'archer':e.weapon==='axe'?'axeman':'spearman';
      const type=window.ConquerCombatAppearance?.typeOf(e,baseType)||baseType;
      characters.push({p:e,type,id:e.id,unit:e,z:.08+(e.z||0),hostile:true,
        livery:window.ConquerCombatRules?.liveryOf(e.faction||'dev_hostile')});
    }
    // /assedio: the garrison wears its lord's colours; the player's army (faction player_army, on the
    // enemy side) wears the realm's and is always seen (below: it is never left out for lack of sight).
    if(window.__CONQUER_ATTACK_MODE__){
      const lord=window.ConquerCombatRules?.liveryOf('enemy_lord')||null;
      for(const c of characters)if(c.unit&&!c.hostile)c.livery=lord;
    }
    for(const c of characters)if(c.unit?.standardBearer){
      c.flag=true;
      if(c.type==='pikeman')c.type='herald';
    }
    // Off-screen figures are neither posed nor painted. Zoomed in, the figures are painted live at
    // full detail (ConquerCombatAnim tileSharp), and before this every one of the ~490 men was,
    // though a few dozen were on screen (143 ms per draw at scale 10).
    const view=typeof canvas!=='undefined'?canvas:null,W=view?.clientWidth,H=view?.clientHeight;
    if(W>0&&H>0){
      // A figure stands above its feet: up to ~60 px per view scale (standard on its pole), ~40
      // sideways (a rider, a levelled spear), ~12 below (shadow, blood).
      const k=Math.max(.5,State.view.scale),side=40*k+20,up=60*k+20,down=12*k+20;
      let kept=0;
      for(const c of characters){
        const s=w2s(c.p,c.z);
        if(s.x>=-side&&s.x<=W+side&&s.y>=-down&&s.y<=H+up)characters[kept++]=c;
      }
      characters.length=kept;
    }
    // Both armies share the painter's order. Compute depth once per figure,
    // including wall height, instead of reprojecting on each sort comparison.
    for(const c of characters)c.depth=viewDepthPoint(c.p)+.9*(c.z+terrainElevation(c.p));
    characters.sort((a,b)=>a.depth-b.depth);
    return characters;
  }
  function drawWorldFigures(){
    ({combat,selected,selectedIds,selectionDrag,view:replayView}=readState());
    queuedFigures.clear();worldCharacters=null;
    if(!combat||!activeWell())return;
    const anim=window.ConquerCombatAnim;
    if(!anim?.queueFigure)return;
    worldCharacters=collectCharacters();
    // Every standing foot soldier is a World3D card. A tile missing from the figure atlas is painted
    // in this frame within FIGURE_TILE_BUDGET (above it the atlas would be re-uploaded whole), else
    // prewarmed and the figure drawn in 2D for a frame. Before, one missing tile sent the whole army
    // to 2D: with ~1.8k pose tiles in a melee that was every frame (CAMPAL-BATTLE profile).
    // A figure whose new pose is not painted yet keeps its last card for those frames (stand-in), so
    // only figures with no card at all count as missing. A new scene (a battle just built or loaded)
    // misses dozens of those at once: then they are all painted in this one frame, a single hitch
    // instead of a second of mostly-2D frames. In a long melee the atlas is full and each clash asks
    // for dozens of new poses: before the stand-in they all counted, and the unlimited budget painted
    // them in one 300-450 ms frame (late Campal battle).
    const foot=[];let missing=0;
    // Plan view (TOP-VIEW): knights are World 3D cards too (horse from above), the captain a circle.
    const plan=typeof isPlanView==='function'&&isPlanView();
    for(const c of worldCharacters){
      if(c.wildlife)continue;
      if(c.type==='captain'&&!plan)continue;
      if((c.type==='knight'||c.type==='horseArcher')&&!c.unit.dismounted){
        // Knights: a World 3D card when it can be one (knightCard; in plan view the horse from above,
        // TOP-VIEW), else the overlay draws them.
        if(!c.unit.defeated){const foe=anim.foeOf(c.unit),pose=anim.pose(c.unit,c.index||0,w2sRaw(c.p,0),foe?w2sRaw(foe,0):null);
          if(drawMountedKnight(c.p,c.id,c.livery||null,c.unit,pose,foe,c.z,true))queuedFigures.add(c.id)}
        continue;
      }
      const foe=anim.foeOf(c.unit);
      const pose=anim.pose(c.unit,c.index||0,w2sRaw(c.p,0),foe?w2sRaw(foe,0):null);
      pose.appearance=window.ConquerCombatAppearance?.lookOf(c.unit);
      const view=footView(c.p,c.unit,foe);
      foot.push({c,pose,view});
      if(!c.unit.defeated&&!anim.queueFigure(c.p,c.z,c.type,c.id,State.clock.day,c.livery||null,pose,view,true))missing++;
    }
    // While the camera moves (rotation turns every soldier's view at once) only a few new poses of
    // figures that can keep their last card are painted per frame; the others wait for idle time
    // (profile 03/12: rotating, the atlas raster of ~24 new poses per frame was 26% of the main
    // thread). Figures with no card at all keep the full budget: past it they are painted live in 2D.
    const budget={left:missing>3*FIGURE_TILE_BUDGET?Infinity:FIGURE_TILE_BUDGET};
    if(window.ConquerLOD?.cameraMoving?.())budget.standInLeft=FIGURE_TILE_BUDGET_MOVING;
    for(const {c,pose,view} of foot){
      if(!anim.queueFigure(c.p,c.z,c.type,c.id,State.clock.day,c.livery||null,pose,view,false,budget)){
        anim.drawFigure(c.p,c.z,c.type,c.id,State.clock.day,c.livery||null,pose,view);
        if(!c.unit.defeated&&c.unit.stats?.hp!==0)window.ConquerWorld3D?.registerPerson?.(c.p,c.z,c.id,c.type);
      }
      queuedFigures.add(c.id);
    }
  }
  function renderOverlay(){
    ({combat,selected,selectedIds,selectionDrag,view:replayView}=readState());
    if(!combat)return;
    const overlayStart=performance.now();
    standardBakes=0;
    const rect=wrap.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);
    if(canvasLayer.width!==Math.round(rect.width*d)||canvasLayer.height!==Math.round(rect.height*d)){
      canvasLayer.width=Math.round(rect.width*d);canvasLayer.height=Math.round(rect.height*d);
    }
    g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,rect.width,rect.height);
    if(activeWell())refreshFog();
    renderTacticalBackdrop(d);
    if(!activeWell())return;
    const captain=combat.units.find(u=>u.kind==='captain');
    // /assedio: the player commands the besiegers (faction player_army, on the enemy side).
    const attack=!!window.__CONQUER_ATTACK_MODE__,ownArmy=e=>attack&&e.faction==='player_army';
    // (/assedio: only the besiegers can be selected, and their selection is the ring drawn with the figures below)
    for(const u of combat.units){
      if(!selectedIds.has(u.id)||u.defeated||u.campState)continue;
      g.strokeStyle=u.kind==='captain'?'rgba(255,211,116,.86)':'#e3fcac';
      g.lineWidth=1.5;g.setLineDash([5,4]);
      drawMapCircle({...u,r:u.kind==='captain'?16:6,groundZ:terrainElevation(u)+(u.z||0)},true);
      g.setLineDash([]);
    }
    window.ConquerCamp?.drawEncampments(g);
    // Bandit lair tents and brigand roadblocks, under the figures.
    window.ConquerOutlaws?.draw(g,{fog:!!combat.fog,seen:p=>spotted(p,observers())});
    const anim=window.ConquerCombatAnim;
    const characters=worldCharacters||collectCharacters();worldCharacters=null;
    withRenderContext(g,()=>{
      for(const soldier of characters){
        if(soldier.wildlife){window.ConquerWolves?.draw(g,soldier.p);continue}
        const view=queuedFigures.has(soldier.id)?soldier.type==='knight'||soldier.type==='horseArcher'?'S':footView(soldier.p,soldier.unit,anim.foeOf(soldier.unit)):drawPosedFigure(soldier.p,soldier.type,soldier.id,soldier.livery||null,soldier.unit,soldier.index,soldier.z);
        if(soldier.unit.defeated||soldier.unit.stats?.hp<=0)continue;
        if(soldier.flag)withUrbanFigureOcclusion(soldier.p,soldier.z,()=>
          drawSquadStandard(soldier.p,soldier.unit.id,soldier.z+(soldier.type==='knight'?.45:0),view||'S',soldier.livery||null,!!soldier.unit.regimentId,
            typeof heraldStandardRole==='function'?heraldStandardRole(soldier.unit):null));
        if(soldier.hostile){
          const e=soldier.unit;
          // /assedio: a ring under the feet of the player's own men, growing with the zoom (pale when selected).
          if(ownArmy(e)){
            const p=w2s(e,soldier.z),sel=selectedIds.has(e.id),r=Math.max(2.5,Math.min(10,State.view.scale*2.6));
            g.strokeStyle=sel?'#e3fcac':'rgba(95,168,232,.85)';g.lineWidth=sel?2:1.25;
            g.beginPath();g.ellipse(p.x,p.y,r,r*.55,0,0,Math.PI*2);g.stroke();
          }
          if(e.torch)window.ConquerFire?.drawTorch(g,w2s(e,soldier.z),State.view.scale,e.id);
          continue;
        }
        // Without the combat animations, a spear thrust line still shows engagement.
        if(!anim&&(soldier.type==='spearman'||soldier.type==='pikeman')&&soldier.unit.engaged){
          const target=combat.enemy.filter(e=>!e.neutral&&!e.defeated&&e.stats?.hp>0)
            .sort((a,b)=>dist(a,soldier.unit)-dist(b,soldier.unit))[0];
          if(target&&dist(target,soldier.unit)<1){
            const base=w2s(soldier.p,.24),end=w2s(target,.45);
            const pulse=(Math.sin((window.ConquerCombatRules?.time||0)*Math.PI*3+soldier.index*1.2)+1)/2;
            g.strokeStyle='#c9c6b4';g.lineWidth=Math.max(.75,1.25*State.view.scale);
            g.beginPath();g.moveTo(base.x,base.y-8);
            g.lineTo(base.x+(end.x-base.x)*(.25+.7*pulse),base.y-8+(end.y-base.y-8)*(.25+.7*pulse));g.stroke();
          }
        }
        if(soldier.torch)withUrbanFigureOcclusion(soldier.p,soldier.z,()=>
          drawPatrolTorch(soldier.p,soldier.id,soldier.z));
      }
    });
    // Burning siege engines: flames on the timber, bigger as the fire grows.
    if(typeof drawScreenFlame==='function')for(const s of combat.storms||[]){
      if(!s.fire||!s.origin)continue;
      drawScreenFlame(w2s(s.origin,.6),State.view.scale,s.id+':engine-fire',s.fire.heat>.4);
    }
    // Paused swings/falls share the simulation's visual scheduler with fire,
    // collapses and scene requests, avoiding a second draw in the same RAF.
    drawRiderless(g);
    drawEffects(g,(p,z)=>w2sRaw(p,z),window.ConquerCombatRules?.visualEffects?.());
    // field artillery: stones and bolts in flight, dust, fires (settlement-field-artillery.js)
    window.ConquerFieldArtillery?.drawOverlay?.(g,(p,z)=>w2sRaw(p,z));
    window.ConquerDiplomacy?.draw(g);
    window.ConquerSoldiers?.draw(g);   // outpost relay riders and burning signal fires
    const focused=combat.units.find(u=>u.id===selected);
    // The Builder layout may be replaced by another UI shell. Missing optional
    // HUD controls must never interrupt render/simulation or the combat canvas.
    const selectionLabel=document.getElementById('combatSelection');
    if(selectionLabel)selectionLabel.textContent=selectedIds.size>1
      ?selectedIds.size+' units selected · click destination / Shift to add'
      :selected?((focused?.kind==='squad'?'Pikemen ×5':focused?.kind==='patrol'?'Patrol':focused?.kind==='captain'?'Captain':'Knight')+' selected · click destination')
      :'Select units · drag a box, Shift+click to add';
    const panel=document.getElementById('combatStats');
    if(panel){
      const hp=x=>x?.stats?Math.max(0,Math.round(x.stats.hp))+'/'+x.stats.maxHp:'—';
      const brain=x=>x?.stats?Math.round(x.stats.brain):'—';
      const allies=combat.units.filter(u=>!u.defeated),hostiles=combat.enemy.filter(e=>!e.defeated);
      panel.textContent='Units '+allies.length+' / Hostiles '+hostiles.length+
        (focused?' · HP '+hp(focused)+' · B '+brain(focused):'')+
        (combat.enemy.length?' · Enemy HP '+hp(combat.enemy[0]):'');
    }
    if(selectionDrag){
      const {start,end}=selectionDrag;
      g.save();g.fillStyle='rgba(198,232,155,.13)';g.strokeStyle='#dcf6ab';g.lineWidth=1.2;
      g.setLineDash([5,3]);g.fillRect(start.x,start.y,end.x-start.x,end.y-start.y);
      g.strokeRect(start.x,start.y,end.x-start.x,end.y-start.y);g.restore();
    }
    const overlayMs=performance.now()-overlayStart;
    if(window.__conquerPerf)window.__conquerPerf.combatOverlayMs=overlayMs;
    if(overlayMs>25)window.__conquerAnalytics?.event('COMBAT_OVERLAY_SLOW',{ms:+overlayMs.toFixed(1),units:combat.units.length,enemies:combat.enemy.length},'warn',3000);
  }
  function reset(){worldCharacters=null;queuedFigures.clear();zoneSignature='';backdropSignature=''}
  return{renderOverlay,drawWorldFigures,paintFogBitmap,reset};
  }
  let knightCardsOn=true;   // benchmark switch: ConquerCombatRenderer._setKnightCardsForTest
  window.ConquerCombatRenderer={create,drawEffects,_setKnightCardsForTest:on=>{knightCardsOn=!!on}};
})();
