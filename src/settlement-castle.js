'use strict';
// CONQUER settlement castle module — classic-script shared runtime.
function resize(){
  const r=wrap.getBoundingClientRect(),d=devicePixelRatio||1,w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));
  canvas.width=w;canvas.height=h;canvas.style.width=r.width+'px';canvas.style.height=r.height+'px';screenCtx.setTransform(d,0,0,d,0,0);
  if(weatherCanvas&&weatherCtx){weatherCanvas.width=w;weatherCanvas.height=h;weatherCanvas.style.width=r.width+'px';weatherCanvas.style.height=r.height+'px';weatherCtx.setTransform(d,0,0,d,0,0)}
  if(weatherCloudLayer)weatherCloudLayer.setAttribute('viewBox','0 0 '+r.width+' '+r.height);
  invalidateSceneCache();draw();clearWeatherOverlay();
}
function rotateViewPoint(p,turns=State.view.rotation||0){
  const q=((turns%4)+4)%4,c=WORLD/2,dx=p.x-c,dy=p.y-c;
  if(q===1)return{x:c-dy,y:c+dx};
  if(q===2)return{x:c-dx,y:c-dy};
  if(q===3)return{x:c+dy,y:c-dx};
  if(q===0)return{x:p.x,y:p.y};
  // Free camera rotation: `turns` may be fractional (quarter-turn units, 1/6 = 15°).
  const a=q*Math.PI/2,ca=Math.cos(a),sa=Math.sin(a);
  return{x:c+dx*ca-dy*sa,y:c+dx*sa+dy*ca};
}
function unrotateViewPoint(p,turns=State.view.rotation||0){return rotateViewPoint(p,-turns)}
const reliefBandCache=new Map();
let reliefBandSpatialCache=null;
function reliefLevels(){return State.relief?.hills?.flatMap(h=>h.levels||[])||[]}
let reliefBandRevision=0; // bumped with every band cache reset; keys view-space relief memos
function clearReliefBandCache(){reliefBandRevision++;reliefBandCache.clear();reliefBandSpatialCache=null;terrainElevationIndex=null;placementGroundZMemo=new WeakMap()}
function reliefLevelBelow(level){
  if(!(level?.z0>0))return null;
  for(const hill of State.relief?.hills||[]){
    if(!hill.levels?.includes(level))continue;
    return hill.levels.find(l=>l!==level&&l.z1===level.z0)||null;
  }
  return null;
}
function reliefEdgeBands(level){
  if(reliefBandCache.has(level.id))return reliefBandCache.get(level.id);
  const pts=level.top||[];if(pts.length<3)return[];
  const center=level.center||{
    x:pts.reduce((s,p)=>s+p.x,0)/pts.length,
    y:pts.reduce((s,p)=>s+p.y,0)/pts.length
  };
  const kinds=Array.isArray(level.edgeKinds)?level.edgeKinds:[];
  const edges=pts.map((a,i)=>{
    const b=pts[(i+1)%pts.length];
    const kind=kinds[i]==='steep'?'steep':'gentle';
    const width=kind==='steep'?(level.steepBase??.5):(level.gentleBase??2);
    return{a,b,kind,width};
  });
  // Procedural hills are polar/star-shaped. Build the lower edge by moving
  // each shared vertex radially outward. This keeps every slope ring ordered
  // and prevents miter spikes/self-intersections on concave organic outlines.
  // The foot of a slope must rest on the level below: where the upper level is inset
  // by less than its slope width, the slope is shortened (steeper) instead of
  // overhanging past the lower level's edge.
  const below=reliefLevelBelow(level),belowTop=below?.top?.length>=3?below.top:null;
  const outer=pts.map((vertex,i)=>{
    const prev=edges[(i-1+edges.length)%edges.length],next=edges[i];
    let width=(prev.width+next.width)*.5;
    const vx=vertex.x-center.x,vy=vertex.y-center.y,L=Math.hypot(vx,vy)||1,dx=vx/L,dy=vy/L;
    if(belowTop){
      const margin=.15,fits=t=>pointInPolygon({x:vertex.x+dx*(t+margin),y:vertex.y+dy*(t+margin)},belowTop);
      if(!fits(width)){
        let lo=0,hi=width;
        for(let k=0;k<12;k++){const mid=(lo+hi)/2;if(fits(mid))lo=mid;else hi=mid}
        width=Math.max(.12,lo);
      }
    }
    return{x:vertex.x+dx*width,y:vertex.y+dy*width};
  });
  const bands=edges.map((edge,i)=>{
    const oa=outer[i],ob=outer[(i+1)%outer.length];
    const poly=[oa,ob,edge.b,edge.a];
    return{levelId:level.id,index:i,kind:edge.kind,width:edge.width,z0:level.z0,z1:level.z1,a:edge.a,b:edge.b,oa,ob,poly,
      minX:Math.min(...poly.map(p=>p.x)),maxX:Math.max(...poly.map(p=>p.x)),
      minY:Math.min(...poly.map(p=>p.y)),maxY:Math.max(...poly.map(p=>p.y))};
  });
  reliefBandCache.set(level.id,bands);return bands;
}
function reliefBandAt(p){
  if(!reliefBandSpatialCache||reliefBandSpatialCache.relief!==State.relief){
    const cells=new Map(),size=8;
    for(const level of reliefLevels())for(const band of reliefEdgeBands(level)){
      for(let x=Math.floor(band.minX/size);x<=Math.floor(band.maxX/size);x++)
        for(let y=Math.floor(band.minY/size);y<=Math.floor(band.maxY/size);y++){
          const key=x*65536+y; // numeric cell key: |y| stays far below 32768
          if(!cells.has(key))cells.set(key,[]);
          cells.get(key).push(band);
        }
    }
    reliefBandSpatialCache={relief:State.relief,cells,size};
  }
  const {cells,size}=reliefBandSpatialCache;
  let gentle=null;
  for(const band of cells.get(Math.floor(p.x/size)*65536+Math.floor(p.y/size))||[]){
    if(p.x<band.minX||p.x>band.maxX||p.y<band.minY||p.y>band.maxY)continue;
    if(!pointInPolygon(p,band.poly))continue;
    if(band.kind==='steep')return band;
    gentle=band;
  }
  return gentle;
}
function terrainSlopeKind(p){
  const edited=window.ConquerTerraforming?.slopeAt(p);
  if(edited)return edited;
  // A Flat H0 cut overrides even a naturally sloped relief band.
  if(window.ConquerTerraforming?.isFlatAt(p))return null;
  return reliefBandAt(p)?.kind||null;
}
// A cliff is an impassable STEEP band, not just a large elevation delta.
// Gentle ascent remains traversable, including different H plateaux reached
// by a ramp. Sampling the segment prevents tunnelling through thin cliff bands.
const cliffSampleCache=new Map();
let cliffSampleRelief=null;
function cliffSampleAt(p){
  if(cliffSampleRelief!==State.relief){cliffSampleRelief=State.relief;cliffSampleCache.clear()}
  // A numeric key for a sample within +-1638 U (any map): no string to build per sample; the same
  // samples and results as the 'gx,gy' key, which stays for points beyond.
  const gx=Math.round(p.x*10),gy=Math.round(p.y*10),key=gx>=-16384&&gx<16384&&gy>=-16384&&gy<16384?(gx+16384)*32768+(gy+16384):gx+','+gy;
  if(cliffSampleCache.has(key))return cliffSampleCache.get(key);
  const blocked=terrainSlopeKind({x:gx/10,y:gy/10})==='steep';
  if(cliffSampleCache.size>120000)cliffSampleCache.clear();
  cliffSampleCache.set(key,blocked);
  return blocked;
}
function terrainSegmentCrossesCliff(a,b){
  const len=dist(a,b),steps=Math.max(1,Math.ceil(len/.12));
  for(let i=0;i<=steps;i++){
    const t=i/steps,p={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
    if(cliffSampleAt(p))return true;
  }
  return false;
}
// Bounding boxes of every relief level (top + slope bands) and band, so a point far from a
// hill skips its polygon tests. Same result as testing everything; rebuilt with the relief.
let terrainElevationIndex=null;
function terrainElevationLevels(){
  if(terrainElevationIndex&&terrainElevationIndex.relief===State.relief&&terrainElevationIndex.hills===State.relief?.hills)return terrainElevationIndex.levels;
  const levels=reliefLevels().map(level=>{
    const bands=reliefEdgeBands(level),pts=[...(level.top||[]),...bands.flatMap(b=>b.poly)];
    const box=pts.length?{x0:Math.min(...pts.map(q=>q.x)),y0:Math.min(...pts.map(q=>q.y)),x1:Math.max(...pts.map(q=>q.x)),y1:Math.max(...pts.map(q=>q.y))}:null;
    return{level,bands,box};
  });
  terrainElevationIndex={relief:State.relief,hills:State.relief?.hills,levels};
  return levels;
}
function terrainBaseElevation(p){
  let z=0;
  for(const {level,bands,box} of terrainElevationLevels()){
    if(!box||p.x<box.x0||p.x>box.x1||p.y<box.y0||p.y>box.y1)continue;
    if(pointInPolygon(p,level.top)){z=Math.max(z,level.z1);continue}
    for(const band of bands){
      if(p.x<band.minX||p.x>band.maxX||p.y<band.minY||p.y>band.maxY||!pointInPolygon(p,band.poly))continue;
      const dOuter=pointSegmentDistance(p,band.oa,band.ob),dInner=pointSegmentDistance(p,band.a,band.b);
      const t=clamp(dOuter/Math.max(1e-6,dOuter+dInner),0,1);
      z=Math.max(z,band.z0+(band.z1-band.z0)*t);
    }
  }
  return z;
}
function terrainElevation(p){
  const base=terrainBaseElevation(p);
  const z=window.ConquerTerraforming?.elevationAt(p,base)??base;
  // Finished ramps and stairways (settlement-slopeways.js): walkers stand on their deck.
  return window.ConquerSlopeways?window.ConquerSlopeways.lift(p,z):z;
}
function terrainPlateauElevation(p){
  if(terrainSlopeKind(p))return null;
  let z=0;for(const level of reliefLevels())if(pointInPolygon(p,level.top))z=Math.max(z,level.z1);
  return window.ConquerTerraforming?.elevationAt(p,z)??z;   // terrace tops count as plateaus
}
function environmentConflictsTestRelief(f){
  // Mountains may stand on foothills (continuous massif): never dropped for overlapping relief.
  if(!State.relief?.hills?.length||f.type==='forest'||f.type==='rough'||f.type==='mountain')return false;
  if(['stream','river'].includes(f.type)){
    for(let i=0;i<f.points.length-1;i++){
      const a=f.points[i],b=f.points[i+1],steps=Math.max(3,Math.ceil(dist(a,b)/1.5));
      for(let j=0;j<=steps;j++){const t=j/steps,p={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};if(terrainElevation(p)>.05)return true}
    }
    return false;
  }
  if(f.points?.length){
    if(f.points.some(p=>terrainElevation(p)>.05))return true;
    const cx=f.points.reduce((s,p)=>s+p.x,0)/f.points.length,cy=f.points.reduce((s,p)=>s+p.y,0)/f.points.length;
    return terrainElevation({x:cx,y:cy})>.05;
  }
  if(Number.isFinite(f.x)&&Number.isFinite(f.y))return terrainElevation(f)>.05;
  return false;
}
let structureProjectionGroundZ=null;
// Plan view (top-down editor aid): world axes map straight to the screen and height is ignored,
// so footprints, joints and the 0.5U grid can be placed exactly. Rotation still applies.
function isPlanView(){return !!State.view.plan}
function w2sRaw(p,z=0){
  const q=rotateViewPoint(p),s=U*State.view.scale;
  if(isPlanView())return{x:State.view.x+q.x*s,y:State.view.y+q.y*s};
  return{x:State.view.x+(q.x-q.y)*s*ISO_X,y:State.view.y+(q.x+q.y)*s*ISO_Y-z*s*ISO_Z};
}
function w2s(p,z=0){
  const ground=Number.isFinite(structureProjectionGroundZ)?structureProjectionGroundZ:terrainElevation(p);
  return w2sRaw(p,z+ground);
}
function withProjectionGroundZ(groundZ,drawFn){
  if(!Number.isFinite(groundZ))return drawFn();
  const prev=structureProjectionGroundZ;
  structureProjectionGroundZ=groundZ;
  try{return drawFn()}finally{structureProjectionGroundZ=prev}
}
function s2wAtElevation(x,y,z=0){
  if(isPlanView()){const s=U*State.view.scale||1;return unrotateViewPoint({x:(x-State.view.x)/s,y:(y-State.view.y)/s})}
  const s=U*State.view.scale||1,a=(x-State.view.x)/(s*ISO_X),b=(y-State.view.y+z*s*ISO_Z)/(s*ISO_Y);
  return unrotateViewPoint({x:(a+b)/2,y:(b-a)/2});
}
function s2w(x,y){
  let p=s2wAtElevation(x,y,0);
  for(let i=0;i<5;i++){
    const next=s2wAtElevation(x,y,terrainElevation(p));
    if(dist(next,p)<.0005){p=next;break}
    p=next;
  }
  return p;
}
function fit(){
  const r=wrap.getBoundingClientRect(),availW=Math.max(260,r.width-610),availH=Math.max(220,r.height-90);
  if(isPlanView()){
    const side=WORLD*U;
    State.view.scale=clamp(Math.min(availW/side,availH/side),.18,3);
    State.view.x=(r.width-side*State.view.scale)/2;
    State.view.y=Math.max(38,(r.height-side*State.view.scale)/2+20);
    invalidateSceneCache();draw();return;
  }
  const worldW=2*WORLD*U*ISO_X,worldH=2*WORLD*U*ISO_Y;
  State.view.scale=clamp(Math.min(availW/worldW,availH/worldH),.18,3);
  const h=worldH*State.view.scale;
  State.view.x=r.width/2-12;
  State.view.y=Math.max(38,(r.height-h)/2+20);
  invalidateSceneCache();draw();
}
function projectPath(points,z=0){
  return points.map(p=>w2s(p,z));
}
function pathPolygon(points,fill,stroke,lineWidth=1.2){
  if(!points?.length)return;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();
  if(fill){ctx.fillStyle=visualPaletteColor(fill);ctx.fill()}if(stroke){ctx.strokeStyle=visualPaletteColor(stroke);ctx.lineWidth=lineWidth;ctx.stroke()}
}
function rectWorldPoints(cx,cy,w,h,angle=0){
  const ca=Math.cos(angle),sa=Math.sin(angle),pts=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]];
  return pts.map(([x,y])=>({x:cx+x*ca-y*sa,y:cy+x*sa+y*ca}));
}
function circleWorldPoints(cx,cy,r,n=20){const pts=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2;pts.push({x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r})}return pts}
function structureHeight(s){
  if(!s)return 0;
  if(s.type==='tower'){
    if(isWoodTower(s))return woodTowerStyle(s)==='watchtower'?2.35:woodTowerStyle(s)==='frameTower'?3.78:woodTowerStyle(s)==='frameTower3'?4.45:(woodTowerRoof(s)==='pitched'?2.95:2.32);
    const l=structureLevel(s),t=towerTier(s);return [2.35,3.55,4.75,5.95][l-1]+(t-1)*.12
  }
  // The small gate stands just above the curtain (H2 walls are 2.35, the small gate 0.30 over it): L1 passage only, L2 one room over P1 (2.35).
  if(s.type==='gate')return isWoodGate(s)?1.94:gateTimberUpper(s)?GATE_TIMBER_EAVES:(isSmallGate(s)?[2.65,3.85]:[2.8,4.0,5.2])[structureLevel(s)-1];
  // Wall-walks sit on the stone tower storeys (towerUpperFloorZ): H1 = P1, H2 = P2.
  if(s.type==='wall')return [TOWER_P1_Z,TOWER_P1_Z+TOWER_STOREY_H][structureLevel(s)-1];
  if(s.type==='palisade')return 1.15;
  if((typeof isLeanTo==='function'&&isLeanTo(s)))return window.ConquerLeanTo?.EAVES??1.40;
  if(s.type==='built')return isLonghouse(s)?(isWideBuilt(s)?2.07:1.77):[1.75,2.80][structureLevel(s)-1];
  if(s.type==='well')return .42;
  if(s.type==='storageYard')return .55;
  if(s.type==='bridge')return .12;
  if(s.type==='moat')return 0;
  if(s.type==='ruin')return Number(s.ruinHeight)||.8;     // the stump a fallen tower or gate leaves
  if(window.ConquerIndustries?.is(s))return .35;
  if(s.type==='pier'||s.type==='quay')return .6;
  if(s.type==='ramp'||s.type==='stairway')return .3;
  if(s.type==='house')return houseStructureHeight(s);
  if(isCivicAnnex(s)){const spec=civicAnnexDefinition(s);return !spec?0:spec.kind==='garden'||spec.kind==='yard'?.18:spec.kind==='stall'?.95:1.55;}
  if(s.type==='market')return .78;
  if(s.type==='tavern')return 2.15;
  if(s.type==='church')return 3.35;
  if(s.type==='townhall')return [2.6,3.2,3.8][civicLevel(s)-1];
  if(s.type==='guild')return [2.4,3.1,3.6][civicLevel(s)-1];
  if(s.type==='bargello')return [3.9,4.9][civicLevel(s)-1];
  if(s.type==='balivo')return [2.6,3.0][civicLevel(s)-1];
  if(s.type==='training')return .10;
  return 0;
}
function footprintPoints(s){
  if(!s)return[];
  if(s.type==='tower'&&s.shape==='round')return circleWorldPoints(s.x,s.y,s.r,24);
  if(s.type==='ruin'&&s.shape==='round')return circleWorldPoints(s.x,s.y,s.r,24);
  if(isOrientedTower(s))return orientedTowerOutline(s);
  if(['tower','gate','ruin'].includes(s.type)){const d=rectDims(s);return rectWorldPoints(s.x,s.y,d.w,d.h,s.angle||0)}
  if(s.type==='well')return circleWorldPoints(s.x,s.y,.62,20);
  if(['wall','palisade','built','moat','bridge','quay','ramp','stairway'].includes(s.type))return linePoly(s);
  if(s.type==='house'){
    const parts=houseFootprintParts(s),pts=parts.flatMap(p=>p.points);
    if(parts.length===1)return pts;
    const cx=pts.reduce((a,p)=>a+p.x,0)/pts.length,cy=pts.reduce((a,p)=>a+p.y,0)/pts.length;
    return pts.slice().sort((a,b)=>Math.atan2(a.y-cy,a.x-cx)-Math.atan2(b.y-cy,b.x-cx));
  }
  if(s.type==='field')return fieldPoints(s);
  if(s.type==='storageYard')return rectWorldPoints(s.x,s.y,s.w||2,s.h||2,s.angle||0);
  if(window.ConquerEvents3D?.is(s))return window.ConquerEvents3D.footprint(s);   // event venues (settlement-events3d.js)
  if(window.ConquerPier?.is(s))return window.ConquerPier.footprint(s);
  if(isCivicAnnex(s))return civicAnnexFootprint(s);
  if(window.ConquerIndustries?.is(s))return window.ConquerIndustries.footprint(s);
  if(isCivic(s)){
    const pts=civicParts(s).flatMap(p=>p.points);
    if(!pts.length)return[];
    const cx=pts.reduce((a,p)=>a+p.x,0)/pts.length,cy=pts.reduce((a,p)=>a+p.y,0)/pts.length;
    return pts.slice().sort((a,b)=>Math.atan2(a.y-cy,a.x-cx)-Math.atan2(b.y-cy,b.x-cx));
  }
  return[];
}
const STONE_TOWER_BASE_HEIGHT=.50;
const STONE_TOWER_SPLAY_ANGLE=10*Math.PI/180;
const STONE_TOWER_SPLAY_OFFSET=STONE_TOWER_BASE_HEIGHT*Math.tan(STONE_TOWER_SPLAY_ANGLE);

