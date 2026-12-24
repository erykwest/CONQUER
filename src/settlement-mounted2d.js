'use strict';
// CONQUER mounted figures, flat 2D: the approved 2D horse (settlement-animals.js)
// with gear and a rider drawn in the foot soldiers' flat style (parted livery,
// dark outline, steel caps). Three kinds:
//   knight    - quartered caparison with a gold hem, crinet, steel chanfron and plume,
//               war saddle; rider in mail and surcoat, great helm, kite shield with the
//               realm arms, lance with a pennon;
//   messenger - riding saddle on a livery blanket, saddlebag; rider dressed like a
//               foot soldier (parted tunic, kettle hat), reins in hand;
//   traveller - the L3 civilian on horseback (D-CARGO-261221: travellers by class): the
//               messenger's riding saddle and saddlebag on a plain cloth, a rolled cloak
//               behind the cantle; rider in a merchant's long coat and a felt hat, no
//               livery and no weapons (opts.colors [coat, trim] or the L3 palette).
// Everything is drawn in the horse's art space (256 box, art facing right, y down)
// through drawAnimal's onBody hook, so it follows the gait. The realm arms are
// painted un-mirrored whatever the facing.
(function(){
  const SKIN='#d99a83',HAND='#e8a58f',STEEL='#9aa3aa',STEEL_DARK='#5d656c',MAIL='#7d858b',LEATHER='#6b4a2e',LEATHER_DARK='#45301f',
    GOLD='#d2ad4b',WOOD='#8a6a40',CLOTH='#5c4a36',HAT='#70777c',OUTLINE='rgba(25,24,22,.88)';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const ease=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
  function poly(ctx,pts,fill,stroke,lw){
    ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.lineJoin='round';ctx.stroke()}
  }
  function line(ctx,a,b,color,w,cap='round'){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineCap=cap;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}
  // A limb drawn as an outlined thick stroke (the soldiers' flat look).
  function limb(ctx,pts,color,w,lw){
    for(const [c,ww] of [[OUTLINE,w+lw*2],[color,w]]){
      ctx.strokeStyle=c;ctx.lineWidth=ww;ctx.lineCap='round';ctx.lineJoin='round';
      ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
    }
  }
  // Paints the realm arms (or the parted livery) inside a clip, never mirrored.
  function arms(ctx,flip,cx,cy,w,h,clip,livery,paint){
    ctx.save();ctx.translate(cx,cy);ctx.scale(flip,1);
    ctx.beginPath();clip.forEach(([x,y],i)=>i?ctx.lineTo(x*w,y*h):ctx.moveTo(x*w,y*h));ctx.closePath();ctx.clip();
    if(!paint||!paint(ctx,-w/2,-h/2,w,h)){
      ctx.fillStyle=livery.main;ctx.fillRect(-w/2,-h/2,w,h);ctx.fillStyle=livery.alt;ctx.fillRect(0,-h/2,w/2,h);
    }
    ctx.restore();
  }
  const KITE=[[-.5,-.5],[.5,-.5],[.5,0],[0,.5],[-.5,0]];
  const BANNER=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
  // Feudal shield shapes (State.policies.unitShield) as clips in the unit box, with their size
  // in art units. Without a style the knight keeps the original pointed shield (KITE).
  const ring=(n,fx,fy)=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2;return[fx(a),fy(a)]});
  const SHIELD_SHAPES={
    oval:{clip:ring(24,a=>Math.cos(a)*.5,a=>Math.sin(a)*.5),w:32,h:46},
    round:{clip:ring(24,a=>Math.cos(a)*.5,a=>Math.sin(a)*.5),w:38,h:38,boss:true},
    heater:{clip:[[-.5,-.5],[.5,-.5],[.5,0],[.42,.2],[.25,.37],[0,.5],[-.25,.37],[-.42,.2],[-.5,0]],w:32,h:46},
    kite:{clip:[[-.5,-.3],[-.35,-.47],[0,-.5],[.35,-.47],[.5,-.3],[.35,.05],[0,.5],[-.35,.05]],w:30,h:60},
    pavise:{clip:[[-.5,-.38],[0,-.5],[.5,-.38],[.45,.5],[-.45,.5]],w:34,h:62,ridge:true}
  };

  // ---------- horse gear
  // Drape over the barrel with a dagged (scalloped) hem, longer at the chest and rump.
  const CAPARISON=(()=>{
    const top=[[48,128],[52,102],[88,84],[126,84],[150,77],[178,84],[194,100],[206,106],[216,116],[220,128]],hem=[];
    for(let i=0;i<=8;i++){const x=218-i*21,y=192+Math.sin(i/8*Math.PI)*-6;hem.push([x,y],[x-10.5,y+9])}
    return[...top,...hem.slice(0,-1),[50,190]];
  })();
  function caparison(ctx,o){
    const {lw,livery,flip,paint}=o;
    ctx.save();
    ctx.beginPath();CAPARISON.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
    ctx.save();ctx.clip();
    // Quartered: front-top and back-bottom in the first tincture.
    ctx.fillStyle=livery.main;ctx.fillRect(40,70,190,145);
    ctx.fillStyle=livery.alt;ctx.fillRect(40,70,94,80);ctx.fillRect(134,150,96,65);
    ctx.fillStyle=GOLD;ctx.fillRect(40,186,190,24);
    ctx.restore();
    ctx.strokeStyle=OUTLINE;ctx.lineWidth=lw;ctx.lineJoin='round';ctx.stroke();
    arms(ctx,flip,100,142,52,58,BANNER,livery,paint);
    ctx.strokeStyle=GOLD;ctx.lineWidth=lw*1.4;ctx.strokeRect(74,113,52,58);
    ctx.restore();
  }
  function blanket(ctx,o){
    const {lw,livery}=o;
    poly(ctx,[[96,86],[150,84],[154,124],[94,128]],livery.main,OUTLINE,lw);
    ctx.save();ctx.beginPath();ctx.rect(124,80,40,50);ctx.clip();poly(ctx,[[96,86],[150,84],[154,124],[94,128]],livery.alt,null,lw);ctx.restore();
    line(ctx,[94,126],[154,122],GOLD,lw*2.4,'butt');
  }
  // Traveller: a plain saddle cloth with a darker border, and his cloak rolled behind the cantle.
  const TRAVELLER=Object.freeze({coat:'#56708f',trim:'#b5a160',hat:'#4a3426',hose:'#5c4a36',cloth:'#5d5442',roll:'#8a7a5c'});
  function travelCloth(ctx,o){
    poly(ctx,[[94,86],[152,84],[156,126],[92,130]],o.palette.cloth,OUTLINE,o.lw);
    line(ctx,[92,126],[156,122],LEATHER_DARK,o.lw*2,'butt');
  }
  function bedroll(ctx,o){
    poly(ctx,[[84,70],[104,70],[104,84],[84,84]],o.palette.roll,OUTLINE,o.lw);
    ctx.fillStyle=o.palette.roll;ctx.strokeStyle=OUTLINE;ctx.lineWidth=o.lw;
    ctx.beginPath();ctx.ellipse(84,77,4,7,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    line(ctx,[94,69],[94,85],LEATHER_DARK,o.lw*1.6,'butt');
  }
  function saddle(ctx,o,war){
    const {lw}=o;
    poly(ctx,[[100,90],[146,88],[144,80],[104,80]],LEATHER,OUTLINE,lw);
    poly(ctx,[[98,82],[106,82],[104,war?58:70],[96,war?60:72]],LEATHER_DARK,OUTLINE,lw);       // cantle
    poly(ctx,[[140,80],[148,80],[150,war?64:70],[143,war?64:70]],LEATHER_DARK,OUTLINE,lw);     // pommel
    if(!war)poly(ctx,[[86,96],[104,96],[104,118],[86,118]],LEATHER,OUTLINE,lw);                // saddlebag
  }
  // Head-space helper: the horse head moves with pose.headX/Y and turns about its joint.
  function headSpace(ctx,o,fn){
    const sp=o.sp,j={x:(sp.joint.a.x+sp.joint.b.x)/2,y:(sp.joint.a.y+sp.joint.b.y)/2};
    ctx.save();ctx.translate(o.pose.headX,o.pose.headY);
    ctx.translate(j.x,j.y);ctx.rotate(o.pose.headRot);ctx.translate(-j.x,-j.y);fn();ctx.restore();
  }
  function crinet(ctx,o){
    const sp=o.sp,j={x:(sp.joint.a.x+sp.joint.b.x)/2+o.pose.headX,y:(sp.joint.a.y+sp.joint.b.y)/2+o.pose.headY};
    const root=[sp.neck.root.x+6,sp.neck.root.y-6];
    limb(ctx,[root,[j.x-4,j.y+4]],o.livery.main,40,o.lw);
    line(ctx,[root[0]+6,root[1]-18],[j.x+2,j.y-14],o.livery.alt,9);
    headSpace(ctx,o,()=>{
      // Chanfron down the face of the nose-down head (settlement-animals.js horse), eye hole, plume at the poll.
      poly(ctx,[[212,33],[221,26],[232,34],[249,66],[246,78],[236,74],[220,50]],STEEL,OUTLINE,o.lw);
      ctx.fillStyle='#16181a';ctx.beginPath();ctx.arc(224,42,4,0,Math.PI*2);ctx.fill();
      poly(ctx,[[215,28],[209,6],[201,-6],[207,-8],[219,8],[221,24]],o.livery.main,OUTLINE,o.lw*.8);
      poly(ctx,[[209,6],[201,-6],[207,-8],[215,4]],o.livery.alt,null,o.lw);
    });
  }
  function bridle(ctx,o){
    headSpace(ctx,o,()=>{
      ctx.strokeStyle=LEATHER_DARK;ctx.lineWidth=o.lw*1.6;ctx.lineCap='round';
      // Cheek strap from behind the ear to the bit, browband, noseband across the muzzle.
      ctx.beginPath();ctx.moveTo(213,31);ctx.lineTo(229,81);ctx.moveTo(213,33);ctx.lineTo(228,30);
      ctx.moveTo(232,80);ctx.lineTo(247,66);ctx.stroke();
    });
  }

  // ---------- riders (seat at ~(122,86) on the horse's back)
  function lanceGeometry(o){
    // Raised at rest (up and forward), couched when engaged or charging, driven on the strike.
    const lower=clamp(Math.max(o.ready*.9,o.charge?1:0)+Math.max(0,o.attack)*.2,0,1);
    const angle=(1-lower)*-1.25+lower*.06,thrust=o.attack>0?o.attack*30:o.attack*14;
    const grip=[140+thrust,62],dir=[Math.cos(angle),Math.sin(angle)];
    return{grip,dir,butt:[grip[0]-dir[0]*60,grip[1]-dir[1]*60],tip:[grip[0]+dir[0]*300,grip[1]+dir[1]*300]};
  }
  function lance(ctx,o){
    const L=lanceGeometry(o),{lw}=o;
    limb(ctx,[L.butt,L.tip],WOOD,6,lw*.8);
    const t=L.tip,d=L.dir,n=[-d[1],d[0]];
    poly(ctx,[[t[0]+d[0]*22,t[1]+d[1]*22],[t[0]+n[0]*5,t[1]+n[1]*5],[t[0]-n[0]*5,t[1]-n[1]*5]],STEEL,OUTLINE,lw*.7);
    // Pennon below the head, in the realm's two tinctures.
    const a=[t[0]-d[0]*44,t[1]-d[1]*44],b=[t[0]-d[0]*6,t[1]-d[1]*6],hang=[n[0]*(n[1]>0?1:-1),Math.abs(n[1])];
    poly(ctx,[a,b,[a[0]+hang[0]*30+d[0]*6,a[1]+hang[1]*30+d[1]*6]],o.livery.main,OUTLINE,lw*.6);
    poly(ctx,[a,[(a[0]+b[0])/2,(a[1]+b[1])/2],[a[0]+hang[0]*30+d[0]*6,a[1]+hang[1]*30+d[1]*6]],o.livery.alt,null,lw);
    limb(ctx,[[126,44],[L.grip[0]-4,L.grip[1]+2]],o.kind==='knight'?MAIL:o.livery.alt,9,lw);              // lance arm (far side)
    hand(ctx,L.grip[0]-4,L.grip[1]+2,lw);
  }
  // The knight's sword in a standing melee (decision 21/12/2026 «cambio arma della cavalleria che passa
  // da lancia a spada quando ferma sul posto»), in the lance hand (far side): at rest on the shoulder,
  // raised forward on guard, drawn back over the helm on the wind-up (attack -.5), cut forward and
  // down on the blow (attack 1).
  const SWORD={rest:{hand:[138,52],angle:-2.1},guard:{hand:[150,40],angle:-1.05},back:{hand:[134,12],angle:-2.5},cut:{hand:[172,66],angle:.75}};
  function swordGeometry(o){
    const mix=(a,b,k)=>({hand:[a.hand[0]+(b.hand[0]-a.hand[0])*k,a.hand[1]+(b.hand[1]-a.hand[1])*k],angle:a.angle+(b.angle-a.angle)*k});
    const base=mix(SWORD.rest,SWORD.guard,clamp(o.ready,0,1)),att=o.attack||0;
    const p=att<0?mix(base,SWORD.back,clamp(-att/.5,0,1)):mix(base,SWORD.cut,clamp(att,0,1));
    const dir=[Math.cos(p.angle),Math.sin(p.angle)];
    return{hand:p.hand,dir,tip:[p.hand[0]+dir[0]*66,p.hand[1]+dir[1]*66]};
  }
  function sword(ctx,o){
    const S=swordGeometry(o),{lw}=o,h=S.hand,d=S.dir,n=[-d[1],d[0]];
    limb(ctx,[[126,44],[h[0]-2,h[1]+2]],o.kind==='knight'?MAIL:o.livery.alt,9,lw);                       // sword arm (far side)
    // blade: from the guard to the point, tapering
    const g=[h[0]+d[0]*7,h[1]+d[1]*7],t=S.tip;
    poly(ctx,[[g[0]+n[0]*3.2,g[1]+n[1]*3.2],[t[0]-d[0]*9+n[0]*2.2,t[1]-d[1]*9+n[1]*2.2],t,[t[0]-d[0]*9-n[0]*2.2,t[1]-d[1]*9-n[1]*2.2],[g[0]-n[0]*3.2,g[1]-n[1]*3.2]],STEEL,OUTLINE,lw*.7);
    line(ctx,[g[0]+d[0]*2,g[1]+d[1]*2],[t[0]-d[0]*12,t[1]-d[1]*12],STEEL_DARK,lw*.7,'butt');            // fuller
    line(ctx,[g[0]+n[0]*9,g[1]+n[1]*9],[g[0]-n[0]*9,g[1]-n[1]*9],OUTLINE,lw*3.4);                       // cross-guard
    line(ctx,[g[0]+n[0]*8,g[1]+n[1]*8],[g[0]-n[0]*8,g[1]-n[1]*8],GOLD,lw*1.8);
    line(ctx,h,[h[0]-d[0]*6,h[1]-d[1]*6],LEATHER_DARK,lw*2.6);                                           // grip
    ctx.fillStyle=GOLD;ctx.strokeStyle=OUTLINE;ctx.lineWidth=lw*.7;
    ctx.beginPath();ctx.arc(h[0]-d[0]*8,h[1]-d[1]*8,3.4,0,Math.PI*2);ctx.fill();ctx.stroke();             // pommel
    hand(ctx,h[0]-2,h[1]+2,lw);
  }
  // Pink outlined hand, as on the foot figures (FIG-HANDS-261117); the legs keep their boots.
  function hand(ctx,x,y,lw){
    ctx.fillStyle=HAND;ctx.strokeStyle=OUTLINE;ctx.lineWidth=lw*.8;
    ctx.beginPath();ctx.arc(x,y,4.5,0,Math.PI*2);ctx.fill();ctx.stroke();
  }
  function torso(ctx,o){
    if(o.kind==='traveller')return travellerCoat(ctx,o);
    const {lw,livery}=o,pts=[[103,90],[143,90],[137,34],[109,34]];
    poly(ctx,pts,livery.main,null,lw);
    ctx.save();ctx.beginPath();ctx.rect(123,30,30,62);ctx.clip();poly(ctx,pts,livery.alt,null,lw);ctx.restore();
    poly(ctx,pts,null,OUTLINE,lw);
    line(ctx,[108,80],[139,80],LEATHER_DARK,lw*2.2,'butt');                                        // belt
  }
  // The traveller's long coat (cioppa): one colour, a trimmed collar, the skirt over the thigh.
  function travellerCoat(ctx,o){
    const {lw}=o,P=o.palette;
    poly(ctx,[[103,90],[143,90],[137,34],[109,34]],P.coat,OUTLINE,lw);
    line(ctx,[110,38],[136,38],P.trim,lw*2.4,'butt');
    line(ctx,[108,80],[139,80],LEATHER_DARK,lw*2.2,'butt');
    poly(ctx,[[104,82],[140,84],[152,110],[116,110]],P.coat,OUTLINE,lw);
    line(ctx,[118,108],[150,108],P.trim,lw*1.6,'butt');
  }
  function legs(ctx,o){
    const c=o.kind==='knight'?MAIL:o.kind==='traveller'?o.palette.hose:CLOTH;
    limb(ctx,[[120,84],[142,116],[134,152]],c,13,o.lw);
    poly(ctx,[[128,150],[150,150],[150,158],[128,158]],o.kind==='knight'?STEEL_DARK:LEATHER_DARK,OUTLINE,o.lw);
    line(ctx,[138,118],[140,148],LEATHER_DARK,o.lw*1.4);                                           // stirrup leather
    if(o.kind==='knight'){   // surcoat skirt over the thigh
      poly(ctx,[[106,82],[140,84],[150,104],[118,104]],o.livery.main,OUTLINE,o.lw);
      ctx.save();ctx.beginPath();ctx.rect(128,78,30,30);ctx.clip();poly(ctx,[[106,82],[140,84],[150,104],[118,104]],o.livery.alt,null,o.lw);ctx.restore();
    }
  }
  function head(ctx,o){
    const {lw}=o;
    const style=o.kind==='knight'?o.helmet:null;
    if(o.kind==='knight')mantling(ctx,o,HELMET_TOP[style&&style!=='greathelm'?style:'greathelm']);
    if(style&&style!=='greathelm'){
      // Feudal helmet (State.policies.unitHelmet): open helmets show the face under a mail coif.
      const face=()=>{ctx.fillStyle=MAIL;ctx.beginPath();ctx.arc(123,22,13,0,Math.PI*2);ctx.fill();ctx.strokeStyle=OUTLINE;ctx.lineWidth=lw;ctx.stroke();
        ctx.fillStyle=SKIN;ctx.beginPath();ctx.ellipse(126,24,7,8,0,0,Math.PI*2);ctx.fill()};
      if(style==='barbuta'){
        ctx.fillStyle=STEEL;ctx.beginPath();ctx.arc(123,20,14,0,Math.PI*2);ctx.fill();ctx.strokeStyle=OUTLINE;ctx.lineWidth=lw;ctx.stroke();
        poly(ctx,[[118,16],[136,16],[136,21],[130,21],[130,32],[125,32],[125,21],[118,21]],SKIN,null,lw);      // T opening
      }else{
        face();
        if(style==='kettle'){
          poly(ctx,[[112,15],[114,6],[123,2],[132,6],[134,15]],STEEL,OUTLINE,lw);
          line(ctx,[103,16],[143,16],STEEL_DARK,lw*3.2);                                             // wide brim
        }else if(style==='nasal'){
          poly(ctx,[[110,18],[115,6],[123,-4],[131,6],[136,18]],STEEL,OUTLINE,lw);
          poly(ctx,[[127,17],[131,17],[131,29],[127,29]],STEEL,OUTLINE,lw*.7);                      // nasal
        }else{
          poly(ctx,[[110,19],[112,10],[123,5],[134,10],[136,19]],STEEL,OUTLINE,lw);                  // cervelliera
        }
      }
    }else if(o.kind==='traveller'){
      ctx.fillStyle=SKIN;ctx.beginPath();ctx.arc(123,20,12,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle=OUTLINE;ctx.lineWidth=lw;ctx.stroke();
      // Felt hat: a soft crown and a wide brim turned up at the back.
      poly(ctx,[[112,14],[113,2],[122,-3],[132,1],[134,14]],o.palette.hat,OUTLINE,lw);
      poly(ctx,[[104,12],[106,17],[142,17],[146,13],[138,10],[110,10]],o.palette.hat,OUTLINE,lw);
    }else if(o.kind==='knight'){
      poly(ctx,[[112,34],[134,34],[136,10],[130,4],[116,4],[110,10]],STEEL,OUTLINE,lw);           // great helm
      line(ctx,[122,18],[136,18],'#16181a',lw*1.6,'butt');                                         // visor slit
    }else{
      ctx.fillStyle=SKIN;ctx.beginPath();ctx.arc(123,20,12,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle=OUTLINE;ctx.lineWidth=lw;ctx.stroke();
      ctx.fillStyle=HAT;ctx.beginPath();ctx.arc(123,18,12,Math.PI,Math.PI*2);ctx.lineTo(135,18);ctx.closePath();ctx.fill();
      line(ctx,[105,19],[141,19],HAT,lw*2.6);                                                      // kettle-hat brim
    }
    if(o.kind==='knight')crest(ctx,o,HELMET_TOP[style&&style!=='greathelm'?style:'greathelm']);
  }
  // Knight's heraldic crest (product owner, 17/11/2026): mantling behind the helmet, torse and
  // crest figure on top, the same drawing the knight wears on foot (drawHeraldicMantling /
  // drawHeraldicCrest in settlement-population-figures.js, loaded before this file). The figure
  // comes from opts.crest, else from the seed.
  const HELMET_TOP={greathelm:4,barbuta:6,kettle:2,nasal:-4,cap:5},HELM_HALF=13;
  const crestKind=o=>{const list=typeof KNIGHT_CRESTS!=='undefined'?KNIGHT_CRESTS:['wings'];return list.includes(o.crest)?o.crest:list[(o.seed||0)%list.length]};
  function mantling(ctx,o,top){
    if(typeof drawHeraldicMantling==='function')drawHeraldicMantling(ctx,123,top,HELM_HALF,o.livery,o.lw*.8);
  }
  function crest(ctx,o,top){
    if(typeof drawHeraldicCrest==='function')drawHeraldicCrest(ctx,123,top,HELM_HALF,crestKind(o),o.livery,o.lw*.8);
  }
  // Knight's cloak: from the shoulders, flying back over the horse's rump; lining in the second tincture.
  function cloak(ctx,o){
    // Above the caparison's top line, so it reads against the horse and not only against the drape.
    const pts=[[108,34],[130,34],[116,52],[96,68],[70,78],[50,76],[62,64],[84,50]];
    poly(ctx,pts,o.livery.main,null,o.lw);
    ctx.save();ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();
    poly(ctx,[[44,70],[70,64],[80,82],[48,84]],o.livery.alt,null,o.lw);ctx.restore();             // lining at the flying hem
    poly(ctx,pts,null,OUTLINE,o.lw);
    line(ctx,[100,46],[74,68],'rgba(25,24,22,.35)',o.lw*.8);                                     // fold
  }
  function shield(ctx,o){
    // At the rider's near side, low over the thigh so the surcoat still shows.
    const shape=SHIELD_SHAPES[o.shield],clip=shape?.clip||KITE,w=shape?.w||32,h=shape?.h||50;
    const cx=112+o.ready*8,cy=88+(h-50)*.3;
    arms(ctx,o.flip,cx,cy,w,h,clip,o.livery,o.paint);
    ctx.save();ctx.translate(cx,cy);ctx.beginPath();clip.forEach(([x,y],i)=>i?ctx.lineTo(x*w,y*h):ctx.moveTo(x*w,y*h));ctx.closePath();
    ctx.strokeStyle=GOLD;ctx.lineWidth=o.lw*1.6;ctx.stroke();
    if(shape?.boss){ctx.fillStyle=STEEL;ctx.beginPath();ctx.arc(0,0,w*.16,0,Math.PI*2);ctx.fill();ctx.strokeStyle=OUTLINE;ctx.lineWidth=o.lw;ctx.stroke()}
    if(shape?.ridge)line(ctx,[0,-h*.5],[0,h*.5],GOLD,o.lw*1.2,'butt');
    ctx.restore();
  }
  function reins(ctx,o){
    const sp=o.sp,j={x:(sp.joint.a.x+sp.joint.b.x)/2+o.pose.headX,y:(sp.joint.a.y+sp.joint.b.y)/2+o.pose.headY};
    // To the bit at the corner of the mouth (head at rest: about 20,27 past the throat joint).
    line(ctx,[150,64],[j.x+20,j.y+27],LEATHER_DARK,o.lw*1.3);
    limb(ctx,[[122,44],[138,62],[150,64]],o.kind==='traveller'?o.palette.coat:o.livery.main,9,o.lw);
    hand(ctx,150,64,o.lw);
    if(o.bow){
      // Horse archer (23/12/2026): the bow raised in the forward hand, string towards the rider,
      // a quiver of arrows at the hip instead of the satchel.
      ctx.save();ctx.lineCap='round';
      ctx.strokeStyle=OUTLINE;ctx.lineWidth=o.lw*3.4;ctx.beginPath();ctx.moveTo(146,22);ctx.quadraticCurveTo(178,64,146,106);ctx.stroke();
      ctx.strokeStyle=WOOD;ctx.lineWidth=o.lw*1.9;ctx.beginPath();ctx.moveTo(146,22);ctx.quadraticCurveTo(178,64,146,106);ctx.stroke();
      line(ctx,[146,22],[146,106],'#e8e1cf',o.lw*.7,'butt');
      ctx.restore();
      hand(ctx,150,64,o.lw);
      poly(ctx,[[98,66],[110,64],[114,94],[102,96]],LEATHER,OUTLINE,o.lw);                          // quiver
      for(const x of [101,105,109])line(ctx,[x,66],[x-3,52],'#e8e1cf',o.lw*1.4);
      return;
    }
    poly(ctx,[[100,74],[112,74],[112,90],[100,90]],LEATHER,OUTLINE,o.lw);                           // satchel
  }
  // Unhorsed: drawn in ground space (not on the horse's body), the rider tips backwards over the
  // rump and lands on the ground behind the horse; the lance drops flat at its feet.
  const SEAT=[110,88];
  function fallen(ctx,o){
    const f=clamp(o.fall,0,1),ground=o.sp.center.y-6;
    const L=lanceGeometry({...o,attack:0});
    // The lance leaves the hand first: it tips forward and lies on the ground in front of the horse.
    // (With the sword drawn there is no lance left to drop.)
    if(o.weapon!=='sword'){
    ctx.save();
    const lf=clamp(f*1.6,0,1),lx=L.grip[0]+lf*40,ly=L.grip[1]+(ground-4-L.grip[1])*lf*lf;
    ctx.translate(lx,ly);ctx.rotate(Math.atan2(L.dir[1],L.dir[0])*(1-lf));
    limb(ctx,[[-60,0],[300,0]],WOOD,6,o.lw*.8);
    poly(ctx,[[322,0],[300,5],[300,-5]],STEEL,OUTLINE,o.lw*.7);
    ctx.restore();
    }
    // Arc over the rump: x slides back linearly, y falls with gravity, the body turns to lie flat.
    const dx=-180*f,dy=(ground-SEAT[1]-18)*f*f;
    ctx.save();
    ctx.translate(SEAT[0]+dx,SEAT[1]+dy);ctx.rotate(-f*1.5);ctx.translate(-SEAT[0],-SEAT[1]);
    body(ctx,{...o,ready:0},false);
    ctx.restore();
  }
  // Thrown forward over the horse's head when it is killed under him (decision 22/12/2026): the
  // rider flies head first, lands on his head and shoulders ahead of the horse and slides on.
  // o.thrown = {f (0..1), land (art units ahead of the seat where he comes to rest)}.
  function thrownRider(ctx,o){
    const f=clamp(o.thrown.f,0,1),land=o.thrown.land??220,ground=o.sp.center.y-6;
    const fly=Math.min(1,f/.6),slide=f<.6?0:ease((f-.6)/.4);
    // he lands head first and comes to rest with his head on the ground, legs up behind: the seat's
    // height follows the body's turn so the helm (68 above the seat, 14 round) just meets the ground
    const rot=2.05*fly-.3*slide,yLand=ground-14+68*Math.cos(rot);
    const x=SEAT[0]+land*(.8*fly+.2*slide),y=SEAT[1]-70*Math.sin(Math.PI*Math.min(1,fly*1.15))+(yLand-SEAT[1])*fly*fly;
    // the lance flies ahead and lies on the ground
    const L=lanceGeometry({...o,attack:0}),lf=fly;
    ctx.save();ctx.translate(L.grip[0]+lf*(land*.9),L.grip[1]+(ground-4-L.grip[1])*lf*lf);ctx.rotate(Math.atan2(L.dir[1],L.dir[0])*(1-lf));
    limb(ctx,[[-60,0],[300,0]],WOOD,6,o.lw*.8);poly(ctx,[[322,0],[300,5],[300,-5]],STEEL,OUTLINE,o.lw*.7);ctx.restore();
    ctx.save();ctx.translate(x,Math.min(y,yLand));ctx.rotate(rot);ctx.translate(-SEAT[0],-SEAT[1]);
    body(ctx,{...o,ready:0},false);
    ctx.restore();
  }
  // Wounds of a horse killed under its rider (gore, the player's VIOLENZA option): blood running
  // down its chest and neck, growing as it falls; the arrow or the broken pike that killed it.
  const BLOOD='#5c0609',BLOOD_DARK='#2e0304',BLOOD_WET='#a3171c';
  function horseWounds(ctx,o,k,cause){
    const lw=o.lw;
    if(cause==='arrow'){   // an arrow in the chest, fletching out
      line(ctx,[214,118],[178,92],OUTLINE,lw*2.6);line(ctx,[214,118],[178,92],WOOD,lw*1.3);
      poly(ctx,[[178,92],[170,82],[174,92],[166,90]],'#e8e1cf',OUTLINE,lw*.6);
    }else if(cause==='pike'){   // a broken pike shaft in the chest
      line(ctx,[210,124],[254,104],OUTLINE,lw*4.2);line(ctx,[210,124],[254,104],WOOD,lw*2.4);
      poly(ctx,[[254,104],[262,96],[258,106],[266,104]],WOOD,OUTLINE,lw*.6);
    }
    if(!(window.ConquerGore?.enabled?.()??true))return;
    const g=Math.min(1,.25+k*1.1);
    ctx.save();ctx.globalAlpha*=.92;
    // a wound on the chest and one on the neck, each running down
    for(const [x,y,len,w] of [[208,122,46,11],[196,96,30,8],[214,134,40,7]]){
      ctx.fillStyle=BLOOD;ctx.beginPath();ctx.ellipse(x,y,w*g,w*.8*g,0,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle=BLOOD;ctx.lineCap='round';ctx.lineWidth=w*.55*g;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-2,y+len*g);ctx.stroke();
      ctx.fillStyle=BLOOD_DARK;ctx.beginPath();ctx.arc(x,y,w*.35*g,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=BLOOD_WET;ctx.beginPath();ctx.arc(x-w*.3*g,y-w*.3*g,w*.18*g,0,Math.PI*2);ctx.fill();
    }
    // down the forelegs, below the caparison's hem
    ctx.strokeStyle=BLOOD;ctx.lineCap='round';
    for(const [x,y0,len,w] of [[194,192,44,5],[181,196,34,4],[189,200,26,3]]){ctx.lineWidth=w*g;ctx.beginPath();ctx.moveTo(x,y0);ctx.lineTo(x+1,y0+len*g);ctx.stroke()}
    ctx.restore();
  }
  function body(ctx,o,withLance=true){
    if(o.kind==='knight')cloak(ctx,o);
    if(withLance&&o.kind==='knight'){if(o.weapon==='sword')sword(ctx,o);else lance(ctx,o)}
    torso(ctx,o);legs(ctx,o);
    if(o.kind==='knight')shield(ctx,o);else reins(ctx,o);
    head(ctx,o);
  }
  function rider(ctx,o){
    ctx.save();
    body(ctx,o);
    if(o.flash>0){ctx.globalAlpha*=.6*o.flash;poly(ctx,[[103,90],[143,90],[137,34],[109,34]],'#fff6e4',null,o.lw)}
    ctx.restore();
  }
  // (x,y) ground point on screen; size as drawAnimal (the horse art box height).
  // opts: kind, facing (1 right / -1 left), mode ('idle'|'walk'|'run'), from, blend,
  // t, seed, coat, pose (ConquerCombatAnim fields), livery {main,alt}, paint, weapon ('lance' | 'sword').
  function draw(ctx,x,y,size,opts={}){
    const p=opts.pose||{},kind=opts.kind==='messenger'||opts.kind==='traveller'?opts.kind:'knight';
    const palette=kind==='traveller'?{...TRAVELLER,...(opts.colors?{coat:opts.colors[0],trim:opts.colors[1]||TRAVELLER.trim}:{})}:null;
    const alpha=p.alpha??1;if(alpha<=0)return;
    const state={kind,palette,livery:opts.livery,paint:opts.paint,ready:p.ready||0,attack:p.attack||0,flash:p.flash||0,
      fall:p.fall||0,charge:opts.charge??opts.mode==='run',helmet:opts.helmet||null,shield:opts.shield||null,crest:opts.crest||null,seed:opts.seed||0,
      weapon:opts.weapon==='sword'?'sword':'lance',thrown:opts.thrown||null,bow:!!opts.bow};
    ctx.save();ctx.globalAlpha*=alpha;
    let unhorsed=null,thrown=null;
    // opts.kill (0..1): the horse killed under its rider collapses nose first, then rolls on its
    // side (the horse's own rig, poseAdd); opts.riderless: no rider in the saddle.
    const kill=opts.kill!=null?clamp(opts.kill,0,1):null,face=opts.facing>=0?1:-1;
    let poseAdd=null;
    if(kill!==null){
      // nose first about the hind feet, the knees folding; then the whole body sinks onto its folded
      // legs and its head lies on the ground (what would go under the ground is clipped)
      const a=ease(Math.min(1,kill/.4)),b=ease(Math.max(0,(kill-.4)/.6)),art=size*1.9/256;
      poseAdd={bodyPivot:{x:92,y:246},bodyRot:.32*a-.24*b,legs:[.9*b,.8*b,-.7*a-.5*b,-.6*a-.5*b],bend:[1.8*b,1.9*b,-2.2*a,-2.3*a],
        headRot:.7*a+.35*b,headY:30*a+40*b,headX:8*a+10*b,tail:.4*b};
      ctx.save();ctx.beginPath();ctx.rect(x-size*4,y-size*4,size*8,size*4+size*.012);ctx.clip();
      ctx.translate(0,62*b*art);
    }
    window.ConquerAnimals.drawAnimal('horse',ctx,x,y,size,{t:opts.t||0,seed:opts.seed||0,coat:opts.coat,poseAdd,
      facing:opts.facing,mode:opts.mode==='idle'?'idle':opts.mode||'idle',from:opts.from==='idle'?'idle':opts.from,blend:opts.blend,
      onBody:(c,info)=>{
        const o={...state,...info};
        if(kind==='knight')caparison(c,o);else if(kind==='traveller')travelCloth(c,o);else blanket(c,o);
        saddle(c,o,kind==='knight');
        if(kind==='traveller')bedroll(c,o);
        if(kind==='knight')crinet(c,o);else bridle(c,o);
        if(kill!==null)horseWounds(c,o,kill,opts.killedBy);
        if(opts.riderless)return;
        if(o.thrown)thrown=o;else if(o.fall>0)unhorsed=o;else rider(c,o);
      }});
    if(kill!==null)ctx.restore();
    if(thrown){
      const sp=thrown.sp,s=size*(sp.scale||1)/256;
      ctx.translate(x,y);ctx.scale(thrown.flip*s,s);ctx.translate(-sp.center.x,-sp.center.y);
      thrownRider(ctx,thrown);
    }
    if(unhorsed){
      // Same art space as drawAnimal, without the gait's bob and tilt: the ground stays put.
      const sp=unhorsed.sp,s=size*(sp.scale||1)/256;
      ctx.translate(x,y);ctx.scale(unhorsed.flip*s,s);ctx.translate(-sp.center.x,-sp.center.y);
      fallen(ctx,unhorsed);
    }
    ctx.restore();
  }
  // World3D card of a mounted figure: the same flat horse and rider, depth-tested with the horse's
  // body capsule (ConquerAnimals.capsule), which is also its collider. The walk is quantised like
  // ConquerAnimals.card (8 phases per cycle, real time), so the tile changes with every stride.
  // p: ground point, z: height above it, id: stable key, o: {kind, heading (world vector), mode
  // 'walk'|'idle', seed, coat, livery}. Facing comes from the camera, not from the route's sign.
  // Returns false when World3D is not collecting figures (the caller draws the 2D sprite instead).
  const CARD_SIZE=5.75,CARD_PHASES=8,WALK_HZ=1.6;
  // The 8 screen directions. Index 0 = E (the art's own facing), then clockwise on screen.
  const VIEW_NAMES=['E','SE','S','SW','W','NW','N','NE'];
  function viewOf(dx,dy){return VIEW_NAMES[((Math.round(Math.atan2(dy,dx)/(Math.PI/4))%8)+8)%8]}
  // The view of a heading h (world vector) at ground point p, measured on the ground as the camera sees
  // it: each screen axis is normalised by how long a unit ground step can get on it. The camera looks
  // down, so the screen squashes depth (y) about in half: the raw screen angle would round a road along
  // a world axis (~27 deg on screen) to E/W and the diagonal views would almost never show.
  function viewAt(p,h){
    const o=w2sRaw(p,0),X=w2sRaw({x:p.x+1,y:p.y},0),Y=w2sRaw({x:p.x,y:p.y+1},0);
    const a=X.x-o.x,b=Y.x-o.x,c=X.y-o.y,d=Y.y-o.y,A=Math.hypot(a,b)||1,B=Math.hypot(c,d)||1;
    return viewOf((a*h.x+b*h.y)/A,(c*h.x+d*h.y)/B);
  }
  // Off-profile views of the same figure (src/assets/mounted-views.js): the approved 2D art built in
  // Blender part by part (tools/blender/mounted_views.py), rendered per view and per stride phase,
  // traced back into the art's own units. Each region is filled in its part's colour (coat, livery or
  // the gear's own); each group is outlined like the 2D art (thick stroke under the fills, so only
  // the group's outer edge stays). Same scale and line weight as drawAnimal.
  const pathCache=new Map();
  const path2d=d=>{let p=pathCache.get(d);if(!p){p=new Path2D(d);pathCache.set(d,p)}return p};
  // One frame: regions by group, in the art's drawing order; arms regions (realm heraldry) get the
  // painted arms over their livery fill, like arms() in the 2D art.
  function paintFrame(g,set,frame,color,lw,paint){
    const groups=new Map();
    for(const r of frame){const part=set.parts[r[0]];let gr=groups.get(part.group);if(!gr)groups.set(part.group,gr={part,regions:[]});gr.regions.push(r)}
    for(const {part,regions} of groups.values()){
      if(part.outline){g.strokeStyle=color(part.outline);g.lineWidth=lw*2;for(const r of regions)g.stroke(path2d(r[1]))}
      for(const [i,d,box] of regions){
        g.fillStyle=color(set.parts[i].fill);g.fill(path2d(d),'evenodd');
        if(box&&paint){g.save();g.clip(path2d(d),'evenodd');paint(g,box[0],box[1],box[2],box[3]);g.restore()}
      }
    }
  }
  // Frame of a pose: idle, a walk phase (p0..p7) or, for the knight's charge, a run phase (r0..r7).
  function frameIndex(set,o,phase){
    const name=phase===null?'idle':(o.mode==='run'&&set.poses.includes('r0')?'r':'p')+phase;
    const i=set.poses.indexOf(name);return i<0?0:i;
  }
  function artView(g,x,y,size,o,view,phase){
    // Only the kinds built in Blender have off-profile views (the traveller keeps the profile).
    const set=o.kind==='traveller'?null:window.ConquerMountedViews?.[o.kind==='knight'?'knight':'messenger'],V=set?.views?.[view];
    const sp=window.ConquerAnimals?.SPECIES?.horse;if(!V||!sp)return false;
    const fi=frameIndex(set,o,phase),frame=V.frames[fi]||V.frames[0];
    const coat=sp.coatColors?.[o.coat]||sp.colors,L=o.livery||{main:'#b53636',alt:'#eac15b'};
    const color=t=>t.startsWith('coat:')?coat[t.slice(5)]:t==='livery:main'?L.main:t==='livery:alt'?L.alt:t==='outline'?OUTLINE:t;
    const S=size*(sp.scale||1),s=S/256,lw=Math.max(.55,S/90)/s;
    g.save();g.translate(x,y);g.scale(s,s);
    g.fillStyle='rgba(30,40,20,.22)';g.beginPath();g.ellipse(0,-2,V.shadow,12,0,0,Math.PI*2);g.fill();
    g.lineJoin='round';g.lineCap='round';
    paintFrame(g,set,frame,color,lw,o.paint);
    // The knight's equipment: shield, helmet (with mantling) and crest, each traced with the base in
    // place, so only its visible part is painted over it. The crest rides the helmet's top.
    if(set.layers){
      const helmet=o.helmet&&o.helmet!=='greathelm'&&set.layers['helmet:'+o.helmet]?o.helmet:'greathelm';
      const layer=(name,dy=0)=>{const f=set.layers[name]?.[view]?.[fi];if(!f)return;
        if(dy){g.save();g.translate(0,dy)}paintFrame(g,set,f,color,lw,o.paint);if(dy)g.restore()};
      layer('shield:'+(o.shield&&set.layers['shield:'+o.shield]?o.shield:'default'));
      layer('helmet:'+helmet);
      layer('crest:'+crestKind(o),(HELMET_TOP[helmet]??4)-HELMET_TOP.greathelm);
    }
    g.restore();
    return true;
  }
  function card(p,z,id,o={}){
    const W=window.ConquerWorld3D,A=window.ConquerAnimals;
    if(!W?.figure||!A?.capsule||typeof w2s!=='function'||typeof w2sRaw!=='function')return false;
    const h=o.heading&&Math.hypot(o.heading.x,o.heading.y)>1e-6?o.heading:{x:1,y:0};
    const view=viewAt(p,h);
    const moving=o.mode==='walk',seed=o.seed||0;
    const c=moving?performance.now()/1000*WALK_HZ+seed/(Math.PI*2):0;
    const phase=moving?Math.floor((c-Math.floor(c))*CARD_PHASES):null;
    const key=['mounted',o.kind||'knight',o.coat||'',o.livery?JSON.stringify(o.livery):'',view,phase===null?'idle':phase,o.colors?o.colors.join(','):''].join('|');
    const paint=g=>{
      const s=w2s({x:0,y:0},0),size=Math.max(1.5,State.view.scale*CARD_SIZE);
      // Profile (E/W): the approved hand-drawn art itself, with its gait at this stride phase. The other
      // six views come from the same art built in 3D (artView); without them, the nearest profile.
      if(view!=='E'&&view!=='W'&&artView(g,s.x,s.y,size,o,view,phase))return;
      const t=phase===null?0:(phase+.5)/CARD_PHASES/WALK_HZ;
      draw(g,s.x,s.y,size,{kind:o.kind,coat:o.coat,livery:o.livery,colors:o.colors,mode:moving?'walk':'idle',from:moving?'walk':'idle',
        blend:1,t,seed:0,facing:view==='E'||view==='NE'||view==='SE'?1:-1});
    };
    // The horse and rider are a box collider (oriented, half-width = the body's radius), not a capsule.
    // Each view is traced in its own direction, so the tile is never mirrored.
    return W.figure(p,z,key,paint,id,false,{span:1,capsule:{...A.capsule('horse',CARD_SIZE,h),box:true},top:{kind:o.kind||'knight',coat:o.coat||'',livery:o.livery||null}});
  }
  // drawView: one of the 8 views (Asset Lab, comparisons); E/W are the 2D art, the rest artView.
  // Vehicles (src/assets/mounted-views.js 'vehicle:cart|wagon|coach', tools/blender/wagon_views.py): one of
  // the six off-profile views of the card settlement-vehicles.js paints (vehicle, team, driver), then the
  // cargo items as layers in slot order. x,y = ground under the middle of the bed; size as drawWagon.
  // o: {vehicle, view, phase (null idle, 0..7), team:[{coat}], cargo:[kinds]}. False without the view.
  function drawVehicleView(g,x,y,size,o){
    const set=window.ConquerMountedViews?.['vehicle:'+o.vehicle],V=set?.views?.[o.view];
    const sp=window.ConquerAnimals?.SPECIES?.horse;if(!V||!sp)return false;
    const fi=o.phase===null||o.phase===undefined?0:Math.max(0,set.poses.indexOf('p'+o.phase));
    const color=t=>{
      if(t.startsWith('coat@')){const i=+t.slice(5,t.indexOf(':')),c=sp.coatColors?.[o.team?.[i]?.coat]||sp.colors;return c[t.slice(t.indexOf(':')+1)]}
      return t==='outline'?OUTLINE:t;
    };
    const S=size*(sp.scale||1),s=S/256,lw=Math.max(.55,S/90)/s;
    // The driver is the game's own 2D villager (o.driver(ctx,x,y,size), as drawWagon's), at the view's
    // seat anchor; the board top hides his legs. Behind the vehicle's middle he is drawn first, so the
    // boards, the load and the team cover him; in front, last. The carter walks at the horse's head.
    const A=V.anchor,person=A&&o.driver?()=>{
      g.save();
      if(A.kind==='seat'){g.beginPath();g.rect(x-1e5,y-1e5,2e5,1e5+A.clip*s);g.clip()}
      o.driver(g,x+A.at[0]*s,y+A.at[1]*s,size);
      g.restore();
    }:null;
    if(person&&A.behind)person();
    g.save();g.translate(x,y);g.scale(s,s);g.lineJoin='round';g.lineCap='round';
    paintFrame(g,set,V.frames[fi]||V.frames[0],color,lw,null);
    const cargo=(o.cargo||[]).slice(0,6),n=cargo.length;
    cargo.forEach((kind,i)=>{const f=set.layers?.[`cargo:${n}:${i}:${kind}`]?.[o.view]?.[0];if(f)paintFrame(g,set,f,color,lw,null)});
    g.restore();
    if(person&&!A.behind)person();
    return true;
  }
  // o.view, o.phase (null = idle, else 0..7), o.mode ('walk' default, 'run' = the knight's charge).
  const RUN_HZ=2.2;
  function drawView(g,x,y,size,o={}){
    const view=o.view||'E',phase=o.phase??null,mode=phase===null?'idle':o.mode==='run'?'run':'walk';
    if(view!=='E'&&view!=='W'&&artView(g,x,y,size,{...o,mode},view,phase))return true;
    draw(g,x,y,size,{...o,mode,from:mode,blend:1,t:phase===null?0:(phase+.5)/CARD_PHASES/(mode==='run'?RUN_HZ:WALK_HZ),
      seed:o.seed||0,facing:view==='E'||view==='NE'||view==='SE'?1:-1});
    return true;
  }
  // Stride phase (0..7) of a gait clock t, as drawAnimal cycles it (walk t*1.6, run t*2.2 per second).
  const phaseOf=(t,mode)=>{const c=t*(mode==='run'?RUN_HZ:WALK_HZ);return Math.floor((c-Math.floor(c))*CARD_PHASES)};
  window.ConquerMounted2D={draw,drawView,drawVehicleView,card,lanceGeometry,VIEW_NAMES,viewOf,viewAt,phaseOf};
})();
