'use strict';
// CONQUER settlement world module — classic-script shared runtime.
function gatePassageInfo(gate,reference=null){
  if(!gate||gate.type!=='gate')return null;
  const d=rectDims(gate),a=gate.angle||0,ux=Math.cos(a),uy=Math.sin(a),vx=-uy,vy=ux;
  const halfLength=d.w/2,halfWidth=Math.min(d.h*.40,.52);
  const sideA={x:gate.x-ux*(halfLength+.20),y:gate.y-uy*(halfLength+.20)};
  const sideB={x:gate.x+ux*(halfLength+.20),y:gate.y+uy*(halfLength+.20)};
  let near=sideA,far=sideB;
  if(reference&&dist(reference,sideB)<dist(reference,sideA)){near=sideB;far=sideA}
  return{
    center:{x:gate.x,y:gate.y},ux,uy,vx,vy,halfLength,halfWidth,
    sideA,sideB,near,far
  };
}
function gatePointInPassage(gate,p,pad=.04){
  const info=gatePassageInfo(gate);if(!info)return false;
  const q=toLocalPoint(gate,p);
  return Math.abs(q.x)<=info.halfLength+pad&&Math.abs(q.y)<=info.halfWidth+pad;
}
function roadUsesGatePassage(road,gate){
  if(!road||!gate||gate.type!=='gate')return false;
  const info=gatePassageInfo(gate),dx=road.b.x-road.a.x,dy=road.b.y-road.a.y,L=Math.hypot(dx,dy)||1;
  const dot=Math.abs((dx/L)*info.ux+(dy/L)*info.uy);
  if(dot<Math.cos(32*Math.PI/180))return false;
  // Wherever the road strip meets the gatehouse its centreline must run inside the passage,
  // entering and leaving by the mouths: a segment ending inside or bending there is fine.
  const a=toLocalPoint(gate,road.a),b=toLocalPoint(gate,road.b),reach=rectDims(gate).h/2+(Number(road.width)||.3)/2;
  const steps=Math.max(4,Math.ceil(L/.05));let inside=false;
  for(let i=0;i<=steps;i++){
    const t=i/steps,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
    if(Math.abs(x)>info.halfLength+.02||Math.abs(y)>reach)continue;
    if(Math.abs(y)>info.halfWidth*.82)return false;
    inside=true;
  }
  return inside;
}
// A road that ends on a bridge end and leaves away from the deck joins the bridge
// instead of overlapping it.
function roadMeetsBridgeEnd(road,bridge){
  if(!road?.a||!road?.b||!['bridge','ramp','stairway'].includes(bridge?.type)||!bridge.a||!bridge.b)return false;
  for(const [end,other] of [['a','b'],['b','a']]){
    const e=bridge[end],o=bridge[other];
    for(const [p,q] of [[road.a,road.b],[road.b,road.a]]){
      if(dist(p,e)>.05)continue;
      if((q.x-e.x)*(e.x-o.x)+(q.y-e.y)*(e.y-o.y)>0)return true;
    }
  }
  return false;
}
function pointSegmentDistance(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,L2=dx*dx+dy*dy;if(!L2)return dist(p,a);const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/L2,0,1);return dist(p,{x:a.x+t*dx,y:a.y+t*dy})}
function segmentsIntersect(a,b,c,d){const cr=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);const a1=cr(a,b,c),a2=cr(a,b,d),a3=cr(c,d,a),a4=cr(c,d,b);return ((a1>0&&a2<0)||(a1<0&&a2>0))&&((a3>0&&a4<0)||(a3<0&&a4>0))}
function roadTouchesPolygon(road,poly,pad=.08){
  if(!poly?.length)return false;
  const clearance=(Number(road.width)||.3)/2+pad;
  if(pointInPolygon(road.a,poly)||pointInPolygon(road.b,poly))return true;
  for(let i=0;i<poly.length;i++){
    const j=(i+1)%poly.length;
    if(segmentsIntersect(road.a,road.b,poly[i],poly[j]))return true;
    if(segmentDistance(road.a,road.b,poly[i],poly[j])<=clearance)return true;
  }
  return false;
}
function manualRoadConflict(road,manual){
  if(!manual)return false;
  // The market is a paved public square; castle gates contain a real traversable passage.
  if(manual.type==='market')return false;
  if(manual.type==='gate'&&roadUsesGatePassage(road,manual))return false;
  if(['bridge','ramp','stairway'].includes(manual.type)&&roadMeetsBridgeEnd(road,manual))return false;
  // Across a moat on the drawbridge of the gate it runs through (ROAD-MOAT-DRAWBRIDGE).
  if(manual.type==='moat'&&State.structures.some(g=>g.type==='gate'&&g.drawbridge?.installed&&
    roadUsesGatePassage(road,g)&&window.ConquerCrossings?.deck?.(g,true)?.ahead?.moat===manual))return false;
  if(['wall','palisade','built'].includes(manual.type)){
    // A wall end seated on a gate flank does not cut the road running through that gate's passage.
    const nearEnd=end=>{
      if(pointSegmentDistance(manual[end],road.a,road.b)>manual.width/2+(road.width||.3)/2)return false;
      const snapId=manual[end+'Snap'],gate=snapId&&State.structures.find(g=>g.id===snapId&&g.type==='gate');
      return !(gate&&roadUsesGatePassage(road,gate));
    };
    return segmentsIntersect(road.a,road.b,manual.a,manual.b)||nearEnd('a')||nearEnd('b');
  }
  if(manual.type==='tower'&&manual.shape==='round'){
    return pointSegmentDistance(manual,road.a,road.b)<=manual.r+(road.width||.3)/2+.08;
  }
  const rings=manual.type==='house'?houseFootprintParts(manual).map(p=>p.points):
    isCivic(manual)?civicParts(manual).map(p=>p.points):
    [footprintPoints(manual)];
  return rings.some(poly=>roadTouchesPolygon(road,poly,.10));
}
function autoOverlapsManual(auto,manual){
  const linear=['wall','palisade','built'].includes(manual.type);
  if(auto.type==='road')return manualRoadConflict(auto,manual);
  const p={x:auto.x,y:auto.y},r=pointRadius(auto);
  if(linear)return pointSegmentDistance(p,manual.a,manual.b)<=r+manual.width/2+.15;
  return dist(p,{x:manual.x,y:manual.y})<=r+pointRadius(manual)+.15;
}
function removeOverlappingAuto(manual){
  let removed=0;const roads=[];
  const clearedHouses=new Set(urbanLotsOverlappingBuilding(manual).map(lot=>lot.houseId));
  for(const house of autoList('house'))if(autoOverlapsManual(house,manual))clearedHouses.add(house.id);
  State.structures=State.structures.filter(s=>{
    // House-owned access spurs disappear with the parcel and must not be repaired.
    if(s.type==='road'&&clearedHouses.has(s.accessFor)){removed++;return false}
    const hit=s.auto&&(clearedHouses.has(s.id)||autoOverlapsManual(s,manual));
    if(hit){removed++;if(s.type==='road')roads.push({...s,a:{...s.a},b:{...s.b}})}
    return !hit;
  });
  // The leftover strip of a merged lot (LOT-MERGE) draws back from the new building.
  if(clearedHouses.size||urbanLots().some(l=>l.merged))invalidateUrbanGeometry();
  return{removed,roads};
}
const ROAD_REPAIR_INDEX_CELL=4;
const ROAD_REPAIR_INDEX_PAD=1;
function roadRepairEntryBounds(entry){
  if(entry.kind==='linear'){
    const pad=(Number(entry.s.width)||0)/2+ROAD_REPAIR_INDEX_PAD;
    return{
      minX:Math.min(entry.s.a.x,entry.s.b.x)-pad,maxX:Math.max(entry.s.a.x,entry.s.b.x)+pad,
      minY:Math.min(entry.s.a.y,entry.s.b.y)-pad,maxY:Math.max(entry.s.a.y,entry.s.b.y)+pad
    };
  }
  if(entry.kind==='circle'){
    const r=entry.r+ROAD_REPAIR_INDEX_PAD;
    return{minX:entry.s.x-r,maxX:entry.s.x+r,minY:entry.s.y-r,maxY:entry.s.y+r};
  }
  const pts=entry.rings.flat();
  if(!pts.length)return{minX:0,maxX:0,minY:0,maxY:0};
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(const p of pts){minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y)}
  return{
    minX:minX-ROAD_REPAIR_INDEX_PAD,maxX:maxX+ROAD_REPAIR_INDEX_PAD,
    minY:minY-ROAD_REPAIR_INDEX_PAD,maxY:maxY+ROAD_REPAIR_INDEX_PAD
  };
}
function roadRepairBlockerEntry(s){
  if(!s||s.type==='road'||s.type==='market'||s.primaryBridgeFor)return null;
  if(['wall','palisade','built'].includes(s.type))return{kind:'linear',s};
  if(s.type==='well')return{kind:'circle',s,r:.62};
  if(s.type==='tower'&&s.shape==='round')return{kind:'circle',s,r:Number(s.r)||.5};

  let rings=[];
  if(s.type==='house')rings=houseFootprintParts(s).map(q=>q.points);
  else if(isCivic(s))rings=civicParts(s).map(q=>q.points);
  else if(s.type==='field')rings=[fieldPoints(s)];
  else if(s.x!=null)rings=[footprintPoints(s)];
  if(!rings.some(poly=>poly?.length))return null;
  return{kind:s.type==='gate'?'gate':'rings',s,rings};
}
function buildRoadRepairSpatialIndex(ignoreIds=[]){
  const ignored=new Set(ignoreIds||[]),cells=new Map(),entries=[];
  const key=(x,y)=>(x+4096)*65536+(y+4096);   // numeric: asked for every sampled road point
  for(const s of State.structures){
    if(ignored.has(s.id))continue;
    const entry=roadRepairBlockerEntry(s);if(!entry)continue;
    entries.push(entry);
    const b=roadRepairEntryBounds(entry);
    const x0=Math.floor(b.minX/ROAD_REPAIR_INDEX_CELL),x1=Math.floor(b.maxX/ROAD_REPAIR_INDEX_CELL);
    const y0=Math.floor(b.minY/ROAD_REPAIR_INDEX_CELL),y1=Math.floor(b.maxY/ROAD_REPAIR_INDEX_CELL);
    for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){
      const k=key(cx,cy),list=cells.get(k);
      if(list)list.push(entry);else cells.set(k,[entry]);
    }
  }
  return{cells,entries,cell:ROAD_REPAIR_INDEX_CELL};
}
function roadRepairIndexedCandidates(index,p){
  if(!index)return null;
  return index.cells.get((Math.floor(p.x/index.cell)+4096)*65536+(Math.floor(p.y/index.cell)+4096))||ROAD_NO_BLOCKERS;
}
const ROAD_NO_BLOCKERS=Object.freeze([]);
function roadRepairEntryBlocksPoint(entry,p,clearance,width){
  const s=entry.s;
  if(entry.kind==='gate'){
    if(gatePointInPassage(s,p,Math.max(.05,width*.10)))return false;
    const q=toLocalPoint(s,p),d=rectDims(s);
    return Math.abs(q.x)<=d.w/2+clearance&&Math.abs(q.y)<=d.h/2+clearance;
  }
  if(entry.kind==='linear'){
    return pointSegmentDistance(p,s.a,s.b)<=Number(s.width)/2+clearance;
  }
  if(entry.kind==='circle'){
    return dist(p,s)<=entry.r+clearance;
  }
  for(const poly of entry.rings){
    if(!poly?.length)continue;
    if(pointInPolygon(p,poly))return true;
    for(let i=0;i<poly.length;i++){
      const j=(i+1)%poly.length;
      if(pointSegmentDistance(p,poly[i],poly[j])<=clearance)return true;
    }
  }
  return false;
}
function roadRepairPointClear(p,width=.30,ignoreIds=[],spatialIndex=null,allowPrimaryNature=false,envIndex=null){
  if(p.x<0||p.x>WORLD||p.y<0||p.y>WORLD||
    (allowPrimaryNature
      ?primaryRoadTerrainBlocked(p,envIndex):environmentBlocksPoint(p,'road',envIndex)))return false;
  const clearance=width/2+.16;

  if(spatialIndex){
    for(const entry of roadRepairIndexedCandidates(spatialIndex,p)){
      if(roadRepairEntryBlocksPoint(entry,p,clearance,width))return false;
    }
    return true;
  }

  const ignored=new Set(ignoreIds||[]);
  for(const s of State.structures){
    if(ignored.has(s.id))continue;
    const entry=roadRepairBlockerEntry(s);if(!entry)continue;
    if(roadRepairEntryBlocksPoint(entry,p,clearance,width))return false;
  }
  return true;
}
function finishRoadWork(work){let step;do{step=work.next()}while(!step.done);return step.value}
function roadRepairSegmentClear(a,b,width=.30,ignoreIds=[],spatialIndex=null,allowPrimaryNature=false){
  return finishRoadWork(roadRepairSegmentWork(a,b,width,ignoreIds,spatialIndex,allowPrimaryNature));
}
// The leg is clear only if every .09U sample is, so their order is free: one sample in 16 first
// (1.4U apart) finds most obstacles after a few tests, then all the others.
function* roadRepairSegmentWork(a,b,width=.30,ignoreIds=[],spatialIndex=null,allowPrimaryNature=false,envIndex=null){
  const L=dist(a,b),steps=Math.max(2,Math.ceil(L/.09));
  const clear=i=>{
    const t=i/steps;
    return roadRepairPointClear({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t},width,ignoreIds,spatialIndex,allowPrimaryNature,envIndex);
  };
  for(let i=0;i<=steps;i+=16){if(i%256===0)yield;if(!clear(i))return false}
  for(let i=1;i<=steps;i++){
    if(i%16===0){yield;continue}
    if(!clear(i))return false;
  }
  return true;
}
function findRoadRepairPath(...args){return finishRoadWork(findRoadRepairWork(...args))}
// Shared point-clear answers for road searches. Valid while every input of roadRepairPointClear
// is unchanged: width, ignored ids, primary mode, the structures list (identity and length), the
// navigation revision (bumped on structure edits) and environmentRevision; dropped after 20 s
// or 900 k points so a long session never holds stale or oversized answers; released when the
// founding main roads are done (releaseRoadRepairPointMemo).
let roadRepairPointMemoState={sig:null,map:null,t:0};
function roadRepairSharedPointMemo(width,ignoreIds,allowPrimaryNature){
  const structures=State.structures,now=performance.now();
  const sig=[width,allowPrimaryNature?1:0,(ignoreIds||[]).join('|'),structures?.length,
    typeof navPerf!=='undefined'?navPerf.navInvalidations||0:0,environmentRevision].join('#');
  const m=roadRepairPointMemoState;
  if(m.map&&m.sig===sig&&m.structures===structures&&now-m.t<20000&&m.map.size<900000)return m.map;
  roadRepairPointMemoState={sig,structures,map:new Map(),t:now};
  return roadRepairPointMemoState.map;
}
function releaseRoadRepairPointMemo(){roadRepairPointMemoState={sig:null,map:null,t:0}}
// ---- Main-road terrain raster -------------------------------------------------------------
// Main-road searches test tens of thousands of nodes, ~18 samples each; the exact terrain test
// (relief bands, shore rocks, forest/sea/pond/mountain polygons, hill ellipses) cost ~20-40 us a
// sample. The same rules are filled ONCE into a 0.25U blocked grid by scanline (polygon rings
// even-odd, so forest grooves stay open), then dilated by one cell so the grid is stricter than
// the exact test. A route found on the grid is re-checked with the exact test before use; any
// miss falls back to the exact search. Player terraforming edits change slopes locally: with any
// edit present the exact test is used. Cached until the environment, relief, shore or canvas change.
const ROAD_RASTER_RES=.25;
let roadRasterState=null,roadSearchRasterExhausted=false;
// Identity of the features a raster depends on: carving a groove in a continuous forest bumps
// environmentRevision after every main road, but those forests never block a main road, so the
// grid stays valid; any change to a blocking feature (reference, outline, holes, ellipse) does not.
function roadBlockerSignature(env,types,skip){
  const sig=[];
  for(const f of env){
    if(!types.has(f?.type)||skip?.(f))continue;
    sig.push(f,f.points,f.points?.length||0,f.holes,f.holes?.length||0,f.x,f.y,f.rx,f.ry,f.angle);
  }
  return sig;
}
const sameSignature=(a,b)=>!!a&&!!b&&a.length===b.length&&a.every((v,i)=>v===b[i]);
function* roadTerrainRasterWork(){
  if(window.ConquerTerraforming?.edits?.().length)return null;
  const env=State.environment||[],shoreData=window.ConquerCoast?.shore?.()||null;
  const sig=roadBlockerSignature(env,ENV_ROAD_BLOCKERS,f=>f.type==='forest'&&f.continuous);
  const st=roadRasterState;
  if(st&&sameSignature(st.sig,sig)&&st.relief===State.relief&&
    st.reliefRev===reliefBandRevision&&st.shore===shoreData&&st.world===WORLD)return st.raster;
  const R=ROAD_RASTER_RES,n=Math.ceil(WORLD/R)+1,grid=new Uint8Array(n*n),xs=[];
  const fillRings=rings=>{
    let minY=Infinity,maxY=-Infinity;
    for(const r of rings)for(const p of r){if(p.y<minY)minY=p.y;if(p.y>maxY)maxY=p.y}
    const y0=Math.max(0,Math.floor(minY/R)),y1=Math.min(n-1,Math.ceil(maxY/R));
    for(let iy=y0;iy<=y1;iy++){
      const yc=(iy+.5)*R;xs.length=0;
      for(const r of rings){const m=r.length;for(let i=0,j=m-1;i<m;j=i++){const a=r[i],b=r[j];
        if((a.y>yc)!==(b.y>yc))xs.push((b.x-a.x)*(yc-a.y)/((b.y-a.y)||1e-9)+a.x)}}
      if(xs.length<2)continue;
      xs.sort((u,v)=>u-v);
      for(let k=0;k+1<xs.length;k+=2){
        const ix0=Math.max(0,Math.ceil(xs[k]/R-.5)),ix1=Math.min(n-1,Math.floor(xs[k+1]/R-.5)),row=iy*n;
        for(let ix=ix0;ix<=ix1;ix++)grid[row+ix]=1;
      }
    }
  };
  const fillEllipse=(f,pad)=>{
    const rx=(Number(f.rx)||0)+pad,ry=(Number(f.ry)||0)+pad,r=Math.max(rx,ry);
    const ca=Math.cos(-(f.angle||0)),sa=Math.sin(-(f.angle||0));
    const x0=Math.max(0,Math.floor((f.x-r)/R)),x1=Math.min(n-1,Math.ceil((f.x+r)/R));
    const y0=Math.max(0,Math.floor((f.y-r)/R)),y1=Math.min(n-1,Math.ceil((f.y+r)/R));
    for(let iy=y0;iy<=y1;iy++)for(let ix=x0;ix<=x1;ix++){
      const dx=(ix+.5)*R-f.x,dy=(iy+.5)*R-f.y,x=dx*ca-dy*sa,y=dx*sa+dy*ca;
      if(x*x/(rx*rx)+y*y/(ry*ry)<=1)grid[ix+iy*n]=1;
    }
  };
  let done=0;
  for(const f of env){
    if(++done%4===0)yield;
    if(!ENV_ROAD_BLOCKERS.has(f?.type))continue;
    if(f.type==='forest'&&f.continuous)continue;          // primary roads cut continuous woodland
    if(f.type==='hill'||f.type==='rough')fillEllipse(f,.45);
    else if(f.points?.length>2)fillRings([f.points,...(f.holes||[]).filter(h=>h?.length>2)]);
  }
  for(const level of reliefLevels())for(const band of reliefEdgeBands(level)){if(band.kind&&band.poly?.length>2)fillRings([band.poly])}
  yield;
  for(const s of shoreData?.stretches||[])if(s.kind==='rocks'&&s.poly?.length>2)fillRings([s.poly]);
  // One-cell dilation (3x3 max), separable, so the grid never admits a sample the exact test refuses
  // because a feature edge fell between cell centres.
  const tmp=new Uint8Array(n*n),out=new Uint8Array(n*n);
  for(let iy=0;iy<n;iy++){
    if(iy%96===0)yield;
    const row=iy*n;
    for(let ix=0;ix<n;ix++)tmp[row+ix]=grid[row+ix]|(ix>0?grid[row+ix-1]:0)|(ix<n-1?grid[row+ix+1]:0);
  }
  for(let iy=0;iy<n;iy++){
    if(iy%96===0)yield;
    const row=iy*n;
    for(let ix=0;ix<n;ix++)out[row+ix]=tmp[row+ix]|(iy>0?tmp[row-n+ix]:0)|(iy<n-1?tmp[row+n+ix]:0);
  }
  const raster={R,n,blocked:p=>{const x=Math.floor(p.x/R),y=Math.floor(p.y/R);return x<0||y<0||x>=n||y>=n||out[x+y*n]===1}};
  // Cells crossed by the .09U samples of a .5U lattice edge, per direction, relative to its start.
  const edgeCells=new Map();
  for(const dx of [-1,0,1])for(const dy of [-1,0,1])if(dx||dy){
    const steps=Math.max(2,Math.ceil(Math.hypot(dx,dy)*.5/.09)),cells=new Map();
    for(let i=0;i<=steps;i++){const t=i/steps,x=Math.floor(dx*.5*t/R),y=Math.floor(dy*.5*t/R);cells.set(x+','+y,[x,y])}
    edgeCells.set(dx*3+dy,[...cells.values()]);
  }
  raster.edgeClear=(a,dx,dy)=>{
    const ax=Math.floor(a.x/R),ay=Math.floor(a.y/R);
    for(const c of edgeCells.get(dx*3+dy)){const x=ax+c[0],y=ay+c[1];if(x<0||y<0||x>=n||y>=n||out[x+y*n]===1)return false}
    return true;
  };
  roadRasterState={sig,relief:State.relief,reliefRev:reliefBandRevision,shore:shoreData,world:WORLD,raster};
  return raster;
}
function* findRoadRepairWork(start,goal,width=.30,pad=8,ignoreIds=[],maxGuard=24000,allowPrimaryNature=false,exact=false){
  const analyticsT0=performance.now();
  const spatialIndex=buildRoadRepairSpatialIndex(ignoreIds);
  // Only the environment features near a point are tested (same order, same answer): the full
  // State.environment loop ran for every sample of every edge.
  const envIndex=roadEnvironmentIndex();
  const raster=allowPrimaryNature&&!exact?yield* roadTerrainRasterWork():null;
  // Numeric memo key, same 1/1000 U rounding as before (no string building per sample).
  // Point answers do not depend on the search box, so consecutive searches with the same
  // inputs (the 12/24/42 U retries of one main-road leg, the legs of one route) share them.
  const pointMemo=raster?null:roadRepairSharedPointMemo(width,ignoreIds,allowPrimaryNature);
  let pointHits=0;
  const pointKey=p=>Math.round(p.x*1000)*4194304+(Math.round(p.y*1000)+2097152);
  const clearance=width/2+.16;
  const pointClear=raster?p=>{
    // Grid terrain + the exact structure test (structures are few and spatially indexed).
    if(p.x<0||p.x>WORLD||p.y<0||p.y>WORLD||raster.blocked(p))return false;
    for(const entry of roadRepairIndexedCandidates(spatialIndex,p))if(roadRepairEntryBlocksPoint(entry,p,clearance,width))return false;
    return true;
  }:p=>{
    const k=pointKey(p),hit=pointMemo.get(k);
    if(hit!==undefined){pointHits++;return hit}
    const ok=roadRepairPointClear(p,width,ignoreIds,spatialIndex,allowPrimaryNature,envIndex);
    pointMemo.set(k,ok);return ok;
  };
  // Each edge is tested once (closed set): its samples go straight to the point memo.
  const sampledClear=(a,b)=>{
    const L=dist(a,b),steps=Math.max(2,Math.ceil(L/.09));
    for(let i=0;i<=steps;i++){
      const t=i/steps,p={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
      if(!pointClear(p))return false;
    }
    return true;
  };
  // On the raster the .09U samples of a lattice edge always fall in the same few cells for each of
  // the 8 directions (nodes lie on cell corners): look those cells up directly. Structures keep the
  // sampled test, needed only where one is indexed near the edge (cells of 4U, node every .5U).
  const structureNear=(a,b)=>spatialIndex.cells.size>0&&(roadRepairIndexedCandidates(spatialIndex,a).length>0||
    roadRepairIndexedCandidates(spatialIndex,b).length>0||roadRepairIndexedCandidates(spatialIndex,{x:a.x,y:b.y}).length>0||
    roadRepairIndexedCandidates(spatialIndex,{x:b.x,y:a.y}).length>0);
  const segmentClear=raster?(a,b,dx,dy)=>{
    if(structureNear(a,b))return sampledClear(a,b);
    if(b.x<0||b.x>WORLD||b.y<0||b.y>WORLD||a.x<0||a.x>WORLD||a.y<0||a.y>WORLD)return false;
    return raster.edgeClear(a,dx,dy);
  }:sampledClear;

  // Main roads may ford watercourses on bridges, but each crossing costs a
  // detour's worth of length: fewest crossings first, then the shortest route.
  // The heuristic adds one penalty per edge-to-edge river still separating a
  // node from the goal (parity mask, updated per step): admissible, and it
  // stops the search from flooding the whole box before an unavoidable bridge.
  const crossingIndex=allowPrimaryNature?riverCrossingIndex():null;
  const crossings=!!crossingIndex?.count,masks=new Map();
  const step=.5;
  const minX=Math.floor((Math.min(start.x,goal.x)-pad)/step),maxX=Math.ceil((Math.max(start.x,goal.x)+pad)/step);
  const minY=Math.floor((Math.min(start.y,goal.y)-pad)/step),maxY=Math.ceil((Math.max(start.y,goal.y)+pad)/step);
  // Node state in typed arrays over the search box (index = column + row * width).
  const boxW=maxX-minX+1,boxH=maxY-minY+1;
  const key=(x,y)=>(x-minX)+(y-minY)*boxW,pos=(x,y)=>({x:x*step,y:y*step});
  function* nearestFree(p){
    const cx=Math.round(p.x/step),cy=Math.round(p.y/step);let best=null,bestD=Infinity;
    for(let r=0;r<=6;r++)for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++){
      if(dy===-r)yield;
      if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
      const x=cx+dx,y=cy+dy,q=pos(x,y);
      if(x<minX||x>maxX||y<minY||y>maxY||!pointClear(q))continue;
      const d=dist(p,q);if(d<bestD){best={x,y,q};bestD=d}
    }
    return best;
  }
  const s=yield* nearestFree(start),g=yield* nearestFree(goal);
  if(!s||!g){
    // The dilated grid can close a gap the exact test leaves open: retry exactly before giving up.
    if(raster)return yield* findRoadRepairWork(start,goal,width,pad,ignoreIds,maxGuard,allowPrimaryNature,true);
    window.__conquerAnalytics?.measure('ROAD_REPAIR',performance.now()-analyticsT0,{
      found:false,reason:'endpoint',blockers:spatialIndex.entries.length,
      pointMemo:pointMemo?.size||0,pointHits
    });
    return null;
  }

  const open=new PeasantMinHeap(),gScore=new Float64Array(boxW*boxH).fill(Infinity);
  const came=new Int32Array(boxW*boxH).fill(-1),closed=new Uint8Array(boxW*boxH);
  gScore[key(s.x,s.y)]=0;
  const startMask=crossings?riverSeparationMask(s.q,g.q):0;masks.set(key(s.x,s.y),startMask);
  open.push({x:s.x,y:s.y,f:dist(s.q,g.q)+bitCount(startMask)*RIVER_CROSSING_PENALTY});
  const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  let found=null,guard=0;
  while(open.length&&guard++<maxGuard){
    if(guard%16===0)yield;
    const cur=open.pop(),ck=key(cur.x,cur.y);if(closed[ck])continue;closed[ck]=1;
    if(cur.x===g.x&&cur.y===g.y){found=cur;break}
    const cp=pos(cur.x,cur.y);
    for(const [dx,dy] of dirs){
      const nx=cur.x+dx,ny=cur.y+dy;if(nx<minX||nx>maxX||ny<minY||ny>maxY)continue;
      const nk=key(nx,ny),np=pos(nx,ny);
      if(closed[nk]||!pointClear(np))continue;
      // A crossing only adds cost: an edge that is no improvement without it needs no test.
      if(gScore[ck]+Math.hypot(dx,dy)*step>=gScore[nk])continue;
      if(!segmentClear(cp,np,dx,dy))continue;
      const cross=crossings?riverCrossingStep(cp,np,crossingIndex):null;
      const tentative=gScore[ck]+Math.hypot(dx,dy)*step+(cross?cross.n*RIVER_CROSSING_PENALTY:0);
      if(tentative>=gScore[nk])continue;
      gScore[nk]=tentative;came[nk]=ck;
      const mask=cross?(masks.get(ck)||0)^cross.flip:0;if(cross)masks.set(nk,mask);
      open.push({x:nx,y:ny,f:tentative+dist(np,g.q)+bitCount(mask)*RIVER_CROSSING_PENALTY});
    }
  }

  const telemetry={
    guard,blockers:spatialIndex.entries.length,
    pointMemo:pointMemo?.size||0,pointHits,raster:!!raster
  };
  if(!found){
    // Box exhausted on the stricter grid: a narrow gap may be open in the exact test. The caller's
    // wider boxes come first (still on the grid); minimalCrossingRoadLeg runs one exact search
    // only if none of them finds a route (roadSearchRasterExhausted).
    if(raster&&!open.length)roadSearchRasterExhausted=true;
    window.__conquerAnalytics?.measure('ROAD_REPAIR',performance.now()-analyticsT0,{found:false,...telemetry});
    return null;
  }
  const rev=[];let k=key(found.x,found.y);
  while(k>=0){rev.push(pos(minX+k%boxW,minY+Math.floor(k/boxW)));k=came[k]}
  rev.reverse();
  if(pointClear(start))rev[0]={...start};
  if(pointClear(goal))rev[rev.length-1]={...goal};
  if(raster){
    // The route must pass the exact test too (same .09U sampling as the search).
    let checked=0;
    for(let i=1;i<rev.length;i++){
      const a=rev[i-1],b=rev[i],steps=Math.max(2,Math.ceil(dist(a,b)/.09));
      for(let j=0;j<=steps;j++){
        if(++checked%64===0)yield;
        const t=j/steps,p={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
        if(!roadRepairPointClear(p,width,ignoreIds,spatialIndex,allowPrimaryNature,envIndex)){
          window.__conquerAnalytics?.event('ROAD_RASTER_FALLBACK',{at:p,points:rev.length},'info',2000);
          return yield* findRoadRepairWork(start,goal,width,pad,ignoreIds,maxGuard,allowPrimaryNature,true);
        }
      }
    }
  }
  window.__conquerAnalytics?.measure('ROAD_REPAIR',performance.now()-analyticsT0,{found:true,points:rev.length,...telemetry});
  return rev;
}
function* simplifyRoadRepairWork(points,width=.30,ignoreIds=[],allowPrimaryNature=false){
  if(!points||points.length<=2)return points||[];
  // A main-road shortcut must never add river crossings to the routed path
  // (a straight chord across a meander would cross the same river twice).
  const index=allowPrimaryNature?riverCrossingIndex():null,prefix=[0];
  for(let k=1;k<points.length;k++){
    if(k%4===0)yield;
    prefix.push(prefix[k-1]+(index?.count?riverCrossingCount(points[k-1],points[k],index):0));
  }
  // Same answers as the full scans of structures and environment, only near each sample.
  const envIndex=roadEnvironmentIndex();let blockers=null,structures=null,count=-1,revision=-1;
  const spatialIndex=()=>{
    const rev=typeof navPerf!=='undefined'?navPerf.navInvalidations||0:0;
    if(!blockers||structures!==State.structures||count!==State.structures.length||rev!==revision){
      blockers=buildRoadRepairSpatialIndex(ignoreIds);structures=State.structures;count=structures.length;revision=rev;
    }
    return blockers;
  };
  const out=[points[0]];let i=0;
  while(i<points.length-1){
    let chosen=i+1;
    for(let j=points.length-1;j>i+1;j--){
      if(index?.count&&riverCrossingCount(points[i],points[j],index)>prefix[j]-prefix[i])continue;
      if(yield* roadRepairSegmentWork(points[i],points[j],width,ignoreIds,spatialIndex(),allowPrimaryNature,envIndex)){chosen=j;break}
    }
    out.push(points[chosen]);i=chosen;
  }
  return out;
}
function reactiveRoadExists(a,b,eps=.24){
  return roadList().some(r=>(dist(r.a,a)<eps&&dist(r.b,b)<eps)||(dist(r.a,b)<eps&&dist(r.b,a)<eps));
}
function addReactiveRoadPolyline(...args){return finishRoadWork(addReactiveRoadWork(...args))}
function* addReactiveRoadWork(points,template={},meta={},stillValid=()=>true){
  if(!points||points.length<2)return 0;
  const width=Number(template.width)||.30,clean=yield* simplifyRoadRepairWork(points,width,meta.ignoreIds||[]);
  if(!stillValid())return 0;
  let added=0,total=Math.max(1,clean.length-1);
  for(let i=0;i<clean.length-1;i++){
    const a=clean[i],b=clean[i+1];if(dist(a,b)<.24||reactiveRoadExists(a,b))continue;
    const road={
      id:uid(),type:'road',auto:true,roadClass:meta.roadClass||'reactive',
      a:{...a},b:{...b},width,appeal:.95,reactive:true,
      parentRoadId:template.parentRoadId||null
    };
    if(template.routeId)road.routeId=template.routeId;
    if(Number.isFinite(template.routeSeq))road.routeSeq=template.routeSeq+i/total;
    if(meta.repairFor)road.repairFor=meta.repairFor;
    if(meta.accessFor)road.accessFor=meta.accessFor;
    if(meta.branchTargetId)road.branchTargetId=meta.branchTargetId;
    if(!meta.instant)beginConstruction(road);
    State.structures.push(road);added++;
  }
  return added;
}
function mainRoadRouteDeleted(routeId){return (State.village.deletedMainRoutes||[]).includes(routeId)}
function arterialRoutePlan(routeId){
  return mainRoadRouteDeleted(routeId)?null:ensureRoadPlan().find(r=>r.id===routeId)||null;
}
function arterialSegmentOrderValue(r){
  return Number.isFinite(Number(r.routeSeq))?Number(r.routeSeq):0;
}
function arterialRouteContinuous(routeId){
  const well=State.structures.find(s=>s.id===State.village.wellId),plan=arterialRoutePlan(routeId);
  const roads=routeRoads(routeId);if(!well||!plan||!roads.length)return false;
  let cursor={x:well.x,y:well.y};
  for(const r of roads){
    if(dist(cursor,r.a)<=.42)cursor={...r.b};
    else if(dist(cursor,r.b)<=.42)cursor={...r.a};
    else return false;
  }
  return dist(cursor,plan.target)<=.65;
}
function arterialSourceSegments(routeId,displaced=[]){
  const map=new Map();
  for(const r of [...routeRoads(routeId),...(displaced||[])]){
    if(r.routeId!==routeId)continue;
    const key=(Number.isFinite(Number(r.routeSeq))?Number(r.routeSeq).toFixed(5):r.id);
    // Prefer the displaced/original segment when duplicate metadata exists.
    map.set(key,r);
  }
  return [...map.values()].sort((a,b)=>arterialSegmentOrderValue(a)-arterialSegmentOrderValue(b));
}
function arterialSafeWaypoints(routeId,displaced=[]){
  const well=State.structures.find(s=>s.id===State.village.wellId),plan=arterialRoutePlan(routeId);
  if(!well||!plan)return[];
  const source=arterialSourceSegments(routeId,displaced),width=.62,ignore=[well.id];
  const pts=[{x:well.x,y:well.y}];

  // Preserve the established arterial geometry wherever it is still valid,
  // unless it bridges rivers more often than the map forces: then reroute.
  const sourcePoints=source.length?[{x:well.x,y:well.y},...source.map(r=>r.b)]:[];
  const extraBridges=source.length&&finishRoadWork(polylineRiverCrossingsWork(sourcePoints))>minimumRiverCrossings(sourcePoints[0],sourcePoints.at(-1));
  for(const r of extraBridges?[]:source){
    const p={...r.b};
    if(dist(p,pts.at(-1))<.45)continue;
    if(roadRepairPointClear(p,width,ignore))pts.push(p);
  }

  if(plan.connected||plan.planningToBorder||!source.length){
    if(dist(pts.at(-1),plan.target)>.35)pts.push({...plan.target});
  }else if(source.length){
    // An incomplete route should only be rebuilt to its previous frontier,
    // never be magically completed to the border.
    const frontier={...source.at(-1).b};
    if(dist(pts.at(-1),frontier)>.35)pts.push(frontier);
  }
  return pts;
}
function* buildArterialRepairWork(routeId,displaced=[]){
  const well=State.structures.find(s=>s.id===State.village.wellId),waypoints=arterialSafeWaypoints(routeId,displaced);
  if(!well||waypoints.length<2)return null;
  const width=.62,ignore=[well.id],full=[waypoints[0]];
  for(let i=0;i<waypoints.length-1;i++){
    const a=full.at(-1),b=waypoints[i+1];
    // Forest belts, hill contours and river meanders can require detours beyond
    // the local 12U corridor. Widen only while the leg is missing or still
    // crosses a river; each search yields cooperatively to keep founding responsive.
    let leg=yield* minimalCrossingRoadLeg(a,b,width,ignore,[[12,60000],[24,85000],[42,130000]],pad=>
      window.__conquerAnalytics?.event('ARTERIAL_DETOUR_RETRY',{routeId,pad,from:a,to:b},'warn',5000));
    // If a broad woodland makes the original gate on the border unreachable,
    // choose another *clear* entrance on the SAME map edge instead of cutting
    // down trees or leaving one of the four master roads disconnected.
    if((!leg||leg.length<2)&&i===waypoints.length-2){
      const plan=arterialRoutePlan(routeId),edge=plan?.edge,old=plan?.target;
      if(edge&&old){
        const preferred=String(edge).startsWith('hex:')?(State.village.borderEntries?.find(e=>e.edge===edge)?.t??.5):edge==='north'||edge==='south'?old.x/WORLD:old.y/WORLD;
        const alternatives=BORDER_ENTRY_BACKUP_FRACTIONS
          .filter(t=>Math.abs(t-preferred)>.001)
          .sort((a,b)=>Math.abs(a-preferred)-Math.abs(b-preferred));
        for(const t of alternatives){
          const alt=edgeSample(edge,t);
          if(primaryRoadTerrainBlocked(alt))continue;
          const option=(yield* roadRepairSegmentWork(a,alt,width,ignore,null,true))
            ?[a,alt]
            :yield* findRoadRepairWork(a,alt,width,48,ignore,180000,true);
          if(!option||option.length<2)continue;
          plan.target={x:alt.x,y:alt.y,edge};
          const entry=State.village.borderEntries?.find(e=>e.edge===edge);
          if(entry){entry.x=alt.x;entry.y=alt.y;entry.t=t;entry.index=-1;entry.id='border-'+edge+'-alternate-'+Math.round(t*100)}
          plan.entryId=entry?.id||plan.entryId;
          window.__conquerAnalytics?.event('ARTERIAL_ENTRY_REROUTED',{
            routeId,edge,oldTarget:old,newTarget:plan.target
          },'info');
          leg=option;break;
        }
      }
    }
    if(!leg||leg.length<2)return null;
    for(let j=1;j<leg.length;j++){
      const p=leg[j];if(dist(full.at(-1),p)>.08)full.push(p);
    }
  }
  return yield* simplifyRoadRepairWork(full,width,ignore,true);
}
function subdivideRoadPolyline(points,maxLen=5.0){
  if(!points||points.length<2)return points||[];
  const out=[{...points[0]}];
  for(let i=0;i<points.length-1;i++){
    const a=points[i],b=points[i+1],L=dist(a,b),n=Math.max(1,Math.ceil(L/maxLen));
    for(let k=1;k<=n;k++){
      const t=k/n;out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
    }
  }
  return out;
}
function refreshStaleHouseRoadRefs(){
  const roads=roadList(true);if(!roads.length)return;
  for(const h of autoList('house')){
    if(h.roadId&&State.structures.some(r=>r.id===h.roadId&&r.type==='road'))continue;
    let best=null,bestD=Infinity;
    for(const r of roads){
      const d=pointSegmentDistance(h,r.a,r.b);
      if(d<bestD){best=r;bestD=d}
    }
    if(best)h.roadId=best.id;
  }
}
function rebuildArterialRoute(...args){return finishRoadWork(rebuildArterialWork(...args))}
// The polyline about to be built, leg by leg, with the same width, ignore list and nature rule
// as the search. Synchronous and spatially indexed, so nothing can be placed between this check
// and the commit that follows it.
function arterialPolylineStillClear(points){
  const well=State.structures.find(s=>s.id===State.village.wellId),ignore=well?[well.id]:[];
  const index=buildRoadRepairSpatialIndex(ignore);
  for(let i=0;i+1<points.length;i++)if(!roadRepairSegmentClear(points[i],points[i+1],.62,ignore,index,true))return false;
  return true;
}
// changedSince(): true when the map changed while this route was being planned. The road is
// then checked again just before the commit and dropped only if it is actually blocked.
// readyPath: a path already searched while the village was being named (planFoundingRoadsAhead).
function* rebuildArterialWork(routeId,displaced=[],stillValid=()=>true,changedSince=()=>false,readyPath=null){
  const plan=arterialRoutePlan(routeId);
  let path=readyPath;
  if(!path){
    // The (river-aware) path search is cancellable at every cooperative step too.
    const pathWork=buildArterialRepairWork(routeId,displaced);let pathStep;
    while(!(pathStep=pathWork.next()).done){if(!stillValid()||mainRoadRouteDeleted(routeId))return 0;yield}
    path=pathStep.value;
  }
  if(!stillValid()||mainRoadRouteDeleted(routeId))return 0;
  if(!plan||!path||path.length<2)return 0;

  // Prepare bridges cooperatively without publishing partial topology or forest
  // cuts. A navigation change can cancel this entire replacement up to commit.
  const pts=subdivideRoadPolyline(alignedRiverRoadPolyline(path),ROAD_RULES.arterialSegmentMax);
  const prepared=[];let added=0,parent=null;
  for(let i=0;i<pts.length-1;i++){
    if(!stillValid()||mainRoadRouteDeleted(routeId))return 0;
    const a=pts[i],b=pts[i+1];if(dist(a,b)<.18)continue;
    const road={
      id:uid(),type:'road',auto:true,roadClass:'arterial',routeId,routeSeq:added,
      a:{...a},b:{...b},width:.62,appeal:1,parentRoadId:parent,
      reactive:true,arterialRebuilt:true
    };
    // Route repair is topology restoration, not a new growth event: it becomes usable immediately.
    const bridges=yield* primaryRoadBridgesWork(road,()=>stillValid()&&!mainRoadRouteDeleted(routeId),routeId,prepared);
    if(!stillValid()||mainRoadRouteDeleted(routeId))return 0;
    prepared.push(road,...bridges);parent=road.id;added++;
    yield;
  }
  if(!stillValid()||mainRoadRouteDeleted(routeId))return 0;
  // No yield from here to the commit: a change seen by changedSince() is either checked now or
  // happens after the road exists (and then repairs it like any other blocked road).
  if(changedSince()&&!arterialPolylineStillClear(pts))return 0;
  const oldRoadIds=new Set(routeRoads(routeId).map(r=>r.id)),roadIds=new Set(roadList().map(r=>r.id));
  // Decks that leave with the old roads, or whose road was already taken away by what displaced it.
  const decksLeave=State.structures.some(s=>s.primaryBridgeFor&&(oldRoadIds.has(s.primaryBridgeFor)||!roadIds.has(s.primaryBridgeFor)));
  State.structures=State.structures.filter(r=>!(r.type==='road'&&r.routeId===routeId)&&!oldRoadIds.has(r.primaryBridgeFor)).concat(prepared);
  if(decksLeave)syncPrimaryRoadBridges();   // this road, or another main road, may have been crossing on one of them
  for(const road of prepared)if(isPrimaryRoad(road))carveForestGroove(road);
  refreshStaleHouseRoadRefs();
  invalidateNavigation();
  return added;
}
function reconcileArterialRoutes(){
  let changed=0;
  for(const route of ensureRoadPlan()){
    const roads=routeRoads(route.id);
    if(roads.length&&!arterialRouteContinuous(route.id))changed+=rebuildArterialRoute(route.id,[]);
  }
  return changed;
}
function repairDisplacedRoads(displaced,manual){
  let added=0;
  const all=displaced||[],arterialIds=[...new Set(all.filter(r=>r.routeId).map(r=>r.routeId))];

  // Primary roads are repaired as complete ordered routes, not as isolated deleted pieces.
  for(const routeId of arterialIds){
    const affected=all.filter(r=>r.routeId===routeId);
    const rebuilt=rebuildArterialRoute(routeId,affected);
    if(rebuilt)added+=rebuilt;
    else{
      // Conservative fallback: if a full route cannot be resolved, at least try each missing span.
      for(const old of affected){
        const well=State.structures.find(s=>s.id===State.village.wellId),ignore=well?[well.id]:[];
        const path=findRoadRepairPath(old.a,old.b,Number(old.width)||.62,12,ignore,50000);
        if(path)added+=addReactiveRoadPolyline(path,old,{repairFor:manual.id,roadClass:'arterial-repair'});
      }
    }
  }

  for(const old of all.filter(r=>!r.routeId)){
    const path=findRoadRepairPath(old.a,old.b,Number(old.width)||.30,10,[]);
    if(path)added+=addReactiveRoadPolyline(path,old,{repairFor:manual.id,roadClass:old.roadClass||'repair'});
  }
  return added;
}
function gateMainRouteId(gate){return 'gate-main:'+gate.id}
function gateMainTrunkProjection(gate,point){
  const ownRoute=gateMainRouteId(gate);
  let best=null,bestD=Infinity;
  for(const r of primaryRoadList(true)){
    if(r.routeId===ownRoute||r.roadClass==='arterial-gate')continue;
    const q=closestPointOnSegment(point,r.a,r.b),d=dist(point,q);
    if(d<bestD){best={road:r,point:q,d};bestD=d}
  }
  return best;
}
function gateMainTopologyKey(gate){
  const d=rectDims(gate),parts=[
    gate.id,
    Number(gate.x).toFixed(2),Number(gate.y).toFixed(2),
    Number(gate.angle||0).toFixed(3),
    Number(d.w).toFixed(2),Number(d.h).toFixed(2)
  ];
  const trunks=primaryRoadList(true)
    .filter(r=>r.routeId!==gateMainRouteId(gate)&&r.roadClass!=='arterial-gate')
    .map(r=>[
      r.routeId||r.id,
      Number(r.a.x).toFixed(1),Number(r.a.y).toFixed(1),
      Number(r.b.x).toFixed(1),Number(r.b.y).toFixed(1)
    ].join(':'))
    .sort();
  parts.push(trunks.join('|'));
  return parts.join('#');
}
function gateMainRouteContinuous(gate){
  const roads=routeRoads(gateMainRouteId(gate));
  if(!roads.length)return false;

  const passage=gatePassageInfo(gate);if(!passage)return false;
  const endpoints=[passage.sideA,passage.sideB];
  const trunk=gateMainTrunkProjection(gate,{x:gate.x,y:gate.y});
  if(!trunk)return false;

  // Follow the stored route from the trunk-side endpoint through the gate.
  let cursor={...trunk.point};
  for(const r of roads){
    if(dist(cursor,r.a)<=.72)cursor={...r.b};
    else if(dist(cursor,r.b)<=.72)cursor={...r.a};
    else return false;
  }
  return Math.min(dist(cursor,endpoints[0]),dist(cursor,endpoints[1]))<=.90;
}
function buildGateMainConnection(...args){return finishRoadWork(buildGateMainConnectionWork(...args))}
function* buildGateMainConnectionWork(gate,force=false,stillValid=()=>true){
  if(!gate||gate.type!=='gate'||underConstruction(gate)||mainRoadRouteDeleted(gateMainRouteId(gate)))return 0;
  const routeId=gateMainRouteId(gate),attemptKey=gateMainTopologyKey(gate);

  if(!force&&gateMainRouteContinuous(gate)){
    gate.gateMainAttemptKey=attemptKey;
    gate.gateMainBlocked=false;
    return 0;
  }
  // A failed path search is deterministic for the same gate + primary-road
  // topology. Never repeat it on maintenance/completion until topology changes.
  if(!force&&gate.gateMainBlocked&&gate.gateMainAttemptKey===attemptKey)return 0;

  const trunk=gateMainTrunkProjection(gate,{x:gate.x,y:gate.y});
  if(!trunk){
    gate.gateMainAttemptKey=attemptKey;
    gate.gateMainBlocked=true;
    return 0;
  }

  // The trunk projection determines which mouth is inside. The generated route
  // runs from the primary network, through the gate, to the exterior mouth.
  const passage=gatePassageInfo(gate,trunk.point);if(!passage)return 0;
  const width=.62,ignore=[];
  let approach;
  if(yield* roadRepairSegmentWork(trunk.point,passage.near,width,ignore)){
    approach=[{...trunk.point},{...passage.near}];
  }else{
    // This is intentionally a short local repair search, not a settlement-wide
    // well→gate A*. The primary road already provides global connectivity.
    approach=yield* findRoadRepairWork(trunk.point,passage.near,width,10,ignore,18000);
  }
  if(!stillValid())return 0;
  if(!approach||approach.length<2){
    gate.gateMainAttemptKey=attemptKey;
    gate.gateMainBlocked=true;
    return 0;
  }

  const full=approach.slice();
  for(const p of [passage.center,passage.far]){
    if(dist(full.at(-1),p)>.08)full.push({...p});
  }
  if(!(yield* roadRepairSegmentWork(passage.near,passage.center,width,ignore))||
     !(yield* roadRepairSegmentWork(passage.center,passage.far,width,ignore))){
    if(!stillValid())return 0;
    gate.gateMainAttemptKey=attemptKey;
    gate.gateMainBlocked=true;
    return 0;
  }

  const clean=yield* simplifyRoadRepairWork(full,width,ignore),pts=subdivideRoadPolyline(clean,ROAD_RULES.arterialSegmentMax);
  if(!stillValid())return 0;
  if(pts.length<2){
    gate.gateMainAttemptKey=attemptKey;
    gate.gateMainBlocked=true;
    return 0;
  }

  const oldRoadIds=new Set(routeRoads(routeId).map(r=>r.id));
  State.structures=State.structures.filter(r=>!(r.type==='road'&&r.routeId===routeId)&&!oldRoadIds.has(r.primaryBridgeFor));
  let added=0,parent=trunk.road.id;
  for(let i=0;i<pts.length-1;i++){
    const a=pts[i],b=pts[i+1];if(dist(a,b)<.16)continue;
    const road={
      id:uid(),type:'road',auto:true,roadClass:'arterial-gate',
      routeId,routeSeq:added,a:{...a},b:{...b},width,appeal:1,
      parentRoadId:parent,gateFor:gate.id,reactive:true
    };
    State.structures.push(road);if(isPrimaryRoad(road))autoPrimaryRoadBridges(road);parent=road.id;added++;
  }
  if(!added){
    gate.gateMainAttemptKey=attemptKey;
    gate.gateMainBlocked=true;
    return 0;
  }

  gate.gateMainAttemptKey=attemptKey;
  gate.gateMainBlocked=false;
  refreshStaleHouseRoadRefs();
  invalidateNavigation();
  return added;
}
function reconcileGateMainConnections(force=false){
  let changed=0;
  const liveGateIds=new Set();
  for(const gate of State.structures){
    if(gate.type!=='gate'||underConstruction(gate))continue;
    liveGateIds.add(gate.id);
    changed+=buildGateMainConnection(gate,force);
  }
  const before=State.structures.length;
  State.structures=State.structures.filter(s=>!s.gateFor||liveGateIds.has(s.gateFor));
  changed+=before-State.structures.length;
  return changed;
}
// Village wells. The founding well (State.village.wellId) owns the four border main roads,
// the village seed and the economy charter. Later wells are ordinary buildings: each one is
// an expansion centre (zones, houses, fire brigades) and joins the founding well's network
// with one main road. Any completed well can be designated the village centre (default: the
// founding well); wells that are not the centre may carry a quarter name.
function foundingWell(){return State.structures.find(s=>s.id===State.village?.wellId&&s.type==='well')||null}
function villageWells(completedOnly=true){return State.structures.filter(s=>s.type==='well'&&(!completedOnly||!underConstruction(s)))}
function villageCenterWell(){
  const id=State.village?.centerWellId;
  return (id&&State.structures.find(s=>s.id===id&&s.type==='well'))||foundingWell();
}
function isVillageCenterWell(s){return s?.type==='well'&&villageCenterWell()?.id===s.id}
// Growth centres: the founding well first (so a one-well village behaves exactly as before).
function villageGrowthCentres(){
  const founding=foundingWell();if(!founding||underConstruction(founding))return[];
  return[founding,...villageWells().filter(s=>s!==founding)];
}
const WELL_NAME_MAX=32;
function sanitizeWellName(name){return String(name??'').replace(/\s+/g,' ').trim().slice(0,WELL_NAME_MAX)}
function wellDisplayName(s){
  if(s?.type!=='well')return'';
  return isVillageCenterWell(s)?(State.village?.name||''):(s.wellName||'');
}
function wellMainRouteId(well){return 'well-main:'+well.id}
function wellMainRoads(well){return routeRoads(wellMainRouteId(well))}
function wellMainTopologyKey(well,founding){
  return [well.id,Number(well.x).toFixed(2),Number(well.y).toFixed(2),founding.id,Number(founding.x).toFixed(2),Number(founding.y).toFixed(2),
    primaryRoadList(true).filter(r=>r.routeId!==wellMainRouteId(well)).length].join('#');
}
// The route is continuous when it chains from the well to the founding well or to another main road.
function wellMainRouteContinuous(well){
  const founding=foundingWell(),roads=wellMainRoads(well);
  if(!founding||!roads.length)return false;
  let cursor={x:well.x,y:well.y};
  for(const r of roads){
    if(dist(cursor,r.a)<=.42)cursor={...r.b};
    else if(dist(cursor,r.b)<=.42)cursor={...r.a};
    else return false;
  }
  if(dist(cursor,founding)<=.72)return true;
  const own=wellMainRouteId(well);
  return primaryRoadList(true).some(r=>r.routeId!==own&&pointSegmentDistance(cursor,r.a,r.b)<=.72);
}
// Stop the route where it first meets the existing main-road network: a T-junction, not a
// parallel road running into the founding well's plaza.
function wellMainTruncateAtNetwork(path,ownRoute){
  const roads=primaryRoadList(true).filter(r=>r.routeId!==ownRoute),out=[{...path[0]}];
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i];let hit=null,best=Infinity;
    for(const r of roads){
      const p=segmentIntersectionPoint(a,b,r.a,r.b);if(!p)continue;
      const d=dist(a,p);if(d<best&&dist(path[0],p)>=.6){best=d;hit=p}
    }
    if(hit){out.push(hit);return out}
    out.push({...b});
  }
  return out;
}
function buildWellMainConnection(...args){return finishRoadWork(buildWellMainConnectionWork(...args))}
function* buildWellMainConnectionWork(well,force=false,stillValid=()=>true){
  const founding=foundingWell();
  if(!well||well.type!=='well'||!founding||well.id===founding.id||underConstruction(well)||!State.village.founded)return 0;
  const routeId=wellMainRouteId(well);
  if(mainRoadRouteDeleted(routeId))return 0;
  const attemptKey=wellMainTopologyKey(well,founding);
  if(!force&&wellMainRouteContinuous(well)){well.wellMainAttemptKey=attemptKey;well.wellMainBlocked=false;return 0}
  if(!force&&well.wellMainBlocked&&well.wellMainAttemptKey===attemptKey)return 0;
  const width=.62,ignore=[well.id,founding.id],start={x:well.x,y:well.y},goal={x:founding.x,y:founding.y};
  const path=yield* minimalCrossingRoadLeg(start,goal,width,ignore,[[10,70000],[22,140000]]);
  if(!stillValid())return 0;
  if(!path||path.length<2){well.wellMainAttemptKey=attemptKey;well.wellMainBlocked=true;return 0}
  const clean=yield* simplifyRoadRepairWork(path,width,ignore,true);
  if(!stillValid())return 0;
  const pts=subdivideRoadPolyline(alignedRiverRoadPolyline(wellMainTruncateAtNetwork(clean,routeId)),ROAD_RULES.arterialSegmentMax);
  const oldRoadIds=new Set(wellMainRoads(well).map(r=>r.id));
  State.structures=State.structures.filter(r=>!(r.type==='road'&&r.routeId===routeId)&&!oldRoadIds.has(r.primaryBridgeFor));
  let added=0,parent=null;
  for(let i=0;i<pts.length-1;i++){
    const a=pts[i],b=pts[i+1];if(dist(a,b)<.16)continue;
    const road={id:uid(),type:'road',auto:true,roadClass:'arterial-well',routeId,routeSeq:added,
      a:{...a},b:{...b},width,appeal:1,parentRoadId:parent,wellFor:well.id,reactive:true};
    State.structures.push(road);autoPrimaryRoadBridges(road);parent=road.id;added++;
  }
  well.wellMainAttemptKey=attemptKey;well.wellMainBlocked=!added;
  if(added){refreshStaleHouseRoadRefs();invalidateNavigation()}
  return added;
}
function reconcileWellMainConnections(force=false){
  let changed=0;
  const live=new Set();
  for(const well of villageWells()){
    live.add(well.id);
    changed+=buildWellMainConnection(well,force);
  }
  const before=State.structures.length;
  // A road whose well is gone (or became the founding well) is dropped with it.
  State.structures=State.structures.filter(s=>!s.wellFor||live.has(s.wellFor)&&s.wellFor!==State.village.wellId);
  changed+=before-State.structures.length;
  return changed;
}
function nearestPrimaryRoadProjection(p){
  let best=null,bestD=Infinity;
  for(const r of primaryRoadList(true)){
    const q=closestPointOnSegment(p,r.a,r.b),d=dist(p,q);
    if(d<bestD){best={road:r,point:q,d};bestD=d}
  }
  return best;
}
function fieldRoadAccessPoint(field,target){
  if(field.type==='field'){
    const poly=fieldPoints(field);let best=null,bestD=Infinity;
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],dx=b.x-a.x,dy=b.y-a.y;
      const t=clamp(((target.x-a.x)*dx+(target.y-a.y)*dy)/(dx*dx+dy*dy),0,1);
      const edge={x:a.x+t*dx,y:a.y+t*dy},d=dist(edge,target);
      if(d<bestD){best=edge;bestD=d}
    }
    const dx=best.x-field.x,dy=best.y-field.y,L=Math.hypot(dx,dy)||1;
    return{x:best.x+dx/L*.28,y:best.y+dy/L*.28};
  }
  const q=toLocalPoint(field,target),hw=Math.max(.1,(Number(field.w)||2)/2),hh=Math.max(.1,(Number(field.h)||2)/2);
  let x=clamp(q.x,-hw,hw),y=clamp(q.y,-hh,hh);
  const nx=Math.abs(q.x)/hw,ny=Math.abs(q.y)/hh;
  if(nx>=ny)x=(q.x>=0?1:-1)*hw;
  else y=(q.y>=0?1:-1)*hh;
  const edge=houseLocalToWorld(field,x,y),center={x:field.x,y:field.y};
  const dx=edge.x-center.x,dy=edge.y-center.y,L=Math.hypot(dx,dy)||1;
  return{x:edge.x+dx/L*.28,y:edge.y+dy/L*.28};
}
function settlementRoadAccessPoint(s,target){
  if(s.type==='house')return houseDoorInfo(s).outside;
  if(s.type==='field')return fieldRoadAccessPoint(s,target);
  if(s.type==='market')return marketRoadAccessPoint(s,target);
  if(s.type==='training')return fieldRoadAccessPoint({...s,w:5,h:4},target);
  if(s.type==='tavern'||s.type==='church')return civicEntranceInfo(s)?.outside||structureCenter(s);
  // Industries and storage yards: the footprint edge facing the road, just outside it.
  if(s.type==='storageYard'||window.ConquerIndustries?.is(s)){
    const spec=window.ConquerIndustries?.definition?.(s);
    return fieldRoadAccessPoint({...s,w:Number(s.w)||spec?.w||2,h:Number(s.h)||spec?.h||2},target);
  }
  return structureCenter(s);
}
// Every building people enter or work at is linked to the main network by a secondary
// (access) road. Towers get their own service branch, gates and wells their own main roads,
// civic annexes share their parent's road; walls, bridges and open venues have no entrance.
// qa/access-roads-regression.cjs audits every placeable type against this rule.
function structureNeedsAccessRoad(s){
  if(!s||s.type==='road')return false;
  return s.type==='house'||s.type==='field'||isCivic(s)||s.type==='storageYard'||!!window.ConquerIndustries?.is(s);
}
function settlementAccessTargets(){
  return State.structures.filter(s=>!underConstruction(s)&&structureNeedsAccessRoad(s));
}
function towerSecondaryBranchAccessPoint(tower,target){
  if(!tower||tower.type!=='tower'||tower.parentTowerId)return null;
  // A raised keep entrance: the service road ends at the foot of the stair.
  const keepFoot=window.ConquerKeepEntrance?.footPoint?.(tower);
  if(keepFoot)return keepFoot;

  // Masonry towers use their real ground-floor front door. Timber towers do
  // not have a masonry door, so their facing direction defines the service entrance.
  if(!isWoodTower(tower)&&typeof towerDoorSpecs==='function'){
    const front=towerDoorSpecs(tower).find(spec=>spec.kind==='front');
    if(front){
      return{
        x:front.contact.x+front.outward.x*.30,
        y:front.contact.y+front.outward.y*.30
      };
    }
    // A corner square tower without a ground-floor door gets no service road.
    if(typeof squareTowerGroundDoorBlocked==='function'&&squareTowerGroundDoorBlocked(tower))return null;
  }

  const a=Number(tower.angle)||0,ray={x:tower.x+Math.cos(a)*4,y:tower.y+Math.sin(a)*4};
  const edge=typeof boundaryPoint==='function'?boundaryPoint(tower,ray):{x:tower.x,y:tower.y};
  return{x:edge.x+Math.cos(a)*.30,y:edge.y+Math.sin(a)*.30};
}
function towerSecondaryBranchCandidates(tower){
  const out=[];
  for(const gate of State.structures){
    if(gate.type!=='gate'||underConstruction(gate))continue;
    const passage=gatePassageInfo(gate,tower);if(!passage)continue;
    out.push({id:gate.id,type:'gate',point:{...passage.near},distance:dist(tower,passage.near)});
  }
  for(const well of villageWells())out.push({id:well.id,type:'well',point:{x:well.x,y:well.y},distance:dist(tower,well)});
  return out.sort((a,b)=>a.distance-b.distance);
}
function towerSecondaryRoads(towerId){
  return State.structures.filter(r=>r.type==='road'&&r.roadClass==='secondary-tower'&&r.accessFor===towerId);
}
function removeTowerSecondaryBranch(towerId){
  const before=State.structures.length;
  State.structures=State.structures.filter(r=>!(r.type==='road'&&r.roadClass==='secondary-tower'&&r.accessFor===towerId));
  const removed=before-State.structures.length;
  if(removed)invalidateNavigation(false);
  return removed;
}
function ensureTowerSecondaryBranch(...args){return finishRoadWork(ensureTowerSecondaryBranchWork(...args))}
function* ensureTowerSecondaryBranchWork(tower,instant=false,stillValid=()=>true){
  if(!tower||tower.type!=='tower'||tower.parentTowerId||underConstruction(tower))return 0;
  if(towerSecondaryRoads(tower.id).length)return 0;

  const width=.28,candidates=towerSecondaryBranchCandidates(tower);
  for(const target of candidates){
    const start=towerSecondaryBranchAccessPoint(tower,target.point),goal=target.point;
    if(!start||dist(start,goal)<.58)continue;
    const ignore=[tower.id];
    if(target.type==='well')ignore.push(target.id);

    let path;
    if(yield* roadRepairSegmentWork(start,goal,width,ignore))path=[start,goal];
    else path=yield* findRoadRepairWork(start,goal,width,14,ignore,60000);
    if(!stillValid())return 0;
    if(!path||path.length<2)continue;

    const added=yield* addReactiveRoadWork(path,{width},{
      accessFor:tower.id,
      branchTargetId:target.id,
      roadClass:'secondary-tower',
      ignoreIds:ignore,
      instant
    },stillValid);
    if(added)return added;
  }
  return 0;
}
function rebuildTowerSecondaryBranch(tower,instant=true){
  if(!tower||tower.type!=='tower')return 0;
  const removed=removeTowerSecondaryBranch(tower.id);
  const added=ensureTowerSecondaryBranch(tower,instant);
  return removed+added;
}
function reconcileTowerSecondaryBranches(limit=Infinity,instant=false){
  let changed=0,done=0;
  const liveTargets=new Set(
    State.structures
      .filter(s=>(s.type==='gate'||s.type==='well')&&!underConstruction(s))
      .map(s=>s.id)
  );

  for(const tower of State.structures){
    if(done>=limit)break;
    if(tower.type!=='tower'||tower.parentTowerId||underConstruction(tower))continue;

    const existing=towerSecondaryRoads(tower.id);
    const stale=existing.some(r=>r.branchTargetId&&!liveTargets.has(r.branchTargetId));
    if(existing.length&&!stale)continue;
    if(stale)changed+=removeTowerSecondaryBranch(tower.id);

    const n=ensureTowerSecondaryBranch(tower,instant);
    if(n){changed+=n;done++}
  }
  if(changed)invalidateNavigation(false);
  return changed;
}
function rebuildSecondaryRoadsOnLoad(){
  let removed=0;
  State.structures=State.structures.filter(s=>{
    // Primary arterial routes and gate-main routes always carry routeId.
    // Everything else is derived access geometry and is rebuilt from current
    // entrances/fields against the current primary network on every reload.
    if(s.type==='road'&&!s.routeId){removed++;return false}
    return true;
  });
  State.village.accessRoadVersion=2;
  refreshStaleHouseRoadRefs();
  invalidateNavigation();
  return removed;
}
function ensureSettlementRoadAccess(...args){return finishRoadWork(ensureSettlementRoadAccessWork(...args))}
function* ensureSettlementRoadAccessWork(s,instant=false,stillValid=()=>true){
  if(!s||underConstruction(s))return 0;
  if(State.structures.some(r=>r.type==='road'&&r.accessFor===s.id))return 0;
  const nearest=nearestPrimaryRoadProjection(structureCenter(s));if(!nearest)return 0;
  const start=settlementRoadAccessPoint(s,nearest.point),goal=nearest.point;
  if(!start||dist(start,goal)<.58)return 0;
  const width=s.type==='market'?.34:s.type==='field'?.26:.30;
  const ignore=[s.id];
  let path;
  if(yield* roadRepairSegmentWork(start,goal,width,ignore))path=[start,goal];
  else path=yield* findRoadRepairWork(start,goal,width,10,ignore,45000);
  if(!stillValid())return 0;
  if(!path||path.length<2)return 0;
  return yield* addReactiveRoadWork(path,{width,parentRoadId:nearest.road.id},{
    accessFor:s.id,roadClass:'access-primary',ignoreIds:ignore,instant
  },stillValid);
}
function reconcileSettlementAccessRoads(limit=Infinity,instant=false){
  let changed=0,done=0;
  for(const s of settlementAccessTargets()){
    if(done>=limit)break;
    if(State.structures.some(r=>r.type==='road'&&r.accessFor===s.id))continue;
    const n=ensureSettlementRoadAccess(s,instant);
    if(n){changed+=n;done++}
  }
  if(changed)invalidateNavigation(false);
  return changed;
}
function marketRoadAccessPoint(s,target){
  const q=toLocalPoint(s,target),m=Math.max(Math.abs(q.x),Math.abs(q.y),.001),scale=2.04/m;
  return houseLocalToWorld(s,q.x*scale,q.y*scale);
}
function reconcileReactiveRoadNetwork(){
  let changed=0;
  changed+=reconcileArterialRoutes();
  changed+=reconcileGateMainConnections(false);
  changed+=reconcileWellMainConnections(false);
  // This entry point is used after load, when derived branches must be restored
  // as existing geometry rather than re-enter construction.
  changed+=reconcileTowerSecondaryBranches(Infinity,true);
  changed+=reconcileSettlementAccessRoads(Infinity,true);
  if(changed)invalidateNavigation(false);
  return changed;
}
function nearestRoadInfo(p,roads){let best={d:Infinity,angle:0};for(const r of roads){const d=pointSegmentDistance(p,r.a,r.b);if(d<best.d)best={d,angle:Math.atan2(r.b.y-r.a.y,r.b.x-r.a.x)}}return best}
function autoBlocked(candidate,placed,manual,margin=.2){
  const p={x:candidate.x,y:candidate.y},r=pointRadius(candidate)+margin;
  if(environmentBlocksPoint(p,'settlement'))return true;
  for(const s of manual){if(['wall','palisade','built'].includes(s.type)){if(pointSegmentDistance(p,s.a,s.b)<=r+s.width/2)return true}else if(s.x!=null&&dist(p,s)<=r+pointRadius(s))return true}
  for(const s of placed){
    if(s.type==='road'||candidate.type==='house'&&s.type==='field')continue;
    if(dist(p,s)<=r+pointRadius(s)+margin)return true
  }
  return false;
}
function biomeHash(name){let h=2166136261>>>0;for(const ch of name){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
// Mountain base as an irregular star: convex spurs (ridges) alternate with concave notches
// (valleys), so the facets fanned to the apex read as crests and gullies, not a smooth cone.
const MOUNTAIN_STAR=true;
function makeMountainStarPoints(rnd,x,y,rx,ry,count){
  const arms=Math.max(4,Math.round(count/4)),n=arms*2,step=Math.PI*2/n,phase=rnd()*step*2,points=[];
  for(let i=0;i<n;i++){
    const spur=i%2===0,a=phase+i*step+(rnd()-.5)*step*.55;
    const r=spur?.92+rnd()*.22:.48+rnd()*.24;
    points.push({x:x+Math.cos(a)*rx*r,y:y+Math.sin(a)*ry*r});
  }
  return points;
}
function makeEnvBlob(rnd,type,x,y,rx,ry,fill,edge,count=22,jitter=.16){
  if(type==='mountain'&&MOUNTAIN_STAR)return{id:'env-'+type+'-'+Math.round(x*10)+'-'+Math.round(y*10),type,points:makeMountainStarPoints(rnd,x,y,rx,ry,count),fill,edge,x,y,rx,ry};
  const points=[];for(let i=0;i<count;i++){const a=Math.PI*2*i/count,j=1+(rnd()-.5)*2*jitter;points.push({x:x+Math.cos(a)*rx*j,y:y+Math.sin(a)*ry*j})}
  return{id:'env-'+type+'-'+Math.round(x*10)+'-'+Math.round(y*10),type,points,fill,edge,x,y,rx,ry};
}
// Meandering watercourse across the map: two sine bends (long meanders plus tighter
// wiggles) and a little smoothed noise, sampled every 2.5U.
function makeEnvWater(rnd,type){
  if(type==='river')return makeBoundaryRiver(rnd);
  const horizontal=rnd()>.30,river=type==='river',pts=[],step=2.5,n=Math.round(WORLD/step);
  const base=70+rnd()*60;
  const a1=river?biomeRand(rnd,14,22):biomeRand(rnd,9,15),f1=river?biomeRand(rnd,1.5,2.5):biomeRand(rnd,2,3.5);
  const a2=river?biomeRand(rnd,4,7):biomeRand(rnd,3,5),f2=biomeRand(rnd,4,6.5);
  const p1=rnd()*Math.PI*2,p2=rnd()*Math.PI*2;
  let noise=0;
  for(let i=0;i<=n;i++){
    const t=i/n;noise=noise*.8+(rnd()-.5)*1.6;
    const off=clamp(base+a1*Math.sin(t*Math.PI*2*f1+p1)+a2*Math.sin(t*Math.PI*2*f2+p2)+noise,8,WORLD-8);
    pts.push(horizontal?{x:t*WORLD,y:off}:{x:off,y:t*WORLD});
  }
  return{id:'env-'+type,type,points:pts,width:river?WATER_WIDTH.river:WATER_WIDTH.stream,fill:river?'#3a7684':'#4f8d95',edge:river?'#88b4b8':'#9cc6c6'};
}
// Real terrain water, shared by collision, navigation, banks and both renderers.
// Keep existing saved landscapes intact: this policy applies when generating a river.
// Hex/organic local map: the regional river is the border with the neighbours across it,
// so the course follows that stretch of the build outline, meandering a few U either side.
function makeRegionalBorderRiver(rnd){
  const demo=window.__CONQUER_REGIONAL_DEMO__,shape=window.ConquerLocalShape?.current?.();
  const ids=demo?.shape?.riverNeighbors;
  if(!shape||!Array.isArray(ids)||!ids.length)return null;
  const path=shape.borderPath(ids);
  if(!path)return null;
  const width=WATER_WIDTH.river,phase=rnd()*Math.PI*2,phase2=rnd()*Math.PI*2,wave=biomeRand(rnd,38,60),amp=biomeRand(rnd,2,3.5);
  let s=0;const points=[];
  for(let i=0;i<path.length;i++){
    if(i)s+=Math.hypot(path[i].x-path[i-1].x,path[i].y-path[i-1].y);
    const a=path[Math.max(0,i-2)],b=path[Math.min(path.length-1,i+2)],dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1;
    const off=amp*Math.sin(s/wave*Math.PI*2+phase)+amp*.4*Math.sin(s/wave*Math.PI*5.3+phase2);
    points.push({x:path[i].x-dy/l*off,y:path[i].y+dx/l*off});
  }
  return{id:'env-river',type:'river',points,width,fill:'#3a7684',edge:'#88b4b8',
    boundaryPolicy:4,boundarySide:'hex:'+ids.join(','),regionalBorderRiver:true,riverNeighbors:[...ids],meanderModel:'regional-border'};
}
function makeBoundaryRiver(rnd,preferredSide){
  const regional=preferredSide?null:makeRegionalBorderRiver(rnd);
  if(regional)return regional;
  const requested=window.__CONQUER_REGIONAL_DEMO__?.riverSides;
  const accepted=Array.isArray(requested)?requested.filter(s=>['west','north','east','south'].includes(s)):[];
  const sides=['west','north','east','south'].includes(preferredSide)?[preferredSide]:accepted.length?accepted:['west','north','east','south'];
  const side=sides[Math.floor(rnd()*sides.length)],width=WATER_WIDTH.river;
  // Integrate heading over arc length, rather than prescribing y = sin(x).
  // Leopold/Wolman: meander wavelength ~11 widths, bend radius ~2.3 widths.
  // Each half-meander gets its own radius and turning angle, giving rounded,
  // asymmetric bends without repeating one template or scaling it after placement.
  let chosen=null;
  for(let attempt=0;attempt<80&&!chosen;attempt++){
    const path=[{x:0,y:0}],bends=[];let x=0,y=0,sign=rnd()<.5?-1:1;
    const initialPhase=rnd()*.7;
    for(let bend=0;x<WORLD&&bend<30;bend++){
      const radius=width*(2+rnd()),angle=1+rnd()*.5;
      const length=Math.PI*radius*angle,steps=Math.ceil(length/.65),ds=length/steps;
      const start=bend===0?initialPhase:0;
      bends.push({radius,angle,length});
      for(let i=Math.floor(start*steps);i<steps&&x<WORLD;i++){
        const theta=sign*angle*Math.sin(Math.PI*(i+.5)/steps);
        const dx=ds*Math.cos(theta),dy=ds*Math.sin(theta),t=Math.min(1,(WORLD-x)/dx);
        x+=dx*t;y+=dy*t;path.push({x,y});
      }
      sign=-sign;
    }
    const interior=path.filter(p=>p.x>=BUILD_MIN+12&&p.x<=BUILD_MAX-12);
    if(x<WORLD||!interior.length)continue;
    const depth=9+rnd()*3,shift=BUILD_MIN+depth-Math.max(...interior.map(p=>p.y));
    const low=Math.min(...path.map(p=>p.y))+shift,high=Math.max(...path.map(p=>p.y))+shift;
    if(low<width+1||high>BUILD_MIN+20)continue;
    // Translate the accepted course inward, preserving the seeded bend geometry.
    chosen={path:path.map(p=>({x:p.x,y:p.y+shift+15})),bends};
  }
  // A valid candidate must exist for the seeded bounded-angle family; surface a
  // failure instead of silently reverting to a repeated artificial wave.
  if(!chosen)throw new Error('Boundary river placement failed');
  const points=chosen.path.map(p=>side==='west'?{x:p.y,y:p.x}:side==='east'?{x:WORLD-p.y,y:p.x}:
    side==='south'?{x:p.x,y:WORLD-p.y}:p);
  return{id:'env-river',type:'river',points,width,fill:'#3a7684',edge:'#88b4b8',
    boundaryPolicy:3,boundarySide:side,inwardOffset:15,meanderModel:'arc-length-heading',meanderBends:chosen.bends};
}
// Watercourse widths (U). Saved landscapes from before the widening are brought up to them
// on load (widenWatercourses), so old maps get the wider rivers and streams too.
const WATER_WIDTH=Object.freeze({river:4.4,stream:1.8});
function widenWatercourses(env=State.environment){
  for(const f of env||[])if(!f.delta&&WATER_WIDTH[f.type]&&!(Number(f.width)>=WATER_WIDTH[f.type]))f.width=WATER_WIDTH[f.type];
}
// The sea covers at most 30% of the map: its mean coast depth is held at or under 60U,
// so the coast reaches into the buildable zone (50U) and leaves room for harbours.
const SEA_MAX_COVERAGE=.30;
function makeEnvSea(rnd){
  const sides=['north','east','south','west'],side=sides[Math.floor(rnd()*sides.length)],coast=[],n=14;
  const waves=Array.from({length:n+1},(_,i)=>Math.sin(i/n*Math.PI*2+rnd()*1.2)*5+(rnd()-.5)*5);
  const meanWave=waves.reduce((s,w)=>s+w,0)/waves.length;
  const depth=Math.min(46+rnd()*12,WORLD*SEA_MAX_COVERAGE-Math.max(0,meanWave)-.5);
  for(let i=0;i<=n;i++){
    const t=i/n,wave=waves[i];
    if(side==='north')coast.push({x:t*WORLD,y:depth+wave});
    if(side==='south')coast.push({x:t*WORLD,y:WORLD-depth-wave});
    if(side==='west')coast.push({x:depth+wave,y:t*WORLD});
    if(side==='east')coast.push({x:WORLD-depth-wave,y:t*WORLD});
  }
  let points;
  if(side==='north')points=[{x:0,y:0},{x:WORLD,y:0},...coast.slice().reverse()];
  else if(side==='south')points=[...coast,{x:WORLD,y:WORLD},{x:0,y:WORLD}];
  else if(side==='west')points=[{x:0,y:0},...coast,{x:0,y:WORLD}];
  else points=[{x:WORLD,y:0},{x:WORLD,y:WORLD},...coast.slice().reverse()];
  return{id:'env-sea',type:'sea',side,points,coastline:coast,fill:'#23505a',edge:'#86b3b5'};
}
const LANDSCAPE_GENERATION_VERSION=4;
function reliefShuffle(list,rnd){
  for(let i=list.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
  return list;
}
function reliefEdgeWidth(kind){return kind==='steep'?.5:2}
const STEEP_RATIO_BY_LEVEL=Object.freeze({1:.20,2:.30,3:.40,4:.50,5:.60});
const RELIEF_MAX_EDGE=4;
const RELIEF_L1_MIN_GAP=3;
function resampleClosedPolygonMaxEdge(points,maxLen=RELIEF_MAX_EDGE){
  const out=[];
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length],L=dist(a,b),steps=Math.max(1,Math.ceil(L/maxLen));
    for(let j=0;j<steps;j++){
      const t=j/steps;
      out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
    }
  }
  return out;
}
function assignSteepEdgesByLevel(relief,rnd){
  const groups=new Map();
  for(const hill of relief.hills||[])for(const level of hill.levels||[]){
    level.edgeKinds=Array(level.top?.length||0).fill('gentle');
    const h=level.z1;
    if(!groups.has(h))groups.set(h,[]);
    for(let i=0;i<level.edgeKinds.length;i++)groups.get(h).push({level,index:i});
  }
  for(const [h,refs] of groups){
    reliefShuffle(refs,rnd);
    const ratio=STEEP_RATIO_BY_LEVEL[h]??.20;
    const count=Math.min(refs.length,Math.round(refs.length*ratio));
    for(let i=0;i<count;i++)refs[i].level.edgeKinds[refs[i].index]='steep';
  }
}
function makeProceduralHill(rnd,index,spec=null){
  const controlCount=12+Math.floor(rnd()*5),maxHeight=spec?.maxHeight??(index===0?5:2+Math.floor(rnd()*4));
  const center=spec?.center??{x:-18+rnd()*(WORLD+36),y:-18+rnd()*(WORLD+36)};
  const rx=spec?.rx??22+rnd()*16,ry=spec?.ry??15+rnd()*13,angle=spec?.angle??rnd()*Math.PI;
  const ca=Math.cos(angle),sa=Math.sin(angle),angles=[];
  const phaseA=rnd()*Math.PI*2,phaseB=rnd()*Math.PI*2,lobeScale=spec?.lobeScale??1;
  for(let i=0;i<controlCount;i++)angles.push(i/controlCount*Math.PI*2+(rnd()-.5)*.055);
  const control=angles.map(a=>{
    const rr=1
      +Math.sin(a*2+phaseA)*(.055+rnd()*.025)*lobeScale
      +Math.sin(a*3+phaseB)*(.035+rnd()*.018)*lobeScale
      +(rnd()-.5)*.035;
    const x=Math.cos(a)*rx*rr,y=Math.sin(a)*ry*rr;
    return{x:center.x+x*ca-y*sa,y:center.y+x*sa+y*ca};
  });
  const base=resampleClosedPolygonMaxEdge(control,RELIEF_MAX_EDGE);
  const levels=Array.from({length:maxHeight},(_,i)=>({
    id:`hill-${index+1}-l${i+1}`,hillId:`hill-${index+1}`,level:i+1,z0:i,z1:i+1,
    center:{x:center.x,y:center.y},
    gentleBase:2,steepBase:.5,edgeKinds:[],multiEdges:[],top:[]
  }));
  levels[0].top=base;
  levels[0].edgeKinds=Array(base.length).fill('gentle');
  const multiEligibleRatio=maxHeight>1?Math.min(.92,.36*maxHeight/(maxHeight-1)):0;
  for(let l=1;l<maxHeight;l++){
    const prev=levels[l-1],cur=levels[l],n=prev.top.length,refs=Array.from({length:n},(_,i)=>i);
    reliefShuffle(refs,rnd);
    prev.multiEdges=refs.slice(0,Math.min(n,Math.round(n*multiEligibleRatio)));
    const multi=new Set(prev.multiEdges);
    const raw=prev.top.map((p,i)=>{
      const d=dist(p,center)||1,prevEdge=(i-1+n)%n;
      const stacked=multi.has(i)||multi.has(prevEdge);
      let inset=stacked?.9+rnd()*.35:3.6+rnd()*1.8;
      inset=Math.min(inset,d*.20);
      const factor=Math.max(.48,(d-inset)/d),vx=p.x-center.x,vy=p.y-center.y;
      return{x:center.x+vx*factor,y:center.y+vy*factor};
    });
    cur.top=resampleClosedPolygonMaxEdge(raw,RELIEF_MAX_EDGE);
    cur.edgeKinds=Array(cur.top.length).fill('gentle');
  }
  return{id:`hill-${index+1}`,center,rx,ry,maxHeight,levels};
}
function hillIntersectsWorld(hill){
  const pts=hill.levels[0]?.top||[];if(!pts.length)return false;
  const minX=Math.min(...pts.map(p=>p.x))-2,maxX=Math.max(...pts.map(p=>p.x))+2;
  const minY=Math.min(...pts.map(p=>p.y))-2,maxY=Math.max(...pts.map(p=>p.y))+2;
  return maxX>=0&&minX<=WORLD&&maxY>=0&&minY<=WORLD;
}
function hillL1Gap(a,b){
  const pa=a?.levels?.[0]?.top||[],pb=b?.levels?.[0]?.top||[];
  if(pa.length<3||pb.length<3)return Infinity;
  const ba=environmentPolygonBounds(pa),bb=environmentPolygonBounds(pb),far=RELIEF_L1_MIN_GAP+1;
  if(ba.minX>bb.maxX+far||bb.minX>ba.maxX+far||ba.minY>bb.maxY+far||bb.minY>ba.maxY+far)return far;
  if(polygonsOverlapSimple(pa,pb))return 0;
  return polygonGap(pa,pb);
}
function hillSpacingOk(hill,hills){
  return hills.every(other=>hillL1Gap(hill,other)>=RELIEF_L1_MIN_GAP-.001);
}
function reliefFootprintContains(p){
  for(const hill of State.relief?.hills||[]){
    const level=hill.levels?.[0];if(!level?.top?.length)continue;
    if(pointInPolygon(p,level.top))return true;
    for(const band of reliefEdgeBands(level))if(pointInPolygon(p,band.poly))return true;
  }
  return false;
}
function estimateReliefCoverage(samples=56){
  if(!State.relief?.hills?.length)return 0;
  let covered=0,total=samples*samples;
  for(let iy=0;iy<samples;iy++){
    const y=(iy+.5)/samples*WORLD;
    for(let ix=0;ix<samples;ix++){
      const x=(ix+.5)/samples*WORLD;
      if(reliefFootprintContains({x,y}))covered++;
    }
  }
  return covered/total;
}
function reliefStats(){
  let edges=0,steep=0,multi=0,maxHeight=0,maxEdge=0,minL1Gap=Infinity;
  const steepByLevel={};
  for(const hill of State.relief?.hills||[]){
    maxHeight=Math.max(maxHeight,hill.maxHeight||0);
    for(const level of hill.levels||[]){
      const kinds=level.edgeKinds||[],h=level.z1;
      edges+=kinds.length;
      const levelSteep=kinds.filter(k=>k==='steep').length;
      steep+=levelSteep;multi+=level.multiEdges?.length||0;
      if(!steepByLevel[h])steepByLevel[h]={edges:0,steep:0,ratio:0};
      steepByLevel[h].edges+=kinds.length;steepByLevel[h].steep+=levelSteep;
      for(let i=0;i<(level.top?.length||0);i++)maxEdge=Math.max(maxEdge,dist(level.top[i],level.top[(i+1)%level.top.length]));
    }
  }
  for(const h of Object.keys(steepByLevel)){
    const s=steepByLevel[h];s.ratio=s.edges?s.steep/s.edges:0;
  }
  const hills=State.relief?.hills||[];
  for(let i=0;i<hills.length;i++)for(let j=i+1;j<hills.length;j++)minL1Gap=Math.min(minL1Gap,hillL1Gap(hills[i],hills[j]));
  return{
    coverage:estimateReliefCoverage(64),
    steepRatio:edges?steep/edges:0,
    steepByLevel,
    multiRatio:edges?multi/edges:0,
    maxHeight,maxEdge,
    minL1Gap:Number.isFinite(minL1Gap)?minL1Gap:null,
    hillCount:hills.length
  };
}
// ---------- biome recipes (COFFEE BATTLES MapEngine) ----------
// Feature counts per biome follow COFFEE BATTLES generateOrography / generateHydrology /
// generateTactical. Sizes are COFFEE BATTLES units scaled from its 90U battlefield to the
// 200U CONQUER world. Hills become terraced relief; forests keep the organic outlines.
// COFFEE BATTLES "rough" patches are not generated: CONQUER retired the rough ellipses.
const BIOME_SCALE=2.2,BIOME_ZONE_INSET=2*BIOME_SCALE;
// Acquitrini are standing, muddy water; keep pond collision and exclude lake outlets.
const MARSH_WATER=Object.freeze({fill:'#6b6a3d',edge:'#898052',bank:'#565238',algae:'#8b934e'});
function styleMarshWater(f){f.waterBodyKind='marsh';f.fill=MARSH_WATER.fill;f.edge=MARSH_WATER.edge;return f}
const HILLS_RECIPE=Object.freeze({hills:[4,8],hillHeight:[2,3],hillMinimumCoverage:.30,woodlandCoverage:.25,stream:1,streamMin:1});
const BIOME_RECIPES=Object.freeze({
  // TEST (default): the settings used while developing — procedural terraced hills up to 20% of
  // the map and many small woods up to 12% coverage.
  test:{legacyRelief:.20,smallForestCoverage:.12},
  plains:{stream:.45,woodlandCoverage:.20,hillChance:1/3,hills:[1,2],hillHeight:[1,2]},
  hills:HILLS_RECIPE,
  valley:HILLS_RECIPE,
  river:{river:true,forests:[1,2],hills:[0,1],hillHeight:[1,2]},
  forest:{stream:1,continuousForest:.20,ponds:[0,1],hillChance:1/2,hills:[2,3],hillHeight:[2,3]},
  mountains:{mountains:[4,7],stream:1,hills:[1,2],hillHeight:[3,4],hillCoverage:.30},
  village:{forests:[1,2],hills:[0,1],hillHeight:[1,2]},
  sea:{sea:true,forests:[0,1],hillChance:.20,hills:[1,2],hillHeight:[1,2]},
  swamp:{stream:1,woodlandCoverage:.25,marshCoverage:.25,hillChance:1/4,hills:[1,1],hillHeight:[1,2]},
  lake:{lake:true,forests:[0,1],hillChance:.20,hills:[1,2],hillHeight:[1,2]}
});
function biomeCoastalLand(){
  const neighbors=window.__CONQUER_REGIONAL_DEMO__?.surroundingBiomes;
  return !['sea','lake'].includes(State.biome)&&['sea','lake'].some(water=>['north','east','south','west'].filter(d=>neighbors?.[d]===water).length>=3);
}
function biomeRecipe(){
  const recipe=BIOME_RECIPES[State.biome]||BIOME_RECIPES.plains;
  if(!biomeCoastalLand())return recipe;
  const hills=!['hills','mountains','valley','test'].includes(State.biome)?{hillChance:undefined,hills:[3,3],hillHeight:[2,3]}:{};
  return {...recipe,...hills,stream:0};
}
function biomeRange(rnd,[lo,hi]=[0,0]){return lo+Math.floor(rnd()*(hi-lo+1))}
// Independent seeded gate: changing hill frequency does not reroll hydrology.
function biomeHillPlan(biome=State.biome){
  const recipe=BIOME_RECIPES[biome]||BIOME_RECIPES.plains;
  const rnd=seedRand((State.seed^biomeHash(biome)^0x6c714b39)>>>0);
  const enabled=recipe.hillChance===undefined||rnd()<recipe.hillChance;
  return{enabled,count:enabled?biomeRange(rnd,recipe.hills):0};
}
function biomeRand(rnd,lo,hi){return lo+rnd()*(hi-lo)}
// randomCenter(marginU) inside the COFFEE BATTLES map zone (battlefield inset by 2U).
// Hex territory maps: features placed after the regional composition (ponds, woods,
// clearings, the continuous forest) must stay inside the inherited 50U-offset border.
function biomeOffMap(points){const s=typeof localShape==='function'?localShape():null;return !!s&&Array.isArray(points)&&points.some(p=>!s.inWorld(p,-1))}
function biomeCenter(rnd,marginU=0){
  const m=BIOME_ZONE_INSET+marginU*BIOME_SCALE;
  return{x:m+rnd()*(WORLD-2*m),y:m+rnd()*(WORLD-2*m)};
}
// makeHill / makeForest sizes: large rx 8-10, ry 4-5.5; small rx 5-7, ry 3-4 (centre margin 7 / 4).
function biomeFeatureSize(rnd,small){
  return small
    ?{margin:4,rx:biomeRand(rnd,5,7)*BIOME_SCALE,ry:biomeRand(rnd,3,4)*BIOME_SCALE}
    :{margin:7,rx:biomeRand(rnd,8,10)*BIOME_SCALE,ry:biomeRand(rnd,4,5.5)*BIOME_SCALE};
}
// Coast, orography and hydrology come from their own seeded streams, so generateRelief() and
// generateEnvironment() see the same sea, mountains and water and can avoid each other.
function biomeStream(salt){return seedRand((State.seed^biomeHash(State.biome==='valley'?'hills':State.biome||'plains')^salt)>>>0)}
function biomeSea(){return biomeRecipe().sea?makeEnvSea(biomeStream(0x51ea51ea)):null}
// makeMountainSectorChain: a contiguous run of perimeter sectors (4x4 grid on the square map),
// never a whole side, each holding a mountain about 0.52-0.60 of a sector across in radius.
function biomeMountains(){
  const sides=window.__CONQUER_REGIONAL_DEMO__?.mountainSides;
  if(Array.isArray(sides)&&sides.length){
    const rnd=biomeStream(0x60a4f7e1),out=[];
    for(const side of [...new Set(sides)].filter(s=>['north','east','south','west'].includes(s)))for(let i=0;i<16;i++){
      const t=i===0?0:i===15?WORLD:clamp((i+.5)*WORLD/16+(rnd()-.5)*22,0,WORLD),off=45+Math.sin(t/35+State.seed)*8+(rnd()-.5)*30;
      const p=side==='north'?{x:t,y:off}:side==='south'?{x:t,y:WORLD-off}:side==='west'?{x:off,y:t}:{x:WORLD-off,y:t};
      // Uniform 130% size: preserve seeded centres and slope, enlarge physical footprint and height.
      const peak=makeEnvBlob(rnd,'mountain',t,off,(7+rnd()*8)*1.3,(7+rnd()*8)*1.3,'#56493c','#968470',18,.1);
      const turn=q=>side==='north'?q:side==='south'?{x:q.x,y:WORLD-q.y}:side==='west'?{x:q.y,y:q.x}:{x:WORLD-q.y,y:q.x};
      peak.points=peak.points.map(turn);peak.x=p.x;peak.y=p.y;if(side==='east'||side==='west')[peak.rx,peak.ry]=[peak.ry,peak.rx];
      peak.unclippedPoints=peak.points;peak.points=clipTerrainPolygon(peak.points).map(q=>({x:q.x,y:q.y}));
      peak.id='regional-border-'+side+'-'+i;peak.regionalBorder=true;peak.slopeDeg=37+rnd()*26;peak.height=Math.sqrt(peak.rx*peak.ry)*Math.tan(peak.slopeDeg*Math.PI/180);out.push(peak);
    }
    return out;
  }
  const recipe=biomeRecipe();if(!recipe.mountains)return[];
  const rnd=biomeStream(0x60a4f7e1),cells=4,cw=WORLD/cells,ring=[];
  for(let c=0;c<cells;c++)ring.push({r:0,c});
  for(let r=1;r<cells;r++)ring.push({r,c:cells-1});
  for(let c=cells-2;c>=0;c--)ring.push({r:cells-1,c});
  for(let r=cells-2;r>0;r--)ring.push({r,c:0});
  for(let attempt=0;attempt<80;attempt++){
    const len=Math.min(biomeRange(rnd,recipe.mountains),ring.length-2),start=Math.floor(rnd()*ring.length);
    const chosen=Array.from({length:len},(_,i)=>ring[(start+i)%ring.length]);
    const fullSide=[r=>r.r===0,r=>r.r===cells-1,r=>r.c===0,r=>r.c===cells-1].some(t=>chosen.filter(t).length>=cells);
    if(fullSide)continue;
    const clip=m=>{
      // Perimeter mountains are cut at the map edge rather than spilling past it.
      m.unclippedPoints=m.points;
      if(typeof clipTerrainPolygon==='function')m.points=clipTerrainPolygon(m.points).map(p=>({x:p.x,y:p.y}));
      return m;
    };
    const peaks=Array.from({length:chosen.length*2},(_,i)=>{
      const t=i*(chosen.length-1)/(chosen.length*2-1),j=Math.floor(t),u=t-j,cell=chosen[j],next=chosen[Math.min(j+1,chosen.length-1)];
      const x=(cell.c+(next.c-cell.c)*u+.5)*cw+biomeRand(rnd,-.13,.13)*cw;
      const y=(cell.r+(next.r-cell.r)*u+.5)*cw+biomeRand(rnd,-.13,.13)*cw;
      const m=makeEnvBlob(rnd,'mountain',x,y,cw*biomeRand(rnd,.48,.64),cw*biomeRand(rnd,.49,.66),'#56493c','#968470',24,.11);
      // Steep peaks: apex height about the base radius. In this isometric view a cone below
      // ~0.6 height/radius keeps its apex inside the base outline and reads as flat.
      m.height=Math.sqrt(m.rx*m.ry)*biomeRand(rnd,MOUNTAIN_STEEPNESS[0],MOUNTAIN_STEEPNESS[1]);
      m.mapSector={row:cell.r,col:cell.c};return clip(m);
    });
    // Secondary summits: about twice as many as the main peaks, 50-75% of their height,
    // clustered on their flanks so the chain reads as a massif.
    const subCount=Math.max(peaks.length,peaks.length*2+Math.floor(rnd()*3)-1),subs=[];
    for(let i=0;i<subCount;i++){
      const main=peaks[i%peaks.length],r=Math.sqrt(main.rx*main.ry),a=rnd()*Math.PI*2,d=r*biomeRand(rnd,.55,.95);
      const x=clamp(main.x+Math.cos(a)*d,6,WORLD-6),y=clamp(main.y+Math.sin(a)*d,6,WORLD-6),k=biomeRand(rnd,.45,.65);
      const sub=makeEnvBlob(rnd,'mountain',x,y,main.rx*k,main.ry*k,'#56493c','#968470',20,.13);
      sub.height=main.height*biomeRand(rnd,.50,.75);sub.subPeak=true;sub.mainPeakId=main.id;
      subs.push(clip(sub));
    }
    // Slope from 37deg (smallest summit) to 63deg (largest), interpolated by base radius; the
    // height follows from slope and radius, so the tallest summit is also the steepest.
    const all=[...peaks,...subs],rs=all.map(m=>Math.sqrt(m.rx*m.ry)),lo=Math.min(...rs),hi=Math.max(...rs);
    for(const m of all){
      const t=hi>lo?(Math.sqrt(m.rx*m.ry)-lo)/(hi-lo):1,deg=MOUNTAIN_SLOPE_DEG[0]+(MOUNTAIN_SLOPE_DEG[1]-MOUNTAIN_SLOPE_DEG[0])*t;
      m.slopeDeg=deg;m.height=Math.sqrt(m.rx*m.ry)*Math.tan(deg*Math.PI/180);
    }
    return all;
  }
  return[];
}
const MOUNTAIN_STEEPNESS=[.95,1.15],MOUNTAIN_SLOPE_DEG=[37,63];
// makeWatercourseAvoiding: the stream/river must stay clear of the mountain chain.
// The biome probability enables a draw; the draw itself is uniformly 0-3.
// Shared by terrain obstacles and final drainage, including regional tributaries.
function biomeStreamCount(){
  const probability=biomeRecipe().stream||0,rnd=biomeStream(0x51ea03);
  return probability&&rnd()<probability?(biomeRecipe().streamMin||0)+Math.floor(rnd()*(4-(biomeRecipe().streamMin||0))):0;
}
function biomeWaters(mountains){
  const recipe=biomeRecipe(),rnd=biomeStream(0x3a7684c1);
  const borderRiver=window.__CONQUER_REGIONAL_DEMO__?.hasRiver;
  const river=recipe.river||borderRiver&&!recipe.lake&&!recipe.sea;
  const count=river?1:biomeStreamCount(),out=[];
  for(let n=0;n<count;n++){
    let best=null,bestClear=-Infinity;
    for(let attempt=0;attempt<40;attempt++){
      const water=makeEnvWater(rnd,river?'river':'stream');
      let clear=Infinity;
      for(const m of mountains)for(let i=1;i<water.points.length;i++)
        for(const p of m.points)clear=Math.min(clear,pointSegmentDistance(p,water.points[i-1],water.points[i]));
      if(clear>bestClear){bestClear=clear;best=water}
      if(clear>water.width/2+2)break;
    }
    if(best){if(!river)best.id='env-stream-'+n;out.push(best)}
  }
  return out;
}
function biomeWater(mountains){return biomeWaters(mountains)[0]||null}
// Outline used to keep hills, forests, ponds, sea and mountains apart.
function reliefHillFootprint(hill){return hill.levels?.[0]?.top||[]}
function biomeFeatureClear(points,obstacles,gap){
  const a=environmentPolygonBounds(points);
  for(const o of obstacles){
    // Bounding-box rejection before the O(n*m) polygon distance.
    const b=environmentPolygonBounds(o.line||o.points),pad=(o.line?o.clear:gap)+.01;
    if(a.minX>b.maxX+pad||b.minX>a.maxX+pad||a.minY>b.maxY+pad||b.minY>a.maxY+pad)continue;
    if(o.line){
      for(let i=1;i<o.line.length;i++)for(const p of points)if(pointSegmentDistance(p,o.line[i-1],o.line[i])<o.clear)return false;
      continue;
    }
    if(polygonGap(points,o.points)<gap)return false;
  }
  return true;
}
function biomeLake(rnd=seedRand((State.seed^biomeHash(State.biome))>>>0)){
  return {...makeEnvBlob(rnd,'pond',WORLD/2,WORLD/2,78,72,'#3f7f8a','#8ab9bd',40,.07),waterBodyKind:'lake'};
}
function biomeTerrainObstacles(){
  const sea=biomeSea(),lake=biomeRecipe().lake?biomeLake():null;
  // Coast is fixed geography; rivers are generated only after relief.
  return [sea,lake,...biomeMountains()].filter(Boolean).map(f=>({points:f.points}));
}

const BIOME_TOWN={x:WORLD/2,y:WORLD/2},BIOME_TOWN_CLEARANCE=7;
function biomeTownClear(points){
  if(pointInPolygon(BIOME_TOWN,points))return false;
  for(let i=0;i<points.length;i++)if(pointSegmentDistance(BIOME_TOWN,points[i],points[(i+1)%points.length])<BIOME_TOWN_CLEARANCE)return false;
  return true;
}
function generateDenseHills(count,obstacles,canonical=false){
  const sides=window.__CONQUER_REGIONAL_DEMO__?.mountainSides||[],side=sides.length===1?sides[0]:null;
  if(!canonical&&side&&side!=='north'){
    const toNorth=p=>side==='south'?{x:p.x,y:WORLD-p.y}:side==='west'?{x:p.y,y:p.x}:{x:p.y,y:WORLD-p.x};
    const fromNorth=p=>side==='south'?{x:p.x,y:WORLD-p.y}:side==='west'?{x:p.y,y:p.x}:{x:WORLD-p.y,y:p.x};
    generateDenseHills(count,obstacles.map(o=>({...o,points:o.points.map(toNorth)})),true);
    for(const hill of State.relief.hills){hill.center=fromNorth(hill.center);for(const level of hill.levels){level.center=fromNorth(level.center);level.top=level.top.map(fromNorth);}}
    clearReliefBandCache();return;
  }
  let best=[],bestCoverage=0;
  for(let layout=0;layout<80;layout++){
    const rnd=seedRand((State.seed^0x2d571a3^Math.imul(layout+1,0x45d9f3b))>>>0),hills=[];
    const weights=Array.from({length:count},()=>.65+rnd()*.8).sort((a,b)=>b-a),sum=weights.reduce((a,b)=>a+b,0);
    for(let i=0;i<count;i++){
      const area=WORLD*WORLD*(.29+(layout%4)*.01)*weights[i]/sum;
      for(let attempt=0;attempt<220;attempt++){
        const aspect=.65+rnd()*1.05,rx=Math.sqrt(area/Math.PI*aspect),ry=Math.sqrt(area/Math.PI/aspect);
        const center={x:18+rnd()*164,y:18+rnd()*164};
        const hill=makeProceduralHill(rnd,i,{center,rx,ry,angle:rnd()*Math.PI,lobeScale:2.0+rnd()*1.7,maxHeight:2+Math.floor(rnd()*2)}),foot=reliefHillFootprint(hill);
        if(foot.some(p=>p.x<5||p.y<5||p.x>195||p.y>195)||!biomeTownClear(foot)||!biomeFeatureClear(foot,hills.map(h=>({points:reliefHillFootprint(h)})),7)||!biomeFeatureClear(foot,obstacles,2))continue;
        hills.push(hill);break;
      }
      if(hills.length!==i+1)break;
    }
    State.relief.hills=hills;clearReliefBandCache();const coverage=estimateReliefCoverage(80);
    if(hills.length===count&&coverage>bestCoverage){best=hills;bestCoverage=coverage;}
    if(hills.length===count&&coverage>=.31)break;
  }
  State.relief.hills=best;clearReliefBandCache();
}
function generateRelief(){
  const reliefSeed=(State.seed^0x5f356495)>>>0,rnd=seedRand(reliefSeed);
  State.relief={version:LANDSCAPE_GENERATION_VERSION,seed:reliefSeed,biome:State.biome,hills:[],stats:null};
  clearReliefBandCache();
  // generateTactical: hills placed after coast, mountains and water, never overlapping them.
  const recipe=biomeRecipe(),count=recipe.hillChance===undefined?biomeRange(rnd,recipe.hills):biomeHillPlan().count,obstacles=biomeTerrainObstacles();
  if(recipe.hillMinimumCoverage)generateDenseHills(count,obstacles);
  if(recipe.legacyRelief){
    // Former test relief: random procedural hills anywhere (also past the edge) until coverage.
    let coverage=0,attempts=0;
    while(coverage<recipe.legacyRelief&&State.relief.hills.length<14&&attempts<320){
      const candidate=makeProceduralHill(rnd,State.relief.hills.length);attempts++;
      if(!hillIntersectsWorld(candidate)||!hillSpacingOk(candidate,State.relief.hills))continue;
      State.relief.hills.push(candidate);clearReliefBandCache();coverage=estimateReliefCoverage(44);
    }
  }
  // Foothills: a biome may ask for a minimum relief coverage (Montagne: 30% of the map); extra
  // hills, up to 1.7x larger, keep being placed after the recipe count until it is reached.
  let coverage=0,extra=0;
  for(let i=0;!recipe.hillMinimumCoverage&&(i<count||(recipe.hillCoverage&&coverage<recipe.hillCoverage&&extra<90));i++){
    if(i>=count)extra++;
    for(let attempt=0;attempt<(i>=count?70:420);attempt++){
      const size=biomeFeatureSize(rnd,false),center=biomeCenter(rnd,i>=count?0:size.margin);
      if(recipe.hillChance!==undefined&&i===0&&!recipe.sea&&!recipe.lake){center.x=65+rnd()*70;center.y=65+rnd()*70;}
      // Foothills range from half to twice a recipe hill, so smaller ones fill the gaps.
      if(i>=count){const k=attempt<35?biomeRand(rnd,1,2):biomeRand(rnd,.5,1);size.rx*=k;size.ry*=k}
      // Every terrace needs room: about one level per 3U of the short radius.
      const maxHeight=Math.max(1,Math.min(biomeRange(rnd,recipe.hillHeight||[1,2]),Math.floor(size.ry/3)));
      const candidate=makeProceduralHill(rnd,State.relief.hills.length,{center,rx:size.rx,ry:size.ry,maxHeight});
      const foot=reliefHillFootprint(candidate);
      if(!hillIntersectsWorld(candidate)||!hillSpacingOk(candidate,State.relief.hills))continue;
      // Foothills (beyond the recipe count) may reach the mountain bases: only their slope band apart.
      if(!biomeTownClear(foot)||!biomeFeatureClear(foot,obstacles,reliefEdgeWidth('gentle')+(i>=count?.1:1)))continue;
      State.relief.hills.push(candidate);
      clearReliefBandCache();
      if(recipe.hillCoverage)coverage=estimateReliefCoverage(40);
      break;
    }
  }
  window.ConquerRegionalLandscape?.adjustRelief();
  assignSteepEdgesByLevel(State.relief,seedRand((reliefSeed^0x735a2d97)>>>0));
  clearReliefBandCache();
  State.relief.stats=reliefStats();
  State.relief.forestTerrainRuleVersion=FOREST_TERRAIN_RULE_VERSION;
  clearReliefBandCache();
  return State.relief;
}
function ensureStaticLandscape(){
  let generated=false;
  if(!State.relief||State.relief.version!==LANDSCAPE_GENERATION_VERSION||!Array.isArray(State.relief.hills)){
    generateRelief();generated=true;
  }else clearReliefBandCache();
  if(!Array.isArray(State.environment)||!State.environment.length){
    generateEnvironment();generated=true;
  }
  // Remove obsolete brown hill/rough ellipses from existing saved maps as well.
  // True relief remains in State.relief; it is not flattened or regenerated.
  const withoutOvals=State.environment.filter(f=>f.type!=='rough'&&f.type!=='hill');
  if(withoutOvals.length!==State.environment.length){State.environment=withoutOvals;generated=true}
  if(repairForestsAgainstSteepSlopes())generated=true;
  return generated;
}

function randomEnvPoint(rnd,margin=12){return{x:margin+rnd()*(WORLD-margin*2),y:margin+rnd()*(WORLD-margin*2)}}
function polygonGap(a,b){
  if(!a?.length||!b?.length)return Infinity;
  if(a.some(p=>pointInPolygon(p,b))||b.some(p=>pointInPolygon(p,a)))return 0;
  let best=Infinity;
  for(const p of a)for(let i=0;i<b.length;i++)best=Math.min(best,pointSegmentDistance(p,b[i],b[(i+1)%b.length]));
  for(const p of b)for(let i=0;i<a.length;i++)best=Math.min(best,pointSegmentDistance(p,a[i],a[(i+1)%a.length]));
  return best;
}
const FOREST_TERRAIN_RULE_VERSION=2;
function polygonsOverlapSimple(a,b){
  if(!a?.length||!b?.length)return false;
  if(a.some(p=>pointInPolygon(p,b))||b.some(p=>pointInPolygon(p,a)))return true;
  for(let i=0;i<a.length;i++){
    const a2=a[(i+1)%a.length];
    for(let j=0;j<b.length;j++){
      const b2=b[(j+1)%b.length];
      if(segmentsIntersect(a[i],a2,b[j],b2))return true;
    }
  }
  return false;
}
function repairForestsAgainstSteepSlopes(){
  // Woodland spans hills; rocky faces are excluded by containment and rendering.
  if(!State.relief)return false;
  const changed=State.relief.forestTerrainRuleVersion!==FOREST_TERRAIN_RULE_VERSION;
  State.relief.forestTerrainRuleVersion=FOREST_TERRAIN_RULE_VERSION;
  return changed;
}

const ENV_POLYGON_BOUNDS=new WeakMap();
function environmentPolygonBounds(points){
  let bounds=ENV_POLYGON_BOUNDS.get(points);
  if(bounds)return bounds;
  bounds={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
  for(const p of points){
    bounds.minX=Math.min(bounds.minX,p.x);bounds.maxX=Math.max(bounds.maxX,p.x);
    bounds.minY=Math.min(bounds.minY,p.y);bounds.maxY=Math.max(bounds.maxY,p.y);
  }
  ENV_POLYGON_BOUNDS.set(points,bounds);
  return bounds;
}
function forestBlobCanPlace(candidate,env,minGap=3){
  // Do not trap the initial settlement inside an unbreakable forest ring.
  // This protects only the immediate hub, not radial road corridors.
  const town={x:WORLD/2,y:WORLD/2},townClearance=7;
  if(pointInPolygon(town,candidate.points))return false;
  for(let i=0;i<candidate.points.length;i++)
    if(pointSegmentDistance(town,candidate.points[i],candidate.points[(i+1)%candidate.points.length])<townClearance)return false;
  // Keep both riverbanks clear and never cover the river centerline.
  for(const water of env.filter(f=>f.type==='river'||f.type==='stream')){
    const clearance=(water.width||1.25)/2+2;
    for(let i=1;i<water.points.length;i++){
      const a=water.points[i-1],b=water.points[i];
      for(const p of candidate.points)if(pointSegmentDistance(p,a,b)<clearance)return false;
      const steps=Math.max(1,Math.ceil(dist(a,b)));
      for(let j=0;j<=steps;j++){
        const p={x:a.x+(b.x-a.x)*j/steps,y:a.y+(b.y-a.y)*j/steps};
        if(pointInPolygon(p,candidate.points))return false;
      }
    }
  }
  // O(1) bounding-box rejection before O(vertices²) polygon distance:
  // most forest patches are far apart, especially in high-density biomes.
  const a=environmentPolygonBounds(candidate.points);
  return env.filter(f=>f.type==='forest').every(f=>{
    const b=environmentPolygonBounds(f.points);
    if(a.minX>b.maxX+minGap||b.minX>a.maxX+minGap||
       a.minY>b.maxY+minGap||b.minY>a.maxY+minGap)return true;
    return polygonGap(candidate.points,f.points)>=minGap;
  });
}
function forestBeltOutline(kind,rx,ry,rotation,phase){
  // Rounded thickened spline, supporting horseshoe C, curved L and meander S.
  const spine=[],n=36;
  for(let i=0;i<=n;i++){
    const t=i/n,a=t*Math.PI*1.5-Math.PI*.75;
    const p=kind==='C'?{x:.43*Math.cos(a),y:.43*Math.sin(a)}:
      kind==='L'?{x:-.43+.86*t*t,y:-.43+.86*(2*t-t*t)}:
      {x:-.44+.88*t,y:.29*Math.sin(t*Math.PI*2)};
    spine.push(p);
  }
  const sides=sign=>spine.map((p,i)=>{
    const prev=spine[Math.max(0,i-1)],next=spine[Math.min(n,i+1)];
    const dx=next.x-prev.x,dy=next.y-prev.y,len=Math.hypot(dx,dy)||1;
    const w=(kind==='S'?.05:.14)*(1+.13*Math.sin(phase+i/n*Math.PI*4));
    return{x:p.x-sign*dy/len*w,y:p.y+sign*dx/len*w};
  });
  const ca=Math.cos(rotation),sa=Math.sin(rotation);
  return [...sides(1),...sides(-1).reverse()].map(p=>{
    const xx=p.x*rx,yy=p.y*ry;return{x:xx*ca-yy*sa,y:xx*sa+yy*ca};
  });
}
function makeOrganicForestBlob(rnd,x,y,rx,ry,small=false){
  // Correlated, low-frequency lobes rather than independent radial jitter:
  // recognisably rounded tree lines with coves, bulges and asymmetry.
  // Only the vertex polygon changes; collision/paths use these same points.
  const tau=Math.PI*2,rotation=rnd()*tau,phase2=rnd()*tau,phase3=rnd()*tau;
  const phase5=rnd()*tau,stretch=.84+rnd()*.32,angleCount=small?40:56;
  const cr=Math.cos(rotation),sr=Math.sin(rotation),points=[];
  const outlineType=rnd();
  if(outlineType>.55){
    const kind=outlineType<.72?'C':outlineType<.86?'L':'S';
    const outline=forestBeltOutline(kind,rx,ry,rotation,phase3);
    for(const p of outline)points.push({x:x+p.x,y:y+p.y});
    return{id:'env-forest-'+Math.round(x*10)+'-'+Math.round(y*10),
      type:'forest',points,fill:'#2e3c1d',edge:'#5c7438',x,y,rx,ry,outlineType:kind};
  }
  for(let i=0;i<angleCount;i++){
    const a=i*tau/angleCount;
    const lobes=1+.15*Math.sin(2*a+phase2)+.11*Math.sin(3*a+phase3)
      +.045*Math.cos(5*a+phase5);
    const ux=Math.cos(a)*rx*lobes*stretch,uy=Math.sin(a)*ry*lobes/stretch;
    points.push({x:x+ux*cr-uy*sr,y:y+ux*sr+uy*cr});
  }
  return{id:'env-forest-'+Math.round(x*10)+'-'+Math.round(y*10),
    type:'forest',points,fill:'#2e3c1d',edge:'#5c7438',x,y,rx,ry};
}
function makeForestCandidate(rnd,small=false){
  // Preserve the previous minimum radii (small 4x3, large 8x6), while
  // allowing up to 300% of the previous maxima (small 21x15, large 45x36).
  // Forest centres can fall on the world border, producing partial woods.
  const p=randomEnvPoint(rnd,0);
  // Prioritize broad woodlands over dozens of tiny dots. The minimum and
  // the 300% maximum stay unchanged; x/y sizes are gently correlated.
  const size=Math.pow(rnd(),small?.82:.62),aspect=.78+rnd()*.44;
  const rx=small?4+17*size:8+37*size;
  const ry=small?3+12*Math.min(1,size*aspect):6+30*Math.min(1,size*aspect);
  return makeOrganicForestBlob(rnd,p.x,p.y,rx,ry,small);
}
function addForestBlob(env,rnd,small=false,minGap=3,maxAttempts=120){
  for(let attempt=0;attempt<maxAttempts;attempt++){
    const candidate=makeForestCandidate(rnd,small);
    if(!forestBlobCanPlace(candidate,env,minGap)||biomeOffMap(candidate.points))continue;
    env.push(candidate);
    return candidate;
  }
  return null;
}
function ensureForestCoverage(env,rnd,target=.20,small=false){
  // Maintain an incremental raster rather than rescanning every existing
  // tree line after each accepted forest (previously quadratic in patch count).
  const samples=72,total=samples*samples,occupied=new Uint8Array(total);
  let covered=0,guard=0,failures=0;
  const maxForests=small||State.biome==='plains'?40:State.biome==='forest'?20:13;
  let forestCount=env.filter(f=>f.type==='forest').length;
  function markForest(f,commit=true){
    let added=0;
    const b=environmentPolygonBounds(f.points);
    const x0=Math.max(0,Math.floor(b.minX/WORLD*samples)-1);
    const x1=Math.min(samples-1,Math.ceil(b.maxX/WORLD*samples)+1);
    const y0=Math.max(0,Math.floor(b.minY/WORLD*samples)-1);
    const y1=Math.min(samples-1,Math.ceil(b.maxY/WORLD*samples)+1);
    for(let iy=y0;iy<=y1;iy++){
      const y=(iy+.5)/samples*WORLD;
      for(let ix=x0;ix<=x1;ix++){
        const i=iy*samples+ix;
        if(occupied[i])continue;
        const p={x:(ix+.5)/samples*WORLD,y};
        if(pointInPolygon(p,f.points)){added++;if(commit)occupied[i]=1}
      }
    }
    return added;
  }
  for(const f of env)if(f.type==='forest')covered+=markForest(f);
  // The cap is deliberate: no more proliferating tiny woodland patches just
  // to meet a fixed coverage percentage in constrained geography.
  while(covered/total<target&&forestCount<maxForests&&guard++<320&&failures<24){
    const forest=addForestBlob(env,rnd,small,3,80);
    if(forest){
      if(State.biome==='plains'&&covered+markForest(forest,false)>Math.round(target*total)){
        const original=forest.points,rx=forest.rx,ry=forest.ry,remaining=Math.round(target*total)-covered;
        let lo=0,hi=1,best=1,error=Infinity;
        for(let j=0;j<18;j++){
          const scale=(lo+hi)/2;
          forest.points=original.map(p=>({x:forest.x+(p.x-forest.x)*scale,y:forest.y+(p.y-forest.y)*scale}));
          const count=markForest(forest,false),delta=Math.abs(count-remaining);
          if(delta<error&&forestBlobCanPlace(forest,env.filter(f=>f!==forest),3)){best=scale;error=delta}
          if(count>remaining)hi=scale;else lo=scale;
        }
        forest.points=original.map(p=>({x:forest.x+(p.x-forest.x)*best,y:forest.y+(p.y-forest.y)*best}));
        forest.rx=rx*best;forest.ry=ry*best;
      }
      forestCount++;covered+=markForest(forest);failures=0;
    }else failures++;
  }
  return covered/total;
}
// COFFEE BATTLES phase order: Coast, Orography, Hydrology, then the tactical woods and ponds.
// Each woodland/pond is tried up to 420 times (MapEngine.place) and skipped if it never fits.
function biomeHillObstacles(){
  return(State.relief?.hills||[]).map(h=>({points:reliefHillFootprint(h)})).filter(o=>o.points.length>=3);
}
function addBiomeForest(env,rnd,small){
  const others=()=>[...env.filter(f=>['sea','mountain','pond'].includes(f.type)).map(f=>({points:f.points}))];
  for(let attempt=0;attempt<420;attempt++){
    const size=biomeFeatureSize(rnd,small),p=biomeCenter(rnd,size.margin);
    const candidate=makeOrganicForestBlob(rnd,p.x,p.y,size.rx,size.ry,small);
    if(!forestBlobCanPlace(candidate,env,3)||!biomeFeatureClear(candidate.points,others(),1)||biomeOffMap(candidate.points))continue;
    env.push(candidate);return candidate;
  }
  return null;
}
function addBiomePond(env,rnd){
  const others=[...biomeHillObstacles(),...env.filter(f=>f.points&&!['stream','river'].includes(f.type)).map(f=>({points:f.points})),
    ...env.filter(f=>['stream','river'].includes(f.type)).map(f=>({line:f.points,clear:f.width/2+2}))];
  for(let attempt=0;attempt<420;attempt++){
    // makePond: rx 4-5, ry 2.5-3.3, centre margin 4.
    const p=biomeCenter(rnd,4),pond=makeEnvBlob(rnd,'pond',p.x,p.y,biomeRand(rnd,4,5)*BIOME_SCALE,biomeRand(rnd,2.5,3.3)*BIOME_SCALE,'#3f7f8a','#8ab9bd',20,.20);
    if(!biomeTownClear(pond.points)||!biomeFeatureClear(pond.points,others,1)||biomeOffMap(pond.points))continue;
    if(State.biome==='swamp')styleMarshWater(pond);
    env.push(pond);return pond;
  }
  return null;
}
// Survey the finished landscape. A stream in a neighbouring sector or a lake
// behind trees may have no usable bank in the settlement's 100U square.
function ensureSettlementFreshwater(env){
  const obstacles=[...env,...(State.relief?.hills||[]).map(h=>({
    points:reliefEdgeBands(h.levels[0]).map(b=>b.oa)
  }))].filter(f=>f.points?.length);
  function clear(p,r,features=obstacles){
    if(p.x-r<BUILD_MIN||p.y-r<BUILD_MIN||p.x+r>BUILD_MAX||p.y+r>BUILD_MAX)return false;
    // On a hex territory that square has corners outside the buildable cell.
    if(localShape()&&!inBuildZone(p,-r))return false;
    for(const f of features){
      const line=f.type==='river'||f.type==='stream';
      const gap=r+(line?(f.width||1.25)/2+.20:f.type==='sea'?3:0);
      const b=environmentPolygonBounds(f.points);
      if(p.x+gap<b.minX||p.x-gap>b.maxX||p.y+gap<b.minY||p.y-gap>b.maxY)continue;
      if(!line&&pointInPolygon(p,f.points)&&!forestHoleAt(f,p))return false;
      for(const ring of [f.points,...(f.holes||[])]){
        for(let i=line?1:0;i<ring.length;i++)
          if(pointSegmentDistance(p,ring[(i+ring.length-1)%ring.length],ring[i])<=gap)return false;
      }
    }
    return true;
  }
  const pitRadius=Math.SQRT2*2; // contains the entire 4x4U footprint
  for(const water of env){
    const line=water.type==='river'||water.type==='stream';
    if(!line&&(water.type!=='pond'||water.waterBodyKind==='marsh'))continue;
    const offset=4+(line?(water.width||1.25)/2:0);
    for(const ring of [water.points,...(water.holes||[])]){
      for(let i=line?1:0;i<ring.length;i++){
        const a=ring[(i+ring.length-1)%ring.length],b=ring[i],length=dist(a,b);
        if(!length)continue;
        const n=Math.ceil(length/4),dx=(b.x-a.x)/length,dy=(b.y-a.y)/length;
        for(let j=0;j<n;j++)for(const side of [-offset,offset]){
          const t=(j+.5)/n,p={x:a.x+(b.x-a.x)*t-dy*side,y:a.y+(b.y-a.y)*t+dx*side};
          if(clear(p,pitRadius))return;
        }
      }
    }
  }
  // The legacy Lake preview can consist entirely of open water.
  if(State.biome==='lake'&&env.some(f=>f.type==='pond'))return;
  // Try every grid cell in seed order, independently of forest and river RNG.
  // The disk contains both the pond to the west and a dry 4x4U plot to the east.
  const rnd=biomeStream(0x636c6179),step=2,cols=Math.floor((BUILD_MAX-BUILD_MIN)/step);
  const count=cols*cols,start=Math.floor(rnd()*count);
  const woods=env.filter(f=>f.type==='forest');
  // On a densely wooded map, open a small glade only if no existing clearing fits.
  for(const openGlade of [false,true]){
    const features=openGlade?obstacles.filter(f=>f.type!=='forest'):obstacles;
    for(let k=0;k<count;k++){
      const i=(start+k*(cols+1))%count;
      const p={x:BUILD_MIN+(i%cols+.5)*step,y:BUILD_MIN+(Math.floor(i/cols)+.5)*step};
      if(dist(p,BIOME_TOWN)<BIOME_TOWN_CLEARANCE+7||!clear(p,7,features))continue;
      if(openGlade){
        const glade=circleWorldPoints(p.x,p.y,7.5,24);
        for(const f of woods)if(!clear(p,7,[f]))(f.holes??=[]).push(glade);
        if(typeof clearForestLayoutCache==='function')clearForestLayoutCache();
      }
      const pond=makeEnvBlob(rnd,'pond',p.x-3,p.y,3,2.2,'#3f7f8a','#8ab9bd',20,.12);
      pond.waterBodyKind='pond';
      env.push(pond);
      return;
    }
  }
  throw Error('No dry space for a settlement pond and clay pit');
}
// Foresta: the whole map is woodland; organic clearings cover about `ratio` of it, the first
// one holding the settlement hub. Watercourse banks and ponds are holes too; main roads add
// their grooves later (carveForestGroove).
function clearingCoverage(holes,samples=64){
  let covered=0;
  for(let iy=0;iy<samples;iy++)for(let ix=0;ix<samples;ix++){
    const p={x:(ix+.5)/samples*WORLD,y:(iy+.5)/samples*WORLD};
    if(holes.some(h=>pointInPolygon(p,h)))covered++;
  }
  return covered/(samples*samples);
}
function makeContinuousForest(env,rnd,ratio){
  const clearing=(x,y,rx,ry)=>makeEnvBlob(rnd,'clearing',x,y,rx,ry,null,null,30,.14).points;
  const clearings=[clearing(BIOME_TOWN.x,BIOME_TOWN.y,biomeRand(rnd,24,28),biomeRand(rnd,20,24))];
  for(let attempt=0;attempt<60&&clearingCoverage(clearings,40)<ratio;attempt++){
    const p=biomeCenter(rnd,0),hole=clearing(p.x,p.y,biomeRand(rnd,9,20),biomeRand(rnd,7,15));
    // Clearings stay distinct glades: no merging into the hub or into each other.
    if(clearings.some(h=>polygonGap(hole,h)<4)||biomeOffMap(hole))continue;
    clearings.push(hole);
  }
  const holes=[...clearings];
  for(const pond of env.filter(f=>f.type==='pond'))holes.push(pond.points.map(q=>({x:pond.x+(q.x-pond.x)*1.25,y:pond.y+(q.y-pond.y)*1.25})));
  const naturalHoleCount=holes.length;
  for(const w of env.filter(f=>f.type==='stream'||f.type==='river'))holes.push(...(window.ConquerHydrology?.bank?[window.ConquerHydrology.bank(w.points,w.width/2+2)]:corridorHolePolygons(w.points,w.width/2+2)));
  return{id:'env-forest-continuous',type:'forest',continuous:true,
    // The whole map: the hex territory's border, or the legacy square canvas.
    points:(typeof localShape==='function'&&localShape()?.outer?.map(p=>({x:p.x,y:p.y})))||[{x:0,y:0},{x:WORLD,y:0},{x:WORLD,y:WORLD},{x:0,y:WORLD}],
    holes,naturalHoleCount,clearings:clearings.length,clearingRatio:clearingCoverage(clearings),
    fill:'#2e3c1d',edge:'#5c7438',x:WORLD/2,y:WORLD/2,rx:WORLD/2,ry:WORLD/2};
}
function generateEnvironment(){
  const rnd=seedRand((State.seed^biomeHash(State.biome==='valley'?'hills':State.biome))>>>0),env=[],recipe=biomeRecipe();
  const sea=biomeSea();if(sea)env.push(sea);
  if(recipe.lake)env.push(biomeLake(rnd));
  const mountains=biomeMountains();env.push(...mountains,...biomeWaters(mountains));
  // Phase 1: existing relief and fixed receiving shores. Phase 2: final drainage.
  const regional=window.ConquerRegionalLandscape?.compose(env,{deferCover:true})||env;
  const drainage=window.ConquerHydrology?.compose(regional)||regional;
  const filled=[...drainage],ponds=biomeRange(rnd,recipe.ponds);
  // Phase 3: fill around the final hills, riverbanks and confluences.
  if(recipe.continuousForest){
    for(let i=0;i<ponds;i++)addBiomePond(filled,rnd);
    filled.push(makeContinuousForest(filled,rnd,recipe.continuousForest));
  }else if(recipe.woodlandCoverage){
    for(let i=0;i<ponds;i++)addBiomePond(filled,rnd);
    if(!['swamp','hills','valley'].includes(State.biome))ensureForestCoverage(filled,rnd,recipe.woodlandCoverage);
  }else if(recipe.smallForestCoverage){
    ensureForestCoverage(filled,rnd,recipe.smallForestCoverage,true);
  }else{
    const forests=biomeRange(rnd,recipe.forests);
    for(let i=0;i<forests;i++)addBiomeForest(filled,rnd,!!recipe.smallForests);
    for(let i=0;i<ponds;i++)addBiomePond(filled,rnd);
  }
  environmentRevision++;
  State.environment=window.ConquerRegionalLandscape?.finalizeWoodlands(filled)||filled;
  ensureSettlementFreshwater(State.environment);
}
// ---------- woodland holes ----------
// The Foresta biome is one woodland over the whole map (f.continuous) with holes: clearings,
// the watercourse and ponds, and the grooves main roads cut through it. Every hole is a
// polygon in f.holes, so containment, edge distance and drawing treat them uniformly.
function forestHoleAt(f,p){
  for(const hole of f.holes||[]){
    const b=environmentPolygonBounds(hole);
    if(p.x<b.minX||p.x>b.maxX||p.y<b.minY||p.y>b.maxY)continue;
    if(pointInPolygon(p,hole))return hole;
  }
  return null;
}
function forestRings(f){return f.points?.length?[f.points,...(f.holes||[])]:[]}
// Nearest point on any woodland edge (outline, clearing, groove).
function forestNearestEdge(f,p){
  let best=null,distance=Infinity;
  for(const ring of forestRings(f))for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],dx=b.x-a.x,dy=b.y-a.y;
    const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));
    const q={x:a.x+dx*t,y:a.y+dy*t},d=Math.hypot(p.x-q.x,p.y-q.y);
    if(d<distance){best=q;distance=d}
  }
  return{point:best,distance};
}
// Buffer a polyline into overlapping quads plus joint octagons (groove / riverbank holes).
function corridorHolePolygons(line,half){
  const out=[];
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],L=dist(a,b)||1,nx=-(b.y-a.y)/L*half,ny=(b.x-a.x)/L*half;
    out.push([{x:a.x+nx,y:a.y+ny},{x:b.x+nx,y:b.y+ny},{x:b.x-nx,y:b.y-ny},{x:a.x-nx,y:a.y-ny}]);
  }
  for(const p of line)out.push(Array.from({length:8},(_,k)=>({x:p.x+Math.cos(k*Math.PI/4)*half,y:p.y+Math.sin(k*Math.PI/4)*half})));
  return out;
}
// True if any part of the polygon lies in the woodland: outline every 0.5U plus a 4x4 interior grid.
function forestCoversPolygon(f,points){
  if(!points?.length)return false;
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length],n=Math.max(1,Math.ceil(dist(a,b)/.5));
    for(let k=0;k<n;k++)if(environmentContains(f,{x:a.x+(b.x-a.x)*k/n,y:a.y+(b.y-a.y)*k/n}))return true;
  }
  const b=environmentPolygonBounds(points);
  for(let iy=1;iy<=4;iy++)for(let ix=1;ix<=4;ix++){
    const p={x:b.minX+(b.maxX-b.minX)*ix/5,y:b.minY+(b.maxY-b.minY)*iy/5};
    if(pointInPolygon(p,points)&&environmentContains(f,p))return true;
  }
  return false;
}
let environmentRevision=0;
// Main roads are the one exception to the woodland rule: they cut a groove through a
// continuous forest instead of failing to reach the map edge.
const FOREST_GROOVE_HALF=2.4;
function carveForestGroove(road){
  let carved=false;
  for(const f of State.environment||[]){
    if(f.type!=='forest'||!f.continuous)continue;
    const line=[road.a,road.b];
    const key=[road.a.x,road.a.y,road.b.x,road.b.y].map(v=>Math.round(v*10)).join(',');
    if((f.grooves||[]).includes(key))continue;
    f.grooves=[...(f.grooves||[]),key];
    const cut=corridorHolePolygons(line,FOREST_GROOVE_HALF);
    if(typeof trimForestLayouts==='function')trimForestLayouts(f,cut);
    f.holes=[...(f.holes||[]),...cut];
    carved=true;
  }
  if(carved){
    environmentRevision++;
    if(typeof trimForestLayouts!=='function'&&typeof clearForestLayoutCache==='function')clearForestLayoutCache();
    if(typeof invalidateSceneCache==='function')invalidateSceneCache('landscape');
  }
  return carved;
}
function pointInPolygon(point,pts){
  let inside=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j],hit=((a.y>point.y)!==(b.y>point.y))&&(point.x<(b.x-a.x)*(point.y-a.y)/((b.y-a.y)||1e-9)+a.x);if(hit)inside=!inside}return inside;
}
// Same answer as pointInPolygon for large rings: an edge can only flip the parity when the point's
// y lies in its vertical span, so each ring keeps its edges bucketed in horizontal bands and only
// the band of the point is scanned (forest/sea/pond outlines have hundreds of vertices and the road
// planner asks millions of points). Rebuilt if the ring's length or end vertices change.
const POLY_BANDS=new WeakMap(),POLY_BAND_H=2;
function polygonBands(pts){
  const n=pts.length,first=pts[0],last=pts[n-1];
  let c=POLY_BANDS.get(pts);
  if(c&&c.n===n&&c.fx===first.x&&c.fy===first.y&&c.lx===last.x&&c.ly===last.y)return c;
  let minY=Infinity,maxY=-Infinity;for(const p of pts){if(p.y<minY)minY=p.y;if(p.y>maxY)maxY=p.y}
  const rows=Array.from({length:Math.max(1,Math.floor((maxY-minY)/POLY_BAND_H)+1)},()=>[]);
  for(let i=0,j=n-1;i<n;j=i++){
    const lo=Math.min(pts[i].y,pts[j].y),hi=Math.max(pts[i].y,pts[j].y);
    for(let r=Math.floor((lo-minY)/POLY_BAND_H);r<=Math.floor((hi-minY)/POLY_BAND_H)&&r<rows.length;r++)rows[r].push(i,j);
  }
  c={n,fx:first.x,fy:first.y,lx:last.x,ly:last.y,minY,rows};
  POLY_BANDS.set(pts,c);return c;
}
function pointInPolygonFast(point,pts){
  if(!pts||pts.length<24)return pointInPolygon(point,pts||[]);
  const c=polygonBands(pts),r=Math.floor((point.y-c.minY)/POLY_BAND_H);
  if(r<0||r>=c.rows.length)return false;
  const row=c.rows[r];let inside=false;
  for(let k=0;k<row.length;k+=2){const a=pts[row[k]],b=pts[row[k+1]],hit=((a.y>point.y)!==(b.y>point.y))&&(point.x<(b.x-a.x)*(point.y-a.y)/((b.y-a.y)||1e-9)+a.x);if(hit)inside=!inside}
  return inside;
}
// `slope` may carry terrainSlopeKind(p) when the caller already knows it.
function environmentContains(f,p,pad=0,slope){
  if(f.type==='forest'||f.type==='mountain'||f.type==='pond'||f.type==='sea'){
    if(!f.points?.length)return false;
    // Cheap bounds/polygon tests first: the steep-slope query is the costly one.
    const bounds=environmentPolygonBounds(f.points);
    if(p.x<bounds.minX||p.x>bounds.maxX||p.y<bounds.minY||p.y>bounds.maxY)return false;
    if(!pointInPolygonFast(p,f.points))return false;
    if(f.type==='forest'&&(slope===undefined?terrainSlopeKind(p):slope)==='steep')return false;
    return !forestHoleAt(f,p);
  }
  if(['hill','rough'].includes(f.type)){const ca=Math.cos(-(f.angle||0)),sa=Math.sin(-(f.angle||0)),dx=p.x-f.x,dy=p.y-f.y,x=dx*ca-dy*sa,y=dx*sa+dy*ca;return x*x/((f.rx+pad)*(f.rx+pad))+y*y/((f.ry+pad)*(f.ry+pad))<=1}
  if(['stream','river'].includes(f.type)){for(let i=0;i<f.points.length-1;i++)if(pointSegmentDistance(p,f.points[i],f.points[i+1])<=f.width/2+pad)return true}
  return false;
}
// Primary roads are allowed to carve woods and cross natural waterways.
function isPrimaryRoad(s){return s?.type==='road'&&(!!s.manualMain||s.roadClass==='arterial'||s.roadClass==='arterial-manual'||s.roadClass==='arterial-well'||s.roadClass==='arterial-village'||!!s.routeId&&String(s.routeId).startsWith('arterial-'))}
function primaryRoadCarvesPoint(p,extra=.62){
  return State.structures.some(s=>isPrimaryRoad(s)&&
    pointSegmentDistance(p,s.a,s.b)<=(Number(s.width)||.62)/2+extra);
}
function primaryRoadTerrainBlocked(p,envIndex=null){
  // Primary roads have the same forest and slope exclusions as local paths,
  // except a continuous woodland (Foresta biome): there they cut a groove.
  // Rivers and streams are traversable only through their timber bridges.
  return environmentBlocksPoint(p,'primary',envIndex);
}
const ENV_ROAD_BLOCKERS=new Set(['sea','mountain','pond','forest','hill','rough']);
const ENV_SETTLEMENT_BLOCKERS=new Set(['sea','mountain','pond','forest','river','stream']);
// Road-mode spatial index of State.environment for one road search: each cell lists, in list
// order, the road-blocking features whose bounds (ellipse + the .45 road pad) reach it. A point
// tests only those, with the same order and so the same answer as the full loop. Rebuilt when
// the list, its length or environmentRevision change (forest grooves bump the revision).
const ROAD_ENV_INDEX_CELL=6;
function roadEnvironmentIndex(){
  const index={list:null,length:-1,rev:null,cells:null};
  index.candidates=p=>{
    const list=State.environment||[];
    if(index.list!==list||index.length!==list.length||index.rev!==environmentRevision){
      const cells=new Map(),C=ROAD_ENV_INDEX_CELL;
      list.forEach((f,i)=>{
        if(!ENV_ROAD_BLOCKERS.has(f?.type))return;
        let b=null;
        if(f.type==='hill'||f.type==='rough'){
          const r=Math.max(Number(f.rx)||0,Number(f.ry)||0)+.45+1e-6;
          b={minX:f.x-r,maxX:f.x+r,minY:f.y-r,maxY:f.y+r};
        }else if(f.points?.length)b=environmentPolygonBounds(f.points);
        if(!b||!Number.isFinite(b.minX+b.maxX+b.minY+b.maxY))return;
        for(let cy=Math.floor(b.minY/C);cy<=Math.floor(b.maxY/C);cy++)
          for(let cx=Math.floor(b.minX/C);cx<=Math.floor(b.maxX/C);cx++){
            const k=cx*65536+cy,l=cells.get(k);if(l)l.push(i);else cells.set(k,[i]);
          }
      });
      Object.assign(index,{list,length:list.length,rev:environmentRevision,cells});
    }
    return index.cells.get(Math.floor(p.x/ROAD_ENV_INDEX_CELL)*65536+Math.floor(p.y/ROAD_ENV_INDEX_CELL))||[];
  };
  return index;
}
function environmentBlocksPoint(p,mode='settlement',envIndex=null){
  const slope=terrainSlopeKind(p),primary=mode==='primary';
  if(primary)mode='road';
  // Main roads, arterial connections and road repairs must avoid all relief
  // bands, including gentle hill slopes (not just cliff/steep bands).
  if(mode==='road'&&slope)return true;
  if(mode==='settlement'&&slope)return true;
  // Shore rocks: no roads, no auto houses (settlement-coast.js).
  if((mode==='road'||mode==='settlement')&&window.ConquerCoast?.rockAt(p))return true;
  if(mode==='road'&&envIndex){
    const list=State.environment;
    for(const i of envIndex.candidates(p)){
      const f=list[i];
      if(primary&&f.type==='forest'&&f.continuous)continue;
      if(environmentContains(f,p,.45,slope))return true;
    }
    return false;
  }
  // Any slope returned above, so the forest steep test reuses `slope`.
  for(const f of State.environment){
    if(primary&&f.type==='forest'&&f.continuous)continue;
    if(mode==='road'&&ENV_ROAD_BLOCKERS.has(f.type)&&environmentContains(f,p,.45,slope))return true;
    if(mode==='settlement'&&ENV_SETTLEMENT_BLOCKERS.has(f.type)&&environmentContains(f,p,.20,slope))return true;
  }
  return false;
}
function roadEnvironmentConflict(road){
  const len=dist(road.a,road.b),steps=Math.max(6,Math.ceil(len/.35));
  for(let i=1;i<steps;i++){const t=i/steps,p={x:road.a.x+(road.b.x-road.a.x)*t,y:road.a.y+(road.b.y-road.a.y)*t};if(environmentBlocksPoint(p,'road'))return true}
  return false;
}
function edgeSample(edge,t){
  // Hex territory border: 'hex:<neighbourId>' is that neighbour's run of the world border.
  if(typeof edge==='string'&&edge.startsWith('hex:')){const p=localShape()?.runSample(edge.slice(4),t);if(p)return p}
  const v=t*WORLD;
  if(edge==='north')return{x:v,y:0};if(edge==='south')return{x:v,y:WORLD};if(edge==='west')return{x:0,y:v};return{x:WORLD,y:v};
}
function villageSeed(well){return (State.seed ^ Math.imul(Math.round(well.x*10),73856093) ^ Math.imul(Math.round(well.y*10),19349663))>>>0}
function roadList(completedOnly=false){return State.structures.filter(s=>s.type==='road'&&(!completedOnly||!underConstruction(s)))}
function primaryRoadList(completedOnly=false){return roadList(completedOnly).filter(r=>!!r.routeId)}
function autoList(type){return State.structures.filter(s=>s.auto&&(!type||s.type===type))}
function currentGrowthRadius(){
  const step=State.village.growthStep||0;
  return Math.min(18,5.2+step*.30);
}
function growthRng(step,salt=0){
  const well=State.structures.find(s=>s.id===State.village.wellId)||{x:WORLD/2,y:WORLD/2};
  return seedRand((villageSeed(well)^Math.imul(step+1,2654435761)^salt)>>>0);
}
const BORDER_ENTRY_SIDES=['north','east','south','west'];
const BORDER_ENTRY_FRACTIONS=[.25,.50,.75];
const BORDER_ENTRY_BACKUP_FRACTIONS=Array.from({length:19},(_,i)=>(i+1)*.05);
const ROAD_PLAN_VERSION=4;
// With the sea on one side of the map no main road (nor its sign) leaves on that side: the
// land exits are the other three edges. The sea has its own three exits instead: the middle
// of the sea edge and the sea stubs of the two adjacent edges (sea to the west: west, and
// the sea ends of north and south).
function mapSeaSide(){return State.environment?.find(f=>f.type==='sea')?.side||null}
// Hex territories: one land border per physical LAND neighbour that reaches the world border,
// in border order. Sea and lake neighbours get sea exits / no road instead.
function hexBorderEdges(){
  const s=localShape();if(!s)return null;
  const seen=new Set(),out=[];
  for(const r of s.runs){
    const sec=s.sectors.find(x=>x.id===r.sectorId);
    if(!sec||seen.has(sec.id)||['sea','lake'].includes(sec.biome))continue;
    seen.add(sec.id);out.push('hex:'+sec.id);
  }
  return out;
}
function landBorderSides(){const hex=hexBorderEdges();if(hex)return hex;const sea=mapSeaSide();return BORDER_ENTRY_SIDES.filter(e=>e!==sea)}
// Player-facing name of a border: compass bearing of the neighbour sector (+ its regional code).
function borderEdgeLabel(edge){
  const it={north:'nord',south:'sud',east:'est',west:'ovest'};
  if(it[edge])return it[edge];
  const s=localShape(),id=typeof edge==='string'&&edge.startsWith('hex:')?edge.slice(4):null,sec=id&&s?.sectors.find(x=>x.id===id);
  if(!sec)return String(edge);
  const c=WORLD/2,p=s.runSample(id,.5)||{x:c,y:c},a=Math.atan2(p.y-c,p.x-c);
  const names=['est','sud-est','sud','sud-ovest','ovest','nord-ovest','nord','nord-est'];
  return names[((Math.round(a/(Math.PI/4))%8)+8)%8]+(sec.code!=null?' ('+sec.code+')':'');
}
// Hex sea exits: one per continuous wet stretch of the world border.
function hexSeaBorderEntries(s){
  const seas=State.environment.filter(f=>f.type==='sea'),N=480,out=[];
  const wetAt=i=>{const p=s.pointAt((i+.5)/N*s.perimeter),dx=WORLD/2-p.x,dy=WORLD/2-p.y,l=Math.hypot(dx,dy)||1,q={x:p.x+dx/l*1.5,y:p.y+dy/l*1.5};return seas.some(f=>environmentContains(f,q))};
  const wet=Array.from({length:N},(_,i)=>wetAt(i));
  if(!wet.some(Boolean))return out;
  let start=wet.findIndex((w,i)=>w&&!wet[(i+N-1)%N]);
  if(start<0){const p=s.pointAt(0);return[{id:'sea-hex-ring',edge:'hex:'+(s.sectorAt(p)?.id??'ring'),kind:'sea',x:p.x,y:p.y}]}
  for(let k=0;k<N;){
    const i=(start+k)%N;if(!wet[i]){k++;continue}
    let m=k;while(m<N&&wet[(start+m)%N])m++;
    if(m-k>=3){const p=s.pointAt(((start+(k+m)/2)%N)/N*s.perimeter),sec=s.sectorAt({x:p.x+(WORLD/2-p.x)*.02,y:p.y+(WORLD/2-p.y)*.02});
      out.push({id:'sea-hex-'+(sec?.id??'x')+'-'+i,edge:'hex:'+(sec?.id??'x'),kind:'sea',x:p.x,y:p.y})}
    k=m;
  }
  return out;
}
const edgeCorners=()=>({north:[{x:0,y:0},{x:WORLD,y:0}],south:[{x:0,y:WORLD},{x:WORLD,y:WORLD}],west:[{x:0,y:0},{x:0,y:WORLD}],east:[{x:WORLD,y:0},{x:WORLD,y:WORLD}]});
function seaBorderEntries(){
  {const s=localShape();if(s)return hexSeaBorderEntries(s);}
  if(State.environment?.some(f=>f.type==='sea'&&f.regional)){
    const seas=State.environment.filter(f=>f.type==='sea'),out=[];
    for(const edge of BORDER_ENTRY_SIDES){
      let start=null;
      for(let i=0;i<=100;i++){
        const p=edgeSample(edge,(i+.5)/100),wet=i<100&&seas.some(f=>environmentContains(f,{x:Math.max(1,Math.min(199,p.x)),y:Math.max(1,Math.min(199,p.y))}));
        if(wet&&start===null)start=i;
        if(!wet&&start!==null){const q=edgeSample(edge,(start+i)/200);out.push({id:'sea-'+edge+'-'+start,edge,kind:'sea',x:q.x,y:q.y});start=null;}
      }
    }
    return out;
  }
  const sea=State.environment?.find(f=>f.type==='sea');if(!sea?.coastline?.length)return[];
  const mid=edgeSample(sea.side,.5),out=[{id:'sea-'+sea.side,edge:sea.side,kind:'sea',x:mid.x,y:mid.y}];
  const onEdge=(p,edge)=>edge==='north'?p.y<=1e-6:edge==='south'?p.y>=WORLD-1e-6:edge==='west'?p.x<=1e-6:p.x>=WORLD-1e-6;
  for(const edge of BORDER_ENTRY_SIDES){
    if(edge===sea.side)continue;
    const corner=edgeCorners()[edge].find(c=>onEdge(c,sea.side));if(!corner)continue;
    // The coast meets this edge at its first or last point; the stub runs from the corner.
    const ends=[sea.coastline[0],sea.coastline[sea.coastline.length-1]];
    const end=ends.slice().sort((a,b)=>dist(a,corner)-dist(b,corner))[0];
    const along=edge==='north'||edge==='south'?{x:end.x,y:corner.y}:{x:corner.x,y:end.y};
    out.push({id:'sea-'+edge,edge,kind:'sea',x:(corner.x+along.x)/2,y:(corner.y+along.y)/2});
  }
  return out;
}
// A land exit on the sea stub of an edge next to the sea: the border point itself reads as
// dry, so the test is a step inside the map, with a margin from the coast.
function borderEntryOnSea(e){
  if(State.environment?.some(f=>f.type==='sea'&&f.regional))return State.environment.some(f=>f.type==='sea'&&environmentContains(f,{x:Math.min(WORLD-1,Math.max(1,e.x)),y:Math.min(WORLD-1,Math.max(1,e.y))},4));
  const sea=State.environment?.find(f=>f.type==='sea');if(!sea)return false;
  const p={x:Math.min(WORLD-1,Math.max(1,e.x)),y:Math.min(WORLD-1,Math.max(1,e.y))};
  return environmentContains(sea,p,4);
}
function borderEntryCandidates(){
  const out=[];
  for(const edge of landBorderSides()){
    BORDER_ENTRY_FRACTIONS.forEach((t,index)=>{
      const p=edgeSample(edge,t);
      out.push({id:`border-${edge}-${index}`,edge,index,t,x:p.x,y:p.y});
    });
  }
  return out;
}
function validBorderEntrySelection(entries){
  const sides=landBorderSides();
  return Array.isArray(entries)&&entries.length===sides.length&&sides.every(edge=>
    entries.some(e=>e?.edge===edge&&!borderEntryOnSea(e)&&(BORDER_ENTRY_FRACTIONS.includes(e.t)||BORDER_ENTRY_BACKUP_FRACTIONS.some(t=>Math.abs(t-e.t)<1e-6))&&
      dist(e,edgeSample(edge,e.t))<.001)
  );
}
function ensureBorderEntrySelection(){
  if(validBorderEntrySelection(State.village.borderEntries))return State.village.borderEntries;

  const all=borderEntryCandidates(),rnd=seedRand((State.seed^0x6d2b79f5)>>>0),selected=[];
  for(const edge of landBorderSides()){
    const options=all.filter(e=>e.edge===edge);
    const start=Math.floor(rnd()*options.length);
    const ordered=options.map((_,i)=>options[(start+i)%options.length]);
    // Main roads open a cut through woods and get wooden bridges over water.
    // Target selection should reject slopes/sea, not forest or river banks.
    let choice=ordered.find(e=>!primaryRoadTerrainBlocked(e)&&!borderEntryOnSea(e));
    if(!choice){
      const base=ordered[0]?.t||.5;
      choice=BORDER_ENTRY_BACKUP_FRACTIONS.slice().sort((a,b)=>Math.abs(a-base)-Math.abs(b-base))
        .map((t,i)=>({id:'border-'+edge+'-alternate-'+i,edge,index:-1,t,...edgeSample(edge,t)}))
        .find(e=>!primaryRoadTerrainBlocked(e)&&!borderEntryOnSea(e));
    }
    selected.push({...choice||ordered[0]});
  }
  State.village.borderEntries=selected;
  return selected;
}
function ensureRoadPlan(){
  const well=State.structures.find(s=>s.id===State.village.wellId);if(!well)return[];
  const entries=ensureBorderEntrySelection();

  State.village.seaEntries=seaBorderEntries();
  if(State.village.roadPlanVersion===ROAD_PLAN_VERSION&&Array.isArray(State.village.roadPlan)&&State.village.roadPlan.length===entries.length){
    return State.village.roadPlan;
  }

  State.village.roadPlan=entries.map((entry,i)=>({
    id:'arterial-'+i,
    edge:entry.edge,
    entryId:entry.id,
    target:{x:entry.x,y:entry.y,edge:entry.edge},
    connected:false
  }));
  State.village.roadPlanVersion=ROAD_PLAN_VERSION;
  State.village.baseRoadAngle=Math.atan2(State.village.roadPlan[0].target.y-well.y,State.village.roadPlan[0].target.x-well.x);
  return State.village.roadPlan;
}
function connectSelectedBorderMainRoads(){
  // Synchronous helper for deterministic QA and explicit repair calls.
  // The real app uses connectBorderMainRoadsInFrames, including on reload.
  const well=State.structures.find(s=>s.id===State.village.wellId),plan=ensureRoadPlan();
  if(!well||!plan.length)return 0;
  let changed=0;
  for(const route of plan){
    if(mainRoadRouteDeleted(route.id))continue;
    route.planningToBorder=true;
    try{
      if(!arterialRouteContinuous(route.id))changed+=rebuildArterialRoute(route.id,[]);
      route.connected=arterialRouteContinuous(route.id);
    }finally{delete route.planningToBorder}
    window.__conquerAnalytics?.event('MAIN_ROAD_RESULT',{
      routeId:route.id,edge:route.edge,connected:route.connected,segments:routeRoads(route.id).length,
      mode:'sync'
    },route.connected?'info':'warn');
  }
  if(changed)invalidateNavigation(false);
  return changed;
}
// Every lattice node findRoadRepairWork could expand on its way to the border, for any corridor
// pad: the same global 0.5U lattice and 8 neighbours, but terrain only (no structures, segment
// or clearance tests), seeded on the 6-step square nearestFree() searches around the start. A
// search goal also lies within 6 steps of its border point, so an edge that no node comes
// within 6 steps of is out of reach of every main-road search towards it.
function* borderReachabilityWork(start,edges){
  const step=.5,near=6,N=Math.round(WORLD/step)+1,state=new Uint8Array(N*N); // 1 open, 2 blocked
  const missing=new Set(edges),reached=new Set();
  const gap={north:(x,y)=>y,south:(x,y)=>N-1-y,west:x=>x,east:x=>N-1-x};
  // Hex border ('hex:<neighbourId>'): distance in lattice steps from that neighbour's run of the
  // outline, sampled every 1U or less; one step of slack so the proof stays on the safe side.
  for(const edge of missing)if(!gap[edge]){
    const samples=[],a=edgeSample(edge,0),b=edgeSample(edge,1),count=Math.max(24,Math.ceil(dist(a,b)*1.5));
    for(let i=0;i<=count;i++){const p=edgeSample(edge,i/count);samples.push(p.x/step,p.y/step)}
    gap[edge]=(x,y)=>{let d=Infinity;for(let i=0;i<samples.length;i+=2)d=Math.min(d,Math.max(Math.abs(samples[i]-x),Math.abs(samples[i+1]-y)));return Math.max(0,d-1)};
  }
  // Best-first towards the nearest edge still missing: open ground reaches each edge in a few
  // hundred nodes, an enclosed plateau is used up in a few thousand.
  const priority=(x,y)=>{let f=Infinity;for(const e of missing)f=Math.min(f,gap[e](x,y));return f};
  let open=new PeasantMinHeap();
  const visit=(x,y)=>{
    if(x<0||y<0||x>=N||y>=N)return;
    const k=y*N+x;if(state[k])return;
    state[k]=primaryRoadTerrainBlocked({x:x*step,y:y*step})?2:1;
    if(state[k]===1)open.push({k,f:priority(x,y)});
  };
  const cx=Math.round(start.x/step),cy=Math.round(start.y/step);
  for(let dy=-near;dy<=near;dy++)for(let dx=-near;dx<=near;dx++)visit(cx+dx,cy+dy);
  let n=0;
  while(open.length&&missing.size){
    if(++n%32===0)yield;
    const k=open.pop().k,x=k%N,y=(k-x)/N;
    let hit=false;
    for(const e of missing)if(gap[e](x,y)<=near){missing.delete(e);reached.add(e);hit=true}
    if(hit&&missing.size){
      const rest=open.a.map(o=>o.k);open=new PeasantMinHeap();
      for(const q of rest)open.push({k:q,f:priority(q%N,(q-q%N)/N)});
    }
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)visit(x+dx,y+dy);
  }
  return reached;
}
// A route whose path was blocked by a change made while it was planned is planned again, at most this often.
const FOUNDING_ROUTE_ATTEMPTS=3;
let foundingRoadJob=null;
// The relief the `unreachable` flags were proven on (runtime only: every load plans again).
// Terraforming and earthworks bump reliefBandRevision (clearReliefBandCache) and may open a way
// down the slopes, so processVillageGrowth plans the flagged routes again when it moves.
let borderReachRelief=null;
// ---- Main roads planned while the player types the village name ---------------------------------
// The click on the first well fixes everything the routes depend on, so their search starts there
// and runs in short slices behind the naming dialog. It works on a private copy of the village and
// of the structures list (with the founding stockyard where it will be placed), swapped in only for
// the length of a slice: nothing is built or saved until the name is confirmed. The confirmation
// takes the plan over, finished or not (connectBorderMainRoadsInFrames); cancelling drops it.
let foundingDraft=null;
function planFoundingRoadsAhead(well){
  foundingDraft=null;
  if(!well||State.village.founded)return;
  const d=foundingDraft={well,x:well.x,y:well.y,seed:State.seed,environment:State.environment,envRevision:environmentRevision,
    relief:State.relief,reliefRevision:reliefBandRevision,paths:new Map(),done:false,adopted:false,
    village:{...State.village,wellId:well.id,founded:true,roadPlan:null,roadPlanVersion:0,baseRoadAngle:null,
      borderEntries:State.village.borderEntries?.map(e=>({...e}))},structures:State.structures.slice()};
  function* work(){
    const yard=window.ConquerStorageYard?.findNear?.(well);
    if(yard)d.structures.push({...yard,id:'stockyard:'+well.id});
    d.obstacles=foundingObstacles(d.structures);
    yield;
    const plan=ensureRoadPlan().filter(r=>!mainRoadRouteDeleted(r.id));
    const reach=yield* borderReachabilityWork(well,plan.map(r=>r.edge));
    for(const r of plan)if(!reach.has(r.edge))r.unreachable=true;
    for(const r of plan){
      if(!r.unreachable)d.paths.set(r.id,yield* buildArterialRepairWork(r.id));
      yield;
    }
  }
  const iterator=work();
  // One step; before the confirmation it sees the private copies instead of the real State.
  d.step=()=>{
    if(d.adopted){d.done=!!iterator.next().done;return}
    const village=State.village,structures=State.structures;
    State.village=d.village;State.structures=d.structures;
    try{d.done=!!iterator.next().done}finally{State.village=village;State.structures=structures}
  };
  const tick=()=>{
    if(foundingDraft!==d||d.adopted||d.done)return;
    if(State.pendingWellId!==well.id||!foundingDraftValid(d)){foundingDraft=null;releaseRoadRepairPointMemo();return}
    const deadline=performance.now()+8;
    try{do d.step();while(!d.done&&performance.now()<deadline)}
    catch(err){foundingDraft=null;console.warn('CONQUER_FOUNDING_DRAFT',err);return} // planned after the confirmation, as before
    if(!d.done)scheduleRoadSlice(tick);
  };
  setTimeout(tick,0);
}
// What a planned path had to avoid: if the same buildings stand in the same places, it needs no new check.
function foundingObstacles(list){
  return list.filter(s=>s.type!=='road'&&!s.primaryBridgeFor).map(s=>[s.id,s.type,s.x,s.y,s.w,s.h,s.angle,s.a?.x,s.a?.y,s.b?.x,s.b?.y].join(',')).join(';');
}
function foundingDraftValid(d){
  return State.structures.includes(d.well)&&d.well.x===d.x&&d.well.y===d.y&&State.seed===d.seed&&
    State.environment===d.environment&&environmentRevision===d.envRevision&&State.relief===d.relief&&reliefBandRevision===d.reliefRevision;
}
// The scene behind the naming dialog rests while the plan is computed: a redraw per slice doubled the time.
function planningFoundingDraft(){return !!foundingDraft&&!foundingDraft.done&&State.pendingWellId===foundingDraft.well.id}
// Hands the plan over to the village just founded: same targets, so the search can also go on.
function takeFoundingDraft(well){
  const d=foundingDraft;foundingDraft=null;
  if(!d||d.well!==well||!d.village.roadPlan||!foundingDraftValid(d))return null;
  const {borderEntries,roadPlan,roadPlanVersion,baseRoadAngle}=d.village;
  Object.assign(State.village,{borderEntries,roadPlan,roadPlanVersion,baseRoadAngle});
  d.adopted=true;return d;
}
function connectBorderMainRoadsInFrames(onDone=()=>{}){
  const village=State.village,well=State.structures.find(s=>s.id===village.wellId);
  const draft=takeFoundingDraft(well);
  const plan=ensureRoadPlan();
  if(!well||!plan.length)return;
  const job={village};foundingRoadJob=job;
  const active=()=>foundingRoadJob===job&&State.village===village&&village.founded&&State.structures.includes(well);
  function* work(){
    let changed=0;
    // Main roads may not cross relief bands, so a well on an isolated plateau (or in a closed
    // basin) can never reach some edges. One terrain flood fill proves it at once; the corridor
    // searches below would spend minutes of slices on it, route after route, while housing
    // waits for them (processVillageGrowth). Routes that already have roads keep planning as before.
    const fresh=plan.filter(r=>!mainRoadRouteDeleted(r.id)&&!routeRoads(r.id).length);
    for(const r of plan)if(!fresh.includes(r))delete r.unreachable;
    if(draft){
      while(!draft.done){if(!active())return changed;draft.step();yield}
      borderReachRelief={village,revision:draft.reliefRevision};
    }else if(fresh.length){
      const revision=reliefBandRevision,reach=yield* borderReachabilityWork(well,fresh.map(r=>r.edge));
      if(!active())return changed;
      for(const r of fresh){if(reach.has(r.edge))delete r.unreachable;else r.unreachable=true}
      borderReachRelief={village,revision};
    }
    for(const route of plan){
      if(!active())break;
      if(mainRoadRouteDeleted(route.id))continue;
      const t0=performance.now();
      let attempted=0;
      route.planningToBorder=true;
      try{
        const ready=draft?.paths.get(route.id);
        if(ready&&!arterialRouteContinuous(route.id))changed+=yield* rebuildArterialWork(route.id,[],active,()=>foundingObstacles(State.structures)!==draft.obstacles,ready);
        while(!route.unreachable&&active()&&!mainRoadRouteDeleted(route.id)&&!arterialRouteContinuous(route.id)){
          attempted++;
          const revision=navPerf.navInvalidations||0;
          // A change made while planning (a site completing, a house placed) no longer throws the
          // finished path away: it is checked again at the commit and replanned only if blocked.
          const added=yield* rebuildArterialWork(route.id,[],active,()=>(navPerf.navInvalidations||0)!==revision);
          changed+=added;
          if(added||(navPerf.navInvalidations||0)===revision||attempted>=FOUNDING_ROUTE_ATTEMPTS)break;
          yield;
        }
      }finally{
        if(active()){
          route.connected=arterialRouteContinuous(route.id);
          delete route.planningToBorder;
          window.__conquerAnalytics?.event('MAIN_ROAD_RESULT',{
            routeId:route.id,edge:route.edge,connected:route.connected,unreachable:!!route.unreachable,
            segments:routeRoads(route.id).length,attempted,
            elapsedMs:+(performance.now()-t0).toFixed(1),
            target:route.target
          },route.connected?'info':'warn');
        }
      }
      // No ground re-bake per route: on a 40000 U² map each one cost ~1 s and the whole job must
      // stay within a few seconds. Every caller's onDone marks ground/base dirty and draws once.
      yield;
    }
    return changed;
  }
  const iterator=work();
  function tick(){
    if(!active()){if(foundingRoadJob===job)foundingRoadJob=null;releaseRoadRepairPointMemo();return}
    // 10 ms slices (the scene redraws at 10 fps meanwhile, settlement-app-simulation.js).
    const deadline=performance.now()+10;
    let step;
    do{step=iterator.next()}while(!step.done&&performance.now()<deadline);
    if(step.done){foundingRoadJob=null;releaseRoadRepairPointMemo();onDone(step.value);return}
    scheduleRoadSlice(tick);
  }
  // Keep all initial and reloaded main-road routing off the input/load handler.
  setTimeout(tick,0);
}
// Next slice of a cooperative road job. Nested setTimeout(0) is clamped to >= 4 ms by browsers,
// so 6 ms slices ran at ~60% duty; a MessageChannel task (as React's scheduler does) follows
// immediately and still lets the browser render frames between tasks. Where MessageChannel is
// missing (the Node test sandboxes, which queue setTimeout) it falls back to setTimeout.
const roadSliceQueue=[];let roadSliceChannel=null;
function scheduleRoadSlice(fn){
  if(typeof MessageChannel!=='function'){setTimeout(fn,0);return}
  if(!roadSliceChannel){
    roadSliceChannel=new MessageChannel();
    roadSliceChannel.port1.onmessage=()=>{const next=roadSliceQueue.shift();if(next)next()};
  }
  roadSliceQueue.push(fn);roadSliceChannel.port2.postMessage(0);
}
// Road magnet on the two mouths of a gate: the road ends at the gate centre, after a straight
// approach along the passage, so roads drawn to either mouth meet inside and join up.
function gateRoadPort(p){
  let best=null;
  for(const gate of State.structures){
    if(gate.type!=='gate')continue;
    const info=gatePassageInfo(gate);if(!info)continue;
    const q=toLocalPoint(gate,p),d=rectDims(gate);
    for(const side of [-1,1]){
      const mouth={x:gate.x+info.ux*side*d.w/2,y:gate.y+info.uy*side*d.w/2};
      const inside=Math.abs(q.x)<=d.w/2&&Math.abs(q.y)<=d.h/2&&Math.sign(q.x||side)===side;
      const distance=inside?0:dist(p,mouth);
      if(distance>ROAD_RULES.snapNodeDistance||(best&&distance>=best.distance))continue;
      const reach=d.w/2+.75;
      best={gateId:gate.id,distance,center:{x:gate.x,y:gate.y},
        approach:{x:gate.x+info.ux*side*reach,y:gate.y+info.uy*side*reach}};
    }
  }
  return best;
}
// The legs of a manual road whose ends may sit on gate mouths: A, its approach, B's approach, B.
function manualRoadLegs(a,b,aPort=null,bPort=null){
  const pts=[a];
  if(aPort)pts.push(aPort.approach);
  if(bPort&&!(aPort&&aPort.gateId===bPort.gateId))pts.push(bPort.approach);
  pts.push(b);
  const legs=[];
  for(let i=0;i+1<pts.length;i++)if(dist(pts[i],pts[i+1])>.05)legs.push({a:{...pts[i]},b:{...pts[i+1]}});
  return legs;
}
// Road magnet on the two ends of every bridge (also under construction, main-road decks and
// gate half-bridges): the road lands exactly on the end. A pointer on the deck takes the nearer end.
function bridgeRoadEnd(p){
  let best=null;
  for(const s of State.structures){
    if(!['bridge','ramp','stairway'].includes(s.type)||!s.a||!s.b)continue;
    const L=dist(s.a,s.b)||1,ux=(s.b.x-s.a.x)/L,uy=(s.b.y-s.a.y)/L;
    const along=(p.x-s.a.x)*ux+(p.y-s.a.y)*uy,across=Math.abs((p.x-s.a.x)*-uy+(p.y-s.a.y)*ux);
    const onDeck=along>=0&&along<=L&&across<=(Number(s.width)||1.2)/2;
    for(const end of ['a','b']){
      const distance=onDeck&&(end==='a')===(along<=L/2)?0:dist(p,s[end]);
      if(distance>ROAD_RULES.snapNodeDistance||(best&&distance>=best.distance))continue;
      best={bridgeId:s.id,end,distance,point:{x:s[end].x,y:s[end].y}};
    }
  }
  return best;
}
// Road magnet on other roads (ROAD-MAGNET-ROAD): main, secondary and automatic roads, also still
// under construction. Reach follows the zoom (at least 1.5 U); a road end within the end pull
// wins over the side of the road, otherwise the nearest point of the side (a T junction).
function roadRoadSnap(p){
  const radius=Math.max(1.5,typeof linearMagnetRadius==='function'?linearMagnetRadius():0),endPull=Math.max(1,radius*.6);
  let end=null,side=null;
  for(const road of roadList()){
    if(!road.a||!road.b)continue;
    for(const k of ['a','b']){
      const d=dist(p,road[k]);
      if(d<=endPull&&(!end||d<end.distance))end={roadId:road.id,end:k,distance:d,point:{x:road[k].x,y:road[k].y}};
    }
    const q=closestPointOnSegment(p,road.a,road.b),d=dist(p,q);
    if(d<=radius&&(!side||d<side.distance))side={roadId:road.id,end:null,distance:d,point:{x:q.x,y:q.y}};
  }
  return end||side;
}
function mainRoadSnapAnchor(p){
  const port=gateRoadPort(p);
  if(port)return{point:{...port.center},magnet:true,gatePort:port};
  const bridge=bridgeRoadEnd(p);
  let best={point:{x:snapGrid(p.x),y:snapGrid(p.y)},distance:Infinity};

  const consider=q=>{
    if(!q)return;
    const d=dist(p,q);
    if(d<=ROAD_RULES.snapNodeDistance&&d<best.distance)best={point:{x:q.x,y:q.y},distance:d};
  };

  for(const entry of ensureBorderEntrySelection())consider(entry);
  for(const well of State.structures)if(well.type==='well')consider(well);

  const road=roadRoadSnap(p),roadDistance=road?road.distance:Infinity;
  if(bridge&&bridge.distance<=Math.min(best.distance,roadDistance))return{point:bridge.point,magnet:true,bridgeEnd:bridge};
  if(road&&(road.end||roadDistance<best.distance))return{point:road.point,magnet:true,roadSnap:{roadId:road.roadId,end:road.end}};
  return{point:best.point,magnet:Number.isFinite(best.distance)};
}
// Major roads cut through riverbeds on existing, selectable wooden decks.
function autoPrimaryRoadBridges(road){
  if(!isPrimaryRoad(road)||!road?.a||!road?.b)return 0;
  // Every main-road segment also opens its groove through a continuous woodland.
  carveForestGroove(road);
  if(State.structures.some(s=>s.type==='bridge'&&s.primaryBridgeFor===road.id))return 0;
  const bridges=finishRoadWork(primaryRoadBridgesWork(road));
  State.structures.push(...bridges);
  return bridges.length;
}
// Shared by synchronous road tools and staged village founding. Only returns
// bridge objects: it never changes structures, forest grooves or navigation.
// replacing: the route this road is prepared for. Its present decks leave with its present roads at
// the commit, so they do not span the new crossing; those already prepared for it do.
function* primaryRoadBridgesWork(road,stillValid=()=>true,replacing=null,prepared=[]){
  const water=State.environment.filter(f=>['river','stream'].includes(f.type));
  const bridges=[];if(!water.length)return bridges;
  let index=0;
  // One bridge per crossing of the watercourse CENTRELINE. A road route is cut
  // into several segments; a wet span that straddles two segments must not
  // produce two half bridges: only the segment that crosses the centreline
  // owns the deck, which is centred there and laid on the river normal.
  const crossings=[];let checks=0;
  for(const river of water)for(let i=1;i<river.points.length;i++){
    if(++checks%16===0){yield;if(!stillValid())return[]}
    const p=river.points[i-1],q=river.points[i],cross=riverCenterlineCross(road.a,road.b,p,q);
    if(cross)crossings.push({intersection:cross,closest:{river,p,q}});
  }
  // A crossing already spanned by another deck (an adjacent route) is not rebuilt.
  const leaving=replacing&&crossings.length?new Set(routeRoads(replacing).map(r=>r.id)):null;
  const decks=()=>State.structures.filter(s=>s.type==='bridge'&&s.a&&s.b&&!leaving?.has(s.primaryBridgeFor))
    .concat(prepared.filter(s=>s.type==='bridge'),bridges);
  for(const crossing of crossings){
    if(decks().some(d=>pointSegmentDistance(crossing.intersection,d.a,d.b)<=Math.max(.6,(Number(d.width)||1.2)/2)))continue;
    yield* addSpan(crossing);
  }
  return bridges;
  function* addSpan({intersection,closest}){
    const tx=closest.q.x-closest.p.x,ty=closest.q.y-closest.p.y,tLen=Math.hypot(tx,ty)||1;
    const nx=-ty/tLen,ny=tx/tLen;
    const riverHalf=(closest.river.width||1.25)/2+.48;
    const bankA={x:intersection.x-nx*riverHalf,y:intersection.y-ny*riverHalf};
    const bankB={x:intersection.x+nx*riverHalf,y:intersection.y+ny*riverHalf};
    // Projection onto the new bridge normal is the shortest legal span.
    if(!terrainSlopeKind(bankA)&&!terrainSlopeKind(bankB)){
      const za=terrainPlateauElevation(bankA),zb=terrainPlateauElevation(bankB);
      if(za!=null&&zb!=null&&Math.abs(za-zb)<=.01){
        bridges.push({id:'river-bridge-'+road.id+'-'+index++,
          type:'bridge',auto:true,primaryBridgeFor:road.id,
          variant:'wood',a:bankA,b:bankB,
          width:Math.max(1.2,(road.width||.62)+.58),
          length:dist(bankA,bankB),groundZ:za,
          ...(road.construction?{construction:{...road.construction}}:{})});
        return;
      }
    }
  }
}
function syncPrimaryRoadBridges(){
  const activeRoads=new Set(State.structures.filter(isPrimaryRoad).map(r=>r.id));
  State.structures=State.structures.filter(s=>!s.primaryBridgeFor||activeRoads.has(s.primaryBridgeFor));
  let added=0;
  for(const road of State.structures.slice().filter(isPrimaryRoad))added+=autoPrimaryRoadBridges(road);
  if(added)invalidateSceneCache(['landscape','ground']);
  return added;
}
function perpendicularRiverRoadPath(a,b){
  // Real road geometry bends onto the shortest bank-to-bank normal.
  // This keeps the visual timber bridge aligned with the actual road route.
  const water=State.environment.filter(f=>f.type==='river'||f.type==='stream');
  let best=null;
  for(const river of water)for(let i=1;i<river.points.length;i++){
    const u=river.points[i-1],v=river.points[i],cross=riverCenterlineCross(a,b,u,v);
    if(!cross)continue;
    const t=dist(a,cross)/Math.max(.001,dist(a,b));
    if(t>.98||t<.02)continue;
    if(!best||t<best.t)best={river,u,v,cross,t};
  }
  if(!best)return[a,b];
  const dx=best.v.x-best.u.x,dy=best.v.y-best.u.y,l=Math.hypot(dx,dy)||1;
  let nx=-dy/l,ny=dx/l;
  if(nx*(b.x-a.x)+ny*(b.y-a.y)<0){nx=-nx;ny=-ny}
  const half=(best.river.width||1.25)/2+.48;
  const near={x:best.cross.x-nx*half,y:best.cross.y-ny*half};
  const far={x:best.cross.x+nx*half,y:best.cross.y+ny*half};
  if(![near,far].every(p=>p.x>=0&&p.x<=WORLD&&p.y>=0&&p.y<=WORLD&&!terrainSlopeKind(p)))return[a,b];
  if(dist(a,near)<.10||dist(far,b)<.10)return[a,b];
  // A perpendicular bridge is only valid when BOTH new approach bends also
  // avoid forest, hills and steep relief. Do not introduce forbidden slope
  // shortcuts into an otherwise valid pathfinding result.
  // Main roads use their own terrain rule (they carve continuous woodland).
  if(!primaryRoadSegmentClear(a,near)||!primaryRoadSegmentClear(near,far)||!primaryRoadSegmentClear(far,b))return[a,b];
  return[a,near,far,b];
}
// Road a→b crossing the river centreline piece u→v. The search stands on a .5U lattice and so do
// many river points: a road vertex exactly on the centreline used to count for neither of its two
// segments, and the road forded the river unseen. The centreline is therefore read a hair beside
// itself, off every lattice: passing through a vertex counts once, touching the line does not.
const RIVER_READ_OFFSET=Object.freeze({x:.00137,y:.00071});
function riverCenterlineCross(a,b,u,v){
  const r={x:b.x-a.x,y:b.y-a.y},s={x:v.x-u.x,y:v.y-u.y},den=r.x*s.y-r.y*s.x;
  if(Math.abs(den)<1e-8)return null;
  const q={x:u.x+RIVER_READ_OFFSET.x-a.x,y:u.y+RIVER_READ_OFFSET.y-a.y},t=(q.x*s.y-q.y*s.x)/den,w=(q.x*r.y-q.y*r.x)/den;
  if(t>=0&&t<1&&w>=0&&w<1)return{x:a.x+t*r.x,y:a.y+t*r.y};
  return null;
}
function primaryRoadSegmentClear(u,v){
  const steps=Math.max(2,Math.ceil(dist(u,v)/.09));
  for(let i=0;i<=steps;i++){
    const t=i/steps,p={x:u.x+(v.x-u.x)*t,y:u.y+(v.y-u.y)*t};
    if(environmentBlocksPoint(p,'primary'))return false;
  }
  return true;
}
// Every river crossing of a main road is ONE deck laid on the river normal:
// interior vertices standing in the wet band (which would split the crossing
// over two road segments) are dropped, then each crossing is bent onto the
// shortest bank-to-bank line, including several crossings on one long span.
function alignedRiverRoadPolyline(points){
  if(!points||points.length<2)return points||[];
  const water=State.environment.filter(f=>(f.type==='river'||f.type==='stream')&&f.points?.length>1);
  const wet=p=>water.some(f=>{
    for(let i=1;i<f.points.length;i++)if(pointSegmentDistance(p,f.points[i-1],f.points[i])<=(f.width||1.25)/2+.48)return true;
    return false;
  });
  const index=riverCrossingIndex(),crossings=pts=>{
    let n=0;for(let i=1;i<pts.length;i++)n+=riverCrossingCount(pts[i-1],pts[i],index);return n;
  };
  const dry=[points[0]];
  for(let i=1;i<points.length-1;i++){
    if(wet(points[i])&&primaryRoadSegmentClear(dry.at(-1),points[i+1])&&
      crossings([dry.at(-1),points[i+1]])<=crossings([dry.at(-1),points[i],points[i+1]]))continue;
    dry.push(points[i]);
  }
  dry.push(points.at(-1));
  const route=[{...dry[0]}];
  for(let i=1;i<dry.length;i++){
    for(let guard=0;guard<12;guard++){
      const segment=perpendicularRiverRoadPath(route.at(-1),dry[i]);
      if(segment.length<=2)break;
      // The bank bends must not add crossings (e.g. clipping a nearby meander).
      if(crossings(segment)>crossings([route.at(-1),dry[i]]))break;
      for(let j=1;j<segment.length-1;j++)
        if(dist(route.at(-1),segment[j])>.001)route.push({...segment[j]});
    }
    if(dist(route.at(-1),dry[i])>.001)route.push({...dry[i]});
  }
  return route;
}
// River-crossing count of a road polyline against the watercourse centrelines.
// Main-road routing minimises it: a longer dry detour beats an extra bridge.
const RIVER_CROSSING_PENALTY=60;
function riverReachesMapEdge(f){
  const onEdge=p=>!inWorldZone(p)||!inWorldZone(p,-2);
  return f.points?.length>1&&onEdge(f.points[0])&&onEdge(f.points.at(-1));
}
// Cached until the environment list/length/revision or the canvas change (it was rebuilt for
// every search and leg); numeric cell keys, offset so river ends beyond the canvas stay valid.
let riverCrossingIndexState=null;
function riverCrossingIndex(){
  const env=State.environment||[],st=riverCrossingIndexState,sig=roadBlockerSignature(env,RIVER_INDEX_TYPES);
  if(st&&sameSignature(st.sig,sig)&&st.world===WORLD)return st.index;
  const index=buildRiverCrossingIndex();
  riverCrossingIndexState={sig,world:WORLD,index};
  return index;
}
const riverCellKey=(cx,cy)=>(cx+4096)*65536+(cy+4096),RIVER_INDEX_TYPES=new Set(['river','stream']);
function buildRiverCrossingIndex(){
  const cell=1.5,cells=new Map();let count=0,boundary=0;
  for(const f of State.environment)if((f.type==='river'||f.type==='stream')&&f.points?.length>1){
    // Edge-to-edge watercourses get a parity bit (see minimumRiverCrossings).
    const bit=boundary<30&&riverReachesMapEdge(f)?1<<boundary++:0;
    for(let i=1;i<f.points.length;i++){
      const u=f.points[i-1],v=f.points[i],seg={u,v,bit};count++;
      for(let cx=Math.floor(Math.min(u.x,v.x)/cell);cx<=Math.floor(Math.max(u.x,v.x)/cell);cx++)
        for(let cy=Math.floor(Math.min(u.y,v.y)/cell);cy<=Math.floor(Math.max(u.y,v.y)/cell);cy++){
          const k=riverCellKey(cx,cy),list=cells.get(k);if(list)list.push(seg);else cells.set(k,[seg]);
        }
    }
  }
  return{cell,cells,count};
}
// Each segment is visited once per call through a stamp (no Set per call: A* asks this for
// every edge it relaxes).
let riverStepStamp=0;
function riverCrossingStep(a,b,index=riverCrossingIndex()){
  if(!index.count)return{n:0,flip:0};
  const stamp=++riverStepStamp;let n=0,flip=0;
  for(let cx=Math.floor(Math.min(a.x,b.x)/index.cell);cx<=Math.floor(Math.max(a.x,b.x)/index.cell);cx++)
    for(let cy=Math.floor(Math.min(a.y,b.y)/index.cell);cy<=Math.floor(Math.max(a.y,b.y)/index.cell);cy++){
      const list=index.cells.get(riverCellKey(cx,cy));if(!list)continue;
      for(const seg of list){
        if(seg.stamp===stamp)continue;seg.stamp=stamp;
        if(riverCenterlineCross(a,b,seg.u,seg.v)){n++;flip^=seg.bit}
      }
    }
  return{n,flip};
}
function riverCrossingCount(a,b,index=riverCrossingIndex()){return riverCrossingStep(a,b,index).n}
// Bitmask of the edge-to-edge watercourses separating a from b (one bit each).
function riverSeparationMask(a,b){
  let mask=0,boundary=0;
  for(const f of State.environment){
    if((f.type!=='river'&&f.type!=='stream')||!(f.points?.length>1))continue;
    if(boundary>=30||!riverReachesMapEdge(f))continue;
    const bit=1<<boundary++;
    let n=0;for(let i=1;i<f.points.length;i++)if(riverCenterlineCross(a,b,f.points[i-1],f.points[i]))n++;
    if(n%2)mask|=bit;
  }
  return mask;
}
function bitCount(mask){let n=0;while(mask){mask&=mask-1;n++}return n}
function* polylineRiverCrossingsWork(points,index=riverCrossingIndex()){
  let n=0;for(let i=1;i<(points?.length||0);i++){if(i%4===0)yield;n+=riverCrossingCount(points[i-1],points[i],index)}
  return n;
}
// Lower bound on the crossings of ANY route a→b: a watercourse running from
// map edge to map edge separates the map, so the parity of the straight
// chord's crossings is forced. Streams ending inland give no bound.
function minimumRiverCrossings(a,b){return bitCount(riverSeparationMask(a,b))}
function polylineLength(points){let L=0;for(let i=1;i<(points?.length||0);i++)L+=dist(points[i-1],points[i]);return L}
// Main-road leg with the fewest river crossings: the straight line is kept only
// when no bounded search finds a route with fewer bridges.
function* minimalCrossingRoadLeg(a,b,width,ignore,searches,onRetry=null){
  const index=riverCrossingIndex();let best=null;
  function* consider(leg){
    if(!leg||leg.length<2)return;
    const c=yield* polylineRiverCrossingsWork(leg,index),L=polylineLength(leg);
    if(!best||c<best.c||(c===best.c&&L<best.L-1e-6))best={leg,c,L};
  }
  const floor=minimumRiverCrossings(a,b);
  // The parity floor only knows edge-to-edge rivers; a river from the border into the sea or a
  // lake is just as unavoidable. The coarse bound below sees those too, so a wider search is
  // only tried while fewer bridges are still possible (it used to re-find the same route twice).
  let bound=null;
  function* minimal(){
    if(!best)return false;
    if(best.c<=floor)return true;
    if(bound===null)bound=yield* riverCrossingLowerBoundWork(a,b);
    return best.c<=bound;
  }
  if(yield* roadRepairSegmentWork(a,b,width,ignore,null,true,roadEnvironmentIndex()))yield* consider([a,b]);
  if(yield* minimal())return best.leg;
  // A route found with more bridges than proven necessary can only improve in a wider box, and
  // the widest box contains every narrower one: go straight to it, keeping the skipped boxes as
  // fallbacks for when it runs out of nodes. A missing route still widens one step at a time.
  const queue=searches.slice();let jumped=false,exhausted=false;
  while(queue.length){
    const [pad,guard]=queue.shift();
    roadSearchRasterExhausted=false;
    const leg=yield* findRoadRepairWork(a,b,width,pad,ignore,guard,true);
    exhausted=exhausted||roadSearchRasterExhausted;
    yield* consider(leg);
    if(yield* minimal())break;
    const found=!!leg&&leg.length>1;
    if(!found)onRetry?.(pad);
    if(found&&jumped)break;
    if(found&&queue.length>1){queue.unshift(queue.pop());jumped=true}
  }
  // Last resort: every grid search ran out of box, so a gap narrower than the grid's safety
  // margin may be the only way. One exact search in the widest box.
  if(!best&&exhausted&&searches.length){
    const [pad,guard]=searches[searches.length-1];
    yield* consider(yield* findRoadRepairWork(a,b,width,pad,ignore,guard,true,true));
  }
  return best?.leg||null;
}
// Lower bound on the river crossings of ANY main road from a to b, on a coarse 2U grid where
// only sea, lakes and mountains block (forests, hills, slopes and structures count as passable,
// so every real route is also a route here) and each step costs the rivers it crosses.
// Dijkstra with integer buckets from a's cell; 0 when b's cell is not reached (no claim).
// Grid, blocked cells, per-step crossings and distances per start are cached until the
// environment list/length/revision or the canvas change.
// The grid is shifted by an odd fraction so a river on a round coordinate never runs exactly
// through cell centres (a step that only touches a centreline is not a crossing).
const RIVER_BOUND_STEP=2,RIVER_BOUND_OFFSET=.731,RIVER_BOUND_TYPES=new Set(['sea','pond','mountain','river','stream']);
let riverBoundState=null;
function* riverCrossingLowerBoundWork(a,b){
  const env=State.environment||[];
  let st=riverBoundState;
  const sig=roadBlockerSignature(env,RIVER_BOUND_TYPES);
  if(!st||!sameSignature(st.sig,sig)||st.world!==WORLD){
    const index=riverCrossingIndex();
    // Cell centres stay inside the canvas (0..WORLD), like every point a road search may visit.
    const S=RIVER_BOUND_STEP,N=Math.floor((WORLD-RIVER_BOUND_OFFSET)/S)+1,blocked=new Uint8Array(N*N);
    const barriers=env.filter(f=>f.type==='sea'||f.type==='pond'||f.type==='mountain');
    const wet=p=>barriers.some(f=>environmentContains(f,p,0));
    for(let gy=0;gy<N;gy++){
      if(gy%2===0)yield;
      for(let gx=0;gx<N;gx++){
        const x=gx*S+RIVER_BOUND_OFFSET,y=gy*S+RIVER_BOUND_OFFSET,h=S*.45;
        // Blocked only when the whole cell is water/mountain: narrow land gaps stay open.
        if(wet({x,y})&&wet({x:x-h,y:y-h})&&wet({x:x+h,y:y-h})&&wet({x:x-h,y:y+h})&&wet({x:x+h,y:y+h}))blocked[gx+gy*N]=1;
      }
    }
    st=riverBoundState={sig,world:WORLD,index,N,S,blocked,steps:new Map(),dist:new Map()};
  }
  if(!st.index.count)return 0;
  const {N,S,blocked}=st;
  const cellOf=p=>{
    const cx=Math.max(0,Math.min(N-1,Math.round((p.x-RIVER_BOUND_OFFSET)/S))),cy=Math.max(0,Math.min(N-1,Math.round((p.y-RIVER_BOUND_OFFSET)/S)));
    if(!blocked[cx+cy*N])return cx+cy*N;
    for(let r=1;r<=3;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
      const x=cx+dx,y=cy+dy;if(x>=0&&y>=0&&x<N&&y<N&&!blocked[x+y*N])return x+y*N;
    }
    return -1;
  };
  const from=cellOf(a),to=cellOf(b);
  if(from<0||to<0)return 0;
  let dist=st.dist.get(from);
  if(!dist){
    dist=new Int32Array(N*N).fill(-1);
    const best=new Int32Array(N*N).fill(2147483647),buckets=[[from]];best[from]=0;
    const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]],back=[1,0,3,2,7,6,5,4];
    let expanded=0;
    for(let d=0;d<buckets.length;d++){
      const bucket=buckets[d];if(!bucket)continue;
      for(let k=0;k<bucket.length;k++){
        const c=bucket[k];if(dist[c]>=0||best[c]!==d)continue;
        dist[c]=d;if(++expanded%150===0)yield;
        const cx=c%N,cy=(c-cx)/N;
        for(let i=0;i<8;i++){
          const nx=cx+dirs[i][0],ny=cy+dirs[i][1];if(nx<0||ny<0||nx>=N||ny>=N)continue;
          const n=nx+ny*N;if(blocked[n]||dist[n]>=0)continue;
          const ek=c<n?c*8+i:n*8+back[i],cached=st.steps.get(ek);
          const w=cached!==undefined?cached:riverCrossingStep({x:cx*S+RIVER_BOUND_OFFSET,y:cy*S+RIVER_BOUND_OFFSET},{x:nx*S+RIVER_BOUND_OFFSET,y:ny*S+RIVER_BOUND_OFFSET},st.index).n;
          if(cached===undefined)st.steps.set(ek,w);
          const nd=d+w;if(nd<best[n]){best[n]=nd;(buckets[nd]||(buckets[nd]=[])).push(n)}
        }
      }
    }
    st.dist.set(from,dist);
  }
  return Math.max(0,dist[to]);
}
function addManualMainRoad(a,b){
  if(!a||!b)return false;
  const L=dist(a,b);if(L<TYPES.road.min-.001)return false;
  const id=uid(),road={
    id,type:'road',auto:false,manualMain:true,roadClass:'arterial-manual',
    routeId:'manual-main:'+id,routeSeq:0,
    a:{...a},b:{...b},length:L,width:TYPES.road.width,appeal:1
  };
  const verdict=window.ConquerPlacement?.check(road);
  if(verdict&&!verdict.ok){status('Road blocked: '+verdict.reason);return false}
  const points=perpendicularRiverRoadPath(road.a,road.b);
  let previous=null;
  for(let i=0;i<points.length-1;i++){
    const section=i===0?road:{...road,id:uid()};
    section.a={...points[i]};section.b={...points[i+1]};
    section.routeSeq=i;section.parentRoadId=previous?.id||null;
    section.length=dist(section.a,section.b);
    State.structures.push(section);autoPrimaryRoadBridges(section);
    previous=section;
  }
  invalidateSceneCache('landscape');
  invalidateNavigation(false);
  markDirty(false,['ground'],true);
  selectStructure(road);
  return true;
}
function routeRoads(routeId){return roadList().filter(r=>r.routeId===routeId).sort((a,b)=>(a.routeSeq||0)-(b.routeSeq||0))}
function roadAngle(r){return Math.atan2(r.b.y-r.a.y,r.b.x-r.a.x)}
function angleDiff(a,b){let d=Math.abs(a-b)%(Math.PI*2);return d>Math.PI?Math.PI*2-d:d}
function segmentIntersectionPoint(a,b,c,d){
  const r={x:b.x-a.x,y:b.y-a.y},s={x:d.x-c.x,y:d.y-c.y},den=r.x*s.y-r.y*s.x;
  if(Math.abs(den)<1e-8)return null;
  const q={x:c.x-a.x,y:c.y-a.y},t=(q.x*s.y-q.y*s.x)/den,u=(q.x*r.y-q.y*r.x)/den;
  if(t>1e-5&&t<.99999&&u>1e-5&&u<.99999)return{x:a.x+t*r.x,y:a.y+t*r.y};
  return null;
}
function segmentDistance(a,b,c,d){
  if(segmentIntersectionPoint(a,b,c,d))return 0;
  return Math.min(pointSegmentDistance(a,c,d),pointSegmentDistance(b,c,d),pointSegmentDistance(c,a,b),pointSegmentDistance(d,a,b));
}
function nearestRoadNode(p,excludeIds=[]){
  let best=null,bestD=Infinity;
  for(const r of roadList()){
    if(excludeIds.includes(r.id))continue;
    for(const q of [r.a,r.b]){const d=dist(p,q);if(d<bestD){bestD=d;best=q}}
  }
  return bestD<=ROAD_RULES.snapNodeDistance?{point:{...best},distance:bestD}:null;
}
function constrainRoadCandidate(candidate){
  if(dist(candidate.a,candidate.b)<1.7)return null;
  if(roadEnvironmentConflict(candidate))return null;
  const manual=State.structures.filter(s=>!s.auto&&s.id!==State.village.wellId);
  if(manual.some(s=>autoOverlapsManual(candidate,s)))return null;

  // Snap candidate end to a nearby network vertex.
  const node=nearestRoadNode(candidate.b,[candidate.parentRoadId].filter(Boolean));
  if(node&&dist(candidate.a,node.point)>=1.7)candidate.b=node.point;

  for(const r of roadList()){
    const startShared=dist(candidate.a,r.a)<.24||dist(candidate.a,r.b)<.24;
    const endShared=dist(candidate.b,r.a)<.24||dist(candidate.b,r.b)<.24;
    const sameRoute=candidate.routeId&&candidate.routeId===r.routeId;
    const ca=roadAngle(candidate),ra=roadAngle(r);

    // Crossings become T-junctions by shortening the candidate to the crossing.
    const ip=segmentIntersectionPoint(candidate.a,candidate.b,r.a,r.b);
    if(ip&&!startShared&&!endShared){
      if(dist(candidate.a,ip)<1.7)return null;
      candidate.b=ip;
      return candidate;
    }

    if(startShared&&!sameRoute){
      // Junction angle is measured between the two rays leaving the shared node.
      // Near-180° is a valid through-road; only near-collinear same-direction branches are rejected.
      const existingOut=dist(candidate.a,r.a)<.24?ra:ra+Math.PI;
      const d=angleDiff(ca,existingOut);
      if(d<ROAD_RULES.minJunctionAngle)return null;
    }

    if(!startShared&&!endShared){
      const dAngle=Math.min(angleDiff(ca,ra),angleDiff(ca,ra+Math.PI));
      if(dAngle<ROAD_RULES.minJunctionAngle&&segmentDistance(candidate.a,candidate.b,r.a,r.b)<ROAD_RULES.minParallelSpacing)return null;
    }
  }
  return dist(candidate.a,candidate.b)>=1.7?candidate:null;
}
function spawnArterial(step){
  const well=State.structures.find(s=>s.id===State.village.wellId),plan=ensureRoadPlan();if(!well||!plan.length)return false;
  for(const route of plan){
    if(mainRoadRouteDeleted(route.id))continue;
    if(routeRoads(route.id).length&&!arterialRouteContinuous(route.id))rebuildArterialRoute(route.id,[]);
  }
  const open=plan.filter(p=>!p.connected&&!p.unreachable&&!mainRoadRouteDeleted(p.id));if(!open.length)return false;
  // Alternate progress across the two border routes by choosing the one with fewer accepted segments.
  open.sort((p,q)=>routeRoads(p.id).length-routeRoads(q.id).length);
  const route=open[0],existing=routeRoads(route.id),a=existing.length?{...existing[existing.length-1].b}:{x:well.x,y:well.y};
  const target=route.target,remaining=dist(a,target);if(remaining<.35){route.connected=true;return false}
  const rnd=growthRng(step,401+existing.length),len=Math.min(remaining,ROAD_RULES.arterialSegmentMin+rnd()*(ROAD_RULES.arterialSegmentMax-ROAD_RULES.arterialSegmentMin));
  const desired=Math.atan2(target.y-a.y,target.x-a.x);
  // Global goal = radial/portal direction, with only gentle noise; this keeps the route organic without becoming a grid.
  const curvature=(rnd()-.5)*.26*(remaining>8?1:.45),heading=desired+curvature;
  let b=remaining<=ROAD_RULES.arterialSegmentMax?{x:target.x,y:target.y}:{x:a.x+Math.cos(heading)*len,y:a.y+Math.sin(heading)*len};
  const road=constrainRoadCandidate(beginConstruction({id:uid(),type:'road',auto:true,roadClass:'arterial',routeId:route.id,routeSeq:existing.length,a,b,width:.62,appeal:1,parentRoadId:existing.at(-1)?.id||null}));
  if(!road)return false;
  const points=perpendicularRiverRoadPath(road.a,road.b);
  let parent=road.parentRoadId,last=road;
  for(let i=0;i<points.length-1;i++){
    const segment=i===0?road:{...road,id:uid()};
    segment.a={...points[i]};segment.b={...points[i+1]};
    segment.routeSeq=existing.length+i;
    segment.parentRoadId=parent;
    segment.length=dist(segment.a,segment.b);
    State.structures.push(segment);
    autoPrimaryRoadBridges(segment);
    parent=segment.id;last=segment;
  }
  invalidateSceneCache('landscape');
  if(dist(last.b,target)<.35)route.connected=true;
  return true;
}
function spawnLocalRoad(step){
  return reconcileSettlementAccessRoads(1)>0;
}
function spawnRoad(step){
  // A route the founding planner proved unreachable (borderReachabilityWork) is not grown by
  // straight segments either: they would stop at the same slope.
  const plan=ensureRoadPlan(),incomplete=plan.some(p=>!p.connected&&!p.unreachable&&!mainRoadRouteDeleted(p.id));
  if(incomplete)return spawnArterial(step);
  return spawnLocalRoad(step);
}
// A village whose well cannot be joined to any border (an isolated plateau, a closed basin)
// still needs main streets: houses are only laid along completed main roads (spawnHouse).
// Like the four arterials of a connected village, two straight streets cross at the well: the
// clearest of four axes and, room permitting, the one at right angles to it (else the next
// clearest). Each runs up to VILLAGE_MAIN_STREET_REACH on each side and stops where a slope, a
// wood or a building begins. Deleting them is remembered like any main route (deletedMainRoutes).
const VILLAGE_MAIN_ROUTE='village-main',VILLAGE_MAIN_STREET_REACH=12;
function ensureVillageMainStreet(){
  const well=State.structures.find(s=>s.id===State.village.wellId);
  if(!State.village.founded||!well||underConstruction(well)||mainRoadRouteDeleted(VILLAGE_MAIN_ROUTE)||primaryRoadList().length)return 0;
  const width=.62,ignore=[well.id],base=Number.isFinite(State.village.baseRoadAngle)?State.village.baseRoadAngle:0;
  const reach=h=>{
    const ux=Math.cos(h),uy=Math.sin(h);let d=0;
    while(d<VILLAGE_MAIN_STREET_REACH){
      const n=Math.min(VILLAGE_MAIN_STREET_REACH,d+.09);
      if(!roadRepairPointClear({x:well.x+ux*n,y:well.y+uy*n},width,ignore,null,true))break;
      d=n;
    }
    return d>=1?d:0;  // a stub shorter than 1U is left out
  };
  // Room for at least two 1.7U segments per street.
  const axes=[0,1,2,3].map(i=>{const h=base+i*Math.PI/4,f=reach(h),b=reach(h+Math.PI);return{i,h,f,b,len:f+b}}).filter(a=>a.len>=3.4);
  if(!axes.length)return 0;
  const first=axes.slice().sort((a,b)=>b.len-a.len||a.i-b.i)[0];
  const second=axes.find(a=>a.i===(first.i+2)%4)||axes.filter(a=>a!==first).sort((a,b)=>b.len-a.len||a.i-b.i)[0];
  let added=0;
  for(const axis of [first,second].filter(Boolean)){
    const at=d=>({x:well.x+Math.cos(axis.h)*d,y:well.y+Math.sin(axis.h)*d});
    const line=[...(axis.b?[at(-axis.b)]:[]),{x:well.x,y:well.y},...(axis.f?[at(axis.f)]:[])];
    const pts=subdivideRoadPolyline(line,ROAD_RULES.arterialSegmentMax);
    let parent=null;
    for(let i=0;i<pts.length-1;i++){
      if(dist(pts[i],pts[i+1])<.16)continue;
      const road={id:uid(),type:'road',auto:true,roadClass:'arterial-village',routeId:VILLAGE_MAIN_ROUTE,routeSeq:added,
        a:{...pts[i]},b:{...pts[i+1]},width,appeal:1,parentRoadId:parent,reactive:true};
      State.structures.push(road);autoPrimaryRoadBridges(road);parent=road.id;added++;
    }
  }
  if(!added)return 0;
  refreshStaleHouseRoadRefs();invalidateNavigation();
  window.__conquerAnalytics?.event('VILLAGE_MAIN_STREET',{segments:added,streets:second?2:1,length:+(first.len+(second?.len||0)).toFixed(2),
    unreachable:(State.village.roadPlan||[]).filter(r=>r.unreachable).map(r=>r.edge)},'info');
  return added;
}
function spawnHouse(step){
  const well=State.structures.find(s=>s.id===State.village.wellId),roads=primaryRoadList(true);
  if(!well||!roads.length)return false;
  const rnd=growthRng(step,211),radius=currentGrowthRadius(),manual=State.structures.filter(s=>!s.auto),placed=autoList().filter(s=>s.type!=='road');
  // Fully generated main roads extend to the 200U world border. Sampling
  // every segment uniformly can exhaust all candidates outside the growth zone.
  // Every completed well is an expansion centre; distances are to the nearest one.
  const centres=villageGrowthCentres(),centreDist=p=>Math.min(...centres.map(c=>dist(p,c)));
  const nearby=roads.filter(r=>centres.some(c=>pointSegmentDistance(c,r.a,r.b)<=radius+3.5));
  if(!nearby.length){
    window.__conquerAnalytics?.event('HOUSE_SPAWN_FAILURE',{step,reason:'no_nearby_main_road',roads:roads.length,radius},'warn');
    return false;
  }
  const lotContext=urbanHouseSpawnContext(),candidates=[];
  let outOfZone=0,blocked=0,invalidLot=0;
  for(let i=0;i<150;i++){
    const road=nearby[Math.floor(rnd()*nearby.length)],t=.10+rnd()*.80;
    const q={x:road.a.x+(road.b.x-road.a.x)*t,y:road.a.y+(road.b.y-road.a.y)*t};
    const ang=roadAngle(road),side=rnd()<.5?-1:1,offset=1.75+rnd()*1.55;
    const p={x:q.x-Math.sin(ang)*offset*side,y:q.y+Math.cos(ang)*offset*side};
    const d=centreDist(p);
    if(d>radius||d<1.7||!inBuild(p)||!window.ConquerCombat?.areaState(p).yellow){outOfZone++;continue}
    const core=Math.exp(-Math.pow(d-Math.min(6.5,radius*.62),2)/(2*3.0*3.0));
    const score=core*1.2+(1-offset/3)*.65+rnd()*.20;
    candidates.push({p,ang,score,roadId:road.id,doorSide:-side});
  }
  candidates.sort((a,b)=>b.score-a.score);
  for(const c of candidates.slice(0,48)){
    const houseAngle=snapStructureAngle(c.ang),h=beginConstruction({id:uid(),type:'house',auto:true,masonryMaterial:State.village.privateMasonryMaterial==='brick'?'brick':'stone',x:snapGrid(c.p.x),y:snapGrid(c.p.y),w:rnd()>.78?2:1.5,h:1,angle:houseAngle,rotationStep:structureRotationStep(houseAngle),appeal:c.score,roadId:c.roadId,doorSide:c.doorSide});
    if(autoBlocked(h,placed,manual,.38)||roadList().some(r=>manualRoadConflict(r,h))){blocked++;continue}
    if(!urbanHouseFitsLots(h,lotContext)){invalidLot++;continue}
    // Housing may reclaim an existing field (and its local access spur).
    urbanReclaimFieldsForHouse(h);
    State.structures.push(h);invalidateUrbanGeometry();ensureSettlementRoadAccess(h);
    // D-MIGR-261221: the house is raised for a family that sets out now from the border.
    window.ConquerMigration?.onHouseSpawned?.(h);
    window.__conquerAnalytics?.event('HOUSE_SPAWN_RESULT',{
      step,nearbyRoads:nearby.length,totalRoads:roads.length,candidates:candidates.length,
      outOfZone,blocked,invalidLot,houseId:h.id
    });
    return true;
  }
  window.__conquerAnalytics?.event('HOUSE_SPAWN_FAILURE',{
    step,reason:candidates.length?'parcel_or_occupancy':'no_zoned_candidates',
    nearbyRoads:nearby.length,totalRoads:roads.length,candidates:candidates.length,
    outOfZone,blocked,invalidLot,radius
  },'warn');
  return false;
}
function spawnField(step,workerHouse=null){
  const well=State.structures.find(s=>s.id===State.village.wellId),roads=primaryRoadList(true);
  const houses=State.structures.filter(s=>s.type==='house'&&!underConstruction(s));
  const reason=!well?'no_well':!roads.length?'no_main_roads':
    !workerHouse&&autoList('house').length<5?'under_five_houses':null;
  const source=workerHouse?'idle_L1':'village_growth';
  const fail=(reason,detail={})=>{
    window.__conquerAnalytics?.event('FIELD_SPAWN_FAILURE',{step,source,reason,...detail},'warn');
    return false;
  };
  if(reason)return fail(reason,{houses:houses.length,roads:roads.length});
  const rnd=growthRng(step,307+(workerHouse?peasantHash(workerHouse.id)%100000:0));
  const radius=currentGrowthRadius()+4,validationContext={occupants:null};
  const centres=villageGrowthCentres().length?villageGrowthCentres():[well],centreDist=p=>Math.min(...centres.map(c=>dist(p,c)));
  const inner=Math.max(7,currentGrowthRadius()+1),outer=Math.min(42,Math.max(inner+9,radius+15)),candidates=[];
  const addCandidate=(p,score)=>{
    if(!inBuild(p)||window.ConquerCombat?.areaState(p).yellow||terrainPlateauElevation(p)!==0)return;
    const road=nearestRoadInfo(p,roads);
    if(!road||(workerHouse&&road.d>4.5))return;
    candidates.push({p,road,score:score+.18*Math.exp(-road.d/4)+rnd()*.20});
  };
  // Explore H0 in the white rural belt outside the yellow/green housing zone.
  for(let i=0;i<110;i++){
    const d=inner+rnd()*(outer-inner),th=rnd()*Math.PI*2,c=centres[i%centres.length];
    const p={x:c.x+Math.cos(th)*d,y:c.y+Math.sin(th)*d};
    const ring=Math.exp(-Math.pow(d-(inner+outer)*.5,2)/(2*4.2*4.2));
    addCandidate(p,ring);
  }
  // Main roads extend far beyond the village, so prioritise local segments.
  const localRoads=roads.filter(r=>centres.some(c=>pointSegmentDistance(c,r.a,r.b)<=radius+6));
  const sampleRoads=localRoads.length?localRoads:roads;
  for(let i=0;i<100;i++){
    const road=sampleRoads[Math.floor(rnd()*sampleRoads.length)];
    const t=.12+rnd()*.76,a=roadAngle(road),side=rnd()<.5?-1:1;
    const offset=3+rnd()*4.5;
    const p={
      x:road.a.x+(road.b.x-road.a.x)*t-Math.sin(a)*offset*side,
      y:road.a.y+(road.b.y-road.a.y)*t+Math.cos(a)*offset*side
    };
    if(centreDist(p)>Math.max(22,radius+19))continue;
    addCandidate(p,.8);
  }
  for(let i=0;i<70;i++){
    const h=houses[Math.floor(rnd()*houses.length)];
    if(!h)break;
    const a=rnd()*Math.PI*2,d=3+rnd()*4;
    addCandidate({x:h.x+Math.cos(a)*d,y:h.y+Math.sin(a)*d},.75);
  }
  // Idle L1 servants first look for a nearby piece of land they can walk to.
  if(workerHouse)for(let i=0;i<110;i++){
    const a=rnd()*Math.PI*2,d=2.8+rnd()*6.5;
    const p={x:workerHouse.x+Math.cos(a)*d,y:workerHouse.y+Math.sin(a)*d};
    if(centreDist(p)>Math.max(22,radius+19))continue;
    addCandidate(p,1.12);
  }
  candidates.sort((a,b)=>b.score-a.score);
  let invalidQuad=0,blocked=0;
  for(const c of candidates.slice(0,workerHouse?60:36)){
    const f=beginConstruction({id:uid(),type:'field',auto:true,x:snapGrid(c.p.x),y:snapGrid(c.p.y),w:4.1+rnd()*1.4,h:3.6+rnd()*1.4,angle:c.road.angle+(rnd()-.5)*.18,appeal:c.score});
    // All rural fields may be larger; worker slots still scale as area/4.
    const workerLimit=workerHouse?rectWorldPoints(f.x,f.y,5.5,5.5,f.angle):null;
    f.points=fieldVoronoiQuad(f,rnd,workerLimit);
    if(!f.points){invalidQuad++;continue}
    f.fieldVersion=1;
    f.w=2*Math.max(...f.points.map(p=>Math.abs(p.x-f.x)));
    f.h=2*Math.max(...f.points.map(p=>Math.abs(p.y-f.y)));
    if(!fieldAllowed(f,validationContext)){blocked++;continue}
    if(workerHouse){
      // Opening farmland IS the ploughing job, not a separate building project.
      // The free L1 worker may start aratura on the very next simulation tick.
      delete f.construction;
      f.openedByL1=workerHouse.id;
    }
    State.structures.push(f);
    // L1-cleared fields are immediately active: their access track must be too.
    ensureSettlementRoadAccess(f,!!workerHouse);
    invalidateUrbanGeometry();
    window.__conquerAnalytics?.event('FIELD_SPAWN_RESULT',{
      step,source,fieldId:f.id,workerHouseId:workerHouse?.id||null,
      candidates:candidates.length,invalidQuad,blocked,area:+Math.abs(urbanArea(f.points)).toFixed(2)
    });
    return true;
  }
  return fail(candidates.length?'no_valid_parcel':'no_zoned_candidates',{
    candidates:candidates.length,invalidQuad,blocked,nearbyRoads:sampleRoads.length,houses:houses.length
  });
}
function processVillageGrowth(){
  if(!State.village.founded)return 0;
  // Housing must not wait for all four border arterials: a distant path can
  // take many frames (or be unreachable) while finished streets are usable.
  const planningBorderRoads=foundingRoadJob?.village===State.village;
  const well=State.structures.find(s=>s.id===State.village.wellId);if(!well||underConstruction(well))return 0;
  const analyticsT0=performance.now();
  ensureRoadPlan();
  // The relief changed since the border routes were proven unreachable: plan them again.
  if(!planningBorderRoads&&borderReachRelief?.village===State.village&&borderReachRelief.revision!==reliefBandRevision&&
    State.village.roadPlan.some(r=>r.unreachable)){
    connectBorderMainRoadsInFrames(()=>{markDirty(true,['ground','base']);renderUI();draw()});
    return 0;
  }
  // Preserve queued housing growth until the road builder has at least one
  // completed main street; avoid competing road repairs while it runs.
  if(planningBorderRoads&&!primaryRoadList(true).length)return 0;
  if(State.village.nextGrowthDay==null)State.village.nextGrowthDay=State.clock.day+.75;
  let guard=0,changed=0,processed=0;
  while(State.clock.day>=State.village.nextGrowthDay&&guard++<8){
    processed++;
    // Planner done and still no main road at all (an isolated plateau, every route blocked):
    // the village gets its own main street, or no house could ever be placed.
    if(!planningBorderRoads&&!primaryRoadList().length&&ensureVillageMainStreet()){changed++;markDirty(true,['ground','base'])}
    const step=State.village.growthStep||0,houses=autoList('house').length,roads=roadList().length,fields=autoList('field').length;
    let kind;
    if(planningBorderRoads)kind='house'; // The road builder owns main arteries.
    else if(roads===0)kind='road';
    else if(houses<2)kind='house';
    else{
      const rnd=growthRng(step,509)();
      if(houses>=5&&fields<Math.ceil(houses*.50))kind='field';
      else if(rnd<.38)kind='road';
      else kind='house';
    }
    // D-MIGR-261221: an L1 house grows only for a family that comes (food and L1 happiness)
    // or for a homeless one; otherwise the pulse goes to roads and fields.
    const houseAllowed=window.ConquerMigration?.l1Growth?.().allow!==false;
    if(kind==='house'&&!houseAllowed)kind=roads===0||planningBorderRoads?null:'road';
    const attempt=spawnKind=>{
      if(!spawnKind||spawnKind==='house'&&!houseAllowed)return false;
      const t0=performance.now();
      const ok=spawnKind==='road'?spawnRoad(step):spawnKind==='field'?spawnField(step):spawnHouse(step);
      window.__conquerAnalytics?.measure('SPAWN_'+spawnKind.toUpperCase(),performance.now()-t0,{
        step,ok,houses,roads,fields,structures:State.structures.length
      });
      if(spawnKind==='house')State.village.houseMisses=ok?0:(State.village.houseMisses||0)+1;
      return ok;
    };
    let ok=attempt(kind);
    if(!ok&&kind!=='house')ok=attempt('house');
    // While four arterial routes are being built in the background, do not
    // launch competing route repairs from the growth pulse.
    if(!ok&&kind!=='road'&&!planningBorderRoads)ok=attempt('road');
    // LOT-MERGE: no room for a new house several pulses running. Two neighbours join their lots.
    const Merge=window.ConquerLotMerge;
    if(!planningBorderRoads&&Merge&&(State.village.houseMisses||0)>=Merge.RULES.misses&&Merge.grow()){
      State.village.houseMisses=0;changed++;
    }
    State.village.growthStep=step+1;
    State.village.nextGrowthDay+=GROWTH_INTERVAL_DAYS;
    if(ok){
      changed++;
      // New growth starts under construction and is rendered dynamically.
      // Do not rebuild static scene / route caches or synchronously persist here.
      markDirty(false,false,false);
    }
  }
  if(processed)window.__conquerAnalytics?.measure('GROWTH',performance.now()-analyticsT0,{
    processed,changed,structures:State.structures.length
  });
  return changed;
}
function resetLegacyVillageGrowth(){
  if(!State.village.founded||State.village.growthVersion===3)return;
  State.structures=State.structures.filter(s=>!s.auto);
  State.village.growthVersion=3;State.village.accessRoadVersion=0;State.village.growthStep=0;State.village.nextGrowthDay=State.clock.day+.75;State.village.roadPlan=null;State.village.roadPlanVersion=0;State.village.baseRoadAngle=null;
}
function openVillageModal(well){
  State.pendingWellId=well.id;const modal=document.getElementById('foundVillageModal'),input=document.getElementById('villageNameInput');
  modal.classList.add('open');input.value=State.village.name||'';setTimeout(()=>input.focus(),0);
  planFoundingRoadsAhead(well);
}
function closeVillageModal(){document.getElementById('foundVillageModal').classList.remove('open');State.pendingWellId=null}

