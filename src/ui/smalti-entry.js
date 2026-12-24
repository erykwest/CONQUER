// The entry of «Smalti» (?ui=3, D-UI-SMALTI-261224): title, kind of game, new village, saved games. It lies over the
// page before the frame of smalti.js. Saves and the start of a game belong to the game: ConquerSaves
// (settlement-app-persistence.js), layLand and beginGame (settlement-app-bootstrap.js).
//
// The page opens on the last game, already loaded and still, so «Continua» costs nothing. Whatever needs another
// game loads the page again on a clean State. Choosing a land uses State as a sketch (__CONQUER_ENTRY__ 'land'):
// from then on nothing is saved, and the way back to the loaded game is a reload too.
import { html, useState, useEffect, useRef } from '../vendor/htm-preact-3.1.1.js';
import { T } from './i18n-it.js?v=ui2-insp-2-wallpatrol2-alerts3-upg2-fieldworks1-wallmoat1-l2shop1-shopl3a-lotmerge1-ui3b-smoat1';
import { gonfalon, chargeSvg, useDress, useFit, raw } from './smalti.js?v=smalti2c1';
import { paintLand } from './smalti-land.js?v=land1';

const E = T.entry, HERE = new URL('.', import.meta.url), picture = name => new URL('../assets/ui-smalti/' + name + '.webp', HERE).href;
document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: HERE.href + 'smalti-entry.css?v=entry1' }));

