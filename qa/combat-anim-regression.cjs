'use strict';
// Combat animation timing: strikes wind up then thrust, hits flash on impact,
// defeated figures fall and fade, and combat rules emit those events.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const window={};
const context=vm.createContext({window,Math,Number,Object,WeakMap,U:12,soldierHelmetStyle:()=>'cap',performance:{now:()=>0}});
vm.runInContext(fs.readFileSync(path.join(root,'src','settlement-combat-anim.js'),'utf8'),context);
vm.runInContext(fs.readFileSync(path.join(root,'src','settlement-combat-rules.js'),'utf8'),context);
const anim=window.ConquerCombatAnim,rules=window.ConquerCombatRules;
assert.ok(anim&&rules,'animation and rules modules register on window');
const {STRIKE,HURT,GONE,LAST,IMPACT}=anim.TIMING;
const at=t=>anim.setClock(t);

at(10);
const a={id:'a',x:0,y:0},b={id:'b',x:.5,y:0};
assert.equal(anim.pose(a).attack,0,'untouched figure stands at guard');
anim.strike(a,b);
assert.equal(anim.foeOf(a),b);
at(10+STRIKE*.2);assert.ok(anim.pose(a).attack<0,'wind-up draws the weapon back');
at(10+STRIKE*.55);assert.ok(Math.abs(anim.pose(a).attack-1)<1e-9,'thrust peaks at the impact moment');
assert.ok(Math.abs(IMPACT-STRIKE*.55)<1e-9,'damage timing matches the thrust peak');
at(10+STRIKE*.3);anim.strike(a,b);
at(10+STRIKE*.55);assert.ok(Math.abs(anim.pose(a).attack-1)<1e-9,'a new exchange never restarts a swing mid-way');
at(10+STRIKE+.01);assert.equal(anim.pose(a).attack,0,'guard restored after the swing');
at(10+STRIKE*.55);assert.notEqual(anim.pose(a,4).attack,anim.pose(a,0).attack,'squad figures are staggered');
console.log('PASS strike wind-up, thrust, no mid-swing restart and squad stagger');
at(15);
const delayed={id:'delayed'};
anim.strike(delayed,a,.15);
at(15.1);assert.equal(anim.pose(delayed).attack,0,'personal delay waits before wind-up');
at(15.15+STRIKE*.55);assert.ok(Math.abs(anim.pose(delayed).attack-1)<1e-8,'delayed thrust reaches its own impact');

at(20);anim.hurt(b,.1);
assert.equal(anim.pose(b).flash,0,'hit flash waits for the blow to land');
at(20.1);assert.equal(anim.pose(b).flash,1);
at(20.1+HURT*.5);assert.ok(Math.abs(anim.pose(b).flash-.5)<1e-6,'hit flash decays');
at(20.1+HURT+.01);assert.equal(anim.pose(b).flash,0,'hit flash ends');
const right=anim.pose(b,0,{x:0,y:0},{x:-10,y:0});
assert.equal(right.dirX,-1,'figure faces its foe in screen space');
console.log('PASS delayed hit flash and foe-facing direction');

at(30);anim.fall(b,0,a);
assert.ok(anim.dying(b)&&anim.active());
at(30+.2);const falling=anim.pose(b);
assert.ok(falling.fall>0&&falling.fall<1&&falling.alpha===1,'body topples before fading');
assert.ok(falling.spray>0&&falling.blood>0&&falling.blood<1,'drops fly and a small pool starts spreading');
at(30+.8);assert.equal(anim.pose(b).spray,0,'spray is brief');
at(30+1.2);assert.equal(anim.pose(b).blood,1,'pool stops growing at a small fixed size');
assert.equal(anim.pose(a).blood,0,'living figures never bleed');
at(30+GONE*.95);assert.ok(anim.pose(b).alpha<.2,'body fades out');
at(30+LAST+.01);assert.ok(!anim.dying(b)&&!anim.active(),'fallen figure is removed after the fade');
console.log('PASS fall, fade and removal');

