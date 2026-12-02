'use strict';
// Explicit troop identity shared by the tactical renderer and persistent corpses.
// Uses the existing approved wardrobe painters; it does not change combat profiles.
(function(){
  const TYPES={levySpear:'levySpear',infantry:'pikeman',levyArcher:'levyArcher',archer:'archer',manAtArms:'manAtArms',knight:'knight'};
  function typeOf(u,fallback){return TYPES[u?.troopRole]||fallback}
  function lookOf(u){
    return {troopRole:u.troopRole,lookId:u.lookId||u.id,standardBearer:!!u.standardBearer,colors:u.wardrobeColors?.slice(),
      equipment:u.equipment?{...u.equipment}:null,kit:u.manAtArmsKit?{...u.manAtArmsKit}:null,
      outfit:u.wardrobeOutfit?JSON.parse(JSON.stringify(u.wardrobeOutfit)):undefined};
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
  window.ConquerCombatAppearance={TYPES,typeOf,lookOf,levyDot,drawLevy,kitOf};
})();
