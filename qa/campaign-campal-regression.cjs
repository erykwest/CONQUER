'use strict';
// CAMPAIGN CAMPAL adapter regression (P2-e, issue #338): march/campaign-campal.js in plain Node, deterministic, no browser.
// The adapter runs the regiment battle of the game headless; this file checks it with the shared scenario suite, against
// the real ConquerCombat.tick, and back on the campaign map. Spec: docs/campaign.md, «Battaglia CAMPAL».
//   node qa/campaign-campal-regression.cjs                  what CI runs
//   node qa/campaign-campal-regression.cjs --full           the same, then the manual batches (from three to four minutes)
//   node qa/campaign-campal-regression.cjs [--full] <text>  only the jobs whose name contains the text
// A battle takes from .1 to 2 s, several times more on a busy machine: the jobs run on up to 4 child processes, the
// longest first.
// No golden outcomes: a new combat rule may change every battle. Checks are contracts, or numbers with wide margins.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const {fork}=require('node:child_process');
const C=require('../march/campaign-engine.js'),Sc=require('../march/campaign-scenarios.js'),O=require('../march/campaign-opponent.js');
const Campal=require('../march/campaign-campal.js'),Suite=require('./campaign-battle-suite.cjs'),Kit=require('./campaign-campal-kit.cjs');
const {campalResolve,resolverWith}=Kit;

