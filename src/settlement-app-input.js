'use strict';
// Pointer/canvas interactions and build tool controls. Extracted verbatim from settlement-app.js.
// Shift + middle mouse (mouse 3) drag = free camera rotation around the screen centre; adding Ctrl snaps to 15°.
// Plain middle/right drag still pans.
let orbit=null,orbitFrame=0,orbitPending=null;
const ORBIT_PX_PER_TURN=160;   // horizontal pixels per 90°
function flushCameraOrbit(){
  orbitFrame=0;if(!orbit||!orbitPending)return;
  const {clientX,snap}=orbitPending;orbitPending=null;
  setCameraRotation(orbit.start+(clientX-orbit.x)/ORBIT_PX_PER_TURN,{pivot:orbit.pivot,anchor:orbit.anchor,snap});
  status('View rotation: '+cameraRotationDegrees()+'°'+(snap?' (15° snap)':' · +Ctrl = 15° steps'));
}
// Wheel, pan and orbit input waiting for its animation frame, applied now (simulationFrame calls
// this before drawing, so a camera move is drawn in the frame it arrives in, once).
function flushCameraInput(){
  if(zoomFrame){cancelAnimationFrame(zoomFrame);flushWheelZoom()}
  if(panFrame){cancelAnimationFrame(panFrame);flushCanvasPan()}
  if(orbitFrame){cancelAnimationFrame(orbitFrame);flushCameraOrbit()}
}
function finishCameraOrbit(){
  if(!orbit)return;
  if(orbitPending){if(orbitFrame)cancelAnimationFrame(orbitFrame);flushCameraOrbit()}
  orbit=null;scheduleLocalSave(500);
}
canvas.addEventListener('pointerdown',e=>{
  if(e.button===1&&e.shiftKey){
    e.preventDefault();
    const pivot=visibleCanvasCenter();
    orbit={x:e.clientX,start:State.view.rotation||0,pivot,anchor:s2w(pivot.x,pivot.y)};
    canvas.setPointerCapture(e.pointerId);
    return
  }
  if(e.button===1||e.button===2){
    pan={x:e.clientX,y:e.clientY,vx:State.view.x,vy:State.view.y};
    sceneCachePanPreview=true;
    canvas.setPointerCapture(e.pointerId);
    return
  }
  const sp=pointerScreen(e),p=s2w(sp.x,sp.y);
  if(State.tool.kind==='select'){
    const sign=window.ConquerRoadSignTests?.hit?.(sp);
    if(sign){window.ConquerRoadSignTests.open(sign);return}
    selectStructure(structureAtScreen(sp)||structureAt(p));return
  }
  if(State.tool.kind==='delete'){const hit=structureAtScreen(sp)||structureAt(p);if(hit)deleteStructure(hit.id);return}

  // Once the centre is fixed, the second click only defines orientation.
  // It may be anywhere on screen; only the building centre must lie in the build area.
  if(State.draft?.mode==='orient'&&orientedToolSpec()){
    commitOrientedPlacement(State.draft.center,orientedDraftAngle(p));return
  }

  // A pier snaps to the coast (its deck may hang over the sea outside the whitezone).
  if(State.tool.kind==='pier'){
    const preview=makePlacementPreview({x:p.x,y:p.y},0);
    if(commitOrientedPlacement({x:preview.x,y:preview.y},preview.angle))status('Pier placed on the coast — choose next position');
    draw();return
  }
  if(State.tool.kind==='quay'){
    // Magnet: another quay's end (carry it on) or face (a T).
    const m=window.ConquerQuay.snapQuay(p),q=m?.point||{x:snapGrid(p.x),y:snapGrid(p.y)};
    if(!State.draft?.a){State.draft={a:q,aSnap:m?.quayId||null,preview:null};status(m?'⚓ Banchina agganciata — clicca il punto B':'Banchina: punto A fissato — clicca il punto B');draw();return}
    const quay={id:uid(),...window.ConquerQuay.make(State.draft.a,q),aSnap:State.draft.aSnap||null,bSnap:m?.quayId||null};
    if(addStructure(quay)){State.draft=null;status('Banchina costruita — scegli il prossimo punto A')}
    draw();return
  }
  if(State.tool.kind==='slopeway'){
    // Ramp / stairway: bank A on one plateau, bank B on the other (settlement-slopeways.js).
    const W=window.ConquerSlopeways,q={x:snapGrid(p.x),y:snapGrid(p.y)};
    if(!State.draft?.a){State.draft={a:q,preview:null};status(W.SPEC[State.tool.slopeway].label+': attacco A fissato — clicca l’altro pianoro');draw();return}
    const way={id:uid(),masonryMaterial:State.buildMasonryMaterial,...W.make(State.tool.slopeway,State.draft.a,q)};
    if(addStructure(way)){State.draft=null;status(W.SPEC[way.type].label+' in costruzione · dislivello '+Math.abs(way.zb-way.za).toFixed(1)+'U — scegli il prossimo attacco')}
    draw();return
  }
  if(!inBuild(p)){status('Build only inside the central 100×100U area');return}
  if(State.tool.kind==='terraform'){
    if(State.tool.mode==='forest'){
      const ghost=window.ConquerForestry?.preview(p,State.tool);
      State.draft={mode:'terraform',preview:ghost};
      if(!ghost?.ok){status('Rimozione foresta bloccata: '+(ghost?.reason||'terreno non valido'));draw();return}
      const job=window.ConquerForestry?.start(ghost);
      if(job?.ok){
        State.draft=null;
        const doneNow=job.job?.construction?.completedDay!=null;   // Fast build DEV: cleared at once
        status(doneNow?'Fast build DEV: foresta rimossa · +'+ghost.wood+' legname':
          'Job L1 avviato · +'+ghost.wood+' legname a completamento · '+ghost.workRequired+' giornate lavoro');
      }else status('Rimozione foresta bloccata: '+(job?.reason||'job non disponibile'));
      draw();return;
    }
    const ghost=window.ConquerTerraforming?.preview(p,State.tool);
    if(!ghost?.ok){status('Terraforming blocked: '+(ghost?.reason||'invalid terrain'));State.draft={mode:'terraform',preview:ghost};draw();return}
    if(window.ConquerTerraforming.commit(ghost)){
      clearReliefBandCache();
      if(typeof clearForestLayoutCache==='function')clearForestLayoutCache();
      if(typeof terrainMarkLayoutCache!=='undefined')terrainMarkLayoutCache=null;
      if(typeof springFlowerLayoutCache!=='undefined')springFlowerLayoutCache=null;
      markDirty(true,'all');
      State.draft=null;
      status((ghost.mode==='flat'?'Flat':ghost.mode==='walled'?'Walled terrace':'Sloped')+' applied · H '+ghost.targetZ.toFixed(0));
      draw();
    }
    return;
  }
  if(State.tool.kind==='leanTo'){
    const r=window.ConquerLeanTo?.atPoint(p);
    if(!r?.ok){status('Lean-to blocked: '+(r?.reason||'no wall'));return}
    if(addStructure(r.structure))status('Lean-to placed against the wall · choose its room in the panel');
    return;
  }
  if(State.tool.kind==='civicAnnex'){
    const parent=State.structures.find(x=>x.id===State.tool.parentId);
    if(!parent){status('Parent building no longer exists');setTool({kind:'select',label:'Select'});return}
    const q={x:snapGrid(p.x),y:snapGrid(p.y)};
    const annex=makeCivicAnnex(parent,State.tool.annexType,q.x,q.y);
    if(annex&&addStructure(annex))setTool({kind:'select',label:'Annex placed · select'});
    return;
  }
  if(State.tool.kind==='tower'){
    const snap=towerPlacementSnap(p),q=snap.point;
    // A round footprint is independent of orientation; its door still needs
    // a user-selected facing even when the centre snaps to a wall/subtower.
    // Against a quay the tower's inner side (door) is forced towards the quay, even when round.
    const lockedAngle=snap.quayId?snap.angle:State.tool.shape==='round'?null:(snap.parentTowerId||snap.wallId)?snap.angle:null;
    const angle=Number.isFinite(lockedAngle)?lockedAngle:0;
    State.draft={
      mode:'orient',center:q,angle,lockedAngle,
      wallSnapId:snap.wallId||null,
      wallSnapEnd:snap.wallEnd||null,
      wallSeat:Number.isFinite(snap.wallSeat)?snap.wallSeat:null,
      parentTowerId:snap.parentTowerId||null,
      subtowerSocket:snap.subtowerSocket||null,
      subtowerAngle:Number.isFinite(snap.subtowerAngle)?snap.subtowerAngle:null,
      quaySnap:snap.quayId||null,
      preview:{...makePlacementPreview(q,angle),...(snap.quayId?{quaySnap:snap.quayId,angle}:{})}
    };
    status(snap.parentTowerId?'Subtower magnetized — click to confirm':snap.wallId?'Tower magnetized to wall endpoint — click to confirm':'Position fixed — move cursor to rotate, click to confirm');
    draw();return
  }
  if(State.tool.kind==='gate'){
    const road=gateRoadSnap(p),q=road?road.point:{x:snapGrid(p.x),y:snapGrid(p.y)},angle=road?road.axis:0;
    State.draft={mode:'orient',center:q,angle,roadAxis:road?road.axis:null,preview:makePlacementPreview(q,angle)};
    status(road?'Gate magnetized to the road — move cursor to choose the outer front, click to confirm':'Gate position fixed — move cursor to rotate, click to confirm');draw();return
  }
  if(State.tool.kind==='civic'||State.tool.kind==='industry'||State.tool.kind==='event'){
    // Two-click oriented placement shared by all point buildings:
    // first click fixes the centre, pointer movement rotates the ghost,
    // second click commits the final angle.
    const q={x:snapGrid(p.x),y:snapGrid(p.y)};
    State.draft={mode:'orient',center:q,angle:0,preview:makePlacementPreview(q,0)};
    status(structureLabel(State.draft.preview)+' position fixed — move cursor to rotate, click to confirm');draw();return
  }
  if(State.tool.kind==='well'){
    const founding=!State.village.founded;
    if(founding&&State.structures.some(s=>s.type==='well')){status('Name the village before building another well');return}
    const q={x:snapGrid(p.x),y:snapGrid(p.y)},well={id:uid(),type:'well',masonryMaterial:State.buildMasonryMaterial,x:q.x,y:q.y};
    // Only the first well founds the village; later wells are expansion centres.
    if(addStructure(well)){
      if(founding)openVillageModal(well);
      else status('Well built · '+(wellMainRoads(well).length?'main road linked to the founding well':'no main road route found'));
    }
    return
  }
  if(State.tool.kind==='crossing'){
    const moat=['dry','water'].includes(State.tool.crossing);
    const magnet=moat?window.ConquerCrossings?.snapMoatEndpoint(p,sp):null;
    const q=magnet?.point||{x:snapGrid(p.x),y:snapGrid(p.y)};
    if(!State.draft){
      State.draft={a:{...q},aSnap:magnet?.structureId||null,
        aGroundZ:magnet?.groundZ??terrainElevation(q),preview:null};
      status(magnet?'⛓ Moat magnet A — choose next endpoint':'Crossing: bank A fixed — click bank B');
      draw();
    }else{
      const a=State.draft.a,b={...q};
      if(moat&&dist(a,b)<.20){
        State.draft=null;
        State.tool.moatHover=null;
        status('Moat chain stopped — click anywhere to start another');
        draw();return;
      }
      const crossing={id:uid(),type:moat?'moat':'bridge',masonryMaterial:State.buildMasonryMaterial,
        variant:State.tool.crossing,a:{...a},b,width:State.tool.width};
      if(moat){
        crossing.aSnap=State.draft.aSnap||null;
        crossing.bSnap=magnet?.structureId||null;
      }
      if(window.ConquerCrossings?.add(crossing)){
        if(moat){
          // The next segment begins exactly where the previous one ended.
          // Escape / clicking the current origin stops the chain.
          State.draft={a:{...crossing.b},aSnap:crossing.id,
            aGroundZ:crossing.groundZ,preview:null};
          State.tool.moatHover=null;
          status(magnet?'⛓ Moats connected — choose next endpoint (Esc to finish)':
            '⛓ Moat continued — choose next endpoint (Esc to finish)');
        }else{
          State.draft=null;
          status('Bridge placed — choose next bank A');
        }
        draw();
      }
    }
    return;
  }
  if(State.tool.kind==='linear'){
    const mainRoad=State.tool.linear==='road',snapFn=mainRoad?mainRoadSnapAnchor:snapAnchor;
    if(!State.draft){
      const s=snapFn(p);
      State.draft={a:s.point,aSnap:s.structureId||null,aGatePort:s.gatePort||null,preview:null,previewSegments:null};
      status(s.gatePort?'Main road: starts at the gate — choose point B':s.bridgeEnd?'Main road: starts at the bridge — choose point B':s.roadSnap?'Main road: starts on the road — choose point B':mainRoad?'Main road: point A set — choose point B':'Point A set — choose point B');
      draw();
    }else{
      const e2=snapFn(p),spec=currentLinearSpec();
      if(mainRoad&&(State.draft.aGatePort||e2.gatePort)){
        // A gate mouth is reached exactly: a free leg, then a straight approach into the passage.
        const legs=manualRoadLegs(State.draft.a,e2.point,State.draft.aGatePort,e2.gatePort);
        const bad=legs.find(l=>dist(l.a,l.b)<spec.min-.001||dist(l.a,l.b)>spec.max+.001);
        // A leg across a wall opens a gate in it (ROAD-WALL-GATE): only other obstacles block it.
        const blocked=legs.map(l=>{const r={type:'road',manualMain:true,width:spec.width,...l},plan=roadWallGatePlan(r);
          return plan.blocked?{ok:false,reason:plan.blocked}:window.ConquerPlacement?.check(r,{ignoreIds:plan.ignoreIds})}).find(v=>v&&!v.ok);
        if(bad)status('Road to the gate: each leg must be '+spec.min+'–'+spec.max+'U');
        else if(blocked)status('Road blocked: '+blocked.reason);
        else{const opened=addMainRoadThroughWalls(legs,spec.width);
          if(opened!==false){State.draft=null;status('Main road joined to the gate'+roadWallGateNote(opened)+' — choose next segment')}}
      }else if(mainRoad){
        const n=normalizeLinear(State.draft.a,e2.point,spec,false);
        if(n&&n.length>=spec.min-.001){
          const opened=addMainRoadThroughWalls([{a:n.a,b:n.b}],spec.width);
          if(opened!==false){
            State.draft=null;
            status((e2.bridgeEnd?'Main road joined to the bridge':e2.roadSnap?'Main road joined to the road':'Main road added')+roadWallGateNote(opened)+' — choose next segment');
          }
        }else status('Segment too short');
      }else{
        // A magnet (tower, gate or a free wall end) is reached exactly; along a quay the wall
        // follows the quay edge straight, whatever its angle.
        const route=window.ConquerQuay?.wallRoute(State.draft.a,e2.point,State.draft.aSnap,e2.structureId,spec)||
          normalizeStructuralLinearRoute(State.draft.a,e2.point,spec,!!(e2.structureId||e2.endpoint));
        if(route&&route.segments.length&&route.segments.every(seg=>seg.length>=.24)){
          const legs=route.segments.length;
          const done=commitStructuralLinearRoute(route,e2.structureId||null,spec);
          if(done){
            State.draft=null;
            const gates=done.gates?' · '+(done.gates===1?'gate':done.gates+' gates')+' on the main road':'';
            status((legs===2?State.tool.label+' added · two straight legs':State.tool.label+' ready for next segment')+gates);
          }
        }else status(e2.structureId||e2.endpoint?'Magnet out of reach':'Segment too short');
      }
    }
  }
});
let panFrame=0,panPending=null;
function flushCanvasPan(){
  panFrame=0;
  if(!pan||!panPending)return;
  const {clientX,clientY}=panPending;
  panPending=null;
  State.view.x=pan.vx+clientX-pan.x;
  State.view.y=pan.vy+clientY-pan.y;
  cameraChanged();
}
canvas.addEventListener('pointermove',e=>{
  if(orbit){
    window.ConquerLOD?.noteCameraInput?.();
    orbitPending={clientX:e.clientX,snap:e.ctrlKey};
    if(!orbitFrame)orbitFrame=requestAnimationFrame(flushCameraOrbit);
    return
  }
  if(pan){
    window.ConquerLOD?.noteCameraInput?.();
    panPending={clientX:e.clientX,clientY:e.clientY};
    if(!panFrame)panFrame=requestAnimationFrame(flushCanvasPan);
    return
  }
  const p=pointerWorld(e);
  // Four signposts behave like interactive wayfinding markers in select mode.
  if(canvas.style)canvas.style.cursor=State.tool.kind==='select'&&window.ConquerRoadSignTests?.hit?.(pointerScreen(e))?'pointer':'';
  if(State.tool.kind==='terraform'){
    if(State.tool.mode==='forest'){
      const ghost=window.ConquerForestry?.preview(p,State.tool);
      State.draft={mode:'terraform',preview:ghost};
      status(ghost?.ok?'Rimuovi foresta · job L1 · +'+ghost.wood+' legname a completamento · '+ghost.workRequired+' giornate lavoro':
        'Rimozione foresta bloccata: '+(ghost?.reason||'terreno non valido'));
      draw();return;
    }
    const ghost=window.ConquerTerraforming?.preview(p,State.tool);
    State.draft={mode:'terraform',preview:ghost};
    status(!ghost?.ok?'Terraforming blocked: '+(ghost?.reason||'invalid terrain'):
      (ghost.wallSnap?'Magnet to wall face · ':'')+(ghost.mode==='flat'?'Flat subtraction':ghost.mode==='walled'?'Walled terrace':'Sloped')+' · H '+ghost.targetZ.toFixed(0)+' — click to apply');
    draw();return;
  }
  if(State.tool.kind==='quay'){
    if(!State.draft?.a)return;
    const m=window.ConquerQuay.snapQuay(p);
    const preview={...window.ConquerQuay.make(State.draft.a,m?.point||{x:snapGrid(p.x),y:snapGrid(p.y)}),aSnap:State.draft.aSnap||null,bSnap:m?.quayId||null};
    State.draft.preview=preview.length>=.02?preview:null;
    const v=State.draft.preview&&window.ConquerPlacement?.check(State.draft.preview);
    status(v&&!v.ok?'Banchina: '+v.reason:(m?'⚓ ':'')+'Banchina '+preview.length.toFixed(1)+'U — clicca il punto B');
    draw();return;
  }
  if(State.tool.kind==='slopeway'){
    if(!State.draft?.a)return;
    const W=window.ConquerSlopeways,b={x:snapGrid(p.x),y:snapGrid(p.y)};
    const preview=W.make(State.tool.slopeway,State.draft.a,b),v=preview.length>=.5?window.ConquerPlacement?.check(preview,{checkCost:false}):null;
    const survey=preview.length>=.5?W.validate(preview):null;
    State.draft.preview=survey?.ok?{...preview,za:survey.za,zb:survey.zb}:null;
    State.draft.invalidPreview=survey&&!survey.ok?preview:null;
    status(!survey?W.label(State.tool.slopeway):!survey.ok?survey.reason:v&&!v.ok?v.reason:
      W.SPEC[preview.type].label+' '+preview.length.toFixed(1)+'U · dislivello '+survey.rise.toFixed(1)+'U · pendenza 1:'+(1/survey.grade).toFixed(1)+' · '+costText(W.cost(preview))+' — clicca per confermare');
    draw();return;
  }
  if(State.tool.kind==='crossing'){
    const moat=['dry','water'].includes(State.tool.crossing);
    const snap=moat?window.ConquerCrossings?.snapMoatEndpoint(p,pointerScreen(e)):null;
    State.tool.moatHover=snap||null;
    if(!State.draft){
      // Show magnets before the first click as well.
      if(moat)draw();
      return;
    }
    const a=State.draft.a,b=snap?.point||{x:snapGrid(p.x),y:snapGrid(p.y)};
    const type=moat?'moat':'bridge';
    const preview={type,variant:State.tool.crossing,masonryMaterial:State.buildMasonryMaterial,a,b,width:State.tool.width,length:dist(a,b)};
    State.draft.preview=preview.length>=.02?preview:null;
    const error=window.ConquerCrossings?.validate({...preview});
    status(moat&&snap&&dist(a,b)<.20?'Click start point to end this moat chain':
      error||((snap?'⛓ Magnet · ':'')+type+' '+preview.length.toFixed(1)+'U · flat level banks'));
    draw();return;
  }
  if(State.tool.kind==='linear'&&!State.draft&&['wall','palisade','road'].includes(State.tool.linear)){
    // Light the wall-end (or bridge-end, for roads) magnet under the pointer before the first click too.
    const road=State.tool.linear==='road',hover=(road?mainRoadSnapAnchor:snapAnchor)(p),lit=s=>s?.endpoint||s?.bridgeEnd||s?.roadSnap?s.point:null;
    const was=lit(State.tool.linearHover),now=lit(hover);
    State.tool.linearHover=hover;
    if(!!was!==!!now||(was&&now&&dist(was,now)>1e-6))draw();
    return;
  }
  if(State.tool.kind==='linear'&&State.draft){
    const mainRoad=State.tool.linear==='road',snap=(mainRoad?mainRoadSnapAnchor:snapAnchor)(p),spec=currentLinearSpec();
    State.tool.linearHover=snap;
    if(mainRoad&&(State.draft.aGatePort||snap.gatePort)){
      const legs=manualRoadLegs(State.draft.a,snap.point,State.draft.aGatePort,snap.gatePort);
      State.draft.preview=null;State.draft.invalidPreview=null;
      State.draft.previewSegments=legs.map(l=>({type:'road',manualMain:true,width:spec.width,...l,length:dist(l.a,l.b)}));
      const blocked=State.draft.previewSegments.map(s=>{const plan=roadWallGatePlan(s);
        return plan.blocked?{ok:false,reason:plan.blocked}:window.ConquerPlacement?.check(s,{ignoreIds:plan.ignoreIds})}).find(v=>v&&!v.ok);
      status(blocked?'Road blocked: '+blocked.reason:'Road magnet on the gate — click to confirm');
      draw();return;
    }
    if(mainRoad){
      const n=normalizeLinear(State.draft.a,snap.point,spec,false);
      if(n){
        State.draft.preview={type:State.tool.linear,width:spec.width,a:n.a,b:n.b,length:n.length,manualMain:true};
        State.draft.previewSegments=null;State.draft.invalidPreview=null;
        // Across a wall: the ghost shows the gate the road will open (ROAD-WALL-GATE).
        const gatePlan=roadWallGatePlan(State.draft.preview);
        const verdict=gatePlan.blocked?{ok:false,reason:gatePlan.blocked}:window.ConquerPlacement?.check(State.draft.preview,{ignoreIds:gatePlan.ignoreIds});
        if(!gatePlan.blocked&&gatePlan.gates.length){State.draft.previewSegments=[State.draft.preview,...gatePlan.gates.map(g=>({...g,previewOnly:true}))];State.draft.preview=null}
        const extra=gatePlan.drawbridges.length,cost=aggregateConstructionCost(gatePlan.gates);
        if(extra)for(const [k,v] of Object.entries(window.ConquerCrossings?.DRAWBRIDGE_COST||{}))cost[k]=(cost[k]||0)+v*extra;
        const gateNote=(gatePlan.gates.length||extra)&&!gatePlan.blocked?roadWallGateNote({gates:gatePlan.gates.length,drawbridges:gatePlan.gates.filter(g=>g.drawbridge).length+extra}).replace(/ opened/g,'')+' · '+costText(cost):'';
        status(verdict&&!verdict.ok?'Road blocked: '+verdict.reason:`${snap.bridgeEnd?'⛓ Bridge magnet · ':snap.roadSnap?'⛓ Road magnet · ':''}Main road: ${n.length.toFixed(2)}U${gateNote} — click to confirm`);
        draw();
      }else{
        State.draft.preview=null;State.draft.invalidPreview={type:'road',a:State.draft.a,b:snap.point,width:spec.width};draw();
      }
      return;
    }

    const route=window.ConquerQuay?.wallRoute(State.draft.a,snap.point,State.draft.aSnap,snap.structureId,spec)||
      normalizeStructuralLinearRoute(State.draft.a,snap.point,spec,!!(snap.structureId||snap.endpoint));
    if(route){
      const base={type:State.tool.linear,width:spec.width,masonryMaterial:State.buildMasonryMaterial,level:State.tool.level||State.buildLevels.wall,tier:['wall','palisade'].includes(State.tool.linear)?(State.tool.tier||State.buildLevels.wallTier):undefined,...(State.tool.span==='wide'?{span:'wide'}:{}),...(State.tool.material==='wood'?{material:'wood',level:1}:{})};
      State.draft.invalidPreview=null;
      State.draft.preview=null;
      State.draft.previewSegments=route.segments.map((seg,index)=>({
        ...base,a:seg.a,b:seg.b,length:seg.length,rotationStep:seg.rotationStep,
        ...(index===0&&State.draft.aSnap?{aSnap:State.draft.aSnap}:{}),
        ...(index===route.segments.length-1&&snap.structureId?{bSnap:snap.structureId}:{})
      }));
      State.draft.previewSegments.forEach(seg=>window.ConquerQuay?.faceWallOut(seg));   // quay walls face out
      // Crossing a main road: the ghost already shows the gate and the wall cut on its flanks.
      const gatePlan=wallRoadGatePlan(State.draft.previewSegments);
      if(!gatePlan.blocked&&gatePlan.gates.length)State.draft.previewSegments=[...gatePlan.gates.map(g=>({...g,previewOnly:true})),...gatePlan.walls];
      const previewCost=aggregateConstructionCost(State.draft.previewSegments);
      const legs=route.segments.length,total=route.length;
      const gateNote=gatePlan.blocked?' · ⚠ '+gatePlan.blocked:gatePlan.gates.length?' · '+(gatePlan.gates.length===1?'gate':gatePlan.gates.length+' gates')+' on the main road':'';
      status(`${State.tool.label}: ${total.toFixed(2)}U · ${route.onQuay?'⚓ along the quay':legs===2?'2 straight legs':Math.round(((route.segments[0].angle*180/Math.PI)%360+360)%360)+'°'}${gateNote} · ${costText(previewCost)} — click to confirm`);
    }else{
      State.draft.preview=null;State.draft.previewSegments=null;
      State.draft.invalidPreview={type:State.tool.linear,a:State.draft.a,b:snap.point,width:spec.width,length:dist(State.draft.a,snap.point)};
      status(snap.structureId||snap.endpoint?'Magnet out of reach':'Segment too short');
    }
    draw();
    return
  }
  if(State.tool.kind==='leanTo'){
    const r=window.ConquerLeanTo?.atPoint(p);
    State.draft=r?.ok?{mode:'hover',preview:r.structure}:null;
    const verdict=r?.ok?window.ConquerPlacement?.check(r.structure):r;
    status(verdict&&!verdict.ok?'Lean-to blocked: '+verdict.reason:'Lean-to W1 · '+r.structure.length.toFixed(2)+'U · '+costText(constructionCost(r.structure))+' — click to confirm');
    draw();return;
  }
  if(State.tool.kind==='civicAnnex'){
    const parent=State.structures.find(x=>x.id===State.tool.parentId);
    if(!parent){State.draft=null;draw();return}
    const q={x:snapGrid(p.x),y:snapGrid(p.y)},ghost=makeCivicAnnex(parent,State.tool.annexType,q.x,q.y);
    State.draft={mode:'hover',preview:ghost};
    const verdict=window.ConquerPlacement?.check(ghost);
    if(verdict&&!verdict.ok)status('Annex blocked: '+verdict.reason);
    draw();return;
  }
  const oriented=orientedToolSpec();
  if(oriented){
    if(State.draft?.mode==='orient'){
      const angle=orientedDraftAngle(p);
      State.draft.angle=angle;State.draft.preview=makePlacementPreview(State.draft.center,angle);
      const ghost=window.ConquerPlacement?.check({...State.draft.preview,parentTowerId:State.draft.parentTowerId||null,wallSnapId:State.draft.wallSnapId||null});
      let deg=Math.round(angle*180/Math.PI);if(deg<0)deg+=360;
      status(ghost&&!ghost.ok?'Placement blocked: '+ghost.reason:State.draft.wallSnapId?`Wall snap · ${Number.isFinite(State.draft.lockedAngle)?'aligned':'rotate'} ${deg}° — click to confirm`:Number.isFinite(State.draft.roadAxis)?`Road magnet · front ${deg}° — click to confirm`:`Rotate: ${deg}° — click to confirm`);
      draw();return
    }
    if(State.tool.kind==='tower'){
      const snap=towerPlacementSnap(p),angle=snap.quayId?snap.angle:State.tool.shape==='round'?0:(snap.parentTowerId||snap.wallId)?snap.angle:0;
      State.draft={
        mode:'hover',
        wallSnapId:snap.wallId||null,
        wallSnapEnd:snap.wallEnd||null,
        wallSeat:Number.isFinite(snap.wallSeat)?snap.wallSeat:null,
        parentTowerId:snap.parentTowerId||null,
        subtowerSocket:snap.subtowerSocket||null,
        subtowerAngle:Number.isFinite(snap.subtowerAngle)?snap.subtowerAngle:null,
        quaySnap:snap.quayId||null,
        preview:{...makePlacementPreview(snap.point,angle),...(snap.quayId?{quaySnap:snap.quayId,angle}:{})}
      };
      if(snap.parentTowerId)status('Subtower socket');
      else if(snap.quayId)status('⚓ Tower against the quay — inner side to the quay, click to place');
    }else{
      const road=State.tool.kind==='gate'?gateRoadSnap(p):null;
      const q=road?road.point:{x:snapGrid(p.x),y:snapGrid(p.y)};
      State.draft={mode:'hover',preview:makePlacementPreview(q,road?road.axis:0)};
      const ghost=window.ConquerPlacement?.check(State.draft.preview);
      if(ghost&&!ghost.ok)status('Placement blocked: '+ghost.reason);
      else if(road)status('Road magnet — click to place the gate over the road');
    }
    draw();return
  }
  if(State.tool.kind==='well'){
    const q={x:snapGrid(p.x),y:snapGrid(p.y)};
    State.draft={mode:'hover',preview:{type:'well',masonryMaterial:State.buildMasonryMaterial,x:q.x,y:q.y}};
    draw();return;
  }
});
function finishCanvasPan(){
  if(!pan)return;
  if(panPending){
    State.view.x=pan.vx+panPending.clientX-pan.x;
    State.view.y=pan.vy+panPending.clientY-pan.y;
    panPending=null;
  }
  if(panFrame){cancelAnimationFrame(panFrame);panFrame=0}
  pan=null;
  sceneCachePanPreview=false;
  // During drag the static bitmap is translated cheaply. Rasterize once at
  // the final camera so subsequent frames have full coverage and zero offset.
  invalidateSceneCache();
  scheduleLocalSave(500);
  cameraChanged();
}
canvas.addEventListener('pointerup',finishCanvasPan);
canvas.addEventListener('pointercancel',finishCanvasPan);
canvas.addEventListener('pointerup',finishCameraOrbit);
canvas.addEventListener('pointercancel',finishCameraOrbit);
canvas.addEventListener('auxclick',e=>{if(e.button===1)e.preventDefault()});
canvas.addEventListener('mousedown',e=>{if(e.button===1)e.preventDefault()});   // no browser autoscroll
canvas.addEventListener('contextmenu',e=>e.preventDefault());
let zoomFrame=0,zoomSettleTimer=0,zoomWheelDelta=0,zoomAnchor=null;
function flushWheelZoom(){
  zoomFrame=0;
  if(!zoomAnchor||!zoomWheelDelta)return;
  const {sx,sy,before}=zoomAnchor;
  const steps=clamp(zoomWheelDelta/100,-3,3);
  const factor=Math.pow(1.12,-steps);
  zoomWheelDelta=0;
  // Zoom-out floor scales with the canvas (.2 on the legacy 200U map): a 40000 U² hex map
  // (WORLD ~360-420U) can still be seen whole.
  State.view.scale=clamp(State.view.scale*factor,.2*200/Math.max(200,WORLD),10);
  const after=w2s(before);
  State.view.x+=sx-after.x;State.view.y+=sy-after.y;
  sceneCacheZoomPreview=true;
  cameraChanged();
  if(State.view.scale>=WEATHER_ZOOM_THRESHOLD)clearWeatherCloudLayer();
  clearTimeout(zoomSettleTimer);
  zoomSettleTimer=setTimeout(()=>{
    sceneCacheZoomPreview=false;
    zoomAnchor=null;
    invalidateSceneCache();
    cameraChanged();
    drawWeatherOverlay();
    scheduleLocalSave(500);
  },120);
}
canvas.addEventListener('wheel',e=>{
  e.preventDefault();
  window.ConquerLOD?.noteCameraInput?.();
  const r=canvas.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top;
  if(!sceneCacheZoomPreview||!zoomAnchor)zoomAnchor={sx,sy,before:s2w(sx,sy)};
  else{
    // Keep the world point under the latest cursor position stable even when
    // a trackpad changes direction during one continuous gesture.
    zoomAnchor={sx,sy,before:s2w(sx,sy)};
  }
  zoomWheelDelta+=e.deltaY;
  if(!zoomFrame)zoomFrame=requestAnimationFrame(flushWheelZoom);
},{passive:false});
function setBuildMasonryMaterial(next){
  if(!['stone','brick'].includes(next)||next===State.buildMasonryMaterial)return;
  State.buildMasonryMaterial=next;
  if(State.draft?.preview){State.draft.preview.masonryMaterial=next;delete State.draft.preview._ghostCheck}
  if(State.draft?.previewSegments)for(const s of State.draft.previewSegments){s.masonryMaterial=next;delete s._ghostCheck}
  document.querySelectorAll('[data-build-masonry]').forEach(b=>{
    const active=b.dataset.buildMasonry===next;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
  });
  scheduleLocalSave();draw();
  const preview=State.draft?.preview||State.draft?.previewSegments?.[0];
  status('Muratura nuovi cantieri: '+(next==='brick'?'MATTONI (argilla)':'PIETRA')+(preview?' · '+costText(State.draft?.previewSegments?aggregateConstructionCost(State.draft.previewSegments):constructionCost(preview)):''));
}
for(const b of document.querySelectorAll('[data-build-masonry]'))b.onclick=()=>setBuildMasonryMaterial(b.dataset.buildMasonry);
for(const b of document.querySelectorAll('[data-tool]'))b.onclick=()=>setTool({kind:b.dataset.tool,label:b.textContent.trim(),el:b});
for(const b of document.querySelectorAll('[data-tower]'))b.onclick=()=>{const level=State.buildLevels.tower,dummy={type:'tower',material:'stone',masonryMaterial:State.buildMasonryMaterial,shape:b.dataset.tower,level,...(b.dataset.tower==='round'?{r:Number(b.dataset.size)}:{size:Number(b.dataset.size)})};setTool({kind:'tower',material:'stone',shape:b.dataset.tower,size:Number(b.dataset.size),level,label:`${isOrientedTowerShape(b.dataset.tower)?orientedTowerLabel(dummy):b.dataset.tower+' tower '+b.dataset.size+'U'} · L${level} · ${buildDuration(dummy).toFixed(0)}d · ${costText(constructionCost(dummy))}`,el:b})};
for(const b of document.querySelectorAll('[data-wood-tower]'))b.onclick=()=>{const style=b.dataset.woodTower,size=woodTowerSize(style),level=woodTowerLevel(style),woodRoof=style==='palisadeTower'?'open':'pitched',dummy={type:'tower',material:'wood',woodStyle:style,woodRoof,shape:'square',size,level};setTool({kind:'tower',material:'wood',woodStyle:style,woodRoof,shape:'square',size,level,label:`${style==='watchtower'?'Wood watchtower':style==='frameTower3'?'Framed top timber tower':style==='frameTower'?'Timber frame tower':'Wood tower'} · H${level} · ${buildDuration(dummy).toFixed(1)}d · ${costText(constructionCost(dummy))}`,el:b})};
document.querySelector('[data-main-road]').onclick=e=>setTool({kind:'linear',linear:'road',label:'Main road — choose point A',el:e.currentTarget});
for(const b of document.querySelectorAll('[data-terraform]'))b.onclick=()=>{
  const radius=Number(document.querySelector('[data-terraform-radius].active')?.dataset.terraformRadius)||4;
  const delta=Number(document.querySelector('[data-terraform-delta].active')?.dataset.terraformDelta)||1;
  const mode=b.dataset.terraform==='forest'?'forest':b.dataset.terraform==='walled'?'walled':b.dataset.terraform==='flat'?'flat':'terrain';
  const shape=document.querySelector('[data-terraform-shape].active')?.dataset.terraformShape==='square'?'square':'round';
  setTool({kind:'terraform',mode,shape,radius,delta,label:mode==='forest'?'Rimuovi foresta · job L1 · R'+radius:(mode==='flat'?'Flat H0':mode==='walled'?'Walled terrace':'Sloped')+' · '+shape+(mode==='flat'?' · SUBTRACT':(delta<0?' · lower':' · raise')+' 1U')+' · R'+radius,el:b});
};
for(const b of document.querySelectorAll('[data-terraform-shape]'))b.onclick=()=>{
  const shape=b.dataset.terraformShape==='square'?'square':'round';
  document.querySelectorAll('[data-terraform-shape]').forEach(x=>x.classList.toggle('active',x===b));
  if(State.tool.kind==='terraform'){
    State.tool.shape=shape;State.draft=null;
    status('Terraforming shape: '+shape);draw();
  }
};
for(const b of document.querySelectorAll('[data-terraform-delta]'))b.onclick=()=>{
  const delta=Number(b.dataset.terraformDelta)<0?-1:1;
  document.querySelectorAll('[data-terraform-delta]').forEach(x=>x.classList.toggle('active',x===b));
  if(State.tool.kind==='terraform'){
    State.tool.delta=delta;State.draft=null;
    status((delta<0?'Dig':'Raise')+' 1U');draw();
  }
};
for(const b of document.querySelectorAll('[data-terraform-radius]'))b.onclick=()=>{
  const radius=Number(b.dataset.terraformRadius)||4;
  document.querySelectorAll('[data-terraform-radius]').forEach(x=>x.classList.toggle('active',x===b));
  if(State.tool.kind==='terraform'){
    State.tool.radius=radius;State.draft=null;
    status('Terraforming radius: '+radius+'U');draw();
  }
};
for(const b of document.querySelectorAll('[data-crossing]'))b.onclick=()=>{
  const variant=b.dataset.crossing;
  const width=Number(document.querySelector('[data-crossing-width].active')?.dataset.crossingWidth)||2;
  setTool({kind:'crossing',crossing:variant,width,label:(['dry','water'].includes(variant)?'Moat':'Bridge')+
    ' '+variant+' · 2 clicks · '+(variant==='water'?'H0 only':'level banks'),el:b});
};
for(const b of document.querySelectorAll('[data-crossing-width]'))b.onclick=()=>{
  const width=Number(b.dataset.crossingWidth);
  document.querySelectorAll('[data-crossing-width]').forEach(x=>x.classList.toggle('active',x===b));
  if(State.tool.kind==='crossing'){
    State.tool.width=width;State.draft=null;
    status('Crossing width: '+width+'U');draw();
  }
};
for(const b of document.querySelectorAll('[data-linear]'))b.onclick=()=>{if(b.dataset.linear==='leanTo'){setTool({kind:'leanTo',linear:'built',leanTo:true,leanMaterial:State.tool?.leanMaterial||'wood',level:1,label:'Lean-to W1 — click the inner side of an H2 wall',el:b});return}const tier=State.buildLevels.wallTier,kind=b.dataset.linear,wood=kind==='longhouse'||kind==='longhouseWide',wide=kind==='builtWide'||kind==='longhouseWide',linear=wide||wood?'built':kind,isPalisade=linear==='palisade',level=isPalisade||wood?1:wide?State.buildLevels.builtWide:State.buildLevels.wall;setTool({kind:'linear',linear,...(wide?{span:'wide'}:{}),...(wood?{material:'wood'}:{}),level,tier,label:(linear==='wall'?`Wall T${tier}`:isPalisade?`Palisade T${tier}`:wood?(wide?'Wide longhouse 2U':'Longhouse 1U'):wide?'Wide hall 2U':'Built section')+(isPalisade?'':` L${level}`)+` — choose point A`,el:b})};
document.querySelectorAll('[data-tower-level]').forEach(b=>b.onclick=()=>{State.buildLevels.tower=Number(b.dataset.towerLevel);document.querySelectorAll('[data-tower-level]').forEach(x=>x.classList.toggle('active',x===b));if(State.tool.kind==='tower'&&State.tool.material!=='wood'){State.tool.level=State.buildLevels.tower;State.draft=null;status('Tower height: '+State.buildLevels.tower+' level'+(State.buildLevels.tower>1?'s':''));draw()}});
document.querySelectorAll('[data-wall-tier]').forEach(b=>b.onclick=()=>{State.buildLevels.wallTier=Number(b.dataset.wallTier);document.querySelectorAll('[data-wall-tier]').forEach(x=>x.classList.toggle('active',x===b));if(State.tool.kind==='linear'&&['wall','palisade'].includes(State.tool.linear)){State.tool.tier=State.buildLevels.wallTier;State.draft=null;status((State.tool.linear==='palisade'?'Palisade':'Wall')+' tier: T'+State.buildLevels.wallTier+' · '+wallWidthForTier(State.buildLevels.wallTier)+'U');draw()}});
document.querySelectorAll('[data-wall-level]').forEach(b=>b.onclick=()=>{const wide=State.tool.kind==='linear'&&State.tool.span==='wide';State.buildLevels[wide?'builtWide':'wall']=Number(b.dataset.wallLevel);document.querySelectorAll('[data-wall-level]').forEach(x=>x.classList.toggle('active',x===b));if(State.tool.kind==='linear'&&['wall','built'].includes(State.tool.linear)){State.tool.level=Number(b.dataset.wallLevel);State.draft=null;status((wide?'Wide hall':'Wall')+' height: '+State.tool.level+' level'+(State.tool.level>1?'s':''));draw()}});
document.querySelectorAll('[data-gate-level]').forEach(b=>b.onclick=()=>{
  if(State.tool.kind==='gate'&&State.tool.material==='wood'){
    document.querySelectorAll('[data-gate-level]').forEach(x=>x.classList.toggle('active',x.dataset.gateLevel==='1'));
    status('Wood gate height is fixed at H1');
    draw();return;
  }
  // The small gate stops at L2.
  const small=State.tool.kind==='gate'&&State.tool.size<1.25;
  State.buildLevels.gate=Math.min(Number(b.dataset.gateLevel),small?SMALL_GATE_MAX_LEVEL:3);
  document.querySelectorAll('[data-gate-level]').forEach(x=>x.classList.toggle('active',Number(x.dataset.gateLevel)===State.buildLevels.gate));
  if(State.tool.kind==='gate'){
    State.tool.level=State.buildLevels.gate;State.draft=null;
    const dummy={type:'gate',material:'stone',masonryMaterial:State.buildMasonryMaterial,size:State.tool.size,level:State.buildLevels.gate};
    status('Gate height: L'+State.buildLevels.gate+' · '+buildDuration(dummy).toFixed(1)+'d');
    draw();
  }
});
// Stone gates: the gatehouse (data-gate-size 1.5) and the small gate (1).
for(const b of document.querySelectorAll('[data-gate]'))b.onclick=e=>{
  const size=Number(b.dataset.gateSize)||GATE_SIZES.large,small=size<1.25;
  const level=Math.min(State.buildLevels.gate,small?SMALL_GATE_MAX_LEVEL:3),dummy={type:'gate',material:'stone',masonryMaterial:State.buildMasonryMaterial,size,level};
  State.buildLevels.gate=level;
  document.querySelectorAll('[data-gate-level]').forEach(x=>x.classList.toggle('active',Number(x.dataset.gateLevel)===level));
  setTool({kind:'gate',material:'stone',size,level,label:(small?'Small gate 1×1U · L':'Gate 1.5×1.5U · L')+level+' · '+buildDuration(dummy).toFixed(1)+'d · '+costText(constructionCost(dummy)),el:e.currentTarget});
};
document.querySelector('[data-wood-gate]').onclick=e=>{
  const dummy={type:'gate',material:'wood',w:1,h:1.5,level:1};
  document.querySelectorAll('[data-gate-level]').forEach(x=>x.classList.toggle('active',x.dataset.gateLevel==='1'));
  setTool({kind:'gate',material:'wood',level:1,label:'Wood gate 1.5×1U · H1 · door + battlements · '+buildDuration(dummy).toFixed(1)+'d · '+costText(constructionCost(dummy)),el:e.currentTarget});
};
for(const b of document.querySelectorAll('[data-civic]'))b.onclick=()=>{
  const type=b.dataset.civic,spec={type,shape:'civic'};
  setTool({kind:'civic',placementSpec:spec,label:structureLabel(spec)+' · '+BUILD_DAYS[type]+'d · '+costText(constructionCost({...spec,masonryMaterial:State.buildMasonryMaterial})),el:b});
};
for(const b of document.querySelectorAll('[data-storage-yard]'))b.onclick=()=>{
  if(!State.village.founded){status('Fonda prima un villaggio con un pozzo');return}
  const candidate=window.ConquerStorageYard.make();
  setTool({kind:'civic',placementSpec:candidate,label:'Piazzale magazzino · 2×2U · '+costText(constructionCost(candidate)),el:b});
};
// Per-worker daily output from the engine contract (e.g. mine 1 metal / 2 L2 = 0.5).
const industryRatePerWorker=type=>{
  const k=window.ConquerEconomy?.KIND?.[type];
  return k&&k.rate&&k.workers?Math.round(k.rate/k.workers*100)/100:1;
};
for(const b of document.querySelectorAll('[data-industry]'))b.onclick=()=>{
   const type=b.dataset.industry,extractionMode=b.dataset.extractionMode==='clay'?'clay':'stone';
   const candidate=window.ConquerIndustries.make(type,{x:0,y:0},extractionMode);
   const spec=window.ConquerIndustries.definition(candidate);
   setTool({kind:'industry',industry:type,
     placementSpec:candidate,
     label:spec.name+' · '+spec.w+'×'+spec.h+'U'+(spec.workers?' · L'+spec.tier+' ×'+spec.workers:'')+(window.ConquerIndustries.isMill({type})?' · Crop → Food':' · '+industryRatePerWorker(type)+' '+spec.good+'/worker/day')+' · '+costText(constructionCost({...candidate,masonryMaterial:State.buildMasonryMaterial})),el:b});
 };
 // Event venues (settlement-events3d.js): podium, stage, festival ground, arena lot.
 for(const b of document.querySelectorAll('[data-event-venue]'))b.onclick=()=>{
   const E=window.ConquerEvents3D;if(!E)return;
   const candidate=E.make(b.dataset.eventVenue);
   setTool({kind:'event',venue:candidate.venue,placementSpec:candidate,
     label:E.label(candidate)+' · '+(E.buildDays(candidate)?E.buildDays(candidate)+'d · ':'')+costText(E.cost(candidate)),el:b});
 };
 // Pier (settlement-pier.js): the ghost snaps square to the coastline or a quay's sea edge,
 // one click builds. data-pier gives the reach (4 or 12).
 for(const b of document.querySelectorAll('[data-pier]'))b.onclick=()=>{
   const P=window.ConquerPier;if(!P)return;
   // data-yard: a shipyard (settlement-shipyard.js), a pier variant with a slipway.
   const spec=b.dataset.yard&&window.ConquerShipyard?window.ConquerShipyard.make(Number(b.dataset.yard)||1):P.make(Number(b.dataset.pier)||12);
   setTool({kind:'pier',placementSpec:spec,label:P.label(spec)+' · '+P.buildDays(spec)+'d · '+costText(P.cost(spec)),el:b});
 };
 // Stone quay (settlement-quay.js): two clicks, along the shore or out in the water.
 for(const b of document.querySelectorAll('[data-slopeway]'))b.onclick=()=>{
   const W=window.ConquerSlopeways;if(!W)return;
   const type=b.dataset.slopeway==='stairway'?'stairway':'ramp';
   setTool({kind:'slopeway',slopeway:type,label:W.label(type)+' · 2 clic: pianoro basso e pianoro alto · '+costText(W.SPEC[type].costPerU)+'/U',el:b});
 };
 for(const b of document.querySelectorAll('[data-quay]'))b.onclick=()=>{
   const Q=window.ConquerQuay;if(!Q)return;
   setTool({kind:'quay',label:Q.label()+' · 2 clic · lungo la riva o in acqua · '+costText(Q.SPEC.costPerU)+'/U',el:b});
 };
 document.querySelector('[data-well]').onclick=e=>setTool({kind:'well',label:'Village well · instant · '+costText(constructionCost({type:'well',masonryMaterial:State.buildMasonryMaterial})),el:e.currentTarget});
