'use strict';
// How siege engines come up to the walls (D-SIEGE-MOAT-261224): a moat holds rams and assault towers until
// the men have filled it, ladders are carried across slowly, a mantlet covers from arrows whoever stands
// behind it, and an open gate is not battered. Same two-ring castle as qa/combat-sectors-regression.cjs,
// whose set-up is read from that file, plus the moats of settlement-crossings.js.
const fs=require('node:fs');
const sectors=fs.readFileSync(__dirname+'/combat-sectors-regression.cjs','utf8').replace(/\r\n/g,'\n');
const start=sectors.indexOf("\ntest('with the gates open"),end=sectors.lastIndexOf('\nconsole.log(');
if(start<0||end<start)throw Error('combat-sectors-regression.cjs changed shape: set-up not found');
const setUp=sectors.slice(0,start).replace("\nlet passed=0,","\nrun(fs.readFileSync(__dirname+'/../src/settlement-crossings.js','utf8'));\nlet passed=0,");
new Function('require','__dirname',setUp+String.raw`
// The outer north wall lies along y=80, its gate faces north; the moat runs in front of it, outer bank at y=77.6.
const moatN=(variant='dry')=>({id:'moat',type:'moat',variant,a:{x:70,y:78.35},b:{x:130,y:78.35},width:1.5,length:60,groundZ:0,fills:[]});
const men=(n,kind='infantry',y=74,id='m')=>Array.from({length:n},(_,i)=>A(id+i,kind,97+(i%7)*.9,y-Math.floor(i/7)*.8));
const siege=(enemy,extra=[],closed=['go','gi'],units=[])=>{reset(units,enemy,closed);sandbox.qaExtra=extra;run('State.structures.push(...qaExtra);invalidateNavigation(true);window.ConquerCombat.invalidateArchers();window.ConquerWallWalk.invalidate()')};
const ramAt=id=>run("window.ConquerCombat.addRamStorm(State.structures.find(s=>s.id==='"+id+"'),'covered')");
const hold=s=>run("State.combat.storms.find(s=>s.id==='"+s.id+"')");
test('an open gate is not battered: the men of the ram go in',()=>{
  siege(men(8),[],[]);const s=ramAt('go');tick(250);
  assert.equal(s.blows||0,0,'no blow on an open door');
  const inside=run('State.combat.enemy').filter(e=>e.y>80.5).length;
  assert.equal(inside,8,'they went in: '+inside);
});
test('a gate shut in front of them stops the men, who bring a ram again',()=>{
  siege(men(8),[],[]);ramAt('go');tick(5);run("window.ConquerSiege.setGateClosed('go',true)");tick(300);
  assert.ok(run('State.combat.enemy').every(e=>e.y<80),'nobody walks through the closed door');
  tick(150);
  assert.ok(run('State.combat.storms').some(s=>s.kind==='ram'&&s.blows>0),'battered once it is shut');
});
test('a man on his way through an open gate stops when it is shut',()=>{
  siege([A('w','infantry',100,70)],[],['gi']);for(let i=0;i<200&&E('w').y<77;i++)tick(1);
  assert.ok(E('w').y>=77&&E('w').y<79,'near the gate: '+E('w').y.toFixed(1));
  run("window.ConquerSiege.setGateClosed('go',true)");tick(60);assert.ok(E('w').y<80,'not through the closed door: '+E('w').y.toFixed(1));
});
test('the men waiting at the gate replace the fallen crew of a ram',()=>{
  siege(men(14));run('window.ConquerCombat.tick(.1)');for(let i=0;i<300&&!run('State.combat.storms').length;i++)tick(1);
  const s=run('State.combat.storms').find(x=>x.kind==='ram');assert.ok(s,'a ram is set');tick(150);
  const crew=run('State.combat.enemy').filter(e=>e.assault===s.id);assert.ok(crew.length>=8,'manned by '+crew.length);
  sandbox.qaDead=crew.map(e=>e.id);run('State.combat.enemy=State.combat.enemy.filter(e=>!qaDead.includes(e.id))');
  const left=run('State.combat.enemy').length;assert.ok(left>=2,'men left: '+left);
  const blows=s.blows||0;tick(200);assert.ok((s.blows||0)>blows+3,'it strikes again: '+blows+' then '+s.blows);
});
test('a moat holds the ram on its bank until the men have filled it',()=>{
  siege(men(8));const plain={...ramAt('go').origin};
  for(const [variant,least,most] of [['dry',45,75],['water',72,105]]){
    siege(men(8),[moatN(variant)]);const s=ramAt('go');
    assert.ok(s.ditch&&s.origin.y<77.6-1,'it waits outside: '+s.origin.y.toFixed(2));
    let filled=null,blow=null;for(let i=0;i<1300&&blow===null;i++){tick(1);if(filled===null&&!s.ditch)filled=i/10;if(s.blows)blow=i/10}
    assert.ok(filled>=least&&filled<=most,variant+' moat filled in '+filled+' s');
    assert.ok(blow>filled+4,'then pushed to the door: first blow at '+blow);
    assert.ok(Math.hypot(s.origin.x-plain.x,s.origin.y-plain.y)<.01&&!s.goal,'at the usual place');
  }
});
test('more men fill faster, nobody fills nothing',()=>{
  const time=n=>{siege(men(n),[moatN()]);const s=ramAt('go');for(let i=0;i<2500;i++){tick(1);if(!s.ditch)return i/10}return Infinity};
  const three=time(3),nine=time(9);assert.ok(three>nine*1.8,three+' s with 3 men, '+nine+' with 9');
  siege([A('far','infantry',10,10)],[moatN()]);const s=ramAt('go');run("State.combat.enemy[0].assault=null;State.combat.enemy[0].digging='x'");tick(300);
  assert.ok(s.ditch&&!s.ditch.progress,'no men, no crossing');
});
test('the assault tower waits for the moat, the ladder is carried across slowly',()=>{
  const first=(kind,extra)=>{siege(men(8,'infantry',74,'m').map(e=>({...e,x:e.x-9})),extra);run("State.structures.find(s=>s.id==='on1').flip=true;window.ConquerWallWalk.invalidate()");const s=run("window.ConquerCombat.addStorm('"+kind+"',{wallId:'on1',t:.5})");assert.ok(s,kind+' accepted');
    for(let i=0;i<1300;i++){tick(1);if(run('State.combat.enemy').some(e=>e.wall))return{at:i/10,held:!!s.ditch}}return{at:Infinity}};
  const dryTower=first('tower',[]),wetTower=first('tower',[moatN()]);
  assert.ok(wetTower.at>dryTower.at+40&&!wetTower.held,'tower: '+dryTower.at+' s without a moat, '+wetTower.at+' with it');
  // On foot: half the pace in a dry moat, a quarter in a wet one.
  const wade=variant=>{siege([A('w','infantry',90,76)],variant?[moatN(variant)]:[]);run("State.combat.enemy[0].digging='x';State.combat.enemy[0].legs=[{kind:'ground',points:[{x:90,y:76,z:0},{x:90,y:79.05,z:0}]}]");for(let i=0;i<300;i++){tick(1);if(!E('w').legs)return i/10}return Infinity};
  const land=wade(null),dry=wade('dry'),wet=wade('water');
  assert.ok(dry>land*1.3&&wet>dry*1.3,'on foot '+land+' s, dry moat '+dry+', wet '+wet);
});
test('a mantlet covers the men at the moat and is drawn aside afterwards',()=>{
  siege(men(10),[moatN()]);const s=ramAt('go');let guard=null,covered=0;
  for(let i=0;i<900&&s.ditch;i++){tick(1);guard=guard||run('State.combat.storms').find(x=>x.guard===s.id);covered=Math.max(covered,run('State.combat.enemy').filter(e=>e.shield).length)}
  assert.ok(guard&&covered>=8,'men behind the shield: '+covered);
  const x=guard.origin.x;tick(60);assert.ok(Math.abs(guard.origin.x-x)>1,'out of the way of the ram');
  siege(men(10),[moatN('water')]);ramAt('go');tick(50);const guards=()=>run('State.combat.storms').filter(x=>x.guard);
  assert.equal(guards().length,1,'one mantlet');run("window.ConquerCombat.hitStorm(State.combat.storms.find(x=>x.guard).id,{wreck:1})");
  tick(100);assert.equal(guards().length,1,'a broken one is not replaced at once');assert.ok(run('State.combat.enemy').every(e=>!e.shield),'nobody is covered any more');
  siege(men(5),[moatN()]);ramAt('go');tick(100);assert.ok(!run('State.combat.storms').some(x=>x.kind==='mantlet'),'too few men to bring one');
});
test('a mantlet stops the arrows from its front, not those from behind',()=>{
  const hits=(shield,sy)=>{let n=0;sandbox.qaT={id:'t',x:0,y:0,h:0,kind:'infantry',combatKind:'infantry',faction:'dev_hostile',shield};
    for(let i=0;i<500;i++){sandbox.qaA={id:'a',x:0,y:sy,h:0,clock:9,reload:1,terrainAt:()=>0,onLoose:(t,hit)=>{if(hit)n++}};run('delete qaT.defeated;if(qaT.stats)qaT.stats.hp=qaT.stats.maxHp||8;window.ConquerCombatRules._shootForTest(.1,[qaA],[qaT],()=>true)')}return n};
  const open=hits(null,6),front=hits({x:0,y:1},6),back=hits({x:0,y:1},-6);
  assert.ok(open>60,'arrows do hit in the open: '+open);
  assert.ok(front<open*.45&&back>open*.6,'open '+open+', from the front '+front+', from behind '+back);
});
test('archers held up by a shut gate bring a mantlet, and leave it when it burns or the gate opens',()=>{
  siege(men(6,'archer',68,'b'));let m=null;
  for(let i=0;i<900&&!(m&&!m.goal);i++){tick(1);m=run('State.combat.storms').find(x=>x.kind==='mantlet')}
  assert.ok(m&&!m.goal,'pushed up to its place');tick(30);
  assert.ok(run('State.combat.enemy').filter(e=>e.shield).length>=5,'the archers stand behind it');
  run("State.combat.storms.find(x=>x.kind==='mantlet').fire={heat:.99}");tick(20);
  assert.ok(m.burnt&&run('State.combat.enemy').every(e=>e.assault!==m.id),'burnt: they leave it');
  siege(men(6,'archer',68,'b'));for(let i=0;i<300;i++)tick(1);m=run('State.combat.storms').find(x=>x.kind==='mantlet');
  run("window.ConquerSiege.setGateClosed('go',false)");tick(5);assert.ok(m.done&&run('State.combat.enemy').every(e=>e.assault!==m.id),'the gate is open: they go on');
});
test('a saved siege goes on filling its moat',()=>{
  siege(men(8),[moatN()]);ramAt('go');tick(250);
  run('window.ConquerCombat.restore(JSON.parse(JSON.stringify(State.combat)))');
  const s=run('State.combat.storms')[0];assert.ok(s.ditch&&s.goal,'still held');for(let i=0;i<900&&!s.blows;i++)tick(1);
  assert.ok(s.blows>0,'filled, pushed up and battering');
});test('the player as besieger: only his free archers bring a mantlet, no knight works the ram',()=>{
  run('window.__CONQUER_ATTACK_MODE__=true');
  try{
    const army=(e,stance)=>({...e,faction:'player_army',stance,...(stance==='hold'?{order:{x:e.x,y:e.y}}:{})});
    siege([...men(5,'archer',68,'h').map(e=>army(e,'hold')),...men(5,'archer',70,'f').map(e=>army(e,'free')),...men(6,'infantry',73,'i').map(e=>army(e,'free')),...men(3,'knight',66,'k').map(e=>army(e,'free'))]);
    for(let i=0;i<500;i++)tick(1);
    const storms=run('State.combat.storms'),of=k=>{const s=storms.find(x=>x.kind===k);return s?run('State.combat.enemy').filter(e=>e.assault===s.id).map(e=>String(e.id)[0]):[]};
    assert.ok(of('mantlet').length>=4&&of('mantlet').every(k=>k==='f'),'behind the mantlet: '+of('mantlet').join(''));
    assert.ok(of('ram').length>=2&&of('ram').every(k=>k==='i'),'at the ram: '+of('ram').join(''));
    assert.ok(run('State.combat.enemy').filter(e=>String(e.id)[0]==='h').every(e=>!e.assault&&Math.hypot(e.x-e.order.x,e.y-e.order.y)<2),'those told to hold stay');
    // By hand: the nearest archers go, also those holding their ground; with men selected, only they go.
    const place=()=>run("window.ConquerCombat.addMantletStorm(State.structures.find(s=>s.id==='go'))"),crew=s=>run('State.combat.enemy').filter(e=>e.assault===s.id);
    siege([...men(12,'archer',68,'h').map(e=>army(e,'hold')),...men(4,'infantry',73,'i').map(e=>army(e,'hold'))]);
    const s=place();assert.ok(crew(s).length===9&&crew(s).every(e=>e.kind==='archer'),'nine archers: '+crew(s).length);
    for(let i=0;i<400;i++)tick(1);
    assert.ok(!s.goal&&run('State.combat.enemy').filter(e=>e.shield).length>=8,'pushed up, the archers behind it');
    siege(men(12,'archer',68,'h').map(e=>army(e,'hold')));run("window.ConquerCombat.selectUnits(State.combat.enemy.slice(0,5))");
    const own=place();assert.deepEqual(crew(own).map(e=>e.id).sort(),['h0','h1','h2','h3','h4'],'only the men selected');
    run("window.ConquerCombat.setArmyStance(State.combat.enemy,'hold')");assert.equal(crew(own).length,0,'called back by an order');
  }finally{run('window.ConquerCombat.clearSelection?.();delete window.__CONQUER_ATTACK_MODE__')}
});
for(const f of ['formation-core','formation-game'])run(fs.readFileSync(__dirname+'/../src/combat-formation/'+f+'.js','utf8'));
test('a regiment wades a moat at the pace of its men, and marches over a filled crossing',()=>{
  const FG=()=>run('window.ConquerFormationGame');
  const cross=(variant,fills=[])=>{
    const men=Array.from({length:18},(_,i)=>({id:'R'+i,kind:'infantry',combatKind:'infantry',faction:'realm',x:40+((i%6)-2.5)*.6,y:34-Math.floor(i/6)*.7}));
    const field=variant?[{...moatN(variant),id:'field',a:{x:20,y:40},b:{x:60,y:40},length:40,fills}]:[];
    FG().reset?.();siege([],field,[],men);
    assert.equal(!!FG().world.speedAt,!!variant,'asked only where there is a moat');
    const res=FG().formRegiment(men.map(u=>u.id),{id:'R',frontage:6,heading:Math.PI/2});assert.ok(res.ok,JSON.stringify(res));
    assert.ok(FG().move('R',{x:40,y:47}).ok);
    for(let i=0;i<1500;i++){tick(1);const r=FG().regiments()[0];if(r.state==='idle'&&Math.hypot(r.x-40,r.y-47)<.2)return i/10}
    return Infinity;
  };
  const land=cross(null),dry=cross('dry'),wet=cross('water'),over=cross('water',[{at:20,span:6,progress:1}]);
  assert.ok(land<Infinity&&dry>land+2&&wet>dry+4,'open ground '+land+' s, dry moat '+dry+', wet '+wet);
  assert.ok(over<land+1.5,'filled crossing '+over);
});
`+sectors.slice(end))(require,__dirname);
