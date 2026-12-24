'use strict';
// The three levels of the battle AI (D-BATTLE-AI-3-261223): the unit (formation-ai.js), the commanded
// group (formation-group.js), the strategist (formation-strategist.js), over the pure Formation Engine;
// then two short battles against the AI as it was (level 0) in the real Combat Engine and rules
// (qa/battle-ai-arena.cjs, which measures many more).
const path=require('node:path');
const {F,makeWorld,spawnRegiment,harness,assert}=require('./combat-formation-fixture.cjs');
const src=f=>require(path.join(__dirname,'..','src','combat-formation',f));
const A=src('formation-ai.js'),G=src('formation-group.js'),S=src('formation-strategist.js'),K=src('formation-commander.js');
const {test,done}=harness('combat-formation-strategist');

const BIG={x0:-150,y0:-150,x1:150,y1:150};
function setup(level=3,range=15){
  const world=makeWorld({bounds:BIG,cell:1}),e=F.createEngine({world,seed:5}),ai=A.createBattleAI(e,{archerRange:()=>range});
  const groups=G.createGroups(e,ai),k=K.createCommander(e,ai,{groups});
  world.canRally=r=>ai.canRally(r);world.canRout=r=>k.canRout(r);
  ai.setLevel('blue',level);ai.setLevel('red',level);
  // the rules' part of a melee, as much as the orders need: men within reach of an enemy are engaged
  const contact=()=>{for(const r of e.regiments)for(const m of r.members){m.engaged=false;if(m.defeated)continue;for(const o of e.regiments){if(o.side===r.side||Math.hypot(o.centreX()-r.centreX(),o.centreY()-r.centreY())>14)continue;if(o.members.some(f=>!f.defeated&&(f.x-m.x)**2+(f.y-m.y)**2<1.1)){m.engaged=true;break}}}};
  let n=0;const step=(s,until)=>{for(let t=0,N=Math.round(s/.05);t<N;t++){if(n++%4===0)contact();e.tick(.05);ai.tick(.05);groups.tick(.05);k.tick(.05);if(until&&until())return(t+1)*.05}return s};
  return{e,ai,groups,k,step};
}
const cx=r=>r.centreX(),cy=r=>r.centreY();
const foot=(e,id,side,x,y,o={})=>spawnRegiment(e,{id,n:o.n||15,x,y,heading:side==='blue'?0:Math.PI,frontage:o.f||5,side,unitClass:o.cls||'infantry'});
const horse=(e,id,side,x,y)=>foot(e,id,side,x,y,{n:8,f:4,cls:'cavalry'});
const pikes=r=>{r.brace=1;return r};

