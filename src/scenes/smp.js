// Survival: a homestead at sunset. The sun, mountains and hills live in back() with a little parallax.
import { T, mk, hash, vnoise, rgb, mix, rng, Grid, light, glow, foliage, LEAF, tree, spruce, cloudSprite, person, PAL, animal } from '../kit.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const PAD = 12;
// Kit foliage is lit from the right; the sun is on the left here.
const mirrored = (g, x, fn) => { g.save(); g.translate(2 * Math.round(x), 0); g.scale(-1, 1); fn(); g.restore(); };

// One mountain range. peaks: [x, height, slope, snow depth]. Colours fade into haze towards the foot.
function range(W, H, foot, peaks, { lit, shade, rim, haze, sunX, seed, rough = 1, mist = 90, top = .15 }) {
  const c = mk(W + PAD * 2, H), g = c.getContext('2d'), w = c.width, im = g.createImageData(w, H), D = im.data;
  const ramp = h => Array.from({ length: 9 }, (_, i) => rgb(mix(h, haze, i / 8)));
  const L = [ramp(lit), ramp(mix(lit, shade, .4)), ramp(shade), ramp(mix(shade, '#1a0838', .18)), ramp('#ffe9e4'), ramp('#b79be8'), ramp(rim)];
  const own = new Int8Array(w); for (let x = 0; x < w; x++) { let b = -1e9; peaks.forEach((k, i) => { const h = k[1] - Math.abs(x - PAD - k[0]) * k[2]; if (h > b) { b = h; own[x] = i; } }); }
  for (let x = 0; x < w; x++) {
    const X = x - PAD, q = X >> 1; let best = -1e9, p = peaks[0];
    for (const k of peaks) { const h = k[1] - Math.abs(X - k[0]) * k[2]; if (h > best) { best = h; p = k; } }
    const h = Math.max(6, best) + ((vnoise(q / 7, 1, seed) - .5) * 18 + (vnoise(q / 2.2, 2, seed) - .5) * 7) * rough, y0 = Math.round(foot - h), dom = p;
    for (let y = Math.max(0, y0); y < H; y++) {
      p = y - y0 < 3 ? dom : peaks[own[clamp(Math.round(x + (vnoise(y / 10, 7, seed) - .5) * 46 * clamp((y - y0) / 24)), 0, w - 1)]]; const sun = Math.sign(sunX - p[0]) || 1, crest = foot - p[1];
      const away = clamp((y - crest) / 30), ridge = (X - p[0]) + (vnoise(y / 8, p[0], seed) - .5) * 34 * away, face = Math.sign(ridge) === sun;
      const n = vnoise(X / 9 + y / 13 * sun, y / 8, seed + 3); let k = face ? (n > .62 ? 1 : 0) : (n > .6 ? 3 : 2);
      if (p[3] && y < crest + p[3] * (.55 + vnoise(X / 4, 5, seed) * .9)) k = face ? 4 : 5;
      if (y - y0 < 2 && Math.sign(X - p[0]) === sun) k = 6;
      const f = clamp(top + (1 - top) * (1 - (foot - y) / mist), 0, 1) * 8, z = Math.min(8, Math.floor(f + BAYER[(y & 3) * 4 + (x & 3)] / 16)), C = L[k][z], i = (x + y * w) * 4;
      D[i] = C[0]; D[i + 1] = C[1]; D[i + 2] = C[2]; D[i + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0); return c;
}

// The kit spruce leaves a gap under its tip at larger sizes.
const pine = (g, x, y, s, seed) => { foliage(g, [[x, y - 78 * s, 5 * s], [x, y - 73 * s, 6 * s]], LEAF.spruce, seed, { cell: 3, ragged: .1 }); spruce(g, x, y, s, seed); };

// Rolling meadow in the middle distance, with small trees standing on it.
function hills(W, H, y0, amp, pal, seed, trees, tint) {
  const c = mk(W + PAD * 2, H), g = c.getContext('2d'), top = x => Math.round(y0 - (vnoise(x / 95, 3, seed) * amp + vnoise(x / 31, 4, seed) * amp * .25));
  trees.forEach(([x, s, kind], i) => mirrored(g, x + PAD, () => kind ? tree(g, x + PAD, top(x) + 3, s, LEAF.green, i + seed) : pine(g, x + PAD, top(x) + 3, s, i + seed)));
  const w = c.width, m = mk(w, H), q = m.getContext('2d'), im = q.createImageData(w, H), C = pal.map(rgb);
  for (let x = 0; x < w; x++) { const t = top(x - PAD); for (let y = Math.max(0, t); y < H; y++) { const v = vnoise(x / 7, y / 5, seed + 1) * .8 + .1 - (y - t) / 90; im.data.set([...C[y - t < 2 ? 3 : v > .52 ? 2 : v > .2 ? 1 : 0], 255], (x + y * w) * 4); } }
  q.putImageData(im, 0, 0); g.drawImage(m, 0, 0);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = tint; g.fillRect(0, 0, c.width, H); return c;
}

const ROOF = ['#26124f', '#3c1f78', '#532f9b', '#6d42bd', '#8c5edb', '#c9a8ff'], PLANK = ['#7d5434', '#9a6c42', '#b48452', '#cd9f69'], LOG = ['#38231a', '#543526', '#704932', '#8f6243'];
const rect = g => (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function planks(g, x, y, w, h) { const r = rect(g); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const b = (y + j) / 6 | 0, m = ((y + j) % 6 + 6) % 6, seam = ((x + i + b * 13) % 27) === 0; r(x + i, y + j, 1, 1, m === 5 || seam ? PLANK[0] : PLANK[clamp(1 + (hash(b, (x + i + b * 13) / 27 | 0, 4) * 1.6 + vnoise((x + i) / 6, y + j, 2) * 1.1 | 0) + (m === 0 ? 1 : 0) - 1, 1, 3)]); } }
function post(g, x, y, w, h) { const r = rect(g); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) r(x + i, y + j, 1, 1, LOG[clamp((1 - i / w) * 3.2 + (vnoise(i, j / 6, x) - .5) * 1.8 | 0, 0, 3)]); }
function beam(g, x, y, w, h) { const r = rect(g); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) r(x + i, y + j, 1, 1, LOG[clamp((1 - j / h) * 3 + (vnoise(i / 7, j, y) - .5) * 1.8 | 0, 0, 3)]); }
function stones(g, x, y, w, h, seed = 1) { const r = rect(g); r(x, y, w, h, '#383349'); for (let j = 0; j < h; j += 5) { let i = -(hash(j, seed) * 5 | 0); while (i < w) { const n = 5 + (hash(i, j, seed) * 5 | 0), a = Math.max(0, i), b = Math.min(w, i + n - 1), k = hash(i, j, seed + 1), hh = Math.min(4, h - j); if (b > a) { r(x + a, y + j, b - a, hh, ['#6d6881', '#7e7992', '#8f8aa3'][k * 3 | 0]); r(x + a, y + j, b - a, 1, '#aaa5bd'); r(x + a, y + j + hh - 1, b - a, 1, '#575269'); } i += n; } } }
function win(g, x, y, w, h) { const r = rect(g); r(x - 2, y - 2, w + 4, h + 4, LOG[1]); r(x - 2, y - 2, w + 4, 1, LOG[3]); for (let j = 0; j < h; j++) r(x, y + j, w, 1, ['#ffb23e', '#ffc85a', '#ffdc82', '#ffeeb4'][clamp(j / h * 4 | 0, 0, 3)]); r(x + 1, y + 1, 2, 2, '#fff8da'); r(x + (w >> 1), y, 1, h, LOG[2]); r(x, y + (h >> 1), w, 1, LOG[2]); }
function shutters(g, x, y, w, h) { const r = rect(g); for (const X of [x - 8, x + w + 2]) { r(X, y - 1, 6, h + 2, ROOF[1]); for (let j = 1; j < h; j += 3) r(X + 1, y + j, 4, 1, ROOF[4]); r(X, y - 1, 1, h + 2, ROOF[3]); } }
function flowers(g, x, y, w) { const r = rect(g); for (let i = 0; i < w; i++) { const k = hash(i, x, 8); r(x + i, y - 1 - (k * 4 | 0), 1, 2 + (k * 4 | 0), k > .5 ? '#4f9a4a' : '#357343'); } for (let i = 1; i < w - 1; i += 3) { const k = hash(i, x, 9), Y = y - 3 - (k * 3 | 0); r(x + i, Y, 2, 2, ['#ff86cb', '#ffc52e', '#f4e8ff'][k * 3 | 0]); } r(x - 1, y + 1, w + 2, 4, LOG[2]); r(x - 1, y + 1, w + 2, 1, LOG[3]); r(x, y + 5, w, 2, 'rgba(20,6,40,.4)'); }

