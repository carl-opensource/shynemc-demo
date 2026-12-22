// BoxPvP: a carved arena in the rock, with lava falls and a duel on a short loop.
import { T, mk, hash, vnoise, Grid, light, glow, cluster, lantern, person, PAL } from '../kit.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const rect = g => (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const BR = [['#57465f', '#4d3d55', '#614e69', '#45374d'], ['#6f5b77', '#64506c'], '#2a202f'];
// Brickwork with a light top edge; tone 1 is dressed stone, tone 0 the wall.
function bricks(g, x, y, w, h, { bw = 12, bh = 6, pal = BR[0], hi = '#75607e', line = BR[2], seed = 1 } = {}) {
  const r = rect(g); r(x, y, w, h, line);
  for (let j = 0; j * bh < h; j++) for (let i = -1; i * bw < w; i++) { const a = Math.max(0, i * bw + (j & 1) * (bw >> 1)), b = Math.min(w, (i + 1) * bw + (j & 1) * (bw >> 1) - 1), hh = Math.min(bh - 1, h - j * bh); if (b <= a) continue; const k = hash(i, j, seed); r(x + a, y + j * bh, b - a, hh, pal[k * pal.length | 0]); r(x + a, y + j * bh, b - a, 1, hi); if (k > .8) r(x + a + 2, y + j * bh + 2, 3, 1, line); }
}
function arch(g, cx, half, spring, bottom, seed) {
  const r = rect(g), ring = 7;
  for (let y = spring - half - ring; y < bottom; y++) for (let x = -half - ring; x < half + ring; x++) {
    const dy = Math.min(0, y - spring), d = Math.hypot(x + .5, dy);
    if (d >= half + ring) continue;
    if (d >= half) { const a = dy < 0 ? Math.floor(Math.atan2(dy, x + .5) * (half + 3) / 8) : Math.floor((y - spring) / 8) + 90 + (x > 0 ? 40 : 0), e = dy < 0 ? (((Math.atan2(dy, x + .5) * (half + 3) / 8) % 1) + 1) % 1 < .13 : (y - spring) % 8 === 0; r(cx + x, y, 1, 1, e ? '#2f2536' : d < half + 1 ? '#3a2d42' : d > half + ring - 1.5 ? '#94809f' : ['#76627f', '#6b5774', '#806b89'][hash(a, seed, 3) * 3 | 0]); }
    else { // recess: a second, darker wall further back
      const X = x + half, side = X < 9 && dy === 0, row = Math.floor(y / 6), m = y % 6 === 5 || (X + (row & 1) * 5) % 11 === 0; const v = (y - spring + half) / (bottom - spring + half);
      r(cx + x, y, 1, 1, d > half - 4 && x > 0 ? '#120a18' : side ? (y % 6 === 5 ? '#2a1e2c' : '#4a3745') : m ? '#150d1b' : v > .82 ? '#8a4730' : v > .66 ? '#6b3830' : v > .48 ? '#4c2c30' : v > .3 ? '#352330' : '#261a2b'); }
  }
}
function banner(g, x, y, w, h) {
  const r = rect(g); r(x - 3, y - 2, w + 6, 2, '#c08a2a'); r(x - 3, y - 2, w + 6, 1, '#ffd76a'); r(x - 4, y - 3, 2, 4, '#ffc52e'); r(x + w + 2, y - 3, 2, 4, '#ffc52e');
  for (let i = 0; i < w; i++) { const fold = Math.sin(i / w * 9.4 + .6), n = h - Math.round(Math.abs(i - (w - 1) / 2) < w * .5 ? (1 - Math.abs(i - (w - 1) / 2) / (w / 2)) * 7 : 0); r(x + i, y, 1, n, i === 0 || i === w - 1 ? '#e0a02c' : fold > .4 ? '#d83a4a' : fold > -.4 ? '#bb2538' : '#94182c'); r(x + i, y, 1, 3, 'rgba(20,4,30,.4)'); r(x + i, y + n - 2, 1, 2, '#e0a02c'); }
  const c = x + (w >> 1) - 5, k = y + (h * .36 | 0); ['#   ##   #', '##  ##  ##', '##########', '##########', ' ######## ', '##########'].forEach((s, j) => [...s].forEach((q, i) => q === '#' && r(c + i, k + j, 1, 1, j === 5 ? '#c9820c' : i < 5 ? '#ffe07a' : '#ffc52e'))); r(c + 4, k + 3, 2, 1, '#c92a3b');
}
const chain = (g, x, y, n) => { const r = rect(g); for (let i = 0; i < n; i++) { const k = i % 6; if (k < 4) { r(x - 1, y + i, 1, 1, '#776b8c'); r(x + 1, y + i, 1, 1, '#443a56'); if (k === 0 || k === 3) r(x, y + i, 1, 1, '#998db0'); } else r(x, y + i, 1, 1, '#685c7c'); } };
function chandelier(g, x, y, w) {
  const r = rect(g), h = w >> 1; for (let i = 0; i <= 14; i++) { const k = Math.round(i / 14 * (h - 3)); r(x - k, y - 15 + i, 1, 1, '#8d83a8'); r(x + k, y - 15 + i, 1, 1, '#5d5274'); }
  r(x - 2, y - 18, 5, 4, '#574c70'); r(x - h, y, w, 4, '#3a3052'); r(x - h, y, w, 1, '#8d83a8'); r(x - h + 4, y + 4, w - 8, 2, '#2a2240'); r(x - 2, y + 6, 5, 3, '#c08a2a'); r(x - 1, y + 9, 3, 2, '#ffc52e');
  const n = [-h + 2, -(h >> 1), 0, h >> 1, h - 3]; n.forEach(k => { r(x + k - 1, y - 6, 3, 6, '#efe2cf'); r(x + k + 1, y - 6, 1, 6, '#b8a2a8'); r(x + k - 2, y - 1, 5, 1, '#c08a2a'); }); return n.map(k => [x + k, y - 7]);
}
// Seamless scrolling lava texture.
const LAVA = ['#b5300a', '#e2500f', '#f97a1c', '#ffac35', '#ffe58a'];
function lavaStrip(w, seed) { const P = 128, c = mk(w, P), r = rect(c.getContext('2d')); for (let j = 0; j < P; j++) for (let i = 0; i < w; i++) { const n = q => vnoise(i / 2.3, q / 9, seed) * .65 + vnoise(i / 1.2, q / 4, seed + 1) * .35, u = j / P, v = n(j) * (1 - u) + n(j + P) * 0 + n(j - P) * u, e = i === 0 || i === w - 1 ? .24 : i === 1 || i === w - 2 ? .1 : 0; r(i, j, 1, 1, LAVA[clamp(((v - .2 - e) * 7.4) | 0, 0, 4)]); } return c; }

