'use strict';
// Residential archetypes L1–L4 × D1–D3: only the 8 approved combinations exist (27/11/2026).
const assert=require('assert');
const A=require('../src/settlement-house-archetypes.js');
const expected=['L1D1','L1D2','L1D3','L2D2','L2D3','L3D2','L3D3','L4D1'];
assert.deepStrictEqual(A.list().sort(),expected.sort(),'archetype list');
for(const k of ['L2D1','L3D1','L4D2','L4D3'])assert.ok(!A.exists(+k[1],+k[3]),k+' must not exist');
for(const k of expected){
  const a=A.ARCHETYPES[k];
  assert.strictEqual(A.key(a.tier,a.density),k);
  assert.ok(a.label&&a.residents>0&&a.bodies.length,k+' data');
  for(const b of a.bodies){
    assert.ok(b.floors.length&&b.floors.every(h=>h>0),k+' floors');
    assert.ok(b.round?b.r>0:b.w>0&&b.d>0,k+' footprint');
    assert.ok(['thatch','tile','slate','pyramid','cone'].includes(b.roof),k+' roof');
  }
  assert.ok(a.bodies.some(b=>b.door),k+' has a street door');
}
// Denser lots house more people within a tier.
for(const t of A.TIERS){
  const r=A.DENSITIES.filter(d=>A.exists(t,d)).map(d=>A.get(t,d).residents);
  for(let i=1;i<r.length;i++)assert.ok(r[i]>r[i-1],'L'+t+' residents grow with density');
}
// Missing combinations fall back to the nearest density of the same tier.
assert.strictEqual(A.resolve(2,1),A.ARCHETYPES.L2D2);
assert.strictEqual(A.resolve(3,1),A.ARCHETYPES.L3D2);
assert.strictEqual(A.resolve(4,3),A.ARCHETYPES.L4D1);
assert.strictEqual(A.resolve(9,1),null);
console.log('house-archetypes-regression PASS (8 archetypes, 4 excluded)');
