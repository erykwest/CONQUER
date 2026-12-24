// Asset Lab visual audit: drives figures-lab.html (the audit engine is the Lab itself, src/asset-audit.js)
// and saves what it found for review.
//   node qa/asset-audit.mjs                     audit everything -> artifacts/asset-audit/
//   node qa/asset-audit.mjs --category=Fortificazioni --ids=castle:porta-pietra-l2
//   node qa/asset-audit.mjs --update-baseline   after reviewing the sheets: write qa/asset-audit-baseline.json
//   node qa/asset-audit.mjs --strict            also fail on new / changed renders (not only on failed checks)
// Env: ASSET_LAB_URL (default http://127.0.0.1:4173/figures-lab.html), QA_CHROME (Chromium executable).
// Output: report.json (every render, checks, signatures), report.md (findings), sheets/*.png (contact
// sheets: fortifications per family in every state, other categories in their default view).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import scope from './asset-audit-scope.cjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=name=>{const a=process.argv.find(x=>x.startsWith('--'+name+'='));return a?a.slice(name.length+3):null};
const flag=name=>process.argv.includes('--'+name);
const url=process.env.ASSET_LAB_URL||'http://127.0.0.1:4173/figures-lab.html';
const out=path.resolve(arg('out')||'artifacts/asset-audit');
const opts={category:arg('category')||undefined,family:arg('family')||undefined,ids:arg('ids')?.split(',')};
const changedSources=arg('sources')?.split(',').filter(Boolean)||[];
if(changedSources.length&&(flag('update-baseline')||opts.ids||opts.category||opts.family))
  throw Error('Incremental audit cannot overwrite the baseline or combine with manual filters');
// --shard=1/6: a sixth of the whole catalogue by measured time (scope.shardIds), for parallel CI jobs.
const shardArg=arg('shard'),shard=shardArg?shardArg.split('/').map(Number):null;
if(shard&&(changedSources.length||flag('update-baseline')||opts.ids||opts.category||opts.family))
  throw Error('A shard is a slice of the full audit: no baseline update, sources or manual filters');
fs.mkdirSync(path.join(out,'sheets'),{recursive:true});

const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROME||undefined,
  args:(process.env.AUDIT_ARGS??'--no-sandbox').split(' ').filter(Boolean)});
