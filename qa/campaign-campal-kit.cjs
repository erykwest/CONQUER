'use strict';
// Node loader of the CAMPAL adapter march/campaign-campal.js (P2-e, issue #338): the combat scripts of the game, unchanged,
// with private dice. This is a helper module, not a *-regression.cjs test. Contract: docs/campaign.md, «Battaglia CAMPAL».
//   createKit()          one battle's private instances of the combat scripts, for Campal.headlessHost
//   campalResolve        the ready resolver: hooks.resolveBattle of ConquerCampaign.advance, Suite.run(campalResolve, ...)
//   resolverWith(o)      the same with some numbers of Campal.TUNING replaced
//   createSession(scene) the whole settlement session as a host: slower, the reference of the equivalence test; load(scene)
//                        puts another battle on its field
//   hash(host)           digest of every man of a host, to compare two hosts
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const Campal=require('../march/campaign-campal.js');
const ROOT=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(ROOT,file),'utf8');
const MODULES=Object.freeze(['src/spatial-grid.js','src/settlement-combat-rules.js','src/combat-formation/formation-core.js',
  'src/combat-formation/formation-ai.js','src/combat-formation/formation-group.js','src/combat-formation/formation-strategist.js',
  'src/combat-formation/formation-commander.js','src/combat-formation/formation-game.js']);

function mulberry(seed){
  let a=seed|0;
  return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
}
// A copy of Math with another random: the Math of the caller is never touched.
function mathWith(random){
  const M={};
  for(const k of Object.getOwnPropertyNames(Math))M[k]=Math[k];
  M.random=random;
  return M;
}

// Compiled once per process, instantiated once per battle. vm.compileFunction and not a vm context (the harness of
// qa/mass-battle-regression.cjs, used below by createSession): every global read in a contextified scope goes through an
// interceptor, and the same battle takes two to three times as long.
let compiled=null;
function createKit(){
  compiled=compiled||MODULES.map(file=>vm.compileFunction(read(file),['window','globalThis','self','Math','module','performance','Date'],
    {filename:path.join(ROOT,file)}));
  const window={};window.window=window;
  let dice=null;
  const M=mathWith(()=>{if(!dice)throw new Error('campal: dice before the seed');return dice();});
  // module, performance and Date are undefined on purpose: no CommonJS export, no clock
  for(const load of compiled)load.call(window,window,window,window,M);
  return {window,Math:M,formations:window.ConquerFormationGame,rules:window.ConquerCombatRules,seed(n){dice=mulberry(n);}};
}

// The settlement session of the game with the scene in it: the vm harness of qa/urban-regression.cjs (cut before its
// tests, as the formation regressions do), then load(). tick(dt) is the real ConquerCombat.tick on empty flat ground, by day,
// with a simulated clock. The combat rules draw from the dice of the first scene as in a kit; whatever else the session draws
// comes from a second stream.
// load(scene, own) is what a page has to do before every battle (docs/campaign.md, «Uso da #339»): empty the field, reset the
// regiments, restore. own = the side that goes in ConquerCombat units, the player's list; the other is in enemy. By default
// the west side, the order of the light host: only that one can be compared man by man.
const SESSION_FILES=Object.freeze(['src/spatial-grid.js','src/settlement-architecture.js','src/settlement-combat-appearance.js',
  'src/combat-formation/formation-core.js','src/combat-formation/formation-ai.js','src/combat-formation/formation-group.js',
  'src/combat-formation/formation-strategist.js','src/combat-formation/formation-commander.js',
  'src/combat-formation/formation-game.js']);
function createSession(scene,own){
  const harness=read('qa/urban-regression.cjs').split('let passed=0;')[0];
  // __dirname first: the harness reads the sources relative to it
  const {sandbox,run}=new Function('require','__dirname',harness+'\nreturn {sandbox,run};')(require,path.join(ROOT,'qa'));
  let now=1e6;
  sandbox.performance={now:()=>now};
  sandbox.qaCampal={rulesMath:mathWith(mulberry(scene.dice)),random:mulberry(99)};
  for(const file of SESSION_FILES)run(read(file));
  run('(function(Math){'+read('src/settlement-combat-rules.js')+'\n})(qaCampal.rulesMath)');
  run('Math.random=qaCampal.random');
  const W=sandbox.window,combat=W.ConquerCombat;
  function load(scene,own=scene.west){
    Object.assign(sandbox.qaCampal,{units:scene.units[own],enemy:scene.units[own==='attacker'?'defender':'attacker']});
    run(`State.biome='test';State.environment=[];State.relief=null;State.clock={day:20.45,speed:1};
      State.daylightOverride='day';State.seasonOverride='summer';State.weatherOverride='sun';
      State.village={founded:true,wellId:'well',nextGrowthDay:1e9};State.structures=[{id:'well',type:'well',x:20,y:20}];
      window.ConquerSiege.restore(null);window.ConquerCombatRules.reset();window.ConquerFormationGame.reset();
      window.ConquerCombat.restore({version:2,units:qaCampal.units,enemy:qaCampal.enemy,zones:false,strokes:[],storms:[],
        wolvesSpawnedFor:State.seed+':well:packs-v3'});
      window.ConquerCombat.threatState().lastDay=1e9;invalidateNavigation()`);
  }
  load(scene,own);
  return {window:W,load,formations:W.ConquerFormationGame,rules:W.ConquerCombatRules,units:()=>combat.units().concat(combat.enemy()),
    tick(dt){now+=dt*1000;combat.tick(dt);}};
}
// Position, facing, wounds, armour and lost horse of every man, in roster order.
const hash=host=>crypto.createHash('md5').update(JSON.stringify(host.units().map(u=>
  [u.id,u.x,u.y,u.facing,u.stats&&u.stats.hp,u.stats&&u.stats.armor,!!u.dismounted]))).digest('hex');

const resolverWith=overrides=>Campal.resolver(createKit,overrides);
module.exports=Object.freeze({ROOT,MODULES,createKit,createSession,hash,campalResolve:resolverWith(),resolverWith});
