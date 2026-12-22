
// Seeded RNG: the world is identical on every load.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const T = 16, COLS = 16, VAR = 4;
const painters = {};
const def = (name, fn) => { painters[name] = fn; };
const pick = (r, pal) => pal[Math.floor(r() * pal.length)];
const speck = pal => (set, r) => { for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) set(x, y, pick(r, pal)); };
const clumps = (set, r, pal, n, max = 3) => {
  for (let i = 0; i < n; i++) {
    const x = r() * T | 0, y = r() * T | 0, w = 1 + r() * max | 0, h = 1 + r() * 2 | 0, c = pick(r, pal);
    for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) set((x + k) % T, (y + j) % T, c);
  }
};

const DIRT = ['#7b5236', '#74492f', '#855b3c', '#6a422b'];
const GRASS = ['#63b548', '#58a840', '#6fc152', '#4f9a3a'];
const STONE = ['#85838f', '#7b7985', '#8f8d99', '#75737f'];
def('dirt', (s, r) => { speck(DIRT)(s, r); clumps(s, r, ['#5e3a26', '#94694a'], 9, 2); });
def('grassTop', (s, r) => { speck(GRASS)(s, r); clumps(s, r, ['#7bcc5c', '#4c9438'], 12, 2); });
def('grassSide', (s, r) => {
  painters.dirt(s, r);
  for (let x = 0; x < T; x++) { const h = 3 + (r() * 3 | 0); for (let y = 0; y < h; y++) s(x, y, y === h - 1 ? '#478a35' : pick(r, GRASS)); }
});
// Spawn grass is violet, so the first island belongs to the logo.
const VG = ['#9a63e8', '#8d55dc', '#a874f0', '#8049cc'];
def('vTop', (s, r) => { speck(VG)(s, r); clumps(s, r, ['#bd90fa', '#7a42c4'], 12, 2); });
def('vSide', (s, r) => {
  painters.vDirt(s, r);
  for (let x = 0; x < T; x++) { const h = 3 + (r() * 4 | 0); for (let y = 0; y < h; y++) s(x, y, y === h - 1 ? '#6c39b0' : pick(r, VG)); }
});
def('vDirt', (s, r) => { speck(['#4e3a6b', '#463260', '#574275', '#3f2b57'])(s, r); clumps(s, r, ['#36244b', '#685087'], 9, 2); });
def('vStone', (s, r) => { speck(['#5d5480', '#554c77', '#665d8a'])(s, r); clumps(s, r, ['#484069', '#736a98'], 14, 4); });
def('stone', (s, r) => { speck(STONE)(s, r); clumps(s, r, ['#6b6975', '#9a98a4'], 14, 4); });
def('cobble', (s, r) => {
  speck(['#8d8b97', '#838190', '#97959f'])(s, r);
  for (let i = 0; i < 7; i++) {
    const cx = r() * T | 0, cy = r() * T | 0, w = 3 + r() * 3 | 0, h = 2 + r() * 3 | 0;
    for (let x = 0; x <= w; x++) { s((cx + x) % T, cy, '#5b5966'); s((cx + x) % T, (cy + h) % T, '#5b5966'); }
    for (let y = 0; y <= h; y++) { s(cx, (cy + y) % T, '#5b5966'); s((cx + w) % T, (cy + y) % T, '#5b5966'); }
  }
});
const boards = (a, b, line) => (s, r) => {
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) s(x, y, y % 4 === 3 ? line : r() < .25 ? b : a);
  [[5, 0], [12, 1], [3, 2], [9, 3]].forEach(([x, k]) => { for (let y = 0; y < 3; y++) s(x, k * 4 + y, line); });
};
def('planks', boards('#c1935a', '#b4864e', '#8a6236'));
def('roof', boards('#6d3fb0', '#6236a2', '#452277'));
def('logSide', (s, r) => { for (let x = 0; x < T; x++) { const c = pick(r, ['#6b4a2c', '#5c3f25', '#785433']); for (let y = 0; y < T; y++) s(x, y, r() < .15 ? '#4d331d' : c); } });
def('logTop', (s) => { for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)) | 0; s(x, y, d === 7 ? '#5c3f25' : d % 2 ? '#c39a62' : '#a9814c'); } });
def('whiteLog', (s, r) => { speck(['#ded3ec', '#d2c6e4', '#e8dff4'])(s, r); clumps(s, r, ['#55416f'], 6, 4); });
const leaves = pal => (s, r) => { for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) if (r() > .16) s(x, y, pick(r, pal)); };
def('leaf', leaves(['#3f8f35', '#357f2d', '#4c9f3f', '#2c6d27']));
def('spruce', leaves(['#2e6b4c', '#275e42', '#37795a', '#1f4f37']));
def('pink', leaves(['#ff9fdb', '#f786cb', '#ffb8e6', '#e56fbb']));
def('lilac', leaves(['#b77bff', '#a463f5', '#ca9bff', '#8d4be0']));
const facet = (pal, e) => (s, r) => {
  const c = Array.from({ length: 16 }, () => pick(r, pal));
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const q = (x >> 2) + (y >> 2) * 4, diag = (x & 3) > (y & 3);
    s(x, y, diag ? c[q] : c[(q * 7 + 3) % 16], e);
  }
};
def('am1', facet(['#8b3dff', '#7a2cf0', '#9d58ff', '#6a1fdc'], .32));
def('am2', facet(['#a867ff', '#b983ff', '#9650ff', '#c79cff'], .42));
def('am3', facet(['#5c17c9', '#5010b4', '#6c26dc'], .22));
def('am4', facet(['#dcc0ff', '#eedfff', '#c79cff'], .7));
def('gold', (s, r) => {
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const e = x === 0 || y === 0, d = x === 15 || y === 15;
    s(x, y, e ? '#ffe98a' : d ? '#c9820c' : (x + y) % 9 === 0 ? '#ffdd62' : r() < .2 ? '#f0ae1c' : '#ffc52e', .12);
  }
});
def('black', (s, r) => { speck(['#3b3140', '#342b39', '#433848'])(s, r); clumps(s, r, ['#2a222e', '#51445a'], 12, 4); });
def('brick', (s, r) => {
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const row = y >> 2, m = y % 4 === 3 || (x + (row % 2) * 4) % 8 === 7;
    s(x, y, m ? '#241c28' : pick(r, ['#51445a', '#4a3d52', '#594b63']));
  }
});
def('red', (s, r) => { speck(['#c92a3b', '#bd2234', '#d43546'])(s, r); for (let i = 0; i < T; i++) { s(i, 0, '#e4515f'); s(i, 15, '#951727'); } });
def('lava', (s, r) => { for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const n = Math.sin(x * .8 + Math.sin(y * .39) * 2) + Math.sin(y * .78); s(x, y, n > 1 ? '#ffd75e' : n > .1 ? '#ff9a26' : n > -1 ? '#f4661a' : '#d5420f', 1); } });
const ore = pal => (s, r) => {
  painters.stone(s, r);
  [[3, 3], [10, 2], [6, 8], [12, 10], [3, 12]].forEach(([x, y]) => [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [1, 2]].forEach(([a, b]) => s(x + a, y + b, pick(r, pal), .35)));
};
def('oreDia', ore(['#5ef2ea', '#a5fff8', '#2bcfc8']));
def('oreGold', ore(['#ffd23e', '#fff0a0', '#e8a615']));
def('oreEm', ore(['#33e07a', '#9bffbf', '#17b558']));
def('sand', (s, r) => { speck(['#ead9a4', '#e2cf96', '#f1e2b3'])(s, r); });
def('snow', (s, r) => { speck(['#ffffff', '#f3f5ff', '#e9eefc'])(s, r); });
def('snowSide', (s, r) => { painters.stone(s, r); for (let x = 0; x < T; x++) { const h = 4 + (r() * 4 | 0); for (let y = 0; y < h; y++) s(x, y, '#f3f5ff'); } });
def('window', (s) => { for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const f = x === 0 || y === 0 || x === 15 || y === 15 || x === 7 || x === 8 || y === 7 || y === 8; s(x, y, f ? '#6d4a2a' : (x + y) % 7 < 2 ? '#fff0b8' : '#ffd982', f ? 0 : .75); } });
def('glass', (s) => { for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const f = x === 0 || y === 0 || x === 15 || y === 15; if (f || (x - y === 3 && x < 9) || (y - x === 4 && x > 5)) s(x, y, '#e8f6ff'); } });
def('lantern', (s) => { for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const f = x === 0 || x === 15 || y < 2 || y > 13; s(x, y, f ? '#3a3048' : y > 4 && y < 12 && x > 3 && x < 12 ? '#fff3bf' : '#ffb63d', f ? 0 : 1); } });
def('books', (s, r) => {
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) s(x, y, y % 8 === 7 || y === 0 ? '#a87a45' : '#3d2917');
  for (const y0 of [1, 9]) for (let x = 0; x < T;) { const w = 1 + (r() * 2 | 0), h = 4 + (r() * 3 | 0), c = pick(r, ['#8b3dff', '#ffc52e', '#c92a3b', '#2f8fd8', '#49a84a', '#e9dcc0']); for (let k = 0; k < w && x + k < T; k++) for (let y = 6 - h; y < 6; y++) s(x + k, y0 + y, c); x += w; }
});
def('obsidian', (s, r) => { speck(['#1d1330', '#170e28', '#251940'])(s, r); clumps(s, r, ['#40286b', '#120a20'], 9, 3); });
def('quartz', (s, r) => { speck(['#efe9f8', '#e8e0f4', '#f5f0fc'])(s, r); for (let i = 0; i < T; i++) { s(i, 15, '#cabfde'); s(15, i, '#cabfde'); } });
def('path', (s, r) => { speck(['#d8cbea', '#cabbe0', '#c0b0d8'])(s, r); clumps(s, r, ['#a896c6'], 8, 3); });
def('gravel', (s, r) => { speck(['#b99a68', '#a98a5a', '#c7a978'])(s, r); clumps(s, r, ['#8f7348'], 8, 2); });
def('farm', (s, r) => { for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) s(x, y, y % 4 < 2 ? pick(r, ['#5a3822', '#51311d']) : pick(r, ['#714a2f', '#7b5236'])); });
def('chest', (s) => { for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const f = x === 0 || y === 0 || x === 15 || y === 15 || y === 6; s(x, y, f ? '#4c3118' : '#b57a35'); } for (let y = 5; y < 9; y++) for (let x = 7; x < 9; x++) s(x, y, '#e8e4f0'); });
def('iron', (s, r) => { speck(['#c9c7d3', '#d4d2dd', '#bebcc8'])(s, r); for (let i = 0; i < T; i++) { s(i, 7, '#97959f'); s(i, 15, '#97959f'); } });
const stalks = (cols, tops, n) => (s, r) => { for (let i = 0; i < n; i++) { const x = 1 + Math.floor(i * 14 / n), h = 9 + (r() * 6 | 0); for (let y = 0; y < h; y++) s(x + (y > h * .6 && r() < .3 ? 1 : 0), 15 - y, y > h - 5 ? pick(r, tops) : pick(r, cols)); } };
def('wheat', stalks(['#b79a35', '#9f8a2e'], ['#ffd862', '#e9b93c'], 7));
def('tuft', stalks(['#58a840', '#478a35'], ['#6fc152'], 6));
def('vTuft', stalks(['#8049cc', '#9a63e8'], ['#bd90fa'], 6));
def('cane', stalks(['#8fcf5b', '#79ba48'], ['#a9e276'], 4));
const flower = c => (s) => { for (let y = 8; y < 16; y++) s(7, y, '#3f8f35'); [[7, 4], [6, 5], [8, 5], [5, 6], [7, 6], [9, 6], [6, 7], [8, 7], [7, 8], [6, 6], [8, 6], [7, 5], [7, 7]].forEach(([x, y]) => s(x, y, c, .1)); s(7, 6, '#fff3bf'); };
def('fGold', flower('#ffc52e')); def('fPink', flower('#ff86cb'));
def('crystal', (s) => { [[7, 2, 14], [4, 6, 9], [11, 5, 10], [2, 10, 5], [13, 11, 4]].forEach(([x, y, h]) => { for (let j = 0; j < h; j++) { s(x, y + j, '#eedfff', .8); s(x + 1, y + j, '#a867ff', .7); if (j > 1) s(x - 1, y + j, '#8b3dff', .6); } }); });
def('water', (s, r) => { speck(['#3f8cf0', '#4b98f7', '#3781e4'])(s, r); clumps(s, r, ['#76b6ff'], 6, 5); });

