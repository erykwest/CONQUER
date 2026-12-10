'use strict';
// CONQUER urban heatmap overlay (URB-HEAT-02): the seven channels of ConquerUrbanHeatmaps drawn
// over the Builder map, plus the social tier and lot density of every house. Read-only: it never
// changes State, houses, lots or saves. Opened from the DEV panel (select #devHeatmap).
// Sources come from the live structures (sourcesFrom, pure and tested in Node):
//   well → plaza 14U · plaza → plaza 10U · market/tavern → market · townhall/church/guild/
//   balivo/bargello → civic · castle (tower/gate/built) → castle + guard · training → guard ·
//   field/vineyard → workplace · industries (quarry, mine, mills, logging) → industry ·
//   workshop houses (shopKind) → workshop · roads → road every 3U.
// Crime has no territorial source yet (the Crime system is global): its channel stays uniform.
(function(root){
  const ROAD_STEP=3,MARGIN=12,CELL=2,MAX_CELLS=65536;
  const CIVIC=new Set(['townhall','church','guild','balivo','bargello']);
  const INDUSTRY=new Set(['quarry','mine','loggingCamp','watermill','windmill','windmillA','windmillB']);
  const CASTLE=new Set(['tower','gate','built']);
  const centre=s=>Array.isArray(s.points)&&s.points.length?
    s.points.reduce((a,p)=>({x:a.x+p.x/s.points.length,y:a.y+p.y/s.points.length}),{x:0,y:0}):
    Number.isFinite(s.x)&&Number.isFinite(s.y)?{x:s.x,y:s.y}:null;
  function sourcesFrom(structures,{isIndustry=null}={}){
    const out=[],add=(kind,p,radius,strength=1)=>{if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y))out.push({kind,x:p.x,y:p.y,radius,strength})};
    for(const s of structures||[]){
      if(!s||s.destroyed||s.ruined)continue;
      const t=s.type,c=centre(s);
      if(t==='road'&&s.a&&s.b){
        const L=Math.hypot(s.b.x-s.a.x,s.b.y-s.a.y),n=Math.max(1,Math.round(L/ROAD_STEP));
        for(let i=0;i<n;i++){const k=(i+.5)/n;add('road',{x:s.a.x+(s.b.x-s.a.x)*k,y:s.a.y+(s.b.y-s.a.y)*k},3.5,.5)}
      }
      else if(t==='well')add('plaza',c,14);
      else if(t==='plaza')add('plaza',c,10);
      else if(t==='market')add('market',c,12);
      else if(t==='tavern')add('market',c,8,.6);
      else if(CIVIC.has(t))add('civic',c,12);
      else if(t==='training')add('guard',c,10);
      else if(CASTLE.has(t)){add('castle',c,14,.7);if(t!=='built')add('guard',c,8,.8)}
      else if(t==='field'||t==='vineyard')add('workplace',c,10,.6);
      else if(INDUSTRY.has(t)||(isIndustry&&isIndustry(s)))add('industry',c,10);
      else if(t==='house'&&s.shopKind)add('workshop',c,6,.5);
    }
    return out;
  }
  // Grid over the settled area: houses and every structure that is a source (except roads, which
  // run to the map border), plus a margin, at most 65,536 cells.
  const EXTENT=new Set(['house','well','plaza','market','tavern','training','field','vineyard',...CIVIC,...INDUSTRY,...CASTLE]);
  function extentOf(structures){
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(const s of structures||[]){
      if(!s||s.destroyed||s.ruined||!EXTENT.has(s.type))continue;
      const c=centre(s);if(!c)continue;x0=Math.min(x0,c.x);y0=Math.min(y0,c.y);x1=Math.max(x1,c.x);y1=Math.max(y1,c.y);
    }
    if(!Number.isFinite(x0))return null;
    x0-=MARGIN;y0-=MARGIN;x1+=MARGIN;y1+=MARGIN;
    let cell=CELL;while(Math.ceil((x1-x0)/cell)*Math.ceil((y1-y0)/cell)>MAX_CELLS)cell*=2;
    return{originX:x0,originY:y0,cellSize:cell,width:Math.max(1,Math.ceil((x1-x0)/cell)),height:Math.max(1,Math.ceil((y1-y0)/cell))};
  }
  function buildGrid(HM,structures,opts={}){
    const ext=extentOf(structures);if(!HM||!ext)return null;
    const grid=HM.createGrid({...ext,sources:sourcesFrom(structures,opts)});
    // Display range per channel: colours span min..max so differences read on a flat base.
    grid.range={};
    for(const [k,a] of Object.entries(grid.values)){let lo=Infinity,hi=-Infinity;for(const v of a){if(v<lo)lo=v;if(v>hi)hi=v}grid.range[k]=[lo,hi]}
    return grid;
  }
  const api={sourcesFrom,extentOf,buildGrid,MODES:['off','demandL1','demandL2','demandL3','demandL4','prestige','security','crime','tiers','density']};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(!root)return;
  root.ConquerHeatmapOverlay=api;

  // ---------- browser: overlay canvas in #wrap, above the weather layer, below the panels
  const TIER=['#c9a227','#3a7bd5','#2fa36b','#b03a8c'],DENS=['#8fd18b','#f0b347','#e0533d'];
  let mode='off',canvas=null,grid=null,gridKey='',viewKey='',raf=0;
  const structuresKey=()=>{const S=State.structures||[];let h=S.length;for(const s of S)if(s.type!=='house'||s.shopKind)h=(h*31+String(s.id).length+(s.type||'').length)|0;
    return[S.length,h,typeof urbanRevision!=='undefined'?urbanRevision:0].join('|')};
  function ensureCanvas(){
    if(canvas)return canvas;
    const wrap=document.getElementById('wrap');if(!wrap)return null;
    canvas=document.createElement('canvas');canvas.id='heatmapCanvas';canvas.setAttribute('aria-hidden','true');
    canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4';
    wrap.appendChild(canvas);return canvas;
  }
  // World point to canvas CSS pixels: the same projection pointerScreen/s2w invert.
  const toScreen=p=>w2s(p,0);
  function paint(){
    raf=0;const cv=ensureCanvas();if(!cv)return;
    const r=cv.getBoundingClientRect(),dpr=window.devicePixelRatio||1;
    if(cv.width!==Math.round(r.width*dpr)||cv.height!==Math.round(r.height*dpr)){cv.width=Math.round(r.width*dpr);cv.height=Math.round(r.height*dpr)}
    const g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);
    if(mode==='off')return legend('');
    g.setTransform(dpr,0,0,dpr,0,0);
    if(mode==='tiers'||mode==='density'){
      const houses=(State.structures||[]).filter(s=>s.type==='house');
      for(const h of houses){
        const q=toScreen(h),tier=Math.max(1,Math.min(4,Math.floor(h.socialTier??h.houseLevel??1)));
        const d=Math.max(1,Math.min(3,Math.floor(h.densityLevel||1)));
        g.fillStyle=mode==='tiers'?TIER[tier-1]:DENS[d-1];g.beginPath();g.arc(q.x,q.y,6,0,Math.PI*2);g.fill();
        g.strokeStyle='#111';g.lineWidth=1.2;g.stroke();
      }
      return legend(mode==='tiers'?TIER.map((c,i)=>`<span style="color:${c}">●</span> L${i+1}`).join(' '):
        DENS.map((c,i)=>`<span style="color:${c}">●</span> D${i+1}`).join(' '));
    }
    const key=structuresKey();
    if(!grid||key!==gridKey){grid=buildGrid(window.ConquerUrbanHeatmaps,State.structures,{isIndustry:s=>!!window.ConquerIndustries?.is?.(s)});gridKey=key}
    if(!grid)return legend('Nessun insediamento');
    const a=grid.values[mode],[lo,hi]=grid.range[mode],span=hi-lo,cs=grid.cellSize;
    for(let j=0;j<grid.height;j++)for(let i=0;i<grid.width;i++){
      const v=span>1e-6?(a[j*grid.width+i]-lo)/span:0;if(v<.03)continue;
      const x0=grid.originX+i*cs,y0=grid.originY+j*cs;
      const P=[toScreen({x:x0,y:y0}),toScreen({x:x0+cs,y:y0}),toScreen({x:x0+cs,y:y0+cs}),toScreen({x:x0,y:y0+cs})];
      g.fillStyle=mode==='crime'?`rgba(220,40,40,${(.6*v).toFixed(3)})`:mode==='security'?`rgba(40,120,230,${(.6*v).toFixed(3)})`:
        `rgba(255,${Math.round(210-170*v)},0,${(.08+.5*v).toFixed(3)})`;
      g.beginPath();g.moveTo(P[0].x,P[0].y);for(let k=1;k<4;k++)g.lineTo(P[k].x,P[k].y);g.closePath();g.fill();
    }
    legend(`valori ${lo.toFixed(2)}–${hi.toFixed(2)}`+(span<.01?' · uniforme: nessuna sorgente':''));
  }
  function legend(html){const el=document.getElementById('devHeatmapLegend');if(el)el.innerHTML=html}
  // Repaint when the camera, the season light or the settlement changes; idle otherwise.
  function tick(){
    if(mode!=='off'){
      const v=State.view,k=[v.x,v.y,v.scale,v.rotation,typeof isPlanView==='function'&&isPlanView()?1:0,structuresKey(),innerWidth,innerHeight].join('|');
      if(k!==viewKey){viewKey=k;paint()}
    }
    requestAnimationFrame(tick);
  }
  function setMode(next){
    mode=api.MODES.includes(next)?next:'off';viewKey='';
    const sel=document.getElementById('devHeatmap');if(sel&&sel.value!==mode)sel.value=mode;
    if(!raf)raf=requestAnimationFrame(paint);
  }
  api.setMode=setMode;api.mode=()=>mode;api.grid=()=>grid;api.repaint=()=>{viewKey='';paint()};
  function init(){
    const sel=document.getElementById('devHeatmap');if(sel)sel.onchange=e=>setMode(e.target.value);
    requestAnimationFrame(tick);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})(typeof window!=='undefined'?window:null);