// The arms offered here: a few plain ones; the «Stemma» page of the game has them all.
const PATTERNS = ['quarterly', 'perPale', 'perFess', 'perBend', 'pale', 'chevron', 'saltire', 'cross'];
const COLOURS = { rosso: '#b32628', azzurro: '#26559b', verde: '#2f6b40', nero: '#23262a', porpora: '#75305f' }, METALS = { oro: '#eac15b', argento: '#dde3e4' };
const CHARGES = ['lion', 'eagle', 'griffin', 'bear', 'deer', 'fleur', 'crown', 'owl'];
const LANDS = ['plains', 'hills', 'forest', 'swamp'], THREATS = ['easy', 'normal', 'hard'], SEED_MAX = 2147483647;
const newSeed = () => 1 + Math.floor(Math.random() * (SEED_MAX - 1));
// The arms of a saved game are drawn as markup: a colour that is not one falls back to the default.
const arms = h => { const d = window.ConquerHeraldryShapes.DEFAULT, o = { ...d, ...(h || {}) }; for (const k of ['c1', 'c2', 'c3', 'c4']) if (!/^#[0-9a-f]{6}$/i.test(o[k])) o[k] = d[k]; return o; };
const dateOf = day => { const c = calendarDateFromDay(day); return E.date(c.day, c.month, c.year); };
const saves = () => window.ConquerSaves;
// The veil of the combat fog is not drawn behind the title, nor where the first well is still to be placed.
window.__CONQUER_CLEAR_LAND__ = () => !!window.__CONQUER_ENTRY__ || !State.village?.founded;

// A State no game has used yet can become the new game as it is; any other needs a clean page.
let untouched = window.__CONQUER_ENTRY__ === 'land';
const reload = () => { window.__CONQUER_ENTRY__ = 'land'; location.reload(); };   // 'land': nothing may be saved on the way out

function openGame(id, enter) {
  if (window.__CONQUER_ENTRY__ !== 'title' || id !== saves().current()) { window.__CONQUER_ENTRY__ = 'land'; saves().play(id); return reload(); }
  saves().play(id); window.__CONQUER_ENTRY__ = null; State.daylightOverride = null; enter();
}
// False: this browser has no room for another game (tried with a whole save's weight before anything changes).
function createGame(game, enter) {
  try { localStorage.setItem('conquer.room', 'x'.repeat(400000)); localStorage.removeItem('conquer.room'); } catch { try { localStorage.removeItem('conquer.room'); } catch {} return false; }
  if (untouched) { if (!beginGame(game)) return false; untouched = false; enter(); return true; }
  if (!saves().play(game.id) || !saves().request(game)) return false;
  reload(); return true;
}

// ---------- pieces ----------
const Gon = ({ h, w }) => { const memo = useRef({}), key = w + JSON.stringify(h); if (memo.current.key !== key) memo.current = { key, svg: gonfalon(h) }; return html`<span class="en-gon" style=${'width:' + w + 'px'} aria-hidden="true" ...${raw(memo.current.svg)}></span>`; };
function Page({ title, h, back, home, children }) {
  return html`<div class="sm-bar"><h1>${title}</h1><button type="button" class="sm-txt en-back" onClick=${back}>${E.back}</button></div><div class="sm-val"></div>
    <button type="button" class="sm-gon" aria-label=${E.home} data-tip=${E.home} onClick=${home} ...${raw(gonfalon(h))}></button>${children}`;
}
const Swatch = ({ on, label, onClick, children }) => html`<button type="button" class=${on ? 'on' : ''} aria-pressed=${on} aria-label=${label} data-tip=${label} onClick=${onClick}>${children}</button>`;

// ---------- title ----------
function Title({ games, h, go, open }) {
  const last = games.find(g => !g.broken), menu = useRef(null), live = window.__CONQUER_ENTRY__ === 'title';
  useEffect(() => { menu.current?.querySelector('button')?.focus({ preventScroll: true }); }, []);
  const arrows = e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; const all = [...menu.current.querySelectorAll('button')], i = all.indexOf(document.activeElement); all[(i + d + all.length) % all.length].focus(); };
  return html`<main class=${'en-title' + (live ? ' live' : '')} style=${live ? null : `background-image:url(${picture('titolo')})`} onKeyDown=${arrows}>
    <div class="hd"><${Gon} h=${h} w=${150} /><h1>Conquer</h1></div>
    <nav class="en-menu sm-ink" ref=${menu} aria-label=${E.menu}>
      ${last && html`<button type="button" class="main" onClick=${() => open(last.id)}>${E.resume}<small>${last.name || E.noVillage}, ${dateOf(last.day)}</small></button>`}
      <button type="button" class=${last ? '' : 'main'} onClick=${() => go('type')}>${E.newGame}${!last && html`<small>${E.newGameSub}</small>`}</button>
      ${games.length > 0 && html`<button type="button" onClick=${() => go('saves')}>${E.saves}</button>`}
      <button type="button" onClick=${() => window.ConquerWikiHost?.open()}>${T.codex}</button>
      <button type="button" onClick=${() => { if (last) saves().play(last.id); location.search = '?ui=1'; }}>${T.smalti.classic}</button></nav>
    <p class="ver">${E.version}</p></main>`;
}

// ---------- the kind of game: only what can be played today ----------
const Type = ({ h, go }) => html`<${Page} title=${E.newGame} h=${h} back=${() => go('title')} home=${() => go('title')}><div class="en-stds sm-ink">
  ${[['village', 'new', 'villaggio'], ['battle', 'battle', 'battaglia']].map(([k, to, pic]) => html`<button type="button" onClick=${() => go(to)}><span class="pic" style=${`background-image:url(${picture(pic)})`}></span><h2>${E.types[k][0]}</h2><p>${E.types[k][1]}</p><small>${E.types[k][2]}</small></button>`)}</div></${Page}>`;

// ---------- a new village: arms, land, threats ----------
function NewVillage({ draft, setDraft, go, enter }) {
  const { h, seed, biome, difficulty } = draft, set = x => setDraft({ ...draft, ...x }), [text, setText] = useState(String(seed)), [busy, setBusy] = useState(true), [full, setFull] = useState(false), canvas = useRef(null);
  const typed = Number(text), valid = /^\d+$/.test(text.trim()) && typed > 0 && typed <= SEED_MAX;
  useEffect(() => { if (String(seed) !== text.trim()) setText(String(seed)); }, [seed]);
  useEffect(() => { if (!valid || typed === seed) return; const t = setTimeout(() => set({ seed: typed }), 450); return () => clearTimeout(t); }, [text]);
  // The land is the game's own: State becomes the land being chosen, and nothing is saved from here on.
  useEffect(() => {
    let live = true; setBusy(true);
    const t = setTimeout(async () => {
      window.__CONQUER_ENTRY__ = 'land'; layLand(draft); ensureStaticLandscape();
      const done = await paintLand(canvas.current, Math.round(canvas.current.clientWidth * Math.min(devicePixelRatio || 1, 1.5)));
      if (live && done) setBusy(false);
    }, 40);
    return () => { live = false; clearTimeout(t); };
  }, [seed, biome]);
  const sq = c => html`<i style=${'background:' + c}></i>`, field = window.ConquerHeraldryShapes.PATTERNS;
  return html`<${Page} title=${E.newVillage} h=${h} back=${() => go('type')} home=${() => go('title')}>
    <section class="en-arms"><h2>${E.arms}</h2>
      <fieldset><legend>${E.pattern}</legend><div>${PATTERNS.map(k => html`<${Swatch} on=${h.pattern === k} label=${E.patterns[k]} onClick=${() => set({ h: { ...h, pattern: k } })}><svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill=${h.c2} /><path d=${field[k]} fill=${h.c1} /></svg></${Swatch}>`)}</div></fieldset>
      <div class="two"><fieldset><legend>${E.colour}</legend><div>${Object.entries(COLOURS).map(([k, c]) => html`<${Swatch} on=${h.c1 === c} label=${E.tinctures[k]} onClick=${() => set({ h: { ...h, c1: c } })}>${sq(c)}</${Swatch}>`)}</div></fieldset>
        <fieldset><legend>${E.metal}</legend><div>${Object.entries(METALS).map(([k, c]) => html`<${Swatch} on=${h.c2 === c} label=${E.tinctures[k]} onClick=${() => set({ h: { ...h, c2: c } })}>${sq(c)}</${Swatch}>`)}</div></fieldset></div>
      <fieldset><legend>${E.charge}</legend><div>${CHARGES.map(k => html`<${Swatch} on=${h.symbol === k} label=${(window.CONQUER_HERALDRY_SYMBOLS.find(s => s.id === k) || {}).label || k} onClick=${() => set({ h: { ...h, symbol: k } })}><span ...${raw(`<svg viewBox="0 0 100 100" aria-hidden="true">${chargeSvg({ ...h, symbol: k }, 8, 8, 84)}</svg>`)}></span></${Swatch}>`)}</div></fieldset></section>
    <div class="en-mid"><div class="en-land"><canvas ref=${canvas} role="img" aria-label=${E.landLabel(seed, E.lands[biome][0])}></canvas>${busy && html`<p role="status">${E.surveying}</p>`}</div>
      <div class="en-seed sm-ink"><label for="en-seed">${E.seed}</label><input id="en-seed" type="text" inputmode="numeric" maxlength="10" autocomplete="off" value=${text} aria-invalid=${!valid} aria-describedby="en-seed-err" onInput=${e => setText(e.target.value)} /><button type="button" onClick=${() => set({ seed: newSeed() })}>${E.reroll}</button></div>
      <p class="en-err" id="en-seed-err" role="alert">${valid ? '' : text.trim() ? E.seedBad : E.seedNone}</p></div>
    <div class="sm-wall en-wall sm-ink"><div class="sm-edge"></div><div class="sm-body">
      <section><h2>${E.land}</h2><div class="en-cards" role="group" aria-label=${E.land}>${LANDS.map(k => html`<button type="button" class=${biome === k ? 'on' : ''} aria-pressed=${biome === k} onClick=${() => set({ biome: k })}><img src=${picture('terra-' + k)} alt="" /><b>${E.lands[k][0]}</b><small>${E.lands[k][1]}</small></button>`)}</div></section>
      <section><h2>${E.threats}</h2><div class="en-opts" role="group" aria-label=${E.threats}>${THREATS.map(k => html`<button type="button" class=${difficulty === k ? 'on' : ''} aria-pressed=${difficulty === k} onClick=${() => set({ difficulty: k })}><b>${E.threat[k][0]}</b><small>${E.threat[k][1]}</small></button>`)}</div></section>
      <div class="en-go"><p role=${full ? 'alert' : null} class=${full ? 'en-bad' : ''}>${full ? E.noRoom : E.localOnly}</p><button type="button" class="main" disabled=${!valid || typed !== seed || busy} onClick=${() => { if (!createGame({ id: saves().newId(), seed, biome, difficulty, heraldry: h }, enter)) setFull(true); }}>${E.create}</button></div></div></div></${Page}>`;
}

// ---------- a battle: the clashes the game already has ----------
const CLASHES = [['campal', 'start'], ['campalAI', 'startAI'], ['crossbow', 'startCrossbow'], ['charges', 'startCharges'], ['artillery', 'startArtillery']];
const Battle = ({ h, go, enter }) => html`<${Page} title=${E.battle} h=${h} back=${() => go('type')} home=${() => go('title')}><div class="en-list">
  ${CLASHES.map(([k, run]) => html`<article><div><h2>${E.clashes[k][0]}</h2><p>${E.clashes[k][1]}</p></div><button type="button" class="main" onClick=${() => startBattle(run, enter)}>${E.fight}</button></article>`)}<p class="note">${E.battleNote}</p></div></${Page}>`;
// It is played on this page's State and never saved (saveBlocked): leaving it loads the page again.
function startBattle(run, enter) {
  window.__CONQUER_BATTLE__ = true;
  if (untouched) { layLand({ seed: newSeed(), biome: 'test', heraldry: null }); window.__CONQUER_ENTRY__ = null; startGame(); untouched = false; }
  window.__CONQUER_ENTRY__ = null; enter(); window.ConquerCampalBattle[run]();
}

// ---------- saved games ----------
function Saves({ games, h, go, open, refresh }) {
  const [ask, setAsk] = useState(null), box = useRef(null);
  useEffect(() => { if (ask) box.current?.showModal(); }, [ask]);
  const when = at => { if (!at) return ''; const d = new Date(at), now = new Date(), days = Math.round((new Date(now.toDateString()) - new Date(d.toDateString())) / 864e5); return E.last(days, d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }), d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })); };
  // Deleting the game under the title: its State must not be written back, and the page needs the next one.
  const erase = g => { const loaded = g.id === saves().current() && window.__CONQUER_ENTRY__ === 'title'; if (loaded) window.__CONQUER_ENTRY__ = 'land'; saves().remove(g.id); if (loaded) return reload(); setAsk(null); refresh(); };
  return html`<${Page} title=${E.saves} h=${h} back=${() => go('title')} home=${() => go('title')}><div class="en-list">
    ${games.map(g => html`<article key=${g.id}><${Gon} h=${arms(g.heraldry)} w=${56} /><div><h2>${g.broken ? E.broken : g.name || E.noVillage}</h2><p>${g.broken ? E.brokenSub : `${E.types.village[0]}, ${dateOf(g.day)}. ${E.lands[g.biome]?.[0] || T.manage.biomes?.[g.biome] || g.biome}, ${E.threatLine[g.difficulty] || E.threatLine.normal}.`}<br />${when(g.savedAt)}</p></div>
      ${!g.broken && html`<button type="button" class="main" aria-label=${E.resume + ' ' + (g.name || E.noVillage)} onClick=${() => open(g.id)}>${E.resume}</button>`}<button type="button" aria-label=${E.erase + ' ' + (g.name || E.noVillage)} onClick=${() => setAsk(g)}>${E.erase}</button></article>`)}
    ${!games.length && html`<article><div><h2>${E.empty}</h2><p>${E.emptySub}</p></div></article>`}
    <button type="button" class="wide" onClick=${() => go('type')}>${E.newGame}</button><p class="note">${E.localOnly}</p></div>
    ${ask && html`<dialog class="sm-menu" ref=${box} aria-labelledby="en-ask" onClose=${() => setAsk(null)}><header><h2 id="en-ask">${E.eraseAsk(ask.name || E.noVillage)}</h2></header><p>${E.eraseSub}</p><button type="button" class="main" onClick=${() => box.current.close()}>${E.keep}</button><button type="button" onClick=${() => erase(ask)}>${E.eraseYes}</button></dialog>`}</${Page}>`;
}

