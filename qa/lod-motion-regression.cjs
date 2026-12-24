'use strict';
// LOD-MOTION: ConquerLOD.cameraMoving() — progressive refinement while zooming/rotating/panning
// (settlement-lod.js). Still camera -> false (caches strict, nothing enlarged); a view change ->
// true for CAMERA_SETTLE_MS; then false again and exactly one settle draw is requested.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const root=__dirname+'/../';
const src=fs.readFileSync(root+'src/settlement-lod.js','utf8');
const clock={ms:1000},timers=[];let draws=0;
const State={view:{x:10,y:20,scale:1.6,rotation:0,plan:false,tilt:0}};
const context=vm.createContext({State,window:{},Math,Number,Object,
  performance:{now:()=>clock.ms},
  setTimeout:(fn,ms)=>{timers.push({at:clock.ms+ms,fn});return timers.length},
  requestSceneDraw:()=>{draws++}});
vm.runInContext(src,context);
const L=context.window.ConquerLOD;
const advance=ms=>{
  const end=clock.ms+ms;
  for(;;){
    timers.sort((a,b)=>a.at-b.at);
    const t=timers[0];if(!t||t.at>end)break;
    timers.shift();clock.ms=t.at;t.fn();
  }
  clock.ms=end;
};

assert.equal(typeof L.cameraMoving,'function','ConquerLOD.cameraMoving exists');
assert.equal(L.motionMaxMagnify,2,'transient enlargement is capped at 2x (user authorization 2026-12-03)');
assert.equal(L.soldierMotionMaxMagnify,4,'soldier cards may be enlarged up to 4x while moving (user authorization 2026-12-09)');
assert.equal(L.cameraMoving(),false,'first call: the camera is still');
advance(500);
assert.equal(L.cameraMoving(),false,'an unchanged view is still');
assert.equal(timers.length,0,'a still camera arms no settle timer');

State.view.scale=1.9;
assert.equal(L.cameraMoving(),true,'a zoom step: moving');
advance(100);
assert.equal(L.cameraMoving(),true,'within the settle time: still moving');
State.view.rotation=.2;advance(10);
assert.equal(L.cameraMoving(),true,'a rotation restarts the settle time');
advance(149);
assert.equal(L.cameraMoving(),true,'149 ms after the last change: moving');
advance(2);
assert.equal(L.cameraMoving(),false,'150 ms after the last change: still again (sharp)');
advance(200);
assert.equal(draws,1,'one draw is requested on settle (the game may be paused)');

// A temporary State.view swap must not be read as motion when the live view comes back unchanged,
// as long as cameraMoving() is called outside it (tile painters never call it).
const live=State.view;
State.view={...live,scale:4};State.view=live;
advance(500);
assert.equal(L.cameraMoving(),false,'restoring the same view object is not motion');
State.view={...live};
assert.equal(L.cameraMoving(),false,'an equal copy of the view is not motion');
State.view.x+=1;
assert.equal(L.cameraMoving(),true,'a pan is motion');
advance(400);
assert.equal(L.cameraMoving(),false,'settled after the pan');
assert.equal(draws,2,'one settle draw per gesture');

// The idle prefetch waits for a still camera and a light scene (draw EMA under 16 ms).
context.window.__conquerPerf={drawEmaMs:30};
assert.equal(L.prefetchAllowed(),false,'heavy scene: no prefetch');
context.window.__conquerPerf.drawEmaMs=10;
assert.equal(L.prefetchAllowed(),true,'light scene, still camera: prefetch');
State.view.scale+=.1;
assert.equal(L.prefetchAllowed(),false,'moving camera: no prefetch');
advance(400);

// Existing LOD tiers are unchanged.
assert.equal(L.militaryTier(.3),'dot');
assert.equal(L.militaryTier(1),'figure');
console.log('PASS LOD motion: still/moving/settle, 2x cap, one settle draw per gesture, tiers unchanged');
// One answer per draw (draw() calls beginFrame): a draw slower than the settle time (first zoom of
// a battle) stays "moving" to its end instead of turning still halfway; pending camera input
// (wheel, drag) is motion before the view changes; a paused game still gets its sharp draw.
{
  const clock2={ms:5000};
  const V={view:{x:0,y:0,scale:1.6,rotation:0,plan:false,tilt:0}};
  const ctx2=vm.createContext({State:V,window:{},Math,Number,Object,performance:{now:()=>clock2.ms},
    setTimeout:()=>0,requestSceneDraw:()=>{}});
  vm.runInContext(src,ctx2);
  const L2=ctx2.window.ConquerLOD;
  L2.beginFrame();L2.cameraMoving();
  L2.beginFrame();V.view={...V.view,scale:2};
  assert.equal(L2.cameraMoving(),true,'draw after a zoom step: moving');
  clock2.ms+=400;
  assert.equal(L2.cameraMoving(),true,'400 ms later in the same slow draw: still moving');
  L2.beginFrame();
  assert.equal(L2.cameraMoving(),false,'next draw, 400 ms after the change: settled');
  V.view={...V.view,scale:2.4};
  assert.equal(L2.cameraMoving(),true,'a change seen later in a still draw makes it moving');
  clock2.ms+=1000;L2.beginFrame();
  assert.equal(L2.cameraMoving(),false,'paused game: the next draw, however late, is sharp');
  L2.noteCameraInput();clock2.ms+=149;L2.beginFrame();
  assert.equal(L2.cameraMoving(),true,'camera input not applied yet: moving for 149 ms');
  clock2.ms+=1;L2.beginFrame();
  assert.equal(L2.cameraMoving(),false,'150 ms after the last input: still');
  console.log('PASS LOD motion: one answer per draw, slow draws stay moving, pending input is motion');
}
