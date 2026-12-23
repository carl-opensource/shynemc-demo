import { mk, tile, hash, rng, glow, lantern, person, mix } from '../kit.js';
import { R, clamp, rock, shine, copy, gem, gems } from './join.js';
const W0 = '#1f1220', W1 = '#38222a', W2 = '#573525', W3 = '#79502f', W4 = '#a0713f', W5 = '#c99a58';
const ST = ['#5d5378', '#665c82', '#544a6d', '#6f648c', '#5a4f73'], G0 = '#7a4a10', G1 = '#d9981c', G2 = '#ffd564';
const SMITH = { skin: '#c98a5e', hair: '#e8e0ee', shirt: '#6e3a24', legs: '#33283c', boots: '#1c1420', trim: '#ffc52e' };
const CLERK = { skin: '#f0c19c', hair: '#3a2018', shirt: '#6f2bd9', legs: '#33206b', boots: '#1c1140', trim: '#ffc52e' };
const FAN = { skin: '#e8b088', hair: '#c9762b', shirt: '#2bb5a8', legs: '#38507f', boots: '#5c3b2a', trim: '#f3f5ff' };
const NEXT = { skin: '#8d5a3c', hair: '#1d1424', shirt: '#d8445e', legs: '#3b3140', boots: '#1d1622', trim: '#ffe58f' };

