'use strict';
// DEV scenario «Campal battle»: two symmetric armies of 245 men (14 regiments a side) on an
// empty open field, the fixture of the PR #326 benchmark. Used by the DEV panel button and by
// qa/symmetric-armies-scenario.cjs, so the game and the benchmark build the same battle.
// It replaces the current combat roster, structures and terrain of the session (not saved
// unless the player saves afterwards: holdAutosave, settlement-app-persistence.js).
(function(){
  const GROUPS=Object.freeze([
    {label:'fanti_leva',role:'levySpear',kind:'infantry',blocks:5,size:20,cols:4,depth:2,centers:[-4.4,-2.2,0,2.2,4.4]},
    {label:'fanti',role:'infantry',kind:'infantry',blocks:3,size:15,cols:5,depth:5,centers:[-3,0,3]},
    {label:'arcieri_leva',role:'levyArcher',kind:'archer',blocks:2,size:20,cols:5,depth:9.5,centers:[-3,3]},
    {label:'arcieri',role:'archer',kind:'archer',blocks:2,size:15,cols:5,depth:12,centers:[-3,3]},
    {label:'armigeri',role:'manAtArms',kind:'infantry',blocks:1,size:20,cols:4,depth:7.5,centers:[0]},
    {label:'cavalieri',role:'knight',kind:'knight',blocks:1,size:10,cols:5,depth:4,centers:[11]}
  ].map(g=>Object.freeze(g)));
  // DEV scenario «Balestre» (18/12/2026): realm crossbowmen and archers behind a pike line, against
  // armoured foes (men-at-arms and knights) who march on them: armorPiercing and the flat bolt at work.
  const CROSSBOW_GROUPS=Object.freeze({
    D:Object.freeze([
      {label:'fanti',role:'infantry',kind:'infantry',blocks:2,size:15,cols:5,depth:5,centers:[-2,2]},
      {label:'balestrieri',role:'crossbowman',kind:'archer',profile:'crossbow',blocks:2,size:15,cols:5,depth:9,centers:[-2.5,2.5]},
      {label:'arcieri',role:'archer',kind:'archer',blocks:1,size:15,cols:5,depth:12,centers:[0]}
    ].map(g=>Object.freeze(g))),
    A:Object.freeze([
      {label:'armigeri',role:'manAtArms',kind:'infantry',blocks:2,size:20,cols:4,depth:14,centers:[-2.5,2.5]},
      {label:'cavalieri',role:'knight',kind:'knight',blocks:1,size:10,cols:5,depth:16,centers:[8]}
    ].map(g=>Object.freeze(g)))
  });
  // DEV scenario «Leggeri» (23/12/2026, LIGHT-TROOPS): hostile light troops (AI enemies only) against
  // a small realm army: javelin men screening in front, horse archers on both wings. Both armies are
  // commanded by the battle AI (the hostile side attacks, the realm defends): the skirmishers throw,
  // shoot and keep away from the realm's melee; the realm knights try to catch the horse archers.
  const LIGHT_GROUPS=Object.freeze({
    D:Object.freeze([
      {label:'fanti',role:'infantry',kind:'infantry',blocks:2,size:15,cols:5,depth:5,centers:[-3,3]},
      {label:'arcieri',role:'archer',kind:'archer',blocks:1,size:15,cols:5,depth:9,centers:[0]},
      {label:'cavalieri',role:'knight',kind:'knight',blocks:1,size:10,cols:5,depth:7,centers:[12]}
    ].map(g=>Object.freeze(g))),
    A:Object.freeze([
      {label:'giavellottieri',role:'javelin',kind:'archer',profile:'javelin',blocks:3,size:12,cols:6,depth:13,centers:[-6,0,6]},
      {label:'arcieri_cavallo',role:'horseArcher',kind:'archer',profile:'horseArcher',blocks:2,size:8,cols:4,depth:16,centers:[-10,10]}
    ].map(g=>Object.freeze(g)))
  });
  // DEV scenario «Cariche» (21/12/2026, D-CAV-BREAK-261221): three hostile cavalry regiments; one
  // charges the realm pikes in front (the brace stops it), one a block of levies (the breakthrough:
  // men thrown down and trampled, the front disordered), one the realm cavalry (they ride through
  // each other). Then each breaks off, rides round and charges again (the battle AI).
  const CHARGE_GROUPS=Object.freeze({
    D:Object.freeze([
      {label:'fanti',role:'infantry',kind:'infantry',blocks:1,size:20,cols:5,depth:4,centers:[-5]},
      {label:'fanti_leva',role:'levySpear',kind:'infantry',blocks:1,size:20,cols:5,depth:4,centers:[5]},
      {label:'armigeri',role:'manAtArms',kind:'infantry',blocks:1,size:20,cols:5,depth:4,centers:[-15]},
      {label:'cavalieri',role:'knight',kind:'knight',blocks:1,size:10,cols:5,depth:6,centers:[15]}
    ].map(g=>Object.freeze(g))),
    A:Object.freeze([
      {label:'cavalieri',role:'knight',kind:'knight',blocks:4,size:10,cols:5,depth:16,centers:[-5,5,15,-15]}
    ].map(g=>Object.freeze(g)))
  });
  // DEV scenario «Giostre» (22/12/2026, cavalry against cavalry): three duels of cavalry charging
  // each other. Even (10 against 10 at full speed: through each other), ride-down (10 against 3:
  // the stronger rides the weaker down) and stall (10 against 10 starting 3 U apart: too slow to ride
  // through, a swirling melee), and panic (the realm's cavalry already shaken, morale 0.3: it turns
  // away before the hostile charge reaches it).
  const JOUST_GROUPS=Object.freeze({
    D:Object.freeze([
      {label:'pari',role:'knight',kind:'knight',blocks:1,size:10,cols:5,depth:10,centers:[-12]},
      {label:'pochi',role:'knight',kind:'knight',blocks:1,size:3,cols:3,depth:10,centers:[0]},
      {label:'vicini',role:'knight',kind:'knight',blocks:1,size:10,cols:5,depth:1.5,centers:[12]},
      {label:'scossi',role:'knight',kind:'knight',blocks:1,size:10,cols:5,depth:10,centers:[24]}
    ].map(g=>Object.freeze(g))),
    A:Object.freeze([
      {label:'pari',role:'knight',kind:'knight',blocks:1,size:10,cols:5,depth:10,centers:[-12]},
      {label:'pochi',role:'knight',kind:'knight',blocks:1,size:10,cols:5,depth:10,centers:[0]},
      {label:'vicini',role:'knight',kind:'knight',blocks:1,size:10,cols:5,depth:1.5,centers:[12]},
      {label:'scossi',role:'knight',kind:'knight',blocks:1,size:10,cols:5,depth:10,centers:[24]}
    ].map(g=>Object.freeze(g)))
  });
  // DEV scenario «Artiglieria» (22/12/2026, «artiglieria: mangani, trabucchi, baliste, vorrei vederle in
  // game se funzionano in campal»): both armies bring field engines (settlement-field-artillery.js).
  // The realm holds a pike line with archers behind; its mangonels (stone, fire), a trebuchet and two
  // ballistas (bolt, fire bolt) on the flanks. The hostiles stand ARTILLERY_HOLD_S of battle time with
  // their own mangonels, trebuchet and ballista, both sides under fire (engines shoot at regiments, not
  // at each other), then march on the pikes.
  const ARTILLERY_GROUPS=Object.freeze({
    D:Object.freeze([
      {label:'fanti',role:'infantry',kind:'infantry',blocks:2,size:25,cols:5,depth:3,centers:[-3,3]},
      {label:'arcieri',role:'archer',kind:'archer',blocks:1,size:20,cols:5,depth:8.5,centers:[0]}
    ].map(g=>Object.freeze(g))),
    A:Object.freeze([
      {label:'fanti_leva',role:'levySpear',kind:'infantry',blocks:2,size:20,cols:5,depth:12,centers:[-4,4]},
      {label:'fanti',role:'infantry',kind:'infantry',blocks:1,size:15,cols:5,depth:12,centers:[0]},
      {label:'armigeri',role:'manAtArms',kind:'infantry',blocks:1,size:20,cols:5,depth:16,centers:[0]},
      {label:'cavalieri',role:'knight',kind:'knight',blocks:1,size:10,cols:5,depth:17,centers:[12]}
    ].map(g=>Object.freeze(g)))
  });
  // [type, side, depth (U from the centre line, on the side's own half), across, ammo]. The lines stand
  // within sight of each other (16 U on open ground): the mangonels (beside the realm pikes) and the
  // trebuchets reach the other line from the start.
  const ARTILLERY_ENGINES=Object.freeze([
    ['mangonel','D',3.5,-7,'stone'],['mangonel','D',3.5,7,'fire'],['trebuchet','D',14,0,'stone'],
    ['ballista','D',4,-10.5,'bolt'],['ballista','D',4,10.5,'fire'],
    ['mangonel','A',9,-7,'stone'],['mangonel','A',9,7,'fire'],['trebuchet','A',20,-3,'fire'],['ballista','A',10,-12,'bolt']
  ].map(e=>Object.freeze(e)));
  const ARTILLERY_HOLD_S=8;
  const CX=100,CY=100;
  function team(prefix,faction,sign,groups=GROUPS){
    const result=[];
    for(const group of groups)for(let block=0;block<group.blocks;block++)for(let i=0;i<group.size;i++){
      const knight=group.kind==='knight',sx=knight?.9:group.profile==='horseArcher'?1.3:.38,sy=knight?1.3:group.profile==='horseArcher'?1.7:.4;
      const lookId=group.role+'-'+block+'-'+i;
      const u={id:prefix+group.label+'-'+block+'-'+i,faction,kind:group.kind,combatKind:group.kind,troopRole:group.role,lookId,
        benchmarkGroup:group.label,benchmarkBlock:block,x:CX+sign*(group.depth+Math.floor(i/group.cols)*sy),
        y:CY+group.centers[block]+(i%group.cols-(group.cols-1)/2)*sx,target:null,facing:sign<0?0:Math.PI};
      if(group.profile)u.profile=group.profile;
      if(group.role==='levySpear'||group.role==='levyArcher'){
        // One of the three levy tunics (brown, beige, grey: ConquerCombatAppearance.LEVY_TUNICS).
        const look=ConquerCombatAppearance.levyLook(group.role,lookId);
        u.wardrobeColors=look.colors;u.wardrobeOutfit=look.outfit;
      }
      if(group.role==='manAtArms')u.manAtArmsKit=manAtArmsKit(lookId);
      if(knight)u.equipment={helmet:'greathelm',shield:'kite',crest:knightCrestKind(lookId)};
      result.push(u);
    }
    return result;
  }
  // Builds field, armies and regiments, centres the camera. Returns the roster description.
  function build(o={}){
    const groupsOf=sign=>o.groups?o.groups[sign<0?'D':'A']:GROUPS;
    if(typeof holdAutosave==='function')holdAutosave();   // before anything of the settlement is replaced
    State.clock.speed=0;State.clock.day=20.45;
    State.daylightOverride='day';State.seasonOverride='summer';State.weatherOverride='sun';
    State.biome='test';State.environment=[];State.relief={hills:[],seed:12345};
    clearReliefBandCache();
    State.fire=State.siege=null;
    window.ConquerFieldArtillery?.clear();   // engines of an earlier scenario (their crews go with the roster)
    State.village={...State.village,founded:true,wellId:'battle-well',nextGrowthDay:1e9};
    State.structures=[{id:'battle-well',type:'well',x:130,y:130}];
    ConquerSiege.restore(null);
    State.policies={...State.policies,unitHelmet:'cap',unitShield:'oval'};
    ConquerFormationGame.reset();
    ConquerCombat.restore({version:2,units:team('D-',undefined,-1,groupsOf(-1)),enemy:team('A-','dev_hostile',1,groupsOf(1)),
      zones:false,strokes:[],storms:[],wolvesSpawnedFor:State.seed+':battle-well:packs-v3'});
    ConquerCombat.threatState().lastDay=1e9;   // no random waves during the match
    ConquerWallWalk.invalidate();invalidateNavigation();invalidateSceneCache();
    const sides=[State.combat.units,State.combat.enemy],soldiers=sides.flat(),regiments=[];
    for(const [side,prefix,sign] of [[sides[0],'D-',-1],[sides[1],'A-',1]])for(const group of groupsOf(sign))for(let block=0;block<group.blocks;block++){
      const members=side.filter(u=>u.benchmarkGroup===group.label&&u.benchmarkBlock===block),id=prefix+group.label+'-'+block;
      const result=ConquerFormationGame.formRegiment(members.map(u=>u.id),{id,formation:'block',frontage:group.cols,heading:sign<0?0:Math.PI,
        anchor:{x:CX+sign*group.depth,y:CY+group.centers[block]},spacing:{x:group.kind==='knight'?.9:group.profile==='horseArcher'?1.3:.38,y:group.kind==='knight'?1.3:group.profile==='horseArcher'?1.7:.4},
        radius:group.kind==='knight'||group.profile==='horseArcher'?.42:.15,reach:group.kind==='knight'||group.profile==='horseArcher'?.6:.32,standardBearerId:members[Math.floor((group.cols-1)/2)].id});
      if(!result.ok||result.size!==group.size)throw Error('Regiment construction '+id+JSON.stringify(result));
      regiments.push({id,role:group.role,side:sign<0?'D':'A',members:members.map(u=>u.id),size:members.length,standardBearerId:members.find(u=>u.standardBearer)?.id});
    }
    const expected=[-1,1].reduce((n,sign)=>n+groupsOf(sign).reduce((m,g)=>m+g.blocks,0),0);
    if(regiments.length!==expected||regiments.some(r=>!r.standardBearerId)||soldiers.some(u=>!ConquerFormationGame.owns(u)))throw Error('Incomplete regiment roster');
    const rect=wrap.getBoundingClientRect();
    // 1.6: the pose cards (64 px at scale 2) stay at screen resolution up to a 125% display;
    // closer zoom paints the figures live (ConquerCombatAnim tileSharp).
    State.view.scale=1.6;
    for(let i=0;i<4;i++){const p=w2s({x:CX,y:CY},0);State.view.x+=rect.width/2-p.x;State.view.y+=rect.height/2-p.y}
    draw();
    return{groups:GROUPS,regiments,soldiers,sides};
  }
  // Opening orders: melee regiments charge their mirror, archers move into bow range.
  function orders(regiments){
    const out=[];
    for(const r of regiments){
      const opposite=(r.side==='D'?'A-':'D-')+r.id.slice(2);
      if(r.role==='archer'||r.role==='levyArcher'){
        const core=ConquerFormationGame.engine().get(r.id),point={x:CX+(r.side==='D'?-1:1)*(r.role==='archer'?10:8),y:core.ay};
        out.push({id:r.id,mode:'move-to-bow-range',result:ConquerFormationGame.move(r.id,point)});
      }else out.push({id:r.id,mode:'charge',target:opposite,result:ConquerFormationGame.charge(r.id,opposite)});
    }
    if(out.some(o=>!o.result?.ok))throw Error('Invalid regiment orders');
    return out;
  }
  // DEV button: build, then wait for the scene to settle (World3D rebakes the field and paints the
  // figure tiles: ~1.5 s of slow frames on a laptop) before the opening orders and the clock at 1×,
  // so the battle itself starts at full frame rate. Settled = 6 frames in a row under 40 ms, or 4 s.
  // Opening orders of CAMPAL·IA: no script, the battle AI (formation-ai.js) commands both
  // armies. The hostile side attacks, the realm defends; the player can still take a
  // regiment over (selection + panel / right-click) at any time.
  function aiOrders(){
    const ai=ConquerFormationGame.ai();if(!ai)throw Error('Battle AI not loaded');
    const K=ConquerFormationGame.commander();
    if(K){
      // one AI general per army: the hostile side is led by the strategist (formation-strategist.js:
      // no fixed doctrine, he picks and changes his plan), the realm holds its line with a deep
      // reserve; both see only what their regiments see
      ai.setDoctrine('dev_hostile','commander');ai.setDoctrine('realm','commander');
      K.configure('dev_hostile',{doctrine:'auto'});K.configure('realm',{doctrine:'defense_depth'});
    }else{ai.setDoctrine('dev_hostile','attack');ai.setDoctrine('realm','defend')}
    return ai.doctrine();
  }
  // «Balestre»: the realm holds (pikes, crossbows, bows in place), the armoured foes charge the pike line.
  function crossbowOrders(regiments){
    const out=[],pikes=regiments.filter(r=>r.side==='D'&&r.role==='infantry');
    for(const r of regiments){
      if(r.side==='D'){out.push({id:r.id,mode:'hold'});continue}
      const target=pikes[r.id.endsWith('-1')?pikes.length-1:0].id;
      const result=ConquerFormationGame.charge(r.id,target);
      if(!result?.ok)throw Error('Invalid regiment orders '+r.id);
      out.push({id:r.id,mode:'charge',target,result});
    }
    return out;
  }
  // «Cariche»: the realm foot holds (facing the riders), its cavalry and each hostile cavalry
  // regiment are locked on their target with the charge on (the AI's cavalry cycle does the rest).
  function chargeOrders(regiments){
    const ai=ConquerFormationGame.ai();if(!ai)throw Error('Battle AI not loaded');
    const pair={'A-cavalieri-0':'D-fanti-0','A-cavalieri-1':'D-fanti_leva-0','A-cavalieri-2':'D-cavalieri-0','A-cavalieri-3':'D-armigeri-0','D-cavalieri-0':'A-cavalieri-2'};
    const out=[];
    // steady men-at-arms take the wedge; the AI picks it for the hostile riders, not against the pikes
    ai.autoForm(regiments.filter(r=>r.side==='A').map(r=>r.id));
    for(const r of regiments){
      if(pair[r.id]){if(!ai.attack([r.id],pair[r.id],{charge:true}))throw Error('Invalid regiment orders '+r.id);out.push({id:r.id,mode:'charge',target:pair[r.id]});continue}
      ai.setStance([r.id],'hold');out.push({id:r.id,mode:'hold'});
    }
    return out;
  }
  // «Giostre»: each cavalry regiment locked on its mirror with the charge on.
  function joustOrders(regiments){
    const ai=ConquerFormationGame.ai();if(!ai)throw Error('Battle AI not loaded');
    const shaken=ConquerFormationGame.engine().get('D-scossi-0');if(shaken)shaken.morale=.3;
    return regiments.map(r=>{const t=(r.side==='D'?'A-':'D-')+r.id.slice(2);if(!ai.attack([r.id],t,{charge:true}))throw Error('Invalid regiment orders '+r.id);return{id:r.id,mode:'charge',target:t}});
  }
  // «Artiglieria»: the engines and their crews (after the regiment roster check), facing the foe.
  function artilleryEngines(){
    const A=window.ConquerFieldArtillery;if(!A)throw Error('Field artillery not loaded');
    return ARTILLERY_ENGINES.map(([type,side,depth,across,ammo])=>{
      const sign=side==='D'?-1:1,e=A.add({type,side:side==='D'?'realm':'dev_hostile',x:CX+sign*depth,y:CY+across,heading:sign<0?0:Math.PI,ammo,id:'art-'+side+'-'+type+'-'+across});
      if(!e)throw Error('Field engine '+type);
      return e.id;
    });
  }
  // The realm holds; the hostiles hold ARTILLERY_HOLD_S of battle time (the duel), then march: the
  // levies and the foot on the two pike blocks, the men-at-arms on the archers, the knights round the
  // flank (charging).
  function artilleryOrders(regiments){
    const ai=ConquerFormationGame.ai();if(!ai)throw Error('Battle AI not loaded');
    ai.setStance(regiments.map(r=>r.id),'hold');
    const march={'A-fanti_leva-0':'D-fanti-0','A-fanti_leva-1':'D-fanti-1','A-fanti-0':'D-fanti-0','A-armigeri-0':'D-arcieri-0','A-cavalieri-0':'D-arcieri-0'};
    const from=window.ConquerCombatRules?.time||0;
    const go=()=>{
      if(!ConquerFormationGame.engine())return;
      if((window.ConquerCombatRules?.time||0)-from<ARTILLERY_HOLD_S){requestAnimationFrame(go);return}
      for(const [id,target] of Object.entries(march))if(ConquerFormationGame.engine().get(id)){ai.setStance([id],'aggressive');ai.attack([id],target,{charge:id.includes('cavalieri')})}
      if(typeof status==='function')status('Artiglieria · i nemici avanzano sotto il tiro');
    };
    if(typeof requestAnimationFrame==='function')requestAnimationFrame(go);
    return regiments.map(r=>({id:r.id,mode:march[r.id]?'hold-then-attack':'hold',target:march[r.id]||null}));
  }
  function start(o={}){
    const crossbow=o.scenario==='crossbow',charges=o.scenario==='charges',jousts=o.scenario==='jousts',light=o.scenario==='light',artillery=o.scenario==='artillery';
    const roster=build(light?{groups:LIGHT_GROUPS}:crossbow?{groups:CROSSBOW_GROUPS}:charges?{groups:CHARGE_GROUPS}:jousts?{groups:JOUST_GROUPS}:artillery?{groups:ARTILLERY_GROUPS}:{});
    if(artillery)roster.engines=artilleryEngines();
    // Light troops raid: the hostile skirmishers ride and walk up to their reach, shoot and keep away
    // (aggressive stance on a shooting regiment, formation-ai.js), instead of the archers' defensive wait.
    const lightOrders=()=>{const d=aiOrders(),ai=ConquerFormationGame.ai();ai.setStance(roster.regiments.filter(r=>r.side==='A').map(r=>r.id),'aggressive');return d};
    const opening=light?lightOrders:o.ai?aiOrders:crossbow?()=>crossbowOrders(roster.regiments):charges?()=>chargeOrders(roster.regiments):jousts?()=>joustOrders(roster.regiments):artillery?()=>artilleryOrders(roster.regiments):()=>orders(roster.regiments);
    if(typeof status==='function')status('Campal battle · preparazione del campo…');
    const go=()=>{
      opening();
      const one=document.querySelector('[data-speed="1"]');if(one)one.click();else State.clock.speed=1;
      if(light){if(typeof status==='function')status('Leggeri · giavellottieri e arcieri a cavallo nemici contro il regno (IA contro IA)');return}
      if(crossbow){if(typeof status==='function')status('Balestre · balestrieri e arcieri del regno contro armigeri e cavalieri');return}
      if(charges){if(typeof status==='function')status('Cariche · cavalleria nemica contro picchieri, leve e cavalleria del regno');return}
      if(jousts){if(typeof status==='function')status('Giostre · cavalleria contro cavalleria: alla pari, travolgimento, mischia vorticosa, cede prima');return}
      if(artillery){if(typeof status==='function')status('Artiglieria · mangani, trabucchi e baliste tirano da entrambe le parti; poi i nemici avanzano');return}
      if(typeof status==='function')status('Campal battle · 245 contro 245, 28 reggimenti'+(o.ai?' · IA contro IA (attacco nemico, difesa del regno)':''));
    };
    if(typeof requestAnimationFrame!=='function'){go();return roster}
    const begin=performance.now();let last=begin,calm=0;
    const wait=now=>{
      calm=now-last<40?calm+1:0;last=now;
      if(typeof draw==='function')draw();
      if(calm>=6||now-begin>4000)go();else requestAnimationFrame(wait);
    };
    requestAnimationFrame(wait);
    return roster;
  }
  window.ConquerCampalBattle={GROUPS,build,orders,aiOrders,start,startAI:()=>start({ai:true}),startCrossbow:()=>start({scenario:'crossbow'}),
    startCharges:()=>start({scenario:'charges'}),startJousts:()=>start({scenario:'jousts'}),startLight:()=>start({scenario:'light'}),startArtillery:()=>start({scenario:'artillery'}),
    LIGHT_GROUPS,CROSSBOW_GROUPS,CHARGE_GROUPS,JOUST_GROUPS,ARTILLERY_GROUPS,ARTILLERY_ENGINES,ARTILLERY_HOLD_S};
})();
