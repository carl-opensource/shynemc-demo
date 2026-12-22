import { T, COLS, TILE, rng, buildAtlas, isoIcon } from './tex.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const atlas = buildAtlas(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
let S = 3; // CSS px per art px

/* ---------- drawing helpers ---------- */
const SOFT = new Set(['leaf', 'spruce', 'pink', 'lilac', 'wheat', 'tuft', 'vTuft', 'cane', 'fGold', 'fPink', 'crystal', 'glass']);
class Grid {
  constructor() { this.fg = new Map(); this.bg = new Map(); this.lights = []; }
  set(x, y, t) { this.fg.set(x + ',' + y, [x, y, t]); }
  back(x, y, t) { this.bg.set(x + ',' + y, [x, y, t]); }
  del(x, y) { this.fg.delete(x + ',' + y); }
  has(x, y) { const b = this.fg.get(x + ',' + y); return b && !SOFT.has(b[2]); }
  rect(x0, y0, x1, y1, t, layer = 'set') { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this[layer](x, y, typeof t === 'function' ? t(x, y) : t); }
  draw(g, ox = 0, oy = 0) {
    const tile = (t, x, y) => { const i = TILE[t]; g.drawImage(atlas, (i % COLS) * T, (i / COLS | 0) * T, T, T, ox + x * T, oy + y * T, T, T); };
    for (const [x, y, t] of this.bg.values()) { tile(t, x, y); g.fillStyle = 'rgba(20,6,48,.6)'; g.fillRect(ox + x * T, oy + y * T, T, T); }
    for (const [x, y, t] of this.fg.values()) {
      tile(t, x, y); if (SOFT.has(t)) continue;
      const X = ox + x * T, Y = oy + y * T;
      if (!this.has(x, y - 1)) { g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(X, Y, T, 1); }
      if (!this.has(x, y + 1)) { g.fillStyle = 'rgba(14,4,36,.4)'; g.fillRect(X, Y + T - 2, T, 2); }
      if (!this.has(x + 1, y)) { g.fillStyle = 'rgba(14,4,36,.28)'; g.fillRect(X + T - 1, Y, 1, T); }
    }
  }
}
// Darkness in 4px cells, opened up around each light.
function shade(g, W, H, base, lights) {
  const c = 4;
  for (let y = 0; y < H; y += c) for (let x = 0; x < W; x += c) {
    let l = 0; for (const [a, b, r, k = 1] of lights) { const d = Math.hypot(x - a, y - b) / r; if (d < 1) l += (1 - d) * k; }
    const o = (typeof base === 'function' ? base(x, y) : base) * (1 - Math.min(1, l * 1.15));
    if (o > .02) { g.fillStyle = `rgba(16,5,42,${(Math.round(o * 14) / 14).toFixed(2)})`; g.fillRect(x, y, c, c); }
  }
}
function person(g, x, y, c, { dir = 1, step = 0, swing = 0, sword } = {}) {
  const r = (a, b, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x + (dir > 0 ? a : -a - w)), Math.round(y + b), w, h); };
  r(-3 + step, -10, 3, 10, c.legs); r(0 - step, -10, 3, 10, c.legs2 || c.legs);
  r(-3, -20, 6, 10, c.shirt); r(-4, -28, 8, 8, c.skin); r(-4, -29, 8, 3, c.hair); r(-4, -28, 2, 6, c.hair);
  r(2, -25, 1, 2, '#1c0f2e');
  if (sword) {
    const up = swing > .5; r(1, -19, up ? 7 : 3, 3, c.skin);
    if (up) { r(8, -20, 2, 5, '#7a4a22'); r(10, -19, 12, 3, sword); r(10, -19, 12, 1, '#fff'); }
    else { r(3, -21, 5, 2, '#7a4a22'); for (let i = 0; i < 11; i++) r(5 + (i >> 1), -23 - i, 3, 1, i % 3 ? sword : '#fff'); }
  } else r(-1, -19, 3, 9, c.skin);
}
const PAL = { a: { skin: '#e8b088', hair: '#4a2b18', shirt: '#8b3dff', legs: '#33206b', legs2: '#281858' }, b: { skin: '#c98a5e', hair: '#1d1424', shirt: '#c92a3b', legs: '#3b3140', legs2: '#2e2633' }, c: { skin: '#f0c19c', hair: '#c9762b', shirt: '#2bb5a8', legs: '#38507f', legs2: '#2c4069' } };
function animal(g, x, y, body, face, dir, step) {
  const r = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x + (dir > 0 ? a : -a - w)), y + b, w, h); };
  r(-7 + step, -5, 3, 5, face); r(4 - step, -5, 3, 5, face); r(-9, -14, 17, 10, body); r(-9, -6, 17, 2, 'rgba(20,6,48,.2)'); r(6, -17, 7, 7, face); r(11, -15, 1, 2, '#1c0f2e');
}
function cloud(g, x, y, k, a) {
  g.fillStyle = `rgba(226,196,255,${a})`; x = Math.round(x);
  g.fillRect(x, y, 60 * k, 8); g.fillRect(x + 8 * k, y - 8, 36 * k, 8); g.fillRect(x + 20 * k, y - 16, 14 * k, 8); g.fillStyle = `rgba(150,100,220,${a * .7})`; g.fillRect(x + 4, y + 8, 48 * k, 4);
}
const clouds = (list) => (g, t, W) => list.forEach(([x, y, k, a, v]) => cloud(g, ((x * W + t * v) % (W + 80 * k)) - 70 * k, y, k, a));
function tree(G, x, y, h, leaf, log = 'logSide', r = 2) {
  for (let i = 0; i < h; i++) G.set(x, y - i, log);
  for (let j = -r; j <= 1; j++) for (let i = -r; i <= r; i++) if (Math.abs(i) + Math.max(0, -j) <= r + (j > -1 ? 0 : .5)) { if (!(i === 0 && j === 1)) G.set(x + i, y - h + j, leaf); }
}
function spruce(G, x, y) { for (let i = 0; i < 2; i++) G.set(x, y - i, 'logSide'); [2, 1, 2, 1, 0].forEach((w, k) => { for (let i = -w; i <= w; i++) G.set(x + i, y - 2 - k, 'spruce'); }); }
function isle(G, x0, x1, y, depth, top, side, stone, seed) {
  const r = rng(seed), m = (x0 + x1) / 2, h = (x1 - x0) / 2 + .6;
  for (let x = x0; x <= x1; x++) { const d = Math.max(1, Math.round(depth * (1 - ((x - m) / h) ** 2) + r() * 1.2 - .4)); for (let k = 0; k < d; k++) G.set(x, y + k, k === 0 ? top : k < 2 ? side : stone); }
}

