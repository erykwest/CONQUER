'use strict';
// CONQUER animals: procedural canvas animation from the split SVG parts in
// animali_svg_v2 (body / head / legs / tail). Each species is one rigid set
// of parts: browsing lowers the same head, it never reshapes it.
// Classic script, no dependencies; poses are pure functions of time.
(function(){
  // Jointed legs (13/11/2026), shared with the redrawn horse: the horse's near hind and near fore
  // are the templates (thigh and hock / forearm and knee, cannon, hoof). jointLeg re-places one with
  // its hip at (x,top), its sole on the ground, its width scaled by w; f = 1 when the animal faces
  // right in its art, -1 when it faces left (the thigh always bulges backwards). The first point
  // of the subpath stays the hip pivot.
  const LEG_TEMPLATES={
    hind:{d:'M80 124 L96 124 C98 146,94 168,88 190 L90 230 C91 236,92 242,92 246 L80 246 C80 242,81 236,82 230 L78 198 C72 194,66 184,64 168 C62 150,64 136,66 124 L80 124 Z',x:80,top:124,ground:246},
    fore:{d:'M192 136 L202 136 C204 156,200 176,199 194 L198 232 C199 238,200 242,200 246 L187 246 C187 242,188 238,189 232 L188 198 C186 186,182 158,182 136 L192 136 Z',x:192,top:136,ground:246}
  };
  function jointLeg(kind,x,top,ground,w=1,f=1){
    const T=LEG_TEMPLATES[kind],k=(ground-top)/(T.ground-T.top);
    const nums=T.d.match(/-?\d+(\.\d+)?/g).map(Number);let i=0;
    return T.d.replace(/-?\d+(\.\d+)?/g,()=>{
      const v=nums[i],even=i%2===0;i++;
      return String(Math.round((even?x+(v-T.x)*w*f:top+(v-T.top)*k)*10)/10);
    });
  }
  // Legs in the horse's order: near hind, far hind, near fore, far fore. hx/fx = hip x of the
  // near hind / near fore; each far leg sits `far` units towards the middle of the body.
  const jointLegs=({hx,fx,far,hindTop,foreTop,ground,w,wFore=w,f})=>[
    jointLeg('hind',hx,hindTop,ground,w,f),jointLeg('hind',hx+far*f,hindTop,ground,w,f),
    jointLeg('fore',fx,foreTop,ground,wFore,f),jointLeg('fore',fx-far*f,foreTop,ground,wFore,f)
  ].join(' ');
  // Far legs behind the near ones.
  const FAR_FIRST=[1,3,0,2];
  const SPECIES={
    // Source: pecora_estesa.svg (256×256, faces left).
    sheep:{
      artFacing:-1,
      body:'M74 96 C74 78,92 68,116 68 C128 56,154 58,166 72 C190 72,208 86,208 108 C220 116,224 128,220 142 C222 158,214 170,198 176 C188 190,166 196,146 192 C128 198,102 196,88 184 C66 182,52 166,52 144 C42 132,40 118,46 104 C44 92,54 84,66 82 C68 88,70 92,74 96 Z',
      head:'M58 78 C72 62,94 58,106 70 C112 76,112 88,106 96 C96 110,76 116,62 104 C50 94,50 86,58 78 Z M56 76 L46 66 L42 56 L52 56 L62 64 Z M96 74 L108 66 L118 64 L118 72 L104 82 Z',
      // Jointed legs (hock behind, knee in front) under the fleece; small dark hooves.
      legs:jointLegs({hx:174,fx:90,far:13,hindTop:148,foreTop:152,ground:242,w:.85,f:-1}),
      legOrder:FAR_FIRST,hoof:6,stride:.75,
      tail:'M206 112 C220 114,224 122,222 130 C218 126,212 124,206 120 Z',
      pivot:{x:100,y:92},eye:{x:72,y:82},tailPivot:{x:206,y:116},center:{x:134,y:240},
      // Walk pulls the head clear of the fleece (as in the reference
      // silhouette); browse lowers it, muzzle to the grass.
      pose:{walk:{x:-18,y:-8,rot:0},browse:{x:-66,y:98,rot:-.85}},
      // Fleece-covered neck root, hidden in the body until the head drops.
      woolNeck:{x:80,y:122,width:34},
      colors:{body:'#f6f3ec',shade:'#e4ddd0',line:'#5e554b',head:'#e7b1ab',headLine:'#87534f',
        leg:'#e7b1ab',legFar:'#c98f8a',legLine:'#87534f',eye:'#2b2321',hoof:'#5a4440'}
    },
    // Source: capra_estesa.svg (256×256, faces right). Horns redrawn to sweep
    // back over the neck like an ibex; head and neck move as one rigid piece.
    goat:{
      artFacing:1,
      body:'M66 126 C76 100,106 88,144 92 C166 80,192 88,202 108 C214 112,220 122,220 134 C220 146,214 156,202 162 C194 176,178 184,156 186 C130 188,102 182,86 172 C72 164,62 150,66 126 Z',
      head:'M170 100 C176 82,192 68,210 62 C226 56,238 62,240 74 C242 90,234 104,222 112 C212 118,202 118,192 114 C188 124,182 132,172 138 C162 136,156 132,154 126 C160 120,166 112,170 100 Z',
      horn:'M211 68 C213 40,198 16,174 14 C162 14,152 22,148 36 C158 28,170 22,181 24 C196 30,203 50,201 70 Z',
      beard:'M228 112 C230 120,228 128,222 134 C220 128,218 120,220 112 Z',
      // Slim jointed legs like the horse's; the walk swings them less (stride).
      legs:jointLegs({hx:94,fx:184,far:13,hindTop:132,foreTop:138,ground:244,w:.8,f:1}),
      legOrder:FAR_FIRST,stride:.75,
      tail:'M66 130 C56 124,54 112,60 104 C68 110,72 120,70 130 Z',
      pivot:{x:166,y:128},eye:{x:216,y:76},tailPivot:{x:66,y:128},center:{x:138,y:242},
      // Neck joint as on the horse: the skull is cut at the throat line a→b and rides on a
      // tapered neck from inside the chest, so a lowered head stays attached to the body.
      joint:{a:{x:197,y:66},b:{x:195,y:116}},
      neck:{root:{x:174,y:124},rootWidth:44,tipWidth:46,tipOnJoint:true},
      pose:{walk:{x:14,y:-16,rot:-.08},browse:{x:30,y:100,rot:1.2}},
      // The neck grows out of the body: the head group sits behind the body.
      hoof:12,farHorn:{x:-7,y:3},headBehind:true,
      colors:{body:'#d8c19a',shade:'#c4aa80',line:'#5f4a33',head:'#d8c19a',headLine:'#5f4a33',
        leg:'#d8c19a',legFar:'#b99f76',legLine:'#5f4a33',eye:'#2b2321',
        horn:'#4a2f1d',hornFar:'#33200f',hornLine:'#24170c',beard:'#b39a72',hoof:'#3a2c20'}
    },
    // Source: mucca_estesa.svg (256×256, faces right). Polled like the
    // reference: no horns, an ear instead, lighter muzzle, long tufted tail.
    cow:{
      artFacing:1,
      body:'M52 102 C68 88,96 82,126 84 C150 74,184 78,206 92 C220 98,228 110,228 126 C228 142,220 154,206 162 C190 174,164 180,132 180 C102 180,78 174,60 164 C46 156,38 142,38 126 C38 116,42 108,52 102 Z',
      head:'M194 94 C202 80,218 72,232 76 C244 80,250 92,248 104 C246 116,236 126,224 128 C214 130,204 126,198 118 C190 124,182 128,174 130 C166 124,164 116,166 108 C172 102,180 96,194 94 Z',
      headParts:[
        {d:'M212 84 C204 74,192 70,184 74 C188 84,200 90,212 90 Z',fill:'ear'},
        {d:'M236 96 C246 96,251 104,249 112 C246 121,236 122,231 116 C228 108,230 99,236 96 Z',fill:'muzzle'}
      ],
      // Sturdy jointed legs (the horse's, wider and shorter); a slow, short walk.
      legs:jointLegs({hx:80,fx:194,far:16,hindTop:128,foreTop:140,ground:244,w:1.4,wFore:1.3,f:1}),
      legOrder:FAR_FIRST,stride:.6,
      tail:'M48 104 C38 122,32 150,34 186 C29 191,27 199,31 205 C37 202,41 195,39 187 C39 153,45 126,54 108 Z',
      pivot:{x:176,y:118},eye:{x:226,y:90},tailPivot:{x:50,y:106},center:{x:134,y:244},
      // Short thick neck on a joint at the throat, carried low; browse reaches the grass.
      joint:{a:{x:191,y:82},b:{x:197,y:124}},
      neck:{root:{x:172,y:118},rootWidth:62,tipWidth:44,tipOnJoint:true},
      pose:{walk:{x:10,y:6,rot:0},browse:{x:22,y:86,rot:1.2}},
      // In-world size relative to sheep and goats.
      hoof:12,headBehind:true,scale:1.7,
      colors:{body:'#7a5236',shade:'#694530',line:'#3b2617',head:'#7a5236',headLine:'#3b2617',
        leg:'#7a5236',legFar:'#5f3f29',legLine:'#3b2617',eye:'#1e140d',
        ear:'#5f3f29',muzzle:'#a47c5d',hoof:'#2a1c12'}
    },
    // Horse (256×256, faces right), redrawn 12/11/2026 to real proportions: body as long as
    // the withers are high, legs as long as the body is deep with knees, hocks and hooves,
    // neck sloping forward from the withers, a long head carried nose-down. The back keeps
    // the old height (saddle, riders, caparisons and wagon harness stay attached).
    horse:{
      artFacing:1,
      body:'M60 108 C58 94,68 86,86 84 C104 84,116 92,134 92 C150 92,162 84,176 80 C192 80,206 92,212 108 C218 122,216 138,206 148 C196 160,178 162,160 160 C138 158,116 150,96 148 C82 150,66 146,60 134 C56 126,58 116,60 108 Z',
      head:'M201 46 C203 30,212 23,221 26 C231 30,241 46,249 63 C254 73,253 83,245 86 C239 88,233 86,229 82 C222 80,214 78,208 74 C200 68,198 56,201 46 Z',
      headParts:[
        {d:'M212 31 L211 15 L221 27 Z',fill:'body'},
        {d:'M216 27 C222 30,225 37,223 44 C216 40,212 34,216 27 Z',fill:'mane'},
        {d:'M243 76 C246 74,249 75,249 78 C247 80,244 79,243 76 Z',fill:'line'}
      ],
      // Near hind, far hind, near fore, far fore (hips at the top of each leg).
      legs:[
        'M80 124 L96 124 C98 146,94 168,88 190 L90 230 C91 236,92 242,92 246 L80 246 C80 242,81 236,82 230 L78 198 C72 194,66 184,64 168 C62 150,64 136,66 124 L80 124 Z',
        'M94 124 L110 124 C112 146,108 168,102 190 L104 230 C105 236,106 242,106 246 L94 246 C94 242,95 236,96 230 L92 198 C86 194,80 184,78 168 C76 150,78 136,80 124 L94 124 Z',
        'M192 136 L202 136 C204 156,200 176,199 194 L198 232 C199 238,200 242,200 246 L187 246 C187 242,188 238,189 232 L188 198 C186 186,182 158,182 136 L192 136 Z',
        'M176 136 L186 136 C188 156,184 176,183 194 L182 232 C183 238,184 242,184 246 L171 246 C171 242,172 238,173 232 L172 198 C170 186,166 158,166 136 L176 136 Z'
      ].join(' '),
      tail:'M64 94 C48 100,40 126,40 156 C40 178,44 194,50 204 C55 198,55 182,57 166 C59 138,63 116,72 104 Z',
      tailFill:'mane',
      pivot:{x:184,y:100},eye:{x:224,y:42},tailPivot:{x:64,y:98},center:{x:134,y:246},
      // Belly shade band low on the barrel; stride: shorter leg swing for the long legs.
      shadeY:166,stride:.62,runStride:.9,
      // Dedicated neck joint: the neck is its own tapered piece from a root
      // hidden in the body to the throat (line a→b); the rigid head rides on
      // its end. Pose x/y move the throat, rot turns the head about it.
      pose:{walk:{x:0,y:0,rot:0},browse:{x:12,y:145,rot:1.0}},
      joint:{a:{x:206,y:34},b:{x:214,y:76}},
      neck:{root:{x:186,y:110},rootWidth:72,tipWidth:42,mane:11},
      // In-world size: a horse stands well above sheep and people.
      hoof:12,headBehind:true,scale:1.9,
      colors:{body:'#8a5a35',shade:'#764b2b',line:'#3a2414',head:'#8a5a35',headLine:'#3a2414',
        leg:'#8a5a35',legFar:'#6d4628',legLine:'#3a2414',eye:'#120c08',mane:'#2a1a10',hoof:'#221812'},
      coats:{
        brown:{},
        black:{body:'#2e2a27',shade:'#24211f',line:'#0c0b0a',head:'#2e2a27',headLine:'#0c0b0a',
          leg:'#2e2a27',legFar:'#1f1c1a',legLine:'#0c0b0a',eye:'#000',mane:'#151311',hoof:'#0a0908'},
        grey:{body:'#9b9a95',shade:'#888782',line:'#474643',head:'#9b9a95',headLine:'#474643',
          leg:'#9b9a95',legFar:'#7f7e79',legLine:'#474643',mane:'#5e5d59',hoof:'#2c2b29'},
        white:{body:'#ece9e2',shade:'#d8d3c8',line:'#6a645b',head:'#ece9e2',headLine:'#6a645b',
          leg:'#ece9e2',legFar:'#cdc7bc',legLine:'#6a645b',mane:'#d0c9bc',hoof:'#4a443d'}
      }
    }
  };
  // Pack and draught beasts of the scale of means (D-CARGO-261221, 21/12/2026).
  // Mule: the horse redrawn smaller, with long ears, a pale mealy muzzle, a short roached mane and a
  // thinner tail. Same body, legs and back height as the horse, so the pack saddle and bags
  // (settlement-wagons.js drawPackTrain) sit on the same back line as the riding saddle.
  const HORSE=SPECIES.horse,COW=SPECIES.cow;
  SPECIES.mule={...HORSE,
    headParts:[
      {d:'M208 34 C202 22,199 10,201 -2 C207 6,212 20,214 31 Z',fill:'earFar'},
      {d:'M213 32 C210 18,211 4,216 -7 C222 4,223 19,220 30 Z',fill:'ear'},
      {d:'M238 66 C246 64,253 72,252 80 C251 86,244 88,238 85 C233 80,233 70,238 66 Z',fill:'muzzle'},
      {d:'M243 76 C246 74,249 75,249 78 C247 80,244 79,243 76 Z',fill:'line'}
    ],
    tail:'M64 94 C54 100,48 118,48 140 C48 158,50 172,54 184 C59 178,60 162,61 148 C62 128,65 112,72 104 Z',
    neck:{root:{x:186,y:110},rootWidth:66,tipWidth:40,mane:6},
    stride:.68,runStride:.9,scale:1.6,
    colors:{body:'#7a5a40',shade:'#664a33',line:'#33241a',head:'#7a5a40',headLine:'#33241a',
      leg:'#7a5a40',legFar:'#5e442f',legLine:'#33241a',eye:'#120c08',mane:'#2a1d14',hoof:'#221812',
      ear:'#7a5a40',earFar:'#5e442f',muzzle:'#cdb79c'},
    coats:{
      brown:{},
      black:{body:'#3c322b',shade:'#30281f',line:'#120e0b',head:'#3c322b',headLine:'#120e0b',
        leg:'#3c322b',legFar:'#2a231e',legLine:'#120e0b',mane:'#17120f',hoof:'#0d0a08',ear:'#3c322b',earFar:'#2a231e',muzzle:'#9b8670'},
      grey:{body:'#8d8a82',shade:'#7a776f',line:'#403e3a',head:'#8d8a82',headLine:'#403e3a',
        leg:'#8d8a82',legFar:'#6f6c65',legLine:'#403e3a',mane:'#4c4a45',hoof:'#2c2b29',ear:'#8d8a82',earFar:'#6f6c65',muzzle:'#d6d0c4'},
      white:{body:'#d9d4c8',shade:'#c4beb1',line:'#5e584f',head:'#d9d4c8',headLine:'#5e584f',
        leg:'#d9d4c8',legFar:'#bdb7aa',legLine:'#5e584f',mane:'#a8a194',hoof:'#4a443d',ear:'#d9d4c8',earFar:'#bdb7aa',muzzle:'#efe9dd'}
    }
  };
  // Ox: the cow rebuilt for the yoke: a long straight back with the hip bones and the withers
  // showing, a deep chest with a dewlap at the brisket, a tucked flank, thicker legs, a big head
  // carried forward and lyre horns rising from the poll. Grey-white like the Italian draught
  // breeds. `yoke` is the art point on top of the neck where the yoke beam rests.
  SPECIES.ox={...COW,
    body:'M46 96 C54 88,64 84,76 86 C96 88,116 84,140 82 C160 80,176 74,192 76 C206 78,216 86,222 98 C230 112,231 128,226 140 C224 152,218 164,206 172 C190 178,170 180,148 180 C128 180,110 178,96 174 C82 172,68 168,58 160 C44 150,36 136,38 118 C39 108,41 100,46 96 Z',
    head:'M196 86 C204 74,220 70,232 74 C242 78,250 92,254 108 C257 120,252 130,242 132 C232 134,222 130,214 124 C204 128,190 130,178 130 C168 126,166 116,170 106 C176 98,186 90,196 86 Z',
    headParts:[
      {d:'M206 84 C196 72,182 68,174 72 C178 82,192 90,206 92 Z',fill:'ear'},
      {d:'M241 104 C251 104,257 112,256 120 C254 129,245 132,239 128 C235 120,236 108,241 104 Z',fill:'muzzle'}
    ],
    horn:'M203 84 C197 68,200 52,210 41 C218 32,231 29,239 33 C231 36,223 42,218 50 C213 60,213 72,215 82 Z',
    farHorn:{x:-9,y:3},eye:{x:226,y:92},
    legs:jointLegs({hx:80,fx:196,far:16,hindTop:132,foreTop:146,ground:244,w:1.6,wFore:1.5,f:1}),
    tail:'M44 100 C34 122,28 152,30 188 C25 193,23 201,27 207 C33 204,37 197,35 189 C35 155,41 126,50 106 Z',
    tailPivot:{x:46,y:102},
    neck:{root:{x:172,y:118},rootWidth:70,tipWidth:46,tipOnJoint:true},
    pose:{walk:{x:16,y:2,rot:.02},browse:{x:24,y:84,rot:1.2}},
    hoof:13,scale:2,stride:.55,shadeY:196,yoke:{x:204,y:80},
    colors:{body:'#cdc6b8',shade:'#b3ab9b',line:'#4a4337',head:'#cdc6b8',headLine:'#4a4337',
      leg:'#cdc6b8',legFar:'#a69e8e',legLine:'#4a4337',eye:'#1c1813',
      ear:'#b3ab9b',muzzle:'#3b352e',hoof:'#26221d',horn:'#e8dfc8',hornFar:'#c4b99f',hornLine:'#4a3f30'},
    coats:{
      grey:{},
      brown:{body:'#a8703f',shade:'#8f5d33',line:'#3e2716',head:'#a8703f',headLine:'#3e2716',
        leg:'#a8703f',legFar:'#87572f',legLine:'#3e2716',ear:'#8f5d33',muzzle:'#3a2a1e'},
      black:{body:'#4a3e35',shade:'#3d332b',line:'#16110d',head:'#4a3e35',headLine:'#16110d',
        leg:'#4a3e35',legFar:'#3a3029',legLine:'#16110d',ear:'#3d332b',muzzle:'#1e1814'},
      white:{body:'#ebe6da',shade:'#d6cfc0',line:'#5e574b',head:'#ebe6da',headLine:'#5e574b',
        leg:'#ebe6da',legFar:'#cbc4b4',legLine:'#5e574b',ear:'#d6cfc0',muzzle:'#4a443c'}
    }
  };
  // Wildlife, authored for this game (right-facing, ground at y 244).
  // Legs are listed hind near, hind far, fore near, fore far — the order the
  // gallop and rearing poses rely on.
  const legs=(xs,make)=>xs.map(make).join(' ');
  const pawLeg=(top,w)=>x=>`M${x-w/2} ${top} L${x+w/2} ${top} L${x+w/2-1} 234 C${x+w/2+3} 236,${x+w/2+3} 244,${x+w/2-4} 244 L${x-w/2+2} 244 C${x-w/2} 240,${x-w/2} 238,${x-w/2+1} 234 Z`;
  const DOMESTIC_MODES=[['walk','Walking'],['browse','Browse']];
  for(const sp of Object.values(SPECIES))sp.modes=DOMESTIC_MODES;
  const DEER={
    artFacing:1,scale:1.6,hindLegs:[0,1],headBehind:true,hoof:8,
    modes:[['walk','Walking'],['browse','Browse'],['alert','Allerta'],['run','Corsa']],
    body:'M70 122 C76 102,108 94,148 96 C176 92,198 100,206 116 C214 132,208 150,194 158 C172 168,128 170,98 166 C78 162,64 148,70 122 Z',
    head:'M204 50 C212 40,228 40,238 48 L252 60 C256 64,254 70,248 70 L232 70 C222 76,210 74,204 66 C200 60,200 54,204 50 Z',
    headParts:[
      {d:'M208 48 C198 36,196 22,204 14 C212 22,216 36,214 46 Z',fill:'ear'},
      {d:'M218 46 C220 32,228 22,238 20 C238 32,232 42,226 50 Z',fill:'ear'},
      {d:'M248 60 C254 60,256 66,252 68 C248 68,246 64,248 60 Z',fill:'nose'}
    ],
    // Long fine jointed legs (horse templates, narrower).
    legs:jointLegs({hx:94,fx:186,far:12,hindTop:128,foreTop:136,ground:244,w:.66,f:1}),
    legOrder:FAR_FIRST,stride:.7,runStride:.95,
    tail:'M72 112 C64 104,62 94,68 90 C74 96,78 106,78 116 Z',tailFill:'tail',
    pivot:{x:184,y:114},eye:{x:226,y:54},tailPivot:{x:74,y:114},center:{x:134,y:244},
    joint:{a:{x:214,y:44},b:{x:204,y:70}},neck:{root:{x:184,y:114},rootWidth:40,tipWidth:26},
    pose:{walk:{x:0,y:0,rot:0},browse:{x:22,y:142,rot:1.3},alert:{x:-4,y:-12,rot:-.1},run:{x:14,y:26,rot:.3}},
    colors:{body:'#a8703f',shade:'#cfa676',line:'#3c2716',head:'#a8703f',headLine:'#3c2716',
      leg:'#a8703f',legFar:'#86572f',legLine:'#3c2716',ear:'#93612f',nose:'#2a1d12',eye:'#1a120b',
      tail:'#f1e9dc',hoof:'#2a1d12',antler:'#dcc9a3',antlerFar:'#b7a27b'}
  };
  // Stag: the doe's body with a branching palm of antlers on the same head.
  const antler=(dx,dy)=>[[[218+dx,46+dy],[208+dx,18+dy],[194+dx,-10+dy],[186+dx,-36+dy],[192+dx,-64+dy]],
    [[206+dx,14+dy],[228+dx,-14+dy]],[[195+dx,-8+dy],[214+dx,-40+dy]],[[188+dx,-30+dy],[174+dx,-56+dy]],[[212+dx,30+dy],[198+dx,20+dy]]];
  const STAG={...DEER,scale:1.8,headStrokes:[
    {lines:antler(12,-2),width:7,color:'antlerFar',far:true},
    {lines:antler(0,0),width:7,color:'antler'}
  ]};
  const WOLF={
    // Intrinsic SVG scale only: world sizing is controlled centrally by
    // settlement-wolves.js relative to a human, not a second resize factor.
    artFacing:1,hindLegs:[0,1],headBehind:true,
    modes:[['walk','Walking'],['run','Corsa'],['howl','Ululato'],['idle','Fermo']],
    body:'M66 126 C72 104,98 96,132 98 C162 92,188 94,202 108 C214 120,212 140,200 150 C184 162,146 164,114 162 C88 160,66 150,66 126 Z',
    head:'M198 92 C208 80,226 78,236 86 L254 98 C258 102,256 107,250 108 L232 110 C222 116,208 114,200 106 C196 100,195 96,198 92 Z',
    headParts:[
      {d:'M204 90 L206 66 L218 84 Z',fill:'ear'},
      {d:'M214 86 L222 64 L228 84 Z',fill:'ear'},
      {d:'M250 98 C256 98,258 104,252 106 C248 106,247 100,250 98 Z',fill:'nose'}
    ],
    // Hock behind and wrist in front, as on the hoofed species.
    legs:jointLegs({hx:92,fx:182,far:12,hindTop:128,foreTop:134,ground:244,w:.85,f:1}),
    legOrder:FAR_FIRST,stride:.8,runStride:1,
    tail:'M68 118 C50 124,38 150,34 180 C32 196,44 200,50 188 C54 168,62 146,76 132 Z',tailFill:'tail',
    pivot:{x:178,y:114},eye:{x:226,y:92},tailPivot:{x:70,y:122},center:{x:134,y:244},
    joint:{a:{x:210,y:80},b:{x:202,y:110}},neck:{root:{x:178,y:114},rootWidth:50,tipWidth:34},
    pose:{walk:{x:0,y:0,rot:0},run:{x:18,y:22,rot:.2},howl:{x:-8,y:-26,rot:-.95},idle:{x:0,y:0,rot:0}},
    colors:{body:'#8c8b86',shade:'#c7c3b8',line:'#2c2c2a',head:'#8c8b86',headLine:'#2c2c2a',
      leg:'#8c8b86',legFar:'#6b6a66',legLine:'#2c2c2a',ear:'#6b6a66',nose:'#1c1c1b',eye:'#e2b93b',tail:'#7d7c77'}
  };
  const BEAR={
    artFacing:1,scale:1.7,hindLegs:[0,1],
    modes:[['walk','Walking'],['stand','In piedi'],['sleep','Dorme']],
    body:'M56 140 C56 106,88 86,130 88 C156 78,186 82,202 100 C216 116,216 146,204 160 C188 176,142 180,104 178 C74 176,56 166,56 140 Z',
    head:'M194 106 C202 94,218 90,230 96 C240 102,250 110,254 120 C255 128,248 131,240 129 C228 134,210 134,200 126 C192 120,190 112,194 106 Z',
    headParts:[
      {d:'M200 102 C196 88,206 84,212 94 Z',fill:'ear'},
      {d:'M238 112 C248 112,256 118,254 126 C250 132,240 130,234 124 Z',fill:'muzzle'},
      {d:'M250 116 C256 116,258 122,253 124 C249 124,248 119,250 116 Z',fill:'nose'}
    ],
    // Plantigrade: straight thick columns kept; a heavier, shorter walk.
    legs:legs([84,98,184,170],pawLeg(156,28)),legOrder:FAR_FIRST,stride:.8,
    tail:'M58 128 C50 124,46 132,52 138 C56 136,58 132,58 128 Z',
    pivot:{x:192,y:116},eye:{x:222,y:106},tailPivot:{x:58,y:130},center:{x:134,y:244},
    pose:{walk:{x:0,y:0,rot:0},
      // Rearing: body up about the hip, hind legs stay planted, fore legs
      // hang forward, head levels out.
      stand:{x:0,y:0,rot:1.1,bodyRot:-1.25,bodyPivot:{x:90,y:160},legAdd:[0,0,.95,.8]},
      sleep:{x:0,y:0,rot:0,art:'sleep'}},
    sleep:{
      body:'M58 204 C54 156,96 122,150 124 C202 126,228 160,224 200 C222 228,198 242,150 244 C100 246,60 234,58 204 Z',
      parts:[
        {d:'M186 216 C192 200,212 194,226 200 C238 206,240 222,230 230 C218 238,198 236,186 228 Z',fill:'head'},
        {d:'M196 206 C194 194,202 192,208 200 Z',fill:'ear'},
        {d:'M224 214 C234 214,240 220,236 226 C230 230,222 226,220 220 Z',fill:'muzzle'},
        {d:'M150 232 C160 222,184 222,188 236 C176 242,160 242,150 232 Z',fill:'body'}
      ],
      eye:[[204,212],[213,215]]
    },
    colors:{body:'#5b3e27',shade:'#4b3320',line:'#1d130b',head:'#5b3e27',headLine:'#1d130b',
      leg:'#5b3e27',legFar:'#45301d',legLine:'#1d130b',ear:'#45301d',muzzle:'#8a6a4c',nose:'#120c08',eye:'#120c08'}
  };
  const BOAR={
    artFacing:1,scale:1.1,hindLegs:[0,1],headBehind:true,hoof:10,
    modes:[['walk','Walking'],['browse','Grufola'],['run','Corsa']],
    body:'M62 122 C72 98,110 92,150 96 C176 88,202 96,212 114 C218 132,212 154,194 162 C162 172,110 172,84 164 C66 158,58 142,62 122 Z',
    head:'M196 104 C210 96,226 104,234 118 L250 138 C254 145,250 150,244 148 L226 146 C214 147,202 140,198 130 C194 120,193 110,196 104 Z',
    headParts:[
      {d:'M206 104 C202 90,212 86,218 98 Z',fill:'ear'},
      {d:'M244 136 C250 136,254 142,250 148 C246 150,242 146,242 142 Z',fill:'nose'},
      {d:'M232 144 C234 134,240 130,244 132 C242 138,238 142,232 144 Z',fill:'tusk'}
    ],
    // Short stout jointed legs; quick short steps.
    legs:jointLegs({hx:94,fx:186,far:12,hindTop:140,foreTop:146,ground:244,w:1.25,f:1}),
    legOrder:FAR_FIRST,stride:.75,runStride:.9,
    tail:'M62 112 C52 104,44 110,48 116 C52 120,48 126,42 122 C44 130,54 128,56 120 C58 116,60 114,62 112 Z',
    pivot:{x:180,y:118},eye:{x:216,y:114},tailPivot:{x:62,y:114},center:{x:134,y:244},
    joint:{a:{x:204,y:98},b:{x:198,y:132}},neck:{root:{x:180,y:118},rootWidth:64,tipWidth:40,mane:9},
    pose:{walk:{x:0,y:0,rot:0},browse:{x:6,y:48,rot:.6},run:{x:8,y:10,rot:.15}},
    colors:{body:'#9b8a74',shade:'#8a7964',line:'#33393b',head:'#9b8a74',headLine:'#33393b',
      leg:'#6d6151',legFar:'#574d40',legLine:'#33393b',ear:'#7d6e5c',nose:'#5b4a42',tusk:'#efe8d6',
      mane:'#5a4f42',hoof:'#2a2522',eye:'#1a1a1a'}
  };
  Object.assign(SPECIES,{deer:DEER,stag:STAG,wolf:WOLF,bear:BEAR,boar:BOAR});
  // Coat variants are merged once, not per frame.
  for(const sp of Object.values(SPECIES))
    if(sp.coats)sp.coatColors=Object.fromEntries(Object.entries(sp.coats).map(([k,v])=>[k,{...sp.colors,...v}]));
  // Each leg is its own subpath; its hip is the top of the subpath. Legs are articulated: the
  // joint (hock on the hind legs 0,1, knee on the fore legs 2,3) sits at a fixed share of the
  // leg's height, matching the templates (hock 57%, knee 65%); `jointAt` overrides per species.
  // The joint's x is the middle of the leg outline at that height, w its width there.
  for(const sp of Object.values(SPECIES))
    sp.legList=sp.legs.split(/(?=M)/).map((s,i)=>{
      const n=s.match(/-?\d+(\.\d+)?/g).map(Number),pts=[];
      for(let k=0;k+1<n.length;k+=2)pts.push({x:n[k],y:n[k+1]});
      const top=pts[0].y,bottom=Math.max(...pts.map(p=>p.y)),hind=i<2;
      const jy=top+(bottom-top)*(sp.jointAt?.[hind?0:1]??(hind?.57:.65));
      const near=pts.filter(p=>Math.abs(p.y-jy)<14),xs=(near.length?near:pts).map(p=>p.x);
      const x0=Math.min(...xs),x1=Math.max(...xs);
      return{d:s,x:pts[0].x,y:top+6,hind,joint:{x:(x0+x1)/2,y:jy},w:Math.max(6,x1-x0)};
    });

  const lerp=(a,b,k)=>a+(b-a)*k;
  const ease=window.ConquerUtil.smoothstep;
  // Pure gait maths for one mode, shared by all species.
  function gaitPose(mode,t,seed=0){
    // bend: flexion of each leg's joint, 0 = straight. It is positive in the swing phase (the
    // foot travelling forward, off the ground) and turned into a signed angle below: the knee
    // folds the fore foot back, the hock folds the hind foot forward.
    const out={legs:[0,0,0,0],lift:[0,0,0,0],bend:[0,0,0,0],bob:0,head:0,tail:0,chew:0};
    if(mode==='walk'){
      const p=t*Math.PI*2*1.6+seed;
      // Diagonal gait: front-left with back-right.
      const sign=[1,-1,-1,1],swing=sign.map(k=>k*Math.sin(p)),fwd=sign.map(k=>Math.max(0,k*Math.cos(p)));
      out.legs=swing.map(s=>s*.38);
      // The swinging foot clears the ground by folding the joint; a small lift on top.
      out.bend=fwd.map(v=>v*.75);
      out.lift=fwd.map(v=>v*3);
      out.bob=-Math.abs(Math.cos(p))*4+2;
      out.head=Math.sin(p*2)*.05;
      out.tail=Math.sin(p*2)*.18;
    }else if(mode==='browse'){
      // Browse: legs planted, short nibbles, a step every few seconds.
      const p=t*Math.PI*2+seed,nibble=Math.max(0,Math.sin(p*2.2));
      out.head=nibble*.08;
      out.chew=nibble;
      const shift=Math.sin(t*.9+seed*3);
      if(shift>.96){const s=Math.sin((shift-.96)/.04*Math.PI);out.legs[0]=-s*.22;out.lift[0]=s*3;out.bend[0]=s*.5}
      out.bob=Math.sin(t*1.3+seed)*.8;
      out.tail=Math.sin(t*5+seed)*(Math.sin(t*.7+seed)>.6?.25:.04);
    }else if(mode==='run'){
      // Gallop: hind pair (legs 0,1) and fore pair (2,3) reach together,
      // the body pitches over the stride. Leg order: hind near/far, fore near/far.
      const p=t*Math.PI*2*2.2+seed;
      const ph=[0,.35,Math.PI,Math.PI+.35];
      out.legs=ph.map(o=>Math.sin(p+o)*.6);
      // Legs coming forward fold tight under the body, then reach straight out.
      const fwd=ph.map(o=>Math.max(0,Math.cos(p+o)));
      out.bend=fwd.map(v=>v*1.25);
      out.lift=fwd.map(v=>v*10);
      out.bob=-Math.abs(Math.sin(p))*8+3;
      out.head=Math.sin(p*2)*.06;
      out.tail=.25+Math.sin(p)*.15;
      out.pitch=Math.sin(p)*.07;
    }else{
      // Still: standing, howling, rearing — only breathing and a tail twitch.
      out.bob=Math.sin(t*1.5+seed)*.6;
      out.tail=Math.sin(t*2+seed)*.05;
    }
    return out;
  }
  // One mode's full pose. Gait angles are authored for left-facing art;
  // right-facing art mirrors them. Pose specs per species: {x,y,rot} place
  // the head; optional gait, tilt, neck, bodyRot/bodyPivot, legAdd, art.
  function modePose(species,mode,t,seed){
    const sp=SPECIES[species],spec=sp.pose[mode]||sp.pose.walk,dir=-sp.artFacing;
    const gait=spec.gait||(['walk','browse','run'].includes(mode)?mode:'still');
    const g=gaitPose(gait,t,seed),add=spec.legAdd||[0,0,0,0];
    // Long-legged species swing less at the walk than the shared gait (stride), more at the gallop.
    const k=gait==='run'?(sp.runStride??sp.stride??1):(sp.stride??1);
    return{
      legs:g.legs.map((a,i)=>a*dir*k+add[i]),lift:g.lift.map(l=>l*k),bob:g.bob,tail:g.tail*dir,
      // Signed joint angle (authored left-facing like the gait): hock + (foot forward), knee −.
      bend:g.bend.map((b,i)=>b*(i<2?1:-1)*dir*(sp.bend??1)),
      headX:spec.x,headY:spec.y+(gait==='browse'?g.chew*2:0),headRot:spec.rot+g.head*dir,
      neck:spec.neck??(mode==='browse'?1:0),
      tilt:((spec.tilt??(mode==='browse'?-.05:0))+(g.pitch||0))*dir,
      bodyRot:spec.bodyRot||0,bodyPivot:spec.bodyPivot||null,art:spec.art||'body'
    };
  }
  // Transition from one mode to another (k 0..1). Rigid parts travel
  // continuously; a different art (sleeping) swaps inside a short crouch.
  function transitionPose(species,from,to,k,t,seed){
    const a=modePose(species,from,t,seed),b=modePose(species,to,t,seed),e=ease(Math.max(0,Math.min(1,k)));
    const out={};
    for(const key of Object.keys(a)){
      const va=a[key],vb=b[key];
      out[key]=Array.isArray(va)?va.map((v,i)=>lerp(v,vb[i],e)):typeof va==='number'?lerp(va,vb,e):(e<.5?va:vb);
    }
    out.bodyPivot=b.bodyPivot||a.bodyPivot;
    out.crouch=a.art!==b.art?Math.sin(e*Math.PI):0;
    return out;
  }
  // Legacy blend: 0 = walk, 1 = browse.
  const blendedPose=(species,t,seed,blend)=>transitionPose(species,'walk','browse',blend,t,seed);

  const pathCache=new Map();
  const path=d=>{let p=pathCache.get(d);if(!p){p=new Path2D(d);pathCache.set(d,p)}return p};
  function fillStroke(ctx,d,fill,line,lw){
    const p=path(d);ctx.fillStyle=fill;ctx.fill(p);
    if(line){ctx.strokeStyle=line;ctx.lineWidth=lw;ctx.lineJoin='round';ctx.stroke(p)}
  }
  const rotateAbout=(ctx,p,a)=>{ctx.translate(p.x,p.y);ctx.rotate(a);ctx.translate(-p.x,-p.y)};
  // Draws one animal. (x,y) = ground point under its feet, size = on-screen
  // height of the 256-unit art box, facing 1 = right / -1 = left.
  // Modes: opts.mode is the target; opts.from + opts.blend (0..1) animate a
  // transition into it. Without opts.from, walk/browse keep the legacy blend
  // (0 = walk, 1 = browse); other modes are shown fully.
  function drawAnimal(species,ctx,x,y,size,opts={}){
    // opts.coat picks a coat variant where the species has them (horse).
    const sp=SPECIES[species],c=sp.coatColors?.[opts.coat]||sp.colors;
    const t=opts.t||0,seed=opts.seed||0,facing=opts.facing>=0?1:-1,mode=opts.mode||'walk';
    let pose;
    if(opts.from)pose=transitionPose(species,opts.from,mode,opts.blend??1,t,seed);
    else if(mode==='walk'||mode==='browse')pose=blendedPose(species,t,seed,Math.max(0,Math.min(1,opts.blend??(mode==='browse'?1:0))));
    else pose=transitionPose(species,mode,mode,1,t,seed);
    // opts.poseAdd (optional): angles and offsets added to the pose on the same rig (a horse
    // collapsing when it is killed under its rider, settlement-mounted2d.js): legs, bend (arrays),
    // headX/headY/headRot, tilt, bob; bodyRot with bodyPivot replaces the pose's own.
    if(opts.poseAdd){
      const q=opts.poseAdd;pose={...pose};
      if(q.legs)pose.legs=pose.legs.map((v,i)=>v+(q.legs[i]||0));
      if(q.bend)pose.bend=(pose.bend||[0,0,0,0]).map((v,i)=>v+(q.bend[i]||0));
      for(const k of ['headX','headY','headRot','tilt','bob','tail'])if(q[k])pose[k]=(pose[k]||0)+q[k];
      if(q.bodyPivot){pose.bodyPivot=q.bodyPivot;pose.bodyRot=q.bodyRot||0}
    }
    size*=sp.scale||1;
    const s=size/256,lw=Math.max(.55,size/90)/s;
    ctx.save();
    ctx.translate(x,y);ctx.scale(facing*sp.artFacing*s,s);ctx.translate(-sp.center.x,-sp.center.y);
    // Soft ground shadow.
    ctx.fillStyle='rgba(30,40,20,.22)';ctx.beginPath();
    ctx.ellipse(sp.center.x,sp.center.y-2,78,12,0,0,Math.PI*2);ctx.fill();
    if(pose.crouch){
      // Squash about the ground while one art swaps for another.
      ctx.translate(sp.center.x,sp.center.y);ctx.scale(1+pose.crouch*.08,1-pose.crouch*.18);ctx.translate(-sp.center.x,-sp.center.y);
    }
    if(pose.art==='sleep'){drawSleeping(ctx,sp,c,lw,t,size);ctx.restore();return}
    // Rearing: the whole animal turns about its hind feet, hind legs stay planted.
    if(pose.bodyRot&&pose.bodyPivot)rotateAbout(ctx,pose.bodyPivot,pose.bodyRot);
    const hind=sp.hindLegs||[];
    // Far legs (1, 3) a shade darker, all legs under the body; legOrder draws the far pair first.
    (sp.legOrder||[0,1,2,3]).forEach(i=>{
      ctx.save();ctx.translate(0,-pose.lift[i]);
      drawLeg(ctx,sp,c,sp.legList[i],i,pose.legs[i]-(hind.includes(i)?pose.bodyRot:0),pose.bend?.[i]||0,lw);
      ctx.restore();
    });
    ctx.translate(0,pose.bob);
    rotateAbout(ctx,{x:sp.center.x,y:150},pose.tilt);
    // Head anchor: the head pivot carried by the head placement.
    const anchor={x:sp.pivot.x+pose.headX,y:sp.pivot.y+pose.headY};
    if(sp.woolNeck&&pose.neck>.02){
      // Fleece-covered neck from inside the body down to the lowered head.
      const n=sp.woolNeck;ctx.lineCap='round';
      ctx.strokeStyle=c.line;ctx.lineWidth=n.width*pose.neck+lw*2;
      ctx.beginPath();ctx.moveTo(n.x,n.y);ctx.lineTo(anchor.x,anchor.y);ctx.stroke();
      ctx.strokeStyle=c.body;ctx.lineWidth=n.width*pose.neck;ctx.stroke();
    }
    if(sp.headBehind)drawHead(ctx,sp,c,pose,lw,size);
    ctx.save();rotateAbout(ctx,sp.tailPivot,pose.tail);
    fillStroke(ctx,sp.tail,c[sp.tailFill||'body'],c.line,lw);ctx.restore();
    fillStroke(ctx,sp.body,c.body,c.line,lw);
    // A low belly shade keeps light coats readable on light ground.
    ctx.save();ctx.clip(path(sp.body));ctx.fillStyle=c.shade;
    ctx.beginPath();ctx.ellipse(sp.center.x,sp.shadeY??sp.center.y-50,110,24,0,0,Math.PI*2);ctx.fill();ctx.restore();
    if(!sp.headBehind)drawHead(ctx,sp,c,pose,lw,size);
    // Riders and gear (settlement-mounted2d.js) draw in the body's art space, so they
    // follow the gait's bob and pitch; flip says whether the art is mirrored.
    if(opts.onBody)opts.onBody(ctx,{pose,lw,colors:c,sp,flip:facing*sp.artFacing});
    ctx.restore();
  }
  // One articulated leg: the whole leg turns about the hip (angle), the part below the joint
  // turns again about the joint (bend). Each part is the same outline clipped at the joint, so
  // the leg keeps its drawn shape when straight; a round cap in the leg colour hides the seam.
  const HALF_UP=new Map(),HALF_DOWN=new Map();
  function half(leg,up){
    const cache=up?HALF_UP:HALF_DOWN;let p=cache.get(leg);if(p)return p;
    p=new Path2D();const y=leg.joint.y+(up?2:-2);
    if(up)p.rect(leg.joint.x-400,y-800,800,800);else p.rect(leg.joint.x-400,y,800,800);
    cache.set(leg,p);return p;
  }
  function drawLeg(ctx,sp,c,leg,i,angle,bend,lw){
    const fill=i%2?c.legFar:c.leg,p=path(leg.d);
    rotateAbout(ctx,leg,angle);
    ctx.strokeStyle=c.legLine;ctx.lineWidth=lw;ctx.lineJoin='round';
    // Lower part (cannon and hoof), turned about the joint.
    ctx.save();rotateAbout(ctx,leg.joint,bend);ctx.clip(half(leg,false));
    ctx.fillStyle=fill;ctx.fill(p);
    if(sp.hoof){ctx.save();ctx.clip(p);ctx.fillStyle=c.hoof;ctx.fillRect(leg.joint.x-40,sp.center.y-sp.hoof-4,80,40);ctx.restore()}
    ctx.stroke(p);ctx.restore();
    // Joint cap, then the upper part (thigh / forearm) over it.
    if(bend){ctx.fillStyle=fill;ctx.beginPath();ctx.arc(leg.joint.x,leg.joint.y,Math.max(0,leg.w/2-lw*.3),0,Math.PI*2);ctx.fill()}
    ctx.save();ctx.clip(half(leg,true));ctx.fillStyle=fill;ctx.fill(p);ctx.stroke(p);ctx.restore();
  }
  // The head is rigid: only moved and rotated, never reshaped.
  function drawHead(ctx,sp,c,pose,lw,size){
    if(sp.neck){
      // Dedicated neck: tapered piece from the hidden root to the moved throat,
      // then the rigid head (cut at the throat) turned about its own joint.
      const {a,b}=sp.joint,j={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
      // tipOnJoint: the neck ends exactly on the moved and turned throat line (no corner of the
      // neck sticks out past a short, maneless crest such as the goat's or the cow's).
      let edge=null;
      if(sp.neck.tipOnJoint){
        const cs=Math.cos(pose.headRot),sn=Math.sin(pose.headRot);
        const turn=p=>({x:j.x+(p.x-j.x)*cs-(p.y-j.y)*sn+pose.headX,y:j.y+(p.x-j.x)*sn+(p.y-j.y)*cs+pose.headY});
        edge={a:turn(a),b:turn(b)};
      }
      drawNeck(ctx,sp,c,lw,{x:j.x+pose.headX,y:j.y+pose.headY},edge);
      ctx.save();ctx.translate(pose.headX,pose.headY);rotateAbout(ctx,j,pose.headRot);
      // Antlers and horns reach past the throat line: they ride the head unclipped.
      for(const s of sp.headStrokes||[])if(s.far)drawStroke(ctx,s,c,lw);
      if(sp.horn){ctx.save();ctx.translate(sp.farHorn.x,sp.farHorn.y);fillStroke(ctx,sp.horn,c.hornFar,c.hornLine,lw);ctx.restore()}
      ctx.save();ctx.clip(jointSide(sp,true));drawHeadArt(ctx,sp,c,lw,size,false,false);ctx.restore();
      if(sp.horn)fillStroke(ctx,sp.horn,c.horn,c.hornLine,lw);
      for(const s of sp.headStrokes||[])if(!s.far)drawStroke(ctx,s,c,lw);
      ctx.restore();
      return;
    }
    ctx.save();ctx.translate(pose.headX,pose.headY);rotateAbout(ctx,sp.pivot,pose.headRot);
    drawHeadArt(ctx,sp,c,lw,size);
    ctx.restore();
  }
  function drawNeck(ctx,sp,c,lw,tip,edge=null){
    const n=sp.neck,r=n.root,dx=tip.x-r.x,dy=tip.y-r.y,len=Math.hypot(dx,dy)||1;
    // Normal pointing to the crest (away from the throat) carries the mane.
    let nx=dy/len,ny=-dx/len;
    if(nx*(sp.joint.a.x-sp.joint.b.x)+ny*(sp.joint.a.y-sp.joint.b.y)<0){nx=-nx;ny=-ny}
    if(edge){
      // Crest root → crest end of the throat line (a) → throat (b) → throat root.
      ctx.beginPath();ctx.moveTo(r.x+nx*n.rootWidth/2,r.y+ny*n.rootWidth/2);
      ctx.lineTo(edge.a.x,edge.a.y);ctx.lineTo(edge.b.x,edge.b.y);
      ctx.lineTo(r.x-nx*n.rootWidth/2,r.y-ny*n.rootWidth/2);ctx.closePath();
      ctx.fillStyle=c.head;ctx.fill();
      // Outline the two sides only: no seam where the neck meets the head.
      ctx.beginPath();ctx.moveTo(r.x+nx*n.rootWidth/2,r.y+ny*n.rootWidth/2);ctx.lineTo(edge.a.x,edge.a.y);
      ctx.moveTo(edge.b.x,edge.b.y);ctx.lineTo(r.x-nx*n.rootWidth/2,r.y-ny*n.rootWidth/2);
      ctx.strokeStyle=c.headLine;ctx.lineWidth=lw;ctx.lineCap='round';ctx.stroke();
      return;
    }
    // Tapered neck with a rounded end at the tip: a half disc ahead of the throat point, so the neck
    // never shows a cut corner behind the poll where the head (clipped at the throat line) does not
    // reach. The head drawn next covers the inner half of the cap.
    const fx=dx/len,fy=dy/len,a0=Math.atan2(ny,nx),a1=Math.atan2(-ny,-nx),ccw=(-ny*fx+nx*fy)<0;
    const quad=(w0,w1)=>{ctx.beginPath();
      ctx.moveTo(r.x+nx*w0/2,r.y+ny*w0/2);ctx.lineTo(tip.x+nx*w1/2,tip.y+ny*w1/2);
      ctx.arc(tip.x,tip.y,w1/2,a0,a1,ccw);
      ctx.lineTo(r.x-nx*w0/2,r.y-ny*w0/2);ctx.closePath()};
    quad(n.rootWidth,n.tipWidth);ctx.fillStyle=c.head;ctx.fill();
    ctx.strokeStyle=c.headLine;ctx.lineWidth=lw;ctx.lineJoin='round';
    if(n.mane){
      // Mane strip along the crest edge, carried past the tip and clipped to the neck: it follows the
      // rounded end and runs on under the head instead of stopping square behind the poll.
      const e=n.tipWidth/2,m=n.mane;
      ctx.save();quad(n.rootWidth,n.tipWidth);ctx.clip();
      ctx.beginPath();
      ctx.moveTo(r.x+nx*n.rootWidth/2,r.y+ny*n.rootWidth/2);ctx.lineTo(tip.x+nx*e+fx*e,tip.y+ny*e+fy*e);
      ctx.lineTo(tip.x+nx*(e-m)+fx*e,tip.y+ny*(e-m)+fy*e);
      ctx.lineTo(r.x+nx*(n.rootWidth/2-m),r.y+ny*(n.rootWidth/2-m));ctx.closePath();
      ctx.fillStyle=c.mane;ctx.fill();
      ctx.beginPath();ctx.moveTo(r.x+nx*(n.rootWidth/2-m),r.y+ny*(n.rootWidth/2-m));
      ctx.lineTo(tip.x+nx*(e-m)+fx*e,tip.y+ny*(e-m)+fy*e);ctx.stroke();      // inner edge of the mane
      ctx.restore();
    }
    quad(n.rootWidth,n.tipWidth);ctx.stroke();
  }
  function drawHeadArt(ctx,sp,c,lw,size,strokes=true,horns=true){
    if(sp.horn&&horns){ctx.save();ctx.translate(sp.farHorn.x,sp.farHorn.y);fillStroke(ctx,sp.horn,c.hornFar,c.hornLine,lw);ctx.restore()}
    if(strokes)for(const s of sp.headStrokes||[])if(s.far)drawStroke(ctx,s,c,lw);
    fillStroke(ctx,sp.head,c.head,c.headLine,lw);
    if(sp.beard)fillStroke(ctx,sp.beard,c.beard,c.headLine,lw);
    for(const part of sp.headParts||[])fillStroke(ctx,part.d,c[part.fill],c.headLine,lw);
    if(sp.horn&&horns)fillStroke(ctx,sp.horn,c.horn,c.hornLine,lw);
    if(strokes)for(const s of sp.headStrokes||[])if(!s.far)drawStroke(ctx,s,c,lw);
    if(size>=24){ctx.fillStyle=c.eye;ctx.beginPath();ctx.arc(sp.eye.x,sp.eye.y,4.5,0,Math.PI*2);ctx.fill()}
  }
  // Branching parts (antlers) as outlined round-capped polylines.
  function drawStroke(ctx,s,c,lw){
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    for(const [color,width] of [[c.headLine,s.width+lw*2],[c[s.color],s.width]]){
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
      for(const line of s.lines){ctx.moveTo(line[0][0],line[0][1]);for(const [px,py] of line.slice(1))ctx.lineTo(px,py)}
      ctx.stroke();
    }
    ctx.restore();
  }
  // Sleeping art: a curled body that breathes slowly.
  function drawSleeping(ctx,sp,c,lw,t,size){
    const z=sp.sleep,breath=1+Math.sin(t*1.4)*.025;
    ctx.translate(sp.center.x,sp.center.y);ctx.scale(1,breath);ctx.translate(-sp.center.x,-sp.center.y);
    fillStroke(ctx,z.body,c.body,c.line,lw);
    for(const part of z.parts)fillStroke(ctx,part.d,c[part.fill],c.line,lw);
    if(size>=24&&z.eye){ctx.strokeStyle=c.line;ctx.lineWidth=lw*1.4;ctx.lineCap='round';ctx.beginPath();
      ctx.moveTo(z.eye[0][0],z.eye[0][1]);ctx.lineTo(z.eye[1][0],z.eye[1][1]);ctx.stroke()}
  }
  // Half-plane on one side of the throat line (head side or neck side).
  const jointCache=new Map();
  function jointSide(sp,head){
    const key=sp.joint.a.x+','+sp.joint.a.y+','+head;let p=jointCache.get(key);if(p)return p;
    const {a,b}=sp.joint,len=Math.hypot(b.x-a.x,b.y-a.y),dx=(b.x-a.x)/len,dy=(b.y-a.y)/len;
    let nx=-dy,ny=dx;
    if((sp.pivot.x-a.x)*nx+(sp.pivot.y-a.y)*ny>0){nx=-nx;ny=-ny}
    if(!head){nx=-nx;ny=-ny}
    const shift=0,F=600,ax=a.x+nx*shift,ay=a.y+ny*shift,bx=b.x+nx*shift,by=b.y+ny*shift;
    p=new Path2D();
    p.moveTo(ax-dx*F,ay-dy*F);p.lineTo(bx+dx*F,by+dy*F);
    p.lineTo(bx+dx*F+nx*F,by+dy*F+ny*F);p.lineTo(ax-dx*F+nx*F,ay-dy*F+ny*F);p.closePath();
    jointCache.set(key,p);return p;
  }
  // Body capsule in world units (World3D card depth and collider, settlement-world3d.js): a
  // horizontal capsule along the body, from the body outline of the art. sizeFactor = on-screen
  // art box height per unit of view scale (livestock: 5.75); dir = unit world heading of the
  // body. Art → world: horizontal px/(U·scale·1.22) along the screen, vertical px/(U·scale·0.9).
  for(const sp of Object.values(SPECIES)){
    const n=sp.body.match(/-?\d+(\.\d+)?/g).map(Number),xs=n.filter((_,i)=>i%2===0),ys=n.filter((_,i)=>i%2===1);
    sp.bodyBox={x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)};
  }
  function capsule(species,sizeFactor,dir){
    const sp=SPECIES[species],b=sp.bodyBox,u=typeof U==='number'?U:12;
    const px=sizeFactor*(sp.scale||1)/256,h=px/(u*1.22),v=px/(u*.9);
    const half=(b.x1-b.x0)/2*h,len=Math.hypot(dir?.x||0,dir?.y||0)||1;
    return{axis:{x:(dir?.x||1)/len*half,y:(dir?.y||0)/len*half},
      z:(sp.center.y-(b.y0+b.y1)/2)*v,r:(b.y1-b.y0)/2*v,kind:'animal:'+species};
  }
  // World3D: the animal as a depth-tested card with its body capsule (settlement-world3d.js
  // figure()). The gait is cut into PHASES poses per cycle, so every animal of the same species,
  // mode and coat shares a few atlas tiles; the tile is painted facing right and mirrored.
  // o: {id, mode, blend, t, seed, facing, coat, heading (world vector or null), sizeFactor (5.75),
  // span}. Returns false when World3D is not collecting figures (the caller draws in 2D).
  const PHASES=8,GAIT_FREQ={walk:1.6,run:2.2,browse:1};
  // ---------- eight views (ANIMAL-VIEWS-261127) ----------
  // E/W are the approved side art (drawAnimal). SE S SW NW N NE come from the same art built part by
  // part in Blender (tools/blender/animal_views.py) and traced back to the art's own units
  // (src/assets/animal-views.js, window.ConquerAnimalViews): frames idle and p0..p7 (walk phases).
  // Each region is filled in its coat colour, each group outlined like the art (a thick stroke under
  // the fills, so only the group's outer edge stays). Same scale and line weight as drawAnimal.
  const VIEW_NAMES=['E','SE','S','SW','W','NW','N','NE'];
  const viewOfScreen=(dx,dy)=>VIEW_NAMES[((Math.round(Math.atan2(dy,dx)/(Math.PI/4))%8)+8)%8];
  // View of a world heading h at p: the screen axes normalised (as ConquerMounted2D.viewAt), so the
  // flattened iso ground spreads the eight ground directions evenly over the eight views.
  function viewAt(p,h){
    if(typeof w2sRaw!=='function'||!h||!(Math.hypot(h.x,h.y)>1e-6))return null;
    const o=w2sRaw(p,0),X=w2sRaw({x:p.x+1,y:p.y},0),Y=w2sRaw({x:p.x,y:p.y+1},0);
    const a=X.x-o.x,b=Y.x-o.x,c=X.y-o.y,d=Y.y-o.y,A=Math.hypot(a,b)||1,B=Math.hypot(c,d)||1;
    return viewOfScreen((a*h.x+b*h.y)/A,(c*h.x+d*h.y)/B);
  }
  const viewSet=species=>window.ConquerAnimalViews?.[species]||null;
  // Whether a pose has traced views: walking (no blend into browse) or standing still.
  function viewPose(species,mode,blend){
    const sp=SPECIES[species];if(!sp||!viewSet(species))return null;
    const gait=sp.pose[mode]?.gait||(GAIT_FREQ[mode]?mode:'still');
    if(mode==='walk'&&!(blend>.01))return'walk';
    if(gait==='still'&&!sp.pose[mode]?.art&&!sp.pose[mode]?.bodyRot&&(sp.pose[mode]?.rot??0)===(sp.pose.walk?.rot??0))return'idle';
    return null;
  }
  function drawView(species,g,x,y,size,o={}){
    const sp=SPECIES[species],set=viewSet(species),V=set?.views?.[o.view];
    if(!sp||!V)return false;
    const name=o.phase===null||o.phase===undefined?'idle':'p'+o.phase,fi=Math.max(0,set.poses.indexOf(name));
    const frame=V.frames[fi]||V.frames[0],c=sp.coatColors?.[o.coat]||sp.colors;
    const color=t=>t.startsWith('coat:')?c[t.slice(5)]||c.line:t;
    const S=size*(sp.scale||1),s=S/256,lw=Math.max(.55,S/90)/s;
    g.save();g.translate(x,y);g.scale(s,s);
    g.fillStyle='rgba(30,40,20,.22)';g.beginPath();g.ellipse(0,-2,V.shadow,12,0,0,Math.PI*2);g.fill();
    g.lineJoin='round';g.lineCap='round';
    const groups=new Map();
    for(const r of frame){const part=set.parts[r[0]];let gr=groups.get(part.group);if(!gr)groups.set(part.group,gr={part,regions:[]});gr.regions.push(r)}
    for(const {part,regions} of groups.values()){
      if(part.outline){g.strokeStyle=color(part.outline);g.lineWidth=lw*2;for(const r of regions)g.stroke(path(r[1]))}
      for(const r of regions){g.fillStyle=color(set.parts[r[0]].fill);g.fill(path(r[1]),'evenodd')}
    }
    g.restore();
    return true;
  }
  function card(species,p,z,o={}){
    const W=window.ConquerWorld3D;if(!W?.figure||!SPECIES[species])return false;
    const sp=SPECIES[species],mode=o.mode||'walk',sizeFactor=Math.round((o.sizeFactor||5.75)*100)/100;
    const gait=sp.pose[mode]?.gait||(GAIT_FREQ[mode]?mode:'still'),f=GAIT_FREQ[gait]||0;
    let b=0,tp=0;
    if(f){const c=(o.t||0)*f+(o.seed||0)/(Math.PI*2);b=Math.floor((c-Math.floor(c))*PHASES);tp=(b+.5)/PHASES/f}
    const blend=o.blend??(mode==='browse'?1:0),coat=o.coat||'';
    // Off-profile view (no overlay gear, which is side art only): its own tile, never mirrored.
    const vp=!o.overlay&&o.heading?viewPose(species,mode,blend):null,view=vp?viewAt(p,o.heading):null;
    if(view&&view!=='E'&&view!=='W'&&viewSet(species).views[view]){
      const phase=vp==='walk'?b:null;
      const key=['av',species,view,phase===null?'idle':phase,coat,sizeFactor].join('|');
      const paint=g=>{const s=w2s({x:0,y:0},0),size=Math.max(1.5,State.view.scale*sizeFactor);drawView(species,g,s.x,s.y,size,{view,phase,coat:o.coat})};
      return W.figure(p,z,key,paint,o.id??key,false,{span:o.span||1,capsule:capsule(species,sizeFactor,o.heading)});
    }
    // o.overlay(g,{x,y,size,facing:1,t}) paints extra gear over the animal (the joust caparison);
    // o.overlayKey says what changes it.
    const key=['a',species,mode,blend,coat,b,sizeFactor,o.overlayKey||''].join('|');
    const h=o.heading&&Math.hypot(o.heading.x,o.heading.y)>1e-6?o.heading:W.screenAxis?.(o.facing??1)||{x:1,y:0};
    const paint=g=>{const s=w2s({x:0,y:0},0),size=Math.max(1.5,State.view.scale*sizeFactor);
      drawAnimal(species,g,s.x,s.y,size,{t:tp,seed:0,facing:1,mode,blend,coat:o.coat});
      if(o.overlay)o.overlay(g,{x:s.x,y:s.y,size,facing:1,t:tp})};
    return W.figure(p,z,key,paint,o.id??key,(o.facing??1)<0,{span:o.span||1,capsule:capsule(species,sizeFactor,h)});
  }
  const drawSheep=(ctx,x,y,size,opts)=>drawAnimal('sheep',ctx,x,y,size,opts);
  const drawGoat=(ctx,x,y,size,opts)=>drawAnimal('goat',ctx,x,y,size,opts);
  const drawCow=(ctx,x,y,size,opts)=>drawAnimal('cow',ctx,x,y,size,opts);
  const drawHorse=(ctx,x,y,size,opts)=>drawAnimal('horse',ctx,x,y,size,opts);
  window.ConquerAnimals={SPECIES,SHEEP:SPECIES.sheep,HEAD:SPECIES.sheep.pose,COLORS:SPECIES.sheep.colors,
    gaitPose,sheepPose:gaitPose,blendedPose:(t,seed,blend)=>blendedPose('sheep',t,seed,blend),blendedPoseOf:blendedPose,
    modePose,transitionPose,capsule,card,VIEW_NAMES,viewAt,drawView,
    drawAnimal,drawSheep,drawGoat,drawCow,drawHorse};
})();