const SIDES=['attacker','defender'],OTHER={attacker:'defender',defender:'attacker'},ROLES=Object.keys(C.CONFIG.roles);
const J=JSON.stringify,copy=v=>JSON.parse(J(v));
const ok=r=>{assert.equal(r&&r.ok,true,'expected ok, got '+J(r));return r;};
function deepFreeze(o){if(o&&typeof o==='object'){Object.freeze(o);for(const k of Object.keys(o))deepFreeze(o[k]);}return o;}
function assertDeepFrozen(o,where){
  if(!o||typeof o!=='object')return;
  assert.ok(Object.isFrozen(o),where+' must be frozen');
  for(const k of Object.keys(o))assertDeepFrozen(o[k],where+'.'+k);
}
function mulberry(seed){let a=seed|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

// ---- battles: regiments as [role, men], ids '<armyId>-r<n>' as in the suite
const HOST=[['levySpear',20],['infantry',15],['archer',15]];
const many=(n,role,men)=>Array.from({length:n},()=>[role,men]);
const force=(armyId,regiments,morale=100)=>({armyId,morale,
  regiments:regiments.map(([role,men],i)=>({id:armyId+'-r'+(i+1),role,combatKind:C.CONFIG.roles[role].combatKind,men}))});
function battle(attackers,defenders,seed,{neutral=false,terrain='plains'}={}){
  const x={regionId:'campo',terrain};if(neutral)x.neutral=true;
  return deepFreeze({...x,attacker:{factionId:'azure',armies:attackers},defender:{factionId:'crimson',armies:defenders},seed});
}
const mirror=(seed,o)=>battle([force('a1',HOST)],[force('d1',HOST)],seed,o);
const scaledHost=k=>HOST.map(([role,men])=>[role,Math.round(men*k)]);
const suiteInput=(id,seed)=>Suite.inputOf(Suite.SCENARIOS.find(s=>s.id===id),seed);
const swapSides=x=>deepFreeze({...copy(x),attacker:copy(x.defender),defender:copy(x.attacker)});
const menOf=side=>side.armies.reduce((n,f)=>n+f.regiments.reduce((t,g)=>t+g.men,0),0);
const valid=(input,out)=>assert.deepEqual(C.validateBattleOutcome(input,out),[],'outcome '+J(out));
const winners=(input,seeds,resolve=campalResolve)=>Array.from({length:seeds},(_,i)=>resolve(input(i+1)).winner);
const count=(list,v)=>list.filter(x=>x===v).length;
function atLeast(n,list,winner,what){
  const got=count(list,winner);
  assert.ok(got>=n,what+': '+winner+' won '+got+' of '+list.length+', expected at least '+n);
  return winner+' '+got+'/'+list.length;
}
// Random armies of a side; pick(n) = integer 0..n-1.
const randomSide=(pick,prefix,{armies,regiments,men,roles=ROLES})=>Array.from({length:1+pick(armies)},(_,i)=>
  force(prefix+i,Array.from({length:1+pick(regiments)},()=>[roles[pick(roles.length)],1+pick(men)]),pick(101)));

// A battle on a host: the light one of the adapter, or the settlement session.
function begin(input,{session=false,overrides,...options}={}){
  const scene=Campal.buildScene(input,overrides);
  let host;
  if(session)host=Kit.createSession(scene);
  else{const kit=Kit.createKit();kit.seed(scene.dice);host=Campal.headlessHost(kit,scene);}
  return {scene,host,battle:Campal.startBattle(scene,host,options)};
}

// ---- jobs. cost = seconds measured with 4 processes at work, used only to start the longest first.
const JOBS=[];
const job=(name,cost,run,full=false)=>{assert.ok(!JOBS.some(j=>j.name===name),'duplicate job '+name);JOBS.push({name,cost,run,full});};
const manual=(name,cost,run)=>job(name,cost,run,true);

// ---------------------------------------------------------------- K1 the shared suite (acceptance criterion 2)
// Format, frozen input, same outcome twice, any order of armies and regiments, overwhelming sides win.
const SUITE_COST={'mirror-plains':1,'mirror-open-ground':1,'two-hosts-vs-one':1.4,'one-host-vs-two-hills':1.8,'knights-levies-plains':.4,
  'knights-levies-marsh':.4,'men-at-arms-vs-levies':1,'broken-morale':1,'archers-hold-hills':2.3,'garrison-assault':1.7,'lone-survivor':.3,
  'three-armies-vs-two':5.3,'tiny':.1};
const CI_SEEDS=[1,2,3];
for(const seed of Suite.SEEDS)for(const sc of Suite.SCENARIOS)job('suite '+sc.id+'@'+seed,SUITE_COST[sc.id]||2,
  ()=>{assert.equal(Suite.run(campalResolve,{label:'campal',scope:'universal',seeds:[seed],scenarios:[sc]}),1);},!CI_SEEDS.includes(seed));

// ---------------------------------------------------------------- K2 the light host is the game (acceptance criterion 1)
// The adapter copies the part of ConquerCombat.tick that regiments on open ground use. Here the same scene runs on the
// adapter's host and in the settlement session, and every man is compared every simulated second.
const TICK_CHANGED='settlement-combat.js tick changed: align headlessHost';
function equivalence(input,{dt=.1,game=false}={}){
  const a=begin(input),east=OTHER[a.scene.west];
  const b=begin(input,{session:true,...(game?{factions:{[a.scene.west]:'realm',[east]:'dev_hostile'}}:{})});
  let seconds=0;
  for(let over=false;!over;){
    for(let i=Math.round(1/dt);i>0&&!over;i--){
      a.host.tick(dt);b.host.tick(dt);
      over=a.battle.step(dt);
      assert.equal(b.battle.step(dt),over,'the two battles end together. '+TICK_CHANGED);
    }
    assert.equal(Kit.hash(b.host),Kit.hash(a.host),'different men at second '+(++seconds)+'. '+TICK_CHANGED);
  }
  assert.deepStrictEqual(b.battle.outcome(),a.battle.outcome(),TICK_CHANGED);
  valid(input,a.battle.outcome());
  return seconds+' s compared, '+a.host.units().length+' men';
}
const CI_EQUIVALENCE=['mirror-plains','garrison-assault','knights-levies-plains'];
for(const sc of Suite.SCENARIOS)job('equivalence '+sc.id+'@1',4,()=>equivalence(suiteInput(sc.id,1)),!CI_EQUIVALENCE.includes(sc.id));
job('equivalence game factions, two-hosts-vs-one@1',4,()=>equivalence(suiteInput('two-hosts-vs-one',1),{game:true}));
manual('equivalence step .05, mirror-plains@2',7,()=>equivalence(suiteInput('mirror-plains',2),{dt:.05}));

// The steps of docs/campaign.md, «Uso da #339», on the settlement session: the player storms a held region, so his army is the
// attacker (east) and yet it goes in units, the only list the page selects and commands. Then a second battle on the same page.
job('the steps of #339 on the settlement session',4,()=>{
  const factions={attacker:'realm',defender:'dev_hostile'},x=suiteInput('two-hosts-vs-one',1),scene=Campal.buildScene(x),page=Kit.createSession(scene,'attacker');
  const combat=page.window.ConquerCombat,sidesOf=list=>[...new Set(list.map(u=>u.faction))];
  assert.equal(scene.west,'defender');
  let battle=Campal.startBattle(scene,page,{factions});
  assert.deepEqual([sidesOf(combat.units()),sidesOf(combat.enemy())],[['realm'],['dev_hostile']],'the player commands his own men');
  assert.equal(combat.units().length,100);
  do page.tick(.1);while(!battle.step(.1));
  valid(x,battle.outcome());
  assert.equal(battle.outcome().winner,'attacker');
  // Block ids are the same in every battle: the regiments of the last one must go first.
  const y=mirror(2),next=Campal.buildScene(y);
  combat.restore({version:2,units:next.units.attacker,enemy:next.units.defender,zones:false,strokes:[],storms:[]});
  assert.throws(()=>Campal.startBattle(next,page,{factions}),/duplicate regiment/,'without ConquerFormationGame.reset()');
  const again=Campal.buildScene(y);
  page.load(again,'attacker');
  battle=Campal.startBattle(again,page,{factions,player:'attacker'});
  assert.deepEqual({...page.formations.ai().doctrine()},{dev_hostile:'defend'},'no orders for the player');
  for(let i=0;i<20;i++){page.tick(.1);assert.equal(battle.step(.1),false);}
});

// ---------------------------------------------------------------- K3 contract of the module and of the loader
job('contract',1,()=>{
  const source=fs.readFileSync(path.join(Kit.ROOT,'march/campaign-campal.js'),'utf8');
  const code=source.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'');
  for(const re of [/Math\.random/,/\bDate\b/,/performance/,/document\b/,/localStorage/,/setTimeout/])assert.doesNotMatch(code,re);
  assert.deepEqual(code.match(/require\([^)]*\)/g),["require('./campaign-engine.js')"],'its only dependency is the campaign engine');
  assert.deepEqual(Object.keys(Campal),['TUNING','buildScene','startBattle','headlessHost','resolver']);
  assertDeepFrozen(Campal.TUNING,'TUNING');
  assert.ok(Object.isFrozen(Campal)&&Object.isFrozen(Kit));

  const tiny=suiteInput('tiny',1),input=mirror(5),expected=J(campalResolve(input));
  assert.notEqual(J(campalResolve(mirror(6))),expected,'the seed of the input counts');
  // Browser loading: two classic scripts, engine first, no module.
  const sandbox={window:{}};vm.createContext(sandbox);
  for(const file of ['march/campaign-engine.js','march/campaign-campal.js'])vm.runInContext(fs.readFileSync(path.join(Kit.ROOT,file),'utf8'),sandbox);
  assert.equal(J(sandbox.window.ConquerCampaignCampal.resolver(Kit.createKit)(tiny)),J(campalResolve(tiny)),'the global ConquerCampaignCampal');

  // The clock and the dice of the caller are neither used nor replaced.
  const saved={random:Math.random,now:Date.now,clock:Object.getOwnPropertyDescriptor(performance,'now')};
  const boom=()=>{throw new Error('a global of the host was used');};
  let quiet;
  Math.random=boom;Date.now=boom;performance.now=boom;
  try{
    quiet=J(campalResolve(input));
    assert.ok(Math.random===boom&&Date.now===boom,'the globals of the host stay as they are');
  }finally{Math.random=saved.random;Date.now=saved.now;if(saved.clock)Object.defineProperty(performance,'now',saved.clock);else delete performance.now;}
  assert.equal(quiet,expected);
  assert.throws(()=>Kit.createKit().Math.random(),/dice before the seed/);

  // Ids that are names of Object.prototype stay data.
  const x=copy(suiteInput('tiny',3));
  x.attacker.armies[0].armyId='__proto__';x.attacker.armies[0].regiments[0].id='constructor';
  x.defender.armies[0].armyId='toString';x.defender.armies[0].regiments[0].id='hasOwnProperty';
  const out=campalResolve(deepFreeze(x));
  valid(x,out);
  assert.ok(Object.hasOwn(out.finalMorale,'__proto__')&&Object.hasOwn(out.lossesByRegiment,'constructor'));
  // An error of the battle is thrown, never hidden behind the automatic resolver.
  assert.throws(()=>Campal.resolver(()=>{throw new Error('no kit');})(tiny),/no kit/);
});