// Dressed stone wall, blocks 20-34 wide.
function ashlar(g, x0, y0, x1, y1, seed = 1) {
  for (let y = y0, j = 0; y < y1; y += 13, j++) for (let x = x0 - (hash(j, seed) * 26 | 0), i = 0; x < x1; i++) {
    const w = 20 + (hash(i, j, seed) * 15 | 0), c = ST[hash(i, j, seed + 2) * 5 | 0], a = Math.max(x, x0), b = Math.min(x + w, x1), h = Math.min(13, y1 - y); x += w; if (b <= a) continue;
    R(g, a, y, b - a, h, '#2b2140'); R(g, a, y, b - a - 1, h - 1, c); R(g, a, y, b - a - 1, 1, mix(c, '#ffffff', .18)); R(g, a, y, 1, h - 1, mix(c, '#ffffff', .1)); R(g, a, y + h - 3, b - a - 1, 2, mix(c, '#1a0838', .28));
    for (let k = 0; k < 4; k++) R(g, a + hash(i, k, j) * (b - a - 5), y + 2 + hash(k, i, j) * 7, 2 + hash(k, j) * 3 | 0, 1, mix(c, k % 2 ? '#1a0838' : '#ffffff', .13));
  }
}
const beam = (g, x, y, w, h) => { R(g, x, y, w, h, W3); R(g, x, y, w, 1, W5); R(g, x, y + h - 2, w, 2, W1); for (let k = 5; k < w - 8; k += 13) { R(g, x + k, y + 2 + hash(k, w) * (h - 5), 8, 1, W2); R(g, x + k + 5, y + 2 + hash(w, k) * (h - 5), 5, 1, W4); } };
function post(g, x, y, w, h) {
  R(g, x, y, w, h, W3); R(g, x, y, 1, h, W5); R(g, x + 1, y, 1, h, W4); R(g, x + w - 2, y, 2, h, W1);
  for (let j = 4; j < h - 10; j += 11) { R(g, x + 3 + hash(j, w) * (w - 7), y + j, 1, 9, W2); R(g, x + 3 + hash(w, j) * (w - 7), y + j + 4, 1, 6, W4); }
  for (const q of [.22, .72]) { const k = y + h * q | 0; R(g, x - 1, k, w + 2, 5, '#3a3052'); R(g, x - 1, k, w + 2, 1, '#8d83a8'); R(g, x + 2, k + 2, 1, 1, '#c8bfe0'); R(g, x + w - 3, k + 2, 1, 1, '#c8bfe0'); }
}
// Crossbrace from (x, y) to (a, b), thick timber.
function brace(g, x, y, a, b) { const n = Math.max(Math.abs(a - x), Math.abs(b - y)); for (let i = 0; i <= n; i++) { const X = x + (a - x) * i / n, Y = y + (b - y) * i / n; R(g, X, Y, 2, 7, W3); R(g, X, Y, 1, 1, W5); R(g, X, Y + 6, 2, 1, W1); } }
// Diamond sword on a 16 grid, k = pixel size, flip mirrors it.
function sword(g, x, y, k, flip) {
  const p = (a, b, c) => R(g, x + (flip ? 15 - a : a) * k, y + b * k, k, k, c);
  for (let i = 0; i < 10; i++) { p(5 + i, 9 - i, '#c8fffb'); p(5 + i, 10 - i, '#4fe3dc'); p(6 + i > 15 ? 15 : 6 + i, 10 - i, '#1b8f96'); }
  p(15, 0, '#c8fffb'); [[3, 8], [4, 9], [5, 11], [6, 12], [4, 10], [5, 10]].forEach(([a, b], i) => p(a, b, i % 2 ? '#1b8f96' : '#2fc4c4')); p(3, 11, '#8a5a32'); p(3, 12, '#5c3a20'); p(2, 12, '#8a5a32'); p(2, 13, '#5c3a20'); p(1, 13, '#2fc4c4'); p(1, 14, '#1b8f96'); p(2, 14, '#1b8f96');
}
function shield(g, x, y, s = 1) { // centre top
  for (let j = 0; j < 30 * s; j++) { const v = j / (30 * s), w = 12 * s * (v < .5 ? 1 : Math.sqrt(Math.max(0, 1 - ((v - .5) * 2) ** 2.2))) | 0; if (!w) continue; R(g, x - w, y + j, w * 2, 1, G1); R(g, x - w, y + j, 1, 1, G2); R(g, x + w - 1, y + j, 1, 1, G0); if (j > 1 && w > 3 && j < 30 * s - 3) { R(g, x - w + 2, y + j, w - 2, 1, '#7d38e8'); R(g, x, y + j, w - 2, 1, '#5419ad'); } }
  R(g, x - 12 * s, y, 24 * s, 1, G2); gem(g, x, y + 21 * s, 15 * s, 8 * s, 0);
}
function bannerSprite(w, h) {
  const c = mk(w, h), g = c.getContext('2d');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const e = h - 1 - Math.round((1 - Math.abs(i - w / 2 + .5) / (w / 2)) * 9); if (j > e) continue; const f = Math.sin(i / w * 9.4) * .5 + .5, edge = i < 2 || i > w - 3 || j > e - 2 || j < 2; R(g, i, j, 1, 1, edge ? mix(G1, G0, .4 * (1 - f)) : mix('#7a35e0', '#46158f', 1 - f)); }
  const x = w >> 1, y = h * .3 | 0; for (let q = -7; q < 7; q++) R(g, x + q, y - 3 - ([-7, -6, 0, -1, 6, 5].includes(q) ? 5 : Math.abs(Math.abs(q) - 3.5) < 1 ? 0 : 2), 1, 8, q < 0 ? G2 : G1); R(g, x - 7, y + 5, 14, 2, G0);
  gem(g, x, y + 32, 21, 10, 0); return c;
}
const rod = (g, x, y, w) => { R(g, x - w / 2 - 4, y - 3, w + 8, 3, W4); R(g, x - w / 2 - 4, y - 1, w + 8, 1, W1); for (const q of [-w / 2 - 6, w / 2 + 3]) { R(g, x + q, y - 4, 4, 5, G1); R(g, x + q, y - 4, 4, 1, G2); } };
function armour(g, x, y) { // stand, feet at y
  R(g, x - 9, y - 3, 18, 3, '#6f648c'); R(g, x - 9, y - 3, 18, 1, '#b0a5cc'); R(g, x - 1, y - 36, 2, 33, W3);
  const m = '#3fd6d0', l = '#b8fff9', d = '#1b8a92', b = (a, q, w, h) => { R(g, x + a, y + q, w, h, m); R(g, x + a, y + q, w, 1, l); R(g, x + a, y + q, 1, h, l); R(g, x + a + w - 1, y + q, 1, h, d); };
  b(-5, -8, 4, 5); b(1, -8, 4, 5); b(-5, -17, 4, 8); b(1, -17, 4, 8); R(g, x - 5, y - 18, 10, 2, d); b(-5, -29, 10, 11); b(-10, -29, 5, 7); b(5, -29, 5, 7); R(g, x - 2, y - 27, 4, 6, d); b(-5, -40, 10, 9); R(g, x - 3, y - 36, 6, 5, W0); R(g, x - 1, y - 38, 2, 5, d); R(g, x - 1, y - 43, 2, 3, '#d8445e');
}
function barrel(g, x, y) { R(g, x, y - 17, 14, 17, W3); R(g, x + 1, y - 17, 2, 17, W4); R(g, x + 11, y - 17, 3, 17, W1); for (let i = 4; i < 12; i += 4) R(g, x + i, y - 17, 1, 17, W2); for (const q of [14, 5]) { R(g, x - 1, y - q, 16, 2, '#6f648c'); R(g, x - 1, y - q, 16, 1, '#a79cc4'); } R(g, x, y - 18, 14, 2, W5); }
function chest(g, x, y) { R(g, x, y - 14, 22, 14, W3); R(g, x, y - 14, 22, 5, W4); R(g, x, y - 14, 22, 1, W5); R(g, x, y - 9, 22, 1, W0); R(g, x, y - 14, 2, 14, G0); R(g, x + 20, y - 14, 2, 14, G0); R(g, x, y - 1, 22, 1, W0); R(g, x + 9, y - 11, 4, 5, G2); R(g, x + 10, y - 9, 2, 2, G0); }
function anvil(g, x, y) { R(g, x - 9, y - 6, 18, 6, W2); R(g, x - 9, y - 6, 18, 1, W4); R(g, x + 6, y - 6, 3, 6, W1); R(g, x - 6, y - 9, 12, 3, '#3a3450'); R(g, x - 3, y - 13, 6, 4, '#4b4464'); R(g, x - 9, y - 18, 17, 5, '#6a6286'); R(g, x + 8, y - 17, 4, 2, '#6a6286'); R(g, x - 9, y - 18, 20, 1, '#b8aed4'); R(g, x - 9, y - 14, 17, 1, '#2c2540'); }
function table(g, x, y, w) { // top surface seen slightly from above
  for (const q of [x + 4, x + w - 10]) { R(g, q, y - 14, 6, 14, W2); R(g, q, y - 14, 1, 14, W4); R(g, q + 4, y - 14, 2, 14, W0); } R(g, x + 10, y - 6, w - 20, 2, W2); R(g, x, y - 21, w, 5, W4); R(g, x, y - 21, w, 1, W5); R(g, x, y - 18, w, 1, W3); R(g, x, y - 16, w, 3, W2); R(g, x, y - 13, w, 1, W0);
  const a = x + w * .3 | 0; R(g, a, y - 22, 26, 4, '#e9d8b3'); R(g, a, y - 22, 26, 1, '#fff3d4'); R(g, a + 4, y - 21, 7, 2, '#7fae62'); R(g, a + 14, y - 20, 6, 1, '#5b8fc4'); R(g, a + 21, y - 21, 2, 1, '#d8445e'); R(g, a - 2, y - 23, 3, 5, '#cdb98c'); R(g, a + 25, y - 23, 3, 5, '#cdb98c');
  const b = x + w - 19; for (let i = 0; i < 4; i++) { R(g, b + i % 2, y - 22 - i * 2, 13, 2, i % 2 ? '#e9d8b3' : '#fff3d4'); } R(g, b + 3, y - 32, 1, 4, '#fff'); R(g, x + 6, y - 26, 5, 5, '#2a1450'); R(g, x + 6, y - 26, 5, 1, '#7a48cf'); return [x + 17, y - 21];
}
// Forge: open arch under a stone hood; returns fire area.
function forge(g, x, y, w, top) {
  const cx = x + w / 2, h = 62; ashlar(g, x, y - h, x + w, y, 9); const o = w - 26;
  for (let j = 0; j < 42; j++) { const q = j > 28 ? Math.sqrt(1 - ((j - 28) / 14) ** 2) : 1, a = o * q | 0; R(g, cx - a / 2, y - 6 - j, a, 1, j < 24 ? '#2a0f16' : '#170a16'); R(g, cx - a / 2 - 3, y - 6 - j, 3, 1, '#8d80ab'); R(g, cx + a / 2, y - 6 - j, 3, 1, '#453a5e'); }
  R(g, x - 3, y - 6, w + 6, 6, '#6f648c'); R(g, x - 3, y - 6, w + 6, 1, '#b0a5cc'); R(g, x - 3, y - 1, w + 6, 1, W0);
  for (let j = 0; j < 40; j++) { const a = w + 4 - j * .72 | 0; ashlar(g, cx - a / 2 | 0, y - h - 6 - j, cx + a / 2 | 0, y - h - 5 - j, 14 + (j / 13 | 0)); } const cw = w * .58 | 0; ashlar(g, cx - cw / 2 | 0, top, cx + cw / 2 | 0, y - h - 44, 21); R(g, cx + cw / 2 - 3, top, 3, y - h - 44 - top, 'rgba(20,6,40,.35)');
  beam(g, x - 6, y - h - 8, w + 12, 9); for (let i = 0; i < 3; i++) { R(g, cx - 15 + i * 9, y - 12 + i % 2, 13, 4, W2); R(g, cx - 15 + i * 9, y - 12 + i % 2, 13, 1, W4); }
  return [cx | 0, y - 9, o - 8];
}
function brazier(g, x, y) { for (const q of [-8, 6]) { for (let j = 0; j < 14; j++) R(g, x + q + (q < 0 ? j / 5 : -j / 5), y - j, 2, 1, '#5d5378'); } R(g, x - 11, y - 20, 22, 3, '#8d83a8'); R(g, x - 9, y - 17, 18, 4, '#4b4464'); R(g, x - 5, y - 13, 10, 1, '#2c2540'); }
function fire(g, x, y, w, t, hgt) { // animated, a few dozen columns
  for (let i = -(w >> 1); i < w >> 1; i += 2) {
    const u = 1 - Math.abs(i / (w / 2)) ** 1.8, n = .55 + .27 * Math.sin(t * 7.3 + i * .3) + .18 * Math.sin(t * 12.1 - i * .62), h = Math.max(3, hgt * u * n) | 0;
    R(g, x + i, y - h, 2, h, '#e2461a'); R(g, x + i, y - h * .78, 2, h * .78, '#ff8a22'); R(g, x + i, y - h * .5, 2, h * .5, '#ffc52e'); R(g, x + i, y - h * .24, 2, h * .24, '#fff0b8');
  }
}

