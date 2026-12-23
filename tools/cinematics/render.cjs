'use strict';
// Run only in an isolated browser context on a local checkout, never on a production account.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{spawnSync}=require('node:child_process');
const assert=require('node:assert/strict');
const plan=require('./shots.json'),root=path.resolve(__dirname,'../..');
const args=process.argv.slice(2),sample=args.includes('--sample');
const arg=(key,def)=>{const i=args.indexOf(key);return i<0?def:args[i+1]};
const out=path.resolve(arg('--out',path.join(__dirname,'output',new Date().toISOString().replace(/[:.]/g,'-'))));
const contentTypes={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg','.wav':'audio/wav','.wasm':'application/wasm','.woff2':'font/woff2'};
const name=n=>String(n).padStart(4,'0')+'.jpg';
function server(){
 return http.createServer((req,res)=>{
  try{
   const u=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
   const frame=u.match(/^\/__cinema\/(\d+)$/);
   const file=frame?path.join(out,'raw',name(+frame[1])):path.resolve(root,'.'+(u==='/'?'/index.html':u));
   if(!frame&&!file.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
   if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}
   res.writeHead(200,{'content-type':contentTypes[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
  }catch{res.writeHead(400);res.end()}
 });
}
function wav(pcm){
 const bytes=Buffer.alloc(44+pcm.length);bytes.write('RIFF');bytes.writeUInt32LE(bytes.length-8,4);bytes.write('WAVEfmt ',8);
 bytes.writeUInt32LE(16,16);bytes.writeUInt16LE(1,20);bytes.writeUInt16LE(2,22);bytes.writeUInt32LE(48000,24);bytes.writeUInt32LE(192000,28);bytes.writeUInt16LE(4,32);bytes.writeUInt16LE(16,34);bytes.write('data',36);bytes.writeUInt32LE(pcm.length,40);pcm.copy(bytes,44);return bytes;
}
async function run(){
 const {chromium}=require('playwright');
 assert(!fs.existsSync(out),'Output directory already exists; choose a fresh path');
 fs.mkdirSync(path.join(out,'raw'),{recursive:true});fs.mkdirSync(path.join(out,'frames'));
 const srv=server();await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 const port=srv.address().port,origin='http://127.0.0.1:'+port;
 let browser;
 try{
  browser=await chromium.launch({headless:true, args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CINEMA_CHROME?{executablePath:process.env.CINEMA_CHROME}:{})});
  const context=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1});
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  const evalFile=async file=>page.evaluate(fs.readFileSync(path.join(__dirname,file),'utf8'));
  await page.goto(origin+'/');await page.waitForFunction(()=>typeof loadLayout==='function'&&typeof State!=='undefined');
  await Promise.all([page.waitForNavigation({waitUntil:'load'}),page.evaluate(()=>loadLayout('TEST')).catch(e=>{if(!/Execution context was destroyed/.test(String(e)))throw e})]);
  await page.waitForFunction(()=>typeof State!=='undefined'&&State.structures.some(s=>s.id==='gt')&&window.ConquerWorld3D?.active?.()&&window.ConquerSiegePreview);
  await page.waitForTimeout(1000);
  await evalFile('layout.cjs');console.log(await evalFile('set.js'));await evalFile('actors.js');await evalFile('camera.js');await evalFile('siege.js');
  let start=0;
  for(const shot of plan.shots){
   const frames=sample?[0,Math.floor(shot.frames/2),shot.frames-1]:Array.from({length:shot.frames},(_,i)=>i);
   for(const i of frames){
    const u=i/(shot.frames-1),frame=start+i,v=shot.a.map((x,j)=>x+(shot.b[j]-x)*u);
    const data=await page.evaluate(({frame,v,shot,u})=>{cinemaSiege(shot.phase,shot.t0+(shot.t1-shot.t0)*u);return capture([frame,v,0,shot.light,0])},{frame,v,shot,u});
    fs.writeFileSync(path.join(out,'raw',name(frame)),Buffer.from(data,'base64'));
   }
   console.log(shot.id,start,start+shot.frames-1);start+=shot.frames;
  }
  assert.equal(start,474);
  if(errors.length)throw Error(errors.join('\n'));
  if(sample){console.log('Sample frames:',out);return}
  await evalFile('post.js');
  for(let i=0;i<plan.totalFrames;i++){
   const data=await page.evaluate(i=>post(i),i);
   fs.writeFileSync(path.join(out,'frames','v'+name(i)),Buffer.from(data,'base64'));
  }
  await page.evaluate(async()=>{
   window.buffers={};const ctx=new AudioContext(),catalog=ConquerSoundCatalog;
   const sources={winter1:ConquerMusicCatalog.find(s=>s.id==='winter1').url};
   for(const id of ['market','wind','bells','marching','training'])sources[id]=catalog[id].url;
   for(const [id,url] of Object.entries(sources)){const r=await fetch(url);if(!r.ok)throw Error('Missing audio '+id);buffers[id]=await ctx.decodeAudioData(await r.arrayBuffer())}
   await ctx.close();
  });
  console.log(await evalFile('sound.js'));
  const chunks=[];for(let i=0;i<4608000;i+=48000){const b64=await page.evaluate(i=>btoa(String.fromCharCode(...wavData.subarray(i,i+48000))),i);chunks.push(Buffer.from(b64,'base64'))}
  const pcm=Buffer.concat(chunks);assert.equal(pcm.length,4608000);fs.writeFileSync(path.join(out,'soundtrack.wav'),wav(pcm));
  if(errors.length)throw Error(errors.join('\n'));
 }finally{if(browser)await browser.close();await new Promise(r=>srv.close(r))}
 if(args.includes('--frames-only'))return;
 const blender=arg('--blender',process.env.BLENDER||'blender');
 const run=spawnSync(blender,['-b','--factory-startup','-P',path.join(__dirname,'mux.py'),'--',out],{stdio:'inherit'});
 if(run.error||run.status!==0)throw Error('Blender encoding failed: '+(run.error||run.status));
 const movie=path.join(out,'CONQUER_Teaser_v2.mp4');assert(fs.statSync(movie).size>0);console.log(movie);
}
run().catch(e=>{console.error(e);process.exitCode=1});
