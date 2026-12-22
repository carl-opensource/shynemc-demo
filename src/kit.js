// Shared drawing kit. All units are art pixels; a tile is 16x16.
import { T, COLS, TILE, VAR, rng, buildAtlas } from './tex.js';
export { T, rng };
export const atlas = buildAtlas();
export const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const hash = (x, y, s = 0) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s + 7, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export { hash };
export const vnoise = (x, y, s = 0) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

const SOFT = new Set(['leaf', 'spruce', 'pink', 'lilac', 'wheat', 'tuft', 'vTuft', 'cane', 'fGold', 'fPink', 'crystal', 'glass', 'lantern']);
const ROUGH = new Set(['dirt', 'grassSide', 'vDirt', 'vSide', 'vStone', 'stone', 'cobble', 'black', 'obsidian', 'sand', 'gravel', 'path', 'am1', 'am2', 'am3', 'am4', 'oreDia', 'oreGold', 'oreEm']);
const BLADES = { grassSide: ['#4fa342', '#78c95a', '#93db6c'], vSide: ['#8d55dc', '#a873ef', '#c294ff'] };
export function tile(g, name, x, y, v = 0) { const i = TILE[name] + v % VAR; g.drawImage(atlas, (i % COLS) * T, (i / COLS | 0) * T, T, T, x, y, T, T); }

// Tile map with a front layer (solid, casts darkness) and a back wall layer.
export class Grid {
  constructor() { this.fg = new Map(); this.bg = new Map(); }
  set(x, y, t) { this.fg.set(x + ',' + y, [x, y, t]); }
  back(x, y, t) { this.bg.set(x + ',' + y, [x, y, t]); }
  del(x, y) { this.fg.delete(x + ',' + y); }
  get(x, y) { return this.fg.get(x + ',' + y)?.[2]; }
  has(x, y) { const t = this.get(x, y); return !!t && !SOFT.has(t); }
  rect(x0, y0, x1, y1, t, layer = 'set') { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this[layer](x, y, typeof t === 'function' ? t(x, y) : t); }
  // Draws walls, then tiles with worn edges, highlights and grass blades. ox/oy: pixel offset.
  draw(g, ox = 0, oy = 0) {
    if (!this.fg.size && !this.bg.size) return;
    const all = [...this.fg.values(), ...this.bg.values()], x0 = Math.min(...all.map(a => a[0])) - 1, y0 = Math.min(...all.map(a => a[1])) - 1, x1 = Math.max(...all.map(a => a[0])) + 2, y1 = Math.max(...all.map(a => a[1])) + 2;
    const B = mk((x1 - x0) * T, (y1 - y0) * T), F = mk(B.width, B.height), b = B.getContext('2d'), f = F.getContext('2d');
    for (const [x, y, t] of this.bg.values()) tile(b, t, (x - x0) * T, (y - y0) * T, hash(x, y) * VAR | 0);
    b.globalCompositeOperation = 'source-atop'; b.fillStyle = 'rgba(18,6,46,.62)'; b.fillRect(0, 0, B.width, B.height);
    b.globalCompositeOperation = 'source-over';
    for (const [x, y, t] of this.fg.values()) {
      const X = (x - x0) * T, Y = (y - y0) * T; tile(f, t, X, Y, hash(x, y, 3) * VAR | 0); if (SOFT.has(t)) continue;
      const u = this.has(x, y - 1), d = this.has(x, y + 1), l = this.has(x - 1, y), r = this.has(x + 1, y), rough = ROUGH.has(t);
      if (!u && !BLADES[t]) { f.fillStyle = 'rgba(255,240,255,.3)'; f.fillRect(X, Y, T, 1); f.fillStyle = 'rgba(255,240,255,.12)'; f.fillRect(X, Y + 1, T, 1); }
      if (!d) { f.fillStyle = 'rgba(14,4,36,.45)'; f.fillRect(X, Y + T - 2, T, 2); f.fillStyle = 'rgba(14,4,36,.2)'; f.fillRect(X, Y + T - 4, T, 2); }
      if (!l) { f.fillStyle = 'rgba(255,240,255,.14)'; f.fillRect(X, Y, 1, T); }
      if (!r) { f.fillStyle = 'rgba(14,4,36,.32)'; f.fillRect(X + T - 2, Y, 2, T); }
      if (rough) {
        const cut = (a, c, w = 1, h = 1) => f.clearRect(X + a, Y + c, w, h);
        for (let i = 0; i < T; i++) { if (!d && hash(x * 16 + i, y, 5) < .3) cut(i, 15); if (!l && hash(y * 16 + i, x, 6) < .22) cut(0, i); if (!r && hash(y * 16 + i, x, 7) < .22) cut(15, i); }
        if (!d && !l) { cut(0, 13, 1, 3); cut(1, 14, 1, 2); cut(2, 15); } if (!d && !r) { cut(15, 13, 1, 3); cut(14, 14, 1, 2); cut(13, 15); }
        if (!u && !l) { cut(0, 0, 2, 1); cut(0, 1); } if (!u && !r) { cut(14, 0, 2, 1); cut(15, 1); }
      }
      if (BLADES[t] && !u) for (let i = 0; i < T; i++) { const h = hash(x * 16 + i, y, 9); f.fillStyle = BLADES[t][h * 3 | 0]; const k = h < .4 ? 1 : h < .75 ? 2 : h < .92 ? 3 : 0; if (k) f.fillRect(X + i, Y - k, 1, k); }
    }
    b.drawImage(F, 0, 0); g.drawImage(B, ox + x0 * T, oy + y0 * T);
  }
}