// (x, y): left wall of the main block at ground level. Returns the light-emitting openings.
const HOUSE = { w: 84, wing: 60 };
function house(g, x, y) {
  const r = rect(g), W = HOUSE.w, V = HOUSE.wing, wx = x + W, wins = [], shade = (a, b, w, h, k) => r(a, b, w, h, `rgba(20,6,40,${k})`);
  // Wing
  planks(g, wx, y - 42, V, 42); stones(g, wx, y - 9, V + 2, 9, 5); post(g, wx + V - 7, y - 42, 7, 34); beam(g, wx, y - 42, V, 4); shade(wx, y - 42, 12, 42, .28);
  shutters(g, wx + 22, y - 32, 16, 14); win(g, wx + 22, y - 32, 16, 14); wins.push([wx + 22, y - 32, 16, 14]); flowers(g, wx + 20, y - 15, 20);
  // Chimney
  stones(g, wx + 34, y - 98, 15, 38, 9); r(wx + 32, y - 101, 19, 4, '#8f8aa3'); r(wx + 32, y - 101, 19, 1, '#bbb6cc'); r(wx + 32, y - 98, 19, 1, '#4b465c'); shade(wx + 44, y - 97, 5, 36, .35);
  // Wing roof: a shingled plane seen from the side
  for (let j = 0; j < 40; j++) { const row = j / 5 | 0, m = j % 5, right = wx + V + 9 - (row * 2); for (let X = wx - 6; X < right; X++) { const c = (X + (row & 1) * 4) / 8 | 0, e = (X + (row & 1) * 4) % 8 === 0, k = 2 + (hash(c, row, 11) * 2 | 0) + (row > 5 ? 0 : 0); r(X, y - 36 - j, 1, 1, m === 0 ? ROOF[1] : e ? ROOF[1] : m === 4 ? ROOF[Math.min(5, k + 1)] : ROOF[k]); } }
  r(wx - 6, y - 78, V + 1, 3, ROOF[4]); r(wx - 6, y - 78, V + 1, 1, ROOF[5]); r(wx, y - 36, V + 9, 2, '#1e0f36'); shade(wx, y - 34, V, 5, .5); shade(wx, y - 29, V, 3, .25);
  // Main block: gable towards the viewer
  const half = W / 2 + 11, cx = x + W / 2, under = i => y - 51 - Math.floor((half - Math.abs(i)) / 4) * 5;
  for (let i = -W / 2; i < W / 2; i++) { const t = under(i < 0 ? i : i + 1) - 2; planks(g, cx + i, t, 1, y - t); }
  stones(g, x - 2, y - 10, W + 4, 10, 2); post(g, x, y - 62, 8, 52); post(g, x + W - 8, y - 62, 8, 52); beam(g, x - 2, y - 50, W + 4, 6); shade(x, y - 44, W, 3, .35); post(g, cx - 3, y - 104, 6, 14);
  for (let i = 0; i < 13; i++) { r(x + 8 + i, y - 51 - i, 4, 2, LOG[2]); r(x + W - 12 - i, y - 51 - i, 4, 2, LOG[1]); }
  for (let i = -half; i < half; i++) {
    const b = under(i < 0 ? i : i + 1), right = i >= 0; if (Math.abs(i) < W / 2) { shade(cx + i, b, 1, 6, .5); shade(cx + i, b + 6, 1, 4, .25); }
    for (let k = 0; k < 16; k++) { const row = k / 5 | 0, m = k % 5, u = Math.floor((i + (row & 1) * 4) / 8), v = 2 + (hash(u, row, 21) * 2 | 0) - (right ? 1 : 0) + (m === 0 ? 1 : 0); r(cx + i, b - 16 + k, 1, 1, k > 13 ? '#1e0f36' : k > 11 ? LOG[right ? 1 : 2] : k === 0 ? ROOF[right ? 4 : 5] : m === 4 || ((i + (row & 1) * 4) % 8 === 0) ? ROOF[right ? 0 : 1] : ROOF[v]); }
  }
  r(cx - 4, y - 134, 8, 4, ROOF[4]); r(cx - 4, y - 134, 8, 1, ROOF[5]); r(cx - 1, y - 139, 2, 5, '#c98a1a');
  win(g, cx - 7, y - 85, 14, 17); wins.push([cx - 7, y - 85, 14, 17]); shutters(g, cx - 7, y - 85, 14, 17); flowers(g, cx - 9, y - 64, 18);
  // Door, step, window
  const dx = x + 17; r(dx - 3, y - 38, 22, 33, LOG[0]); r(dx - 3, y - 38, 22, 2, LOG[3]); r(dx - 3, y - 36, 2, 31, LOG[2]);
  for (let i = 0; i < 16; i++) r(dx + i, y - 35, 1, 30, i % 4 === 3 ? '#5b2f1f' : i % 4 ? '#8f5130' : '#a7643c'); r(dx, y - 29, 16, 2, '#3a3052'); r(dx, y - 13, 16, 2, '#3a3052'); r(dx + 5, y - 34, 6, 4, '#ffd36b'); r(dx + 12, y - 21, 2, 2, '#ffc52e');
  r(dx - 5, y - 5, 26, 5, '#7e7992'); r(dx - 5, y - 5, 26, 1, '#b8b3ca'); r(dx - 5, y - 1, 26, 1, '#4b465c');
  shutters(g, x + 54, y - 34, 14, 15); win(g, x + 54, y - 34, 14, 15); wins.push([x + 54, y - 34, 14, 15]); flowers(g, x + 52, y - 16, 18);
  return { wins, smoke: [wx + 41, y - 102], porch: [x + 40, y - 35] };
}
function porchLamp(g, x, y) { const r = rect(g); r(x - 1, y - 3, 6, 1, '#2b2340'); r(x + 1, y - 2, 1, 2, '#2b2340'); r(x - 1, y, 5, 1, '#3a3052'); r(x - 1, y + 1, 5, 6, '#ffb63d'); r(x, y + 2, 3, 4, '#fff3bf'); r(x - 1, y + 7, 5, 1, '#3a3052'); }
function fence(g, x0, x1, y) { const r = rect(g); r(x0, y - 11, x1 - x0, 2, LOG[3]); r(x0, y - 9, x1 - x0, 1, LOG[0]); r(x0, y - 5, x1 - x0, 2, LOG[2]); r(x0, y - 3, x1 - x0, 1, LOG[0]); for (let x = x0; x <= x1; x += 13) { r(x, y - 15, 4, 15, LOG[2]); r(x, y - 15, 1, 15, LOG[3]); r(x + 3, y - 15, 1, 15, LOG[0]); r(x, y - 16, 4, 1, '#b48452'); } }

