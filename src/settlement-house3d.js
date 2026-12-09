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
    if(s?.type==='house'&&s.archetype)return !!window.ConquerHouseArchetypes?.ARCHETYPES?.[s.archetype]&&!!DATA()&&!!window.ConquerMesh3D;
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
  // ---------- residential archetypes L1–L4 × D1–D3 (settlement-house-archetypes.js)
  // Bodies in house-local units dressed with the same kit: storeys of daub, stone or a stone ground
  // floor under timbered plaster, kit windows per storey, gable infill, kit roofs, doors, chimneys.
  // Only Asset Lab specs carry `archetype`: in-game houses keep the houseLevel plans below.
  const ARCH=()=>window.ConquerHouseArchetypes;
  const ARCH_WALL_H=.55,ARCH_WALL_T=.12;
  function archFrame(house){
    const a=house.angle||0,c=Math.cos(a),s=Math.sin(a),hx=Number(house.x)||0,hy=Number(house.y)||0;
    return{a,front:{x:-s,y:c},P:(lx,ly)=>({x:hx+lx*c-ly*s,y:hy+lx*s+ly*c})};
  }
  // A courtyard wall segment: a stone box ARCH_WALL_T thick.
  function archBox(m,a,b,z0,z1,t,col){
    const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1,nx=-dy/L*t/2,ny=dx/L*t/2;
    const q=[{x:a.x+nx,y:a.y+ny},{x:b.x+nx,y:b.y+ny},{x:b.x-nx,y:b.y-ny},{x:a.x-nx,y:a.y-ny}];
    const ground=terrainElevation({x:(a.x+b.x)/2,y:(a.y+b.y)/2}),g=group(m);
    for(let i=0;i<4;i++){const p=q[i],r=q[(i+1)%4];poly(g,[[p.x,p.y,ground+z0],[r.x,r.y,ground+z0],[r.x,r.y,ground+z1],[p.x,p.y,ground+z1]],tint(col[i%2]))}
    poly(g,q.map(p=>[p.x,p.y,ground+z1]),tint(col[1]));close(g);
  }
  // Density dresses the same bodies differently (HOUSE-ARCH-02):
  // D1 sparse windows on low bodies; D2 one jettied storey; D3 every upper storey jettied a step
  // further over the street and the yard, blind party walls on the sides, closer windows and
  // alternating plaster tones per storey.
  const ARCH_JETTY=.07,ARCH_WIN_STEP={1:.7,2:.5,3:.38},ARCH_PLASTER_ALT=['#d9b98c','#c19f74'];
  function archJetty(b,density,f){
    if(!b.jetty||f===0)return 0;
    return ARCH_JETTY*(density>=3?f:1);
  }
  // Footprint corners of storey f: the long front (+y) and back (-y) faces push out by the jetty.
  function archFootprint(F,b,e){
    return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([sx,sy])=>F.P(b.x+sx*b.w/2,b.y+sy*(b.d/2+e)));
  }
  function archWallColour(b,density,f){
    if(b.style==='daub')return DAUB;
    if(b.style==='stone'||f===0)return STONE;
    return density>=3&&f%2===0?ARCH_PLASTER_ALT:PLASTER;
  }
  function archBody(m,F,b,pal,stats,density){
    const H=b.floors.reduce((s,h)=>s+h,0),round=!!b.round,nf=b.floors.length;
    const center=F.P(b.x,b.y),ground=terrainElevation(center),top=ground+H;
    const ridgeA=F.a+(b.ridge==='y'?Math.PI/2:0),rd={x:Math.cos(ridgeA),y:Math.sin(ridgeA)},rn={x:-rd.y,y:rd.x};
    const jet=f=>round?0:archJetty(b,density,f),eTop=jet(nf-1);
    const rw=round?0:(b.ridge==='y'?b.d+2*eTop:b.w),span=round?0:(b.ridge==='y'?b.w:b.d+2*eTop);
    const rise=b.roof==='thatch'?Math.min(.55,span*.6):b.roof==='pyramid'?b.w*.75:b.roof==='cone'?b.r*2.6:HOUSE_ROOF_PITCH*span/2;
    const doors=[b.door,b.door2].filter(Boolean).map(d=>F.P(b.x+d.at,b.y+b.d/2));
    const party=new Set(b.party||(density>=3&&b.jetty?['-x','+x']:[]));
    const xs={x:Math.cos(F.a),y:Math.sin(F.a)};
    const step=ARCH_WIN_STEP[density]||.5,t=HOUSE_TIMBER_W/2;
    let z=0;
    for(let f=0;f<nf;f++){
      const h=b.floors[f],e=jet(f),eBelow=f?jet(f-1):0;
      const P=round?Array.from({length:10},(_,i)=>{const a=i/10*Math.PI*2;return F.P(b.x+Math.cos(a)*b.r,b.y+Math.sin(a)*b.r)}):archFootprint(F,b,e);
      const timbered=b.style==='daub'||(b.style==='town'&&f>0);
      const small=h<.6,hw=small?.06:HOUSE_WINDOW_HALF_W,hh=small?.1:HOUSE_WINDOW_HALF_H;
      const wz=z+(f===0?Math.min(.42,h*.55):h*.5);
      for(const edge of edgesOf(P)){
        const {o,L,at,tk}=wallFrame(edge,center),half=L/2;
        const side=o.x*xs.x+o.y*xs.y,isFront=!round&&o.x*F.front.x+o.y*F.front.y>.9;
        const blind=!round&&((side>.9&&party.has('+x'))||(side<-.9&&party.has('-x')));
        const col=archWallColour(b,density,f)[round?0:edge.index%2],g=group(m);
        poly(g,[[edge.a.x,edge.a.y,ground+z],[edge.b.x,edge.b.y,ground+z],[edge.b.x,edge.b.y,ground+z+h],[edge.a.x,edge.a.y,ground+z+h]],tint(blind?STONE[edge.index%2]:col));
        close(g);
        // Jetty: soffit under the overhang and the joist ends carrying it.
        if(!round&&e>eBelow+1e-6&&Math.abs(side)<.1){
          const d=e-eBelow,s=group(m);
          const a0={x:edge.a.x-o.x*d,y:edge.a.y-o.y*d},b0={x:edge.b.x-o.x*d,y:edge.b.y-o.y*d};
          poly(s,[[a0.x,a0.y,ground+z],[b0.x,b0.y,ground+z],[edge.b.x,edge.b.y,ground+z],[edge.a.x,edge.a.y,ground+z]],tint(SOFFIT));close(s);
          const count=Math.max(2,Math.round(L/JOIST_STEP));
          for(let i=0;i<count;i++){const c=at(-half+L*(i+.5)/count);
            piece(m,'joist',{x:c.x-o.x*d,y:c.y-o.y*d,z:ground+z-JOIST_H},tk,o,{sy:d/.07},pal);stats.joists++}
        }
        const doorOffs=f===0&&isFront?doors.map(p=>{const mid=at(0),ed={x:(edge.b.x-edge.a.x)/(L||1),y:(edge.b.y-edge.a.y)/(L||1)};return(p.x-mid.x)*ed.x+(p.y-mid.y)*ed.y}):[];
        // Windows: spacing by density, none on party walls, clear of the doors.
        const n=blind?0:round?(edge.index%3===f%3?1:0):h<.45?0:Math.max(1,Math.min(density===1?2:9,Math.floor(L/step)));
        const offs=[];
        for(let i=0;i<n;i++){const off=round?0:-half+L*(i+.5)/n;
          if(doorOffs.some(d=>Math.abs(d-off)<HOUSE_WINDOW_HALF_W+.16))continue;
          if(!round&&Math.abs(off)>half-hw-.05)continue;offs.push(off)}
        const frame=[],beams=group(m,0,'beam');
        for(const off of offs){
          const c=at(off);stats.windows++;
          if(b.style==='daub')piece(m,'windowCottage',{x:c.x,y:c.y,z:ground+wz},tk,o,{},pal);
          else if(f===0&&!small)piece(m,'windowGround',{x:c.x,y:c.y,z:ground+wz},tk,o,{sx:b.shopFront&&isFront?1.9:1},pal);
          else windowAt(m,pal,c,ground+wz,o,hw,hh,.004);
          if(timbered&&!round)for(const s of [-1,1]){const x=off+s*(hw+HOUSE_TIMBER_W*.9);frame.push([{off:x,z:z+t},{off:x,z:z+h-t}])}
        }
        if(timbered&&!round&&!blind){
          frame.push([{off:-half,z:z+t},{off:half,z:z+t}],[{off:-half,z:z+h-t},{off:half,z:z+h-t}],
            [{off:-half+t,z:z+t},{off:-half+t,z:z+h-t}],[{off:half-t,z:z+t},{off:half-t,z:z+h-t}]);
          if(!offs.length&&L>.4)frame.push([{off:-half+t,z:z+t*2},{off:0,z:z+h-t*2}],[{off:half-t,z:z+t*2},{off:0,z:z+h-t*2}]);
        }
        for(const [p0,p1] of frame)member(beams,at,o,ground,p0,p1);
        stats.members+=frame.length;close(beams);
        for(const d of doorOffs){const c=at(d);stats.doors++;
          piece(m,b.style==='daub'?'doorCottage':'door',{x:c.x,y:c.y,z:ground},tk,o,{},pal)}
        if(f===0&&b.chimney==='side'&&side<-.9)
          {const c=at(0);piece(m,'chimneySide',{x:c.x,y:c.y,z:ground},{x:o.y,y:-o.x},o,{sz:(H+rise*.8)/CHIMNEY_SIDE_H},pal);stats.chimneys++}
      }
      z+=h;
    }
    // Gable infill on the top storey's ends, then the roof.
    if(!round&&b.roof!=='pyramid'){
      const P=archFootprint(F,b,eTop);
      for(const edge of edgesOf(P)){
        const L=dist(edge.a,edge.b)||1,ed={x:(edge.b.x-edge.a.x)/L,y:(edge.b.y-edge.a.y)/L};
        if(Math.abs(ed.x*rd.x+ed.y*rd.y)>=.3)continue;
        const mid={x:(edge.a.x+edge.b.x)/2,y:(edge.a.y+edge.b.y)/2},gg=group(m,0,'gable');
        const o=outward(edge,center),side=o.x*xs.x+o.y*xs.y,blind=(side>.9&&party.has('+x'))||(side<-.9&&party.has('-x'));
        const c=b.style==='daub'?DAUB[0]:b.style==='stone'||blind?STONE[0]:GABLE;
        poly(gg,[[edge.a.x,edge.a.y,top],[edge.b.x,edge.b.y,top],[mid.x,mid.y,top+rise]],tint(c));close(gg);
      }
    }
    if(round)piece(m,'turretRoofRound',{x:center.x,y:center.y,z:top},rd,rn,{sx:b.r*1.2,sy:b.r*1.2,sz:rise,tag:'roof'},pal);
    else if(b.roof==='pyramid')piece(m,'turretRoofSquare',{x:center.x,y:center.y,z:top},rd,rn,{sx:b.w/2*1.18,sy:b.d/2*1.18,sz:rise,tag:'roof'},pal);
    else piece(m,b.roof==='thatch'?'roofThatch':'roof',{x:center.x,y:center.y,z:top},rd,rn,
      {sx:rw,sy:span,sz:rise/(b.roof==='thatch'?1:HOUSE_ROOF_PITCH*.5),tag:'roof'},pal);
    if(b.chimney==='ridge'){
      // Dense lots vent above their neighbours: taller stacks in D3.
      const c={x:center.x+rd.x*rw*.28,y:center.y+rd.y*rw*.28},z0=top+rise*.45,z1=top+rise+(density>=3?.38:.22);
      piece(m,'chimney',{x:c.x,y:c.y,z:z0},rd,rn,{sz:(z1-z0)/CHIMNEY_H,tag:'roof'},pal);stats.chimneys++;
    }
  }
  function buildArchetype(house,arch){
    const m=meshOut(),pal=kitPalette(),F=archFrame(house);
    const stats={bodies:0,windows:0,doors:0,chimneys:0,members:0,walls:0,joists:0};
    for(const b of arch.bodies){archBody(m,F,b,pal,stats,arch.density);stats.bodies++}
    for(const line of arch.walls||[])for(let i=0;i<line.length-1;i++){
      archBox(m,F.P(line[i].x,line[i].y),F.P(line[i+1].x,line[i+1].y),0,ARCH_WALL_H,ARCH_WALL_T,STONE);stats.walls++;
    }
    m.archetype={key:house.archetype,tier:arch.tier,density:arch.density,label:arch.label,...stats};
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
          const door=houseDoorInfo(house),count=Math.max(2,Math.round(L/JOIST_STEP));
          for(let i=0;i<count;i++){
            const off=-L/2+L*(i+.5)/count,c=at(off),p={x:c.x-o.x*recess,y:c.y-o.y*recess};
            if(Math.hypot(p.x-(door.surface.x-door.normal.x*jetty),p.y-(door.surface.y-door.normal.y*jetty))<DOOR_HW+.07)continue;
            piece(m,'joist',{x:p.x,y:p.y,z:ground+fb-JOIST_H},tk,o,{sy:recess/.07},pal);
          }
        }
      }
      // A wing capped below the main ridge keeps its span and lowers its rise.
      roofPiece(m,house,part,pal,'roof',HOUSE_ROOF_PITCH*.5);
    }
    // The door (houseDoorInfo) in the recessed ground floor (the cottage has no jetty).
    const d=houseDoorInfo(house),hw=Math.min(.08,(Number(house.w)||1.5)*.0533);
    const dp={x:d.surface.x-d.normal.x*jetty,y:d.surface.y-d.normal.y*jetty,z:terrainElevation(d.surface)};
    const dt=d.tangent.x*d.normal.y-d.tangent.y*d.normal.x>0?d.tangent:{x:-d.tangent.x,y:-d.tangent.y};
    piece(m,cottage?'doorCottage':'door',dp,dt,d.normal,{sx:hw/DOOR_HW},pal);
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
    if(house.archetype){
      const arch=ARCH()?.ARCHETYPES?.[house.archetype];if(!arch)return null;
      const key=['arch',house.archetype,house.x,house.y,house.angle||0,State.season,State.visualPalette,State.stonePaletteId,!!DATA()].join('|');
      const hit=cache.get(house.id);if(hit&&hit.key===key)return hit.mesh;
      const mesh=withStructureVisualMaterial(house,()=>buildArchetype(house,arch));
      cache.set(house.id,{key,mesh});return mesh;
    }
    const entry=urbanHouseGeometry().find(e=>e.house.id===house.id);if(!entry)return null;
    const urban=typeof urbanRevision!=='undefined'?urbanRevision:0;
    const key=[house.x,house.y,house.angle||0,house.w,house.h,house.doorSide,urban,State.season,State.visualPalette,State.stonePaletteId,
      typeof masonryMaterial==='function'?masonryMaterial(house):'stone',!!DATA()].join('|');
    const hit=cache.get(house.id);if(hit&&hit.key===key)return hit.mesh;
    const mesh=withStructureVisualMaterial(house,()=>build(house,entry));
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
