'use strict';
// Formation Engine — one morale per regiment and the push of the line (decision 16/12/2026).
// Morale: a single value per regiment, drained by its own wounds and dead, by losing the push and
// by contact on its flank or rear; it recovers out of contact up to what the losses allow. The men
// keep no morale of their own and never rout alone. Push: two regiments in contact shove; the
// stronger advances, the weaker gives ground facing the enemy, each pair at its own pace, so the
// line bends instead of standing still. A deterministic stand-in plays the rules: contact under
// 0.75 U and 1-hp blows at a fixed rate, biased against the `weak` regiments.
const {F,makeWorld,spawnRegiment,run,harness,assert,near}=require('./combat-formation-fixture.cjs');
const {test,done}=harness('combat-formation-push');
const M=F.MORALE,P=F.PUSH;

function melee(e,{seed=9,rate=.01,weak=[],pWeak=.85}={}){
  const rng=F.makeRng(seed);let k=0;const isWeak=new Set(weak);
  return()=>{
    if(++k%2)return;
    const all=[];for(const r of e.regiments)for(const m of r.members)if(!m.defeated){m.engaged=false;all.push([r,m])}
    for(let a=0;a<all.length;a++)for(let b=a+1;b<all.length;b++){
      const [ra,ma]=all[a],[rb,mb]=all[b];if(ra.side===rb.side||ra.routed||rb.routed)continue;
      if(Math.hypot(ma.x-mb.x,ma.y-mb.y)>=.75)continue;
      ma.engaged=mb.engaged=true;
      if(rng()>=rate)continue;
      const wa=isWeak.has(ra.id),wb=isWeak.has(rb.id);
      const pA=wa===wb?.5:wa?pWeak:1-pWeak;
      const v=rng()<pA?ma:mb;v.stats.hp-=1;if(v.stats.hp<=0)v.defeated=true;
    }
  };
}
// two blocks face to face, fronts 0.7 U apart (in contact from the first tick)
function faceOff(e,{a='a',b='b',y=0,n=30,frontage=10}={}){
  return[spawnRegiment(e,{id:a,n,frontage,x:0,y,heading:0}),spawnRegiment(e,{id:b,n,frontage,x:.7,y,heading:Math.PI,side:'enemy'})];
}
const minGap=(A,B)=>{let d=Infinity;for(const p of A.members)if(!p.defeated)for(const q of B.members)if(!q.defeated)d=Math.min(d,Math.hypot(p.x-q.x,p.y-q.y));return d};