/* Natural materials: clustered noise mapped to a colour ramp. These replace the simple versions above. */
const noise = (r, n) => { const L = Array.from({ length: n * n }, r); return (x, y) => { const u = x / T * n, v = y / T * n, i = u | 0, j = v | 0, f = u - i, h = v - j, q = (a, b) => L[(a % n) + (b % n) * n]; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - h) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * h; }; };
// pal runs dark to light
const rampTex = (pal, grain = .22) => (set, r) => { const n1 = noise(r, 4), n2 = noise(r, 8); for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const v = n1(x, y) * .55 + n2(x, y) * .45 + (r() - .5) * grain; set(x, y, pal[Math.max(0, Math.min(pal.length - 1, Math.floor((v - .22) / .56 * pal.length)))]); } };
const cracks = (s, r, c, hi, n = 2) => { for (let i = 0; i < n; i++) { let x = r() * T | 0, y = r() * T | 0; for (let k = 0; k < 6; k++) { s(x, y, c); if (y < 15) s(x, y + 1, hi); x += r() < .7 ? 1 : 0; y += r() < .45 ? 1 : 0; } } };
def('dirt', (s, r) => { rampTex(['#4a2f24', '#5c3b2a', '#6e4833', '#80563c', '#91664a'])(s, r); for (let i = 0; i < 2; i++) { const x = r() * 14 | 0, y = r() * 14 | 0; s(x, y, '#a88468'); s(x + 1, y, '#957055'); s(x, y + 1, '#4a2f24'); s(x + 1, y + 1, '#4a2f24'); } });
def('grassTop', rampTex(['#3f8f3a', '#4fa342', '#61b64c', '#78c95a', '#93db6c']));
def('vTop', rampTex(['#6c39b0', '#7f49c8', '#935cdd', '#a873ef', '#c294ff']));
def('vDirt', rampTex(['#2c1d42', '#382650', '#46315f', '#553d70', '#664c82']));
def('vStone', (s, r) => { rampTex(['#352d56', '#443a68', '#544a7a', '#655a8d', '#786da1'], .1)(s, r); cracks(s, r, '#2b2448', '#8a80b3'); });
def('stone', (s, r) => { rampTex(['#514d63', '#625e75', '#747087', '#868298', '#9995aa'], .1)(s, r); cracks(s, r, '#45415a', '#aca8bc'); });
def('gravel', rampTex(['#8a6e48', '#a08258', '#b69769', '#caad7d', '#dcc294']));
def('path', rampTex(['#9d8bbd', '#b3a2d0', '#c7b8e0', '#d9cdee', '#ebe2fa']));
def('sand', rampTex(['#c9ae72', '#d9c088', '#e7d29d', '#f1e0b3', '#f9eecb'], .12));
def('obsidian', (s, r) => { rampTex(['#0e0819', '#170e28', '#221639', '#30204f', '#46307a'], .08)(s, r); cracks(s, r, '#5d3fa0', '#0e0819', 1); });
def('black', (s, r) => { rampTex(['#1f1823', '#2a222f', '#362c3c', '#43384a', '#54475c'], .1)(s, r); cracks(s, r, '#1a141e', '#655670'); });
def('quartz', (s, r) => { rampTex(['#d3c8e6', '#ded5ee', '#e9e2f5', '#f3eefb', '#fdfaff'], .04)(s, r); for (let i = 0; i < T; i++) { s(i, 15, '#a99bc6'); s(15, i, '#bbaed6'); s(i, 0, '#ffffff'); } });
def('cobble', (s, r) => { const pts = Array.from({ length: 8 }, () => [r() * T, r() * T, r()]); for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { let a = 99, b = 99, k = 0, py = 0; for (const [px, qy, t] of pts) for (const ox of [-T, 0, T]) for (const oy of [-T, 0, T]) { const d = Math.hypot(x - px - ox, y - qy - oy); if (d < a) { b = a; a = d; k = t; py = y - qy - oy; } else if (d < b) b = d; } s(x, y, b - a < 1.1 ? '#3f3b51' : py < -1.2 ? '#aaa6ba' : py > 1.6 ? '#66627a' : k > .5 ? '#8f8b9f' : '#7e7a90'); } });

