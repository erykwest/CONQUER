// Army commander over the battle AI (formation-ai.js): one general per side that the player
// hands to the AI (ai.setDoctrine(side,'commander')). It splits the army into left wing,
// centre, right wing and reserve, follows a doctrine, commits the reserve, envelops when it is
// clearly stronger and orders a general withdraw at 50% strength lost. In a siege the defender
// never withdraws: each sector falls back to the next one inward, and the keep holds to the end.
//
// The commander only knows what its own regiments see (fog of war): an enemy regiment is
// known while one of ours is within SIGHT_U of it, then remembered where it was last seen for
// MEMORY_S. It gives orders through ai.command (stance + a post to hold), never to the engine,
// so a stance, move or target the player gives a regiment always wins.
//
// Provenance (docs/combat-formation/PROVENANCE.md, all MIT, rewritten in this engine's style):
// general / groups / reserve trailing the line and reserve commit by soldier-weighted morale
// from Sparta (Lacaedemon/sparta, scripts/General.gd); doctrine profiles + per-regiment
// phases from War Host (goddrivenbullet/war-host, src/sim/battle.js); the plan is chosen by an
// ordered list of methods whose first true condition wins, after Fluid HTN's selector
// (ptrefall/fluid-hierarchical-task-network). Doctrine names come from COFFEE_BATTLES.
//
// Levels (D-BATTLE-AI-3-261223, ai.setLevel): from level 2 the general gives its wings and its
// reserve MISSIONS as commanded groups (formation-group.js) instead of a stance to each regiment. From
// level 3 the doctrine 'auto' is the strategist (formation-strategist.js): no fixed doctrine, it
// compares plans on what it sees and changes them as the battle goes.
(function(root){
  'use strict';
  const module_=(name,file)=>root[name]||(typeof require==='function'?(()=>{try{return require(file)}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;return null}})():null);
  const CFG=Object.freeze({
    THINK_S:1,           // commander decision period (unit AI thinks every .5 s)
    SIGHT_U:45,          // a regiment sees enemy regiments this far (centre to centre)
    MEMORY_S:30,         // a lost contact is forgotten after this long
    RESERVE_TRAIL_U:16,  // reserve line behind the active line's centre
    WITHDRAW_AT:.5,      // field battle: general withdraw at this share of strength lost
    WITHDRAW_U:45,       // how far back the army withdraws
    ENVELOP_RATIO:1.5,   // known own/enemy strength to swing the wings round
    SECTOR_LOST:.5,      // siege: a sector falls back below this share of its men…
    SECTOR_ODDS:2,       // …or when known enemies inside outnumber it this much
    LOG:40
  });
  // Doctrine profiles (DoctrineRegistry-like): stance per group before contact ('pre') and
  // after the lines touch ('post'); cavWait keeps wing cavalry back until contact.
  const DOCTRINES=Object.freeze({
    center_wings:{reserve:.2,commitMorale:.55,pre:{left:'aggressive',center:'aggressive',right:'aggressive'},post:{left:'aggressive',center:'aggressive',right:'aggressive'},cavWait:true},
    oblique:{reserve:.15,commitMorale:.55,pre:{left:'hold',center:'defensive',right:'aggressive'},post:{left:'defensive',center:'aggressive',right:'aggressive'},cavWait:false},
    cavalry_flanks:{reserve:.15,commitMorale:.5,pre:{left:'aggressive',center:'defensive',right:'aggressive'},post:{left:'aggressive',center:'aggressive',right:'aggressive'},cavWait:false,cavToWings:true},
    defense_depth:{reserve:.35,commitMorale:.6,pre:{left:'defensive',center:'defensive',right:'defensive'},post:{left:'defensive',center:'defensive',right:'defensive'},cavWait:true},
    hold_line:{reserve:.25,commitMorale:.55,pre:{left:'defensive',center:'defensive',right:'defensive'},post:{left:'defensive',center:'defensive',right:'defensive'},cavWait:true},
    // the strategist; below level 3 it is an ordinary general who attacks with centre and wings
    auto:{reserve:.2,commitMorale:.55,pre:{left:'aggressive',center:'aggressive',right:'aggressive'},post:{left:'aggressive',center:'aggressive',right:'aggressive'},cavWait:true}
  });
  const LABEL=Object.freeze({left:'ala sinistra',center:'centro',right:'ala destra',reserve:'riserva'});

  // o.groups: the commanded groups of this battle, when the caller already has them (the game shares
  // one set between the generals and the player, and ticks it); without, the commander makes its own.
  function createCommander(engine,ai,o={}){
    const G=module_('ConquerBattleGroups','./formation-group.js'),S=module_('ConquerBattleStrategist','./formation-strategist.js');
    const groups=o.groups||(G?G.createGroups(engine,ai):null),ownGroups=!!groups&&!o.groups;
    const strategist=S&&groups?S.createStrategist(engine,ai,groups):null;
    const level=side=>groups&&ai.level?ai.level(side):0;
    const sides=new Map();   // side -> general state
    const log=[];let time=0,nextT=0;
    // The strategist stops thinking first (a round it had begun would give its orders all the same), then the
    // groups let their regiments go.
    const standDown=side=>{strategist?.reset(side);groups?.clear(side)};
    const led=new Set();     // sides with a general, at the last tick
    const say=(side,text)=>{log.push({t:Math.round(time*10)/10,side,text});if(log.length>CFG.LOG)log.shift()};
    const live=r=>!!r&&r.alive>0&&!r.routed;
    const cx=r=>r.centreX(),cy=r=>r.centreY();

    function general(side){
      let g=sides.get(side);
      if(!g){g={side,doctrine:'center_wings',withdrawAt:CFG.WITHDRAW_AT,siege:null,known:new Map(),group:new Map(),axis:null,
        start:0,reserveIn:false,withdrawing:false,withdrawTo:null,options:{},sectorOf:new Map(),sectorStart:new Map(),fallen:new Set(),joined:{},plan:''};sides.set(side,g)}
      return g;
    }

    // ---- what the general knows -------------------------------------------------------------
    function look(g){
      const own=engine.regiments.filter(r=>r.side===g.side&&r.alive>0);
      for(const o of engine.regiments){
        if(o.side===g.side||o.alive<=0)continue;
        const ox=cx(o),oy=cy(o);
        if(own.some(r=>Math.hypot(cx(r)-ox,cy(r)-oy)<=CFG.SIGHT_U))
          g.known.set(o.id,{id:o.id,x:ox,y:oy,alive:o.alive,cls:o.unitClass,routed:o.routed,engaged:o.engagedCount>0,t:time});
      }
      for(const [id,k] of g.known){const o=engine.get(id);if(time-k.t>CFG.MEMORY_S||!o||o.alive<=0)g.known.delete(id)}
      // the regiments see less than the general (formation-ai SIGHT_U): he tells them where the
      // enemy is, so the aggressive ones that see nothing march on it
      const foes=knownFoes(g);
      if(foes.length){let n=0,x=0,y=0;for(const k of foes){x+=k.x*k.alive;y+=k.y*k.alive;n+=k.alive}ai.setObjective(g.side,{x:x/n,y:y/n})}
    }
    const knownFoes=g=>[...g.known.values()].filter(k=>!k.routed);

    // ---- geometry ---------------------------------------------------------------------------
    function centroid(list){let n=0,x=0,y=0;for(const r of list){x+=cx(r)*r.alive;y+=cy(r)*r.alive;n+=r.alive}return n?{x:x/n,y:y/n}:null}
    function axisOf(g,own){
      const c=centroid(own),foes=knownFoes(g);
      if(foes.length){let n=0,x=0,y=0;for(const k of foes){x+=k.x*k.alive;y+=k.y*k.alive;n+=k.alive}
        const dx=x/n-c.x,dy=y/n-c.y,d=Math.hypot(dx,dy);if(d>1)return{x:dx/d,y:dy/d}}
      if(g.axis)return g.axis;
      let sx=0,sy=0;for(const r of own){sx+=Math.cos(r.h);sy+=Math.sin(r.h)}const d=Math.hypot(sx,sy)||1;return{x:sx/d,y:sy/d};
    }

    // ---- groups: reserve = the rearmost share, the rest split in three by lateral position ----
    function organise(g,own,axis){
      const c=centroid(own),perp={x:-axis.y,y:axis.x},D=DOCTRINES[g.doctrine];
      const along=r=>(cx(r)-c.x)*axis.x+(cy(r)-c.y)*axis.y,lat=r=>(cx(r)-c.x)*perp.x+(cy(r)-c.y)*perp.y;
      g.group.clear();
      // archers stay with the line they shoot for: the reserve is close-combat troops
      const foot=level(g.side)>=2;   // (a commanded group keeps its own horse back and uses it: no cavalry in reserve)
      const byDepth=own.filter(r=>!(r.unitClass==='archer'||r.unitClass==='horseArcher'||foot&&r.unitClass==='cavalry')).sort((a,b)=>along(a)-along(b));
      const nRes=own.length>=4?Math.min(foot?Math.floor((byDepth.length-1)/3):byDepth.length-1,Math.floor(own.length*D.reserve)):0;
      const reserve=new Set(byDepth.slice(0,Math.max(0,nRes)).map(r=>r.id));
      const line=own.filter(r=>!reserve.has(r.id)).sort((a,b)=>lat(a)-lat(b));
      const third=line.length/3;
      // perp is the axis turned left: negative lateral offset = right wing
      line.forEach((r,i)=>g.group.set(r.id,i<third?'right':i>=line.length-third?'left':'center'));
      if(D.cavToWings)for(const r of line)if(r.unitClass==='cavalry'&&g.group.get(r.id)==='center')g.group.set(r.id,lat(r)<0?'right':'left');
      for(const id of reserve)g.group.set(id,'reserve');
      g.reserveIn=false;g.joined={};
    }
    const groupOf=(g,r)=>g.group.get(r.id)||'center';
    function weightedMorale(list){let n=0,m=0;for(const r of list){n+=r.alive;m+=r.alive*(r.morale??1)}return n?m/n:1}

    // ---- siege defender: sector by sector, never out of the keep ------------------------------
    function siegeDefence(g,own){
      const S=g.siege.sectors;
      for(const r of own)if(!g.sectorOf.has(r.id)){
        let best=null,bd=Infinity;for(const s of S){const d=Math.hypot(cx(r)-s.x,cy(r)-s.y);if(d<bd){bd=d;best=s}}
        if(best){g.sectorOf.set(r.id,best.id);g.sectorStart.set(best.id,(g.sectorStart.get(best.id)||0)+r.alive)}
      }
      for(const s of S){
        if(s.keep||!s.fallback||g.fallen.has(s.id))continue;   // the keep never falls back
        const mine=own.filter(r=>g.sectorOf.get(r.id)===s.id);
        const men=mine.reduce((n,r)=>n+r.alive,0),start=g.sectorStart.get(s.id)||0;
        const foeMen=knownFoes(g).filter(k=>Math.hypot(k.x-s.x,k.y-s.y)<=s.r).reduce((n,k)=>n+k.alive,0);
        if(!(start>0&&(men<start*CFG.SECTOR_LOST||foeMen>CFG.SECTOR_ODDS*Math.max(1,men))))continue;
        const to=S.find(x=>x.id===s.fallback);if(!to)continue;
        g.fallen.add(s.id);for(const r of mine)g.sectorOf.set(r.id,to.id);
        g.sectorStart.set(to.id,(g.sectorStart.get(to.id)||0)+men);
        say(g.side,'settore '+s.id+' perduto: ripiegano su '+to.id);
      }
      for(const r of own){
        const s=S.find(x=>x.id===g.sectorOf.get(r.id));if(!s)continue;
        const inside=Math.hypot(cx(r)-s.x,cy(r)-s.y)<=s.r;
        ai.command(r.id,{stance:'defensive',standFast:true,post:inside?null:{x:s.x,y:s.y,h:Math.atan2(cy(r)-s.y,cx(r)-s.x),run:true}});
      }
      g.plan='difesa a settori';
    }

    // ---- field battle: the plan is the first method whose condition holds --------------------
    function field(g,own){
      const axis=axisOf(g,own);g.axis=axis;
      if(!g.group.size||own.some(r=>!g.group.has(r.id)))organise(g,own,axis);
      const D=DOCTRINES[g.doctrine],foes=knownFoes(g),smart=g.doctrine==='auto'&&!!strategist&&level(g.side)>=3;
      if(!smart)strategist?.reset(g.side);
      if(level(g.side)<2)groups?.clear(g.side);
      const alive=own.reduce((n,r)=>n+r.alive,0),lostShare=g.start?1-alive/g.start:0;
      const active=own.filter(r=>groupOf(g,r)!=='reserve'),reserve=own.filter(r=>groupOf(g,r)==='reserve');
      const touched=own.some(r=>r.engagedCount>0)||foes.some(k=>k.engaged);
      const foeMen=foes.reduce((s,k)=>s+k.alive,0);
      const ctx={g,own,axis,D,active,reserve,touched,lostShare,ratio:foeMen?alive/foeMen:Infinity};
      const methods=[
        {name:'ritirata generale',when:()=>g.withdrawing||lostShare>=g.withdrawAt,run:withdraw},
        {name:'stratega',when:()=>smart,run:ctx=>{g.reserveIn=false;strategist.think(g.side,ctx.own,{axis,start:g.start,time,options:g.options})}},
        {name:'riserva in linea',when:()=>reserve.length>0&&(g.reserveIn||!active.length||(touched&&weightedMorale(active)<D.commitMorale)),run:commit},
        {name:'avvolgimento',when:()=>touched&&foes.length>0&&ctx.ratio>=CFG.ENVELOP_RATIO,run:envelop},
        {name:'dottrina',when:()=>true,run:doctrineRun}
      ];
      const m=methods.find(x=>x.when());
      if(g.plan!==m.name&&m.run!==withdraw)say(g.side,m.name==='dottrina'?'dottrina '+g.doctrine:m.name);
      g.plan=m.name;m.run(ctx);
    }
    function stanceFor(ctx,r,phase){
      const grp=groupOf(ctx.g,r);
      if((r.unitClass==='archer'||r.unitClass==='horseArcher'))return'defensive';
      if(r.unitClass==='cavalry'&&ctx.D.cavWait&&!ctx.touched)return'defensive';
      return ctx.D[phase][grp]||'defensive';
    }
    function reservePosts(ctx){
      const c=centroid(ctx.active.length?ctx.active:ctx.own),a=ctx.axis,perp={x:-a.y,y:a.x},h=Math.atan2(a.y,a.x);
      const rc=centroid(ctx.reserve);
      for(const r of ctx.reserve){
        const lat=(cx(r)-rc.x)*perp.x+(cy(r)-rc.y)*perp.y;
        ai.command(r.id,{stance:'hold',post:{x:c.x-a.x*CFG.RESERVE_TRAIL_U+perp.x*lat,y:c.y-a.y*CFG.RESERVE_TRAIL_U+perp.y*lat,h}});
      }
    }
    function doctrineRun(ctx){
      const phase=ctx.touched?'post':'pre';
      if(level(ctx.g.side)>=2&&knownFoes(ctx.g).length){missions(ctx,phase);return}
      for(const r of ctx.active)ai.command(r.id,{stance:stanceFor(ctx,r,phase),post:null});
      reservePosts(ctx);
    }
    function commit(ctx){
      if(!ctx.g.reserveIn)say(ctx.g.side,'la riserva entra in linea');
      ctx.g.reserveIn=true;
      if(level(ctx.g.side)>=2&&knownFoes(ctx.g).length){missions(ctx,'post');return}
      for(const r of ctx.active)ai.command(r.id,{stance:stanceFor(ctx,r,'post'),post:null});
      for(const r of ctx.reserve)ai.command(r.id,{stance:(r.unitClass==='archer'||r.unitClass==='horseArcher')?'defensive':'aggressive',post:null});
    }
    // ---- level 2: the same doctrine as missions of commanded groups ------------------------------
    // Wings with the same task are one group (an army that attacks everywhere attacks in one line).
    function missions(ctx,phase,all=false){
      const g=ctx.g,foes=knownFoes(g),by=new Map(),key=id=>g.side+':'+id;
      const task=grp=>grp==='reserve'?'reserve':all?'assault':ctx.D[phase][grp]==='aggressive'?'assault':'hold';
      for(const r of ctx.own){
        let grp=groupOf(g,r);if(grp==='reserve'&&g.reserveIn)grp=r.id in g.joined?g.joined[r.id]:(g.joined[r.id]=needy(ctx,r));
        const t=task(grp);let id=t;
        if(t==='assault'&&!all&&ctx.D[phase].center!=='aggressive')id=t+':'+grp;   // the wings attack apart from a centre that holds
        const b=by.get(id)||by.set(id,{task:t,list:[]}).get(id);b.list.push(r);
      }
      const heart=k=>{let n=0,x=0,y=0;for(const f of k){x+=f.x*f.alive;y+=f.y*f.alive;n+=f.alive}return{x:x/n,y:y/n}};
      for(const [id,b] of by){
        const ids=b.list.map(r=>r.id),c=centroid(b.list);
        if(b.task==='assault')groups.assign(key(id),{side:g.side,ids,mission:{type:'assault',at:aimOf(ctx,c,foes)||heart(foes)}});
        else if(b.task==='hold'){
          const old=groups.get(key(id));
          groups.assign(key(id),{side:g.side,ids,mission:{type:'hold',at:old?.mission==='hold'?old.at:c,axis:ctx.axis}});
        }else{
          const l=centroid(ctx.active.length?ctx.active:ctx.own),a=ctx.axis;
          groups.assign(key(id),{side:g.side,ids,mission:{type:'reserve',at:{x:l.x-a.x*CFG.RESERVE_TRAIL_U,y:l.y-a.y*CFG.RESERVE_TRAIL_U},axis:a}});
        }
      }
      for(const x of groups.list(g.side))if(x.owner!=='player'&&!by.has(x.id.slice(g.side.length+1)))groups.dissolve(x.id);
    }
    // the enemies in front of a group: those nearest to it across the front
    function aimOf(ctx,c,foes){
      const a=ctx.axis,lat=p=>-a.y*(p.x-c.x)+a.x*(p.y-c.y);let b=null,bs=Infinity;
      for(const k of foes){const s=Math.abs(lat(k))+.3*Math.hypot(k.x-c.x,k.y-c.y);if(s<bs){bs=s;b=k}}
      return b?{x:b.x,y:b.y}:null;
    }
    // the reserve goes where the line is weakest: the wing with the lowest morale in contact
    function needy(ctx,r){
      let best='center',bm=Infinity;
      for(const grp of['left','center','right']){const l=ctx.active.filter(o=>groupOf(ctx.g,o)===grp);if(!l.length)continue;const m=weightedMorale(l)+(l.some(o=>o.engagedCount>0)?0:.4);if(m<bm){bm=m;best=grp}}
      return best;
    }
    function envelop(ctx){
      if(level(ctx.g.side)>=2){missions(ctx,'post',true);return}
      for(const r of ctx.active){const grp=groupOf(ctx.g,r);ai.command(r.id,{stance:(r.unitClass==='archer'||r.unitClass==='horseArcher')?'defensive':grp==='center'?stanceFor(ctx,r,'post'):'aggressive',post:null})}
      if(ctx.g.reserveIn)commit(ctx);else reservePosts(ctx);
    }
    function withdraw(ctx){
      const g=ctx.g,a=ctx.axis,h=Math.atan2(a.y,a.x),c=centroid(ctx.own),perp={x:-a.y,y:a.x};
      if(!g.withdrawing){g.withdrawing=true;g.withdrawTo={x:c.x-a.x*CFG.WITHDRAW_U,y:c.y-a.y*CFG.WITHDRAW_U};standDown(g.side);say(g.side,'perdite '+Math.round(ctx.lostShare*100)+'%: ritirata generale')}
      for(const r of ctx.own){
        // a regiment caught in melee cannot step back in order: it breaks contact and flees
        // (regiment rout; the pursuers then strike the fleeing men with a large advantage)
        if(r.engagedCount>0&&!r.routed){engine.rout(r.id,'withdraw');say(g.side,r.id+' si sgancia e fugge');continue}
        const lat=(cx(r)-c.x)*perp.x+(cy(r)-c.y)*perp.y;
        ai.command(r.id,{stance:'elusive',post:{x:g.withdrawTo.x+perp.x*lat,y:g.withdrawTo.y+perp.y*lat,h,run:true}});
      }
    }

    function think(g){
      look(g);
      if(!g.start)g.start=engine.regiments.filter(r=>r.side===g.side).reduce((n,r)=>n+r.alive,0);
      const own=engine.regiments.filter(r=>r.side===g.side&&live(r));
      if(!own.length){g.plan='sconfitto';return}
      if(g.siege&&g.siege.defender!==false&&g.siege.sectors?.length)siegeDefence(g,own);else field(g,own);
    }
    function tick(dt){
      if(!(dt>0))return;time+=dt;
      // a side whose general was switched off is nobody's any more: his groups do not go on without him
      const now=ai.doctrine();for(const side of led)if(now[side]!=='commander'){led.delete(side);standDown(side)}
      for(const side of Object.keys(now))if(now[side]==='commander')led.add(side);
      if(ownGroups)groups.tick(dt);strategist?.tick(side=>general(side).options,dt);if(time<nextT)return;nextT=time+CFG.THINK_S;
      const doc=ai.doctrine();
      for(const side of Object.keys(doc))if(doc[side]==='commander')think(general(side));
    }
    function info(side){
      const g=general(side);
      return{side,doctrine:g.doctrine,plan:g.plan,strategy:g.plan==='stratega'?strategist?.info(side)||null:null,withdrawAt:g.withdrawAt,withdrawing:g.withdrawing,reserveIn:g.reserveIn,
        groups:Object.fromEntries(g.group),known:g.known.size,siege:!!g.siege,fallen:[...g.fallen],sectors:Object.fromEntries(g.sectorOf)};
    }
    // The keep garrison of a siege defender never routs (decision 14/12: no retreat out of the
    // keep): the engine asks here before a morale rout (world.canRout).
    function canRout(r){
      const g=sides.get(r.side);if(!g||!g.siege||g.siege.defender===false||!g.siege.sectors?.length)return true;
      const s=g.siege.sectors.find(x=>x.id===g.sectorOf.get(r.id));
      return!(s&&s.keep);
    }
    return{
      CFG,DOCTRINES,LABEL,log,groups,strategist,tick,info,canRout,
      known:side=>[...general(side).known.values()],
      // side options: doctrine (a DOCTRINES key), withdrawAt (share lost, Infinity = never), siege
      // {defender:true, sectors:[{id,x,y,r,fallback:'id'|null,keep:bool}]} for the defender
      configure(side,o={}){
        const g=general(side);
        if(o.doctrine&&DOCTRINES[o.doctrine]){g.doctrine=o.doctrine;g.group.clear();standDown(side)}
        if(o.withdrawAt!=null)g.withdrawAt=o.withdrawAt;
        if(o.options)g.options={...o.options};   // of the strategist (formation-strategist.js)
        if('siege' in o){standDown(side);g.siege=o.siege||null;g.sectorOf.clear();g.sectorStart.clear();g.fallen.clear()}
        nextT=time;return info(side);
      }
    };
  }

  const ConquerBattleCommander={createCommander,CFG,DOCTRINES,version:2};
  if(typeof module!=='undefined'&&module.exports)module.exports=ConquerBattleCommander;
  if(root){root.ConquerBattleCommander=ConquerBattleCommander;if(root.window&&root.window!==root)root.window.ConquerBattleCommander=ConquerBattleCommander}
})(typeof globalThis!=='undefined'?globalThis:this);
