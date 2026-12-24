// Interface «Smalti» (?ui=3): drawn icons, wall battlements and regiment standards, as SVG text.
// CONQUER «Smalti»: icon family on a 32×32 grid. Flat enamel fills + one ink outline, like the game's figures.
// Colours are variables: --io outline, --t1 / --t2 the player's tinctures, the rest fixed enamels.
const E = { or: '#EDBB45', ro: '#C0302F', az: '#2F62A8', ve: '#3F7D4E', te: '#B0672F', st: '#9AA3A8', sc: '#C9CFD0', ar: '#F4F5F1', nl: '#5F676C', pe: '#E3A887' };
const o = 'stroke="var(--io)" stroke-width="1" stroke-linejoin="round" stroke-linecap="round"';
const P = (d, f = 'none', x = '') => `<path d="${d}" fill="${f}" ${o} ${x}/>`;
const C = (x, y, r, f = 'none') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o}/>`;
const S = (d, w = 1.8, c = 'var(--io)') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${c === 'var(--io)' && w <= 2 ? +(w * .65).toFixed(2) : w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const F = (d, f = 'currentColor') => `<path d="${d}" fill="${f}"/>`;
const T1 = 'var(--t1)', T2 = 'var(--t2)';

const ICONS = {
  // --- resources
  gold: C(16, 16, 11.5, E.or) + S('M16 9v14M9 16h14', 2.6) + F('M11 9.6a1.4 1.4 0 1 0 .01 0zM21 9.6a1.4 1.4 0 1 0 .01 0zM11 19.6a1.4 1.4 0 1 0 .01 0zM21 19.6a1.4 1.4 0 1 0 .01 0z', 'var(--io)'),
  food: P('M8 4c-3 6-1 10 5 13L9 29h14l-4-12c6-3 8-7 5-13-3 1-5 3-6 6 0-3-1-5-2-7-1 2-2 4-2 7-1-3-3-5-6-6z', E.or) + S('M12.500 24l1-5M16 25v-6M19.500 24l-1-5', 1.5) + P('M11 14.500h10v4H11z', E.ro),
  wood: P('M9 6h16a4.500 4.500 0 0 1 0 9H9z', E.te) + C(8.500, 10.500, 4.500, '#E8C08A') + P('M7 17h17a5 5 0 0 1 0 10H7z', E.te) + C(7.500, 22, 5, '#E8C08A') + S('M7.500 20.500a1.600 1.600 0 1 0 .01 0M16 21h7M17 10h6', 1.5),
  stone: P('M16 5l12 6-12 6-12-6z', '#E1E4E2') + P('M4 11l12 6v11L4 22z', E.st) + P('M28 11l-12 6v11l12-6z', '#747D82'),
  clay: P('M12 4h8v3l-1.500 2c5 2 7.500 5 7.500 9 0 5-3 8-6 10h-8c-3-2-6-5-6-10 0-4 2.500-7 7.500-9L12 7z', '#C65B35') + S('M7 17c6 2.500 12 2.500 18 0M8 21c5 2 11 2 16 0', 1.6),
  metal: P('M3 8h18c0 3.500 2.500 5 8 5v3.500c-5 .3-8 1.500-9 4.500l3 4v3H9v-3l3-4c-1-3-4-4-9-4.500z', '#7C93A3') + S('M7 12h9', 1.8, '#D7E1E6'),
  arms: P('M5 9h16v7c0 6-4 10-8 12-4-2-8-6-8-12z', T1) + P('M13 9h8v7c0 6-4 10-8 12z', T2) + P('M27.500 3l1.500 1.500-9 14-3 .5.500-3zM16 15l6 5', E.sc),
  luxury: P('M16 13a8 8 0 1 0 .01 0zm0 4a4 4 0 1 1-.01 0z', E.or, 'fill-rule="evenodd"') + P('M11 5h10l3 4-8 7-8-7z', E.az) + S('M8 9h16M13 9l3 6 3-6', 1.3),
  people: P('M6 29c0-8 3-13 10-13s10 5 10 13z', T1) + P('M16 29V16c7 0 10 5 10 13z', T2) + C(16, 10.500, 7, E.nl) + P('M11 11a5 5 0 0 0 10 0z', E.pe),
  // --- modes
  build: P('M7 29V13H5V5h5v3h3V5h6v3h3V5h5v8h-2v16z', E.sc) + P('M13 29v-6a3 3 0 0 1 6 0v6z', E.nl) + S('M5 13h22M10 17.500h3M19 20h3', 1.5),
  govern: P('M5 25L3 10l7 5 6-10 6 10 7-5-2 15z', E.or) + P('M5 23h22v5H5z', E.ro) + C(3.500, 9, 1.700, E.az) + C(16, 5, 1.900, E.ro) + C(28.500, 9, 1.700, E.az),
  defend: P('M6 27V12C6 6 10 3 16 3s10 3 10 9v15l-10 3z', E.sc) + P('M16 3c6 0 10 3 10 9v15l-10 3z', E.st) + P('M7 12.500h8v2.500H7zM17 12.500h8v2.500h-8z', '#15171A') + S('M16 4v25', 2) + S('M11 20v.1M11 24v.1M21 20v.1M21 24v.1', 2.2),
  tower: P('M10 28V12h12v16z', E.st) + P('M17 28V12h5v16z', '#7C878D') + P('M6.500 12V4h4.500v3h3V4h4v3h3V4h4.500v8l-3 2h-13z', E.sc) + P('M8 29l1.500-4h13L24 29z', E.sc) + P('M13.500 25v-3.500a2.500 2.500 0 0 1 5 0V25z', '#15171A') + S('M16 15.500v3', 2.2),
  codex: P('M16 8c-3-3-8-3-13-2v19c5-1 10-1 13 2 3-3 8-3 13-2V6c-5-1-10-1-13 2z', E.ar) + S('M16 8v19M7 11c2-.3 4-.2 6 .5M7 15.500c2-.3 4-.2 6 .5M19 11.500c2-.7 4-.8 6-.5M19 16c2-.7 4-.8 6-.5', 1.4) + P('M20 5.500h4V13l-2-1.700L20 13z', E.ro),
  region: P('M2 26l8-15 5 8 5-12 10 19z', E.ve) + P('M10 11l-3 5.600 3-1.300 2.700.600zM20 7l-3 7 3-1.600 3.300 1.200z', E.ar) + S('M2 26h28', 2),
  // --- build categories
  fort: P('M6 28V9h4v3h4V9h4v3h4V9h4v19z', E.st) + P('M13 28v-5a3 3 0 0 1 6 0v5z', '#15171A') + P('M16 9V3l6 2-6 2.200', E.ro),
  civic: P('M4 28V16l8-6 8 6v12z', E.ar) + P('M2.500 17L12 9l9.500 8', 'none') + P('M20 28V12l4-6 4 6v16z', '#E1E4E2') + P('M19 13l5-8 5 8z', E.az) + P('M10 28v-6h4v6z', E.te) + S('M24 5V2M22.700 3.200h2.600', 1.5),
  work: C(16, 16, 12, E.te) + C(16, 16, 7.500, '#E8C08A') + S('M16 4v24M4 16h24M7.500 7.500l17 17M24.500 7.500l-17 17', 2) + C(16, 16, 2.600, E.nl),
  ways: P('M2 13c8-7 20-7 28 0v7h-4a10 7 0 0 0-20 0H2z', E.st) + S('M2 13c8-7 20-7 28 0', 2.2) + P('M2 25c3-2 5-2 7 0s4 2 7 0 5-2 7 0 4 2 7 0v4H2z', E.az),
  land: P('M2 27c3-9 8-13 13-13s11 4 15 13z', E.ve) + P('M20 17V12', 'none') + P('M20 3c5 2 6 8 0 11-6-3-5-9 0-11z', '#5F9E5B') + S('M20 8v8', 1.7) + S('M7 24c3-4 5-5 8-5', 1.6, '#8CBF86'),
  fair: P('M16 4L4 14v14h24V14z', T2) + P('M16 4L4 14v14h5V14zM16 4l-3 10v14h6V14zM16 4l7 10v14h5V14z', T1) + S('M4 14c1.700 2 3.300 2 5 0 1.300 2 2.700 2 4 0 2 2 4 2 6 0 1.300 2 2.700 2 4 0 1.700 2 3.300 2 5 0', 1.8) + S('M16 4V1.500', 1.8),
  law: S('M16 4v23M9 28h14M5 9h22', 2.6) + P('M1.500 18L6 9l4.500 9c-1 3-8 3-9 0zM21.500 18L26 9l4.500 9c-1 3-8 3-9 0z', E.or),
  field: P('M3 29L14 5l4 2L9 29zM14 29L25 5l4 2-9 22z', E.te) + S('M2 21l27-5', 3, E.te) + S('M2 19.500l27-5M2 22.500l27-5', 1.6),
  // --- tools
  pick: P('M3 13l1-4 14 3 1.500-1c-1.300-1.500-1-3.500 1-3.500 2.300 0 4.500 1.500 7 3.500v10l-4 3h-7c-2 0-3-1.500-2.500-3-1.200-.8-1.300-2.300-.5-3.200-1-.8-1-2-.3-3z', E.pe) + P('M26 9h4v14h-4z', T1),
  undo: P('M13 5L3 14l10 9v-5.500h6a4 4 0 0 1 0 8h-5V29h6a8 8 0 0 0 0-18h-7z', 'currentColor', 'style="stroke:none"'),
  raze: P('M4 12C9 4 20 3 28 9c-7-1.500-12-1-17 5z', '#7C93A3') + P('M15.500 9.500l3.500-1L27 27l-3.500 2z', E.te) + P('M3 29l3-6 4 1.500L12 21l5 8z', E.sc),
  // --- map
  left: F('M15 5v4.200c7 .3 12 4.300 12 9.300 0 3.500-2.500 6.700-6.500 8.200l-1.300-3.400c2.600-1 4.200-2.800 4.200-4.800 0-3-3.400-5.500-8.400-5.800V17L6 11z'),
  right: F('M17 5v4.200c-7 .3-12 4.300-12 9.300 0 3.500 2.500 6.700 6.500 8.200l1.300-3.400c-2.600-1-4.200-2.800-4.200-4.800 0-3 3.400-5.500 8.400-5.800V17l9-6z'),
  plan: F('M4 4h11v11H4zM17 4h11v11H17zM4 17h11v11H4zM19.500 19.500v6h6v-6zM17 17h11v11H17z') ,
  // --- alarms / defence
  pot: P('M5 13h22c1.500 8-2 14-7 15h-8c-5-1-8.500-7-7-15z', E.nl) + P('M3.500 10h25v4h-25z', E.st) + S('M11 6c-1.500-1.500 1.500-2.500 0-4M16 6c-1.500-1.500 1.500-2.500 0-4M21 6c-1.500-1.500 1.500-2.500 0-4', 1.7),
  roof: P('M3 16L16 5l13 11-2.500 2.500L16 10 5.500 18.500z', E.te) + S('M8 19v9M24 19v9', 2.4) + S('M13 24a3 3 0 1 1 5 2l-2 1.500M16 30v.1', 2.2, 'var(--tx)'),
  bell: P('M16 4c6 0 8 5 8 10 0 5 1.500 7 4 9H4c2.500-2 4-4 4-9C8 9 10 4 16 4z', E.or) + P('M13 24a3 3 0 0 0 6 0z', E.te) + S('M16 4V2', 2.4) + S('M9 18.500h14', 1.6),
  calm: P('M4 21c0-7 4-10 9-10 1-4 4-6 8-5l5 2-4 1.500c1 7-2 13-9 13-4 0-7 0-9-1.500z', E.ar) + S('M9 17c3 2 7 1.500 10-2', 1.6) + F('M21.500 7.700a1.100 1.100 0 1 0 .01 0z', 'var(--io)') + S('M12 23v5M16 22v6', 1.6),
  watch: P('M2 16c4-7 8-10 14-10s10 3 14 10c-4 7-8 10-14 10S6 23 2 16z', E.ar) + C(16, 16, 6, E.az) + F('M16 13a3 3 0 1 0 .01 0z', 'var(--io)'),
  fire: P('M16 3c1 6 9 9 9 17a9 9 0 0 1-18 0c0-4 2-6 3-8 1 2 2 3 3 3 0-5 0-8 3-12z', E.ro) + P('M16 15c1 3 4 5 4 8a4 4 0 0 1-8 0c0-3 3-4 4-8z', E.or),
  gateIn: P('M5 29V13C5 7 10 3 16 3s11 4 11 10v16z', E.st) + P('M9 29V14a7 7 0 0 1 14 0v15z', E.te) + S('M16 8v21M9.500 18h13M9.500 24h13', 1.7),
  gateOut: P('M5 29V13C5 7 10 3 16 3s11 4 11 10v16z', E.st) + P('M9 29V14a7 7 0 0 1 14 0v15z', '#15171A') + P('M9 29V13l4 3v13zM23 29V13l-4 3v13z', E.te),
  bow: S('M10 4c12 4 12 20 0 24', 2.7, 'var(--io)') + S('M10 4c12 4 12 20 0 24', 1.6, E.te) + S('M10 4v24', 1.4) + S('M4 16h22', 1.8) + P('M24 12.500l6 3.500-6 3.500z', E.sc),
  torch: P('M13 15h6l-1.500 15h-3z', E.te) + P('M16 2c1 4 6 5 6 9a6 6 0 0 1-12 0c0-3 2-4 2.500-6 1 1 1.500 1.500 2 2 .5-2 .5-3 1.500-5z', E.or),
  // --- rooms
  barracks: P('M3 12h4v5h22v8H3z', E.te) + P('M7 13c5-2 7-1 9 4H7z', E.ar) + P('M16 17h13v4H16z', T1) + S('M5 25v4M27 25v4', 2.6),
  armory: P('M8 3l3 4v12H5V7zM16 3l3 4v12h-6V7zM24 3l3 4v12h-6V7z', E.sc) + P('M2.500 19h27v4h-27z', E.te) + S('M8 23v6M16 23v6M24 23v6', 3, E.te),
  storage: P('M8 4h16c3 7 3 17 0 24H8C5 21 5 11 8 4z', E.te) + S('M6.500 10h19M6.500 22h19', 2.4, '#7C93A3') + S('M6.500 8.800h19M6.500 11.300h19M6.500 20.800h19M6.500 23.300h19M13 4c-1 8-1 16 0 24M19 4c1 8 1 16 0 24', 1.1),
  granary: P('M11 8c-7 6-8 13-6 19 6 2 16 2 22 0 2-6 1-13-6-19z', '#E8D3A4') + P('M10 4h12l-2 5h-8z', '#E8D3A4') + S('M16 14v9M16 17c-2 0-3-1-3-2.500M16 17c2 0 3-1 3-2.500M16 21c-2 0-3-1-3-2.500M16 21c2 0 3-1 3-2.500', 1.6, E.te),
  kitchen: P('M5 13h22c1.500 8-2 14-7 15h-8c-5-1-8.500-7-7-15z', E.nl) + P('M3.500 10h25v4h-25z', E.st) + S('M9 10c0-8 14-8 14 0', 2),
  stables: P('M8 3C2 12 4 25 12 29l2-4C9 21 8 12 12 5zM24 3c6 9 4 22-4 26l-2-4c5-4 6-13 2-20z', '#7C93A3') + S('M7.500 12v.1M8.500 18v.1M24.500 12v.1M23.500 18v.1', 2.4),
  chapel: P('M13 3h6v8h8v6h-8v12h-6V17H5v-6h8z', E.or),
  hall: P('M3 13h26v5H3z', E.te) + S('M7 18v10M25 18v10', 3) + P('M9 7h5v6H9z', E.sc) + P('M18 8h7c0 3-1.500 5-3.500 5S18 11 18 8z', E.or),
  treasury: P('M4 14c0-5 3-8 6-8h12c3 0 6 3 6 8z', E.te) + P('M4 14h24v13H4z', '#C98246') + P('M13 12h6v7h-6z', E.or) + S('M16 15v1.500', 2),
  prison: P('M5 4h22v24H5z', E.nl) + S('M10 4v24M16 4v24M22 4v24', 2.6, E.sc) + S('M5 12h22', 2),
  cistern: P('M16 3c6 8 9 12 9 17a9 9 0 0 1-18 0c0-5 3-9 9-17z', E.az) + S('M12 20a4.500 4.500 0 0 0 4 4.500', 2, '#BFD6EC'),
  dovecote: P('M3 18c5 1 8-1 9-5l-3-8c6 1 10 4 11 9l4-3 5 1-4 2c0 7-4 12-11 12-5 0-9-3-11-8z', E.ar) + F('M24.300 12a1 1 0 1 0 .01 0z', 'var(--io)'),
  // --- ground works (no 3D model in the Lab yet: drawn)
  road: P('M11 4h10l7 24H4z', '#D9C49A') + S('M16 7v3M16 14v4M16 22v5', 2, '#A98B57'),
  moat: P('M2 10h7l4 14h6l4-14h7v18H2z', E.te) + P('M10.500 15h11L19 24h-6z', E.az),
  bridge: P('M2 13c8-7 20-7 28 0v7h-4a10 7 0 0 0-20 0H2z', E.st) + P('M2 25c3-2 5-2 7 0s4 2 7 0 5-2 7 0 4 2 7 0v4H2z', E.az),
  pier: P('M3 10h26v5H3z', E.te) + S('M7 15v9M16 15v9M25 15v9', 3) + P('M2 24c3-2 5-2 7 0s4 2 7 0 5-2 7 0 4 2 7 0v5H2z', E.az),
  stairs: P('M3 28V23h6v-5h6v-5h6V8h8v20z', E.st) + S('M9 23h20M15 18h14M21 13h8', 1.4),
  well: P('M7 18h18v10H7z', E.st) + S('M7 22.500h18M12 18v4.500M20 18v4.500M16 22.500V28', 1.4) + S('M9 18V9M23 18V9', 2.4) + P('M4 10l12-7 12 7z', E.te) + S('M16 9v4', 1.6) + P('M13.500 13h5l-.8 4h-3.400z', E.te),
  hill: P('M2 27c3-9 8-13 14-13s11 4 14 13z', E.ve) + P('M16 3l5 6h-3v5h-4V9h-3z', E.ar),
  dig: P('M2 13h9c1 8 9 8 10 0h9v15H2z', E.te) + P('M16 17l5-6h-3V4h-4v7h-3z', E.ar),
  flat: P('M2 18h28v9H2z', E.ve) + S('M5 12h22', 2.4) + S('M9 8v4M16 6v6M23 8v4', 2),
  // --- work, as shown on the map
  fish: P('M3 16c4-7 13-8.500 19-2.500L29 9v14l-7-4.500C16 24.500 7 23 3 16z', E.az) + S('M12.500 11.500c2 3 2 6 0 9', 1.6) + F('M7.500 13.700a1.300 1.300 0 1 0 .01 0z', 'var(--io)'),
  herd: S('M10 21v6M14 22v5M19 22v5M22 21v6', 2.2) + P('M5 15c-1-4 2-7 6-6 2-3 8-3 10 0 4 0 6 3 5 7 0 4-3 6-7 6h-7c-4 0-7-3-7-7z', E.ar) + P('M23 10c1-2 4-2 6 0 1 3 0 6-3 7-3-1-4-4-3-7z', E.nl),
  cart: P('M3 8h20v11H3z', E.te) + S('M3 13.500h20M23 15l7-3', 1.8) + C(11, 22, 6, E.or) + S('M11 16v12M5 22h12', 1.6),
  hammer: P('M13.500 13h5v16h-5z', E.te) + P('M5 5h17l5 4-5 4H5z', E.st),
  crate: P('M4 9h24v18H4z', '#C98246') + P('M4 9h24v5H4zM4 22h24v5H4z', E.te) + S('M9 11.500v.1M23 11.500v.1M9 24.500v.1M23 24.500v.1', 2.2),
  ship: P('M15 4c7 4 10 9 10 16H15z', E.ar) + P('M13 8v12H5c1-5 4-9 8-12z', E.ro) + S('M14 3v19', 2.2, E.te) + P('M2 21h28c-2 5-5 7-8 7H9c-4 0-6-3-7-7z', E.te),
  engine: P('M3 22h26v4H3z', E.te) + P('M10 22L16 8l6 14h-4l-2-6-2 6z', E.te) + S('M27 5L8 17', 3, E.te) + S('M27 3.800L7.500 16M27.600 6.200L8.800 18', 1.4) + P('M4 14h7v6H4z', E.nl) + C(8, 27, 3, E.or) + C(24, 27, 3, E.or),
  // --- small glyphs (single colour)
  pause: F('M8 5h6v22H8zM18 5h6v22h-6z'), x: F('M8 4.500L16 12.500l8-8 3.500 3.500-8 8 8 8-3.500 3.500-8-8-8 8L4.500 24l8-8-8-8z'),
  plus: F('M13.500 5h5v8.500H27v5h-8.500V27h-5v-8.500H5v-5h8.500z'), minus: F('M5 13.500h22v5H5z'),
  up: F('M4 18L16 5l12 13h-8v9h-8v-9z'),
  go: F('M12 4l13 12-13 12v-8H5v-8h7z')
};
export const icon = (n, s = 28, c = '') => `<svg class="ic ${c}" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">${ICONS[n] || ''}</svg>`;

