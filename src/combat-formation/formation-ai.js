'use strict';
// CONQUER — Battle AI for regiments (classic script, no build, no DOM).
// Sits above the Formation Engine (formation-core.js) and only gives it the orders it already
// exposes: orderMove / orderCharge / orderFace / orderRetreat / orderStop / rout. Movement stays
// with the engine; contact, damage, shooting and the men's own morale stay with
// ConquerCombatRules. Ported from COFFEE_BATTLES (the author's own project, see PROVENANCE #12):
// stances hold / aggressive / elusive, sticky lock target, auto-charge inside a range, pursuit
// with a cap, morale states, allied-rout contagion and the Army AI on a timer.
//
// Mapping from a Coffee Battles block to a CONQUER regiment of individual men:
// - regiment morale = the engine's one value per regiment (`r.morale`, decision 16/12/2026: the
//   men have no morale of their own). States: steady > .5, shaken > .25, wavering > ROUT, else rout.
// - an allied regiment routing nearby shakes it (engine.shakeMorale); out of melee it recovers in
//   the engine. Nothing here writes rules-owned state.
// - a charge's impact and morale shock are the engine's (ConquerFormation.CHARGE, decision
//   18/12/2026, superseding the 09/12 "no morale shock"): where cavalry hits matters, a flank or
//   rear charge breaks a regiment, so the cavalry goes round.
// - cavalry does not stay in a standing melee (decision 21/12/2026, D-CAV-BREAK-261221): it rides
//   through what it breaks (ConquerFormation.BREAK), breaks off a melee after CAV_STATIC_S, rides a
//   loop round the enemy and charges again (cavalryCycle); thrown back by a pike front it trots
//   back to its own lines, regroups and charges again (decision 22/12/2026).
(function(root){
  const CFG=Object.freeze({
    THINK_S:.5,
    SIGHT_U:25,            // fog of war: a regiment sees enemy regiments this far (centre to centre);
                           // the general sees farther (formation-commander SIGHT_U)            // each regiment decides every half second (staggered)
    ARMY_S:2,              // Army AI refresh (Coffee Battles ARMY_AI_REFRESH_S)
    CHARGE_U:Object.freeze({infantry:6,archer:4,cavalry:12,horseArcher:4}),   // auto-charge range, edge to edge
    COUNTER_U:4,           // defensive: counter-charge an enemy this close
    ELUSIVE_U:7,
    HA_STAND:.8,HA_FLEE:.65,   // horse archers: stand at 80% of the bow's reach, ride off inside 65%           // elusive / skirmishers fall back from melee this close
    FALLBACK_U:9,          // how far they fall back
    PURSUIT_U:25,          // pursuit gives up after this much distance run
    PURSUIT_S:20,          // ... or after this long
    REISSUE_U:3,           // re-plan an approach only when the target moved this far
    REISSUE_S:3,           // ... or after this many seconds
    SHAKEN:.5,WAVERING:.25,ROUT:.12,
    // an allied rout within ALLY_ROUT_U takes up to ALLY_ROUT_PANIC of morale, less the farther it
    // is; a regiment takes at most one such blow every ALLY_ROUT_GAP_S (else, with one morale per
    // regiment, a chain of routs in a dense line broke a whole army within a second: CAMPAL·IA)
    ALLY_ROUT_U:14,ALLY_ROUT_PANIC:.15,ALLY_ROUT_GAP_S:4,
    POST_U:2.5,
    // cavalry cycle (decision 21/12/2026 «la cavalleria cerchi di divincolarsi dal combattimento
    // statico prediligendo movimenti di attraversamento e circolari per cariche successive»): after
    // CAV_STATIC_S of standing melee it breaks off (unless one side is about to break), rides a loop
    // round the enemy (CAV_SEG_U legs, turning at most CAV_TURN each, CAV_LOOP_MAX legs) to a point
    // CAV_RUNUP_U off its nearest side (a pike front: its flanks and rear only; cavalry: straight
    // back) and charges again;
    // after riding through it does the same at once.
    CAV_STATIC_S:1.5,CAV_RUNUP_U:4,CAV_SEG_U:2,CAV_TURN:.6,CAV_LOOP_MAX:14,
    // against a pike front (decision 22/12/2026, «il nemico resiste: impatto, ritirata e nuova
    // carica»): CAV_CLASH_S after the braced impact the riders break off, trot CAV_RETIRE_U back
    // towards their own lines, regroup for CAV_REGROUP_S (fresh lances) and charge again. A regiment
    // that has lost knights from the saddle breaks off a standing melee sooner.
    CAV_CLASH_S:.8,CAV_RETIRE_U:10,CAV_REGROUP_S:3,
    // a swirling melee of two cavalries (BREAK.SWIRL_*): the side with less heart breaks off after
    // CAV_SWIRL_S, the other holds on CAV_SWIRL_HOLD times longer
    CAV_SWIRL_S:4,CAV_SWIRL_HOLD:1.6,
    // the formation fits the moment (decision 22/12/2026 «vantaggi veri alle formazioni»), only for the
    // armies the AI commands and never over the player's own choice: cavalry in wedge against a
    // target within WEDGE_U (not a pike front), archers in line, foot in column on a march of
    // COLUMN_MARCH_U or more with no enemy within COLUMN_FAR_U (back to block within COLUMN_NEAR_U)
    WEDGE_U:18,WEDGE_OFF_U:23,COLUMN_MARCH_U:10,COLUMN_FAR_U:16,COLUMN_NEAR_U:12,
    LOG:40
  });
  const STANCES=Object.freeze(['hold','defensive','aggressive','elusive']);
  const W=typeof window!=='undefined'?window:root;

  function createBattleAI(engine,opts={}){
    const recs=new Map();          // regiment id -> AI record
    const doctrine={};             // side -> 'attack' | 'defend' (absent: the player commands)
    const log=[];
    let time=0,armyT=0,serial=0;
    // Reach of a shooting regiment: its own men's ranged profile (crossbowmen 13, bowmen 15).
    const range=opts.archerRange||(r=>{
      const R=W.ConquerCombatRules,m=r?.members?.[0];
      return (m&&R?.rangedProfile?R.rangedProfile(m):R?.PROFILES?.archer)?.range||15;
    });

    // Regiments that shoot and skirmish: foot archers (bows, crossbows, javelins) and horse archers.
    const shooting=c=>c==='archer'||c==='horseArcher';
    function rec(r){
      let a=recs.get(r.id);
      if(!a){a={id:r.id,stance:shooting(r.unitClass)?'defensive':'hold',fireAtWill:true,lockId:null,chargeOverride:null,
        manual:false,pinned:false,wasRouted:false,moraleState:'steady',targetId:null,pursuit:null,phase:null,
        lastAim:null,lastAimT:-1e9,nextThink:(serial++%7)*CFG.THINK_S/7};recs.set(r.id,a)}
      return a;
    }
    function say(text,id){log.push({t:Math.round(time*10)/10,id,text});if(log.length>CFG.LOG)log.shift()}
    const cx=r=>r.centreX(),cy=r=>r.centreY();
    const size=r=>Math.max(r.slots.width,r.slots.depth)/2+r.radius;
    // edge-to-edge gap between two regiments (centres minus half sizes)
    const gap=(a,b)=>Math.max(0,Math.hypot(cx(a)-cx(b),cy(a)-cy(b))-size(a)-size(b));
    const usable=o=>!!o&&o.alive>0;
    // what the regiment itself can see: enemy regiments within SIGHT_U of its centre (fog of war).
    // A target given by the player or the general (lockId) is followed even beyond it.
    function enemies(r){const x=cx(r),y=cy(r),R=CFG.SIGHT_U;return engine.regiments.filter(o=>o.side!==r.side&&usable(o)&&Math.hypot(cx(o)-x,cy(o)-y)<=R)}
    const sees=(r,o)=>Math.hypot(cx(o)-cx(r),cy(o)-cy(r))<=CFG.SIGHT_U;
    const objective={};   // side -> {x,y}: where the enemy is believed to be (general / army AI)
    function nearest(r,list,pred){
      let best=null,bd=Infinity;
      for(const o of list){if(pred&&!pred(o))continue;const d=gap(r,o);if(d<bd){bd=d;best=o}}
      return best?{reg:best,d:bd}:null;
    }

    // ---- morale ---------------------------------------------------------------------------
    function effMorale(r){return r.morale??1}
    function moraleState(r,a){
      if(r.routed)return'rout';
      const m=effMorale(r,a);
      return m>CFG.SHAKEN?'steady':m>CFG.WAVERING?'shaken':m>CFG.ROUT?'wavering':'rout';
    }
    const LABEL={steady:'saldo',shaken:'scosso',wavering:'vacillante',rout:'in rotta'};
    function updateMorale(r,a,dt){
      const next=moraleState(r,a);
      if(next==='rout'&&!r.routed)engine.rout(r.id,'morale');
      if(next!==a.moraleState){say('morale '+LABEL[a.moraleState]+' → '+LABEL[next],r.id);a.moraleState=next}
    }
    function onRout(r){
      const a=rec(r);a.pursuit=null;a.phase=null;a.manual=false;
      say('ROTTA',r.id);
      for(const o of engine.regiments){
        if(o===r||o.side!==r.side||o.routed||!usable(o))continue;
        const d=Math.hypot(cx(o)-cx(r),cy(o)-cy(r));if(d>CFG.ALLY_ROUT_U)continue;
        const b=rec(o);if(time-(b.shakenAt??-1e9)<CFG.ALLY_ROUT_GAP_S)continue;
        const loss=CFG.ALLY_ROUT_PANIC*(1-d/CFG.ALLY_ROUT_U);b.shakenAt=time;
        engine.shakeMorale(o.id,loss);
        say('vede fuggire '+r.id+' (morale −'+loss.toFixed(2)+')',o.id);
      }
    }
    function onRally(r){const a=rec(r);a.lockId=null;a.targetId=null;a.moraleState=moraleState(r,a);say('si raduna',r.id)}
    // a routed regiment rallies only when no enemy is pursuing it (Coffee Battles safeToRally)
    function canRally(r){for(const a of recs.values())if(a.pursuit&&a.pursuit.id===r.id)return false;return true}

    // ---- orders -----------------------------------------------------------------------------
    function aimChanged(a,t){
      if(!a.lastAim||time-a.lastAimT>CFG.REISSUE_S)return true;
      return Math.hypot(a.lastAim.x-t.x,a.lastAim.y-t.y)>CFG.REISSUE_U;
    }
    function markAim(a,t){a.lastAim={x:t.x,y:t.y};a.lastAimT=time}
    function charge(r,a,t){
      if(r.charging===t.id)return;
      formUp(r,a,t);   // ordered to charge from afar: it forms on the move
      const res=engine.orderCharge(r.id,t.id);
      if(res&&res.ok!==false){a.phase='charge';a.targetId=t.id;say('CARICA su '+t.id,r.id)}
    }
    function face(r,t){
      const h=Math.atan2(cy(t)-cy(r),cx(t)-cx(r));
      let dh=h-r.h;while(dh>Math.PI)dh-=2*Math.PI;while(dh<-Math.PI)dh+=2*Math.PI;
      if(Math.abs(dh)>.35&&!r.phaseCount&&!r.engagedCount)engine.orderFace(r.id,h);
    }
    // walk up to `stand` units from the target's edge, facing it
    function approach(r,a,t,stand){
      const dx=cx(t)-cx(r),dy=cy(t)-cy(r),d=Math.hypot(dx,dy)||1;
      const back=size(t)+size(r)+stand;
      if(d<=back+.5){face(r,t);return}
      const h=Math.atan2(dy,dx);
      // the anchor is the front-centre: centre + half depth along the new heading
      const p={x:cx(t)-dx/d*back+Math.cos(h)*r.slots.depth/2,y:cy(t)-dy/d*back+Math.sin(h)*r.slots.depth/2};
      if(!aimChanged(a,p)&&r.phaseCount)return;
      markAim(a,p);a.phase='approach';a.targetId=t.id;
      engine.orderMove(r.id,p,{heading:h,run:a.chargeOverride===true});
    }
    function fallBack(r,a,t){
      const dx=cx(r)-cx(t),dy=cy(r)-cy(t),d=Math.hypot(dx,dy)||1;
      const p={x:r.ax+dx/d*CFG.FALLBACK_U,y:r.ay+dy/d*CFG.FALLBACK_U};
      if(r.retreating&&!aimChanged(a,p))return;
      markAim(a,p);a.phase='fallback';
      if(engine.orderRetreat(r.id,p)?.ok)say('ripiega da '+t.id,r.id);
    }
    function halt(r,a){if(a.phase&&a.phase!=='hold'&&a.phase!=='shoot'&&!r.engagedCount)engine.orderStop(r.id);a.phase='hold';a.lastAim=null}
    // cavalry: an enemy already fighting someone else is hit on the flank or rear
    function flankPoint(r,t){
      const h=t.h,fx=Math.cos(h),fy=Math.sin(h),lx=-fy,ly=fx;
      const off=t.slots.width/2+size(r)+3,back=t.slots.depth/2+size(r)+3,tx=cx(t),ty=cy(t);
      const cands=[{x:tx+lx*off,y:ty+ly*off},{x:tx-lx*off,y:ty-ly*off},{x:tx-fx*back,y:ty-fy*back}];
      let best=cands[0],bd=Infinity;
      for(const c of cands){const d=Math.hypot(c.x-cx(r),c.y-cy(r));if(d<bd){bd=d;best=c}}
      return{p:best,d:bd};
    }

    // ---- cavalry cycle: break off, ride round, charge again (CFG.CAV_*) -------------------------
    const angDiff=(a,b)=>{let d=(b-a)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;else if(d<-Math.PI)d+=2*Math.PI;return d};
    // the enemy regiment most of its men are fighting
    function meleeFoe(r){
      const n=new Map();let best=null,bn=0;
      for(const f of r.foe){const o=f&&f.regimentId!=null?engine.get(f.regimentId):null;if(!o||o.side===r.side||!usable(o))continue;const k=(n.get(o)||0)+1;n.set(o,k);if(k>bn){bn=k;best=o}}
      return best;
    }
    // The loop: from where it stands (turned about when breaking off a melee), legs of CAV_SEG_U
    // turning at most CAV_TURN, round the enemy (never through it) to the run-up point, then turned
    // towards the enemy.
    function ride(r,a,t,fromMelee){
      // the run-up point lies one turning circle (SEG/TURN) beyond the run-up: the turn towards the
      // enemy at the end of the loop brings the riders back that much
      const T={x:cx(t),y:cy(t)},R0=size(t)+size(r),SEG=CFG.CAV_SEG_U,TURN=CFG.CAV_TURN,run=CFG.CAV_RUNUP_U+SEG/TURN;
      let x=cx(r),y=cy(r),h=fromMelee?r.h+Math.PI:r.h;
      let S;
      if(t.unitClass==='cavalry'){const d=Math.hypot(x-T.x,y-T.y)||1;S={x:T.x+(x-T.x)/d*(R0+run),y:T.y+(y-T.y)/d*(R0+run)}}
      else{
        // the nearest of its flanks and rear, or its front too unless it is a pike front (t.brace)
        const fx=Math.cos(t.h),fy=Math.sin(t.h),off=R0+run,cands=[{x:T.x-fy*off,y:T.y+fx*off},{x:T.x+fy*off,y:T.y-fx*off},{x:T.x-fx*off,y:T.y-fy*off}];
        if(!(t.brace>=.5))cands.push({x:T.x+fx*off,y:T.y+fy*off});
        let bd=Infinity;
        for(const c of cands){const d=Math.hypot(c.x-x,c.y-y);if(d<bd){bd=d;S=c}}
      }
      const pts=[];let aligning=false;
      if(fromMelee){x+=Math.cos(h)*SEG;y+=Math.sin(h)*SEG;pts.push({x,y})}
      for(let k=0;k<CFG.CAV_LOOP_MAX;k++){
        if(!aligning&&Math.hypot(S.x-x,S.y-y)<SEG*1.2)aligning=true;
        const toT=Math.atan2(T.y-y,T.x-x);
        if(aligning&&Math.abs(angDiff(h,toT))<.35)break;
        let want=aligning?toT:Math.atan2(S.y-y,S.x-x);
        const radial=Math.atan2(y-T.y,x-T.x);
        if(Math.hypot(x-T.x,y-T.y)<R0+2){
          // too close: ride round the enemy on the side of the run-up point, a little outwards
          const side=Math.sign(angDiff(radial,Math.atan2(S.y-T.y,S.x-T.x)))||1;
          want=radial+side*(Math.PI/2-.3);
        }
        h+=Math.max(-TURN,Math.min(TURN,angDiff(h,want)));
        x+=Math.cos(h)*SEG;y+=Math.sin(h)*SEG;pts.push({x,y});
      }
      a.phase='ride';a.rideId=t.id;a.staticT=0;a.lastAim=null;
      if(!pts.length){a.phase=null;charge(r,a,t);return}
      const res=fromMelee?engine.orderDisengage(r.id,pts):engine.orderRide(r.id,pts,{run:true});
      if(res&&res.ok)say(fromMelee?'si sgancia da '+t.id+' e gira per ricaricare':'attraversa '+t.id+' e gira per ricaricare',r.id);
      else{a.phase=null;a.rideId=null}
    }
    // true: the cycle decided this turn (breaking in, riding the loop, standing melee)
    // Thrown back by pikes: trot back towards its own lines (away from the enemy, leaning to the
    // centre of its own army), then regroup.
    function retire(r,a,t){
      const ex=cx(r)-cx(t),ey=cy(r)-cy(t),ed=Math.hypot(ex,ey)||1;
      let ox=0,oy=0,n=0;for(const o of engine.regiments)if(o!==r&&o.side===r.side&&usable(o)&&!o.routed){ox+=cx(o);oy+=cy(o);n++}
      let dx=ex/ed,dy=ey/ed;
      if(n){const fx=ox/n-cx(r),fy=oy/n-cy(r),fd=Math.hypot(fx,fy);if(fd>1){dx+=.7*fx/fd;dy+=.7*fy/fd}}
      const dd=Math.hypot(dx,dy)||1;dx/=dd;dy/=dd;
      const L=CFG.CAV_RETIRE_U,pts=[{x:cx(r)+dx*L*.3,y:cy(r)+dy*L*.3},{x:cx(r)+dx*L,y:cy(r)+dy*L}];
      a.repulsedAt=null;a.phase='retire';a.rideId=t.id;a.staticT=0;a.lastAim=null;
      const res=engine.orderDisengage(r.id,pts,{run:false});
      if(res&&res.ok)say('respinta dalle picche di '+t.id+': torna a riordinarsi',r.id);
      else{a.phase=null;charge(r,a,t)}
    }
    // fatigue (ConquerFormation.FATIGUE): spent cavalry does not ride in again; it gets its breath
    // back, standing off, until it is fresh (above TIRED) again
    const FAT=()=>(W.ConquerFormation||root.ConquerFormation)?.FATIGUE;
    function recharge(r,a,t){
      const F=FAT();
      if(F&&r.energy<=F.SPENT*F.MAX){a.phase='breath';a.rideId=t.id;say('cavalli sfiniti: riprende fiato',r.id);return}
      charge(r,a,t);
    }
    function cavalryCycle(r,a){
      if(a.stance==='elusive'||a.stance==='hold'&&a.lockId==null||a.chargeOverride===false)return false;
      if(a.phase==='breath'){
        const F=FAT();if(r.engagedCount||!F||r.energy>F.TIRED*F.MAX){a.phase=null}else return true;
        const t=a.rideId!=null?engine.get(a.rideId):null;a.rideId=null;
        if(t&&usable(t)&&!t.routed&&t.side!==r.side){say('cavalli riposati: ricarica '+t.id,r.id);charge(r,a,t);return true}
        return false;
      }
      if(r.breaking){a.phase='break';a.staticT=0;return true}
      if(a.phase==='retire'){
        if(r.phaseCount)return true;
        const t=a.rideId!=null?engine.get(a.rideId):null;
        a.phase='regroup';a.regroupUntil=time+CFG.CAV_REGROUP_S;
        if(t&&usable(t))face(r,t);
        return true;
      }
      if(a.phase==='regroup'){
        if(time<a.regroupUntil)return true;
        const t=a.rideId!=null?engine.get(a.rideId):null;a.phase=null;a.rideId=null;
        if(t&&usable(t)&&!t.routed&&t.side!==r.side){say('lance nuove: ricarica '+t.id,r.id);recharge(r,a,t);return true}
        return false;
      }
      if(a.repulsedAt!=null){
        const t=engine.get(a.repulsedBy);
        if(!t||!usable(t)||t.routed){a.repulsedAt=null}
        else{if(time-a.repulsedAt>=CFG.CAV_CLASH_S)retire(r,a,t);else a.phase='clash';return true}
      }
      if(a.phase==='ride'){
        if(r.phaseCount)return true;
        const t=a.rideId!=null?engine.get(a.rideId):null;a.phase=null;a.rideId=null;
        if(t&&usable(t)&&!t.routed&&t.side!==r.side){recharge(r,a,t);return true}
        return false;
      }
      // rode through and out (the charge is over without a standing melee): round for the next one
      if(a.phase==='charge'&&!r.charging&&!r.engagedCount){
        const t=a.targetId!=null?engine.get(a.targetId):null;
        if(t&&usable(t)&&!t.routed&&t.side!==r.side){ride(r,a,t,false);return true}
        return false;
      }
      if(r.engagedCount&&!r.retreating&&!r.phaseCount){
        a.staticT=(a.staticT||0)+CFG.THINK_S;
        // fighting men outside any regiment (knights fallen from the saddle): ride round the target it
        // was given, else the nearest enemy regiment
        let t=meleeFoe(r);
        if(!t){const f=target(r,a);t=f&&!f.reg.routed?f.reg:null}
        // the more knights it has lost from the saddle, the sooner it gets out; in a swirling melee
        // the weaker heart gets out first
        const limit=r.swirlT>0&&t?CFG.CAV_SWIRL_S*(effMorale(r)>=effMorale(t)?CFG.CAV_SWIRL_HOLD:1):CFG.CAV_STATIC_S*Math.max(.3,1-2*(r.unhorsed||0)/Math.max(1,r.men0));
        if(a.staticT>=limit&&t&&effMorale(r)>CFG.WAVERING&&effMorale(t)>CFG.WAVERING){ride(r,a,t,true);return true}
        a.phase='melee';return true;
      }
      a.staticT=0;return false;
    }

    // ---- target choice (sticky, Coffee Battles issueAttackNearest) ---------------------------
    function target(r,a){
      const lock=a.lockId!=null?engine.get(a.lockId):null;
      if(lock&&usable(lock)&&lock.side!==r.side)return{reg:lock,d:gap(r,lock),locked:true};
      if(a.lockId!=null){say('bersaglio perso',r.id);a.lockId=null}
      const cur=a.targetId!=null?engine.get(a.targetId):null;
      if(cur&&usable(cur)&&!cur.routed&&cur.side!==r.side&&sees(r,cur))return{reg:cur,d:gap(r,cur)};
      return nearest(r,enemies(r),o=>!o.routed)||nearest(r,enemies(r));
    }

    // ---- pursuit ------------------------------------------------------------------------------
    function pursue(r,a,t){
      if(!a.pursuit||a.pursuit.id!==t.id){a.pursuit={id:t.id,x:cx(r),y:cy(r),run:0,t0:time};say('insegue '+t.id,r.id)}
      const p=a.pursuit;p.run+=Math.hypot(cx(r)-p.x,cy(r)-p.y);p.x=cx(r);p.y=cy(r);
      if(p.run>CFG.PURSUIT_U||time-p.t0>CFG.PURSUIT_S||!t.routed||!sees(r,t)){
        say(t.routed?'smette di inseguire':'il nemico si è radunato',r.id);
        a.pursuit=null;a.targetId=null;if(a.lockId===t.id)a.lockId=null;engine.orderStop(r.id);a.phase='hold';return;
      }
      // the engine refuses to charge a routed regiment: run after its centre instead
      const aim={x:cx(t),y:cy(t)};
      if(aimChanged(a,aim)||!r.phaseCount){markAim(a,aim);engine.orderMove(r.id,aim,{run:true})}
      a.phase='pursuit';
    }

    // ---- formation (CFG.WEDGE_*, COLUMN_*) ------------------------------------------------------
    const FORM_NAME={wedge:'a cuneo',line:'in linea',column:'in colonna',block:'in blocco'};
    function formUp(r,a,charged=null){
      if(a.formPinned||!a.autoForm&&!doctrine[r.side])return;
      if(r.engagedCount||r.charging||r.breaking||r.retreating||r.disengaging||r.disorderT>0)return;
      let want='block';
      if(r.unitClass==='archer')want='line';
      else{
        const f=charged?{reg:charged,d:0}:target(r,a),t=f&&!f.reg.routed?f.reg:null;
        if(r.unitClass==='cavalry'){
          if(t&&f.d<(r.type==='wedge'?CFG.WEDGE_OFF_U:CFG.WEDGE_U)&&!(t.brace>=.5))want='wedge';
        }else if(r.phaseCount&&r.pathLen){
          const near=nearest(r,enemies(r),o=>!o.routed),end=r.path[r.pathLen-1],left=Math.hypot(end.x-r.ax,end.y-r.ay);
          if(r.type==='column'?left>2&&(!near||near.d>CFG.COLUMN_NEAR_U):left>CFG.COLUMN_MARCH_U&&(!near||near.d>CFG.COLUMN_FAR_U))want='column';
        }
      }
      if(r.type===want||r.type==='square'||r.type==='loose')return;
      if(r.type==='block')a.blockFrontage=r.requestedFrontage;   // back in block it takes the same front
      if(engine.setFormation(r.id,want,want==='block'&&a.blockFrontage?{frontage:Math.min(a.blockFrontage,r.alive)}:{}))say('si dispone '+FORM_NAME[want],r.id);
    }

    // ---- one regiment's decision ----------------------------------------------------------------
    function think(r,a){
      if(r.routed||!usable(r))return;
      // a player's move order runs to its end before the stance takes over again
      if(a.manual){if(r.phaseCount)return;a.manual=false;a.phase='hold'}
      formUp(r,a);
      if(a.pursuit){const t=engine.get(a.pursuit.id);if(t&&usable(t)){pursue(r,a,t);return}a.pursuit=null}
      // out of breath (ConquerFormation.FATIGUE): it cannot move, it stands and recovers
      if(!(r.energy>0)&&!r.engagedCount){if(a.phase!=='rest')say('esausto, riprende fiato',r.id);a.phase='rest';return}
      if(r.unitClass==='cavalry'&&cavalryCycle(r,a))return;
      if(r.engagedCount&&!r.retreating){a.phase='melee';return}
      // a commander's post (reserve line, fallback, withdraw): march there, then the stance acts
      if(a.post){
        const p=a.post,d=Math.hypot(p.x-cx(r),p.y-cy(r));
        if(d>CFG.POST_U){
          if(!p.issued||!r.phaseCount){p.issued=true;engine.orderMove(r.id,{x:p.x,y:p.y},{heading:p.h,run:!!p.run})}
          a.phase='post';return;
        }
        p.issued=false;
        if(a.stance==='hold'){if(Number.isFinite(p.h)&&Math.abs(Math.atan2(Math.sin(p.h-r.h),Math.cos(p.h-r.h)))>.3&&!r.phaseCount)engine.orderFace(r.id,p.h);a.phase='hold';return}
      }
      const st=a.moraleState;
      const found=target(r,a);
      if(!found){
        // nothing in sight: an aggressive regiment marches on where the enemy is believed to be
        const ob=objective[r.side];
        if(a.stance==='aggressive'&&ob&&Math.hypot(ob.x-cx(r),ob.y-cy(r))>CFG.SIGHT_U*.5){
          if(aimChanged(a,ob)||!r.phaseCount){markAim(a,ob);a.phase='search';engine.orderMove(r.id,{x:ob.x,y:ob.y},{heading:Math.atan2(ob.y-cy(r),ob.x-cx(r))})}
          return;
        }
        halt(r,a);return;
      }
      const t=found.reg,d=found.d,cls=r.unitClass;
      const voluntary=st==='steady'||st==='shaken';   // wavering men do not go looking for a fight
      if(t.routed){
        if((a.stance==='aggressive'||found.locked)&&voluntary&&!shooting(cls)){pursue(r,a,t);return}
        a.targetId=null;halt(r,a);return;
      }
      if(shooting(cls)){
        const meleeNear=nearest(r,enemies(r),o=>!o.routed&&!shooting(o.unitClass));
        // Keep away from melee, but not so far that the weapon never reaches: ELUSIVE_U for bows and
        // crossbows, 2.5 U front to front for javelins (range 7: the front ranks still throw).
        const keep=meleeNear?Math.min(CFG.ELUSIVE_U,Math.max(1,range(r)-2.5)):0;
        // Horse archers (user, 23/12/2026: «a circa 80% della gittata per tirare e avere il tempo di
        // ripiegare senza essere caricata»): they stand at HA_STAND of their reach, centre to centre,
        // and ride off only when melee comes inside HA_FLEE of it, never in between: no back and forth.
        const horse=cls==='horseArcher',centre=x=>Math.hypot(cx(x)-cx(r),cy(x)-cy(r));
        if(a.stance!=='hold'&&meleeNear&&(horse?centre(meleeNear.reg)<range(r)*CFG.HA_FLEE:meleeNear.d<keep)){fallBack(r,a,meleeNear.reg);return}
        const shoot=nearest(r,enemies(r),o=>!o.routed);
        // in reach: centre to centre (bows, crossbows), or front rank to front rank for short weapons
        const inRange=x=>!!x&&(Math.hypot(cx(x)-cx(r),cy(x)-cy(r))<=range(r)-.5||range(r)<=7&&gap(r,x)<=range(r)-1.5);
        const aimAt=found.locked?t:shoot?.reg;
        if(inRange(aimAt)&&(a.fireAtWill||found.locked)){
          if(r.phaseCount&&a.phase==='approach')engine.orderStop(r.id);
          a.phase='shoot';a.targetId=aimAt.id;face(r,aimAt);return;
        }
        if((a.stance==='aggressive'||found.locked)&&voluntary){
          const to=aimAt||t,stand=horse?range(r)*CFG.HA_STAND-size(r)-size(to):range(r)-size(r)-size(to)-3;
          approach(r,a,to,Math.max(1,stand));return;
        }
        halt(r,a);return;
      }
      const reach=a.chargeOverride===false?-1:CFG.CHARGE_U[cls]??6;
      if(a.stance==='elusive'){
        if(d<CFG.ELUSIVE_U){fallBack(r,a,t);return}
        halt(r,a);return;
      }
      if(a.stance==='hold'&&!found.locked){halt(r,a);face(r,t);return}
      if(a.stance==='defensive'&&!found.locked){
        if(d<=CFG.COUNTER_U&&voluntary&&reach>=0){charge(r,a,t);return}
        halt(r,a);face(r,t);return;
      }
      if(!voluntary&&!found.locked){halt(r,a);return}
      // aggressive (or locked): cavalry goes round an enemy that is already fighting
      if(cls==='cavalry'&&t.engagedCount&&!found.locked&&a.phase!=='charge'){
        const f=flankPoint(r,t);
        if(f.d>3){
          if(aimChanged(a,f.p)||!r.phaseCount){markAim(a,f.p);a.phase='flank';a.targetId=t.id;
            engine.orderMove(r.id,f.p,{run:true,heading:Math.atan2(cy(t)-f.p.y,cx(t)-f.p.x)});say('aggira '+t.id,r.id)}
          return;
        }
        charge(r,a,t);return;
      }
      if(a.chargeOverride===true||(reach>=0&&d<=reach)){charge(r,a,t);return}
      approach(r,a,t,reach>=0?Math.max(.5,reach-1):0);
    }

    // ---- Army AI ------------------------------------------------------------------------------
    // attack: everyone aggressive, cavalry kept back until the lines touch.
    // defend: infantry and archers defensive (counter-charge / shoot and skirmish), cavalry
    // waits for an enemy that is already in melee, then flanks it.
    function army(){
      for(const side of Object.keys(doctrine)){
        const lineTouched=engine.regiments.some(o=>o.side!==side&&usable(o)&&o.engagedCount>0);
        if(doctrine[side]==='commander')continue;   // formation-commander.js drives this side
        for(const r of engine.regiments){
          if(r.side!==side||!usable(r)||r.routed)continue;
          const a=rec(r);if(a.manual||a.pinned||a.lockId!=null)continue;   // the player's own stance wins
          let s;
          if(doctrine[side]==='attack')s=r.unitClass==='cavalry'&&!lineTouched?'defensive':'aggressive';
          else s=r.unitClass==='cavalry'&&lineTouched?'aggressive':'defensive';
          if(a.stance!==s){a.stance=s;a.targetId=null}
        }
      }
    }

    function tick(dt){
      if(!(dt>0))return;
      time+=dt;
      for(const id of recs.keys())if(!engine.get(id))recs.delete(id);
      // rout / rally read from the regiment flag, not engine.events: a rout started between
      // two ticks (engine.rout from a command) would be lost when the next tick clears events
      for(const r of engine.regiments){const a=rec(r);if(r.routed!==a.wasRouted){a.wasRouted=r.routed;if(r.routed)onRout(r);else onRally(r)}}
      // a charge thrown back by pikes (this tick's engine events): the cavalry cycle retires it
      for(const ev of engine.events)if(ev.type==='impact'&&ev.braced){const r=engine.get(ev.id);if(r){const a=rec(r);a.repulsedAt=time;a.repulsedBy=ev.target;a.nextThink=Math.min(a.nextThink,time+CFG.CAV_CLASH_S)}}
      if(time>=armyT){armyT=time+CFG.ARMY_S;army()}
      for(const r of engine.regiments){
        const a=rec(r);
        updateMorale(r,a,dt);
        if(time<a.nextThink)continue;
        a.nextThink=time+CFG.THINK_S;
        think(r,a);
      }
    }

    // ---- commands (player / DEV / panel) --------------------------------------------------------
    const ids=x=>(Array.isArray(x)?x:[x]).filter(id=>engine.get(id));
    const api={
      CFG,STANCES,log,records:recs,
      tick,canRally,
      setStance(list,stance){if(!STANCES.includes(stance))return 0;let n=0;for(const id of ids(list)){const a=rec(engine.get(id));a.stance=stance;a.pinned=true;a.manual=false;a.post=null;a.targetId=null;a.nextThink=time;n++}return n},
      setFireAtWill(list,on){let n=0;for(const id of ids(list)){rec(engine.get(id)).fireAtWill=!!on;n++}return n},
      // chargeOverride: true = always run in, false = never charge (walk into contact), null = auto
      setChargeMode(list,mode){let n=0;for(const id of ids(list)){rec(engine.get(id)).chargeOverride=mode===true||mode===false?mode:null;n++}return n},
      attack(list,targetId,o={}){
        const t=engine.get(targetId);if(!t)return 0;let n=0;
        for(const id of ids(list)){
          const r=engine.get(id);if(r.side===t.side)continue;
          const a=rec(r);a.lockId=targetId;a.targetId=targetId;a.manual=false;a.pursuit=null;a.post=null;a.lastAim=null;
          if(o.charge)a.chargeOverride=true;
          a.nextThink=time;n++;
        }
        return n;
      },
      clearTarget(list){for(const id of ids(list)){const a=rec(engine.get(id));a.lockId=null;a.targetId=null}},
      // the player moved the regiment by hand: the stance waits until it arrives
      manualMove(list){for(const id of ids(list)){const a=rec(engine.get(id));a.manual=true;a.lockId=null;a.pursuit=null;a.post=null;a.phase='manual'}},
      setDoctrine(side,d){for(const r of engine.regiments)if(r.side===side){const a=rec(r);a.pinned=false;a.post=null}if(d==='attack'||d==='defend'||d==='commander')doctrine[side]=d;else delete doctrine[side];
        // initial intelligence (the enemy camp): where an attacking army without a general marches
        if(d==='attack'&&!objective[side]){let n=0,x=0,y=0;for(const o of engine.regiments)if(o.side!==side&&usable(o)){x+=cx(o)*o.alive;y+=cy(o)*o.alive;n+=o.alive}if(n)objective[side]={x:x/n,y:y/n}}armyT=time},
      // orders from the army commander: the player's own stance, move or target still wins
      // where the side believes the enemy to be (null clears): target of a blind advance
      setObjective(side,p){if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y))objective[side]={x:p.x,y:p.y};else delete objective[side]},
      sees,
      command(list,o={}){
        let n=0;
        for(const id of ids(list)){
          const r=engine.get(id),a=rec(r);if(a.manual||a.pinned||a.lockId!=null||r.routed)continue;
          if(o.stance&&STANCES.includes(o.stance)&&a.stance!==o.stance){a.stance=o.stance;a.targetId=null;a.nextThink=time}
          if('post' in o){
            const p=o.post;
            if(!p)a.post=null;
            else if(!a.post||Math.hypot(a.post.x-p.x,a.post.y-p.y)>CFG.POST_U||a.post.run!==!!p.run){a.post={x:p.x,y:p.y,h:p.h,run:!!p.run,issued:false};a.nextThink=time}
            else a.post.h=p.h;
          }
          n++;
        }
        return n;
      },
      // the player chose this formation: the AI leaves it alone
      pinForm(list){for(const id of ids(list))rec(engine.get(id)).formPinned=true},
      // regiments outside a commanded army whose formation the AI may choose (DEV scenarios)
      autoForm(list,on=true){for(const id of ids(list))rec(engine.get(id)).autoForm=!!on},
      doctrine:()=>({...doctrine}),
      info(id){
        const r=engine.get(id);if(!r)return null;const a=rec(r);
        return{id,stance:a.stance,fireAtWill:a.fireAtWill,chargeMode:a.chargeOverride,lockId:a.lockId,targetId:a.targetId,
          phase:a.phase,post:a.post?{x:a.post.x,y:a.post.y}:null,moraleState:a.moraleState,morale:effMorale(r),pressure:r.pushBal||0,pursuing:a.pursuit?.id||null,
          unitClass:r.unitClass,side:r.side,alive:r.alive,state:r.state,routed:r.routed};
      }
    };
    return api;
  }

  const ConquerBattleAI={createBattleAI,CFG,STANCES,version:1};
  if(typeof module!=='undefined'&&module.exports)module.exports=ConquerBattleAI;
  if(root){root.ConquerBattleAI=ConquerBattleAI;if(root.window&&root.window!==root)root.window.ConquerBattleAI=ConquerBattleAI}
})(typeof globalThis!=='undefined'?globalThis:this);