// Coloured light flood: air spreads light, solid tiles absorb it. Multiplies onto g, keeping transparency.
// solids: [[Grid, ox, oy], ...]. sky(px, py) -> bool: open air lit by the sky. sources: [px, py, [r,g,b]] with 0..1.5 channels.
export function light(g, W, H, { solids = [], sky = null, skyColor = [1, 1, 1], sources = [], floor = [.12, .08, .22], air = .955, rock = .84 }) {
  const c = 4, w = Math.ceil(W / c), h = Math.ceil(H / c), n = w * h, D = new Float32Array(n), L = [0, 1, 2].map(() => new Float32Array(n));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const px = x * c + 2, py = y * c + 2, s = solids.some(([G, ox = 0, oy = 0]) => G.has(Math.floor((px - ox) / T), Math.floor((py - oy) / T))), i = x + y * w;
    D[i] = s ? rock : air; if (!s && sky && sky(px, py)) for (let k = 0; k < 3; k++) L[k][i] = skyColor[k];
  }
  for (const [x, y, col] of sources) { const X = Math.floor(x / c), Y = Math.floor(y / c); if (X >= 0 && Y >= 0 && X < w && Y < h) for (let k = 0; k < 3; k++) L[k][X + Y * w] = Math.max(L[k][X + Y * w], col[k]); }
  for (let pass = 0; pass < 3; pass++) for (const A of L) {
    const at = (x, y, i, dx, dy, m) => { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h) { const v = A[X + Y * w] * m; if (v > A[i]) A[i] = v; } };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = x + y * w, d = D[i], e = d ** 1.41; at(x, y, i, -1, 0, d); at(x, y, i, 0, -1, d); at(x, y, i, -1, -1, e); at(x, y, i, 1, -1, e); }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = x + y * w, d = D[i], e = d ** 1.41; at(x, y, i, 1, 0, d); at(x, y, i, 0, 1, d); at(x, y, i, 1, 1, e); at(x, y, i, -1, 1, e); }
  }
  const m = mk(w, h), q = m.getContext('2d'), im = q.createImageData(w, h);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) im.data[i * 4 + k] = 255 * Math.min(1, floor[k] + (1 - floor[k]) * L[k][i]); im.data[i * 4 + 3] = 255; }
  q.putImageData(im, 0, 0);
  const keep = mk(W, H); keep.getContext('2d').drawImage(g.canvas, 0, 0);
  g.save(); g.globalCompositeOperation = 'multiply'; g.imageSmoothingEnabled = true; g.drawImage(m, 0, 0, w * c, h * c);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(keep, 0, 0); g.restore();
}

