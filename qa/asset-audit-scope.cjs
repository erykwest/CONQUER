#!/usr/bin/env node
'use strict';
// P2.1: conservative file-to-Asset-Lab scope. Unknown/cross-cutting changes => FULL.
// The runtime catalogue (not this file) supplies actual asset IDs and families.
const fs=require('node:fs');
const REGISTRY_SOURCES=Object.freeze({
  'src/assets/animal-models.js':'animal:',
  'src/assets/industry-models.js':'model:ConquerIndustryModels:',
  'src/assets/scatter-model.js':'model:ConquerScatterModel:',
  'src/assets/house-models.js':'model:ConquerHouseModels:',
  'src/assets/ship-models.js':'model:ConquerShipModels:',
  'src/assets/fishing-models.js':'model:ConquerFishingModels:',
  'src/assets/shipyard-models.js':'model:ConquerShipyardModels:',
  'src/assets/waterside-models.js':'model:ConquerWatersideModels:'
});
const isImage=p=>/^src\/assets\/.+\.(svg|png)$/i.test(p)
  && !p.startsWith('src/assets/architecture/')
  && !p.startsWith('src/assets/sounds/')
  && !p.includes('_rotations/');
const isIgnored=p=>p.startsWith('docs/')||p==='README.md'
  ||p.startsWith('src/assets/sounds/')||p==='.gitignore';
// Interface-only files: the game's HUD, panels and menus. The Asset Lab never loads them, so they
// cannot change a render; they still get the gallery smoke test (mode "smoke"), not the audit.
const UI_ONLY_FILES=Object.freeze(['src/settlement-heraldry.js','src/settlement-panels.js']);
const isUiOnly=p=>/^src\/ui\/[A-Za-z0-9_./-]+$/.test(p)
  ||(/^src\/[A-Za-z0-9_-]+\.css$/.test(p))||UI_ONLY_FILES.includes(p);
// index.html is interface-only when no changed line loads code or styles or adds a drawing surface.
const RENDER_MARKUP=/<\s*(script|link|canvas|svg|iframe|object|embed)\b|\bsrc\s*=/i;
function isUiOnlyIndexDiff(patch){
  if(typeof patch!=='string'||!patch.trim())return false;
  const changed=patch.split('\n').filter(l=>/^[+-]/.test(l)&&!/^(\+\+\+|---)\s/.test(l));
  return changed.length>0&&!changed.some(l=>RENDER_MARKUP.test(l));
}
function planChanges(diff,{indexHtmlPatch}={}){
  if(typeof diff!=='string'||!diff.trim())return{mode:'full',sources:[],reason:'empty/unverifiable diff'};
  const sources=[],ui=[];
  for(const line of diff.trimEnd().split('\n')){
    const parts=line.replace(/\r$/,'').split('\t');
    if(parts.length!==2||!parts[1]||parts[1].includes('\n'))
      return{mode:'full',sources:[],reason:'unrecognised git status'};
    const [status,p]=parts;
    if(isIgnored(p))continue;
    if(status!=='M')return{mode:'full',sources:[],reason:'asset inventory or other path changed: '+p};
    if(isUiOnly(p)||(p==='index.html'&&isUiOnlyIndexDiff(indexHtmlPatch))){ui.push(p);continue}
    if((isImage(p)||Object.hasOwn(REGISTRY_SOURCES,p))&&/^[A-Za-z0-9_./-]+$/.test(p)){
      sources.push(p);
      continue;
    }
    return{mode:'full',sources:[],reason:'shared/unknown dependency: '+p};
  }
  const unique=[...new Set(sources)].sort();
  if(!unique.length&&ui.length)return{mode:'smoke',sources:[],reason:'interface only: '+ui.join(', ')};
  if(!unique.length)return{mode:'skip',sources:[],reason:'documentation/audio only'};
  if(unique.length>4)return{mode:'full',sources:[],reason:'more than four asset sources changed'};
  return{mode:'incremental',sources:unique,reason:'isolated existing asset sources'};
}
function resolveTargets(catalog,sources,baselineEntries){
  if(!Array.isArray(catalog)||!catalog.length||!Array.isArray(sources)||!sources.length)
    return{mode:'full',ids:[],reason:'catalogue/scope not available'};
  const ids=new Set();
  const baselineIds=new Set(Object.keys(baselineEntries||{}).map(k=>k.split('|')[0]));
  for(const source of sources){
    if(!isImage(source)&&!Object.hasOwn(REGISTRY_SOURCES,source))
      return{mode:'full',ids:[],reason:'unapproved runtime source: '+source};
    let matched;
    if(isImage(source)){
      matched=catalog.filter(x=>x.kind==='file'&&x.source===source&&x.id==='file:'+source);
    }else{
      const prefix=REGISTRY_SOURCES[source];
      matched=catalog.filter(x=>x.source===source&&x.id.startsWith(prefix));
      const old=[...baselineIds].filter(id=>id.startsWith(prefix));
      if(!old.length)return{mode:'full',ids:[],reason:'no reviewed baseline IDs for '+source};
      const present=new Set(matched.map(x=>x.id));
      if(old.some(id=>!present.has(id)))
        return{mode:'full',ids:[],reason:'previous registry asset disappeared: '+source};
    }
    if(!matched.length)return{mode:'full',ids:[],reason:'no catalogue entries for '+source};
    for(const item of matched)ids.add(item.id);
  }
  return ids.size?{mode:'incremental',ids:[...ids].sort(),reason:'catalogue source IDs resolved'}:
    {mode:'full',ids:[],reason:'empty asset ID set'};
}
function formatOutput(p){
  return ['visual_needed='+(p.mode==='skip'?'false':'true'),
    'audit_mode='+p.mode,'audit_sources='+p.sources.join(',')].join('\n')+'\n';
}
if(require.main===module){
  const args=process.argv.slice(2),diffAt=args.indexOf('--diff'),outputAt=args.indexOf('--github-output');
  const indexAt=args.indexOf('--index-patch');
  const output=outputAt>=0?args[outputAt+1]:process.env.GITHUB_OUTPUT;
  if(!output){console.error('--github-output is required');process.exit(1)}
  let plan;
  try{
    if(diffAt<0||!args[diffAt+1])throw Error('--diff missing');
    let indexHtmlPatch;
    try{if(indexAt>=0&&args[indexAt+1])indexHtmlPatch=fs.readFileSync(args[indexAt+1],'utf8')}catch{}
    plan=planChanges(fs.readFileSync(args[diffAt+1],'utf8'),{indexHtmlPatch});
  }catch(e){plan={mode:'full',sources:[],reason:'cannot inspect diff: '+e.message}}
  fs.appendFileSync(output,formatOutput(plan));
  console.log('Asset audit scope: '+JSON.stringify(plan));
}
// Full audits are split by measured time, not by number of entries. Seconds per render on the CI
// runners (median of six full audits, 23-24/12/2026): an engine capture costs the same in every
// state, anything else (3D meshes, models, figures, files) is about 75 times cheaper. The report
// lists the real times per family ("Tempi per famiglia"): update these numbers when they drift.
const COST=Object.freeze({capture:2.3,view:.03,
  families:Object.freeze({'Fortificazioni|Torri':2.2,'Fortificazioni|Mura':2.55,'Fortificazioni|Porte':2.85,
    'Fortificazioni|Torri su bordo collina':1.3}),
  // The gallery test (qa/asset-catalog-browser.mjs) runs in the last shard, before its slice of the audit.
  gallery:445});
