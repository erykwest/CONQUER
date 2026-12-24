'use strict';
// CONQUER settlement core module — classic-script shared runtime.
const canvas=document.getElementById('c'),weatherCanvas=document.getElementById('weatherCanvas'),weatherCloudLayer=document.getElementById('weatherCloudLayer'),wrap=document.getElementById('wrap');
let ctx=canvas.getContext('2d');
const screenCtx=ctx;
const weatherCtx=weatherCanvas?weatherCanvas.getContext('2d'):null;
// Scene change signal. World 3D (settlement-world3d.js) wraps this function and recomputes its
// content signatures after a call; the layer names are kept as hints for callers. There is no Canvas
// scene cache any more: the world renders only in WebGL2 (D-RENDER-3D-261111).
function invalidateSceneCache(layer='all'){
  const perf=window.__conquerPerf||(window.__conquerPerf={});
  perf.cacheInvalidations=(perf.cacheInvalidations||0)+1;
}
function invalidateSettlementScene(includeCastle=true){
  invalidateSceneCache(includeCastle?['ground','shadow','base','castleBody','castleFront']:['ground','shadow','base']);
}
function structureSceneLayers(s){
  if(!s)return['ground','shadow','base','castleBody','castleFront'];
  if(['road','moat','bridge','ramp','stairway'].includes(s.type))return['ground','base'];
  if(s.auto&&s.type==='field')return['ground'];
  if(s.type==='house'||s.type==='storageYard')return['ground','shadow','base'];
  if(isCivicAnnex(s))return['ground','shadow','base'];
  if(window.ConquerIndustries?.is(s))return['ground','shadow','base'];
  const shadow=['house','tower','gate','wall','palisade','built','market','tavern','church','townhall','guild','bargello','balivo'].includes(s.type)?['shadow']:[];
  if(isCastlePart(s)||isRaisedPlacementCastlePoint(s))return[...shadow,'castleBody','castleFront'];
  if(s.type==='palisade'||isWoodTower(s)||isWoodGate(s))return[...shadow,'base','castleFront'];
  return[...shadow,'base'];
}
function invalidateStructureScene(s){
  invalidateSceneCache(structureSceneLayers(s));
}
function withRenderContext(next,fn){
  const prev=ctx;ctx=next;
  try{return fn()}finally{ctx=prev}
}
// Off-screen margin culled by the ground bake (settlement-landscape.js staticCullOverscan).
const STATIC_CACHE_OVERSCAN=240;
let sceneCacheZoomPreview=false;
let sceneCachePanPreview=false;
// WORLD is the square canvas of the local map: 200U, or at least 360U for a hex territory
// opened from the World Lab (its 40000 U² buildable cell plus the 50U border must fit).
// BUILD_MIN/BUILD_MAX are the centred square that contains the buildable zone: the legacy
// 100U box, or the bounding square of the hex cell (fine terrain mesh, grids, clamps).
const U=12,WORLD=window.ConquerLocalShape?.worldSize?.()||200,GRID=.5;
const BUILD_HALF=(()=>{
  const s=window.ConquerLocalShape?.current?.();if(!s)return 50;
  let h=0;for(const p of s.build)h=Math.max(h,Math.abs(p.x-WORLD/2),Math.abs(p.y-WORLD/2));
  return Math.min(WORLD/2-1,Math.ceil(h+.5));
})();
const BUILD=BUILD_HALF*2,BUILD_MIN=WORLD/2-BUILD_HALF,BUILD_MAX=WORLD/2+BUILD_HALF;
// Buildable zone and world border. A regional territory opened from the World Lab
// carries its hex Voronoi outline (src/regional-local-shape.js): the buildable zone is
// that polygon (40000 U², ConquerLocalShape.TARGET_AREA) and the world ends 50U beyond it. Without it the
// legacy 100U square / 200U canvas apply.
function localShape(){return window.ConquerLocalShape?.current?.()||null}
function inBuildZone(p,eps=0){
  if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y))return false;
  const s=localShape();if(s)return s.inBuild(p,eps);
  return p.x>=BUILD_MIN-eps&&p.x<=BUILD_MAX+eps&&p.y>=BUILD_MIN-eps&&p.y<=BUILD_MAX+eps;
}
function inWorldZone(p,margin=0){
  if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y))return false;
  const s=localShape();if(s)return s.inWorld(p,margin);
  return p.x>=-margin&&p.y>=-margin&&p.x<=WORLD+margin&&p.y<=WORLD+margin;
}
function buildZoneOutline(){return localShape()?.build||[{x:BUILD_MIN,y:BUILD_MIN},{x:BUILD_MAX,y:BUILD_MIN},{x:BUILD_MAX,y:BUILD_MAX},{x:BUILD_MIN,y:BUILD_MAX}]}
const ISO_X=.8660254,ISO_Y=.5,ISO_Z=.9;
const WEATHER_ZOOM_THRESHOLD=.5;
const SUPABASE_URL='https://fwpmcyxggvdtsuatovzo.supabase.co';
const SUPABASE_KEY='sb_publishable_-nHMiLTkFCVTMwBFOmFqfQ_oZUUybfv';
// Asset Lab sandbox: one fixed world, so audit captures repeat across runs and machines.
// Blocked storage (SecurityError) or a corrupted value must not stop boot.
const initialSeed=(()=>{if(window.__CONQUER_REGIONAL_DEMO__)return window.__CONQUER_REGIONAL_DEMO__.seed;if(window.__CONQUER_ASSET_LAB__)return 20261023;const k='conquer.seed.0.0',r=Math.floor(Math.random()*2147483647);let v=null;try{v=localStorage.getItem(k)}catch{}if(v&&Number.isFinite(+v))return +v;try{localStorage.setItem(k,String(r))}catch{}return r})();
const PROVISIONAL_RESOURCES=Object.freeze({gold:10000,population:10000,food:10000,wood:10000,stone:10000,clay:10000,metal:10000,equipment:10000});
const State={structures:[],environment:[],relief:null,tool:{kind:'select'},draft:null,selectedId:null,pendingWellId:null,seed:initialSeed,cell:{x:0,y:0},biome:window.__CONQUER_REGIONAL_DEMO__?.biome||'test',season:'summer',seasonOverride:null,weatherOverride:null,neighborBiomes:window.__CONQUER_REGIONAL_DEMO__?.surroundingBiomes||{},view:{scale:.72,x:0,y:0,rotation:0},buildLevels:{tower:1,gate:1,wall:1,wallTier:2,builtWide:2},buildMasonryMaterial:'stone',resources:{...PROVISIONAL_RESOURCES},policies:{tax:25,rations:50,levy:10},village:{name:null,wellId:null,founded:false,growthVersion:3,socialSchemaVersion:2,accessRoadVersion:0,growthStep:0,privateMasonryMaterial:'stone',nextGrowthDay:null,roadPlan:null,roadPlanVersion:0,borderEntries:null,baseRoadAngle:null},clock:{day:0,speed:0,lastSpeed:1},daylightOverride:null,dirty:false,supabase:null,user:null};
// DEV VISUAL PALETTE BEGIN: presentation only; never change structure material/cost/HP.
const DEV_VISUAL_PALETTE_KEY='conquer.dev.visualPalette.v1';
State.visualPalette=(()=>{try{return localStorage.getItem(DEV_VISUAL_PALETTE_KEY)==='clay'?'clay':'stone'}catch{return'stone'}})();
const CLAY_VISUAL_SWATCHES=Object.freeze({
  '#9a8e82':'#be7254',
  '#635951':'#98523e',
  '#514a44':'#763b30',
  '#887d72':'#ad654b',
  '#554d46':'#804130',
  '#403b36':'#653226',
  '#9f9183':'#c18260',
  '#c8b9a9':'#dc9b78',
  '#918579':'#b87355',
  '#605750':'#98503c',
  '#4a443e':'#75392d',
  '#b3a596':'#d18e6d',
  '#948779':'#b77357',
  '#625a52':'#9c5540',
  '#4b4540':'#743c2f',
  '#8f857a':'#b77558',
  '#82776c':'#9d563f',
  '#61574f':'#824332',
  '#5a514a':'#774032',
  '#49443f':'#774034',
  '#686057':'#a35b46',
  '#84796d':'#b37355',
  '#4e4740':'#7d4232',
  '#5d554d':'#97523d',
  '#88796b':'#b67456',
  '#62584f':'#995741',
  '#8c7b69':'#b67354',
  '#554b42':'#824432',
  '#66594d':'#a45a44',
  '#9f9285':'#c18665',
  '#8d877c':'#b97758',
  '#716c64':'#96513d',
  '#7f796f':'#af6c50',
  '#4c4842':'#783d31',
  '#5a554d':'#8d4837',
  '#a59b8d':'#c58a6a',
  '#b8aa99':'#d09270',
  '#676a6c':'#b66e51',
  '#66635f':'#93503d',
  '#77736e':'#a85d46',
  '#6b6863':'#a96047',
  '#7d7973':'#b87559',
  '#85817a':'#c07c5c',
  '#696862':'#96513e',
  '#777671':'#ae684d',
  '#85847d':'#bb7456',
  '#625e59':'#ae664d',
  '#4f4b47':'#864330',
  '#303237':'#a94e36',
  '#3a3d42':'#bf6345',
  '#303943':'#a44c34',
  '#394550':'#c06946',
  '#34363a':'#a85239',
  '#42454a':'#c26a4a',
  '#303236':'#99442f',
  '#44474c':'#cb7350',
  '#3d4145':'#ab5038',
  '#484c50':'#c26b49',
  '#41454a':'#ae573d',
  '#4c5054':'#c4714c',
  '#595a60':'#b35d40',
  '#3b302b':'#a85037',
  '#493930':'#bd6647'
});
let structureVisualMaterial=null;
function masonryMaterial(s){
  if(!s||s.material==='wood'||(typeof isTimberLeanTo==='function'&&isTimberLeanTo(s))||s.type==='palisade'||s.type==='storageYard'||s.type==='road'||s.type==='moat'||(s.type==='bridge'&&s.variant!=='stone'))return null;
  return s.masonryMaterial==='brick'?'brick':'stone';
}
function withStructureVisualMaterial(s,paint){
  const previous=structureVisualMaterial;
  structureVisualMaterial=(typeof isTimberLeanTo==='function'&&isTimberLeanTo(s))?'timber':masonryMaterial(s);
  try{return paint()}finally{structureVisualMaterial=previous}
}
// Timber lean-to: framed (graticcio). The masonry greys become lime plaster between the timber
// frame (settlement-architecture.js leanToTimberFrame); same light ramp, warm off-white.
const timberTintCache=new Map();
const TIMBER_TINT_KEEP=new Set(['#3b302c','#493732','#332824','#6a5148']);   // castle3d PAL.chimney
function timberTint(color){
  if(!/^#[0-9a-f]{6}$/i.test(color))return color;
  let out=timberTintCache.get(color);if(out)return out;
  const n=parseInt(color.slice(1),16),r=n>>16,g=n>>8&255,b=n&255,l=(r+g+b)/3;
  if(Math.max(r,g,b)-Math.min(r,g,b)>40)return color;   // already coloured (doors, banners)
  if(TIMBER_TINT_KEEP.has(color.toLowerCase()))return color; // chimneys stay masonry
  const h=v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0');
  const k=Math.max(.72,Math.min(1.06,l/150));
  out='#'+h(232*k)+h(220*k)+h(194*k);timberTintCache.set(color,out);return out;
}
function visualPaletteColor(color){
  if(typeof color!=='string')return color;
  if(structureVisualMaterial==='timber'&&typeof timberTint==='function')return timberTint(color);
  if(State.visualPalette==='clay'||structureVisualMaterial==='brick')return CLAY_VISUAL_SWATCHES[color.toLowerCase()]||color;
  if(structureVisualMaterial==='stone'&&typeof window!=='undefined')return window.ConquerStoneColor?.masonry(color)||color;
  return color;
}
// DEV VISUAL PALETTE END
const STRUCTURE_ANGLE_STEP_DEG=15;
const STRUCTURE_ANGLE_STEPS=360/STRUCTURE_ANGLE_STEP_DEG;
const STRUCTURE_ANGLE_STEP=Math.PI*2/STRUCTURE_ANGLE_STEPS;
function normalizeStructureAngle(angle){
  const tau=Math.PI*2;
  return((Number(angle)||0)%tau+tau)%tau;
}
function structureRotationStep(angle){
  return((Math.round(normalizeStructureAngle(angle)/STRUCTURE_ANGLE_STEP)%STRUCTURE_ANGLE_STEPS)+STRUCTURE_ANGLE_STEPS)%STRUCTURE_ANGLE_STEPS;
}
function structureAngleFromStep(step){
  const n=((Math.round(Number(step)||0)%STRUCTURE_ANGLE_STEPS)+STRUCTURE_ANGLE_STEPS)%STRUCTURE_ANGLE_STEPS;
  return n*STRUCTURE_ANGLE_STEP;
}
function snapStructureAngle(angle){return structureAngleFromStep(structureRotationStep(angle))}
function structureUsesDiscreteAngle(s){
  // A tower against a stone quay keeps the quay's exact angle (settlement-quay.js).
  if(s?.type==='tower'&&s.quaySnap)return false;
  return !!s&&['tower','gate','house','market','tavern','church','training','plaza','townhall','guild','bargello','balivo'].includes(s.type);
}
function applyStructureRotation(s,angle=s?.angle||0){
  if(!s)return 0;
  const step=structureRotationStep(angle);
  s.rotationStep=step;
  s.angle=structureAngleFromStep(step);
  return s.angle;
}
function normalizeStructureRotation(s){
  if(structureUsesDiscreteAngle(s))applyStructureRotation(s,Number.isFinite(Number(s.angle))?Number(s.angle):0);
  return s;
}
const TYPES={wall:{min:1,max:8},palisade:{min:1,max:8},built:{width:1,min:1,max:4},builtWide:{width:2,min:2,max:6},road:{width:.62,min:1,max:160}};
const WALL_TIERS=Object.freeze({1:.2,2:.5,3:1});
// W4 (3U) is the Mastio only: square stone, one per settlement, several rooms per floor.
const SQUARE_TOWER_TIERS=Object.freeze({1:1,2:1.5,3:2,4:3});
const ROUND_TOWER_TIERS=Object.freeze({1:.5,2:.75,3:1});
const KEEP_W4_TIER=4;
// Floor plans of the W4 keep: room rectangles as fractions of the floor [u0,v0,u1,v1] (u along
// the tower angle, v across). Halves and the hall are LARGE rooms, quarters NORMAL.
const KEEP_FLOOR_PLANS=Object.freeze({
  hall:Object.freeze([[0,0,1,1]]),
  halves:Object.freeze([[0,0,.5,1],[.5,0,1,1]]),
  three:Object.freeze([[0,0,.5,1],[.5,0,1,.5],[.5,.5,1,1]]),
  quad:Object.freeze([[0,0,.5,.5],[.5,0,1,.5],[0,.5,.5,1],[.5,.5,1,1]])
});
const KEEP_FLOOR_PLAN_DEFAULTS=Object.freeze(['three','quad','hall']);
const COSTS={
  tower:[{gold:45,stone:55,wood:12},{gold:75,stone:95,wood:20},{gold:120,stone:155,wood:32},{gold:240,stone:330,wood:75}],
  woodTower:[{gold:18,wood:42},{gold:32,wood:78}],
  frameTower:{gold:55,wood:130},
  frameTower3:{gold:80,wood:190},
  wallPerU:{gold:6,stone:18,wood:2},
  palisadePerU:{gold:3,wood:12},
  builtPerU:{gold:12,stone:16,wood:18},
  longhousePerU:{gold:6,wood:28},
  gate:{gold:95,stone:90,wood:38,metal:10},
  woodGate:{gold:35,wood:90,metal:4},
  well:{gold:50,stone:35,wood:10},
  market:{gold:120,stone:70,wood:85},
  tavern:{gold:190,stone:65,wood:145},
  church:{gold:320,stone:360,wood:110,metal:18},
  plaza:{gold:90,stone:80,wood:10},
  townhall:{gold:240,stone:210,wood:85,metal:10},
  guild:{gold:180,stone:110,wood:120},
  bargello:{gold:140,stone:90,wood:60},balivo:{gold:170,stone:120,wood:80},
  training:{gold:90,stone:24,wood:70}
};
// Stone towers of the same tier, against the square one: curved masonry costs more, the open-
// backed semitower half.
const TOWER_SHAPE_COST=Object.freeze({square:1,round:1.5,dee:1.25,half:.5});
const BUILD_DAYS={tower:[4,7,11,18],woodTower:[2.5,4],frameTower:6.5,frameTower3:9,gate:9,woodGate:4,well:0,market:4,tavern:6,church:10,plaza:3,townhall:8,guild:6,bargello:5,balivo:6,training:3.5,wallBase:.7,wallPerU:.45,palisadeBase:.45,palisadePerU:.30,builtBase:2,builtPerU:1.5,longhouseBase:1.2,longhousePerU:.8,road:1,house:2.2,field:1.5};
const GROWTH_INTERVAL_DAYS=2.5;
// One simulated 24-hour day lasts 48 real seconds at 1×.
// All time controls multiply this common rate (3× = 16 s/day; 10× = 4.8 s/day; 100× = 0.48 s/day).
const BASE_DAYS_PER_SECOND=1/48;
// Villager routines and procedural daylight use the same simulated day as crops,
// seasons and the calendar (a full visual day now takes 48 s at 1×).
const PEASANT_VISUAL_SPEED=1;
// The simulated calendar fraction is a true clock: 0 = midnight, .5 = noon.
// Sunrise/sunset are civil hours. Spring and autumn intentionally share 06–18.
const SEASONAL_SUN_HOURS=Object.freeze({
  spring:Object.freeze({sunrise:6,sunset:18}),
  summer:Object.freeze({sunrise:5,sunset:21}),
  autumn:Object.freeze({sunrise:6,sunset:18}),
  winter:Object.freeze({sunrise:8,sunset:16})
});
function solarHours(season=State.season){
  return SEASONAL_SUN_HOURS[season]||SEASONAL_SUN_HOURS.spring;
}
const SOLAR_TWILIGHT_HOURS=1;
const NIGHT_OVERLAY_MAX=.48;
const BATTLEMENT_SPACING=.62;
// Feudal crenellation style: one choice for every stone merlon of the settlement (towers, gates,
// walls), stored in State.policies so new construction follows it. Restyling existing merlons is
// paid per merlon at the target style's rate; flat is the default and the cheapest.
// Curtain-wall styles (towers and gates keep flat merlons):
// 'double' = double merlon, each merlon twice as long along the run (pattern 11011011, not 1010101);
// 'tworow' = a second, inner row of flat merlons on the wall walk. Quotes count merlons as built.
const CRENEL_STYLES=Object.freeze(['flat','gabled','swallowtail','double','tworow']);
const CRENEL_STYLE_COST=Object.freeze({
  flat:Object.freeze({stone:1}),
  double:Object.freeze({gold:1,stone:2}),
  tworow:Object.freeze({gold:1,stone:1}),
  gabled:Object.freeze({gold:1,stone:2}),
  swallowtail:Object.freeze({gold:2,stone:3})
});
// Feudal roof pitch: one slope for every pitched tower and gate roof (degrees), stored in
// State.policies like the crenel style. Re-roofing is paid per roof at the target pitch's rate;
// steeper roofs take more timber. 45° is the default, the closest to the historical ~40° roofs.
// 75° is the steep spire (rise ≈ 3.7 × half span): the dearest, with stone for the taller gables.
const ROOF_PITCHES=Object.freeze([30,45,60,75]);
const ROOF_PITCH_COST=Object.freeze({
  30:Object.freeze({wood:3}),
  45:Object.freeze({gold:1,wood:4}),
  60:Object.freeze({gold:2,wood:6}),
  75:Object.freeze({gold:3,stone:1,wood:9})
});
function roofPitch(){const v=Number(State.policies?.roofPitch);return ROOF_PITCHES.includes(v)?v:45}
function roofPitchTan(){return Math.tan(roofPitch()*Math.PI/180)}
function crenelStyle(){const v=State.policies?.crenelStyle;return CRENEL_STYLES.includes(v)?v:'flat'}
// Feudal unit equipment (State.policies.unitHelmet / unitShield): the realm's foot soldiers wear one
// helmet and carry one shield shape. Re-equipping pays per soldier place in the barracks, at the rate
// of the target style; 'cap' and 'oval' are the original look.
const UNIT_HELMETS=Object.freeze(['cap','kettle','nasal','barbuta','greathelm']);
const UNIT_HELMET_COST=Object.freeze({
  cap:Object.freeze({metal:1}),
  kettle:Object.freeze({metal:1,gold:1}),
  nasal:Object.freeze({metal:2,gold:1}),
  barbuta:Object.freeze({metal:2,gold:2}),
  greathelm:Object.freeze({metal:3,gold:3})
});
const UNIT_SHIELDS=Object.freeze(['oval','round','heater','kite','pavise']);
const UNIT_SHIELD_COST=Object.freeze({
  oval:Object.freeze({wood:1}),
  round:Object.freeze({wood:1,metal:1}),
  heater:Object.freeze({wood:1,gold:1}),
  kite:Object.freeze({wood:2,gold:1}),
  pavise:Object.freeze({wood:3,gold:2})
});
function unitHelmet(){const v=State.policies?.unitHelmet;return UNIT_HELMETS.includes(v)?v:'cap'}
function unitShield(){const v=State.policies?.unitShield;return UNIT_SHIELDS.includes(v)?v:'oval'}
function unitEquipmentSoldiers(){return Math.max(0,Math.round(Number(window.ConquerSiege?.capacity?.()?.soldiers)||0))}
function unitEquipmentQuote(kind,style){
  const table=kind==='shield'?UNIT_SHIELD_COST:UNIT_HELMET_COST,soldiers=unitEquipmentSoldiers(),cost={};
  for(const [k,v] of Object.entries(table[style]||{}))cost[k]=v*soldiers;
  return{kind,style,soldiers,cost};
}
function applyUnitEquipment(kind,style){
  const list=kind==='shield'?UNIT_SHIELDS:kind==='helmet'?UNIT_HELMETS:null;
  if(!list||!list.includes(style)||style===(kind==='shield'?unitShield():unitHelmet()))return{ok:false,reason:'unchanged'};
  const quote=unitEquipmentQuote(kind,style);
  if(!canAfford(quote.cost)||!spendCost(quote.cost))return{ok:false,reason:'funds',quote};
  State.policies[kind==='shield'?'unitShield':'unitHelmet']=style;
  markDirty(false,false,true);draw();
  return{ok:true,quote};
}
const CHIMNEY_SPACING=1.5;
const WELL_PLAZA_SIZE=3;
// The paved square around the well is a no-build zone: houses, lots, fields and buildings
// keep out of it (roads may still cross it).
function wellPlazaPoints(s){return rectWorldPoints(s.x,s.y,WELL_PLAZA_SIZE,WELL_PLAZA_SIZE,0)}
const LINEAR_POINT_MAGNET=.90;
const TOWER_WALL_MAGNET=.78;
const SUBTOWER_MAGNET=1.0;
const WALL_BREAK_MIN=.10;

// Builder Geometry V2 — visual variants are data, not separate structure types.
// Geometry/cost/functions stay on the structure; appearance is selected here.
const STRUCTURE_VARIANT_VERSION=2;
const STRUCTURE_VARIANTS=Object.freeze({
  tower:Object.freeze({
    roofStyle:Object.freeze(['battlement','machicolation','pitched']),
    baseStyle:Object.freeze(['standard','buttress','splayed']),
    topWeapon:Object.freeze(['none','mangonel','ballista']),
    bartizan:Object.freeze(['none','battlement','pitched']),
    // How many corner turrets the bartizan crown carries (corners filled opposite-first).
    bartizanCount:Object.freeze(['1','2','3','4']),
    roofShape:Object.freeze(['pyramid','gable','hip']),
    upper:Object.freeze(['stone','timber']),
    // Timber gallery mounted round the top in wartime and taken down after: the roof stays as built.
    hoarding:Object.freeze(['off','on']),
    // Alarm bell under a small belfry on the roof apex (rules: settlement-alarm-bells.js).
    bell:Object.freeze(['none','bell']),
    // Signal fire: a great pyre on a flat crenellated deck (rules: settlement-soldiers.js).
    signalFire:Object.freeze(['none','pyre']),
    // Inner roof: a pyramid/cone set back inside the merlons of a crenellated top (BC-251105-05).
    innerRoof:Object.freeze(['off','on']),
    // Up inner tower: a one-storey turret (W-1 footprint, round or square) raised in the middle of
    // the deck of a W2/W3 stone tower, under a pointed cap. Upgrade only, not in the build menu.
    upInnerTower:Object.freeze(['off','round','square']),
    // Look of a machicolated top: 'standard' single corbels, or 'italian' — tall corbels of four
    // stepped courses (4x the standard height) joined by small arches, as on Italian communal towers.
    // Aesthetic only: hasMachicolation() and every rule read roofStyle alone.
    machicolationStyle:Object.freeze(['standard','italian'])
  }),
  gate:Object.freeze({
    roofStyle:Object.freeze(['battlement','pitched','flat']),
    upper:Object.freeze(['stone','timber']),
    hoarding:Object.freeze(['off','on'])
  }),
  // baseStyle on walls and built sections: a 10° talus or buttresses on the OUTER face only.
  wall:Object.freeze({
    skin:Object.freeze(['standard','machicolation','hoarding']),
    baseStyle:Object.freeze(['standard','buttress','splayed'])
  }),
  built:Object.freeze({
    skin:Object.freeze(['standard','arcade']),
    baseStyle:Object.freeze(['standard','buttress','splayed']),
    upper:Object.freeze(['stone','timber'])
  })
});
const STRUCTURE_VARIANT_DEFAULTS=Object.freeze({
  tower:Object.freeze({roofStyle:'battlement',baseStyle:'standard',topWeapon:'none',bartizan:'none',bartizanCount:'4',roofShape:'pyramid',hoarding:'off',bell:'none',signalFire:'none',innerRoof:'off',upInnerTower:'off',machicolationStyle:'standard',upper:'stone'}),
  gate:Object.freeze({roofStyle:'battlement',upper:'stone',hoarding:'off'}),
  wall:Object.freeze({skin:'standard',baseStyle:'standard'}),
  built:Object.freeze({skin:'standard',baseStyle:'standard',upper:'stone'})
});
// Clothing by house level: L1 grey/beige, L2 green/brown, L3 muted primaries,
// L4 bright primaries. Shared by tunics and the dyed pieces of the seasonal wardrobe.
const PEASANT_PALETTE=Object.freeze(['#7d7a72','#8f8b82','#a39e93','#b9b2a3','#c8bda6','#d6c9ad','#9c9078','#b4a58a']);
const ARTISAN_PALETTE=Object.freeze(['#5f6b3e','#6f7d47','#4f6140','#7a5a3a','#8a6845','#6b4e33']);
const MERCHANT_PALETTE=Object.freeze(['#9a5550','#8a4f4a','#56708f','#4d6582','#b5a160','#a8955a']);
const ELITE_PALETTE=Object.freeze(['#d83a2e','#c3261e','#2f6fd6','#2358b8','#f2c12e','#e8b020']);
const HAIR_COLORS=Object.freeze({
  blonde:'#d5b65a',brown:'#65452f',black:'#262321',gray:'#9a9891',red:'#9b4a2d'
});
const VILLAGER_SKIN='#d99a83';
const REIGN_COLOR_1='#b53636';
const REIGN_COLOR_2='#355fb8';
const REIGN_COLOR_1_DARK='#7f2323';
const REIGN_COLOR_2_DARK='#243f79';
const FIRE_GOLD='#f2b14a';
const FIRE_CORE='#ffe08a';
const ROAD_RULES={
  arterialSegmentMin:4.2,arterialSegmentMax:5.4,
  localSegmentMin:2.8,localSegmentMax:4.2,
  minParallelSpacing:2.2,minNodeSpacing:1.25,minJunctionAngle:25*Math.PI/180,
  branchSpawnSpacing:1.6,snapNodeDistance:1.15
};
const BIOMES=Object.freeze({
  test:{label:'TEST',field:'#2a2818'},
  plains:{label:'Pianura',field:'#2a2818'},
  hills:{label:'Colline',field:'#2f2a19'},
  valley:{label:'Vallata',field:'#2f2a19'},
  river:{label:'Fiume',field:'#24271c'},
  forest:{label:'Foresta',field:'#1f2516'},
  mountains:{label:'Montagne',field:'#2b2620'},
  sea:{label:'Mare',field:'#2a2818'},
  swamp:{label:'Palude',field:'#313d29'},
  lake:{label:'Lago',field:'#263a35'}
});
// The castle guard post merged into the Barracks (D-MIL-RES-261109): 'guard' is a town hall room only.
const FUNCTION_CATALOG=['barracks','armory','storage','granary','kitchen','stables','nobleRoom','workshop','chapel','commonHall','throneHall','treasury','prison','latrine','infirmary','dovecote','cistern','mews'];
// Ground floor under the arches of a W1 portico: stables, armourers' workshop, carts/stores.
const PORTICO_FUNCTIONS=Object.freeze(['stables','workshop','storage']);
// Small (W1) towers other than the Mastio: the spiral stair fills the shaft, only these rooms fit (user, 04/11/2026).
const W1_TOWER_FUNCTIONS=Object.freeze(['dovecote','latrine','prison','treasury','armory']);
const FUNCTION_LABELS={guard:'Guard post',barracks:'Barracks',armory:'Armory',storage:'Materials store',granary:'Granary',kitchen:'Kitchen',stables:'Stables',quarters:'Quarters',nobleRoom:'Noble chambers',workshop:'Armament workshop',chapel:'Chapel',commonHall:'Common hall',throneHall:'Throne hall',treasury:'Treasury',prison:'Prison',latrine:'Latrine',infirmary:'Infirmary',dovecote:'Dovecote',cistern:'Cistern',mews:'Falconry',council:'Council chamber',tribunal:'Tribunal'};
// Town hall: one room per floor, as many as the civic level (L1 = the ground floor only),
// shown one floor at a time in the floor-by-floor cutaway.
// Civic catalogue, apart from the castle one: the tribunal sits there from L2.
const TOWNHALL_FUNCTION_CATALOG=Object.freeze(['council','tribunal','guard','prison']);
function functionCatalog(s){return s?.type==='townhall'?TOWNHALL_FUNCTION_CATALOG:FUNCTION_CATALOG}
const uid=()=>crypto.randomUUID?.()||('id-'+Date.now()+'-'+Math.random());
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const snapGrid=v=>Math.round(v/GRID)*GRID;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const status=t=>document.getElementById('status').textContent=t;
const RES_ORDER=['gold','stone','clay','wood','metal'];
function roundCost(cost){const out={};for(const [k,v] of Object.entries(cost||{}))if(v>0)out[k]=Math.max(1,Math.ceil(v));return out}
// The semitower has an open gorge: crenellated top only, no roof, machicolations or base skirts.
const HALF_TOWER_VARIANTS=Object.freeze({roofStyle:Object.freeze(['battlement']),baseStyle:Object.freeze(['standard']),topWeapon:STRUCTURE_VARIANTS.tower.topWeapon});
function variantSchema(s){return s&&(s.type==='tower'&&s.shape==='half'?HALF_TOWER_VARIANTS:STRUCTURE_VARIANTS[s.type])||null}
function variantDefaults(s){return s&&STRUCTURE_VARIANT_DEFAULTS[s.type]||null}
function structureVariant(s,key){
  const schema=variantSchema(s),defs=variantDefaults(s);
  if(!schema||!schema[key])return undefined;
  return schema[key].includes(s?.[key])?s[key]:defs[key];
}
function normalizeStructureVariants(s){
  const schema=variantSchema(s),defs=variantDefaults(s);
  if(!schema||!defs)return s;
  for(const [key,allowed] of Object.entries(schema)){
    if(!allowed.includes(s[key]))s[key]=defs[key];
  }
  s.variantVersion=STRUCTURE_VARIANT_VERSION;
  return s;
}
function setStructureVariant(s,key,value){
  const schema=variantSchema(s);
  if(!schema||!schema[key]||!schema[key].includes(value))return false;
  s[key]=value;
  s.variantVersion=STRUCTURE_VARIANT_VERSION;
  return true;
}
// A storey brought down from the top leaves a broken crown: no roof, merlons or deck.
function towerRoofStyle(s){
  if(s?.type==='tower'&&s.brokenTop&&!isWoodTower(s))return'broken';
  if((typeof towerTimberUpper==='function'&&towerTimberUpper(s)))return'pitched';         // the framed top always carries the pitched roof
  return s?.type==='tower'?structureVariant(s,'roofStyle'):undefined;
}
// Upgrade: a mangonel or a ballista on the deck of a medium (T2) stone tower without a roof,
// at any height (drawn by settlement-tower-weapons.js). Not on a broken crown.
// The inner roof takes the deck, so a tower carries one or the other.
function towerTopWeaponAllowed(s){return !!s&&s.type==='tower'&&!isWoodTower(s)&&towerTier(s)===2&&!['pitched','broken'].includes(towerRoofStyle(s))&&!towerHoardingMounted(s)&&structureVariant(s,'innerRoof')!=='on'&&!['round','square'].includes(structureVariant(s,'upInnerTower'))}
// Inner roof (BC-251105-05): on a medium or large (T2+) stone tower with a crenellated or
// machicolated top, a roof set back inside the merlons on a low kerb, the wall-walk left free
// between them. Geometry: towerInnerRoofGeometry (settlement-population.js). It is not a pitched
// roof: no room under it, so the Dovecote, the mews and the alarm bell keep asking for 'pitched'.
function towerInnerRoofAllowed(s){
  return !!s&&s.type==='tower'&&!isWoodTower(s)&&s.shape!=='half'&&towerTier(s)>=2&&['battlement','machicolation'].includes(towerRoofStyle(s))
    &&structureVariant(s,'topWeapon')==='none'&&structureVariant(s,'signalFire')!=='pyre'&&!['round','square'].includes(structureVariant(s,'upInnerTower'))&&(typeof towerInnerRoofGeometry!=='function'||!!towerInnerRoofGeometry(s,true));
}
function towerInnerRoofMounted(s){return towerInnerRoofAllowed(s)&&structureVariant(s,'innerRoof')==='on'}
// Up inner tower (torretta centrale): W2/W3 stone towers with a crenellated or machicolated deck,
// round or square whatever the tower's own shape. It takes the deck like the inner roof, so it
// excludes the inner roof, the deck weapon and the signal pyre. Geometry: upInnerTowerGeometry.
function towerUpInnerTowerAllowed(s){
  const t=s?.type==='tower'&&!isWoodTower(s)?towerTier(s):0;
  const roof=towerRoofStyle(s);
  // Under a pitched roof (pyramid or cone; not on a D tower) the turret rises through a truncated
  // roof, as on the Sinwell tower; the roof's apex fittings (bell, dovecote lantern) give way to it.
  const pitched=roof==='pitched'&&s.shape!=='dee'&&structureVariant(s,'roofShape')!=='gable'&&structureVariant(s,'roofShape')!=='hip'
    &&structureVariant(s,'bell')!=='bell'&&!(s.functions||[]).some(f=>f==='dovecote'||f==='mews');
  return (t===2||t===3)&&s.shape!=='half'&&(['battlement','machicolation'].includes(roof)||pitched)
    &&structureVariant(s,'topWeapon')==='none'&&structureVariant(s,'signalFire')!=='pyre'&&structureVariant(s,'innerRoof')!=='on';
}
function towerUpInnerTower(s){const v=structureVariant(s,'upInnerTower');return v&&v!=='off'&&towerUpInnerTowerAllowed(s)?v:null}
// Hoarding (ballatoio): not with machicolations (they do its job in stone) nor on a broken crown.
// Nor with bartizans: their corbelled corners take the perimeter the gallery runs round.
function towerHoardingAllowed(s){return !!s&&s.type==='tower'&&!isWoodTower(s)&&s.shape!=='half'&&!(typeof towerTimberUpper==='function'&&towerTimberUpper(s))&&['battlement','pitched'].includes(towerRoofStyle(s))&&towerBartizan(s)==='none'}
function towerHoardingMounted(s){return towerHoardingAllowed(s)&&structureVariant(s,'hoarding')==='on'}
// Stone gates (large and small) take it too, not over a timber-framed storey.
function gateHoardingAllowed(s){return !!s&&s.type==='gate'&&!isWoodGate(s)&&!gateTimberUpper(s)&&['battlement','pitched'].includes(gateRoofStyle(s))}
function gateHoardingMounted(s){return gateHoardingAllowed(s)&&structureVariant(s,'hoarding')==='on'}
function hoardingAllowed(s){return s?.type==='gate'?gateHoardingAllowed(s):towerHoardingAllowed(s)}
function hoardingMounted(s){return s?.type==='gate'?gateHoardingMounted(s):towerHoardingMounted(s)}
function towerTopWeapon(s){const w=s?.type==='tower'?structureVariant(s,'topWeapon'):'none';return towerTopWeaponAllowed(s)&&w?w:'none'}
// Bartizans: four corbelled corner turrets on a large (T3) square or round stone tower, crowned
// with merlons or with a pitched (conical) roof (geometry: towerBartizans in settlement-castle-structures.js).
function towerBartizanAllowed(s){return !!s&&s.type==='tower'&&!isWoodTower(s)&&!(typeof towerTimberUpper==='function'&&towerTimberUpper(s))&&towerTier(s)>=3&&['square','round'].includes(s.shape||'square')&&towerRoofStyle(s)!=='broken'}
function towerBartizanCount(s){return Number(structureVariant(s,'bartizanCount'))||4}
function towerBartizan(s){const b=s?.type==='tower'?structureVariant(s,'bartizan'):'none';return towerBartizanAllowed(s)&&b?b:'none'}
// Dovecote (Colombaia): the room under the pitched roof of a medium or large (T2/T3) stone tower,
// on its top floor at L2+. It takes the one room under the roof, so the falconry and the alarm bell
// planned for the same place exclude it. Its lantern stands on the roof apex (dovecote-models.js).
function towerDovecoteAllowed(s){return !!s&&s.type==='tower'&&!isWoodTower(s)&&structureLevel(s)>=2&&towerRoofStyle(s)==='pitched'}
// Falconry (mews): the top room of a W2-W3 stone tower under a pitched roof, its mews on the roof.
function towerMewsAllowed(s){return towerDovecoteAllowed(s)&&towerTier(s)>=2}
function towerMews(s){return towerMewsAllowed(s)&&!underConstruction(s)&&!s.destroyed&&s.functions?.[structureLevel(s)-1]==='mews'}
function towerDovecote(s){return towerDovecoteAllowed(s)&&!underConstruction(s)&&!s.destroyed&&s.functions?.[structureLevel(s)-1]==='dovecote'}
function towerBaseStyle(s){
  if(!s||s.type!=='tower'||isWoodTower(s))return undefined;
  return structureVariant(s,'baseStyle')||'standard';
}
function isWoodTower(s){return !!s&&s.type==='tower'&&s.material==='wood'}
// Timber tower styles: watchtower (1 U, H1), palisade tower (1.5 U, H1) and the two-storey
// frame tower (1.5 U, H2, BC-251105-06: braced post-and-beam frame, always roofed).
// frameTower3 (BC-261124): the frame tower with a third, framed-top storey (plastered and
// jettied, pitched roof, no parapet gallery).
const WOOD_TOWER_STYLES=Object.freeze(['watchtower','palisadeTower','frameTower','frameTower3']);
function woodTowerStyle(s){return isWoodTower(s)?(WOOD_TOWER_STYLES.includes(s.woodStyle)?s.woodStyle:'palisadeTower'):undefined}
function woodTowerSize(style){return style==='watchtower'?1:1.5}
function woodTowerLevel(style){return style==='frameTower3'?3:style==='frameTower'?2:1}
function woodTowerRoof(s){
  if(!isWoodTower(s))return undefined;
  if(woodTowerStyle(s)!=='palisadeTower')return'pitched';
  return s.woodRoof==='pitched'?'pitched':'open';
}
function isWoodGate(s){return !!s&&s.type==='gate'&&s.material==='wood'}
function gateRoofStyle(s){
  if(isWoodGate(s))return'flat';
  if(s?.type==='gate'&&s.brokenTop)return'broken';
  if(gateTimberUpper(s))return'pitched';         // a timber storey always carries a roof
  return s?.type==='gate'?structureVariant(s,'roofStyle'):undefined
}
// A stepped wall on a slope keeps the plain crest: hoardings and machicolations need a level run.
function wallSkin(s){
  if(s?.type!=='wall')return undefined;
  return typeof wallSlopeSections==='function'&&wallSlopeSections(s)?'standard':structureVariant(s,'skin');
}
// Outer-face base of a masonry wall or built section (timber longhouses and lean-tos have none).
function linearBaseStyle(s){
  if(!s||!((s.type==='wall'&&masonryMaterial(s))||(s.type==='built'&&!isLonghouse(s)&&!(typeof isLeanTo==='function'&&isLeanTo(s)))))return undefined;
  return structureVariant(s,'baseStyle')||'standard';
}
function builtSkin(s){return s?.type==='built'?(isLonghouse(s)?'standard':structureVariant(s,'skin')):undefined}
// Wide built section (hall): same 'built' type, double width, one free-height
// ground floor even at L2 — common halls, chapels, throne halls.
function isWideBuilt(s){return s?.type==='built'&&s.span==='wide'}
function builtWidth(s){return isWideBuilt(s)?TYPES.builtWide.width:TYPES.built.width}
function builtInteriorFloors(s){return isWideBuilt(s)?1:structureLevel(s)}
// Timber longhouse: a built section (W1 or W2 span) in wood, ground floor only, with the same
// rooms as the stone section's ground floor (Blender model: build_wood_fort.py, settlement-wood3d.js).
function isLonghouse(s){return s?.type==='built'&&s.material==='wood'}
// Longhouse roof cover (BC-251105-09): shingles (default), thatch or turf; all with a smoke hole.
const LONGHOUSE_COVERS=Object.freeze(['shingle','thatch','turf']);
function longhouseCover(s){return LONGHOUSE_COVERS.includes(s?.roofCover)?s.roofCover:'shingle'}
// Lean-to (settlement-lean-to.js): a W1 section against the inner face of an H2 wall, one storey,
// single-pitch roof under the wall walk.
function isLeanTo(s){return s?.type==='built'&&s.leanTo===true&&!isLonghouse(s)&&!isWideBuilt(s)}
// Lean-to material: timber frame + thatch (default), or stone / brick masonry with the slate/tile roof.
function leanToMaterial(s){return !isLeanTo(s)?null:s.leanMaterial==='stone'||s.leanMaterial==='brick'?s.leanMaterial:'wood'}
function isTimberLeanTo(s){return leanToMaterial(s)==='wood'}
// A timber lean-to is thatched, or one in three (30%, fixed by its id) carries a shingle roof.
function timberLeanToShingled(s){
  if(!isTimberLeanTo(s))return false;
  let h=2166136261;for(const c of String(s.id||''))h=Math.imul(h^c.charCodeAt(0),16777619);
  return ((h>>>0)%100)<30;
}
// W1 section with the portico skin: its ground floor is the open arcade (the W2 hall keeps its hall).
function isBuiltPortico(s){return s?.type==='built'&&!isWideBuilt(s)&&builtSkin(s)==='arcade'}
// Semantic gameplay hook: combat can query this later without depending on renderer details.
function hasMachicolation(s){
  if(!s)return false;
  if(s.type==='tower')return !isWoodTower(s)&&towerRoofStyle(s)==='machicolation';
  if(s.type==='wall')return wallTier(s)>=2&&wallSkin(s)==='machicolation';
  return false;
}

// Italian machicolations (aesthetic): a machicolated stone tower drawn with the tall arched corbels.
function towerItalianMachicolation(s){return !!s&&s.type==='tower'&&hasMachicolation(s)&&structureVariant(s,'machicolationStyle')==='italian'}
// Value of the roof menu: the Italian machicolations are a fourth choice beside the three roof styles.
function towerRoofMenuValue(s){return towerItalianMachicolation(s)?'machicolationItalian':towerRoofStyle(s)}

// Oriented stone towers (geometry in settlement-tower-shapes.js): the open-backed semitower
// 'half' and the D tower 'dee'. Keyed by tier; s.size = 1 / 1.5 / 2 as for square towers,
// depth runs along s.angle (towards the field), width along the wall.
const ORIENTED_TOWER_SPECS=Object.freeze({
  half:Object.freeze({tiers:[1,2],1:{depth:.75,width:1},2:{depth:1,width:1.5}}),
  // The large D is as wide as a medium round tower: it grows in depth, so beside a gate its
  // straight part matches the gate depth and the half round sticks out in front.
  dee:Object.freeze({tiers:[2,3],2:{depth:1.5,width:1.25},3:{depth:2.25,width:1.5}})
});
function isOrientedTowerShape(shape){return Object.prototype.hasOwnProperty.call(ORIENTED_TOWER_SPECS,shape||'')}
function isOrientedTower(s){return !!s&&(s.type==='tower'||s.type==='ruin')&&isOrientedTowerShape(s.shape)}
function orientedTowerTierRange(shape){return ORIENTED_TOWER_SPECS[shape]?.tiers||[1,3]}
function orientedTowerTier(s){
  const [lo,hi]=orientedTowerTierRange(s.shape),span=Number(s.size)||1;
  return clamp(span>=1.99?3:span>=1.49?2:1,lo,hi);
}
function orientedTowerDims(s){const d=ORIENTED_TOWER_SPECS[s.shape][orientedTowerTier(s)];return{w:d.depth,h:d.width}}
// Facade decals (windows, slits, doors) sit on the bounding box: its sides are the straight
// flanks of the D, its front touches the tip of the half round.
const ORIENTED_FACADE_REAR=3;   // rect edge fp[3] -> fp[0], the local -x face
function towerFacadePoints(s){
  if(!isOrientedTower(s))return footprintPoints(s);
  const {w,h}=orientedTowerDims(s);return rectWorldPoints(s.x,s.y,w,h,s.angle||0);
}
function towerTier(s){if(isOrientedTower(s))return orientedTowerTier(s);const span=s.shape==='round'?s.r*2:s.size;return span>=2.99&&s.shape!=='round'?KEEP_W4_TIER:span>=1.99?3:span>=1.49?2:1}
function isKeepW4(s){return !!s&&s.type==='tower'&&!isWoodTower(s)&&(s.shape||'square')==='square'&&towerTier(s)===KEEP_W4_TIER}
// The W4 keep can be planned while no other one stands (or is being built).
function keepW4Available(except=null){return !State.structures.some(o=>o!==except&&o.id!==except?.id&&isKeepW4(o)&&!o.destroyed)}
function keepFloorPlan(s,floor){
  const plan=Array.isArray(s?.keepPlans)?s.keepPlans[floor]:null;
  return KEEP_FLOOR_PLANS[plan]?plan:KEEP_FLOOR_PLAN_DEFAULTS[Math.min(floor,KEEP_FLOOR_PLAN_DEFAULTS.length-1)];
}
function keepFloorRooms(s,floor){return KEEP_FLOOR_PLANS[keepFloorPlan(s,floor)]}
function wallTier(s){
  const explicit=Math.round(Number(s?.tier));
  if(explicit>=1&&explicit<=3)return explicit;
  const w=Number(s?.width)||.5;
  return w>=.75?3:w>=.35?2:1;
}
function wallWidthForTier(t){return WALL_TIERS[clamp(Math.round(Number(t)||2),1,3)]}
function towerSizeForTier(shape,t){t=clamp(Math.round(Number(t)||1),1,shape==='square'?KEEP_W4_TIER:3);return shape==='round'?ROUND_TOWER_TIERS[t]:SQUARE_TOWER_TIERS[t]}
function applyStructureTier(s,tier){
  const w4=s.type==='tower'&&!isWoodTower(s)&&(s.shape||'square')==='square';
  tier=clamp(Math.round(Number(tier)||1),1,w4?KEEP_W4_TIER:3);
  s.tier=tier;
  if(['wall','palisade'].includes(s.type)){
    s.width=wallWidthForTier(tier);
    if(s.type==='wall'&&tier===1&&wallSkin(s)==='machicolation')s.skin='standard';
  }
  else if(s.type==='tower'){
    if(isOrientedTower(s)){const [lo,hi]=orientedTowerTierRange(s.shape);s.tier=tier=clamp(tier,lo,hi)}
    if(s.shape==='round')s.r=towerSizeForTier('round',tier);
    else s.size=towerSizeForTier('square',tier);
  }
  normalizeFunctions(s);return s
}
// Stone gates come in two sizes: the gatehouse (1.5×1.5U, L1-L3) and the small gate (1×1U, L1-L2).
const GATE_SIZES=Object.freeze({large:1.5,small:1});
const SMALL_GATE_MAX_LEVEL=2,SMALL_GATE_COST=.6;
function isSmallGate(s){return s?.type==='gate'&&!isWoodGate(s)&&(Number(s.size)||GATE_SIZES.large)<1.25}
// Small L2 gate with a timber-framed upper storey (plaster and beams like the houses), jettied
// over the front and the rear: much cheaper than the stone storey.
const GATE_TIMBER_COST=Object.freeze({gold:8,wood:18}),GATE_JETTY=.07;
// The frame starts right over the passage vault: one low storey (1.2), its roof .84 high with the
// slopes over the front and the rear (gables on the flanks), so the whole gate stays low.
const GATE_TIMBER_FLOOR=1.4,GATE_TIMBER_EAVES=2.6,GATE_TIMBER_RIDGE=GATE_TIMBER_EAVES+.84;
function gateTimberUpper(s){return isSmallGate(s)&&!s.brokenTop&&structureLevel(s)===2&&structureVariant(s,'upper')==='timber'}
// Framed top (BC-261124): the top storey of a large (W3) square stone tower, L2+, built as a
// timber frame with plaster, slightly jettied on all four faces and always under a pitched roof.
// The masonry storeys below keep the stone strength; the frame burns (settlement-fire.js 'upper').
// It costs the stone tower one level lower plus TOWER_TIMBER_COST in wood for the top storey.
const TOWER_TIMBER_COST=Object.freeze({wood:45}),TOWER_JETTY=.1;
function towerTimberUpperAllowed(s){return !!s&&s.type==='tower'&&!isWoodTower(s)&&(s.shape||'square')==='square'&&towerTier(s)===3&&structureLevel(s)>=2&&!s.brokenTop}
function towerTimberUpper(s){return towerTimberUpperAllowed(s)&&s.upper==='timber'}
// Built section with a timber P1 (BC-261124): a W1 stone section at L2 whose upper storey is a
// jettied timber frame with plaster (BUILT_JETTY over both long faces, flush at the ends where
// towers and gates stand). The ground floor keeps the stone strength; the frame burns
// (settlement-fire.js 'upper'). Cost: the L1 section plus BUILT_TIMBER_WOOD_PER_U wood per U.
const BUILT_TIMBER_WOOD_PER_U=14,BUILT_JETTY=.1;
function builtTimberUpperAllowed(s){return !!s&&s.type==='built'&&!isLonghouse(s)&&!isWideBuilt(s)&&!(typeof isLeanTo==='function'&&isLeanTo(s))&&structureLevel(s)===2&&!s.brokenTop}
function builtTimberUpper(s){return builtTimberUpperAllowed(s)&&s.upper==='timber'}
// BC-251105-07: only the free-standing square stone W2 tower may rise to a fourth storey (H4),
// a slender watch tower; wider towers stop at H3 and the W4 keep stays the only great tower.
const TOWER_H4_LEVEL=4;
function towerH4Allowed(s){return s?.type==='tower'&&!isWoodTower(s)&&!isOrientedTower(s)&&(s.shape||'square')==='square'&&!s.parentTowerId&&towerTier(s)===2}
function maxStructureLevel(s){return isLonghouse(s)||(typeof isLeanTo==='function'&&isLeanTo(s))?1:isSmallGate(s)?SMALL_GATE_MAX_LEVEL:towerH4Allowed(s)?TOWER_H4_LEVEL:['tower','gate'].includes(s?.type)?3:2}
function structureLevel(s){
  if(isWoodGate(s)||isLonghouse(s)||(typeof isLeanTo==='function'&&isLeanTo(s)))return 1;
  return clamp(Math.round(Number(s?.level)||1),1,maxStructureLevel(s))
}
function houseLevel(s){return clamp(Math.round(Number(s?.houseLevel)||1),1,4)}
// Independent local X/Y scale in [0.8, 1.2], seeded by the stable house ID.
// The geometry is derived (never saved as another mutable dimension), so
// existing saves and reloads always give the same dimensions.
function houseDimensionScale(house,axis,part='main'){
  const id=typeof house==='string'?house:(house?.id||'house');
  // Avalanche FNV output: suffix-only X/Y keys would otherwise be highly
  // correlated and make every building grow/shrink in both axes together.
  let hash=peasantHash(id+'|dimension|'+part+'|'+axis)>>>0;
  hash^=hash>>>16;hash=Math.imul(hash,0x7feb352d);
  hash^=hash>>>15;hash=Math.imul(hash,0x846ca68b);
  hash^=hash>>>16;
  return .8+.4*((hash>>>0)/4294967295);
}
// LOT-MERGE (D-LOT-MERGE-261224): an L1/L2 house on a merged lot is a row of two dwellings, one per
// family, side by side under one ridge (mergedLot.row = {w:[left,right],h}, local X). L3/L4 merged
// lots need no row: their streetfront buildings already follow the wider lot.
function houseRow(s){
  const row=s?.mergedLot?.row;
  return row&&!s.urbanCompact&&houseLevel(s)<=2&&Array.isArray(row.w)&&row.w.length===2?row:null;
}
function houseFootprintDimensions(s){
  const row=houseRow(s);
  if(row)return{w:row.w[0]+row.w[1],h:row.h};
  return{
    w:(Number(s.w)||1.5)*houseDimensionScale(s,'x'),
    h:(Number(s.h)||1)*houseDimensionScale(s,'y')
  };
}
function housePlanType(s){return (peasantHash(s?.id||'house')&1)?'L':'T'}
function houseTurretType(s){return (peasantHash((s?.id||'house')+'-turret')&1)?'round':'square'}
function houseLocalToWorld(s,x,y){
  const ca=Math.cos(s.angle||0),sa=Math.sin(s.angle||0);
  return{x:s.x+x*ca-y*sa,y:s.y+x*sa+y*ca};
}
// L2+ houses: the stone ground floor takes the lower 47.5% of the wall; the timbered upper floors
// jetty out over it by HOUSE_JETTY on the door side and the opposite side (local ±Y).
const HOUSE_FLOOR_BREAK=.475,HOUSE_JETTY=.07;
function houseFloorBreak(wallH){return wallH*HOUSE_FLOOR_BREAK}
function houseJetty(s){return houseLevel(s)>=2?HOUSE_JETTY:0}
function houseTurretInfo(s,bodies=null){
  if(houseLevel(s)<4)return null;
  if(!bodies)return houseFootprintParts(s).find(p=>p.kind==='turret')||null;
  const {w,h}=s.urbanCompact?{w:Number(s.w)||1.5,h:Number(s.h)||1}:houseFootprintDimensions(s);
  const type=houseTurretType(s);
  const r=s.urbanCompact?Math.min(.37,w*.25,h*.33):.52,size=s.urbanCompact?Math.min(.70,w*.42,h*.60):.92;
  const rad=type==='round'?r:size/2;
  // Only a corner house gets a turret, on its street-front corner towards the side street. A
  // townhouse (street on local -Y; urbanDenseLayout sets turretCorner on the end building of a row
  // that meets another street) keeps it flush with its party wall and pushes it 3/4 of a radius
  // past the facade: the layout steps the building back by `front`, so it reaches the street line.
  // A detached house turns it to its door side, on the frontmost body wide enough for it (L/T wings
  // grow towards +Y); houseDoorInfo then keeps the door on the other half of the facade.
  // Both mirror positions (sx = ±1) are built and the one nearer the street corner wins.
  let place,sy,front=0,corner;
  if(s.urbanCompact){
    corner=s.turretCorner;if(!corner)return null;
    sy=-1;front=rad*.75;place=k=>({cx:k*(w/2-rad),cy:-(h/2+front-rad)});
  }else{
    corner=houseCornerSide(s);if(!corner)return null;
    sy=houseStreetSide(s);
    const reach=p=>sy*p.cy+p.h/2,host=bodies.filter(p=>p.w>=2*rad).sort((a,b)=>reach(b)-reach(a))[0]||bodies[0];
    place=k=>({cx:host.cx+k*(host.w/2-rad*.55),cy:host.cy+sy*(host.h/2-rad*.55)});
  }
  const near=k=>{const p=place(k),c=houseLocalToWorld(s,p.cx,p.cy);return corner.point?Math.hypot(c.x-corner.point.x,c.y-corner.point.y):-k*corner.side};
  const sx=near(1)<=near(-1)?1:-1,{cx,cy}=place(sx),center=houseLocalToWorld(s,cx,cy);
  // Heights follow the house walls (2.62/3.42 on a 1.72 U body): with the taller
  // auto/streetfront L4 body fixed values would bury the turret in the main roof.
  const wallH=houseBodyHeight(s),bodyH=wallH+.90,roofH=wallH+1.70,floorZ=houseFloorBreak(wallH);
  const base={kind:'turret',type,cx,cy,sx,sy,center,rad,front,wallH,bodyH,roofH,floorZ,angle:s.angle||0};
  if(type==='round')return{...base,r,points:circleWorldPoints(center.x,center.y,r,20)};
  return{...base,size,points:rectWorldPoints(center.x,center.y,size,size,s.angle||0)};
}
// Local Y sign of the side a detached house shows to its road (its door side).
function houseStreetSide(s){
  if(s.doorSide!=null&&Number.isFinite(Number(s.doorSide)))return Number(s.doorSide)>=0?1:-1;
  return typeof inferHouseDoorSide==='function'?inferHouseDoorSide(s):1;
}
// A detached house stands on a corner when two non-parallel streets (access spurs excluded) pass
// close by. Returns {side: local X sign towards the side street, point: where the two street axes
// cross}, or null.
function houseCornerSide(s){
  if(typeof roadList!=='function')return null;
  const {w,h}=houseFootprintDimensions(s),reach=Math.max(w,h)/2+1.8,ca=Math.cos(s.angle||0),sa=Math.sin(s.angle||0);
  const near=[];
  for(const road of roadList(true)){
    if(road.accessFor||!road.a||!road.b)continue;
    const L=Math.hypot(road.b.x-road.a.x,road.b.y-road.a.y);if(L<.5)continue;
    const t=Math.max(0,Math.min(1,((s.x-road.a.x)*(road.b.x-road.a.x)+(s.y-road.a.y)*(road.b.y-road.a.y))/(L*L)));
    const q={x:road.a.x+(road.b.x-road.a.x)*t,y:road.a.y+(road.b.y-road.a.y)*t};
    if(Math.hypot(q.x-s.x,q.y-s.y)<=reach)near.push({a:road.a,ux:(road.b.x-road.a.x)/L,uy:(road.b.y-road.a.y)/L,lx:(q.x-s.x)*ca+(q.y-s.y)*sa});
  }
  for(let i=0;i<near.length;i++)for(let j=i+1;j<near.length;j++){
    const p=near[i],q=near[j],cross=p.ux*q.uy-p.uy*q.ux;
    if(Math.abs(cross)<.7)continue;
    const t=((q.a.x-p.a.x)*q.uy-(q.a.y-p.a.y)*q.ux)/cross;
    const side=Math.abs(p.lx)>Math.abs(q.lx)?p.lx:q.lx;
    return{side:side>=0?1:-1,point:{x:p.a.x+p.ux*t,y:p.a.y+p.uy*t}};
  }
  return null;
}
function houseFootprintParts(s){
  // Streetfront volumes have already received their independent ±20% sizes.
  const {w,h}=s.urbanCompact?{w:Number(s.w)||1.5,h:Number(s.h)||1}:houseFootprintDimensions(s);
  const gable=!!s.gableFront,row=houseRow(s);
  const parts=row?row.w.map((rw,i)=>({kind:'body',cx:i?w/2-rw/2:rw/2-w/2,cy:0,w:rw,h,roofTurn:0,dwelling:i})):
    [{kind:'body',cx:0,cy:0,w,h,roofTurn:gable?Math.PI/2:0}];
  if(houseLevel(s)>=3){
    const sign=(peasantHash(s.id)&2)?1:-1,plan=housePlanType(s);
    if(gable){
      // Gable-front townhouse: the ridge runs away from the street, a lower cross wing closes the back.
      if(plan==='L')parts.push({kind:'body',cx:sign*w*.18,cy:h*.52,w:w*.64,h:h*.34,roofTurn:0});
      else parts.push({kind:'body',cx:0,cy:h*.50,w,h:h*.32,roofTurn:0});
    }else if(plan==='L'){
      parts.push({kind:'body',cx:sign*w*(s.urbanCompact?.25:.38),
        cy:h*(s.urbanCompact?.40:.56),w:w*(s.urbanCompact?.48:.55),
        h:h*(s.urbanCompact?.68:.95),roofTurn:Math.PI/2});
    }else{
      parts.push({kind:'body',cx:0,cy:h*(s.urbanCompact?.44:.62),
        w:w*(s.urbanCompact?1.04:1.18),h:h*(s.urbanCompact?.40:.48),
        roofTurn:Math.PI/2});
      parts.push({kind:'body',cx:0,cy:h*(s.urbanCompact?.72:.92),
        w:w*(s.urbanCompact?.40:.46),h:h*(s.urbanCompact?.30:.34),
        roofTurn:Math.PI/2});
    }
  }
  const jetty=houseJetty(s);
  const out=parts.map(p=>{
    const q=houseLocalToWorld(s,p.cx,p.cy),part={...p,center:q,points:rectWorldPoints(q.x,q.y,p.w,p.h,s.angle||0)};
    // Ground floor recessed on local ±Y (rectWorldPoints edges 0 and 2), same vertex order as points.
    if(jetty)part.basePoints=rectWorldPoints(q.x,q.y,p.w,Math.max(.2,p.h-2*jetty),s.angle||0);
    return part;
  });
  // Bodies keep a link to their turret so facades can leave the walls it covers bare.
  const turret=houseTurretInfo(s,parts);if(turret){for(const p of out)p.turret=turret;out.push(turret)}
  return out;
}
// L2+ walls (was 1.72 / 2.38 U): storeys lowered ~10%, then the upper floors a further 20% with the
// ground floor unchanged (HOUSE_FLOOR_BREAK rises from .42 to .475 accordingly).
function houseBodyHeight(s){return houseLevel(s)===1?.95:(s.auto||s.urbanCompact)&&houseLevel(s)===4?1.89:1.37}
// L2+ gabled roofs are steep (60°, medieval): the ridge rises tan(60°)·half-span above the eaves,
// where the span is the part's side perpendicular to its ridge. L1 cottages keep their low thatch.
const HOUSE_ROOF_PITCH=Math.tan(60*Math.PI/180);
function houseRoofSpan(part){return Math.abs(part.roofTurn||0)>1e-6?part.w:part.h}
function housePartRidge(s,part,wallH=houseBodyHeight(s)){
  if(part.kind==='turret'||part.kind==='outbuilding')return part.roofH;
  if(houseLevel(s)===1)return 1.45;
  return wallH+HOUSE_ROOF_PITCH*houseRoofSpan(part)/2;
}
// Ridges for a list of parts: wings never rise above the main body of their own building
// (first body part per buildingKey), so cross-gables meet the main roof below its ridge.
function housePartRidges(s,parts,wallH=houseBodyHeight(s)){
  const main=new Map();
  return parts.map(part=>{
    const ridge=housePartRidge(s,part,wallH);
    if(part.kind==='turret'||part.kind==='outbuilding')return ridge;
    const key=part.buildingKey||'main';
    if(!main.has(key)){main.set(key,ridge);return ridge}
    return Math.min(ridge,main.get(key));
  });
}
function houseRidgeHeight(s){
  if(houseLevel(s)===1)return 1.45;
  return housePartRidge(s,houseFootprintParts(s)[0]);
}
// L1 cottage chimney: one stack built against the outside of a gable end (the hearth wall, end
// picked per id), from the ground up past the thatch. center: the stack's middle, as chimneySpecs;
// wall/normal: where it meets the wall (kit piece, and the gable window it replaces). Ignores the
// construction state, so the facade plan of a site matches the finished cottage.
const L1_CHIMNEY_DEPTH=.22,L1_CHIMNEY_HALF_W=.2;
function houseSideChimney(s,dwelling=0){
  if(!s||s.type!=='house'||houseLevel(s)!==1)return null;
  const body=houseFootprintParts(s).filter(p=>p.kind==='body')[dwelling];if(!body)return null;
  // A row (LOT-MERGE) has one hearth per dwelling, each on its own free gable end.
  const a=s.angle||0,end=houseRow(s)?(dwelling?1:-1):(peasantHash((s.id||'house')+'-chimney')&1)?1:-1;
  const normal={x:Math.cos(a)*end,y:Math.sin(a)*end};
  const wall={x:body.center.x+normal.x*body.w/2,y:body.center.y+normal.y*body.w/2};
  return{center:{x:wall.x+normal.x*L1_CHIMNEY_DEPTH/2,y:wall.y+normal.y*L1_CHIMNEY_DEPTH/2},angle:a,
    z0:0,z1:houseRidgeHeight(s)+.31,index:dwelling,side:true,wall,normal};
}
function houseSideChimneys(s){return(houseRow(s)?[0,1]:[0]).map(i=>houseSideChimney(s,i)).filter(Boolean)}
function houseStructureHeight(s){const turret=houseTurretInfo(s);return turret?Math.max(houseRidgeHeight(s),turret.roofH):houseRidgeHeight(s)}
const CIVIC_TYPES=Object.freeze(['market','tavern','church','training','plaza','townhall','guild','bargello','balivo']);
const CIVIC_LEVEL_TYPES=Object.freeze(['market','tavern','church','plaza','townhall','guild','bargello','balivo']);
const PLAZA_VARIANTS=Object.freeze(['paved','fountain','garden']);
function isCivic(s){return !!s&&CIVIC_TYPES.includes(s.type)}
// FISCO-01: the Bargello and the Palazzo del Balivo have two levels; the other civics three.
// civicLevel stays self-contained (regressions evaluate it on its own); the others read it.
function civicLevel(s){const max=s?.type==='bargello'||s?.type==='balivo'?2:3;return Math.max(1,Math.min(max,Math.round(Number(s?.civicLevel)||1)))}
function civicMaxLevel(type){return civicLevel({type,civicLevel:99})}
function civicLevels(type){return Array.from({length:civicMaxLevel(type)},(_,i)=>i+1)}
function plazaVariant(s){return PLAZA_VARIANTS.includes(s?.plazaVariant)?s.plazaVariant:'paved'}
const isPlazaLike=s=>s?.type==='plaza'||s?.type==='civicAnnex'&&s.annexType==='square';
function normalizeCivicDevelopment(s){
  if(CIVIC_LEVEL_TYPES.includes(s?.type))s.civicLevel=civicLevel(s);
  if(s?.type==='plaza')s.plazaVariant=plazaVariant(s);
  return s;
}
function civicLocalParts(s){
  if(s.type==='market')return[{cx:0,cy:0,w:4,h:4,role:'plaza',roofTurn:0}];
  if(s.type==='tavern')return[
    {cx:0,cy:0,w:2.2,h:5.0,role:'spine',roofTurn:Math.PI/2},
    {cx:0,cy:-1.72,w:4.6,h:1.55,role:'wing',roofTurn:0},
    {cx:0,cy:1.72,w:4.6,h:1.55,role:'wing',roofTurn:0}
  ];
  if(s.type==='church')return[
    {cx:0,cy:.25,w:2.9,h:6.2,role:'nave',roofTurn:Math.PI/2},
    {cx:0,cy:.35,w:5.2,h:1.65,role:'transept',roofTurn:0},
    {cx:0,cy:-2.65,w:1.85,h:1.85,role:'tower',roofTurn:0}
  ];
  if(s.type==='training')return[{cx:0,cy:0,w:5,h:4,role:'training',roofTurn:0}];
  if(s.type==='plaza')return[{cx:0,cy:0,w:5,h:5,role:'square',roofTurn:0}];
  // Well civics (settlement-civic-annexes.js): the civic tower rises from the middle of the town hall's front.
  if(s.type==='townhall')return[
    {cx:0,cy:.35,w:4,h:2.5,role:'hall',roofTurn:0},
    {cx:0,cy:-1.15,w:1.3,h:1.3,role:'tower',roofTurn:0}
  ];
  if(s.type==='guild')return[{cx:0,cy:0,w:3,h:2.5,role:'hall',roofTurn:Math.PI/2}];
  // FISCO-01: the Bargello's turret on the front right corner; the Balivo's outside stair stays on its front.
  if(s.type==='bargello')return[
    {cx:0,cy:.25,w:2.6,h:2,role:'hall',roofTurn:0},
    {cx:1.15,cy:-.75,w:1,h:1,role:'tower',roofTurn:0}
  ];
  if(s.type==='balivo')return[{cx:0,cy:.2,w:3.4,h:2.2,role:'hall',roofTurn:0}];
  return[];
}
function civicParts(s){
  return civicLocalParts(s).map(p=>{
    const q=houseLocalToWorld(s,p.cx,p.cy);
    return{...p,center:q,points:rectWorldPoints(q.x,q.y,p.w,p.h,s.angle||0)};
  });
}
function civicRadius(s){
  let r=.5;
  for(const p of civicLocalParts(s)){
    r=Math.max(r,Math.hypot(p.cx,p.cy)+Math.hypot(p.w,p.h)/2);
  }
  return r;
}
function levelCostFactor(s){
  const l=structureLevel(s);
  if(['tower','gate'].includes(s?.type))return[1,1.65,2.3,3.35][l-1];
  return[1,1.8][l-1];
}
function scaleCost(cost,factor){return roundCost(Object.fromEntries(Object.entries(cost||{}).map(([k,v])=>[k,v*factor])))}
function baseConstructionCost(s){
  if(!s||s.auto)return{};
  if(s.type==='tower'){
    if(isWoodTower(s)&&['frameTower','frameTower3'].includes(s.woodStyle))return {...COSTS[s.woodStyle]};
    if(isWoodTower(s))return {...COSTS.woodTower[Math.min(1,Math.max(0,towerTier(s)-1))]};
    if((typeof towerTimberUpper==='function'&&towerTimberUpper(s))){
      const c=scaleCost(COSTS.tower[towerTier(s)-1],levelCostFactor({...s,level:structureLevel(s)-1})*(TOWER_SHAPE_COST[s.shape]??1));
      for(const [k,v] of Object.entries(TOWER_TIMBER_COST))c[k]=(c[k]||0)+v;
      return c;
    }
    return scaleCost(COSTS.tower[towerTier(s)-1],levelCostFactor(s)*(TOWER_SHAPE_COST[s.shape]??1));
  }
  if(s.type==='gate'){
    const c=isWoodGate(s)?{...COSTS.woodGate}:
      // Timber upper storey: the stone L1 small gate plus a little timber.
      gateTimberUpper(s)?(()=>{const c=scaleCost(COSTS.gate,SMALL_GATE_COST);for(const [k,v] of Object.entries(GATE_TIMBER_COST))c[k]=(c[k]||0)+v;return c})():
      scaleCost(COSTS.gate,levelCostFactor(s)*(isSmallGate(s)?SMALL_GATE_COST:1));
    // A drawbridge built together with the gate (a road across the moat) is part of the site.
    if(s.drawbridge?.withGate)for(const [k,v] of Object.entries(window.ConquerCrossings?.DRAWBRIDGE_COST||{}))c[k]=(c[k]||0)+v;
    return c;
  }
  if(s.type==='moat')return roundCost({gold:(s.variant==='water'?12:7)*(s.length||1)*(s.width||1.5)});
  if(s.type==='bridge'){
    const factor=(s.width||1.5)/(s.variant==='stone'?1.5:1.2);
    return roundCost(s.variant==='stone'
      ?{gold:9*(s.length||1)*factor,stone:24*(s.length||1)*factor}
      :{gold:5*(s.length||1)*factor,wood:18*(s.length||1)*factor});
  }
  if(s.type==='well')return {...COSTS.well};
  if(s.type==='storageYard')return s.foundingStockyard?{}:{gold:20,wood:10};
  if(window.ConquerIndustries?.is(s))return {...window.ConquerIndustries.definition(s).cost};
  if(window.ConquerEvents3D?.is(s))return window.ConquerEvents3D.cost(s);
  if(window.ConquerPier?.is(s))return window.ConquerPier.cost(s);
  if(window.ConquerQuay?.is(s))return window.ConquerQuay.cost(s);
  if(window.ConquerSlopeways?.is(s))return window.ConquerSlopeways.cost(s);
  if(isCivicAnnex(s))return{}; // skeleton: no economic effects yet
  if(isCivic(s))return {...COSTS[s.type]};
  if(s.type==='wall')return scaleCost(Object.fromEntries(Object.entries(COSTS.wallPerU).map(([k,v])=>[k,v*s.length])),levelCostFactor(s));
  if(s.type==='palisade')return roundCost(Object.fromEntries(Object.entries(COSTS.palisadePerU).map(([k,v])=>[k,v*s.length])));
  if((typeof isTimberLeanTo==='function'&&isTimberLeanTo(s)))return roundCost(Object.fromEntries(Object.entries(COSTS.longhousePerU).map(([k,v])=>[k,v*.7*s.length])));
  if(isLonghouse(s))return roundCost(Object.fromEntries(Object.entries(COSTS.longhousePerU).map(([k,v])=>[k,v*s.length*builtWidth(s)])));
  if(s.type==='built'&&(typeof builtTimberUpper==='function'&&builtTimberUpper(s))){
    const c=scaleCost(Object.fromEntries(Object.entries(COSTS.builtPerU).map(([k,v])=>[k,v*s.length*builtWidth(s)])),1);
    c.wood=(c.wood||0)+Math.ceil(BUILT_TIMBER_WOOD_PER_U*s.length);return c;
  }
  if(s.type==='built')return scaleCost(Object.fromEntries(Object.entries(COSTS.builtPerU).map(([k,v])=>[k,v*s.length*builtWidth(s)])),levelCostFactor(s));
  return{};
}
function constructionCost(s){
  const cost=baseConstructionCost(s);
  if(s?.masonryMaterial==='brick'&&cost.stone>0){cost.clay=(cost.clay||0)+cost.stone;delete cost.stone}
  return cost;
}
// Resource glyph with its Italian name as tooltip: the inspector shows icons, not resource words.
const RES_ICONS={gold:'🪙',food:'🌾',wood:'🪵',stone:'🪨',clay:'🧱',metal:'⛓',equipment:'⚔',horses:'🐎',population:'👥',materials:'📦'};
const RES_NAMES_IT={gold:'Oro',food:'Cibo',wood:'Legno',stone:'Pietra',clay:'Argilla',metal:'Metallo',equipment:'Equipaggiamento',horses:'Cavalli',population:'Popolazione',materials:'Materiali'};
function resIcon(k){return RES_ICONS[k]?'<span class="res-ic" title="'+RES_NAMES_IT[k]+'" aria-label="'+RES_NAMES_IT[k]+'">'+RES_ICONS[k]+'</span>':String(k)}
function costText(cost){const icons={gold:'🪙',stone:'🪨',clay:'🧱',wood:'🪵',metal:'⛓'};const parts=RES_ORDER.filter(k=>(cost?.[k]||0)>0).map(k=>`${icons[k]} ${cost[k]}`);return parts.length?parts.join(' · '):'free'}
// Before founding, the sandbox only permits placement of the founding well.
// Once founded, the economic treasury and castle store own all construction assets.
// DEV free build covers construction sites only (grantFreeConstructionMaterials and
// the payroll bypass): soldiers, ships, repairs and restyles still pay here.
function canAfford(cost){
  if(State.village?.founded&&window.ConquerEconomy?.canBuild)
    return window.ConquerEconomy.canBuild(cost);
  return Object.entries(cost||{}).every(([k,v])=>(State.resources[k]||0)>=v);
}
function spendCost(cost){
  if(State.village?.founded&&window.ConquerEconomy?.spendBuild){
    if(!window.ConquerEconomy.spendBuild(cost))return false;
  }else for(const [k,v] of Object.entries(cost||{}))
    State.resources[k]=(State.resources[k]||0)-v;
  renderUI();return true;
}
function refundCost(cost){
  if(State.village?.founded&&window.ConquerEconomy?.refundBuild)
    window.ConquerEconomy.refundBuild(cost);
  else for(const [k,v] of Object.entries(cost||{}))
    State.resources[k]=(State.resources[k]||0)+v;
  renderUI();
}
function buildDuration(s){
  if(s.type==='tower'){
    if(isWoodTower(s)&&['frameTower','frameTower3'].includes(s.woodStyle))return BUILD_DAYS[s.woodStyle];
    if(isWoodTower(s))return BUILD_DAYS.woodTower[Math.min(1,Math.max(0,towerTier(s)-1))];
    return BUILD_DAYS.tower[towerTier(s)-1]*(.7+.3*structureLevel(s));
  }
  if(s.type==='gate')return isWoodGate(s)?BUILD_DAYS.woodGate:BUILD_DAYS.gate*(.7+.3*structureLevel(s));
  if(s.type==='well')return BUILD_DAYS.well;
  if(s.type==='storageYard')return 2;
  if(window.ConquerIndustries?.is(s))return window.ConquerIndustries.definition(s).days;
  if(window.ConquerEvents3D?.is(s))return window.ConquerEvents3D.buildDays(s);
  if(window.ConquerPier?.is(s))return window.ConquerPier.buildDays(s);
  if(window.ConquerQuay?.is(s))return window.ConquerQuay.buildDays(s);
  if(window.ConquerSlopeways?.is(s))return window.ConquerSlopeways.buildDays(s);
  if(isCivicAnnex(s))return 0; // skeleton construction is immediate
  if(isCivic(s))return BUILD_DAYS[s.type];
  if(s.type==='wall')return (BUILD_DAYS.wallBase+BUILD_DAYS.wallPerU*s.length)*(.75+.25*structureLevel(s));
  if(s.type==='palisade')return BUILD_DAYS.palisadeBase+BUILD_DAYS.palisadePerU*s.length;
  if((typeof isTimberLeanTo==='function'&&isTimberLeanTo(s)))return BUILD_DAYS.longhouseBase+BUILD_DAYS.longhousePerU*s.length;
  if(isLonghouse(s))return BUILD_DAYS.longhouseBase+BUILD_DAYS.longhousePerU*s.length*builtWidth(s);
  if(s.type==='built')return (BUILD_DAYS.builtBase+BUILD_DAYS.builtPerU*s.length*builtWidth(s))*(.75+.25*structureLevel(s));
  if(s.type==='moat')return .8+(s.length||1)*(s.variant==='water'?.9:.65)*(s.width||1.5)/1.5;
  if(s.type==='bridge')return .8+(s.length||1)*(s.variant==='stone'?.8:.5)*(s.width||1.5)/1.5;
  if(s.type==='road')return BUILD_DAYS.road;
  if(s.type==='house')return BUILD_DAYS.house;
  if(s.type==='field')return BUILD_DAYS.field;
  return 0;
}
// Construction V2: manual projects use paid-for work units, not a calendar deadline.
// The pre-existing procedural roads/houses/fields keep their bootstrap timers.
const CONSTRUCTION_MAX_WORKERS=3;
const CONSTRUCTION_PRIORITIES=Object.freeze(['Molto basso','Basso','Medio','Alto','Molto alto','Critico']);
const CONSTRUCTION_DEFAULT_PRIORITY=2;
// DEV build switches are session-only: saves never enable cheats on load.
function devBuildMode(key){return State.devBuild?.[key]===true}
function grantFreeConstructionMaterials(s){
  const c=s.construction;if(c?.version!==2||!devBuildMode('freeBuild'))return;
  c.materialsFree=c.materialsFree||{};
  for(const r of constructionMaterialInfo(s).rows){
    if(r.missing<=0)continue;
    c.materialsDelivered[r.key]=r.total;
    c.materialsFree[r.key]=(c.materialsFree[r.key]||0)+r.missing;State.dirty=true;
  }
}
function completeFastConstruction(s){
  const c=s.construction;if(!c||!devBuildMode('fastBuild'))return false;
  if(c.version!==2){c.completeDay=State.clock.day;return true}
  if(constructionMaterialInfo(s).progress<1-1e-8)return false;
  c.workDone=c.workRequired;c.workers=0;c.completedDay=State.clock.day;
  c.materialsConsumed={...constructionMaterialInfo(s).required};State.dirty=true;
  return true;
}
function applyConstructionDev(s){
  grantFreeConstructionMaterials(s);
  if(devBuildMode('fastBuild')&&s.construction?.version===2){
    const sites=(State.structures||[]).filter(x=>x!==s&&x.construction?.version===2&&underConstruction(x));
    allocateConstructionMaterials([...sites,s],0);
  }
  completeFastConstruction(s);
}
function structureUpgradeSnapshot(s){
  const copy=JSON.parse(JSON.stringify(s));
  if(copy.construction)delete copy.construction.upgrade;
  return copy;
}
// The ordinary construction engine also owns renovation quotes and rollback.
function beginStructureUpgrade(s,before,quote=null,days=null){
  if(JSON.stringify(structureUpgradeSnapshot(s))===JSON.stringify(before))return false;
  const costOf=x=>{
    const cost=constructionCost({...x,auto:false});
    const multiplier=CIVIC_LEVEL_TYPES.includes(x.type)?civicLevel(x):1;
    return Object.fromEntries(Object.entries(cost).map(([k,v])=>[k,v*multiplier]));
  };
  const old=costOf(before),next=costOf(s);
  const cost=quote||Object.fromEntries(Object.entries(next).map(([k,v])=>[k,Math.max(0,v-(old[k]||0))]).filter(([,v])=>v>0));
  const duration=days??Math.max(.5,buildDuration(s)-buildDuration(before),buildDuration(s)*.25);
  const day=State.clock.day;
  if(s.auto&&s.type==='house'){
    // Private houses retain procedural financing, rather than billing the lord.
    s.construction={startedDay:day,completeDay:day+duration,upgrade:{before}};
  }else{
    s.construction={version:2,startedDay:day,lastWorkDay:day,workRequired:duration,workDone:0,workers:0,completedDay:null,
      priority:CONSTRUCTION_DEFAULT_PRIORITY,materialsRequired:{...cost},materialsDelivered:{},materialsConsumed:{},upgrade:{before}};
  }
  applyConstructionDev(s);
  return true;
}
function constructionPriority(s){
  const value=Number(s?.construction?.priority);
  return Number.isInteger(value)&&value>=0&&value<CONSTRUCTION_PRIORITIES.length?value:CONSTRUCTION_DEFAULT_PRIORITY;
}
// Older V2 saves paid the complete quote at placement. Their missing
// materialsDelivered field means 'fully supplied', never 'unfunded'.
function constructionMaterialInfo(s){
  const required=s?.construction?.materialsRequired||s?.buildCost||constructionCost(s);
  const c=s?.construction;
  const delivered=c?.version===2&&c.materialsDelivered&&typeof c.materialsDelivered==='object'
    ?c.materialsDelivered:required;
  const rows=Object.entries(required).filter(([,qty])=>Number(qty)>0).map(([key,qty])=>{
    const total=Number(qty),supplied=Math.min(total,Math.max(0,Number(delivered[key])||0));
    return {key,total,delivered:supplied,missing:Math.max(0,total-supplied)};
  });
  return {required,delivered,rows,
    progress:rows.length?Math.max(0,Math.min(1,...rows.map(r=>r.delivered/r.total))):1};
}
function refundableConstructionCost(s){
  if(!s?.buildCost&&!s?.construction?.materialsRequired)return{};
  const c=s.construction,delivered=c?.version===2&&c.materialsDelivered;
  if(!delivered||typeof delivered!=='object')return {...(s.buildCost||{})};
  const ratio=constructionProgress(s),out={};
  for(const [key,qty] of Object.entries(delivered)){
    const consumed=c.materialsConsumed?.[key]??(Number(constructionMaterialInfo(s).required[key])||0)*ratio;
    const free=Number(c.materialsFree?.[key])||0;
    const remaining=Math.max(0,Math.floor((qty-consumed-Math.max(0,free-consumed))*1000+1e-7)/1000);
    if(remaining>0)out[key]=remaining;
  }
  return out;
}
function constructionWorkClock(day){
  // Same 5-day labor week / work shift used by the agricultural simulation.
  const whole=Math.floor(day),week=Math.floor(whole/7),wd=((whole%7)+7)%7;
  return week*5+Math.min(wd,5)+(wd<5?clamp((day-whole-.14)/.38,0,1):0);
}
function beginConstruction(s,delay=0){
  const duration=buildDuration(s);
  // A paid structure with zero legacy duration (notably the village well)
  // still needs a real site so its materials are not silently made free.
  if(duration<=0&&(s.auto||!Object.keys(s.buildCost||{}).length))return s;
  const d=Math.max(.5,duration);
  const startedDay=State.clock.day+delay;
  if(s.auto){
    s.construction={startedDay,completeDay:startedDay+d};
    // Autonomous growth carries its own labor valuation at spawn. The lord
    // is never billed again during construction and candidates are not booked.
    if(!s.spawnCost){
      const quote=window.ConquerEconomy?.spontaneousSpawnQuote?.(d)||
        {laborDays:d,laborGold:Math.round(d/20*1000)/1000};
      s.spawnCost={laborDays:quote.laborDays,laborGold:quote.laborGold,
        totalGold:quote.laborGold,payer:'spontaneous'};
    }
    applyConstructionDev(s);return s;
  }
  s.construction={version:2,startedDay,workRequired:d,workDone:0,
    lastWorkDay:startedDay,workers:0,completedDay:null,
    priority:CONSTRUCTION_DEFAULT_PRIORITY,materialsDelivered:{},materialsConsumed:{},materialBlocked:false};
  applyConstructionDev(s);return s;
}
function constructionProgress(s){
  if(!s?.construction)return 1;
  const c=s.construction;
  if(c.version===2)return clamp((Number(c.workDone)||0)/Math.max(0.001,Number(c.workRequired)||1),0,1);
  const a=c.startedDay,b=c.completeDay;
  if(State.clock.day>=b)return 1;if(State.clock.day<=a)return 0;
  return clamp((State.clock.day-a)/(b-a),0,1);
}
function underConstruction(s){return constructionProgress(s)<1}
// The families of two merging houses stay home during the works (LOT-MERGE): they are still
// counted, fed and at work, unlike a house rebuilt for another class.
function houseInhabited(s){return !underConstruction(s)||!!s.construction?.upgrade?.merge}
function remainingDays(s){
  if(!s?.construction)return 0;
  const c=s.construction;
  if(c.version===2)return Math.max(0,Number(c.workRequired)-Number(c.workDone))/Math.max(1,Number(c.workers)||1);
  return Math.max(0,c.completeDay-State.clock.day);
}
function constructionWorkStatus(s){
  const c=s?.construction;
  if(!c||!underConstruction(s))return '';
  if(c.upgrade?.merge)return 'Unione di due lotti: le due famiglie restano in casa';
  if(c.version!==2)return 'Procedural construction';
  if(devBuildMode('fastBuild')&&constructionMaterialInfo(s).progress<1-1e-8)return 'Fast build: in attesa dei materiali';
  const wd=((Math.floor(State.clock.day)%7)+7)%7;
  if(wd>=5)return 'Workers resting (weekend)';
  if(constructionMaterialInfo(s).progress<=constructionProgress(s)+1e-7&&
      constructionMaterialInfo(s).progress<1-1e-7)return 'In attesa di materiali';
  if(!devBuildMode('freeBuild')&&(c.unfunded||(window.ConquerEconomy?.constructionWagePerWorkday?.()||0)>0&&
      (window.ConquerEconomy?.state?.().castleGold||0)<=1e-8))
    return 'Paused: insufficient lord treasury for wages';
  return c.workers>0?c.workers+' L1 assigned':'Waiting for idle L1 workers';
}
function migrateConstructionSites(){
  if(!State.village?.founded)return 0;
  let changed=0;
  for(const s of State.structures||[]){
    const c=s.construction;
    if(s.auto||!c||c.version===2||constructionProgress(s)>=1)continue;
    const a=Number(c.startedDay),b=Number(c.completeDay);
    if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a)continue;
    // Never restart partial old-build progress or grant free work at migration.
    const completedRatio=clamp((State.clock.day-a)/(b-a),0,1);
    s.construction={version:2,startedDay:a,workRequired:b-a,
      workDone:(b-a)*completedRatio,lastWorkDay:Math.max(State.clock.day,a),
      workers:0,completedDay:null};
    changed++;
  }
  return changed;
}
function constructionCrewAssignments(day=State.clock.day,cutoff=day){
  const slots=new Map();
  if(!State.village?.founded)return slots;
  const dayOfWeek=((Math.floor(day)%7)+7)%7;
  if(dayOfWeek>=5)return slots;
  const candidates=window.ConquerEconomy?.availableBuilderIds?.(day)||[];
  const sites=(State.structures||[]).filter(s=>
    s.construction?.version===2&&underConstruction(s)&&
    s.construction.startedDay<=cutoff&&constructionMaterialInfo(s).progress>constructionProgress(s)+1e-9).sort((a,b)=>
    constructionPriority(b)-constructionPriority(a)||
    a.construction.startedDay-b.construction.startedDay||
    String(a.id).localeCompare(String(b.id)));
  for(const s of sites)slots.set(s.id,[]);
  const used=new Set();
  // One worker per open job first, then the second/third if still spare.
  // In the live world, reachable pedestrian routes are required; no phantom
  // building progress can be produced by a worker stranded behind barriers.
  for(let pass=0;pass<CONSTRUCTION_MAX_WORKERS&&used.size<candidates.length;pass++)
    for(const s of sites){
      if(used.size>=candidates.length)break;
      const worker=candidates.find(w=>!used.has(w.id)&&
        (typeof constructionWorkerPath!=='function'||constructionWorkerPath(w,s)));
      if(!worker)continue;
      used.add(worker.id);slots.get(s.id).push(worker);
    }
  return slots;
}
function allocateConstructionMaterials(sites,daySpan){
  let changed=false;
  sites=sites.filter(s=>s.construction?.materialsDelivered);
  for(const s of sites)grantFreeConstructionMaterials(s);
  const stock=State.village?.founded?window.ConquerEconomy?.state?.():null;
  const available=k=>Math.max(0,Number(stock?(k==='gold'?stock.castleGold:stock.castle?.[k]):State.resources?.[k])||0);
  // Strict priority between tiers; equal shares of each scarce good within a tier.
  // Thousandth-unit leftovers go to the least supplied site, so tiny repeated
  // deliveries cannot starve an equal-priority job. No per-cart simulation.
  for(let priority=5;priority>=0;priority--){
    const group=sites.filter(s=>constructionPriority(s)===priority);
    const goods=new Set(group.flatMap(s=>Object.keys(constructionMaterialInfo(s).required)));
    for(const k of goods){
      let budget=Math.floor(available(k)*1000+1e-7);
      let jobs=group.map(s=>({s,m:{required:constructionMaterialInfo(s).required,delivered:s.construction.materialsDelivered},units:0})).filter(j=>
        (j.need=Math.max(0,Math.round(((j.m.required[k]||0)-(j.m.delivered[k]||0))*1000)))>0);
      while(budget>0&&jobs.length){
        const share=Math.floor(budget/jobs.length);
        if(!share){
          jobs.sort((a,b)=>(a.m.delivered[k]||0)+a.units/1000-(b.m.delivered[k]||0)-b.units/1000||String(a.s.id).localeCompare(String(b.s.id)));
          for(const j of jobs.slice(0,budget)){j.units++;j.need--;budget--}
          break;
        }
        for(const j of jobs){const n=Math.min(share,j.need);j.units+=n;j.need-=n;budget-=n}
        jobs=jobs.filter(j=>j.need>0||j.units>0);
        if(jobs.every(j=>!j.need))break;
        // Retain allocations separately while excluding fulfilled jobs next pass.
        const done=jobs.filter(j=>!j.need);
        for(const j of done)commit(j);
        jobs=jobs.filter(j=>j.need>0);
      }
      for(const j of jobs)commit(j);
      function commit(j){
        if(j.units<=0)return;
        const qty=j.units/1000;
        const paid=State.village?.founded&&window.ConquerEconomy?.spendBuild
          ?window.ConquerEconomy.spendBuild({[k]:qty})
          :available(k)>=qty&&(State.resources[k]=Math.round((available(k)-qty)*1000)/1000,true);
        if(paid){
          j.m.delivered[k]=Math.round(((j.m.delivered[k]||0)+qty)*1000)/1000;
          State.dirty=true;changed=true;
        }
      }
    }
  }
  return changed;
}
function tickConstructionWork(fromDay,toDay){
  if(!State.village?.founded)return[];
  migrateConstructionSites();
  const start=Number(fromDay),end=Number(toDay);
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return[];
  const completed=[];
  const pending=(State.structures||[]).filter(s=>
    s.construction?.version===2&&underConstruction(s));
  if(!pending.length)return completed;
  // Loaded games may resume at day 2000 with simLogicDay still at zero.
  // Progress was already settled through each site's lastWorkDay.
  const earliest=Math.min(...pending.map(s=>Math.max(s.construction.startedDay,
    Number(s.construction.lastWorkDay)||s.construction.startedDay)));
  let t=Math.max(0,start,Math.min(end,earliest)),guard=0;
  while(t<end-1e-9&&guard++<10000){
    const next=Math.min(end,Math.floor(t)+1);
    if(next<=t+1e-9)break;
    const workerDay=constructionWorkClock(next)-constructionWorkClock(t);
    const sites=(State.structures||[]).filter(s=>
      s.construction?.version===2&&underConstruction(s)&&
      s.construction.startedDay<next
    ).sort((a,b)=>constructionPriority(b)-constructionPriority(a)||
      a.construction.startedDay-b.construction.startedDay||
      String(a.id).localeCompare(String(b.id)));
    if(sites.length){
      allocateConstructionMaterials(sites,next-t);
      for(const s of sites)if(completeFastConstruction(s))completed.push(s);
      const assigned=workerDay>0?constructionCrewAssignments(t,next):new Map();
      for(const s of sites){
        if(!underConstruction(s))continue;
        const c=s.construction,n=assigned.get(s.id)?.length||0;
        const effectiveStart=Math.max(t,c.startedDay,Number(c.lastWorkDay)||c.startedDay);
        const proposed=Math.min(Math.max(0,c.workRequired-c.workDone),
          Math.max(0,constructionWorkClock(next)-constructionWorkClock(effectiveStart))*n);
        // Work cannot overrun materials already supplied to this specific site.
        const materialWork=Math.max(0,c.workRequired*constructionMaterialInfo(s).progress-c.workDone);
        const requested=Math.min(proposed,materialWork);
        c.materialBlocked=proposed>requested+1e-7;
        // Wages remain pay-as-you-work and are never deducted twice.
        const payroll=requested>0?
          (devBuildMode('freeBuild')?{work:requested,paid:0}:window.ConquerEconomy?.payConstructionWork?.(s,requested)||{work:requested,paid:0}):
          {work:0,paid:0};
        const work=payroll.work;
        c.unfunded=requested>1e-9&&work<=1e-9;
        c.workers=work>0?n:0;
        if(work>0){
          c.workDone=Math.min(c.workRequired,c.workDone+work);
          if(c.materialsDelivered){
            c.materialsConsumed={};
            for(const [key,qty] of Object.entries(constructionMaterialInfo(s).required))c.materialsConsumed[key]=qty*c.workDone/c.workRequired;
          }
          State.dirty=true;
        }
        c.lastWorkDay=Math.max(next,Number(c.lastWorkDay)||0);
        if(c.workDone>=c.workRequired-1e-8){
          c.workDone=c.workRequired;c.completedDay=next;c.workers=0;
          completed.push(s);
        }
      }
    }
    t=next;
    if(completed.length===pending.length)break;
  }
  return completed;
}
function pointRadius(s){
  if(s.type==='tower')return s.shape==='round'?s.r:Math.SQRT2*s.size/2;
  if(s.type==='gate'){const d=rectDims(s);return Math.hypot(d.w,d.h)/2}
  if(s.type==='well')return .75;
  if(s.type==='house'){const {w,h}=houseFootprintDimensions(s);return Math.hypot(w,h)/2}
  if(s.type==='field'||s.type==='storageYard'||window.ConquerIndustries?.is(s))return Math.hypot(s.w,s.h)/2;
  if(s.type==='pier')return 1;
  if(isCivicAnnex(s))return Math.hypot(s.w||1,s.h||1)/2;
  if(isCivic(s))return civicRadius(s);
  return .5;
}