/* ---------- crowned S, redrawn in blocks from the server logo ---------- */
const SMAP = ['..#########', '.##########', '###########', '####.......', '####.......', '#########..', '.##########', '..#########', '.......####', '.......####', '###########', '##########.', '#########..'];
const CROWN = ['.....o.....', '.....g.....', 'o...ggg...o', 'g...gpg...g', 'gg.ggggg.gg', 'ggggggggggg', 'gpgggpgggpg', 'ggggggggggg'];
function monument() {
  const b = 9, d = 9, c = mk(11 * b + d + 14, 13 * b + d + 62), g = c.getContext('2d'), r = rng(42), oy = 58;
  const pal = ['#8b3dff', '#7a2cf0', '#9d58ff', '#a867ff', '#b983ff', '#7226e4'];
  const each = f => SMAP.forEach((row, y) => [...row].forEach((ch, x) => ch === '#' && f(x * b + 4, y * b + oy, x, y)));
  for (let k = d; k > 0; k--) each((x, y) => { g.fillStyle = k > d - 1 ? '#1b0845' : k % 3 ? '#3f1391' : '#4a19a8'; g.fillRect(x + k, y + k, b, b); });
  each((x, y, i, j) => {
    g.fillStyle = pal[r() * pal.length | 0]; g.fillRect(x, y, b, b);
    g.fillStyle = pal[r() * pal.length | 0]; for (let q = 0; q < b; q++) g.fillRect(x + q, y, 1, b - q);
    const at = (a, e) => SMAP[e]?.[a] === '#'; g.fillStyle = '#e6d0ff';
    if (!at(i, j - 1)) g.fillRect(x, y, b, 2); if (!at(i - 1, j)) g.fillRect(x, y, 2, b);
  });
  const q = 7, cx = 14, cy = 6, col = { g: '#ffc52e', o: '#ffe98a', p: '#8b3dff' };
  const cr = f => CROWN.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && f(x * q + cx, y * q + cy, ch, x, y)));
  for (let k = 5; k > 0; k--) cr((x, y) => { g.fillStyle = k > 4 ? '#4a2604' : '#a8660a'; g.fillRect(x + k, y + k, q, q); });
  cr((x, y, ch, i, j) => { g.fillStyle = col[ch]; g.fillRect(x, y, q, q); const at = CROWN[j - 1]?.[i]; if (!at || at === '.') { g.fillStyle = '#fff3bf'; g.fillRect(x, y, q, 2); } if (ch === 'p') { g.fillStyle = '#d9b8ff'; g.fillRect(x + 1, y + 1, 2, 2); } });
  return c;
}
const MON = monument();

