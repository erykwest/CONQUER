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
  assert.equal(anim.queueFigure({x:0,y:0},0,'spearman','fall',0,null,{...still,fall:.2},'S'),false,'fall retains continuous procedural pose');
  assert.equal(anim.queueFigure({x:0,y:0},0,'knight','mounted',0,null,still,'S'),false,'mounted renderer remains authoritative');
  window.ConquerWorld3D=null;
}
