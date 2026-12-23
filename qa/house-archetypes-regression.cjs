'use strict';
// Residential archetypes L1–L4 × D1–D3: only the 8 approved combinations exist (27/11/2026),
// each a set of rules applied to the lot's own procedural plan (09/12/2026).
const assert=require('assert');
const A=require('../src/settlement-house-archetypes.js');
const expected=['L1D1','L1D2','L1D3','L2D2','L2D3','L3D2','L3D3','L4D1'];
assert.deepStrictEqual(A.list().sort(),expected.sort(),'archetype list');
for(const k of ['L2D1','L3D1','L4D2','L4D3'])assert.ok(!A.exists(+k[1],+k[3]),k+' must not exist');
const height=a=>a.rules.floors.reduce((s,h)=>s+h,0);
for(const k of expected){
  const a=A.ARCHETYPES[k],r=a.rules;
  assert.strictEqual(A.key(a.tier,a.density),k);assert.strictEqual(A.byKey(k),a);assert.strictEqual(a.key,k);
  assert.ok(a.label&&a.residents>0&&r,k+' data');
  assert.ok(['daub','town','stoneTown','stone'].includes(r.style),k+' style');
  assert.ok(r.floors.length&&r.floors.every(h=>h>0),k+' floors');
  assert.ok(['thatch','tile'].includes(r.roof),k+' roof');
  assert.ok([0,'one','stepped'].includes(r.jetty),k+' jetty');
  assert.ok(!('bodies' in a),k+' is a rule set, not a fixed model');
}
// Density reads in the rules: D3 always stepped jetties, blind party walls and taller than D2/D1.
for(const t of A.TIERS)for(const d of A.DENSITIES){
  const a=A.get(t,d);if(!a)continue;
  if(d===3){assert.strictEqual(a.rules.jetty,'stepped');assert.deepStrictEqual(a.rules.party,['-x','+x']);}
  if(d===1)assert.ok(!a.rules.jetty&&!a.rules.party,'D1 L'+t+' free-standing');
}
for(const t of A.TIERS){
  const ds=A.DENSITIES.filter(d=>A.exists(t,d));
  for(let i=1;i<ds.length;i++){
    assert.ok(A.get(t,ds[i]).residents>A.get(t,ds[i-1]).residents,'L'+t+' residents grow with density');
    assert.ok(height(A.get(t,ds[i]))>=height(A.get(t,ds[i-1])),'L'+t+' height grows with density');
  }
}
// D1/D2 storeys keep the plan's wall height (collisions, occlusion and dormers stay exact).
const PLAN_H={1:.95,2:1.37,3:1.37,4:1.89};
for(const k of expected){const a=A.ARCHETYPES[k];if(a.density<3)assert.ok(Math.abs(height(a)-PLAN_H[a.tier])<.02,k+' keeps plan height')}
assert.strictEqual(A.resolve(2,1),A.ARCHETYPES.L2D2);
assert.strictEqual(A.resolve(3,1),A.ARCHETYPES.L3D2);
assert.strictEqual(A.resolve(4,3),A.ARCHETYPES.L4D1);
assert.strictEqual(A.resolve(9,1),null);assert.strictEqual(A.byKey('toString'),null);
console.log('house-archetypes-regression PASS (8 rule sets, 4 excluded)');
