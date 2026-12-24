'use strict';
// Battle AI arena: AI against AI in the real Combat Engine and the real rules (Node VM, no GPU).
// The measure of the three AI levels (unit, commanded group, strategist): mirrored armies, every
// seed fought twice with the sides swapped, so neither the ground nor the side favours anyone.
//
//   node qa/battle-ai-arena.cjs [--a 3:auto] [--b 0:center_wings] [--armies mixed,campal]
//                               [--seeds 4] [--jobs 6] [--seconds 240] [--json file] [--verbose]
//                               [--ai dir]   take the formation-*.js files from another directory
//                               [--weather rain]   sun (default), rain, storm, snow, fog, wind
//
// A contender is `level:doctrine`: level 0 = the AI before the three levels, 1 = unit, 2 = unit and
// group, 3 = unit, group and strategist; doctrine = a doctrine of the general (formation-commander.js),
// or `attack` / `defend` (the army AI of formation-ai.js, no general). `3:auto/centre` = the strategist
// held to one plan.
// Not a regression by itself: qa/combat-formation-strategist-regression.cjs runs a short fixed match.
const fs=require('node:fs'),path=require('node:path'),{fork}=require('node:child_process');

// ---- armies: [role, kind, profile, blocks, men, files] from the front line back, wings last ----
const ARMIES={
  // the balanced army: pikes and men-at-arms, bows and crossbows, two cavalry wings
  mixed:[['infantry','infantry',null,3,15,5],['manAtArms','infantry',null,2,15,5],['archer','archer',null,2,12,6],['crossbowman','archer','crossbow',1,12,6],['knight','knight',null,2,8,4]],
  // the CAMPAL roster (dev-campal-battle.js): 14 regiments, mostly levies
  campal:[['levySpear','infantry',null,5,20,4],['infantry','infantry',null,3,15,5],['manAtArms','infantry',null,1,20,4],['levyArcher','archer',null,2,20,5],['archer','archer',null,2,15,5],['knight','knight',null,1,10,5]],
  // much cavalry, little foot
  riders:[['infantry','infantry',null,2,15,5],['archer','archer',null,1,12,6],['knight','knight',null,4,8,4]],
  // foot only: pikes, levies, bows
  foot:[['infantry','infantry',null,3,15,5],['levySpear','infantry',null,3,20,5],['archer','archer',null,2,15,5]],
  // a small fight: one line of three, one cavalry
  small:[['infantry','infantry',null,2,15,5],['levySpear','infantry',null,1,20,5],['archer','archer',null,1,12,6],['knight','knight',null,1,8,4]]
};

// Names every script reads all the time: in a VM context a global goes through a slow interceptor, a
// script-level constant does not (a third of the time of a battle; the results are the same).
const FAST='Math,Map,Set,Object,Array,Number,String,JSON,Float32Array,Float64Array,Int32Array,Uint8Array'.split(',').map(n=>n+'=globalThis.'+n).join(',');
function loadGame(aiDir=process.env.ARENA_AI||''){
  const root=path.join(__dirname,'..');
  const harness=fs.readFileSync(path.join(__dirname,'urban-regression.cjs'),'utf8').split('let passed=0;')[0].replace('function run(s)',()=>"vm.runInContext('const "+FAST+"',context);\nfunction run(s)");
  const files=['src/settlement-architecture.js','src/spatial-grid.js','src/combat-formation/formation-core.js','src/combat-formation/formation-ai.js','src/combat-formation/formation-group.js','src/combat-formation/formation-strategist.js','src/combat-formation/formation-commander.js','src/combat-formation/formation-game.js']
    .map(f=>aiDir&&f.includes('/formation-')?path.join(aiDir,path.basename(f)):path.join(root,f)).filter(f=>fs.existsSync(f));
  return new Function('require','__dirname','files',harness+`
    for(const f of files)run(fs.readFileSync(f,'utf8'));
    // without --weather the file is not even loaded: the rules and the engine then take good weather
    if(process.env.ARENA_WEATHER){run(fs.readFileSync(__dirname+'/../src/settlement-weather.js','utf8'));run('State.weatherOverride='+JSON.stringify(process.env.ARENA_WEATHER))}
    let T=1e6;sandbox.performance={now:()=>(T+=.0005)};
    run("var __s=1;Math.random=function(){__s=(__s+0x6d2b79f5)>>>0;let t=__s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}");
    return{W:context.window,seed:n=>run('__s='+(n>>>0)),tick(dt){T+=dt*1000;run('window.ConquerCombat.tick('+dt+')')},
      reset(units,enemy){sandbox.qaU=units;sandbox.qaE=enemy;
        run("State.environment=[];State.relief=null;State.clock={day:20.45,speed:1};State.daylightOverride='day';State.village={founded:true,wellId:'well'};State.structures=[{id:'well',type:'well',x:150,y:150}];window.ConquerSiege.restore(null);window.ConquerFormationGame.reset();window.ConquerCombat.restore({version:2,units:qaU,enemy:qaE,zones:false,strokes:[],storms:[],wolvesSpawnedFor:State.seed+':well:packs-v3'});window.ConquerCombat.threatState&&(window.ConquerCombat.threatState().lastDay=1e9);invalidateNavigation()")}};
  `)(require,__dirname,files);
}

