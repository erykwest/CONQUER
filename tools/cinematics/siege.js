(()=>{
const SE=ConquerSiegeEngines3D,preview=ConquerSiegePreview,W=ConquerWorld3D;
let kind=null,seconds=0,flight=null;const gate=State.structures.find(s=>s.id==='gt');
const base=drawCastleSoldiers;
const heading=gate.angle+Math.PI,place={x:gate.x+Math.cos(gate.angle)*SE.RANGE.trebuchet,y:gate.y+Math.sin(gate.angle)*SE.RANGE.trebuchet,z:0,heading,team:'#2f5fb3'};
drawCastleSoldiers=function(...args){
 const result=base.apply(this,args);
 if(kind==='trebuchet'){
  const state={mode:'fire',t:seconds,deploy:1,ammo:'fire'};
  W.addMesh(SE.triangles('trebuchet',place,state));
  SE.crew('trebuchet',place,state).forEach((q,i)=>drawSoldierFigure(q,q.z||0,'spearman','cinema-treb-'+i,0,{main:'#171716',alt:'#2f5fb3',mainDark:'#090909',altDark:'#1d3a6e'}));
  flight=SE.projectile('trebuchet',place,state);
 }
 return result
};
window.cinemaSiege=(next,t)=>{
 if(next!==kind){preview.stop();kind=next;flight=null;
  if(['ram','tower','ladder'].includes(next)){
   const r=preview.start(next,{level:1,camera:false});
   if(!r)throw Error('Cannot start siege '+next);
   const blocked=preview.state()?.blocked;if(blocked)throw Error('Assault blocked: '+blocked);
  }
 }
 seconds=t;
 if(['ram','tower','ladder'].includes(next))preview.at(t);
};
const original=capture;
window.capture=(opt)=>{
 const raw=original(opt);
 if(!flight||kind!=='trebuchet')return raw;
 // A screen-space glow over the existing engine's actual projectile trajectory.
 // This is a cinematic effect, not structural damage or gameplay fire simulation.
 const canvas=document.createElement('canvas');canvas.width=1920;canvas.height=1080;
 const g=canvas.getContext('2d');g.drawImage(document.getElementById('c'),0,0,1920,1080);
 const pt=w2s(flight,flight.z),r=Math.max(4,State.view.scale*1.5);
 const glow=g.createRadialGradient(pt.x,pt.y,0,pt.x,pt.y,r*3.5);
 glow.addColorStop(0,'#fff4c0');glow.addColorStop(.25,'#ffc237');glow.addColorStop(.62,'#d94c15aa');glow.addColorStop(1,'#da361000');
 g.fillStyle=glow;g.fillRect(pt.x-r*4,pt.y-r*4,r*8,r*8);
 return canvas.toDataURL('image/jpeg',.965).split(',')[1];
};
return {gate:gate.id,trebuchet:place};
})()