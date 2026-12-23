(()=>{
let S=State;S.village.name='';S.structures.find(s=>s.type==='well').wellName='';
BIOMES.sea.field='#566938';S.daylightOverride=null;S.clock.day=20.37;S.seasonOverride='summer';
S.structures.filter(s=>s.type==='tower').forEach((s,i)=>{s.level=i===0?4:3;s.archerCount=5});
const t=CanvasRenderingContext2D.prototype,orig=t.fillText,os=t.strokeText;
t.fillText=function(s,...a){if(!/Portoreale|Ovest|Nord|Sud|Est|Villaggio/i.test(s))orig.call(this,s,...a)};
t.strokeText=function(s,...a){if(!/Portoreale|Ovest|Nord|Sud|Est|Villaggio/i.test(s))os.call(this,s,...a)};
window.muster=(dist=2.2,n=80,nCols=16,mid=95.3,sep=.42,kind='infantry')=>{
const team=(prefix,faction,sign)=>Array.from({length:n},(_,i)=>({id:prefix+i,faction,kind,combatKind:kind,y:mid+sign*(dist+Math.floor(i/nCols)*sep),x:100+((i%nCols)-(nCols-1)/2)*sep,target:null,angle:sign>0?-Math.PI/2:Math.PI/2}));
ConquerCombat.restore({version:2,units:team('D-','realm',1),enemy:team('A-','dev_hostile',-1),fog:false,zones:false,strokes:[],storms:[],wolvesSpawnedFor:State.seed+':battle-well:packs-v3'});
ConquerCombat.threatState().lastDay=1e9;ConquerWallWalk.invalidate();invalidateNavigation();invalidateSceneCache();
};
window.frameView=(x,y,z,s,a)=>{S.view.scale=s;S.view.rotation=a;let pt=w2s({x,y},z);S.view.x+=960-pt.x;S.view.y+=539-pt.y;draw()};
muster(2.2,0);resetArt();return [S.combat.units.length,S.combat.enemy.length,BIOMES.sea.field,S.combat.units[0]?.x ?? null,S.combat.units[0]?.y ?? null,visualCycleFrac()]
})()