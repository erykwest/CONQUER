/* CONQUER visual asset catalogue: native model registries + actual repository art.
 * Static art comes from the generated manifest (src/asset-manifest.js). Models are read at runtime.
 * Fortifications are built by the game itself in a sandboxed engine frame (index.html?assetlab=1).
 * Schematic entries are explicitly labelled, never passed off as game renders.
 */
(function(){
  'use strict';
  const byId=id=>document.getElementById(id);
  const gallery=byId('assetGallery'),filters=byId('assetCategoryFilters'),details=byId('assetDetail');
  if(!gallery||!filters||!details)return;
  const STATIC_FILES=window.CONQUER_ASSET_FILES||[],ROTATION_SETS=window.CONQUER_ASSET_ROTATIONS||{};
  const CATEGORY_ORDER=['Tutti','Edifici','Fortificazioni','Produzione','Popolazione','Truppe','Fauna','Veicoli','Assedio','Eventi','Natura','Scatter','Interni','Componenti','Araldica','Territorio','Interfaccia'];
  const MODEL_SOURCES=[
    {global:'ConquerCivicModels',collection:'models',category:'Edifici',family:'Edifici civili'},
    {global:'ConquerIndustryModels',collection:'models',category:'Produzione',family:'Industrie'},
    {global:'ConquerStorageYard',collection:'models',category:'Produzione',family:'Piazzali e magazzini'},
    {global:'ConquerScatterModel',collection:'assets',category:'Scatter',family:'Oggetti ambientali'},
    {global:'ConquerWagonModel',collection:'parts',category:'Veicoli',family:'Componenti dei carri'},
    {global:'ConquerSiegeModel',collection:'engines',category:'Assedio',family:'Macchine d’assedio'},
    {global:'ConquerShipModels',collection:'lab',category:'Veicoli',family:'Navi'},
    {global:'ConquerFishingModels',collection:'models',category:'Produzione',family:'Pescatori'},
    {global:'ConquerShipyardModels',collection:'models',category:'Produzione',family:'Cantiere navale'},
    {global:'ConquerWatersideModels',collection:'models',category:'Territorio',family:'Riva e approdi'},
    {global:'ConquerEventModels',collection:'models',category:'Eventi',family:'Eventi e accampamenti'},
    {global:'ConquerCampScenes',collection:'models',category:'Eventi',family:'Bivacchi (composizioni)'},
    {global:'ConquerHouseModels',collection:'models',category:'Edifici',family:'Kit case'},
    {global:'ConquerFurnitureModel',collection:'pieces',category:'Interni',family:'Arredi del cutaway'},
    // ARTE (ART-251105-01): graphic archetypes of paintings, tapestries and sculptures, one family per kind.
    {global:'ConquerArtModels',collection:'pieces',category:'Interni',family:'Opere d’arte'},
    // Elements a room adds to the outside of its building (ROOM_EXTERIOR, settlement-room-exterior.js).
    // Blender parts listed under Edifici, as the house kit: Fortificazioni holds only engine meshes and
    // Componenti only architectural texture files (qa/asset-catalog-browser.mjs).
    {global:'ConquerGarderobeModels',collection:'models',category:'Edifici',family:'Elementi esterni delle stanze'},
    {global:'ConquerDovecoteModels',collection:'models',category:'Edifici',family:'Colombaia (lanterna sul tetto)'},
    {global:'ConquerBelfryModels',collection:'models',category:'Edifici',family:'Elementi esterni delle stanze'},
    {global:'ConquerMewsModels',collection:'models',category:'Edifici',family:'Elementi esterni delle stanze'},
    // Signal-fire pyre on a flat tower deck (MIL-RES-01, settlement-soldiers.js).
    {global:'ConquerPyreModels',collection:'models',category:'Edifici',family:'Elementi esterni delle stanze'},
    // Wall-walk stairs (BC-251105-01/02, settlement-wall-stairs.js): timber and masonry flight, rise 1 U.
    {global:'ConquerWallStairModels',collection:'models',category:'Edifici',family:'Scale ai camminamenti'},
    // Ramps and hill stairways (BC-251105-12/13): parametric pieces shown against a model cliff.
    {global:'ConquerSlopewayModels',collection:'models',category:'Territorio',family:'Rampe e scalinate'},
    // Regional 3D map tokens (lab/3dregionmap.html): village, castle, pier, ship, troops, < 100 tris each.
    {global:'ConquerRegionTokenModels',collection:'models',category:'Territorio',family:'Mappa regionale (token)'}
    // Timber fortifications (ConquerWoodFortModels) are listed as engine meshes under Fortificazioni.
  ];
  const SUBJECTS=[
    ['villager','Popolano','Popolazione','Civili'],
    ['spearman','Fanteria / guardia','Truppe','Militari'],['pikeman','Picchiere (squadra)','Truppe','Militari'],['herald','Araldo del reggimento (stendardo)','Truppe','Militari'],['manAtArms',"Uomo d'arme (L3)",'Truppe','Militari'],['archer','Arciere','Truppe','Militari'],['crossbowman','Balestriere','Truppe','Militari'],['javelinman','Fante leggero (giavellotti)','Truppe','Militari'],
    ['knight','Cavaliere','Truppe','Militari'],['wagon','Carro animato 2D','Veicoli','Carri'],
    // FOOT-VIEWS: the same foot soldiers in the eight views (E SE S SW / W NW N NE).
    ...[['spearman','Fanteria / guardia'],['pikeman','Picchiere'],['herald','Araldo'],['manAtArms',"Uomo d'arme"],['archer','Arciere'],['crossbowman','Balestriere'],['javelinman','Fante leggero'],['knight','Cavaliere a piedi']]
      .map(([k,name])=>['foot8:'+k,name+' · 8 viste','Truppe','Militari · 8 viste']),
    // DYING-CARDS: a fallen foot soldier as his World3D card shows him while he fades out (fallen
    // over, no blood of his own: the gore pool is a ground decal), in the eight views.
    ...[['spearman','Fanteria / guardia'],['pikeman','Picchiere'],['manAtArms',"Uomo d'arme"],['archer','Arciere'],['crossbowman','Balestriere'],['javelinman','Fante leggero']]
      .map(([k,name])=>['fall8:'+k,name+' caduto · 8 viste','Truppe','Militari · caduti']),
    // CIVIL-VIEWS: civilians of the four classes, a child, an L4 lady and the levy in the eight views.
    ...[['peasant','Popolano L1'],['artisan','Artigiana L2'],['merchant','Mercante L3'],['elite','Nobile L4'],['lady','Dama L4'],['child','Bambino'],['levySpear','Leva (lancia)'],['levyBow','Leva (arco)']]
      .map(([k,name])=>['civil8:'+k,name+' · 8 viste','Popolazione','Civili · 8 viste']),
    ['wagon3d','Carro animato 3D','Veicoli','Carri'],
    // The in-game 2D horse (settlement-animals.js) and everything that rides or pulls with it.
    ['horse2d','Cavallo 2D (passo)','Fauna','Cavalli 2D'],['horse2dGraze','Cavallo 2D (pascola)','Fauna','Cavalli 2D'],
    ['knight2d','Cavaliere a cavallo 2D','Truppe','Cavalli 2D'],['messenger2d','Messaggero a cavallo 2D','Truppe','Cavalli 2D'],['horseArcher2d','Arciere a cavallo 2D (cavalleria leggera)','Truppe','Cavalli 2D'],
    // The knight with his sword drawn in a standing melee (decision 21/12/2026): guard, wind-up, cut.
    ['knightSword2d','Cavaliere con la spada (mischia) 2D','Truppe','Cavalli 2D'],
    // The horse killed under its rider (decision 22/12/2026): it collapses nose first and rolls, the
    // rider is thrown over its head, lands head first and slides: five moments of the fall.
    ['knightHorseKill2d','Cavallo ucciso, cavaliere sbalzato 2D','Truppe','Cavalli 2D'],
    // HERALDIC STANDARDS (09/12/2026): each role's regiment standard, realm's arms, in the eight views
    // of its bearer (the herald's card turns), and every shape in the factions' arms.
    ...[['levySpear','leve · lancia'],['levyArcher','leve · arco'],['infantry','fanteria / picche'],['archer','arcieri'],['manAtArms',"uomini d'arme"],['knight','cavalleria']]
      .map(([k,name])=>['standard8:'+k,'Stendardo '+name+' · 8 viste','Truppe','Stendardi dei reggimenti']),
    ['standards:factions','Stendardi · arme delle fazioni','Truppe','Stendardi dei reggimenti'],
    // The 8 views (settlement-mounted2d.js drawView; off-profile views from tools/blender/mounted_views.py).
    ['knight8views','Cavaliere a cavallo · 8 viste','Truppe','Cavalli 2D'],['messenger8views','Messaggero a cavallo · 8 viste','Truppe','Cavalli 2D'],
    ['cart8views','Carretto · 8 viste','Veicoli','Carri'],['wagon8views','Carro · 8 viste','Veicoli','Carri'],['coach8views','Carrozza · 8 viste','Veicoli','Carri'],
    ['wagonTeam','Carro con tiro 2D','Veicoli','Carri'],
    // CARGO (D-CARGO-261221): the means of the scale as the game composes them (ConquerVehicles.paintVehicle):
    // porter, pack mules, ox wagon, covered wagon; the L3 traveller on horseback.
    ['transport:porter','Portatore con gerla o sacco 2D','Veicoli','Mezzi di trasporto'],
    ['transport:mule','Mulattiere con due muli e bisacce 2D','Veicoli','Mezzi di trasporto'],
    ['transport:wagon','Carro a buoi 2D','Veicoli','Mezzi di trasporto'],
    ['transport:coveredWagon','Carro telato (famiglie L2) 2D','Veicoli','Mezzi di trasporto'],
    ['traveller2d','Viaggiatore L3 a cavallo 2D','Popolazione','Viaggiatori'],
    // The other in-game 2D animals (livestock and wildlife), same painter as the horse.
    ...[['sheep','Pecora'],['goat','Capra'],['cow','Mucca'],['mule','Mulo'],['ox','Bue'],['deer','Cerva'],['stag','Cervo'],['wolf','Lupo'],['boar','Cinghiale'],['bear','Orso']]
      .map(([k,name])=>[k+'2d',name+' 2D (passo)','Fauna','Animali 2D']),
    // ANIMAL-VIEWS: the same 2D animals in the eight views (E SE S SW / W NW N NE), at rest.
    ...[['sheep','Pecora'],['goat','Capra'],['cow','Mucca'],['horse','Cavallo'],['deer','Cerva'],['stag','Cervo'],['wolf','Lupo'],['boar','Cinghiale'],['bear','Orso']]
      .map(([k,name])=>['animal8:'+k,name+' 2D · 8 viste','Fauna','Animali 2D · 8 viste'])
  ];
  // Work animations: the villager with each tool of settlement-work-anim.js (action -> tool as in the Lab).
  const WORK=[['dig','shovel','Scavatore (pala)'],['chop','axe','Taglialegna (ascia)'],['pick','pickaxe','Cavatore (piccone)'],
    ['build','hammer','Muratore (martello)'],['plough','hoe','Aratura (zappa)'],['sow','seeds','Semina'],['harvest','sickle','Mietitura (falce)'],
    ['throw','clay','Vasaio (tornio)'],['weave','shuttle','Tessitore (spola)'],['sew','needle','Sarto (ago)'],
    ['stir','ladle','Cuoco (mestolo)'],['groom','brush','Stalliere (striglia)'],['pray','book','Prete (libro)'],['write','quill','Tesoriere ed esattore (penna)'],
    ['pound','mortar','Cerusico (mortaio)'],['hawk','falcon','Falconiere (falco)'],['serve','mug','Oste (boccale)'],['speak','speak','Consigliere (parola)'],['tend','bowl','Inserviente (ciotola)'],['feast','eat','Banchetto (cosciotto)'],['toast','toast','Banchetto (brindisi)'],['platter','platter','Servitore (vassoio)'],['juggle','juggle','Giullare (giocoleria)'],['lute','lute','Musico (liuto)'],['comfort','comfort','Rifugiati (conforto)']];
  const SCHEMATICS=[
    ['well','Pozzo','Edifici','Servizi'],
    ['house1','Abitazione L1','Edifici','Abitazioni'],
    ['house2','Abitazione L2','Edifici','Abitazioni'],
    ['house3','Abitazione L3','Edifici','Abitazioni'],
    ['house4','Abitazione L4','Edifici','Abitazioni'],
    ['field','Campo agricolo','Territorio','Agricoltura'],
    ['road','Strada','Territorio','Infrastrutture'],
    ['river','Corso d’acqua','Territorio','Acqua'],
    ['forest','Foresta procedurale','Territorio','Biomi'],
    ['terrain','Rilievo e scarpata','Territorio','Orografia']
  ];
  const fileCategory=path=>path.includes('/builder-icons/')?'Interfaccia':path.includes('/animals/')?'Fauna':path.includes('/architecture/')?'Componenti'
    :path.includes('/economy/')?'Produzione':path.includes('/forest/')||path.includes('/bushes/')||path.endsWith('/tree-svgrepo-com.svg')?'Natura'
    :path.includes('/interior/')?'Interni':path.includes('/heraldry/')?'Araldica':'Territorio';
  const fileFamily=path=>path.includes('/builder-icons/')?'Icone Builder':path.includes('/architecture/')?'Elementi architettonici':path.includes('/regional/troop-')?'Mappa regionale (truppe)'
    :path.split('/').slice(-2,-1)[0]||'SVG';
  const prettify=key=>key.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[_-]+/g,' ').replace(/(\d+)/g,' $1').trim().replace(/^./,m=>m.toUpperCase());
  const nameOverrides={church:'Chiesa',tavern:'Taverna',market:'Mercato',townhall:'Municipio',guild:'Gilda',bargello:'Bargello',balivo:'Palazzo del Balivo',quarry:'Cava',mine:'Miniera',clayPit:'Cava d’argilla',
    loggingCamp:'Campo taglialegna',stockyard2:'Piazzale · magazzino 2×2U',stockyard4:'Piazzale · magazzino 4×4U',stockyard6:'Piazzale · magazzino 6×6U',watermill:'Mulino ad acqua',windmill:'Mulino a vento',crate:'Cassa',barrel:'Botte',
    sheep:'Pecora',goat:'Capra',cow:'Mucca',horse:'Cavallo',deer:'Cerva',stag:'Cervo',wolf:'Lupo',bear:'Orso',boar:'Cinghiale',
    ram:'Ariete',catapult:'Mangano',trebuchet:'Trabucco',tower:'Torre d’assedio',tower2:'Torre d’assedio (variante)',
    ladder:'Scala d’assedio',mantlet:'Mantelletto',ballista:'Balista',
    stake:'Palo di palizzata',watchtower:'Torre di vedetta in legno',palisadeTower_open:'Torre a palizzata aperta',
    palisadeTower_roofed:'Torre a palizzata coperta',frameTower:'Torre lignea a telaio H2',frameTower3:'Torre lignea a telaio H3',woodGate:'Porta in legno',
    netRack:'Rete stesa ad asciugare',fishRack:'Rastrelliera del pesce',fishBaskets:'Ceste del pescato',
    slipwayL1:'Scalo di varo L1',slipwayL2:'Scalo di varo L2',shed:'Tettoia del cantiere navale',frames:'Ossatura di scafo',
    barchetta:'Barchetta a remi',riverJetty:'Molo fluviale',rocksA:'Scogli A',rocksB:'Scogli B',rocksC:'Scoglio alto',reef:'Secca di scogli',beachBoat:'Barca tirata a secco',driftwood:'Legni portati dal mare',garderobe:'Latrina a sbalzo (garderobe)',
    infirmaryBed:'Letto d’infermeria',herbShelf:'Scaffale delle erbe',washBasin:'Bacile',
    lantern:'Colombaia · lanterna sul tetto',nestWall:'Colombaia · parete dei nidi',perch:'Colombaia · posatoio',
    mews:'Falconiera · voliera sul tetto',pyre:'Fuoco di segnalazione · pira sul terrazzo',
    stairWood:'Scala lignea al camminamento',stairStone:'Scala lapidea al camminamento',
    belfry:'Castello campanario · campana d’allarme',rampH1:'Rampa · dislivello H1 · 1:4.5',rampH2:'Rampa · dislivello H2 · 1:4.25',stairwayH1:'Scalinata · dislivello H1',stairwayH2:'Scalinata · dislivello H2',
    justicePillory:'Gogna',justiceGallows:'Forca',justiceScaffold:'Patibolo',almshouse:'Ospizio (annesso della chiesa)',kitchenGarden:'Orto di corte (annesso del municipio)'};
  const ART_FAMILY={painting:'Opere d’arte · quadri',tapestry:'Opere d’arte · arazzi',sculpture:'Opere d’arte · sculture'};
  function titleFor(key){
    if(nameOverrides[key])return nameOverrides[key];
    const art=window.ConquerArtModels?.catalog?.[key];if(art)return art.label;
    const furled=/Furled$/.test(key),ship=window.ConquerShipModels?.ships?.[key.replace(/Furled$/,'')];
    if(ship)return ship.label+(ship.size==='large'?' · grande':' · piccola')+(furled?' · vele alzate':' · vele spiegate');
    const m=/^(church|tavern|market|townhall|guild|bargello|balivo|windmill|watermill|quarry|mine|loggingCamp)(\d+)$/.exec(key);
    return m?(nameOverrides[m[1]]||prettify(m[1]))+' · livello '+m[2]:prettify(key);
  }
  const items=[];
  for(const path of STATIC_FILES){
    const file=path.split('/').pop().replace(/\.(svg|png)$/i,'');
    items.push({id:'file:'+path,title:prettify(file),category:fileCategory(path),family:fileFamily(path),
      kind:'file',url:'./'+path,source:path,format:path.endsWith('.png')?'PNG':'SVG'});
  }
  // Pre-rendered heading sets (name_rotations/name_000.svg ...) belong to their base sprite:
  // the inspector steps through the frames with the 15° controls.
  for(const [dir,frames] of Object.entries(ROTATION_SETS)){
    const basePath=dir.replace(/_rotations$/,'')+frames[0].file.slice(frames[0].file.lastIndexOf('.'));
    let item=items.find(x=>x.source===basePath);
    if(!item){
      const path=frames[0].file;
      item={id:'file:'+path,title:prettify(basePath.split('/').pop().replace(/\.(svg|png)$/i,'')),category:fileCategory(path),
        family:fileFamily(path),kind:'file',url:'./'+path,source:path,format:path.endsWith('.png')?'PNG':'SVG'};
      items.push(item);
    }
    item.rotations=frames;item.format+=' · '+frames.length+' rotazioni';item.source+=' + '+dir+'/';
  }
  for(const source of MODEL_SOURCES){
    const registry=window[source.global],collection=registry&&registry[source.collection];
    if(!collection)continue;
    for(const key of Object.keys(collection)){
      const isCivicProp=source.global==='ConquerCivicModels'&&key.startsWith('prop_');
      const isCivicNature=isCivicProp&&/^prop_(tree|cypress|flowerBush)/.test(key);
      const isCivicFurniture=isCivicProp&&/^prop_table/.test(key);
      // A civic shop/stable/warehouse is a building, not an interior furnishing.
      // Pillory and gallows are piazza works of public justice, placed like the event venues.
      const isJustice=source.global==='ConquerEventModels'&&key.startsWith('justice');
      const category=isCivicNature?'Natura':isCivicFurniture?'Interni':isCivicProp?'Scatter':isJustice?'Edifici':source.category;
      const family=isJustice?'Giustizia':source.global==='ConquerScatterModel'?prettify(collection[key].family||'Oggetti ambientali')
        :isCivicNature?'Vegetazione 3D':isCivicFurniture?'Arredi 3D':isCivicProp?'Elementi ambientali'
        :source.global==='ConquerArtModels'?ART_FAMILY[registry.catalog?.[key]?.kind]||source.family:source.family;
      items.push({id:'model:'+source.global+':'+key,title:source.global==='ConquerRegionTokenModels'&&collection[key].label||titleFor(key),category,family,
        kind:'model',registry:source.global,collection:source.collection,key,source:'src/assets/'+
          ({ConquerCivicModels:'civic-models.js',ConquerIndustryModels:'industry-models.js',ConquerStorageYard:'../settlement-storage-yard.js',
            ConquerScatterModel:'scatter-model.js',ConquerWagonModel:'wagon-model.js',
            ConquerSiegeModel:'siege-engines-model.js',ConquerWoodFortModels:'wood-fort-models.js',ConquerEventModels:'event-models.js',ConquerCampScenes:'../settlement-events3d.js',
            ConquerHouseModels:'house-models.js',ConquerGarderobeModels:'garderobe-models.js',ConquerFurnitureModel:'furniture-model.js',ConquerArtModels:'art-models.js',ConquerDovecoteModels:'dovecote-models.js',ConquerBelfryModels:'belfry-models.js',ConquerSlopewayModels:'../settlement-slopeways.js',ConquerWallStairModels:'wall-stair-models.js',
            ConquerMewsModels:'mews-models.js',ConquerPyreModels:'pyre-models.js',ConquerRegionTokenModels:'region-token-models.js',
            ConquerShipModels:'ship-models.js',ConquerFishingModels:'fishing-models.js',ConquerShipyardModels:'shipyard-models.js',ConquerWatersideModels:'waterside-models.js'}[source.global]),
        format:'Modello 3D',subject:source.global==='ConquerSiegeModel'&&key!=='tower2'?'siege:'+key
          :source.global==='ConquerShipModels'&&window.ConquerShipModels.ships?.[key.replace(/Furled$/,'')]?'ship:'+key.replace(/Furled$/,''):null});
    }
  }
  const animals=window.ConquerAnimalModels||{};
  for(const key of Object.keys(animals)){
    if(!animals[key]||!animals[key].parts)continue;
    items.push({id:'animal:'+key,title:titleFor(key),category:'Fauna',family:'Animali 3D',
      kind:'animal',key,subject:key,format:'Modello 3D animato',source:'src/assets/animal-models.js'});
  }
  for(const [key,title,category,family] of SUBJECTS){
    items.push({id:'figure:'+key,title,category,family,kind:'figure',subject:key,
      format:'Animazione',source:'src/settlement-population-figures.js / src/settlement-wagons3d.js'});
  }
  for(const [action,tool,title] of WORK){
    items.push({id:'figure:work:'+action,title,category:'Popolazione',family:'Lavori',kind:'figure',subject:'villager',
      action,tool,key:tool,format:'Animazione',source:'src/settlement-work-anim.js'});
    // WORK-VIEWS: the same work in the eight views (E SE S SW / W NW N NE), at the stroke.
    items.push({id:'figure:work8:'+action,title:title+' · 8 viste',category:'Popolazione',family:'Lavori · 8 viste',kind:'figure',subject:'work8',
      action,tool,key:tool+':8',format:'Animazione',source:'src/settlement-work-anim.js'});
  }
  // GORE-01 battlefield aftermath (settlement-gore.js): corpses and mutilations as the game draws them.
  const GORE_TITLES={corpse:'Caduto',arrows:'Caduto trafitto da frecce',decap:'Decapitato',cleave:'Squartato',
    arm:'Braccio mozzato',crushed:'Schiacciato da una pietra',enemy:'Nemico decapitato (ascia)',field:'Campo dopo la battaglia'};
  for(const key of window.ConquerGore?.LAB_VARIANTS||[]){
    items.push({id:'gore:'+key,title:GORE_TITLES[key]||key,category:'Truppe',family:'Campo di battaglia',kind:'gore',key,
      format:'Effetto 2D',note:'Opzione Gore (DEV · VIOLENZA): svanisce in 2 giorni di gioco.',source:'src/settlement-gore.js'});
  }
  const wardrobe=window.ConquerWardrobe?.PIECES||{};
  for(const key of Object.keys(wardrobe)){
    items.push({id:'wardrobe:'+key,title:wardrobe[key].label,category:'Popolazione',family:'Abbigliamento stagionale',
      kind:'wardrobe',key,format:'Overlay',note:'Si attiva: '+wardrobe[key].when+'.',source:'src/settlement-wardrobe.js'});
  }
  // Costumes of office (crime): whole outfits by role, as the tribunal scene dresses them.
  for(const [key,title,pieces] of [['judge','Giudice',['judgeRobe','judgeCap']],['clerk','Cancelliere',['clerkGown','clerkCap']],
    ['prisoner','Prigioniero',['prisonerShirt']],['executioner','Boia',['executionerHood']],['levy','Leva (cappuccio araldico)',['levyHood']]])
    if(pieces.every(p=>window.ConquerWardrobe?.ROLE_PIECES?.[p]))
      items.push({id:'wardrobe:role:'+key,title,category:'Popolazione',family:'Costumi di ruolo',kind:'wardrobe',key,pieces,
        format:'Overlay',note:'Vestito per ruolo (tribunale), mai per stagione.',source:'src/settlement-wardrobe.js · src/settlement-court-people.js'});
  // Work clothes by trade: what the figure wears at the job (the season fills the free slots).
  for(const [key,role] of Object.entries(window.ConquerWardrobe?.ROLES||{}))
    items.push({id:'wardrobe:trade:'+key,title:role.label,category:'Popolazione',family:'Abiti da mestiere',kind:'wardrobe',key,
      pieces:role.pieces,format:'Overlay',note:'Indossato al lavoro: '+role.pieces.map(p=>window.ConquerWardrobe.ROLE_PIECES[p]?.label||window.ConquerWardrobe.PIECES[p]?.label).join(', ')+'.',
      source:'src/settlement-wardrobe.js'});
  // L4 ladies: medieval headdresses, velvet mantle and furs, shown on four ladies with different hair.
  for(const [key,P] of Object.entries(window.ConquerWardrobe?.LADY_PIECES||{}))
    items.push({id:'wardrobe:lady:'+key,title:P.label,category:'Popolazione',family:'Dame L4',kind:'wardrobe',key,lady:true,
      format:'Overlay',note:'Dame L4 '+({fair:'col bel tempo',rain:'con la pioggia',winter:"d'inverno"}[P.lady]||'')+'.',
      source:'src/settlement-wardrobe.js'});
  for(const [key,title,category,family] of SCHEMATICS){
    items.push({id:'procedural:'+key,title,category,family,kind:'schematic',key,format:'Parametrico',
      source:'Builder · asset generato dal motore',builder:true});
  }
  if(window.CONQUER_HERALDRY_SYMBOLS&&window.CONQUER_HERALDRY_SOURCES){
    for(const s of window.CONQUER_HERALDRY_SYMBOLS){
      items.push({id:'symbol:'+s.id,title:s.label,category:'Araldica',family:s.group||'Simboli',
        kind:'symbol',key:s.id,symbol:s,source:'src/heraldry-symbols.js',format:'Simbolo SVG'});
    }
  }

  // ---------- fortifications from the game engine ----------
  // Castle geometry needs the whole game (terrain, footprints, battlements, roofs), so the game runs in
  // a hidden sandbox frame (no saves, no cloud, no telemetry). Each entry is one structure of the
  // destruction gallery's variant list, meshed by ConquerCastle3D.worldMeshes(): the castle the player sees.
  // World 3D only (D-RENDER-3D-261111): the engine frame renders buildings in WebGL2, never 2.5D.
  const ENGINE_URL='./index.html?assetlab=1&world3d=1';
  const status=text=>{const el=byId('assetEngineStatus');if(el)el.textContent=text};
  let engine=null,stonePaletteId='gray';
  const STONE_ASSETS=new Set(['stonePile','riverStones','riverBoulder','milestone']);
  const COAST_ROCKS=new Set(['rocksA','rocksB','rocksC','reef']);
  const SLOPEWAY_STONE=new Set(['#a59f92','#968f82','#b8b1a2','#8d887d','#7c776c','#b0aa9c','#a19b8d','#7d786d','#868176']);
  // Material-role gating: never recolor a whole Blender model because its palette contains grey.
  function isGeologicalTone(item,role,hex){
    if(item.registry==='ConquerIndustryModels')return ['quarry','mine'].includes(item.key)&&/^(rock|gravel|block|rubble)/i.test(role||'');
    if(item.registry==='ConquerScatterModel')return STONE_ASSETS.has(item.key)&&/^stone/i.test(role||'');
    if(item.registry==='ConquerWatersideModels')return COAST_ROCKS.has(item.key)&&/^rock/i.test(role||'');
    if(item.registry==='ConquerSlopewayModels')return SLOPEWAY_STONE.has(String(hex).toLowerCase());
    return /^(stone|paving)/i.test(role||'')||item.registry==='ConquerHouseModels'&&role==='step';
  }
  const slug=s=>s.toLocaleLowerCase('it').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  function loadEngine(){
    const frame=document.createElement('iframe');
    frame.src=ENGINE_URL;frame.title='Motore CONQUER (sandbox Asset Lab)';frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');
    // 560 px is enough for the tallest tower at the stage scale; fewer pixels keep captures fast.
    frame.style.cssText='position:fixed;left:-12000px;top:0;width:560px;height:560px;border:0;visibility:hidden;pointer-events:none';
    document.body.appendChild(frame);
    status('Fortificazioni: avvio del motore di gioco…');
    const started=performance.now();
    (function poll(){
      let w=null;try{w=frame.contentWindow}catch{}
      const core=w&&w.ConquerCastle3D&&w.ConquerSiegePreview?.assetMesh&&w.ConquerAssetStage&&w.document.readyState==='complete';
      // Footprint unions use polygon-clipping (loaded from a CDN): give it a few seconds.
      if(core&&(w.__polygonClipping||performance.now()-started>8000)){
        try{onEngine(w)}catch(error){console.warn('Asset Lab engine',error);status('Fortificazioni non disponibili: '+error.message)}
        return;
      }
      if(performance.now()-started>60000){status('Fortificazioni non disponibili: il motore non si è avviato');return}
      setTimeout(poll,250);
    })();
  }
  // Every variant of ConquerAssetStage (the gallery list): a 3D mesh when ConquerCastle3D has a volume
  // for it, and in every case the engine's own states — as drawn in the game, under construction,
  // each damage phase, cutaway — captured on demand by the stage.
  function onEngine(w){
    engine=w;
    if(w.ConquerStoneColor?.current()!==stonePaletteId)w.ConquerStoneColor?.preview(stonePaletteId);
    let meshes=0;
    for(const v of w.ConquerAssetStage.variants()){
      // Wood towers, wood gates and palisades are meshed by ConquerWood3D (Blender models).
      const mesh=toLabMesh(w.ConquerSiegePreview.assetMesh(v.spec));
      // Thumbnails are fitted to the card: the height tells L1 from L3.
      let top=0;if(mesh)for(let i=2;i<mesh.pos.length;i+=3)top=Math.max(top,mesh.pos[i]);
      const states=[...(mesh?[{id:'3d',label:'Modello 3D',group:'3d'}]:[]),...w.ConquerAssetStage.states(v.id)];
      items.push({id:'castle:'+v.id,stageId:v.id,title:v.label,category:v.category||'Fortificazioni',family:v.family,kind:'castle',spec:v.spec,
        key:v.spec.type,mesh,states,format:(mesh?'Modello 3D · h '+top.toFixed(1)+' U':'Senza modello 3D')+' · '+(states.length-(mesh?1:0))+' stati',
        source:'src/settlement-asset-stage.js · '+(!mesh?'modello 3D mancante':w.ConquerWood3D?.handles?.(v.spec)?'src/settlement-wood3d.js':'src/settlement-castle3d.js')+' (varianti: src/settlement-siege-preview.js)',builder:true});
      if(mesh)meshes++;
    }
    const total=items.filter(x=>x.kind==='castle').length;
    status(total+' fortificazioni dal motore · '+meshes+' in 3D · '+(total-meshes)+' senza modello 3D');
    refresh();
  }
  // Engine captures: the game's World 3D render of one state, ground removed. Cached per view.
  const captureCache=new Map();
  function engineCapture(item,stateId,rotation=0){
    if(!engine||!item.stageId)return null;
    const key=item.stageId+'|'+stateId+'|'+rotation+'|'+stonePaletteId;
    if(!captureCache.has(key))captureCache.set(key,engine.ConquerAssetStage.capture(item.stageId,stateId,{rotation}));
    return captureCache.get(key);
  }
  const defaultState=item=>item.states?.[0]?.id||null;
  const hex=(r,g,b)=>'#'+[r,g,b].map(v=>Math.round(Math.max(0,Math.min(1,v))*255).toString(16).padStart(2,'0')).join('');
  // Engine meshes: 6 floats per vertex (x, y, z, r, g, b), 3 vertices per triangle, colours already
  // side-shaded. Re-centred on the structure and dropped to z = 0 for the Lab's own iso view.
  function toLabMesh(m){
    if(!m)return null;
    const sets=[m.body,m.front],pos=[],col=[];let zMin=Infinity;
    for(const t of sets)for(let i=2;i<t.length;i+=6)zMin=Math.min(zMin,t[i]);
    for(const t of sets)for(let i=0;i+17<t.length;i+=18){
      for(let v=0;v<3;v++){const o=i+v*6;pos.push(t[o]-m.origin.x,t[o+1]-m.origin.y,t[o+2]-zMin)}
      col.push(hex(t[i+3],t[i+4],t[i+5]));
    }
    return col.length?{pos:new Float32Array(pos),col}:null;
  }

  // The same indexed/triangle Blender geometry used by the game, not screenshots or illustrations.
  const meshCache=new Map();
  // paint: palette-key overrides (ARTE commissioning colours, only in the inspector preview, so
  // the gallery and the audit always show the archetype's own colours).
  function modelMesh(item,paint=null){
    const cacheKey=item.id+'|'+stonePaletteId+(paint?'|'+JSON.stringify(paint):'');
    if(meshCache.has(cacheKey))return meshCache.get(cacheKey);
    let mesh;
    if(item.kind==='castle')mesh=toLabMesh(engine?.ConquerSiegePreview?.assetMesh(item.spec))||item.mesh;
    else if(item.kind==='animal'&&window.ConquerAnimals3D){
      mesh=window.ConquerAnimals3D.triangles(item.key,{x:0,y:0,heading:0},{mode:'idle',t:0,seed:1},
        window.ConquerAnimals3D.coatColors(item.key,'brown'));
    }else{
      const db=window[item.registry],model=db&&db[item.collection]&&db[item.collection][item.key];
      if(!db||!model)return null;
      const parts=model.parts||{model},pos=[],col=[],palette=db.palette||[];
      for(const part of Object.values(parts)){
        const verts=part.p||part.v,idx=part.i;
        if(!verts)continue;
        const count=idx?Math.floor(idx.length/3):Math.floor(verts.length/9);
        for(let t=0;t<count;t++){
          if(idx){
            for(let vi=0;vi<3;vi++){
              const offset=idx[t*3+vi]*3;pos.push(verts[offset],verts[offset+1],verts[offset+2]);
            }
          }else pos.push(...verts.slice(t*9,t*9+9));
          const color=part.c?.[t]??0;
          const sourceHex=typeof color==='string'?color:(palette[color]||'#a69a83');
          const role=typeof color==='number'?db.paletteKeys?.[color]:null;
          const stoneApi=engine?.ConquerStoneColor;
          if(paint&&role&&paint[role]){col.push(paint[role]);continue}
          col.push(stoneApi&&stonePaletteId!=='gray'&&isGeologicalTone(item,role,sourceHex)?stoneApi.shade(sourceHex):sourceHex);
        }
      }
      mesh={pos:new Float32Array(pos),col};
    }
    if(!mesh||!mesh.pos?.length)return null;
    meshCache.set(cacheKey,mesh);
    return mesh;
  }
  // Forced occupancy: 'off', 'depth' (figures tested against the depth buffer, the correct
  // occlusion) or 'overlay' (figures painted over the scene, as the game's 2D population pass).
  let occupancyMode='off';
  function renderModel(canvas,item,rotationDegrees=0,occupancy=occupancyMode,paint=null){return renderMesh(canvas,modelMesh(item,paint),rotationDegrees,occupancy)}
  function renderMesh(canvas,mesh,rotationDegrees=0,occupancy='off'){
    const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;g.clearRect(0,0,w,h);
    if(!mesh)return placeholder(canvas,'ANTEPRIMA NON DISPONIBILE');
    const angle=rotationDegrees*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle);
    const rotate=(x,y)=>[x*cos-y*sin,x*sin+y*cos];
    const p=mesh.pos;let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
    const people=occupancy!=='off'?occupants(mesh):[];
    const fit=(px,py,pz)=>{
      const [rx,ry]=rotate(px,py);
      const x=(rx-ry)*.866,y=(rx+ry)*.5-pz*.95;
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
    };
    for(let i=0;i<p.length;i+=3)fit(p[i],p[i+1],p[i+2]);
    for(const q of people){fit(q.x,q.y,q.z);fit(q.x,q.y,q.z+.6)}
    if(!Number.isFinite(minX))return placeholder(canvas,'MODELLO VUOTO');
    const scale=Math.min((w-28)/Math.max(.01,maxX-minX),(h-28)/Math.max(.01,maxY-minY),900);
    const mx=(minX+maxX)/2,my=(minY+maxY)/2;
    const view={turns:0,
      project:(x,y,z)=>{const [rx,ry]=rotate(x,y);return{x:w/2+((rx-ry)*.866-mx)*scale,y:h/2+((rx+ry)*.5-z*.95-my)*scale}},
      depth:(x,y,z)=>{const [rx,ry]=rotate(x,y);return rx+ry+z*.55}};
    if(!window.ConquerMesh3D?.shadedHex)return placeholder(canvas,'RENDERER NON DISPONIBILE');
    const zb=depthRender(g,mesh,view,w,h);
    if(people.length)drawOccupants(g,people,view,zb,w,h,scale,occupancy);
  }
  // Standing points on a 0.6 U grid over the model and a 1 U ring around it: on the ground or
  // on a floor / platform up to 0.8 U, wherever 0.6 U of headroom is free (not inside a wall).
  const occupantCache=new WeakMap();
  function occupants(mesh){
    if(occupantCache.has(mesh))return occupantCache.get(mesh);
    const p=mesh.pos,n=mesh.col.length;let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for(let i=0;i<p.length;i+=3){x0=Math.min(x0,p[i]);x1=Math.max(x1,p[i]);y0=Math.min(y0,p[i+1]);y1=Math.max(y1,p[i+1])}
    // Height of every triangle over a ground point (null when the point is outside it in plan).
    const zAt=(t,x,y)=>{
      const o=t*9,ax=p[o],ay=p[o+1],bx=p[o+3],by=p[o+4],cx=p[o+6],cy=p[o+7];
      const ar=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(Math.abs(ar)<1e-9)return null;
      const u=((bx-x)*(cy-y)-(cx-x)*(by-y))/ar,v=((cx-x)*(ay-y)-(ax-x)*(cy-y))/ar,w=1-u-v;
      return u<-1e-6||v<-1e-6||w<-1e-6?null:u*p[o+2]+v*p[o+5]+w*p[o+8];
    };
    const out=[],step=.6;let k=0;
    for(let y=y0-1;y<=y1+1;y+=step)for(let x=x0-1;x<=x1+1;x+=step){
      const hits=[];for(let t=0;t<n;t++){const z=zAt(t,x,y);if(z!=null)hits.push(z)}
      const floor=Math.max(0,...hits.filter(z=>z<=.8));
      if(hits.some(z=>z>floor+.05&&z<floor+.6))continue;
      out.push({x,y,z:floor,id:'lab-occupant-'+(k++)});
    }
    occupantCache.set(mesh,out);
    return out;
  }
  const OCCUPANT_COLORS=[['#8a5a3b','#5f4b3a'],['#6f7f4a','#4e5a35'],['#5d6f86','#3f4b5d'],['#8e4d4d','#5e3434'],['#a58b5b','#6f5c3c'],['#6b5a7d','#483c57']];
  // Each figure is drawn alone with the villager renderer, then its pixels are kept only where
  // they are nearer than the model: a standing billboard at the foot point, rising in z.
  function drawOccupants(g,people,view,zb,w,h,scale,mode){
    if(typeof drawVillagerFigureUnmasked!=='function')return;
    const layer=document.createElement('canvas');layer.width=w;layer.height=h;
    const lg=layer.getContext('2d',{willReadFrequently:true}),ss=zb.ss;
    const order=people.map(q=>({q,d:view.depth(q.x,q.y,q.z)})).sort((a,b)=>a.d-b.d);
    const previous=ctx,oldView={...State.view};
    try{
      ctx=lg;
      // The Lab's w2s is the identity (p is the foot on screen); figures are sized as in the
      // game, where 1 U = 12 * State.view.scale px.
      State.view.scale=scale/12;
      const out=g.getImageData(0,0,w,h),od=out.data;
      for(const {q,d} of order){
        lg.clearRect(0,0,w,h);
        const i=+q.id.split('-').pop(),foot=view.project(q.x,q.y,q.z);
        drawVillagerFigureUnmasked({...LAB_VILLAGER,id:q.id,colors:OCCUPANT_COLORS[i%OCCUPANT_COLORS.length],
          sex:i%3?'male':'female',hair:['brown','black','blond'][i%3],p:foot});
        const fd=lg.getImageData(0,0,w,h).data;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          const j=(y*w+x)*4,a=fd[j+3];if(!a)continue;
          if(mode==='depth'){
            const zf=Math.max(0,(foot.y-y)/(.95*scale)),z=zb.z[Math.min(zb.H-1,y*ss+1)*zb.W+Math.min(zb.W-1,x*ss+1)];
            if(z>d+.55*zf+.02)continue;
          }
          const k=a/255;for(let c=0;c<3;c++)od[j+c]=od[j+c]*(1-k)+fd[j+c]*k;od[j+3]=Math.max(od[j+3],a);
        }
      }
      g.putImageData(out,0,0);
    }finally{ctx=previous;Object.assign(State.view,oldView)}
  }
  // The game draws meshes with WebGL and a depth buffer; the Lab does the same in software
  // (2x supersampled). The 2.5D painter sorts whole triangles and cuts the timber frames
  // and windows that lie almost on the wall, so it would show defects the game has not.
  function depthRender(g,mesh,view,w,h,ss=2){
    const W=w*ss,H=h*ss,p=mesh.pos,n=mesh.col.length,zb=new Float32Array(W*H).fill(-Infinity),img=new ImageData(W,H),d=img.data;
    for(let t=0;t<n;t++){
      const o=t*9,hex=window.ConquerMesh3D.shadedHex(mesh,t),r=parseInt(hex.slice(1,3),16),gr=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);
      const V=[0,3,6].map(k=>{const q=view.project(p[o+k],p[o+k+1],p[o+k+2]);return[q.x*ss,q.y*ss,view.depth(p[o+k],p[o+k+1],p[o+k+2])]});
      const ar=(V[1][0]-V[0][0])*(V[2][1]-V[0][1])-(V[2][0]-V[0][0])*(V[1][1]-V[0][1]);if(Math.abs(ar)<1e-9)continue;
      const x0=Math.max(0,Math.floor(Math.min(V[0][0],V[1][0],V[2][0]))),x1=Math.min(W-1,Math.ceil(Math.max(V[0][0],V[1][0],V[2][0])));
      const y0=Math.max(0,Math.floor(Math.min(V[0][1],V[1][1],V[2][1]))),y1=Math.min(H-1,Math.ceil(Math.max(V[0][1],V[1][1],V[2][1])));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const px=x+.5,py=y+.5;
        const w0=((V[1][0]-px)*(V[2][1]-py)-(V[2][0]-px)*(V[1][1]-py))/ar,w1=((V[2][0]-px)*(V[0][1]-py)-(V[0][0]-px)*(V[2][1]-py))/ar,w2=1-w0-w1;
        if(w0<-1e-6||w1<-1e-6||w2<-1e-6)continue;
        const z=w0*V[0][2]+w1*V[1][2]+w2*V[2][2],i=y*W+x;
        if(z<=zb[i])continue;
        zb[i]=z;d[i*4]=r;d[i*4+1]=gr;d[i*4+2]=b;d[i*4+3]=255;
      }
    }
    const big=document.createElement('canvas');big.width=W;big.height=H;big.getContext('2d').putImageData(img,0,0);
    g.imageSmoothingQuality='high';g.drawImage(big,0,0,w,h);
    return{z:zb,W,H,ss};
  }
  function placeholder(canvas,message){
    const g=canvas.getContext('2d');g.clearRect(0,0,canvas.width,canvas.height);
    g.fillStyle='#a89b88';g.textAlign='center';g.font='12px system-ui';g.fillText(message,canvas.width/2,canvas.height/2);
  }
  function renderSchema(canvas,item){
    const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;g.clearRect(0,0,w,h);
    const key=item.key,cx=w/2,cy=h*.54,s=Math.min(w/4,h/2.7);
    const line=(x,y,X,Y)=>{g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()};
    const poly=(pts,fill)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=fill;g.fill();g.stroke()};
    g.strokeStyle='#d4bc92';g.lineWidth=2;
    if(key.startsWith('house')||key==='well'){
      poly([[cx-s*.7,cy-s*.4],[cx,cy-s*.75],[cx+s*.7,cy-s*.4],[cx,cy]],'#796958');
      poly([[cx-s*.7,cy-s*.4],[cx,cy],[cx,cy+s*.75],[cx-s*.7,cy+s*.30]],'#514b43');
      poly([[cx,cy],[cx+s*.7,cy-s*.4],[cx+s*.7,cy+s*.3],[cx,cy+s*.75]],'#9c8570');
      if(key==='well'){
        g.beginPath();g.ellipse(cx,cy-s*.45,s*.65,s*.30,0,0,Math.PI*2);g.fillStyle='#9c8570';g.fill();g.stroke();
      }
    }else if(key==='road'){
      poly([[cx-s*1.5,cy],[cx+s*.6,cy-s*.8],[cx+s*1.45,cy-s*.33],[cx-s*.65,cy+s*.55]],'#817b69');
    }else{
      poly([[cx-s,cy],[cx,cy-s*.5],[cx+s,cy],[cx,cy+s*.5]],key==='river'?'#3b7989':'#65835b');
      if(key==='field'){g.strokeStyle='#c8ac6a';for(let i=-3;i<=3;i++)line(cx-s*.75,cy+i*s*.085,cx+s*.75,cy+i*s*.085)}
      if(key==='forest'){g.fillStyle='#375c39';for(let i=-2;i<=2;i++){g.beginPath();g.arc(cx+i*s*.29,cy-i%2*s*.23,s*.27,0,Math.PI*2);g.fill()}}
    }
    g.fillStyle='#edc98f';g.font='bold 10px system-ui';g.textAlign='right';g.fillText('SCHEMA',w-10,h-10);
  }
  function renderSymbol(container,item){
    const symbol=item.symbol,source=window.CONQUER_HERALDRY_SOURCES?.[symbol.source];
    if(!source||!symbol.viewBox){container.textContent='SVG non disponibile';return}
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox',symbol.viewBox.join(' '));svg.setAttribute('aria-label',item.title);
    svg.setAttribute('preserveAspectRatio','xMidYMid meet');svg.classList.add('symbol-preview');
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',source.path);path.setAttribute('fill','#d9b77c');
    svg.appendChild(path);container.appendChild(svg);
  }
  // Thumbnail figures use the very same drawing calls as the live Figure Lab.
  // Each call temporarily swaps the classic-script canvas context, then restores it.
  const LAB_VILLAGER={id:'asset-lab-villager',kind:'peasant',sex:'male',age:'adult',hair:'brown',colors:['#9c9078','#7d7a72']};
  function renderFigure(canvas,item,rotationDegrees=0){
    const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height,subject=item.subject;
    g.clearRect(0,0,w,h);
    if(subject==='wagon3d'&&window.ConquerWagons3D?.worldTriangles){
      const spec={chassis:'wagon',cargo:['crate','sack','barrel'],team:[]};
      const mesh=window.ConquerWagons3D.worldTriangles(spec,{x:0,y:0,heading:0,distance:0});
      return renderMesh(canvas,mesh,rotationDegrees);
    }
    if(subject==='wagon'&&window.ConquerWagons?.drawWagon){
      window.ConquerWagons.drawWagon(g,w*.48,h*.64,Math.min(w*.48,h*.8),
        {chassis:'wagon',cargo:['crate','barrel'],team:[],facing:1,moving:false,t:0,distance:0});return;
    }
    // 2D horses exactly as the game draws them (fixed phase, art facing right).
    const A=window.ConquerAnimals,M2=window.ConquerMounted2D;
    if(subject==='horse2d'||subject==='horse2dGraze'){
      if(A?.drawAnimal){const graze=subject==='horse2dGraze';
        A.drawAnimal('horse',g,w*.5,h*.9,Math.min(w,h)*.5,{t:.15,mode:graze?'browse':'walk',blend:graze?.86:0,facing:1,coat:'brown'});return}
    }
    if(subject.startsWith('animal8:')&&A?.drawView){
      // Two rows of four, at rest: E/W are the side art, the rest the traced views.
      const sp=subject.slice(8),k=1.9/(A.SPECIES[sp].scale||1),size=Math.min(w/4,h/2)*.62*k;
      A.VIEW_NAMES.forEach((view,i)=>{const x=w*(.125+.25*(i%4)),y=h*(i<4?.46:.95);
        if(view==='E'||view==='W')A.drawAnimal(sp,g,x,y,size,{t:0,mode:'idle',from:'idle',blend:1,facing:view==='E'?1:-1});
        else A.drawView(sp,g,x,y,size,{view,phase:null})});
      return;
    }
    // Other 2D animals at the horse's box size (their own scale undone), mid-stride.
    const sp2d=/^(\w+)2d$/.exec(subject)?.[1];
    if(sp2d&&sp2d!=='horse'&&A?.SPECIES?.[sp2d]){
      A.drawAnimal(sp2d,g,w*.5,h*.9,Math.min(w,h)*.5*1.9/(A.SPECIES[sp2d].scale||1),{t:.15,mode:'walk',facing:1});return;
    }
    if(/^(cart|wagon|coach)8views$/.test(subject)&&M2?.drawVehicleView&&window.ConquerWagons?.drawWagon&&A){
      // Two rows of four: E SE S SW / W NW N NE, at rest, with a sample load (the profile is the 2D painter).
      const vehicle=subject.replace('8views',''),chassis={cart:'cart',wagon:'wagon',coach:'carriage'}[vehicle];
      const team=vehicle==='cart'?[{coat:'brown'}]:[{coat:'brown'},{coat:'grey'}];
      const cargo=vehicle==='coach'?[]:vehicle==='cart'?['sack','crate','barrel']:['sack','crate','barrel','hay','logs','stone'];
      const s=Math.min(w/4,h/2)*.22;
      M2.VIEW_NAMES.forEach((view,i)=>{const x=w*(.125+.25*(i%4)),y=h*(i<4?.42:.92);
        if(view==='E'||view==='W')window.ConquerWagons.drawWagon(g,x,y,s,{chassis,team,cargo,facing:view==='E'?1:-1,moving:false,t:0,distance:0});
        else M2.drawVehicleView(g,x,y,s,{vehicle,view,phase:null,team,cargo});});
      return;
    }
    if((subject==='knight8views'||subject==='messenger8views')&&M2?.drawView&&A){
      // Two rows of four: E SE S SW / W NW N NE, at rest.
      const s=Math.min(w/4,h/2)*(subject==='knight8views'?.3:.62);   // the raised lance is ~2x the rider's height
      M2.VIEW_NAMES.forEach((view,i)=>M2.drawView(g,w*(.125+.25*(i%4)),h*(i<4?.47:.97),s,
        {kind:subject==='knight8views'?'knight':'messenger',view,phase:null,coat:'grey',seed:0,livery:{main:'#b32628',alt:'#eac15b'},paint:null}));
      return;
    }
    if(subject==='knightHorseKill2d'&&M2?.draw&&A){
      [0,.2,.45,.7,1].forEach((k,i)=>M2.draw(g,w*(.07+.19*i),h*.88,Math.min(w/5.2,h)*.42,
        {kind:'knight',mode:'idle',t:0,facing:1,coat:'brown',kill:k,thrown:{f:k,land:200},livery:{main:'#b32628',alt:'#eac15b'},paint:null}));
      return;
    }
    if(subject==='knightSword2d'&&M2?.draw&&A){
      // guard (engaged), wind-up (attack -.5) and cut (attack 1), the profile art
      [[0,'guardia'],[-.5,'carica il colpo'],[1,'fendente']].forEach(([attack],i)=>M2.draw(g,w*(.2+.3*i),h*.9,Math.min(w/3,h)*.62,
        {kind:'knight',mode:'idle',t:0,facing:1,coat:'grey',weapon:'sword',pose:{ready:1,attack},livery:{main:'#b32628',alt:'#eac15b'},paint:null}));
      return;
    }
    if(subject==='traveller2d'&&M2?.draw&&A){
      M2.draw(g,w*.48,h*.9,Math.min(w,h)*.36,{kind:'traveller',mode:'idle',t:0,facing:1,coat:'brown'});return;
    }
    if(subject.startsWith('transport:')&&window.ConquerVehicles?.paintVehicle&&window.ConquerWagons&&A){
      // The game's own composition (team, driver, muleteer or porter), at rest; the villager painter
      // reads State.view.scale, so the figure unit follows the size as in game (size = scale*5.75).
      const V=window.ConquerVehicles,W2=window.ConquerWagons,vehicle=subject.slice(10),previous=ctx,oldScale=State.view.scale;
      const paint=(x,y,size,o)=>{State.view.scale=size/5.75;V.paintVehicle(g,x,y,size,{vehicle,facing:1,moving:false,t:0,distance:0,...o})};
      try{
        ctx=g;
        if(vehicle==='porter'){
          // Four porters: logs in the gerla (profile), stone (three quarters), a sack of grain, a crate seen from behind.
          const size=Math.min(w*.2,h*.5);
          [['E',['logs','logs','logs']],['SE',['stone','stone']],['SW',['sack','sack','sack']],['N',['crate','crate']]]
            .forEach(([view,cargo],i)=>paint(w*(.125+.25*i),h*.72,size,{view,cargo}));
        }else if(vehicle==='mule'){
          const team=[{coat:'brown'},{coat:'grey'}],e=W2.packExtent({team}),size=Math.min(w*.3,h*.55),hu=size*1.9/256;
          paint(w*.5-(e.x0+e.x1)/2*hu,h*.86,size,{team,cargo:['sack','sack','sack']});
        }else{
          const team=[{coat:'grey'},{coat:'white'}],covered=vehicle==='coveredWagon',size=Math.min(w*.19,h*.34);
          const lay=W2.wagonLayout({chassis:'wagon',team,teamSpecies:'ox'}),K=W2.WAGON_SCALE,hu=size*1.9/256;
          const mid=((-105*K-14)+lay.front)/2;
          paint(w*.5-mid*hu,h*.84,size,{team,cargo:covered?[]:['sack','crate','barrel','logs','stone','sack']});
        }
      }catch(error){
        console.warn('Asset Lab transport could not render',vehicle,error);
        placeholder(canvas,'ANTEPRIMA DAL LAB');
      }finally{ctx=previous;State.view.scale=oldScale}
      return;
    }
    if(subject==='horseArcher2d'&&M2?.draw&&A){
      // walk and gallop, profile art (the messenger's light rider with a bow)
      [['idle',0],['walk',.3],['run',.6]].forEach(([mode,t],i)=>M2.draw(g,w*(.2+.3*i),h*.9,Math.min(w/3,h)*.62,
        {kind:'messenger',bow:true,mode,t,facing:1,coat:['bay','grey','black'][i]||'grey',livery:{main:'#171716',alt:'#2f5fb3'},paint:null}));
      return;
    }
    if((subject==='knight2d'||subject==='messenger2d')&&M2?.draw&&A){
      M2.draw(g,w*.48,h*.9,Math.min(w,h)*.36,{kind:subject==='knight2d'?'knight':'messenger',mode:'idle',t:0,facing:1,coat:'grey',
        livery:{main:'#b32628',alt:'#eac15b'},paint:null});return;
    }
    if(subject==='wagonTeam'&&window.ConquerWagons?.drawWagon&&A){
      window.ConquerWagons.drawWagon(g,w*.24,h*.78,Math.min(w*.17,h*.34),
        {chassis:'wagon',cargo:['sack','crate','barrel'],team:[{coat:'brown'},{coat:'black'}],facing:1,moving:true,t:.15,distance:20});return;
    }
    const previous=ctx,oldScale=State.view.scale;
    if(subject==='work8'&&window.ConquerWorkAnim){
      const WA=window.ConquerWorkAnim,T=WA.TOOLS[item.tool];
      try{
        ctx=g;State.view.scale=Math.min(w*.03,h*.065);
        FOOT_VIEW_NAMES.forEach((view,i)=>WA.drawWorkerUnmasked({...LAB_VILLAGER,id:'asset-lab-worker-'+item.tool,p:{x:w*(.125+.25*(i%4)),y:h*(i<4?.44:.92)}},
          item.tool,T?T.period*T.hit:0,1,view));
      }catch(error){
        console.warn('Asset Lab work views could not render',item.tool,error);
        placeholder(canvas,'ANTEPRIMA DAL LAB');
      }finally{ctx=previous;State.view.scale=oldScale}
      return;
    }
    if(subject.startsWith('civil8:')){
      // Two rows of four, at rest (CIVIL-VIEWS): E SE S SW / W NW N NE.
      const key=subject.slice(7),W=window.ConquerWardrobe;
      const look={peasant:['peasant','male','adult'],artisan:['artisan','female','adult'],merchant:['merchant','male','adult'],elite:['elite','male','adult'],
        lady:['elite','female','adult'],child:['peasant','male','child'],levySpear:['peasant','male','adult'],levyBow:['artisan','male','adult']}[key];
      try{
        ctx=g;State.view.scale=Math.min(w*.03,h*.065);
        FOOT_VIEW_NAMES.forEach((view,i)=>{
          const [kind,sex,age]=look,pal=W?.classPalette(kind)||['#8c6b3f','#7d7a72','#5d4a32'];
          const d={id:'civil8-'+key,kind,sex,age,hair:'brown',colors:[pal[0],pal[2]||pal[1]],p:{x:w*(.125+.25*(i%4)),y:h*(i<4?.44:.92)},view};
          if(key.startsWith('levy'))drawLevyFigureUnmasked(d);else drawVillagerFigureUnmasked(d,'both',1,view);
        });
      }catch(error){
        console.warn('Asset Lab civil views could not render',subject,error);
        placeholder(canvas,'ANTEPRIMA DAL LAB');
      }finally{ctx=previous;State.view.scale=oldScale}
      return;
    }
    if(subject.startsWith('fall8:')){
      // Two rows of four (E SE S SW / W NW N NE): the card pose of a fallen man (combat-anim poseTile).
      const type=subject.slice(6),CA=window.ConquerCombatAnim;
      try{
        ctx=g;State.view.scale=Math.min(w*.03,h*.065);
        FOOT_VIEW_NAMES.forEach((view,i)=>{
          const p={x:w*(.125+.25*(i%4)),y:h*(i<4?.44:.92)};
          CA.drawFigure(p,0,type,'asset-lab-fall-'+type,0,null,
            {dirX:1,dirY:0,attack:0,flash:0,ready:0,bob:0,fall:1,alpha:1,blood:0,spray:0},view);
        });
      }catch(error){
        console.warn('Asset Lab fallen views could not render',subject,error);
        placeholder(canvas,'ANTEPRIMA DAL LAB');
      }finally{ctx=previous;State.view.scale=oldScale}
      return;
    }
    if(subject.startsWith('foot8:')){
      // Two rows of four, at rest (FOOT-VIEWS): E SE S SW / W NW N NE.
      const type=subject.slice(6),CA=window.ConquerCombatAnim;
      try{
        ctx=g;State.view.scale=Math.min(w*.03,h*.065);
        FOOT_VIEW_NAMES.forEach((view,i)=>{
          const p={x:w*(.125+.25*(i%4)),y:h*(i<4?.44:.92)},unit={id:'asset-lab-'+type,engaged:false};
          CA.drawFigure(p,0,type,unit.id,0,null,CA.pose(unit,0),view);
          if(type==='herald'){
            const t=footTurn(view),base={x:p.x,y:p.y},draw=()=>drawHeraldStandard(g,base,'lab-herald',0,null,false,null,'infantry');
            withStandardWind(g,t,base,p,5.4*militaryScale()*.1,draw);   // STANDARD-WIND, as in battle
          }
        });
      }catch(error){
        console.warn('Asset Lab foot views could not render',subject,error);
        placeholder(canvas,'ANTEPRIMA DAL LAB');
      }finally{ctx=previous;State.view.scale=oldScale}
      return;
    }
    if(subject.startsWith('standard8:')){
      // HERALDIC STANDARDS: two rows of four (E SE S SW / W NW N NE), at the battle's proportions
      // (regiment standard = zoom x .6, the herald ~1/3 of it); the knight's standard alone (he rides).
      const role=subject.slice(10),CA=window.ConquerCombatAnim;
      try{
        ctx=g;State.view.scale=Math.min(w*.0062,h*.0124);   // the longest cloth (cavalry) stays in its cell
        FOOT_VIEW_NAMES.forEach((view,i)=>{
          const p={x:w*(.125+.25*(i%4)),y:h*(i<4?.46:.94)},unit={id:'asset-lab-herald',engaged:false};
          if(role!=='knight')CA.drawFigure(p,0,'herald',unit.id,0,null,CA.pose(unit,0),view);
          const t=footTurn(view),base={x:p.x,y:p.y},draw=()=>drawHeraldStandard(g,base,'lab-standard',0,null,true,.25,role);
          withStandardWind(g,t,base,p,5.4*militaryScale()*.1,draw);   // STANDARD-WIND: one wind for the eight views
        });
      }catch(error){
        console.warn('Asset Lab standard views could not render',subject,error);
        placeholder(canvas,'ANTEPRIMA DAL LAB');
      }finally{ctx=previous;State.view.scale=oldScale}
      return;
    }
    if(subject==='standards:factions'){
      // Rows: the realm's arms (State.heraldry), the DEV enemy and the outlaws (ConquerCombatRules
      // liveries with their arms); columns: the six roles' shapes and finials.
      const roles=['levySpear','levyArcher','infantry','archer','manAtArms','knight'],rules=window.ConquerCombatRules;
      const rows=[null,rules?.liveryOf('dev_hostile')||{main:'#171716',alt:'#2f5fb3'},rules?.liveryOf('outlaw')||{main:'#4a5233',alt:'#7a6446'}];
      try{
        State.view.scale=Math.min(w*.0078,h*.0105);
        rows.forEach((livery,r)=>roles.forEach((role,c)=>{
          const base={x:w*(.13+c*.162),y:h*(.31+r*.33)};
          withStandardWind(g,null,base,base,0,()=>drawHeraldStandard(g,base,'lab-standard',0,livery,true,(c%3-1)*.25,role));
        }));
      }catch(error){
        console.warn('Asset Lab standards could not render',subject,error);
        placeholder(canvas,'ANTEPRIMA DAL LAB');
      }finally{State.view.scale=oldScale}
      return;
    }
    try{
      ctx=g;State.view.scale=Math.min(w*.09,h*.14);
      const p={x:w*.5,y:h*.78};
      if(item.tool&&window.ConquerWorkAnim){
        // Frozen at the stroke, where the pose and the tool read best.
        const T=window.ConquerWorkAnim.TOOLS[item.tool];
        window.ConquerWorkAnim.drawWorkerUnmasked({...LAB_VILLAGER,id:'asset-lab-worker-'+item.tool,p},item.tool,T?T.period*T.hit:0,1);
      }else if(subject==='villager'){
        drawVillagerFigureUnmasked({...LAB_VILLAGER,p});
      }else{
        const unit={id:'asset-lab-'+subject,engaged:false};
        window.ConquerCombatAnim.drawFigure(p,0,subject,unit.id,0,null,
          window.ConquerCombatAnim.pose(unit,0));
      }
    }catch(error){
      console.warn('Asset Lab figure thumbnail could not render',subject,error);
      placeholder(canvas,'ANTEPRIMA DAL LAB');
    }finally{ctx=previous;State.view.scale=oldScale}
  }
  // A wardrobe piece worn by the four civil classes (L1-L4), drawn by the game's own figure code.
  function renderWardrobe(canvas,item){
    const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height,W=window.ConquerWardrobe;
    g.clearRect(0,0,w,h);
    const previous=ctx,oldScale=State.view.scale;
    try{
      ctx=g;State.view.scale=Math.min(w*.045,h*.1);
      if(item.lady){
        const pal=W.classPalette('elite')||['#d83a2e','#c3261e','#2f6fd6','#2358b8'];
        ['red','blonde','black','brown'].forEach((hair,i)=>{
          const id='lady-'+item.key+'-'+i,colors=[pal[(i*2)%pal.length],pal[(i*2)%pal.length]];
          drawVillagerFigureUnmasked({id,kind:'elite',sex:'female',age:'adult',hair,colors,
            outfit:W.compose([item.key],id,'elite',colors[0]),p:{x:w*(.2+i*.2),y:h*.74}});
        });
        return;
      }
      [['peasant','male'],['artisan','female'],['merchant','male'],['elite','female']].forEach(([kind,sex],i)=>{
        const id='wardrobe-'+item.key+'-'+kind,pal=W.classPalette(kind)||['#8c6b3f','#5d4a32'],colors=[pal[0],pal[2]];
        drawVillagerFigureUnmasked({id,kind,sex,age:'adult',hair:'brown',colors,
          outfit:W.compose(item.pieces||[item.key],id,kind,colors[0]),p:{x:w*(.2+i*.2),y:h*.74}});
      });
    }catch(error){
      console.warn('Asset Lab wardrobe thumbnail could not render',item.key,error);
      placeholder(canvas,'ANTEPRIMA NON DISPONIBILE');
    }finally{ctx=previous;State.view.scale=oldScale}
  }
  // Rotation sets: the pre-rendered frame closest to the requested heading.
  function rotationFrame(item,rotationDegrees){
    const want=((rotationDegrees%360)+360)%360;
    return item.rotations.reduce((best,f)=>{
      const d=Math.min(Math.abs(f.deg-want),360-Math.abs(f.deg-want)),b=Math.min(Math.abs(best.deg-want),360-Math.abs(best.deg-want));
      return d<b?f:best;
    });
  }
  // stateId: for fortifications, '3d' (the mesh) or an engine state (a World 3D capture; rotation in 90° views).
  function makePreview(item,container,large,rotationDegrees=0,stateId=defaultState(item)){
    container.replaceChildren();
    container.classList.toggle('builder-icon-preview-host',!!item.source?.startsWith('src/assets/builder-icons/'));
    if(item.kind==='castle'&&stateId&&stateId!=='3d'){
      const c=engineCapture(item,stateId,Math.round(rotationDegrees/90)%4);
      if(!c?.dataUrl){container.textContent='Cattura non disponibile';return}
      const im=document.createElement('img');im.src=c.dataUrl;im.alt=item.title+' · '+stateId;im.className='engine-capture';
      container.appendChild(im);return;
    }
    if(item.kind==='file'){
      const url=item.rotations&&rotationDegrees?'./'+rotationFrame(item,rotationDegrees).file:item.url;
      const im=document.createElement('img');im.src=url;im.alt=item.title;im.loading=large?'eager':'lazy';
      im.decoding='async';im.addEventListener('error',()=>{container.textContent='File non caricabile';});
      container.appendChild(im);return;
    }
    if(item.kind==='symbol')return renderSymbol(container,item);
    const canvas=document.createElement('canvas');canvas.width=large?680:248;canvas.height=large?390:156;
    canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Anteprima '+item.title);
    container.appendChild(canvas);
    if(item.kind==='schematic')return renderSchema(canvas,item);
    if(item.kind==='model'||item.kind==='animal'||item.kind==='castle')return renderModel(canvas,item,rotationDegrees,occupancyMode,large?artPaint(item):null);
    if(item.kind==='figure')return renderFigure(canvas,item,rotationDegrees);
    if(item.kind==='wardrobe')return renderWardrobe(canvas,item);
    if(item.kind==='gore'){
      const g=canvas.getContext('2d');g.fillStyle='#8f9a6a';g.fillRect(0,0,canvas.width,canvas.height);
      try{window.ConquerGore.drawLabSample(g,canvas.width,canvas.height,item.key)}
      catch(error){console.warn('Asset Lab gore thumbnail could not render',item.key,error);placeholder(canvas,'ANTEPRIMA NON DISPONIBILE')}
    }
  }
  let currentCategory='Tutti',currentFamily='',currentFormat='',query='',selectedId='',selectedRotation=0,selectedItem=null,selectedState=null;
  // ARTE commissioning colours: the inspector of a work of art lets you choose the colour of each
  // slot (ConquerArtColors), as the commission will; the choice lives here, per archetype.
  const artColors={};
  const isArt=item=>item?.registry==='ConquerArtModels'&&!!window.ConquerArtColors;
  function artPaint(item){return isArt(item)?window.ConquerArtColors.paint(item.key,artColors[item.key]):null}
  function renderArtColors(item){
    const box=byId('assetArtColors');if(!box)return;
    box.replaceChildren();box.hidden=!isArt(item);if(box.hidden)return;
    const AC=window.ConquerArtColors,chosen=AC.normalize(item.key,artColors[item.key]);
    const refresh=()=>{renderArtColors(item);makePreview(item,byId('assetDetailPreview'),true,selectedRotation,selectedState)};
    const set=(id,hex)=>{artColors[item.key]={...AC.normalize(item.key,artColors[item.key]),[id]:hex};refresh()};
    const head=document.createElement('div');head.className='art-colors-head';
    head.innerHTML='<span class="caption">Colori della commissione</span>';
    const reset=document.createElement('button');reset.type='button';reset.textContent='Colori originali';
    reset.disabled=!Object.keys(AC.diff(item.key,artColors[item.key])).length;
    reset.onclick=()=>{delete artColors[item.key];refresh()};head.appendChild(reset);box.appendChild(head);
    for(const slot of AC.slots(item.key)){
      const row=document.createElement('div');row.className='art-color-row';
      const label=document.createElement('label');label.textContent=slot.label;
      const pick=document.createElement('input');pick.type='color';pick.value=chosen[slot.id];pick.id='artColor-'+slot.id;
      label.htmlFor=pick.id;pick.title='Colore libero';pick.addEventListener('change',()=>set(slot.id,pick.value));
      const sw=document.createElement('div');sw.className='art-swatches';
      for(const [name,hex] of Object.entries(AC.swatches(slot.swatches))){
        const b=document.createElement('button');b.type='button';b.style.background=hex;b.title=name;b.setAttribute('aria-label',slot.label+': '+name);
        b.setAttribute('aria-pressed',String(hex.toLowerCase()===chosen[slot.id]));b.onclick=()=>set(slot.id,hex.toLowerCase());sw.appendChild(b);
      }
      row.append(label,pick,sw);box.appendChild(row);
    }
  }
  function setStonePalette(id){
    if(!['gray','sandstone','tuff','limestone','granite'].includes(id))return false;
    if(stonePaletteId===id)return true;
    stonePaletteId=id;
    byId('assetStoneColor').value=id;
    // The iframe runs the actual engine. Preview suppresses local/cloud saves and resource changes.
    engine?.ConquerStoneColor?.preview(id);
    meshCache.clear();captureCache.clear();
    window.ConquerAssetAudit?.invalidate?.();
    refresh();
    if(selectedItem)selectItem(selectedItem,selectedState);
    return true;
  }
  byId('assetStoneColor')?.addEventListener('change',e=>setStonePalette(e.target.value));
  let observer=null;
  const snapshotMode=()=>selectedItem?.kind==='castle'&&selectedState&&selectedState!=='3d';
  function renderStateBar(item){
    const bar=byId('assetStateBar');if(!bar)return;
    bar.replaceChildren();bar.hidden=!item.states;
    if(!item.states)return;
    let group=null;
    for(const st of item.states){
      if(st.group!==group){group=st.group;const tag=document.createElement('span');tag.textContent=group;bar.appendChild(tag)}
      const b=document.createElement('button');b.type='button';b.textContent=st.label;b.dataset.state=st.id;
      b.setAttribute('aria-pressed',String(st.id===selectedState));
      b.onclick=()=>selectState(st.id);bar.appendChild(b);
    }
  }
  function selectState(stateId){
    if(!selectedItem?.states?.some(s=>s.id===stateId))return;
    const wasSnapshot=snapshotMode();selectedState=stateId;
    if(wasSnapshot!==snapshotMode())selectedRotation=0;
    renderStateBar(selectedItem);updateRotationLabels();
    byId('assetRotationValue').textContent=selectedRotation+'°';
    byId('assetPreviewNote').textContent=snapshotMode()?'Render World 3D del gioco (ConquerAssetStage), terreno rimosso.':'Geometria costruita dal motore di gioco (ConquerCastle3D).';
    makePreview(selectedItem,byId('assetDetailPreview'),true,selectedRotation,selectedState);
  }
  // 3D meshes turn by 15°, game captures by the camera's four 90° views.
  function updateRotationLabels(){
    const step=snapshotMode()?90:15;
    byId('assetRotateLeft').textContent='↶ −'+step+'°';byId('assetRotateRight').textContent='+'+step+'° ↷';
    byId('assetRotateLeft').setAttribute('aria-label','Ruota di '+step+' gradi a sinistra');
    byId('assetRotateRight').setAttribute('aria-label','Ruota di '+step+' gradi a destra');
  }
  function selectItem(item,stateId){
    if(!item)return;
    if(selectedId!==item.id)selectedRotation=0;
    selectedItem=item;selectedId=item.id;
    selectedState=item.states?.some(s=>s.id===stateId)?stateId:defaultState(item);
    renderStateBar(item);updateRotationLabels();
    document.querySelectorAll('.asset-card').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.id===item.id)));
    byId('assetDetailName').textContent=item.title;
    byId('assetDetailMeta').textContent=item.category+' / '+item.family+' · '+item.format;
    byId('assetDetailSource').textContent=item.source;
    const live=!!item.subject&&!!document.querySelector('[data-subject="'+item.subject+'"]');
    document.body.classList.toggle('asset-figure',live);
    document.body.classList.toggle('asset-catalog-static',!live);
    const art=byId('assetDetailPreview');art.hidden=live;
    byId('assetAnimationPanel').hidden=!live;
    const rotatable=item.kind==='model'||item.kind==='animal'||item.kind==='castle'||item.subject==='wagon3d'||!!item.rotations;
    byId('assetRotationControls').hidden=!rotatable;
    byId('assetRotationValue').textContent=selectedRotation+'°';
    const label=byId('assetPreviewNote');
    label.textContent=live?'Anteprima animata dal motore di gioco.':snapshotMode()?'Render World 3D del gioco (ConquerAssetStage), terreno rimosso.':
      item.kind==='castle'?'Geometria costruita dal motore di gioco (ConquerCastle3D).':item.rotations?'Fotogrammi pre-renderizzati ogni 15°.':item.note||'';
    if(live){
      document.querySelector('[data-subject="'+item.subject+'"]').click();
      if(item.action)document.querySelector('#actions [data-action="'+item.action+'"]')?.click();
    }else makePreview(item,art,true,selectedRotation,selectedState);
    const link=byId('assetBuilderLink');link.hidden=!item.builder;
    renderArtColors(item);
    details.hidden=false;
  }
  function rotateSelection(delta){
    if(!selectedItem||byId('assetRotationControls').hidden)return;
    if(snapshotMode())delta=Math.sign(delta)*90;
    selectedRotation=((selectedRotation+delta)%360+360)%360;
    byId('assetRotationValue').textContent=selectedRotation+'°';
    const live=!byId('assetAnimationPanel').hidden;
    if(live)window.ConquerLab?.rotate3d(delta);
    else makePreview(selectedItem,byId('assetDetailPreview'),true,selectedRotation,selectedState);
  }
  byId('assetRotateLeft').addEventListener('click',()=>rotateSelection(-15));
  byId('assetRotateRight').addEventListener('click',()=>rotateSelection(15));
  // A 512 x 512 PNG of an entry as the Lab shows it (state and rotation included): meshes are
  // re-rendered at that size, captures, files and symbols are fitted into the square.
  async function exportImage(item,stateId=defaultState(item),rotationDegrees=0,size=512,occupancy=occupancyMode){
    const out=document.createElement('canvas');out.width=out.height=size;
    if(item.kind==='model'||item.kind==='animal'||item.kind==='castle'&&(!stateId||stateId==='3d')){
      renderModel(out,item,rotationDegrees,occupancy);return out.toDataURL('image/png');
    }
    const box=document.createElement('div');makePreview(item,box,true,rotationDegrees,stateId);
    let el=box.querySelector('canvas,img,svg');if(!el)throw new Error('export: nessun render per '+item.id);
    if(el.tagName.toLowerCase()==='svg'){const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(el));el=im}
    if(el.tagName==='IMG'&&!(el.complete&&el.naturalWidth))await new Promise(res=>{el.onload=el.onerror=res});
    const w=el.naturalWidth||el.width,h=el.naturalHeight||el.height,k=Math.min((size-16)/(w||1),(size-16)/(h||1));
    out.getContext('2d').drawImage(el,(size-w*k)/2,(size-h*k)/2,w*k,h*k);
    return out.toDataURL('image/png');
  }
  const OCCUPANCY_LABEL={off:'Occupazione: no',depth:'Occupazione: occlusione corretta',overlay:'Occupazione: come nel gioco (sopra)'};
  byId('assetOccupancy')?.addEventListener('click',e=>{
    occupancyMode={off:'depth',depth:'overlay',overlay:'off'}[occupancyMode];
    e.currentTarget.textContent=OCCUPANCY_LABEL[occupancyMode];
    if(selectedItem)makePreview(selectedItem,byId('assetDetailPreview'),true,selectedRotation,selectedState);
  });
  byId('assetExportPng')?.addEventListener('click',async()=>{
    if(!selectedItem)return;
    const a=document.createElement('a');a.href=await exportImage(selectedItem,selectedState,selectedRotation);
    a.download=selectedItem.id+(selectedState&&selectedState!=='3d'?'-'+selectedState:'')+(selectedRotation?'-r'+selectedRotation:'')+'-512.png';a.click();
  });
  function updateFilters(){
    filters.replaceChildren();
    for(const category of CATEGORY_ORDER.filter(c=>c==='Tutti'||items.some(x=>x.category===c))){
      const button=document.createElement('button');button.type='button';button.textContent=category;
      button.setAttribute('aria-pressed',String(category===currentCategory));
      button.onclick=()=>{currentCategory=category;currentFamily='';refresh()};
      filters.appendChild(button);
    }
    const fam=byId('assetFamily');fam.replaceChildren(new Option('Tutte le famiglie',''));
    const visible=items.filter(x=>currentCategory==='Tutti'||x.category===currentCategory);
    for(const v of [...new Set(visible.map(x=>x.family))].sort((a,b)=>a.localeCompare(b,'it'))){
      fam.appendChild(new Option(v,v));
    }
    fam.value=currentFamily;
  }
  // Only real fields are searchable: a missing key must not match the word "undefined".
  const searchText=x=>[x.title,x.family,x.category,x.key,x.source,x.format].filter(Boolean).join(' ').toLocaleLowerCase('it');
  function refresh(){
    updateFilters();
    const subset=items.filter(x=>(currentCategory==='Tutti'||x.category===currentCategory)&&
      (!currentFamily||x.family===currentFamily)&&(!currentFormat||x.kind===currentFormat)&&
      (!query||searchText(x).includes(query)));
    byId('assetCount').textContent=subset.length+' / '+items.length+' asset';
    gallery.replaceChildren();
    if(observer)observer.disconnect();
    const drawQueue=[];
    for(const item of subset){
      const card=document.createElement('button');card.type='button';card.className='asset-card';
      card.dataset.id=item.id;card.setAttribute('aria-selected',String(item.id===selectedId));
      const visual=document.createElement('div');visual.className='asset-card-visual';
      const title=document.createElement('strong');title.textContent=item.title;
      const sub=document.createElement('small');sub.textContent=item.family+' · '+item.format;
      card.append(visual,title,sub);card.onclick=()=>selectItem(item);
      gallery.appendChild(card);
      if(item.kind==='file'||item.kind==='symbol')makePreview(item,visual,false);
      else drawQueue.push({card,item,visual});
    }
    if(!subset.length){const p=document.createElement('p');p.className='catalog-empty';p.textContent='Nessun asset corrisponde ai filtri.';gallery.appendChild(p)}
    if('IntersectionObserver'in window){
      const queued=new Map(drawQueue.map(q=>[q.card,q]));
      observer=new IntersectionObserver(entries=>{
        for(const e of entries)if(e.isIntersecting){
          const q=queued.get(e.target);if(q){makePreview(q.item,q.visual,false);queued.delete(e.target)}
          observer.unobserve(e.target);
        }
      },{root:gallery,rootMargin:'140px'});
      for(const q of drawQueue)observer.observe(q.card);
    }else for(const q of drawQueue)makePreview(q.item,q.visual,false);
  }
  byId('assetSearch').addEventListener('input',e=>{query=e.target.value.trim().toLocaleLowerCase('it');refresh()});
  byId('assetFamily').addEventListener('change',e=>{currentFamily=e.target.value;refresh()});
  byId('assetFormat').addEventListener('change',e=>{currentFormat=e.target.value;refresh()});
  byId('assetReset').addEventListener('click',()=>{currentCategory='Tutti';currentFamily='';currentFormat='';query='';
    byId('assetSearch').value='';byId('assetFormat').value='';refresh()});
  window.ConquerAssetCatalog={items,refresh,select:(id,state)=>{const item=items.find(x=>x.id===id);if(item)selectItem(item,state)},
    selectState,get selected(){return selectedId},get state(){return selectedState},get rotation(){return selectedRotation},
    get engineReady(){return !!engine},get stonePaletteId(){return stonePaletteId},setStonePalette,
    // The Lab's own renderers, for src/asset-audit.js: the audit looks at exactly what the Lab shows.
    lab:{makePreview,modelMesh,engineCapture,defaultState,rotationFrame},exportImage};
  // Reparent the existing native animation canvas: the animator retains its context.
  const liveCanvas=byId('c');if(liveCanvas)byId('assetAnimationPanel').appendChild(liveCanvas);
  refresh();
  selectItem(items.find(x=>x.id==='animal:sheep')||items[0]);
  // The engine frame is heavy: start it once the catalogue is on screen.
  setTimeout(loadEngine,0);
})();
