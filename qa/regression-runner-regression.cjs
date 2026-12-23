'use strict';
// tools/run-regressions.cjs runs the whole suite in settlement-qa: it must never lose a test, a
// failure or a name, and tests that measure real time must have the machine to themselves.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const {discover,plan,runSuite,SOLO,HEAVY}=require('../tools/run-regressions.cjs');
const root=path.resolve(__dirname,'..');

// Tests that read a real clock run alone, or are listed here because contention cannot fail them.
const CLOCK_SAFE=new Map([
 ['asset-catalog','reads the source text of a frozen clock'],
 ['campaign','replaces the clocks to prove that the engine never reads them'],
 ['campaign-battle','replaces the clocks to prove that the engine never reads them'],
 ['campaign-siege','replaces the clocks to prove that the engine never reads them'],
 ['campaign-opponent','prints durations, asserts none'],
 ['combat-engage','limit of 20 s against a route search that never ends'],
 ['terraforming','limits of 10 s for work that takes less than 0.3 s'],
 ['wolves','uses a fake clock'],
 ['regression-runner','this file'],
]);
const files=discover(root),name=f=>f.slice(3,-'-regression.cjs'.length);
for(const file of files){
 if(!/performance\.now|Date\.now|hrtime/.test(fs.readFileSync(path.join(root,file),'utf8')))continue;
 assert.ok(SOLO.includes(file)||CLOCK_SAFE.has(name(file)),file+' reads a real clock: add it to SOLO in tools/run-regressions.cjs, or to CLOCK_SAFE here with the reason');
}
for(const key of CLOCK_SAFE.keys())assert.ok(files.includes('qa/'+key+'-regression.cjs'),'stale CLOCK_SAFE entry '+key);
assert.deepEqual(HEAVY.filter(f=>!files.includes(f)),[],'stale HEAVY entries');
assert.throws(()=>plan(['qa/a-regression.cjs'],{solo:['qa/gone-regression.cjs']}),/do not exist: qa\/gone/,'a renamed SOLO test cannot slip into the pool');
assert.deepEqual(plan(['a','b','c','d'],{solo:['c'],heavy:['d']}),{solo:['c'],pool:['d','a','b']});

const temp=fs.mkdtempSync(path.join(os.tmpdir(),'conquer-runner-qa-'));
(async()=>{
 fs.mkdirSync(path.join(temp,'qa'));fs.mkdirSync(path.join(temp,'tools'));
 fs.copyFileSync(path.join(root,'tools/run-regressions.cjs'),path.join(temp,'tools/run-regressions.cjs'));
 const test=(file,body)=>fs.writeFileSync(path.join(temp,file),"const fs=require('node:fs');"+body);
 const run=()=>spawnSync(process.execPath,['tools/run-regressions.cjs','--jobs','2'],{cwd:temp,encoding:'utf8'});
 // Each solo test needs the previous one finished; each pool test needs all of them finished.
 [...SOLO].sort().forEach((file,i)=>test(file,`if(${i}&&!fs.existsSync('solo${i-1}'))process.exit(1);setTimeout(()=>fs.writeFileSync('solo${i}',''),50)`));
 // The two meet only if they are running at the same time.
 const meet=(me,other)=>`if(!fs.existsSync('solo${SOLO.length-1}'))process.exit(1);fs.writeFileSync('${me}','');
  let n=0;const t=setInterval(()=>{if(fs.existsSync('${other}')){clearInterval(t);console.log('${me} met ${other}')}else if(++n>400)process.exit(1)},50)`;
 test('qa/pool-a-regression.cjs',meet('a','b'));test('qa/pool-b-regression.cjs',meet('b','a'));
 let r=run();
 assert.equal(r.status,0,r.stdout+r.stderr);
 assert.match(r.stdout,/a met b/);assert.match(r.stdout,/b met a/);
 assert.match(r.stdout,/All deterministic regressions passed\./);

 test('qa/bad-assert-regression.cjs',"console.log('useful detail');throw Error('broken rule')");
 test('qa/bad-exit-regression.cjs','process.exitCode=3');
 test('qa/bad-kill-regression.cjs',"process.kill(process.pid,'SIGKILL')");
 test('qa/bad-syntax-regression.cjs','}');
 r=run();
 assert.equal(r.status,1,'one failure is enough to fail the job');
 const errors=r.stdout.match(/^::error file=\S+?::/gm);
 assert.deepEqual(errors.sort(),['assert','exit','kill','syntax'].map(x=>`::error file=qa/bad-${x}-regression.cjs::`),'every failing test is named');
 assert.match(r.stdout,/FAIL qa\/bad-assert[^\n]*\nuseful detail\n[\s\S]*broken rule/,'the output of a failing test is kept');
 assert.match(r.stdout,/PASS qa\/pool-b/,'tests after a failure still run');
 assert.match(r.stderr,/4 deterministic regression\(s\) failed/);

 test('qa/hung-regression.cjs','setInterval(()=>{},1000)');
 const [hung]=await runSuite(temp,{solo:[],pool:['qa/hung-regression.cjs']},{timeout:500,log(){}});
 assert.equal(hung.ok,false);assert.match(hung.reason,/no result after 0\.5 s/,'a hung test is named instead of eating the job limit');
 console.log('PASS regression runner: '+files.length+' tests planned once; '+SOLO.length+' alone; every failure named; hung tests stopped.');
})().finally(()=>fs.rmSync(temp,{recursive:true,force:true}));
