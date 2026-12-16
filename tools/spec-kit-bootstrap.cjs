#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const RELEASE = 'git+https://github.com/github/spec-kit.git@v1.5.1';
const SKILLS = ['specify','clarify','plan','tasks','analyze','implement','converge'];
function run(cmd, args, cwd, capture = false) {
  const r = spawnSync(cmd, args, {cwd, encoding:'utf8', stdio: capture ? ['ignore','pipe','pipe'] : 'inherit'});
  if (r.error || r.status !== 0) throw new Error(cmd + ' failed: ' + (r.error?.message || r.stderr || r.status));
  return capture ? r.stdout.trim() : '';
}
function listFiles(root, relative) {
  const p = path.join(root, relative);
  const st = fs.lstatSync(p);
  if (st.isSymbolicLink()) throw new Error('Symlink rejected: ' + relative);
  if (st.isDirectory()) return fs.readdirSync(p).sort().flatMap(n => listFiles(root,path.join(relative,n)));
  if (!st.isFile()) throw new Error('Unsupported file: ' + relative);
  return [relative];
}
function assertSafeDestination(root, rel) {
  let p = root;
  for (const part of rel.split(path.sep)) {
    p = path.join(p,part);
    if (!fs.existsSync(p)) {
      // lstat also catches dangling symlinks.
      try { if (fs.lstatSync(p).isSymbolicLink()) throw new Error('Destination symlink: ' + p); }
      catch(e) { if(e.code !== 'ENOENT') throw e; }
      continue;
    }
    if (fs.lstatSync(p).isSymbolicLink()) throw new Error('Destination symlink: ' + p);
  }
}
function copyScaffold(stage, root) {
  const skillRoot = path.join('.agents','skills');
  const paths = listFiles(stage,'.specify').concat(fs.readdirSync(path.join(stage,skillRoot))
    .filter(n => n.startsWith('speckit-')).flatMap(n => listFiles(stage,path.join(skillRoot,n))));
  for (const rel of paths) {
    assertSafeDestination(root,rel);
    const dst = path.join(root,rel), src = path.join(stage,rel);
    if (fs.existsSync(dst) && (!fs.statSync(dst).isFile() || !fs.readFileSync(dst).equals(fs.readFileSync(src))))
      throw new Error('Existing file differs; no files copied: ' + rel);
  }
  for (const rel of paths) {
    const dst = path.join(root,rel);
    if (!fs.existsSync(dst)) {
      fs.mkdirSync(path.dirname(dst),{recursive:true});
      fs.copyFileSync(path.join(stage,rel),dst,fs.constants.COPYFILE_EXCL);
      fs.chmodSync(dst,fs.statSync(path.join(stage,rel)).mode & 0o777);
    }
  }
  return paths.length;
}
function verifySkills(stage) {
  for (const skill of SKILLS) {
    const p = path.join(stage,'.agents','skills','speckit-'+skill,'SKILL.md');
    if (!fs.existsSync(p) || !fs.readFileSync(p,'utf8').trim()) throw new Error('Missing official skill: '+skill);
  }
}
function main() {
  const root = run('git',['rev-parse','--show-toplevel'],process.cwd(),true);
  const branch = run('git',['branch','--show-current'],root,true);
  if (!branch || branch === 'main') throw new Error('Use a clean feature branch, not main or detached HEAD.');
  if (run('git',['status','--porcelain','--untracked-files=all'],root,true)) throw new Error('Commit or stash changes before bootstrap.');
  if (fs.existsSync(path.join(root,'.specify','init-options.json'))) throw new Error('Already initialized; use the upstream upgrade procedure.');
  const stage = fs.mkdtempSync(path.join(os.tmpdir(),'conquer-speckit-'));
  const constitution = path.join('.specify','memory','constitution.md');
  const cli = args => run('uvx',['--from',RELEASE,'specify',...args],stage);
  try {
    fs.mkdirSync(path.join(stage,path.dirname(constitution)),{recursive:true});
    fs.copyFileSync(path.join(root,constitution),path.join(stage,constitution));
    cli(['init','--here','--force','--non-interactive','--ignore-agent-tools','--integration','codex','--script','py']);
    if (!fs.readFileSync(path.join(stage,constitution)).equals(fs.readFileSync(path.join(root,constitution))))
      throw new Error('Upstream changed canonical constitution adapter.');
    cli(['preset','add','--dev',path.join(root,'docs','context','spec-kit-preset')]);
    verifySkills(stage);
    for (const name of ['spec-template','plan-template','tasks-template']) cli(['preset','resolve',name]);
    console.log('Copied '+copyScaffold(stage,root)+' staged files; review git status and generated diff. No runtime files or hooks copied.');
  } finally { fs.rmSync(stage,{recursive:true,force:true}); }
}
if (require.main === module) {try { main(); } catch(e) { console.error(e.message); process.exitCode=1; }}
module.exports={copyScaffold,verifySkills,RELEASE,SKILLS};
