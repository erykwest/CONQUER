'use strict';
// Field artillery (22/12/2026): «artiglieria: mangani, trabucchi, baliste ... in campal», «la caduta dei
// massi spiaccicasse la gente o facesse una sorta di piccola esplosione che butta a terra», «le baliste
// trafiggano e buttino a terra», «mancano le animazioni dei serventi che caricano i proiettili»,
// «proiettili incendiari». Node, no browser:
//  · formation core: knockDown holds a regiment man down and he gets up;
//  · rules (VM, seeded): blast crushes at the point (gore 'boulder'), wounds and knocks down around
//    it, throws away from it; pierce runs a bolt through a file of men, losing force, and stops;
//  · crew poses (ConquerSiegeEngines3D.crewPose): winding, carrying, laying in the stone / bolt;
//  · the module (VM, real rules and siege models, stub roster): an engine turns, shoots, lands; it
//    holds with a friend in the blast or the lane; no crew, no shot; the same shots at x16;
//    an incendiary shot leaves a fire that burns; clear() takes everything away.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {F,makeWorld,spawnRegiment,run,harness,assert}=require('./combat-formation-fixture.cjs');
const {test,done}=harness('field-artillery');
const SRC=f=>fs.readFileSync(path.join(__dirname,'..','src',f),'utf8');
function seeded(seed){let s=seed>>>0;const M=Object.create(Math);M.random=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};return M}

test('formation core: a blast knocks a regiment man down, he lies held and gets up; riders are not knocked here',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1});
  const d=spawnRegiment(e,{id:'D',n:20,frontage:5,x:0,y:0});
  const k=spawnRegiment(e,{id:'K',n:4,frontage:4,x:10,y:0,unitClass:'cavalry',side:'enemy'});
  const m=d.members[7],x0=m.x,y0=m.y;
  assert.equal(e.knockDown(m,{down:2,disorder:3}),true);
  assert.ok(m.knockT===2&&m.knockDur===2,'down for the time given');
  assert.ok(d.disorderT>=3,'the regiment is disordered');
  assert.ok(e.events.some(ev=>ev.type==='blast'&&ev.unit===m),'event blast');
  assert.equal(e.knockDown(m,{down:2}),false,'not twice while down');
  assert.equal(e.knockDown(k.members[0],{down:2}),false,'a rider is the rules\' business (his horse)');
  run(e,1,{});
  assert.ok(m.knockT>0&&Math.hypot(m.x-x0,m.y-y0)<.05,'he lies where he fell');
  run(e,2,{});
  assert.equal(m.knockT,0,'he gets up');assert.equal(m.knockDur,0);
});

// ---------- the rules in a VM ----------
function rulesVM(seed){
  const log={gore:[],knock:[],fall:[],shake:[]};
  const ctx=vm.createContext({Math:seeded(seed),console});
  ctx.window={
    ConquerGore:{hit:(u,cause)=>log.gore.push([u.id,cause]),died(){},addArrow(){}},
    ConquerCombatAnim:{hurt(){},knock:(u,from)=>log.knock.push([u.id,from]),fall:(u)=>log.fall.push(u.id),dying:()=>false,TIMING:{IMPACT:.2}},
    ConquerFormationGame:{moraleOf:u=>u.regimentId!=null?.8:null,knockDown:(u,o)=>{if(u.knockT>0)return false;u.knockT=u.knockDur=o.down;return true},shakeMorale:(id,a)=>log.shake.push([id,a])}
  };
  vm.runInContext(SRC('settlement-combat-rules.js'),ctx);
  return{R:ctx.window.ConquerCombatRules,log};
}
const man=(id,x,y,o={})=>({id,kind:'infantry',x,y,regimentId:'D',faction:'dev_hostile',...o});

