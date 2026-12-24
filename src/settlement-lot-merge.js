'use strict';
// CONQUER lot merging (LOT-MERGE, D-LOT-MERGE-261224): when the village finds no room for new
// houses, two neighbouring families of the same class join their parcels. The two houses are
// rebuilt as one row of two dwellings, both families stay, and the parcel takes in the leftover
// land around it. Geometry: urbanMergedLotFor (settlement-urban.js); plan of the row: houseRow
// (settlement-core.js); trigger: processVillageGrowth (settlement-world.js).
//
// A merged house is ONE structure (the id of one of the two houses) with
//   mergedLot = {version, families:2, sites:[the two former houses: id, x, y, w, h, angle], row:{w:[l,r],h}}
//   householdResidents = the people of both houses.
// During the works construction.upgrade = {before, merge:true, absorbed}: cancelling them brings
// both houses back (deleteStructure → restore). Once finished it is final.
//
// The same parcel serves ONE family that takes a neighbouring lot, any number of times and for any
// class (nobles who buy and expand): annex(owner, other) says whether it can and gives the
// mergedLot to store, {version, families:1, sites:[two or more]}, without a row: the owner's house
// stays as it is. It changes nothing: who buys, when, and where the other family goes is the caller's.
(() => {
  const RULES=Object.freeze({
    misses:3,        // growth pulses in a row that found no place for a new house
    maxTier:3        // two families share a row on L1–L3; a noble takes the whole lot instead (annex)
  });
  const all=()=>State.structures||[];
  const tierOf=h=>window.ConquerSocialClasses?.tierOfHouse?.(h)??houseLevel(h);
  const residents=h=>window.ConquerSocialClasses?.capacity?.(h)??houseLevel(h)*3;
  const isMerged=h=>!!(typeof urbanMergedSites==='function'&&urbanMergedSites(h));
  // How many families a house is for: the only place that answers it.
  const familiesOf=h=>isMerged(h)?Math.max(1,Math.floor(Number(h.mergedLot.families)||(h.mergedLot.row?2:1))):1;
  // Pairs whose works the lord cancelled: the village does not try them again.
  const pairKey=(a,b)=>[String(a.id),String(b.id)].sort().join('|');
  const refused=(a,b)=>!!State.village?.refusedMerges?.includes(pairKey(a,b));
  const working=()=>all().find(s=>s.construction?.upgrade?.merge&&underConstruction(s))||null;
  // Shops, inn posts and journeys that name this house: at most one of the two may have any, and
  // that house keeps its id.
  function ties(h){
    const c=window.ConquerCommerce?.state?.();if(!c)return 0;
    const id=String(h.id),hand=window.ConquerSocialClasses?.householdHeadIds?.(h)?.[1];
    return(c.shops?.[id]?1:0)+Object.values(c.services||{}).filter(s=>String(s.operatorHouseId)===id).length+
      Object.values(c.journeys||{}).filter(j=>String(j.sourceHouseId)===id&&j.status!=='departed').length+
      (hand&&window.ConquerCommerce?.hireOf?.(hand)?1:0);
  }
  // A flock or a fishing boat belongs to the house's id: that house keeps it, and two flocks stay two.
  const herds=h=>['goat','shepherd'].includes(window.ConquerLivestock?.lotKindForHouse?.(h))?1:0;
  const trade=h=>herds(h)||(window.ConquerFishers?.isFisher?.(h)?1:0);
  // Why a house cannot take part on its own account (null: it can).
  function houseBlocker(h){
    if(h?.type!=='house')return'non è una casa';   // hand-placed houses follow the same rules
    if(isMerged(h))return'lotto già unito';
    if(underConstruction(h)||h.destroyed||h.abandoned)return'casa non abitabile';
    // The record exists at full health too, once anyone has looked at the house (ConquerSiege.integrity).
    if(h.siegeIntegrity?.core&&Number(h.siegeIntegrity.core.hp)<Number(h.siegeIntegrity.core.max))return'casa danneggiata';
    if(h.vacant||residents(h)<=0)return'casa vuota';
    if(tierOf(h)>RULES.maxTier)return'un nobile non divide il lotto con un\'altra famiglia';
    if(window.ConquerMigration?.state?.()?.travellers?.some(t=>t.kind!=='leave'&&String(t.houseId)===String(h.id)))return'famiglia in viaggio';
    return null;
  }
  function mainRoutes(lot,routes){return new Set(urbanLotRoadFrontages(lot).map(f=>routes.get(f.roadId)).filter(Boolean))}
  const sitesOf=h=>urbanMergedSites(h)||[site(h)];
  const site=h=>({id:h.id,x:h.x,y:h.y,w:h.w,h:h.h,angle:h.angle||0});
  // Where the row stands: along the parcel's main-road side, as near as possible to the two old
  // houses and at their distance from the street. Spots are tried from the best one down.
  function placeRow(house,a,b,core){
    const xs=core.map(p=>p.x),ys=core.map(p=>p.y),x0=Math.min(...xs)-1,x1=Math.max(...xs)+1,y0=Math.min(...ys)-1,y1=Math.max(...ys)+1;
    const roads=all().filter(s=>s.type==='road'&&s.accessFor!==a.id&&s.accessFor!==b.id&&!(s.routeId&&underConstruction(s))&&
      Math.max(s.a.x,s.b.x)>=x0&&Math.min(s.a.x,s.b.x)<=x1&&Math.max(s.a.y,s.b.y)>=y0&&Math.min(s.a.y,s.b.y)<=y1);
    const da=houseFootprintDimensions(a),db=houseFootprintDimensions(b),deepest=Math.max(da.h,db.h);
    const mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2},n=urbanArea(core)>=0?1:-1,spots=[];
    for(const f of urbanLotRoadFrontages({points:core})){
      const inward={x:-f.uy*n,y:f.ux*n},angle=snapStructureAngle(Math.atan2(f.uy,f.ux));
      const depth=p=>(p.x-f.a.x)*inward.x+(p.y-f.a.y)*inward.y,wish=(depth(a)+depth(b))/2;
      const at=(mid.x-f.a.x)*f.ux+(mid.y-f.a.y)*f.uy;
      for(const h of new Set([deepest,Math.min(da.h,db.h)]))for(let i=-8;i<=8;i++)for(let j=-5;j<=5;j++){
        const along=at+i*.25,deep=wish+j*.2,p={x:f.a.x+f.ux*along+inward.x*deep,y:f.a.y+f.uy*along+inward.y*deep};
        spots.push({p,h,angle,inward,score:dist(p,mid)+Math.abs(j)*.1+(h<deepest?.1:0)});
      }
    }
    spots.sort((p,q)=>p.score-q.score);
    for(const {p,h,angle,inward} of spots){
      const ca=Math.cos(angle),sa=Math.sin(angle),x=q=>(q.x-p.x)*ca+(q.y-p.y)*sa;
      const w=x(a)<=x(b)?[da.w,db.w]:[db.w,da.w];
      const spot={x:p.x,y:p.y,angle,rotationStep:structureRotationStep(angle),
        doorSide:sa*inward.x-ca*inward.y>=0?1:-1,row:{w:w.map(v=>+v.toFixed(3)),h:+h.toFixed(3)}};
      const probe={...house,...spot,houseLevel:Math.min(2,houseLevel(house)),mergedLot:{...house.mergedLot,row:spot.row}};
      const parts=houseFootprintParts(probe).map(q=>q.points);
      if(parts.every(poly=>poly.every(q=>urbanContains(core,q,.16)))&&
        !parts.some(poly=>roads.some(r=>roadTouchesPolygon(r,poly,.1))))return spot;
    }
    return null;
  }
  // The parcel `keep` would have with the lot of `other` too: {lot, area, gain, sites} or {reason}.
  function join(keep,other,known=null){
    const lots=known?.lots||urbanLots(),A=lots.find(l=>l.houseId===keep.id),B=lots.find(l=>l.houseId===other.id);
    if(!A||!B)return{reason:'casa senza lotto'};
    if(urbanSharedBoundary(A.points,B.points)<URBAN_MERGE.minShared-1e-6)return{reason:'confine comune troppo corto'};
    const sites=[...sitesOf(keep),...sitesOf(other)],own=sites.map(s=>s.id);
    const house={...keep,mergedLot:{version:1,families:1,sites}};
    const list=all().filter(s=>s.type==='house'&&!own.includes(s.id)||(s.type==='tavern'||s.type==='church')&&!underConstruction(s)).concat(house);
    const lot=urbanMergedLotFor(house,list,primaryRoadList(),false,sites.length===2?[A.points,B.points]:null);
    const area=p=>Math.abs(urbanArea(p)),before=area(A.core||A.points)+area(B.core||B.points);
    // A sliver given back to a neighbour is fine; a shape that costs the families land is not.
    if(!lot||area(lot.core)<before*.98)return{reason:'la forma unita tocca altri lotti, strade o edifici'};
    const paths=all().filter(s=>s.type==='road'&&!s.routeId&&!own.includes(s.accessFor));
    if(urbanRoadsTouch(lot.core,paths)||
      all().some(s=>s.type==='field'&&dist(s,house)<20&&urbanPolygonsOverlap(lot.core,fieldPoints(s))))
      return{reason:'la forma unita tocca un accesso o un campo'};
    return{lot,house,sites,area:before,gain:area(lot.points)-area(A.points)-area(B.points)};
  }
  // One family takes the neighbouring lot (nobles who expand), again and again if it likes:
  // {ok:true, lot, area, gain, mergedLot} or {ok:false, reason}. Pure: nothing changes in the village.
  function annex(owner,other){
    const no=reason=>({ok:false,reason});
    if(owner?.type!=='house'||other?.type!=='house'||owner.id===other.id)return no('servono due case');
    if([owner,other].some(h=>underConstruction(h)||h.destroyed||h.abandoned))return no('casa non abitabile');
    if(familiesOf(owner)!==1)return no('il lotto è già di più famiglie');
    const j=join(owner,other);if(j.reason)return no(j.reason);
    return{ok:true,lot:j.lot,area:j.area,gain:j.gain,mergedLot:j.house.mergedLot};
  }
  // Whether two families can join their lots in a row: {ok:true, keep, absorb, lot, gain} or {ok:false, reason}.
  function assess(a,b,known=null){
    const no=reason=>({ok:false,reason});
    if(!a||!b||a.id===b.id)return no('servono due case');
    for(const h of [a,b]){const why=houseBlocker(h);if(why)return no(why)}
    if(refused(a,b))return no('unione già annullata dal signore');
    if(tierOf(a)!==tierOf(b)||houseLevel(a)!==houseLevel(b))return no('ceti diversi');
    const ta=ties(a),tb=ties(b);
    if(ta&&tb)return no('entrambe hanno una bottega o un incarico');
    const wa=trade(a),wb=trade(b);
    const keep=ta?a:tb?b:wa!==wb?(wa?a:b):String(a.id)<String(b.id)?a:b,absorb=keep===a?b:a;
    const j=join(keep,absorb,known);if(j.reason)return no(j.reason);
    const lots=known?.lots||urbanLots(),routes=known?.routes||new Map(primaryRoadList(true).map(r=>[r.id,r.routeId]));
    const [ra,rb]=[a,b].map(h=>mainRoutes(lots.find(l=>l.houseId===h.id),routes));
    if(![...ra].some(r=>rb.has(r)))return no('non sulla stessa strada principale');
    return{ok:true,keep,absorb,house:j.house,lot:j.lot,area:j.area,gain:j.gain};
  }
  // The same with the place of the row: what begin() needs.
  function plan(a,b){return settle(assess(a,b))}
  function settle(p){
    if(!p.ok)return p;
    const spot=placeRow(p.house,p.keep,p.absorb,p.lot.core);
    return spot?{...p,spot}:{ok:false,reason:'nessun posto per la casa a schiera'};
  }
  // Every pair that can merge now, the one that recovers most land first.
  function candidates(){
    const lots=urbanLots(),routes=new Map(primaryRoadList(true).map(r=>[r.id,r.routeId]));
    const hs=all().filter(h=>!houseBlocker(h)),out=[];
    for(let i=0;i<hs.length;i++)for(let j=i+1;j<hs.length;j++){
      if(dist(hs[i],hs[j])>7.5||tierOf(hs[i])!==tierOf(hs[j]))continue;
      const p=assess(hs[i],hs[j],{lots,routes});if(p.ok)out.push(p);
    }
    return out.sort((p,q)=>q.gain-p.gain||(String(p.keep.id)<String(q.keep.id)?-1:1));
  }
  // Opens the works of an accepted plan.
  function begin(p){
    if(!p?.ok||!p.spot||working())return false;
    const {keep,absorb,spot}=p,before=structureUpgradeSnapshot(keep),absorbed=structureUpgradeSnapshot(absorb);
    const people=residents(keep)+residents(absorb),flocks=herds(keep)+herds(absorb),{row,...place}=spot;
    State.structures=State.structures.filter(s=>s.id!==absorb.id&&!(s.type==='road'&&(s.accessFor===keep.id||s.accessFor===absorb.id)));
    Object.assign(keep,place,{householdResidents:people,mergedLot:{version:1,families:2,sites:[site(before),site(absorbed)],row,...(flocks>1?{herds:flocks}:{})}});
    delete keep.siegeIntegrity;
    if(State.selectedId===absorb.id)State.selectedId=keep.id;
    invalidateUrbanGeometry();
    if(!keep.auto&&houseLevel(keep)>=3)keep.urbanRedeveloped=true;   // streetfront houses, as in changeHouseDensity
    // The families' own works, also for a hand-placed house: timed, never the lord's site.
    const auto=keep.auto;keep.auto=true;
    beginStructureUpgrade(keep,before,null,BUILD_DAYS.house);
    if(auto===undefined)delete keep.auto;else keep.auto=auto;
    if(keep.construction?.upgrade)Object.assign(keep.construction.upgrade,{merge:true,absorbed});
    if(typeof markStructureDirty==='function')markStructureDirty(keep);
    window.__conquerAnalytics?.event('LOT_MERGE',{keep:keep.id,absorb:absorb.id,gain:+p.gain.toFixed(2)});
    return true;
  }
  // Cancelled works: the kept house is already back (deleteStructure); bring back the other one.
  function restore(house,absorbed){
    if(!absorbed||all().some(s=>s.id===absorbed.id))return false;
    State.structures.push(absorbed);
    if(State.village)State.village.refusedMerges=[...(State.village.refusedMerges||[]),pairKey(house,absorbed)].slice(-60);
    State.structures=State.structures.filter(s=>!(s.type==='road'&&(s.accessFor===house.id||s.accessFor===absorbed.id)));
    invalidateUrbanGeometry();
    for(const h of [house,absorbed])ensureSettlementRoadAccess(h,true);
    return true;
  }
  // One growth pulse: called by processVillageGrowth after RULES.misses pulses without a new house.
  function grow(){
    if(working())return false;
    const welcome=tier=>window.ConquerMigration?.welcome?.(tier).ok!==false;
    for(const c of candidates()){
      if(!welcome(tierOf(c.keep)))continue;
      const p=settle(c);if(p.ok)return begin(p);
    }
    return false;
  }
  // Damaged save data never survive a load: without its sites the house is an ordinary one.
  function normalize(h){
    const m=h?.mergedLot;if(!m)return h;
    const sites=Array.isArray(m.sites)?m.sites:[],w=m.row?.w;
    const row=!m.row||Array.isArray(w)&&w.length===2&&sites.length===2&&[...w,m.row.h].every(n=>Number.isFinite(n)&&n>.3&&n<4);
    const ok=h.type==='house'&&sites.length>=2&&sites.every(s=>s&&s.id&&[s.x,s.y].every(Number.isFinite))&&
      new Set(sites.map(s=>s.id)).size===sites.length&&sites.some(s=>s.id===h.id)&&row&&(m.row||familiesOf(h)===1);
    if(!ok)delete h.mergedLot;
    return h;
  }
  window.ConquerLotMerge=Object.freeze({RULES,plan,annex,candidates,begin,restore,grow,normalize,working,familiesOf,isMerged});
})();