// ---------------------------------------------------------------- K4 what the adapter declines
job('declined',.1,()=>{
  const x=mirror(1),walls=copy(suiteInput('garrison-assault',1));
  walls.settlementId='roccalta';walls.fortificationPct=200;
  const declined=(input,what)=>{assert.equal(Campal.buildScene(input),null,what);assert.equal(campalResolve(input),undefined,what);};
  for(const [input,what] of [[walls,'assault'],[{...x,fortificationPct:100},'walls at 100%'],[{...x,settlementId:'d1'},'garrison of a settlement']]){
    assert.deepEqual(C.validateBattleInput(input),[],what+' is a valid input');
    declined(input,what);
    assert.ok(C.resolveBattle(input),what+': the automatic resolver decides');
  }
  for(const input of [null,undefined,{},42,{...x,seed:-1},{...x,terrain:'lava'}])declined(input,'invalid input '+J(input));
  const many=n=>[force('a',Array.from({length:n},()=>['infantry',1]))],few=[force('d',Array.from({length:80},()=>['infantry',1]))];
  assert.equal(Campal.TUNING.maxRegiments,160);
  assert.ok(Campal.buildScene(battle(many(80),few,1)),'160 regiments fight');
  declined(battle(many(81),few,1),'161 regiments');
});

// ---------------------------------------------------------------- K5 the scene, without fighting
job('scenes',.5,()=>{
  const T=Campal.TUNING,B=C.CONFIG.battle,rand=mulberry(7),pick=n=>Math.floor(rand()*n);
  let scaled=0,built=0,least=200,most=0,widest=0,rows=0;
  const lawOf=morale=>(B.moraleFloorPct+(100-B.moraleFloorPct)*morale/100)/100;
  for(let q=0;q<400;q++){
    const size={armies:3,regiments:q%5?6:25,men:q%11?30:900,roles:q%7?ROLES:['knight']};
    const x=battle(randomSide(pick,'a',size),randomSide(pick,'d',size),q,{neutral:q%3===0}),scene=Campal.buildScene(x);
    const regiments=SIDES.flatMap(k=>x[k].armies.flatMap(f=>f.regiments.map(g=>({...g,morale:f.morale}))));
    const men=menOf(x.attacker)+menOf(x.defender),where='scene '+q+': ';
    if(regiments.length>T.maxRegiments){assert.equal(scene,null,where+'too many regiments');continue;}
    built++;if(men>T.maxFigures)scaled++;
    assert.deepEqual(Campal.buildScene(Suite.reversed(x)),scene,where+'depends on the order of armies or regiments');
    assert.equal(scene.men,men);
    if(q%3)assert.equal(scene.west,'defender',where+'the holder stands west');
    const share=Math.min(1,T.maxFigures/men);
    for(const k of SIDES){
      const pools=scene.pools[k],blocks=scene.blocks.filter(b=>b.side===k),mine=menOf(x[k]),laws=x[k].armies.map(f=>lawOf(f.morale));
      // figures: one per man, above maxFigures the same share of both sides and of every pool, at least one for a pool
      assert.equal(scene.units[k].length,Math.max(pools.length,Math.round(mine*share)),where+'figures of the '+k);
      assert.equal(pools.reduce((n,p)=>n+p.men,0),mine);
      pools.forEach((p,j)=>{
        const sizes=blocks.filter(b=>b.pool===j).map(b=>b.size),limit=p.kind==='knight'?T.blockKnights:T.blockMen;
        assert.ok(share<1?p.figures===1||Math.abs(p.figures-p.men*share)<1+1e-9:p.figures===p.men,where+p.men+' men as '+p.figures+' figures');
        assert.equal(sizes.reduce((n,v)=>n+v,0),p.figures);
        assert.ok(sizes.length===Math.ceil(p.figures/limit)&&Math.max(...sizes)-Math.min(...sizes)<=1,where+'blocks of '+sizes);
        if(pools.some(o=>o!==p&&o.kind===p.kind))assert.ok(p.men*share>=T.remnantMen,where+'a remnant with a block of its own');
      });
      for(const b of blocks)assert.ok(b.morale>=Math.min(...laws)-1e-12&&b.morale<=Math.max(...laws)+1e-12,where+'morale');
      // Blocks depend on the men of each role, not on the regiments they are filed under.
      const byRole=ROLES.map(role=>[role,x[k].armies.flatMap(f=>f.regiments).filter(g=>g.role===role).reduce((n,g)=>n+g.men,0)]).filter(r=>r[1]);
      if(byRole.every(r=>r[1]<=C.MAX_MEN)){
        const filed=Campal.buildScene({...x,[k]:{factionId:x[k].factionId,armies:[force('one',byRole)]}});
        assert.deepEqual(filed.units,scene.units,where+'the blocks depend on how the men are filed');
      }
      // foot in rows at most 30 U wide, cavalry on both wings
      const row=new Map();
      for(const b of blocks)if(b.kind!=='knight')row.set(b.x,(row.get(b.x)||[]).concat(b));
      for(const line of row.values()){
        const wide=Math.max(...line.map(b=>b.y+b.width/2))-Math.min(...line.map(b=>b.y-b.width/2));
        assert.ok(wide<=30+1e-6,where+'a row '+wide+' U wide');
        widest=Math.max(widest,wide);
      }
      rows=Math.max(rows,row.size);
      const wings=[-1,1].map(way=>blocks.filter(b=>b.kind==='knight'&&way*(b.y-100)>0).length);
      assert.ok(Math.abs(wings[0]-wings[1])<=1,where+'cavalry on the wings '+wings);
    }
    const everyone=[...scene.units.attacker,...scene.units.defender];
    assert.equal(new Set(everyone.map(u=>u.id)).size,everyone.length,where+'unique figure ids');
    assert.ok(everyone.every(u=>/^[WE]\d+-\d+$/.test(u.id)),where+'campaign ids never enter the engine');
    assert.equal(everyone.length,scene.blocks.reduce((n,b)=>n+b.size,0));
    for(const u of everyone){least=Math.min(least,u.x,u.y);most=Math.max(most,u.x,u.y);}
    for(const k of SIDES){
      const sign=k===scene.west?-1:1,boxes=scene.blocks.filter(b=>b.side===k).map(b=>{
        const r=b.geometry.radius,back=b.x+sign*(b.depth-2*r);
        return {b,x0:Math.min(b.x,back)-r,x1:Math.max(b.x,back)+r,y0:b.y-b.width/2,y1:b.y+b.width/2};
      });
      boxes.forEach((p,i)=>boxes.slice(0,i).forEach(v=>assert.ok(p.x1<=v.x0+1e-6||v.x1<=p.x0+1e-6||p.y1<=v.y0+1e-6||v.y1<=p.y0+1e-6,
        where+'blocks '+p.b.id+' and '+v.b.id+' overlap')));
      const front=Math.min(...scene.units[k].map(u=>sign*(u.x-100)));
      assert.ok(front>=T.gapU/2-1e-9&&front<=T.gapU/2+1.001,where+'front line at '+front);
    }
  }
  assert.ok(built>350&&scaled>10,'the random scenes cover both sizes: '+built+' built, '+scaled+' scaled');
  assert.ok(least>=20&&most<=180,'everybody well inside the 200 x 200 field: '+least+'..'+most);
  assert.ok(widest>25&&rows>=4,'the random scenes fill whole rows: '+widest+' U, '+rows+' rows');
  // On neutral ground the mixed seed gives the west side, which has an edge, now to one faction and now to the other.
  for(const [what,seedOf] of [['consecutive seeds',i=>i],['even seeds',i=>2*i],['large seeds',i=>4294967295-7919*i]]){
    const scenes=Array.from({length:200},(_,i)=>Campal.buildScene(mirror(seedOf(i),{neutral:true}))),wests=scenes.map(v=>v.west);
    assert.equal(new Set(scenes.map(v=>v.dice)).size,200,what+': every seed has its own dice');
    assert.ok(count(wests,'attacker')>=70&&count(wests,'attacker')<=130,what+': the same faction stands west '+count(wests,'attacker')+' times of 200');
  }
  return built+' scenes, '+scaled+' scaled down, coordinates '+least.toFixed(1)+'..'+most.toFixed(1);
});

