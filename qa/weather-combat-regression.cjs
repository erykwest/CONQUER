'use strict';
// Weather in battle (D-WEATHER-FX-261223): fog/rain/storm/snow shorten sight, rain/storm/snow/wind
// shorten the bow, a storm worsens aim, wet weather damps fire and wind fans it. Clear/sun change nothing.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..','src',f),'utf8');
const State={clock:{day:3},season:'summer',seed:11,weatherOverride:null};
const ctx=vm.createContext({window:{},Math,State,performance:{now:()=>0}});
vm.runInContext(read('settlement-weather.js'),ctx);
vm.runInContext(read('settlement-combat-rules.js'),ctx);
const R=ctx.window.ConquerCombatRules;
const at=k=>{State.weatherOverride=k;const c=ctx.weatherCombat();
  return{...c,wet:ctx.weatherGroundWet(),wind:ctx.weatherFireWind(),range:R.shooterRange({kind:'archer',h:0},{h:0})}};
const sun=at('sun');
assert.deepEqual([sun.sight,sun.range,sun.aim,sun.wet,sun.wind],[1,15,0,false,1]);
assert.equal(at('clear').range,15);
assert.ok(at('fog').sight<.5,'fog halves sight');
assert.equal(at('fog').range,15,'fog does not shorten the bow itself');
assert.ok(at('rain').range<15&&at('rain').wet);
assert.ok(at('storm').range<at('rain').range&&at('storm').aim<0);
assert.ok(at('snow').wet&&at('snow').sight<1);
assert.ok(at('wind').wind>1.5&&!at('wind').wet,'wind fans fire, does not wet it');
for(const k of ['sun','clear','wind','rain','storm','snow','fog']){const v=at(k);assert.ok(v.sight>=.4&&v.range>=10,'moderate: '+k)}
// The combat sight factor and fire spread read these helpers.
assert.match(read('settlement-combat.js'),/weatherCombat\(\)\.sight/);
assert.match(read('settlement-fire.js'),/weatherFireWind\(\)/);
console.log('weather-combat-regression: ok');