// Additive bloom sprite; draw with glow(g, x, y, r, '#hex', alpha). Flicker by varying alpha.
const GL = {};
export function glow(g, x, y, r, col, a = .5) {
  if (!GL[col]) { const c = mk(128, 128), q = c.getContext('2d'), gr = q.createRadialGradient(64, 64, 0, 64, 64, 64), [R, G, B] = rgb(col); [[0, 1], [.25, .55], [.55, .18], [1, 0]].forEach(([p, v]) => gr.addColorStop(p, `rgba(${R},${G},${B},${v})`)); q.fillStyle = gr; q.fillRect(0, 0, 128, 128); GL[col] = c; }
  g.save(); g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; g.globalAlpha = Math.max(0, Math.min(1, a)); g.drawImage(GL[col], x - r, y - r, r * 2, r * 2); g.restore();
}

// Volumetric foliage or clouds: blobs [[cx, cy, r], ...] listed back to front. pal: 5+ hexes, dark to light. Light comes from the upper right.
export const LEAF = {
  green: ['#163d2c', '#215636', '#317440', '#48964a', '#6cb856', '#9bd86c'], spruce: ['#112e33', '#1a443f', '#26604e', '#377d5c', '#529b6d', '#7dbd86'],
  pink: ['#7a2f7e', '#a8458f', '#d2629f', '#f086b4', '#ffafcb', '#ffd9e2'], lilac: ['#3d1f86', '#5a30ac', '#7a48cf', '#9d69ea', '#c194fb', '#e3c8ff'],
  cloud: ['#5a3a9c', '#7450b8', '#9470d2', '#b794e8', '#d8bcf8', '#f3e4ff'],
};
export function foliage(g, blobs, pal = LEAF.green, seed = 1, { cell = 4, grain = .55, ragged = .22 } = {}) {
  const x0 = Math.floor(Math.min(...blobs.map(b => b[0] - b[2])) / cell) - 1, x1 = Math.ceil(Math.max(...blobs.map(b => b[0] + b[2])) / cell) + 1, y0 = Math.floor(Math.min(...blobs.map(b => b[1] - b[2])) / cell) - 1, y1 = Math.ceil(Math.max(...blobs.map(b => b[1] + b[2])) / cell) + 1;
  for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
    let hit = null; const mx = (i + .5) * cell, my = (j + .5) * cell, jit = 1 + (hash(i, j, seed) - .5) * ragged * 2;
    for (const b of blobs) if (Math.hypot(mx - b[0], my - b[1]) < b[2] * jit) hit = b; if (!hit) continue;
    for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) {
      const px = i * cell + x, py = j * cell + y, dx = (px - hit[0]) / hit[2], dy = (py - hit[1]) / hit[2], z = Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy));
      const v = .42 + dx * .22 - dy * .42 + z * .1 + (vnoise(px / 2.6, py / 2.2, seed) - .5) * grain; g.fillStyle = pal[Math.max(0, Math.min(pal.length - 1, Math.floor(v * pal.length)))]; g.fillRect(px, py, 1, 1);
    }
  }
}
// Trunk with bark and root flare. (x, y) = centre of the base.
export function trunk(g, x, y, w, h, pal = ['#3a2418', '#553622', '#74492d', '#94633d']) {
  for (let j = 0; j < h; j++) { const e = j < 3 ? 3 - j : j < 6 ? 1 : 0; for (let i = -(w >> 1) - e; i < w - (w >> 1) + e; i++) { const u = (i + w / 2) / w, v = u * .75 + (vnoise(i * .9, j / 5, 4) - .5) * .7 + .15; g.fillStyle = pal[Math.max(0, Math.min(3, v * 4 | 0))]; g.fillRect(x + i, y - 1 - j, 1, 1); } }
}
export function tree(g, x, y, size = 1, pal = LEAF.green, seed = 1, bark) {
  const k = size, h = 30 * k; trunk(g, x, y, Math.max(4, 7 * k | 0), h, bark); const r = rng(seed * 91);
  const b = [[-16, -34, 13], [16, -35, 13], [0, -30, 14], [-9, -47, 14], [10, -48, 13], [0, -58, 12], [-3, -40, 13]].map(([a, c, q]) => [x + (a + r() * 6 - 3) * k, y + (c + r() * 5 - 2) * k, (q + r() * 3) * k]); foliage(g, b, pal, seed);
}
export function spruce(g, x, y, size = 1, seed = 1, pal = LEAF.spruce) {
  trunk(g, x, y, Math.max(3, 5 * size | 0), 16 * size); const b = []; for (let i = 0; i < 6; i++) { const w = (24 - i * 3.8) * size, yy = y - (14 + i * 11) * size; for (let q = -2; q <= 2; q++) b.push([x + q * w * .36, yy + Math.abs(q) * 2.4 * size, w * .34 + 2 * size]); } b.push([x, y - 82 * size, 4 * size]); foliage(g, b, pal, seed, { cell: 3, ragged: .3 });
}
// Cloud sprite of roughly w x w/3, returned as a canvas to drift around.
export function cloudSprite(w, seed = 1, pal = LEAF.cloud) {
  const c = mk(w + 16, w * .42 + 12), r = rng(seed * 57), b = [], n = Math.max(4, w / 16 | 0), base = c.height - 6;
  for (let i = 0; i < n; i++) { const u = (i + .5) / n, q = Math.sin(u * Math.PI); b.push([8 + u * w, base - w * .05 - q * w * .06 * r(), w * (.045 + q * .08 + r() * .03)]); }
  for (let i = 0; i < n * .6; i++) { const u = .25 + r() * .5; b.unshift([8 + u * w, base - w * (.14 + r() * .1), w * (.07 + r() * .05)]); }
  foliage(c.getContext('2d'), b, pal, seed, { cell: 4, grain: .14, ragged: .06 }); c.getContext('2d').clearRect(0, base, c.width, 9); return c;
}
// Faceted crystal. (x, y) base centre, ang in radians from vertical. pal dark to light, 4 tones.
export const GEM = { am: ['#3c0f94', '#6a25dc', '#a45cff', '#e6ccff'], gold: ['#8a4c06', '#d98a12', '#ffc52e', '#fff0a8'] };
export function shard(g, x, y, len, w, ang = 0, pal = GEM.am) {
  const s = Math.sin(ang), c = Math.cos(ang), R = len + w; for (let py = Math.floor(y - R); py <= y + R; py++) for (let px = Math.floor(x - R); px <= x + R; px++) {
    const dx = px + .5 - x, dy = py + .5 - y, a = dx * c + dy * s, l = dx * s - dy * c; if (l < 0 || l > len) continue; const tip = len - w * .9, hw = l > tip ? w / 2 * (1 - (l - tip) / (w * .9)) : w / 2; if (Math.abs(a) > hw) continue;
    const u = a / hw, k = l > tip ? (u < 0 ? 3 : 2) : u < -.35 ? 2 : u < .25 ? 1 : 0; g.fillStyle = u < -.35 && u > -.62 && l < tip ? pal[3] : pal[k]; g.fillRect(px, py, 1, 1);
  }
}
export function cluster(g, x, y, size = 1, seed = 1, base = 0, pal = GEM.am) { const r = rng(seed * 31), n = 5; [0, 4, 1, 3, 2].forEach(i => { const u = i / (n - 1) - .5; shard(g, x + u * 14 * size * Math.cos(base), y + u * 14 * size * Math.sin(base), (12 + (1 - Math.abs(u) * 1.6) * 12 + r() * 5) * size, (4 + r() * 3) * size, base + u * 1.1, pal); }); }