// ---- level 1: the unit -----------------------------------------------------------------------------
test('unit: cavalry on its own never charges a pike front nobody has pinned; on the player\'s order it does',()=>{
  for(const [level,order,expected] of [[1,false,false],[0,false,true],[1,true,true]]){
    const {e,ai,step}=setup(level);const h=horse(e,'H','blue',0,0);pikes(foot(e,'P','red',16,0));
    ai.setStance('P','hold');
    if(order)ai.attack(['H'],'P');else ai.setStance('H','aggressive');
    let charged=false;step(12,()=>{for(const ev of e.events)if(ev.type==='impact'&&ev.id==='H'&&ev.side==='front')charged=true;return charged});
    assert.equal(charged,expected,'level '+level+(order?' ordered':'')+': '+h.id+' front impact '+charged);
  }
});
test('unit: it does not walk past a fresh enemy to get at the bows behind him',()=>{
  const {e,ai,step}=setup(1);foot(e,'A','blue',0,0);foot(e,'P','red',16,2);foot(e,'Q','red',21,-1,{n:12,f:6,cls:'archer'});
  ai.setStance('P','hold');ai.setStance('Q','hold');ai.setStance('A','aggressive');step(1.5);
  assert.equal(ai.info('A').targetId,'P');
  // the same bows with that enemy busy elsewhere: now it goes for them or for his flank, never stuck
  foot(e,'B','blue',13.5,4.5);step(8);assert.ok(['charge','flank','melee','approach'].includes(ai.info('A').phase),ai.info('A').phase);
});
test('unit: pikes on the march stop and face the cavalry that rides at them',()=>{
  const {e,ai,step}=setup(1);const p=pikes(foot(e,'P','blue',0,0));foot(e,'T','red',40,0);horse(e,'H','red',14,16);
  ai.setStance('P','aggressive');ai.setStance('T','hold');ai.attack(['H'],'P',{charge:true});
  let braced=false;step(6,()=>{const i=ai.info('P');braced=braced||i.phase==='brace';return braced});
  assert.ok(braced,'phase '+ai.info('P').phase);
  step(1.5);assert.ok(!p.charging,'does not charge into them');
});
test('unit: outmatched, a regiment of the AI gives ground to its own; the player\'s never does, nor one told to stand',()=>{
  const run=(mode)=>{
    const {e,ai,step}=setup(1);const w=foot(e,'W','blue',0,0,{n:10});foot(e,'M','blue',-16,0,{n:20});
    for(let i=0;i<3;i++)foot(e,'R'+i,'red',9,(i-1)*5,{n:20});
    for(const r of e.regiments)if(r.side==='red')ai.setStance(r.id,'hold');
    if(mode!=='player')ai.setDoctrine('blue','defend');else ai.setStance(['W','M'],'defensive');
    if(mode==='stand')ai.command('W',{standFast:true});
    const x=cx(w);step(6);return cx(w)-x;
  };
  assert.ok(run('ai')<-2,'gives ground ('+run('ai').toFixed(1)+')');
  assert.ok(Math.abs(run('player'))<1,'the player\'s holds');
  assert.ok(Math.abs(run('stand'))<1,'told to stand, it stands (the keep of a siege)');
});
test('unit: level 0 is the AI as it was: nearest target, no groups',()=>{
  const {e,ai,groups,k,step}=setup(0);
  for(let i=0;i<4;i++){foot(e,'b'+i,'blue',0,i*6-9);foot(e,'r'+i,'red',36,i*6-9)}
  ai.setDoctrine('blue','commander');k.configure('blue',{doctrine:'auto'});step(3);
  assert.equal(groups.list('blue').length,0);assert.equal(ai.info('b0').stance,'aggressive');
});