/* ---------- scenes: build() paints the static layer, the returned function animates ---------- */
const scenes = {
  hero(g, W, H, A, N) {
    const r = rng(7), stars = Array.from({ length: W * H / 900 | 0 }, () => [r() * W | 0, r() * H * .9 | 0, r() * 6]).filter(([x, y]) => x < N.x - 6 || x > N.x + N.w || y < N.y - 6 || y > N.y + N.h);
    const isl = mk(13 * T, 11 * T), G = new Grid(); isle(G, 0, 12, 4, 6, 'vSide', 'vDirt', 'vStone', 5);
    tree(G, 1, 3, 2, 'pink', 'whiteLog', 1); tree(G, 11, 3, 2, 'lilac', 'whiteLog', 1); G.set(2, 3, 'vTuft'); G.set(10, 3, 'crystal'); G.set(9, 3, 'fGold'); G.draw(isl.getContext('2d'));
    const far = mk(6 * T, 6 * T), F = new Grid(); isle(F, 0, 5, 3, 3, 'vSide', 'vDirt', 'vStone', 9); tree(F, 2, 2, 1, 'lilac', 'whiteLog', 1); F.draw(far.getContext('2d'));
    const cl = clouds([[.1, H * .2 | 0, 1.1, .16, 1.4], [.62, H * .12 | 0, 1.5, .13, 1], [.35, H * .86 | 0, 2, .2, 2], [.9, H * .8 | 0, 1.6, .2, 1.6]]);
    const ax = A.x + A.w / 2 | 0, base = Math.min(H - 92, A.y + A.h / 2 + 62 | 0);
    return (g, t) => {
      stars.forEach(([x, y, p]) => { g.fillStyle = `rgba(255,240,255,${.35 + .5 * Math.max(0, Math.sin(t * .8 + p))})`; g.fillRect(x, y, p > 5 ? 2 : 1, p > 5 ? 2 : 1); });
      g.globalAlpha = W < 300 ? 0 : .55; g.drawImage(far, W - 74, base - 196 + Math.round(Math.sin(t * .5 + 2) * 2), 64, 64); g.globalAlpha = 1;
      const y = base + Math.round(Math.sin(t * .7) * 3), cubes = front => { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + t * .22, z = Math.sin(a); if ((z > 0) !== front) continue; const s = 3 + (i * 7 % 4) + (z > 0 ? 1 : 0); g.fillStyle = z > 0 ? (i % 5 ? '#d9b8ff' : '#ffc52e') : '#6a35c0'; g.fillRect(ax + Math.cos(a) * 98 | 0, y - 74 + z * 20 + Math.cos(a) * 22 | 0, s, s); } };
      cubes(false); g.drawImage(isl, ax - 6.5 * T | 0, y - 4 * T); g.drawImage(MON, ax - 58, y - MON.height + 6); cubes(true); cl(g, t, W);
    };
  },
  sky(g, W, H, A) {
    const G = new Grid(), n = Math.max(12, Math.min(18, A.w / T | 0)), ox = A.x + (A.w - n * T) / 2 | 0, oy = A.y + A.h / 2 - 8 | 0;
    isle(G, 0, 6, 0, 4, 'grassSide', 'dirt', 'stone', 3); tree(G, 1, -1, 3, 'leaf'); G.set(4, -1, 'chest'); G.set(3, -1, 'fGold'); 
    G.rect(7, 0, n - 6, 0, 'planks'); isle(G, n - 5, n - 1, 0, 3, 'cobble', 'cobble', 'stone', 8);
    G.set(n - 5, -1, 'cobble'); G.set(n - 1, -1, 'cobble'); G.set(n - 2, -1, 'lava'); G.set(n - 4, -1, 'water'); G.set(n - 3, -1, 'oreEm');
    const small = new Grid(); isle(small, 0, 4, 0, 2, 'grassSide', 'dirt', 'stone', 4); [0, 1, 3, 4].forEach(x => small.set(x, -1, 'wheat')); small.set(2, 0, 'water');
    const cl = clouds([[.2, H * .16 | 0, 1.4, .16, 1.6], [.75, H * .84 | 0, 2, .2, 1.8]]);
    G.draw(g, ox, oy); small.draw(g, ox + (n * T) / 2 - 20 | 0, oy - 92 < A.y ? A.y + 24 : oy - 92);
    return (g, t) => {
      for (let i = 0; i < 90; i += 2) { g.fillStyle = (i + (t * 14 | 0)) % 10 < 4 ? '#9accff' : '#4b98f7'; g.fillRect(ox + 6 * T + 17, oy + i + 16, 7, 2); }
      g.fillStyle = '#4b98f7'; g.fillRect(ox + 6 * T + 17, oy + 14, 7, 4);
      person(g, ox + 5.6 * T, oy, PAL.c); cl(g, t, W);
    };
  },
  smp(g, W, H, A) {
    const G = new Grid(), cols = Math.ceil(W / T), gy = Math.ceil(H / T) - 3, r = rng(21), a0 = A.x / T | 0, an = A.w / T | 0;
    const hc = a0 + Math.max(0, (an - 9) / 2 | 0) + (an > 13 ? 2 : 0), ht = x => { const flat = x >= hc - 2 && x <= hc + 10; return flat ? 0 : Math.max(0, Math.round(Math.sin(x * .33 + 1) * 1.5 + Math.sin(x * .13) * 1.3)); };
    // distant hills
    [['#9a4fd6', .055, 46, 30], ['#7a36bd', .08, 26, 22]].forEach(([c, f, b, a]) => { g.fillStyle = c; for (let x = 0; x < W; x += 4) { const h = Math.round((b + 20 + Math.sin(x * f * .4) * a + Math.sin(x * f) * 6) / 4) * 4; g.fillRect(x, gy * T - h, 4, H); } });
    for (let x = 0; x < cols; x++) { const y = gy - ht(x); for (let k = y; k < gy + 4; k++) G.set(x, k, k === y ? 'grassSide' : 'dirt'); if (r() < .3 && (x < hc - 1 || x > hc + 9)) G.set(x, y - 1, ['tuft', 'fGold', 'fPink', 'tuft'][r() * 4 | 0]); }
    const plant = (x, f) => { if (x > 1 && x < cols - 2 && (x < hc - 3 || x > hc + 10)) f(G, x, gy - ht(x) - 1); };
    [hc - 5, hc - 14, hc + 18, hc - 24].forEach(x => plant(x, spruce)); [hc + 13, hc - 9, hc - 19].forEach(x => plant(x, (G, x, y) => tree(G, x, y, 3, 'leaf')));
    const y = gy - 1; G.rect(hc, y - 3, hc + 8, y, 'planks'); for (const x of [hc, hc + 8]) G.rect(x, y - 3, x, y, 'logSide');
    for (let k = 0; k < 4; k++) G.rect(hc - 1 + k, y - 4 - k, hc + 9 - k, y - 4 - k, 'roof'); G.rect(hc + 2, y - 2, hc + 3, y - 2, 'window'); G.set(hc + 6, y - 2, 'window');
    G.rect(hc + 5, y - 1, hc + 5, y, 'logSide'); G.set(hc + 4, y - 5, 'window'); G.set(hc - 2, y, 'logSide'); G.set(hc - 2, y - 1, 'lantern'); G.draw(g);
    const Y = gy * T;
    return (g, t) => {
      const w = Math.sin(t * .25), d = Math.cos(t * .25) > 0 ? 1 : -1, s = (t * 3 | 0) % 2;
      animal(g, (hc + 3) * T + w * 34, Y, '#f4eefb', '#d9b9a0', d, s); animal(g, (hc + 9.6) * T - w * 12, Y, '#ffa3c0', '#f786a8', -d, s);
      for (let i = 0; i < 4; i++) { const k = (t * .25 + i / 4) % 1; g.fillStyle = `rgba(255,240,255,${.45 * (1 - k)})`; g.fillRect((hc + 6) * T + Math.sin(k * 5 + i) * 5 | 0, Y - 8.2 * T - k * 40 | 0, 6 + k * 4, 6 + k * 4); }
    };
  },
  pvp(g, W, H, A, N) {
    const G = new Grid(), cols = Math.ceil(W / T), rows = Math.ceil(H / T), r = rng(33), ores = ['oreDia', 'oreGold', 'oreEm'];
    for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) G.set(x, y, y < 2 + Math.sin(x * .9) ? 'dirt' : r() < .045 && (x * T + T < N.x || x * T > N.x + N.w || y * T + T < N.y || y * T > N.y + N.h) ? ores[r() * 3 | 0] : 'stone');
    const n = Math.min(20, A.w / T | 0), x0 = Math.round((A.x + (A.w - n * T) / 2) / T), x1 = x0 + n - 1, h = Math.min(11, A.h / T | 0), y1 = Math.round((A.y + A.h / 2) / T + h / 2) - 1, y0 = y1 - h + 1, L = [];
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { if (y < y1 - 1) { G.del(x, y); G.back(x, y, 'brick'); } else G.set(x, y, 'brick'); }
    for (const x of [x0 + 1, x1 - 1]) { G.set(x, y1 - 1, 'lava'); G.set(x === x0 + 1 ? x - 1 : x + 1, y1 - 1, 'lava'); L.push([x * T + 8, (y1 - 1) * T, 110, 1]); }
    const m = (x0 + x1) / 2; for (const x of [Math.floor(m - 3.5), Math.ceil(m + 3.5)]) { G.rect(x, y0, x, y0 + 2, 'red'); }
    for (const x of [Math.floor(m), Math.ceil(m)]) { G.set(x, y0, 'lantern'); L.push([x * T + 8, y0 * T + 8, 150, .7]); }
    [[0, 0, 'oreDia'], [1, 0, 'oreGold'], [0, 1, 'oreGold']].forEach(([a, b, t]) => { G.set(x0 + 2 + a, y1 - 2 - b, t); G.set(x1 - 2 - a, y1 - 2 - b, t === 'oreGold' ? 'oreEm' : t); });
    G.draw(g); shade(g, W, H, (x, y) => Math.min(.72, .15 + y / 90), L);
    const Y = (y1 - 1) * T, X = (m + .5) * T;
    return (g, t) => {
      const k = t % 2.4, a = k < .25, b = k > 1.2 && k < 1.45, sway = Math.round(Math.sin(t * 2.6) * 2);
      person(g, X - 14 + (a ? 4 : 0) - (b ? 4 : 0) + sway, Y, PAL.a, { dir: 1, swing: a ? 1 : 0, sword: '#5ef2ea', step: a ? 2 : 0 });
      person(g, X + 14 - (b ? 4 : 0) + (a ? 4 : 0) + sway, Y, PAL.b, { dir: -1, swing: b ? 1 : 0, sword: '#ffc52e', step: b ? 2 : 0 });
      for (let i = 0; i < 14; i++) { const q = (t * .22 + i * .37) % 1; g.fillStyle = `rgba(255,${150 + i * 6},50,${1 - q})`; g.fillRect((i % 2 ? x0 : x1 - 1) * T + (i * 11 % 30) + Math.sin(q * 6 + i) * 4 | 0, Y - q * 70 | 0, 2, 2); }
    };
  },
  join(g, W, H, A) {
    const G = new Grid(), r = rng(51); for (let x = 0; x < W / T; x++) for (let y = 0; y < H / T; y++) G.set(x, y, r() < .12 ? 'vStone' : r() < .02 ? 'oreDia' : 'stone');
    const x0 = Math.round((A.x + A.w / 2) / T) - 3, y0 = Math.round((A.y + A.h / 2) / T) - 5;
    for (let x = x0 - 2; x < x0 + 8; x++) for (let y = y0 - 1; y < y0 + 9; y++) { G.del(x, y); G.back(x, y, 'vStone'); }
    G.rect(x0, y0, x0 + 5, y0 + 8, 'obsidian'); G.rect(x0 + 1, y0 + 1, x0 + 4, y0 + 7, 'am3'); G.rect(x0 - 2, y0 + 8, x0 + 7, y0 + 8, 'quartz');
    G.set(x0 - 1, y0 + 7, 'crystal'); G.set(x0 + 6, y0 + 7, 'crystal'); G.draw(g);
    const px = (x0 + 1) * T, py = (y0 + 1) * T; shade(g, W, H, .74, [[px + 32, py + 56, 150, 1.3]]);
    return (g, t) => {
      for (let y = 0; y < 112; y += 4) for (let x = 0; x < 64; x += 4) { const n = Math.sin(x * .09 + t * .8 + Math.sin(y * .07 - t * .6) * 2.2) + Math.sin(y * .11 + t * .5); g.fillStyle = n > 1.1 ? '#d9a8ff' : n > .4 ? '#a34dff' : n > -.5 ? '#7a22e6' : '#5410b8'; g.fillRect(px + x, py + y, 4, 4); }
      person(g, px - 34, py + 112, PAL.a);
    };
  },
  rules(g, W, H) {
    const G = new Grid(), cols = Math.ceil(W / T), rows = Math.ceil(H / T), L = [];
    for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) { if (y === 0 || y === rows - 1) G.set(x, y, 'planks'); else if (x % 7 === 0) G.set(x, y, 'logSide'); else if (y % 5 === 0) G.set(x, y, 'planks'); else G.back(x, y, 'books'); }
    for (let x = 3; x < cols; x += 7) { G.set(x, 1, 'lantern'); L.push([x * T + 8, 24, 130, .8]); } G.draw(g); shade(g, W, H, .6, L);
  },
  help(g, W, H) {
    const G = new Grid(), r = rng(71), cols = Math.ceil(W / T), rows = Math.ceil(H / T), L = [];
    for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) { const e = Math.min(x, cols - 1 - x) + Math.sin(y * .8) * 1.4 + (W < 300 ? 2.4 : 0), c = y / rows; if (e < 1.6 + c * 1.5) G.set(x, y, 'obsidian'); else if (e < 2.8 + c * 1.5) G.set(x, y, ['am1', 'am2', 'am3'][r() * 3 | 0]); else G.back(x, y, 'obsidian'); }
    G.rect(0, rows - 2, cols, rows - 1, (x, y) => y === rows - 1 ? 'black' : r() < .3 ? 'am1' : 'obsidian');
    for (let x = 4; x < cols - 4; x++) if (r() < .3 && !G.has(x, rows - 3)) { G.set(x, rows - 3, 'crystal'); L.push([x * T + 8, (rows - 3) * T + 8, 60, .6]); }
    G.draw(g); shade(g, W, H, .42, [...L, [0, H * .5, 90, .6], [W, H * .5, 90, .6]]);
  },
};

