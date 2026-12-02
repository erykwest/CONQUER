'use strict';
const fs=require('node:fs'),path=require('node:path');
exports.verify=async function(page,out,save,pause){
 const initial=await page.evaluate(()=>({state:ConquerCombat.serialize(),gore:ConquerGore.snapshot(),view:{...State.view}}));
 const zoom=[];
 for(const scale of [.18,.29,.30,.37,.379,.38,.381,.39,.5,.75,1,1.65,2.4,3]){
  const record=await page.evaluate(scale=>{
   State.view.scale=scale;const r=wrap.getBoundingClientRect();for(let i=0;i<2;i++){const p=w2s({x:100,y:100},0);State.view.x+=r.width/2-p.x;State.view.y+=r.height/2-p.y}draw();
   const figures=ConquerWorld3D.frameFigures(),all=State.combat.units.concat(State.combat.enemy);
   return {scale,tier:ConquerLOD.militaryTier(),live:all.filter(u=>!u.defeated&&u.stats.hp>0).length,
    ids:figures.map(f=>f.id).sort(),keys:figures.map(f=>f.key),colliders:ConquerWorld3D.colliders().length,
    gore:Object.fromEntries(Object.entries(ConquerGore.snapshot()).map(([k,v])=>[k,v.length])),worldFailed:ConquerWorld3D.status().failed};
  },scale);zoom.push(record);
  if([.37,.38,.39,1.65,3].includes(scale))await page.screenshot({path:path.join(out,'zoom-'+scale+'.png')});
 }
 save('zoom',zoom);
 save('zoom-invariance',await page.evaluate(before=>{
  const clean=o=>JSON.stringify(o,(k,v)=>k.startsWith('_')?undefined:v);
  return {stateUnchanged:JSON.stringify(before.state)===JSON.stringify(ConquerCombat.serialize()),
   goreRawUnchanged:JSON.stringify(before.gore)===JSON.stringify(ConquerGore.snapshot()),
   goreSemanticUnchanged:clean(before.gore)===clean(ConquerGore.snapshot()),
   note:'_head is a screen-space head position cached by the corpse painter'};
 },initial));
 save('controlled-attack-timing',await page.evaluate(()=>{
  const rules=ConquerCombatRules,anim=ConquerCombatAnim,originalStrike=anim.strike;
  const melee=[],arrows=[];let step=0;
  rules.reset();anim.strike=function(u,v,delay){melee.push({step,id:u.id,target:v.id,delay});return originalStrike.apply(this,arguments)};
  try{
   const own=[],foes=[];
   for(let i=0;i<100;i++){const a={id:'isolated-D-'+i,kind:'infantry',x:30+(i%10)*3,y:30+Math.floor(i/10)*3,pair:i};
    const b={id:'isolated-A-'+i,kind:'infantry',x:a.x+.6,y:a.y,pair:i};rules.ensure(a,'infantry');rules.ensure(b,'infantry');own.push(a);foes.push(b)}
   for(step=1;step<=10;step++){anim.setClock(step*.1);rules.update(.1,own,foes,[],()=>true,(a,b)=>a.pair===b.pair)}
   rules.reset();
   const target={id:'ranged-target',kind:'knight',x:95,y:100};rules.ensure(target,'knight');
   // Keep the target alive by restoring its original health after each independent step.
   // Only the shooter clocks and onLoose timing are under test here.
   const owners=Array.from({length:70},(_,i)=>({id:'archer-'+i,kind:'archer',x:90,y:100+i*.001}));
   owners.forEach(u=>rules.ensure(u,'archer'));
   const shooters=owners.map(owner=>({id:owner.id,owner,x:owner.x,y:owner.y,h:0,clock:0,terrainAt:()=>0,
    onLoose:()=>arrows.push({step,id:owner.id})}));
   for(step=1;step<=21;step++){target.stats.hp=20;target.defeated=false;target.routing=false;
    anim.setClock(step*.1);rules.update(.1,owners,[target],shooters,()=>true,()=>false)}
   return {melee,arrows,scope:'Controlled public-rules fixtures, separate from benchmark; ranged target HP restored per step to isolate cooldown clocks'};
  }finally{anim.strike=originalStrike;anim.setClock(null);rules.reset()}
 }));
 // Dedicated real-API animation/gore checks, after the measured battle, with disposable entities.
 const fixtures=await page.evaluate(()=>{
  const rows=[];const anim=ConquerCombatAnim,gore=ConquerGore;gore.reset();
  for(const [label,kind] of [['fanti_leva','infantry'],['fanti','infantry'],['arcieri_leva','archer'],['arcieri','archer'],['armigeri','infantry'],['cavalieri','knight']]){
   const original=bench.config.initial.find(u=>u.group===label&&!u.standardBearer),look=original.appearance;
   const u={id:'QA-'+label,kind,x:95,y:100,troopRole:original.troopRole,lookId:look.lookId,wardrobeColors:look.colors,wardrobeOutfit:look.outfit,manAtArmsKit:look.kit,equipment:look.equipment},foe={id:'QA-foe',kind:'knight',x:95.35,y:100};ConquerCombatRules.ensure(u,kind);ConquerCombatRules.ensure(foe,'knight');
   anim.setClock(100);anim.strike(u,foe,.1);
   const poses=[];for(const dt of [0,.08,.15,.25,.35,.55,.7]){anim.setClock(100+dt);poses.push({dt,...anim.pose(u)})}
   const before=gore.snapshot();gore.hit(u,'melee',foe,0);u.stats.hp=0;u.defeated=true;anim.setClock(101);anim.fall(u,0,foe);gore.died(u,0,foe,anim.TIMING);
   const falls=[];for(const dt of [0,.1,.38,.9,1.4,1.8,2.2]){anim.setClock(101+dt);falls.push({dt,...anim.pose(u)})}
   const after=gore.snapshot();rows.push({label,kind,poses,falls,newStains:after.stains.length-before.stains.length,
    corpse:after.corpses.at(-1),corpseCountDelta:after.corpses.length-before.corpses.length});
  }
  anim.setClock(null);return rows;
 });save('animation-gore-fixtures',fixtures);
 const frames=[];
 for(const [label,kind] of [['fanti_leva','infantry'],['fanti','infantry'],['arcieri_leva','archer'],['arcieri','archer'],['armigeri','infantry'],['cavalieri','knight']]){
  await page.evaluate(({label,kind})=>{
   ConquerGore.reset();ConquerFormationGame.reset();const original=bench.config.initial.find(u=>u.group===label&&!u.standardBearer),look=original.appearance;
   const u={id:'render-'+label,kind,x:100,y:100,benchmarkGroup:label,troopRole:original.troopRole,lookId:look.lookId,wardrobeColors:look.colors,wardrobeOutfit:look.outfit,manAtArmsKit:look.kit,equipment:look.equipment,engaged:true};
   ConquerCombatRules.ensure(u,kind);ConquerCombat.restore({version:2,units:[u],enemy:[],fog:false,zones:false,strokes:[],storms:[]});
   window.qaUnit=State.combat.units[0];window.qaFoe={id:'pose-foe',kind:'infantry',x:101,y:100};
   State.clock.speed=0;State.view.scale=3;const r=wrap.getBoundingClientRect();
   for(let i=0;i<2;i++){const p=w2s(qaUnit,0);State.view.x+=r.width/2-p.x;State.view.y+=r.height/2-p.y}
   ConquerCombatAnim.setClock(100);invalidateSceneCache();
  },{label,kind});
  for(const [name,time] of [['guard',100],['windup',100.08],['impact',100.25],['fall',101.2],['corpse',103.2]]){
   if(name==='windup')await page.evaluate(()=>{ConquerCombatAnim.setClock(100);ConquerCombatAnim.strike(qaUnit,qaFoe)});
   if(name==='fall')await page.evaluate(()=>{ConquerCombatAnim.setClock(101);qaUnit.defeated=true;qaUnit.stats.hp=0;ConquerCombatAnim.fall(qaUnit,0,qaFoe);ConquerGore.hit(qaUnit,'melee',qaFoe,0);ConquerGore.died(qaUnit,0,qaFoe,ConquerCombatAnim.TIMING)});
   if(name==='corpse')await pause(2100);
   const detail=await page.evaluate(time=>{ConquerCombatAnim.setClock(time);draw();const r=wrap.getBoundingClientRect(),p=w2s(qaUnit,.08);
    return {pose:ConquerCombatAnim.pose(qaUnit),corpse:ConquerGore.snapshot().corpses.at(-1),clip:{x:r.left+p.x-80,y:r.top+p.y-100,width:160,height:140}};
   },time);
   const file='animation-'+label+'-'+name+'.png';await page.screenshot({path:path.join(out,file),clip:detail.clip});
   frames.push({label,kind,name,file,...detail});
  }
 }
 await page.evaluate(()=>ConquerCombatAnim.setClock(null));save('animation-render-frames',frames);
 // The Asset Lab supplies the dedicated levy / man-at-arms artwork absent from battle spawning.
 const lab=await page.context().newPage();
 try{
  await lab.goto(new URL('/figures-lab.html',page.url()).href,{waitUntil:'networkidle',timeout:90000});
  await lab.waitForFunction(()=>window.ConquerAssetCatalog?.items?.length>150&&window.ConquerAssetAudit,null,{timeout:60000});
  const audit=await lab.evaluate(async()=>{
   const ids=['figure:spearman','figure:archer','figure:manAtArms','figure:knight','figure:knight2d',
    'figure:foot8:manAtArms','figure:civil8:levySpear','figure:civil8:levyBow',
    ...ConquerAssetCatalog.items.filter(x=>x.kind==='gore').map(x=>x.id)];
   const available=ids.filter(id=>ConquerAssetCatalog.items.some(x=>x.id===id)),missing=ids.filter(id=>!available.includes(id));
   const report=await ConquerAssetAudit.run({ids:available});
   return {available,missing,report};
  });save('lab-audit',audit);
  for(const [name,ids] of [['units',audit.available.filter(x=>!x.startsWith('gore:'))],['gore',audit.available.filter(x=>x.startsWith('gore:'))]]){
   const sheet=await lab.evaluate(async ids=>{const s=await ConquerAssetAudit.sheet({ids});return typeof s==='string'?s:s.dataUrl},ids);
   if(sheet?.startsWith('data:image/'))fs.writeFileSync(path.join(out,'lab-'+name+'.png'),Buffer.from(sheet.split(',')[1],'base64'));
  }
 }finally{await lab.close()}
 console.log('QA SAVED',JSON.stringify({zoom:zoom.length,fixtures:fixtures.length}));
};