// CONQUER diagnostics — bounded in-memory telemetry, no persistent background writes.
(function(){
  const SAMPLE_MS=1000,MAX_SAMPLES=900,MAX_EVENTS=500,FRAME_SPIKE_MS=55;
  const samples=[],events=[],sessionId=crypto.randomUUID?.()||('diag-'+Math.random().toString(36).slice(2));
  let lastSampleAt=performance.now(),lastEventAtByType=new Map(),lastPerf={},frameCount=0,frameSum=0,frameMax=0,frameOverBudget=0;

  const finite=(v,f=0)=>Number.isFinite(Number(v))?Number(v):f;
  const trim=(list,max)=>{if(list.length>max)list.splice(0,list.length-max)};
  const perf=()=>window.__conquerPerf||(window.__conquerPerf={});
  const simDay=()=>finite(State?.clock?.day);
  const clockSpeed=()=>finite(State?.clock?.speed);
  const structures=()=>Array.isArray(State?.structures)?State.structures:[];

  function event(type,data={},severity='info',cooldownMs=0){
    const now=performance.now(),last=lastEventAtByType.get(type)||-Infinity;
    if(cooldownMs&&now-last<cooldownMs)return;
    lastEventAtByType.set(type,now);
    events.push({atMs:Math.round(now),wall:new Date().toISOString(),day:simDay(),type,severity,data});
    trim(events,MAX_EVENTS);
  }
  function delta(name,p){return Math.max(0,finite(p[name])-finite(lastPerf[name]))}
  // Diagnostics remain local until authenticated telemetry ingestion is available.
  function sendRemote(_sample){ return; }
  function frame(now,rawDtMs){
    const dt=finite(rawDtMs);
    frameCount++;frameSum+=dt;frameMax=Math.max(frameMax,dt);
    if(dt>34)frameOverBudget++;
    if(dt>=FRAME_SPIKE_MS)event('FRAME_SPIKE',{dtMs:+dt.toFixed(2),speed:clockSpeed()},dt>=100?'error':'warn',250);
    if(now-lastSampleAt>=SAMPLE_MS)sample(now);
  }
  function measure(name,ms,data={}){
    const v=finite(ms),limits={
      DRAW:34,
      CACHE_LANDSCAPE:40,CACHE_GROUND:18,CACHE_SHADOW:18,CACHE_BASE:24,
      CACHE_CASTLE_BODY:24,CACHE_CASTLE_FRONT:18,CACHE_STAGE:34,
      MAINTENANCE:22,SAVE:20,NAV_GRAPH:20,NAV_TREE:12,ROAD_REPAIR:15,GROWTH:20
    };
    const limit=limits[name]??30;
    if(v>=limit)event(name+'_SLOW',{ms:+v.toFixed(2),...data},v>=limit*2?'error':'warn',250);
  }
  function sample(now=performance.now()){
    const p=perf(),all=structures(),day=simDay();
    const s={
      atMs:Math.round(now),wall:new Date().toISOString(),day:+day.toFixed(4),speed:clockSpeed(),
      frame:{count:frameCount,avgMs:+(frameCount?frameSum/frameCount:0).toFixed(2),maxMs:+frameMax.toFixed(2),over34:frameOverBudget},
      draw:{lastMs:+finite(p.lastDrawMs).toFixed(2),maxMs:+finite(p.maxDrawMs).toFixed(2),longDraws:finite(p.longDraws)},
      maintenance:{lastMs:+finite(p.lastMaintenanceMs).toFixed(2),runs:finite(p.maintenanceRuns),deltaRuns:delta('maintenanceRuns',p)},
      save:{lastMs:+finite(p.lastSaveMs).toFixed(2)},
      renderer:{
        mode:window.ConquerWorld3D?.active?.()?'world3d':'none',
        failed:window.ConquerWorld3D?.status?.().failed||null
      },
      navigation:{
        graphBuilds:finite(p.graphBuilds),deltaGraphBuilds:delta('graphBuilds',p),
        graphRoutes:finite(p.graphRoutes),deltaGraphRoutes:delta('graphRoutes',p),
        gridFallbacks:finite(p.gridFallbacks),deltaGridFallbacks:delta('gridFallbacks',p),
        gridMisses:finite(p.gridMisses),deltaGridMisses:delta('gridMisses',p),
        destinationTreesBuilt:finite(p.destinationTreesBuilt),deltaTreesBuilt:delta('destinationTreesBuilt',p),
        destinationTreeHits:finite(p.destinationTreeHits),deltaTreeHits:delta('destinationTreeHits',p),
        navInvalidations:finite(p.navInvalidations),deltaNavInvalidations:delta('navInvalidations',p)
      },
      cache:{
        invalidations:finite(p.cacheInvalidations),deltaInvalidations:delta('cacheInvalidations',p),
        landscapeRebuilds:finite(p.cacheLandscapeRebuilds),deltaLandscapeRebuilds:delta('cacheLandscapeRebuilds',p),
        groundRebuilds:finite(p.cacheGroundRebuilds),deltaGroundRebuilds:delta('cacheGroundRebuilds',p),
        shadowRebuilds:finite(p.cacheShadowRebuilds),deltaShadowRebuilds:delta('cacheShadowRebuilds',p),
        baseRebuilds:finite(p.cacheBaseRebuilds),deltaBaseRebuilds:delta('cacheBaseRebuilds',p),
        castleBodyRebuilds:finite(p.cacheCastleBodyRebuilds),deltaCastleBodyRebuilds:delta('cacheCastleBodyRebuilds',p),
        castleFrontRebuilds:finite(p.cacheCastleFrontRebuilds),deltaCastleFrontRebuilds:delta('cacheCastleFrontRebuilds',p)
      },
      assetCache:{
        entries:finite(p.assetCacheEntries),estimatedMb:+finite(p.assetCacheEstimatedMb).toFixed(2),
        hits:finite(p.assetCacheHits),deltaHits:delta('assetCacheHits',p),
        misses:finite(p.assetCacheMisses),deltaMisses:delta('assetCacheMisses',p),
        evictions:finite(p.assetCacheEvictions),deltaEvictions:delta('assetCacheEvictions',p),
        lastPrerenderMs:+finite(p.assetPrerenderMs).toFixed(2),
        castleBodyHits:finite(p.castleBodyBitmapHits),deltaCastleBodyHits:delta('castleBodyBitmapHits',p),
        castleBodyMisses:finite(p.castleBodyBitmapMisses),deltaCastleBodyMisses:delta('castleBodyBitmapMisses',p),
        castleBodyMs:+finite(p.castleBodyBitmapMs).toFixed(2),
        castleBodyMode:p.lastCastleBodyCacheMode||'—',
        castleBodyRebuildMs:+finite(p.lastCastleBodyRebuildMs).toFixed(2)
      },
      population:{represented:finite(p.representedPopulation),visible:finite(p.visibleVillagers)},
      scene:{
        structures:all.length,
        roads:all.reduce((n,x)=>n+(x?.type==='road'?1:0),0),
        construction:all.reduce((n,x)=>n+(x?.construction&&underConstruction(x)?1:0),0)
      }
    };
    samples.push(s);trim(samples,MAX_SAMPLES);
    lastPerf={...p};frameCount=0;frameSum=0;frameMax=0;frameOverBudget=0;lastSampleAt=now;
    updateReadout(s);
    sendRemote(s);
    return s;
  }
  function diagnose(windowSamples=30){
    const recent=samples.slice(-Math.max(1,windowSamples)),issues=[];
    if(!recent.length)return{level:'unknown',issues:['No samples yet']};
    const max=fn=>Math.max(0,...recent.map(fn)),avg=fn=>recent.reduce((a,s)=>a+fn(s),0)/recent.length;
    if(max(s=>s.frame.maxMs)>=100)issues.push('MAIN_THREAD: frame gap >=100ms');
    else if(avg(s=>s.frame.avgMs)>40)issues.push('FRAME_PACING: average frame interval >40ms');
    if(max(s=>s.draw.lastMs)>50)issues.push('DRAW: slow render');
    if(max(s=>s.maintenance.lastMs)>35)issues.push('MAINTENANCE: watchdog blocking');
    if(max(s=>s.save.lastMs)>30)issues.push('SAVE: synchronous save blocking');
    if(max(s=>s.navigation.deltaGraphBuilds)>1)issues.push('NAVIGATION: repeated graph rebuilds');
    if(max(s=>s.navigation.deltaTreesBuilt)>25)issues.push('NAVIGATION: destination-tree churn');
    if(max(s=>s.cache.deltaInvalidations)>8)issues.push('CACHE: frequent invalidations');
    if(max(s=>
      s.cache.deltaLandscapeRebuilds+s.cache.deltaGroundRebuilds+s.cache.deltaShadowRebuilds+s.cache.deltaBaseRebuilds+
      s.cache.deltaCastleBodyRebuilds+s.cache.deltaCastleFrontRebuilds
    )>3)issues.push('CACHE_REBUILD: repeated static rebuilds');
    if(max(s=>s.assetCache.deltaEvictions)>8)issues.push('ASSET_CACHE: eviction churn');
    if(avg(s=>s.assetCache.deltaMisses)>avg(s=>s.assetCache.deltaHits)*1.5&&max(s=>s.assetCache.deltaMisses)>3)issues.push('ASSET_CACHE: low hit rate');
    if(events.slice(-100).some(e=>e.type==='LONG_TASK'&&finite(e.data?.durationMs)>80))issues.push('LONG_TASK: browser main-thread task >80ms');
    return{level:issues.length?'warning':'ok',issues};
  }
  function snapshot(){
    return{schema:1,generatedAt:new Date().toISOString(),userAgent:navigator.userAgent,
      viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio||1},
      diagnosis:diagnose(60),samples:samples.slice(),events:events.slice(),perf:{...perf()}};
  }
  function exportJson(){
    const blob=new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='conquer-analytics-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function clear(){
    samples.length=0;events.length=0;lastPerf={...perf()};lastSampleAt=performance.now();
    frameCount=0;frameSum=0;frameMax=0;frameOverBudget=0;event('ANALYTICS_CLEARED');
  }
  function updateReadout(s){
    const el=document.getElementById('analyticsReadout');if(!el)return;
    const d=diagnose(20);
    el.textContent=(d.level==='ok'?'OK':'⚠')+' · frame '+s.frame.avgMs+'ms / '+s.frame.maxMs+'ms · draw '+s.draw.lastMs+'ms · '+s.population.visible+' pop · asset '+s.assetCache.estimatedMb+'MB';
    el.title=d.issues.join('\n')||'No diagnostic warnings';
  }
  try{
    if('PerformanceObserver'in window&&PerformanceObserver.supportedEntryTypes?.includes('longtask')){
      const observer=new PerformanceObserver(list=>{
        for(const e of list.getEntries())event('LONG_TASK',{durationMs:+e.duration.toFixed(2),startMs:+e.startTime.toFixed(2)},e.duration>=100?'error':'warn',100);
      });
      observer.observe({entryTypes:['longtask']});
    }
  }catch(err){event('ANALYTICS_OBSERVER_ERROR',{message:String(err)})}

  window.__conquerAnalytics={frame,measure,event,sample,diagnose,snapshot,exportJson,clear,samples,events,sessionId};
  event('ANALYTICS_READY',{sampleMs:SAMPLE_MS,maxSamples:MAX_SAMPLES});
})();

