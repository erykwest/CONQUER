'use strict';
// HERALDIC STANDARDS (09/12/2026): regiment standards wear the full arms with their charge, painted
// synchronously from the shared heraldry data; cloth shape and gilt finial by troop role; enemies in
// their faction's arms; the cached tiles hold the whole standard and are not repainted every frame.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ROOT=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(ROOT,'src',f),'utf8');

// A 2D context that keeps its transform and the screen bounding box of what it draws.
function trackingContext(){
  const stack=[];let m=[1,0,0,1,0,0];const box={x0:Infinity,y0:Infinity,x1:-Infinity,y1:-Infinity},calls=[];
  const pt=(x,y)=>{const X=m[0]*x+m[2]*y+m[4],Y=m[1]*x+m[3]*y+m[5];box.x0=Math.min(box.x0,X);box.y0=Math.min(box.y0,Y);box.x1=Math.max(box.x1,X);box.y1=Math.max(box.y1,Y)};
  const mul=(a,b,c,d,e,f)=>{m=[m[0]*a+m[2]*b,m[1]*a+m[3]*b,m[0]*c+m[2]*d,m[1]*c+m[3]*d,m[0]*e+m[2]*f+m[4],m[1]*e+m[3]*f+m[5]]};
  const g={fillStyle:'#000',strokeStyle:'#000',lineWidth:1,globalAlpha:1,lineCap:'butt',lineJoin:'miter',globalCompositeOperation:'source-over',box,calls,
    save(){stack.push(m.slice())},restore(){m=stack.pop()||m},translate(x,y){mul(1,0,0,1,x,y)},scale(x,y){mul(x,0,0,y,0,0)},
    setTransform(a,b,c,d,e,f){m=[a,b,c,d,e,f]},transform(a,b,c,d,e,f){mul(a,b,c,d,e,f)},getTransform(){return{a:m[0],b:m[1],c:m[2],d:m[3],e:m[4],f:m[5]}},
    moveTo:pt,lineTo:pt,quadraticCurveTo(cx,cy,x,y){pt(cx,cy);pt(x,y)},bezierCurveTo(a,b,c,d,x,y){pt(a,b);pt(c,d);pt(x,y)},
    arc(x,y,r){pt(x-r,y-r);pt(x+r,y+r)},rect(x,y,w,h){pt(x,y);pt(x+w,y+h)},
    drawImage(img,...a){const [x,y,w,h]=a.length>=8?a.slice(4):a;pt(x,y);pt(x+w,y+h);calls.push(['drawImage'])},
    beginPath(){},closePath(){},fill(p){calls.push(['fill',p?.d,this.fillStyle])},stroke(p){calls.push(['stroke',p?.d])},clip(){},
    fillRect(){calls.push(['fillRect',this.fillStyle])},clearRect(){}};
  return g;
}
function figuresSandbox(heraldry={}){
  const clothContexts=[];
  const State={view:{scale:1.6},heraldry,policies:{},clock:{day:0,speed:1}};
  const box={window:{},State,Math,Number,String,Object,Array,Map,Set,JSON,console,U:12,performance:{now:()=>0},devicePixelRatio:1,
    Path2D:class{constructor(d){this.d=d}},
    document:{createElement:()=>({width:0,height:0,getContext:()=>{const g=trackingContext();clothContexts.push(g);return g}})},
    REIGN_COLOR_1:'#b53636',REIGN_COLOR_2:'#355fb8',REIGN_COLOR_1_DARK:'#7f2323',REIGN_COLOR_2_DARK:'#243f79',
    VILLAGER_SKIN:'#d99a83',HAIR_COLORS:{brown:'#65452f'},w2s:p=>({x:p.x,y:p.y}),w2sRaw:p=>({x:p.x,y:p.y}),terrainElevation:()=>0,
    withProjectionGroundZ:(z,fn)=>fn(),withUrbanFigureOcclusion:(p,z,fn)=>fn(),villagerHair:()=>'brown',
    peasantHash:s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}};
  const context=vm.createContext(box);
  for(const f of ['settlement-util.js','heraldry-symbols.js','heraldry-shapes.js','settlement-wardrobe.js','settlement-population-figures.js','settlement-combat-rules.js'])
    vm.runInContext(read(f),context,{filename:f});
  return{run:src=>vm.runInContext(src,context),box,State,clothContexts};
}
const S=figuresSandbox();
const W=S.box.window;

