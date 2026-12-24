'use strict';
// Script-load guard (BOOT-SCRIPTS-261223). A page script that does not arrive must stop the game before
// it boots or saves. The 2026-12-22 "early founding" stall was settlement-economy.js refused by a busy
// local static server: the game ran on without it, the founding charter was a silent no-op and the well
// stayed a building site for ever (no page error at all). Runs the real inline guard of index.html, the
// real bootstrap line and the real saveBlocked/saveLocal/saveCloud against simulated failed <script> tags.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const root=__dirname+'/../';
const read=p=>fs.readFileSync(root+p,'utf8');

(async()=>{
// 1. The guard is an inline script that runs before the first page script.
const html=read('index.html');
const inline=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].find(m=>m[1].includes('__CONQUER_SCRIPT_LOAD_FAILURES__'));
assert.ok(inline,'index.html has an inline script-load guard');
assert.ok(inline.index<html.search(/<script\s+src=/),'the guard is registered before the first <script src>');

// Minimal DOM: elements, ids, window/document listeners. The page is still in <head> (no body).
function page(){
  const byId=new Map(),winListeners=[],docListeners={};let reloads=0;
  const register=el=>{if(el.id)byId.set(el.id,el);el.children.forEach(register)};
  const element=tag=>({tagName:tag.toUpperCase(),children:[],style:{},attrs:{},id:'',textContent:'',
    setAttribute(k,v){this.attrs[k]=String(v)},getAttribute(k){return Object.hasOwn(this.attrs,k)?this.attrs[k]:null},
    append(...kids){for(const kid of kids){this.children.push(kid);if(this.attached){kid.attached=true;register(kid)}}}});
  const wrap=element('div');wrap.id='wrap';
  const document={body:null,createElement:element,getElementById:id=>byId.get(id)??null,
    addEventListener(type,fn){(docListeners[type]??=[]).push(fn)}};
  const window={addEventListener(type,fn,capture){winListeners.push({type,fn,capture})}};
  const ctx={window,document,location:{reload(){reloads++}}};
  vm.runInNewContext(inline[1],ctx);
  return {window,document,winListeners,
    attachBody(){const body=element('body');body.attached=true;body.append(wrap);register(wrap);document.body=body;
      const fns=docListeners.DOMContentLoaded||[];docListeners.DOMContentLoaded=[];fns.forEach(fn=>fn())},
    error(target){for(const l of winListeners)if(l.type==='error')l.fn({target})},
    script:src=>{const el=element('script');el.setAttribute('src',src);return el},
    alert:()=>byId.get('scriptLoadError')??null,text:()=>byId.get('scriptLoadErrorText')?.textContent??'',
    wrap,reloads:()=>reloads};
}
const p=page();
const failures=()=>[...p.window.__CONQUER_SCRIPT_LOAD_FAILURES__];
assert.deepEqual(failures(),[],'nothing failed yet');
assert.ok(p.winListeners.some(l=>l.type==='error'&&l.capture===true),'resource errors do not bubble: the listener must capture');

// Not boot files: runtime errors (target = window), images, third-party modules.
p.error(p.window);
const img={tagName:'IMG',getAttribute:()=>'./src/x.png'};p.error(img);
p.error(p.script('https://esm.sh/@supabase/supabase-js@2.117.1'));
assert.deepEqual(failures(),[],'only own ./src/ scripts count');

// A head script fails before <body> exists: recorded now, shown once the body is parsed.
p.error(p.script('./src/regional-demo.js?v=1'));
assert.deepEqual(failures(),['src/regional-demo.js']);
assert.equal(p.alert(),null,'no body yet');
p.attachBody();
const box=p.alert();
assert.ok(box,'the alert appears at DOMContentLoaded');
assert.equal(box.getAttribute('role'),'alert');
assert.ok(p.document.body.children.includes(box),'the alert is in the page');
assert.match(p.text(),/src\/regional-demo\.js/);
assert.match(p.text(),/ricarica la pagina/i);
assert.equal(p.wrap.inert,true,'the game underneath is inert');

// The case seen on 2026-12-22: settlement-economy.js refused. Listed once, the same alert updated.
p.error(p.script('./src/settlement-economy.js?v=a'));p.error(p.script('./src/settlement-economy.js?v=a'));
assert.deepEqual(failures(),['src/regional-demo.js','src/settlement-economy.js']);
assert.equal(p.document.body.children.filter(c=>c.id==='scriptLoadError').length,1,'one alert');
assert.match(p.text(),/^2 file del gioco non sono arrivati \(src\/regional-demo\.js, src\/settlement-economy\.js\)/);
const button=box.children[0].children.find(c=>c.tagName==='BUTTON');
assert.ok(button,'the alert has a reload button');button.onclick();
assert.equal(p.reloads(),1,'the button reloads the page');

// 2. Bootstrap: a half-built runtime loads, repairs and saves nothing.
const boot=read('src/settlement-app-bootstrap.js');
function runBoot(list){
  const calls=[],handlers={};
  const ctx={State:{},document:{getElementById:()=>({classList:{contains:()=>false}})},
    window:{addEventListener(type,fn){handlers[type]=fn},__CONQUER_SCRIPT_LOAD_FAILURES__:list,ConquerEconomy:{bind:()=>calls.push('ConquerEconomy.bind')}}};
  for(const name of ['loadLocal','saveLocal','ensureStaticLandscape','ensureBorderEntrySelection','renderUI','resize','fit','initSupabase','togglePause'])
    ctx[name]=()=>{calls.push(name);return name==='ensureStaticLandscape'};
  vm.runInNewContext(boot,ctx);
  const booted=calls.splice(0);
  // Space toggles the pause on a complete page; on a half-built one it must not unpause the game, nor
  // swallow the key that activates the focused reload button.
  let prevented=false;
  handlers.keydown({key:' ',code:'Space',target:{tagName:'BODY'},preventDefault(){prevented=true}});
  return {booted,space:{calls,prevented}};
}
const complete=runBoot([]),broken=runBoot(['src/settlement-economy.js']);
assert.deepEqual(complete.booted,['loadLocal','ConquerEconomy.bind','ensureStaticLandscape','saveLocal','ensureBorderEntrySelection','renderUI','resize','fit','initSupabase'],'a complete page boots as before');
assert.deepEqual(complete.space,{calls:['togglePause'],prevented:true},'Space pauses a complete page');
assert.deepEqual(broken.booted,[],'a page with a missing script does not boot');
assert.deepEqual(broken.space,{calls:[],prevented:false},'no keyboard shortcuts on a half-built page');

// 3. Saves: blocked while a script is missing, even after a new map; the stored game is byte-identical.
const persist=read('src/settlement-app-persistence.js');
const guardSrc=persist.slice(persist.indexOf('function markLoadFailed('),persist.indexOf('let localSaveTimer='));
const saveSrc=read('src/settlement-save-snapshot.js')+persist.match(/function reportLocalSaveFailure\(error\)\{[\s\S]*?\n\}/)[0]+persist.match(/function saveLocal\(snapshot=null\)\{[\s\S]*?\n\}/)[0];
const cloudSrc=persist.slice(persist.indexOf('function captureSettlementSave('),persist.indexOf("document.getElementById('saveBtn')"));
const good=JSON.stringify({seed:7,structures:[{id:'w',type:'well'}],village:{founded:true,name:'Prova'}});
const store=new Map([['k',good]]),msgs=[],indicator={textContent:''};
const ls={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k),
  key:i=>[...store.keys()][i]??null,get length(){return store.size}};
