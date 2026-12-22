import { mk, tile, vnoise, hash, rng, glow, lantern, person, PAL, Grid } from '../kit.js';

/* ---------- cave helpers, also used by rules.js and help.js ---------- */
export const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w, h); };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Small tileable noise table, -.5 to .5
const Q = 128, NT = new Float32Array(Q * Q);
{ const wn = (x, y, n, s) => { const u = x / Q * n, v = y / Q * n, i = u | 0, j = v | 0, f = u - i, g = v - j, q = (a, b) => hash(a % n, b % n, s); return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g; };
  for (let y = 0; y < Q; y++) for (let x = 0; x < Q; x++) NT[x + y * Q] = wn(x, y, 16, 1) * .6 + wn(x, y, 40, 2) * .4 - .5; }
export const fine = (x, y) => NT[(x & 127) + (y & 127) * Q];
// Per-pixel rock depth: positive in rock, negative in air. fn(x, y) in pixels.
export function depth(W, H, fn, rough = 9) { const D = new Float32Array(W * H); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) D[i] = fn(x, y) + fine(x, y) * rough; return D; }
// Textured rock with bevelled, worn edges. tex(tx, ty) names the tile.
export function rock(W, H, D, tex, { tint = [1, 1, 1], deep = .5, reach = 46, rim = 1 } = {}) {
  const c = mk(W, H), g = c.getContext('2d', { willReadFrequently: true });
  for (let y = 0; y * 16 < H; y++) for (let x = 0; x * 16 < W; x++) { const f = hash(x, y, 6) < .5; g.setTransform(f ? -1 : 1, 0, 0, 1, f ? x * 16 + 16 : x * 16, y * 16); tile(g, tex(x, y), 0, 0, hash(x, y, 3) * 4 | 0); } g.setTransform(1, 0, 0, 1, 0, 0);
  const im = g.getImageData(0, 0, W, H), p = im.data;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const d = D[i], k = i * 4; if (d <= 0) { p[k + 3] = 0; continue; }
    let m = 1.12 - (1 - deep) * Math.min(1, d / reach) + fine((x >> 2) + 31, (y >> 2) + 9) * .34; const s = fine((x + (y >> 1)) * .3 | 0, (y * .42 | 0) + 57); m *= s > .13 ? .78 : s < -.17 ? 1.16 : 1; // strata
    const up = y > 1 && D[i - W] <= 0, up2 = y > 2 && D[i - 2 * W] <= 0, dn = y < H - 1 && D[i + W] <= 0, dn3 = y < H - 4 && D[i + 3 * W] <= 0, l = x > 0 && D[i - 1] <= 0, r = x < W - 1 && D[i + 1] <= 0;
    if (up) m += .5 * rim; else if (up2) m += .22 * rim; else if (dn) m -= .42 * rim; else if (dn3) m -= .2 * rim; else if (l) m += .24 * rim; else if (r) m -= .25 * rim;
    for (let q = 0; q < 3; q++) p[k + q] *= m * tint[q];
  }
  g.putImageData(im, 0, 0); return c;
}
// Round, soft light multiplied over an opaque picture. sources: [x, y, radius, [r, g, b]]; rock swallows light with depth.
export function shine(g, W, H, D, sources, floor = [.3, .24, .46]) {
  const c = 4, w = Math.ceil(W / c), h = Math.ceil(H / c), m = mk(w, h), q = m.getContext('2d'), im = q.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x * c + 2, Y = y * c + 2, d = D ? D[Math.min(W - 1, X) + Math.min(H - 1, Y) * W] : 0, k = d > 0 ? Math.exp(-d / 34) : 1; let a = floor[0], b = floor[1], e = floor[2];
    for (const [sx, sy, r, col] of sources) { const f = 1 - Math.hypot(X - sx, Y - sy) / r; if (f > 0) { const v = f * f * (3 - 2 * f) * k; a += col[0] * v; b += col[1] * v; e += col[2] * v; } }
    const i = (x + y * w) * 4; im.data[i] = Math.min(255, a * 255); im.data[i + 1] = Math.min(255, b * 255); im.data[i + 2] = Math.min(255, e * 255); im.data[i + 3] = 255;
  }
  q.putImageData(im, 0, 0); g.save(); g.globalCompositeOperation = 'multiply'; g.imageSmoothingEnabled = true; g.drawImage(m, 0, 0, w * c, h * c); g.restore();
}
export const copy = c => { const o = mk(c.width, c.height); o.getContext('2d').drawImage(c, 0, 0); return o; };
// Translucent six-sided crystal. ang from vertical, tones dark to light.
export const AMY = ['#1f0a52', '#35108a', '#5320bd', '#7435e4', '#9a5cfb', '#bf90ff', '#e4ccff', '#fbf4ff'];
export function gem(g, x, y, len, w, ang = 0, pal = AMY, dim = 0, seed = 1) {
  const s = Math.sin(ang), c = Math.cos(ang), ex = x + s * len, ey = y - c * len, hw = w / 2, tipL = Math.min(len * .45, w * 1.05), body = len - tipL, side = s > .25 ? -1 : 1, off = (hash(seed, 7) - .5) * .3;
  for (let py = Math.floor(Math.min(y, ey) - hw); py <= Math.max(y, ey) + hw; py++) for (let px = Math.floor(Math.min(x, ex) - hw); px <= Math.max(x, ex) + hw; px++) {
    const dx = px + .5 - x, dy = py + .5 - y, a = dx * c + dy * s, l = dx * s - dy * c; if (l < 0 || l > len) continue;
    const q = l > body ? hw * (1 - (l - body) / tipL) : hw * (.86 + .14 * l / body); if (Math.abs(a) > q) continue;
    const u = a / hw * side, e = Math.abs(a) > q - 1, ridge = off + .18, L = l / len; let v;
    if (l > body + (u < ridge ? -u * 2 : u * 3)) v = u < ridge ? 6.2 : 4;
    else v = u < -.38 + off ? 4.4 : u < ridge + .2 ? 3.1 : 1.6;
    v += (L - .5) * 2.2 + fine(a * 3 + seed * 17 | 0, l * .4 | 0) * 1.7;
    if (Math.abs(u - (-.38 + off)) < 1.1 / hw && l < body) v += 1.6; if (e) v += u < 0 ? .9 : -1.2;
    R(g, px, py, 1, 1, pal[clamp(Math.round(v - dim), 0, 7)]);
  }
}
export function gems(g, x, y, size, seed, base = 0, dim = 0) { const r = rng(seed * 131), n = 7; [0, 6, 1, 5, 2, 4, 3].forEach(i => { const u = i / (n - 1) * 2 - 1, k = 1 - Math.abs(u) * .55; gem(g, x + u * 15 * size * Math.cos(base), y + u * 15 * size * Math.sin(base), (22 + r() * 22) * k * size, (6 + r() * 5) * size * (.6 + k * .4), base + u * .85 + (r() - .5) * .2, AMY, dim + (i % 2) * .5, seed + i); }); }

