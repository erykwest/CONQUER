'use strict';
// CONQUER MATCH-REPLAY (23/12/2026): record a match, then watch it again with a free camera, from the
// defender's eyes, the attacker's eyes or with no fog at all.
//
// The game is not deterministic (Math.random, performance.now timers, variable frame steps), so a
// replay is a recording of STATE, not of inputs. Recording costs a sample every SAMPLE_S seconds of
// game time; nothing is simulated twice.
//   base     the local save at the start (localSavePayload): the world the viewer loads.
//   samples  every SAMPLE_S game seconds: the clock (day), the animation clock (w, real seconds of the
//            recording), each man's position (x, y, z packed), the fields of each man that changed
//            (every field at a checkpoint, every CHECKPOINT samples), the civilians walking under an
//            alarm, the assault engines, trebuchets, fire, structure damage, a topology snapshot when
//            walls break or towers fall, the arrows / stones / melee flashes and the gore marks.
//   events   the combat animation events (strike, hurt, fall, knock, unhorse) on the animation clock.
// The viewer (index.html?replay=<id>) loads the base from its own save slot (never the player's),
// skips the simulation (settlement-app-simulation.js) and writes the recorded instant into the live
// objects the renderers already draw. Men keep their object across frames, so the animation state
// the renderers key by object stays valid; a seek back rebuilds them from the nearest checkpoint.
(function(){
  const FORMAT=1;
  const SAMPLE_S=.25;                 // game seconds between samples (4 Hz of game time)
  const CHECKPOINT=20;                // a full sample every 20 (5 game seconds)
  const SANDBOX_KEY='conquer.replay.sandbox',SANDBOX_ID_KEY='conquer.replay.sandbox.id';
  const DB_NAME='conquer-replays',DB_STORE='replays';
  const BIG_JUMP=40;                  // samples: a longer forward jump rebuilds from a checkpoint
  const POS_KEYS=new Set(['x','y','z']);
  // Never copied: routes and planners (big, cyclic, rebuilt by the simulation) and private fields.
  const SKIP_KEYS=new Set(['path','pathIndex','legs','gateway','nextThink','route','plan','waypoints','retreatTo','target','order','orders','queue','memo','cache']);
  const ALWAYS_JSON=new Set(['stats']);   // objects mutated in place: compared by content
  const dayPerSecond=()=>typeof BASE_DAYS_PER_SECOND==='number'?BASE_DAYS_PER_SECOND:1/48;
  const wallNow=()=>performance.now()/1000;

  // ---- encoding helpers (Node-safe: the regression runs this file in a sandbox) -----------------
  function b64FromBytes(bytes){
    if(typeof Buffer!=='undefined')return Buffer.from(bytes.buffer,bytes.byteOffset,bytes.byteLength).toString('base64');
    let s='';const CH=0x8000;
    for(let i=0;i<bytes.length;i+=CH)s+=String.fromCharCode.apply(null,bytes.subarray(i,i+CH));
    return btoa(s);
  }
  function bytesFromB64(b64){
    if(typeof Buffer!=='undefined'){const b=Buffer.from(b64,'base64');return new Uint8Array(b.buffer,b.byteOffset,b.byteLength)}
    const s=atob(b64),out=new Uint8Array(s.length);for(let i=0;i<s.length;i++)out[i]=s.charCodeAt(i);return out;
  }
  const f32ToB64=a=>b64FromBytes(new Uint8Array(a.buffer,a.byteOffset,a.byteLength));
  const b64ToF32=b=>{const u=bytesFromB64(b),c=new Uint8Array(u.length);c.set(u);return new Float32Array(c.buffer)};
  // A plain copy of a value, or undefined when it cannot or should not be copied.
  function cloneValue(v){
    if(v===null||typeof v!=='object')return typeof v==='function'?undefined:v;
    try{const s=JSON.stringify(v);if(s===undefined||s.length>4000)return undefined;return JSON.parse(s)}catch(e){return undefined}
  }
  // The visual fields of a man: everything but positions, routes and private fields. nx, ny: the next
  // point of his route (the walking direction some renderers read from path[pathIndex]).
  function visualFields(u,last){
    const out={};
    for(const k in u){
      if(POS_KEYS.has(k)||SKIP_KEYS.has(k)||k.charCodeAt(0)===95)continue;   // 95: '_'
      const v=u[k];if(typeof v==='function')continue;
      if(v!==null&&typeof v==='object'){
        if(ALWAYS_JSON.has(k)){let s;try{s=JSON.stringify(v)}catch(e){continue}out[k]=s;continue}
        // same object as last time: unchanged (the copy is the previous one)
        if(last&&last.refs&&last.refs[k]===v){out[k]=last.vals[k];continue}
        out[k]=v;continue;
      }
      out[k]=v;
    }
    const step=Array.isArray(u.path)?u.path[u.pathIndex|0]:null;
    out.nx=step&&Number.isFinite(step.x)?+step.x.toFixed(2):null;
    out.ny=step&&Number.isFinite(step.y)?+step.y.toFixed(2):null;
    return out;
  }

  // ---- recorder ---------------------------------------------------------------------------------
  let rec=null;
  function combatState(){return window.ConquerCombat?.replay?.combat||null}
  function structureTopology(){
    let h=0;const add=str=>{str=String(str);for(let i=0;i<str.length;i++)h=(Math.imul(h,31)+str.charCodeAt(i))|0};
    for(const s of State.structures||[])add(s.id+'|'+s.type+'|'+(s.level??'')+'|'+(s.brokenTop?1:0)+'|'+(s.destroyed?1:0)+'|'+(s.closed?1:0)+'|'+(s.drawbridge??'')+'|'+(s.a?s.a.x+','+s.a.y+','+s.b?.x+','+s.b?.y:''));
    add('ruins'+(State.siege?.ruins?.length||0));
    return (State.structures||[]).length+':'+h;
  }
  function wrapAnim(){
    const A=window.ConquerCombatAnim;if(!A)return null;
    const id=u=>u&&typeof u==='object'?(u.id??null):null;
    const original={};
    const record=(f,args)=>{if(rec)rec.events.push({w:+wallNow().toFixed(3),f,a:args})};
    original.strike=A.strike;A.strike=function(u,foe,delay=0){record('strike',[id(u),id(foe),delay]);return original.strike.apply(this,arguments)};
    original.hurt=A.hurt;A.hurt=function(u,delay=0){record('hurt',[id(u),delay]);return original.hurt.apply(this,arguments)};
    original.fall=A.fall;A.fall=function(u,delay=0,foe=null){record('fall',[id(u),delay,id(foe)]);return original.fall.apply(this,arguments)};
    original.knock=A.knock;A.knock=function(u,rider=null){record('knock',[id(u),id(rider)]);return original.knock.apply(this,arguments)};
    original.unhorse=A.unhorse;A.unhorse=function(u,rider=null,o={}){record('unhorse',[id(u),id(rider),cloneValue(o)||{}]);return original.unhorse.apply(this,arguments)};
    return ()=>{for(const k in original)A[k]=original[k]};
  }
  function start(opts={}){
    if(rec)return {ok:false,reason:'già in registrazione'};
    if(window.__CONQUER_REPLAY__)return {ok:false,reason:'nel replay non si registra'};
    // The recording keeps the save, not the outline of a regional territory: the viewer would lay it on the square map.
    if(typeof localShape==='function'&&localShape())return {ok:false,reason:'il replay non funziona ancora sui territori esagonali'};
    if(typeof localSavePayload!=='function')return {ok:false,reason:'salvataggio non disponibile'};
    let base;try{base=localSavePayload()}catch(e){return {ok:false,reason:'salvataggio non riuscito: '+e.message}}
    rec={
      meta:{format:FORMAT,title:String(opts.title||'Partita'),created:new Date().toISOString(),sampleS:SAMPLE_S,
        checkpoint:CHECKPOINT,dayPerSecond:dayPerSecond(),seed:State.seed,view:{...State.view},
        // session settings a save does not keep (DEV light, weather and season overrides)
        scene:{daylightOverride:State.daylightOverride??null,weatherOverride:State.weatherOverride??null,seasonOverride:State.seasonOverride??null,season:State.season,biome:State.biome}},
      base,samples:[],rosters:[],topos:[],events:[],
      nextDay:State.clock.day,last:new Map(),rosterSig:'',topoSig:'',integ:new Map(),
      fireSig:'',stormSig:'',trebSig:'',seenFx:new WeakSet(),civ:new Map(),gore:[],
      restoreAnim:wrapAnim(),bytes:0
    };
    window.ConquerCombat?.replay?.setCivil(null,(id,p,out)=>{
      if(!rec)return;
      if(!out)rec.civ.set(id,0);
      else if(!p||Math.abs(out.x-p.x)>.05||Math.abs(out.y-p.y)>.05)rec.civ.set(id,[+out.x.toFixed(2),+out.y.toFixed(2),+(out.z||0).toFixed(2)]);
      else rec.civ.delete(id);
    });
    window.ConquerGore?.setTap?.((kind,o)=>{if(rec)rec.gore.push({k:kind,o})});
    sample(true);
    status('⏺ Registrazione avviata');updateDevPanel();
    return {ok:true};
  }
  function sample(force=false){
    const c=combatState();if(!rec||!c)return;
    const day=State.clock.day;
    if(!force&&day<rec.nextDay)return;
    rec.nextDay=day+SAMPLE_S*dayPerSecond();
    const index=rec.samples.length,full=index%CHECKPOINT===0;
    const s={d:day,w:+wallNow().toFixed(3)};
    // roster: the ids of combat.units and combat.enemy, a new entry when it changes
    const units=c.units||[],enemy=c.enemy||[];
    const ids=[units.map(u=>String(u.id)),enemy.map(u=>String(u.id))];
    const sig=ids[0].join(',')+'|'+ids[1].join(',');
    if(sig!==rec.rosterSig){rec.rosterSig=sig;rec.rosters.push(ids)}
    s.r=rec.rosters.length-1;
    const men=units.concat(enemy),pos=new Float32Array(men.length*3),dv={};
    for(let i=0;i<men.length;i++){
      const u=men[i],key=String(u.id);
      pos[i*3]=u.x;pos[i*3+1]=u.y;pos[i*3+2]=u.z||0;
      const last=rec.last.get(key),vis=visualFields(u,last),delta={};let changed=false;
      const refs={},vals={};
      for(const k in vis){
        const v=vis[k];
        if(v!==null&&typeof v==='object'&&!ALWAYS_JSON.has(k)){
          refs[k]=u[k];
          const prevRef=last?.refs?.[k];
          if(prevRef===u[k]&&last){vals[k]=last.vals[k];if(full){delta[k]=vals[k];changed=true}continue}
          const copy=cloneValue(v);if(copy===undefined)continue;
          vals[k]=copy;delta[k]=copy;changed=true;continue;
        }
        vals[k]=v;
        if(full||!last||last.vals[k]!==v){delta[k]=v;changed=true}
      }
      if(last&&!full)for(const k in last.vals)if(!(k in vals)){delta[k]=null;changed=true}
      rec.last.set(key,{refs,vals});
      if(changed)dv[i]=delta;
    }
    s.p=pos;if(Object.keys(dv).length)s.v=dv;
    if(full)s.cp=1;
    // structures: topology snapshot when it changes (always on the first sample), damage when it changes
    const topo=structureTopology();
    if(topo!==rec.topoSig||index===0){
      rec.topoSig=topo;
      rec.topos.push({structures:JSON.stringify(State.structures||[]),siege:JSON.stringify(State.siege||null)});
      s.t=rec.topos.length-1;rec.integ.clear();
    }
    const integ={};let anyInteg=false;
    for(const st of State.structures||[]){
      if(!st.siegeIntegrity)continue;
      const json=JSON.stringify(st.siegeIntegrity);
      if(full||rec.integ.get(st.id)!==json){rec.integ.set(st.id,json);integ[st.id]=json;anyInteg=true}
    }
    if(anyInteg)s.i=integ;
    // fire (without the sparks, cosmetic and numerous), assault engines, trebuchets
    let fire='null';
    if(State.fire){const {sparks,...rest}=State.fire;fire=JSON.stringify(rest)}
    if(full||fire!==rec.fireSig){rec.fireSig=fire;s.f=fire}
    const storms=JSON.stringify(c.storms||[]);
    if(full||storms!==rec.stormSig){rec.stormSig=storms;s.s=storms}
    const treb=JSON.stringify((window.ConquerTrebuchets?.list?.()||[]).map(t=>({...t,last:undefined})));
    if(full||treb!==rec.trebSig){rec.trebSig=treb;s.b=treb}
    // the civilians walking under an alarm (the others stand where their routine puts them)
    if(rec.civ.size)s.c=Object.fromEntries(rec.civ);
    // arrows, stones and melee flashes born since the last sample, and the combat rules' clock
    const fx=window.ConquerCombatRules?.visualEffects?.();
    if(fx){
      s.e=fx.elapsed;
      const add=(list,kind)=>{for(const o of list||[])if(!rec.seenFx.has(o)){rec.seenFx.add(o);(s.x||(s.x=[])).push([kind,cloneValue(o)])}};
      add(fx.shots,'shot');add(fx.stones,'stone');add(fx.meleeFlashes,'flash');
    }
    // gore marks added since the last sample (copied now: some are completed right after their birth)
    if(rec.gore.length){s.g=rec.gore.map(({k,o})=>({k,o:cloneValue(o)})).filter(g=>g.o);rec.gore.length=0}
    rec.samples.push(s);
  }
  function stop(){
    if(!rec)return null;
    sample(true);
    rec.restoreAnim?.();
    window.ConquerCombat?.replay?.setCivil(null,null);
    window.ConquerGore?.setTap?.(null);
    const done=rec;rec=null;
    const replay=pack(done);
    updateDevPanel();
    return replay;
  }
  // The recording as plain JSON (positions base64-packed).
  function pack(r){
    const first=r.samples[0],last=r.samples[r.samples.length-1];
    return {meta:{...r.meta,samples:r.samples.length,duration:last&&first?(last.d-first.d)/r.meta.dayPerSecond:0},
      base:r.base,rosters:r.rosters,topos:r.topos,events:r.events,
      samples:r.samples.map(s=>({...s,p:f32ToB64(s.p)}))};
  }
  function unpack(data){
    if(!data||data.meta?.format!==FORMAT)throw new Error('formato del replay non riconosciuto');
    return {...data,samples:data.samples.map(s=>({...s,p:b64ToF32(s.p)}))};
  }
  // Recorded on game time from the simulation frame: called after the combat tick (index.html order).
  function tick(){
    if(!rec)return;
    const t0=performance.now(),n=rec.samples.length;
    try{sample()}catch(e){console.error('CONQUER_REPLAY_SAMPLE_ERROR',e)}
    if(rec.samples.length>n){const ms=performance.now()-t0;rec.sampleMs=rec.sampleMs?rec.sampleMs*.9+ms*.1:ms;rec.maxSampleMs=Math.max(rec.maxSampleMs||0,ms)}
  }

  // ---- storage: IndexedDB, files ----------------------------------------------------------------
  function db(){
    return new Promise((resolve,reject)=>{
      const q=indexedDB.open(DB_NAME,1);
      q.onupgradeneeded=()=>q.result.createObjectStore(DB_STORE,{keyPath:'id'});
      q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);
    });
  }
  async function gzip(text){
    if(typeof CompressionStream==='undefined')return new Blob([text],{type:'application/json'});
    return await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).blob();
  }
  async function gunzip(blob){
    const head=new Uint8Array(await blob.slice(0,2).arrayBuffer());
    if(head[0]!==0x1f||head[1]!==0x8b)return await blob.text();
    return await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).text();
  }
  async function save(replay){
    const id='r'+Date.now().toString(36);
    const blob=await gzip(JSON.stringify(replay));
    const d=await db();
    await new Promise((resolve,reject)=>{
      const tx=d.transaction(DB_STORE,'readwrite');
      tx.objectStore(DB_STORE).put({id,meta:replay.meta,size:blob.size,blob});
      tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);
    });
    return id;
  }
  async function list(){
    const d=await db();
    return await new Promise((resolve,reject)=>{
      const q=d.transaction(DB_STORE).objectStore(DB_STORE).getAll();
      q.onsuccess=()=>resolve(q.result.map(({id,meta,size})=>({id,meta,size})).sort((a,b)=>b.id.localeCompare(a.id)));
      q.onerror=()=>reject(q.error);
    });
  }
  async function loadBlob(id){
    const d=await db();
    return await new Promise((resolve,reject)=>{
      const q=d.transaction(DB_STORE).objectStore(DB_STORE).get(id);
      q.onsuccess=()=>resolve(q.result?.blob||null);q.onerror=()=>reject(q.error);
    });
  }
  async function load(id){const blob=await loadBlob(id);if(!blob)return null;return JSON.parse(await gunzip(blob))}
  async function remove(id){
    const d=await db();
    await new Promise((resolve,reject)=>{const tx=d.transaction(DB_STORE,'readwrite');tx.objectStore(DB_STORE).delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});
  }
  async function exportFile(id){
    const blob=await loadBlob(id);if(!blob)return false;
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='conquer-'+id+'.conquer-replay';
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    return true;
  }
  async function importFile(file){
    const data=JSON.parse(await gunzip(file));unpack(data);   // validates the format
    return await save(data);
  }
  // Opens the viewer in a new tab: the opening snapshot goes to the replay's own save slot first.
  async function watch(id){
    const data=await load(id);if(!data)return false;
    try{localStorage.setItem(SANDBOX_KEY,data.base);localStorage.setItem(SANDBOX_ID_KEY,id)}
    catch(e){status('Replay: spazio locale insufficiente per aprirlo ('+e.message+')');return false}
    window.open(location.pathname+'?replay='+encodeURIComponent(id),'_blank');
    return true;
  }

  // ---- viewer -----------------------------------------------------------------------------------
  const viewer={ready:false,data:null,day:0,speed:1,playing:false,applied:-1,objects:new Map(),rosterApplied:-1,
    topoApplied:-1,eventAt:0,effects:[],view:{side:0,all:true},frame:viewerFrame};
  function firstAt(arr,pred){let lo=0,hi=arr.length;while(lo<hi){const m=(lo+hi)>>1;if(pred(arr[m]))hi=m;else lo=m+1}return lo}
  function sampleIndex(day){const s=viewer.data.samples;return Math.max(0,firstAt(s,x=>x.d>day)-1)}
  function manObject(id){
    let u=viewer.objects.get(id);
    if(!u){u={id};viewer.objects.set(id,u)}
    return u;
  }
  function applyFields(u,delta){
    for(const k in delta){
      const v=delta[k];
      if(k==='nx'||k==='ny')continue;
      if(v===null){delete u[k];continue}
      if(ALWAYS_JSON.has(k)&&typeof v==='string'){try{u[k]=JSON.parse(v)}catch(e){}continue}
      u[k]=v!==null&&typeof v==='object'?cloneValue(v):v;
    }
    if('nx' in delta||'ny' in delta){
      const nx=delta.nx??u._replayNx,ny=delta.ny??u._replayNy;u._replayNx=nx;u._replayNy=ny;
      if(Number.isFinite(nx)&&Number.isFinite(ny)){u.path=[{x:nx,y:ny}];u.pathIndex=0}else{u.path=null;u.pathIndex=0}
    }
  }
  function applyTopology(index){
    if(index===viewer.topoApplied)return;
    const t=viewer.data.topos[index];if(!t)return;
    // Same object for every structure that keeps its id (caches keyed by the object stay valid),
    // its fields replaced by the recorded ones; new pieces (a breach splits a wall) are added.
    const old=new Map((State.structures||[]).map(x=>[x.id,x]));
    State.structures=JSON.parse(t.structures).map(n=>{
      const o=old.get(n.id);if(!o)return n;
      for(const k of Object.keys(o))if(!(k in n))delete o[k];
      return Object.assign(o,n);
    });
    try{window.ConquerSiege?.restore?.(JSON.parse(t.siege))}catch(e){console.warn('CONQUER_REPLAY_SIEGE',e)}
    viewer.topoApplied=index;
    try{if(typeof markDirty==='function')markDirty(true,true,false)}catch(e){console.warn('CONQUER_REPLAY_DIRTY',e)}
    if(typeof invalidateSceneCache==='function')invalidateSceneCache('all');
    window.ConquerCircle?.invalidate?.('replay');
    window.ConquerCombat?.invalidateRoutes?.();
  }
  function applyRoster(index){
    if(index===viewer.rosterApplied)return;
    const c=combatState(),r=viewer.data.rosters[index];if(!c||!r)return;
    c.units=r[0].map(manObject);c.enemy=r[1].map(manObject);
    viewer.rosterApplied=index;
  }
  // Applies sample k's recorded changes (not the positions: viewerFrame interpolates those).
  function applySample(k,{quiet=false}={}){
    const d=viewer.data,s=d.samples[k],c=combatState();if(!s||!c)return;
    if(s.t!==undefined)applyTopology(s.t);
    applyRoster(s.r);
    const r=d.rosters[s.r],men=r[0].concat(r[1]);
    if(s.v)for(const i in s.v)applyFields(manObject(men[i]),s.v[i]);
    if(s.i){
      let changed=false;
      for(const id in s.i){const st=State.structures.find(x=>x.id===id);if(st){st.siegeIntegrity=JSON.parse(s.i[id]);changed=true}}
      if(changed&&typeof invalidateSceneCache==='function')invalidateSceneCache('castleBody');
    }
    if(s.f!==undefined){const f=JSON.parse(s.f);State.fire=f?{...f,sparks:[]}:null}
    if(s.s!==undefined)c.storms=JSON.parse(s.s);
    if(s.b!==undefined)window.ConquerTrebuchets?.replace?.(JSON.parse(s.b));
    viewer.civ=s.c||null;viewer.civNext=d.samples[k+1]?.c||null;
    if(s.x)for(const [kind,o] of s.x)if(o)viewer.effects.push({kind,o});
    if(s.g){
      const G=window.ConquerGore,rec0=s.w;
      for(const {k:kind,o} of s.g){
        // the recorded real-time stamps move to this page's clock, relative to the animation clock
        const shift=wallNow()-(viewer.animClock??rec0);
        const opts={...o,showAt:quiet?0:o.showAt+shift};
        if(o.poolAt!==undefined)opts.poolAt=quiet?0:o.poolAt+shift;
        if(kind==='stain')G?.addStain?.(o,opts);else if(kind==='arrow')G?.addArrow?.(o,opts);else if(kind==='corpse')G?.addCorpse?.(o,opts);
      }
    }
    viewer.applied=k;
  }
  function rebuild(k){
    const d=viewer.data;
    let c0=k;while(c0>0&&!d.samples[c0].cp)c0--;
    // the structures as they stood at the checkpoint
    let topo=-1;for(let i=c0;i>=0;i--)if(d.samples[i].t!==undefined){topo=d.samples[i].t;break}
    if(topo>=0)applyTopology(topo);
    viewer.objects=new Map();viewer.rosterApplied=-1;viewer.effects=[];
    window.ConquerCombatAnim?.reset?.();window.ConquerGore?.reset?.();
    // gore is history: every mark recorded up to the checkpoint, already shown
    for(let i=0;i<c0;i++){
      const s=d.samples[i];if(!s.g)continue;
      for(const {k:kind,o} of s.g){const opts={...o,showAt:0,poolAt:0};const G=window.ConquerGore;
        if(kind==='stain')G?.addStain?.(o,opts);else if(kind==='arrow')G?.addArrow?.(o,opts);else if(kind==='corpse')G?.addCorpse?.(o,opts)}
    }
    for(let i=c0;i<=k;i++)applySample(i,{quiet:true});
    // animation events: only the last few seconds before this instant still show
    const w=d.samples[k].w;
    viewer.eventAt=firstAt(d.events,e=>e.w>=w-3);
  }
  function fireEvents(animClock){
    const A=window.ConquerCombatAnim,ev=viewer.data.events;if(!A)return;
    while(viewer.eventAt<ev.length&&ev[viewer.eventAt].w<=animClock){
      const e=ev[viewer.eventAt++],a=e.a,u=viewer.objects.get(a[0]);if(!u)continue;
      const other=id=>id==null?null:viewer.objects.get(id)||null;
      A.setClock(e.w);
      try{
        if(e.f==='strike')A.strike(u,other(a[1]),a[2]);
        else if(e.f==='hurt')A.hurt(u,a[1]);
        else if(e.f==='fall')A.fall(u,a[1],other(a[2]));
        else if(e.f==='knock')A.knock(u,other(a[1]));
        else if(e.f==='unhorse')A.unhorse(u,other(a[1]),a[2]||{});
      }catch(err){console.warn('CONQUER_REPLAY_EVENT',e.f,err)}
    }
    A.setClock(animClock);
  }
  function seekTo(day){
    const d=viewer.data;
    viewer.day=Math.max(d.samples[0].d,Math.min(d.samples[d.samples.length-1].d,day));
    const k=sampleIndex(viewer.day);
    if(k<viewer.applied||k-viewer.applied>BIG_JUMP||viewer.applied<0)rebuild(k);
    else for(let i=viewer.applied+1;i<=k;i++)applySample(i);
    place(k);
  }
  // Positions, clocks and effects of this instant, between sample k and k+1.
  function place(k){
    const d=viewer.data,s=d.samples[k],n=d.samples[k+1]||s,c=combatState();if(!c)return;
    const span=n.d-s.d,f=span>0?Math.max(0,Math.min(1,(viewer.day-s.d)/span)):0;
    const r=d.rosters[s.r],men=r[0].concat(r[1]);
    let nextIndex=null;
    if(n.r!==s.r){const nr=d.rosters[n.r],nm=nr[0].concat(nr[1]);nextIndex=new Map(nm.map((id,i)=>[id,i]))}
    const P=s.p,Q=n.p;
    for(let i=0;i<men.length;i++){
      const u=manObject(men[i]),j=nextIndex?nextIndex.get(men[i]):i;
      const x0=P[i*3],y0=P[i*3+1],z0=P[i*3+2];
      if(j===undefined||j*3+2>=Q.length){u.x=x0;u.y=y0;u.z=z0;continue}
      u.x=x0+(Q[j*3]-x0)*f;u.y=y0+(Q[j*3+1]-y0)*f;u.z=z0+(Q[j*3+2]-z0)*f;
    }
    State.clock.day=viewer.day;
    State.clock.speed=viewer.playing?viewer.speed:0;
    const animClock=s.w+(n.w-s.w)*f;viewer.animClock=animClock;
    fireEvents(animClock);
    viewer.elapsed=s.e!==undefined&&n.e!==undefined?s.e+(n.e-s.e)*f:s.e;
    updateBar();
    // the game's own readouts (clock label, panels) follow the recorded instant, 4 times a second
    const now=performance.now();
    if(now-(viewer.uiAt||0)>=250&&typeof renderUI==='function'){viewer.uiAt=now;try{renderUI()}catch(e){}}
    if(typeof requestSceneDraw==='function')requestSceneDraw();
  }
  function viewerFrame(rawDtMs){
    if(!viewer.ready)return;
    const t0=performance.now();
    try{viewerStep(rawDtMs)}finally{const ms=performance.now()-t0;viewer.frameMs=viewer.frameMs?viewer.frameMs*.9+ms*.1:ms}
  }
  function viewerStep(rawDtMs){
    const d=viewer.data,end=d.samples[d.samples.length-1].d;
    if(viewer.playing){
      const day=viewer.day+Math.min(.25,rawDtMs/1000)*dayPerSecond()*viewer.speed;
      if(day>=end){viewer.playing=false;seekTo(end)}else seekTo(day);
    }
  }
  // Effects drawn by settlement-combat-render.js: the recorded arrows, stones and flashes alive now.
  function viewerEffects(){
    const e=viewer.elapsed??0,shots=[],stones=[],meleeFlashes=[];
    const keep=[];
    for(const fx of viewer.effects){
      const o=fx.o;
      if(fx.kind==='shot'){if(e>o.start+o.duration)continue;if(e>=o.start)shots.push(o);keep.push(fx)}
      else if(fx.kind==='stone'){if(e>o.start+o.duration+.25)continue;if(e>=o.start)stones.push(o);keep.push(fx)}
      else{if(e>o.at+.65)continue;if(e>=o.at)meleeFlashes.push(o);keep.push(fx)}
    }
    viewer.effects=keep;
    return {shots,stones,meleeFlashes,elapsed:e};
  }
  // Civilians: the recorded alarm walks, between this sample and the next; the others where their
  // routine puts them at this hour (the clock is the recorded one).
  function viewerCivil(p,house,resident){
    const a=viewer.civ?.[resident.id];
    if(a===undefined)return p;
    if(a===0)return null;
    const b=viewer.civNext?.[resident.id];
    const d=viewer.data,k=viewer.applied,s=d.samples[k],n=d.samples[k+1]||s,span=n.d-s.d;
    const f=span>0&&Array.isArray(b)?Math.max(0,Math.min(1,(viewer.day-s.d)/span)):0;
    return Array.isArray(b)?{x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,z:a[2]+(b[2]-a[2])*f}:{x:a[0],y:a[1],z:a[2]};
  }
  function setView(mode){
    viewer.view=mode==='defender'?{side:0,all:false}:mode==='attacker'?{side:1,all:false}:{side:0,all:true};
    window.ConquerCombat?.replay?.setView(viewer.view);
    updateBar();
  }
  // The world exactly as recorded. Loading a save regenerates a landscape it judges incomplete (a
  // scenario's flat field, relief without a version, no forests: ensureStaticLandscape): the recorded
  // one is put back, with the session's light, weather and season.
  function applyScene(){
    let base=null;try{base=JSON.parse(viewer.data.base)}catch(e){}
    const land=base?.landscape;
    if(land&&Array.isArray(land.relief?.hills)&&Array.isArray(land.environment)){
      State.relief=land.relief;State.environment=land.environment;
      if(typeof clearReliefBandCache==='function')clearReliefBandCache();
    }
    const sc=viewer.data.meta.scene||{};
    for(const k of ['daylightOverride','weatherOverride','seasonOverride'])if(k in sc)State[k]=sc[k];
    if(sc.season)State.season=sc.season;
    if(sc.biome&&typeof BIOMES!=='undefined'&&BIOMES[sc.biome])State.biome=sc.biome;
    window.ConquerWallWalk?.invalidate?.();
    if(typeof invalidateNavigation==='function')invalidateNavigation();
    if(typeof invalidateSceneCache==='function')invalidateSceneCache();
  }
  async function openViewer(){
    const id=window.__CONQUER_REPLAY__;
    let data;
    try{data=await load(id)}catch(e){status('Replay non caricato: '+e.message);return}
    if(!data){status('Replay '+id+' non trovato in questo browser');return}
    // The page loaded another opening snapshot (another replay, or none): put this one and reload.
    let slotId=null;try{slotId=localStorage.getItem(SANDBOX_ID_KEY)}catch(e){}
    if(slotId!==id){
      try{localStorage.setItem(SANDBOX_KEY,data.base);localStorage.setItem(SANDBOX_ID_KEY,id);location.reload()}
      catch(e){status('Replay: spazio locale insufficiente ('+e.message+')')}
      return;
    }
    viewer.data=unpack(data);
    if(!viewer.data.samples.length){status('Replay vuoto');return}
    window.ConquerCombat?.replay?.setCivil(viewerCivil,null);
    if(window.ConquerCombatRules)window.ConquerCombatRules.visualEffects=viewerEffects;
    window.ConquerTrebuchets?.clear?.();
    applyScene();
    // the camera where the recording started (the save keeps only its rotation); free afterwards
    const v=viewer.data.meta.view;
    if(v&&[v.scale,v.x,v.y].every(Number.isFinite)){Object.assign(State.view,{scale:v.scale,x:v.x,y:v.y,rotation:Number.isFinite(v.rotation)?v.rotation:State.view.rotation});if(typeof cameraChanged==='function')cameraChanged()}
    document.body.classList.add('replay-mode');
    buildBar();
    viewer.applied=-1;viewer.ready=true;
    setView('all');
    seekTo(viewer.data.samples[0].d);
    status('▶ Replay: '+viewer.data.meta.title);
  }

  // ---- UI -----------------------------------------------------------------------------------------
  function status(msg){try{if(typeof window.status==='function')window.status(msg);else console.log(msg)}catch(e){console.log(msg)}}
  const fmt=sec=>{sec=Math.max(0,Math.round(sec));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')};
  let bar=null;
  function buildBar(){
    bar=document.createElement('div');bar.id='replayBar';
    bar.innerHTML='<button type="button" data-r="play" title="Riproduci / pausa (spazio)">▶</button>'+
      '<span data-r="time">0:00 / 0:00</span>'+
      '<input type="range" data-r="seek" min="0" max="1000" value="0" aria-label="Posizione nel replay">'+
      '<select data-r="speed" aria-label="Velocità">'+[.25,.5,1,2,4,8].map(v=>'<option value="'+v+'"'+(v===1?' selected':'')+'>'+v+'×</option>').join('')+'</select>'+
      '<select data-r="view" aria-label="Punto di vista"><option value="all">Tutto, senza nebbia</option><option value="defender">Difensore</option><option value="attacker">Attaccante</option></select>'+
      '<span data-r="title"></span>'+
      '<button type="button" data-r="exit" title="Chiudi il replay">✕</button>';
    document.body.appendChild(bar);
    const q=r=>bar.querySelector('[data-r="'+r+'"]');
    q('play').onclick=togglePlay;
    q('seek').oninput=e=>{const d=viewer.data,a=d.samples[0].d,b=d.samples[d.samples.length-1].d;seekTo(a+(b-a)*e.target.value/1000)};
    q('speed').onchange=e=>{viewer.speed=Number(e.target.value)||1};
    q('view').onchange=e=>setView(e.target.value);
    q('exit').onclick=()=>{try{window.close()}catch(e){}location.href=location.pathname};
    q('title').textContent=viewer.data.meta.title;
    window.addEventListener('keydown',e=>{
      if(e.target&&/input|select|textarea/i.test(e.target.tagName)&&e.target.type!=='range')return;
      if(e.code==='Space'){e.preventDefault();togglePlay()}
      else if(e.code==='ArrowRight'){e.preventDefault();seekTo(viewer.day+5*dayPerSecond())}
      else if(e.code==='ArrowLeft'){e.preventDefault();seekTo(viewer.day-5*dayPerSecond())}
    });
  }
  function togglePlay(){
    const d=viewer.data;if(!d)return;
    if(!viewer.playing&&viewer.day>=d.samples[d.samples.length-1].d)seekTo(d.samples[0].d);
    viewer.playing=!viewer.playing;updateBar();
  }
  function updateBar(){
    if(!bar||!viewer.data)return;
    const d=viewer.data,a=d.samples[0].d,b=d.samples[d.samples.length-1].d,dps=dayPerSecond();
    const q=r=>bar.querySelector('[data-r="'+r+'"]');
    q('play').textContent=viewer.playing?'⏸':'▶';
    q('time').textContent=fmt((viewer.day-a)/dps)+' / '+fmt((b-a)/dps);
    if(document.activeElement!==q('seek'))q('seek').value=String(b>a?Math.round((viewer.day-a)/(b-a)*1000):0);
    q('view').value=viewer.view.all?'all':viewer.view.side===1?'attacker':'defender';
  }
  // DEV panel (index.html, group Replay): record, stop, list, watch, export, import, delete.
  async function updateDevPanel(){
    const box=typeof document!=='undefined'&&document.getElementById('devReplay');if(!box)return;
    const btn=document.getElementById('devReplayRecord');
    if(btn){btn.textContent=rec?'⏹ Ferma e salva':'⏺ Registra';btn.setAttribute('aria-pressed',String(!!rec))}
    const listBox=document.getElementById('devReplayList');if(!listBox)return;
    let items=[];try{items=await list()}catch(e){listBox.textContent='Archivio non disponibile';return}
    listBox.innerHTML='';
    for(const it of items){
      const row=document.createElement('div');row.className='dev-row replay-row';
      const label=document.createElement('span');
      label.textContent=(it.meta?.title||it.id)+' · '+fmt(it.meta?.duration||0)+' · '+Math.round((it.size||0)/1024)+' KB';
      const mk=(text,title,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.title=title;b.onclick=fn;return b};
      row.append(label,mk('▶','Guarda (nuova scheda)',()=>watch(it.id)),mk('⬇','Esporta il file',()=>exportFile(it.id)),
        mk('🗑','Elimina dall\'archivio del browser',async()=>{if(confirm('Eliminare il replay "'+(it.meta?.title||it.id)+'" da questo browser?')){await remove(it.id);updateDevPanel()}}));
      listBox.appendChild(row);
    }
    if(!items.length)listBox.textContent='Nessun replay registrato';
  }
  async function toggleRecord(){
    if(!rec){const r=start({title:'Partita '+new Date().toLocaleString('it-IT')});if(!r.ok)status('Replay: '+r.reason);return}
    const replay=stop();
    if(!replay)return;
    try{const id=await save(replay);status('⏹ Replay salvato ('+fmt(replay.meta.duration)+')');updateDevPanel();return id}
    catch(e){status('Replay non salvato: '+e.message)}
  }
  function bindDev(){
    if(typeof document==='undefined')return;
    document.getElementById('devReplayRecord')?.addEventListener('click',toggleRecord);
    const file=document.getElementById('devReplayImport');
    file?.addEventListener('change',async()=>{const f=file.files?.[0];if(!f)return;
      try{await importFile(f);status('Replay importato');updateDevPanel()}catch(e){status('Replay non importato: '+e.message)}file.value=''});
    document.querySelector('[data-dev-group="replay"]')?.addEventListener('toggle',updateDevPanel);
  }

  const ConquerReplay={FORMAT,SAMPLE_S,CHECKPOINT,start,stop,tick,recording:()=>!!rec,save,list,load,remove,exportFile,importFile,watch,
    toggleRecord,viewer,setView,seek:seekTo,play:()=>{if(!viewer.playing)togglePlay()},pause:()=>{if(viewer.playing)togglePlay()},
    stats:()=>rec?{sampleMs:+(rec.sampleMs||0).toFixed(2),maxSampleMs:+(rec.maxSampleMs||0).toFixed(1),samples:rec.samples.length,events:rec.events.length,rosters:rec.rosters.length,topos:rec.topos.length}:null,
    _forTest:{visualFields,pack,unpack,f32ToB64,b64ToF32,applyFields,cloneValue}};
  if(typeof module!=='undefined'&&module.exports)module.exports=ConquerReplay;
  if(typeof window!=='undefined'){
    window.ConquerReplay=ConquerReplay;
    if(typeof document!=='undefined'){
      if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bindDev);else bindDev();
      if(window.__CONQUER_REPLAY__)setTimeout(openViewer,0);
    }
  }
})();
