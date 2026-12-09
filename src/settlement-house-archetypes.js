'use strict';
// CONQUER residential archetypes (URB-HEAT-01 follow-up): prestige L1–L4 × lot density D1–D3.
// Only 8 of the 12 theoretical combinations exist (decision 27/11/2026): artisans, educated
// merchants and nobles have no sparse D1 lot except the noble manor; nobles never live in D2/D3.
//
//        D1   D2   D3
//   L1   ✓    ✓    ✓     rural hut · cottage row · tenement
//   L2   –    ✓    ✓     shop-house · narrow shop tower
//   L3   –    ✓    ✓     merchant house with court · tower house
//   L4   ✓    –    –     manor with courtyard
//
// Pure data, no State: each archetype is a list of bodies in house-local units (x along the
// house angle, +y = street front, the side doorSide 1 opens on). The World 3D builder
// (settlement-house3d.js, buildArchetype) dresses them with the Blender house kit. Not wired to
// the game yet: only Asset Lab specs carry `archetype`; in-game houses keep houseLevel plans.
(function(root){
  // Storey heights: ground .65 like the townhouse floor break, uppers .6, cottage walls .95.
  const G=.65,U=.6;
  const A={
    L1D1:{tier:1,density:1,label:'Capanna rurale',residents:3,bodies:[
      {x:0,y:0,w:1.3,d:.9,floors:[.95],style:'daub',roof:'thatch',door:{face:'front',at:-.2},chimney:'side'},
      {x:.92,y:-.08,w:.55,d:.7,floors:[.7],style:'daub',roof:'thatch',ridge:'y'}]},
    // Three cottages built at different times: own widths, eaves and setbacks; the middle one turns
    // its gable to the street so the thatches read as three roofs, not one.
    L1D2:{tier:1,density:2,label:'Schiera di casupole',residents:9,bodies:[
      {x:-.82,y:0,w:.78,d:.9,floors:[.86],style:'daub',roof:'thatch',door:{face:'front',at:.05}},
      {x:0,y:.07,w:.86,d:1.0,floors:[1.0],style:'daub',roof:'thatch',ridge:'y',door:{face:'front',at:-.12},chimney:'ridge'},
      {x:.81,y:-.04,w:.76,d:.86,floors:[.9],style:'daub',roof:'thatch',door:{face:'front',at:-.05}}]},
    L1D3:{tier:1,density:3,label:'Casamento',residents:16,bodies:[
      {x:0,y:0,w:1.7,d:1.05,floors:[G,U,U],style:'town',roof:'tile',door:{face:'front',at:-.45},door2:{face:'front',at:.45},chimney:'ridge',jetty:true}]},
    L2D2:{tier:2,density:2,label:'Casa-bottega',residents:6,bodies:[
      {x:0,y:.05,w:1.1,d:1.25,floors:[G,U],style:'town',roof:'tile',ridge:'y',door:{face:'front',at:-.25},shopFront:true,chimney:'ridge',jetty:true},
      {x:0,y:-.95,w:1.0,d:.6,floors:[.75],style:'daub',roof:'tile'}]},
    L2D3:{tier:2,density:3,label:'Bottega a torre stretta',residents:8,bodies:[
      {x:0,y:0,w:.85,d:1.5,floors:[G,U,U],style:'town',roof:'tile',ridge:'y',door:{face:'front',at:.18},shopFront:true,chimney:'ridge',jetty:true}]},
    L3D2:{tier:3,density:2,label:'Casa mercantile con corte',residents:10,bodies:[
      {x:-.3,y:.25,w:1.9,d:1.0,floors:[G,U,.5],style:'town',roof:'tile',door:{face:'front',at:-.35},chimney:'ridge',jetty:true},
      {x:.95,y:-.75,w:.85,d:1.1,floors:[G,U],style:'town',roof:'tile',ridge:'y'}],
      walls:[[{x:-1.25,y:-.25},{x:-1.25,y:-1.3},{x:.52,y:-1.3}]]},
    L3D3:{tier:3,density:3,label:'Casa-torre',residents:12,bodies:[
      {x:-.35,y:0,w:1.2,d:1.05,floors:[G,U,U],style:'town',roof:'tile',door:{face:'front',at:-.15},chimney:'ridge',jetty:true,party:['+x']},
      {x:.62,y:-.05,w:.8,d:.8,floors:[G,U,U,U,.55],style:'stone',roof:'pyramid'}]},
    L4D1:{tier:4,density:1,label:'Maniero con corte',residents:14,bodies:[
      {x:0,y:.4,w:2.5,d:1.15,floors:[.75,.7],style:'stone',roof:'slate',door:{face:'front',at:.2},chimney:'ridge'},
      {x:-1.6,y:-.25,w:1.0,d:2.0,floors:[.75,.7],style:'town',roof:'slate',ridge:'y',chimney:'ridge'},
      {x:1.42,y:1.05,r:.36,floors:[.75,.7,.7],style:'stone',roof:'cone',round:true}],
      walls:[[{x:-1.1,y:-1.25},{x:1.45,y:-1.25},{x:1.45,y:-.17}]]}
  };
  const TIERS=[1,2,3,4],DENSITIES=[1,2,3];
  const key=(tier,density)=>'L'+tier+'D'+density;
  const exists=(tier,density)=>Object.prototype.hasOwnProperty.call(A,key(tier,density));
  const get=(tier,density)=>A[key(tier,density)]||null;
  // An existing-but-missing combination falls back to the nearest density of the same tier.
  function resolve(tier,density){
    if(exists(tier,density))return A[key(tier,density)];
    const ds=DENSITIES.filter(d=>exists(tier,d)).sort((a,b)=>Math.abs(a-density)-Math.abs(b-density)||b-a);
    return ds.length?A[key(tier,ds[0])]:null;
  }
  const api={ARCHETYPES:A,TIERS,DENSITIES,key,exists,get,resolve,list:()=>Object.keys(A)};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.ConquerHouseArchetypes=api;
})(typeof window!=='undefined'?window:null);
