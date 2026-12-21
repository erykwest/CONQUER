'use strict';
// A/B of a perf switch on one frozen battle state: the cost of one call (a function, or a whole draw())
// with the switch on (A) and off (B), alternated AB / BA for ROUNDS rounds of REPS calls each. The battle
// is scaled and steady (lib.cjs, HOLD by default), runs WAIT ms after first contact, then the game is
// paused (State.clock.speed = 0: no combat tick), so both arms see the same men in the same places.
// Small costs are amplified by REPS. Prints ms per call for each arm and the paired ratio A/B.
// [HOLD=1] [FOG=on|off|keep] [ROUNDS=8] [REPS=5] [WAIT=8000] [VIEW=wide|close] [ROOT=<checkout>]
//   node qa/perf/func-ab.cjs <factor> '<switch js using on>' '<expression to time, e.g. draw()>'
const {open,startBattle,waitContact,installSegments,pause}=require('./lib.cjs');
const FACTOR=+(process.argv[2]||2),SET=process.argv[3]||'void on',EXPR=process.argv[4]||'draw()';
const ROUNDS=+(process.env.ROUNDS||8),REPS=+(process.env.REPS||5),WAIT=+(process.env.WAIT||8000),VIEW=process.env.VIEW||'wide',FOG=process.env.FOG||'keep';
const mean=a=>a.reduce((s,x)=>s+x,0)/Math.max(1,a.length);
const med=a=>{const s=[...a].sort((x,y)=>x-y);return s.length%2?s[s.length>>1]:(s[s.length/2-1]+s[s.length/2])/2};
(async()=>{
  const h=await open();
  try{
    const setup=await startBattle(h.page,FACTOR,FOG),contact=await waitContact(h.page,process.env.HOLD!=='0');
    await installSegments(h.page);await pause(WAIT);
    const out=await h.page.evaluate(async([SET,EXPR,ROUNDS,REPS,VIEW])=>{
      const set=new Function('on',SET),fn=new Function(EXPR),speed=State.clock.speed;
      window.__perfFrame(VIEW);State.clock.speed=0;
      await new Promise(r=>setTimeout(r,300));
      const alive=[...State.combat.units,...State.combat.enemy].filter(u=>!u.defeated).length,rows=[];
      const run=on=>{set(on);fn();const t=performance.now();for(let i=0;i<REPS;i++)fn();return(performance.now()-t)/REPS};
      for(let r=0;r<ROUNDS;r++){const row={r};for(const arm of r%2?['B','A']:['A','B'])row[arm]=run(arm==='A');rows.push(row);await new Promise(res=>setTimeout(res,50))}
      set(true);State.clock.speed=speed;
      return{alive,rows};
    },[SET,EXPR,ROUNDS,REPS,VIEW]);
    console.log('factor',FACTOR,'soldiers',setup.soldiers,'fog',setup.fog?'on':'off','held',contact.held,'alive',out.alive,'view',VIEW,'| switch:',SET,'| timed:',EXPR,'x'+REPS);
    for(const r of out.rows)console.log('  r'+r.r,'A',r.A.toFixed(2),'ms  B',r.B.toFixed(2),'ms  A/B',(r.A/r.B).toFixed(3));
    const ratios=out.rows.map(r=>r.A/r.B);
    console.log('  A',mean(out.rows.map(r=>r.A)).toFixed(2),'ms/call | B',mean(out.rows.map(r=>r.B)).toFixed(2),'ms/call | A/B median',med(ratios).toFixed(3),'['+Math.min(...ratios).toFixed(3)+', '+Math.max(...ratios).toFixed(3)+']');
    console.log('  ERRORS',JSON.stringify(h.errors.slice(0,3)).slice(0,300));
  }finally{await h.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
