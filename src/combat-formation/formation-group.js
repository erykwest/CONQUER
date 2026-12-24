// CONQUER — Commanded groups (level 2 of the battle AI; classic script, no build, no DOM).
// A group is a set of regiments with ONE mission, led as one body: the wings and the reserve of an AI
// general (formation-commander.js), or the regiments the player sends together at an enemy. It works
// above the unit AI (formation-ai.js) and orders only through it (ai.command: stance, post, mark), so
// whatever the player tells a regiment afterwards wins and takes it out of the group.
//
// Who does what: the foot walks up in one line, dresses its ranks out of bow shot, gets its breath
// back, closes together and pins the enemy; the bows follow behind it and shoot over it; the horse
// waits outside the flank and strikes what the foot has pinned, in the flank or the rear, where a
// charge breaks a regiment (ConquerFormation.CHARGE.SIDE). Holding, the same line stands, and whoever
// has nobody in front takes the enemy who is fighting his neighbour in the flank.
//
// A group knows only what its side sees (createIntel: fog of war, with a memory of lost contacts).
// Provisional numbers, tuned with qa/battle-ai-arena.cjs. Deterministic: no Math.random, no clock.
(function(root){
  'use strict';
  const CFG=Object.freeze({
    THINK_S:.5,
    SIGHT_U:45,MEMORY_S:30,
    LOCAL_U:15,          // the enemies this close to the point attacked are the ones attacked
    STANDOFF_U:19,       // the line dresses this far from the enemy (bows reach 15, crossbows 10)
    FIRE_U:9.5,FIRE_BOWS_U:2.2, // shooting first: the line this far from theirs with the bows right behind it, so
                         // that ours reach their front row and theirs, behind it, do not reach us
    DRESS_U:3.2,DRESS_S:20, // in line when each is this near its place, or after this long
    BREATH:.95,BREATH_S:7,  // and when its breath is back to this share, or after this long (standing, a
                            // regiment gets its breath back in seconds: ConquerFormation.FATIGUE)
    CLOSE_U:7,           // from here it goes in, all together, after a last breath
    WAIT_S:5,            // the first to arrive waits this long for the others
    COMING_V:.35,COMING:.4, // enemies closing at this speed (share of their strength): they attack, we receive
    GAP_U:1,             // between two regiments of the line
    ROW_U:4.5,           // second row behind the first
    BOWS_U:5.5,          // bows behind the front row
    HORSE_OUT_U:6,HORSE_BACK_U:5, // horse outside the end of the line and behind it
    PIN_S:1,             // an enemy fighting for this long is pinned
    STRIKE_U:26,         // how far the horse goes for a pinned enemy
    CHASE_U:20,          // …and for a routed one
    HELP_U:11,           // how far the foot goes for one
    GUARD_U:15,          // enemy horse this close to our men in melee is met first
    LOAD:1.3,            // enough strength on one enemy
    COMMIT_S:4           // a target given is kept at least this long while it is still worth striking
  });
  const bowish=c=>c==='archer'||c==='horseArcher';
  const BOW_U=15;   // a bow's reach in good weather (settlement-combat-rules.js): the distances of CFG are for it
  const hyp=(x,y)=>Math.sqrt(x*x+y*y);   // Math.hypot is several times slower, and this runs for every pair

  // What a side knows: every enemy regiment one of its own sees (SIGHT_U, centre to centre), as it looked
  // when last seen; forgotten after MEMORY_S. The general and the groups read this, never the enemy itself.
  function createIntel(engine,ai,o={}){
    const sight=o.sight??CFG.SIGHT_U,memory=o.memory??CFG.MEMORY_S,sides=new Map();
    const of=side=>{let m=sides.get(side);if(!m)sides.set(side,m={list:new Map(),at:-1});return m};
    function look(side,time){
      const m=of(side);if(m.at===time)return m.list;m.at=time;
      const own=engine.regiments.filter(r=>r.side===side&&r.alive>0),px=own.map(r=>r.centreX()),py=own.map(r=>r.centreY());
      for(const e of engine.regiments){
        if(e.side===side||e.alive<=0)continue;
        const x=e.centreX(),y=e.centreY();let seen=false;
        for(let i=0;i<own.length&&!seen;i++)seen=(px[i]-x)**2+(py[i]-y)**2<=sight*sight;
        if(!seen)continue;
        let k=m.list.get(e.id);if(!k)m.list.set(e.id,k={id:e.id,pinT:0,t:time,x,y,vx:0,vy:0});
        const dt=time-k.t;
        if(dt>0&&dt<3){const a=Math.min(1,dt/1.5);k.vx+=((x-k.x)/dt-k.vx)*a;k.vy+=((y-k.y)/dt-k.vy)*a}
        k.pinT=e.engagedCount>0&&!e.breaking?k.pinT+(dt>0&&dt<3?dt:0):0;
        k.x=x;k.y=y;k.h=e.h;k.w=e.slots.width;k.d=e.slots.depth;k.rad=e.radius;k.alive=e.alive;k.men0=e.men0;k.cls=e.unitClass;k.brace=e.disorderT>0?0:e.brace;k.levy=e.levy;
        k.morale=e.morale;k.worth=ai.worth(e);k.energy=e.energy;k.routed=e.routed;k.engaged=e.engagedCount>0;k.charging=e.charging;k.t=time;
      }
      for(const [id,k] of m.list){const e=engine.get(id);if(time-k.t>memory||!e||e.alive<=0)m.list.delete(id)}
      return m.list;
    }
    return{look,known:side=>[...of(side).list.values()],get:(side,id)=>of(side).list.get(id)||null};
  }

  function createGroups(engine,ai,o={}){
    const intel=o.intel||createIntel(engine,ai),groups=new Map(),log=[];
    let time=0,serial=0;
    const say=(g,text)=>{log.push({t:Math.round(time*10)/10,side:g.side,group:g.id,text});if(log.length>40)log.shift()};
    const cx=r=>r.centreX(),cy=r=>r.centreY(),live=r=>!!r&&r.alive>0&&!r.routed;
    // front to front, roughly: centre distance less half of each depth
    const gap=(r,k)=>Math.max(0,hyp(cx(r)-k.x,cy(r)-k.y)-(r.slots.depth+k.d)/2-.6);
    const lat=(g,x,y)=>-g.axis.y*x+g.axis.x*y,along=(g,x,y)=>g.axis.x*x+g.axis.y*y;
    // the side of a contact an attack from (x,y) falls on (engine incomingSide, on what was seen)
    function sideOf(k,x,y){
      const dx=x-k.x,dy=y-k.y,c=Math.cos(k.h),s=Math.sin(k.h),vx=dx*c+dy*s,vy=-dx*s+dy*c;
      const nx=Math.abs(vx)/(k.d/2+k.rad),ny=Math.abs(vy)/(k.w/2+k.rad);
      return nx>=ny?(vx>=0?'front':'rear'):'flank';
    }

    // ---- the group ----------------------------------------------------------------------------
    // mission: {type:'assault', at:{x,y}, target?, hand?, fire?, now?} · {type:'hold', at, axis}
    //          · {type:'reserve', at, axis}
    //   at      the point attacked or held (it follows the enemies found there)
    //   target  the enemy regiment the player pointed at; the group is over when it breaks
    //   hand    side of the line the horse waits on: -1 left, 1 right, 0 both
    //   fire    shoot first: the bows go forward while the line waits
    //   now     no dressing of the ranks at a distance (the player's order is carried out at once)
    function assign(id,spec){
      let g=groups.get(id);const m=spec.mission;
      const same=g&&g.mission.type===m.type&&g.mission.target===m.target&&(!m.at||!g.at0||hyp(m.at.x-g.at0.x,m.at.y-g.at0.y)<8);
      if(!g||!same){
        const old=g;g={id,side:spec.side,owner:spec.owner||'general',state:'march',since:time,nextT:time,axis:null,at:null,at0:null,seats:new Map(),row:old?.row||new Map(),given:old?.given||new Map(),ids:old?.ids||new Set(),touch:old?.touch||new Map(),firstAt:0};
        groups.set(id,g);
      }
      // a regiment the player commands (his stance, move, target or group) has no place in a general's group
      const his=x=>{const a=ai.records.get(x);return!!a&&(a.held||a.pinned||a.manual||a.lockId!=null)};
      const ids=new Set(spec.owner==='player'?spec.ids:spec.ids.filter(x=>!his(x)));
      for(const x of [...g.ids])if(!ids.has(x))leave(g,x);
      for(const x of ids)if(!g.ids.has(x)){g.ids.add(x);g.touch.set(x,ai.touch(x))}
      g.mission=m;if(m.at){if(!g.at||m.type!=='assault')g.at={...m.at};g.at0={...m.at}}
      if(m.axis)g.axis={...m.axis};
      return g;
    }
    function leave(g,x){g.ids.delete(x);g.touch.delete(x);g.seats.delete(x);g.given.delete(x);ai.command(x,{mark:null,post:null,release:true},g.owner==='player')}
    function dissolve(id){const g=groups.get(id);if(!g)return false;for(const x of [...g.ids])leave(g,x);groups.delete(id);return true}
    const order=(g,r,o)=>ai.command(r.id,o,g.owner==='player');

    function members(g){
      const foot=[],bows=[],horse=[];
      for(const id of [...g.ids]){
        const r=engine.get(id);
        if(!r||r.alive<=0){g.ids.delete(id);continue}
        if(ai.touch(id)!==g.touch.get(id)||g.owner!=='player'&&ai.records.get(id)?.held){g.ids.delete(id);g.touch.delete(id);continue}   // the player took it back
        if(r.routed)continue;
        (bowish(r.unitClass)?bows:r.unitClass==='cavalry'?horse:foot).push(r);
      }
      return{foot,bows,horse,line:foot.length?foot:bows.length?bows:horse};
    }
    function centre(list){let n=0,x=0,y=0;for(const r of list){x+=cx(r)*r.alive;y+=cy(r)*r.alive;n+=r.alive}return n?{x:x/n,y:y/n}:null}
    function turnTo(g,from,to,rate){
      const dx=to.x-from.x,dy=to.y-from.y,d=hyp(dx,dy);if(d<1)return;
      if(!g.axis){g.axis={x:dx/d,y:dy/d};return}
      const x=g.axis.x+(dx/d-g.axis.x)*rate,y=g.axis.y+(dy/d-g.axis.y)*rate,n=hyp(x,y);
      if(n>.2)g.axis={x:x/n,y:y/n};
    }
    // the rows of the line, in the order the regiments stand now; more than the front holds go in a
    // second row, the levies first
    function rows(g,foot,front){
      for(const id of g.row.keys())if(!g.ids.has(id))g.row.delete(id);
      let width=0;for(const r of foot)width+=r.slots.width+CFG.GAP_U;
      const value=r=>(r.levy?0:1)+r.quality*.2+(r.brace>=.5?.3:0);
      if(foot.some(r=>!g.row.has(r.id))||g.rowN!==foot.length){
        g.rowN=foot.length;let w=0;
        for(const r of foot.slice().sort((a,b)=>value(b)-value(a)||(a.serial-b.serial))){w+=r.slots.width+CFG.GAP_U;g.row.set(r.id,w>front+.5&&width>front?1:0)}
      }
      return[0,1].map(k=>foot.filter(r=>g.row.get(r.id)===k).sort((a,b)=>lat(g,cx(a),cy(a))-lat(g,cx(b),cy(b))||a.serial-b.serial));
    }
    // places of a row centred on lateral `mid`, at `depth` along the axis; returns its width
    function seatRow(g,row,mid,depth){
      let w=-CFG.GAP_U;for(const r of row)w+=r.slots.width+CFG.GAP_U;
      let u=mid-w/2;
      for(const r of row){const p=u+r.slots.width/2;u+=r.slots.width+CFG.GAP_U;g.seats.set(r.id,{x:-g.axis.y*p+g.axis.x*depth,y:g.axis.x*p+g.axis.y*depth})}
      return w;
    }
    const heading=g=>Math.atan2(g.axis.y,g.axis.x);
    const post=(g,id,run=false)=>{const s=g.seats.get(id);return s?{x:s.x,y:s.y,h:heading(g),run}:null};

    // the horse keeps up with the line: at a trot when it is behind
    // where the line stands while its bows shoot first: nearer when the weather shortens them. Nearer than
    // CLOSE_U it is a melee: then they cannot shoot first.
    const fireAt=()=>CFG.FIRE_U-(BOW_U-ai.range()),canFire=()=>fireAt()>=CFG.CLOSE_U;
    const trot=(g,r)=>{const s=g.seats.get(r.id);return post(g,r.id,!!s&&hyp(s.x-cx(r),s.y-cy(r))>6)};

    // bows: they stop and shoot as soon as something is in reach; else they follow the line
    function bowsFollow(g,bows,foes,line,stance='defensive'){
      const c=centre(line);
      for(const r of bows){
        const reach=ai.range(r)-1;
        if(foes.some(k=>hyp(k.x-cx(r),k.y-cy(r))<=reach)){order(g,r,{stance,post:null,mark:null});continue}
        order(g,r,{stance,mark:null,post:post(g,r.id)||(c?{x:c.x-g.axis.x*CFG.BOWS_U,y:c.y-g.axis.y*CFG.BOWS_U,h:heading(g)}:null)});
      }
    }
    // the horse's place: outside the end(s) of the line and behind it
    function horsePlaces(g,horse,line,width,hand){
      if(!horse.length)return;
      const c=centre(line),L=lat(g,c.x,c.y),A=along(g,c.x,c.y);
      const sorted=horse.slice().sort((a,b)=>lat(g,cx(a),cy(a))-lat(g,cx(b),cy(b))||a.serial-b.serial);
      sorted.forEach((r,i)=>{
        const s=hand||(horse.length===1?(lat(g,cx(r),cy(r))>=L?1:-1):i<horse.length/2?-1:1);
        const k=hand?(hand<0?i:horse.length-1-i):s<0?i:horse.length-1-i,out=width/2+CFG.HORSE_OUT_U+k*(r.slots.width+1.5),d=A-CFG.HORSE_BACK_U;
        const u=L+s*out;g.seats.set(r.id,{x:-g.axis.y*u+g.axis.x*d,y:g.axis.x*u+g.axis.y*d});
      });
    }

    // ---- striking: whoever is free takes what is pinned, in the flank -----------------------------
    // strength of ours already on each enemy: marked at it, or fighting it
    function loads(g){
      const m=new Map();
      for(const r of engine.regiments){
        if(r.side!==g.side||!live(r))continue;
        const a=ai.records.get(r.id),t=r.engagedCount?null:a?.markId;
        if(t!=null)m.set(t,(m.get(t)||0)+ai.worth(r));
        for(const o of r.cnt.keys())m.set(o.id,(m.get(o.id)||0)+ai.worth(r)/r.cnt.size);
      }
      return m;
    }
    const BUSY=new Set(['ride','break','retire','regroup','breath','clash','charge']);
    function strike(g,horse,foes,load){
      // our people who are fighting: the enemy's horse near them is about to do to us what we do to him
      const prey=[];for(const r of engine.regiments)if(r.side===g.side&&live(r)&&r.engagedCount>0)prey.push({x:cx(r),y:cy(r)});
      for(const r of horse){
        const a=ai.records.get(r.id);
        if(r.engagedCount||a&&BUSY.has(a.phase))continue;     // the unit's own cycle is at work
        const kept=g.given.get(r.id),keep=kept&&time<kept.until&&a?.markId===kept.id?kept.id:null;
        let best=null,bs=.32,flank=false;
        for(const k of foes){
          const d=hyp(k.x-cx(r),k.y-cy(r));if(d>CFG.STRIKE_U)continue;
          const pinned=k.pinT>=CFG.PIN_S,pike=k.brace>=.5&&k.morale>.35;
          let s;
          if(pinned)s=k.cls==='cavalry'?1.1:pike?1.3:1.5;                     // held by the foot: flank or rear
          else if(k.cls==='archer')s=1.2;                                      // bows nobody covers
          else if(k.levy||k.morale<=.5)s=pike?.3:1.1;                          // they break before the horses arrive
          else if(k.cls==='cavalry')s=prey.some(p=>hyp(p.x-k.x,p.y-k.y)<CFG.GUARD_U)?1.35:g.mission.type==='hold'||g.state==='receive'||k.charging!=null?.8:.5; // keep theirs off our line
          else continue;
          // pikes standing beside it: not into their arms
          if(!pinned&&foes.some(p=>p!==k&&p.brace>=.5&&!p.engaged&&hyp(p.x-k.x,p.y-k.y)<6))s*=.45;
          s*=1.4-.7*k.morale;if((load.get(k.id)||0)>k.worth*2.2)s*=.6;
          if(a&&a.markId===k.id)s*=keep===k.id?5:1.4;
          s/=1+d/18;
          if(s>bs){bs=s;best=k;flank=pinned}
        }
        if(g.owner!=='player'&&(!best||bs<.6&&!best.engaged)){
          // nobody worth a charge: after those who run
          let run=null,rd=CFG.CHASE_U;for(const k of g.fled||[]){const d=hyp(k.x-cx(r),k.y-cy(r))-(a?.markId===k.id?4:0);if(d<rd&&(load.get(k.id)||0)-(a?.markId===k.id?ai.worth(r):0)<k.worth*1.5){rd=d;run=k}}
          if(run){if(a?.markId!==run.id){say(g,r.id+' insegue '+run.id);load.set(run.id,(load.get(run.id)||0)+ai.worth(r))}order(g,r,{stance:'aggressive',post:null,mark:run.id,run:true});continue}
        }
        if(best){
          if(!a||a.markId!==best.id){g.given.set(r.id,{id:best.id,until:time+CFG.COMMIT_S});say(g,r.id+' colpisce '+best.id+(flank?' sul fianco':''));load.set(best.id,(load.get(best.id)||0)+ai.worth(r))}
          order(g,r,{stance:'aggressive',post:null,mark:best.id,flank});
        }else order(g,r,{stance:'hold',mark:null,post:trot(g,r)});
      }
    }
    // foot with nobody in front: the enemy fighting a neighbour, taken in the flank
    function help(g,r,foes,load){
      let near=Infinity;for(const k of foes)if(!k.engaged&&!bowish(k.cls))near=Math.min(near,gap(r,k));
      const mark=ai.records.get(r.id)?.markId;let best=null,bs=0;
      for(const k of foes){
        if(k.pinT<CFG.PIN_S)continue;const d=gap(r,k);if(d>CFG.HELP_U||d>near+3)continue;
        const s=(sideOf(k,cx(r),cy(r))==='front'?1:1.6)*(1.4-.7*k.morale)/(1+d/6)*((load.get(k.id)||0)-(mark===k.id?ai.worth(r):0)>k.worth*2?.5:1)*(mark===k.id?1.5:1);
        if(s>bs){bs=s;best=k}
      }
      return best;
    }

    // ---- missions -----------------------------------------------------------------------------
    // most of them have lost heart: no time to lose
    const shaken=foes=>{let n=0,m=0;for(const k of foes){n+=k.alive;m+=k.alive*k.morale}return n>0&&m/n<.65};
    const breath=list=>{const max=root.ConquerFormation?.FATIGUE?.MAX||150;let e=0;for(const r of list)e+=r.energy/max;return e/list.length};
    const TELL={receive:'riceve l\'attacco a piè fermo',dress:'si allinea fuori tiro',advance:'avanza insieme',clash:'attacca'};
    function enter(g,state){if(g.state!==state){g.state=state;g.since=time;g.firstAt=0;if(TELL[state])say(g,TELL[state])}}
    function assault(g,m){
      const all=intel.known(g.side).filter(k=>!k.routed),line=m.line,M=g.mission;g.fled=intel.known(g.side).filter(k=>k.routed);
      const aimed=M.target!=null?intel.get(g.side,M.target):null;
      if(M.target!=null&&(!aimed||aimed.routed)&&g.owner==='player'){
        // the enemy he pointed at breaks: the order is carried out; the nearest of them runs after him
        const t=engine.get(M.target);let b=null,bd=CFG.CHASE_U;
        if(aimed&&t)for(const r of m.horse.length?m.horse:line){const d=hyp(cx(r)-aimed.x,cy(r)-aimed.y);if(!r.engagedCount&&!bowish(r.unitClass)&&d<bd){bd=d;b=r}}
        dissolve(g.id);if(b)ai.attack([b.id],t.id);return;
      }
      if(aimed)g.at={x:aimed.x,y:aimed.y};
      let foes=all.filter(k=>hyp(k.x-g.at.x,k.y-g.at.y)<=CFG.LOCAL_U);
      const c=centre(line);
      if(!foes.length&&all.length){
        // nobody left there: the nearest enemies are next
        let b=null,bd=Infinity;for(const k of all){const d=hyp(k.x-c.x,k.y-c.y);if(d<bd){bd=d;b=k}}
        g.at={x:b.x,y:b.y};foes=all.filter(k=>hyp(k.x-g.at.x,k.y-g.at.y)<=CFG.LOCAL_U);enter(g,'march');
      }
      if(foes.length&&!aimed){let n=0,x=0,y=0;for(const k of foes){x+=k.x*k.alive;y+=k.y*k.alive;n+=k.alive}g.at.x+=(x/n-g.at.x)*.3;g.at.y+=(y/n-g.at.y)*.3}
      if(g.state!=='clash')turnTo(g,c,g.at,g.state==='advance'?.15:.4);
      if(!g.axis)g.axis={x:Math.cos(line[0].h),y:Math.sin(line[0].h)};
      // nearest enemies (also outside the point attacked) to our line, front to front
      let near=Infinity,front=Infinity;
      for(const k of all)for(const r of line)near=Math.min(near,gap(r,k));
      for(const k of foes)front=Math.min(front,along(g,k.x,k.y)-k.d/2);
      if(front===Infinity)front=along(g,g.at.x,g.at.y);
      let lead=-Infinity,tail=Infinity;for(const r of line){const f=along(g,r.ax,r.ay);lead=Math.max(lead,f);tail=Math.min(tail,f)}
      const touched=line.some(r=>r.engagedCount>0),attacked=all.some(k=>k.charging!=null&&g.ids.has(k.charging));
      if(g.state!=='clash'&&(touched||attacked&&near<9||near<=3.5))enter(g,'clash');
      // they come at us: stand, let them tire themselves, take them on our front and their flank
      if(g.state!=='clash'&&!M.now&&line===m.foot){
        let all_=0,come=0;for(const k of foes)if(!bowish(k.cls)){all_+=k.worth;if(-(k.vx*g.axis.x+k.vy*g.axis.y)>CFG.COMING_V||k.charging!=null)come+=k.worth}
        const near_=front-lead<CFG.STANDOFF_U+10;
        if(g.state!=='receive'&&near_&&all_>0&&come>=all_*CFG.COMING){enter(g,'receive');g.stand={x:c.x,y:c.y}}
        else if(g.state==='receive'&&come<all_*CFG.COMING*.5&&time-g.since>3)enter(g,front-lead<CFG.CLOSE_U+2?'clash':'dress');
        if(g.state==='receive'){stand(g,m,g.stand,all,foes);return}
      }
      if(g.state==='march'&&(M.now||front-lead<=CFG.STANDOFF_U+3))enter(g,M.now?'advance':'dress');
      const mid=lat(g,g.at.x,g.at.y),here=lat(g,c.x,c.y);
      const [r0,r1]=rows(g,line,M.front||1e9);
      const seat=(depth,u,bows=CFG.BOWS_U)=>{const w=seatRow(g,r0,u,depth);if(r1.length)seatRow(g,r1,u,depth-CFG.ROW_U);if(line!==m.bows)seatRow(g,m.bows,u,depth-bows-(r1.length&&bows===CFG.BOWS_U?2:0));if(line!==m.horse)horsePlaces(g,m.horse,line,w,M.hand||0);return w};
      if(g.state==='march'||g.state==='dress'){
        const fire=M.fire&&g.state==='dress',fireU=Math.max(CFG.CLOSE_U,fireAt());
        // (never a step back to keep the distance: it dresses where it stands)
        seat(Math.max(front-(fire?fireU:CFG.STANDOFF_U),Math.min(lead,front-CFG.CLOSE_U)),mid,fire?CFG.FIRE_BOWS_U:CFG.BOWS_U);
        for(const r of line)order(g,r,{stance:'defensive',mark:null,post:post(g,r.id)});
        if(line!==m.bows)bowsFollow(g,m.bows,foes,line);
        if(line!==m.horse){
          // shooting first: the horse meets whoever comes for the bows
          const come=fire?all.filter(k=>k.charging!=null||k.pinT>=CFG.PIN_S):[];
          if(come.length)strike(g,m.horse,come,loads(g));else for(const r of m.horse)order(g,r,{stance:'hold',mark:null,post:trot(g,r)});
        }
        if(g.state==='dress'){
          const t=time-g.since;let ready=0;for(const r of line){const s=g.seats.get(r.id);if(hyp(s.x-r.ax,s.y-r.ay)<=CFG.DRESS_U)ready++}
          if((ready>=line.length*.8||t>CFG.DRESS_S)&&(breath(line)>=(shaken(foes)?.6:CFG.BREATH)||t>CFG.DRESS_S+CFG.BREATH_S)&&!(M.fire&&t<(M.fire===true?25:M.fire)))enter(g,'advance');
        }
        return;
      }
      if(g.state==='advance'){
        seat(front-CFG.CLOSE_U+1,mid*.6+here*.4);
        for(const r of line)order(g,r,{stance:'defensive',mark:null,post:post(g,r.id)});
        if(line!==m.bows)bowsFollow(g,m.bows,foes,line);
        if(line!==m.horse)strike(g,m.horse,foes.filter(k=>k.pinT>=CFG.PIN_S||k.cls==='cavalry'&&k.charging!=null),loads(g));
        if(front-lead<=CFG.CLOSE_U+3||time-g.since>30){if(!g.firstAt)g.firstAt=time;if(time-g.firstAt>CFG.WAIT_S||lead-tail<2.5&&(M.now||breath(line)>=CFG.BREATH-.07))enter(g,'clash')}
        else g.firstAt=0;
        return;
      }
      // the player's group takes the enemy he pointed at, and whoever comes at it meanwhile: no others
      if(g.owner==='player'){const his=all.filter(k=>k.id===M.target||k.charging!=null&&g.ids.has(k.charging));clash(g,m,his,his)}
      else clash(g,m,foes.length?foes:all,all);
    }
    // everyone goes in: each enemy facing the line gets somebody, then the spare ones go for a flank
    function clash(g,m,foes,all){
      const load=loads(g),line=m.line,free=[],c=centre(line);
      if(line!==m.bows)seatRow(g,m.bows,lat(g,c.x,c.y),along(g,c.x,c.y)-CFG.BOWS_U);
      if(line!==m.horse)horsePlaces(g,m.horse,line,line.reduce((n,r)=>n+r.slots.width+CFG.GAP_U,0),g.mission.hand||0);
      if(line===m.horse){strike(g,line,all,load);return}
      if(line===m.bows){for(const r of line)order(g,r,{stance:'aggressive',post:null,mark:null});if(!all.length)enter(g,'march');return}
      for(const r of line)if(!r.engagedCount&&!r.charging)free.push(r);
      const pairs=[];
      for(const r of free){
        const mark=ai.records.get(r.id)?.markId,kept=g.given.get(r.id),keep=kept&&time<kept.until&&mark===kept.id;
        if(mark!=null)load.set(mark,Math.max(0,(load.get(mark)||0)-ai.worth(r)));
        for(const k of foes){
          if(k.cls==='horseArcher')continue;
          const d=gap(r,k),side=sideOf(k,cx(r),cy(r)),pinned=k.pinT>=CFG.PIN_S;
          let s=(1.4-.6*k.morale)/(1+d/7);
          if(pinned&&side!=='front')s*=1.6;
          if(g.mission.target===k.id)s*=1.8;
          if(k.cls==='cavalry')s*=r.brace>=.5?1:.6;
          if(mark===k.id)s*=keep?5:1.4;
          pairs.push({r,k,s,pinned,side});
        }
      }
      // greedy, best pair first; an enemy with enough on it is worth less than half
      const done=new Set();
      while(done.size<free.length&&pairs.length){
        let b=null,bs=-1;
        for(const p of pairs){if(done.has(p.r))continue;const l=load.get(p.k.id)||0,s=p.s*(l>p.k.worth*CFG.LOAD?.4:l>p.k.worth*.6?.75:1);if(s>bs){bs=s;b=p}}
        if(!b)break;
        done.add(b.r);if(ai.records.get(b.r.id)?.markId!==b.k.id)g.given.set(b.r.id,{id:b.k.id,until:time+CFG.COMMIT_S});load.set(b.k.id,(load.get(b.k.id)||0)+ai.worth(b.r));
        order(g,b.r,{stance:'aggressive',post:null,mark:b.k.id,flank:b.pinned&&(b.side!=='front'||(load.get(b.k.id)||0)>b.k.worth*1.5)});
      }
      for(const r of line)if(r.engagedCount)order(g,r,{stance:'aggressive',post:null});
      bowsFollow(g,m.bows,all,line);
      strike(g,m.horse,all,load);
      // it is over here: form again for what is left
      if(g.owner!=='player'&&!line.some(r=>r.engagedCount||r.charging)&&all.length&&all.every(k=>line.every(r=>gap(r,k)>CFG.STANDOFF_U-4)))enter(g,'march');
    }
    function hold(g,m){
      if(!g.axis)g.axis={x:Math.cos(m.line[0].h),y:Math.sin(m.line[0].h)};
      if(!g.at)g.at=centre(m.line);
      const all=intel.known(g.side).filter(k=>!k.routed);
      g.state='hold';stand(g,m,g.at,all,all.filter(k=>hyp(k.x-g.at.x,k.y-g.at.y)<=CFG.STRIKE_U));
    }
    // the line stands at `at`; whoever has nobody in front takes a neighbour's enemy in the flank
    function stand(g,m,at,all,near){
      const line=m.line,load=loads(g);
      const [r0,r1]=rows(g,line,g.mission.front||1e9),A=along(g,at.x,at.y),L=lat(g,at.x,at.y);
      const w=seatRow(g,r0,L,A);if(r1.length)seatRow(g,r1,L,A-CFG.ROW_U);
      if(line!==m.bows)seatRow(g,m.bows,L,A-CFG.BOWS_U);
      if(line!==m.horse)horsePlaces(g,m.horse,line,Math.max(w,8),g.mission.hand||0);
      if(line===m.bows)bowsFollow(g,line,all,line);
      else for(const r of line){
        if(r.engagedCount||r.charging){order(g,r,{stance:'defensive',post:null});continue}
        const k=line===m.horse?null:help(g,r,all,load);
        if(k){
          if(ai.records.get(r.id)?.markId!==k.id){say(g,r.id+' prende '+k.id+' sul fianco');load.set(k.id,(load.get(k.id)||0)+ai.worth(r))}
          order(g,r,{stance:'defensive',post:null,mark:k.id,flank:true});continue;
        }
        // somebody is upon it: its place in the line can wait, the unit meets him
        order(g,r,{stance:'defensive',mark:null,post:all.some(e=>!bowish(e.cls)&&gap(r,e)<7)?null:post(g,r.id)});
      }
      if(line!==m.bows)bowsFollow(g,m.bows,all,line);
      if(line!==m.horse)strike(g,m.horse,near,load);
    }
    function reserve(g,m){
      if(!g.axis)g.axis={x:Math.cos(m.line[0].h),y:Math.sin(m.line[0].h)};
      const list=m.foot.concat(m.horse,m.bows).sort((a,b)=>lat(g,cx(a),cy(a))-lat(g,cx(b),cy(b))||a.serial-b.serial);
      if(!g.at)g.at=centre(list);
      seatRow(g,list,lat(g,g.at.x,g.at.y),along(g,g.at.x,g.at.y));
      for(const r of list)order(g,r,{stance:'hold',mark:null,post:trot(g,r)});
      g.state='reserve';
    }
    function think(g){
      const m=members(g);if(!m.line.length){if(!g.ids.size)groups.delete(g.id);return}
      if(g.mission.type==='assault'){if(!g.at)g.at=g.mission.at?{...g.mission.at}:centre(m.line);assault(g,m)}
      else if(g.mission.type==='hold')hold(g,m);else reserve(g,m);
    }
    function tick(dt){
      if(!(dt>0))return;time+=dt;
      for(const g of [...groups.values()]){
        if(time<g.nextT)continue;g.nextT=time+CFG.THINK_S;
        intel.look(g.side,time);
        think(g);
      }
    }
    // regiments the player takes back one by one (a new order)
    function release(ids){const s=new Set(Array.isArray(ids)?ids:[ids]);for(const g of [...groups.values()])if(g.owner==='player'){for(const id of [...g.ids])if(s.has(id))leave(g,id);if(!g.ids.size)groups.delete(g.id)}}
    // The player sends several regiments at one enemy: they attack it as a group. 0 = nobody can.
    function attack(ids,targetId){
      const t=engine.get(targetId);if(!t)return 0;
      const list=ids.map(id=>engine.get(id)).filter(r=>live(r)&&r.side!==t.side);if(!list.length)return 0;
      const side=list[0].side;release(ids);intel.look(side,time);
      if(!intel.get(side,targetId))return 0;
      for(const r of list)ai.enlist(r.id);
      assign('player:'+(++serial),{side,owner:'player',ids:list.map(r=>r.id),mission:{type:'assault',target:targetId,at:{x:cx(t),y:cy(t)},now:true}});
      return list.length;
    }
    const info=g=>({id:g.id,side:g.side,owner:g.owner,mission:g.mission.type,target:g.mission.target??null,state:g.state,at:g.at&&{x:g.at.x,y:g.at.y},axis:g.axis&&{...g.axis},ids:[...g.ids]});
    return{CFG,intel,log,canFire,assign,dissolve,attack,release,tick,
      get:id=>{const g=groups.get(id);return g?info(g):null},list:side=>[...groups.values()].filter(g=>!side||g.side===side).map(info),
      clear(side){for(const g of [...groups.values()])if(g.side===side&&g.owner!=='player')dissolve(g.id)}};
  }

  const api={createGroups,createIntel,CFG,version:1};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root){root.ConquerBattleGroups=api;if(root.window&&root.window!==root)root.window.ConquerBattleGroups=api}
})(typeof globalThis!=='undefined'?globalThis:this);