test('blast: crushed at the point (gore boulder), wounded and knocked down around it, untouched beyond',()=>{
  const {R,log}=rulesVM(7);
  const men=[];for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)men.push(man('m'+i+'_'+j,i*.4,j*.4));
  for(const u of men)R.ensure(u,'infantry');
  const out=R.blast({id:'eng',x:-10,y:0},{x:0,y:0},men,{crush:.35,knock:.85,wound:3,force:2});
  const centre=men.find(u=>u.id==='m0_0');
  assert.ok(centre.defeated,'the man under the stone is dead');
  assert.ok(log.gore.some(([id,c])=>id==='m0_0'&&c==='boulder'),'crushed: gore cause boulder');
  assert.equal(out.crushed,1,'one man within .35 of the point');
  for(const u of men){
    const d=Math.hypot(u.x,u.y);
    if(d>.85){assert.ok(!u.defeated&&u.stats.hp===u.stats.maxHp&&!(u.knockT>0),'beyond the blast: untouched '+u.id);continue}
    if(!u.defeated)assert.ok(u.knockT>0,'alive in the blast: knocked down '+u.id);
  }
  assert.ok(out.down>=5,'several men down: '+out.down);
  for(const t of out.thrown)assert.ok(t.dx*t.u.x+t.dy*t.u.y>0,'thrown away from the point');
  assert.equal(log.shake.map(s=>s[0]).join(),'D','the regiment hit loses morale once');
  assert.ok(log.knock.every(([,from])=>from.x===0&&from.y===0),'they fall away from the point');
});

test('blast: a man outside the regiments is knocked down and gets up in update()',()=>{
  const {R}=rulesVM(3);
  const crew={id:'crew',kind:'infantry',x:.5,y:0,faction:'dev_hostile'};R.ensure(crew,'infantry');crew.stats.armor=9;   // never wounded: only knocked
  R.blast({id:'e',x:-5,y:0},{x:0,y:0},[crew],{crush:.2,knock:.85,force:0,down:[2,2]});
  assert.equal(crew.knockT,2,'down');
  for(let i=0;i<10;i++)R.update(.25,[],[crew],[],()=>true,()=>false);
  assert.equal(crew.knockT,0,'up again');assert.equal(crew.knockDur,0);
});

test('pierce: the bolt runs through a man, loses force, stops in the next and knocks him down',()=>{
  let killedTotal=0,stopped=0,through2=0,passStop=0;
  for(let seed=1;seed<=40;seed++){
    const {R}=rulesVM(seed);
    const file=[2,2.5,3,3.5,4].map((x,i)=>man('f'+i,x,0)),off=man('off',3,1);
    for(const u of file.concat(off))R.ensure(u,'infantry');
    const out=R.pierce({id:'b',x:0,y:0},{x:0,y:0},1,0,file.concat(off),{len:10});
    assert.equal(off.stats.hp,off.stats.maxHp,'a man off the lane is untouched');
    assert.ok(out.tried<=3,'at most three men');
    const stop=out.stop.along;
    for(const u of file)if(u.x>stop+.01)assert.ok(!u.defeated&&u.stats.hp===u.stats.maxHp,'beyond the stop: untouched');
    if(!out.stop.ground){stopped++;const s=file.find(u=>Math.abs(u.x-stop)<.01);assert.ok(s&&!s.defeated&&s.knockT>0,'stopped in a man: he is knocked down')}
    killedTotal+=out.killed;if(out.killed>=2)through2++;if(out.killed>=1&&!out.stop.ground)passStop++;
  }
  // 12 hp, then x0.6: the first man (8 hp) dies, the next (7.2) mostly lives and stops it, knocked down
  assert.ok(killedTotal/40>.7&&killedTotal/40<2,'about one dead a bolt: '+(killedTotal/40).toFixed(2));
  assert.ok(passStop>10,'through the first man, stopped in the next and knocked down: '+passStop);
  assert.ok(through2>=1,'now and then through two: '+through2);
  assert.ok(stopped>10,'it stops in a man often: '+stopped);
});

test('pierce stepped through the flight meets the same men once (exclude, state)',()=>{
  const {R}=rulesVM(5);
  const file=[2,2.5,3].map((x,i)=>man('s'+i,x,0));for(const u of file)R.ensure(u,'infantry');
  const met=new Set(),state={through:0};let tried=0;
  for(let a=0;a<6;a+=.3){const o=R.pierce({id:'b'},{x:a,y:0},1,0,file,{len:.3,max:3-tried,exclude:met,state,skip:a<.01?.25:0});tried+=o.tried;if(!o.stop.ground)break}
  assert.ok(tried<=3&&met.size===tried,'each man met once: '+tried);
});

