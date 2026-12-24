'use strict';
// CONQUER /assedio — reverse siege (ATTACK-261117). The player's company reaches an enemy fief held
// by the AI and besieges it. Reuses the tactical siege as it is: the besiegers are the engine's
// `enemy` side (assault AI, ladders, towers, rams, trebuchets, sectors to the keep) with faction
// 'player_army' and the player's orders (settlement-combat.js); the castle's garrison is the
// engine's `units` side, driven here by a small defence AI on top of its own seeking, falling
// back and tower archers. The castle is a test layout (layouts/TEST.json, Portoreale) in its own
// save slot (settlement-app-persistence.js): the player's settlement is never read or touched.
// From MARCH (march/ui.js): ?from=march&fief=<id>&spearmen=&archers=&knights=&garrison= — the
// outcome goes back in localStorage OUTCOME_KEY, MARCH applies it (ConquerMarch.applyAssaultOutcome).
(function(){
  if(!window.__CONQUER_ATTACK_MODE__)return;
  const VERSION=1,LAYOUT='TEST',OUTCOME_KEY='conquer.march.assaultOutcome',SEED_GUARD='conquer.assedio.seeding';
  const q=new URLSearchParams(location.search);
  const FIEF=window.__CONQUER_ATTACK_FIEF__||'portoreale',FROM_MARCH=q.get('from')==='march';
  // A MARCH launch token: a new assault on a fief already fought keeps its damaged castle.
  const LAUNCH=/^[\w.-]{1,64}$/.test(q.get('launch')||'')?q.get('launch'):null;
  const count=(k,def,max=80)=>{if(!q.get(k))return def;const n=Math.floor(Number(q.get(k)));return Number.isFinite(n)&&n>=0?Math.min(max,n):def};
  // The MARCH company's default roster (march/engine.js initial()).
  const TROOPS={spearmen:count('spearmen',24),archers:count('archers',12),knights:count('knights',6,20)};
  const GARRISON=count('garrison',30,120);
  const C=()=>window.ConquerCombat,R=()=>window.ConquerCombatRules,S=()=>window.ConquerSiege,CI=()=>window.ConquerCircle;
  const KIND={spearmen:'infantry',archers:'archer',knights:'knight'},TROOP_OF={infantry:'spearmen',archer:'archers',knight:'knights'};
  const living=u=>!!u&&!u.defeated&&!(u.stats&&u.stats.hp<=0);
  const say=m=>{try{status(m)}catch{}};
  let hud=null,lastThink=0,lastHud=0;

  // ---------------------------------------------------------------- the castle (seeding)
  // First visit, or after «Ricomincia»: the slot gets the test layout, marked as a siege to set up.
  async function seed(){
    try{if(Number(sessionStorage.getItem(SEED_GUARD)||0)>2){say('Assedio: impossibile preparare il castello');return}
      sessionStorage.setItem(SEED_GUARD,String(Number(sessionStorage.getItem(SEED_GUARD)||0)+1))}catch{}
    const res=await fetch('layouts/'+LAYOUT+'.json',{cache:'no-store'});
    if(!res.ok){say('Assedio: layout '+LAYOUT+' non trovato');return}
    const x=await res.json();
    x.combat={...(x.combat||{}),enemy:[],storms:[],attack:{version:VERSION,phase:'setup',fief:FIEF,launch:LAUNCH}};
    x.clock={day:Math.floor(Number(x.clock?.day)||0)+.3,speed:0};
    localStorage.setItem(localStorageKey(),JSON.stringify(x));
    location.reload();
  }
  function restart(){
    if(!confirm('Ricominciare l\'assedio da capo? Il castello torna intatto.'))return;
    try{localStorage.removeItem(localStorageKey());sessionStorage.removeItem(SEED_GUARD)}catch{}
    seed();
  }

  // ---------------------------------------------------------------- geometry
  function castle(){
    const walls=State.structures.filter(s=>['wall','tower','gate'].includes(s.type));
    if(!walls.length)return null;
    const xs=[],ys=[];
    for(const s of walls){if(s.a&&s.b){xs.push(s.a.x,s.b.x);ys.push(s.a.y,s.b.y)}else{xs.push(s.x);ys.push(s.y)}}
    const box={x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)};
    return{...box,c:{x:(box.x0+box.x1)/2,y:(box.y0+box.y1)/2},r:Math.hypot(box.x1-box.x0,box.y1-box.y0)/2};
  }
  const free=p=>p.x>2&&p.y>2&&p.x<WORLD-2&&p.y<WORLD-2&&!pointBlockedForPeasant(p,'assedio')&&
    !(typeof terrainElevation==='function'&&terrainElevation(p)<-.05);
  const insideBox=(p,b,m=0)=>p.x>b.x0+m&&p.x<b.x1-m&&p.y>b.y0+m&&p.y<b.y1-m;
  // n points on open ground: a block of rows from `at`, facing `toward`.
  function formation(at,toward,n,{gap=.75,rowLen=8,taken=[]}={}){
    const dx=toward.x-at.x,dy=toward.y-at.y,L=Math.hypot(dx,dy)||1,fx=dx/L,fy=dy/L,sx=-fy,sy=fx,out=[];
    for(let i=0,k=0;out.length<n&&k<n*12;k++){
      const row=Math.floor(i/rowLen),col=i%rowLen-(rowLen-1)/2,j=Math.floor(k/n);
      const p={x:at.x+sx*col*gap-fx*(row+j*.5)*gap,y:at.y+sy*col*gap-fy*(row+j*.5)*gap};
      i++;
      if(free(p)&&!taken.some(t=>Math.hypot(t.x-p.x,t.y-p.y)<.45)){out.push(p);taken.push(p)}
    }
    return out;
  }
  // The army camps out of bow range, on the side with the most open ground.
  function deployment(b){
    let best=null;
    for(let a=0;a<16;a++){
      const ang=a/16*Math.PI*2,R0=b.r+12,p={x:b.c.x+Math.cos(ang)*R0,y:b.c.y+Math.sin(ang)*R0};
      let open=0;for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)if(free({x:p.x+i*1.2,y:p.y+j*1.2}))open++;
      // Prefer the side away from the open village (south of Portoreale: the castle's back).
      const score=open-(insideBox(p,{x0:b.x0-6,x1:b.x1+6,y0:b.y0-6,y1:b.y1+6})?100:0);
      if(open>=30&&(!best||score>best.score))best={p,score};
    }
    return best?.p||{x:b.c.x,y:Math.min(WORLD-10,b.y1+14)};
  }

  // ---------------------------------------------------------------- setup (once per siege)
  function unit(kind,p,extra={}){
    const u={id:extra.id||'atk-'+kind+'-'+Math.random().toString(36).slice(2,9),kind,combatKind:kind,x:p.x,y:p.y,target:null,...extra};
    R()?.ensure?.(u,kind);return u;
  }
  function setup(){
    const b=castle();if(!b){say('Assedio: nessun castello nel layout');return false}
    const towers=State.structures.filter(s=>s.type==='tower'&&!underConstruction(s));
    // Garrison: about a third on the towers, the captain, squads of five pikemen and men-at-arms.
    let archers=Math.round(GARRISON*.3);
    for(const t of towers){
      const slots=S()?.archerSlots?.(t)?.length??5,n=Math.min(slots,Math.ceil(archers/Math.max(1,towers.length-towers.indexOf(t))));
      t.archerCount=n;archers-=n;
    }
    C()?.invalidateArchers?.();
    const ground=Math.max(2,GARRISON-Math.round(GARRISON*.3)+archers-1),squads=Math.floor(ground*.5/5),men=ground-squads*5;
    const yard=formation({x:b.c.x,y:b.c.y},{x:b.c.x,y:b.y0},1+squads+men,{gap:1.1,rowLen:6,taken:[]}).filter(p=>insideBox(p,b,1));
    const units=C().units();units.length=0;
    let i=0;const at=()=>yard[i++%Math.max(1,yard.length)]||b.c;
    units.push(unit('captain',at(),{id:'def-captain'}));
    for(let k=0;k<squads;k++)units.push(unit('squad',at(),{id:'def-squad-'+k,experience:0}));
    for(let k=0;k<men;k++)units.push(unit('infantry',at(),{id:'def-man-'+k}));
    // The gates shut; the village outside takes to its houses.
    for(const g of State.structures)if(g.type==='gate')S()?.setGateClosed?.(g.id,true);
    // The army: spearmen in front, archers behind, knights on the wings.
    const camp=deployment(b),E=C().enemy();E.length=0;
    const taken=[];
    const ranks=[['spearmen',camp],['archers',{x:camp.x+(camp.x-b.c.x)*.12,y:camp.y+(camp.y-b.c.y)*.12}]];
    for(const [troop,p] of ranks)for(const [n,pt] of formation(p,b.c,TROOPS[troop],{taken}).entries())
      E.push(unit(KIND[troop],pt,{id:'army-'+troop+'-'+n,faction:'player_army',stance:'hold',order:{...pt}}));
    const dx=b.c.x-camp.x,dy=b.c.y-camp.y,L=Math.hypot(dx,dy)||1;
    for(let n=0;n<TROOPS.knights;n++){
      const side=n%2?1:-1,k=Math.floor(n/2),p0={x:camp.x+(-dy/L)*side*(7+k*1.2),y:camp.y+(dx/L)*side*(7+k*1.2)};
      const pt=formation(p0,b.c,1,{taken})[0]||p0;
      E.push(unit('knight',pt,{id:'army-knights-'+n,faction:'player_army',stance:'hold',order:{...pt}}));
    }
    C().setAttackState({version:VERSION,phase:'battle',fief:FIEF,from:FROM_MARCH?'march':null,launch:LAUNCH,startedDay:State.clock.day,
      troops:{...TROOPS},garrison:GARRISON,camp,name:State.village?.name||'il castello'});
    CI()?.invalidate?.('reverse siege set up');
    // The page may still be laying out: centre again once it has settled.
    focus(camp,b.c);setTimeout(()=>focus(camp,b.c),900);
    say('Siete arrivati sotto '+(State.village?.name||'il castello')+': le porte sono chiuse. Seleziona gli uomini e scegli come attaccare.');
    return true;
  }
  function focus(a,b){
    try{
      const p={x:(a.x*2+b.x)/3,y:(a.y*2+b.y)/3},r=wrap.getBoundingClientRect();State.view.scale=Math.max(State.view.scale||1,1.3);
      // Centre of the field left free by the panel on the left (wide screens only).
      const cx=r.width>900?r.width/2+130:r.width/2;
      for(let k=0;k<4;k++){const s=w2s(p,0);State.view.x+=cx-s.x;State.view.y+=r.height/2-s.y}
      invalidateSceneCache?.();draw();
    }catch{}
  }

  // ---------------------------------------------------------------- defence AI
  // On top of the engine's own defence (seeking foes on the ground, tower archers following the
  // fight, falling back sector by sector): men go up onto the wall where a ladder or a tower is
  // set, two to three per engine, before the attackers reach the top.
  function defend(){
    const ww=window.ConquerWallWalk,units=C().units().filter(u=>living(u)&&!u.routing);
    if(!ww)return;
    for(const s of State.combat?.storms||[]){
      if(s.done||s.burnt||!['ladder','tower'].includes(s.kind)||!ww.edgeOf?.(s.wallId))continue;
      const top=ww.at({wallId:s.wallId,t:s.t});if(!top)continue;
      const posted=units.filter(u=>u.defendStorm===s.id&&(u.wall||u.legs?.length)).length;
      if(posted>=(s.kind==='tower'?3:2))continue;
      const idle=units.filter(u=>!u.wall&&!u.legs?.length&&!u.engaged&&!u.climbing&&!u.retreatTo&&!u.defendStorm&&u.kind!=='captain')
        .sort((a,b)=>Math.hypot(a.x-top.x,a.y-top.y)-Math.hypot(b.x-top.x,b.y-top.y))[0];
      if(!idle)continue;
      const legs=C().planLegs(idle,{wall:{wallId:s.wallId,t:s.t}},{up:'stairs'});
      if(legs){idle.legs=legs;idle.target=null;idle.path=null;idle.autoFoe=null;idle.defendStorm=s.id}
      else idle.defendStorm='none';
    }
  }

  // ---------------------------------------------------------------- outcome
  function tally(){
    const army=C().enemy().filter(e=>e.faction==='player_army');
    const alive={spearmen:0,archers:0,knights:0};
    for(const e of army)if(living(e)&&!e.routing)alive[TROOP_OF[e.combatKind||e.kind]]++;
    // Men who broke into the keep are alive and inside (combat.inKeep).
    for(const k of C().inKeep?.()||[])if(k.faction==='player_army')alive.spearmen++;
    // Men, not units: a squad is five pikemen (a patrol two).
    const garrison=C().units().filter(u=>living(u)&&!u.routing).reduce((n,u)=>n+(u.kind==='squad'?5:u.kind==='patrol'?2:1),0);
    const towerArchers=State.structures.filter(s=>s.type==='tower').reduce((n,t)=>n+(S()?.occupiedArcherSlots?.(t)?.length||0),0);
    const d=CI()?.getSnapshot?.(),deepest=d?.compartments?.slice().sort((a,b)=>b.depth-a.depth)[0]||null;
    return{alive,armyLeft:alive.spearmen+alive.archers+alive.knights,garrison,towerArchers,
      sector:deepest?{state:deepest.state,depth:deepest.depth,mastio:!!deepest.mastio}:null};
  }
  function verdict(t){
    if(t.armyLeft===0)return'defeat';
    if(t.sector?.state==='captured')return'victory';
    // No one left to hold the castle: the walls and the yard are the army's.
    if(t.garrison===0&&['invaded','infiltrated','captured'].includes(t.sector?.state||'invaded'))return'victory';
    return null;
  }
  function end(result,t=tally()){
    const a=C().attackState();if(!a||a.phase==='ended')return;
    const outcome={fief:a.fief,result,survivors:t.alive,start:a.troops,garrisonLeft:t.garrison+t.towerArchers,day:State.clock.day,at:Date.now()};
    C().setAttackState({...a,phase:'ended',outcome});
    // The castle has fallen: the archers still in the towers lay down their bows.
    if(result==='victory'){for(const s of State.structures)if(s.type==='tower')s.archerCount=0;C().invalidateArchers?.()}
    try{setTimeSpeed(0)}catch{State.clock.speed=0}
    if(a.from==='march')try{localStorage.setItem(OUTCOME_KEY,JSON.stringify(outcome))}catch{}
    try{saveLocal()}catch{}
    renderHud(true);
  }
  function withdraw(){
    const a=C().attackState();if(!a||a.phase!=='battle')return;
    if(!confirm('Ordinare la ritirata? I danni inflitti al castello restano, l\'assedio finisce.'))return;
    end('withdrawn');
  }

  // ---------------------------------------------------------------- orders
  const army=()=>C().army();
  function pick(kind){
    const list=kind?army().filter(e=>(e.combatKind||e.kind)===kind):army();
    C().selectUnits(list);setTool({kind:'combat-orders',label:list.length+' uomini selezionati · clicca la destinazione'});
  }
  function engine(kind){
    const label={ladder:'Clicca la sommità di un muro per appoggiare la scala',tower:'Clicca la sommità di un muro per la torre d\'assedio',
      ram:'Clicca la porta per l\'ariete',mantlet:'Clicca una porta o la sommità di un muro: il mantelletto copre gli arcieri dalle frecce',trebuchet:'Clicca fuori dalle mura per il trabucco',fill:'Clicca il fossato o il dirupo da colmare'}[kind];
    setTool({kind:'combat-storm',stormKind:kind,label});
  }
  function stance(s){
    const sel=C().selectedArmy(),list=sel.length?sel:army(),n=C().setArmyStance(list,s);    say(s==='free'?n+' uomini all\'assalto libero: cercano la via verso il cuore del castello':n+' uomini tengono la posizione');
  }
  function generalAssault(){
    const n=C().setArmyStance(army().filter(e=>!e.assault),'free');
    say('Assalto generale: '+n+' uomini avanzano · gli arieti si preparano alle porte chiuse');
  }

  // ---------------------------------------------------------------- HUD
  const STATE_IT={secure:'in mano nemica',alert:'in allarme',threatened:'minacciato',compromised:'breccia aperta',infiltrated:'infiltrato',
    contested:'conteso',invaded:'invaso',captured:'espugnato'};
  const RESULT_IT={victory:'Vittoria: il castello è espugnato',defeat:'Sconfitta: l\'esercito è distrutto',withdrawn:'Ritirata: l\'assedio è tolto'};
  function buildHud(){
    if(hud||!document.body)return;
    const css=document.createElement('style');
    // A column on the left, beside the tool rail and under the clock (the right holds the
    // settlement inspector and the minimap): the field in the middle stays clear.
    css.textContent='#attackHud{position:fixed;left:80px;top:134px;z-index:40;width:250px;max-height:calc(100vh - 150px);overflow:auto;background:rgba(26,20,14,.94);border:1px solid #9b7b4b;border-radius:10px;padding:9px 10px;color:#f1e6cc;font:12px/1.35 "Alegreya Sans",system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.45)}'+
      '#attackHud h3{margin:0 0 4px;font:700 15px "Cormorant SC",serif;color:#f2c772;display:flex;justify-content:space-between;gap:8px;align-items:baseline}#attackHud .row{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px;align-items:center}'+
      '#attackHud .lbl{color:#bca77f;width:100%;font-size:11px;text-transform:uppercase;letter-spacing:.04em}#attackHud button{background:#3a2f22;border:1px solid #7d6440;color:#f1e6cc;border-radius:5px;padding:4px 7px;cursor:pointer;font-size:12px}'+
      '#attackHud button:hover{background:#4d3e2b}#attackHud button.active{background:#f2c772;color:#20180c}#attackHud button.warn{border-color:#b0574a}#attackHud button.go{border-color:#c7aa67;background:#5a4a2a}'+
      '#attackHud .facts{color:#e2d5b6}#attackHud .hint{color:#bca77f;font-size:11px;margin-top:3px}#attackHud .end{margin-top:8px;padding:8px;border-radius:6px;background:#2b2216;border:1px solid #c7aa67}#attackHud .end b{color:#f2c772}'+
      '@media (max-width:700px){#attackHud{top:auto;bottom:8px;right:8px;left:8px;width:auto;max-height:42vh}}';    document.head.appendChild(css);
    hud=document.createElement('div');hud.id='attackHud';hud.setAttribute('role','region');hud.setAttribute('aria-label','Assedio');
    document.body.appendChild(hud);
    hud.addEventListener('click',e=>{
      const b=e.target.closest('button[data-a]');if(!b)return;
      const [a,arg]=b.dataset.a.split(':');
      ({pick:()=>pick(arg||null),none:()=>C().clearSelection(),engine:()=>engine(arg),stance:()=>stance(arg),general:generalAssault,
        withdraw,restart,speed:()=>setTimeSpeed(Number(arg)),back:()=>{location.href='march/'}})[a]?.();
      renderHud(true);
    });
  }
  function renderHud(force=false){
    if(!hud)buildHud();if(!hud)return;
    const now=performance.now();if(!force&&now-lastHud<400)return;lastHud=now;
    // Two parts, each rewritten only when its text changes: the counts change during the fight,
    // the buttons almost never (a click is never lost to a rewrite under the pointer).
    // The hint goes last: its length changes and must not shift the buttons under the pointer.
    if(!hud.firstChild)hud.innerHTML='<div data-part="facts"></div><div data-part="controls"></div><div data-part="hint"></div>';
    const put=(part,html)=>{const el=hud.querySelector('[data-part="'+part+'"]');if(el&&el.__html!==html){el.innerHTML=html;el.__html=html}};
    const a=C()?.attackState?.();
    if(!a){put('facts','<h3>Assedio</h3><div class="facts">Preparazione del castello nemico…</div>');put('controls','');return}
    const t=tally(),s=a.troops||TROOPS,sel=C().selectedArmy().length,tool=State.tool||{},speed=State.clock.speed;
    const on=(k)=>tool.kind==='combat-storm'&&tool.stormKind===k?' active':'';
    const facts='<b>Esercito</b> · lancieri '+t.alive.spearmen+'/'+s.spearmen+' · arcieri '+t.alive.archers+'/'+s.archers+' · cavalieri '+t.alive.knights+'/'+s.knights+
      '<br><b>Guarnigione</b> · '+t.garrison+' a terra · '+t.towerArchers+' sulle torri<br><b>Castello</b> · '+(STATE_IT[t.sector?.state]||t.sector?.state||'—')+
      // High (H2) walls: no ladder reaches them (ConquerSiege.assaultCheck), say so before the player tries.
      (State.structures.some(w=>w.type==='wall'&&!w.destroyed)&&State.structures.filter(w=>w.type==='wall'&&!w.destroyed).every(w=>(Number(w.level)||1)>=2)
        ?'<br><b>Mura</b> · alte (H2): le scale non arrivano, servono torre, ariete o trabucco':'');
    put('facts','<h3><span>Assedio di '+(a.name||'Portoreale')+'</span><span style="font-size:12px;color:#bca77f">giorno '+Math.floor(State.clock.day)+'</span></h3><div class="facts">'+facts+'</div>');
    put('hint',a.phase==='ended'?'':'<div class="hint">'+(sel?sel+' selezionati · clic sul terreno: muovono · con una macchina scelta, clic su muro o porta: la usano · clic sul muro con la scala: salgono':'Clic o riquadro sui tuoi uomini (anello blu), poi un ordine o una macchina')+'</div>');
    if(a.phase==='ended'){
      const o=a.outcome||{};
      put('controls','<div class="end"><b>'+(RESULT_IT[o.result]||o.result)+'</b><br>Sopravvissuti · '+o.survivors?.spearmen+' lancieri, '+o.survivors?.archers+' arcieri, '+o.survivors?.knights+' cavalieri · difensori rimasti '+o.garrisonLeft+
        (a.from==='march'?'<br>L\'esito è stato inviato alla campagna MARCH.':'')+
        '<div class="row">'+(a.from==='march'?'<button class="go" data-a="back">Torna alla campagna</button>':'')+'<button data-a="restart">Ricomincia l\'assedio</button></div></div>');
      return;
    }
    const html='<div class="row"><span class="lbl">Seleziona</span><button data-a="pick">Tutti</button><button data-a="pick:infantry">Lancieri</button><button data-a="pick:archer">Arcieri</button><button data-a="pick:knight">Cavalieri</button><button data-a="none">Nessuno</button></div>'+
      '<div class="row"><span class="lbl">Macchine</span><button class="'+on('ladder')+'" data-a="engine:ladder">Scala</button><button class="'+on('tower')+'" data-a="engine:tower">Torre d\'assedio</button><button class="'+on('ram')+'" data-a="engine:ram">Ariete</button><button class="'+on('mantlet')+'" data-a="engine:mantlet">Mantelletto</button><button class="'+on('trebuchet')+'" data-a="engine:trebuchet">Trabucco</button><button class="'+on('fill')+'" data-a="engine:fill">Fascine</button></div>'+
      '<div class="row"><span class="lbl">Ordini</span><button data-a="stance:hold">Tieni posizione</button><button data-a="stance:free">Assalto libero</button><button class="go" data-a="general">Assalto generale</button><button class="warn" data-a="withdraw">Ritirata</button></div>'+
      '<div class="row"><span class="lbl">Tempo</span>'+[0,1,3].map(v=>'<button class="'+(speed===v?'active':'')+'" data-a="speed:'+v+'">'+(v?v+'×':'⏸')+'</button>').join('')+'<button data-a="restart">Ricomincia</button></div>';
    put('controls',html);
  }

  // ---------------------------------------------------------------- loop
  function tick(){
    const a=C()?.attackState?.();if(!a)return;
    if(a.phase==='setup'){if(CI()?.getStatus?.().ready)setup();return}
    if(a.phase!=='battle')return;
    const now=performance.now();if(now-lastThink<500)return;lastThink=now;
    defend();
    const r=verdict(tally());if(r)end(r);
    renderHud();
  }
  // Until the game is loaded, then: seed the slot, or set the siege up and keep the HUD fresh.
  function boot(){
    // A page script did not arrive: the boot guard (index.html) asks for a reload, nothing is seeded.
    if(window.__CONQUER_SCRIPT_LOAD_FAILURES__?.length)return;
    if(!window.ConquerCombat||!State.structures||!document.body){setTimeout(boot,200);return}
    buildHud();
    const a=C().attackState();
    if(!a){seed().catch(e=>say('Assedio: layout non valido · '+e.message));return}
    // Back from MARCH for another assault on this fief: same castle (damage, rubble, broken gates).
    if(a.phase==='ended'&&LAUNCH&&LAUNCH!==a.launch){C().setAttackState({version:VERSION,phase:'setup',fief:FIEF,launch:LAUNCH});C().enemy().length=0;State.combat.storms=[]}
    try{sessionStorage.removeItem(SEED_GUARD)}catch{}
    document.querySelector('header .sub')?.replaceChildren(document.createTextNode('Assedio · '+(State.village?.name||'castello nemico')));
    setTool({kind:'combat-orders',label:'Seleziona i tuoi uomini · clic o riquadro'});
    // The setup needs the circle sectors; while paused the combat tick does not run.
    const wait=()=>{const s=C().attackState();if(s?.phase==='setup'){if(CI()?.getStatus?.().ready){setup();renderHud(true)}else setTimeout(wait,250)}};
    wait();
    setInterval(()=>{renderHud();const s=C().attackState();if(s?.phase==='battle'&&State.clock.speed===0)renderHud()},700);
  }
  window.ConquerAttack=Object.freeze({tick,tally,verdict,end,restart,setup,pick,engine,stance,generalAssault,withdraw,OUTCOME_KEY,troops:()=>({...TROOPS}),garrison:()=>GARRISON});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
