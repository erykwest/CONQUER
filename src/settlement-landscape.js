'use strict';
// Terrain and environment visuals, previously embedded in settlement-castle.js. Runtime semantics preserved from the monolith.
function seedRand(seed){let t=seed>>>0;return()=>{t+=0x6D2B79F5;let r=Math.imul(t^t>>>15,1|t);r^=r+Math.imul(r^r>>>7,61|r);return((r^r>>>14)>>>0)/4294967296}}
function mixWorld(a,b,t){return{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}}
function clipTerrainPolygon(vertices){
  let out=vertices.map(v=>({x:v.x,y:v.y,z:v.z||0}));
  const cuts=[
    {inside:v=>v.x>=0,intersect:(a,b)=>{const t=(0-a.x)/((b.x-a.x)||1e-9);return{x:0,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t}}},
    {inside:v=>v.x<=WORLD,intersect:(a,b)=>{const t=(WORLD-a.x)/((b.x-a.x)||1e-9);return{x:WORLD,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t}}},
    {inside:v=>v.y>=0,intersect:(a,b)=>{const t=(0-a.y)/((b.y-a.y)||1e-9);return{x:a.x+(b.x-a.x)*t,y:0,z:a.z+(b.z-a.z)*t}}},
    {inside:v=>v.y<=WORLD,intersect:(a,b)=>{const t=(WORLD-a.y)/((b.y-a.y)||1e-9);return{x:a.x+(b.x-a.x)*t,y:WORLD,z:a.z+(b.z-a.z)*t}}}
  ];
  for(const cut of cuts){
    if(!out.length)break;
    const next=[];
    for(let i=0;i<out.length;i++){
      const a=out[i],b=out[(i+1)%out.length],ain=cut.inside(a),bin=cut.inside(b);
      if(ain&&bin)next.push(b);
      else if(ain&&!bin)next.push(cut.intersect(a,b));
      else if(!ain&&bin){next.push(cut.intersect(a,b));next.push(b)}
    }
    out=next;
  }
  return out;
}
function projectClippedTerrain(vertices){
  return clipTerrainPolygon(vertices).map(v=>w2sRaw(v,v.z));
}
function slopePoint(band,u,v){
  const outer=mixWorld(band.oa,band.ob,u),inner=mixWorld(band.a,band.b,u);
  return mixWorld(outer,inner,v);
}
const LANDSCAPE_RENDER_BUDGET=Object.freeze({
  terrainMarks:120,
  rockDensity:2.35,
  rockCrestDensity:.95,
  flowerClusters:520
});
let landscapeRenderCacheSeed=null;
const steepRockLayoutCache=new Map();
const forestTreeLayoutCache=new Map();
const forestGroundLayoutCache=new Map();
const forestShrubLayoutCache=new Map();
let terrainMarkLayoutCache=null;
let springFlowerLayoutCache=null;
const springFlowerSprites=new Map();
const steepSlopePatternCanvases={};
const steepSlopePatternsByContext=new WeakMap();
function getSteepSlopePattern(winter=false){
  const key=winter?'winter':'gray';
  if(!steepSlopePatternCanvases[key]){
    const off=document.createElement('canvas');off.width=72;off.height=72;
    const p=off.getContext('2d'),rnd=seedRand(winter?0x4d7b91c3:0x6b6f7377);
    p.clearRect(0,0,72,72);
    for(let i=0;i<70;i++){
      const x=rnd()*72,y=rnd()*72,rx=.7+rnd()*3.8,ry=.35+rnd()*1.8;
      p.fillStyle=winter
        ?(rnd()>.5?'rgba(255,255,255,.12)':'rgba(102,111,116,.13)')
        :(rnd()>.5?'rgba(180,185,185,.11)':'rgba(32,36,38,.14)');
      p.beginPath();p.ellipse(x,y,rx,ry,rnd()*Math.PI,0,Math.PI*2);p.fill();
    }
    for(let i=0;i<16;i++){
      const x=rnd()*72,y=rnd()*72,L=5+rnd()*12,a=rnd()*Math.PI;
      p.strokeStyle=winter?'rgba(112,121,125,.10)':'rgba(215,218,216,.08)';
      p.lineWidth=.5+rnd()*.65;
      p.beginPath();p.moveTo(x,y);p.lineTo(x+Math.cos(a)*L,y+Math.sin(a)*L*.55);p.stroke();
    }
    steepSlopePatternCanvases[key]=off;
  }
  let patterns=steepSlopePatternsByContext.get(ctx);
  if(!patterns){patterns={};steepSlopePatternsByContext.set(ctx,patterns)}
  if(!patterns[key])patterns[key]=ctx.createPattern(steepSlopePatternCanvases[key],'repeat');
  return patterns[key];
}
function drawSteepSlopeSurface(poly,winter=false){
  if(!poly?.length)return;
  const base=winter?'#969ca0':'#6f7477';
  pathPolygon(poly,window.ConquerStoneColor?.shade(base)||base,winter?'rgba(205,211,214,.55)':'rgba(190,196,197,.32)',.8);
  const pattern=getSteepSlopePattern(winter);if(!pattern)return;
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(const p of poly){minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y)}
  ctx.save();
  ctx.beginPath();poly.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.clip();
  ctx.globalAlpha=winter?.72:.82;
  ctx.fillStyle=pattern;ctx.fillRect(minX-2,minY-2,maxX-minX+4,maxY-minY+4);
  ctx.restore();
}
// Snow retino (white hatch on pale blue-grey), the same tone as the snow on branches and pines.
const snowRetinoPatterns=new WeakMap();
function snowRetinoPattern(){
  let p=snowRetinoPatterns.get(ctx);if(p)return p;
  const t=document.createElement('canvas');t.width=t.height=6;const g=t.getContext('2d');
  g.fillStyle='#c4d0d8';g.fillRect(0,0,6,6);g.fillStyle='#f8fbfc';
  for(let y=0;y<6;y++)for(let x=0;x<6;x++)if((x+y)%6<4)g.fillRect(x,y,1,1);
  p=ctx.createPattern(t,'repeat');snowRetinoPatterns.set(ctx,p);return p;
}
// Snow on a winter cliff: a white crest along the top edge, retino strips on two ledges.
function drawSteepSlopeSnowLedges(band){
  const strip=(v0,v1,fill)=>{
    const a0=slopePoint(band,0,v0),b0=slopePoint(band,1,v0),b1=slopePoint(band,1,v1),a1=slopePoint(band,0,v1);
    const z0=band.z0+(band.z1-band.z0)*v0,z1=band.z0+(band.z1-band.z0)*v1;
    const poly=projectClippedTerrain([{...a0,z:z0},{...b0,z:z0},{...b1,z:z1},{...a1,z:z1}]);
    if(poly.length>=3)pathPolygon(poly,fill,null);
  };
  const retino=snowRetinoPattern();
  strip(.30,.36,retino);strip(.60,.67,retino);
  strip(.90,1,'#eef2f1');
}
function ensureLandscapeRenderCaches(){
  if(landscapeRenderCacheSeed===State.seed)return;
  landscapeRenderCacheSeed=State.seed;
  steepRockLayoutCache.clear();
  forestTreeLayoutCache.clear();
  forestGroundLayoutCache.clear();
  forestShrubLayoutCache.clear();
  terrainMarkLayoutCache=null;
  springFlowerLayoutCache=null;
}
function staticCullOverscan(){return ctx!==screenCtx?STATIC_CACHE_OVERSCAN:0}
function screenPointVisibleRaw(p,z=0,pad=72){
  const q=w2sRaw(p,z),r=wrap.getBoundingClientRect(),extra=staticCullOverscan(),m=pad+extra;
  return q.x>=-m&&q.y>=-m&&q.x<=r.width+m&&q.y<=r.height+m;
}
function screenPolygonVisible(poly,pad=72){
  if(!poly?.length)return false;
  const r=wrap.getBoundingClientRect(),m=pad+staticCullOverscan();
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(const p of poly){minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y)}
  return maxX>=-m&&maxY>=-m&&minX<=r.width+m&&minY<=r.height+m;
}
function terrainBandScreenPolygon(band){
  return[
    w2sRaw(band.oa,band.z0),w2sRaw(band.ob,band.z0),
    w2sRaw(band.b,band.z1),w2sRaw(band.a,band.z1)
  ];
}
function landscapeDetailTier(){
  const s=State.view.scale;
  if(s<.30)return 0;
  if(s<.58)return 1;
  return 2;
}
function drawGentleSlopeBand(band,winter){
  const preview=terrainBandScreenPolygon(band);
  if(!screenPolygonVisible(preview,96))return;
  const strips=landscapeDetailTier()===0?2:3;
  const fills=winter
    ?['#d6dbd7','#cfd5d0','#d9deda','#ccd2cd']
    :['#454430','#4b4934','#474631','#514e37'];
  for(let i=0;i<strips;i++){
    const v0=i/strips,v1=(i+1)/strips;
    const a0=slopePoint(band,0,v0),b0=slopePoint(band,1,v0),b1=slopePoint(band,1,v1),a1=slopePoint(band,0,v1);
    const z0=band.z0+(band.z1-band.z0)*v0,z1=band.z0+(band.z1-band.z0)*v1;
    const poly=projectClippedTerrain([{...a0,z:z0},{...b0,z:z0},{...b1,z:z1},{...a1,z:z1}]);
    if(poly.length>=3)pathPolygon(poly,fills[i%fills.length],null);
    if(i>0&&a0.x>=0&&a0.x<=WORLD&&a0.y>=0&&a0.y<=WORLD&&b0.x>=0&&b0.x<=WORLD&&b0.y>=0&&b0.y<=WORLD){
      const seamA=w2sRaw(a0,z0+.008),seamB=w2sRaw(b0,z0+.008);
      ctx.save();ctx.strokeStyle=winter?'rgba(116,124,119,.24)':'rgba(173,156,103,.20)';ctx.lineWidth=.75;
      ctx.beginPath();ctx.moveTo(seamA.x,seamA.y);ctx.lineTo(seamB.x,seamB.y);ctx.stroke();ctx.restore();
    }
  }
}
function drawLowPolyRock(p,z,size,height,seed,winter=false){
  if(!screenPointVisibleRaw(p,z,36))return;
  const tier=landscapeDetailTier(),rnd=seedRand(seed>>>0);
  const palette=colors=>colors.map(hex=>window.ConquerStoneColor?.shade(hex)||hex);
  // Winter: bare rock sides, snow (retino) only on the top face.
  const sidePalette=palette(['#5e6263','#727677','#505455','#838787']);
  const topPalette=winter?[snowRetinoPattern()]:palette(['#8a8e8d','#989b99','#777b7a']);

  if(tier===0){
    const base=w2sRaw(p,z+.01),top=w2sRaw(p,z+height*.75),px=Math.max(1.25,size*U*State.view.scale*.78);
    pathPolygon([
      {x:base.x-px,y:base.y+.35*px},
      {x:base.x+px,y:base.y+.35*px},
      {x:top.x+px*.42,y:top.y},
      {x:top.x-px*.38,y:top.y-px*.12}
    ],sidePalette[seed%sidePalette.length],null);
    return;
  }

  const n=tier===1?4:5+Math.floor(rnd()*2),rot=rnd()*Math.PI*2,base=[],top=[];
  const sx=size*(.72+rnd()*.42),sy=size*(.55+rnd()*.36);
  for(let i=0;i<n;i++){
    const a=rot+i/n*Math.PI*2+(rnd()-.5)*.16,rr=.74+rnd()*.28;
    const q={x:p.x+Math.cos(a)*sx*rr,y:p.y+Math.sin(a)*sy*rr};
    const bz=z+.012,shrink=.46+rnd()*.18;
    base.push({p:q,z:bz});
    top.push({p:{x:p.x+(q.x-p.x)*shrink,y:p.y+(q.y-p.y)*shrink},z:bz+height*(.76+rnd()*.22)});
  }
  const faces=[];
  for(let i=0;i<n;i++){
    const j=(i+1)%n,quad=[w2sRaw(base[i].p,base[i].z),w2sRaw(base[j].p,base[j].z),w2sRaw(top[j].p,top[j].z),w2sRaw(top[i].p,top[i].z)];
    faces.push({poly:quad,depth:(quad[0].y+quad[1].y)/2,fill:sidePalette[(i+Math.floor(rnd()*sidePalette.length))%sidePalette.length]});
  }
  faces.sort((a,b)=>a.depth-b.depth);
  const visibleFaces=tier===1?faces.slice(-3):faces;
  for(const face of visibleFaces)pathPolygon(face.poly,face.fill,null);
  const topPoly=top.map(q=>w2sRaw(q.p,q.z));
  if(topPoly.length>=3)pathPolygon(topPoly,topPalette[Math.floor(rnd()*topPalette.length)],null);
}
function steepSlopeRockLayout(level,band){
  ensureLandscapeRenderCaches();
  const key=level.id+':'+band.index;
  if(steepRockLayoutCache.has(key))return steepRockLayoutCache.get(key);
  const edgeLength=dist(band.a,band.b),rnd=seedRand((State.seed^Math.imul(level.z1*131+band.index+17,2654435761))>>>0);
  const count=Math.max(4,Math.round(edgeLength*LANDSCAPE_RENDER_BUDGET.rockDensity));
  const crestCount=Math.max(2,Math.round(edgeLength*LANDSCAPE_RENDER_BUDGET.rockCrestDensity));
  const rocks=[];
  for(let i=0;i<count;i++){
    const u=clamp((i+rnd()*.82)/count,.025,.975),v=Math.pow(rnd(),1.68);
    const p=slopePoint(band,u,v),z=band.z0+(band.z1-band.z0)*v;
    if(p.x>=0&&p.x<=WORLD&&p.y>=0&&p.y<=WORLD)rocks.push({p,z,size:.20+rnd()*.36,height:.14+rnd()*.42,seed:Math.floor(rnd()*0xffffffff)});
  }
  for(let i=0;i<crestCount;i++){
    const u=clamp((i+.18+rnd()*.64)/crestCount,.02,.98),v=.76+rnd()*.22;
    const p=slopePoint(band,u,v),z=band.z0+(band.z1-band.z0)*v;
    if(p.x>=0&&p.x<=WORLD&&p.y>=0&&p.y<=WORLD)rocks.push({p,z,size:.18+rnd()*.28,height:.12+rnd()*.30,seed:Math.floor(rnd()*0xffffffff)});
  }
  steepRockLayoutCache.set(key,rocks);
  return rocks;
}
function drawSteepSlopeRocks(level,band,winter){
  const tier=landscapeDetailTier(),rocks=steepSlopeRockLayout(level,band)
    .filter((_,i)=>tier===0?i%2===0:true)
    .map(r=>({...r,depth:w2sRaw(r.p,r.z).y}))
    .sort((a,b)=>a.depth-b.depth);
  if(window.__conquerPerf)window.__conquerPerf.landscapeRocks=(window.__conquerPerf.landscapeRocks||0)+rocks.length;
  for(const rock of rocks)drawLowPolyRock(rock.p,rock.z,rock.size,rock.height,rock.seed,winter);
}
// Cover is projected onto each terrain face, never stretched across a whole hill.
function woodedSurfaceFace(vertices,forests){
  if(vertices.length<3||!forests.length)return;
  const a=vertices[0],b=vertices[1],c=vertices.slice(2).find(p=>Math.abs((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x))>1e-8);
  if(!c)return;
  const ux=b.x-a.x,uy=b.y-a.y,vx=c.x-a.x,vy=c.y-a.y,det=ux*vy-uy*vx;
  if(Math.abs(det)<1e-8)return;
  const dx=((b.z-a.z)*vy-(c.z-a.z)*uy)/det,dy=(ux*(c.z-a.z)-vx*(b.z-a.z))/det;
  const z=p=>a.z+dx*(p.x-a.x)+dy*(p.y-a.y),poly=projectClippedTerrain(vertices);
  if(poly.length<3||!screenPolygonVisible(poly,8))return;
  const bounds=environmentPolygonBounds(vertices),winter=(typeof isSnowGround==='function'?isSnowGround():State.season==='winter'),groundKey=forestGroundKey();
  const light=clamp((1-dx*.48-dy*.72)/Math.sqrt(1+dx*dx+dy*dy),.42,1.28);
  for(const f of forests){
    const box=environmentPolygonBounds(f.points);
    if(box.maxX<bounds.minX||box.minX>bounds.maxX||box.maxY<bounds.minY||box.minY>bounds.maxY)continue;
    const ring=points=>{ctx.beginPath();points.forEach((p,i)=>{const q=w2sRaw(p,z(p));i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y)});ctx.closePath()};
    ctx.save();ctx.beginPath();poly.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.clip();
    ring(f.points);ctx.clip();
    for(const hole of f.holes||[]){const h=environmentPolygonBounds(hole);if(h.maxX<bounds.minX||h.minX>bounds.maxX||h.maxY<bounds.minY||h.minY>bounds.maxY)continue;ctx.beginPath();ctx.rect(-1e5,-1e5,2e5,2e5);hole.forEach((p,i)=>{const q=w2sRaw(p,z(p));i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y)});ctx.closePath();ctx.clip('evenodd')}
    // Keep all the original undergrowth detail; shade over it per terrain face.
    ctx.fillStyle=getForestGroundPattern();ctx.fillRect(-1e4,-1e4,2e4,2e4);
    ctx.fillStyle=groundKey==='winter'?'rgba(238,247,234,.10)':groundKey==='brown'?'rgba(120,92,52,.13)':'rgba(104,147,66,.16)';ctx.fillRect(-1e4,-1e4,2e4,2e4);
    ctx.globalAlpha=Math.abs(1-light)*.8;ctx.fillStyle=light<1?'#000':'#fff';ctx.fillRect(-1e4,-1e4,2e4,2e4);ctx.restore();
  }
}
// Pure function of relief + projection: memoised so the tiles of a ground bake (same view,
// different crop) and successive frames of a still camera do not rebuild every hull.
let forestReliefHullMemo=null;
function forestReliefHulls(){
  const v=State.view,hills=State.relief?.hills;
  const key=[reliefBandRevision,v.x,v.y,v.scale,v.rotation||0,!!v.plan,hills?.length||0].join('|');
  const tops=(hills||[]).flatMap(h=>h.levels.map(l=>l.top)),m=forestReliefHullMemo;
  if(m&&m.key===key&&m.relief===State.relief&&m.hills===hills&&
    m.tops.length===tops.length&&m.tops.every((t,i)=>t===tops[i]))return m.hulls;
  const hulls=forestReliefHullsUncached();
  forestReliefHullMemo={key,relief:State.relief,hills,tops,hulls};
  return hulls;
}
function forestReliefHullsUncached(){
  return (State.relief?.hills||[]).map(h=>convexHull(h.levels.flatMap(l=>[
    ...l.top.map(p=>w2sRaw(p,l.z1)),...reliefEdgeBands(l).flatMap(terrainBandScreenPolygon)
  ])));
}
function forestTreeOccluders(){
  return reliefLevels().flatMap(l=>[
    ...reliefEdgeBands(l).map(b=>({poly:terrainBandScreenPolygon(b),depth:[b.oa,b.ob,b.a,b.b].reduce((s,p)=>s+w2sRaw(p,0).y,0)/4})),
    {poly:l.top.map(p=>w2sRaw(p,l.z1)),depth:l.top.reduce((s,p)=>s+w2sRaw(p,0).y,0)/l.top.length}
  ]).map(f=>({...f,b:environmentPolygonBounds(f.poly)}));
}
// ---------- Ragged cliff borders (ground texture) and border scatter.
// Rock does not stop at the straight edge of a cliff band: crisp, irregular tongues of
// rock run onto the neighbouring slopes, over the summit lip and onto the ground at the
// foot, dotted with stones and grass tufts. Slopes and geometry are unchanged.
const CLIFF_RAGGED={side:2.2,crest:.75,foot:.9,teeth:7};
function cliffRaggedRand(level,index,salt){return seedRand((State.seed^biomeHash(level.id+'|'+index+'|'+salt))>>>0)}
function cliffOutDir(p,q){const x=q.x-p.x,y=q.y-p.y,L=Math.hypot(x,y)||1;return{x:x/L,y:y/L}}
// Organic irregular profile in [0,1]: three noise octaves with random phases, per-point
// grain and occasional deep bites, sampled at uneven spacing (no regular saw teeth).
function cliffRaggedProfile(rnd,count){
  const ph=[rnd()*6.28,rnd()*6.28,rnd()*6.28],fr=[1.3+rnd()*1.2,3.1+rnd()*2,7+rnd()*4];
  const steps=[];let acc=0;
  for(let k=0;k<count;k++){const w=.35+rnd()*1.3;steps.push(w);acc+=w}
  const out=[];let t=0;
  for(let k=0;k<=count;k++){
    if(k>0)t+=steps[k-1]/acc;
    const x=Math.min(1,t)*Math.PI*2;
    let n=.5*Math.sin(x*fr[0]+ph[0])+.3*Math.sin(x*fr[1]+ph[1])+.2*Math.sin(x*fr[2]+ph[2]);
    n=.5+.5*n+(rnd()-.5)*.35;
    if(rnd()<.12)n+=.35+rnd()*.4;      // a deeper bite of rock
    if(rnd()<.1)n*=.25;                // a grassy notch reaching back to the edge
    out.push({t:Math.min(1,t),d:Math.max(0,Math.min(1.3,n))});
  }
  return out;
}
// Points along a-b pushed by dir*depth with an irregular profile, zero at the ends.
function cliffRaggedLine(a,b,dirA,dirB,depth,rnd,teeth){
  const along=cliffOutDir(a,b),len=dist(a,b);
  return cliffRaggedProfile(rnd,teeth*3).map(({t,d},k,arr)=>{
    const edge=k===0||k===arr.length-1,env=Math.pow(Math.sin(Math.PI*t),.45);
    const dd=edge?0:depth*env*d,slide=edge?0:(rnd()-.5)*.25*len/arr.length;
    const dx=dirA.x+(dirB.x-dirA.x)*t,dy=dirA.y+(dirB.y-dirA.y)*t,p=mixWorld(a,b,t);
    return{x:p.x+dx*dd+along.x*slide,y:p.y+dy*dd+along.y*slide};
  });
}
function cliffRockFill(poly3d,winter){
  // Same look as drawSteepSlopeSurface (base rock + speckle pattern) but one path filled
  // twice, no clip/fillRect: hundreds of these per ground bake made the clips expensive.
  const poly=projectClippedTerrain(poly3d);
  if(poly.length<3||!screenPolygonVisible(poly,48))return;
  const base=winter?'#969ca0':'#6f7477';
  ctx.beginPath();poly.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();
  ctx.fillStyle=visualPaletteColor(window.ConquerStoneColor?.shade(base)||base);ctx.fill();
  const pattern=getSteepSlopePattern(winter);
  if(pattern){const a=ctx.globalAlpha;ctx.globalAlpha=a*(winter?.72:.82);ctx.fillStyle=pattern;ctx.fill();ctx.globalAlpha=a}
}
function cliffTufts(points,winter){
  if(landscapeDetailTier()===0||winter||!points.length)return;
  // Tuft colour follows the foliage season like the bushes (bushSeasonKey).
  const look=typeof bushSeasonKey==='function'?bushSeasonKey():'summer';
  const tuft={spring:'rgba(104,140,58,.85)',summer:'rgba(78,96,48,.85)',autumn:'rgba(150,122,62,.85)',bare:'rgba(122,104,74,.8)',blizzard:'rgba(122,104,74,.8)'}[look]||'rgba(78,96,48,.85)';
  ctx.save();ctx.strokeStyle=tuft;ctx.lineWidth=Math.max(.6,State.view.scale*.9);ctx.lineCap='round';
  for(const t of points){
    const b=w2sRaw(t.p,t.z),h=Math.max(1.5,U*State.view.scale*.18*t.s);
    ctx.beginPath();
    for(const a of [-.55,-.2,.15,.5]){ctx.moveTo(b.x,b.y);ctx.lineTo(b.x+a*h*.7,b.y-h*(1-Math.abs(a)*.4))}
    ctx.stroke();
  }
  ctx.restore();
}
// Tongues on the gentle slopes either side of a cliff, and the scree apron at the foot.
function drawCliffRaggedSides(level,winter){
  const bands=reliefEdgeBands(level),n=bands.length;if(!n)return;
  for(const band of bands){
    if(band.kind!=='steep')continue;
    const rnd=cliffRaggedRand(level,band.index,'foot');
    // Foot apron: rock between the band foot and a ragged outer line.
    const da=cliffOutDir(band.a,band.oa),db=cliffOutDir(band.b,band.ob);
    const rag=cliffRaggedLine(band.oa,band.ob,da,db,CLIFF_RAGGED.foot,rnd,CLIFF_RAGGED.teeth);
    const z=band.z0+.003;
    cliffRockFill([{...band.oa,z},{...band.ob,z},...rag.slice(1,-1).reverse().map(p=>({...p,z}))],winter);
    for(const p of rag.slice(1,-1))if(rnd()<.12)drawLowPolyRock(p,band.z0,.12+rnd()*.16,.06+rnd()*.12,Math.floor(rnd()*0xffffffff),winter);
    cliffTufts(rag.slice(1,-1).filter(()=>rnd()<.5).map(p=>{const d=.15+rnd()*.3;return{p:{x:p.x+da.x*d,y:p.y+da.y*d},z:band.z0,s:.7+rnd()*.6}}),winter);
    // Tongues on a gentle neighbour, starting from the shared side.
    for(const side of [-1,1]){
      const nb=bands[(band.index+side+n)%n];if(!nb||nb.kind==='steep')continue;
      const r2=cliffRaggedRand(level,band.index,'side'+side),len=dist(nb.a,nb.b)||1;
      const reach=Math.min(.9,CLIFF_RAGGED.side*(.6+r2()*.5)/len),u0=side<0?1:0,dir=side<0?-1:1;
      const at=(u,v)=>{const p=slopePoint(nb,u,v);return{...p,z:nb.z0+(nb.z1-nb.z0)*v}};
      // Irregular tongue: the rock/grass line winds from the foot to the top of the slope,
      // reaching furthest somewhere along the slope (not always at the bottom).
      const prof=cliffRaggedProfile(r2,14),peak=.15+r2()*.7,pts=[at(u0,0)];
      for(const {t,d} of prof){
        const v=t,bulge=Math.exp(-Math.pow((v-peak)/.38,2));
        const reachAt=reach*Math.max(.05,Math.min(1,(.25+.75*bulge)*(.55+.6*d)));
        pts.push(at(u0+dir*reachAt,Math.max(0,Math.min(1,v))));
      }
      pts.push(at(u0,1));
      cliffRockFill(pts,winter);
      for(let k=0;k<1;k++){
        const p=at(u0+dir*reach*r2()*.8,r2()*.8);
        drawLowPolyRock(p,p.z,.12+r2()*.18,.08+r2()*.16,Math.floor(r2()*0xffffffff),winter);
      }
      const edge=[];for(let k=0;k<5;k++){const p=at(u0+dir*reach*(.3+r2()*.7),r2()*.9);edge.push({p,z:p.z,s:.6+r2()*.6})}
      cliffTufts(edge,winter);
    }
  }
}
// Bare rock biting into the summit along the top of a cliff, with a ragged inner edge.
function drawCliffRaggedCrest(level,winter){
  const top=level.top||[],n=top.length;if(n<3)return;
  const kinds=level.edgeKinds||[];if(!kinds.includes('steep'))return;
  const c=level.center||{x:top.reduce((s,p)=>s+p.x,0)/n,y:top.reduce((s,p)=>s+p.y,0)/n};
  const clip=projectClippedTerrain(top.map(p=>({...p,z:level.z1})));if(clip.length<3)return;
  ctx.save();ctx.beginPath();clip.forEach((v,i)=>i?ctx.lineTo(v.x,v.y):ctx.moveTo(v.x,v.y));ctx.closePath();ctx.clip();
  for(let i=0;i<n;i++){
    if(kinds[i]!=='steep')continue;
    const a=top[i],b=top[(i+1)%n],rnd=cliffRaggedRand(level,i,'crest');
    const ia=cliffOutDir(a,c),ib=cliffOutDir(b,c);
    // Inside a run of cliffs the rock stays continuous across the shared vertex.
    const prevSteep=kinds[(i-1+n)%n]==='steep',nextSteep=kinds[(i+1)%n]==='steep';
    const rag=cliffRaggedLine(a,b,ia,ib,CLIFF_RAGGED.crest,rnd,CLIFF_RAGGED.teeth);
    const d0=CLIFF_RAGGED.crest*.45;
    if(prevSteep)rag[0]={x:a.x+ia.x*d0,y:a.y+ia.y*d0};
    if(nextSteep)rag[rag.length-1]={x:b.x+ib.x*d0,y:b.y+ib.y*d0};
    const z=level.z1;
    cliffRockFill([{...a,z},{...b,z},...rag.slice().reverse().map(p=>({...p,z}))],winter);
    for(const p of rag.slice(1,-1))if(rnd()<.1)drawLowPolyRock(p,z,.1+rnd()*.14,.05+rnd()*.1,Math.floor(rnd()*0xffffffff),winter);
    cliffTufts(rag.slice(1,-1).filter(()=>rnd()<.55).map(p=>{const d=.1+rnd()*.25;return{p:{x:p.x+ia.x*d,y:p.y+ia.y*d},z,s:.7+rnd()*.6}}),winter);
  }
  ctx.restore();
}
// Upright bushes along cliff borders (3D billboards in settlement-world3d.js): on the summit
// lip and at the foot. Deterministic; skips water, cliffs and structures.
let cliffBushLayoutCache=null;
function cliffBorderBushLayout(){
  const key=[State.seed,reliefBandRevision,(State.structures||[]).length].join('|');
  if(cliffBushLayoutCache?.key===key)return cliffBushLayoutCache.list;
  const list=[],water=(State.environment||[]).filter(f=>['sea','pond','river','stream','marsh'].includes(f.type));
  const blocked=p=>p.x<1||p.y<1||p.x>WORLD-1||p.y>WORLD-1||terrainSlopeKind(p)==='steep'||
    water.some(f=>{try{return environmentContains(f,p,.4)}catch{return false}})||
    (State.structures||[]).some(s=>Number.isFinite(s.x)?Math.hypot(s.x-p.x,s.y-p.y)<2.2:(s.a&&s.b&&pointSegmentDistance(p,s.a,s.b)<1.4));
  for(const level of reliefLevels()){
    const top=level.top||[],n=top.length;if(n<3)continue;
    const c=level.center||{x:top.reduce((s,p)=>s+p.x,0)/n,y:top.reduce((s,p)=>s+p.y,0)/n};
    for(const band of reliefEdgeBands(level)){
      if(band.kind!=='steep')continue;
      const rnd=cliffRaggedRand(level,band.index,'bush'),len=dist(band.a,band.b);
      const cnt=Math.max(1,Math.round(len*.55));
      for(let k=0;k<cnt;k++){
        const t=(k+rnd())/cnt,crest=rnd()<.45;
        let p,z=null;
        if(crest){const q=mixWorld(band.a,band.b,t),d=cliffOutDir(q,c),r=CLIFF_RAGGED.crest*(.9+rnd()*.9);p={x:q.x+d.x*r,y:q.y+d.y*r};z=level.z1}
        else{const q=mixWorld(band.oa,band.ob,t),d=cliffOutDir(mixWorld(band.a,band.b,t),q),r=CLIFF_RAGGED.foot*(.7+rnd()*1.1);p={x:q.x+d.x*r,y:q.y+d.y*r}}
        const width=.9+rnd()*.7,scale=.8+rnd()*.35,shape=Math.floor(rnd()*7),flip=rnd()<.5;
        if(blocked(p))continue;
        list.push({p,z:z??terrainElevation(p),width,scale,shape,flip});
      }
    }
  }
  cliffBushLayoutCache={key,list};return list;
}
function drawRelief(){
  ensureLandscapeRenderCaches();
  const winter=(typeof isSnowGround==='function'?isSnowGround():State.season==='winter'),baseFill=winter?'#edf1ed':(BIOMES[State.biome]?.field||'#24291b');
  const levels=reliefLevels().slice().sort((a,b)=>a.z1-b.z1),woods=State.environment.filter(f=>f.type==='forest');
  let bandsDrawn=0;
  if(window.__conquerPerf)window.__conquerPerf.landscapeRocks=0;
  for(const level of levels){
    const bands=reliefEdgeBands(level).map(b=>({...b,depth:[b.oa,b.ob,b.b,b.a].map(p=>w2sRaw(p,b.z0)).reduce((s,p)=>s+p.y,0)/4})).sort((a,b)=>a.depth-b.depth);
    for(const band of bands){
      if(!screenPolygonVisible(terrainBandScreenPolygon(band),96))continue;
      bandsDrawn++;
      if(band.kind==='gentle'){
        drawGentleSlopeBand(band,winter);
        const a={...band.oa,z:band.z0},b={...band.ob,z:band.z0},c={...band.b,z:band.z1},d={...band.a,z:band.z1};
        woodedSurfaceFace([a,b,c],woods);woodedSurfaceFace([a,c,d],woods);
      }
      else{
        const poly=projectClippedTerrain([
          {...band.oa,z:band.z0},{...band.ob,z:band.z0},{...band.b,z:band.z1},{...band.a,z:band.z1}
        ]);
        // Snow does not cling to a cliff: the face stays bare rock, snow only on its ledges and crest.
        if(poly.length>=3)drawSteepSlopeSurface(poly,false);
        if(winter)drawSteepSlopeSnowLedges(band);
        drawSteepSlopeRocks(level,band,winter);
      }
    }
    drawCliffRaggedSides(level,winter);
    const top=projectClippedTerrain(level.top.map(p=>({...p,z:level.z1})));
    if(top.length>=3&&screenPolygonVisible(top,96))pathPolygon(top,baseFill,winter?'rgba(118,128,121,.40)':'rgba(203,190,148,.22)',1.05);
    woodedSurfaceFace(level.top.map(p=>({...p,z:level.z1})),woods);
    drawCliffRaggedCrest(level,winter);
  }
  window.ConquerTerraforming?.drawCommitted();
  if(window.__conquerPerf)window.__conquerPerf.reliefBandsDrawn=bandsDrawn;
}
const SPRING_FLOWER_PALETTE=['#f7d7e8','#f3e37b','#f4f1dc','#d9b3ef','#e7a6b8'];
function terrainMarkLayout(){
  ensureLandscapeRenderCaches();
  if(terrainMarkLayoutCache)return terrainMarkLayoutCache;
  const rnd=seedRand((State.seed^0x45d9f3b)>>>0),marks=[];
  for(let i=0;i<LANDSCAPE_RENDER_BUDGET.terrainMarks;i++){
    const p={x:rnd()*WORLD,y:rnd()*WORLD};
    marks.push({p,z:terrainElevation(p),r:.5+rnd()*1.7,light:rnd()>.55});
  }
  terrainMarkLayoutCache=marks;
  return marks;
}
function flowerClusterClearOfSteep(center,radius){
  const steps=[-1,-.5,0,.5,1];
  for(const gx of steps)for(const gy of steps){
    if(gx*gx+gy*gy>1.01)continue;
    const p={x:center.x+gx*radius,y:center.y+gy*radius};
    if(p.x<0||p.x>WORLD||p.y<0||p.y>WORLD||terrainSlopeKind(p)==='steep')return false;
  }
  return true;
}
function springFlowerLayout(){
  ensureLandscapeRenderCaches();
  if(springFlowerLayoutCache)return springFlowerLayoutCache;
  const rnd=seedRand((State.seed^0x6b8f4a2d)>>>0),clusters=[];
  let attempts=0;
  while(clusters.length<LANDSCAPE_RENDER_BUDGET.flowerClusters&&attempts<LANDSCAPE_RENDER_BUDGET.flowerClusters*8){
    attempts++;
    const radius=.65+rnd()*.95;
    const center={x:radius+rnd()*(WORLD-radius*2),y:radius+rnd()*(WORLD-radius*2)};
    if(!flowerClusterClearOfSteep(center,radius))continue;
    clusters.push({
      center,radius,z:terrainElevation(center),
      colorIndex:Math.floor(rnd()*SPRING_FLOWER_PALETTE.length),
      variant:Math.floor(rnd()*4)
    });
  }
  springFlowerLayoutCache=clusters;
  return clusters;
}
function springFlowerSprite(colorIndex,variant){
  const key=colorIndex+':'+variant;
  if(springFlowerSprites.has(key))return springFlowerSprites.get(key);
  const off=document.createElement('canvas');off.width=64;off.height=64;
  const p=off.getContext('2d'),rnd=seedRand((0x71ab39d5^Math.imul(colorIndex+1,131)^Math.imul(variant+1,977))>>>0);
  p.fillStyle=SPRING_FLOWER_PALETTE[colorIndex];
  for(let i=0;i<100;i++){
    const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*27,x=32+Math.cos(a)*r,y=32+Math.sin(a)*r,size=.8+rnd()*1.45;
    p.globalAlpha=.58+rnd()*.36;p.fillRect(Math.round(x),Math.round(y),size,size);
  }
  p.globalAlpha=1;springFlowerSprites.set(key,off);return off;
}
function drawSpringFlowerClusters(){
  const clusters=springFlowerLayout(),tier=landscapeDetailTier();
  let drawn=0;
  ctx.save();
  for(let i=0;i<clusters.length;i++){
    if(tier===0&&i%5===4)continue;
    const cluster=clusters[i];
    if(!screenPointVisibleRaw(cluster.center,cluster.z,32))continue;
    const p=w2sRaw(cluster.center,cluster.z+.015);
    const w=Math.max(5,cluster.radius*U*State.view.scale*2.2);
    const h=Math.max(3.5,cluster.radius*U*State.view.scale*1.25);
    ctx.globalAlpha=.88;
    ctx.drawImage(springFlowerSprite(cluster.colorIndex,cluster.variant),p.x-w/2,p.y-h/2,w,h);
    drawn++;
  }
  ctx.restore();
  if(window.__conquerPerf)window.__conquerPerf.springFlowerClusters=drawn;
}
function drawTerrain(){
  const corners=projectPath([{x:0,y:0},{x:WORLD,y:0},{x:WORLD,y:WORLD},{x:0,y:WORLD}],0);
  const winter=(typeof isSnowGround==='function'?isSnowGround():State.season==='winter');
  const terrainFill=winter?'#edf1ed':(BIOMES[State.biome]?.field||'#24291b');
  const terrainEdge=winter?'rgba(101,112,105,.34)':'rgba(225,214,190,.12)';
  pathPolygon(corners,terrainFill,terrainEdge,1);
  window.ConquerRegionalLandscape?.drawGround();
  drawShoreGround(State.environment.filter(f=>['sea','pond'].includes(f.type)));
  drawRelief();
  ctx.save();
  for(const mark of terrainMarkLayout()){
    if(!screenPointVisibleRaw(mark.p,mark.z,12))continue;
    const p=w2sRaw(mark.p,mark.z),r=mark.r*Math.max(.45,State.view.scale);
    ctx.fillStyle=winter
      ?(mark.light?'rgba(173,183,177,.14)':'rgba(255,255,255,.22)')
      :(mark.light?'rgba(84,105,55,.12)':'rgba(137,120,70,.08)');
    ctx.beginPath();ctx.ellipse(p.x,p.y,r*1.7,r,0,0,Math.PI*2);ctx.fill();
  }
  if(springFlowersOn())drawSpringFlowerClusters();
  ctx.restore();
}
// Mountain facet tone by its outward direction against a north-west light (world space, so the
// slopes stay lit consistently as the camera turns), with a slight alternation between facets.
const MOUNTAIN_LIGHT={x:-.6,y:-.8},MOUNTAIN_DARK=[0x46,0x3c,0x33],MOUNTAIN_LIT=[0x86,0x75,0x62];
function mountainFaceColor(f,a,b,i){
  // Snow on the ground whitens the whole slope like the plain, not only above the snow line.
  if(typeof isSnowGround==='function'&&isSnowGround())return mountainSnowColor(f,a,b,i);
  const mx=(a.x+b.x)/2-f.x,my=(a.y+b.y)/2-f.y,L=Math.hypot(mx,my)||1;
  const t=clamp((mx/L*MOUNTAIN_LIGHT.x+my/L*MOUNTAIN_LIGHT.y+1)/2+(i%2?.035:-.035),0,1);
  const c=MOUNTAIN_DARK.map((d,k)=>Math.round(d+(MOUNTAIN_LIT[k]-d)*t));
  const hex='#'+c.map(v=>v.toString(16).padStart(2,'0')).join('');
  return window.ConquerStoneColor?.shade(hex)||hex;
}
// Snow above 50% and pines below 25% of the TALLEST summit's height: one snow line and one
// tree line for the whole map, so lower summits may have no snow at all.
function mountainMaxHeight(){
  let h=0;for(const f of State.environment||[])if(f.type==='mountain')h=Math.max(h,f.height||3.6);return h;
}
function mountainSnowZ(){return mountainMaxHeight()*MOUNTAIN_SNOW_LINE}
function mountainPineZ(){return mountainMaxHeight()*MOUNTAIN_PINE_LINE}
const MOUNTAIN_SNOW_LINE=.5,MOUNTAIN_PINE_LINE=.25,MOUNTAIN_SNOW=[0xd6,0xdd,0xdf],MOUNTAIN_SNOW_LIT=[0xf4,0xf7,0xf7];
function mountainSnowColor(f,a,b,i){
  const mx=(a.x+b.x)/2-f.x,my=(a.y+b.y)/2-f.y,L=Math.hypot(mx,my)||1;
  const t=clamp((mx/L*MOUNTAIN_LIGHT.x+my/L*MOUNTAIN_LIGHT.y+1)/2+(i%2?.03:-.03),0,1);
  return'#'+MOUNTAIN_SNOW.map((d,k)=>Math.round(d+(MOUNTAIN_SNOW_LIT[k]-d)*t).toString(16).padStart(2,'0')).join('');
}
// Cone surface height at p: linear from the base outline (0) to the apex (f.height).
function mountainFacet(f,p){
  const outline=f.unclippedPoints||f.points,a=Math.atan2(p.y-f.y,p.x-f.x),n=outline.length;
  for(let i=0;i<n;i++){
    const A=outline[i],B=outline[(i+1)%n];
    const aa=Math.atan2(A.y-f.y,A.x-f.x),ab=Math.atan2(B.y-f.y,B.x-f.x);
    let span=ab-aa;while(span<=-Math.PI)span+=2*Math.PI;while(span>Math.PI)span-=2*Math.PI;
    let d=a-aa;while(d<=-Math.PI)d+=2*Math.PI;while(d>Math.PI)d-=2*Math.PI;
    if(span>=0?d>=0&&d<=span:d<=0&&d>=span)return i;
  }
  return 0;
}
function mountainSurfaceZ(f,p){
  const outline=f.unclippedPoints||f.points,i=mountainFacet(f,p),A=outline[i],B=outline[(i+1)%outline.length];
  // Ray from the centre through p meets edge AB at the base: z falls linearly to it.
  const dx=p.x-f.x,dy=p.y-f.y,ex=B.x-A.x,ey=B.y-A.y,den=dx*ey-dy*ex;
  if(Math.abs(den)<1e-9)return 0;
  const s=((A.x-f.x)*ey-(A.y-f.y)*ex)/den;
  return s>1?(f.height||3.6)*(1-1/s):0;
}
// Pines on the lower half of each peak, on a jittered 2.6U grid, skipped where a taller
// neighbouring peak covers the spot. Each pine remembers its facet for 2.5D painting.
const mountainPineCache=new Map();
function mountainPineLayout(f){
  const pineZ=mountainPineZ(),key=f.id+':'+State.seed+':'+(f.height||0)+':'+pineZ.toFixed(3);
  if(mountainPineCache.has(key))return mountainPineCache.get(key);
  const rnd=seedRand((State.seed^biomeHash(f.id+':pines'))>>>0),b=environmentPolygonBounds(f.points),step=2.6/Math.sqrt(3),out=[]; // 3x the pines, at 75% size
  const others=State.environment.filter(o=>o.type==='mountain'&&o!==f);
  // No pines on the rock crags (foot bands and summit slabs).
  const cragPolys=f.height&&typeof mountainCragLayout==='function'?mountainCragLayout(f,f.height).flatMap(c=>c.polys):[];
  const cragBox=cragPolys.map(q=>environmentPolygonBounds(q));
  const onCrag=p=>cragPolys.some((q,k)=>{const bb=cragBox[k];return p.x>=bb.minX-.6&&p.x<=bb.maxX+.6&&p.y>=bb.minY-.6&&p.y<=bb.maxY+.6&&(pointInPolygon(p,q)||q.some(v=>Math.hypot(v.x-p.x,v.y-p.y)<.6))});
  for(let y=b.minY;y<=b.maxY;y+=step)for(let x=b.minX;x<=b.maxX;x+=step){
    const p={x:x+(rnd()-.5)*step*.8,y:y+(rnd()-.5)*step*.8},shade=rnd(),scale=.9+rnd()*.45,flip=rnd()<.5;
    if(!pointInPolygon(p,f.points))continue;
    const z=mountainSurfaceZ(f,p),h=f.height||3.6;
    if(z>pineZ||z>h||z<.05)continue;
    if(others.some(o=>pointInPolygon(p,o.points)&&mountainSurfaceZ(o,p)>z))continue;
    if(onCrag(p))continue;
    out.push({p,z,facet:mountainFacet(f,p),shade:shade<.5?0:1,scale,flip});
  }
  mountainPineCache.set(key,out);return out;
}
// Bushes on the mountain slopes: thicker around the foot crags and scattered up past the tree
// line (below the snow), never on the crags themselves. z is the cone surface.
const mountainBushCache=new Map();
function mountainBushLayout(f){
  const snowZ=mountainSnowZ(),pineZ=mountainPineZ(),key=f.id+':'+State.seed+':'+(f.height||0)+':'+snowZ.toFixed(3);
  if(mountainBushCache.has(key))return mountainBushCache.get(key);
  const rnd=seedRand((State.seed^biomeHash(f.id+':bushes'))>>>0),b=environmentPolygonBounds(f.points),step=2.4,out=[],h=f.height||3.6;
  const others=State.environment.filter(o=>o.type==='mountain'&&o!==f);
  const crags=f.height&&typeof mountainCragLayout==='function'?mountainCragLayout(f,f.height):[];
  const cragPolys=crags.flatMap(c=>c.polys),box=cragPolys.map(q=>environmentPolygonBounds(q));
  const near=(p,m)=>cragPolys.some((q,k)=>{const bb=box[k];return p.x>=bb.minX-m&&p.x<=bb.maxX+m&&p.y>=bb.minY-m&&p.y<=bb.maxY+m&&(pointInPolygon(p,q)||q.some(v=>Math.hypot(v.x-p.x,v.y-p.y)<m))});
  const top=Math.min(snowZ*.9,pineZ*2.2,h*.9);
  const add=(p,z)=>out.push({p,z,width:.8+rnd()*.7,scale:.75+rnd()*.35,shape:Math.floor(rnd()*7),flip:rnd()<.5});
  for(let y=b.minY;y<=b.maxY;y+=step)for(let x=b.minX;x<=b.maxX;x+=step){
    const p={x:x+(rnd()-.5)*step*.9,y:y+(rnd()-.5)*step*.9},r=rnd();
    if(!pointInPolygon(p,f.points)||p.x<1||p.y<1||p.x>WORLD-1||p.y>WORLD-1)continue;
    const z=mountainSurfaceZ(f,p);
    if(z<.05||z>top)continue;
    // Sparser higher up: dense below the tree line, thinning towards the snow.
    const keep=z<=pineZ?.32:.32*(1-(z-pineZ)/Math.max(.01,top-pineZ))+.06;
    if(r>keep)continue;
    if(others.some(o=>pointInPolygon(p,o.points)&&mountainSurfaceZ(o,p)>z))continue;
    if(near(p,.5))continue;
    add(p,z);
  }
  // Clumps hugging the crest of each foot crag.
  for(const c of crags)for(const q of c.polys){
    if(rnd()>.35)continue;
    const top2=q.reduce((m,v)=>v.z>m.z?v:m,q[0]),p={x:top2.x+(f.x-top2.x)*.03+(rnd()-.5)*.6,y:top2.y+(f.y-top2.y)*.03+(rnd()-.5)*.6};
    if(!pointInPolygon(p,f.points)||near(p,.25))continue;
    const z=mountainSurfaceZ(f,p);if(z>.05&&z<top)add(p,z);
  }
  mountainBushCache.set(key,out);return out;
}
// Two-tone pine like the reference: tiered drooping crown and a short trunk.
const mountainPineSprites={};
const MOUNTAIN_PINE_SIZE=2.4*.75;
function mountainPineSprite(variant,winter=false){
  const key=variant+(winter?'w':'');
  if(mountainPineSprites[key])return mountainPineSprites[key];
  const W=96,H=128,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  const crown=variant?'#4f7a45':'#5d9140',trunk='#2B1D16';
  g.fillStyle=trunk;g.fillRect(W*.44,H*.80,W*.12,H*.17);
  g.fillStyle=crown;g.beginPath();
  const tiers=5,top=H*.04,bottom=H*.83;g.moveTo(W/2,top);
  for(let k=1;k<=tiers;k++){
    const y=top+(bottom-top)*k/tiers,half=W*(.10+.36*k/tiers);
    g.quadraticCurveTo(W/2+half*.55,y-(bottom-top)/tiers*.35,W/2+half,y);
    if(k<tiers)g.lineTo(W/2+half*.62,y-(bottom-top)/tiers*.12);
  }
  for(let k=tiers;k>=1;k--){
    const y=top+(bottom-top)*k/tiers,half=W*(.10+.36*k/tiers);
    if(k<tiers)g.lineTo(W/2-half*.62,y-(bottom-top)/tiers*.12);
    g.lineTo(W/2-half,y);
    g.quadraticCurveTo(W/2-half*.55,y-(bottom-top)/tiers*.35,k===1?W/2:W/2-W*(.10+.36*(k-1)/tiers),k===1?top:top+(bottom-top)*(k-1)/tiers);
  }
  g.closePath();g.fill();
  if(winter){
    // Snow retino on the upper half of every tier, the same hatch as the blizzard branches.
    const tile=document.createElement('canvas');tile.width=tile.height=6;const tg=tile.getContext('2d');
    tg.fillStyle='#c4d0d8';tg.fillRect(0,0,6,6);tg.fillStyle='#f8fbfc';
    for(let y=0;y<6;y++)for(let x=0;x<6;x++)if((x+y)%6<4)tg.fillRect(x,y,1,1);
    g.save();g.globalCompositeOperation='source-atop';g.fillStyle=g.createPattern(tile,'repeat');
    const step=(bottom-top)/tiers;
    for(let k=1;k<=tiers;k++){
      const y0=top+step*(k-1),y1=y0+step*.55,half=W*(.10+.36*k/tiers)*.8;
      g.beginPath();g.moveTo(W/2,y0-1);g.quadraticCurveTo(W/2+half*.5,y0+step*.1,W/2+half,y1);
      g.quadraticCurveTo(W/2,y1-step*.18,W/2-half,y1);g.quadraticCurveTo(W/2-half*.5,y0+step*.1,W/2,y0-1);g.fill();
    }
    g.restore();
  }
  mountainPineSprites[key]=c;return c;
}
function drawMountainPine(t){
  if(!screenPointVisibleRaw(t.p,t.z,30))return;
  const img=mountainPineSprite(t.shade,(typeof isSnowGround==='function'?isSnowGround():State.season==='winter')),base=w2sRaw(t.p,t.z);
  const h=Math.max(8,U*State.view.scale*MOUNTAIN_PINE_SIZE*t.scale),w=h*.75;
  ctx.drawImage(img,base.x-w/2,base.y-h*.97,w,h);
}
// Ragged snow line: tongues of snow run down the gullies (star notches) and stop higher on the
// ridges, and every facet edge is broken into uneven teeth. Shared base vertices get the same
// height on both facets, so the line stays continuous around the peak.
const MOUNTAIN_SNOW_RAGGED={gully:.13,ridge:.06,teeth:.028,step:2.6};
function mountainSnowVertexV(f,i,n,k){
  const h=(biomeHash(f.id+':snowv:'+i)%1000)/1000,star=f.points&&n%2===0&&n>=8;
  const d=star?(i%2?-(MOUNTAIN_SNOW_RAGGED.gully*(.6+h*.8)):MOUNTAIN_SNOW_RAGGED.ridge*(.4+h)):(h-.5)*.16;
  return clamp(k+d,.12,.96);
}
function mountainSnowLine(f,i,n,k,len){
  const R=MOUNTAIN_SNOW_RAGGED,steps=Math.max(4,Math.round(len/R.step)),rnd=seedRand((State.seed^biomeHash(f.id+':snowl:'+i))>>>0);
  const v0=mountainSnowVertexV(f,i,n,k),v1=mountainSnowVertexV(f,(i+1)%n,n,k),ph=rnd()*6.28,line=[];
  for(let s=0;s<=steps;s++){
    const t=s/steps;let u=t,v=v0+(v1-v0)*t;
    if(s>0&&s<steps){
      // Uneven spacing and teeth, a slow swell and now and then a deeper tongue of snow.
      u=t+(rnd()-.5)*.6/steps;
      const r=rnd();
      v+=Math.sin(t*Math.PI*2.3+ph)*.025+(r<.2?-(.035+rnd()*.04):(rnd()-.5)*2*R.teeth);
      v=clamp(v,.1,.97);
    }
    line.push({u,v});
  }
  return line;
}
function mountainFacetPolygons(f,height=f.height||3.6){
  const base=f.unclippedPoints||f.points,n=base.length,apex={x:f.x,y:f.y,z:height},faces=[];
  const k=Math.min(1,mountainSnowZ()/height);
  const at=(a,b,u,v)=>{const e=mixWorld(a,b,u);return{x:e.x+(f.x-e.x)*v,y:e.y+(f.y-e.y)*v,z:height*v}};
  for(let i=0;i<n;i++){
    const a={...base[i],z:0},b={...base[(i+1)%n],z:0};
    const full=clipTerrainPolygon([a,b,apex]),cuts=[];
    for(let j=0;j<full.length;j++){
      const u=full[j],v=full[(j+1)%full.length];
      const onBorder=(Math.abs(u.x-v.x)<1e-7&&(Math.abs(u.x)<1e-7||Math.abs(u.x-WORLD)<1e-7))||(Math.abs(u.y-v.y)<1e-7&&(Math.abs(u.y)<1e-7||Math.abs(u.y-WORLD)<1e-7));
      if(onBorder&&Math.max(u.z,v.z)>1e-6)cuts.push([u,v,{...v,z:0},{...u,z:0}]);
    }
    if(k>=1){const rock=clipTerrainPolygon([a,b,apex]);faces.push({i,a,b,rock,snow:[],rockParts:rock.length>=3?[rock]:[],snowParts:[],cuts});continue}
    const line=mountainSnowLine(f,i,n,k,dist(a,b)),sl=line.map(q=>at(a,b,q.u,q.v)),rockParts=[],snowParts=[];
    // Convex pieces (triangles) for the 3D builder; whole outlines for the 2D painter.
    for(let s=0;s<sl.length-1;s++){
      const A=at(a,b,line[s].u,0),B=at(a,b,line[s+1].u,0);
      for(const tri of [[A,B,sl[s+1]],[A,sl[s+1],sl[s]]]){const c=clipTerrainPolygon(tri);if(c.length>=3)rockParts.push(c)}
      const c=clipTerrainPolygon([sl[s],sl[s+1],apex]);if(c.length>=3)snowParts.push({poly:c,s});
    }
    faces.push({i,a,b,rock:clipTerrainPolygon([a,b,...sl.slice().reverse()]),snow:clipTerrainPolygon([...sl,apex]),rockParts,snowParts,cuts});
  }
  return faces;
}
// Rock crags reusing the cliff look: a jagged cliff band at the foot of every facet with scree
// boulders on it and just outside the base, plus bare rock slabs high on the peak (over the snow).
const mountainCragCache=new Map(),MOUNTAIN_FOOT_CRAG_CHANCE=1;
function mountainCragLayout(f,height){
  const base=f.unclippedPoints||f.points,key=f.id+':'+State.seed+':'+height.toFixed(3)+':'+base.length;
  if(mountainCragCache.has(key))return mountainCragCache.get(key);
  const rnd=seedRand((State.seed^biomeHash(f.id+':crags'))>>>0),apex={x:f.x,y:f.y},out=[];
  const at=(a,b,u,v)=>{const e=mixWorld(a,b,u);return{x:e.x+(apex.x-e.x)*v,y:e.y+(apex.y-e.y)*v,z:height*v}};
  const inWorld=p=>p.x>=0&&p.x<=WORLD&&p.y>=0&&p.y<=WORLD;
  for(let i=0;i<base.length;i++){
    const a=base[i],b=base[(i+1)%base.length],len=dist(a,b),polys=[],rocks=[];
    // Foot cliff: jagged top edge, 7-16% of the height.
    // Convex pieces only (the 3D builder fans each polygon).
    // Foot cliff only on about a third of the facets, and only along part of the edge.
    const foot=rnd()<MOUNTAIN_FOOT_CRAG_CHANCE,vb=.05+rnd()*.06,steps=Math.max(5,Math.round(len/2)),tops=[],mids=[];
    const fu0=.1+rnd()*.25,fu1=.65+rnd()*.25,ph=rnd()*6.28;
    // Irregular crest: slow swell + uneven teeth (some deep notches), like the cliff borders.
    for(let s=0;s<=steps;s++){
      const t=s/steps,edge=Math.min(1,Math.min(t,1-t)*steps/1.5);
      const tooth=rnd()<.18?.35+rnd()*.25:(s%2?.75+rnd()*.5:1.05+rnd()*.55);
      tops.push(vb*(.25+.75*edge)*tooth*(1+.25*Math.sin(t*7+ph)));
      mids.push({u:(s+.5)/steps+(rnd()-.5)*.25/steps,v:.35+rnd()*.3});
    }
    // Faceted band: each step is split through a jittered inner point into triangles, so the
    // shades alternate like broken rock faces instead of one flat strip.
    if(foot)for(let s=0;s<steps;s++){
      const u0=fu0+(fu1-fu0)*s/steps,u1=fu0+(fu1-fu0)*(s+1)/steps,um=fu0+(fu1-fu0)*mids[s].u;
      const A=at(a,b,u0,0),B=at(a,b,u1,0),C=at(a,b,u1,tops[s+1]),D=at(a,b,u0,tops[s]);
      const M=at(a,b,um,Math.min(tops[s],tops[s+1])*mids[s].v);
      polys.push([A,B,M],[B,C,M],[C,D,M],[D,A,M]);
    }
    // Summit slab: a narrowed patch high on the facet, on most facets.
    let summit=false;
    if(rnd()<.7){
      summit=true;
      const v0=.55+rnd()*.15,v1=Math.min(.94,v0+.16+rnd()*.14),u0=.12+rnd()*.2,u1=.88-rnd()*.2;
      // Irregular slab: 9-12 ring points on a noisy ellipse, fanned from an off-centre point.
      const cu=(u0+u1)/2,cv=(v0+v1)/2,ru=(u1-u0)/2,rv=(v1-v0)/2,m=9+Math.floor(rnd()*4),ring=[],rot=rnd()*6.28;
      for(let k=0;k<m;k++){
        const ang=rot+k/m*Math.PI*2+(rnd()-.5)*.35,r=k%2?.55+rnd()*.3:.85+rnd()*.3;
        ring.push(at(a,b,clamp(cu+Math.cos(ang)*ru*r,.03,.97),clamp(cv+Math.sin(ang)*rv*r,.02,.97)));
      }
      const c=at(a,b,cu+(rnd()-.5)*ru*.4,cv+(rnd()-.5)*rv*.4);
      for(let k=0;k<ring.length;k++)polys.push([c,ring[k],ring[(k+1)%ring.length]]);
    }
    const scale=clamp(Math.sqrt(f.rx*f.ry)/12,1,2.6);
    // Scree on the foot band and spilling past the base edge.
    const n=foot?Math.max(3,Math.round(len*.6)):(rnd()<.4?1+Math.floor(rnd()*2):0);
    for(let k=0;k<n;k++){
      const u=foot?fu0+(fu1-fu0)*(k+rnd())/n:.15+rnd()*.7,v=rnd()<.5?-rnd()*.04:rnd()*vb;
      const p=at(a,b,u,v),z=Math.max(0,p.z);
      if(inWorld(p))rocks.push({p:{x:p.x,y:p.y},z,size:(.22+rnd()*.4)*scale,height:(.16+rnd()*.42)*scale,seed:Math.floor(rnd()*0xffffffff)});
    }
    // A few boulders on the summit slab.
    if(summit)for(let k=0;k<3;k++){
      const p=at(a,b,.3+rnd()*.4,.6+rnd()*.25);
      if(inWorld(p))rocks.push({p:{x:p.x,y:p.y},z:p.z,size:(.18+rnd()*.25)*scale,height:(.14+rnd()*.3)*scale,seed:Math.floor(rnd()*0xffffffff)});
    }
    out.push({i,polys,rocks});
  }
  mountainCragCache.set(key,out);return out;
}
// Same low-poly boulder as drawLowPolyRock, as 3D faces for the WebGL builder.
function mountainRockFaces(r){
  const rnd=seedRand(r.seed>>>0),n=5+Math.floor(rnd()*2),rot=rnd()*Math.PI*2,base=[],top=[];
  const sx=r.size*(.72+rnd()*.42),sy=r.size*(.55+rnd()*.36);
  for(let i=0;i<n;i++){
    const a=rot+i/n*Math.PI*2+(rnd()-.5)*.16,rr=.74+rnd()*.28,q={x:r.p.x+Math.cos(a)*sx*rr,y:r.p.y+Math.sin(a)*sy*rr};
    const shrink=.46+rnd()*.18;
    base.push({...q,z:r.z-.05});top.push({x:r.p.x+(q.x-r.p.x)*shrink,y:r.p.y+(q.y-r.p.y)*shrink,z:r.z+r.height*(.76+rnd()*.22)});
  }
  const sides=['#5e6263','#727677','#505455','#838787'],faces=[];
  for(let i=0;i<n;i++){const j=(i+1)%n;faces.push({poly:[base[i],base[j],top[j],top[i]],color:sides[(i+r.seed)%4]})}
  faces.push({poly:top,color:'#8a8e8d',top:true});
  return faces;
}
function drawRaisedFan(f,height){
  const faces=[];
  const plan=typeof isPlanView==='function'&&isPlanView(),pines=f.height?mountainPineLayout(f):[];
  const crags=f.height?mountainCragLayout(f,height):[],winterGround=typeof isSnowGround==='function'?isSnowGround():State.season==='winter';
  // Fraction of this peak's height where the map-wide snow line falls (1 = no snow).
  const project=poly=>poly.map(p=>w2sRaw(p,p.z));
  for(const q of mountainFacetPolygons(f,height)){
    const {i,a,b}=q,pa=w2s(a),pb=w2s(b);
    faces.push({rock:project(q.rock),snow:q.snow.length?project(q.snow):null,depth:(pa.y+pb.y)/2,i,
      color:mountainFaceColor(f,a,b,i),snowColor:mountainSnowColor(f,a,b,i)});
    for(const cut of q.cuts)faces.push({rock:project(cut),snow:null,depth:project(cut).reduce((s,p)=>s+p.y,0)/4,i:-1,color:'#514a40'});
  }
  faces.sort((a,b)=>a.depth-b.depth);
  // Pines go with their facet, so nearer facets (and their pines) cover farther ones.
  const byFacet=new Map();for(const t of pines){if(!byFacet.has(t.facet))byFacet.set(t.facet,[]);byFacet.get(t.facet).push(t)}
  for(const q of faces){
    pathPolygon(q.rock,q.color,'rgba(170,150,125,.35)',.8);
    if(q.snow)pathPolygon(q.snow,q.snowColor,'rgba(200,210,214,.45)',.8);
    const crag=q.i>=0&&f.height?crags[q.i]:null;
    if(crag){
      for(const poly of crag.polys){const sp=projectClippedTerrain(poly);if(sp.length>=3)drawSteepSlopeSurface(sp,false)}
      if(!plan)for(const r of crag.rocks.slice().sort((a,b)=>w2sRaw(a.p,a.z).y-w2sRaw(b.p,b.z).y))drawLowPolyRock(r.p,r.z,r.size,r.height,r.seed,winterGround);
    }
    if(plan||!forestTreeSpritesReady)continue;
    for(const t of (byFacet.get(q.i)||[]).sort((a,b)=>w2sRaw(a.p,a.z).y-w2sRaw(b.p,b.z).y))drawMountainPine(t);
  }
}
const FOREST_TREE_ASSETS=[
  './src/assets/forest/tree_01_tonda.svg',
  './src/assets/forest/tree_02_affusolata.svg',
  './src/assets/forest/tree_03_conica.svg',
  './src/assets/forest/tree_04_ombrello.svg',
  './src/assets/forest/tree_05_goccia.svg',
  './src/assets/forest/tree_06_stratificata.svg',
  './src/assets/forest/tree_07_asimmetrica.svg'
];
const FOREST_CANOPY_PALETTES={
  summer:['#355f2f','#3f6b35','#49783b','#557f43','#628b4c'],
  // Six successive autumn tones; summer's five greens remain unchanged at day 1.
  autumn:['#98ac43','#d3c84a','#edbc3d','#df8a32','#bb4834','#76513a']
};
const forestTreeSprites={summer:[],autumn:[],winter:[],blizzard:[],spring:[]};
let forestTreeSpritesReady=false;
// Calendar-driven, deterministic foliage: September 1 = 0, November 30 = 90.
// Outside that range, a forced DEV autumn shows a mid-season preview.
function autumnFoliageStep(){
  if(State.season!=='autumn')return -1;
  const d=calendarDateFromDay();
  if(d.month<8||d.month>10)return 45;
  return (d.month===8?0:d.month===9?30:61)+d.day-1;
}
function autumnFoliageStage(tree){
  const progress=Math.max(0,Math.min(1,autumnFoliageStep()/90));
  const seed=(Number(State.seed)||0)*.019;
  const hash=n=>{const v=Math.sin(tree.p.x*n+tree.p.y*(n+101.13)+seed)*43758.5453123;return v-Math.floor(v)};
  // Offset the timing by up to ~15 days: neighbouring trees are not synchronized.
  const local=Math.max(0,Math.min(1,progress+(hash(12.9898)-.5)*.32));
  return Math.min(FOREST_CANOPY_PALETTES.autumn.length,
    Math.floor(local*FOREST_CANOPY_PALETTES.autumn.length+hash(78.233)));
}
function buildForestSvg(source,canopyColor=null,canopyVisible=true){
  if(!canopyVisible)return source.replace(/fill="#3B5174"/gi,'fill="#3B5174" fill-opacity="0"');
  return source.replace(/fill="#3B5174"/gi,`fill="${canopyColor}" fill-opacity="0.8"`);
}
// Secondary branches, shown only while the crown is off (leafless winter): a seeded fan of tapered
// limbs grown from the trunk top inside the crown silhouette, so snow can settle across the whole
// tree and not only on the trunk forks.
function forestWinterBranchesSvg(source,shape){
  const m=source.match(/<path d="([^"]+)"[^>]*fill="#3B5174"/i);if(!m)return'';
  const crown=new Path2D(m[1]),g=document.createElement('canvas').getContext('2d');
  let x0=1024,x1=0,y0=1024,y1=0;
  for(let y=0;y<1024;y+=16)for(let x=0;x<1024;x+=16)if(g.isPointInPath(crown,x,y)){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  if(x1<=x0)return'';
  const rnd=seedRand(0x2b1d16+shape*7919),H=y1-y0,W=x1-x0,inside=(x,y)=>g.isPointInPath(crown,x,y);
  const parts=[];
  const grow=(x,y,ang,len,wd,depth)=>{
    // Shorten the limb until its tip stays inside the crown.
    let ex,ey;for(let k=0;k<6;k++){ex=x+Math.cos(ang)*len;ey=y+Math.sin(ang)*len;if(inside(ex,ey))break;len*=.75}
    const mx=(x+ex)/2+Math.cos(ang+Math.PI/2)*len*(rnd()-.5)*.25,my=(y+ey)/2+Math.sin(ang+Math.PI/2)*len*(rnd()-.5)*.25;
    parts.push(`<path d="M${x.toFixed(1)} ${y.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="#2B1D16" stroke-width="${wd.toFixed(1)}" stroke-linecap="round" fill="none"/>`);
    if(depth<=0||wd<4)return;
    const n=depth>1?2:2+(rnd()<.4?1:0);
    for(let i=0;i<n;i++){
      const spread=(i/(n-1||1)-.5)*1.1+(rnd()-.5)*.35;
      // Children lean back towards the vertical: limbs reach up, not sideways.
      const a=ang+spread,up=-Math.PI/2,next=a+(up-a)*.18;
      const t=.55+rnd()*.4;
      grow(x+(ex-x)*t,y+(ey-y)*t,next,len*(.55+rnd()*.15),wd*.62,depth-1);
    }
  };
  const sx=(x0+x1)/2,sy=y0+H*.78,limbs=Math.max(4,Math.round(W/150));
  for(let i=0;i<limbs;i++){
    const a=-Math.PI/2+((i/(limbs-1))-.5)*2.2+(rnd()-.5)*.2;
    grow(sx+(rnd()-.5)*W*.06,sy,a,H*(.34+rnd()*.1),20+rnd()*6,3);
  }
  return parts.join('');
}
function buildForestWinterSvg(source,shape){
  return buildForestSvg(source,null,false).replace('</svg>',forestWinterBranchesSvg(source,shape)+'</svg>');
}
async function loadForestTreeSprites(){
  try{
    const sources=await Promise.all(FOREST_TREE_ASSETS.map(path=>fetch(path+'?v=bark1').then(r=>{
      if(!r.ok)throw new Error('Forest SVG '+r.status+' '+path);
      return r.text();
    })));
    const jobs=[];
    const makeSprite=(season,shape,colorIndex,svg)=>{
      const img=new Image();
      if(!forestTreeSprites[season][shape])forestTreeSprites[season][shape]=[];
      forestTreeSprites[season][shape][colorIndex]=img;
      jobs.push(new Promise((resolve,reject)=>{
        img.onload=resolve;
        img.onerror=reject;
        img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
      }));
    };
    for(let shape=0;shape<sources.length;shape++){
      for(const season of ['summer','autumn']){
        const palette=FOREST_CANOPY_PALETTES[season];
        for(let color=0;color<palette.length;color++){
          makeSprite(season,shape,color,buildForestSvg(sources[shape],palette[color],true));
        }
      }
      // Leafless winter trees carry the secondary branches; blizzard adds the snow retino on them.
      const bare=buildForestWinterSvg(sources[shape],shape);
      makeSprite('winter',shape,0,bare);
      makeSprite('blizzard',shape,0,bare);
      // Flowering canopy (for about a third of the trees in spring): summer green, then blossoms.
      makeSprite('spring',shape,0,buildForestSvg(sources[shape],FOREST_CANOPY_PALETTES.summer[2],true));
    }
    await Promise.all(jobs);
    forestTreeSprites.blizzard.forEach(set=>{if(set?.[0])set[0]=snowCapSprite(set[0])});
    if(typeof paintSpringBlossoms==='function')for(let shape=0;shape<sources.length;shape++){
      const img=forestTreeSprites.spring[shape]?.[0];
      if(img&&img.naturalWidth)forestTreeSprites.spring[shape]=Array.from({length:SPRING_VARIANTS},(_,v)=>paintSpringBlossoms(img,shape,0.6,v));
    }
    forestTreeSpritesReady=true;
    invalidateSceneCache('landscape');
    if(typeof draw==='function')draw();
  }catch(err){
    console.warn('Forest SVG load failed',err);
  }
}
loadForestTreeSprites();