export const TILE = {}; Object.keys(painters).forEach((n, i) => TILE[n] = i * VAR);
export let atlasCanvas;
export function buildAtlas() {
  const names = Object.keys(TILE), a = document.createElement('canvas');
  a.width = T * COLS; a.height = T * Math.ceil(names.length * VAR / COLS);
  const g = a.getContext('2d');
  for (const n of names) for (let v = 0; v < VAR; v++) {
    const i = TILE[n] + v, ox = (i % COLS) * T, oy = Math.floor(i / COLS) * T;
    painters[n]((x, y, c) => { if (x < 0 || y < 0 || x > 15 || y > 15) return; g.fillStyle = c; g.fillRect(ox + x, oy + y, 1, 1); }, rng(i * 977 + 13));
  }
  return atlasCanvas = a;
}

// Isometric block icon for the hotbar, drawn from the same textures as the world.
export function isoIcon(top, side, size = 48) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const w = size * .44, h = w / 2, d = size * .48, cx = size / 2, y0 = size * .04;
  const face = (name, m, shade) => {
    const i = TILE[name]; x.setTransform(...m);
    x.drawImage(atlasCanvas, (i % COLS) * T, Math.floor(i / COLS) * T, T, T, 0, 0, 1.01, 1.01);
    if (shade) { x.fillStyle = `rgba(16,4,44,${shade})`; x.fillRect(0, 0, 1.01, 1.01); }
  };
  face(top, [w, h, -w, h, cx, y0], 0);
  face(side, [w, h, 0, d, cx - w, y0 + h], .18);
  face(side, [w, -h, 0, d, cx, y0 + 2 * h], .42);
  return c;
}