const familyOf=x=>(x.category||'')+'|'+(x.family||'');
const isCapture=(x,state)=>x.kind==='castle'&&state!=='3d';
function entryCost(x){
  const states=Array.isArray(x.states)&&x.states.length?x.states.map(s=>s&&s.id):[null];
  const capture=COST.families[familyOf(x)]??COST.capture;
  return states.reduce((a,s)=>a+(isCapture(x,s)?capture:COST.view),0);
}
// What must stay in one shard: an entry with all its states, and the levels of one variant
// (`levelGroup`, from the audit engine), the only entries that cross checks compare with each other.
// The units, kept in catalogue order family by family, are laid on one time line and cut into
// `count` equal parts: a family is split only where a cut falls, into neighbouring shards.
function shardIds(catalog,index,count){
  if(!Number.isInteger(count)||count<1||!Number.isInteger(index)||index<0||index>=count)
    throw Error('bad shard '+index+'/'+count);
  const families=new Map();
  for(const x of catalog){
    const f=familyOf(x),u=x.levelGroup?'levels:'+x.levelGroup:'id:'+x.id;
    if(!families.has(f))families.set(f,new Map());
    const units=families.get(f);
    if(!units.has(u))units.set(u,{ids:[],cost:0});
    const unit=units.get(u);unit.ids.push(x.id);unit.cost+=entryCost(x);
  }
  const units=[...families.values()].flatMap(f=>[...f.values()]);
  const part=(units.reduce((a,u)=>a+u.cost,0)+COST.gallery)/count,ids=[];
  let at=0;
  for(const u of units){
    if(Math.min(count-1,Math.floor((at+u.cost/2)/part))===index)ids.push(...u.ids);
    at+=u.cost;
  }
  return ids.sort();
}
// Real times of a finished audit, per family, slowest first (results of ConquerAssetAudit.run).
function familyTimes(results){
  const out=new Map();
  for(const r of results){
    const f=familyOf(r);
    if(!out.has(f))out.set(f,{family:f,ids:new Set(),captures:0,views:0,captureMs:0,viewMs:0});
    const e=out.get(f),kind=isCapture(r,r.state)?'capture':'view';
    e.ids.add(r.id);e[kind+'s']++;e[kind+'Ms']+=r.ms||0;
  }
  return[...out.values()].map(({ids,captureMs,viewMs,...e})=>({...e,entries:ids.size,
    seconds:+((captureMs+viewMs)/1000).toFixed(1),
    secondsPerCapture:e.captures?+(captureMs/1000/e.captures).toFixed(2):null}))
    .sort((a,b)=>b.seconds-a.seconds||(a.family<b.family?-1:1));
}
module.exports={REGISTRY_SOURCES,isImage,isUiOnly,isUiOnlyIndexDiff,planChanges,resolveTargets,formatOutput,COST,entryCost,shardIds,familyTimes};
