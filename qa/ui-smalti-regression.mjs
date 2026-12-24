// UI-SMALTI: the frame behind ?ui=3 (D-UI-SMALTI-261224). Static contracts between smalti.js and the game.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { MERLONS, STANCE, FORMS, standard, icon } from '../src/ui/smalti-icons.js';
import { T } from '../src/ui/i18n-it.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const shell = read('src/ui/shell.js'), smalti = read('src/ui/smalti.js'), api = read('src/ui/game-api.js'), css = read('src/ui/smalti.css');
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok', name); };

test('opt-in: loaded only by ?ui=3, the other interfaces do not import it', () => {
  assert.match(shell, /\{ 2: '1', 3: '3' \}\[params\.get\('ui'\)\] \|\| '0'/);
  assert.doesNotMatch(shell, /^import .*smalti/m);
  assert.match(shell, /if \(smalti\) \{\s+const \{ createSmalti \} = await import\('\.\/smalti\.js/);
  assert.doesNotMatch(read('index.html'), /smalti/);
});
test('the wall has one battlement for each crenel style of the fief, flat first', () => {
  const styles = [...read('src/settlement-core.js').match(/CRENEL_STYLES\s*=\s*(?:Object\.freeze\()?\[([^\]]+)\]/)[1].matchAll(/'(\w+)'/g)].map(m => m[1]);
  assert.deepEqual(Object.keys(MERLONS), styles);
  assert.equal(styles[0], 'flat');
  assert.match(smalti, /MERLONS\[style\] \|\| MERLONS\.flat/);
});
test('orders are those of the regiment command bar', () => {
  const panel = read('src/combat-formation/formation-panel.js'), ids = block => [...panel.match(new RegExp('const ' + block + '=\\[([\\s\\S]*?)\\n  \\];'))[1].matchAll(/^\s+\['(\w+)'/gm)].map(m => m[1]);
  assert.deepEqual(STANCE.map(s => s[0]), ids('STANCE'));
  assert.deepEqual(FORMS.map(s => s[0]), ids('FORMS'));
});
test('every role has its standard, every picture its file, every text its string', () => {
  for (const role of Object.keys(T.smalti.roles)) assert.doesNotMatch(standard(role), /undefined/, role);
  for (const [, file] of smalti.match(/const PICTURES = \[([\s\S]*?)\n\];/)[1].matchAll(/, '([\w-]+)'\]/g)) assert.ok(existsSync(new URL('../src/assets/ui-smalti/' + file + '.webp', import.meta.url)), file);
  for (const [, key] of smalti.matchAll(/\bL\.(\w+)/g)) assert.ok(key in T.smalti, 'T.smalti.' + key);
  for (const [, name] of smalti.matchAll(/<\$\{Ic\} n="(\w+)"/g)) assert.match(icon(name), /<(path|circle)/, name);
});
test('the crest opens the menu, and there are four modes', () => {
  assert.match(smalti, /class="sm-gon"[^>]*onClick=\$\{openMenu\}/);
  assert.match(shell, /MODES = smalti \? \['build', 'manage', 'defend', 'army'\] : \['build', 'manage', 'defend'\]/);
  assert.deepEqual(Object.keys(T.smalti.modes), ['build', 'manage', 'defend', 'army']);
});
test('round towers are priced by radius, as the build buttons do', () => assert.match(api, /\[t\.shape === 'round' \? 'r' : 'size'\]: t\.size/));
test('structure descriptor: every choice() passes its options as a list', () => {
  // A stray third argument (#297) made describeStructure throw on every stone tower: no inspector in ?ui=2.
  const calls = [...read('src/settlement-structure-commands.js').matchAll(/\bchoice\('(\w+)','(\w+)',(.)/g)];
  assert.ok(calls.length > 15);
  for (const [, key, , next] of calls) assert.notEqual(next, "'", key);
});
test('text weight: no rule of the frame falls back under the #ui2 button reset', () => assert.doesNotMatch(css, /(^|\}|,)\.sm \./m));
console.log(n + ' UI-SMALTI checks passed');
