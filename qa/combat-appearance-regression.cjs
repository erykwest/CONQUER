'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {fixture}=require('./combat-render-regression.cjs');
const q=fixture(),flags=[],looks=[],bodies=[];
q.sandbox.drawHeraldStandard=(g,p,id,t,livery)=>flags.push({id,livery});
q.sandbox.levyOutfit=()=>({head:'levyHood',colors:{}});
q.sandbox.window.ConquerWardrobe={classPalette:k=>k==='peasant'?['brown','tan']:['blue','gray']};
q.sandbox.manAtArmsKit=()=>({helmet:'barbuta',weapon:'halberd'});
q.sandbox.drawVillagerFigureUnmasked=d=>looks.push(d);
q.sandbox.drawLevyFigureUnmasked=d=>looks.push(d);
vm.runInContext(fs.readFileSync(__dirname+'/../src/settlement-combat-appearance.js','utf8'),q.sandbox);
const A=q.sandbox.window.ConquerCombatAppearance;
const roles=['levySpear','infantry','levyArcher','archer','manAtArms','knight'];
function units(prefix){return roles.map((troopRole,i)=>({id:prefix+i,lookId:'same-'+i,troopRole,
 kind:troopRole==='knight'?'knight':troopRole.includes('Archer')||troopRole==='archer'?'archer':'infantry',
 x:10+i,y:10,standardBearer:troopRole==='infantry',equipment:{helmet:'barbuta',shield:'oval'},manAtArmsKit:{helmet:'barbuta',weapon:'halberd'}}))}
q.combat.units=units('D');q.combat.enemy=units('A').map(u=>({...u,faction:'dev_hostile'}));
q.renderer.renderOverlay();
for(const side of ['D','A'])assert.deepEqual(q.figures.filter(f=>f.id.startsWith(side)).map(f=>f.type).sort(),['levySpear','herald','levyArcher','archer','manAtArms'].sort());
assert.equal(q.mounted.length,2,'both armies keep their mounted knight');
assert.equal(flags.length,2,'standards draw for both sides, including hostiles');
assert.equal(new Set(flags.map(f=>f.id)).size,2);
const liv={main:'#123456',alt:'#abcdef'};
A.drawLevy({x:1,y:2},.08,'levySpear','D',liv,{lookId:'resident',colors:['brown','tan']},'NE',true);
A.drawLevy({x:1,y:2},.08,'levyArcher','A',liv,{lookId:'artisan',colors:['blue','gray']},'SW');
assert.equal(looks[0].kind,'peasant');assert.equal(looks[1].kind,'artisan');
assert.equal(looks[0].id,'resident');assert.equal(looks[0].view,'NE');
assert.equal(looks[1].outfit.heraldry.c1,liv.main);
q.sandbox.withProjectionGroundZ=(_z,fn)=>fn();
q.sandbox.drawSoldierFigureUnmasked=(_p,_z,type)=>bodies.push(type);
q.sandbox.drawManAtArmsUnmasked=(_p,_s,_id,_l,kit)=>{assert.equal(kit.helmet,'barbuta');assert.equal(kit.unarmed,true);bodies.push('manAtArms')};
vm.runInContext(fs.readFileSync(__dirname+'/../src/settlement-gore.js','utf8'),q.sandbox);
const G=q.sandbox.window.ConquerGore;
for(const u of q.combat.units)G.died(u,0,null,{FADE_FROM:0,GONE:0});
const corpses=G.snapshot().corpses;
assert.deepEqual(Array.from(corpses,c=>c.figure),['levySpear','pikeman','levyArcher','archer','manAtArms','knight']);
assert.equal(corpses[4].appearance.kit.weapon,'halberd');
for(const c of corpses){c.mut='none';c.showAt=-1e9;c.fadeIn=0}
G.draw();
assert.ok(bodies.includes('manAtArms')&&bodies.includes('knightUnarmed'),'persistent bodies preserve armiger and knight wardrobes');
assert.equal(A.typeOf({kind:'infantry'},'spearman'),'spearman','legacy saves without troopRole retain their figure');
console.log('PASS explicit troop wardrobes, both-side standards, mounted knights and persistent corpse identity');