// ---------- Winter look ----------
// Winter (1 Dec - 28 Feb) is split in quarters: bare woods with brown undergrowth, then snow on the
// ground for two quarters, then bare woods with green undergrowth and no snow. Snow weather on any
// winter day is a blizzard: snow on the ground and snow-laden branches.
const WINTER_PHASES=['bare','snow','snow','thaw'];
function winterPhase(){
  if(typeof State==='undefined'||State.season!=='winter')return null;
  if(State.winterPhaseOverride)return State.winterPhaseOverride;
  if(typeof currentWeather==='function'&&currentWeather().kind==='snow')return'blizzard';
  if(typeof calendarDateFromDay!=='function')return'snow';
  const d=calendarDateFromDay(),m=d.month;
  if(m!==11&&m>1)return'snow'; // DEV-forced winter outside Dec-Feb keeps the classic look.
  // February: snow until the 21st, then the bare thaw for the last week of the month.
  if(m===1)return d.day>=22?'thaw':'snow';
  const day=(m===11?0:m===0?31:62)+d.day-1;
  return WINTER_PHASES[Math.min(3,Math.floor(day/22.5))];
}
function isSnowGround(){const p=winterPhase();return p==='snow'||p==='blizzard'}
// Foliage sprite set: summer | autumn | winter (snowy bushes) | bare (winter without snow) | blizzard.
function foliageLook(){
  const s=typeof State!=='undefined'?State.season:'summer';
  if(s==='autumn')return'autumn';if(s!=='winter')return'summer';
  const p=winterPhase();return p==='blizzard'?'blizzard':p==='snow'?'winter':'bare';
}
// Undergrowth of the woods: snowy, brown (early winter) or green.
function undergrowthLook(){return isSnowGround()?'winter':(winterPhase()==='bare'||winterPhase()==='thaw')?'brown':'green'}
// Blizzard sprites: a hatched snow screen-tone (retino) laid only on the upward-facing (zenithal) band
// of every branch/twig shape; the shapes keep their own colour elsewhere. Returns a canvas.
function snowCapSprite(img,band=.12){
  const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');g.drawImage(img,0,0,w,h);
  // The hatch period scales with the sprite, so it still reads once the sprite is drawn small.
  const id=g.getImageData(0,0,w,h),d=id.data,depth=Math.max(3,Math.round(h*band)),period=Math.max(5,Math.round(h/40));
  // Each vertical run of a shape (a branch seen in section) gets snow on its upper ~45%; the cap
  // keeps an upright trunk from turning white along its whole length.
  const paint=(x,y)=>{const i=(y*w+x)*4,on=((x+y)%period)<period*.6;
    d[i]=on?248:196;d[i+1]=on?251:208;d[i+2]=on?252:216;d[i+3]=255};
  for(let x=0;x<w;x++){
    let y=0;
    while(y<h){
      if(d[(y*w+x)*4+3]<96){y++;continue}
      let end=y;while(end<h&&d[(end*w+x)*4+3]>=96)end++;
      const snow=Math.min(depth,Math.ceil((end-y)*.45));
      for(let k=y;k<y+snow;k++)paint(x,k);
      y=end;
    }
  }
  g.putImageData(id,0,0);return c;
}