test('one morale per regiment: its wounds and dead drain it, the men keep their own stats untouched',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1});const a=spawnRegiment(e,{id:'a',n:20,frontage:10});
  run(e,.5);assert.equal(e.state('a').morale,1);
  a.members.slice(0,5).forEach(m=>{m.stats.hp-=4});                     // 20 hp of wounds
  a.members.slice(5,7).forEach(m=>{m.stats.hp=0;m.defeated=true});      // 2 dead (16 hp)
  run(e,.3);
  const want=1-(M.HP_DRAIN*36/160+M.DEATH_DRAIN*2/20)*F.FORM.block.WEAR;   // in block
  near(e.state('a').morale,want,.02,'regiment morale');
  assert.ok(a.members.every(m=>m.stats.brain===150&&!m.routing),'no personal morale is read or written');
});
test('out of contact the regiment recovers, never above what its losses allow',()=>{
  const e=F.createEngine({world:makeWorld(),seed:1});const a=spawnRegiment(e,{id:'a',n:20,frontage:10});
  run(e,.3);a.members.slice(0,4).forEach(m=>{m.stats.hp=0;m.defeated=true});
  run(e,.3);const low=e.state('a').morale;assert.ok(low<.8,'drained: '+low);
  run(e,90);
  const cap=1-M.LOSS_CAP*4/20;
  near(e.state('a').morale,cap,.01,'recovered up to the cap');
});
test('rout comes from the regiment value; rally sets it back without writing the men’s stats',()=>{
  const world=makeWorld();world.rallyDelay=6;world.rallyDistance=16;
  const e=F.createEngine({world,seed:3});
  const a=spawnRegiment(e,{id:'a',n:30,frontage:10,x:0,y:0});
  spawnRegiment(e,{id:'foe',n:20,frontage:10,x:6,y:0,heading:Math.PI,side:'enemy'});
  run(e,.3);
  e.shakeMorale('a',1-M.ROUT+.01);
  let routedAt=-1,ralliedAt=-1;
  run(e,60,{onTick:t=>{const s=e.state('a');if(routedAt<0&&s.routed)routedAt=t;if(routedAt>=0&&ralliedAt<0&&!s.routed)ralliedAt=t},until:()=>ralliedAt>=0});
  assert.ok(routedAt>=0&&routedAt<10,'routed at once: '+routedAt);
  assert.ok(ralliedAt>routedAt,'rallied');
  near(e.state('a').morale,M.RALLY,.02,'rally morale');
  assert.ok(a.members.every(m=>m.stats.brain===150&&!m.routing),'the men’s stats were never touched');
});
test('two equal lines: the line barely drifts, nobody faster than running pace',()=>{
  const e=F.createEngine({world:makeWorld(),seed:5});const [A,B]=faceOff(e);
  const rules=melee(e,{rate:.01});const a0=e.state('a').x,b0=e.state('b').x;
  const m=run(e,40,{onTick:rules});
  assert.ok(Math.abs(e.state('a').x-a0)<1.2&&Math.abs(e.state('b').x-b0)<1.2,'drift '+(e.state('a').x-a0).toFixed(2)+' / '+(e.state('b').x-b0).toFixed(2));
  assert.ok(m.maxStepRatio<=1.01,'step ratio '+m.maxStepRatio);
  assert.ok(minGap(A,B)<1,'still in contact');
});
test('the stronger regiment pushes; the weaker gives ground facing the enemy and loses more morale',()=>{
  const e=F.createEngine({world:makeWorld(),seed:5});const [A,B]=faceOff(e);
  const rules=melee(e,{rate:.012,weak:['b']});const a0=e.state('a').x,b0=e.state('b').x,h0=e.state('b').heading;
  let maxTurn=0;
  const m=run(e,30,{onTick:()=>{rules();maxTurn=Math.max(maxTurn,Math.abs(F.angDiff(h0,e.state('b').heading)))}});
  const da=e.state('a').x-a0,db=e.state('b').x-b0;
  assert.ok(da>.8&&db>.8,'a advanced '+da.toFixed(2)+', b gave ground '+db.toFixed(2));
  assert.ok(maxTurn<.05,'the losing line keeps facing the enemy: '+maxTurn);
  assert.ok(minGap(A,B)<1,'contact kept while giving ground: '+minGap(A,B).toFixed(2));
  assert.ok(m.maxStepRatio<=1.01,'step ratio '+m.maxStepRatio);
  assert.ok(e.state('b').morale<e.state('a').morale-.05,'morale '+e.state('a').morale.toFixed(2)+' vs '+e.state('b').morale.toFixed(2));
  assert.ok(e.state('b').pressure<-P.DEADBAND&&e.state('a').pressure>P.DEADBAND,'pressure '+e.state('a').pressure.toFixed(2)+' / '+e.state('b').pressure.toFixed(2));
});
test('each regiment its own way: two pairs side by side with opposite odds bend the line',()=>{
  const e=F.createEngine({world:makeWorld(),seed:7});
  faceOff(e,{a:'a1',b:'b1',y:0});faceOff(e,{a:'a2',b:'b2',y:9});
  const rules=melee(e,{rate:.012,weak:['b1','a2']});
  const x0=id=>e.state(id).x,s0={a1:x0('a1'),a2:x0('a2'),b1:x0('b1'),b2:x0('b2')};
  run(e,30,{onTick:rules});
  const d=id=>e.state(id).x-s0[id];
  assert.ok(d('a1')>.3&&d('b1')>.3,'pair 1 moves east: '+d('a1').toFixed(2)+' '+d('b1').toFixed(2));
  assert.ok(d('a2')<-.3&&d('b2')<-.3,'pair 2 moves west: '+d('a2').toFixed(2)+' '+d('b2').toFixed(2));
  assert.ok(d('a1')-d('a2')>1,'the line bends: '+(d('a1')-d('a2')).toFixed(2)+' U between the two pairs');
});
test('a losing line with a wall at its back cannot give ground: neither side moves',()=>{
  // b's rear rank stands at x 0.7+1.4; the wall starts just behind it
  const e=F.createEngine({world:makeWorld({boxes:[{x0:2.45,y0:-8,x1:4,y1:8}]}),seed:5});faceOff(e);
  const rules=melee(e,{rate:.012,weak:['b']});const a0=e.state('a').x,b0=e.state('b').x;
  run(e,20,{onTick:rules});
  assert.ok(Math.abs(e.state('a').x-a0)<.15&&Math.abs(e.state('b').x-b0)<.15,'moved '+(e.state('a').x-a0).toFixed(2)+' / '+(e.state('b').x-b0).toFixed(2));
});
test('no push without contact, and none while a regiment is under orders',()=>{
  const e=F.createEngine({world:makeWorld(),seed:5});
  spawnRegiment(e,{id:'a',n:20,frontage:10,x:0,y:0});spawnRegiment(e,{id:'b',n:20,frontage:10,x:6,y:0,heading:Math.PI,side:'enemy'});
  const rules=melee(e,{rate:.012,weak:['b']});
  run(e,5,{onTick:rules});
  near(e.state('a').x,0,.01,'a idle');near(e.state('b').x,6,.01,'b idle');
  assert.equal(e.state('a').pressure,0);
});
done();
