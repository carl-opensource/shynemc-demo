import { mk, hash, vnoise, rgb, rng, glow, foliage, trunk, cloudSprite, shard, lantern, LEAF, GEM } from '../kit.js';

/* ---------- shared helpers, also used by sky.js ---------- */
const PX = {}; const ramp = p => PX[p] || (PX[p] = p.map(rgb));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ROCK = {
  violet: ['#1b0f3d', '#2c1b57', '#402a74', '#573c92', '#7252ae', '#9270c9', '#b896e6'],
  grey: ['#221a3c', '#332a50', '#494066', '#61587e', '#7c7497', '#9a93b2', '#bdb7d0'],
};
const SOIL = { violet: ['#2a1a44', '#3a2758', '#4c366d', '#614a84', '#7a629d'], grey: ['#3c251f', '#50332a', '#684433', '#805740', '#9a6e50'] };
const TURF = { violet: ['#5b2c9e', '#7440bd', '#8d55dc', '#a873ef', '#c294ff', '#dcbcff'], grey: ['#2f7a35', '#3f943c', '#55ab46', '#70c254', '#90d868', '#b7ec88'] };

// Floating island: grass cap, soil, boulders and a tapered underside. (x, y) = centre of the surface.
export function island(g, x, y, w, d, seed, kind = 'violet') {
  w = Math.max(40, Math.round(w) || 40); d = Math.max(20, Math.round(d) || 20); const R = rng(seed * 77 + 5), P = 10, IW = w + 2 * P | 0, IH = d + 2 * P | 0, im = new ImageData(IW, IH), rock = ramp(ROCK[kind]), soil = ramp(SOIL[kind]), turf = ramp(TURF[kind]);
  const cones = [[.46 + R() * .1, .36, 1]]; for (let i = 0; i < 6; i++) cones.push([.1 + i * .16 + R() * .05, .07 + R() * .07, .3 + R() * .32]);
  const deep = [], top = [];
  for (let i = 0; i < w; i++) {
    const q = Math.floor(i / 3) * 3 + 1, u = q / w, e = Math.pow(Math.max(0, 1 - Math.abs(u * 2 - 1) ** 2.2), .8);
    let v = 9 + e * d * .34; for (const [c, r, l] of cones) v = Math.max(v, l * d * (1 - Math.pow(Math.min(1, Math.abs(u - c) / r), 1.15)) * (l === 1 ? 1 : .4 + e * .6));
    deep.push(Math.min(d, Math.round((v + (vnoise(q / 7, 3, seed) - .5) * 12 * e) / 2) * 2)); top.push(i < 4 || i > w - 5 ? 3 : i < 10 || i > w - 11 ? 1 : 0);
  }
  const C = 18, pt = {}, cell = (i, j) => pt[i + ',' + j] || (pt[i + ',' + j] = [(i + .15 + hash(i, j, seed) * .7) * C, (j + .15 + hash(i, j, seed + 1) * .7) * C * .8, hash(i, j, seed + 2)]);
  const put = (i, j, c) => { const k = ((i + P | 0) + (j + P | 0) * IW) * 4; im.data[k] = c[0]; im.data[k + 1] = c[1]; im.data[k + 2] = c[2]; im.data[k + 3] = 255; };
  const at = (p, v) => p[clamp(v * p.length | 0, 0, p.length - 1)];
  for (let i = 0; i < w; i++) {
    const b = deep[i], turfH = 5 + vnoise(i / 3.2, 1, seed) * 7, soilH = turfH + 7 + vnoise(i / 9, 5, seed) * 14, sl = (deep[Math.min(w - 1, i + 5)] - deep[Math.max(0, i - 5)]) / 10;
    for (let j = top[i]; j < b; j++) {
      const n = vnoise(i / 3, j / 2.4, seed + 3), low = j / d; let c;
      if (j < turfH) c = at(turf, .86 - (j - top[i]) / turfH * .62 + (n - .5) * .5);
      else if (j < turfH + 2) c = soil[0];
      else if (j < soilH) c = at(soil, .72 - (j - turfH) / 40 + (n - .5) * .8 - sl * .05);
      else {
        let a = 99, e = 99, m; const ci = Math.floor(i / C), cj = Math.floor(j / (C * .8));
        for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) { const s = cell(ci + p, cj + q), D = Math.hypot(i - s[0], (j - s[1]) * 1.25); if (D < a) { e = a; a = D; m = s; } else if (D < e) e = D; }
        const near = clamp(1 - (b - j) / 34, 0, 1);
        let v = .66 - low * .26 + (i - m[0]) / C * .26 - (j - m[1]) / C * .42 + (m[2] - .5) * .16 + (n - .5) * .16 - clamp(sl, -2.4, 2.4) * .1 * near; if (e - a < 1.2) v -= .13; if (n > .78 && j < soilH + 16) { put(i, j, turf[(m[2] * 2 | 0)]); continue; } c = at(rock, v);
      }
      if (j >= b - 2 && j > turfH) c = rock[j === b - 1 ? 0 : 1]; if (j > turfH && (i === w - 1 || deep[i + 1] <= j)) c = rock[5]; if (j > turfH && (i === 0 || deep[i - 1] <= j)) c = rock[1];
      put(i, j, c);
    }
    const h = hash(i, 2, seed), k = h < .35 ? 1 : h < .65 ? 2 : h < .8 ? 3 : h < .87 ? 5 : 0; for (let q = 1; q <= k; q++) put(i, top[i] - q, turf[clamp(3 + (h * 97 % 3 | 0), 0, 5)]);
  }
  const c = mk(IW, IH); c.getContext('2d').putImageData(im, 0, 0); g.drawImage(c, Math.round(x - w / 2) - P, Math.round(y) - P);
  return { bottom: px => { const i = Math.round(px - x + w / 2); return y + (deep[clamp(i, 0, w - 1)] || 0); } };
}
export function vine(g, x, y, n, pal, seed = 1) { let X = x; for (let j = 0; j < n; j++) { if (hash(j, x | 0, seed) < .18) X += hash(j, 3, seed) < .5 ? -1 : 1; g.fillStyle = pal[0]; g.fillRect(X, y + j, 1, 1); if (j % 4 === 1) { g.fillStyle = pal[1]; g.fillRect(X - 2, y + j, 2, 2); g.fillStyle = pal[2]; g.fillRect(X - 1, y + j, 1, 1); } if (j % 4 === 3) { g.fillStyle = pal[1]; g.fillRect(X + 1, y + j, 2, 2); g.fillStyle = pal[2]; g.fillRect(X + 2, y + j, 1, 1); } } }
export function root(g, x, y, n, dir, seed = 1) { let X = x; for (let j = 0; j < n; j++) { X += dir * .3 + Math.sin(j / 4 + seed) * .55; g.fillStyle = j % 3 ? '#4a3150' : '#6d4c66'; g.fillRect(Math.round(X), y + j, j < n * .5 ? 2 : 1, 1); } }
// Prerendered looping water; call the returned painter each frame. It fades out at the bottom.
export function waterfall(w, h, seed = 1, fade = .45) {
  const P = 72, s = mk(w, P), q = s.getContext('2d'), pal = ['#3a63cf', '#5b93f2', '#8fc4ff', '#d3ebff', '#ffffff'], o = mk(w, h), O = o.getContext('2d'), m = mk(w, h), M = m.getContext('2d'), gr = M.createLinearGradient(0, h * (1 - fade), 0, h);
  for (let i = 0; i < w; i++) for (let j = 0; j < P; j++) { const f = j / P, v = vnoise(i / 1.5, j / 10, seed) * (1 - f) + vnoise(i / 1.5, (j - P) / 10, seed) * f + (i === 0 || i === w - 1 ? .1 : 0); q.fillStyle = pal[clamp((v - .12) * 6 | 0, 0, 4)]; q.fillRect(i, j, 1, 1); }
  gr.addColorStop(0, '#000'); gr.addColorStop(1, 'transparent'); M.fillStyle = gr; M.fillRect(0, 0, w, h);
  return (g, x, y, t) => { O.globalCompositeOperation = 'source-over'; O.clearRect(0, 0, w, h); for (let k = Math.floor(t * 44 % P) - P; k < h; k += P) O.drawImage(s, 0, k); O.globalCompositeOperation = 'destination-in'; O.drawImage(m, 0, 0); g.globalAlpha = .9; g.drawImage(o, x, y); g.globalAlpha = 1; };
}
export function mist(g, x, y, w, t, n = 9, col = '#e4dcff') { g.fillStyle = col; for (let i = 0; i < n; i++) { const p = (t * .16 + hash(i, 4)) % 1, s = 2 + (hash(i, 6) * 4 | 0); g.globalAlpha = .34 * Math.sin(p * Math.PI); g.fillRect(Math.round(x + (hash(i, 5) - .5) * w * (.6 + p)), Math.round(y - p * 14), s * 2, s); } g.globalAlpha = 1; }
export const tint = (c, col, a) => { const g = c.getContext('2d'); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; return c; };
export function farIsle(w, d, seed, kind, col, a, leaf) { const c = mk(w + 24, d + 60), g = c.getContext('2d'), x = c.width / 2; island(g, x, 48, w, d, seed, kind); trunk(g, x - w * .15, 49, 4, 16); foliage(g, [[x - w * .15 - 8, 30, 9], [x - w * .15 + 8, 30, 9], [x - w * .15, 21, 11]], leaf, seed, { cell: 3 }); if (w > 70) { trunk(g, x + w * .24, 49, 3, 10); foliage(g, [[x + w * .24, 36, 9], [x + w * .24 + 3, 30, 7]], leaf, seed + 1, { cell: 3 }); } return tint(c, col, a); }
export const fadeCloud = (w, seed, col, a) => tint(cloudSprite(w, seed), col, a);
export function lampPost(g, x, y, h, dir = 1) { g.fillStyle = '#4a2f3c'; g.fillRect(x, y - h, 3, h); g.fillStyle = '#7d5560'; g.fillRect(x + 2, y - h, 1, h); g.fillStyle = '#4a2f3c'; g.fillRect(dir > 0 ? x : x - 9, y - h, 12, 2); g.fillStyle = '#8a6270'; g.fillRect(dir > 0 ? x : x - 9, y - h, 12, 1); g.fillStyle = '#5d5480'; g.fillRect(x - 2, y - 2, 7, 3); lantern(g, x + 1 + dir * 8, y - h + 2, 2); }