// Battlements of the bottom wall, one tile per crenel style of the fief: [tile width, path] on an 18 px strip.
export const MERLONS = {
 "flat": [
  40,
  "M0 18V15H10V0H30V15H40V18z"
 ],
 "gabled": [
  40,
  "M0 18V15H10V6L20 0 30 6V15H40V18z"
 ],
 "swallowtail": [
  46,
  "M0 18V16H7V0L19 8 31 0V16H46V18z"
 ],
 "double": [
  60,
  "M0 18V15H10V0H50V15H60V18z"
 ],
 "tworow": [
  40,
  "M0 18V7H7V15H10V0H30V15H33V7H40V18z"
 ]
};

// Standards by role (D-STANDARDS-261214): infantry gonfalon with a sword, levies with a pennon, archers forked, knights long.
const CLOTH = { fanti: 'M15 9H53V46L43.500 38 34 47 24.500 38 15 46Z', leva: 'M13 8L62 23 13 38Z', arcl: 'M13 8L61 13 43 23 61 33 13 38Z', arc: 'M13 8H60L48 22 60 36H13Z', armi: 'M13 8H54V38H13Z', cav: 'M13 8C34 8 46 13 64 14 57 19 57 25 64 30 46 32 34 38 13 38Z' };
const BADGE = { fanti: 'M34 13l2.500 3v12h5v3h-5v6h-5v-6h-5v-3h5V16z', leva: 'M19 23l8-4.500 9 4.500-9 4.500z', arcl: 'M18 21.500h13v-4l8 5.500-8 5.500v-4H18z', arc: 'M18 20.500h13v-4l8 5.500-8 5.500v-4H18z', armi: 'M31 35V14l-6 3c-1 4 1 7 6 8M31 14l3-4 3 4v5h4v3h-4v13z', cav: 'M20 32v-8c0-5 3-8 7-8l1.500-3 2.500 3.500c3 1.500 5 4 6 7l-3.500 2-4-2-1.500 2.500 2 6z' };
export const standard = (k, w = 64) => `<svg width="${w}" height="${w * 76 / 68}" viewBox="0 0 68 76" aria-hidden="true"><path d="M10 74V5" stroke="#15171A" stroke-width="4.600" stroke-linecap="round"/><path d="M10 74V5" stroke="#B0672F" stroke-width="2.800" stroke-linecap="round"/>${k === 'fanti' ? '<path d="M9 9H56" stroke="#15171A" stroke-width="3.600" stroke-linecap="round"/>' : ''}<clipPath id="st${k}${w}"><path d="${CLOTH[k]}"/></clipPath><g clip-path="url(#st${k}${w})"><rect width="68" height="60" fill="var(--t1)"/><path d="${k === 'fanti' ? 'M34 0H68V60H34Z' : 'M0 23H68V60H0Z'}" fill="var(--t2)"/></g><path d="${CLOTH[k]}" fill="none" stroke="#15171A" stroke-width="1.400" stroke-linejoin="round"/><path d="${BADGE[k]}" fill="#F6F6F2" stroke="#15171A" stroke-width="1.200" stroke-linejoin="round"/></svg>`;
const g24b = b => `<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`, dots = p => g24b(p.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.900" fill="currentColor" stroke="none"/>`).join(''));
export const STANCE = [['hold', 'Tieni: fermi sul posto', g24b('<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>')], ['defensive', 'Difesa: fermi, contro-caricano chi si avvicina', g24b('<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M12 8v7M9 12l3 3 3-3"/>')], ['aggressive', 'Assalto: cercano il nemico, caricano, inseguono', g24b('<path d="M5 19L17 7M14 6h4v4M19 19L7 7M10 6H6v4"/>')], ['elusive', 'Elusiva: ripiegano se la mischia si avvicina', g24b('<path d="M19 12H6M11 7l-5 5 5 5"/>')]];
export const FORMS = [['line', 'Linea: tirano tutti gli arcieri; si sfonda facilmente', dots([[3, 12], [7.5, 12], [12, 12], [16.5, 12], [21, 12]])], ['block', 'Blocco: il morale si logora meno', dots([[6, 7], [12, 7], [18, 7], [6, 12], [12, 12], [18, 12], [6, 17], [12, 17], [18, 17]])], ['column', 'Colonna: marcia più veloce; debole sui fianchi', dots([[9, 4], [15, 4], [9, 9.3], [15, 9.3], [9, 14.6], [15, 14.6], [9, 20], [15, 20]])], ['wedge', 'Cuneo, per la cavalleria: carica più violenta; debole sui fianchi', dots([[12, 5], [8.5, 10], [15.5, 10], [5, 15], [12, 15], [19, 15], [3, 20], [21, 20]])], ['square', 'Quadrato', dots([[5, 5], [12, 5], [19, 5], [5, 12], [19, 12], [5, 19], [12, 19], [19, 19]])], ['loose', 'Sciolta', dots([[4, 6], [13, 4], [20, 9], [8, 12], [16, 15], [5, 19], [12, 20], [20, 20]])]];
