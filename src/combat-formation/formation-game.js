'use strict';
// CONQUER — Formation Engine ↔ Combat Engine adapter (classic script, no build).
// Owns one ConquerFormation engine for the current combat session and gives it a `world`
// made of the game's own services: routes from ConquerCombat.groundLegs (infantryRoute),
// passability from pointBlockedForPeasant + cliff checks, hostiles from ConquerCombat.enemy().
// Morale is one value per regiment, held by the engine; the rules read it for regiment members
// through moraleOf (decision 16/12/2026). Nothing here draws.
// settlement-combat.js calls ConquerFormationGame.{owns,tick,handleGroupMove} through guarded
// hooks; with this file absent the Combat Engine behaves exactly as before.
(function(){
  const W=typeof window!=='undefined'?window:globalThis;
  let engine=null,ai=null,groups=null,commander=null,snapshot=null,snapshotTick=-1,ticks=0,serial=1;
  const CLASS_BY_KIND={infantry:'infantry',archer:'archer',knight:'cavalry'};
  // A horse archer (profile 'horseArcher', kind 'archer' to shoot) rides in his own movement class.
  const classOf=u=>u.profile==='horseArcher'?'horseArcher':CLASS_BY_KIND[u.kind];

  function Core(){return W.ConquerFormation||globalThis.ConquerFormation}
  function combat(){return W.ConquerCombat}
  // The peasant obstacle snapshot derives every house footprint: rebuild it only when the
  // navigation topology changes (invalidateNavigation counter / structure count), or every
  // 200 ticks as a safety net.
  let snapshotKey='';
  function obstacles(){
    const key=(typeof navPerf!=='undefined'?navPerf.navInvalidations||0:0)+':'+(typeof State!=='undefined'?State.structures?.length||0:0);
    if(!snapshot||key!==snapshotKey||ticks-snapshotTick>200){snapshotKey=key;snapshotTick=ticks;snapshot=typeof peasantObstacleSnapshot==='function'?peasantObstacleSnapshot():null}
    return snapshot;
  }
  function livingFoe(e){return!!e&&!e.defeated&&!e.neutral&&!e.routing&&!(e.stats&&e.stats.hp<=0)}
  let freeTick=-1;const free=[];
  function freeFoes(){
    if(freeTick!==ticks){
      freeTick=ticks;free.length=0;const C=combat();
      for(const list of [C?.units?.()||[],C?.enemy?.()||[]])for(const e of list)if(!e.regimentId&&livingFoe(e))free.push(e);
    }
    return free;
  }
  const world={
    // whole-footprint checks sample this; it is the same test the Combat Engine applies to a
    // soldier's footprint (cliffClearForFootprint)
    blocked(x,y){
      if(typeof pointBlockedForPeasant!=='function')return false;
      const p={x,y};
      if(pointBlockedForPeasant(p,undefined,obstacles()))return true;
      if(typeof terrainSegmentCrossesCliff==='function'&&terrainSegmentCrossesCliff(p,p)&&!W.ConquerCrossings?.segmentCanCrossCliff?.(p,p))return true;
      return false;
    },
    // Moats slow whoever wades them (ConquerCombat.wading: null while the map has none).
    get speedAt(){return combat()?.wading?.()||null},
    // one route for the whole regiment through the game's own router (no parallel pathfinder)
    route(a,b,clear,reg){
      const C=combat();if(!C?.groundLegs)return[{x:a.x,y:a.y},{x:b.x,y:b.y}];
      const legs=C.groundLegs({x:a.x,y:a.y,id:'formation:'+(reg?.id||''),kind:clear>.45?'squad':'knight'},{x:b.x,y:b.y});
      const pts=legs?.[0]?.points;
      return pts&&pts.length>1?pts.map(p=>({x:p.x,y:p.y})):null;
    },
    // Regiment soldiers come from the engine's own hash: here only the hostiles outside regiments,
    // listed once per tick (before: both rosters concatenated and scanned for every man, ~20% of
    // the frame while 28 regiments charged in the Campal battle).
    nearestFoe(x,y,R,side){
      let best=null,bd=R*R;
      for(const e of freeFoes()){if(!livingFoe(e)||(e.faction||'realm')===(side||'realm'))continue;const d=(e.x-x)**2+(e.y-y)**2;if(d<bd){bd=d;best=e}}
      return best;
    },
    nearestThreat(x,y,side){return world.nearestFoe(x,y,60,side)},
    // Rally resets the regiment's own morale in the engine (decision 16/12/2026): nothing here
    // writes the men's stats any more.
    rallyDistance:18,rallyDelay:8,
    // the battle AI vetoes a rally while an enemy regiment is still pursuing
    canRally(r){return!ai||ai.canRally(r)},
    // the general vetoes a morale rout of a siege keep garrison (it holds to the end)
    canRout(r){return!commander||commander.canRout(r)}
  };
  function ensure(){
    if(!engine){const F=Core();if(!F)return null;engine=F.createEngine({world,seed:1,maxBrain:W.ConquerCombatRules?.MAX_B||150});
      const A=W.ConquerBattleAI||globalThis.ConquerBattleAI;ai=A?A.createBattleAI(engine):null;
      // commanded groups: one set for the generals and for the player's orders to several regiments
      const G=W.ConquerBattleGroups||globalThis.ConquerBattleGroups;groups=ai&&G?G.createGroups(engine,ai):null;
      const K=W.ConquerBattleCommander||globalThis.ConquerBattleCommander;commander=ai&&K?K.createCommander(engine,ai,{groups}):null}
    return engine;
  }
  function unitsByIds(ids){
    const C=combat(),set=new Set(ids),all=(C?.units?.()||[]).concat(C?.enemy?.()||[]);
    return all.filter(u=>set.has(u.id));
  }
  // Turn selected single-figure soldiers into a regiment. Squads (one entity, 5 figures),
  // patrols, captains and men on walls are refused: each regiment member must be one
  // individual Combat Engine unit on the ground.
  function formRegiment(unitIds,o={}){
    const E=ensure();if(!E)return{ok:false,reason:'no-engine'};
    // a knight who lost his horse (dismounted) never rides with a cavalry regiment again
    const units=unitsByIds(unitIds).filter(u=>!u.defeated&&!u.routing&&!u.wall&&!u.climbing&&!u.legs?.length&&!u.campState&&classOf(u)&&!u.dismounted&&!E.owns(u));
    if(!units.length)return{ok:false,reason:'no-eligible-units'};
    const kinds=new Set(units.map(classOf));
    if(kinds.size>1)return{ok:false,reason:'mixed-unit-classes'};
    if(new Set(units.map(u=>u.faction||'realm')).size>1)return{ok:false,reason:'mixed-sides'};
    for(const u of units){u.target=null;u.path=null;u.autoFoe=null}
    let cx=0,cy=0;for(const u of units){cx+=u.x;cy+=u.y}cx/=units.length;cy/=units.length;
    const h=Number.isFinite(o.heading)?o.heading:(units[0].facing??0);
    // pikemen with shields (the 'pikeman' figure: troop role 'infantry') brace against cavalry: a
    // charge on their front stops dead (decision 21/12/2026, ConquerFormation.BREAK)
    const brace=o.brace??(units.every(u=>(W.ConquerCombatAppearance?.typeOf?.(u,null)??(u.troopRole==='infantry'?'pikeman':null))==='pikeman')?1:0);
    // levies (troop roles levySpear / levyArcher) break before a cavalry charge reaches them (BREAK.PANIC_*)
    const levy=o.levy??units.every(u=>u.troopRole==='levySpear'||u.troopRole==='levyArcher');
    const r=E.addRegiment({...o,id:o.id||('reg-'+(serial++)),members:units,unitClass:[...kinds][0],formation:o.formation||(units[0].kind==='archer'?'line':'block'),frontage:o.frontage||0,heading:h,side:units[0].faction||'realm',brace,levy});
    r.standardBearerId=o.standardBearerId||units[0].id;
    for(const u of units)u.standardBearer=u.id===r.standardBearerId;
    return{ok:true,id:r.id,size:units.length};
  }
  // A man leaving a regiment (disband, regiment dropped, session reset) loses its transient flags.
  // (A knight already pulled from the saddle is no longer the regiment's: left as he is.)
  function release(r){for(const m of r.members){if(m.detached)continue;m.formationHold=false;m.standardBearer=false;m.formationMoving=false;m.fleeing=false;m.knockT=0;m.knockDur=0;m.mountedWeapon=null;m.entangled=false;m.rearRank=false}}
  function disband(id){
    const E=engine;if(!E)return false;
    const r=E.get(id);if(!r)return false;
    release(r);
    return E.removeRegiment(id);
  }
  // Knights pulled from the saddle (decision 22/12/2026): this adapter moves them on foot (footStep)
  // until they die; the Combat Engine leaves them alone as it does regiment members.
  const foot=new Set();
  // The serving men of a field engine (settlement-field-artillery.js, 22/12/2026) are moved by that
  // module, at their posts and loading; the Combat Engine leaves them alone as it does regiment
  // members, while the rules still give them blows, arrows and death.
  const crews=new Set();
  function owns(u){return!!engine&&(engine.owns(u)||foot.has(u))||crews.has(u)}
  const adoptCrew=u=>{if(u)crews.add(u)},releaseCrew=u=>crews.delete(u);
  // A regiment man knocked down by a blast or a bolt (field artillery): the engine holds him down.
  function knockDown(u,o={}){return!!engine&&!!u&&engine.owns(u)&&engine.knockDown(u,o)}
  // One morale per regiment (decision 16/12/2026): the morale that stands for a regiment
  // member's own in settlement-combat-rules.js (0..1), or null for a unit outside regiments.
  function regimentOf(u){
    if(!engine||!u||u.regimentId==null)return null;
    const r=engine.get(u.regimentId);
    return r&&r.members.includes(u)?r:null;
  }
  function moraleOf(u){const r=regimentOf(u);return r?r.morale:null}
  // The second after a charge impact (ConquerFormation.CHARGE, decision 18/12/2026), for the
  // rules: a man of a suppressed regiment fights at -1 and inflicts no losses; a man of the
  // charging regiment gets extra one-sided contests against the men of the regiment he hit.
  function suppressedOf(u){const r=regimentOf(u);return!!r&&r.suppressT>0}
  // The regiment's energy (ConquerFormation.FATIGUE, 0..150) for a regiment member, null otherwise:
  // at 0 the rules make him fight at 0 (decision 22/12/2026).
  function energyOf(u){const r=regimentOf(u);return r?r.energy:null}
  // A knight of a cavalry regiment riding into the enemy or in the second after its impact strikes
  // with the lance: his blows go through armour (decision 21/12/2026, CHARGE_PIERCE in the rules)
  function lancingOf(u){const r=regimentOf(u);return!!r&&r.unitClass==='cavalry'&&(r.breaking||r.chargeT>0)}
  function chargingAgainst(a,b){
    const ra=regimentOf(a);if(!ra||!(ra.chargeT>0))return false;
    const rb=regimentOf(b);return!!rb&&ra.chargeHit.has(rb);
  }
  function tick(dt){
    const E=engine;if(!E||!E.regiments.length&&!foot.size)return false;
    ticks++;
    // a member climbing or on a wall stays under the Combat Engine's legs until he is down
    const C=combat(),regs=E.regiments,units=ticks%20===0?(C?.units?.()||[]).concat(C?.enemy?.()||[]):null;
    for(let k=regs.length-1;k>=0;k--){
      const r=regs[k];let alive=false;
      for(let i=0;i<r.members.length;i++){const m=r.members[i];if(m.detached)continue;m.formationHold=!!(m.wall||m.climbing||m.legs?.length);if(!m.defeated)alive=true}
      // all dead, or a restored/reset session replaced the unit objects: drop the regiment
      if(!alive||units&&!units.includes(r.members[0])){release(r);E.removeRegiment(r.id)}
    }
    // true only when a soldier actually moved (keeps fog/visibility refresh as before)
    let moved=E.tick(dt)===true;
    // cavalry breakthrough (BREAK): a man a horse knocks down falls (the pose follows his knockT)
    // and is trampled, as is a man ridden over while he is down: the damage is the rules'
    const R=W.ConquerCombatRules,A=W.ConquerCombatAnim;
    for(const ev of E.events){
      if(ev.type==='knock'){A?.knock?.(ev.unit,ev.by);R?.trample?.(ev.by,ev.unit)}
      else if(ev.type==='trample')R?.trample?.(ev.by,ev.unit);
      else if(ev.type==='lance')R?.lance?.(ev.by,ev.unit);
      else if(ev.type==='collide')R?.collide?.(ev.by,ev.unit);
      // a charge thrown back by pikes: some horses in contact die on the points (the rules decide)
      else if(ev.type==='impact'&&ev.braced){
        const r=E.get(ev.id);if(r)for(let i=0;i<r.members.length;i++){const m=r.members[i],f=r.foe[i];
          if(f&&!m.defeated&&!m.detached&&Math.hypot(f.x-m.x,f.y-m.y)<r.reach+.6)R?.pikeHorse?.(m,f)}
      }
    }
    if(foot.size&&footStep(dt))moved=true;
    if(ticks%4===0)entangle();
    // stances, targets, charges and regiment morale read this tick's rout/rally events
    if(ai)ai.tick(dt);
    if(groups)groups.tick(dt);
    if(commander)commander.tick(dt);
    const fireRanks=Core()?.FORM?.FIRE_RANKS??2;
    for(const r of E.regiments){
      let bearer=r.members.find(m=>m.id===r.standardBearerId&&!m.defeated&&!m.detached&&!(m.stats&&m.stats.hp<=0));
      if(!bearer)bearer=r.members.find(m=>!m.defeated&&!m.detached&&!(m.stats&&m.stats.hp<=0));
      r.standardBearerId=bearer?.id||null;
      // knights standing in a melee have drawn their swords; charging, breaking in or riding off they
      // carry the lance (decision 21/12/2026 «cambio arma ... da lancia a spada quando ferma sul posto»)
      const sword=r.unitClass==='cavalry'&&r.state==='engaged'&&!r.phaseCount&&!r.breaking?'sword':null;
      for(let i=0;i<r.members.length;i++){
        if(r.members[i].detached)continue;
        if(r.unitClass==='cavalry')r.members[i].mountedWeapon=sword;
        const m=r.members[i];m.standardBearer=m===bearer;
        // a routed regiment's men are fleeing: the rules let pursuers strike them (no return blows)
        m.fleeing=r.routed&&!m.defeated;
        // archers: only the first ranks shoot (ConquerFormation.FORM.FIRE_RANKS, decision 22/12/2026)
        m.rearRank=r.unitClass==='archer'&&!r.routed&&r.slotOf[i]>=0&&r.slots.rank[r.slotOf[i]]>=fireRanks;
        m.formationMoving=!m.defeated&&!m.engaged&&(Math.abs(r.vx[i])+Math.abs(r.vy[i])>.02);
      }
    }
    return moved;
  }
  // Entangled (decision 22/12/2026, «rimanere invischiati»): a knight of a cavalry regiment standing
  // in a melee with two or more enemy men on foot within ENTANGLE_U fights at -1, the men on foot
  // strike through part of his armour and may pull him from the saddle (settlement-combat-rules.js).
  const ENTANGLE_U=1;
  function entangle(){
    for(const r of engine.regiments){
      if(r.unitClass!=='cavalry')continue;
      const stuck=r.state==='engaged'&&!r.phaseCount&&!r.breaking&&!r.disengaging&&!r.routed;
      for(const m of r.members){
        if(m.detached)continue;
        let n=0;
        if(stuck&&m.engaged&&!m.defeated)for(const o of r.cnt.keys()){
          if(o.unitClass==='cavalry')continue;
          for(const f of o.members){if(f.defeated||f.detached||f.knockT>0||(f.stats&&f.stats.hp<=0))continue;if((f.x-m.x)**2+(f.y-m.y)**2<=ENTANGLE_U*ENTANGLE_U&&++n>=2)break}
          if(n>=2)break;
        }
        m.entangled=n>=2;
      }
    }
  }
  // Pull a knight from the saddle (called by the rules): he leaves his regiment (engine.detach), lies
  // on the ground UNHORSE_DOWN_S, his horse bolts (ConquerCombatAnim.unhorse) and he fights on foot:
  // profile 'knightFoot', drawn as the knight on foot, moved by footStep. He never mounts again.
  const UNHORSE_DOWN_S=2.5,FOOT_SPEED=.8,FOOT_ENGAGE_U=5;
  // o.killed: his horse is killed under him (cause 'arrow' / 'pike'): he is thrown THROW_U ahead.
  const THROW_U=1.3;
  function unhorse(u,by=null,o={}){
    if(!engine||!u||u.dismounted||u.defeated)return false;
    const r=regimentOf(u);if(!r||r.unitClass!=='cavalry'||!engine.detach(u))return false;
    const h=Number.isFinite(u.facing)?u.facing:r.h;
    u.dismounted=true;u.profile='knightFoot';u.mountedWeapon=null;u.entangled=false;u.standardBearer=false;u.fleeing=false;u.formationMoving=false;
    u.knockT=u.knockDur=UNHORSE_DOWN_S;u.target=null;u.path=null;
    foot.add(u);
    const from={x:u.x,y:u.y};
    if(o.killed){for(let d=THROW_U;d>.2;d-=.3){const nx=u.x+Math.cos(h)*d,ny=u.y+Math.sin(h)*d;if(!world.blocked(nx,ny)){u.x=nx;u.y=ny;break}}}
    W.ConquerCombatAnim?.unhorse?.(u,by,{heading:h,side:r.side,killed:!!o.killed,cause:o.cause||null,from});
    return true;
  }
  // Knights on foot: on the ground until knockT runs out; then to the nearest foe within
  // FOOT_ENGAGE_U, else to the nearest friendly regiment, at a footman's pace. In contact (the rules
  // mark him engaged) he stands and fights.
  function footStep(dt){
    let moved=false;const C=combat(),all=(C?.units?.()||[]).concat(C?.enemy?.()||[]);
    for(const u of [...foot]){
      if(u.defeated||(u.stats&&u.stats.hp<=0)||!all.includes(u)){foot.delete(u);continue}
      if(u.knockT>0){u.knockT=Math.max(0,u.knockT-dt);if(!(u.knockT>0))u.knockDur=0;continue}
      if(u.engaged)continue;
      const side=u.faction||'realm';let goal=null,bd=FOOT_ENGAGE_U*FOOT_ENGAGE_U,stand=.5;
      for(const e of all){if(e.defeated||e.neutral||e.routing||e.fleeing||(e.faction||'realm')===side||(e.stats&&e.stats.hp<=0))continue;const d=(e.x-u.x)**2+(e.y-u.y)**2;if(d<bd){bd=d;goal=e}}
      if(!goal){
        let best=null;bd=Infinity;
        for(const o of engine.regiments){if(o.side!==side||o.routed||!o.alive)continue;const d=(o.centreX()-u.x)**2+(o.centreY()-u.y)**2;if(d<bd){bd=d;best=o}}
        if(best){goal={x:best.centreX(),y:best.centreY()};stand=Math.max(best.slots.width,best.slots.depth)/2+best.radius+.6}
      }
      if(!goal)continue;
      const dx=goal.x-u.x,dy=goal.y-u.y,d=Math.hypot(dx,dy);
      if(d<=stand)continue;
      const step=Math.min(FOOT_SPEED*dt,d-stand),nx=u.x+dx/d*step,ny=u.y+dy/d*step;
      if(world.blocked(nx,ny))continue;
      u.x=nx;u.y=ny;u.facing=Math.atan2(dy,dx);moved=true;
    }
    return moved;
  }
  function regimentsOf(units){
    const ids=new Set();if(!engine)return null;
    for(const u of units){if(!engine.owns(u))return null;ids.add(u.regimentId)}
    return[...ids];
  }
  // Input hook: a right-click with only regiment members selected becomes a formation order.
  function handleGroupMove(units,target,o={}){
    const ids=units.length?regimentsOf(units):null;if(!ids?.length)return null;
    ai?.manualMove(ids);
    const res=ids.length===1?[{id:ids[0],...engine.orderMove(ids[0],target,o)}]:engine.orderGroup(ids,target,o);
    return{moved:res.filter(r=>r.ok).length,total:res.length,results:res};
  }
  // Input hook: a click on an enemy regiment member with only regiment members selected.
  function handleGroupAttack(units,foe,o={}){
    const ids=units.length?regimentsOf(units):null;if(!ids?.length||!ai||!foe?.regimentId||!engine.get(foe.regimentId))return null;
    // several regiments sent at one enemy attack it as a group (formation-group.js: foot pins, horse in
    // the flank); one alone, or ordered to charge at once, goes as before
    const n=ids.length>1&&!o.charge&&groups?.attack(ids,foe.regimentId)||ai.attack(ids,foe.regimentId,o);
    return n?{ordered:n,target:foe.regimentId}:null;
  }
  // Ids of the regiments the given units belong to (members outside regiments are skipped).
  function regimentIdsOf(units){if(!engine)return[];const s=new Set();for(const u of units)if(engine.owns(u))s.add(u.regimentId);return[...s]}
  const api={
    world,ensure,formRegiment,disband,owns,moraleOf,suppressedOf,energyOf,chargingAgainst,lancingOf,unhorse,dismounted:()=>[...foot],tick,handleGroupMove,handleGroupAttack,regimentIdsOf,
    knockDown,adoptCrew,releaseCrew,shakeMorale:(id,a)=>engine?.shakeMorale(id,a)??null,
    engine:()=>engine,ai:()=>ai,groups:()=>groups,commander:()=>commander,regiments:()=>engine?engine.regiments.map(r=>engine.state(r.id)):[],
    move:(id,p,o)=>engine?.orderMove(id,p,o),face:(id,h,m)=>engine?.orderFace(id,h,m),wheel:(id,a,s)=>engine?.orderWheel(id,a,s),
    charge:(id,t)=>engine?.orderCharge(id,t),retreat:(id,p)=>engine?.orderRetreat(id,p),stop:id=>engine?.orderStop(id),
    // the player's choice: the battle AI keeps its hands off this regiment's formation
    setFormation:(id,t,o)=>{const ok=engine?.setFormation(id,t,o);if(ok)ai?.pinForm(id);return ok},setFrontage:(id,f)=>engine?.setFrontage(id,f),
    drag:(id,a,b,o)=>engine?.orderDrag(id,a,b,o),deploy:(ids,pts,o)=>engine?.deployAlongLine(ids,pts,o),
    group:(ids,p,o)=>engine?.orderGroup(ids,p,o),
    // slot + footprint preview for the input layer (data only; drawing is the renderer's job)
    preview:(id,p,o)=>engine?.preview(id,p,o)||null,
    reset(){if(engine)for(const r of engine.regiments)release(r);foot.clear();crews.clear();engine=null;ai=null;groups=null;commander=null;snapshot=null;snapshotTick=-1}
  };
  W.ConquerFormationGame=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
