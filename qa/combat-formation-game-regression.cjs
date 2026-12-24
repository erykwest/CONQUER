'use strict';
// Formation Engine inside the real Combat Engine (Node VM, no GPU): regiment members are
// ordinary combat.units; the engine moves them along ONE route from the game's router,
// defenderThink leaves them alone, and ConquerCombatRules still decides contact and damage.
const fs=require('node:fs');
const harness=fs.readFileSync(__dirname+'/urban-regression.cjs','utf8').split('let passed=0;')[0];
new Function('require','__dirname',harness+`
run(fs.readFileSync(__dirname+'/../src/settlement-architecture.js','utf8'));
run(fs.readFileSync(__dirname+'/../src/combat-formation/formation-core.js','utf8'));
run(fs.readFileSync(__dirname+'/../src/combat-formation/formation-ai.js','utf8'));
run(fs.readFileSync(__dirname+'/../src/combat-formation/formation-group.js','utf8'));
run(fs.readFileSync(__dirname+'/../src/combat-formation/formation-strategist.js','utf8'));
run(fs.readFileSync(__dirname+'/../src/combat-formation/formation-commander.js','utf8'));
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
test('archers: only the first two ranks shoot; in line all of them do; not saved',()=>{
  const foes=Array.from({length:6},(_,i)=>({id:'e'+i,kind:'infantry',combatKind:'infantry',faction:'dev_hostile',x:130,y:118.5+i*.6,facing:Math.PI}));
  reset(block('a',18,120,120,'archer'),foes);
  const res=FG().formRegiment(block('a',18,0,0).map(u=>u.id),{id:'R',formation:'block',frontage:6,heading:0});assert.ok(res.ok,JSON.stringify(res));
  FG().ai().setStance(['R'],'hold');
  const shooting=new Set(),R=context.window.ConquerCombatRules,up=R.update;
  R.update=function(dt,f,e,shooters){for(const s of shooters)shooting.add(s.id);return up.apply(this,arguments)};
  tick(20);assert.equal(shooting.size,12,'block of three ranks: 12 of 18 shoot ('+shooting.size+')');
  assert.ok(C().serialize().units.every(u=>!('rearRank' in u)),'transient flag');
  FG().setFormation('R','line');shooting.clear();tick(20);R.update=up;
  assert.equal(shooting.size,18,'line: all shoot ('+shooting.size+')');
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
test('real structures on the way: one game route, nobody inside a house, arrives formed',()=>{
  const houses=[0,1,2,3].map(i=>({id:'h'+i,type:'house',x:128,y:116.5+i*2.3,w:1.5,h:1}));
  sandbox.qaH=houses;
  reset(block('i',18,120,120),[]);
  run("State.structures.push(...qaH);invalidateNavigation()");
  const W=FG().world;
  assert.ok(houses.some(h=>W.blocked(h.x,h.y)),'houses block the ground');
  FG().formRegiment(block('i',18,0,0).map(u=>u.id),{id:'R1',frontage:6,heading:0});
  const res=FG().move('R1',{x:137,y:120});assert.ok(res.ok,JSON.stringify(res));
  let inside=0,maxErr=0;
  for(let k=0;k<700;k++){tick(1);for(const u of C().units())if(W.blocked(u.x,u.y))inside++;if(k%20===0)maxErr=Math.max(maxErr,FG().engine().metrics('R1').slotErrorMean)}
  const st=FG().regiments()[0],m=FG().engine().metrics('R1');
  assert.equal(inside,0,'nobody stood inside a structure');
  assert.ok(Math.hypot(st.x-137,st.y-120)<.1,'arrived: '+st.x.toFixed(2)+','+st.y.toFixed(2)+' '+st.state);
  assert.ok(m.slotErrorMean<.15&&m.stuck===0,'formed: '+m.slotErrorMean.toFixed(3));
  console.log('  route requests',FG().engine().stats.routeRequests,'frontage changes',st.frontageChanges,'max mean slot error en route',maxErr.toFixed(2));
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

test('regiments on both sides survive roster refresh and bypass individual raid orders',()=>{
  const a=block('D',6,120,120),b=block('A',6,128,120).map(u=>({...u,faction:'dev_hostile',facing:Math.PI}));
  reset(a,b);
  assert.ok(FG().formRegiment(a.map(u=>u.id),{id:'D',frontage:3}).ok);
  assert.ok(FG().formRegiment(b.map(u=>u.id),{id:'A',frontage:3,heading:Math.PI}).ok);
  assert.equal(FG().formRegiment(['D0','A0'],{id:'mixed'}).ok,false);
  tick(30);
  assert.equal(FG().regiments().length,2,'hostile regiment is retained by the periodic roster check');
  assert.ok(C().enemy().every(u=>!u.legs&&!u.raidFoe),'raid AI must not take members away from their formation');
  assert.equal(C().units().filter(u=>u.standardBearer).length,1);
  assert.equal(C().enemy().filter(u=>u.standardBearer).length,1);
  C().enemy().find(u=>u.standardBearer).defeated=true;tick(1);
  assert.equal(C().enemy().filter(u=>u.standardBearer&&!u.defeated).length,1,'a living member takes the standard');
});
test('battle AI in game: attack vs defend doctrines fight with the real rules; one morale per regiment',()=>{
  const a=block('D',12,120,120),b=block('A',12,132,120).map(u=>({...u,faction:'dev_hostile',facing:Math.PI}));
  reset(a,b);
  assert.ok(FG().formRegiment(a.map(u=>u.id),{id:'D',frontage:6}).ok);
  assert.ok(FG().formRegiment(b.map(u=>u.id),{id:'A',frontage:6,heading:Math.PI}).ok);
  const AI=FG().ai();assert.ok(AI,'the adapter built the battle AI');
  AI.setDoctrine('realm','attack');AI.setDoctrine('dev_hostile','defend');
  let engaged=false;
  for(let k=0;k<400&&!engaged;k++){tick(1);engaged=FG().regiments().some(r=>r.engaged>0)}
  assert.ok(engaged,'the attacker reached the defender');
  assert.equal(AI.info('D').stance,'aggressive');assert.equal(AI.info('A').stance,'defensive');
  tick(150);
  const hurt=C().units().concat(C().enemy()).filter(u=>u.defeated||u.stats&&u.stats.hp<u.stats.maxHp).length;
  assert.ok(hurt>0,'the rules dealt damage');
  // one morale per regiment (decision 16/12/2026): the rules' wounds drained the regiments'
  // morale, never a man's own; the men never routed alone
  const E=FG().engine(),R=context.window.ConquerCombatRules;
  const members=C().units().concat(C().enemy());
  assert.ok(E.get('D').morale<1||E.get('A').morale<1,'wounds drained regiment morale: '+E.get('D').morale.toFixed(2)+' / '+E.get('A').morale.toFixed(2));
  assert.ok(members.every(u=>!u.routing&&(!u.stats||u.stats.brain===R.MAX_B)),'no personal morale read or written for regiment men');
  const m=C().enemy().find(u=>!u.defeated);
  assert.equal(FG().moraleOf(m),E.get('A').morale,'the rules read the regiment value');
  // a man outside regiments keeps his own morale
  const lone={id:'lone',kind:'infantry',faction:'realm',x:0,y:0};R.ensure(lone,'infantry');
  assert.equal(FG().moraleOf(lone),null);
  R.pursuitStrike({id:'h',kind:'infantry',x:0,y:0,stats:{hp:8,maxHp:8,energy:150,brain:150,combat:3,armor:0,shock:0}},lone);
  assert.ok(lone.stats.hp===lone.stats.maxHp||lone.stats.brain<R.MAX_B,'a hit lone man loses his own morale');
  // the regiment routs as one when its morale breaks, and the rally writes nothing into the men
  E.shakeMorale('A',1);
  let routed=false;for(let k=0;k<12&&!routed;k++){tick(1);routed=E.get('A').routed}   // checked every 5 engine ticks
  assert.ok(routed,'regiment routs on its own morale');
  assert.ok(C().enemy().filter(u=>!u.defeated).every(u=>u.fleeing&&!u.routing),'its men flee with it, none routes alone');
  // saves never keep the transient flight flag (regiments are not saved)
  const saved=C().serialize();
  assert.ok(saved.enemy.every(u=>!('fleeing' in u))&&saved.units.every(u=>!('fleeing' in u)),'fleeing is not saved');
});
test('rain shortens the bows (settlement-weather.js): the AI goes as near as they need, and they hit',()=>{
  run(fs.readFileSync(__dirname+'/../src/settlement-weather.js','utf8'));
  const lost=kind=>{
    run("State.weatherOverride='"+kind+"'");
    const foes=block('e',12,141,120).map(u=>({...u,faction:'dev_hostile',facing:Math.PI}));
    reset(block('a',12,120,120,'archer'),foes);
    for(const [p,id] of [['a','RA'],['e','RE']]){const r=FG().formRegiment(block(p,12,0,0).map(u=>u.id),{id,frontage:6,heading:p==='e'?Math.PI:0});assert.ok(r.ok,JSON.stringify(r))}
    FG().ai().setStance(['RE'],'hold');FG().ai().setStance(['RA'],'aggressive');
    const range=FG().ai().range(FG().engine().get('RA'));tick(600);
    return{range,lost:12-(FG().engine().get('RE')?.alive||0)};
  };
  const sun=lost('sun'),rain=lost('rain'),storm=lost('storm');run("State.weatherOverride='sun'");
  assert.deepEqual([sun.range,rain.range,storm.range],[15,13,11]);
  assert.ok(sun.lost>=2,'sun '+sun.lost);assert.ok(rain.lost>=2,'rain '+rain.lost+' (they used to stop at 14.5 and never reach)');
});
test('a click on an enemy regiment: two regiments attack it as a commanded group, one alone locks on it',()=>{
  const foes=block('e',12,150,120).map(u=>({...u,faction:'dev_hostile',facing:Math.PI}));
  reset(block('a',12,120,116).concat(block('b',12,120,124)),foes);
  for(const [p,id] of [['a','RA'],['b','RB'],['e','RE']]){const r=FG().formRegiment(block(p,12,0,0).map(u=>u.id),{id,frontage:6,heading:p==='e'?Math.PI:0});assert.ok(r.ok,JSON.stringify(r))}
  const ai=FG().ai(),own=C().units(),foe=C().enemy()[0];
  ai.setStance(['RA','RB','RE'],'hold');
  assert.equal(FG().handleGroupAttack(own,foe).ordered,2);
  const g=FG().groups().list('realm');assert.equal(g.length,1);assert.equal(g[0].target,'RE');assert.deepEqual([...g[0].ids].sort(),['RA','RB']);
  const x=FG().engine().get('RA').centreX();tick(60);
  assert.ok(FG().engine().get('RA').centreX()>x+2,'they go');assert.equal(ai.info('RA').stance,'hold','the stance the player chose is still his');
  // one of them alone on the same enemy: the lock as before, and it leaves the group
  assert.equal(FG().handleGroupAttack(own.filter(u=>u.regimentId==='RA'),foe).ordered,1);
  assert.equal(ai.info('RA').lockId,'RE');tick(8);assert.deepEqual([...FG().groups().list('realm')[0].ids],['RB']);
});
test('army commander in game: two AI generals fight with the real rules',()=>{
  const a=block('D',12,120,120),b=block('A',12,132,120).map(u=>({...u,faction:'dev_hostile',facing:Math.PI}));
  reset(a,b);
  assert.ok(FG().formRegiment(a.map(u=>u.id),{id:'D',frontage:6}).ok);
  assert.ok(FG().formRegiment(b.map(u=>u.id),{id:'A',frontage:6,heading:Math.PI}).ok);
  const AI=FG().ai(),K=FG().commander();assert.ok(K,'the adapter built the commander');
  AI.setDoctrine('realm','commander');AI.setDoctrine('dev_hostile','commander');
  K.configure('realm',{doctrine:'center_wings'});K.configure('dev_hostile',{doctrine:'hold_line'});
  let engaged=false;
  for(let k=0;k<400&&!engaged;k++){tick(1);engaged=FG().regiments().some(r=>r.engaged>0)}
  assert.ok(engaged,'the attacking general reached the defender');
  assert.equal(AI.info('D').stance,'aggressive');assert.equal(AI.info('A').stance,'defensive');
  assert.ok(K.info('realm').known>0,'the general sees the enemy');
});
test('pursuit in the rules: a fleeing man does not strike back and takes double damage',()=>{
  const R=context.window.ConquerCombatRules;
  const hunter={id:'h',kind:'infantry',x:0,y:0},prey={id:'p',kind:'infantry',x:.8,y:0,fleeing:true};
  R.ensure(hunter,'infantry');R.ensure(prey,'infantry');
  let hits=0,dmg=0;
  for(let i=0;i<200;i++){prey.stats.hp=8;prey.defeated=false;prey.stats.brain=R.MAX_B;const h=R.pursuitStrike(hunter,prey);hits+=h;dmg+=8-prey.stats.hp}
  assert.ok(hits>100,'a pursuer lands most blows: '+hits+'/200');
  assert.equal(dmg,hits*R.PURSUIT_DMG,'double damage: two hp per landed blow');
  assert.equal(hunter.stats.hp,hunter.stats.maxHp,'the fleeing man never struck back');
  // through update(): the fleeing man is no melee partner, the pursuer strikes him while running
  const a={id:'a',kind:'infantry',faction:'realm',x:10,y:10},b={id:'b',kind:'infantry',faction:'dev_hostile',x:10.9,y:10,fleeing:true};
  R.ensure(a,'infantry');R.ensure(b,'infantry');
  for(let i=0;i<40&&!b.defeated;i++)R.update(.25,[a],[b],[],()=>true);
  assert.ok(b.defeated||b.stats.hp<b.stats.maxHp,'pursuer hurt the fleeing man: '+b.stats.hp);
  assert.equal(a.stats.hp,a.stats.maxHp,'no return blow');
  assert.ok(!a.engaged,'pursuit is not a melee: the pursuer keeps running');
});
test('a knight pulled from the saddle fights on foot, out of his regiment, and stays on foot in a save',()=>{
  const knights=block('k',8,120,120,'knight'),foes=block('e',12,124.5,120).map(u=>({...u,faction:'dev_hostile'}));
  reset(knights,foes);
  assert.ok(FG().formRegiment(knights.map(u=>u.id),{id:'K',frontage:4,heading:0}).ok);
  assert.ok(FG().formRegiment(foes.map(u=>u.id),{id:'E',frontage:6,heading:Math.PI}).ok);
  tick(1);
  const k=C().units().find(u=>u.id==='k0'),hp=k.stats?.hp;
  assert.ok(FG().unhorse(k,C().enemy()[0]),'unhorsed');
  assert.ok(k.dismounted&&k.profile==='knightFoot'&&k.knockT>0&&k.regimentId==null,'on foot, down, out of the regiment');
  assert.ok(FG().owns(k),'moved by the adapter, not by the Combat Engine');
  assert.ok(!FG().unhorse(k),'only once');
  const x0=k.x;tick(40);   // 4 s
  assert.equal(FG().engine().get('K').alive,7,'the regiment counts 7 riders');
  assert.ok(!(k.knockT>0),'up again');assert.ok(k.x>x0+.3,'walks to the enemy: '+(k.x-x0).toFixed(2)+' U');
  assert.ok(FG().formRegiment(['k0']).ok===false,'never rides with a cavalry regiment again');
  const saved=C().serialize().units.find(u=>u.id==='k0');
  assert.ok(saved.dismounted&&saved.profile==='knightFoot','stays on foot when saved');
  assert.ok(!('detached' in saved)&&!('entangled' in saved)&&!('knockT' in saved),'transient flags are not saved');
});
console.log('combat-formation-game: '+passed+' passed, '+failed+' failed');
if(failed)process.exitCode=1;
`)(require,__dirname);