/* ---------- layout ---------- */
const live = [];
function layout() {
  S = innerWidth < 1100 ? 2 : innerWidth > 1700 ? 4 : 3;
  live.length = 0; const unit = T * S;
  $$('[data-scene]').forEach(el => { el.style.height = ''; el.style.height = Math.ceil(el.offsetHeight / unit) * unit + 'px'; });
  $$('[data-scene]').forEach(el => {
    const c = $('canvas', el), W = Math.ceil(el.clientWidth / S), H = el.offsetHeight / S;
    c.width = W; c.height = H; c.style.width = W * S + 'px'; c.style.height = H * S + 'px';
    const a = $('.art', el), q = el.getBoundingClientRect(), p = a ? a.getBoundingClientRect() : q;
    const A = { x: (p.left - q.left) / S, y: (p.top - q.top) / S, w: p.width / S, h: p.height / S };
    const n = ($('.txt', el) || el).getBoundingClientRect(), N = { x: (n.left - q.left) / S, y: (n.top - q.top) / S, w: n.width / S, h: n.height / S };
    const st = mk(W, H), dyn = scenes[el.dataset.scene](st.getContext('2d'), W, H, A, N), g = c.getContext('2d');
    const paint = t => { g.clearRect(0, 0, W, H); g.drawImage(st, 0, 0); dyn && dyn(g, t, W); };
    paint(0); if (dyn && !still) live.push({ el, paint });
  });
  const up = $('#above'), sc = $('#dusk'), W = Math.ceil(up.clientWidth / S), H = Math.ceil(up.offsetHeight / S); sc.width = W; sc.height = H;
  // Ordered dither between flat colours: the sky fades like old game art.
  const stops = [[0, '#170a3c'], [.18, '#251055'], [.36, '#37187a'], [.54, '#4d219b'], [.7, '#6529b5'], [.8, '#8437cb'], [.88, '#b14fd9'], [.94, '#e277d0'], [1, '#ffb0bd']].map(([p, h]) => [p, [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))]);
  const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], im = new ImageData(W, H); let k = 0;
  for (let y = 0; y < H; y++) { const v = y / H; let i = 0; while (i < stops.length - 2 && stops[i + 1][0] < v) i++; const f = (v - stops[i][0]) / (stops[i + 1][0] - stops[i][0]); for (let x = 0; x < W; x++) { const c = stops[i + (f > (BY[(y % 4) * 4 + x % 4] + .5) / 16 ? 1 : 0)][1]; im.data[k++] = c[0]; im.data[k++] = c[1]; im.data[k++] = c[2]; im.data[k++] = 255; } }
  sc.getContext('2d').putImageData(im, 0, 0);
}
let lw = 0, tm; const relayout = () => { if (innerWidth !== lw) { lw = innerWidth; layout(); } };
addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(relayout, 120); });
document.fonts.ready.then(relayout);
let last = 0; const loop = ms => { requestAnimationFrame(loop); if (ms - last < 66) return; last = ms; for (const s of live) { const r = s.el.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) s.paint(ms / 1000); } };
if (!still) requestAnimationFrame(loop);