// Person, 2 blocks tall, feet at (x, y). o: { dir: 1|-1, walk: phase in radians or null, swing: 0..1, tool: 'sword'|'pick'|'rod'|null, metal: '#hex', t: seconds for breathing }
export const PAL = {
  a: { skin: '#e8b088', hair: '#4a2b18', shirt: '#8b3dff', legs: '#33206b', boots: '#1c1140', trim: '#ffc52e' },
  b: { skin: '#c98a5e', hair: '#1d1424', shirt: '#c92a3b', legs: '#3b3140', boots: '#1d1622', trim: '#e8e4f0' },
  c: { skin: '#f0c19c', hair: '#c9762b', shirt: '#2bb5a8', legs: '#38507f', boots: '#5c3b2a', trim: '#f3f5ff' },
};
export function person(g, x, y, c, o = {}) {
  const { dir = 1, walk = null, swing = 0, tool = null, metal = '#5ef2ea', t = 0 } = o, D = (h, k = .35) => mix(h, '#1a0838', k), Lh = h => mix(h, '#ffffff', .22), bob = walk === null ? (Math.sin(t * 2) > .3 ? 0 : 1) : 0;
  g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(dir, 1); const r = (a, b, w, h, col) => { g.fillStyle = col; g.fillRect(a, b, w, h); };
  const limb = (px, py, ang, w, len, col, tip, th) => { for (let i = 0; i < len; i++) { const X = Math.round(px + Math.sin(ang) * i), Y = Math.round(py + Math.cos(ang) * i); r(X - (w >> 1), Y, w, 1, i >= len - th ? tip : col); r(X - (w >> 1), Y, 1, 1, D(i >= len - th ? tip : col, .25)); } };
  const s = walk === null ? 0 : Math.sin(walk) * .6, by = bob;
  limb(-1, -10, -s, 4, 10, D(c.legs), D(c.boots), 3); limb(-2, -19 + by, s * .8 - .1, 3, 9, D(c.shirt, .45), D(c.skin, .3), 3);
  limb(1, -10, s, 4, 10, c.legs, c.boots, 3);
  r(-4, -20 + by, 8, 11 - by, c.shirt); r(-4, -20 + by, 2, 11 - by, D(c.shirt)); r(3, -20 + by, 1, 9, Lh(c.shirt)); r(-4, -11, 8, 2, D(c.legs, .5)); r(1, -11, 2, 2, c.trim); r(-1, -20 + by, 4, 1, c.trim);
  r(-4, -28 + by, 8, 8, c.skin); r(-4, -28 + by, 2, 8, D(c.skin, .2)); r(-4, -21 + by, 8, 1, D(c.skin, .3)); r(-5, -30 + by, 9, 3, c.hair); r(-5, -28 + by, 3, 6, c.hair); r(-4, -30 + by, 6, 1, Lh(c.hair)); r(3, -27 + by, 1, 1, c.hair); r(1, -25 + by, 1, 2, '#ffffff'); r(2, -25 + by, 1, 2, '#2a1450');
  const arm = tool ? 1.15 - swing * 1.5 + (swing ? 1.2 : 0) : -s * .8 + .1; const a = tool ? (swing > 0 ? 2.5 - swing * 1.5 : 1.0) : arm;
  if (tool) { // held item points outward from the hand
    const hx = 0 + Math.sin(a) * 9, hy = -18 + by + Math.cos(a) * 9, ta = a + (tool === 'rod' ? .5 : .75), n = tool === 'rod' ? 20 : 17;
    for (let i = -2; i < n; i++) { const X = Math.round(hx + Math.sin(ta) * i), Y = Math.round(hy + Math.cos(ta) * i); if (tool === 'sword') { if (i < 3) r(X, Y, 2, 2, '#6b4426'); else { r(X - 1, Y, 3, 2, D(metal, .35)); r(X, Y, 2, 1, metal); if (i % 3 === 0) r(X, Y, 1, 1, '#ffffff'); } } else r(X, Y, tool === 'rod' ? 1 : 2, tool === 'rod' ? 1 : 2, i % 4 ? '#7a4f2c' : '#96683d'); }
    const at = (i, k) => [Math.round(hx + Math.sin(ta) * i + Math.cos(ta) * k), Math.round(hy + Math.cos(ta) * i - Math.sin(ta) * k)];
    if (tool === 'sword') for (let k = -3; k <= 3; k++) { const [X, Y] = at(3, k); r(X, Y, 2, 2, D(metal, .5)); }
    if (tool === 'pick') for (let k = -6; k <= 6; k++) { const [X, Y] = at(15 - Math.abs(k) * .5, k); r(X, Y, 2, 2, Math.abs(k) > 4 ? D(metal) : metal); }
  }
  limb(0, -19 + by, a, 4, 9, c.shirt, c.skin, 3); g.restore();
}
// kind: 'sheep' | 'pig' | 'cow'. walk: phase or null. head: 0..1 lowers the head to graze.
export function animal(g, x, y, kind, { dir = 1, walk = null, head = 0 } = {}) {
  const P = { sheep: ['#efe6fa', '#cdbfe2', '#ffffff', '#c9a48a'], pig: ['#f79ab8', '#d97398', '#ffbed2', '#f79ab8'], cow: ['#6b4430', '#4b2e22', '#855a41', '#6b4430'] }[kind];
  g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(dir, 1); const r = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(a, b, w, h); }, s = walk === null ? 0 : Math.round(Math.sin(walk) * 2), dk = mix(P[3], '#1a0838', .35);
  r(-7 - s, -6, 3, 6, dk); r(4 + s, -6, 3, 6, dk); r(-9 + s, -6, 3, 6, P[3]); r(6 - s, -6, 3, 6, P[3]);
  r(-11, -16, 21, 11, P[0]); r(-10, -17, 19, 1, P[2]); r(-11, -7, 21, 2, P[1]); r(-11, -15, 2, 8, P[1]);
  if (kind === 'sheep') for (let i = 0; i < 26; i++) r(-10 + hash(i, 1) * 18 | 0, -16 + hash(i, 2) * 9 | 0, 2, 1, i % 2 ? P[2] : P[1]);
  if (kind === 'cow') { r(-7, -16, 6, 5, '#efe6e0'); r(2, -11, 5, 4, '#efe6e0'); }
  const h = Math.round(head * 8); r(7, -20 + h, 8, 8, kind === 'sheep' ? P[3] : P[0]); r(7, -20 + h, 8, kind === 'sheep' ? 3 : 1, P[2]); r(7, -13 + h, 8, 1, dk); r(12, -17 + h, 1, 2, '#1c0f2e'); if (kind === 'pig') { r(15, -16 + h, 1, 3, P[1]); } if (kind === 'cow') { r(8, -22 + h, 2, 2, '#e8e0d0'); r(13, -15 + h, 2, 3, '#d8b8a8'); }
  g.restore();
}
// Hanging lantern with chain; (x, y) = ceiling point, n = chain length. Add a matching light source and glow yourself at (x, y + n + 6).
export function lantern(g, x, y, n = 8) { const r = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); }; for (let i = 0; i < n; i++) r(i % 4 < 2 ? 0 : -1, i, 1, 1, '#8d83a8'); r(-3, n, 6, 2, '#574c70'); r(-5, n + 2, 10, 2, '#3a3052'); r(-4, n + 4, 8, 8, '#ffb63d'); r(-2, n + 5, 4, 6, '#fff3bf'); r(-5, n + 4, 1, 8, '#574c70'); r(4, n + 4, 1, 8, '#3a3052'); r(-5, n + 12, 10, 2, '#3a3052'); }
// Animated falling water or lava column. kind: 'water' | 'lava'.
export function fall(g, x, y, w, h, t, kind = 'water') {
  const P = kind === 'lava' ? ['#c43a0c', '#f4661a', '#ff9a26', '#ffe07a'] : ['#2a62c9', '#3f8cf0', '#74b4ff', '#dff0ff'], sp = kind === 'lava' ? 9 : 46;
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j += 2) { const v = vnoise(i / 1.7, (j - t * sp) / (kind === 'lava' ? 7 : 11), 12) + (i === 0 || i === w - 1 ? -.18 : 0); g.fillStyle = P[v < .3 ? 0 : v < .58 ? 1 : v < .8 ? 2 : 3]; g.fillRect(x + i, y + j, 1, Math.min(2, h - j)); }
}