const errors=[];
try{
  const page=await browser.newPage({viewport:{width:1460,height:900},deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(String(e.stack||e)));
  page.on('console',message=>{if(message.text().startsWith('Asset audit progress:'))console.log(message.text())});
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>window.ConquerAssetAudit&&window.ConquerAssetCatalog?.engineReady,null,{timeout:120000});
  // Catalogue metadata is authoritative: source -> every affected entry (also across families).
  // If any source cannot be mapped, or a registry entry disappeared from the reviewed
  // baseline, run the complete audit rather than silently shrinking coverage.
  let auditMode='full',auditReason=changedSources.length?'unresolved incremental sources':'explicit/weekly/full audit';
  if(changedSources.length){
    let baselineEntries=null;
    try{
      baselineEntries=JSON.parse(fs.readFileSync(path.join(root,'qa/asset-audit-baseline.json'),'utf8')).entries;
    }catch(error){auditReason='baseline cannot be inspected: '+error.message}
    if(baselineEntries){
      const catalogue=await page.evaluate(()=>window.ConquerAssetAudit.catalog());
      const choice=scope.resolveTargets(catalogue,changedSources,baselineEntries);
      auditMode=choice.mode;auditReason=choice.reason;
      if(choice.mode==='incremental')opts.ids=choice.ids;
    }
  }
  let baselineForShard=null;
  if(shard){
    const catalogue=await page.evaluate(()=>window.ConquerAssetAudit.catalog());
    opts.ids=scope.shardIds(catalogue,shard[0]-1,shard[1]);
    auditMode='full-shard';auditReason='shard '+shard.join('/')+' of the full audit';
    baselineForShard=JSON.parse(fs.readFileSync(path.join(root,'qa/asset-audit-baseline.json'),'utf8')).entries||{};
    // Baseline entries whose asset left the catalogue belong to no shard: the first one reports them.
    if(shard[0]===1){
      const live=new Set(catalogue.map(x=>x.id));
      baselineForShard.__gone=Object.keys(baselineForShard).filter(k=>!live.has(k.split('|')[0]));
    }
  }
  console.log('Asset audit mode: '+auditMode+' | '+auditReason+
    (opts.ids?' | '+opts.ids.length+' catalogue entries':' | whole catalogue'));
  const t0=Date.now();
  // Images stay in the page (the sheets reuse them); report.json gets everything else.
  const report=await page.evaluate(async o=>{
    const r=await window.ConquerAssetAudit.run({...o,images:true,onProgress:(done,total,row)=>{
      if(done%50===0||done===total)console.log(`Asset audit progress: ${done}/${total} · ${row.id} · ${row.state||'default'}`);
    }});
    return{...r,results:r.results.map(({image,...rest})=>rest)};
  },opts);
  report.durationMs=Date.now()-t0;report.url=url;report.pageErrors=errors;
  report.families=scope.familyTimes(report.results);
  report.scope={mode:auditMode,reason:auditReason,sources:changedSources,selectedIds:opts.ids||null};
  if(baselineForShard){
    // The page skips the "disappeared" check on filtered runs; a shard does it for its own entries.
    const k=r=>r.id+'|'+(r.state??'')+(r.rotation?'|r'+r.rotation:'');
    const seen=new Set(report.results.map(k)),mine=new Set(opts.ids),gone=baselineForShard.__gone||[];
    delete baselineForShard.__gone;
    report.missing=[...Object.keys(baselineForShard).filter(b=>mine.has(b.split('|')[0])&&!seen.has(b)),...gone];
    report.summary.missing=report.missing.length;
  }
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,1));

  // Contact sheets: one per engine-staged family (all states: fortifications, L3 workshops), one per other category.
  const groups=await page.evaluate(o=>{
    const items=window.ConquerAssetCatalog.items.filter(x=>(!o.ids||o.ids.includes(x.id))&&(!o.category||x.category===o.category)&&(!o.family||x.family===o.family));
    const staged=items.filter(x=>x.kind==='castle'),famKeys=[...new Set(staged.map(x=>x.category+'|'+x.family))];
    const fam=famKeys.map(k=>{const [category,f]=k.split('|');return{name:category+'-'+f,family:f,category,states:'all'}});
    const cats=[...new Set(items.filter(x=>x.kind!=='castle').map(x=>x.category))].map(c=>({name:c,category:c,states:'default'}));
    return[...fam,...cats].map(g=>({...g,ids:items.filter(x=>x.category===g.category&&(!g.family||x.family===g.family)).map(x=>x.id)}));
  },opts);
  const sheets=[];
  for(const g of groups){
    const columns=g.states==='all'?undefined:8;
    const data=await page.evaluate(([ids,states,columns])=>window.ConquerAssetAudit.sheet({ids,states,columns}),[g.ids,g.states,columns]);
    const file=path.join('sheets',g.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-')+'.png');
    fs.writeFileSync(path.join(out,file),Buffer.from(data.split(',')[1],'base64'));sheets.push(file);
  }

  const s=report.summary;
  const md=['# Asset Lab — audit visivo','',`${report.generatedAt} · ${url} · ${(report.durationMs/1000).toFixed(1)} s`,'',
    `**Ambito:** ${auditMode} · ${auditReason}`,...(changedSources.length?['','Sorgenti modificate: '+changedSources.join(', ')]:[]),'',
    `**${s.renders} render** di ${s.entries} asset · ok ${s.ok} · **errori ${s.fail}** · avvisi ${s.warn} · noti ${s.known} · nuovi ${s.new} · cambiati ${s.changed} · spariti ${s.missing}`,'',
    '## Problemi','',...(report.findings.some(f=>f.level!=='known')?['| livello | asset | stato | controllo | dettaglio |','|---|---|---|---|---|',
      ...report.findings.filter(f=>f.level!=='known').map(f=>`| ${f.level} | ${f.title} | ${f.state??''} | ${f.name} | ${f.detail.replace(/\|/g,'/')} |`)]:['Nessuno.']),'',
    '## Problemi noti (deroghe in qa/asset-audit-baseline.json)','',
    ...(report.findings.some(f=>f.level==='known')?report.findings.filter(f=>f.level==='known').map(f=>`- ${f.title} · ${f.state??''} · ${f.name}: ${f.waived}`):['Nessuno.']),'',
    '## Da rivedere (nuovi / cambiati rispetto alla baseline)','',
    ...report.results.filter(r=>r.baseline!=='ok').map(r=>`- ${r.baseline}: ${r.title} · ${r.state??''}${r.baselineDistance!=null?' (distanza '+r.baselineDistance+')':''}`),
    ...(report.missing.length?['','## Spariti dalla baseline','',...report.missing.map(k=>'- '+k)]:[]),
    '','## Tempi per famiglia','','| famiglia | asset | catture del motore | altre viste | secondi | s/cattura |','|---|---:|---:|---:|---:|---:|',
    ...report.families.filter(f=>f.seconds>=1).map(f=>`| ${f.family.replace('|',' · ')} | ${f.entries} | ${f.captures} | ${f.views} | ${f.seconds} | ${f.secondsPerCapture??''} |`),
    '','## Fogli provini','',...sheets.map(f=>`- ${f}`),''].join('\n');
  fs.writeFileSync(path.join(out,'report.md'),md);

  if(flag('update-baseline')){
    const base=await page.evaluate(()=>window.ConquerAssetAudit.baseline());
    fs.writeFileSync(path.join(root,'qa/asset-audit-baseline.json'),JSON.stringify(base,null,1)+'\n');
    console.log('Baseline written: '+Object.keys(base.entries).length+' renders');
  }
  console.log(`Asset audit (${auditMode}): ${s.renders} renders, ${s.fail} failed, ${s.warn} warnings, ${s.new} new, ${s.changed} changed -> ${out}`);
  const strictFail=flag('strict')&&(s.new||s.changed||s.missing);
  if(errors.length)console.error('Page errors:\n'+errors.join('\n'));
  if(s.fail||errors.length||strictFail)process.exitCode=1;
}finally{await browser.close()}
