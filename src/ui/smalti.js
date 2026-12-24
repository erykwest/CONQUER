// Interface «Smalti» (?ui=3, D-UI-SMALTI-261224): the frame of docs/mockups/smalti-completo.html around the
// commands, inspector, management pages and alerts of shell.js. It keeps no game state: it reads
// window.ConquerGame and calls its commands. Colours are the realm's own arms (State.heraldry).
import { html, useState, useEffect, useRef } from '../vendor/htm-preact-3.1.1.js';
import { icon, MERLONS, standard, STANCE, FORMS } from './smalti-icons.js?v=smalti1';

const HERE = new URL('.', import.meta.url);
export const raw = markup => ({ dangerouslySetInnerHTML: { __html: markup } });
const Ic = ({ n, s = 28 }) => html`<span class="sm-ic" aria-hidden="true" ...${raw(icon(n, s))}></span>`;
const lum = hex => { const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const inkOn = hex => lum(hex) > .3 ? '#15171A' : '#FFFFFF';
const HEX = /^#[0-9a-f]{6}$/i;

// ---------- the arms, on a gonfalon and on the valance ----------
let clipId = 0;
export function chargeSvg(h, x, y, size) {
  const sym = (window.CONQUER_HERALDRY_SYMBOLS || []).find(s => s.id === h.symbol), src = sym && window.CONQUER_HERALDRY_SOURCES?.[sym.source];
  return src ? `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${sym.viewBox.join(' ')}" overflow="hidden"><path d="${src.path}" fill="${h.c3}" stroke="${h.c4}" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>` : '';
}
export function gonfalon(h) {
  const field = window.ConquerHeraldryShapes?.PATTERNS[h.pattern] ?? '', charge = chargeSvg(h, 14, 42, 104);
  const id = 'sm-g' + (++clipId), cloth = 'M3-6H129V182L108 163 87 203 66 168 45 203 24 163 3 182Z';
  return `<svg viewBox="0 0 132 206" aria-hidden="true"><defs><clipPath id="${id}"><path d="${cloth}"/></clipPath></defs><g clip-path="url(#${id})"><rect width="132" height="206" fill="${h.c2}"/><path d="${field}" fill="${h.c1}" transform="scale(1.32 1.76)"/>${charge}</g><path d="${cloth}" fill="none" stroke="#15171A" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
}
const svgUrl = svg => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
const valance = (a, b) => svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='52' height='19'><g stroke='#15171A' stroke-linejoin='round'><path d='M0 1H26V9L13 17 0 9Z' fill='${a}'/><path d='M26 1H52V9L39 17 26 9Z' fill='${b}'/></g></svg>`);
const merlons = style => { const [w, d] = MERLONS[style] || MERLONS.flat; return [svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='18'><path d='${d}'/></svg>`), w + 'px']; };
// The realm's two tinctures dress the frame; the merlons are those of the castle. Shared with smalti-entry.js.
export function useDress(h, style) {
  useEffect(() => {
    const css = document.getElementById('ui2').style, a = HEX.test(h.c1) ? h.c1 : '#B8262A', b = HEX.test(h.c2) ? h.c2 : '#EDBF4F', [url, w] = merlons(style), [dark, light] = lum(a) <= lum(b) ? [a, b] : [b, a];
    for (const [k, v] of [['--t1', dark], ['--t2', light], ['--t1x', inkOn(dark)], ['--t2x', inkOn(light)], ['--sm-val', valance(a, b)], ['--sm-merlon', url], ['--sm-merlon-w', w]]) css.setProperty(k, v);
    document.body.style.setProperty('--sm-found', dark); document.body.style.setProperty('--sm-found-ink', inkOn(dark));   // the naming window lies outside #ui2
  }, [h.c1, h.c2, style]);
}
// The frame is drawn for 1500×790 and shrinks with the window, down to .62.
export function useFit() {
  useEffect(() => { const fit = () => document.body.style.setProperty('--sm-z', Math.max(.62, Math.min(1, innerWidth / 1500, innerHeight / 760))); fit(); addEventListener('resize', fit); return () => removeEventListener('resize', fit); }, []);
}

// ---------- quadrant: months wheel, sky band with sun or moon, date ----------
const MON = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const season = m => m === 11 || m < 2 ? '#C9D3D8' : m < 5 ? '#6FA765' : m < 8 ? '#EDBB45' : '#C0703A';
const pol = (r, a) => [236 - r * Math.cos(a * Math.PI / 180), r * Math.sin(a * Math.PI / 180)].map(v => v.toFixed(1)).join(' ');
const ring = (r0, r1, a0, a1) => `M${pol(r1, a0)}A${r1} ${r1} 0 0 0 ${pol(r1, a1)}L${pol(r0, a1)}A${r0} ${r0} 0 0 1 ${pol(r0, a0)}Z`;
const RAY = [...Array(16)].map((_, i) => { const r = i % 2 ? 11 : 17, a = i * Math.PI / 8; return (r * Math.cos(a)).toFixed(1) + ' ' + (r * Math.sin(a)).toFixed(1); }).join('L');
function dialSvg(day, month, hour, weekday, hourLabel) {
  const up = hour >= 5 && hour < 21, u = up ? (hour - 5) / 16 : ((hour - 21 + 24) % 24) / 8, c = pol(164, 25 + u * 58).split(' '), at = month + (day - 1) / 30;
  let segs = '';
  for (let i = -2; i < 4; i++) {
    const m = ((month + i) % 12 + 12) % 12, a0 = 45 + (month + i - at) * 30, a1 = a0 + 30, x0 = Math.max(-2, a0), x1 = Math.min(92, a1);
    if (x1 <= x0) continue;
    const mid = (a0 + a1) / 2, p = pol(210, mid).split(' ');
    segs += `<path d="${ring(196, 226, x0, x1)}" fill="${season(m)}" stroke="#15171A" stroke-width="1.2"/>` + (mid > 8 && mid < 84 ? `<text x="${p[0]}" y="${p[1]}" transform="rotate(${90 - mid} ${p[0]} ${p[1]})" text-anchor="middle" dominant-baseline="central" font-size="17" font-weight="600" fill="#15171A">${MON[m]}</text>` : '');
  }
  const stars = up ? '' : [[30, 178], [48, 140], [66, 180], [76, 146], [38, 158]].map(([b, r]) => { const q = pol(r, b).split(' '); return `<circle cx="${q[0]}" cy="${q[1]}" r="1.8" fill="#F4F5F1"/>`; }).join('');
  return `${segs}<path d="${ring(120, 196, -2, 92)}" fill="${up ? '#3E7CB8' : '#1C2740'}" stroke="#15171A" stroke-width="1.2"/>${stars}<g transform="translate(${c[0]} ${c[1]})">${up ? `<path d="M${RAY}Z" fill="#EDBB45" stroke="#15171A" stroke-linejoin="round" transform="scale(1.45)"/><circle r="11" fill="#F6D272" stroke="#15171A"/>` : '<path d="M6-19A19 19 0 1 0 6 19 30 30 0 0 1 6-19Z" fill="#F4F5F1" stroke="#15171A" stroke-width="1.2" stroke-linejoin="round"/>'}</g><path d="M116-2A120 120 0 0 0 238 120V-2Z" fill="var(--sm-p)" stroke="#15171A" stroke-width="1.2"/><path d="M${pol(206, 45)}L${pol(231, 41.5)}L${pol(231, 48.5)}Z" fill="var(--t1)" stroke="#15171A" stroke-width="1.2" stroke-linejoin="round"/><text x="224" y="50" text-anchor="end" font-size="62" font-weight="700" fill="#15171A">${day}</text><text x="224" y="72" text-anchor="end" font-size="19" font-weight="600" fill="#15171A">${weekday}</text><text x="224" y="92" text-anchor="end" font-size="17" fill="#363D40">${hourLabel}</text>`;
}

// ---------- what the build wall offers: the tools of CATALOG, by family ----------
const FAMILIES = [['fort', ['towers', 'walls', 'gates']], ['civic', ['well', 'civic']], ['work', ['production']], ['ways', ['roads', 'crossings']], ['land', ['terrain']], ['field', ['fieldworks']], ['law', ['justice']]];
const PICTURES = [
  ['tower="square"', 'pietra-quadrata-l3'], ['tower="round"', 'pietra-rotonda-l3-caditoie'], ['tower="dee"', 'torre-a-d-media-l2-merli'], ['tower="half"', 'semitorre-media-l3'],
  ['linear="wall"', 'muro-spesso-t3-h2'], ['linear="palisade"', 'palizzata-t2'], ['linear="built"', 'sezione-costruita-t2'], ['linear="longhouse"', 'long-house-w1'], ['wood-gate', 'porta-legno'], ['data-gate', 'porta-pietra-l2'],
  ['civic="market"', 'market2'], ['civic="tavern"', 'tavern2'], ['civic="church"', 'church2'], ['loggingCamp', 'loggingCamp'], ['quarry"]$', 'quarry'], ['="mine"', 'mine'], ['windmill', 'windmill'], ['watermill', 'watermill'],
  ['gallows', 'justiceGallows'], ['stakeRow', 'fieldStakeRow'], ['chevalFrise', 'campCheval']
];
const GLYPHS = [['data-well', 'well'], ['main-road', 'road'], ['crossing="dry"', 'moat'], ['crossing="water"', 'moat'], ['crossing=', 'bridge'], ['pier', 'pier'], ['quay', 'pier'], ['slopeway', 'stairs'], ['terraform="terrain"', 'hill'], ['terraform="walled"', 'stairs'], ['terraform="flat"', 'flat'],
  ['training', 'arms'], ['plaza', 'storage'], ['balivo', 'law'], ['pillory', 'law'], ['scaffold', 'law'], ['clay', 'clay'], ['armyCamp', 'fair'], ['wood-tower', 'tower'], ['linear=', 'fort']];
// A choice of the catalogue is a plain command (builder-catalog.js). Written like the attributes of its button in the
// classic menu, it is the name PICTURES and GLYPHS look for; $ is its end (the stone quarry is the one without a clay mode).
const nameOf = command => Object.entries(command).map(([k, v]) => `[data-${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}${v === '' ? '' : `="${v}"`}]`).join('');
const find = (list, command) => { const name = nameOf(command) + '$'; return list.find(([part]) => name.includes(part))?.[1]; };
const RES_ICON = { gold: 'gold', food: 'food', wood: 'wood', stone: 'stone', clay: 'clay', metal: 'metal', equipment: 'arms', luxury: 'luxury' };
const ALERT_ICON = [[/fire|incend/, 'fire'], [/food|cibo|starv|kitchen|cucin/, 'pot'], [/siege|combat|military|raid|host|ostil|threat|wolf|bear/, 'bell'], [/shelter|home|house/, 'roof'], [/letter|message|posta|messag|diplom/, 'dovecote'], [/caravan|trade|market/, 'cart'], [/construct|site|build/, 'hammer'], [/water|thirst|sete/, 'cistern']];

export function createSmalti(kit) {
  const { T, CATALOG, activeEntry, WELL_UPGRADES, Inspector, ManageCard, MANAGE_SECTIONS, Row, Seg, alertCenter, ALERT_ACTIONS, runAlertAction, canFocus, statusText, devEnabled } = kit, L = T.smalti, V = T.values;
  // The typefaces come with the loading screen of index.html.
  document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: HERE.href + 'smalti.css?v=smalti2' }));
  const fmt = n => Math.round(Number(n) || 0).toLocaleString('it-IT');
  const Steps = ({ n, max, onStep, label }) => html`<div class="sm-step"><button type="button" aria-label=${label + ' −'} disabled=${n <= 0} onClick=${() => onStep(-1)}><${Ic} n="minus" s=${16} /></button><b>${max == null ? n : n + '/' + max}</b><button type="button" aria-label=${label + ' +'} disabled=${max != null && n >= max} onClick=${() => onStep(1)}><${Ic} n="plus" s=${16} /></button></div>`;
  const Cost = ({ quote }) => quote ? html`<div class="sm-cost">${Object.entries(quote.cost).filter(([, v]) => v > 0).map(([k, v]) => html`<span class=${quote.missing.includes(k) ? 'ko' : ''} data-tip=${T.resourcesLong[k] || k}><${Ic} n=${RES_ICON[k] || 'crate'} s=${20} />${fmt(v)}</span>`)}<em>${quote.missing.length ? L.missing(quote.missing.map(k => (T.resourcesLong[k] || k).toLowerCase()).join(', ')) : quote.days ? L.days(String(Math.round(quote.days * 10) / 10).replace('.', ',')) : L.instant}</em></div>` : null;

  // ---------- top edge ----------
  function Top({ game, snap, cmd, mode, setMode, openMenu }) {
    const eco = game.read.economy(), people = eco ? Object.values(eco.population).reduce((a, b) => a + b, 0) : 0, c = snap.clock;
    return html`<div class="sm-bar"><h1>${window.__CONQUER_BATTLE__ ? L.battle : snap.village || L.noVillage}</h1>
        <ul aria-label=${T.aria.resources}><li data-tip=${L.people} tabindex="0"><${Ic} n="people" s=${28} /><div><b>${fmt(people)}</b><span>${L.people}</span></div></li>
          ${Object.keys(T.resources).filter(k => k !== 'population').map(k => html`<li class=${k === 'food' && eco?.jobs?.foodRisk ? 'al' : snap.resources[k] ? '' : 'no'} data-tip=${T.resourcesLong[k]} tabindex="0"><${Ic} n=${RES_ICON[k] || 'crate'} s=${28} /><div><b>${fmt(snap.resources[k])}</b><span>${T.resources[k]}</span></div></li>`)}</ul>
        ${devEnabled && html`<button type="button" class="sm-txt" onClick=${cmd.toggleDev}>${T.dev}</button>`}
        <button type="button" class="sm-txt" onClick=${() => window.ConquerWikiHost?.open()}><${Ic} n="codex" s=${25} /><span>${T.codex}</span></button>
        <div class="sm-spd" role="group" aria-label=${T.time.pause}>${[0, 1, 3, 10, 100].map(n => html`<button type="button" class=${c.speed === n ? 'on' : ''} aria-pressed=${c.speed === n} aria-label=${n ? T.time.speed(n) : T.time.pause} data-tip=${n ? T.time.speed(n) : T.time.pause} onClick=${() => cmd.setSpeed(n)}>${n ? n + '×' : html`<${Ic} n="pause" s=${18} />`}</button>`)}</div></div>
      <div class="sm-val"></div>
      <nav class="sm-modes sm-ink" aria-label=${T.aria.modes}>${[['build', 'build'], ['manage', 'govern'], ['defend', 'tower'], ['army', 'defend']].filter(([m]) => m === 'army' || !window.__CONQUER_BATTLE__).map(([m, i], k) => html`<button type="button" class=${mode === m ? 'on' : ''} aria-pressed=${mode === m} data-tip=${L.modes[m]} data-tip-body=${T.modeKey(k + 1)} onClick=${() => setMode(m)}><${Ic} n=${i} s=${34} />${L.modes[m]}</button>`)}</nav>
      <${Crest} game=${game} openMenu=${openMenu} /><${Dial} clock=${c} />`;
  }
  function Crest({ game, openMenu }) {
    const h = game.read.heraldry(), key = [h.pattern, h.c1, h.c2, h.symbol, h.c3, h.c4].join(), memo = useRef({});
    if (memo.current.key !== key) memo.current = { key, svg: gonfalon(h) };
    return html`<button type="button" class="sm-gon" aria-label=${L.menu} data-tip=${L.menuKey} onClick=${openMenu} ...${raw(memo.current.svg)}></button>`;
  }
  function Dial({ clock }) {
    const [, tick] = useState(0);
    useEffect(() => { const t = setInterval(() => tick(n => n + 1), 500); return () => clearInterval(t); }, []);
    const day = State.clock.day, cal = calendarDateFromDay(day), hour = (day - Math.floor(day)) * 24, memo = useRef({}), key = [cal.day, cal.month, Math.round(hour * 4), clock.weekday].join();
    if (memo.current.key !== key) memo.current = { key, svg: dialSvg(cal.day, cal.month, hour, clock.weekday.toLowerCase(), L.hour(Math.floor(hour))) };
    return html`<svg class="sm-dial" viewBox="0 0 236 236" role="img" aria-label=${clock.weekday + ' ' + clock.date + ', ' + L.hour(Math.floor(hour))} ...${raw(memo.current.svg)}></svg>`;
  }

  // ---------- notices: swallow-tail tags on the left edge, one open ----------
  function Notices({ cmd, openJournal }) {
    const [view, setView] = useState(alertCenter.visible()), [open, setOpen] = useState(null);
    useEffect(() => { const f = () => setView(alertCenter.visible()), off = alertCenter.subscribe(f), t = setInterval(f, 500); return () => { off(); clearInterval(t); }; }, []);
    if (!view.items.length) return null;
    const on = view.items.some(a => a.key === open) ? open : view.items[0].key;
    return html`<ul class="sm-al sm-ink" aria-label=${T.alerts.aria} aria-live="polite">${view.items.map(a => {
      const o = a.key === on, n = (ALERT_ICON.find(([re]) => re.test((a.category + ' ' + a.key).toLowerCase())) || [0, a.severity === 'good' ? 'calm' : 'watch'])[1];
      return html`<li key=${a.key} class=${'sev-' + a.severity + (o ? ' on' : '') + (a.resolved ? ' done' : '')}><button type="button" aria-expanded=${o} aria-label=${a.title} data-tip=${a.title} data-tip-body=${a.detail || null} onClick=${() => setOpen(a.key)}><${Ic} n=${n} s=${26} />${o && html`<span>${a.title}${a.count > 1 && !a.resolved ? ' ×' + a.count : ''}</span>`}</button>
        ${o && a.action && ALERT_ACTIONS[a.action.id] ? html`<button type="button" class="go" onClick=${() => runAlertAction(a.action)}>${a.action.label}</button>` : o && canFocus(a) && html`<button type="button" class="go" onClick=${() => cmd.focus(a.focusId, a.at)}>${T.alerts.focus}</button>`}
        ${o && html`<button type="button" class="x" aria-label=${T.alerts.dismiss} data-tip=${T.alerts.dismiss} onClick=${() => alertCenter.dismiss(a.key)}><${Ic} n="x" s=${14} /></button>`}</li>`;
    })}${view.hidden > 0 && html`<li><button type="button" class="more" onClick=${openJournal}>${T.alerts.more(view.hidden)}</button></li>`}</ul>`;
  }

  // ---------- the wall on the bottom edge ----------
  const Wall = ({ cls = '', children }) => html`<section class=${'sm-wall sm-ink ' + cls}><div class="sm-edge"></div><div class="sm-body">${children}</div></section>`;
  const famOf = id => FAMILIES.find(([, ids]) => ids.includes(id))?.[0];
  function cardsOf(fam, snap) {
    return FAMILIES.find(([k]) => k === fam)[1].map(id => CATALOG.find(e => e.id === id)).filter(Boolean).flatMap(entry => {
      const own = entry.is(snap), rows = entry.id !== 'well' && entry.rows ? entry.rows({ ...snap, tool: own && !WELL_UPGRADES.includes(snap.tool.civic) ? snap.tool : { kind: 'none' } }) : [];
      if (!rows.length) return [{ key: entry.id, label: T.tools[entry.id], command: entry.command, active: own }];
      return rows[0].options.map(o => ({ key: entry.id + nameOf(o.command), label: entry.id === 'gates' ? (o.label === V.wood ? L.woodGate : L.stoneGate) : o.label, command: o.command, active: own && !!o.active }));
    });
  }
  function Build({ game, snap, cmd }) {
    const entry = activeEntry(snap), own = famOf(entry.id), [fam, setFam] = useState(own || 'fort'), [open, setOpen] = useState(true), shelf = useRef(null);
    useEffect(() => { if (own) { setFam(own); setOpen(true); } }, [own]);
    const pick = k => { if (open && fam === k) { setOpen(false); cmd.builder({ tool: 'select' }); } else { setFam(k); setOpen(true); if (shelf.current) shelf.current.scrollLeft = 0; } };
    const cards = cardsOf(fam, snap), chosen = cards.find(c => c.active), all = entry.rows ? entry.rows(snap) : [], rows = entry.id === 'well' || WELL_UPGRADES.includes(snap.tool.civic) ? all : all.slice(1);
    return html`<${Wall} cls=${'build' + (open ? '' : ' low')}>
      <div class="sm-tools"><button type="button" class=${entry.id === 'select' ? 'on' : ''} aria-label=${T.tools.select} data-tip=${T.tools.select} onClick=${() => cmd.builder({ tool: 'select' })}><${Ic} n="pick" s=${30} /></button><button type="button" aria-label=${T.undo} data-tip=${T.undo} onClick=${cmd.undo}><${Ic} n="undo" s=${24} /></button><button type="button" class=${entry.id === 'delete' ? 'on' : ''} aria-label=${T.tools.delete} data-tip=${T.tools.delete} data-tip-body=${T.hints.delete} onClick=${() => cmd.builder({ tool: 'delete' })}><${Ic} n="raze" s=${30} /></button></div>
      <div class="sm-main"><div class="sm-tabs">${FAMILIES.map(([k]) => html`<button type="button" class=${open && fam === k ? 'on' : ''} aria-expanded=${open && fam === k} onClick=${() => pick(k)}><${Ic} n=${k} s=${26} />${L.cats[k]}</button>`)}</div>
        ${open && html`<div class="sm-shelf"><div class="sm-cards" ref=${shelf} onWheel=${e => { if (shelf.current && !e.shiftKey) shelf.current.scrollLeft += e.deltaY; }}>${cards.map(c => { const pic = find(PICTURES, c.command); return html`<button type="button" key=${c.key} class=${c.active ? 'on' : ''} aria-pressed=${c.active} onClick=${() => cmd.builder(c.command)}><span class="im">${pic ? html`<img src=${new URL('../assets/ui-smalti/' + pic + '.webp', HERE).href} alt="" />` : html`<${Ic} n=${find(GLYPHS, c.command) || fam} s=${62} />`}</span><strong>${c.label}</strong></button>`; })}</div>
          ${chosen && html`<div class="sm-cfg"><h2>${chosen.label}</h2>${rows.length ? rows.map(r => html`<${Row} label=${r.label}><${Seg} nowrap=${r.options.length < 5} options=${r.options} onPick=${o => cmd.builder(o.command)} /></${Row}>`) : html`<p>${entry.hint || L.noRows}</p>`}<${Cost} quote=${game.read.toolQuote()} /></div>`}</div>`}</div></${Wall}>`;
  }

  // ---------- Governa: the existing pages on one sheet ----------
  const PAGE_ICON = { overview: 'govern', policies: 'law', market: 'gold', activities: 'work', castle: 'storage', journal: 'codex', game: 'plan' };
  const Govern = ({ game, section, setSection }) => html`<${Wall} cls="govern"><nav aria-label=${L.modes.manage}>${MANAGE_SECTIONS.map(id => html`<button type="button" class=${section === id ? 'on' : ''} aria-pressed=${section === id} onClick=${() => setSection(id)}><${Ic} n=${PAGE_ICON[id]} s=${26} />${T.manage.sections[id]}</button>`)}</nav><div class="sm-page" key=${section}><${ManageCard} section=${section} game=${game} /></div></${Wall}>`;

  // ---------- Difendi: alarm, towers, gates, patrols ----------
  const D = T.defend, ALARMS = [['off', 'calm'], ['green', 'watch'], ['hall', 'bell']];
  const TOWERS = [[/mastio/i, 'Mastio', 'mastio-w4-l3-merli'], [/round|rotond/i, T.structures.towerRound, 'pietra-rotonda-l3-caditoie'], [/half|semi/i, L.towerHalf, 'semitorre-media-l3'], [/D[- ]shap|dee|torre a D/i, L.towerD, 'torre-a-d-media-l2-merli']];
  const towerOf = t => TOWERS.find(([re]) => re.test(t.label)) || [0, T.structures.towerSquare, 'pietra-quadrata-l3'];
  function Defend({ game, snap, cmd }) {
    const s = game.read.defense(), towers = game.read.militaryAssignments().macros.filter(m => m.capacity > 0), gates = game.read.gates(), def = cmd.defense, tool = snap.tool;
    if (!s?.active) return html`<${Wall} cls="posts"><p class="sm-note">${D.notActive}</p></${Wall}>`;
    return html`<${Wall} cls="posts"><div class="sm-lv">${ALARMS.map(([m, i], k) => html`<button type="button" class=${'a' + k + (s.alarm === m ? ' on' : '')} aria-pressed=${s.alarm === m} onClick=${() => def('alarm', m)}><${Ic} n=${i} s=${32} />${D.alarmModes[m]}</button>`)}</div>
      <div class="sm-cards still">${towers.length ? towers.map(t => html`<div class="post" key=${t.id}><button type="button" class="im" aria-label=${T.alerts.focus + ': ' + towerOf(t)[1]} data-tip=${towerOf(t)[1]} data-tip-body=${T.alerts.focus} onClick=${() => cmd.focus(t.id)}><img src=${new URL('../assets/ui-smalti/' + towerOf(t)[2] + '.webp', HERE).href} alt="" /></button><strong>${towerOf(t)[1]}</strong><${Steps} n=${t.assigned} max=${t.capacity} label=${L.archers} onStep=${d => cmd.adjustMacroArchers(t.id, d)} /></div>`) : html`<p class="sm-note">${L.noTowers}</p>`}
        ${gates.map(g => html`<div class="post" key=${g.id}><button type="button" class="im" aria-label=${T.alerts.focus + ': ' + L.gate} onClick=${() => cmd.focus(g.id)}><img src=${new URL('../assets/ui-smalti/' + (g.wood ? 'porta-legno' : 'porta-pietra-l2') + '.webp', HERE).href} alt="" /></button><strong>${L.gate}</strong><button type="button" class="sm-bt" disabled=${g.broken} onClick=${() => cmd.structure('setGateClosed', g.id, !g.closed)}><${Ic} n=${g.closed ? 'gateOut' : 'gateIn'} s=${24} />${g.closed ? L.open : L.close}</button></div>`)}
        <div class="post"><span class="im"><${Ic} n="people" s=${58} /></span><strong data-tip=${D.patrols} data-tip-body=${T.defendTips.patrols}>${L.patrols}</strong><${Steps} n=${s.patrols} label=${L.patrols} onStep=${d => def(d > 0 ? 'patrolAdd' : 'patrolRemove')} /></div></div>
      <div class="sm-cfg"><${Row} label=${L.view}><${Seg} options=${[{ label: D.fog, active: s.fog, a: 'fog' }, { label: D.zones, active: s.zones, a: 'zones' }]} onPick=${o => def(o.a)} /></${Row}>
        <${Row} label=${D.brush} tip=${T.defendTips.brush}><${Seg} options=${Object.keys(D.brushes).map(k => ({ label: D.brushes[k], active: tool.kind === 'combat-brush' && tool.combatBrush === k, k }))} onPick=${o => def('brush', o.k)} /></${Row}>
        ${s.buckets != null && html`<${Row} label=${D.buckets} tip=${T.defendTips.buckets}><${Seg} options=${[{ label: s.buckets ? T.inspector.on : T.inspector.off, active: s.buckets }]} onPick=${() => def('buckets')} /></${Row}>`}</div></${Wall}>`;
  }

  // ---------- Esercito: who is under arms, and the orders ----------
  function Army({ game, snap, cmd }) {
    // Entering takes up the game's order tool (choose men on the map, then send them); leaving puts it down.
    useEffect(() => { if (Object.keys(game.read.army().count).length && (State.tool?.kind || 'select') === 'select') cmd.defense('orders'); return () => { if (State.tool?.kind === 'combat-orders') cmd.builder({ tool: 'select' }); }; }, []);
    const picking = snap.tool.kind === 'combat-orders', a = game.read.army(), so = window.__CONQUER_BATTLE__ ? null : a.soldiers, k = window.__CONQUER_BATTLE__ ? null : a.knights, roles = ['fanti', 'arc', 'armi', 'leva', 'arcl', 'cav'];
    const orders = (list, cur, kind, label) => html`<div class="sm-ord" role="group" aria-label=${label}>${list.map(([v, tip, svg]) => html`<button type="button" class=${cur === v ? 'on' : ''} aria-pressed=${cur === v} aria-label=${tip} data-tip=${tip} onClick=${() => cmd.regimentOrder(kind, v)} ...${raw(svg)}></button>`)}</div>`;
    return html`<${Wall} cls="posts"><div class="sm-bar2"><h2><${Ic} n=${so ? 'barracks' : 'defend'} s=${30} />${so ? L.barracks : L.yourMen}</h2>${!so && html`<p>${L.men(Object.values(a.count).reduce((x, y) => x + y, 0))}</p>`}${so && html`<p>${L.posts(so.enlisted, so.posts)}<br />${L.free(so.free)}</p>
        <div><button type="button" class="sm-bt" disabled=${so.enlisted >= so.posts || so.enlistable <= 0 || (State.resources.gold || 0) < so.recruitCost} data-tip=${L.enlist} data-tip-body=${L.barracksRule} onClick=${cmd.enlistSoldier}>${L.enlist}<${Ic} n="gold" s=${20} />${so.recruitCost}</button><button type="button" class="sm-bt" disabled=${so.enlisted <= 0} onClick=${cmd.dismissSoldier}>${L.dismiss}</button></div>`}</div>
      <div class="sm-cards still">${roles.filter(r => a.count[r] || r === 'fanti' || r === 'leva' || r === 'cav').map(r => html`<div class=${'post' + (a.count[r] ? '' : ' off')} key=${r}><span class="im" ...${raw(standard(r))}></span><strong>${L.roles[r]}</strong>${r === 'cav' && k ? html`<button type="button" class="sm-bt" disabled=${k.current >= k.limit} data-tip=${L.recruit} data-tip-body=${L.knightRule} onClick=${cmd.recruitKnight}><${Ic} n="stables" s=${22} />${L.recruit} ${k.current}/${k.limit}</button>` : r === 'leva' && so ? html`<button type="button" class="sm-bt" data-tip=${L.levy} data-tip-body=${L.levyTip} onClick=${cmd.openProfile}>${a.count[r] ? L.men(a.count[r]) : L.levy}</button>` : html`<small>${a.count[r] ? L.men(a.count[r]) : L.none}</small>`}</div>`)}</div>
      <div class="sm-cfg"><h2>${a.regiments ? L.regiments(a.regiments) : L.orders}</h2>${a.regiments ? html`${orders(STANCE, a.stance, 'stance', L.stance)}${orders(FORMS, a.form, 'form', L.form)}` : html`<p>${L.noRegiment}</p>`}<div class="sm-pick"><button type="button" class=${'sm-bt' + (picking ? ' on' : '')} aria-pressed=${picking} onClick=${() => cmd.defense('orders')}>${L.pick}</button>${snap.tool && game.read.defense()?.selected > 0 && html`<button type="button" class="sm-bt" onClick=${() => cmd.defense('deselect')}>${T.defend.deselect}</button>`}</div></div></${Wall}>`;
  }

  // The game's one-line message: refusals and results show for a while, placement verdicts as long as the tool
  // is in hand. Its idle hints and the tool's own label (already on the wall) are left out.
  const inWords = text => { for (const [re, say] of L.say) { const m = re.exec(text); if (m) return say(...m.slice(1)); } return text; };
  const IDLE = [T.status.select, T.status['Select a build tool']];
  function Tell({ snap }) {
    const bad = snap.saveStatus === 'error', said = inWords(statusText(snap.status)), [old, setOld] = useState(said);
    useEffect(() => { const t = setTimeout(() => setOld(said), 7000); return () => clearTimeout(t); }, [said]);
    const text = bad ? T.saveError : IDLE.includes(said) || said === statusText(snap.tool.label) || snap.tool.kind === 'select' && said === old ? '' : said;
    return text ? html`<div class=${'sm-tell' + (bad ? ' bad' : '')} role="status">${text}</div>` : null;
  }

  // ---------- before the village: the well comes first ----------
  function Found({ snap, cmd, setMode }) {
    const held = snap.tool.kind === 'well', take = () => { setMode('build'); cmd.builder({ well: '' }); };
    useEffect(() => { if ((State.tool?.kind || 'select') === 'select' && State.selectedId == null) take(); }, []);
    useEffect(() => {   // the game's own naming window, in the language of this frame
      const box = document.querySelector('#foundVillageModal .modal-card'), [title, text] = L.found.name; if (!box) return;
      box.querySelector('h2').textContent = title; box.querySelector('p').textContent = text; box.querySelector('input').placeholder = L.found.placeholder;
      box.querySelector('#cancelVillageBtn').textContent = L.found.move; box.querySelector('#confirmVillageBtn').textContent = L.found.confirm;
    }, []);
    return html`<aside class="sm-found"><div><h2>${L.found.title}</h2><p>${L.found.text}</p>${!held && html`<button type="button" onClick=${take}>${L.found.take}</button>`}</div></aside>`;
  }

  // ---------- menu, from the crest or Esc ----------
  function Menu({ game, cmd, close, toTitle }) {
    const [stuck, setStuck] = useState(false), battle = !!window.__CONQUER_BATTLE__, ref = useRef(null), speed = useRef(game.snapshot().clock.speed);
    useEffect(() => { cmd.setSpeed(0); ref.current.showModal(); const d = ref.current, end = () => { if (speed.current) cmd.setSpeed(speed.current); close(); }; d.addEventListener('close', end); return () => d.removeEventListener('close', end); }, []);
    const leave = fn => () => { speed.current = 0; ref.current.close(); fn(); };
    return html`<dialog class="sm-menu" ref=${ref} aria-labelledby="sm-menu-h"><header><h2 id="sm-menu-h">${L.menu}</h2></header><p role=${stuck ? 'alert' : null}>${stuck ? L.stuck : battle ? L.pausedBattle : L.paused}</p>
      <button type="button" class="main" onClick=${() => ref.current.close()}>${L.resume}</button>${!battle && html`<button type="button" onClick=${() => { cmd.saveCloud(); ref.current.close(); }}>${L.save}</button><button type="button" onClick=${leave(cmd.openHeraldry)}>${L.arms}</button><button type="button" onClick=${leave(cmd.openProfile)}>${L.profile}</button>`}
      <button type="button" onClick=${() => { speed.current = 0; if (!toTitle(stuck)) setStuck(true); }}>${stuck ? L.leaveUnsaved : battle ? L.leaveBattle : L.title}</button><button type="button" onClick=${leave(() => window.ConquerWikiHost?.open())}>${T.codex}</button><button type="button" onClick=${() => { const q = new URLSearchParams(location.search); q.set('ui', '1'); location.search = q; }}>${L.classic}</button></dialog>`;
  }
  const Turn = ({ snap, cmd }) => html`<div class="sm-turn sm-ink"><button type="button" aria-label=${T.time.rotateLeft} data-tip=${T.time.rotateLeft} onClick=${() => cmd.rotate(-1)}><${Ic} n="left" s=${21} /></button><button type="button" class=${snap.view.plan ? 'on' : ''} aria-pressed=${snap.view.plan} aria-label=${T.time.plan} data-tip=${T.time.plan} onClick=${cmd.togglePlan}><${Ic} n="plan" s=${19} /></button><button type="button" aria-label=${T.time.rotateRight} data-tip=${T.time.rotateRight} onClick=${() => cmd.rotate(1)}><${Ic} n="right" s=${21} /></button></div>`;

  return function Smalti({ game, snap, cmd, mode, setMode, section, setSection, toTitle }) {
    const [menu, setMenu] = useState(false), style = game.read.crenelStyle(), h = game.read.heraldry();
    useDress(h, style); useFit();
    useEffect(() => { document.body.dataset.smMode = mode; }, [mode]);
    // Esc closes the tool or the selection first (the game does it); with nothing open it brings the menu.
    useEffect(() => {
      const key = e => { if (e.key !== 'Escape' || document.querySelector('dialog[open],.modal-backdrop.open') || (State.tool?.kind || 'select') !== 'select' || State.selectedId != null) return; const modal = [...document.querySelectorAll('.modal-backdrop')].some(m => m.offsetParent || getComputedStyle(m).display !== 'none'); if (!modal) { e.preventDefault(); setMenu(true); } };
      addEventListener('keydown', key, true); return () => removeEventListener('keydown', key, true);
    }, []);
    const p = { game, snap, cmd };
    return html`<div class="sm"><${Top} ...${{ ...p, mode, setMode }} openMenu=${() => setMenu(true)} />
      <${Notices} cmd=${cmd} openJournal=${() => { setMode('manage'); setSection('journal'); }} /><${Turn} ...${p} /><${Tell} snap=${snap} />${!snap.village && !window.__CONQUER_BATTLE__ && html`<${Found} ...${p} setMode=${setMode} />`}
      ${mode === 'build' ? html`<${Build} ...${p} />` : mode === 'manage' ? html`<${Govern} ...${{ game, section, setSection }} />` : mode === 'defend' ? html`<${Defend} ...${p} />` : html`<${Army} ...${p} />`}
      ${snap.selection?.detail && html`<div class="sm-ins"><${Inspector} snap=${snap} cmd=${cmd} /></div>`}
      ${menu && html`<${Menu} game=${game} cmd=${cmd} toTitle=${toTitle} close=${() => setMenu(false)} />`}</div>`;
  };
}
