'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/../src/settlement-app-simulation.js','utf8');
const start=source.indexOf('    const animatedCutaway='),end=source.indexOf('  const shadowState=',start);
assert.ok(start>0&&end>start,'exercise the actual paused simulation render branch');
let combat=false,fire=false,siege=false,transition=false,draws=0,clock=0,drawCost=0;
const context=vm.createContext({State:{structures:[]},window:{
  ConquerCombatAnim:{active:()=>combat},ConquerFire:{needsAnimation:()=>fire},
  ConquerSiege:{needsAnimation:()=>siege},ConquerAmbientLight:{isTransitioning:()=>transition}
},structureCutaway:()=>true,performance:{now:()=>clock},draw:()=>{draws++;clock+=drawCost}});
vm.runInContext(source.slice(0,source.indexOf('const COMPLETION_ROAD_BUDGET_MS'))+
  'let simDrawAt=0;function pausedFrame(now){'+source.slice(start,end).replace(/\s*}\s*$/,'')+'}',context);
const frame=t=>vm.runInContext(`pausedFrame(${t})`,context);
combat=true;frame(34);assert.equal(draws,1,'paused combat animates without its own RAF');
frame(40);assert.equal(draws,1,'combat alone respects the shared 30 Hz cadence');
fire=true;frame(68);assert.equal(draws,2,'simultaneous combat/fire is painted once');
vm.runInContext('requestSceneDraw();requestSceneDraw()',context);frame(69);
assert.equal(draws,3,'multiple state changes coalesce into one draw');
combat=false;fire=false;frame(200);assert.equal(draws,3,'idle pause stops scene redraws');
siege=true;frame(201);assert.equal(draws,4,'collapse animation still wakes the renderer');
siege=false;transition=true;frame(244);assert.equal(draws,5,'daylight transition still animates');
console.log('PASS paused combat, fire, collapses and requests share one render scheduler');
const activeStart=source.indexOf('    const drawInterval=');
const activeEnd=source.indexOf('    // JSON.stringify',activeStart);
assert.ok(activeStart>0&&activeEnd>activeStart);
vm.runInContext('function activeFrame(now){'+source.slice(activeStart,activeEnd)+'}',context);
vm.runInContext('simDrawAt=0',context);draws=0;
for(let i=1;i<=200;i++)vm.runInContext('activeFrame('+((i*1000/60)+(i%2?.2:-.2))+')',context);
assert.ok(draws>=99&&draws<=101,'30 Hz survives RAF rounding instead of drifting to 20 Hz: '+draws);
const beforeStall=draws;vm.runInContext('activeFrame(10000)',context);
assert.equal(draws,beforeStall+1,'a long stall never emits a catch-up burst');
vm.runInContext('simDrawAt=0;simDrawEmaMs=0;adaptiveVisualFrameMs=VISUAL_FRAME_FAST_MS',context);
draws=0;drawCost=40;
for(let i=1;i<=60;i++)vm.runInContext('activeFrame('+(i*1000/60)+')',context);
assert.equal(vm.runInContext('adaptiveVisualFrameMs',context),1000/15,'heavy scenes retain the adaptive 15 Hz budget');
console.log('PASS active render cadence keeps phase, limits catch-up and preserves adaptive budgets');
