'use strict';
// CONQUER asset stage (Asset Lab sandbox only, index.html?assetlab=1): puts one structure of the
// destruction gallery's variant list alone on flat ground, in one of its states — intact, under
// construction, a damage phase of ConquerSiege, cutaway — and captures what the game draws, with the
// ground removed (pixels that differ from the same view without the structure). The Asset Lab uses
// these captures as its audit images: they are the game's own render path, nothing re-drawn.
// That path is World 3D (WebGL2): the 2.5D Canvas castle was retired, so "Nel gioco" is the 3D frame.
(function(){
  if(!window.__CONQUER_ASSET_LAB__)return;
  const SP=()=>window.ConquerSiegePreview;
  const BUILD_STEPS=[.25,.5,.75],FROZEN_MS=600000;
  let spot=null;
  const slug=s=>s.toLocaleLowerCase('it').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  function flatSpot(){
    for(let x=60;x<=150;x+=10)for(let y=40;y<=150;y+=10){
      let ok=true;
      for(let dx=-7;dx<=7&&ok;dx+=1.5)for(let dy=-7;dy<=7&&ok;dy+=1.5)if(Math.abs(terrainElevation({x:x+dx,y:y+dy}))>.001)ok=false;
      if(ok)return{x,y};
    }
    return{x:100,y:100};
  }
  // Workshops (settlement-shop-cutaway.js): one L2 artisan house per trade, closed and opened.
  function shopVariants(){
    const T=window.ConquerShopCutaway?.TRADES,K=window.ConquerCommerce?.WORKSHOP_KINDS;
    if(!T)return[];
    // Home shops on L2 houses and advanced workshops on merchant L3 houses (D-SHOP-L3-261119).
    const grades=[['l2','Bottega L2','Botteghe L2',2],['l3','Bottega avanzata L3','Botteghe avanzate L3',3]];
    return grades.flatMap(([slug,label,family,tier])=>Object.keys(T).map(kind=>({id:'bottega-'+slug+'-'+kind,
      label:label+' · '+(K?.[kind]?.label||kind),family,category:'Edifici',
      // Door side towards the default camera: the thumbnail shows the street front and its sign.
      spec:{type:'house',auto:true,houseLevel:tier,socialTier:tier,w:1.5,h:1,doorSide:1,groundZ:0,shopKind:kind}})));
  }
  // Residential archetypes L1-L4 x D1-D3 (settlement-house-archetypes.js): only the 8 existing ones,
  // each on three lots of different size: the rules dress the plan the game generates for each lot.
  const ARCH_LOTS=[['a',1.5,1],['b',1.9,1.2],['c',1.2,.9]];
  function archetypeVariants(){
    const A=window.ConquerHouseArchetypes;if(!A)return[];
    return A.list().flatMap(k=>{const a=A.ARCHETYPES[k];return ARCH_LOTS.map(([lot,w,h])=>({id:'casa-'+k.toLowerCase()+'-'+lot,
      label:k+' · '+a.label+' · lotto '+lot.toUpperCase(),family:'Case L1–L4 × D1–D3',category:'Edifici',
      spec:{type:'house',auto:true,archetype:k,houseLevel:a.tier,socialTier:a.tier,densityLevel:a.density,w,h,doorSide:1,groundZ:0}}))});
  }
  // Merged lots (LOT-MERGE, settlement-lot-merge.js): the row of two dwellings on L1 and L2 lots, each
  // dwelling with the width of its former house. L3 lots draw the ordinary streetfront houses.
  const ROW_LOTS=[['a',[1.5,1.5],1],['b',[1.9,1.3],1.2],['c',[1.25,1.7],.9]];
  function rowVariants(){
    if(!window.ConquerLotMerge)return[];
    return[[1,'servi'],[2,'artigiani']].flatMap(([tier,who])=>ROW_LOTS.map(([lot,w,h])=>({id:'schiera-l'+tier+'-'+lot,
      label:'Casa a schiera L'+tier+' · '+who+' · lotto '+lot.toUpperCase(),family:'Case a schiera (lotti uniti)',category:'Edifici',
      spec:{type:'house',auto:true,houseLevel:tier,socialTier:tier,w:w[0],h,doorSide:1,groundZ:0,householdResidents:6*tier,
        mergedLot:{version:1,row:{w,h}}}})));
  }
  // Every variant of the gallery (wood ones too) plus a built section.
  function variants(){
    const G=SP().GALLERY;
    return[...G.towers.map(r=>['Torri',r]),...G.walls.map(r=>['Mura',r]),
      ['Mura',['Sezione costruita T2',{type:'built',tier:2,level:1}]],
      ['Mura',['Sezione costruita L2 · P1 a graticcio',{type:'built',tier:2,level:2,upper:'timber',functions:['storage','nobleRoom']}]],
      ['Mura',['Sezione porticata L2',{type:'built',tier:2,level:2,skin:'arcade',functions:['stables',null]}]],
      ['Mura',['Sala larga 2U',{type:'built',span:'wide',tier:2,level:2,flip:true,functions:['throneHall']}]],
      // Infirmary wards (W1 section on both floors, W2 hall): the cutaway shows the furnished rooms.
      ['Mura',['Infermeria · sezione L2',{type:'built',tier:2,level:2,functions:['infirmary','infirmary']}]],
      ['Mura',['Infermeria · sala larga',{type:'built',span:'wide',tier:2,level:2,flip:true,functions:['infirmary']}]],
      // A W3 tower with an attached W1 subtower whose upper room is a latrine (garderobe on its free face).
      ['Torri',['Grande quadrata L3 + sottotorre W1 latrina',{type:'tower',shape:'square',material:'stone',level:3,tier:3,size:2,roofStyle:'battlement',
        attach:[{dx:1.45,dy:0,spec:{type:'tower',shape:'square',material:'stone',level:2,tier:1,size:1,roofStyle:'battlement',functions:[null,'latrine']}}]}]],
      // Framed top (BC-261124): timber-framed jettied top storey on a W3 square stone tower.
      ['Torri',['Grande quadrata L2 · framed top',{type:'tower',shape:'square',material:'stone',level:2,tier:3,size:2,upper:'timber'}]],
      ['Torri',['Grande quadrata L3 · framed top',{type:'tower',shape:'square',material:'stone',level:3,tier:3,size:2,upper:'timber'}]],
      // Military stables (settlement-siege.js stableUnits): stall rows down the long room.
      ['Mura',['Scuderia militare · sezione L1',{type:'built',tier:2,level:1,functions:['stables']}]],
      // Timber longhouse (settlement-wood3d.js): W1 / W2 span, ground floor only, the stone section's rooms.
      ['Mura',['Long house W1',{type:'built',material:'wood',level:1}]],
      ['Mura',['Long house W2',{type:'built',material:'wood',span:'wide',level:1,flip:true}]],
      // Roof covers (BC-251105-09): thatch and turf beside the default shingles, smoke hole on the ridge.
      ['Mura',['Long house W1 · paglia',{type:'built',material:'wood',level:1,roofCover:'thatch'}]],
      ['Mura',['Long house W1 · zolle',{type:'built',material:'wood',level:1,roofCover:'turf'}]],
      ['Mura',['Long house W2 · paglia',{type:'built',material:'wood',span:'wide',level:1,flip:true,roofCover:'thatch'}]],
      ['Mura',['Long house W2 · zolle',{type:'built',material:'wood',span:'wide',level:1,flip:true,roofCover:'turf'}]],
      ['Mura',['Long house W1 · scuderia',{type:'built',material:'wood',level:1,functions:['stables']}]],
      // Lean-to against the inner face of an H2 wall (settlement-lean-to.js): single-pitch roof.
      // Timber + thatch by default; stone and brick on request.
      ['Mura',['Addossato alle mura W1 · legno',{type:'built',leanTo:true,leanMaterial:'wood',leanSide:1,flip:true,level:1,functions:[]}]],
      ['Mura',['Addossato alle mura W1 · legno · scuderia',{type:'built',leanTo:true,leanMaterial:'wood',leanSide:-1,level:1,functions:['stables']}]],
      ['Mura',['Addossato alle mura W1 · pietra',{type:'built',leanTo:true,leanMaterial:'stone',leanSide:1,flip:true,level:1,functions:[]}]],
      ['Mura',['Addossato alle mura W1 · mattoni',{type:'built',leanTo:true,leanMaterial:'brick',masonryMaterial:'brick',leanSide:1,flip:true,level:1,functions:[]}]],
      ['Mura',['Long house W2 · sala comune',{type:'built',material:'wood',span:'wide',level:1,flip:true,functions:['commonHall']}]],...G.gates.map(r=>['Porte',r])]
      .map(([family,[label,spec]])=>({id:slug(label),label,family,spec})).concat(shopVariants(),archetypeVariants(),rowVariants(),hillTowerVariants());
  }
  // Stone towers on a hill crest (user, 24/11/2026): every shape and W with each base, the body
  // half on the hilltop and half on the slope, turned with its door to the summit as placement does.
  const HILL_TOWERS=[['square',1,'quadrata W1'],['square',2,'quadrata W2'],['square',3,'quadrata W3'],['square',4,'Mastio W4'],
    ['round',1,'rotonda W1'],['round',2,'rotonda W2'],['round',3,'rotonda W3'],['dee',2,'a D W2'],['dee',3,'a D W3']];
  const HILL_BASES=[['standard','base standard'],['buttress','contrafforti'],['splayed','scarpa 10°']];
  function hillTowerVariants(){
    if(typeof towerSizeForTier!=='function')return[];
    return HILL_TOWERS.flatMap(([shape,tier,name])=>HILL_BASES.map(([baseStyle,bname])=>{
      const label='Torre '+name+' su bordo collina · '+bname;
      const spec={type:'tower',shape,material:'stone',level:2,tier,roofStyle:'battlement',baseStyle,hill:true,
        ...(shape==='round'?{r:towerSizeForTier('round',tier)}:{size:shape==='dee'?(tier===3?2:1.5):towerSizeForTier('square',tier)})};
      return{id:slug(label),label,family:'Torri su bordo collina',spec};
    }));
  }
  // A gentle crest through the stage spot: hilltop to the north (-y), slope down to the south.
  function hillRelief(){
    const x=spot.x,y=spot.y;
    return{seed:24112026,hills:[{id:'assetlab-hill',levels:[{id:'assetlab-hill-1',z0:0,z1:1,gentleBase:2.5,steepBase:.6,
      top:[{x:x-25,y:y-30},{x:x+25,y:y-30},{x:x+25,y},{x:x-25,y}],center:{x,y:y-15},edgeKinds:['gentle','gentle','gentle','gentle']}]}]};
  }
  function find(id){const v=variants().find(x=>x.id===id);if(!v)throw new Error('asset stage: unknown variant '+id);return v}
  function states(id){
    const {spec}=find(id);
    if(spec.hill)return[{id:'intact',label:'Bordo collina',group:'intatto'}];
    // Open front by day (intact), shutters closed (night, Sunday), cutaway when selected.
    if(spec.type==='house'&&spec.archetype)return[{id:'intact',label:'Nel gioco',group:'intatto'}];
    if(spec.mergedLot)return[{id:'intact',label:'Nel gioco',group:'intatto'},...BUILD_STEPS.map(p=>({id:'build-'+Math.round(p*100),label:'Cantiere '+Math.round(p*100)+'%',group:'costruzione',progress:p}))];
    if(spec.type==='house')return[{id:'intact',label:'Nel gioco',group:'intatto'},{id:'closed',label:'Bottega chiusa',group:'chiusa'},{id:'cutaway',label:'Cutaway',group:'cutaway'}];
    const s=SP().galleryStructure(spec,0,0);
    const out=[{id:'intact',label:'Nel gioco',group:'intatto'}];
    for(const p of BUILD_STEPS)out.push({id:'build-'+Math.round(p*100),label:'Cantiere '+Math.round(p*100)+'%',group:'costruzione',progress:p});
    for(const [phase] of SP().galleryPhases(spec).slice(1))out.push({id:'damage-'+slug(phase),label:phase,group:'danno',phase});
    if(cutawayEligible(s))out.push({id:'cutaway',label:'Cutaway',group:'cutaway'});
    // Pitched stone roofs: one state per non-default feudal pitch (ROOF_PITCHES, 45° is "intact").
    const pitched=s.type==='tower'&&!isWoodTower(s)&&towerRoofStyle(s)==='pitched'||
      s.type==='gate'&&gateRoofStyle(s)==='pitched'&&!gateTimberUpper(s);
    if(pitched)for(const p of ROOF_PITCHES)if(p!==45)out.push({id:'pitch-'+p,label:'Tetto '+p+'°',group:'pendenza',pitch:p});
    return out;
  }
  // Fixed light, weather and clock: two captures of the same state are comparable.
  function steady(rotation,scale){
    State.clock.speed=0;State.clock.day=10.5;State.daylightOverride='day';State.weatherOverride='sun';
    State.view.rotation=((rotation%4)+4)%4;State.view.scale=scale;
    const wrap=document.getElementById('wrap').getBoundingClientRect(),p=w2s(spot,0);
    State.view.x+=wrap.width/2-p.x;State.view.y+=wrap.height*.68-p.y;
  }
  // The structure stands alone: no other structures, ruins, trees or rocks around it.
  // restore() also drops the collapse/heap caches: ruin ids repeat between captures (same day).
  // Trees and rocks go once for good (this frame is only a stage): the landscape layer is then baked
  // once and every capture only rebuilds the layers that depend on structures.
  let staged=false;
  function clear(){
    if(!staged){staged=true;State.environment=[];invalidateSceneCache()}
    State.structures=[];window.ConquerSiege?.restore({...(State.siege||{}),ruins:[]});
  }
  // Returns the structure as the game now holds it (damage can turn it into a ruined stump).
  function apply(spec,state,id){
    // A fixed id: collapse seeds (and so the rubble heaps) derive from it.
    const s={...SP().galleryStructure(spec,spot.x,spot.y),id:'assetlab-'+id};State.structures.push(s);
    if(spec.hill)orientTowerToSummit(s);
    // Attached subtowers (spec.attach: [{dx,dy,spec}]): staged with their parent, which they follow
    // in cutaway (structureCutaway).
    (spec.attach||[]).forEach((a,i)=>State.structures.push({...SP().galleryStructure(a.spec,spot.x+a.dx,spot.y+a.dy),id:'assetlab-'+id+'-sub'+i,parentTowerId:s.id}));
    // Houses are drawn from the urban geometry cache (walls, timber frame, windows): rebuild it.
    if(s.mergedLot)s.mergedLot={...s.mergedLot,sites:[-1,1].map((k,i)=>({id:i?s.id+'-b':s.id,x:s.x+k*1.6,y:s.y,w:1.5,h:1,angle:0}))};
    if(s.type==='house')invalidateUrbanGeometry();
    if(state.progress!=null){
      // 10 days of work around the fixed clock, so progress is exactly the one asked for.
      s.construction={startedDay:State.clock.day-state.progress*10,completeDay:State.clock.day+(1-state.progress)*10};
    }
    if(state.phase){
      const phase=SP().galleryPhases(spec).find(([p])=>p===state.phase);
      const realDraw=draw;draw=()=>{};
      try{phase[1](s)}finally{draw=realDraw}
      // Settled rubble, as a saved game reloads it, not the blocks still falling.
      window.ConquerSiege?.restore(JSON.parse(JSON.stringify(State.siege)));
    }
    if(state.id==='cutaway')s[s.type==='house'?'shopCutaway':'cutaway']=true;
    if(state.id==='closed')s.shopClosed=true;
    return State.structures.find(x=>x.id===s.id)||State.structures[0]||null;
  }
  // Canvas-pixel coverage of a house: its urban faces plus the workshop's street front.
  function houseSilhouette(s,W,H){
    const c=document.getElementById('c'),k=c.width/document.getElementById('wrap').getBoundingClientRect().width;
    const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');g.fillStyle='#fff';
    const fill=pts=>{g.beginPath();pts.forEach((q,i)=>i?g.lineTo(q.x*k,q.y*k):g.moveTo(q.x*k,q.y*k));g.closePath();g.fill()};
    // Archetype houses (L1–L4 × D1–D3) cover their own mesh, larger than the standard plan.
    const arch=s.archetype&&window.ConquerHouse3D?.geometry(s);
    if(arch)for(let t=0;t<arch.col.length;t++){const o=t*9;fill([0,3,6].map(j=>w2sRaw({x:arch.pos[o+j],y:arch.pos[o+j+1]},arch.pos[o+j+2])))}
    const entry=arch?null:urbanHouseGeometry().find(e=>e.house.id===s.id);
    for(const part of entry?.parts||[]){const gz=terrainElevation(part.center);for(const f of urbanHouseFaces(s,part))fill(f.map(v=>w2s(v.p,v.z-gz)))}
    const m=window.ConquerShopCutaway?.buildFront(s)?.mesh;
    if(m)for(let t=0;t<m.col.length;t++){const o=t*9;fill([0,3,6].map(j=>w2sRaw({x:m.pos[o+j],y:m.pos[o+j+1]},m.pos[o+j+2])))}
    return g.getImageData(0,0,W,H).data;
  }
  // The world renders only in World 3D (D-RENDER-3D-261111): a capture without it is an error.
  function renderer(){return window.ConquerWorld3D?.active?.()?'webgl2':'none'}
  function frame(){
    invalidateSceneCache();window.ConquerWallWalk?.invalidate?.();window.ConquerWorld3D?.invalidate?.();draw();
    const c=document.getElementById('c');
    return c.getContext('2d').getImageData(0,0,c.width,c.height);
  }
  function summary(s){
    if(!s)return{present:false};
    const st=window.ConquerSiege?.integrity?.(s);
    return{present:true,type:s.type,material:s.material||'stone',level:s.level??null,tier:s.tier??null,
      progress:+constructionProgress(s).toFixed(3),cutaway:structureCutaway(s)||!!window.ConquerShopCutaway?.active(s),ruined:!!(s.ruined||s.ruin),
      hp:st?.core?+(st.core.hp/st.core.max).toFixed(3):null,door:st?.door?+(st.door.hp/st.door.max).toFixed(3):null};
  }
  // capture(id, stateId, {rotation 0..3, scale}) -> {dataUrl, width, height, coverage, structure}
  function capture(id,stateId='intact',{rotation=0,scale=4}={}){
    const v=find(id),state=states(id).find(x=>x.id===stateId);
    if(!state)throw new Error('asset stage: '+id+' has no state '+stateId);
    spot=spot||flatSpot();
    const keep=State.structures;
    // Flags, torches, guards and builders animate on performance.now(): one frozen instant makes two
    // captures of the same state identical. The real clock still times the capture itself.
    const realNow=performance.now.bind(performance);
    performance.now=()=>FROZEN_MS;
    // Breaches split a wall into new segments with uid() (crypto.randomUUID): counted ids keep their
    // rubble seeds stable too.
    let serial=0;crypto.randomUUID=()=>'assetlab-'+id+'-'+(serial++);
    // Pitch states set the feudal roof pitch for this capture only (roofPitch() reads State.policies).
    const policies=State.policies||(State.policies={}),keepPitch=policies.roofPitch;
    policies.roofPitch=state.pitch??45;
    const keepRelief=State.relief;
    if(v.spec.hill){State.relief=hillRelief();clearReliefBandCache()}
    try{
      const t=[realNow()],lap=()=>t.push(realNow());
      clear();steady(rotation,scale);lap();
      // The empty view right before the full one: same caches, same frame of the clock.
      frame();const empty=frame();lap();
      const s=apply(v.spec,state,id);lap();const full=frame();lap();
      const W=full.width,H=full.height,a=full.data,b=empty.data,mask=new Uint8Array(W*H);
      // Dark timber frames, iron brackets and shop shutters are within 30 of the dark stage ground:
      // inside the house's own projected silhouette a finer threshold applies.
      const near=s?.type==='house'?houseSilhouette(s,W,H):null;
      for(let i=0,p=0;p<W*H;p++,i+=4)
        if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>(near?.[i+3]?8:30))mask[p]=1;
      // Background is what is unchanged AND reachable from the frame edge: a crack or a door the
      // colour of the grass inside the silhouette stays part of the structure.
      const bg=new Uint8Array(W*H),queue=new Int32Array(W*H);let qh=0,qt=0;
      const seed=p=>{if(!mask[p]&&!bg[p]){bg[p]=1;queue[qt++]=p}};
      for(let x=0;x<W;x++){seed(x);seed((H-1)*W+x)}
      for(let y=0;y<H;y++){seed(y*W);seed(y*W+W-1)}
      while(qh<qt){
        const p=queue[qh++],x=p%W;
        if(x>0)seed(p-1);if(x<W-1)seed(p+1);if(p>=W)seed(p-W);if(p<W*(H-1))seed(p+W);
      }
      let x0=W,y0=H,x1=-1,y1=-1,n=0;
      for(let p=0;p<W*H;p++){
        if(bg[p])continue;
        mask[p]=1;n++;const x=p%W,y=(p/W)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      }
      const result={id,state:stateId,label:v.label,family:v.family,structure:summary(s),coverage:n/(W*H),renderer:renderer()};
      if(x1<0)return{...result,dataUrl:null,width:0,height:0};
      const pad=6;x0=Math.max(0,x0-pad);y0=Math.max(0,y0-pad);x1=Math.min(W-1,x1+pad);y1=Math.min(H-1,y1+pad);
      const w=x1-x0+1,h=y1-y0+1,out=document.createElement('canvas');out.width=w;out.height=h;
      const og=out.getContext('2d'),img=og.createImageData(w,h);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const p=(y+y0)*W+x+x0,o=(y*w+x)*4,i=p*4;
        if(!mask[p])continue;
        img.data[o]=a[i];img.data[o+1]=a[i+1];img.data[o+2]=a[i+2];img.data[o+3]=255;
      }
      og.putImageData(img,0,0);lap();
      const dataUrl=out.toDataURL('image/png');lap();
      // Diagnostics: ms spent clearing, on the empty view, staging the state, the full view, masking, encoding.
      const ms=t.slice(1).map((v,i)=>Math.round(v-t[i]));
      // origin: where the crop sits in the stage view, so two states can be compared pixel by pixel.
      return{...result,dataUrl,width:w,height:h,origin:[x0,y0],ms:{clear:ms[0],empty:ms[1],stage:ms[2],full:ms[3],mask:ms[4],encode:ms[5]}};
    }finally{
      delete performance.now;delete crypto.randomUUID;
      if(keepPitch===undefined)delete policies.roofPitch;else policies.roofPitch=keepPitch;
      if(v.spec.hill){State.relief=keepRelief;clearReliefBandCache()}
      State.structures=keep;window.ConquerSiege?.restore({...(State.siege||{}),ruins:[]});invalidateSceneCache();
      if(v.spec.type==='house')invalidateUrbanGeometry();
    }
  }
  window.ConquerAssetStage={variants,states,capture,renderer};
})();