function isStoneTowerStructure(s){
  return !!s&&s.type==='tower'&&!isWoodTower(s);
}
function stoneTowerSplayedFootprint(s){
  if(!isStoneTowerStructure(s))return footprintPoints(s);
  return stoneTowerSplayRing(s,STONE_TOWER_SPLAY_OFFSET);
}
// The tower outline pushed out by `off`: the same vertices at every offset, so two rings of the
// splayed talus (at the floor and down the slope) pair up vertex by vertex.
function stoneTowerSplayRing(s,off){
  if(s.shape==='round')return circleWorldPoints(s.x,s.y,(Number(s.r)||.5)+off,24);
  if(isOrientedTower(s))return orientedTowerOutline(s,-off);
  const d=rectDims(s);
  return rectWorldPoints(s.x,s.y,d.w+off*2,d.h+off*2,s.angle||0);
}
// Stepped Gothic buttress against a wall point p (u along the wall, o outward), h tall:
// deep plinth, sloped weathering, shallower upper stage, final slope back into the wall.
// Frustum pieces {bottom,top,z0,z1}; shared by wide halls and buttressed stone towers.
function steppedButtressPieces(p,u,o,h,w=.22,k=1){
  w*=k;
  const rect=d=>[[-w/2,-.02],[w/2,-.02],[w/2,d*k],[-w/2,d*k]].map(([a,b])=>({x:p.x+u.x*a+o.x*b,y:p.y+u.y*a+o.y*b}));
  const z=[0,h*.48,h*.53,h*.86,h*.94],deep=rect(.30),shallow=rect(.18);
  const pieces=[
    {bottom:deep,top:deep,z0:z[0],z1:z[1]},
    {bottom:deep,top:shallow,z0:z[1],z1:z[2]},
    {bottom:shallow,top:shallow,z0:z[2],z1:z[3]},
    {bottom:shallow,top:rect(.03),z0:z[3],z1:z[4]}
  ];
  pieces.anchor=p;pieces.outward=o;
  return pieces;
}
// Buttresses rise through the first storey (the L1 tower height), whatever the tower level;
// on towers they are 30% smaller in plan than on wide halls (user, 24/11/2026).
const TOWER_BUTTRESS_SCALE=.7;
function stoneTowerButtresses(s){
  if(!isStoneTowerStructure(s))return[];
  const h=Math.min(structureHeight(s),2.35+(towerTier(s)-1)*.12),out=[];
  if(s.shape==='round'){
    const r=Number(s.r)||.5;
    for(let i=0;i<8;i++){
      // Half a step off the tower angle: the door (at `angle`) opens between two buttresses.
      const a=(s.angle||0)+(i+.5)*Math.PI/4,o={x:Math.cos(a),y:Math.sin(a)};
      out.push(steppedButtressPieces({x:s.x+o.x*r,y:s.y+o.y*r},{x:-o.y,y:o.x},o,h,.22,TOWER_BUTTRESS_SCALE));
    }
    return out;
  }
  if(s.shape==='dee')return deeTowerButtresses(s,h);
  const fp=footprintPoints(s),center={x:s.x,y:s.y};
  for(let i=0;i<fp.length;i++){
    const a=fp[i],b=fp[(i+1)%fp.length],dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1;
    const u={x:dx/L,y:dy/L},mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    let nx=mid.x-center.x,ny=mid.y-center.y,NL=Math.hypot(nx,ny)||1;
    for(const t of [1/3,2/3])out.push(steppedButtressPieces({x:a.x+dx*t,y:a.y+dy*t},u,{x:nx/NL,y:ny/NL},h,.22,TOWER_BUTTRESS_SCALE));
  }
  return out;
}
function stoneTowerButtressFootprints(s){return stoneTowerButtresses(s).map(b=>b[0].bottom)}
function structureGroundContactPolygons(s){
  if(isStoneTowerStructure(s)){
    const style=towerBaseStyle(s);
    if(style==='splayed')return[stoneTowerSplayedFootprint(s)];
    if(style==='buttress')return[footprintPoints(s),...stoneTowerButtressFootprints(s)];
  }
  const fp=footprintPoints(s);
  return fp?.length?[fp]:[];
}
function unionGroundContactRings(polys){
  if(!polys?.length)return[];
  if(polys.length===1)return polys;
  const pc=window.__polygonClipping;
  if(!pc)return polys;
  try{
    const geom=pc.union(...polys.map(poly=>[poly.map(p=>[p.x,p.y])]));
    const rings=[];
    for(const polygon of geom||[])for(const ring of polygon||[]){
      const pts=cleanClipRing(ring);
      if(pts.length>=3)rings.push(pts);
    }
    return rings.length?rings:polys;
  }catch(err){
    console.warn('Foundation footprint union failed',err);
    return polys;
  }
}
const PLACEMENT_FOUNDATION_TYPES=new Set(['tower','gate','tavern','church','townhall','guild','bargello','balivo']);
function isPlacementFoundationBuilding(s){
  // A tower against a quay stands on the quay's plinth instead (settlement-quay.js).
  return !!s&&!s.auto&&!s.quaySnap&&PLACEMENT_FOUNDATION_TYPES.has(s.type);
}
function placementFoundationProfile(s){
  if(!isPlacementFoundationBuilding(s))return null;
  const samples=structureTerrainSamples(s);
  if(!samples.length){
    const z=terrainElevation(structureCenter(s));
    return{baseZ:z,minZ:z,maxZ:z,depth:0};
  }
  let minZ=Infinity,maxZ=-Infinity;
  for(const p of samples){
    const z=terrainElevation(p);
    minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);
  }
  if(!Number.isFinite(minZ)||!Number.isFinite(maxZ))return null;
  // The floor is the highest ground under the tower body, not under its buttresses or talus:
  // those reach further uphill and would lift the floor (and the door) above the summit.
  let floorZ=maxZ;
  if(isStoneTowerStructure(s)&&towerBaseStyle(s)!=='standard'){
    floorZ=-Infinity;
    for(const p of structureTerrainSamples(s,[footprintPoints(s)]))floorZ=Math.max(floorZ,terrainElevation(p));
    if(!Number.isFinite(floorZ))floorZ=maxZ;
  }
  return{baseZ:floorZ,minZ,maxZ,depth:Math.max(0,floorZ-minZ)};
}
// Memo per structure: the foundation profile samples the whole footprint on the terrain and
// was recomputed for every ground-plane draw call (hundreds of terrain samples per frame).
let placementGroundZMemo=new WeakMap();
function placementGroundZ(s){
  if(!s||typeof s!=='object')return placementGroundZUncached(s);
  const parent=s.parentTowerId?State.structures.find(o=>o.id===s.parentTowerId):null;
  const key=[s.type,s.x,s.y,s.angle,s.size,s.r,s.w,s.h,s.shape,s.level,s.tier,s.material,s.baseStyle,s.woodStyle,s.a?.x,s.a?.y,s.b?.x,s.b?.y,s.width,s.foundationVersion,s.groundZ,s.parentTowerId,
    parent?[parent.x,parent.y,parent.angle,parent.size,parent.r,parent.groundZ].join(','):'',State.relief?.seed,State.relief?.hills?.length].join('|');
  const hit=placementGroundZMemo.get(s);
  if(hit&&hit.key===key&&hit.relief===State.relief)return hit.z;
  const z=placementGroundZUncached(s);
  placementGroundZMemo.set(s,{key,relief:State.relief,z});
  return z;
}
function placementGroundZUncached(s){
  if(!isPlacementFoundationBuilding(s))return null;
  if(s.parentTowerId){
    const parent=State.structures.find(o=>o.id===s.parentTowerId);
    if(parent&&isPlacementFoundationBuilding(parent)){
      const pz=placementGroundZ(parent);
      if(Number.isFinite(pz))return pz;
    }
  }
  if(s.foundationVersion===1&&Number.isFinite(s.groundZ))return Number(s.groundZ);
  return placementFoundationProfile(s)?.baseZ??terrainElevation(structureCenter(s));
}
function placementFoundationDepth(s){
  if(!isPlacementFoundationBuilding(s))return 0;
  const baseZ=placementGroundZ(s),samples=structureTerrainSamples(s);
  if(!Number.isFinite(baseZ)||!samples.length)return 0;
  let minZ=baseZ;
  for(const p of samples)minZ=Math.min(minZ,terrainElevation(p));
  return Math.max(0,baseZ-minZ);
}
// Rule (user, 24/11/2026): on a hillside the tower's ground-floor entrance faces the summit and
// opens on it — the threshold stands on the hilltop at the tower's floor level. Placement turns
// the tower so its door looks uphill (orientTowerToSummit) and refuses a site where the threshold
// would be on the slope (towerEntranceSummitVerdict).
const TOWER_SUMMIT_MIN_RISE=.015,TOWER_SUMMIT_THRESHOLD=.25,TOWER_SUMMIT_TOLERANCE=.03;
// Uphill direction around the tower (unit vector), or null on level ground.
function towerUphillVector(s){
  const fp=towerFacadePoints(s)||footprintPoints(s)||[];
  let R=s.shape==='round'?Number(s.r)||.5:0;
  for(const p of fp)R=Math.max(R,Math.hypot(p.x-s.x,p.y-s.y));
  R+=.6;
  const N=24,dirs=[],zs=[];
  for(let i=0;i<N;i++){const a=i*Math.PI*2/N,d={x:Math.cos(a),y:Math.sin(a)};dirs.push(d);zs.push(terrainElevation({x:s.x+d.x*R,y:s.y+d.y*R}))}
  const mean=zs.reduce((a,b)=>a+b,0)/N;
  if(Math.max(...zs)-Math.min(...zs)<TOWER_SUMMIT_MIN_RISE)return null;
  let vx=0,vy=0;
  zs.forEach((z,i)=>{vx+=(z-mean)*dirs[i].x;vy+=(z-mean)*dirs[i].y});
  const L=Math.hypot(vx,vy);
  return L>1e-6?{x:vx/L,y:vy/L}:null;
}
// The rule covers the ground door of a free-standing tower: subtowers have none, a gate tower's
// faces the gate, a quay tower's faces the quay, and a D tower on a wall is turned by the wall.
function towerSummitRuleApplies(s,{wallSnapped=false}={}){
  if(!s||s.type!=='tower'||s.parentTowerId||s.quaySnap)return false;
  if(isOrientedTower(s))return s.shape==='dee'&&!wallSnapped&&!Number.isFinite(s.wallSeat);
  return true;
}
// Turns a tower on a slope so its entrance looks uphill: a square one by quarter turns (same
// footprint, so a wall seat stays put), a round one freely, a free-standing D with its round
// front downhill (its door is on the flat rear). Returns true when the angle changed.
function orientTowerToSummit(s,opts={}){
  if(!towerSummitRuleApplies(s,opts))return false;
  const up=towerUphillVector(s);if(!up)return false;
  const ua=Math.atan2(up.y,up.x),a0=Number(s.angle)||0;
  let target;
  if(isOrientedTower(s))target=ua+Math.PI;
  else if(s.shape==='round')target=ua;
  else{
    let best=-Infinity;
    for(let k=0;k<4;k++){const a=a0+k*Math.PI/2,c=Math.cos(a-ua);if(c>best){best=c;target=a}}
  }
  const before=normalizeStructureAngle(a0);
  applyStructureRotation(s,target);
  return Math.abs(normalizeStructureAngle(s.angle)-before)>1e-6;
}
function towerSummitEntrance(s){
  if(typeof towerDoorSpecs!=='function')return null;
  return towerDoorSpecs(s).find(d=>d.kind==='front'&&!d.raised)||null;
}
// {ok, reason}: on level ground anything goes; on a slope the ground door faces uphill and its
// threshold is on the hilltop at the floor level.
function towerEntranceSummitVerdict(s,opts={}){
  if(!towerSummitRuleApplies(s,opts)||!isPlacementFoundationBuilding(s))return{ok:true};
  const up=towerUphillVector(s);
  if(!up||placementFoundationDepth(s)<=TOWER_SUMMIT_MIN_RISE)return{ok:true};
  const door=towerSummitEntrance(s);if(!door)return{ok:true};
  if(door.outward.x*up.x+door.outward.y*up.y<Math.SQRT1_2)
    return{ok:false,reason:'La porta della torre deve essere rivolta verso la cima'};
  const t={x:door.contact.x+door.outward.x*TOWER_SUMMIT_THRESHOLD,y:door.contact.y+door.outward.y*TOWER_SUMMIT_THRESHOLD};
  const top=terrainPlateauElevation(t),floor=placementGroundZ(s);
  if(top==null||!Number.isFinite(floor)||Math.abs(top-floor)>TOWER_SUMMIT_TOLERANCE)
    return{ok:false,reason:'La porta della torre deve aprirsi sulla cima: sposta la torre verso il pianoro'};
  return{ok:true};
}
function usesRaisedPlacementFoundation(s){
  return isPlacementFoundationBuilding(s)&&placementFoundationDepth(s)>.015;
}
function isRaisedPlacementCastlePoint(s){
  return !!s&&['tower','gate'].includes(s.type)&&usesRaisedPlacementFoundation(s)
    &&!(s.type==='tower'&&isWoodTower(s))&&!isWoodGate(s);
}
function withStructureGroundPlane(s,drawFn){
  return withProjectionGroundZ(placementGroundZ(s),drawFn);
}
function structureTerrainSamples(s,polys=structureGroundContactPolygons(s)){
  if(!polys?.length)return[];
  const out=[];
  for(const fp of polys){
    for(let i=0;i<fp.length;i++){
      const a=fp[i],b=fp[(i+1)%fp.length],L=dist(a,b),steps=Math.max(1,Math.ceil(L/.35));
      for(let j=0;j<=steps;j++){const t=j/steps;out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})}
    }
    const minX=Math.min(...fp.map(p=>p.x)),maxX=Math.max(...fp.map(p=>p.x)),minY=Math.min(...fp.map(p=>p.y)),maxY=Math.max(...fp.map(p=>p.y));
    for(let y=minY+.25;y<maxY;y+=.5)for(let x=minX+.25;x<maxX;x+=.5)if(pointInPolygon({x,y},fp))out.push({x,y});
  }
  const center=structureCenter(s);if(center)out.push({x:center.x,y:center.y});
  return out;
}
function buildableTerrainElevationForStructure(s){
  const terraceZ=window.ConquerTerraforming?.wallGroundZ(s);
  if(terraceZ!=null)return terraceZ;
  const quayZ=window.ConquerQuay?.wallGroundZ(s);   // a wall built along a quay stands on its coping
  if(quayZ!=null)return quayZ;
  const samples=structureTerrainSamples(s);if(!samples.length)return 0;
  let level=null;
  for(const p of samples){
    if(terrainSlopeKind(p))return null;
    const z=terrainPlateauElevation(p);if(z==null)return null;
    if(level==null)level=z;else if(Math.abs(z-level)>.001)return null;
  }
  return level??0;
}
// Walls on slopes: a thin T1 wall (no wall-walk: its merlons are only a crest) follows any slope,
// a medium T2 wall gentle slopes only, a thick T3 wall needs one flat terrace (like every other
// linear piece). A wall on a slope is built in steps (wallSlopeSections).
// Palisades: a plain W1 stake line climbs hill flanks (gentle or steep), every stake driven into
// the ground under it; W2 (walkway) and W3 (earthwork) keep needing one flat terrace.
const WALL_SLOPE_LIMIT=Object.freeze({1:'steep',2:'gentle',3:null});
function wallTerrainVerdict(s){
  if(buildableTerrainElevationForStructure(s)!=null)return{ok:true,slope:false};
  if(s?.type==='palisade')return wallTier(s)===1?{ok:true,slope:true}
    :{ok:false,reason:'W2-W3 palisades (walkway, earthwork) need flat ground'};
  if(s?.type!=='wall')return{ok:false,reason:'Wall segment crosses incompatible terrain'};
  const limit=WALL_SLOPE_LIMIT[wallTier(s)];
  if(!limit)return{ok:false,reason:'Thick (T3) walls need flat ground'};
  if(limit!=='steep'&&structureTerrainSamples(s).some(p=>terrainSlopeKind(p)==='steep'))
    return{ok:false,reason:'Medium (T2) walls cannot climb a steep slope'};
  return{ok:true,slope:true};
}
// Wall on a slope: the wall itself is the stair (as on the Moorish walls of Sintra). The joined
// footprint (unionFootprintPoints) is cut into tread-deep slices along a->b; each stands on the
// terrain under its middle (ground), its base goes down to the lowest terrain under it (low,
// relative to ground) and its top, ground + the wall height, is a tread of the walk. Level runs are
// merged into one section. null: a flat wall.
const WALL_TREAD=.12,WALL_STAIR_RISE=2/3,wallSectionCache=new WeakMap();
function wallSlopeSections(s){
  if(s?.type!=='wall'||!s.a||!s.b)return null;
  const key=[s.a.x,s.a.y,s.b.x,s.b.y,s.width,s.tier,s.aSnap,s.bSnap,hasCastleSnap(s.aSnap),hasCastleSnap(s.bSnap),
    State.relief?.terraforming?.length??0,State.relief?.seed,State.relief?.hills?.length].join('|');
  const hit=wallSectionCache.get(s);if(hit&&hit.key===key&&hit.relief===State.relief)return hit.sections;
  let sections=null;
  if(wallTerrainVerdict(s).slope){
    const fp=unionFootprintPoints(s),L=dist(fp[0],fp[1]),n=Math.max(2,Math.ceil(L/WALL_TREAD)),lerp=(p,q,t)=>({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t});
    // t along the joined footprint -> t along a->b (the footprint overhangs into snapped towers).
    const A=lerp(fp[0],fp[3],.5),B=lerp(fp[1],fp[2],.5),La=dist(s.a,s.b)||1;
    const ab=t=>{const p=lerp(A,B,t);return((p.x-s.a.x)*(s.b.x-s.a.x)+(p.y-s.a.y)*(s.b.y-s.a.y))/(La*La)};
    const raw=[];
    for(let i=0;i<n;i++){
      const t0=i/n,t1=(i+1)/n,pts=[lerp(fp[0],fp[1],t0),lerp(fp[0],fp[1],t1),lerp(fp[3],fp[2],t1),lerp(fp[3],fp[2],t0)];
      const foot=Math.min(...pts.map(terrainElevation),terrainElevation(lerp(A,B,t0)),terrainElevation(lerp(A,B,t1)));
      raw.push({t0,t1,pts,ground:terrainElevation(lerp(A,B,(t0+t1)/2)),foot});
    }
    // No riser is taller than 2/3 of its tread (H ≤ WALL_STAIR_RISE·L): where the terrain jumps (a
    // terrace edge), the treads below are raised into a flight that meets the upper level.
    const maxRise=WALL_STAIR_RISE*L/n;
    for(let i=1;i<n;i++)raw[i].ground=Math.max(raw[i].ground,raw[i-1].ground-maxRise);
    for(let i=n-2;i>=0;i--)raw[i].ground=Math.max(raw[i].ground,raw[i+1].ground-maxRise);
    sections=[];
    for(const r of raw){
      const low=r.foot-r.ground-.04,prev=sections[sections.length-1];
      // A level run (same tread height) stays one block.
      if(prev&&Math.abs(prev.ground-r.ground)<.005){
        prev.t1=ab(r.t1);prev.pts=[prev.pts[0],r.pts[1],r.pts[2],prev.pts[3]];prev.low=Math.min(prev.low,low);continue;
      }
      sections.push({t0:ab(r.t0),t1:ab(r.t1),pts:r.pts,ground:r.ground,low:Math.min(0,low)});
    }
  }
  wallSectionCache.set(s,{key,relief:State.relief,sections});
  return sections;
}
// Ground a linear piece is built from: its terrace, or the lowest foot of a stepped wall (the
// building site rises from there). null: not buildable here.
function linearBuildGroundZ(s){
  const flat=buildableTerrainElevationForStructure(s);if(flat!=null)return flat;
  if(!wallTerrainVerdict(s).ok)return null;
  // W1 palisade on a slope: no steps, each stake stands on its own ground; the site starts lowest.
  if(s.type==='palisade'){
    const samples=structureTerrainSamples(s);
    return samples.length?Math.min(...samples.map(terrainElevation)):terrainElevation(s.a);
  }
  const secs=wallSlopeSections(s);
  return secs?Math.min(...secs.map(q=>q.ground+q.low)):null;
}
// Ground of a stepped wall at t along a->b (its section's), or null for a flat wall.
function wallGroundAt(s,t){
  const secs=wallSlopeSections(s);if(!secs)return null;
  return(secs.find(q=>t>=q.t0-1e-9&&t<=q.t1+1e-9)||(t<secs[0].t0?secs[0]:secs[secs.length-1])).ground;
}
// Ground under the walk at t: the tread there (the wall top is the stair).
function wallWalkGroundAt(s,t){return wallGroundAt(s,t)}
// Lowest and highest tread under t0..t1 (a merlon or a parapet block spanning a few treads).
function wallGroundRange(s,t0,t1){
  const secs=wallSlopeSections(s);if(!secs)return null;
  const lo=Math.min(t0,t1),hi=Math.max(t0,t1),under=secs.filter(q=>q.t1>=lo-1e-9&&q.t0<=hi+1e-9);
  const list=under.length?under:[secs.find(q=>lo<=q.t1)||secs[secs.length-1]];
  return{min:Math.min(...list.map(q=>q.ground)),max:Math.max(...list.map(q=>q.ground))};
}
function extrudePolygon(worldPts,height,{top:topColor='#8c7b69',sideA='#554b42',sideB='#66594d',stroke='#d8c8b4'}={}){
  if(!worldPts?.length)return;
  const base=projectPath(worldPts,0),topPts=projectPath(worldPts,height),faces=[];
  for(let i=0;i<worldPts.length;i++){
    const j=(i+1)%worldPts.length,quad=[base[i],base[j],topPts[j],topPts[i]],depth=(base[i].y+base[j].y)/2;
    faces.push({quad,depth,i});
  }
  faces.sort((a,b)=>a.depth-b.depth);
  for(const f of faces)pathPolygon(f.quad,f.i%2?sideA:sideB,null);
  pathPolygon(topPts,topColor,stroke,1.2);
}
function extrudePolygonAt(worldPts,z0,z1,{top:topColor='#8c7b69',sideA='#554b42',sideB='#66594d',stroke='#d8c8b4'}={}){
  if(!worldPts?.length||z1<=z0)return;
  const base=projectPath(worldPts,z0),topPts=projectPath(worldPts,z1),faces=[];
  for(let i=0;i<worldPts.length;i++){
    const j=(i+1)%worldPts.length,quad=[base[i],base[j],topPts[j],topPts[i]],depth=(base[i].y+base[j].y)/2;
    faces.push({quad,depth,i});
  }
  faces.sort((a,b)=>a.depth-b.depth);
  for(const f of faces)pathPolygon(f.quad,f.i%2?sideA:sideB,null);
  pathPolygon(topPts,topColor,stroke,1);
}
let castleUnionCache={key:null,bands:null};
const CUTAWAY_NEAR_ALPHA=.035;
const CUTAWAY_FAR_ALPHA=1;
const CUTAWAY_INNER_NEAR_ALPHA=.04;
const CUTAWAY_INNER_FAR_ALPHA=1;
const CUTAWAY_TOP_ALPHA=1;
const CUTAWAY_PROP_ASSET_PATHS=Object.freeze({
  crate:'./src/assets/interior/crate.svg',
  barrel:'./src/assets/interior/barrel.svg'
});
const cutawayPropSprites={};
function loadCutawayPropSprites(){
  for(const [key,path] of Object.entries(CUTAWAY_PROP_ASSET_PATHS)){
    const img=new Image();
    img.onload=()=>{
      cutawayPropSprites[key]=img;
      window.__conquerAssetCompiler?.clearComposite?.();
      if(typeof invalidateSceneCache==='function')invalidateSceneCache('castleBody');
      if(typeof draw==='function')draw();
    };
    img.onerror=()=>console.warn('Cutaway prop SVG load failed',path);
    img.src=path;
  }
}
loadCutawayPropSprites();
function cutawayEligible(s){
  if(!s||underConstruction(s))return false;
  if(s.type==='built')return true;
  // Stone gates open like square towers: the passage on the ground floor, rooms above (the
  // timber-framed small gate: masonry below its frame floor, plaster above).
  if(s.type==='gate')return !isWoodGate(s);
  // The timber palisade tower opens its Blender model (settlement-wood3d.js); the watchtower
  // has no walls to open.
  if(s.type==='tower'&&isWoodTower(s))return woodTowerStyle(s)!=='watchtower'&&!!window.ConquerWood3D?.modelKey?.(s);
  // T1 stone towers are too small for rooms: they open on a spiral stair (cutawaySpiralStair).
  // Semitowers are open already (their gorge shows the floors and ladders).
  return s.type==='tower'&&s.shape!=='half';
}
// Small (T1) stone towers are a stair shaft: no wooden floors, one stone newel stair from
// the ground to the top (settlement-cutaway-furniture.js builds the steps).
// Small (W1) stone towers: a spiral stair fills the shaft, until a room is assigned; then the
// stair goes and the floors open like any tower (user, 05/11/2026).
function cutawaySpiralStair(s){return !!s&&s.type==='tower'&&!isWoodTower(s)&&towerTier(s)===1&&!(s.functions||[]).some(Boolean)}
// A subtower follows its parent tower/gate: one switch on the parent opens the attached
// subtowers too.
function structureCutaway(s){
  if(s?.parentTowerId){
    const parent=State.structures.find(o=>o.id===s.parentTowerId);
    if(parent&&parent!==s)return structureCutaway(parent)&&cutawayEligible(s);
  }
  return !!s?.cutaway&&cutawayEligible(s);
}
// Footprints that cut into a cutaway room, up to the height they occupy: the parent of a
// subtower, the subtowers of a parent. Above that height the room's own walls continue.
function cutawayBlockers(s){
  if(!s)return[];
  const out=[];
  // The parent stays intact: only a subtower is cut where it meets its parent (a dividing
  // wall closes it there, see the World 3D cutaway mesh).
  if(s.parentTowerId){const p=State.structures.find(o=>o.id===s.parentTowerId);if(p)out.push({pts:footprintPoints(p),h:structureHeight(p),parent:true})}
  return out.filter(b=>b.pts?.length>2);
}
function cutawayWallThickness(s){
  if(s.type==='built')return clamp((Number(s.width)||1)*.14,.11,.17);
  if(s.type==='gate')return .16;
  return clamp(.11+towerTier(s)*.025,.13,.19);
}
function cutawayWallGeometry(s){
  const thickness=cutawayWallThickness(s);
  if(s.type==='tower'||s.type==='gate'){
    if(s.shape==='round'){
      const outer=footprintPoints(s),r=Math.max(.12,(Number(s.r)||.5)-thickness);
      return{outer,inner:circleWorldPoints(s.x,s.y,r,24),thickness};
    }
    // D tower: the same outline shrunk by the wall, vertex for vertex.
    if(s.shape==='dee')return{outer:orientedTowerOutline(s),inner:orientedTowerOutline(s,thickness),thickness};
    const d=rectDims(s),iw=Math.max(.18,d.w-thickness*2),ih=Math.max(.18,d.h-thickness*2);
    return{
      outer:footprintPoints(s),
      inner:rectWorldPoints(s.x,s.y,iw,ih,s.angle||0),
      thickness
    };
  }
  if(s.type==='built'){
    const dx=s.b.x-s.a.x,dy=s.b.y-s.a.y,L=Math.hypot(dx,dy)||1,angle=Math.atan2(dy,dx);
    const center={x:(s.a.x+s.b.x)/2,y:(s.a.y+s.b.y)/2};
    const iw=Math.max(.18,L-thickness*2),ih=Math.max(.18,(Number(s.width)||1)-thickness*2);
    return{
      outer:linePoly(s),
      inner:rectWorldPoints(center.x,center.y,iw,ih,angle),
      thickness
    };
  }
  return{outer:footprintPoints(s),inner:footprintPoints(s),thickness};
}
function cutawayFloorBasis(s,g){
  if(s.type==='built'){
    const dx=s.b.x-s.a.x,dy=s.b.y-s.a.y,L=Math.hypot(dx,dy)||1;
    return{
      center:{x:(s.a.x+s.b.x)/2,y:(s.a.y+s.b.y)/2},
      angle:Math.atan2(dy,dx),
      w:Math.max(.18,L-g.thickness*2),
      h:Math.max(.18,(Number(s.width)||1)-g.thickness*2)
    };
  }
  if(s.shape==='round'){
    const r=Math.max(.12,(Number(s.r)||.5)-g.thickness);
    return{center:{x:s.x,y:s.y},angle:s.angle||0,w:r*2,h:r*2};
  }
  const d=rectDims(s);
  return{
    center:{x:s.x,y:s.y},angle:s.angle||0,
    w:Math.max(.18,d.w-g.thickness*2),
    h:Math.max(.18,d.h-g.thickness*2)
  };
}
// Stone tower storeys command the curtain: one grid for every level. A low ground floor (P1 at
// 1.15) and storeys of 1.20 above it -> floors at 1.15 / 2.35 / 3.55 / 4.75, the terrace at the
// tower height (2.35 + 1.20 per level). A tower of level L has L+1 storeys; the walls take their
// walk from the grid (H1 = P1, H2 = P2 = terrace of an L1 tower), so every wall-walk door opens
// onto a floor and no landing is needed inside.
const TOWER_P1_Z=1.15,TOWER_STOREY_H=1.20;
const CURTAIN_WALK_Z=TOWER_P1_Z+TOWER_STOREY_H;   // top of an H2 wall
function stoneTowerGrid(s){return s?.type==='tower'&&!isWoodTower(s)}
// Storeys (rooms counted from the ground floor) of a tower: L+1 on the stone grid, L otherwise.
function towerStoreyCount(s){return structureLevel(s)+(stoneTowerGrid(s)?1:0)}
function towerUpperFloorZ(s,i){
  if(i<=0)return .055;
  if(stoneTowerGrid(s))return TOWER_P1_Z+TOWER_STOREY_H*(i-1);
  const level=structureLevel(s);return structureHeight(s)*i/level;
}
// Up inner tower: its room is one more floor, on the deck (upInnerTowerGeometry), with its own
// walls (upInnerTowerCutawayGeometry) instead of the tower's.
function upInnerTowerFloor(s){
  const up=s?.type==='tower'&&typeof upInnerTowerGeometry==='function'?upInnerTowerGeometry(s):null;
  return up?{z:(up.cut?up.cut.z:up.h)+.055,material:'stone',turret:true}:null;   // above the cut roof under a pitched top
}
function upInnerTowerCutawayGeometry(s){
  const up=typeof upInnerTowerGeometry==='function'&&upInnerTowerGeometry(s);if(!up)return null;
  const t=.1,c=up.apex,round=up.shape==='round',r=Math.max(.12,up.half-t);
  const inner=round?circleWorldPoints(c.x,c.y,r,24):rectWorldPoints(c.x,c.y,r*2,r*2,s.angle||0);
  return{outer:up.ring,inner,thickness:t,turret:true,round,basis:{center:{x:c.x,y:c.y},angle:s.angle||0,w:r*2,h:r*2},up};
}
function cutawayFloorLevels(s){
  const floors=cutawayFloorLevelsBase(s),turret=upInnerTowerFloor(s);
  return turret&&!cutawaySpiralStair(s)?[...floors,turret]:floors;
}
function cutawayFloorLevelsBase(s){
  // Wide halls keep the full height free: a single ground floor at L2.
  const level=s.type==='built'?builtInteriorFloors(s):structureLevel(s),h=structureHeight(s),floors=[{z:.055,material:'stone'}];
  if(cutawaySpiralStair(s))return floors;
  if(stoneTowerGrid(s)){
    for(let i=1,n=towerStoreyCount(s);i<n;i++)floors.push({z:towerUpperFloorZ(s,i),material:'wood'});
    return floors;
  }
  if(level<=1)return floors;
  if(gateTimberUpper(s))return[...floors,{z:GATE_TIMBER_FLOOR,material:'wood'}];   // the frame's own floor
  // A stone gate's storeys sit on the tower grid above the passage: P1 at the H2 walk (2.35),
  // then 1.20 a storey, so the wall-walks and a flanking stone tower share its floors.
  if(s.type==='gate'){
    for(let i=1;i<level;i++){const z=CURTAIN_WALK_Z+TOWER_STOREY_H*(i-1);floors.push({z:z<h-.6?z:h*i/level,material:'wood'})}
    return floors;
  }
  for(let i=1;i<level;i++)floors.push({z:h*i/level,material:'wood'});
  return floors;
}
// Floor-by-floor cutaway, shared by the castle and the civic buildings (settlement-civic3d.js):
// s.cutawayFloor is the floor in view and the floors above it are taken off. Unset, a castle
// structure shows every floor (its top one is in view) and a civic building opens on the ground
// floor. A subtower follows the ceiling of its parent; timber towers keep their whole model.
function civicFloorCutaway(s){return !!window.ConquerCivic3D?.cutawayActive?.(s)}
function cutawayFloorCount(s){
  if(civicFloorCutaway(s))return window.ConquerCivic3D.floorCount(s);
  if(!s||s.parentTowerId||!cutawayEligible(s)||isWoodTower(s))return 1;
  return cutawayFloorLevels(s).length;
}
function cutawayVisibleFloor(s){
  if(civicFloorCutaway(s))return window.ConquerCivic3D.visibleFloor(s);
  const n=cutawayFloorCount(s);
  return clamp(Number.isInteger(s?.cutawayFloor)?s.cutawayFloor:n-1,0,n-1);
}
// Height (U above the structure's ground) where the castle cutaway is cut: the next floor up.
function cutawayCeilingZ(s){
  if(s?.parentTowerId){const p=State.structures.find(o=>o.id===s.parentTowerId);if(p&&p!==s)return cutawayCeilingZ(p)}
  if(!s||isWoodTower(s))return Infinity;
  const floors=cutawayFloorLevels(s),f=cutawayVisibleFloor(s);
  return f<floors.length-1?floors[f+1].z:Infinity;
}
// The crest (merlons, machicolations, inner roof) goes with the floors above the one in view.
function cutawayCrestHidden(s){return !!s&&structureCutaway(s)&&cutawayCeilingZ(s)<structureHeight(s)-1e-6}
// Floor i (and its room, furniture, ladder) is drawn when it lies below the cut.
function cutawayFloorShown(s,i){const z=cutawayFloorLevels(s)[i]?.z;return !Number.isFinite(z)||z<cutawayCeilingZ(s)-.01}
// Timber upper storey of a small gate: from the room floor to the eaves, jettied over the front
// and the rear (local x), flush with the flanks the walls meet.
function gateTimberFloorZ(s){return GATE_TIMBER_FLOOR}
// Framed top of a W3 tower: from its top floor to the eaves, jettied TOWER_JETTY on all faces.
function towerTimberFloorZ(s){return towerUpperFloorZ(s,structureLevel(s)-1)}
function towerTimberStoreyPoints(s){const d=rectDims(s);return rectWorldPoints(s.x,s.y,d.w+TOWER_JETTY*2,d.h+TOWER_JETTY*2,s.angle||0)}
// Either timber storey (gate or tower): floor height and jettied outline, or null.
function timberStorey(s){
  if(s?.type==='gate'&&gateTimberUpper(s))return{z:gateTimberFloorZ(s),pts:gateTimberStoreyPoints(s)};
  if(s?.type==='tower'&&towerTimberUpper(s))return{z:towerTimberFloorZ(s),pts:towerTimberStoreyPoints(s)};
  if(s?.type==='built'&&builtTimberUpper(s))return{z:builtTimberFloorZ(s),pts:builtTimberStoreyPoints(s)};
  return null;
}
// Timber P1 of a built section: from its upper floor to the eaves; the outline is the roof's
// (pulled back from snapped towers) widened BUILT_JETTY on both long faces.
function builtTimberFloorZ(s){return cutawayFloorLevels(s)[1]?.z??structureHeight(s)/2}
function builtTimberStoreyPoints(s){return builtRoofFootprintPoints({...s,upper:'stone'},BUILT_JETTY)}
function gateTimberStoreyPoints(s){const d=rectDims(s);return rectWorldPoints(s.x,s.y,d.w+GATE_JETTY*2,d.h,s.angle||0)}
function cutawayRoomSlots(s,g=cutawayWallGeometry(s)){
  // slot i is the room on floor i+offset (gates: the ground floor is the passage, no room).
  const floors=cutawayFloorLevels(s),basis=cutawayFloorBasis(s,g),off=functionFloorOffset(s),cap=Math.min(functionCapacity(s),floors.length-off);
  const roles=Array.isArray(s.functions)?s.functions:[];
  const out=[];
  // W4 keep: each room is its own basis, a rectangle of the floor less half a partition wall.
  if(isKeepW4(s)){
    functionSlotLayout(s).forEach((L,i)=>{
      if(!floors[L.floor])return;
      out.push({index:i,floor:L.floor,room:L.room,role:roles[i]||null,size:functionSlotSize(s,i),
        z:floors[L.floor].z,basis:keepRoomBasis(basis,L.rect),g});
    });
    return out;
  }
  const tg=floors.some(f=>f.turret)?upInnerTowerCutawayGeometry(s):null;
  // Stone towers have one storey more than rooms (the tower grid): the turret's room (the last
  // one) goes to the turret floor, the others fill the storeys from the ground up.
  const turretAt=tg?floors.findIndex(f=>f.turret):-1;
  for(let i=0;i<cap;i++){
    const fi=tg&&i===cap-1&&turretAt>=0?turretAt:i+off,f=floors[fi];
    out.push(f.turret&&tg?{index:i,floor:fi,role:roles[i]||null,size:'normal',z:f.z,basis:tg.basis,g:tg,turret:true,round:tg.round}
      :{index:i,floor:fi,role:roles[i]||null,size:functionSlotSize(s,i),z:f.z,basis,g});
  }
  return out;
}
const KEEP_PARTITION=.10,KEEP_PARTITION_H=.62,KEEP_DOORWAY=.34;
function keepRoomBasis(basis,[u0,v0,u1,v1]){
  const t=KEEP_PARTITION/2,x0=-basis.w/2+u0*basis.w+(u0>0?t:0),x1=-basis.w/2+u1*basis.w-(u1<1?t:0);
  const y0=-basis.h/2+v0*basis.h+(v0>0?t:0),y1=-basis.h/2+v1*basis.h-(v1<1?t:0);
  const cu=(x0+x1)/2,cv=(y0+y1)/2,ca=Math.cos(basis.angle),sa=Math.sin(basis.angle);
  return{center:{x:basis.center.x+cu*ca-cv*sa,y:basis.center.y+cu*sa+cv*ca},angle:basis.angle,w:x1-x0,h:y1-y0};
}
// Partition walls of a W4 floor: the inner room edges, in local (u,v) of the floor basis, as
// {a:[u,v],b:[u,v],doors:[t]} with t in [0,1] along a->b. Every stretch between two junctions
// keeps a doorway in its middle, so each room opens on its neighbours. They are cut low
// (KEEP_PARTITION_H) like a dollhouse section, so the rooms behind stay readable.
function keepPartitionSegments(s,floor,basis){
  const rects=keepFloorRooms(s,floor),seen=new Set(),segs=[];
  for(const [u0,v0,u1,v1] of rects)for(const g of [[u1,v0,u1,v1],[u0,v1,u1,v1]]){
    if((g[0]===g[2]&&g[0]>=1)||(g[1]===g[3]&&g[1]>=1))continue;
    const k=g.join(',');if(!seen.has(k)){seen.add(k);segs.push(g)}
  }
  const U=f=>-basis.w/2+f*basis.w,V=f=>-basis.h/2+f*basis.h;
  return segs.map(g=>{
    const vertical=g[0]===g[2],lo=vertical?g[1]:g[0],hi=vertical?g[3]:g[2];
    // Junctions: the ends of the other walls that land inside this one.
    const cuts=[lo,hi];
    for(const o of segs)if(o!==g)for(const [pu,pv] of [[o[0],o[1]],[o[2],o[3]]]){
      const on=vertical?pu===g[0]:pv===g[1],t=vertical?pv:pu;
      if(on&&t>lo+1e-9&&t<hi-1e-9)cuts.push(t);
    }
    cuts.sort((p,q)=>p-q);
    const doors=[];for(let i=0;i+1<cuts.length;i++)doors.push(((cuts[i]+cuts[i+1])/2-lo)/(hi-lo));
    return{a:[U(g[0]),V(g[1])],b:[U(g[2]),V(g[3])],doors};
  });
}
function cutawayRoomPoint(slot,nx=0,ny=0){
  const b=slot.basis,x=nx*b.w*.40,y=ny*b.h*.36,ca=Math.cos(b.angle),sa=Math.sin(b.angle);
  return{x:b.center.x+x*ca-y*sa,y:b.center.y+x*sa+y*ca};
}
function cutawayTransparentFaceIndexes(s,g){
  const n=g.outer.length;if(!n)return new Set();
  const depths=Array.from({length:n},(_,i)=>{
    const j=(i+1)%n;
    return (viewDepthPoint(g.outer[i])+viewDepthPoint(g.outer[j]))/2;
  });

  // Built sections are longitudinal rooms/ranges, not closed boxes.
  // In cutaway keep ONLY the rear long wall. Both short end walls are removed:
  // otherwise they read as arbitrary internal partitions, exactly the artifact
  // visible in the previous prototype.
  if(n===4&&s.type==='built'){
    const frontLong=depths[0]>=depths[2]?0:2;
    return new Set([frontLong,1,3]);
  }

  // Square towers and gatehouses remove the two camera-facing faces.
  if(n===4&&(s.type==='tower'&&s.shape!=='round'||s.type==='gate')){
    const ranked=depths.map((depth,index)=>({depth,index})).sort((a,b)=>b.depth-a.depth);
    return new Set([ranked[0].index,ranked[1].index]);
  }

  // D towers remove every face turned to the camera (half the outline, like the two
  // faces of a square tower): the cut runs through the straight sides or the half round.
  if(s.type==='tower'&&s.shape==='dee'){
    const open=new Set();
    for(let i=0;i<n;i++){
      const a=g.outer[i],b=g.outer[(i+1)%n],L=Math.hypot(b.x-a.x,b.y-a.y)||1,m={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
      let nx=(b.y-a.y)/L,ny=-(b.x-a.x)/L;
      if(nx*(m.x-s.x)+ny*(m.y-s.y)<0){nx=-nx;ny=-ny}
      if(viewDepthPoint({x:m.x+nx*.1,y:m.y+ny*.1})-viewDepthPoint(m)>1e-6)open.add(i);
    }
    return open;
  }

  // Round towers use an approximately 90° camera-facing wedge. The two radial
  // boundaries become the actual masonry section edges.
  if(s.type==='tower'&&s.shape==='round'){
    let peak=0;
    for(let i=1;i<n;i++)if(depths[i]>depths[peak])peak=i;
    const open=new Set();
    for(let d=-3;d<=3;d++)open.add((peak+d+n)%n);
    return open;
  }

  let peak=0;
  for(let i=1;i<n;i++)if(depths[i]>depths[peak])peak=i;
  return new Set([peak]);
}
function cutawayBoundaryVertices(transparent,count){
  const vertices=[];
  for(let v=0;v<count;v++){
    const prev=(v-1+count)%count;
    const next=v;
    if(transparent.has(prev)!==transparent.has(next))vertices.push(v);
  }
  return vertices;
}
function isCastlePart(s){return !s.auto&&['tower','gate','wall','built'].includes(s.type)&&!(s.type==='tower'&&isWoodTower(s))&&!isWoodGate(s)&&!isLonghouse(s)&&!isRaisedPlacementCastlePoint(s)}
function hasCastleSnap(id){return !!id&&State.structures.some(x=>x.id===id&&['tower','gate'].includes(x.type))}
function unionFootprintPoints(s){
  if(!['wall','built'].includes(s.type))return footprintPoints(s);
  let a={...s.a},b={...s.b},dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1,u={x:dx/L,y:dy/L};
  const overlap=clamp(.06+(Number(s.width)||.5)*.22,.09,.28);
  if(hasCastleSnap(s.aSnap))a={x:a.x-u.x*overlap,y:a.y-u.y*overlap};
  if(hasCastleSnap(s.bSnap))b={x:b.x+u.x*overlap,y:b.y+u.y*overlap};
  dx=b.x-a.x;dy=b.y-a.y;const LL=Math.hypot(dx,dy)||1,nx=-dy/LL*s.width/2,ny=dx/LL*s.width/2;
  return[{x:a.x+nx,y:a.y+ny},{x:b.x+nx,y:b.y+ny},{x:b.x-nx,y:b.y-ny},{x:a.x-nx,y:a.y-ny}];
}
function cleanClipRing(ring){
  if(!ring||ring.length<3)return[];
  const pts=ring.map(([x,y])=>({x,y}));
  if(pts.length>1&&Math.abs(pts[0].x-pts.at(-1).x)<1e-8&&Math.abs(pts[0].y-pts.at(-1).y)<1e-8)pts.pop();
  return pts;
}
function castleSideShade(a,b){
  // Use the real edge orientation, not projected screen dx. Opposite faces
  // share a tone while perpendicular faces receive the other tone, exactly
  // like sideA/sideB on the battlement blocks. This stays stable through all
  // four camera rotations and also gives round towers readable faceting.
  const qa=rotateViewPoint(a),qb=rotateViewPoint(b);
  const angle=Math.atan2(qb.y-qa.y,qb.x-qa.x);
  const light=Math.cos(2*(angle-Math.PI/6));
  return light>=0?'#635951':'#514a44';
}
const WINTER_SNOW_TOP='#edf1ed';
const WINTER_SNOW_A='#e7ece8';
const WINTER_SNOW_B='#dce3de';
const WINTER_SNOW_STROKE='rgba(112,124,116,.58)';
function winterSnowColor(normal,snow=WINTER_SNOW_TOP){return (typeof isSnowGround==='function'?isSnowGround():State.season==='winter')?snow:normal}
function drawCastleSelection(){
  // Selection is a dynamic outline, not a cached material tint: all buildings
  // remain legible after selecting them, including wood, civic, houses and sites.
  const s=State.structures?.find(item=>item.id===State.selectedId);
  if(!s||s.type==='road'||s.type==='moat'||s.type==='bridge')return;
  // Only the ground perimeter (h 0): the parts of a house or civic building merge into one outline.
  // A civic follows what stands at its current level, not the L3 footprint.
  const civic=isCivic(s)?((typeof window!=='undefined'&&window.ConquerCivic3D?.builtParts?.(s))||civicParts(s)):null;
  const parts=(s.type==='field'?[fieldPoints(s)]:s.type==='house'?urbanHouseDisplayParts(s).map(part=>part.points):
    civic?civic.map(part=>part.points):[footprintPoints(s)]).filter(points=>points?.length>=3);
  if(!parts.length)return;
  let rings=parts;
  const pc=typeof window!=='undefined'?window.__polygonClipping:null;
  if(pc&&parts.length>1){
    try{rings=pc.union(...parts.map(points=>[points.map(p=>[p.x,p.y])])).flatMap(poly=>poly.map(cleanClipRing)).filter(r=>r.length>=3)}
    catch{rings=parts}
  }
  // Bodies with a real volume hide the ground edges behind them; flat plazas, yards,
  // open industries, fields and construction sites keep the whole perimeter.
  const occluders=s.type==='field'||underConstruction(s)||!(structureHeight(s)>.56)?[]:
    s.type==='house'?parts:civic?civic.filter(part=>!['plaza','square','training'].includes(part.role)).map(part=>part.points):parts;
  withStructureGroundPlane(s,()=>{
    const runs=selectionOutlineRuns(rings,occluders.filter(points=>points?.length>=3));
    ctx.save();
    ctx.lineJoin='round';ctx.lineCap='round';ctx.setLineDash([]);
    // Black keyline provides contrast over snow, sandstone and grass.
    for(const [color,width] of [['rgba(24,16,10,.92)',4.5],['#ffc46e',2.25]]){
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
      for(const run of runs){
        run.points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
        if(run.closed)ctx.closePath();
      }
      ctx.stroke();
    }
    ctx.restore();
  });
}
// Screen polylines of the selection perimeter without the edges hidden behind the
// building volume. A ground edge is behind the volume when, just below it on screen
// (opposite to the projected vertical), lies the footprint of a body that rises.
function selectionOutlineRuns(rings,occluders){
  const inside=(p,poly)=>{
    let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const a=poly[i],b=poly[j];
      if(((a.y>p.y)!==(b.y>p.y))&&(p.x<(b.x-a.x)*(p.y-a.y)/((b.y-a.y)||1e-9)+a.x))hit=!hit;
    }return hit;
  };
  const bases=occluders.map(points=>projectPath(points,.02));
  const runs=[];
  for(const ring of rings){
    const base=projectPath(ring,.02),top=projectPath(ring,1),n=base.length;
    const hidden=base.map((a,i)=>{
      if(!bases.length)return false;
      const j=(i+1)%n,b=base[j];
      let dx=(a.x-top[i].x)+(b.x-top[j].x),dy=(a.y-top[i].y)+(b.y-top[j].y);
      const len=Math.hypot(dx,dy);if(!(len>1e-6))return false;
      // An edge seen edge-on (free camera) runs up the wall's silhouette: the wall hides it.
      const ex=b.x-a.x,ey=b.y-a.y,el=Math.hypot(ex,ey);
      if(el>1e-6&&Math.abs(ex*dy-ey*dx)/(el*len)<.05)return true;
      const probe={x:(a.x+b.x)/2+dx/len*1.5,y:(a.y+b.y)/2+dy/len*1.5};
      return bases.some(poly=>inside(probe,poly));
    });
    if(!hidden.some(Boolean)){runs.push({points:base,closed:true});continue}
    // Start right after a hidden edge so every visible run is one polyline.
    const start=(hidden.indexOf(true)+1)%n;let run=null;
    for(let k=0;k<n;k++){
      const i=(start+k)%n,j=(i+1)%n;
      if(hidden[i]){run=null;continue}
      if(!run){run={points:[base[i]],closed:false};runs.push(run)}
      run.points.push(base[j]);
    }
  }
  return runs;
}