const RUNE = ['01110100011010110001', '10001010100010001010', '00100011101010100100', '11110000100010011110', '10101011100010001110', '01010111110101001010'];
export default function join({ W, H, A }) {
  const c = mk(W, H), g = c.getContext('2d'), fl = H - 62, wide = A.x > 100, r = rng(77);
  const rows = clamp(Math.floor((fl - Math.max(A.y, 56) - 74) / 16), 8, 13), cols = rows > 10 ? 7 : 6, pw = cols * 16, ph = rows * 16, px = Math.round(A.x + A.w * (wide ? .52 : .56)), x0 = px - pw / 2, y0 = fl - 24 - ph, cy = y0 + ph / 2;
  // cavern outline as height maps
  const map = (n, f) => Float32Array.from({ length: n }, (_, i) => f(i));
  const drips = (n, lo, hi, s) => { const q = rng(s); return Array.from({ length: n }, () => [q() * W, lo + q() * q() * (hi - lo), 4 + q() * 8]); };
  const drip = (L, x, lim) => L.reduce((m, [a, h, w]) => { const d = Math.abs(x - a) / w; return d < 1 ? Math.max(m, (Math.abs(a - px) < pw * .8 ? Math.min(h, lim) : h) * (1 - d) ** 1.35) : m; }, 0);
  const S1 = drips(W / 21 | 0, 12, 74, 5), S2 = drips(W / 17 | 0, 14, 90, 9), M2 = drips(W / 26 | 0, 8, 54, 12);
  const arch = x => ((x - px) / (wide ? 330 : 170)) ** 2 * 30;
  const top = map(W, x => 22 + vnoise(x / 44, 1, 3) * 34 + vnoise(x / 13, 2, 3) * 9 + Math.min(44, arch(x)) + drip(S1, x, 22)), bot = map(W, x => { const d = Math.max(0, Math.abs(x - px) - pw / 2 - 62); return fl - Math.min(56, d * .34) * (.35 + vnoise(x / 30, 5, 3) * .8); });
  const lw = map(H, y => 5 + vnoise(y / 34, 7, 3) * (wide ? 30 : 12)), rw = map(H, y => W - 5 - vnoise(y / 30, 9, 3) * (wide ? 38 : 12));
  const top2 = map(W, x => 44 + vnoise(x / 38, 1, 8) * 52 + Math.min(40, arch(x)) + drip(S2, x, 30)), bot2 = map(W, x => fl - 8 - vnoise(x / 34, 4, 8) * 40 - drip(M2, x, 10));
  const pil = [[px - pw * 1.12, 9], [px + pw * 1.02, 11], [px - pw * 2.9, 13], [px - pw * 4.4, 9]];
  const D = depth(W, H, (x, y) => Math.max(top[x] - y, y - bot[x], lw[y] - x, x - rw[y]), 8), hh = (fl - 60) / 2;
  const D2 = depth(W, H, (x, y) => { let d = Math.max(top2[x] - y, y - bot2[x]); const k = ((y - 60 - hh) / hh) ** 2; for (const [a, w] of pil) d = Math.max(d, w * (.8 + k * 1.9) - Math.abs(x + Math.sin(y / 23 + a) * 3 - a)); return d; }, 11), D0 = depth(W, H, () => 14, 10);
  const deepTex = () => 'vStone';
  g.drawImage(rock(W, H, D0, () => 'vStone', { tint: [.5, .42, .74], deep: .85 }), 0, 0);
  glow(g, px, cy, ph * 1.05, '#8b3dff', .55); glow(g, px, cy, ph * .7, '#a45cff', .3);
  gems(g, px + pw * 1.25, fl - 26, .9, 41, .15, 2.6); gems(g, px - pw * 1.5, fl - 22, .8, 43, -.2, 2.6);
  g.drawImage(rock(W, H, D2, () => 'vStone', { tint: [.4, .33, .62], deep: .6, rim: 1.7 }), 0, 0);
  glow(g, px, cy, ph * .7, '#8b3dff', .16);
  // amethyst grows out of the rock: bases are hidden by the front layer
  const G = [[px + pw * .5 + 62, 1.35, .22], [px - pw * .5 - 78, 1.1, -.2], [px + pw * .5 + 112, .8, .35], [px - pw * 2.35, 1.2, .12], [24, 1.3, .3], [W * .3, .8, 0]];
  G.forEach(([x, s, a], i) => { x = clamp(x, 10, W - 14) | 0; gems(g, x, bot[x] + 6, s * (wide ? 1 : .75), 11 + i, a); });
  [[px + pw * 1.05, .95, .15], [px - pw * .95, .75, -.2], [W - 26, .8, -.4], [38, .9, .3], [px - pw * 2.6, .7, 0]].forEach(([x, s, a], i) => { x = clamp(x, 8, W - 10) | 0; gems(g, x, top[x] - 5, s * (wide ? 1 : .8), 31 + i, Math.PI + a); });
  g.drawImage(rock(W, H, D, deepTex, { deep: .62, reach: 60 }), 0, 0);
  // roots
  for (let i = 0; i < W / 30; i++) { let x = r() * W, n = 18 + r() * 52, y = top[x | 0] - 6, dx = 0; if (Math.abs(x - px) < pw * .7) n *= .4; for (let k = 0; k < n; k++) { dx += (r() - .5) * .5; dx *= .86; x += dx; const w = k < n * .35 ? 2 : 1; R(g, x, y + k, w, 1, k % 7 ? '#5d3f5a' : '#82607c'); if (k > 8 && r() < .05) for (let j = 0, q = r() < .5 ? -1 : 1; j < 7; j++) R(g, x + q * j * .8, y + k + j, 1, 1, '#4c3350'); } if (i % 3 === 0) { R(g, x - 1, y + n, 3, 3, '#b27cff'); R(g, x, y + n, 1, 1, '#f1e2ff'); } }
  // stepped quartz base
  [[72, 0], [44, 8], [20, 16]].forEach(([e, h]) => { const w = pw + e, x = px - w / 2, y = fl - h - 8; for (let i = 0; i < w; i += 16) { g.save(); g.beginPath(); g.rect(x, y, w, 8); g.clip(); tile(g, 'quartz', x + i, y, i / 16 % 4); g.restore(); } R(g, x, y, w, 8, 'rgba(96,60,170,.32)'); R(g, x, y, w, 1, '#ffffff'); R(g, x, y + 6, w, 2, '#9a89bd'); R(g, x, y, 1, 8, '#fff'); R(g, x + w - 2, y, 2, 8, '#a797c8'); });
  R(g, px - pw / 2 - 36, fl, pw + 72, 2, 'rgba(12,3,34,.6)');
  // obsidian frame with a broken shoulder
  const f = new Grid(); for (let y = 0; y < rows; y++) { f.set(0, y, 'obsidian'); f.set(cols - 1, y, 'obsidian'); } for (let x = 0; x < cols; x++) { f.set(x, 0, 'obsidian'); f.set(x, rows - 1, 'obsidian'); }
  [[-1, 0], [-1, 1], [-1, rows - 1], [cols, rows - 1], [0, -1], [1, -1], [cols - 2, -1], [cols, 1]].forEach(([x, y]) => f.set(x, y, 'obsidian'));
  f.del(cols - 1, 0); f.draw(g, x0, y0);
  for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) if (f.has(x, y)) { R(g, x0 + x * 16, y0 + y * 16, 16, 1, 'rgba(150,105,235,.34)'); R(g, x0 + x * 16, y0 + y * 16, 1, 16, 'rgba(150,105,235,.22)'); R(g, x0 + x * 16, y0 + y * 16 + 15, 16, 1, 'rgba(6,0,20,.6)'); }
  gem(g, px, y0 + 4, 24, 12, 0); gem(g, px - 7, y0 + 4, 13, 7, -.5); gem(g, px + 7, y0 + 4, 14, 7, .5);
  const ix = x0 + 16, iy = y0 + 16, iw = pw - 32, ih = ph - 32; R(g, ix, iy, iw, ih, '#1e0650');
  // fallen blocks and rubble
  [[px + pw / 2 + 44, 12], [px + pw / 2 + 30, 7], [px - pw / 2 - 47, 8]].forEach(([x, s]) => { g.save(); g.translate(x, fl - s + 1); g.beginPath(); g.rect(0, 0, s, s); g.clip(); tile(g, 'obsidian', 0, 0, 1); g.restore(); R(g, x, fl - s + 1, s, 1, '#7a57bd'); });
  for (let i = 0; i < 26; i++) { const x = clamp(px + (r() - .5) * pw * 3, 2, W - 4) | 0; R(g, x, bot[x] - 1, 1 + r() * 3, 2, ['#574a7d', '#7a6ba3', '#3a2f59'][i % 3]); }
  // lantern posts
  const posts = [[-1, px - pw / 2 - (wide ? 76 : 52)], [1, Math.min(W - 18, px + pw / 2 + (wide ? 74 : 52))]].map(([s, x]) => { x = Math.max(12, x) | 0; const y = Math.min(fl, bot[x]) | 0; for (let j = 0; j < 58; j++) { R(g, x - 2, y - j, 5, 1, '#6b4530'); R(g, x - 2, y - j, 1, 1, '#94663f'); R(g, x + 2, y - j, 1, 1, '#432a22'); if (j % 9 === 4) R(g, x - 1, y - j, 3, 1, '#523322'); } R(g, x - 4, y - 4, 9, 4, '#4a3557'); R(g, x - 4, y - 4, 9, 1, '#8571a0'); R(g, x - 4, y - 61, 9, 4, '#7d5234'); R(g, x - 4, y - 61, 9, 1, '#b07c4c'); const a = s * -13; R(g, Math.min(x, x + a), y - 54, 14, 3, '#7d5234'); R(g, Math.min(x, x + a), y - 54, 14, 1, '#b07c4c'); for (let k = 0; k < 7; k++) R(g, x + Math.sign(a) * (2 + k), y - 44 - k, 2, 2, '#523322'); lantern(g, x + a, y - 51, 5); return [x + a, y - 40]; });
  // timber ceiling of the library below
  for (let x = 0; x < W; x += 16) tile(g, 'planks', x, H - 16, x / 16 % 4); R(g, 0, H - 16, W, 16, 'rgba(52,22,40,.5)'); R(g, 0, H - 24, W, 8, '#5a3826'); R(g, 0, H - 24, W, 1, '#9a6c46'); R(g, 0, H - 17, W, 1, '#2a1620');
  for (let x = 14; x < W; x += 64) { R(g, x, H - 27, 12, 14, '#70472e'); R(g, x, H - 27, 12, 1, '#b07c4c'); R(g, x, H - 27, 1, 14, '#94663f'); R(g, x + 10, H - 27, 2, 14, '#412718'); R(g, x + 5, H - 22, 2, 2, '#c4b8d8'); }
  // runes: faint in stone, pulsing in draw
  const run = mk(W, H), q = run.getContext('2d'); for (let y = 1, k = 0; y < rows - 1; y += 2) for (const x of [0, cols - 1]) { const b = RUNE[k++ % 6]; [...b].forEach((v, i) => v === '1' && R(q, x0 + x * 16 + 4 + (i % 5) * 1.6, y0 + y * 16 + 4 + (i / 5 | 0) * 2, 2, 2, '#c99cff')); }
  for (const [x, y] of [[1.3, 0], [cols - 2.4, 0], [0, rows - 1.8]]) { let a = x0 + x * 16, b = y0 + y * 16 + 2; for (let k = 0; k < 11; k++) { R(q, a, b, 1, 1, '#a45cff'); a += hash(k, x * 9 | 0) < .5 ? 1 : 0; b += 1; } }
  g.globalAlpha = .45; g.drawImage(run, 0, 0); g.globalAlpha = 1;
  const lit = copy(c), warm = [.95, .66, .36];
  shine(g, W, H, D, [[px, cy, ph * 1.25, [.7, .5, 1.05]], [px, fl, ph * .95, [.26, .16, .4]], ...posts.map(([x, y]) => [x, y, 92, warm]), [30, H * .55, 130, [.35, .2, .6]], [W * .34, H * .3, 170, [.3, .18, .45]]], [.46, .37, .64]);
  // man in portal light, two breathing frames
  const man = [0, 1].map(k => { const m = mk(40, 40), h = m.getContext('2d'); person(h, 18, 36, PAL.a, { t: k * .785 }); h.globalCompositeOperation = 'source-atop'; h.fillStyle = 'rgba(70,20,150,.16)'; h.fillRect(0, 0, 40, 40); const o = mk(40, 40), z = o.getContext('2d'); z.drawImage(m, 1, 0); z.globalCompositeOperation = 'source-atop'; z.fillStyle = '#9a68ee'; z.fillRect(0, 0, 40, 40); z.globalCompositeOperation = 'source-over'; z.drawImage(m, 0, 0); return o; }), mx = px - pw / 2 - 29;
  const bits = [[pw / 2 - 4, -10, 11, 1], [pw / 2 + 12, -22, 8, 2], [pw / 2 + 9, 2, 6, 3], [pw / 2 - 12, -28, 5, 4], [pw / 2 + 24, -8, 4, 5]].map(([a, b, s, k]) => { const m = mk(s, s), h = m.getContext('2d'); tile(h, 'obsidian', -k, -k, k % 4); R(h, 0, 0, s, 1, '#8c67d6'); R(h, 0, 0, 1, s, '#6a49ad'); R(h, 0, s - 1, s, 1, '#0c0518'); h.clearRect(s - 1, 0, 1, 1); h.clearRect(0, s - 1, 1, 1); return [px + a, y0 + b, m, k]; });
  // swirl: one image pixel per 2px cell
  const cw = iw >> 1, ch = ih >> 1, sw = mk(cw, ch), sg = sw.getContext('2d'), im = sg.createImageData(cw, ch), pre = [], tones = ['#170542', '#2c0b78', '#4a17b0', '#6a25dc', '#8b3dff', '#b27cff', '#e0c6ff', '#ffffff'].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const a = (x + .5 - cw / 2) / (cw / 2), b = (y + .5 - ch / 2) / (ch / 2), l = Math.hypot(a, b); pre.push([Math.atan2(b, a), l, (vnoise(x / 5, y / 5, 4) - .5) * 1.7, Math.max(Math.abs(a), Math.abs(b))]); }
  const dust = Array.from({ length: 44 }, (_, i) => [r() * 6.28, 70 + r() * 90, .05 + r() * .07, r(), i % 5 ? '#c79cff' : '#fff1ff', i % 4 ? 1 : 2]);
  const draw = (g, t) => {
    const T3 = Math.floor(t * 15) / 15;
    for (let i = 0; i < pre.length; i++) { const [a, l, n, e] = pre[i], s1 = Math.sin(a * 2 + l * 8 + n - T3 * 1.5), s2 = Math.sin(a * 3 - l * 9 + n * 2 + T3 * .9), v = 3.1 + s1 * 1.75 + s2 * .8 + (l < .42 ? (.42 - l) * 7 : 0) + (e > .93 ? 1.5 : 0) - l * .4, k = tones[clamp(Math.round(v), 0, 7)], j = i * 4; im.data[j] = k[0]; im.data[j + 1] = k[1]; im.data[j + 2] = k[2]; im.data[j + 3] = 255; }
    sg.putImageData(im, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(sw, ix, iy, iw, ih);
    const pulse = .5 + Math.sin(t * 1.3) * .5; glow(g, px, cy, ph * .78, '#8b3dff', .34 + pulse * .08);
    g.save(); g.translate(px, fl - 6); g.scale(1, .2); glow(g, 0, 0, pw * 1.35, '#8b3dff', .4 + pulse * .1); g.restore();
    g.globalAlpha = .35 + pulse * .55; g.drawImage(run, 0, 0); g.globalAlpha = 1;
    for (const [x, y, m, k] of bits) g.drawImage(m, Math.round(x), Math.round(y + Math.sin(t * .8 + k * 1.7) * 2.5));
    g.drawImage(man[Math.sin(t * 2) > .3 ? 1 : 0], mx - 18, fl - 44);
    for (const [a, d, s, o, col, z] of dust) { const p = (t * s + o) % 1, l = d * (1 - p) ** 1.2, b = a + p * 2.6; g.globalAlpha = Math.min(1, p * 5) * Math.min(1, (1 - p) * 6); R(g, px + Math.cos(b) * l * 1.1, Math.min(fl - 2, cy + Math.sin(b) * l), z, z, col); } g.globalAlpha = 1;
    posts.forEach(([x, y], i) => glow(g, x, y, 34, '#ffb63d', .5 + Math.sin(t * 7 + i * 2) * .03 + Math.sin(t * 2.7 + i) * .04));
  };
  return { base: c, lit, draw };
}
