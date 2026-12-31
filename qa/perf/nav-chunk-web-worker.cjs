'use strict';
// Actual Chromium Web Worker, headless harness only: no game renderer/FPS.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),{runProbe}=require('./nav-chunk-real.cjs'),{shared}=require('./nav-chunk-worker.cjs');
const qa=path.resolve(__dirname,'..');
const harness=fs.readFileSync(path.join(qa,'urban-regression.cjs'),'utf8').split('let passed=0;')[0];
const core=fs.readFileSync(path.join(__dirname,'nav-chunk-real.cjs'),'utf8').split('const core=String.raw'+String.fromCharCode(96))[1].split(String.fromCharCode(96)+';')[0];
const scripts=[];
const init=harness.replace('function run(s){return vm.runInContext(s,context)}','function run(s){capture(s);return vm.runInContext(s,context)}');
new Function('require','__dirname','capture',init+core)(require,qa,s=>scripts.push(s));
const shim=harness.slice(harness.indexOf('const clips='),harness.indexOf('const context=')).replace("atob:s=>Buffer.from(s,'base64').toString('binary'),btoa:s=>Buffer.from(s,'binary').toString('base64')","atob:globalThis.atob,btoa:globalThis.btoa");
const worker='(()=>{'+shim+
 '\nfor(const [k,v] of Object.entries(sandbox))if(!["crypto","performance","atob","btoa"].includes(k))globalThis[k]=v;'+
 '\nconst imports='+JSON.stringify(scripts.map((_,i)=>'/module/'+i))+ ';importScripts(...imports);'+
 '\nconst run=s=>(0,eval)(s);const layout=null;'+
 // The existing core uses sandbox.qaSnap/parts. Mirror these onto worker global scope.
 '\nconst proxy=new Proxy(sandbox,{set(t,k,v){t[k]=v;globalThis[k]=v;return true}});'+
 core.slice(core.indexOf('const distance=')).replaceAll('sandbox.','proxy.')+
 shared.replaceAll('sandbox.','proxy.')+
 '\nself.onmessage=e=>{try{self.postMessage({payload:buildPayload(e.data.raw,e.data.rev)})}catch(err){self.postMessage({error:err.stack||String(err)})}};})();';
const client=String.raw`<!doctype html><meta charset="utf-8"><script>
(async()=>{
 const inputs=await (await fetch('/inputs')).json(),results=[];
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 for(const input of inputs){
  let last=performance.now(),gaps=[];
  const id=setInterval(()=>{let now=performance.now();gaps.push(now-last);last=now},8);
  await sleep(20);
  const t=performance.now(),w=new Worker('/worker');
  const response=await new Promise((resolve,reject)=>{w.onmessage=e=>resolve(e.data);w.onerror=e=>reject(Error(e.message));w.postMessage(input)});
  const wallMs=performance.now()-t;w.terminate();await sleep(20);clearInterval(id);
  gaps.sort((a,b)=>a-b);
  results.push({mode:input.mode,wallMs,heartbeat:{samples:gaps.length,p95:gaps[Math.floor(gaps.length*.95)],max:gaps.at(-1)},...response});
 }
 await fetch('/result',{method:'POST',body:JSON.stringify({results,userAgent:navigator.userAgent})});
})().catch(e=>fetch('/result',{method:'POST',body:JSON.stringify({error:e.stack||String(e)})}));
</script>`;
const references=runProbe(shared+String.raw`
return ['TEST','ASSEDIO-open','ASSEDIO-closed'].map(mode=>{setup(mode);const raw=snapshot(),rev=revision(),payload=buildPayload(raw,rev);return {mode,raw,rev,payload}});
`);
const inputs=references.map(({mode,raw,rev})=>({mode,raw,rev}));
const edge='C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const browser=process.env.CHROME_BIN||(fs.existsSync(edge)?edge:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'conquer-worker-'));
 let resolve,reject;const result=new Promise((a,b)=>{resolve=a;reject=b});
 const server=http.createServer((req,res)=>{
  if(process.env.NAV_WORKER_DEBUG)console.error('request',req.url);
  if(req.url==='/result'){let body='';req.on('data',x=>body+=x);req.on('end',()=>{res.end('ok');resolve(JSON.parse(body))});return}
  if(req.url==='/inputs'){res.setHeader('content-type','application/json');return res.end(JSON.stringify(inputs))}
  if(req.url==='/worker'||req.url.startsWith('/module/')){res.setHeader('content-type','text/javascript');return res.end(req.url==='/worker'?worker:scripts[Number(req.url.split('/').at(-1))])}
  res.setHeader('content-type','text/html');res.end(client);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const child=spawn(browser,['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking','--user-data-dir='+dir,'http://127.0.0.1:'+server.address().port],{stdio:['ignore','ignore','pipe'],windowsHide:true});
 let stderr='';child.stderr.on('data',x=>{stderr+=x;if(process.env.NAV_WORKER_DEBUG)console.error(String(x))});child.once('error',reject);child.once('exit',code=>reject(Error('browser exited '+code+' '+stderr.slice(-1000))));const timer=setTimeout(()=>reject(Error('browser worker timeout')),90000);
 try{
  const data=await result;if(data.error)throw Error(data.error);
  for(const row of data.results){
   if(row.error)throw Error(row.error);
   const p=row.payload,ref=references.find(x=>x.mode===row.mode).payload;
   assert.equal(p.rev,ref.rev);assert.equal(p.pairs.length,ref.pairs.length);assert.equal(p.nodes.length,ref.nodes.length);assert.equal(p.edges,ref.edges);
   for(let i=0;i<p.nodes.length;i++){const a=p.nodes[i],b=ref.nodes[i];assert.deepEqual(a.p,b.p);assert.equal(a.edges.length,b.edges.length);for(let j=0;j<a.edges.length;j++){assert.equal(a.edges[j][0],b.edges[j][0]);assert.ok(Math.abs(a.edges[j][1]-b.edges[j][1])<1e-8)}}
   for(let i=0;i<p.pairs.length;i++){assert.equal(p.pairs[i][0],ref.pairs[i][0]);const a=p.pairs[i][1],b=ref.pairs[i][1];if(a===null||b===null)assert.equal(a,b);else assert.ok(Math.abs(a-b)<1e-8)}
   assert.equal(JSON.stringify(p.fenceTiles),JSON.stringify(ref.fenceTiles));
   console.log(JSON.stringify({mode:row.mode,userAgent:data.userAgent,wallMs:row.wallMs,heartbeat:row.heartbeat,profile:p.profile,pairs:p.pairs.length,fenceParity:true}));
  }
 }finally{clearTimeout(timer);child.kill();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
