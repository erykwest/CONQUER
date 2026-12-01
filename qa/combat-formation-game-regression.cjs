'use strict';
// Formation Engine inside the real Combat Engine (Node VM, no GPU): regiment members are
// ordinary combat.units; the engine moves them along ONE route from the game's router,
// defenderThink leaves them alone, and ConquerCombatRules still decides contact and damage.
const fs=require('node:fs');
const harness=fs.readFileSync(__dirname+'/urban-regression.cjs','utf8').split('let passed=0;')[0];
new Function('require','__dirname',harness+`
run(fs.readFileSync(__dirname+'/../src/settlement-architecture.js','utf8'));
run(fs.readFileSync(__dirname+'/../src/combat-formation/formation-core.js','utf8'));
run(fs.readFileSync(__dirname+'/../src/combat-formation/formation-game.js','utf8'));
let passed=0,failed=0;
function test(name,fn){try{fn();passed++;console.log('PASS '+name)}catch(e){failed++;console.error('FAIL '+name+': '+(e.stack||e.message))}}
let T=1e6;sandbox.performance={now:()=>(T+=.0005)};
const tick=n=>{for(let i=0;i<n;i++){T+=100;run('window.ConquerCombat.tick(.1)')}};
const reset=(units,enemy)=>{sandbox.qaU=units;sandbox.qaE=enemy;
  run("State.environment=[];State.relief=null;State.clock={day:20.45,speed:1};State.daylightOverride='day';State.village={founded:true,wellId:'well'};State.structures=[{id:'well',type:'well',x:150,y:150}];window.ConquerSiege.restore(null);window.ConquerCombatRules.reset();window.ConquerCombat.restore({version:2,fog:false,zones:false,units:qaU,enemy:qaE,storms:[],strokes:[]});invalidateNavigation();window.ConquerFormationGame.reset()")};
const block=(prefix,n,x,y,kind='infantry')=>Array.from({length:n},(_,i)=>({id:prefix+i,kind,combatKind:kind,faction:'realm',x:x-(i/6|0)*.7,y:y+((i%6)-2.5)*.6,facing:0}));
const FG=()=>context.window.ConquerFormationGame,C=()=>context.window.ConquerCombat;
test('scripts load: core + game adapter expose their APIs without touching the renderer',()=>{
  assert.equal(typeof context.window.ConquerFormation.createEngine,'function');
  assert.equal(typeof FG().formRegiment,'function');
});
test('form a regiment from single-figure soldiers; squads are refused',()=>{
  reset(block('i',18,120,120).concat([{id:'sq',kind:'squad',combatKind:'spearman',faction:'realm',x:110,y:110}]),[]);
  const bad=FG().formRegiment(['sq']);assert.equal(bad.ok,false);
  const res=FG().formRegiment(block('i',18,0,0).map(u=>u.id),{id:'R1',frontage:6,heading:0});
  assert.ok(res.ok,JSON.stringify(res));assert.equal(res.size,18);
  assert.ok(C().units().filter(u=>u.regimentId==='R1').length===18);
});
test('right-click order on the selection: one shared route, Combat Engine paths untouched',()=>{
  reset(block('i',18,120,120),[]);
  FG().formRegiment(block('i',18,0,0).map(u=>u.id),{id:'R1',frontage:6,heading:0});
  const r=FG().handleGroupMove(C().units(),{x:135,y:121});
  assert.equal(r.moved,1);
  tick(400);
  const st=FG().regiments()[0];
  assert.ok(Math.hypot(st.x-135,st.y-121)<.1,'anchor arrived: '+st.x.toFixed(2)+','+st.y.toFixed(2));
  assert.equal(st.state,'idle');
  const m=FG().engine().metrics('R1');assert.ok(m.slotErrorMean<.15,'formed '+m.slotErrorMean);assert.equal(m.overlaps,0);
  assert.ok(C().units().every(u=>!u.path&&!u.target),'the per-unit path/target branch was never used');
});
test('engagement and damage stay with ConquerCombatRules; defenderThink does not hijack members',()=>{
  reset(block('i',12,120,120),[{id:'a1',kind:'infantry',combatKind:'infantry',faction:'dev_hostile',x:128,y:120,digging:'qa'}]);
  FG().formRegiment(block('i',12,0,0).map(u=>u.id),{id:'R1',frontage:6,heading:0});
  FG().charge('R1',{x:128,y:120});
  tick(200);
  const units=C().units();
  assert.ok(units.every(u=>u.autoFoe==null),'no auto-seek on regiment members');
  const foe=C().enemy()[0];
  assert.ok(foe.defeated||foe.stats&&foe.stats.hp<foe.stats.maxHp,'the rules dealt damage to the foe: '+JSON.stringify(foe.stats));
  assert.ok(units.some(u=>u.stats&&u.stats.hp<u.stats.maxHp)||foe.defeated,'and exchanged blows');
});
test('without regiments the Combat Engine is unchanged: a lone infantryman still takes paths',()=>{
  reset([{id:'k',kind:'knight',combatKind:'knight',faction:'realm',x:120,y:120}],[]);
  run("const u=State.combat.units[0];u.target={x:126,y:120};u.path=[{x:120,y:120},{x:126,y:120}];u.pathIndex=1");
  tick(60);
  const u=C().units()[0];assert.ok(Math.abs(u.x-126)<.05,'knight marched on its own path: '+u.x);
  assert.equal(FG().regiments().length,0);
});
test('a restored session drops stale regiments',()=>{
  reset(block('i',6,120,120),[]);
  FG().formRegiment(block('i',6,0,0).map(u=>u.id),{id:'R1'});
  run("window.ConquerCombat.restore({version:2,fog:false,zones:false,units:[],enemy:[],storms:[],strokes:[]})");
  tick(25);
  assert.equal(FG().regiments().length,0);
});
console.log('combat-formation-game: '+passed+' passed, '+failed+' failed');
if(failed)process.exitCode=1;
`)(require,__dirname);
