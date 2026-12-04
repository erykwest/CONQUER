'use strict';
// T20 — Formation Engine simulation benchmark (Node only; measures NO rendering, NO FPS).
// Usage: node --expose-gc qa/combat-formation-benchmark.cjs [sizes] [ticks]
//   sizes: comma list, default 100,500,1000,5000,10000; ticks: measured ticks, default 300.
// Scenario (stress): regiments of 100 (block, frontage 20) on two sides 16 U apart, all
// ordered through each other and across a band of box obstacles (every third wheels, every
// fourth changes final facing): separation, traffic, detours and squeezes all fire. dt = 0.05 s (20 Hz). Route adapter = straight line (pathfinding cost is the
// game's, not measured here; requests are counted; a stand-in routes through the gaps).
const os=require('node:os'),path=require('node:path'),fs=require('node:fs');
const F=require(path.join(__dirname,'..','src','combat-formation','formation-core.js'));
const sizes=(process.argv[2]||'100,500,1000,5000,10000').split(',').map(Number);
const TICKS=+(process.argv[3]||300),WARM=40,DT=.05,PER=100;
const boxes=[];for(let i=0;i<120;i++)boxes.push({x0:-480+i*8,y0:-1,x1:-478.5+i*8,y1:1});
const world={
  blocked(x,y){for(const b of boxes)if(x>=b.x0&&x<=b.x1&&y>=b.y0&&y<=b.y1)return true;return false},
  // a router stand-in: a line crossing the obstacle band goes through the nearest gap
  route(a,b){
    routes++;
    if((a.y+1.2)*(b.y+1.2)>0&&(a.y-1.2)*(b.y-1.2)>0)return[{x:a.x,y:a.y},{x:b.x,y:b.y}];
    const t=(0-a.y)/(b.y-a.y),x=a.x+(b.x-a.x)*t,gap=Math.round((x+480-4.75)/8)*8-480+4.75,dir=Math.sign(b.y-a.y);
    return[{x:a.x,y:a.y},{x:gap,y:-2.5*dir},{x:gap,y:2.5*dir},{x:b.x,y:b.y}];
  }
};
let routes=0;
function scenario(n){
  routes=0;
  const e=F.createEngine({world,seed:20});
  const regs=Math.ceil(n/PER),perSide=Math.ceil(regs/2),cols=Math.ceil(Math.sqrt(perSide*2));
  let made=0;
  for(let k=0;k<regs;k++){
    const side=k%2,idx=k>>1,cx=(idx%cols)*14-cols*7,cy=(side?8:-8)+((idx/cols)|0)*(side?6:-6);
    const count=Math.min(PER,n-made);if(count<=0)break;made+=count;
    const h=side?-Math.PI/2:Math.PI/2,t=F.slotTable(count);F.buildSlots('block',count,20,.6,.7,t);
    const c=Math.cos(h),s=Math.sin(h),members=[];
    for(let j=0;j<count;j++){const l=t.lat[j],b=t.back[j];members.push({id:k+':'+j,x:cx-s*l-c*b,y:cy+c*l-s*b,facing:h,stats:{hp:8,brain:150}})}
    e.addRegiment({id:'r'+k,members,frontage:20,heading:h,side:side?'b':'a',anchor:{x:cx,y:cy}});
  }
  e.regiments.forEach((r,k)=>{
    const mode=k%3===0?'wheel':'rotate';
    e.orderMove(r.id,{x:r.ax+(k%5-2)*3,y:r.ay+(r.side==='a'?30:-30)},{heading:r.h+(k%4===0?.6:0),mode});
  });
  return e;
}
const q=(a,p)=>{const s=[...a].sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(p*(s.length-1)))]};
const rows=[];
for(const n of sizes){
  const e=scenario(n);
  for(let i=0;i<WARM;i++)e.tick(DT);
  if(global.gc)global.gc();
  const heap0=process.memoryUsage().heapUsed,sep0=e.stats.separationPairs,blk0=e.stats.blockedMoves,cs0=e.stats.clearanceSamples;
  const times=[];
  for(let i=0;i<TICKS;i++){const t0=process.hrtime.bigint();e.tick(DT);times.push(Number(process.hrtime.bigint()-t0)/1e6)}
  const heap1=process.memoryUsage().heapUsed;
  const m=e.metrics();
  // overlaps() is O(n^2) per regiment pair: skip it above 2000 soldiers
  const row={soldiers:n,regiments:e.regiments.length,
    tickMedianMs:+q(times,.5).toFixed(3),tickP95Ms:+q(times,.95).toFixed(3),tickMaxMs:+Math.max(...times).toFixed(3),
    heapMB:+(heap1/1048576).toFixed(1),heapGrowthKBPerTick:+((heap1-heap0)/1024/TICKS).toFixed(2),
    routeRequests:routes,separationPairsPerTick:Math.round((e.stats.separationPairs-sep0)/TICKS),
    blockedMovesPerTick:+((e.stats.blockedMoves-blk0)/TICKS).toFixed(1),clearanceSamplesPerTick:Math.round((e.stats.clearanceSamples-cs0)/TICKS),
    slotErrorMean:+m.slotErrorMean.toFixed(3),slotErrorMax:+m.slotErrorMax.toFixed(2),stuck:m.stuck,
    overlaps:n<=2000?m.overlaps:null,deadlocked:m.deadlocked.length,
    budget20Hz:q(times,.95)<50?'ok':'over',budget60Hz:q(times,.95)<16.7?'ok':'over'};
  rows.push(row);
  console.log(JSON.stringify(row));
}
const env={node:process.version,platform:`${os.type()} ${os.release()} ${os.arch()}`,cpu:os.cpus()[0]?.model,cores:os.cpus().length,memGB:+(os.totalmem()/2**30).toFixed(1),
  ticks:TICKS,warmup:WARM,dt:DT,regimentSize:PER,gcExposed:!!global.gc,date:new Date().toISOString()};
console.log(JSON.stringify(env));
const file=path.join(os.tmpdir(),'conquer-formation-benchmark.json');
fs.writeFileSync(file,JSON.stringify({env,rows},null,2));console.log('report: '+file);
