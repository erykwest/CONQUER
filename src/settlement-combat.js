'use strict';
// CONQUER /combat — tactical prototype. Classic script, no build dependencies.
(function(){
  const STEP=2, N=WORLD/STEP, FOREST_SIGHT_U=6, VISION_BASE=16, VISION_PER_HEIGHT=4;
  const memory=new Uint8Array(N*N), visible=new Uint8Array(N*N);
  const forestCell=new Int16Array(N*N),heightCell=new Float32Array(N*N);
  let terrainRef=null,forestRef=null,forestRev=-1,lastVision=0,maskDirty=true,visibilityDirty=true;
  let circleCache=[],circleCacheBucket=-1;
  const strokeBuckets=new Map();let indexedStrokes=-1;
  let lastObserverSig='',lastAreaSig='',selected=null,selectionDrag=null,painting=false,lastPaint=null;
  const selectedIds=new Set();
  let transitionFrame=0,recallStartedAt=0,alertState='clear';
  const residentMotion=new Map(),residentLastPosition=new Map();
  // A resident with no way to his hall or armory waits before trying again: without it every frame
  // re-ran the whole search for every such resident (a frozen page with 165 people, ASSEDIO 22/12/2026).
  // Kept per household and mode: the family walks from the same door, so one failed search answers
  // for all of them; the household's chosen hall or armory is reused by the next member (one family,
  // one shelter), so the whole search runs once per house instead of once per person.
  const residentRouteFailedAt=new Map(),householdDestination=new Map(),ROUTE_RETRY_MS=10000,ROUTE_RETRY_MAX_MS=60000,HOUSEHOLD_DEST_MS=15000;
  let transitLastFrame=0,alarmRing=null;
  let combat=null;
  // /assedio (reverse siege, settlement-attack.js): the player commands the besiegers. They stay
  // the engine's `enemy` side (assault AI, storms, rams), tagged faction 'player_army'; the
  // castle's garrison (`units`) is left to the defence AI. Outside that mode nothing changes.
  const attackMode=()=>!!window.__CONQUER_ATTACK_MODE__;
  const isArmy=e=>!!e&&e.faction==='player_army';
  const armyUnits=()=>(combat?.enemy||[]).filter(e=>isArmy(e)&&!e.defeated&&!(e.stats&&e.stats.hp<=0)&&!e.routing);
  // MATCH-REPLAY (src/match-replay.js): the replay viewer's point of view ({side:0 defender | 1 attacker,
  // all: every figure, no fog}) and its civilian position override / the recorder's tap. Null in a game.
  let replayView=null,civilOverride=null,civilTap=null;
  const archerCache=new Map();
  const mobileArcherCache=new WeakMap();
  let archerRoster=[],nextArcherRosterAt=0,archerRosterSize=-1;
  let tacticalRuleAccum=0;
  const PATROL_PATH_STEP=.75,PATROL_LOOP_STRIDE=2,PATROL_ROUTE_CACHE_MAX=512;
  let whiteBoundaryCache=[],whiteBoundaryLoopCache=[],whiteBoundarySignature='',whiteBoundaryRevision=0;
  let whiteBoundaryPending=false,patrolNavRevision=0;
  const patrolRouteCache=new Map();
  const circlePatrolWaypointsCache=new Map();
  const renderer=window.ConquerCombatRenderer.create({
    worldSize:WORLD,visionSize:N,
    readState:()=>({combat,selected,selectedIds,selectionDrag,view:replayView}),
    activeWell:()=>activeWell(),refreshFog,circles,observers,spotted,wallWalk:()=>WW()
  });


  // Benchmark switches (qa/perf/troop-ab.cjs): false runs the code as it was before MAIN-THREAD-LOAD
  // (alert: updateAlert; sightGrid: spotted). Each is described where it is read.
  // FORMATION-MOVE (21/12/2026): meleeSnapshot, the melee level check (see meleeObstacles).
  // sameSegmentOnce, the footprint offsets of safeMilitarySegment (see there).
  const perf={alert:true,sightGrid:true,meleeSnapshot:true,sameSegmentOnce:true};
  function defaults(){return{version:2,fog:true,zones:false,brushRadius:5,strokes:[],units:[],enemy:[],storms:[],recall:false,recallMode:'off',seen:''};}
  // Fog of war is ON in combat: a realistic battle hides what nobody sees (user decision 15/12/2026).
  // Turning it off is a DEV function (#devCombatFog in the DEV panel, Combattimento): a session switch
  // that outlives restores (loading a layout keeps it), never saved.
  let devFogOff=false;
  function restore(raw){
    combat=Object.assign(defaults(),raw&&[1,2].includes(raw.version)?raw:{});
    stormJob=null;
    // This builder starts with the terrain explored (known) but not currently
    // visible. The fog still hides unseen contacts and darkens unobserved areas.
    if(combat.version!==2){combat.seen='';combat.version=2}
    // Fog follows the DEV session switch, whatever an old snapshot saved.
    combat.fog=!devFogOff;
    // Visibility toggle only: preserve zone geometry and simulation rules.
    // Zones starts hidden for both fresh and restored games (the Zones button of the combat menu shows them).
    combat.zones=false;
    combat.recallMode=['off','green','hall'].includes(raw?.recallMode)?raw.recallMode:(combat.recall?'green':'off');
    combat.recall=combat.recallMode!=='off';
    combat.strokes=Array.isArray(combat.strokes)?combat.strokes.filter(s=>Number.isFinite(s.x)&&Number.isFinite(s.y)&&Number.isFinite(s.r)&&['allow','deny','yellow','green','eraseYellow','eraseGreen'].includes(s.mode)).slice(-2500):[];
    combat.units=Array.isArray(combat.units)?combat.units
      .filter(u=>Number.isFinite(u.x)&&Number.isFinite(u.y)&&['squad','knight','captain','patrol','infantry','archer'].includes(u.kind))
      .map(u=>{
        // Navigation routes are volatile and can contain references to their
        // source unit in old saves. Rebuild them from the destination instead.
        // Old saves stored the commander as the settlement's 'knight': it is the captain.
        const {path,pathIndex,engaged,nextPatrolAt,patrolLoopPosition,patrolBoundaryIndex,patrolPreviousIndex,patrolAnchorIndex,patrolProbeOffset,legs,climbing,stoneClock,...stored}=u;
        return {...stored,kind:u.kind==='knight'&&String(u.id).startsWith('combat-knight-')?'captain':u.kind,target:u.target&&Number.isFinite(u.target.x)&&Number.isFinite(u.target.y)
          ?{x:u.target.x,y:u.target.y}:null};
      }): [];
    combat.enemy=Array.isArray(combat.enemy)?combat.enemy.filter(s=>Number.isFinite(s.x)&&Number.isFinite(s.y))
      .map(({legs,climbing,nextThink,engaged,gateway,shield,...e})=>e):[];
    // Ladders and assault towers set against the walls (dev assault).
    combat.storms=Array.isArray(combat.storms)?combat.storms.filter(s=>s&&s.foot&&s.origin&&(['ladder','tower'].includes(s.kind)&&s.wallId||s.kind==='ram'&&s.gateId||s.kind==='keep'&&s.towerId||s.kind==='mantlet')):[];
    for(const e of combat.enemy){e.faction??='dev_hostile';e.combatKind??=e.kind==='archer'?'archer':e.kind==='knight'?'knight':'infantry';}
    memory.fill(1);
    try{const saved=atob(combat.seen||'');for(let i=0;i<Math.min(saved.length,memory.length);i++)memory[i]=saved.charCodeAt(i)?1:0}catch(e){}
    visible.fill(0);paintFogBitmap();
    selected=null;selectedIds.clear();selectionDrag=null;lastObserverSig='';lastAreaSig='';maskDirty=true;visibilityDirty=true;circleCacheBucket=-1;indexedStrokes=-1;
    // Lots are only valid inside the restored yellow zone: anything cached while
    // loading (before this restore) saw no zone at all and holds no parcels.
    if(typeof invalidateUrbanGeometry==='function')invalidateUrbanGeometry();
    clearCivilianMotions();
    archerCache.clear();archerRoster=[];archerRosterSize=-1;nextArcherRosterAt=0;tacticalRuleAccum=0;
    whiteBoundaryCache=[];whiteBoundaryLoopCache=[];whiteBoundarySignature='';whiteBoundaryRevision=0;
    whiteBoundaryPending=false;patrolNavRevision=0;patrolRouteCache.clear();circlePatrolWaypointsCache.clear();
    window.ConquerCombatRules?.reset();
    renderer.reset();
    State.combat=combat;syncButtons();refreshFog(true);
  }
  function serialize(){
    if(!combat)return null;
    let chars='';for(let i=0;i<memory.length;i++)chars+=String.fromCharCode(memory[i]);
    combat.seen=btoa(chars);
    // Persist game data, never transient navigation graphs. A direct route
    // previously stored [unit, destination], creating unit -> path -> unit
    // and aborting the entire simulation when saveLocal JSON.stringify ran.
    // `fleeing` (the man's regiment is routing) is set every tick by formation-game.js; regiments
    // are not saved, so a stored flag would leave the man fleeing forever after a load.
    // So are a man's time on the ground under a horse (knockT/knockDur), a knight's drawn sword and
    // being entangled; a knight pulled from the saddle stays on foot (dismounted, profile knightFoot).
    return {...combat,enemy:combat.enemy.map(({legs,climbing,nextThink,engaged,fleeing,knockT,knockDur,mountedWeapon,entangled,detached,rearRank,...e})=>e),units:combat.units.map(u=>{
      const {path,pathIndex,engaged,nextPatrolAt,patrolLoopPosition,patrolBoundaryIndex,patrolPreviousIndex,patrolAnchorIndex,patrolProbeOffset,legs,climbing,stoneClock,fleeing,knockT,knockDur,mountedWeapon,entangled,detached,rearRank,...stored}=u;
      return {...stored,target:u.target&&Number.isFinite(u.target.x)&&Number.isFinite(u.target.y)
        ?{x:u.target.x,y:u.target.y}:null};
    })};
  }
  function changed(brushInProgress=false){
    // During a brush drag, check alert/LOS at the end rather than for every
    // pointer sample; stamps can arrive substantially faster than 60 Hz.
    if(!brushInProgress&&activeWell())updateAlert(observers());
    State.dirty=true;
    const el=document.getElementById('saveState');if(el)el.textContent='unsaved';
    if(typeof scheduleLocalSave==='function')scheduleLocalSave();
    if(!brushInProgress){syncButtons();window.ConquerCircle?.invalidateControl?.('combat roster or alarm changed');window.ConquerCircle?.updateControl?.(true)}
  }
  const point=(x,y)=>({x:Math.max(0,Math.min(WORLD,x)),y:Math.max(0,Math.min(WORLD,y))});
  const activeWell=()=>State.village.founded?State.structures.find(s=>s.id===State.village.wellId&&s.type==='well'):null;
  function startUnits(){
    const well=activeWell();if(!well||combat.units.length)return;
    combat.units=window.__CONQUER_CAMP_MODE__
      ?[{id:'combat-captain-'+well.id,kind:'captain',x:well.x+4,y:well.y+2,target:null}]
      :[{id:'combat-squad-'+well.id,kind:'squad',x:well.x+2,y:well.y+2,target:null,experience:0},
        {id:'combat-captain-'+well.id,kind:'captain',x:well.x+4,y:well.y+2,target:null}];changed();
  }
  function circles(){
    const well=activeWell();if(!well)return [];
    const bucket=Math.floor(performance.now()/400);
    if(circleCacheBucket===bucket)return circleCache;
    circleCacheBucket=bucket;
    const out=[
      {x:well.x,y:well.y,r:20,mode:'allow',id:'well-access'},
      {x:well.x,y:well.y,r:14,mode:'yellow',id:'well-alert'},
      {x:well.x,y:well.y,r:7,mode:'green',id:'well-safe'}
    ];
    // Every later well is an expansion centre with the same three rings.
    for(const w of State.structures){
      if(w.type!=='well'||w===well||underConstruction(w))continue;
      out.push({x:w.x,y:w.y,r:20,mode:'allow',id:'well-access:'+w.id},
        {x:w.x,y:w.y,r:14,mode:'yellow',id:'well-alert:'+w.id},
        {x:w.x,y:w.y,r:7,mode:'green',id:'well-safe:'+w.id});
    }
    for(const tower of State.structures){
      if(tower.type==='tower'&&!underConstruction(tower))
        out.push({x:tower.x,y:tower.y,r:8+2*structureLevel(tower),mode:'yellow',id:tower.id});
    }
    circleCache=out;return out;
  }
  function nearCircle(p,c){const dx=p.x-c.x,dy=p.y-c.y;return dx*dx+dy*dy<=c.r*c.r}
  function indexStroke(stroke,i){
    const size=8,x0=Math.floor((stroke.x-stroke.r)/size),x1=Math.floor((stroke.x+stroke.r)/size);
    const y0=Math.floor((stroke.y-stroke.r)/size),y1=Math.floor((stroke.y+stroke.r)/size);
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const key=x+','+y,list=strokeBuckets.get(key)||[];list.push(i);strokeBuckets.set(key,list);
    }
  }
  function strokeCandidates(p){
    if(indexedStrokes!==combat.strokes.length){
      strokeBuckets.clear();combat.strokes.forEach(indexStroke);indexedStrokes=combat.strokes.length;
    }
    return strokeBuckets.get(Math.floor(p.x/8)+','+Math.floor(p.y/8))||[];
  }
  function appendStroke(stroke){
    const i=combat.strokes.length;combat.strokes.push(stroke);
    if(indexedStrokes===i){indexStroke(stroke,i);indexedStrokes++}
  }
  function areaState(p){
    const well=activeWell();
    if(!well)return{allowed:false,yellow:false,green:false};
    let allowed=false,yellow=false,green=false;
    for(const c of circles()){
      if(!nearCircle(p,c))continue;
      if(c.mode==='allow')allowed=true;
      if(c.mode==='yellow')yellow=true;
      if(c.mode==='green')green=true;
    }
    for(const i of strokeCandidates(p)){
      const stroke=combat.strokes[i];if(!nearCircle(p,stroke))continue;
      if(stroke.mode==='allow')allowed=true;
      else if(stroke.mode==='deny')allowed=false;
      else if(stroke.mode==='yellow')yellow=true;
      else if(stroke.mode==='green')green=true;
      else if(stroke.mode==='eraseYellow')yellow=false;
      else if(stroke.mode==='eraseGreen')green=false;
    }
    return{allowed,yellow,green};
  }
  function closestSafe(p){
    const zones=circles().filter(s=>s.mode==='green')
      .concat(combat.strokes.filter(s=>s.mode==='green'));
    return zones.sort((a,b)=>dist(a,p)-dist(b,p));
  }
  const civilianRouteCache=new Map();
  function pathLength(path){
    let n=0;
    for(let i=1;i<path.length;i++)n+=dist(path[i-1],path[i]);
    return n;
  }
  function routeAllowed(path){
    if(!path?.length)return false;
    for(let i=0;i<path.length;i++){
      if(!areaState(path[i]).allowed)return false;
      if(!i)continue;
      const start=path[i-1],end=path[i],steps=Math.max(1,Math.ceil(dist(start,end)/.5));
      for(let j=1;j<steps;j++){
        const t=j/steps;
        if(!areaState({x:start.x+(end.x-start.x)*t,y:start.y+(end.y-start.y)*t}).allowed)return false;
      }
    }
    return true;
  }
  function findCivilianRoute(start,target,house){
    if(dist(start,target)<.07)return[start,target];
    if(peasantSegmentClear(start,target,house.id)&&routeAllowed([start,target]))return[start,target];
    const key=[house.id,Math.round(start.x*2),Math.round(start.y*2),Math.round(target.x*2),Math.round(target.y*2)].join(':');
    const cached=civilianRouteCache.get(key);
    if(cached){
      const route=[start,...cached.slice(1,-1),target];
      if(routeAllowed(route)&&peasantSegmentClear(start,route[1],house.id)&&
         peasantSegmentClear(route.at(-2),target,house.id))return route;
    }
    // Walls and closed gates between the two (the combat area map, cached on the circuit): no walk
    // exists, and the grid A* would spend up to a second proving it. Evacuees outside a castle
    // shut by the siege froze the page retrying this (ASSEDIO 22/12/2026).
    if(!sameAreaLoose(start,target))return[start];
    // Into (or out of) a castle sector: by checkpoints, the gates between the sectors.
    const chained=checkpointRoute(start,target,house);
    if(chained){
      if(chained.length>1){if(civilianRouteCache.size>600)civilianRouteCache.clear();civilianRouteCache.set(key,chained)}
      return chained;
    }
    // Both the existing road graph and the fallback grid A* must honor White:
    // a mathematically short route outside authorized territory is invalid.
    const road=roadNetworkPath(start,target,house.id);
    const route=road&&routeAllowed(road)?road:findPeasantPath(start,target,house.id,12,p=>areaState(p).allowed);
    if(route?.length>1&&routeAllowed(route)){
      if(civilianRouteCache.size>600)civilianRouteCache.clear();
      civilianRouteCache.set(key,route);
      return route;
    }
    return[start]; // Unreachable: do not teleport or cross forbidden ground.
  }
  // ---------- civilian checkpoints (ASSEDIO 23/12/2026, proposal of the PO) ----------
  // A walk from a house into a castle sector is cut at the gates between the sectors: house → outer
  // mouth of the first gate (the household's own leg, usually by road) → straight through the gate →
  // mouth of the next gate → … → the room's door. The legs between gates and from the last gate to a
  // door are the same for every household: each is searched once and shared (a failure too), until
  // the circuit changes. Before, every household ran its own long grid search house → hall (up to
  // 1-2 s each when it failed), and the evacuation stalled the game for minutes.
  const checkpointLegs=new Map();let checkpointSig=null;
  const CHECKPOINT_ID='checkpoint',CHECKPOINT_OUT=.8;
  const roundKey=p=>Math.round(p.x*2)+','+Math.round(p.y*2);
  function walkLeg(a,b,id){
    if(dist(a,b)<.07)return[a,b];
    if(peasantSegmentClear(a,b,id)&&routeAllowed([a,b]))return[a,b];
    // A search may stop at the grid cell next to the checkpoint: close the last step to it exactly.
    const reach=path=>{
      if(!(path?.length>1)||!routeAllowed(path))return null;
      const end=path.at(-1),gap=dist(end,b);
      if(gap<=.08)return path;
      return gap<=.6&&peasantSegmentClear(end,b,id)?[...path,b]:null;
    };
    const road=reach(roadNetworkPath(a,b,id));
    if(road)return road;
    return reach(findPeasantPath(a,b,id,12,p=>areaState(p).allowed));
  }
  function sharedLeg(a,b,key,id=CHECKPOINT_ID){
    areaMap();
    if(areaCache.sig!==checkpointSig){checkpointLegs.clear();checkpointSig=areaCache.sig}
    if(checkpointLegs.has(key))return checkpointLegs.get(key);
    const leg=walkLeg(a,b,id);
    if(checkpointLegs.size>800)checkpointLegs.clear();
    checkpointLegs.set(key,leg);
    return leg;
  }
  // The gate's two mouths, each with the point a step out in front of it and the sector there.
  function gateSides(gate,d){
    const info=gatePassageInfo(gate);if(!info)return null;
    return[info.sideA,info.sideB].map(m=>{
      const dx=m.x-info.center.x,dy=m.y-info.center.y,L=Math.hypot(dx,dy)||1;
      const out={x:m.x+dx/L*CHECKPOINT_OUT,y:m.y+dy/L*CHECKPOINT_OUT};
      return{mouth:{x:m.x,y:m.y},out,sector:d.sectorAt(out)||null};
    });
  }
  // null: not a walk between castle sectors (the ordinary search decides); [start]: no walk (a gate
  // on the way is shut, or a leg has no way); otherwise the chained route.
  function checkpointRoute(start,target,house){
    const d=circleData();if(!d)return null;
    const to=d.sectorAt(target)||null,from=d.sectorAt(start)||null;
    if(!to||from===to)return null;                     // only towards a sector (a door outside: as before)
    const prev=new Map([[from,null]]),queue=[from];
    while(queue.length){
      const here=queue.shift();if(here===to)break;
      for(const p of d.portals){
        const next=p.from===here?p.to:p.to===here?p.from:undefined;
        if(next===undefined||prev.has(next))continue;
        const gate=gateById(p.id);if(!gate||!gateOpen(gate))continue;
        prev.set(next,{gate,from:here});queue.push(next);
      }
    }
    if(!prev.has(to))return[start];
    const hops=[];for(let at=to;prev.get(at);at=prev.get(at).from)hops.unshift(prev.get(at));
    const path=[start];let cursor=start,last=null;
    for(const hop of hops){
      const sides=gateSides(hop.gate,d);if(!sides)return null;
      let entry=sides.find(sd=>sd.sector===hop.from)||null;
      if(!entry)entry=sides.slice().sort((a,b)=>dist(a.out,cursor)-dist(b.out,cursor))[0];
      const exit=sides.find(sd=>sd!==entry);
      const leg=last?sharedLeg(cursor,entry.out,'g:'+last+'>'+hop.gate.id+':'+roundKey(entry.out))
        :sharedLeg(cursor,entry.out,'h:'+house.id+':'+roundKey(cursor)+'>'+hop.gate.id,house.id);
      // The household's own leg found no way to the first gate within its search box (fences in a
      // dense village): the ordinary search, whose box spans the whole walk, decides instead.
      if(!leg)return last?[start]:null;
      path.push(...leg.slice(1),entry.mouth,exit.mouth,exit.out);
      cursor=exit.out;last=hop.gate.id;
    }
    const tail=sharedLeg(cursor,target,'t:'+last+'>'+roundKey(target));
    if(!tail)return[start];
    path.push(...tail.slice(1));
    return path;
  }
  function recallDestination(house,resident,origin){
    const zones=closestSafe(origin);
    const seed=peasantHash(resident.id+'-recall');
    for(const zone of zones){
      for(let i=0;i<12;i++){
        const a=((seed%360)/180)*Math.PI+i*Math.PI*2/12;
        const r=Math.min(Math.max(1.5,zone.r*.33),2.9);
        const candidate=point(zone.x+Math.cos(a)*r,zone.y+Math.sin(a)*r);
        const state=areaState(candidate);
        if(state.allowed&&state.green&&!pointBlockedForPeasant(candidate,house.id))return candidate;
      }
    }
    return null;
  }
  // Castle function rooms have an exterior approach; civilians may never
  // path directly through solid walls or magically appear inside a tower.
  function castleAccessCandidates(building,origin,resident){
    const out=[];
    // A keep with a raised entrance is entered only up its stair, and not while the leaf is up.
    const keep=building.type==='tower'?window.ConquerKeepEntrance?.access?.(building):undefined;
    if(keep!==undefined)return keep?[keep]:[];
    if(building.type==='tower'&&typeof towerDoorSpecs==='function'){
      for(const spec of towerDoorSpecs(building)){
        if(spec.baseZ>.20)continue; // Wall-walk openings are not ground-floor access.
        const p={x:spec.contact.x+spec.outward.x*.48,y:spec.contact.y+spec.outward.y*.48};
        out.push(p);
      }
    }
    if(building.type==='built'){
      const a=structureAccessPoint(building,origin,resident.id);
      const center={x:(building.a.x+building.b.x)/2,y:(building.a.y+building.b.y)/2};
      const opposite={x:2*center.x-origin.x,y:2*center.y-origin.y};
      out.push(a,structureAccessPoint(building,opposite,resident.id));
    }else{
      out.push(structureAccessPoint(building,origin,resident.id));
    }
    return out.filter(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y));
  }
  function buildingDestination(house,resident,origin,buildings){
    let best=null;
    const memoKey=house.id+'|'+buildings.map(b=>b.id).join(','),memo=householdDestination.get(memoKey),now=performance.now();
    if(memo&&now-memo.at<HOUSEHOLD_DEST_MS&&buildings.some(b=>b.id===memo.structureId)){
      const path=findCivilianRoute(origin,memo.target,house);
      if(path&&path.length>=2&&dist(path.at(-1),memo.target)<=.08)return{target:memo.target,path,length:pathLength(path),structureId:memo.structureId};
    }
    for(const building of buildings.slice().sort((a,b)=>{
      const centerA=structureCenter(a),centerB=structureCenter(b);
      return dist(origin,centerA)-dist(origin,centerB);
    })){
      // Nearest first: a building whose door cannot be closer than the best walk found is skipped
      // (a walk is never shorter than the straight line; 3 U covers the widest footprint).
      if(best&&dist(origin,structureCenter(building))-3>best.length)break;
      const entries=castleAccessCandidates(building,origin,resident);
      for(const target of entries){
        if(pointBlockedForPeasant(target,house.id)||!areaState(target).allowed)continue;
        const path=findCivilianRoute(origin,target,house);
        if(!path||path.length<2||dist(path.at(-1),target)>.08)continue;
        const length=pathLength(path);
        if(!best||length<best.length)
          best={target,path,length,structureId:building.id};
      }
    }
    if(best){if(householdDestination.size>400)householdDestination.clear();householdDestination.set(memoKey,{target:best.target,structureId:best.structureId,at:now})}
    return best;
  }
  // Red alarm: the nearest Common Hall that still has room (the Mastio's or any other: towers, built
  // sections, longhouses); when every hall is full, the nearest one anyway.
  function recallMastio(house,resident,origin){
    const S=window.ConquerSiege,halls=S?.shelters?.()||(S?.mastio?.()?[S.mastio()]:[]);
    if(!halls.length)return null;
    const load=new Map();
    for(const m of residentMotion.values())if(m.mode==='hall'&&m.structureId)load.set(m.structureId,(load.get(m.structureId)||0)+1);
    const room=halls.filter(h=>(load.get(h.id)||0)<(S?.shelterCapacity?.(h)??Infinity));
    return buildingDestination(house,resident,origin,room.length?room:halls);
  }
  function recruitArmory(house,resident,origin){
    const armories=window.ConquerSiege?.armories?.()||[];
    return armories.length?buildingDestination(house,resident,origin,armories):null;
  }
  function alarmMode(){return combat?.recallMode||'off'}
  // Red alarm: the residents who have reached a Common Hall (structureId) and are sheltering in it.
  function sheltered(structureId){
    const now=performance.now(),out=[];
    for(const m of residentMotion.values())
      if(m.mode==='hall'&&m.who&&m.structureId===structureId&&now>=m.startedAt+m.duration)out.push(m.who);
    return out;
  }
  // The alarm as this household has heard it so far.
  function heardAlarm(house,now){
    const mode=alarmMode(),bells=window.ConquerAlarmBells;
    if(mode==='off'||!alarmRing||!bells||!house)return mode;
    return bells.heard(alarmRing,house,now);
  }
  // One peal per raised alarm, as loud as the bell nearest the camera; without any bell, a signal tone.
  function ringBells(ring){
    const audio=window.ConquerSound;if(!audio?.state?.().enabled)return;
    const nodes=(ring?.plan?.nodes||[]).filter(n=>n.r>0);
    if(!nodes.length){audio.notify?.();return}
    let volume=.35;
    if(typeof s2w==='function'&&typeof canvas!=='undefined'){
      const c=s2w(canvas.clientWidth/2,canvas.clientHeight/2);
      const near=Math.min(...nodes.map(n=>Math.max(0,Math.hypot(n.x-c.x,n.y-c.y)-n.r)));
      volume=Math.max(.25,1-near/30);
    }
    void audio.play('bells','effects',volume);
  }
  function setAlarmMode(mode){
    if(!combat||!['off','green','hall'].includes(mode))return false;
    if(mode==='hall'&&!(window.ConquerSiege?.shelters?.()||[]).length&&!window.ConquerSiege?.mastio?.()){
      status('A completed Common Hall (Mastio, tower, built section or longhouse) is required for the red bell.');
      return false;
    }
    const prior=combat.recallMode||'off';
    combat.recallMode=mode;
    combat.recall=mode!=='off';
    // The bells carry it house by house (settlement-alarm-bells.js); the release is shouted at once.
    const bells=window.ConquerAlarmBells;
    if(mode!==prior)alarmRing=bells?.ring(mode,alarmRing,performance.now())||null;
    if(mode!=='off'&&mode!==prior)ringBells(alarmRing);
    // Preserve ongoing recruited-men paths when escalating from green to red.
    if(mode==='off')residentMotion.forEach(m=>{if(m.mode==='recruit')m.equipped=false});
    changed();draw();requestCivilianAnimation();
    const pealing=(alarmRing?.plan?.nodes||[]).filter(n=>n.r>0).length;
    const heardBy=mode==='off'?'':pealing?' · '+pealing+' bell(s) ringing':' · no bell: the alarm spreads by word of mouth';
    status((mode==='green'?'🔔 Green alarm: women, children and L3/L4 men → safe zones; L1/L2 levy → closest armory':
      mode==='hall'?'🔔 Red alarm: women, children and L3/L4 men → nearest Common Hall (Mastio first); L1/L2 levy → closest armory':
      '🔕 Release: civilians and recalled recruits return to normal routines')+heardBy);
    return true;
  }
  // WHO FIGHTS, BY HOUSE CLASS (product owner, 17/11/2026), adult men only:
  //   L1 (peasant)  -> levy infantry: own clothes, heraldic hood, spear and shield;
  //   L2 (artisan)  -> levy archers: own clothes, heraldic hood, bow;
  //   L3 (merchant) -> men-at-arms: leather gambeson, armoured arms and feet, plain knight's helm;
  //   L4 (noble)    -> knights.
  // Only the levy (L1/L2) answers the alarm and the extraordinary levy at the armory. How L3
  // men-at-arms and L4 knights are raised is still to be defined by the product owner: until
  // then they shelter with the women and children at the alarm.
  const COMBAT_ROLE_BY_LEVEL=Object.freeze({1:'levySpear',2:'levyArcher',3:'manAtArms',4:'knight'});
  function combatRole(house,resident){
    if(resident?.age!=='adult'||resident?.sex!=='male')return null;
    return COMBAT_ROLE_BY_LEVEL[Math.min(4,Math.max(1,Math.round(Number(house?.houseLevel)||1)))];
  }
  // Called to the armory by the alarm and the levy: the levy roles only.
  function canFight(house,resident){
    const role=combatRole(house,resident);
    return role==='levySpear'||role==='levyArcher';
  }
  // Leva straordinaria (decree, FISCO-01): a stable, seeded share of the men who can fight (L1/L2).
  function leviedResident(house,resident){
    const share=window.ConquerTreasury?.levyShare?.()||0;
    if(!(share>0)||!canFight(house,resident))return false;
    let h=2166136261;
    for(const ch of String(resident.id))h=Math.imul(h^ch.charCodeAt(0),16777619);
    return (h>>>0)%100<share*100;
  }
  // The levy starts or ends: recruits re-route (to the armory, or home when released).
  function refreshLevy(){
    if(alarmMode()==='off'&&!(window.ConquerTreasury?.levyShare?.()>0))
      residentMotion.forEach(m=>{if(m.mode==='recruit')m.equipped=false});
    changed();requestCivilianAnimation();
  }
  function recruitedResident(id){
    const motion=residentMotion.get(id),now=performance.now();
    return !!(motion?.mode==='recruit'&&motion.structureId&&now>=motion.startedAt+motion.duration
      &&(window.ConquerSiege?.armories?.()||[]).some(a=>a.id===motion.structureId));
  }
  // MUSTER (DEV scenario ASSEDIO, 21/12/2026): the recruits who have reached an armory take its
  // arms and join the garrison as levy units (L1 spear, L2 bow), placed at the armory door. The
  // regular alarm only gathers them at the armory: only a caller that wants the muster (the siege
  // scenario) calls this. Enlisted residents (combat.enlisted) are no longer drawn as villagers.
  let enlistedCache=null,enlistedSource=null;
  function enlistedIds(){
    const list=combat?.enlisted;
    if(list!==enlistedSource||enlistedCache?.size!==(list?.length||0)){enlistedSource=list;enlistedCache=new Set(list||[])}
    return enlistedCache;
  }
  function musterRecruits(houses=State.structures.filter(s=>s.type==='house')){
    if(!combat||typeof houseResidents!=='function')return[];
    const enlisted=combat.enlisted||(combat.enlisted=[]),known=enlistedIds(),out=[];
    for(const house of houses)for(const resident of houseResidents(house)){
      if(known.has(resident.id)||!recruitedResident(resident.id))continue;
      const role=combatRole(house,resident);
      if(role!=='levySpear'&&role!=='levyArcher')continue;
      const motion=residentMotion.get(resident.id),at=motion?.target||motion?.path?.at(-1);
      if(!at)continue;
      const kind=role==='levySpear'?'infantry':'archer',lookId=role+'-'+resident.id;
      const u={id:'levy-'+resident.id,kind,combatKind:kind,troopRole:role,lookId,residentId:resident.id,homeId:house.id,
        x:at.x,y:at.y,target:null};
      const look=window.ConquerCombatAppearance?.levyLook?.(role,lookId);
      if(look){u.wardrobeColors=look.colors;u.wardrobeOutfit=look.outfit}
      window.ConquerCombatRules?.ensure?.(u,kind);
      combat.units.push(u);enlisted.push(resident.id);out.push(u);
    }
    if(out.length){visibilityDirty=true;changed()}
    return out;
  }
  function motionPosition(motion,now){
    if(!motion.path||motion.path.length<2)return motion.start;
    // Up the Mastio's outer stair after the walk (settlement-keep-entrance.js): z rises.
    if(motion.climbMs&&now>motion.startedAt+motion.walkMs){
      const keep=State.structures.find(s=>s.id===motion.structureId);
      const p=keep&&window.ConquerKeepEntrance?.climbPoint?.(keep,(now-motion.startedAt-motion.walkMs)/motion.climbMs);
      if(p)return p;
    }
    const progress=clamp((now-motion.startedAt)/Math.max(1,motion.walkMs??motion.duration),0,1);
    return pointAlongPath(motion.path,progress)||motion.start;
  }
  function runningCivilianMotions(){
    const now=performance.now();
    // Bells still carrying the alarm to far households: keep redrawing while paused.
    if(window.ConquerAlarmBells?.pending(alarmRing,now))return true;
    for(const motion of residentMotion.values()){
      if(now<motion.startedAt+motion.duration)return true;
    }
    return false;
  }
  // The settlement already owns a 30/24/15 FPS redraw loop while time runs.
  // A second civilian RAF used to draw the entire 2.5D world AGAIN at 20 FPS,
  // doubling rendering work whenever Recall/Release was enabled.
  // This fallback runs only if the simulation is paused.
  function animateCivilianPaths(now){
    if(!combat||State.clock.speed>0||!runningCivilianMotions()){
      transitionFrame=0;
      return;
    }
    if(now-transitLastFrame>=50){
      transitLastFrame=now;
      draw();
    }
    transitionFrame=requestAnimationFrame(animateCivilianPaths);
  }
  function requestCivilianAnimation(){
    if(State.clock.speed>0){
      if(transitionFrame){cancelAnimationFrame(transitionFrame);transitionFrame=0}
      return;
    }
    if(!transitionFrame&&runningCivilianMotions())
      transitionFrame=requestAnimationFrame(animateCivilianPaths);
  }
  function clearCivilianMotions(){
    residentMotion.clear();residentLastPosition.clear();residentRouteFailedAt.clear();householdDestination.clear();civilianRouteCache.clear();checkpointLegs.clear();
    if(transitionFrame)cancelAnimationFrame(transitionFrame);
    transitionFrame=0;
  }
  function civilianLegalPosition(p,house){
    if(!p||areaState(p).allowed)return p;
    // Permission zones constrain civilian autonomy, independently of recalls.
    // Find the last permitted position along this proposed routine journey.
    const anchor=areaState(house).allowed?house:activeWell();
    if(!anchor)return p;
    let low=0,high=1;
    for(let i=0;i<10;i++){
      const t=(low+high)/2,q={x:anchor.x+(p.x-anchor.x)*t,y:anchor.y+(p.y-anchor.y)*t};
      if(areaState(q).allowed)low=t;else high=t;
    }
    return{x:anchor.x+(p.x-anchor.x)*low,y:anchor.y+(p.y-anchor.y)*low};
  }
  function civilPosition(p,house,resident){
    if(civilOverride)return civilOverride(p,house,resident);
    const out=civilPositionLive(p,house,resident);
    if(civilTap)civilTap(resident.id,p,out);
    return out;
  }
  function civilPositionLive(p,house,resident){
    if(!activeWell())return p;
    if(enlistedIds().has(resident.id))return null;   // under arms: drawn as his levy unit
    const desired=civilianLegalPosition(p,house);
    const id=resident.id,now=performance.now(),alarm=heardAlarm(house,now);
    // Age takes precedence over sex: boys are children, never conscripted. Only L1/L2 men are the
    // levy (canFight); L3 men-at-arms and L4 knights shelter for now (see combatRole).
    // FISCO-01: the Leva straordinaria keeps its share of L1/L2 men at the armory without an alarm.
    const mode=alarm==='off'?(leviedResident(house,resident)?'recruit':'release'):
      (canFight(house,resident)?'recruit':alarm);
    const prior=residentMotion.get(id);
    if(mode==='release'&&!prior){
      if(desired)residentLastPosition.set(id,desired);
      return desired;
    }
    let motion=prior;
    if(motion?.mode==='recruit'&&!window.ConquerSiege?.armories?.().some(a=>a.id===motion.structureId))
      motion=null; // If an armory is demolished, look for another one.
    if(!motion||motion.mode!==mode){
      const home=typeof houseDoorInfo==='function'?houseDoorInfo(house)?.outside:null;
      const origin=prior?motionPosition(prior,now):residentLastPosition.get(id)||desired||home;
      if(!origin)return desired;
      // A household that keeps failing waits longer each time (10, 20, 40, then 60 s).
      const failed=residentRouteFailedAt.get(house.id+'|'+mode);
      if(failed&&now-failed.at<Math.min(ROUTE_RETRY_MAX_MS,ROUTE_RETRY_MS*2**(failed.n-1)))return desired;
      let result=null;
      if(mode==='green'){
        const target=recallDestination(house,resident,origin);
        if(target)result={target,path:findCivilianRoute(origin,target,house)};
      }else if(mode==='hall')result=recallMastio(house,resident,origin);
      else if(mode==='recruit')result=recruitArmory(house,resident,origin);
      else{
        const target=desired||home||origin;
        result={target,path:findCivilianRoute(origin,target,house)};
      }
      if(!result?.target||!result.path?.length){
        residentMotion.delete(id);residentRouteFailedAt.set(house.id+'|'+mode,{at:now,n:Math.min(8,(failed?.n||0)+1)});
        // No available/accessible hall or armory: do not teleport.
        return desired;
      }
      if(failed)residentRouteFailedAt.delete(house.id+'|'+mode);
      const length=pathLength(result.path);
      const walkMs=result.path.length<2?0:Math.max(450,length*550*(window.ConquerCrossings?.routeMultiplier(result.path)||1));
      // Recalled into a Mastio with a raised entrance: the walk ends at the stair foot, then up.
      const keep=mode==='hall'&&result.structureId&&State.structures.find(s=>s.id===result.structureId);
      const climbMs=keep&&walkMs&&window.ConquerKeepEntrance?.access?.(keep)?window.ConquerKeepEntrance.climbDuration(keep):0;
      motion={
        mode,homeId:house.id,start:origin,target:result.target,path:result.path,
        structureId:result.structureId||null,startedAt:now,walkMs,climbMs,
        // Who is walking (red alarm: drawn inside the Common Hall once arrived, settlement-staff-people.js).
        who:{id,sex:resident.sex,age:resident.age,level:Math.min(4,Math.max(1,Math.round(Number(house?.houseLevel)||1)))},
        duration:walkMs+climbMs
      };
      residentMotion.set(id,motion);
    }
    const position=motionPosition(motion,now),arrived=now>=motion.startedAt+motion.duration;
    if(mode==='release'&&arrived){
      residentMotion.delete(id);
      if(desired)residentLastPosition.set(id,desired);
      else residentLastPosition.delete(id);
      return desired;
    }
    residentLastPosition.set(id,position);
    if(residentLastPosition.size>5000)residentLastPosition.clear();
    requestCivilianAnimation();
    // Civilians disappear into the Common Hall after reaching its entrance.
    if(mode==='hall'&&arrived&&motion.path.length>1)return null;
    return position;
  }
  function terrainCache(){
    // environmentRevision: main-road grooves cut the woodland in place.
    const envRev=typeof environmentRevision!=='undefined'?environmentRevision:0;
    if(State.relief!==terrainRef||State.environment!==forestRef||envRev!==forestRev){
      terrainRef=State.relief;forestRef=State.environment;forestRev=envRev;
      forestCell.fill(-2);heightCell.fill(NaN);
      visibilityDirty=true;maskDirty=true;
    }
  }
  function idx(x,y){return y*N+x}
  function forestAt(p){
    for(let i=0;i<State.environment.length;i++){
      const f=State.environment[i];
      if(f.type==='forest'&&environmentContains(f,p))return i;
    }
    return -1;
  }
  function tileForest(x,y){
    const i=idx(x,y);
    if(forestCell[i]===-2)forestCell[i]=forestAt({x:(x+.5)*STEP,y:(y+.5)*STEP});
    return forestCell[i];
  }
  function tileHeight(x,y){
    const i=idx(x,y);
    if(Number.isNaN(heightCell[i]))heightCell[i]=terrainElevation({x:(x+.5)*STEP,y:(y+.5)*STEP});
    return heightCell[i];
  }
  function tileOf(p){return{x:clamp(Math.floor(p.x/STEP),0,N-1),y:clamp(Math.floor(p.y/STEP),0,N-1)}}
  // The same simulated visual clock governs torches, daylight and combat LOS.
  // Night vision is exactly one third of the daytime *radius* (not area).
  function combatVisionFactor(){
    const weather=typeof weatherCombat==='function'?weatherCombat().sight:1;
    return (solarIsNight()?1/3:1)*weather;
  }
  function combatVisionRadius(height){
    return (VISION_BASE+VISION_PER_HEIGHT*height)*combatVisionFactor();
  }
  function combatForestSight(){return FOREST_SIGHT_U*combatVisionFactor()}
  function inForestDeep(p,forestId){
    if(forestId<0)return false;
    const f=State.environment[forestId];if(!f||!f.points)return false;
    const limit=combatForestSight();
    if(f.holes?.length)return forestNearestEdge(f,p).distance>limit;
    let min=Infinity;
    for(let i=0;i<f.points.length;i++)min=Math.min(min,pointSegmentDistance(p,f.points[i],f.points[(i+1)%f.points.length]));
    return min>limit;
  }
  // The attacker's seers in the replay viewer (view side 1): every hostile man standing, as the
  // defender's soldiers are seers in observers().
  function hostileObservers(){
    const out=[];
    for(const e of combat.enemy){
      if(e.neutral||e.defeated||e.stats?.hp<=0||e.kind==='wolf'||e.faction==='wildlife')continue;
      const h=clamp(Math.round(terrainElevation(e)+(e.z||0)),0,8);
      out.push({x:e.x,y:e.y,h,r:combatVisionRadius(h),id:e.id,watch:false});
    }
    return out;
  }
  function observers(){
    if(replayView?.side===1)return hostileObservers();
    const out=[];
    const soldiers=window.ConquerSoldiers;
    for(const tower of State.structures){
      if(tower.type!=='tower'||underConstruction(tower))continue;
      // A tower watches only with a lookout on duty (MIL-RES-01, settlement-soldiers.js).
      if(soldiers&&!soldiers.towerWatches(tower))continue;
      const h=clamp(Math.round(terrainElevation(tower)+structureLevel(tower)),0,8);
      // watch: a seer that can raise or relay the alarm (ConquerSoldiers.sighted reads only towers
      // and patrols; any other seer is skipped there).
      out.push({x:tower.x,y:tower.y,h,r:combatVisionRadius(h),id:tower.id,watch:true});
    }
    for(const unit of combat.units){
      const h=clamp(Math.round(terrainElevation(unit)),0,8);
      if(unit.defeated||unit.stats?.hp<=0||unit.campState==='barracks')continue;
      out.push({x:unit.x,y:unit.y,h,r:combatVisionRadius(h),id:unit.id,watch:unit.kind==='patrol'});
    }
    return out;
  }
  // The hostiles' own eyes (field artillery aims only at what its side sees, 22/12/2026): every
  // living hostile soldier, with the same sight radius as the realm's men (observers()).
  function hostileObservers(){
    const out=[];
    for(const e of combat?.enemy||[]){
      if(e.defeated||e.neutral||e.stats?.hp<=0||e.kind==='wolf'||e.faction==='wildlife')continue;
      const h=clamp(Math.round(terrainElevation(e)),0,8);
      out.push({x:e.x,y:e.y,h,r:combatVisionRadius(h),id:e.id});
    }
    return out;
  }
  function lineVisible(source,target,sourceForest,targetForest){
    if(!urbanHouseLineVisible(source,target))return false;
    const length=dist(source,target),steps=Math.floor(length/STEP);
    for(let k=1;k<steps;k++){
      const t=k/steps,p={x:source.x+(target.x-source.x)*t,y:source.y+(target.y-source.y)*t};
      const q=tileOf(p),terrain=tileHeight(q.x,q.y),forestId=tileForest(q.x,q.y);
      if(terrain>source.h+.05)return false;
      if(forestId>=0&&terrain+1>=source.h-.05){
        // Edge silhouettes may be visible, but deep tree cover hides the cell.
        const limit=combatForestSight();
        if(!(forestId===targetForest&&length-dist(source,p)<limit)&&
           !(forestId===sourceForest&&dist(source,p)<limit))return false;
      }
    }
    return true;
  }
  function sourceSees(source,target){
    if(dist(source,target)>source.r)return false;
    const sourceForest=forestAt(source),targetForest=forestAt(target);
    if(targetForest>=0){
      if(sourceForest===targetForest){
        if(dist(source,target)>combatForestSight())return false;
      }else if(inForestDeep(target,targetForest))return false;
    }
    if(sourceForest>=0&&sourceForest!==targetForest&&dist(source,target)>combatForestSight())return false;
    return lineVisible(source,target,sourceForest,targetForest);
  }
  function paintFogBitmap(){renderer.paintFogBitmap(memory,visible)}
  // Everything the line-of-sight test reads besides the observers: forest outlines, relief hills,
  // player terraforming and urban houses (urbanRevision). A rolling numeric hash, well under a millisecond.
  let lastFogContentSig='';
  function fogContentSig(){
    let h=0;const add=v=>{h=(Math.imul(h,31)+(Math.round(Number(v)*1000)|0))|0};
    const addStr=str=>{for(let i=0;i<str.length;i++)h=(Math.imul(h,31)+str.charCodeAt(i))|0};
    for(const f of State.environment||[]){add(f.points?.length||0);for(const p of f.points||[]){add(p.x);add(p.y)}}
    addStr(JSON.stringify(State.relief?.hills||[]));
    for(const e of window.ConquerTerraforming?.edits?.()||[])
      addStr([e.id,e.targetZ,e.baseZ,e.radius,e.shape,e.rotation,e.center?.x,e.center?.y,e.edgeWidth,e.mode].join(':'));
    return h+'|'+(typeof urbanRevision!=='undefined'?urbanRevision:0);
  }
  function refreshFog(force=false){
    if(!combat||!activeWell())return;
    const now=performance.now();
    // Limit full LOS/fog refreshes while units travel or the player paints.
    if(!force&&now-lastVision<500)return;
    startUnits();terrainCache();
    const sources=observers();
    // A day/night or forced-light switch changes vision even when the tower
    // and every soldier are stationary. Include the radius in the cache key.
    const sig=sources.map(s=>s.id+':'+s.x.toFixed(1)+':'+s.y.toFixed(1)+':'+s.h+':'+s.r.toFixed(2)).join('|')+
      ':structures'+State.structures.length+':env'+State.environment.length;
    // Static watchtowers do not require a full 10k-cell raycast every 2.5s.
    // In-place terrain / forest / urban edits are caught by a cheap content
    // signature checked every 12s; the raycast only reruns when it changed.
    if(!force&&!visibilityDirty&&sig===lastObserverSig){
      if(now-lastVision<12000)return;
      lastVision=now;
      const content=fogContentSig();
      if(content===lastFogContentSig)return;
      lastFogContentSig=content;
      // Terraforming changes heights without replacing State.relief: drop the cached heights.
      heightCell.fill(NaN);
    }else lastFogContentSig=fogContentSig();
    lastObserverSig=sig;lastVision=now;visibilityDirty=false;
    const fogStart=performance.now();
    visible.fill(0);
    for(const source of sources){
      const x0=Math.max(0,Math.floor((source.x-source.r)/STEP)),x1=Math.min(N-1,Math.ceil((source.x+source.r)/STEP));
      const y0=Math.max(0,Math.floor((source.y-source.r)/STEP)),y1=Math.min(N-1,Math.ceil((source.y+source.r)/STEP));
      const srcForest=forestAt(source);
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const i=idx(x,y);if(visible[i])continue;
        const p={x:(x+.5)*STEP,y:(y+.5)*STEP};
        if(dist(source,p)>source.r)continue;
        const f=tileForest(x,y);
        if(f>=0){
          if(srcForest===f){if(dist(source,p)>FOREST_SIGHT_U)continue}
          else if(inForestDeep(p,f))continue;
        }
        if(srcForest>=0&&srcForest!==f&&dist(source,p)>FOREST_SIGHT_U)continue;
        if(lineVisible(source,p,srcForest,f)){visible[i]=1;memory[i]=1}
      }
    }
    if(replayView?.all)visible.fill(1);
    paintFogBitmap();maskDirty=false;
    const fogMs=performance.now()-fogStart;
    if(window.__conquerPerf)window.__conquerPerf.combatFogMs=fogMs;
    if(fogMs>35)window.__conquerAnalytics?.event('COMBAT_FOG_SLOW',{ms:+fogMs.toFixed(1),observers:sources.length},'warn',3000);
    if(!window.__CONQUER_REPLAY__)updateAlert(sources);
  }
  // perf.sightGrid (MAIN-THREAD-LOAD): "does any of these observers see p?" asks only the observers
  // whose sight can reach p, nearest first, from a grid of the list built once (observers() makes a
  // new list per frame or refresh and nobody edits it afterwards). The same answer as the scan of the
  // list: sourceSees has no side effect. In a battle every soldier is an observer (~490 a side), and
  // every hostile figure of every frame was tested against all of them (fog of war on).
  const seerGrids=[];   // the grids of the last two lists (a frame's figures, the alarm refresh)
  function seerGrid(sources){
    for(const g of seerGrids)if(g.list===sources)return g;
    const g=seerGrids.length<2?window.ConquerSpatialGrid.create(8):seerGrids.pop();
    g.build(sources);g.reach=0;for(const s of sources)if(s.r>g.reach)g.reach=s.r;
    seerGrids.unshift(g);return g;
  }
  function spotted(p,sources){
    // Enemy contacts must obey actual LOS at this instant, never a stale fog
    // bitmap from the previous day/night phase.
    if(!sources?.length)return false;
    if(!perf.sightGrid||sources.length<24||!window.ConquerSpatialGrid)return sources.some(s=>sourceSees(s,p));
    const g=seerGrid(sources);
    return g.some(p.x,p.y,g.reach,s=>sourceSees(s,p));
  }
  // perf.alert: updateAlert asks "who sees him?" only of the seers that can raise the alarm, and "does
  // anyone see him?" (first seer found) only when he stands in a yellow or green zone. Before, every
  // intruder was tested against every observer (each soldier is one): with 490 a side that was ~490 x
  // 490 lines of sight every 500 ms, ~16% of the main thread (profile 15/12/2026). Same alarms, same
  // ConquerSoldiers.sighted calls in the same order.
  function updateAlert(sources){
    let next='clear';
    const soldiers=window.ConquerSoldiers;
    if(perf.alert){
      const watchers=soldiers?sources.filter(s=>s.watch):null;
      for(const intruder of combat.enemy){
        if(intruder.neutral||intruder.defeated||intruder.stats?.hp<=0)continue;
        let seen=false;
        if(soldiers&&intruder.kind!=='wolf'&&intruder.faction!=='wildlife'){
          const seers=watchers.filter(s=>sourceSees(s,intruder));
          if(seers.length){seen=true;soldiers.sighted(intruder,seers)}
        }
        const a=areaState(intruder);
        if(!a.green&&!a.yellow)continue;
        if(!seen&&!spotted(intruder,sources))continue;
        if(a.green){next='general';break}
        next='local';
      }
      setAlertState(next);
      return;
    }
    for(const intruder of combat.enemy){
      if(intruder.neutral||intruder.defeated||intruder.stats?.hp<=0)continue;
      // Lookouts, patrols and outposts raise the alarm themselves (settlement-soldiers.js).
      if(soldiers&&intruder.kind!=='wolf'&&intruder.faction!=='wildlife'){
        const seers=sources.filter(s=>sourceSees(s,intruder));
        if(!seers.length)continue;
        soldiers.sighted(intruder,seers);
      }else if(!spotted(intruder,sources))continue;
      const a=areaState(intruder);
      if(a.green){next='general';break}
      if(a.yellow)next='local';
    }
    setAlertState(next);
  }
  function setAlertState(next){
    if(next!==alertState){
      alertState=next;
      // /assedio: the alarm is the besieged castle's, seen from outside.
      if(attackMode()){if(next!=='clear')status(next==='general'?'Il castello suona l\'allarme generale: vi hanno visti dentro la cinta':'Le sentinelle del castello vi hanno avvistati')}
      else if(next==='general')status('GENERAL ALARM — hostile unit spotted in safe zone');
      else if(next==='local')status('LOCAL ALERT — hostile unit spotted inside yellow zone');
      else status('No hostile contacts in protected zones');
    }
    const el=document.getElementById('combatAlarm');
    if(el){el.textContent=next==='general'?'GENERAL ALARM':next==='local'?'LOCAL ALERT':'No alert';el.dataset.level=next}
  }
  function renderOverlay(){
    if(!combat)return;
    window.ConquerWolves?.ensure();
    renderer.renderOverlay();
  }
  const SQUAD_FOOTPRINT=[[-.55,-.22],[0,-.22],[.55,-.22],[-.55,.33],[0,.33]];
  function militaryOffsets(kind){return kind==='squad'?SQUAD_FOOTPRINT:[[0,0]]}
  // `parts` is a peasantObstacleSnapshot(): without it every sample scans all
  // structures and rebuilds each house footprint, which made a single move
  // order freeze the game for seconds on a built-up map (MOVE-LAG-261116).
  const militaryNav=fn=>typeof withMilitaryNav==='function'?withMilitaryNav(fn):fn();   // soldiers climb rubble
  function cliffClearForFootprint(p,kind,parts=null){return militaryNav(()=>cliffClearForFootprintRaw(p,kind,parts))}
  function cliffClearForFootprintRaw(p,kind,parts){
    return militaryOffsets(kind).every(([ox,oy])=>{
      const q={x:p.x+ox,y:p.y+oy};
      return !pointBlockedForPeasant(q,undefined,parts)&&(!terrainSegmentCrossesCliff(q,q)||!!window.ConquerCrossings?.segmentCanCrossCliff(q,q));
    });
  }
  // perf.sameSegmentOnce (FORMATION-MOVE): a single soldier's footprint is the one offset [0,0], the
  // segment already tested; testing it again gave the same answer at half the cost (about half of the
  // ~4000 peasantSegmentClear calls a second in a 1960-man CAMPAL melee).
  function safeMilitarySegment(a,b,id,kind,parts=null){return militaryNav(()=>safeMilitarySegmentRaw(a,b,id,kind,parts))}
  function safeMilitarySegmentRaw(a,b,id,kind,parts){
    return peasantSegmentClear(a,b,id,parts)&&militaryOffsets(kind).every(([ox,oy])=>(perf.sameSegmentOnce&&!ox&&!oy)||
      peasantSegmentClear({x:a.x+ox,y:a.y+oy},{x:b.x+ox,y:b.y+oy},id,parts));
  }
  function infantryRoute(start,goal,id,kind='knight'){return militaryNav(()=>infantryRouteRaw(start,goal,id,kind))}
  function infantryRouteRaw(start,goal,id,kind){
    // Walls or a closed gate between them: no route (each failed grid search costs up to a second).
    if(apartByCircuit(start,goal))return null;
    const parts=typeof peasantObstacleSnapshot==='function'?peasantObstacleSnapshot():null;
    if(safeMilitarySegment(start,goal,id,kind,parts))return [start,goal];
    const roads=roadNetworkPath(start,goal,id);
    if(roads?.length>1&&roads.slice(1).every((p,i)=>safeMilitarySegment(roads[i],p,id,kind,parts)))return roads;
    const path=findPeasantPath(start,goal,id,14,(p,snapshot)=>cliffClearForFootprint(p,kind,snapshot||parts));
    return path?.length>1&&path.slice(1).every((p,i)=>safeMilitarySegment(path[i],p,id,kind,parts))?path:null;
  }
  class PatrolMinHeap{
    constructor(){this.a=[]}
    push(n){const a=this.a;a.push(n);let i=a.length-1;while(i>0){const p=(i-1)>>1;if(a[p].f<=n.f)break;a[i]=a[p];i=p}a[i]=n}
    pop(){const a=this.a;if(!a.length)return null;const root=a[0],last=a.pop();if(a.length){let i=0;while(true){let l=i*2+1,r=l+1;if(l>=a.length)break;let m=r<a.length&&a[r].f<a[l].f?r:l;if(a[m].f>=last.f)break;a[i]=a[m];i=m}a[i]=last}return root}
    get length(){return this.a.length}
  }
  function patrolRouteCacheKey(start,goal){
    const q=p=>Math.round(p.x*4)+','+Math.round(p.y*4);
    // Construction, demolition and terrain edits can invalidate routes even
    // when the White Zone boundary itself has not changed.
    const navRevision=typeof navPerf!=='undefined'?(navPerf.navInvalidations||0):0;
    return whiteBoundaryRevision+'|'+patrolNavRevision+'|'+navRevision+'|'+q(start)+'>'+q(goal);
  }
  function rememberPatrolRoute(key,route){
    if(patrolRouteCache.size>=PATROL_ROUTE_CACHE_MAX){
      const oldest=patrolRouteCache.keys().next().value;
      if(oldest!=null)patrolRouteCache.delete(oldest);
    }
    patrolRouteCache.set(key,route?route.map(p=>({x:p.x,y:p.y})):null);
  }
  function compactPatrolPath(points,id){
    if(!points?.length)return null;
    const out=[points[0]];
    for(let i=1;i<points.length-1;i++){
      const next=points[i+1];
      if(safeMilitarySegment(out.at(-1),next,id,'patrol')&&routeAllowed([out.at(-1),next]))continue;
      out.push(points[i]);
    }
    out.push(points.at(-1));
    return out;
  }
  function findPatrolPath(start,goal,id,pad,deadline=Infinity){
    const step=PATROL_PATH_STEP;
    const minX=Math.floor((Math.min(start.x,goal.x)-pad)/step),maxX=Math.ceil((Math.max(start.x,goal.x)+pad)/step);
    const minY=Math.floor((Math.min(start.y,goal.y)-pad)/step),maxY=Math.ceil((Math.max(start.y,goal.y)+pad)/step);
    const key=(x,y)=>x+','+y,pos=(x,y)=>({x:x*step,y:y*step}),blocked=new Map();
    const unavailable=(x,y)=>{
      const k=key(x,y);if(blocked.has(k))return blocked.get(k);
      const q=pos(x,y),value=x<minX||x>maxX||y<minY||y>maxY||!areaState(q).allowed||(typeof withMilitaryNav==='function'?withMilitaryNav(()=>pointBlockedForPeasant(q,id)):pointBlockedForPeasant(q,id));
      blocked.set(k,value);return value;
    };
    function nearestFree(p){
      const cx=Math.round(p.x/step),cy=Math.round(p.y/step);let best=null,bestD=Infinity;
      for(let r=0;r<=4;r++)for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++){
        if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
        const x=cx+dx,y=cy+dy;if(unavailable(x,y))continue;
        const q=pos(x,y);if(!safeMilitarySegment(p,q,id,'patrol')||!routeAllowed([p,q]))continue;
        const d=dist(p,q);if(d<bestD){best={x,y,q};bestD=d}
      }
      return best;
    }
    const s=nearestFree(start),g=nearestFree(goal);if(!s||!g)return null;
    const open=new PatrolMinHeap(),gScore=new Map([[key(s.x,s.y),0]]),came=new Map(),closed=new Set();
    open.push({x:s.x,y:s.y,f:dist(s.q,g.q)});
    const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
    let found=false,guard=0;
    while(open.length&&guard++<8000){
      // Reject pathological blocked A* searches before they freeze rendering:
      // Supabase saw a 925 ms patrol search on a failed 7U route. Normal
      // adjacent perimeter legs remain unaffected.
      if((guard&3)===0&&performance.now()>deadline){
        const perf=window.__conquerPerf||(window.__conquerPerf={});
        perf.patrolBudgetStops=(perf.patrolBudgetStops||0)+1;
        return null;
      }
      const cur=open.pop(),ck=key(cur.x,cur.y);if(closed.has(ck))continue;closed.add(ck);
      if(cur.x===g.x&&cur.y===g.y){found=true;break}
      for(const [dx,dy] of dirs){
        const nx=cur.x+dx,ny=cur.y+dy,nk=key(nx,ny);if(closed.has(nk)||unavailable(nx,ny))continue;
        if(dx&&dy&&(unavailable(cur.x+dx,cur.y)||unavailable(cur.x,cur.y+dy)))continue;
        const from=pos(cur.x,cur.y),q=pos(nx,ny);
        // A* must enforce the same swept-footprint collision and zone
        // restrictions as the actual patrol movement.
        if(!safeMilitarySegment(from,q,id,'patrol')||!routeAllowed([from,q]))continue;
        const tentative=(gScore.get(ck)??Infinity)+Math.hypot(dx,dy)*step;
        if(tentative<(gScore.get(nk)??Infinity)){
          gScore.set(nk,tentative);came.set(nk,ck);
          open.push({x:nx,y:ny,f:tentative+dist(q,g.q)});
        }
      }
    }
    if(!found)return null;
    const rev=[],startKey=key(s.x,s.y);let k=key(g.x,g.y);
    while(true){const [x,y]=k.split(',').map(Number);rev.push(pos(x,y));if(k===startKey)break;k=came.get(k);if(!k)return null}
    rev.reverse();
    const path=[start,...rev,goal].filter((p,i,a)=>!i||dist(p,a[i-1])>.02);
    return compactPatrolPath(path,id);
  }
  function patrolRoute(start,goal,id){
    const t0=performance.now(),distance=dist(start,goal),cacheKey=patrolRouteCacheKey(start,goal);
    const perf=window.__conquerPerf||(window.__conquerPerf={});
    perf.patrolRouteCalls=(perf.patrolRouteCalls||0)+1;
    if(patrolRouteCache.has(cacheKey)){
      const cached=patrolRouteCache.get(cacheKey);
      const route=cached?.map((p,i,a)=>i===0?{x:start.x,y:start.y}:i===a.length-1?{x:goal.x,y:goal.y}:{...p})||null;
      if(route?.length>1&&routeAllowed(route)&&route.slice(1).every((p,i)=>safeMilitarySegment(route[i],p,id,'patrol'))){
        perf.patrolRouteCacheHits=(perf.patrolRouteCacheHits||0)+1;
        perf.patrolRouteLastMs=performance.now()-t0;
        return route;
      }
      patrolRouteCache.delete(cacheKey);
    }
    let route=null,mode='direct';
    if(safeMilitarySegment(start,goal,id,'patrol')&&routeAllowed([start,goal]))route=[start,goal];
    else{
      mode='local-grid';
      perf.patrolLocalSearches=(perf.patrolLocalSearches||0)+1;
      // The former 2.5–5U bounding box made perfectly accessible routes
      // impossible whenever a wall/building extended beyond this corridor.
      // Expand in bounded stages to find genuine detours while preserving the
      // fast narrow search on unobstructed short patrol legs.
      const initialPad=distance<=4?2.5:Math.min(5,3+distance*.08);
      const pads=[initialPad,Math.max(7,initialPad),Math.max(13,initialPad),Math.max(21,initialPad)];
      const deadline=t0+40;
      for(const pad of pads){
        if(route||performance.now()>deadline)break;
        route=findPatrolPath(start,goal,id,pad,deadline);
        perf.patrolSearchLastPad=pad;
      }
    }
    if(route?.length>1&&routeAllowed(route)&&route.slice(1).every((p,i)=>safeMilitarySegment(route[i],p,id,'patrol'))){
      rememberPatrolRoute(cacheKey,route);
    }else{
      // A failed path must remain retryable after a gate opens or an obstruction moves.
      route=null;perf.patrolRouteMisses=(perf.patrolRouteMisses||0)+1;
    }
    const ms=performance.now()-t0;perf.patrolRouteLastMs=ms;
    window.__conquerAnalytics?.measure('PATROL_ROUTE',ms,{mode,distance:+distance.toFixed(2),points:route?.length||0});
    return route;
  }
  function selectCombatUnits(units,additive=false,toggle=false){
    if(!additive)selectedIds.clear();
    for(const unit of units){
      if(unit.defeated||unit.routing||unit.campState)continue;
      if(toggle&&selectedIds.has(unit.id))selectedIds.delete(unit.id);
      else selectedIds.add(unit.id);
    }
    selected=[...selectedIds].at(-1)||null;
    syncButtons();
    window.ConquerFormationPanel?.sync();
  }
  function clearCombatSelection(){
    selectedIds.clear();selected=null;selectionDrag=null;window.ConquerFleet?.clearSelection();syncButtons();
    window.ConquerFormationPanel?.sync();
  }
  function commanderCoversOrder(unit,target){
    const commander=combat.units.find(u=>u.kind==='captain'&&!u.defeated&&!u.routing);
    return !!commander&&dist(unit,commander)<=16&&dist(target,commander)<=16;
  }
  function issueMove(unit,p,quiet=false){
    if(unit.defeated||unit.routing||unit.campState){
      if(!quiet)status('Unit cannot receive orders');
      return false;
    }
    // The knight's 16U command beacon takes precedence over the subordinate
    // sergeant's 6U personal order radius when both endpoints are covered.
    // /camp is a direct-control prototype: troops must be able to march
    // beyond the yellow settlement radius to establish a field camp.
    // Preserve the 16U knight command rule for the regular combat mode.
    if(unit.kind==='squad'&&!window.__CONQUER_CAMP_MODE__&&!commanderCoversOrder(unit,p)){
      if(!quiet)status('Out of captain command beacon (16U)');
      return false;
    }
    // A unit on the walls comes down by the nearest stair first.
    if(unit.wall||unit.climbing){
      const legs=planLegs(unit,{ground:point(p.x,p.y)});
      if(!legs){if(!quiet)status('No stair leads down from this wall');return false}
      unit.legs=legs;unit.target=null;unit.path=null;
      if(!quiet){changed();status('Coming down from the wall')}
      return true;
    }
    const target=point(p.x,p.y),path=infantryRoute(unit,target,unit.id,unit.kind);
    if(!path){
      if(!quiet)status('No traversable route — cliff, terrain or obstruction blocks the order');
      return false;
    }
    unit.target=target;unit.path=path.map(p=>({x:p.x,y:p.y}));unit.pathIndex=1;
    if(!quiet){changed();status((unit.kind==='squad'?'Pikemen':unit.kind==='patrol'?'Patrol':unit.kind==='captain'?'Captain':'Knight')+' marching via valid terrain')}
    return true;
  }
  // Barracks recall is an internal duty order, not subject to the knight beacon.
  function recallCampUnit(unit,home){
    if(unit.defeated||unit.routing)return false;
    const target=point(home.x,home.y),path=infantryRoute(unit,target,unit.id,unit.kind);
    if(!path)return false;
    unit.target=target;unit.path=path.map(p=>({x:p.x,y:p.y}));unit.pathIndex=1;
    return true;
  }
  function issueGroupMove(target){
    if(window.__CONQUER_ATTACK_MODE__)return armyGroupMove(target);
    const units=combat.units.filter(u=>selectedIds.has(u.id)&&!u.defeated&&!u.routing);
    if(!units.length)return;
    // Clicking an enemy regiment with regiments selected is an attack order (battle AI lock
    // target: they approach, charge inside the range, pursue if it breaks).
    const foe=(combat.enemy||[]).filter(u=>u.regimentId&&!u.defeated&&dist(u,target)<1.1).sort((a,b)=>dist(a,target)-dist(b,target))[0];
    const attacked=foe&&window.ConquerFormationGame?.handleGroupAttack?.(units,foe);
    if(attacked){changed();status(attacked.ordered+' reggimenti all’attacco di '+attacked.target);return}
    // A selection made only of regiment soldiers is ordered as formations (shared route).
    const formed=window.ConquerFormationGame?.handleGroupMove(units,target);
    if(formed){changed();status(formed.moved+'/'+formed.total+' reggimenti in marcia');return}
    const centroid={x:units.reduce((sum,u)=>sum+u.x,0)/units.length,y:units.reduce((sum,u)=>sum+u.y,0)/units.length};
    let moved=0,outsideCommand=0,unreachable=0;
    for(const unit of units){
      // Preserve formation without hiding why individual orders were refused.
      const goal=point(target.x+unit.x-centroid.x,target.y+unit.y-centroid.y);
      if(unit.kind==='squad'&&!window.__CONQUER_CAMP_MODE__&&!commanderCoversOrder(unit,goal)){
        outsideCommand++;
        continue;
      }
      if(issueMove(unit,goal,true))moved++;
      else unreachable++;
    }
    if(moved)changed();
    if(State.clock.speed===0&&moved)
      status(moved+'/'+units.length+' ordini ricevuti · tempo in pausa: premi 1× per muovere le truppe');
    else if(outsideCommand||unreachable)
      status(moved+'/'+units.length+' ordini accettati'+
        (outsideCommand?' · '+outsideCommand+' fuori raggio capitano (16U)':'')+
        (unreachable?' · '+unreachable+' senza percorso':''));
    else status(moved+' unit(s) marching');
  }
  function whiteBoundaryPoints(){
    const automatic=circles().filter(c=>c.mode==='allow');
    const last=combat.strokes.at(-1);
    const signature=automatic.map(c=>[c.x,c.y,c.r].join(':')).join('|')+'|'+combat.strokes.length+'|'+
      (last?[last.x,last.y,last.r,last.mode].join(':'):'');
    const signatureChanged=signature!==whiteBoundarySignature;
    if(!window.ConquerCombatRules.shouldRebuildBoundary(painting,whiteBoundaryCache.length>0,signatureChanged))return whiteBoundaryCache;
    whiteBoundarySignature=signature;whiteBoundaryRevision++;
    const center=activeWell()||{x:WORLD/2,y:WORLD/2};
    const points=window.ConquerCombatRules.orderedBoundaryPoints(
      p=>areaState(p).allowed,WORLD,1.25,center);
    whiteBoundaryCache=points;
    // The contour is already ordered. Never apply the branch-prone greedy
    // neighbor trace to it or patrols can reverse along a short fragment.
    whiteBoundaryLoopCache=points.map((_,i)=>i);
    patrolRouteCache.clear();
    for(const unit of combat.units)if(unit.kind==='patrol'&&!unit.circleSectorId){
      unit.patrolLoopPosition=null;unit.patrolBoundaryIndex=null;unit.patrolPreviousIndex=null;
    }
    spacePatrols(points,whiteBoundaryLoopCache);
    return points;
  }
  function spacePatrols(boundary=whiteBoundaryPoints(),loop=whiteBoundaryLoopCache){
    const patrols=combat.units.filter(u=>u.kind==='patrol'&&!u.defeated&&!u.circleSectorId&&u.patrolMode!=='town');
    if(!patrols.length||!boundary.length||!loop.length)return;
    patrols.forEach((unit,i)=>{
      const loopPosition=Math.floor(i*loop.length/patrols.length)%loop.length;
      unit.patrolLoopPosition=loopPosition;
      unit.patrolAnchorIndex=loop[loopPosition];
      unit.patrolBoundaryIndex=null;unit.patrolPreviousIndex=null;unit.patrolDirection=1;
      unit.target=null;unit.path=null;unit.pathIndex=1;unit.nextPatrolAt=0;unit.patrolProbeOffset=0;
    });
  }

  // Zone patrols stay inside a REAL CIRCLE compartment. The sampled walk
  // points are on accessible ground just behind its physical boundary; the
  // normal patrol A* still enforces cliffs, wall crossings and White Zone.
  function circlePatrolPoints(sectorId){
    const circle=window.ConquerCircle;
    if(!sectorId||!circle?.getStatus?.().ready)return[];
    const revision=circle.getStatus().revision||0;
    const key=sectorId+':'+revision+':'+patrolNavRevision;
    if(circlePatrolWaypointsCache.has(key))return circlePatrolWaypointsCache.get(key);
    if(circlePatrolWaypointsCache.size>64)circlePatrolWaypointsCache.clear();
    const sector=circle.getSnapshot()?.compartments?.find(c=>c.id===sectorId);
    if(!sector){circlePatrolWaypointsCache.set(key,[]);return[]}
    const contour=sector.polygon||[],anchor=sector.anchors?.find(p=>circle.sectorAt(p)===sectorId)||sector.centroid;
    const clear=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&
      circle.sectorAt(p)===sectorId&&areaState(p).allowed&&cliffClearForFootprint(p,'patrol');
    const points=[];
    if(contour.length&&anchor){
      const count=Math.min(48,contour.length);
      for(let i=0;i<count;i++){
        const pointOnEdge=contour[Math.floor(i*contour.length/count)];
        if(!pointOnEdge||!Number.isFinite(pointOnEdge.x)||!Number.isFinite(pointOnEdge.y))continue;
        for(const blend of [.12,.24,.4,.6,.8,1]){
          const p={x:pointOnEdge.x*(1-blend)+anchor.x*blend,
            y:pointOnEdge.y*(1-blend)+anchor.y*blend};
          if(clear(p)){
            if(!points.length||dist(points.at(-1),p)>=.75)points.push(p);
            break;
          }
        }
      }
    }
    if(points.length<2)for(const p of sector.anchors||[])if(clear(p)&&
      (!points.length||dist(points.at(-1),p)>=.75))points.push({x:p.x,y:p.y});
    const result=points.length>=2?points:[];
    circlePatrolWaypointsCache.set(key,result);
    return result;
  }
  // Town round (MIL-RES-01): the patrol walks the completed roads inside the Yellow Zone, in a loop
  // around the village well. Samples every ~2U along each road, ordered by angle round the well.
  let townRoundCache=null,townRoundKey='';
  function townRoundPoints(){
    const well=activeWell();if(!well)return[];
    const roads=State.structures.filter(s=>s.type==='road'&&s.a&&s.b&&!underConstruction(s));
    const key=roads.length+':'+State.structures.length+':'+patrolNavRevision+':'+whiteBoundaryRevision;
    if(townRoundCache&&key===townRoundKey)return townRoundCache;
    const pts=[];
    for(const r of roads){
      const L=Math.hypot(r.b.x-r.a.x,r.b.y-r.a.y),n=Math.max(1,Math.round(L/2));
      for(let i=0;i<=n;i++){
        const p={x:r.a.x+(r.b.x-r.a.x)*i/n,y:r.a.y+(r.b.y-r.a.y)*i/n},a=areaState(p);
        if(a.allowed&&a.yellow&&dist(p,well)>2&&cliffClearForFootprint(p,'patrol'))pts.push(p);
      }
    }
    const angle=p=>Math.atan2(p.y-well.y,p.x-well.x);
    pts.sort((a,b)=>angle(a)-angle(b)||dist(a,well)-dist(b,well));
    const out=[];for(const p of pts)if(!out.length||dist(out.at(-1),p)>=1.5)out.push(p);
    townRoundCache=out.length>=2?out:[];townRoundKey=key;
    return townRoundCache;
  }
  function patrolDestination(unit,skip=0){
    if(unit.patrolMode==='town'&&!unit.circleSectorId){
      const round=townRoundPoints();if(!round.length)return null;
      let position=Number.isInteger(unit.patrolLoopPosition)&&unit.patrolLoopPosition<round.length?unit.patrolLoopPosition:-1;
      const initial=position<0;
      if(initial){position=0;let best=Infinity;round.forEach((p,i)=>{const d=dist(unit,p);if(d<best){best=d;position=i}})}
      position=(position+(skip+(initial?0:1)))%round.length;
      unit.patrolLoopPosition=position;
      return round[position];
    }
    const local=unit.circleSectorId?circlePatrolPoints(unit.circleSectorId):[];
    // Never silently patrol the White Zone while a valid sector is assigned.
    if(unit.circleSectorId&&!local.length)return null;
    const boundary=local.length?local:whiteBoundaryPoints();
    const loop=local.length?local.map((_,i)=>i):whiteBoundaryLoopCache;
    if(!boundary.length||!loop.length)return null;
    let position=Number.isInteger(unit.patrolLoopPosition)&&
      unit.patrolLoopPosition>=0&&unit.patrolLoopPosition<loop.length?unit.patrolLoopPosition:-1;
    const initial=position<0;
    if(initial&&Number.isInteger(unit.patrolAnchorIndex)){
      position=loop.indexOf(unit.patrolAnchorIndex);
    }
    if(position<0){
      // First assignment only: find the closest perimeter sample.
      position=0;let bestD=dist(unit,boundary[loop[0]]);
      for(let i=1;i<loop.length;i++){
        const d=dist(unit,boundary[loop[i]]);
        if(d<bestD){bestD=d;position=i}
      }
    }
    // Once established, progress by sequence number, not distance to the
    // previous raw border sample. Inward-adjusted waypoints and sparse
    // corners may be farther than 3.25U, which previously reset the patrol
    // to the same waypoint forever.
    const direction=unit.patrolDirection<0?-1:1;
    position=(position+direction*(skip+(initial?0:1))*PATROL_LOOP_STRIDE)%loop.length;
    if(position<0)position+=loop.length;
    unit.patrolLoopPosition=position;unit.patrolBoundaryIndex=loop[position];
    unit.patrolAnchorIndex=null;unit.patrolPreviousIndex=null;
    return boundary[loop[position]];
  }
  function patrolSafeWaypoint(candidate,sectorId=null){
    if(!candidate)return null;
    const clear=p=>areaState(p).allowed&&cliffClearForFootprint(p,'patrol')&&
      (!sectorId||window.ConquerCircle?.sectorAt?.(p)===sectorId);
    if(clear(candidate))return candidate;
    // Samples of the White Zone perimeter may overlap a wall, house or
    // blocked doorway. Shift a short distance inside the permitted area.
    const center=activeWell()||{x:WORLD/2,y:WORLD/2};
    const angle=Math.atan2(center.y-candidate.y,center.x-candidate.x);
    for(const radius of [.5,1,1.5,2,2.5]){
      for(const turn of [0,-Math.PI/4,Math.PI/4,-Math.PI/2,Math.PI/2,Math.PI]){
        const a=angle+turn;
        const p={x:candidate.x+Math.cos(a)*radius,y:candidate.y+Math.sin(a)*radius};
        if(clear(p))return p;
      }
    }
    return null;
  }
  function updatePatrols(now){
    for(const unit of combat.units){
      if(unit.kind!=='patrol'||unit.defeated||unit.routing||unit.campState||unit.target||now<(unit.nextPatrolAt||0))continue;
      // Defensive geometry can change during construction or siege. An old
      // CIRCLE id is no longer a valid assignment: release it to the reserve.
      if(unit.circleSectorId&&window.ConquerCircle?.getStatus?.().ready&&
        !window.ConquerCircle?.controlState?.(unit.circleSectorId)){
        unit.circleSectorId=null;unit.patrolLoopPosition=null;
        unit.patrolProbeOffset=0;changed();
      }
      const previous=unit.patrolLoopPosition,offset=unit.patrolProbeOffset||0;
      // Only one candidate is searched per simulation tick. Searching three
      // endpoints * four increasingly wide A* windows in one tick caused
      // visible frame stalls in dense villages.
      unit.patrolLoopPosition=previous;
      const circleLength=unit.circleSectorId?circlePatrolPoints(unit.circleSectorId).length
        :unit.patrolMode==='town'?townRoundPoints().length:0;
      const target=patrolSafeWaypoint(patrolDestination(unit,offset),circleLength?unit.circleSectorId:null);
      const path=target?patrolRoute(unit,target,unit.id):null;
      if(path?.length>1){
        unit.target={x:target.x,y:target.y};
        unit.path=path.map(p=>({x:p.x,y:p.y}));
        unit.pathIndex=1;unit.patrolProbeOffset=0;unit.nextPatrolAt=now;
      }else{
        unit.patrolLoopPosition=previous;
        unit.patrolProbeOffset=(offset+1)%Math.max(1,circleLength||whiteBoundaryLoopCache.length);
        unit.nextPatrolAt=now+650;
        if(window.__conquerPerf){
          window.__conquerPerf.patrolWaypointMisses=(window.__conquerPerf.patrolWaypointMisses||0)+1;
        }
      }
    }
  }
  function recruitKnight(){
    startUnits();
    const cap=window.ConquerSiege?.capacity?.()||{};
    const limit=Math.min(cap.knights||0,cap.horses||0);
    const active=combat.units.filter(u=>u.kind==='knight'&&!u.defeated).length;
    if(active>=limit){status('Recruitment requires 1 noble room and 1 stable space per knight (5 horses per stable).');return false}
    const quarters=State.structures.find(s=>!s.destroyed&&!underConstruction(s)&&
      ['tower','built','gate'].includes(s.type)&&s.functions?.includes('nobleRoom'));
    const home=quarters?structureCenter(quarters):activeWell();
    if(!home){status('No eligible completed noble quarters or settlement origin');return false}
    const base=point(home.x+1.25,home.y+.9);
    const spawn=pointBlockedForPeasant(base,'new-knight')?point(home.x,home.y):base;
    combat.units.push({id:'combat-recruited-knight-'+uid(),kind:'knight',x:spawn.x,y:spawn.y,target:null});
    visibilityDirty=true;changed();status('Mounted knight recruited · '+(active+1)+' / '+limit);
    draw();return true;
  }
  // A patrol takes two soldiers of the Barracks reserve (settlement-soldiers.js) and leaves from the
  // Barracks: 'white' walks the White Zone border, 'town' the round of the village roads.
  function patrolHome(well){
    const barracks=State.structures.find(s=>!s.destroyed&&!underConstruction(s)&&['tower','built','gate'].includes(s.type)&&
      s.functions?.some((fn,i)=>fn==='barracks'&&(window.ConquerSiege?.allowed?.(s,i,fn)??true)));
    const c=barracks?structureCenter(barracks):null;
    return c&&areaState(c).allowed?c:well;
  }
  function addPatrol(mode='white'){
    const well=activeWell();
    if(!well){status('Found the settlement before adding a patrol');return false}
    const soldiers=window.ConquerSoldiers;
    if(soldiers&&soldiers.free()<soldiers.PATROL_MEN){
      status('A patrol takes '+soldiers.PATROL_MEN+' free soldiers: enlist them in the Barracks');return false;
    }
    const town=mode==='town';
    if(town&&!townRoundPoints().length){status('Town round: build roads inside the Yellow Zone first');return false}
    startUnits();
    const home=soldiers?patrolHome(well):well;
    const index=combat.units.filter(u=>u.kind==='patrol').length;
    const angle=index*Math.PI*.77,radius=2.4+(index%3)*.45;
    let spawn=point(home.x+Math.cos(angle)*radius,home.y+Math.sin(angle)*radius);
    if(!areaState(spawn).allowed||pointBlockedForPeasant(spawn,'combat-patrol'))spawn={x:well.x,y:well.y};
    const unit={id:'combat-patrol-'+uid(),kind:'patrol',x:spawn.x,y:spawn.y,target:null,patrolDirection:1};
    if(town)unit.patrolMode='town';
    combat.units.push(unit);
    soldiers?.invalidate();spacePatrols();
    visibilityDirty=true;changed();status((town?'Town round':'White Zone patrol')+' added · 2 pikemen');draw();return true;
  }
  function dropPatrol(index){
    const [removed]=combat.units.splice(index,1);
    if(selected===removed.id)selected=null;
    selectedIds.delete(removed.id);
    return removed;
  }
  function removePatrol(mode=null){
    let index=-1;for(let i=combat.units.length-1;i>=0;i--){
      const u=combat.units[i];
      if(u.kind==='patrol'&&!u.circleSectorId&&(!mode||(mode==='town')===(u.patrolMode==='town'))){index=i;break}
    }
    if(index<0){status(mode==='town'?'No town round to remove':'No patrol to remove');return false}
    const removed=dropPatrol(index);
    window.ConquerSoldiers?.invalidate();spacePatrols();
    visibilityDirty=true;changed();status((removed.patrolMode==='town'?'Town round':'Patrol')+' back to the Barracks');draw();return true;
  }
  // The reserve no longer covers n patrols: the last ones go back, free patrols before zone ones.
  function withdrawPatrols(n){
    let done=0;
    for(const sector of [false,true])for(let i=combat.units.length-1;i>=0&&done<n;i--){
      const u=combat.units[i];
      if(u.kind!=='patrol'||u.defeated||u.lost||u.ward||!!u.circleSectorId!==sector)continue;
      dropPatrol(i);done++;
    }
    if(done){spacePatrols();visibilityDirty=true;changed();draw()}
    return done;
  }

  // Assignment is a transfer of an existing patrol, not the creation of
  // new soldiers. Without CIRCLE, patrols remain on the White Zone perimeter.
  function assignCirclePatrol(sectorId,delta){
    const circle=window.ConquerCircle,valid=!!circle?.getStatus?.().ready&&
      circle.getSnapshot()?.compartments?.some(c=>c.id===sectorId);
    if(!valid||!Number.isInteger(delta)||Math.abs(delta)!==1)return false;
    const candidates=combat?.units?.filter(u=>u.kind==='patrol'&&!u.defeated) || [];
    const unit=delta>0?candidates.find(u=>!u.circleSectorId):
      candidates.findLast(u=>u.circleSectorId===sectorId);
    if(!unit)return false;
    unit.circleSectorId=delta>0?sectorId:null;
    unit.target=null;unit.path=null;unit.pathIndex=1;unit.nextPatrolAt=0;
    unit.patrolLoopPosition=null;unit.patrolAnchorIndex=null;unit.patrolProbeOffset=0;
    spacePatrols();
    visibilityDirty=true;changed();draw();
    return true;
  }

  function spawnOccupants(){
    const out=[];
    for(const unit of combat.units.concat(combat.enemy)){
      if(unit.defeated||unit.stats?.hp<=0||unit.campState==='barracks')continue;
      if(unit.campState==='camped'){
        out.push({x:unit.x+.15,y:unit.y+.85,r:.22});continue;
      }
      for(const [ox,oy] of militaryOffsets(unit.kind))out.push({x:unit.x+ox,y:unit.y+oy,r:unit.kind==='knight'?.30:.22});
    }
    return out;
  }
  function civilSpawnPosition(p,house,resident){
    const motion=residentMotion.get(resident.id);
    return motion?motionPosition(motion,performance.now()):civilianLegalPosition(p,house);
  }
  function archers(){
    const now=performance.now();
    if(now<nextArcherRosterAt&&State.structures.length===archerRosterSize)return archerRoster;
    nextArcherRosterAt=now+1000;
    archerRosterSize=State.structures.length;
    const active=new Set(),out=[];
    function put(id,p,visualZ,h,face=null,foot=null){
      active.add(id);
      let shooter=archerCache.get(id);
      if(!shooter){shooter={id,clock:0};archerCache.set(id,shooter)}
      shooter.x=p.x;shooter.y=p.y;shooter.h=h;shooter.visualZ=visualZ;
      shooter.nx=face?.nx??null;shooter.ny=face?.ny??null;shooter.foot=foot;
      shooter.terrainAt=terrainElevation;out.push(shooter);
    }
    // Only the men stationed in the towers. Gates and castle sections have no posts of their own:
    // whoever defends them is a man on the walls or on the ground (mobileArchers).
    for(const s of State.structures){
      if(s.type!=='tower'||underConstruction(s))continue;
      // Combat shooters are exactly the staffed slots shown by the Builder.
      // No unassigned tower fires and slits have outward firing arcs.
      for(const slot of window.ConquerSiege?.occupiedArcherSlots(s)||[]){
        put(slot.id,slot.p,slot.visualZ,slot.h,['slit','bartizan'].includes(slot.kind)?slot:null,slot.foot||null);
        // The staffed post can be shot at; a hit that beats the cover kills that archer.
        const sh=archerCache.get(slot.id),tower=s;
        // A slit (or a bartizan's loops) covers 90% of the arrows, the merlons of a battlemented roof 70%.
        sh.post={cover:slot.kind==='roof'?.7:.9,hit(){tower.archerCount=Math.max(0,(window.ConquerSiege?.stationedArchers(tower)||0)-1);nextArcherRosterAt=0}};
        // From the roof the arrows are incendiary: they can set the wooden siege engines alight.
        sh.onLoose=slot.kind==='roof'?fireArrowAt:null;
        // A tower garrisoned with crossbowmen (tower.archerProfile 'crossbow') looses bolts:
        // ConquerCombatRules.rangedProfile reads the shooter's own profile.
        sh.profile=tower.archerProfile==='crossbow'?'crossbow':undefined;
      }
    }
    for(const key of archerCache.keys())if(!active.has(key))archerCache.delete(key);
    archerRoster=out;
    return archerRoster;
  }
  function mobileArchers(units){
    const out=[];
    for(const u of units){
      if((u.kind!=='archer'&&u.combatKind!=='archer')||!livingUnit(u)||u.routing||u.climbing||u.campState)continue;
      // in a regiment only the first two ranks shoot (rearRank, formation-game.js); not on the walls
      if(u.rearRank&&!u.wall)continue;
      let shooter=mobileArcherCache.get(u);
      if(!shooter){shooter={id:u.id,owner:u,clock:0,terrainAt:terrainElevation};mobileArcherCache.set(u,shooter)}
      shooter.x=u.x;shooter.y=u.y;shooter.h=terrainElevation(u)+(u.z||0);shooter.visualZ=shooter.h+.6;
      out.push(shooter);
    }
    return out;
  }
  // ---------- walls: troops on the wall walks (settlement-wallwalk.js) ----------
  // A unit is on the ground, climbing (a tower stair or an assault ladder/tower) or on
  // a wall walk: u.wall={wallId,t}, u.z = height above the terrain. Orders become legs:
  // ground route -> climb -> walk along the walls -> climb down -> ground route.
  // Defenders use the stairs in towers and gates; attackers come up at their storm
  // points (ladders, assault towers) and come down inside through the stairs.
  const WW=()=>window.ConquerWallWalk;
  const CLIMB_S=1.6,THINK_S=1;
  const livingUnit=u=>!!u&&!u.defeated&&!(u.stats&&u.stats.hp<=0);
  function unitWall(u){
    if(!u.wall)return null;
    const ww=WW(),e=ww?.edgeOf(u.wall.wallId);
    if(e)return u.wall;
    // The wall under him fell or was split: stay on what is left, or come down.
    const loc=ww?.locate(u,.6);
    if(loc){u.wall={wallId:loc.wallId,t:loc.t};u.z=loc.z;return u.wall}
    u.wall=null;u.z=0;return null;
  }
  const levelOf=u=>u.climbing?'climb':u.onKeep?'keep:'+u.onKeep:unitWall(u)?'wall:'+WW().component(u.wall):'ground';
  // Personal space on open ground includes a footman's equipment. Keep it
  // smaller than the 1U melee reach so facing ranks can exchange blows.
  // perf.meleeSnapshot (FORMATION-MOVE): the melee "same level" check samples the segment between two
  // men with the peasant obstacle snapshot, as routes and the formation engine do. Without it every
  // sample scanned all State.structures (the MOVE-LAG-261116 pattern): on the TEST map (167 structures)
  // 578 instead of 33 µs a check, at ~8000 checks a second in a 1960-man melee. Same answers
  // (qa/perf/formation-move-probe.cjs). Rebuilt when the navigation topology changes, or every 200
  // combat ticks, as in formation-game.js.
  let meleeParts=null,meleePartsKey='',meleePartsTick=0,combatTicks=0;
  function meleeObstacles(){
    if(typeof peasantObstacleSnapshot!=='function')return null;
    const key=(typeof navPerf!=='undefined'?navPerf.navInvalidations||0:0)+':'+(State.structures?.length||0);
    if(!meleeParts||key!==meleePartsKey||combatTicks-meleePartsTick>200){meleePartsKey=key;meleePartsTick=combatTicks;meleeParts=peasantObstacleSnapshot()}
    return meleeParts;
  }
  const FOOT_SPACING=.30;
  const footCells=new Map(),footCellOf=new Map();
  const occupiesFootSpace=u=>livingUnit(u)&&!u.wall&&!u.climbing&&!u.onKeep&&
    u.campState!=='camped'&&u.campState!=='barracks'&&!u.atRam&&!u.digging&&!u.assault&&!u.neutral&&
    (u.kind==='infantry'||u.kind==='archer'||u.kind==='captain'||(!u.kind&&u.combatKind==='infantry'));
  const footCellKey=(x,y)=>x*1024+y;
  function indexFoot(u){
    const key=footCellKey(Math.floor(u.x/FOOT_SPACING),Math.floor(u.y/FOOT_SPACING));
    const prev=footCellOf.get(u);
    if(prev===key)return;
    if(prev!==undefined)footCells.get(prev).delete(u);
    let bucket=footCells.get(key);
    if(!bucket){bucket=new Set();footCells.set(key,bucket)}
    bucket.add(u);footCellOf.set(u,key);
  }
  function blockingFoot(u,x,y){
    const cx=Math.floor(x/FOOT_SPACING),cy=Math.floor(y/FOOT_SPACING);
    for(let i=cx-1;i<=cx+1;i++)for(let j=cy-1;j<=cy+1;j++){
      const bucket=footCells.get(footCellKey(i,j));if(!bucket)continue;
      for(const other of bucket){
        if(other===u||other.wall||other.climbing||other.onKeep)continue;
        const dx=x-other.x,dy=y-other.y,d2=dx*dx+dy*dy;
        if(d2>=FOOT_SPACING*FOOT_SPACING)continue;
        // A legacy save or spawn can start in penetration. Allow it to move out.
        const ox=u.x-other.x,oy=u.y-other.y;
        if(d2<=ox*ox+oy*oy+1e-10)return other;
      }
    }
    return null;
  }
  // Return true only if the requested position was reached. A blocked rank
  // keeps its waypoint, and can slide toward the goal if a flank is clear.
  function moveFoot(u,x,y){
    if(!footCellOf.has(u)){u.x=x;u.y=y;return true}
    const blocker=blockingFoot(u,x,y);
    if(!blocker){u.x=x;u.y=y;indexFoot(u);return true}
    if((blocker.faction||'realm')!==(u.faction||'realm'))return false;
    // Men falling back press through a gate together (a crowd, not a file): one falling back does
    // not stop for a friend (nor for one already arrived and standing past the gate). A file of 77 men passed the inner gate at 0.4 a second (ASSEDIO 22/12/2026).
    if(u.retreatTo||(u.retreatInside&&u.retreatInside===u.legs)){u.x=x;u.y=y;indexFoot(u);return true}
    const dx=x-u.x,dy=y-u.y;
    const cross=dx*(blocker.y-u.y)-dy*(blocker.x-u.x);
    const side=cross===0?(u.id<blocker.id?1:-1):Math.sign(cross);
    for(const s of [side,-side]){
      const to={x:u.x+.5*dx+s*.866*dy,y:u.y+.5*dy-s*.866*dx};
      if(to.x<0||to.y<0||to.x>WORLD||to.y>WORLD||blockingFoot(u,to.x,to.y))continue;
      if(!safeMilitarySegment(u,to,u.id,u.kind||'infantry'))continue;
      u.x=to.x;u.y=to.y;indexFoot(u);break;
    }
    return false;
  }
  function prepareFootMovement(dt){
    combatTicks++;
    footCells.clear();footCellOf.clear();
    for(const team of [combat.units,combat.enemy])for(const u of team)if(occupiesFootSpace(u))indexFoot(u);
    // Saves and fresh spawns may already overlap, even when both men are
    // engaged and have no movement order. Ease apart through walkable space.
    let moved=false;
    for(const u of footCellOf.keys()){
      const other=blockingFoot(u,u.x,u.y);
      if(!other)continue;
      const dx=u.x-other.x,dy=u.y-other.y,d=Math.hypot(dx,dy);
      const angle=d>1e-5?Math.atan2(dy,dx):(peasantHash(String(u.id))%360)*Math.PI/180;
      const step=Math.min(FOOT_SPACING-d+.0001,.8*dt);
      const to={x:u.x+step*Math.cos(angle),y:u.y+step*Math.sin(angle)};
      if(to.x<0||to.y<0||to.x>WORLD||to.y>WORLD||blockingFoot(u,to.x,to.y))continue;
      if(!safeMilitarySegment(u,to,u.id,u.kind||'infantry'))continue;
      u.x=to.x;u.y=to.y;indexFoot(u);moved=true;
    }
    return moved;
  }
  function groundLeg(from,to,u){
    let path=infantryRoute(from,to,u.id,u.kind||'knight');
    // The last stretch may lie inside a wall's clearance (a ladder foot, a gate mouth):
    // route to just short of it, then step in. Never walk through masonry.
    if(!path){
      const d=Math.hypot(to.x-from.x,to.y-from.y);
      if(d<1.5)path=[from,to];
      else{
        const k=.9/d,near={x:to.x+(from.x-to.x)*k,y:to.y+(from.y-to.y)*k},r=infantryRoute(from,near,u.id,u.kind||'knight');
        path=r?[...r,to]:[from];
      }
    }
    return{kind:'ground',points:path.map(p=>({x:p.x,y:p.y,z:0}))};
  }
  const climbLeg=(access,up)=>{
    const top=WW().at(access.entry),bottom={x:access.ground.x,y:access.ground.y,z:0};
    return{kind:'climb',from:up?bottom:top,to:up?top:bottom,duration:CLIMB_S,elapsed:0,
      toWall:up?{wallId:access.entry.wallId,t:access.entry.t}:null,stagger:access.stagger||0};
  };
  function accesses(kind){
    const ww=WW();if(!ww)return[];
    const stairs=ww.stairs().map(s=>({id:s.id,ground:s.ground,entry:s.entry,comp:ww.component(s.entry)}));
    if(kind!=='storm')return stairs;
    return(combat.storms||[]).filter(s=>!s.burnt&&!s.goal&&s.kind!=='mantlet'&&ww.edgeOf(s.wallId)).map(s=>({id:s.id,ground:s.foot,entry:{wallId:s.wallId,t:s.t},comp:ww.component({wallId:s.wallId})}));
  }
  const best=(list,score)=>{let b=null,bs=Infinity;for(const a of list){const s=score(a);if(s<bs){bs=s;b=a}}return b};
  // Legs from where the unit is to target {wall:{wallId,t}} or {ground:{x,y}}.
  // up/down: which accesses may be used to climb and to come down.
  // approach(access): the caller's own ground leg to the access (null: not yet, or no way).
  function planLegs(u,target,{up='stairs',down='stairs',approach=null}={}){
    const ww=WW();if(!ww)return null;
    const legs=[],here=unitWall(u);let pos={x:u.x,y:u.y};
    if(here&&target.wall&&ww.component(here)===ww.component(target.wall)){
      const r=ww.route(here,target.wall);return r?[{kind:'wall',points:r.points,end:target.wall}]:null;
    }
    if(here){
      const hc=ww.component(here),goal=target.wall?ww.at(target.wall):target.ground;
      const a=best(accesses(down).filter(a=>a.comp===hc),a=>(ww.route(here,a.entry)?.length??Infinity)+Math.hypot(a.ground.x-goal.x,a.ground.y-goal.y));
      if(!a)return null;
      legs.push({kind:'wall',points:ww.route(here,a.entry).points,end:a.entry},climbLeg(a,false));
      pos=a.ground;
    }
    if(target.ground){legs.push(groundLeg(pos,target.ground,u));return legs}
    const tc=ww.component(target.wall);
    const a=best(accesses(up).filter(a=>a.comp===tc),a=>Math.hypot(a.ground.x-pos.x,a.ground.y-pos.y)+(ww.route(a.entry,target.wall)?.length??Infinity));
    if(!a)return null;
    const walk=approach?approach(a):groundLeg(pos,a.ground,u);if(!walk)return null;
    legs.push(walk,climbLeg(a,true));
    const r=ww.route(a.entry,target.wall);if(r)legs.push({kind:'wall',points:r.points,end:target.wall});
    return legs;
  }
  // Advance a unit along its legs; men stop to fight while engaged.
  function stepLegs(u,dt,speed){
    if((u.engaged&&!u.retreatTo&&!footCellOf.has(u))||!u.legs?.length)return false;
    let budget=dt*speed,moved=false;
    while(budget>1e-6&&u.legs?.length){
      const leg=u.legs[0];
      if(leg.kind==='climb'){
        if(leg.stagger>0){const w=Math.min(leg.stagger,budget/speed);leg.stagger-=w;budget-=w*speed;continue}
        const use=Math.min(leg.duration-leg.elapsed,budget/speed);leg.elapsed+=use;budget-=use*speed;
        const k=Math.min(1,leg.elapsed/leg.duration);
        u.x=leg.from.x+(leg.to.x-leg.from.x)*k;u.y=leg.from.y+(leg.to.y-leg.from.y)*k;u.z=leg.from.z+(leg.to.z-leg.from.z)*k;
        u.climbing=k<1;u.wall=null;moved=true;
        // An assault ladder against the Mastio's door: he stays up at the sill (onKeep).
        if(k>=1){u.legs.shift();u.climbing=false;if(leg.toWall)u.wall={...leg.toWall};else if(leg.keepId)u.onKeep=leg.keepId;else u.z=0}
        continue;
      }
      if(leg.kind==='keepClimb'){
        // Up the Mastio's outer stair (or the occupants' ladder) to the door: z from the path.
        const keep=State.structures.find(s=>s.id===leg.keepId),K=window.ConquerKeepEntrance;
        const use=Math.min(leg.duration-leg.elapsed,budget/speed);leg.elapsed+=use;budget-=use*speed;
        const k=Math.min(1,leg.elapsed/leg.duration),p=keep&&K?.climbPoint(keep,k);
        if(p){u.x=p.x;u.y=p.y;u.z=p.z-terrainElevation(p)}
        u.climbing=k<1;u.wall=null;moved=true;
        if(k>=1){u.legs.shift();u.climbing=false;u.onKeep=leg.keepId}
        continue;
      }
      if(!leg.i)leg.i=1;
      const next=leg.points[leg.i];
      if(!next){u.legs.shift();if(leg.kind==='wall'&&leg.end)u.wall={...leg.end};continue}
      const d=Math.hypot(next.x-u.x,next.y-u.y);
      if(d<.02){
        if(leg.kind==='ground'&&!moveFoot(u,next.x,next.y))break;
        u.x=next.x;u.y=next.y;leg.i++;continue;
      }
      // Over rubble a man on foot climbs at half pace (ConquerSiege.rubbleFactor); he wades a moat slowly too.
      const slow=leg.kind==='ground'?Math.max(.25,Math.min(window.ConquerSiege?.rubbleFactor?.(u)??1,moatPace(u))):1;
      const step=Math.min(d,budget*slow);
      const x=u.x+(next.x-u.x)*step/d,y=u.y+(next.y-u.y)*step/d;
      if(leg.kind==='ground'){
        const oldX=u.x,oldY=u.y;
        if(!moveFoot(u,x,y)){moved=moved||u.x!==oldX||u.y!==oldY;break}
      }else{u.x=x;u.y=y}
      budget-=step/slow;moved=true;
      if(leg.kind==='wall'){
        u.z=next.z;const loc=WW().locate(u,.8);if(loc)u.wall={wallId:loc.wallId,t:loc.t};
      }else{u.z=0;u.wall=null}
    }
    if(!u.legs?.length)u.legs=null;
    return moved;
  }
  // Send units onto a wall top (spread along it) or down to a ground point.
  function issueWallOrder(units,loc){
    const ww=WW(),e=ww.edgeOf(loc.wallId);let ok=0;
    units.forEach((u,i)=>{
      const off=(i-(units.length-1)/2)*.7/Math.max(.5,e.len),t=Math.max(0,Math.min(1,loc.t+off));
      const p=ww.at({wallId:loc.wallId,t});
      if(u.kind==='squad'&&!commanderCoversOrder(u,p))return;
      const legs=planLegs(u,{wall:{wallId:loc.wallId,t}});
      if(!legs)return;
      u.legs=legs;u.target=null;u.path=null;ok++;
    });
    if(ok)changed();
    status(ok?ok+' unit(s) sent onto the wall':'No stair (tower or gate) leads onto this wall');
    return ok;
  }
  // ---------- /assedio: the player's besieging army ----------
  // A move order puts a man on 'hold': he walks there, then answers only foes within HOLD_R and
  // walks back to his post. 'free' hands him to the attackers' own AI (sectors, rams, keep).
  // Joining an engine (a storm) gives him to its assault AI, as for the AI attackers.
  const HOLD_R=4;
  const selectedArmy=()=>armyUnits().filter(e=>selectedIds.has(e.id));
  // A route search around the castle takes 0.4-1.4 s: one per man froze the game for 8 s on a single
  // order. The latest routes are kept, and a man who starts and ends near one joins it (every stretch
  // is checked again, so a wall that fell or a new obstacle rules it out). `search` false: never search.
  const armyRoutes=[],ROUTE_JOIN=12;
  function joinArmyRoute(e,goal,parts){
    const safe=(a,b)=>safeMilitarySegment(a,b,e.id,e.kind||'infantry',parts);
    for(const pts of armyRoutes){
      if(dist(pts[0],e)>ROUTE_JOIN||dist(pts.at(-1),goal)>ROUTE_JOIN)continue;
      // On as late and off as early as the ground allows.
      let i=pts.length-1;while(i>=0&&!safe(e,pts[i]))i--;
      if(i<0)continue;
      let j=i;while(j<pts.length&&!safe(pts[j],goal))j++;
      if(j===pts.length||!pts.slice(i,j).every((p,k)=>safe(p,pts[i+k+1])))continue;
      return[{x:e.x,y:e.y,z:0},...pts.slice(i,j+1),{x:goal.x,y:goal.y,z:0}];
    }
    return null;
  }
  function armyLegs(e,goal,search=true){
    if(unitWall(e)||e.climbing)return planLegs(e,{ground:goal},{down:'stairs'})||planLegs(e,{ground:goal},{down:'storm'});
    const parts=typeof peasantObstacleSnapshot==='function'?peasantObstacleSnapshot():null;
    if(!search){
      if(safeMilitarySegment(e,goal,e.id,e.kind||'infantry',parts))return[{kind:'ground',points:[{x:e.x,y:e.y,z:0},{x:goal.x,y:goal.y,z:0}]}];
      const joined=joinArmyRoute(e,goal,parts);return joined?[{kind:'ground',points:joined}]:null;
    }
    const leg=groundLeg(e,goal,e),end=leg.points.at(-1);
    if(leg.points.length>=2&&end&&Math.hypot(end.x-goal.x,end.y-goal.y)<.6){
      if(leg.points.length>2){armyRoutes.unshift(leg.points.map(p=>({...p})));armyRoutes.length=Math.min(armyRoutes.length,6)}
      return[leg];
    }
    return legsViaGate(e,goal);
  }
  function armyOrder(e,goal,stance='hold',legs=armyLegs(e,goal)){
    if(!legs)return false;
    Object.assign(e,{assault:null,cameDown:false,campaignLegs:false,atKeep:false,stance,order:{x:goal.x,y:goal.y},orderFails:0,legs,nextThink:0});
    return true;
  }
  function armyGroupMove(target){
    const units=selectedArmy();if(!units.length)return;
    const c={x:units.reduce((s,u)=>s+u.x,0)/units.length,y:units.reduce((s,u)=>s+u.y,0)/units.length};
    // A tight block keeps the formation but squeezes long columns to at most 6U across.
    const spread=Math.max(...units.map(u=>Math.hypot(u.x-c.x,u.y-c.y)),.01),k=Math.min(1,6/spread);
    // The man in the middle finds the way, the others join it. Whoever cannot gets the order without
    // legs: holdThink finds his way, one search a tick, instead of all of them inside this click.
    let moved=0,searches=2;
    for(const u of units.slice().sort((a,b)=>dist(a,c)-dist(b,c))){
      const goal=point(target.x+(u.x-c.x)*k,target.y+(u.y-c.y)*k);
      let legs=armyLegs(u,goal,false);
      if(!legs&&searches>0&&!moved){searches--;legs=armyLegs(u,goal)}
      if(legs||moved){armyOrder(u,goal,'hold',legs||[]);moved++}
    }
    if(moved)changed();
    status(moved+'/'+units.length+' uomini in marcia'+(State.clock.speed===0&&moved?' · tempo in pausa: premi 1×':'')+(moved<units.length?' · '+(units.length-moved)+' senza percorso':''));
  }
  // A man goes up a ladder or a tower already set. A knight leaves his horse below (as one pulled from
  // the saddle: `dismounted`, profile knightFoot).
  const standingStorm=s=>!s.done&&!s.burnt&&['ladder','tower'].includes(s.kind)&&!!WW()?.edgeOf(s.wallId);
  function joinStorm(e,storm){
    Object.assign(e,{assault:storm.id,stance:'assault',order:null,legs:null,nextThink:0,cameDown:false,campaignLegs:false});
    if((e.combatKind||e.kind)==='knight'&&!e.dismounted){e.dismounted=true;e.profile='knightFoot'}
  }
  // Clicking a wall top with men selected: they join the ladder or tower on that stretch.
  function armyWallOrder(loc){
    const units=selectedArmy();if(!units.length)return;
    const storm=(combat.storms||[]).find(s=>standingStorm(s)&&s.wallId===loc.wallId);
    if(!storm){
      const p=WW()?.at(loc);if(p)armyGroupMove(p);
      status('Nessuna scala o torre su questo tratto: piazzane una, poi manda gli uomini');return;
    }
    for(const e of units)joinStorm(e,storm);
    changed();status(units.length+' uomini all\'assalto da '+(storm.kind==='ladder'?'la scala':'la torre'));
  }
  function setArmyStance(units,stance){
    let n=0;
    for(const e of units){
      if(stance==='hold'){if(!e.assault||e.wall)continue;Object.assign(e,{assault:null,stance:'hold',order:{x:e.x,y:e.y},legs:null,nextThink:0})}
      else Object.assign(e,{stance,order:null,campaignLegs:false,nextThink:0,...(e.wall||e.assault?{}:{legs:null})});
      n++;
    }
    if(n)changed();return n;
  }
  function holdThink(e,now){
    // Contact as for the AI attackers (raidThink): a man on foot closes to the foot spacing.
    const foot=occupiesFootSpace(e),stand=foot?FOOT_SPACING+.06:.7;
    if((e.engaged&&!foot)||e.climbing||unitWall(e)||now<(e.nextThink||0)||e.legs?.length)return;
    e.nextThink=now+THINK_S*1000;
    if((e.combatKind||e.kind)!=='archer'){
      const foe=best(combat.units.filter(u=>livingUnit(u)&&!u.routing&&!unitWall(u)&&!u.climbing&&Math.hypot(u.x-e.x,u.y-e.y)<=HOLD_R&&sameArea(u,e)),u=>Math.hypot(u.x-e.x,u.y-e.y));
      if(foe){
        const d=Math.hypot(foe.x-e.x,foe.y-e.y),k=(d-stand)/d;
        if(d>stand&&seekBudget>0){seekBudget--;const leg=groundLeg(e,{x:e.x+(foe.x-e.x)*k,y:e.y+(foe.y-e.y)*k},e);if(leg.points.length>=2)e.legs=[leg]}
        return;
      }
    }
    const o=e.order;
    if(!o||Math.hypot(o.x-e.x,o.y-e.y)<=1.5)return;
    let legs=armyLegs(e,o,false);
    if(!legs){
      if(seekBudget<=0){e.nextThink=0;return}
      seekBudget=0;legs=armyLegs(e,o);                                   // one search a tick for the whole army
    }
    if(legs){e.legs=legs;e.orderFails=0}
    // No way there: try again later, and after a few failures hold the ground where he stands.
    else if((e.orderFails=(e.orderFails||0)+1)>=3)e.order={x:e.x,y:e.y};
    else e.nextThink=now+4000;
  }
  // Who goes to a new engine: the AI attackers all go (the dev assault); the player's army sends
  // the men selected, or else the nearest free ones, as many as the engine needs.
  let autoRig=false;
  const STORM_MEN={ladder:6,tower:8,keep:6};
  function stormRecruits(storm){
    const legacy=combat.enemy.filter(e=>livingUnit(e)&&!e.wall);
    if(!attackMode()||autoRig)return legacy;
    const need=storm.kind==='ram'?RAM_CREW[storm.variant]+2:STORM_MEN[storm.kind]||6;
    const picked=selectedArmy().filter(e=>!e.wall&&!e.climbing);
    const pool=picked.length?picked:armyUnits().filter(e=>!e.wall&&!e.climbing&&!e.assault&&(e.combatKind||e.kind)!=='archer'&&(e.combatKind||e.kind)!=='knight')
      .sort((a,b)=>dist(a,storm.foot)-dist(b,storm.foot)).slice(0,need);
    for(const e of pool){if(standingStorm(storm))joinStorm(e,storm);else{e.stance='assault';e.order=null}}
    return pool;
  }
  // Storm points: an assault ladder or tower set against a wall (ConquerSiege.assaultCheck).
  function addStorm(kind,loc){
    const ww=WW(),f=ww.frame(loc),s=f.wall,level=structureLevel(s);
    const check=window.ConquerSiege?.assaultCheck(s,kind,kind==='tower'?level:1);
    if(!check?.ok){status('Assault refused: '+(check?.reason||'no assault rules'));return null}
    const p=ww.at(loc),face={x:p.x+f.ex*f.half,y:p.y+f.ey*f.half},heading=Math.atan2(-f.ey,-f.ex);
    const SE=window.ConquerSiegeEngines3D,walk=structureHeight(s);
    let foot,origin;
    if(kind==='ladder'){
      const d=walk*Math.tan(SE?.LADDER_LEAN??.3)+.02;
      foot={x:face.x+f.ex*d,y:face.y+f.ey*d};
      const back=SE?.LADDER_FOOT??.17;origin={x:foot.x+f.ex*back,y:foot.y+f.ey*back};
    }else{
      const name=level>1?'tower2':'tower',e=window.ConquerSiegeModel?.engines?.[name];
      const pb=e?.pivots.bridge||[.5,0,1.3],L=e?.rig.bridgeLen||.74,drop=pb[2]-walk,reach=Math.sqrt(Math.max(0,L*L-drop*drop));
      const back=pb[0]+reach-Math.min(f.half,.2);   // origin behind the face so the bridge lands on the wall top
      origin={x:face.x+f.ex*back,y:face.y+f.ey*back};
      const rear=(e?.crew?.[0]?.[0]??-1)-.2;foot={x:origin.x-f.ex*rear,y:origin.y-f.ey*rear};
    }
    const storm={id:'storm-'+uid(),kind,wallId:s.id,t:loc.t,foot,origin,heading,level};
    (combat.storms||(combat.storms=[])).push(storm);
    // Every hostile outside joins the assault (/assedio: the men the player sends).
    let n=0;
    for(const e of stormRecruits(storm)){e.assault=storm.id;e.legs=null;e.nextThink=0;n++}
    if(kind==='tower')holdAtMoat(storm,{x:p.x,y:p.y});
    changed();status((kind==='ladder'?'Ladder':'Assault tower')+' set against the wall · '+n+' attacker(s)');
    return storm;
  }
  // ---------- the Mastio: an assault ladder against its raised door ----------
  // Set by clicking the Mastio with the ladder tool (settlement-keep-entrance.js). If the way
  // in is open (stair, leaf down, or the occupants' ladder) the attackers just climb it; else
  // they go up their own ladder to the sill, cut through a raised leaf with their axes and go
  // in. Once inside they leave the field (combat.inKeep) and the keep counts as violated.
  const KEEP_BLOW_S=1.5,KEEP_AXE=4;
  function addKeepStorm(tower){
    const K=window.ConquerKeepEntrance,g=K?.ladderGeom(tower);
    if(!g||!K.entrance(tower)){status('Assault refused: the Mastio has no raised entrance');return null}
    const a=Math.atan2(g.frame.outward.y,g.frame.outward.x);
    const storm={id:'storm-'+uid(),kind:'keep',towerId:tower.id,origin:g.base,heading:a+Math.PI,clock:0,
      foot:{x:g.base.x+g.frame.outward.x*.45,y:g.base.y+g.frame.outward.y*.45}};
    (combat.storms||(combat.storms=[])).push(storm);
    let n=0;
    for(const e of stormRecruits(storm)){e.assault=storm.id;e.legs=null;e.nextThink=0;e.cameDown=false;n++}
    changed();status('Ladder set against the Mastio door · '+n+' attacker(s)');
    return storm;
  }
  function keepThink(e,storm){
    const K=window.ConquerKeepEntrance,keep=State.structures.find(s=>s.id===storm.towerId);
    if(!keep||!K?.entrance(keep)){storm.done=true;e.assault=null;return}
    if(e.onKeep||e.legs?.length)return;       // at the door: keepStep cuts the leaf or lets him in
    const open=K.access(keep);
    if(open){
      e.legs=[groundLeg(e,open,e),{kind:'keepClimb',keepId:keep.id,elapsed:0,duration:Math.max(.6,K.climbDuration(keep)/1000)}];
      return;
    }
    const walk=stormLeg(e,storm,performance.now());if(!walk)return;
    const g=K.ladderGeom(keep),i=combat.enemy.filter(x=>x.assault===storm.id).indexOf(e);
    e.legs=[walk,{kind:'climb',from:{x:g.base.x,y:g.base.y,z:0},
      to:{x:g.top.x,y:g.top.y,z:g.zTop-terrainElevation(g.top)},duration:CLIMB_S*1.2,elapsed:0,toWall:null,keepId:keep.id,stagger:Math.max(0,i)*.9}];
  }
  function keepStep(dt){
    const K=window.ConquerKeepEntrance;if(!K)return;
    for(const storm of combat.storms||[]){
      if(storm.kind!=='keep'||storm.done)continue;
      const keep=State.structures.find(s=>s.id===storm.towerId);if(!keep){storm.done=true;continue}
      const up=combat.enemy.filter(e=>e.onKeep===keep.id&&livingUnit(e)&&!e.routing);
      if(!up.length)continue;
      if(K.leafBarrier(keep)){
        storm.clock+=dt;if(storm.clock<KEEP_BLOW_S)continue;storm.clock=0;
        K.hitLeaf(keep,KEEP_AXE*up.length);storm.blows=(storm.blows||0)+1;
        continue;
      }
      for(const e of up)enterKeep(e,keep);
    }
  }
  function enterKeep(e,keep){
    combat.enemy=combat.enemy.filter(x=>x!==e);
    (combat.inKeep||(combat.inKeep=[])).push({id:e.id,keepId:keep.id,faction:e.faction});
    const ent=keep.keepEntrance;if(ent)ent.intruders=(ent.intruders||0)+1;
    if(ent?.intruders===1)status('Gli assalitori sono entrati nel mastio!');
    changed();if(typeof renderFunctionPanel==='function')renderFunctionPanel();
  }
  // ---------- the ram: battering a gate in ----------
  // A ram storm stands before a gate's door with its head just short of it. The first
  // four attackers man it (the model's crew posts), the others wait behind; with two or
  // more at their posts it swings (1.8 s) and every blow hits the door
  // (ConquerSiege.attackStructure 'door'). When the door gives, everyone goes in.
  const RAM_CYCLE=1.8,RAM_BLOW=.72,RAM_REACH=3.81/3.5,RAM_LIGHT_REACH=2.61/3.5,RAM_FORCE_PER_MAN=.04;
  // Two rams: 'light', a beam carried by 4 men (agile like a ladder, the men in the open), and
  // 'covered', the wheeled shed of the model worked by 8 (heavier; its roof stops 90% of the
  // arrows and all the stones on the men at their posts, but fire arrows can catch it).
  const RAM_CREW=Object.freeze({light:4,covered:8});
  function addRamStorm(gate,variant='covered'){
    const check=window.ConquerSiege?.assaultCheck(gate,'ram');
    if(!check?.ok){status('Assault refused: '+(check?.reason||'no assault rules'));return null}
    const a=Number(gate.angle)||0,out={x:Math.cos(a),y:Math.sin(a)},half=rectDims(gate).w/2;
    // The light ram's head is shorter (ramLight: 2.3 m + the swing): it stands closer.
    const back=(variant==='light'?RAM_LIGHT_REACH:RAM_REACH)-.04,origin={x:gate.x+out.x*(half+back),y:gate.y+out.y*(half+back)};
    const storm={id:'storm-'+uid(),kind:'ram',variant:RAM_CREW[variant]?variant:'covered',gateId:gate.id,origin,heading:a+Math.PI,clock:0,
      foot:{x:origin.x+out.x*1.2,y:origin.y+out.y*1.2}};
    (combat.storms||(combat.storms=[])).push(storm);
    let n=0;
    for(const e of stormRecruits(storm)){e.assault=storm.id;e.legs=null;e.nextThink=0;e.cameDown=false;n++}
    holdAtMoat(storm,{x:gate.x,y:gate.y});
    changed();status('Ram set against the gate · '+n+' attacker(s)');
    return storm;
  }
  const ramPlace=s=>({x:s.origin.x,y:s.origin.y,heading:s.heading});
  function ramPosts(storm){
    const SE=window.ConquerSiegeEngines3D;
    // ConquerSiegeEngines3D.crew: 4 posts at the light ram, 8 under the covered shed.
    return SE?SE.crew(storm.variant==='light'?'ramLight':'ram',ramPlace(storm)):[storm.origin];
  }
  function ramCrew(storm){
    const posts=ramPosts(storm),crew=combat.enemy.filter(e=>e.assault===storm.id&&livingUnit(e)&&!e.routing);
    return crew.map((e,i)=>({e,post:posts[i]||null}));
  }
  function ramThink(e,storm){
    const crew=ramCrew(storm),i=crew.findIndex(c=>c.e===e);if(i<0)return;
    // Beyond the four posts the others wait in a loose rank behind the ram.
    const k=i-ramPosts(storm).length,a=storm.heading+Math.PI/2;
    const spot=crew[i].post||{x:storm.foot.x+Math.cos(a)*((k%3)-1)*.55,y:storm.foot.y+Math.sin(a)*((k%3)-1)*.55};
    const far=Math.hypot(spot.x-e.x,spot.y-e.y);
    if(far<=.25||e.legs?.length)return;
    // Close by, straight to the post (the posts stand in the wall's clearance band, where the grid
    // router never reaches). Farther off: the storm's shared way (stormLeg).
    if(far<2.5){e.legs=[{kind:'ground',points:[{x:e.x,y:e.y,z:0},{x:spot.x,y:spot.y,z:0}]}];return}
    // On the wrong side of the shut gate (inside, after a breach elsewhere): not crew any more.
    if(storm.foot&&apartByCircuit(e,storm.foot)){e.assault=null;e.legs=null;return}
    // Route to the ram's foot (open ground in front of the gate), then step in to the post.
    const leg=stormLeg(e,storm,performance.now());
    if(leg){leg.points.push({x:spot.x,y:spot.y,z:0});e.legs=[leg]}
  }
  // ---------- the way to a storm point, shared by its men (SIEGE-STALL-261223) ----------
  // All the men of a storm walk to the same foot. Each used to run his own grid search (1-2 s of
  // computing from the camp to the walls): 42 searches froze the page for 72 s when the ASSEDIO
  // assault began. Now a man who sees the foot walks straight; the others join a way already found,
  // at the farthest point of it they can see; only when none serves is a search started, one at a
  // time for all the storms and STORM_SEARCH_RATE slices per game second, and the men wait for it.
  // A man with no way stays where he is and asks again later (before, a leg with no way ended at once
  // and the climb put him at the ladder's foot).
  const STORM_SEARCH_RATE=400,STORM_WAIT_MS=250,STORM_END_U=.9;
  const stormWays=new WeakMap();let stormJob=null;
  const navKey=()=>(typeof navPerf!=='undefined'?navPerf.navInvalidations||0:0)+':'+(State.structures?.length||0);
  const wayClear=(path,id,kind,parts)=>path.slice(1).every((p,i)=>safeMilitarySegment(path[i],p,id,kind,parts));
  // The last open point before the foot, which may lie in the wall's clearance: a step out from the wall.
  function stormEnd(storm,parts){
    const foot=storm.foot,free=p=>!militaryNav(()=>pointBlockedForPeasant(p,undefined,parts));
    if(free(foot))return foot;
    const out={x:foot.x-Math.cos(storm.heading)*STORM_END_U,y:foot.y-Math.sin(storm.heading)*STORM_END_U};
    return free(out)?out:foot;
  }
  function stormWaysOf(storm,parts){
    const key=navKey();let w=stormWays.get(storm);
    if(!w)stormWays.set(storm,w={key,end:stormEnd(storm,parts),paths:[],fails:0,retryAt:0});
    // Something was built, fell or opened: keep the ways that are still clear.
    if(w.key!==key){w.key=key;w.fails=w.retryAt=0;w.end=stormEnd(storm,parts);w.paths=w.paths.filter(p=>dist(p.at(-1),w.end)<.01&&wayClear(p,undefined,'infantry',parts))}
    return w;
  }
  function stormLeg(e,storm,now){
    const parts=meleeObstacles(),w=stormWaysOf(storm,parts),kind=e.kind||'infantry',foot=storm.foot;
    const go=points=>({kind:'ground',points:[e,...points,...(w.end===foot?[]:[foot])].map(p=>({x:p.x,y:p.y,z:0}))});
    if(safeMilitarySegment(e,w.end,e.id,kind,parts))return go([w.end]);
    if(dist(e,foot)<1.5)return{kind:'ground',points:[{x:e.x,y:e.y,z:0},{x:foot.x,y:foot.y,z:0}]};
    for(const path of w.paths)for(let i=path.length-1;i>=0;i--)if(safeMilitarySegment(e,path[i],e.id,kind,parts))return go(path.slice(i));
    if(apartByCircuit(e,w.end)){e.nextThink=now+RAM_RETRY_MS;return null}
    if(!stormJob&&now>=w.retryAt){
      const from={x:e.x,y:e.y},roads=roadNetworkPath(from,w.end,e.id);
      if(roads?.length>1&&wayClear(roads,e.id,kind,parts)){w.paths.push(roads.map(p=>({x:p.x,y:p.y})));return go(roads.slice(1))}
      stormJob={storm,e,kind,work:findPeasantPathWork(from,{x:w.end.x,y:w.end.y},e.id,14,(p,snapshot)=>cliffClearForFootprint(p,kind,snapshot||parts))};
    }
    e.nextThink=now+STORM_WAIT_MS;return null;
  }
  // The search under way, a slice of it per tick (by game time, so the same at any frame rate).
  let stormSlices=0;
  function stormSearchStep(dt){
    const j=stormJob;if(!j){stormSlices=0;return}
    if(j.storm.done||j.storm.burnt||!(combat.storms||[]).includes(j.storm)){stormJob=null;return}
    stormSlices+=dt*STORM_SEARCH_RATE;let step=null;
    while(stormSlices>=1&&!step?.done){stormSlices--;step=militaryNav(()=>j.work.next())}
    if(!step?.done)return;
    stormJob=null;stormSlices=0;
    const path=step.value,parts=meleeObstacles(),w=stormWaysOf(j.storm,parts);
    if(path?.length>1&&wayClear(path,j.e.id,j.kind,parts)){w.fails=0;w.paths.push(path.map(p=>({x:p.x,y:p.y})));return}
    // No way for him: another man tries next, and a storm nobody can reach asks less and less often,
    // so it does not keep the search from the others.
    const now=performance.now();w.fails++;w.retryAt=now+RAM_RETRY_MS*Math.min(5,w.fails);j.e.nextThink=w.retryAt+STORM_WAIT_MS*2;
  }
  // ---------- moats and mantlets (D-SIEGE-MOAT-261224) ----------
  // A ram or an assault tower cannot cross a moat: it stands on the outer bank (storm.hold) until the
  // men of the storm have thrown in enough fascines (storm.ditch: the crossing they are filling,
  // ConquerCrossings.progressFilling), then they push it to its place (storm.goal). A bridge wide
  // enough serves as well. Ladders are carried across: men on foot wade, slowly (moatPace).
  // Eight men fill a dry moat in 45 s, a wet one in 72 s; at most FILL_MEN work at once.
  const FILL_MEN=9,FILL_RATE=2.5/(8*45),FILL_BATCH_S=3,FILL_MARGIN=.3,ENGINE_ROLL=.5,APPROACH_U=8;
  const ENGINE_STAND={ram:2.8,tower:2.4},HEAVY_KIND={ram:'ram',tower:'siegeTower'};
  // A mantlet is a wheeled shield: whoever stands behind it (half its width, depth U back) is covered
  // from arrows (ConquerCombatRules MANTLET_COVER), not from stones, and it burns. The archers of a siege
  // push one up to a shut gate (from..from+roll U); a storm of guardMen or more covers its men at the moat.
  const MANTLET={men:9,minMen:4,guardMen:8,from:9,roll:5,aside:1.4,half:.5,depth:1.6};
  const outOf=s=>({x:-Math.cos(s.heading),y:-Math.sin(s.heading)});
  const along=(p,v,d)=>({x:p.x+v.x*d,y:p.y+v.y*d});
  const stormOf=e=>(combat.storms||[]).find(s=>s.id===e.assault);
  const guardOf=storm=>(combat.storms||[]).find(s=>s.guard===storm.id&&!s.done&&!s.burnt);
  const crewOf=storm=>combat.enemy.filter(e=>e.assault===(storm.guard||storm.id)&&livingUnit(e)&&!e.routing&&!e.wall&&!e.climbing&&!e.cameDown);
  // The k-th place of a file of `cols` men behind a point, `back` U from it.
  function rankSpot(p,out,k,back,cols=3,gap=.3){
    const c=k%cols-(cols-1)/2,r=back+Math.floor(k/cols)*.32;
    return{x:p.x+out.x*r-out.y*c*gap,y:p.y+out.y*r+out.x*c*gap};
  }
  // Is a moat in the way of this engine? Then it waits on the bank. end: the wall or gate it goes for.
  function holdAtMoat(storm,end){
    const C=window.ConquerCrossings,kind=HEAVY_KIND[storm.kind];if(!C?.heavyObstacle||!kind)return false;
    const out=outOf(storm),goal=storm.goal||{origin:storm.origin,foot:storm.foot,end};
    const ob=C.heavyObstacle(along(goal.origin,out,APPROACH_U),goal.end,kind);
    if(!ob){storm.ditch=null;return false}
    const first=!storm.goal,same=storm.ditch?.moatId===ob.moatId;
    storm.goal=goal;storm.hold=along(ob.bank,out,ENGINE_STAND[storm.kind]);storm.foot=along(ob.bank,out,.45);
    storm.ditch={...ob,work:0,clock:0};if(first)storm.origin={...storm.hold};
    if(!same)stormWays.delete(storm);
    return true;
  }
  function setGuard(storm){
    // One at a time; a lost one takes a while to replace, like the other engines.
    const last=combat.storms.filter(s=>s.guard===storm.id).at(-1);
    if(last&&(!last.burnt||performance.now()-(last.burntAt||0)<ENGINE_REBUILD_MS)||crewOf(storm).length<MANTLET.guardMen)return;
    const at=along(storm.ditch.bank,outOf(storm),.35);
    combat.storms.push({id:'storm-'+uid(),kind:'mantlet',guard:storm.id,origin:at,foot:{...at},heading:storm.heading});
  }
  // A mantlet before a gate or a wall point, as far as MANTLET.from in the open ground before it.
  function addMantlet(target){
    let at,out,id;
    if(target?.type==='gate'){const a=Number(target.angle)||0;at={x:target.x,y:target.y};out={x:Math.cos(a),y:Math.sin(a)};id={gateId:target.id}}
    else{const f=target?.wallId&&WW()?.frame(target);if(!f)return null;at=WW().at(target);out={x:f.ex,y:f.ey};id={wallId:target.wallId,t:target.t}}
    const parts=meleeObstacles(),free=p=>!militaryNav(()=>pointBlockedForPeasant(p,undefined,parts));
    let near=null,reach=0;
    for(let d=2.5;d<=MANTLET.from+MANTLET.roll;d+=.5){
      const p=along(at,out,d);if(!free(p)||near&&apartByCircuit(near,p)){if(near)break;continue}
      near??=p;reach=d;
    }
    if(reach<4){status(attackMode()?'Qui davanti non c\'è spazio per un mantelletto':'No open ground for a mantlet here');return null}
    const stop=Math.min(MANTLET.from,reach),place=d=>({origin:along(at,out,d),foot:along(at,out,d+.6)});
    const storm={id:'storm-'+uid(),kind:'mantlet',...id,heading:Math.atan2(-out.y,-out.x),...place(reach)};
    if(reach>stop)storm.goal=place(stop);
    (combat.storms||(combat.storms=[])).push(storm);
    return storm;
  }
  // Set by hand: the archers outside take it (every hostile, if there is no archer). /assedio: the men the
  // player selected, or else his nearest archers with no engine of their own, as for the other engines.
  function mantletRecruits(storm){
    const bow=e=>(e.combatKind||e.kind)==='archer',ready=e=>livingUnit(e)&&!e.wall&&!e.climbing;
    const picked=attackMode()?selectedArmy().filter(ready):[];
    const pool=picked.length?picked:attackMode()?armyUnits().filter(e=>ready(e)&&!e.assault):combat.enemy.filter(ready);
    const bows=pool.filter(bow);
    return(bows.length?bows:pool).sort((a,b)=>dist(a,storm.foot)-dist(b,storm.foot)).slice(0,MANTLET.men);
  }
  function addMantletStorm(target){
    const storm=addMantlet(target);if(!storm)return null;
    const men=mantletRecruits(storm);
    for(const e of men)Object.assign(e,{assault:storm.id,legs:null,nextThink:0,cameDown:false,...(isArmy(e)?{stance:'assault',order:null,campaignLegs:false}:{})});
    changed();
    status(attackMode()?(men.length?'Mantelletto · '+men.length+' uomini lo portano avanti':'Mantelletto piazzato: nessun uomo libero per spingerlo'):'Mantlet brought up · '+men.length+' attacker(s)');
    return storm;
  }
  // Archers held up by a shut gate: at least minMen of them bring up a mantlet, the others join it.
  function joinMantlet(e,gate,now){
    const all=combat.storms?.filter(s=>s.kind==='mantlet'&&s.gateId===gate.id)||[];
    let m=all.find(s=>!s.done&&!s.burnt);
    if(!m){
      if(all.some(s=>s.burnt&&now-(s.burntAt||0)<ENGINE_REBUILD_MS)||now<(mantletRetry.get(gate.id)||0))return false;
      const bows=combat.enemy.filter(o=>livingUnit(o)&&!o.routing&&!o.assault&&!unitWall(o)&&(o.combatKind||o.kind)==='archer'&&(!isArmy(o)||o.stance!=='hold')&&dist(o,gate)<35);
      if(bows.length<MANTLET.minMen)return false;
      m=addMantlet(gate);if(!m){mantletRetry.set(gate.id,now+ENGINE_REBUILD_MS);return false}
      status('The archers bring up a mantlet');
    }
    if(crewOf(m).length>=MANTLET.men)return false;
    e.assault=m.id;e.legs=null;e.nextThink=0;return true;
  }
  const mantletRetry=new Map();
  function walkToSpot(e,storm,spot,now){
    const far=dist(e,spot);if(far<=.2)return;
    if(far<2.5||safeMilitarySegment(e,spot,e.id,e.kind||'infantry',meleeObstacles())){e.legs=[{kind:'ground',points:[{x:e.x,y:e.y,z:0},{...spot,z:0}]}];return}
    const leg=stormLeg(e,storm,now);if(leg){leg.points.push({...spot,z:0});e.legs=[leg]}
  }
  // The men of an engine held by a moat, or being pushed over it; and the men of a mantlet.
  function approachThink(e,storm,now){
    if(e.legs?.length)return;
    if(apartByCircuit(e,storm.foot)){e.assault=null;return}
    const k=crewOf(storm).indexOf(e),out=outOf(storm);if(k<0)return;
    if(storm.kind==='mantlet'){
      // Too many behind it; or (/assedio) only archers are left and there is a ladder to send them up.
      if(k>=MANTLET.men||isArmy(e)&&combat.storms.some(standingStorm)&&!armyUnits().some(o=>(o.combatKind||o.kind)!=='archer')){e.assault=null;return}
      return walkToSpot(e,storm,rankSpot(storm.origin,out,k,.4),now);
    }
    if(!storm.ditch)return walkToSpot(e,storm,rankSpot(storm.foot,out,k,0),now);
    if(k>=FILL_MEN)return walkToSpot(e,storm,rankSpot(storm.origin,out,k-FILL_MEN,1.8,7,.4),now);
    const shield=guardOf(storm);
    walkToSpot(e,storm,rankSpot(shield?shield.origin:storm.foot,out,k,shield?.4:0),now);
  }
  // An attacker on his way through a gate that is shut in front of him stops there: legs planned while it
  // stood open took him through the closed door. Under the arch already, he goes on.
  function heldAtGate(e,now){
    const gate=State.structures.find(g=>g.id===e.throughGate);
    if(!gate||!e.legs?.length||gatePointInPassage(gate,e,.2)){e.throughGate=null;return}
    if(gateOpen(gate)&&!window.ConquerGates?.portcullisBlocks?.(gate))return;
    e.throughGate=null;e.legs=null;e.campaignLegs=false;e.nextThink=now;
  }
  const passable=g=>gateOpen(g)&&!window.ConquerGates?.portcullisBlocks?.(g)&&!['raised','moving'].includes(window.ConquerCrossings?.stateOfGate?.(g));
  const release=storm=>{for(const e of combat.enemy)if(e.assault===storm.id&&!e.wall&&!e.climbing){e.assault=null;e.legs=null;e.nextThink=0}};
  function approachStep(dt){
    for(const s of combat.storms||[]){
      if(s.done||s.burnt)continue;
      if(s.guard){
        const parent=combat.storms.find(x=>x.id===s.guard);
        if(!parent||parent.done||parent.burnt){s.done=true;continue}
        // The moat is filled: the shield is drawn aside, out of the engine's way.
        if(!parent.ditch&&!s.aside){const v=outOf(s),to=along(s.origin,{x:-v.y,y:v.x},MANTLET.aside);s.aside=true;s.goal={origin:to,foot:{...to}}}
      }else if(s.kind==='mantlet'&&s.gateId){
        const gate=State.structures.find(g=>g.id===s.gateId);
        if(!gate||passable(gate)){s.done=true;release(s);continue}
      }
      if(s.ditch)fillStep(s,dt);
      if(s.goal)rollStep(s,dt);
    }
    shelterStep();
  }
  function fillStep(s,dt){
    setGuard(s);
    const men=crewOf(s).filter(e=>!e.engaged&&!e.legs?.length&&dist(e,s.foot)<1.7).slice(0,FILL_MEN),d=s.ditch;
    s.fillers=men.length;d.work+=men.length*dt*FILL_RATE;d.clock+=dt;
    if(d.clock<FILL_BATCH_S)return;
    // Every few seconds: the bundles thrown in since, and a fresh look at the way (a bridge let down,
    // another storm's crossing).
    const r=d.work>0?window.ConquerCrossings.progressFilling(d.moatId,d.at,d.width+FILL_MARGIN,d.work):null;
    for(const e of men)window.ConquerCombatAnim?.strike?.(e,d.at);
    d.work=d.clock=0;if(r?.ok&&!r.complete){d.progress=r.progress;return}
    if(holdAtMoat(s))return;
    s.foot={...s.goal.foot};s.fillers=0;stormWays.delete(s);changed();
    for(const e of crewOf(s)){e.legs=null;e.nextThink=0}
    status('The moat is filled: the '+engineName(s).toLowerCase()+' goes forward');
  }
  function rollStep(s,dt){
    const to=s.ditch?s.hold:s.goal.origin,d=dist(s.origin,to),guard=!s.guard&&guardOf(s);
    if(d>1e-6){
      if(guard?.goal)return;                                              // the shield is still in the way
      // Two men at it push an engine; they go along with it.
      const near=s.aside||s.ditch?[]:crewOf(s).filter(e=>!e.engaged&&!e.legs?.length&&dist(e,s.origin)<(s.kind==='tower'?2.6:1.7));
      if(!s.aside&&!s.ditch&&near.length<2)return;
      const step=Math.min(1,ENGINE_ROLL*dt/d),dx=(to.x-s.origin.x)*step,dy=(to.y-s.origin.y)*step;
      s.origin={x:s.origin.x+dx,y:s.origin.y+dy};s.rolled=(s.rolled||0)+Math.hypot(dx,dy);
      for(const e of near){e.x+=dx;e.y+=dy}
      if(step<1)return;
    }
    if(s.ditch)return;
    s.origin=s.goal.origin;s.foot=s.goal.foot;delete s.goal;delete s.hold;stormWays.delete(s);
    for(const e of crewOf(s))e.nextThink=0;
    changed();
  }
  // Who stands behind a mantlet now.
  let sheltering=false;
  function shelterStep(){
    const shields=(combat.storms||[]).filter(s=>s.kind==='mantlet'&&!s.done&&!s.burnt);
    if(!shields.length&&!sheltering)return;
    sheltering=shields.length>0;
    const faces=shields.map(s=>({s,x:Math.cos(s.heading),y:Math.sin(s.heading)}));
    for(const e of combat.enemy){
      e.shield=null;if(!livingUnit(e)||e.wall||e.climbing)continue;
      for(const f of faces){
        const dx=e.x-f.s.origin.x,dy=e.y-f.s.origin.y,ahead=dx*f.x+dy*f.y;
        if(ahead<.1&&ahead>-MANTLET.depth&&Math.abs(dy*f.x-dx*f.y)<MANTLET.half){e.shield={x:f.x,y:f.y};break}
      }
    }
  }
  // Pace of a man on foot through a moat (ConquerCrossings.movementMultiplier): asked only inside one.
  let moatBoxes=[],moatBoxKey='';
  function moatAreas(){
    const key=navKey();
    if(key!==moatBoxKey){
      moatBoxKey=key;
      moatBoxes=State.structures.filter(s=>s.type==='moat'&&s.a&&s.b).map(s=>{const w=(Number(s.width)||1.5)/2;
        return[Math.min(s.a.x,s.b.x)-w,Math.max(s.a.x,s.b.x)+w,Math.min(s.a.y,s.b.y)-w,Math.max(s.a.y,s.b.y)+w]});
    }
    return moatBoxes;
  }
  function moatPace(u){
    for(const b of moatAreas())if(u.x>b[0]&&u.x<b[1]&&u.y>b[2]&&u.y<b[3])return window.ConquerCrossings?.movementMultiplier?.(u)??1;
    return 1;
  }
  // For the regiments (formation-game.js world.speedAt): null while there is no moat to wade.
  const wadePoint={x:0,y:0},wadeAt=(x,y)=>{wadePoint.x=x;wadePoint.y=y;return Math.max(.1,moatPace(wadePoint))};
  const wading=()=>moatAreas().length?wadeAt:null;
  const RAM_RETRY_MS=4000;
  // Swing the rams that are manned; a blow lands at 72% of each swing.
  function ramStep(dt){
    for(const e of combat.enemy){e.underRoof=false;e.atRam=false}
    for(const storm of combat.storms||[]){
      if(storm.kind!=='ram'||storm.done)continue;
      const gate=State.structures.find(s=>s.id===storm.gateId);
      // A lowered portcullis is battered first; the way is open with the door broken and no grate down.
      const breached=g=>window.ConquerSiege?.gateBreached?window.ConquerSiege.gateBreached(g):window.ConquerSiege?.doorStage(g)==='broken';
      if(!gate||breached(gate)){breakIn(storm);continue}
      // The gate stands open (let down for a sortie, or for the men falling back): nobody batters it,
      // the first of the crew to reach it lead the others in. Shut again, it gets a ram again (rigRam).
      if(passable(gate)&&combat.enemy.some(e=>e.assault===storm.id&&livingUnit(e)&&!e.routing&&Math.min(dist(e,storm.foot),dist(e,storm.origin))<2.5)){breakIn(storm,true);continue}
      const manned=ramCrew(storm).filter(c=>c.post&&!c.e.engaged&&!c.e.legs?.length&&Math.hypot(c.post.x-c.e.x,c.post.y-c.e.y)<.3);
      storm.manned=manned.length;
      for(const c of manned){c.e.atRam=true;if(storm.variant==='covered')c.e.underRoof=true}
      if(manned.length<2||storm.goal)continue;                           // still held by a moat, or on its way
      const before=(storm.clock%RAM_CYCLE)/RAM_CYCLE;storm.clock+=dt;const after=(storm.clock%RAM_CYCLE)/RAM_CYCLE;
      if(!(before<RAM_BLOW&&after>=RAM_BLOW)&&!(after<before&&before<RAM_BLOW))continue;
      // A gate door is oak and iron: a full crew of four needs ~90 blows (~2.7 min) for the
      // 85 hp door (ram vs door ×6 in ConquerSiege), which leaves the defence time to answer.
      const out=window.ConquerSiege?.attackStructure(gate.id,'ram',manned.length*RAM_FORCE_PER_MAN,'door');
      storm.blows=(storm.blows||0)+1;
      if((out?.destroyed&&out.part==='door'&&!window.ConquerGates?.portcullisBlocks?.(gate))||breached(gate))breakIn(storm);
    }
  }
  // ---------- tower archers follow the fight ----------
  // Rule of engagement: a tower whose archers have had nothing to shoot at for ARCHER_IDLE_S
  // sends one of them (along the walls, ARCHER_WALK U/s) to the staffed-or-not tower with a
  // free post nearest to the enemy, provided that tower has a hostile within bow range.
  // While walking the archer shoots at nobody; a full tower on arrival sends him back.
  const ARCHER_IDLE_S=6,ARCHER_WALK=1.2,ARCHER_MOVE_EVERY_MS=4000,BOW=15;
  function archerRedeploy(now,hostiles){
    const SG=window.ConquerSiege;if(!SG)return;
    const transit=combat.archerTransit||(combat.archerTransit=[]);
    for(let i=transit.length-1;i>=0;i--){
      const t=transit[i];if(now<t.at)continue;
      transit.splice(i,1);
      let to=State.structures.find(s=>s.id===t.to);
      if(!to||SG.stationedArchers(to)>=SG.archerSlots(to).length)to=State.structures.find(s=>s.id===t.from);
      if(to&&SG.stationedArchers(to)<SG.archerSlots(to).length){to.archerCount=SG.stationedArchers(to)+1;nextArcherRosterAt=0}
    }
    if(!hostiles.length)return;
    const towers=State.structures.filter(s=>s.type==='tower'&&!underConstruction(s)&&SG.archerSlots(s).length);
    const nearestFoe=s=>{let d=Infinity;for(const e of hostiles)if(livingUnit(e))d=Math.min(d,Math.hypot(e.x-s.x,e.y-s.y));return d};
    const incoming=id=>transit.filter(t=>t.to===id).length;
    for(const from of towers){
      const n=SG.stationedArchers(from);if(!n||now<(from.archerMoveAt||0))continue;
      const posts=SG.occupiedArcherSlots(from).map(p=>archerCache.get(p.id)).filter(Boolean);
      if(!posts.length||posts.some(p=>(p.idle||0)<ARCHER_IDLE_S))continue;
      let best=null,bd=BOW;
      for(const to of towers){
        if(to===from||SG.stationedArchers(to)+incoming(to.id)>=SG.archerSlots(to).length)continue;
        const d=nearestFoe(to);if(d<bd){best=to;bd=d}
      }
      if(!best)continue;
      from.archerCount=n-1;from.archerMoveAt=now+ARCHER_MOVE_EVERY_MS;nextArcherRosterAt=0;
      for(const p of posts)p.idle=0;
      transit.push({from:from.id,to:best.id,at:now+Math.hypot(best.x-from.x,best.y-from.y)/ARCHER_WALK*1000});
    }
  }
  // ---------- fire on the siege engines ----------
  // Rams, assault towers and ladders are timber. A fire arrow loosed from a tower roof at
  // a man near an engine may start a fire on it (ENGINE_CATCH). A fire grows on its own
  // (faster for a ladder, slower in the rain); the crew at the engine, if not fighting,
  // beat it down while it is still small. At full heat the engine is lost: the assault
  // ends and its men go back to the sector campaign.
  const ENGINE_REBUILD_MS=40000,ENGINE_CATCH=.25,ENGINE_NEAR=3,ENGINE_GROW=.035,ENGINE_DOUSE=.012,ENGINE_DOUSABLE=.6;
  const engineWet=()=>{try{return typeof weatherGroundWet==='function'?!!weatherGroundWet():!!State.weather?.wet}catch{return false}};
  function fireArrowAt(target){
    let storm=null,best=ENGINE_NEAR;
    for(const s of combat.storms||[]){
      if(s.done||s.burnt||!s.origin||s.variant==='light')continue;   // a carried beam does not catch
      const d=Math.hypot(s.origin.x-target.x,s.origin.y-target.y);
      if(d<best){storm=s;best=d}
    }
    if(!storm||Math.random()>=ENGINE_CATCH)return;
    if(!storm.fire){storm.fire={heat:.15};status(engineName(storm)+' set alight by fire arrows')}
    else storm.fire.heat=Math.min(1,storm.fire.heat+.08);
  }
  const engineName=s=>s.kind==='ram'?'Ram':s.kind==='ladder'?'Ladder':s.kind==='mantlet'?'Mantlet':'Assault tower';
  function engineFireStep(dt){
    for(const s of combat.storms||[]){
      const f=s.fire;if(!f||s.burnt)continue;
      f.heat+=dt*ENGINE_GROW*(s.kind==='ladder'?2:1)*(engineWet()?.3:1);
      if(f.heat<ENGINE_DOUSABLE){
        const crew=combat.enemy.filter(e=>e.assault===(s.guard||s.id)&&livingUnit(e)&&!e.engaged&&!e.wall&&Math.hypot(e.x-s.origin.x,e.y-s.origin.y)<2.5).length;
        f.heat-=dt*ENGINE_DOUSE*crew;
        if(f.heat<=0){s.fire=null;continue}
      }
      if(f.heat>=1){
        s.burnt=true;s.done=true;s.fire=null;s.burntAt=performance.now();
        for(const e of combat.enemy)if(e.assault===s.id&&!e.wall&&!e.climbing){e.assault=null;e.legs=null;e.nextThink=0}
        status(engineName(s)+' burnt out');changed();
      }
    }
  }
  // Hits of the defenders' engines (settlement-field-artillery.js, 23/12/2026): a stone or a bolt breaks
  // a siege engine's timbers (o.wreck added to s.wreck, 0..1); broken through it is lost as a burnt
  // one (the same flags: no longer drawn, the assault ends, its men go back to the sector campaign,
  // a ram is rebuilt after ENGINE_REBUILD_MS). o.fire: an incendiary shot sets it alight (heat added).
  // Returns the storm, or null when it is no longer a target.
  function hitStorm(id,o={}){
    // not a target: lost already, a ram that has broken the gate in, the ladder at the Mastio (inside)
    const s=(combat?.storms||[]).find(x=>x.id===id);if(!s||s.burnt||['ram','mantlet'].includes(s.kind)&&s.done||s.kind==='keep')return null;
    if(o.fire>0){if(!s.fire){s.fire={heat:Math.min(1,o.fire)};status(engineName(s)+' set alight by the engines')}else s.fire.heat=Math.min(1,s.fire.heat+o.fire)}
    s.wreck=Math.min(1,(s.wreck||0)+Math.max(0,o.wreck||0));
    if(s.wreck>=1){
      s.burnt=true;s.wrecked=true;s.done=true;s.fire=null;s.burntAt=performance.now();
      for(const e of combat.enemy)if(e.assault===s.id&&!e.wall&&!e.climbing){e.assault=null;e.legs=null;e.nextThink=0}
      status(engineName(s)+' broken by the engines');changed();
    }
    return s;
  }
  function breakIn(storm,open=false){
    storm.done=true;
    // They go in through the gate passage itself (narrow for the grid router).
    for(const e of combat.enemy)if(e.assault===storm.id){e.cameDown=true;e.gateway=storm.gateId;e.legs=null;e.nextThink=0}
    status(open?'The gate stands open: the attackers pour through':'The gate is broken in: the attackers pour through');
  }
  // Attackers: climb at their storm point, then hunt defenders along the walls; with no
  // one left on the walls they come down inside through a stair and go for the garrison.
  function assaultThink(e,now){
    if(e.engaged||e.climbing||now<(e.nextThink||0))return;
    e.nextThink=now+THINK_S*1000;
    const keepStorm=(combat.storms||[]).find(s=>s.id===e.assault&&s.kind==='keep');
    if(keepStorm&&!keepStorm.done){keepThink(e,keepStorm);return}
    const ww=WW();if(!ww)return;
    const task=stormOf(e);
    if(task&&!e.cameDown&&!unitWall(e)&&(task.kind==='mantlet'||task.goal&&!task.done&&(task.kind!=='ram'||task.ditch))){approachThink(e,task,now);return}
    const ram=(combat.storms||[]).find(s=>s.id===e.assault&&s.kind==='ram');
    if(ram&&!ram.done&&!e.cameDown){ramThink(e,ram);return}
    const here=unitWall(e);
    if(!here){
      if(e.legs?.length)return;
      const storm=(combat.storms||[]).find(s=>s.id===e.assault&&ww.edgeOf(s.wallId));
      const inside=!storm||e.cameDown;
      if(!inside){
        const i=combat.enemy.filter(x=>x.assault===storm.id).indexOf(e);
        const legs=planLegs(e,{wall:{wallId:storm.wallId,t:storm.t}},{up:'storm',approach:a=>stormLeg(e,combat.storms.find(s=>s.id===a.id),now)});
        if(legs){for(const l of legs)if(l.kind==='climb')l.stagger=Math.max(0,i)*.9;e.legs=legs}
        return;
      }
      if(e.gateway){
        const gate=State.structures.find(s=>s.id===e.gateway&&s.type==='gate');
        if(gate&&seekBudget<=0){e.nextThink=0;return}                     // a few route searches a tick, no more
        seekBudget--;e.gateway=null;
        if(gate&&typeof gatePassageInfo==='function'){
          // Through the passage and a step beyond its inner mouth (clear of the gatehouse).
          const info=gatePassageInfo(gate,e),dx=info.far.x-info.center.x,dy=info.far.y-info.center.y,L=Math.hypot(dx,dy)||1;
          const inside={x:info.far.x+dx/L*.6,y:info.far.y+dy/L*.6,z:0};
          e.legs=[groundLeg(e,info.near,e),{kind:'ground',points:[{...info.near,z:0},{...info.far,z:0},inside]}];e.throughGate=gate.id;
          return;
        }
      }
      // Once the assault delivered a man to the ground, resume the sector objective.
      // Retaining the old storm would leave him hunting an empty garrison forever.
      const campaign=circleData();
      if(campaign){e.assault=null;e.cameDown=false;e.nextThink=0;campaignThink(e,now,campaign);return}
      const foe=best(combat.units.filter(u=>livingUnit(u)&&!u.routing&&!unitWall(u)&&!u.climbing),u=>Math.hypot(u.x-e.x,u.y-e.y));
      if(foe&&Math.hypot(foe.x-e.x,foe.y-e.y)>.8)e.legs=[groundLeg(e,foe,e)];
      return;
    }
    const comp=ww.component(here);
    const onWalls=combat.units.filter(u=>livingUnit(u)&&!u.routing&&unitWall(u)&&ww.component(u.wall)===comp);
    const foe=best(onWalls,u=>Math.hypot(u.x-e.x,u.y-e.y));
    if(foe){
      if(Math.hypot(foe.x-e.x,foe.y-e.y)>.8){const r=ww.route(here,foe.wall);if(r)e.legs=[{kind:'wall',points:r.points,end:foe.wall}]}
      return;
    }
    if(e.legs?.length)return;
    // Down into the castle: the nearest defender inside its sectors, else the keep. A man of the realm
    // outside the walls (the squad at the well) is not chased back out through the gate: once the
    // gate passages could be walked (ASSEDIO, 23/12/2026) the climbers went back out after him.
    const campaign=circleData(),keep=campaign&&keepOf(campaign);
    const below=best(combat.units.filter(u=>livingUnit(u)&&!u.routing&&!unitWall(u)&&(!campaign?.sectorAt||!!campaign.sectorAt(u))),u=>Math.hypot(u.x-e.x,u.y-e.y));
    const goal=below||keep&&keepHeart(keep);
    if(goal&&seekBudget>0){seekBudget--;const legs=planLegs(e,{ground:{x:goal.x,y:goal.y}},{down:'stairs'});if(legs){e.legs=legs;e.cameDown=true}}
  }
  // Torch-bearers: walk to the nearest standing thing that burns (ConquerFire.parts) and
  // is not alight yet, set it alight from its foot (gates: the door), then the next one.
  function torchThink(e,now){
    const F=window.ConquerFire;if(!F||e.engaged||e.climbing||now<(e.nextThink||0))return;
    e.nextThink=now+THINK_S*1000;
    const target=State.structures.find(s=>s.id===e.torchTarget);
    if(target&&F.parts(target).length&&!F.burning(target.id)){
      if(F.gap(e,target)<.8){                               // within a torch's reach
        F.ignite(target.id,{z:.3,x:e.x,y:e.y,heat:.35});e.legs=null;e.torchTarget=null;
        status('Torch-bearer set '+(target.type)+' alight');
      }else if(!e.legs?.length)e.torchTarget=null;          // could not get there: choose again
      return;
    }
    if(e.legs?.length)return;
    const skip=e.unreachable||[];
    const s=best(State.structures.filter(s=>F.parts(s).length&&!F.burning(s.id)&&!skip.includes(s.id)&&F.gap(e,s)<30),s=>F.gap(e,s));
    if(!s){e.torchTarget=null;return}
    const c=s.x!==undefined?{x:s.x,y:s.y}:{x:(s.a.x+s.b.x)/2,y:(s.a.y+s.b.y)/2};
    // Stand just outside the footprint, on the side he comes from (gates: in front of the door).
    let goal;
    if(s.a&&s.b){
      const dx=s.b.x-s.a.x,dy=s.b.y-s.a.y,L2=dx*dx+dy*dy||1,k=Math.max(0,Math.min(1,((e.x-s.a.x)*dx+(e.y-s.a.y)*dy)/L2));
      const p={x:s.a.x+dx*k,y:s.a.y+dy*k},ox=e.x-p.x,oy=e.y-p.y,ol=Math.hypot(ox,oy)||1,o=(Number(s.width)||.3)/2+.3;
      goal={x:p.x+ox/ol*o,y:p.y+oy/ol*o};
    }else{
      const a=s.type==='gate'?Number(s.angle)||0:Math.atan2(e.y-c.y,e.x-c.x),r=F.gap(c,s)+(s.type==='gate'?(rectDims(s).w/2):F.radius(s))+.3;
      goal={x:c.x+Math.cos(a)*r,y:c.y+Math.sin(a)*r};
    }
    // Only by a real route (never through a wall): it may stop short where the footprint's
    // clearance begins, the last few steps are straight on. No route: try something else.
    const path=infantryRoute(e,goal,e.id,'infantry'),last=path?.[path.length-1];
    if(!path||Math.hypot(last.x-goal.x,last.y-goal.y)>1){(e.unreachable||(e.unreachable=[])).push(s.id);e.torchTarget=null;return}
    const points=path.map(p=>({x:p.x,y:p.y,z:0}));
    if(Math.hypot(last.x-goal.x,last.y-goal.y)>.02)points.push({x:goal.x,y:goal.y,z:0});
    e.torchTarget=s.id;e.legs=[{kind:'ground',points}];
  }
  // Stones from hoardings and machicolations: men on such a wall hit attackers at its
  // foot, 0-1 U out from the outer face (also men on ladders), every 2.5 s.
  function stoneDrops(step){
    const ww=WW(),rules=window.ConquerCombatRules;if(!ww||!rules?.dropStone)return;
    for(const u of combat.units){
      if(!livingUnit(u)||u.routing||u.engaged||u.climbing||!unitWall(u))continue;
      const f=ww.frame(u.wall);if(!f||f.wall.type!=='wall')continue;
      const skin=wallSkin(f.wall),reach=skin==='hoarding'||(skin==='machicolation'&&hasMachicolation(f.wall))?1:0;
      if(!reach)continue;
      u.stoneClock=(u.stoneClock||0)+step;if(u.stoneClock<2.5)continue;
      const along0=(u.x-f.wall.a.x)*f.ux+(u.y-f.wall.a.y)*f.uy;
      let target=null,bd=Infinity;
      for(const e of combat.enemy){
        if(!livingUnit(e)||unitWall(e)||e.underRoof)continue;     // the shed's roof stops stones
        const rx=e.x-f.wall.a.x,ry=e.y-f.wall.a.y,along=rx*f.ux+ry*f.uy,out=rx*f.ex+ry*f.ey-f.half;
        if(out<-.05||out>reach||Math.abs(along-along0)>1.6)continue;
        const d=Math.abs(along-along0)+out;if(d<bd){bd=d;target=e}
      }
      if(!target)continue;
      u.stoneClock=0;
      const z=terrainElevation(u)+(u.z||0)+.15;
      rules.dropStone(u,target,{x:u.x+f.ex*(f.half+.12),y:u.y+f.ey*(f.half+.12),z},u.kind==='squad'?2:1);
    }
  }
  // Bartizan shooters: besides their bow, they strike straight down at attackers at the tower
  // foot, 0-1 U out from the turret's face (the blind spot under the crown), every 2.5 s.
  function bartizanDrops(step,hostiles){
    const rules=window.ConquerCombatRules;if(!rules?.dropStone)return;
    for(const shooter of archers()){
      const f=shooter.foot;if(!f)continue;
      shooter.footClock=(shooter.footClock||0)+step;if(shooter.footClock<2.5)continue;
      let target=null,bd=Infinity;
      for(const e of hostiles){
        if(!livingUnit(e)||unitWall(e))continue;
        const out=Math.hypot(e.x-f.x,e.y-f.y)-f.r;
        if(out<-.05||out>f.reach||out>=bd)continue;
        bd=out;target=e;
      }
      if(!target)continue;
      shooter.footClock=0;
      rules.dropStone(shooter,target,{x:f.x,y:f.y,z:shooter.visualZ-.3},1);
    }
  }
  // Ladders and assault towers against the walls, for the 3D renderer.
  function dynamicMeshes(){
    const SE=window.ConquerSiegeEngines3D;if(!SE||!combat?.storms?.length)return[];
    return combat.storms.filter(s=>!s.burnt&&(['ram','keep','mantlet'].includes(s.kind)?!s.done:WW()?.edgeOf(s.wallId))).map(s=>{
      if(s.kind==='keep'){const keep=State.structures.find(x=>x.id===s.towerId);return keep&&window.ConquerKeepEntrance?.assaultLadderMesh(keep)}
      const g=terrainElevation(s.origin);
      if(s.kind==='ram')return SE.triangles(s.variant==='light'?'ramLight':'ram',{x:s.origin.x,y:s.origin.y,z:g,heading:s.heading},
        (s.manned||0)>=2?{mode:'fire',t:s.clock}:{mode:'idle'});
      if(s.kind==='mantlet')return SE.triangles('mantlet',{x:s.origin.x,y:s.origin.y,z:g,heading:s.heading},{mode:s.goal?'move':'idle',distance:s.rolled||0});
      return s.kind==='ladder'
        ?SE.triangles('ladder',{x:s.origin.x,y:s.origin.y,z:g,heading:s.heading},{up:1})
        :SE.triangles(s.level>1?'tower2':'tower',{x:s.origin.x,y:s.origin.y,z:g,heading:s.heading},{bridge:s.goal?0:1});
    }).filter(Boolean);
  }
  // ---------- defenders and free attackers seek each other ----------
  // Melee only happens within 1U (ConquerCombatRules.update), so without this nobody closed in:
  // the garrison waited at its posts while the attackers walked past. Once a second each idle
  // defender on the ground goes for the nearest hostile on the ground within its reach, and each
  // attacker with no assault task (men-at-arms, knights, archers sent as a raiding party) goes
  // for the nearest defender. A player order (a target without autoFoe) is never overridden.
  // Reach: patrols guard their White Zone, the others answer what comes near the settlement.
  const ENGAGE={patrol:12,squad:18,captain:18,knight:22,archer:16,infantry:18},RAID_R=40;
  // Who can reach whom: a 1U grid blocked only by the circuit (walls, palisades, towers, closed
  // gates), flood-filled into areas. A failed A* between a walled courtyard and the outside
  // explores the whole box (seconds), so seeking is gated on being in the same area. Rebuilt only
  // when the circuit changes (a gate opens or is broken, a wall falls).
  // 0.5U cells: a wall band of 0.4U seals any diagonal, and a 2U gate passage stays open.
  const AREA_RES=.5,AREA_N=Math.ceil(WORLD/AREA_RES);let areaCache={sig:null,comp:null};
  function areaMap(){
    const circuit=State.structures.filter(s=>['wall','palisade','tower','gate'].includes(s.type)&&!underConstruction(s));
    const S=window.ConquerSiege;
    const sig=circuit.map(s=>s.id+(s.destroyed?'x':'')+(s.type==='gate'?(S?.gateBreached?.(s)?'b':S?.gateClosed?.(s)?'c':'o'):'')).join('|');
    if(areaCache.sig===sig)return areaCache.comp;
    // The circuit changed (a gate opened or broke, a wall fell): the sector topology follows.
    if(areaCache.sig!==null)window.ConquerCircle?.invalidate?.('circuit changed');
    const R=AREA_RES,N=AREA_N,blocked=new Uint8Array(N*N),comp=new Int32Array(N*N).fill(-1);
    // Mark every cell whose centre is within r of the shape (dist(px,py) < r).
    const mark=(x0,y0,x1,y1,inside)=>{
      for(let y=Math.max(0,Math.floor(y0/R));y<=Math.min(N-1,Math.ceil(y1/R));y++)
        for(let x=Math.max(0,Math.floor(x0/R));x<=Math.min(N-1,Math.ceil(x1/R));x++)
          if(inside((x+.5)*R,(y+.5)*R))blocked[y*N+x]=1;
    };
    for(const s of circuit){
      if(s.destroyed)continue;
      if(s.type==='gate'){
        if(!S?.gateClosed?.(s)||S?.gateBreached?.(s))continue;     // an open or broken gate lets through
        const d=rectDims(s),r=Math.max(d.w,d.h)/2+.2;
        mark(s.x-r,s.y-r,s.x+r,s.y+r,(px,py)=>Math.hypot(px-s.x,py-s.y)<r);
        continue;
      }
      if(s.type==='tower'){
        const r=(s.shape==='round'?Number(s.r)||1:(Number(s.size)||2)/2)+.2;
        mark(s.x-r,s.y-r,s.x+r,s.y+r,(px,py)=>Math.hypot(px-s.x,py-s.y)<r);
        continue;
      }
      const a=s.a,b=s.b;if(!a||!b)continue;
      const half=Math.max(.4,(Number(s.width)||.5)/2+.1),dx=b.x-a.x,dy=b.y-a.y,L2=dx*dx+dy*dy||1;
      mark(Math.min(a.x,b.x)-half,Math.min(a.y,b.y)-half,Math.max(a.x,b.x)+half,Math.max(a.y,b.y)+half,(px,py)=>{
        const t=Math.max(0,Math.min(1,((px-a.x)*dx+(py-a.y)*dy)/L2));return Math.hypot(px-(a.x+dx*t),py-(a.y+dy*t))<half});
    }
    let n=0;const stack=[];
    for(let i=0;i<blocked.length;i++){
      if(blocked[i]||comp[i]>=0)continue;
      comp[i]=n;stack.push(i);
      while(stack.length){const j=stack.pop(),x=j%N,y=(j/N)|0;
        if(x>0&&!blocked[j-1]&&comp[j-1]<0){comp[j-1]=n;stack.push(j-1)}
        if(x<N-1&&!blocked[j+1]&&comp[j+1]<0){comp[j+1]=n;stack.push(j+1)}
        if(y>0&&!blocked[j-N]&&comp[j-N]<0){comp[j-N]=n;stack.push(j-N)}
        if(y<N-1&&!blocked[j+N]&&comp[j+N]<0){comp[j+N]=n;stack.push(j+N)}}
      n++;
    }
    areaCache={sig,comp};return comp;
  }
  // Area of a point: its cell, or the nearest open cell around it (men stand close to walls).
  function areaOf(p){
    const comp=areaMap(),cx=Math.floor(p.x/AREA_RES),cy=Math.floor(p.y/AREA_RES);
    for(let r=0;r<=3;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
      const x=cx+dx,y=cy+dy;if(x<0||y<0||x>=AREA_N||y>=AREA_N)continue;
      const c=comp[y*AREA_N+x];if(c>=0)return c;
    }
    return -1;
  }
  const sameArea=(a,b)=>{const ca=areaOf(a);return ca>=0&&ca===areaOf(b)};
  // Different only when both points have a known, different area (unknown: let the search decide).
  // Both points on open ground (their own cell, no search around) and in different areas.
  function apartByCircuit(a,b){
    const comp=areaMap(),at=p=>{const x=Math.floor(p.x/AREA_RES),y=Math.floor(p.y/AREA_RES);return x<0||y<0||x>=AREA_N||y>=AREA_N?-1:comp[y*AREA_N+x]};
    const ca=at(a),cb=at(b);return ca>=0&&cb>=0&&ca!==cb;
  }
  const sameAreaLoose=(a,b)=>{const ca=areaOf(a),cb=areaOf(b);return ca<0||cb<0||ca===cb};
  // At most a few route searches per tick across all the men who seek.
  let seekBudget=0;
  // Same area but no grid route: the way runs through a gate passage, too narrow for the grid
  // router (the ram crew goes in the same way). Legs: to the near mouth, through, then on.
  function legsViaGate(u,goal){
    if(typeof gatePassageInfo!=='function')return null;
    const S=window.ConquerSiege;
    const gates=State.structures.filter(g=>g.type==='gate'&&!underConstruction(g)&&(!S?.gateClosed?.(g)||S?.gateBreached?.(g)))
      .sort((a,b)=>(dist(a,u)+dist(a,goal))-(dist(b,u)+dist(b,goal)));
    for(const gate of gates.slice(0,2)){
      const info=gatePassageInfo(gate,u),dx=info.far.x-info.center.x,dy=info.far.y-info.center.y,L=Math.hypot(dx,dy)||1;
      const beyond={x:info.far.x+dx/L*.6,y:info.far.y+dy/L*.6};
      if(Math.hypot(goal.x-beyond.x,goal.y-beyond.y)>Math.hypot(goal.x-info.near.x,goal.y-info.near.y))continue;   // the goal is not across it
      const to=groundLeg(u,info.near,u),on=groundLeg(beyond,goal,u);
      if(to.points.length<2&&Math.hypot(u.x-info.near.x,u.y-info.near.y)>1.5)continue;
      return[to,{kind:'ground',points:[{...info.near,z:0},{...info.far,z:0},{...beyond,z:0}]},on];
    }
    return null;
  }
  const hostileFoes=()=>combat.enemy.filter(e=>livingUnit(e)&&!e.routing&&!e.neutral&&!unitWall(e)&&!e.climbing);
  function defenderThink(u,now,foes){
    // Regiment members are moved and engaged by the Formation Engine (src/combat-formation).
    if(window.ConquerFormationGame?.owns(u))return;
    // Concentric defence: falling back to the inner sector comes before any fight.
    const rings=circleData();
    if(rings&&livingUnit(u)&&!u.routing&&!u.climbing&&u.campState!=='camped'&&u.campState!=='barracks'&&
      !(u.target&&!u.autoFoe&&!u.retreatTo&&u.kind!=='patrol')&&fallbackThink(u,now,rings))return;
    if(!livingUnit(u)||u.routing||(u.engaged&&!occupiesFootSpace(u))||u.climbing||u.legs?.length||unitWall(u)||now<(u.nextAutoAt||0))return;
    if(u.campState==='camped'||u.campState==='barracks')return;
    // Marching on the player's order (a patrol's own loop target is not an order: it breaks off).
    if(u.target&&!u.autoFoe&&u.kind!=='patrol')return;
    const reach=ENGAGE[u.kind]??14;
    const near=foes.filter(e=>Math.hypot(e.x-u.x,e.y-u.y)<=reach);
    const foe=near.length?best(near.filter(e=>sameArea(u,e)&&(u.kind!=='patrol'||routeAllowed([u,e]))),e=>Math.hypot(e.x-u.x,e.y-u.y)):null;
    if(!foe){u.nextAutoAt=now+THINK_S*1000;if(u.autoFoe){u.autoFoe=null;u.target=null;u.path=null}return}
    const d=Math.hypot(foe.x-u.x,foe.y-u.y);
    if(d<(occupiesFootSpace(u)?FOOT_SPACING+.02:.8)){u.nextAutoAt=now+THINK_S*1000;u.target=null;u.path=null;u.autoFoe=foe.id;return}
    const same=u.autoFoe===foe.id&&u.target&&Math.hypot(u.target.x-foe.x,u.target.y-foe.y)<1;
    if(same){u.nextAutoAt=now+THINK_S*1000;return}
    if(seekBudget<=0)return;                                          // no search left this tick: next tick
    seekBudget--;u.nextAutoAt=now+THINK_S*1000;
    const goal={x:foe.x,y:foe.y},route=u.kind==='patrol'?patrolRoute(u,goal,u.id):infantryRoute(u,goal,u.id,u.kind);
    if(!route){
      // A patrol that cannot reach the foe keeps walking its round: its own loop target is not
      // an order to drop. Clearing it here made updatePatrols skip to the next waypoint at
      // every think while an unreachable hostile stood within reach (PATROL-ROUTE-261118).
      if(u.kind==='patrol'&&!u.autoFoe)return;
      const legs=u.kind==='patrol'?null:legsViaGate(u,goal);
      u.target=null;u.path=null;
      if(legs){u.legs=legs;u.autoFoe=foe.id}else u.autoFoe=null;
      return;
    }
    u.target=goal;u.path=route.map(p=>({x:p.x,y:p.y}));u.pathIndex=1;u.autoFoe=foe.id;
  }
  function raidThink(e,now){
    if(window.ConquerFormationGame?.owns(e))return;
    if((e.engaged&&!occupiesFootSpace(e))||e.climbing||unitWall(e)||now<(e.nextThink||0))return;
    const foes=combat.units.filter(u=>livingUnit(u)&&!u.routing&&!unitWall(u)&&!u.climbing&&u.campState!=='barracks'&&Math.hypot(u.x-e.x,u.y-e.y)<=RAID_R);
    const foe=foes.length?best(foes.filter(u=>sameArea(u,e)),u=>Math.hypot(u.x-e.x,u.y-e.y)):null;
    if(!foe){e.nextThink=now+THINK_S*1000;return}
    const d=Math.hypot(foe.x-e.x,foe.y-e.y),archer=(e.combatKind||e.kind)==='archer';
    // Archers keep to bow range; the others close to contact.
    const stand=archer?10:occupiesFootSpace(e)?FOOT_SPACING+.02:.6;
    const tolerance=occupiesFootSpace(e)&&!archer ? .04 : .3;
    if(d<=stand+tolerance){e.nextThink=now+THINK_S*1000;e.legs=null;return}
    if(e.legs?.length&&e.raidFoe===foe.id&&Math.hypot(e.raidAt.x-foe.x,e.raidAt.y-foe.y)<1){e.nextThink=now+THINK_S*1000;return}
    if(seekBudget<=0)return;
    seekBudget--;e.nextThink=now+THINK_S*1000;
    const k=(d-stand)/d,to={x:e.x+(foe.x-e.x)*k,y:e.y+(foe.y-e.y)*k};
    const leg=groundLeg(e,to,e);
    const legs=leg.points.length>=2&&Math.hypot(leg.points.at(-1).x-to.x,leg.points.at(-1).y-to.y)<.5?[leg]:legsViaGate(e,to);
    if(!legs)return;
    e.legs=legs;e.raidFoe=foe.id;e.raidAt={x:foe.x,y:foe.y};
  }
  // ---------- a siege by concentric sectors (settlement-circle.js) ----------
  // Symmetric: the attackers want the keep and cross the sectors one by one (outside → outer
  // ring → … → the keep's sector), the defenders hold the outermost sector they can and fall back
  // inwards when it falls. Sectors, their depth and the gates between them (portals) come from
  // ConquerCircle; with no closed circuit both sides keep the plain seeking above.
  const FALLEN=new Set(['invaded','compromised','captured']);
  function circleData(){const d=window.ConquerCircle?.getSnapshot?.();return d?.compartments?.length&&d.portals?d:null}
  const sectorById=(d,id)=>d.compartments.find(c=>c.id===id)||null;
  // The goal is the innermost sector (the keep's, when it is among the deepest): circle may tag
  // the keep to the sector its door opens on, which can be an outer ring.
  const keepOf=d=>d.compartments.slice().sort((a,b)=>b.depth-a.depth||(b.mastio?1:0)-(a.mastio?1:0))[0];
  const gateById=id=>State.structures.find(s=>s.id===id&&s.type==='gate')||null;
  const gateOpen=g=>!!g&&(!window.ConquerSiege?.gateClosed?.(g)||!!window.ConquerSiege?.gateBreached?.(g));
  // Next sector towards the keep from sector id `here` (null: outside), and the gate between.
  function hopToKeep(d,here){
    const keep=keepOf(d);if(!keep)return null;
    if(here===keep.id)return{keep,hop:null};
    // A remembered breached enclosure is part of the open region in fresh topology.
    // Its former ID no longer appears at the mouths of the surviving inner gates.
    if(sectorById(d,here)?.breached)here=null;
    const key=x=>x??'outside',prev=new Map([[key(here),null]]),queue=[here];
    for(let i=0;i<queue.length;i++){
      const at=queue[i];
      for(const p of d.portals){
        if(key(p.from)!==key(at)&&key(p.to)!==key(at))continue;
        const next=key(p.from)===key(at)?p.to:p.from;
        if(prev.has(key(next)))continue;
        prev.set(key(next),{from:at,portal:p});queue.push(next);
        if(next===keep.id){
          let step=next,link=prev.get(key(step));
          while(link&&link.from!==here){step=link.from;link=prev.get(key(step))}
          return{keep,hop:{sector:step,portal:link.portal}};
        }
      }
    }
    return{keep,hop:null,unreachable:true};
  }
  // Legs through one given gate, from wherever u is to `beyond` the far mouth (then optional goal).
  function legsThrough(u,gate,goal=null){
    if(typeof gatePassageInfo!=='function')return null;
    const info=gatePassageInfo(gate,u);
    // The near mouth is the one on the man's side of the gate (same area), not the closest as
    // the crow flies: beside a ring the far mouth can be nearer, but is behind the wall.
    const outOf=m=>{const x=m.x-info.center.x,y=m.y-info.center.y,l=Math.hypot(x,y)||1;return{x:m.x+x/l*.8,y:m.y+y/l*.8}};
    // With circle the sector decides (an open gate joins both areas); otherwise the area.
    const rings=circleData(),here=rings?.sectorAt(u);
    const mine=[info.sideA,info.sideB].filter(m=>rings?rings.sectorAt(outOf(m))===here:sameArea(u,outOf(m)));
    if(mine.length===1&&mine[0]!==info.near){const n=info.far;info.far=info.near;info.near=n}
    const dx=info.far.x-info.center.x,dy=info.far.y-info.center.y,L=Math.hypot(dx,dy)||1;
    const beyond={x:info.far.x+dx/L*.8,y:info.far.y+dy/L*.8};
    const reaches=(leg,p)=>{const last=leg?.points?.at(-1);return!!last&&leg.points.length>=1&&Math.hypot(last.x-p.x,last.y-p.y)<=.1};
    let approach=groundLeg(u,info.near,u);
    if(!reaches(approach,info.near)){
      // The grid route with a military footprint does not fit the gate mouth: close by, walk
      // straight in; farther off, reach a point out in front of the mouth, then straight in.
      const nx=info.near.x-info.center.x,ny=info.near.y-info.center.y,nl=Math.hypot(nx,ny)||1;
      const front={x:info.near.x+nx/nl*1.5,y:info.near.y+ny/nl*1.5};
      if(Math.hypot(u.x-info.near.x,u.y-info.near.y)<3)approach={kind:'ground',points:[{x:u.x,y:u.y,z:0},{...info.near,z:0}]};
      else{
        let toFront=groundLeg(u,front,u);
        if(!reaches(toFront,front)){
          // Last resort: a single-file route (a man walking, not the formation's footprint),
          // e.g. a patrol pressed against a wall.
          const single=typeof findPeasantPath==='function'?militaryNav(()=>findPeasantPath(u,front,u.id,14)):null;
          if(!single||single.length<2)return null;
          toFront={kind:'ground',points:[{x:u.x,y:u.y,z:0},...single.slice(1).map(p=>({x:p.x,y:p.y,z:0}))]};
          if(!reaches(toFront,front))toFront.points.push({...front,z:0});
        }
        approach={kind:'ground',points:[...toFront.points,{...info.near,z:0}]};
      }
    }
    const legs=[approach,{kind:'ground',points:[{...info.near,z:0},{...info.far,z:0},{...beyond,z:0}]}];
    if(goal)legs.push(groundLeg(beyond,goal,u));
    return legs;
  }
  // A man standing inside a gate passage belongs to no sector. Out by the mouth on the side
  // `pick` prefers (straight: the passage is a straight run), a step beyond it.
  const passageAt=p=>typeof gatePointInPassage==='function'?State.structures.find(g=>g.type==='gate'&&!underConstruction(g)&&gatePointInPassage(g,p,.35))||null:null;
  function legsOutOfPassage(u,gate,d,pick){
    const info=gatePassageInfo(gate,u),out=side=>{const dx=side.x-info.center.x,dy=side.y-info.center.y,L=Math.hypot(dx,dy)||1;return{x:side.x+dx/L*.8,y:side.y+dy/L*.8}};
    const sides=[info.sideA,info.sideB].map(m=>({mouth:m,beyond:out(m),sector:d.sectorAt(out(m))}));
    const go=pick(sides);if(!go)return null;
    return[{kind:'ground',points:[{x:u.x,y:u.y,z:0},{...go.mouth,z:0},{...go.beyond,z:0}]}];
  }
  // A ram for a closed gate on the way: the nearest free men-at-arms crew it; the storm grabs
  // every hostile outside, so the others keep their own task.
  function rigRam(gate,near,e){
    // One stands there already: the man waiting takes the place of a fallen (or missing) crewman. A
    // ram left with fewer than two men never struck again, and nobody else could set another.
    const live=(combat.storms||[]).find(s=>s.kind==='ram'&&s.gateId===gate.id&&!s.done&&!s.burnt);
    if(live){if((e?.combatKind||e?.kind)==='infantry'&&ramCrew(live).length<RAM_CREW[live.variant]){e.assault=live.id;e.legs=null;e.cameDown=false;e.nextThink=0}return}
    // A burnt ram takes a while to replace (ENGINE_REBUILD_MS from the fire).
    if((combat.storms||[]).some(s=>s.kind==='ram'&&s.gateId===gate.id&&(!s.done||s.burnt&&performance.now()-(s.burntAt||0)<ENGINE_REBUILD_MS)))return;
    const keep=new Map(combat.enemy.map(e=>[e,{assault:e.assault,legs:e.legs,cameDown:e.cameDown}]));
    // Eight free men-at-arms bring up the covered ram; fewer carry the light one.
    // The player's own men on hold are not taken from their post.
    const free=combat.enemy.filter(e=>livingUnit(e)&&!e.routing&&(e.combatKind||e.kind)==='infantry'&&!e.assault&&!unitWall(e)&&(!isArmy(e)||e.stance==='free'));
    // /assedio: no men-at-arms free (archers and knights do not work a ram): no ram left unmanned.
    if(attackMode()&&!free.length)return;
    const variant=free.length>=RAM_CREW.covered?'covered':'light';
    autoRig=true;let storm;try{storm=addRamStorm(gate,variant)}finally{autoRig=false}
    if(!storm)return;
    const crew=new Set(free.sort((a,b)=>dist(a,near)-dist(b,near)).slice(0,RAM_CREW[variant]+2));
    for(const e of combat.enemy){const k=keep.get(e);if(k&&!crew.has(e)){e.assault=k.assault;e.legs=k.legs;e.cameDown=k.cameDown}}
  }
  // Where the men who are in stand: the middle anchor of the keep's sector, or, when something is built
  // over it, the next one that a man can stand on.
  // heartMiss: the last search that found no way there; it holds for the men around as well.
  let heartKey='',heartAt=null,heartMiss=null;
  function keepHeart(keep){
    const list=[2,1,3,0,4].map(i=>keep.anchors?.[i]).concat(keep.centroid).filter(Boolean);if(!list.length)return null;
    const key=navKey()+':'+keep.id+':'+list.map(p=>p.x+','+p.y).join(';');
    if(key!==heartKey){
      heartKey=key;heartMiss=null;const parts=meleeObstacles();
      heartAt=list.find(p=>!militaryNav(()=>pointBlockedForPeasant(p,undefined,parts)))||list[0];
    }
    return heartAt;
  }
  function campaignThink(e,now,d){
    if(window.ConquerFormationGame?.owns(e))return;
    if(e.engaged||e.climbing||unitWall(e)||now<(e.nextThink||0))return;
    if(e.legs?.length&&e.campaignLegs)return;                          // on the way through a gate
    // Defenders within reach in the same area: fight them first.
    const foe=best(combat.units.filter(u=>livingUnit(u)&&!u.routing&&!unitWall(u)&&!u.climbing&&u.campState!=='barracks'&&Math.hypot(u.x-e.x,u.y-e.y)<=18&&sameArea(u,e)),u=>Math.hypot(u.x-e.x,u.y-e.y));
    if(foe){e.campaignLegs=false;return raidThink(e,now)}
    e.nextThink=now+THINK_S*1000;
    // In a passage: on through it, out on the deeper side (towards the keep).
    const inGate=passageAt(e);
    if(inGate){
      const depth=s=>s?sectorById(d,s)?.depth||0:0;
      const legs=legsOutOfPassage(e,inGate,d,sides=>sides.slice().sort((a,b)=>depth(b.sector)-depth(a.sector))[0]);
      if(legs){e.legs=legs;e.campaignLegs=true}
      return;
    }
    const here=d.sectorAt(e),route=hopToKeep(d,here);if(!route)return;
    const archer=(e.combatKind||e.kind)==='archer';
    if(!route.hop){
      // In the keep's sector (or nowhere to go): stand at its heart.
      e.atKeep=here===route.keep.id;
      const at=keepHeart(route.keep);
      if(at&&Math.hypot(at.x-e.x,at.y-e.y)>2&&seekBudget>0){
        const near=heartMiss&&dist(e,heartMiss)<6;
        if(near&&now<heartMiss.until){e.nextThink=heartMiss.until;return}
        seekBudget--;const leg=groundLeg(e,at,e);
        if(leg.points.length>=2){e.legs=[leg];e.campaignLegs=true}
        // No way there: they stand where they are and ask less and less often (a failed search is a whole one).
        else{const n=Math.min(6,near?heartMiss.n+1:1);heartMiss={x:e.x,y:e.y,n,until:now+5000*n};e.nextThink=heartMiss.until}
      }
      return;
    }
    const gate=gateById(route.hop.portal.id);if(!gate)return;
    if(gateOpen(gate)&&route.hop.portal.open!==false){
      if(seekBudget<=0){e.nextThink=0;return}
      seekBudget--;e.legs=legsThrough(e,gate);e.campaignLegs=!!e.legs;e.throughGate=gate.id;
      if(!e.legs)e.nextThink=now+4000;                                  // no way to the mouth: try again later
      return;
    }
    // Closed: the ram for it, and the others wait out of reach of the door.
    const info=gatePassageInfo(gate,e);
    // The mouth on the man's own side, as in legsThrough: beside a ring the inner one can be nearer as
    // the crow flies, and behind a closed gate no one ever gets there.
    const outOf=m=>{const x=m.x-info.center.x,y=m.y-info.center.y,l=Math.hypot(x,y)||1;return{x:m.x+x/l*.8,y:m.y+y/l*.8}};
    const own=[info.sideA,info.sideB].filter(m=>(d.sectorAt(outOf(m))||null)===(here||null));
    if(own.length===1&&own[0]!==info.near){info.far=info.near;info.near=own[0]}
    if(!archer)rigRam(gate,info.near,e);
    if(e.assault)return;
    // /assedio: a ladder or a tower is the way in while the gate holds. The archers keep shooting from
    // outside as long as there is someone else to send up.
    if(isArmy(e)&&(!archer||!armyUnits().some(o=>(o.combatKind||o.kind)!=='archer'))){
      const way=best((combat.storms||[]).filter(standingStorm),s=>dist(s.foot,e));
      if(way){joinStorm(e,way);return}
    }
    if(archer&&joinMantlet(e,gate,now))return;
    // /assedio: already walking to his place before this gate. The place does not change, so neither does
    // the way (searching it again every second was most of the cost of the general assault).
    if(isArmy(e)&&e.legs?.length&&e.waitGate===gate.id)return;
    const back=archer?10:4,dx=info.near.x-info.center.x,dy=info.near.y-info.center.y,L=Math.hypot(dx,dy)||1;
    // Spread along the wall, each man in his own place (from his id).
    const slot=([...String(e.id)].reduce((a,c)=>a+c.charCodeAt(0),0)%9)-4;
    const wait={x:info.near.x+dx/L*back+slot*.6*info.vx,y:info.near.y+dy/L*back+slot*.6*info.vy};
    if(Math.hypot(wait.x-e.x,wait.y-e.y)<1.2||seekBudget<=0)return;
    if(isArmy(e)){
      let legs=armyLegs(e,wait,false);
      if(!legs){seekBudget=0;legs=armyLegs(e,wait)}
      if(legs){e.legs=legs;e.campaignLegs=false;e.waitGate=gate.id}else e.nextThink=now+4000;
      return;
    }
    seekBudget--;const leg=groundLeg(e,wait,e);if(leg.points.length>=2){e.legs=[leg];e.campaignLegs=false}
  }
  // Defenders: fall back to the next sector inwards when theirs falls or is overrun (as many
  // hostiles as defenders, or a few once it is broken open); open the inner gate to pass and close it behind the last one.
  // A man falling back does not stop to fight.
  function defenceSector(d,u){
    if(!unitWall(u))return d.sectorAt(u);
    const ww=WW(),frame=ww?.frame(u.wall),at=ww?.at(u.wall);
    if(!frame||!at)return null;
    const sectors=[];
    for(const side of [-1,1])for(const extra of [.45,.9,1.4]){
      const offset=(frame.half||.25)+extra;
      const id=d.sectorAt({x:at.x+frame.ex*side*offset,y:at.y+frame.ey*side*offset});
      if(id){sectors.push(sectorById(d,id));break}
    }
    return sectors.filter(Boolean).sort((a,b)=>a.depth-b.depth)[0]?.id||null;
  }
  const RETREAT_RATIO=1,RETREAT_MIN_FOES=3,RETREAT_CLEAR_U=3.5;
  function clearGateMouth(u,gate){
    const info=gatePassageInfo(gate,u),dx=u.x-gate.x,dy=u.y-gate.y,L=Math.hypot(dx,dy)||1;
    for(const k of [3,2.2,1.5]){
      const side=(([...String(u.id)].reduce((a,c)=>a+c.charCodeAt(0),0)%5)-2)*.5*(info?1:0);
      const to={x:u.x+dx/L*k+(info?.vx||0)*side,y:u.y+dy/L*k+(info?.vy||0)*side};
      if(typeof pointBlockedForPeasant==='function'&&pointBlockedForPeasant(to,u.id))continue;
      if(!safeMilitarySegment(u,to,u.id,u.kind||'infantry'))continue;
      u.legs=[{kind:'ground',points:[{x:u.x,y:u.y,z:0},{x:to.x,y:to.y,z:0}]}];return true;
    }
    return false;
  }
  // Through the refuge gate: the fall back is over for him and, if he is the last, the gate shuts.
  // He keeps walking to his anchor (still pressing through friends), but the gate no longer waits
  // for him to get there: ASSEDIO t11 kept it open ~130 s, the men already inside counted as
  // still falling back until they reached the far end of the inner bailey.
  function retreatArrived(u,gate){
    u.retreatTo=u.retreatGate=u.retreatFrom=null;
    // Arrived in the gate's mouth (his last leg found no way on): a few steps further in, out
    // of the way of the men still coming (t8: 18 men stuck behind those standing at the sill).
    if(!u.legs?.length&&gate&&Math.hypot(u.x-gate.x,u.y-gate.y)<RETREAT_CLEAR_U)clearGateMouth(u,gate);
    u.retreatInside=u.legs?.length?u.legs:null;
    // The last one through shuts the gate (unless it is broken in).
    const behind=combat.units.some(o=>livingUnit(o)&&o!==u&&!o.routing&&o.retreatGate===gate?.id);   // only men actually falling back (a straggler left on the outer wall kept it open for ever)
    if(gate&&!behind&&!window.ConquerSiege?.gateBreached?.(gate)){window.ConquerSiege?.setGateClosed?.(gate.id,true);window.ConquerCircle?.invalidate?.('gate closed behind the retreat')}
  }
  function fallbackThink(u,now,d){
    if(u.retreatTo){
      if(u.legs?.length){
        // Past the gate on the refuge side (clear of its passage and of its mouth): arrived.
        if(!unitWall(u)&&!u.climbing){
          const gate=gateById(u.retreatGate);
          if(gate&&Math.hypot(u.x-gate.x,u.y-gate.y)>=RETREAT_CLEAR_U&&!passageAt(u)&&defenceSector(d,u)===u.retreatTo)retreatArrived(u,gate);
        }
        return true;
      }
      const here=defenceSector(d,u);
      if(!unitWall(u)&&here===u.retreatTo){retreatArrived(u,gateById(u.retreatGate));return false}
      const gate=gateById(u.retreatGate);
      // Already in the refuge gate's passage: straight out on the refuge side.
      const inGate=passageAt(u);
      if(inGate){
        const legs=legsOutOfPassage(u,inGate,d,sides=>sides.find(s=>s.sector===u.retreatTo)||null);
        if(legs){u.legs=legs;u.target=null;u.path=null;return true}
      }
      if(now<(u.retreatRetryAt||0))return true;
      if(gate&&seekBudget>0){
        seekBudget--;
        // Each to one of the refuge's anchors (from his id): the crowd spreads out past the gate.
        const anchors=sectorById(d,u.retreatTo)?.anchors||[];
        const goal=anchors.length?anchors[[...String(u.id)].reduce((a,ch)=>a+ch.charCodeAt(0),0)%anchors.length]:null;
        if(unitWall(u)){
          // Reach the ground on this side before crossing the refuge gate.
          const info=gatePassageInfo(gate,u),down=planLegs(u,{ground:info.near},{down:'stairs'});
          const last=down?.at(-1)?.points?.at(-1),through=legsThrough({...u,...info.near},gate,goal);
          if(last&&Math.hypot(last.x-info.near.x,last.y-info.near.y)<.1&&through)u.legs=[...down,...through];
        }else u.legs=legsThrough(u,gate,goal);
        u.target=null;u.path=null;
        if(!u.legs?.length){
          // No way through: try again a little later; after a few failures hold the ground.
          u.retreatFails=(u.retreatFails||0)+1;u.retreatRetryAt=now+3000;
          if(u.retreatFails>=4){u.retreatTo=u.retreatGate=u.retreatFrom=null;u.retreatFails=0;u.holdUntil=now+20000;return false}
        }else u.retreatFails=0;
      }
      return true;
    }
    if(now<(u.holdUntil||0))return false;                               // a failed fall back: hold for a while
    const here=defenceSector(d,u);if(!here)return false;
    const sector=sectorById(d,here);if(!sector||sector.mastio&&!sector.adjacentIds?.length)return false;
    // The whole sector counts: men on its walls and on its ground, the enemy's too (the circle's
    // control tally). Fall back at parity, or at RETREAT_MIN_FOES inside once the sector is open to
    // the outside (a gate broken in, a breach): at two to one the garrison fought on in the outer
    // bailey until it was wiped out (ASSEDIO 22/12/2026).
    const c=sector.control;
    const hostiles=c?c.groundEnemies+c.wallEnemies:combat.enemy.filter(e=>livingUnit(e)&&!e.neutral&&d.sectorAt(e)===here).length;
    const friends=c?c.groundDefenders+c.wallDefenders:combat.units.filter(o=>livingUnit(o)&&!o.routing&&d.sectorAt(o)===here).length;
    const open=!!sector.breached||d.portals.some(p=>(p.from===here||p.to===here)&&
      (sectorById(d,p.from===here?p.to:p.from)?.depth||0)<sector.depth&&window.ConquerSiege?.gateBreached?.(gateById(p.id)));
    if(!FALLEN.has(sector.state)&&!(hostiles>=RETREAT_MIN_FOES&&(hostiles>=friends*RETREAT_RATIO||open)))return false;
    // Deeper sector next door: through an open gate, or one the defenders open themselves.
    const inner=d.portals.filter(p=>p.from===here||p.to===here).map(p=>({p,next:p.from===here?p.to:p.from}))
      .map(o=>({...o,sector:sectorById(d,o.next)})).filter(o=>o.sector&&o.sector.depth>sector.depth&&!FALLEN.has(o.sector.state))
      .sort((a,b)=>b.sector.depth-a.sector.depth)[0];
    if(!inner)return false;                                             // last stand
    const gate=gateById(inner.p.id);if(!gate)return false;
    if(window.ConquerSiege?.gateClosed?.(gate)){
      // Never open it with the enemy at the door, nor once it was shut on the enemy (the
      // ultimatum): the men still outside make their last stand.
      if(hostileAtGate(gate)||combat.sealedGates?.has(gate.id))return false;
      window.ConquerSiege?.setGateClosed?.(gate.id,false);window.ConquerCircle?.invalidate?.('gate opened for the retreat')}
    (combat.retreatGates||(combat.retreatGates=new Set())).add(gate.id);
    u.retreatTo=inner.next;u.retreatGate=gate.id;u.retreatFrom=here;u.autoFoe=null;u.target=null;u.path=null;
    return true;
  }
  // A hostile at the gate's mouth (or in its passage), on either side.
  function hostileAtGate(gate){
    const info=typeof gatePassageInfo==='function'?gatePassageInfo(gate):null;if(!info)return false;
    return combat.enemy.some(e=>livingUnit(e)&&!e.neutral&&!unitWall(e)&&
      (Math.hypot(e.x-info.sideA.x,e.y-info.sideA.y)<RETREAT_DOOR_U||Math.hypot(e.x-info.sideB.x,e.y-info.sideB.y)<RETREAT_DOOR_U||Math.hypot(e.x-info.center.x,e.y-info.center.y)<RETREAT_DOOR_U));
  }
  // The gates opened for a fall back are watched every tick: shut once nobody is still falling
  // back through them, or as soon as an enemy comes within the ultimatum radius of the door
  // (RETREAT_DOOR_U, PO 23/12/2026: 3-4 U). The gate shuts at once, whoever is still outside:
  // only the men already in the passage get through; the stragglers hold where they are, and
  // the gate stays sealed for the rest of the fight (they cannot have it opened again).
  const RETREAT_DOOR_U=3.5;
  function retreatGateWatch(){
    const set=combat.retreatGates;if(!set?.size)return;
    const S=window.ConquerSiege;
    for(const id of [...set]){
      const gate=gateById(id);
      if(!gate||S?.gateClosed?.(gate)||S?.gateBreached?.(gate)){set.delete(id);continue}
      const coming=combat.units.filter(o=>livingUnit(o)&&!o.routing&&o.retreatGate===id);
      const ultimatum=hostileAtGate(gate);
      if(coming.length&&!ultimatum)continue;
      S?.setGateClosed?.(id,true);set.delete(id);
      if(ultimatum)(combat.sealedGates||(combat.sealedGates=new Set())).add(id);
      for(const o of coming){
        o.retreatTo=o.retreatGate=o.retreatFrom=null;
        if(passageAt(o)){o.retreatInside=o.legs?.length?o.legs:null;continue}   // already under the arch: through
        o.legs=null;o.holdUntil=performance.now()+20000;
      }
      window.ConquerCircle?.invalidate?.('gate closed behind the retreat');
    }
  }
  function tick(dt){
    if(!combat||!activeWell()||!Number.isFinite(dt)||dt<=0)return;
    dt=Math.min(dt,.25);
    // /assedio is a set battle: no wolves, outlaws or random threats join it.
    if(!attackMode()){
    window.ConquerWolves?.tick(dt);
    // Outlaws (brigands, bandit lair, raiders) are ordinary enemy entities;
    // their spawning and AI belong to settlement-outlaws.js.
    window.ConquerOutlaws?.tick(dt);
    // The threat generator decides, once a game day, what appears next.
    window.ConquerThreats?.tick(dt);
    }
    window.ConquerAttack?.tick?.(dt);
    // A DEV scenario director (src/dev-siege-scenario.js) runs its phases on game time.
    window.ConquerSiegeScenario?.tick?.(dt);
    window.ConquerCamp?.synchronize();
    stormSearchStep(dt);approachStep(dt);
    const thinkAt=performance.now();seekBudget=window.__conquerSeekOff?0:3;   // QA switch: compare with no seeking
    if(combat.enemy.length&&!window.__conquerSeekOff){const foes=hostileFoes();if(foes.length)for(const u of combat.units)defenderThink(u,thinkAt,foes)}
    if(combat.enemy.length)retreatGateWatch();
    window.ConquerSoldiers?.frame(dt);
    updatePatrols(performance.now());
    let moved=prepareFootMovement(dt);
    for(const u of combat.units){
      // Orders onto/along/off the walls run as legs (ground, climb, wall walk).
      if(u.legs?.length&&!u.defeated&&!u.routing){
        if(stepLegs(u,dt,u.kind==='knight'?1.5:u.kind==='patrol'||u.retreatTo||(u.retreatInside&&u.retreatInside===u.legs)?1.15:.8))moved=true;   // falling back at the double
        continue;
      }
      if(!u.target||u.defeated||u.routing||u.campState==='camped'||u.campState==='barracks')continue;
      if(window.ConquerFormationGame?.owns(u))continue;   // the regiment moves its own men
      if(!u.path?.length){
        const route=u.kind==='patrol'?patrolRoute(u,u.target,u.id):infantryRoute(u,u.target,u.id,u.kind);
        u.path=route?.map(p=>({x:p.x,y:p.y}))||null;u.pathIndex=1;
        if(!u.path){u.target=null;if(u.kind==='patrol'){u.patrolProbeOffset=(u.patrolProbeOffset||0)+1;u.nextPatrolAt=performance.now()+650}continue}
      }
      let budget=dt*(u.kind==='knight'?1.5:u.kind==='patrol'?1.15:.8)*(window.ConquerCrossings?.movementMultiplier(u)||1);
      while(budget>0&&u.target){
        const next=u.path[u.pathIndex];
        if(!next){u.target=null;u.path=null;break}
        const length=dist(u,next);
        if(length<.025){if(!moveFoot(u,next.x,next.y))break;u.pathIndex++;continue}
        const step=Math.min(length,budget);
        const nextPos={x:u.x+(next.x-u.x)*step/length,y:u.y+(next.y-u.y)*step/length};
        if(!safeMilitarySegment(u,nextPos,u.id,u.kind)||
           (u.kind==='patrol'&&!routeAllowed([u,nextPos]))){
          u.target=null;u.path=null;
          if(u.kind==='patrol'){
            u.patrolProbeOffset=(u.patrolProbeOffset||0)+1;
            u.nextPatrolAt=performance.now()+650;
          }else status('Cliff or obstruction blocks unit footprint: stopped');
          break;
        }
        const oldX=u.x,oldY=u.y;
        if(!moveFoot(u,nextPos.x,nextPos.y)){moved=moved||u.x!==oldX||u.y!==oldY;break}
        budget-=step;moved=true;
        if(step>=length)u.pathIndex++;
      }
      // Record real military movement on snowy ground (knight = horse track).
      window.ConquerSnowTracks?.observe(u.id,u,State.clock.day,u.kind==='knight'?'horse':'person');
    }
    // Formation Engine: regiments move their soldiers (one shared route each); damage, morale
    // and engagement stay with ConquerCombatRules below.
    if(window.ConquerFormationGame?.tick(dt))moved=true;
    // Attackers: assault AI at their storm points, then along the walls.
    const nowMs=performance.now();
    for(const e of combat.enemy){
      if(!livingUnit(e)||e.routing)continue;
      if(e.assault)assaultThink(e,nowMs);
      else if(e.torch)torchThink(e,nowMs);
      // 'assault' with no engine left: he came down inside, on towards the keep like the free men.
      else if(isArmy(e)&&e.stance!=='free'&&e.stance!=='assault')holdThink(e,nowMs);
      else if(!e.digging&&!e.scripted&&e.kind!=='wolf'&&!e.neutral){const d=circleData();if(d)campaignThink(e,nowMs,d);else raidThink(e,nowMs)}
      if(e.throughGate)heldAtGate(e,nowMs);
      if(e.legs?.length&&stepLegs(e,dt,e.kind==='knight'||e.combatKind==='knight'?1.5:.8))moved=true;
    }
    ramStep(dt);
    keepStep(dt);
    if(moved){visibilityDirty=true;maskDirty=true}
    window.ConquerCamp?.synchronize();
    // Combat AI, target acquisition and LOS are capped at 10 Hz.
    // World unit movement remains driven by the regular simulation delta.
    const rules=window.ConquerCombatRules;
    tacticalRuleAccum=Math.min(.25,tacticalRuleAccum+dt);
    if(rules&&tacticalRuleAccum>=.1){
      const step=tacticalRuleAccum;tacticalRuleAccum=0;
      const ruleStart=performance.now();
      // Neutral daytime fauna must not trigger tower roster scans or
      // expensive combat target acquisition.
      const hostiles=combat.enemy.filter(e=>!e.neutral&&!e.defeated&&(!e.stats||e.stats.hp>0));
      for(const e of combat.units.concat(hostiles)){
        e.h=terrainElevation(e)+(e.z||0);e.visualZ=e.h+.6;
      }
      for(const e of hostiles)e.faction??='dev_hostile';
      const sees=(e,shooter)=>{
          // An arrow slit can fire only through its own outward opening;
          // rooftop posts retain a full-circle field of fire.
          if(Number.isFinite(shooter.nx)){
            const d=Math.hypot(e.x-shooter.x,e.y-shooter.y)||1;
            const facing=((e.x-shooter.x)*shooter.nx+(e.y-shooter.y)*shooter.ny)/d;
            if(facing<.45)return false;
          }
          // A bow keeps its physical range, but a tower cannot select a
          // target farther than its current (night-adjusted) sight radius.
          const height=clamp(Math.round(shooter.h),0,8);
          const range=Math.min(rules.shooterRange(shooter,e),combatVisionRadius(height));
          return sourceSees({x:shooter.x,y:shooter.y,h:shooter.h,visualZ:shooter.visualZ,r:range},e);
        };
      rules.update(step,combat.units,combat.enemy,hostiles.length?archers().concat(mobileArchers(combat.units)):[],sees,
        // Melee only between men on the same level: on the ground, or on the same joined walls.
        (a,b)=>{
          const la=levelOf(a);if(la!==levelOf(b)||la==='climb')return false;
          if(la!=='ground')return true;
          return safeMilitarySegment(a,b,a.id,a.kind||'knight',perf.meleeSnapshot?meleeObstacles():null)&&Math.abs(terrainElevation(a)-terrainElevation(b))<=1;
        },mobileArchers(hostiles),sees);
      stoneDrops(step);engineFireStep(step);archerRedeploy(performance.now(),hostiles);
      if(hostiles.length)bartizanDrops(step,hostiles);
      const ruleMs=performance.now()-ruleStart;
      if(window.__conquerPerf)window.__conquerPerf.combatRulesMs=ruleMs;
      if(ruleMs>25)window.__conquerAnalytics?.event('COMBAT_RULES_SLOW',{ms:+ruleMs.toFixed(1),archers:hostiles.length?archerRoster.length:0,hostiles:hostiles.length},'warn',3000);
    }
    // Data-oriented snapshot of every man after this tick (src/unit-store.js): typed arrays in one
    // transferable buffer for tight loops, a worker or the GPU. Read-only copy; the objects stay the truth.
    if(window.ConquerUnitStore){unitStore||(unitStore=window.ConquerUnitStore.create());unitStore.sync([combat.units,combat.enemy])}
  }
  let unitStore=null;
  function paint(p,mode){
    const q=point(p.x,p.y),r=clamp(Number(combat.brushRadius)||5,1,16);
    if(lastPaint&&dist(lastPaint,q)>r*.55){
      const count=Math.ceil(dist(lastPaint,q)/(r*.45));
      for(let i=1;i<count;i++){
        const t=i/count;appendStroke({x:lastPaint.x+(q.x-lastPaint.x)*t,y:lastPaint.y+(q.y-lastPaint.y)*t,r,mode});
      }
    }
    appendStroke({x:q.x,y:q.y,r,mode});
    if(combat.strokes.length>2500){combat.strokes.splice(0,combat.strokes.length-2500);indexedStrokes=-1;}
    lastPaint=q;civilianRouteCache.clear();invalidateUrbanGeometry();invalidateSceneCache('ground');changed(true);
  }
  let queuedToolDraw=false;
  function requestToolDraw(){
    // Active simulation already repaints the full world at an adaptive FPS.
    // Avoid synchronous redraws for every mousemove on brush strokes.
    if(State.clock.speed>0||queuedToolDraw)return;
    queuedToolDraw=true;
    requestAnimationFrame(()=>{queuedToolDraw=false;draw()});
  }
  function handleDown(e){
    if(e.button!==0)return;
    const p=pointerWorld(e),kind=State.tool.kind;
    if(kind==='combat-brush'){
      e.preventDefault();e.stopImmediatePropagation();painting=true;lastPaint=null;
      canvas.setPointerCapture(e.pointerId);paint(p,State.tool.combatBrush);requestToolDraw();return;
    }
    if(kind==='combat-storm'&&State.tool.stormKind==='ram'){
      e.preventDefault();e.stopImmediatePropagation();
      const s=structureAtScreen(pointerScreen(e))||structureAt(p);
      if(s?.type!=='gate'){status('Click a gate to set the ram against it');return}
      if(addRamStorm(s))setTool({kind:'select',label:'Select'});
      syncButtons();draw();return;
    }
    if(kind==='combat-storm'&&State.tool.stormKind==='mantlet'){
      e.preventDefault();e.stopImmediatePropagation();
      const s=structureAtScreen(pointerScreen(e))||structureAt(p),hit=s?.type==='gate'?s:WW()?.pickScreen(pointerScreen(e))||WW()?.locate(p,1.2);
      if(!hit){status(attackMode()?'Clicca una porta o la sommità di un muro':'Click a gate or the top of a wall to bring a mantlet before it');return}
      if(addMantletStorm(hit))setTool({kind:'select',label:'Select'});
      syncButtons();draw();return;
    }
    if(kind==='combat-storm'&&State.tool.stormKind==='trebuchet'){
      e.preventDefault();e.stopImmediatePropagation();
      const out=window.ConquerTrebuchets?.add(p);
      if(!out?.ok){status(out?.reason||'Trebuchets unavailable');return}
      setTool({kind:'select',label:'Select'});
      status('Trebuchet set up · target '+out.target);syncButtons();draw();return;
    }
    if(kind==='combat-storm'&&State.tool.stormKind==='fill'){
      e.preventDefault();e.stopImmediatePropagation();
      const result=window.ConquerEarthworks?.start(p);
      if(!result?.ok){status(result?.reason||'Earthworks unavailable');return}
      for(let i=0;i<3;i++)combat.enemy.push({
        id:uid(),x:p.x+(i-1)*.6,y:p.y+result.work.radius+1.2,
        faction:'dev_hostile',combatKind:'infantry',digging:result.work.id
      });
      changed();setTool({kind:'select',label:'Select'});
      status('Fill begun · '+result.levels+' level(s) to H '+result.work.targetZ.toFixed(1)+' · 3 squads digging');
      syncButtons();draw();return;
    }
    if(kind==='combat-storm'){
      e.preventDefault();e.stopImmediatePropagation();
      // A ladder on the Mastio goes against its raised door.
      const keep=State.tool.stormKind==='ladder'?structureAtScreen(pointerScreen(e))||structureAt(p):null;
      if(keep?.type==='tower'&&window.ConquerKeepEntrance?.entrance(keep)){
        if(addKeepStorm(keep))setTool({kind:'select',label:'Select'});
        syncButtons();draw();return;
      }
      const hit=WW()?.pickScreen(pointerScreen(e))||WW()?.locate(p,1.2);
      if(!hit){status('Click the top of a wall (T2+, finished)');return}
      if(addStorm(State.tool.stormKind,{wallId:hit.wallId,t:hit.t}))setTool({kind:'select',label:'Select'});
      syncButtons();draw();return;
    }
    if(kind==='combat-intruder'){
      e.preventDefault();e.stopImmediatePropagation();
      const torch=!!State.tool.torch;
      combat.enemy.push({id:uid(),x:p.x,y:p.y,faction:'dev_hostile',combatKind:'infantry',...(torch?{torch:true}:{})});changed();setTool({kind:'select',label:'Select'});
      status(torch?'Torch-bearer placed: he goes for the nearest thing that burns':'Test intruder placed — visible only within line of sight');draw();return;
    }
    if(kind==='combat-fire'){
      // Burning shots at the structure clicked, loosed from outside the walls.
      e.preventDefault();e.stopImmediatePropagation();
      const s=structureAtScreen(pointerScreen(e))||structureAt(p);
      if(!s){status('Click a structure');return}
      const n=window.ConquerFire?.volley(s,State.tool.fireKind,activeWell()||null);
      status(n?(State.tool.fireKind==='stone'?'Burning stone loosed at ':n+' fire arrows loosed at ')+s.type:'Nothing to aim at');
      draw();return;
    }
    if(kind==='combat-orders'||kind==='select'){
      // /assedio: the player selects his besiegers, never the castle's garrison.
      const hit=(attackMode()?armyUnits():combat.units).filter(u=>!u.defeated&&!u.routing&&!u.campState&&dist(u,p)<(attackMode()?.6:1.1))
        .sort((a,b)=>dist(a,p)-dist(b,p))[0];
      // The player's warships take the same orders (settlement-fleet.js).
      if(!hit&&window.ConquerFleet?.selectAt(p,e.shiftKey)){
        e.preventDefault();e.stopImmediatePropagation();
        if(!e.shiftKey){selectedIds.clear();selected=null}
        setTool({kind:'combat-orders',label:'Navi: clic sul mare, su una nave nemica o su un molo'});
        syncButtons();draw();return;
      }
      if(hit){
        e.preventDefault();e.stopImmediatePropagation();
        if(!e.shiftKey)window.ConquerFleet?.clearSelection();
        selectCombatUnits([hit],e.shiftKey,e.shiftKey);
        setTool({kind:'combat-orders',label:'Orders: select, Shift+click or drag a box'});
        syncButtons();draw();return;
      }
      // Delay blank-ground action until pointerup to distinguish a move order
      // from box selection. Capture-phase prevents building clicks on drags.
      e.preventDefault();e.stopImmediatePropagation();
      const start=pointerScreen(e);
      selectionDrag={pointerId:e.pointerId,start,end:{...start},shift:e.shiftKey,kind};
      canvas.setPointerCapture(e.pointerId);requestToolDraw();return;
    }
  }
  canvas.addEventListener('pointerdown',handleDown,true);
  canvas.addEventListener('pointermove',e=>{
    if(selectionDrag&&selectionDrag.pointerId===e.pointerId){
      e.preventDefault();e.stopImmediatePropagation();
      selectionDrag.end=pointerScreen(e);
      requestToolDraw();return;
    }
    if(!painting)return;
    e.stopImmediatePropagation();e.preventDefault();paint(pointerWorld(e),State.tool.combatBrush);requestToolDraw();
  },true);
  for(const type of ['pointerup','pointercancel'])canvas.addEventListener(type,e=>{
    if(selectionDrag&&selectionDrag.pointerId===e.pointerId){
      e.preventDefault();e.stopImmediatePropagation();
      const drag=selectionDrag;selectionDrag=null;
      if(canvas.hasPointerCapture?.(e.pointerId))canvas.releasePointerCapture(e.pointerId);
      if(type==='pointercancel'){draw();return}
      drag.end=pointerScreen(e);
      const dx=drag.end.x-drag.start.x,dy=drag.end.y-drag.start.y;
      if(Math.hypot(dx,dy)>=6){
        const x0=Math.min(drag.start.x,drag.end.x),x1=Math.max(drag.start.x,drag.end.x);
        const y0=Math.min(drag.start.y,drag.end.y),y1=Math.max(drag.start.y,drag.end.y);
        const hits=combat.units.filter(u=>{
          if(u.defeated||u.routing||u.campState||attackMode())return false;
          const q=w2s(u,.08+(u.z||0));return q.x>=x0&&q.x<=x1&&q.y>=y0&&q.y<=y1;
        }).concat(attackMode()?armyUnits().filter(u=>{const q=w2s(u,.08+(u.z||0));return q.x>=x0&&q.x<=x1&&q.y>=y0&&q.y<=y1}):[]);
        selectCombatUnits(hits,drag.shift);
        const shipHits=window.ConquerFleet?.selectInBox(x0,y0,x1,y1,drag.shift)||0;
        if(hits.length||shipHits)setTool({kind:'combat-orders',label:'Orders: click destination'});
      }else if(drag.kind==='combat-orders'&&window.ConquerFleet?.selectedShips().length&&!drag.shift){
        const msg=window.ConquerFleet.orderAt(pointerWorld(e));if(msg)status(msg);
        if(selectedIds.size)issueGroupMove(pointerWorld(e));
      }else if(drag.kind==='combat-orders'&&selectedIds.size&&!drag.shift){
        // Clicking a wall top sends the selection up onto the wall walk.
        const wallHit=WW()?.pickScreen(pointerScreen(e));
        if(wallHit&&attackMode())armyWallOrder(wallHit);
        else if(wallHit)issueWallOrder(combat.units.filter(u=>selectedIds.has(u.id)&&!u.defeated&&!u.routing),wallHit);
        else issueGroupMove(pointerWorld(e));
      }else if(!drag.shift){
        clearCombatSelection();
        if(drag.kind==='select'){
          const sp=pointerScreen(e);
          selectStructure(structureAtScreen(sp)||structureAt(pointerWorld(e)));
        }
      }
      draw();return;
    }
    if(!painting)return;
    painting=false;lastPaint=null;e.stopImmediatePropagation();
    // Apply White Zone edits once on pointer release; never re-route each drag sample.
    whiteBoundaryPending=false;whiteBoundarySignature='';patrolNavRevision++;patrolRouteCache.clear();
    for(const u of combat.units)if(u.kind==='patrol'){u.target=null;u.path=null;u.nextPatrolAt=0}
    if(activeWell())updateAlert(observers());
    window.ConquerCircle?.invalidateControl?.('alarm zone brush changed');
    window.ConquerCircle?.updateControl?.(true);
    scheduleLocalSave();requestToolDraw();
  },true);
  window.addEventListener?.('keydown',e=>{
    if(e.key!=='Escape'||!(selectedIds.size||window.ConquerFleet?.selectedShips().length)||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||''))return;
    clearCombatSelection();setTool({kind:'select',label:'Select'});draw();
  },true);
  const styles=document.createElement('style');
  styles.textContent='#combatCanvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4} #combatControls{border:1px solid #78634c;border-radius:10px;padding:9px;margin:8px 0;background:#211b15} #combatControls h3{margin:3px 0 8px} #combatControls .combat-row{display:flex;gap:4px;margin-bottom:5px} #combatControls button{font-size:11px;flex:1;padding:7px 4px} #combatControls .combat-row button.active{background:#f2c772;color:#20180c} #combatRecall[data-mode=green]{background:#35874e;color:#fff} #combatRecall[data-mode=hall]{background:#ad3438;color:#fff} #combatMute:disabled{opacity:.55} #combatControls label{font-size:11px;display:flex;gap:8px;align-items:center} #combatControls input{flex:1;min-width:0} #combatAlarm[data-level=general]{color:#fc6868} #combatAlarm[data-level=local]{color:#efc06c} #combatCircleStatus[data-danger="1"]{color:#f0a27c}';
  document.head.appendChild(styles);
  const ui=document.createElement('div');
  ui.id='combatControls';
  ui.innerHTML='<h3>COMBAT · Command</h3>'+
    '<div class="combat-row"><button id="combatZones">Zones OFF</button><button id="combatRecall" title="Bell: green safe zones, then red: nearest Common Hall" aria-label="Raise alarm">🔔</button><button id="combatMute" title="Release all recalled civilians and recruits" aria-label="Release">🔕</button></div>'+
    '<div class="combat-row"><button data-combat-brush="allow">White +</button><button data-combat-brush="deny">White −</button><button data-combat-brush="yellow">Yellow</button><button data-combat-brush="green">Green</button></div>'+
    '<div class="combat-row"><button data-combat-brush="eraseYellow">− Yellow</button><button data-combat-brush="eraseGreen">− Green</button><button id="combatOrders">Orders</button><button id="combatDeselect" title="Clear selection (Esc)">Deselect</button><button id="combatMoor" title="Selected warships tie up at the nearest free military pier">Attracca</button></div>'+
    '<div class="combat-row"><button id="combatRecruit" title="Enlist an L1 man in the Barracks (15 gold, then an L2 wage a day)">Arruola +1</button><button id="combatDismiss" title="Send a free soldier back to L1 work">Congeda −1</button></div>'+
    '<div class="legend" id="combatReserve">Caserma · soldati 0 / 0</div>'+
    '<div class="combat-row"><button id="combatPatrolAdd" title="Two soldiers of the reserve patrol the White Zone border">Pattuglia +</button><button id="combatRoundAdd" title="Two soldiers of the reserve walk the round of the village roads">Ronda +</button><button id="combatPatrolRemove">Pattuglia −</button></div>'+
    '<div class="legend" id="combatPatrolCount">White Zone patrols · 0</div>'+
    '<label>Brush radius <input id="combatBrushSize" type="range" min="1" max="16" value="5"><b id="combatBrushReadout">5U</b></label>'+
    '<div class="combat-row"><button id="combatIntruder">Test intruder</button><button id="combatClearEnemies">Clear intruders</button></div>'+
    '<div class="combat-row"><button id="combatTorch" title="Place an attacker with a torch: he sets alight the nearest thing that burns">Torch-bearer</button><button data-combat-fire="arrows" title="Click a structure: a volley of fire arrows from outside">Fire arrows</button><button data-combat-fire="stone" title="Click a structure: a burning trebuchet stone">Fire stone</button><button id="combatBuckets" title="Bucket brigade: women run water from the nearest well to every fire">Buckets ON</button></div>'+
    '<div class="combat-row"><button data-combat-storm="ladder" title="Set an assault ladder against a wall: intruders storm it">Assault · ladder</button><button data-combat-storm="tower" title="Set an assault tower against a wall: intruders storm it">Assault · tower</button><button data-combat-storm="ram" title="Set a ram against a gate: intruders batter it in">Assault · ram</button><button data-combat-storm="mantlet" title="Bring a mantlet before a gate or a wall: the archers behind it are covered from arrows">Assault · mantlet</button><button data-combat-storm="fill" title="Fill a ravine up to the plateau: three moat-fills per level, dug by infantry">Assault · fill</button><button data-combat-storm="trebuchet" title="Place an enemy trebuchet outside the walls: it shoots burning stones at the nearest fortification in reach (beyond a tower ballista\u2019s)">Assault · trebuchet</button></div>'+
    '<div class="legend" id="combatSelection">Select a unit to move</div>'+ 
    '<div class="legend" id="combatStats">Combat stats · Coffee Battles</div>'+
    '<div class="legend" id="combatAlarm" data-level="clear">No alert</div>'+
    '<div class="legend" id="combatCircleStatus">Compartimenti · controllo in attesa</div>';
  document.querySelector('#builder h2').insertAdjacentElement('afterend',ui);
  const $=id=>document.getElementById(id);
  function syncButtons(){
    if(!combat||!$('combatZones'))return;
    const devFog=$('devCombatFog');
    if(devFog){devFog.textContent='🌫 Nebbia '+(combat.fog?'ON':'OFF');devFog.setAttribute('aria-pressed',String(!!combat.fog))}
    $('combatZones').textContent='Zones '+(combat.zones?'ON':'OFF');
    if($('combatBuckets'))$('combatBuckets').textContent='Buckets '+(window.ConquerFire?.brigade.on()===false?'OFF':'ON');
    $('combatRecall').textContent='🔔';
    $('combatRecall').dataset.mode=combat.recallMode;
    $('combatRecall').title=combat.recallMode==='green'?'Green alarm · click to retreat into the Mastio':combat.recallMode==='hall'?'Red alarm · women and children in the Common Halls':'Raise green alarm';
    $('combatMute').disabled=combat.recallMode==='off';
    $('combatBrushSize').value=combat.brushRadius;
    $('combatBrushReadout').textContent=combat.brushRadius+'U';
    const patrolUnits=combat.units.filter(u=>u.kind==='patrol'),patrols=patrolUnits.length;
    const rounds=patrolUnits.filter(u=>u.patrolMode==='town').length;
    $('combatPatrolCount').textContent='Pattuglie · '+(patrols-rounds)+' esterne · '+rounds+' ronde ('+(patrols*2)+' soldati)';
    $('combatPatrolRemove').disabled=patrols===0;
    const reserve=window.ConquerSoldiers?.summary?.();
    if(reserve&&$('combatReserve')){
      $('combatReserve').textContent='Caserma · soldati '+reserve.enlisted+' / '+reserve.posts+' posti · liberi '+reserve.free+
        ' · vedette '+reserve.lookouts+(reserve.outpostsWanted?' · avamposti '+reserve.outposts+'/'+reserve.outpostsWanted:'')+
        (reserve.paid?'':' · NON PAGATI');
      $('combatRecruit').disabled=reserve.enlisted>=reserve.posts;
      $('combatDismiss').disabled=reserve.enlisted===0;
    }
    // Keep Add clickable before founding: the action explains the prerequisite.
    document.querySelectorAll('[data-combat-brush]').forEach(b=>b.classList.toggle('active',State.tool.kind==='combat-brush'&&State.tool.combatBrush===b.dataset.combatBrush));
    document.querySelectorAll('[data-combat-storm]').forEach(b=>b.classList.toggle('active',State.tool.kind==='combat-storm'&&State.tool.stormKind===b.dataset.combatStorm));
    $('combatOrders').classList.toggle('active',State.tool.kind==='combat-orders');
    $('combatDeselect').disabled=selectedIds.size===0;
  }
  if($('devCombatFog'))$('devCombatFog').onclick=()=>{if(!combat)return;combat.fog=!combat.fog;devFogOff=!combat.fog;visibilityDirty=true;changed();draw()};
  $('combatZones').onclick=()=>{combat.zones=!combat.zones;changed();draw()};
  $('combatRecall').onclick=()=>setAlarmMode(alarmMode()==='green'?'hall':'green');
  $('combatMute').onclick=()=>setAlarmMode('off');
  document.querySelectorAll('[data-combat-brush]').forEach(b=>b.onclick=()=>{
    setTool({kind:'combat-brush',combatBrush:b.dataset.combatBrush,label:'Brush: '+b.textContent});
    syncButtons();
  });
  $('combatBrushSize').oninput=e=>{combat.brushRadius=Number(e.target.value);changed();draw()};
  $('combatOrders').onclick=()=>{setTool({kind:'combat-orders',label:'Click or box-select friendly units, Shift to add'});syncButtons()};
  $('combatMoor').onclick=()=>{const msg=window.ConquerFleet?.moorSelected?.();if(msg)status(msg);draw()};
  $('combatDeselect').onclick=()=>{clearCombatSelection();setTool({kind:'select',label:'Select'});draw()};
  $('combatPatrolAdd').onclick=()=>addPatrol('white');
  $('combatRoundAdd').onclick=()=>addPatrol('town');
  $('combatPatrolRemove').onclick=()=>removePatrol();
  $('combatRecruit').onclick=()=>{window.ConquerSoldiers?.recruit();syncButtons()};
  $('combatDismiss').onclick=()=>{window.ConquerSoldiers?.dismiss();syncButtons()};
  $('combatIntruder').onclick=()=>{setTool({kind:'combat-intruder',label:'Click terrain to position a test enemy'});syncButtons()};
  $('combatBuckets').onclick=()=>{const F=window.ConquerFire;if(!F)return;F.brigade.set(!F.brigade.on());syncButtons();status('Bucket brigade '+(F.brigade.on()?'on: women fight the fires':'off'))};
  $('combatTorch').onclick=()=>{setTool({kind:'combat-intruder',torch:true,label:'Click terrain to place a torch-bearer'});syncButtons()};
  document.querySelectorAll('[data-combat-fire]').forEach(b=>b.onclick=()=>{
    setTool({kind:'combat-fire',fireKind:b.dataset.combatFire,label:'Click a structure to shoot at it'});syncButtons();
  });
  $('combatClearEnemies').onclick=()=>{combat.enemy=[];combat.storms=[];window.ConquerTrebuchets?.clear();window.ConquerFieldArtillery?.clear();window.ConquerCombatRules?.reset();alertState='clear';changed();draw()};
  document.querySelectorAll('[data-combat-storm]').forEach(b=>b.onclick=()=>{
    setTool({kind:'combat-storm',stormKind:b.dataset.combatStorm,label:'Click the top of a wall to storm it'});syncButtons();
  });
  // Read-only tactical contacts for ultra-low-detail views. Enemy positions
  // obey exactly the same spotting rule as the tactical overlay, even when
  // the developer disables the visual fog layer.
  function mapContacts(){
    if(!combat)return[];
    const contacts=[];
    for(const u of combat.units){
      if(u.defeated||u.stats?.hp<=0)continue;
      contacts.push({id:u.id,x:u.x,y:u.y,side:'friendly',kind:u.kind,selected:selectedIds.has(u.id)});
    }
    if(combat.enemy.length){
      const sources=observers();
      for(const e of combat.enemy){
        if(e.neutral||e.defeated||e.stats?.hp<=0||!spotted(e,sources))continue;
        contacts.push({id:e.id,x:e.x,y:e.y,side:'enemy',kind:e.kind||'hostile',selected:false});
      }
    }
    return contacts;
  }
  const priorDraw=draw;
  draw=function(){priorDraw();renderOverlay()};
  const initial=State.combat;restore(initial);
  window.ConquerCombat={drawWorldFigures:()=>{window.ConquerWolves?.ensure();renderer.drawWorldFigures()},sheltered,tick,serialize,restore,perf,_alertForTest:()=>updateAlert(observers()),
    // GPU pilot (qa/perf/gpu-fog-probe.cjs, src/gpu-visibility.js): the inputs of the fog raster (tile
    // heights and forests, deep-forest cells, observers) and the CPU raster itself, freshly computed.
    _fogInputsForTest:()=>{
      if(!combat||!activeWell())return null;
      refreshFog(true);
      const sources=observers(),heights=new Float32Array(N*N),forests=new Float32Array(N*N),deep=new Uint8Array(N*N);
      for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=idx(x,y),f=tileForest(x,y);heights[i]=tileHeight(x,y);forests[i]=f;
        deep[i]=f>=0&&inForestDeep({x:(x+.5)*STEP,y:(y+.5)*STEP},f)?1:0}
      return{N,STEP,heights,forests,deep,sightU:FOREST_SIGHT_U,sight:combatForestSight(),
        observers:sources.map(s=>({x:s.x,y:s.y,h:s.h,r:s.r,forest:forestAt(s)})),cpuVisible:visible.slice(),cpuMs:window.__conquerPerf?.combatFogMs};
    },get unitStore(){return unitStore},_spottedForTest:spotted,spotted,hostileObservers,mapContacts,civilPosition,areaState,sourceSees,observers,spawnOccupants,civilSpawnPosition,
    dynamicMeshes,wading,addStorm,addRamStorm,addMantletStorm,addKeepStorm,hitStorm,storms:()=>combat?.storms||[],issueWallOrder,planLegs,areaOf,
    // DEV/QA: the shared civilian checkpoint legs (keys of the failed ones).
    checkpointStats:()=>({legs:checkpointLegs.size,failed:[...checkpointLegs].filter(([,v])=>!v).map(([k])=>k)}),inKeep:()=>combat?.inKeep||[],
    units:()=>combat?.units||[],enemy:()=>combat?.enemy||[],
    // /assedio (settlement-attack.js): the player's army and its orders.
    army:armyUnits,selectedArmy,selectUnits:(list,additive=false)=>{selectCombatUnits(list,additive);draw()},
    clearSelection:()=>{clearCombatSelection();draw()},setArmyStance,armyOrder,armyGroupMove,
    attackState:()=>combat?(combat.attack||null):null,setAttackState:v=>{if(combat){combat.attack=v;changed()}},
    recruitKnight,assignCirclePatrol,addPatrol,removePatrol,withdrawPatrols,townRoundPoints,knightRecruitment:()=>{
      const cap=window.ConquerSiege?.capacity?.()||{},current=(combat?.units||[]).filter(u=>u.kind==='knight'&&!u.defeated).length;
      return {current,limit:Math.min(cap.knights||0,cap.horses||0),rooms:cap.knights||0,horses:cap.horses||0};
    },
    // Wolves are regular persistent combat entities, but their spawning
    // lifecycle belongs to the dedicated fauna simulation.
    registerWolves:(token,wolves)=>{
      if(!combat||combat.wolvesSpawnedFor===token)return false;
      combat.enemy=combat.enemy.filter(e=>e.kind!=='wolf'&&e.faction!=='wildlife').concat(wolves);
      combat.wolvesSpawnedFor=token;changed();return true;
    },
    wolfSpawnedFor:()=>combat?.wolvesSpawnedFor||null,
    // Outlaw bands: persisted with the combat snapshot (combat.outlaws).
    outlawState:()=>combat?(combat.outlaws||(combat.outlaws={version:1,bands:[],nextBandId:1,lastDay:null,lastEnded:{}})):null,
    // Threat generator (settlement-threats.js): difficulty, daily rolls, event log.
    threatState:()=>combat?(combat.threats||(combat.threats={version:1,difficulty:'normal',lastDay:null,foundedDay:null,last:{},log:[]})):null,
    addEnemies:list=>{if(!combat||!list?.length)return false;combat.enemy.push(...list);changed();return true},
    removeEnemies:pred=>{if(!combat)return 0;const before=combat.enemy.length;combat.enemy=combat.enemy.filter(e=>!pred(e));const n=before-combat.enemy.length;if(n)changed();return n},
    // A ground walk for AI that never uses walls (outlaws): same router as the assault AI.
    groundLegs:(u,goal)=>[groundLeg({x:u.x,y:u.y},goal,u)],
    recallCampUnit,clearCampSelection:clearCombatSelection,changedCamp:changed,
    alarmMode,setAlarmMode,recruitedResident,musterRecruits,leviedResident,combatRole,COMBAT_ROLE_BY_LEVEL,refreshLevy,heardAlarm,alarmRing:()=>alarmRing,
    // Read-only summary for UI shells (UI v2 Difendi): no side effects.
    uiState:()=>{
      const allies=combat?.units.filter(u=>!u.defeated)||[],hostiles=combat?.enemy.filter(e=>!e.defeated&&!e.neutral)||[];
      const focused=allies.find(u=>selectedIds.has(u.id));
      return{active:!!combat,fog:!!combat?.fog,zones:!!combat?.zones,alarm:alarmMode(),alert:alertState,
        brushRadius:combat?.brushRadius||5,patrols:allies.filter(u=>u.kind==='patrol').length,
        units:allies.length,hostiles:hostiles.length,selected:selectedIds.size,
        focused:focused?{kind:focused.kind,hp:focused.stats?Math.max(0,Math.round(focused.stats.hp)):null,maxHp:focused.stats?.maxHp??null}:null,
        buckets:window.ConquerFire?window.ConquerFire.brigade.on()!==false:null};
    },
    selectedUnitIds:()=>[...selectedIds],commandAuthorityAt:(unitId,p)=>{
      const unit=combat?.units.find(u=>u.id===unitId);return !!unit&&commanderCoversOrder(unit,p);
    },
    yellowGeometry:()=>circles().filter(c=>c.mode==='yellow').concat(combat.strokes.filter(c=>['yellow','eraseYellow'].includes(c.mode))),
    invalidateRoutes:()=>{civilianRouteCache.clear();circleCacheBucket=-1;visibilityDirty=true;
      whiteBoundarySignature='';patrolNavRevision++;patrolRouteCache.clear();circlePatrolWaypointsCache.clear();
      for(const u of combat?.units||[]){u.path=null;if(u.kind==='patrol'){u.target=null;u.nextPatrolAt=0}}},
    invalidateArchers:()=>{nextArcherRosterAt=0;archerRosterSize=-1},
    // MATCH-REPLAY hooks (src/match-replay.js). Never used by the game itself.
    replay:{get combat(){return combat},
      setView(v){replayView=v||null;visibilityDirty=true;lastObserverSig='';refreshFog(true);draw()},
      setCivil(override,tap){civilOverride=override||null;civilTap=tap||null}},
    visibilityAt:p=>spotted(p,observers()),refresh:()=>{visibilityDirty=true;refreshFog(true);draw()}};
  draw();
})();

// Nobility recruitment uses the authoritative combat roster and castle room limits.
document.getElementById('recruitKnight')?.addEventListener('click',()=>window.ConquerCombat?.recruitKnight());
