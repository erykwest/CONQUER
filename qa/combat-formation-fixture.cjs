'use strict';
// Shared Node fixture for the Formation Engine regressions: a fake `world` adapter (box
// obstacles + grid A*) standing in for the game's pathfinding, so the pure core can be
// tested without a browser or GPU. Deterministic: no Math.random, no wall clock.
const path=require('node:path');
const F=require(path.join(__dirname,'..','src','combat-formation','formation-core.js'));

function makeWorld({boxes=[],cell=.25,bounds={x0:-60,y0:-60,x1:60,y1:60},speedAt=null}={}){
  const hit=(x,y,r)=>{
    if(x-r<bounds.x0||y-r<bounds.y0||x+r>bounds.x1||y+r>bounds.y1)return true;
    for(const b of boxes){
      if(x>=b.x0&&x<=b.x1&&y>=b.y0&&y<=b.y1)return true;
      const cx=Math.max(b.x0,Math.min(x,b.x1)),cy=Math.max(b.y0,Math.min(y,b.y1));
      if((x-cx)**2+(y-cy)**2<r*r)return true;
    }
    return false;
  };
  const W=Math.round((bounds.x1-bounds.x0)/cell),H=Math.round((bounds.y1-bounds.y0)/cell);
  const toC=p=>({i:Math.max(0,Math.min(W-1,Math.floor((p.x-bounds.x0)/cell))),j:Math.max(0,Math.min(H-1,Math.floor((p.y-bounds.y0)/cell)))});
  const toP=(i,j)=>({x:bounds.x0+(i+.5)*cell,y:bounds.y0+(j+.5)*cell});
  const segClear=(a,b,r)=>{const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.max(1,Math.ceil(d/(cell*.5)));for(let k=0;k<=n;k++){const t=k/n;if(hit(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,r))return false}return true};
  let routeCalls=0;
  // A* on the grid (8-connected), then string-pulled. Unreachable goal -> path to the
  // reachable cell nearest the goal (partial route), like the game's near-goal fallback.
  function route(a,b,clear){
    routeCalls++;
    if(segClear(a,b,clear))return[{x:a.x,y:a.y},{x:b.x,y:b.y}];
    const s=toC(a),g=toC(b),N=W*H,gs=new Float64Array(N).fill(Infinity),came=new Int32Array(N).fill(-1),closed=new Uint8Array(N);
    const open=[];
    const push=(k,f)=>{open.push([f,k]);let i=open.length-1;while(i>0){const p=(i-1)>>1;if(open[p][0]<=f)break;[open[i],open[p]]=[open[p],open[i]];i=p}};
    const pop=()=>{const top=open[0],last=open.pop();if(open.length){open[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<open.length&&open[l][0]<open[m][0])m=l;if(r<open.length&&open[r][0]<open[m][0])m=r;if(m===i)break;[open[i],open[m]]=[open[m],open[i]];i=m}}return top};
    const h=(i,j)=>Math.hypot(i-g.i,j-g.j);
    const sk=s.j*W+s.i;gs[sk]=0;push(sk,h(s.i,s.j));
    let best=sk,bestH=h(s.i,s.j);
    while(open.length){
      const k=pop()[1];if(closed[k])continue;closed[k]=1;
      const i=k%W,j=(k/W)|0,hh=h(i,j);if(hh<bestH){bestH=hh;best=k}
      if(i===g.i&&j===g.j){best=k;break}
      for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){
        if(!di&&!dj)continue;const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=W||nj>=H)continue;
        const nk=nj*W+ni;if(closed[nk])continue;const p=toP(ni,nj);if(hit(p.x,p.y,clear))continue;
        if(di&&dj){const p1=toP(i+di,j),p2=toP(i,j+dj);if(hit(p1.x,p1.y,clear)||hit(p2.x,p2.y,clear))continue}
        const ng=gs[k]+(di&&dj?Math.SQRT2:1);if(ng<gs[nk]){gs[nk]=ng;came[nk]=k;push(nk,ng+h(ni,nj))}
      }
    }
    const cells=[];for(let k=best;k>=0;k=came[k]){cells.push(toP(k%W,(k/W)|0));if(k===sk)break}
    cells.reverse();
    const reached=best===g.j*W+g.i;
    const raw=[{x:a.x,y:a.y},...cells.slice(1,-1),reached?{x:b.x,y:b.y}:cells[cells.length-1]];
    if(raw.length<2||Math.hypot(raw[raw.length-1].x-a.x,raw[raw.length-1].y-a.y)<.05)return null;
    const out=[raw[0]];let i=0;
    while(i<raw.length-1){let j=raw.length-1;while(j>i+1&&!segClear(raw[i],raw[j],clear))j--;out.push(raw[j]);i=j}
    return out;
  }
  return{blocked:hit,route,speedAt,routeCalls:()=>routeCalls,boxes};
}

