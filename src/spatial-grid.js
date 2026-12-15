'use strict';
// CONQUER — uniform grid of points for "who is near (x, y)?" (MAIN-THREAD-LOAD, 15/12/2026).
// Shared by the combat (archer targets, who sees whom) and meant for every crowd that asks it of
// thousands of agents (soldiers now, citizens next): each query looks at the cells around the point
// instead of every item. No DOM, runs in Node.
//
// build(list) indexes the items of an array by their x, y (objects read once, then plain numbers):
// a counting sort into typed arrays, no per-cell arrays or Map, O(n). The cells cover the items'
// bounding box with direct indices (no hashing: no cell is visited twice). Rebuild it when the items
// move; it keeps the list, so the items are returned as they are (buildXY: from arrays of numbers,
// answers are indices). An item with a NaN coordinate is in
// no cell: no query finds it.
//
// Queries walk rings of cells around the point's cell, nearest ring first, each cell once.
// nearest(x, y, rMax, accept) returns the item nearest to (x, y) within rMax (inclusive) that
// accept(item, d2, i) takes, exactly as a scan of the whole list in order keeping the first strictly
// nearer one would (ties to the lowest index): the candidates of the rings walked so far wait in a heap
// by (d2, index), and one is tried only when no cell left can hold a nearer or equally near item (after
// ring k every item not seen yet is at least k cells away). accept is called only until one is taken.
// some(x, y, rMax, test) answers whether test(item, d2, i) holds for an item within rMax (inclusive),
// trying the nearest rings first: the answer of list.some() on those items.
(function(root){
  function Grid(cell){
    this.cell=cell>0?cell:1;this.inv=1/this.cell;this.list=null;this.n=0;
    this.X=new Float64Array(0);this.Y=new Float64Array(0);this.items=new Int32Array(0);this.cellOf=new Int32Array(0);
    this.start=new Int32Array(1);this.fill=new Int32Array(0);
    this.x0=0;this.y0=0;this.cols=0;this.rows=0;
    this.hd=[];this.hi=[];   // heap of candidates: squared distance, index
  }
  Grid.prototype.build=function(list){
    const n=list.length;this._reserve(n);this.list=list;
    for(let i=0;i<n;i++){const o=list[i];this.X[i]=+o.x;this.Y[i]=+o.y}
    return this._index(n);
  };
  // From arrays of numbers (a ConquerUnitStore snapshot, in a worker too): the queries then answer
  // with the index of the item (no list of objects).
  Grid.prototype.buildXY=function(n,xs,ys){
    this._reserve(n);this.list=null;
    for(let i=0;i<n;i++){this.X[i]=xs[i];this.Y[i]=ys[i]}
    return this._index(n);
  };
  Grid.prototype._reserve=function(n){
    if(this.X.length<n){const cap=Math.max(16,n*2|0);this.X=new Float64Array(cap);this.Y=new Float64Array(cap);this.items=new Int32Array(cap);this.cellOf=new Int32Array(cap)}
  };
  Grid.prototype._index=function(n){
    this.n=n;
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(let i=0;i<n;i++){const x=this.X[i],y=this.Y[i];
      if(x===x&&y===y){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
    if(!(x0<=x1)){x0=y0=0;x1=y1=0}
    const inv=this.inv,cols=Math.floor((x1-x0)*inv)+1,rows=Math.floor((y1-y0)*inv)+1,cells=cols*rows;
    this.x0=x0;this.y0=y0;this.cols=cols;this.rows=rows;
    if(this.start.length<cells+1)this.start=new Int32Array(Math.max(cells+1,this.start.length*2));
    if(this.fill.length<cells)this.fill=new Int32Array(Math.max(cells,this.fill.length*2));
    const s=this.start,fill=this.fill;s.fill(0,0,cells+1);
    for(let i=0;i<n;i++){const x=this.X[i],y=this.Y[i];let c=-1;
      if(x===x&&y===y){c=Math.floor((y-y0)*inv)*cols+Math.floor((x-x0)*inv);s[c+1]++}
      this.cellOf[i]=c}
    for(let c=0;c<cells;c++)s[c+1]+=s[c];
    for(let c=0;c<cells;c++)fill[c]=s[c];
    for(let i=0;i<n;i++){const c=this.cellOf[i];if(c>=0)this.items[fill[c]++]=i}
    return this;
  };
  // Heap of (d2, index), smallest first.
  function less(hd,hi,a,b){return hd[a]<hd[b]||(hd[a]===hd[b]&&hi[a]<hi[b])}
  function heapPush(hd,hi,d2,i){
    let k=hd.length;hd.push(d2);hi.push(i);
    while(k>0){const p=(k-1)>>1;if(!less(hd,hi,k,p))break;
      const td=hd[k];hd[k]=hd[p];hd[p]=td;const ti=hi[k];hi[k]=hi[p];hi[p]=ti;k=p}
  }
  function heapPop(hd,hi){
    const last=hd.length-1;hd[0]=hd[last];hi[0]=hi[last];hd.pop();hi.pop();
    let k=0;const n=hd.length;
    for(;;){const l=2*k+1,r=l+1;let m=k;if(l<n&&less(hd,hi,l,m))m=l;if(r<n&&less(hd,hi,r,m))m=r;if(m===k)break;
      const td=hd[k];hd[k]=hd[m];hd[m]=td;const ti=hi[k];hi[k]=hi[m];hi[m]=ti;k=m}
  }
  Grid.prototype.nearest=function(x,y,rMax,accept){
    if(!this.n||!(rMax>=0)||x!==x||y!==y)return null;
    const inv=this.inv,cell=this.cell,cols=this.cols,rows=this.rows,s=this.start,items=this.items,X=this.X,Y=this.Y,list=this.list;
    const cx=Math.floor((x-this.x0)*inv),cy=Math.floor((y-this.y0)*inv),R2=rMax*rMax,K=Math.ceil(rMax*inv)+1;
    const hd=this.hd,hi=this.hi;hd.length=0;hi.length=0;
    for(let k=0;k<=K;k++){
      const ya=cy-k,yb=cy+k,xa=cx-k,xb=cx+k,gy0=ya<0?0:ya,gy1=yb>=rows?rows-1:yb,gx0=xa<0?0:xa,gx1=xb>=cols?cols-1:xb;
      for(let gy=gy0;gy<=gy1;gy++){
        const edge=gy===ya||gy===yb,step=edge?1:xb-xa;
        for(let gx=edge?gx0:xa;gx<=(edge?gx1:xb);gx+=step){
          if(gx<0||gx>=cols)continue;
          const c=gy*cols+gx;
          for(let e=s[c],end=s[c+1];e<end;e++){const i=items[e],dx=X[i]-x,dy=Y[i]-y,d2=dx*dx+dy*dy;if(d2<=R2)heapPush(hd,hi,d2,i)}
          if(step===0)break;
        }
      }
      // Final: nearer than any cell not walked yet (k cells away at least), or the last ring.
      const safe=k*cell,safe2=safe*safe,last=k===K;
      while(hd.length&&(last||hd[0]<safe2)){
        const d2=hd[0],i=hi[0];heapPop(hd,hi);
        const item=list?list[i]:i;if(accept(item,d2,i))return item;
      }
    }
    return null;
  };
  Grid.prototype.some=function(x,y,rMax,test){
    if(!this.n||!(rMax>=0)||x!==x||y!==y)return false;
    const inv=this.inv,cols=this.cols,rows=this.rows,s=this.start,items=this.items,X=this.X,Y=this.Y,list=this.list;
    const cx=Math.floor((x-this.x0)*inv),cy=Math.floor((y-this.y0)*inv),R2=rMax*rMax,K=Math.ceil(rMax*inv)+1;
    for(let k=0;k<=K;k++){
      const ya=cy-k,yb=cy+k,xa=cx-k,xb=cx+k,gy0=ya<0?0:ya,gy1=yb>=rows?rows-1:yb,gx0=xa<0?0:xa,gx1=xb>=cols?cols-1:xb;
      for(let gy=gy0;gy<=gy1;gy++){
        const edge=gy===ya||gy===yb,step=edge?1:xb-xa;
        for(let gx=edge?gx0:xa;gx<=(edge?gx1:xb);gx+=step){
          if(gx<0||gx>=cols)continue;
          const c=gy*cols+gx;
          for(let e=s[c],end=s[c+1];e<end;e++){const i=items[e],dx=X[i]-x,dy=Y[i]-y,d2=dx*dx+dy*dy;if(d2<=R2&&test(list?list[i]:i,d2,i))return true}
          if(step===0)break;
        }
      }
    }
    return false;
  };
  const ConquerSpatialGrid={create:cell=>new Grid(cell),Grid,version:1};
  if(typeof module!=='undefined'&&module.exports)module.exports=ConquerSpatialGrid;
  if(root){root.ConquerSpatialGrid=ConquerSpatialGrid;if(root.window&&root.window!==root)root.window.ConquerSpatialGrid=ConquerSpatialGrid}
})(typeof globalThis!=='undefined'?globalThis:this);
