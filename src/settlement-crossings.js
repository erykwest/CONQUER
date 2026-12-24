'use strict';
// Standalone terrain crossings: local moat slowdown, bridges and Gate drawbridges.
// Game rules deliberately do not depend on the appearance of the 2.5D renderer.
(function(){
  const WIDTHS={moat:1.5,bridge:1.2};
  const MAX_LENGTH=16;
  const MIN_LENGTH=1;
  const TYPES=['dry','water','wood','stone'];
  const DRAWBRIDGE_COST={gold:18,wood:28,metal:5};
  const clamp01=v=>Math.max(0,Math.min(1,Number(v)||0));
  const xy=s=>s?.a&&s?.b&&Number.isFinite(s.a.x)&&Number.isFinite(s.a.y)&&Number.isFinite(s.b.x)&&Number.isFinite(s.b.y);
  const length=s=>Math.hypot(s.b.x-s.a.x,s.b.y-s.a.y);
  // Point magnets are screen-distance based: reliably pick an endpoint at any
  // zoom and on raised terraces. Both ends of existing moats can be extended.
  const MOAT_MAGNET_PX=17;
  function snapMoatEndpoint(world,screen=null){
    if(!world||!Number.isFinite(world.x)||!Number.isFinite(world.y))return null;
    let nearest=null,best=Infinity;
    for(const s of State.structures){
      if(s.type!=='moat'||!xy(s))continue;
      for(const end of ['a','b']){
        const anchor=s[end];
        const distance=screen
          ?Math.hypot(w2s(anchor,Number(s.groundZ)||0).x-screen.x,
            w2s(anchor,Number(s.groundZ)||0).y-screen.y)
          :Math.hypot(world.x-anchor.x,world.y-anchor.y);
        if(distance>(screen?MOAT_MAGNET_PX:.55)||distance>=best)continue;
        nearest={point:{x:anchor.x,y:anchor.y},structureId:s.id,end,
          variant:s.variant,width:s.width,groundZ:Number(s.groundZ)||0,distance};
        best=distance;
      }
    }
    return nearest;
  }
  function drawMoatMagnets(){
    if(State.tool?.kind!=='crossing'||!['dry','water'].includes(State.tool.crossing))return;
    const highlighted=State.tool.moatHover;
    ctx.save();
    const shown=new Set();
    for(const s of State.structures){
      if(s.type!=='moat'||!xy(s))continue;
      for(const end of ['a','b']){
        const anchor=s[end],key=anchor.x.toFixed(3)+','+anchor.y.toFixed(3)+','+(Number(s.groundZ)||0);
        if(shown.has(key))continue;
        shown.add(key);
        const v=w2s(anchor,Number(s.groundZ)||0),
          active=highlighted&&Math.hypot(anchor.x-highlighted.point.x,anchor.y-highlighted.point.y)<.015,
          origin=State.draft?.a&&Math.hypot(anchor.x-State.draft.a.x,anchor.y-State.draft.a.y)<.015;
        ctx.beginPath();ctx.arc(v.x,v.y,active?7:origin?6:4,0,Math.PI*2);
        ctx.fillStyle=active?'#8dffbd':origin?'#ffe2a2':'#f3ce84';ctx.fill();
        ctx.lineWidth=active?2.5:1.5;ctx.strokeStyle='#314938';ctx.stroke();
      }
    }
    if(State.draft?.a){
      const z=Number(State.draft.aGroundZ)||terrainElevation(State.draft.a),
        p=w2s(State.draft.a,z);
      ctx.beginPath();ctx.arc(p.x,p.y,5.5,0,Math.PI*2);
      ctx.fillStyle='#ffdc8c';ctx.fill();ctx.lineWidth=1.8;ctx.strokeStyle='#533921';ctx.stroke();
    }
    ctx.restore();
  }
  function frame(s){
    const L=length(s)||1,ux=(s.b.x-s.a.x)/L,uy=(s.b.y-s.a.y)/L;
    return{L,ux,uy,nx:-uy,ny:ux,width:Number(s.width)||WIDTHS[s.type]||1};
  }
  function location(s,p){
    if(!xy(s))return null;
    const f=frame(s),dx=p.x-s.a.x,dy=p.y-s.a.y;
    return{along:dx*f.ux+dy*f.uy,across:dx*f.nx+dy*f.ny,f};
  }
  function onStrip(s,p,pad=0){
    const l=location(s,p);
    return l&&l.along>=-pad&&l.along<=l.f.L+pad&&Math.abs(l.across)<=l.f.width/2+pad?l:null;
  }
  function point(s,along,across){
    const f=frame(s);
    return{x:s.a.x+f.ux*along+f.nx*across,y:s.a.y+f.uy*along+f.ny*across};
  }
  function corners(s,near=-.5,far=.5,from=0,to=null){
    const f=frame(s),end=to==null?f.L:to;
    return[point(s,from,near*f.width),point(s,end,near*f.width),
      point(s,end,far*f.width),point(s,from,far*f.width)];
  }
  function samples(s){
    const f=frame(s),out=[];
    for(let i=0;i<=Math.max(2,Math.ceil(f.L/.3));i++){
      const t=i/Math.max(2,Math.ceil(f.L/.3));
      for(const offset of [-.5,0,.5])out.push(point(s,f.L*t,offset*f.width));
    }
    return out;
  }
  function validate(s){
    if(!s||!['moat','bridge'].includes(s.type)||!xy(s))return'Invalid crossing geometry';
    if(!TYPES.includes(s.variant))return'Invalid crossing material';
    if(s.type==='moat'&&!['dry','water'].includes(s.variant))return'Invalid moat variant';
    if(s.type==='bridge'&&!['wood','stone'].includes(s.variant))return'Invalid bridge material';
    const f=frame(s);
    if(f.L<MIN_LENGTH-.001||f.L>MAX_LENGTH+.001)return'Length must be 1–16U';
    if(f.width<.6||f.width>4)return'Width must be between 0.6 and 4U';
    if(!inBuild(s.a)||!inBuild(s.b))return'Both endpoints must be inside the build area';
    if(s.type==='bridge'){
      // Crossing the gap may be over air or a cliff. Only BANKS must be flat,
      // accessible and at exactly the same elevation. No sloped bridges.
      if(terrainSlopeKind(s.a)||terrainSlopeKind(s.b))return'Bridge banks must be flat';
      const za=terrainPlateauElevation(s.a),zb=terrainPlateauElevation(s.b);
      if(za==null||zb==null||Math.abs(za-zb)>.01)return'Bridge endpoints must have the SAME elevation';
      s.groundZ=za;
    }else{
      // A moat follows a flat contour; an excavated trench is not a ramp.
      const levels=samples(s).map(p=>terrainSlopeKind(p)?null:terrainPlateauElevation(p));
      if(levels.some(z=>z==null)||levels.some(z=>Math.abs(z-levels[0])>.01))
        return'Moat must follow one flat terrace';
      if(s.variant==='water'&&levels.some(z=>Math.abs(z)>.01))
        return'Water-filled moats require ground level 0';
      s.groundZ=levels[0];
    }
    return null;
  }
  function normalise(s){
    if(!s||!['moat','bridge'].includes(s.type))return s;
    s.width=Math.max(.6,Math.min(4,Number(s.width)||WIDTHS[s.type]));
    s.variant=s.type==='moat'?(s.variant==='water'?'water':'dry'):(s.variant==='stone'?'stone':'wood');
    s.length=length(s);
    s.fills=Array.isArray(s.fills)?s.fills.filter(f=>Number.isFinite(f.at)&&Number.isFinite(f.span))
      .map(f=>({at:Math.max(0,Math.min(s.length,f.at)),span:Math.max(.5,Math.min(4,f.span)),
        progress:clamp01(f.progress)})).slice(-64):[];
    return s;
  }
  function add(s){
    normalise(s);
    const err=validate(s);
    if(err){status(err);return false}
    const cost=constructionCost(s);
    s.id=s.id||uid();s.buildCost=cost;beginConstruction(s);
    State.structures.push(s);
    selectStructure(s);markDirty(true,['ground','base','castleBody']);
    status((s.type==='moat'?'Moat':'Bridge')+' placed · '+s.length.toFixed(1)+'U · level '+s.groundZ);
    draw();return true;
  }
  // Moat dug along a selected wall, palisade or built section: a strip of the small moat width
  // whose inner bank touches the exterior face (wallExteriorSide), a->b as the wall's own a->b.
  // s.wallId names the wall. Its ends join the moat of a neighbouring wall (same end point or
  // same tower; never across a gate, so the passage stays open) at the mitre of the two banks.
  const WALL_MOAT_TYPES=['wall','palisade','built'];
  function wallMoatOf(w){return w?State.structures.find(o=>o.type==='moat'&&o.wallId===w.id)||null:null}
  function wallMoatBlocker(w){
    if(!w||!WALL_MOAT_TYPES.includes(w.type)||!xy(w))return'Select a wall, palisade or built section';
    if(w.leanTo)return'A lean-to stands inside the walls: dig the moat along its curtain wall';
    if(underConstruction(w))return'The wall is still under construction';
    return null;
  }
  function wallMoatLine(w,width){
    const L=length(w)||1,ux=(w.b.x-w.a.x)/L,uy=(w.b.y-w.a.y)/L,side=wallExteriorSide(w);
    const wallWidth=Number(w.width)||(w.type==='built'?TYPES.built.width:.5);
    const off=wallWidth/2+width/2,ox=-uy*side*off,oy=ux*side*off;
    return{a:{x:w.a.x+ox,y:w.a.y+oy},b:{x:w.b.x+ox,y:w.b.y+oy},ux,uy};
  }
  // The neighbouring wall meeting w at its end `end`, with that wall's own end there.
  function wallNeighbours(w,end){
    const p=w[end],snap=w[end+'Snap'],snapped=snap&&State.structures.find(o=>o.id===snap);
    if(snapped?.type==='gate')return[];
    const out=[];
    for(const o of State.structures){
      if(o===w||!WALL_MOAT_TYPES.includes(o.type)||o.leanTo||!xy(o))continue;
      for(const e of ['a','b']){
        if(o[e+'Snap']===snapped?.id&&snapped?.type==='tower'||Math.hypot(o[e].x-p.x,o[e].y-p.y)<.05)out.push({wall:o,end:e});
      }
    }
    return out;
  }
  // Where two bank lines meet (point p0 + t·d0, p1 + t·d1); null when nearly parallel.
  function lineMeet(p0,d0,p1,d1){
    const den=d0.x*d1.y-d0.y*d1.x;if(Math.abs(den)<1e-4)return null;
    const t=((p1.x-p0.x)*d1.y-(p1.y-p0.y)*d1.x)/den;
    return{x:p0.x+d0.x*t,y:p0.y+d0.y*t};
  }
  function planWallMoat(w,variant='dry'){
    const blocker=wallMoatBlocker(w);if(blocker)return{ok:false,reason:blocker};
    if(wallMoatOf(w))return{ok:false,reason:'This wall already has a moat'};
    const width=WIDTHS.moat,line=wallMoatLine(w,width);
    const moat={id:uid(),type:'moat',variant:variant==='water'?'water':'dry',width,wallId:w.id,
      masonryMaterial:State.buildMasonryMaterial,a:{...line.a},b:{...line.b},aSnap:null,bSnap:null};
    const joins=[];
    for(const end of ['a','b']){
      for(const n of wallNeighbours(w,end)){
        const other=wallMoatOf(n.wall);if(!other||other.variant!==moat.variant)continue;
        const o=wallMoatLine(n.wall,Number(other.width)||width);
        const meet=lineMeet(line.a,{x:line.ux,y:line.uy},o.a,{x:o.ux,y:o.uy})
          ||{x:(moat[end].x+other[n.end].x)/2,y:(moat[end].y+other[n.end].y)/2};
        // A very acute corner would throw the mitre far out: leave those ends apart.
        if(Math.hypot(meet.x-w[end].x,meet.y-w[end].y)>width*3)continue;
        moat[end]={...meet};moat[end+'Snap']=other.id;
        joins.push({moat:other,end:n.end,own:end,point:meet});
        break;
      }
    }
    // A neighbour is moved to the mitre only if it stays valid; otherwise this end stays free.
    const kept=[];
    for(const j of joins){
      const trial=normalise({...j.moat,[j.end]:{...j.point},fills:[]});
      if(!validate(trial)){kept.push(j);continue}
      moat[j.own]={...line[j.own]};moat[j.own+'Snap']=null;
    }
    normalise(moat);
    const err=validate(moat);
    if(err)return{ok:false,reason:err};
    return{ok:true,moat,joins:kept};
  }
  function digAlongWall(w,variant='dry'){
    const existing=wallMoatOf(w);
    if(existing&&variant==='water'&&existing.variant==='dry')return floodMoat(existing);
    const plan=planWallMoat(w,variant);
    if(!plan.ok){status('Moat: '+plan.reason);return false}
    for(const j of plan.joins){
      j.moat[j.end]={...j.point};j.moat[j.end+'Snap']=plan.moat.id;normalise(j.moat);validate(j.moat);
    }
    if(!add(plan.moat))return false;
    selectStructure(w);   // stay on the wall the moat was dug from
    status('Moat dug along the exterior face · '+plan.moat.length.toFixed(1)+'U'+(plan.joins.length?' · joined to '+plan.joins.length+' neighbouring moat'+(plan.joins.length>1?'s':''):''));
    return true;
  }
  const HEAVY_WIDTHS={ram:1.4,siegeTower:2.4,mantlet:1};
  // Deck an engine needs under it where that is less than the crossing it wants filled: the ram's
  // shed is .74U wide, so it runs over a bridge or a lowered drawbridge (1.2U; .8U at a small gate).
  const HEAVY_DECKS={ram:.75};
  function heavyWidth(kind){return typeof kind==='string'?(HEAVY_WIDTHS[kind]||1.4):kind?1.4:0}
  function filled(s,l,width=0){
    return s.fills?.some(f=>f.progress>=1&&f.span+1e-5>=width
      &&Math.abs(l.along-f.at)<=Math.max(0,(f.span-width)/2))||false;
  }
  function onOpenBridge(p,forHeavy=false){
    const requirement=HEAVY_DECKS[forHeavy]||heavyWidth(forHeavy);
    // Ramps carry everyone across a cliff; stairways only walkers (settlement-slopeways.js).
    const slopeway=window.ConquerSlopeways?.at(p,!!forHeavy);
    if(slopeway&&(Number(slopeway.width)||0)+1e-5>=requirement)return slopeway;
    for(const s of State.structures){
      if(s.type==='bridge'&&!underConstruction(s)&&s.width+1e-5>=requirement
        &&onStrip(s,p,requirement?-.03:0))return s;
      if(s.type==='gate'&&drawbridgePassage(s,p)
        &&deck(s).width+1e-5>=requirement)return s;
    }
    return null;
  }
  function moatAt(p){
    for(const s of State.structures){
      if(s.type!=='moat'||underConstruction(s))continue;
      const l=onStrip(s,p);
      if(l)return{moat:s,location:l,filled:filled(s,l)};
    }
    return null;
  }
  // Rubble slows infantry and stops heavy engines (settlement-siege rubbleFactor).
  function movementMultiplier(p,heavy=false){
    const rubble=window.ConquerSiege?.rubbleFactor?.(p,heavy)??1;
    return rubble<=0?0:rubble*crossingMultiplier(p,heavy);
  }
  function crossingMultiplier(p,heavy=false){
    const climb=window.ConquerSlopeways?.speed(p,heavy);
    if(climb!=null)return climb;          // climbing a ramp or a flight of steps is slower
    if(onOpenBridge(p,heavy))return 1;
    const found=moatAt(p);
    if(!found||filled(found.moat,found.location,heavyWidth(heavy)))return 1;
    if(heavy)return 0;
    return found.moat.variant==='water'?.25:.5;
  }
  function routeMultiplier(path){
    if(!path||path.length<2)return 1;
    let normal=0,weighted=0;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],L=Math.hypot(b.x-a.x,b.y-a.y);
      const steps=Math.max(1,Math.ceil(L/.2));
      for(let j=0;j<steps;j++){
        const t=(j+.5)/steps,p={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
        const m=Math.max(.1,movementMultiplier(p));
        normal+=L/steps;weighted+=L/steps/m;
      }
    }
    return normal>0?weighted/normal:1;
  }
  function onBridge(p){return !!onOpenBridge(p)}
  function segmentCanCrossCliff(a,b){
    const steps=Math.max(2,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/.12));
    for(let i=0;i<=steps;i++){
      const t=i/steps,p={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
      if(terrainSlopeKind(p)==='steep'&&!onOpenBridge(p))return false;
    }
    return true;
  }
  function progressFilling(id,position,span,effortDays=0){
    const s=State.structures.find(x=>x.id===id&&x.type==='moat'&&!underConstruction(x));
    if(!s)return{ok:false,reason:'No completed moat'};
    const l=location(s,position);
    if(!l||l.along<0||l.along>l.f.L||Math.abs(l.across)>l.f.width/2+.35)
      return{ok:false,reason:'Equipment not in contact with moat'};
    const width=Math.max(.5,Math.min(4,Number(span)||1.2));
    let patch=s.fills.find(f=>Math.abs(f.at-l.along)<Math.max(.25,width*.4));
    if(!patch){patch={at:l.along,span:width,progress:0};s.fills.push(patch)}
    patch.span=Math.max(patch.span,width);
    // Deliberately modest rate: operators fill the ditch, not the vehicle itself.
    const effort=Math.max(0,Number(effortDays)||0);
    const before=patch.progress;
    patch.progress=clamp01(patch.progress+effort/(s.variant==='water'?4:2.5)/s.width*1.5);
    markDirty(before<1&&patch.progress>=1,['ground','base']);
    return{ok:true,progress:patch.progress,complete:patch.progress>=1,moatId:s.id};
  }
  // The straight way of a siege engine from outside to its place: the first moat it cannot cross,
  // neither filled to its width there nor bridged. at: where the way meets the moat's axis (the
  // place to fill), bank: where it meets the outer edge. null: the way is clear.
  function heavyObstacle(from,to,kind){
    const width=heavyWidth(kind),L=Math.hypot(to.x-from.x,to.y-from.y)||1,dx=(to.x-from.x)/L,dy=(to.y-from.y)/L;
    const moats=State.structures.filter(s=>s.type==='moat'&&!underConstruction(s)&&xy(s));if(!moats.length)return null;
    for(let i=0,n=Math.ceil(L/.1);i<=n;i++){
      const d=L*i/n,p={x:from.x+dx*d,y:from.y+dy*d};
      for(const s of moats){
        const l=onStrip(s,p);if(!l)continue;
        const cross=dx*l.f.nx+dy*l.f.ny,k=Math.abs(cross)<.2?0:-l.across/cross,at={x:p.x+dx*k,y:p.y+dy*k};
        if(filled(s,location(s,at),width)||onOpenBridge(at,kind))continue;
        const along=location(s,at).along,patch=(s.fills||[]).find(f=>Math.abs(f.at-along)<Math.max(.25,width*.4));
        return{moatId:s.id,at,bank:p,width,progress:patch&&patch.span+1e-5>=width?patch.progress:0};
      }
    }
    return null;
  }
  function heavyApproach(unit,days){
    if(!unit||!HEAVY_WIDTHS[unit.kind])return null;
    if(onOpenBridge(unit,unit.kind))return null;
    for(const s of State.structures){
      const l=s.type==='moat'&&!underConstruction(s)?onStrip(s,unit,.35):null;
      if(l&&!filled(s,l,HEAVY_WIDTHS[unit.kind]))
        return progressFilling(s.id,unit,HEAVY_WIDTHS[unit.kind],days);
    }
    return null;
  }
  function drawbridge(gate){
    return gate?.type==='gate'&&gate.drawbridge?.installed?gate.drawbridge:null;
  }
  function stateOfGate(gate){
    const d=drawbridge(gate);
    return !d?'none':d.progress>=.99?'raised':d.progress<=.01?'lowered':'moving';
  }
  // withSites: also moats still being dug (a road planned across them, ROAD-MOAT-DRAWBRIDGE).
  function deck(gate,withSites=false){
    const d=rectDims(gate),a=Number(gate.angle)||0;
    const outward={x:Math.cos(a),y:Math.sin(a)};
    const tangent={x:-outward.y,y:outward.x};
    const hinge={x:gate.x+outward.x*d.w/2,y:gate.y+outward.y*d.w/2};
    // The leaf spans the moat in front of the gate, never longer than the small moat
    // (WIDTHS.moat, 1.5 U). A wider moat, or one further out, needs a fixed half-bridge.
    const ahead=moatAhead({hinge,outward},12,withSites),width=Math.min(1.2,d.h*.80);
    const length=ahead?Math.max(.6,Math.min(ahead.far+.15,WIDTHS.moat+.15)):WIDTHS.moat;
    return{hinge,outward,tangent,length,width,z:placementGroundZ(gate),ahead};
  }
  // The first finished moat crossed by the line out of a gate: where its near and far
  // banks are along that line (distance from the hinge) and how wide it is.
  function moatAhead({hinge,outward},reach=12,withSites=false){
    let best=null;
    for(const s of State.structures){
      if(s.type!=='moat'||(!withSites&&underConstruction(s))||!xy(s))continue;
      const f=frame(s),on=outward.x*f.nx+outward.y*f.ny;if(Math.abs(on)<.2)continue;
      const across0=(hinge.x-s.a.x)*f.nx+(hinge.y-s.a.y)*f.ny;
      const t1=(-f.width/2-across0)/on,t2=(f.width/2-across0)/on,near=Math.min(t1,t2),far=Math.max(t1,t2);
      if(far<0||near>reach)continue;
      const mid=(near+far)/2,along=(hinge.x+outward.x*mid-s.a.x)*f.ux+(hinge.y+outward.y*mid-s.a.y)*f.uy;
      if(along<0||along>f.L)continue;
      if(!best||near<best.near)best={moat:s,near:Math.max(0,near),far,width:f.width};
    }
    return best;
  }
  // Half-bridge: the fixed wooden span from the far bank to the drawbridge's tip, needed
  // when the moat lies further out than the leaf reaches.
  function halfBridgeNeed(gate){
    const g=deck(gate);if(!g.ahead)return null;
    const tipAt=g.length,bankAt=g.ahead.far+.25;
    if(bankAt-tipAt<.2)return null;
    const at=t=>({x:g.hinge.x+g.outward.x*t,y:g.hinge.y+g.outward.y*t});
    // A bridge is at least 1 U long: a short one runs back under the lowered leaf.
    const len=Math.max(1,bankAt-tipAt+.05);
    return{a:at(bankAt),b:at(bankAt-len),width:Math.max(.6,g.width)};
  }
  // A bridge for the 3D renderer: a deck at its banks' level, parapets (timber rails
  // or stone), and supports down to the ground below (timber trestles every ~1.2 U, or
  // stone piers), so a bridge between two hills spans the gap instead of following it.
  const bridgeCache=new Map();
  function bridgeMesh(s){
    if(!xy(s))return null;
    const key=s.id+':'+s.a.x+','+s.a.y+':'+s.b.x+','+s.b.y+':'+s.width+':'+s.variant+':'+(underConstruction(s)?1:0)+':'+State.stonePaletteId;
    let m=bridgeCache.get(s.id);if(m&&m.key===key)return m;
    const f=frame(s),w=f.width/2,top=(Number(s.groundZ)||0)+.09,stone=s.variant==='stone',pos=[],col=[];
    const P=(along,across,z)=>{const p=point(s,along,across);return[p.x,p.y,z]};
    const box=(a0,a1,c0,c1,z0,z1,colr)=>{
      const v=[];for(const a of [a0,a1])for(const c of [c0,c1])for(const z of [z0,z1])v.push(P(a,c,z));
      for(const [i,j,k,l] of [[0,2,6,4],[1,5,7,3],[0,4,5,1],[2,3,7,6],[0,1,3,2],[4,6,7,5]])
        for(const tri of [[i,j,k],[i,k,l]]){for(const q of tri)pos.push(...v[q]);col.push(colr)}
    };
    const deck=stone?(window.ConquerStoneColor?.shade('#9c9b92')||'#9c9b92'):'#986e42',dark=stone?(window.ConquerStoneColor?.shade('#78766d')||'#78766d'):'#6f4a2b';
    box(0,f.L,-w,w,top-.1,top,deck);
    if(stone)for(const side of [-1,1])box(0,f.L,side*w-(side>0?.12:0),side*w+(side<0?.12:0),top,top+.25,dark);
    else for(const side of [-1,1]){
      box(0,f.L,side*(w-.04)-.025,side*(w-.04)+.025,top+.2,top+.24,dark);
      for(let a=.1;a<f.L;a+=.6)box(a-.03,a+.03,side*(w-.04)-.03,side*(w-.04)+.03,top,top+.24,dark);
    }
    // Supports: wherever the ground falls away under the deck.
    const ground=a=>{const p=point(s,a,0);return typeof terrainElevation==='function'?terrainElevation(p):0};
    const under=top-.1;
    // A slanted plank from (a0,c0,z0) to (a1,c1,z1), t thick, laid flat in its own plane.
    const beam=(a0,c0,z0,a1,c1,z1,t,colr,acrossPlane)=>{
      const v=[];
      for(const e of [[a0,c0,z0],[a1,c1,z1]])for(const i of [-1,1])for(const j of [-1,1])
        v.push(acrossPlane?P(e[0]+i*t,e[1]+j*t*.6,e[2]):P(e[0]+j*t*.6,e[1]+i*t,e[2]));
      for(const [i,j,k,l] of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])
        for(const tri of [[i,j,k],[i,k,l]]){for(const q of tri)pos.push(...v[q]);col.push(colr)}
    };
    if(stone){
      // Arcades: piers on the ground, round arches springing between them under the deck.
      const spans=Math.max(1,Math.ceil(f.L/2.6)),span=f.L/spans,pier=.45,cw=w-.04;
      for(let i=1;i<spans;i++){
        const a=i*span,g=ground(a);if(under-g<.12)continue;
        box(a-pier/2,a+pier/2,-cw,cw,g-.05,under,dark);
        box(a-pier/2-.06,a+pier/2+.06,-cw-.06,cw+.06,g-.05,Math.min(under,g+.3),dark);   // footing
      }
      for(let i=0;i<spans;i++){
        const a0=i*span+(i?pier/2:0),a1=(i+1)*span-(i<spans-1?pier/2:0),half=(a1-a0)/2,mid=(a0+a1)/2;
        const gMin=Math.min(ground(a0),ground(mid),ground(a1)),rise=Math.min(half,under-.15-gMin);
        if(rise<.12)continue;
        const spring=under-.15-rise,N=10;
        for(let k=0;k<N;k++){
          const s0=a0+(a1-a0)*k/N,s1=a0+(a1-a0)*(k+1)/N,u=((s0+s1)/2-mid)/half;
          const z=Math.max(spring+rise*Math.sqrt(Math.max(0,1-u*u)),ground((s0+s1)/2)-.05);
          box(s0,s1,-cw,cw,z,under,dark);
        }
      }
    }else{
      // Trestle bents every ~1.2 U, braced with X planks across each bent and between bents:
      // one X per storey (~1 U of height), a horizontal waler at each storey line.
      const bents=[],step=1.2,leg=w-.12;
      const tiers=(lo,hi)=>{const n=Math.max(1,Math.round((hi-lo)/1)),h=(hi-lo)/n,out=[];for(let i=0;i<n;i++)out.push([lo+i*h,lo+(i+1)*h]);return out};
      for(let a=step/2;a<f.L-.2;a+=step){
        const g=ground(a);if(under-g<.12){bents.push(null);continue}
        bents.push({a,g});
        for(const side of [-1,1])box(a-.05,a+.05,side*leg-.05,side*leg+.05,g-.05,under,dark);
        if(under-g>.5)for(const [z0,z1] of tiers(g+.1,under-.05)){
          beam(a,-leg,z0,a,leg,z1,.035,dark,true);
          beam(a,leg,z0,a,-leg,z1,.035,dark,true);
          if(z1<under-.1)box(a-.04,a+.04,-leg,leg,z1-.03,z1+.03,dark);
        }
      }
      for(let i=0;i+1<bents.length;i++){
        const p=bents[i],q=bents[i+1];if(!p||!q)continue;
        const lo=Math.max(p.g,q.g)+.1;if(under-lo<.4)continue;
        for(const side of [-1,1]){
          const c=side*(leg+.07);
          for(const [z0,z1] of tiers(lo,under-.05)){
            beam(p.a,c,z0,q.a,c,z1,.035,dark,false);
            beam(p.a,c,z1,q.a,c,z0,.035,dark,false);
            if(z1<under-.1)box(p.a,q.a,c-.03,c+.03,z1-.03,z1+.03,dark);
          }
        }
      }
    }
    m={key,pos,col};bridgeCache.set(s.id,m);return m;
  }  // The leaf as world triangles for the 3D renderer: a plank deck hinged at the gate,
  // raised by its progress, with two chains up to the gatehouse.
  function drawbridgeMesh(gate){
    const d=drawbridge(gate);if(!d||underConstruction(gate))return null;
    const g=deck(gate),th=Math.max(0,Math.min(1,d.progress))*Math.PI/2,c=Math.cos(th),s=Math.sin(th);
    const z0=(typeof terrainElevation==='function'?terrainElevation(g.hinge):0)+.08,T=.07,w=g.width/2;
    const P=(along,across,up)=>[g.hinge.x+g.outward.x*(along*c-up*s)+g.tangent.x*across,g.hinge.y+g.outward.y*(along*c-up*s)+g.tangent.y*across,z0+along*s+up*c];
    const pos=[],col=[];
    const box=(a0,a1,w0,w1,u0,u1,colr)=>{
      const v=[];for(const a of [a0,a1])for(const b of [w0,w1])for(const u of [u0,u1])v.push(P(a,b,u));
      for(const [i,j,k,l] of [[0,2,6,4],[1,5,7,3],[0,4,5,1],[2,3,7,6],[0,1,3,2],[4,6,7,5]])
        for(const tri of [[i,j,k],[i,k,l]]){for(const q of tri)pos.push(...v[q]);col.push(colr)}
    };
    box(0,g.length,-w,w,-T,0,'#9d7044');
    for(const a of [g.length*.3,g.length*.7])box(a-.05,a+.05,-w,w,0,.03,'#6f4a2b');
    for(const k of [-.78,.78]){
      // Chains from high on the gatehouse to the leaf's tip, as thin bars.
      const tip=P(g.length,w*k,0),top=[g.hinge.x+g.tangent.x*w*k,g.hinge.y+g.tangent.y*w*k,z0+1.9];
      const n=Math.hypot(tip[0]-top[0],tip[1]-top[1],tip[2]-top[2]),e=.012;
      for(const [dx,dy] of [[e,0],[0,e]]){
        const a=[top[0]-dx,top[1]-dy,top[2]],b=[top[0]+dx,top[1]+dy,top[2]],cc=[tip[0]+dx,tip[1]+dy,tip[2]],dd=[tip[0]-dx,tip[1]-dy,tip[2]];
        pos.push(...a,...b,...cc,...a,...cc,...dd);col.push('#b8a98b','#b8a98b');void n;
      }
    }
    return{pos,col};
  }  // A lowered drawbridge: the two gate guards stand at its far end, one on each side.
  function drawbridgeGuards(gate){
    const d=drawbridge(gate);
    if(!d||underConstruction(gate)||d.raised||d.progress>.02)return null;
    const g=deck(gate),at=Math.max(.3,g.length-.3),side=Math.max(.15,g.width/2-.18);
    return[-1,1].map(s=>({x:g.hinge.x+g.outward.x*at+g.tangent.x*side*s,y:g.hinge.y+g.outward.y*at+g.tangent.y*side*s,z:.18}));
  }
  function halfBridgeOf(gate){return State.structures.find(s=>s.type==='bridge'&&s.halfBridgeFor===gate.id)||null}
  function buildHalfBridge(gate){
    const need=halfBridgeNeed(gate);
    if(!need){status('The drawbridge already spans the moat');return false}
    if(halfBridgeOf(gate)){status('This gate already has its half-bridge');return false}
    const s={type:'bridge',variant:'wood',a:need.a,b:need.b,width:need.width,halfBridgeFor:gate.id,autoDemolish:true};
    const ok=add(s);if(ok)status('Half-bridge placed: from the far bank to the drawbridge');
    return ok;
  }
  // Night lighting redraws Gothic windows after the moving drawbridge.
  // Mask the precise projected leaf from front-facing window sprites so that
  // illuminated pixels never leak through the raised shield. The mask also
  // follows every intermediate angle of the opening animation.
  function withDrawbridgeWindowOcclusion(gate,drawFn){
    const d=drawbridge(gate);
    if(!d||underConstruction(gate)||d.progress<=.02){drawFn();return}
    const g=deck(gate),center={x:gate.x,y:gate.y};
    if(viewDepthPoint(g.hinge)<viewDepthPoint(center)-.01){drawFn();return}
    const theta=Math.max(0,Math.min(1,d.progress))*Math.PI/2;
    const cosine=Math.cos(theta),sine=Math.sin(theta),half=g.width/2,
      far={x:g.hinge.x+g.outward.x*g.length*cosine,
        y:g.hinge.y+g.outward.y*g.length*cosine},
      lower=g.z+.08,upper=lower+g.length*sine;
    const corners=[
      {p:{x:g.hinge.x+g.tangent.x*half,y:g.hinge.y+g.tangent.y*half},z:lower},
      {p:{x:g.hinge.x-g.tangent.x*half,y:g.hinge.y-g.tangent.y*half},z:lower},
      {p:{x:far.x-g.tangent.x*half,y:far.y-g.tangent.y*half},z:upper},
      {p:{x:far.x+g.tangent.x*half,y:far.y+g.tangent.y*half},z:upper}
    ].map(c=>w2s(c.p,c.z-g.z));
    ctx.save();ctx.beginPath();
    ctx.rect(-1e5,-1e5,2e5,2e5);
    ctx.moveTo(corners[0].x,corners[0].y);
    for(let i=1;i<corners.length;i++)ctx.lineTo(corners[i].x,corners[i].y);
    ctx.closePath();
    ctx.clip('evenodd');
    drawFn();
    ctx.restore();
  }
  function drawbridgePassage(gate,p){
    const d=drawbridge(gate);
    if(!d||underConstruction(gate)||d.raised||d.progress>.02)return false;
    const g=deck(gate),dx=p.x-g.hinge.x,dy=p.y-g.hinge.y;
    const forward=dx*g.outward.x+dy*g.outward.y,lateral=dx*g.tangent.x+dy*g.tangent.y;
    return forward>=-.10&&forward<=g.length+.06&&Math.abs(lateral)<=g.width/2;
  }
  function drawbridgeBlocks(p,gate){
    const d=drawbridge(gate);
    if(!d||underConstruction(gate)||(!d.raised&&d.progress<=.02))return false;
    const g=deck(gate),dx=p.x-g.hinge.x,dy=p.y-g.hinge.y;
    const forward=dx*g.outward.x+dy*g.outward.y,lateral=dx*g.tangent.x+dy*g.tangent.y;
    return forward>=-.35&&forward<=.45&&Math.abs(lateral)<g.width/2+.12;
  }
  function toggleDrawbridge(gate){
    const d=drawbridge(gate);
    if(!d||underConstruction(gate))return false;
    d.raised=!d.raised;
    markDirty(true,false,true);
    renderFunctionPanel();draw();
    status(d.raised?'Raising drawbridge':'Lowering drawbridge');
    return true;
  }
  function installDrawbridge(gate){
    if(!gate||gate.type!=='gate'||underConstruction(gate)||drawbridge(gate))return false;
    const before=structureUpgradeSnapshot(gate);
    gate.drawbridge={installed:true,raised:false,progress:0};
    beginStructureUpgrade(gate,before,DRAWBRIDGE_COST,1);
    markDirty(true,['ground','base']);renderFunctionPanel();draw();
    status('Drawbridge installed on the gate');
    return true;
  }
  function removeDrawbridge(gate){
    if(!drawbridge(gate))return false;
    delete gate.drawbridge;markDirty(true,['ground','base']);renderFunctionPanel();draw();
    status('Drawbridge removed (no materials refunded)');return true;
  }
  function drawMoat(s){
    const z=Number(s.groundZ)||0,water=s.variant==='water',width=frame(s).width;
    const outer=corners(s),inner=corners(s,-.23,.23);
    pathPolygon(outer.map(p=>w2s(p,z)),'#7b6850','#514533',.85);
    // Excavation: two sloping banks and a recessed floor (local ground layer).
    const near=[point(s,0,-width/2),point(s,length(s),-width/2)];
    const far=[point(s,0,width/2),point(s,length(s),width/2)];
    pathPolygon([w2s(near[0],z),w2s(near[1],z),
      w2s(inner[1],z-.30),w2s(inner[0],z-.30)],'#9a805c','#68513b',.75);
    pathPolygon([w2s(inner[3],z-.30),w2s(inner[2],z-.30),
      w2s(far[1],z),w2s(far[0],z)],'#7c6247','#675039',.75);
    pathPolygon(inner.map(p=>w2s(p,z-(water?.18:.32))),
      water?'#398aa5':'#5a4937',water?'#8bc6cf':'#473d32',.9);
    if(water){
      const f=frame(s);
      for(let i=1;i<Math.floor(f.L*1.3);i+=2){
        const a=point(s,i/f.L*f.L,-f.width*.10),b=point(s,Math.min(f.L,i+.35),f.width*.10);
        ctx.beginPath();const q=w2s(a,z-.15),r=w2s(b,z-.15);
        ctx.moveTo(q.x,q.y);ctx.lineTo(r.x,r.y);
        ctx.strokeStyle='rgba(187,236,234,.42)';ctx.lineWidth=.9;ctx.stroke();
      }
    }
    for(const patch of s.fills||[]){
      if(patch.progress<=0)continue;
      const half=Math.min(length(s),patch.span)/2,from=Math.max(0,patch.at-half),
        to=Math.min(length(s),patch.at+half);
      const acrossEnd=-.5+patch.progress;
      const p0=point(s,from,-width*.5),p1=point(s,to,-width*.5),
        p2=point(s,to,width*acrossEnd),p3=point(s,from,width*acrossEnd);
      pathPolygon([p0,p1,p2,p3].map(p=>w2s(p,z+.025)),
        '#c2a477','#806c4c',.8);
    }
  }
  function drawBridge(s){
    const z=(Number(s.groundZ)||0)+.09,f=frame(s),width=f.width;
    const poly=corners(s);
    const tint=hex=>s.variant==='stone'?(window.ConquerStoneColor?.shade(hex)||hex):hex;
    pathPolygon(poly.map(p=>w2s(p,z)),tint(s.variant==='stone'?'#9c9b92':'#986e42'),
      tint(s.variant==='stone'?'#5c5b53':'#50361e'),1);
    const across=(-width/2);
    if(s.variant==='wood'){
      for(let v=.25;v<f.L;v+=.35){
        const a=w2s(point(s,v,-width*.49),z+.009),b=w2s(point(s,v,width*.49),z+.009);
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle='rgba(54,33,18,.58)';ctx.lineWidth=1;ctx.stroke();
      }
      for(const side of [-1,1]){
        const a=w2s(point(s,0,side*width/2),z+.23),b=w2s(point(s,f.L,side*width/2),z+.23);
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
        ctx.strokeStyle='#735037';ctx.lineWidth=2.0;ctx.stroke();
      }
    }else{
      for(const side of [-1,1]){
        const a=w2s(point(s,0,side*width/2),z+.24),b=w2s(point(s,f.L,side*width/2),z+.24);
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
        ctx.strokeStyle=window.ConquerStoneColor?.shade('#78766d')||'#78766d';ctx.lineWidth=3.4;ctx.stroke();
      }
    }
  }
  function drawPreview(s){
    if(!s||!xy(s)||length(s)<.02)return;
    ctx.save();ctx.globalAlpha=.50;
    const candidate={...s,groundZ:Number(s.groundZ)||terrainElevation(s.a),fills:[]};
    if(s.type==='moat')drawMoat(candidate);else drawBridge(candidate);
    ctx.restore();
  }
  // Convert a group of snapped moat sections to uninterrupted polylines.
  // Nodes with degree 2 are internal corners; a degree 1 node is a free end;
  // at branching nodes each outgoing chain is handled independently.
  function moatChains(segments){
    const nodes=new Map(),edges=[];
    const key=p=>Math.round(p.x*10000)+':'+Math.round(p.y*10000);
    function vertex(p){
      const k=key(p);
      if(!nodes.has(k))nodes.set(k,{point:{x:p.x,y:p.y},links:[]});
      return k;
    }
    for(const s of segments){
      if(!xy(s)||length(s)<1e-5)continue;
      const a=vertex(s.a),b=vertex(s.b),index=edges.length;
      if(a===b)continue;
      edges.push({a,b,width:Number(s.width)||1.5,s});
      nodes.get(a).links.push(index);
      nodes.get(b).links.push(index);
    }
    const used=new Set(),chains=[];
    function trace(origin,first){
      let node=origin,edgeIndex=first;
      const points=[{...nodes.get(origin).point}],widths=[],parts=[];
      while(!used.has(edgeIndex)){
        used.add(edgeIndex);
        const edge=edges[edgeIndex],next=edge.a===node?edge.b:edge.a;
        points.push({...nodes.get(next).point});
        widths.push(edge.width);
        parts.push(edge.s);
        node=next;
        if(node===origin||nodes.get(node).links.length!==2)break;
        const following=nodes.get(node).links.find(i=>!used.has(i));
        if(following==null)break;
        edgeIndex=following;
      }
      if(widths.length)chains.push({points,widths,parts,closed:node===origin});
    }
    for(const [key,node] of nodes){
      if(node.links.length===2)continue;
      for(const i of node.links)if(!used.has(i))trace(key,i);
    }
    // Remaining edges form closed loops with no free endpoints.
    for(let i=0;i<edges.length;i++)if(!used.has(i))trace(edges[i].a,i);
    return chains;
  }
  function moatOffsetOutline(chain,fraction=1){
    const closed=chain.closed,points=closed?chain.points.slice(0,-1):chain.points;
    const count=points.length,widths=chain.widths;
    if(count<2)return[];
    const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y});
    const unit=d=>{const n=Math.hypot(d.x,d.y)||1;return{x:d.x/n,y:d.y/n}};
    const cross=(a,b)=>a.x*b.y-a.y*b.x;
    const sidePoints=sign=>{
      const result=[];
      for(let i=0;i<count;i++){
        const p=points[i];
        if(!closed&&(i===0||i===count-1)){
          const k=i===0?0:count-2;
          const d=unit(sub(points[k+1],points[k]));
          const h=widths[k]*fraction*.5*sign;
          result.push({x:p.x-d.y*h,y:p.y+d.x*h});
          continue;
        }
        const prev=(i-1+count)%count,next=(i+1)%count;
        const d0=unit(sub(p,points[prev])),d1=unit(sub(points[next],p));
        const h0=widths[(i-1+widths.length)%widths.length]*fraction*.5*sign;
        const h1=widths[i%widths.length]*fraction*.5*sign;
        const a={x:p.x-d0.y*h0,y:p.y+d0.x*h0};
        const b={x:p.x-d1.y*h1,y:p.y+d1.x*h1};
        const denom=cross(d0,d1);
        const dot=d0.x*d1.x+d0.y*d1.y;
        if(Math.abs(denom)<1e-6){
          if(dot>0)result.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
          else result.push(a,b);
          continue;
        }
        const delta=sub(b,a),t=cross(delta,d1)/denom;
        const meet={x:a.x+d0.x*t,y:a.y+d0.y*t};
        // Bevel acute U-turns rather than produce giant mitre spikes.
        const miterLimit=Math.max(Math.abs(h0),Math.abs(h1))*3;
        if(Math.hypot(meet.x-p.x,meet.y-p.y)<=miterLimit)
          result.push(meet);
        else result.push(a,b);
      }
      return result;
    };
    const left=sidePoints(1),right=sidePoints(-1);
    return closed?[left,right]:[left.concat(right.reverse())];
  }
  function drawMoatOutline(rings,z,fill){
    if(!rings?.length)return;
    ctx.save();ctx.beginPath();
    for(const ring of rings){
      if(ring.length<3)continue;
      const first=w2s(ring[0],z);ctx.moveTo(first.x,first.y);
      for(let i=1;i<ring.length;i++){
        const p=w2s(ring[i],z);
        ctx.lineTo(p.x,p.y);
      }
      ctx.closePath();
    }
    // Edges are only the outer outline of the whole chain. There are no
    // intermediate end caps, no strokes and no double-painted segment rims.
    ctx.fillStyle=fill;ctx.fill('evenodd');ctx.restore();
  }
  function drawMoatFills(s){
    const z=Number(s.groundZ)||0,width=frame(s).width;
    for(const patch of s.fills||[]){
      if(patch.progress<=0)continue;
      const half=Math.min(length(s),patch.span)/2,
        from=Math.max(0,patch.at-half),to=Math.min(length(s),patch.at+half);
      const y=-.5+patch.progress;
      const poly=[point(s,from,-width*.5),point(s,to,-width*.5),
        point(s,to,width*y),point(s,from,width*y)];
      pathPolygon(poly.map(p=>w2s(p,z+.025)),'#c2a477','#806c4c',.8);
    }
  }
  function drawUnifiedMoats(moats){
    // Independent of polygon-clipping/CDN availability. A native union of
    // contiguous centerline sections removes seams even in offline sessions.
    const groups=new Map();
    for(const s of moats){
      if(!xy(s))continue;
      const key=s.variant+':'+Math.round((Number(s.groundZ)||0)*1000);
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(s);
    }
    for(const segments of groups.values()){
      const base=segments[0],water=base.variant==='water',z=Number(base.groundZ)||0;
      const chains=moatChains(segments);
      const layers=[
        {fraction:1,z,fill:'#7b6850'},
        {fraction:.74,z:z-.095,fill:'#987c58'},
        {fraction:.46,z:z-(water?.18:.32),fill:water?'#398aa5':'#5a4937'}
      ];
      // All outer banks first, then all slopes, then all floors. Crucial at
      // T junctions: one segment's outer bank never covers another's floor.
      for(const layer of layers){
        for(const chain of chains){
          drawMoatOutline(moatOffsetOutline(chain,layer.fraction),layer.z,layer.fill);
        }
      }
      for(const s of segments)drawMoatFills(s);
    }
    return true;
  }
  function drawGround(){
    // Pending + completed segments share ONE chain silhouette. Drawing pending
    // rectangles separately would bring back the exact overlaps at junctions.
    const moats=State.structures.filter(s=>s.type==='moat');
    drawUnifiedMoats(moats);
    // Bridges are real decks at their banks' level (bridgeMesh), never painted on the ground.
  }
  let frameAt=0,rafPending=0;
  function drawDynamic(){
    const now=performance.now(),elapsed=frameAt?Math.min(.08,(now-frameAt)/1000):0;
    frameAt=now;let moving=false;
    for(const gate of State.structures){
      const d=drawbridge(gate);
      if(!d||underConstruction(gate))continue;
      const target=d.raised?1:0;
      if(Math.abs(d.progress-target)>.001){
        d.progress=Math.max(0,Math.min(1,d.progress+(d.raised?1:-1)*elapsed/1.6));
        if(Math.abs(d.progress-target)<.01)d.progress=target;
        moving=true;
      }
      // The leaf is a depth-tested World 3D mesh (drawbridgeMesh): only its animation runs here.
    }
    if(moving&&!rafPending){
      rafPending=requestAnimationFrame(()=>{rafPending=0;draw()});
    }
  }
  function crossingUpgradeCost(s,variant){
    // Charge only the additional investment, with no material refunds.
    const oldCost=constructionCost({...s,auto:false});
    const next=constructionCost({...s,auto:false,variant});
    return Object.fromEntries(Object.keys(next).filter(k=>Math.max(0,(next[k]||0)-(oldCost[k]||0))>0)
      .map(k=>[k,Math.max(0,(next[k]||0)-(oldCost[k]||0))]));
  }
  function upgradeBridge(s){
    if(s?.type!=='bridge'||s.variant!=='wood'||underConstruction(s))return false;
    const proposal={...s,variant:'stone'};
    const error=validate(proposal);
    if(error){status('Bridge upgrade unavailable: '+error);return false}
    const price=crossingUpgradeCost(s,'stone');
    const before=structureUpgradeSnapshot(s);s.variant='stone';s.upgradeCost=price;
    beginStructureUpgrade(s,before,price);
    markDirty(true,['ground','base']);renderFunctionPanel();draw();
    status('Wooden bridge upgraded to stone');return true;
  }
  function floodMoat(s){
    if(s?.type!=='moat'||s.variant!=='dry'||underConstruction(s))return false;
    const proposal={...s,variant:'water'};
    const error=validate(proposal);
    if(error){status('Cannot flood moat: '+error);return false}
    const price=crossingUpgradeCost(s,'water');
    const before=structureUpgradeSnapshot(s);s.variant='water';s.upgradeCost=price;
    beginStructureUpgrade(s,before,price);
    markDirty(true,['ground','base']);renderFunctionPanel();draw();
    status('Moat flooded · water level 0');return true;
  }
  // MOAT-WIDEN: a finished moat widens in steps. A moat against a wall, palisade or built
  // section keeps the bank on the wall's exterior face and grows outward; a free moat grows on
  // both sides. A joined neighbour keeps meeting it where the two centrelines cross, so the
  // banks (each offset by its own half width, moatOffsetOutline) still meet on the wall corner.
  const WIDEN_STEPS=[2,3,4];
  // +1 / -1: the side (along the moat's normal) where its wall stands; 0 for a free moat.
  function moatWallSide(s){
    const f=frame(s);
    const sideOf=w=>{const mid={x:(w.a.x+w.b.x)/2,y:(w.a.y+w.b.y)/2},l=location(s,mid);return l?Math.sign(l.across):0};
    const own=s.wallId&&State.structures.find(w=>w.id===s.wallId&&xy(w));
    if(own)return sideOf(own)||0;
    for(const w of State.structures){
      if(!WALL_MOAT_TYPES.includes(w.type)||w.leanTo||!xy(w))continue;
      const L=length(w)||1,dot=((w.b.x-w.a.x)*f.ux+(w.b.y-w.a.y)*f.uy)/L;if(Math.abs(dot)<.98)continue;
      const la=location(s,w.a),lb=location(s,w.b),half=(Number(w.width)||.5)/2;
      if(Math.max(la.along,lb.along)<.2||Math.min(la.along,lb.along)>f.L-.2)continue;   // must run along it
      const across=(la.across+lb.across)/2;
      if(Math.abs(Math.abs(across)-(f.width/2+half))<=.15)return Math.sign(across);
    }
    return 0;
  }
  // Other moats with an end on this end: [{moat, end}].
  function moatNeighbours(s,end){
    const out=[];
    for(const o of State.structures){
      if(o===s||o.type!=='moat'||!xy(o))continue;
      for(const e of ['a','b'])if(Math.hypot(o[e].x-s[end].x,o[e].y-s[end].y)<.05)out.push({moat:o,end:e});
    }
    return out;
  }
  function planWidenMoat(s,width){
    if(s?.type!=='moat'||!xy(s))return{ok:false,reason:'Select a moat'};
    if(underConstruction(s))return{ok:false,reason:'The moat is still being dug'};
    const from=frame(s).width;
    if(!(width>from+1e-6))return{ok:false,reason:'Already this wide'};
    const side=moatWallSide(s),shift=-side*(width-from)/2,f=frame(s);
    const moved=p=>({x:p.x+f.nx*shift,y:p.y+f.ny*shift});
    const moat=normalise({...s,width,a:moved(s.a),b:moved(s.b),fills:(s.fills||[]).map(x=>({...x}))});
    const joins=[];
    for(const end of ['a','b'])for(const n of moatNeighbours(s,end)){
      const o=n.moat,of=frame(o),meet=lineMeet(moat.a,{x:f.ux,y:f.uy},o.a,{x:of.ux,y:of.uy});
      if(!meet)continue;   // collinear neighbour: the shifted end stays where it is
      moat[end]={...meet};joins.push({moat:o,end:n.end,point:meet});
    }
    normalise(moat);
    const err=validate(moat);if(err)return{ok:false,reason:err};
    for(const j of joins){
      const e=validate(normalise({...j.moat,[j.end]:{...j.point},fills:[]}));
      if(e)return{ok:false,reason:'The joined moat would not stay valid: '+e};
    }
    const price=Object.fromEntries(Object.entries(constructionCost({...moat,auto:false})).map(([k,v])=>[k,Math.max(0,v-(constructionCost({...s,auto:false})[k]||0))]).filter(([,v])=>v>0));
    return{ok:true,moat,joins,price,side};
  }
  function widenMoat(s,width){
    const plan=planWidenMoat(s,Number(width));
    if(!plan.ok){status('Moat: '+plan.reason);return false}
    const before=structureUpgradeSnapshot(s);
    Object.assign(s,{width:plan.moat.width,a:plan.moat.a,b:plan.moat.b,length:plan.moat.length,groundZ:plan.moat.groundZ,fills:plan.moat.fills,upgradeCost:plan.price});
    for(const j of plan.joins){j.moat[j.end]={...j.point};normalise(j.moat);validate(j.moat)}
    beginStructureUpgrade(s,before,plan.price);
    markDirty(true,['ground','base','castleBody']);renderFunctionPanel();draw();
    status('Moat widened to '+plan.moat.width+'U'+(plan.side?' · the bank on the wall stays put':''));
    return true;
  }
  function panel(s){
    if(s.type==='moat'){
      const fills=(s.fills||[]).filter(f=>f.progress>=1).length,w=frame(s).width;
      const steps=WIDEN_STEPS.filter(n=>n>w+1e-6).map(n=>{const p=planWidenMoat(s,n);
        return '<button data-moat-widen="'+n+'" '+(p.ok?'':'disabled title="'+String(p.reason).replace(/"/g,'&quot;')+'"')+'>'+n+'U'+(p.ok?' · '+costText(p.price):'')+'</button>'}).join('');
      return '<div class="slot"><div class="slot-label">Moat · '+(s.variant==='water'?'Water':'Dry')+' · '+w.toFixed(1)+'U</div>'+
        '<div class="legend">Depth .3U · infantry '+(s.variant==='water'?'25%':'50%')+
        ' speed · heavy equipment requires filling · crossings ready '+fills+'</div>'+
        (steps?'<div class="slot-label">Widen</div><div class="grid">'+steps+'</div><div class="legend">Against a wall the bank on the wall stays put: the moat grows outward.</div>':'')+
        (s.variant==='dry'?'<button data-crossing-flood '+(underConstruction(s)||Math.abs(Number(s.groundZ)||0)>.01?'disabled':'')+'>Flood moat · '+costText(crossingUpgradeCost(s,'water'))+'</button>'+
          '<div class="legend">Requires a fully completed moat entirely on level 0.</div>':'')+'</div>';
    }
    if(s.type==='bridge')return '<div class="slot"><div class="slot-label">'+(s.halfBridgeFor?'Mezzoponte':'Bridge')+' · '+s.variant+'</div>'+
      (s.variant==='wood'?'<div class="grid"><button data-bridge-auto="1" class="'+(s.autoDemolish?'active':'')+'">Autodemolizione ON</button><button data-bridge-auto="0" class="'+(s.autoDemolish?'':'active')+'">OFF</button></div><div class="legend">Con l\'allarme rosso i difensori abbattono il ponte di legno nel fossato.</div>':'')+
      '<div class="legend">Flat deck at elevation '+s.groundZ+
      ' · length '+s.length.toFixed(1)+'U · width '+s.width.toFixed(1)+
      'U · no sloped bridges</div>'+
      (s.variant==='wood'?'<button data-crossing-upgrade '+(underConstruction(s)?'disabled':'')+'>Upgrade to stone · '+costText(crossingUpgradeCost(s,'stone'))+'</button>'+
        (!s.primaryBridgeFor?'<button data-crossing-demolish>⚒ Demolish wooden bridge</button><div class="legend">Irreversible, no refund.</div>':''):'')+'</div>';
    if(s.type==='gate'){
      const d=drawbridge(s);
      const need=halfBridgeNeed(s),half=halfBridgeOf(s),leaf=deck(s);
      const halfHtml=need&&!half?'<button data-halfbridge-build '+(underConstruction(s)?'disabled':'')+'>Costruisci mezzoponte</button><div class="legend">Il ponte levatoio è lungo al massimo quanto un fossato piccolo ('+leaf.length.toFixed(1)+'U): oltre serve un mezzoponte fisso di legno.</div>'
        :half?'<div class="legend">Mezzoponte di legno '+(half.autoDemolish!==false?'· si autodemolisce all\'allarme rosso':'')+'</div>':'';
      return '<div class="slot"><div class="slot-label">Drawbridge · Gate accessory · '+leaf.length.toFixed(1)+'U</div>'+halfHtml+
      (d?'<div class="grid"><button data-drawbridge-toggle '+(underConstruction(s)?'disabled':'')+'>'+
        (d.raised?'⬇ Lower':'⬆ Raise')+'</button><button data-drawbridge-remove>Remove</button></div>'+
        '<div class="legend">Animated gate-side bridge. '+stateOfGate(s)+'. Access only when fully lowered.</div>':
        '<button data-drawbridge-install '+(underConstruction(s)?'disabled':'')+
        '>Install drawbridge · '+costText(DRAWBRIDGE_COST)+'</button>')+'</div>';
    }
    return '';
  }
  function bindPanel(slots){
    const s=selectedStructure();if(!s)return;
    slots.querySelector('[data-crossing-upgrade]')?.addEventListener('click',()=>upgradeBridge(s));
    slots.querySelector('[data-crossing-flood]')?.addEventListener('click',()=>floodMoat(s));
    slots.querySelectorAll('[data-moat-widen]').forEach(b=>b.addEventListener('click',()=>widenMoat(s,b.dataset.moatWiden)));
    slots.querySelector('[data-crossing-demolish]')?.addEventListener('click',()=>{
      if(confirm('Demolish the wooden bridge permanently?'))demolishBridge(s);
    });
    slots.querySelectorAll('[data-bridge-auto]').forEach(b=>b.addEventListener('click',()=>{
      s.autoDemolish=b.dataset.bridgeAuto==='1';markDirty(false,false,true);renderFunctionPanel();
    }));
    slots.querySelector('[data-halfbridge-build]')?.addEventListener('click',()=>buildHalfBridge(s));
    slots.querySelector('[data-drawbridge-install]')?.addEventListener('click',()=>installDrawbridge(s));
    slots.querySelector('[data-drawbridge-toggle]')?.addEventListener('click',()=>toggleDrawbridge(s));
    slots.querySelector('[data-drawbridge-remove]')?.addEventListener('click',()=>removeDrawbridge(s));
  }
  // A wooden bridge pulled down into the moat (a collapse of planks when siege rules are
  // loaded); no materials come back.
  function demolishBridge(s){
    if(!s||s.type!=='bridge')return false;
    if(window.ConquerSiege?.collapseBridge)window.ConquerSiege.collapseBridge(s);
    State.structures=State.structures.filter(x=>x.id!==s.id);
    if(State.selectedId===s.id)State.selectedId=null;
    if(typeof invalidateNavigation==='function')invalidateNavigation(true);
    markDirty(true,['ground','base']);renderFunctionPanel();draw();
    status('Wooden bridge demolished — no materials returned');
    return true;
  }
  window.ConquerCrossings={validate,normalise,add,panel,bindPanel,drawGround,drawPreview,drawDynamic,
    deck,moatAhead,drawbridgeGuards,drawbridgeMesh,bridgeMesh,halfBridgeNeed,halfBridgeOf,buildHalfBridge,demolishBridge,
    snapMoatEndpoint,drawMoatMagnets,wallMoatOf,moatWallSide,planWidenMoat,widenMoat,wallMoatBlocker,planWallMoat,digAlongWall,drawUnifiedMoats,moatChains,moatOffsetOutline,
    movementMultiplier,routeMultiplier,onBridge,segmentCanCrossCliff,moatAt,onOpenBridge,
    heavyApproach,heavyObstacle,progressFilling,upgradeBridge,floodMoat,crossingUpgradeCost,installDrawbridge,toggleDrawbridge,removeDrawbridge,
    drawbridgeBlocks,drawbridgePassage,withDrawbridgeWindowOcclusion,stateOfGate,DRAWBRIDGE_COST};
})();