const CX=100,CY=100,GAP=36;   // half distance between the front lines / 2
function deploy(army,sign,prefix,faction){
  const men=[],regs=[];
  const foot=[],shoot=[],wing=[];
  for(const [role,kind,profile,blocks,n,files] of army)for(let b=0;b<blocks;b++)(kind==='knight'?wing:kind==='archer'?shoot:foot).push({role,kind,profile,n,files,id:prefix+(profile||role)+b});
  const place=(list,depth,pitch)=>list.forEach((g,i)=>{g.depth=depth;g.lat=(i-(list.length-1)/2)*pitch});
  // foot in one line of at most six, the rest in a second line; bows behind; cavalry on the wings
  place(foot.slice(0,6),GAP/2,5);place(foot.slice(6),GAP/2+12,6);place(shoot,GAP/2+6,6.5);
  const half=Math.min(6,foot.length)*2.5+4;
  wing.forEach((g,i)=>{g.depth=GAP/2+3;g.lat=(i%2?1:-1)*(half+(i>>1)*6)});
  for(const g of [...foot,...shoot,...wing]){
    const k=g.kind==='knight',sx=k?.9:.6,sy=k?1.3:.7,ids=[];
    for(let i=0;i<g.n;i++){
      const u={id:g.id+'-'+i,faction,kind:g.kind,combatKind:g.kind,troopRole:g.role,x:CX+sign*(g.depth+Math.floor(i/g.files)*sy),y:CY+g.lat*-sign+(i%g.files-(g.files-1)/2)*sx,facing:sign<0?0:Math.PI,target:null};
      if(g.profile)u.profile=g.profile;men.push(u);ids.push(u.id);
    }
    regs.push({id:g.id,ids,files:g.files,men:g.n,role:g.role});
  }
  return{men,regs};
}

const VALUE={cavalry:3,infantry:1,archer:1,horseArcher:1.5};
function battle(G,job){
  const FGof=()=>G.W.ConquerFormationGame,sides=[job.left,job.right];
  const L=deploy(ARMIES[job.army],-1,'L-','realm'),R=deploy(ARMIES[job.army],1,'R-','dev_hostile');
  // the same army, but for a handicap: share of the men taken from one side's regiments
  G.seed(job.seed*7919+13);G.reset(L.men,R.men);
  const FG=FGof(),names=['realm','dev_hostile'];
  for(const [d,h] of [[L,0],[R,Math.PI]])for(const r of d.regs){const o=FG.formRegiment(r.ids,{id:r.id,frontage:r.files,heading:h});if(!o.ok||o.size!==r.men)throw Error('regiment '+r.id+' '+JSON.stringify(o))}
  const E=FG.engine(),ai=FG.ai(),K=FG.commander();
  // an open field: nothing blocks and every route is a straight line, so the game's terrain sampling
  // and router (a third of the time of a battle here) give the same answers for nothing
  if(!job.terrain){FG.world.blocked=(x,y)=>x<4||y<4||x>196||y>196;FG.world.route=(a,b)=>[{x:a.x,y:a.y},{x:b.x,y:b.y}]}
  sides.forEach((s,i)=>{
    const [lv,doc]=s.split(':');
    if(ai.setLevel)ai.setLevel(names[i],+lv);else if(+lv>0)throw Error('this build has no AI levels');
    if(doc==='attack'||doc==='defend')ai.setDoctrine(names[i],doc);
    else{const [d,only]=doc.split('/');ai.setDoctrine(names[i],'commander');K.configure(names[i],only?{doctrine:d,options:{only}}:{doctrine:d})}
  });
  const start={},all=E.regiments.slice();
  for(const n of names)start[n]=all.filter(r=>r.side===n).reduce((s,r)=>s+r.alive*VALUE[r.unitClass],0);
  const strength=n=>all.filter(r=>r.side===n&&E.get(r.id)).reduce((s,r)=>s+(r.routed?.25:1)*r.alive*r.hpShare*VALUE[r.unitClass],0)/start[n];
  const fighting=n=>E.regiments.some(r=>r.side===n&&r.alive>0&&!r.routed);
  const flank={realm:0,dev_hostile:0},front={realm:0,dev_hostile:0};
  const DT=.1,max=job.seconds/DT;let t=0,aiMs=0,seen=-1;
  // the cost of the AI alone: its two ticks, timed
  for(const o of [ai,K])if(o){const f=o.tick;o.tick=dt=>{const a=process.hrtime.bigint();f(dt);aiMs+=Number(process.hrtime.bigint()-a)/1e6}}
  for(;t<max;t++){
    G.tick(DT);
    if(E.tickCount!==seen){seen=E.tickCount;for(const ev of E.events)if(ev.type==='impact'&&!ev.countered){const r=E.get(ev.id);if(r)(ev.side==='front'?front:flank)[r.side]++}}
    if(t%10===0&&(!fighting(names[0])||!fighting(names[1])))break;
    if(t%10===0&&K&&names.some(n=>K.info(n).withdrawing))break;
  }
  const s=names.map(strength),gone=names.map((n,i)=>!fighting(n)||!!K?.info(n).withdrawing);
  const d=s[0]-s[1];
  const win=gone[0]!==gone[1]?(gone[1]?0:1):Math.abs(d)<.1?-1:d>0?0:1;
  return{...job,winner:win<0?'draw':win===0?'left':'right',left_s:+s[0].toFixed(3),right_s:+s[1].toFixed(3),t:Math.round(t*DT),decided:gone[0]!==gone[1],
    flankL:flank.realm,flankR:flank.dev_hostile,frontL:front.realm,frontR:front.dev_hostile,aiMsPerS:+(aiMs/Math.max(1,t*DT)).toFixed(3),
    log:job.verbose?{ai:ai.log.slice(-30),k:K.log.slice(-30)}:undefined};
}