// ---------- crew poses ----------
function siegeVM(ctx){
  ctx.window.ConquerUtil={smoothstep:t=>t*t*(3-2*t)};
  vm.runInContext(SRC('assets/siege-engines-model.js'),ctx);
  vm.runInContext(SRC('settlement-siege-engines3d.js'),ctx);
  return ctx.window.ConquerSiegeEngines3D;
}
test('crew poses: winding, the loader carrying and laying in the stone (bolt), fewer men',()=>{
  const SE=siegeVM(vm.createContext({window:{},Math,console}));
  const P=SE.CREW_PLAN.catapult;
  const at=k=>SE.crewAt('catapult',{x:0,y:0,heading:0},k,{reload:8});
  assert.equal(at(.5).map(p=>p.act).join(),'crank,wait,crank','two wind, the loader waits');
  assert.notEqual(at(.5)[0].a,at(.52)[0].a,'the handle turns');
  const carry=at(P.load-.04)[1],place=at(P.load)[1];
  assert.equal(carry.act,'carry');assert.equal(carry.load,'stone');
  assert.equal(place.act,'place');
  assert.equal(SE.crewAt('catapult',{x:0,y:0,heading:0},P.load-.04,{reload:8,ammo:'fire'})[1].load,'fire','the pitch ball');
  assert.equal(SE.crewAt('ballista',{x:0,y:0,heading:0},SE.CREW_PLAN.ballista.load-.03,{reload:5})[1].load,'bolt');
  assert.equal(at(0)[0].act,'hold','loaded and cocked: hands on the handle');
  assert.equal(SE.crewAt('catapult',{x:0,y:0,heading:0},.5,{reload:8,crew:1}).length,1,'one man left');
  const t=SE.crewAt('trebuchet',{x:0,y:0,heading:0},SE.CREW_PLAN.trebuchet.release,{});
  assert.equal(t.length,4);assert.equal(t[3].act,'release','the master pulls the trigger');
  // world frame: turned with the engine
  const turned=SE.crewAt('catapult',{x:5,y:5,heading:Math.PI/2},.5,{reload:8})[0],base=at(.5)[0];
  assert.ok(Math.abs(turned.x-(5-base.y))<1e-9&&Math.abs(turned.y-(5+base.x))<1e-9,'rotated with the heading');
});

// ---------- the module in a VM ----------
function battle({seed=9,engines=[],hostile=20,at={x:12,y:0},friends=[],crewDead=false,mounts=null,loose=null,trebuchets=null,storms=null}={}){
  const realm=[],enemy=[];
  const members=[];for(let i=0;i<hostile;i++)members.push({id:'h'+i,kind:'infantry',faction:'dev_hostile',regimentId:'H',x:at.x+(i%5-2)*.4,y:at.y+Math.floor(i/5)*.4});
  enemy.push(...members);
  const reg={id:'H',side:'dev_hostile',routed:false,members,vx:new Float64Array(hostile),vy:new Float64Array(hostile),get alive(){return members.filter(m=>!m.defeated&&!(m.stats&&m.stats.hp<=0)).length}};
  for(const f of friends)realm.push({id:f.id||'friend',kind:'infantry',x:f.x,y:f.y});
  const ctx=vm.createContext({Math:seeded(seed),console,terrainElevation:()=>0});
  ctx.window={};ctx.window.window=ctx.window;
  ctx.window.ConquerCombat={units:()=>realm,enemy:()=>enemy,spotted:()=>true,observers:()=>[],hostileObservers:()=>[],
    storms:()=>storms||[],hitStorm:(id,o)=>{const st=(storms||[]).find(x=>x.id===id);if(!st||st.burnt)return null;st.wreck=Math.min(1,(st.wreck||0)+(o.wreck||0));st.hits=(st.hits||0)+1;if(st.wreck>=1)st.burnt=true;return st}};
  ctx.window.ConquerFormationGame={engine:()=>({regiments:[reg],get:id=>id==='H'?reg:null}),adoptCrew(){},releaseCrew:u=>{u.released=true},
    knockDown:(u,o)=>{if(u.knockT>0)return false;u.knockT=u.knockDur=o.down;return true},shakeMorale(){},moraleOf:u=>u.regimentId!=null?.8:null,world:{blocked:()=>false}};
  ctx.window.ConquerGore={hit(){},died(){},addArrow(){}};
  if(mounts)ctx.window.ConquerTowerWeapons={mounts:()=>mounts.list};
  if(trebuchets)ctx.window.ConquerTrebuchets={list:()=>trebuchets,crewHit:id=>{const t=trebuchets.find(x=>x.id===id);if(t&&t.crew>0)t.crew--;return t?.crew??0}};
  // men outside regiments (a siege's attackers): replace the regiment
  if(loose){enemy.length=0;members.length=0;enemy.push(...loose)}
  ctx.window.ConquerCombatAnim={hurt(){},knock(){},fall(){},dying:()=>false,TIMING:{IMPACT:.2}};
  siegeVM(ctx);
  vm.runInContext(SRC('settlement-combat-rules.js'),ctx);
  vm.runInContext(SRC('settlement-field-artillery.js'),ctx);
  const A=ctx.window.ConquerFieldArtillery,list=engines.map(o=>A.add(o));
  if(crewDead)for(const e of list)for(const u of e.crew)u.defeated=true;
  return{A,list,realm,enemy,reg,ctx};
}
const sim=(A,seconds,dt=.1)=>{for(let t=0;t<seconds-1e-9;t+=dt)A.tick(dt)};