// ---------------------------------------------------------------- K6 labels and order do not count
for(const seed of [1,2,3])job('neutral labels swapped @'+seed,.6,()=>{
  const x=battle([force('a1',HOST)],[force('d1',[['levySpear',20],['infantry',15],['knight',10]])],seed,{neutral:true});
  const a=campalResolve(x),b=campalResolve(swapSides(x));
  valid(x,a);
  assert.deepStrictEqual({...b,winner:b.winner&&OTHER[b.winner],retreat:b.retreat&&OTHER[b.retreat]},a);
});
job('random small battles',13,()=>{
  const rand=mulberry(99),pick=n=>Math.floor(rand()*n),size={armies:2,regiments:3,men:25};
  let draws=0,auto=0;
  for(let q=0;q<20;q++){
    const x=battle(randomSide(pick,'a',size),randomSide(pick,'d',size),q,{neutral:q%3===0}),out=campalResolve(x);
    valid(x,out);
    assert.deepStrictEqual(campalResolve(Suite.reversed(x)),out,'battle '+q+' depends on the order of armies or regiments');
    assert.equal(out.retreat,out.winner&&OTHER[out.winner],'the beaten side always leaves');
    if(!out.winner)draws++;
    if(out.winner===C.resolveBattle(x).winner)auto++;
  }
  return draws+' draws, same winner as the automatic resolver '+auto+'/20';
});

// ---------------------------------------------------------------- K7 numbers, quality and morale count (wide margins, no golden value)
job('25% more men win on neutral ground',5.5,()=>
  atLeast(7,winners(s=>battle([force('a1',scaledHost(1.25))],[force('d1',HOST)],s,{neutral:true}),8),'attacker','1.25 hosts against one'));
// Shock, morale and rout belong to the block: an army worn down to many small regiments must not gain by it.
job('worn regiments are pooled',2.5,()=>{
  const big=[force('d1',many(6,'infantry',20))],filings=[many(3,'infantry',20),many(6,'infantry',10),many(20,'infantry',3),many(60,'infantry',1)].map(r=>[force('a1',r)]);
  filings.push([force('a1',many(7,'infantry',5)),force('a2',many(5,'infantry',5))]);
  const total=filings.map(a=>{
    const x=battle(a,big,1),out=campalResolve(x);
    valid(x,out);
    return [out.winner,...SIDES.map(k=>x[k].armies.flatMap(f=>f.regiments).reduce((n,g)=>n+out.lossesByRegiment[g.id],0))];
  });
  for(const t of total)assert.deepEqual(t,total[0],'60 men fight alike in 3, 6, 12, 20 or 60 regiments');
  const worn=[1,2,3].map(i=>force('a'+i,[['levySpear',6],['infantry',5],['archer',4]]));
  return atLeast(4,winners(s=>battle(filings[2],big,s,{neutral:true}),4),'defender','60 men in 20 regiments against 120 in 6')+', '+
    atLeast(5,winners(s=>battle(worn,[force('d1',HOST)],s,{neutral:true}),6),'defender','three worn hosts, 45 men, against a whole one of 50');
});
job('archers beat levy archers',2,()=>{
  const bows=(a,d)=>s=>battle([force('a1',many(3,a,20))],[force('d1',many(3,d,20))],s);
  return atLeast(5,winners(bows('archer','levyArcher'),6),'attacker','60 archers against 60 levies')+', '+atLeast(5,winners(bows('levyArcher','archer'),6),'defender','60 levies against 60 archers');
});
job('men-at-arms beat levies',3,()=>atLeast(5,winners(s=>suiteInput('men-at-arms-vs-levies',s),6),'attacker','40 men-at-arms against 60 levies'));
job('broken morale loses',2.5,()=>atLeast(5,winners(s=>suiteInput('broken-morale',s),6),'defender','a host at morale 10 against a whole one'));

// ---------------------------------------------------------------- K8 how a battle ends
job('endings',4,()=>{
  const K=C.CONFIG.battle;
  // nightfall: a draw, nobody leaves, only the wear counts
  const x=mirror(3),night=resolverWith({timeLimitS:15})(x);
  valid(x,night);
  assert.deepEqual([night.winner,night.retreat],[null,null]);
  for(const m of Object.values(night.finalMorale))assert.ok(m<=100&&m>=100-K.moralePerLossPct);
  // a player who gives no orders: the adapter gives none for him, and an attacker who never comes has not won at nightfall
  const {scene,host,battle:idle}=begin(mirror(1),{player:'attacker'});
  assert.equal(scene.west,'defender');
  assert.deepEqual(host.formations.ai().doctrine(),{campal_west:'defend'});
  assert.equal(idle.outcome(),null,'no outcome before the end');
  do host.tick(.1);while(!idle.step(.1));
  assert.deepEqual([idle.outcome().winner,idle.outcome().retreat],[null,null]);
  assert.ok(Math.abs(idle.status().time-Campal.TUNING.timeLimitS)<.2,'at '+idle.status().time);
  assert.equal(idle.step(.1),true,'over stays over');
  // the page has a variable step
  const y=suiteInput('two-hosts-vs-one',1),v=begin(y),steps=[.016,.033,.05,.25];
  let i=0,dt;
  do{dt=steps[i++%4];v.host.tick(dt);}while(!v.battle.step(dt));
  valid(y,v.battle.outcome());
  assert.equal(v.battle.outcome().winner,'attacker');
  assert.ok(v.battle.status().time<Campal.TUNING.timeLimitS);
  // two armies of cavalry: nobody waits for a line of foot that is not there
  const horse=begin(battle([force('a1',[['knight',10],['knight',10]])],[force('d1',[['knight',10],['knight',10]])],1));
  do horse.host.tick(.1);while(!horse.battle.step(.1));
  assert.ok(horse.battle.outcome().winner&&horse.battle.status().time<Campal.TUNING.timeLimitS/2,'cavalry against cavalry: over at '+horse.battle.status().time.toFixed(0)+' s');
});

