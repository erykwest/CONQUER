'use strict';
// Explicit troop identity shared by the tactical renderer and persistent corpses.
// Uses the existing approved wardrobe painters; it does not change combat profiles.
(function(){
  // artilleryCrew: the serving men of a field engine (settlement-field-artillery.js) are unarmed.
  const TYPES={levySpear:'levySpear',infantry:'pikeman',levyArcher:'levyArcher',archer:'archer',crossbowman:'crossbowman',manAtArms:'manAtArms',knight:'knight',artilleryCrew:'unarmed'};
  // A crossbowman (profile 'crossbow', settlement-combat-rules.js) without a troop role is drawn as one.
  function typeOf(u,fallback){return TYPES[u?.troopRole]||(u?.profile==='crossbow'?'crossbowman':u?.profile==='javelin'?'javelinman':u?.profile==='horseArcher'?'horseArcher':fallback)}
  // Levies wear one of three plain tunics (brown, beige, grey): three looks per levy role instead
  // of one per man, so a battle needs a few dozen figure tiles for its levies, not thousands
  // (CAMPAL-BATTLE). [tunic, trim]; the variant also stands in for the face (lookId).
  const LEVY_TUNICS=Object.freeze([
    Object.freeze({name:'marrone',colors:Object.freeze(['#7a5232','#4f3925'])}),
    Object.freeze({name:'beige',colors:Object.freeze(['#c9b48c','#7d6a4c'])}),
    Object.freeze({name:'grigio',colors:Object.freeze(['#8b8880','#57554f'])})]);
  const isLevy=role=>role==='levySpear'||role==='levyArcher';
  const hashOf=id=>typeof peasantHash==='function'?peasantHash(id):[...String(id)].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7);
  function levyTunic(lookId){return LEVY_TUNICS[hashOf(lookId)%LEVY_TUNICS.length]}
  // The look a levy of that role and id is drawn with (alive and as a corpse).
  function levyLook(role,lookId){
    const index=hashOf(lookId)%LEVY_TUNICS.length,tunic=LEVY_TUNICS[index],id=role+':tunic-'+index;
    const kind=role==='levyArcher'?'artisan':'peasant',colors=tunic.colors.slice();
    const outfit=typeof levyOutfit==='function'?levyOutfit({id,kind,sex:'male',age:'adult',colors}):undefined;
    return{lookId:id,colors,outfit};
  }
  // One look object per unit, rebuilt only when what it is made of changes (or once a game day,
  // for the season's clothes): the tile key signs the object once (settlement-combat-anim.js).
  const looks=new WeakMap();
  function lookOf(u){
    const day=Math.floor(window.State?.clock?.day||0);
    const parts=[u.troopRole,u.lookId||u.id,!!u.standardBearer,u.wardrobeColors,u.equipment,u.manAtArmsKit,u.wardrobeOutfit,day];
    const cached=looks.get(u);
    if(cached&&cached.parts.every((v,i)=>v===parts[i]))return cached.look;
    const look={troopRole:u.troopRole,lookId:u.lookId||u.id,standardBearer:!!u.standardBearer,colors:u.wardrobeColors?.slice(),
      equipment:u.equipment?{...u.equipment}:null,kit:u.manAtArmsKit?{...u.manAtArmsKit}:null,
      outfit:u.wardrobeOutfit?JSON.parse(JSON.stringify(u.wardrobeOutfit)):undefined};
    if(isLevy(u.troopRole))Object.assign(look,levyLook(u.troopRole,u.lookId||u.id));
    looks.set(u,{parts,look});
    return look;
  }
  function levyDot(look,p,z,view,livery){
    const kind=look?.troopRole==='levyArcher'?'artisan':'peasant';
    const pal=window.ConquerWardrobe?.classPalette(kind)||['#8c6b3f','#7d7a72','#5d4a32'];
    const dot={id:look?.lookId||'levy',kind,age:'adult',sex:'male',p,z,view,
      colors:look?.colors||[pal[0],pal[2]||pal[1]],livery};
    dot.outfit=look?.outfit||levyOutfit(dot);
    if(livery)dot.outfit={...dot.outfit,heraldry:{c1:livery.main,c2:livery.alt}};
    return dot;
  }
  function drawLevy(p,z,type,id,livery,look,view='S',bodyOnly=false){
    const dot=levyDot({...look,troopRole:type,lookId:look?.lookId||id},p,z,view,livery);
    if(bodyOnly)drawVillagerFigureUnmasked(dot,'none',1,view);
    else drawLevyFigureUnmasked(dot);
  }
  function kitOf(u){return u?.kit||manAtArmsKit(u?.lookId||u?.id||'manAtArms')}
  window.ConquerCombatAppearance={TYPES,typeOf,lookOf,levyDot,drawLevy,kitOf,LEVY_TUNICS,levyTunic,levyLook};
})();
