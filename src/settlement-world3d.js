'use strict';
// CONQUER world 3D prototype â€” the whole static scene on WebGL2 with the camera as shader uniforms.
//
// Static geometry is uploaded once and only rebuilt when its content changes; pan, zoom, rotation and
// plan view are pure uniform changes (no scene-cache rebuilds). Everything reuses the game's own data:
//   - terrain mesh from State.relief (level tops + reliefEdgeBands, same model as terrainElevation);
//   - ground look (biome, relief colours, rivers, forest floor, roads, fields, lots, crossings) is the
//     existing Canvas 2D drawing, baked once in plan view into textures draped over the terrain;
//   - houses from urbanHouseFaces(), civic/industry/well from their footprints, castle from
//     ConquerCastle3D.worldMeshes(); sun shadows from shadowCasterGeometry()/sunShadowState();
//   - trees as depth-tested billboards using the forest SVG sprites.
// Dynamic figures, decals and overlays keep drawing in 2D on #c (step 2 moves soldiers into 3D).
// The only renderer of the world (D-RENDER-3D-261111): there is no 2.5D Canvas fallback and no
// opt-out. Without WebGL2, or after a renderer failure, draw() shows a "WebGL2 required" notice.
(()=>{
  let enabled=true;
  const SCRIPT_URL=document.currentScript?.src||'';      // this script: the tile worker sits next to it

  const TEX_SIZE=4096;                                   // world texture 200U, detail texture = build area
  const DETAIL={x0:BUILD_MIN,y0:BUILD_MIN,size:BUILD_MAX-BUILD_MIN};
  const S={gl:null,canvas:null,failed:null,prog:{},buf:{},tex:{},sig:{},stats:{}};
  const perf=()=>window.__conquerPerf||(window.__conquerPerf={});

  // ---------- shaders ----------
  const CAMERA=`
    uniform vec2 uRot;uniform float uS;uniform vec2 uV;uniform float uPlan;uniform vec2 uVp;uniform vec2 uDepth;
    // uRot = (cos, sin) of the camera yaw: same map as rotateViewPoint, any angle.
    // Pivot = WORLD/2, the centre rotateViewPoint uses (100 on the legacy 200U map).
    vec2 rotq(vec2 p){vec2 d=p-vec2(${(WORLD/2).toFixed(1)});
      return vec2(${(WORLD/2).toFixed(1)}+d.x*uRot.x-d.y*uRot.y,${(WORLD/2).toFixed(1)}+d.x*uRot.y+d.y*uRot.x);}
    // Same affine map as w2sRaw (isometric or plan) plus a monotonic view depth (larger = nearer).
    vec4 cam(vec3 w,vec2 px){
      vec2 q=rotq(w.xy);vec2 s;float d;
      if(uPlan>0.5){s=uV+q*uS;d=w.z;}
      else{s=vec2(uV.x+(q.x-q.y)*uS*0.8660254,uV.y+(q.x+q.y)*uS*0.5-w.z*uS*0.9);d=q.x+q.y+0.9*w.z;}
      s+=px;
      return vec4(s.x/uVp.x*2.0-1.0,1.0-s.y/uVp.y*2.0,1.0-2.0*(d-uDepth.x)/(uDepth.y-uDepth.x),1.0);}`;
  const SRC={
    mesh:[`#version 300 es
      ${CAMERA}
      in vec3 aPos;in vec3 aCol;out vec3 vCol;
      void main(){gl_Position=cam(aPos,vec2(0.0));vCol=aCol;}`,
      `#version 300 es
      precision mediump float;in vec3 vCol;out vec4 o;void main(){o=vec4(vCol,1.0);}`],
    flat:[`#version 300 es
      ${CAMERA}
      in vec3 aPos;void main(){gl_Position=cam(aPos,vec2(0.0));}`,
      `#version 300 es
      precision mediump float;uniform vec4 uColor;out vec4 o;void main(){o=vec4(uColor.rgb*uColor.a,uColor.a);}`],
    terrain:[`#version 300 es
      ${CAMERA}
      in vec3 aPos;out vec2 vW;
      void main(){gl_Position=cam(aPos,vec2(0.0));vW=aPos.xy;}`,
      `#version 300 es
      precision highp float;in vec2 vW;uniform sampler2D uWorld;uniform sampler2D uDetail;uniform vec3 uDetailRect;out vec4 o;
      void main(){
        vec2 dUV=(vW-uDetailRect.xy)/uDetailRect.z;
        bool inDetail=all(greaterThanEqual(dUV,vec2(0.002)))&&all(lessThanEqual(dUV,vec2(0.998)));
        vec4 c=inDetail?texture(uDetail,dUV):texture(uWorld,clamp(vW/${Number(WORLD).toFixed(1)},0.0,1.0));
        o=vec4(c.rgb,1.0);}`],
    decal:[`#version 300 es
      ${CAMERA}
      in vec3 aPos;in vec2 aUV;in vec4 aCol;out vec2 vUV;out vec4 vCol;
      void main(){gl_Position=cam(aPos,vec2(0.0));vUV=aUV;vCol=aCol;}`,
      `#version 300 es
      precision mediump float;in vec2 vUV;in vec4 vCol;uniform sampler2D uAtlas;out vec4 o;
      void main(){vec4 c=texture(uAtlas,vUV)*vCol;if(c.a<0.02)discard;o=c;}`],
    // Window emissive decals are anchored on the actual 3D facades, sharing the masonry depth buffer.
    light:[`#version 300 es
      ${CAMERA}
      in vec3 aPos;in vec2 aUV;in vec4 aCol;out vec2 vUV;out vec4 vCol;
      void main(){gl_Position=cam(aPos,vec2(0.0));vUV=aUV;vCol=aCol;}`,
      `#version 300 es
      precision mediump float;in vec2 vUV;in vec4 vCol;uniform sampler2D uAtlas;uniform float uNight;out vec4 o;
      void main(){vec4 tex=texture(uAtlas,vUV);float a=tex.a*vCol.a*uNight;
        if(a<0.003)discard;o=vec4(tex.rgb*vCol.rgb*vCol.a*uNight,a);}`],
    // A radial light halo is a camera-facing billboard with a world-space anchor and real depth.
    fireLight:[`#version 300 es
      ${CAMERA}
      in vec3 aAnchor;in vec2 aCorner;in float aSize;in float aSeed;
      out vec2 vCorner;out float vSeed;
      // The glow is a camera-facing disc: depth-tested at its anchor alone, the facade the torch
      // hangs on (nearer the higher it goes, d = qx+qy+0.9z) cut it flat above the flame. Its depth
      // rises with the corner like a vertical plane through the flame, plus a quarter of its size.
      void main(){vec4 p=cam(aAnchor,aCorner*aSize*uS);
        float bias=(0.25-aCorner.y)*aSize;
        p.z-=2.0*bias/(uDepth.y-uDepth.x);
        gl_Position=p;vCorner=aCorner;vSeed=aSeed;}`,
      // The halo is computed from the quad's own corner, not sampled from the mipmapped decal
      // atlas: an atlas tile bleeds its neighbours (the Mastio drape, window glass) into the
      // quad's edges, which drew a full-height vertical streak beside every torch up close.
      `#version 300 es
      precision mediump float;in vec2 vCorner;in float vSeed;
      uniform float uNight;uniform float uTime;out vec4 o;
      void main(){float r=length(vCorner)*2.0;if(r>=1.0)discard;
        // Same stops as the old __glow tile: warm white core, amber, orange rim fading to nothing.
        vec4 g=r<0.22?mix(vec4(1.0,0.937,0.745,0.90),vec4(1.0,0.761,0.404,0.56),r/0.22)
          :r<0.58?mix(vec4(1.0,0.761,0.404,0.56),vec4(1.0,0.553,0.216,0.15),(r-0.22)/0.36)
          :mix(vec4(1.0,0.553,0.216,0.15),vec4(1.0,0.553,0.216,0.0),(r-0.58)/0.42);
        float flicker=clamp(0.86+0.09*sin(uTime*31.0+vSeed*6.283185)
          +0.04*sin(uTime*53.0+vSeed*9.0),0.6,1.0);
        float a=g.a*uNight*flicker*0.8;
        if(a<0.003)discard;o=vec4(g.rgb*g.a*vec3(1.0,0.54,0.22)*uNight*flicker*0.8,a);}`],
    sprite:[`#version 300 es
      ${CAMERA}
      in vec3 aAnchor;in vec2 aCorner;in float aSize;in vec2 aUV;out vec2 vUV;
      // Billboards are depth-tested as an upright plane through the anchor (as the flames): on a
      // sloping mountain facet a flat screen-depth quad sank half of each pine into the slope.
      void main(){vec4 p=cam(aAnchor,aCorner*aSize*uS);
        p.z-=2.0*(0.03-aCorner.y)*aSize/(uDepth.y-uDepth.x);
        gl_Position=p;vUV=aUV;}`,
      `#version 300 es
      precision mediump float;in vec2 vUV;uniform sampler2D uAtlas;out vec4 o;
      void main(){vec4 c=texture(uAtlas,vUV);if(c.a<0.45)discard;o=vec4(c.rgb/max(c.a,1e-3),1.0);}`],
    // Figure cards (people, animals, vehicles) with capsule depth: the card is a flat picture, but
    // every pixel takes the depth of the figure's capsule (segment aSeg0→aSeg1 from the feet, radius
    // aRad) at the point of the axis nearest on screen, plus the radius towards the camera. People:
    // vertical capsule, so the head is as near as a head really is; animals: horizontal capsule along
    // the body, so a horse half behind a wall or a cut-away floor is hidden by its real depth.
    card:[`#version 300 es
      ${CAMERA}
      in vec3 aAnchor;in vec2 aCorner;in float aSize;in vec2 aUV;in vec3 aSeg0;in vec3 aSeg1;in float aRad;in float aFlash;in float aFade;
      out vec2 vUV;out vec2 vPx;out vec2 vS0;out vec2 vS1;out float vD0;out float vD1;out float vBias;out float vFlash;out float vFade;
      vec3 sd(vec3 w){vec2 q=rotq(w.xy);
        if(uPlan>0.5)return vec3(uV+q*uS,w.z);
        return vec3(uV.x+(q.x-q.y)*uS*0.8660254,uV.y+(q.x+q.y)*uS*0.5-w.z*uS*0.9,q.x+q.y+0.9*w.z);}
      void main(){
        vec3 a=sd(aAnchor),b0=sd(aAnchor+aSeg0),b1=sd(aAnchor+aSeg1);
        vPx=aCorner*aSize*uS;vS0=b0.xy-a.xy;vS1=b1.xy-a.xy;vD0=b0.z;vD1=b1.z;
        vBias=uPlan>0.5?aRad:aRad*1.2;vFlash=aFlash;vFade=aFade;
        gl_Position=cam(aAnchor,vPx);vUV=aUV;}`,
      `#version 300 es
      precision highp float;in vec2 vUV;in vec2 vPx;in vec2 vS0;in vec2 vS1;in float vD0;in float vD1;in float vBias;in float vFlash;in float vFade;
      uniform sampler2D uAtlas;uniform vec2 uDepth;out vec4 o;
      void main(){vec4 c=texture(uAtlas,vUV);if(c.a<0.45)discard;
        vec2 seg=vS1-vS0;float L=dot(seg,seg);
        float t=L>0.25?clamp(dot(vPx-vS0,seg)/L,0.0,1.0):0.5;
        float d=mix(vD0,vD1,t)+vBias;
        gl_FragDepth=clamp(1.0-(d-uDepth.x)/(uDepth.y-uDepth.x),0.0,1.0);
        o=vec4(mix(c.rgb/max(c.a,1e-3),vec3(1.0,0.965,0.894),clamp(vFlash*.8,0.0,1.0))*vFade,vFade);}`],
    // Battlefield gore on the ground (settlement-gore.js decals3d): blood blots, droplets and pools
    // are discs lying on the terrain, ground arrows a shaft and fletching. One instance per shape,
    // built once from the same seeded numbers as the 2D painters; fade, drying colour and pool
    // growth come from uDay/uNow. Depth-tested against the back pass, no depth write: walls and
    // buildings in front hide them. Discs are resolution-free (no texture), so zoom and rotation
    // never repaint them. Types: 0 blood disc (world offsets), 1 blood disc (screen-aligned
    // offsets, mirrored by the side the corpse faces), 2 coloured disc, 3 shaft, 4 fletching.
    gore:[`#version 300 es
      ${CAMERA}
      in vec2 aCorner;in vec4 aA;in vec3 aB;in vec4 aC;in vec4 aT;in vec3 aCol;
      uniform float uDay;uniform float uNow;uniform float uKeep;uniform float uMinFade;uniform float uVS;
      out vec2 vL;out vec4 vColor;flat out float vDisc;
      vec3 sd(vec3 w){vec2 q=rotq(w.xy);
        if(uPlan>0.5)return vec3(uV+q*uS,w.z);
        return vec3(uV.x+(q.x-q.y)*uS*0.8660254,uV.y+(q.x+q.y)*uS*0.5-w.z*uS*0.9,q.x+q.y+0.9*w.z);}
      vec4 clip(vec3 s){return vec4(s.x/uVp.x*2.0-1.0,1.0-s.y/uVp.y*2.0,1.0-2.0*(s.z-uDepth.x)/(uDepth.y-uDepth.x),1.0);}
      vec2 rot(vec2 v){return vec2(v.x*uRot.x-v.y*uRot.y,v.x*uRot.y+v.y*uRot.x);}
      vec2 unrot(vec2 v){return vec2(v.x*uRot.x+v.y*uRot.y,-v.x*uRot.y+v.y*uRot.x);}
      // (a right, b down) on screen, in ground units -> world offset.
      vec2 screenGround(vec2 ab){return unrot(uPlan>0.5?ab:vec2(ab.x+ab.y,ab.y-ab.x)*0.70710678);}
      void main(){
        float type=aA.x;vec3 A=aA.yzw;
        float age=max(0.0,uDay-aT.x),k=max(uMinFade,1.0-age/uKeep);
        if(type<-0.5||uNow<aT.z){gl_Position=vec4(2.0,2.0,2.0,1.0);return;}
        float grow=aT.w>0.0?sqrt(min(1.0,(uNow-aT.z)/aT.w)):1.0;
        float t=clamp(age/uKeep,0.0,1.0);
        vec3 blood=vec3(128.0-58.0*t,14.0+10.0*t,12.0+6.0*t)/255.0;
        vColor=vec4(type<1.5?blood:aCol,aT.y*k);vL=aCorner;
        if(type<2.5){
          vec2 off;
          if(type<0.5)off=aB.xy+aC.xy*grow;
          else if(type<1.5){vec2 f=rot(aC.zw);float sx=uPlan>0.5?f.x:f.x-f.y;float side=sx>0.0?-1.0:1.0;
            off=screenGround(vec2(side*(aB.x+aC.x*grow),aB.y+aC.y*grow));}
          else off=aB.xy;
          float r=aB.z*(type<1.5?grow:1.0);
          vec3 s=sd(vec3(A.xy+off+aCorner*r,A.z));
          s.z+=0.05;   // a hair towards the camera: a flat disc does not sink into a slope
          gl_Position=clip(s);vDisc=1.0;return;
        }
        // Shaft / fletching: screen-space strokes of the 2D painter (drawArrowShaft), anchored at
        // the buried tip and pointing at the projected tail.
        vec3 sa=sd(A),sb=sd(aB);vec2 d=sb.xy-sa.xy;float dl=length(d);d=dl>1e-4?d/dl:vec2(0.0,-1.0);
        vec2 n=vec2(-d.y,d.x);float sc=uVS*0.5;vec2 p0,p1;float w;
        float L=max(3.0,5.2*sc);vec2 e=sa.xy+d*L;
        if(type<3.5){p0=sa.xy;p1=e;w=max(0.7,0.75*sc);}
        else{float f=max(1.0,0.85*sc);p0=e-d*f*0.2;p1=e-d*f*1.4+n*f*0.75*aC.x;w=max(0.8,sc);}
        vec2 u=p1-p0;float ul=length(u);u=ul>1e-4?u/ul:d;vec2 nn=vec2(-u.y,u.x);
        float along=aCorner.x*0.5+0.5;
        vec2 p=mix(p0,p1,along)+nn*aCorner.y*w*0.5;
        float z=mix(sa.z,sb.z,clamp(along*L/max(dl,1e-3),0.0,1.0))+0.05;
        gl_Position=clip(vec3(p,z));vDisc=0.0;}`,
      `#version 300 es
      precision highp float;in vec2 vL;in vec4 vColor;flat in float vDisc;out vec4 o;
      void main(){float a=vColor.a;
        if(vDisc>0.5){float r=length(vL);if(r>1.0)discard;float aa=max(fwidth(r),1e-3);a*=1.0-smoothstep(1.0-aa,1.0,r);}
        if(a<0.003)discard;o=vec4(vColor.rgb*a,a);}`],
    // Corpses (settlement-gore.js corpses3d): one card each, textured with the corpse's own tile
    // (the 2D path's cache: zoom tier, never enlarged at rest; mipmaps when zooming out). A corpse
    // lies on the ground, so each pixel takes the depth of the ground under it (screen rows below
    // the feet are nearer, rows above farther), never more than uBack behind the feet (the arrows
    // and the rolled head stand up a little), plus uLift: walls, houses and soldiers in front hide
    // it, the corpse hides the legs of whoever stands behind it. uAlpha: fade-in and the two-day
    // fade; uCut: the texture alpha below which a pixel is dropped (higher while writing depth).
    corpse:[`#version 300 es
      ${CAMERA}
      in vec2 aCorner;uniform vec3 uAnchor;uniform float uSize;
      out vec2 vUV;out float vD;flat out float vA;
      void main(){
        vec2 q=rotq(uAnchor.xy),px=aCorner*uSize*uS;
        vA=uPlan>0.5?uAnchor.z:q.x+q.y+0.9*uAnchor.z;
        vD=uPlan>0.5?vA:vA+2.0*px.y/uS;
        gl_Position=cam(uAnchor,px);vUV=aCorner+0.5;}`,
      `#version 300 es
      precision highp float;in vec2 vUV;in float vD;flat in float vA;
      uniform sampler2D uTex;uniform vec2 uDepth;uniform float uAlpha;uniform float uCut;uniform float uBack;uniform float uLift;out vec4 o;
      void main(){vec4 c=texture(uTex,vUV);if(c.a<uCut)discard;
        float d=max(vD,vA-uBack)+uLift;
        gl_FragDepth=clamp(1.0-(d-uDepth.x)/(uDepth.y-uDepth.x),0.0,1.0);
        o=c*uAlpha;}`]
  };
  // Instanced figure cards (MAIN-THREAD-LOAD, 15/12/2026): one instance per figure (CARD_INST_FLOATS),
  // the six corners made here from the quad corner aQuad (0/1 on each axis): the card's corner in card
  // widths (feet at fy, shifted by ox, oy), turned about the feet by the roll (cos, sin in aR) and its
  // texture corner; then exactly SRC.card. Before, buildSoldiers wrote those six vertices of 17 numbers
  // in JS for every figure and frame. aA: anchor xyz, size; aUVR: u0 v0 u1 v1 (u swapped when
  // mirrored); aO: ox, oy, fy, fade; aS0: capsule seg0, radius; aS1: seg1, flash.
  SRC.cardI=[`#version 300 es
      ${CAMERA}
      in vec2 aQuad;in vec4 aA;in vec4 aUVR;in vec4 aO;in vec2 aR;in vec4 aS0;in vec4 aS1;
      out vec2 vUV;out vec2 vPx;out vec2 vS0;out vec2 vS1;out float vD0;out float vD1;out float vBias;out float vFlash;out float vFade;
      vec3 sd(vec3 w){vec2 q=rotq(w.xy);
        if(uPlan>0.5)return vec3(uV+q*uS,w.z);
        return vec3(uV.x+(q.x-q.y)*uS*0.8660254,uV.y+(q.x+q.y)*uS*0.5-w.z*uS*0.9,q.x+q.y+0.9*w.z);}
      void main(){
        vec2 rel=vec2(aQuad.x-0.5,aQuad.y-aO.z),corner=aO.xy+vec2(rel.x*aR.x-rel.y*aR.y,rel.x*aR.y+rel.y*aR.x);
        vec3 a=sd(aA.xyz),b0=sd(aA.xyz+aS0.xyz),b1=sd(aA.xyz+aS1.xyz);
        vPx=corner*aA.w*uS;vS0=b0.xy-a.xy;vS1=b1.xy-a.xy;vD0=b0.z;vD1=b1.z;
        vBias=uPlan>0.5?aS0.w:aS0.w*1.2;vFlash=aS1.w;vFade=aO.w;
        gl_Position=cam(aA.xyz,vPx);vUV=vec2(mix(aUVR.x,aUVR.z,aQuad.x),mix(aUVR.y,aUVR.w,aQuad.y));}`,SRC.card[1]];

  function ensureGL(){
    if(S.gl)return S.gl;
    if(S.failed)return null;
    try{
      const c=document.createElement('canvas');
      const gl=c.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true,depth:true});
      if(!gl)throw new Error('webgl2-unavailable');
      const compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s};
      for(const [name,[vs,fs]] of Object.entries(SRC)){
        const p=gl.createProgram();gl.attachShader(p,compile(gl.VERTEX_SHADER,vs));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);
        if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(name+': '+gl.getProgramInfoLog(p));
        const loc={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);
        for(let i=0;i<n;i++){const u=gl.getActiveUniform(p,i);loc[u.name]=gl.getUniformLocation(p,u.name)}
        const an=gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);
        for(let i=0;i<an;i++){const a=gl.getActiveAttrib(p,i);loc[a.name]=gl.getAttribLocation(p,a.name)}
        const vao=gl.createVertexArray();if(!vao)throw new Error('webgl2-vertex-array-unavailable');
        S.prog[name]={p,loc,vao};
      }
      S.aniso=gl.getExtension('EXT_texture_filter_anisotropic');
      c.addEventListener('webglcontextlost',e=>{e.preventDefault();S.gl=null;S.errorFence=null;S.failed='context-lost';S.corpseTex?.clear()});
      S.canvas=c;S.gl=gl;
      return gl;
    }catch(err){S.failed=String(err?.message||err);console.warn('World 3D unavailable:',S.failed);return null}
  }

  function pollRendererError(gl){
    if(gl.isContextLost())throw new Error('WebGL2 renderer failure');
    if(!S.errorFence)return;
    // Poll without waiting, but bound the grace period so a constantly busy queue cannot
    // indefinitely postpone error detection. The bound is 10 s: at 1 s a heavy battle with
    // ~1 s frames forced a full GPU sync almost every frame (PR #326 profile: getError 18%).
    const ready=gl.clientWaitSync(S.errorFence,0,0);
    if(ready===gl.TIMEOUT_EXPIRED&&performance.now()-S.errorFenceAt<10000)return;
    gl.deleteSync(S.errorFence);S.errorFence=null;
    if(ready===gl.WAIT_FAILED||gl.getError()!==gl.NO_ERROR)throw new Error('WebGL2 renderer failure');
    // Even a signalled fence does not make the browser's error query free:
    // getError can synchronise its command decoder. Keep it off the hot path;
    // context loss is still checked every frame above.
    S.errorCheckAfter=performance.now()+5000;
  }
  function deferRendererError(gl){
    if(performance.now()<(S.errorCheckAfter||0))return;
    // Cover the latest complete frame, retaining the first checkpoint's age.
    if(S.errorFence)gl.deleteSync(S.errorFence);
    else S.errorFenceAt=performance.now();
    S.errorFence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    if(!S.errorFence)throw new Error('WebGL2 sync allocation failed');
    gl.flush();
  }

  // ---------- small geometry helpers (world space, absolute z) ----------
  const rgbCache=new Map();
  function rgb(hex,usePalette=false){
    // Preserve terrain and elevation tones when the architectural palette changes.
    const color=usePalette?visualPaletteColor(hex):hex;
    let v=rgbCache.get(color);if(v)return v;
    const h=String(color).replace('#','');v=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);rgbCache.set(color,v);return v;
  }
  function meshBuilder(usePalette=false){
    const tris=[];
    const api={
      tris,
      face(vs,hex,grad=false,range=null){ // vs: [{x,y,z}] convex; grad: vertical gradient (GRAFICA)
        const c=rgb(hex,usePalette);        // range {lo,hi}: shared gradient span (a whole mountain), not this face's own
        const gOn=grad&&window.ConquerGraphics?.get('gradient');
        const k=gOn?window.ConquerGraphics.get('gradientStrength'):0;
        let zlo=Infinity,zhi=-Infinity;
        if(gOn&&range){zlo=range.lo;zhi=range.hi}
        else if(gOn)for(const v of vs){zlo=Math.min(zlo,v.z);zhi=Math.max(zhi,v.z)}
        const span=zhi-zlo;
        const shadeAt=z=>{
          if(!gOn)return 1;
          // Top of the face keeps the colour, the base goes darker by k.
          const t=span>1e-6?(z-zlo)/span:1;
          return 1-k*(1-t);
        };
        for(let i=1;i<vs.length-1;i++)for(const v of [vs[0],vs[i],vs[i+1]]){
          const f=shadeAt(v.z);
          tris.push(v.x,v.y,v.z,c[0]*f,c[1]*f,c[2]*f);
        }
      },
      // Thin dark strips along the outline of a convex planar polygon (GRAFICA: bordi).
      outline(vs,hex,w){
        const n=vs.length;if(n<3||!(w>0))return;
        const c=rgb(hex,false);
        let nx=0,ny=0,nz=0;
        for(let i=0;i<n;i++){const a=vs[i],b=vs[(i+1)%n];nx+=(a.y-b.y)*(a.z+b.z);ny+=(a.z-b.z)*(a.x+b.x);nz+=(a.x-b.x)*(a.y+b.y)}
        const NL=Math.hypot(nx,ny,nz)||1;nx/=NL;ny/=NL;nz/=NL;
        const cen={x:0,y:0,z:0};for(const v of vs){cen.x+=v.x/n;cen.y+=v.y/n;cen.z+=v.z/n}
        const push=v=>tris.push(v.x,v.y,v.z,c[0],c[1],c[2]);
        for(let i=0;i<n;i++){
          const a=vs[i],b=vs[(i+1)%n];
          const ex=b.x-a.x,ey=b.y-a.y,ez=b.z-a.z;
          // In-plane normal of the edge, pointing toward the polygon interior.
          let ix=ny*ez-nz*ey,iy=nz*ex-nx*ez,iz=nx*ey-ny*ex;
          const IL=Math.hypot(ix,iy,iz)||1;ix/=IL;iy/=IL;iz/=IL;
          const mx=(a.x+b.x)/2-cen.x,my=(a.y+b.y)/2-cen.y,mz=(a.z+b.z)/2-cen.z;
          if(ix*mx+iy*my+iz*mz<0){ix=-ix;iy=-iy;iz=-iz}
          const a2={x:a.x+ix*w,y:a.y+iy*w,z:a.z+iz*w},b2={x:b.x+ix*w,y:b.y+iy*w,z:b.z+iz*w};
          push(a);push(b);push(b2);push(a);push(b2);push(a2);
        }
      },
      // Prism over a footprint with absolute base z; sides alternate like extrudePolygon (i%2 ? A : B).
      prism(pts,z0,z1,top,sideA,sideB){
        if(!pts?.length||!(z1>z0))return;
        const edges=window.ConquerGraphics?.get('edges'),ew=window.ConquerGraphics?.get('edgeWidth')||0;
        const topVs=pts.map(p=>({x:p.x,y:p.y,z:z1}));
        api.face(topVs,top);
        if(edges)api.outline(topVs,'#2a2119',ew);
        for(let i=0;i<pts.length;i++){
          const a=pts[i],b=pts[(i+1)%pts.length];
          const wall=[{x:a.x,y:a.y,z:z0},{x:b.x,y:b.y,z:z0},{x:b.x,y:b.y,z:z1},{x:a.x,y:a.y,z:z1}];
          api.face(wall,i%2?sideA:sideB,true);
          if(edges)api.outline(wall,'#2a2119',ew);
        }
      },
      // Gabled block (drawCivicGabledPart / urbanHouseFaces): ridge along local x of (angle), walls by parity.
      gabled(center,w,h,turn,angle,base,wallH,ridgeH,wallA,wallB,roofA,roofB,gable){
        const rw=Math.abs(turn)>1e-6?h:w,rh=Math.abs(turn)>1e-6?w:h,ca=Math.cos(angle),sa=Math.sin(angle);
        const L=(x,y,z)=>({x:center.x+x*ca-y*sa,y:center.y+x*sa+y*ca,z});
        const c=[L(-rw/2,-rh/2,0),L(rw/2,-rh/2,0),L(rw/2,rh/2,0),L(-rw/2,rh/2,0)];
        for(let i=0;i<4;i++){
          const a=c[i],b=c[(i+1)%4];
          api.face([{...a,z:base},{...b,z:base},{...b,z:base+wallH},{...a,z:base+wallH}],i%2?wallA:wallB);
        }
        const W=p=>({...p,z:base+wallH}),r0=L(-rw/2,0,base+ridgeH),r1=L(rw/2,0,base+ridgeH);
        api.face([W(c[0]),W(c[1]),r1,r0],roofA);api.face([W(c[3]),W(c[2]),r1,r0],roofB);
        api.face([W(c[0]),W(c[3]),r0],gable);api.face([W(c[1]),W(c[2]),r1],gable);
      }
    };
    return api;
  }

  // ---------- terrain ----------
  function earcut(pts){
    // Ear clipping for simple polygons (relief level tops). Returns index triples.
    const n=pts.length;if(n<3)return[];
    let area=0;for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];area+=a.x*b.y-b.x*a.y}
    const idx=[...Array(n).keys()];if(area<0)idx.reverse();
    const out=[],cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
    const inside=(p,a,b,c)=>cross(a,b,p)>=0&&cross(b,c,p)>=0&&cross(c,a,p)>=0;
    let guard=0;
    while(idx.length>3&&guard++<n*n){
      let clipped=false;
      for(let i=0;i<idx.length;i++){
        const ia=idx[(i+idx.length-1)%idx.length],ib=idx[i],ic=idx[(i+1)%idx.length],a=pts[ia],b=pts[ib],c=pts[ic];
        if(cross(a,b,c)<=1e-12)continue;
        let ok=true;
        for(const j of idx){if(j===ia||j===ib||j===ic)continue;if(inside(pts[j],a,b,c)){ok=false;break}}
        if(!ok)continue;
        out.push(ia,ib,ic);idx.splice(i,1);clipped=true;break;
      }
      if(!clipped)break;
    }
    if(idx.length===3)out.push(idx[0],idx[1],idx[2]);
    return out;
  }
  function buildTerrain(){return clipTerrainToWorld(buildTerrainRaw())}
  // Hex territory maps end at the inherited 50U-offset border, never at the square canvas:
  // ground triangles outside it are dropped, triangles across it are cut to it.
  function clipTerrainToWorld(arr){
    const s=typeof localShape==='function'?localShape():null;if(!s)return arr;
    const ring=s.outer,out=[];
    const area2=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
    for(let i=0;i+8<arr.length;i+=9){
      let a={x:arr[i],y:arr[i+1],z:arr[i+2]},b={x:arr[i+3],y:arr[i+4],z:arr[i+5]},c={x:arr[i+6],y:arr[i+7],z:arr[i+8]};
      const big=Math.max(Math.hypot(a.x-b.x,a.y-b.y),Math.hypot(b.x-c.x,b.y-c.y),Math.hypot(c.x-a.x,c.y-a.y))>6;
      const inside=[a,b,c].filter(p=>s.inWorld(p)).length;
      if(!big&&inside===3){for(let k=0;k<9;k++)out.push(arr[i+k]);continue}
      if(!big&&inside===0)continue;
      const A=area2(a,b,c);if(Math.abs(A)<1e-12)continue;
      if(A<0)[b,c]=[c,b];
      // Border ring (any shape) clipped by the convex triangle.
      let poly=ring.map(p=>({x:p.x,y:p.y}));
      for(const [p0,p1] of [[a,b],[b,c],[c,a]]){
        const input=poly;poly=[];
        const side=p=>(p1.x-p0.x)*(p.y-p0.y)-(p1.y-p0.y)*(p.x-p0.x);
        for(let j=0;j<input.length;j++){
          const p=input[j],q=input[(j+1)%input.length],sp=side(p),sq=side(q);
          if(sp>=0)poly.push(p);
          if((sp>=0)!==(sq>=0)){const t=sp/(sp-sq);poly.push({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t})}
        }
        if(poly.length<3)break;
      }
      if(poly.length<3)continue;
      const T=area2(a,b,c),zAt=p=>(area2(p,b,c)*a.z+area2(a,p,c)*b.z+area2(a,b,p)*c.z)/T;
      const idx=earcut(poly);
      for(let k=0;k<idx.length;k++){const p=poly[idx[k]];out.push(p.x,p.y,zAt(p))}
    }
    return new Float32Array(out);
  }
  function buildTerrainRaw(){
    const v=[],push=(x,y,z)=>v.push(x,y,z);
    // Hills crossing the map edge are cut at the world square, like the 2.5D relief
    // (clipTerrainPolygon), instead of spilling past the map.
    const clipped=tri=>{
      const poly=clipTerrainPolygon(tri);
      for(let i=1;i<poly.length-1;i++)for(const p of [poly[0],poly[i],poly[i+1]])push(p.x,p.y,p.z);
    };
    const W=WORLD;
    const terraformEdits=window.ConquerTerraforming?.edits?.()||State.relief?.terraforming||[];
    if(terraformEdits.length){
      const terraces=terraformEdits.filter(e=>e.mode==='walled');
      // Reuse exactly the visible surface fragments both for clipping the
      // underlying ground and emitting plateau tops. Flat cuts must not leave
      // invisible ground holes or overlapping faces after a subtraction.
      const terraceBounds=terraces.flatMap(edit=>
        (window.ConquerTerraforming?.visibleTerracePieces?.(edit)||[edit.top]).map(top=>{
          const xs=top.map(p=>p.x),ys=top.map(p=>p.y);
          return{edit,top,minX:Math.min(...xs),maxX:Math.max(...xs),
            minY:Math.min(...ys),maxY:Math.max(...ys)};
        }));
      const flatBounds=terraformEdits.filter(edit=>edit.mode==='flat').map(edit=>{
        const xs=edit.top.map(p=>p.x),ys=edit.top.map(p=>p.y);
        return{edit,minX:Math.min(...xs),maxX:Math.max(...xs),
          minY:Math.min(...ys),maxY:Math.max(...ys)};
      });
      // Broadphase: register edit bounds in 8U buckets once. A 100Ã—100U
      // 0.5U terrain rebuild has 40,000 cells; almost all must bypass CSG
      // clipping entirely instead of scanning every authored polygon.
      const BIN=8,bins=new Map(),binKey=(x,y)=>x+','+y;
      const register=(bound,kind)=>{
        const x0=Math.floor(bound.minX/BIN),x1=Math.floor(bound.maxX/BIN);
        const y0=Math.floor(bound.minY/BIN),y1=Math.floor(bound.maxY/BIN);
        for(let ix=x0;ix<=x1;ix++)for(let iy=y0;iy<=y1;iy++){
          const key=binKey(ix,iy);
          if(!bins.has(key))bins.set(key,{flat:[],terrace:[]});
          bins.get(key)[kind].push(bound);
        }
      };
      flatBounds.forEach(bound=>register(bound,'flat'));
      terraceBounds.forEach(bound=>register(bound,'terrace'));
      const EMPTY_NEAR={flat:[],terrace:[]};
      const touching=(item,x0,y0,x1,y1)=>
        item.minX<=x1&&item.maxX>=x0&&item.minY<=y1&&item.maxY>=y0;
      const nearCell=(x0,y0,x1,y1)=>{
        const bx0=Math.floor(x0/BIN),by0=Math.floor(y0/BIN);
        const bx1=Math.floor(x1/BIN),by1=Math.floor(y1/BIN);
        // Almost every cell belongs to a single spatial bucket.
        if(bx0===bx1&&by0===by1){
          const bucket=bins.get(binKey(bx0,by0));
          if(!bucket)return EMPTY_NEAR;
          return{flat:bucket.flat.filter(item=>touching(item,x0,y0,x1,y1)),
            terrace:bucket.terrace.filter(item=>touching(item,x0,y0,x1,y1))};
        }
        const selectedFlat=new Set(),selectedTerrace=new Set();
        for(let ix=bx0;ix<=bx1;ix++)for(let iy=by0;iy<=by1;iy++){
          const bucket=bins.get(binKey(ix,iy));
          if(!bucket)continue;
          for(const item of bucket.flat)
            if(touching(item,x0,y0,x1,y1))selectedFlat.add(item);
          for(const item of bucket.terrace)
            if(touching(item,x0,y0,x1,y1))selectedTerrace.add(item);
        }
        return selectedFlat.size||selectedTerrace.size?
          {flat:[...selectedFlat],terrace:[...selectedTerrace]}:EMPTY_NEAR;
      };
      const gridHeights=new Map();
      const sampleHeight=p=>{
        const key=p.x+','+p.y;
        if(gridHeights.has(key))return gridHeights.get(key);
        const z=window.ConquerTerraforming.elevationAt(
          p,terrainBaseElevation(p),{excludeWalled:true});
        gridHeights.set(key,z);
        return z;
      };
      // Cut the ground exactly at terrace edges. Sampling a height discontinuity
      // would create diagonal triangles instead of a vertical masonry wall.
      const halfPlane=(poly,a,b,inside)=>{
        const result=[],side=p=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
        for(let i=0;i<poly.length;i++){
          const p=poly[i],q=poly[(i+1)%poly.length],dp=side(p),dq=side(q);
          const pin=inside?dp>=0:dp<=0,qin=inside?dq>=0:dq<=0;
          if(pin)result.push(p);
          if(pin!==qin){const t=dp/(dp-dq);result.push({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t,z:p.z+(q.z-p.z)*t})}
        }
        return result;
      };
      const emit=poly=>{for(let i=1;i<poly.length-1;i++)for(const p of [poly[0],poly[i],poly[i+1]])push(p.x,p.y,p.z)};
      const ground=(tri,near)=>{
        if(!near.flat.length&&!near.terrace.length){emit(tri);return;}
        let pieces=[tri],nearFlat=false;
        // The ground must be cut exactly on every Flat edge. Without this
        // split, the .5U grid bridges the H0 hole with a diagonal ramp,
        // leaving a gap or hiding the new vertical retaining wall.
        for(const {edit,minX,maxX,minY,maxY} of near.flat){
          if(tri.every(p=>p.x<minX)||tri.every(p=>p.x>maxX)||
             tri.every(p=>p.y<minY)||tri.every(p=>p.y>maxY))continue;
          nearFlat=true;
          const next=[];
          for(const piece of pieces){
            let inner=piece;
            for(let i=0;i<edit.top.length&&inner.length>=3;i++){
              const a=edit.top[i],b=edit.top[(i+1)%edit.top.length];
              const outside=halfPlane(inner,a,b,false);
              if(outside.length>=3)next.push(outside);
              inner=halfPlane(inner,a,b,true);
            }
            if(inner.length>=3)next.push(inner);
          }
          pieces=next;
        }
        for(const {top,minX,maxX,minY,maxY} of near.terrace){
          if(tri.every(p=>p.x<minX)||tri.every(p=>p.x>maxX)||
             tri.every(p=>p.y<minY)||tri.every(p=>p.y>maxY))continue;
          const next=[];
          for(const piece of pieces){
            let inner=piece;
            for(let i=0;i<top.length&&inner.length>=3;i++){
              const a=top[i],b=top[(i+1)%top.length];
              const outside=halfPlane(inner,a,b,false);
              if(outside.length>=3)next.push(outside);
              inner=halfPlane(inner,a,b,true);
            }
          }
          pieces=next;
        }
        for(const poly of pieces){
          if(!nearFlat){emit(poly);continue;}
          const centroid={x:poly.reduce((v,p)=>v+p.x,0)/poly.length,
            y:poly.reduce((v,p)=>v+p.y,0)/poly.length};
          // A vertex exactly on the seam has two heights. Evaluate it just
          // inside its own polygon fragment to keep both sides discontinuous.
          emit(poly.map(p=>{
            const dx=centroid.x-p.x,dy=centroid.y-p.y,L=Math.hypot(dx,dy)||1;
            const q={x:p.x+dx/L*.002,y:p.y+dy/L*.002};
            return{...p,z:window.ConquerTerraforming.elevationAt(
              q,terrainBaseElevation(q),{excludeWalled:true})};
          }));
        }
      };
      // Visible plateau fragments are already clipped and non-overlapping.
      const drawTerraceTops=()=>{
        for(const {edit,top} of terraceBounds)emit(top.map(p=>({...p,z:edit.targetZ})));
      };
      // Once the player edits elevation, sample the single authoritative terrainElevation
      // contract. A denser build-area grid preserves terrace and excavation silhouettes;
      // the untouched world buffer stays coarse to limit upload cost.
      const grid=(x0,y0,x1,y1,step)=>{
        for(let y=y0;y<y1-1e-6;y+=step)for(let x=x0;x<x1-1e-6;x+=step){
          const xa=Math.min(x1,x+step),ya=Math.min(y1,y+step);
          const p00={x,y},p10={x:xa,y},p11={x:xa,y:ya},p01={x,y:ya};
          for(const p of [p00,p10,p11,p01])p.z=sampleHeight(p);
          const near=nearCell(x,y,xa,ya);
          ground([p00,p10,p11],near);ground([p00,p11,p01],near);
        }
      };
      grid(0,0,W,BUILD_MIN,2);
      grid(0,BUILD_MAX,W,W,2);
      grid(0,BUILD_MIN,BUILD_MIN,BUILD_MAX,2);
      grid(BUILD_MAX,BUILD_MIN,W,BUILD_MAX,2);
      grid(BUILD_MIN,BUILD_MIN,BUILD_MAX,BUILD_MAX,.5);
      drawTerraceTops();
      return new Float32Array(v);
    }
    for(const [x,y] of [[0,0],[W,0],[W,W],[0,0],[W,W],[0,W]])push(x,y,0);
    for(const level of reliefLevels()){
      const top=level.top||[];if(top.length<3)continue;
      const tri=earcut(top);
      for(let i=0;i<tri.length;i+=3)clipped([tri[i],tri[i+1],tri[i+2]].map(k=>({x:top[k].x,y:top[k].y,z:level.z1})));
      for(const band of reliefEdgeBands(level)){
        const [oa,ob,b,a]=band.poly;
        clipped([{...oa,z:band.z0},{...ob,z:band.z0},{...b,z:band.z1}]);
        clipped([{...oa,z:band.z0},{...b,z:band.z1},{...a,z:band.z1}]);
      }
    }
    return new Float32Array(v);
  }
  // Mountains as raised fans (drawRaisedFan): outline on the ground, apex 3.6U over the centre,
  // faces alternating the same two tones. The ground bake only shows them from above.
  const MOUNTAIN_HEIGHT=3.6,MOUNTAIN_FACES=['#55493d','#66584a'];
  function buildMountains(){
    const m=meshBuilder();
    for(const f of State.environment||[]){
      if(f.type!=='mountain'||!(f.points?.length>=3))continue;
      // Rock up to the snow line (75% of the height), snow cap above it.
      // Map-wide snow line (75% of the tallest summit): lower peaks may stay bare.
      // GRAFICA gradient over the whole peak: darker at the foot, full colour at the summit.
      const R={lo:0,hi:f.height||MOUNTAIN_HEIGHT},face=(vs,hex)=>m.face(vs,hex,true,R);
      for(const q of mountainFacetPolygons(f,f.height||MOUNTAIN_HEIGHT)){
        const {i,a,b}=q;
        const rock=typeof mountainFaceColor==='function'?mountainFaceColor(f,a,b,i):(window.ConquerStoneColor?.shade(MOUNTAIN_FACES[i%2])||MOUNTAIN_FACES[i%2]);
        // Ragged snow line: triangles below it are rock, above it snow.
        for(const part of q.rockParts||[q.rock])if(part.length>=3)face(part,rock);
        const snow=mountainSnowColor(f,a,b,i);
        for(const part of q.snowParts||(q.snow.length?[{poly:q.snow}]:[]))face(part.poly,snow);
        for(const cut of q.cuts)face(cut,window.ConquerStoneColor?.shade('#514a40')||'#514a40');
      }
      // Rock crags (cliff look) at the foot and high on the peak, lifted off the facet against z-fighting.
      if(typeof mountainCragLayout==='function'&&f.height){
        const shade=h=>window.ConquerStoneColor?.shade(h)||h,winter=typeof isSnowGround==='function'&&isSnowGround();
        for(const crag of mountainCragLayout(f,f.height)){
          crag.polys.forEach((poly,k)=>{
            const clip=typeof clipTerrainPolygon==='function'?clipTerrainPolygon(poly):poly;
            if(clip.length>=3)face(clip.map(p=>({...p,z:p.z+.08})),shade(['#6f7477','#5f6467','#787d80','#686d70'][(crag.i*3+k*5+(k>>2))%4]));
          });
          for(const r of crag.rocks)for(const rf of mountainRockFaces(r))face(rf.poly,rf.top&&winter?'#e6ecee':shade(rf.color));
        }
      }
    }
    return new Float32Array(m.tris);
  }
  // Vertical cross-section closing hills where the map edge cuts them: follows the terrain
  // height along each border so the section meets the clipped surface.
  const EDGE_STEP=.1,EDGE_SECTION=['#5d5144','#4e443a'];
  function buildTerrainEdges(){
    const m=meshBuilder(),W=WORLD,n=Math.round(W/EDGE_STEP);
    for(const edit of window.ConquerTerraforming?.edits?.()||[]){
      if(edit.mode==='walled'){
        for(let i=0;i<edit.top.length;i++){
          const segments=window.ConquerTerraforming?.exposedWallSegments?.(edit,i)||
            [{a:edit.top[i],b:edit.top[(i+1)%edit.top.length]}];
          for(const {a,b} of segments)
            m.face([{...a,z:edit.baseZ},{...b,z:edit.baseZ},{...b,z:edit.targetZ},{...a,z:edit.targetZ}],window.ConquerStoneColor?.shade(i%2?'#49443f':'#686057')||(i%2?'#49443f':'#686057'));
        }
      }else if(edit.mode==='flat'){
        for(const {a,b,baseZ,baseZB,targetZ,targetZB} of window.ConquerTerraforming?.flatWallSegments?.(edit)||[])
          m.face([{...a,z:baseZ},{...b,z:baseZB},{...b,z:targetZB},{...a,z:targetZ}],window.ConquerStoneColor?.shade('#686057')||'#686057');
      }
    }
    const borders=[t=>({x:t,y:0}),t=>({x:W,y:t}),t=>({x:W-t,y:W}),t=>({x:0,y:W-t})];
    borders.forEach((at,side)=>{
      let prev=at(0),hp=terrainElevation(prev);
      for(let i=1;i<=n;i++){
        const p=at(i*EDGE_STEP),h=terrainElevation(p);
        if(hp>.001||h>.001)m.face([{...prev,z:0},{...p,z:0},{...p,z:h},{...prev,z:hp}],window.ConquerStoneColor?.shade(EDGE_SECTION[side%2])||EDGE_SECTION[side%2]);
        prev=p;hp=h;
      }
    });
    return new Float32Array(m.tris);
  }
  // Bake the existing 2D ground drawing in plan view (rotation 0) into a TEX_SIZEÂ² canvas covering
  // [x0,x0+size]Â². With `tile` ({ox,oy}) only that TILE_PXÂ² window of the same texture is painted:
  // the mapping stays the full texture's, translated, so repeating ground patterns line up across tiles.
  function bakeGround(x0,y0,size,tile=null){
    const N=tile?TILE_PX:TEX_SIZE,ox=tile?.ox||0,oy=tile?.oy||0;
    const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');
    const keepView=State.view,keepRect=wrap.getBoundingClientRect,keepTrees=forestTreeSpritesReady,keepFences=urbanFenceSegments;
    const px=TEX_SIZE/size;
    State.view={...keepView,plan:true,rotation:0,scale:px/U,x:-x0*px,y:-y0*px};
    wrap.getBoundingClientRect=()=>({x:0,y:0,left:0,top:0,right:ox+N,bottom:oy+N,width:ox+N,height:oy+N});
    forestTreeSpritesReady=false;           // trees become 3D billboards, not ground paint
    urbanFenceSegments=()=>[];              // fences, walls and hedges become 3D geometry / billboards
    // World window actually painted, for culling roads and fields.
    const wx0=x0+ox/px,wy0=y0+oy/px,wsize=N/px;
    const inside=s=>{if(!tile)return true;const b=groundItemBounds(s);return !b||(b.x0<wx0+wsize&&b.x1>wx0&&b.y0<wy0+wsize&&b.y1>wy0)};
    // The landscape culls against [0,width]Â² of the rect, which for a translated tile still holds
    // everything above and left of it: a far tile would cost a full bake. Cull to the tile instead.
    const keepCull=[screenPointVisibleRaw,screenPolygonVisible,forestLikelyVisible];
    if(tile){
      const hit=(ax,ay,bx,by,m)=>bx>=ox-m&&by>=oy-m&&ax<=ox+N+m&&ay<=oy+N+m;
      screenPointVisibleRaw=(p,z=0,pad=72)=>{const q=w2sRaw(p,z);return hit(q.x,q.y,q.x,q.y,pad+staticCullOverscan())};
      screenPolygonVisible=(poly,pad=72)=>{
        if(!poly?.length)return false;
        let ax=Infinity,ay=Infinity,bx=-Infinity,by=-Infinity;
        for(const p of poly){ax=Math.min(ax,p.x);ay=Math.min(ay,p.y);bx=Math.max(bx,p.x);by=Math.max(by,p.y)}
        return hit(ax,ay,bx,by,pad+staticCullOverscan());
      };
      forestLikelyVisible=(f,pad=100)=>{
        const p={x:Number(f.x)||0,y:Number(f.y)||0},s=w2sRaw(p,terrainElevation(p));
        return hit(s.x,s.y,s.x,s.y,Math.hypot(f.rx||5,f.ry||4)*1.4*U*State.view.scale*1.55+pad+staticCullOverscan());
      };
    }
    try{
      g.translate(-ox,-oy);
      withRenderContext(g,()=>{
        g.fillStyle='#202419';g.fillRect(ox,oy,N,N);
        drawTerrain();drawEnvironment();
        // Roads/fields are the bulk of the bake: a tile only paints those overlapping it. They are drawn
        // with the preview alpha (.58): the 3D ground has always looked so, since forEach passed the index
        // as `preview` (only the first item was opaque). Explicit now, so a tile matches the full bake.
        State.structures.filter(s=>(s.type==='road'||(s.auto&&s.type==='field'))&&!underConstruction(s)&&inside(s))
          .forEach(s=>drawAutoStructure(s,true));
        drawPuddleLayer();drawUrbanLots();window.ConquerCrossings?.drawGround();
      });
    }finally{
      State.view=keepView;wrap.getBoundingClientRect=keepRect;forestTreeSpritesReady=keepTrees;urbanFenceSegments=keepFences;
      [screenPointVisibleRaw,screenPolygonVisible,forestLikelyVisible]=keepCull;
    }
    return c;
  }
  function uploadTexture(gl,name,source){
    let t=S.tex[name];if(!t){t=gl.createTexture();S.tex[name]=t}
    uploadInto(gl,t,source);
  }
  // mips=false: bilinear only, as Canvas drawImage (corpse tiles: painted near the screen scale).
  function uploadInto(gl,t,source,mips=true){
    gl.bindTexture(gl.TEXTURE_2D,t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    if(mips)gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    if(S.aniso&&mips)gl.texParameterf(gl.TEXTURE_2D,S.aniso.TEXTURE_MAX_ANISOTROPY_EXT,8);
  }

  // ---------- incremental ground re-bake ----------
  // A full bake of both ground textures costs 200+ ms. While the settlement grows, only the tiles
  // around what changed are re-baked, one per frame, and patched in with texSubImage2D.
  const GROUND_TEX=[{name:'world',x0:0,y0:0,size:WORLD},{name:'detail',x0:DETAIL.x0,y0:DETAIL.y0,size:DETAIL.size}];
  const TILE_PX=512,TILES=TEX_SIZE/TILE_PX,GROUND_PAD_U=4,GROUND_TILE_LIMIT=24;
  S.groundQueue=[];
  function groundItemBounds(s){
    const pts=[];
    for(const p of [s,s.a,s.b])if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y))pts.push(p);
    for(const p of s.points||[])if(Number.isFinite(p?.x)&&Number.isFinite(p?.y))pts.push(p);
    if(!pts.length)return null;
    const r=Math.max(Number(s.r)||0,Number(s.size)||0,Number(s.width)||0,Number(s.w)||0,Number(s.h)||0)*.75+GROUND_PAD_U;
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(const p of pts){x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x);y1=Math.max(y1,p.y)}
    return{x0:x0-r,y0:y0-r,x1:x1+r,y1:y1+r};
  }
  // Per-item hashes of everything the ground bake paints from structures (the 'ground' signature
  // category) and of the urban lots, with the same fields groundLotsSignature() watches.
  function groundItems(){
    const out=new Map(),hash=str=>{let h=0;for(let i=0;i<str.length;i++)h=(Math.imul(h,31)+str.charCodeAt(i))|0;return h};
    const byId=new Map();
    for(const s of State.structures){
      byId.set(s.id,s);
      if(!SIG_CATEGORIES[0].test(s))continue;
      out.set(s.id,{h:hash(structureKey(s)+'|'+(s.w??'')+'|'+(s.h??'')+'|'+(s.points?.length||0)),b:groundItemBounds(s)});
    }
    try{
      for(const lot of urbanLots()){
        const s=byId.get(lot.civicId||lot.houseId);
        const key=JSON.stringify([lot.civicId,s?.type,!!(s?.auto||s?.urbanRedeveloped)&&houseLevel(s)>=3,
          window.ConquerLivestock?.lotKindForHouse(s),lot.points]);
        out.set('lot:'+(lot.civicId||lot.houseId),{h:hash(key),b:groundItemBounds({points:lot.points})});
      }
    }catch{}
    return out;
  }
  function changedGroundRects(prev,next){
    const rects=[];
    for(const [id,v] of next){const o=prev.get(id);if(!o||o.h!==v.h){if(v.b)rects.push(v.b);if(o?.b)rects.push(o.b)}}
    for(const [id,o] of prev)if(!next.has(id)&&o.b)rects.push(o.b);
    return rects;
  }
  // The terrain shader samples the world texture only outside the detail rect: world tiles lying
  // inside it (1U margin for mipmap footprints) are never seen and wait for the next full bake.
  const hiddenUnderDetail=(x0,y0,tileU)=>x0>=DETAIL.x0+1&&y0>=DETAIL.y0+1&&x0+tileU<=DETAIL.x0+DETAIL.size-1&&y0+tileU<=DETAIL.y0+DETAIL.size-1;
  function queueGroundTiles(rects){
    const pending=new Set(S.groundQueue.map(t=>t.key));
    for(const tex of GROUND_TEX){
      const tileU=tex.size/TILES;
      for(let ty=0;ty<TILES;ty++)for(let tx=0;tx<TILES;tx++){
        const x0=tex.x0+tx*tileU,y0=tex.y0+ty*tileU,key=tex.name+':'+tx+':'+ty;
        if(pending.has(key)||tex.name==='world'&&hiddenUnderDetail(x0,y0,tileU))continue;
        if(!rects.some(r=>r.x0<x0+tileU&&r.x1>x0&&r.y0<y0+tileU&&r.y1>y0))continue;
        S.groundQueue.push({key,tex:tex.name,x0:tex.x0,y0:tex.y0,size:tex.size,ox:tx*TILE_PX,oy:ty*TILE_PX});pending.add(key);
      }
    }
  }
  function bakeGroundFull(gl){
    for(const t of GROUND_TEX)uploadTexture(gl,t.name,bakeGround(t.x0,t.y0,t.size));
    S.groundQueue=[];
  }
  // One tile per frame: a tile costs a few ms, the whole queue of a typical edit (2-6 tiles) is gone
  // before the construction site is noticed. Mipmaps of a 4096Â² texture are rebuilt once, when its
  // last queued tile is in (until then the minified levels show the previous ground for a few frames).
  function pumpGroundTiles(gl){
    const t=S.groundQueue.shift();if(!t)return;
    const t0=performance.now(),c=bakeGround(t.x0,t.y0,t.size,t);
    gl.bindTexture(gl.TEXTURE_2D,S.tex[t.tex]);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texSubImage2D(gl.TEXTURE_2D,0,t.ox,t.oy,gl.RGBA,gl.UNSIGNED_BYTE,c);
    if(!S.groundQueue.some(q=>q.tex===t.tex))gl.generateMipmap(gl.TEXTURE_2D);
    S.stats.groundTiles=(S.stats.groundTiles||0)+1;S.stats.groundTileMs=performance.now()-t0;
    // The running clock redraws continuously; when paused, ask for the frames that finish the queue.
    if(S.groundQueue.length&&!(State.clock?.speed>0)&&!S.groundRaf)
      S.groundRaf=requestAnimationFrame(()=>{S.groundRaf=0;if(active())draw()});
  }

  // ---------- buildings (non-castle) ----------
  const WINTER_ROOF=['#e7ece8','#dce3de'];
  function buildBuildings(){
    const m=meshBuilder(true),winter=(typeof isSnowGround==='function'?isSnowGround():State.season==='winter');
    // Houses: urbanHouseFaces gives walls, then either 2 slopes + 2 gables or a turret cone.
    for(const entry of urbanHouseGeometry()){
      const house=entry.house;if(underConstruction(house))continue;
      withStructureVisualMaterial(house,()=>addHouse(m,entry,winter));
    }
    // Open sheds along the inner face of the curtain walls (settlement-wall-sheds.js): the
    // town-yard lean-to on posts, its high side on the wall.
    for(const w of State.structures)if(w.type==='wall')for(const part of window.ConquerWallSheds?.parts(w)||[])addOutbuilding(m,w,part,winter);
    // Urban boundaries (urbanFenceSegments): fences and low walls as solids, hedges are billboards.
    for(const e of urbanFenceSegments()){
      const dx=e.b.x-e.a.x,dy=e.b.y-e.a.y,L=Math.hypot(dx,dy);if(L<1e-4)continue;
      const ang=Math.atan2(dy,dx),mid={x:(e.a.x+e.b.x)/2,y:(e.a.y+e.b.y)/2},g=terrainElevation(mid);
      if(e.material==='wall'){                                                  // drawUrbanWall
        const stone=hex=>window.ConquerStoneColor?.shade(hex)||hex;
         m.prism(rectWorldPoints(mid.x,mid.y,L,.13,ang),g,g+.36,winter?'#e5e9df':stone('#a3937a'),stone('#766a59'),stone('#8b7c67'));
      }else if(e.material!=='hedge'){                                           // drawUrbanFence
        for(const z of [.13,.30])m.prism(rectWorldPoints(mid.x,mid.y,L,.035,ang),g+z-.018,g+z+.018,'#806442','#6b5338','#806442');
        const count=Math.max(1,Math.ceil(L/.65));
        for(let i=0;i<=count;i++){const t=i/count,p={x:e.a.x+dx*t,y:e.a.y+dy*t};m.prism(rectWorldPoints(p.x,p.y,.05,.05,ang),g+.02,g+.38,'#806442','#6b5338','#806442')}
      }
    }
    // Shore boulders on the rocky stretches of the coast (settlement-coast.js).
    window.ConquerCoast?.addToBuilder(m);
    for(const s of State.structures){
      if(underConstruction(s))continue;
      addStructure(m,s,winter);
    }
    return new Float32Array(m.tris);
  }
  // One finished structure of the buildings buffer (everything but houses, castle volumes and roads).
  function addStructure(m,s,winter){
    // Palisades, timber towers and timber gates: Blender models and stakes (settlement-wood3d.js).
    if(window.ConquerWood3D?.addToBuilder(m,s))return;
    if(window.ConquerEvents3D?.is(s))window.ConquerEvents3D.addToBuilder(m,s);   // event venues and their setups
    else if(window.ConquerPier?.is(s))window.ConquerPier.addToBuilder(m,s);      // timber pier over the sea
    else if(window.ConquerQuay?.is(s))window.ConquerQuay.addToBuilder(m,s);      // stone quay
    else if(window.ConquerStorageYard?.is(s))window.ConquerStorageYard.addToBuilder(m,s);
    else if(window.ConquerSlopeways?.is(s))window.ConquerSlopeways.addToBuilder(m,s);  // ramp / stairway
    else if(isCivic(s))withStructureVisualMaterial(s,()=>addCivic(m,s,winter));
    else if(isCivicAnnex(s))withStructureVisualMaterial(s,()=>addCivicAnnex(m,s,winter));
    else if(window.ConquerIndustries?.is(s)){
      const def=ConquerIndustries.definition(s),g=Number.isFinite(s.groundZ)?s.groundZ:ConquerIndustries.groundLevel(s);
      if(!window.ConquerIndustries3D?.addToBuilder(m,s,g))m.prism(ConquerIndustries.footprint(s),g,g+.35,def.color,def.edge,def.edge);
    }else if(s.type==='well')withStructureVisualMaterial(s,()=>{
      const g=terrainElevation(s);
      const stone=hex=>window.ConquerStoneColor?.shade(hex)||hex;
       m.prism(rectWorldPoints(s.x,s.y,WELL_PLAZA_SIZE,WELL_PLAZA_SIZE,0),g,g+.055,stone('#8d816e'),stone('#655b4f'),stone('#74695a'));
      m.prism(circleWorldPoints(s.x,s.y,.62,20),g+.055,g+.42,stone('#84796d'),stone('#4e4740'),stone('#5d554d'));
      m.face(circleWorldPoints(s.x,s.y,.36,16).map(p=>({x:p.x,y:p.y,z:g+.425})),'#172023');
    });
  }
  // The finished building of a site that has no piece-by-piece assembly, as a painter mesh
  // {pos, col (CSS hex, already shaded like the buildings buffer), flat}: the site draws it as
  // its translucent ghost (drawStructure). The site record is set aside meanwhile, as for the
  // assembly sources: the builders describe the finished building. null: nothing to show.
  function finishedMesh(s){
    if(!s)return null;
    const m=meshBuilder(true),site=s.construction;
    if(site)delete s.construction;
    try{addStructure(m,s,(typeof isSnowGround==='function'?isSnowGround():State.season==='winter'))}
    finally{if(site)s.construction=site}
    const t=m.tris,n=t.length/18;if(!n)return null;
    const pos=new Array(n*9),col=new Array(n),hex=c=>Math.max(0,Math.min(255,Math.round(c*255))).toString(16).padStart(2,'0');
    for(let i=0;i<n;i++){
      for(let k=0;k<3;k++){const o=i*18+k*6;pos[i*9+k*3]=t[o];pos[i*9+k*3+1]=t[o+1];pos[i*9+k*3+2]=t[o+2]}
      col[i]='#'+hex(t[i*18+3])+hex(t[i*18+4])+hex(t[i*18+5]);
    }
    return{pos,col,flat:true};
  }
  // One urban house (an urbanHouseGeometry entry) into a mesh builder. Builders may offer
  // tag(kind) to learn what the next faces are (body / upper / beam / gable / roof): the
  // construction assembly (settlement-construction-assembly.js) uses it to build the
  // house piece by piece; the WebGL builder has no tag and ignores it.
  function addHouse(m,entry,winter){
    const house=entry.house,lvl=houseLevel(house);
    // An open workshop: its bodies live in the cutaway buffer (settlement-shop-cutaway.js).
    const shopOpen=!m.tag&&!!window.ConquerShopCutaway?.active(house);
    // Kit houses (settlement-house3d.js): bodies, roofs, frame, windows, door and chimneys come from
    // the Blender kit; the yard outbuildings and a workshop's street front stay here. The
    // construction assembly (m.tag) builds its own copy of the house piece by piece.
    if(!m.tag&&!shopOpen&&window.ConquerHouse3D?.addToBuilder(m,house)){
      for(const part of entry.parts)if(part.kind==='outbuilding')addOutbuilding(m,house,part,winter);
      window.ConquerShopCutaway?.addFront(m,house);
      return;
    }
    for(const part of entry.parts){
      if(part.kind==='outbuilding'){addOutbuilding(m,house,part,winter);continue}
      if(shopOpen)continue;
      const faces=urbanHouseFaces(house,part),n=part.points.length,base=terrainElevation(part.center);
      const split=base+(part.kind==='turret'?part.floorZ:houseFloorBreak(part.bodyH));
      const bp=part.basePoints;
      for(let i=0;i<n;i++){
        const [a,b,c,d]=faces[i].map(({p,z})=>({x:p.x,y:p.y,z}));
        if(lvl===1&&part.kind!=='turret'){m.tag?.('body');m.face([a,b,c,d],i%2?'#4e392d':'#654936');continue}
        const sa={...a,z:split},sb={...b,z:split};
        // Recessed stone ground floor (basePoints) under the jettied timber floors.
        const ga=bp?{x:bp[i].x,y:bp[i].y,z:a.z}:a,gb=bp?{x:bp[(i+1)%n].x,y:bp[(i+1)%n].y,z:b.z}:b;
        m.tag?.('body');m.face([ga,gb,{...gb,z:split},{...ga,z:split}],i%2?'#4f4b47':'#625e59');
        m.tag?.('upper');m.face([sa,sb,c,d],i%2?'#c8ae70':'#e0ca91');
        // Jetty underside: joists between the upper wall line and the recessed ground floor.
        m.tag?.('beam');if(bp&&(i===0||i===2))m.face([sa,sb,{...gb,z:split},{...ga,z:split}],'#4a3626');
      }
      const roof=f=>f.map(({p,z})=>({x:p.x,y:p.y,z}));
      m.tag?.('roof');
      if(part.kind==='turret'){
        for(let i=n;i<faces.length;i++)m.face(roof(faces[i]),winter?WINTER_ROOF[i%2]:(i%2?'#303943':'#394550'));
      }else{
        const rA=winter?WINTER_ROOF[0]:lvl===1?HOUSE_THATCH.a:'#303237',rB=winter?WINTER_ROOF[1]:lvl===1?HOUSE_THATCH.b:'#3a3d42';
        const gable=lvl===1?'#654936':'#d9c184';
        m.face(roof(faces[n]),rA);m.face(roof(faces[n+1]),rB);
        m.tag?.('gable');m.face(roof(faces[n+2]),gable);m.face(roof(faces[n+3]),gable);
      }
    }
    if(shopOpen)return;
    // L4 dormers (urbanHouseDormers): cream front and cheeks, slate gable roof.
    const dormerColors={front:'#e0ca91',cheek:'#c8ae70',gable:'#d9c184',
      roofA:winter?WINTER_ROOF[0]:'#303237',roofB:winter?WINTER_ROOF[1]:'#3a3d42'};
    m.tag?.('roof');
    for(const dormer of entry.dormers||[]){
      const g=terrainElevation(dormer.partCenter);
      for(const f of dormer.faces)m.face(f.pts.map(({p,z})=>({x:p.x,y:p.y,z:g+z})),dormerColors[f.kind]);
    }
    for(const c of chimneySpecs(house)){
      const g=terrainElevation(c.center);
      m.prism(rectWorldPoints(c.center.x,c.center.y,.22,.20,c.angle||0),g+c.z0,g+c.z1,'#3b302c','#332824','#493732');
    }
    // Workshop street front: shop window and bracket sign (settlement-shop-cutaway.js).
    if(!m.tag)window.ConquerShopCutaway?.addFront(m,house);
  }
  // L3/L4 yard outbuildings (urbanLotOutbuildings), same palette as drawUrbanOutbuilding.
  function addOutbuilding(m,house,part,winter){
    const faces=urbanHouseFaces(house,part),n=part.points.length,P=f=>f.map(({p,z})=>({x:p.x,y:p.y,z}));
    // A wall shed may be thatched (settlement-wall-sheds.js part.thatch): the cottage straw.
    const roofA=winter?WINTER_ROOF[0]:part.thatch?HOUSE_THATCH.a:'#5b3d30',roofB=winter?WINTER_ROOF[1]:part.thatch?HOUSE_THATCH.b:'#6b4938';
    if(part.type==='store'){
      m.tag?.('body');for(let i=0;i<n;i++)m.face(P(faces[i]),i%2?'#5d4431':'#71543c');
      m.tag?.('roof');m.face(P(faces[n]),roofA);m.face(P(faces[n+1]),roofB);
      m.tag?.('gable');m.face(P(faces[n+2]),'#6b4f39');m.face(P(faces[n+3]),'#6b4f39');
      return;
    }
    const c=part.center,sa=Math.sin(part.roofAngle),ca=Math.cos(part.roofAngle),base=terrainElevation(c);
    const ly=p=>-(p.x-c.x)*sa+(p.y-c.y)*ca;
    // The courtyard side is open, so a lean-to has fewer than n walls: the roof is the last face.
    const walls=faces.slice(0,-1),roof=faces[faces.length-1];
    m.tag?.('body');for(const wall of walls)if(wall.slice(0,2).every(v=>Math.abs(ly(v.p)+part.h/2)<1e-6))m.face(P(wall),'#5d4431');
    m.tag?.('roof');m.face(P(roof),roofB);
    m.tag?.('beam');
    for(const t of part.w>1.3?[-.5,0,.5]:[-.5,.5]){
      const x=t*(part.w-.08),y=part.h/2-.04,p={x:c.x+x*ca-y*sa,y:c.y+x*sa+y*ca};
      m.prism(rectWorldPoints(p.x,p.y,.07,.07,part.roofAngle),base,base+part.bodyH,'#4a3626','#3d2c1f','#4a3626');
    }
  }
  function addCivicAnnex(m,s,winter){
    const spec=civicAnnexDefinition(s);if(!spec)return;
    const g=Number.isFinite(s.groundZ)?s.groundZ:terrainElevation(s),kind=spec.kind,poly=civicAnnexFootprint(s);
    if(window.ConquerCivic3D?.addToBuilder(m,s,g))return;
    const height=kind==='garden'?.13:kind==='yard'?.09:kind==='stall'?.75:1.32;
    const color=kind==='garden'?'#6a8452':kind==='yard'?'#ad9a7a':kind==='stone'?'#85847d':'#9b7c57';
    m.prism(poly,g,g+height,color,kind==='stone'?'#696862':'#79563b',kind==='stone'?'#777671':'#876446');
    if(kind==='garden'){
      for(const offset of [-.45,0,.45]){
        const p=houseLocalToWorld(s,offset,0);
        m.prism(rectWorldPoints(p.x,p.y,.08,1.4,s.angle||0),g+.13,g+.19,'#426738','#385d30','#426738');
      }
    }else if(kind!=='yard'&&kind!=='stall'){
      const roof=winter?WINTER_ROOF[0]:kind==='stone'?'#595a60':'#694a38';
      m.gabled({x:s.x,y:s.y},spec.w,spec.h,0,s.angle||0,g+height,.001,.34,color,color,roof,roof,color);
    }
  }
  function addCivic(m,s,winter){
    const g=Number.isFinite(placementGroundZ(s))?placementGroundZ(s):terrainElevation(s),angle=s.angle||0;
    const L=(x,y)=>houseLocalToWorld(s,x,y);
    if(window.ConquerCivic3D?.addToBuilder(m,s,g))return;   // Blender model (+ cemetery)
    for(const part of civicParts(s)){
      const turn=part.roofTurn||0;
      if(s.type==='market'){
        m.prism(part.points,g,g+.12,'#9a876b','#665847','#756451');
        const canopy=['#8c4f37','#b18a3f','#536d76','#6f6941'];let k=0;
        for(const sx of [-1,1])for(const sy of [-1,1]){
          const c=L(sx*1.05,sy*1.0);
          m.prism(rectWorldPoints(c.x,c.y,1.15,.72,angle),g+.12,g+.46,'#654b34','#4b3826','#5a4430');
          m.prism(rectWorldPoints(c.x,c.y,1.38,.92,angle),g+.58,g+.66,canopy[k%4],canopy[k%4],canopy[k%4]);k++;
        }
      }else if(s.type==='plaza'){
        const level=civicLevel(s),variant=plazaVariant(s);
        m.prism(part.points,g,g+.10,
          variant==='garden'?'#8c9776':variant==='fountain'?'#a5a9a8':'#b3a28e',
          '#777269','#868076');
        if(variant==='garden'){
          for(const x of [-1.08,1.08])for(const y of [-1.08,1.08]){
            const c=L(x,y);
            m.prism(rectWorldPoints(c.x,c.y,1.15,1.15,angle),g+.10,g+.15,'#698555','#80725b','#80725b');
          }
        }else{
          const c=L(0,0),size=variant==='fountain'?1.45:1.25;
          m.prism(rectWorldPoints(c.x,c.y,size,size,angle),g+.10,g+(variant==='fountain'?.29:.135),
            variant==='fountain'?'#697e82':'#c2b7a4','#787c7b','#8c9190');
          if(variant==='fountain')m.prism(rectWorldPoints(c.x,c.y,.65,.65,angle),g+.29,g+.35+level*.12,
            '#b3b8b5','#858c89','#969e9b');
          else if(level>=3)m.prism(rectWorldPoints(c.x,c.y,.45,.45,angle),g+.135,g+.60,
            '#c0b7a9','#827b72','#938a80');
        }
        if(level>=2)for(const x of [-2,2])for(const y of [-2,2]){
          const c=L(x,y);
          m.prism(rectWorldPoints(c.x,c.y,.24,.24,angle),g+.10,g+.27,'#a49c8c','#696659','#777164');
        }
      }else if(s.type==='training'){
        m.prism(part.points,g,g+.10,'#70502e','#5a3f24','#664729');
        for(const sx of [-1,1])for(const sy of [-1,1]){const c=L(sx*2.18,sy*1.68);m.prism(rectWorldPoints(c.x,c.y,.14,.14,angle),g+.10,g+.58,'#654b34','#4b3826','#5a4430')}
      }else if(s.type==='tavern'){
        const rA=winter?WINTER_ROOF[0]:'#3b302b',rB=winter?WINTER_ROOF[1]:'#493930';
        m.gabled(part.center,part.w,part.h,turn,angle+turn,g,1.48,2.08,'#684f3d','#7b5e48',rA,rB,'#80624a');
      }else if(['townhall','guild','bargello','balivo'].includes(s.type)){
        if(part.role==='tower')m.prism(part.points,g,g+3.0,'#7a746b','#6d675f','#7a746b');
        else m.gabled(part.center,part.w,part.h,turn,angle+turn,g,1.7,2.4,'#7a746b','#8b847a',winter?WINTER_ROOF[0]:'#7a4433',winter?WINTER_ROOF[1]:'#8a4c39','#968e82');
      }else if(s.type==='church'){
        if(part.role==='tower'){
          m.prism(part.points,g,g+2.72,'#676a6c','#5a5d5f','#676a6c');
          m.gabled(part.center,part.w,part.h,turn,angle+turn,g+2.72,0.001,.63,'#676a6c','#676a6c',winter?WINTER_ROOF[0]:'#3d4145',winter?WINTER_ROOF[1]:'#484c50','#676a6c');
        }else{
          m.gabled(part.center,part.w,part.h,turn,angle+turn,g,1.88,2.52,'#6b6863','#7d7973',winter?WINTER_ROOF[0]:'#41454a',winter?WINTER_ROOF[1]:'#4c5054','#85817a');
        }
      }
    }
    if(s.type==='church')addCivicCemetery(m,s,g);
  }
  function addCivicCemetery(m,church,ground){
    const area=civicCemeteryArea(church);if(!area)return;
    m.prism(area.points,ground,ground+.035,'#827b69','#665e51','#756d5d');
    for(const grave of civicCemeteryGraves(church)){
      m.prism(grave.points,ground+.035,ground+.08,'#675c4f','#4b443c','#5b5146');
      const head=houseLocalToWorld({x:grave.center.x,y:grave.center.y,angle:grave.angle},0,-.23);
      m.prism(rectWorldPoints(head.x,head.y,.25,.14,grave.angle),
        ground+.08,ground+.39,'#b5b1a6','#78766f','#96928b');
    }
  }

  // ---------- trees (billboards) ----------
  const ATLAS_TILE=128,ATLAS_COLS=8;
  function buildTreeAtlas(){
    if(!forestTreeSpritesReady)return null;
    const season=treesBare()?'bare':(typeof foliageLook==='function'?foliageLook():State.season==='autumn'?'autumn':State.season==='winter'?'winter':'summer');
    const tiles=[];
    // Autumn reuses the summer greens for stage zero; later stages use six warm tones.
    // Atlas pixels remain static throughout the season: only per-tree UVs advance.
    const add=(sets,offset=0)=>(sets||[]).forEach((byColor,shape)=>(byColor||[]).forEach((img,color)=>
      img&&tiles.push({key:shape+':'+(offset+color),img,aspect:1})));
    if(season==='autumn'){
      add(forestTreeSprites.summer);
      add(forestTreeSprites.autumn,FOREST_CANOPY_PALETTES.summer.length);
    }else add(forestTreeSprites[season==='bare'?'winter':season]);
    // Spring: summer canopies for most trees, plus one flowering canopy per shape for the ~1/3 in bloom.
    if(State.season==='spring'&&!treesBare())add(forestTreeSprites.spring,FOREST_CANOPY_PALETTES.summer.length);
    // Hedge bushes (drawUrbanHedge): 920x580 sprites; the bush set follows the bush season.
    const bushKey=typeof bushSeasonKey==='function'?bushSeasonKey():season;
    (window.boundaryBushSprites?.[bushKey]||(typeof boundaryBushSprites!=='undefined'?boundaryBushSprites[bushKey]:[])||[])
      .forEach((img,shape)=>img&&tiles.push({key:'bush:'+shape,img,aspect:580/920}));
    // Spring: every bush shape also has SPRING_VARIANTS flowering layouts; bushes pick one per instance.
    if(bushSeasonKey()==='spring')for(const shape of BOUNDARY_BUSH_ASSETS.keys())(boundaryBushSpringVariants[shape]||[]).forEach((img,v)=>tiles.push({key:'bushv:'+shape+':'+v,img,aspect:580/920}));
    // Mountain pines (96x128 canvases), two tones.
    if(typeof mountainPineSprite==='function')for(const v of [0,1])tiles.push({key:'pine:'+v,img:mountainPineSprite(v,season==='winter'||season==='blizzard'),aspect:1,pine:true});
    const rows=Math.ceil(tiles.length/ATLAS_COLS)||1,c=document.createElement('canvas');
    c.width=ATLAS_COLS*ATLAS_TILE;c.height=rows*ATLAS_TILE;const g=c.getContext('2d'),map=new Map();
    tiles.forEach((t,i)=>{const x=(i%ATLAS_COLS)*ATLAS_TILE,y=Math.floor(i/ATLAS_COLS)*ATLAS_TILE,h=Math.round(ATLAS_TILE*t.aspect);
      // Pines keep their 3:4 shape centred in the square tile.
      if(t.pine)g.drawImage(t.img,x+ATLAS_TILE*.125,y,ATLAS_TILE*.75,h);else g.drawImage(t.img,x,y,ATLAS_TILE,h);
      map.set(t.key,[x/c.width,y/c.height,(x+ATLAS_TILE)/c.width,(y+h)/c.height])});
    return{canvas:c,map,season,spring:State.season==='spring'&&!treesBare()};
  }
  // Atlas key of the bush sprite an instance uses: a flowering variant in spring, else the shape's sprite.
  function bushTileKey(shape,p){
    if(bushSeasonKey()==='spring'&&boundaryBushSpringVariants[shape])return 'bushv:'+shape+':'+springBushVariantIndex(p);
    return 'bush:'+shape;
  }
  function buildTrees(atlas){
    const v=[];if(!atlas)return new Float32Array(0);
    const groves=(State.environment||[]).filter(f=>f.type==='forest').map(f=>typeof forestTreesForSeason==='function'?forestTreesForSeason(f):forestTreeLayout(f));
    groves.push(urbanLotCornerTrees());                  // single trees on plot corners
    for(const trees of groves){
      for(const t of trees){
        const stage=atlas.season==='autumn'?autumnFoliageStage(t):0;
        const flower=atlas.spring&&springForestTreeKept(t);
        const canopyIndex=flower?FOREST_CANOPY_PALETTES.summer.length+springTreeVariant(t):['winter','bare','blizzard'].includes(atlas.season)?0:
          atlas.season==='autumn'&&stage>0?FOREST_CANOPY_PALETTES.summer.length+stage-1:t.colorIndex;
        const uv=atlas.map.get(t.shapeIndex+':'+canopyIndex);if(!uv)continue;
        let [u0,v0,u1,v1]=uv;if(t.flip)[u0,u1]=[u1,u0];
        const size=2.25*t.scale,z=t.z||0;
        const C=[[-.5,-.94,u0,v0],[.5,-.94,u1,v0],[.5,.06,u1,v1],[-.5,.06,u0,v1]];
        for(const k of [0,1,2,0,2,3]){const [cx,cy,u,w]=C[k];v.push(t.p.x,t.p.y,z,cx,cy,size,u,w)}
      }
    }
    // Woodland bushes stand upright, like trees; never bake them flat into ground.
    let forestBushes=0;
    for(const f of State.environment||[]){
      if(f.type!=='forest'||typeof forestShrubLayout!=='function')continue;
      for(const b of forestShrubLayout(f)){
        const uv=atlas.map.get(bushTileKey(b.shape,b.p));if(!uv)continue;
        let [u0,v0,u1,v1]=uv;if(b.flip)[u0,u1]=[u1,u0];
        const hr=580/920*b.scale,C=[[-.5,-.97*hr,u0,v0],[.5,-.97*hr,u1,v0],[.5,.03*hr,u1,v1],[-.5,.03*hr,u0,v1]];
        for(const k of [0,1,2,0,2,3]){const [cx,cy,u,w]=C[k];v.push(b.p.x,b.p.y,b.z+.01,cx,cy,b.width*(b.visualScale??1),u,w)}
        forestBushes++;
      }
    }
    S.stats.forestBushes=forestBushes;
    // Bushes along cliff borders (summit lip, foot, slopes beside a cliff).
    const borderBushes=[...(typeof cliffBorderBushLayout==='function'?cliffBorderBushLayout():[]),
      ...(typeof forestEdgeBushLayout==='function'?forestEdgeBushLayout():[]),...(window.ConquerCoast?.edgeBushes?.()||[])];
    for(const b of borderBushes){
      const uv=atlas.map.get(bushTileKey(b.shape,b.p));if(!uv)continue;
      let [u0,v0,u1,v1]=uv;if(b.flip)[u0,u1]=[u1,u0];
      const hr=580/920*b.scale,C=[[-.5,-.97*hr,u0,v0],[.5,-.97*hr,u1,v0],[.5,.03*hr,u1,v1],[-.5,.03*hr,u0,v1]];
      for(const k of [0,1,2,0,2,3]){const [cx,cy,u,w]=C[k];v.push(b.p.x,b.p.y,b.z+.01,cx,cy,b.width,u,w)}
    }
    // Mountain slope bushes (seasonal underbrush sprites), lifted by the slope like the pines.
    for(const f of State.environment||[]){
      if(f.type!=='mountain'||!f.height||typeof mountainBushLayout!=='function')continue;
      const slope=Math.min(2,f.height/Math.max(1,Math.sqrt((f.rx||8)*(f.ry||8))));
      for(const b of mountainBushLayout(f)){
        const uv=atlas.map.get(bushTileKey(b.shape,b.p));if(!uv)continue;
        let [u0,v0,u1,v1]=uv;if(b.flip)[u0,u1]=[u1,u0];
        const hr=580/920*b.scale,C=[[-.5,-.97*hr,u0,v0],[.5,-.97*hr,u1,v0],[.5,.03*hr,u1,v1],[-.5,.03*hr,u0,v1]],z=b.z+b.width*.5*slope;
        for(const k of [0,1,2,0,2,3]){const [cx,cy,u,w]=C[k];v.push(b.p.x,b.p.y,z,cx,cy,b.width,u,w)}
      }
    }
    // River, stream and marsh bank bushes: the legacy 2D bush sprites, not the 3D scatter models.
    for(const p of S.scatterProps||[]){
      if(!window.ConquerScatter?.isBankBush?.(p))continue;
      const shape=(window.ConquerUtil.hash(p.x.toFixed(2)+','+p.y.toFixed(2))>>>0)%7,uv=atlas.map.get('bush:'+shape);if(!uv)continue;
      let [u0,v0,u1,v1]=uv;if(shape&1)[u0,u1]=[u1,u0];
      const width=p.r*2.4,hr=580/920,C=[[-.5,-.97*hr,u0,v0],[.5,-.97*hr,u1,v0],[.5,.03*hr,u1,v1],[-.5,.03*hr,u0,v1]];
      const z=terrainElevation(p)+.01;
      for(const k of [0,1,2,0,2,3]){const [cx,cy,u,w]=C[k];v.push(p.x,p.y,z,cx,cy,width,u,w)}
    }
    // Pines on the lower half of the mountains, standing on the cone surface.
    for(const f of State.environment||[]){
      if(f.type!=='mountain'||!f.height||typeof mountainPineLayout!=='function')continue;
      const slope=Math.min(2,f.height/Math.max(1,Math.sqrt((f.rx||8)*(f.ry||8))));
      for(const t of mountainPineLayout(f)){
        const uv=atlas.map.get('pine:'+t.shade);if(!uv)continue;
        let [u0,v0,u1,v1]=uv;if(t.flip)[u0,u1]=[u1,u0];
        const size=(typeof MOUNTAIN_PINE_SIZE!=='undefined'?MOUNTAIN_PINE_SIZE:1.8)*t.scale,C=[[-.5,-.97,u0,v0],[.5,-.97,u1,v0],[.5,.03,u1,v1],[-.5,.03,u0,v1]];
        // Lift by the slope under half the sprite width, so the uphill corner does not cut into the cone.
        const z=t.z+size*.5*slope;
        for(const k of [0,1,2,0,2,3]){const [cx,cy,u,w]=C[k];v.push(t.p.x,t.p.y,z,cx,cy,size,u,w)}
      }
    }
    for(const e of urbanFenceSegments()){
      if(e.material!=='hedge')continue;
      for(const b of urbanHedgeBushes(e)){
        const uv=atlas.map.get(bushTileKey(b.shape,b.p));if(!uv)continue;
        const [u0,v0,u1,v1]=uv,hr=580/920*(b.scale||1),z=terrainElevation(b.p)+.01;
        const C=[[-.5,-.97*hr,u0,v0],[.5,-.97*hr,u1,v0],[.5,.03*hr,u1,v1],[-.5,.03*hr,u0,v1]];
        for(const k of [0,1,2,0,2,3]){const [cx,cy,u,w]=C[k];v.push(b.p.x,b.p.y,z,cx,cy,b.width,u,w)}
      }
    }
    return new Float32Array(v);
  }

  // ---------- facade decals (architecture PNGs + house windows/doors) ----------
  // Same placement rules as drawFacadeWindows / drawGatePortals / drawTowerDoors / drawHouseFacadeWindows,
  // but on every facade: the depth buffer decides what is visible, so the set is camera-independent.
  const DECAL_KEYS=['gatePortal','towerDoor','arrowSlit','gothicL1','gothicL2','gothicL3','arcade2','arcade3','gatePortalDamaged','gatePortalBroken','gatePortalFrame','gateBanner','hallLancet'];
  // Windows whose glass lights up at night: the emissive pane is the sprite's own glass, not a box.
  const GLASS_KEYS=['gothicL1','gothicL2','gothicL3'];
  // Glass mask of a window sprite: the dark blue panes, without the black leading and the stone.
  function glassMask(img){
    const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
    const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
    const d=g.getImageData(0,0,c.width,c.height),p=d.data;
    for(let i=0;i<p.length;i+=4){
      const r=p[i],gg=p[i+1],b=p[i+2],lum=(r+gg+b)/3,glass=p[i+3]>200&&b>=r&&lum>28&&lum<120;
      p[i]=p[i+1]=p[i+2]=255;p[i+3]=glass?255:0;
    }
    g.putImageData(d,0,0);return c;
  }
  // The Mastio's heraldic drape (the realm's arms, swallowtail hem, gilt edge, iron rod), painted
  // into one T×T atlas tile as a 100×120 banner: the decal quad stretches it to its world size.
  function paintMastioDrape(g,x,y,T){
    g.save();g.translate(x,y);g.scale(T/100,T/120);
    const shape=()=>{g.beginPath();g.moveTo(0,0);g.lineTo(100,0);g.lineTo(100,120);g.lineTo(50,105);g.lineTo(0,120);g.closePath()};
    shape();g.fillStyle='#322218';g.fill();g.save();g.clip();
    const herald=State.heraldry||{};
    if(!window.__conquerHeraldryCanvas?.paint(g,0,0,100,120)){
      g.fillStyle=herald.c1||REIGN_COLOR_1;g.fillRect(0,0,100,120);
      g.fillStyle=herald.c2||REIGN_COLOR_2;g.fillRect(50,0,50,120);
    }
    g.restore();
    shape();g.strokeStyle='rgba(244,222,179,.84)';g.lineWidth=3.3;g.stroke();
    g.beginPath();g.moveTo(0,3);g.lineTo(100,3);g.strokeStyle='#9d8253';g.lineWidth=6;g.stroke();
    g.restore();
  }
  function buildDecalAtlas(){
    window.ConquerGates?.ensureSprites();
    const tiles=[...DECAL_KEYS,'__white','__glow','__mastioDrape',...GLASS_KEYS.map(k=>'__glass:'+k)];
    const T=256,cols=4,c=document.createElement('canvas');c.width=cols*T;c.height=Math.ceil(tiles.length/cols)*T;
    const g=c.getContext('2d'),map=new Map();
    tiles.forEach((k,i)=>{
      const x=(i%cols)*T,y=Math.floor(i/cols)*T;
      if(k==='__white'){g.fillStyle='#fff';g.fillRect(x,y,16,16);map.set(k,[(x+4)/c.width,(y+4)/c.height,(x+12)/c.width,(y+12)/c.height]);return}
      if(k.startsWith('__glass:')){
        const img=architectureSprite(k.slice(8));if(!img)return;
        g.drawImage(glassMask(img),x,y);map.set(k,[x/c.width,y/c.height,(x+img.width)/c.width,(y+img.height)/c.height]);return;
      }
      if(k==='__glow'){
        // Window halos: the gradient ends inside the sampled square and a transparent gutter
        // keeps the neighbouring tiles (Mastio drape, glass masks) out of its edges.
        const G=12,radial=g.createRadialGradient(x+T/2,y+T/2,0,x+T/2,y+T/2,T/2-G-2);
        radial.addColorStop(0,'rgba(255,239,190,0.90)');
        radial.addColorStop(.22,'rgba(255,194,103,0.56)');
        radial.addColorStop(.58,'rgba(255,141,55,0.15)');
        radial.addColorStop(1,'rgba(255,141,55,0)');
        g.fillStyle=radial;g.fillRect(x+G,y+G,T-2*G,T-2*G);
        map.set(k,[(x+G)/c.width,(y+G)/c.height,(x+T-G)/c.width,(y+T-G)/c.height]);return;
      }
      if(k==='__mastioDrape'){paintMastioDrape(g,x,y,T);map.set(k,[x/c.width,y/c.height,(x+T)/c.width,(y+T)/c.height]);return}
      const img=architectureSprite(k);if(!img)return;
      g.drawImage(img,x,y);map.set(k,[x/c.width,y/c.height,(x+img.width)/c.width,(y+img.height)/c.height]);
    });
    return{canvas:c,map};
  }
  function buildDecals(atlas){
    const v=[],lights=[],WHITE=[1,1,1,1];
    const quad=(a,b,z0,z1,key,out,col=WHITE,push=.012,dest=v)=>{
      const uv=atlas.map.get(key);if(!uv)return;
      const [u0,v0,u1,v1]=uv,A={x:a.x+out.x*push,y:a.y+out.y*push},B={x:b.x+out.x*push,y:b.y+out.y*push};
      const P=[[A,z1,u0,v0],[B,z1,u1,v0],[B,z0,u1,v1],[A,z0,u0,v1]];
      for(const k of [0,1,2,0,2,3]){const [p,z,u,w]=P[k];dest.push(p.x,p.y,z,u,w,col[0],col[1],col[2],col[3])}
    };
    const outward=(edge,c)=>{
      const dx=edge.b.x-edge.a.x,dy=edge.b.y-edge.a.y,L=Math.hypot(dx,dy)||1;let nx=-dy/L,ny=dx/L;
      const mx=(edge.a.x+edge.b.x)/2-c.x,my=(edge.a.y+edge.b.y)/2-c.y;if(nx*mx+ny*my<0){nx=-nx;ny=-ny}
      return{x:nx,y:ny};
    };
    // These emissive panes and soft halos are generated only when facade geometry changes.
    // Intensity is a uniform: sunset/sunrise never recreate their buffers.
    // key: a window sprite with a glass mask lights its panes over the whole sprite; without one
    // (house windows) a pane-sized box lights up.
    const lightWindow=(edge,centerZ,width,height,offset,ground,out,key=null)=>{
      const halo=facadeAssetWorldSpan(edge,width*3.4,offset);
      quad(halo.a,halo.b,ground+centerZ-height*1.7,ground+centerZ+height*1.7,
        '__glow',out,[1,.67,.32,.33],.032,lights);
      const mask=key&&atlas.map.has('__glass:'+key)?'__glass:'+key:null;
      const glass=facadeAssetWorldSpan(edge,mask?width:width*.8,offset),h=mask?.5:.4;
      quad(glass.a,glass.b,ground+centerZ-height*h,ground+centerZ+height*h,
        mask||'__white',out,[1,.77,.38,mask?.9:.77],.027,lights);
    };
    const onEdge=(edge,centerZ,width,height,key,offset,ground,out)=>{
      const span=facadeAssetWorldSpan(edge,width,offset);
      quad(span.a,span.b,ground+centerZ-height/2,ground+centerZ+height/2,key,out);
      if(key.startsWith('gothic'))lightWindow(edge,centerZ,width,height,offset,ground,out,key);
    };
    // Mastio heraldry hangs below the sill of its castle-facing window (one per window row).
    // It stays clear of the window of the storey below (clearZ): there it is scaled whole, so the
    // arms keep their proportions.
    const drapeClearZ=(s,rows,row)=>{const b=rows.filter(r=>r.z<row.z).pop();return b?b.z+towerGothicAssetSizeForRow(s,b).h/2+.03:-Infinity};
    const drape=(s,edge,windowZ,windowW,windowH,ground,out,push=.016,clearZ=-Infinity)=>{
      if(!s.isMastio)return;
      const width=Math.max(.30,windowW*1.08),height=.64,top=windowZ-windowH/2-.055;
      const k=clamp((top-clearZ)/height,0,1),span=facadeAssetWorldSpan(edge,width*k,0);
      quad(span.a,span.b,ground+top-height*k,ground+top,'__mastioDrape',out,WHITE,push);
    };
    const edgesOf=fp=>fp.map((a,i)=>({a,b:fp[(i+1)%fp.length],index:i}));
    // A beam from wall point p0 to p1 ({off,z}), `width` thick within the wall plane.
    const strip=(at,ground,p0,p1,width,out,col,push)=>{
      const uv=atlas.map.get('__white');if(!uv)return;
      const doff=p1.off-p0.off,dz=p1.z-p0.z,len=Math.hypot(doff,dz)||1,no=-dz/len*width/2,nz=doff/len*width/2;
      const corner=(p,s)=>{const c=at(p.off+no*s);return{x:c.x+out.x*push,y:c.y+out.y*push,z:ground+p.z+nz*s}};
      const P=[corner(p0,1),corner(p1,1),corner(p1,-1),corner(p0,-1)],[u0,v0,u1,v1]=uv;
      for(const k of [0,1,2,0,2,3]){const q=P[k];v.push(q.x,q.y,q.z,k===1||k===2?u1:u0,k<2?v0:v1,col[0],col[1],col[2],col[3])}
    };
    // Timber storey frame strips and house windows (with their night glow): small gate, framed tower top.
    const timberFacadeDecals=(facade,ground,center)=>{for(const f of facade){
          const e=f.edge,o=outward(e,center),L=Math.hypot(e.b.x-e.a.x,e.b.y-e.a.y)||1,ux=(e.b.x-e.a.x)/L,uy=(e.b.y-e.a.y)/L;
          const m={x:(e.a.x+e.b.x)/2,y:(e.a.y+e.b.y)/2},at=off=>({x:m.x+ux*off,y:m.y+uy*off}),hw=HOUSE_WINDOW_HALF_W,hh=HOUSE_WINDOW_HALF_H;
          for(const [p0,p1] of f.beams)strip(at,ground,p0,p1,HOUSE_TIMBER_W,o,[59/255,42/255,30/255,1],.009);
          for(const w of f.windows){
            const c=at(w.off);
            quad({x:c.x-ux*hw,y:c.y-uy*hw},{x:c.x+ux*hw,y:c.y+uy*hw},ground+w.z-hh,ground+w.z+hh,'__white',o,[35/255*.82,29/255*.82,24/255*.82,.82]);
            lightWindow(e,w.z,hw*2,hh*2,w.off,ground,o);
          }
        }};
    const houseGeometry=new Map(urbanHouseGeometry().map(e=>[e.house.id,e]));
    for(const s of State.structures){
      if(underConstruction(s))continue;
      if(structureCutaway(s))continue; // face decals live on the interior cutaway mesh
      const center=structureCenter(s);
      if(s.type==='tower'&&!isWoodTower(s)){
        const ground=Number.isFinite(placementGroundZ(s))?placementGroundZ(s):terrainElevation(s);
        for(const spec of towerDoorSpecs(s)){                                   // drawTowerDoorSpec
          const tier=towerTier(s),width=clamp(.38+tier*.045,.42,.54)*1.5,height=Math.max(.18,spec.apexZ-spec.baseZ)/3*1.5;
          const c=spec.contact,t=spec.tangent,half=width/2;
          quad({x:c.x-t.x*half,y:c.y-t.y*half},{x:c.x+t.x*half,y:c.y+t.y*half},ground+spec.baseZ,ground+spec.baseZ+height,'towerDoor',spec.outward);
        }
        // Framed top: no masonry openings in the timber storey, its frame and windows instead.
        const framed=towerTimberUpper(s),rows=towerWindowRows(s);
        if(framed)timberFacadeDecals(towerTimberFacade(s),ground,center);
        if(s.shape==='round'){                                                   // roundTowerFacadeEdges, all four
          const iv=structureInteriorVector(s),base=Math.atan2(iv.y,iv.x),r=Math.max(.2,Number(s.r)||.5)+.006,span=Math.min(.54,r*.95);
          for(const row of rows){
            const key=towerGothicAssetForRow(s,row),sz=towerGothicAssetSizeForRow(s,row);if(!key)continue;
            for(let i=0;i<4;i++){
              const a=base+i*Math.PI/2,o={x:Math.cos(a),y:Math.sin(a)},cc={x:s.x+o.x*r,y:s.y+o.y*r},tx=-o.y,ty=o.x;
              const edge={a:{x:cc.x-tx*span/2,y:cc.y-ty*span/2},b:{x:cc.x+tx*span/2,y:cc.y+ty*span/2}};
              if(i===0){if(!towerEdgeOnDivider(s,edge,row.z)&&!towerWindowGivesWayToDoor(s,edge,row.floor)){onEdge(edge,row.z,sz.w*.86,sz.h,key,0,ground,o);drape(s,edge,row.z,sz.w*.86,sz.h,ground,o,.016,drapeClearZ(s,rows,row))}}
              else if(towerSlitFace(s,i,row.floor))onEdge(edge,row.z,.22,.60,'arrowSlit',0,ground,o);
            }
          }
        }else{
          const interior=interiorFacadeEdgeIndex(s);
          for(const row of rows){
            const key=towerGothicAssetForRow(s,row),sz=towerGothicAssetSizeForRow(s,row);if(!key)continue;
            for(const edge of edgesOf(towerFacadePoints(s))){
              if(s.shape==='half'&&edge.index===ORIENTED_FACADE_REAR)continue;   // open gorge
              const o=outward(edge,center);
              if(edge.index===interior){if(!towerWindowGivesWayToDoor(s,edge,row.floor)){onEdge(edge,row.z,sz.w,sz.h,key,0,ground,o);drape(s,edge,row.z,sz.w,sz.h,ground,o,.016,drapeClearZ(s,rows,row))}}
              else if(towerSlitFace(s,edge.index,row.floor)){const se=towerSlitEdge(s,edge);onEdge(se,row.z,.22,.60,'arrowSlit',0,ground,se===edge?o:outward(se,center))}
            }
          }
        }
      }else if(s.type==='tower'&&s.isMastio&&woodTowerStyle(s)!=='watchtower'){
        // A wooden keep has a timber-framed castle-facing window too, with the drape below it;
        // the frame tower's raised doorway takes its place.
        const ground=Number.isFinite(placementGroundZ(s))?placementGroundZ(s):terrainElevation(s);
        const interior=interiorFacadeEdgeIndex(s),edge=edgesOf(towerFacadePoints(s)).find(e=>e.index===interior);
        if(edge&&!towerWindowGivesWayToDoor(s,edge,2)){
          const o=outward(edge,center),z=Math.min(structureHeight(s)-.53,1.45);
          const span=facadeAssetWorldSpan(edge,.40,0);
          quad(span.a,span.b,ground+z-.25,ground+z+.25,'gothicL1',o,WHITE,.03);
          lightWindow(edge,z,.40,.50,0,ground,o,'gothicL1');
          drape(s,edge,z,.40,.50,ground,o,.034);
        }
      }else if(s.type==='gate'&&!isWoodGate(s)){
        const ground=Number.isFinite(placementGroundZ(s))?placementGroundZ(s):terrainElevation(s);
        const interior=interiorFacadeEdgeIndex(s),key=gothicAssetForLevel(s),sz=gothicAssetSizeForLevel(s);
        // Portal frames around the carved passage and the outer banners; the door leaves and
        // the portcullis are meshes (settlement-gate-fittings.js).
        const fittings=window.ConquerGates?.decalSpecs(s)||[];
        for(const d of fittings)onEdge(d.edge,d.centerZ,d.width,d.height,d.key,d.offset,ground,d.edge.normal);
        // Timber upper storey: frame strips and house windows (with their night glow).
        if(gateTimberUpper(s))timberFacadeDecals(gateTimberFacade(s),ground,center);
        for(const edge of edgesOf(footprintPoints(s))){
          const o=outward(edge,center);
          // front / rear; the door shows its state (cracked, broken in: settlement-siege.js)
          if(!fittings.length&&(edge.index===1||edge.index===3)){const d=gateClosedPortal(s);onEdge(edge,d.centerZ,d.width,d.height,window.ConquerSiege?.doorAsset?.(s)||'gatePortal',0,ground,o)}
          for(const z of gateWindowRows(s)){
            if(edge.index===interior)onEdge(edge,z,sz.w,sz.h,key,0,ground,o);
            else for(const off of gateSlitOffsets(edge))onEdge(edge,z,.24,.62,'arrowSlit',off,ground,o);
          }
        }
      }else if(s.type==='built'&&!isLonghouse(s)){
        if(builtTimberUpper(s))timberFacadeDecals(builtTimberFacade(s),terrainElevation(center),center);
        const framedLean=isTimberLeanTo(s)&&typeof leanToTimberFrame==='function';
        const door=(edge,off,ground,o,leaf)=>{
          const ux=(edge.b.x-edge.a.x)/(edge.length||1),uy=(edge.b.y-edge.a.y)/(edge.length||1),m={x:(edge.a.x+edge.b.x)/2+ux*off,y:(edge.a.y+edge.b.y)/2+uy*off};
          const hw=LEAN_DOOR_W/2,f=.03;
          quad({x:m.x-ux*(hw+f),y:m.y-uy*(hw+f)},{x:m.x+ux*(hw+f),y:m.y+uy*(hw+f)},ground,ground+LEAN_DOOR_H+f,'__white',o,[36/255,30/255,26/255,1],.008);   // jambs and head
          quad({x:m.x-ux*hw,y:m.y-uy*hw},{x:m.x+ux*hw,y:m.y+uy*hw},ground,ground+LEAN_DOOR_H,'__white',o,leaf,.011);                                        // plank leaf
        };
        // A stone lean-to has twin lights (gothicL2) instead of arrow slits, sized under its eaves.
        const leanRows=isLeanTo(s)?builtWindowRows(s).map(r=>r[1]<1.2?[r[0],.80,0,'gothicL2',.5,.58,true,5]:r):builtWindowRows(s);
        if(!framedLean)for(const [side,z,density,key,aw,ah,,fixed] of leanRows){
          const edge=linearFacadeEdge(s,side),count=builtWindowCount(edge,density,fixed,aw),cell=edge.length/count;
          const ground=terrainElevation({x:(edge.a.x+edge.b.x)/2,y:(edge.a.y+edge.b.y)/2}),o=outward(edge,center);
          // A stone lean-to opens its door in the middle cell of the low row, instead of that window.
          const doorCell=isLeanTo(s)&&z<1.2?Math.floor(count/2):-1;
          for(let i=0;i<count;i++){
            const off=(i+.5)*cell-edge.length/2;
            if(i===doorCell){door(edge,off,ground,o,[78/255,56/255,38/255,1]);continue}
            if(!window.ConquerRoomExterior?.takesWindow(s,side,z,off))onEdge(edge,z,Math.min(aw,cell*.82),ah,key,off,ground,o);
          }
        }
        // Framed timber lean-to (leanToTimberFrame, after PR #300): close posts and crosses over
        // the plaster, small dark windows set in the frame, the plank door in the middle bay.
        if(framedLean)for(const f of leanToTimberFrame(s)){
          const e=f.edge,L=Math.hypot(e.b.x-e.a.x,e.b.y-e.a.y)||1,edge={...e,length:L},o=outward(e,center),ux=(e.b.x-e.a.x)/L,uy=(e.b.y-e.a.y)/L;
          const m={x:(e.a.x+e.b.x)/2,y:(e.a.y+e.b.y)/2},at=off=>({x:m.x+ux*off,y:m.y+uy*off}),ground=terrainElevation(m);
          for(const [p0,p1] of f.beams)strip(at,ground,p0,p1,HOUSE_TIMBER_W,o,[59/255,42/255,30/255,1],.009);
          for(const win of f.windows){
            const c=at(win.off),hw=LEAN_WIN/2;
            quad({x:c.x-ux*hw,y:c.y-uy*hw},{x:c.x+ux*hw,y:c.y+uy*hw},ground+win.z-hw,ground+win.z+hw,'__white',o,[30/255,26/255,22/255,1],.010);
          }
          if(f.door)door(edge,f.door.off,ground,o,[96/255,66/255,40/255,1]);
        }
        // P0 courtyard face: a door in the middle bay, paired windows in the others (builtGroundFront).
        const gf=builtGroundFront(s);
        if(gf){
          const ground=terrainElevation({x:(gf.edge.a.x+gf.edge.b.x)/2,y:(gf.edge.a.y+gf.edge.b.y)/2}),o=outward(gf.edge,center);
          for(const bay of gf.bays){
            if(bay.door){onEdge(gf.edge,BUILT_DOOR_H/2+.02,BUILT_DOOR_W,BUILT_DOOR_H,'towerDoor',bay.off,ground,o);continue}
            onEdge(gf.edge,BUILT_PAIR_Z,BUILT_PAIR_W,BUILT_PAIR_H,'gothicL2',bay.off,ground,o);
            lightWindow(gf.edge,BUILT_PAIR_Z,BUILT_PAIR_W,BUILT_PAIR_H,bay.off,ground,o,'gothicL2');
          }
        }
        // W1 portico: carved loggia in the castle body (builtLoggia). The W2 hall keeps the arcade decal.
        const arcade=!isBuiltPortico(s)&&builtArcadeLayout(s);
        if(arcade){
          const {edge,h,centerZ,key}=arcade;
          const ground=terrainElevation({x:(edge.a.x+edge.b.x)/2,y:(edge.a.y+edge.b.y)/2}),o=outward(edge,center),DARK=[36/255,33/255,31/255,1];
          for(const {off,w} of arcade.bays){
            const span=facadeAssetWorldSpan(edge,w,off);
            quad(span.a,span.b,ground+centerZ-h*.43,ground+centerZ+h*.43,'__white',o,DARK,.008);   // drawFacadeAssetBackdrop
            onEdge(edge,centerZ,w,h,key,off,ground,o);
          }
        }
      }else if(s.type==='house'){
        if(window.ConquerShopCutaway?.active(s))continue;   // an open workshop keeps no facade
        const WIN=[35/255*.82,29/255*.82,24/255*.82,.82],TIMBER=[59/255,42/255,30/255,1];
        const entry=houseGeometry.get(s.id);
        // Kit houses (settlement-house3d.js) carry frame, windows and door as geometry: only the
        // night window lights stay here.
        const kit=!!window.ConquerHouse3D?.handles(s);
        // World-space beam from {p,z} a to b on a surface with horizontal outward normal n.
        const beam=(a,b,n,ground,push)=>{
          const uv=atlas.map.get('__white');if(!uv)return;
          const dx=b.p.x-a.p.x,dy=b.p.y-a.p.y,dz=b.z-a.z;
          let wx=n.y*dz,wy=-n.x*dz,wz=n.x*dy-n.y*dx;const wl=Math.hypot(wx,wy,wz)||1,k=HOUSE_TIMBER_W/2/wl;wx*=k;wy*=k;wz*=k;
          const c=(q,sgn)=>({x:q.p.x+n.x*push+wx*sgn,y:q.p.y+n.y*push+wy*sgn,z:ground+q.z+wz*sgn});
          const P=[c(a,1),c(b,1),c(b,-1),c(a,-1)],[u0,v0,u1,v1]=uv;
          for(const k2 of [0,1,2,0,2,3]){const q=P[k2];v.push(q.x,q.y,q.z,k2===1||k2===2?u1:u0,k2<2?v0:v1,TIMBER[0],TIMBER[1],TIMBER[2],TIMBER[3])}
        };
        const pane=(w,ground,push)=>{
          const t=w.tangent,a={x:w.p.x-t.x*w.hw,y:w.p.y-t.y*w.hw},b={x:w.p.x+t.x*w.hw,y:w.p.y+t.y*w.hw};
          if(!kit)quad(a,b,ground+w.z-w.hh,ground+w.z+w.hh,'__white',w.normal,WIN,push);
          lightWindow({a:{x:w.p.x-t.x*.5,y:w.p.y-t.y*.5},b:{x:w.p.x+t.x*.5,y:w.p.y+t.y*.5}},w.z,w.hw*2,w.hh*2,0,ground,w.normal);
        };
        for(const part of entry?.parts||[]){
          if(part.kind==='turret'){
            const ground=terrainElevation(part.center),plan=houseTurretFacade(part);
            if(!kit)for(const b of plan.beams)beam(b.a,b.b,b.normal,ground,.015);
            for(const w of plan.windows)pane(w,ground,.022);
            continue;
          }
          if(part.kind==='outbuilding')continue;
          const ground=terrainElevation(part.center);
          for(const edge of edgesOf(part.points)){
            const o=outward(edge,part.center),m={x:(edge.a.x+edge.b.x)/2,y:(edge.a.y+edge.b.y)/2};
            const dx=edge.b.x-edge.a.x,dy=edge.b.y-edge.a.y,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,hw=HOUSE_WINDOW_HALF_W,hh=HOUSE_WINDOW_HALF_H;
            const plan=houseFacadePlan(s,part,edge),at=off=>({x:m.x+ux*off,y:m.y+uy*off});
            // Timber frame strips sit just under the windows (smaller wall offset).
            if(!kit)for(const [p0,p1] of plan.beams)strip(at,ground,p0,p1,HOUSE_TIMBER_W,o,TIMBER,.009);
            // drawWindowOnEdge: 2.1 x 3.25 px per view-scale unit -> .175U x ~.30U
            // Ground-floor openings on a jettied side sit on the recessed stone wall.
            const fb=houseFloorBreak(part.bodyH),recess=part.basePoints&&(edge.index===0||edge.index===2)?houseJetty(s):0;
            for(const w of plan.windows){
              const k=w.z<fb?recess:0,c=at(w.off),e={a:{x:edge.a.x-o.x*k,y:edge.a.y-o.y*k},b:{x:edge.b.x-o.x*k,y:edge.b.y-o.y*k}};
              if(!kit)quad({x:c.x-ux*hw-o.x*k,y:c.y-uy*hw-o.y*k},{x:c.x+ux*hw-o.x*k,y:c.y+uy*hw-o.y*k},ground+w.z-hh,ground+w.z+hh,'__white',o,WIN);
              lightWindow(e,w.z,hw*2,hh*2,w.off,ground,o);
            }
          }
        }
        for(const dormer of entry?.dormers||[])pane(dormer.window,terrainElevation(dormer.partCenter),.012);
        const hw=Math.min(.08,(Number(s.w)||1.5)*.0533),DOOR=[57/255,39/255,30/255,1];
        if(!kit)for(const d of houseDoors(s)){
        const g=terrainElevation(d.surface),ds={x:d.surface.x-d.normal.x*houseJetty(s),y:d.surface.y-d.normal.y*houseJetty(s)};
        quad({x:ds.x-d.tangent.x*hw,y:ds.y-d.tangent.y*hw},{x:ds.x+d.tangent.x*hw,y:ds.y+d.tangent.y*hw},g+.04,g+HOUSE_DOOR_TOP,'__white',d.normal,DOOR);
        }
      }
    }
    return{decals:new Float32Array(v),lights:new Float32Array(lights)};
  }
  // All world-space torch anchors are camera-independent: depth testing, not
  // towerDoorVisible(), decides which flames are hidden behind a tower.
  function allWorldFireSources(){
    const sources=battlementBrazierSources().concat(window.ConquerGates?.torchSources(false)||[]);
    for(const tower of State.structures){
      if(tower.type!=='tower'||underConstruction(tower))continue;
      for(const spec of towerDoorSpecs(tower)){
        if(spec.kind!=='front')continue;
        const doorTop=spec.baseZ+Math.max(.18,spec.apexZ-spec.baseZ)/3;
        for(const side of [-1,1]){
          sources.push({
            kind:'torch',id:tower.id+':torch:'+side,
            p:{
              x:spec.contact.x+spec.tangent.x*.18*side+spec.outward.x*.035,
              y:spec.contact.y+spec.tangent.y*.18*side+spec.outward.y*.035
            },
            z:doorTop+.10,groundZ:placementGroundZ(tower)
          });
        }
      }
    }
    return sources;
  }
  // 7 floats a vertex: anchor xyz, corner xy, size, flicker seed (the halo is procedural).
  const FIRE_LIGHT_FLOATS=7;
  function buildFireLights(){
    const v=[];
    for(const src of allWorldFireSources()){
      const ground=Number.isFinite(src.groundZ)?src.groundZ:terrainElevation(src.p);
      const z=ground+src.z+(src.kind==='brazier'?.08:0);
      const size=src.kind==='brazier'?2:1.5;
      const seed=(peasantHash(String(src.id)+'-fire')%1000)/1000;
      const corners=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
      for(const i of [0,1,2,0,2,3]){
        const q=corners[i];v.push(src.p.x,src.p.y,z,q[0],q[1],size,seed);
      }
    }
    return new Float32Array(v);
  }

  // ---------- shadows ----------
  function buildShadows(){
    const sun=sunShadowState();if(!sun)return{data:new Float32Array(0),alpha:0};
    const v=[];
    for(const s of State.structures){
      if(underConstruction(s)||!['house','tower','gate','wall','palisade','built','market','tavern','church','plaza','townhall','guild','bargello','balivo','civicAnnex'].includes(s.type))continue;
      const {fp,h}=shadowCasterGeometry(s);if(!fp?.length||h<=0)continue;
      const len=h*sun.lengthPerHeight,ox=sun.dx*len,oy=sun.dy*len,cloud=[];
      for(const p of fp){cloud.push({x:p.x,y:p.y});cloud.push({x:p.x+ox,y:p.y+oy})}
      const hull=convexHull(cloud);if(hull.length<3)continue;
      const zs=hull.map(p=>terrainElevation(p)+.03);
      for(let i=1;i<hull.length-1;i++)for(const k of [0,i,i+1])v.push(hull[k].x,hull[k].y,zs[k]);
    }
    return{data:new Float32Array(v),alpha:sun.alpha*.82};
  }

  // ---------- cutaway interiors (towers, gates, built sections opened by the player) ----------
  // The same shell as the 2.5D cutaway (far walls, cut jambs, crest ring, roof deck, floors) plus
  // the furniture library, as one depth-tested mesh: lower-floor pieces can no longer paint over
  // the floor above, and figures (billboards) sort with everything. Far-wall choice follows the
  // camera quarter-turn, so there is one mesh per rotation. Doors, slits and windows of the
  // standing walls are seen from inside; those of the removed walls are gone with them.
  function shadeHex(hex,k){
    const c=rgb(hex),lum=(c[0]+c[1]+c[2])/3,kk=lum>.7?1-(1-k)*.55:k;
    return'#'+c.map(x=>Math.round(clamp(x*kk,0,1)*255).toString(16).padStart(2,'0')).join('');
  }
  // Convex polygon clip (Sutherlandâ€“Hodgman) of a ground polygon against a convex clip polygon.
  function clipConvex(subject,clip){
    let out=subject;const area=clip.reduce((a,p,i)=>{const q=clip[(i+1)%clip.length];return a+p.x*q.y-q.x*p.y},0),sgn=area>=0?1:-1;
    for(let i=0;i<clip.length&&out.length;i++){
      const a=clip[i],b=clip[(i+1)%clip.length],inside=p=>sgn*((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x))>=-1e-9,src=out;out=[];
      for(let k=0;k<src.length;k++){
        const p=src[k],q=src[(k+1)%src.length],pi=inside(p),qi=inside(q);
        if(pi)out.push(p);
        if(pi!==qi){const d1=(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x),d2=(b.x-a.x)*(q.y-a.y)-(b.y-a.y)*(q.x-a.x),t=d1/(d1-d2);out.push({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t})}
      }
    }
    return out;
  }
  // Parent/subtower overlap: what one structure draws is cut out of the other's footprint.
  const orient=B=>B.reduce((a,p,i)=>{const q=B[(i+1)%B.length];return a+p.x*q.y-q.x*p.y},0)>=0?1:-1;
  function clipHalf(poly,a,b,keepInside,sgn){
    const side=p=>sgn*((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x))*(keepInside?1:-1),out=[];
    for(let k=0;k<poly.length;k++){
      const p=poly[k],q=poly[(k+1)%poly.length],sp=side(p),sq=side(q);
      if(sp>=0)out.push(p);
      if((sp>=0)!==(sq>=0)){const t=sp/(sp-sq);out.push({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t})}
    }
    return out;
  }
  const area=P=>Math.abs(P.reduce((a,p,i)=>{const q=P[(i+1)%P.length];return a+p.x*q.y-q.x*p.y},0))/2;
  // Convex polygon minus a list of convex blockers -> convex pieces.
  function polyMinus(A,blockers){
    let pieces=[A];
    for(const B of blockers){
      const sgn=orient(B),next=[];
      for(const P of pieces){
        let rest=P;
        for(let i=0;i<B.length&&rest.length>2;i++){
          const a=B[i],b=B[(i+1)%B.length],outside=clipHalf(rest,a,b,false,sgn);
          if(outside.length>2&&area(outside)>1e-6)next.push(outside);
          rest=clipHalf(rest,a,b,true,sgn);
        }
      }
      pieces=next;
    }
    return pieces;
  }
  // Parts of segment p-q outside every convex blocker (Cyrusâ€“Beck interval per blocker).
  function segMinus(p,q,blockers){
    let parts=[[0,1]];
    for(const B of blockers){
      const sgn=orient(B),d={x:q.x-p.x,y:q.y-p.y};let t0=0,t1=1,empty=false;
      for(let i=0;i<B.length;i++){
        const a=B[i],b=B[(i+1)%B.length],ex=b.x-a.x,ey=b.y-a.y;
        const c0=sgn*(ex*(p.y-a.y)-ey*(p.x-a.x)),c1=sgn*(ex*d.y-ey*d.x);
        if(Math.abs(c1)<1e-12){if(c0<0){empty=true;break}continue}
        const t=-c0/c1;if(c1>0)t0=Math.max(t0,t);else t1=Math.min(t1,t);
      }
      if(empty||t1<=t0)continue;
      parts=parts.flatMap(([u,v])=>[[u,Math.min(v,t0)],[Math.max(u,t1),v]].filter(([x,y])=>y-x>1e-4));
    }
    const at=t=>({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t});
    return parts.map(([u,v])=>[at(u),at(v)]);
  }
  function openingQuad(m,at,dir,z0,z1,w,hex){
    const t={x:-dir.y,y:dir.x},a={x:at.x-t.x*w/2,y:at.y-t.y*w/2},b={x:at.x+t.x*w/2,y:at.y+t.y*w/2};
    m.face([{...a,z:z0},{...b,z:z0},{...b,z:z1},{...a,z:z1}],hex);
  }
  function buildCutaway(){
    // m: interior (inner walls, cut jambs, floors, openings, furniture) - kept in full light at night;
    // sh: exterior shell (outer faces, crest ring, roof deck) - lit like the rest of the castle.
    const m=meshBuilder(),sh=meshBuilder(),em=meshBuilder(),winter=(typeof isSnowGround==='function'?isSnowGround():State.season==='winter'),turns=State.view.rotation||0;
    // Windows and slits seen from inside: the same sprites as outside (decal atlas), facing the
    // room; a flat pane only while the atlas is not built yet.
    const dv=[],atlasMap=typeof S!=='undefined'?S.decalMap:null;
    const decal=(at,dir,z0,z1,w,key,hex)=>{
      const uv=atlasMap?.get(key);if(!uv){openingQuad(m,at,dir,z0,z1,w,hex);return}
      const t={x:-dir.y,y:dir.x},a={x:at.x-t.x*w/2,y:at.y-t.y*w/2},b={x:at.x+t.x*w/2,y:at.y+t.y*w/2},[u0,v0,u1,v1]=uv;
      const P=[[a,z1,u0,v0],[b,z1,u1,v0],[b,z0,u1,v1],[a,z0,u0,v1]];
      for(const k of [0,1,2,0,2,3]){const [p,z,u,v]=P[k];dv.push(p.x,p.y,z,u,v,1,1,1,1)}
    };
    const W3=window.ConquerWagons3D,FU=window.ConquerCutawayFurniture;
    // Furniture and ladders (world xy, z on the structure plane).
    const addFurniture=s=>{
      const plane=s.type==='tower'||s.type==='gate',G0=plane?(Number.isFinite(placementGroundZ(s))?placementGroundZ(s):terrainElevation(s)):null;
      for(const f of FU?.worldFaces(s)||[]){
        const pts=f.pts.map(p=>({x:p[0],y:p[1],z:(plane?G0:terrainElevation({x:p[0],y:p[1]}))+p[2]}));
        const k=W3?W3.shadeFactor(f.n[0],f.n[1],f.n[2],turns):1;
        m.face(pts,shadeHex(f.hex,k));
        if(f.emissive)em.face(pts,f.hex);
      }
    };
    for(const s of State.structures){
      if(underConstruction(s))continue;
      if(!structureCutaway(s)){
        // Closed W1 portico: only the furniture under its arches.
        if(isBuiltPortico(s))for(const f of FU?.loggiaFaces?.(s)||[]){
          const pts=f.pts.map(p=>({x:p[0],y:p[1],z:terrainElevation({x:p[0],y:p[1]})+p[2]}));
          m.face(pts,shadeHex(f.hex,W3?W3.shadeFactor(f.n[0],f.n[1],f.n[2],turns):1));if(f.emissive)em.face(pts,f.hex);
        }
        continue;
      }
      // Timber tower: the Blender model minus the sides facing this quarter-turn, then its room.
      if(window.ConquerWood3D?.addCutawayToBuilder?.(sh,s)){addFurniture(s);continue}
      // Floor-by-floor cutaway: H is the cut (the ceiling of the floor in view), HF the full height.
      const g0=cutawayWallGeometry(s),HF=structureHeight(s),H=Math.min(HF,cutawayCeilingZ(s)),n=Math.min(g0.outer.length,g0.inner.length);
      // Inner ring re-indexed so inner[i] is the vertex nearest outer[i] (built sections list them
      // in another order, which made the crest quads cross over the whole room).
      const g={...g0,inner:g0.outer.slice(0,n).map(o=>g0.inner.reduce((b,p)=>Math.hypot(p.x-o.x,p.y-o.y)<Math.hypot(b.x-o.x,b.y-o.y)?p:b,g0.inner[0]))};
      // Parent / subtower footprints cut into this structure's walls, floors and crest.
      const blkAll=cutawayBlockers(s),under=z=>blkAll.filter(b=>z<b.h-1e-6).map(b=>b.pts),blk=under(0);
      const outside=(p,z=0)=>!under(z).some(B=>pointInPolygon(p,B));
      const facesOut=(poly,hex,mesh,z)=>{const bz=under(z);for(const P of bz.length?polyMinus(poly,bz):[poly])mesh.face(P.map(p=>Z(p,z)),hex)};
      // A wall face: full height outside the blockers, and above each blocker's top inside it.
      const wallFace=(mesh,p,q,hex)=>{
        for(const [a,b] of segMinus(p,q,blk))mesh.face([Z(a,0),Z(b,0),Z(b,H),Z(a,H)],hex);
        const top=Math.max(0,...blkAll.map(b=>b.h));
        if(blk.length&&top<H)mesh.face([Z(p,top),Z(q,top),Z(q,H),Z(p,H)],hex);
      };
      const plane=s.type==='tower'||s.type==='gate',G0=plane?(Number.isFinite(placementGroundZ(s))?placementGroundZ(s):terrainElevation(s)):null;
      // Brick / clay: the cut shell takes the clay swatches (CLAY_VISUAL_SWATCHES), a terracotta tint of
      // the same lightness for any tone missing from the table; stone takes the realm's stone shade.
      const clayCut=State.visualPalette==='clay'||(typeof masonryMaterial==='function'&&masonryMaterial(s)==='brick');
      const clayTone=hex=>{const k=String(hex).toLowerCase(),t=typeof CLAY_VISUAL_SWATCHES!=='undefined'&&CLAY_VISUAL_SWATCHES[k];if(t)return t;
        const c=rgb(hex),l=(c[0]+c[1]+c[2])/3;return'#'+[1.3,.74,.56].map(f=>Math.round(clamp(l*f,0,1)*255).toString(16).padStart(2,'0')).join('')};
      const stoneTone=hex=>clayCut?clayTone(hex):(window.ConquerStoneColor?.shade(hex)||hex);
      const floorTone=hex=>State.visualPalette==='clay'?hex:(window.ConquerStoneColor?.shade(hex)||hex);
      const Z=(p,z)=>({x:p.x,y:p.y,z:(plane?G0:terrainElevation(p))+z});
      let keep,jambs;
      if(s.type==='built'){
        const d=[0,1,2,3].map(i=>(viewDepthPoint(g.outer[i])+viewDepthPoint(g.outer[(i+1)%4]))/2),rear=d[0]>=d[2]?2:0;
        keep=new Set([rear]);jambs=[rear,(rear+1)%4];
      }else{
        const open=cutawayTransparentFaceIndexes(s,g);
        keep=new Set([...Array(n).keys()].filter(i=>!open.has(i)));jambs=cutawayBoundaryVertices(open,n);
      }
      // Timber-framed small gate: masonry up to the frame's floor, plaster above (outside and in).
      const ts=timberStorey(s),timber=!!ts,zf=timber?Math.min(ts.z,H):H;
      const band=(mesh,p,q,z0,z1,hex)=>mesh.face([Z(p,z0),Z(q,z0),Z(q,z1),Z(p,z1)],hex);
      const loggia=isBuiltPortico(s)?builtLoggia(s):null,lc=structureCenter(s),ln=s.b?{x:-(s.b.y-s.a.y),y:s.b.x-s.a.x}:null;
      const loggiaEdge=(p,q)=>!!loggia&&loggia.cap<H&&Math.sign(((p.x+q.x)/2-lc.x)*ln.x+((p.y+q.y)/2-lc.y)*ln.y)===loggia.side;
      for(const i of keep){
        const j=(i+1)%n,o0=g.outer[i],o1=g.outer[j],i0=g.inner[i],i1=g.inner[j];
        if(timber){
          band(sh,o0,o1,0,zf,stoneTone(castleSideShade(o0,o1)));band(sh,o0,o1,zf,H,'#d9ccb0');
          band(m,i0,i1,0,zf,stoneTone('#61574f'));band(m,i0,i1,zf,H,'#cbbd9f');
        }else if(loggiaEdge(o0,o1)){
          // W1 portico on the standing wall: masonry only above the loggia, its piers and arches below.
          band(sh,o0,o1,loggia.cap,H,stoneTone(castleSideShade(o0,o1)));band(m,i0,i1,loggia.cap,H,stoneTone('#61574f'));
          for(const f of loggia.faces)if(f.part==='arcade'){
            const P=f.pts.map(q=>Z(q.p,q.z));let nx=0,ny=0,nz=0;
            for(let k=0;k<P.length;k++){const a=P[k],b=P[(k+1)%P.length];nx+=(a.y-b.y)*(a.z+b.z);ny+=(a.z-b.z)*(a.x+b.x);nz+=(a.x-b.x)*(a.y+b.y)}
            const l=Math.hypot(nx,ny,nz)||1;sh.face(P,shadeHex(stoneTone('#8a7f74'),W3?W3.shadeFactor(nx/l,ny/l,nz/l,turns):1));
          }
        }else{wallFace(sh,o0,o1,stoneTone(castleSideShade(o0,o1)));wallFace(m,i0,i1,stoneTone('#61574f'))}
      }
      // Subtower: the parent stays intact, and a dividing wall closes the subtower along the
      // parent's outline where it runs through the subtower footprint.
      for(const k of blkAll.filter(b=>b.parent)){
        const own=footprintPoints(s),top=Math.min(H,k.h);
        for(let i=0;i<k.pts.length;i++){
          const p=k.pts[i],q=k.pts[(i+1)%k.pts.length],keepOut=segMinus(p,q,[own]);
          // Inside parts = the segment minus its outside parts.
          let t=0;const L=Math.hypot(q.x-p.x,q.y-p.y)||1,param=a=>Math.hypot(a.x-p.x,a.y-p.y)/L,ins=[];
          for(const [a,b] of keepOut){const ta=param(a);if(ta-t>1e-4)ins.push([t,ta]);t=param(b)}
          if(1-t>1e-4)ins.push([t,1]);
          for(const [u,v] of ins){
            const A={x:p.x+(q.x-p.x)*u,y:p.y+(q.y-p.y)*u},B={x:p.x+(q.x-p.x)*v,y:p.y+(q.y-p.y)*v};
            m.face([Z(A,0),Z(B,0),Z(B,top),Z(A,top)],stoneTone('#61574f'));
            // Connecting door through the dividing wall, on the subtower's ground floor.
            const len=Math.hypot(B.x-A.x,B.y-A.y);
            if(len>.45&&top>.7){
              const mid={x:(A.x+B.x)/2,y:(A.y+B.y)/2},nx=-(B.y-A.y)/len,ny=(B.x-A.x)/len;
              for(const sgn of [1,-1])openingQuad(m,{x:mid.x+nx*.006*sgn,y:mid.y+ny*.006*sgn},{x:nx*sgn,y:ny*sgn},Z(mid,.06).z,Z(mid,.62).z,.3,'#1f1712');
            }
          }
        }
      }      for(const v of jambs)if(outside(g.outer[v])&&outside(g.inner[v])){
        m.face([Z(g.outer[v],0),Z(g.inner[v],0),Z(g.inner[v],zf),Z(g.outer[v],zf)],stoneTone('#82776c'));
        if(timber)m.face([Z(g.outer[v],zf),Z(g.inner[v],zf),Z(g.inner[v],H),Z(g.outer[v],H)],'#5b412c');   // cut corner post
      }
      const ring=timber?'#5b412c':winter?WINTER_SNOW_TOP:stoneTone('#8f857a');   // a frame's cut top is its head plate
      for(let i=0;i<n;i++){const j=(i+1)%n;facesOut([g.outer[i],g.outer[j],g.inner[j],g.inner[i]],ring,sh,H)}
      // Room exterior elements stand outside the cut: whole, lit with the shell.
      for(const t of window.ConquerRoomExterior?.triangles(s)||[])sh.face(t.pts.map(q=>Z(q.p,q.z)),t.hex);
      if(H>=HF-1e-6&&s.type==='tower'&&towerRoofStyle(s)==='battlement')facesOut(g.inner,winter?WINTER_SNOW_TOP:stoneTone('#8f857a'),sh,H-.01);
      // Up inner tower: a floor of its own. In view, it opens like the tower (far walls, cut crest,
      // stone floor, its room's furniture); with a floor below in view it is taken off with the roof.
      const tfl=s.type==='tower'?cutawayFloorLevels(s):[],tIdx=tfl.findIndex(f=>f.turret);
      const tg=tIdx>=0&&cutawayVisibleFloor(s)===tIdx&&typeof upInnerTowerCutawayGeometry==='function'?upInnerTowerCutawayGeometry(s):null;
      if(tg){
        const up=tg.up,to=tg.outer,ti=tg.inner,tn=Math.min(to.length,ti.length),z0=up.cut?up.cut.z:up.h,z1=up.topZ,fz=tfl[tIdx].z;
        // Pitched tower: the truncated roof stays round the turret's foot, so the turret does not float.
        if(up.cut){
          const e=up.cut.eave,r=up.cut.ring,ne=e.length,rr=ne>8,cols=winter?[WINTER_SNOW_B,WINTER_SNOW_A,WINTER_SNOW_TOP]:['#303236','#3a3d42','#44474c'];
          const tone=c=>clayCut&&!winter?clayTone(c):c;
          for(let i=0;i<ne;i++){const j=(i+1)%ne;sh.face([Z(r[i],up.cut.z),Z(r[j],up.cut.z),Z(e[j],up.h),Z(e[i],up.h)],tone(rr?cols[i%3]:winter?(i%2?WINTER_SNOW_A:WINTER_SNOW_B):(i%2?'#34363a':'#42454a')))}
        }
        const tin=to.slice(0,tn).map(o=>ti.reduce((b,p)=>Math.hypot(p.x-o.x,p.y-o.y)<Math.hypot(b.x-o.x,b.y-o.y)?p:b,ti[0]));
        const topen=cutawayTransparentFaceIndexes({type:'tower',shape:tg.round?'round':'square',x:up.apex.x,y:up.apex.y},{outer:to.slice(0,tn),inner:tin});   // by the turret's own shape
        for(let i=0;i<tn;i++){
          if(topen.has(i))continue;
          const j=(i+1)%tn;
          sh.face([Z(to[i],z0),Z(to[j],z0),Z(to[j],z1),Z(to[i],z1)],stoneTone(castleSideShade(to[i],to[j])));
          m.face([Z(tin[i],fz),Z(tin[j],fz),Z(tin[j],z1),Z(tin[i],z1)],stoneTone('#61574f'));
          sh.face([Z(to[i],z1),Z(to[j],z1),Z(tin[j],z1),Z(tin[i],z1)],winter?WINTER_SNOW_TOP:stoneTone('#8f857a'));
        }
        for(const v of cutawayBoundaryVertices(topen,tn))m.face([Z(to[v],z0),Z(tin[v],z0),Z(tin[v],z1),Z(to[v],z1)],stoneTone('#82776c'));
        m.face(tin.map(p=>Z(p,fz)),floorTone('#7f796f'));
        for(let i=0;i<tn;i++){const j=(i+1)%tn;m.face([Z(tin[i],z0),Z(tin[j],z0),Z(tin[j],fz),Z(tin[i],fz)],floorTone('#5a554d'))}
      }
      // Floors: slab, then tiles (stone ground floor) or planks (wooden upper floors) clipped to the room.
      const basis=cutawayFloorBasis(s,g),ca=Math.cos(basis.angle),sa=Math.sin(basis.angle);
      const L=(u,v)=>({x:basis.center.x+u*ca-v*sa,y:basis.center.y+u*sa+v*ca});
      for(const floor of cutawayFloorLevels(s)){
        const stone=floor.material==='stone',z=floor.z,th=stone?.045:.065;
        if(z>=H-.01)continue;
        facesOut(g.inner,stone?floorTone('#7f796f'):'#795a3a',m,z);
        for(let i=0;i<g.inner.length;i++){for(const [a,b] of segMinus(g.inner[i],g.inner[(i+1)%g.inner.length],under(z)))m.face([Z(a,z-th),Z(b,z-th),Z(b,z),Z(a,z)],stone?floorTone('#5a554d'):'#5b402b')}
        if(stone){
          const tile=.32,nx=Math.ceil(basis.w/tile),ny=Math.ceil(basis.h/tile);
          for(let ix=0;ix<nx;ix++)for(let iy=0;iy<ny;iy++){
            if((ix+iy)%2)continue;
            const u0=-basis.w/2+ix*tile,v0=-basis.h/2+iy*tile,q=clipConvex([L(u0,v0),L(u0+tile,v0),L(u0+tile,v0+tile),L(u0,v0+tile)],g.inner);
            if(q.length>2)facesOut(q,floorTone('#8d877c'),m,z+.003);
          }
        }else{
          const plank=.18,across=basis.h<=basis.w,span=across?basis.h:basis.w,len=across?basis.w:basis.h;
          for(let i=0;i*plank<span;i++){
            if(i%2)continue;
            const a=-span/2+i*plank,b=Math.min(span/2,a+plank);
            const quad=across?[L(-len/2,a),L(len/2,a),L(len/2,b),L(-len/2,b)]:[L(a,-len/2),L(b,-len/2),L(b,len/2),L(a,len/2)];
            const q=clipConvex(quad,g.inner);if(q.length>2)facesOut(q,'#84613e',m,z+.003);
          }
        }
      }
      // Openings of the standing walls, seen from inside.
      const keptDir=dir=>{let best=-1,bd=-Infinity;for(let i=0;i<n;i++){const a=g.outer[i],b=g.outer[(i+1)%n],mx=(a.x+b.x)/2-s.x,my=(a.y+b.y)/2-s.y,L2=Math.hypot(mx,my)||1,d=(mx*dir.x+my*dir.y)/L2;if(d>bd){bd=d;best=i}}return keep.has(best)};
      const innerAt=dir=>{const r=s.shape==='round'?Math.max(.12,(Number(s.r)||.5)-g.thickness):null;
        if(r)return{x:s.x+dir.x*(r-.006),y:s.y+dir.y*(r-.006)};
        let best=null,bd=-Infinity;for(let i=0;i<g.inner.length;i++){const a=g.inner[i],b=g.inner[(i+1)%g.inner.length],mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2},d=(mid.x-s.x)*dir.x+(mid.y-s.y)*dir.y;if(d>bd){bd=d;best=mid}}
        return{x:best.x-dir.x*.006,y:best.y-dir.y*.006};};
      // House windows of a timber frame's face f, on its inner wall a-b.
      const frameWindowsInside=(f,a,b,dir)=>{
        const L=Math.hypot(b.x-a.x,b.y-a.y)||1,u={x:(b.x-a.x)/L,y:(b.y-a.y)/L};
        for(const w of f.windows.filter(w=>w.z<H)){
          const at={x:(a.x+b.x)/2+u.x*w.off-dir.x*.006,y:(a.y+b.y)/2+u.y*w.off-dir.y*.006};
          openingQuad(m,at,dir,G0+w.z-HOUSE_WINDOW_HALF_H,G0+w.z+HOUSE_WINDOW_HALF_H,HOUSE_WINDOW_HALF_W*2+.04,'#5b412c');
          openingQuad(m,{x:at.x-dir.x*.002,y:at.y-dir.y*.002},dir,G0+w.z-HOUSE_WINDOW_HALF_H+.02,G0+w.z+HOUSE_WINDOW_HALF_H-.02,HOUSE_WINDOW_HALF_W*2,'#8fa2b2');
        }
      };
      if(s.type==='tower'){
        // Framed top storey: its house windows, like the small gate's timber room.
        if(timber)for(const f of towerTimberFacade(s)){
          const e=f.edge.index;if(!keep.has(e))continue;
          const mx=(f.edge.a.x+f.edge.b.x)/2-s.x,my=(f.edge.a.y+f.edge.b.y)/2-s.y,l=Math.hypot(mx,my)||1;
          frameWindowsInside(f,g.inner[e],g.inner[(e+1)%n],{x:mx/l,y:my/l});
        }
        for(const row of towerWindowRows(s))for(const d of towerFaceDirections(s)){
          const dir={x:d.nx,y:d.ny};if(!keptDir(dir))continue;
          const at=innerAt(dir),zc=row.z;if(zc>=H||!outside(at,zc))continue;
          const key=d.interior&&!towerWindowGivesWayToDoor(s,d,row.floor)&&towerGothicAssetForRow(s,row),z=(plane?G0:0)+zc;
          if(key){const sz=towerGothicAssetSizeForRow(s,row);decal(at,dir,z-sz.h/2,z+sz.h/2,sz.w,key,'#8fa2b2')}
          else if(towerSlitFace(s,d.face,row.floor))decal(at,dir,z-.3,z+.3,.22,'arrowSlit','#1c1612');
        }
        for(const spec of (typeof towerDoorSpecs==='function'?towerDoorSpecs(s):[])){
          const dir={x:spec.outward.x,y:spec.outward.y};if(!keptDir(dir))continue;
          const at={x:spec.contact.x-dir.x*(g.thickness+.006),y:spec.contact.y-dir.y*(g.thickness+.006)};if(spec.baseZ>=H||!outside(at))continue;
          openingQuad(m,at,dir,G0+spec.baseZ+.01,G0+Math.min(spec.apexZ,spec.baseZ+.6),.3,'#1f1712');
        }
      }else if(s.type==='gate'){
        const fp=footprintPoints(s);
        for(const e of [1,3]){
          if(!keep.has(e))continue;
          const a=g.inner[e],b=g.inner[(e+1)%4],mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2},mo={x:(fp[e].x+fp[(e+1)%4].x)/2,y:(fp[e].y+fp[(e+1)%4].y)/2};
          const dl=Math.hypot(mo.x-s.x,mo.y-s.y)||1,dir={x:(mo.x-s.x)/dl,y:(mo.y-s.y)/dl};
          const pk=(window.ConquerGates?.portalOf?.(s).width??1.2)/1.2;   // smaller on the small gate
          openingQuad(m,{x:mid.x-dir.x*.006,y:mid.y-dir.y*.006},dir,G0+.06,G0+1.05*(1+pk)/2,.78*pk,'#1f1712');
        }
        // Room openings seen from inside, as outside: window on the rear, slits on the front and flanks.
        const sz=gothicAssetSizeForLevel(s);
        for(let e=0;e<4;e++){
          if(!keep.has(e))continue;
          const a=g.inner[e],b=g.inner[(e+1)%4],L=Math.hypot(b.x-a.x,b.y-a.y)||1,u={x:(b.x-a.x)/L,y:(b.y-a.y)/L};
          const mo={x:(fp[e].x+fp[(e+1)%4].x)/2,y:(fp[e].y+fp[(e+1)%4].y)/2},dl=Math.hypot(mo.x-s.x,mo.y-s.y)||1,dir={x:(mo.x-s.x)/dl,y:(mo.y-s.y)/dl};
          const edge={a:fp[e],b:fp[(e+1)%4],index:e},rear=e===interiorFacadeEdgeIndex(s);
          // Timber frame: its house windows, seen from inside.
          if(timber)frameWindowsInside(gateTimberFacade(s)[e],a,b,dir);
          for(const z of gateWindowRows(s).filter(z=>z<H))for(const off of rear?[0]:gateSlitOffsets(edge)){
            const at={x:(a.x+b.x)/2+u.x*off-dir.x*.006,y:(a.y+b.y)/2+u.y*off-dir.y*.006};
            if(rear)decal(at,dir,G0+z-sz.h/2,G0+z+sz.h/2,sz.w,gothicAssetForLevel(s),'#8fa2b2');
            else decal(at,dir,G0+z-.31,G0+z+.31,.24,'arrowSlit','#1c1612');
          }
        }
      }else if(s.type==='built'){
        // W2 hall portico (a decal) seen from inside when it stands on the rear wall; the W1 loggia is
        // geometry (above). On the near side it goes with the wall.
        const arcade=!loggia&&builtArcadeLayout(s),c=structureCenter(s);
        const seg={x:s.b.x-s.a.x,y:s.b.y-s.a.y},L=Math.hypot(seg.x,seg.y)||1,u={x:seg.x/L,y:seg.y/L};
        for(const e of keep){
          if(!arcade||arcade.centerZ+arcade.h/2>H)break;
          const a=g.inner[e],b=g.inner[(e+1)%n],mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
          const side=Math.sign(-u.y*(mid.x-c.x)+u.x*(mid.y-c.y));if(side!==arcade.side)continue;
          const dir={x:-u.y*side,y:u.x*side},ec={x:(arcade.edge.a.x+arcade.edge.b.x)/2,y:(arcade.edge.a.y+arcade.edge.b.y)/2};
          const t=(ec.x-mid.x)*u.x+(ec.y-mid.y)*u.y,G=terrainElevation(mid),{h,centerZ:cz}=arcade;
          for(const {off,w} of arcade.bays){
            const at=k=>({x:mid.x+u.x*(t+off)-dir.x*k,y:mid.y+u.y*(t+off)-dir.y*k});
            openingQuad(m,at(.006),dir,G+cz-h*.43,G+cz+h*.43,w,'#24211f');
            decal(at(.009),dir,G+cz-h/2,G+cz+h/2,w,arcade.key,'#6d655c');
          }
        }
      }
      addFurniture(s);
    }
    return{main:new Float32Array(m.tris),shell:new Float32Array(sh.tris),em:new Float32Array(em.tris),dec:new Float32Array(dv)};
  }

  // ---------- content signatures (cheap, per frame) ----------
  // One pass per check: each structure is hashed once and folded into the categories it belongs to.
  // Category tests look at fields only (no terrain sampling), so this stays well under a millisecond.
  let sigPass=null;
  // The per-structure visual fields are structureVisualKey (settlement-render.js), shared with the 2.5D
  // castle body bitmap key: variants (hoarding, a gate's timber upper storey...), rooms, exterior damage.
  function structureKey(s){
    return (typeof structureVisualKey==='function'?structureVisualKey(s):s.id+(s.x??s.a?.x??'')+(s.y??s.a?.y??'')+(s.level||''))
      +(underConstruction(s)?'u':'c')+(s.houseLevel||'')+(s.span||'')
      // A subtower's crest follows its parent's floor in view (cutawayCrestHidden).
      +(typeof cutawayCrestHidden==='function'&&cutawayCrestHidden(s)?'h':'')
      // Moat fill patches are baked into the ground: filling must re-bake it.
      +(s.fills?.length?s.fills.map(f=>(+f.at).toFixed(2)+':'+f.span+':'+(+f.progress).toFixed(3)).join(','):'')
      // The gate door's state swaps its facade decal.
      +(s.type==='gate'?(window.ConquerSiege?.doorStage?.(s)||''):'')
      // Mills swap to their gutted model mid-fire.
      +(window.ConquerIndustries3D?.variant?.(s)||'');
  }
  function computeSigPass(){
    const acc=new Map();
    for(const s of State.structures){
      const str=structureKey(s);
      let h=0;for(let i=0;i<str.length;i++)h=(Math.imul(h,31)+str.charCodeAt(i))|0;
      for(const cat of SIG_CATEGORIES)if(cat.test(s))acc.set(cat.name,(Math.imul(acc.get(cat.name)||0,33)^h)|0);
    }
    sigPass=acc;
  }
  const SIG_CATEGORIES=[
    {name:'ground',test:s=>s.type==='road'||s.type==='field'||s.type==='house'||s.type==='moat'||s.type==='bridge'||s.type==='palisade'},
    {name:'buildings',test:s=>s.type==='house'||s.type==='field'||s.type==='well'||s.type==='pier'||s.type==='quay'||CIVIC_TYPES.includes(s.type)||!!window.ConquerIndustries?.TYPES?.[s.type]
      ||s.type==='palisade'||isWoodTower(s)||isWoodGate(s)||isLonghouse(s)},
    {name:'castle',test:s=>!s.auto&&['tower','gate','wall','built'].includes(s.type)},
    {name:'hedges',test:s=>s.type==='house'||s.type==='field'},
    {name:'all',test:()=>true}
  ];
  function structuresSig(name){return sigPass?.get(name)||0}
  // Urban lots/fences are regenerated by the game (urbanRevision) without any structure field changing.
  function urbanRev(){try{return typeof urbanRevision!=='undefined'?urbanRevision:0}catch{return 0}}
  let groundLotRevision=-1,groundLotSeed=null,groundLotSig='';
  function groundLotsSignature(){
    if(groundLotRevision===urbanRev()&&groundLotSeed===State.seed)return groundLotSig;
    groundLotRevision=urbanRev();groundLotSeed=State.seed;
    const structures=new Map(State.structures.map(s=>[s.id,s]));
    // Navigation/collider updates invalidate the parcel cache conservatively.
    // Only rebake the two 4096px ground textures if the painted lots changed.
    groundLotSig=JSON.stringify(urbanLots().map(lot=>{
      const s=structures.get(lot.civicId||lot.houseId);
      return[lot.houseId,lot.civicId,s?.type,!!(s?.auto||s?.urbanRedeveloped)&&houseLevel(s)>=3,
        window.ConquerLivestock?.lotKindForHouse(s),lot.points];
    }));
    return groundLotSig;
  }
  function wet(){try{return typeof weatherGroundWet==='function'?weatherGroundWet():!!State.weather?.wet}catch{return false}}

  function upload(gl,name,data){
    let b=S.buf[name];if(!b){b=gl.createBuffer();S.buf[name]=b}
    gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    S.buf[name+'#n']=data.length;
  }
  // Content signatures are only recomputed after the game signals a change (invalidateSceneCache is
  // called for every structure/season/weather/sun/camera change), not on every frame.
  S.contentDirty=true;
  if(typeof invalidateSceneCache==='function'){
    const orig=invalidateSceneCache;
    invalidateSceneCache=function(...args){S.contentDirty=true;return orig.apply(this,args)};
  }
  function ensureContent(gl){
    // Deselecting with Escape does not invalidate the scene: the civic cutaway is checked here too.
    // An open workshop (settlement-shop-cutaway.js) follows the selection the same way.
    // Shop fronts open at dawn and shut at dusk: their signature rebuilds the buildings too.
    // civicCut: '<id>@<storey in view>' (cutawaySig), so a floor change rebuilds the cutaway.
    const civicCut=(window.ConquerCivic3D?.cutawaySig||window.ConquerCivic3D?.cutawayId)?.()||null,shopCut=window.ConquerShopCutaway?.activeId?.()||null;
    const shopFront=window.ConquerShopCutaway?.frontSig?.()||'';
    if(!S.contentDirty&&S.sig.terrain&&S.lastUrbanRev===urbanRev()&&S.civicCut===civicCut&&S.shopCut===shopCut&&S.shopFront===shopFront){S.stats.ensureMs=0;pumpGroundTiles(gl);return}
    S.civicCut=civicCut;S.shopCut=shopCut;S.shopFront=shopFront;
    S.contentDirty=false;S.lastUrbanRev=urbanRev();computeSigPass();
    const t0=performance.now(),st=S.stats;
    // Winter phases (bare / snow / thaw / blizzard) change snow cover and foliage: key them too.
    const season=(State.season||'summer')+(State.season==='winter'?':'+(typeof foliageLook==='function'?foliageLook():State.season==='autumn'?'autumn':State.season==='winter'?'winter':'summer'):''),rot=State.view.rotation||0,plan=isPlanView();
    // envRev: main roads cut grooves into a continuous woodland in place.
    const envRev=typeof environmentRevision!=='undefined'?environmentRevision:0;
    const terraformEdits=window.ConquerTerraforming?.edits?.()||State.relief?.terraforming||[];
    const terraformSig=terraformEdits.map(e=>[e.id,e.targetZ,e.baseZ,e.radius,e.shape,e.rotation,e.center.x,e.center.y,e.edgeWidth,e.mode,e.material].join(':')).join(',');
    // Relief, terraforming and forests shape the terrain meshes: those rebuild them and re-bake the
    // whole ground. Season and wetness re-bake the whole ground too. Structure and urban-lot edits only
    // re-bake the tiles they touch, one per frame (pumpGroundTiles).
    const meshSig=[season,State.stonePaletteId,State.biome,State.relief?.seed,terraformSig,(State.environment||[]).length,envRev,'g'+(window.ConquerGraphics?.rev?.()??0)].join('|');
    const gSig=[meshSig,wet(),typeof bushSeasonKey==='function'?bushSeasonKey():'',typeof forestGroundKey==='function'?forestGroundKey():'',typeof springFlowersOn==='function'?springFlowersOn():''].join('|');
    const tSig=[gSig,groundLotsSignature(),structuresSig('ground')].join('|');
    if(S.sig.terrain!==tSig){
      const a=performance.now(),items=groundItems();
      if(S.sig.terrainMesh!==meshSig){
        upload(gl,'terrain',buildTerrain());upload(gl,'mountains',buildMountains());upload(gl,'terrainEdges',buildTerrainEdges());
        S.sig.terrainMesh=meshSig;
      }
      if(S.sig.ground!==gSig||!S.tex.world||!S.groundItems){bakeGroundFull(gl);S.sig.ground=gSig}
      else{
        queueGroundTiles(changedGroundRects(S.groundItems,items));
        // Wide edits (a long road, a district rebuild) are cheaper as one full bake than as many tiles.
        if(S.groundQueue.length>GROUND_TILE_LIMIT)bakeGroundFull(gl);
      }
      S.groundItems=items;S.sig.terrain=tSig;st.groundBakeMs=performance.now()-a;
    }
    pumpGroundTiles(gl);
    // Heraldry: flags and drapes of the timber fortifications take the realm's colours.
    const bSig=[season,State.visualPalette,State.stonePaletteId,window.ConquerCoast?.shore()?.stretches?.length||0,State.seed,urbanRev(),structuresSig('buildings'),window.ConquerWallSheds?.signature?.()||0,window.ConquerStorageYard?.visualSignature?.()||'',civicCut,shopCut,shopFront,JSON.stringify(State.heraldry||null)].join('|');
    if(S.sig.buildings!==bSig){const a=performance.now();upload(gl,'buildings',buildBuildings());S.sig.buildings=bSig;st.buildingsMs=performance.now()-a}
    // The selected church / inn in cutaway: its section plane follows the camera quarter-turn.
    const cutSig=[bSig,rot,plan].join('|');
    if(S.sig.civicCutaway!==cutSig){
      const cutId=civicCut&&civicCut.split('@')[0],m=meshBuilder(true),s=cutId&&State.structures.find(x=>x.id===cutId);
      if(s)withStructureVisualMaterial(s,()=>ConquerCivic3D.addCutawayToBuilder(m,Number.isFinite(placementGroundZ(s))?placementGroundZ(s):terrainElevation(s)));
      if(shopCut)window.ConquerShopCutaway.addToBuilder(m);
      upload(gl,'civicCutaway',new Float32Array(m.tris));S.sig.civicCutaway=cutSig;
    }
    // Castle side tones and the near/far battlement split depend on the quarter-turn: keep one mesh set
    // per rotation/plan variant so turning the camera back and forth never rebuilds.
    // Merlon style and roof pitch are realm-wide policies (a paid restyle): they reshape every castle mesh.
    const castleContent=[season,State.visualPalette,State.stonePaletteId,typeof crenelStyle==='function'?crenelStyle():'',
      typeof roofPitch==='function'?roofPitch():'',structuresSig('castle')].join('|');
    if(S.castleContent!==castleContent){
      for(const v of S.castleVariants?.values()||[])for(const p of Object.values(v))gl.deleteBuffer(p.b);
      S.castleContent=castleContent;S.castleVariants=new Map();
    }
    const gfxRev=window.ConquerGraphics?.rev?.()??0;   // GRAFICA options change the castle mesh
    const cSig=castleContent+'|'+rot+'|'+plan+'|g'+gfxRev;
    if(S.sig.castle!==cSig&&window.ConquerCastle3D?.worldMeshes){
      const a=performance.now(),key=rot+'|'+plan+'|g'+gfxRev;
      let v=S.castleVariants.get(key);
      if(!v){
        const cm=ConquerCastle3D.worldMeshes(),mk=d=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);return{b,n:d.length}};
        v={body:mk(new Float32Array(cm.body)),lines:mk(new Float32Array(cm.body.lines||[])),front:mk(new Float32Array(cm.front)),frontLines:mk(new Float32Array(cm.front.lines||[]))};
        S.castleVariants.set(key,v);
      }
      for(const [name,part] of [['castleBody','body'],['castleLines','lines'],['castleFront','front'],['castleFrontLines','frontLines']]){S.buf[name]=v[part].b;S.buf[name+'#n']=v[part].n}
      S.sig.castle=cSig;st.castleMs=performance.now()-a;
    }
    // Environmental scatter (settlement-scatter.js): the layout follows content, the two-tone
    // side shading follows the camera quarter-turn, so keep one buffer per rotation. Laid out
    // before the trees: bank bushes are drawn as 2D bush billboards with them.
    if(window.ConquerScatter&&window.ConquerScatterModel){
      const scContent=[season,State.stonePaletteId,State.seed,State.relief?.seed,(State.environment||[]).length,urbanRev(),structuresSig('all')].join('|');
      if(S.scatterContent!==scContent){
        const a=performance.now();
        for(const v of S.scatterVariants?.values()||[])gl.deleteBuffer(v.b);
        S.scatterContent=scContent;S.scatterVariants=new Map();S.scatterProps=ConquerScatter.layout();
        st.scatterLayoutMs=performance.now()-a;st.scatterProps=S.scatterProps.length;
      }
      let v=S.scatterVariants.get(rot);
      if(!v){
        const a=performance.now(),d=ConquerScatter.worldMesh(S.scatterProps,rot),b=gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);
        v={b,n:d.length};S.scatterVariants.set(rot,v);st.scatterMeshMs=performance.now()-a;
      }
      S.buf.scatter=v.b;S.buf['scatter#n']=v.n;
    }
    const atlasSig=[season,forestTreeSpritesReady,
      Object.keys((typeof boundaryBushSprites!=='undefined'&&boundaryBushSprites[bushSeasonKey()])||{}).length,treesBare()].join('|');
    if(S.sig.treeAtlas!==atlasSig){
      S.treeAtlas=buildTreeAtlas();
      if(S.treeAtlas)uploadTexture(gl,'atlas',S.treeAtlas.canvas);
      S.sig.treeAtlas=atlasSig;
    }
    const treeSig=[atlasSig,season==='autumn'?autumnFoliageStep():-1,
      (State.environment||[]).length,envRev,State.seed,urbanRev(),structuresSig('hedges'),S.scatterContent||''].join('|');
    if(S.sig.trees!==treeSig){
      const a=performance.now();
      upload(gl,'trees',buildTrees(S.treeAtlas));S.sig.trees=treeSig;st.treesMs=performance.now()-a;
    }
    const dSig=[structuresSig('all'),shopCut,shopFront,Object.keys(architectureSprites).length,window.ConquerGates?.ensureSprites()||'',
      window.__conquerHeraldryCanvas?.signature?.()||JSON.stringify(State.heraldry||null)].join('|');
    if(S.sig.decals!==dSig){
      const a=performance.now(),atlas=buildDecalAtlas();uploadTexture(gl,'decalAtlas',atlas.canvas);S.decalMap=atlas.map;
      const baked=buildDecals(atlas);
      upload(gl,'decals',baked.decals);
      upload(gl,'nightWindows',baked.lights);
      upload(gl,'fireLights',buildFireLights());
      S.sig.decals=dSig;st.decalsMs=performance.now()-a;
    }
    // Cutaway interiors: rebuilt on content change, one buffer pair per camera quarter-turn.
    // W1 porticos join even when closed: their loggia furniture shows through the arches.
    const cut=State.structures.filter(s=>(structureCutaway(s)||isBuiltPortico(s))&&!underConstruction(s));
    const cutContent=cut.length?[season,S.castleContent,JSON.stringify(State.heraldry||null),!!window.ConquerFurnitureModel,S.sig.decals,
      ...cut.map(s=>[s.id,JSON.stringify(s.functions||[]),structureLevel(s),structureCutaway(s)?1:0,s.skin,cutawayCeilingZ(s),s.x??s.a?.x,s.y??s.a?.y,s.b?.x,s.b?.y,s.angle,s.size,s.r,s.isMastio?1:0].join(':'))].join('|'):'';
    if(S.cutContent!==cutContent){
      for(const v of S.cutVariants?.values()||[]){gl.deleteBuffer(v.main.b);gl.deleteBuffer(v.shell.b);gl.deleteBuffer(v.em.b);gl.deleteBuffer(v.dec.b)}
      S.cutContent=cutContent;S.cutVariants=new Map();
    }
    if(cut.length){
      const key=rot+'|'+plan;let v=S.cutVariants.get(key);
      if(!v){
        const a=performance.now(),d=buildCutaway(),mk=x=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,x,gl.STATIC_DRAW);return{b,n:x.length}};
        v={main:mk(d.main),shell:mk(d.shell),em:mk(d.em),dec:mk(d.dec)};S.cutVariants.set(key,v);st.cutawayMs=performance.now()-a;st.cutawayTris=d.main.length/18;
      }
      S.buf.cutaway=v.main.b;S.buf['cutaway#n']=v.main.n;S.buf.cutawayShell=v.shell.b;S.buf['cutawayShell#n']=v.shell.n;S.buf.cutawayEm=v.em.b;S.buf['cutawayEm#n']=v.em.n;
      S.buf.cutawayDecals=v.dec.b;S.buf['cutawayDecals#n']=v.dec.n;
    }else{S.buf['cutaway#n']=0;S.buf['cutawayShell#n']=0;S.buf['cutawayEm#n']=0;S.buf['cutawayDecals#n']=0}
    const sun=sunShadowState(),sSig=[sun?Math.round(sun.phase*64):'night',S.sig.buildings,S.castleContent].join('|');
    if(S.sig.shadow!==sSig){const a=performance.now(),sh=buildShadows();upload(gl,'shadow',sh.data);S.shadowAlpha=sh.alpha;S.sig.shadow=sSig;st.shadowMs=performance.now()-a}
    st.ensureMs=performance.now()-t0;
  }

  // ---------- drawing ----------
  // Attribute enables and buffer bindings belong to each shader's VAO. A
  // castle/scatter rebuild may delete the last mesh buffer; its orphaned colour
  // attribute must never leak into the terrain (position-only) draw.
  function useProgram(gl,prog){gl.useProgram(prog.p);gl.bindVertexArray(prog.vao)}
  function setCamera(gl,prog,r){
    const L=prog.loc,plan=isPlanView();
    {const q=((State.view.rotation||0)%4+4)%4,r=Number.isInteger(q)?[[1,0],[0,1],[-1,0],[0,-1]][q]:[Math.cos(q*Math.PI/2),Math.sin(q*Math.PI/2)];gl.uniform2f(L.uRot,r[0],r[1]);}gl.uniform1f(L.uS,U*State.view.scale);
    gl.uniform2f(L.uV,State.view.x,State.view.y);gl.uniform1f(L.uPlan,plan?1:0);gl.uniform2f(L.uVp,r.width,r.height);
    // Iso depth d=qx+qy+0.9z spans 0..2*WORLD at any yaw: -80..480 on the legacy 200U map; a
    // fixed 480 clipped the far side of the larger hex canvases (262U and up).
    gl.uniform2f(L.uDepth,plan?-5:-80,plan?30:2*WORLD+80);
  }
  function bindAttrib(gl,prog,name,buf,size,stride,offset){
    const loc=prog.loc[name];if(loc==null||loc<0)return;
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,stride,offset);
  }
  function drawMesh(gl,r,name,mode=gl.TRIANGLES){
    const n=S.buf[name+'#n'];if(!n)return;
    const pr=S.prog.mesh;useProgram(gl,pr);setCamera(gl,pr,r);
    bindAttrib(gl,pr,'aPos',S.buf[name],3,24,0);bindAttrib(gl,pr,'aCol',S.buf[name],3,24,12);
    gl.drawArrays(mode,0,n/6);
  }
  function drawDecalBuffer(gl,r,name){
    const n=S.buf[name+'#n'];if(!n||!S.tex.decalAtlas)return;
    const dp=S.prog.decal;useProgram(gl,dp);setCamera(gl,dp,r);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,S.tex.decalAtlas);gl.uniform1i(dp.loc.uAtlas,0);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    const b=S.buf[name];bindAttrib(gl,dp,'aPos',b,3,36,0);bindAttrib(gl,dp,'aUV',b,2,36,12);bindAttrib(gl,dp,'aCol',b,4,36,20);
    gl.drawArrays(gl.TRIANGLES,0,n/9);
    gl.depthMask(true);gl.disable(gl.BLEND);
  }
  function resizeTo(r){
    const dpr=Math.min(devicePixelRatio||1,2),W=Math.max(1,Math.round(r.width*dpr)),H=Math.max(1,Math.round(r.height*dpr));
    if(S.canvas.width!==W||S.canvas.height!==H){S.canvas.width=W;S.canvas.height=H}
    S.gl.viewport(0,0,W,H);
  }
  // Gore ground decals (settlement-gore.js decals3d): the instance buffer is uploaded only where it
  // changed (marks added, trimmed); one instanced draw. S.goreDrawn tells the 2D gore, drawn right
  // after the back pass, to skip its ground layers this frame.
  const GORE_FLOATS=18,GORE_CORNERS=new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]);
  function drawGoreDecals(gl,r){
    S.goreDrawn=false;
    const src=window.ConquerGore?.decals3d?.();if(!src||!src.data)return;
    let b=S.buf.gore;
    if(!b||S.goreBytes!==src.data.byteLength){
      if(!b){b=gl.createBuffer();S.buf.gore=b}
      gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,src.data,gl.DYNAMIC_DRAW);
      S.goreBytes=src.data.byteLength;src.clean();
    }else if(src.dirty[1]>src.dirty[0]){
      gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferSubData(gl.ARRAY_BUFFER,src.dirty[0]*4,src.data,src.dirty[0],src.dirty[1]-src.dirty[0]);
      perf().goreDecalFloatsUploaded=src.dirty[1]-src.dirty[0];src.clean();
    }
    S.goreDrawn=true;
    if(!src.count)return;
    if(!S.buf.goreCorners){S.buf.goreCorners=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,S.buf.goreCorners);gl.bufferData(gl.ARRAY_BUFFER,GORE_CORNERS,gl.STATIC_DRAW)}
    const gp=S.prog.gore,L=gp.loc,st=GORE_FLOATS*4;useProgram(gl,gp);setCamera(gl,gp,r);
    gl.uniform1f(L.uDay,src.day);gl.uniform1f(L.uNow,src.now);gl.uniform1f(L.uKeep,src.keep);gl.uniform1f(L.uMinFade,src.minFade);gl.uniform1f(L.uVS,State.view.scale);
    bindAttrib(gl,gp,'aCorner',S.buf.goreCorners,2,8,0);
    const inst=[['aA',4,0],['aB',3,16],['aC',4,28],['aT',4,44],['aCol',3,60]];
    for(const [name,size,off] of inst)bindAttrib(gl,gp,name,b,size,st,off);
    for(const [name] of inst){const loc=L[name];if(loc!=null&&loc>=0)gl.vertexAttribDivisor(loc,1)}
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    gl.drawArraysInstanced(gl.TRIANGLES,0,6,src.count);
    gl.depthMask(true);gl.disable(gl.BLEND);
    perf().goreDecals=src.count;
  }
  // Corpses (settlement-gore.js corpses3d): one depth-tested card per visible corpse, drawn back to
  // front after the solids and trees. Each tile canvas is uploaded once (a tile is never repainted:
  // a new zoom tier is a new canvas); textures of tiles not drawn for CORPSE_TEX_STALE frames are
  // deleted. S.goreCorpsesDrawn tells the 2D gore to skip its body pass this frame.
  const CORPSE_QUAD=new Float32Array([-.5,-.5,.5,-.5,.5,.5,-.5,-.5,.5,.5,-.5,.5]),CORPSE_TEX_STALE=60;
  let corpsesOn=true;   // benchmark switch (_setCorpsesForTest): false draws no corpse bodies (decals stay)
  function drawCorpseCards(gl,r){
    S.goreCorpsesDrawn=false;
    if(!corpsesOn){S.goreCorpsesDrawn=true;return}
    const tex=S.corpseTex||(S.corpseTex=new Map()),frame=S.corpseFrame=(S.corpseFrame||0)+1;
    const list=window.ConquerGore?.corpses3d?.();
    if(list){
      S.goreCorpsesDrawn=true;
      let uploads=0,uploadMs=0;const t0=performance.now();
      if(list.length){
        if(!S.buf.corpseQuad){S.buf.corpseQuad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,S.buf.corpseQuad);gl.bufferData(gl.ARRAY_BUFFER,CORPSE_QUAD,gl.STATIC_DRAW)}
        const cp=S.prog.corpse,L=cp.loc;useProgram(gl,cp);setCamera(gl,cp,r);
        bindAttrib(gl,cp,'aCorner',S.buf.corpseQuad,2,8,0);
        gl.activeTexture(gl.TEXTURE0);gl.uniform1i(L.uTex,0);gl.uniform1f(L.uBack,.3);gl.uniform1f(L.uLift,.12);
        gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
        for(const k of list){
          let e=tex.get(k.tile);
          if(!e){const u0=performance.now();e={tex:gl.createTexture(),frame};uploadInto(gl,e.tex,k.tile,false);tex.set(k.tile,e);uploads++;uploadMs+=performance.now()-u0}
          e.frame=frame;gl.bindTexture(gl.TEXTURE_2D,e.tex);
          gl.uniform3f(L.uAnchor,k.x,k.y,k.z);gl.uniform1f(L.uSize,k.size);gl.uniform1f(L.uAlpha,k.alpha);
          // Opaque corpses write depth (soldiers behind them sort against them); fading ones only blend.
          const solid=k.alpha>.5;gl.depthMask(solid);gl.uniform1f(L.uCut,solid?.3:.01);
          gl.drawArrays(gl.TRIANGLES,0,6);
        }
        gl.depthMask(true);gl.disable(gl.BLEND);
      }
      // Per frame and running totals (QA: what the cards cost while the camera moves).
      const p=perf(),ms=performance.now()-t0;p.goreCorpseCards=list.length;p.goreCorpseUploads=uploads;
      p.goreCorpseUploadsTotal=(p.goreCorpseUploadsTotal||0)+uploads;p.goreCorpseUploadMsTotal=(p.goreCorpseUploadMsTotal||0)+uploadMs;
      p.goreCorpseDrawMsTotal=(p.goreCorpseDrawMsTotal||0)+ms-uploadMs;p.goreCorpseFrames=(p.goreCorpseFrames||0)+1;
    }
    if(frame%30===0)for(const [t,e] of tex)if(frame-e.frame>CORPSE_TEX_STALE){gl.deleteTexture(e.tex);tex.delete(t)}
    perf().goreCorpseTextures=tex.size;
  }
  function renderBack(r){
    const gl=S.gl;resizeTo(r);
    gl.clearColor(32/255,36/255,25/255,1);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.depthMask(true);gl.disable(gl.BLEND);
    // terrain
    const tp=S.prog.terrain;useProgram(gl,tp);setCamera(gl,tp,r);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,S.tex.world);gl.uniform1i(tp.loc.uWorld,0);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,S.tex.detail);gl.uniform1i(tp.loc.uDetail,1);
    gl.uniform3f(tp.loc.uDetailRect,DETAIL.x0,DETAIL.y0,DETAIL.size);
    gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(2,2);
    bindAttrib(gl,tp,'aPos',S.buf.terrain,3,12,0);gl.drawArrays(gl.TRIANGLES,0,S.buf['terrain#n']/3);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // sun shadows on the ground (blended, no depth write)
    if(S.buf['shadow#n']&&S.shadowAlpha>0){
      const fp=S.prog.flat;useProgram(gl,fp);setCamera(gl,fp,r);gl.uniform4f(fp.loc.uColor,4/255,5/255,7/255,S.shadowAlpha);
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
      bindAttrib(gl,fp,'aPos',S.buf.shadow,3,12,0);gl.drawArrays(gl.TRIANGLES,0,S.buf['shadow#n']/3);
      gl.depthMask(true);gl.disable(gl.BLEND);
    }
    // battlefield gore on the ground, before the solids: whatever stands in front hides it
    drawGoreDecals(gl,r);
    // solids, then top-face outlines without polygon offset
    gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);
    drawMesh(gl,r,'mountains');drawMesh(gl,r,'terrainEdges');drawMesh(gl,r,'buildings');drawMesh(gl,r,'civicCutaway');drawMesh(gl,r,'scatter');drawMesh(gl,r,'castleBody');drawMesh(gl,r,'cutaway');drawMesh(gl,r,'cutawayShell');
    gl.disable(gl.POLYGON_OFFSET_FILL);
    drawMesh(gl,r,'castleLines',gl.LINES);
    // facade decals (and the cutaway's windows seen from inside): blended over their walls,
    // depth-tested, no depth write
    drawDecalBuffer(gl,r,'decals');drawDecalBuffer(gl,r,'cutawayDecals');
    // trees
    if(S.buf['trees#n']&&S.tex.atlas){
      const sp=S.prog.sprite;useProgram(gl,sp);setCamera(gl,sp,r);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,S.tex.atlas);gl.uniform1i(sp.loc.uAtlas,0);
      const b=S.buf.trees;bindAttrib(gl,sp,'aAnchor',b,3,32,0);bindAttrib(gl,sp,'aCorner',b,2,32,12);bindAttrib(gl,sp,'aSize',b,1,32,20);bindAttrib(gl,sp,'aUV',b,2,32,24);
      gl.drawArrays(gl.TRIANGLES,0,S.buf['trees#n']/8);
    }
    // battlefield corpses: depth-tested cards, hidden by the solids in front
    drawCorpseCards(gl,r);
  }
  // Light is composited AFTER the Canvas ambient tint, while reusing the 3D
  // back/front depth buffer. Clearing only colour preserves occlusion by masonry and soldiers.
  function renderNightLights(r,nf){
    const gl=S.gl;
    if(!gl||nf<=.01)return;
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    if(S.buf['nightWindows#n']&&S.tex.decalAtlas){
      const pr=S.prog.light;useProgram(gl,pr);setCamera(gl,pr,r);
      gl.uniform1f(pr.loc.uNight,nf);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,S.tex.decalAtlas);gl.uniform1i(pr.loc.uAtlas,0);
      bindAttrib(gl,pr,'aPos',S.buf.nightWindows,3,36,0);
      bindAttrib(gl,pr,'aUV',S.buf.nightWindows,2,36,12);
      bindAttrib(gl,pr,'aCol',S.buf.nightWindows,4,36,20);
      gl.drawArrays(gl.TRIANGLES,0,S.buf['nightWindows#n']/9);
    }
    if(S.buf['fireLights#n']){
      const pr=S.prog.fireLight,stride=FIRE_LIGHT_FLOATS*4;useProgram(gl,pr);setCamera(gl,pr,r);
      gl.uniform1f(pr.loc.uNight,nf);gl.uniform1f(pr.loc.uTime,visualCycleDay());
      bindAttrib(gl,pr,'aAnchor',S.buf.fireLights,3,stride,0);
      bindAttrib(gl,pr,'aCorner',S.buf.fireLights,2,stride,12);
      bindAttrib(gl,pr,'aSize',S.buf.fireLights,1,stride,20);
      bindAttrib(gl,pr,'aSeed',S.buf.fireLights,1,stride,24);
      gl.drawArrays(gl.TRIANGLES,0,S.buf['fireLights#n']/FIRE_LIGHT_FLOATS);
    }
    gl.disable(gl.BLEND);gl.depthMask(true);
  }
  function renderFront(r,soldiers,dynamic){
    // Soldiers and near-half battlements, depth-tested against the back pass (depth kept): masonry in
    // front of a soldier hides it, merlons on the near edge cover the patrol's legs, far ones do not.
    const gl=S.gl;gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);
    drawMesh(gl,r,'settledRubble');
    // Moving meshes (siege engines and their loads), uploaded every frame, depth-tested and written
    // so the soldiers sort against them too.
    if(dynamic&&dynamic.length){
      let b=S.buf.dynamic;if(!b){b=gl.createBuffer();S.buf.dynamic=b}
      gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,dynamic,gl.STREAM_DRAW);
      const pr=S.prog.mesh;useProgram(gl,pr);setCamera(gl,pr,r);
      bindAttrib(gl,pr,'aPos',b,3,24,0);bindAttrib(gl,pr,'aCol',b,3,24,12);
      gl.drawArrays(gl.TRIANGLES,0,dynamic.length/6);
    }
    drawCardSets(gl,r,soldiers,'front','opaque');
    gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);
    drawMesh(gl,r,'castleFront');gl.disable(gl.POLYGON_OFFSET_FILL);drawMesh(gl,r,'castleFrontLines',gl.LINES);
    drawCardSets(gl,r,soldiers,'front','fade');
  }

  // ---------- soldiers: depth-tested billboards + invisible capsule colliders ----------
  // While a 3D frame is being drawn, drawSoldierFigure() calls (gate guards, wall/palisade patrols,
  // tower archers, training knights, cutaway occupants) are collected instead of painted. Each one is
  // rendered as a billboard in the front pass, depth-tested against the whole scene, and registers a
  // vertical capsule collider in world units for picking and future combat queries.
  // Civilians (villagers, workers, sailors, shipwrights) share the same path through figure():
  // each look and animation phase is painted once into a tile, then every figure is a 6-vertex
  // depth-tested card, so a hull, a sail or a wall in front of it hides it.
  const SOLDIER_TILE=64,SOLDIER_SR=4,SOLDIER_FEET=.75;           // sprite px, sprite view scale, feet row
  // 4096^2 = 4096 tiles (64x64): in the CAMPAL melee 740-850 poses are live and a 2048^2 atlas (1024)
  // evicted and repainted ~3-8 per frame even with the camera still; 4096: none, +24% drawn frames
  // still (03/12, user OK for the memory: ~64 MB canvas, ~85 MB GPU with mips). Capped by the GPU's
  // MAX_TEXTURE_SIZE (WebGL2 guarantees only 2048) when the atlas is created.
  const SOLDIER_SIZE_U=SOLDIER_TILE/(U*SOLDIER_SR);               // 1.333U card
  const CAPSULE={r:.12,below:.11,above:.38};                       // figure body + head around the feet point
  // Combat soldiers (card.hires) stand on wide span-2 cards: in a 64 px tile they were painted at
  // SOLDIER_SR/2, half a civilian's resolution, and sharp only up to view scale x dpr 2. They have
  // their own atlas of 128 px tiles painted at SOLDIER_SR: the same card, sharp up to 4 (user OK
  // 09/12, "4 ok"). 8192x4096 = 2048 tiles, ~2.4x the 740-850 poses live in the CAMPAL melee, as a
  // texture only (~171 MB GPU with mips): each tile is painted in a small staging strip and sent to
  // the GPU, with no 128 MB CPU copy. Below MAX_TEXTURE_SIZE 8192 the soldiers stay in the 64 px atlas.
  const HI_TILE=128,HI_W=8192,HI_H=4096,HI_STAGE=16;
  // (b) With the camera still, between view scale x dpr 4 and 8 the soldiers take a third atlas of
  // 256 px tiles painted at view scale 8 (card hires 2; user OK 09/12, "Sì, costruisci (b)"):
  // 8192x8192 = 1024 tiles, two mip levels only (it is drawn at 0.5-1 texel per pixel), ~335 MB of
  // GPU (user OK for up to ~341 MB). 512 tiles were too few: ~500 live at rest at scale 4 in the CAMPAL
  // melee, 1962 evictions and 6 resets in 25 s. Beyond 8 the 2D zoom pages stay (a 512 px tier would
  // need far more memory).
  const HI2_TILE=256,HI2_W=8192,HI2_H=8192,HI2_MIPS=1;
  // map: key -> {uv,slot,used}. Slots of tiles unused for a while are reused when an atlas is full;
  // only the tiles painted since the last frame are sent to the GPU (tiles), not the whole atlas.
  const makeAtlas=(tile,tex,staged,sw=0,sh=0,mips=Math.log2(tile))=>({tile,tex,staged,sw,sh,mips,w:0,h:0,cols:0,rows:0,canvas:null,g:null,map:new Map(),next:0,free:[],frame:0,dirty:false,full:true,tiles:[],heraldry:null,resets:0,painted:0,evicted:0});
  const soldierAtlas=makeAtlas(SOLDIER_TILE,'soldierAtlas',false),hiAtlas=makeAtlas(HI_TILE,'soldierAtlasHi',true,HI_W,HI_H),
    hi2Atlas=makeAtlas(HI2_TILE,'soldierAtlasHi2',true,HI2_W,HI2_H,HI2_MIPS),ATLASES=[soldierAtlas,hiAtlas,hi2Atlas];
  let maxTex=null;
  // tier 1: the 128 px atlas; tier 2: the 256 px one (needs tier 1 too).
  function hiAvailable(tier=1){
    // Read again until valid: a read while the context is not ready (null) must not switch the
    // 128/256 px atlases off for the whole session.
    if(!maxTex&&S.gl)maxTex=Number(S.gl.getParameter(S.gl.MAX_TEXTURE_SIZE))||0;
    return hiAllowed&&maxTex>=HI_W&&(tier!==2||(hi2Allowed&&maxTex>=HI2_W));
  }
  const atlasFor=hires=>hires===2&&hiAvailable(2)?hi2Atlas:hires&&hiAvailable(1)?hiAtlas:soldierAtlas;
  // Benchmark switches (atlasStats, _setHiresForTest, _setHires2ForTest): false keeps the combat
  // cards in the 64 px atlas / without the 256 px tier.
  let hiAllowed=true,hi2Allowed=true;
  const atlasCapacity=A=>A.w?A.cols*A.rows:Math.floor(4096/A.tile)**2;
  function clearAtlas(A){A.map.clear();A.next=0;A.free=[];A.full=true;A.tiles=[];A.dirty=false}
  function takeSlot(A){
    const cap=atlasCapacity(A);
    if(A.next<cap)return A.next++;
    if(!A.free.length){
      // Evict what has not been drawn in the last second or so (or, failing that, the older half).
      const list=[...A.map.entries()].sort((a,b)=>a[1].used-b[1].used),old=list.filter(([,e])=>e.used<A.frame-60);
      for(const [k,e] of (old.length?old:list.slice(0,list.length>>1))){A.map.delete(k);A.free.push(e.slot);A.evicted++}
      if(!old.length)A.resets++;
    }
    return A.free.pop();
  }
  // tileCanvas(A): the canvas a tile of A is painted on. The staged (128 and 256 px) atlases paint on an
  // OffscreenCanvas when perfSwitch.tileImage is on: the canvas a tile worker has, so a tile painted here
  // and one painted there are the same to the pixel (WORKERS-W1).
  const tileImageOn=A=>!!A.staged&&perfSwitch.tileImage&&typeof OffscreenCanvas==='function';
  function tileCanvas(A,w,h){
    if(tileImageOn(A))return new OffscreenCanvas(w,h);
    const c=document.createElement('canvas');c.width=w;c.height=h;return c;
  }
  function createAtlas(A){
    if(A.staged){A.w=A.sw;A.h=A.sh}
    else A.w=A.h=Math.min(4096,Number(S.gl?.getParameter(S.gl.MAX_TEXTURE_SIZE))||2048);
    A.cols=Math.floor(A.w/A.tile);A.rows=Math.floor(A.h/A.tile);
    A.canvas=tileCanvas(A,A.staged?A.tile*HI_STAGE:A.w,A.staged?A.tile:A.h);A.paths=tileImageOn(A);
    A.g=A.canvas.getContext('2d',{willReadFrequently:true});
  }
  // span > 1: a wider card (vehicles) painted at SOLDIER_SR/span into the same 64px tile.
  // One tile painted into g at (px, py), T px wide: the figure painters see the view scale of this tile
  // size and span and a projection reduced to the feet point; clip keeps the paint inside the slot.
  // Shared by the atlases and the tile worker (src/figure-tile-worker.js does the same steps).
  // paths: the kingdom's arms as Canvas paths (ConquerHeraldryShapes.paintArms, the worker's way) instead
  // of the SVG image, for this tile only (perfSwitch.tileImage, the staged atlases).
  const pathArms=(g,x,y,w,h)=>{window.ConquerHeraldryShapes.paintArms(g,x,y,w,h,State.heraldry);return true};
  function paintTileAt(g,px,py,T,span,paint,clip,paths=false){
    const keepView=State.view,keepW2s=w2s,H=paths&&window.ConquerHeraldryShapes?.paintArms?window.__conquerHeraldryCanvas:null,keepArms=H?.paint;
    State.view={...keepView,scale:SOLDIER_SR*(T/SOLDIER_TILE)/(span>0?span:1)};
    w2s=()=>({x:px+T/2,y:py+T*SOLDIER_FEET});      // figure painters project only the feet
    if(H)H.paint=pathArms;
    if(clip){g.save();g.beginPath();g.rect(px,py,T,T);g.clip()}
    try{withRenderContext(g,()=>paint(g,px,py))}
    catch(e){console.error(e)}
    finally{State.view=keepView;w2s=keepW2s;if(H)H.paint=keepArms;if(clip)g.restore()}
  }
  function atlasTile(key,paint,span=1,A=soldierAtlas){
    const hit=A.map.get(key);if(hit){hit.used=A.frame;return hit.uv}
    if(!A.canvas)createAtlas(A);
    if(A.staged&&A.tiles.length>=HI_STAGE)uploadAtlas(S.gl,A);   // staging strip full: send it first
    const T=A.tile,i=takeSlot(A),x=(i%A.cols)*T,y=Math.floor(i/A.cols)*T;
    // The 64 px atlas is painted in place; a 128 px tile in the staging strip (clipped to its slot).
    const px=A.staged?A.tiles.length*T:x,py=A.staged?0:y;
    const g=A.g;g.clearRect(px,py,T,T);   // CPU canvas: tile readback is cheap
    const t0=performance.now();
    paintTileAt(g,px,py,T,span,paint,A.staged,A.paths);
    A.paintMs=(A.paintMs||0)+performance.now()-t0;
    const uv=[x/A.w,y/A.h,(x+T)/A.w,(y+T)/A.h];
    A.map.set(key,{uv,slot:i,used:A.frame});A.tiles.push([x,y,px,py]);
    A.dirty=true;A.painted++;return uv;
  }
  // 64 px atlas -> GPU: the whole canvas the first time (or after a clear), then tile by tile.
  // Tried (04/12): a GPU-accelerated atlas canvas copied straight into the texture (sub-rectangle
  // texSubImage2D, no getImageData). Main-thread upload time fell 10x, but Chrome then rasterized the
  // figure paths in the GPU process, in the same queue as this WebGL frame: CAMPAL rotation 21.7 vs
  // 25.5 drawn FPS, 17.7 vs 22.3 at rest right after (3 alternated runs). The CPU canvas stays.
  // Mip levels: each new tile brings its own levels down to 1 px (box filter on premultiplied colour,
  // the same as generateMipmap), so an atlas is never re-filtered whole on a tile upload.
  // TEXTURE_MAX_LEVEL keeps sampling to the levels where a tile is still at least one texel.
  // The 128 px atlas has immutable storage (those levels only) and always goes tile by tile.
  const ATLAS_MIP_LEVELS=Math.log2(SOLDIER_TILE);
  const mipScratch=new Map();
  function uploadTileMips(gl,x,y,data,T=SOLDIER_TILE,levels=Math.log2(T)){
    let sc=mipScratch.get(T);if(!sc){sc=[new Float32Array(T*T*4),new Float32Array(T*T),new Uint8Array(T*T)];mipScratch.set(T,sc)}
    let n=T,src=sc[0];const half=sc[1],out=sc[2];
    for(let i=0;i<n*n*4;i+=4){const a=data[i+3]/255;src[i]=data[i]*a;src[i+1]=data[i+1]*a;src[i+2]=data[i+2]*a;src[i+3]=data[i+3]}
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    for(let lv=1;lv<=levels;lv++){
      const m=n>>1;
      for(let j=0;j<m;j++)for(let i=0;i<m;i++){const o=(j*m+i)*4,a=(2*j*n+2*i)*4,b=a+n*4;
        for(let k=0;k<4;k++){const v=(src[a+k]+src[a+4+k]+src[b+k]+src[b+4+k])*.25;half[o+k]=v;out[o+k]=v+.5}}
      gl.texSubImage2D(gl.TEXTURE_2D,lv,x>>lv,y>>lv,m,m,gl.RGBA,gl.UNSIGNED_BYTE,out.subarray(0,m*m*4));
      src.set(half.subarray(0,m*m*4));n=m;
    }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  }
  // The mip levels of the tiles just sent (staged atlases): each level blitted from the one above,
  // LINEAR at exactly 2:1, i.e. the 2x2 box average of premultiplied texels (as uploadTileMips).
  // World 3D draws to the default framebuffer: it is bound back afterwards (no state query).
  function gpuTileMips(gl,A,tiles=A.tiles){
    if(!A.mips||!tiles.length)return;
    const fb=S.mipFb||(S.mipFb=[gl.createFramebuffer(),gl.createFramebuffer()]),tex=S.tex[A.tex];
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb[0]);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb[1]);
    for(let lv=1;lv<=A.mips;lv++){
      gl.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,lv-1);
      gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,lv);
      const s=A.tile>>(lv-1);
      for(const [x,y] of tiles){const sx=x>>(lv-1),sy=y>>(lv-1);gl.blitFramebuffer(sx,sy,sx+s,sy+s,sx>>1,sy>>1,(sx+s)>>1,(sy+s)>>1,gl.COLOR_BUFFER_BIT,gl.LINEAR)}
    }
    gl.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,null,0);
    gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,null,0);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);   // the only framebuffers this module binds
  }
  // The texture of a staged atlas (immutable storage, its own mip levels), made once.
  function stagedTexture(gl,A){
    if(S.tex[A.tex])return S.tex[A.tex];
    const t=gl.createTexture();S.tex[A.tex]=t;gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texStorage2D(gl.TEXTURE_2D,A.mips+1,gl.RGBA8,A.w,A.h);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,A.mips);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    if(S.aniso)gl.texParameterf(gl.TEXTURE_2D,S.aniso.TEXTURE_MAX_ANISOTROPY_EXT,8);
    return t;
  }
  function uploadAtlas(gl,A=soldierAtlas){
    if(!A.dirty)return;
    const t0=performance.now(),p=perf(),T=A.tile;
    if(A.staged){
      stagedTexture(gl,A);
      // One readback for the whole strip (one raster of its pending paths), each tile sent from it
      // with UNPACK_ROW_LENGTH; the mip levels are made on the GPU (gpuTileMips), with no JS loop.
      gl.bindTexture(gl.TEXTURE_2D,S.tex[A.tex]);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
      const n=A.tiles.length,strip=A.g.getImageData(0,0,n*T,T).data;
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH,n*T);
      for(const [x,y,px] of A.tiles){gl.pixelStorei(gl.UNPACK_SKIP_PIXELS,px);gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,T,T,gl.RGBA,gl.UNSIGNED_BYTE,strip)}
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS,0);gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0);
      gpuTileMips(gl,A);
      p.figureHiTilesUploaded=(p.figureHiTilesUploaded||0)+n;
    }else if(A.full||!S.tex[A.tex]||A.tiles.length>60){
      uploadTexture(gl,A.tex,A.canvas);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,ATLAS_MIP_LEVELS);
      p.figureAtlasFullUploads=(p.figureAtlasFullUploads||0)+1;
      perf().figureTilesUploaded=A.tiles.length;
    }else{
      const g=A.g;
      gl.bindTexture(gl.TEXTURE_2D,S.tex[A.tex]);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
      for(const [x,y] of A.tiles){const d=g.getImageData(x,y,T,T);gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,T,T,gl.RGBA,gl.UNSIGNED_BYTE,d.data);uploadTileMips(gl,x,y,d.data,T)}
      perf().figureTilesUploaded=A.tiles.length;
    }
    const ms=performance.now()-t0;
    p.figureAtlasUploadMsTotal=(p.figureAtlasUploadMsTotal||0)+ms;A.uploadMs=(A.uploadMs||0)+ms;
    A.dirty=false;A.full=false;A.tiles=[];
  }
  // ---------- WORKERS-W1: soldier pose tiles painted in a worker ----------
  // A pose a figure is missing while it can keep its last card (stand-in), or one prewarmed for later, is
  // painted by src/figure-tile-worker.js with the game's own painters, off this thread (W0: 0.12-0.56 ms a
  // tile there, 0.8-2.25 here between paint and readback). The pixels come back transferred and go
  // straight into the atlas texture (texSubImage2D, then the tile's mip levels on the GPU, as the staging
  // strip does); the atlas slot is taken on arrival, so an eviction in between cannot give it away. Only
  // the staged atlases (128 and 256 px), painted on an OffscreenCanvas with the arms as paths
  // (perfSwitch.tileImage): the same pixels as a tile painted here. The 64 px atlas is sometimes sent
  // whole from its own canvas, which never holds the worker's tiles: it stays on this thread.
  // Still painted here, within the frame budget: figures with no card at all (the dying among them),
  // so the first scene too. epoch: what the worker paints with (arms, kingdom helmet and shield,
  // policies) is sent again when it changes; tiles painted with the old one are dropped.
  // TW_MAX_PENDING: poses in flight at most; past it a figure keeps its card and asks again next frame
  // (no paint here, no queue of poses that may be stale by the time the worker reaches them).
  const TW_CHUNK=12,TW_RING=4096,TW_MAX_PENDING=256;
  const tw={worker:null,state:'off',epoch:0,env:'',mode:null,queue:[],pending:new Map(),frame:0,errors:0,waiters:[],
    stats:null};
  function twResetStats(){tw.stats={requested:0,arrived:0,dropped:0,busy:0,batches:0,uploadMs:0,maxPending:0,delayFrames:[],delayMs:[]}}
  twResetStats();
  const pageValue=n=>{try{return(0,eval)(n)}catch{return undefined}};   // page constants and helpers (const/function)
  function workerEnv(){
    const returns={};for(const n of ['unitHelmet','unitShield']){const f=pageValue(n);if(typeof f==='function')returns[n]=f()}
    const state={heraldry:State.heraldry||null,policies:State.policies||null,clock:{...State.clock},seed:State.seed,biome:State.biome,view:{...State.view}};
    return{returns,state,sig:JSON.stringify([state.heraldry,state.policies,returns,state.seed,state.biome])};
  }
  // The init message of the worker: the page's painter scripts at their ?v=, its constants, the source
  // of its pure helpers, the current env (qa/perf/tile-worker-probe.cjs starts a worker with it too).
  function tileWorkerInit(){
    const src=name=>[...document.scripts].map(s=>s.src).find(s=>s.includes('/src/'+name+'?')||s.endsWith('/src/'+name));
    const scripts=['settlement-util.js','settlement-wardrobe.js','heraldry-symbols.js','heraldry-shapes.js','settlement-population-figures.js','settlement-combat-appearance.js','settlement-combat-anim.js'].map(src);
    if(!scripts.every(Boolean)||!SCRIPT_URL)return null;
    // WORKERS-W2: the knights' painters (horse, the eight views, the rider), when the page has them.
    const riders=['settlement-animals.js','assets/mounted-views.js','settlement-mounted2d.js'].map(src),knights=riders.every(Boolean);
    if(knights)scripts.push(...riders);
    const values={devicePixelRatio:window.devicePixelRatio};
    for(const n of ['U','VILLAGER_SKIN','HAIR_COLORS','REIGN_COLOR_1','REIGN_COLOR_2','REIGN_COLOR_1_DARK','REIGN_COLOR_2_DARK']){const v=pageValue(n);if(v!==undefined)values[n]=v}
    const fns={};for(const n of ['peasantHash','biomeHash','villagerHair','hashString']){const f=pageValue(n);if(typeof f==='function')fns[n]=f.toString()}
    const env=workerEnv();
    return{url:new URL('figure-tile-worker.js?v=wk2',SCRIPT_URL).href,env:env.sig,knights,
      message:{type:'init',scripts,values,fns,returns:env.returns,state:env.state,spec:{SOLDIER_SR,SOLDIER_TILE,SOLDIER_FEET}}};
  }
  function failTileWorker(reason){
    if(tw.state==='failed')return;
    console.warn('World 3D: tile worker off for this session, poses painted on the main thread:',reason);
    try{tw.worker?.terminate()}catch{}
    tw.worker=null;tw.state='failed';tw.queue=[];tw.pending.clear();tw.epoch++;twIdle();
  }
  function startTileWorker(){
    if(tw.state!=='off')return;
    const init=typeof Worker==='function'&&typeof OffscreenCanvas==='function'?tileWorkerInit():null;
    if(!init){tw.state='failed';return}
    try{tw.worker=new Worker(init.url)}catch(e){tw.state='failed';console.warn('World 3D: no tile worker',e);return}
    tw.state='starting';tw.env=init.env;tw.knights=init.knights;
    tw.worker.onmessage=onTileWorker;
    tw.worker.onerror=e=>{e.preventDefault?.();failTileWorker(e.message||'worker error')};
    tw.worker.postMessage(init.message);
  }
  // Pending poses dropped (switch off, atlases reset): what arrives later from the worker is ignored.
  function resetTileWorker(){tw.queue=[];tw.pending.clear();tw.epoch++;twIdle()}
  function twIdle(){if(tw.pending.size)return;const w=tw.waiters;tw.waiters=[];for(const f of w)f()}
  // key (without the atlas prefix) painted by the worker for the atlas of hires; true: it will arrive
  // (or is there). false: the caller paints it as before.
  function paintLater(key,job,span=2,hires=1){
    if(!perfSwitch.tileWorker||!job||tw.state==='failed'||!S.gl||!enabled)return false;
    const A=atlasFor(hires);if(!tileImageOn(A))return false;
    const k='civ|'+key,pk=A.tex+'|'+k;
    if(A.map.has(k)||tw.pending.has(pk))return true;
    if(tw.state==='off')startTileWorker();
    if(tw.state==='failed'||(job.kind==='knight'&&!tw.knights))return false;
    if(tw.pending.size>=TW_MAX_PENDING){tw.stats.busy++;return true}
    tw.pending.set(pk,{A,frame:tw.frame,t:performance.now()});
    tw.queue.push({pk,key:k,T:A.tile,span,clip:true,job});
    tw.stats.requested++;if(tw.pending.size>tw.stats.maxPending)tw.stats.maxPending=tw.pending.size;
    return true;
  }
  // Sends the poses asked for this frame, in chunks (the first ones come back sooner).
  function flushTileWorker(){
    if(tw.state!=='ready'||!tw.queue.length)return;
    const env=workerEnv();
    if(env.sig!==tw.env){
      // Arms, helmet, shield or policies changed: poses in flight were painted with the old ones.
      tw.env=env.sig;tw.epoch++;
      const now=new Set(tw.queue.map(q=>q.pk));for(const pk of [...tw.pending.keys()])if(!now.has(pk))tw.pending.delete(pk);
      tw.worker.postMessage({type:'state',returns:env.returns,state:env.state});
    }
    const clock={...State.clock};
    for(let i=0;i<tw.queue.length;i+=TW_CHUNK){
      const msg={type:'paint',epoch:tw.epoch,clock,tiles:tw.queue.slice(i,i+TW_CHUNK)};
      if(perfSwitch.tileWorkerLocal)setTimeout(()=>onTileWorker({data:paintHere(msg)}),0);else tw.worker.postMessage(msg);
      tw.stats.batches++;
    }
    tw.queue=[];
  }
  // perfSwitch.tileWorkerLocal (tests only): the batch painted on this thread, as the atlas paints a tile,
  // and received through the same path (slot on arrival, direct upload): the picture then differs from
  // the worker's only if the worker paints other pixels.
  // A job as the page paints it: a foot soldier (drawFigure) or a knight (ConquerMounted2D.drawView, kind 'knight').
  const jobPaint=j=>j.kind==='knight'
    ?g=>{const s=w2s({x:0,y:0},0);window.ConquerMounted2D.drawView(g,s.x,s.y,Math.max(1.5,State.view.scale*j.sizeU),{...j.o,paint:j.o.paint?window.__conquerHeraldryCanvas?.paint:null})}
    :()=>window.ConquerCombatAnim.drawFigure({x:0,y:0},0,j.type,'COMBAT_TILE',0,j.livery,j.pose,j.view,true);
  function paintHere(msg){
    const tiles=msg.tiles.map(t=>{const c=new OffscreenCanvas(t.T,t.T),g=c.getContext('2d',{willReadFrequently:true});
      paintTileAt(g,0,0,t.T,t.span,jobPaint(t.job),t.clip,true);
      return{pk:t.pk,key:t.key,T:t.T,data:g.getImageData(0,0,t.T,t.T).data.buffer}});
    return{type:'painted',epoch:msg.epoch,tiles};
  }
  const ring=(a,v)=>{a.push(v);if(a.length>TW_RING)a.splice(0,a.length-TW_RING)};
  function onTileWorker(e){
    const m=e.data;
    if(m.type==='ready'){tw.state='ready';flushTileWorker();return}
    if(m.type==='error'){
      if(tw.state==='starting')return failTileWorker(m.message);
      // A batch failed: its poses are asked again (here, past the worker) when a figure needs them.
      tw.errors++;for(const pk of m.keys||[])tw.pending.delete(pk);twIdle();
      if(tw.errors>8)failTileWorker(m.message);else console.warn('World 3D: tile worker batch failed',m.message);
      return;
    }
    if(m.type!=='painted')return;
    const gl=S.gl,t0=performance.now(),sent=new Map();
    for(const t of m.tiles){
      const req=m.epoch===tw.epoch?tw.pending.get(t.pk):null;
      if(!req){tw.stats.dropped++;continue}
      tw.pending.delete(t.pk);
      const A=req.A;
      if(!gl||!enabled||A.map.has(t.key)||!tileImageOn(A)||A.tile!==t.T){tw.stats.dropped++;continue}
      if(!A.canvas)createAtlas(A);   // drawCardSets draws an atlas once it has a canvas
      const T=A.tile,i=takeSlot(A),x=(i%A.cols)*T,y=Math.floor(i/A.cols)*T;
      gl.bindTexture(gl.TEXTURE_2D,stagedTexture(gl,A));gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
      gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,T,T,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(t.data));
      A.map.set(t.key,{uv:[x/A.w,y/A.h,(x+T)/A.w,(y+T)/A.h],slot:i,used:A.frame});
      A.painted++;A.workerPainted=(A.workerPainted||0)+1;
      let list=sent.get(A);if(!list)sent.set(A,list=[]);list.push([x,y]);
      tw.stats.arrived++;ring(tw.stats.delayFrames,tw.frame-req.frame);ring(tw.stats.delayMs,performance.now()-req.t);
    }
    for(const [A,list] of sent)gpuTileMips(gl,A,list);
    if(sent.size){
      const ms=performance.now()-t0;tw.stats.uploadMs+=ms;
      const p=perf();p.figureWorkerTilesUploaded=(p.figureWorkerTilesUploaded||0)+[...sent.values()].reduce((n,l)=>n+l.length,0);
      p.figureAtlasUploadMsTotal=(p.figureAtlasUploadMsTotal||0)+ms;
      // The figures that stood in switch to their new cards at the next draw. Paused, that draw is asked
      // for here; running, the loop draws anyway (a request would lift its adaptive cadence).
      if(!(State.clock?.speed>0)&&typeof requestSceneDraw==='function')requestSceneDraw();
    }
    twIdle();
  }
  // Once per buildSoldiers: a change of perfSwitch.tileImage repaints the staged atlases on the other
  // canvas; tileWorker off drops what is pending; the poses asked for are sent.
  function syncTileWorker(){
    const mode=!!perfSwitch.tileImage;
    if(tw.mode!==mode){if(tw.mode!==null)for(const A of [hiAtlas,hi2Atlas]){clearAtlas(A);A.canvas=null;A.g=null}tw.mode=mode;resetTileWorker()}
    if(!perfSwitch.tileWorker&&(tw.queue.length||tw.pending.size))resetTileWorker();
    flushTileWorker();
  }
  function tileWorkerStats(reset=false){
    const q=(a,f)=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y);return+s[Math.min(s.length-1,Math.floor(f*s.length))].toFixed(1)};
    const st=tw.stats,out={state:tw.state,on:!!perfSwitch.tileWorker,requested:st.requested,arrived:st.arrived,dropped:st.dropped,batches:st.batches,
      pending:tw.pending.size,queued:tw.queue.length,maxPending:st.maxPending,busy:st.busy,errors:tw.errors,uploadMs:+st.uploadMs.toFixed(1),
      delayFrames:{p50:q(st.delayFrames,.5),p90:q(st.delayFrames,.9),max:q(st.delayFrames,1),mean:st.delayFrames.length?+(st.delayFrames.reduce((a,b)=>a+b,0)/st.delayFrames.length).toFixed(2):null},
      delayMs:{p50:q(st.delayMs,.5),p90:q(st.delayMs,.9),max:q(st.delayMs,1)}};
    if(reset)twResetStats();
    return out;
  }
  // Resolves when no pose is pending in the worker (or after timeout ms): tests read the picture after it.
  function tileWorkerIdle(timeout=15000){
    flushTileWorker();
    return new Promise(res=>{
      const done=()=>{clearTimeout(timer);res(tileWorkerStats())};
      const timer=setTimeout(()=>{tw.waiters=tw.waiters.filter(f=>f!==done);res(tileWorkerStats())},timeout);
      if(!tw.pending.size)done();else tw.waiters.push(done);
    });
  }
  // A civilian figure at feet p, z above the ground. key: everything that changes the picture
  // (look, pose, animation phase bucket, facing); paint() draws it with the figure painters, which
  // only project the feet point. Returns false outside a 3D frame (the caller paints in 2D).
  // mirror: the picture faces left (paint() always draws it facing right; the card flips it).
  // card (optional): {span, ox, hires} — span scales the card (FIGURE_CARD_U*span wide, painted at
  // SOLDIER_SR/span, so the key must include it); ox shifts the card sideways on screen by
  // ox card widths, for pictures whose feet point is not their middle (a wagon and its team);
  // hires: the tile comes from the 128 px atlas (combat soldiers, see HI_TILE); fade < 1: the card is
  // see-through (a soldier fading out after his fall), drawn after the others without depth writes;
  // collide: false registers no collider (the dying). capsule.off (world units) moves a horizontal
  // capsule off the feet point (a body lying to one side of them). roll (radians, + = clockwise on
  // screen, as ctx.rotate): the picture turns about its feet (the card's ox, oy point), and without a
  // capsule of its own the person capsule turns with it (rolledCapsule): a soldier falling.
  let figuresOn=true;   // benchmark switch: false paints civilians in 2D as before
  // Unit world direction that the current view shows pointing right on screen (times facing):
  // the body axis of a side-on animal that has no heading of its own.
  function screenAxis(facing=1){
    const o=w2sRaw({x:0,y:0},0),px=w2sRaw({x:1,y:0},0),py=w2sRaw({x:0,y:1},0);
    const ax=px.x-o.x,ay=px.y-o.y,bx=py.x-o.x,by=py.y-o.y,det=ax*by-bx*ay||1;
    const x=by/det,y=-ay/det,l=Math.hypot(x,y)||1,f=facing<0?-1:1;
    return{x:x/l*f,y:y/l*f};
  }
  // card.capsule (optional): {axis:{x,y} half-length vector, z, r, kind} — a horizontal capsule
  // (animals); without it the figure stands in the vertical person capsule.
  function figure(p,z,key,paint,id=key,mirror=false,card=null){
    if(!collecting||!figuresOn)return false;
    const ground=Number.isFinite(structureProjectionGroundZ)?structureProjectionGroundZ:terrainElevation(p);
    const span=card&&card.span>0?card.span:1,ox=card&&Number.isFinite(card.ox)?card.ox:0,oy=card&&Number.isFinite(card.oy)?card.oy:0;
    collecting.push({p:{x:p.x,y:p.y},z:z+ground,key:'civ|'+key,paint,id,type:card?.type||'civilian',person:!!card?.person,flash:Number(card?.flash)||0,mirror:!!mirror,span,ox,oy,hires:card?.hires===2?2:!!card?.hires,capsule:card?.capsule||null,top:card?.top??null,livery:card?.livery||null,
      fade:Number.isFinite(card?.fade)?Math.max(0,Math.min(1,card.fade)):1,collide:card?.collide!==false,roll:Number(card?.roll)||0});
    return true;
  }
  // Prepare poses ahead ([{key,paint,span,hires}]): painted in idle time, a few at a time, so a phase
  // change later finds its tile ready instead of painting it inside a frame. Never evicts for this.
  // span and hires as in figure(): before 09/12 a prewarmed combat tile (span 2) was painted at
  // span 1, twice the size of its card (rarely seen: the melee leaves almost no idle time).
  const prewarmQueue=[],prewarmKeys=new Set();let prewarmScheduled=false;
  const PREWARM_SLICE=8;
  function prewarmFigures(poses){
    // Pending work is keyed by pose and tier: the same pose may wait for the 128 and the 256 px atlas.
    const pk=d=>d.key+'@'+(d.hires||0);
    for(const d of poses||[])if(d&&d.key&&d.paint&&!atlasFor(d.hires).map.has('civ|'+d.key)&&!prewarmKeys.has(pk(d))){
      if(d.job&&paintLater(d.key,d.job,d.span||1,d.hires))continue;   // WORKERS-W1: painted by the tile worker
      prewarmQueue.push(d);prewarmKeys.add(pk(d));
    }
    if(prewarmScheduled||!prewarmQueue.length)return;
    prewarmScheduled=true;
    const idle=window.requestIdleCallback||(f=>setTimeout(()=>f({timeRemaining:()=>8}),50));
    // Canvas 2D rasterizes lazily: the poses painted here would be rasterized by the next frame's
    // uploadAtlas (getImageData). A few per idle slice, then uploaded here, so the raster and the
    // upload happen in idle time too.
    const run=deadline=>{
      let n=0;const room=A=>A.next<atlasCapacity(A);   // prewarm never evicts
      while(prewarmQueue.length&&n<PREWARM_SLICE&&deadline.timeRemaining()>2){
        const d=prewarmQueue.shift(),A=atlasFor(d.hires);prewarmKeys.delete(d.key+'@'+(d.hires||0));
        if(room(A)&&!A.map.has('civ|'+d.key)){atlasTile('civ|'+d.key,d.paint,d.span||1,A);n++}
      }
      if(n&&S.gl&&enabled)try{for(const A of ATLASES)uploadAtlas(S.gl,A)}catch(err){console.warn('World 3D: idle atlas upload failed',err)}
      if(prewarmQueue.length&&ATLASES.some(room))idle(run);else{prewarmQueue.length=0;prewarmKeys.clear();prewarmScheduled=false}
    };
    idle(run);
  }
  let collecting=null,colliders=[];
  const overlayColliders=[];
  function registerPerson(p,z,id,type){
    if(!collecting)return;
    const height=z+terrainElevation(p);
    overlayColliders.push({id,type,x:p.x,y:p.y,z0:height-CAPSULE.below,z1:height+CAPSULE.above,r:CAPSULE.r});
  }
  if(typeof drawSoldierFigure==='function'){
    const original=drawSoldierFigure;
    drawSoldierFigure=function(p,z,type,id,phase=0,livery=null,facing=null){
      if(!collecting)return original.apply(this,arguments);
      const ground=Number.isFinite(structureProjectionGroundZ)?structureProjectionGroundZ:terrainElevation(p);
      // The view (FOOT-VIEWS) is the camera's: one tile per view, never mirrored.
      const view=typeof footViewOf==='function'?footViewOf(p,facing):'S';
      collecting.push({p:{x:p.x,y:p.y},z:z+ground,type,id,phase,livery,view});
      return true;
    };
  }
  function soldierTile(type,phase,livery,view='S'){
    // Only the knight's sword swings with phase; everything else is a single pose.
    const isDot=window.ConquerLOD?.militaryTier()==='dot';
    const bucket=!isDot&&type==='knight'?Math.floor((((phase%1)+1)%1)*8):0;
    const key=(isDot?'dot|':'figure|')+type+'|'+bucket+'|'+(livery?JSON.stringify(livery):'realm')+(isDot||view==='S'?'':'|'+view);
    return atlasTile(key,isDot?(g,x,y)=>{
      // The same sprite/billboard and depth-tested capsule stay in place, but
      // the distant soldier is a single colored point instead of a figure.
      const cy=y+SOLDIER_TILE*.54,r=SOLDIER_TILE*.34;
      g.fillStyle=window.ConquerLOD.militaryColor(type,livery);
      g.strokeStyle='#28302a';g.lineWidth=4;
      g.beginPath();g.arc(x+SOLDIER_TILE/2,cy,r,0,Math.PI*2);g.fill();g.stroke();
    }:()=>drawSoldierFigureUnmasked({x:0,y:0},0,type,'FIG_ATLAS',bucket/8,livery,false,view||'S'));
  }
  // Capsules (world units, relative to the feet point): people stand in a vertical one; an animal
  // lies in a horizontal one along its heading (capsule.axis = half-length vector, z = axis height,
  // r = radius). The capsule gives the card its per-pixel depth (SRC.card) and the picking collider.
  const PERSON_CAPSULE={seg0:[0,0,CAPSULE.r],seg1:[0,0,CAPSULE.above],r:CAPSULE.r};
  // A person card rolled about its feet (card.roll): the capsule turns with the picture toward the side
  // the head goes on screen, keeping its length on screen (a world unit along the screen axis shows
  // longer than one upright); its axis never sinks below the lying body's (.07, lyingCapsule in
  // settlement-combat-anim.js), which takes over once the soldier is down.
  function rolledCapsule(roll){
    const a=screenAxis(roll>0?1:-1),o=w2sRaw({x:0,y:0},0),h=w2sRaw({x:a.x,y:a.y},0),v=w2sRaw({x:0,y:0},1);
    const k=Math.hypot(v.x-o.x,v.y-o.y)/(Math.hypot(h.x-o.x,h.y-o.y)||1),sn=Math.abs(Math.sin(roll)),cs=Math.cos(roll);
    const at=z=>[a.x*k*z*sn,a.y*k*z*sn,Math.max(.07,z*cs)];
    return{seg0:at(CAPSULE.r),seg1:at(CAPSULE.above),r:CAPSULE.r};
  }
  function cardCapsule(s){
    const c=s.capsule;if(!c)return s.roll?rolledCapsule(s.roll):PERSON_CAPSULE;
    const ax=c.axis?.x||0,ay=c.axis?.y||0,z=c.z||0,ox=c.off?.x||0,oy=c.off?.y||0;
    return{seg0:[ox-ax,oy-ay,z],seg1:[ox+ax,oy+ay,z],r:c.r||.1};
  }
  const CARD_FLOATS=17;
  // ---- Top view (TOP-VIEW-261209): plan view shows units from above ------------------------------
  // In plan view the upright cards would show people side on. Military and civil units become a small
  // circle, the helmet (steel, livery rim) or the bare head (hair, cloth rim), centred on the feet
  // point; a mounted unit is a stylised horse seen from above, turned along its heading, with the
  // rider's circle on its back. Animals and vehicles keep their cards. The tile covers only the
  // figure (TOP_PERSON_U), so it stays sharper than the screen up to the deepest zoom.
  const TOP_PERSON_U=.4,TOP_DIRS=16;
  const TOP_STEEL='#8a9196',TOP_STEEL_HI='#c3c9cc',TOP_HAIR='#5a3f2a',TOP_CLOTH='#d8c7a3',TOP_EDGE='#26221e';
  function topRim(livery,id){
    if(livery?.main)return livery.main;
    if(typeof soldierLivery==='function')return soldierLivery(id)?.main||'#b53636';
    return '#b53636';
  }
  function topHelmetKind(){try{return typeof soldierHelmetStyle==='function'?soldierHelmetStyle():'cap'}catch{return'cap'}}
  // Head circle of radius r at (cx,cy) in tile px; helmet: steel dome (kettle: with its brim).
  function paintTopHead(g,cx,cy,r,helmet,rim){
    g.save();g.lineJoin='round';
    if(helmet&&topHelmetKind()==='kettle'){
      g.fillStyle=TOP_STEEL;g.strokeStyle=TOP_EDGE;g.lineWidth=r*.16;
      g.beginPath();g.arc(cx,cy,r*1.18,0,Math.PI*2);g.fill();g.stroke();
      r*=.78;
    }
    g.fillStyle=rim;g.beginPath();g.arc(cx,cy,r,0,Math.PI*2);g.fill();
    const k=helmet?.72:.66;
    const grad=g.createRadialGradient(cx-r*k*.35,cy-r*k*.35,r*k*.1,cx,cy,r*k);
    grad.addColorStop(0,helmet?TOP_STEEL_HI:'#7a5a3e');grad.addColorStop(1,helmet?TOP_STEEL:TOP_HAIR);
    g.fillStyle=grad;g.beginPath();g.arc(cx,cy,r*k,0,Math.PI*2);g.fill();
    g.strokeStyle=TOP_EDGE;g.lineWidth=Math.max(1.5,r*.14);g.beginPath();g.arc(cx,cy,r,0,Math.PI*2);g.stroke();
    g.restore();
  }
  // Stylised horse from above, nose toward +x before the turn a (radians, screen).
  function paintTopHorse(g,cx,cy,len,a,coat,rim,helmet){
    const c=coat||{body:'#7a5236',shade:'#694530',line:'#3b2617',mane:'#3b2617'};
    const L=len/2,W=len*.23;
    g.save();g.translate(cx,cy);g.rotate(a);g.lineJoin='round';g.lineCap='round';
    g.strokeStyle=c.line||TOP_EDGE;g.lineWidth=Math.max(1.5,len*.022);
    // Tail, behind the croup.
    g.fillStyle=c.mane||c.line;g.beginPath();g.moveTo(-L*.66,0);
    g.quadraticCurveTo(-L*.9,W*.25,-L*.98,W*.05);g.quadraticCurveTo(-L*.92,-W*.2,-L*.66,0);g.fill();g.stroke();
    // Barrel: croup wider than the chest.
    g.fillStyle=c.body;g.beginPath();
    g.moveTo(L*.38,0);
    g.bezierCurveTo(L*.38,W*.9,-L*.1,W*1.05,-L*.48,W*.95);
    g.bezierCurveTo(-L*.76,W*.85,-L*.76,-W*.85,-L*.48,-W*.95);
    g.bezierCurveTo(-L*.1,-W*1.05,L*.38,-W*.9,L*.38,0);g.closePath();g.fill();g.stroke();
    // Neck and head, tapering to the muzzle; mane along the crest.
    g.beginPath();g.moveTo(L*.26,W*.55);
    g.quadraticCurveTo(L*.6,W*.45,L*.8,W*.3);g.quadraticCurveTo(L*.98,W*.22,L*.98,0);
    g.quadraticCurveTo(L*.98,-W*.22,L*.8,-W*.3);g.quadraticCurveTo(L*.6,-W*.45,L*.26,-W*.55);g.closePath();g.fill();g.stroke();
    g.strokeStyle=c.mane||c.line;g.lineWidth=Math.max(1.5,len*.03);
    g.beginPath();g.moveTo(L*.3,0);g.lineTo(L*.72,0);g.stroke();
    // Ears.
    g.fillStyle=c.shade||c.body;g.strokeStyle=c.line||TOP_EDGE;g.lineWidth=Math.max(1,len*.015);
    for(const s of [-1,1]){g.beginPath();g.ellipse(L*.74,s*W*.28,L*.05,W*.1,0,0,Math.PI*2);g.fill();g.stroke()}
    // Saddle cloth in the livery, then the rider's circle.
    g.fillStyle=rim;g.globalAlpha=.85;g.beginPath();g.ellipse(-L*.08,0,L*.2,W*.95,0,0,Math.PI*2);g.fill();g.globalAlpha=1;
    g.restore();
    paintTopHead(g,cx+Math.cos(a)*(-L*.06),cy+Math.sin(a)*(-L*.06),len*.13,helmet,rim);
  }
  // The top look of a collected entry, or null to keep its card (animals, vehicles).
  function topLook(s){
    if(s.top===false)return null;
    const cap=s.capsule;
    if(cap&&String(cap.kind||'').startsWith('animal:')&&cap.box&&s.top){
      // Mounted: the card's heading is the capsule axis, turned to the screen.
      const ax=cap.axis?.x||0,ay=cap.axis?.y||0,half=Math.hypot(ax,ay)||.5;
      const o=w2sRaw(s.p,0),t=w2sRaw({x:s.p.x+ax,y:s.p.y+ay},0);
      const a=Math.atan2(t.y-o.y,t.x-o.x),q=((Math.round(a/(Math.PI*2/TOP_DIRS))%TOP_DIRS)+TOP_DIRS)%TOP_DIRS;
      // The capsule is the barrel only: neck, head and tail make the whole horse ~1.6x as long.
      const len=2*half*1.6,size=len*1.12,info=s.top,rim=topRim(info.livery,s.id),helmet=info.kind!=='messenger'&&info.kind!=='traveller';
      const coatSet=window.ConquerAnimals?.SPECIES?.horse,coat=coatSet?.coatColors?.[info.coat]||coatSet?.colors;
      return{key:'top|horse|'+(info.kind||'knight')+'|'+(info.coat||'')+'|'+rim+'|'+q+'|'+topHelmetKind(),size,
        paint:(g,x,y)=>paintTopHorse(g,x+SOLDIER_TILE/2,y+SOLDIER_TILE/2,SOLDIER_TILE/1.12,q*Math.PI*2/TOP_DIRS,coat,rim,helmet)};
    }
    if(cap)return null;
    // Soldiers (no paint), combat figures (person) and civilians (cards without a capsule).
    const military=!s.paint||(s.person&&s.type!=='civilian');
    const rim=military?topRim(s.livery||s.top?.livery,s.id):TOP_CLOTH;
    return{key:'top|'+(military?'mil|'+rim+'|'+topHelmetKind():'civ'),size:TOP_PERSON_U,
      paint:(g,x,y)=>paintTopHead(g,x+SOLDIER_TILE/2,y+SOLDIER_TILE/2,SOLDIER_TILE*.36,military,rim)};
  }
  // One opaque and one fading set of cards per atlas (64, 128 and 256 px): one draw per atlas
  // texture (alpha-tested opaque cards, so the order between the draws does not matter); the
  // fading cards are drawn after all of them.
  // Benchmark switch (qa/perf/troop-ab.cjs): false writes the six vertices per card as before
  // MAIN-THREAD-LOAD. cardInstancing: one instance of CARD_INST_FLOATS per figure (SRC.cardI), written
  // into buffers kept from frame to frame, one per caller slot, atlas and kind (each result is drawn
  // before the same slot builds again).
  // WORKERS-W1 (16/12/2026): tileImage paints the 128 and 256 px atlases on an OffscreenCanvas with the
  // arms as Canvas paths (product owner OK 16/12: the canvas change and the arms as paths); tileWorker
  // (needs tileImage) leaves the poses of figures that can keep their last card to the tile worker.
  // tileWorkerAll (tests only, qa/perf/pixel-ab.cjs): every missing pose goes to the worker, also of
  // figures with no card (drawn in 2D until it arrives).
  // tileWorkerLocal (tests only): the same path, painted on this thread (paintHere).
  const perfSwitch={cardInstancing:true,tileImage:true,tileWorker:true,tileWorkerAll:false,tileWorkerLocal:false};
  const CARD_INST_FLOATS=22,instPools=new Map();
  function instPool(key){
    let p=instPools.get(key);if(!p){p={data:new Float32Array(64*CARD_INST_FLOATS),n:0};instPools.set(key,p)}
    p.n=0;return p;
  }
  function buildSoldiers(list,slot='front'){
    const inst=perfSwitch.cardInstancing;
    const sets=new Map(ATLASES.map(A=>[A,inst?{opaque:instPool(slot+A.tex+'o'),fade:instPool(slot+A.tex+'f')}:{opaque:[],fade:[]}])),out=[];
    const herald=JSON.stringify(State.heraldry||null);
    if(soldierAtlas.heraldry!==herald){for(const A of ATLASES)clearAtlas(A);soldierAtlas.heraldry=herald;resetTileWorker()}
    syncTileWorker();
    for(const A of ATLASES)A.frame++;
    const plan=isPlanView();
    for(const s of list){
      // Top view (plan view): the unit from above in the 64 px atlas, a card centred on the feet point
      // as wide as the figure seen from above, never rolled nor shifted.
      const span=s.span||1,top=plan?topLook(s):null,ox=top?0:s.ox||0,oy=top?0:s.oy||0,cap=cardCapsule(s),fade=s.fade??1;
      const A=!top&&s.paint?atlasFor(s.hires):soldierAtlas,v=sets.get(A)[fade<1?'fade':'opaque'];
      let [u0,v0,u1,v1]=top?atlasTile(top.key,top.paint,1,A):s.paint?atlasTile(s.key,s.paint,span,A):soldierTile(s.type,s.phase,s.livery,s.view);
      if(s.mirror&&!top)[u0,u1]=[u1,u0];
      const fy=top?.5:SOLDIER_FEET,size=top?top.size:SOLDIER_SIZE_U*span;
      if(inst){
        const F=CARD_INST_FLOATS;if((v.n+1)*F>v.data.length){const d=new Float32Array(v.data.length*2);d.set(v.data);v.data=d}
        const d=v.data,o=v.n*F,roll=s.roll&&!top?s.roll:0,a=cap.seg0,b=cap.seg1;v.n++;
        d[o]=s.p.x;d[o+1]=s.p.y;d[o+2]=s.z;d[o+3]=size;d[o+4]=u0;d[o+5]=v0;d[o+6]=u1;d[o+7]=v1;
        d[o+8]=ox;d[o+9]=oy;d[o+10]=fy;d[o+11]=fade;d[o+12]=roll?Math.cos(roll):1;d[o+13]=roll?Math.sin(roll):0;
        d[o+14]=a[0];d[o+15]=a[1];d[o+16]=a[2];d[o+17]=cap.r;d[o+18]=b[0];d[o+19]=b[1];d[o+20]=b[2];d[o+21]=s.flash||0;
      }else{
      let C=[[ox-.5,oy-fy,u0,v0],[ox+.5,oy-fy,u1,v0],[ox+.5,oy+1-fy,u1,v1],[ox-.5,oy+1-fy,u0,v1]];
      // Rolled card: the corners turn about the feet (ox, oy); corners are screen offsets in card
      // widths on both axes, so this is the same turn as ctx.rotate about the feet.
      if(s.roll&&!top){const c=Math.cos(s.roll),n=Math.sin(s.roll);C=C.map(([x,y,u,w])=>[ox+(x-ox)*c-(y-oy)*n,oy+(x-ox)*n+(y-oy)*c,u,w])}
      for(const k of [0,1,2,0,2,3]){const [cx,cy,u,w]=C[k];v.push(s.p.x,s.p.y,s.z,cx,cy,size,u,w,...cap.seg0,...cap.seg1,cap.r,s.flash||0,fade)}
      }
      if(s.collide===false){/* the dying: no collider */}
      else if(!s.paint||s.person)out.push({id:s.id,type:s.type,x:s.p.x,y:s.p.y,z0:s.z-CAPSULE.below,z1:s.z+CAPSULE.above,r:CAPSULE.r});
      else if(s.capsule){
        // Animal collider: the same horizontal capsule (segment from x-ax to x+ax at height z).
        // capsule.box: the same body as an oriented box (half-length along the axis, half-width r).
        // A box spans z-r..z+r (the capsule's axis is horizontal: seg0 and seg1 share one height).
        const bx=!!s.capsule.box;
        out.push({id:s.id,type:s.capsule.kind||'animal',x:s.p.x,y:s.p.y,ax:cap.seg1[0],ay:cap.seg1[1],
          z0:s.z+cap.seg0[2]-(bx?cap.r:0),z1:s.z+cap.seg1[2]+(bx?cap.r:0),r:cap.r,box:bx});
      }
    }
    out.push(...overlayColliders);colliders=out;
    flushTileWorker();   // the poses asked for while building these cards
    if(inst)return{inst:true,sets:[...sets].map(([A,o])=>({A,opaque:o.opaque.data.subarray(0,o.opaque.n*CARD_INST_FLOATS),fade:o.fade.data.subarray(0,o.fade.n*CARD_INST_FLOATS)}))};
    return{sets:[...sets].map(([A,o])=>({A,opaque:new Float32Array(o.opaque),fade:new Float32Array(o.fade)}))};
  }
  // One upload and one draw per atlas that has cards this frame (prefix: buffer names of the pass).
  // which: 'opaque', 'fade' or both. The fading cards go after everything opaque of their pass
  // (renderFront: after the near battlements), premultiplied-blended and depth-tested without
  // writing depth, so what stands behind a fading body shows through it; blend and depth-write
  // state are restored as they were.
  function drawCardSets(gl,r,cards,prefix,which='both',maskAfter=true){
    const sets=[];
    for(const kind of which==='both'?['opaque','fade']:[which])for(const c of cards.sets)sets.push([c[kind],c.A,prefix+c.A.tex+kind]);
    for(const [data,A,name] of sets){
      if(!data||!data.length||!A.canvas)continue;
      uploadAtlas(gl,A);
      const fading=name.endsWith('fade');   // both callers draw with blending off; maskAfter: their depth-write state
      if(fading){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)}
      let b=S.buf[name];if(!b){b=gl.createBuffer();S.buf[name]=b}
      gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW);
      if(cards.inst)drawCardsInst(gl,r,b,data.length/CARD_INST_FLOATS,S.tex[A.tex]);
      else drawCards(gl,r,b,data.length,S.tex[A.tex]);
      if(fading){gl.disable(gl.BLEND);gl.depthMask(maskAfter)}
    }
  }
  // The instanced cards (SRC.cardI): a static quad of six corners, one instance per figure.
  const CARD_QUAD=new Float32Array([0,0,1,0,1,1,0,0,1,1,0,1]);
  function drawCardsInst(gl,r,b,count,tex){
    const sp=S.prog.cardI,L=sp.loc,st=CARD_INST_FLOATS*4;useProgram(gl,sp);setCamera(gl,sp,r);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(L.uAtlas,0);
    if(!S.buf.cardQuad){S.buf.cardQuad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,S.buf.cardQuad);gl.bufferData(gl.ARRAY_BUFFER,CARD_QUAD,gl.STATIC_DRAW)}
    bindAttrib(gl,sp,'aQuad',S.buf.cardQuad,2,8,0);
    const inst=[['aA',4,0],['aUVR',4,16],['aO',4,32],['aR',2,48],['aS0',4,56],['aS1',4,72]];
    for(const [name,size,off] of inst)bindAttrib(gl,sp,name,b,size,st,off);
    if(!sp.divisors){for(const [name] of inst){const loc=L[name];if(loc!=null&&loc>=0)gl.vertexAttribDivisor(loc,1)}sp.divisors=true}   // kept by the program's own VAO
    gl.drawArraysInstanced(gl.TRIANGLES,0,6,count);
    const p=perf();p.cardInstances=(p.cardInstances||0)+count;
  }
  function drawCards(gl,r,b,floats,tex=S.tex.soldierAtlas){
    const sp=S.prog.card,st=CARD_FLOATS*4;useProgram(gl,sp);setCamera(gl,sp,r);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(sp.loc.uAtlas,0);
    bindAttrib(gl,sp,'aAnchor',b,3,st,0);bindAttrib(gl,sp,'aCorner',b,2,st,12);bindAttrib(gl,sp,'aSize',b,1,st,20);bindAttrib(gl,sp,'aUV',b,2,st,24);
    bindAttrib(gl,sp,'aSeg0',b,3,st,32);bindAttrib(gl,sp,'aSeg1',b,3,st,44);bindAttrib(gl,sp,'aRad',b,1,st,56);
    bindAttrib(gl,sp,'aFlash',b,1,st,60);bindAttrib(gl,sp,'aFade',b,1,st,64);
    gl.drawArrays(gl.TRIANGLES,0,floats/CARD_FLOATS);
  }
  // Ray through a screen point (CSS px of #c): world points P(z) = s2wAtElevation(sx, sy, z) are collinear.
  function screenRay(sx,sy){
    const a=s2wAtElevation(sx,sy,0),b=s2wAtElevation(sx,sy,10);
    return{o:{x:a.x,y:a.y,z:0},d:{x:b.x-a.x,y:b.y-a.y,z:10}};
  }
  // Distance between the ray line and a capsule axis segment (closest points of two 3D lines, clamped).
  // The segment runs from (x-ax, y-ay, z0) to (x+ax, y+ay, z1): vertical for people (ax=ay=0),
  // horizontal along the body for animals.
  function rayCapsule(ray,c){
    const ax=c.ax||0,ay=c.ay||0,o={x:c.x-ax,y:c.y-ay,z:c.z0};
    if(isPlanView()){
      // Plan: the ray is vertical, distance to the segment's footprint.
      const sx=2*ax,sy=2*ay,L=sx*sx+sy*sy,k=L>1e-12?clamp(((ray.o.x-o.x)*sx+(ray.o.y-o.y)*sy)/L,0,1):0;
      return{dist:Math.hypot(ray.o.x-o.x-sx*k,ray.o.y-o.y-sy*k),t:c.z1};
    }
    const u=ray.d,v={x:2*ax,y:2*ay,z:c.z1-c.z0},w={x:ray.o.x-o.x,y:ray.o.y-o.y,z:ray.o.z-o.z};
    const dot=(p,q)=>p.x*q.x+p.y*q.y+p.z*q.z;
    const a=dot(u,u),b=dot(u,v),cc=dot(v,v),d=dot(u,w),e=dot(v,w),den=a*cc-b*b;
    let tN=den>1e-12?(a*e-b*d)/den:0;
    tN=clamp(tN,0,1);const sN=(b*tN-d)/a;                           // re-project onto the ray after clamping
    const px=ray.o.x+u.x*sN-(o.x+v.x*tN),py=ray.o.y+u.y*sN-(o.y+v.y*tN),pz=ray.o.z+u.z*sN-(o.z+v.z*tN);
    return{dist:Math.hypot(px,py,pz),t:o.z+v.z*tN};
  }
  // Oriented box collider (c.box): footprint rectangle along the axis (half-length |ax,ay|, half-width
  // c.r), from z0 to z1. Slab test of the ray in the box's own frame; dist 0 on a hit, Infinity off it.
  function rayBox(ray,c){
    const L=Math.hypot(c.ax,c.ay)||1e-6,ux=c.ax/L,uy=c.ay/L,vx=-uy,vy=ux;
    const ox=ray.o.x-c.x,oy=ray.o.y-c.y,dx=ray.d.x,dy=ray.d.y;
    let t0=-Infinity,t1=Infinity;
    const slab=(p,d,lo,hi)=>{
      if(Math.abs(d)<1e-12){if(p<lo||p>hi)return false;return true}
      let a=(lo-p)/d,b=(hi-p)/d;if(a>b)[a,b]=[b,a];
      t0=Math.max(t0,a);t1=Math.min(t1,b);return t0<=t1;
    };
    const pu=ox*ux+oy*uy,du=dx*ux+dy*uy,pv=ox*vx+oy*vy,dv=dx*vx+dy*vy;
    if(!slab(pu,du,-L,L)||!slab(pv,dv,-c.r,c.r))return{dist:Infinity,t:c.z1};
    // z slab (the ray's z is its own parameter): hit only inside the box height.
    const pz=ray.o.z,dz=ray.d.z;
    if(!slab(pz,dz,c.z0,c.z1))return{dist:Infinity,t:c.z1};
    return{dist:0,t:(c.z0+c.z1)/2};
  }
  function pickSoldier(sx,sy){
    const ray=screenRay(sx,sy);let best=null;
    for(const c of colliders){
      const h=c.box&&!isPlanView()?rayBox(ray,c):rayCapsule(ray,c);if(h.dist>c.r)continue;
      const q=rotateViewPoint(c),depth=isPlanView()?c.z1:q.x+q.y+ISO_Z*h.t;  // nearest = largest view depth
      if(!best||depth>best.depth)best={collider:c,depth,distance:h.dist};
    }
    return best;
  }
  function drawColliderDebug(){
    ctx.save();ctx.lineWidth=1;
    for(const c of colliders){
      const hl=S.hover&&S.hover.id===c.id;ctx.strokeStyle=hl?'rgba(255,214,90,.95)':'rgba(120,220,255,.75)';
      if(c.box){
        // Oriented box: its footprint rectangle at z0 and z1, joined by the vertical edges.
        const L=Math.hypot(c.ax,c.ay)||1e-6,ux=c.ax/L*L,uy=c.ay/L*L,vx=-c.ay/L*c.r,vy=c.ax/L*c.r;
        const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>({x:c.x+a*ux+b*vx,y:c.y+a*uy+b*vy}));
        for(const z of [c.z0,c.z1]){const pts=corners.map(p=>w2sRaw(p,z));ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.stroke()}
        for(const p of corners){const a=w2sRaw(p,c.z0),b=w2sRaw(p,c.z1);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
        continue;
      }
      if(c.ax||c.ay){
        // Horizontal (animal) capsule: a sphere outline at each end and the axis between them.
        const ends=[{x:c.x-c.ax,y:c.y-c.ay,z:c.z0},{x:c.x+c.ax,y:c.y+c.ay,z:c.z1}];
        for(const e of ends){const s=w2sRaw(e,e.z);ctx.beginPath();ctx.arc(s.x,s.y,c.r*U*State.view.scale,0,Math.PI*2);ctx.stroke()}
        const a=w2sRaw(ends[0],ends[0].z),b=w2sRaw(ends[1],ends[1].z);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
        continue;
      }
      const ring=z=>circleWorldPoints(c.x,c.y,c.r,16).map(p=>w2sRaw(p,z));
      for(const z of [c.z0,c.z1]){const pts=ring(z);ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.stroke()}
      const l0=w2sRaw({x:c.x-c.r,y:c.y},c.z0),l1=w2sRaw({x:c.x-c.r,y:c.y},c.z1),r0=w2sRaw({x:c.x+c.r,y:c.y},c.z0),r1=w2sRaw({x:c.x+c.r,y:c.y},c.z1);
      ctx.beginPath();ctx.moveTo(l0.x,l0.y);ctx.lineTo(l1.x,l1.y);ctx.moveTo(r0.x,r0.y);ctx.lineTo(r1.x,r1.y);ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- frame hooks used by draw() ----------
  function supported(){return !!ensureGL()}
  function active(){return enabled&&supported()}
  // Palisades, wood towers, wood gates and longhouses are 3D (settlement-wood3d.js). One whose
  // model is missing is reported, never painted in 2.5D (D-RENDER-3D-261111).
  function missingWood3D(){
    const miss=State.structures.filter(s=>!underConstruction(s)&&(s.type==='palisade'||isWoodTower(s)||isWoodGate(s)||isLonghouse(s))&&!window.ConquerWood3D?.handles(s));
    perf().world3dMissingWood=miss.length;
    if(miss.length&&!S.missingWoodReported){S.missingWoodReported=true;console.warn('World 3D: timber structures without a 3D model',miss.map(s=>s.id))}
  }
  function drawBack(r){
    const t0=performance.now(),gl=ensureGL();if(!gl)return false;
    try{
    pollRendererError(gl);
    collecting=[];                           // soldiers drawn this frame go to the 3D front pass
    overlayColliders.length=0;
    ensureContent(gl);
    const t1=performance.now();renderBack(r);
    ctx.drawImage(S.canvas,0,0,r.width,r.height);
    if(isPlanView())drawGrid();             // 5U lines + 0.5U snap lattice (plan view editor aid)
    missingWood3D();
    // Village name over the centre well, quarter names over the others (as drawPointStructure).
    if(State.village.founded)for(const s of State.structures){
      if(s.type!=='well'||underConstruction(s))continue;
      const label=wellDisplayName(s);if(!label)continue;
      const p=w2s({x:s.x,y:s.y},.46);ctx.fillStyle='#f2e6d3';ctx.font=(isVillageCenterWell(s)?'700 12px':'italic 600 11px')+' system-ui';ctx.textAlign='center';ctx.fillText(label,p.x,p.y-12);
    }
    const p=perf();p.world3dBackMs=performance.now()-t1;p.world3dEnsureMs=t1-t0;
    return true;
    }catch(err){
      // Never leave gameplay blank when the optional renderer fails.
      disableRenderer(err);
      return false;
    }
  }
  function disableRenderer(err){
    S.failed='world3d-draw: '+String(err?.message||err);enabled=false;collecting=null;
    console.warn('World 3D disabled (the world needs WebGL2, no Canvas fallback):',S.failed);
  }
  function finishFrame(){
    try{deferRendererError(S.gl);return true}
    catch(err){disableRenderer(err);return false}
  }
  function drawNightLights3D(r){
    const nf=nightFactor();if(nf<=.01)return;
    if(!S.buf['nightWindows#n']&&!S.buf['fireLights#n']){
      drawFireFlamesOnly(nf);perf().world3dNightLightMs=0;return;
    }
    const started=performance.now();
    renderNightLights(r,nf);
    ctx.drawImage(S.canvas,0,0,r.width,r.height);
    // Animated flame shapes stay on the dynamic Canvas overlay; their light no longer does.
    drawFireFlamesOnly(nf);
    const p=perf(),ms=performance.now()-started;
    p.world3dNightLightMs=ms;
    const windowQuads=(S.buf['nightWindows#n']||0)/54;
    const fireSources=(S.buf['fireLights#n']||0)/(6*FIRE_LIGHT_FLOATS);
    window.__conquerAnalytics?.measure('NIGHTLIGHT_3D',ms,{windowQuads,fireSources});
    if(!S.nightLightReported){
      S.nightLightReported=true;
      window.__conquerAnalytics?.event('NIGHTLIGHT_3D_ACTIVE',{windowQuads,fireSources,mode:'webgl2'},'info');
    }
  }
  // Night: open interiors stay in full light. The whole cutaway mesh (and its flames) is redrawn
  // over the night overlay, depth-tested against this frame's scene (depth buffer is preserved),
  // so whatever covers it in front keeps covering it.
  function drawEmissive(){
    if(!active()||!S.buf['cutaway#n']||!(typeof nightFactor==='function'&&nightFactor()>.01))return;
    const gl=S.gl,r=wrap.getBoundingClientRect();
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);
    gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);drawMesh(gl,r,'cutaway');drawMesh(gl,r,'cutawayEm');gl.disable(gl.POLYGON_OFFSET_FILL);
    drawDecalBuffer(gl,r,'cutawayDecals');gl.depthMask(false);
    // Figures inside the open rooms (occupants, archers at the slits) share the room light.
    const inside=(S.frameFigures||[]).filter(f=>/-room-|:slit:/.test(String(f.id)));
    if(inside.length&&ATLASES.some(A=>S.tex[A.tex])){
      drawCardSets(gl,r,buildSoldiers(inside,'indoor'),'indoor','both',false);
      colliders=S.frameColliders||colliders;
    }
    gl.depthMask(true);
    ctx.drawImage(S.canvas,0,0,r.width,r.height);
  }
  // ---------- dynamic meshes: queued during the frame like soldiers ----------
  // mesh: {pos: 9 world coords per triangle, col: one CSS hex per triangle}. Flat colours take the
  // castle's two-tone side shading for the current view rotation (tops full, sides light/dark);
  // mesh.flat keeps the colours as given (models whose palette is already shaded, e.g. signposts).
  let dynamicQueue=[];
  function addMesh(mesh){if(collecting&&mesh&&mesh.col&&mesh.col.length)dynamicQueue.push(mesh)}
  const hexRgb=new Map();
  function meshRgb(hex){
    let v=hexRgb.get(hex);if(v)return v;
    const h=hex.replace('#','');v=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);hexRgb.set(hex,v);return v;
  }
  function buildDynamic(list){
    let n=0;for(const m of list)n+=m.col.length;
    const out=new Float32Array(n*18);let o=0;
    for(const m of list){
      const p=m.pos;
      for(let t=0;t<m.col.length;t++){
        const i=t*9,ux=p[i+3]-p[i],uy=p[i+4]-p[i+1],uz=p[i+5]-p[i+2],vx=p[i+6]-p[i],vy=p[i+7]-p[i+1],vz=p[i+8]-p[i+2];
        const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,len=Math.hypot(nx,ny,nz)||1;
        let f;
        if(m.flat)f=1;else if(nz/len>.5)f=1;else if(nz/len<-.5)f=.5;
        else{const q=rotateViewPoint({x:-ny,y:nx}),z0=rotateViewPoint({x:0,y:0});f=Math.cos(2*(Math.atan2(q.y-z0.y,q.x-z0.x)-Math.PI/6))>=0?.84:.68}
        const c=meshRgb(m.col[t]),pale=!m.flat&&(c[0]+c[1]+c[2])/3>.7;if(pale)f=1-(1-f)*.55;
        for(let k=0;k<3;k++){out[o++]=p[i+k*3];out[o++]=p[i+k*3+1];out[o++]=p[i+k*3+2];out[o++]=c[0]*f;out[o++]=c[1]*f;out[o++]=c[2]*f}
      }
    }
    return out;
  }
  let settledMeshRefs=[],settledMeshRotation=-1;
  function uploadSettledMeshes(gl,meshes){
    const rotation=State.view.rotation||0;
    if(rotation===settledMeshRotation&&meshes.length===settledMeshRefs.length&&meshes.every((m,i)=>m===settledMeshRefs[i]))return;
    const t0=performance.now();
    upload(gl,'settledRubble',buildDynamic(meshes));
    settledMeshRefs=meshes.slice();settledMeshRotation=rotation;
    const p=perf();p.settledRubbleUploads=(p.settledRubbleUploads||0)+1;p.settledRubbleBuildMs=performance.now()-t0;
  }
  function drawFront(r){
    const t0=performance.now(),list=collecting||[];collecting=null;S.frameFigures=list;tw.frame++;
    // Breach rubble (siege) and ladders/assault towers set against the walls (combat).
    // Mill sails and wheels turn every frame (industries).
    // Gate door leaves, portcullis and torch brackets (gate fittings).
    // The Mastio's raised entrance: stair and drawbridge leaf (keep entrance).
    // Tower door torch brackets and the waving tower flags (tower fittings).
    for(const source of [window.ConquerSiege,window.ConquerCombat,window.ConquerIndustries3D,window.ConquerGates,window.ConquerKeepEntrance,window.ConquerTrebuchets,window.ConquerTowerFittings,window.ConquerFieldArtillery]){
      try{for(const m of source?.dynamicMeshes?.()||[])dynamicQueue.push(m)}catch(e){console.error(e)}
    }
    // Event flags, bunting and banners wave in the wind (settlement-events3d.js).
    try{for(const m of window.ConquerEvents3D?.dynamicMeshes?.()||[])dynamicQueue.push(m)}catch(e){console.error(e)}
    // Ships afloat: hulls, morphing sails, flags and boarding planks (settlement-fleet.js).
    try{for(const m of window.ConquerFleet?.dynamicMeshes?.()||[])dynamicQueue.push(m)}catch(e){console.error(e)}
    const settled=dynamicQueue.filter(m=>m.static===true),moving=dynamicQueue.filter(m=>m.static!==true);
    uploadSettledMeshes(S.gl,settled);
    const dyn=buildDynamic(moving);dynamicQueue=[];
    if(!list.length&&!dyn.length&&!S.buf['settledRubble#n']&&!S.buf['castleFront#n']&&!S.buf['castleFrontLines#n']){
      colliders=overlayColliders.slice();S.frameColliders=colliders;
      perf().world3dFrontMs=performance.now()-t0;
      perf().world3dEmptyFrontSkips=(perf().world3dEmptyFrontSkips||0)+1;
      return;
    }
    renderFront(r,buildSoldiers(list),dyn);S.frameColliders=colliders;ctx.drawImage(S.canvas,0,0,r.width,r.height);
    if(S.debugColliders)drawColliderDebug();
    perf().world3dFrontMs=performance.now()-t0;
  }
  // Debug: show capsules; hovering highlights the soldier picked by the camera ray.
  function setColliderDebug(on){
    S.debugColliders=!!on;
    if(on&&!S.hoverBound){
      S.hoverBound=true;
      canvas.addEventListener('mousemove',e=>{
        if(!S.debugColliders||!active())return;
        const rc=canvas.getBoundingClientRect(),hit=pickSoldier(e.clientX-rc.left,e.clientY-rc.top);
        const id=hit?.collider.id||null;if(id!==(S.hover?.id||null)){S.hover=hit?.collider||null;draw()}
      });
    }
    draw();
  }
  window.ConquerWorld3D={perfSwitch,
    // Tile worker pilot (qa/perf/tile-worker-probe.cjs): the constants of a tile and one tile painted on
    // this thread exactly as the atlas paints it (fresh CPU canvas at 0, 0), its RGBA pixels.
    tileSpec:()=>({SOLDIER_SR,SOLDIER_TILE,SOLDIER_FEET}),
    // The canvas and the arms follow perfSwitch.tileImage, as the atlas (paths: arms as Canvas paths).
    _paintTileForTest(paint,hires=1,span=2){const A=atlasFor(hires),T=A.tile,c=tileCanvas(A,T,T),paths=tileImageOn(A);
      const g=c.getContext('2d',{willReadFrequently:true});paintTileAt(g,0,0,T,span,paint,!!A.staged,paths);return{T,staged:!!A.staged,paths,data:g.getImageData(0,0,T,T).data}},
    // WORKERS-W1: the tile worker (paintLater, used by ConquerCombatAnim.queueFigure), its counters and
    // the pose delay (drawn frames and ms from the request to the arrival), idle (tests), init (probes).
    paintLater,tileWorkerStats,tileWorkerIdle,_tileWorkerInitForTest:tileWorkerInit,
    // A worker job painted on this thread as the atlas paints it (tests: the same pixels as the worker).
    _paintJobForTest(job,hires=1,span=2){const A=atlasFor(hires),T=A.tile,c=tileCanvas(A,T,T),paths=tileImageOn(A);
      const g=c.getContext('2d',{willReadFrequently:true});paintTileAt(g,0,0,T,span,jobPaint(job),!!A.staged,paths);return{T,staged:!!A.staged,paths,data:g.getImageData(0,0,T,T).data}},
    active,supported,drawBack,drawFront,registerPerson,figureReady:(key,hires=false)=>atlasFor(hires).map.has('civ|'+key),
    // View scale x dpr up to which a combat card is sharp: 4 from the 128 px atlas, else 2.
    // tier 2 (the 256 px atlas): 8, or 0 when this GPU cannot hold it.
    cardViewScale:(tier=1)=>tier===2?(hiAvailable(2)?SOLDIER_SR*2:0):hiAvailable()?SOLDIER_SR:SOLDIER_SR/2,
    goreDecalsDrawn:()=>enabled&&!!S.goreDrawn,          // this frame's back pass drew the gore ground decals
    goreCorpsesDrawn:()=>enabled&&!!S.goreCorpsesDrawn,  // ...and the corpses (2D body pass skipped)
    drawNightLights3D,drawEmissive,finishFrame,
    pickSoldier,colliders:()=>colliders.slice(),setColliderDebug,addMesh,addHouse,addOutbuilding,finishedMesh,figure,screenAxis,prewarmFigures,_setFiguresForTest:on=>{figuresOn=!!on},_setHiresForTest:on=>{hiAllowed=!!on},_setHires2ForTest:on=>{hi2Allowed=!!on},
    _setCorpsesForTest:on=>{corpsesOn=!!on;if(!corpsesOn&&S.gl&&S.corpseTex){for(const e of S.corpseTex.values())S.gl.deleteTexture(e.tex);S.corpseTex.clear()}},
    _clearAtlasesForTest:()=>{for(const A of ATLASES)clearAtlas(A)},FIGURE_CARD_U:SOLDIER_SIZE_U,FIGURE_FEET:SOLDIER_FEET,
    atlasCanvas:()=>soldierAtlas.canvas,frameFigures:()=>(S.frameFigures||[]).map(f=>({key:f.key||f.type,p:f.p,z:f.z,mirror:f.mirror,span:f.span||1,ox:f.ox||0,id:f.id,capsule:f.capsule||null})),atlasStats:()=>{const st=A=>({tiles:A.next,capacity:atlasCapacity(A),resets:A.resets,painted:A.painted,evicted:A.evicted,live:A.map.size,paintMs:+(A.paintMs||0).toFixed(1),uploadMs:+(A.uploadMs||0).toFixed(1)});return{...st(soldierAtlas),hi:{...st(hiAtlas),on:hiAvailable()},hi2:{...st(hi2Atlas),on:hiAvailable(2)}}},
    // Also drops the castle variant cache: it is keyed by rotation and plan only, not by GRAFICA options.
    invalidate:()=>{S.sig={};S.contentDirty=true;S.castleVariants?.clear?.()},
    decalFloats:()=>S.buf['decals#n']|0,   // QA: size of the baked facade decal buffer
    _debugBake:bakeGround,
    status:()=>({enabled,supported:supported(),failed:S.failed,stats:{...S.stats},sig:{...S.sig},buffers:Object.fromEntries(Object.entries(S.buf).filter(([k])=>k.endsWith('#n')))})};
})();
