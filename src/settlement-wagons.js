'use strict';
// CONQUER wagons: a modular vehicle drawn in the same side view as the
// animals (art faces right, mirrored for facing -1) with a shallow 3/4 depth
// so the load reads. Modules: chassis (cart / wagon / noble carriage),
// team (0–2 horses, or a pair of oxen under a yoke, from ConquerAnimals),
// canvas tilt (the covered wagon), driver (caller-drawn on the seat anchor)
// and cargo slots. Art units match animal art units, so a wagon and its team
// share one size. The small means of the scale (D-CARGO-261221) live here too:
// a string of pack mules with saddlebags led by a muleteer, and the porter's
// back basket or sack. Classic script; layout maths is pure.
(function(){
  // Far side of the vehicle appears up-right of the near side.
  const DEPTH={x:10,y:-16};
  // Wagon art is authored compact and drawn 1.6x the animal art unit, so a
  // bed is longer than the horse pulling it.
  const WAGON_SCALE=1.6;
  const CHASSIS={
    cart:{bed:[-70,70],floor:-80,boardTop:-110,wheels:[{x:0,r:52}],seat:null,hitchY:-84},
    wagon:{bed:[-105,105],floor:-80,boardTop:-110,wheels:[{x:-68,r:44},{x:68,r:36}],seat:{x:86,y:-128,driverY:-96},hitchY:-70},
    // Closed coach: the cabin replaces the bed, so it carries no cargo.
    carriage:{bed:[-62,42],floor:-74,boardTop:-74,wheels:[{x:-50,r:50},{x:74,r:36}],seat:{x:84,y:-132,driverY:-100},hitchY:-60,
      cabin:{x0:-58,x1:40,bottom:-70,top:-168}}
  };
  const CARGO={
    // w/h in art units; drawn with the base centred on the bed floor.
    sack:{w:40,h:54},crate:{w:46,h:44},barrel:{w:40,h:54},hay:{w:54,h:40},logs:{w:80,h:40},stone:{w:44,h:34}
  };
  const COLORS={wood:'#9a6a3f',woodDark:'#6f4a2b',woodLight:'#b98652',line:'#3e2a17',iron:'#55595d',ironLight:'#7c8186',
    leather:'#4a3020',lacquer:'#6a2430',lacquerDark:'#3e161d',trim:'#c9a24b',glass:'#2a333c',velvet:'#4f1a2a',
    sack:'#c9a46e',sackDark:'#a8834f',hay:'#e2c25a',hayDark:'#b99a3a',stone:'#9a9893',stoneDark:'#77756f',barrel:'#8a5a35',log:'#8b6a45',logEnd:'#c9a66f',
    canvas:'#e6dcc3',canvasLight:'#f2ebda',canvasShade:'#c9bc9f',canvasDark:'#3a2e22',hoop:'#a89878',
    wool:'#8f5a3a',woolDark:'#6e4229',stripe:'#d8b46a',stripe2:'#3f5a6b',pad:'#4d3a28',strap:'#3a2617',
    wicker:'#b58a52',wickerDark:'#7f5c32',rope:'#a08a62'};
  // The team stands this far ahead of the bed front (art units).
  const HITCH_GAP=40,HORSE_REAR=54,HORSE_CENTER=134;
  // Draught and pack beasts (settlement-animals.js art): rear of the body, art centre and ground
  // line, front of the head, in-world scale; the ox also where its yoke rests on the neck.
  const TEAMS={horse:{rear:HORSE_REAR,center:HORSE_CENTER,ground:246,front:252,scale:1.9},
    ox:{rear:38,center:134,ground:244,front:272,scale:2,yoke:{x:204,y:80}},
    mule:{rear:48,center:134,ground:246,front:254,scale:1.6}};
  const teamOf=s=>s==='ox'?'ox':'horse';

  // Pure layout: where every module sits for a given spec, in art units with
  // the origin on the ground under the middle of the bed.
  function wagonLayout(spec={}){
    const chassis=CHASSIS[spec.chassis]||CHASSIS.wagon;
    const [bx0,bx1]=chassis.bed;
    const items=chassis.cabin?[]:(spec.cargo||[]).filter(k=>CARGO[k]).slice(0,6);
    // Back row fills first (it sits deeper), the front row takes the rest.
    const backCount=Math.min(items.length,Math.ceil(items.length/2)||0);
    const rows=[items.slice(0,backCount),items.slice(backCount)];
    const cargo=[];
    rows.forEach((row,r)=>{
      const span=bx1-bx0-24,depth=r===0?.7:.15;
      row.forEach((kind,i)=>cargo.push({kind,row:r,
        x:bx0+12+span*(i+.5)/row.length+DEPTH.x*depth,
        // Loads are heaped: they rest above the floor so they show over the sides.
        y:chassis.boardTop+18+DEPTH.y*depth}));
    });
    const teamCount=Math.max(0,Math.min(2,spec.team?.length??0));
    // The team (horses, or oxen: teamSpecies) keeps the same gap to the bed whatever its size.
    const species=teamOf(spec.teamSpecies),T=TEAMS[species],r=T.scale/TEAMS.horse.scale;
    const horseX=bx1*WAGON_SCALE+HITCH_GAP+(T.center-T.rear)*r;
    const horses=[];
    // Far horse first (drawn behind), near horse last.
    if(teamCount===2)horses.push({x:horseX+DEPTH.x*1.6,y:DEPTH.y*1.6,far:true,index:1});
    if(teamCount>=1)horses.push({x:horseX,y:0,far:false,index:0});
    // front: where the composition ends ahead (the leading muzzle and a margin), horse units.
    const front=horses.length?Math.max(...horses.map(h=>h.x))+(T.front-T.center)*r+14:null;
    return{chassis,bed:[bx0,bx1],cargo,horses,seat:chassis.seat,species,front};
  }
  // Wheel turn for a travelled distance (art units) — rolling without slip.
  const wheelAngle=(distance,r)=>distance/r;

  const lerp=(a,b,k)=>a+(b-a)*k;
  function poly(ctx,pts,fill,line,lw){
    ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.closePath();
    ctx.fillStyle=fill;ctx.fill();if(line){ctx.strokeStyle=line;ctx.lineWidth=lw;ctx.lineJoin='round';ctx.stroke()}
  }
  function drawWheel(ctx,cx,cy,r,angle,lw,far){
    const c=COLORS;
    ctx.save();ctx.translate(cx,cy);
    ctx.fillStyle=far?'#2f3133':c.iron;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=far?c.woodDark:c.wood;ctx.beginPath();ctx.arc(0,0,r*.86,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=far?'#4a3420':c.woodDark;ctx.beginPath();ctx.arc(0,0,r*.72,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=far?c.woodDark:c.woodLight;ctx.lineWidth=Math.max(lw*1.4,r*.09);ctx.lineCap='round';
    for(let i=0;i<10;i++){
      const a=angle+i*Math.PI/5;
      ctx.beginPath();ctx.moveTo(Math.cos(a)*r*.18,Math.sin(a)*r*.18);ctx.lineTo(Math.cos(a)*r*.76,Math.sin(a)*r*.76);ctx.stroke();
    }
    ctx.fillStyle=far?'#2f3133':c.ironLight;ctx.beginPath();ctx.arc(0,0,r*.2,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=c.line;ctx.lineWidth=lw;
    ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,r*.2,0,Math.PI*2);ctx.stroke();
    ctx.restore();
  }
  function drawCargo(ctx,item,lw){
    const c=COLORS,{w,h}=CARGO[item.kind],x=item.x,y=item.y;
    switch(item.kind){
      case 'sack':
        ctx.beginPath();ctx.moveTo(x-w*.5,y);ctx.bezierCurveTo(x-w*.62,y-h*.6,x-w*.3,y-h*.9,x-w*.12,y-h*.86);
        ctx.lineTo(x-w*.2,y-h);ctx.lineTo(x+w*.2,y-h);ctx.lineTo(x+w*.12,y-h*.86);
        ctx.bezierCurveTo(x+w*.3,y-h*.9,x+w*.62,y-h*.6,x+w*.5,y);ctx.closePath();
        ctx.fillStyle=item.row?c.sack:c.sackDark;ctx.fill();ctx.strokeStyle=c.line;ctx.lineWidth=lw;ctx.stroke();
        ctx.beginPath();ctx.moveTo(x-w*.14,y-h*.86);ctx.lineTo(x+w*.14,y-h*.86);ctx.stroke();break;
      case 'crate':
        poly(ctx,[[x-w/2,y],[x-w/2,y-h],[x+w/2,y-h],[x+w/2,y]],item.row?c.woodLight:c.wood,c.line,lw);
        ctx.beginPath();ctx.moveTo(x-w/2,y-h/2);ctx.lineTo(x+w/2,y-h/2);ctx.moveTo(x-w/2,y);ctx.lineTo(x+w/2,y-h);ctx.stroke();break;
      case 'barrel':
        ctx.beginPath();ctx.moveTo(x-w*.42,y);ctx.quadraticCurveTo(x-w*.58,y-h/2,x-w*.42,y-h);ctx.lineTo(x+w*.42,y-h);
        ctx.quadraticCurveTo(x+w*.58,y-h/2,x+w*.42,y);ctx.closePath();
        ctx.fillStyle=c.barrel;ctx.fill();ctx.strokeStyle=c.line;ctx.lineWidth=lw;ctx.stroke();
        ctx.strokeStyle=c.iron;ctx.lineWidth=lw*1.6;
        for(const k of [.22,.78]){ctx.beginPath();ctx.moveTo(x-w*.5,y-h*k);ctx.lineTo(x+w*.5,y-h*k);ctx.stroke()}break;
      case 'hay':
        poly(ctx,[[x-w/2,y],[x-w/2,y-h],[x+w/2,y-h],[x+w/2,y]],item.row?c.hay:c.hayDark,c.line,lw);
        ctx.strokeStyle=c.hayDark;ctx.beginPath();
        for(let i=1;i<4;i++){ctx.moveTo(x-w/2+3,y-h*i/4);ctx.lineTo(x+w/2-3,y-h*i/4)}ctx.stroke();
        ctx.strokeStyle=c.leather;ctx.lineWidth=lw*1.3;ctx.beginPath();ctx.moveTo(x-w*.2,y);ctx.lineTo(x-w*.2,y-h);ctx.moveTo(x+w*.2,y);ctx.lineTo(x+w*.2,y-h);ctx.stroke();break;
      case 'logs':
        for(const [dx,dy] of [[-.25,0],[.25,0],[0,-1]]){
          const lx=x+dx*w*.5,ly=y-h*.25+dy*h*.48,rr=h*.27;
          poly(ctx,[[lx-w*.5,ly-rr],[lx+w*.5,ly-rr],[lx+w*.5,ly+rr],[lx-w*.5,ly+rr]],c.log,c.line,lw);
          ctx.fillStyle=c.logEnd;ctx.beginPath();ctx.ellipse(lx+w*.5,ly,rr*.5,rr,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle=c.line;ctx.stroke();
        }break;
      case 'stone':
        poly(ctx,[[x-w*.5,y],[x-w*.42,y-h*.8],[x-w*.1,y-h],[x+w*.38,y-h*.86],[x+w*.5,y]],item.row?c.stone:c.stoneDark,c.line,lw);break;
    }
  }
  function drawBoard(ctx,x0,x1,top,bottom,fill,lw,dark){
    const c=COLORS;
    poly(ctx,[[x0,bottom],[x0,top],[x1,top],[x1,bottom]],fill,c.line,lw);
    ctx.strokeStyle=dark?'rgba(0,0,0,.25)':c.woodDark;ctx.lineWidth=lw;
    ctx.beginPath();for(let k=1;k<3;k++){const y=lerp(top,bottom,k/3);ctx.moveTo(x0,y);ctx.lineTo(x1,y)}ctx.stroke();
    ctx.fillStyle=dark?'rgba(0,0,0,.25)':c.woodDark;
    for(const px of [x0,(x0+x1)/2,x1])ctx.fillRect(px-3,top,6,bottom-top);
  }
  // Noble carriage cabin: far side and roof in depth, then the near side with its
  // gilt trim, two windows and the crest door.
  function drawCabin(ctx,cab,lw){
    const c=COLORS,{x0,x1,bottom,top}=cab,D=DEPTH;
    poly(ctx,[[x0,top],[x0+D.x,top+D.y],[x1+D.x,top+D.y],[x1,top]],c.lacquerDark,c.line,lw);         // roof
    poly(ctx,[[x1,bottom],[x1,top],[x1+D.x,top+D.y],[x1+D.x,bottom+D.y]],c.lacquerDark,c.line,lw);   // front
    poly(ctx,[[x0+6,bottom+10],[x0,bottom-14],[x0,top],[x1,top],[x1,bottom-14],[x1-6,bottom+10]],c.lacquer,c.line,lw);
    poly(ctx,[[x0-4,top+2],[x0-4,top-8],[x1+4,top-8],[x1+4,top+2]],c.lacquerDark,c.line,lw);         // roof cornice
    ctx.strokeStyle=c.trim;ctx.lineWidth=lw*1.6;
    ctx.beginPath();ctx.moveTo(x0,bottom-14);ctx.lineTo(x1,bottom-14);ctx.moveTo(x0,top+6);ctx.lineTo(x1,top+6);ctx.stroke();
    const mid=(x0+x1)/2,wy0=top+16,wy1=top+50;
    for(const [a,b] of [[x0+8,mid-20],[mid+20,x1-8]])poly(ctx,[[a,wy1],[a,wy0],[b,wy0],[b,wy1]],c.glass,c.trim,lw*1.2);
    poly(ctx,[[mid-16,bottom-16],[mid-16,top+12],[mid+16,top+12],[mid+16,bottom-16]],c.lacquerDark,c.trim,lw);   // door
    poly(ctx,[[mid-10,top+48],[mid-10,top+18],[mid+10,top+18],[mid+10,top+48]],c.glass,null,lw);
    poly(ctx,[[mid-7,bottom-36],[mid-7,bottom-52],[mid+7,bottom-52],[mid+7,bottom-36]],c.velvet,c.trim,lw);       // crest
    for(const fx of [x0,x1])poly(ctx,[[fx-4,top-8],[fx-4,top-16],[fx+4,top-16],[fx+4,top-8]],c.trim,c.line,lw);  // finials
  }

  // opts: facing ±1, t (s), distance (art units travelled), moving (bool),
  // chassis 'cart'|'wagon'|'carriage', team [{coat}], cargo [kinds],
  // driver(ctx, x, y, size) draws the figure at the seat anchor (screen space).
  function drawWagon(ctx,x,y,size,opts={}){
    const A=window.ConquerAnimals,c=COLORS;
    const horseScale=A?.SPECIES?.horse?.scale||1,u=size*horseScale/256,K=WAGON_SCALE;
    const facing=opts.facing>=0?1:-1,lay=wagonLayout(opts),ch=lay.chassis,[bx0,bx1]=lay.bed;
    const lw=Math.max(.55,size/90)/(u*K),distance=opts.distance||0,moving=!!opts.moving;
    const bob=moving?Math.sin(distance*.18)*1.2:0;
    const horseT=moving?(opts.t||0):0;
    const toScreen=(ax,ay)=>({x:x+facing*ax*u,y:y+ay*u});
    // Team ahead of the wagon, far horse behind everything else. Oxen only where the animal
    // painter knows them (an older cached settlement-animals.js keeps the horses).
    const species=A?.SPECIES?.[lay.species]?lay.species:'horse',ox=species==='ox';
    const T=TEAMS[species],r=T.scale/TEAMS.horse.scale;
    // An art point of a team animal, in the wagon's horse units (origin under the wagon, y down).
    const teamPoint=(h,ax,ay)=>({x:h.x+(ax-T.center)*r,y:h.y+(ay-T.ground)*r});
    const horses=lay.horses.map(h=>({...h,coat:opts.team?.[h.index]?.coat}));
    const drawHorse=h=>{
      const p=toScreen(h.x,h.y);
      A?.drawAnimal(species,ctx,p.x,p.y,size,{t:horseT+h.index*.12,mode:'walk',facing,coat:h.coat,seed:h.index});
    };
    for(const h of horses)if(h.far){drawHorse(h);if(ox)drawYokeBow(ctx,toScreen,teamPoint(h,T.yoke.x,T.yoke.y),u*r)}
    ctx.save();
    ctx.translate(x,y);ctx.scale(facing*u*K,u*K);
    // Far wheels.
    for(const w of ch.wheels)drawWheel(ctx,w.x+DEPTH.x,-w.r+DEPTH.y,w.r,wheelAngle(distance,w.r),lw,true);
    ctx.translate(0,bob);
    // Hitch: pole from the bed front to the team, traces to each collar; with oxen the pole runs
    // up between the pair to the middle of the yoke.
    if(horses.length){
      const near=lay.horses[lay.horses.length-1],hx=near.x;
      const yk=ox?teamPoint(near,T.yoke.x,T.yoke.y):null;
      const tx=ox?(yk.x+DEPTH.x*.8)/K:(hx+52)/K,ty=ox?(yk.y+DEPTH.y*.8+12)/K:-112/K;
      ctx.strokeStyle=c.woodDark;ctx.lineWidth=7;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(bx1-6,ch.hitchY);ctx.lineTo(tx,ty);ctx.stroke();
      ctx.strokeStyle=c.line;ctx.lineWidth=lw;ctx.stroke();
    }
    // Far board (inner face), cargo, seat + driver, near board — or the carriage cabin.
    if(ch.cabin){
      // Perch under the cabin, from the rear wheel to the coachman's box.
      poly(ctx,[[ch.wheels[0].x,-ch.wheels[0].r-4],[ch.wheels[1].x+8,-ch.wheels[1].r-6],[ch.wheels[1].x+8,-ch.wheels[1].r+2],[ch.wheels[0].x,-ch.wheels[0].r+4]],c.lacquerDark,c.line,lw);
      drawCabin(ctx,ch.cabin,lw);
    }else{
      ctx.save();ctx.translate(DEPTH.x,DEPTH.y);drawBoard(ctx,bx0,bx1,ch.boardTop,ch.floor,c.woodDark,lw,true);ctx.restore();
      poly(ctx,[[bx0,ch.floor],[bx0+DEPTH.x,ch.floor+DEPTH.y],[bx1+DEPTH.x,ch.floor+DEPTH.y],[bx1,ch.floor]],c.woodDark,c.line,lw);
      // Under a canvas tilt the load is out of sight.
      if(!opts.covered)for(const item of lay.cargo)drawCargo(ctx,item,lw);
    }
    if(ch.seat){
      const s=ch.seat;
      poly(ctx,[[s.x-18,s.y],[s.x-18,s.y-6],[s.x+18+DEPTH.x*.6,s.y-6+DEPTH.y*.6],[s.x+18+DEPTH.x*.6,s.y+DEPTH.y*.6]],c.woodLight,c.line,lw);
      // Post from the seat down into the bed.
      ctx.fillStyle=c.woodDark;ctx.fillRect(s.x-3,s.y,6,ch.boardTop-s.y);
    }
    ctx.restore();
    if(lay.seat&&opts.driver){
      // Seated: the anchor sits below the board top, which hides the legs.
      const s=toScreen(lay.seat.x*K,(lay.seat.driverY+bob)*K);
      opts.driver(ctx,s.x,s.y,size);
    }
    ctx.save();
    ctx.translate(x,y);ctx.scale(facing*u*K,u*K);ctx.translate(0,bob);
    // End boards then the near board (an open bed only), then the canvas tilt over it.
    if(!ch.cabin){
      for(const ex of [bx0,bx1])
        poly(ctx,[[ex,ch.floor],[ex,ch.boardTop],[ex+DEPTH.x,ch.boardTop+DEPTH.y],[ex+DEPTH.x,ch.floor+DEPTH.y]],c.wood,c.line,lw);
      drawBoard(ctx,bx0,bx1,ch.boardTop,ch.floor+8,c.wood,lw,false);
      if(opts.covered)drawTilt(ctx,ch,lw);
    }
    ctx.translate(0,-bob);
    // Near wheels.
    for(const w of ch.wheels)drawWheel(ctx,w.x,-w.r,w.r,wheelAngle(distance,w.r),lw,false);
    ctx.restore();
    // Near horse in front, with a leather collar band; the near ox, then the yoke over both necks.
    for(const h of horses)if(!h.far){
      drawHorse(h);
      if(ox){
        const far=horses.find(f=>f.far),a=teamPoint(h,T.yoke.x,T.yoke.y);
        drawYokeBeam(ctx,toScreen,a,far?teamPoint(far,T.yoke.x,T.yoke.y):{x:a.x+DEPTH.x*1.6,y:a.y+DEPTH.y*1.6},u*r);
        drawYokeBow(ctx,toScreen,a,u*r);
        continue;
      }
      const a=toScreen(h.x+60,-150),b=toScreen(h.x+74,-100);
      ctx.strokeStyle=c.leather;ctx.lineWidth=Math.max(1,8*u);ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    }
  }
  // ---------- ox yoke
  // A wooden neck yoke: one beam across both necks (seen nearly end-on: it runs in depth, from the
  // near ox to the far one) and a bow round each neck, seen edge-on as a bar from the beam down
  // under the throat. p, q: yoke points (wagon horse units); k: px per ox art unit.
  function outlined(ctx,pts,color,w,k){
    for(const [col,ww] of [[COLORS.line,w+Math.max(1.2,2.2*k)],[color,w]]){
      ctx.strokeStyle=col;ctx.lineWidth=ww;ctx.lineCap='round';ctx.lineJoin='round';
      ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();
    }
  }
  function drawYokeBeam(ctx,toScreen,p,q,k){
    const dx=q.x-p.x,dy=q.y-p.y,L=Math.hypot(dx,dy)||1,ex=dx/L*16,ey=dy/L*16;
    outlined(ctx,[toScreen(p.x-ex,p.y-ey),toScreen(q.x+ex,q.y+ey)],COLORS.wood,Math.max(1.5,15*k),k);
    // End grain of the beam on the near end.
    const e=toScreen(p.x-ex,p.y-ey);
    ctx.fillStyle=COLORS.logEnd;ctx.strokeStyle=COLORS.line;ctx.lineWidth=Math.max(.5,1.2*k);
    ctx.beginPath();ctx.ellipse(e.x,e.y,Math.max(.8,6*k),Math.max(.8,7*k),0,0,Math.PI*2);ctx.fill();ctx.stroke();
  }
  function drawYokeBow(ctx,toScreen,p,k){
    outlined(ctx,[toScreen(p.x+2,p.y+4),toScreen(p.x+9,p.y+24),toScreen(p.x+6,p.y+44)],COLORS.woodDark,Math.max(1,5*k),k);
  }
  // ---------- canvas tilt (covered wagon)
  // L2 families on the move (D-CARGO-261221): a canvas over hoops from the rear of the bed to just
  // behind the driver's seat. Seen from the side the end hoops lean out and stand higher than the
  // middle, which sags a little between them; over the near side the lit top of the vault, then
  // the front end with the dark mouth of the wagon. Wagon art units (y up negative), ends at x0/x1.
  const TILT={x0:-104,x1:58,lean:14,end:-210,sag:-186,top:{x:6,y:-30},hoops:5};
  function drawTilt(ctx,ch,lw){
    const c=COLORS,{x0,x1,lean,end,sag,top}=TILT,bottom=ch.boardTop,N=16;
    const P0={x:x0-lean,y:end},C={x:(x0+x1)/2,y:sag},P2={x:x1+lean,y:end};
    // The near top edge (a quadratic curve) and a point of it, t 0 (rear) .. 1 (front).
    const B=t=>({x:(1-t)*(1-t)*P0.x+2*(1-t)*t*C.x+t*t*P2.x,y:(1-t)*(1-t)*P0.y+2*(1-t)*t*C.y+t*t*P2.y});
    const edge=Array.from({length:N+1},(_,i)=>B(i/N)),back=edge.map(p=>({x:p.x+top.x,y:p.y+top.y}));
    const pts=list=>list.map(p=>[p.x,p.y]);
    // Lit top of the vault, rounded over the rear hoop.
    poly(ctx,[...pts(edge),...pts(back.slice().reverse()),[P0.x-6,P0.y+top.y*.45]],c.canvasLight,c.line,lw);
    ctx.strokeStyle=c.hoop;ctx.lineWidth=lw*1.3;ctx.lineCap='round';ctx.beginPath();
    for(let i=1;i<TILT.hoops-1;i++){const p=B(i/(TILT.hoops-1));
      ctx.moveTo(p.x,p.y);ctx.quadraticCurveTo(p.x-6,p.y+top.y*.55,p.x+top.x,p.y+top.y)}
    ctx.stroke();
    // Front end, leaning forward: canvas round the dark mouth of the wagon.
    const f0=edge[N],f1=back[N],fb={x:x1+DEPTH.x,y:bottom+DEPTH.y};
    const mouth=[[x1,bottom],[f0.x,f0.y],[f0.x+10,f0.y+top.y*.5],[f1.x,f1.y],[fb.x+4,fb.y]];
    poly(ctx,mouth,c.canvasShade,c.line,lw);
    const cx=mouth.reduce((n,p)=>n+p[0],0)/mouth.length,cy=mouth.reduce((n,p)=>n+p[1],0)/mouth.length;
    poly(ctx,mouth.map(([px,py])=>[cx+(px-cx)*.62,cy+(py-cy)*.72]),c.canvasDark,null,lw);
    // Near side: canvas from the board top to the top edge, a hoop under each seam, lashed down.
    poly(ctx,[[x0,bottom],...pts(edge),[x1,bottom]],c.canvas,c.line,lw);
    ctx.save();ctx.beginPath();ctx.moveTo(x0,bottom);edge.forEach(p=>ctx.lineTo(p.x,p.y));ctx.lineTo(x1,bottom);ctx.closePath();ctx.clip();
    ctx.fillStyle='rgba(90,70,40,.14)';ctx.beginPath();edge.forEach((p,i)=>i?ctx.lineTo(p.x,p.y+12):ctx.moveTo(p.x,p.y+12));
    for(let i=N;i>=0;i--)ctx.lineTo(edge[i].x,edge[i].y-2);ctx.closePath();ctx.fill();ctx.restore();
    ctx.strokeStyle=c.hoop;ctx.lineWidth=lw;ctx.beginPath();
    for(let i=1;i<TILT.hoops-1;i++){const t=i/(TILT.hoops-1),p=B(t);ctx.moveTo(x0+(x1-x0)*t,bottom-2);ctx.lineTo(p.x,p.y+3)}
    ctx.stroke();
    ctx.strokeStyle=c.rope;ctx.lineWidth=lw*1.5;ctx.beginPath();ctx.moveTo(x0+2,bottom-8);ctx.lineTo(x1-2,bottom-8);
    for(let i=0;i<TILT.hoops;i++){const hx=x0+(x1-x0)*i/(TILT.hoops-1);ctx.moveTo(hx,bottom-8);ctx.lineTo(hx+(i===TILT.hoops-1?-3:3),bottom+2)}
    ctx.stroke();
  }

  // ---------- pack mules (bisacce) and the porter: the small means of the scale (D-CARGO-261221)
  // What a mule or a porter shows of its load: the kind of the first cargo piece and how full the
  // bags are (pieces out of `slots`); no pieces = the empty way back.
  function packLoad(cargo,slots=3){
    const list=(cargo||[]).filter(k=>CARGO[k]);
    return{kind:list[0]||null,full:Math.max(0,Math.min(1,list.length/slots))};
  }
  // A string of one or two mules in single file. Horse units (as a wagon team), origin on the
  // ground under the lead mule; the muleteer walks at its head on the near side, the second mule is
  // tied to the lead mule's pack saddle.
  const MULE_GAP=176;
  function packLayout(spec={}){
    const n=Math.max(1,Math.min(2,spec.team?.length||1)),T=TEAMS.mule,r=T.scale/TEAMS.horse.scale;
    const mules=Array.from({length:n},(_,i)=>({x:-i*MULE_GAP,index:i}));
    const leader={x:(T.front-T.center)*r+24,dy:-.09};      // dy: villager base, in team sizes
    return{mules,leader,x0:-(n-1)*MULE_GAP-(T.center-T.rear)*r-12,x1:leader.x+46};
  }
  // A slack rope between two screen points.
  function rope(ctx,a,b,w){
    const sag=Math.hypot(b.x-a.x,b.y-a.y)*.18;
    ctx.strokeStyle=COLORS.strap;ctx.lineWidth=Math.max(.6,w);ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo((a.x+b.x)/2,(a.y+b.y)/2+sag,b.x,b.y);ctx.stroke();
  }
  // Pack saddle and saddlebags, drawn in the mule's art space (drawAnimal onBody: it follows the
  // gait). The far bag's top shows over the back when the bags are stuffed; the near bag hangs
  // over the flank, striped wool; a top load (logs, a keg, a crate) rides between the arches.
  function packGear(g,o,load){
    const c=COLORS,lw=o.lw,f=load.full,line=(pts,col,w)=>{g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.beginPath();
      pts.forEach(([px,py],i)=>i?g.lineTo(px,py):g.moveTo(px,py));g.stroke()};
    // Breeching round the rump and breast strap across the chest.
    line([[100,98],[84,108],[64,124]],c.strap,lw*2.2);
    line([[154,96],[182,108],[206,126]],c.strap,lw*2.2);
    if(f>0){const top=86-26*f;
      poly(g,[[106,92],[106,top+10],[118,top+2],[138,top],[150,top+6],[152,92]],c.woolDark,c.line,lw)}
    poly(g,[[96,98],[158,96],[156,82],[98,84]],c.pad,c.line,lw);
    poly(g,[[100,86],[110,86],[112,62],[103,64]],c.woodDark,c.line,lw);        // rear arch
    poly(g,[[146,86],[156,86],[157,64],[148,62]],c.woodDark,c.line,lw);        // front arch
    if(f>0)topLoad(g,load.kind,lw);
    // Near bag: down to the belly when stuffed, limp on the way back.
    const h=48+34*f;
    const bag=()=>{g.beginPath();g.moveTo(94,88);g.lineTo(160,86);
      g.bezierCurveTo(169,86+h*.45,168,86+h*.95,152,86+h);g.bezierCurveTo(136,92+h,110,92+h,100,86+h);
      g.bezierCurveTo(87,86+h*.9,86,88+h*.4,94,88);g.closePath()};
    bag();g.fillStyle=c.wool;g.fill();
    g.save();bag();g.clip();
    g.fillStyle=c.stripe;g.fillRect(80,86+h*.34,90,6);g.fillStyle=c.stripe2;g.fillRect(80,86+h*.34+6,90,4);
    g.fillStyle=c.stripe;g.fillRect(80,86+h*.7,90,6);g.restore();
    bag();g.strokeStyle=c.line;g.lineWidth=lw;g.stroke();
    line([[127,87],[127,86+h*.55]],c.strap,lw*2);                                // flap strap and buckle
    poly(g,[[123,86+h*.5],[131,86+h*.5],[131,86+h*.6],[123,86+h*.6]],c.ironLight,c.line,lw*.8);
    // Halter on the head: cheek strap, noseband, the ring the lead rope ties to.
    const sp=o.sp,j={x:(sp.joint.a.x+sp.joint.b.x)/2,y:(sp.joint.a.y+sp.joint.b.y)/2};
    g.save();g.translate(o.pose.headX,o.pose.headY);g.translate(j.x,j.y);g.rotate(o.pose.headRot);g.translate(-j.x,-j.y);
    line([[214,32],[231,80]],c.strap,lw*1.8);line([[231,80],[247,66]],c.strap,lw*1.8);line([[214,34],[226,30]],c.strap,lw*1.6);
    g.strokeStyle=c.iron;g.lineWidth=lw*1.4;g.beginPath();g.arc(233,84,4,0,Math.PI*2);g.stroke();
    g.restore();
  }
  function topLoad(g,kind,lw){
    const c=COLORS;
    if(kind==='logs'){
      for(const [y,x0,x1] of [[68,92,164],[58,98,160]]){
        poly(g,[[x0,y-6],[x1,y-6],[x1,y+6],[x0,y+6]],c.log,c.line,lw);
        g.fillStyle=c.logEnd;g.beginPath();g.ellipse(x1,y,3,6,0,0,Math.PI*2);g.fill();g.strokeStyle=c.line;g.stroke();
      }
      g.strokeStyle=c.strap;g.lineWidth=lw*1.6;g.beginPath();g.moveTo(128,50);g.lineTo(128,76);g.stroke();
    }else if(kind==='barrel'){
      drawCargo(g,{kind:'barrel',x:128,y:80,row:1},lw);
    }else if(kind==='crate'){
      poly(g,[[114,82],[114,56],[142,56],[142,82]],c.woodLight,c.line,lw);
      g.beginPath();g.moveTo(114,69);g.lineTo(142,69);g.stroke();
    }
  }
  // opts: facing ±1, team [{coat}] (1 or 2 mules), cargo [kinds], moving, t (s), and
  // leader(ctx,x,y,size,view): the muleteer, a villager drawn by the caller at his base point.
  function drawPackTrain(ctx,x,y,size,opts={}){
    const A=window.ConquerAnimals;if(!A?.SPECIES?.mule)return false;
    const lay=packLayout(opts),facing=opts.facing>=0?1:-1,load=packLoad(opts.cargo);
    const hu=size*(A.SPECIES.horse?.scale||1.9)/256,mu=size*A.SPECIES.mule.scale/256;
    const ground=p=>({x:x+facing*p.x*hu,y});
    const muleAt=(m,ax,ay)=>({x:x+facing*(m.x*hu+(ax-134)*mu),y:y+(ay-246)*mu});
    const t=opts.moving?(opts.t||0):0;
    // Back to front: the second mule first, then its lead rope to the pack saddle ahead.
    for(const m of [...lay.mules].reverse()){
      const p=ground(m);
      A.drawAnimal('mule',ctx,p.x,p.y,size,{t:t+m.index*.31,mode:'walk',facing,coat:opts.team?.[m.index]?.coat,seed:m.index,
        onBody:(g,info)=>packGear(g,info,load)});
      if(m.index>0)rope(ctx,muleAt(m,233,86),muleAt(lay.mules[m.index-1],100,96),mu*2);
    }
    // The muleteer, a step ahead on the near side, holding the lead mule's rope.
    if(opts.leader){
      const L=lay.leader,lx=x+facing*L.x*hu,ly=y+L.dy*size;
      opts.leader(ctx,lx,ly,size,facing>0?'E':'W');
      rope(ctx,{x:lx,y:ly+.03*size},muleAt(lay.mules[0],233,86),mu*2);
    }
    return true;
  }
  // Porter: a villager (caller-drawn: opts.walker(ctx,x,y,size,view)) with a gerla, the conical
  // wicker back basket, or a sack of grain on his back. The villager's own geometry (as
  // drawVillagerFigureUnmasked at the base point x,y, figure unit size/5.75*.5) places the load,
  // and it turns with him in all eight views (CIVIL-VIEWS): behind the body seen from the front,
  // beside it in profile, over the back seen from behind.
  const YAW={E:90,SE:45,S:0,SW:-45,W:-90,NW:-135,N:180,NE:135};
  function drawPorter(ctx,x,y,size,opts={}){
    const view=YAW[opts.view]!==undefined?opts.view:'E',a=YAW[view]*Math.PI/180;
    const cs=Math.abs(Math.cos(a))<1e-9?0:Math.cos(a),sn=Math.abs(Math.sin(a))<1e-9?0:Math.sin(a);
    const s=size/5.75*.5,bodyW=6*s,bodyH=8*s,headR=2.35*s;
    const by=y-(opts.bob||0),bodyY=by-bodyH*.16,headY=bodyY-bodyH/2-headR*.68;
    const load=packLoad(opts.cargo),sack=load.kind==='sack'&&load.full>0;
    // Centre of the load: behind the back (lz < 0 in the front view), the sack slung towards one
    // shoulder (lx) so it shows over it from the front; turned with the figure.
    const lx=sack?bodyW*.2:0,lz=-(bodyW*.5+(sack?1.1:1.6)*s);
    const cx=x+lx*cs+lz*sn,depth=-lx*sn+lz*cs,k=.78+.22*Math.abs(cs);
    const paint=()=>sack?drawBackSack(ctx,cx,bodyY,headY,headR,s,k,load.full):drawGerla(ctx,cx,bodyY,bodyH,headY,headR,s,k,load);
    if(depth<0)paint();
    opts.walker?.(ctx,x,by,size,view);
    if(depth>=0)paint();
    // Shoulder straps over the chest when he faces the viewer, over the shoulder in profile.
    if(cs>.2||Math.abs(sn)>.7){
      ctx.strokeStyle=COLORS.strap;ctx.lineWidth=Math.max(.5,.55*s);ctx.lineCap='round';ctx.beginPath();
      if(cs>.2)for(const side of[-1,1]){const sx=x+side*bodyW*.26*cs+sn*bodyW*.1;
        ctx.moveTo(sx,bodyY-bodyH*.44);ctx.lineTo(sx+side*bodyW*.04,bodyY+bodyH*.08)}
      else{ctx.moveTo(x-sn*bodyW*.3,bodyY-bodyH*.46);ctx.lineTo(x+sn*bodyW*.28,bodyY+bodyH*.04)}
      ctx.stroke();
    }
  }
  function drawGerla(ctx,cx,bodyY,bodyH,headY,headR,s,k,load){
    const c=COLORS,lw=Math.max(.5,.32*s),bottom=bodyY+bodyH*.2,top=headY-headR*1.05,w0=1.5*s*k,w1=3.4*s*k;
    const side=(yy,ww)=>[[cx-ww,yy],[cx+ww,yy]];
    // Load heaped over the rim (drawn first: the rim's front edge covers its foot).
    if(load.full>0)gerlaLoad(ctx,load.kind,cx,top,w1,s,lw,load.full);
    poly(ctx,[...side(bottom,w0),...side(top,w1).reverse()],c.wicker,c.line,lw);
    ctx.save();ctx.beginPath();ctx.moveTo(cx-w0,bottom);ctx.lineTo(cx+w0,bottom);ctx.lineTo(cx+w1,top);ctx.lineTo(cx-w1,top);ctx.closePath();ctx.clip();
    ctx.strokeStyle=c.wickerDark;ctx.lineWidth=Math.max(.4,.22*s);ctx.beginPath();
    for(let yy=bottom-1.1*s;yy>top;yy-=1.1*s){ctx.moveTo(cx-w1,yy);ctx.lineTo(cx+w1,yy)}
    for(const f of[-.5,0,.5]){ctx.moveTo(cx+f*w0*2,bottom);ctx.lineTo(cx+f*w1*2,top)}
    ctx.stroke();ctx.restore();
    poly(ctx,[[cx-w1-.2*s,top+.8*s],[cx-w1-.2*s,top-.2*s],[cx+w1+.2*s,top-.2*s],[cx+w1+.2*s,top+.8*s]],c.wickerDark,c.line,lw);
  }
  function gerlaLoad(ctx,kind,cx,top,w,s,lw,full){
    const c=COLORS,h=(1.2+1.6*full)*s;
    if(kind==='logs'){
      for(const [dx,tilt] of [[-.55,-.5],[0,-.15],[.5,.25]]){
        const x0=cx+dx*w,y0=top+.6*s,x1=x0+tilt*2*s,y1=top-h-1.6*s;
        ctx.strokeStyle=c.line;ctx.lineWidth=1.25*s+lw*2;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
        ctx.strokeStyle=c.log;ctx.lineWidth=1.25*s;ctx.stroke();
        ctx.fillStyle=c.logEnd;ctx.beginPath();ctx.arc(x1,y1,.5*s,0,Math.PI*2);ctx.fill();
      }
    }else if(kind==='crate'){
      poly(ctx,[[cx-w*.7,top+.5*s],[cx-w*.7,top-h],[cx+w*.7,top-h],[cx+w*.7,top+.5*s]],c.woodLight,c.line,lw);
    }else if(kind==='barrel'){
      ctx.fillStyle=c.barrel;ctx.strokeStyle=c.line;ctx.lineWidth=lw;
      ctx.beginPath();ctx.ellipse(cx,top-h*.45,w*.62,h*.62,0,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.strokeStyle=c.iron;ctx.beginPath();ctx.moveTo(cx-w*.62,top-h*.45);ctx.lineTo(cx+w*.62,top-h*.45);ctx.stroke();
    }else{
      // Stone, clay, anything else: a mound of lumps.
      for(const [dx,dy,r] of [[-.45,.2,.42],[.4,.25,.4],[0,-.25,.48]]){
        ctx.fillStyle=dy<0?c.stone:c.stoneDark;ctx.strokeStyle=c.line;ctx.lineWidth=lw;
        ctx.beginPath();ctx.ellipse(cx+dx*w,top-h*.35+dy*h,w*r,h*.5,0,0,Math.PI*2);ctx.fill();ctx.stroke();
      }
    }
  }
  function drawBackSack(ctx,cx,bodyY,headY,headR,s,k,full){
    const c=COLORS,lw=Math.max(.5,.32*s),w=3.7*s*k*(.8+.2*full),bottom=bodyY+2.4*s,top=headY-headR*(.55+.35*full);
    ctx.beginPath();ctx.moveTo(cx-w*.9,bottom);
    ctx.bezierCurveTo(cx-w*1.15,bottom-(bottom-top)*.6,cx-w*.6,top+.6*s,cx-w*.25,top+.9*s);
    ctx.lineTo(cx-w*.3,top);ctx.lineTo(cx+w*.3,top);ctx.lineTo(cx+w*.25,top+.9*s);
    ctx.bezierCurveTo(cx+w*.6,top+.6*s,cx+w*1.15,bottom-(bottom-top)*.6,cx+w*.9,bottom);ctx.closePath();
    ctx.fillStyle=c.sack;ctx.fill();ctx.strokeStyle=c.line;ctx.lineWidth=lw;ctx.stroke();
    ctx.strokeStyle=c.strap;ctx.lineWidth=lw*1.4;ctx.beginPath();ctx.moveTo(cx-w*.3,top+.9*s);ctx.lineTo(cx+w*.3,top+.9*s);ctx.stroke();
  }
  // Extent of the small means' compositions, horse units: x0/x1 behind/ahead of the origin.
  function packExtent(spec={}){const L=packLayout(spec);return{x0:L.x0,x1:L.x1}}
  window.ConquerWagons={CHASSIS,CARGO,COLORS,DEPTH,WAGON_SCALE,TEAMS,TILT,wagonLayout,wheelAngle,drawWagon,
    packLoad,packLayout,packExtent,drawPackTrain,drawPorter};
})();