// Members laid out exactly on their slots (so tests start formed).
let serial=0;
function spawnRegiment(engine,{id,n=40,x=0,y=0,heading=0,formation='block',frontage=0,unitClass='infantry',side='realm',kind,stats=true}={}){
  const cls=F.CLASSES[unitClass],t=F.slotTable(n);
  F.buildSlots(formation,n,frontage,cls.sx,cls.sy,t);
  const c=Math.cos(heading),s=Math.sin(heading),members=[];
  for(let k=0;k<n;k++){
    const l=t.lat[k],b=t.back[k];
    members.push({id:(id||'r')+':'+(serial++),kind:kind||(unitClass==='cavalry'?'knight':unitClass==='archer'?'archer':'infantry'),faction:side,
      x:x-s*l-c*b,y:y+c*l-s*b,facing:heading,stats:stats?{hp:8,maxHp:8,brain:150}:undefined});
  }
  return engine.addRegiment({id,members,formation,frontage,heading,unitClass,side,anchor:{x,y}});
}

// Steps the engine and records objective per-tick metrics on the given regiments.
function run(engine,seconds,{dt=.05,ids=null,until=null,onTick=null,overlapEvery=10}={}){
  const regs=(ids||engine.regiments.map(r=>r.id)).map(engine.get);
  const prev=new Map();for(const r of regs)for(const m of r.members)prev.set(m,{x:m.x,y:m.y});
  const out={ticks:0,maxStep:0,maxStepRatio:0,maxHeadingStep:0,maxOverlaps:0,time:0,maxStuck:0};
  const lastH=new Map(regs.map(r=>[r,r.h])),lastAbout=new Map(regs.map(r=>[r,r.aboutFaces||0]));
  const steps=Math.round(seconds/dt);
  for(let t=0;t<steps;t++){
    engine.tick(dt);out.ticks++;out.time+=dt;
    for(const r of regs){
      r.members.forEach((m,i)=>{
        const p=prev.get(m),d=Math.hypot(m.x-p.x,m.y-p.y);
        // a man thrown down or shoved aside by a horse this tick (BREAK) is moved by the horse
        const byHorse=r.shovedTick&&r.shovedTick[i]===engine.tickCount;
        if(!byHorse&&d>out.maxStep)out.maxStep=d;
        // against the pace the man may keep now: running, or the charge speed while charging
        const ratio=d/((r.topSpeed?r.topSpeed():r.run)*dt);if(!byHorse&&ratio>out.maxStepRatio)out.maxStepRatio=ratio;
        p.x=m.x;p.y=m.y;
      });
      // an about-face is an instant re-labelling of ranks, not a rotation of the block
      const about=(r.aboutFaces||0)!==lastAbout.get(r);
      const jump=Math.abs(F.angDiff(lastH.get(r),r.h));
      if(!about&&jump>out.maxHeadingStep)out.maxHeadingStep=jump;
      lastH.set(r,r.h);lastAbout.set(r,r.aboutFaces||0);
    }
    if(overlapEvery&&t%overlapEvery===0){const mt=engine.metrics();out.maxOverlaps=Math.max(out.maxOverlaps,mt.overlaps);out.maxStuck=Math.max(out.maxStuck,mt.stuck)}
    if(onTick)onTick(t);
    if(until&&until())break;
  }
  out.metrics=engine.metrics();
  return out;
}
const settled=(engine,ids,lag=.12)=>()=>ids.every(id=>{const s=engine.state(id);return s.state==='idle'&&s.lag<lag});

function harness(name){
  let passed=0,failed=0;
  const test=(label,fn)=>{try{fn();passed++;console.log('PASS '+label)}catch(e){failed++;console.error('FAIL '+label+': '+(e&&e.stack||e))}};
  const done=()=>{console.log(`${name}: ${passed} passed, ${failed} failed`);if(failed)process.exitCode=1};
  return{test,done};
}
const assert=require('node:assert/strict');
const near=(a,b,eps,msg)=>assert.ok(Math.abs(a-b)<=eps,`${msg||''} expected ${b}±${eps}, got ${a}`);

module.exports={F,makeWorld,spawnRegiment,run,settled,harness,assert,near};