/* ---------- the logo ---------- */
const SMAP = ['..#########', '.##########', '###########', '####.......', '####.......', '#########..', '.##########', '..#########', '.......####', '.......####', '###########', '##########.', '#########..'];
const CROWN = ['.....o.....', '.....g.....', 'o...ggg...o', 'g...gpg...g', 'gg.ggggg.gg', 'ggggggggggg', 'gpgggpgggpg', 'ggggggggggg'];
const AM = ['#1f0752', '#320d80', '#4a15ac', '#651fd6', '#7f35fa', '#9a58ff', '#b985ff', '#d9baff', '#f7eeff'], AU = ['#5e2f04', '#8a4c06', '#b87008', '#dd9414', '#f7b524', '#ffcf45', '#ffe58a', '#fffbe0'];
const silhouette = (s, col) => { const c = mk(s.width, s.height), g = c.getContext('2d'); g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c; };

function letter(b, D) {
  const w = 11 * b, h = 13 * b, c = mk(w + D, h + D / 2), g = c.getContext('2d'), oy = D / 2, on = (i, j) => SMAP[j]?.[i] === '#', cells = []; SMAP.forEach((r, j) => [...r].forEach((q, i) => q === '#' && cells.push([i, j])));
  const pick = v => AM[clamp(v * AM.length | 0, 0, 8)], half = D / 2;
  for (let k = D; k > 0; k--) for (const [i, j] of cells) { // depth: lit tops, dark left sides, one seam per half block
    const X = D + i * b - k, Y = oy + j * b - (k >> 1), s = k / half | 0, seam = k % half < 1, fy = 1 - j / 13;
    if (!on(i - 1, j)) for (let y = 0; y < b; y++) { const dg = (k % half) / half > y / b, v = .02 + fy * .1 + hash(i * 3 + s, j, 21) * .08 + (dg ? .1 : 0) - (seam || y === b - 1 ? .12 : 0) + (y === 0 ? .14 : 0); g.fillStyle = pick(v); g.fillRect(X, Y + y, 1, 1); }
    if (!on(i, j - 1)) for (let x = 0; x < b; x++) { const dg = (k % half) / half > x / b, v = .5 + fy * .24 + hash(i * 3 + s, j, 22) * .12 + (dg ? .1 : 0) - (seam || x === 0 ? .16 : 0); g.fillStyle = pick(v); g.fillRect(X + x, Y, 1, 1); }
  }
  for (const [i, j] of cells) {
    const X = D + i * b, Y = oy + j * b, r = hash(i, j, 31), type = hash(i, j, 32) * 4 | 0, L = on(i - 1, j), Rr = on(i + 1, j), U = on(i, j - 1), Dn = on(i, j + 1), base = .64 - j / 13 * .4 + i / 11 * .2 + (r - .5) * .13;
    for (let y = 0; y < b; y++) for (let x = 0; x < b; x++) {
      const u = (x + .5) / b, v = (y + .5) / b, p = u > v, q = u + v > 1; let k = base;
      if (type === 0) k += p ? .1 : -.05; else if (type === 1) k += p && !q ? .14 : p ? .06 : q ? -.09 : -.02; else if (type === 2) k += u * .7 - v > .05 ? .13 : u - v * .6 > .1 ? .04 : -.07; else k += Math.abs(u - .55) + Math.abs(v - .45) < .3 ? .13 : p ? .03 : -.06;
      if (y === 0) k = base + (U ? .1 : .5); else if (y === 1 && !U) k = base + .26; else if (x === b - 1) k = base + (Rr ? .06 : .46); else if (x === b - 2 && !Rr) k = base + .22; else if (x === 0) k = base - (L ? .17 : .1); else if (y === b - 1) k = base - (Dn ? .19 : .3); else if (x === b - 2 && y === 1) k = base + .32;
      g.fillStyle = pick(k); g.fillRect(X + x, Y + y, 1, 1);
    }
  }
  return c;
}
function crown(q, ang, D) {
  const w = 11 * q, h = 8 * q, m = 6 + Math.ceil(Math.abs(Math.sin(ang)) * w / 2), W = w + m * 2 + D, H = h + m * 2 + D, f = mk(W, H), nb = mk(W, H), g = f.getContext('2d'), gn = nb.getContext('2d'), cx = D + m + w / 2, by = H - m, s = Math.sin(ang), co = Math.cos(ang), at = (u, v) => { const i = Math.floor(u / q), j = Math.floor(v / q), c = CROWN[j]?.[i]; return c && c !== '.' ? c : null; };
  const pick = v => AU[clamp(v * 8 | 0, 0, 7)], gem = (u, v, r, pal) => { const d = Math.abs(u) + Math.abs(v); return d > r ? null : d > r - 1.2 ? AU[1] : u > 0 && v < 0 ? (d < r * .5 ? pal[2] : pal[3]) : u < 0 && v < 0 ? pal[2] : u > 0 ? pal[1] : pal[0]; };
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const dx = px + .5 - cx, dy = py + .5 - by, u = dx * co + dy * s + w / 2, v = -dx * s + dy * co + h, c = at(u, v); if (!c) continue;
    const U = u / w, i = Math.floor(u / q), j = Math.floor(v / q), fx = u - i * q, fy = v - j * q; let k = .36 + .4 * Math.exp(-(((U - .68) / .24) ** 2)) + .12 * Math.exp(-(((U - .14) / .1) ** 2)) - (j / 8) * .06 + (vnoise(u / 3, v / 3, 8) - .5) * .06;
    if (c === 'o') { const a = (fx / q - .5), e = (fy / q - .5); if (Math.abs(a) + Math.abs(e) > .72) continue; k = .62 + a * .5 - e * .7; g.fillStyle = a > .02 && a < .3 && e < -.08 && e > -.34 ? '#ffffff' : GEM.am[clamp(k * 3.4 | 0, 0, 3)]; g.fillRect(px, py, 1, 1); continue; }
    if (!at(u, v - 1.4)) k = .95; else if (!at(u, v - 2.6)) k += .2; if (!at(u + 1.4, v)) k = .9; if (!at(u - 1.4, v)) k = .12;
    if (j === 5 && fy > q - 2) k = fy > q - 1 ? .08 : .9; if (j === 7) { if (fy < 1) k = .95; else if (fy > q - 2) k = .14; else if (fy > 2 && fy < q - 3 && (u + v * .5) % 6 < 1.4) k -= .3; } if (j === 6) k -= .2;
    if (j === 6 && c !== 'p') { const e = Math.abs((u % q) - q / 2) + Math.abs(fy - q / 2); if (e < q * .24) k = e < q * .12 ? .95 : .1; }
    g.fillStyle = pick(k);
    const G = [[1.5, 6.5, .56, GEM.am], [5.5, 6.5, .7, ['#8f1458', '#e0418f', '#ff86bd', '#fff0f8']], [9.5, 6.5, .56, GEM.am], [5.5, 3.6, .62, GEM.am]]; for (const [a, e, r, p] of G) { const z = gem(u - a * q, v - e * q, r * q, p); if (z) g.fillStyle = z; }
    g.fillRect(px, py, 1, 1); gn.fillRect(px, py, 1, 1);
  }
  const o = mk(W, H), O = o.getContext('2d'), dark = silhouette(nb, '#6b3705'), topS = silhouette(nb, '#c98612'), O2 = topS.getContext('2d'); O2.globalCompositeOperation = 'destination-out'; O2.drawImage(dark, 0, 1); dark.getContext('2d').drawImage(topS, 0, 0);
  for (let k = D; k > 0; k--) O.drawImage(dark, -k, -(k >> 1)); O.drawImage(f, 0, 0); return { c: o, cx, by };
}
function outlined(c, col) { const o = mk(c.width + 2, c.height + 2), g = o.getContext('2d'), s = silhouette(c, col); [[0, 1], [2, 1], [1, 0], [1, 2]].forEach(([x, y]) => g.drawImage(s, x, y)); g.drawImage(c, 1, 1); return o; }