document.getElementById('confirmVillageBtn').onclick=()=>{
  const well=State.structures.find(s=>s.id===State.pendingWellId&&s.type==='well'),name=document.getElementById('villageNameInput').value.trim();
  if(!well)return closeVillageModal();if(!name){status('Enter a village name');document.getElementById('villageNameInput').focus();return}
  const borderEntries=ensureBorderEntrySelection();
  State.village={...State.village,name,wellId:well.id,founded:true,foundingWorkers:4,growthVersion:3,accessRoadVersion:0,growthStep:0,nextGrowthDay:null,roadPlan:null,roadPlanVersion:0,borderEntries,baseRoadAngle:null};
  window.ConquerEconomy?.foundingCharter?.(well.id);
  const yard=window.ConquerStorageYard?.ensureForWell?.(well);
  closeVillageModal();
  // Roads already planned while the name was typed: they land within a few frames, one redraw will do.
  const roadsReady=typeof foundingRoadsReady==='function'&&foundingRoadsReady(well);
  // Report a failed placement in the persistent founding status below.
  connectBorderMainRoadsInFrames(mainSegments=>{
    // No route reached a border (an isolated plateau): the village grows along its own main street.
    const street=ensureVillageMainStreet();
    markDirty(true,['ground','base']);
    renderUI();
    const plan=ensureRoadPlan(),connected=plan.filter(r=>arterialRouteContinuous(r.id)).length,cut=plan.filter(r=>r.unreachable).length;
    const isolation=!cut?'':cut===plan.length?' · ⚠ villaggio isolato: i pendii chiudono ogni strada principale':` · ⚠ ${cut} confini oltre i pendii`;
    status(`${name} founded — ${connected}/${plan.length} border main roads connected${mainSegments?` · ${mainSegments} segments`:''}${isolation}${street?' · strada maestra del villaggio':''}${yard?' · Piazzale 2×2U':' · ⚠ PIAZZALE NON POSIZIONATO (7U occupate)'}`);
    processVillageGrowth();draw();
  });
  markDirty(true,['ground','base']);
  renderUI();
  status(`${name} founded — connecting border main roads…${yard?' · Piazzale 2×2U':' · ⚠ nessun lotto magazzino libero entro 7U'}`);
  if(!roadsReady)draw();
};
document.getElementById('cancelVillageBtn').onclick=()=>{const id=State.pendingWellId;closeVillageModal();if(id)deleteStructure(id)};
document.getElementById('villageNameInput').addEventListener('keydown',e=>{if(e.key==='Enter')document.getElementById('confirmVillageBtn').click()});
document.getElementById('closeFunctions').onclick=()=>{State.selectedId=null;renderFunctionPanel();draw()};
document.getElementById('undoBtn').onclick=()=>{const s=[...State.structures].reverse().find(x=>!x.auto&&!x.foundingStockyard);if(s)deleteStructure(s.id)};
document.getElementById('clearBtn').onclick=()=>{if(confirm('Clear the settlement, including player terraforming, and refund player-built structures?')){for(const s of State.structures)if(!s.auto&&s.buildCost)refundCost(refundableConstructionCost(s));const borderEntries=ensureBorderEntrySelection();State.structures=[];window.ConquerTerraforming?.clear();window.ConquerForestry?.clear();window.ConquerEconomy?.reset();State.village={name:null,wellId:null,founded:false,growthVersion:3,accessRoadVersion:0,growthStep:0,nextGrowthDay:null,roadPlan:null,roadPlanVersion:0,borderEntries,baseRoadAngle:null};State.selectedId=null;renderFunctionPanel();markDirty(true,'all');renderUI();draw()}};
['tax'].forEach(k=>document.getElementById(k).oninput=e=>{State.policies[k]=Number(e.target.value);markDirty(false,false,true)});
