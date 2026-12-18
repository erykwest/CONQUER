'use strict';
// CONQUER — GPU pilot (MAIN-THREAD-LOAD, 15/12/2026): the fog-of-war visibility raster of the combat
// (settlement-combat.js refreshFog: which 2 U cells any observer sees) as one WebGL2 fragment shader over
// the N x N cells, from textures of tile heights, tile forests, deep-forest cells and observers. The same
// tests as the CPU, in the same order: sight radius, forest rules (FOREST_SIGHT_U, the night-adjusted
// forest sight inside lineVisible), then the line of sight sampled per 2 U step against heights and tree
// cover. Not handled (the CPU raster checks it first): urban houses blocking the line
// (urbanHouseLineVisible); the pilot runs on scenes without them.
// NOT loaded by the game: qa/perf/gpu-fog-probe.cjs loads it to compare it cell by cell with the CPU
// raster and to time it, the numbers for the WebGPU decision (docs/context/DECISIONS.md).
(function(root){
  const VS=`#version 300 es
    void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.0-1.0,0.0,1.0);}`;
  const FS=`#version 300 es
    precision highp float;precision highp int;precision highp sampler2D;
    uniform sampler2D uH;uniform sampler2D uF;uniform sampler2D uD;uniform sampler2D uO;uniform sampler2D uOF;
    uniform int uN;uniform int uCount;uniform int uOW;uniform float uStep;uniform float uSightU;uniform float uSight;
    out vec4 o;
    ivec2 tileOf(vec2 p){return clamp(ivec2(floor(p/uStep)),ivec2(0),ivec2(uN-1));}
    bool lineVisible(vec4 s,float sf,vec2 t,float tf){
      float len=distance(s.xy,t);int steps=int(floor(len/uStep));
      for(int k=1;k<steps;k++){
        float tt=float(k)/float(steps);vec2 p=s.xy+(t-s.xy)*tt;ivec2 q=tileOf(p);
        float terrain=texelFetch(uH,q,0).r,f=texelFetch(uF,q,0).r;
        if(terrain>s.z+0.05)return false;
        if(f>=0.0&&terrain+1.0>=s.z-0.05){
          if(!(f==tf&&len-distance(s.xy,p)<uSight)&&!(f==sf&&distance(s.xy,p)<uSight))return false;
        }
      }
      return true;
    }
    void main(){
      ivec2 c=ivec2(gl_FragCoord.xy);vec2 p=(vec2(c)+0.5)*uStep;
      float f=texelFetch(uF,c,0).r;bool deep=texelFetch(uD,c,0).r>0.5;
      for(int i=0;i<uCount;i++){
        ivec2 oc=ivec2(i%uOW,i/uOW);vec4 s=texelFetch(uO,oc,0);float sf=texelFetch(uOF,oc,0).r;   // s: x, y, h, r
        float d=distance(s.xy,p);if(d>s.w)continue;
        if(f>=0.0){if(sf==f){if(d>uSightU)continue;}else if(deep)continue;}
        if(sf>=0.0&&sf!=f&&d>uSightU)continue;
        if(lineVisible(s,sf,p,f)){o=vec4(1.0);return;}
      }
      o=vec4(0.0);
    }`;
  const OW=256;
  function create(N){
    const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(N,N):Object.assign(document.createElement('canvas'),{width:N,height:N});
    const gl=canvas.getContext('webgl2',{antialias:false,depth:false,stencil:false,alpha:true,premultipliedAlpha:false});
    if(!gl)throw new Error('webgl2-unavailable');
    const sh=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s};
    const prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
    const U=n=>gl.getUniformLocation(prog,n),vao=gl.createVertexArray();
    const T=[];   // textures by unit, reused
    const tex=(unit,internal,format,type,w,h,data)=>{let t=T[unit];if(!t)t=T[unit]=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,internal,w,h,0,format,type,data);return t};
    const target=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,target);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target,0);
    const px=new Uint8Array(N*N*4),pbo=gl.createBuffer();gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pbo);gl.bufferData(gl.PIXEL_PACK_BUFFER,N*N*4,gl.STREAM_READ);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
    let count=0,sight=[6,6];
    const api={gl,N,
      // Static per terrain: tile heights and forest ids (Float32 N*N, -1 = none), deep-forest cells (Uint8).
      setTerrain(heights,forests,deep){tex(0,gl.R32F,gl.RED,gl.FLOAT,N,N,heights);tex(1,gl.R32F,gl.RED,gl.FLOAT,N,N,forests);tex(2,gl.R8,gl.RED,gl.UNSIGNED_BYTE,N,N,deep)},
      // Per refresh: observers [{x,y,h,r,forest}]; sightU = FOREST_SIGHT_U, sightNight = combatForestSight().
      setObservers(list,sightU,sightNight){
        count=list.length;const rows=Math.max(1,Math.ceil(count/OW)),o=new Float32Array(OW*rows*4),of=new Float32Array(OW*rows);
        list.forEach((s,i)=>{o.set([s.x,s.y,s.h,s.r],i*4);of[i]=s.forest});
        tex(3,gl.RGBA32F,gl.RGBA,gl.FLOAT,OW,rows,o);tex(4,gl.R32F,gl.RED,gl.FLOAT,OW,rows,of);sight=[sightU,sightNight];
      },
      draw(){
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,N,N);gl.useProgram(prog);gl.bindVertexArray(vao);
        ['uH','uF','uD','uO','uOF'].forEach((n,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,T[i]);gl.uniform1i(U(n),i)});
        gl.uniform1i(U('uN'),N);gl.uniform1i(U('uCount'),count);gl.uniform1i(U('uOW'),OW);
        gl.uniform1f(U('uStep'),api.step);gl.uniform1f(U('uSightU'),sight[0]);gl.uniform1f(U('uSight'),sight[1]);
        gl.drawArrays(gl.TRIANGLES,0,3);
      },
      // Draw and read back at once (the main thread waits for the GPU): the visible flags, Uint8 N*N.
      runSync(){api.draw();gl.readPixels(0,0,N,N,gl.RGBA,gl.UNSIGNED_BYTE,px);const v=new Uint8Array(N*N);for(let i=0;i<N*N;i++)v[i]=px[i*4]>127?1:0;return v},
      // Draw, read into a pixel buffer and resolve when the GPU is done (polled each animation frame):
      // the main thread does not wait.
      runAsync(){
        api.draw();gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pbo);gl.readPixels(0,0,N,N,gl.RGBA,gl.UNSIGNED_BYTE,0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
        const sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
        return new Promise(res=>{const poll=()=>{const s=gl.clientWaitSync(sync,0,0);if(s===gl.TIMEOUT_EXPIRED){requestAnimationFrame(poll);return}
          gl.deleteSync(sync);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pbo);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,px);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
          const v=new Uint8Array(N*N);for(let i=0;i<N*N;i++)v[i]=px[i*4]>127?1:0;res(v)};requestAnimationFrame(poll)});
      },
      step:2};
    if(!gl.getExtension('EXT_color_buffer_float')){/* the target is RGBA8: not needed */}
    return api;
  }
  const ConquerGpuVisibility={create,version:1};
  if(typeof module!=='undefined'&&module.exports)module.exports=ConquerGpuVisibility;
  if(root){root.ConquerGpuVisibility=ConquerGpuVisibility;if(root.window&&root.window!==root)root.window.ConquerGpuVisibility=ConquerGpuVisibility}
})(typeof globalThis!=='undefined'?globalThis:this);