if(process.send&&process.argv[2]==='--worker'){
  // a new game for every battle: clocks and counters of the one before would change the next a little, and
  // the same command must always give the same numbers
  process.on('message',job=>{if(!job)process.exit(0);let r;try{r=battle(loadGame(),job)}catch(e){r={...job,error:e.stack}}process.send(r)});
  process.send({ready:true});
}else if(require.main===module){
  const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]};
  const A=arg('a','3:auto'),B=arg('b','0:center_wings'),armies=arg('armies','mixed,campal,riders,foot,small').split(','),seeds=+arg('seeds','4'),first=+arg('first','1'),jobsN=Math.min(8,+arg("jobs","6")),seconds=+arg('seconds','240'),verbose=process.argv.includes('--verbose');
  if(arg('ai'))process.env.ARENA_AI=path.resolve(arg('ai'));
  if(arg('weather'))process.env.ARENA_WEATHER=arg('weather');
  const queue=[];
  for(const b of B.split(','))for(const army of armies)for(let s=first;s<first+seeds;s++)for(const swap of [0,1])queue.push({army,seed:s,seconds,b,left:swap?b:A,right:swap?A:b,swap,verbose});
  const out=[],t0=Date.now();let live=0;
  const finish=()=>{
    const rows=[];
    for(const b of B.split(','))for(const army of [...armies,'TOTAL']){
      const l=out.filter(r=>!r.error&&r.b===b&&(army==='TOTAL'||r.army===army));if(!l.length)continue;
      const mine=r=>r.swap?'right':'left';
      const w=l.filter(r=>r.winner===mine(r)).length,d=l.filter(r=>r.winner==='draw').length,avg=f=>l.reduce((n,r)=>n+f(r),0)/l.length;
      rows.push({vs:b,army,games:l.length,win:w,draw:d,loss:l.length-w-d,'win%':Math.round(100*w/l.length),
        left:+avg(r=>r.swap?r.right_s:r.left_s).toFixed(2),foeLeft:+avg(r=>r.swap?r.left_s:r.right_s).toFixed(2),
        flank:+avg(r=>r.swap?r.flankR:r.flankL).toFixed(1),foeFlank:+avg(r=>r.swap?r.flankL:r.flankR).toFixed(1),secs:Math.round(avg(r=>r.t)),aiMsPerS:+avg(r=>r.aiMsPerS).toFixed(2)});
    }
    console.log(A+' against '+B+' · '+out.length+' battles in '+((Date.now()-t0)/1000).toFixed(0)+' s');console.table(rows);
    const bad=out.filter(r=>r.error);if(bad.length){console.error(bad.length+' errors, first:\n'+bad[0].error);process.exitCode=1}
    if(verbose)for(const r of out)console.log(JSON.stringify(r));
    if(arg('json'))fs.writeFileSync(arg('json'),JSON.stringify(out));
  };
  for(let i=0;i<Math.min(jobsN,queue.length);i++){
    const w=fork(__filename,['--worker'],{stdio:['ignore','ignore','inherit','ipc']});live++;
    w.on('message',m=>{if(!m.ready)out.push(m);const j=queue.shift();if(j)w.send(j);else w.send(null)});
    w.on('exit',c=>{if(c)process.exitCode=1;if(!--live)finish()});
  }
}
module.exports={ARMIES,loadGame,battle};