export default function pvp({ W, H, A, N }) {
  const small = W < 420, base = mk(W, H), g = base.getContext('2d'), r = rect(g), cols = Math.ceil(W / T), rows = Math.round(H / T), M = new Grid();
  // Arena in tiles
  const c0 = Math.max(1, Math.ceil(A.x / T)), c1 = Math.min(cols - 2, Math.floor((A.x + A.w) / T) - 1), floor = Math.min(rows - 4, Math.round((A.y + A.h) / T) - (small ? 1 : 2)), high = small ? 12 : 14, ceil = Math.max(4, floor - high), wide = c1 - c0 + 1, poolW = 2;
  const roof = c => { const e = Math.min(c - c0, c1 - c); return ceil + (e < 2 ? 3 : e < 4 ? 1 : 0); }, inside = (c, q) => c >= c0 && c <= c1 && q >= roof(c) && q < floor, pool = c => c < c0 + poolW || c > c1 - poolW, open = (c, q) => inside(c, q) || (pool(c) && c >= c0 && c <= c1 && q === floor);
  const X0 = c0 * T, X1 = (c1 + 1) * T, cx = Math.round((X0 + X1) / 2), fy = floor * T, top = ceil * T, bay = (X1 - X0) / 3;
  const calm = (x, y) => x > N.x - 26 && x < N.x + N.w + 26 && y > N.y - 26 && y < N.y + N.h + 30;
  for (let c = -1; c <= cols + 1; c++) {
    const dirt = 2.4 + vnoise(c / 3.2, 1, 8) * 2;
    for (let q = -1; q <= rows; q++) {
      if (open(c, q)) continue; let t = q < dirt ? 'dirt' : 'stone'; const x = c * T, y = q * T;
      if (t === 'dirt' && q > 0 && hash(c, q, 4) < .09) t = 'stone'; else if (t === 'stone' && q < dirt + 1.4 && hash(c, q, 5) < .2) t = 'dirt';
      if (t === 'stone' && q > 4 && q < rows - 1 && !calm(x, y)) { const v = vnoise(c / 2.1, q / 1.7, 31), k = hash(c >> 2, q >> 2, 6); if (v > .79) t = k < .4 ? 'oreDia' : k < .72 ? 'oreGold' : 'oreEm'; }
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => open(c + a, q + b)); if (near) t = q >= floor ? 'black' : 'brick';
      M.set(c, q, t);
    }
  }
  /* Back wall */
  bricks(g, X0 - 8, top - 8, X1 - X0 + 16, fy - top + 40, { pal: ['#3d3045', '#382b3f', '#43354b', '#332739'], hi: '#4c3d55', line: '#1f1724' });
  const spring = fy - Math.round((fy - top) * .46), half = Math.round(bay / 2 - (small ? 17 : 21));
  [0, 1, 2].forEach(i => arch(g, Math.round(X0 + bay * (i + .5)), half, spring, fy, i));
  // A portcullis closes the middle arch
  for (let k = -half + 6; k < half - 2; k += 9) { const b = Math.round(Math.sqrt(half * half - k * k)); r(cx + k, spring - b + 1, 2, b - 1 + 34, '#4b4160'); r(cx + k, spring - b + 1, 1, b - 1 + 34, '#6b6084'); r(cx + k, spring + 34, 2, 2, '#8d83a8'); }
  for (const y of [spring - 14, spring + 4, spring + 22]) { const b = y < spring ? Math.floor(Math.sqrt(half * half - (y - spring) ** 2)) - 1 : half; r(cx - b, y, b * 2, 2, '#4b4160'); r(cx - b, y, b * 2, 1, '#6b6084'); }
  // Pillars between the bays, banners on them
  const pw = small ? 18 : 26, pillars = [X0 + bay, X0 + bay * 2].map(Math.round);
  for (const p of pillars) { const x = p - (pw >> 1); bricks(g, x, top, pw, fy - top, { bw: 14, bh: 8, pal: ['#6a5672', '#5f4c67', '#74607c'], hi: '#8f7a99', line: '#34283b', seed: p }); r(x + pw - 5, top, 5, fy - top, 'rgba(16,6,24,.38)'); r(x + pw, top, 5, fy - top, 'rgba(10,3,18,.45)'); for (const [y, e] of [[top + 16, 3], [fy - 8, 3], [fy - 14, 1]]) { r(x - e, y, pw + e * 2, 6, '#7d6886'); r(x - e, y, pw + e * 2, 1, '#ab96b5'); r(x - e, y + 5, pw + e * 2, 1, '#31253a'); } }
  for (const p of pillars) { const w = small ? 16 : 22; banner(g, p - (w >> 1), top + 34, w, small ? 58 : 76); }
  // Shade under the vault
  for (let c = c0; c <= c1; c++) for (let k = 0; k < 5; k++) r(c * T, roof(c) * T + k * 5, T, 5, `rgba(10,3,20,${.5 - k * .1})`);

  /* Rock in front, with large soft stains so the tiles do not read as a grid */
  const rockC = mk(W, H), k = rockC.getContext('2d'); M.draw(k); k.globalCompositeOperation = 'source-atop';
  for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) { const v = vnoise(x / 46, y / 26, 14) * .7 + vnoise(x / 15, y / 9, 15) * .3; if (v < .46) { k.fillStyle = `rgba(22,10,48,${v < .32 ? .38 : v < .4 ? .25 : .12})`; k.fillRect(x, y, 4, 4); } else if (v > .64) { k.fillStyle = 'rgba(190,170,230,.07)'; k.fillRect(x, y, 4, 4); }
    const d = Math.hypot(Math.max(N.x - x, 0, x - N.x - N.w), Math.max(N.y - y, 0, y - N.y - N.h)), q = .42 * (1 - d / 80); if (q > .02) { k.fillStyle = `rgba(20,10,44,${q.toFixed(2)})`; k.fillRect(x, y, 4, 4); } }
  g.drawImage(rockC, 0, 0);
  // Roots reach down out of the soil
  for (let i = 0; i < W / 38; i++) { let x = 14 + i * 38 + hash(i, 1, 50) * 20, d = (hash(i, 2, 50) - .5) * .8; const n = 24 + hash(i, 3, 50) * 38; for (let y = 0; y < n; y++) { d += (hash(i, y, 51) - .5) * .34; d = clamp(d, -.8, .8); x += d; const w = y < n * .35 ? 3 : y < n * .7 ? 2 : 1; r(Math.round(x), y, w, 1, '#a37a56'); r(Math.round(x) + w - 1, y, 1, 1, '#5a3a2a'); if (y > 10 && y % 13 === 5) { const s = hash(i, y, 52) < .5 ? -1 : 1; for (let q = 1; q < 8; q++) r(Math.round(x) + s * q, y + (q >> 1), 1, 1, '#83603f'); } } }

  /* Platform with steps */
  const pwid = Math.round(small ? 116 : 150), ph = 22, py = fy - ph, px = cx - (pwid >> 1);
  const slab = (x, y, w, h) => { bricks(g, x, y, w, h, { bw: 15, bh: 7, pal: ['#7d768f', '#726b85', '#888199'], hi: '#a49db6', line: '#3b354c', seed: 4 }); r(x - 1, y, w + 2, 3, '#b3acc4'); r(x - 1, y, w + 2, 1, '#e0daee'); r(x, y + 3, w, 2, 'rgba(20,8,36,.5)'); };
  slab(px - 16, fy - 8, pwid + 32, 8); slab(px - 8, fy - 15, pwid + 16, 15); slab(px, py, pwid, ph);
  for (let x = px + 8; x < px + pwid - 8; x += 12) { r(x, py + 9, 6, 2, '#ffc52e'); r(x, py + 11, 6, 1, '#a86a0a'); } r(px - 16, fy - 1, pwid + 32, 1, '#2a2138');
  /* Mined blocks waiting in stacks */
  const S = new Grid(), sl = c0 + poolW, sr = c1 - poolW, st = small ? [[0, 0, 'oreDia'], [0, 1, 'gold']] : [[0, 0, 'oreDia'], [1, 0, 'am1'], [0, 1, 'oreGold'], [1, 1, 'oreEm'], [0, 2, 'gold']], mir = { oreDia: 'oreEm', am1: 'gold', oreGold: 'oreDia', oreEm: 'am2', gold: 'oreGold' };
  const room = (px - 16) - sl * T; st.forEach(([a, b, t]) => { if ((a + 1) * T > room + 4) return; S.set(sl + a, floor - 1 - b, t); S.set(sr - a, floor - 1 - b, mir[t]); }); S.draw(g);

  /* Hanging things */
  const cy = top + (small ? 46 : 58); chain(g, cx, top, cy - top - 17); const candles = chandelier(g, cx, cy, small ? 40 : 54);
  const lamps = [Math.round(X0 + bay * .5), Math.round(X0 + bay * 2.5)].map(x => [x, roof(Math.floor(x / T)) * T, small ? 16 : 24]); lamps.forEach(l => lantern(g, ...l));
  for (const [u, n] of [[.27, 34], [.4, 20], [.61, 26], [.73, 40]]) { const x = Math.round(X0 + (X1 - X0) * u); chain(g, x, roof(Math.floor(x / T)) * T, small ? n * .6 : n); }
  /* Crystals set in the rock, away from the text */
  const gems = (small ? [[W - 22, 5.6 * T - 4, .6, .3]] : [[W - 34, 21 * T, 1, -.2], [W * .62, 23 * T, .8, .25], [W - 60, 6.4 * T, .7, .2], [W * .3, 5.6 * T, .55, -.2]]).filter(([x, y]) => !calm(x, y) && !open(Math.floor(x / T), Math.floor(y / T)));
  for (const [x, y, s, a] of gems) { for (let j = -16; j < 5; j++) for (let i = -17; i < 17; i++) if ((i / 16) ** 2 + ((j + 7) / 12) ** 2 < (.8 + hash(i, j, 3) * .3) * s) r(Math.round(x + i * 1), Math.round(y + j), 1, 1, '#1d1133'); cluster(g, x, y + 2, s * .72, x | 0, a); }

  const lit = mk(W, H); lit.getContext('2d').drawImage(base, 0, 0);
  const fw = small ? 12 : 16, falls = [[X0 + (poolW * T - fw >> 1), 0], [X1 - (poolW * T - fw >> 1) - fw, 1]].map(([x, i]) => { const y = roof(Math.floor((x + fw / 2) / T)) * T; return [x, y, fy + 4 - y, lavaStrip(fw, 60 + i)]; });
  const pools = [[X0, poolW * T], [X1 - poolW * T, poolW * T]], lava = [1.35, .66, .3], src = [[cx, cy - 4, [1.3, .98, .66]]];
  src.push([cx, py - 26, [1.1, .82, .62]]); lamps.forEach(([x, y, n]) => src.push([x, y + n + 8, [1.05, .74, .46]])); for (const [x, y, h] of falls) for (let j = 0; j < h; j += 24) src.push([x + fw / 2, y + j + 4, [1.0, .5, .24]]); for (const [x, w] of pools) for (let i = 6; i < w; i += 12) src.push([x + i, fy + 2, lava]);
  gems.forEach(([x, y, s]) => src.push([x, y - 8, [.62 * s, .4 * s, .95 * s]]));
  light(g, W, H, { solids: [[M]], sources: src, floor: [.3, .24, .46], air: .962, rock: .86 });
  // Deeper rock is darker, but the first and last rows stay neutral for the neighbours.
  for (let y = 0; y < rows; y++) { const d = Math.sin(clamp((y - 3) / (rows - 3)) * Math.PI) * .22; if (d > .01) for (let c = 0; c <= cols; c++) if (!open(c, y)) r(c * T, y * T, T, T, `rgba(10,4,28,${d.toFixed(3)})`); }
  lamps.forEach(([x, y, n]) => { r(x - 4, y + n + 4, 8, 8, '#ffb63d'); r(x - 2, y + n + 5, 4, 6, '#fff3bf'); });

  /* Duel: [time, xa, ya, xb, yb, swingA, swingB]; 0 swing = guard, .01 = raised, 1 = struck */
  const D = small ? 27 : 33, L = 9, KEY = [
    [0, -D, 0, D, 0, 0, 0], [1.1, -D + 7, 0, D + 7, 0, 0, 0], [2.3, -D - 6, 0, D - 7, 0, 0, 0], [2.7, -D - 9, 0, D - 7, 0, .02, 0],
    [2.95, -17, -5, D - 9, 0, .12, .1], [3.08, -14, 0, 21, 0, .8, .55], [3.2, -13, 0, 24, -4, 1, .6], [3.45, -13, 0, D + 7, -7, 1, .3], [3.7, -13, 0, D + 14, 0, .9, 0], [4.7, -D + 3, 0, D + 9, 0, 0, 0],
    [5.7, -D + 2, 0, D + 2, 0, 0, 0], [6.1, -D + 3, 0, D + 6, 0, 0, .02], [6.35, -D + 6, 0, 15, -6, .1, .12], [6.48, -23, 0, 12, 0, .55, .8], [6.6, -26, -4, 11, 0, .6, 1], [6.85, -D - 8, -7, 11, 0, .3, 1], [7.1, -D - 14, 0, 11, 0, 0, .9], [8.2, -D - 4, 0, D - 4, 0, 0, 0], [L, -D, 0, D, 0, 0, 0]];
  const pose = t => { let i = 0; while (i < KEY.length - 2 && KEY[i + 1][0] <= t) i++; const a = KEY[i], b = KEY[i + 1], u = clamp((t - a[0]) / (b[0] - a[0])), e = b[0] - a[0] > .6 ? u * u * (3 - 2 * u) : u; return a.map((v, j) => v + (b[j] - v) * e); };
  const embers = Array.from({ length: small ? 16 : 28 }, (_, i) => { const p = pools[i & 1]; return [p[0] + hash(i, 1, 80) * p[1], .08 + hash(i, 2, 80) * .1, hash(i, 3, 80), (i & 1 ? -1 : 1) * (14 + hash(i, 4, 80) * 50)]; });
  // Fighters get a warm rim so they stand out from the wall
  const buf = mk(100, 72), bg = buf.getContext('2d'), rim = mk(100, 72), rg = rim.getContext('2d');
  const fighter = (g, x, y, c, o) => { bg.clearRect(0, 0, 100, 72); person(bg, 50, 60, c, o); rg.globalCompositeOperation = 'source-over'; rg.clearRect(0, 0, 100, 72); rg.drawImage(buf, 0, 0); rg.globalCompositeOperation = 'source-in'; rg.fillStyle = '#ffc99a'; rg.fillRect(0, 0, 100, 72); const X = Math.round(x) - 50, Y = Math.round(y) - 60; g.globalAlpha = .55; g.drawImage(rim, X - 1, Y); g.drawImage(rim, X + 1, Y); g.drawImage(rim, X, Y - 1); g.globalAlpha = 1; g.drawImage(buf, X, Y); };
  const spark = (g, t, x, y) => { if (t < 0 || t > .42) return; const u = t / .42, r = rect(g); glow(g, x, y, 34 * (1 - u * .5), '#ffe9a8', (1 - u) * .95); if (u < .3) { r(x - 7, y, 15, 1, '#ffffff'); r(x, y - 7, 1, 15, '#ffffff'); r(x - 2, y - 2, 5, 5, '#ffffff'); } g.globalAlpha = 1 - u; for (let i = 0; i < 14; i++) { const a = i * .449 + hash(i, 5) * .4, d = (8 + hash(i, 6) * 20) * Math.sqrt(u); r(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d + u * u * 12), i % 3 ? 1 : 2, i % 3 ? 1 : 2, i % 2 ? '#ffc52e' : '#fff6d6'); } g.globalAlpha = 1; };
  return {
    base, lit,
    draw(g, t) {
      const r = rect(g), fl = Math.sin(t * 8.1) * .03 + Math.sin(t * 5.1 + 1) * .04;
      for (const [x, y, h, tex] of falls) { const P = 128, o = (t * 22) % P; g.save(); g.beginPath(); g.rect(x, y, fw, h); g.clip(); for (let j = o - P; j < h; j += P) g.drawImage(tex, x, Math.round(y + j)); g.restore(); r(x - 1, y, fw + 2, 2, '#5a1a0c'); }
      pools.forEach(([x, w], p) => { r(x, fy + 3, w, 13, '#d5440d'); for (let i = 0; i < w; i += 2) { const v = vnoise((x + i) / 7, t * .7, 5 + p), k = Math.round(v * 2); r(x + i, fy + 2 + k, 2, 3, '#ffd75e'); r(x + i, fy + 5 + k, 2, 3, '#ff9a26'); if (vnoise((x + i) / 5, 9 + t * .3, 6) > .62) r(x + i, fy + 10, 2, 2, '#ff8a22'); } const fx = falls[p][0]; for (let i = 0; i < 6; i++) { const u = (t * .9 + i / 6) % 1, X = fx + fw / 2 + (i - 2.5) * 3 * (1 + u); r(Math.round(X), Math.round(fy + 2 - Math.sin(u * 3.14) * 7), 2, 2, u < .5 ? '#ffe58a' : '#ff9a26'); } glow(g, x + w / 2, fy, w * 1.5, '#ff6a1c', .46 + fl); glow(g, fx + fw / 2, falls[p][1] + 40, 40, '#ff6a1c', .24 + fl); });
      candles.forEach(([x, y], i) => { const k = 3 + Math.round(vnoise(i * 3, t * 6, 2) * 2); r(x, y - k + 1, 1, k, '#ffb63d'); r(x, y - 1, 1, 2, '#fff3bf'); }); glow(g, cx, cy - 8, small ? 44 : 58, '#ffb23e', .5 + fl); lamps.forEach(([x, y, n], i) => glow(g, x, y + n + 8, 28, '#ffa63d', .45 + (i ? fl : -fl)));
      gems.forEach(([x, y, s], i) => glow(g, x, y - 9 * s, 24 * s, '#8b3dff', .4 + Math.sin(t * 1.2 + i) * .08));
      const T0 = t % L, p = pose(T0), q = pose(Math.max(0, T0 - .05)), a = cx + p[1], b = cx + p[3], move = (i, j) => Math.abs(p[i] - q[i]) > .12 && p[j] > -1 ? p[i] * .34 : null;
      glow(g, cx, py - 14, small ? 60 : 76, '#ff8a3c', .2 + fl); r(Math.round(a) - 7, py, 14, 1, 'rgba(16,6,30,.55)'); r(Math.round(b) - 7, py, 14, 1, 'rgba(16,6,30,.55)');
      fighter(g, b, py + p[4], PAL.b, { dir: -1, tool: 'sword', metal: '#ffc52e', swing: p[6], walk: move(3, 4), t: t + .8 });
      fighter(g, a, py + p[2], PAL.a, { dir: 1, tool: 'sword', metal: '#5ef2ea', swing: p[5], walk: move(1, 2), t });
      spark(g, T0 - 3.08, cx + 4, py - 21); spark(g, T0 - 6.48, cx - 6, py - 21);
      for (const [x, sp, ph, dx] of embers) { const u = (t * sp + ph) % 1, X = Math.round(x + dx * u + Math.sin(u * 9 + ph * 20) * 5), Y = Math.round(fy - u * (fy - top) * .8); if (!inside(Math.floor(X / T), Math.floor(Y / T))) continue; g.globalAlpha = (1 - u) * .9; r(X, Y, 1 + (ph > .7), 1 + (ph > .7), u < .4 ? '#ffd75e' : '#ff7a2a'); } g.globalAlpha = 1;
    },
  };
}