const sctx=vm.createContext({window:{__CONQUER_SCRIPT_LOAD_FAILURES__:['src/settlement-economy.js']},performance,console:{warn(){}},
  document:{getElementById:()=>indicator},localStorage:ls,localStorageKey:()=>'k',LOCAL_STORAGE_SCHEMA:2,LANDSCAPE_GENERATION_VERSION:1,
  status:m=>msgs.push(m),State:{seed:1,clock:{day:0},view:{},resources:{},policies:{},village:{},structures:[]}});
vm.runInContext(guardSrc+saveSrc+'\n'+cloudSrc,sctx);
assert.equal(vm.runInContext('saveBlocked()',sctx),true,'saving is blocked');
assert.equal(vm.runInContext('saveLocal()',sctx),false,'autosave refuses to write');
assert.equal(indicator.textContent,'salvataggio bloccato');
sctx.State.seed=99;   // generateNewMap draws a fresh seed: it must not unlock a half-built page
assert.equal(vm.runInContext('saveLocal()',sctx),false,'a new map does not unlock saving');
await vm.runInContext('saveCloud()',sctx);
assert.match(msgs.at(-1),/non si è caricato del tutto\. Ricarica la pagina/,'the manual save says to reload, not to start a new map');
assert.equal(store.get('k'),good,'the stored game is untouched');
assert.deepEqual([...store.keys()],['k'],'no corrupt-save copy is made: the save is fine');
sctx.window.__CONQUER_SCRIPT_LOAD_FAILURES__=[];
assert.equal(vm.runInContext('saveLocal()',sctx),true,'a complete page saves as before');

// 4. The alert journal (per seed, src/ui/shell.js) is not written over by a half-built page either.
const shell=read('src/ui/shell.js');
const journalSrc=shell.match(/const JOURNAL_KEY = [^\n]*\n/)[0]+shell.match(/const saveJournal = [^\n]*\n/)[0];
const journal=JSON.stringify([{id:'old',title:'Cantieri riforniti'}]);
const jstore=new Map([['conquer.journal.7',journal]]);
const jctx=vm.createContext({__CONQUER_SCRIPT_LOAD_FAILURES__:['src/settlement-economy.js'],journalSeed:'7',
  alertCenter:{exportJournal:()=>[{id:'spurious',title:'Rischio carenza alimentare'}]},
  localStorage:{setItem:(k,v)=>jstore.set(k,String(v))}});
vm.runInContext(journalSrc+'saveJournal()',jctx);
assert.equal(jstore.get('conquer.journal.7'),journal,'the stored journal is untouched');
jctx.__CONQUER_SCRIPT_LOAD_FAILURES__=[];
vm.runInContext('saveJournal()',jctx);
assert.notEqual(jstore.get('conquer.journal.7'),journal,'a complete page keeps its journal as before');

console.log('script-load guard regression PASS');
})().catch(e=>{console.error(e);process.exit(1)});