function drawTree(tree){
  if(!forestTreeSpritesReady||!screenPointVisibleRaw(tree.p,tree.z||0,44))return false;
  const look=(typeof foliageLook==='function'?foliageLook():State.season==='autumn'?'autumn':State.season==='winter'?'winter':'summer'),season=look==='bare'?'winter':look;
  const stage=season==='autumn'?autumnFoliageStage(tree):0;
  const bare=treesBare();
  const flower=!bare&&State.season==='spring'&&springForestTreeKept(tree);
  const img=bare?forestTreeSprites.winter?.[tree.shapeIndex]?.[0]:flower?forestTreeSprites.spring?.[tree.shapeIndex]?.[springTreeVariant(tree)]:season==='autumn'&&stage>0
    ? forestTreeSprites.autumn?.[tree.shapeIndex]?.[stage-1]
    : forestTreeSprites[season==='autumn'?'summer':season]?.[tree.shapeIndex]?.[season==='winter'||season==='blizzard'?0:tree.colorIndex];
  if(!img)return false;
  const base=w2sRaw(tree.p,tree.z||0);
  const size=Math.max(10,U*State.view.scale*2.25*tree.scale);
  ctx.save();
  if(tree.flip){
    ctx.translate(base.x,0);
    ctx.scale(-1,1);
    ctx.drawImage(img,-size*.5,base.y-size*.94,size,size);
  }else{
    ctx.drawImage(img,base.x-size*.5,base.y-size*.94,size,size);
  }
  ctx.restore();return true;
}
const forestGroundPatternCanvases={};
const forestGroundPatternsByContext=new WeakMap();
// Meadow flowers start in March, not on the bare late-February thaw.
// Calendar date for the spring look; without the game calendar (lab pages) it reads as June.
function springCalendar(){return typeof calendarDateFromDay==='function'?calendarDateFromDay():{month:5,day:1}}
// Early March: the tree canopies stay off (bare trunks) until 8 March, then grow back.
function treesBare(){
  if(typeof State==='undefined'||State.seasonOverride)return false;
  const c=springCalendar();
  return c.month===2&&c.day<=7;
}
function springFlowersOn(){return State.season==='spring'&&springCalendar().month>=2}
// Undergrowth key: winter is snow; the FIRST spring month (March) keeps a bare brown floor
// that greens from the SECOND month on; every other green season uses the summer undergrowth.
// Winter: snow only while main's winterPhase says so; the bare winter floor and the thaw are brown.
function forestGroundKey(){
  if(State.season==='winter')return(typeof isSnowGround==='function'&&isSnowGround())?'winter':'brown';
  if(State.season==='spring'&&springCalendar().month===2)return'brown';
  return'green';
}
function getForestGroundPattern(){
  const key=forestGroundKey();
  if(!forestGroundPatternCanvases[key]){
    const off=document.createElement('canvas');
    off.width=72;off.height=72;
    const p=off.getContext('2d');
    const winter=key==='winter',brown=key==='brown';
    p.fillStyle=winter?'#dfe5e0':brown?'#3d2f20':'#1d3218';
    p.fillRect(0,0,72,72);
    const rnd=seedRand(winter?0x72a4c8e1:brown?0x5b3e2a17:0x4f6a3b21);
    for(let i=0;i<110;i++){
      const x=rnd()*72,y=rnd()*72,rx=1.5+rnd()*5.5,ry=.8+rnd()*3.2;
      p.fillStyle=winter
        ?(rnd()>.52?'rgba(255,255,255,.25)':'rgba(153,164,157,.16)')
        :brown?(rnd()>.52?'rgba(112,82,50,.32)':'rgba(30,20,12,.26)')
        :(rnd()>.52?'rgba(53,88,39,.30)':'rgba(10,25,10,.24)');
      p.beginPath();p.ellipse(x,y,rx,ry,rnd()*Math.PI,0,Math.PI*2);p.fill();
    }
    for(let i=0;i<90;i++){
      const x=rnd()*72,y=rnd()*72,r=.35+rnd()*.85;
      p.fillStyle=winter
        ?(rnd()>.5?'rgba(255,255,255,.28)':'rgba(125,138,130,.14)')
        :brown?(rnd()>.5?'rgba(150,112,64,.16)':'rgba(20,13,8,.22)')
        :(rnd()>.5?'rgba(98,124,69,.13)':'rgba(6,17,7,.20)');
      p.beginPath();p.arc(x,y,r,0,Math.PI*2);p.fill();
    }
    forestGroundPatternCanvases[key]=off;
  }
  let patterns=forestGroundPatternsByContext.get(ctx);
  if(!patterns){patterns={};forestGroundPatternsByContext.set(ctx,patterns)}
  if(!patterns[key])patterns[key]=ctx.createPattern(forestGroundPatternCanvases[key],'repeat');
  return patterns[key];
}
function forestGroundLayout(f){
  ensureLandscapeRenderCaches();
  if(forestGroundLayoutCache.has(f.id))return forestGroundLayoutCache.get(f.id);
  const pts=forestRaggedOutline(f).map(p=>({x:p.x,y:p.y,z:0}));
  forestGroundLayoutCache.set(f.id,pts);return pts;
}
// ---------- Ragged woodland margin (ground texture only; trees and gameplay keep f.points).
// The undergrowth does not end on the forest polygon: its edge winds in and out with an
// irregular profile (noise along the perimeter, uneven spacing, occasional deep tongues
// and notches), the same language as the cliff borders.
const FOREST_RAGGED={out:.95,in:.45,step:.32};
function forestRaggedOutline(f){
  const src=f.points||[],n=src.length;if(n<3)return src.slice();
  let area=0;for(let i=0;i<n;i++){const a=src[i],b=src[(i+1)%n];area+=a.x*b.y-b.x*a.y}
  const sign=area>0?1:-1,rnd=seedRand((State.seed^biomeHash(f.id+'|ragged-edge'))>>>0);
  const normal=i=>{const a=src[i],b=src[(i+1)%n],L=dist(a,b)||1;return{x:sign*(b.y-a.y)/L,y:-sign*(b.x-a.x)/L}};
  let perim=0;for(let i=0;i<n;i++)perim+=dist(src[i],src[(i+1)%n]);
  // Periodic noise along the perimeter: integer cycles so the outline closes seamlessly.
  const oct=[[Math.max(2,Math.round(perim/9)),.5],[Math.max(3,Math.round(perim/3.8)),.3],[Math.max(5,Math.round(perim/1.6)),.2]].map(([c,w])=>({c,w,ph:rnd()*6.283}));
  const out=[];let s=0;
  for(let i=0;i<n;i++){
    const a=src[i],b=src[(i+1)%n],L=dist(a,b),nm=normal(i),np=normal((i-1+n)%n);
    const steps=Math.max(1,Math.round(L/(FOREST_RAGGED.step*(.6+rnd()*.8))));
    for(let k=0;k<steps;k++){
      const t=k/steps,p=mixWorld(a,b,t);
      // At the shared vertex blend both edge normals so convex corners do not tear.
      let nx=nm.x,ny=nm.y;if(k===0){nx=(nm.x+np.x)/2;ny=(nm.y+np.y)/2;const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l}
      const x=(s+L*t)/perim*Math.PI*2;
      let v=0;for(const o of oct)v+=o.w*Math.sin(x*o.c+o.ph);
      v+=(rnd()-.5)*.45;
      if(rnd()<.06)v+=.8+rnd()*.6;        // a tongue of undergrowth reaching out
      if(rnd()<.05)v-=.7+rnd()*.5;        // a grassy notch biting in
      const d=v>=0?v*FOREST_RAGGED.out:v*FOREST_RAGGED.in*2;
      out.push({x:p.x+nx*d,y:p.y+ny*d,o:d});
    }
    s+=L;
  }
  return out;
}
// Grass tufts and stones scattered just outside the ragged woodland margin (texture).
function drawForestEdgeScatter(f){
  if(landscapeDetailTier()===0)return;
  const edge=forestGroundLayout(f);if(edge.length<3)return;
  const winter=(typeof isSnowGround==='function'?isSnowGround():State.season==='winter');
  const rnd=seedRand((State.seed^biomeHash(f.id+'|edge-scatter'))>>>0),c={x:0,y:0};
  for(const p of edge){c.x+=p.x;c.y+=p.y}c.x/=edge.length;c.y/=edge.length;
  const tufts=[];
  for(let i=0;i<edge.length;i++){
    const r=rnd(),p=edge[i];
    if(r>.42)continue;
    const d=cliffOutDir(c,p),o=.12+rnd()*.55,q={x:p.x+d.x*o,y:p.y+d.y*o};
    if(q.x<0||q.y<0||q.x>WORLD||q.y>WORLD)continue;
    if(rnd()<.18&&!winter)drawLowPolyRock(q,terrainElevation(q),.08+rnd()*.1,.05+rnd()*.08,Math.floor(rnd()*0xffffffff),winter);
    else tufts.push({p:q,z:terrainElevation(q),s:.6+rnd()*.7});
  }
  cliffTufts(tufts,winter);
}
// Upright bushes along the woodland margin (3D billboards, settlement-world3d.js), mostly on
// the outer tongues. Deterministic; skips water, cliffs, structures and other forests' trees.
let forestEdgeBushCache=null;
function forestEdgeBushLayout(){
  const key=[State.seed,(State.environment||[]).length,(State.structures||[]).length,reliefBandRevision].join('|');
  if(forestEdgeBushCache?.key===key)return forestEdgeBushCache.list;
  const list=[],water=(State.environment||[]).filter(f=>['sea','pond','river','stream','marsh'].includes(f.type));
  const blocked=p=>p.x<1||p.y<1||p.x>WORLD-1||p.y>WORLD-1||terrainSlopeKind(p)==='steep'||
    water.some(f=>{try{return environmentContains(f,p,.4)}catch{return false}})||
    (State.structures||[]).some(s=>Number.isFinite(s.x)?Math.hypot(s.x-p.x,s.y-p.y)<2.2:(s.a&&s.b&&pointSegmentDistance(p,s.a,s.b)<1.4));
  for(const f of State.environment||[]){
    if(f.type!=='forest')continue;
    const edge=forestGroundLayout(f),rnd=seedRand((State.seed^biomeHash(f.id+'|edge-bush'))>>>0);
    let gap=0;
    for(let i=0;i<edge.length;i++){
      const p=edge[i];gap+=FOREST_RAGGED.step;
      // Bushes cluster on outward tongues, sparser elsewhere: about one every 2.5-4U.
      if(gap<(p.o>.35?1.6:3.2)+rnd()*1.2)continue;
      gap=0;
      const q={x:p.x+(rnd()-.5)*.4,y:p.y+(rnd()-.5)*.4};
      const width=.8+rnd()*.7,scale=.75+rnd()*.35,shape=Math.floor(rnd()*7),flip=rnd()<.5;
      if(blocked(q))continue;
      list.push({p:q,z:terrainElevation(q),width,scale,shape,flip});
    }
  }
  forestEdgeBushCache={key,list};return list;
}
// Many holes: a clip per hole costs seconds on a wood crossed by main roads (hundreds of groove
// pieces). Such a wood is painted whole on a layer of the same resolution, all its holes are erased
// in one fill, and the layer goes onto the ground.
const FOREST_LAYER_HOLES=24;
let forestLayer=null;
function forestLayerContext(){
  const w=ctx.canvas?.width,h=ctx.canvas?.height;
  if(!w||!h||typeof ctx.getTransform!=='function')return null;
  if(!forestLayer)forestLayer=document.createElement('canvas');
  if(forestLayer.width!==w||forestLayer.height!==h){forestLayer.width=w;forestLayer.height=h}
  const g=forestLayer.getContext('2d');if(!g)return null;
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,w,h);
  g.setTransform(ctx.getTransform());
  return g;
}
function releaseForestLayer(){if(forestLayer){forestLayer.width=forestLayer.height=0;forestLayer=null}}
// Union of the holes: every ring wound the same way, so overlapping pieces never cancel out.
function eraseForestHoles(g,holes){
  g.globalCompositeOperation='destination-out';g.fillStyle='#000';g.beginPath();
  for(const hole of holes){
    let area=0;for(let i=0,j=hole.length-1;i<hole.length;j=i++)area+=hole[j].x*hole[i].y-hole[i].x*hole[j].y;
    (area<0?hole.slice().reverse():hole).forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath();
  }
  g.fill('nonzero');
}
// `hulls`: forestReliefHulls() for this view, shared by every forest of one drawEnvironment().
function drawForestGround(f,hulls=null){
  const layout=forestGroundLayout(f),pts=layout.map(p=>w2sRaw(p,p.z));
  if(!pts.length||!screenPolygonVisible(pts,72))return;
  // Holes (clearings, banks, grooves), those in view.
  const holes=(f.holes||[]).map(h=>h.map(p=>w2sRaw(p,0))),open=holes.filter(h=>screenPolygonVisible(h,8));
  const target=ctx,layer=open.length>=FOREST_LAYER_HOLES?forestLayerContext():null;
  if(layer)ctx=layer;
  try{
  ctx.save();
  const world=[
    w2sRaw({x:0,y:0},terrainElevation({x:0,y:0})),
    w2sRaw({x:WORLD,y:0},terrainElevation({x:WORLD,y:0})),
    w2sRaw({x:WORLD,y:WORLD},terrainElevation({x:WORLD,y:WORLD})),
    w2sRaw({x:0,y:WORLD},terrainElevation({x:0,y:WORLD}))
  ];
  ctx.beginPath();
  world.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
  ctx.closePath();
  ctx.clip();
  for(const hull of hulls||forestReliefHulls()){ctx.beginPath();ctx.rect(-1e5,-1e5,2e5,2e5);hull.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.clip('evenodd')}
  // A few holes: each one is cut out with an even-odd clip against a covering rectangle;
  // successive clips intersect, so overlapping holes stay open.
  if(!layer)for(const hole of open){
    ctx.beginPath();ctx.rect(-1e5,-1e5,2e5,2e5);
    hole.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();
    ctx.clip('evenodd');
  }
  ctx.beginPath();
  pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
  ctx.closePath();
  ctx.fillStyle=getForestGroundPattern()||((typeof isSnowGround==='function'?isSnowGround():State.season==='winter')?'#dfe5e0':'#1d3218');
  ctx.fill();
  ctx.strokeStyle=(k=>k==='winter'?'rgba(126,139,130,.45)':k==='brown'?'rgba(120,95,58,.52)':'rgba(82,116,59,.58)')(forestGroundKey());
  ctx.lineWidth=.8;
  ctx.stroke();
  // Clearing outlines (not grooves or banks) read as the woodland edge.
  for(const hole of holes.slice(0,f.clearings||0)){
    ctx.beginPath();hole.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.stroke();
  }
  ctx.restore();
  if(layer)eraseForestHoles(layer,open);
  }finally{ctx=target}
  if(layer){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(forestLayer,0,0);ctx.restore()}
  drawForestEdgeScatter(f);
}
// Holes (clearings, grooves) change the layout: key it by their count, not just the id.
function forestLayoutKey(f){return f.id+':'+(f.holes?.length||0)}
function clearForestLayoutCache(){forestTreeLayoutCache.clear();forestGroundLayoutCache.clear();forestShrubLayoutCache.clear()}
// A groove only removes the trees and bushes inside it: every attribute comes from the grid cell, so
// the layouts for the new holes are the present ones filtered. Call it before the holes are added.
function trimForestLayouts(f,cut){
  const from=forestLayoutKey(f),to=f.id+':'+((f.holes?.length||0)+cut.length),hole={holes:cut};
  for(const cache of [forestTreeLayoutCache,forestShrubLayoutCache]){
    const list=cache.get(from);if(!list)continue;
    cache.delete(from);cache.set(to,list.filter(t=>!forestHoleAt(hole,t.p)));
  }
}
// Continuous woodland: a jittered grid over the map with fixed per-cell attributes, filtered by
// containment, so carving a groove removes only the trees inside it instead of reshuffling all.
const CONTINUOUS_FOREST_SPACING=4.4/Math.sqrt(2.5*1.3); // 1.3x the trees of the previous grid
function continuousForestTrees(f,bounds=null){
  const rnd=seedRand((State.seed^biomeHash(f.id))>>>0),n=Math.ceil(WORLD/CONTINUOUS_FOREST_SPACING),trees=[];
  for(let iy=0;iy<n;iy++)for(let ix=0;ix<n;ix++){
    // Jitter inside the cell keeps neighbours at least 0.44 cells (>1U) apart.
    const p={x:(ix+.22+rnd()*.56)*CONTINUOUS_FOREST_SPACING,y:(iy+.22+rnd()*.56)*CONTINUOUS_FOREST_SPACING};
    const tree={p,shapeIndex:Math.floor(rnd()*FOREST_TREE_ASSETS.length),colorIndex:Math.floor(rnd()*FOREST_CANOPY_PALETTES.summer.length),flip:rnd()<.5,scale:.8+rnd()*.4};
    if(bounds&&(p.x<bounds.minX||p.x>bounds.maxX||p.y<bounds.minY||p.y>bounds.maxY))continue;
    if(p.x<0||p.x>WORLD||p.y<0||p.y>WORLD||!environmentContains(f,p))continue;
    const slope=terrainSlopeKind(p);
    if([-1.1,0,1.1].some(dx=>[-1.1,0,1.1].some(dy=>terrainSlopeKind({x:p.x+dx,y:p.y+dy})==='steep')))continue;
    tree.z=terrainElevation(p);tree.slope=slope;
    if(slope==='gentle'){const density=seedRand((Math.floor(p.x*100)*73856093^Math.floor(p.y*100)*19349663^State.seed)>>>0)();if(density>.72)continue;tree.scale*=.92;}
    trees.push(tree);
  }
  return trees;
}
function forestTreeLayout(f,bounds=null){
  // Array.map supplies an index as its second argument; only an explicit rectangle bounds a query.
  if(!bounds||typeof bounds!=='object'||!['minX','maxX','minY','maxY'].every(k=>Number.isFinite(bounds[k])))bounds=null;
  ensureLandscapeRenderCaches();
  const cacheKey=forestLayoutKey(f);
  if(forestTreeLayoutCache.has(cacheKey)){const trees=forestTreeLayoutCache.get(cacheKey);return bounds?trees.filter(t=>t.p.x>=bounds.minX&&t.p.x<=bounds.maxX&&t.p.y>=bounds.minY&&t.p.y<=bounds.maxY):trees;}
  // One area-based spacing for all woods, including tiny, narrow and clipped
  // isolated patches. No per-patch minimum or nominal-radius tree quota.
  // Placement only needs nearby canopies; consume the same RNG but defer distant terrain queries.
  if(bounds)return continuousForestTrees(f,bounds);
  const trees=continuousForestTrees(f);
  forestTreeLayoutCache.set(cacheKey,trees);return trees;
}
// Spring reads as a sparser, just-leafing wood: only about a third of the forest trees are
// drawn. Mountain pines live on their own layout (mountainPineLayout) and are never thinned.
// Deterministic per seed, so the same third stands in every spring and across 2D/3D paths.
function springForestTreeKept(tree){
  return (biomeHash('spring-thin|'+State.seed+'|'+Math.round(tree.p.x*16)+'|'+Math.round(tree.p.y*16))>>>0)%3===0;
}
function forestTreesForSeason(f,bounds=null){return forestTreeLayout(f,bounds)}
// Which of the SPRING_VARIANTS flowering layouts a tree uses (stable per tree, so it never shimmers).
function springTreeVariant(tree){
  return biomeHash('tv|'+State.seed+'|'+Math.round(tree.p.x*16)+'|'+Math.round(tree.p.y*16))%SPRING_VARIANTS;
}
// Real bush sprites, independently seeded and counted from the tree grid.
const FOREST_SHRUB_SPACING=7.5/Math.SQRT2; // twice the undergrowth bushes
function forestShrubLayout(f){
  ensureLandscapeRenderCaches();const key=forestLayoutKey(f);
  if(forestShrubLayoutCache.has(key))return forestShrubLayoutCache.get(key);
  const rnd=seedRand((State.seed^biomeHash(f.id+'|shrubs'))>>>0),shrubs=[],n=Math.ceil(WORLD/FOREST_SHRUB_SPACING);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const p={x:(x+.15+rnd()*.7)*FOREST_SHRUB_SPACING,y:(y+.15+rnd()*.7)*FOREST_SHRUB_SPACING};
    const shrub={p,width:1.6+rnd()*.7,scale:.85+rnd()*.3,shape:Math.floor(rnd()*7),shrub:true};
    if(p.x>WORLD||p.y>WORLD||!environmentContains(f,p))continue;
    const r=shrub.width/2;
    if([-r,0,r].some(dx=>[-r,0,r].some(dy=>terrainSlopeKind({x:p.x+dx,y:p.y+dy})==='steep')))continue;
    shrub.visualScale=.45+.10*seedRand(biomeHash(State.seed+'|'+f.id+'|'+x+'|'+y+'|size'))();
    shrub.z=terrainElevation(p);shrub.flip=!!(biomeHash(State.seed+'|'+f.id+'|'+x+'|'+y)&1);shrubs.push(shrub);
  }
  forestShrubLayoutCache.set(key,shrubs);return shrubs;
}
function drawForestShrub(shrub){
  if(!forestTreeSpritesReady)return false; // 3D ground bake uses upright billboards instead.
  const season=typeof bushSeasonKey==='function'?bushSeasonKey():(State.season==='autumn'?'autumn':State.season==='winter'?'winter':'summer');
  const img=typeof boundaryBushSprites!=='undefined'?((season==='spring'?springBushImg(shrub.shape,shrub.p):boundaryBushSprites[season]?.[shrub.shape])||boundaryBushSprites.summer?.[shrub.shape]):null;
  if(!img)return false;
  const base=w2sRaw(shrub.p,shrub.z),width=shrub.width*(shrub.visualScale??1)*U*State.view.scale,height=width*580/920*shrub.scale;
  ctx.save();ctx.translate(base.x,base.y);if(shrub.flip)ctx.scale(-1,1);ctx.drawImage(img,-width/2,-height*.97,width,height);ctx.restore();return true;
}
function forestLikelyVisible(f,pad=100){
  const p={x:Number(f.x)||0,y:Number(f.y)||0},z=terrainElevation(p),s=w2sRaw(p,z),r=wrap.getBoundingClientRect();
  const extent=Math.hypot(f.rx||5,f.ry||4)*1.4*U*State.view.scale*1.55+pad+staticCullOverscan();
  return s.x>=-extent&&s.y>=-extent&&s.x<=r.width+extent&&s.y<=r.height+extent;
}
// `occluders`: forestTreeOccluders() for this view, shared by every forest of one drawEnvironment().
function drawForestMask(f,occluders=null){
  // Without sprites (the WebGL ground bake) neither trees nor shrubs paint anything.
  if(!forestTreeSpritesReady||!forestLikelyVisible(f))return;
  const tier=landscapeDetailTier();
  const trees=[...forestTreesForSeason(f)
    .filter((_,i)=>tier===0?i%2===0:tier===1?i%4!==3:true)
    .filter(tree=>screenPointVisibleRaw(tree.p,tree.z,50)),...forestShrubLayout(f).filter(b=>screenPointVisibleRaw(b.p,b.z,30))]
    .slice()
    .sort((a,b)=>w2sRaw(a.p,a.z).y-w2sRaw(b.p,b.z).y);
  let drawn=0,shrubsDrawn=0;
  occluders=occluders||forestTreeOccluders();
  for(const tree of trees){
    const base=w2sRaw(tree.p,tree.z),depth=w2sRaw(tree.p,0).y,size=tree.shrub?tree.width*(tree.visualScale??1)*U*State.view.scale:Math.max(10,U*State.view.scale*2.25*tree.scale);
    ctx.save();
    for(const f of occluders){
      if(f.depth<=depth+.5||f.b.maxX<base.x-size/2||f.b.minX>base.x+size/2||f.b.maxY<base.y-size||f.b.minY>base.y)continue;
      ctx.beginPath();ctx.rect(-1e5,-1e5,2e5,2e5);f.poly.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.clip('evenodd');
    }
    if(tree.shrub){if(drawForestShrub(tree))shrubsDrawn++;}else if(drawTree(tree))drawn++;ctx.restore();
  }
  if(window.__conquerPerf){window.__conquerPerf.forestTrees=(window.__conquerPerf.forestTrees||0)+drawn;window.__conquerPerf.forestShrubs=(window.__conquerPerf.forestShrubs||0)+shrubsDrawn;}
}

