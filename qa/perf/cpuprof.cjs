'use strict';
// Main-thread CPU profile of the CAMPAL battle with every regiment scaled by <factor> (lib.cjs), after
// first contact: 5 s wide still + 5 s close rotation. Self and inclusive ms per second, by function and
// by module. [SET='<js using on>' ON=1|0] applies a perf switch before profiling (see troop-ab.cjs).
// [HOLD=1 steady melee, see lib.cjs] [ROOT=<checkout>] [FOG=on|off|keep] [CALLERS=<function>] node qa/perf/cpuprof.cjs <factor>
const {open,startBattle,waitContact,installSegments}=require('./lib.cjs');
const FACTOR=+(process.argv[2]||2),FOG=process.env.FOG||'keep',SET=process.env.SET||'',ON=process.env.ON!=='0';
(async()=>{
  const h=await open();
  try{
    const setup=await startBattle(h.page,FACTOR,FOG);
    if(SET)await h.page.evaluate(([s,on])=>new Function('on',s)(on),[SET,ON]);
    await waitContact(h.page,process.env.HOLD==='1');await installSegments(h.page);
    const cdp=await h.context.newCDPSession(h.page);
    await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:250});
    await cdp.send('Profiler.start');
    const segs=[];for(const v of ['wide','close'])segs.push(await h.page.evaluate(v=>window.__perfSeg(v,5000,0),v));
    const {profile}=await cdp.send('Profiler.stop');
    const draws=segs.reduce((s,x)=>s+x.frames,0),secs=segs.reduce((s,x)=>s+x.secs,0),alive=segs.at(-1).alive;
    const byId=new Map(profile.nodes.map(n=>[n.id,n])),parent=new Map();
    for(const n of profile.nodes)for(const ch of n.children||[])parent.set(ch,n.id);
    const key=n=>{const f=n.callFrame,file=(f.url||'').split('/').pop().replace(/\?.*$/,'');return (f.functionName||'(anon)')+(file?' @'+file+':'+(f.lineNumber+1):'')};
    const mod=n=>{const f=n.callFrame;return (f.url||'').split('/').pop().replace(/\?.*$/,'')||f.functionName};
    const self=new Map(),incl=new Map(),modSelf=new Map();let total=0;
    profile.samples.forEach((id,i)=>{const dt=(profile.timeDeltas[i]||0)/1000;total+=dt;const n=byId.get(id);
      self.set(key(n),(self.get(key(n))||0)+dt);modSelf.set(mod(n),(modSelf.get(mod(n))||0)+dt);
      const seen=new Set();for(let x=id;x!==undefined;x=parent.get(x)){const k=key(byId.get(x));if(!seen.has(k)){seen.add(k);incl.set(k,(incl.get(k)||0)+dt)}}});
    const per=v=>(v/secs).toFixed(0).padStart(5)+' ms/s';
    const top=(m,n)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>per(v)+'  '+k).join('\n');
    console.log('factor',FACTOR,'fog',setup.fog?'on':'off',SET?'switch '+(ON?'on':'off'):'','alive at end',alive,'draws',draws,'fps',(draws/secs).toFixed(1),'profiled',(total/secs).toFixed(0),'ms/s');
    console.log('--- self by module');console.log(top(modSelf,18));
    console.log('--- self by function');console.log(top(self,30));
    console.log('--- inclusive by function');console.log(top(incl,50));
    // CALLERS=<name>: the self time of that function by its caller, two levels up (who still pays it).
    if(process.env.CALLERS){const by=new Map();profile.samples.forEach((id,i)=>{const n=byId.get(id);if(!key(n).startsWith(process.env.CALLERS))return;
      const p1=parent.get(id),p2=p1!==undefined?parent.get(p1):undefined,k=(p1!==undefined?key(byId.get(p1)):'?')+' <- '+(p2!==undefined?key(byId.get(p2)):'?');by.set(k,(by.get(k)||0)+(profile.timeDeltas[i]||0)/1000)});
      console.log('--- '+process.env.CALLERS+' by caller');console.log(top(by,12))}
    console.log('ERRORS',JSON.stringify(h.errors.slice(0,3)).slice(0,300));
  }finally{await h.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
