'use strict';
// MAIN-THREAD-LOAD (15/12/2026): with ConquerCombatRules.perf.shootGrid on, each archer picks his target
// from a grid of the targets, nearest first (src/spatial-grid.js). It must pick the same targets as the
// scan of every target (perf.shootGrid off): the nearest one alive, in range (its height included) and
// in sight, ties to the first in the list; targets killed by an earlier archer of the same call are
// skipped. Random scenes (fixed seed, the same dice in both runs): 30-400 targets with heights, tower
// posts, wounded men who fall mid-volley, sight that blocks some pairs, archers on hills; and targets
// without a height (the scan is kept for them). Also checks that the grid asks far fewer lines of sight.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const src=name=>fs.readFileSync(__dirname+'/../src/'+name,'utf8');
const mulberry=seed=>()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=(t+Math.imul(t^t>>>7,61|t))^t;return((t^t>>>14)>>>0)/4294967296};
const M=Object.create(Math);
const ctx={Math:M,Number,Object,Array,Set,Map,WeakMap,String,JSON,console,isFinite,Infinity,NaN,performance:{now:()=>0}};
ctx.window=ctx;ctx.globalThis=ctx;
vm.createContext(ctx);
vm.runInContext(src('spatial-grid.js'),ctx);
vm.runInContext(src('settlement-combat-rules.js'),ctx);
const R=ctx.ConquerCombatRules;
assert.ok(R&&R._shootForTest&&ctx.ConquerSpatialGrid,'rules and grid loaded');

const rnd=mulberry(20261215);
const pairHash=(a,b)=>{let h=2166136261;for(const c of a+'|'+b)h=Math.imul(h^c.charCodeAt(0),16777619);return(h>>>0)/4294967296};
function scene(n){
  const withH=n%7!==3;   // every 7th scene: targets without a height (the grid is not used)
  const targets=[],shooters=[];
  const nt=30+Math.floor(rnd()*370),ns=5+Math.floor(rnd()*140),spread=20+rnd()*60;
  for(let i=0;i<nt;i++){
    const t={id:'t'+i,kind:'infantry',x:100+(rnd()*2-1)*spread,y:100+(rnd()*2-1)*spread,stats:{hp:1+Math.floor(rnd()*3),brain:150,energy:100,shock:0}};
    if(withH)t.h=Math.floor(rnd()*4)+(rnd()<.2?.5:0);else t.height=Math.floor(rnd()*3);
    if(rnd()<.03){t.post={cover:.5,hit(){}};}
    if(rnd()<.05)t.routing=true;
    // exact ties: a few targets share a point
    if(i>0&&rnd()<.04){t.x=targets[i-1].x;t.y=targets[i-1].y}
    targets.push(t);
  }
  for(let i=0;i<ns;i++){
    const s={id:'s'+i,x:100+(rnd()*2-1)*spread,y:100+(rnd()*2-1)*spread,h:Math.floor(rnd()*5),clock:5,reload:.5,terrainAt:p=>(p.height??0)};
    shooters.push(s);
  }
  return{targets,shooters,blockRate:rnd()*.6};
}
const clone=sc=>{
  const targets=sc.targets.map(t=>({...t,stats:{...t.stats},post:t.post?{...t.post}:undefined}));
  const shooters=sc.shooters.map(s=>({...s}));
  return{targets,shooters};
};
let scenes=0,shots=0,callsScan=0,callsGrid=0,gridScenes=0;
for(let n=0;n<200;n++){
  const sc=scene(n),out=[];
  for(const on of [false,true]){
    const {targets,shooters}=clone(sc);
    R.perf.shootGrid=on;R.reset();
    M.random=mulberry(n*7919+1);
    const log=[];let calls=0;
    for(const s of shooters)s.onLoose=(target,hit)=>log.push(s.id+'>'+target.id+(hit?'!':''));
    const sees=(e,s)=>{calls++;return pairHash(e.id,s.id)>=sc.blockRate};
    for(let volley=0;volley<3;volley++)R._shootForTest(1,shooters,targets,sees);
    out.push({log:log.join(' '),hp:targets.map(t=>t.stats.hp).join(','),calls});
  }
  R.perf.shootGrid=true;
  assert.equal(out[1].log,out[0].log,'scene '+n+': the same targets in the same order');
  assert.equal(out[1].hp,out[0].hp,'scene '+n+': the same wounds');
  scenes++;shots+=out[0].log?out[0].log.split(' ').length:0;callsScan+=out[0].calls;callsGrid+=out[1].calls;
  if(n%7!==3)gridScenes++;
}
assert.ok(shots>2000,'the scenes shoot: '+shots);
assert.ok(callsGrid<callsScan*.6,'the grid asks fewer lines of sight: '+callsGrid+' against '+callsScan);
console.log('PASS shoot grid equivalence on '+scenes+' random scenes ('+gridScenes+' with the grid), '+shots+' arrows; lines of sight '+callsGrid+' instead of '+callsScan);
