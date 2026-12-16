'use strict';
// Heraldry geometry shared by the SVG editor (settlement-heraldry.js) and the 3D meshes
// that wear the arms (ship flags and sails): the field partitions as SVG path data on a
// 100x100 box, and a sampler that turns a heraldry {pattern,c1..c4,symbol} into a grid of
// colours over the 160x100 flag layout (field stretched 1.6:1, charge in the middle),
// synchronously, with Path2D hit tests: no image to wait for.
(() => {
  const DEFAULT=Object.freeze({pattern:'quarterly',c1:'#b32628',c2:'#eac15b',symbol:'lion',c3:'#111111',c4:'#f5e8c8'});
  // c1 fills the path; the rest of the field is c2 (plain2 is all c2).
  const PATTERNS=Object.freeze({
    plain1:'M0 0H100V100H0Z',plain2:'',
    perFess:'M0 0H100V50H0Z',
    pale:'M38 0H62V100H38Z',
    billet:'M43 18H57V49H43Z',
    cross:'M39 0H61V100H39ZM0 39H100V61H0Z',
    fess:'M0 39H100V61H0Z',
    pall:'M0 0L50 44 100 0 100 17 59 56 59 100 41 100 41 56 0 17Z',
    chevron:'M0 69L50 20 100 69 100 86 50 39 0 86Z',
    lozenge:'M50 14L85 50 50 86 15 50Z',
    pile:'M5 0H95L50 87Z',
    saltire:'M0 0H18L100 82V100H82L0 18ZM82 0H100V18L18 100H0V82Z',
    perPale:'M0 0H50V100H0Z',
    perBend:'M0 0H100V100Z',
    perSaltire:'M0 0L50 50 100 0ZM0 100L50 50 100 100Z',
    quarterly:'M0 0H50V50H0ZM50 50H100V100H50Z',
    bend:'M0 0H24L100 76V100H76L0 24Z',
    gyron:'M0 0H100L50 50ZM0 100L50 50 100 100Z',
    point:'M0 0H100V100L50 32 0 100Z',
    wavy:'M0 40Q12 28 25 40T50 40T75 40T100 40V62Q87 74 75 62T50 62T25 62T0 62Z'
  });
  let hit=null;
  const paths=new Map();
  function path2d(d){let p=paths.get(d);if(!p){p=new Path2D(d);paths.set(d,p)}return p}
  function hitContext(){
    if(hit)return hit;
    if(typeof document==='undefined'||typeof Path2D==='undefined')return null;
    hit=document.createElement('canvas').getContext('2d');
    return hit;
  }
  const cache=new Map();
  // colours[row][col] for a cols x rows grid over the flag (row 0 at the top, col 0 at the hoist).
  function sample(h,cols,rows){
    h={...DEFAULT,...(h||{})};
    const key=[h.pattern,h.c1,h.c2,h.symbol,h.c3,h.c4,cols,rows].join('|');
    if(cache.has(key))return cache.get(key);
    const g=hitContext(),field=PATTERNS[h.pattern]??PATTERNS.quarterly;
    const sym=(typeof window!=='undefined'&&window.CONQUER_HERALDRY_SYMBOLS||[]).find(s=>s.id===h.symbol);
    const src=sym&&window.CONQUER_HERALDRY_SOURCES?.[sym.source];
    // The charge sits in a 66x66 box at (47,17) of the 160x100 flag, viewBox fitted "meet".
    let toSym=null;
    if(src?.path&&Array.isArray(sym.viewBox)){
      const [bx,by,bw,bh]=sym.viewBox,s=Math.min(66/bw,66/bh),ox=47+(66-bw*s)/2,oy=17+(66-bh*s)/2;
      toSym=(x,y)=>{const u=(x-ox)/s+bx,v=(y-oy)/s+by;return u>=bx&&u<=bx+bw&&v>=by&&v<=by+bh?[u,v]:null};
    }
    const out=[];
    for(let r=0;r<rows;r++){
      const row=[];
      for(let c=0;c<cols;c++){
        const x=(c+.5)/cols*160,y=(r+.5)/rows*100;
        let col=h.c2;
        if(field&&(!g?fallback(h.pattern,x/1.6,y):g.isPointInPath(path2d(field),x/1.6,y)))col=h.c1;
        const q=g&&toSym&&toSym(x,y);
        if(q&&g.isPointInPath(path2d(src.path),q[0],q[1]))col=h.c3;
        row.push(col);
      }
      out.push(row);
    }
    cache.set(key,out);
    if(cache.size>64)cache.delete(cache.keys().next().value);
    return out;
  }
  // Without a canvas (tests, workers): a few partitions by geometry, the rest as plain c1/c2.
  function fallback(id,x,y){
    if(id==='plain1')return true;
    if(id==='perFess')return y<50;
    if(id==='perPale')return x<50;
    if(id==='quarterly')return(x<50)===(y<50);
    if(id==='cross')return Math.abs(x-50)<11||Math.abs(y-50)<11;
    return false;
  }
  // ---- The arms as Canvas paths (WORKERS-W1, 16/12/2026) ----
  // A soldier pose tile is painted on the main thread or in a tile worker (src/figure-tile-worker.js),
  // where an SVG image cannot be decoded; both draw the arms with these paths, so the two tiles are
  // the same to the pixel. The layout is the SVG rectangle of settlement-heraldry.js: a 160x100 box,
  // the field stretched 1.6:1, the charge in a 66x66 box at (47,17), its viewBox fitted "meet" and
  // cropped (overflow hidden), filled with c3 and outlined with c4 (round joins and caps). The SVG's
  // outline has a fixed width on screen (vector-effect non-scaling-stroke): here strokeWidth is in
  // the units of g when paintArms is called, the caller's own space (see ARMS_STROKE).
  // The charge sources (heraldry-symbols.js) are whole sheets holding every charge: each charge keeps
  // only the contours whose box meets its viewBox (plus a margin for the outline). Under the nonzero
  // rule a contour outside the viewBox fills nothing inside it, so the crop draws the same pixels as
  // the whole sheet clipped, with a fraction of the path. Each kept contour is its own source text with
  // only its start made absolute, at the single-precision point the browser's path parser reaches there
  // (it adds relative coordinates in float): the same points to the bit (qa/tile-worker-browser.mjs).
  const ARMS_STROKE=1.5;
  function sheetContours(d){
    const re=/[MmLlHhVvCcSsQqTtAaZz]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g,tok=[];let t;
    while((t=re.exec(d)))tok.push([t[0],t.index]);
    const f=Math.fround,isCmd=v=>/[a-zA-Z]/.test(v),out=[];
    let i=0,cmd='',cx=0,cy=0,sx=0,sy=0,cur=null;
    const num=()=>f(+tok[i++][0]);
    const box=(x,y)=>{if(x<cur.b[0])cur.b[0]=x;if(y<cur.b[1])cur.b[1]=y;if(x>cur.b[2])cur.b[2]=x;if(y>cur.b[3])cur.b[3]=y};
    while(i<tok.length){
      if(isCmd(tok[i][0]))cmd=tok[i++][0];
      else if(!cmd)return null;
      const rel=cmd===cmd.toLowerCase(),C=cmd.toUpperCase(),ox=cx,oy=cy;
      const pt=()=>{const x=num(),y=num();return rel?[f(x+ox),f(y+oy)]:[x,y]};
      if(C==='Z'){if(!cur)return null;cur.end=tok[i-1][1]+1;cx=sx;cy=sy;cur=null;continue}
      if(C==='M'){
        if(cur)return null;   // a contour left open: the whole sheet
        [cx,cy]=pt();sx=cx;sy=cy;
        cur={start:[cx,cy],from:i<tok.length?tok[i][1]:d.length,implicit:i<tok.length&&!isCmd(tok[i][0]),b:[cx,cy,cx,cy]};
        out.push(cur);cmd=rel?'l':'L';continue;
      }
      if(!cur)return null;   // drawing after a close without a move: the whole sheet
      const n={L:1,C:3,S:2,Q:2,T:1}[C];
      if(n){for(let k=0;k<n;k++){const q=pt();box(q[0],q[1]);if(k===n-1)[cx,cy]=q}}
      else if(C==='H'){const x=num();cx=rel?f(x+ox):x;box(cx,cy)}
      else if(C==='V'){const y=num();cy=rel?f(y+oy):y;box(cx,cy)}
      else return null;   // arcs: not in the sources
      if(!Number.isFinite(cx)||!Number.isFinite(cy))return null;
    }
    if(cur)return null;
    return out.map(c=>({b:c.b,d:'M'+c.start[0]+' '+c.start[1]+(c.implicit?'l':'')+d.slice(c.from,c.end)}));
  }
  const charges=new Map();
  // The cropped charge of a symbol, a Path2D in its source's coordinates, with its viewBox (null: none).
  function chargePath(id){
    if(charges.has(id))return charges.get(id);
    const sym=(window.CONQUER_HERALDRY_SYMBOLS||[]).find(s=>s.id===id),src=sym&&window.CONQUER_HERALDRY_SOURCES?.[sym.source];
    let entry=null;
    if(src?.path&&Array.isArray(sym.viewBox)&&sym.viewBox.length===4&&typeof Path2D!=='undefined'){
      const [bx,by,bw,bh]=sym.viewBox,m=.5*Math.max(bw,bh),list=sheetContours(src.path);
      const keep=list?list.filter(c=>c.b[2]>=bx-m&&c.b[0]<=bx+bw+m&&c.b[3]>=by-m&&c.b[1]<=by+bh+m):null;
      const d=keep?keep.map(c=>c.d).join(''):src.path;
      // cut: the contours left out (qa/tile-worker-browser.mjs checks that they paint nothing inside).
      entry={path:new Path2D(d),d,viewBox:sym.viewBox,contours:keep?keep.length:-1,of:list?list.length:-1,cut:()=>list?list.filter(c=>!keep.includes(c)).map(c=>c.d).join(''):''};
    }
    charges.set(id,entry);return entry;
  }
  // The arms h ({pattern,c1..c4,symbol}) into the box (x, y, w, hh) of g, where drawImage would put
  // the SVG rectangle.
  function paintArms(g,x,y,w,hh,h,strokeWidth=ARMS_STROKE){
    h={...DEFAULT,...(h||{})};
    g.save();
    try{
      g.translate(x,y);g.scale(w/160,hh/100);
      g.save();g.scale(1.6,1);g.fillStyle=h.c2;g.fillRect(0,0,100,100);
      const field=PATTERNS[h.pattern];if(field){g.fillStyle=h.c1;g.fill(path2d(field))}
      g.restore();
      const charge=chargePath(h.symbol);
      if(charge){
        const [bx,by,bw,bh]=charge.viewBox,s=Math.min(66/bw,66/bh),ox=47+(66-bw*s)/2-bx*s,oy=17+(66-bh*s)/2-by*s;
        g.beginPath();g.rect(47,17,66,66);g.clip();
        // The charge mapped into the caller's space, drawn there: its outline is strokeWidth wide in it.
        const p=new Path2D();p.addPath(charge.path,new DOMMatrix([w/160*s,0,0,hh/100*s,x+w/160*ox,y+hh/100*oy]));
        g.scale(160/w,100/hh);g.translate(-x,-y);
        g.fillStyle=h.c3;g.fill(p);
        g.strokeStyle=h.c4;g.lineWidth=strokeWidth;g.lineJoin='round';g.lineCap='round';g.stroke(p);
      }
    }finally{g.restore()}
  }
  window.ConquerHeraldryShapes=Object.freeze({DEFAULT,PATTERNS,sample,paintArms,chargePath,ARMS_STROKE});
})();