// ---- level 2: the commanded group ------------------------------------------------------------------
function army(e){
  for(let i=0;i<3;i++)foot(e,'F'+i,'blue',0+i*2,i*6-6);
  foot(e,'B','blue',-7,0,{n:12,f:6,cls:'archer'});horse(e,'H','blue',-4,14);
  for(let i=0;i<3;i++)foot(e,'r'+i,'red',45,i*5-5);
  return['F0','F1','F2','B','H'];
}
test('group: the foot dresses its line out of bow shot, then goes in together; the horse waits outside the flank',()=>{
  const {e,ai,groups,step}=setup(2);const ids=army(e);
  for(let i=0;i<3;i++)ai.setStance('r'+i,'hold');
  groups.assign('g',{side:'blue',ids,mission:{type:'assault',at:{x:45,y:0}}});
  const seen=[],F_=['F0','F1','F2'].map(id=>e.get(id));
  let dress=null,hit=null;
  step(70,()=>{const s=groups.get('g').state;if(seen[seen.length-1]!==s)seen.push(s);if(s==='advance'&&!dress)dress=F_.map(r=>r.ax);if(s==='clash'&&!hit)hit={x:F_.map(r=>r.ax),horse:{x:cx(e.get('H')),y:cy(e.get('H'))}};return!!hit});
  assert.deepEqual(seen.slice(0,4),['march','dress','advance','clash'],seen.join(' '));
  assert.ok(Math.max(...dress)-Math.min(...dress)<2.5,'one line '+dress.map(x=>x.toFixed(1)));
  assert.ok(45-Math.max(...dress)>14.5,'dressed out of bow shot');
  assert.ok(Math.max(...hit.x)-Math.min(...hit.x)<3,'in together '+hit.x.map(x=>x.toFixed(1)));
  assert.ok(Math.abs(hit.horse.y)>9,'the horse is outside the line ('+hit.horse.y.toFixed(1)+')');
});
test('group: each enemy gets somebody, and the horse takes a pinned one in the flank or the rear',()=>{
  const {e,ai,groups,step}=setup(2);const ids=army(e);
  for(let i=0;i<3;i++)ai.setStance('r'+i,'hold');
  groups.assign('g',{side:'blue',ids,mission:{type:'assault',at:{x:45,y:0}}});
  let spread=0,side=null;
  step(110,()=>{
    if(groups.get('g')?.state==='clash')spread=Math.max(spread,new Set(['F0','F1','F2'].map(id=>ai.records.get(id).markId).filter(x=>x!=null)).size);
    for(const ev of e.events)if(ev.type==='impact'&&ev.id==='H')side=side||ev.side;
    return side!=null;
  });
  assert.ok(spread>=2,'targets of the foot: '+spread);
  assert.ok(side==='flank'||side==='rear','the horse struck: '+side);
});
test('group: attacked while it walks up, it receives them standing instead of meeting them tired',()=>{
  const {e,ai,groups,step}=setup(2);const ids=army(e);
  for(let i=0;i<3;i++)ai.setStance('r'+i,'aggressive');ai.setObjective('red',{x:0,y:0});
  groups.assign('g',{side:'blue',ids,mission:{type:'assault',at:{x:45,y:0}}});
  let received=false;step(30,()=>{received=received||groups.get('g').state==='receive';return received});
  assert.ok(received,'state '+groups.get('g').state);
});
test('player: several regiments sent at one enemy go as a group; a new order takes a regiment out of it',()=>{
  const {e,ai,groups,step}=setup(3);const ids=army(e);
  for(let i=0;i<3;i++)ai.setStance('r'+i,'hold');
  ai.setStance(ids,'defensive');
  assert.equal(groups.attack(ids,'r1'),5);
  assert.equal(groups.list('blue')[0].target,'r1');
  step(4);
  assert.ok(cx(e.get('F1'))>2,'they walk ('+cx(e.get('F1')).toFixed(1)+')');
  assert.equal(ai.info('F1').stance,'defensive','the panel still shows the stance the player chose');
  // the player takes F0 back
  ai.manualMove(['F0']);e.orderMove('F0',{x:-20,y:-20});step(9);
  assert.ok(!groups.list('blue')[0].ids.includes('F0'));assert.ok(cy(e.get('F0'))<-7);
  ai.setStance('F2','hold');step(1);const x=cx(e.get('F2'));step(4);
  assert.ok(Math.abs(cx(e.get('F2'))-x)<.6,'held where the player stopped it');assert.equal(ai.info('F2').stance,'hold');
  // the others never go for an enemy he did not point at
  let other=false;step(25,()=>{for(const id of ['F1','H']){const m=ai.records.get(id).markId;if(m!=null&&m!=='r1')other=true}return other});
  assert.ok(!other,'only the enemy he pointed at');
  // the enemy breaks: the order is over, each has its own stance again
  e.rout('r1','test');step(2);
  assert.equal(groups.list('blue').length,0);assert.equal(ai.records.get('B').stance,'defensive');assert.equal(ai.records.get('B').kept,null);
});
test('player: his group is not commanded by a general of his side',()=>{
  const {e,ai,groups,k,step}=setup(3);const ids=army(e);foot(e,'X','blue',-4,-14);foot(e,'Y','blue',-4,-20);
  for(let i=0;i<3;i++)ai.setStance('r'+i,'hold');
  ai.setDoctrine('blue','commander');k.configure('blue',{doctrine:'defense_depth'});step(2);
  groups.attack(['F0','F1'],'r0');step(6);
  const mine=groups.list('blue').find(g=>g.owner==='player');
  assert.deepEqual(mine.ids.slice().sort(),['F0','F1']);
  for(const g of groups.list('blue'))if(g.owner!=='player')assert.ok(!g.ids.includes('F0')&&!g.ids.includes('F1'),g.id);
  assert.ok(cx(e.get('F1'))>3,'and it attacks');
});

