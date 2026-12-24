#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const dir=path.join(root,'.github/workflows');
const workflows=fs.readdirSync(dir).filter(x=>x.endsWith('.yml')).sort();
// Inventory: the named owners must survive; new workflows may be added freely
// (each one is still held to the per-workflow contracts below).
const inventory=['asset-lab-regression.yml','builder-menu-regression.yml','camp-regression.yml','campaign-regression.yml','cans-regression.yml',
 'circle-regression.yml','codex-wiki.yml','combat-regression.yml','construction-props-regression.yml','context-governance.yml',
 'converge-regression.yml','crime-regression.yml','cutaway-floors-regression.yml','earthworks-regression.yml',
 'economy-flows-regression.yml','gate-six-sockets-regression.yml','main-fixes-regression.yml','march-regression.yml',
 'panels-browser-preview.yml','perf.yml','road-magnet-regression.yml','runtime-integrity.yml','sea-regression.yml',
 'settlement-routing-spawn.yml','tower-variants-regression.yml','wardrobe-regression.yml',
 'work-anim-regression.yml'];
for(const name of inventory)assert.ok(workflows.includes(name),'workflow inventory lost '+name);
const f=name=>read('.github/workflows/'+name);
for(const name of workflows){
  const s=f(name);
  assert.match(s,/^concurrency:/m,'missing cancellation configuration in '+name);
  assert.ok(s.includes("github.event.pull_request.number || github.ref"),name+' must isolate PR refs');
  assert.ok(s.includes("cancel-in-progress: ${{ github.event_name == 'pull_request' }}"),name+' must not cancel completed/main/scheduled verification');
  // Least privilege: every workflow declares a read-only token explicitly.
  assert.match(s,/^permissions:\n  contents: read$/m,name+' must declare permissions: contents: read');
}
// P2.3: no push triggers pointing to deleted remote branches (verified 2026-11-06).
// Preserve push validation on main, PR coverage on all seven specialist workflows.
for(const name of ['camp-regression.yml','gate-six-sockets-regression.yml','sea-regression.yml']){
  const workflow=f(name);
  assert.doesNotMatch(workflow,/^  push:/m,name+' has an obsolete push-only branch');
  assert.match(workflow,/^  pull_request:/m,name+' lost PR validation');
}
for(const name of ['cans-regression.yml','circle-regression.yml','combat-regression.yml','runtime-integrity.yml']){
  const workflow=f(name);
  assert.match(workflow,/^  push:\n    branches: \[main\]/m,name+' must retain main push only');
  assert.match(workflow,/^  pull_request:/m,name+' lost PR validation');
}
const action=read('.github/actions/playwright-setup/action.yml');
for(const item of ['playwright@1.56.1','actions/cache@v6','~/.cache/ms-playwright','~/.npm','npx playwright install chromium','npx playwright install-deps chromium','chromium.launch({headless:true})'])
 assert.ok(action.includes(item),'shared browser setup missing '+item);