function moon(n) {
  const c = mk(n, n), g = c.getContext('2d'), k = Math.max(4, Math.round(n / 24)), pal = ['#8468be', '#9f84d6', '#b9a0ea', '#d0bbf7', '#e6d8ff'], m = Math.ceil(n / k);
  const cr = [[.13, .12, .08], [.9, .15, .06], [.76, .47, .1], [.52, .47, .06], [.22, .76, .07], [.93, .6, .05], [.07, .3, .03], [.36, .7, .04], [.88, .34, .03]];
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const u = (i + .5) / m, v = (j + .5) / m; let q = .5 + (u - v) * .62 + (vnoise(i / 4, j / 4, 4) - .5) * .3 + .1; for (const [a, b, r] of cr) { const d = Math.max(Math.abs(u - a), Math.abs(v - b)); if (d < r) q -= u - a > r * .45 || v - b > r * .5 ? .04 : .34; else if (d < r + 1 / m) q += .16; } if (!i || j === m - 1) q -= .2; if (!j || i === m - 1) q += .25; g.fillStyle = pal[clamp(q * 5 | 0, 0, 4)]; g.fillRect(i * k, j * k, k, k); }
  return c;
}
function block(g, x, y, w, h, D, r = 1) { // quartz slab seen from the same angle as the letter
  const P = ['#8d7db0', '#b1a2cf', '#d0c4e6', '#e6def4', '#f8f4ff'];
  for (let k = D; k > 0; k--) { g.fillStyle = k % 9 === 0 ? P[2] : P[3]; g.fillRect(x - k, y - (k >> 1), w, 1); g.fillStyle = '#75659a'; g.fillRect(x - k, y - (k >> 1), 1, h); }
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { let v = .62 + i / w * .22 - j / h * .22 + (vnoise(i / 7, j / 2, r) - .5) * .25; if (j === 0) v = .99; if (j === h - 1) v = .1; if (i % 18 === 17) v -= .3; if (i === w - 1) v = .95; if (i === 0) v = .2; g.fillStyle = P[clamp(v * 5 | 0, 0, 4)]; g.fillRect(x + i, y + j, 1, 1); }
}
function bigTree(g, x, y, k, pal, seed, lean) {
  trunk(g, x, y, Math.max(5, 7 * k | 0), 30 * k | 0, ['#2f1a38', '#4a2c4c', '#6b4460', '#946478']); for (let i = 0; i < 11 * k; i++) { g.fillStyle = '#4a2c4c'; g.fillRect(x + lean * i | 0, y - (18 * k | 0) - i, 3, 1); g.fillRect(x - lean * i * .8 | 0, y - (22 * k | 0) - i, 2, 1); }
  const R = rng(seed * 37), b = [[-19, -33, 11], [19, -35, 11], [-6, -31, 11], [8, -33, 11], [-15, -44, 12], [15, -46, 12], [0, -44, 14], [-7, -56, 12], [9, -57, 11], [1, -65, 9]].map(([a, c, r]) => [x + (a + R() * 5 - 2.5 + lean * 4) * k, y + (c + R() * 4 - 2) * k, (r + R() * 3) * k]); foliage(g, b, pal, seed, { cell: 3, ragged: .3 });
}
function cube(s, p) { const c = mk(s * 2, s * 2), g = c.getContext('2d'), h = s / 2; for (let i = 0; i < s * 2; i++) { const e = i < s ? i : s * 2 - 1 - i, a = Math.round(h - e / 2 - .5), b = Math.round(h + e / 2); g.fillStyle = i < s ? p[0] : p[1]; g.fillRect(i, b, 1, s); g.fillStyle = p[2]; g.fillRect(i, a, 1, b - a + 1); } g.fillStyle = p[3]; g.fillRect(s, Math.round(h * 2) - 1, 1, s - 1); g.fillRect(s - 1, 0, 2, 1); return c; }
export function spark(g, x, y, r, a, col = '#ffffff') { r = Math.round(r); if (a <= 0 || r < 1) return; g.globalAlpha = Math.min(1, a); g.fillStyle = col; g.fillRect(x - r, y, r * 2 + 1, 1); g.fillRect(x, y - r, 1, r * 2 + 1); if (r > 2) g.fillRect(x - 1, y - 1, 3, 3); g.globalAlpha = 1; }

