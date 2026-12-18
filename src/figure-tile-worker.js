'use strict';
// CONQUER — figure tile worker (MAIN-THREAD-LOAD workers: W0 pilot, W1 in the game, 16/12/2026).
// Paints soldier pose tiles off the main thread with the game's own figure painters (the same scripts,
// loaded here with importScripts at the page's ?v=), into a CPU OffscreenCanvas (willReadFrequently:
// the raster stays on this thread, never in the GPU process, unlike the GPU atlas canvas retired on
// 04/12). The steps of a tile are those of settlement-world3d.js paintTileAt: the view scale of this
// tile size and span, the projection reduced to the feet point, the slot clip of the staged atlases.
// What the painters read from the page is sent by the page at init: plain values (constants, part of
// State), the source of pure helper functions; again ('state') when the arms, the kingdom's helmet and
// shield or the policies change. The arms are drawn as Canvas paths (ConquerHeraldryShapes.paintArms,
// heraldry-shapes.js with heraldry-symbols.js), as the page does for these tiles: a worker cannot decode
// the SVG (W1, product owner OK 16/12).
// Messages in:  {type:'init', scripts:[url], values:{name:value}, fns:{name:source}, returns:{name:value}, state:{...},
//                spec:{SOLDIER_SR,SOLDIER_TILE,SOLDIER_FEET}}
//               {type:'state', returns:{name:value}, state:{...}}
//               {type:'paint', id|epoch, clock?, tiles:[{pk?, key, T, span, clip, job}]}
//               job: a foot soldier {type, livery, pose, view} (ConquerCombatAnim.drawFigure) or, since W2, a
//               knight {kind:'knight', sizeU, o} (ConquerMounted2D.drawView; o.paint true = the realm arms)
// Messages out: {type:'ready'} | {type:'error', id, epoch, keys:[pk], message} |
//               {type:'painted', id, epoch, tiles:[{pk, key, T, ms, data:ArrayBuffer}]} (RGBA, transferred)
self.window=self;
self.devicePixelRatio=1;
// Every canvas a painter makes for its caches is a CPU canvas (willReadFrequently), as the tile itself: a
// cache canvas the GPU backs is copied into a tile with a different resampling than a CPU one (W0 pilot).
const cpuCanvas=(w,h)=>{const c=new OffscreenCanvas(w,h),get=c.getContext.bind(c);c.getContext=(type,o)=>get(type,type==='2d'?{...(o||{}),willReadFrequently:true}:o);return c};
self.document={createElement:tag=>tag==='canvas'?cpuCanvas(1,1):{style:{},getContext:()=>null},getElementById:()=>null};
let spec=null,feet={x:0,y:0};
// Page settings read through a function (unitHelmet(), unitShield(): kingdom policies): their current value.
function setReturns(r){for(const [k,v] of Object.entries(r||{}))self[k]=()=>v}
function setup(m){
  for(const [k,v] of Object.entries(m.values||{}))self[k]=v;
  for(const [k,src] of Object.entries(m.fns||{}))self[k]=(0,eval)('('+src+')');
  setReturns(m.returns);
  self.State=m.state||{};
  spec=m.spec;
  // The projection and render context the figure painters use (settlement-core.js / settlement-castle.js):
  // a tile projects every point to its feet point; nothing below a tile is terrain or a house.
  self.ctx=null;
  self.w2s=()=>({x:feet.x,y:feet.y});
  self.w2sRaw=p=>({x:p.x,y:p.y});
  self.terrainElevation=()=>0;
  self.withProjectionGroundZ=(z,fn)=>fn();
  self.withUrbanFigureOcclusion=(p,z,fn)=>fn();
  self.withRenderContext=(next,fn)=>{const prev=self.ctx;self.ctx=next;try{return fn()}finally{self.ctx=prev}};
  self.__conquerHeraldryCanvas={paint(g,x,y,w,h){if(!self.ConquerHeraldryShapes?.paintArms)return false;self.ConquerHeraldryShapes.paintArms(g,x,y,w,h,self.State.heraldry);return true},signature:()=>'worker',invalidate(){}};
  importScripts(...m.scripts);
}
function paintTile(t){
  const T=t.T,c=new OffscreenCanvas(T,T),g=c.getContext('2d',{willReadFrequently:true});
  const keepView=self.State.view;
  self.State.view={...(keepView||{}),scale:spec.SOLDIER_SR*(T/spec.SOLDIER_TILE)/(t.span>0?t.span:1)};
  feet={x:T/2,y:T*spec.SOLDIER_FEET};
  if(t.clip){g.save();g.beginPath();g.rect(0,0,T,T);g.clip()}
  const j=t.job,t0=performance.now();
  try{self.withRenderContext(g,()=>j.kind==='knight'
    ?self.ConquerMounted2D.drawView(g,feet.x,feet.y,Math.max(1.5,self.State.view.scale*j.sizeU),{...j.o,paint:j.o.paint?self.__conquerHeraldryCanvas.paint:null})
    :self.ConquerCombatAnim.drawFigure({x:0,y:0},0,j.type,'COMBAT_TILE',0,j.livery,j.pose,j.view,true))}
  finally{self.State.view=keepView;if(t.clip)g.restore()}
  const ms=performance.now()-t0;
  return{pk:t.pk,key:t.key,T,ms,data:g.getImageData(0,0,T,T).data.buffer};
}
self.onmessage=e=>{
  const m=e.data;
  try{
    if(m.type==='init'){setup(m);self.postMessage({type:'ready'});return}
    if(m.type==='state'){setReturns(m.returns);self.State={...self.State,...(m.state||{})};return}
    // trace: one tile painted through a recording context (method, arguments, fill/stroke), for diagnosis.
    if(m.type==='trace'){const log=[];const rec=(o,tag)=>new Proxy(o,{get(x,k){const v=x[k];return typeof v==='function'?(...a)=>{log.push(tag+':'+String(k)+'('+a.map(y=>typeof y==='number'?y.toFixed(4):typeof y==='object'?(y&&y.width?'canvas'+y.width+'x'+y.height:'obj'):String(y)).join(',')+')|'+x.fillStyle+'|'+x.strokeStyle+'|'+x.lineWidth+'|'+x.globalAlpha+'|'+x.globalCompositeOperation);return v.apply(x,a)}:v},set(x,k,v){x[k]=v;return true}});
      const OC=self.OffscreenCanvas.prototype.getContext;let nCache=0;self.OffscreenCanvas.prototype.getContext=function(type,o){const g=OC.call(this,type,o);return type==='2d'?rec(g,'cache'+(nCache++)):g};const t=m.tile,T=t.T,c=new OffscreenCanvas(T,T),real=c.getContext('2d',{willReadFrequently:true});
      const g=rec(real,'tile');
      const keepView=self.State.view;self.State.view={...(keepView||{}),scale:spec.SOLDIER_SR*(T/spec.SOLDIER_TILE)/(t.span>0?t.span:1)};feet={x:T/2,y:T*spec.SOLDIER_FEET};
      try{self.withRenderContext(g,()=>self.ConquerCombatAnim.drawFigure({x:0,y:0},0,t.job.type,'COMBAT_TILE',0,t.job.livery,t.job.pose,t.job.view,true))}finally{self.State.view=keepView;self.OffscreenCanvas.prototype.getContext=OC}
      self.postMessage({type:'traced',log});return}
    if(m.type==='paint'){
      if(m.clock)self.State.clock=m.clock;
      const tiles=m.tiles.map(paintTile);
      self.postMessage({type:'painted',id:m.id,epoch:m.epoch,tiles},tiles.map(t=>t.data));
    }
  }catch(err){self.postMessage({type:'error',id:m.id,epoch:m.epoch,keys:(m.tiles||[]).map(t=>t.pk),message:String(err&&err.stack||err)})}
};