for(const name of ['asset-lab-regression.yml','campaign-regression.yml','converge-regression.yml','main-fixes-regression.yml','panels-browser-preview.yml','codex-wiki.yml']){
 const s=f(name);
 assert.ok(s.includes('./.github/actions/playwright-setup'),name+' bypasses shared Chromium cache');
 assert.ok(s.includes('.github/actions/playwright-setup/action.yml'),name+' does not rerun when browser action changes');
 assert.ok(!s.includes('playwright@1.55.0'),name+' still installs old browser version');
}
const settle=f('settlement-routing-spawn.yml');
assert.ok(settle.includes("node qa/ci-p1-regression.cjs"),'P1 guard must execute on every PR');
assert.ok(settle.includes("grep -Evq '^(docs/|.*\\.md$)'"),'every non-docs PR (3D world/castle included) must receive the complete suite');
const asset=f('asset-lab-regression.yml');
assert.ok(asset.includes('needs: asset-lab')&&asset.includes("if: needs.asset-lab.outputs.visual_needed == 'true'"),'Asset Lab must skip expensive visual audit only for non-visual PRs');
assert.ok(asset.includes('audit_mode=full')&&asset.includes('node qa/asset-audit-scope.cjs')&&asset.includes('audit_sources'), 'asset scope must fail safe and publish explicit audit mode');
assert.ok(asset.includes('workflow_dispatch:')&&asset.includes('schedule:'),'visual audit must remain manually and periodically exhaustive');
assert.ok(asset.includes('node qa/asset-audit-scope-regression.cjs'),'asset scope guards must run before browser');
assert.ok(asset.includes('src/settlement-world3d.js'), 'world3d must be covered by Asset Lab audit');
assert.ok(asset.includes('node qa/asset-audit.mjs'),'retain exhaustive asset audit');
const main=f('main-fixes-regression.yml'),gate=f('gate-six-sockets-regression.yml');
for(const [name,s] of [['main-fixes',main],['gate',gate]])assert.ok(!s.includes('for test in qa/*-regression.cjs')&&!s.includes('run-regressions.cjs'),name+' repeats P0 complete suite');
assert.ok(!main.includes('node qa/asset-audit.mjs'),'Asset Lab audit must have one CI owner');
assert.ok(!main.includes('node tools/context-guard.cjs'),'Context pyramid guard must have one CI owner');
assert.ok(!gate.includes('settlement-all:'),'Gate workflow still repeats full suite');
// The WebGPU compositor of the Canvas scene caches was retired with them (D-RENDER-3D-261111).
assert.ok(!workflows.includes('webgpu-smoke.yml'),'no WebGPU smoke workflow: there is no Canvas scene to composite');
assert.ok(!f('combat-regression.yml').includes('  pull_request:\npermissions:'),'Combat PR must be path filtered');
for(const name of ['combat-regression.yml','economy-flows-regression.yml'])assert.ok(!f(name).includes('node qa/save-safety-regression.cjs'),name+' duplicates always-on Runtime integrity');
assert.ok(f('runtime-integrity.yml').includes('node qa/save-safety-regression.cjs'),'never drop save safety coverage');
assert.ok(f('context-governance.yml').includes('node tools/context-guard.cjs'),'never drop documentation governance');
assert.ok(settle.includes('qa/*-regression.cjs'),'complete deterministic tests must stay available');

// P2.4: deterministic test ownership where the canonical workflow runs on EVERY PR.
// The always-on owners must never acquire PR path filters: otherwise specialist
// removal would leave parts of the repository untested.
const p24Runtime=f('runtime-integrity.yml'),p24Codex=f('codex-wiki.yml');
assert.match(p24Runtime,/^  pull_request:\npermissions:/m,'Runtime integrity must run on every PR for Codex deduplication');
assert.match(settle,/^  pull_request:\n    branches: \[main\]/m,'settlement-qa must run on every PR into main');
for(const cmd of [
 'node qa/codex-catalog-regression.cjs',
 'node qa/codex-wiki-regression.cjs',
 'node tools/export-codex.cjs --check',
 'node qa/codex-obsidian-regression.cjs',
 'node qa/codex-vault-import-regression.cjs',
 'node tools/export-codex-content.cjs --check'
]){
 assert.ok(p24Runtime.includes(cmd),'always-on Runtime integrity lost Codex owner: '+cmd);
 assert.ok(!p24Codex.includes(cmd),'Codex browser duplicates always-on deterministic check: '+cmd);
}
assert.ok(p24Codex.includes('node qa/codex-wiki-browser.mjs')&&p24Codex.includes('qa/codex-wiki-browser-checks.cjs'),
 'Codex Wiki browser still needs browser test and changes to its check module');
for(const test of ['qa/main-road-finalization-regression.cjs','qa/settlement-routing-spawn-regression.cjs']){
 assert.ok(settle.includes('node '+test),'always-on settlement QA lost regression: '+test);
 assert.ok(!main.includes('node '+test),'main-fixes repeats always-on settlement QA: '+test);
}
assert.ok(!f('camp-regression.yml').includes('node qa/settlement-routing-spawn-regression.cjs'),
 'camp repeats always-on settlement routing/spawn');
for(const test of ['qa/webgl-error-poll-regression.cjs','qa/paused-render-regression.cjs'])
 assert.ok(main.includes('node '+test),'main-fixes lost renderer-specific safety check: '+test);
for(const test of ['qa/camp-regression.cjs','qa/wolves-regression.cjs','qa/patrol-regression.cjs'])
 assert.ok(f('camp-regression.yml').includes('node '+test),'camp lost behavioral regression: '+test);
console.log('PASS CI P2.4: six Codex checks retained by all-PR runtime owner, routing/spawn checks retained by all-PR settlement owner; specialist browser, renderer and camp coverage preserved.');

// Audit hardening (13/11/2026).
// Runtime syntax covers nested src modules and api handlers, not only src/*.js.
assert.ok(p24Runtime.includes("find src -type f \\( -name '*.js' -o -name '*.mjs' \\)")&&p24Runtime.includes("find api -maxdepth 1 -type f -name '*.js'"),
 'Runtime integrity must syntax-check src/**/*.js, src/**/*.mjs and api/*.js');
