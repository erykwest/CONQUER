'use strict';
// CONQUER vehicles: the means of transport of the scale (D-CARGO-261221) that move
// themselves along the real road network (from economic-balances-animations): the
// porter with his back basket, one or two pack mules led by a muleteer, the cart, the
// ox wagon, the covered wagon of L2 families and the noble coach. Visual automation only:
// routing over completed road segments (Dijkstra), smoothed curves, speed that
// eases in, slows for bends and stops at the end, convoy spacing, drivers and
// walking escorts. Drawn ONLY in 2D: the modular wagon and the pack train of
// settlement-wagons.js, whose beasts are the approved 2D animals (ConquerAnimals.drawAnimal),
// and the game's own villager for drivers, muleteers and porters. No 3D meshes.
// No economic rule lives here: callers (ConquerConvoys, road-sign tests) own
// cargo, money and status. Classic script; routing and motion are pure.
(function(){
  // Economy vehicle kinds (ConquerCommerce.VEHICLES) -> chassis, team (animal: its species, horse
  // by default; string: a string of pack beasts drawn as one unit) and pace. views: the off-profile
  // view set built in Blender (src/assets/mounted-views.js 'vehicle:<views>'); without one the
  // vehicle shows its profile on every heading. The porter turns with the villager's own 8 views.
  // Speeds are QA pace in U per real second (a local test crosses the map in seconds); porter and
  // mule keep the cart's pace and the covered wagon the wagon's, as when they were drawn as those.
  const KINDS=Object.freeze({
    porter:{chassis:'porter',team:0,speed:6.8,gap:1.1,views:null},
    mule:{chassis:'pack',team:1,animal:'mule',string:2,speed:6.8,gap:3.4,views:null},
    cart:{chassis:'cart',team:1,speed:6.8,gap:1.7,views:'cart'},
    wagon:{chassis:'wagon',team:2,animal:'ox',speed:6.4,gap:2.2,views:null},
    coveredWagon:{chassis:'wagon',team:2,animal:'ox',covered:true,speed:6.4,gap:2.2,views:null},
    coach:{chassis:'carriage',team:2,speed:7.4,gap:2.3,views:'coach'}
  });
  // Mud and snow (settlement-weather.js): wheels bog down more in snow than porters and mules.
  const groundPace=k=>typeof weatherGroundFactor==='function'?weatherGroundFactor(k.chassis!=='porter'&&k.chassis!=='pack'):1;
  // Means of the scale that have no drawing of their own are shown with the nearest approved
  // vehicle (only the picture: the economy uses the real mean). Every land mean of D-CARGO-261221
  // is drawn now (21/12/2026); an unknown kind still falls back on the wagon.
  const DRAWN_AS=Object.freeze({});
  const drawnKind=k=>KINDS[k]?k:DRAWN_AS[k]||'wagon';
  const kindOf=k=>KINDS[drawnKind(k)];
  // How many units of the good fill one of the mean (weight and bulk), to size the visible load.
  const bedCapacity=(k,good)=>window.ConquerCommerce?.maxQtyFor?.(k,good)||({cart:40,porter:3,mule:12}[drawnKind(k)]||100);
  // What each good looks like in the bed (settlement-wagons.js cargo pieces).
  const CARGO=Object.freeze({food:'sack',wood:'logs',stone:'stone',clay:'stone',metal:'crate',equipment:'crate',luxury:'barrel'});
  const COATS=['brown','black','grey','white'];
  const ACCEL=4.5,BEND_LOOKAHEAD=2.2;

  // ---------- road graph and routing
  const key=p=>Math.round(p.x*20)+','+Math.round(p.y*20);
  function roads(){
    // Finished ramps are links of the network; stairways never are (settlement-slopeways.js).
    return(State.structures||[]).filter(s=>(s.type==='road'||s.type==='ramp')&&s.a&&s.b&&!s.destroyed&&
      !(typeof underConstruction==='function'&&underConstruction(s)));
  }
  let graphCache=null;
  function graph(){
    const list=roads(),sig=list.map(r=>key(r.a)+'>'+key(r.b)).join(';');
    if(graphCache&&graphCache.sig===sig)return graphCache;
    const nodes=new Map(),node=p=>{const k=key(p);if(!nodes.has(k))nodes.set(k,{k,x:p.x,y:p.y,adj:[]});return nodes.get(k)};
    const segs=[],link=(a,b)=>{const L=Math.hypot(b.x-a.x,b.y-a.y);if(L<1e-6)return;
      a.adj.push({to:b,len:L});b.adj.push({to:a,len:L});segs.push({a,b,len:L})};
    const ends=list.flatMap(r=>[r.a,r.b]);
    for(const r of list){
      // A spur may join a street mid-segment (T junction): split the street there.
      const cuts=ends.map(p=>({p,q:project(p,r.a,r.b)})).filter(({p,q})=>q.t>1e-3&&q.t<1-1e-3&&Math.hypot(q.x-p.x,q.y-p.y)<.06)
        .sort((u,v)=>u.q.t-v.q.t);
      let prev=node(r.a);
      for(const {p} of cuts){const n=node(p);if(n!==prev){link(prev,n);prev=n}}
      const last=node(r.b);if(last!==prev)link(prev,last);
    }
    graphCache={sig,nodes,segs};
    return graphCache;
  }
  function project(p,a,b){
    const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/L));
    return{x:a.x+dx*t,y:a.y+dy*t,t};
  }
  // Nearest point on the network: {seg, x, y, d}.
  function attach(g,p){
    let best=null;
    for(const s of g.segs){const q=project(p,s.a,s.b),d=Math.hypot(q.x-p.x,q.y-p.y);if(!best||d<best.d)best={seg:s,x:q.x,y:q.y,d}}
    return best;
  }
  // Shortest road path between two points (each snapped onto its nearest road).
  // Returns world points or null when the two points are not connected by road.
  function route(from,to){
    const g=graph();if(!g.segs.length)return null;
    const A=attach(g,from),B=attach(g,to);if(!A||!B)return null;
    if(A.seg===B.seg)return[{x:A.x,y:A.y},{x:B.x,y:B.y}];
    // Dijkstra from the two ends of A's segment (seeded with the partial lengths).
    const dist=new Map(),prev=new Map(),open=[];
    const seed=(n,d)=>{if(d<(dist.get(n)??Infinity)){dist.set(n,d);prev.set(n,null);open.push(n)}};
    seed(A.seg.a,Math.hypot(A.x-A.seg.a.x,A.y-A.seg.a.y));seed(A.seg.b,Math.hypot(A.x-A.seg.b.x,A.y-A.seg.b.y));
    const done=new Set();
    while(open.length){
      let bi=0;for(let i=1;i<open.length;i++)if(dist.get(open[i])<dist.get(open[bi]))bi=i;
      const n=open.splice(bi,1)[0];if(done.has(n))continue;done.add(n);
      for(const e of n.adj){const d=dist.get(n)+e.len;if(d<(dist.get(e.to)??Infinity)){dist.set(e.to,d);prev.set(e.to,n);open.push(e.to)}}
    }
    const ends=[[B.seg.a,Math.hypot(B.x-B.seg.a.x,B.y-B.seg.a.y)],[B.seg.b,Math.hypot(B.x-B.seg.b.x,B.y-B.seg.b.y)]]
      .filter(([n])=>dist.has(n)).sort((p,q)=>dist.get(p[0])+p[1]-(dist.get(q[0])+q[1]));
    if(!ends.length)return null;
    const chain=[];for(let n=ends[0][0];n;n=prev.get(n))chain.unshift({x:n.x,y:n.y});
    const pts=[{x:A.x,y:A.y},...chain,{x:B.x,y:B.y}];
    return pts.filter((p,i)=>i===0||Math.hypot(p.x-pts[i-1].x,p.y-pts[i-1].y)>.02);
  }
  // Round the corners (Chaikin, endpoints kept) so wagons swing through bends.
  function smooth(points,iterations=2){
    let pts=points;
    for(let k=0;k<iterations&&pts.length>2;k++){
      const out=[pts[0]];
      for(let i=0;i<pts.length-1;i++){
        const a=pts[i],b=pts[i+1],L=Math.hypot(b.x-a.x,b.y-a.y),c=Math.min(.25,.9/Math.max(L,1e-6));
        if(i>0)out.push({x:a.x+(b.x-a.x)*c,y:a.y+(b.y-a.y)*c});
        if(i<pts.length-2)out.push({x:b.x-(b.x-a.x)*c,y:b.y-(b.y-a.y)*c});
      }
      out.push(pts[pts.length-1]);pts=out;
    }
    return pts;
  }
  // ---------- paths
  function makePath(points){
    const cum=[0];for(let i=1;i<points.length;i++)cum.push(cum[i-1]+Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y));
    return{pts:points,cum,total:cum[cum.length-1]||0};
  }
  const pathCache=new WeakMap();
  function pathOf(points){let p=pathCache.get(points);if(!p){p=makePath(points);pathCache.set(points,p)}return p}
  function at(path,s){
    const {pts,cum}=path;s=Math.max(0,Math.min(path.total,s));
    let lo=0,hi=cum.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(cum[m]<=s)lo=m;else hi=m}
    const a=pts[lo],b=pts[Math.min(lo+1,pts.length-1)],L=cum[Math.min(lo+1,cum.length-1)]-cum[lo];
    const t=L>1e-9?(s-cum[lo])/L:0;
    return{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
  }
  function headingAt(path,s){
    const a=at(path,s-.3),b=at(path,s+.3);
    return Math.atan2(b.y-a.y,b.x-a.x);
  }
  // How sharp the road turns over the next stretch: 0 straight .. pi hairpin.
  function bendAhead(path,s){
    const h0=headingAt(path,s),h1=headingAt(path,s+BEND_LOOKAHEAD);
    return Math.abs(Math.atan2(Math.sin(h1-h0),Math.cos(h1-h0)));
  }
  // One motion step for a convoy record {distance,speed,vehicle} along points.
  // Eases in from standstill, slows for bends, brakes to stop exactly at the end.
  function advance(rec,points,dt){
    const path=pathOf(points),k=kindOf(rec.vehicle),s=Math.min(path.total,rec.distance||0);
    const bend=Math.max(.45,1-bendAhead(path,s)/1.7);
    const brake=Math.sqrt(Math.max(0,2*ACCEL*(path.total-s)));
    const target=Math.min(k.speed*bend*groundPace(k),brake+.35);
    const v=rec.speed||0,next=target>v?Math.min(target,v+ACCEL*dt):Math.max(target,v-ACCEL*1.6*dt);
    rec.speed=next;rec.distance=Math.min(path.total,s+next*dt);
    return rec.distance>=path.total-1e-6;
  }
  // ---------- appearance
  function cargoFor(good,qty,capacity,slots=6){
    if(!good)return[];
    const piece=CARGO[good]||'crate',n=Math.max(1,Math.min(piece==='logs'?4:slots,Math.ceil((qty||1)/(capacity||100)*slots)));
    return Array(n).fill(piece);
  }
  // Units drawn for a convoy of n vehicles: a string of pack beasts is one unit.
  const unitsOf=(k,n)=>{n=Math.max(1,Math.min(6,n||1));return k.string?Math.ceil(n/k.string):n};
  function specFor(c,i){
    const k=kindOf(c.vehicle),cap=bedCapacity(c.vehicle,c.good);
    const perVehicle=c.vehicles>1?Math.ceil((c.qty||0)/c.vehicles):(c.qty||0);
    const coat=COATS[(i*2+(c.seed||0))%COATS.length];
    // A string carries what is left of the convoy's beasts, up to k.string.
    const beasts=k.string?Math.max(1,Math.min(k.string,Math.max(1,Math.min(6,c.vehicles||1))-i*k.string)):k.team;
    const slots=k.chassis==='cart'?4:k.chassis==='porter'||k.chassis==='pack'?3:6;
    return{chassis:k.chassis,teamSpecies:k.animal||'horse',covered:!!k.covered,
      team:Array.from({length:beasts},(_,h)=>({coat:h?COATS[(i*2+1+(c.seed||0))%4]:coat})),
      cargo:c.emptyReturn||c.vehicle==='coach'||k.covered?[]:cargoFor(c.good,perVehicle,cap,slots)};
  }
  const ground=p=>typeof terrainElevation==='function'?terrainElevation(p):0;
  // Everything one convoy shows this frame: vehicles, drivers and escorts.
  // c: {id, vehicle, vehicles, good, qty, guards, livery, distance, speed, seed}
  function layout(c,points){
    const path=pathOf(points),k=kindOf(c.vehicle),out={vehicles:[],escorts:[]};
    // A stand-in picture (DRAWN_AS) is one vehicle; two mules are one string with its muleteer.
    const count=KINDS[c.vehicle]?unitsOf(k,c.vehicles):1,moving=(c.speed??1)>.05;
    for(let i=0;i<count;i++){
      const s=(c.distance||0)-i*k.gap;if(s<0)continue;          // still waiting at the start
      const p=at(path,s);
      out.vehicles.push({i,s,x:p.x,y:p.y,z:ground(p),heading:headingAt(path,s),moving,spec:specFor(c,i)});
    }
    // Escorts walk in pairs on both verges behind the last vehicle that has left.
    const tail=(c.distance||0)-(count-1)*k.gap-1.1;
    for(let i=0;i<Math.min(c.guards||0,8);i++){
      const s=tail-(i>>1)*.8;if(s<0)continue;
      const p=at(path,s),h=headingAt(path,s),side=i%2?-1:1;
      const q={x:p.x-Math.sin(h)*.48*side,y:p.y+Math.cos(h)*.48*side};
      out.escorts.push({i,x:q.x,y:q.y,z:ground(q),heading:h});
    }
    return out;
  }
  // Same on-screen size as livestock, knights and the messenger's 2D horse.
  const teamSize=()=>Math.max(1.5,(State.view.scale||1)*5.75);
  const DRIVER={kind:'peasant',role:'carter',age:'adult',sex:'male',colors:['#8a6a48','#5d4632'],hair:'#4a3626'};
  const COACHMAN={kind:'merchant',age:'adult',sex:'male',colors:['#3f4f6e','#c8a44a'],hair:'#2e2620'};
  // The L2 family's own man drives the covered wagon.
  const FAMILY={kind:'artisan',age:'adult',sex:'male',colors:['#6d7a4a','#8a6a48'],hair:'#5a4030'};
  const lookOf=vehicle=>vehicle==='coach'?COACHMAN:vehicle==='coveredWagon'?FAMILY:DRIVER;
  // Drivers sit at the front of the bed; the carter walks at the horse's head.
  function drawDriver(c,v){
    if(typeof drawVillagerFigureUnmasked!=='function')return;
    const cart=kindOf(c.vehicle).chassis==='cart',ahead=cart?.75:.32,side=cart?.24:0;
    const p={x:v.x+Math.cos(v.heading)*ahead-Math.sin(v.heading)*side,
      y:v.y+Math.sin(v.heading)*ahead+Math.cos(v.heading)*side};
    const lift=cart?(v.moving?Math.abs(Math.sin(v.s*5.2))*.035:0):.22;
    const dot={...lookOf(c.vehicle),
      id:c.workerId||((cart?'carter-':'driver-')+c.id+'-'+v.i),p};
    if(typeof withProjectionGroundZ==='function')withProjectionGroundZ(v.z+lift,()=>drawVillagerFigureUnmasked(dot));
    else drawVillagerFigureUnmasked(dot);
  }
  function drawEscort(c,e){
    if(typeof drawSoldierFigure!=='function')return;
    drawSoldierFigure({x:e.x,y:e.y},.1,'spearman','convoy-'+c.id+'-'+e.i,State.clock.day,c.livery||null);
  }
  // ---------- WebGL: the whole vehicle as one depth-tested card (D-046: still a 2D picture)
  // World3D figure() paints wagon, team and driver once per look and gait phase into the figure
  // atlas, then shows it as a camera-facing card tested against the scene's depth buffer, so a
  // wall, a house or a hull in front of the cart hides it. Outside a 3D frame figure() refuses
  // and the 2D painter below runs unchanged.
  const GAIT_PHASES=8,WALK_HZ=1.6;                 // ConquerAnimals walk: t*2pi*1.6
  const U_PER_ART=5.75*1.9/(256*12);               // teamSize()/U with the horse art scale, view-independent
  const extentCache=new Map();
  // Horizontal extent of the composition in wagon art units (feet at x=0, facing right).
  // teamSpecies: the team's animal (the ox team is longer than the horses).
  function cardExtent(chassis,team,teamSpecies='horse'){
    const id=chassis+'|'+team+'|'+teamSpecies;let e=extentCache.get(id);if(e)return e;
    const W2=window.ConquerWagons,K=W2?.WAGON_SCALE||1.6;
    if(chassis==='porter'||chassis==='pack'){
      // The porter and his load (horse units about his feet); the pack string and its muleteer.
      const p=chassis==='porter'?{x0:-62,x1:62}:W2?.packExtent?.({team:Array(team).fill({})})||{x0:-130,x1:150};
      e={x0:p.x0,x1:p.x1,mid:(p.x0+p.x1)/2,widthU:(p.x1-p.x0)*U_PER_ART};extentCache.set(id,e);return e;
    }
    const lay=W2?.wagonLayout?.({chassis,team:Array(team).fill({}),teamSpecies});
    const bed=lay?.bed||[-105,105],wheel=Math.max(0,...(lay?.chassis?.wheels||[]).map(w=>w.x+w.r));
    const x0=Math.min(bed[0]*K,-wheel*K)-14,front=Number.isFinite(lay?.front)?lay.front:
      lay?.horses?.length?Math.max(...lay.horses.map(h=>h.x))+132:bed[1]*K+24;
    const x1=Math.max(front,bed[1]*K+(W2?.DEPTH?.x||10)*K+14);
    e={x0,x1,mid:(x0+x1)/2,widthU:(x1-x0)*U_PER_ART};extentCache.set(id,e);return e;
  }
  function driverLook(c){
    const k=kindOf(c.vehicle),role=k.chassis==='cart'?'carter-':k.chassis==='porter'?'porter-':k.chassis==='pack'?'muleteer-':'driver-';
    return{...lookOf(c.vehicle),id:c.workerId||(role+c.id)};
  }
  // Paint one feet-anchored villager at screen (sx,sy) of the current ctx (figure painters
  // project only the feet point through w2s).
  function paintVillagerAt(dot,sx,sy){
    if(typeof drawVillagerFigureUnmasked!=='function')return;
    const keep=w2s;w2s=()=>({x:sx,y:sy});
    try{drawVillagerFigureUnmasked({...dot,p:{x:0,y:0}})}finally{w2s=keep}
  }
  function vehicleCardKey(c,v,k,cargo,bucket,dot,view){
    const look=typeof villagerLookKey==='function'?villagerLookKey(dot):dot.kind;
    return['veh',k.chassis,v.spec.team.map(h=>h.coat||'').join(','),cargo.join(','),v.moving?bucket:'still',look,view||'',
      k.animal||'',k.covered?'tilt':''].join('|');
  }
  // One vehicle as the game shows it, painted at the screen point (x,y) of ctx g: the World3D card's
  // profile tile, the plain 2D painter (porter, mule string) and the Asset Lab all go through here.
  // x,y: under the middle of the bed for wagons, the lead mule's hooves for a string, the porter's
  // base. o: {vehicle, facing ±1, view (the porter's, one of the eight), team, cargo, moving, t (s),
  // distance (art units travelled, wheel turn), bob (px), dot (the villager: driver, muleteer, porter)}.
  function paintVehicle(g,x,y,size,o={}){
    const W2=window.ConquerWagons,k=kindOf(o.vehicle),facing=o.facing>=0?1:-1;
    const dot=o.dot||{...lookOf(o.vehicle),id:'vehicle-'+(o.vehicle||'wagon')};
    const person=(gg,sx,sy,sz,view)=>paintVillagerAt(view?{...dot,view}:dot,sx,sy);
    if(k.chassis==='porter')return W2?.drawPorter?.(g,x,y,size,{view:o.view||(facing>0?'E':'W'),cargo:o.cargo,bob:o.bob,walker:person});
    if(k.chassis==='pack')return W2?.drawPackTrain?.(g,x,y,size,{facing,team:o.team,cargo:o.cargo,moving:o.moving,t:o.t,leader:person});
    const cart=k.chassis==='cart',pxU=(typeof U!=='undefined'?U:12)*size/5.75;
    W2?.drawWagon?.(g,x,y,size,{chassis:k.chassis,teamSpecies:k.animal||'horse',covered:!!k.covered,team:o.team,cargo:o.cargo||[],
      facing,moving:o.moving,t:o.t,distance:o.distance||0,driver:cart?null:(gg,sx,sy)=>paintVillagerAt(dot,sx,sy)});
    // The carter walks at the horse's head, on the near side.
    if(cart)paintVillagerAt(dot,x+facing*.75*pxU,y+.12*pxU);
  }
  // Screen-x share of the forward axis in each of the 8 views (the card centres the composition on it).
  const VIEW_SX={E:1,SE:Math.SQRT1_2,S:0,SW:-Math.SQRT1_2,W:-1,NW:-Math.SQRT1_2,N:0,NE:Math.SQRT1_2};
  function drawCard(c,v,k,cargo,facing,view){
    const W3=window.ConquerWorld3D;if(!W3?.figure||!W3.FIGURE_CARD_U)return false;
    const ext=cardExtent(k.chassis,v.spec.team.length,k.animal||'horse'),cardU=W3.FIGURE_CARD_U;
    const span=Math.max(1,(ext.widthU+.12)/cardU);
    const bucket=v.moving?Math.floor((((v.s*.5*WALK_HZ)%1)+1)%1*GAIT_PHASES):0;
    const dot=driverLook(c);
    // Box collider along the heading: the composition's length, the bed's width (U).
    const half=ext.widthU/2,hx=Math.cos(v.heading)*half,hy=Math.sin(v.heading)*half;
    const capsule={axis:{x:hx,y:hy},z:110*U_PER_ART,r:62*U_PER_ART,kind:'vehicle',box:true};
    if(k.chassis==='porter'){
      // The porter turns with the road in the villager's eight views: one tile per view, never
      // mirrored, the load on his back; a small bob with the step.
      const pv=VIEW_SX[view]!==undefined?view:facing>0?'E':'W';
      const paintPorter=g=>{const f=w2s(),size=teamSize();
        paintVehicle(g,f.x,f.y,size,{vehicle:c.vehicle,view:pv,cargo,dot,bob:v.moving?Math.abs(Math.sin(bucket/GAIT_PHASES*Math.PI*2))*size*.012:0})};
      return W3.figure({x:v.x,y:v.y},.1,vehicleCardKey(c,v,k,cargo,bucket,dot,pv),paintPorter,
        'vehicle-'+c.id+'-'+v.i,false,{span:Math.max(1,(ext.widthU+.12)/cardU),capsule:{...capsule,z:70*U_PER_ART,r:34*U_PER_ART}});
    }
    // Off-profile views (settlement-mounted2d.js drawVehicleView, built in Blender from this very
    // composition): the vehicle turns with the road. The profile keeps the 2D painter below. Only
    // the kinds whose views were built (k.views) turn; the ox wagon, the covered wagon and the pack
    // string show their profile on every heading until their views are rendered.
    const M2=window.ConquerMounted2D,vk=k.views;
    const turned=vk&&view&&view!=='E'&&view!=='W'&&M2?.drawVehicleView&&window.ConquerMountedViews?.['vehicle:'+vk]?.views?.[view];
    const sx=turned?VIEW_SX[view]:facing;
    if(turned){
      const paintTurned=g=>{
        const f=w2s(),size=teamSize(),u=size*U_PER_ART*12/5.75;
        M2.drawVehicleView(g,f.x-sx*ext.mid*u,f.y,size,{vehicle:vk,view,phase:v.moving?bucket:null,team:v.spec.team,cargo,
          driver:(gg,px,py)=>paintVillagerAt(dot,px,py)});   // the same villager as the profile
      };
      return W3.figure({x:v.x,y:v.y},.1,vehicleCardKey(c,v,k,cargo,bucket,dot,view),paintTurned,
        'vehicle-'+c.id+'-'+v.i,false,{span,ox:sx*ext.mid*U_PER_ART/(cardU*span),capsule});
    }
    const paint=g=>{
      const f=w2s(),size=teamSize(),u=size*U_PER_ART*12/5.75;   // px per art unit
      paintVehicle(g,f.x-ext.mid*u,f.y,size,{vehicle:c.vehicle,facing:1,team:v.spec.team,cargo,
        moving:v.moving,t:bucket/(GAIT_PHASES*WALK_HZ),distance:bucket/GAIT_PHASES*40,dot});
    };
    const ox=facing*ext.mid*U_PER_ART/(cardU*span);
    return W3.figure({x:v.x,y:v.y},.1,vehicleCardKey(c,v,k,cargo,bucket,dot),paint,
      'vehicle-'+c.id+'-'+v.i,facing<0,{span,ox,capsule});
  }
  // Draw one convoy into the current 2D ctx, back to front.
  function draw(c,points){
    if(!points?.length||!c)return 0;
    const W2=window.ConquerWagons;if(!W2?.drawWagon||typeof w2s!=='function')return 0;
    const L=layout(c,points),size=teamSize(),k=kindOf(c.vehicle);
    const depth=p=>{const q=typeof rotateViewPoint==='function'?rotateViewPoint(p):p;return q.x+q.y};
    const items=[...L.vehicles.map(v=>({v,d:depth(v)})),...L.escorts.map(e=>({e,d:depth(e)}))].sort((a,b)=>a.d-b.d);
    for(const it of items){
      if(it.e){drawEscort(c,it.e);continue}
      const v=it.v,a=w2sRaw(v,0),b=w2sRaw({x:v.x+Math.cos(v.heading),y:v.y+Math.sin(v.heading)},0);
      const facing=b.x>=a.x?1:-1,view=window.ConquerMounted2D?.viewAt?.(v,{x:Math.cos(v.heading),y:Math.sin(v.heading)});
      const cargo=v.spec.cargo.length||k.chassis==='porter'||k.chassis==='pack'?v.spec.cargo:
        (k.chassis==='carriage'||k.covered||c.emptyReturn)?[]:['crate'];
      if(drawCard(c,v,k,cargo,facing,view))continue;
      if(k.chassis==='porter'||k.chassis==='pack'){
        // Porter and pack string paint their own walker (the villager at his screen point); the
        // porter is anchored as a villager (z .10), the mules' hooves as a wagon's wheels.
        const scr=w2s(v,k.chassis==='porter'?.10:.15);
        paintVehicle(ctx,scr.x,scr.y,size,{vehicle:c.vehicle,facing,view:k.chassis==='porter'&&VIEW_SX[view]!==undefined?view:null,
          team:v.spec.team,cargo,moving:v.moving,t:v.s*.5,dot:driverLook(c)});
        continue;
      }
      const scr=w2s(v,.15);
      W2.drawWagon(ctx,scr.x,scr.y,size,{chassis:k.chassis,teamSpecies:k.animal||'horse',covered:!!k.covered,team:v.spec.team,cargo,
        facing,moving:v.moving,t:v.s*.5,distance:v.s*(typeof U!=='undefined'?U:12)*(State.view.scale||1)});
      drawDriver(c,v);
    }
    return L.vehicles.length;
  }

  // ---------- transient trips (pure animation, nothing persisted or charged)
  const trips=[];let seq=0;
  function spawn({vehicle='coach',from,to,points=null,vehicles=1,guards=0,livery=null,good='',qty=0}={}){
    const raw=points||(from&&to?route(from,to):null);if(!raw||raw.length<2)return null;
    const pts=smooth(raw),trip={id:'trip-'+(++seq),vehicle,vehicles,guards,livery,good,qty,
      seed:seq,points:pts,distance:0,speed:0,status:'moving'};
    trips.push(trip);return trip;
  }
  function tick(dt){
    if(!trips.length||!Number.isFinite(dt)||dt<=0)return false;
    for(const t of trips)if(t.status==='moving'&&advance(t,t.points,dt))t.status='arrived';
    for(let i=trips.length-1;i>=0;i--)if(trips[i].status==='arrived'){trips[i].linger=(trips[i].linger||0)+dt;if(trips[i].linger>1.5)trips.splice(i,1)}
    return true;
  }
  function drawTrips(){let n=0;for(const t of trips)n+=draw(t,t.points);return n}

  window.ConquerVehicles=Object.freeze({KINDS,DRAWN_AS,drawnKind,CARGO,route,smooth,makePath,at,headingAt,bendAhead,advance,
    cargoFor,specFor,layout,draw,paintVehicle,spawn,tick,drawTrips,trips:()=>trips.slice(),graph,teamSize});
})();
