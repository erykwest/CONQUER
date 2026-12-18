'use strict';
// CONQUER — agents as arrays of numbers (MAIN-THREAD-LOAD, 15/12/2026; data-oriented state, first part).
// A snapshot, once per combat tick, of every man of the battle (combat.units, then combat.enemy) as a
// Structure of Arrays in ONE ArrayBuffer: it can be handed to a worker or uploaded to the GPU whole
// (postMessage with transfer, texImage2D) with no per-object work, and read by tight loops (typed
// arrays, no property lookups). The objects stay the truth for the rules, the renderer and the saves:
// the snapshot is rebuilt from them and never written back. No DOM, runs in Node and in a worker.
//
// Layout (cap = capacity, n = men this tick): x, y as Float32 [cap] each, then side, kind, flags as
// Uint8 [cap] each. side: 0 the player's units, 1 hostiles, 2 wildlife (wolf / wildlife faction).
// kind: KINDS index (0 other). flags: ALIVE 1, ENGAGED 2, ROUTING 4, NEUTRAL 8. objects[i] is the man.
(function(root){
  const KINDS=['other','infantry','archer','knight','captain','squad','patrol','wolf'];
  const KIND_CODE=Object.fromEntries(KINDS.map((k,i)=>[k,i]));
  const ALIVE=1,ENGAGED=2,ROUTING=4,NEUTRAL=8;
  function Store(){this.cap=0;this.n=0;this.objects=[];this.buffer=null;this._alloc(256)}
  Store.prototype._alloc=function(cap){
    this.cap=cap;this.buffer=new ArrayBuffer(cap*11);
    this.x=new Float32Array(this.buffer,0,cap);this.y=new Float32Array(this.buffer,cap*4,cap);
    this.side=new Uint8Array(this.buffer,cap*8,cap);this.kind=new Uint8Array(this.buffer,cap*9,cap);this.flags=new Uint8Array(this.buffer,cap*10,cap);
  };
  // lists: [friendly, hostile] arrays of men. Returns the number of men.
  Store.prototype.sync=function(lists){
    let n=0;for(const l of lists)n+=l?l.length:0;
    if(n>this.cap){let c=this.cap;while(c<n)c*=2;this._alloc(c)}
    const X=this.x,Y=this.y,S=this.side,K=this.kind,F=this.flags,O=this.objects;O.length=n;
    let i=0;
    for(let li=0;li<lists.length;li++){const l=lists[li];if(!l)continue;
      for(const u of l){
        X[i]=u.x;Y[i]=u.y;O[i]=u;
        S[i]=li===0?0:(u.kind==='wolf'||u.faction==='wildlife')?2:1;
        K[i]=KIND_CODE[u.kind]||0;
        F[i]=(!u.defeated&&!(u.stats&&u.stats.hp<=0)?ALIVE:0)|(u.engaged?ENGAGED:0)|(u.routing||u.fleeing?ROUTING:0)|(u.neutral?NEUTRAL:0);
        i++;
      }
    }
    this.n=n;return n;
  };
  // A copy of the first n men's arrays packed tight (the transfer to a worker): x, y Float32, then
  // side, kind, flags Uint8; n*11 bytes.
  Store.prototype.pack=function(){
    const n=this.n,b=new ArrayBuffer(n*11),u8=new Uint8Array(b);
    new Float32Array(b,0,n).set(this.x.subarray(0,n));new Float32Array(b,n*4,n).set(this.y.subarray(0,n));
    u8.set(this.side.subarray(0,n),n*8);u8.set(this.kind.subarray(0,n),n*9);u8.set(this.flags.subarray(0,n),n*10);
    return b;
  };
  // The views of a packed buffer (in a worker): {n, x, y, side, kind, flags}.
  function unpack(b){const n=b.byteLength/11;return{n,x:new Float32Array(b,0,n),y:new Float32Array(b,n*4,n),side:new Uint8Array(b,n*8,n),kind:new Uint8Array(b,n*9,n),flags:new Uint8Array(b,n*10,n)}}
  const ConquerUnitStore={create:()=>new Store(),unpack,KINDS,ALIVE,ENGAGED,ROUTING,NEUTRAL,version:1};
  if(typeof module!=='undefined'&&module.exports)module.exports=ConquerUnitStore;
  if(root){root.ConquerUnitStore=ConquerUnitStore;if(root.window&&root.window!==root)root.window.ConquerUnitStore=ConquerUnitStore}
})(typeof globalThis!=='undefined'?globalThis:this);
