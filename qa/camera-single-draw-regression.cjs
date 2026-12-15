'use strict';
// CAMERA-ONE-DRAW: a camera move (wheel zoom, pan and orbit drags, rotation) is drawn once per frame
// by the simulation frame, not also by the input handler. Drawn in both, every frame of a gesture
// rendered the whole scene twice and showed one of the two (CAMPAL zoom analysis, 09/12).
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=f=>fs.readFileSync(__dirname+'/../src/'+f,'utf8').replace(/\r\n/g,'\n');
const sim=src('settlement-app-simulation.js'),input=src('settlement-app-input.js'),ui=src('settlement-app-calendar-ui.js');
const body=(source,name)=>{const i=source.indexOf('function '+name+'(');assert.ok(i>=0,name+' exists');
  let depth=0,j=source.indexOf('){',i)+1;   // past the parameters (default objects included)
  for(let k=j;k<source.length;k++){if(source[k]==='{')depth++;else if(source[k]==='}'&&--depth===0)return source.slice(j,k+1)}
  throw new Error('unbalanced '+name)};
// The camera handlers ask for the draw instead of drawing.
for(const [source,name] of [[input,'flushWheelZoom'],[input,'flushCanvasPan'],[input,'finishCanvasPan'],[ui,'setCameraRotation'],[ui,'panCamera']]){
  const b=body(source,name);
  assert.match(b,/cameraChanged\(\)/,name+' asks for a camera draw');
  assert.doesNotMatch(b.replace(/cameraChanged\(\)/g,''),/(^|[^.\w])draw\(\)/,name+' does not draw by itself');
}
// Pending wheel, pan and orbit input is applied by the simulation frame before it draws.
const flush=body(input,'flushCameraInput');
for(const f of ['flushWheelZoom','flushCanvasPan','flushCameraOrbit'])assert.match(flush,new RegExp(f+'\\(\\)'),'flushCameraInput applies '+f);
const frame=body(sim,'simulationFrame');
assert.ok(frame.indexOf('flushCameraInput()')>=0&&frame.indexOf('flushCameraInput()')<frame.indexOf('draw()'),'the frame applies camera input before it draws');
assert.match(frame,/sceneDrawRequested&&now-simDrawAt>=VISUAL_FRAME_FAST_MS-FRAME_SLACK_MS/,'a requested draw runs at the 30 FPS cadence while the game runs');
// cameraChanged: a request in the game, an immediate draw in the Asset Lab (no simulation loop).
let draws=0;
const ctx=vm.createContext({window:{},draw:()=>draws++});
vm.runInContext(sim.slice(0,sim.indexOf('const COMPLETION_ROAD_BUDGET_MS'))+';this.requested=()=>sceneDrawRequested;',ctx);
vm.runInContext('cameraChanged()',ctx);
assert.equal(draws,0,'in the game the handler does not draw');
assert.equal(vm.runInContext('requested()',ctx),true,'in the game the handler requests the frame draw');
ctx.window.__CONQUER_ASSET_LAB__=true;vm.runInContext('cameraChanged()',ctx);
assert.equal(draws,1,'in the Asset Lab the camera draws at once');
console.log('PASS camera moves: one draw per frame by the simulation, input applied first, Asset Lab immediate');
