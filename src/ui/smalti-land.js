// The land of a new game as a small painted model (smalti-entry.js, D-UI-SMALTI-261224). It paints what the game
// itself generated: the hills, woods and water of State, not a stand-in. Colours are those of the approved mockup.
const HERE = new URL('.', import.meta.url), N = 512;   // N: samples along a side of the land
// Three tones of grass for each land, light to dark.
const GRASS = {
  plains: [[139, 149, 72], [122, 135, 62], [100, 115, 52]], hills: [[150, 147, 80], [134, 132, 68], [113, 115, 57]],
  forest: [[118, 137, 66], [101, 122, 56], [83, 104, 48]], swamp: [[128, 138, 82], [112, 123, 70], [95, 107, 60]]
};
const TREES = [['tree_01_tonda', '#4F6A35'], ['tree_02_affusolata', '#5C7A3C'], ['tree_07_asimmetrica', '#476132']];

const random = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let trees = null;
const loadTrees = () => trees ||= Promise.all(TREES.map(async ([name, green]) => {
  try {
    const svg = (await (await fetch(new URL('../assets/forest/' + name + '.svg', HERE))).text()).replace(/#3B5174/gi, green), im = new Image();
    im.src = 'data:image/svg+xml,' + encodeURIComponent(svg); await im.decode();
    const c = document.createElement('canvas'); c.width = c.height = 128; c.getContext('2d').drawImage(im, 0, 0, 128, 128); return c;
  } catch { return null; }
}));

// One sheet per question (what covers the ground, how high it is, where the woods are), one sample per point.
function sheet(paint) {
  const c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true }); g.scale(N / WORLD, N / WORLD); g.lineCap = g.lineJoin = 'round'; paint(g);
  return g.getImageData(0, 0, N, N).data;
}
const outline = f => f.points?.length > 2 ? f.points : Array.from({ length: 32 }, (_, i) => {
  const t = i * Math.PI / 16, a = Number(f.angle) || 0, x = Math.cos(t) * (f.rx || f.radius || 2), y = Math.sin(t) * (f.ry || f.rx || f.radius || 2);
  return { x: f.x + x * Math.cos(a) - y * Math.sin(a), y: f.y + x * Math.sin(a) + y * Math.cos(a) };
});
function area(g, points, holes, fill, shore = 0) {
  g.beginPath();
  for (const ring of [points, ...(holes || []).filter(h => h.length > 2)]) { ring.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath(); }
  if (shore) { g.strokeStyle = '#C4B080'; g.lineWidth = shore; g.stroke(); }
  g.fillStyle = fill; g.fill('evenodd');
}
function line(g, points, colour, width) { g.beginPath(); points.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.strokeStyle = colour; g.lineWidth = width; g.stroke(); }

// Paints State's land on the canvas, width × .58 width. Trees arrive with their pictures (the promise).
export async function paintLand(canvas, width) {
  const seed = State.seed, biome = State.biome, art = await loadTrees();
  if (State.seed !== seed || State.biome !== biome) return false;   // another land was asked for while the trees were loading
  const env = State.environment || [], woods = env.filter(f => f.type === 'forest');
  const cover = sheet(g => {
    for (const f of woods) area(g, outline(f), f.holes, '#5C7238');
    for (const f of env) if (f.type === 'pond' && f.waterBodyKind === 'marsh') area(g, outline(f), f.holes, '#65704A');
    for (const f of env) if (f.type === 'sea' || f.type === 'pond' && f.waterBodyKind !== 'marsh') area(g, outline(f), f.holes, '#355E63', 1.6);
    const streams = env.filter(f => (f.type === 'stream' || f.type === 'river') && f.points?.length > 1), w = f => Math.max(1.5, Number(f.width) || 1);
    for (const f of streams) line(g, f.points, '#C4B080', w(f) + 1.4);
    for (const f of streams) line(g, f.points, '#355E63', w(f));
  });
  const relief = sheet(g => { for (const hill of State.relief?.hills || []) for (const level of hill.levels || []) if (level.top?.length > 2) { const v = 40 * level.level; area(g, level.top, null, `rgb(${v},${v},${v})`); } });
  const wood = sheet(g => { for (const f of woods) area(g, outline(f), f.holes, '#fff'); });
  const rnd = random(seed), tone = sheet(g => {
    const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = c.height = 14;
    for (let i = 0; i < 196; i++) { const v = Math.round(rnd() * 255); k.fillStyle = `rgb(${v},${v},${v})`; k.fillRect(i % 14, i / 14 | 0, 1, 1); }
    g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, WORLD, WORLD);
  });
  const at = (u, v) => 4 * ((v * N | 0) * N + (u * N | 0)), high = (u, v) => u > 0 && v > 0 && u < 1 && v < 1 ? Math.round(relief[at(u, v)] / 40) : 0;
  let top = 0; for (let i = 0; i < relief.length; i += 4) if (relief[i] > top) top = relief[i];
  top = Math.round(top / 40);

  const W = width, H = Math.round(W * .58), A = W / 2 - 4, ox = W / 2, oy = W * .06, edge = W * .009, hp = A * .03, grass = GRASS[biome] || GRASS.plains;
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d'), im = g.createImageData(W, H), D = im.data;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
    const a = (x - ox) / A, b = 2 * (y - oy) / A;
    let u = (a + b) / 2, v = (b - a) / 2, c = null, light = 1, found = false;
    // From the highest step down: its top, or its front.
    for (let l = top; l && !c && !found; l--) {
      const e = l * hp / A;
      if (high(u + e, v + e) >= l) { u += e; v += e; light = 1 + .06 * l; found = true; break; }
      for (let q = .75; q >= 0; q -= .25) { const f = (l - 1 + q) * hp / A; if (high(u + f, v + f) >= l) { c = [112 + q * 34, 103 + q * 32, 90 + q * 26]; break; } }
    }
    if (!c) {
      if (u < 0 || v < 0 || u >= 1 || v >= 1) {   // the cut side of the model
        const f = edge / A, uu = u - f, vv = v - f;
        if (uu >= 0 && vv >= 0 && uu < 1 && vv < 1) { const right = u >= 1; D[i] = right ? 70 : 52; D[i + 1] = right ? 54 : 40; D[i + 2] = right ? 38 : 28; D[i + 3] = 255; }
        continue;
      }
      const k = at(u, v), t = tone[k];
      c = cover[k + 3] > 127 ? [cover[k], cover[k + 1], cover[k + 2]] : t < 108 ? grass[2] : t < 150 ? grass[1] : grass[0];
    }
    D[i] = c[0] * light; D[i + 1] = c[1] * light; D[i + 2] = c[2] * light; D[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const M = 66, size = A * .04; g.imageSmoothingQuality = 'high';
  for (let s = 0; s < 2 * M; s++) for (let i = Math.max(0, s - M + 1); i <= Math.min(s, M - 1); i++) {
    const j = s - i, ju = rnd(), jv = rnd(), kd = rnd(), u = (i + .2 + ju * .6) / M, v = (j + .2 + jv * .6) / M;
    if (wood[at(u, v) + 3] < 128) continue;
    const tree = art[Math.floor(kd * art.length)], q = size * (.8 + kd * .4);
    if (tree) g.drawImage(tree, ox + (u - v) * A - q / 2, oy + (u + v) * A / 2 - high(u, v) * hp - q * .93, q, q);
  }
  return true;
}
