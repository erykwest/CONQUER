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
  State.clock.speed = 0;
  State.clock.day = 20.45;
  State.daylightOverride = 'day';
  State.seasonOverride = 'summer';
  State.weatherOverride = 'sun';
  State.biome = 'test';
  State.environment = [];
  State.relief = {hills: [], seed: 12345};
  clearReliefBandCache();
  State.fire = State.siege = null;
  State.village = {...State.village, founded: true, wellId: 'battle-well', nextGrowthDay: 1e9};
  State.structures = [{id: 'battle-well', type: 'well', x: 130, y: 130}];
  ConquerSiege.restore(null);
  const groups=[
    {label:'fanti_leva',role:'levySpear',kind:'infantry',blocks:5,size:20,cols:4,depth:2,centers:[-4.4,-2.2,0,2.2,4.4]},
    {label:'fanti',role:'infantry',kind:'infantry',blocks:3,size:15,cols:5,depth:5,centers:[-3,0,3]},
    {label:'arcieri_leva',role:'levyArcher',kind:'archer',blocks:2,size:20,cols:5,depth:9.5,centers:[-3,3]},
    {label:'arcieri',role:'archer',kind:'archer',blocks:2,size:15,cols:5,depth:12,centers:[-3,3]},
    {label:'armigeri',role:'manAtArms',kind:'infantry',blocks:1,size:20,cols:4,depth:7.5,centers:[0]},
    {label:'cavalieri',role:'knight',kind:'knight',blocks:1,size:10,cols:5,depth:4,centers:[11]}
  ];
  function team(prefix, faction, sign) {
    const result=[];
    for(const group of groups)for(let block=0;block<group.blocks;block++)for(let i=0;i<group.size;i++){
      const knight=group.kind==='knight',sx=knight?1.1:.38,sy=knight?1.6:.4;
      const lookId=group.role+'-'+block+'-'+i;
      const u={id:prefix+group.label+'-'+block+'-'+i,faction,kind:group.kind,combatKind:group.kind,troopRole:group.role,lookId,
        benchmarkGroup:group.label,benchmarkBlock:block,x:100+sign*(group.depth+Math.floor(i/group.cols)*sy),
        y:100+group.centers[block]+(i%group.cols-(group.cols-1)/2)*sx,target:null,facing:sign<0?0:Math.PI};
      if(group.role==='levySpear'||group.role==='levyArcher'){
        const type=group.role==='levySpear'?'peasant':'artisan',pal=ConquerWardrobe.classPalette(type),h=peasantHash(lookId);
        u.wardrobeColors=[pal[h%pal.length],pal[(h+2)%pal.length]];
        u.wardrobeOutfit=levyOutfit({id:lookId,kind:type,sex:'male',age:'adult',colors:u.wardrobeColors});
      }
      if(group.role==='manAtArms')u.manAtArmsKit=manAtArmsKit(lookId);
      if(knight)u.equipment={helmet:'greathelm',shield:'kite',crest:knightCrestKind(lookId)};
      result.push(u);
    }
    return result;
  }
  State.policies={...State.policies,unitHelmet:'cap',unitShield:'oval'};
  ConquerFormationGame.reset();
  ConquerCombat.restore({version: 2, units: team('D-', undefined, -1), enemy: team('A-', 'dev_hostile', 1),
    fog: false, zones: false, strokes: [], storms: [],
    wolvesSpawnedFor: State.seed + ':battle-well:packs-v3'});
  // An empty open-field fixture with no random waves during this match.
  ConquerCombat.threatState().lastDay = 1e9;
  ConquerWallWalk.invalidate();
  invalidateNavigation();
  invalidateSceneCache();
  const sides = [State.combat.units, State.combat.enemy], soldiers = sides.flat();
  const regiments=[];
  for(const [side,prefix,sign] of [[sides[0],'D-',-1],[sides[1],'A-',1]])for(const group of groups)for(let block=0;block<group.blocks;block++){
    const members=side.filter(u=>u.benchmarkGroup===group.label&&u.benchmarkBlock===block),id=prefix+group.label+'-'+block;
    const result=ConquerFormationGame.formRegiment(members.map(u=>u.id),{id,formation:'block',frontage:group.cols,heading:sign<0?0:Math.PI,
      anchor:{x:100+sign*group.depth,y:100+group.centers[block]},spacing:{x:group.kind==='knight'?1.1:.38,y:group.kind==='knight'?1.6:.4},
      radius:group.kind==='knight'?.42:.15,reach:group.kind==='knight'?.6:.32,standardBearerId:members[Math.floor((group.cols-1)/2)].id});
    if(!result.ok||result.size!==group.size)throw Error('Regiment construction '+id+JSON.stringify(result));
    regiments.push({id,role:group.role,side:sign<0?'D':'A',members:members.map(u=>u.id),size:members.length,standardBearerId:members.find(u=>u.standardBearer)?.id});
  }
  if(regiments.length!==28||regiments.some(r=>!r.standardBearerId)||soldiers.some(u=>!ConquerFormationGame.owns(u)))throw Error('Incomplete regiment roster');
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
      const orders=[];
      for(const r of regiments){const opposite=(r.side==='D'?'A-':'D-')+r.id.slice(2);
        if(r.role==='archer'||r.role==='levyArcher'){
          const core=ConquerFormationGame.engine().get(r.id),point={x:100+(r.side==='D'?-1:1)*(r.role==='archer'?10:8),y:core.ay};
          orders.push({id:r.id,mode:'move-to-bow-range',result:ConquerFormationGame.move(r.id,point)});
        }else orders.push({id:r.id,mode:'charge',target:opposite,result:ConquerFormationGame.charge(r.id,opposite)});
      }
      m.orders=orders;m.ordersIssued=true;
      if(orders.some(o=>!o.result?.ok))throw Error('Invalid regiment orders');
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