function worldDepth(s){const p=rotateViewPoint(structureCenter(s));return p.x+p.y;}
function pointInScreenPolygon(p,poly){
  let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i],b=poly[j],hit=((a.y>p.y)!==(b.y>p.y))&&(p.x<(b.x-a.x)*(p.y-a.y)/((b.y-a.y)||1e-9)+a.x);if(hit)inside=!inside;
  }return inside;
}
function screenHitStructureBodyAtFootprint(fp,p,h){
  const base=projectPath(fp,0),top=projectPath(fp,h);
  if(pointInScreenPolygon(p,base)||pointInScreenPolygon(p,top))return true;
  for(let i=0;i<fp.length;i++){
    const j=(i+1)%fp.length;
    if(pointInScreenPolygon(p,[base[i],base[j],top[j],top[i]]))return true;
  }
  return false;
}
function screenHitStructureBody(s,p){
  if(s.type==='house'||isCivic(s)){
    const parts=s.type==='house'?urbanHouseDisplayParts(s):civicParts(s);
    const h=structureHeight(s);
    for(const part of parts){
      const ph=part.role==='plaza'?.78:part.role==='tower'?h:Math.min(h,s.type==='church'?2.52:h);
      const fp=part.points,base=projectPath(fp,0),top=projectPath(fp,ph);
      if(pointInScreenPolygon(p,base)||pointInScreenPolygon(p,top))return true;
      for(let i=0;i<fp.length;i++){const j=(i+1)%fp.length;if(pointInScreenPolygon(p,[base[i],base[j],top[j],top[i]]))return true}
    }
    return false;
  }
  const fp=footprintPoints(s);if(fp.length<3)return false;
  if(window.ConquerIndustries?.is(s)){
    const ground=Number.isFinite(s.groundZ)?s.groundZ:window.ConquerIndustries.groundLevel(s);
    return withProjectionGroundZ(ground,()=>screenHitStructureBodyAtFootprint(fp,p,structureHeight(s)));
  }
  const h=structureHeight(s),base=projectPath(fp,0),top=projectPath(fp,h);
  if(pointInScreenPolygon(p,base)||pointInScreenPolygon(p,top))return true;
  for(let i=0;i<fp.length;i++){const j=(i+1)%fp.length;if(pointInScreenPolygon(p,[base[i],base[j],top[j],top[i]]))return true}
  return false;
}
function screenHitStructure(s,p){
  return isPlacementFoundationBuilding(s)
    ?withStructureGroundPlane(s,()=>screenHitStructureBody(s,p))
    :screenHitStructureBody(s,p);
}