// 1. Shape and finial by troop role (product owner's board, column A); squads are pikemen.
const roles=['levySpear','levyArcher','infantry','archer','manAtArms','knight'];
const styles=roles.map(r=>S.run(`heraldStandardStyle(${JSON.stringify(r)})`));
assert.deepEqual(styles.map(s=>s.shape),['pennon','forked','gonfalon','swallow','banner','standard'],'one cloth shape per role');
assert.deepEqual(styles.map(s=>s.finial),['spear','arrow','sword','arrow','halberd','horse'],'finial by the troop type');
assert.equal(new Set(styles.map(s=>s.shape)).size,roles.length,'every role reads apart by its shape');
for(const r of roles)assert.equal(S.run(`heraldStandardRole({troopRole:${JSON.stringify(r)},kind:'infantry'})`),r);
assert.equal(S.run(`heraldStandardRole({kind:'squad'})`),'infantry','a battle squad is pikemen');
assert.equal(S.run(`heraldStandardRole({kind:'archer'})`),'archer');
assert.equal(S.run(`heraldStandardRole({kind:'patrol'})`),null);
assert.deepEqual({...S.run(`heraldStandardStyle(null)`)},{shape:'banner',finial:'ball'},'no role: square banner with the ball');

// 2. Arms: the realm's campaign heraldry with its charge; enemies in their faction's arms (E2).
const realm=S.run(`heraldStandardArms(null)`);
assert.equal(realm.symbol,'lion','default realm arms carry their charge');
const custom=figuresSandbox({pattern:'cross',c1:'#112233',c2:'#445566',symbol:'eagle',c3:'#778899',c4:'#aabbcc'});
assert.equal(custom.run(`heraldStandardArms(null)`).symbol,'eagle','the standard follows State.heraldry');
const hostile=W.ConquerCombatRules.liveryOf('dev_hostile'),outlaw=W.ConquerCombatRules.liveryOf('outlaw');
for(const l of [hostile,outlaw]){
  assert.ok(l.arms&&W.ConquerHeraldryShapes.PATTERNS[l.arms.pattern]!==undefined,'faction arms use a known partition');
  assert.ok(W.CONQUER_HERALDRY_SYMBOLS.some(s=>s.id===l.arms.symbol),'faction arms use a known charge');
}
assert.deepEqual([hostile.arms.c1,hostile.arms.c2],[hostile.main,hostile.alt],'enemy arms are in its livery colours');
assert.equal(S.run(`heraldStandardArms({main:'#010203',alt:'#040506'})`).symbol,'none','a livery without arms: per pale, no charge');
W.ConquerCombatRules.configureFactions({
  red:{livery:{main:'#aa0000',alt:'#ffffff',arms:{pattern:'pale',c1:'#aa0000',c2:'#ffffff',symbol:'bear',c3:'#000000',c4:'#ffffff'}}},
  bad:{livery:{main:'#aa0000',alt:'#ffffff',arms:{pattern:'pale',c1:'red',c2:'#ffffff',symbol:'bear',c3:'#000000',c4:'#ffffff'}}}});
assert.equal(W.ConquerCombatRules.liveryOf('red').arms.symbol,'bear','configured faction arms are kept');
assert.equal(W.ConquerCombatRules.liveryOf('bad').arms,undefined,'invalid configured arms are dropped');

// 3. The charge is painted on the cloth (no SVG raster), in c3, for the realm and for enemies.
function paint(sandbox,role,livery=null,regiment=true,scale=1.6,sway=.5){
  sandbox.State.view.scale=scale;sandbox.clothContexts.length=0;
  const g=trackingContext();sandbox.box.__g=g;sandbox.box.__l=livery;
  sandbox.run(`drawHeraldStandard(__g,{x:200,y:300},'reg-1',0,__l,${regiment},${sway},${JSON.stringify(role)})`);
  return{g,cloth:sandbox.clothContexts.flatMap(c=>c.calls)};
}
const symbolPath=id=>{const s=W.CONQUER_HERALDRY_SYMBOLS.find(x=>x.id===id);return W.CONQUER_HERALDRY_SOURCES[s.source].path};
const sourcePaths=new Set(Object.values(W.CONQUER_HERALDRY_SOURCES).map(s=>s.path));
for(const role of roles){
  const {g,cloth}=paint(S,role);
  assert.ok(cloth.some(c=>c[0]==='fill'&&c[1]===symbolPath('lion')&&c[2]===realm.c3),role+': the realm charge is painted on the cloth');
  assert.ok(g.calls.filter(c=>c[0]==='drawImage').length>=8,role+': the cloth is laid in waving strips (ships wave)');
}
{
  const {cloth}=paint(S,'archer',hostile);
  assert.ok(cloth.some(c=>c[0]==='fill'&&c[1]===symbolPath(hostile.arms.symbol)&&c[2]===hostile.arms.c3),'enemy standards carry their faction charge');
  const plain=paint(S,'archer',{main:'#010203',alt:'#040506'});
  assert.ok(!plain.cloth.some(c=>c[0]==='fill'&&sourcePaths.has(c[1])),'no charge without arms');
}
assert.doesNotMatch(read('settlement-population-figures.js').match(/function drawHeraldStandard[\s\S]*?\n}\n/)[0],/__conquerHeraldryCanvas/,
  'the standard does not wait for the SVG heraldry raster');

