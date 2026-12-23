'use strict';
// CONQUER combat animation: procedural, livery-preserving soldier poses.
// Combat rules report events (strike / hurt / fall); the tactical overlay asks
// for a pose per figure and draws it. Timing is real time so swings stay legible
// at every calendar speed. No state is persisted: a WeakMap dies with entities.
(function(){
  const STRIKE=.45,HURT=.2,FALL=.38,FADE_FROM=.9,GONE=1.8,STAGGER=.065,BLOOD=.9,SPRAY=.3;
  const LAST=GONE+STAGGER*5;
  const state=new WeakMap();
  let clockOverride=null,lastEventEnd=-1e9;
  const now=()=>clockOverride??performance.now()/1000;
  function entry(u){
    let s=state.get(u);
    if(!s){s={strikeAt:-1e9,hurtAt:-1e9,diedAt:null,foe:null};state.set(u,s)}
    return s;
  }
  const mark=end=>{if(end>lastEventEnd)lastEventEnd=end};
  function strike(u,foe,delay=0){
    const s=entry(u),t=now();
    if(foe)s.foe=foe;
    // At Ã—16 exchanges arrive faster than a swing: never restart mid-swing.
    if(t-s.strikeAt<STRIKE)return;
    s.strikeAt=t+Math.max(0,delay);mark(s.strikeAt+STRIKE+STAGGER*5);
  }
  function hurt(u,delay=0){const s=entry(u),t=now()+delay;s.hurtAt=t;mark(t+HURT)}
  function fall(u,delay=0,foe=null){
    const s=entry(u);
    if(s.diedAt!==null)return;
    s.diedAt=now()+delay;if(foe)s.foe=foe;mark(s.diedAt+LAST);
    // killed while knocked down (trampled): he is already on the ground
    s.downAtDeath=u.knockT>0;
  }
  // Knocked down by a horse (cavalry breakthrough, decision 21/12/2026): the body falls away from
  // the rider, lies, then gets up. The pose follows the unit's own knockT / knockDur (combat time,
  // set by the formation engine), not this clock, so it keeps pace with the battle at any speed.
  const KNOCK_FALL=.35,KNOCK_RISE=.6;
  function knock(u,rider=null){const s=entry(u);if(rider)s.foe=rider;mark(now()+8)}
  const easeOut=f=>1-Math.pow(1-Math.min(1,Math.max(0,f)),3);
  // Pulled from the saddle (decision 22/12/2026): the rider tips back off the horse (the mounted fall
  // art, ConquerMounted2D fallen(), for UNHORSE_FALL seconds of real time), then the horse bolts away
  // riderless for HORSE_RUN seconds and fades; the knight lies on foot until he gets up (knockT).
  // A horse killed under its rider (o.killed, cause 'arrow' / 'pike'): it collapses in KILL_FALL while
  // the rider is thrown ahead, then lies dead KILL_LIE seconds (the last KILL_FADE fading), with its
  // blood on the ground (gore).
  const UNHORSE_FALL=.5,HORSE_RUN=4,HORSE_SPEED=3,KILL_FALL=.9,KILL_LIE=8,KILL_FADE=1.5;
  const horses=[];
  function unhorse(u,rider=null,o={}){
    const s=entry(u),t=now();if(rider)s.foe=rider;s.unhorsedAt=t;s.thrownForward=!!o.killed;
    const h=Number.isFinite(o.heading)?o.heading:0;
    // it bolts away from the man who unhorsed him, else straight on
    let dx=Math.cos(h),dy=Math.sin(h);
    if(rider){const ex=u.x-rider.x,ey=u.y-rider.y,ed=Math.hypot(ex,ey);if(ed>.05){dx=ex/ed;dy=ey/ed}}
    if(horses.length>40)horses.shift();
    const at=o.from||{x:u.x,y:u.y};
    horses.push({unit:u,x:at.x,y:at.y,dx,dy,heading:h,t0:t,side:o.side||null,killed:!!o.killed,cause:o.cause||null});
    mark(t+(o.killed?KILL_FALL+KILL_LIE:UNHORSE_FALL+HORSE_RUN));
    if(o.killed){
      // blood where it was struck, along its slide and a pool under the carcass
      const G=window.ConquerGore,hx=Math.cos(h),hy=Math.sin(h),wall=performance.now()/1000;
      if(G?.addStain){
        G.addStain({x:at.x+hx*.4,y:at.y+hy*.4},{kind:'splat',size:1.7,dx:hx,dy:hy});
        for(let k=1;k<=3;k++)G.addStain({x:at.x+hx*(.3+k*.25),y:at.y+hy*(.3+k*.25)},{kind:'splat',size:1.1,dx:hx,dy:hy,showAt:wall+k*.15});
        G.addStain({x:at.x+hx*.6,y:at.y+hy*.6},{kind:'splat',size:3,showAt:wall+KILL_FALL});
        G.addStain({x:at.x+hx*.1,y:at.y+hy*.1},{kind:'splat',size:2.4,showAt:wall+KILL_FALL+.6});
      }
    }
  }
  // Riderless horses still on the field: {unit, x, y (where the horse is now), dx, dy, fall (0..1 of
  // the rider's fall, then 1), age (seconds), alpha}.
  function riderless(){
    const t=now(),out=[];
    for(let i=horses.length-1;i>=0;i--){
      const h=horses[i],age=t-h.t0;
      if(h.killed){
        if(age>KILL_FALL+KILL_LIE){horses.splice(i,1);continue}
        out.push({unit:h.unit,x:h.x,y:h.y,dx:h.dx,dy:h.dy,heading:h.heading,killed:true,cause:h.cause,kill:Math.min(1,age/KILL_FALL),
          falling:age<KILL_FALL,age,alpha:Math.min(1,(KILL_FALL+KILL_LIE-age)/KILL_FADE)});
        continue;
      }
      if(age>UNHORSE_FALL+HORSE_RUN){horses.splice(i,1);continue}
      const run=Math.max(0,age-UNHORSE_FALL),k=run*HORSE_SPEED*Math.min(1,run/.6);
      out.push({unit:h.unit,x:h.x+h.dx*k,y:h.y+h.dy*k,dx:h.dx,dy:h.dy,heading:h.heading,fall:Math.min(1,age/UNHORSE_FALL),falling:age<UNHORSE_FALL,
        age,alpha:age>UNHORSE_FALL+HORSE_RUN-1?Math.max(0,UNHORSE_FALL+HORSE_RUN-age):1});
    }
    return out;
  }
  // the knight himself is drawn by the falling horse until he lands
  const unhorsing=u=>{const s=state.get(u);return!!s&&s.unhorsedAt!=null&&now()-s.unhorsedAt<(s.thrownForward?KILL_FALL:UNHORSE_FALL)};
  function knockFall(u){
    const left=u.knockT,dur=u.knockDur;if(!(left>0&&dur>0))return 0;
    const since=dur-left;
    // thrown from the saddle: he lands already flat (the fall itself was the horse's art)
    if(state.get(u)?.unhorsedAt!=null&&since<KNOCK_FALL)return 1;
    return since<KNOCK_FALL?easeOut(since/KNOCK_FALL):left<KNOCK_RISE?easeOut(left/KNOCK_RISE):1;
  }
  function dying(u){const s=state.get(u);return !!s&&s.diedAt!==null&&now()<s.diedAt+LAST}
  const active=()=>now()<lastEventEnd;
  const foeOf=u=>state.get(u)?.foe||null;
  // -.5 = weapon drawn back, 1 = full thrust, 0 = guard.
  function attackCurve(t){
    if(!(t>=0&&t<1))return 0;
    if(t<.3)return -.5*Math.sin(t/.3*Math.PI/2);
    if(t<.55)return -.5+1.5*Math.sin((t-.3)/.25*Math.PI/2);
    return Math.cos((t-.55)/.45*Math.PI/2);
  }
  function pose(u,index=0,from=null,to=null){
    const t=now(),s=state.get(u);
    let dirX=1,dirY=0;
    if(from&&to){
      const dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy);
      if(d>.5){dirX=dx/d;dirY=dy/d}
    }
    const out={dirX,dirY,attack:0,flash:0,ready:u.engaged?1:0,bob:0,fall:0,alpha:1,blood:0,spray:0};
    if(u.engaged)out.bob=Math.sin(t*7+index*1.7);
    if(!s){if(u.knockT>0){out.fall=knockFall(u);out.ready=out.bob=0}return out}
    out.attack=attackCurve((t-s.strikeAt-index*STAGGER)/STRIKE);
    const h=(t-s.hurtAt)/HURT;
    if(h>=0&&h<1)out.flash=1-h;
    // knocked down (alive): on the ground, no guard, no blow, no blood
    if(u.knockT>0&&s.diedAt===null){out.fall=knockFall(u);out.attack=out.ready=out.bob=0}
    if(s.diedAt!==null){
      const d=t-s.diedAt-index*STAGGER*.6;
      if(d>0){
        const f=s.downAtDeath?1:Math.min(1,d/FALL);
        out.fall=1-Math.pow(1-f,3);
        out.alpha=d<FADE_FROM?1:Math.max(0,1-(d-FADE_FROM)/(GONE-FADE_FROM));
        out.attack=out.ready=out.bob=0;
        // A small pool spreads under the body; a few drops fly on the blow.
        out.blood=Math.min(1,d/BLOOD);
        out.spray=d<SPRAY?d/SPRAY:0;
      }
    }
    return out;
  }
  const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
  // Shared complete animation tiles are independent of zoom and entity ID.
  // World3D paints them at its fixed atlas resolution and scales the card.
  const completePoses=new Map(),COMPLETE_POSES_MAX=4096;
  // Per-individual looks (levies, men-at-arms: PR #326) are part of the tile key; the signature
  // is computed once per appearance object.
  const appearanceSig=new WeakMap();
  // Only the roles drawn from the look sign it in full (levies: one of three tunics; men-at-arms:
  // kit); archers and spearmen are drawn by type and livery, so their key keeps just the standard.
  // A man-at-arms is drawn from his kit and the standard alone (drawManAtArmsUnmasked uses the id
  // only for the realm livery, the same for all): men with the same kit share their tiles instead of
  // one set per man (CAMPAL: 5% fewer poses, picture unchanged). No kit known: the whole look.
  const LOOK_ROLES=new Set(['levySpear','levyArcher','manAtArms']);
  const lookKey=a=>{
    if(!a||typeof a!=='object')return '';
    let k=appearanceSig.get(a);
    if(k===undefined){
      const kit=a.troopRole==='manAtArms'?(a.kit||window.ConquerCombatAppearance?.kitOf?.(a)):null;
      k=kit?JSON.stringify(['manAtArms',kit,!!a.standardBearer]):LOOK_ROLES.has(a.troopRole)?JSON.stringify(a):'sb'+(a.standardBearer?1:0);
      appearanceSig.set(a,k);
    }
    return k;
  };
  const TILE_TYPES=new Set(['spearman','pikeman','herald','archer','axeman','levySpear','levyArcher','manAtArms','crossbowman','javelinman']);
  // dying (World3D cards only, queueFigure): a fallen soldier is a card too once he is down
  // (fall >= FALLEN) and the blow's blood spray is over (SPRAY, 0.3 s; by then the fall is 99% done):
  // before that the fall itself is the resting card rolled about the feet (fallTile below), with a
  // smooth angle. His tile is the body on the ground (fall 1) with no blood (the gore pool decal
  // already lies under him from the blow) and full opacity: the fade-out is the card's own (World3D
  // fade). The 2D paths keep painting him live. CAMPAL melee: ~10 fallen cards per frame instead of
  // live paints (wheel zoom 20.6 -> 26.8 FPS, STATUS 2026-12-09).
  const FALLEN=.95;
  // Roles whose standing pose is only a shift of the whole figure (drawFigure: translate by the reach,
  // then the man-at-arms / levy archer drawn whole): direction, guard and blow phase leave their tile
  // out and become the card's offset (ox, oy in tile widths: the reach in militaryScale units over the
  // 64 units a span-2 tile spans, at any tile size). Same picture, a tenth of the tiles or less.
  // The archer too (no separate gear: drawSoldierFigureUnmasked draws him whole). Tried (09/12): the
  // foot soldiers with separate gear as three layered cards (gear behind, body, gear in front): same
  // picture (0 differing pixels in 40 Lab cases) but no fewer new tiles in the CAMPAL melee (each look
  // was already shared by ~12 levies, and a figure then needs 2-3 tiles), up to twice the cards. Withdrawn.
  const SHIFT_ONLY=new Set(['manAtArms','levyArcher','archer','crossbowman']);   // not the javelin man: his throw is a pose
  let fallenCards=true;   // benchmark switch (_setFallenCardsForTest): false paints the dying live, as before
  // The fall itself (until the fallen tile above takes over) is a card too: the soldier's resting tile
  // (attack and guard 0: pose() zeroes them at death, so the live fall paints exactly this body) rolled
  // about the feet by the fall angle (World3D card.roll), shifted by the hit recoil as drawFigure
  // translates it; the blood stays 2D under it (drawFallBlood). Painted live, each falling soldier was
  // ~1-3 ms of GPU-process time per frame (the body's paths and clips), 2-10 ms per frame in the
  // CAMPAL melee (STATUS 2026-12-14). Same tile resolution as the standing cards, a smooth angle.
  let fallCards=true;     // benchmark switch (_setFallCardsForTest): false paints the fall live, as before
  const FALL_TURN=1.45;   // radians the body turns at fall 1 (drawFigure)
  // Benchmark switches (qa/perf/troop-ab.cjs): false runs the code as it was before MAIN-THREAD-LOAD.
  // tileMemo: drawWorldFigures calls queueFigure twice per figure and frame ("can it be a card?", then
  // the card) with the same fresh pose object: the second call reuses the tile and key of the first
  // instead of building them again; a livery's JSON is computed once per livery object (factions
  // replace their livery, never edit it in place: configureFactions).
  const perf={tileMemo:true};
  const tileMemo=new WeakMap(),liveryJSON=new WeakMap();
  const liveryKey=l=>{
    if(!perf.tileMemo||!l||typeof l!=='object')return JSON.stringify(l);
    let k=liveryJSON.get(l);if(k===undefined){k=JSON.stringify(l);liveryJSON.set(l,k)}
    return k;
  };
  function figureTile(type,livery,pose,view,dying){
    if(perf.tileMemo){const m=tileMemo.get(pose);if(m&&m.type===type&&m.livery===livery&&m.view===view)return m.tile}
    const tile=poseTile(type,livery,pose,view,true)||(dying?fallTile(type,livery,pose,view):null);
    if(perf.tileMemo)tileMemo.set(pose,{type,livery,view,tile});
    return tile;
  }
  // drawFigure's thrust offset (militaryScale units, along the facing): blow, guard, hit recoil.
  const poseReach=pose=>Math.max(0,pose.attack)*3.4-Math.max(0,-pose.attack)*1.2+pose.ready*.8-pose.flash*1.6;
  function fallTile(type,livery,pose,view){
    if(!fallCards||!(pose.fall>0)||!(pose.alpha>0))return null;
    const rest=poseTile(type,livery,{...pose,fall:0,alpha:1,blood:0,spray:0,attack:0,ready:0,bob:0},view);if(!rest)return null;
    const reach=poseReach(pose);
    return{...rest,ox:(rest.ox||0)+pose.dirX*reach/64,oy:(rest.oy||0)+pose.dirY*reach*.6/64,roll:(pose.dirX>0?-1:1)*pose.fall*FALL_TURN};
  }
  function poseTile(type,livery,pose,view,dying=false){
    if(!pose)return null;
    const down=pose.fall>0||pose.alpha<1||pose.blood>0;
    if(down&&(!dying||!fallenCards||!(pose.fall>=FALLEN)||pose.spray>0||!(pose.alpha>0)))return null;
    if(!TILE_TYPES.has(type))return null;
    // -4 and +4 are the same heading (west): one key for both.
    let direction=Math.round(Math.atan2(pose.dirY,pose.dirX)/(Math.PI/4));if(direction===-4)direction=4;
    const attack=Math.round(pose.attack*4)/4,ready=pose.ready?1:0;
    const angle=direction*Math.PI/4;
    const tilePose={...pose,dirX:Math.cos(angle),dirY:Math.sin(angle),attack,ready,flash:0,bob:0};
    let fallKey='',ox=0,oy=0,keyDir=direction,keyAttack=attack,keyReady=ready;
    if(!down&&SHIFT_ONLY.has(type)){
      const reach=Math.max(0,attack)*3.4-Math.max(0,-attack)*1.2+ready*.8;
      ox=tilePose.dirX*reach/64;oy=tilePose.dirY*reach*.6/64;
      Object.assign(tilePose,{dirX:1,dirY:0,attack:0,ready:0});keyDir=0;keyAttack=0;keyReady=0;
    }
    if(down){
      // The body turns away from the foe by the sign of dirX: the tile keeps the live sign.
      const side=pose.dirX>0?1:-1;
      tilePose.dirX=side*Math.max(1e-6,Math.abs(tilePose.dirX));
      Object.assign(tilePose,{fall:1,alpha:1,blood:0,spray:0});fallKey='|fallen'+(side>0?'+':'-');
    }
    const key=['combat',type,view,keyDir,keyAttack,keyReady,liveryKey(livery),
      window.__conquerHeraldryCanvas?.signature?.(),soldierHelmetStyle(),
      typeof soldierShieldStyle==='function'?soldierShieldStyle():'',lookKey(pose.appearance)].join('|')+fallKey;
    const paint=()=>drawFigure({x:0,y:0},0,type,'COMBAT_TILE',0,livery,tilePose,view,true);
    // job: the same paint as plain data (no closure), for a tile worker (src/figure-tile-worker.js).
    return{key,paint,ox,oy,job:{type,livery,pose:tilePose,view}};
  }
  // budget (optional, {left}): how many missing tiles this frame may still paint into the World3D
  // atlas; past it the tile is prewarmed in idle time and the figure keeps, for those frames, the
  // last card it showed (stand-in: one pose late, never a 2D repaint); with no card yet the caller
  // paints it in 2D. prepareOnly answers "can it be a card this frame?" (ready or stand-in).
  // At the 'dot' tier the figure is a dot, never a card (ConquerLOD); zoomed in past the tiles'
  // resolution (tileSharp) it is painted live, never an enlarged card.
  const shownTile=new Map();   // figure id -> {key, tier} of the last card it showed
  // The 2D pose atlas tiles are 64 px painted at view scale 2: on screen a tile pixel spans
  // scale*dpr/2 device pixels. The World3D cards are 128 px painted at view scale 4 (cardScale,
  // ConquerWorld3D.cardViewScale; 64 px at 2 on a GPU without 8192 px textures). A tile is a level
  // of detail, never a cap on it: it is used only while it is at least as sharp as the screen (no
  // enlargement); closer, the figure is painted live at full detail. Before, zoomed in the cards
  // were enlarged into blurred blobs (user report: "once the low LOD is loaded it never goes back to high").
  const TILE_VIEW_SCALE=2;
  const cardScale=()=>window.ConquerWorld3D?.cardViewScale?.()||TILE_VIEW_SCALE;
  // The sharpest card tier this GPU has: 8 with the 256 px atlas, else cardScale().
  const cardTop=()=>Math.max(cardScale(),window.ConquerWorld3D?.cardViewScale?.(2)||0);
  // magnify: how much a tile may be enlarged. 1 (never) normally; while the camera is moving,
  // ConquerLOD.soldierMotionMaxMagnify (progressive refinement: the cards stand in, at most 4x, during
  // the zoom/rotation and the figures turn sharp ~0.15 s after it stops; 2x authorized 2026-12-03,
  // 4x 2026-12-09).
  // base: the view scale the tile was painted at (TILE_VIEW_SCALE for the 2D atlas, cardScale()).
  function tileSharp(magnify=1,base=TILE_VIEW_SCALE){
    const scale=typeof State!=='undefined'?Number(State.view?.scale):NaN;
    if(!Number.isFinite(scale))return true;
    const dpr=Math.max(1,Math.min(window.devicePixelRatio||1,3));
    return scale*dpr<=base*magnify+1e-6;
  }
  const motionMagnify=()=>window.ConquerLOD?.cameraMoving?.()?(window.ConquerLOD.soldierMotionMaxMagnify||window.ConquerLOD.motionMaxMagnify||1):1;
  // Zoomed just past the cards the next zoom tier is prefetched (the pages are kept from
  // prefetchFrom(), one tier step before the cards stop being sharp).
  const prefetchFrom=()=>cardTop()/Math.pow(2,1/4);
  // Card tiers (World3D): 1 = the 128 px atlas, sharp up to cardScale() (4); 2 = the 256 px one,
  // sharp up to cardViewScale(2) (8; 0 on a GPU that cannot hold it). With the camera still a figure
  // takes the tier that is sharp at this zoom; past the last one, the 2D zoom pages. While the camera
  // moves, tier 2 is used where its tile is ready and tier 1 may stand in, enlarged up to the motion
  // magnify (4x). Returned in order of preference; [] = no card.
  function cardTiers(magnify,world){
    const scale=typeof State!=='undefined'?Number(State.view?.scale):NaN;
    if(!Number.isFinite(scale))return[1];
    const d=scale*Math.max(1,Math.min(window.devicePixelRatio||1,3)),s1=cardScale(),s2=world.cardViewScale?.(2)||0,e=1e-6;
    if(d<=s1+e)return[1];
    const tiers=[];
    if(s2&&d<=s2*magnify+e)tiers.push(2);
    if(d<=s1*magnify+e)tiers.push(1);
    return tiers;
  }
  // At most this many 256 px tiles per frame, even when a new scene (or a stop after a close zoom,
  // when most figures need one) lifts the frame budget; past it the figure keeps a sharp card or
  // goes 2D. A tile costs ~1.2 ms (strip readback, GPU mips) and serves every figure in that pose;
  // painted live, those figures cost far more. Stop after a rotation at scale 4, cold atlas, worst
  // frame: 963 ms with 6, 562 with 24, 244 with 64 (09/12).
  let TIER2_PAINTS_PER_FRAME=64;   // benchmark switch: _setTier2PaintsForTest
  // Figures drawn with an older pose (stand-in) while the new one waits, summed over frames
  // (__conquerPerf.figureStandIns; qa/perf/troop-ab.cjs prints it per frame).
  const countStandIn=()=>{const p=window.__conquerPerf;if(p)p.figureStandIns=(p.figureStandIns||0)+1};
  function queueFigure(p,z,type,id,phase,livery,pose,view='S',prepareOnly=false,budget=null){
    const world=window.ConquerWorld3D;
    const magnify=motionMagnify();
    if(zoomCache.pages.length&&magnify===1&&!zoomPrefetchRange())releaseZoomCache();   // far from the zoom tiers: free the pages
    // Plan view (TOP-VIEW): World 3D draws the unit from above (a circle), never the pose: no tile
    // to paint or wait for, at every zoom.
    if(world?.figure&&typeof isPlanView==='function'&&isPlanView()){
      if(prepareOnly)return true;
      return !!world.figure(p,z,'top-pose|'+type,()=>{},id,false,{span:2,person:true,type,flash:pose.flash,livery:livery||(typeof soldierLivery==='function'?soldierLivery(id):null)});
    }
    if(!world?.figure||window.ConquerLOD?.militaryTier()==='dot')return false;
    const tiers=cardTiers(magnify,world);if(!tiers.length)return false;
    const dying=pose.fall>0;
    // Down: the fallen tile; still falling: the resting tile rolled (fallTile).
    const tile=figureTile(type,livery,pose,view,dying);if(!tile)return false;
    if(!prepareOnly&&!dying)notePose(tile);
    let key=tile.key,tier=world.figureReady?tiers.find(t=>world.figureReady(key,t)):tiers[0];
    if(tier===undefined){
      // A dying soldier never stands in on his last (standing) card: past the budget he is painted
      // live. A stand-in is the figure's last card in a tier still allowed at this zoom.
      const last=dying?undefined:shownTile.get(id),standIn=!!last&&tiers.includes(last.tier)&&world.figureReady(last.key,last.tier);
      if(prepareOnly)return standIn;
      // Moving, a missing tile is painted in tier 1 when allowed (4x cheaper; tier 2 waits for the stop).
      tier=magnify>1&&tiers.includes(1)?1:tiers[0];
      // budget.standInLeft (camera moving): a figure that can keep its last card waits for idle time
      // past it; one with no card at all still takes the frame budget (else it is painted live in 2D).
      // budget.planned: tiles already paid for this frame. Figures sharing a new pose share its one
      // paint (World3D paints a key once per frame); before, each of them spent the budget again.
      const hi2Left=budget?.hi2Left??TIER2_PAINTS_PER_FRAME,planned=budget?(budget.planned||(budget.planned=new Set())):null;
      if(planned?.has(key+'@'+tier)){/* painted for another figure this frame */}
      // WORKERS-W1: a figure that can keep its last card leaves the new pose to the tile worker
      // (ConquerWorld3D.paintLater) and keeps that card until the pose arrives, spending no budget. One
      // with no card at all is painted here as before (perfSwitch.tileWorkerAll: tests only).
      else if((standIn||world.perfSwitch?.tileWorkerAll)&&world.paintLater?.(key,tile.job,2,tier)){if(!standIn)return false;key=last.key;tier=last.tier;countStandIn()}
      else if(budget&&budget.left>0&&(!standIn||(budget.standInLeft??Infinity)>0)&&(tier!==2||hi2Left>0)){
        budget.left--;if(standIn&&budget.standInLeft!==undefined)budget.standInLeft--;if(tier===2)budget.hi2Left=hi2Left-1;
        planned.add(key+'@'+tier);
      }else{world.prewarmFigures([{...tile,span:2,hires:tiers[0]}]);if(!standIn)return false;key=last.key;tier=last.tier;countStandIn()}
    }
    if(prepareOnly)return true;
    const bobZ=Math.abs(pose.bob)*.25/(U*.9);
    const card={span:2,person:!dying,type,flash:pose.flash,hires:tier,ox:tile.ox||0,oy:tile.oy||0,livery:livery||(typeof soldierLivery==='function'?soldierLivery(id):null)};
    if(dying){card.fade=pose.alpha;card.collide=false;if(tile.roll)card.roll=tile.roll;else card.capsule=lyingCapsule(world,pose)}
    const queued=world.figure(p,z+bobZ,key,tile.paint,id,false,card);
    if(queued)shownTile.set(id,{key,tier});
    if(queued&&tile.roll)drawFallBlood(p,z,pose);
    return queued;
  }
  // The blood of a soldier falling as a rolled card: pool and spray exactly as drawFigure paints them
  // under the body, here in the 2D between the World3D passes (a few fills, no clips); the front pass
  // then draws his card over them.
  function drawFallBlood(p,z,pose){
    if(!(pose.blood>0)||!(pose.alpha>0)||window.ConquerGore?.enabled?.()===false)return;
    const ground=terrainElevation(p);
    withUrbanFigureOcclusion(p,z,()=>withProjectionGroundZ(ground,()=>{
      const base=w2s(p,z),scale=militaryScale(),reach=poseReach(pose)*scale;
      ctx.save();ctx.globalAlpha*=pose.alpha;
      ctx.translate(pose.dirX*reach,pose.dirY*reach*.6-Math.abs(pose.bob)*.5*scale);
      drawBlood(base,scale,8.0*scale,pose);
      ctx.restore();
    }));
  }
  // A fallen body lies along the screen's horizontal, head away from the foe (drawFigure turns it
  // ~83 degrees about the feet): a horizontal capsule from the feet to the head gives its card the
  // depth of a body on the ground, not of a man standing. Half-length .18: a standing figure's
  // ~.5 of height on screen, along a world axis that shows 1.22x longer.
  function lyingCapsule(world,pose){
    const a=world.screenAxis?.(pose.dirX>0?-1:1);if(!a)return null;
    const h=.18;return{axis:{x:a.x*h,y:a.y*h},off:{x:a.x*h,y:a.y*h},z:.07,r:.1};
  }
  // In a large melee most tiles are per-individual (levy looks), so the cache is built for churn:
  // - every tile is a 64x64 slot of ONE atlas canvas (hundreds of small canvases each became a
  //   separate texture for the GPU raster: CAMPAL-BATTLE profile);
  // - LRU: a hit moves the key to the back, an eviction hands its slot to the new tile;
  // - flash variants are tinted copies of the plain slot;
  // - at most TILE_BUILDS_PER_FRAME new figures are painted per frame; past that the figure is
  //   drawn live, so a burst of misses cannot evict the tiles the next frame needs.
  const SLOT=64,ATLAS_ROW=64,TILE_BUILDS_PER_FRAME=40;
  let atlas=null,atlasG=null,nextSlot=0,tileBuilds=0,tileBudgetReset=false;
  function slotFor(key){
    const slot=completePoses.get(key);if(slot===undefined)return undefined;
    completePoses.delete(key);completePoses.set(key,slot);return slot;
  }
  function claimSlot(key){
    if(!atlas){atlas=document.createElement('canvas');atlas.width=atlas.height=SLOT*ATLAS_ROW;atlasG=atlas.getContext('2d')}
    let slot;
    if(nextSlot<COMPLETE_POSES_MAX)slot=nextSlot++;
    else{const oldest=completePoses.keys().next().value;slot=completePoses.get(oldest);completePoses.delete(oldest)}
    completePoses.set(key,slot);
    const x=(slot%ATLAS_ROW)*SLOT,y=Math.floor(slot/ATLAS_ROW)*SLOT;
    atlasG.setTransform(1,0,0,1,0,0);atlasG.globalCompositeOperation='source-over';atlasG.globalAlpha=1;
    atlasG.clearRect(x,y,SLOT,SLOT);
    return{slot,x,y};
  }
  function plainPose(tile){
    const cached=slotFor(tile.key);if(cached!==undefined)return cached;
    if(tileBuilds>=TILE_BUILDS_PER_FRAME)return undefined;
    tileBuilds++;
    if(!tileBudgetReset&&typeof requestAnimationFrame==='function'){tileBudgetReset=true;requestAnimationFrame(()=>{tileBuilds=0;tileBudgetReset=false})}
    const {slot,x,y}=claimSlot(tile.key),previous=ctx,previousView=State.view,previousW2s=w2s;
    atlasG.save();
    try{
      atlasG.beginPath();atlasG.rect(x,y,SLOT,SLOT);atlasG.clip();atlasG.translate(x,y);
      ctx=atlasG;State.view={...previousView,scale:2};w2s=()=>({x:32,y:48});tile.paint();
    }finally{ctx=previous;State.view=previousView;w2s=previousW2s;atlasG.restore()}
    return slot;
  }
  function drawCachedPose(p,z,tile,pose){
    const flash=Math.round(Math.max(0,Math.min(1,pose.flash))*3)/3,key=tile.key+'|flash'+flash;
    let slot=flash?slotFor(key):undefined;
    if(slot===undefined){
      const plain=plainPose(tile);if(plain===undefined)return false;
      slot=plain;
      if(flash){
        const sx=(plain%ATLAS_ROW)*SLOT,sy=Math.floor(plain/ATLAS_ROW)*SLOT,dst=claimSlot(key);
        atlasG.drawImage(atlas,sx,sy,SLOT,SLOT,dst.x,dst.y,SLOT,SLOT);
        atlasG.globalCompositeOperation='source-atop';atlasG.fillStyle='rgba(255,246,228,'+(.8*flash)+')';
        atlasG.fillRect(dst.x,dst.y,SLOT,SLOT);atlasG.globalCompositeOperation='source-over';
        slot=dst.slot;
      }
    }
    const sx=(slot%ATLAS_ROW)*SLOT,sy=Math.floor(slot/ATLAS_ROW)*SLOT;
    const bobZ=Math.abs(pose.bob)*.25/(U*.9),base=w2s(p,z+bobZ),width=32*State.view.scale,dx=(tile.ox||0)*width,dy=(tile.oy||0)*width;
    return withUrbanFigureOcclusion(p,z,()=>ctx.drawImage(atlas,sx,sy,SLOT,SLOT,base.x-width/2+dx,base.y-width*.75+dy,width,width));
  }
  // Zoomed in past the pose tiles (tileSharp false) a figure is painted at the zoom's own resolution
  // and kept: full detail, painted once per pose instead of every frame. Zoom tiers step by 2^(1/4)
  // (a tile is at most ~19% larger than the screen needs, never smaller). Pages of ZOOM_PAGE²
  // (~16 MB each, at most ZOOM_PAGES_MAX) hold one tier each; tiers stay cached side by side, so
  // zooming back and forth reuses them, and the least recently used page is recycled. While a
  // pose is missing at the exact tier, the same pose at up to two tiers higher stands in (drawn
  // smaller, never enlarged). Back at a zoom where the cards are sharp, the pages are released.
  // At most ZOOM_BUILDS_PER_FRAME new poses per frame; past it, and for hit flashes, the figure is
  // painted live (same detail).
  const ZOOM_PAGE=2048,ZOOM_PAGES_MAX=4,ZOOM_BUILDS_PER_FRAME=16,ZOOM_STANDIN_TIERS=2;
  // The idle prefetch owns at most ZOOM_PREFETCH_PAGES pages (32 MB) of its own and may recycle a
  // page no draw has used for ZOOM_STALE_FRAMES frames (poses churn in a melee).
  // Tried (04/12): two tiers ahead in 4 prefetch pages of 6. A tier of ~800 poses takes 2-3 pages,
  // so the pages never sufficed and the idle prefetch rebuilt them without end at rest (CAMPAL,
  // camera still: 872 prefetch builds in 4 s at scale 1.6, 1617 at 2.4, against 37 and 39), with
  // the GPU already saturated by the 2D raster. One tier ahead, as before.
  const ZOOM_PREFETCH_PAGES=2,ZOOM_STALE_FRAMES=60;
  const zoomCache={pages:[],poses:new Map(),builds:0,reset:false,frame:0,
    stats:{drawBuilds:0,prefetchBuilds:0,prefetchHits:0,standIns:0}};
  // One tick per drawn frame: resets the build budget and ages the pages (LRU).
  function zoomTick(){
    const Z=zoomCache;
    if(!Z.reset&&typeof requestAnimationFrame==='function'){Z.reset=true;requestAnimationFrame(()=>{Z.builds=0;Z.frame++;Z.reset=false})}
  }
  function zoomTier(d){return TILE_VIEW_SCALE*Math.pow(2,Math.ceil(Math.log2(d/TILE_VIEW_SCALE)*4-1e-6)/4)}
  function releaseZoomCache(){
    for(const page of zoomCache.pages)page.canvas.width=page.canvas.height=0;
    zoomCache.pages=[];zoomCache.poses.clear();
  }
  function forgetPage(page){
    for(const [poseKey,tier] of page.keys){const tiers=zoomCache.poses.get(poseKey);if(tiers){tiers.delete(tier);if(!tiers.size)zoomCache.poses.delete(poseKey)}}
    page.keys=[];page.next=0;
  }
  // prefetch=true (idle time): a new page only while there are fewer than ZOOM_PREFETCH_PAGES, and
  // only a page no draw has used for ZOOM_STALE_FRAMES is recycled; the draw recycles the LRU page.
  function buildZoomEntry(tile,tier,prefetch=false){
    const Z=zoomCache,n=Math.ceil(32*tier),cols=Math.max(1,Math.floor(ZOOM_PAGE/n));
    if(n>ZOOM_PAGE||typeof document==='undefined')return null;
    let page=Z.pages.find(pg=>pg.tier===tier&&pg.next<cols*cols);
    if(!page){
      if(Z.pages.length<(prefetch?ZOOM_PREFETCH_PAGES:ZOOM_PAGES_MAX)){
        const canvas=document.createElement('canvas');canvas.width=canvas.height=ZOOM_PAGE;
        page={canvas,g:canvas.getContext('2d'),next:0,keys:[],used:Z.frame,tier};Z.pages.push(page);
      }else{
        const lru=Z.pages.reduce((a,b)=>a.used<=b.used?a:b);
        if(prefetch&&lru.used>Z.frame-ZOOM_STALE_FRAMES)return null;
        page=lru;forgetPage(page);page.tier=tier;
      }
    }
    const i=page.next++,x=(i%cols)*n,y=Math.floor(i/cols)*n,g=page.g;
    const previous=ctx,previousView=State.view,previousW2s=w2s;
    g.save();
    try{
      g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(x,y,n,n);
      g.beginPath();g.rect(x,y,n,n);g.clip();g.translate(x,y);
      ctx=g;State.view={...previousView,scale:tier};w2s=()=>({x:n/2,y:n*.75});tile.paint();
    }finally{ctx=previous;State.view=previousView;w2s=previousW2s;g.restore()}
    // A prefetched pose does not refresh its page: only draws keep a page alive.
    const entry={page,x,y,n,prefetched:prefetch};page.keys.push([tile.key,tier]);if(!prefetch)page.used=Z.frame;
    Z.stats[prefetch?'prefetchBuilds':'drawBuilds']++;
    let poseTiers=Z.poses.get(tile.key);if(!poseTiers){poseTiers=new Map();Z.poses.set(tile.key,poseTiers)}
    poseTiers.set(tier,entry);
    return entry;
  }
  // magnify>1 (camera moving): before painting, the closest tier already painted stands in, down
  // to tier/magnify (enlarged) or up to ZOOM_STANDIN_TIERS steps higher (reduced).
  function zoomEntry(tile,tier,magnify=1){
    const Z=zoomCache,tiers=Z.poses.get(tile.key);zoomTick();
    const hit=tiers?.get(tier);
    if(hit){hit.page.used=Z.frame;if(hit.prefetched){hit.prefetched=false;Z.stats.prefetchHits++}return hit}
    const top=tier*Math.pow(2,ZOOM_STANDIN_TIERS/4)+1e-6;
    if(magnify>1&&tiers){
      let best=null,gap=Infinity;
      for(const [t,e] of tiers){const g=Math.abs(Math.log(t/tier));if(t>=tier/magnify-1e-6&&t<=top&&g<gap){best=e;gap=g}}
      if(best){best.page.used=Z.frame;Z.stats.standIns++;return best}
    }
    if(Z.builds<ZOOM_BUILDS_PER_FRAME){
      Z.builds++;
      const built=buildZoomEntry(tile,tier);if(built)return built;
    }
    // Over the budget: the closest higher tier already painted, up to ZOOM_STANDIN_TIERS steps.
    let best=null,bestTier=Infinity;
    if(tiers)for(const [t,e] of tiers)if(t>tier&&t<bestTier&&t<=top){best=e;bestTier=t}
    if(best)best.page.used=Z.frame;
    return best;
  }
  // Prefetch (strict: nothing is enlarged). The poses drawn in a frame are noted; when the camera
  // is still, idle time paints them at the current zoom tier (if missing) and at the next tier in,
  // in its own pages (buildZoomEntry prefetch), so the next wheel step in finds them ready.
  let seenPoses=new Map(),zoomPrefetchHandle=0;
  function zoomDpr(){return Math.max(1,Math.min(window.devicePixelRatio||1,3))}
  function zoomPrefetchRange(){
    const scale=typeof State!=='undefined'?Number(State.view?.scale):NaN;
    return Number.isFinite(scale)&&scale*zoomDpr()>prefetchFrom()+1e-6&&window.ConquerLOD?.militaryTier?.()!=='dot';
  }
  // The prefetch starts at the next animation frame, once this frame's figures are all noted.
  let prefetchQueued=false;
  function notePose(tile){
    if(!zoomPrefetchRange())return;
    seenPoses.set(tile.key,tile);zoomTick();
    if(!prefetchQueued&&typeof requestAnimationFrame==='function'){prefetchQueued=true;requestAnimationFrame(()=>{prefetchQueued=false;prefetchZoom()})}
  }
  // No idle scheduler (headless tests): no prefetch.
  const idle=fn=>typeof requestIdleCallback==='function'?requestIdleCallback(fn,{timeout:500}):typeof setTimeout==='function'?setTimeout(()=>fn({timeRemaining:()=>8}),60):0;
  function prefetchZoom(){
    if(zoomPrefetchHandle||!seenPoses.size||typeof document==='undefined')return;
    if(!window.ConquerLOD?.prefetchAllowed?.()||!zoomPrefetchRange()){seenPoses.clear();return}
    const d=State.view.scale*zoomDpr(),cs=cardTop(),tiers=[zoomTier(Math.max(d,cs)*Math.pow(2,1/4))];
    if(d>cs+1e-6)tiers.unshift(zoomTier(d));
    const queue=[];for(const t of tiers)for(const tile of seenPoses.values())queue.push([tile,t]);
    seenPoses=new Map();queue.reverse();
    const step=deadline=>{
      zoomPrefetchHandle=0;
      if(!window.ConquerLOD?.prefetchAllowed?.())return;   // camera moved (stale list) or scene heavy
      while(queue.length&&deadline.timeRemaining()>2){
        const [tile,tier]=queue.pop();
        if(zoomCache.poses.get(tile.key)?.has(tier))continue;
        if(!buildZoomEntry(tile,tier,true))return;   // no page it may use: stop until the next frame
      }
      if(queue.length)zoomPrefetchHandle=idle(step);
    };
    zoomPrefetchHandle=idle(step);
  }
  function drawZoomPose(p,z,tile,pose,magnify=1){
    if(pose.flash>.02)return false;
    notePose(tile);
    const entry=zoomEntry(tile,zoomTier(State.view.scale*zoomDpr()),magnify);if(!entry)return false;
    const bobZ=Math.abs(pose.bob)*.25/(U*.9),base=w2s(p,z+bobZ),width=32*State.view.scale,dx=(tile.ox||0)*width,dy=(tile.oy||0)*width;
    return withUrbanFigureOcclusion(p,z,()=>ctx.drawImage(entry.page.canvas,entry.x,entry.y,entry.n,entry.n,base.x-width/2+dx,base.y-width*.75+dy,width,width));
  }
  // The foot soldier's torso, legs and helmet are identical across a livery
  // and view. Clip and rasterize the heraldic artwork once, while hands,
  // weapons, hit flashes and falls still follow the live pose.
  const infantryBodies=new Map();
  function drawInfantryBody(p,z,id,phase,livery,view,base,scale){
    const realm=window.__conquerHeraldryCanvas;
    const colors=livery||soldierLivery(id),density=Math.max(2,Math.min(devicePixelRatio||1,3));
    const key=[scale,density,view,colors.main,colors.alt,colors.mainDark,colors.altDark,
      livery?'hostile':realm?.signature?.(),livery?'cap':soldierHelmetStyle(),window.ConquerLOD?.militaryTier()].join('|');
    let tile=infantryBodies.get(key);
    if(!tile){
      tile=document.createElement('canvas');
      const pad=Math.ceil((20*scale+4)*density);
      tile.width=tile.height=2*pad;
      const g=tile.getContext('2d');
      g.setTransform(density,0,0,density,pad-density*base.x,pad-density*base.y);
      const previousContext=ctx;
      try{
        ctx=g;
        drawSoldierFigureUnmasked(p,z,'unarmed',id,phase,livery,true,view);
      }finally{ctx=previousContext}
      if(infantryBodies.size>=128)infantryBodies.clear();
      infantryBodies.set(key,tile);
    }
    const width=tile.width/density;
    ctx.drawImage(tile,base.x-width/2,base.y-width/2,width,width);
  }

  // Same silhouette as drawSoldierFigure; the body comes from the shared
  // 'unarmed' drawing so realm heraldry stays authoritative, weapons are posed here.
  // view (FOOT-VIEWS): one of the eight views (settlement-population-figures.js footViewOf); S, the
  // approved art facing the viewer, by default. Weapons and shields are cards on their side of the body.
  function drawFigure(p,z,type,id,phase,livery,pose,view='S',unmasked=false){
    if(!pose)return drawSoldierFigure(p,z,type,id,phase,livery,view);
    if(pose.alpha<=0)return;
    // Far away a soldier is a dot (ConquerLOD.militaryTier), whatever his role.
    if(!unmasked&&window.ConquerLOD?.militaryTier()==='dot')return drawSoldierFigure(p,z,type,id,phase,livery,view);
    if(!unmasked&&window.ConquerWorld3D?.figureReady){
      const tile=poseTile(type,livery,pose,view);
      // Sharp cards; while the camera moves, the cards up to 2x or the closest zoom tier; else the zoom tier.
      const magnify=motionMagnify();
      if(tile&&(tileSharp()?drawCachedPose(p,z,tile,pose):magnify>1&&tileSharp(magnify)?drawCachedPose(p,z,tile,pose):drawZoomPose(p,z,tile,pose,magnify))!==false)return;
    }
    // Sample terrain once: every w2s below (and in the shared body) reuses it.
    const ground=terrainElevation(p);
    const paint=()=>withProjectionGroundZ(ground,()=>{
      const base=w2s(p,z),scale=militaryScale();
      const bodyW=5.4*scale,bodyH=8.0*scale,headR=2.2*scale;
      const bodyY=base.y-bodyH*.16,top=bodyY-bodyH/2,headY=top-headR*.72;
      const armed=type!=='archer'&&type!=='crossbowman'&&type!=='levyArcher'&&type!=='unarmed';
      const reach=poseReach(pose)*scale;
      ctx.save();
      ctx.globalAlpha*=pose.alpha;
      ctx.translate(pose.dirX*reach,pose.dirY*reach*.6-Math.abs(pose.bob)*.5*scale);
      // The gore option (settlement-gore.js) also governs the blood of the fall itself.
      if(pose.blood>0&&window.ConquerGore?.enabled?.()!==false)drawBlood(base,scale,bodyH,pose);
      if(pose.fall>0){
        // Fall away from the foe, pivoting on the feet.
        ctx.translate(base.x,base.y);ctx.rotate((pose.dirX>0?-1:1)*pose.fall*1.45);ctx.translate(-base.x,-base.y);
      }
      // The man-at-arms draws whole (gambeson, armour, two-handed weapon): no separate posed weapon.
      if(type==='manAtArms'){
        const look=pose.appearance,kit=window.ConquerCombatAppearance?.kitOf(look);
        drawManAtArmsUnmasked(base,scale,look?.lookId||id,livery,kit?{...kit,unarmed:look?.standardBearer}:undefined,footTurn(view));
        ctx.restore();return;
      }
      if(type==='levyArcher'){
        window.ConquerCombatAppearance.drawLevy(p,z,type,id,livery,pose.appearance,view,pose.appearance?.standardBearer);
        ctx.restore();return;
      }
      const t=typeof footTurn==='function'?footTurn(view):null;
      // Gear by side: the shield arm (screen right in S) and the weapon hand (screen left).
      const gear=[];
      if(type==='spearman'||type==='herald'||type==='levySpear'){
        const lx=type==='spearman'?bodyW*.52:-bodyW*.55;
        gear.push([lx,bodyW*.12,()=>drawSoldierFixedHands(type==='levySpear'?(pose.appearance?.standardBearer?'herald':'spearman'):type,base,bodyW,bodyH,bodyY,scale)]);
      }
      if(type==='pikeman'||type==='herald'||type==='levySpear')gear.push([bodyW*.62,bodyW*.12,()=>drawSpearShield(base,scale,bodyW,bodyH,bodyY,id,livery,pose,t)]);
      if(type==='herald'||(type==='levySpear'&&pose.appearance?.standardBearer)){/* standard instead of the spear: drawn by the combat overlay */}
      else if(type==='spearman'||type==='pikeman'||(type==='levySpear'&&!pose.appearance?.standardBearer))gear.push([-bodyW*.55,bodyW*.1,()=>drawSpear(base,scale,bodyW,bodyH,bodyY,headY,pose)]);
      else if(type==='axeman'&&typeof drawAxeAndRoundShield==='function')gear.push([0,bodyW*.1,()=>drawAxeAndRoundShield(base,scale,bodyW,bodyH,bodyY,top,pose)]);
      else if(type==='javelinman'){
        // three javelins on the back, the shield, and the one in hand that the throw (pose.attack) hurls
        gear.push([0,-bodyW*.3,()=>drawJavelinBundle(base,scale,bodyW,bodyH,bodyY,top)]);
        gear.push([bodyW*.62,bodyW*.12,()=>drawJavelinShield(base,scale,bodyW,bodyH,bodyY,pose)]);
        gear.push([-bodyW*.5,bodyW*.12,()=>drawJavelinInHand(base,scale,bodyW,bodyH,bodyY,top,pose)]);
      }
      else if(armed){
        gear.push([bodyW*.62,bodyW*.12,()=>drawSwordShield(base,scale,bodyW,bodyH,bodyY,id,livery,pose,t)]);
        gear.push([-bodyW*.42,bodyW*.1,()=>drawSword(base,scale,bodyW,bodyH,bodyY,top,id,phase,livery,pose)]);
      }
      const drawGear=front=>{for(const [lx,lz,fn] of gear)if((footDepth(t,lx,lz)>=0)===front)withFootCard(ctx,t,base.x,lz,fn)};
      drawGear(false);
      // Knights keep their cloak and crest on the posed body ('knightUnarmed'); posed=true: the
      // weapon hands are drawn here, with the weapons (FIG-HANDS-261117).
      if(type==='levySpear')window.ConquerCombatAppearance.drawLevy(p,z,type,id,livery,pose.appearance,view,true);
      else if(type==='spearman')drawInfantryBody(p,z,id,phase,livery,view,base,scale);
      else drawSoldierFigureUnmasked(p,z,armed?(type==='knight'?'knightUnarmed':'unarmed'):type,id,phase,livery,true,view);
      drawGear(true);
      if(pose.flash>0){
        ctx.fillStyle='rgba(255,246,228,'+(.8*pose.flash).toFixed(3)+')';
        withFootVolume(ctx,t,base.x,0,()=>soldierBodyPath(base,bodyW,bodyH,top,bodyY));ctx.fill();
        ctx.beginPath();ctx.arc(base.x,headY,headR,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
    });
    // The GPU tests the capsule against the actual scene depth. A shared
    // tile must never bake one building's screen-space clipping into its art.
    return unmasked?paint():withUrbanFigureOcclusion(p,z,paint);
  }
  function drawBlood(base,scale,bodyH,pose){
    const side=pose.dirX>0?-1:1,grow=Math.sqrt(pose.blood);
    // Pool sits under the torso of the fallen body, flattened to the iso ground.
    const cx=base.x+side*bodyH*.5,cy=base.y+2.2*scale,rx=5.6*scale*grow;
    ctx.fillStyle='rgba(112,16,14,.72)';
    ctx.beginPath();ctx.ellipse(cx,cy,rx,rx*.42,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.ellipse(cx+side*rx*.55,cy+rx*.12,rx*.45,rx*.2,0,0,Math.PI*2);ctx.fill();
    if(pose.spray>0){
      // Three drops arc away from the blow and land beside the body.
      const s=pose.spray;ctx.fillStyle='rgba(140,20,16,'+(.9*(1-s*.4)).toFixed(3)+')';
      for(let k=0;k<3;k++){
        const reach=(4+k*2.2)*scale*s,lift=Math.sin(Math.PI*s)*(5+k*1.5)*scale;
        ctx.beginPath();
        ctx.arc(base.x+side*reach,base.y-bodyH*.55-lift+s*bodyH*.5+(k-1)*1.2*scale,Math.max(.8,1.05*scale),0,Math.PI*2);
        ctx.fill();
      }
    }
  }
  function drawSpear(base,scale,bodyW,bodyH,bodyY,headY,pose){
    // Right hand of a figure facing the viewer: screen left.
    const x=soldierSpearHandX(base,bodyW),gy=bodyY+bodyH*.43;
    // Pikes lower toward the foe while engaged and drive home on the thrust.
    const lowered=Math.min(1,pose.ready*.8+Math.max(0,pose.attack)*.2);
    const theta=wrapAngle(Math.atan2(pose.dirY,pose.dirX)+Math.PI/2)*lowered;
    const ext=(pose.attack>0?pose.attack*3.5:pose.attack*2)*scale;
    ctx.save();
    ctx.translate(x,gy);ctx.rotate(theta);ctx.translate(0,-ext);ctx.translate(-x,-gy);
    ctx.strokeStyle='#7a5937';ctx.lineWidth=Math.max(1,1.05*scale);
    ctx.beginPath();ctx.moveTo(x,gy);ctx.lineTo(x+1.0*scale,headY-13*scale);ctx.stroke();
    ctx.fillStyle='#b8bcc0';ctx.beginPath();
    ctx.moveTo(x+1.0*scale,headY-16*scale);ctx.lineTo(x+3.0*scale,headY-11.5*scale);ctx.lineTo(x-1.0*scale,headY-12.2*scale);ctx.closePath();ctx.fill();
    drawSpearHand(x,gy,headY-13*scale,bodyY+bodyH*SPEAR_HAND_Y,scale);   // turns and thrusts with the shaft
    ctx.restore();
  }
  // Pikeman's / herald's shield: on the left arm (screen right), pushed toward the foe on guard.
  function drawSpearShield(base,scale,bodyW,bodyH,bodyY,id,livery,pose,t=null){
    const guard=pose.ready*1.2*scale;
    if(t&&!t.front)return drawShieldBack(base.x+bodyW*.62+pose.dirX*guard,bodyY+bodyH*.10,2.7*scale,3.6*scale,'#b7aa8f',scale,livery?'oval':soldierShieldStyle());
    drawQuarteredShield(base.x+bodyW*.62+pose.dirX*guard,bodyY+bodyH*.10,2.7*scale,3.6*scale,livery||soldierLivery(id),'#b7aa8f',scale,!livery,livery?'oval':soldierShieldStyle());
  }
  function drawSwordShield(base,scale,bodyW,bodyH,bodyY,id,livery,pose,t=null){
    const guard=pose.ready*1.2*scale;
    if(t&&!t.front)return drawShieldBack(base.x+bodyW*.62+pose.dirX*guard,bodyY+bodyH*.10,2.7*scale,3.6*scale,'#b7aa8f',scale,livery?'oval':soldierShieldStyle());
    drawQuarteredShield(base.x+bodyW*.62+pose.dirX*guard,bodyY+bodyH*.10,2.7*scale,3.6*scale,livery||soldierLivery(id),'#b7aa8f',scale,!livery,livery?'oval':soldierShieldStyle());
  }
  function drawSword(base,scale,bodyW,bodyH,bodyY,top,id,phase,livery,pose){
    const side=pose.dirX>=0?1:-1,swing=Math.sin(phase*Math.PI*2)*3.2*scale*(1-pose.ready);
    // Sword in the right hand (screen left); the shield (drawSwordShield) on the left arm: the
    // figure faces the viewer.
    const hx=base.x-bodyW*.42,hy=bodyY+bodyH*.16;
    // Wind-up raises the blade back, the cut sweeps it down toward the foe.
    const theta=side*(pose.attack<0?pose.attack*.9:pose.attack*1.6)+side*pose.ready*.15;
    ctx.save();
    ctx.translate(hx,hy);ctx.rotate(theta);ctx.translate(-hx,-hy);
    ctx.strokeStyle='#c4c7c8';ctx.lineWidth=Math.max(1,1.15*scale);
    ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(base.x-bodyW*.80-swing,top-7.5*scale);ctx.stroke();
    ctx.strokeStyle='#76563b';ctx.lineWidth=Math.max(1,1.2*scale);
    ctx.beginPath();ctx.moveTo(base.x-bodyW*.23,bodyY+bodyH*.05);ctx.lineTo(base.x-bodyW*.52,bodyY+bodyH*.27);ctx.stroke();
    drawFigureHand(base.x-bodyW*.40,bodyY+bodyH*.13,scale);   // sword hand (right, screen left) swings with the blade
    ctx.restore();
  }
  function reset(){lastEventEnd=-1e9;horses.length=0;shownTile.clear();seenPoses.clear();releaseZoomCache()}
  window.ConquerCombatAnim={strike,hurt,fall,knock,unhorse,riderless,unhorsing,dying,active,pose,foeOf,attackCurve,drawFigure,queueFigure,reset,perf,
    _tileForTest:(type,livery,pose,view,dying=false)=>poseTile(type,livery,pose,view,dying),
    zoomCacheStats:()=>({pages:zoomCache.pages.length,bytes:zoomCache.pages.length*ZOOM_PAGE*ZOOM_PAGE*4,tiers:[...new Set(zoomCache.pages.map(p=>+p.tier.toFixed(2)))],poses:zoomCache.poses.size,...zoomCache.stats}),
    setClock(t){clockOverride=Number.isFinite(t)?t:null},_setTier2PaintsForTest(n){TIER2_PAINTS_PER_FRAME=Math.max(0,n|0)},_setFallenCardsForTest(on){fallenCards=!!on},_setFallCardsForTest(on){fallCards=!!on},
    TIMING:Object.freeze({STRIKE,HURT,FALL,FADE_FROM,GONE,LAST,IMPACT:STRIKE*.55})};
})();
