'use strict';
// Cinematic fixture only; no gameplay generator, persistence or runtime changes.
(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.CinemaLayout=api})(globalThis,()=>{
 const point=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
 function radial(seed=90210){
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const roads=[],houses=[],ox=100,oy=76,angles=[-.5*Math.PI,-.92,-.10,.66,Math.PI/2,2.38,3.2,4.0];
  const p=(r,a)=>({x:ox+r*.77*Math.cos(a),y:oy+r*1.14*Math.sin(a)});
  const road=(a,b,width=.72)=>roads.push({type:'road',auto:true,roadClass:'arterial',width,a,b});
  for(const a of angles)road(p(3,a),p(16,a),Math.abs(Math.cos(a))<.1?1.1:.7);
  for(const radius of [5,10,15]){
   const nodes=Array.from({length:32},(_,i)=>p(radius,i*Math.PI/16));
   nodes.forEach((v,i)=>road(v,nodes[(i+1)%nodes.length]));
  }
  road({x:100,y:50},p(16,-Math.PI/2),1.2);
  road(p(16,Math.PI/2),{x:100,y:101},1.2);
  road({x:89.82,y:46.35},{x:100,y:50});road({x:110.8,y:41.21},{x:100,y:50});
  const dist=(q,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy;const t=L?Math.max(0,Math.min(1,((q.x-a.x)*dx+(q.y-a.y)*dy)/L)):0;const m=point(a,b,t);return Math.hypot(q.x-m.x,q.y-m.y)};
  for(const r of [7.3,12.4,17.1]){
   const n=Math.ceil(r*2.35);
   for(let i=0;i<n;i++){
    const a=2*Math.PI*(i+.22+rand()*.3)/n,q=p(r+(rand()-.5)*.8,a);
    if(q.y<54||q.y>96||q.x<85||q.x>115||Math.abs(q.x-100)<2.2)continue;
    if(roads.some(v=>dist(q,v.a,v.b)<1.25)||houses.some(v=>Math.hypot(v.x-q.x,v.y-q.y)<2.05))continue;
    if(Math.hypot(q.x-100,q.y-82)<2.1)continue;
    const level=Math.min(4,Math.max(1,Math.floor(4.5-r/7+rand()*1.7)));
    houses.push({type:'house',...q,w:level===1?1.5:1.75,h:level===1?1:1.25,angle:Math.atan2(1.14*Math.cos(a),-.77*Math.sin(a))+.15*(rand()-.5),houseLevel:level,densityLevel:level,socialTier:level,doorSide:1,auto:true,householdResidents:3,rotationStep:0,masonryMaterial:'stone'});
   }
  }
  return {roads,houses};
 }
 function seatGate(wall,gate){
  for(const [end,snap,other] of [['a','aSnap','b'],['b','bSnap','a']]){
   if(wall[snap]!==gate.id)continue;
   const d={x:wall[other].x-gate.x,y:wall[other].y-gate.y},L=Math.hypot(d.x,d.y);
   if(!L)throw Error('Degenerate gate wall '+wall.id);
   const ux=d.x/L,uy=d.y/L,c=Math.cos(gate.angle||0),s=Math.sin(gate.angle||0);
   const hw=Number(gate.w??gate.size??1)/2,hh=Number(gate.h??gate.size??1)/2;
   const r=Math.min(hw/Math.max(1e-12,Math.abs(ux*c+uy*s)),hh/Math.max(1e-12,Math.abs(-ux*s+uy*c)));
   const reach=Math.max(0,r-.06);
   wall[end]={x:gate.x+ux*reach,y:gate.y+uy*reach};
  }
  wall.length=Math.hypot(wall.b.x-wall.a.x,wall.b.y-wall.a.y);return wall;
 }
 return {radial,seatGate};
});