'use strict';
// DEV scenario «ASSEDIO» (21/12/2026): a full siege on the Portoreale village (layouts/TEST.json),
// to study whether the siege dynamics work together.
//   - The castle of the layout is replaced by a concentric one: an irregular outer ring (7 medium T2
//     towers, a north gate; H1 curtains all round, so the ladders reach every one: PO 23/12/2026
//     «nello scenario mettiamo i muri h1»; before, H2 with H1 only south-east and south) and an inner
//     ring taking a quarter of the castle's area (4 towers, its own gate, the Mastio; H3 curtains).
//   - The outer towers carry a mangonel or a ballista on their deck (topWeapon, alternate): the realm's
//     tower artillery (settlement-field-artillery.js), which shoots first at the siege engines.
//   - 300 attackers come in at the east border, march to a camp site, pitch the camp (open ->
//     fence -> palisade), build three trebuchets and bombard; then they storm: a covered ram at the
//     gate, two assault towers (the H1 build) and three ladders on the curtains, bows and crossbows
//     in a firing line, men-at-arms and knights in reserve until the way in is open.
//   - The red alarm sends women, children and L3/L4 men into the Common Halls of the castle; the
//     L1/L2 men run to the armory and are mustered there as levy (ConquerCombat.musterRecruits).
//   - A garrison of 60 (16 archers in the towers, 12 crossbowmen and 8 archers on the walls,
//     24 men-at-arms) holds the outer ring, then falls back on the inner one (settlement-combat.js
//     fallbackThink, by ConquerCircle sectors).
// The director runs on game time (ConquerCombat.tick -> ConquerSiegeScenario.tick). Not saved:
// after a reload the siege goes on without the director.
(function(){
  const PENDING_KEY='conquer.devScenario';
  const HOSTILE='dev_hostile';
  // ---------- the castle ----------
  // Outer ring, clockwise on screen (y down): NW, [gate], NE, E salient, SE, S, SW, W.
  const OUTER=[{id:'so0',x:86,y:100},{id:'so1',x:114,y:100},{id:'so2',x:121,y:112},{id:'so3',x:118,y:128},
    {id:'so4',x:105,y:136},{id:'so5',x:89,y:134},{id:'so6',x:81,y:117}];
  const OUTER_GATE={id:'sgo',x:100,y:100};
  // Wall height per outer curtain, keyed by the tower it runs to (the curtains either side of the gate
  // too): H1 all round (23/12/2026; before H2, with H1 only on the south-east and south curtains).
  const OUTER_LEVEL={so2:1,so3:1,so4:1,so5:1,so6:1,so0:1},GATE_CURTAIN_LEVEL=1;
  // The outer towers are medium (T2: the deck that takes an engine) and armed in turn; the inner ring and
  // the Mastio keep their large towers.
  const OUTER_TOWER={size:1.7,r:.85},OUTER_WEAPON={so0:'mangonel',so1:'ballista',so2:'mangonel',so3:'ballista',so4:'mangonel',so5:'ballista',so6:'mangonel'};
  // Inner ring: 17 x 17 U = 289 U², a quarter of the outer ring's 1155 U².
  const INNER=[{id:'si0',x:92,y:112},{id:'si1',x:109,y:112},{id:'si2',x:109,y:129},{id:'si3',x:92,y:129}];
  const INNER_GATE={id:'sgi',x:100.5,y:112};
  const KEEP={id:'skeep',x:100.5,y:121.5};
  const TOWER_ARCHERS={so0:2,so1:3,so2:3,so3:3,so4:2,so5:1,so6:2};
  // Shelters: the people run into the inner ring (its four towers and the Mastio); the armory where
  // the levy takes its arms is in the NW inner tower, its door on the bailey (and in the keep).
  const TOWER_ROOMS={
    si0:['commonHall','armory','barracks'],si1:['commonHall','storage','barracks'],si2:['commonHall','granary','storage'],si3:['commonHall','storage','barracks']};
  const CASTLE_BOX={x0:78,x1:124,y0:98.5,y1:139};
  const CAMP={x:160,y:118};
  // The trebuchets stand beyond the reach of the towers' ballistas (they outrange a ballista on a level-3
  // deck: ConquerTrebuchets.RANGE) and within their own of the east towers and curtains: a bombardment
  // of attrition the walls cannot answer (23/12/2026; before at 21-23 U, inside the ballistas' reach).
  const TREBUCHETS=[{x:149,y:108},{x:150,y:118},{x:147,y:130}];
  const tower=(p,level=3,o={})=>({id:p.id,type:'tower',shape:'square',size:o.size||2.4,r:o.r||1.2,x:p.x,y:p.y,level,material:'stone',angle:0,
    functions:(TOWER_ROOMS[p.id]||['barracks','storage','barracks']).slice(),roofStyle:'battlement',baseStyle:'standard',topWeapon:o.topWeapon||'none',
    variantVersion:2,archerCount:TOWER_ARCHERS[p.id]||0,cutaway:true});
  const gate=(p)=>({id:p.id,type:'gate',x:p.x,y:p.y,w:2.4,h:1.6,level:2,material:'stone',angle:-Math.PI/2,functions:[],gateGroundIsPassage:true,doorOpen:1,cutaway:true});
  // A wall between two anchors, shortened by each anchor's half size along the run. The rings run
  // clockwise on screen, so the default exterior (left-hand normal) points inside: flip.
  function wall(id,from,to,level){
    const dx=to.x-from.x,dy=to.y-from.y,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,ra=from.cut,rb=to.cut;
    const a={x:from.x+ux*ra,y:from.y+uy*ra},b={x:to.x-ux*rb,y:to.y-uy*rb};
    return{id,type:'wall',a,b,aSnap:from.id,bSnap:to.id,width:.6,level,tier:Math.max(2,level),material:'stone',
      length:Math.hypot(b.x-a.x,b.y-a.y),skin:'standard',variantVersion:2,flip:true};
  }
  // Anchor half-size along an axis-aligned or diagonal run: large towers 1.2 (the outer T2 ones .85),
  // gates 1.2 across their width.
  const anchor=(p,cut=1.2)=>({...p,cut});
  function castle(){
    const out=[];
    for(const p of OUTER)out.push(tower(p,3,{...OUTER_TOWER,topWeapon:OUTER_WEAPON[p.id]}));
    for(const p of INNER)out.push(tower(p));
    out.push(gate(OUTER_GATE),gate(INNER_GATE));
    out.push({...tower(KEEP),size:3,r:1.5,isMastio:true,archerCount:0,functions:['commonHall','armory','storage']});
    // Outer curtains: NW tower -> gate -> NE tower, then round the ring.
    const cut=OUTER_TOWER.size/2,ring=[anchor(OUTER[0],cut),anchor(OUTER_GATE),...OUTER.slice(1).map(p=>anchor(p,cut)),anchor(OUTER[0],cut)];
    for(let i=0;i<ring.length-1;i++){
      const from=ring[i],to=ring[i+1],level=from.id===OUTER_GATE.id?OUTER_LEVEL.so0:OUTER_LEVEL[to.id]??1;
      out.push(wall('swo'+i,from,to,from.id===OUTER_GATE.id||to.id===OUTER_GATE.id?GATE_CURTAIN_LEVEL:level));
    }
    const inner=[anchor(INNER[0]),anchor(INNER_GATE),...INNER.slice(1).map(p=>anchor(p)),anchor(INNER[0])];
    for(let i=0;i<inner.length-1;i++)out.push(wall('swi'+i,inner[i],inner[i+1],3));
    return out;
  }
  // The castle street: from the road at the outer gate through the bailey and the inner gate to the
  // keep. Civilians cross gates only along roads (the grid search does not thread a gate passage).
  function castleRoads(){
    const P=[{x:100,y:98},{x:100,y:103},{x:100.5,y:107},{x:100.5,y:111},{x:100.5,y:114},{x:100.5,y:118}];
    return P.slice(1).map((b,i)=>({id:'siege-road-'+i,type:'road',a:{...P[i]},b:{...b},width:.62,appeal:1,parentRoadId:i?'siege-road-'+(i-1):null}));
  }
  // Wall ids by role (see castle(): swo0/swo1 flank the gate, swo2 NE, swo3 E, swo4 SE, swo5 S, swo6 SW, swo7 W).
  const WALLS={gateW:'swo0',gateE:'swo1',ne:'swo2',east:'swo3',southEast:'swo4',south:'swo5',southWest:'swo6',west:'swo7'};
  // ---------- the armies ----------
  const living=u=>!!u&&!u.defeated&&!(u.stats&&u.stats.hp<=0);
  function soldier(id,role,faction,x,y){
    const kind=role==='knight'?'knight':['archer','crossbowman','levyArcher'].includes(role)?'archer':'infantry';
    const u={id,kind,combatKind:kind,troopRole:role,lookId:id,x,y,target:null};
    if(faction)u.faction=faction;
    if(role==='crossbowman')u.profile='crossbow';
    if(role==='levySpear'||role==='levyArcher'){
      const look=window.ConquerCombatAppearance?.levyLook?.(role,id);
      if(look){u.wardrobeColors=look.colors;u.wardrobeOutfit=look.outfit}
    }
    if(role==='manAtArms'&&typeof manAtArmsKit==='function')u.manAtArmsKit=manAtArmsKit(id);
    if(role==='knight')u.equipment={helmet:'greathelm',shield:'kite',crest:typeof knightCrestKind==='function'?knightCrestKind(id):undefined};
    return u;
  }
  // 300 attackers in the column that enters at the east border (vanguard first).
  const ATTACKERS=Object.freeze([
    {key:'fanti',role:'infantry',n:100},{key:'leva',role:'levySpear',n:50},{key:'armigeri',role:'manAtArms',n:40},
    {key:'arcieri',role:'archer',n:50},{key:'balestrieri',role:'crossbowman',n:30},{key:'genieri',role:'infantry',n:20},
    {key:'cavalieri',role:'knight',n:10}]);
  // 60 defenders: 16 archers at the tower posts (archerCount) + 44 units.
  const GARRISON=Object.freeze([{key:'balestrieri',role:'crossbowman',n:12},{key:'arcieri',role:'archer',n:8},{key:'armigeri',role:'manAtArms',n:24}]);
  function attackers(){
    const out=[];let k=0;
    for(const g of ATTACKERS)for(let i=0;i<g.n;i++,k++){
      // Column of 10-wide ranks along the east road, from x 186 back to the border.
      const rank=Math.floor(k/10),file=k%10;
      const u=soldier('A-'+g.key+'-'+i,g.role,HOSTILE,186+rank*.55+(g.role==='knight'?.4:0),104+file*.62+(rank%2)*.3);
      u.siegeGroup=g.key;u.scripted=true;out.push(u);
    }
    return out;
  }
  function garrison(){
    const out=[];
    for(const g of GARRISON)for(let i=0;i<g.n;i++){
      // Mustered in the outer bailey, between the gate and the inner ring.
      const u=soldier('D-'+g.key+'-'+i,g.role,undefined,94+(i%12)*1.05,104.5+Math.floor(i/12)*.9+(g.role==='manAtArms'?2:g.role==='archer'?1:0));
      u.siegeGroup=g.key;out.push(u);
    }
    return out;
  }
  // ---------- build ----------
  let run=null;
  const say=text=>{if(typeof status==='function')status(text);console.info('[ASSEDIO] '+text)};
  function inBox(p,b=CASTLE_BOX){return p&&p.x>=b.x0&&p.x<=b.x1&&p.y>=b.y0&&p.y<=b.y1}
  function build(){
    if(!State.village?.founded)throw Error('Serve il villaggio di Portoreale (layout TEST)');
    State.clock.speed=0;State.clock.day=Math.floor(State.clock.day)+.33;
    State.daylightOverride='day';State.seasonOverride='summer';State.weatherOverride='sun';
    State.fire=null;
    // Old castle, its yard and the road through it give way to the new castle.
    const oldCastle=s=>['tower','gate','wall'].includes(s.type)||s.type==='training'||s.siegeTestBay||s.type==='eventVenue'&&s.siegeScenario;
    const throughCastle=s=>s.type==='road'&&s.a&&s.b&&(inBox(s.a)||inBox(s.b));
    State.structures=State.structures.filter(s=>!oldCastle(s)&&!throughCastle(s));
    State.structures.push(...castle(),...castleRoads());
    ConquerSiege.restore(null);
    for(const s of State.structures)if(['tower','gate'].includes(s.type))ConquerSiege.sanitizeRooms?.(s);
    ConquerSiege.syncAutoMastio?.();
    window.ConquerTrebuchets?.clear?.();
    const prior=State.combat||{};
    // Civilians may only walk where the lord allows (20 U round the well): the village, the castle and
    // the way between are painted «allowed», as a player would, so the people can reach the halls and the armory.
    const strokes=[];
    for(let x=60;x<=140;x+=6)for(let y=50;y<=CASTLE_BOX.y1;y+=6)strokes.push({x,y,r:5,mode:'allow'});
    ConquerCombat.restore({version:2,units:garrison(),enemy:attackers(),zones:false,strokes,storms:[],
      recallMode:'off',wolvesSpawnedFor:prior.wolvesSpawnedFor||null});
    // A study scene: fog of war off (the DEV switch, so it stays off across reloads), the army
    // and its camp visible from the start.
    if(ConquerCombat.uiState?.().fog)document.getElementById('devCombatFog')?.click();
    for(const u of ConquerCombat.units().concat(ConquerCombat.enemy()))ConquerCombatRules.ensure(u,u.combatKind||u.kind);
    const threats=ConquerCombat.threatState();if(threats)threats.lastDay=1e9;   // no random waves
    if(typeof syncCompletedTowerWallColliders==='function')syncCompletedTowerWallColliders(true);
    ConquerWallWalk?.invalidate?.();invalidateNavigation();invalidateSceneCache();window.ConquerWorld3D?.invalidate?.();
    ConquerCombat.invalidateRoutes?.();ConquerCombat.invalidateArchers?.();
    window.ConquerCircle?.invalidate?.('ASSEDIO castle');window.ConquerCircle?.updateControl?.(true);
    frame('wide');
    run={t:0,phase:'march',log:[],camp:null,storms:{},nextMuster:0,enlisted:0,arrivedAt:null,gateClosed:false,
      startHouses:State.structures.filter(s=>s.type==='house').length};
    marchOrders();
    if(typeof saveLocal==='function')try{saveLocal()}catch{}
    draw();
    return summary();
  }
  // March: every attacker walks a straight leg (open field) to his slot round the camp site.
  function campSlot(u,i){
    const g=u.siegeGroup,shooter=['arcieri','balestrieri'].includes(g),reserve=['armigeri','cavalieri'].includes(g);
    // Ranks facing west: shooters in front, foot in the middle, reserve at the back by the tents.
    const col=i%15,rank=Math.floor(i/15),base=shooter?CAMP.x-12:reserve?CAMP.x+9:CAMP.x-7;
    return{x:base+rank*.7*(reserve?1:-1)+(g==='cavalieri'?2:0),y:CAMP.y-10+col*1.4+(rank%2)*.35};
  }
  function groupIndex(list){const by={},out=new Map();for(const u of list){by[u.siegeGroup]=(by[u.siegeGroup]||0);out.set(u,by[u.siegeGroup]++)}return out}
  function shooterGroup(u){return u.siegeGroup==='arcieri'||u.siegeGroup==='balestrieri'}
  function walkTo(u,to){u.legs=[{kind:'ground',points:[{x:u.x,y:u.y,z:0},{x:to.x,y:to.y,z:0}]}];u.target=null;u.path=null}
  function marchOrders(){
    const E=ConquerCombat.enemy(),idx=groupIndex(E);
    // Slots by group, offset so the groups do not share ranks.
    const offsets={fanti:0,leva:100,genieri:150,armigeri:0,cavalieri:60,arcieri:0,balestrieri:50};
    for(const u of E){const slot=campSlot(u,(offsets[u.siegeGroup]||0)+idx.get(u));u.campSlot=slot;walkTo(u,slot)}
    say('Un esercito di 300 uomini ha passato il confine a est e marcia sul castello');
  }
  // ---------- the director ----------
  function aliveEnemies(){return ConquerCombat.enemy().filter(e=>living(e)&&!e.routing)}
  function log(event,extra={}){run.log.push({t:+run.t.toFixed(1),event,...extra})}
  function tick(dt){
    if(!run||!Number.isFinite(dt)||dt<=0)return;
    run.t+=dt;const t=run.t;
    // The sentries see the column: red alarm (shelters for the people, armory for the men).
    if(!run.alarm&&t>=2){
      run.alarm=true;
      const ok=ConquerCombat.setAlarmMode('hall');log('alarm',{ok});
      say('Campane a martello: la popolazione corre nel castello, gli uomini all\'armeria');
    }
    // Muster: recruits who reached the armory take up arms and go to the walls.
    if(run.alarm&&t>=run.nextMuster){
      run.nextMuster=t+2;
      const levy=ConquerCombat.musterRecruits?.()||[];
      if(levy.length){run.enlisted+=levy.length;postLevy(levy);log('muster',{n:levy.length,total:run.enlisted})}
    }
    // The fall back to the inner ring (ConquerCombat fallbackThink) and the inner gate.
    const falling=ConquerCombat.units().filter(u=>living(u)&&u.retreatGate===INNER_GATE.id).length;
    if(falling&&!run.retreatAt){run.retreatAt=t;log('retreat',{n:falling});say('La guarnigione ripiega nella cerchia interna')}
    const innerDoor=State.structures.find(s=>s.id===INNER_GATE.id),innerShut=!!innerDoor&&ConquerSiege.gateClosed?.(innerDoor);
    if(innerShut&&!run.innerClosedAt){run.innerClosedAt=t;log('innerClosed',{inside:ConquerCombat.units().filter(u=>living(u)&&window.ConquerCircle?.getSnapshot?.()?.sectorAt?.(u)==='circle-2').length});say('La porta della cerchia interna viene sbarrata')}
    if(run.phase==='march'){
      const E=aliveEnemies(),moving=E.filter(e=>e.legs?.length).length;
      // Close the gate when the column is near or the people are in (or at the latest after 75 s).
      if(!run.gateClosed&&(t>=75||E.some(e=>e.x<150)))closeOuterGate();
      if(moving<=E.length*.1||t>=110){pitchCamp();run.phase='camp';run.campAt=t;log('camp')}
      return;
    }
    if(run.phase==='camp'){
      const since=t-run.campAt;
      if(!run.gateClosed)closeOuterGate();
      if(since>=8&&!run.trebuchets){run.trebuchets=buildTrebuchets();log('trebuchets',{n:run.trebuchets})}
      if(since>=14&&run.camp?.camp.works<1)campWorks(1);
      if(since>=28&&run.camp?.camp.works<2)campWorks(2);
      // The bombardment: with a shot every 20 s (ConquerTrebuchets.RELOAD_S) ~7-8 stones each.
      if(since>=BOMBARD_S){assault();run.phase='assault';run.assaultAt=t;log('assault')}
      return;
    }
    if(run.phase==='assault'){
      const gateDoor=State.structures.find(s=>s.id===OUTER_GATE.id);
      const broken=gateDoor&&ConquerSiege.gateBreached?.(gateDoor);
      const sectors=window.ConquerCircle?.getSnapshot?.()?.compartments||[];
      const outer=sectors.find(c=>!c.mastio&&c.depth===1),fallen=outer&&['invaded','compromised','captured'].includes(outer.state);
      if(!run.reserveSent&&(broken||fallen||t-run.assaultAt>=150)){
        run.reserveSent=true;releaseAll();log('reserve',{broken:!!broken,fallen:!!fallen});
        say(broken?'La porta esterna è sfondata: la riserva carica attraverso la breccia':fallen?'La cerchia esterna cede: la riserva entra nel castello':'L\'assalto ristagna: anche la riserva va all\'attacco');
      }
      if(fallen&&!run.innerRam){
        const g=State.structures.find(s=>s.id===INNER_GATE.id);
        if(g&&!ConquerSiege.gateBreached?.(g)){
          const ram=storm('ram',g.id);run.innerRam=ram?.id||'refused';
          if(ram)assign(ram,nearest(aliveEnemies().filter(e=>!shooterGroup(e)&&!e.wall&&!e.climbing&&!e.assault),g,12));
          log('innerRam',{ok:!!ram});say('Gli assalitori portano l\'ariete contro la porta della cerchia interna');
        }
      }
      if(!run.ended){
        const left=aliveEnemies().length,defenders=ConquerCombat.units().filter(u=>living(u)&&!u.routing).length,keep=ConquerCombat.inKeep().length;
        if(keep||!left||!defenders){run.ended=true;log('end',summary());say(keep?'Gli assalitori sono entrati nel mastio: il castello è caduto':!left?'L\'assedio è respinto':'La guarnigione è annientata')}
      }
    }
  }
  function closeOuterGate(){
    run.gateClosed=true;
    ConquerSiege.setGateClosed(OUTER_GATE.id,true);
    window.ConquerCircle?.invalidate?.('ASSEDIO gate closed');
    log('gateClosed');say('La porta esterna viene sbarrata');
  }
  // Shooters (arcieri, balestrieri, archers of the levy) take the towers first: the engine's
  // tower posts already run roof deck → bartizans → arrow slits, highest floor first. The outer
  // towers nearest the enemy fill first, then the inner ring, then the keep. Who is left over goes
  // onto the walls. A man in a tower becomes one of its stationed archers (tower.archerCount):
  // he leaves the field roster, as the archers the towers start with (PO 22/12/2026).
  const ENEMY_FROM={x:186,y:118},BOMBARD_S=160;
  function manTowers(shooters){
    const SG=window.ConquerSiege;if(!SG)return{left:shooters.slice(),placed:0,by:{}};
    const tower=id=>State.structures.find(s=>s.id===id&&s.type==='tower');
    const byThreat=ids=>ids.map(tower).filter(Boolean).sort((a,b)=>Math.hypot(a.x-ENEMY_FROM.x,a.y-ENEMY_FROM.y)-Math.hypot(b.x-ENEMY_FROM.x,b.y-ENEMY_FROM.y));
    const order=[...byThreat(OUTER.map(p=>p.id)),...byThreat(INNER.map(p=>p.id)),tower(KEEP.id)].filter(Boolean);
    const left=shooters.slice(),placed=[],by={};
    for(const t of order){
      let free=SG.archerSlots(t).length-SG.stationedArchers(t);
      while(free-->0&&left.length){placed.push(left.shift());t.archerCount=SG.stationedArchers(t)+1;by[t.id]=(by[t.id]||0)+1}
    }
    const roster=ConquerCombat.units();
    for(const u of placed){const i=roster.indexOf(u);if(i>=0)roster.splice(i,1)}
    if(placed.length){ConquerCombat.invalidateArchers?.();window.ConquerCircle?.invalidate?.('ASSEDIO towers manned')}
    return{left,placed:placed.length,by};
  }
  // Foot soldiers on the walls, spread over the threatened curtains in turn (no reserve in the bailey).
  const FOOT_WALLS=[[WALLS.east,.3],[WALLS.southEast,.3],[WALLS.ne,.5],[WALLS.south,.6],[WALLS.east,.7],[WALLS.southEast,.7],[WALLS.gateE,.5],[WALLS.gateW,.5]];
  const SHOOT_WALLS=[[WALLS.east,.5],[WALLS.ne,.3],[WALLS.southEast,.5],[WALLS.gateE,.3]];
  function postOnWalls(units,plan){
    if(!units.length)return 0;
    const per=Math.ceil(units.length/plan.length);let ok=0;
    plan.forEach(([wallId,t],k)=>{const group=units.slice(k*per,(k+1)*per);if(group.length)ok+=ConquerCombat.issueWallOrder(group,{wallId,t})||0});
    return ok;
  }
  // The levy: bows to the towers' free posts (then the east walls), spears onto the walls.
  function postLevy(list){
    // After the fall back the outer walls are lost: late recruits stay in the inner ring (the armory is there).
    if(run?.retreatAt)return;
    const spears=list.filter(u=>u.troopRole==='levySpear'),bows=list.filter(u=>u.troopRole==='levyArcher');
    const towers=manTowers(bows);
    if(towers.placed)log('levyTowers',{placed:towers.placed,by:towers.by});
    postOnWalls(towers.left,SHOOT_WALLS);
    postOnWalls(spears,FOOT_WALLS.slice(0,4));
  }
  function postGarrison(){
    const U=ConquerCombat.units(),by=k=>U.filter(u=>u.siegeGroup===k);
    // Crossbows first (the slits suit them best), then the bows.
    const towers=manTowers([...by('balestrieri'),...by('arcieri')]);
    run.towersManned=towers;
    const shooters=postOnWalls(towers.left,SHOOT_WALLS),foot=postOnWalls(by('armigeri'),FOOT_WALLS);
    return{towers:towers.placed,byTower:towers.by,shootersOnWalls:shooters,footOnWalls:foot};
  }
  function pitchCamp(){
    const E3=window.ConquerEvents3D;if(!E3)return;
    const s=E3.make('armyCamp',{leaders:3,squads:18,seed:State.seed||1});
    Object.assign(s,{id:'siege-camp',x:CAMP.x+6,y:CAMP.y,angle:Math.PI/2,siegeScenario:true});
    E3.fitCamp(s);State.structures.push(s);run.camp=s;
    invalidateNavigation();invalidateSceneCache();window.ConquerWorld3D?.invalidate?.();
    say('Gli invasori fondano il campo a '+Math.round(CAMP.x-121)+' U dalle mura');
  }
  function campWorks(level){
    if(!run.camp)return;run.camp.camp.works=level;window.ConquerEvents3D?.fitCamp?.(run.camp);
    invalidateNavigation();invalidateSceneCache();window.ConquerWorld3D?.invalidate?.();
    say(level>=2?'Il campo è cinto da una palizzata':'Il campo si chiude in uno steccato');
  }
  function buildTrebuchets(){
    const T=window.ConquerTrebuchets;if(!T)return 0;
    let n=0;for(const p of TREBUCHETS)if(T.add(p)?.ok)n++;
    say(n+' trabucchi montati: inizia il bombardamento delle mura');
    return n;
  }
  function nearest(list,p,n){return list.slice().sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).slice(0,n)}
  // addStorm / addRamStorm hand every hostile outside to the new storm: the director takes them
  // back at once (storm()) and then gives the storm its own men (assign()).
  function assign(storm,men){
    for(const e of men){e.assault=storm.id;e.scripted=false;e.legs=null;e.nextThink=0;e.cameDown=false}
  }
  function storm(kind,wallId,t){
    const before=new Map(ConquerCombat.enemy().map(e=>[e,e.assault||null]));
    const s=kind==='ram'?ConquerCombat.addRamStorm(State.structures.find(x=>x.id===wallId),'covered'):ConquerCombat.addStorm(kind,{wallId,t});
    for(const [e,a] of before)e.assault=a;
    if(!s){log('stormRefused',{kind,wallId});return null}
    return s;
  }
  function assault(){
    const E=aliveEnemies(),pick=(groups,n,p)=>nearest(E.filter(e=>groups.includes(e.siegeGroup)&&!e.assault),p,n);
    const plans=[
      {kind:'ram',wallId:OUTER_GATE.id,groups:['genieri','fanti'],n:14},
      {kind:'tower',wallId:WALLS.east,t:.5,groups:['fanti','armigeri'],n:45},
      {kind:'tower',wallId:WALLS.ne,t:.45,groups:['fanti','armigeri'],n:40},
      {kind:'ladder',wallId:WALLS.southEast,t:.35,groups:['leva','fanti'],n:30},
      {kind:'ladder',wallId:WALLS.southEast,t:.75,groups:['leva','fanti'],n:30},
      {kind:'ladder',wallId:WALLS.south,t:.4,groups:['leva','fanti','genieri'],n:30}];
    const made=[];
    for(const p of plans){
      const s=storm(p.kind,p.wallId,p.t);if(!s)continue;
      const anchor=s.foot||s.origin,men=pick(p.groups,p.n,anchor);assign(s,men);
      made.push({kind:p.kind,wallId:p.wallId,id:s.id,men:men.length});
    }
    run.storms=made;log('storms',{made:made.map(m=>m.kind+'@'+m.wallId+':'+m.men)});
    // Cease fire: the stones would now fall on the attackers at the walls.
    const T=window.ConquerTrebuchets;if(T)for(const t of T.list())T.remove(t.id);
    // Bows and crossbows: a firing line 12 U off the east curtains, in front of the towers.
    const shooters=E.filter(shooterGroup);
    shooters.forEach((u,i)=>{const row=Math.floor(i/20),col=i%20;walkTo(u,{x:134+row*1.2,y:101+col*1.6})});
    say('Assalto: i trabucchi tacciono; ariete alla porta, due torri d\'assedio, tre scale; arcieri e balestrieri tirano sulle mura');
  }
  function releaseAll(){for(const e of ConquerCombat.enemy())if(living(e)&&!shooterGroup(e)){e.scripted=false;e.nextThink=0}}
  // Camera frames for the study: 'wide' between the castle and the camp site, 'castle' close on
  // both rings (the QA runner takes one shot of each at every checkpoint).
  const FRAMES={wide:{x:128,y:116,scale:.9},castle:{x:101,y:118,scale:1.9}};
  function frame(name='wide'){
    const f=FRAMES[name]||FRAMES.wide,rect=wrap.getBoundingClientRect();State.view.scale=f.scale;
    for(let i=0;i<4;i++){const p=w2s({x:f.x,y:f.y},0);State.view.x+=rect.width/2-p.x;State.view.y+=rect.height/2-p.y}
    if(typeof draw==='function')draw();
    return name;
  }
  function summary(){
    const C=window.ConquerCombat,alive=a=>a.filter(u=>living(u)).length;
    const towers=State.structures.filter(s=>s.type==='tower');
    return{phase:run?.phase||null,t:run?+run.t.toFixed(1):0,attackers:alive(C.enemy()),defenders:alive(C.units()),
      towerArchers:towers.reduce((n,s)=>n+(ConquerSiege.stationedArchers?.(s)||0),0),levy:run?.enlisted||0,
      sectors:window.ConquerCircle?.getSnapshot?.()?.compartments?.map(c=>({id:c.id,depth:c.depth,mastio:!!c.mastio,state:c.state}))||[],
      shelters:ConquerSiege.shelters?.().length||0,armories:ConquerSiege.armories?.().length||0,
      storms:(State.combat?.storms||[]).map(s=>({kind:s.kind,done:!!s.done})),
      trebuchets:(window.ConquerTrebuchets?.list?.()||[]).map(t=>({shots:t.shots,crew:t.crew})),
      doors:State.structures.filter(s=>s.type==='gate').map(g=>({id:g.id,stage:ConquerSiege.doorStage(g),closed:ConquerSiege.gateClosed(g)})),
      inKeep:C.inKeep().length};
  }
  // ---------- start ----------
  function start(){
    const result=build();
    say('ASSEDIO · 300 invasori contro 60 difensori e la leva di Portoreale');
    const posted=postGarrison();log('garrison',posted);
    const one=document.querySelector('[data-speed="1"]');if(one)one.click();else State.clock.speed=1;
    return result;
  }
  // DEV menu: the scenario needs the Portoreale village, a saved layout: load it, then build on the reload.
  function load(){
    sessionStorage.setItem(PENDING_KEY,'ASSEDIO');
    if(typeof loadLayout==='function')return loadLayout('TEST');
    sessionStorage.removeItem(PENDING_KEY);throw Error('loadLayout non disponibile');
  }
  function resumePending(){
    if(sessionStorage.getItem(PENDING_KEY)!=='ASSEDIO')return;
    const began=performance.now();
    const ready=()=>typeof draw==='function'&&window.ConquerCombat&&window.ConquerSiege&&window.ConquerCircle?.getStatus?.().ready&&
      State.village?.founded&&State.structures.length>50;
    const poll=()=>{
      if(ready()){sessionStorage.removeItem(PENDING_KEY);try{start()}catch(e){console.error(e);say('ASSEDIO: '+e.message)}return}
      if(performance.now()-began>60000){sessionStorage.removeItem(PENDING_KEY);say('ASSEDIO: il layout TEST non si è caricato');return}
      setTimeout(poll,250);
    };
    setTimeout(poll,250);
  }
  window.ConquerSiegeScenario={OUTER,INNER,OUTER_GATE,INNER_GATE,KEEP,WALLS,ATTACKERS,GARRISON,castle,build,start,load,tick,summary,frame,
    state:()=>run,log:()=>run?.log.slice()||[]};
  if(document.readyState==='complete')resumePending();else window.addEventListener('load',resumePending);
})();