// Browser workflows run weekly and on demand, so path filters cannot hide breakage forever.
for(const name of ['main-fixes-regression.yml','panels-browser-preview.yml','converge-regression.yml','codex-wiki.yml','asset-lab-regression.yml','campaign-regression.yml']){
 const s=f(name);
 assert.match(s,/^  workflow_dispatch:/m,name+' needs manual dispatch');
 assert.match(s,/^  schedule:\n    - cron: '/m,name+' needs a weekly schedule');
}
assert.ok(!asset.includes("github.head_ref == 'feature/stonecolor'"),'Stonecolor snapshots must not be gated on the merged feature branch');
// Performance benchmarks: manual only, shared Playwright, Chrome for channel:'chrome', reports uploaded.
const perf=f('perf.yml');
assert.match(perf,/^on:\n  workflow_dispatch:/m,'perf.yml must be manual');
assert.doesNotMatch(perf,/^  (pull_request|push|schedule):/m,'perf.yml must stay workflow_dispatch only');
assert.ok(perf.includes('./.github/actions/playwright-setup')&&perf.includes('npx playwright install --with-deps chrome')&&perf.includes("channel:'chrome'"),'perf.yml must provide Chrome on top of the shared setup');
assert.ok(perf.includes('path: output/playwright/'),'perf.yml must upload output/playwright');
const perfScripts=fs.readdirSync(path.join(root,'qa')).filter(x=>x.endsWith('-performance.cjs'));
assert.ok(perfScripts.length>=5,'performance benchmarks missing');
for(const script of perfScripts)assert.ok(perf.includes('qa/'+script),'perf.yml does not run qa/'+script);

// Orphan guard: every qa/*.cjs|*.mjs is run (or watched) by a workflow, is a
// *-regression.cjs covered by the complete-suite glob, or is an allowlisted helper.
const allWorkflowText=workflows.map(f).join('\n');
const qaRefs=[...new Set(allWorkflowText.match(/qa\/[A-Za-z0-9_.*-]+/g)||[])];
const globRe=g=>new RegExp('^'+g.replace(/[.+?^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'[^/]*')+'$');
const qaRefRes=qaRefs.map(globRe);
const orphanAllowlist=new Map([
 ['construction-fixture.cjs','helper required by several *-regression.cjs'],
 ['codex-wiki-browser-checks.cjs','helper imported by qa/codex-wiki-browser.mjs'],
 ['asset-audit-scope.cjs','helper run by Asset Lab scope selection'],
 // Browser smokes of the workflows retired in CI P0 (clay-browser-smoke.yml,
 // urban-local-preview.yml). Kept for manual local runs against
 // `python3 -m http.server 4173`; not wired into CI because they have not been
 // re-validated against current main (main-fixes already smoke-tests the UI).
 ['clay-browser-regression.mjs','manual: retired clay-browser-smoke.yml'],
 ['urban-local-preview.mjs','manual: retired urban-local-preview.yml'],
 // PNG preview generators from #202 (no assertions): sheets for judging 2D animals and horses by eye.
 ['animal-preview.mjs','manual: writes output/animal-preview/*.png'],
 ['horse-preview.mjs','manual: writes output/horse-preview/*.png'],
]);
const orphans=[];
for(const file of fs.readdirSync(path.join(root,'qa')).filter(x=>/\.(cjs|mjs)$/.test(x))){
 if(file.endsWith('-regression.cjs'))continue; // complete suite: qa/*-regression.cjs
 if(orphanAllowlist.has(file))continue;
 if(!qaRefRes.some(re=>re.test('qa/'+file)))orphans.push('qa/'+file);
}
assert.deepEqual(orphans,[],'QA scripts not run by any workflow (wire them or allowlist with a reason): '+orphans.join(', '));
// The guard above reads path filters too, and 'qa/**' matches everything: a step that disappears must fail here.
assert.match(f('campaign-regression.yml'),/^ +run: node qa\/campaign-browser\.mjs$/m,'campaign-regression.yml does not run the browser test of the campaign');
for(const helper of orphanAllowlist.keys())assert.ok(fs.existsSync(path.join(root,'qa',helper)),'stale orphan allowlist entry qa/'+helper);
console.log('PASS CI hardening: read-only permissions on '+workflows.length+' workflows; weekly browser runs; manual perf workflow; no orphan QA scripts.');
console.log('PASS CI P1: '+workflows.length+' concurrent workflows; 8 cached browser jobs; no duplicate full deterministic runners; preserved risk, economy, runtime and governance tests.');
