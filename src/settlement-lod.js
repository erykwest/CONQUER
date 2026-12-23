'use strict';
// CONQUER's presentation-only levels of detail. World coordinates, entity IDs,
// collision and simulation are deliberately unaffected by this module.
(()=>{
// Camera motion (zoom, pan, rotation, tilt): while the view keeps changing, the caches may show
// the closest level they already have, enlarged at most MOTION_MAX_MAGNIFY (progressive
// refinement, authorized by the user 2026-12-03); CAMERA_SETTLE_MS after the camera stops,
// everything is drawn sharp again, and a draw is requested for it (the game may be paused).
const CAMERA_SETTLE_MS=150,MOTION_MAX_MAGNIFY=2;
// The soldiers' pose cards may be enlarged up to 4x while the camera moves (user OK 2026-12-09,
// option (a), "1 ok"): with the 128 px combat cards that covers every zoom (scale x dpr 16) during
// a wheel zoom or a rotation; they are sharp again CAMERA_SETTLE_MS after the camera stops. The
// other caches (corpse tiles) keep MOTION_MAX_MAGNIFY.
let soldierMotionMax=4;
const cameraSeen=[];let cameraMovedAt=-1e9,cameraTimer=0,inputAt=-1e9;
function settleDraw(){
  const left=CAMERA_SETTLE_MS-(performance.now()-Math.max(cameraMovedAt,inputAt));
  if(left>0){cameraTimer=setTimeout(settleDraw,left+10);return}
  cameraTimer=0;
  if(typeof requestSceneDraw==='function')requestSceneDraw();
}
// One answer per draw: draw() calls beginFrame() first and the settle time is read at the draw's
// first call. Read per call, a draw slower than CAMERA_SETTLE_MS (the first zoom of a battle,
// building every tier) turned "still" halfway through and painted every remaining figure and
// corpse at full resolution, which made the next draw slower still. A view change seen later in
// the draw still makes it moving. Without beginFrame (headless tests): per call, as before.
let frameAnswer=null,frameActive=false;
function beginFrame(){frameActive=true;frameAnswer=null}
function cameraMoving(){
  const v=typeof State!=='undefined'?State.view:null;
  if(!v||typeof performance==='undefined')return false;
  // Called per figure: compare the six numbers, no string building.
  const now=performance.now(),first=!cameraSeen.length;
  if(first||cameraSeen[0]!==v.x||cameraSeen[1]!==v.y||cameraSeen[2]!==v.scale||cameraSeen[3]!==v.rotation||cameraSeen[4]!==v.plan||cameraSeen[5]!==v.tilt){
    cameraSeen[0]=v.x;cameraSeen[1]=v.y;cameraSeen[2]=v.scale;cameraSeen[3]=v.rotation;cameraSeen[4]=v.plan;cameraSeen[5]=v.tilt;
    if(!first){cameraMovedAt=now;if(frameAnswer!==null)frameAnswer=true;if(!cameraTimer&&typeof setTimeout==='function')cameraTimer=setTimeout(settleDraw,CAMERA_SETTLE_MS+10)}
  }
  if(frameAnswer!==null)return frameAnswer;
  const moving=now-Math.max(cameraMovedAt,inputAt)<CAMERA_SETTLE_MS;
  if(frameActive)frameAnswer=moving;
  return moving;
}
// Camera input (wheel, pan or orbit drag) not applied to the view yet: the input handlers apply it
// at the next animation frame, and with GPU-bound frames 300-900 ms apart a draw in between saw an
// unchanged view and read "still" mid-gesture (CAMPAL first zoom). The input itself keeps it moving.
function noteCameraInput(){
  if(typeof performance==='undefined')return;
  inputAt=performance.now();if(frameAnswer!==null)frameAnswer=true;
  if(!cameraTimer&&typeof setTimeout==='function')cameraTimer=setTimeout(settleDraw,CAMERA_SETTLE_MS+10);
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
  cameraMoving,noteCameraInput,beginFrame,prefetchAllowed,
  motionMaxMagnify:MOTION_MAX_MAGNIFY,
  get soldierMotionMaxMagnify(){return soldierMotionMax},
  _setSoldierMotionMaxMagnifyForTest(n){soldierMotionMax=Math.max(1,Number(n)||1)},   // benchmark switch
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
    if(type==='archer'||type==='crossbowman'||type==='horseArcher')return '#9ec9dd';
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