test('a mangonel swings round to the enemy, shoots and its stones land among them',()=>{
  const {A,list,reg}=battle({engines:[{type:'mangonel',x:0,y:0,heading:Math.PI/2,ammo:'stone'}]});
  sim(A,40);
  const e=list[0],s=A.state().engines[0];
  assert.ok(Math.abs(Math.atan2(Math.sin(e.heading),Math.cos(e.heading)))<.1,'turned to face the enemy: '+e.heading.toFixed(2));
  assert.ok(s.stats.shots>=3&&s.stats.shots<=5,'one stone every ~11 s: '+s.stats.shots);
  assert.ok(s.stats.killed+s.stats.down>0,'it hurts them');assert.equal(s.stats.friendly,0);
  assert.ok(reg.alive<20,'men lost: '+reg.alive);
  assert.ok(A.state().craters>=s.stats.shots-1,'a hole where each stone fell');
  assert.ok(e.crew.every(u=>Math.hypot(u.x-e.x,u.y-e.y)<2.2),'the crew stays at the engine');
});

test('the same shots at x16 (big steps) as at x1',()=>{
  const one=battle({engines:[{type:'mangonel',x:0,y:0,heading:0}]}),fast=battle({engines:[{type:'mangonel',x:0,y:0,heading:0}]});
  sim(one.A,60,.1);sim(fast.A,60,4);
  assert.equal(fast.A.state().engines[0].stats.shots,one.A.state().engines[0].stats.shots,'shots');
});

test('held: a friend within the blast of the aim point, or in a bolt\'s lane; no crew, no shot; out of range',()=>{
  const near=battle({engines:[{type:'mangonel',x:0,y:0,heading:0}],friends:[{x:12,y:.4}]});sim(near.A,30);
  assert.equal(near.A.state().engines[0].stats.shots,0,'friend in the blast');
  const lane=battle({engines:[{type:'ballista',x:0,y:0,heading:0}],friends:[{x:6,y:.3}]});sim(lane.A,30);
  assert.equal(lane.A.state().engines[0].stats.shots,0,'friend in the lane');
  const dead=battle({engines:[{type:'trebuchet',x:-8,y:0,heading:0}],crewDead:true});sim(dead.A,40);
  assert.equal(dead.A.state().engines[0].stats.shots,0,'no crew');
  const out=battle({engines:[{type:'mangonel',x:-30,y:0,heading:0}]});sim(out.A,30);
  assert.equal(out.A.state().engines[0].stats.shots,0,'out of range');
});

test('a ballista bolt runs through the ranks; an incendiary stone leaves a fire that burns',()=>{
  const b=battle({engines:[{type:'ballista',x:0,y:0,heading:0,ammo:'bolt'}]});sim(b.A,30);
  const sb=b.A.state().engines[0].stats;
  assert.ok(sb.shots>=4,'a bolt every ~8 s: '+sb.shots);assert.ok(sb.killed>=2,'bolts kill: '+sb.killed);
  const f=battle({seed:4,engines:[{type:'mangonel',x:0,y:0,heading:0,ammo:'fire'}]});
  let fires=0;for(let t=0;t<30;t+=.1){f.A.tick(.1);fires=Math.max(fires,f.A.state().fires)}
  assert.ok(fires>=1,'a fire on the ground');
  const hurt=f.enemy.filter(u=>u.stats&&u.stats.hp<u.stats.maxHp).length;
  assert.ok(hurt>0,'men hurt by the shot and the fire: '+hurt);
});