/* ---------- interface ---------- */
const icons = { hero: ['am2', 'am1'], sky: ['grassTop', 'grassSide'], smp: ['roof', 'planks'], pvp: ['red', 'brick'], join: ['obsidian', 'am2'], rules: ['planks', 'books'], help: ['lantern', 'lantern'] };
$$('.hotbar a').forEach(a => a.prepend(isoIcon(...icons[a.dataset.k], 64)));
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) $$('.hotbar a').forEach(a => a.dataset.k === e.target.dataset.scene ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }), { rootMargin: '-50% 0px -50% 0px' });
$$('[data-scene]').forEach(s => seen.observe(s));
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,textarea,[role=tab]')) return; const a = $$('.hotbar a')[+e.key - 1]; if (a) a.click(); });

let tt; const toast = $('#toast'); toast.prepend(isoIcon('gold', 'gold', 64));
const say = (a, b) => { $('b', toast).textContent = a; $('span', toast).textContent = b; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 2600); };
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* file:// and older browsers */ }
  const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* reported below */ } t.remove(); return ok;
}
$$('[data-copy]').forEach(b => b.addEventListener('click', async () => { const ok = await copy(b.dataset.copy); b.focus(); ok ? say(b.dataset.done, b.dataset.copy) : say('Copia non riuscita', 'Seleziona il testo e copialo a mano'); }));
const tabs = $$('[role=tab]'), sel = t => tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
tabs.forEach((t, i) => { t.addEventListener('click', () => sel(t)); t.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = tabs[(i + 1) % 2]; sel(n); n.focus(); } }); });