// ---------- the whole of it ----------
export function Entry({ enter }) {
  const [screen, setScreen] = useState('title'), [games, setGames] = useState(saves().list()), last = games.find(g => !g.broken);
  const [draft, setDraft] = useState(() => ({ h: arms(), seed: newSeed(), biome: 'plains', difficulty: 'normal' })), h = screen === 'new' ? draft.h : arms(last?.heraldry);
  useDress(h, 'flat'); useFit();
  const refresh = () => setGames(saves().list()), go = s => { if (s === 'title') refresh(); setScreen(s); }, open = id => openGame(id, enter);
  useEffect(() => { document.body.classList.add('sm-entry'); return () => document.body.classList.remove('sm-entry'); }, []);
  // The last game stands behind the title by day, close enough to see the village; its own hour comes back with it.
  useEffect(() => {
    if (window.__CONQUER_ENTRY__ !== 'title') return;
    State.daylightOverride = 'day'; const well = State.structures.find(s => s.id === State.village?.wellId);
    if (well) { State.view.scale = Math.max(State.view.scale, .9); window.ConquerGame.commands.focus(well.id); window.ConquerGame.commands.deselect(); } else { invalidateSceneCache(); draw(); }
  }, []);
  // Esc goes one page back; the game's own shortcuts are off while __CONQUER_ENTRY__ is set.
  useEffect(() => {
    const key = e => { if (e.key !== 'Escape' || document.querySelector('dialog[open],.modal-backdrop.open') || screen === 'title') return; e.preventDefault(); e.stopImmediatePropagation(); go({ new: 'type', battle: 'type' }[screen] || 'title'); };
    addEventListener('keydown', key, true); return () => removeEventListener('keydown', key, true);
  }, [screen]);
  const p = { h, go, enter };
  return html`<div class=${'sm sm-en on-' + screen}>${screen === 'title' ? html`<${Title} ...${{ ...p, games, open }} />` : screen === 'type' ? html`<${Type} ...${p} />` : screen === 'new' ? html`<${NewVillage} ...${{ ...p, draft, setDraft }} />` : screen === 'battle' ? html`<${Battle} ...${p} />` : html`<${Saves} ...${{ ...p, games, open, refresh }} />`}</div>`;
}