// The arms (the costly charge) are painted once per shape, arms and size: the nine quantised sways
// of the cached tiles reuse that flat cloth.
{
  const F=figuresSandbox();let charges=0;
  for(let k=-4;k<=4;k++){const {cloth}=paint(F,'knight',null,true,3,k/4);charges+=cloth.filter(c=>c[0]==='fill'&&c[1]===symbolPath('lion')).length}
  assert.equal(charges,1,'one arms painting for the nine sways');
}

// 4. Everything drawn stays inside heraldStandardExtent at every sway the tiles use: the cached tile
//    never clips cloth, swinging tails or finial.
for(const regiment of [true,false])for(const scale of [.5,1.6,4,12])for(const role of [...roles,null])for(const sway of [-1,-.5,0,.5,1]){
  const {g}=paint(S,role,null,regiment,scale,sway);
  S.State.view.scale=scale;S.box.__r=role;
  const e=S.run(`heraldStandardExtent(${regiment},__r)`),b=g.box;
  const tag=`${role} regiment=${regiment} scale=${scale} sway=${sway}`;
  assert.ok([b.x0,b.x1,b.y0,b.y1].every(Number.isFinite)&&b.y1-b.y0>30*S.run(`heraldStandardScale(${regiment})`),tag+': the standard was traced');
  assert.ok(b.x0>=200-e.left-1e-6&&b.x1<=200+e.right+1e-6,tag+': inside the tile horizontally '+JSON.stringify({b,e}));
  assert.ok(b.y0>=300-e.up-1e-6&&b.y1<=300+e.down+1e-6,tag+': inside the tile vertically '+JSON.stringify({b,e}));
}

