(()=>{
const S=State; S.clock.speed=0;S.daylightOverride='day';S.seasonOverride=S.season='summer';S.weatherOverride='sun'; S.clock.day=20.48;
window.frametime=0;
if(!window.baseT){window.baseT=performance.now();performance.now=()=>window.baseT+frametime*1000;window.baseS=JSON.stringify(S.structures);window.baseE=JSON.stringify(S.environment);window.requestAnimationFrame=()=>1}
S.environment=JSON.parse(baseE);S.structures=JSON.parse(baseS).filter(s=>s.type!=='house'&&s.type!=='road');
window.ConquerRoadSignTests=null;S.selectedId=null;
let a=S.structures,n=0,seed=90210;const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(let s of a)if('cutaway' in s)s.cutaway=false;
for(let [x,y,rx,ry] of [[81,66,7,5],[92,57,3,3],[82,86,5,7],[110,56,4,4],[119,67,6,6],[114,82,4,5],[77,97,8,7],[123,97,6,6],[99,132,11,8],[88,90,3,3],[113,94,4,5],[87,111,1.3,1.3],[96,110,1.3,1.3],[108,114,1.7,1.7],[112,122,1.5,2.1]])S.environment.push(makeOrganicForestBlob(r,x,y,rx,ry));
const add=(o)=>a.push({...o,id:'sc'+n++});
const scene=CinemaLayout.radial();for(const item of [...scene.roads,...scene.houses])add(item);
const gate=a.find(s=>s.id==='gt');if(!gate)throw Error('TEST gate missing');
gate.doorOpen=0;gate.cutaway=false;
for(const wall of a.filter(s=>s.type==='wall'&&(s.aSnap===gate.id||s.bSnap===gate.id))){
 CinemaLayout.seatGate(wall,gate);
 // H1 is deliberately used on the attacked front: the ladder cannot scale H2.
 wall.level=1;wall.tier=2;wall.width=wallWidthForTier(2);
}
window.resetArt=()=>{ConquerWallWalk.invalidate();invalidateNavigation();invalidateSceneCache();ConquerWorld3D.invalidate();draw();draw()};resetArt();
return {structures:a.length,houses:scene.houses.length,roads:scene.roads.length,gate:gate.id}
})()