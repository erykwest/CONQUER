'use strict';
// FPS counter, on the map beside the builder's Select button (top left). It counts the frames the
// game actually draws (calls of window.draw), not the browser's animation frames: the simulation
// draws at most 30 per second and
// drops to 24 or 15 when a draw takes more than 20 or 34 ms on average (settlement-app-simulation.js
// adaptiveVisualFrameMs), so a 60 Hz requestAnimationFrame says nothing about what the player sees.
// Two lines: drawn frames in the last second and the current frame cap; mean and worst draw time.
// Hidden with ?fps=0. ConquerFpsCounter.stats() returns the last reading (benchmarks read it).
(function(){
  if(typeof window==='undefined'||typeof document==='undefined')return;
  if(new URLSearchParams(location.search).get('fps')==='0')return;
  let frames=[],last={fps:0,drawMs:0,worstMs:0,capFps:30};
  let box=null;
  function wrapDraw(){
    const inner=window.draw;
    if(typeof inner!=='function'||inner.__fpsCounted)return;
    const counted=function(){
      const t0=performance.now();
      try{return inner.apply(this,arguments)}
      finally{const t1=performance.now();frames.push([t1,t1-t0])}
    };
    counted.__fpsCounted=true;
    window.draw=counted;
  }
  function render(){
    const wrap=document.getElementById('wrap');if(!wrap)return;
    if(!box){
      box=document.createElement('div');box.id='fpsCounter';box.setAttribute('aria-hidden','true');
      // Under the builder (z-index 9): its flyout covers the counter while it is open.
      box.style.cssText='position:absolute;left:78px;top:10px;z-index:4;pointer-events:none;padding:3px 7px;border-radius:6px;'+
        'background:rgba(32,23,18,.82);color:#e8e2cf;font:600 11px/1.3 ui-monospace,Consolas,monospace;white-space:pre';
      wrap.appendChild(box);
    }
    // Beside the Select button of the builder rail (settlement-builder-ux.js), wherever the rail is.
    const select=document.querySelector('#builder [data-tool="select"]');
    if(select&&select.offsetParent){
      const r=select.getBoundingClientRect(),w=wrap.getBoundingClientRect();
      box.style.left=Math.round(r.right-w.left+10)+'px';box.style.top=Math.round(r.top-w.top+Math.max(0,(r.height-30)/2))+'px';
    }
    const now=performance.now();
    frames=frames.filter(f=>now-f[0]<=1000);
    const ms=frames.map(f=>f[1]),cap=Number(window.__conquerPerf?.visualFrameMs)||1000/30;
    last={fps:frames.length,drawMs:ms.length?ms.reduce((a,b)=>a+b,0)/ms.length:0,worstMs:ms.length?Math.max(...ms):0,capFps:Math.round(1000/cap)};
    box.textContent=last.fps+' FPS / '+last.capFps+'\n'+last.drawMs.toFixed(1)+' ms · max '+Math.round(last.worstMs);
    const running=typeof State!=='undefined'&&State.clock?.speed>0;
    box.style.color=!running||last.fps>=28?'#e8e2cf':last.fps>=20?'#f0c768':'#f08a6c';
  }
  // window.draw is replaced by later scripts (settlement-diplomacy.js): wrap once everything loaded,
  // and again if something replaces it afterwards.
  function start(){wrapDraw();render();setInterval(()=>{wrapDraw();render()},500)}
  if(document.readyState==='complete')start();else window.addEventListener('load',start);
  window.ConquerFpsCounter={stats:()=>({...last})};
})();
