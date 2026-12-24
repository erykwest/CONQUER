'use strict';
// CONQUER — Formation Movement Engine (simulation only: no DOM, no renderer, runs in Node).
// A regiment is a logical entity; each soldier stays an individual Combat Engine unit
// ({id,x,y,...}). The engine only writes x/y/facing of soldiers it owns; damage, morale,
// LOS and targeting stay in settlement-combat-rules.js. Terrain, routes and collisions
// come from an injected `world` adapter (see docs/combat-formation/API.md).
// Ported algorithms (MIT) are listed in docs/combat-formation/PROVENANCE.md.
//
// Frame: x east, y south. Heading h: forward f=(cos h, sin h), right r=(-sin h, cos h).
// Slot local coords: lat (right +), back (>=0 behind the front rank). The anchor is the
// centre of the front rank.
(function(root){
  const TAU=Math.PI*2;
  const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
  // Math.hypot is not lowered by V8 and boxes its result: hot paths use sqrt instead
  const len2=(x,y)=>Math.sqrt(x*x+y*y);
  const angDiff=(a,b)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;else if(d<-Math.PI)d+=TAU;return d};

  // PROVENANCE #1 — war-host src/sim/rng.js makeRng (mulberry32), MIT.
  function makeRng(seed){
    let a=(seed>>>0)||0x9e3779b9;
    const next=()=>{a=(a+0x6d2b79f5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};
    next.int=n=>Math.floor(next()*n);
    return next;
  }

  // Unit-class defaults in CONQUER world units (U). Speeds match settlement-combat.js tick()
  // (infantry .8 U/s, knight 1.5 U/s); spacing follows the 5-figure squad footprint (.55 U).
  // PROVENANCE #7 — depth/spacing presets after war-host data/styles.json.
  // charge / chargeAccel: speed and acceleration while charging (Coffee Battles charge, decision
  // 18/12/2026): the charge is clearly faster than the march, the cavalry's twice the infantry's
  // (Coffee Battles: march 1 U/s, infantry charge x3, cavalry x6). Provisional values.
  const CLASSES=Object.freeze({
    infantry:Object.freeze({walk:.8,run:1.15,charge:2,chargeAccel:2.4,accel:1.6,radius:.22,sx:.6,sy:.7,turn:2.2}),
    archer:Object.freeze({walk:.8,run:1.15,charge:2,chargeAccel:2.4,accel:1.6,radius:.22,sx:.75,sy:.8,turn:2.2}),
    cavalry:Object.freeze({walk:1.5,run:2.2,charge:4.4,chargeAccel:2.2,accel:1.1,radius:.42,sx:.9,sy:1.3,turn:1.2}),
    // Horse archers (23/12/2026): ride at cavalry speed (Coffee Battles march x2) but shoot and keep
    // away like archers; none of the knights' charge, impact, entanglement or unhorsing (those test
    // unitClass 'cavalry'). Looser order than the knights' wedge.
    horseArcher:Object.freeze({walk:1.5,run:2.4,charge:4.4,chargeAccel:2.2,accel:1.3,radius:.42,sx:1.3,sy:1.7,turn:1.6})
  });
  // Charge impact (Coffee Battles applyChargeImpact, decision 18/12/2026 «sì, porta la carica di
  // coffee battles con lo shock»; supersedes the 09/12 "no morale shock"). When a charging regiment
  // first touches an enemy regiment, the regiment hit loses HIT of its morale x SIDE (where it is
  // hit) x CAV_SHOCK for cavalry: a cavalry charge takes half its morale in front and breaks it on
  // the flank. For WINDOW_S the charger gets EXTRA_PER_FRONT x frontage one-sided contests per
  // exchange and the regiment hit is suppressed (-1 combat, inflicts no losses): read by
  // settlement-combat-rules.js through ConquerFormationGame. Once per target per charge order; a
  // regiment that is itself charging the attacker and is met head-on takes no impact (provisional:
  // Coffee Battles has no rule for two charges meeting).
  const CHARGE=Object.freeze({HIT:.25,SIDE:Object.freeze({front:1,flank:2,rear:3}),CAV_SHOCK:2,WINDOW_S:1,EXTRA_PER_FRONT:2});
  // Cavalry breakthrough (decision 21/12/2026 «uomini buttati a terra e fronte scompaginato», «si
  // anche calpestamento»; supersedes the dead stop of D-CHARGE-261218 for cavalry). A cavalry charge
  // that hits does not stop on the first rank: it rides FRONT_U into an unbraced front, and through
  // a flank or rear (or another cavalry charge met head-on) out THROUGH_U past the far side, slowing
  // by SLOW on the impact and by KNOCK_SLOW / SHOVE_SLOW for every man in its lanes. Each man a horse
  // runs into goes down (KNOCK x side x speed / charge speed) for DOWN_S seconds, thrown THROW_U, or
  // is shoved aside; the rules trample the men it rides over (events 'knock' / 'trample'). The
  // regiment hit is disordered for DISORDER_S: its men re-form at DISORDER_PACE of a walk and it
  // shoves at 1 - DISORDER_PUSH. A braced pike front (opts.brace: pikemen with shields, decision
  // 21/12/2026 «la capacità di arrestare le cariche di cavalleria diventa il punto di forza del fronte
  // dei picchieri») hit in front stops the charge dead: no shock on the pikes, the riders lose
  // BRACE_COUNTER x HIT x CAV_SHOCK of their morale and are suppressed, and the pikes get the
  // one-second charge window on them. Two cavalry regiments riding through each other collide at
  // PASS_RADIUS of their size. Out of contact at the end, the riders run on RUNOUT_U. A man is rolled
  // for going down at most once every HORSE_GAP_S, and ridden over (trampled) at most TRAMPLES times
  // while down, the fall included. Provisional.
  const BREAK=Object.freeze({FRONT_U:1.6,THROUGH_U:1.5,TIME_S:4,SLOW:Object.freeze({front:.7,flank:.85,rear:.9}),
    KNOCK_SLOW:.95,SHOVE_SLOW:.99,MIN_V:1,KNOCK:Object.freeze({front:.6,flank:.85,rear:.85}),DOWN_S:Object.freeze([2,4]),
    THROW_U:.3,DISORDER_S:Object.freeze({front:5,flank:7,rear:7}),DISORDER_PACE:.35,DISORDER_PUSH:.4,
    PASS_RADIUS:.45,BRACE_MIN_MORALE:.35,BRACE_COUNTER:.5,RUNOUT_U:3,TRAMPLES:2,HORSE_GAP_S:1,
    PANIC_U:4,PANIC_MORALE:.5,PANIC_STAND:.75,UNHORSE_MORALE:.04,
    OVERRUN:1.6,STALL_V:2.2,COLLIDE_P:.3,LOSER_STOP_S:5,SWIRL_S:8,SWIRL_W:1.6});
  // Cavalry charge against cavalry charge (decision 22/12/2026 «fai tutti e quattro»): at the clash
  // each side's strength is its speed over its charge speed x sqrt(riders) x (0.4 + 0.6 morale) x
  // 0.6 if disordered. One OVERRUN times the other rides it down: the winner rides through, the loser
  // is stopped dead and disordered (LOSER_STOP_S), takes the full cavalry shock, and each of its
  // riders the winners meet goes down with his horse with COLLIDE_P (event 'collide'). Both arriving
  // slower than STALL_V: neither rides through, they lock in a swirling melee for SWIRL_S, the riders
  // circling their foes at SWIRL_W rad/s. Otherwise, as even: half the shock each, through each other.
  // Before the clash, cavalry already shaken, or standing / walking with its morale below
  // PANIC_STAND, turns away from a charge (panic).
  // Panic before the impact (decision 22/12/2026, from the user's historical notes «il nemico cede»):
  // a cavalry charge at full speed within PANIC_U of an unbraced regiment on foot of levies (opts.levy)
  // or already shaken (morale <= PANIC_MORALE) routs it before the horses arrive (event 'panic').
  // Pikes (brace) and steady troops hold. A knight pulled from the saddle (detach, decision 22/12)
  // leaves his regiment: it loses UNHORSE_MORALE, less than for a man killed.
  const PRESETS=Object.freeze({
    shieldWall:Object.freeze({type:'block',depth:8,spacing:1.0}),
    allOutCharge:Object.freeze({type:'block',depth:4,spacing:1.35}),
    arrowStorm:Object.freeze({type:'line',depth:2,spacing:1.1}),
    cavalryFlank:Object.freeze({type:'wedge',depth:6,spacing:1.15})
  });
  const TYPES=Object.freeze(['line','block','column','wedge','square','loose']);
  // What each formation is good and bad for (decision 22/12/2026 «darei dei vantaggi veri alle
  // formazioni»). Provisional values.
  // - block, the neutral one: the wear of its morale (wounds, dead, losing the push) and the shock of
  //   a charge on its FRONT count WEAR; a flank or rear charge breaks it as before.
  // - line: two ranks, so every archer shoots (FIRE_RANKS) and more men reach the enemy. Its weakness
  //   is its shape: ridden through, less push from the ranks behind, slow to turn.
  // - column: marches PACE faster (not charging); a contact or a charge on its flank counts FLANK.
  // - wedge, cavalry only: the charge hits HIT harder, rides FRONT_U deeper into a front, throws down
  //   KNOCK more men and disorders DISORDER longer; it opens the way for the ranks behind, so what
  //   slows a charge down (the impact, every man met) slows it only DRAG as much. Its own flanks count FLANK, and stopped by pikes
  //   (they stop a wedge too) its morale pays STOP.
  // FIRE_RANKS: only the men of the first ranks of a regiment shoot (formation-game.js).
  const FORM=Object.freeze({
    block:Object.freeze({WEAR:.75}),line:Object.freeze({}),
    column:Object.freeze({PACE:1.15,FLANK:1.25}),
    wedge:Object.freeze({HIT:1.25,FRONT_U:1.4,KNOCK:1.25,DISORDER:1.4,DRAG:.4,FLANK:1.25,STOP:1.25}),
    FIRE_RANKS:2
  });
  // One morale per regiment (product decision 16/12/2026, "deve essere per reggimento"): a single
  // value 0..1 per regiment, owned here. Its men keep no morale of their own and never rout alone:
  // settlement-combat-rules.js reads this value for them (ConquerFormationGame.moraleOf). Drained
  // by the regiment's own wounds and dead, by losing the push and by contact on its flank or rear;
  // nothing on the impact of a charge (decision 09/12). Recovers out of contact, never above what
  // its losses allow. Provisional constants, to be balanced.
  const MORALE=Object.freeze({
    HP_DRAIN:.9,       // losing the whole health of the regiment (all its men's hp) drains this much
    DEATH_DRAIN:.6,    // ... and each man killed, as a share of the men it started with
    PUSH_DRAIN:.02,    // per second while losing the push at full pressure
    FLANK_DRAIN:.03,   // per second with every contact on the flank or rear
    RECOVER:.02,       // per second out of contact
    LOSS_CAP:.6,       // recovery stops at 1 - LOSS_CAP x share of men lost
    ROUT:.12,          // at or below: the whole regiment routs
    RALLY:.4           // morale after a rally
  });
  // Fatigue (Coffee Battles Resources, decision 22/12/2026 «su coffebattles è un po più strutturata e
  // inficia movimento efficacia in combat e morale»): one energy per regiment, 0..MAX. V is the
  // regiment's health on the Coffee Battles scale (HP x share of its hp left). Moving drains V/MOVE_DIV
  // x M per second (M: 1 marching, the run over the walk running, CHARGE_MULT charging; x MOVE_FACTOR /
  // CHARGE_FACTOR, cavalry 0.5 / 0.25); fighting drains FRONT_U x the share of its front in contact per
  // second (x3 in its charge window); standing still out of combat it recovers V/REST_DIV per second.
  // Routing it neither tires nor recovers. At 0 it cannot move (it halts and refuses movement orders),
  // fights at 0 (rules, ConquerFormationGame.energyOf) and, in combat, loses EXHAUSTED_MORALE of its
  // morale per second (Coffee Battles: -1 B a second of 150). PACE speeds every drain and recovery up:
  // a CONQUER battle is decided about three times faster than a Coffee Battles one (CAMPAL·IA, 22/12:
  // at PACE 1 no regiment ever fell below 70%; PACE 3 confirmed by the product owner). Provisional constants.
  // horseArcher: Coffee Battles horse_archer (hp 30, moveEnergyFactor .45, chargeEnergyFactor .30, chargeMult 5).
  const FATIGUE=Object.freeze({MAX:150,HP:Object.freeze({infantry:100,archer:100,cavalry:30,horseArcher:30}),MOVE_DIV:180,REST_DIV:15,
    CHARGE_MULT:Object.freeze({infantry:3,archer:3,cavalry:6,horseArcher:5}),MOVE_FACTOR:Object.freeze({infantry:1,archer:1,cavalry:.5,horseArcher:.45}),
    CHARGE_FACTOR:Object.freeze({infantry:1,archer:1,cavalry:.25,horseArcher:.3}),FRONT_U:Object.freeze({infantry:3,archer:3,cavalry:2,horseArcher:2}),
    CHARGE_RATE:3,EXHAUSTED_MORALE:1/150,PACE:3,
    // steps before 0 (decision 22/12/2026 «mettiamo degli step? a 50% e 25%»): tired at or below
    // TIRED of MAX, spent at or below SPENT. Tired: speed x TIRED_SPEED, charge speed x TIRED_CHARGE,
    // push x WEARY_PUSH, half the morale recovery. Spent: speed x SPENT_SPEED, no charge (it walks into
    // contact, no impact), push x WEARY_PUSH, -1 combat (rules), and in combat SPENT_MORALE of the
    // exhausted morale loss.
    TIRED:.5,SPENT:.25,TIRED_SPEED:.85,TIRED_CHARGE:.8,SPENT_SPEED:.7,WEARY_PUSH:.8,WEARY_RECOVER:.5,SPENT_MORALE:.5});
  // 0 fresh, 1 tired, 2 spent, 3 exhausted
  const fatigueLevel=r=>{const e=r.energy/FATIGUE.MAX;return e<=0?3:e<=FATIGUE.SPENT?2:e<=FATIGUE.TIRED?1:0};
  const fatigueSpeed=r=>{const l=fatigueLevel(r);return l===1?FATIGUE.TIRED_SPEED:l>=2?FATIGUE.SPENT_SPEED:1};
  // Push of the line: two regiments in contact shove along the line joining their centres; the
  // stronger advances, the weaker gives ground facing the enemy, each pair at its own pace (the
  // line bends). Pressure: half the strength balance (men in contact x quality x mass x morale x
  // ranks behind x flank), half the balance of recent losses, smoothed over TAU seconds; past the
  // DEADBAND the speed grows up to MAX U/s (infantry walks at 0.8). A loser with an obstacle at
  // its back cannot give ground: then neither side moves. Provisional constants.
  const PUSH=Object.freeze({EVERY:5,TAU:2,DEADBAND:.08,MAX:.2,CONTACT_U:1,LOSS_TAU:3,SUPPORT:.15,FLANK_COS:.5,CAV_MASS:1.6,LOOKAHEAD:.35});

  // ------------------------------------------------------------------ slot geometry
  // PROVENANCE #2/#10/#11 — rank/file frame from war-host _slotPos, centred last rank from
  // TotalWarSimulator GetFormationAtPos, wedge/square after Unity-Formation-Movement CreateFormation.
  function defaultFrontage(type,n){
    if(n<=1)return 1;
    switch(type){
      case 'line':return Math.ceil(n/2);
      case 'column':return Math.min(n,n>=12?4:2);
      default:return Math.max(2,Math.ceil(Math.sqrt(n*2.5)));
    }
  }
  // Fills out.lat/back/rank/file for n slots; slots are rank-major with ascending lateral.
  function buildSlots(type,n,frontage,sx,sy,out){
    if(type==='loose'){sx*=1.9;sy*=1.7}
    const F=Math.max(1,Math.min(n,Math.round(frontage)||defaultFrontage(type,n)));
    if(type==='wedge'){
      // Ranks of 1,3,5,... men; the point leads.
      let k=0,r=0;
      while(k<n){
        const w=Math.min(2*r+1,n-k);
        for(let j=0;j<w;j++,k++){out.lat[k]=(j-(w-1)/2)*sx;out.back[k]=r*sy;out.rank[k]=r;out.file[k]=j}
        r++;
      }
      return finish(out,n,2*r-1,r);
    }
    if(type==='square'&&n>=8){
      // Hollow square, rings from the outside in; each ring is laid out rank-major so the
      // table stays sorted by (back, lateral).
      const side0=Math.max(3,Math.ceil(n/4)+1);
      let k=0,ring=0;
      while(k<n){
        const side=side0-2*ring;
        if(side<2){for(;k<n;k++){out.lat[k]=0;out.back[k]=((side0-1)/2)*sy;out.rank[k]=side0;out.file[k]=0}break}
        const half=(side-1)/2;
        for(let b=0;b<side&&k<n;b++){
          const edge=b===0||b===side-1;
          for(let j=0;j<side&&k<n;j++){
            if(!edge&&j!==0&&j!==side-1)continue;
            out.lat[k]=(j-half)*sx;out.back[k]=(b+ring)*sy;out.rank[k]=b+ring;out.file[k]=j+ring;k++;
          }
        }
        ring++;
      }
      sortTable(out,n);
      return finish(out,n,side0,side0);
    }
    const ranks=Math.ceil(n/F);
    let k=0;
    for(let r=0;r<ranks;r++){
      const w=Math.min(F,n-k);
      for(let j=0;j<w;j++,k++){out.lat[k]=(j-(w-1)/2)*sx;out.back[k]=r*sy;out.rank[k]=r;out.file[k]=j+((F-w)>>1)}
    }
    return finish(out,n,F,ranks);
  }
  // square rings interleave ranks: restore rank-major order (insertion sort, n small)
  function sortTable(t,n){
    for(let i=1;i<n;i++){
      const l=t.lat[i],b=t.back[i],r=t.rank[i],f=t.file[i];let j=i-1;
      while(j>=0&&(t.back[j]>b+1e-9||Math.abs(t.back[j]-b)<1e-9&&t.lat[j]>l)){t.lat[j+1]=t.lat[j];t.back[j+1]=t.back[j];t.rank[j+1]=t.rank[j];t.file[j+1]=t.file[j];j--}
      t.lat[j+1]=l;t.back[j+1]=b;t.rank[j+1]=r;t.file[j+1]=f;
    }
  }
  function finish(out,n,F,R){
    let minL=Infinity,maxL=-Infinity,maxB=0;
    for(let k=0;k<n;k++){if(out.lat[k]<minL)minL=out.lat[k];if(out.lat[k]>maxL)maxL=out.lat[k];if(out.back[k]>maxB)maxB=out.back[k]}
    out.frontage=F;out.ranks=R;out.width=n?maxL-minL:0;out.depth=maxB;out.minLat=n?minL:0;out.maxLat=n?maxL:0;
    return out;
  }
  function slotTable(cap){
    return{lat:new Float64Array(cap),back:new Float64Array(cap),rank:new Int16Array(cap),file:new Int16Array(cap),frontage:1,ranks:1,width:0,depth:0,minLat:0,maxLat:0};
  }

  // ------------------------------------------------------------------ slot assignment
  // Independent implementation (TotalWarSimulator's bundled solver was not ported).
  // Hungarian algorithm with potentials, O(n^3), for small regiments; with Euclidean cost the
  // optimum never has two crossing paths (triangle inequality).
  const HUNGARIAN_MAX=48;
  function hungarian(n,cost,out){
    const INF=1e18,u=new Float64Array(n+1),v=new Float64Array(n+1),p=new Int32Array(n+1),way=new Int32Array(n+1);
    const minv=new Float64Array(n+1),used=new Uint8Array(n+1);
    for(let i=1;i<=n;i++){
      p[0]=i;let j0=0;minv.fill(INF);used.fill(0);
      do{
        used[j0]=1;const i0=p[j0];let delta=INF,j1=0;
        for(let j=1;j<=n;j++)if(!used[j]){
          const cur=cost[(i0-1)*n+(j-1)]-u[i0]-v[j];
          if(cur<minv[j]){minv[j]=cur;way[j]=j0}
          if(minv[j]<delta){delta=minv[j];j1=j}
        }
        for(let j=0;j<=n;j++)if(used[j]){u[p[j]]+=delta;v[j]-=delta}else minv[j]-=delta;
        j0=j1;
      }while(p[j0]!==0);
      do{const j1=way[j0];p[j0]=p[j1];j0=j1}while(j0);
    }
    for(let j=1;j<=n;j++)out[p[j]-1]=j-1;
    return out;
  }

  // ------------------------------------------------------------------ spatial hash
  // PROVENANCE #6 — counting-sort grid after war-host _initGrids/_separateAndMove.
  function SpatialHash(cell){this.cell=cell;this.cap=0;this.mask=0;this.start=null;this.fill=null;this.items=null;this.cellOf=null}
  SpatialHash.prototype.ensure=function(n){
    if(n<=this.cap)return;
    let p=16;while(p<n*2)p<<=1;
    this.cap=n;this.mask=p-1;this.start=new Int32Array(p+1);this.fill=new Int32Array(p);
    this.items=new Int32Array(n);this.cellOf=new Int32Array(n);
  };
  SpatialHash.prototype.key=function(cx,cy){return(Math.imul(cx,73856093)^Math.imul(cy,19349663))&this.mask};
  SpatialHash.prototype.build=function(n,X,Y){
    const s=this.start,f=this.fill,inv=1/this.cell;s.fill(0);
    for(let i=0;i<n;i++){const c=this.key(Math.floor(X[i]*inv),Math.floor(Y[i]*inv));this.cellOf[i]=c;s[c+1]++}
    for(let c=0;c<=this.mask;c++)s[c+1]+=s[c];
    for(let c=0;c<=this.mask;c++)f[c]=s[c];
    for(let i=0;i<n;i++)this.items[f[this.cellOf[i]]++]=i;
  };

  // ------------------------------------------------------------------ regiment
  const PHASE_NONE=0,PHASE_ROTATE=1,PHASE_WHEEL=2,PHASE_MARCH=3,PHASE_ABOUT=4,PHASE_SHIFT=5;
  function Regiment(opts,serial){
    const cls=CLASSES[opts.unitClass]||CLASSES.infantry;
    this.serial=serial;this.id=opts.id??('regiment-'+serial);
    this.side=opts.side||'realm';
    this.unitClass=CLASSES[opts.unitClass]?opts.unitClass:'infantry';
    this.cls=cls;
    this.walk=opts.walk??cls.walk;this.run=opts.run??cls.run;this.accel=opts.accel??cls.accel;
    this.chargeSpeed=opts.charge??cls.charge;this.chargeAccel=opts.chargeAccel??cls.chargeAccel;
    // charge impact (CHARGE): regiments already hit by this charge order, the charger's window of
    // extra contests against chargeHit, and this regiment's own suppression
    this.impactOn=new Set();this.inContact=false;this.chargeT=0;this.chargeHit=new Set();this.suppressT=0;
    // breakthrough (BREAK): riding into / through the regiments hit, the speed it still has, how
    // long it may last; disorder of this regiment when it is the one broken into; pike brace (0..1);
    // disengaging (orderDisengage: the men break contact and ride off)
    this.breaking=false;this.breakT=0;this.breakV=0;this.breakSide=null;this.disorderT=0;this.downAny=false;this.brace=clamp(Number(opts.brace)||0,0,1);this.disengaging=false;
    this.levy=!!opts.levy;this.unhorsed=0;this.swirlT=0;
    this.radius=opts.radius??cls.radius;
    this.sx=opts.spacing?.x??cls.sx;this.sy=opts.spacing?.y??cls.sy;
    this.type=TYPES.includes(opts.formation)?opts.formation:'block';
    const n=opts.members.length;
    this.members=opts.members.slice();
    this.slots=slotTable(n);
    this.slotOf=new Int32Array(n);        // member index -> slot index (-1 none)
    this.memberAt=new Int32Array(n);      // slot index -> member index
    this.vx=new Float64Array(n);this.vy=new Float64Array(n);
    // slow ground (world.speedAt: a moat): the factor where each man stands, and the regiment's own pace
    this.wade=new Float64Array(n).fill(1);this.wading=false;this.ground=1;
    this.stuckT=new Float64Array(n);this.detourT=new Float64Array(n);this.foe=new Array(n).fill(null);
    // the last rider who rode over each man while he was down, and the tick a horse last moved him
    this.downBy=new Array(n).fill(null);this.shovedTick=new Int32Array(n).fill(-9);this.horseAt=new Float64Array(n).fill(-1e9);this.trampleN=new Uint8Array(n);
    this.order=new Int32Array(n);this.keyA=new Float64Array(n);this.keyB=new Float64Array(n);this.altSlotOf=new Int32Array(n);this.slotIdx=new Int32Array(n);
    this.alive=0;for(const m of this.members)if(this.living(m))this.alive++;
    this.requestedFrontage=opts.frontage||0;
    this.h=opts.heading??0;
    let cx=0,cy=0;for(const m of this.members){cx+=m.x;cy+=m.y}cx/=n||1;cy/=n||1;
    buildSlots(this.type,this.alive,this.requestedFrontage,this.sx,this.sy,this.slots);
    // the anchor is placed so the current centroid becomes the formation centre
    this.ax=opts.anchor?.x??cx+Math.cos(this.h)*this.slots.depth/2;
    this.ay=opts.anchor?.y??cy+Math.sin(this.h)*this.slots.depth/2;
    this.v=0;this.omega=0;
    this.phases=[];for(let i=0;i<6;i++)this.phases.push({kind:PHASE_NONE,h:0,px:0,py:0,dir:1});
    this.phaseHead=0;this.phaseCount=0;
    this.path=[];this.pathLen=0;this.pathIndex=1;this.trailLen=0;this.goalH=null;this.runOrder=false;
    this.state='idle';this.routed=false;this.routT=0;this.fleeDir=null;
    // regiment morale and push bookkeeping (MORALE, PUSH)
    this.energy=FATIGUE.MAX;this.hpShare=1;
    this.morale=1;this.men0=this.alive;this.livingCount=this.alive;this.hpLast=null;this.aliveLast=this.alive;this.mAcc=0;
    this.lossEMA=0;this.quality=1;this.pushBal=0;this.pushSpeed=0;this.pdx=0;this.pdy=0;this.flankShare=0;
    this.cnt=new Map();this.contactN=0;this.flankN=0;
    this.squeeze=0;this.widenT=0;this.frontageChanges=0;
    this.waitT=0;this.noProgressT=0;this.lastAx=this.ax;this.lastAy=this.ay;this.deadlockBreaks=0;
    this.unreachable=false;this.engagedCount=0;this.ralliedAt=-1;this.lag=0;this.serialOffset=0;
    this.charging=null;this.retreating=false;this.speedCap=Infinity;this.engageR=opts.engageRange??(cls===CLASSES.cavalry?2.6:2);this.leash=opts.leash??2.2;this.reach=opts.reach??.55;
    for(const m of this.members){m.regimentId=this.id;if(!Number.isFinite(m.facing))m.facing=this.h}
    this.assign(true);
  }
  const RP=Regiment.prototype;
  RP.living=function(m){return!!m&&!m.defeated&&!(m.stats&&m.stats.hp<=0)&&!m.detached};
  // the fastest a man of this regiment may move now: the charge speed while charging
  // (fatigue: a tired regiment is slower and charges slower; a spent one does not charge at all)
  RP.topSpeed=function(){
    if(this.routed)return this.run;
    const k=fatigueSpeed(this)*this.pace();
    if((this.charging||this.breaking)&&!this.retreating&&!this.walkCharge)return Math.max(this.run*fatigueSpeed(this),this.chargeSpeed*(fatigueLevel(this)===1?FATIGUE.TIRED_CHARGE:1));
    // Mud or snow slow the march, not the charge (settlement-weather.js; cavalry as heavy in snow).
    const ground=typeof weatherGroundFactor==='function'?weatherGroundFactor(this.unitClass==='cavalry'):1;
    return this.run*k*ground;
  };
  // a formation's trait (FORM), 1 without one; the wedge is a cavalry formation
  RP.trait=function(k){return this.type==='wedge'&&this.unitClass!=='cavalry'?1:FORM[this.type]?.[k]??1};
  RP.pace=function(){return this.trait('PACE')};
  // heading trig cached per heading value (slotWorld runs several times per soldier per tick)
  RP.trig=function(){if(this._th!==this.h){this._th=this.h;this._c=Math.cos(this.h);this._s=Math.sin(this.h)}};
  RP.slotWorld=function(k,out){
    if(this._th!==this.h)this.trig();
    const c=this._c,s=this._s,l=this.slots.lat[k],b=this.slots.back[k];
    out.x=this.ax-s*l-c*b;out.y=this.ay+c*l-s*b;return out;
  };
  RP.centre=function(out){const d=this.slots.depth/2;out.x=this.ax-Math.cos(this.h)*d;out.y=this.ay-Math.sin(this.h)*d;return out};
  RP.centreX=function(){return this.ax-Math.cos(this.h)*this.slots.depth/2};
  RP.centreY=function(){return this.ay-Math.sin(this.h)*this.slots.depth/2};
  RP.pivotFor=function(side,out){
    const c=Math.cos(this.h),s=Math.sin(this.h),l=side<0?this.slots.minLat:this.slots.maxLat;
    out.x=this.ax-s*l;out.y=this.ay+c*l;return out;
  };

  // Assign living members to the slots of the current table.
  // useHungarian (n<=HUNGARIAN_MAX): optimal, crossing-free. Otherwise: project members into
  // the formation frame, sort by (rank, lateral) and match rank by rank (O(n log n)).
  RP.assign=function(useHungarian){
    const n=this.members.length,S=this.slots,c=Math.cos(this.h),s=Math.sin(this.h);
    let m=0;
    for(let i=0;i<n;i++){this.slotOf[i]=-1;if(this.living(this.members[i]))this.order[m++]=i}
    if(useHungarian&&m>1&&m<=HUNGARIAN_MAX){
      const cost=new Float64Array(m*m),res=new Int32Array(m),p={x:0,y:0};
      for(let a=0;a<m;a++){const mem=this.members[this.order[a]];for(let b=0;b<m;b++){this.slotWorld(b,p);const dx=p.x-mem.x,dy=p.y-mem.y;cost[a*m+b]=Math.sqrt(dx*dx+dy*dy)}}
      hungarian(m,cost,res);
      for(let a=0;a<m;a++){this.slotOf[this.order[a]]=res[a];this.memberAt[res[a]]=this.order[a]}
      return;
    }
    const KA=this.keyA,KB=this.keyB;
    for(let a=0;a<m;a++){
      const i=this.order[a],mem=this.members[i],dx=mem.x-this.ax,dy=mem.y-this.ay;
      KA[i]=-(dx*c+dy*s);           // distance behind the front
      KB[i]=-dx*s+dy*c;             // lateral, right +
    }
    // Two O(n log n) matchings; keep the one with the shorter total walk.
    // rank-first: sort by depth, deal ranks front to back, each rank sorted by lateral
    // (moves, about-face). file-first: sort by lateral, deal files left to right, each file
    // sorted by depth (frontage changes: a wide front folds into files without crossing).
    const idx=this.order.subarray(0,m),alt=this.altSlotOf;
    idx.sort((p,q)=>KA[p]-KA[q]||KB[p]-KB[q]||p-q);
    for(let slot=0,a=0;slot<m;){
      const b0=S.back[slot];let w=0;while(slot+w<m&&Math.abs(S.back[slot+w]-b0)<1e-9)w++;
      const part=idx.subarray(a,a+w);part.sort((p,q)=>KB[p]-KB[q]||p-q);
      for(let j=0;j<w;j++)this.slotOf[part[j]]=slot+j;
      a+=w;slot+=w;
    }
    const costOf=arr=>{let t=0;const P=this._p||(this._p={x:0,y:0});for(let a=0;a<m;a++){const i=idx[a],mem=this.members[i];this.slotWorld(arr[i],P);t+=len2(P.x-mem.x,P.y-mem.y)}return t};
    if(this.type!=='wedge'&&this.type!=='square'){
      // slots grouped by file, each file front to back
      const sIdx=this.slotIdx;for(let k=0;k<m;k++)sIdx[k]=k;
      const sorted=sIdx.subarray(0,m);sorted.sort((p,q)=>S.lat[p]-S.lat[q]||S.back[p]-S.back[q]);
      idx.sort((p,q)=>KB[p]-KB[q]||KA[p]-KA[q]||p-q);
      for(let a=0;a<m;){
        const l0=S.lat[sorted[a]];let w=0;while(a+w<m&&Math.abs(S.lat[sorted[a+w]]-l0)<1e-9)w++;
        const part=idx.subarray(a,a+w);part.sort((p,q)=>KA[p]-KA[q]||p-q);
        for(let j=0;j<w;j++)alt[part[j]]=sorted[a+j];
        a+=w;
      }
      if(costOf(alt)<costOf(this.slotOf)-1e-9)for(let a=0;a<m;a++)this.slotOf[idx[a]]=alt[idx[a]];
    }
    if(m<=UNCROSS_MAX)this.uncross(idx);
    for(let a=0;a<m;a++)this.memberAt[this.slotOf[idx[a]]]=idx[a];
  };
  // 2-opt: swapping the slots of two men whose paths cross always shortens the total walk
  // (triangle inequality). Bounded passes, order events only.
  const UNCROSS_MAX=256;
  RP.uncross=function(idx){
    const m=idx.length,P=this._p||(this._p={x:0,y:0}),Q=this._q||(this._q={x:0,y:0});
    const sx=this._ux&&this._ux.length>=m?this._ux:(this._ux=new Float64Array(this.members.length)),sy=this._uy&&this._uy.length>=m?this._uy:(this._uy=new Float64Array(this.members.length));
    const cross=(ax,ay,bx,by,cx,cy,dx,dy)=>{
      const o=(px,py,qx,qy,rx,ry)=>(qx-px)*(ry-py)-(qy-py)*(rx-px);
      const d1=o(cx,cy,dx,dy,ax,ay),d2=o(cx,cy,dx,dy,bx,by),d3=o(ax,ay,bx,by,cx,cy),d4=o(ax,ay,bx,by,dx,dy);
      return(d1>1e-9&&d2<-1e-9||d1<-1e-9&&d2>1e-9)&&(d3>1e-9&&d4<-1e-9||d3<-1e-9&&d4>1e-9);
    };
    for(let a=0;a<m;a++){this.slotWorld(this.slotOf[idx[a]],P);sx[a]=P.x;sy[a]=P.y}
    for(let pass=0;pass<6;pass++){
      let swaps=0;
      for(let a=0;a<m;a++){
        const A=this.members[idx[a]];
        for(let b=a+1;b<m;b++){
          const B=this.members[idx[b]];
          if(!cross(A.x,A.y,sx[a],sy[a],B.x,B.y,sx[b],sy[b]))continue;
          const i=idx[a],j=idx[b],t=this.slotOf[i];this.slotOf[i]=this.slotOf[j];this.slotOf[j]=t;
          let u=sx[a];sx[a]=sx[b];sx[b]=u;u=sy[a];sy[a]=sy[b];sy[b]=u;swaps++;
        }
      }
      if(!swaps)break;
    }
  };
  RP.rebuild=function(useHungarian){
    let n=0;for(const m of this.members)if(this.living(m))n++;
    this.alive=n;
    buildSlots(this.type,n,this.squeeze||this.requestedFrontage,this.sx,this.sy,this.slots);
    this.assign(useHungarian);
  };
  // Casualties: the man behind in the same file steps up (PROVENANCE #3, war-host
  // _compactSlots, reworked so a hole is filled from its own file instead of shifting the line).
  RP.refillRanks=function(){
    const S=this.slots,n=this.members.length;
    let living=0;for(let i=0;i<n;i++)if(this.living(this.members[i]))living++;
    if(living===this.alive)return false;
    this.losses=(this.losses||0)+(this.alive-living);
    if(this.type==='wedge'||this.type==='square'||living<2){this.rebuild(false);return true}
    const F=S.frontage,R=S.ranks,grid=new Int32Array(F*R).fill(-1);
    for(let i=0;i<n;i++){const k=this.slotOf[i];if(k>=0&&this.living(this.members[i]))grid[S.rank[k]*F+S.file[k]]=i}
    for(let f=0;f<F;f++){let w=0;for(let r=0;r<R;r++){const i=grid[r*F+f];if(i>=0){grid[r*F+f]=-1;grid[w*F+f]=i;w++}}}
    const oldRank=this.keyA,oldFile=this.keyB;
    for(let r=0;r<R;r++)for(let f=0;f<F;f++){const i=grid[r*F+f];if(i>=0){oldRank[i]=r;oldFile[i]=f}}
    this.alive=living;
    buildSlots(this.type,living,this.squeeze||this.requestedFrontage||F,this.sx,this.sy,this.slots);
    let k=0;for(let i=0;i<n;i++){this.slotOf[i]=-1;if(this.living(this.members[i]))this.order[k++]=i}
    const idx=this.order.subarray(0,k);
    idx.sort((p,q)=>oldRank[p]-oldRank[q]||oldFile[p]-oldFile[q]||p-q);
    for(let j=0;j<k;j++){this.slotOf[idx[j]]=j;this.memberAt[j]=idx[j]}
    return true;
  };
  RP.clearPhases=function(){this.phaseHead=0;this.phaseCount=0};
  RP.pushPhase=function(kind,h,px,py,dir){
    if(this.phaseCount>=this.phases.length)return;
    const ph=this.phases[(this.phaseHead+this.phaseCount++)%this.phases.length];
    ph.kind=kind;ph.h=h;ph.px=px||0;ph.py=py||0;ph.dir=dir||1;
  };
  RP.phase=function(){return this.phaseCount?this.phases[this.phaseHead]:null};
  RP.popPhase=function(){if(this.phaseCount){this.phaseHead=(this.phaseHead+1)%this.phases.length;this.phaseCount--}};

  // ------------------------------------------------------------------ engine
  function createEngine(opts={}){
    const world=opts.world||{};
    const rng=makeRng(opts.seed??1);
    const regiments=[],byId=new Map();
    const hash=new SpatialHash(opts.cell||1);
    let X=new Float64Array(0),Y=new Float64Array(0),RAD=new Float64Array(0),REG=new Int32Array(0),MEM=new Int32Array(0),PX=new Float64Array(0),PY=new Float64Array(0),NX=new Float64Array(0),NY=new Float64Array(0),SIDE=new Int32Array(0),HOLD=new Uint8Array(0),FLAG=new Uint8Array(0);
    // FLAG bits per man this tick: rider of a regiment breaking in, cavalry, on the ground (BREAK)
    const F_BRK=1,F_CAV=2,F_DOWN=4;
    const pairs=new Map();let pushAcc=0;   // push of the line: regiments in contact (stepPush)
    const sideIds=new Map();const sideOf=r=>{let k=sideIds.get(r.side);if(k===undefined){k=sideIds.size;sideIds.set(r.side,k)}return k};
    let flatN=0,tickCount=0,dtNow=.05,serialCounter=0,movedAny=false,clock=0;
    const tp0={x:0,y:0,reg:null},aim0={x:0,y:0};
    const stats={routeRequests:0,blockedMoves:0,separationPairs:0,clearanceSamples:0};
    const tmp={x:0,y:0},tmp2={x:0,y:0};

    const blocked=(x,y,r)=>world.blocked?!!world.blocked(x,y,r):false;
    function route(a,b,clear,reg){
      stats.routeRequests++;
      if(world.route)return world.route(a,b,clear,reg);
      return[{x:a.x,y:a.y},{x:b.x,y:b.y}];
    }
    // Free half-width of the corridor across a line through (x,y) perpendicular to h,
    // sampled on the whole frontage (not only the centre).
    function clearHalfWidth(x,y,h,maxHalf,step){
      if(world.clearHalfWidth)return world.clearHalfWidth(x,y,h,maxHalf);
      if(!world.blocked)return maxHalf;
      const rx=-Math.sin(h),ry=Math.cos(h);
      stats.clearanceSamples++;
      if(blocked(x,y,.05))return -1;   // centre itself blocked: no information about the corridor
      let left=0,right=0;
      for(let d=step;d<=maxHalf+1e-9;d+=step){stats.clearanceSamples++;if(blocked(x+rx*d,y+ry*d,.05))break;right=d}
      for(let d=step;d<=maxHalf+1e-9;d+=step){stats.clearanceSamples++;if(blocked(x-rx*d,y-ry*d,.05))break;left=d}
      return Math.min(left,right);
    }
    function ensureFlat(){
      let n=0;for(const r of regiments)n+=r.members.length;
      if(n>X.length){X=new Float64Array(n);Y=new Float64Array(n);RAD=new Float64Array(n);REG=new Int32Array(n);MEM=new Int32Array(n);PX=new Float64Array(n);PY=new Float64Array(n);NX=new Float64Array(n);NY=new Float64Array(n);SIDE=new Int32Array(n);HOLD=new Uint8Array(n);FLAG=new Uint8Array(n)}
      hash.ensure(n);
    }

    function addRegiment(o){
      if(!o||!Array.isArray(o.members)||!o.members.length)throw new Error('regiment needs members');
      const r=new Regiment(o,++serialCounter);
      if(byId.has(r.id))throw new Error('duplicate regiment id '+r.id);
      r.serialOffset=regiments.length%5;r.sideKey=sideOf(r);
      regiments.push(r);byId.set(r.id,r);ensureFlat();
      return r;
    }
    function removeRegiment(id){
      const r=byId.get(id);if(!r)return false;
      for(const m of r.members)if(m.regimentId===r.id)delete m.regimentId;
      regiments.splice(regiments.indexOf(r),1);byId.delete(id);
      for(const [key,p] of pairs)if(p.a===r||p.b===r)pairs.delete(key);
      for(const o of regiments)o.cnt.delete(r);
      return true;
    }
    const get=id=>byId.get(id)||null;

    // ---- orders ----------------------------------------------------------------
    function queueTurn(r,h,mode){
      if(mode==='wheel'||mode==='wheel-left'||mode==='wheel-right'){
        const d=angDiff(r.h,h);
        // pivot on the inner flank: a clockwise turn (d>0, y south) pivots on the right flank
        const side=mode==='wheel-left'?-1:mode==='wheel-right'?1:(d>0?1:-1);
        r.pivotFor(side,tmp);r.pushPhase(PHASE_WHEEL,h,tmp.x,tmp.y,side);
      }else r.pushPhase(PHASE_ROTATE,h);
    }
    // move: the anchor (front-rank centre) goes to target; o.heading = final facing.
    // o.mode: 'rotate' (default turn on the centre), 'wheel' (pivot flank), 'backstep'.
    function orderMove(id,target,o={}){
      const r=get(id);if(!r||r.routed||!r.alive)return{ok:false,reason:'no-regiment'};
      if(!(r.energy>0))return{ok:false,reason:'exhausted'};   // FATIGUE: no energy, no movement
      r.unreachable=false;r.clearPhases();r.pathLen=0;r.waitT=0;r.noProgressT=0;r.runOrder=!!o.run;r.charging=null;r.retreating=false;r.speedCap=Infinity;
      r.breaking=false;r.breakT=0;r.disengaging=false;r.walkCharge=false;
      const goalH=Number.isFinite(o.heading)?o.heading:null;
      if(Number.isFinite(o.frontage)&&o.frontage>0&&(o.frontage|0)!==r.requestedFrontage){
        r.centre(tmp);r.requestedFrontage=o.frontage|0;r.squeeze=0;
        buildSlots(r.type,r.alive,r.requestedFrontage,r.sx,r.sy,r.slots);
        r.ax=tmp.x+Math.cos(r.h)*r.slots.depth/2;r.ay=tmp.y+Math.sin(r.h)*r.slots.depth/2;
        r.assign(true);
      }
      const dist=len2(target.x-r.ax,target.y-r.ay);
      if(dist<.05){if(goalH!==null)queueTurn(r,goalH,o.mode);r.state=r.phaseCount?'turning':'idle';return{ok:true,path:[{x:r.ax,y:r.ay}]}}
      // one shared route for the regiment: first with the full frontage as clearance (keeps
      // formation around obstacles), else narrow (the regiment will squeeze into a column)
      const from={x:r.ax,y:r.ay},to={x:target.x,y:target.y};
      const wide=r.slots.width/2+r.radius,narrow=Math.max(r.radius,r.sx*.5);
      const reaches=q=>q&&q.length>1&&len2(q[q.length-1].x-to.x,q[q.length-1].y-to.y)<=.5;
      const euclid=len2(to.x-from.x,to.y-from.y);
      let p=wide>narrow+.1?route(from,to,wide,r):null;
      if(!reaches(p)||polyLength(p)>euclid*1.3+4){
        // a wide detour must not be much longer than squeezing through
        const q=route(from,to,narrow,r);
        if(!reaches(p)||reaches(q)&&polyLength(q)<polyLength(p)*.85)p=q;
      }
      if(!p||p.length<2){
        r.unreachable=true;if(goalH!==null)queueTurn(r,goalH,o.mode);
        r.state=r.phaseCount?'turning':'idle';return{ok:false,reason:'unreachable'};
      }
      setPath(r,p);
      const last=p[p.length-1];
      if(len2(last.x-target.x,last.y-target.y)>.5)r.unreachable=true;   // partial route
      const d0=Math.atan2(p[1].y-p[0].y,p[1].x-p[0].x),delta=Math.abs(angDiff(r.h,d0));
      const back=o.mode==='backstep';
      if(!back){
        if(delta>Math.PI*.75)r.pushPhase(PHASE_ABOUT,r.h+Math.PI);
        else if(delta>Math.PI/6)queueTurn(r,d0,o.mode);
      }
      r.pushPhase(PHASE_MARCH,0,0,0,back?-1:1);
      r.goalH=goalH;
      if(goalH!==null){
        // final orientation on the centre, then a short sidestep so the front-rank centre
        // ends exactly on the ordered point
        r.pushPhase(PHASE_ROTATE,goalH);
        r.pushPhase(PHASE_SHIFT,goalH,target.x,target.y);
      }
      r.state=r.phase().kind===PHASE_MARCH?'marching':'turning';
      return{ok:true,path:p,partial:r.unreachable};
    }
    function orderFace(id,h,mode){
      const r=get(id);if(!r||r.routed)return false;
      r.clearPhases();r.pathLen=0;
      if(Math.abs(angDiff(r.h,h))>Math.PI*.75&&mode!=='wheel'&&mode!=='rotate'){
        r.pushPhase(PHASE_ABOUT,r.h+Math.PI);
        if(Math.abs(angDiff(r.h+Math.PI,h))>1e-3)r.pushPhase(PHASE_ROTATE,h);
      }else queueTurn(r,h,mode);
      r.state='turning';return true;
    }
    function orderWheel(id,angle,side){
      const r=get(id);if(!r||r.routed)return false;
      r.clearPhases();r.pathLen=0;
      const s=side==='left'?-1:side==='right'?1:(angle>0?1:-1);
      r.pivotFor(s,tmp);r.pushPhase(PHASE_WHEEL,r.h+angle,tmp.x,tmp.y,s);
      r.state='wheeling';return true;
    }
    function orderHalt(id){const r=get(id);if(!r)return false;r.clearPhases();r.pathLen=0;r.state='halting';return true}
    function reshape(r,type,frontage,useHungarian){
      r.centre(tmp);                 // the formation centre stays put
      r.type=type;r.requestedFrontage=frontage;r.squeeze=0;
      buildSlots(r.type,r.alive,r.requestedFrontage,r.sx,r.sy,r.slots);
      r.ax=tmp.x+Math.cos(r.h)*r.slots.depth/2;r.ay=tmp.y+Math.sin(r.h)*r.slots.depth/2;
      r.assign(useHungarian);
    }
    function setFormation(id,type,o={}){
      const r=get(id);if(!r||!TYPES.includes(type))return false;
      reshape(r,type,Number.isFinite(o.frontage)?Math.max(1,o.frontage|0):0,true);return true;
    }
    function setFrontage(id,frontage){
      const r=get(id);if(!r)return false;
      reshape(r,r.type,Math.max(1,frontage|0),true);return true;
    }
    // Several regiments keep their relative placement (PROVENANCE #8, godot group_move).
    function orderGroup(ids,target,o={}){
      const list=ids.map(get).filter(Boolean);if(!list.length)return[];
      let cx=0,cy=0;for(const r of list){cx+=r.ax;cy+=r.ay}cx/=list.length;cy/=list.length;
      const ref=list[0].h,h=Number.isFinite(o.heading)?o.heading:ref;
      const rot=angDiff(ref,h),c=Math.cos(rot),s=Math.sin(rot);
      const out=list.map(r=>{
        const ox=r.ax-cx,oy=r.ay-cy;
        return{id:r.id,...orderMove(r.id,{x:target.x+ox*c-oy*s,y:target.y+ox*s+oy*c},{...o,heading:angDiff(0,r.h+rot)})};
      });
      // sync (default): each regiment marches at the pace that brings all of them in together
      if(o.sync!==false&&list.length>1){
        const lens=list.map(r=>r.pathLen?polyLength(r.path.slice(0,r.pathLen)):0);
        const T=Math.max(...list.map((r,k)=>lens[k]/r.walk));
        list.forEach((r,k)=>{r.speedCap=lens[k]>0&&T>0?Math.max(r.walk*.3,Math.min(r.walk,lens[k]/T)):Infinity});
      }
      return out;
    }
    function polyLength(p){let l=0;for(let i=1;i<p.length;i++)l+=len2(p[i].x-p[i-1].x,p[i].y-p[i-1].y);return l}
    function setPath(r,p){
      while(r.path.length<p.length)r.path.push({x:0,y:0});
      for(let i=0;i<p.length;i++){r.path[i].x=p[i].x;r.path[i].y=p[i].y}
      r.pathLen=p.length;r.trailLen=p.length;r.pathIndex=1;
    }
    function segmentClear(a,b,rad){
      if(!world.blocked)return true;
      const d=len2(b.x-a.x,b.y-a.y),n=Math.max(1,Math.ceil(d/.5));
      for(let k=1;k<=n;k++){const t=k/n;if(blocked(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,rad))return false}
      return true;
    }
    // Ride a given polyline at a run (the battle AI's loop round an enemy before the next charge).
    // The legs are kept up to the first blocked one; with none clear, an ordinary routed move to
    // the last point. Turns first like orderMove (about-face past 135 degrees).
    function orderRide(id,points,o={}){
      const r=get(id);if(!r||r.routed||!r.alive||!points||!points.length)return{ok:false,reason:'no-regiment'};
      if(!(r.energy>0))return{ok:false,reason:'exhausted'};
      const p=[{x:r.ax,y:r.ay}],clear=Math.max(r.radius,r.sx*.5);
      for(const q of points){
        const a=p[p.length-1];if(len2(q.x-a.x,q.y-a.y)<.05)continue;
        if(!segmentClear(a,q,clear))break;
        p.push({x:q.x,y:q.y});
      }
      if(p.length<2)return orderMove(id,points[points.length-1],{run:o.run!==false});
      r.unreachable=false;r.clearPhases();r.pathLen=0;r.waitT=0;r.noProgressT=0;r.runOrder=o.run!==false;r.charging=null;r.retreating=false;
      r.speedCap=Infinity;r.breaking=false;r.breakT=0;r.disengaging=false;r.goalH=null;
      setPath(r,p);
      const d0=Math.atan2(p[1].y-p[0].y,p[1].x-p[0].x),delta=Math.abs(angDiff(r.h,d0));
      if(delta>Math.PI*.75)r.pushPhase(PHASE_ABOUT,r.h+Math.PI);
      else if(delta>Math.PI/6)queueTurn(r,d0);
      r.pushPhase(PHASE_MARCH,0,0,0,1);
      r.state=r.phase().kind===PHASE_MARCH?'marching':'turning';
      return{ok:true,path:p};
    }
    // Break off a melee and ride away along the points (cavalry, decision 21/12/2026 «la cavalleria
    // cerchi di divincolarsi dal combattimento statico»): the men stop holding their ground against
    // their foes and follow their slots until the ride is over.
    function orderDisengage(id,points,o={}){
      const res=orderRide(id,points,{run:o.run!==false});
      const r=get(id);
      if(res.ok&&r){r.disengaging=true;r.foe.fill(null);r.state='disengaging';api.events.push({type:'disengage',id:r.id,tick:tickCount})}
      return res;
    }

    // ---- regiment step -----------------------------------------------------------
    function maxRadiusFrom(r,px,py){
      let m=.3;const n=r.alive;
      for(let k=0;k<n;k++){r.slotWorld(k,tmp2);const d=len2(tmp2.x-px,tmp2.y-py);if(d>m)m=d}
      return m;
    }
    function lagOf(r){
      let s=0,c=0;const n=r.members.length;
      for(let i=0;i<n;i++){const k=r.slotOf[i],m=r.members[i];if(k<0||!r.living(m)||m.engaged||m.knockT>0)continue;r.slotWorld(k,tmp2);s+=len2(tmp2.x-m.x,tmp2.y-m.y);c++}
      return c?s/c:0;
    }
    function rotateAbout(r,px,py,dth){
      const c=Math.cos(dth),s=Math.sin(dth),dx=r.ax-px,dy=r.ay-py;
      r.ax=px+dx*c-dy*s;r.ay=py+dx*s+dy*c;r.h=angDiff(0,r.h+dth);
    }
    // PROVENANCE #4 — war-host _moveAnchors (anchor advance, lag slow-down, rate-limited turn).
    function stepRegiment(r,dt){
      if(r.refillRanks()&&r.state==='idle')r.state='reforming';
      if(r.routed||r.alive===0)return;
      const lag=r.lag=lagOf(r);
      // a formation that has come apart waits for its men instead of running ahead
      const lagK=lag>2.5?.15:lag>1.2?.55:1;
      const ph=r.phase();
      if(!ph){r.v=Math.max(0,r.v-r.accel*dt);r.omega=0;r.disengaging=false;adaptFrontage(r,false);if(r.state!=='engaged')r.state=lag>.35?'reforming':'idle';return}
      if(ph.kind===PHASE_ABOUT){
        // About-face: every man turns where he stands; the rear rank becomes the front.
        r.ax-=Math.cos(r.h)*r.slots.depth;r.ay-=Math.sin(r.h)*r.slots.depth;r.h=angDiff(0,ph.h);
        r.assign(false);r.popPhase();
        r.aboutFaces=(r.aboutFaces||0)+1;
        return;
      }
      if(ph.kind===PHASE_ROTATE||ph.kind===PHASE_WHEEL){
        let px,py;
        if(ph.kind===PHASE_ROTATE){r.centre(tmp);px=tmp.x;py=tmp.y}else{px=ph.px;py=ph.py}
        // angular speed capped so the farthest man never exceeds walking pace
        const R=maxRadiusFrom(r,px,py),wMax=r.walk/R*lagK,aMax=r.accel/R;
        const left=angDiff(r.h,ph.h);
        const want=Math.sign(left)*Math.min(wMax,Math.sqrt(2*aMax*Math.abs(left)));
        r.omega+=clamp(want-r.omega,-aMax*dt,aMax*dt);
        const dth=r.omega*dt;
        r.state=ph.kind===PHASE_WHEEL?'wheeling':'turning';
        if(Math.abs(left)<1e-4||(Math.sign(dth)===Math.sign(left)&&Math.abs(dth)>=Math.abs(left))){
          rotateAbout(r,px,py,left);r.h=angDiff(0,ph.h);r.omega=0;r.popPhase();
          const nx=r.phase();r.state=!nx?'idle':nx.kind===PHASE_MARCH?'marching':r.state;
          return;
        }
        rotateAbout(r,px,py,dth);
        return;
      }
      if(ph.kind===PHASE_SHIFT){
        const dx=ph.px-r.ax,dy=ph.py-r.ay,d=len2(dx,dy);
        const vWant=Math.min(r.walk*lagK,Math.sqrt(2*r.accel*d));
        r.v+=clamp(vWant-r.v,-r.accel*dt,r.accel*dt);
        const step=Math.max(0,r.v)*dt;
        if(d<1e-4||step>=d){r.ax=ph.px;r.ay=ph.py;r.v=0;r.popPhase();if(!r.phase())r.state='idle';return}
        r.ax+=dx/d*step;r.ay+=dy/d*step;r.state='dressing';
        return;
      }
      if(ph.kind===PHASE_MARCH){
        r.state=r.charging||r.breaking?'charging':r.retreating?'retreating':r.disengaging?'disengaging':'marching';
        if(r.pathIndex>=r.pathLen){if(!r.breaking)r.v=0;r.omega=0;r.popPhase();r.pathLen=0;if(!r.phase()){r.state='idle';r.retreating=false;r.disengaging=false}return}
        const tgt=r.path[r.pathIndex],dx=tgt.x-r.ax,dy=tgt.y-r.ay,d=len2(dx,dy);
        if(d<1e-6){r.pathIndex++;return}
        let rem=d;for(let i=r.pathIndex+1;i<r.pathLen;i++)rem+=len2(r.path[i].x-r.path[i-1].x,r.path[i].y-r.path[i-1].y);
        const travelH=Math.atan2(dy,dx),want=ph.dir<0?travelH+Math.PI:travelH;
        const halfW=Math.max(r.slots.width/2,.3);
        // cavalry riding at a run (the battle AI's loops) wheels with its outer flank at a run
        const wCap=.5*(r.runOrder&&r.unitClass==='cavalry'?r.run:r.walk)/halfW;
        const turn=angDiff(r.h,want);
        // curve: heading slews about the centre and the anchor slows so the outer flank
        // never exceeds walking pace — outer files cover more ground than inner ones.
        const wWant=r.retreating?0:clamp(turn*2,-wCap,wCap),wAcc=r.accel/halfW*dt;
        r.omega+=clamp(wWant-r.omega,-wAcc,wAcc);
        // a charge runs at the charge speed and does not slow down for its end: it hits at speed
        const charging=(!!r.charging||r.breaking)&&!r.retreating,acc=charging?Math.max(r.accel,r.chargeAccel):r.accel;
        // riding into / through the enemy: never faster than the speed the breakthrough has left
        const vTop=Math.min(r.speedCap,(charging&&!r.walkCharge?r.topSpeed():(r.runOrder?r.run:r.walk)*fatigueSpeed(r)*r.pace()),r.breaking?r.breakV:Infinity)*(r.retreating?.6:1)*lagK*groundPace(r)*trafficFactor(r);
        let vWant=Math.max(0,Math.min(vTop-Math.abs(r.omega)*halfW,charging?Infinity:Math.sqrt(2*acc*rem)));
        if(!r.retreating&&Math.abs(turn)>Math.PI/3)vWant=Math.min(vWant,.15*r.walk);   // sharp corner: pivot nearly at a halt
        r.v+=clamp(vWant-r.v,-acc*dt,acc*dt);if(r.v<0)r.v=0;
        const dth=r.omega*dt;
        if(Math.abs(dth)>1e-9){r.centre(tmp);rotateAbout(r,tmp.x,tmp.y,dth)}
        // the rotation about the centre moved the anchor: re-aim at the waypoint
        const ex=tgt.x-r.ax,ey=tgt.y-r.ay,e=len2(ex,ey),step=r.v*dt;
        if(step>=e){r.ax=tgt.x;r.ay=tgt.y;r.pathIndex++}else if(e>1e-9){r.ax+=ex/e*step;r.ay+=ey/e*step}
        adaptFrontage(r,true);
      }
    }
    // M2: fit the frontage to the free width ahead (block -> column -> block). Narrowing is
    // immediate; widening needs the full-width formation's own footprint at the anchor (and
    // the stretch ahead while marching) to be clear for a few consecutive checks.
    function fitFrontage(free,base,r){return Math.min(base,Math.max(1,Math.floor(((free-r.radius)*2)/r.sx)+1))}
    function adaptFrontage(r,marching){
      if(r.type==='wedge'||r.type==='square'||world.squeeze===false)return;
      if((tickCount+r.serialOffset)%3!==0)return;
      if(!marching&&!r.squeeze)return;
      const base=Math.min(r.alive,r.requestedFrontage||defaultFrontage(r.type,r.alive));
      const fx=Math.cos(r.h),fy=Math.sin(r.h),wantHalf=((base-1)*r.sx)/2+r.radius*1.5,step=r.sx*.5,maxHalf=wantHalf+r.sx;
      let free=Infinity;
      if(marching){const look=Math.max(1.2,r.sy*2);for(let k=0;k<=2;k++){const w=clearHalfWidth(r.ax+fx*look*k*.5,r.ay+fy*look*k*.5,r.h,maxHalf,step);if(w>=0&&w<free)free=w}}
      let target=fitFrontage(free,base,r);target=target>=base?0:target;
      if(target===0&&r.squeeze){
        // the wide formation must fit where it would stand
        const wideDepth=(Math.ceil(r.alive/base)-1)*r.sy;
        let wfree=Infinity;
        for(let d=0;d<=wideDepth+1e-9&&wfree>0;d+=.5){const w=clearHalfWidth(r.ax-fx*d,r.ay-fy*d,r.h,maxHalf,step);wfree=Math.min(wfree,w<0?0:w)}
        const wfit=fitFrontage(wfree,base,r);
        target=wfit>=base?0:Math.max(r.squeeze,wfit);
      }
      if(target===r.squeeze){r.widenT=0;return}
      if(target===0||target>r.squeeze){r.widenT++;if(r.widenT<4)return}
      r.widenT=0;
      const old=r.slots.frontage;r.squeeze=target;
      buildSlots(r.type,r.alive,target||base,r.sx,r.sy,r.slots);
      r.assign(false);
      if(old!==r.slots.frontage)r.frontageChanges++;
    }
    // Traffic: a regiment whose next stretch holds another moving friendly regiment yields to
    // the lower id (deterministic); a halted one is passed slowly (separation slides men
    // aside); a wait never lasts more than TRAFFIC_WAIT_MAX seconds (deadlock breaker).
    const TRAFFIC_WAIT_MAX=6;
    function trafficFactor(r){
      if(regiments.length<2)return 1;
      const fx=Math.cos(r.h),fy=Math.sin(r.h),probe=Math.max(1,r.sy*1.5);
      const qx=r.ax+fx*probe,qy=r.ay+fy*probe,halfW=r.slots.width/2+r.radius;
      let k=1;
      for(let oi=0;oi<regiments.length;oi++){
        const o=regiments[oi];
        if(o===r||o.routed||o.alive===0||o.side!==r.side)continue;
        const ox=Math.cos(o.h),oy=Math.sin(o.h),dx=qx-o.ax,dy=qy-o.ay;
        const along=-(dx*ox+dy*oy),lat=-dx*oy+dy*ox;
        if(!(along>-probe&&along<o.slots.depth+o.radius+.3&&Math.abs(lat)<o.slots.width/2+halfW+o.radius))continue;
        const oMoving=o.phaseCount>0&&o.v>.05;
        if(!oMoving){k=Math.min(k,.4);continue}
        // two moving regiments: the one whose anchor is further from the conflict point, or
        // the higher id on a tie, gives way
        if(o.serial<r.serial&&o.waitT<=r.waitT){
          r.waitT+=dtNow;
          if(r.waitT>TRAFFIC_WAIT_MAX){r.deadlockBreaks++;r.waitT=0;return .5}
          return 0;
        }
      }
      if(k===1)r.waitT=0;
      return k;
    }

    // Nearest living foe within engageR of the man: enemy regiment soldiers from the hash, and
    // other hostiles from the world adapter (in game: combat.enemy).
    function findFoe(q,m,r){
      let best=null,bd=r.engageR*r.engageR;
      const inv=1/hash.cell,cx=Math.floor(X[q]*inv),cy=Math.floor(Y[q]*inv),span=Math.ceil(r.engageR*inv);
      for(let oy=-span;oy<=span;oy++)for(let ox=-span;ox<=span;ox++){
        const c=hash.key(cx+ox,cy+oy);
        for(let e=hash.start[c],end=hash.start[c+1];e<end;e++){
          const j=hash.items[e];if(SIDE[j]===SIDE[q])continue;
          const o=regiments[REG[j]],fm=o.members[MEM[j]];if(fm.routing&&!r.pursue||fm.knockT>0)continue;   // a man on the ground is no foe to close on
          const dx=fm.x-m.x,dy=fm.y-m.y,d2=dx*dx+dy*dy;if(d2<bd){bd=d2;best=fm}
        }
      }
      if(world.nearestFoe){const f=world.nearestFoe(m.x,m.y,r.engageR,r.side,m);if(f){const d2=(f.x-m.x)**2+(f.y-m.y)**2;if(d2<bd)best=f}}
      return best;
    }
    function targetPoint(t){
      if(t==null)return null;
      if(typeof t==='string'||typeof t==='number'){const o=get(t);if(!o||!o.alive||o.routed)return null;tp0.x=meanX(o);tp0.y=meanY(o);tp0.reg=o;return tp0}
      tp0.x=t.x;tp0.y=t.y;tp0.reg=null;return tp0;
    }
    // Charge: run at the target (regiment id or point); on contact the front men engage
    // individually and the anchor stops. Re-aimed every 10 ticks while the target moves.
    function chargeAim(r,tp){
      const dx=tp.x-r.ax,dy=tp.y-r.ay,d=len2(dx,dy)||1e-9;
      const edge=tp.reg?tp.reg.slots.depth/2+tp.reg.radius:0;
      const k=Math.max(0,d-edge-r.radius-.2)/d;
      aim0.x=r.ax+dx*k;aim0.y=r.ay+dy*k;return aim0;
    }
    function orderCharge(id,target,o={}){
      const r=get(id);if(!r||r.routed||!r.alive)return{ok:false,reason:'no-regiment'};
      const tp=targetPoint(target);if(!tp)return{ok:false,reason:'no-target'};
      // spent (FATIGUE.SPENT): no charge left in it: it walks into contact, without an impact
      const spent=fatigueLevel(r)>=2;
      const res=orderMove(id,chargeAim(r,tp),{run:!spent,mode:o.mode});
      r.charging=target;r.chargeAimAt=tickCount;r.walkCharge=spent;
      r.impactOn.clear();r.inContact=false;   // a new charge order hits again
      if(res.ok)r.state='charging';
      return res;
    }
    // Where a regiment is hit (Coffee Battles Geometry.incomingSlot): the attacker's centre in the
    // defender's frame, the forward offset over half its depth against the lateral one over half
    // its width.
    function incomingSide(d,a){
      const dx=a.centreX()-d.centreX(),dy=a.centreY()-d.centreY(),c=Math.cos(d.h),s=Math.sin(d.h);
      const vx=dx*c+dy*s,vy=-dx*s+dy*c;
      const nx=Math.abs(vx)/Math.max(1e-6,d.slots.depth/2+d.radius),ny=Math.abs(vy)/Math.max(1e-6,d.slots.width/2+d.radius);
      return nx>=ny?(vx>=0?'front':'rear'):'flank';
    }
    // A pike front set to receive cavalry (BREAK): its brace (0..1, 0.5 or more stops a charge),
    // while it stands (not marching, charging or broken into), not disordered, morale above
    // BRACE_MIN_MORALE.
    function braceOf(d){
      if(!(d.brace>0)||d.routed||d.charging||d.breaking||d.disorderT>0||d.morale<=BREAK.BRACE_MIN_MORALE)return 0;
      const ph=d.phase();return ph&&ph.kind===PHASE_MARCH?0:d.brace;
    }
    // The impact of a charge on first contact (CHARGE): every enemy regiment the charging men touch
    // and that this charge order has not hit yet. Cavalry rides on into it (startBreak), unless a
    // braced pike front stops it; two cavalry charges meeting head-on each take half the shock and
    // ride through each other (two infantry charges meeting head-on: no impact, as before).
    function chargeImpact(r){
      if(r.walkCharge)return;   // a spent regiment walked in: no impact (FATIGUE)
      const cav=r.unitClass==='cavalry';
      for(let i=0;i<r.members.length;i++){
        const f=r.foe[i],m=r.members[i];
        if(!f||!r.living(m)||len2(f.x-m.x,f.y-m.y)>=touchU(r,m)||f.regimentId==null)continue;
        const d=get(f.regimentId);
        if(!d||d===r||d.side===r.side||d.routed||!d.alive||r.impactOn.has(d.id))continue;
        hitRegiment(r,d);
      }
    }
    function hitRegiment(r,d){
      const cav=r.unitClass==='cavalry';
      {
        r.impactOn.add(d.id);
        // (d may already have closed its own charge on this very clash: it remembers whom it met)
        const side=incomingSide(d,r),headOn=side==='front'&&(d.charging===r.id||d.clashWith===r.id&&tickCount-d.clashTick<=12),clash=headOn&&cav&&d.unitClass==='cavalry';
        if(headOn&&!clash){api.events.push({type:'impact',id:r.id,target:d.id,side,loss:0,countered:true,tick:tickCount});return}
        if(cav&&side==='front'&&braceOf(d)>=.5){
          // the pikes stop the charge dead: the shock falls on the riders, the window is the pikes'
          const counter=CHARGE.HIT*CHARGE.CAV_SHOCK*BREAK.BRACE_COUNTER*r.trait('STOP');
          r.morale=clamp(r.morale-counter,0,1);r.suppressT=CHARGE.WINDOW_S;
          d.chargeT=CHARGE.WINDOW_S;d.chargeHit.add(r);
          r.breaking=false;r.breakT=0;
          api.events.push({type:'impact',id:r.id,target:d.id,side,loss:0,braced:true,counter,cls:r.unitClass,tick:tickCount});
          if(r.morale<=MORALE.ROUT)startRout(r,'morale');
          return;
        }
        const outcome=clash?clashRole(r,d):null;
        if(clash){r.clashWith=d.id;r.clashTick=tickCount}
        if(outcome==='lose'){
          // ridden down: stopped dead and disordered (the winner's own impact takes its morale)
          r.breaking=false;r.breakT=0;r.clearPhases();r.pathLen=0;r.v=0;settleAnchor(r);r.vx.fill(0);r.vy.fill(0);
          r.disorderT=Math.max(r.disorderT,BREAK.LOSER_STOP_S);r.state='engaged';r.charging=null;
          api.events.push({type:'impact',id:r.id,target:d.id,side,loss:0,cls:r.unitClass,clash:true,outcome,tick:tickCount});
          return;
        }
        const loss=CHARGE.HIT*CHARGE.SIDE[side]*(cav?CHARGE.CAV_SHOCK:1)*(outcome==='even'?.5:outcome==='stall'?.25:1)
          *r.trait('HIT')*(side==='front'?d.trait('WEAR'):side==='flank'?d.trait('FLANK'):1);
        d.morale=clamp(d.morale-loss,0,1);d.suppressT=CHARGE.WINDOW_S;
        r.chargeT=CHARGE.WINDOW_S;r.chargeHit.add(d);
        if(outcome==='stall'){
          // both too slow to ride through: they lock and swirl
          r.breaking=false;r.breakT=0;r.clearPhases();r.pathLen=0;r.v=0;settleAnchor(r);r.vx.fill(0);r.vy.fill(0);
          r.swirlT=d.swirlT=BREAK.SWIRL_S;r.state='engaged';r.charging=null;   // the charge is spent
        }else if(cav){d.disorderT=Math.max(d.disorderT,BREAK.DISORDER_S[side]*r.trait('DISORDER'));startBreak(r,d,side,clash)}
        if(outcome==='win')collide(r,d);
        api.events.push({type:'impact',id:r.id,target:d.id,side,loss,cls:r.unitClass,clash,outcome:outcome||undefined,tick:tickCount});
        if(d.morale<=MORALE.ROUT)startRout(d,'morale');   // a broken regiment flees at once (the keep may veto)
      }
    }
    // The cavalry rides on into the regiment hit (BREAK): FRONT_U into a front (half as far into
    // cavalry), through and out past a flank, a rear, a front thinner than that or a cavalry charge
    // met head-on; never into an obstacle. A second regiment hit on the way can only lengthen it.
    function startBreak(r,d,side,clash){
      if(r._th!==r.h)r.trig();
      const fx=r._c,fy=r._s,dc=Math.cos(d.h),ds=Math.sin(d.h),S=d.slots,rad=d.radius;
      let far=0;   // the far side of the regiment hit, along the charge, from the front rank
      for(const l of [S.minLat-rad,S.maxLat+rad])for(const b of [-rad,S.depth+rad]){
        const t=(d.ax-ds*l-dc*b-r.ax)*fx+(d.ay+dc*l-ds*b-r.ay)*fy;if(t>far)far=t;
      }
      const through=far+r.slots.depth+BREAK.THROUGH_U;
      const deep=BREAK.FRONT_U+(r.type==='wedge'&&r.unitClass==='cavalry'?FORM.wedge.FRONT_U:0);
      let P=side==='front'&&!clash?(d.unitClass==='cavalry'?deep*.5:deep):through;
      if(P>=far)P=through;
      if(r.breaking&&r.pathLen){const e=r.path[r.pathLen-1],left=(e.x-r.ax)*fx+(e.y-r.ay)*fy;if(left>P)P=left}
      let L=0;
      for(let t=.5;t<P+.5;t+=.5){const k=Math.min(t,P);if(blocked(r.ax+fx*k,r.ay+fy*k,r.radius))break;L=k}
      if(L<.3)return false;   // nowhere to ride: it stops on contact as before
      setPath(r,[{x:r.ax,y:r.ay},{x:r.ax+fx*L,y:r.ay+fy*L}]);
      r.clearPhases();r.pushPhase(PHASE_MARCH,0,0,0,1);
      const keep=1-(1-BREAK.SLOW[side])*r.trait('DRAG');
      r.breakV=(r.breaking?r.breakV:Math.max(r.v,r.walk))*keep;
      if(!r.breaking)r.breakT=BREAK.TIME_S;
      r.breakV=Math.max(BREAK.MIN_V,r.breakV);r.v=Math.min(r.v,r.breakV);
      r.breaking=true;r.breakSide=side;r.breakThrough=P>=through-1e-9;r.state='charging';
      api.events.push({type:'breakthrough',id:r.id,target:d.id,side,length:L,tick:tickCount});
      return true;
    }
    // The breakthrough is over: spent inside the enemy (still in contact), the riders stop where
    // they are and fight; through and out, the charge is over and they run on RUNOUT_U (the battle
    // AI then turns them round for the next one).
    function endBreak(r,contact){
      r.breaking=false;r.breakT=0;
      if(contact){r.clearPhases();r.pathLen=0;r.v=0;settleAnchor(r);r.vx.fill(0);r.vy.fill(0);r.state='engaged';return}
      r.charging=null;
      if(r._th!==r.h)r.trig();
      let L=0;
      for(let t=.5;t<BREAK.RUNOUT_U+.5;t+=.5){const k=Math.min(t,BREAK.RUNOUT_U);if(blocked(r.ax+r._c*k,r.ay+r._s*k,r.radius))break;L=k}
      r.clearPhases();r.pathLen=0;r.v=Math.min(r.v,r.run);r.runOrder=true;r.state='idle';
      if(L>=.3){setPath(r,[{x:r.ax,y:r.ay},{x:r.ax+r._c*L,y:r.ay+r._s*L}]);r.pushPhase(PHASE_MARCH,0,0,0,1);r.state='marching'}
      api.events.push({type:'through',id:r.id,tick:tickCount});
    }
    // A charge does not slow down for its end, so on contact the anchor runs ahead of the men
    // (they chase their slots): it is set back along the heading to where the men actually stand,
    // else the rear ranks pressed against the engaged front never reached their slots.
    function settleAnchor(r){
      if(r._th!==r.h)r.trig();
      let s=0,c=0;
      for(let i=0;i<r.members.length;i++){const k=r.slotOf[i],m=r.members[i];if(k<0||!r.living(m))continue;r.slotWorld(k,tmp2);s+=(tmp2.x-m.x)*r._c+(tmp2.y-m.y)*r._s;c++}
      if(c&&s/c>0){r.ax-=r._c*s/c;r.ay-=r._s*s/c}
    }
    // Panic before the impact (BREAK.PANIC_*): every enemy regiment on foot ahead of the charge,
    // within PANIC_U of its edge, unbraced, of levies or already shaken, routs before contact.
    function panicAhead(r){
      if(!(r.v>=r.run))return;   // only a charge at speed frightens
      if(r._th!==r.h)r.trig();
      for(const d of regiments){
        if(d.side===r.side||d.routed||!d.alive||r.impactOn.has(d.id))continue;
        // cavalry turns away when already shaken, or caught standing or walking (not charging) with
        // its morale already dented; foot when levies or shaken, unless pikes
        if(d.unitClass==='cavalry'?!(d.morale<=BREAK.PANIC_MORALE||!d.charging&&d.v<d.walk&&d.morale<BREAK.PANIC_STAND):d.brace>=.5||!(d.levy||d.morale<=BREAK.PANIC_MORALE))continue;
        const dx=d.centreX()-r.ax,dy=d.centreY()-r.ay;
        if(dx*r._c+dy*r._s<=0)continue;   // behind the charge
        const edge=len2(dx,dy)-Math.max(d.slots.width,d.slots.depth)/2-d.radius;
        if(edge>BREAK.PANIC_U)continue;
        r.impactOn.add(d.id);
        api.events.push({type:'panic',id:r.id,target:d.id,tick:tickCount});
        startRout(d,'panic');
      }
    }
    // A man taken out of his regiment while alive (a knight pulled from the saddle, decision
    // 22/12/2026): he no longer counts as one of its men; his regiment loses UNHORSE_MORALE (his hp
    // and his place are not counted as wounds or a death). Event 'unhorse'.
    function detach(m){
      const r=m&&m.regimentId!=null?get(m.regimentId):null;if(!r)return false;
      const i=r.members.indexOf(m);if(i<0||!r.living(m))return false;
      m.detached=true;delete m.regimentId;r.foe[i]=null;r.vx[i]=0;r.vy[i]=0;
      if(r.hpLast!=null)r.hpLast=Math.max(0,r.hpLast-Math.max(0,m.stats?.hp||0));
      r.aliveLast=Math.max(0,r.aliveLast-1);r.livingCount=Math.max(0,r.livingCount-1);r.men0=Math.max(1,r.men0-1);
      r.unhorsed++;r.morale=clamp(r.morale-BREAK.UNHORSE_MORALE,0,1);
      api.events.push({type:'unhorse',id:r.id,unit:m,tick:tickCount});
      if(r.morale<=MORALE.ROUT)startRout(r,'morale');
      return true;
    }
    // Knocked down by a blow from outside the engine (field artillery, 22/12/2026: the blast of a
    // stone, a ballista bolt): the man goes down for o.down seconds (BREAK.DOWN_S by default) and lies
    // where he fell, held like a man a horse ran into; the regiment is disordered for o.disorder
    // seconds. Mounted men are not knocked down here (their horse is the rules' business). Event
    // 'blast'. False for a man outside the regiments, dead, mounted or already down.
    function knockDown(m,o={}){
      const r=m&&m.regimentId!=null?get(m.regimentId):null;if(!r||r.unitClass==='cavalry')return false;
      const i=r.members.indexOf(m);if(i<0||!r.living(m)||m.knockT>0)return false;
      m.knockT=m.knockDur=Number.isFinite(o.down)&&o.down>0?o.down:BREAK.DOWN_S[0]+rng()*(BREAK.DOWN_S[1]-BREAK.DOWN_S[0]);
      r.downBy[i]=o.by||null;r.trampleN[i]=0;r.downAny=true;r.vx[i]=0;r.vy[i]=0;
      if(Number.isFinite(o.disorder)&&r.disorderT<o.disorder)r.disorderT=o.disorder;
      api.events.push({type:'blast',unit:m,id:r.id,tick:tickCount});
      return true;
    }
    // The strength a cavalry regiment brings to a clash (BREAK.OVERRUN): pace x weight x heart x order.
    function clashStrength(r){
      return clamp(r.v/Math.max(1e-6,r.chargeSpeed),.15,1.2)*Math.sqrt(Math.max(1,r.alive))*(.4+.6*r.morale)*(r.disorderT>0?.6:1);
    }
    // Both sides of one clash read the same verdict, taken once from the state before either impact.
    const clashMemo=new Map();
    function clashRole(r,d){
      const key=Math.min(r.serial,d.serial)+'|'+Math.max(r.serial,d.serial);
      let m=clashMemo.get(key);
      if(!m||tickCount-m.tick>12){
        m={tick:tickCount,s:new Map([[r,clashStrength(r)],[d,clashStrength(d)]]),slow:r.v<BREAK.STALL_V&&d.v<BREAK.STALL_V};
        clashMemo.set(key,m);if(clashMemo.size>64)clashMemo.delete(clashMemo.keys().next().value);
      }
      if(m.slow)return'stall';
      const q=m.s.get(r)/Math.max(1e-6,m.s.get(d));
      return q>=BREAK.OVERRUN?'win':q<=1/BREAK.OVERRUN?'lose':'even';
    }
    // Horses meeting head on in a ride-down: each rider of the loser that a winner's horse meets goes
    // down with his horse with COLLIDE_P (event 'collide': the rules decide how).
    function collide(r,d){
      for(let i=0;i<d.members.length;i++){
        const m=d.members[i];if(!d.living(m))continue;
        let by=null;for(const w of r.members){if(r.living(w)&&len2(w.x-m.x,w.y-m.y)<r.radius+d.radius+.5){by=w;break}}
        if(by&&rng()<BREAK.COLLIDE_P)api.events.push({type:'collide',unit:m,by,id:r.id,target:d.id,tick:tickCount});
      }
    }
    // A charging man touches his foe within reach + .35, or within TOUCH_ENGAGED_U once the rules have
    // him in a melee (they hold him there: a slow charge stopped at that distance never hit before).
    const TOUCH_ENGAGED_U=1.02;
    const touchU=(r,m)=>m.engaged?Math.max(r.reach+.35,TOUCH_ENGAGED_U):r.reach+.35;
    function closing(r,d){
      if(r._th!==r.h)r.trig();
      // d's nearest rank along the charge: its front when head on, else its body's near edge
      const dx=d.centreX()-r.ax,dy=d.centreY()-r.ay,along=dx*r._c+dy*r._s,lat=-dx*r._s+dy*r._c;
      const half=Math.abs(Math.cos(angDiff(r.h,d.h)))*d.slots.depth/2+Math.abs(Math.sin(angDiff(r.h,d.h)))*d.slots.width/2+d.radius;
      const step=(r.v+(d.charging===r.id?d.v:0))*dtNow;
      return along-half<=r.radius+step&&along>-half&&Math.abs(lat)<(r.slots.width+d.slots.width)/2+r.radius+d.radius;
    }
    function stepCharge(r){
      if(!r.charging&&!r.breaking||r.routed)return;
      // a breakthrough rides on even once its target has broken and fled
      const tp=r.charging?targetPoint(r.charging):null;
      if(!tp&&!r.breaking){r.charging=null;return}
      let contact=0;
      for(let i=0;i<r.members.length;i++){const f=r.foe[i],m=r.members[i];if(f&&!(f.knockT>0)&&r.living(m)&&len2(f.x-m.x,f.y-m.y)<touchU(r,m))contact++}
      // first contact hits; riding through, so does every new regiment met (once per charge order)
      if(!contact&&!r.breaking&&r.unitClass==='cavalry'&&(tickCount+r.serialOffset)%5===0)panicAhead(r);
      // at a low frame rate two charges close more than a metre a tick and could pass through each
      // other between two checks: the target's front reached within this tick is a hit
      if(!contact&&!r.breaking&&tp&&tp.reg&&!r.impactOn.has(tp.reg.id)&&closing(r,tp.reg)){hitRegiment(r,tp.reg);contact=1}
      if(contact&&(r.breaking||!r.inContact))chargeImpact(r);
      r.inContact=contact>0;
      if(r.breaking){
        r.breakT-=dtNow;
        // riding through: a straggler still in contact at the end of the lane rides on a little
        if(r.breakT>0&&!r.phaseCount&&contact&&r.breakThrough&&r.breakV>=BREAK.MIN_V){
          if(r._th!==r.h)r.trig();
          if(!blocked(r.ax+r._c,r.ay+r._s,r.radius)){setPath(r,[{x:r.ax,y:r.ay},{x:r.ax+r._c,y:r.ay+r._s}]);r.pushPhase(PHASE_MARCH,0,0,0,1)}
        }
        if(r.breakT>0&&r.phaseCount&&r.breakV>=BREAK.MIN_V){r.state='charging';return}
        endBreak(r,contact>0);
        if(!r.charging)return;
      }
      if(contact){
        // the charge stops dead on contact: at the charge speed the men's own momentum carried
        // the front ranks through and drew the rear ranks into the melee
        if(r.phaseCount){r.clearPhases();r.pathLen=0;r.v=0;settleAnchor(r);r.vx.fill(0);r.vy.fill(0)}
        r.state='engaged';return;
      }
      if(!tp)return;
      if(!r.phaseCount||tickCount-r.chargeAimAt>=10){
        r.chargeAimAt=tickCount;
        const aim=chargeAim(r,tp);
        if(!r.phaseCount||!r.pathLen||len2(aim.x-r.path[r.pathLen-1].x,aim.y-r.path[r.pathLen-1].y)>1){
          const keep=r.charging,walk=r.walkCharge;orderMove(r.id,aim,{run:!walk});r.charging=keep;r.walkCharge=walk;r.state='charging';
        }
      }
    }
    // Ordered retreat: walk backwards facing the enemy (no about-face), slower; men break
    // contact and keep their slots. Morale is untouched (a rout is the rules' business).
    function orderRetreat(id,target){
      const r=get(id);if(!r||r.routed||!r.alive)return{ok:false,reason:'no-regiment'};
      const h=r.h;
      const res=orderMove(id,target,{mode:'backstep'});
      if(res.ok){r.retreating=true;r.goalH=null;r.state='retreating';r.foe.fill(null)}
      r.h=h;return res;
    }
    function orderStop(id){
      const r=get(id);if(!r)return false;
      r.charging=null;r.retreating=false;r.breaking=false;r.breakT=0;r.disengaging=false;r.clearPhases();r.pathLen=0;r.state=r.engagedCount?'engaged':'halting';return true;
    }

    // ---- push of the line (PUSH) ----------------------------------------------------------
    // Every engaged man finds the nearest man of an enemy regiment within CONTACT_U (spatial hash
    // of this tick): contacts are counted per enemy regiment, and those outside the front 120° of
    // his own regiment are flank/rear contacts.
    function contactScan(){
      for(const r of regiments){r.cnt.clear();r.contactN=0;r.flankN=0}
      const R2=PUSH.CONTACT_U*PUSH.CONTACT_U,inv=1/hash.cell,span=Math.ceil(PUSH.CONTACT_U*inv);
      for(let q=0;q<flatN;q++){
        const r=regiments[REG[q]],m=r.members[MEM[q]];
        if(!m.engaged||r.routed||m.routing||m.knockT>0)continue;
        let best=-1,bd=R2;
        const cx=Math.floor(X[q]*inv),cy=Math.floor(Y[q]*inv);
        for(let oy=-span;oy<=span;oy++)for(let ox=-span;ox<=span;ox++){
          const c=hash.key(cx+ox,cy+oy);
          for(let e=hash.start[c],end=hash.start[c+1];e<end;e++){
            const j=hash.items[e];if(SIDE[j]===SIDE[q]||FLAG[j]&F_DOWN||regiments[REG[j]].routed)continue;
            const dx=X[j]-X[q],dy=Y[j]-Y[q],d2=dx*dx+dy*dy;if(d2<bd){bd=d2;best=j}
          }
        }
        if(best<0)continue;
        const o=regiments[REG[best]];r.cnt.set(o,(r.cnt.get(o)||0)+1);r.contactN++;
        if(r._th!==r.h)r.trig();
        const d=Math.sqrt(bd)||1e-9;
        if(((X[best]-X[q])*r._c+(Y[best]-Y[q])*r._s)/d<PUSH.FLANK_COS)r.flankN++;
      }
    }
    // A regiment shoves only standing in melee: not routed, retreating or under a movement order.
    const pushable=r=>r.alive>0&&!r.routed&&!r.retreating&&!r.phaseCount&&r.engagedCount>0;
    function strength(r,n){
      const support=1+PUSH.SUPPORT*Math.min(3,Math.max(0,(r.slots.ranks||1)-1));
      return n*r.quality*(r.unitClass==='cavalry'?PUSH.CAV_MASS:1)*(.5+.5*r.morale)*support*(1-.5*r.flankShare)*(r.disorderT>0?1-BREAK.DISORDER_PUSH:1)*(fatigueLevel(r)>=1?FATIGUE.WEARY_PUSH:1);
    }
    // Pairs in contact and their smoothed balance (bal > 0: the lower-serial regiment `a` wins).
    function updatePressure(dtStep){
      contactScan();
      const k=1-Math.exp(-dtStep/PUSH.TAU);
      for(const p of pairs.values())p.seen=false;
      for(const r of regiments){
        r.flankShare=r.contactN?r.flankN/r.contactN:0;
        for(const [o,n] of r.cnt){
          const a=r.serial<o.serial?r:o,b=a===r?o:r,key=a.serial+'|'+b.serial;
          let p=pairs.get(key);if(!p){p={a,b,bal:0,seen:false};pairs.set(key,p)}
          if(p.seen)continue;p.seen=true;
          const na=a.cnt.get(b)||0,nb=b.cnt.get(a)||0,sa=strength(a,na),sb=strength(b,nb);
          const la=a.lossEMA,lb=b.lossEMA;
          const target=.5*(sa-sb)/(sa+sb||1)+.5*(lb-la)/(la+lb+2);
          p.bal+=(target-p.bal)*k;
        }
      }
      for(const r of regiments){r.pushBal=0;r.pushW=0}
      for(const [key,p] of pairs){
        if(!p.seen||!pushable(p.a)||!pushable(p.b)){pairs.delete(key);continue}
        const w=(p.a.cnt.get(p.b)||0)+(p.b.cnt.get(p.a)||0);
        p.a.pushBal+=p.bal*w;p.a.pushW+=w;p.b.pushBal-=p.bal*w;p.b.pushW+=w;
      }
      for(const r of regiments)r.pushBal=r.pushW?r.pushBal/r.pushW:0;
    }
    // The loser gives ground only if the ground behind it is free: its four corners, moved
    // LOOKAHEAD along the push, must not be blocked.
    function canGiveGround(r,ux,uy){
      if(r._th!==r.h)r.trig();
      const c=r._c,s=r._s,S=r.slots,L=PUSH.LOOKAHEAD,rad=r.radius;
      for(const l of [S.minLat-rad,S.maxLat+rad])for(const b of [-rad,S.depth+rad]){
        const x=r.ax-s*l-c*b+ux*L,y=r.ay+c*l-s*b+uy*L;
        if(blocked(x,y,rad))return false;
      }
      return true;
    }
    function stepPush(dt){
      pushAcc+=dt;
      if(tickCount%PUSH.EVERY===0){updatePressure(pushAcc);pushAcc=0}
      for(const r of regiments){r.pdx=0;r.pdy=0}
      for(const p of pairs.values()){
        const a=p.a,b=p.b,s=Math.abs(p.bal);
        if(s<=PUSH.DEADBAND||!pushable(a)||!pushable(b))continue;
        const win=p.bal>0?a:b,lose=win===a?b:a;
        const dx=lose.centreX()-win.centreX(),dy=lose.centreY()-win.centreY(),d=len2(dx,dy)||1e-9,ux=dx/d,uy=dy/d;
        if(!canGiveGround(lose,ux,uy))continue;
        const step=PUSH.MAX*(s-PUSH.DEADBAND)/(1-PUSH.DEADBAND)*dt;
        win.pdx+=ux*step;win.pdy+=uy*step;lose.pdx+=ux*step;lose.pdy+=uy*step;
      }
      for(const r of regiments){
        const l=len2(r.pdx,r.pdy),cap=PUSH.MAX*dt;
        if(l>cap){r.pdx*=cap/l;r.pdy*=cap/l}
        if(r.pdx||r.pdy){r.ax+=r.pdx;r.ay+=r.pdy}
        r.pushSpeed=dt>0?Math.min(l,cap)/dt:0;
      }
    }

    // Detour: nearest point on the regiment's path, advanced 1.5 U towards its end; past the
    // end of the path the slot itself is the target.
    function detourTarget(r,m,out){
      const P=r.path,n=r.trailLen;let best=Infinity,bi=0,bt=0;
      for(let i=1;i<n;i++){
        const ax=P[i-1].x,ay=P[i-1].y,bx=P[i].x,by=P[i].y,dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy||1e-9;
        const t=clamp(((m.x-ax)*dx+(m.y-ay)*dy)/L2,0,1),px=ax+dx*t,py=ay+dy*t,d=len2(m.x-px,m.y-py);
        if(d<best){best=d;bi=i;bt=t}
      }
      let left=1.5,i=bi,t=bt;
      while(i<n){
        const ax=P[i-1].x,ay=P[i-1].y,bx=P[i].x,by=P[i].y,L=len2(bx-ax,by-ay),rest=L*(1-t);
        if(rest>=left){const k=t+left/(L||1e-9);out.x=ax+(bx-ax)*k;out.y=ay+(by-ay)*k;return out}
        left-=rest;i++;t=0;
      }
      return out;   // beyond the end: keep the slot
    }

    // Slow ground under the men (D-SIEGE-MOAT-261224): world.speedAt is null where there is none. Each man's
    // factor is asked every third tick; the regiment marches at the pace of the slowest while a tenth
    // of its men are in it, so the front does not walk away from the ranks still wading.
    const GROUND_SHARE=.1;
    function feelGround(r,speedAt){
      if(!speedAt){if(r.wading){r.wade.fill(1);r.wading=false;r.ground=1}return}
      let slow=0,least=1;
      for(let i=0;i<r.members.length;i++){
        const m=r.members[i];if(!r.living(m))continue;
        if((tickCount+i)%3===0||!r.wading)r.wade[i]=speedAt(m.x,m.y);
        if(r.wade[i]<1){slow++;if(r.wade[i]<least)least=r.wade[i]}
      }
      r.wading=true;r.ground=slow>=r.alive*GROUND_SHARE?least:1;
    }
    function groundPace(r){const at=world.speedAt;return at?Math.min(r.ground,at(r.ax,r.ay)):1}
    // ---- soldiers ----------------------------------------------------------------
    // PROVENANCE #5/#9 — slot following: seek + arrive (godot seek, war-host _steer).
    function stepMembers(dt){
      let n=0,anyBreaking=false;const speedAt=world.speedAt;
      for(let ri=0;ri<regiments.length;ri++){
        const r=regiments[ri];feelGround(r,speedAt);
        for(let i=0;i<r.members.length;i++){
          const m=r.members[i];
          if(!r.living(m))continue;
          X[n]=m.x;Y[n]=m.y;RAD[n]=r.radius;REG[n]=ri;MEM[n]=i;SIDE[n]=r.sideKey;
          // riders breaking in, and cavalry breaking off a melee, push through the men on foot
          const brk=r.breaking||r.disengaging&&r.unitClass==='cavalry';
          FLAG[n]=(brk?F_BRK:0)|(r.unitClass==='cavalry'?F_CAV:0)|(m.knockT>0?F_DOWN:0);
          if(brk)anyBreaking=true;
          n++;
        }
      }
      flatN=n;
      hash.build(n,X,Y);
      stepPush(dt);   // moves the anchors of regiments shoving in contact (r.pdx, r.pdy this tick)
      for(let q=0;q<n;q++){
        const r=regiments[REG[q]],i=MEM[q],m=r.members[i],k=r.slotOf[i];
        PX[q]=0;PY[q]=0;HOLD[q]=0;
        // knocked down by a horse (BREAK): he lies where he fell until he gets up
        if(m.knockT>0){r.vx[i]=0;r.vy[i]=0;HOLD[q]=1;continue}
        if(m.routing||r.routed){fleeStep(r,i,dt,q);continue}
        if(m.formationHold||k<0){r.vx[i]=0;r.vy[i]=0;continue}
        // a man in melee holds his ground against his foe and moves only with the push of his
        // line (the same displacement as his regiment's anchor this tick); riders breaking in or
        // riding off do not
        // a swirling cavalry melee (BREAK.SWIRL_*): each rider circles his foe at a walk
        if(r.swirlT>0&&m.engaged&&!r.retreating&&!r.disengaging){
          let f=r.foe[i];if(!f||f.defeated)f=r.foe[i]=findFoe(q,m,r);
          if(f){
            const dir=(i&1)?1:-1,a=Math.atan2(m.y-f.y,m.x-f.x)+dir*BREAK.SWIRL_W*dt*3,R=Math.min(Math.max(r.reach,r.radius*2+.06),.95);   // (two horses side by side, inside the rules' 1 U contact)
            const tx=f.x+Math.cos(a)*R,ty=f.y+Math.sin(a)*R,dx=tx-m.x,dy=ty-m.y,d=len2(dx,dy),sp=Math.min(r.walk,d/dt);
            r.vx[i]=d>1e-6?dx/d*sp:0;r.vy[i]=d>1e-6?dy/d*sp:0;PX[q]=r.vx[i]*dt;PY[q]=r.vy[i]*dt;continue;
          }
        }
        if(m.engaged&&!r.retreating&&!r.breaking&&!r.disengaging){r.vx[i]=0;r.vy[i]=0;PX[q]=r.pdx;PY[q]=r.pdy;HOLD[q]=1;continue}
        r.slotWorld(k,tmp);
        // individual engagement: a man with a foe within reach of his slot (leash) closes in
        let fighting=false;
        if((r.charging||r.state==='engaged')&&!r.retreating&&!r.disengaging){
          if((tickCount+i)%5===0||!r.foe[i])r.foe[i]=findFoe(q,m,r);
          const f=r.foe[i];
          if(f&&!f.defeated&&!(f.stats&&f.stats.hp<=0)){
            const fx=f.x-m.x,fy=f.y-m.y,fd=len2(fx,fy)||1e-9;
            // while the charge still runs the men keep their slots (it hits as a formation, at
            // the charge speed); they close on single foes only once it has made contact
            if(!(r.charging&&r.phaseCount)&&len2(f.x-tmp.x,f.y-tmp.y)<=r.leash+r.engageR){tmp.x=f.x-fx/fd*r.reach;tmp.y=f.y-fy/fd*r.reach;fighting=true}
          }else r.foe[i]=null;
        }
        if(r.detourT[i]>0){r.detourT[i]-=dt;detourTarget(r,m,tmp)}
        const dx=tmp.x-m.x,dy=tmp.y-m.y,d=len2(dx,dy);
        let vx=0,vy=0;
        // running pace, or the charge speed while charging (topSpeed)
        const top=r.topSpeed()*r.wade[i];
        if(d>.02){
          // arrive: catch up faster than the anchor, never above that pace, no overshoot
          let sp=Math.min(top,fighting?top:r.v+d*1.4,d/dt);
          // broken into (BREAK): the men find their places again slowly
          if(r.disorderT>0&&!fighting&&!r.phaseCount)sp=Math.min(sp,r.walk*BREAK.DISORDER_PACE);
          vx=dx/d*sp;vy=dy/d*sp;
        }
        const acc=(top>r.run?Math.max(r.accel,r.chargeAccel):r.accel)*2*dt;
        r.vx[i]+=clamp(vx-r.vx[i],-acc,acc);r.vy[i]+=clamp(vy-r.vy[i],-acc,acc);
        const sp=len2(r.vx[i],r.vy[i]);
        if(sp>top){r.vx[i]*=top/sp;r.vy[i]*=top/sp}
        PX[q]=r.vx[i]*dt;PY[q]=r.vy[i]*dt;
      }
      if(anyBreaking)trample(n);
      // separation between all soldiers (friends and foes) — PROVENANCE #6
      const inv=1/hash.cell,start=hash.start,items=hash.items;
      for(let q=0;q<n;q++){
        if(HOLD[q]){NX[q]=X[q]+PX[q];NY[q]=Y[q]+PY[q];continue}   // in melee (or moved by a horse, or down): exactly that
        const xi=X[q]+PX[q],yi=Y[q]+PY[q],ri=RAD[q],fq=FLAG[q];
        const cx=Math.floor(X[q]*inv),cy=Math.floor(Y[q]*inv);
        let sxp=0,syp=0;
        for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){
          const c=hash.key(cx+ox,cy+oy);
          for(let e=start[c],end=start[c+1];e<end;e++){
            const j=items[e];if(j===q)continue;
            const fj=FLAG[j];if(fj&F_DOWN)continue;   // a man on the ground is ridden and stepped over
            let mm=ri+RAD[j],pass=false;
            if(SIDE[j]!==SIDE[q]&&(fq|fj)&F_BRK){
              // a horse breaking in and a man on foot: trample() has cleared the horse's lane
              if(!(fq&fj&F_CAV))continue;
              // two cavalry regiments riding through each other slip between the files
              // (a ride-down: the winners ride through the stopped losers the same way)
              mm*=BREAK.PASS_RADIUS;pass=true;
            }
            const dx=xi-(X[j]+PX[j]),dy=yi-(Y[j]+PY[j]),d2=dx*dx+dy*dy;
            if(d2>=mm*mm)continue;
            stats.separationPairs++;
            if(pass){
              // riding past each other: the two horses sidestep, never shove each other back
              const rq=regiments[REG[q]];if(rq._th!==rq.h)rq.trig();
              const l=dx*-rq._s+dy*rq._c,k=(mm-Math.sqrt(d2))*.5*(l>0?1:l<0?-1:(q&1?1:-1));
              sxp+=-rq._s*k;syp+=rq._c*k;continue;
            }
            if(d2<1e-10){sxp+=((q*7)%3-1)*.01;syp+=((q*13)%3-1)*.01;continue}
            const d=Math.sqrt(d2),push=(mm-d)/d*.5;
            sxp+=dx*push;syp+=dy*push;
          }
        }
        // the whole displacement (steering + separation) never exceeds running pace: no teleport
        const r=regiments[REG[q]],lim=r.topSpeed()*r.wade[MEM[q]]*dt;
        let tx=xi+sxp-X[q],ty=yi+syp-Y[q];const tl=len2(tx,ty);
        if(tl>lim){tx*=lim/tl;ty*=lim/tl}
        NX[q]=X[q]+tx;NY[q]=Y[q]+ty;
      }
      // commit with world collision (axis slide), facing and stuck detection
      for(let q=0;q<n;q++){
        const r=regiments[REG[q]],i=MEM[q],m=r.members[i];
        if(HOLD[q]){
          // pushed in melee: no facing change, no detour, the ground must be free
          if((PX[q]||PY[q])&&!blocked(NX[q],NY[q],r.radius)){m.x=NX[q];m.y=NY[q];movedAny=true}
          continue;
        }
        if(((m.engaged&&!r.retreating&&!r.breaking&&!r.disengaging&&!(r.swirlT>0))||m.formationHold)&&!m.routing)continue;
        const nx=NX[q],ny=NY[q],ox=m.x,oy=m.y;
        if(nx!==m.x||ny!==m.y){
          let hit=true;
          movedAny=true;
          if(!blocked(nx,ny,r.radius)){m.x=nx;m.y=ny;hit=false}
          else if(!blocked(nx,m.y,r.radius)){m.x=nx;r.vy[i]*=.5}
          else if(!blocked(m.x,ny,r.radius)){m.y=ny;r.vx[i]*=.5}
          else{r.vx[i]*=.3;r.vy[i]*=.3}
          // an obstacle between the man and his slot: follow the regiment's own path for a
          // while (slot temporarily unreachable) instead of pressing against the wall
          if(hit){stats.blockedMoves++;if(r.trailLen>1)r.detourT[i]=1.5}
        }
        const movedNow=len2(m.x-ox,m.y-oy);
        const sp=len2(r.vx[i],r.vy[i]);
        const want=sp>r.walk*.35?Math.atan2(r.vy[i],r.vx[i]):(m.routing?m.facing:r.h);
        const t=r.cls.turn*dt*2;
        m.facing=angDiff(0,m.facing+clamp(angDiff(m.facing,want),-t,t));
        const k=r.slotOf[i];
        if(k>=0&&!m.routing){
          r.slotWorld(k,tmp);const err=len2(tmp.x-m.x,tmp.y-m.y);
          if(err>Math.max(1.2,r.sx*2)&&movedNow<r.walk*dt*.1)r.stuckT[i]+=dt;else r.stuckT[i]=0;
        }
      }
    }
    // The lanes of the horses breaking in (BREAK): a man on foot a rider runs into this tick goes
    // down (KNOCK x side x the rider's speed over the charge speed; thrown THROW_U, on the ground
    // DOWN_S) or is shoved out of the lane; the rider loses some speed for each. Riding over a man
    // already down is a trample (once per rider). Damage is the rules' (events 'knock', 'trample').
    function trample(n){
      const inv=1/hash.cell,start=hash.start,items=hash.items;
      for(let q=0;q<n;q++){
        if(!(FLAG[q]&F_BRK))continue;
        const r=regiments[REG[q]],i=MEM[q],rider=r.members[i];
        let s=len2(r.vx[i],r.vy[i]),ux,uy;
        if(s>.3){ux=r.vx[i]/s;uy=r.vy[i]/s}else{if(r._th!==r.h)r.trig();ux=r._c;uy=r._s;s=r.v}
        const px=-uy,py=ux,rx=X[q]+PX[q],ry=Y[q]+PY[q];
        // breaking off (orderDisengage) the horses only shove their way out: nobody goes down
        const pKnock=r.breaking?BREAK.KNOCK[r.breakSide||'front']*r.trait('KNOCK')*clamp(s/Math.max(1e-6,r.chargeSpeed),0,1):0;
        const cx=Math.floor(rx*inv),cy=Math.floor(ry*inv);
        for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){
          const c=hash.key(cx+ox,cy+oy);
          for(let e=start[c],end=start[c+1];e<end;e++){
            const j=items[e];if(SIDE[j]===SIDE[q])continue;
            const dx=X[j]+PX[j]-rx,dy=Y[j]+PY[j]-ry,along=dx*ux+dy*uy,lat=dx*px+dy*py,reach=RAD[q]+RAD[j];
            const o=regiments[REG[j]],k=MEM[j],fm=o.members[k];
            if(FLAG[j]&F_CAV){
              // horses do not knock horses down; an enemy rider within lance reach is struck with the
              // lance as they pass (at most once a second each; the rules: event 'lance')
              if(r.breaking&&along>-RAD[q]&&along<reach+r.reach&&Math.abs(lat)<reach+.3&&clock-o.horseAt[k]>=BREAK.HORSE_GAP_S){
                o.horseAt[k]=clock;api.events.push({type:'lance',unit:fm,by:rider,id:r.id,target:o.id,tick:tickCount});
              }
              continue;
            }
            if(along<-RAD[q]*.5||along>reach||Math.abs(lat)>=reach)continue;   // not in this horse's way
            if(fm.knockT>0){
              if(r.breaking&&o.downBy[k]!==rider&&o.trampleN[k]<BREAK.TRAMPLES){o.downBy[k]=rider;o.trampleN[k]++;api.events.push({type:'trample',unit:fm,by:rider,id:r.id,target:o.id,tick:tickCount})}
              continue;
            }
            if(o.shovedTick[k]===tickCount)continue;   // already moved by a horse this tick
            o.shovedTick[k]=tickCount;HOLD[j]=1;
            if(o.disorderT<2)o.disorderT=2;
            const sgn=lat>0?1:lat<0?-1:((q+j)&1?1:-1),fresh=clock-o.horseAt[k]>=BREAK.HORSE_GAP_S;
            if(fresh)o.horseAt[k]=clock;
            if(fresh&&rng()<pKnock){
              fm.knockT=fm.knockDur=BREAK.DOWN_S[0]+rng()*(BREAK.DOWN_S[1]-BREAK.DOWN_S[0]);
              o.downBy[k]=rider;o.trampleN[k]=1;o.downAny=true;FLAG[j]|=F_DOWN;
              const t=BREAK.THROW_U;PX[j]+=(ux*.6+px*sgn*.8)*t;PY[j]+=(uy*.6+py*sgn*.8)*t;
              r.breakV*=1-(1-BREAK.KNOCK_SLOW)*r.trait('DRAG');
              api.events.push({type:'knock',unit:fm,by:rider,id:r.id,target:o.id,tick:tickCount});
            }else{
              const push=reach-Math.abs(lat)+.04;PX[j]+=px*sgn*push;PY[j]+=py*sgn*push;
              if(fresh&&r.breaking)r.breakV*=1-(1-BREAK.SHOVE_SLOW)*r.trait('DRAG');
            }
          }
        }
      }
    }
    function fleeStep(r,i,dt,q){
      const away=r.fleeDir??(r.h+Math.PI),acc=r.accel*2*dt;
      r.vx[i]+=clamp(Math.cos(away)*r.run-r.vx[i],-acc,acc);r.vy[i]+=clamp(Math.sin(away)*r.run-r.vy[i],-acc,acc);
      PX[q]=r.vx[i]*dt;PY[q]=r.vy[i]*dt;
    }

    // ---- morale & combat state (M3) ------------------------------------------------
    // Regiment morale (MORALE): one value per regiment, owned here. It reads only the men's health
    // (stats.hp / maxHp, combat, armour) to see the regiment's wounds and dead; it never reads or
    // writes their personal morale (brain) or their routing flag.
    const moraleCap=r=>clamp(1-MORALE.LOSS_CAP*(r.men0>0?1-r.livingCount/r.men0:0),0,1);
    function stepMorale(r,dt){
      let c=0,hp=0,pool=0,q=0,qn=0;
      for(let i=0;i<r.members.length;i++){
        const m=r.members[i],st=m.stats;
        if(st&&!m.detached)pool+=Number.isFinite(st.maxHp)?st.maxHp:Math.max(0,st.hp||0);
        if(!r.living(m))continue;c++;
        if(st){hp+=Math.max(0,st.hp||0);if(Number.isFinite(st.combat)){q+=st.combat+(st.armor||0);qn++}}
      }
      r.livingCount=c;r.quality=qn?q/qn/3:1;   // infantry (combat 2 + armour 1) = 1
      r.hpShare=pool>0?hp/pool:c?1:0;
      if(r.hpLast==null){r.hpLast=hp;r.aliveLast=c}
      const lostHp=Math.max(0,r.hpLast-hp),dead=Math.max(0,r.aliveLast-c);
      r.hpLast=hp;r.aliveLast=c;
      r.lossEMA=r.lossEMA*Math.exp(-dt/PUSH.LOSS_TAU)+lostHp;   // recent losses, for the push
      if(r.routed)return;
      let d=0;
      if(pool>0)d+=MORALE.HP_DRAIN*lostHp/pool;
      if(r.men0>0)d+=MORALE.DEATH_DRAIN*dead/r.men0;
      if(r.pushBal<0)d+=MORALE.PUSH_DRAIN*-r.pushBal*dt;
      d*=r.trait('WEAR');
      d+=MORALE.FLANK_DRAIN*r.flankShare*r.trait('FLANK')*dt;
      const fl=fatigueLevel(r);
      if(fl>=2&&r.engagedCount)d+=FATIGUE.EXHAUSTED_MORALE*FATIGUE.PACE*(fl===3?1:FATIGUE.SPENT_MORALE)*dt;   // spent / exhausted in combat
      r.morale=clamp(r.morale-d,0,1);
      if(!d&&!r.engagedCount){const cap=moraleCap(r);if(r.morale<cap)r.morale=Math.min(cap,r.morale+MORALE.RECOVER*(fl>=1?FATIGUE.WEARY_RECOVER:1)*dt)}
    }
    // FATIGUE (Coffee Battles Resources.update), every 5 ticks with the morale.
    function stepEnergy(r,dt){
      if(r.routed||!(dt>0))return;
      const cls=r.unitClass,V=FATIGUE.HP[cls]*clamp(r.hpShare,0,1);dt*=FATIGUE.PACE;
      if(r.engagedCount){
        const share=Math.min(1,r.engagedCount/Math.max(1,r.slots.frontage));
        r.energy=Math.max(0,r.energy-FATIGUE.FRONT_U[cls]*share*(r.chargeT>0&&r.chargeHit.size?FATIGUE.CHARGE_RATE:1)*dt);
        return;
      }
      const moving=r.v>.05||Math.abs(r.omega)>.02;
      if(moving){
        const M=(r.charging&&!r.walkCharge)||r.breaking?FATIGUE.CHARGE_MULT[cls]*FATIGUE.CHARGE_FACTOR[cls]:(r.runOrder?r.run/r.walk:1)*FATIGUE.MOVE_FACTOR[cls];
        r.energy=Math.max(0,r.energy-V/FATIGUE.MOVE_DIV*M*dt);
        if(!(r.energy>0)){
          // out of breath: it stops where it is
          r.energy=0;r.clearPhases();r.pathLen=0;r.v=0;r.omega=0;r.charging=null;r.breaking=false;r.breakT=0;r.disengaging=false;r.retreating=false;
          r.state='halting';api.events.push({type:'exhausted',id:r.id,tick:tickCount});
        }
      }else r.energy=Math.min(FATIGUE.MAX,r.energy+V/FATIGUE.REST_DIV*dt);
    }
    // An outside blow to a regiment's morale (the battle AI: an allied regiment routing nearby).
    function shakeMorale(id,amount){
      const r=get(id);if(!r||!(amount>0))return r?r.morale:null;
      r.morale=clamp(r.morale-amount,0,1);return r.morale;
    }
    function nearestEnemy(r){
      let best=null,bd=Infinity;
      for(const o of regiments){if(o.side===r.side||o.alive===0||o.routed)continue;const d=len2(o.centreX()-r.centreX(),o.centreY()-r.centreY());if(d<bd){bd=d;best=o}}
      if(world.nearestThreat){const t=world.nearestThreat(r.centreX(),r.centreY(),r.side);if(t&&(!best||len2(t.x-r.centreX(),t.y-r.centreY())<bd))return{centreX:()=>t.x,centreY:()=>t.y}}
      return best;
    }
    function stepCombatState(r,dt){
      r.routT+=r.routed?dt:0;r.mAcc+=dt;
      if((tickCount+r.serialOffset)%5!==0)return;
      let engaged=0;for(let i=0;i<r.members.length;i++){const m=r.members[i];if(r.living(m)&&m.engaged)engaged++}
      r.engagedCount=engaged;
      stepMorale(r,r.mAcc);stepEnergy(r,r.mAcc);r.mAcc=0;
      // the regiment routs as one when its morale breaks (its men never rout alone)
      if(!r.routed&&r.livingCount>0&&r.morale<=MORALE.ROUT){startRout(r,'morale');return}
      if(r.routed){
        const foe=nearestEnemy(r),far=!foe||len2(foe.centreX()-meanX(r),foe.centreY()-meanY(r))>(world.rallyDistance||18);
        // world.canRally (optional): the battle AI vetoes a rally while the regiment is pursued
        if(far&&r.routT>(world.rallyDelay||8)&&(!world.canRally||world.canRally(r)))rally(r);
        return;
      }
      if(engaged&&!r.phaseCount&&!r.retreating)r.state='engaged';
    }
    // Regiment rout: the whole regiment flees (fleeStep) away from the nearest enemy. Started by
    // the men (half of them routing in the rules) or by the battle AI (regiment morale, `rout`
    // API). Only the regiment's own state changes: the men's brain/routing stay the rules'.
    function startRout(r,cause){
      if(r.routed||!r.alive)return false;
      // world.canRout (optional): the general vetoes a morale rout of the keep garrison in a
      // siege (it holds to the end); a rout ordered as a withdraw is not vetoed
      if((cause==='morale'||cause==='panic')&&world.canRout&&!world.canRout(r))return false;
      r.routed=true;r.routT=0;r.state='routing';r.clearPhases();r.pathLen=0;r.charging=null;r.retreating=false;r.breaking=false;r.breakT=0;r.disengaging=false;
      const foe=nearestEnemy(r);
      r.fleeDir=foe?Math.atan2(r.centreY()-foe.centreY(),r.centreX()-foe.centreX()):r.h+Math.PI;
      api.events.push({type:'rout',id:r.id,tick:tickCount,cause});
      return true;
    }
    function meanX(r){let s=0,c=0;for(const m of r.members)if(r.living(m)){s+=m.x;c++}return c?s/c:r.ax}
    function meanY(r){let s=0,c=0;for(const m of r.members)if(r.living(m)){s+=m.y;c++}return c?s/c:r.ay}
    function rally(r){
      const cx=meanX(r),cy=meanY(r);
      // the regiment's own morale comes back to RALLY; the men's stats are not touched
      let c=0;for(const m of r.members)if(r.living(m))c++;
      if(!c)return false;
      r.morale=MORALE.RALLY;
      r.routed=false;r.routT=0;r.state='rallying';
      r.h=angDiff(0,(r.fleeDir??r.h)+Math.PI);r.fleeDir=null;
      buildSlots(r.type,c,r.squeeze||r.requestedFrontage,r.sx,r.sy,r.slots);
      r.ax=cx+Math.cos(r.h)*r.slots.depth/2;r.ay=cy+Math.sin(r.h)*r.slots.depth/2;
      r.rebuild(r.alive<=HUNGARIAN_MAX);r.ralliedAt=tickCount;
      for(let i=0;i<r.members.length;i++){r.vx[i]=0;r.vy[i]=0}
      api.events.push({type:'rally',id:r.id,tick:tickCount});
      return true;
    }

    // ---- tick ----------------------------------------------------------------------
    function tick(dt){
      if(!(dt>0))return;
      dt=Math.min(dt,.25);dtNow=dt;tickCount++;clock+=dt;
      api.events.length=0;
      ensureFlat();
      movedAny=false;
      for(let ri=0;ri<regiments.length;ri++){
        const r=regiments[ri];
        // the second after a charge impact (CHARGE.WINDOW_S), in combat time
        if(r.chargeT>0){r.chargeT-=dt;if(r.chargeT<=0){r.chargeT=0;r.chargeHit.clear()}}
        if(r.suppressT>0)r.suppressT=Math.max(0,r.suppressT-dt);
        if(r.disorderT>0)r.disorderT=Math.max(0,r.disorderT-dt);
        if(r.swirlT>0)r.swirlT=Math.max(0,r.swirlT-dt);
        // men knocked down by a horse get up when their time is over (BREAK.DOWN_S)
        if(r.downAny){
          let any=false;
          for(let i=0;i<r.members.length;i++){const m=r.members[i];if(!(m.knockT>0))continue;m.knockT=Math.max(0,m.knockT-dt);if(m.knockT>0)any=true;else{m.knockDur=0;r.downBy[i]=null}}
          r.downAny=any;
        }
        stepCombatState(r,dt);stepCharge(r);stepRegiment(r,dt);
      }
      stepMembers(dt);
      for(let ri=0;ri<regiments.length;ri++){const r=regiments[ri];
        const moved=len2(r.ax-r.lastAx,r.ay-r.lastAy);
        const marching=r.phaseCount>0&&r.phase().kind===PHASE_MARCH;
        if(marching&&moved<1e-4)r.noProgressT+=dt;else r.noProgressT=0;
        r.lastAx=r.ax;r.lastAy=r.ay;
      }
      return movedAny;
    }

    // ---- metrics -------------------------------------------------------------------
    function metrics(id){
      const list=id?[get(id)].filter(Boolean):regiments;
      let errSum=0,errMax=0,c=0,stuck=0;
      for(const r of list)for(let i=0;i<r.members.length;i++){
        const m=r.members[i],k=r.slotOf[i];if(!r.living(m)||k<0||m.routing||m.engaged||m.knockT>0)continue;
        r.slotWorld(k,tmp);const e=len2(tmp.x-m.x,tmp.y-m.y);errSum+=e;if(e>errMax)errMax=e;c++;
        if(r.stuckT[i]>2)stuck++;
      }
      return{slotErrorMean:c?errSum/c:0,slotErrorMax:errMax,members:c,stuck,overlaps:overlaps(list),
        deadlocked:list.filter(r=>r.noProgressT>5).map(r=>r.id)};
    }
    // Pairs of soldiers closer than 70% of the sum of their radii (they may brush, not stack).
    function overlaps(list){
      let n=0;
      for(let a=0;a<list.length;a++)for(let b=a;b<list.length;b++){
        const A=list[a],B=list[b],mm=(A.radius+B.radius)*.7,m2=mm*mm;
        for(let i=0;i<A.members.length;i++){
          const p=A.members[i];if(!A.living(p))continue;
          for(let j=a===b?i+1:0;j<B.members.length;j++){
            const q=B.members[j];if(!B.living(q))continue;
            const dx=p.x-q.x,dy=p.y-q.y;if(dx*dx+dy*dy<m2)n++;
          }
        }
      }
      return n;
    }
    // Footprint/slot preview for the input layer (allocates: call on input, not per tick).
    function preview(id,target,o={}){
      const r=get(id);if(!r)return null;
      const h=Number.isFinite(o.heading)?o.heading:r.h,n=r.alive;
      const t=slotTable(n);buildSlots(o.formation||r.type,n,o.frontage||r.requestedFrontage,r.sx,r.sy,t);
      const c=Math.cos(h),s=Math.sin(h),slots=[];
      for(let k=0;k<n;k++){const l=t.lat[k],b=t.back[k];slots.push({x:target.x-s*l-c*b,y:target.y+c*l-s*b})}
      const corners=[[t.minLat-r.radius,-r.radius],[t.maxLat+r.radius,-r.radius],[t.maxLat+r.radius,t.depth+r.radius],[t.minLat-r.radius,t.depth+r.radius]]
        .map(([l,b])=>({x:target.x-s*l-c*b,y:target.y+c*l-s*b}));
      const blockedSlots=slots.filter(p=>blocked(p.x,p.y,r.radius)).length;
      return{slots,corners,frontage:t.frontage,ranks:t.ranks,width:t.width,depth:t.depth,heading:h,blockedSlots};
    }
    // Drag a front line from a to b (Total War drag): the regiment faces the right-hand
    // normal of the drag (drag left->right on screen faces up), frontage = length/spacing.
    function frontFromDrag(id,a,b){
      const r=get(id);if(!r)return null;
      const len=len2(b.x-a.x,b.y-a.y),frontage=clamp(Math.round(len/r.sx)+1,1,Math.max(1,r.alive));
      const h=angDiff(0,Math.atan2(b.y-a.y,b.x-a.x)-Math.PI/2);
      return{x:(a.x+b.x)/2,y:(a.y+b.y)/2,heading:h,frontage};
    }
    function orderDrag(id,a,b,o={}){
      const f=frontFromDrag(id,a,b);if(!f)return{ok:false};
      return orderMove(id,{x:f.x,y:f.y},{...o,heading:f.heading,frontage:f.frontage});
    }
    // Deploy several regiments along a drawn polyline, in order, each on its own stretch.
    function deployAlongLine(ids,points,o={}){
      const list=ids.map(get).filter(Boolean);if(!list.length||!points||points.length<2)return[];
      const seg=[];let total=0;
      for(let i=1;i<points.length;i++){const l=len2(points[i].x-points[i-1].x,points[i].y-points[i-1].y);seg.push(l);total+=l}
      const widths=list.map(r=>r.slots.width+r.sx),sum=widths.reduce((a,b)=>a+b,0);
      const scale=total>=sum?1:total/sum,gap=total>=sum?(total-sum)/Math.max(1,list.length-1):0;
      const at=dist=>{let d=dist;for(let i=0;i<seg.length;i++){if(d<=seg[i]||i===seg.length-1){const k=seg[i]?Math.min(1,d/seg[i]):0,a=points[i],b=points[i+1];return{x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,h:Math.atan2(b.y-a.y,b.x-a.x)}}d-=seg[i]}return null};
      let cursor=0;const out=[];
      list.forEach((r,ix)=>{
        const w=widths[ix]*scale,mid=at(cursor+w/2);
        const frontage=clamp(Math.round(w/r.sx),1,r.alive);
        out.push({id:r.id,...orderMove(r.id,{x:mid.x,y:mid.y},{...o,heading:angDiff(0,mid.h-Math.PI/2),frontage})});
        cursor+=w+gap;
      });
      return out;
    }
    function slotOfMember(member,out={x:0,y:0}){
      const r=get(member.regimentId);if(!r)return null;
      const i=r.members.indexOf(member),k=i>=0?r.slotOf[i]:-1;
      return k>=0?r.slotWorld(k,out):null;
    }

    const api={
      world,rng,regiments,stats,events:[],
      addRegiment,removeRegiment,get,
      orderMove,orderFace,orderWheel,orderHalt,orderGroup,orderDrag,orderCharge,orderRetreat,orderStop,orderRide,orderDisengage,setFormation,setFrontage,
      frontFromDrag,deployAlongLine,preview,slotOfMember,
      tick,metrics,rally:id=>{const r=get(id);return!!r&&r.routed&&rally(r)},rout:(id,cause)=>{const r=get(id);return!!r&&startRout(r,cause||'order')},
      shakeMorale,detach,knockDown,
      get tickCount(){return tickCount},
      owns:u=>!!u&&u.regimentId!=null&&byId.has(u.regimentId),
      state:id=>{const r=get(id);return r?{id:r.id,state:r.state,x:r.ax,y:r.ay,heading:r.h,frontage:r.slots.frontage,ranks:r.slots.ranks,
        width:r.slots.width,depth:r.slots.depth,alive:r.alive,type:r.type,squeeze:r.squeeze,unreachable:r.unreachable,routed:r.routed,
        morale:r.morale,energy:r.energy,fatigue:['fresh','tired','spent','exhausted'][fatigueLevel(r)],pressure:r.pushBal,push:r.pushSpeed,flank:r.flankShare,suppressed:r.suppressT>0,chargeWindow:r.chargeT,
        breaking:r.breaking,disorder:r.disorderT,brace:r.brace,disengaging:r.disengaging,levy:r.levy,unhorsed:r.unhorsed,swirl:r.swirlT,down:r.members.reduce((c,m)=>c+(m.knockT>0&&r.living(m)?1:0),0),lag:r.lag,speed:r.v,engaged:r.engagedCount,losses:r.losses||0,frontageChanges:r.frontageChanges,
        deadlockBreaks:r.deadlockBreaks,phases:r.phaseCount}:null}
    };
    return api;
  }

  const ConquerFormation={createEngine,buildSlots,slotTable,defaultFrontage,hungarian,makeRng,angDiff,CLASSES,PRESETS,TYPES,FORM,MORALE,PUSH,CHARGE,BREAK,FATIGUE,HUNGARIAN_MAX,version:1};
  if(typeof module!=='undefined'&&module.exports)module.exports=ConquerFormation;
  if(root){root.ConquerFormation=ConquerFormation;if(root.window&&root.window!==root)root.window.ConquerFormation=ConquerFormation}
})(typeof globalThis!=='undefined'?globalThis:this);