// ---------- tower engines ----------
// «verifichiamo adesso il comportamento di mangani e baliste posizionate sulle torri» (22/12/2026): before,
// the tower weapon was a still model; now it is a realm engine read from the towers.
const deck=(engine,o={})=>({list:[{s:{id:o.id||'tw'},engine,place:{x:0,y:0,z:o.z??5,heading:o.heading??0,scale:engine==='catapult'?.82:1}}]});
const raiders=(x,y,n=6)=>Array.from({length:n},(_,i)=>({id:'r'+i,kind:'infantry',faction:'dev_hostile',x:x+(i%3)*.35,y:y+Math.floor(i/3)*.35}));
test('tower mangonel: read from the towers, the deck adds reach, it shoots at a group of attackers',()=>{
  const m=deck('catapult'),{A,enemy}=battle({mounts:m,loose:raiders(19,0)});
  sim(A,30);
  const s=A.state().engines;
  assert.equal(s.length,1);assert.equal(s[0].mount,'tw');assert.equal(s[0].type,'mangonel');
  assert.ok(s[0].stats.shots>=2,'19 U: beyond 16 on the ground, within reach from 5 U up: '+s[0].stats.shots);
  assert.ok(enemy.some(u=>u.stats&&u.stats.hp<u.stats.maxHp||u.knockT>0||u.defeated),'the attackers are hit');
  m.list.length=0;sim(A,1);
  assert.equal(A.state().engines.length,0,'weapon taken off the tower: engine gone');
});
test('tower engines: the outward arc and the dead zone at the wall foot',()=>{
  const behind=battle({mounts:deck('catapult'),loose:raiders(-12,0)});sim(behind.A,25);
  assert.equal(behind.A.state().engines[0].stats.shots,0,'not over the castle (behind the outward arc)');
  const foot=battle({mounts:deck('ballista'),loose:raiders(3,0)});sim(foot.A,25);
  assert.equal(foot.A.state().engines[0].stats.shots,0,'a ballista cannot be laid down at the wall foot (5 U up)');
  const far=battle({mounts:deck('ballista'),loose:raiders(14,0)});sim(far.A,25);
  assert.ok(far.A.state().engines[0].stats.shots>=2,'it shoots further out');
});
test('tower ballista: the bolt flies over a friend below the tower and comes down on the target',()=>{
  const b=battle({mounts:deck('ballista'),loose:raiders(14,0,3),friends:[{id:'wallman',x:2,y:0}]});
  sim(b.A,25);
  const st=b.A.state().engines[0].stats;
  assert.ok(st.shots>=2,'not held by the man under the tower: '+st.shots);
  const w=b.realm.find(u=>u.id==='wallman');assert.ok(!w.stats||w.stats.hp===w.stats.maxHp,'the man under the tower is not hit');
  assert.equal(st.friendly,0);
});

test('siege: corner towers shoot along their curtains (±135°), not back over the castle',()=>{
  // a tower facing NE (heading -45°): men along its north curtain (bearing ~ -170°) are within reach
  const along=battle({mounts:deck('catapult',{heading:-Math.PI/4}),loose:raiders(-11,-1)});sim(along.A,25);
  assert.ok(along.A.state().engines[0].stats.shots>=1,'flanking fire along the curtain');
  const inside=battle({mounts:deck('catapult',{heading:-Math.PI/4}),loose:raiders(-8,8)});sim(inside.A,25);
  assert.equal(inside.A.state().engines[0].stats.shots,0,'not into the castle (behind the tower, SW)');
});
test('counter-battery: tower engines shoot at a siege trebuchet and take its crew down',()=>{
  const trebs=[{id:'tb',x:16,y:0,heading:Math.PI,crew:4}];
  const m=battle({mounts:deck('catapult'),loose:[],trebuchets:trebs});sim(m.A,60);
  const sm=m.A.state().engines[0];
  assert.ok(sm.stats.shots>=3,'stones at the trebuchet: '+sm.stats.shots);assert.ok(sm.target==null||/^treb:/.test(sm.target));
  assert.ok(trebs[0].crew<4,'crewmen down: '+trebs[0].crew);
  const t2=[{id:'tb2',x:15,y:0,heading:Math.PI,crew:4}];
  const b=battle({mounts:deck('ballista'),loose:[],trebuchets:t2});sim(b.A,60);
  assert.ok(b.A.state().engines[0].stats.shots>=4&&t2[0].crew<4,'bolts into the trebuchet: crew '+t2[0].crew);
  const gone=[{id:'tb3',x:15,y:0,heading:Math.PI,crew:0}];
  const c=battle({mounts:deck('ballista'),loose:[],trebuchets:gone});sim(c.A,20);
  assert.equal(c.A.state().engines[0].stats.shots,0,'an abandoned trebuchet is no target');
});