// 5. Combat overlay: the role reaches the standard and is part of the tile key; tiles are baked once,
//    later frames reuse them (no vector repaint per frame); a new zoom tier bakes once more.
{
  const {fixture}=require('./combat-render-regression.cjs');
  const q=fixture(),bakes=[];
  Object.assign(q.sandbox,{heraldStandardWave:()=>.3,heraldStandardRole:u=>u.troopRole||null,
    heraldStandardExtent:()=>({left:40,up:60,right:6,down:2}),
    drawHeraldStandard:(g,base,id,phase,livery,regiment,sway,role)=>bakes.push({id,role,regiment,base,livery:!!livery})});
  const unit=(id,troopRole,side)=>({id,troopRole,kind:troopRole==='archer'?'archer':'infantry',x:5,y:5,regimentId:side+troopRole,standardBearer:true});
  q.combat.units=[unit('D1','infantry','D'),unit('D2','archer','D')];
  q.combat.enemy=[{...unit('A1','infantry','A'),faction:'dev_hostile'}];
  q.sandbox.window.ConquerCombatRules.liveryOf=id=>id==='dev_hostile'?{main:'#171716',alt:'#2f5fb3'}:null;
  q.renderer.renderOverlay();
  assert.deepEqual(bakes.map(b=>b.role).sort(),['archer','infantry','infantry'],'each standard gets its role');
  assert.ok(bakes.every(b=>b.regiment&&b.base.x===40&&b.base.y===60),'the tile is laid out on the standard\'s extent');
  const first=bakes.length;
  for(let i=0;i<5;i++)q.renderer.renderOverlay();
  assert.equal(bakes.length,first,'still frames reuse the cached standards');
  q.State.view.scale=1.1;q.renderer.renderOverlay();
  const tier=bakes.length;assert.ok(tier>first,'a new zoom tier bakes its own tiles');
  q.State.view.scale=1.15;q.renderer.renderOverlay();
  assert.equal(bakes.length,tier,'within a zoom tier the tiles are reused');
}
// 6. Crossing a zoom tier bakes at most 6 new standards a frame; the rest keep their last tile, scaled,
//    and get theirs on the next frames (no single-frame hitch with many regiments on screen).
{
  const {fixture}=require('./combat-render-regression.cjs');
  const q=fixture(),bakes=[];
  Object.assign(q.sandbox,{heraldStandardWave:id=>((+id.slice(1))%9-4)/4,heraldStandardRole:u=>u.troopRole||null,
    heraldStandardExtent:()=>({left:40,up:60,right:6,down:2}),drawHeraldStandard:(g,base,id)=>bakes.push(id)});
  q.combat.units=Array.from({length:9},(_,i)=>({id:'D'+i,troopRole:'infantry',kind:'infantry',x:5+i*.1,y:5,regimentId:'D'+i,standardBearer:true}));
  q.renderer.renderOverlay();
  assert.equal(bakes.length,9,'standards with no tile yet are all baked at once');
  bakes.length=0;q.trace.length=0;q.State.view.scale=1.1;q.renderer.renderOverlay();
  assert.equal(bakes.length,6,'a tier crossing bakes at most 6 tiles a frame');
  const drawn=q.trace.filter(t=>t[0]==='drawImage').length;
  assert.equal(drawn,9,'standards waiting for their tile still show the previous one');
  bakes.length=0;q.renderer.renderOverlay();
  assert.equal(bakes.length,3,'the rest are baked on the next frame');
  bakes.length=0;q.renderer.renderOverlay();
  assert.equal(bakes.length,0,'then nothing is baked any more');
}
// 7. STANDARD-WIND (16/12/2026): one wind for every flag. Whatever way the herald faces, the cloth
//    flies downwind (the ships' windHeading); the mast stays in his turned hand.
{
  const F=figuresSandbox(),views=['E','SE','S','SW','W','NW','N','NE'],lz=.3;
  F.State.view.scale=1.6;
  // Screen x of a point drawn at x (in the standard's own frame) under withStandardWind / withFootCard.
  const at=(wrap,view,x)=>{const g=trackingContext();F.box.__g=g;F.box.__x=x;
    F.run(`${wrap==='wind'?`withStandardWind(__g,footTurn(${JSON.stringify(view)}),{x:200,y:300},{x:5,y:5},${lz},`:`withFootCard(__g,footTurn(${JSON.stringify(view)}),200,${lz},`}()=>__g.moveTo(__x,300))`);
    return g.box.x0};
  const mastX=F.run(`soldierSpearHandX({x:200},5.4*militaryScale())`);
  const fly=(view,w)=>{F.box.window.ConquerShips={windHeading:()=>w};return at('wind',view,mastX-10)-at('wind',view,mastX)};
  for(const view of views){
    const hand=view==='S'?mastX:at('card',view,mastX);
    F.box.window.ConquerShips={windHeading:()=>Math.PI};
    assert.ok(Math.abs(at('wind',view,mastX)-hand)<1e-9,view+': the mast stays in the herald\'s turned hand');
    assert.ok(Math.abs(fly(view,Math.PI)+10)<1e-9,view+': a west wind flies the cloth to screen left, full width');
    assert.ok(Math.abs(fly(view,0)-10)<1e-9,view+': an east wind flies it to screen right, mirrored');
    assert.ok(Math.abs(fly(view,Math.PI/2)+10)<1e-9,view+': wind straight toward the viewer: the drawn side (left), full width');
    assert.ok(Math.abs(fly(view,2.4)+10)<1e-9,view+': a slanting wind: only the side follows it, the cloth keeps its approved width');
  }
  assert.equal(new Set(views.map(v=>Math.sign(fly(v,2.4)))).size,1,'heralds facing every way fly their standards the same way');
  // On the flattened ground the share of the wind across the screen uses footViewOf's normalised axes.
  F.box.window.ConquerShips={windHeading:()=>0};
  F.box.w2sRaw=p=>({x:p.x-p.y,y:(p.x+p.y)/2});
  assert.ok(Math.abs(F.run(`standardWindScreenX({x:3,y:4})`)-Math.SQRT1_2)<1e-9,'the wind is projected on the normalised screen axes');
  delete F.box.window.ConquerShips;F.box.w2sRaw=p=>({x:p.x,y:p.y});
  assert.ok(Math.abs(F.run(`standardWindHeading()`)-Math.PI*.25)<1e-12,'without the ships: the tower flags\' fallback wind');
  // Battle and Lab both lay the standard through withStandardWind (no card turned with the bearer).
  const render=read('settlement-combat-render.js').match(/function drawSquadStandard[\s\S]*?\n  }\n/)[0];
  assert.match(render,/withStandardWind\(g,t,base,p,/,'battle standards fly downwind');
  const catalog=read('asset-catalog.js');
  assert.equal((catalog.match(/withStandardWind\(/g)||[]).length,3,'the Lab\'s standard entries fly downwind too');
  {
    const {fixture}=require('./combat-render-regression.cjs');
    const q=fixture(),calls=[];
    Object.assign(q.sandbox,{heraldStandardWave:()=>.3,heraldStandardRole:u=>u.troopRole||null,
      heraldStandardExtent:()=>({left:40,up:60,right:6,down:2}),drawHeraldStandard:()=>{},
      withStandardWind:(g,t,base,p,lz,fn)=>{calls.push({p,base});return fn()}});
    q.combat.units=[{id:'D1',troopRole:'infantry',kind:'infantry',x:5,y:6,regimentId:'D1',standardBearer:true}];
    q.renderer.renderOverlay();
    assert.equal(calls.length,1,'the battle overlay lays its standard with withStandardWind');
    assert.ok(Number.isFinite(calls[0].p.x)&&Number.isFinite(calls[0].base.x),'with the world point (wind) and the screen foot (mast)');
  }
}
console.log('heraldic standards regression: ok');