export default function hero({ W, H, A, N }) {
  const stacked = A.y > N.y + N.h - 24, S = innerWidth / W, vis = stacked ? clamp(innerHeight / S - 68 / S - A.y, 150, A.h) : 0;
  const b = clamp(Math.floor(stacked ? Math.min((vis - 26) / 20, A.w / 22) : Math.min(H * .61 / 20, A.w / 22.5)), 6, 15), D = Math.round(b * .65) * 2, q = Math.round(b * .66 * 2) / 2;
  const iw = Math.round(Math.min(A.w - 2, Math.max(b * 23, 236))), cx = Math.round(A.x + A.w / 2), ph = Math.round(b * 1.1), tall = Math.round(b * 13 + q * 8 + D + ph);
  const id = Math.round(stacked ? Math.min(H - 14 - (A.y + tall), b * 10.5) : Math.min(b * 9, 130)), gy = Math.round(stacked ? A.y + tall - 6 : Math.max(tall + 14, (H - tall - id) / 2 + tall)), sb = gy - ph + 2, k = b / 11;
  const sx = Math.round(cx - 5.5 * b + D * .3), sy = sb - 13 * b, r = rng(9);

  /* static sky: stars and moon */
  const base = mk(W, H), g0 = base.getContext('2d'), calm = (x, y, p = 10) => x > N.x - p && x < N.x + N.w + p && y > N.y - p && y < N.y + N.h + p, tw = [];
  for (let i = 0, n = W * H / 1500; i < n; i++) { const x = r() * W | 0, y = r() * r() * H * .95 | 0, s = r(); if (calm(x, y)) continue; g0.globalAlpha = .25 + s * .6; g0.fillStyle = s > .8 ? '#ffe9b8' : '#e8d8ff'; g0.fillRect(x, y, s > .9 ? 2 : 1, s > .9 ? 2 : 1); if (s > .72) tw.push([x, y, s, r() * 6]); } g0.globalAlpha = 1;
  const mn = Math.round(b * 15.6), mx = Math.round(clamp(cx + b * .9 - mn / 2, 0, W - mn - 8)), my = Math.round(Math.max(sy - b * 3, stacked ? A.y - 14 : 14)), M = moon(mn);

  /* island */
  const L = mk(iw + 60, tall + id + 40), g = L.getContext('2d'), ox = Math.round(cx - L.width / 2), oy = gy - tall - 16, X = v => Math.round(v - ox), gY = gy - oy, vp = ['#4a2a86', '#7a48cf', '#b98cff'], gp = [], wx = Math.round(cx - iw * .27);
  for (const [f, l] of [[-.36, 14], [-.08, 20], [.13, 16], [.3, 13]]) root(g, X(cx + iw * f), gY + id * .3 | 0, (l + 16) * k | 0, f < 0 ? -.6 : .6, l);
  const I = island(g, X(cx), gY, iw, id, 12);
  [-.47, -.42, -.19, .06, .2, .37, .45, .48].forEach((f, i) => vine(g, X(cx + iw * f), gY + 7, (12 + hash(i, 8) * 24) * k + 6 | 0, vp, i));
  [[-.13, -2.75, 1.1], [.1, 2.8, 1.25], [.24, 2.3, .9], [-.36, -2.3, .8], [.4, 2.2, .7]].forEach(([f, a, s], i) => { const x = X(cx + iw * f), y = I.bottom(x) - 7 * k; [-.45, .4, 0].forEach((e, j) => shard(g, x + e * 9 * k, y, (12 + (j === 2 ? 8 : 0)) * s * k, (5 + j) * s * k, a + e, GEM.am)); gp.push([x + ox, y + oy + 8 * k, 20 * k, i]); });
  // path of pale slabs up to the plinth
  for (let i = -Math.round(iw * .36); i < iw * .36; i++) { const h = 4 + (vnoise(i / 5, 2, 3) * 3 | 0); for (let j = 0; j < h; j++) { const n = hash(i >> 1, j >> 1, 5); g.fillStyle = (i + 200) % 13 === 0 ? '#7f6ba6' : j === 0 ? '#efe6fb' : n < .3 ? '#ac9bcb' : n < .7 ? '#c3b4dd' : '#d6c9ec'; g.fillRect(X(cx) + i, gY + j, 1, 1); } }
  bigTree(g, X(cx - iw * .385), gY + 1, k, LEAF.pink, 3, -.35); bigTree(g, X(cx + iw * .385), gY + 1, k * .95, LEAF.lilac, 8, .35);
  const lp = []; for (const s of [-1, 1]) { const x = Math.round(cx + s * (b * 6.1 + 13) + (s < 0 ? -2 : 0)); const lx0 = s < 0 ? Math.round(cx - iw * .475) : x; lampPost(g, X(lx0), gY + 1, Math.round(24 * k), s < 0 ? 1 : -1); lp.push([lx0 + 1 - s * 8, gy - Math.round(24 * k) + 11]); }
  for (let i = 0; i < iw / 9; i++) { const x = X(cx) + (hash(i, 40) - .5) * iw * .94 | 0, c = ['#ffc52e', '#ff9fd0', '#e8d4ff'][i % 3]; if (Math.abs(x - X(cx)) < b * 7) continue; g.fillStyle = '#5b2c9e'; g.fillRect(x, gY - 5, 1, 5); g.fillStyle = c; g.fillRect(x - 1, gY - 7, 3, 2); g.fillRect(x, gY - 8, 1, 4); }
  const pw = b * 11 + 10; block(g, X(cx - pw / 2 - 7), gY - (ph >> 1) + 2, pw + 14, ph - (ph >> 1), D + 6, 2); block(g, X(cx - pw / 2), gY - ph + 2, pw, ph >> 1, D + 2, 5);
  g.fillStyle = '#ffc52e'; g.fillRect(X(cx - pw / 2) + 3, gY - ph + 4 + (ph >> 2), pw - 6, 1); g.fillStyle = 'rgba(40,10,90,.4)'; g.fillRect(X(sx) - 3, gY - ph + 1, b * 9 + 4, 1);

  /* letter and crown on their own layer, so the ring can pass behind them */
  const C = crown(q, -.1, Math.round(q * .5)), ls = letter(b, D), lc = mk(b * 11 + D + 40, tall + 30), lg = lc.getContext('2d'), lx = sx - D - 20, ly = sb - lc.height + 6;
  lg.drawImage(ls, sx - D - lx, sy - D / 2 - ly); const kx = sx + b * 6.35 - lx, ky = sy + Math.round(q * .75) - ly;
  lg.globalCompositeOperation = 'source-atop'; lg.fillStyle = 'rgba(26,4,74,.5)'; for (let i = 0; i < 11 * q; i++) lg.fillRect(Math.round(kx - 5.5 * q + i - 2), Math.round(ky + (5.5 * q - i) * .1 - 1), 1, 4); lg.globalCompositeOperation = 'source-over'; lg.drawImage(C.c, Math.round(kx - C.cx), Math.round(ky - C.by));
  const LG = outlined(lc, '#16053a');

  /* far islands, clouds, ring */
  const far = [[farIsle(Math.round(iw * .2), 34, 4, 'violet', '#4a2593', .62, LEAF.lilac), stacked || N.y < 106 ? W * .02 : W * .43, stacked ? A.y + 6 : 22, 4], [farIsle(Math.round(iw * .3), 46, 6, 'violet', '#5528a4', .52, LEAF.pink), stacked ? -W * .06 : W * .04, stacked ? H - 128 : H - 132, 7], [farIsle(Math.round(iw * .18), 30, 9, 'violet', '#4a2593', .6, LEAF.lilac), stacked ? W * .82 : W * .3, stacked ? H - 116 : H - 106, 5]]; if (!stacked && N.y + N.h > H - 104) far.pop();
  const cw = stacked ? 104 : Math.max(90, (H - N.y - N.h - 20) / .42), cl = [[150, 3, .55, .5, 6, 2.2, .05], [110, 5, .5, .55, 12, 3, .62], [190, 8, .3, .75, 2, 4, .36], [130, 11, .2, .85, 0, 5.4, .84], [90, 14, .6, .45, null, 1.6, .8]].map(([w, s, a, o, up, v, p]) => { const c = fadeCloud(Math.min(w, cw), s, '#5a2fae', a); return [c, o, up === null ? (stacked ? A.y - 2 : 10) : H - c.height - up, v, p]; });
  const veil = (gg, i, t, m) => { const [c, o, y, v, p] = cl[i], span = W + c.width; gg.globalAlpha = o; gg.drawImage(c, Math.round((p * span + t * v) % span - c.width + m.x * v * -3), Math.round(y)); gg.globalAlpha = 1; };
  const cubes = Array.from({ length: 15 }, (_, i) => [i / 15 * 6.283 + hash(i, 70) * .3, .93 + hash(i, 71) * .16, (hash(i, 72) - .5) * 9, cube(3 + (hash(i, 73) * 2.6 | 0), i % 3 === 1 ? ['#8a4c06', '#f0a81c', '#ffe07a', '#fff6cf'] : ['#4a15ac', '#8b3dff', '#d4b0ff', '#ffffff'])]);
  const fh = Math.round(id * .92), wf = waterfall(Math.max(7, 9 * k | 0), fh, 3);
  const gl = [[kx + lx + 3.2 * q, ky + ly - 4.6 * q, 0], [sx + 10.4 * b, sy + 1.2 * b, 2.3], [kx + lx - .6 * q, ky + ly - 7.7 * q, 4.4], [sx + 3 * b, sy + 5.3 * b, 6], [sx + 10.6 * b, sy + 10.3 * b, 7.7]].map(p => p.map(Math.round));
  const cy = sy + 6.6 * b;

  return {
    base,
    draw(g, t, m) {
      for (const [x, y, s, p] of tw) { const a = Math.sin(t * (.6 + s) + p); if (a > .25) spark(g, x, y, s > .93 ? 2 : 1, (a - .25) * 1.1, '#fff4dc'); }
      const st = t % 13; if (st > 5 && st < 5.9) { const p = (st - 5) / .9, y0 = 8, x0 = W * (.62 - (t / 13 | 0) % 3 * .12); for (let i = 0; i < 16; i++) { g.globalAlpha = (1 - i / 16) * Math.sin(p * Math.PI); g.fillStyle = '#fff'; g.fillRect(Math.round(x0 - p * 90 + i * 2), Math.round(y0 + p * Math.min(60, N.y * .5) - i * .9), 2, 1); } g.globalAlpha = 1; }
      const Mx = mx + Math.round(m.x * -3), My = my + Math.round(m.y * -2); glow(g, Mx + mn / 2, My + mn / 2, mn * 1.05, '#9a6cf0', .5); g.fillStyle = '#c9a8ff'; for (const [e, a] of [[10, .07], [5, .1]]) { g.globalAlpha = a; g.fillRect(Mx - e, My - e, mn + 2 * e, mn + 2 * e); } g.globalAlpha = 1; g.drawImage(M, Mx, My);
      veil(g, 4, t, m); far.forEach(([c, x, y, d], i) => { g.globalAlpha = .85; g.drawImage(c, Math.round(x - m.x * d), Math.round(y + Math.sin(t * .35 + i * 2) * 1.6 - m.y * d * .5)); g.globalAlpha = 1; });
      veil(g, 0, t, m); veil(g, 1, t, m);
      const fx = Math.round(-m.x * 9), fy = Math.round(Math.sin(t * .55) * 2.2 - m.y * 5); g.save(); g.translate(fx, fy);
      g.drawImage(L, ox, oy); wf(g, wx, gy + 1, t); g.fillStyle = '#e9f6ff'; g.fillRect(wx - 1, gy, Math.max(7, 9 * k | 0) + 2, 1); mist(g, wx + 4, gy + fh - 2, 30 * k, t, 10);
      for (const [x, y, q, i] of gp) glow(g, x, y, q, '#9a4dff', .38 + Math.sin(t * 1.3 + i * 1.7) * .1);
      for (const [x, y] of lp) glow(g, x, y, 26 * k, '#ffb347', .5 + Math.sin(t * 7 + x) * .03 + Math.sin(t * 11) * .02);
      const ring = front => { for (const [a, rr, dy, c] of cubes) { const p = a + t * .14, s = Math.sin(p); if (s > 0 !== front) continue; const X = Math.cos(p) * b * 9 * rr, Y = s * b * 1.7 + X * -.24 + dy; if (!front) g.globalAlpha = .75; g.drawImage(c, Math.round(cx + X - c.width / 2), Math.round(cy + Y - c.width / 2)); g.globalAlpha = 1; } };
      ring(false); g.drawImage(LG, lx - 1, ly - 1); glow(g, kx + lx + q, ky + ly - 3 * q, q * 7, '#ffb83a', .16); ring(true);
      for (const [x, y, d] of gl) { const p = (t + d + .35) % 9; if (p < .7) spark(g, x, y, 1 + Math.sin(p / .7 * Math.PI) * 5, Math.sin(p / .7 * Math.PI) * 1.2); }
      for (let i = 0; i < 7; i++) { const p = (t * .05 + hash(i, 90)) % 1, s = i % 2 ? 1 : -1; g.globalAlpha = Math.sin(p * Math.PI) * .9; g.fillStyle = i % 2 ? '#c194fb' : '#ffafcb'; g.fillRect(Math.round(cx + s * iw * .385 + Math.sin(t * .8 + i) * 8 + (hash(i, 91) - .5) * 40 * k), Math.round(gy - 40 * k + p * 90 * k), 2, 1); } g.globalAlpha = 1;
      g.restore(); veil(g, 2, t, m); veil(g, 3, t, m);
    },
  };
}
