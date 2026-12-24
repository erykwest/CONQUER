'use strict';
// CONQUER settlement app module — classic-script shared runtime.
function inBuild(p){return p.x>=BUILD_MIN&&p.x<=BUILD_MAX&&p.y>=BUILD_MIN&&p.y<=BUILD_MAX}
function pointHit(s,p){if(s.type==='well')return dist(p,s)<=.75;if(s.shape==='round')return dist(p,s)<=s.r;const q=toLocalPoint(s,p),d=rectDims(s);return Math.abs(q.x)<=d.w/2&&Math.abs(q.y)<=d.h/2}
function linearHit(s,p){const ax=s.a.x,ay=s.a.y,bx=s.b.x,by=s.b.y,dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy,t=clamp(((p.x-ax)*dx+(p.y-ay)*dy)/(L2||1),0,1),q={x:ax+t*dx,y:ay+t*dy};return dist(p,q)<=Math.max(.45,s.width*.55)}
function structureAt(p){
  const points=State.structures.filter(s=>!s.auto&&['tower','gate','well','market','tavern','church','training','plaza','townhall','guild','bargello','balivo','civicAnnex','storageYard','loggingCamp','quarry','mine','windmill','watermill'].includes(s.type));
  for(let i=points.length-1;i>=0;i--)if(pointHit(points[i],p))return points[i];
  const linear=State.structures.filter(s=>(!s.auto||s.type==='road'&&s.routeId||s.type==='bridge'&&s.primaryBridgeFor)&&['wall','palisade','built','road','moat','bridge'].includes(s.type));
  for(let i=linear.length-1;i>=0;i--)if(linearHit(linear[i],p))return linear[i];
  return null;
}
function structureAtScreen(p){
  // Crossings occupy the ground plane and are not represented by house/castle hit polygons.
  const world=s2w(p.x,p.y);
  for(const s of State.structures.slice().reverse())if(['moat','bridge'].includes(s.type)&&linearHit(s,world))return s;
  const manual=State.structures.filter(s=>!['moat','bridge'].includes(s.type)&&(!s.auto||s.type==='house'||s.type==='road'&&s.routeId)).slice().sort((a,b)=>worldDepth(b)-worldDepth(a));
  for(const s of manual)if(screenHitStructure(s,p))return s;
  return null;
}
function setTool(tool){State.tool=tool;State.draft=null;document.querySelectorAll('[data-tool],[data-tower],[data-wood-tower],[data-crossing],[data-linear],[data-main-road],[data-terraform],[data-gate],[data-wood-gate],[data-well],[data-civic],[data-industry],[data-storage-yard],[data-event-venue],[data-pier],[data-quay],[data-slopeway],[data-combat-brush],#combatOrders').forEach(b=>b.classList.remove('active'));if(tool.el)tool.el.classList.add('active');status(tool.label||tool.kind);draw()}
function markDirty(hardNavigation=true,staticChanged=true,scheduleSave=true){
  State.dirty=true;
  if(hardNavigation){
    invalidateNavigation(true);
    fieldWorkAssignmentCache={key:null,map:new Map()};
  }else if(hardNavigation===false){
    // Callers that only alter roads may request a soft graph invalidation
    // explicitly before markDirty; pure data/UI changes should do neither.
  }

  if(staticChanged===true)invalidateSettlementScene(true);
  else if(staticChanged)invalidateSceneCache(staticChanged);

  document.getElementById('saveState').textContent='unsaved';
  if(scheduleSave)scheduleLocalSave();
}
function markStructureDirty(s,hardNavigation=true,scheduleSave=true){
  window.ConquerSiege?.sanitizeRooms(s);
  markDirty(hardNavigation,structureSceneLayers(s),scheduleSave);
}
function changeHouseDensity(target,level){
  if(level===houseLevel(target)||underConstruction(target))return false;
  const before=structureUpgradeSnapshot(target);
  const candidate={...target,houseLevel:level,
    urbanRedeveloped:!target.auto&&level>=3};
  const houses=State.structures.filter(s=>s.type==='house').map(s=>s.id===target.id?candidate:s);
  // An upgrade does not create a new parcel: use the existing ownership
  // and validate its revised footprint without imposing a minimum of two
  // frontage buildings. A narrow main road may support only one.
  if(!urbanLotFor(candidate,houses,primaryRoadList())){
    status('Level change would exceed the lot or violate terrain zoning');return;
  }
  const tierBefore=window.ConquerSocialClasses?.tierOfHouse?.(target)??houseLevel(target);
  target.houseLevel=level;
  // A row keeps its two families, of the new class (LOT-MERGE).
  const families=window.ConquerLotMerge?.familiesOf(target)||1;
  if(families>1)target.householdResidents=families*3*level;
  if(!target.auto)target.urbanRedeveloped=level>=3;
  // D-MIGR-261221: classes are fixed identities: the family moves out, a family of the new class comes.
  window.ConquerMigration?.onHouseLevelChanged?.(target,tierBefore,window.ConquerSocialClasses?.tierOfHouse?.(target)??level);
  invalidateUrbanGeometry();
  const count=urbanDenseBuildingCount(target);
  // Only clear obsolete access spurs when there is a real street-facing
  // building. A house without usable frontage keeps its existing entrance.
  if(level>=3&&count){
    State.structures=State.structures.filter(s=>s.type!=='road'||s.accessFor!==target.id);
  }else if(level<3&&target.auto)ensureSettlementRoadAccess(target,true);
  beginStructureUpgrade(target,before,null,BUILD_DAYS.house);
  markStructureDirty(target);
  renderFunctionPanel();draw();
  status('House L'+level+(count?' · '+count+' streetfront '+(count===1?'building':'buildings'):' · waiting for primary road frontage'));
}function selectedStructure(){return State.structures.find(s=>s.id===State.selectedId)||null}
function selectStructure(s){State.selectedId=s?.id||null;invalidateSceneCache('base');renderFunctionPanel();draw()}
function addStructure(s){
  if(!s.auto&&masonryMaterial(s)&&s.masonryMaterial!=='brick')s.masonryMaterial=State.buildMasonryMaterial==='brick'?'brick':'stone';
  if(isCivicAnnex(s)&&!normalizeCivicAnnex(s,State.structures.find(p=>p.id===s.parentId))){status('Invalid civic annex');return false}
   const preflight=window.ConquerPlacement?.check(s);
  if(preflight&&!preflight.ok){status(preflight.reason);return false}
  if(window.ConquerIndustries?.is(s)){
    const site=window.ConquerIndustries.validate(s);
    if(!site.ok){status(site.reason);return false}
    s.groundZ=site.ground;s.resourceTarget=site.resourceTarget;
  }
  // Town hall and guild hall are bound to the well whose square they stand on.
  if(typeof isWellCivic==='function'&&isWellCivic(s))s.wellId=wellCivicPlacementCheck(s).well?.id||null;
  normalizeStructureRotation(s);
  window.ConquerQuay?.faceWallOut(s);
  normalizeCivicDevelopment(s);
  normalizeStructureVariants(s);
  if(['tower','gate','built'].includes(s.type))normalizeFunctions(s);
  let displaced={removed:0,roads:[]};
  if(!s.auto){
    if(isPlacementFoundationBuilding(s)){
      const profile=placementFoundationProfile(s);
      if(!profile){status('Unable to resolve terrain under this building');return false}
      s.groundZ=placementGroundZ(s);
      s.foundationMinZ=profile.minZ;
      s.foundationVersion=1;
    }else if(window.ConquerIndustries?.is(s)){
      // Industries were already surveyed by their own resource-specific preflight.
      // Quarry and mine intentionally occupy rocky slopes, not flat terraces.
      s.groundZ=window.ConquerIndustries.validate(s).ground;
    }else if(window.ConquerPier?.is(s)){
      // The landing is on the shore, the rest of the deck stands over the sea.
      const site=window.ConquerPier.validate(s);
      s.groundZ=site.ground;s.onQuay=site.onQuay||null;
    }else if(window.ConquerQuay?.is(s)){
      // Quay top at the deck level, its sea face fixed once at placement.
      const site=window.ConquerQuay.validate(s);
      s.groundZ=0;s.seaSide=site.side;s.length=dist(s.a,s.b);
    }else if(window.ConquerSlopeways?.is(s)){
      // Ramp/stairway: the two plateau levels it joins, surveyed on the real terrain.
      const way=window.ConquerSlopeways.validate(s);
      if(!way.ok){status(way.reason);return false}
      s.za=way.za;s.zb=way.zb;s.length=way.length;s.groundZ=Math.min(way.za,way.zb);
    }else{
      const groundZ=linearBuildGroundZ(s);
      if(groundZ==null){status(['wall','palisade'].includes(s.type)?wallTerrainVerdict(s).reason:'Build only on a single flat terrace — slopes and mixed elevations are not buildable for this structure');return false}
      s.groundZ=groundZ;
    }
    const cost=constructionCost(s);
    // Confirmation creates a project, not an upfront debit.
    s.buildCost=cost;beginConstruction(s);
    displaced=removeOverlappingAuto(s);
  }
  State.structures.push(s);
  if(isCivicAnnex(s)||['church','tavern','house','well'].includes(s.type))invalidateUrbanGeometry();
  let reactive=0;
  if(!s.auto){
    reactive+=repairDisplacedRoads(displaced.roads,s);
    if(structureNeedsAccessRoad(s))reactive+=ensureSettlementRoadAccess(s);
    // A later well joins the founding well's network with one main road (no border roads).
    if(s.type==='well'&&State.village.founded){reactive+=buildWellMainConnection(s);window.ConquerCombat?.invalidateRoutes?.()}
    if(s.type==='well')reactive+=reconcileTowerSecondaryBranches(Infinity,true);
    if(displaced.removed||reactive){
      const bits=[];
      if(displaced.removed)bits.push(`${displaced.removed} auto element${displaced.removed===1?'':'s'} cleared`);
      if(reactive)bits.push(`${reactive} road segment${reactive===1?'':'s'} adapted`);
      status(bits.join(' · '));
    }
  }
  selectStructure(s);
  const changedLayers=new Set(structureSceneLayers(s));
  if(displaced.removed||reactive){changedLayers.add('ground');changedLayers.add('base')}
  markDirty(true,[...changedLayers]);
  draw();return true
}
function aggregateConstructionCost(structures){
  const total={};
  for(const s of structures)for(const [k,v] of Object.entries(constructionCost(s)||{}))total[k]=(total[k]||0)+v;
  return roundCost(total);
}
function linearRouteStructures(route,endSnapId,spec){
  if(!route?.segments?.length)return[];
  const groupId=route.segments.length>1?uid():null,jointId=route.joint?uid():null;
  return route.segments.map((seg,i)=>{
    const s={
      id:uid(),type:State.tool.linear,width:spec.width,
      a:{...seg.a},b:{...seg.b},length:seg.length,rotationStep:seg.rotationStep,
      level:State.tool.level||State.buildLevels.wall,
      tier:['wall','palisade'].includes(State.tool.linear)?(State.tool.tier||State.buildLevels.wallTier):undefined,
      flip:false,functions:[],masonryMaterial:State.buildMasonryMaterial
    };
    if(State.tool.span==='wide')s.span='wide';
    if(State.tool.material==='wood'&&s.type==='built'){s.material='wood';s.level=1;delete s.masonryMaterial}
    if(i===0&&State.draft?.aSnap)s.aSnap=State.draft.aSnap;
    if(i===route.segments.length-1&&endSnapId)s.bSnap=endSnapId;
    if(groupId)s.routeGroupId=groupId;
    if(jointId&&i===0)s.bJoint=jointId;
    if(jointId&&i===route.segments.length-1)s.aJoint=jointId;
    window.ConquerQuay?.faceWallOut(s);   // rule: quay walls show their exterior to the water
    return s;
  });
}
function commitStructuralLinearRoute(route,endSnapId,spec){
  const planned=linearRouteStructures(route,endSnapId,spec);
  if(!planned.length)return false;
  // A wall across a main road gets a gate on the road (WALL-ROAD-GATE).
  const plan=wallRoadGatePlan(planned);
  if(plan.blocked){status('Route blocked: '+plan.blocked);return false}
  const structures=plan.walls;

  // Preflight the whole dogleg before mutating state, so a two-leg wall is atomic
  // from the player's point of view.
  for(const s of structures){
    const verdict=window.ConquerPlacement?.check(s);
    if(verdict&&!verdict.ok){status('Route blocked: '+verdict.reason);return false}
    if(linearBuildGroundZ(s)==null){
      status(['wall','palisade'].includes(s.type)?'Route blocked: '+wallTerrainVerdict(s).reason:'Route crosses incompatible terrain — choose another joint or endpoint');
      return false;
    }
  }
  // Gates first: the wall pieces seat on their flanks and the road keeps its passage.
  for(const g of plan.gates)if(!addStructure(g))return false;
  for(const s of structures)if(!addStructure(s))return false;
  if(plan.gates.length)status(plan.gates.length===1?'Gate placed on the main road':plan.gates.length+' gates placed on the main roads');
  return plan.gates.length?{gates:plan.gates.length}:true;
}
function deleteStructure(id){
  const target=State.structures.find(s=>s.id===id);if(!target)return;
  if(underConstruction(target)&&target.construction?.upgrade){
    // A lot merge is private: the lord paid nothing, so nothing comes back to him.
    const {before,absorbed,merge}=target.construction.upgrade,refund=merge?{}:refundableConstructionCost(target);
    const damage=target.siegeIntegrity?JSON.parse(JSON.stringify(target.siegeIntegrity)):null;
    refundCost(refund);
    for(const key of Object.keys(target))delete target[key];
    Object.assign(target,before);
    if(damage)target.siegeIntegrity=damage; // Cancelling work never heals siege damage.
    if(target.type==='tower'){repositionSubtower(target);syncSubtowerTree(target.id)}
    if(target.type==='house')invalidateUrbanGeometry();
    if(absorbed)window.ConquerLotMerge?.restore(target,absorbed); // both houses come back
    markStructureDirty(target);renderFunctionPanel();draw();return;
  }
  if(window.ConquerStorageYard?.is(target)&&!window.ConquerStorageYard.canRemove(target)){
    status('Sposta le scorte in un altro piazzale prima di eliminare l’unico magazzino');return;
  }

  if(target.type==='road'&&target.routeId){
    const deleted=new Set(State.village.deletedMainRoutes||[]);deleted.add(target.routeId);
    State.village.deletedMainRoutes=[...deleted];
  }
  if(target.type==='tower')restoreTowerWallConnections(target);
  const removedChildren=civicAnnexChildren(id);
  // A lean-to is an upgrade of its wall: it goes with it (refunded like a child).
  const leanTos=target.type==='wall'?State.structures.filter(s=>s.leanTo&&s.leanWallId===id):[];
  for(const lt of leanTos)if(lt.buildCost)refundCost(refundableConstructionCost(lt));
  for(const child of removedChildren)if(child.buildCost)refundCost(refundableConstructionCost(child));
  if(['tower','gate'].includes(target.type))detachSubtowerChildren(target.id);
  if(!target.auto&&target.buildCost&&(target.construction?.materialsDelivered||!(target.type==='bridge'&&target.variant==='wood')))refundCost(refundableConstructionCost(target));
  const foundingWellTarget=target.type==='well'&&(!State.village.founded||target.id===State.village.wellId);
  if(foundingWellTarget){
    State.combat=null;window.ConquerCombat?.restore(null);
    const borderEntries=ensureBorderEntrySelection();
    // The village goes with its founding well, later wells included (refunded).
    for(const w of State.structures)if(w.type==='well'&&w.id!==id&&!w.auto&&w.buildCost)refundCost(refundableConstructionCost(w));
    State.structures=State.structures.filter(s=>!s.auto&&!s.foundingStockyard&&s.id!==id&&s.type!=='well');
    window.ConquerEconomy?.reset?.();State.resources={...PROVISIONAL_RESOURCES};
    State.village={name:null,wellId:null,founded:false,growthVersion:3,accessRoadVersion:0,growthStep:0,nextGrowthDay:null,roadPlan:null,roadPlanVersion:0,borderEntries,baseRoadAngle:null};
  }else{
    State.structures=State.structures.filter(s=>s.id!==id&&s.accessFor!==id&&s.repairFor!==id&&s.gateFor!==id&&s.wellFor!==id&&s.branchTargetId!==id&&s.parentId!==id&&s.leanWallId!==id);
    if(target.type==='well'){
      // A later well: its main road goes with it; the centre role falls back to the founding well.
      if(State.village.centerWellId===id)delete State.village.centerWellId;
      State.village.deletedMainRoutes=(State.village.deletedMainRoutes||[]).filter(r=>r!==wellMainRouteId(target));
      invalidateUrbanGeometry();window.ConquerCombat?.invalidateRoutes?.();
    }
  }
  if(target.type==='tower')window.ConquerSiege?.syncAutoMastio?.();
  reconcileTowerSecondaryBranches(Infinity,true);
  if(State.selectedId===id||removedChildren.some(child=>child.id===State.selectedId))State.selectedId=null;
  if(isCivicAnnex(target)&&State.structures.some(s=>s.id===target.parentId))State.selectedId=target.parentId;
  if(isCivicAnnex(target)||removedChildren.length||['church','tavern'].includes(target.type))invalidateUrbanGeometry();
  renderFunctionPanel();
  const deletedLayers=new Set([...structureSceneLayers(target),'ground','base']);
  markDirty(true,[...deletedLayers]);
  draw()
}
function pointerScreen(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
function pointerWorld(e){const p=pointerScreen(e);return s2w(p.x,p.y)}
function normalizeTowerAngle(a){return normalizeStructureAngle(a)}
function turnTower(target,delta,label){
  if(!target||target.type!=='tower')return false;
  const angle=snapStructureAngle((Number(target.angle)||0)+delta);
  const verdict=window.ConquerPlacement?.check({...target,angle},{ignoreId:target.id,checkCost:false});
  if(verdict&&!verdict.ok){status('Rotation blocked: '+verdict.reason);return false}

  applyStructureRotation(target,angle);
  if(target.parentTowerId&&target.shape==='square'){
    target.orientationOffset=snapStructureAngle((Number(target.orientationOffset)||0)+delta);
  }

  // A parent rotation carries its attached subtorri; wall sockets are rebuilt
  // against the new tower footprint/facing using the existing collider protocol.
  syncSubtowerTree(target.id);
  target.wallColliderSyncSignature=null;
  syncCompletedTowerWallColliders(true);

  // Service roads are derived from the actual tower entrance/facing.
  rebuildTowerSecondaryBranch(target,true);

  invalidateCastleColliderGeometry(target);
  markStructureDirty(target);
  renderFunctionPanel();
  draw();
  status(label);
  return true;
}
function turnGate(target,delta,label='Gate rotated'){
  if(!target||target.type!=='gate')return false;
  const angle=snapStructureAngle((Number(target.angle)||0)+delta);
  const verdict=window.ConquerPlacement?.check({...target,angle},{ignoreId:target.id,checkCost:false});
  if(verdict&&!verdict.ok){status('Rotation blocked: '+verdict.reason);return false}
  applyStructureRotation(target,angle);

  // Gate front is semantic: rotation carries its attached front subtorri.
  syncSubtowerTree(target.id);

  invalidateCastleColliderGeometry(target);
  markStructureDirty(target);
  renderFunctionPanel();
  draw();
  status(label);
  return true;
}
function flipGate(target){return turnGate(target,Math.PI,'Gate front flipped')}
function rotatePointStructure(target,steps=1){
  if(!target||!['house','market','tavern','church','training','plaza','townhall','guild','bargello','balivo','civicAnnex','loggingCamp','quarry','mine','windmill'].includes(target.type))return false;
  if(civicAnnexChildren(target.id).length){status('Remove annexes before rotating the parent complex');return false;}
  const oldAngle=Number(target.angle)||0,next=snapStructureAngle(oldAngle+STRUCTURE_ANGLE_STEP*steps);
  const candidate={...target,angle:next,rotationStep:structureRotationStep(next)};
  // Rotation is a structural edit. Ignore the current footprint and the former
  // resource cost, but never ignore nearby occupied geometry or terrain.
  const verdict=window.ConquerPlacement?.check(candidate,{ignoreId:target.id,checkCost:false,includeAuto:target.auto});
  if(verdict&&!verdict.ok){status('Rotation blocked: '+verdict.reason);return false}
  // The long row of a merged lot (LOT-MERGE) must stay inside its parcel.
  if(target.mergedLot&&!urbanLotFor(candidate,State.structures.filter(s=>s.type==='house'),undefined,true)){
    status('Rotation blocked: the row would leave its lot');return false;
  }
  applyStructureRotation(target,next);
  if(isPlacementFoundationBuilding(target)){
    const foundation=placementFoundationProfile(target);
    if(foundation){target.groundZ=foundation.baseZ;target.foundationMinZ=foundation.minZ;target.foundationVersion=1}
  }else if(window.ConquerIndustries?.is(target)){
    target.groundZ=window.ConquerIndustries.validate(target).ground;
  }else{
    target.groundZ=linearBuildGroundZ(target);
  }
  if(target.type==='house')invalidateUrbanGeometry();
  markStructureDirty(target,true,true);
  renderFunctionPanel();draw();
  status(structureLabel(target)+' · rotated '+Math.round(target.angle*180/Math.PI)%360+'°');
  return true;
}