// ---------------------------------------------------------------- K9 final state -> outcome, on states made by hand
job('outcome of hand-made final states',.5,()=>{
  const K=C.CONFIG.battle,wear=pct=>Math.floor(Math.floor(pct)*K.moralePerLossPct/100);
  // A battle where nobody moves: the test kills, routs and unhorses. figures(regimentId) = its figures, rout(regimentId) = the
  // blocks they stand in.
  function still(input,options){
    const g=begin(input,options),{scene,host}=g,engine=host.formations.engine();
    for(const u of host.units())host.rules.ensure(u,u.kind);
    const byId=new Map(host.units().map(u=>[u.id,u]));
    g.figures=id=>{
      for(const k of SIDES)for(const [j,p] of scene.pools[k].entries())for(const r of p.regiments)if(r.id===id)
        return scene.blocks.filter(b=>b.side===k&&b.pool===j).flatMap(b=>Array.from({length:b.size},(_,i)=>byId.get(b.id+'-'+i)))
          .slice(Math.floor(r.from*p.figures/p.men),Math.ceil((r.from+r.men)*p.figures/p.men));
    };
    g.kill=(list,n)=>list.slice(0,n).forEach(u=>{u.stats.hp=0;u.defeated=true;});
    g.rout=id=>new Set(g.figures(id).map(u=>u.id.split('-')[0])).forEach(b=>assert.ok(engine.rout(b,'withdraw')));
    g.finish=()=>{let n=0;while(!g.battle.step(1))assert.ok(++n<=Campal.TUNING.timeLimitS);return g.battle.outcome();};
    return g;
  }
  {
    const x=battle([force('a1',[['infantry',20],['infantry',20],['knight',10]],80),force('a2',[['archer',10]],60)],
      [force('d1',[['infantry',24],['infantry',24]],70)],1),g=still(x),knights=g.figures('a1-r3');
    g.kill(g.figures('a1-r1'),9);
    g.rout('a1-r2');
    for(const u of knights.slice(0,3))assert.ok(g.host.formations.unhorse(u));
    g.kill(knights,1);
    g.kill(g.figures('d1-r1'),3);
    // in the ranks: 11 + 0 + 9 (two of them on foot) + 10 = 30 of 60, against 45 of 48
    assert.equal(g.battle.step(1),false,'beaten, the pursuit begins');
    assert.deepEqual(g.battle.status().ranks.defender,45);
    assert.equal(g.battle.status().loser,'attacker');
    assert.equal(g.battle.status().ranks.attacker,2,'everybody runs but the two knights on foot, who left their regiment');
    g.kill(g.figures('a1-r2'),2);g.kill(g.figures('a2-r1'),1);   // caught in the pursuit
    const out=g.finish();
    valid(x,out);
    assert.equal(g.battle.status().time,11,'10 s of pursuit');
    assert.deepEqual([out.winner,out.retreat],['defender','attacker']);
    assert.deepEqual(out.lossesByRegiment,{'a1-r1':9,'a1-r2':2,'a1-r3':1,'a2-r1':1,'d1-r1':3,'d1-r2':0},'only the dead are lost: who ran or lost his horse comes back');
    // the share of the army out of the fight at the decision (9 dead + 20 who ran + 1 dead of 50), or dead at the end
    assert.deepEqual(out.finalMorale,{a1:80-wear(60)-K.lossMoraleBase,a2:60-wear(10)-K.lossMoraleBase,d1:70-wear(100*3/48)+K.winMoraleGain});
  }
  {
    // 2000 men as 1000 figures: the losses go back to men
    const x=battle([force('a1',[['infantry',1501]])],[force('d1',[['infantry',499]])],1),g=still(x);
    assert.deepEqual([g.figures('a1-r1').length,g.figures('d1-r1').length],[751,250]);
    g.kill(g.figures('a1-r1'),100);g.kill(g.figures('d1-r1'),200);
    const out=g.finish();
    valid(x,out);
    assert.equal(out.winner,'attacker');
    assert.deepEqual(out.lossesByRegiment,{'a1-r1':Math.round(1501*100/751),'d1-r1':Math.round(499*200/250)});
    const all=still(x);all.kill(all.host.units(),1000+1);
    const none=all.finish();
    assert.deepEqual(none,{winner:null,lossesByRegiment:{'a1-r1':1501,'d1-r1':499},finalMorale:{a1:100-wear(100),d1:100-wear(100)},retreat:null},'nobody left: a draw');
  }
  {
    // 1500 men in 100 regiments, a figure for two men: some figures stand for men of two regiments, and the total is right
    const x=battle([force('a1',many(100,'infantry',15))],[force('d1',[['infantry',500]])],1),g=still(x),mine=g.host.units().filter(u=>u.id[0]==='E');
    assert.equal(mine.length,750);
    g.kill(mine.filter((u,i)=>i%7===3),1000);
    const dead=mine.filter(u=>u.defeated).length;
    g.kill(g.figures('d1-r1'),200);
    const out=g.finish();
    valid(x,out);
    const lost=x.attacker.armies[0].regiments.map(r=>out.lossesByRegiment[r.id]);
    assert.equal(lost.reduce((n,v)=>n+v,0),dead*2);
    assert.ok(Math.max(...lost)-Math.min(...lost)<=2,'every regiment loses its share: '+lost);
    const one=still(x);
    one.kill([one.figures('a1-r1')[7]],1);one.kill(one.figures('d1-r1'),200);   // the eighth figure: the last man of a regiment, the first of the next
    const split=one.finish();
    assert.deepEqual(one.scene.pools.attacker[0].regiments.map(r=>split.lossesByRegiment[r.id]).slice(0,3),[1,1,0]);
  }
  {
    // Remnants join the role next to them, and two armies may share a block: its morale is the mean of its men, its pikes stop
    // a charge in proportion, and it fears horses as levies do when half of it are levies.
    const x=battle([force('a1',[['levySpear',5],['infantry',12]],100),force('a2',[['infantry',3],['archer',9]],0)],
      [force('d1',[['levySpear',20],['infantry',15],['manAtArms',7],['archer',10],['levyArcher',10],['knight',13]])],1),g=still(x),E=g.host.formations.engine();
    assert.deepEqual(g.scene.blocks.map(b=>b.id+' '+b.kind+' '+b.size+' '+b.brace.toFixed(2)+' '+b.levy+' '+b.morale),
      ['W0 infantry 20 0.00 true 1','W1 archer 10 0.00 true 1','W2 infantry 22 0.68 false 1','W3 archer 10 0.00 false 1','W4 knight 6 0.00 false 1','W5 knight 7 0.00 false 1',
        'E0 infantry 20 0.75 false 0.925','E1 archer 9 0.00 false 0.5']);
    for(const b of g.scene.blocks){const r=E.get(b.id);assert.deepEqual([r.brace,r.levy,r.morale,r.members.length],[b.brace,b.levy,b.morale,b.size],b.id);}
    assert.deepEqual(g.figures('a2-r1').map(u=>u.troopRole),['infantry','infantry','infantry']);
    const [mostlyLevies]=Campal.buildScene(battle([force('a1',[['levySpear',12],['infantry',4]])],[force('d1',HOST)],1)).blocks.slice(-1);
    assert.deepEqual([mostlyLevies.size,mostlyLevies.brace,mostlyLevies.levy],[16,.25,true]);
    // the quality goes with the man, not with the block
    assert.deepEqual([g.figures('a1-r1')[0].stats.armor,g.figures('a1-r2')[0].stats.armor,g.figures('d1-r3')[0].stats.armor],[0,1,2]);
    assert.deepEqual([g.figures('d1-r5')[0].stats.hp,g.figures('d1-r4')[0].stats.hp],[4,6]);
    g.rout('a2-r1');g.kill(g.figures('a1-r2'),2);g.kill(g.figures('a2-r1'),1);
    const out=g.finish();
    valid(x,out);
    assert.deepEqual([out.lossesByRegiment['a1-r2'],out.lossesByRegiment['a2-r1'],out.lossesByRegiment['a2-r2']],[2,1,0]);
    assert.deepEqual([out.finalMorale.a1,out.finalMorale.a2],[100-wear(100)-K.lossMoraleBase,0],'the men of both armies ran with the block they shared');
  }
  {
    // The holder stands on the defensive while he has foot in the ranks and the enemy has foot or horse: against archers alone,
    // or without a line of foot, he attacks.
    const start=()=>still(battle([force('a1',[['infantry',10],['knight',5],['archer',40]])],[force('d1',[['infantry',10],['archer',30]])],1));
    const doctrine=g=>{assert.equal(g.battle.step(1),false);assert.equal(g.battle.status().loser,null);return g.host.formations.ai().doctrine().campal_west;};
    const g=start(),h=start();
    assert.equal(doctrine(g),'defend');
    g.kill(g.figures('a1-r1'),10);
    assert.equal(doctrine(g),'defend','there are still horses');
    g.rout('a1-r2');
    assert.equal(doctrine(g),'attack','only archers are left');
    h.rout('a1-r2');
    assert.equal(doctrine(h),'defend','there is still foot');
    h.rout('d1-r1');
    assert.equal(doctrine(h),'attack','no foot of his own');
  }
  {
    // Morale in: the law of the automatic resolver, and the ceiling of the regiment for the whole battle.
    const g=still(battle([force('a1',HOST,40)],[force('d1',HOST)],1)),east=g.host.formations.engine().get('E0');
    assert.equal(east.morale,(K.moraleFloorPct+(100-K.moraleFloorPct)*.4)/100);
    east.morale=1;g.battle.step(.1);
    assert.equal(east.morale,(K.moraleFloorPct+(100-K.moraleFloorPct)*.4)/100,'a shaken army does not recover its courage in battle');
    // Orders: every army marches on the centre of the enemies who do not run, wherever they are.
    const ai=g.host.formations.ai(),set=ai.setObjective,seen={};
    ai.setObjective=(side,p)=>{seen[side]=p;set(side,p);};
    const list=g.figures('d1-r1').concat(g.figures('d1-r2')),mean=k=>list.reduce((n,u)=>n+u[k],0)/list.length;
    for(const u of list)u.y+=30;
    g.rout('d1-r3');
    g.battle.step(1);
    assert.ok(Math.hypot(seen.campal_east.x-mean('x'),seen.campal_east.y-mean('y'))<1e-9,'the objective of the attacker '+J(seen));
  }
  // The cavalry of the winner rides after the nearest men who run, unless it is the player's to command.
  for(const [player,near] of [[undefined,1],[undefined,-1],['defender',1]]){
    const g=still(battle([force('a1',[['infantry',20],['archer',20]])],[force('d1',[['infantry',20],['knight',10]])],1),{player});
    const horses=g.figures('d1-r2'),{x,y}=horses[0];
    for(const [id,way] of [['a1-r1',near],['a1-r2',-near]]){
      for(const u of g.figures(id)){u.x=x+15;u.y=y+way*(way===near?20:40);}
      g.kill(g.figures(id),12);
    }
    assert.equal(g.battle.step(1),false);
    for(let i=0;i<80;i++)g.host.tick(.1);
    if(player)assert.ok(Math.hypot(horses[0].x-x,horses[0].y-y)<1,'no order from the adapter');
    else assert.ok((horses[0].y-y)*near>5,'the horses rode '+((horses[0].y-y)*near).toFixed(1)+' U towards the nearest fugitives in 8 s');
  }
});