// ---- level 3: the strategist -----------------------------------------------------------------------
const unit=(own,x,y,o={})=>({own,id:'',x,y,h:own?0:Math.PI,w:3,d:2,men:15,men0:15,q:1,heart:1,breath:150,cls:'infantry',brace:0,levy:false,reach:0,role:'hold',...o});
test('forecast: even is even, two beat one, horse in the flank of a pinned enemy decides, bows wear out who stands',()=>{
  const f=S.forecast,near=(v,a,b,m)=>assert.ok(v>=a&&v<=b,m+' '+v.toFixed(2));
  near(f([unit(true,0,0),unit(false,40,0)]).end,-.001,.001,'nobody moves');
  near(f([unit(true,0,0,{role:'attack'}),unit(false,6,0)]).end,-.12,.12,'one on one');
  near(f([unit(true,0,-2,{role:'attack'}),unit(true,0,2,{role:'attack'}),unit(false,6,0)]).end,.4,1,'two on one');
  near(f([unit(true,0,0,{role:'attack'}),unit(true,-2,10,{cls:'cavalry',men:8,men0:8,role:'strike'}),unit(false,6,0)]).end,.4,1,'with horse');
  near(f([unit(true,0,0,{cls:'archer',men:12,men0:12,reach:14.5,role:'shoot'}),unit(false,13,0)]).end,.3,.9,'bows');
  const L=[unit(true,0,0,{role:'attack'}),unit(true,0,5,{role:'attack'}),unit(false,20,0),unit(false,20,5)];
  assert.deepEqual(f(L),f(L),'deterministic');
});
function field(o={}){
  const s=setup(3,o.range),{e,ai,k}=s;
  for(let i=0;i<4;i++)foot(e,'F'+i,'blue',0,i*5-7.5);
  if(o.bows!==false)for(let i=0;i<2;i++)foot(e,'B'+i,'blue',-6,i*8-4,{n:12,f:6,cls:'archer'});
  horse(e,'H0','blue',-4,16);horse(e,'H1','blue',-4,-16);
  for(let i=0;i<(o.foes||4);i++)foot(e,'r'+i,'red',o.x||34,i*5-7.5);
  // an even fight: they have the same bows and horse
  if(o.even){for(let i=0;i<2;i++){foot(e,'q'+i,'red',40,i*8-4,{n:12,f:6,cls:'archer'});horse(e,'k'+i,'red',38,i?16:-16);ai.setStance('k'+i,'hold')}for(let i=0;i<4;i++)ai.setStance('r'+i,'hold')}
  ai.setDoctrine('blue','commander');k.configure('blue',{doctrine:'auto',options:o.options});return s;
}
test('strategist: knows only what its side has seen: a hidden army changes nothing until it is in sight',()=>{
  const plans=hidden=>{const {e,ai,k,step}=field();for(let i=0;i<4;i++)ai.setStance('r'+i,'hold');
    if(hidden)for(let i=0;i<5;i++){foot(e,'h'+i,'red',70,60+i*6);ai.setStance('h'+i,'hold')}
    step(6);return{log:k.strategist.log.map(l=>l.text),x:e.regiments.filter(r=>r.side==='blue').map(r=>+cx(r).toFixed(3)),known:k.known('blue').map(x=>x.id)}};
  const a=plans(false),b=plans(true);
  assert.deepEqual(b.known,['r0','r1','r2','r3']);assert.deepEqual(b.log,a.log);assert.deepEqual(b.x,a.x);
});
test('strategist: with bows against an enemy who stands it shoots first; with a stronger enemy coming it stands',()=>{
  const {k,step}=field({even:true});step(8);
  assert.equal(k.info('blue').strategy.plan,'shoot',JSON.stringify(k.info('blue').strategy));
  const t=field({foes:7,bows:false,x:40});for(let i=0;i<7;i++)t.ai.setStance('r'+i,'aggressive');t.ai.setObjective('red',{x:0,y:0});t.step(9);
  assert.equal(t.k.info('blue').strategy.plan,'stand',JSON.stringify(t.k.info('blue').strategy));
});
test('strategist: when a storm cuts the bows short he does not count on shooting first',()=>{
  const good=field({even:true,range:13}),bad=field({even:true,range:11});
  assert.ok(good.groups.canFire());assert.ok(!bad.groups.canFire());
  good.step(8);bad.step(8);
  assert.ok('shoot' in good.k.info('blue').strategy.values,JSON.stringify(good.k.info('blue').strategy));
  assert.ok(!('shoot' in bad.k.info('blue').strategy.values),JSON.stringify(bad.k.info('blue').strategy));
});
test('strategist: told only to defend (patience Infinity) it does not leave its ground for an even fight',()=>{
  const {e,ai,k,step}=field({bows:false,options:{patience:Infinity}});for(let i=0;i<4;i++)ai.setStance('r'+i,'hold');
  const x=cx(e.get('F1'));step(45);
  assert.equal(k.info('blue').strategy.plan,'stand');assert.ok(Math.abs(cx(e.get('F1'))-x)<3,(cx(e.get('F1'))-x).toFixed(1));
});
test('strategist: an army of bows alone goes and shoots at an enemy who stands (it used to wait for ever)',()=>{
  const {e,ai,k,step}=setup(3);for(let i=0;i<4;i++)foot(e,'B'+i,'blue',0,i*8-12,{n:12,f:6,cls:'archer'});
  for(let i=0;i<3;i++){foot(e,'r'+i,'red',36,i*5-5);ai.setStance('r'+i,'hold')}
  ai.setDoctrine('blue','commander');k.configure('blue',{doctrine:'auto'});
  let shooting=0;step(70,()=>{shooting=[0,1,2,3].filter(i=>ai.info('B'+i).phase==='shoot').length;return shooting>=3});
  assert.ok(shooting>=3,'shooting '+shooting+' '+JSON.stringify(k.info('blue').strategy));
});
test('strategist: a regiment the player takes over is his; the general goes on with the others',()=>{
  const {e,ai,k,groups,step}=field();for(let i=0;i<4;i++)ai.setStance('r'+i,'hold');step(3);
  ai.setStance('F0','hold');e.orderStop('F0');step(1);const x=cx(e.get('F0'));step(8);
  assert.ok(Math.abs(cx(e.get('F0'))-x)<.6);assert.equal(ai.info('F0').stance,'hold');
  assert.ok(groups.list('blue').some(g=>g.ids.includes('F2')));
  assert.ok(!groups.list('blue').some(g=>g.ids.includes('F0')),'and nobody keeps a place for it in the line');
});
test('strategist: the same battle gives the same decisions',()=>{
  const go=()=>{const {e,ai,k,step}=field();for(let i=0;i<4;i++)ai.setStance('r'+i,'aggressive');ai.setObjective('red',{x:0,y:0});step(25);return JSON.stringify([k.strategist.log,e.regiments.map(r=>[r.id,cx(r),cy(r),r.morale])])};
  assert.equal(go(),go());
});
test('strategist: at 50% lost the whole army withdraws, also with a plan half thought: no group calls it back',()=>{
  const {e,ai,k,groups,step}=field({even:true});step(6);
  // half the army falls while he is thinking (a round takes most of the time between two looks)
  const own=e.regiments.filter(r=>r.side==='blue');for(const r of own){let n=Math.ceil(r.alive*.52);for(const m of r.members){if(n<=0)break;if(!m.defeated){m.defeated=true;n--}}}
  step(1.5);assert.ok(k.info('blue').withdrawing,k.info('blue').plan);
  const left=own.filter(r=>!r.routed&&r.alive>0),x=new Map(left.map(r=>[r.id,cx(r)]));
  let called=0;step(15,()=>{called+=groups.list('blue').length;return false});
  assert.equal(called,0,'no general group after the withdrawal');
  for(const r of left)if(!r.routed){assert.equal(ai.info(r.id).stance,'elusive',r.id);assert.ok(cx(r)<x.get(r.id)-6,r.id+' '+x.get(r.id).toFixed(1)+' -> '+cx(r).toFixed(1))}
});
test('strategist: switched off, his groups are over and nobody commands the army',()=>{
  const {ai,k,groups,step}=field({even:true});step(5);assert.ok(groups.list('blue').length>0);
  ai.setDoctrine('blue',null);let n=0;step(.2);step(8,()=>{n+=groups.list('blue').length;return false});
  assert.equal(n,0);for(const id of ['F0','B0','H0'])assert.equal(ai.records.get(id).markId??null,null,id);
  assert.equal(k.info('blue').strategy?.plan??null,null);
});
test('player: a regiment of his group that broke rallies with the stance he gave it, and out of the group',()=>{
  const {e,ai,groups,step}=setup(3);const ids=army(e);for(let i=0;i<3;i++)ai.setStance('r'+i,'hold');ai.setStance(ids,'hold');
  groups.attack(ids,'r1');step(3);
  e.rout('F1','test');step(.6);e.rout('r1','test');step(1.2);
  assert.equal(groups.list('blue').length,0);const a=ai.records.get('F1');
  assert.ok(e.get('F1').routed,'still running');assert.equal(a.held,false);assert.equal(a.kept,null);assert.equal(a.stance,'hold');assert.equal(a.markId??null,null);
});
test('cost: two strategists with their groups over 28 regiments stay under 1.5 ms per tick',()=>{
  const {e,ai,k,groups}=setup(3);const cls=i=>i%5===0?'cavalry':i%4===0?'archer':'infantry';
  for(let i=0;i<14;i++){foot(e,'b'+i,'blue',0,i*8-52,{n:16,f:8,cls:cls(i)});foot(e,'r'+i,'red',40,i*8-52,{n:16,f:8,cls:cls(i)})}
  for(const s of ['blue','red']){ai.setDoctrine(s,'commander');k.configure(s,{doctrine:'auto'})}
  for(let i=0;i<20;i++){e.tick(.05);ai.tick(.05);groups.tick(.05);k.tick(.05)}
  // processor time of the two of them alone, over 100 s of decisions: what else runs on the machine does
  // not count
  const n=2000,c=process.cpuUsage();for(let i=0;i<n;i++){groups.tick(.05);k.tick(.05)}
  const u=process.cpuUsage(c),ms=(u.user+u.system)/1000/n;
  console.log('  two strategists + groups: '+ms.toFixed(3)+' ms of processor per tick');
  assert.ok(ms<1.5,ms.toFixed(3)+' ms/tick');
});

// ---- the measure: against the AI as it was, in the real engine and rules ------------------------------
test('battle: the same small army, both sides, beats the AI of before when that attacks and when it holds',()=>{
  const {loadGame,battle}=require('./battle-ai-arena.cjs'),W=loadGame();
  const mirror=battle(W,{army:'small',seed:1,seconds:120,left:'3:auto',right:'0:center_wings'});
  assert.equal(mirror.winner,'left',JSON.stringify(mirror));
  const wall=battle(W,{army:'small',seed:1,seconds:200,left:'0:defense_depth',right:'3:auto'});
  assert.ok(wall.right_s>wall.left_s,JSON.stringify(wall));
});
done();
