'use strict';
// CONQUER houses in 3D (L1 cottages, L2-L4 townhouses, L4 turrets and dormers): the game's own procedural plans dressed with the Blender kit
// (src/assets/house-models.js, tools/blender/build_houses.py). Plans, proportions, rows, wings,
// windows, timber frame, door and chimneys keep their rules (urbanHouseGeometry, houseFacadePlan,
// houseDoorInfo, chimneySpecs); walls and timber members become solids with thickness, and the
// windows, door, roof, chimneys and jetty joists are kit pieces. Every wall gets its timber frame
// and windows, whatever the camera. World 3D (WebGL2) only: the 2.5D Canvas fallback keeps its own
// procedural drawing, since without a depth buffer the kit's roofs and gables cannot be ordered.
// Collisions, occlusion and lots keep reading the plain plans (urbanHouseFaces).
(function(){
  const DATA=()=>window.ConquerHouseModels;
  const WINTER=['#e7ece8','#dce3de'];
  const STONE=['#625e59','#4f4b47'],PLASTER=['#e0ca91','#c8ae70'],SOFFIT='#4a3626',TIMBER='#3b2a1e',GABLE='#d9c184';
  const DOOR_HW=.08,CHIMNEY_H=.48,CHIMNEY_SIDE_H=1.76,TIMBER_OUT=.018,JOIST_STEP=.2,JOIST_H=.07;
  // L1 cottages: low daub walls in the procedural houses' browns, timber frame, thatch.
  const DAUB=['#654936','#4e392d'];
  // L2 houses are drawn like L3 ones (stone ground floor, jettied timber floor) on a single body.
  // L4 add the corner turret (turretPart) and roof dormers on the same townhouse body.
  const LEVELS=new Set([1,2,3,4]);
  function handles(s){
    if(s?.type==='house'&&s.archetype&&!window.ConquerHouseArchetypes?.byKey?.(s.archetype))return false;
    return !!s&&s.type==='house'&&LEVELS.has(houseLevel(s))&&!!DATA()&&!!window.ConquerMesh3D&&
      !(typeof underConstruction==='function'&&underConstruction(s));
  }
  // Indexed kit parts expanded once into flat triangle lists.
  const expanded=new Map();
  function parts(key){
    let out=expanded.get(key);if(out)return out;
    out=[];
    // A stale cached kit can lack a newer piece: skip it rather than throw and disable World 3D.
    const model=DATA()?.models?.[key];if(!model?.parts)return out;
    for(const [name,part] of Object.entries(model.parts)){
      const v=new Float32Array(part.i.length*3);
      for(let k=0;k<part.i.length;k++){const j=part.i[k]*3;v[k*3]=part.p[j];v[k*3+1]=part.p[j+1];v[k*3+2]=part.p[j+2]}
      out.push({name,v,c:part.c});
    }
    expanded.set(key,out);return out;
  }
  // Kit palette (winter roofs white) through the brick masonry swatches, like the procedural houses.
  const tint=hex=>typeof visualPaletteColor==='function'?visualPaletteColor(hex):hex;
  // In clay (brick masonry or the clay palette) the kit's own stone and slate details borrow the
  // swatch of a matching stone / slate tone of CLAY_VISUAL_SWATCHES: dressed surrounds and the step
  // turn to light brick, slate courses and ridge to dark tile, instead of staying grey on brick.
  const CLAY_ALIAS={stoneTrim:'#9a8e82',step:'#887d72',roofCourse:'#303236',roofRidge:'#303236'};
  function kitPalette(){
    // Stone recoloring must not be mistaken for a clay/brick material change.
    const data=DATA(),winter=(typeof isSnowGround==='function'?isSnowGround():State.season==='winter'),clay=State.visualPalette==='clay'||(typeof structureVisualMaterial!=='undefined'&&structureVisualMaterial==='brick');
    return data.palette.map((hex,i)=>{
      const k=data.paletteKeys[i];
      if(winter&&k.startsWith('roof'))return tint(WINTER[/Dark$|Ridge$|Course$/.test(k)?1:0]);
      if(!clay&&['stone','stoneDark','stoneTrim','step'].includes(k))return window.ConquerStoneColor?.shade(hex)||hex;
      return tint(clay&&CLAY_ALIAS[k]||hex);
    });
  }

  // ---------- mesh in the civic layout {pos,col,gi,groups,groupBias}
  // stats: kit pieces and timber members placed (the regression checks every wall got its share).
  // tag per triangle for the construction assembly: body (walls, openings), beam (timber frame,
  // rising ahead of the infill), gable, roof (roofs and chimneys, laid last).
  function meshOut(){return{pos:[],col:[],gi:[],tag:[],groups:[],groupBias:[],stats:{}}}
  function group(m,bias=0,tag='body'){const g={m,start:m.pos.length,index:m.groups.length,tag};m.groups.push(null);m.groupBias.push(bias);return g}
  function close(g){
    const m=g.m,p=m.pos;let cx=0,cy=0,cz=0,n=0;
    for(let i=g.start;i<p.length;i+=3){cx+=p[i];cy+=p[i+1];cz+=p[i+2];n++}
    m.groups[g.index]=n?[cx/n,cy/n,cz/n]:[0,0,0];
  }
  function poly(g,pts,hex){
    const m=g.m;
    for(let i=1;i<pts.length-1;i++){for(const q of [pts[0],pts[i],pts[i+1]])m.pos.push(q[0],q[1],q[2]);m.col.push(hex);m.gi.push(g.index);m.tag.push(g.tag)}
  }
  // A kit piece: local (x along tangent t, y along outward n, z up) at origin o, scaled per axis.
  function piece(m,key,o,t,n,{sx=1,sy=1,sz=1,bias=0,tag='body'}={},pal){
    m.stats[key]=(m.stats[key]||0)+1;
    const g=group(m,bias,tag);
    for(const part of parts(key)){
      const v=part.v;
      for(let i=0;i<v.length;i+=9){
        for(let k=0;k<3;k++){const x=v[i+k*3]*sx,y=v[i+k*3+1]*sy,z=v[i+k*3+2]*sz;m.pos.push(o.x+t.x*x+n.x*y,o.y+t.y*x+n.y*y,o.z+z)}
        m.col.push(pal[part.c[i/9]]);m.gi.push(g.index);m.tag.push(tag);
      }
    }
    close(g);
  }
  // A timber member on a wall: from wall point p0 to p1 ({off,z}), HOUSE_TIMBER_W wide in the wall
  // plane, standing TIMBER_OUT proud of it.
  function member(g,at,o,ground,p0,p1){
    const doff=p1.off-p0.off,dz=p1.z-p0.z,L=Math.hypot(doff,dz)||1,w=HOUSE_TIMBER_W/2;
    const qo=-dz/L*w,qz=doff/L*w;   // in-plane perpendicular (along the wall, up)
    g.m.stats.members=(g.m.stats.members||0)+1;
    const P=(q,s,d)=>{const c=at(q.off+qo*s);return[c.x+o.x*d,c.y+o.y*d,ground+q.z+qz*s]};
    const A=[P(p0,1,0),P(p1,1,0),P(p1,-1,0),P(p0,-1,0)],B=[P(p0,1,TIMBER_OUT),P(p1,1,TIMBER_OUT),P(p1,-1,TIMBER_OUT),P(p0,-1,TIMBER_OUT)];
    poly(g,B,tint(TIMBER));
    for(let i=0;i<4;i++){const j=(i+1)%4;poly(g,[A[i],A[j],B[j],B[i]],tint(SOFFIT))}
  }
  const edgesOf=P=>P.map((a,i)=>({a,b:P[(i+1)%P.length],index:i}));
  function outward(edge,c){
    const dx=edge.b.x-edge.a.x,dy=edge.b.y-edge.a.y,L=Math.hypot(dx,dy)||1;let nx=-dy/L,ny=dx/L;
    const mx=(edge.a.x+edge.b.x)/2,my=(edge.a.y+edge.b.y)/2;if(nx*(mx-c.x)+ny*(my-c.y)<0){nx=-nx;ny=-ny}
    return{x:nx,y:ny};
  }
  // Kit roof on a part's ridge: x along the ridge, y by the span, z by the rise (60-degree roof: a
  // unit span rises HOUSE_ROOF_PITCH/2; thatch: a unit rise, since L1 ridges are fixed at 1.45 U).
  function roofPiece(m,house,part,pal,key,unitRise){
    const turn=part.roofTurn||0,angle=Number.isFinite(part.roofAngle)?part.roofAngle:(house.angle||0)+turn;
    const across=Math.abs(turn)>1e-6,rw=across?part.h:part.w,span=across?part.w:part.h;
    const ra={x:Math.cos(angle),y:Math.sin(angle)},rn={x:-ra.y,y:ra.x};
    const rise=Math.max(.05,(part.roofH??housePartRidge(house,part))-part.bodyH);
    piece(m,key,{x:part.center.x,y:part.center.y,z:terrainElevation(part.center)+part.bodyH},ra,rn,{sx:rw,sy:span,sz:rise/unitRise,tag:'roof'},pal);
  }
  // A wall edge: tangent, outward normal, point at an offset, kit tangent (+x turned to +y = out).
  function wallFrame(edge,c){
    const o=outward(edge,c),L=dist(edge.a,edge.b)||1,ux=(edge.b.x-edge.a.x)/L,uy=(edge.b.y-edge.a.y)/L;
    const mx=(edge.a.x+edge.b.x)/2,my=(edge.a.y+edge.b.y)/2;
    return{o,L,at:off=>({x:mx+ux*off,y:my+uy*off}),tk:ux*o.y-uy*o.x>0?{x:ux,y:uy}:{x:-ux,y:-uy}};
  }
  // L1 cottage: daub walls on a timber frame (corner posts, sill and wall plates, posts beside the
  // windows), unglazed shuttered windows where houseFacadePlan puts them, a thatched roof.
  function cottagePart(m,house,part,pal){
    const ground=terrainElevation(part.center),H=part.bodyH,P=part.points,n=P.length,t=HOUSE_TIMBER_W/2;
    for(const edge of edgesOf(P)){
      const g=group(m);
      poly(g,[[edge.a.x,edge.a.y,ground],[edge.b.x,edge.b.y,ground],[edge.b.x,edge.b.y,ground+H],[edge.a.x,edge.a.y,ground+H]],tint(DAUB[edge.index%2]));close(g);
    }
    const faces=urbanHouseFaces(house,part);
    for(const f of [faces[n+2],faces[n+3]]){const g=group(m,0,'gable');poly(g,f.map(v=>[v.p.x,v.p.y,v.z]),tint(DAUB[0]));close(g)}
    for(const edge of edgesOf(P)){
      const {o,L,at,tk}=wallFrame(edge,part.center),half=L/2,plan=houseFacadePlan(house,part,edge),g=group(m,0,'beam');
      const frame=[[{off:-half+t,z:0},{off:-half+t,z:H}],[{off:half-t,z:0},{off:half-t,z:H}],
        [{off:-half,z:t},{off:half,z:t}],[{off:-half,z:H-t},{off:half,z:H-t}]];
      for(const w of plan.windows)for(const s of [-1,1]){const x=w.off+s*(HOUSE_WINDOW_HALF_W+.024+t);frame.push([{off:x,z:t},{off:x,z:H-t}])}
      for(const [p0,p1] of frame)member(g,at,o,ground,p0,p1);
      close(g);
      for(const w of plan.windows){const c=at(w.off);piece(m,'windowCottage',{x:c.x,y:c.y,z:ground+w.z},tk,o,{},pal)}
    }
    roofPiece(m,house,part,pal,'roofThatch',1);
  }
  // A kit window at a world point on a wall with outward normal n, sized to the plan's half width
  // and height (turret and dormer windows are smaller than the kit's nominal casement).
  function windowAt(m,pal,p,z,n,hw,hh,push=0){
    const tk={x:n.y,y:-n.x};   // turns +x into +y = n
    piece(m,'windowUpper',{x:p.x+n.x*push,y:p.y+n.y*push,z},tk,n,{sx:hw/HOUSE_WINDOW_HALF_W,sz:hh/HOUSE_WINDOW_HALF_H},pal);
  }
  // A timber member between two world points {p,z} on a wall with outward normal n.
  function memberWorld(g,a,b,n,ground,push){
    const dx=b.p.x-a.p.x,dy=b.p.y-a.p.y,dz=b.z-a.z;
    // In-plane perpendicular: d x n (n horizontal), HOUSE_TIMBER_W wide.
    let qx=dy*0-dz*n.y,qy=dz*n.x-dx*0,qz=dx*n.y-dy*n.x;const ql=Math.hypot(qx,qy,qz)||1,w=HOUSE_TIMBER_W/2;qx*=w/ql;qy*=w/ql;qz*=w/ql;
    g.m.stats.members=(g.m.stats.members||0)+1;
    const P=(q,s,d)=>[q.p.x+n.x*(push+d)+qx*s,q.p.y+n.y*(push+d)+qy*s,ground+q.z+qz*s];
    const A=[P(a,1,0),P(b,1,0),P(b,-1,0),P(a,-1,0)],B=[P(a,1,TIMBER_OUT),P(b,1,TIMBER_OUT),P(b,-1,TIMBER_OUT),P(a,-1,TIMBER_OUT)];
    poly(g,B,tint(TIMBER));
    for(let i=0;i<4;i++){const j=(i+1)%4;poly(g,[A[i],A[j],B[j],B[i]],tint(SOFFIT))}
  }
  // L4 corner turret: stone below the floor break, timbered plaster above (houseTurretFacade frame
  // and windows), the kit's conical or pyramidal roof with its finial.
  function turretPart(m,house,part,pal){
    const ground=terrainElevation(part.center),P=part.points,round=part.type==='round';
    for(const edge of edgesOf(P)){
      // A round turret in one tone (the light shades its facets); the square one alternates.
      const a=edge.a,b=edge.b,k=round?0:edge.index%2,g=group(m);
      poly(g,[[a.x,a.y,ground],[b.x,b.y,ground],[b.x,b.y,ground+part.floorZ],[a.x,a.y,ground+part.floorZ]],tint(STONE[k]));
      poly(g,[[a.x,a.y,ground+part.floorZ],[b.x,b.y,ground+part.floorZ],[b.x,b.y,ground+part.bodyH],[a.x,a.y,ground+part.bodyH]],tint(PLASTER[k]));
      close(g);
    }
    const plan=houseTurretFacade(part),g=group(m,0,'beam');
    for(const b of plan.beams)memberWorld(g,b.a,b.b,b.normal,ground,.004);
    close(g);
    for(const w of plan.windows)windowAt(m,pal,w.p,ground+w.z,w.normal,w.hw,w.hh,.006);
    const a=part.angle||0,t={x:Math.cos(a),y:Math.sin(a)},n={x:-t.y,y:t.x};
    // As drawHouseTurretRoof: the eaves overhang the turret by a fifth (round) or 18% (square).
    const s=round?part.r*1.2:part.size/2*1.18;
    piece(m,round?'turretRoofRound':'turretRoofSquare',{x:part.center.x,y:part.center.y,z:ground+part.bodyH},t,n,
      {sx:s,sy:s,sz:part.roofH-part.bodyH,tag:'roof'},pal);
  }
  // L4 dormers (urbanHouseDormers): cream front and cheeks, slate gable roof, a kit casement.
  function dormers(m,entry,pal){
    const P=k=>pal[DATA().paletteKeys.indexOf(k)];
    const col={front:tint(PLASTER[0]),cheek:tint(PLASTER[1]),gable:tint(GABLE),roofA:P('roofSlate'),roofB:P('roofSlateDark')};
    for(const d of entry.dormers||[]){
      const ground=terrainElevation(d.partCenter),g=group(m,0,'roof');
      for(const f of d.faces)poly(g,f.pts.map(v=>[v.p.x,v.p.y,ground+v.z]),col[f.kind]);
      close(g);
      m.stats.dormer=(m.stats.dormer||0)+1;
      windowAt(m,pal,d.window.p,ground+d.window.z,d.window.normal,d.window.hw,d.window.hh,.004);
    }
  }
  // ---------- residential archetypes L1–L4 × D1–D3 as rules (settlement-house-archetypes.js)
  // The archetype does not replace the plan: every body of the lot's own procedural plan
  // (urbanHouseGeometry: size, rows, wings, turrets) is dressed by the archetype's rules —
  // wall style, storeys, jetties, party walls, window spacing, roof, shop front, chimney.
  // Only houses carrying `archetype` (Asset Lab specs, previews) are ruled: in-game houses keep
  // the houseLevel dressing below until the residential rebuild wires socialTier + densityLevel.
  const ARCH=()=>window.ConquerHouseArchetypes;
  const ARCH_JETTY=.07,ARCH_PLASTER_ALT=['#d9b98c','#c19f74'];
  // Local frame of a rectangular plan part: x along its first edge, centred on the part.
  function partFrame(part){
    const P=part.points,a=Math.atan2(P[1].y-P[0].y,P[1].x-P[0].x),c=Math.cos(a),s=Math.sin(a),o=part.center;
    return{a,w:dist(P[0],P[1]),d:dist(P[1],P[2]),P:(lx,ly)=>({x:o.x+lx*c-ly*s,y:o.y+lx*s+ly*c})};
  }
  function archJetty(b,f){
    if(!b.jetty||f===0)return 0;
    return ARCH_JETTY*(b.jetty==='stepped'?f:1);
  }
  // Footprint of storey f: the two long faces (local ±y) push out by the jetty.
  function archFootprint(F,b,e){
    return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([sx,sy])=>F.P(sx*b.w/2,sy*(b.d/2+e)));
  }
  function archStoneFloors(b){return b.style==='stone'?99:b.style==='stoneTown'?2:b.style==='town'?1:0}
  function archTimbered(b,f){return b.style==='daub'||(b.style!=='stone'&&f>=archStoneFloors(b))}
  function archWallColour(b,f){
    if(b.style==='daub')return DAUB;
    if(f<archStoneFloors(b))return STONE;
    return b.plasterAlt&&f%2===0?ARCH_PLASTER_ALT:PLASTER;
  }
  function archBody(m,F,b,pal,stats){
    const H=b.floors.reduce((s,h)=>s+h,0),nf=b.floors.length,center=F.P(0,0),ground=terrainElevation(center),top=ground+H;
    const ridgeA=F.a+(b.ridge==='y'?Math.PI/2:0),rd={x:Math.cos(ridgeA),y:Math.sin(ridgeA)},rn={x:-rd.y,y:rd.x};
    const jet=f=>archJetty(b,f),eTop=jet(nf-1);
    const rw=b.ridge==='y'?b.d+2*eTop:b.w,span=b.ridge==='y'?b.w:b.d+2*eTop;
    const rise=b.roof==='thatch'?Math.min(.55,span*.6):HOUSE_ROOF_PITCH*span/2;
    const party=new Set(b.party||[]),xs={x:Math.cos(F.a),y:Math.sin(F.a)};
    const step=b.winStep||.5,t=HOUSE_TIMBER_W/2,blindOf=side=>(side>.9&&party.has('+x'))||(side<-.9&&party.has('-x'));
    let z=0;
    for(let f=0;f<nf;f++){
      const h=b.floors[f],e=jet(f),eBelow=f?jet(f-1):0,P=archFootprint(F,b,e),timbered=archTimbered(b,f);
      const small=h<.6,hw=small?.06:HOUSE_WINDOW_HALF_W,hh=small?.1:HOUSE_WINDOW_HALF_H;
      const wz=z+(f===0?Math.min(.42,h*.55):h*.5);
      for(const edge of edgesOf(P)){
        const {o,L,at,tk}=wallFrame(edge,center),half=L/2,side=o.x*xs.x+o.y*xs.y,blind=blindOf(side);
        const ed={x:(edge.b.x-edge.a.x)/(L||1),y:(edge.b.y-edge.a.y)/(L||1)},mid=at(0);
        const g=group(m);
        poly(g,[[edge.a.x,edge.a.y,ground+z],[edge.b.x,edge.b.y,ground+z],[edge.b.x,edge.b.y,ground+z+h],[edge.a.x,edge.a.y,ground+z+h]],
          tint(blind?STONE[edge.index%2]:archWallColour(b,f)[edge.index%2]));
        close(g);
        // Jetty: soffit under the overhang and the joist ends carrying it.
        if(e>eBelow+1e-6&&Math.abs(side)<.1){
          const d=e-eBelow,s=group(m);
          const a0={x:edge.a.x-o.x*d,y:edge.a.y-o.y*d},b0={x:edge.b.x-o.x*d,y:edge.b.y-o.y*d};
          poly(s,[[a0.x,a0.y,ground+z],[b0.x,b0.y,ground+z],[edge.b.x,edge.b.y,ground+z],[edge.a.x,edge.a.y,ground+z]],tint(SOFFIT));close(s);
          const count=Math.max(2,Math.round(L/JOIST_STEP));
          for(let i=0;i<count;i++){const c=at(-half+L*(i+.5)/count);
            piece(m,'joist',{x:c.x-o.x*d,y:c.y-o.y*d,z:ground+z-JOIST_H},tk,o,{sy:d/.07},pal);stats.joists++}
        }
        // The plan's door (houseDoorInfo) lands on the ground-floor wall it stands against.
        const doorOffs=f===0?(b.doors||[]).filter(p=>Math.abs((p.x-mid.x)*o.x+(p.y-mid.y)*o.y)<.12)
          .map(p=>(p.x-mid.x)*ed.x+(p.y-mid.y)*ed.y).filter(off=>Math.abs(off)<half):[];
        const shop=b.shopFront&&doorOffs.length>0;
        // Windows: spacing by density, none on party walls, clear of the door.
        const n=blind||h<.45?0:Math.max(1,Math.min(b.winMax||9,Math.floor(L/step)));
        const offs=[];
        for(let i=0;i<n;i++){const off=-half+L*(i+.5)/n;
          if(doorOffs.some(d=>Math.abs(d-off)<HOUSE_WINDOW_HALF_W*(shop?1.9:1)+.16))continue;
          if(Math.abs(off)>half-hw-.05)continue;offs.push(off)}
        const frame=[],beams=group(m,0,'beam');
        for(const off of offs){
          const c=at(off);stats.windows++;
          if(b.style==='daub')piece(m,'windowCottage',{x:c.x,y:c.y,z:ground+wz},tk,o,{},pal);
          else if(f===0&&!small)piece(m,'windowGround',{x:c.x,y:c.y,z:ground+wz},tk,o,{sx:shop?1.9:1},pal);
          else windowAt(m,pal,c,ground+wz,o,hw,hh,.004);
          if(timbered)for(const s of [-1,1]){const x=off+s*(hw+HOUSE_TIMBER_W*.9);frame.push([{off:x,z:z+t},{off:x,z:z+h-t}])}
        }
        if(timbered&&!blind){
          frame.push([{off:-half,z:z+t},{off:half,z:z+t}],[{off:-half,z:z+h-t},{off:half,z:z+h-t}],
            [{off:-half+t,z:z+t},{off:-half+t,z:z+h-t}],[{off:half-t,z:z+t},{off:half-t,z:z+h-t}]);
          if(!offs.length&&L>.4)frame.push([{off:-half+t,z:z+t*2},{off:0,z:z+h-t*2}],[{off:half-t,z:z+t*2},{off:0,z:z+h-t*2}]);
        }
        for(const [p0,p1] of frame)member(beams,at,o,ground,p0,p1);
        stats.members+=frame.length;close(beams);
        for(const d of doorOffs){const c=at(d);stats.doors++;
          piece(m,b.style==='daub'?'doorCottage':'door',{x:c.x,y:c.y,z:ground},tk,o,{},pal)}
        if(f===0&&b.chimney==='side'&&side<-.9){
          piece(m,'chimneySide',{x:mid.x,y:mid.y,z:ground},{x:o.y,y:-o.x},o,{sz:(H+rise*.8)/CHIMNEY_SIDE_H},pal);stats.chimneys++}
      }
      z+=h;
    }
    // Gable infill on the top storey's ends (stone on party walls), then the roof.
    for(const edge of edgesOf(archFootprint(F,b,eTop))){
      const L=dist(edge.a,edge.b)||1,ed={x:(edge.b.x-edge.a.x)/L,y:(edge.b.y-edge.a.y)/L};
      if(Math.abs(ed.x*rd.x+ed.y*rd.y)>=.3)continue;
      const mid={x:(edge.a.x+edge.b.x)/2,y:(edge.a.y+edge.b.y)/2},gg=group(m,0,'gable'),o=outward(edge,center);
      const c=b.style==='daub'?DAUB[0]:b.style==='stone'||blindOf(o.x*xs.x+o.y*xs.y)?STONE[0]:GABLE;
      poly(gg,[[edge.a.x,edge.a.y,top],[edge.b.x,edge.b.y,top],[mid.x,mid.y,top+rise]],tint(c));close(gg);
    }
    piece(m,b.roof==='thatch'?'roofThatch':'roof',{x:center.x,y:center.y,z:top},rd,rn,
      {sx:rw,sy:span,sz:rise/(b.roof==='thatch'?1:HOUSE_ROOF_PITCH*.5),tag:'roof'},pal);
    if(b.chimney==='ridge'){
      const c={x:center.x+rd.x*rw*.28,y:center.y+rd.y*rw*.28},z0=top+rise*.45,z1=top+rise+(b.chimneyTall?.38:.22);
      piece(m,'chimney',{x:c.x,y:c.y,z:z0},rd,rn,{sz:(z1-z0)/CHIMNEY_H,tag:'roof'},pal);stats.chimneys++;
    }
    return top+rise;
  }
  // One ruled house: the plan's bodies dressed by the archetype, the plan's turrets kept.
  function buildArchetype(house,entry,arch){
    const m=meshOut(),pal=kitPalette(),R=arch.rules,door=houseDoorInfo(house);
    const stats={bodies:0,windows:0,doors:0,chimneys:0,members:0,joists:0,turrets:0};
    const bodies=entry.parts.filter(p=>p.kind==='body'&&p.points?.length===4);
    // The main body is the largest; wings take one storey less (never below one) and no party walls.
    const main=bodies.reduce((a,p)=>!a||p.w*p.h>a.w*a.h?p:a,null);
    for(const part of entry.parts){
      if(part.kind==='turret'){turretPart(m,house,part,pal);stats.turrets++;continue}
      if(part.kind!=='body'||part.points?.length!==4)continue;
      const F=partFrame(part),isMain=part===main;
      const ra=Number.isFinite(part.roofAngle)?part.roofAngle:(house.angle||0)+(part.roofTurn||0);
      const floors=isMain||R.floors.length<2?R.floors:R.floors.slice(0,R.floors.length-1);
      archBody(m,F,{w:F.w,d:F.d,floors,style:R.style,roof:R.roof,ridge:Math.abs(Math.cos(ra-F.a))>.7?'x':'y',
        jetty:R.jetty,party:isMain?R.party:null,winStep:R.winStep,winMax:R.winMax,plasterAlt:R.plasterAlt,
        shopFront:R.shopFront,chimney:isMain?R.chimney:null,chimneyTall:R.chimneyTall,doors:[door.surface]},pal,stats);
      stats.bodies++;
    }
    // L4 dormers sit on the plan's roofs: kept only while the ruled storeys keep the plan's height.
    if(main&&Math.abs(R.floors.reduce((s,h)=>s+h,0)-main.bodyH)<.02)dormers(m,entry,pal);
    m.archetype={key:arch.key,tier:arch.tier,density:arch.density,label:arch.label,...stats};
    return m;
  }
  // ---------- one house
  function build(house,entry){
    const m=meshOut(),pal=kitPalette(),jetty=houseJetty(house),cottage=houseLevel(house)===1;
    for(const part of entry.parts){
      if(part.kind==='turret'){turretPart(m,house,part,pal);continue}
      if(part.kind!=='body')continue;
      if(cottage){cottagePart(m,house,part,pal);continue}
      const ground=terrainElevation(part.center),bodyH=part.bodyH,fb=houseFloorBreak(bodyH),top=ground+bodyH;
      const P=part.points,B=part.basePoints||P,n=P.length;
      // Stone ground floor on the recessed base, plastered timbered floor above, jetty soffits.
      for(const edge of edgesOf(B)){
        const g=group(m);
        poly(g,[[edge.a.x,edge.a.y,ground],[edge.b.x,edge.b.y,ground],[edge.b.x,edge.b.y,ground+fb],[edge.a.x,edge.a.y,ground+fb]],tint(STONE[edge.index%2]));close(g);
      }
      for(const edge of edgesOf(P)){
        const g=group(m);
        poly(g,[[edge.a.x,edge.a.y,ground+fb],[edge.b.x,edge.b.y,ground+fb],[edge.b.x,edge.b.y,top],[edge.a.x,edge.a.y,top]],tint(PLASTER[edge.index%2]));close(g);
        if(part.basePoints&&(edge.index===0||edge.index===2)){
          const ba=B[edge.index],bb=B[(edge.index+1)%n],s=group(m);
          poly(s,[[edge.a.x,edge.a.y,ground+fb],[edge.b.x,edge.b.y,ground+fb],[bb.x,bb.y,ground+fb],[ba.x,ba.y,ground+fb]],tint(SOFFIT));close(s);
        }
      }
      // Gable infill (the two triangles of urbanHouseFaces) under the kit roof.
      const faces=urbanHouseFaces(house,part);
      for(const f of [faces[n+2],faces[n+3]]){const g=group(m,0,'gable');poly(g,f.map(v=>[v.p.x,v.p.y,v.z]),tint(GABLE));close(g)}
      // Timber frame and windows on every wall (houseFacadePlan), the jetty joists under the overhang.
      for(const edge of edgesOf(P)){
        const o=outward(edge,part.center),L=dist(edge.a,edge.b)||1,ux=(edge.b.x-edge.a.x)/L,uy=(edge.b.y-edge.a.y)/L;
        const mx=(edge.a.x+edge.b.x)/2,my=(edge.a.y+edge.b.y)/2,at=off=>({x:mx+ux*off,y:my+uy*off}),t={x:ux,y:uy};
        // Kit pieces face out along +y: the tangent must turn +x into +y = o.
        const tk=ux*o.y-uy*o.x>0?t:{x:-ux,y:-uy};
        const plan=houseFacadePlan(house,part,edge),g=group(m,0,'beam');
        for(const [p0,p1] of plan.beams)member(g,at,o,ground,p0,p1);
        close(g);
        const recess=part.basePoints&&(edge.index===0||edge.index===2)?jetty:0;
        for(const w of plan.windows){
          const ground_=w.z<fb,k=ground_?recess:0,c=at(w.off);
          piece(m,ground_?'windowGround':'windowUpper',{x:c.x-o.x*k,y:c.y-o.y*k,z:ground+w.z},tk,o,{},pal);
        }
        if(recess){
          const doors=houseDoors(house),count=Math.max(2,Math.round(L/JOIST_STEP));
          for(let i=0;i<count;i++){
            const off=-L/2+L*(i+.5)/count,c=at(off),p={x:c.x-o.x*recess,y:c.y-o.y*recess};
            if(doors.some(door=>Math.hypot(p.x-(door.surface.x-door.normal.x*jetty),p.y-(door.surface.y-door.normal.y*jetty))<DOOR_HW+.07))continue;
            piece(m,'joist',{x:p.x,y:p.y,z:ground+fb-JOIST_H},tk,o,{sy:recess/.07},pal);
          }
        }
      }
      // A wing capped below the main ridge keeps its span and lowers its rise.
      roofPiece(m,house,part,pal,'roof',HOUSE_ROOF_PITCH*.5);
    }
    // The door (houseDoorInfo) in the recessed ground floor (the cottage has no jetty).
    // One per dwelling on a merged lot's row (houseDoors).
    const hw=Math.min(.08,(Number(house.w)||1.5)*.0533);
    for(const d of houseDoors(house)){
      const dp={x:d.surface.x-d.normal.x*jetty,y:d.surface.y-d.normal.y*jetty,z:terrainElevation(d.surface)};
      const dt=d.tangent.x*d.normal.y-d.tangent.y*d.normal.x>0?d.tangent:{x:-d.tangent.x,y:-d.tangent.y};
      piece(m,cottage?'doorCottage':'door',dp,dt,d.normal,{sx:hw/DOOR_HW},pal);
    }
    dormers(m,entry,pal);
    // Chimneys where chimneySpecs puts them; the L1 stack stands against its gable wall, rising
    // with the walls on a construction site.
    for(const c of chimneySpecs(house)){
      const g=terrainElevation(c.center),a=c.angle||0;
      if(c.side){
        const n=c.normal;
        piece(m,'chimneySide',{x:c.wall.x,y:c.wall.y,z:g+c.z0},{x:n.y,y:-n.x},n,{sz:(c.z1-c.z0)/CHIMNEY_SIDE_H},pal);
        continue;
      }
      piece(m,'chimney',{x:c.center.x,y:c.center.y,z:g+c.z0},{x:Math.cos(a),y:Math.sin(a)},{x:-Math.sin(a),y:Math.cos(a)},{sz:(c.z1-c.z0)/CHIMNEY_H,tag:'roof'},pal);
    }
    return m;
  }
  const cache=new Map();
  function geometry(house){
    const entry=urbanHouseGeometry().find(e=>e.house.id===house.id);if(!entry)return null;
    const urban=typeof urbanRevision!=='undefined'?urbanRevision:0;
    const key=[house.x,house.y,house.angle||0,house.w,house.h,house.doorSide,urban,State.season,State.visualPalette,State.stonePaletteId,
      typeof masonryMaterial==='function'?masonryMaterial(house):'stone',!!DATA(),house.archetype||'',house.mergedLot?'merged':''].join('|');
    const hit=cache.get(house.id);if(hit&&hit.key===key)return hit.mesh;
    const arch=house.archetype&&ARCH()?.byKey?.(house.archetype);
    const mesh=withStructureVisualMaterial(house,()=>arch?buildArchetype(house,entry,arch):build(house,entry));
    cache.set(house.id,{key,mesh});if(cache.size>2048)cache.clear();
    return mesh;
  }
  // WebGL: fixed-light shaded colours into a world3d mesh builder.
  function addToBuilder(m,house){
    if(!handles(house))return false;
    const mesh=geometry(house);if(!mesh)return false;
    // Shades are worked out once per cached mesh (ConquerMesh3D.shadedHexes), not per rebuild.
    const p=mesh.pos,M=window.ConquerMesh3D,shades=M.shadedHexes?.(mesh);
    for(let t=0;t<mesh.col.length;t++){
      const o=t*9;
      m.face([{x:p[o],y:p[o+1],z:p[o+2]},{x:p[o+3],y:p[o+4],z:p[o+5]},{x:p[o+6],y:p[o+7],z:p[o+8]}],shades?shades[t]:M.shadedHex(mesh,t));
    }
    return true;
  }
  // Interleaved x,y,z,r,g,b triangles (Asset Lab), base colours: the Lab shades faces itself.
  function worldTriangles(house){
    const mesh=handles(house)&&geometry(house);if(!mesh)return new Float32Array(0);
    const out=[],rgb=hex=>{const h=hex.replace('#','');return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255)};
    for(let t=0;t<mesh.col.length;t++){const c=rgb(mesh.col[t]);for(let k=0;k<3;k++)out.push(mesh.pos[t*9+k*3],mesh.pos[t*9+k*3+1],mesh.pos[t*9+k*3+2],c[0],c[1],c[2])}
    return new Float32Array(out);
  }
  window.ConquerHouse3D={handles,parts,geometry,addToBuilder,worldTriangles,clear:()=>cache.clear()};
})();
