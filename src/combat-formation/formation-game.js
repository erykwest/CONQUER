'use strict';
// CONQUER — Formation Engine ↔ Combat Engine adapter (classic script, no build).
// Owns one ConquerFormation engine for the current combat session and gives it a `world`
// made of the game's own services: routes from ConquerCombat.groundLegs (infantryRoute),
// passability from pointBlockedForPeasant + cliff checks, hostiles from ConquerCombat.enemy(),
// morale read from ConquerCombatRules (stats.brain / MAX_B). Nothing here draws.
// settlement-combat.js calls ConquerFormationGame.{owns,tick,handleGroupMove} through guarded
// hooks; with this file absent the Combat Engine behaves exactly as before.
(function(){
  const W=typeof window!=='undefined'?window:globalThis;
  let engine=null,snapshot=null,snapshotTick=-1,ticks=0,serial=1;
  const CLASS_BY_KIND={infantry:'infantry',archer:'archer',knight:'cavalry'};

  function Core(){return W.ConquerFormation||globalThis.ConquerFormation}
  function combat(){return W.ConquerCombat}
  function obstacles(){
    if(snapshotTick!==ticks){snapshotTick=ticks;snapshot=typeof peasantObstacleSnapshot==='function'?peasantObstacleSnapshot():null}
    return snapshot;
  }
  function livingFoe(e){return!!e&&!e.defeated&&!e.neutral&&!e.routing&&!(e.stats&&e.stats.hp<=0)}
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
    // one route for the whole regiment through the game's own router (no parallel pathfinder)
    route(a,b,clear,reg){
      const C=combat();if(!C?.groundLegs)return[{x:a.x,y:a.y},{x:b.x,y:b.y}];
      const legs=C.groundLegs({x:a.x,y:a.y,id:'formation:'+(reg?.id||''),kind:clear>.45?'squad':'knight'},{x:b.x,y:b.y});
      const pts=legs?.[0]?.points;
      return pts&&pts.length>1?pts.map(p=>({x:p.x,y:p.y})):null;
    },
    nearestFoe(x,y,R,side){
      let best=null,bd=R*R;
      for(const e of combat()?.enemy?.()||[]){if(!livingFoe(e)||e.regimentId)continue;const d=(e.x-x)**2+(e.y-y)**2;if(d<bd){bd=d;best=e}}
      return best;
    },
    nearestThreat(x,y){return world.nearestFoe(x,y,60)},
    restoreMorale(m){const max=W.ConquerCombatRules?.MAX_B||150;if(m.stats)m.stats.brain=Math.max(m.stats.brain||0,max*.4)},
    rallyDistance:18,rallyDelay:8
  };
  function ensure(){
    if(!engine){const F=Core();if(!F)return null;engine=F.createEngine({world,seed:1,maxBrain:W.ConquerCombatRules?.MAX_B||150})}
    return engine;
  }
  function unitsByIds(ids){
    const set=new Set(ids),all=combat()?.units?.()||[];
    return all.filter(u=>set.has(u.id));
  }
  // Turn selected single-figure soldiers into a regiment. Squads (one entity, 5 figures),
  // patrols, captains and men on walls are refused: each regiment member must be one
  // individual Combat Engine unit on the ground.
  function formRegiment(unitIds,o={}){
    const E=ensure();if(!E)return{ok:false,reason:'no-engine'};
    const units=unitsByIds(unitIds).filter(u=>!u.defeated&&!u.routing&&!u.wall&&!u.climbing&&!u.legs?.length&&!u.campState&&CLASS_BY_KIND[u.kind]&&!E.owns(u));
    if(!units.length)return{ok:false,reason:'no-eligible-units'};
    const kinds=new Set(units.map(u=>CLASS_BY_KIND[u.kind]));
    if(kinds.size>1)return{ok:false,reason:'mixed-unit-classes'};
    for(const u of units){u.target=null;u.path=null;u.autoFoe=null}
    let cx=0,cy=0;for(const u of units){cx+=u.x;cy+=u.y}cx/=units.length;cy/=units.length;
    const h=Number.isFinite(o.heading)?o.heading:(units[0].facing??0);
    const r=E.addRegiment({id:o.id||('reg-'+(serial++)),members:units,unitClass:[...kinds][0],formation:o.formation||'block',frontage:o.frontage||0,heading:h,side:units[0].faction||'realm'});
    return{ok:true,id:r.id,size:units.length};
  }
  function disband(id){
    const E=engine;if(!E)return false;
    const r=E.get(id);if(!r)return false;
    for(const m of r.members){m.formationHold=false}
    return E.removeRegiment(id);
  }
  function owns(u){return!!engine&&engine.owns(u)}
  function tick(dt){
    const E=engine;if(!E||!E.regiments.length)return false;
    ticks++;
    // a member climbing or on a wall stays under the Combat Engine's legs until he is down
    for(const r of E.regiments)for(const m of r.members)m.formationHold=!!(m.wall||m.climbing||m.legs?.length);
    for(const r of E.regiments.slice())if(!r.members.some(m=>!m.defeated))E.removeRegiment(r.id);
    // a restored or reset combat session replaces the unit objects: drop stale regiments
    if(ticks%20===0){const units=combat()?.units?.()||[];for(const r of E.regiments.slice())if(!units.includes(r.members[0]))E.removeRegiment(r.id)}
    E.tick(dt);
    return E.regiments.length>0;
  }
  function regimentsOf(units){
    const ids=new Set();if(!engine)return null;
    for(const u of units){if(!engine.owns(u))return null;ids.add(u.regimentId)}
    return[...ids];
  }
  // Input hook: a right-click with only regiment members selected becomes a formation order.
  function handleGroupMove(units,target,o={}){
    const ids=units.length?regimentsOf(units):null;if(!ids?.length)return null;
    const res=ids.length===1?[{id:ids[0],...engine.orderMove(ids[0],target,o)}]:engine.orderGroup(ids,target,o);
    return{moved:res.filter(r=>r.ok).length,total:res.length,results:res};
  }
  const api={
    world,ensure,formRegiment,disband,owns,tick,handleGroupMove,
    engine:()=>engine,regiments:()=>engine?engine.regiments.map(r=>engine.state(r.id)):[],
    move:(id,p,o)=>engine?.orderMove(id,p,o),face:(id,h,m)=>engine?.orderFace(id,h,m),wheel:(id,a,s)=>engine?.orderWheel(id,a,s),
    charge:(id,t)=>engine?.orderCharge(id,t),retreat:(id,p)=>engine?.orderRetreat(id,p),stop:id=>engine?.orderStop(id),
    setFormation:(id,t,o)=>engine?.setFormation(id,t,o),setFrontage:(id,f)=>engine?.setFrontage(id,f),
    drag:(id,a,b,o)=>engine?.orderDrag(id,a,b,o),deploy:(ids,pts,o)=>engine?.deployAlongLine(ids,pts,o),
    group:(ids,p,o)=>engine?.orderGroup(ids,p,o),
    // slot + footprint preview for the input layer (data only; drawing is the renderer's job)
    preview:(id,p,o)=>engine?.preview(id,p,o)||null,
    reset(){engine=null;snapshot=null;snapshotTick=-1}
  };
  W.ConquerFormationGame=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