// ---------------------------------------------------------------- K10 back on the campaign map (acceptance criterion 3)
const valle=(seed=42)=>C.newCampaign(Sc.get('valle-del-guado'),{seed});
const events=(s,type)=>s.events.filter(e=>e.type===type);
// The Valle until the first battle offered to the hook: both hosts march to Guadonero (marsh, held by Crimson).
function untilBattle(hook){
  const s=valle();let seen=null;
  for(const armyId of ['azure-host','crimson-host'])ok(C.command(s,{type:'march',armyId,to:'guadonero'}));
  for(let day=0;day<30&&!seen;day++)ok(C.advance(s,1,{resolveBattle:i=>{seen=copy(i);return hook(i);}}));
  assert.ok(seen,'the hosts met');
  return {s,input:seen};
}
job('campaign: survivors, morale and retreat on the map',1,()=>{
  const {s,input}=untilBattle(campalResolve),out=campalResolve(input),K=Object.keys(out.lossesByRegiment);
  assert.equal(input.regionId,'guadonero');
  valid(input,out);
  assert.ok(out.winner&&K.some(id=>out.lossesByRegiment[id]>0));
  assert.deepEqual(events(s,'battle-resolved').map(e=>[e.source,e.winner]),[['hook',out.winner]]);
  const refuge={azure:'pratolungo',crimson:'collerosso'};
  for(const side of SIDES)for(const f of input[side].armies){
    const a=C.army(s,f.armyId);
    assert.ok(a,'both hosts survive: the beaten one has men to bring home (US 16)');
    assert.equal(a.morale,out.finalMorale[f.armyId]);
    assert.deepEqual(a.regiments.map(g=>[g.id,g.men]),f.regiments.map(g=>[g.id,g.men-out.lossesByRegiment[g.id]]).filter(g=>g[1]>0));
    assert.equal(a.regionId,side===out.retreat?refuge[a.factionId]:'guadonero');
  }
  assert.equal(C.contested(s).length,0);
  assert.deepEqual(C.validate(s),[]);

  // The other road: the battle is postponed, fought, then applied. Same state, only the source differs.
  const p=untilBattle(()=>null);
  assert.deepEqual(p.input,input,'the same battle is offered');
  assert.equal(C.contested(p.s).length,1);
  ok(C.applyBattle(p.s,{input:p.input,outcome:campalResolve(p.input)}));
  const source=v=>J(v).replace(/"source":"(hook|external)"/g,'"source":"?"');
  assert.equal(events(p.s,'battle-resolved')[0].source,'external');
  assert.equal(source(p.s),source(s));
  const before=J(p.s);
  assert.deepEqual(C.applyBattle(p.s,{input:p.input,outcome:out}),{ok:false,reason:'no-battle'},'a battle is applied once');
  assert.equal(J(p.s),before);
  return out.winner+' wins, '+input.attacker.armies.concat(input.defender.armies).map(f=>f.armyId+' '+C.armyMen(C.army(s,f.armyId))+' men, morale '+out.finalMorale[f.armyId]).join('; ');
});
job('campaign: nightfall, and assaults left to the automatic resolver',.3,()=>{
  const {s}=untilBattle(resolverWith({timeLimitS:15}));
  assert.deepEqual(events(s,'battle-resolved').map(e=>[e.source,e.winner]),[['hook',null]]);
  assert.equal(C.contested(s).length,1,'nobody left the region: they fight again the next day');
  assert.deepEqual(C.validate(s),[]);

  // Azure storms Torre del Guado: the adapter declines the walls, and the game is the one without a hook.
  function storm(hooks){
    const g=valle();
    ok(C.command(g,{type:'march',armyId:'azure-host',to:'guadonero'}));
    for(let day=0;day<30&&C.army(g,'azure-host').regionId!=='guadonero';day++)ok(C.advance(g,1));
    ok(C.command(g,{type:'besiege',armyId:'azure-host'}));
    ok(C.advance(g,C.CONFIG.siege.assaultPrepDays));
    ok(C.command(g,{type:'assault',armyId:'azure-host'}));
    ok(C.advance(g,1,hooks));
    return g;
  }
  let offered=null;
  const g=storm({resolveBattle:i=>{offered=[i.settlementId,campalResolve(i)];return offered[1];}});
  assert.deepEqual(offered,['torreguado',undefined]);
  assert.deepEqual(events(g,'assault-resolved').map(e=>e.source),['auto']);
  assert.equal(J(g),J(storm()));
});

