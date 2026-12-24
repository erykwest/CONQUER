// UI-SMALTI: the frame behind ?ui=3 (D-UI-SMALTI-261224). Static contracts between smalti.js and the game.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { MERLONS, STANCE, FORMS, standard, icon } from '../src/ui/smalti-icons.js';
import { T } from '../src/ui/i18n-it.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const shell = read('src/ui/shell.js'), smalti = read('src/ui/smalti.js'), api = read('src/ui/game-api.js'), css = read('src/ui/smalti.css');
const entry = read('src/ui/smalti-entry.js'), entryCss = read('src/ui/smalti-entry.css'), index = read('index.html');
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok', name); };

test('opt-in: loaded only by ?ui=3, the other interfaces do not import it', () => {
  assert.match(shell, /\{ 2: '1', 3: '3' \}\[params\.get\('ui'\)\] \|\| '0'/);
  assert.doesNotMatch(shell, /^import .*smalti/m);
  assert.match(shell, /if \(smalti\) \{[\s\S]{0,120}await Promise\.all\(\[import\('\.\/smalti\.js\?v=\w+'\), import\('\.\/smalti-entry\.js\?v=\w+'\)\]\)/);
  assert.doesNotMatch(index, /<(script|link)[^>]*smalti/);
  // The loading wall of index.html: only for ?ui=3, taken away by the shell, below the script-load alert.
  const cover = [...index.matchAll(/<script>([\s\S]*?)<\/script>/g)].find(m => m[1].includes("box.id = 'smBoot'"))[1];
  assert.match(cover, /!== '3'\) return; \} catch \{ return; \}/);
  assert.match(cover, /query\.get\('campaign'\)\) return;/);
  assert.match(shell, /window\.__CONQUER_BOOT_COVER__\?\.\(\);/);
  assert.ok(Number(cover.match(/z-index:(\d+)/)[1]) < 2147483647);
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
test('the build wall launches the commands of the catalogue, not the buttons of the classic menu', () => {
  assert.doesNotMatch(smalti, /cmd\.press\(|\.selector\b|entry\.press/);
  const names = shell.match(/import \{ ([^}]*) \} from '\.\/builder-catalog\.js/)[1].split(', ');
  for (const name of ['CATALOG', 'WELL_UPGRADES', 'activeEntry']) assert.ok(names.includes(name), name);   // handed to createSmalti
});
test('round towers are priced by radius, as the build buttons do', () => assert.match(api, /\[t\.shape === 'round' \? 'r' : 'size'\]: t\.size/));
test('structure descriptor: every choice() passes its options as a list', () => {
  // A stray third argument (#297) made describeStructure throw on every stone tower: no inspector in ?ui=2.
  const calls = [...read('src/settlement-structure-commands.js').matchAll(/\bchoice\('(\w+)','(\w+)',(.)/g)];
  assert.ok(calls.length > 15);
  for (const [, key, , next] of calls) assert.notEqual(next, "'", key);
});
test('text weight: no rule of the frame falls back under the #ui2 button reset', () => { assert.doesNotMatch(css, /(^|\}|,)\.sm \./m); assert.doesNotMatch(entryCss, /(^|\}|,)\.sm \./m); });
test('entry: every string, picture and battle it names exists', () => {
  for (const [, key] of entry.matchAll(/\bE\.(\w+)/g)) assert.ok(key in T.entry, 'T.entry.' + key);
  for (const name of ['titolo', 'villaggio', 'battaglia', 'terra-plains', 'terra-hills', 'terra-forest', 'terra-swamp']) assert.ok(existsSync(new URL('../src/assets/ui-smalti/' + name + '.webp', import.meta.url)), name);
  const campal = read('src/dev-campal-battle.js');
  for (const [, key, run] of entry.match(/const CLASHES = (.*);/)[1].matchAll(/\['(\w+)', '(\w+)'\]/g)) { assert.ok(T.entry.clashes[key], key); assert.match(campal, new RegExp('ConquerCampalBattle=\\{[\\s\\S]*\\b' + run + '\\b')); }
  const threats = read('src/settlement-threats.js').match(/const DIFFICULTY=[\s\S]*?\}\);/)[0];
  for (const k of Object.keys(T.entry.threat)) assert.match(threats, new RegExp('\\b' + k + ':\\{'));
});
test('one copy of each module: the same address wherever it is imported', () => {
  for (const file of ['smalti.js', 'i18n-it.js', 'smalti-icons.js']) assert.equal(new Set([shell, smalti, entry].flatMap(s => [...s.matchAll(new RegExp("'\\./" + file.replace('.', '\\.') + "[^']*'", 'g'))].map(m => m[0]))).size, 1, file);
});
test('messages of the founding are told in Italian', () => {
  const say = text => { for (const [re, f] of T.smalti.say) { const m = re.exec(text); if (m) return f(...m.slice(1)); } return text; };
  assert.equal(say('Rocca founded — connecting border main roads… · Piazzale 2×2U'), 'Rocca è fondato. Si aprono le strade verso il confine.');
  assert.equal(say('Rocca founded — 4/4 border main roads connected · 12 segments · Piazzale 2×2U'), 'Rocca è fondato: tutte le strade arrivano al confine.');
  assert.equal(say('Rocca founded — 3/4 border main roads connected · 9 segments · ⚠ 1 confini oltre i pendii'), 'Rocca è fondato: 3 strade su 4 arrivano al confine. Attenzione: 1 confini oltre i pendii');
});
test('the journal of a village is closed on the title and never written by a battle', () => {
  assert.match(shell, /function syncJournalStore\(\) \{\s+if \(typeof State === 'undefined' \|\| window\.__CONQUER_BATTLE__\) return;/);
  assert.match(shell, /const toTitle = [\s\S]*?saveJournal\(\); journalSeed = null;\s+window\.ConquerSaves\.leave\(\);/);
});
test('arms read from a save are checked before they become markup', () => {
  const arms = new Function('window', entry.match(/const arms = .*;/)[0] + 'return arms;')({ ConquerHeraldryShapes: { DEFAULT: { pattern: 'pale', c1: '#111111', c2: '#222222', symbol: 'lion', c3: '#333333', c4: '#444444' } } });
  assert.equal(arms({ c1: '"/><script>', c2: '#ABCDEF' }).c1, '#111111'); assert.equal(arms({ c2: '#ABCDEF' }).c2, '#ABCDEF'); assert.equal(arms(null).c4, '#444444');
});
console.log(n + ' UI-SMALTI checks passed');
