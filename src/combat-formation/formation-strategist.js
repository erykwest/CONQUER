// CONQUER — The opposing strategist (level 3 of the battle AI; classic script, no build, no DOM).
// The general with the doctrine 'auto' (formation-commander.js) has no fixed doctrine. It looks at what
// its side sees (formation-group.js createIntel: fog of war), writes down a few plans, plays each one
// forward against what the enemy may do, and gives the best one to its commanded groups as missions. It
// keeps looking: a plan is changed when another is clearly better, and a plan that goes worse than
// foreseen loses credit. It never reads an enemy it does not see, nor the player's orders.
//
// Plans: stand (receive them on our ground) · centre (everyone at their heart) · left / right (the mass
// and the horse on one end of their line, the rest holds them) · shoot (the bows first, the line ready
// behind them) · search (nobody in sight: march where they are believed to be).
//
// The forecast plays regiments, not men: one step a second, with the rates measured in the engine and the
// rules (RATE; qa/battle-ai-arena.cjs is the check). Deterministic: no Math.random, no clock. The work is
// spread over the ticks (ROUND_S), so thinking never costs a slow frame.
(function(root){
  'use strict';
  const CFG=Object.freeze({
    THINK_S:4,           // a new look at the plans this often
    ROUND_S:3,           // …spread over this long: he makes up his mind while the armies move
    KEEP_S:12,           // a plan is kept at least this long, unless something happens
    MARGIN:.08,          // another plan must be this much better (share of an army)
    HORIZON_S:75,        // how far the forecast goes
    CAUTION:.5,          // how much it minds a plan that is good only against one of his answers
    FRESH:.4,            // weight of the last look at a plan against the ones before
    PATIENCE_S:20,IMPATIENCE:.006, // standing with nothing happening costs this much a second after that long
    CHECK_S:10,TRUST:.5,TRUST_MAX:.2, // foreseen against real after this long: how much of the error stays on the plan
    MASS:.65,            // share of the foot in the strong wing of an oblique attack
    LOG:40
  });
  // Measured rates (15 men against 15, Node, real rules): a front melee wears out breath, not men; two on
  // one break a regiment in twenty seconds; horse in the flank breaks it at once; twelve bows take a man
  // every seven seconds.
  const RATE=Object.freeze({
    WALK:.8,RIDE:2.2,CHARGE_U:6,
    TIRE_MARCH:1.7,TIRE_FIGHT:9,REST:20,
    MEN:.03,MEN_ODDS:.25,HEART:.008,HEART_ODDS:.037,HEART_SPENT:.012,
    HIT:.25,SIDE_FLANK:2,SIDE_REAR:3,HORSE:2,PIKE_BACK:.2,
    BOW:.011,BOW_HEART:.0005,XBOW:.004,       // a second and a shooting man
    ROUT:.12,ROUT_NEAR:.15,ROUT_U:14,AGAIN_S:9
  });
  const bowish=c=>c==='archer'||c==='horseArcher';
  const VALUE={cavalry:2.5,infantry:1,archer:1,horseArcher:1.5};

  // ---- the forecast ---------------------------------------------------------------------------
  // units: {own,x,y,h,w,d,men,men0,q,heart,breath,cls,brace,levy,reach,xbow,role,go}
  //   role  'hold' · 'attack' · 'shoot' (bows) · 'cover' (the line in front of the bows that shoot) ·
  //         'strike' (horse: a pinned enemy, bows, whoever is weak) · 'guard' (horse: a pinned enemy, and
  //         theirs when it comes close)
  //   go    seconds before an attack closes in
  // Returns {end, at}: the difference between the two armies (our share left less theirs) at the end
  // and after CHECK_S.
  const COVER_U=8,LOOK_S=3;
  function forecast(units,o){const go=begin(units,o);let r=null;while(!r)r=go(1000);return r}
  // the same in pieces: go(steps) returns null until the forecast is over
  function begin(units,o={}){
    const n=units.length,U=units.map(u=>({...u,k:0,foe:null,on:0,wait:0,out:false,hit:null,near:null,pick:null,pv:-1})),dist=(a,b)=>{const x=a.x-b.x,y=a.y-b.y;return Math.sqrt(x*x+y*y)};
    U.forEach((u,i)=>{u.k=i});
    const touch=(a,b)=>(a.d+b.d)/2+1.2,power=u=>u.men*u.q*(u.cls==='cavalry'?1.6:bowish(u.cls)?.5:1)*(.4+.6*u.heart)*(u.breath>75?1:u.breath>37?.9:u.breath>0?.75:.5);
    let v0=0,v1=0;for(const u of U){const v=u.men0*(VALUE[u.cls]||1);if(u.own)v0+=v;else v1+=v}
    const score=()=>{let a=0,b=0;for(const u of U){const v=u.men*(VALUE[u.cls]||1)*(u.out?.25:.6+.4*u.heart);if(u.own)a+=v;else b+=v}return a/v0-b/v1};
    const sideOf=(t,a)=>{const dx=a.x-t.x,dy=a.y-t.y,c=Math.cos(t.h),s=Math.sin(t.h),f=(dx*c+dy*s)/(t.d/2+.3),l=Math.abs(-dx*s+dy*c)/(t.w/2+.3);return Math.abs(f)>=l?(f>=0?'front':'rear'):'flank'};
    let at=null,busy=false;const load=new Array(n).fill(0),heart=new Float64Array(n),men=new Float64Array(n);
    let t=0,over=false;const T=o.horizon||CFG.HORIZON_S;
    return steps=>{for(let c=0;c<steps&&!over&&t<T;c++,t++){
      for(let i=0;i<n;i++){load[i]=0;heart[i]=0;men[i]=0}
      let fight=false;busy=false;
      // who goes where
      for(let i=0;i<n;i++){
        const u=U[i];if(u.out||u.men<=0)continue;
        if(u.foe&&(u.foe.out||u.foe.men<=0)){u.foe=null;u.hit=null}
        if(u.foe&&dist(u,u.foe)<=touch(u,u.foe)+.6)continue;      // fighting
        // it looks round every few seconds (or when what it was looking at is gone)
        let near=u.near,pick=u.pick,pv=u.pv,nd=near?dist(u,near):1e9;
        if((t+i)%LOOK_S===0||!near||near.out||near.men<=0||pick&&(pick.out||pick.men<=0)){near=null;nd=1e9;pick=null;pv=-1;for(let j=0;j<n;j++){
          const e=U[j];if(e.own===u.own||e.out||e.men<=0)continue;
          const d=dist(u,e);if(d<nd){nd=d;near=e}
          if(u.role==='strike'||u.role==='guard'){
            const pinned=e.foe&&dist(e,e.foe)<=touch(e,e.foe)+.5,s=(pinned?e.cls==='cavalry'?1:1.6:u.role==='guard'?(e.cls==='cavalry'&&(e.foe||d<16)||e.cls==='archer'&&d<20?1:0):e.cls==='archer'?1.2:e.cls==='cavalry'?.7:e.levy?.9:0)/(1+d/18);
            if(s>pv){pv=s;pick=e}
          }else{const s=(1.4-.6*e.heart)/(1+d/8)/(1+Math.max(0,e.on-1)*.6)*(e.cls==='horseArcher'?.2:1);if(s>pv){pv=s;pick=e}}
        }u.near=near;u.pick=pick;u.pv=pv}
        if(!near)continue;
        const shoots=bowish(u.cls);
        if(shoots){
          // in reach it shoots; attacking or shooting first it goes and gets in reach
          if(nd<=u.reach){busy=true;const j=near.k,k=u.men*(u.cls==='horseArcher'?.7:1);men[j]+=k*(u.xbow?RATE.XBOW:RATE.BOW);heart[j]+=k*RATE.BOW_HEART;u.breath=Math.min(150,u.breath+RATE.REST)}
          else if(u.role!=='hold'&&!(u.role==='shoot'&&u.xbow))step(u,near,RATE.WALK,u.reach-.5);
          continue;
        }
        if(u.wait>0){busy=true;u.wait--;u.breath=Math.min(150,u.breath+RATE.REST);continue}
        const go=t>=(u.go||0);let to=null,speed=RATE.WALK;
        if(u.role==='strike'||u.role==='guard'){if(pick&&pv>.35){to=pick;speed=RATE.RIDE}}
        else if((u.role==='attack'||u.role==='cover')&&go)to=u.foe||pick;
        else if(u.role==='cover'&&!u.foe&&nd>touch(u,near)+COVER_U){step(u,near,speed,touch(u,near)+COVER_U);continue}
        else if(nd<=touch(u,near)+(near.foe?8:4)&&near.cls!=='cavalry')to=near;     // it meets who comes close, helps a neighbour
        if(!to){u.breath=Math.min(150,u.breath+RATE.REST);continue}
        if(u.foe!==to){u.foe=to;u.hit=null}
        const d=dist(u,to);if(d<touch(u,to)+RATE.CHARGE_U&&u.cls!=='cavalry')speed=2;
        step(u,to,speed,touch(u,to));
      }
      for(const u of U){u.on=0;u.pinned=!!u.foe&&!u.foe.out&&dist(u,u.foe)<=touch(u,u.foe)+.6}
      // impacts and melee
      for(let i=0;i<n;i++){
        const u=U[i],e=u.foe;if(!e||u.out||e.out||u.men<=0||dist(u,e)>touch(u,e)+.6)continue;
        fight=true;e.on++;const j=e.k;
        if(!e.foe&&!bowish(e.cls)){e.foe=u;e.hit=u}
        if(u.hit!==e){
          // who is free turns to meet the blow (formation-ai.js meetThreat); who is fighting cannot
          u.hit=e;const horse=u.cls==='cavalry',side=e.foe===u||!e.pinned?'front':sideOf(e,u);
          if(u.breath>37){
            if(horse&&side==='front'&&e.brace>=.5&&e.heart>.35){heart[i]+=RATE.PIKE_BACK;men[i]+=1;u.wait=RATE.AGAIN_S;back(u,e);continue}
            if(horse||side!=='front')heart[j]+=RATE.HIT*(side==='rear'?RATE.SIDE_REAR:side==='flank'?RATE.SIDE_FLANK:1)*(horse?RATE.HORSE:1)*(horse&&(e.levy||e.heart<=.5)&&side==='front'?1.5:1);
          }
        }
        load[j]+=power(u)*(e.foe===u?1:1.35);
        if(u.cls==='cavalry'&&e.cls!=='cavalry'&&e.foe!==u){u.wait=RATE.AGAIN_S;u.hit=null;back(u,e)}   // in, and out again
      }
      for(let i=0;i<n;i++){
        const u=U[i];if(u.out||u.men<=0)continue;
        if(load[i]>0){
          const p=Math.max(1,power(u)),r=load[i]/p,more=Math.max(0,r-1);
          men[i]+=(RATE.MEN*Math.min(1.5,r)+RATE.MEN_ODDS*Math.min(2,more))*Math.min(2,load[i]/15);
          heart[i]+=RATE.HEART*Math.min(1.5,r)+RATE.HEART_ODDS*Math.min(3,more)+(u.breath>0?0:RATE.HEART_SPENT);
          u.breath=Math.max(0,u.breath-RATE.TIRE_FIGHT);
        }
        if(men[i])u.men=Math.max(0,u.men-men[i]);
        if(heart[i]){u.heart=Math.max(0,u.heart-heart[i])}else if(u.heart<1)u.heart=Math.min(1,u.heart+.006);
      }
      for(const u of U)if(!u.out&&u.men>0&&u.heart<=RATE.ROUT){
        u.out=true;for(const m of U)if(m!==u&&m.own===u.own&&!m.out){const d=dist(m,u);if(d<RATE.ROUT_U)m.heart=Math.max(0,m.heart-RATE.ROUT_NEAR*(1-d/RATE.ROUT_U))}
      }
      if(t+1===CFG.CHECK_S)at=score();
      // nobody moves, fights or shoots any more: it stays like this
      if(!busy&&!fight)over=true;
    }
    if(!over&&t<T)return null;const end=score();return{end,at:at??end}};
    function step(u,to,v,stop){const dx=to.x-u.x,dy=to.y-u.y,d=Math.sqrt(dx*dx+dy*dy)||1,m=Math.min(v,Math.max(0,d-stop));if(m<=0)return;busy=true;u.x+=dx/d*m;u.y+=dy/d*m;u.h=Math.atan2(dy,dx);u.breath=Math.max(0,u.breath-RATE.TIRE_MARCH*(u.cls==='cavalry'?.4:1)*(v>1?2:1))}
    function back(u,e){const dx=u.x-e.x,dy=u.y-e.y,d=Math.hypot(dx,dy)||1;u.x+=dx/d*9;u.y+=dy/d*9;u.foe=null}
  }

  function createStrategist(engine,ai,groups){
    const intel=groups.intel,sides=new Map(),log=[];let time=0;
    const say=(side,text)=>{log.push({t:Math.round(time*10)/10,side,text});if(log.length>CFG.LOG)log.shift()};
    const cx=r=>r.centreX(),cy=r=>r.centreY();
    const LABEL={stand:'aspetta il nemico',centre:'attacco al centro',left:'attacco obliquo a sinistra',right:'attacco obliquo a destra',shoot:'prima gli archi',search:'cerca il nemico'};
    const of=side=>{let s=sides.get(side);if(!s)sides.set(side,s={side,plan:null,since:-1e9,nextT:0,jobs:null,values:{},mean:{},wasFighting:false,trust:{},check:null,idle:0,seen:'',aggr:.4,last:0,at:null});return s};
    function reset(side){sides.delete(side)}

    // ---- what it sees -----------------------------------------------------------------------
    function picture(side,own,axis){
      const foes=intel.known(side).filter(k=>!k.routed),units=[];
      let c={x:0,y:0},e={x:0,y:0},n=0,m=0;
      for(const r of own){
        const x=cx(r),y=cy(r);c.x+=x*r.alive;c.y+=y*r.alive;n+=r.alive;
        units.push({own:true,id:r.id,x,y,h:r.h,w:r.slots.width,d:r.slots.depth,men:r.alive,men0:r.men0,q:r.quality||1,heart:r.morale,breath:r.energy,cls:r.unitClass,brace:r.brace,levy:r.levy,reach:bowish(r.unitClass)?ai.range(r)-.5:0,xbow:bowish(r.unitClass)&&ai.range(r)<ai.range()-3&&r.unitClass==='archer'});
      }
      for(const k of foes){
        e.x+=k.x*k.alive;e.y+=k.y*k.alive;m+=k.alive;
        // the quality of an enemy is what it shows in worth(); his bows are taken for bows
        const base=k.alive*(k.cls==='cavalry'?1.6:1)*(.4+.6*k.morale);
        units.push({own:false,id:k.id,x:k.x,y:k.y,h:k.h,w:k.w,d:k.d,men:k.alive,men0:k.men0,q:base>0?Math.max(.4,Math.min(2,k.worth/base)):1,heart:k.morale,breath:k.energy,cls:k.cls,brace:k.brace,levy:k.levy,reach:k.cls==='archer'?ai.range()-.5:k.cls==='horseArcher'?Math.max(1,ai.range()-5.5):0,xbow:false});
      }
      c={x:c.x/n,y:c.y/n};e=m?{x:e.x/m,y:e.y/m}:null;
      return{side,own,foes,units,axis,c,e};
    }
    const lat=(a,x,y)=>-a.y*x+a.x*y,along=(a,x,y)=>a.x*x+a.y*y;
    // front to front, and how fast they close in (share of their foot and horse that comes at us)
    function posture(p,s){
      let front=-1e9,line=1e9,come=0,all=0;
      for(const u of p.units)if(!bowish(u.cls)){const f=along(p.axis,u.x,u.y);if(u.own)front=Math.max(front,f);else line=Math.min(line,f)}
      for(const k of p.foes)if(!bowish(k.cls)){all+=k.worth;if(-(k.vx*p.axis.x+k.vy*p.axis.y)>.3||k.charging!=null)come+=k.worth}
      const a=all>0?come/all:0;s.aggr+=(Math.max(.1,Math.min(.9,a))-s.aggr)*.35;
      return{gap:line-front,coming:a};
    }

    // ---- plans ------------------------------------------------------------------------------
    // a plan: {name, parts:[{key,ids,mission}], role(u): what each of our regiments does in the forecast}
    function plans(p,s,fighting){
      const A=p.axis,out=[],ids=p.own.map(r=>r.id),h=p.e||p.c;
      const width=()=>{let a=1e9,b=-1e9;for(const u of p.units)if(!u.own&&!bowish(u.cls)){const l=lat(A,u.x,u.y);a=Math.min(a,l-u.w/2);b=Math.max(b,l+u.w/2)}return b>a?b-a:20};
      let own=0;for(const r of p.own)if(!bowish(r.unitClass)&&r.unitClass!=='cavalry')own+=r.slots.width+1;
      // the line is not longer than theirs needs: what is over it makes the second row, a reserve in place
      const front=Math.max(width()+6,own*.6);
      const horse=u=>u.cls==='cavalry';
      out.push({name:'stand',parts:[{key:'army',ids,mission:{type:'hold',at:s.plan==='stand'&&s.at?s.at:p.c,axis:A,front}}],role:u=>horse(u)?'guard':'hold'});
      out.push({name:'centre',parts:[{key:'army',ids,mission:{type:'assault',at:h,front,now:fighting}}],role:u=>horse(u)?'strike':'attack'});
      if(p.own.some(r=>bowish(r.unitClass))&&!fighting&&groups.canFire())
        out.push({name:'shoot',parts:[{key:'army',ids,mission:{type:'assault',at:h,front,fire:1e9}}],role:u=>horse(u)?'guard':bowish(u.cls)?'shoot':'cover'});
      const foot=p.own.filter(r=>!bowish(r.unitClass)&&r.unitClass!=='cavalry');
      if(foot.length>=3&&p.foes.length>=3&&!fighting){
        const L=p.foes.filter(k=>!bowish(k.cls)&&k.cls!=='cavalry').sort((a,b)=>lat(A,a.x,a.y)-lat(A,b.x,b.y));
        // our axis turned left is +lat: 'left' strikes the end of their line at our left
        if(L.length>=2)for(const [name,sign] of [['left',1],['right',-1]]){
          const end=sign>0?L[L.length-1]:L[0],rank=foot.slice().sort((a,b)=>sign*(lat(A,cx(b),cy(b))-lat(A,cx(a),cy(a)))||a.serial-b.serial);
          const k=Math.min(foot.length-1,Math.max(2,Math.round(foot.length*CFG.MASS))),mass=new Set(rank.slice(0,k).map(r=>r.id));
          for(const r of p.own)if(r.unitClass==='cavalry')mass.add(r.id);
          const bows=p.own.filter(r=>bowish(r.unitClass)).sort((a,b)=>sign*(lat(A,cx(b),cy(b))-lat(A,cx(a),cy(a)))||a.serial-b.serial);bows.slice(0,Math.ceil(bows.length/2)).forEach(r=>mass.add(r.id));
          const rest=ids.filter(id=>!mass.has(id)),rc=p.own.filter(r=>rest.includes(r.id));let x=0,y=0;for(const r of rc){x+=cx(r)/rc.length;y+=cy(r)/rc.length}
          let theirs=1e9;for(const f of L)theirs=Math.min(theirs,along(A,f.x,f.y)-f.d/2);
          // the rest stands out of bow shot in front of the others and holds them there
          const fwd=Math.max(0,theirs-groups.CFG.STANDOFF_U-along(A,x,y));
          out.push({name,parts:[{key:'mass',ids:[...mass],mission:{type:'assault',at:{x:end.x,y:end.y},hand:sign}},{key:'rest',ids:rest,mission:{type:'hold',at:{x:x+A.x*fwd,y:y+A.y*fwd},axis:A}}],
            role:u=>horse(u)?'strike':mass.has(u.id)?'attack':'hold'});
        }
      }
      return out;
    }
    const REPLIES=['hold','attack'];
    // each forecast is played three times, the enemy a little weaker, as he looks, a little stronger: a
    // battle turns on small things, a plan that wins by a hair is not a good plan
    const FOE=[.88,1,1.12],RUNS=REPLIES.length*FOE.length;
    // one of our plans against one of their answers, in the forecast
    function play(p,plan,reply,gap,foe){
      const units=p.units.map(u=>{
        const v={...u};
        if(u.own){
          const r=v.role=plan.role(u);v.go=r==='cover'?1e9:0;
          // dressed and rested before it closes: it does not arrive tired
          if(r==='attack'&&gap>groups.CFG.STANDOFF_U){v.breath=150}
        }else{v.q*=foe;v.role=reply==='attack'?u.cls==='cavalry'?'strike':'attack':u.cls==='cavalry'?'guard':'hold';v.go=0}
        return v;
      });
      return begin(units);
    }

    // ---- deciding -----------------------------------------------------------------------------
    // o: {axis, time, start, options:{patience, only}} · patience: seconds it stands with nothing
    // happening before it wants an attack (Infinity: a force that only defends) · only: one plan (tests)
    function think(side,own,o){
      time=o.time;intel.look(side,time);const s=of(side),opt=o.options||{},p=picture(side,own,o.axis);
      if(!p.foes.length){
        const ob=ai.objective?.(side);s.jobs=null;
        if(ob&&(opt.patience??1)!==Infinity)give(s,{name:'search',parts:[{key:'army',ids:own.map(r=>r.id),mission:{type:'assault',at:ob}}]},p);
        else give(s,{name:'stand',parts:[{key:'army',ids:own.map(r=>r.id),mission:{type:'hold',at:s.plan==='stand'&&s.at?s.at:p.c,axis:o.axis}}]},p);
        return;
      }
      const pos=posture(p,s),fighting=own.some(r=>r.engagedCount>0);
      // things that make it think again at once: contact, somebody breaks, somebody new appears
      const seen=(fighting?'F':'')+p.foes.length+'/'+own.length+(pos.coming>.4?'C':'');
      const event=seen!==s.seen;s.seen=seen;
      if(fighting||pos.coming>.25||shot(p))s.idle=0;else s.idle+=Math.max(0,time-s.last);s.last=time;
      if(s.check&&time>=s.check.t){
        const real=share(p)-s.check.from,err=real-s.check.gain;
        s.trust[s.check.plan]=Math.max(-CFG.TRUST_MAX,Math.min(CFG.TRUST_MAX,(s.trust[s.check.plan]||0)*(1-CFG.TRUST)+err*CFG.TRUST));s.check=null;
      }
      if(!s.jobs&&(event||time>=s.nextT)){
        s.nextT=time+CFG.THINK_S;
        const all=plans(p,s,fighting),some=all.filter(x=>x.name===opt.only),list=some.length?some:all;
        s.jobs={p,list,gap:pos.gap,i:0,res:list.map(()=>[]),event,fighting,now:share(p)};
        // until he has made up his mind the army stands where it is, or goes on looking for them
        if(!s.plan)give(s,list.find(x=>x.name==='stand')||list[0],p);
      }
      if(s.current)renew(s,p,fighting);
    }
    function shot(p){return p.own.some(r=>bowish(r.unitClass)&&ai.records.get(r.id)?.phase==='shoot')}
    const share=p=>{let a=0,a0=0,b=0,b0=0;for(const u of p.units){const v=VALUE[u.cls]||1;if(u.own){a+=u.men*v*(.6+.4*u.heart);a0+=u.men0*v}else{b+=u.men*v*(.6+.4*u.heart);b0+=u.men0*v}}return(a0?a/a0:0)-(b0?b/b0:0)};
    // a piece of the round (`steps` seconds of forecast); true when it is over and the plan is chosen
    function work(s,opt,steps){
      const j=s.jobs,k=Math.floor(j.i/RUNS),r=j.i%REPLIES.length;
      if(!j.go)j.go=play(j.p,j.list[k],REPLIES[r],j.gap,FOE[Math.floor(j.i%RUNS/REPLIES.length)]);
      const x=j.go(steps);if(!x)return false;j.go=null;
      const c=j.res[k][r]||(j.res[k][r]={end:0,at:0});
      c.end+=x.end/FOE.length;c.at+=x.at/FOE.length;j.i++;
      if(j.i<j.list.length*RUNS)return false;
      s.jobs=null;const w=[1-s.aggr,s.aggr];let best=null,bv=-1e9;s.values={};
      j.list.forEach((plan,k)=>{
        const e=j.res[k].map(x=>x.end-j.now),mean=e[0]*w[0]+e[1]*w[1];
        // the less it knows what he will do, the more a plan that fails against one answer costs
        const raw=mean-CFG.CAUTION*2*w[0]*w[1]*Math.abs(e[0]-e[1]),old=s.mean[plan.name];
        // a melee is a coin that falls on one side or the other: one look counts for a part
        const m=s.mean[plan.name]=old==null?raw:old+(raw-old)*(j.fighting!==s.wasFighting?.7:CFG.FRESH);
        let v=m+(s.trust[plan.name]||0);
        if(plan.name==='stand')v-=Math.max(0,s.idle-(opt.patience??CFG.PATIENCE_S))*CFG.IMPATIENCE;
        else if((opt.patience??0)===Infinity)v-=.25;              // told to defend: it leaves its ground only for a clear gain
        s.values[plan.name]=Math.round(v*1000)/1000;
        if(plan.name===s.plan)v+=CFG.MARGIN;
        if(v>bv){bv=v;best=plan;plan.gain=j.res[k][0].at*w[0]+j.res[k][1].at*w[1]-j.now}
      });
      s.wasFighting=j.fighting;
      if(best.name!==s.plan&&s.plan&&j.list.some(x=>x.name===s.plan)&&!j.event&&time-s.since<CFG.KEEP_S)best=j.list.find(x=>x.name===s.plan);
      give(s,best,j.p);
      if(!s.check)s.check={plan:best.name,t:time+CFG.CHECK_S,from:j.now,gain:best.gain||0};
      return true;
    }
    function give(s,plan,p){
      if(plan.name!==s.plan){say(s.side,LABEL[plan.name]+(s.values[plan.name]!=null?' ('+(s.values[plan.name]>=0?'+':'')+s.values[plan.name]+')':''));s.plan=plan.name;s.since=time;s.check=null}
      s.current=plan;const keys=new Set();
      for(const part of plan.parts){
        const id=s.side+':'+part.key;keys.add(id);if(part.key==='army')s.at=part.mission.at;
        groups.assign(id,{side:s.side,ids:part.ids.filter(x=>{const r=engine.get(x);return r&&r.alive>0&&!r.routed}),mission:part.mission});
      }
      for(const g of groups.list(s.side))if(g.owner!=='player'&&!keys.has(g.id))groups.dissolve(g.id);
    }
    // regiments that rallied come back to the army
    function renew(s,p){
      const all=new Set();for(const part of s.current.parts)for(const id of part.ids)all.add(id);
      const back=p.own.filter(r=>!all.has(r.id));if(!back.length)return;
      s.current.parts[0].ids.push(...back.map(r=>r.id));give(s,s.current,p);
    }
    // one piece of thinking per tick: a round is over in about ROUND_S
    function tick(options,dt=.05){for(const s of sides.values())if(s.jobs)work(s,options?.(s.side)||{},Math.max(12,Math.ceil(s.jobs.list.length*RUNS*CFG.HORIZON_S*dt/CFG.ROUND_S)))}
    function info(side){const s=sides.get(side);return s?{plan:s.plan,label:LABEL[s.plan]||'',since:s.since,values:{...s.values},trust:{...s.trust},enemyAttacks:Math.round(s.aggr*100)/100}:null}
    return{CFG,RATE,log,think,tick,reset,info};
  }

  const api={createStrategist,forecast,CFG,RATE,version:1};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root){root.ConquerBattleStrategist=api;if(root.window&&root.window!==root)root.window.ConquerBattleStrategist=api}
})(typeof globalThis!=='undefined'?globalThis:this);