const friendly=[{id:'squad',kind:'squad',x:10,y:10}],enemy=[{id:'e',x:10.4,y:10,combatKind:'infantry'}];
at(40);
rules.update(.25,friendly,enemy,[],()=>false);
rules.update(.25,friendly,enemy,[],()=>false);
rules.update(.25,friendly,enemy,[],()=>false);
rules.update(.25,friendly,enemy,[],()=>false);
assert.equal(anim.foeOf(friendly[0]),enemy[0],'melee exchange records the friendly strike');
assert.equal(anim.foeOf(enemy[0]),friendly[0],'melee exchange records the hostile strike');
at(40+STRIKE*.55);assert.ok(anim.pose(enemy[0]).attack>0,'both sides swing on an exchange');
enemy[0].stats.hp=1;enemy[0].stats.armor=-99;friendly[0].stats.combat=99;
for(let i=0;i<8&&!enemy[0].defeated;i++)rules.update(.25,friendly,enemy,[],()=>false);
assert.ok(enemy[0].defeated,'test setup defeats the hostile');
assert.ok(anim.dying(enemy[0]),'defeat starts the fall animation');
rules.reset();assert.ok(!anim.active(),'rules reset clears pending animation');
console.log('PASS combat rules emit strike, hurt and fall events');
{
  const cards=[];
  window.ConquerWorld3D={figure:(...args)=>{cards.push(args);return true}};
  const still={dirX:1,dirY:0,attack:0,ready:0,flash:0,bob:0,fall:0,alpha:1,blood:0};
  for(let i=0;i<100;i++)assert.equal(anim.queueFigure({x:i,y:0},.08,'spearman','id-'+i,0,null,still,'S'),true);
  assert.equal(new Set(cards.map(c=>c[2])).size,1,'100 identical complete poses share one atlas tile');
  assert.equal(new Set(cards.map(c=>c[4])).size,100,'cards retain individual IDs');
  assert.ok(cards.every(c=>c[6].person),'GPU cards retain person colliders');
  anim.queueFigure({x:0,y:0},.08,'spearman','hurt',0,null,{...still,flash:.7},'S');
  assert.equal(cards.at(-1)[2],cards[0][2],'hit flashes reuse the same complete pose tile');
  assert.equal(cards.at(-1)[6].flash,.7,'hit intensity travels as a per-card GPU attribute');
  // The fall: the resting tile rolled about the feet by the fall angle (continuous), no collider.
  assert.equal(anim.queueFigure({x:0,y:0},0,'spearman','fall',0,null,{...still,fall:.2},'S'),true,'a falling man is a card');
  const fc=cards.at(-1)[6];
  assert.equal(cards.at(-1)[2],cards[0][2],'the fall reuses the resting tile');
  assert.ok(Math.abs(fc.roll+.2*1.45)<1e-9,'rolled by the fall angle, away from the foe (as drawFigure rotates)');
  assert.ok(fc.collide===false&&fc.person===false&&!fc.capsule,'no collider; World3D rolls the person capsule with the card');
  anim.queueFigure({x:0,y:0},0,'spearman','fall',0,null,{...still,dirX:-1,fall:.6,flash:.5},'S');
  const fw=cards.at(-1)[6];
  assert.ok(Math.abs(fw.roll-.6*1.45)<1e-9&&Math.abs(fw.ox-(-1*-.5*1.6/64))<1e-9,'facing west he falls the other way, shifted by the hit recoil');
  anim._setFallCardsForTest(false);
  assert.equal(anim.queueFigure({x:0,y:0},0,'spearman','fall',0,null,{...still,fall:.2},'S'),false,'switch off: the fall is painted live');
  anim._setFallCardsForTest(true);
  assert.equal(anim.queueFigure({x:0,y:0},0,'spearman','gone',0,null,{...still,fall:1,alpha:0},'S'),false,'a body faded out is no card');
  assert.equal(anim.queueFigure({x:0,y:0},0,'knight','mounted',0,null,still,'S'),false,'mounted renderer remains authoritative');
  const maa=(lookId,helmet,standardBearer=false)=>({...still,appearance:{troopRole:'manAtArms',lookId,standardBearer,equipment:null,kit:{helmet,weapon:'twoHandAxe'}}});
  const keyOf=pose=>{anim.queueFigure({x:0,y:0},.08,'manAtArms','m',0,null,pose,'S');return cards.at(-1)[2]};
  assert.equal(keyOf(maa('manAtArms-0-0','kettle')),keyOf(maa('manAtArms-0-16','kettle')),'men-at-arms with the same kit share one tile');
  assert.notEqual(keyOf(maa('manAtArms-0-0','kettle')),keyOf(maa('manAtArms-0-0','barbuta')),'a different kit is a different tile');
  assert.notEqual(keyOf(maa('manAtArms-0-0','kettle')),keyOf(maa('manAtArms-0-0','kettle',true)),'the standard bearer keeps his own tile');
  // Men-at-arms and levy archers: the blow is a shift of the whole figure, so one tile and a card offset.
  const blow={...maa('manAtArms-0-0','kettle'),attack:.5,ready:1};
  assert.equal(keyOf(blow),keyOf(maa('manAtArms-0-0','kettle')),'a man-at-arms striking shares the tile of one at rest');
  const off=cards.at(-1)[6];keyOf(blow);const offBlow=cards.at(-1)[6];
  assert.ok(off.ox===0&&offBlow.ox>0&&Math.abs(offBlow.ox-(.5*3.4+.8)/64)<1e-9,'the blow moves the card by the reach (in tile widths)');
  assert.equal(keyOf({...maa('manAtArms-0-0','kettle'),dirX:-1,dirY:0}),keyOf(maa('manAtArms-0-0','kettle')),'facing does not change his tile');
  const west=dy=>{anim.queueFigure({x:0,y:0},.08,'spearman','w',0,null,{...still,dirX:-1,dirY:dy},'S');return cards.at(-1)[2]};
  assert.equal(west(-1e-9),west(1e-9),'headings -4 and +4 (west) are one tile');
  // Hi-res cards (128 px atlas) and the fallen as cards.
  window.ConquerWorld3D.screenAxis=f=>({x:.7071*f,y:-.7071*f});
  assert.ok(anim.queueFigure({x:0,y:0},.08,'spearman','h',0,null,still,'S')&&cards.at(-1)[6].hires===1,'combat cards ask for the 128 px atlas (tier 1)');
  const fallen=(alpha,dirX=1)=>({...still,dirX,fall:1,alpha,blood:1,spray:0});
  // During the blood spray he is still the rolled card; the blood is painted in 2D under it.
  const blood=[];
  Object.assign(context,{terrainElevation:()=>0,withProjectionGroundZ:(g,f)=>f(),withUrbanFigureOcclusion:(p,z,f)=>f(),w2s:p=>({x:p.x,y:p.y}),militaryScale:()=>1,
    ctx:{globalAlpha:1,save(){},restore(){},translate(){},beginPath(){},ellipse(){},arc(){},fill(){blood.push(this.fillStyle)}}});
  assert.equal(anim.queueFigure({x:0,y:0},0,'spearman','d',0,null,{...fallen(1),spray:.4},'S'),true,'during the blood spray the fall is a rolled card');
  assert.ok(cards.at(-1)[6].roll&&blood.length===5,'pool (2 fills) and spray (3 drops) painted in 2D under the card');
  for(const k of ['terrainElevation','withProjectionGroundZ','withUrbanFigureOcclusion','w2s','militaryScale','ctx'])delete context[k];
  assert.equal(anim.queueFigure({x:0,y:0},0,'spearman','d',0,null,fallen(.6),'S'),true,'a fallen man is a card');
  const dead=cards.at(-1);
  assert.ok(String(dead[2]).endsWith('|fallen+')&&dead[2]!==cards[0][2],'the fallen tile has its own key');
  assert.equal(dead[6].fade,.6,'the fade-out is a card attribute');
  assert.ok(dead[6].collide===false&&dead[6].person===false,'the dying register no collider');
  assert.ok(dead[6].capsule&&dead[6].capsule.axis.x<0&&dead[6].capsule.off.x<0,'the body lies in a horizontal capsule toward its head');
  anim.queueFigure({x:0,y:0},0,'spearman','d2',0,null,fallen(.2),'S');
  assert.equal(cards.at(-1)[2],dead[2],'fade and blood are not in the tile key');
  anim.queueFigure({x:0,y:0},0,'spearman','d3',0,null,fallen(.6,-1),'S');
  assert.ok(String(cards.at(-1)[2]).endsWith('|fallen-'),'falling the other way is another tile');
  // Past the paint budget a standing figure keeps its last card; a dying one never stands in on it.
  const ready=new Set();let prewarmed=0;
  Object.assign(window.ConquerWorld3D,{figureReady:k=>ready.has(k),prewarmFigures:p=>{prewarmed+=p.length;assert.ok(p.every(t=>t.span===2&&t.hires===1),'prewarm paints at the card span, in its atlas')}});
  anim.queueFigure({x:0,y:0},0,'spearman','s',0,null,still,'S',false,{left:1});ready.add(cards.at(-1)[2]);
  assert.equal(anim.queueFigure({x:0,y:0},0,'spearman','s',0,null,{...still,attack:.5},'S',false,{left:0}),true,'a standing figure stands in on its last card');
  assert.equal(anim.queueFigure({x:0,y:0},0,'spearman','s',0,null,fallen(.8),'S',false,{left:0}),false,'a dying figure past the budget is painted live, not left standing');
  assert.equal(anim.queueFigure({x:0,y:0},0,'spearman','f2',0,null,{...still,fall:.5},'S',false,{left:0}),true,'a fall whose resting tile is ready needs no budget');
  assert.equal(anim.queueFigure({x:0,y:0},0,'spearman','f3',0,null,{...still,dirX:0,dirY:1,fall:.5},'S',false,{left:0}),false,'past the budget, a fall whose resting tile is missing is painted live');
  assert.ok(prewarmed>=2,'missing tiles are prewarmed');
  window.ConquerWorld3D=null;
}
console.log('PASS hi-res combat cards and the fallen as fading cards');
{
  // WORKERS-W1: a figure that can keep its last card leaves its new pose to the tile worker
  // (ConquerWorld3D.paintLater) and keeps the card, spending no frame budget; a figure with no card,
  // and a dying one, are painted on the main thread as before.
  const cards=[],ready=new Set(),later=[];let prewarmed=0;
  window.ConquerWorld3D={figure:(...a)=>{cards.push(a);return true},figureReady:k=>ready.has(k),prewarmFigures:p=>{prewarmed+=p.length},
    paintLater:(key,job,span,tier)=>{later.push({key,job,span,tier});return true},perfSwitch:{}};
  const still={dirX:1,dirY:0,attack:0,ready:0,flash:0,bob:0,fall:0,alpha:1,blood:0},fallen=alpha=>({...still,fall:1,alpha,blood:1,spray:0});
  anim.queueFigure({x:0,y:0},0,'spearman','w1',0,null,{...still},'S',false,{left:1});
  const first=cards.at(-1)[2];ready.add(first);
  assert.equal(later.length,0,'a figure with no card is painted on the main thread, not left to the worker');
  const budget={left:5};
  assert.equal(anim.queueFigure({x:0,y:0},0,'spearman','w1',0,null,{...still,attack:.5},'S',false,budget),true,'a figure with a card is still a card');
  assert.equal(cards.at(-1)[2],first,'it keeps its last card while the worker paints the new pose');
  assert.equal(later.length,1,'the new pose goes to the worker');
  assert.ok(later[0].job&&later[0].job.type==='spearman'&&later[0].job.pose&&later[0].span===2&&later[0].tier===1,'the pose goes as plain data, at the card span and tier');
  assert.notEqual(later[0].key,first,'the worker paints the new pose, not the card shown');
  assert.equal(budget.left,5,'no frame budget spent on it');
  assert.equal(anim.queueFigure({x:0,y:0},0,'spearman','w1',0,null,fallen(.8),'S',false,{left:0}),false,'a dying figure is never left standing on its last card');
  assert.equal(later.length,1,'nor sent to the worker');
  window.ConquerWorld3D.paintLater=()=>false;   // no worker (switch off, unsupported): budget, then idle prewarm
  const p0=prewarmed;
  assert.equal(anim.queueFigure({x:0,y:0},0,'spearman','w1',0,null,{...still,attack:1},'S',false,{left:0}),true,'without the worker it stands in as before');
  assert.equal(prewarmed,p0+1,'and the pose is prewarmed');
  window.ConquerWorld3D.paintLater=(key,job,span,tier)=>{later.push({key,job,span,tier});return true};window.ConquerWorld3D.perfSwitch.tileWorkerAll=true;
  assert.equal(anim.queueFigure({x:2,y:0},0,'spearman','w2',0,null,{...still,dirX:-1},'S',false,{left:24}),false,'tileWorkerAll (tests): a figure with no card goes 2D while the worker paints its pose');
  assert.equal(later.length,2,'its pose went to the worker');
  window.ConquerWorld3D=null;
}
console.log('PASS WORKERS-W1: poses of figures with a card go to the tile worker');
{
  // (b) Card tiers: 128 px sharp to scale x dpr 4, 256 px to 8; past it the 2D zoom pages.
  const cards=[],ready=new Set();let moving=false;
  context.State={view:{scale:4}};window.devicePixelRatio=1.25;   // scale x dpr = 5
  window.ConquerLOD={cameraMoving:()=>moving,soldierMotionMaxMagnify:4,motionMaxMagnify:2,militaryTier:()=>'figure'};
  window.ConquerWorld3D={figure:(...a)=>{cards.push(a);return true},figureReady:(k,t)=>ready.has(k+'@'+t),prewarmFigures:()=>{},
    cardViewScale:t=>t===2?8:4,screenAxis:f=>({x:f,y:0})};
  const pose=(attack,ready=1)=>({dirX:1,dirY:0,attack,ready,flash:0,bob:0,fall:0,alpha:1,blood:0});
  const budget={left:24},six=[pose(0),pose(.25),pose(.5),pose(.75),pose(1),pose(0,0)];
  for(let i=0;i<6;i++)assert.equal(anim.queueFigure({x:i,y:0},0,'spearman','t'+i,0,null,six[i],'S',false,budget),true);
  assert.equal(anim.queueFigure({x:7,y:0},0,'spearman','t7',0,null,six[2],'S',false,budget),true,'a pose already paid for this frame costs nothing more');
  assert.ok(cards.slice(-7).every(c=>c[6].hires===2),'at rest past scale x dpr 4 the 256 px tier is painted');
  assert.equal(budget.left,18,'one budget unit per new tile, shared by the figures in that pose');
  assert.equal(budget.hi2Left,58,'tier-2 paints are counted against their own cap (64 per frame)');
  assert.equal(anim.queueFigure({x:9,y:0},0,'spearman','t9',0,null,pose(.25),'S',false,{left:Infinity,hi2Left:0}),false,'past the tier-2 budget a figure with no card goes 2D, even when a new scene lifts the frame budget');
  ready.add(cards.find(c=>c[4]==='t0')[2]+'@2');
  assert.equal(anim.queueFigure({x:0,y:0},0,'spearman','r',0,null,pose(0),'S',false,{left:0}),true,'a ready tier-2 tile needs no budget');
  assert.equal(cards.at(-1)[6].hires,2);
  // At rest a 128 px card would be enlarged here: it is never a stand-in.
  anim.queueFigure({x:0,y:0},0,'spearman','s1',0,null,pose(0),'S',false,{left:1});   // tier-2 card for s1
  context.State.view.scale=2;anim.queueFigure({x:0,y:0},0,'spearman','s2',0,null,pose(.5),'S',false,{left:1});ready.add(cards.at(-1)[2]+'@1');
  context.State.view.scale=4;
  assert.equal(anim.queueFigure({x:0,y:0},0,'spearman','s2',0,null,pose(.75),'S',false,{left:0}),false,'a tier-1 card does not stand in at rest past its resolution');
  // Moving: a missing tile is painted in tier 1 (cheaper), a ready tier-2 tile is still used.
  moving=true;
  anim.queueFigure({x:0,y:0},0,'spearman','m',0,null,pose(1),'S',false,{left:24});
  assert.equal(cards.at(-1)[6].hires,1,'while moving the missing tile is painted in the 128 px tier');
  anim.queueFigure({x:0,y:0},0,'spearman','m2',0,null,pose(0),'S',false,{left:0});
  assert.equal(cards.at(-1)[6].hires,2,'while moving a ready 256 px tile is used');
  moving=false;context.State.view.scale=8;   // scale x dpr 10
  assert.equal(anim.queueFigure({x:0,y:0},0,'spearman','far',0,null,pose(0),'S',false,{left:24}),false,'at rest past 8 the 2D zoom pages take over');
  moving=true;assert.equal(anim.queueFigure({x:0,y:0},0,'spearman','far',0,null,pose(0),'S',false,{left:24}),true,'moving, cards up to 4x');
  window.ConquerWorld3D=null;window.ConquerLOD=undefined;delete context.State;
}
console.log('PASS card tiers: 128 px, 256 px at rest, tier 1 while moving');
