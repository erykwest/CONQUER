'use strict';
// What does moving work to a worker cost? (MAIN-THREAD-LOAD, data-oriented state, first part.)
// The scaled CAMPAL battle (lib.cjs, HOLD) runs a few seconds, then the combat's per-tick snapshot
// (ConquerCombat.unitStore, src/unit-store.js) is packed and transferred to a worker that loads the same
// src/spatial-grid.js and src/unit-store.js and answers, for every living man, the nearest living man of
// the other side (an index), sent back transferred. Per size: main-thread ms to pack and post, round trip
// ms, worker compute ms, and the same computation on the main thread; the answers are checked equal.
// Sizes: the battle's men, then the snapshot tiled to 5000 and 10000 men (offset copies).
// [HOLD=1] [FOG=on|off|keep] [ROOT=<checkout>] node qa/perf/worker-probe.cjs <factor>
const {open,startBattle,waitContact,pause}=require('./lib.cjs');
const FACTOR=+(process.argv[2]||2),FOG=process.env.FOG||'keep';
(async()=>{
  const h=await open();
  try{
    const setup=await startBattle(h.page,FACTOR,FOG);await waitContact(h.page,process.env.HOLD!=='0');await pause(3000);
    const res=await h.page.evaluate(async()=>{
      const src=await Promise.all(['/src/spatial-grid.js','/src/unit-store.js'].map(u=>fetch(u).then(r=>r.text())));
      const job=`
        const grid=[ConquerSpatialGrid.create(4),ConquerSpatialGrid.create(4)];   // one grid per side: the foes only
        function nearestFoes(v,r,grids){const n=v.n,out=new Int32Array(n).fill(-1),idx=[[],[]],xs=[[],[]],ys=[[],[]];
          for(let i=0;i<n;i++){if(!(v.flags[i]&1))continue;const s=v.side[i]===0?0:1;idx[s].push(i);xs[s].push(v.x[i]);ys[s].push(v.y[i])}
          for(let s=0;s<2;s++)grids[s].buildXY(idx[s].length,xs[s],ys[s]);
          for(let i=0;i<n;i++){if(!(v.flags[i]&1))continue;const f=v.side[i]===0?1:0,j=grids[f].nearest(v.x[i],v.y[i],r,()=>true);if(j!=null)out[i]=idx[f][j]}
          return out}`;
      const w=new Worker(URL.createObjectURL(new Blob([src[0],'\n',src[1],'\n',job,`
        onmessage=e=>{const t0=performance.now(),v=ConquerUnitStore.unpack(e.data.buf),out=nearestFoes(v,e.data.r,grid);
          postMessage({out:out.buffer,ms:performance.now()-t0},[out.buffer])}`],{type:'text/javascript'})));
      (0,eval)(job.replace('const grid=','window.__probeGrid='));
      const store=ConquerCombat.unitStore;if(!store)throw Error('no unitStore');
      const tile=(k)=>{   // the snapshot tiled k times (offset copies), packed as unit-store.js does
        const n=store.n,N=n*k,b=new ArrayBuffer(N*11),x=new Float32Array(b,0,N),y=new Float32Array(b,N*4,N),u8=new Uint8Array(b);
        for(let t=0;t<k;t++)for(let i=0;i<n;i++){x[t*n+i]=store.x[i]+(t%4)*260;y[t*n+i]=store.y[i]+Math.floor(t/4)*260;u8[N*8+t*n+i]=store.side[i];u8[N*9+t*n+i]=store.kind[i];u8[N*10+t*n+i]=store.flags[i]}
        return b};
      const ask=(buf,r)=>new Promise(res=>{const t0=performance.now();w.onmessage=e=>res({rt:performance.now()-t0,ms:e.data.ms,out:new Int32Array(e.data.out)});w.postMessage({buf,r},[buf])});
      const rows=[];
      for(const target of [store.n,5000,10000]){
        const k=Math.max(1,Math.round(target/store.n)),R=60;
        const times={pack:[],post:[],rt:[],worker:[],main:[]};let same=true;
        for(let rep=0;rep<12;rep++){
          let t=performance.now();const buf=k===1?store.pack():tile(k);times.pack.push(performance.now()-t);
          const view=ConquerUnitStore.unpack(buf.slice(0));
          t=performance.now();const pr=ask(buf,R);times.post.push(performance.now()-t);
          const r=await pr;times.rt.push(r.rt);times.worker.push(r.ms);
          t=performance.now();const mine=nearestFoes(view,R,window.__probeGrid);times.main.push(performance.now()-t);
          if(rep===0)for(let i=0;i<mine.length;i++)if(mine[i]!==r.out[i]){same=false;break}
        }
        const med=a=>{const s=[...a].slice(2).sort((p,q)=>p-q);return s[s.length>>1]};   // first two runs warm up
        rows.push({men:store.n*k,pack:med(times.pack),post:med(times.post),rt:med(times.rt),worker:med(times.worker),main:med(times.main),same});
      }
      w.terminate();return rows;
    });
    console.log('factor',FACTOR,'soldiers',setup.soldiers,'| median of 10 (ms): pack, post = main thread; round trip; worker compute; same job on the main thread');
    for(const r of res)console.log(' ',String(r.men).padStart(6),'men  pack',r.pack.toFixed(3),' post',r.post.toFixed(3),' round trip',r.rt.toFixed(2),' worker',r.worker.toFixed(2),' main',r.main.toFixed(2),r.same?' answers equal':' ANSWERS DIFFER');
    console.log('  ERRORS',JSON.stringify(h.errors.slice(0,3)).slice(0,300));
  }finally{await h.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