// Pointed niche holding a grown amethyst, (cx, y) = middle of the sill.
function niche(g, cx, y, w, h) {
  for (let j = 0; j < h; j++) { const q = j > h - 30 ? 1 - ((j - h + 30) / 30) ** 1.7 : 1, a = Math.max(1, w * q / 2) | 0; R(g, cx - a - 4, y - j, a * 2 + 8, 1, '#8d80ab'); R(g, cx + a, y - j, 4, 1, '#453a5e'); R(g, cx - a, y - j, a * 2, 1, '#160730'); if (j % 12 === 0) { R(g, cx - a - 4, y - j, 4, 1, '#453a5e'); } }
  for (let j = 6; j < h - 34; j += 9) for (let i = -w / 2 + 3 + j % 2 * 5; i < w / 2 - 5; i += 11) R(g, cx + i, y - j, 6, 1, '#2a1254');
  gems(g, cx, y, 1.15, 5); R(g, cx - w / 2 - 7, y, w + 14, 5, '#7d7299'); R(g, cx - w / 2 - 7, y, w + 14, 1, '#c8bfe0'); R(g, cx - w / 2 - 7, y + 4, w + 14, 1, W0);
}

export default function guild({ W, H }) {
  const c = mk(W, H), g = c.getContext('2d'), el = document.querySelector('.board'), fy = H - 42; let B = { x: W * .14, y: H * .3, w: W * .72, h: H * .5 };
  if (el) { const s = el.closest('section'), sq = s.getBoundingClientRect(), S = sq.width / W || 2, q = el.getBoundingClientRect(); B = { x: (q.left - sq.left) / S, y: (q.top - sq.top) / S, w: q.width / S, h: q.height / S }; }
  const m = B.x, bb = B.y + B.h, wide = m > 70, room = fy - bb, ceil = 30, src = [], lamps = [], flags = [], torches = [];
  ashlar(g, 0, 0, W, fy, 3); const nave = g.createLinearGradient(0, 0, W, 0); nave.addColorStop(0, 'rgba(22,8,46,0)'); nave.addColorStop(wide ? .2 : .02, 'rgba(22,8,46,.62)'); nave.addColorStop(wide ? .8 : .98, 'rgba(22,8,46,.62)'); nave.addColorStop(1, 'rgba(22,8,46,0)'); g.fillStyle = nave; g.fillRect(0, 0, W, fy);
  // roof timbers
  for (let x = 6; x < W; x += 44) { R(g, x, ceil - 8, 12, 22, W2); R(g, x, ceil - 8, 1, 22, W4); R(g, x + 10, ceil - 8, 2, 22, W0); R(g, x, ceil + 12, 12, 2, W1); }
  beam(g, 0, ceil - 8, W, 12);
  const pw = 14, pl = wide ? m - 24 | 0 : -5, pr = W - pl - pw;
  if (wide) { brace(g, pl + pw, ceil + 62, pl + pw + 54, ceil + 4); brace(g, pr, ceil + 62, pr - 54, ceil + 4); brace(g, pl, ceil + 40, pl - 34, ceil + 4); brace(g, pr + pw, ceil + 40, pr + pw + 34, ceil + 4); }
  // floor
  for (let y = 0; y < 18; y++) for (let x = 0; x < W; x++) { const q = Math.round((x - W / 2) / (1 + y * .018)) + 3000, r = y < 5 ? 0 : y < 11 ? 1 : 2, e = (q + r * 17) % 34; R(g, x, fy + y, 1, 1, e === 0 || y === 4 || y === 10 ? '#332848' : mix(ST[(q + r * 17) / 34 * 7 % 5 | 0], hash(q >> 2, y) > .8 ? '#8d80ab' : '#3a2f50', .25)); }
  R(g, 0, fy, W, 2, 'rgba(10,2,14,.5)'); beam(g, 0, fy + 18, W, 6);
  const rw = W * (wide ? .6 : .9) | 0; for (let y = 0; y < 11; y++) { const w = rw + y * 2, a = W / 2 - w / 2 | 0; R(g, a, fy + 4 + y, w, 1, y === 1 || y === 9 ? G1 : y % 2 ? '#8a2238' : '#96283f'); if (y % 2) { R(g, a - 3, fy + 4 + y, 3, 1, '#e9dcc0'); R(g, a + w, fy + 4 + y, 3, 1, '#e9dcc0'); } }

  let hearth, sm, gems0 = [];
  if (wide) {
    const fw = Math.min(76, pl - 8), fx = (pl - fw) / 2 | 0; hearth = [...forge(g, fx, fy + 2, fw, ceil + 4), 34];
    const cx = fx + fw / 2 | 0, ty = clamp(fy - 222, 150, 9999); if (H > 440) { sword(g, cx - 32, ty - 8, 4, false); sword(g, cx - 32, ty - 8, 4, true); shield(g, cx, ty + 2, 1.5); src.push([cx, ty + 20, 90, [.62, .55, .62]]); }
    flags.push([cx, ceil + 22, 0]);
    if (H > 440) { niche(g, pr + pw + (W - pr - pw) / 2 | 0, fy - 160, 46, 86); gems0.push([pr + pw + (W - pr - pw) / 2 | 0, fy - 188]); src.push([pr + pw + (W - pr - pw) / 2, fy - 188, 120, [.75, .45, 1.1]]); }
    // gallery on the right with the armour, weapons and stores below
    const gy = fy - 112, x0 = pr + pw, gw = W - x0; for (let x = x0; x < W; x += 16) tile(g, 'planks', x, gy, x >> 4 & 3); R(g, x0, gy, gw, 1, W5); beam(g, x0, gy + 7, gw, 6); R(g, x0, gy + 13, gw, 6, 'rgba(8,2,14,.45)'); brace(g, x0, gy + 42, x0 + 28, gy + 13);
    armour(g, x0 + 24, gy); chest(g, W - 40, gy); gems(g, W - 28, gy - 14, .42, 7); gems0.push([W - 28, gy - 24]);
    for (let x = x0 + 2; x < W; x += 9) { R(g, x, gy - 13, 2, 13, W3); R(g, x, gy - 13, 1, 13, W5); } R(g, x0, gy - 15, gw, 3, W4); R(g, x0, gy - 15, gw, 1, W5);
    const ry = gy + 34; beam(g, x0 + 30, ry + 6, gw - 34, 5); beam(g, x0 + 30, ry + 32, gw - 34, 5); for (let i = 0; i < 3; i++) { const x = x0 + 38 + i * 15; if (x > W - 10) break; R(g, x, ry - 2, 3, 42, i === 1 ? W4 : '#6a6286'); if (i === 0) { R(g, x - 4, ry - 6, 11, 5, '#4fe3dc'); R(g, x - 4, ry - 6, 11, 1, '#c8fffb'); R(g, x - 6, ry - 3, 3, 4, '#1b8f96'); R(g, x + 6, ry - 3, 3, 4, '#1b8f96'); } else if (i === 1) { R(g, x + 2, ry - 5, 7, 11, '#c9c0de'); R(g, x + 8, ry - 6, 2, 13, '#fff'); R(g, x - 3, ry - 2, 3, 5, '#8d83a8'); } else { for (let j = 0; j < 12; j++) R(g, x + 1 - (j >> 2), ry - 14 + j, 1 + (j >> 1), 1, j % 3 ? '#c9c0de' : '#fff'); } }
    barrel(g, W - 22, fy + 4); barrel(g, W - 39, fy + 6); barrel(g, W - 31, fy - 13); chest(g, x0 + 8, fy + 6);
    flags.push([x0 + gw / 2 | 0, ceil + 22, 1.4]); src.push([W - 28, gy - 22, 120, [.62, .34, 1]], [x0 + 20, gy + 44, 130, [.7, .47, .34]]);
    post(g, pl, ceil + 4, pw, fy - ceil + 2); post(g, pr, ceil + 4, pw, fy - ceil + 2);
    const hang = (x, k) => { lantern(g, x, ceil + 14, k); lamps.push([x, ceil + 22 + k]); }; hang(pl + pw + 30, clamp(B.y - 90, 10, 60) | 0); hang(pr - 30, clamp(B.y - 90, 10, 60) | 0);
  } else for (const x of [11, W - 11]) { lantern(g, x, ceil + 4, 14); lamps.push([x, ceil + 26]); }
  const torch = (x, y) => { R(g, x - 2, y + 6, 5, 2, '#8d83a8'); R(g, x - 1, y, 3, 11, W4); R(g, x + 1, y, 1, 11, W2); R(g, x - 2, y - 2, 5, 3, '#3a3052'); torches.push([x, y - 3]); };
  if (wide) for (const y of [fy - 60, fy - 236]) if (y > ceil + 90) { torch(pl + 7, y); torch(pr + 7, y); }
  // the board hangs from chains and stands on two posts
  const chain = (x, a, b) => { for (let y = a | 0; y < b; y++) R(g, y % 6 < 3 ? x - 1 : x, y, y % 6 < 3 ? 3 : 1, 1, y % 6 === 0 ? '#c8bfe0' : '#7d7299'); };
  if (wide) for (const x of [B.x + 16 | 0, B.x + B.w - 17 | 0]) chain(x, ceil + 4, B.y + 4);
  for (const x of [B.x + B.w * .035 | 0, B.x + B.w * .965 - 10 | 0]) { R(g, x, B.y, 10, fy + 5 - B.y, W3); R(g, x, B.y, 1, fy + 5 - B.y, W5); R(g, x + 8, B.y, 2, fy + 5 - B.y, W0); beam(g, x - 4, fy + 1, 18, 6); }
  R(g, B.x + 8, bb, B.w - 16, 5, 'rgba(8,2,14,.45)');
  // working floor below the board
  const life = room > 30, tw = wide ? 112 : 78, tx = wide ? W / 2 - 66 | 0 : W * .4 | 0, tl = life ? table(g, tx, fy + 11, tw) : null;
  if (life && wide && room > 44) { torch(tx - 22, bb + 20 | 0); torch(tx + tw + 14, bb + 20 | 0); }
  if (life) { sm = wide ? pl + pw + 62 : 66; anvil(g, sm + 21, fy + 11); if (!wide) { brazier(g, 24, fy + 7); hearth = [24, fy - 12, 20, 24]; } R(g, tl[0] - 1, tl[1] - 7, 3, 7, '#eadfc8'); if (wide) { barrel(g, pl + pw + 18, fy + 9); sword(g, pl + pw + 16, fy - 22, 1, true); chest(g, pr - 40, fy + 9); } }
  const edge = g => { const h = H - fy - 24, o = { deep: .62, reach: 60, tint: [.42, .35, .6] }; g.drawImage(rock(W, h, new Float32Array(W * h).fill(30), () => 'vStone', o), 0, fy + 24); R(g, 0, fy + 24, W, 2, 'rgba(10,2,24,.5)'); g.drawImage(rock(W, ceil - 8, new Float32Array(W * (ceil - 8)).fill(30), () => 'vStone', o), 0, 0); R(g, 0, ceil - 10, W, 2, 'rgba(10,2,24,.6)'); };
  edge(g); const lit = copy(c);
  if (hearth) src.push([hearth[0], hearth[1] - 12, wide ? 230 : 150, [1.1, .62, .3]]); if (tl) src.push([tl[0], tl[1] - 8, 100, [.62, .42, .26]]);
  torches.forEach(([x, y]) => src.push([x, y, 84, [.85, .52, .3]])); lamps.forEach(([x, y]) => src.push([x, y, wide ? 150 : 90, [.62, .42, .5]])); src.push([W / 2, fy - 6, W * .4, [.34, .22, .3]]); if (wide) src.push([m * .4, H * .36, 170, [.42, .24, .42]], [W - m * .4, H * .32, 170, [.4, .24, .62]]);
  shine(g, W, H, null, src, [.3, .22, .42]); edge(g);

  const bn = bannerSprite(30, 78), r = rng(6), dust = Array.from({ length: wide ? 40 : 18 }, () => [r() * W, r() * fy, r() * 6.3, .5 + r()]);
  flags.forEach(([x, y]) => rod(g, x, y, 30));
  const draw = (g, t) => {
    for (const [x, y, p] of flags) for (let j = 0; j < 78; j += 2) { const u = j / 78; g.drawImage(bn, 0, j, 30, 2, Math.round(x - 15 + Math.sin(t * 1.5 + p - u * 4) * u * 3.2), y + j, 30, 2); }
    if (hearth) {
      const [x, y, w, h] = hearth, f = Math.sin(t * 7) * .03 + Math.sin(t * 11.3) * .02; fire(g, x, y, w, t, h); glow(g, x, y - 12, wide ? 88 : 60, '#ff7a1f', .5 + f);
      for (let i = 0; i < 9; i++) { const p = (t * .31 + i * .137) % 1, a = hash(i, Math.floor(t * .31 + i * .137)); g.globalAlpha = 1 - p; R(g, x + (a - .5) * w + Math.sin(t * 2 + i) * 4, y - h * .5 - p * (wide ? 34 : 70), 1, 1, i % 2 ? '#ffc52e' : '#ff8a22'); } g.globalAlpha = 1;
    }
    if (life) {
      // smith: raise, strike, sparks
      const p = t * .9 % 1, sw = p < .55 ? 1 - p / .55 : p < .65 ? 0 : (p - .65) / .35, ax = sm + 20, ay = fy - 8; person(g, sm, fy + 11, SMITH, { tool: 'pick', swing: Math.max(.02, 1 - sw), metal: '#a79cc4', t });
      R(g, ax - 5, ay, 9, 2, p > .5 && p < .75 ? '#fff0b8' : '#ff8a22'); glow(g, ax, ay, 16, '#ff8a22', .4);
      if (p > .55) { const k = (p - .55) / .45, s = Math.floor(t * .9); glow(g, ax, ay, 26, '#ffc52e', (1 - k) * .6); for (let i = 0; i < 12; i++) { const a = -.2 - hash(i, s) * 2.7, v = 16 + hash(s, i) * 22; g.globalAlpha = 1 - k; R(g, ax + Math.cos(a) * v * k, ay + Math.sin(a) * v * k + 30 * k * k, 1, 1, i % 3 ? '#ffc52e' : '#ffffff'); } g.globalAlpha = 1; }
      // clerk behind the table: redraw the table front from the still image
      const cx = tx + tw * .62 | 0; person(g, cx, fy + 7, CLERK, { dir: 1, t }); g.drawImage(c, tx, fy - 10, tw, 22, tx, fy - 10, tw, 22);
      const q = Math.sin(t * 9) > 0 ? 1 : 0, wr = Math.sin(t * .6) > -.4 ? q : 0; R(g, cx + 8 + wr, fy - 16 - wr, 1, 5, '#ffffff'); R(g, cx + 7 + wr, fy - 13 - wr, 1, 3, '#dcc4ff'); R(g, cx + 5, fy - 12, 3, 2, CLERK.skin);
      glow(g, tl[0], tl[1] - 9, 26, '#ff9a26', .4 + Math.sin(t * 6) * .04); const k = Math.sin(t * 8) > .2 ? 1 : 0; R(g, tl[0] - 1, tl[1] - 9, 3, 2, '#ff9a26'); R(g, tl[0], tl[1] - 11 - k, 1, 4 + k, '#fff0b8');
      // applicants: the first waves now and then, the second waits with a letter
      const a = tx + tw + (wide ? 26 : 20); person(g, a, fy + 11, FAN, { dir: -1, t: t + 1 }); if (Math.sin(t * .8) > 0) { const v = Math.sin(t * 9) > 0 ? 1 : 0; R(g, a - 7 - v, fy - 14, 3, 6, FAN.shirt); R(g, a - 8 - v * 2, fy - 17, 3, 3, FAN.skin); }
      const b = a + (wide ? 30 : 24); person(g, b, fy + 10, NEXT, { dir: -1, t: t + 2.2 }); R(g, b - 7, fy - 3, 7, 5, '#fff3d4'); R(g, b - 7, fy - 3, 7, 1, '#ffffff'); R(g, b - 5, fy - 1, 3, 2, '#d8445e');
    }
    torches.forEach(([x, y], i) => { fire(g, x + 1, y + 1, 6, t + i * 3.7, 9); glow(g, x, y - 3, 34, '#ff8a22', .42 + Math.sin(t * 6 + i * 2) * .04); });
    lamps.forEach(([x, y], i) => glow(g, x, y, 52, '#ffb63d', .34 + Math.sin(t * 5 + i * 3) * .03)); gems0.forEach(([x, y]) => glow(g, x, y, 58, '#8b3dff', .5 + Math.sin(t * 1.3) * .1));
    for (const [x, y, p, s] of dust) { g.globalAlpha = .15 + .28 * (.5 + .5 * Math.sin(t * .9 * s + p)); R(g, x + Math.sin(t * .23 * s + p) * 9, ceil + (y + t * 2 * s) % (fy - ceil), 1, 1, '#ffdca0'); } g.globalAlpha = 1;
  };
  return { base: c, lit, draw };
}
