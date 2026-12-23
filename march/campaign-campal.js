'use strict';
// CONQUER campaign: CAMPAL battle adapter (P2-e, issue #338, PRD #333). The second implementation of the battle interface
// resolveBattle(input) -> outcome of march/campaign-engine.js: armies -> scene, a real regiment battle (Formation Engine,
// Battle AI, combat rules), final state -> outcome. Contract and limits: docs/campaign.md, «Battaglia CAMPAL».
//   buildScene(input)          armies -> scene (data only); null = declined, the automatic resolver decides
//   startBattle(scene, host)   regiments, morale and orders on a host; battle.step(dt) after every combat tick of the host
//   battle.outcome()           final state -> the 4-key outcome
//   resolver(createKit)        the three together without a page: a hooks.resolveBattle for ConquerCampaign.advance
// The same scene, battle and outcome run on the settlement session (#339): only the host changes. Loads after
// campaign-engine.js. No DOM, clock or Math.random here; the input is never mutated.
(function(root){
  const C=typeof module!=='undefined'&&module.exports?require('./campaign-engine.js'):root.ConquerCampaign;
  const SIDES=['attacker','defender'],OTHER={attacker:'defender',defender:'attacker'};
  function deepFreeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const k of Object.keys(o))deepFreeze(o[k]);}return o;}
  // PROPOSTA TECNICA #338 da confermare: every number of the adapter (never a rule of combat).
  const TUNING=deepFreeze({
    dt:.1,             // seconds per tick of the headless battle: the 10 Hz of the combat rules
    checkS:1,          // the referee looks at the field and the armies get their orders this often
    breakPct:50,       // an army is beaten with this share of its men or less in the ranks, and a lower share than the enemy
    pursuitS:10,       // then the winner's horses ride down the fugitives this long
    timeLimitS:300,    // nobody beaten by then: nightfall, a draw
    maxFigures:1000,   // above (both sides together) one figure stands for several men, the same number on both sides
    maxRegiments:160,  // above (both sides together) declined
    // The men of a role fight in near-equal blocks of this many at most: the regiments of the campaign (20, 15, 10 when raised)
    // stay whole, and a few men more do not make a block more.
    blockMen:24,blockKnights:12,
    remnantMen:8,      // a role with fewer men joins another of the same kind (foot, archers) and has no block of its own
    gapU:16,           // between the two front lines (a bowshot is 15)
    lineU:30,          // widest row of blocks; the others stand behind
    fileU:1.5,rowU:1.2,// between two blocks of a row (closer, the engine's traffic rule makes neighbours wait), between rows
    wingU:2,wingFiles:4,wingRowU:6.5, // cavalry: beyond the end of the line, blocks abreast on each wing, between its rows
    // Troop quality inside the one infantry and the one archer profile of the rules: starting armour (infantry 1) or life
    // (archer 6) of the figure. {} = plain profiles. hp stays below the maxHp of the profile, or the rules rescale it.
    roleStats:{levySpear:{armor:0},levyArcher:{hp:4},manAtArms:{armor:2}},
    // Geometry of a block, that of the DEV scenario (src/dev-campal-battle.js).
    block:{foot:{files:5,x:.38,y:.4,radius:.15,reach:.32},knight:{files:5,x:.9,y:1.3,radius:.42,reach:.6}}
  });
  const CX=100,CY=100;   // centre of the 200 x 200 field
  const ROLES=Object.keys(C.CONFIG.roles);
  const byKey=k=>(a,b)=>a[k]<b[k]?-1:a[k]>b[k]?1:0;   // code units, never the locale
  const living=u=>!u.defeated&&!(u.stats&&u.stats.hp<=0);

  // ------------------------------------------------------------------ armies -> scene
  // The men of a side pooled by role, whatever regiment or army they are filed under; a remnant joins the role next to it. In the
  // regiment battle shock, morale and rout belong to the block, however small: with a block for each campaign regiment 60 men
  // in 20 worn regiments beat 120 in 6. A regiment is the men [from, from+men) of its pool.
  // figures = the side's men x share, divided among its pools by largest remainder, at least one each.
  function poolsOf(armies,share,remnant){
    const pools=[],last={};let men=0;
    for(const role of ROLES){
      const kind=C.CONFIG.roles[role].combatKind,list=[];let n=0;
      for(const f of armies)for(const g of f.regiments)if(g.role===role){list.push({id:g.id,role,morale:f.morale,from:n,men:g.men});n+=g.men;}
      if(!n)continue;
      const p=last[kind];men+=n;
      if(p&&Math.min(p.men,n)*share<remnant){for(const g of list)p.regiments.push({...g,from:g.from+p.men});p.men+=n;}
      else pools.push(last[kind]={kind,men:n,figures:1,regiments:list});
    }
    for(let left=Math.round(men*share)-pools.length;left>0;left--)
      pools.reduce((a,p)=>p.men*share-p.figures>a.men*share-a.figures?p:a).figures++;
    return pools;
  }
  // Figure i of a pool stands for its men [i, i+1) x men / figures; its regiment is the one of the first of them.
  const regimentOf=(p,i)=>{const man=Math.floor(i*p.men/p.figures);return p.regiments.find(g=>man<g.from+g.men);};
  // The wanted figures of a pool as men of each of its regiments: [[id, men]]. Whole numbers rounded on the running total: the
  // total of the pool is right and no regiment gives more men than it has.
  function menOf(p,units,wanted){
    const F=p.figures;let i=0,sum=0,before=0;   // sum = men x F, of the figures before i
    return p.regiments.map(g=>{
      const end=(g.from+g.men)*F;
      for(;(i+1)*p.men<=end;i++)if(wanted(units[i]))sum+=p.men;
      const part=end>i*p.men&&wanted(units[i])?end-i*p.men:0,total=Math.floor((2*(sum+part)+F)/(2*F)),men=total-before;
      before=total;
      return [g.id,men];
    });
  }
  function buildScene(input,overrides){
    const T={...TUNING,...overrides};
    if(C.validateBattleInput(input).length)return null;
    // no walls on the open field: assaults (#336) stay with the automatic resolver
    if(Object.hasOwn(input,'settlementId')||Object.hasOwn(input,'fortificationPct'))return null;
    const armies={},neutral=input.neutral===true,base=C.CONFIG.battle.moraleFloorPct;let men=0,count=0;
    for(const side of SIDES){   // canonical order: that of the input does not count
      armies[side]=input[side].armies.slice().sort(byKey('armyId')).map(f=>({armyId:f.armyId,morale:f.morale,
        regiments:f.regiments.slice().sort(byKey('id')).map(g=>({id:g.id,role:g.role,men:g.men}))}));
      for(const f of armies[side])for(const g of f.regiments){men+=g.men;count++;}
    }
    if(count>T.maxRegiments)return null;
    // The defender holds the west side. On neutral ground the labels do not count: the lower faction id is west or east by
    // the parity of a mixed seed, and everything below goes west then east.
    const first=input.attacker.factionId<input.defender.factionId?'attacker':'defender',dice=Math.imul(input.seed^input.seed>>>15,0x9E3779B1)>>>0;
    const west=!neutral?'defender':dice>>>31?first:OTHER[first];
    const share=Math.min(1,T.maxFigures/men),pools={};
    for(const side of SIDES)pools[side]=poolsOf(armies[side],share,T.remnantMen);
    const scene={tuning:T,dice,neutral,west,men,armies,pools,blocks:[],units:{attacker:[],defender:[]}};
    for(const side of [west,OTHER[west]]){
      const sign=side===west?-1:1,heading=sign<0?0:Math.PI,mine=[];
      pools[side].forEach((p,pool)=>{
        const horse=p.kind==='knight',n=Math.ceil(p.figures/(horse?T.blockKnights:T.blockMen)),G=T.block[horse?'knight':'foot'];
        for(let k=0,from=0;k<n;k++){
          const size=Math.floor((p.figures+k)/n),files=Math.min(size,G.files),ranks=Math.ceil(size/files);
          const own=Array.from({length:size},(_,i)=>regimentOf(p,from+i)),roles=own.map(g=>g.role),part=re=>roles.filter(r=>re.test(r)).length/size;
          from+=size;
          mine.push({id:(sign<0?'W':'E')+mine.length,side,pool,kind:p.kind,roles,size,files,heading,geometry:G,
            width:(files-1)*G.x+2*G.radius,depth:(ranks-1)*G.y+2*G.radius,
            // as ConquerFormationGame.formRegiment for a block of one role: pikes stop horses, levies fear them
            brace:part(/^infantry$/),levy:part(/^levy/)>=.5,
            // where its morale starts and the most it can have in this battle: the law of the automatic resolver, on the mean
            // of its men (two armies may share a block)
            morale:(base+(100-base)*(own.reduce((t,g)=>t+g.morale,0)/size)/100)/100});
        }
      });
      deploy(mine,T,(b,ahead,lat)=>{b.x=CX+sign*ahead;b.y=CY+lat;});
      for(const b of mine){
        for(let i=0;i<b.size;i++)scene.units[side].push({id:b.id+'-'+i,faction:sign<0?'campal_west':'campal_east',kind:b.kind,combatKind:b.kind,troopRole:b.roles[i],
          x:b.x+sign*Math.floor(i/b.files)*b.geometry.y,y:b.y+(i%b.files-(b.files-1)/2)*b.geometry.x,facing:heading,target:null});
        scene.blocks.push(b);
      }
    }
    return scene;
  }
  // Foot in rows from the centre outwards, archers in rows behind, cavalry on the wings.
  function deploy(blocks,T,place){
    let ahead=T.gapU/2,half=0;
    for(const kind of ['infantry','archer']){
      const list=blocks.filter(b=>b.kind===kind);
      while(list.length){
        const row=[];let w=-T.fileU;
        while(list.length&&(!row.length||w+T.fileU+list[0].width<=T.lineU)){w+=T.fileU+list[0].width;row.push(list.shift());}
        const line=[];row.forEach((b,j)=>j%2?line.unshift(b):line.push(b));   // the first in the centre
        let lat=-w/2;for(const b of line){place(b,ahead,lat+b.width/2);lat+=b.width+T.fileU;}
        half=Math.max(half,w/2);ahead+=Math.max(...row.map(b=>b.depth))+T.rowU;
      }
    }
    blocks.filter(b=>b.kind==='knight').forEach((b,i)=>{
      const k=i>>1,G=T.block.knight,w=(G.files-1)*G.x+2*G.radius+1;
      place(b,T.gapU/2+1+Math.floor(k/T.wingFiles)*T.wingRowU,(i%2?1:-1)*(half+T.wingU+(k%T.wingFiles+.5)*w));
    });
  }

  // ------------------------------------------------------------------ the battle
  // host = {formations: ConquerFormationGame, rules: ConquerCombatRules, units(): the live figures of scene.units}.
  // o.factions {attacker, defender}: combat factions (default: by position); o.player: the side whose orders are the player's.
  function startBattle(scene,host,o={}){
    const T=scene.tuning,F=host.formations,line=[scene.west,OTHER[scene.west]],live=new Map(host.units().map(u=>[u.id,u]));
    const faction={[line[0]]:'campal_west',[line[1]]:'campal_east',...o.factions},blocks={attacker:[],defender:[]};
    for(const b of scene.blocks){
      const units=Array.from({length:b.size},(_,i)=>live.get(b.id+'-'+i));
      for(const u of units){u.faction=faction[b.side];if(T.roleStats[u.troopRole])Object.assign(host.rules.ensure(u,b.kind),T.roleStats[u.troopRole]);}
      const r=F.formRegiment(units.map(u=>u.id),{id:b.id,formation:'block',frontage:b.files,heading:b.heading,anchor:{x:b.x,y:b.y},
        spacing:{x:b.geometry.x,y:b.geometry.y},radius:b.geometry.radius,reach:b.geometry.reach,brace:b.brace,levy:b.levy});
      if(!r.ok||r.size!==b.size)throw new Error('campal: block '+b.id+' '+JSON.stringify(r));
      const regiment=F.engine().get(b.id);regiment.morale=b.morale;
      blocks[b.side].push({...b,units,regiment,loose:false});
    }
    const E=F.engine(),ai=F.ai(),doctrine={},all=blocks[line[0]].concat(blocks[line[1]]);
    // In the ranks: alive and not in a routed regiment. A knight who lost his horse left it and fights on.
    const inRanks=(u,b)=>living(u)&&(u.detached||!b.regiment.routed),ranks=b=>b.units.reduce((n,u)=>n+(inRanks(u,b)?1:0),0);
    const alive=b=>b.units.reduce((n,u)=>n+(living(u)?1:0),0);
    const sum=(side,f,kind)=>blocks[side].reduce((n,b)=>n+(!kind||b.kind===kind?f(b):0),0);
    const start={attacker:sum('attacker',b=>b.size),defender:sum('defender',b=>b.size)};
    const centre=(list,wanted)=>{let n=0,x=0,y=0;for(const b of list)for(const u of b.units)if(living(u)&&wanted(u,b)){n++;x+=u.x;y+=u.y;}return n?{x:x/n,y:y/n}:null;};
    let t=0,next=T.checkS,over=false,verdict=null;   // verdict = {loser: side|null, t, out: Set(figures not in the ranks)}

    // The holder of the region stands on the defensive while he has foot for a line and the enemy has troops to send against
    // it; everybody else attacks. The attack doctrine keeps cavalry back until the lines meet: without foot nobody waits.
    function orders(){
      for(const side of line){
        const foe=OTHER[side],foot=sum(side,ranks,'infantry')>0;
        if(side===o.player)continue;
        const holds=!scene.neutral&&side==='defender'&&foot&&sum(foe,ranks,'infantry')+sum(foe,ranks,'knight')>0,want=holds?'defend':'attack';
        if(doctrine[side]!==want)ai.setDoctrine(faction[side],doctrine[side]=want);
        if(!holds&&!foot)for(const b of blocks[side])if(b.kind==='knight'&&!b.loose&&E.get(b.id)){b.loose=true;ai.setStance([b.id],'aggressive');}
        const at=centre(blocks[foe],(u,b)=>!b.regiment.routed);
        if(at)ai.setObjective(faction[side],at);   // no army stops because it lost sight of the enemy
      }
    }
    function judge(){
      const n={attacker:sum('attacker',ranks),defender:sum('defender',ranks)},share={attacker:n.attacker/start.attacker,defender:n.defender/start.defender};
      if(!n.attacker&&!n.defender||t>=T.timeLimitS-1e-6)return {loser:null};
      for(const side of SIDES)if(share[side]<=T.breakPct/100&&share[side]<share[OTHER[side]])return {loser:side};
      return null;
    }
    // Only horses catch men who run. The battle AI chases the place where a regiment broke, not its men: the adapter orders it.
    function pursuit(){
      if(OTHER[verdict.loser]===o.player)return;
      const prey=blocks[verdict.loser].filter(b=>b.regiment.routed).map(b=>centre([b],u=>!u.detached)).filter(Boolean);
      for(const b of blocks[OTHER[verdict.loser]]){
        const c=b.kind==='knight'&&!b.regiment.routed&&E.get(b.id)?centre([b],u=>!u.detached):null;if(!c||!prey.length)continue;
        const far=q=>Math.hypot(q.x-c.x,q.y-c.y),p=prey.reduce((a,q)=>far(q)<far(a)?q:a),k=3/(far(p)||1);
        ai.manualMove([b.id]);E.orderMove(b.id,{x:p.x+(p.x-c.x)*k,y:p.y+(p.y-c.y)*k},{run:true});
      }
    }
    // After every combat tick of the host, with the same dt. True when the battle is over.
    function step(dt){
      if(over)return true;
      t+=dt;
      for(const b of all)if(b.regiment.morale>b.morale)b.regiment.morale=b.morale;
      if(t<next-1e-6)return false;
      next+=T.checkS;
      if(!verdict){
        const v=judge();
        if(!v){orders();return false;}
        verdict={...v,t,out:new Set(all.flatMap(b=>b.units.filter(u=>!inRanks(u,b))))};
        if(!v.loser)return over=true;
        for(const b of blocks[v.loser])if(!b.regiment.routed&&E.get(b.id))E.rout(b.id,'withdraw');
      }else if(t>=verdict.t+T.pursuitS-1e-6||!sum(verdict.loser,alive))return over=true;
      pursuit();
      return false;
    }
    // ------------------------------------------------------------------ final state -> outcome (null until it is over)
    function outcome(){
      if(!over)return null;
      const K=C.CONFIG.battle,{loser}=verdict,losses=[],morale=[];
      for(const side of SIDES){
        const dead=new Map(),spent=new Map();   // men, by regiment id
        scene.pools[side].forEach((p,j)=>{
          const units=blocks[side].filter(b=>b.pool===j).flatMap(b=>b.units);
          for(const [id,n] of menOf(p,units,u=>!living(u)))dead.set(id,n);
          for(const [id,n] of menOf(p,units,u=>!living(u)||verdict.out.has(u)))spent.set(id,n);
        });
        for(const f of scene.armies[side]){
          let men=0,out=0;for(const g of f.regiments){losses.push([g.id,dead.get(g.id)]);men+=g.men;out+=spent.get(g.id);}
          // the ladder of the automatic resolver, on the share of the army dead or out of the fight at the decision
          const wear=Math.floor(Math.floor(100*out/men)*K.moralePerLossPct/100);
          morale.push([f.armyId,Math.max(0,Math.min(100,f.morale-wear+(loser===null?0:side===loser?-K.lossMoraleBase:K.winMoraleGain)))]);
        }
      }
      return {winner:loser&&OTHER[loser],lossesByRegiment:Object.fromEntries(losses),finalMorale:Object.fromEntries(morale),retreat:loser};
    }
    const status=()=>({over,time:t,loser:verdict&&verdict.loser,start:{...start},
      ranks:{attacker:sum('attacker',ranks),defender:sum('defender',ranks)},alive:{attacker:sum('attacker',alive),defender:sum('defender',alive)}});
    orders();
    return Object.freeze({step,status,outcome});
  }

  // ------------------------------------------------------------------ the battle without a page
  // kit = {window, formations, rules, seed(n)}: private instances of the combat scripts (qa/campaign-campal-kit.cjs in Node).
  // What ConquerCombat.tick does for regiments on open flat ground by day, in the same order: ease apart the men on foot who
  // overlap (prepareFootMovement), move the regiments, then the rules at 10 Hz. The regression keeps the two identical, man by man.
  function headlessHost(kit,scene){
    const {formations,rules}=kit,west=scene.units[scene.west],east=scene.units[OTHER[scene.west]],all=west.concat(east),yes=()=>true;
    const FOOT_U=.3,EASE_U_S=.8,cells=new Map(),cellOf=new Map(),shooters=new Map();let wait=0;
    const keyOf=u=>Math.floor(u.x/FOOT_U)*1024+Math.floor(u.y/FOOT_U);
    const put=(u,k)=>{const c=cells.get(k);if(c)c.push(u);else cells.set(k,[u]);cellOf.set(u,k);};
    kit.window.ConquerCombat={units:()=>west,enemy:()=>east};
    for(const u of all){u.h=0;u.visualZ=.6;}
    function overlapping(u,x,y){
      const cx=Math.floor(x/FOOT_U),cy=Math.floor(y/FOOT_U);
      for(let i=cx-1;i<=cx+1;i++)for(let j=cy-1;j<=cy+1;j++){
        const c=cells.get(i*1024+j);if(!c)continue;
        for(const o of c){
          if(o===u)continue;
          const dx=x-o.x,dy=y-o.y,d2=dx*dx+dy*dy,ox=u.x-o.x,oy=u.y-o.y;
          if(d2<FOOT_U*FOOT_U&&d2<=ox*ox+oy*oy+1e-10)return o;
        }
      }
      return null;
    }
    function easeApart(dt){
      cells.clear();cellOf.clear();
      for(const u of all)if(u.kind!=='knight'&&living(u))put(u,keyOf(u));
      for(const u of cellOf.keys()){
        const o=overlapping(u,u.x,u.y);if(!o)continue;
        const dx=u.x-o.x,dy=u.y-o.y,d=Math.hypot(dx,dy),a=d>1e-5?Math.atan2(dy,dx):0,s=Math.min(FOOT_U-d+.0001,EASE_U_S*dt);
        const x=u.x+s*Math.cos(a),y=u.y+s*Math.sin(a);if(overlapping(u,x,y))continue;
        u.x=x;u.y=y;
        const k=keyOf(u),was=cellOf.get(u);
        if(k!==was){const c=cells.get(was);c.splice(c.indexOf(u),1);put(u,k);}
      }
    }
    function bows(list){
      const out=[];
      for(const u of list){
        if(u.kind!=='archer'||u.rearRank||u.routing||!living(u))continue;
        let s=shooters.get(u);if(!s)shooters.set(u,s={id:u.id,owner:u,clock:0,terrainAt:()=>0,h:0,visualZ:.6});
        s.x=u.x;s.y=u.y;out.push(s);
      }
      return out;
    }
    return {formations,rules,units:()=>all,tick(dt){
      easeApart(dt);formations.tick(dt);
      wait=Math.min(.25,wait+dt);if(wait<.1)return;
      const s=wait;wait=0;
      rules.update(s,west,east,east.some(living)?bows(west):[],yes,yes,bows(east),yes);
    }};
  }
  // createKit() must give a fresh kit: the modules keep counters that their reset() does not clear.
  function resolver(createKit,overrides){
    return function campalResolve(input){
      const scene=buildScene(input,overrides);if(!scene)return undefined;
      const kit=createKit();kit.seed(scene.dice);
      const host=headlessHost(kit,scene),battle=startBattle(scene,host),dt=scene.tuning.dt;
      do host.tick(dt);while(!battle.step(dt));
      return battle.outcome();
    };
  }

  const api=Object.freeze({TUNING,buildScene,startBattle,headlessHost,resolver});
  root.ConquerCampaignCampal=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