export default function smp({ W, H, A, N }) {
  const small = W < 420, base = mk(W, H), g = base.getContext('2d'), rows = Math.round(H / T), cols = Math.ceil(W / T), G0 = rows - 5, gy = G0 * T;
  // Layout, in pixels
  const hx = small ? Math.round(W * .33) : Math.round((A.x + A.w * .2) / T) * T, hEnd = hx + HOUSE.w + HOUSE.wing, pond = small ? [0, 1] : [Math.round(W * .2 / T), Math.round(W * .39 / T)];
  const sunX = small ? Math.round(W * .17) : Math.round((pond[0] + pond[1] + 1) / 2 * T), foot = gy - 34, sunY = foot - (small ? 84 : 66);
  const lift = Array.from({ length: cols + 1 }, (_, c) => { const x = c * T; if (c >= pond[0] - 1 && c <= pond[1] + 1) return 0; if (x > hx - 28 && x < hEnd + 20) return 0; if (c < pond[0]) return Math.min(2, Math.ceil((pond[0] - 1 - c) / 3)); if (x > W - 40 && !small) return 1; return 0; });
  const surf = x => gy - (lift[clamp(Math.floor(x / T), 0, cols)] || 0) * T;

  /* Behind: sun, sky haze, mountains, meadow */
  const HB = gy + 10, haze = '#f09ccf', px = p => p.map(([u, ...q]) => [u * W, ...q]);
  const far = range(W, HB, foot, small ? px([[.62, 150, 1.05, 34], [.0, 66, .6, 0], [1.02, 96, .8, 0]]) : px([[.02, 118, .72, 0], [.22, 74, .7, 0], [.5, 128, .8, 0], [.665, 196, 1.0, 46], [.82, 134, .8, 16], [1.0, 158, .85, 26]]), { lit: '#c98be6', shade: '#8a5fd0', rim: '#ffd9c0', haze, sunX, seed: 21, top: .12, mist: 120 });
  const mid = range(W, HB, foot + 10, small ? px([[.4, 66, .55, 0], [.92, 90, .7, 0]]) : px([[.1, 82, .55, 0], [.42, 64, .5, 0], [.58, 92, .6, 0], [.9, 104, .6, 0]]), { lit: '#9a58c9', shade: '#6638a8', rim: '#ffb08f', haze: '#dd80cc', sunX, seed: 33, top: .06, mist: 84 });
  const near = range(W, HB, foot + 26, small ? px([[.0, 50, .4, 0], [.6, 62, .5, 0], [1, 52, .5, 0]]) : px([[.0, 78, .5, 0], [.26, 36, .3, 0], [.48, 60, .45, 0], [.76, 74, .5, 0], [1.02, 80, .5, 0]]), { lit: '#673a9e', shade: '#44247e', rim: '#f58fae', haze: '#a45bb8', sunX, seed: 47, rough: .7, top: .02, mist: 60 });
  const R = rng(5), farTrees = []; for (let x = 6; x < W + 6; x += 15 + R() * 26) farTrees.push([Math.round(x), .24 + R() * .2, R() < .35]);
  const meadow = hills(W, HB, gy - 12, 34, ['#3f6a5c', '#4d7f62', '#5f9869', '#f0c08a'], 61, farTrees, 'rgba(190,80,170,.2)');
  const R2 = rng(12), midTrees = []; for (let x = 10; x < W; x += 34 + R2() * 46) if (!(x > pond[0] * T - 16 && x < pond[1] * T + 30)) midTrees.push([Math.round(x), .5 + R2() * .28, R2() < .5]);
  const slope = hills(W, HB, gy + 8, 26, ['#2b5a45', '#387549', '#4d934f', '#d3c873'], 77, midTrees, 'rgba(80,30,110,.2)');
  const sun = mk(140, 140), sg = sun.getContext('2d'); [[70, 'rgba(255,190,150,.10)'], [54, 'rgba(255,196,140,.16)'], [40, 'rgba(255,214,150,.30)']].forEach(([k, c]) => { sg.fillStyle = c; sg.fillRect(70 - k, 70 - k, k * 2, k * 2); });
  for (let j = 0; j < 56; j++) for (let i = 0; i < 56; i++) { const e = Math.max(Math.abs(i - 27.5), Math.abs(j - 27.5)), v = e / 28 + (j / 56) * .5 + BAYER[(j & 3) * 4 + (i & 3)] / 90; sg.fillStyle = v < .62 ? '#fffbe2' : v < 1.0 ? '#fff0b0' : v < 1.25 ? '#ffd97a' : '#ffb86a'; sg.fillRect(42 + i, 42 + j, 1, 1); }
  const CL = ['#8e4fc4', '#ad66cf', '#cf82d6', '#eb9fd6', '#ffbfd4', '#ffe2dc'];
  const clouds = (small ? [[.72, N.y + N.h + 14, 80, 3], [.1, N.y + N.h + 40, 60, 8]] : [[.6, 92, 150, 3], [.88, 48, 120, 5], [.46, 190, 110, 8], [.1, 196, 130, 11]]).map(([u, y, w, s]) => { const c = cloudSprite(w, s, CL), f = mk(c.width, c.height), q = f.getContext('2d'); q.translate(c.width, 0); q.scale(-1, 1); q.globalAlpha = .82; q.drawImage(c, 0, 0); return [f, u * W - w / 2, y, s]; });

  /* Foreground */
  const M = new Grid();
  for (let c = -1; c <= cols + 1; c++) { const top = G0 - (lift[c] || 0); for (let r = top; r <= rows; r++) { M.set(c, r, r === top ? 'grassSide' : 'dirt'); } }
  const oak = (x, s, seed, pal) => mirrored(g, x, () => tree(g, Math.round(x), surf(x) + 2, s, pal, seed)), fir = (x, s, seed) => mirrored(g, x, () => pine(g, Math.round(x), surf(x) + 2, s, seed));
  if (small) { fir(hx - 14, 1.05, 4); oak(W - 10, 1.35, 7); fir(hEnd - 26, 1.3, 9); }
  else { fir(12, 1.35, 3); fir(66, .95, 5); oak(38, 1.25, 2); fir(hx - 34, 1.15, 8); oak(hEnd - 8, 1.75, 6); fir(hEnd + 34, 1.5, 9); oak(W - 12, 1.3, 4); }
  const h = house(g, hx, gy);
  // Bush, barrel and firewood soften the foot of the house
  foliage(g, [[hEnd - 4, gy - 6, 8], [hEnd + 6, gy - 4, 6]], LEAF.green, 5); const r = rect(g);
  for (let k = 0; k < 6; k++) { const a = hx + 88 + (k < 3 ? k * 7 : k < 5 ? 4 + (k - 3) * 7 : 7), b = gy - 7 - (k < 3 ? 0 : k < 5 ? 6 : 12); r(a, b, 7, 7, LOG[0]); r(a + 1, b, 5, 7, '#c79a63'); r(a, b + 1, 7, 5, '#c79a63'); r(a + 2, b + 2, 3, 3, '#8f6243'); }
  const field = small ? null : [Math.max(hEnd + 26, W - 118), W - 42];
  if (field) { for (let x = Math.ceil(field[0] / T); x < field[1] / T; x++) { M.set(x, G0 - (lift[x] || 0), 'farm'); M.set(x, G0 - 1 - (lift[x] || 0), 'wheat'); } }
  const free = x => !(x > hx - 44 && x < hEnd + 18) && !(x > pond[0] * T - 16 && x < (pond[1] + 1) * T) && !(field && x > field[0] - 20 && x < field[1] + 8);
  for (let c = 0; c < cols; c++) if (free(c * T)) { const k = hash(c, 9, 71); if (k < .42) M.set(c, G0 - 1 - (lift[c] || 0), k < .28 ? 'tuft' : k < .35 ? 'fPink' : 'fGold'); }
  if (field) fence(g, field[0] - 6, field[1] + 6, gy); M.draw(g);
  for (let i = 0; i < 40; i++) { const x = Math.round(small ? hx + hash(i, 1, 41) * W : hash(i, 1, 41) * W), y = gy + 26 + Math.round(hash(i, 2, 41) * 40), w = 3 + (hash(i, 3, 41) * 5 | 0); r(x, y, w, 3, '#6d6480'); r(x + 1, y - 1, w - 2, 1, '#9a92ac'); r(x + 1, y + 3, w - 2, 1, '#3c3048'); }
  for (let x = hx - 32; x < hx + 46; x++) { const e = Math.min(x - hx + 32, hx + 46 - x), n = Math.min(6, 1 + (e >> 1)) + (hash(x, 1, 42) * 2 | 0); if (x < hx - 2) g.clearRect(x, gy - 3, 1, 3); for (let k = 0; k < n; k++) r(x, gy + k, 1, 1, k === 0 ? '#e0c9a0' : ['#b69769', '#a08258', '#caad7d'][hash(x >> 1, k >> 1, 43) * 3 | 0]); r(x, gy + n, 1, 1, '#4a2f24'); }
  const fire = small ? hx - 26 : hx - 48, fy = surf(fire), sit = small ? null : fire - 22;
  r(fire - 6, fy - 3, 13, 3, LOG[1]); r(fire - 7, fy - 2, 4, 2, '#8f8aa3'); r(fire + 4, fy - 2, 4, 2, '#7e7992'); r(fire - 3, fy - 4, 8, 2, LOG[2]);
  if (sit) { r(sit - 9, fy - 7, 18, 7, LOG[1]); r(sit - 9, fy - 7, 18, 2, LOG[3]); r(sit + 6, fy - 6, 3, 5, '#c79a63'); }

  const warm = [1.35, 1.0, .66], src = [[fire, fy - 8, [1.4, .95, .55]], [h.porch[0] + 1, h.porch[1] + 4, warm], ...h.wins.map(([a, b, w, q]) => [a + w / 2, b + q / 2, warm])];
  light(g, W, H, { solids: [[M]], sky: () => true, skyColor: [.86, .73, .86], sources: src, floor: [.3, .24, .46] });
  h.wins.forEach(w => win(g, ...w)); porchLamp(g, ...h.porch);
  // Water: a still mirror of the evening sky in a rounded basin, painted after the light so it glows
  const wx0 = small ? -40 : pond[0] * T, wx1 = (pond[1] + 1) * T, wy = gy + 4, WAT = ['#ffc3b4', '#f39bc4', '#cf74cf', '#9a55c9', '#6a3db0', '#472a8c'];
  const bed = x => { const u = (x - wx0 + .5) / (wx1 - wx0); return u <= 0 || u >= 1 ? 0 : wy + Math.round((Math.sin(u * Math.PI) ** .55 * 29 + (vnoise(x / 5, 2, 44) - .5) * 5) / 2) * 2; }, inPond = (x, y) => y >= wy && y < bed(x);
  for (let x = Math.max(0, wx0); x < wx1; x++) {
    const b = bed(x); if (b < wy + 2) continue; g.clearRect(x, gy - 4, 1, 8);
    for (let k = 0; k < 5; k++) if (hash(x, k, 45) > k * .17) r(x, b + k, 1, 1, k < 2 ? '#a98a6c' : '#7d6254');
    for (let y = wy; y < b; y++) { const v = (y - wy) / 30 * 5.4 + (BAYER[(y & 3) * 4 + (x & 3)] / 16 - .5) + (vnoise(x / 14, y / 1.6, 5) - .5) * 1.6 + (b - y < 3 ? 1 : 0); r(x, y, 1, 1, WAT[clamp(v | 0, 0, 5)]); }
    r(x, wy, 1, 1, '#ffe6da');
  }
  for (const [a, k] of small ? [[1.6, 12], [1.85, 17]] : [[pond[0] + .15, 16], [pond[0] + .4, 11], [pond[1] + .55, 14], [pond[1] + .8, 18]]) { const x = a * T | 0; r(x, gy + 6 - k, 1, k + 6, '#5b8f4a'); r(x - 1, gy + 4 - k, 3, 5, '#6d4630'); }
  if (!small) for (const u of [.3, .72]) { const x = wx0 + (wx1 - wx0) * u | 0; r(x, wy - 1, 9, 2, '#4f9a4a'); r(x + 1, wy - 1, 6, 1, '#7cc263'); if (u > .5) r(x + 3, wy - 3, 3, 2, '#ff9fdb'); }


  // Walk between a and b, stopping to graze at both ends.
  const wander = (t, a, b, sp, ph) => { const d = Math.abs(b - a), w = d / sp, rest = 6, L = (w + rest) * 2, k = (t + ph) % L, dir = k < w + rest ? 1 : -1, q = dir > 0 ? k : k - w - rest, u = q < w ? q / w : 1; return { x: dir > 0 ? a + d * u : b - d * u, dir, walk: q < w ? q * 5 : null, head: q < w ? 0 : clamp(Math.min(q - w, L / 2 - q) * 1.6) * (.86 + Math.sin(t * 6) * .14) }; };
  const herd = small ? [['sheep', hx + 70, hx + 150, 7, 3]] : [['sheep', (pond[1] + 1) * T + 14, (pond[1] + 1) * T + 30, 7, 8], ['cow', 16, pond[0] * T - 80, 6, 3], ['pig', hx + 104, hEnd + 14, 8, 4]];
  const flies = Array.from({ length: small ? 9 : 18 }, (_, i) => [hash(i, 1, 90) * W, gy - 8 - hash(i, 2, 90) * 62, hash(i, 3, 90) * 6.3]);
  const gleam = Array.from({ length: small ? 12 : 30 }, (_, i) => { const y = wy + 2 + (hash(i, 1, 95) * 25 | 0), near = i % 3; return [near ? sunX + (hash(i, 2, 95) - .5) * (16 + (y - wy)) : wx0 + 6 + hash(i, 2, 95) * (wx1 - wx0 - 18), y, near ? 5 + hash(i, 3, 95) * 9 : 3 + hash(i, 3, 95) * 5, hash(i, 4, 95) * 6.3, near]; });
  return {
    base,
    back(g, t, m) {
      const p = k => Math.round(-m.x * k) - PAD;
      g.globalAlpha = .92 + Math.sin(t * .7) * .06; glow(g, sunX, sunY, 150, '#ff9a7a', .55); g.globalAlpha = 1; g.drawImage(sun, sunX - 70 + p(1) + PAD, sunY - 70);
      for (const [c, x, y, s] of clouds) g.drawImage(c, Math.round(x + Math.sin(t * .03 + s) * 14 - m.x * 2), y);
      g.drawImage(far, p(2), 0); g.drawImage(mid, p(4), 0); g.drawImage(near, p(6), 0); g.drawImage(meadow, p(8), 0); g.drawImage(slope, p(11), 0);
      glow(g, sunX, foot - 20, 120, '#ff8f8a', .28);
    },
    draw(g, t) {
      const r = rect(g);
      for (const [x, y, w, ph, near] of gleam) { const a = Math.sin(t * 1.3 + ph); if (a < -.35) continue; const q = Math.round(w * (.6 + a * .4)), X = Math.round(x + Math.sin(t * .5 + ph) * 3 - q / 2); if (!inPond(X, y) || !inPond(X + q, y)) continue; r(X, y, q, 1, near ? (a > .5 ? '#fff6cf' : '#ffd59a') : 'rgba(255,214,232,.6)'); }
      for (let i = 0; i < 9; i++) { const k = (t * .11 + i / 9) % 1, s = 3 + k * 9, x = h.smoke[0] + Math.sin(k * 5 + i) * 4 * k + k * 22, y = h.smoke[1] - k * 58; g.fillStyle = `rgba(226,200,240,${.42 * (1 - k)})`; g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), Math.round(s), Math.round(s)); }
      for (const [k, a, b, sp, ph] of herd) { const o = wander(t, a, b, sp, ph), y = surf(o.x); r(Math.round(o.x) - 11, y - 1, 22, 1, 'rgba(20,6,40,.35)'); animal(g, o.x, y, k, o); }
      if (sit) { // resting on the log, warming up
        const c = PAL.c, b = Math.sin(t * 1.6) > .2 ? 0 : 1, y = fy - 7; r(sit - 4, y - 11 + b, 8, 11 - b, c.shirt); r(sit - 4, y - 11 + b, 2, 11 - b, '#1f8580'); r(sit - 2, y - 3, 10, 4, c.legs); r(sit + 5, y + 1, 4, 6, c.legs); r(sit + 5, y + 4, 5, 3, c.boots); r(sit, y - 8 + b, 8, 3, c.shirt); r(sit + 8, y - 8 + b, 3, 3, c.skin);
        r(sit - 3, y - 19 + b, 8, 8, c.skin); r(sit - 4, y - 21 + b, 9, 3, c.hair); r(sit - 4, y - 19 + b, 3, 6, c.hair); r(sit + 2, y - 16 + b, 1, 2, '#fff'); r(sit + 3, y - 16 + b, 1, 2, '#2a1450'); r(sit + 10, y - 9 + b, 1, 1, LOG[2]); for (let i = 0; i < 9; i++) r(sit + 11 + i, y - 8 + b - (i >> 2), 1, 1, LOG[3]); r(sit + 19, y - 12 + b, 3, 3, '#f4e8ff');
      } else person(g, fire - 15, fy, PAL.c, { t, dir: 1 });
      for (let i = -4; i <= 4; i++) { const k = (5 - Math.abs(i)) * (1.5 + vnoise(i * .8, t * 7, 3) * 1.6); r(fire + i, Math.round(fy - 3 - k), 1, Math.round(k), '#ff7a1f'); r(fire + i, Math.round(fy - 3 - k * .62), 1, Math.round(k * .62), '#ffc52e'); if (Math.abs(i) < 3) r(fire + i, Math.round(fy - 3 - k * .3), 1, Math.round(k * .3), '#fff3bf'); }
      for (let i = 0; i < 5; i++) { const k = (t * .5 + i / 5) % 1; g.globalAlpha = 1 - k; r(Math.round(fire + Math.sin(k * 7 + i * 2) * 5), Math.round(fy - 12 - k * 34), 1, 1, '#ffb63d'); } g.globalAlpha = 1;
      const f = Math.sin(t * 9) * .03 + Math.sin(t * 5.3) * .03; glow(g, fire, fy - 8, 46, '#ff8a2e', .42 + f * 1.4); glow(g, h.porch[0] + 1, h.porch[1] + 4, 26, '#ffb63d', .5 + f);
      h.wins.forEach(([a, b, w, q], i) => glow(g, a + w / 2, b + q / 2, 27, '#ffb23e', .34 + f * .5 * (i % 2 ? 1 : -1)));
      for (const [x, y, p] of flies) { const a = Math.sin(t * 1.1 + p * 3); if (a < 0) continue; const X = Math.round(x + Math.sin(t * .4 + p) * 12), Y = Math.round(y + Math.cos(t * .5 + p * 2) * 7); g.globalAlpha = a; r(X, Y, 1, 1, '#f6ffb0'); g.globalAlpha = 1; glow(g, X, Y, 6, '#ffe45e', a * .6); }
    },
  };
}
