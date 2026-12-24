'use strict';
// CONQUER combat adapter: core dice, melee and ranged rules mirrored from
// COFFEE_BATTLES, with different presentation and single-figure/5-figure scale.
(function(){
  const D12=[1,2,2,3,3,3,4,4,4,5,5,6];
  const MAX_E=150,MAX_B=150;
  // Unit scale of the game (D-060, 05/11/2026): small HP so a duel lasts about half a minute and
  // fire from the walls matters. Dice, combat, armour and frontage are the Coffee Battles ones;
  // dmg is the hp taken by one landed blow (the knight's charge counts double).
  const PROFILES=Object.freeze({
    spearman:Object.freeze({hp:12,combat:2,armor:2,aim:null,front:3,dmg:1}),
    patrol:Object.freeze({hp:10,combat:2,armor:2,aim:null,front:2,dmg:1}),
    // Fauna on the D-060 scale (17/11/2026): a wolf is less than a man (a squad beats a pack of six about half the time,
    // four most times); a bear is the worst beast (a knight kills it, a squad alone seldom, a lone footman never).
    wolf:Object.freeze({hp:5,combat:2,armor:0,aim:null,front:1,dmg:1}),
    bear:Object.freeze({hp:14,combat:2,armor:1,aim:null,front:1,dmg:2}),
    // Outlaws: light, unarmoured men; a lair guard is the best of them (D-060 scale: below the 8 hp man-at-arms).
    outlaw:Object.freeze({hp:6,combat:2,armor:0,aim:null,front:1,dmg:1}),
    outlawGuard:Object.freeze({hp:8,combat:2,armor:1,aim:null,front:1,dmg:1}),
    // Outlaw bowman: shoots like an archer (kind 'archer'), lighter than a realm archer.
    outlawArcher:Object.freeze({hp:5,combat:1,armor:0,aim:2,front:1,range:15,dmg:1}),
    infantry:Object.freeze({hp:8,combat:2,armor:1,aim:null,front:1,dmg:1}),
    knight:Object.freeze({hp:20,combat:3,armor:3,aim:null,front:1,dmg:2}),
    captain:Object.freeze({hp:16,combat:3,armor:3,aim:null,front:1,dmg:1}),
    // A knight pulled from the saddle (decision 22/12/2026) fights on: his hp and armour, a footman's
    // blow (no horse behind it).
    knightFoot:Object.freeze({hp:20,combat:3,armor:3,aim:null,front:1,dmg:1}),
    archer:Object.freeze({hp:6,combat:1,armor:0,aim:2,front:1,range:15,dmg:1}),
    // Crossbowman (Coffee Battles 'crossbow'): kind 'archer' to shoot, profile 'crossbow'. Shorter reach
    // than the bow (13 against 15), surer aim (3), a padded jack (armour 1), a slow reload (7 s against
    // the bow's 3 there: 2 s x 7/3 here) and armorPiercing 1: the bolt counts one point less of the
    // target's armour (never below 0). The bolt flies straight (trajectory 'flat'), the arrow arcs.
    crossbow:Object.freeze({hp:7,combat:1,armor:1,aim:3,front:1,range:10,dmg:1,reload:14/3,armorPiercing:1,trajectory:'flat'}),
    // Light troops (Coffee Battles light_infantry / horse_archer, 23/12/2026; AI enemies only for now).
    // Javelin men: unarmoured skirmishers who also fight hand to hand (combat 2); a javelin flies 5 U,
    // one every 10/3 s (Coffee Battles 5 s against the bow's 3) and takes 2 hp where an arrow takes 1
    // (user, 23/12/2026); thrown: the man's arm hurls it (ConquerCombatAnim.strike). Kind 'archer' to throw.
    javelin:Object.freeze({hp:7,combat:2,armor:0,aim:2,front:1,range:7,dmg:2,reload:10/3,thrown:true}),
    // Horse archers: light riders, no armour, weak in melee; bow at 10 U, one arrow every 7/3 s
    // (Coffee Battles 3.5 s). Kind 'archer' to shoot, movement class 'horseArcher' (cavalry speed).
    horseArcher:Object.freeze({hp:9,combat:1,armor:0,aim:2,front:1,range:10,dmg:1,reload:7/3})
  });
  // Faction IDs are data, not a render-side "enemy = black" conditional.
  // A PVP team can supply its own palette / emblems later.
  const FACTIONS={
    realm:{livery:null},
    // arms: the faction's coat on its regiment standards (heraldry {pattern,c1,c2,symbol,c3,c4},
    // heraldry-shapes.js / heraldry-symbols.js), in its livery colours (standards board, 09/12/2026).
    dev_hostile:{livery:{main:'#171716',alt:'#2f5fb3',mainDark:'#090909',altDark:'#1d3a6e',
      arms:{pattern:'perPale',c1:'#171716',c2:'#2f5fb3',symbol:'raven',c3:'#e8dcc0',c4:'#111111'}}},
    // /assedio: the lord of the besieged castle (its garrison) and the player's own army (realm look).
    enemy_lord:{livery:{main:'#7d1f24',alt:'#d9d4c4',mainDark:'#4a1013',altDark:'#8f8a7c'}},
    player_army:{livery:null},
    // Outlaws wear no colours of a lord: undyed wool and forest green; a bear on their own rag.
    outlaw:{livery:{main:'#4a5233',alt:'#7a6446',mainDark:'#2c3120',altDark:'#4c3e2b',
      arms:{pattern:'chevron',c1:'#7a6446',c2:'#4a5233',symbol:'bear',c3:'#1d1a12',c4:'#d8c9a4'}}}
  };
  const HEX=/^#[0-9a-f]{6}$/i;
  // Optional arms of a configured faction: a partition id, four colours and a charge id (or 'none').
  function validArms(a){
    if(!a||typeof a!=='object'||typeof a.pattern!=='string'||!/^[a-zA-Z0-9]{1,24}$/.test(a.pattern))return null;
    if(!['c1','c2','c3','c4'].every(k=>HEX.test(a[k]))||typeof a.symbol!=='string'||!/^[a-z-]{1,32}$/.test(a.symbol))return null;
    return{pattern:a.pattern,c1:a.c1,c2:a.c2,c3:a.c3,c4:a.c4,symbol:a.symbol};
  }
  const shots=[],meleeFlashes=[],stones=[];
  let elapsed=0;
  let attackTimers=new WeakMap();
  function attackPhase(u,sequence=0){
    let h=2166136261;
    for(const c of String(u.id||profileKind(u))+'|'+sequence){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}
    return (h>>>0)/4294967296;
  }
  // timers: the melee clocks (reset when a man leaves contact) or, for pursuit, pursuitTimers
  const pursuitTimers=new WeakMap();
  function attackReady(u,dt,timers=attackTimers){
    let timer=timers.get(u);
    if(!timer){timer={remaining:.15+.8*attackPhase(u),sequence:0};timers.set(u,timer)}
    timer.remaining-=dt;
    if(timer.remaining>1e-8)return false;
    timer.remaining=.85+.3*attackPhase(u,++timer.sequence);
    return true;
  }
  const roll=()=>D12[Math.floor(Math.random()*D12.length)];
  function configureFactions(data){
    for(const [id,entry] of Object.entries(data||{})){
      if(!/^[a-zA-Z0-9_-]{1,48}$/.test(id)||!entry||typeof entry!=='object')continue;
      const l=entry.livery;
      if(l&&['main','alt'].every(k=>typeof l[k]==='string'&&HEX.test(l[k]))){
        const livery={main:l.main,alt:l.alt,mainDark:l.mainDark||l.main,altDark:l.altDark||l.alt},arms=validArms(l.arms);
        if(arms)livery.arms=arms;
        FACTIONS[id]={livery};
      }
    }
  }
  const liveryOf=id=>FACTIONS[id]?.livery||null;
  // An explicit profile (outlaw bowmen are kind 'archer' to shoot, with their own numbers) wins.
  const profileKind=u=>u.profile&&PROFILES[u.profile]?u.profile:u.kind==='squad'?'spearman':u.kind==='patrol'?'patrol':u.kind==='knight'?'knight':u.kind==='captain'?'captain':u.kind==='archer'?'archer':u.combatKind||'infantry';
  function boundaryPoints(isAllowed,worldSize=200,step=1.25){
    const edge=step*.576,points=[];
    for(let y=step/2;y<worldSize;y+=step)for(let x=step/2;x<worldSize;x+=step){
      const p={x,y};if(!isAllowed(p))continue;
      if([[edge,0],[-edge,0],[0,edge],[0,-edge]].some(([dx,dy])=>!isAllowed({x:x+dx,y:y+dy})))points.push(p);
    }
    return points;
  }
  function nextBoundaryIndex(points,current,previous,direction,center,maxGap=3.05){
    const origin=points[current];if(!origin)return-1;
    const prior=Number.isInteger(previous)?points[previous]:null;
    const baseAngle=Math.atan2(origin.y-center.y,origin.x-center.x);
    let best=-1,bestScore=-Infinity;
    for(let i=0;i<points.length;i++){
      if(i===current||i===previous)continue;
      const candidate=points[i],dx=candidate.x-origin.x,dy=candidate.y-origin.y,d=Math.hypot(dx,dy);
      if(d<=.01||d>maxGap)continue;
      let score=-d*.2;
      if(prior){
        const ax=origin.x-prior.x,ay=origin.y-prior.y;
        score+=(ax*dx+ay*dy)/Math.max(.01,Math.hypot(ax,ay)*d)*4;
      }else{
        let delta=Math.atan2(candidate.y-center.y,candidate.x-center.x)-baseAngle;
        while(delta>Math.PI)delta-=Math.PI*2;while(delta<-Math.PI)delta+=Math.PI*2;
        score+=delta*direction*5;
      }
      if(score>bestScore){bestScore=score;best=i}
    }
    return best;
  }
  function traceBoundaryIndices(points,center,direction=1){
    if(!points.length)return[];
    const trace=[0],visited=new Set(trace);let previous=null,current=0;
    for(let i=1;i<points.length;i++){
      const next=nextBoundaryIndex(points,current,previous,direction,center);
      if(next<0||visited.has(next))break;
      trace.push(next);visited.add(next);previous=current;current=next;
    }
    return trace;
  }
  // Ordered outer perimeter of the *connected* White Zone. The old greedy
  // neighbor trace could terminate on a local branch after just a dozen points,
  // making a patrol ping-pong over that tiny arc instead of circulating.
  // Trace directed cell-boundary edges so that every step follows a real
  // contour; discard hole rings and prefer the ring enclosing the settlement.
  function orderedBoundaryPoints(isAllowed,worldSize=200,step=1.25,focus=null){
    const size=Math.ceil(worldSize/step),filled=new Uint8Array(size*size);
    const inside=(x,y)=>x>=0&&y>=0&&x<size&&y<size&&filled[y*size+x]===1;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      filled[y*size+x]=isAllowed({x:(x+.5)*step,y:(y+.5)*step})?1:0;
    }
    const edges=[],outgoing=new Map();
    function add(x1,y1,x2,y2,cx,cy){
      const index=edges.length;edges.push({x1,y1,x2,y2,cx,cy});
      const key=x1+','+y1,list=outgoing.get(key)||[];list.push(index);outgoing.set(key,list);
    }
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      if(!inside(x,y))continue;
      // Clockwise edges: every edge has a traversable cell on its right.
      if(!inside(x,y-1))add(x,y,x+1,y,x,y);
      if(!inside(x+1,y))add(x+1,y,x+1,y+1,x,y);
      if(!inside(x,y+1))add(x+1,y+1,x,y+1,x,y);
      if(!inside(x-1,y))add(x,y+1,x,y,x,y);
    }
    const direction=e=>e.x2>e.x1?0:e.y2>e.y1?1:e.x2<e.x1?2:3;
    const visited=new Uint8Array(edges.length);
    function containsFocus(vertices){
      if(!focus)return false;
      const fx=focus.x/step,fy=focus.y/step;
      let insideRing=false;
      for(let i=0,j=vertices.length-1;i<vertices.length;j=i++){
        const a=vertices[i],b=vertices[j];
        if((a.y>fy)!==(b.y>fy) &&
          fx<(b.x-a.x)*(fy-a.y)/(b.y-a.y)+a.x)insideRing=!insideRing;
      }
      return insideRing;
    }
    let best=[],bestScore=-Infinity;
    for(let first=0;first<edges.length;first++){
      if(visited[first])continue;
      const start=edges[first],cells=[],vertices=[];
      let current=first,closed=false;
      for(let i=0;i<edges.length;i++){
        if(visited[current])break;
        const e=edges[current];visited[current]=1;
        if(!cells.length||cells.at(-1).x!==e.cx||cells.at(-1).y!==e.cy)
          cells.push({x:e.cx,y:e.cy});
        vertices.push({x:e.x1,y:e.y1});
        if(e.x2===start.x1&&e.y2===start.y1){closed=true;break}
        const candidates=outgoing.get(e.x2+','+e.y2)||[];
        const prior=direction(e);let next=-1,rank=5;
        for(const j of candidates){
          if(visited[j])continue;
          // On diagonal contacts, turn right to stay on the same boundary,
          // rather than switching to an unrelated touching component.
          const turn=(direction(edges[j])-prior+4)%4;
          const priority=turn===1?0:turn===0?1:turn===3?2:3;
          if(priority<rank){rank=priority;next=j}
        }
        if(next<0)break;
        current=next;
      }
      if(!closed||cells.length<4)continue;
      if(cells.at(-1).x===cells[0].x&&cells.at(-1).y===cells[0].y)cells.pop();
      const signedArea=vertices.reduce((area,p,i)=>{
        const q=vertices[(i+1)%vertices.length];
        return area+p.x*q.y-q.x*p.y;
      },0)/2;
      if(signedArea<=0)continue; // Skip counterclockwise internal holes.
      const score=signedArea+(containsFocus(vertices)?size*size:0);
      if(score>bestScore){
        bestScore=score;
        best=cells.map(c=>({x:(c.x+.5)*step,y:(c.y+.5)*step}));
      }
    }
    return best;
  }
  const shouldRebuildBoundary=(painting,hasCache,signatureChanged)=>signatureChanged&&(!painting||!hasCache);
  function ensure(entity,kind){
    // The unit's own profile wins over the kind a caller passes (a shot passes combatKind only).
    const own=profileKind(entity),p=(entity.kind||entity.combatKind)&&PROFILES[own]?PROFILES[own]:PROFILES[kind]||PROFILES.infantry;
    if(!entity.stats){
      entity.stats={hp:p.hp,maxHp:p.hp,energy:MAX_E,brain:MAX_B,combat:p.combat,armor:p.armor,aim:p.aim,shock:0};
    }else if(entity.stats.maxHp!==p.hp&&Number(entity.stats.maxHp)>0){
      // Saved on another scale (the old 30-100 HP): keep the same share of health.
      const s=entity.stats,share=Math.max(0,Math.min(1,(Number(s.hp)||0)/Number(s.maxHp)));
      s.hp=s.hp<=0?0:Math.max(1,Math.round(p.hp*share));s.maxHp=p.hp;
    }
    if(!Number.isFinite(entity.meleeClock))entity.meleeClock=0;
    return entity.stats;
  }
  function living(u){return !!u&&(!u.stats||u.stats.hp>0)}
  // One morale per regiment (decision 16/12/2026): a man in a regiment has no morale of his own;
  // the regiment's (0..1, held by the formation engine) stands for it, and he never routs alone.
  // Units outside regiments (wolves, outlaws, patrols, squads, the captain) keep their brain.
  function regimentMorale(u){const m=window.ConquerFormationGame?.moraleOf?.(u);return Number.isFinite(m)?m:null}
  // Charge impact (Coffee Battles, decision 18/12/2026), held by the formation engine: for one
  // second the regiment hit is suppressed (-1 combat, inflicts no losses) and the charger gets
  // CHARGE_EXTRA x frontage extra contests in which only he can land a blow.
  const CHARGE_EXTRA=2;
  const chargeSuppressed=u=>!!window.ConquerFormationGame?.suppressedOf?.(u);
  // Knocked down by a horse (cavalry breakthrough, decision 21/12/2026): the formation engine sets
  // knockT (seconds left on the ground). Down, a man fights at -1 and lands no blow, as suppressed.
  const downed=u=>u.knockT>0;
  const chargingAgainst=(a,b)=>!!window.ConquerFormationGame?.chargingAgainst?.(a,b);
  // The lance of a cavalry charge (decision 21/12/2026 «un bonus molto alto di penetrazione
  // dell'armatura alla carica di cavalleria»): while his regiment rides into the enemy, and the
  // second after its impact, a knight's blows count CHARGE_PIERCE points less of the foe's armour.
  const CHARGE_PIERCE=3;
  // Entangled (decision 22/12/2026, «rimanere invischiati»; formation-game.js sets u.entangled): a
  // knight standing in a melee among two or more men on foot fights at -1; their blows count
  // ENTANGLED_PIERCE points less of his armour (hooks, daggers in the joints), and each exchange in
  // which they wound him pulls him from the saddle with UNHORSE_P (UNHORSE_P_DEATH if the blow would
  // have killed him: he lands alive with 1 hp). A lance blow that lands unhorses with LANCE_UNHORSE_P
  // (half its damage, never fatal).
  const ENTANGLED_PIERCE=2,UNHORSE_P=.3,UNHORSE_P_DEATH=.5,LANCE_UNHORSE_P=.35;
  const entangled=u=>!!u&&u.entangled===true&&!u.dismounted;
  const onFoot=u=>!!u&&u.kind!=='knight'&&u.combatKind!=='knight'||!!u?.dismounted;
  const unhorse=(u,by,o)=>!!window.ConquerFormationGame?.unhorse?.(u,by,o);
  // The horse killed under its rider (decision 22/12/2026): an arrow that hits a mounted knight of
  // a regiment kills his horse with ARROW_HORSE_P, the pikes that throw a charge back kill the horse
  // of each rider in contact with PIKE_HORSE_P. The rider is thrown ahead and takes HORSE_FALL_DMG
  // (never fatal), then fights on foot.
  const ARROW_HORSE_P=.1,PIKE_HORSE_P=.2,HORSE_FALL_DMG=2;
  const mountedRider=u=>!!u&&u.kind==='knight'&&!u.dismounted&&regimentMorale(u)!=null;
  function horseKilled(rider,by,cause){
    if(!mountedRider(rider)||!living(rider)||!unhorse(rider,by,{killed:true,cause}))return false;
    const v=ensure(rider,profileKind(rider));v.hp=Math.max(1,v.hp-HORSE_FALL_DMG);
    return true;
  }
  const pikeHorse=(rider,pikeman)=>Math.random()<PIKE_HORSE_P&&horseKilled(rider,pikeman,'pike');
  // Horses meeting head on when one cavalry rides the other down (engine event 'collide', decision
  // 22/12/2026): the rider goes down with his horse; COLLIDE_KILL_P of the horses die (the rider
  // thrown ahead), the rest throw him and bolt.
  const COLLIDE_KILL_P=.5;
  function collide(winner,rider){
    if(!mountedRider(rider)||!living(rider))return false;
    if(Math.random()<COLLIDE_KILL_P)return horseKilled(rider,winner,'collision');
    return unhorse(rider,winner);
  }
  // the exchange left x wounded (or dead) while entangled: maybe pulled from the saddle instead
  function maybeUnhorse(x,by,hits){
    if(!hits||!entangled(x))return false;
    const dead=x.defeated||x.stats.hp<=0;
    if(Math.random()>=(dead?UNHORSE_P_DEATH:UNHORSE_P))return false;
    const keep={hp:x.stats.hp,defeated:x.defeated};
    if(dead){x.stats.hp=1;x.defeated=false}
    if(unhorse(x,by))return true;
    x.stats.hp=keep.hp;x.defeated=keep.defeated;return false;
  }
  const lancing=u=>!!window.ConquerFormationGame?.lancingOf?.(u);
  const FATIGUE_SPENT=.25*150;   // ConquerFormation.FATIGUE.SPENT x MAX
  function effectiveCombat(u){
    const v=ensure(u,profileKind(u));
    const rm=regimentMorale(u),morale=rm??v.brain/MAX_B;
    if(morale<=0)return 0;
    // Exhausted (no energy left) fights worse, but still fights: at 0 both
    // sides of a long melee could no longer hit and stood locked forever.
    // Suppressed (the second after his regiment took a charge impact, or down under a horse): -1.
    // A regiment member: his regiment's energy (Coffee Battles fatigue, decision 22/12/2026): at 0 he
    // fights at 0 (the regiment then loses morale until it breaks, so no melee locks forever).
    const re=window.ConquerFormationGame?.energyOf?.(u);
    if(Number.isFinite(re)&&re<=0)return 0;
    // spent (a quarter of the energy or less, FATIGUE.SPENT of 150): -1
    const spent=Number.isFinite(re)&&re<=FATIGUE_SPENT?1:0;
    const base=Math.max(0,v.combat-(morale<=.5?1:0)-(chargeSuppressed(u)||downed(u)||entangled(u)?1:0)-spent);
    if(base===0)return 0;
    return !Number.isFinite(re)&&v.energy<=0?Math.max(1,base-1):base;
  }
  function applyDamage(u,hits,source){
    const s=ensure(u,profileKind(u));
    const before=s.hp;
    s.hp=Math.max(0,s.hp-hits);
    if(s.hp<=0)u.defeated=true;
    // a regiment member's wound drains his regiment's morale in the formation engine (it reads
    // the regiment's health), never a morale of his own
    if(regimentMorale(u)!=null){if(source&&hits>0)source.damageDealt=(source.damageDealt||0)+hits;return}
    s.brain=Math.max(0,s.brain-hits);
    const ratio=before>0?hits/before:0;
    const shock=hits<=0?0:ratio<.02?0:ratio<=.05?1:3;
    s.shock+=shock;
    while(s.shock>=5){s.brain=Math.max(0,s.brain-1);s.shock-=5}
    if(s.brain<=0&&s.hp>0)u.routing=true;
    if(source&&hits>0){source.damageDealt=(source.damageDealt||0)+hits}
  }
  // A man goes down: the fall animation plays, and (GORE-01, optional) his corpse stays.
  function fallen(u,delay,foe){
    const anim=window.ConquerCombatAnim;
    if(anim?.dying?.(u))return;
    anim?.fall(u,delay,foe);
    window.ConquerGore?.died(u,delay,foe,anim?.TIMING);
  }
  // round: the melee round (one per combat second) for the once-a-round energy cost; null = always.
  // o (charge impact, optional): canA / canB false = that side lands no blow (suppressed);
  // extraA / extraB = further contests in which only that side can land one (charging);
  // pierceA / pierceB = armour points that side's blows ignore (the lance of a cavalry charge).
  function meleePair(a,b,count,round=null,o=null){
    ensure(a,profileKind(a));
    ensure(b,profileKind(b));
    let hitA=0,hitB=0;
    const ca=effectiveCombat(a),cb=effectiveCombat(b);
    const canA=o?.canA!==false,canB=o?.canB!==false;
    const contest=(onlyA,onlyB)=>{
      // A natural 6 always lands when its total wins: armour 3 is strong, not immunity.
      const ra=roll(),rb=roll(),sa=ra+ca,sb=rb+cb;
      if(sa>sb&&ca>0&&!onlyB&&(sa-sb>Math.max(0,b.stats.armor-(o?.pierceA||0))||ra===6))hitB++;
      else if(sb>sa&&cb>0&&!onlyA&&(sb-sa>Math.max(0,a.stats.armor-(o?.pierceB||0))||rb===6))hitA++;
    };
    for(let i=0;i<count;i++)contest(!canB,!canA);
    for(let i=0;i<(o?.extraA||0);i++)contest(true,false);
    for(let i=0;i<(o?.extraB||0);i++)contest(false,true);
    const dmgOf=u=>PROFILES[profileKind(u)]?.dmg||1;
    applyDamage(a,hitA*dmgOf(b),b);applyDamage(b,hitB*dmgOf(a),a);
    // Fighting tires once per melee round, however many foes press in: a man
    // surrounded by five wolves must not tire five times as fast.
    for(const u of [a,b]){
      if(round!==null&&u.tiredRound===round)continue;
      u.tiredRound=round;
      u.stats.energy=Math.max(0,u.stats.energy-count);
    }
    return {hitA,hitB};
  }
  // The ranged profile a shooter looses with: his own when it shoots (archer, outlaw bowman,
  // crossbowman), else his owner's (a man at a tower post), else the realm archer's.
  function rangedProfile(shooter){
    for(const u of [shooter,shooter?.owner]){const p=u&&PROFILES[profileKind(u)];if(p&&p.range)return p}
    return PROFILES.archer;
  }
  // Armour a missile meets: armorPiercing takes points off, never below 0.
  const armorAgainst=(armor,profile)=>Math.max(0,(armor||0)-(profile?.armorPiercing||0));
  function shotHit(shooter,target){
    // Same profile rule as melee (an outlaw bowman shot first must not get the realm archer's 100 hp).
    const v=ensure(target,profileKind(target)),p=rangedProfile(shooter);
    const die=roll(),aim=p.aim??PROFILES.archer.aim,armor=armorAgainst(v.armor,p);
    return die===6||(die!==1&&die+aim+weatherAim()>=6+armor);
  }
  // Weather on the bow (settlement-weather.js): range units and aim on the die.
  const weatherAim=()=>typeof weatherCombat==='function'?weatherCombat().aim:0;
  const weatherRange=()=>typeof weatherCombat==='function'?weatherCombat().range:0;
  function arrow(shooter,target,damage,flat=false){
    if(shots.length>150)shots.splice(0,shots.length-150);
    const shot={
      from:{x:shooter.x,y:shooter.y,z:shooter.visualZ},
      to:{x:target.x,y:target.y,z:target.visualZ??0},
      start:elapsed,duration:.35+.018*Math.hypot(shooter.x-target.x,shooter.y-target.y),
      hit:damage,flat
    };
    shots.push(shot);
    return shot;
  }
  // Stones dropped from hoardings/machicolations on men at the wall foot: heavy, short,
  // almost sure to land (armour still counts); each hit takes 3 hp.
  const STONE_DAMAGE=3;
  function dropStone(source,target,from,count=1){
    const v=ensure(target,profileKind(target));let hits=0;
    for(let i=0;i<count;i++){const die=roll();if(die===6||die>v.armor)hits++}
    const fall=.45;
    if(stones.length>80)stones.splice(0,stones.length-80);
    stones.push({from:{...from},to:{x:target.x,y:target.y,z:target.visualZ??((target.h??0)+.5)},start:elapsed,duration:fall,hit:hits>0});
    if(hits){
      applyDamage(target,hits*STONE_DAMAGE,source);
      window.ConquerCombatAnim?.hurt(target,fall);
      window.ConquerGore?.hit(target,'stone',source,fall);
      if(target.defeated)fallen(target,fall,source);
    }
    return hits;
  }
  const SLIT_COVER=.9,MERLON_COVER=.7,ROOF_COVER=.9;
  // A man behind a mantlet (target.shield: the way it faces, set by settlement-combat.js) is covered
  // from the shots that come from its front, 60 degrees either side.
  const MANTLET_COVER=.8;
  const behindShield=(t,s)=>{const dx=s.x-t.x,dy=s.y-t.y;return dx*t.shield.x+dy*t.shield.y>=.5*Math.hypot(dx,dy)};
  // A tower archer is an unarmoured archer (armour 0) before the slit's cover.
  const postHit=()=>{const die=roll();return die===6||(die!==1&&die+PROFILES.archer.aim+weatherAim()>=6)};
  function shooterRange(shooter,target){
    const targetH=Number.isFinite(target.h)?target.h:target.height??0;
    // +1/-1 range for every relative altitude level. Positive downhill,
    // negative uphill, exactly symmetrical when shooter and target swap.
    return Math.max(1,rangedProfile(shooter).range+weatherRange()+shooter.h-targetH);
  }
  // Benchmark switches (qa/perf/troop-ab.cjs): false runs the code as it was before MAIN-THREAD-LOAD.
  const perf={shootGrid:true};
  const GRID_MIN=24;let shootGrid=null;   // under GRID_MIN targets the plain scan is as quick
  const RELOAD_MEAN=2,RELOAD_SPREAD=.7;
  const reloadTime=(mean=RELOAD_MEAN)=>mean*(1-RELOAD_SPREAD/2+RELOAD_SPREAD*Math.random());
  function shoot(dt,shooters,targets,visibleFn){
    // The valid targets and their ground heights are the same for every shooter of this call: found
    // once, not per shooter-target pair (140 archers x 245 foes in the Campal battle, where the
    // per-pair object copy and terrain sample were ~13% of the frame). Same rule as shooterRange.
    const valid=[];
    for(const e of targets){
      if(!e.post)if(!living(e)||e.routing||e.neutral)continue;   // tower posts are always valid targets
      valid.push(e);
    }
    const heightsBy=new Map();
    const heightOf=(shooter,e)=>{
      if(e.h!=null)return e.h;
      let heights=heightsBy.get(shooter.terrainAt);
      if(!heights){heights=new Map();heightsBy.set(shooter.terrainAt,heights)}
      let h=heights.get(e);if(h===undefined){h=shooter.terrainAt(e);heights.set(e,h)}
      return h;
    };
    // perf.shootGrid (MAIN-THREAD-LOAD): the targets in a grid, each archer tries them nearest first
    // and takes the first one alive, in range and in sight: the same target as the scan of every
    // target (the nearest valid one, ties to the first in the list), with a line of sight for a
    // handful of them instead of every nearer-so-far one. Only when every target carries its height
    // (e.h, set by the combat tick): then the farthest reach of any archer is known up front.
    let grid=null,lowH=Infinity;
    if(perf.shootGrid&&valid.length>=GRID_MIN&&shooters.length&&window.ConquerSpatialGrid){
      for(const e of valid){const h=e.h;if(h==null||!Number.isFinite(h)){lowH=NaN;break}if(h<lowH)lowH=h}
      if(lowH===lowH)grid=(shootGrid||(shootGrid=window.ConquerSpatialGrid.create(4))).build(valid);
    }
    for(const shooter of shooters){
      const owner=shooter.owner;
      if(owner&&(!living(owner)||owner.defeated||owner.routing||owner.engaged||owner.climbing))continue;
      let target=null,best=Infinity;
      const profile=rangedProfile(shooter),base=profile.range+weatherRange();
      if(grid&&Number.isFinite(shooter.h)){
        target=grid.nearest(shooter.x,shooter.y,Math.max(1,base+shooter.h-lowH),(e,d2)=>{
          if(!e.post&&!living(e))return false;   // killed by an earlier shooter of this call
          const range=Math.max(1,base+shooter.h-e.h);
          return d2<=range*range&&!!visibleFn(e,shooter);
        });
      }else for(const e of valid){
        const dx=shooter.x-e.x,dy=shooter.y-e.y,d2=dx*dx+dy*dy;
        if(d2>=best)continue;
        if(!e.post&&!living(e))continue;   // killed by an earlier shooter of this call
        let targetH=heightOf(shooter,e);if(!Number.isFinite(targetH))targetH=e.height??0;
        const range=Math.max(1,base+shooter.h-targetH);
        if(d2>range*range)continue;
        if(!visibleFn(e,shooter))continue;
        target=e;best=d2;
      }
      if(!shooter.clock)shooter.clock=0;
      // idle: seconds without a target (the garrison moves archers with nothing to shoot at).
      if(!target){shooter.clock=0;shooter.idle=(shooter.idle||0)+dt;continue}
      shooter.idle=0;
      // Each archer draws, aims and nocks at his own pace: the reload is rolled per shot in
      // [1.3, 2.7] s (mean 2 s, the profile's rate), so archers who find the target together
      // drift apart instead of loosing in synchronous volleys.
      if(!Number.isFinite(shooter.reload))shooter.reload=reloadTime(profile.reload);
      shooter.clock+=dt;
      if(shooter.clock<shooter.reload)continue;
      shooter.clock=Math.min(shooter.clock-shooter.reload,1);
      shooter.reload=reloadTime(profile.reload);
      // Cover against arrows: a slit stops 90% of the hits, merlons on a wall walk 70%.
      // A covered ram's shed covers its crew at their posts (90%).
      const cover=target.post?target.post.cover??SLIT_COVER:target.underRoof?ROOF_COVER:target.wall?MERLON_COVER:target.shield&&behindShield(target,shooter)?MANTLET_COVER:0;
      const hit=(target.post?postHit():shotHit(shooter,target))&&!(cover&&Math.random()<cover),shot=arrow(shooter,target,hit,profile.trajectory==='flat');shot.kind=profile.thrown?'javelin':profile.trajectory==='flat'?'bolt':'arrow';
      shooter.onLoose?.(target,hit);
      if(profile.thrown&&owner)window.ConquerCombatAnim?.strike(owner,target);   // the arm hurls the javelin
      if(hit&&target.post){target.post.hit?.();continue}
      if(hit&&mountedRider(target)&&Math.random()<ARROW_HORSE_P&&horseKilled(target,owner||shooter,'arrow'))continue;
      if(hit){
        applyDamage(target,profile.dmg||1,owner||shooter);   // a javelin takes 2, an arrow or bolt 1
        window.ConquerCombatAnim?.hurt(target,shot.duration);
        window.ConquerGore?.hit(target,'arrow',owner||shooter,shot.duration);
        if(target.defeated)fallen(target,shot.duration,owner||shooter);
      }else window.ConquerGore?.miss(shot,target);   // the arrow stays stuck in the ground
    }
  }
  // Pursuit (Coffee Battles tryPursuitStrikeOnContact): a man who is fleeing (routing in the rules,
  // or his regiment routed: `fleeing`, set by formation-game.js) does not defend or strike back.
  // A pursuer within PURSUIT_REACH lands a blow on roll+combat >= 4+armour (a natural 6 always)
  // and each blow takes double damage.
  const PURSUIT_REACH=1.2,PURSUIT_DMG=2;
  const isFleeing=u=>!!u&&(u.routing||u.fleeing);
  function pursuitStrike(a,b){
    ensure(a,profileKind(a));ensure(b,profileKind(b));
    const ca=effectiveCombat(a);if(ca<=0)return 0;
    let hits=0;const n=Math.max(1,PROFILES[profileKind(a)].front);
    for(let i=0;i<n;i++){const r=roll();if(r===6||r+ca>=4+b.stats.armor)hits++}
    if(hits)applyDamage(b,hits*(PROFILES[profileKind(a)]?.dmg||1)*PURSUIT_DMG,a);
    const anim=window.ConquerCombatAnim,delay=anim?.18*attackPhase(a):0,impact=anim?anim.TIMING.IMPACT:0;
    anim?.strike(a,b,delay);
    if(hits){anim?.hurt(b,impact+delay);window.ConquerGore?.hit(b,'melee',a,impact+delay)}
    if(b.defeated)fallen(b,impact+delay,a);
    return hits;
  }
  function pursue(dt,hunters,prey,canContact){
    const grid=new Map();
    for(const u of prey){
      if(!living(u)||!isFleeing(u)||u.neutral||!Number.isFinite(u.x)||!Number.isFinite(u.y))continue;
      const k=Math.floor(u.x)*CELL_ROW+Math.floor(u.y);let cell=grid.get(k);if(!cell){cell=[];grid.set(k,cell)}cell.push(u);
    }
    if(!grid.size)return;
    for(const a of hunters){
      if(!living(a)||isFleeing(a)||a.engaged||a.neutral)continue;
      let best=null,gap=PURSUIT_REACH;
      for(const b of nearby(grid,a)){if(!living(b))continue;const d=Math.hypot(a.x-b.x,a.y-b.y);if(d<gap&&canContact(a,b)){best=b;gap=d}}
      if(!best){pursuitTimers.delete(a);continue}
      if(attackReady(a,dt,pursuitTimers))pursuitStrike(a,best);
    }
  }
  // Trampled (cavalry breakthrough, decision 21/12/2026 «si anche calpestamento»): a man a horse
  // knocks down, or rides over while he is down (event 'knock' / 'trample' of the formation engine,
  // handed over by formation-game.js). One die: it lands on die + the rider's combat >= 5 + the man's
  // armour (a natural 6 always) and takes TRAMPLE_DMG hp, twice that on a natural 6.
  const TRAMPLE_DMG=4;
  function trample(rider,victim){
    if(!rider||!living(victim)||victim.defeated)return 0;
    const v=ensure(victim,profileKind(victim)),die=roll(),c=Math.max(1,effectiveCombat(rider));
    if(!(die===6||die+c>=5+(v.armor||0)))return 0;
    const dmg=TRAMPLE_DMG*(die===6?2:1);
    applyDamage(victim,dmg,rider);
    window.ConquerCombatAnim?.hurt(victim,0);
    window.ConquerGore?.hit(victim,'melee',rider,0);
    if(victim.defeated)fallen(victim,0,rider);
    return dmg;
  }
  // A lance blow as two cavalry regiments ride through each other (event 'lance' of the formation
  // engine, decision 21/12/2026): one contest, the rider's roll + combat against the foe's; it lands
  // on a win by more than the foe's armour less CHARGE_PIERCE (a natural 6 always) and takes LANCE_DMG.
  const LANCE_DMG=8;
  function lance(rider,victim){
    if(!rider||!living(rider)||!living(victim)||victim.defeated)return 0;
    const v=ensure(victim,profileKind(victim)),ca=effectiveCombat(rider),cb=effectiveCombat(victim),ra=roll(),rb=roll();
    if(!(ca>0&&ra+ca>rb+cb&&(ra+ca-rb-cb>Math.max(0,(v.armor||0)-CHARGE_PIERCE)||ra===6)))return 0;
    if(!victim.dismounted&&Math.random()<LANCE_UNHORSE_P&&unhorse(victim,rider)){
      // thrown from the saddle: half the blow, never fatal
      v.hp=Math.max(1,v.hp-LANCE_DMG/2);
      window.ConquerCombatAnim?.strike(rider,victim,0);window.ConquerGore?.hit(victim,'melee',rider,0);
      return LANCE_DMG/2;
    }
    applyDamage(victim,LANCE_DMG,rider);
    const anim=window.ConquerCombatAnim;anim?.strike(rider,victim,0);anim?.hurt(victim,anim.TIMING?.IMPACT||0);
    window.ConquerGore?.hit(victim,'melee',rider,0);
    if(victim.defeated)fallen(victim,0,rider);
    return LANCE_DMG;
  }
  // ---------- field artillery (22/12/2026) ----------
  // «sarebbe figo se la caduta dei massi spiaccicasse la gente o facesse una sorta di piccola
  // esplosione che butta a terra» / «che le baliste trafiggano e buttino a terra». The engines are
  // settlement-field-artillery.js; these are their blows, on whoever stands there when they land.
  // A man knocked down: the formation engine holds a regiment man down (knockDown); any other man
  // (an engine's crew, a man outside regiments) is counted down here, in update().
  const looseDown=new Set();
  function knockOver(u,from,c){
    if(!living(u)||u.defeated||u.knockT>0||mountedRider(u)||u.wall||u.climbing)return false;
    const down=c.down[0]+Math.random()*(c.down[1]-c.down[0]),FG=window.ConquerFormationGame;
    let ok=false;
    if(u.regimentId!=null&&FG?.knockDown)ok=FG.knockDown(u,{down,disorder:c.disorder||0});
    else if(u.regimentId==null){u.knockT=u.knockDur=down;looseDown.add(u);ok=true}
    if(ok)window.ConquerCombatAnim?.knock(u,from);
    return ok;
  }
  // A stone landing at `at` among `units`. Within c.crush of the point a man is crushed (dead, his
  // corpse crushed: gore 'boulder'). Within c.knock: one die each, it wounds on die + c.force (+1 in
  // the inner half) >= 5 + armour, a natural 6 always, for c.wound hp (twice on a 6); a mounted
  // knight's horse is killed under him with c.horse (he is thrown); the men left alive are knocked
  // down, and c.throwU of the way away from the point is theirs to be thrown (out.thrown, the
  // caller slides them). Every regiment with a man in the blast loses c.morale. Provisional figures.
  const BLAST=Object.freeze({crush:.35,knock:.85,wound:3,force:2,horse:.35,down:Object.freeze([1.8,3.2]),morale:.03,throwU:.45,disorder:2});
  function blast(source,at,units,o={}){
    const c={...BLAST,...o},out={crushed:0,wounded:0,killed:0,down:0,horses:0,thrown:[],regiments:new Set()};
    const A=window.ConquerCombatAnim,G=window.ConquerGore,from={x:at.x,y:at.y,kind:'artillery'};
    for(const u of units){
      if(!living(u)||u.defeated||u.neutral||u.wall||u.climbing)continue;
      const dx=u.x-at.x,dy=u.y-at.y,d=Math.hypot(dx,dy);if(d>c.knock)continue;
      const v=ensure(u,profileKind(u));
      if(u.regimentId!=null)out.regiments.add(u.regimentId);
      if(d<=c.crush){
        G?.hit(u,'boulder',source,0);applyDamage(u,v.hp,source);fallen(u,0,from);out.crushed++;out.killed++;continue;
      }
      if(mountedRider(u)){if(Math.random()<c.horse&&horseKilled(u,source,'stone'))out.horses++;continue}
      const die=roll();
      if(die===6||die+c.force+(d<c.knock/2?1:0)>=5+(v.armor||0)){
        applyDamage(u,c.wound*(die===6?2:1),source);A?.hurt(u,0);G?.hit(u,'stone',from,0);out.wounded++;
        if(u.defeated){fallen(u,0,from);out.killed++;continue}
      }
      if(knockOver(u,from,c)){
        out.down++;
        const k=c.throwU*(1-d/c.knock*.6),n=d>.01?1/d:0,a=Math.random()*Math.PI*2;
        out.thrown.push({u,dx:(n?dx*n:Math.cos(a))*k,dy:(n?dy*n:Math.sin(a))*k});
      }
    }
    const FG=window.ConquerFormationGame;
    if(c.morale>0&&FG?.shakeMorale)for(const id of out.regiments)FG.shakeMorale(id,c.morale);
    return out;
  }
  // A ballista bolt flying flat from `from` along (ux,uy) for c.len U, through the men in its lane
  // (c.width either side of the line, plus the man's own girth), nearest first. Each man: one die, it
  // lands on die + c.aim >= 6 + armour - c.pierce (a natural 6 always) for c.dmg hp, x c.falloff for
  // every man it has already run through. A man it kills it runs through and flies on; a man it only
  // wounds stops it and is knocked down, thrown along its
  // flight; a mounted knight's horse takes it with c.horse; a miss glances off and it flies on. At
  // most c.max men. out.stop: where the bolt ends (in the man who stopped it, or in the ground).
  // For a bolt stepped through its flight: c.skip (U before the first man counts, .25 off the
  // muzzle), c.exclude (a Set: the men it already met, added to as it meets more) and c.state (an
  // object kept across the steps: state.through, the men it has run through).
  const BOLT=Object.freeze({len:22,width:.2,aim:3,pierce:3,dmg:12,falloff:.6,max:3,horse:.5,down:Object.freeze([1.6,2.8]),throwU:.5,morale:.04,disorder:1.5});
  function pierce(source,from,ux,uy,units,o={}){
    const c={...BOLT,...o,through:o.state?.through||0},lane=[],out={hit:[],killed:0,down:0,horses:0,thrown:[],stop:null,regiments:new Set()};
    for(const u of units){
      if(!living(u)||u.defeated||u.neutral||u.wall||u.climbing)continue;
      if(c.exclude?.has(u))continue;
      const dx=u.x-from.x,dy=u.y-from.y,along=dx*ux+dy*uy;if(along<(c.skip??.25)||along>c.len)continue;
      const girth=u.kind==='knight'&&!u.dismounted?.45:.16;
      if(Math.abs(dy*ux-dx*uy)<=c.width+girth)lane.push({along,u});
    }
    lane.sort((a,b)=>a.along-b.along);
    const A=window.ConquerCombatAnim,G=window.ConquerGore,from0={x:from.x,y:from.y,kind:'artillery'};
    let n=0;
    for(const {along,u} of lane){
      if(n>=c.max)break;
      const v=ensure(u,profileKind(u)),die=roll();n++;c.exclude?.add(u);
      if(u.regimentId!=null)out.regiments.add(u.regimentId);
      if(!(die===6||die!==1&&die+c.aim>=6+Math.max(0,(v.armor||0)-c.pierce)))continue;   // glances off
      out.hit.push(u);
      if(mountedRider(u)&&Math.random()<c.horse&&horseKilled(u,source,'bolt')){out.horses++;out.stop={x:u.x,y:u.y,along};break}
      G?.hit(u,'bolt',from0,0);applyDamage(u,c.dmg*Math.pow(c.falloff,c.through||0)*(die===6?1.5:1),source);A?.hurt(u,0);
      if(u.defeated){fallen(u,0,from0);out.killed++;c.through=(c.through||0)+1;if(o.state)o.state.through=c.through;continue}
      out.stop={x:u.x,y:u.y,along};
      if(knockOver(u,from0,c)){out.down++;out.thrown.push({u,dx:ux*c.throwU,dy:uy*c.throwU})}
      break;
    }
    out.tried=n;
    if(!out.stop)out.stop={x:from.x+ux*c.len,y:from.y+uy*c.len,along:c.len,ground:true};
    const FG=window.ConquerFormationGame;
    if(c.morale>0&&FG?.shakeMorale)for(const id of out.regiments)FG.shakeMorale(id,c.morale);
    return out;
  }
  // Fire on the ground (an incendiary shot): dmg hp to a man standing in it, no blood (gore 'fire').
  function burn(source,u,dmg){
    if(!living(u)||u.defeated||!(dmg>0))return 0;
    applyDamage(u,dmg,source);window.ConquerCombatAnim?.hurt(u,0);window.ConquerGore?.hit(u,'fire',source,0);
    if(u.defeated)fallen(u,0,source);
    return dmg;
  }
  // One melee exchange between a defender a and an enemy b (dice, damage, animation).
  function exchange(a,b){
    const frontage=Math.max(1,Math.min(PROFILES[profileKind(a)].front,PROFILES[profileKind(b)].front));
    // the second after a charge impact (Coffee Battles): the suppressed side lands nothing, the
    // charger gets CHARGE_EXTRA x frontage further contests of his own
    const sa=chargeSuppressed(a)||downed(a),sb=chargeSuppressed(b)||downed(b);
    const la=lancing(a),lb=lancing(b),ea=entangled(a)&&onFoot(b),eb=entangled(b)&&onFoot(a);
    const o=sa||sb||la||lb||ea||eb||chargingAgainst(a,b)||chargingAgainst(b,a)?{canA:!sa,canB:!sb,
      extraA:chargingAgainst(a,b)?CHARGE_EXTRA*frontage:0,extraB:chargingAgainst(b,a)?CHARGE_EXTRA*frontage:0,
      pierceA:(la?CHARGE_PIERCE:0)+(eb?ENTANGLED_PIERCE:0),pierceB:(lb?CHARGE_PIERCE:0)+(ea?ENTANGLED_PIERCE:0)}:null;
    const {hitA,hitB}=meleePair(a,b,frontage,Math.floor(elapsed),o);
    // a knight entangled among men on foot may be pulled from the saddle by their blows
    if(ea)maybeUnhorse(a,b,hitA);if(eb)maybeUnhorse(b,a,hitB);
    const anim=window.ConquerCombatAnim,gore=window.ConquerGore;
    // Both sides retain the opposed-dice exchange. Each figure starts its
    // swing with a personal offset and shows the hit at the opposing thrust.
    const impact=anim?anim.TIMING.IMPACT:0;
    const delayA=anim ? .18*attackPhase(a) : 0,delayB=anim ? .18*attackPhase(b) : 0;
    if(anim){
      anim.strike(a,b,delayA);anim.strike(b,a,delayB);
      if(hitA)anim.hurt(a,impact+delayB);
      if(hitB)anim.hurt(b,impact+delayA);
    }
    if(hitA)gore?.hit(a,'melee',b,impact+delayB);
    if(hitB)gore?.hit(b,'melee',a,impact+delayA);
    if(a.defeated)fallen(a,impact+delayB,b);
    if(b.defeated)fallen(b,impact+delayA,a);
    if(meleeFlashes.length>50)meleeFlashes.shift();
    meleeFlashes.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,at:elapsed});
  }
  // 1 U buckets of the men who can be in contact (alive, not routing, keep): see update().
  const CELL_ROW=1<<16;
  function contactGrid(list,keep){
    const grid=new Map();
    for(const u of list){
      if(!living(u)||isFleeing(u)||!keep(u)||!Number.isFinite(u.x)||!Number.isFinite(u.y))continue;
      const k=Math.floor(u.x)*CELL_ROW+Math.floor(u.y);let cell=grid.get(k);
      if(!cell){cell=[];grid.set(k,cell)}cell.push(u);
    }
    return grid;
  }
  const NEAR=[];
  function nearby(grid,u){
    NEAR.length=0;
    if(!Number.isFinite(u.x)||!Number.isFinite(u.y))return NEAR;
    const cx=Math.floor(u.x),cy=Math.floor(u.y);
    for(let ox=-1;ox<=1;ox++)for(let oy=-1;oy<=1;oy++){const cell=grid.get((cx+ox)*CELL_ROW+cy+oy);if(cell)for(const v of cell)NEAR.push(v)}
    return NEAR;
  }
  function update(dt,friendly,enemy,shooters,visibleFn,canContact=()=>true,enemyShooters=[],enemyVisibleFn=visibleFn){
    if(!Number.isFinite(dt)||dt<=0)return;
    dt=Math.min(dt,.25);elapsed+=dt;
    // men knocked down outside the regiments (field artillery blasts) get up when their time is over
    for(const u of looseDown){if(!living(u)||u.defeated||!(u.knockT>0)){looseDown.delete(u);if(u.knockT<=0)u.knockDur=0;continue}u.knockT=Math.max(0,u.knockT-dt);if(!(u.knockT>0)){u.knockDur=0;looseDown.delete(u)}}
    for(const u of friendly.concat(enemy)){
      if(!living(u))continue;
      if(!u.engaged) {
        const s=ensure(u,profileKind(u));
        s.energy=Math.min(MAX_E,s.energy+dt*10);
        if(!u.routing&&regimentMorale(u)==null)s.brain=Math.min(MAX_B,s.brain+dt);
      }
      u.engaged=false;
      if(u.routing||u.neutral)attackTimers.delete(u);
    }
    // Contact is under 1 U: each side is bucketed in a 1 U grid and a man looks only at the 3x3
    // cells around him (before: every pair, ~120k distances per update with 245 a side). Life,
    // rout and canContact are still read at the time of the check, as the pair loop did.
    const enemyGrid=contactGrid(enemy,b=>!b.neutral),friendlyGrid=contactGrid(friendly,()=>true);
    for(const a of friendly){
      if(!living(a)||isFleeing(a))continue;
      let nearest=null,gap=1;
      for(const b of nearby(enemyGrid,a)){
        if(!living(b)||isFleeing(b)||b.neutral)continue;
        const distance=Math.hypot(a.x-b.x,a.y-b.y);
        if(distance<gap&&canContact(a,b)){nearest=b;gap=distance}
      }
      if(!nearest){attackTimers.delete(a);continue}
      a.engaged=nearest.engaged=true;
      // An autonomous footman may finish closing the gap while already
      // exchanging spear blows. Ground collision still prevents overlap.
      if(!a.autoFoe||!['infantry','archer','captain'].includes(a.kind))a.target=null;
      if(attackReady(a,dt))exchange(a,nearest);
    }
    // Unselected enemies also keep their own exchange clock, so a group
    // surrounding one fighter continues to participate.
    for(const b of enemy){
      if(!living(b)||isFleeing(b)||b.neutral||b.engaged)continue;
      let nearest=null,gap=1;
      for(const a of nearby(friendlyGrid,b)){
        if(!living(a)||isFleeing(a))continue;
        const distance=Math.hypot(a.x-b.x,a.y-b.y);
        if(distance<gap&&canContact(a,b)){nearest=a;gap=distance}
      }
      if(!nearest){attackTimers.delete(b);continue}
      nearest.engaged=b.engaged=true;
      if(attackReady(b,dt))exchange(nearest,b);
    }
    // the men not in melee strike fleeing enemies within reach, both ways
    pursue(dt,friendly,enemy,canContact);pursue(dt,enemy,friendly,(a,b)=>canContact(b,a));
    shoot(dt,shooters,enemy,visibleFn);
    // Staffed tower posts are targets too: the hostiles shoot at the archers behind the slits.
    shoot(dt,enemyShooters,friendly.concat(shooters.filter(s=>s.post)),enemyVisibleFn);
    for(let i=shots.length-1;i>=0;i--)if(elapsed>shots[i].start+shots[i].duration)shots.splice(i,1);
    for(let i=meleeFlashes.length-1;i>=0;i--)if(elapsed>meleeFlashes[i].at+.65)meleeFlashes.splice(i,1);
    for(let i=stones.length-1;i>=0;i--)if(elapsed>stones[i].start+stones[i].duration+.25)stones.splice(i,1);
  }
  window.ConquerCombatRules={perf,_shootForTest:shoot,rangedProfile,armorAgainst,PROFILES,MAX_E,MAX_B,FACTIONS,configureFactions,liveryOf,boundaryPoints,nextBoundaryIndex,traceBoundaryIndices,orderedBoundaryPoints,shouldRebuildBoundary,ensure,living,meleePair,shooterRange,update,dropStone,STONE_DAMAGE,pursuitStrike,PURSUIT_REACH,PURSUIT_DMG,trample,TRAMPLE_DMG,CHARGE_PIERCE,lance,LANCE_DMG,horseKilled,pikeHorse,ARROW_HORSE_P,PIKE_HORSE_P,collide,COLLIDE_KILL_P,ENTANGLED_PIERCE,UNHORSE_P,LANCE_UNHORSE_P,blast,pierce,burn,BLAST,BOLT,
    // Borrowed read-only effect state; presentation never advances these queues.
    visualEffects:()=>({shots,stones,meleeFlashes,elapsed}),
    get time(){return elapsed},reset(){shots.length=0;meleeFlashes.length=0;stones.length=0;elapsed=0;looseDown.clear();attackTimers=new WeakMap();window.ConquerCombatAnim?.reset()}};
})();
