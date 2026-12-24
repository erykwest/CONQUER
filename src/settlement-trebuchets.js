'use strict';
// CONQUER trebuchets: an enemy siege engine as a unit. Placed outside the walls (Combat panel,
// "Assault · trebuchet", or ConquerTrebuchets.add({x,y})), it is set up (the model's set-up
// animation), then shoots a burning stone at the nearest fortification in range every cycle of
// the model (ConquerSiegeEngines3D.CYCLE.trebuchet). Each stone is a real hit
// (ConquerSiege.attackStructure, weapon 'trebuchet') plus the fire system's burning stone;
// when its target falls it picks the next one. Four crewmen work it; with all of them down
// (ConquerTrebuchets.crewHit) it stops. Runs on game time (tick from the simulation).
(function(){
  const SE=()=>window.ConquerSiegeEngines3D;
  // Reach (PO 23/12/2026, «il trabucco dovrebbe avere una gittata maggiore di una balista su torre h3 in
  // modo da essere una seria minaccia per le mura in un bombardamento di logoramento»): OUTRANGE_U beyond
  // what a ballista reaches from the deck of a level-3 tower (ConquerFieldArtillery.reachFromTower: its
  // reach + the deck's height), so it can wear the walls down from where the towers cannot answer; never
  // less than the model's own (ConquerSiegeEngines3D.RANGE.trebuchet). A rule, not a figure: it holds
  // whatever reach the ballista or height the tower is given elsewhere.
  const OUTRANGE_U=4;
  const RANGE=()=>{
    const base=SE()?.RANGE?.trebuchet||28,tower=window.ConquerFieldArtillery?.reachFromTower?.('ballista',3);
    return Number.isFinite(tower)&&tower>0?Math.max(base,tower+OUTRANGE_U):base;
  };
  const CYCLE=()=>SE()?.CYCLE?.trebuchet||6;
  // One shot every RELOAD_S (PO 23/12/2026: it shot at every 6 s cycle of the model, too often):
  // the throw is the model's cycle, then the crew winches the arm down and loads (the model rests at
  // the start of its cycle). A heavier stone: 1.5 x 7 = 10.5 hp on stone (a level-3 tower loses its
  // top storey after ~16 shots).
  const SETUP_S=6,RELEASE=.18,FORCE=1.5,CREW=4,RELOAD_S=20;
  const HOSTILE='#171716',HOSTILE_LIVERY={main:'#171716',alt:'#2f5fb3',mainDark:'#090909',altDark:'#1d3a6e'};
  const list=[];
  const centre=s=>s.a&&s.b?{x:(s.a.x+s.b.x)/2,y:(s.a.y+s.b.y)/2}:{x:s.x,y:s.y};
  const standing=s=>s&&!s.destroyed&&!(typeof underConstruction==='function'&&underConstruction(s))&&
    ['tower','wall','gate','palisade'].includes(s.type)&&!window.ConquerSiege?.state?.().ruins?.some?.(r=>r.id===s.id);
  function pickTarget(t){
    let best=null,bd=Infinity;
    for(const s of State.structures||[]){
      if(!standing(s))continue;
      const c=centre(s),d=Math.hypot(c.x-t.x,c.y-t.y);
      if(d<=RANGE()&&d<bd){best=s;bd=d}
    }
    return best;
  }
  function add({x,y,id=null}={}){
    if(!Number.isFinite(x)||!Number.isFinite(y))return null;
    const t={id:id||'treb-'+(typeof uid==='function'?uid():Date.now()+Math.random()),x,y,heading:0,age:0,clock:0,shots:0,crew:CREW,target:null};
    const target=pickTarget(t);
    if(!target)return{ok:false,reason:'No fortification within '+RANGE().toFixed(1)+'U'};
    t.target=target.id;const c=centre(target);t.heading=Math.atan2(c.y-y,c.x-x);
    list.push(t);requestFrame();
    return{ok:true,trebuchet:t,target:target.id};
  }
  function remove(id){const i=list.findIndex(t=>t.id===id);if(i>=0)list.splice(i,1);requestFrame()}
  function clear(){list.length=0;requestFrame()}
  function crewHit(id){const t=list.find(x=>x.id===id);if(t&&t.crew>0)t.crew--;return t?.crew??0}
  // World point of the stone in the sling just before the release of the current cycle (the
  // model's burning ball: ammo 'fire' marks it), or null without the 3D engine model.
  function slingPoint(t){
    const se=SE();if(!se)return null;
    const n=CYCLE(),at=Math.floor(t.clock/n)*n+(RELEASE-.01)*n;
    return se.triangles('trebuchet',place(t),{mode:'fire',t:at,ammo:'fire'}).burning?.[0]||null;
  }
  function shoot(t){
    let s=State.structures.find(x=>x.id===t.target);
    if(!standing(s)){s=pickTarget(t);t.target=s?.id||null;if(s){const c=centre(s);t.heading=Math.atan2(c.y-t.y,c.x-t.x)}}
    if(!s)return;
    const c=centre(s);
    // The burning stone leaves from the sling, where the model holds it at the release.
    // It sets alight where it lands; the blow is the hit below (force 0: no second strike).
    window.ConquerFire?.volley?.(s,'stone',{x:2*c.x-t.x,y:2*c.y-t.y},{from:slingPoint(t),force:0});
    const out=window.ConquerSiege?.attackStructure?.(s.id,'trebuchet',FORCE);
    t.shots++;t.last={target:s.id,ok:!!out?.ok,damage:out?.damage||0};
  }
  function tick(dt){
    if(!list.length||!(dt>0))return;
    for(const t of list){
      t.age+=dt;
      if(t.age<SETUP_S||t.crew<=0||!t.target&&!pickTarget(t))continue;
      if(t.wait>0){t.wait=Math.max(0,t.wait-dt);continue}             // reloading
      const n=CYCLE(),before=(t.clock%n)/n,cycle=Math.floor(t.clock/n);t.clock+=dt;const after=(t.clock%n)/n;
      if((before<RELEASE&&after>=RELEASE)||(after<before&&before<RELEASE))shoot(t);
      // The throw is over: rest at the start of the cycle while the crew reloads.
      if(Math.floor(t.clock/n)>cycle){t.clock=Math.floor(t.clock/n)*n;t.wait=Math.max(0,RELOAD_S-n)}
    }
    requestFrame();
  }
  const place=t=>({x:t.x,y:t.y,z:typeof terrainElevation==='function'?terrainElevation(t):0,heading:t.heading,team:HOSTILE});
  const state=t=>t.age<SETUP_S?{mode:'setup',t:1+t.age/SETUP_S*5}:t.crew>0?{mode:'fire',t:t.clock}:{mode:'idle'};
  // World meshes for the 3D front pass (settlement-world3d.js drawFront).
  function dynamicMeshes(){return SE()?list.map(t=>SE().triangles('trebuchet',place(t),state(t))):[]}
  // The crew at the model's posts (depth-tested soldiers in 3D). Set up and shooting, they work it as the
  // field engines' crews do (ConquerFieldArtillery.drawEngineCrew: winding, the loader with the stone,
  // the master at the trigger), cards with the person capsule; while it is set up they stand at the posts.
  function draw(){
    if(!list.length)return;
    const se=SE(),FA=window.ConquerFieldArtillery;
    for(const t of list){
      const p=place(t);
      if(FA?.drawEngineCrew&&t.age>=SETUP_S&&t.crew>0){
        FA.drawEngineCrew('trebuchet',p,(t.clock%CYCLE())/CYCLE(),{crew:t.crew,ammo:'fire'},HOSTILE_LIVERY,'siege-trebuchet',t.id+':crew:');
        continue;
      }
      const posts=se?se.crew('trebuchet',p):[];
      for(let i=0;i<Math.min(t.crew,posts.length);i++){
        const q=posts[i];
        if(typeof worldPointVisible==='function'&&!worldPointVisible(q,0,48))continue;
        drawSoldierFigure({x:q.x,y:q.y},(q.z||0)-(p.z||0),'spearman',t.id+':crew:'+i,(t.clock+i*.3)/CYCLE(),HOSTILE_LIVERY);
      }
    }
  }
  function requestFrame(){if(typeof requestDraw==='function')requestDraw()}
  // MATCH-REPLAY: the viewer sets the recorded engines (copies of list() items) each frame.
  function replace(items){list.length=0;for(const t of items||[])list.push({...t});requestFrame()}
  window.ConquerTrebuchets={add,remove,clear,replace,crewHit,tick,dynamicMeshes,draw,list:()=>list.slice(),RANGE,FORCE,RELOAD_S,OUTRANGE_U};
})();