function ellipseWorldPoints(f,n=28){
  const pts=[],ca=Math.cos(f.angle||0),sa=Math.sin(f.angle||0);
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2,x=Math.cos(a)*f.rx,y=Math.sin(a)*f.ry;pts.push({x:f.x+x*ca-y*sa,y:f.y+x*sa+y*ca})}
  return pts;
}
// Draw all water outlines before any water fill: shared interiors are covered by the union.
function lakeShoreBands(f){
  if(f.type!=='pond'||!['lake','marsh'].includes(f.waterBodyKind)&&State.biome!=='lake')return [];
  const marsh=f.waterBodyKind==='marsh',landWidth=marsh?1.1:2.8,wetWidth=marsh?.35:.65;
  return [f.points,...(f.holes||[])].filter(r=>r?.length>=3).flatMap(ring=>{
    const land=[],wet=[];
    for(let i=0;i<ring.length;i++){
      const a=ring[(i+ring.length-1)%ring.length],b=ring[(i+1)%ring.length],p=ring[i],L=Math.hypot(b.x-a.x,b.y-a.y)||1;
      let nx=-(b.y-a.y)/L,ny=(b.x-a.x)/L;
      if(!environmentContains(f,{x:p.x+nx*.8,y:p.y+ny*.8})){nx=-nx;ny=-ny;}
      land.push({x:p.x-nx*landWidth,y:p.y-ny*landWidth});wet.push({x:p.x+nx*wetWidth,y:p.y+ny*wetWidth});
    }
    const bands=[];
    for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length,a=ring[i],b=ring[j];
      if(a.x===b.x&&(a.x===0||a.x===WORLD)||a.y===b.y&&(a.y===0||a.y===WORLD))continue;
      const poly=clipTerrainPolygon([land[i],land[j],wet[j],wet[i]]);if(poly.length>=3)bands.push(poly);
    }
    return bands;
  });
}
// Beaches lie below relief: share this order between Canvas and the plan-view WebGL bake.
function drawShoreGround(features){
  if(!features.length)return;
  ctx.save();
  for(const f of features)for(const band of lakeShoreBands(f))pathPolygon(projectPath(band),f.waterBodyKind==='marsh'?MARSH_WATER.bank:'#b9ac82',null,0);
  if(features.some(f=>f.type==='sea'&&f.coastline))window.ConquerCoast?.drawGround(projectPath,(pts,c)=>pathPolygon(pts,c,null,0));
  ctx.restore();
}
function drawWaterLayer(features){
  if(!features.length)return;
  ctx.save();
  const body=(f,fill)=>{
    ctx.save();for(const hole of f.holes||[]){const ring=projectPath(hole);ctx.beginPath();ctx.rect(-1e5,-1e5,2e5,2e5);ring.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.clip('evenodd')}
    pathPolygon(projectPath(f.points),fill?f.fill:null,fill?null:f.edge,1.2);
    if(fill&&f.waterBodyKind==='marsh'){
      const ring=projectPath(f.points);ctx.beginPath();ring.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.clip();
      const b=environmentPolygonBounds(f.points),rnd=seedRand((State.seed^biomeHash(f.id+':algae'))>>>0);ctx.globalAlpha=.32;
      for(let y=b.minY+1;y<b.maxY;y+=4)for(let x=b.minX+1;x<b.maxX;x+=4){
        const c={x:x+(rnd()-.5)*3,y:y+(rnd()-.5)*3};if(rnd()>.42||!environmentContains(f,c))continue;
        const rx=.6+rnd()*1.1,ry=.4+rnd()*.7,patch=Array.from({length:9},(_,i)=>({x:c.x+Math.cos(i*Math.PI*2/9)*rx,y:c.y+Math.sin(i*Math.PI*2/9)*ry}));
        pathPolygon(projectPath(patch),MARSH_WATER.algae,null,0);
      }
    }
    ctx.restore();
  };
  const course=(f,fill)=>{
    const pts=f.points.map(p=>w2s(p));if(!pts.length)return;
    ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i].x,pts[i].y);
    ctx.strokeStyle=fill?f.fill:f.edge;ctx.lineWidth=fill?Math.max(1.4,f.width*U*State.view.scale*.72):Math.max(2,(f.width+.35)*U*State.view.scale*.72);ctx.stroke();
  };
  for(const fill of [false,true])for(const f of features){
    if(f.type==='river'||f.type==='stream')course(f,fill);else body(f,fill);
  }
  ctx.restore();
}
function drawEnvironment(){
  if(window.__conquerPerf){window.__conquerPerf.forestTrees=0;window.__conquerPerf.forestShrubs=0;}
  // Peaks overlap (main summits and their secondary ones): paint far to near, or by height in plan.
  const depth=f=>isPlanView()?(f.height||3.6):w2sRaw({x:f.x,y:f.y},0).y;
  const mountains=State.environment.filter(f=>f.type==='mountain').sort((a,b)=>depth(a)-depth(b));
  const ordered=[...State.environment.filter(f=>f.type!=='mountain'),...mountains];
  // Relief hulls/occluders depend only on the view: project them once per pass, not per forest.
  let hulls=null,occluders=null;
  for(const f of ordered){
    ctx.save();
    if(['stream','river','sea','pond'].includes(f.type)){
      // Water is rendered once below, as one connected layer.
    }else if(f.type==='forest'){
      if(!forestLikelyVisible(f)){ctx.restore();continue}
      drawForestGround(f,hulls||=forestReliefHulls());
    }else if(f.type==='mountain'){
      // Peaks are painted after the unified water layer, preserving occlusion.
    }else if(['hill','rough'].includes(f.type)){
      const pts=ellipseWorldPoints(f);pathPolygon(projectPath(pts),f.fill,f.edge,1.1);
      if(f.type==='hill'){
        const top=w2s({x:f.x,y:f.y},.65),front=w2s({x:f.x+.35*f.rx,y:f.y+.35*f.ry},0);
        ctx.strokeStyle='rgba(205,188,150,.20)';ctx.beginPath();ctx.moveTo(front.x,front.y);ctx.lineTo(top.x,top.y);ctx.stroke();
      }
    }
    ctx.restore();
  }
  releaseForestLayer();
  drawWaterLayer(State.environment.filter(f=>['river','stream','sea','pond'].includes(f.type)));
  if(forestTreeSpritesReady)for(const f of State.environment.filter(f=>f.type==='forest'))drawForestMask(f,occluders||=forestTreeOccluders());
  for(const f of mountains){pathPolygon(projectPath(f.points),f.fill,f.edge,1.2);drawRaisedFan(f,f.height||3.6);}
  drawWorldBorderMask();
}
// Hex territory maps: the 200U canvas beyond the inherited 50U-offset border is off-map.
// Painted into the ground (2D and the baked 3D ground texture) as dark, unexplored land.
function drawWorldBorderMask(){
  const shape=typeof localShape==='function'?localShape():null;if(!shape)return;
  const frame=projectPath([{x:-WORLD,y:-WORLD},{x:2*WORLD,y:-WORLD},{x:2*WORLD,y:2*WORLD},{x:-WORLD,y:2*WORLD}],0);
  const border=projectPath(shape.outer,0);
  ctx.save();ctx.beginPath();
  frame.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();
  border.slice().reverse().forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();
  ctx.fillStyle='#14160f';ctx.fill('evenodd');
  ctx.strokeStyle='rgba(222,206,170,.38)';ctx.lineWidth=Math.max(1,1.6*Math.min(2,State.view.scale||1));
  ctx.beginPath();border.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.stroke();
  ctx.restore();
}
function drawGrid(){
  if(State.view.scale<.34)return;ctx.save();ctx.strokeStyle='rgba(255,255,255,.045)';ctx.lineWidth=1;
  for(let i=0;i<=WORLD;i+=5){
    let a=w2s({x:i,y:0}),b=w2s({x:i,y:WORLD});ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    a=w2s({x:0,y:i});b=w2s({x:WORLD,y:i});ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  }ctx.restore();
  if(isPlanView())drawPlanSnapGrid();
}
// Plan view only: the placement snap lattice (GRID = 0.5U) over the buildable area, 1U lines brighter.
// w2sRaw ignores height in plan view, so straight lines stay exact on relief too.
function drawPlanSnapGrid(){
  const px=U*State.view.scale*GRID;if(px<6)return;
  ctx.save();ctx.lineWidth=1;
  const shape=localShape();
  if(shape){const pts=projectPath(shape.build);ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.clip()}
  for(let v=BUILD_MIN;v<=BUILD_MAX+1e-6;v+=GRID){
    const major=Math.abs(v-Math.round(v))<1e-6;
    if(!major&&px<10)continue;
    ctx.strokeStyle=major?'rgba(255,255,255,.10)':'rgba(255,255,255,.045)';
    let a=w2sRaw({x:v,y:BUILD_MIN}),b=w2sRaw({x:v,y:BUILD_MAX});ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    a=w2sRaw({x:BUILD_MIN,y:v});b=w2sRaw({x:BUILD_MAX,y:v});ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  }
  ctx.restore();
}
function drawBuildArea(){
  // The buildable-zone perimeter is a placement aid, not permanent landscape.
  // Include every construction tool used by the current Builder (including
  // industry sites and the bridge/moat crossing palette).
  if(!['well','tower','gate','civic','linear','industry','crossing','terraform'].includes(State.tool?.kind))return;
  const pts=projectPath(buildZoneOutline());
  ctx.save();ctx.fillStyle='rgba(224,138,60,.028)';pathPolygon(pts,'rgba(224,138,60,.028)',null);ctx.strokeStyle='rgba(224,138,60,.9)';ctx.lineWidth=2;ctx.setLineDash([8,7]);ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.stroke();ctx.setLineDash([]);
  const shape=localShape(),top=shape?shape.build.reduce((a,p)=>p.y<a.y?p:a):{x:BUILD_MIN,y:BUILD_MIN};
  const label=w2s(top);ctx.fillStyle='rgba(242,230,211,.72)';ctx.font='11px system-ui';
  ctx.fillText(shape?'BUILDABLE '+Math.round(shape.buildArea)+' U² · territorio esagonale':'BUILDABLE 100×100U',label.x+8,label.y+15);ctx.restore();
}