test('defending engines shoot first at the siege engines: a ram before a nearer group of men',()=>{
  // PO 23/12/2026 «le macchine d'assedio in difesa cercano per primi proprio i macchinari d'assedio»
  const storms=[{id:'ram1',kind:'ram',origin:{x:15,y:2},wreck:0}];
  const m=battle({mounts:deck('catapult'),loose:raiders(11,0),storms});
  let firstTarget=null;for(let t=0;t<120&&!storms[0].burnt;t+=.1){m.A.tick(.1);firstTarget??=m.A.state().engines[0].target}
  assert.equal(firstTarget,'storm:ram1','the ram first, though the men are nearer');
  assert.ok(storms[0].burnt&&storms[0].hits>=4,'four stones break the covered ram: '+storms[0].hits);
  sim(m.A,25);
  assert.ok(/^r\d/.test(m.A.state().engines[0].target||'')||m.A.state().engines[0].stats.shots>storms[0].hits,'then the men');
  // a ballista bolt stops in an assault tower and breaks its timbers a little
  const tw=[{id:'at1',kind:'tower',origin:{x:14,y:0},wreck:0}];
  const b=battle({mounts:deck('ballista'),loose:[],storms:tw});sim(b.A,30);
  assert.ok(tw[0].hits>=3&&tw[0].wreck>0&&!tw[0].burnt,'bolts into the tower: '+tw[0].hits+' hits, wreck '+tw[0].wreck.toFixed(2));
  // the hostiles' engines keep shooting at men (the rule is the defenders')
  const h=battle({engines:[{type:'mangonel',side:'dev_hostile',x:0,y:0,heading:0}],storms:[{id:'r2',kind:'ram',origin:{x:12,y:0}}]});
  sim(h.A,15);assert.notEqual(h.A.state().engines[0].target,'storm:r2');
});

test('the trebuchet outranges a ballista on a level-3 tower: an attrition bombardment the towers cannot answer',()=>{
  // PO 23/12/2026 «il trabucco dovrebbe avere una gittata maggiore di una balista su torre h3»
  const ctx=vm.createContext({window:{},Math,console});ctx.window.window=ctx.window;
  siegeVM(ctx);
  vm.runInContext(SRC('settlement-field-artillery.js'),ctx);
  vm.runInContext(SRC('settlement-trebuchets.js'),ctx);
  const FA=ctx.window.ConquerFieldArtillery,TB=ctx.window.ConquerTrebuchets,SEx=ctx.window.ConquerSiegeEngines3D;
  const tower=FA.reachFromTower('ballista',3);
  assert.ok(Math.abs(tower-(SEx.RANGE.ballista+4.87))<1e-6,'ballista reach + the H3 deck: '+tower.toFixed(2));
  assert.ok(TB.RANGE()>=tower+TB.OUTRANGE_U-1e-9&&TB.RANGE()>=SEx.RANGE.trebuchet,'trebuchet '+TB.RANGE().toFixed(1)+' U beyond '+tower.toFixed(1));
  // a tower ballista (deck 4.87 U up) cannot reach a trebuchet set beyond its reach; nearer, it can
  const t1=[{id:'far',x:tower+1.5,y:0,heading:Math.PI,crew:4}];
  const far=battle({mounts:deck('ballista',{z:4.87}),loose:[],trebuchets:t1});sim(far.A,30);
  assert.equal(far.A.state().engines[0].stats.shots,0,'out of the ballista\'s reach');
  const t2=[{id:'near',x:tower-3,y:0,heading:Math.PI,crew:4}];
  const near=battle({mounts:deck('ballista',{z:4.87}),loose:[],trebuchets:t2});sim(near.A,30);
  assert.ok(near.A.state().engines[0].stats.shots>=2,'within it');
});

test('clear(): engines, shots and effects gone, the crews released',()=>{
  const {A,list}=battle({engines:[{type:'mangonel',x:0,y:0,heading:0,ammo:'fire'}]});
  sim(A,12);
  const crew=list[0].crew;A.clear();
  const s=A.state();
  assert.equal(s.engines.length,0);assert.equal(s.shots+s.fires+s.dusts+s.craters,0);
  assert.ok(crew.every(u=>u.released),'crews handed back');
});

done();
