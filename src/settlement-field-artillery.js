'use strict';
// CONQUER field artillery (22/12/2026): mangonels, trebuchets and ballistas on an open field (the
// campal battle), for either side. The engines are the Blender siege models
// (settlement-siege-engines3d.js); this module aims them, times their shots and their crews, flies
// the stones and bolts and lands them. The blows are the rules' (ConquerCombatRules.blast /
// pierce / burn): «la caduta dei massi spiaccicasse la gente o facesse una sorta di piccola
// esplosione che butta a terra e fa nuvole di polvere», «le baliste trafiggano e buttino a terra»,
// «proiettili incendiari», and the crew loading the shots (ConquerSiegeEngines3D.crewPose).
//   - Crew: real combat units (troop role 'artilleryCrew', drawn unarmed) owned by the formation
//     adapter (ConquerFormationGame.adoptCrew): the Combat Engine does not move them, the rules give
//     them blows, arrows and death. While they work this module places and draws them; a man in a
//     melee, down, fleeing or dying is the combat renderer's again. No crew working: no shot.
//   - Aim: the nearest enemy regiment within range that its side sees (fog of war: the same lines
//     of sight as the archers), led for its march over the flight; a lobbed shot is held when a
//     friend stands within its blast of the aim point, a bolt when a friend stands in its lane.
//   - Time: game time (tick from the simulation, dt x speed), stepped at most STEP_S at a time, so
//     the shots and landings are the same at x1 and x16; the dust and fires pause with the battle.
// Not saved: a DEV feature of the campal scenarios (ARTIGLIERIA, dev-campal-battle.js).
(function(){
  const SE=()=>window.ConquerSiegeEngines3D,CB=()=>window.ConquerCombat,R=()=>window.ConquerCombatRules,FG=()=>window.ConquerFormationGame;
  // period: seconds from shot to shot with the full crew (the model's shot plays at its own pace,
  // only the reload is stretched); range [min,max] U; speed of the shot U/s; arc: height of the lob per
  // U; spread: aim error per U of range [along, across]; turn: rad/s the crew can swing it; release:
  // the model's phase at which the shot leaves.
  const TYPES=Object.freeze({
    mangonel:Object.freeze({model:'catapult',label:'Mangano',crew:3,period:11,range:[5,16],speed:10,arc:.3,spread:[.05,.025],turn:.6,release:.127,ammo:['stone','fire']}),
    trebuchet:Object.freeze({model:'trebuchet',label:'Trabucco',crew:4,period:18,range:[8,28],speed:12,arc:.36,spread:[.04,.02],turn:.25,release:.19,ammo:['stone','fire']}),
    ballista:Object.freeze({model:'ballista',label:'Balista',crew:3,period:8,range:[2,22],speed:30,arc:.01,spread:[0,.012],turn:.9,release:.087,ammo:['bolt','fire']})
  });
  // The blast of each shot (ConquerCombatRules.blast options): the trebuchet's stone is the heavier.
  // A block stands ~6.6 men to the U² (.38 x .4 U apart): crush .28 U is ~1.6 men under a mangonel's
  // stone, .36 U ~2.7 under a trebuchet's; the knock radius throws down most of the rest around.
  const BLASTS=Object.freeze({
    mangonel:{stone:{crush:.28,knock:.85,wound:3,force:2},fire:{crush:.22,knock:.6,wound:2,force:1}},
    trebuchet:{stone:{crush:.36,knock:1,wound:4,force:3,morale:.05,throwU:.6},fire:{crush:.3,knock:.8,wound:3,force:2,morale:.05}}
  });
  // Fire on the ground where an incendiary shot lands: radius U and seconds; a man standing in it
  // takes 1 hp with BURN_P a second, his regiment loses BURN_MORALE a second; a fire bolt also burns
  // each man it strikes for FIRE_BOLT_BURN.
  const FIRE=Object.freeze({mangonel:{r:1.1,s:10},trebuchet:{r:1.4,s:12},ballista:{r:.55,s:6}});
  const BURN_P=.2,BURN_MORALE=.008,FIRE_BOLT_BURN=2;
  const STEP_S=.1,THINK_S=.5,AIM_TOL=.06,SLIDE_S=.28,GRAVITY=2.8,RUN_U=2.2,SIGHT_S=.4;
  const HOSTILE_LIVERY={main:'#171716',alt:'#2f5fb3',mainDark:'#090909',altDark:'#1d3a6e'};
  const list=[],shots=[],dusts=[],debris=[],craters=[],fires=[],slides=[],sparks=[];
  let serial=1,clock=0,burning=[];
  const sideOf=u=>u?.faction||'realm';
  const living=u=>!!u&&!u.defeated&&!(u.stats&&u.stats.hp<=0);
  const allUnits=()=>(CB()?.units?.()||[]).concat(CB()?.enemy?.()||[]);
  const ground=p=>typeof terrainElevation==='function'?terrainElevation(p):0;
  const rnd=()=>Math.random(),gauss=()=>(rnd()+rnd()+rnd()-1.5)/.5;
  const cycleOf=e=>SE()?.CYCLE?.[e.model]||4;
  const planOf=e=>SE()?.CREW_PLAN?.[e.model];
  const angDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
  // ---------- engines ----------
  // add({type,x,y,heading,side,ammo}) -> the engine, its crew in the side's combat roster.
  // side: 'realm' or a hostile faction id (dev_hostile).
  function add(o={}){
    const T=TYPES[o.type];if(!T||!Number.isFinite(o.x)||!Number.isFinite(o.y))return null;
    const side=o.side||'realm',faction=side==='realm'?undefined:side;
    const e={id:o.id||('art-'+(serial++)),type:o.type,model:T.model,side,faction,x:o.x,y:o.y,heading:Number.isFinite(o.heading)?o.heading:0,
      ammo:T.ammo.includes(o.ammo)?o.ammo:T.ammo[0],state:'ready',t:0,period:T.period,aim:null,target:null,want:null,nextThink:0,
      crew:[],stats:{shots:0,killed:0,down:0,friendly:0,hits:0,held:0},seen:{at:-1,v:true}};
    e.agent={id:e.id,x:e.x,y:e.y,faction,kind:'artillery',engine:e.type};
    const C=CB(),roster=side==='realm'?C?.units?.():C?.enemy?.();
    for(let i=0;i<T.crew&&roster;i++){
      const lookId=e.id+'-crew-'+i,u={id:lookId,faction,kind:'infantry',combatKind:'infantry',troopRole:'artilleryCrew',lookId,
        x:e.x-Math.cos(e.heading)*.8,y:e.y-Math.sin(e.heading)*.8,target:null,facing:e.heading,artilleryCrew:e.id};
      roster.push(u);FG()?.adoptCrew?.(u);e.crew.push(u);
    }
    list.push(e);placeCrew(e,0,true);requestFrame();
    return e;
  }
  function clear(){
    for(const e of list)for(const u of e.crew)FG()?.releaseCrew?.(u);
    list.length=shots.length=dusts.length=debris.length=craters.length=fires.length=slides.length=sparks.length=frontCrew.length=0;
    burning=[];clock=0;requestFrame();
  }
  const working=u=>living(u)&&!u.engaged&&!(u.knockT>0)&&!u.routing&&!u.fleeing&&!(window.ConquerCombatAnim?.dying?.(u));
  const crewWorking=e=>e.crew.filter(working);
  const place=e=>({x:e.x,y:e.y,z:ground(e),heading:e.heading,team:e.side==='realm'?(typeof REIGN_COLOR_1==='string'?REIGN_COLOR_1:'#b53636'):HOSTILE_LIVERY.main});
  // The model's phase t seconds into a shot: the shot itself plays at the model's pace, the reload
  // (from the winding on) is stretched over the rest of the period. Loaded and cocked while ready.
  function kOf(e,t){
    if(e.state!=='cycle')return 0;
    const P=planOf(e),cyc=cycleOf(e),w=P?P.wind[0]:.2,shot=w*cyc;
    if(t<shot)return t/cyc;
    return Math.min(.9999,w+(1-w)*(t-shot)/Math.max(.1,e.period-shot));
  }
  const reloadSeconds=e=>Math.max(.5,e.period-(planOf(e)?.wind[0]||.2)*cycleOf(e));
  // The working crew to their places for the current phase (a man walks there at most RUN_U a second).
  function placeCrew(e,dt,snap=false){
    const se=SE();if(!se?.crewAt)return;
    const men=crewWorking(e),k=kOf(e,e.t);
    const poses=se.crewAt(e.model,place(e),k,{reload:reloadSeconds(e),crew:men.length||1,ammo:e.ammo});
    for(const u of e.crew)u.artilleryPose=null;
    men.forEach((u,i)=>{
      const p=poses[i];if(!p)return;
      const dx=p.x-u.x,dy=p.y-u.y,d=Math.hypot(dx,dy),step=snap?d:Math.min(d,RUN_U*dt);
      if(d>1e-4){u.x+=dx/d*step;u.y+=dy/d*step}
      if(d-step<.05){u.facing=Math.atan2(p.face.y,p.face.x);u.artilleryPose=p}
      else{u.facing=Math.atan2(dy,dx);u.artilleryStep=(u.artilleryStep||0)+step*2.6;u.artilleryPose={...p,act:'back',load:null,step:u.artilleryStep,face:{x:dx,y:dy}}}
    });
  }
  // ---------- seeing and aiming ----------
  const sight={realm:{at:-1,src:null},hostile:{at:-1,src:null}};
  function sees(side,p){
    const C=CB();if(!C?.spotted||!C.observers||!C.hostileObservers)return true;
    const s=sight[side==='realm'?'realm':'hostile'];
    if(!s.src||clock-s.at>SIGHT_S||clock<s.at){s.src=side==='realm'?C.observers():C.hostileObservers();s.at=clock}
    return C.spotted(p,s.src);
  }
  function regimentAim(r){
    let x=0,y=0,vx=0,vy=0,n=0;
    for(let i=0;i<r.members.length;i++){const m=r.members[i];if(!living(m)||m.detached)continue;x+=m.x;y+=m.y;vx+=r.vx?.[i]||0;vy+=r.vy?.[i]||0;n++}
    return n?{x:x/n,y:y/n,vx:vx/n,vy:vy/n,n}:null;
  }
  function friendNear(side,p,radius){
    for(const u of allUnits())if(sideOf(u)===side&&living(u)&&!u.neutral&&(u.x-p.x)**2+(u.y-p.y)**2<radius*radius)return true;
    return false;
  }
  function friendInLane(e,ux,uy,len){
    for(const u of allUnits()){
      if(sideOf(u)!==e.side||!living(u)||u.artilleryCrew===e.id)continue;
      const dx=u.x-e.x,dy=u.y-e.y,along=dx*ux+dy*uy;if(along<.3||along>len)continue;
      if(Math.abs(dy*ux-dx*uy)<.6)return true;
    }
    return false;
  }
  const blastRadius=e=>BLASTS[e.type]?.[e.ammo]?.knock||.9;
  // A lobbed shot is held while a friend stands within this of the aim point: its blast, a margin, and
  // the ground a man walks while the stone is in the air (a long trebuchet lob lands 2-3 s later).
  const FRIEND_MARGIN_U=.6,FRIEND_WALK_U=.8;
  const safeRadius=(e,d)=>blastRadius(e)+FRIEND_MARGIN_U+FRIEND_WALK_U*flightTime(e,d);
  // How far a bolt aimed at d U flies on (it stops in a man or in the ground): its lane, also for
  // holding fire with a friend in it.
  const boltLength=(e,d)=>Math.min(TYPES[e.type].range[1]+2,d+6);
  function flightTime(e,d){const T=TYPES[e.type];return e.type==='ballista'?d/T.speed:Math.max(.9,Math.min(3,d/T.speed))}
  // Where the regiment will be when the shot lands (from a loaded engine: the release delay too).
  function leadPoint(e,a,d){
    const tf=flightTime(e,d)+(e.state==='ready'?TYPES[e.type].release*cycleOf(e):0);
    return{x:a.x+a.vx*tf,y:a.y+a.vy*tf};
  }
  // The nearest enemy regiment in range that the side sees and that can be shot without friends in
  // the blast (lobbed) or in the lane (bolt). Returns {reg, aim, d} or null.
  function pickTarget(e){
    const T=TYPES[e.type],E=FG()?.engine?.();if(!E)return null;
    let best=null;
    for(const r of E.regiments){
      if(r.side===e.side||r.routed||!(r.alive>0))continue;
      const a=regimentAim(r);if(!a)continue;
      const d=Math.hypot(a.x-e.x,a.y-e.y);if(d<T.range[0]||d>T.range[1]||best&&d>=best.d)continue;
      if(!sees(e.side,a))continue;
      const lead=leadPoint(e,a,d);
      if(e.type==='ballista'){const L=Math.hypot(lead.x-e.x,lead.y-e.y)||1;if(friendInLane(e,(lead.x-e.x)/L,(lead.y-e.y)/L,boltLength(e,L)))continue}
      else if(friendNear(e.side,lead,safeRadius(e,d)))continue;
      best={reg:r,aim:lead,d};
    }
    return best;
  }
  // ---------- the shot ----------
  // The stone in the cup (sling) just before the release, the model's own point (the bolt at the
  // muzzle), cached per model in the engine frame.
  const launchLocal={};
  function launchPoint(e){
    const T=TYPES[e.type];
    if(!launchLocal[e.model]){
      if(e.model==='ballista'){const rig=window.ConquerSiegeModel?.engines?.ballista?.rig;launchLocal.ballista={x:rig?.muzzle??.34,y:0,z:rig?.boltZ??.43}}
      else{const m=SE().triangles(e.model,{x:0,y:0,heading:0},{mode:'fire',t:(T.release-.008)*cycleOf(e),ammo:'fire'}),b=m.burning?.[0];
        launchLocal[e.model]=b?{x:b.x,y:b.y,z:b.z}:{x:-.5,y:0,z:1}}
    }
    const L=launchLocal[e.model],c=Math.cos(e.heading),s=Math.sin(e.heading);
    return{x:e.x+L.x*c-L.y*s,y:e.y+L.x*s+L.y*c,z:ground(e)+L.z};
  }
  function release(e){
    const T=TYPES[e.type],from=launchPoint(e);
    // aimed again at the moment of the shot (the target walked on), else where it was aimed
    let aim=e.aim;
    const r=e.target?FG()?.engine?.()?.get?.(e.target):null,a=r&&!r.routed?regimentAim(r):null;
    if(a){const tf=flightTime(e,Math.hypot(a.x-e.x,a.y-e.y));aim={x:a.x+a.vx*tf,y:a.y+a.vy*tf}}
    if(!aim)return;
    // friends walked in meanwhile: the point aimed at before, if it is still clear, else no shot
    if(e.type!=='ballista'){
      const clear=p=>p&&!friendNear(e.side,p,safeRadius(e,Math.hypot(p.x-e.x,p.y-e.y)));
      if(!clear(aim)){if(clear(e.aim))aim=e.aim;else{e.stats.held=(e.stats.held||0)+1;return}}
    }
    const dx=aim.x-from.x,dy=aim.y-from.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
    e.stats.shots++;
    if(e.type==='ballista'){
      const h=Math.atan2(uy,ux)+gauss()*T.spread[1];
      shots.push({kind:'bolt',fire:e.ammo==='fire',e,from,ux:Math.cos(h),uy:Math.sin(h),len:boltLength(e,d),s:0,met:new Set(),run:{through:0},left:R()?.BOLT?.max||3});
      return;
    }
    const along=gauss()*T.spread[0]*d,across=gauss()*T.spread[1]*d;
    const to={x:aim.x+ux*along-uy*across,y:aim.y+uy*along+ux*across};to.z=ground(to);
    const D=Math.hypot(to.x-from.x,to.y-from.y);
    shots.push({kind:'stone',fire:e.ammo==='fire',e,from,to,t:0,dur:flightTime(e,D),H:T.arc*D});
  }
  const stoneAt=(p,u)=>({x:p.from.x+(p.to.x-p.from.x)*u,y:p.from.y+(p.to.y-p.from.y)*u,z:p.from.z+(p.to.z-p.from.z)*u+4*p.H*u*(1-u)});
  // The living men within radius of a point (one pass over both armies).
  function near(p,radius){const r2=radius*radius,out=[];for(const u of allUnits())if(living(u)&&(u.x-p.x)**2+(u.y-p.y)**2<=r2)out.push(u);return out}
  function tally(e,victims,before){for(const u of victims)if(before.has(u)&&!living(u)){if(sideOf(u)===e.side)e.stats.friendly++;else e.stats.killed++}}
  function landStone(p){
    const e=p.e,rules=R();if(!rules?.blast)return;
    const opt=BLASTS[e.type]?.[p.fire?'fire':'stone']||{},victims=near(p.to,(opt.knock||.9)+.05),before=new Set(victims);
    const out=rules.blast(e.agent,p.to,victims,opt);
    tally(e,victims,before);e.stats.down+=out.down;if(out.killed||out.wounded||out.down)e.stats.hits++;
    for(const t of out.thrown)slides.push({u:t.u,dx:t.dx,dy:t.dy,left:SLIDE_S});
    const big=e.type==='trebuchet';
    dust(p.to,big?1.25:1,p.fire);crater(p.to,big?.55:.42,p.fire);
    if(p.fire){fire(p.to,FIRE[e.type],e);burst(p.to,big?22:16)}
  }
  // A bolt stepped through its flight: it meets the men in its lane as it reaches them.
  function stepBolt(p,dt){
    const e=p.e,T=TYPES[e.type],rules=R(),a=p.s,b=Math.min(p.len,p.s+T.speed*dt);
    p.s=b;
    if(rules?.pierce&&p.left>0&&b>a){
      const from={x:p.from.x+p.ux*a,y:p.from.y+p.uy*a},victims=near({x:from.x+p.ux*(b-a)/2,y:from.y+p.uy*(b-a)/2},(b-a)/2+.8),before=new Set(victims);
      const out=rules.pierce(e.agent,from,p.ux,p.uy,victims,{len:b-a,max:p.left,exclude:p.met,state:p.run,skip:a<.01?.25:0});
      p.left-=out.tried||0;tally(e,victims,before);e.stats.down+=out.down;if(out.hit.length)e.stats.hits++;
      for(const t of out.thrown)slides.push({u:t.u,dx:t.dx,dy:t.dy,left:SLIDE_S});
      if(p.fire)for(const u of out.hit)if(living(u))rules.burn?.(e.agent,u,FIRE_BOLT_BURN);
      if(!out.stop.ground){p.s=a+out.stop.along;p.done=true;p.stopIn=true}
    }
    if(p.s>=p.len)p.done=true;
    if(p.done){
      const end={x:p.from.x+p.ux*p.s,y:p.from.y+p.uy*p.s};
      if(!p.stopIn)window.ConquerGore?.addArrow?.(end,{ux:p.ux,uy:p.uy,tilt:.3});
      if(p.fire){fire(end,FIRE.ballista,e);burst(end,8)}else if(!p.stopIn)dust(end,.35,false);
    }
  }
  // ---------- effects on the ground ----------
  function dust(p,size,smoky){
    if(dusts.length>60)dusts.splice(0,dusts.length-60);
    dusts.push({x:p.x,y:p.y,age:0,life:2.6+size,size,smoky,seed:(serial++)*7919>>>0});
    if(debris.length>400)debris.splice(0,debris.length-400);
    for(let i=0,n=Math.round(10*size);i<n;i++){const a=rnd()*Math.PI*2,v=.8+rnd()*1.8*size;
      debris.push({x:p.x,y:p.y,z:ground(p)+.05,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:1+rnd()*1.6*size,age:0,c:rnd()<.5?'#5a4a36':'#7a6a52',s:.6+rnd()*.8})}
  }
  function crater(p,r,scorched){if(craters.length>80)craters.shift();craters.push({x:p.x,y:p.y,r,age:0,scorched})}
  function burst(p,n){if(sparks.length>30)sparks.shift();sparks.push({x:p.x,y:p.y,z:ground(p)+.2,age:0,n})}
  function fire(p,spec,e){if(!spec)return;if(fires.length>24)fires.shift();fires.push({x:p.x,y:p.y,r:spec.r,left:spec.s,dur:spec.s,e,acc:0,seed:(serial++)*2654435761>>>0})}
  const heatOf=f=>Math.min(1,f.left/f.dur*1.6);
  function fireStep(f,dt){
    f.left-=dt;f.acc+=dt;
    if(f.acc<.25)return;
    const step=f.acc,rules=R(),regs=new Set();f.acc=0;
    for(const u of near(f,f.r*heatOf(f)+.1)){
      if(u.regimentId!=null)regs.add(u.regimentId);
      if(rnd()<BURN_P*step&&rules?.burn){rules.burn(f.e.agent,u,1);if(!living(u)){if(sideOf(u)===f.e.side)f.e.stats.friendly++;else f.e.stats.killed++}}
    }
    for(const id of regs)FG()?.shakeMorale?.(id,BURN_MORALE*step);
  }
  // ---------- the clock ----------
  function think(e){
    if(e.state!=='ready')return;
    const pick=pickTarget(e);
    e.target=pick?.reg?.id||null;e.aim=pick?.aim||null;
    e.want=pick?Math.atan2(pick.aim.y-e.y,pick.aim.x-e.x):null;
  }
  function stepEngine(e,dt){
    const T=TYPES[e.type],men=crewWorking(e).length;
    e.nextThink-=dt;
    if(e.nextThink<=0){e.nextThink=THINK_S;think(e)}
    if(men){
      // the crew swings the engine round to its target while it is loaded, then looses
      if(e.state==='ready'&&e.want!=null){
        const diff=angDiff(e.want,e.heading),turn=T.turn*dt*Math.min(1,men/2);
        e.heading+=Math.max(-turn,Math.min(turn,diff));
        if(Math.abs(diff)<AIM_TOL&&e.aim){e.state='cycle';e.t=0;e.period=T.period*Math.pow(T.crew/men,.8)}
      }
      if(e.state==='cycle'){
        const rel=T.release*cycleOf(e),before=e.t;e.t+=dt;
        if(before<rel&&e.t>=rel)release(e);
        if(e.t>=e.period){e.state='ready';e.t=0;e.nextThink=0}
      }
    }
    e.agent.x=e.x;e.agent.y=e.y;
    placeCrew(e,dt);
  }
  function step(dt){
    clock+=dt;
    for(const e of list)stepEngine(e,dt);
    for(let i=shots.length-1;i>=0;i--){
      const p=shots[i];
      if(p.kind==='bolt'){stepBolt(p,dt);if(p.done)shots.splice(i,1);continue}
      p.t+=dt;if(p.t>=p.dur){shots.splice(i,1);landStone(p)}
    }
    for(let i=slides.length-1;i>=0;i--){
      const s=slides[i],k=Math.min(s.left,dt)/SLIDE_S;s.left-=dt;
      const nx=s.u.x+s.dx*k,ny=s.u.y+s.dy*k;
      if(!FG()?.world?.blocked?.(nx,ny)){s.u.x=nx;s.u.y=ny}
      if(s.left<=0)slides.splice(i,1);
    }
    for(let i=fires.length-1;i>=0;i--){fireStep(fires[i],dt);if(fires[i].left<=0)fires.splice(i,1)}
    for(let i=dusts.length-1;i>=0;i--){dusts[i].age+=dt;if(dusts[i].age>dusts[i].life)dusts.splice(i,1)}
    for(let i=debris.length-1;i>=0;i--){
      const d=debris[i],g=ground(d);d.age+=dt;
      if(d.z>g+.001||d.vz>0){d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;d.vz-=GRAVITY*dt;if(d.z<g){d.z=g;d.vx=d.vy=d.vz=0}}
      if(d.age>4)debris.splice(i,1);
    }
    for(let i=sparks.length-1;i>=0;i--){sparks[i].age+=dt;if(sparks[i].age>1.1)sparks.splice(i,1)}
    for(let i=craters.length-1;i>=0;i--){craters[i].age+=dt;if(craters[i].age>120)craters.splice(i,1)}
  }
  const busy=()=>!!(shots.length||dusts.length||debris.length||fires.length||sparks.length||slides.length);
  function tick(dt){
    if(!(dt>0)||!list.length&&!busy()&&!craters.length)return;
    let left=Math.min(dt,8);
    while(left>1e-6){const d=Math.min(STEP_S,left);step(d);left-=d}
    requestFrame();
  }
  // ---------- drawing ----------
  // Hostile engines (and their crews and piles) only where the realm sees them.
  function visible(e){
    if(e.side==='realm')return true;
    if(e.seen.at<0||clock-e.seen.at>SIGHT_S||clock<e.seen.at){e.seen.v=sees('realm',e);e.seen.at=clock}
    return e.seen.v;
  }
  const modelState=e=>({mode:'fire',t:kOf(e,e.t)*cycleOf(e),ammo:e.ammo==='fire'?'fire':undefined,deploy:1});
  // Engines in the 3D front pass (settlement-world3d.js dynamicMeshes).
  function dynamicMeshes(){
    const se=SE();burning=[];if(!se||!list.length)return[];
    const out=[];
    for(const e of list){
      if(!visible(e))continue;
      // the mesh is rebuilt only when the pose (phase in 1/400 steps), the heading or the ammo changed:
      // a loaded engine waiting, and most frames of a slow reload, reuse it (9 engines: ~2.6 ms a frame
      // rebuilding every frame, 22/12/2026)
      const st=modelState(e),key=Math.round(st.t/cycleOf(e)*400)+'|'+e.heading.toFixed(3)+'|'+e.ammo+'|'+e.x+'|'+e.y;
      if(e.meshKey!==key){e.mesh=se.triangles(e.model,place(e),st);e.meshKey=key}
      const m=e.mesh;out.push(m);
      for(const b of m.burning||[])burning.push(b);
      // a fire bolt burns in the trough while it waits
      if(e.model==='ballista'&&e.ammo==='fire'&&se.pose('ballista',st).bolt){
        const L=window.ConquerSiegeModel?.engines?.ballista?.rig,x=L?.muzzle??.34;
        burning.push({x:e.x+x*Math.cos(e.heading),y:e.y+x*Math.sin(e.heading),z:ground(e)+(L?.boltZ??.43)});
      }
    }
    return out;
  }
  // A crewman at his post is drawn here (posed); otherwise the combat renderer draws him.
  const drawsCrew=u=>!!u?.artilleryPose&&working(u)&&!!list.find(e=>e.id===u.artilleryCrew&&visible(e));
  // A crewman at work (also the Asset Lab's): the unarmed soldier, his hands on the job and what he
  // carries, in screen space round the figure as the combat poses of settlement-combat-anim.js.
  // pose: ConquerSiegeEngines3D.crewPose (with handle as a world point for the screen side), pose.ammo.
  function drawCrewman(p,z,pose,id,livery){
    if(typeof drawSoldierFigureUnmasked!=='function')return;
    if(!pose||window.ConquerLOD?.militaryTier?.()==='dot')return drawSoldierFigure(p,z,'unarmed',id,0,livery);
    const view=typeof footViewOf==='function'?footViewOf(p,pose.face):'S';
    const paint=()=>{
      const base=w2s(p,z),scale=militaryScale(),bodyW=5.4*scale,bodyH=8*scale,bodyY=base.y-bodyH*.16,top=bodyY-bodyH/2,chestY=bodyY-bodyH*.02;
      // the side of the screen the work is on
      let sx=1;
      if(pose.face&&typeof w2sRaw==='function'){const a=w2sRaw(p,0),b=w2sRaw({x:p.x+pose.face.x*.3,y:p.y+pose.face.y*.3},0);sx=b.x<a.x-.01?-1:1}
      const walking=pose.act==='carry'||pose.act==='back';
      const bob=walking?-Math.abs(Math.sin((pose.step||0)*Math.PI))*.8*scale:0;
      const lean=pose.act==='crank'?sx*(.1+.06*Math.sin(pose.a||0)):pose.act==='place'?sx*.32*Math.sin(Math.PI*Math.min(1,pose.place||0)):pose.act==='release'?-sx*.12:0;
      ctx.save();
      ctx.translate(0,bob);
      if(lean){ctx.translate(base.x,base.y);ctx.rotate(lean);ctx.translate(-base.x,-base.y)}
      drawSoldierFigureUnmasked(p,z,'unarmed',id,0,livery,true,view);
      const arm=(side,h)=>{
        ctx.strokeStyle='#76563b';ctx.lineWidth=Math.max(1,1.15*scale);
        ctx.beginPath();ctx.moveTo(base.x+side*bodyW*.38,top+bodyH*.2);ctx.lineTo(h.x,h.y);ctx.stroke();drawFigureHand(h.x,h.y,scale);
      };
      const flame=(x,y,s)=>{const F=window.ConquerFire;if(!F?.flame)return;ctx.save();ctx.globalCompositeOperation='lighter';F.flame(ctx,{x,y},s,performance.now()/1000,String(id).length);ctx.restore()};
      if(pose.act==='crank'||pose.act==='hold'){
        // both hands on the handle of the windlass, turning round its axle
        const cx=base.x+sx*bodyW*.82,cy=bodyY+bodyH*.02,r=1.6*scale,a=pose.a||0,h={x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r*.75};
        ctx.strokeStyle='#5d4632';ctx.lineWidth=Math.max(1,1.1*scale);ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(h.x,h.y);ctx.stroke();
        arm(-sx,{x:h.x-sx*.6*scale,y:h.y+.3*scale});arm(sx,h);
      }else if(pose.act==='release'){
        // the trigger: one hand yanks the cord down, the other braces
        const h={x:base.x+sx*bodyW*.75,y:bodyY+bodyH*.22};
        ctx.strokeStyle='#8a7a5c';ctx.lineWidth=Math.max(.8,.6*scale);ctx.beginPath();ctx.moveTo(h.x,h.y);ctx.lineTo(base.x+sx*bodyW*1.7,bodyY-bodyH*.2);ctx.stroke();
        arm(sx,h);arm(-sx,{x:base.x-sx*bodyW*.55,y:bodyY+bodyH*.18});
      }else if(pose.load==='bolt'){
        // the bolt on the shoulder, iron head forward; laid level into the trough
        const placing=pose.act==='place';
        const a=placing?{x:base.x-sx*bodyW*.4,y:chestY}:{x:base.x-sx*bodyW*1.05,y:top+bodyH*.16};
        const b=placing?{x:base.x+sx*bodyW*1.9,y:chestY+bodyH*.06}:{x:base.x+sx*bodyW*1.45,y:top-bodyH*.1};
        ctx.strokeStyle='#6e5034';ctx.lineWidth=Math.max(1,1.2*scale);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
        ctx.fillStyle='#9a9ea2';ctx.beginPath();ctx.moveTo(b.x+sx*1.6*scale,b.y);ctx.lineTo(b.x,b.y-.7*scale);ctx.lineTo(b.x,b.y+.7*scale);ctx.closePath();ctx.fill();
        if(pose.ammo==='fire')flame(b.x+sx*1.2*scale,b.y,1.3*scale);
        arm(sx,placing?{x:base.x+sx*bodyW*.2,y:chestY+bodyH*.03}:{x:base.x+sx*bodyW*.15,y:top+bodyH*.05});
        arm(-sx,placing?{x:base.x-sx*bodyW*.3,y:chestY}:{x:base.x-sx*bodyW*.52,y:bodyY+bodyH*.2});
      }else if(pose.load){
        // the stone (the pitch ball) held at the chest; laid into the cup, held low and forward
        const low=pose.act==='place',r=1.9*scale;
        const c={x:base.x+(low?sx*bodyW*.75:0),y:low?bodyY+bodyH*.16:chestY-bodyH*.12};
        arm(-1,{x:c.x-r*.9,y:c.y+r*.35});arm(1,{x:c.x+r*.9,y:c.y+r*.35});
        ctx.fillStyle=pose.load==='fire'?'#2b1a10':'#8f8d88';ctx.strokeStyle='#4a4844';ctx.lineWidth=Math.max(.6,.4*scale);
        ctx.beginPath();ctx.arc(c.x,c.y,r,0,Math.PI*2);ctx.fill();ctx.stroke();
        if(pose.load==='fire')flame(c.x,c.y-r*.4,1.4*scale);
      }else if(pose.act==='place'){
        arm(sx,{x:base.x+sx*bodyW*.8,y:bodyY+bodyH*.18});arm(-sx,{x:base.x+sx*bodyW*.25,y:bodyY+bodyH*.22});
      }else{
        for(const side of[-1,1])drawFigureHand(base.x+side*(bodyW*.52+.1*scale),bodyY+bodyH*.2+(walking?Math.sin((pose.step||0)*Math.PI+side)*.6*scale:0),scale);
      }
      ctx.restore();
    };
    return typeof withUrbanFigureOcclusion==='function'?withUrbanFigureOcclusion(p,z,paint):paint();
  }
  // The loader's pile beside the engine: stones (pitch balls) in a heap, or bolts on a trestle.
  function drawPile(e){
    const q=SE()?.pileAt?.(e.model,place(e));if(!q)return;
    const s=w2sRaw(q,q.z),u=Math.max(1.2,State.view.scale*.95);
    if(e.model==='ballista'){
      ctx.strokeStyle='#6e5034';ctx.lineWidth=Math.max(1,u*.5);
      for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(s.x-u*4,s.y-u*(1+i*.55));ctx.lineTo(s.x+u*4,s.y-u*(1.6+i*.55));ctx.stroke()}
      if(e.ammo==='fire'){ctx.fillStyle='#2b1a10';ctx.fillRect(s.x+u*3.4,s.y-u*3.6,u*1.2,u*2.4)}
      return;
    }
    for(const [dx,dy,r] of [[-1.6,0,1.2],[0,.2,1.3],[1.6,0,1.2],[-.8,-1.3,1.15],[.8,-1.2,1.15],[0,-2.4,1.1]]){
      ctx.fillStyle=e.ammo==='fire'?'#2b1a10':'#8f8d88';ctx.strokeStyle='#4a4844';ctx.lineWidth=Math.max(.6,u*.25);
      ctx.beginPath();ctx.arc(s.x+dx*u,s.y+dy*u-u,r*u,0,Math.PI*2);ctx.fill();ctx.stroke();
    }
  }
  // Main canvas, before the 3D front pass: the holes and the scorched ground, the piles and the
  // crews at work.
  function draw(){
    if(!list.length&&!craters.length&&!fires.length)return;
    if(typeof ctx==='undefined'||typeof w2sRaw!=='function')return;
    const k=Math.max(.4,State.view.scale);
    ctx.save();
    for(const c of craters){
      const s=w2sRaw(c,ground(c)+.01),a=Math.max(0,1-c.age/120),R0=c.r*12*k;
      ctx.fillStyle='rgba('+(c.scorched?'34,26,20':'70,56,40')+','+(.55*a).toFixed(3)+')';
      ctx.beginPath();ctx.ellipse(s.x,s.y,R0,R0*.5,0,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='rgba(120,100,72,'+(.45*a).toFixed(3)+')';ctx.lineWidth=Math.max(1,R0*.18);
      ctx.beginPath();ctx.ellipse(s.x,s.y,R0*1.15,R0*.58,0,0,Math.PI*2);ctx.stroke();
    }
    for(const f of fires){
      const s=w2sRaw(f,ground(f)+.01),R0=f.r*12*k;
      ctx.fillStyle='rgba(30,22,16,'+(.5*Math.min(1,(f.dur-f.left)/1.5+.3)).toFixed(3)+')';
      ctx.beginPath();ctx.ellipse(s.x,s.y,R0,R0*.5,0,0,Math.PI*2);ctx.fill();
    }
    frontCrew.length=0;
    const depth=typeof viewDepthPoint==='function'?viewDepthPoint:null;
    for(const e of list){
      if(!visible(e))continue;
      drawPile(e);
      const livery=e.side==='realm'?null:(R()?.liveryOf?.(e.faction)||HOSTILE_LIVERY),mid=depth?depth(e):0;
      for(const u of e.crew){
        if(!drawsCrew(u))continue;
        if(typeof worldPointVisible==='function'&&!worldPointVisible(u,0,48))continue;
        // the engine is a 3D mesh of the front pass, drawn over this canvas: a man nearer the camera
        // than the engine's middle is drawn after it (drawFront), one beyond it here, under its timbers
        const man={p:{x:u.x,y:u.y},pose:{...u.artilleryPose,ammo:e.ammo},id:u.id,livery};
        if(depth&&depth(u)>mid)frontCrew.push(man);else drawCrewman(man.p,.08,man.pose,man.id,man.livery);
        window.ConquerWorld3D?.registerPerson?.(man.p,.08,u.id,'unarmed');   // for picking, as the combat figures
      }
    }
    ctx.restore();
  }
  // After the 3D front pass: the crewmen on the camera's side of their engines.
  const frontCrew=[];
  function drawFront(){
    if(!frontCrew.length||typeof ctx==='undefined')return;
    ctx.save();
    for(const m of frontCrew)drawCrewman(m.p,.08,m.pose,m.id,m.livery);
    ctx.restore();frontCrew.length=0;
  }
  // Combat overlay (over everything): shots in flight, flames in the cups, fires on the ground,
  // dust, clods and sparks.
  function drawOverlay(g,project){
    if(!busy()&&!burning.length)return;
    const k=Math.max(.4,State.view.scale),t=performance.now()/1000,F=window.ConquerFire;
    const lit=fn=>{g.globalCompositeOperation='lighter';fn();g.globalCompositeOperation='source-over'};
    g.save();
    for(const p of shots){
      if(p.kind==='bolt'){
        const a={x:p.from.x+p.ux*p.s,y:p.from.y+p.uy*p.s},h=p.from.z;
        const A=project(a,h),B=project({x:a.x-p.ux*.55,y:a.y-p.uy*.55},h),T0=project({x:a.x-p.ux*2.2,y:a.y-p.uy*2.2},h);
        g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=1;g.beginPath();g.moveTo(T0.x,T0.y);g.lineTo(B.x,B.y);g.stroke();
        g.strokeStyle='#3b2a1a';g.lineWidth=Math.max(1.5,k*1.1);g.beginPath();g.moveTo(B.x,B.y);g.lineTo(A.x,A.y);g.stroke();
        if(p.fire&&F?.flame)lit(()=>F.flame(g,A,Math.max(2,k*1.6),t,p.s));
        continue;
      }
      const u=Math.min(1,p.t/p.dur),q=stoneAt(p,u),s=project(q,q.z),sh=project(q,ground(q)),r=Math.max(2,k*(p.e.type==='trebuchet'?2:1.6));
      g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.ellipse(sh.x,sh.y,r*1.3,r*.6,0,0,Math.PI*2);g.fill();
      if(p.fire)for(let i=1;i<6;i++){const o=stoneAt(p,Math.max(0,u-i*.03)),os=project(o,o.z);g.fillStyle='rgba(70,62,56,'+(.3-i*.05).toFixed(2)+')';g.beginPath();g.arc(os.x,os.y,r*(.8+i*.3),0,Math.PI*2);g.fill()}
      g.fillStyle=p.fire?'#2b1a10':'#8f8d88';g.strokeStyle='#4a4844';g.lineWidth=1;g.beginPath();g.arc(s.x,s.y,r,0,Math.PI*2);g.fill();g.stroke();
      if(p.fire&&F?.flame)lit(()=>F.flame(g,{x:s.x,y:s.y+r*.3},r*1.5,t,p.dur));
    }
    // the incendiary shots waiting in a cup, a sling or a trough
    if(F?.flame&&burning.length)lit(()=>{for(const b of burning)F.flame(g,project(b,b.z),Math.max(2,k*1.5),t,b.x)});
    // fires on the ground: smoke, a glow, tongues of flame over the patch
    for(const f of fires){
      const heat=heatOf(f),n=Math.round(4+f.r*5*heat),c=project(f,ground(f));
      let seed=f.seed;const rr=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
      const pts=[];for(let i=0;i<n;i++){const a=rr()*Math.PI*2,d=Math.sqrt(rr())*f.r*heat,q={x:f.x+Math.cos(a)*d,y:f.y+Math.sin(a)*d};pts.push(project(q,ground(q)))}
      if(F?.smoke)for(let i=0;i<pts.length;i+=2)F.smoke(g,pts[i],k*(1+heat),t,i+f.seed%7,.25*heat);
      lit(()=>{
        const R0=f.r*14*k,grd=g.createRadialGradient(c.x,c.y,0,c.x,c.y,R0);
        grd.addColorStop(0,'rgba(255,140,40,'+(.3*heat).toFixed(3)+')');grd.addColorStop(1,'rgba(255,90,20,0)');
        g.fillStyle=grd;g.beginPath();g.ellipse(c.x,c.y,R0,R0*.55,0,0,Math.PI*2);g.fill();
        if(F?.flame)pts.forEach((s,i)=>F.flame(g,s,k*(1.1+heat*1.2),t,i+f.seed%11));
      });
    }
    // dust: a burst of earth that billows up in a column and spreads, soft puffs (radial gradients),
    // the low ring browner and the column lighter; smoke-grey after a burning shot. It drifts a little.
    for(const d of dusts){
      const f=d.age/d.life,grow=Math.sqrt(f),alpha=(f<.05?f/.05:Math.pow(1-f,1.15))*.95;
      let seed=d.seed;const rr=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
      for(let i=0;i<14;i++){
        const column=i<5,a=rr()*Math.PI*2,u=rr(),v=rr(),w=rr();
        const spread=column?u*.35*d.size*(.3+grow):(.35+u*.85)*d.size*(.35+grow*1.25);
        const rise=column?(.25+v*1.35)*d.size*grow*1.4:v*.45*d.size*grow;
        const q=project({x:d.x+Math.cos(a)*spread+f*.35,y:d.y+Math.sin(a)*spread*.75},ground(d)+rise);
        const r=k*16*d.size*(column?.2+f*.45:.18+f*.6)*(.75+w*.5),A=alpha*(column?.85:1)*(.75+rr()*.25);
        const c=d.smoky?'70,64,60':column?'200,184,154':i%2?'166,144,112':'136,114,86';
        const grd=g.createRadialGradient(q.x,q.y,0,q.x,q.y,r);
        grd.addColorStop(0,'rgba('+c+','+A.toFixed(3)+')');grd.addColorStop(.55,'rgba('+c+','+(A*.8).toFixed(3)+')');grd.addColorStop(1,'rgba('+c+',0)');
        g.fillStyle=grd;g.beginPath();g.arc(q.x,q.y,r,0,Math.PI*2);g.fill();
      }
    }
    // clods of earth thrown out of the hole
    for(const d of debris){
      const a=Math.max(0,1-Math.max(0,d.age-2.5)/1.5);if(a<=0)continue;
      const s=project(d,d.z);g.globalAlpha=a;g.fillStyle=d.c;g.fillRect(s.x-k*d.s*.5,s.y-k*d.s*.5,Math.max(1,k*d.s),Math.max(1,k*d.s));
    }
    g.globalAlpha=1;
    // sparks where a burning shot bursts
    lit(()=>{for(const sp of sparks){const f=sp.age/1.1,s=project(sp,sp.z);for(let i=0;i<sp.n;i++){const a=i/sp.n*Math.PI*2+sp.x,r=k*9*f*(.6+(i%3)*.25);
      g.fillStyle='rgba(255,'+(150+i*4)+',60,'+(1-f).toFixed(3)+')';g.fillRect(s.x+Math.cos(a)*r,s.y+Math.sin(a)*r*.6-r*.5,Math.max(1,k*.8),Math.max(1,k*.8))}}});
    g.restore();
  }
  function requestFrame(){if(typeof requestDraw==='function')requestDraw()}
  window.ConquerFieldArtillery={TYPES,BLASTS,FIRE,add,clear,tick,dynamicMeshes,draw,drawFront,drawOverlay,drawsCrew,drawCrewman,busy,
    list:()=>list.slice(),
    // Read-only summary (QA, the DEV console): engines with their crews and tallies.
    state:()=>({clock:+clock.toFixed(2),shots:shots.length,fires:fires.length,dusts:dusts.length,craters:craters.length,
      engines:list.map(e=>({id:e.id,type:e.type,side:e.side,ammo:e.ammo,state:e.state,t:+e.t.toFixed(2),heading:+e.heading.toFixed(3),
        crew:e.crew.filter(living).length,working:crewWorking(e).length,target:e.target,stats:{...e.stats}}))})};
})();
