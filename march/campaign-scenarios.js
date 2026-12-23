'use strict';
// CONQUER campaign scenarios: hand-written descriptors for march/campaign-engine.js (data only, no logic).
// The engine never depends on this file. Format: 'conquer.campaign.descriptor' v1 (docs/campaign.md);
// player-facing names are Italian. get(id) returns a deep copy, so callers may edit it freely.
(function(root){
  function deepFreeze(o){
    if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const k of Object.keys(o))deepFreeze(o[k]);}
    return o;
  }
  const capitalStock={population:200,food:3000,wood:400,gold:1500,equipment:120,horses:20};
  const townStock={population:80,food:1200,wood:150,gold:300,equipment:20,horses:4};
  const capitalGarrison=[{role:'levySpear',men:20},{role:'infantry',men:15},{role:'archer',men:15}];
  const townGarrison=[{role:'levySpear',men:20}];
  const host=[{role:'levySpear',men:20},{role:'infantry',men:15},{role:'archer',men:15}];
  // «La Valle del Guado»: two houses facing each other across the marsh ford. Every value is provisional.
  const VALLE_DEL_GUADO=deepFreeze(JSON.parse(JSON.stringify({
    format:'conquer.campaign.descriptor',formatVersion:1,id:'valle-del-guado',name:'La Valle del Guado',playerFactionId:'azure',
    factions:[
      {id:'azure',name:'Casa Azzurra',livery:{main:'#2f5fb3',alt:'#e8dcc0'}},
      {id:'crimson',name:'Casa Vermiglia',livery:{main:'#a8322d',alt:'#e3c26b'}}
    ],
    regions:[
      {id:'altopiano',name:'Altopiano',terrain:'hills',x:1,y:3},
      {id:'pratolungo',name:'Pratolungo',terrain:'plains',x:3,y:2},
      {id:'selvascura',name:'Selvascura',terrain:'forest',x:3,y:5},
      {id:'guadonero',name:'Guadonero',terrain:'marsh',x:5,y:2},
      {id:'collerosso',name:'Colle Rosso',terrain:'hills',x:5,y:5},
      {id:'montevetta',name:'Montevetta',terrain:'mountains',x:7,y:3}
    ],
    roads:[
      {a:'altopiano',b:'pratolungo',leagues:8},
      {a:'altopiano',b:'selvascura',leagues:8},
      {a:'pratolungo',b:'selvascura',leagues:4},
      {a:'pratolungo',b:'guadonero',leagues:8},
      {a:'selvascura',b:'collerosso',leagues:10},
      {a:'guadonero',b:'collerosso',leagues:4},
      {a:'guadonero',b:'montevetta',leagues:6},
      {a:'collerosso',b:'montevetta',leagues:6}
    ],
    settlements:[
      {id:'roccalta',name:'Roccalta',regionId:'altopiano',factionId:'azure',capital:true,stock:capitalStock,garrison:capitalGarrison},
      {id:'borgoprati',name:'Borgo dei Prati',regionId:'pratolungo',factionId:'azure',stock:townStock,garrison:townGarrison},
      {id:'castagneto',name:'Castagneto',regionId:'selvascura',factionId:'azure',
        stock:{population:60,food:800,wood:500,gold:200,equipment:10,horses:2},garrison:townGarrison},
      {id:'torreguado',name:'Torre del Guado',regionId:'guadonero',factionId:'crimson',
        stock:{population:60,food:700,wood:150,gold:250,equipment:10,horses:2},garrison:townGarrison},
      {id:'rocca-rossa',name:'Rocca Rossa',regionId:'collerosso',factionId:'crimson',stock:townStock,garrison:townGarrison},
      {id:'vettalta',name:'Vettalta',regionId:'montevetta',factionId:'crimson',capital:true,stock:capitalStock,garrison:capitalGarrison}
    ],
    armies:[
      {id:'azure-host',name:'Oste Azzurra',factionId:'azure',regionId:'altopiano',regiments:host},
      {id:'crimson-host',name:'Oste Vermiglia',factionId:'crimson',regionId:'montevetta',regiments:host}
    ]
  })));
  const SCENARIOS=Object.freeze({'valle-del-guado':VALLE_DEL_GUADO});
  const ids=Object.freeze(['valle-del-guado']);
  function get(id){
    return typeof id==='string'&&Object.hasOwn(SCENARIOS,id)?JSON.parse(JSON.stringify(SCENARIOS[id])):null;
  }
  const api=Object.freeze({ids,get});
  root.ConquerCampaignScenarios=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
