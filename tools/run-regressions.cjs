#!/usr/bin/env node
'use strict';
// The complete deterministic suite: every qa/*-regression.cjs, each in its own process.
// Tests that assert on real elapsed time run first, one at a time on an idle machine; all the
// others share a pool of processes. A failure never stops the run and is reported by name.
// Usage: node tools/run-regressions.cjs [--jobs N]   (default: one process per core)
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process');

// Real-time limits with little margin: CPU contention alone would turn these red.
const SOLO=[
  'qa/founding-regression.cjs', // 100 ms per planning slice
  'qa/combat-formation-ai-regression.cjs', // 1 ms of AI per tick
  'qa/combat-formation-commander-regression.cjs', // 1 ms per commander think
  'qa/combat-formation-strategist-regression.cjs', // 1.5 ms of processor per tick for two strategists
];
// Slowest first, so that no long test starts when the pool is about to finish. Only a hint on
// the order: a missing or outdated entry costs time, never coverage.
const HEAVY=['hills-zone','stream-count','campaign-campal','biome-recipes','hydrology-network','plains-woods','regional-surroundings',
  'swamp-balance','regional-boundary-drainage','stream-hierarchy','valley-hills','sporadic-hills','settlement-freshwater',
  'regional-mountain-placement','landscape-order','island-coast','organic-hills','campaign-opponent','combat-sectors',
  'boundary-river','marsh','woodland-density'].map(name=>'qa/'+name+'-regression.cjs');
// In CI a hung test must be named before the 15-minute job limit cancels everything; the slowest
// one takes about 190 s there. No limit elsewhere: on a busy PC a healthy test can take longer.
const TEST_TIMEOUT_MS=process.env.CI?10*60*1000:0;

function discover(root){
  return fs.readdirSync(path.join(root,'qa')).filter(f=>f.endsWith('-regression.cjs')).sort().map(f=>'qa/'+f);
}

function plan(files,{solo=SOLO,heavy=HEAVY}={}){
  const missing=solo.filter(f=>!files.includes(f));
  if(missing.length)throw Error('SOLO lists tests that do not exist: '+missing.join(', '));
  const rank=f=>{const i=heavy.indexOf(f);return i<0?heavy.length:i};
  return{solo:files.filter(f=>solo.includes(f)),
    pool:files.filter(f=>!solo.includes(f)).sort((a,b)=>rank(a)-rank(b))};
}

function runTest(root,file,timeout,running){
  return new Promise(resolve=>{
    const start=Date.now(),output=[];let error=null,timedOut=false;
    const child=spawn(process.execPath,[file],{cwd:root,stdio:['ignore','pipe','pipe']});
    running.set(file,child);
    const timer=timeout?setTimeout(()=>{timedOut=true;child.kill('SIGKILL')},timeout):null;
    child.stdout.on('data',d=>output.push(d));child.stderr.on('data',d=>output.push(d));
    child.on('error',e=>{error=e});
    child.on('close',(code,signal)=>{
      clearTimeout(timer);running.delete(file);
      const reason=error?'could not start: '+error.message:timedOut?'no result after '+timeout/1000+' s':
        signal?'killed by '+signal:code?'exit code '+code:null;
      resolve({file,ok:!reason,reason,ms:Date.now()-start,output:Buffer.concat(output).toString('utf8')});
    });
  });
}

async function runSuite(root,{solo,pool},{jobs=os.availableParallelism(),timeout=TEST_TIMEOUT_MS,log=console.log,running=new Map()}={}){
  const results=[];
  const lane=async queue=>{
    for(let file;(file=queue.shift());){
      const r=await runTest(root,file,timeout,running);results.push(r);
      // One write per test: the output of tests running together never interleaves.
      log(`::group::${r.ok?'PASS':'FAIL'} ${file} (${(r.ms/1000).toFixed(1)} s${r.ok?'':', '+r.reason})\n${r.output.trimEnd()}\n::endgroup::`);
    }
  };
  await lane([...solo]);
  const queue=[...pool];
  await Promise.all(Array.from({length:Math.max(1,Math.min(jobs,queue.length))},()=>lane(queue)));
  return results;
}

async function main(args){
  const root=path.resolve(__dirname,'..'),i=args.indexOf('--jobs');
  const jobs=i<0?os.availableParallelism():Number(args[i+1]);
  if(!Number.isInteger(jobs)||jobs<1||args.length!==(i<0?0:2))throw Error('usage: run-regressions.cjs [--jobs N]');
  const files=discover(root),order=plan(files),running=new Map(),start=Date.now();
  // A cancelled job must say what it was waiting for.
  for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{
    console.log('Interrupted by '+signal+' while running: '+[...running.keys()].join(', '));
    for(const child of running.values())child.kill('SIGKILL');
    process.exit(1);
  });
  console.log(`${files.length} deterministic regressions: ${order.solo.length} alone, then ${order.pool.length} on ${jobs} processes.`);
  const results=await runSuite(root,order,{jobs,running});
  const seconds=ms=>(ms/1000).toFixed(1)+' s',failed=results.filter(r=>!r.ok);
  console.log('Slowest: '+[...results].sort((a,b)=>b.ms-a.ms).slice(0,10).map(r=>r.file.slice(3,-15)+' '+seconds(r.ms)).join(', '));
  console.log(`Total ${seconds(Date.now()-start)} for ${seconds(results.reduce((sum,r)=>sum+r.ms,0))} of tests.`);
  for(const r of failed)console.log(`::error file=${r.file}::${r.file} failed (${r.reason})`);
  if(results.length!==files.length)throw Error(`only ${results.length} of ${files.length} regressions ran`);
  if(failed.length)throw Error(failed.length+' deterministic regression(s) failed.');
  console.log('All deterministic regressions passed.');
}

if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={discover,plan,runSuite,SOLO,HEAVY};
