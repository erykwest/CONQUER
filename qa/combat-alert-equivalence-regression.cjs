'use strict';
// MAIN-THREAD-LOAD (15/12/2026): updateAlert with ConquerCombat.perf.alert on asks "who sees him?" only of
// the seers that can raise the alarm (towers and patrols) and "does anyone see him?" only when the
// intruder stands in a yellow or green zone. It must give the same alert level and the same effective
// ConquerSoldiers.sighted calls, in the same order, as the original scan of every intruder against every
// observer (perf.alert off). Effective: sighted skips every seer that is neither a tower nor a patrol
// (settlement-soldiers.js), so a call is compared by the seers it reads, and one with none is a no-op.
// Random scenes (fixed seed): watching and idle towers, patrols, soldiers, hostile men, wolves, wildlife,
// neutral and fallen men, yellow / green / white zones, a forest, day and night.
const fs=require('node:fs');
const harness=fs.readFileSync(__dirname+'/urban-regression.cjs','utf8').split('let passed=0;')[0];
new Function('require','__dirname',harness+`
let seed=20261215;const rnd=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=(t+Math.imul(t^t>>>7,61|t))^t;return((t^t>>>14)>>>0)/4294967296};
const pick=a=>a[Math.floor(rnd()*a.length)],near=(c,r)=>({x:c.x+(rnd()*2-1)*r,y:c.y+(rnd()*2-1)*r});
const calls=[];
sandbox.ConquerSoldiers={towerWatches:t=>!String(t.id).endsWith('-idle'),
  sighted:(intruder,seers)=>{
    const towers=new Set(run("State.structures.filter(s=>s.type==='tower').map(s=>s.id)")),patrols=new Set(run("State.combat.units.filter(u=>u.kind==='patrol').map(u=>u.id)"));
    const read=seers.filter(s=>towers.has(s.id)||patrols.has(s.id)).map(s=>s.id);
    if(read.length)calls.push(intruder.id+'<'+read.join(','));
  }};
run('window.ConquerSoldiers=ConquerSoldiers');
const well={x:100,y:100};let scenes=0,alerts={clear:0,local:0,general:0},effective=0;
for(let n=0;n<160;n++){
  const towers=[],units=[],enemy=[],strokes=[];
  for(let i=0,k=Math.floor(rnd()*4);i<k;i++){const p=near(well,30);towers.push({id:'t'+i+(rnd()<.3?'-idle':''),type:'tower',x:p.x,y:p.y,level:1+Math.floor(rnd()*3)})}
  for(let i=0,k=2+Math.floor(rnd()*40);i<k;i++){const p=near(well,45),kind=pick(['infantry','infantry','archer','patrol','squad','knight']);
    units.push({id:'d'+i,kind,combatKind:kind==='squad'?'spearman':kind==='patrol'?'infantry':kind,faction:'realm',x:p.x,y:p.y,defeated:rnd()<.08||undefined})}
  for(let i=0,k=1+Math.floor(rnd()*30);i<k;i++){const p=near(well,60),r=rnd();
    const wild=r<.1,wolf=!wild&&r<.2;
    enemy.push({id:'e'+i,kind:wolf?'wolf':pick(['infantry','archer','knight']),combatKind:'infantry',faction:wild?'wildlife':'dev_hostile',x:p.x,y:p.y,
      neutral:rnd()<.06||undefined,defeated:rnd()<.06||undefined})}
  for(let i=0,k=Math.floor(rnd()*5);i<k;i++){const p=near(well,40);strokes.push({x:p.x,y:p.y,r:3+rnd()*12,mode:pick(['yellow','green','allow','yellow'])})}
  const forest=rnd()<.4?[{type:'forest',points:(c=>[{x:c.x-12,y:c.y-9},{x:c.x+12,y:c.y-9},{x:c.x+12,y:c.y+9},{x:c.x-12,y:c.y+9}])(near(well,35))}]:[];
  sandbox.qaS=towers;sandbox.qaU=units;sandbox.qaE=enemy;sandbox.qaK=strokes;sandbox.qaF=forest;
  run("State.environment=qaF;State.relief=null;State.clock={day:20.45,speed:1};State.daylightOverride="+(rnd()<.3?"'night'":"'day'")+";State.village={founded:true,wellId:'well'};"+
    "State.structures=[{id:'well',type:'well',x:100,y:100},...qaS];window.ConquerSiege.restore(null);window.ConquerCombatRules.reset();"+
    "window.ConquerCombat.restore({version:2,units:qaU,enemy:qaE,storms:[],strokes:qaK});invalidateNavigation()");
  const result=[];
  for(const on of [false,true]){
    run('window.ConquerCombat.perf.alert='+on);calls.length=0;
    run('window.ConquerCombat._alertForTest()');
    result.push({alert:run('window.ConquerCombat.uiState().alert'),calls:calls.join(' ')});
  }
  run('window.ConquerCombat.perf.alert=true');
  assert.equal(result[1].alert,result[0].alert,'scene '+n+': alert level');
  assert.equal(result[1].calls,result[0].calls,'scene '+n+': sighted calls');
  scenes++;alerts[result[0].alert]++;if(result[0].calls)effective++;
}
assert.ok(alerts.local>0&&alerts.general>0&&alerts.clear>0,'the scenes cover every alert level: '+JSON.stringify(alerts));
assert.ok(effective>20,'the scenes call sighted with towers or patrols: '+effective);
console.log('PASS alert equivalence on '+scenes+' random scenes '+JSON.stringify(alerts)+', '+effective+' with effective sighted calls');
`)(require,__dirname);
