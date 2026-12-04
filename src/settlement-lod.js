'use strict';
// CONQUER's presentation-only levels of detail. World coordinates, entity IDs,
// collision and simulation are deliberately unaffected by this module.
(()=>{
// Camera motion (zoom, pan, rotation, tilt): while the view keeps changing, the caches may show
// the closest level they already have, enlarged at most MOTION_MAX_MAGNIFY (progressive
// refinement, authorized by the user 2026-12-03); CAMERA_SETTLE_MS after the camera stops,
// everything is drawn sharp again, and a draw is requested for it (the game may be paused).
const CAMERA_SETTLE_MS=150,MOTION_MAX_MAGNIFY=2;
const cameraSeen=[];let cameraMovedAt=-1e9,cameraTimer=0;
function settleDraw(){
  const left=CAMERA_SETTLE_MS-(performance.now()-cameraMovedAt);
  if(left>0){cameraTimer=setTimeout(settleDraw,left+10);return}
  cameraTimer=0;
  if(typeof requestSceneDraw==='function')requestSceneDraw();
}
// One answer per animation frame: the settle time is read at the frame's first call. Read per call,
// a frame slower than CAMERA_SETTLE_MS (the first zoom of a battle, building every tier) turned
// "still" halfway through its own draw and painted every remaining figure and corpse at full
// resolution, which made the next frame slower still (CAMPAL: 7993 of 8008 corpse paints in a
// wheel zoom ran as "still"). A view change seen later in the frame still makes it moving, and the
// settle time counts from the END of the last frame that moved: when that frame itself took over
// 150 ms, the next draw of the same gesture (the simulation's, before the next wheel step) read
// "still" and painted every corpse at once (38-116 per draw).
let frameAnswer=null,frameReset=false,frameMoved=false;
function cameraMoving(){
  const v=typeof State!=='undefined'?State.view:null;
  if(!v||typeof performance==='undefined')return false;
  // Called per figure: compare the six numbers, no string building.
  const now=performance.now(),first=!cameraSeen.length;
  if(first||cameraSeen[0]!==v.x||cameraSeen[1]!==v.y||cameraSeen[2]!==v.scale||cameraSeen[3]!==v.rotation||cameraSeen[4]!==v.plan||cameraSeen[5]!==v.tilt){
    cameraSeen[0]=v.x;cameraSeen[1]=v.y;cameraSeen[2]=v.scale;cameraSeen[3]=v.rotation;cameraSeen[4]=v.plan;cameraSeen[5]=v.tilt;
    if(!first){cameraMovedAt=now;frameMoved=true;if(frameAnswer!==null)frameAnswer=true;if(!cameraTimer&&typeof setTimeout==='function')cameraTimer=setTimeout(settleDraw,CAMERA_SETTLE_MS+10)}
  }
  if(frameAnswer!==null)return frameAnswer;
  const moving=now-cameraMovedAt<CAMERA_SETTLE_MS;
  // No animation frames (headless tests): per call, as before.
  if(typeof requestAnimationFrame==='function'){
    frameAnswer=moving;
    if(!frameReset){frameReset=true;requestAnimationFrame(()=>{
      if(frameMoved){cameraMovedAt=performance.now();frameMoved=false}
      frameAnswer=null;frameReset=false;
    })}
  }
  return moving;
}
// Idle-time prefetch of the next zoom level only when the camera is still and the scene is light:
// the draw EMA under PREFETCH_DRAW_MS. In a heavy battle the prefetch cost the still camera ~40%
// of its drawn frames (CAMPAL A/B, 2026-12-03), so it waits for headroom.
const PREFETCH_DRAW_MS=16;
function prefetchAllowed(){
  const ema=Number(window.__conquerPerf?.drawEmaMs)||0;
  return ema<PREFETCH_DRAW_MS&&!cameraMoving();
}
window.ConquerLOD=Object.freeze({
  // Call it outside any temporary State.view swap (tile painting): the key is the live camera.
  cameraMoving,prefetchAllowed,
  motionMaxMagnify:MOTION_MAX_MAGNIFY,
  militaryTier(scale=State.view.scale){
    // A soldier narrower than ~2px should not require a multi-part figure.
    return (Number(scale)||0)<.38?'dot':'figure';
  },
  buildingTier(context='world',scale=State.view.scale){
    return context==='minimap'||(Number(scale)||0)<.30?'block':'full';
  },
  militaryColor(type,liveryOverride=null){
    if(liveryOverride)return '#e56d61';
    if(type==='knight')return '#ffd37a';
    if(type==='archer')return '#9ec9dd';
    return '#cbd8e7';
  },
  // A semantic footprint for extremely distant views: one rectangle per
  // building, irrespective of facades, annexes, roof geometry or floors.
  buildingGlyph(s){
    if(!s||!Number.isFinite(s.x)||!Number.isFinite(s.y))return null;
    const type=s.type;
    let w=Number(s.w),h=Number(s.h);
    if(!Number.isFinite(w)||w<=0)w=type==='house'?2.25:type==='market'?4:type==='church'?4:type==='tavern'?3:2;
    if(!Number.isFinite(h)||h<=0)h=type==='house'?1.75:type==='market'?3.5:type==='church'?5:type==='tavern'?3:2;
    let fill='#be936e',stroke='#503929';
    if(type==='house'){fill='#c6b08f';stroke='#5d4a39'}
    else if(type==='tower'||type==='gate'){fill='#e8dcc1';stroke='#726d62'}
    else if(type==='well'){fill='#d4b570';stroke='#655039';w=h=1.25}
    else if(type==='market'){fill='#d2a66a'}
    else if(type==='church'){fill='#d7cfb3'}
    else if(type==='training'){fill='#aa815a'}
    return {x:s.x,y:s.y,w:Math.min(12,w),h:Math.min(12,h),fill,stroke,kind:type};
  }
});
})();
