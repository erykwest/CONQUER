'use strict';
// Executed inside the production game page. Only the fixture and timing probes live here.
exports.install = function install() {
  let state = 12345;
  Math.random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
  localStorage.setItem('conquer.seed.0.0', '12345'); localStorage.setItem('conquer.gore.v1','1');
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(type, ...rest) {
    const gl = getContext.call(this, type, ...rest);
    if (type === 'webgl2' && gl) window.__battleGL = gl;
    return gl;
  };
};

exports.setup = function setup(options = {}) {
  // The battle itself is the DEV scenario «Campal battle» (src/dev-campal-battle.js).
  const {groups,regiments,soldiers,sides}=ConquerCampalBattle.build();
  draw();
  const initial = soldiers.map(u => {
    const stats = ConquerCombatRules.ensure(u, u.kind);
    return {id:u.id, kind:u.kind, faction:u.faction, x:u.x, y:u.y, group:u.benchmarkGroup,block:u.benchmarkBlock,troopRole:u.troopRole,regimentId:u.regimentId,standardBearer:!!u.standardBearer,appearance:ConquerCombatAppearance.lookOf(u),renderType:ConquerCombatAppearance.typeOf(u),stats:{...stats}};
  });
  if (soldiers.length !== 490 || sides.some(a=>a.length!==245) || initial.slice(0,245).some((u,i)=>JSON.stringify(u.stats)!==JSON.stringify(initial[i+245].stats)))
    throw Error('Roster mismatch');
  const rect = wrap.getBoundingClientRect();
  State.view.scale = 1.65;
  for (let i=0; i<4; i++) {
    const p = w2s({x:100,y:100},0);
    State.view.x += rect.width/2-p.x;
    State.view.y += rect.height/2-p.y;
  }
  draw();
  draw();
  const visibleCenters = soldiers.filter(u=>{
    const q=w2s(u,0);
    return q.x>=0 && q.y>=0 && q.x<rect.width && q.y<rect.height;
  }).length;
  const gl = window.__battleGL;
  if (!gl || ConquerWorld3D.status().failed) throw Error('World WebGL unavailable');
  const debug=gl.getExtension('WEBGL_debug_renderer_info');
  const timer=options.disableTimer ? null : gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const config={
    groups,regiments,formationVersion:ConquerFormation.version,rosterPerSide:245, casualtyStop:123, initial, visibleCenters, figures:ConquerWorld3D.frameFigures().map(f=>f.id),
    visibility:document.visibilityState, camera:{...State.view}, profiles:ConquerCombatRules.PROFILES,seed:State.seed,
    viewport:[innerWidth,innerHeight], dpr:devicePixelRatio, drawingBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],
    gpu:debug&&gl.getParameter(debug.UNMASKED_RENDERER_WEBGL), glVersion:gl.getParameter(gl.VERSION),
    timerAvailable:!!timer, glOptions:gl.getContextAttributes(), profile:ConquerCombatRules.PROFILES.infantry
  };
  if (visibleCenters!==490 || config.visibility!=='visible') throw Error('Camera or window visibility');
  const now=()=>performance.now();
  const m=window.bench={config, phase:'warmup', active:false, done:false, sim:0, events:[], ticks:[],
    draws:[], raf:[], simulationFrames:[], gpu:[], memory:[], timeline:[], leaves:[],
    ruleUpdates:[], pending:[], invalidGPU:0, foreignMax:0, glCalls:0};
  let rng=12345, nextSample=0, lastHP=3880, lastDamageSim=0, stageStart=0;
  const gameRandom=Math.random;
  const combatRandom=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
  m.attacks=[];m.archery=[];m.deaths=[];m.ruleSequence=0;
  const realStrike=ConquerCombatAnim.strike;
  ConquerCombatAnim.strike=function(u,v,delay=0){
    if(m.active)m.attacks.push({t:now(),sim:m.sim,rule:m.ruleSequence,id:u.id,target:v?.id,group:u.benchmarkGroup,kind:u.kind,delay,
      distance:v?Math.hypot(u.x-v.x,u.y-v.y):null,friendly:v?u.id[0]===v.id[0]:null});
    return realStrike.apply(this,arguments);
  };
  const realDied=ConquerGore.died;
  ConquerGore.died=function(u,delay,foe){
    if(m.active)m.deaths.push({t:now(),sim:m.sim,id:u.id,group:u.benchmarkGroup,kind:u.kind,delay,foe:foe?.id});
    return realDied.apply(this,arguments);
  };
  const hooked=new WeakSet();
  function hookShooters(list,targets,visibleFn){
    for(const shooter of list||[]){
      if(hooked.has(shooter))continue;hooked.add(shooter);
      const original=shooter.onLoose;
      shooter.onLoose=function(target,hit){
        if(m.active){
          const d=Math.hypot(shooter.x-target.x,shooter.y-target.y),range=ConquerCombatRules.shooterRange(shooter,target);
          let nearest=null;
          if(m.archery.length%6===0){
            let distance=Infinity;
            for(const e of targets){if(e.defeated||e.stats?.hp<=0||e.routing||e.neutral)continue;
              const gap=Math.hypot(shooter.x-e.x,shooter.y-e.y);
              if(gap<distance&&gap<=ConquerCombatRules.shooterRange(shooter,e)&&visibleFn(e,shooter)){nearest=e.id;distance=gap}
            }
          }
          m.archery.push({t:now(),sim:m.sim,rule:m.ruleSequence,id:shooter.owner?.id||shooter.id,group:shooter.owner?.benchmarkGroup,
            target:target.id,hit,distance:d,range,nearest,deadTarget:!!target.defeated||target.stats?.hp<=0,routingTarget:!!target.routing,
            friendly:shooter.owner?.id?.[0]===target.id?.[0],nativeOnLoose:!!original});
        }
        return original?.apply(this,arguments);
      };
    }
  }
  const before=ConquerCombat.tick;
  const originalRules=ConquerCombatRules.update;
  ConquerCombatRules.update=function(...args){
    if (!m.active) return originalRules.apply(this,args);
    m.ruleSequence++;
    hookShooters(args[3],args[2],args[4]);hookShooters(args[6],args[1],args[7]||args[4]);
    const t=now();
    try {return originalRules.apply(this,args)} finally {m.ruleUpdates.push([t,m.phase,now()-t])}
  };
  function phase(name,t) {
    m.phase=name;
    m.events.push({phase:name,t,sim:m.sim});
  }
  function counts() {
    let d=0,a=0,hpD=0,hpA=0,engaged=0;
    for (const u of soldiers) {
      if(u.stats.hp<=0 || u.defeated) continue;
      if(u.id.startsWith('D-')) {d++;hpD+=u.stats.hp} else {a++;hpA+=u.stats.hp}
      if(u.engaged) engaged++;
    }
    return {d,a,hpD,hpA,engaged};
  }
  function finish(reason,t,c){
    m.reason=reason; m.end=t; m.finalCounts=c;
    m.final=soldiers.map(u=>({id:u.id,group:u.benchmarkGroup,kind:u.kind,hp:u.stats.hp,defeated:!!u.defeated,x:u.x,y:u.y,damage:u.damageDealt||0}));
    m.goreFinal=ConquerGore.snapshot();m.formationsFinal=ConquerFormationGame.regiments();m.formationEvents=ConquerFormationGame.engine().events; State.clock.speed=0; m.active=false; m.done=true;
  }
  ConquerCombat.tick=function(dt){
    if (!m.active) return before.call(this,dt);
    const p=m.phase;
    if(!m.ordersIssued){
      m.orders=ConquerCampalBattle.orders(regiments);m.ordersIssued=true;
    }
    Math.random=combatRandom;
    const t=now();
    try {before.call(this,dt)} finally {Math.random=gameRandom}
    const end=now();
    m.ticks.push([t,p,end-t,dt]);
    m.sim+=Math.min(.25,dt);
    const c=counts(), hp=c.hpD+c.hpA;
    if (hp<lastHP) {lastHP=hp;lastDamageSim=m.sim}
    if(p==='avvicinamento' && (c.engaged || hp<3880)) phase('mischia',end);
    if(m.phase==='mischia' && Math.min(c.d,c.a)<=147) phase('conclusione',end);
    if(c.d===0 || c.a===0) finish('eliminazione',end,c);
    else if(Math.min(c.d,c.a)<=122) finish('50-percent-casualties',end,c);
    else if(m.sim-lastDamageSim>180 || m.sim>1200) finish('watchdog',end,c);
    const extra=Math.abs(State.combat.units.length-245)+Math.abs(State.combat.enemy.length-245);
    m.foreignMax=Math.max(extra,m.foreignMax);
    if(extra && m.active) finish('roster cambiato',end,c);
  };
  for(const name of ['drawArrays','drawElements','drawRangeElements','drawArraysInstanced','drawElementsInstanced']){
    const fn=gl[name];
    gl[name]=function(...args){if(m.active)m.glCalls++;return fn.apply(this,args)};
  }
  function pollGPU(){
    if(!timer||!m.pending.length)return;
    if(gl.getParameter(timer.GPU_DISJOINT_EXT)){
      for(const {q} of m.pending)gl.deleteQuery(q);
      m.invalidGPU+=m.pending.length;m.pending.length=0;return;
    }
    while(m.pending.length && gl.getQueryParameter(m.pending[0].q,gl.QUERY_RESULT_AVAILABLE)){
      const {q,t,p}=m.pending.shift();
      m.gpu.push([t,p,gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6]);gl.deleteQuery(q);
    }
  }
  const nativeDraw=draw;
  draw=function(...args){
    if(!m.active)return nativeDraw.apply(this,args);
    const p=m.phase, initialCalls=m.glCalls;
    const query=timer && m.draws.length%12===0 && m.pending.length<4 && gl.createQuery();
    if(query)gl.beginQuery(timer.TIME_ELAPSED_EXT,query);
    const t=now();
    try{return nativeDraw.apply(this,args)}finally{
      const end=now();
      if(query){gl.endQuery(timer.TIME_ELAPSED_EXT);m.pending.push({q:query,t,p})}
      m.draws.push([t,p,end-t,m.glCalls-initialCalls]);
    }
  };
  const nativeFrame=simulationFrame;
  simulationFrame=function(...args){
    const active=m.active, p=m.phase, t=now();
    try{return nativeFrame.apply(this,args)} finally {
      if(active)m.simulationFrames.push([t,p,now()-t]);
    }
  };
  let lastRequest=-Infinity;
  function monitor(ts){
    if(m.active){
      m.raf.push([ts,m.phase]);
      if(m.phase==='schieramento' && ts-lastRequest>=1000/30){
        lastRequest=ts;requestSceneDraw();
      }
      if(ts>=nextSample){
        const c=counts();
        const live=soldiers.filter(u=>!u.defeated && u.stats.hp>0);
        const byGroup={};
        for(const u of soldiers){const key=(u.id.startsWith('D-')?'D-':'A-')+u.benchmarkGroup;
          const r=byGroup[key]??={live:0,dead:0,routing:0,engaged:0,damage:0,attackPose:0,fallPose:0};
          r.damage+=u.damageDealt||0;
          if(u.defeated||u.stats.hp<=0)r.dead++;else{r.live++;r.routing+=!!u.routing;r.engaged+=!!u.engaged}
          const pose=ConquerCombatAnim.pose(u,0,w2sRaw(u,0),null);r.attackPose+=Math.abs(pose.attack||0)>.05;r.fallPose+=(pose.fall||0)>0;
        }
        m.timeline.push({t:ts,phase:m.phase,sim:m.sim,...c,visible:document.visibilityState,
          regiments:ConquerFormationGame.regiments(),flags:soldiers.filter(u=>u.standardBearer&&!u.defeated).length,byGroup,gore:Object.fromEntries(Object.entries(ConquerGore.snapshot()).map(([k,v])=>[k,Array.isArray(v)?v.length:v])),phases:window.__conquerPerf?.drawPhases,
          overlay:window.__conquerPerf?.combatOverlayMs,worldBack:window.__conquerPerf?.world3dBackMs,worldFront:window.__conquerPerf?.world3dFrontMs,
          figures:ConquerWorld3D.frameFigures().length});
        if(performance.memory)m.memory.push([ts,m.phase,performance.memory.usedJSHeapSize,performance.memory.totalJSHeapSize]);
        nextSample=ts+1000;
      }
      if(m.phase==='schieramento' && ts-stageStart>=6000){phase('avvicinamento',now());State.clock.speed=1}
    }
    if(m.pending.length && (!m.active || m.raf.length%6===0))pollGPU();
    if(!m.done || m.pending.length)requestAnimationFrame(monitor);
  }
  requestAnimationFrame(monitor);
  m.start=()=>{stageStart=now();m.started=stageStart;m.active=true;phase('schieramento',stageStart)};
  return config;
};
