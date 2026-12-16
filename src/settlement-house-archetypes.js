'use strict';
// CONQUER residential archetypes (URB-HEAT-01 follow-up): prestige L1–L4 × lot density D1–D3.
// Only 8 of the 12 theoretical combinations exist (decision 27/11/2026):
//
//        D1   D2   D3
//   L1   ✓    ✓    ✓     rural hut · cottage row · tenement
//   L2   –    ✓    ✓     shop-house · narrow shop tower
//   L3   –    ✓    ✓     merchant house · tower house
//   L4   ✓    –    –     manor
//
// An archetype is a set of RULES, not a fixed model (decision 09/12/2026, HOUSE-ARCH-03): the
// lot's own procedural plan (urbanHouseGeometry) keeps its size and shape — rows, wings, turrets
// — and the World 3D builder (settlement-house3d.js, buildArchetype) dresses each body with:
//   style     daub | town (stone ground floor, timbered plaster above) | stoneTown (two stone
//             storeys) | stone (all masonry)
//   floors    storey heights; wings take one storey less
//   jetty     0 | 'one' (first upper storey overhangs) | 'stepped' (every storey a step further)
//   party     sides of the main body left blind in stone (abutting neighbours): ['-x','+x']
//   winStep   window spacing along a wall; winMax caps windows per wall
//   roof      thatch | tile (kit gable roof, 60°)
//   shopFront wide ground openings on the door wall; plasterAlt alternates plaster tones;
//   chimney   'side' (gable stack) | 'ridge'; chimneyTall vents above dense neighbours.
// Floors summing to the plan's own wall height (L1 .95, L2–L3 1.37, L4 1.89) keep collisions,
// occlusion and L4 dormers exact; D3 storeys rise above them (preview only for now).
// Pure data, no State: CommonJS for QA, window.ConquerHouseArchetypes in the browser.
(function(root){
  const G=.65;
  const A={
    L1D1:{tier:1,density:1,label:'Capanna rurale',residents:3,
      rules:{style:'daub',floors:[.95],roof:'thatch',jetty:0,winStep:.7,winMax:2,chimney:'side'}},
    L1D2:{tier:1,density:2,label:'Schiera di casupole',residents:9,
      rules:{style:'daub',floors:[.95],roof:'thatch',jetty:0,party:['-x','+x'],winStep:.5,winMax:3,chimney:'ridge'}},
    L1D3:{tier:1,density:3,label:'Casamento',residents:16,
      rules:{style:'town',floors:[G,.6,.6],roof:'tile',jetty:'stepped',party:['-x','+x'],winStep:.38,plasterAlt:true,chimney:'ridge',chimneyTall:true}},
    L2D2:{tier:2,density:2,label:'Casa-bottega',residents:6,
      rules:{style:'town',floors:[G,.72],roof:'tile',jetty:'one',winStep:.5,shopFront:true,chimney:'ridge'}},
    L2D3:{tier:2,density:3,label:'Bottega a torre stretta',residents:8,
      rules:{style:'town',floors:[G,.6,.6],roof:'tile',jetty:'stepped',party:['-x','+x'],winStep:.38,shopFront:true,plasterAlt:true,chimney:'ridge',chimneyTall:true}},
    L3D2:{tier:3,density:2,label:'Casa mercantile',residents:10,
      rules:{style:'town',floors:[G,.72],roof:'tile',jetty:'one',winStep:.45,chimney:'ridge'}},
    L3D3:{tier:3,density:3,label:'Casa-torre',residents:12,
      rules:{style:'stoneTown',floors:[G,.6,.6,.55],roof:'tile',jetty:'stepped',party:['-x','+x'],winStep:.4,chimney:'ridge',chimneyTall:true}},
    L4D1:{tier:4,density:1,label:'Maniero',residents:14,
      rules:{style:'stone',floors:[.95,.94],roof:'tile',jetty:0,winStep:.55,chimney:'ridge'}}
  };
  for(const [k,a] of Object.entries(A))a.key=k;
  const TIERS=[1,2,3,4],DENSITIES=[1,2,3];
  const key=(tier,density)=>'L'+tier+'D'+density;
  const exists=(tier,density)=>Object.prototype.hasOwnProperty.call(A,key(tier,density));
  const get=(tier,density)=>A[key(tier,density)]||null;
  const byKey=k=>Object.prototype.hasOwnProperty.call(A,k)?A[k]:null;
  // A missing combination falls back to the nearest existing density of the same tier.
  function resolve(tier,density){
    if(exists(tier,density))return A[key(tier,density)];
    const ds=DENSITIES.filter(d=>exists(tier,d)).sort((a,b)=>Math.abs(a-density)-Math.abs(b-density)||b-a);
    return ds.length?A[key(tier,ds[0])]:null;
  }
  const api={ARCHETYPES:A,TIERS,DENSITIES,key,exists,get,byKey,resolve,list:()=>Object.keys(A)};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.ConquerHouseArchetypes=api;
})(typeof window!=='undefined'?window:null);