// ---------------------------------------------------------------- manual batches (--full)
// Numbers for docs/campaign.md. The checks have wide margins: a change of the combat rules may move every one of them.
for(const [name,min,k,neutral,winner] of [['neutral 0.9x',12,.9,true,'defender'],['neutral 1x',0,1,true,'attacker'],['neutral 1.1x',12,1.1,true,'attacker'],
  ['neutral 1.25x',18,1.25,true,'attacker'],['held 1x',15,1,false,'defender'],['held 1.1x',0,1.1,false,'attacker'],['held 1.25x',16,1.25,false,'attacker'],
  ['held 1.5x',18,1.5,false,'attacker']])manual('ratios '+name,16,()=>{
  const input=s=>battle([force('a1',scaledHost(k))],[force('d1',HOST)],s,{neutral});
  return atLeast(min,winners(input,20),winner,name)+', automatic resolver '+count(winners(input,20,C.resolveBattle),winner)+'/20';
});
// Where the two resolvers may disagree: reported, not checked (terrain, quality, morale, archers, a single horse, size).
const versus=(a,d,o)=>s=>battle([force('a1',a)],[force('d1',d)],s,o),hosts=n=>Array.from({length:n},()=>HOST).flat(),open={neutral:true};
for(const [name,input] of [...['knights-levies-marsh','archers-hold-hills','men-at-arms-vs-levies','broken-morale'].map(id=>[id,s=>suiteInput(id,s)]),
  ['45 infantry against 45 archers, held plains',versus(many(3,'infantry',15),many(3,'archer',15))],
  ['45 infantry against 45 archers, neutral plains',versus(many(3,'infantry',15),many(3,'archer',15),open)],
  ['60 infantry against 40 archers, neutral plains',versus(many(3,'infantry',20),many(2,'archer',20),open)],
  ['60 archers against 60 levy archers, neutral',versus(many(3,'archer',20),many(3,'levyArcher',20),open)],
  ...[['levySpear',80],['manAtArms',20],['manAtArms',40],['infantry',30],['infantry',60],['archer',20],['archer',60]].map(([role,men])=>['1 knight against '+men+' '+role,versus([['knight',1]],[[role,men]])]),
  ...[2,3,5].map(n=>[n+' knights against 1 knight',versus([['knight',n]],[['knight',1]])]),
  ...[2,3].map(n=>['held '+n+' hosts against '+n,versus(hosts(n),hosts(n))]),
  ['49 infantry against 48, held',versus([['infantry',49]],[['infantry',48]])]])manual('ratios '+name,10,()=>
  'attacker '+count(winners(input,20),'attacker')+'/20, automatic resolver '+count(winners(input,20,C.resolveBattle),'attacker')+'/20');
// Who wins between equal armies depends on their size too: the larger ones, a batch of their own.
for(const n of [4,6,8])manual('sizes held '+n+' hosts against '+n,20*n/4,()=>'attacker '+count(winners(versus(hosts(n),hosts(n)),20),'attacker')+'/20');
for(const id of ['two-hosts-vs-one','one-host-vs-two-hills','knights-levies-plains','men-at-arms-vs-levies','broken-morale','garrison-assault','lone-survivor'])
  for(const seed of [1,2,3,4])manual('step 1/60 s, '+id+'@'+seed,5,()=>{
    const x=suiteInput(id,seed),out=resolverWith({dt:1/60})(x);
    valid(x,out);
    assert.equal(out.winner,campalResolve(x).winner,'another winner with a finer step');
  });
