(()=>{
let S=State,can=document.createElement('canvas'),source=document.getElementById('c'),overlay=document.getElementById('combatCanvas');
can.width=1920;can.height=1080;let g=can.getContext('2d',{alpha:false});
let ctx2=overlay.getContext('2d'),stroke=ctx2.stroke.bind(ctx2);ctx2.stroke=function(...arg){if(this.strokeStyle!=='#e45151')stroke(...arg)};
window.capture=([frame,v,war,time,dt,freeze])=>{
 window.frametime=frame/24;
 S.daylightOverride=null;S.clock.day=20+time;
 if(dt>0){for(let j=0;j<Math.ceil(dt/.05);j++)ConquerCombat.tick(dt/Math.ceil(dt/.05))}
 frameView(...v);
 g.drawImage(source,0,0,1920,1080);
 if(war){g.save();g.shadowColor='rgba(16,10,9,.35)';g.shadowBlur=6;g.shadowOffsetX=4;g.shadowOffsetY=3;g.drawImage(overlay,0,0,1920,1080);g.restore()}
 return can.toDataURL('image/jpeg',.965).split(',')[1]
};
return 'camera ready'
})()