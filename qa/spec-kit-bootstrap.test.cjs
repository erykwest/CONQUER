'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {copyScaffold,verifySkills,SKILLS,RELEASE}=require('../tools/spec-kit-bootstrap.cjs');
function fixture(t) {
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'conquer-sdd-test-'));
  t.after(()=>fs.rmSync(temp,{recursive:true,force:true}));
  const stage=path.join(temp,'stage'), root=path.join(temp,'root');
  fs.mkdirSync(root);
  function put(dir,rel,content) {const f=path.join(dir,rel);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,content);}
  put(stage,'.specify/memory/constitution.md','canonical');
  for(const s of SKILLS) put(stage,'.agents/skills/speckit-'+s+'/SKILL.md','skill');
  return {stage,root,put};
}
test('copies only allowed scaffold, preserves existing identical constitution and runtime',t=>{
  const {stage,root,put}=fixture(t);
  put(root,'.specify/memory/constitution.md','canonical');
  put(root,'AGENTS.md','keep');
  put(stage,'AGENTS.md','overwrite');
  put(stage,'.codex/config.toml','hook');
  put(stage,'.agents/skills/unrelated/SKILL.md','ignore');
  verifySkills(stage);
  assert.equal(copyScaffold(stage,root),SKILLS.length+1);
  assert.equal(fs.readFileSync(path.join(root,'AGENTS.md'),'utf8'),'keep');
  assert.equal(fs.existsSync(path.join(root,'.codex')),false);
  assert.equal(fs.existsSync(path.join(root,'.agents/skills/unrelated')),false);
  verifySkills(root);
});
test('collision fails before copying any file',t=>{
  const {stage,root,put}=fixture(t);
  put(root,'.specify/memory/constitution.md','different');
  assert.throws(()=>copyScaffold(stage,root),/Existing file differs/);
  assert.equal(fs.existsSync(path.join(root,'.agents')),false);
});
test('missing official skill fails',t=>{
  const {stage}=fixture(t);
  fs.rmSync(path.join(stage,'.agents/skills/speckit-converge'),{recursive:true});
  assert.throws(()=>verifySkills(stage),/Missing official skill: converge/);
});
test('pinned release',()=>assert.match(RELEASE,/@v1\.5\.1$/));
