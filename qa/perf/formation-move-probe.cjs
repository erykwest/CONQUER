'use strict';
// FORMATION-MOVE equivalence probe (not CI: real Chrome, like the other qa/perf probes). The switch
// ConquerCombat.perf.meleeSnapshot must give the same answers on and off: peasantSegmentClear with the
// obstacle snapshot = without it, on segments around every structure of the TEST layout (Portoreale:
// castle, port, houses) and of the battle map, and between every pair of facing men in the melee. It
// also times one check on the TEST map with and without the snapshot.
// [HOLD=1] node qa/perf/formation-move-probe.cjs [factor=2]
const {open,startBattle,waitContact}=require('./lib.cjs');
const FACTOR=+(process.argv[2]||2);
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const segmentsAroundStructures=page=>page.evaluate(()=>{
  let seed=7;const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
  const snap=peasantObstacleSnapshot();let n=0,diff=0,blockedN=0;
  for(const s of State.structures){
    const cx=Number.isFinite(s.x)?s.x:s.a?(s.a.x+s.b.x)/2:null,cy=Number.isFinite(s.y)?s.y:s.a?(s.a.y+s.b.y)/2:null;if(cx==null)continue;
    for(let k=0;k<40;k++){
      const a={x:cx+(rnd()-.5)*16,y:cy+(rnd()-.5)*16},ang=rnd()*Math.PI*2,L=rnd()*1.5,b={x:a.x+Math.cos(ang)*L,y:a.y+Math.sin(ang)*L};
      const off=peasantSegmentClear(a,b,'probe',null),on=peasantSegmentClear(a,b,'probe',snap);n++;if(!off)blockedN++;if(off!==on)diff++;
    }
  }
  const segs=[];seed=3;
  for(const s of State.structures){const cx=Number.isFinite(s.x)?s.x:s.a?(s.a.x+s.b.x)/2:null,cy=Number.isFinite(s.y)?s.y:s.a?(s.a.y+s.b.y)/2:null;if(cx==null)continue;
    for(let k=0;k<10;k++){const a={x:cx+(rnd()-.5)*16,y:cy+(rnd()-.5)*16},g=rnd()*Math.PI*2,L=.6+rnd()*.6;segs.push([a,{x:a.x+Math.cos(g)*L,y:a.y+Math.sin(g)*L}])}}
  const time=parts=>{const t=performance.now();for(const [a,b] of segs)peasantSegmentClear(a,b,'probe',parts);return segs.length?(performance.now()-t)/segs.length*1000:0};
  time(null);time(snap);
  return{structures:State.structures.length,segments:n,blockedOff:blockedN,diff,usPerCheckOff:+time(null).toFixed(1),usPerCheckOn:+time(snap).toFixed(1)};
});
(async()=>{
  const h=await open();let fail=0;
  try{
    // the TEST layout, as the DEV «Layout di prova» loads it (settlement-app-persistence.js loadLayout)
    await h.page.evaluate(async()=>{const t=await (await fetch('/layouts/TEST.json',{cache:'no-store'})).text();localStorage.setItem(localStorageKey(),t)});
    await h.page.reload({waitUntil:'networkidle',timeout:90000});
    await h.page.waitForFunction(()=>window.ConquerCampalBattle&&typeof draw==='function'&&State.structures?.length>0,null,{timeout:60000});
    const start=await segmentsAroundStructures(h.page);
    console.log('meleeSnapshot, TEST map:',JSON.stringify(start));fail+=start.diff;
    await startBattle(h.page,FACTOR,'keep');await waitContact(h.page,process.env.HOLD==='1');
    const battle=await segmentsAroundStructures(h.page);
    console.log('meleeSnapshot, battle map:',JSON.stringify(battle));fail+=battle.diff;
    const pairs=[];
    for(let i=0;i<20;i++){
      pairs.push(await h.page.evaluate(()=>{const snap=peasantObstacleSnapshot(),a=State.combat.units.filter(u=>!u.defeated),b=State.combat.enemy.filter(u=>!u.defeated);
        let n=0,diff=0;for(const u of a)for(const e of b){if((u.x-e.x)**2+(u.y-e.y)**2>1.44)continue;n++;
          if(peasantSegmentClear(u,e,u.id,null)!==peasantSegmentClear(u,e,u.id,snap))diff++;if(n>3000)break}
        return{n,diff}}));
      await pause(400);
    }
    const sum=(a,k)=>a.reduce((s,x)=>s+x[k],0);
    console.log('meleeSnapshot, facing men:',JSON.stringify({pairs:sum(pairs,'n'),diff:sum(pairs,'diff')}));
    fail+=sum(pairs,'diff');
    console.log('ERRORS',JSON.stringify(h.errors.slice(0,3)).slice(0,300));
    console.log(fail?'FAIL '+fail:'PASS');if(fail)process.exitCode=1;
  }finally{await h.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