// The real battle of day 49 between two scripted opponents (#337), seed 1: 390 men a side, one figure per man.
const day49=seed=>{
  const reg=(role,men)=>n=>({id:'reg-'+n,role,combatKind:C.CONFIG.roles[role].combatKind,men});
  const levies=(...ids)=>ids.map(reg('levySpear',20)),army=(armyId,regiments)=>({armyId,morale:100,regiments});
  const host=(armyId,[l,i,a],maa,...rest)=>army(armyId,[...levies(l),reg('infantry',15)(i),reg('archer',15)(a),...maa.map(reg('manAtArms',20)),...levies(...rest)]);
  return battle([host('azure-host',[1,2,3],[17,27],33,39,43,45,47,49,51,53),army('army-19',levies(18,28,34,40)),army('army-21',levies(20,29,35))],
    [host('crimson-host',[4,5,6],[26,32],38,42,44,46,48,50,52,54),army('army-23',levies(22,30,36)),army('army-25',levies(24,31,37,41))],seed,{terrain:'marsh'});
};
const large=(input,winner)=>()=>{
  const x=input(),out=campalResolve(x);
  valid(x,out);
  if(winner)assert.equal(out.winner,winner);
  assert.deepStrictEqual(campalResolve(Suite.reversed(x)),out);
  return menOf(x.attacker)+' v '+menOf(x.defender)+': '+out.winner;
};
for(const seed of [1,2,3])manual('large 390 v 390 @'+seed,17,large(()=>{const x=day49(seed);assert.deepEqual([menOf(x.attacker),menOf(x.defender)],[390,390]);return x;}));
manual('large 10000 v 8000 @1',12,large(()=>battle([force('a1',[['infantry',10000]])],[force('d1',[['levySpear',8000]])],1),'attacker'));
for(const seed of [1,2])manual('games two scripted opponents, 120 days @'+seed,60,()=>{
  const s=valle(seed),field=[];let same=0,declined=0,worst=0;
  while(!s.outcome&&s.day<120){
    for(const f of ['azure','crimson'])for(const order of O.opponentTurn(s,f))ok(C.command(s,order));
    ok(C.advance(s,1,{resolveBattle:i=>{
      const t=performance.now(),out=campalResolve(i);
      worst=Math.max(worst,performance.now()-t);
      if(i.settlementId){assert.equal(out,undefined);declined++;return out;}
      valid(i,out);field.push(menOf(i.attacker)+' v '+menOf(i.defender));
      if(out.winner===C.resolveBattle(i).winner)same++;
      return out;
    }}));
    assert.deepEqual(C.validate(s),[]);
  }
  return 'day '+s.day+', '+field.length+' field battles ('+field.join(', ')+'), '+same+' with the automatic winner, '+declined+' assaults declined, slowest battle '+(worst/1000).toFixed(1)+' s';
});

// ---------------------------------------------------------------- runner
function child(){
  process.on('message',name=>{
    const t=performance.now(),u=process.cpuUsage(),m={name,ok:true,note:''};
    try{m.note=JOBS.find(j=>j.name===name).run()||'';}
    catch(e){m.ok=false;m.note=String(e&&e.stack||e).slice(0,4000);}
    const c=process.cpuUsage(u);
    process.send({...m,ms:performance.now()-t,cpu:(c.user+c.system)/1000});
  });
}
// Runs the jobs on the workers; every job must report within limitS. Fills failures.
async function pool(jobs,failures,limitS){
  const queue=jobs.slice().sort((a,b)=>b.cost-a.cost),workers=Math.min(4,os.availableParallelism(),queue.length),t=performance.now();
  let done=0,cpu=0;
  await Promise.all(Array.from({length:workers},()=>new Promise(resolve=>{
    const worker=fork(__filename,['child'],{stdio:['ignore','inherit','inherit','ipc']});
    let current=null,timer=null;
    const next=()=>{
      current=queue.shift()||null;
      if(!current)return worker.disconnect();
      // A battle that never ends must fail here, with its name, not at the limit of the CI job.
      timer=setTimeout(()=>{console.log('---- '+current.name+': no result in '+limitS+' s, stopped');worker.kill();},limitS*1000);
      worker.send(current.name);
    };
    worker.on('message',m=>{
      clearTimeout(timer);
      done++;cpu+=m.cpu;
      if(!m.ok)failures.push(m.name);
      console.log((m.ok?'PASS ':'FAIL ')+m.name+' ('+(m.ms/1000).toFixed(1)+' s)'+(m.note?(m.ok?': ':'\n')+m.note:''));
      next();
    });
    worker.on('error',e=>{failures.push('worker: '+e.message);resolve();});
    worker.on('exit',(code,signal)=>{
      clearTimeout(timer);
      if(current||code){failures.push((current?current.name:'worker')+': worker stopped, '+(signal||'code '+code));console.log('FAIL '+failures.at(-1));}
      resolve();
    });
    next();
  })));
  if(done!==jobs.length)failures.push((jobs.length-done)+' jobs without a result');
  console.log('---- '+done+'/'+jobs.length+' jobs, '+((performance.now()-t)/1000).toFixed(1)+' s on '+workers+' processes, '+(cpu/1000).toFixed(1)+' s of CPU');
}
async function main(args){
  const full=args.includes('--full'),text=args.filter(a=>a!=='--full').join(' ');
  const wanted=JOBS.filter(j=>(full||!j.full)&&j.name.includes(text)),failures=[];
  if(!wanted.length)throw new Error('no job contains '+J(text));
  // the CI jobs, then the manual ones a batch (first word of the name) at a time
  const batchOf=j=>j.full?j.name.split(' ')[0]:'';
  for(const batch of new Set(wanted.map(batchOf))){
    if(batch)console.log('==== '+batch);
    await pool(wanted.filter(j=>batchOf(j)===batch),failures,batch?900:180);
  }
  const battles=Suite.SCENARIOS.length*CI_SEEDS.length;
  console.log(text?'PARTIAL RUN: only the jobs whose name contains '+J(text)+'.'
    :'Covered: the shared suite in universal scope, '+Suite.SCENARIOS.length+' scenarios on seeds '+CI_SEEDS.join(', ')+' ('+3*battles+' battles: twice the same input, once reversed); '+
    'equivalence with ConquerCombat.tick on '+CI_EQUIVALENCE.join(', ')+' (seed 1) and two-hosts-vs-one with the factions of the game; the steps of #339 on the settlement session; '+
    'module contract, declined inputs, 400 scenes, neutral labels, 20 random battles, worn regiments, force ratios, endings, outcomes of hand-made states, the Valle del Guado through '+
    'hook and applyBattle, a real assault.');
  if(!full&&!text)console.log('Only with --full (manual, not in CI): suite seeds '+Suite.SEEDS.filter(s=>!CI_SEEDS.includes(s)).join(', ')+'; equivalence on the other '+
    (Suite.SCENARIOS.length-CI_EQUIVALENCE.length)+' scenarios and at step .05 s; force ratios on 20 seeds; 7 decided scenarios at step 1/60 s; 390 v 390 and 10000 v 8000 men; two scripted games of 120 days.');
  if(failures.length){console.log('FAILED '+failures.length+':\n  '+failures.join('\n  '));process.exitCode=1;}
  else console.log('PASS campaign CAMPAL adapter'+(text?' (partial run)':full?' (full run)':''));
}
if(process.argv[2]==='child')child();
else main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1;});
