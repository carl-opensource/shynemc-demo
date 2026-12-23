// Bespoke 32x32 pixel icons. drawIcon(g, name) paints the still pose, drawIcon(g, name, t) a looping animation (t in seconds).
import setA from './icons-a.js'; import setB from './icons-b.js';
export const ICONS = ['spawn', 'sky', 'smp', 'pvp', 'join', 'rules', 'guild', 'help', 'dev', 'discord', 'mc', 'builder', 'event', 'media', 'pick', 'trophy', 'xp', 'helper', 'mod', 'support', 'bug', 'cheat', 'gem'];
const N = 32, OUT = [18, 6, 46], TAU = Math.PI * 2;
const cv = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; };
const layer = cv(), q = layer.getContext('2d', { willReadFrequently: true });
const r = (x, y, w, h, c) => { q.fillStyle = c; q.fillRect(Math.round(x), Math.round(y), w, h); };
const rows = (y, list, c) => list.forEach(([x, w], i) => r(x, y + i, w, 1, typeof c === 'function' ? c(i) : c));
const pick3 = (v, P) => P[Math.max(0, Math.min(P.length - 1, Math.floor(v * P.length)))];
const noise = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };

// Draws on a scratch layer, adds the 1px outline, then stamps it on g.
function put(g, fn, dx = 0, dy = 0, outline = true) {
  q.clearRect(0, 0, N, N); fn();
  if (outline) {
    const im = q.getImageData(0, 0, N, N), d = im.data, a = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) a[i] = d[i * 4 + 3] > 20 ? 1 : 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (!a[i] && ((x && a[i - 1]) || (x < N - 1 && a[i + 1]) || (y && a[i - N]) || (y < N - 1 && a[i + N]))) { d[i * 4] = OUT[0]; d[i * 4 + 1] = OUT[1]; d[i * 4 + 2] = OUT[2]; d[i * 4 + 3] = 255; } }
    q.putImageData(im, 0, 0);
  }
  g.drawImage(layer, Math.round(dx), Math.round(dy));
}
// Shades every pixel in a rotated frame: fn(u along, v across) returns a colour or null. ang 0 points up, clockwise.
function spin(cx, cy, ang, fn) { const s = Math.sin(ang), c = Math.cos(ang); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x + .5 - cx, Y = y + .5 - cy, k = fn(X * s - Y * c, X * c + Y * s); if (k) { q.fillStyle = k; q.fillRect(x, y, 1, 1); } } }
const px = (g, x, y, w, h, c, a = 1) => { g.globalAlpha = a; g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); g.globalAlpha = 1; };
const star = (g, x, y, k, c = '#ffffff') => { if (k <= 0) return; px(g, x, y, 1, 1, '#ffffff'); if (k > 1) { px(g, x - 1, y, 3, 1, c); px(g, x, y - 1, 1, 3, c); px(g, x, y, 1, 1, '#ffffff'); } if (k > 2) { px(g, x - 2, y, 5, 1, c); px(g, x, y - 2, 1, 5, c); px(g, x - 1, y, 3, 1, '#ffffff'); px(g, x, y - 1, 1, 3, '#ffffff'); } };
const twinkle = (t, off, per = 1.4) => { const p = ((t + off) % per) / per; return p < .1 ? 1 : p < .2 ? 2 : p < .32 ? 3 : p < .42 ? 2 : p < .5 ? 1 : 0; };

const DIA = ['#0d5a74', '#1590a0', '#25c4c4', '#4beadd', '#9dfbef', '#f0fffd'];
const GOLD = ['#8a4306', '#c9780f', '#f2a41f', '#ffc93c', '#ffe88a', '#fffbe0'];
const AM = ['#3a0f8c', '#5a1fc4', '#8038ee', '#a565ff', '#cda2ff', '#f6eaff'];
const WOOD = ['#3f2314', '#633a1f', '#8a552d', '#b0753f', '#d29a5c'];

// Diamond sword, pivot between guard and blade centre. side: which edge catches the light.
const sword = side => (u, v) => {
  v *= side; const a = Math.abs(v);
  if (u < -15.5) return u > -19.6 && a < 2.3 - (u < -18.6 ? .8 : 0) ? DIA[v < -.4 ? 4 : v < .9 ? 2 : 1] : null;
  if (u < -11.4) return a < 1.6 ? (Math.floor((u + v * .8 + 40) / 1.7) % 2 ? WOOD[v < 0 ? 4 : 2] : WOOD[v < 0 ? 2 : 1]) : null;
  if (u < -8.2) { const e = 5.3 - (u < -10.4 ? 1.2 : 0); return a < e ? a < 1.3 ? (u > -10 ? '#e6ccff' : '#8038ee') : DIA[u > -9.4 ? (v < 0 ? 5 : 4) : v < 0 ? 3 : 1] : null; }
  const w = u > 15 ? 2.9 * (1 - (u - 15) / 5) : 2.9; if (u > 20 || a > w) return null;
  if (v < -1.7) return u > 12 ? '#ffffff' : DIA[5]; if (v < -.5) return DIA[4]; if (v < .5) return u < 12 ? DIA[2] : DIA[4]; if (v < 1.7) return DIA[3]; return DIA[1];
};
const PICK = (g, P) => put(g, () => {
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x + .5, Y = y + .5, d = X + Y - 32, l = X - Y; if (Math.abs(d) < 2.1 && l > -27 && l < 20) r(x, y, 1, 1, WOOD[d < -1 ? 4 : d < 1 ? (Math.floor((l + 40) / 5) % 2 ? 2 : 3) : 1]); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = x + .5 - 11, Y = y + .5 - 21, R = Math.hypot(X, Y), a = Math.atan2(X, -Y) - Math.PI / 4, k = Math.abs(a) / 1.19; if (k > 1) continue;
    const e = R - 18.4 + k * k * .4, w = 3.5 - k * k * 2.6; if (Math.abs(e) > w) continue; const v = e / w; r(x, y, 1, 1, P[v > .55 ? (a < .2 ? 5 : 3) : v > .1 ? 4 : v > -.35 ? 3 : v > -.7 ? 2 : 1]);
  }
  spin(24, 8, Math.PI / 4, (u, v) => Math.abs(u) < 3.4 && Math.abs(v) < 2 ? WOOD[v < -.7 ? 3 : u > 1.5 ? 2 : 1] : null);
});

const DRAW = {
  spawn(g, t) {
    const hop = t === null ? 0 : -Math.max(0, Math.sin(t * 5)) * 2, map = ['1111', '1000', '1111', '0001', '1111'];
    put(g, () => {
      map.forEach((m, j) => [...m].forEach((on, i) => {
        if (on !== '1') return; const x = 6 + i * 5, y = 12 + j * 4 - (j > 0 ? 0 : 0), up = j && map[j - 1][i] === '1', dn = map[j + 1]?.[i] === '1', L = m[i - 1] === '1', Rr = m[i + 1] === '1';
        r(x, y, 5, 4, AM[2]); r(x, y, 5, 1, up ? AM[3] : AM[5]); r(x, y + 1, 2, 2, AM[4]); r(x + 1, y + 2, 2, 1, AM[3]); r(x + 3, y + 1, 2, 2, AM[2]); r(x + 4, y + 2, 1, 2, AM[1]); r(x, y + 3, 5, 1, dn ? AM[1] : AM[0]); if (!L) r(x, y, 1, 4, AM[4]); if (!Rr) r(x + 4, y + 1, 1, 3, AM[0]);
      }));
    });
    if (t !== null) { const s = (t * 26) % 60 - 8; g.save(); g.globalCompositeOperation = 'source-atop'; for (let y = 11; y < 32; y++) { px(g, s - (y - 11) * .6, y, 3, 1, '#ffffff', .65); px(g, s - 5 - (y - 11) * .6, y, 1, 1, '#ffffff', .5); } g.restore(); }
    put(g, () => {
      rows(8, [[8, 16], [8, 16], [8, 16]], i => GOLD[[3, 2, 1][i]]); r(8, 10, 16, 1, GOLD[1]); r(8, 8, 3, 1, GOLD[5]);
      [[8, 4], [15, 2], [22, 4]].forEach(([x, y]) => { r(x, y, 2, 8 - y, GOLD[3]); r(x, y, 1, 8 - y, GOLD[4]); r(x, y - 1, 2, 1, x === 15 ? '#ff6fb0' : '#7ff6e6'); });
      [[10, 6, 1], [11, 7, 1], [14, 5, 1], [13, 6, 2], [12, 7, 3], [17, 5, 1], [17, 6, 2], [17, 7, 3], [21, 6, 1], [20, 7, 2]].forEach(([x, y, w]) => r(x, y, w, 1, GOLD[y > 6 ? 2 : 3]));
      r(11, 9, 2, 1, '#d8445e'); r(15, 9, 2, 1, '#8b3dff'); r(19, 9, 2, 1, '#25c4c4');
    }, 0, hop);
    if (t !== null) { star(g, 28, 7, twinkle(t, 0)); star(g, 3, 19, twinkle(t, .7)); }
  },
  sky(g, t) {
    const b = t === null ? 0 : Math.round(Math.sin(t * 3.4) * 1.5), sway = t === null ? 0 : Math.round(Math.sin(t * 2.3) * .7);
    put(g, () => {
      const w = [27, 28, 28, 25, 22, 19, 16, 12, 9, 6, 3], G = ['#8fe066', '#5fbb4a', '#8a5a38', '#7a4c31', '#69707f', '#5d6276', '#565a70', '#4b4d66', '#43445e', '#3b3a55', '#322f49'];
      w.forEach((k, i) => { const x = 16 - (k >> 1), y = 18 + i; r(x, y, k, 1, G[i]); r(x + k - Math.ceil(k * .3), y, Math.ceil(k * .3), 1, ['#6fca52', '#3f9440', '#69402a', '#5a3524', '#4d5167', '#454860', '#3e4059', '#383750', '#312f49', '#2b2840', '#241f38'][i]); if (i > 1) r(x, y, 1, 1, i > 3 ? '#8f97a8' : '#a87348'); });
      [[5, 19], [9, 20], [14, 20], [20, 20], [25, 19], [17, 19]].forEach(([x, y]) => r(x, y, 2, 1, '#4aa544')); r(11, 23, 2, 1, '#949cac'); r(19, 24, 2, 2, '#3fe0d4'); r(19, 24, 1, 1, '#e6fffb'); r(14, 26, 1, 1, '#ffc93c');
      // pond and fall
      r(5, 18, 6, 1, '#74b4ff'); r(6, 18, 2, 1, '#dff0ff'); for (let y = 19; y < 27; y++) r(5, y, 2, 1, (y + (t === null ? 0 : -Math.floor(t * 12)) + 400) % 3 ? '#3f8cf0' : '#bfe0ff');
      // tree
      r(18, 12, 3, 6, WOOD[2]); r(18, 12, 1, 6, WOOD[3]); r(20, 12, 1, 6, WOOD[1]); r(17, 17, 5, 1, WOOD[1]);
      const lf = [[16, 7], [14, 11], [13, 13], [12, 15], [11, 17], [11, 17], [12, 16], [12, 15], [13, 13], [14, 4]];
      lf.forEach(([x, k], j) => { for (let i = 0; i < k; i++) { const X = x + i + (j < 4 ? sway : 0), v = .85 - j * .075 + (.5 - i / k) * .25 + (noise(x + i, j) - .5) * .36; r(X, 3 + j, 1, 1, pick3(v, ['#1f5a37', '#2f7a40', '#45a048', '#6cc653', '#a5ea70'])); } }); r(20, 12, 5, 1, '#1f5a37');
      r(12, 17, 1, 1, '#ff6fb0'); r(26, 17, 1, 1, '#ffc93c');
    }, 0, b);
    if (t !== null) for (let i = 0; i < 3; i++) { const p = (t * .7 + i / 3) % 1; px(g, 5 + i % 2, 27 + b + p * 5, 1, 1, '#bfe0ff', 1 - p); }
  },
  smp(g, t) {
    const T0 = t ?? .6;
    for (let i = 0; i < 3; i++) { const p = (T0 * .55 + i / 3) % 1, x = 23 + Math.sin(p * 5 + i) * 1.6, s = 2 + (p * 2 | 0); px(g, x, 5 - p * 6, s, s, '#cdbfe6', .85 - p * .7); }
    put(g, () => {
      r(22, 4, 4, 9, '#7b7488'); r(22, 4, 1, 9, '#a59db4'); r(25, 5, 1, 8, '#544d64'); r(21, 4, 6, 1, '#b9b1c8'); r(23, 8, 2, 1, '#544d64');
      for (let y = 16; y < 29; y++) { const k = (y - 16) % 4; r(5, y, 22, 1, [WOOD[4], WOOD[3], WOOD[2], WOOD[0]][k]); } r(4, 16, 2, 13, WOOD[1]); r(26, 16, 2, 13, WOOD[1]); for (let y = 17; y < 29; y += 4) { r(4, y, 2, 2, WOOD[4]); r(26, y, 2, 2, WOOD[3]); }
      for (let j = 0; j < 13; j++) { const w = 4 + j * 2; r(16 - w / 2, 4 + j, w, 1, j % 3 === 2 ? '#7c2440' : ['#d8506a', '#b93a58'][j % 3]); r(16 - w / 2, 4 + j, 2, 1, '#ff8b94'); r(14 + w / 2, 4 + j, 2, 1, '#7c2440'); if (j % 3 !== 2) for (let x = (j / 3 | 0) % 2 * 2; x < w - 4; x += 5) r(18 - w / 2 + x, 4 + j, 1, 1, '#8e2c49'); }
      r(1, 16, 30, 2, '#5c1a33'); r(1, 16, 30, 1, '#e2647a');
      r(8, 20, 6, 6, WOOD[0]); r(9, 21, 4, 4, '#ffb63d'); r(9, 21, 2, 2, '#fff3bf'); r(11, 23, 2, 2, '#ff9a26'); r(8, 26, 6, 1, WOOD[4]);
      r(17, 20, 7, 9, WOOD[0]); r(18, 21, 5, 8, '#8a4a28'); r(18, 21, 1, 8, '#c07a45'); r(20, 21, 1, 8, '#6d381d'); r(22, 25, 1, 1, '#ffc93c'); r(19, 22, 3, 2, '#ffd35e');
      r(2, 29, 28, 2, '#4aa544'); r(2, 29, 28, 1, '#8fe066'); r(16, 29, 8, 2, '#b99a78'); r(2, 27, 1, 2, '#6cc653'); r(29, 27, 1, 2, '#6cc653'); r(6, 28, 1, 1, '#ff6fb0'); r(11, 28, 1, 1, '#ffc93c');
    });
    if (t !== null) px(g, 9, 21, 4, 4, '#fff6c8', .3 + .3 * Math.sin(t * 9));
  },
  pvp(g, t) {
    // pull back, strike, recoil
    let a = Math.PI / 4, hit = 0, sh = 0, d = 0;
    if (t !== null) { const p = (t % 1.1) / 1.1, e = p < .34 ? Math.sin(p / .34 * Math.PI / 2) : p < .44 ? 1 - ((p - .34) / .1) ** 2 : 0; a += e * .27; d = -e * 1.2; if (p >= .44 && p < .66) a -= Math.sin((p - .44) / .22 * Math.PI) * .09; if (p >= .44 && p < .84) hit = (p - .44) / .4; if (p >= .44 && p < .6) sh = (t * 60 | 0) % 2 ? 1 : 0; }
    put(g, () => spin(15.5 + d, 16, -a, sword(-1)), 0, sh); put(g, () => spin(16.5 - d, 16, a, sword(1)), 0, sh);
    if (hit) {
      const k = hit; if (k < .3) { px(g, 10, 13, 12, 2, '#ffffff', .9); px(g, 15, 8, 2, 12, '#ffffff', .9); px(g, 13, 11, 6, 6, '#fffbe0'); } star(g, 16, 14, k < .5 ? 3 : 2, '#ffe88a');
      for (let i = 0; i < 12; i++) { const an = i / 12 * TAU + .2, R = 3 + k * (11 + noise(i, 3) * 6), x = 16 + Math.cos(an) * R, y = 14 + Math.sin(an) * R * .85 + k * k * 5, s = k < .4 ? 2 : 1; px(g, x, y, s, s, i % 3 ? i % 3 === 1 ? '#ffc93c' : '#ffffff' : '#ff8a3a', 1 - k * k); }
    } else if (t === null) star(g, 28, 3, 2, '#d9fffa');
  },
  join(g, t) {
    const T0 = t ?? .35;
    put(g, () => {
      const O = ['#1b1030', '#2c1a4a', '#432a6b', '#5f3f92', '#8a63c4'];
      for (let y = 1; y < 31; y++) for (let x = 5; x < 27; x++) {
        if (x > 9 && x < 22 && y > 5 && y < 26) { const X = x - 15.5, Y = (y - 15.5) * .72, R = Math.hypot(X, Y), an = Math.atan2(Y, X), v = .5 + .34 * Math.sin(an * 2 + R * .95 - T0 * 5) + .22 * Math.sin(R * 1.4 - T0 * 3) - R * .012 + (noise(x, y) - .5) * .1; r(x, y, 1, 1, R < 1.5 ? '#ffe9ff' : pick3(v, ['#4a10a0', '#6d1fd0', '#9438f2', '#b964ff', '#dea2ff', '#f9e4ff'])); }
        else { const bx = (x - 5) % 5, by = (y - 1) % 5; r(x, y, 1, 1, by === 0 || bx === 0 ? O[3] : by === 4 || bx === 4 ? O[0] : pick3(noise(x, y) * .8 + .1, O)); }
      }
      for (const [x, y, w, h] of [[9, 5, 14, 1], [9, 5, 1, 21], [22, 5, 1, 21], [9, 26, 14, 1]]) r(x, y, w, h, y === 26 || x === 22 ? '#c78bff' : '#9a5be0');
      r(5, 1, 22, 1, O[4]); r(5, 1, 1, 30, O[4]); r(2, 29, 28, 2, '#5d5570'); r(2, 29, 28, 1, '#9990b0');
    });
    for (let i = 0; i < 7; i++) { const p = (T0 * .6 + i / 7) % 1, s = i % 2 ? 1 : -1; px(g, 15.5 + s * (6 + p * 9), 8 + (i * 7) % 18 - p * 4, p < .5 ? 2 : 1, p < .5 ? 2 : 1, i % 3 ? '#c78bff' : '#ffffff', t === null ? .9 : Math.sin(p * Math.PI)); }
  },
  rules(g, t) {
    put(g, () => {
      rows(9, Array.from({ length: 19 }, () => [1, 30]), i => i < 1 ? '#a565ff' : i > 16 ? '#3a0f8c' : '#6a28d0'); r(1, 9, 1, 19, '#a565ff');
      for (const [x, y] of [[1, 9], [28, 9], [1, 25], [28, 25]]) { r(x, y, 3, 3, GOLD[3]); r(x, y, 3, 1, GOLD[4]); r(x, y + 2, 3, 1, GOLD[1]); }
      for (let x = 3; x < 29; x++) { const d = Math.min(Math.abs(x - 15.5), 12.5), y = 7 + Math.round(d < 3 ? 2 - d * .7 : (d - 3) * (d - 3) * .012), lt = x < 16; r(x, y, 1, 18, d < 1 ? '#a88560' : d < 2.6 ? '#d6b88a' : lt ? '#f8ecce' : '#efdcb4'); r(x, y, 1, 1, '#fffaf0'); r(x, y + 18, 1, 1, '#d8bd8c'); r(x, y + 19, 1, 1, '#a88560'); }
      [[5, 11, 7], [5, 14, 8], [5, 17, 6], [5, 20, 7]].forEach(([x, y, w]) => r(x, y, w, 1, '#8c6a4e')); [[19, 18, 8], [19, 21, 6]].forEach(([x, y, w]) => r(x, y, w, 1, '#8c6a4e'));
      r(5, 10, 2, 2, '#c92a3b');
      r(22, 10, 3, 6, AM[3]); r(21, 11, 5, 4, AM[3]); r(20, 12, 7, 2, AM[2]); r(22, 11, 1, 3, AM[5]); r(24, 12, 2, 3, AM[1]);
      r(17, 23, 3, 8, '#c92a3b'); r(17, 23, 1, 7, '#ff6f7d'); q.clearRect(18, 30, 1, 1);
    });
    if (t !== null) {
      const p = (t % 1.5) / .8; if (p < 1) { const k = Math.cos(p * Math.PI), w = Math.round(Math.abs(k) * 12); put(g, () => { for (let i = 0; i <= w; i++) { const y = 7 - Math.round(Math.sin(p * Math.PI) * 5 * (i / Math.max(1, w))); r(16 + Math.sign(k) * i, y, 1, 18, k > 0 ? '#fff6dc' : '#e6d0a2'); if (i > 2 && i < w - 1) for (let j = 4; j < 15; j += 3) r(16 + Math.sign(k) * i, y + j, 1, 1, '#a88a68'); } }); }
    }
    const T0 = t ?? .25; star(g, 7, 4, t === null ? 2 : twinkle(t, 0), '#cda2ff'); star(g, 25, 3, t === null ? 1 : twinkle(t, .5), '#ffe88a'); for (let i = 0; i < 4; i++) { const p = (T0 * .8 + i / 4) % 1; px(g, 9 + i * 5, 8 - p * 8, 1, 1, i % 2 ? '#cda2ff' : '#ffe88a', 1 - p); }
  },
  guild(g, t) {
    const w = t === null ? 1 : (t * .55) % 1.25, L = [[8, 10, 13], [8, 13, 11], [8, 16, 13]], tot = Math.min(1, w) * 3, li = Math.min(2, tot | 0), f = tot - li;
    put(g, () => {
      r(5, 6, 20, 21, '#f1deb2'); r(5, 6, 2, 21, '#fff3d4'); r(22, 6, 3, 21, '#d3b57e'); r(5, 7, 20, 1, '#c9a86e');
      r(3, 3, 24, 4, '#e3c88e'); r(3, 3, 24, 1, '#fff6dc'); r(3, 6, 24, 1, '#a57f49'); r(2, 3, 2, 4, '#b98f54'); r(26, 3, 2, 4, '#8f6a3a'); r(26, 4, 1, 2, '#d9b67a');
      r(3, 25, 24, 4, '#e3c88e'); r(3, 25, 24, 1, '#fff6dc'); r(3, 28, 24, 1, '#a57f49'); r(2, 25, 2, 4, '#b98f54'); r(26, 25, 2, 4, '#8f6a3a'); r(26, 26, 1, 2, '#d9b67a');
      L.forEach(([x, y, k], i) => { const m = i < li ? k : i === li ? Math.round(k * f) : 0; r(x, y, m, 1, '#5b3a6e'); });
      r(8, 19, 6, 6, '#c92a3b'); r(7, 20, 8, 4, '#c92a3b'); r(8, 19, 5, 1, '#ff7b86'); r(7, 20, 1, 3, '#ff7b86'); r(8, 24, 6, 1, '#8f1828'); r(14, 21, 1, 3, '#8f1828'); r(10, 20, 2, 4, '#ff9aa2'); r(9, 21, 4, 2, '#ff9aa2');
    });
    const n = L[li], X = t === null ? 17 : n[0] + n[2] * f, Y = t === null ? 21 : n[1] + (w > 1 ? -2 : Math.sin(t * 22) * .6);
    put(g, () => spin(X, Y, .52, (u, v) => {
      if (u < 0 || u > 25) return null; if (u < 3) return Math.abs(v) < .4 + u * .3 ? GOLD[u < 1.4 ? 1 : 4] : null; if (u < 7) return Math.abs(v) < .8 ? '#fff' : null;
      const k = (u - 7) / 18, wd = 4.1 * Math.sin(Math.min(1, k * 1.05 + .12) * Math.PI) ** .7, cur = v + k * k * 1.6; if (Math.abs(cur) < .55 && k < .85) return '#f6eaff'; if (Math.abs(cur) > wd) return null; if (Math.floor(u + Math.abs(cur) + 1) % 7 === 0 && Math.abs(cur) > wd * .55) return null;
      return cur < 0 ? AM[k > .5 ? 4 : 3] : AM[k > .6 ? 3 : 2];
    }));
  },
  help(g, t) {
    const a = t === null ? 0 : Math.sin(t * 4) * .2, fl = t === null ? 1 : .86 + Math.sin(t * 13) * .08;
    const go = (y, w, h, x, c) => { for (let j = 0; j < h; j++) r(x + Math.round((y + j) * a), y + j, w, 1, c); };
    const hx = Math.round(18 * a); g.save(); [[13, .13], [10, .16], [7, .2]].forEach(([R, al]) => { for (let y = -R; y <= R; y++) { const w = Math.floor(Math.sqrt(R * R - y * y)); px(g, 16 + hx - w, 18 + y, w * 2, 1, '#ffb63d', al * fl); } }); g.restore();
    put(g, () => {
      go(0, 2, 1, 15, '#8d83a8'); go(1, 4, 1, 14, '#b9b1cc'); go(2, 1, 2, 14, '#b9b1cc'); go(2, 1, 2, 17, '#736992'); go(4, 4, 1, 14, '#8d83a8');
      go(5, 6, 1, 13, '#c9c1dc'); go(6, 10, 1, 11, '#a79dc0'); go(7, 14, 1, 9, '#8d83a8'); go(8, 16, 2, 8, '#5b5174'); go(8, 5, 1, 8, '#a79dc0');
      go(10, 14, 14, 9, '#ff9a26'); go(11, 11, 12, 10, '#ffb63d'); go(12, 8, 10, 12, '#ffd35e'); go(14, 5, 7, 13, '#fff3bf'); go(16, 3, 4, 14, '#ffffff');
      go(10, 1, 14, 9, '#8d83a8'); go(10, 1, 14, 8, '#5b5174'); go(10, 2, 14, 22, '#453b5e'); go(10, 1, 14, 15, 'rgba(91,81,116,.55)'); go(17, 14, 1, 9, 'rgba(91,81,116,.55)');
      go(24, 16, 2, 8, '#5b5174'); go(24, 16, 1, 8, '#a79dc0'); go(26, 18, 2, 7, '#453b5e'); go(26, 18, 1, 7, '#8d83a8');
    }, 0, 1);
    if (t !== null) for (let i = 0; i < 5; i++) { const p = (t * .5 + i / 5) % 1; px(g, 16 + hx + Math.sin(i * 2.4 + p * 3) * (8 + p * 5), 22 - p * 18, 1, 1, '#ffe88a', 1 - p); } else { star(g, 27, 9, 2, '#ffe88a'); star(g, 4, 14, 1); }
  },
  dev(g, t) {
    const T0 = t ?? 9, on = t === null || t % .7 < .42, n = t === null ? 6 : Math.min(6, (t * 5 % 11) | 0);
    put(g, () => {
      r(2, 3, 28, 22, '#c4703a'); r(2, 3, 28, 1, '#ffc08a'); r(2, 3, 1, 22, '#f2a066'); r(2, 24, 28, 1, '#6e3216'); r(29, 4, 1, 21, '#8a4420');
      for (const [x, y] of [[4, 4], [26, 4], [4, 23], [26, 23]]) r(x, y, 2, 1, '#ffe0b8'); r(8, 4, 3, 1, '#8a4420'); r(20, 4, 3, 1, '#8a4420'); r(12, 23, 8, 1, '#8a4420');
      r(4, 6, 24, 16, '#12201f'); r(5, 7, 22, 14, '#0f3330'); r(5, 7, 22, 1, '#1c5a52'); for (let y = 9; y < 21; y += 2) r(5, y, 22, 1, '#0c2927');
      [[0, 0], [1, 1], [2, 2], [3, 3], [2, 4], [1, 5], [0, 6]].forEach(([x, y]) => { r(7 + x, 10 + y, 2, 1, '#58f29a'); r(7 + x, 10 + y, 1, 1, '#d4ffe4'); });
      for (let i = 0; i < Math.min(n, 4); i++) r(14 + i * 3, 10, 2, 2, ['#ffc93c', '#7ff6e6', '#cda2ff', '#ff8bb0'][i]); if (on) { r(14, 16, 6, 2, '#58f29a'); r(14, 16, 6, 1, '#d4ffe4'); }
      r(11, 25, 10, 3, '#8a4420'); r(11, 25, 10, 1, '#5a2a14'); r(7, 28, 18, 2, '#c4703a'); r(7, 28, 18, 1, '#ffc08a');
      r(25, 28, 2, 1, Math.sin(T0 * 8) > 0 ? '#ff4a4a' : '#8f1828');
    });
    if (t !== null) px(g, 5, 7 + (t * 12 % 14), 22, 1, '#7dffc0', .25);
  },
  discord(g, t) {
    const P = ['#3436a8', '#4a50d8', '#6470f5', '#8b97ff', '#c3caff'], bob = t === null ? 0 : -Math.abs(Math.sin(t * 5)) * 1.4;
    put(g, () => {
      const W = [16, 20, 22, 24, 24, 24, 24, 24, 24, 24, 24, 24, 22, 20, 16]; W.forEach((w, i) => { r(16 - w / 2, 9 + i, w, 1, P[i < 1 ? 4 : i < 4 ? 3 : i < 11 ? 2 : i < 14 ? 1 : 0]); r(16 - w / 2, 9 + i, 1, 1, P[3]); r(14 + w / 2, 9 + i, 2, 1, P[1]); });
      r(9, 24, 7, 1, P[1]); r(9, 25, 5, 1, P[1]); r(9, 26, 4, 1, P[0]); r(9, 27, 2, 1, P[0]); r(9, 24, 1, 3, P[3]);
      for (let i = 0; i < 3; i++) { const y = 15 + (t === null ? 0 : -Math.round(Math.max(0, Math.sin(t * 7 - i * .9)) * 2)); r(9 + i * 5, y, 4, 4, '#ffffff'); r(9 + i * 5, y + 3, 4, 1, P[4]); }
    }, 0, bob);
    put(g, () => {
      [[11, 10], [8, 16], [6, 6], [5, 4], [4, 4], [3, 3], [3, 3], [2, 3]].forEach(([x, w], i) => { r(x, 1 + i, w, 1, i < 1 ? '#fff0a8' : '#ffc93c'); r(32 - x - w, 1 + i, w, 1, i < 1 ? '#ffe88a' : i < 2 ? '#ffc93c' : '#c9780f'); });
      for (const x of [1, 26]) { r(x, 9, 5, 9, '#4a4260'); r(x + (x < 5 ? 0 : 1), 9, 4, 1, '#a79dc0'); r(x < 5 ? 4 : 26, 10, 2, 7, GOLD[2]); r(x + 1, 10, 1, 6, '#7a7096'); }
      r(28, 18, 2, 5, '#7a7096'); r(24, 23, 5, 2, '#7a7096'); r(22, 22, 3, 3, '#ff5c74'); r(22, 22, 2, 1, '#ffb0ba');
    }, 0, bob);
    if (t !== null) for (const s of [0, 1]) { const k = (t * 1.6 + s * .5) % 1; px(g, 0, 11 - k * 3, 1, 4 + k * 5, '#ffe88a', 1 - k); px(g, 31, 11 - k * 3, 1, 4 + k * 5, '#ffe88a', 1 - k); }
  },
  mc(g, t) {
    const a = t === null ? 0 : Math.sin(t * 5) * .08;
    put(g, () => spin(16, 15, .72 + a, sword(1)));
    put(g, () => {
      const W = [18, 20, 20, 20, 20, 20, 20, 20, 20, 18, 18, 16, 14, 12, 10, 8, 4]; W.forEach((w, i) => { const y = 11 + i - 2, x = 15 - w / 2; r(x, y, w, 1, '#c9cfe2'); r(x, y, 1, 1, '#ffffff'); r(x + w - 1, y, 1, 1, '#7f86a4'); if (i > 0 && i < 16 && w > 4) { r(x + 2, y, w / 2 - 2, 1, i < 5 ? AM[3] : AM[2]); r(15, y, w / 2 - 2, 1, i < 5 ? AM[2] : AM[1]); r(x + 1, y, 1, 1, '#eef1fb'); r(x + w - 2, y, 1, 1, '#9aa1bd'); } });
      r(6, 9, 18, 1, '#ffffff'); r(14, 10, 2, 16, '#eef1fb'); r(15, 10, 1, 16, '#9aa1bd'); r(6, 15, 18, 2, '#eef1fb'); r(6, 16, 18, 1, '#9aa1bd');
      r(12, 13, 6, 6, GOLD[2]); r(13, 12, 4, 8, GOLD[2]); r(13, 13, 4, 1, GOLD[4]); r(12, 14, 1, 4, GOLD[4]); r(14, 14, 2, 4, '#4beadd'); r(13, 15, 4, 2, '#4beadd'); r(14, 14, 1, 2, '#f0fffd'); r(12, 18, 6, 1, GOLD[1]);
    }, 0, 2);
    if (t !== null) { const s = (t * 30) % 50 - 6; g.save(); g.globalCompositeOperation = 'source-atop'; for (let y = 8; y < 30; y++) px(g, s - (y - 8) * .5, y, 2, 1, '#ffffff', .55); g.restore(); star(g, 27, 4, twinkle(t, .4), '#d9fffa'); }
  },
  builder(g, t) {
    const p = t === null ? 1 : Math.min(1, (t % 1.5) / .4), dy = t === null ? 0 : (1 - p * p) * -7, br = (x, y, w) => { r(x, y, w, 5, '#b8452f'); r(x, y, w, 1, '#f0845c'); r(x, y, 1, 5, '#d8623f'); r(x, y + 4, w, 1, '#7c2620'); r(x + w - 1, y + 1, 1, 4, '#8f2f25'); if (w > 6) { r(x + 3, y + 2, 2, 1, '#d8623f'); r(x + 6, y + 3, 1, 1, '#93342a'); } };
    put(g, () => { r(2, 14, 28, 17, '#cfc4b4'); r(2, 14, 28, 1, '#cfc4b4'); br(2, 14, 7); br(2, 20, 11); br(14, 20, 11); br(26, 20, 4); br(2, 26, 7); br(10, 26, 11); br(22, 26, 8); q.clearRect(9, 13, 22, 6); r(9, 18, 21, 1, '#efe7da'); });
    put(g, () => { br(10, 13, 11); }, 0, dy);
    const k = t === null ? 0 : Math.sin(Math.min(1, (t % 1.5)) * Math.PI) * 3;
    put(g, () => spin(16, 9, .98, (u, v) => {
      if (u < -14 || u > 16) return null; if (u > 7.5) return Math.abs(v) < 2.2 - (u > 15 ? .8 : 0) ? WOOD[v < -.8 ? 4 : v < .8 ? 3 : 1] : null; if (u > 6) return Math.abs(v) < 2.4 ? GOLD[v < 0 ? 4 : 1] : null; if (u > 2) return Math.abs(v) < 1 ? '#9aa1bd' : null;
      const w = (u + 14) * .37; return Math.abs(v) < w ? v < -w * .35 ? '#ffffff' : v < 0 ? '#dfe4f2' : v < w * .5 ? '#aeb6cd' : '#7f86a4' : null;
    }), k, -k * .5 - 1);
    if (t !== null && p >= 1 && t % 1.5 < .75) { const e = (t % 1.5 - .4) / .35; [[8, -1], [22, 1]].forEach(([x, s]) => { px(g, x + s * e * 5, 18 - e * 4, 2, 1, '#efe7da', 1 - e); px(g, x + s * e * 3, 19, 2, 1, '#efe7da', 1 - e); }); }
  },
  event(g, t) {
    const T0 = t ?? .12, j = t === null ? 0 : Math.sin(t * 40) * .5, B = (cx, cy, p, c) => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, R = 1.5 + p * 5.5; px(g, cx + Math.cos(a) * R, cy + Math.sin(a) * R, p < .6 ? 2 : 1, p < .6 ? 2 : 1, i % 2 ? c : '#ffffff', 1 - p * p * .9); } };
    B(8, 8, t === null ? .55 : t * 1.1 % 1, '#ff6fb0'); B(26, 21, t === null ? .4 : (t * 1.1 + .5) % 1, '#4beadd');
    for (let i = 0; i < 7; i++) { const p = (T0 * 2 + i / 7) % 1; px(g, 9 - p * 7 + noise(i, 1) * 3, 23 + p * 7 - noise(i, 2) * 3, p < .5 ? 2 : 1, p < .5 ? 2 : 1, ['#fff3bf', '#ffc93c', '#ff8a3a'][i % 3], 1 - p); }
    put(g, () => spin(17.5, 13.5, Math.PI / 4, (u, v) => {
      const a = Math.abs(v); if (u > 13.5 || u < -14) return null; if (u > 6) { const w = (13.5 - u) * .62; return a < w ? v < -w * .3 ? '#ffe88a' : v < w * .4 ? '#ffc93c' : '#c9780f' : null; }
      if (u > 5) return a < 4.6 ? v < 0 ? '#fffbe0' : '#c9780f' : null; if (u > -7) { const st = Math.floor((u + v + 40) / 3.2) % 2; return a < 3.6 ? st ? (v < -1.5 ? '#ff8f99' : v < 1.6 ? '#e8384f' : '#9a1b34') : v < -1.5 ? '#ffffff' : v < 1.6 ? '#f0e6fa' : '#b9a8d2' : null; }
      if (u > -9 && a < 2.4) return v < 0 ? '#8d83a8' : '#453b5e'; if (u < -9) { const w = 2.6 * (1 + (u + 9) / (4.5 + j)); return a < w ? u > -11 ? '#ffffff' : u > -12.4 ? '#ffd35e' : '#ff8a3a' : null; } return null;
    }), j, -j);
  },
  media(g, t) {
    const p = t === null ? 1 : (t % 1.6) / 1.6, press = p < .12;
    put(g, () => {
      r(5, 5, 5, 3, '#e8384f'); r(5, 5, 5, 1, '#ff9aa2'); if (press) q.clearRect(5, 5, 5, 1);
      r(11, 4, 11, 5, '#5b5174'); r(11, 4, 11, 1, '#a79dc0'); r(13, 5, 7, 3, '#fff3bf'); r(13, 5, 3, 1, '#ffffff');
      r(2, 8, 28, 20, '#4a4064'); r(2, 8, 28, 2, '#8d83a8'); r(2, 8, 28, 1, '#c9c1dc'); r(2, 26, 28, 2, '#2c2444'); r(2, 12, 28, 9, '#7a38e0'); r(2, 12, 28, 1, '#a565ff'); r(2, 20, 28, 1, '#4d1ba6'); r(28, 9, 2, 18, 'rgba(18,6,46,.3)');
      r(25, 10, 3, 1, '#ffc93c'); r(4, 23, 3, 1, '#8d83a8');
      for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const R = Math.hypot(x + .5, y + .5), l = (x + y) / 14; if (R > 8.8) continue; r(16 + x, 18 + y, 1, 1, R > 7.4 ? pick3(.5 - l * .6, ['#7f86a4', '#aeb6cd', '#dfe4f2', '#ffffff']) : R > 6.2 ? '#2c2444' : R > 3.4 ? pick3(.5 + l * .7, ['#123a78', '#1d62b0', '#2f96dc', '#6ad0f6']) : R > 2 ? '#0d2350' : '#1d62b0'); }
      r(12, 14, 3, 2, '#ffffff'); r(12, 16, 1, 1, '#ffffff'); r(19, 21, 1, 1, '#d9fffa');
    }, 0, press ? 1 : 0);
    if (t !== null && p < .3) { const k = 1 - p / .3; g.save(); g.globalCompositeOperation = 'source-atop'; px(g, 0, 0, 32, 32, '#ffffff', k * .6); g.restore(); star(g, 16, 6, 3, '#fff3bf'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; px(g, 16 + Math.cos(a) * (12 - k * 6), 6 + Math.sin(a) * (12 - k * 6), 2, 2, '#fff3bf', k); } }
  },
  pick(g, t) { g.save(); if (t !== null) { const a = Math.max(0, Math.sin(t * 9)) * .35; g.imageSmoothingEnabled = false; g.translate(4, 29); g.rotate(-a); g.translate(-4, -29); } PICK(g, DIA); g.restore(); if (t !== null && Math.sin(t * 9) < -.4) star(g, 3, 4, 2, '#d9fffa'); },
  trophy(g, t) {
    const hop = t === null ? 0 : -Math.abs(Math.sin(t * 4)) * 2;
    put(g, () => {
      for (const s of [0, 1]) { const m = (x, y, w, h, c) => r(s ? 32 - x - w : x, y, w, h, c); m(3, 5, 6, 2, GOLD[s ? 1 : 3]); m(3, 5, 2, 7, GOLD[s ? 1 : 3]); m(4, 12, 2, 2, GOLD[s ? 1 : 2]); m(6, 14, 4, 2, GOLD[1]); }
      const W = [18, 18, 16, 16, 16, 16, 16, 16, 14, 14, 12, 10, 8, 4]; W.forEach((w, i) => { for (let x = 0; x < w; x++) { const u = x / w; r(16 - w / 2 + x, 3 + i, 1, 1, i === 0 ? GOLD[5] : i === 1 ? GOLD[u < .6 ? 4 : 2] : u < .12 ? GOLD[3] : u < .3 ? GOLD[5] : u < .55 ? GOLD[3] : u < .8 ? GOLD[2] : GOLD[1]); } });
      r(14, 7, 4, 5, '#8038ee'); r(13, 8, 6, 3, '#8038ee'); r(14, 8, 2, 2, '#f6eaff'); r(16, 10, 2, 2, '#5a1fc4');
      r(14, 17, 4, 4, GOLD[2]); r(14, 17, 1, 4, GOLD[4]); r(17, 17, 1, 4, GOLD[0]); r(11, 21, 10, 2, GOLD[3]); r(11, 21, 10, 1, GOLD[5]); r(8, 23, 16, 6, WOOD[1]); r(8, 23, 16, 1, WOOD[4]); r(8, 28, 16, 1, WOOD[0]); r(12, 25, 8, 2, GOLD[3]); r(12, 26, 8, 1, GOLD[1]);
    }, 0, hop + 1);
    star(g, 26, 3, t === null ? 2 : twinkle(t, 0), '#fff0a8'); if (t !== null) { star(g, 6, 20, twinkle(t, .5), '#fff0a8'); star(g, 27, 20, twinkle(t, 1), '#fff0a8'); }
  },
  xp(g, t) {
    const T0 = t ?? .3, pu = t === null ? 0 : Math.sin(t * 6) * .8, P = ['#1c6b1a', '#35a326', '#63d62f', '#a5f53f', '#dcff7a', '#ffffff'];
    put(g, () => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x - 15.5, Y = y - 15.5, R = Math.hypot(X, Y), m = 11 + pu; if (R > m) continue; const v = .62 - (X * .5 + Y) / m * .3 - (R / m) ** 3 * .28 + Math.sin(R * .9 - T0 * 6) * .08; r(x, y, 1, 1, pick3(v, P.slice(0, 5))); } r(10, 9, 5, 3, P[5]); r(9, 11, 3, 3, P[5]); r(20, 20, 2, 2, P[4]); });
    star(g, 27, 5, t === null ? 2 : twinkle(t, 0), '#dcff7a'); star(g, 4, 24, t === null ? 1 : twinkle(t, .6), '#dcff7a'); if (t !== null) for (let i = 0; i < 5; i++) { const p = (t * .8 + i / 5) % 1, a = i * 2.5 + t; px(g, 16 + Math.cos(a) * (15 - p * 4), 26 - p * 24, 1, 1, '#a5f53f', 1 - p); }
  },
  helper(g, t) {
    const P = ['#2a2a9c', '#4247d6', '#6a6cf6', '#9a92ff', '#d2ccff'], k = t === null ? 0 : Math.max(0, Math.sin(t * 7)) > .5 ? 1 : 0;
    put(g, () => {
      const W = [22, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 22, 22, 20, 20, 18, 16, 14, 12, 10, 6, 2];
      W.forEach((w, i) => { const x = 16 - w / 2, y = 4 + i; r(x, y, w, 1, '#c9cfe2'); r(x, y, 1, 1, '#ffffff'); r(x + w - 1, y, 1, 1, '#7f86a4'); if (i > 1 && w > 6) { r(x + 2, y, w - 4, 1, P[i < 5 ? 3 : i < 14 ? 2 : 1]); r(16, y, w / 2 - 2, 1, P[i < 5 ? 2 : i < 14 ? 1 : 0]); r(x + 2, y, 1, 1, P[4]); } });
      r(5, 4, 22, 1, '#ffffff'); r(15, 2, 2, 2, GOLD[3]); r(14, 3, 4, 1, GOLD[4]);
      const H = [[[9, 4], [16, 4]], [[8, 6], [15, 6]], [[7, 15]], [[7, 15]], [[7, 15]], [[8, 13]], [[9, 11]], [[10, 9]], [[11, 7]], [[12, 5]], [[13, 3]], [[14, 1]]];
      H.forEach((a, j) => a.forEach(([x, w]) => { if (k) { x -= 1; w += 2; } r(x + 1, 9 + j, w, 1, j < 2 ? '#ff9ac0' : j < 6 ? '#ff5c92' : '#d8306e'); r(x + w, 9 + j, 1, 1, '#a81c58'); })); r(10, 11, 3, 2, '#ffffff'); r(10, 13, 1, 1, '#ffd0e2');
    });
    star(g, 27, 5, t === null ? 2 : twinkle(t, 0), '#d2ccff'); if (t !== null) for (let i = 0; i < 3; i++) { const p = (t * .7 + i / 3) % 1, x = 6 + i * 10 + Math.sin(p * 6) * 1.5, y = 12 - p * 12; px(g, x - 1, y, 1, 1, '#ff5c92', 1 - p); px(g, x + 1, y, 1, 1, '#ff5c92', 1 - p); px(g, x - 1, y + 1, 3, 1, '#ff5c92', 1 - p); px(g, x, y + 2, 1, 1, '#ff5c92', 1 - p); }
  },
  mod(g, t) {
    const a = t === null ? 0 : Math.sin(t * 3.2) * .24, c = Math.cos(a), sn = Math.sin(a);
    put(g, () => {
      r(15, 6, 3, 19, GOLD[2]); r(15, 6, 1, 19, GOLD[5]); r(17, 6, 1, 19, GOLD[1]); r(13, 23, 7, 2, GOLD[3]); r(10, 25, 13, 2, GOLD[3]); r(10, 25, 13, 1, GOLD[5]); r(7, 27, 19, 3, GOLD[1]); r(7, 27, 19, 1, GOLD[4]); r(7, 29, 19, 1, GOLD[0]);
      for (let i = -11; i <= 11; i++) { const y = 7 + i * sn - (Math.abs(i) > 9 ? 1 : 0); r(16 + i * c, y, 1, 1, GOLD[5]); r(16 + i * c, y + 1, 1, 1, GOLD[3]); r(16 + i * c, y + 2, 1, 1, GOLD[1]); }
      r(14, 5, 5, 5, GOLD[3]); r(14, 5, 5, 1, GOLD[5]); r(15, 6, 3, 3, '#a565ff'); r(15, 6, 1, 1, '#f6eaff'); r(17, 8, 1, 1, '#5a1fc4'); r(15, 2, 3, 3, GOLD[3]); r(15, 2, 1, 2, GOLD[5]); r(17, 3, 1, 2, GOLD[1]);
      for (const s of [-1, 1]) { const X = Math.round(16 + s * 10 * c), Y = Math.round(8 + s * 10 * sn); for (let j = 0; j < 9; j++) { const o = Math.round(j * .5); r(X - o, Y + 1 + j, 1, 1, '#d6b064'); r(X + o, Y + 1 + j, 1, 1, '#a87824'); } r(X - 5, Y + 10, 11, 1, GOLD[5]); r(X - 5, Y + 11, 11, 1, GOLD[3]); r(X - 4, Y + 12, 9, 1, GOLD[2]); r(X - 2, Y + 13, 5, 1, GOLD[1]); if (s < 0) { r(X - 2, Y + 8, 4, 2, '#e8384f'); r(X - 2, Y + 8, 3, 1, '#ff9aa2'); } else { r(X - 1, Y + 7, 3, 3, '#25c4c4'); r(X - 1, Y + 7, 2, 1, '#d9fffa'); } }
    });
    if (t !== null) star(g, 21, 3, twinkle(t, 0), '#fff0a8');
  },
  support(g, t) {
    const c = t === null ? 0 : t % 2.2, o = t === null ? 0 : c < .3 ? c / .3 : c < 1.6 ? 1 : Math.max(0, 1 - (c - 1.6) / .3), up = Math.round(o * 9), M = ['#a57f49', '#d3b57e', '#efdcb4', '#fff3d4', '#ffffff'];
    put(g, () => {
      if (o > .3) for (let j = 0; j < 12; j++) { const w = 26 - j * 2.1; r(16 - w / 2, 11 - j * o * .8, w, 1, j < 9 ? M[1] : M[2]); }
      r(3, 11, 26, 17, '#c7a568');
      if (o > .1) { const y = 13 - up; r(6, y, 20, 14, '#ffffff'); r(25, y, 1, 14, '#cdbfe2'); r(9, y + 3, 10, 1, '#8b3dff'); r(9, y + 5, 14, 1, '#b9a8d2'); r(9, y + 7, 12, 1, '#b9a8d2'); }
      for (let j = 0; j < 17; j++) { const d = Math.max(0, 9 - j), y = 11 + j; r(3, y, 13 - d * 1.3, 1, M[3]); r(16 + d * 1.3, y, 13 - d * 1.3, 1, M[2]); if (j > 7) { const e = (j - 7) * 1.35; r(16 - e, y, e * 2, 1, M[2]); r(16 - e, y, 1, 1, M[1]); r(15 + e, y, 1, 1, M[0]); } } r(3, 27, 26, 1, M[0]); r(3, 11, 1, 16, M[4]); r(28, 11, 1, 16, M[1]);
      if (o <= .3) { for (let j = 0; j < 11; j++) { const w = 26 - j * 2.3; r(16 - w / 2, 8 + j + 2, w, 1, j < 1 ? M[4] : M[3]); r(16 - w / 2, 10 + j, 2, 1, M[1]); r(14 + w / 2, 10 + j, 2, 1, M[0]); } r(13, 16, 6, 6, '#c92a3b'); r(12, 17, 8, 4, '#c92a3b'); r(13, 16, 5, 1, '#ff7b86'); r(12, 17, 1, 3, '#ff7b86'); r(13, 21, 6, 1, '#8f1828'); r(19, 18, 1, 3, '#8f1828'); r(15, 17, 2, 4, '#ffb0ba'); r(14, 18, 4, 2, '#ffb0ba'); }
      q.clearRect(29, 0, 3, 32); q.clearRect(0, 0, 3, 32);
    }, 0, t === null ? -2 : 1);
    if (t !== null && o > .9) { star(g, 27, 6, twinkle(t, 0), '#cda2ff'); star(g, 5, 5, twinkle(t, .6), '#ffe88a'); }
  },
  bug(g, t) {
    const T0 = t ?? .35, seg = [[25, 6], [20, 6], [15, 5.5], [10.5, 4.6], [6.5, 3.5]];
    put(g, () => {
      for (let n = seg.length - 1; n >= 0; n--) {
        const [cx, R] = seg[n], y = 19 - Math.abs(Math.sin(T0 * 6 - n * .85)) * (n ? 4.5 : 1.5), dk = n % 2; r(cx - 2, y + R - 1, 2, 3, '#3a0f8c'); r(cx + 1, y + R - 1, 2, 3, '#5a1fc4');
        for (let j = -R | 0; j <= R; j++) for (let i = -R | 0; i <= R; i++) { if (i * i + j * j > R * R) continue; const v = .55 - (j * .8 + i * .15) / R * .38 + (noise(i + n * 9, j) - .5) * .12; r(cx + i, y + j, 1, 1, pick3(v - dk * .1, AM.slice(0, 5))); }
        r(cx - 1, y - R + 1, 2, 1, AM[5]); if (n) r(cx - 1, y - 1, 2, 2, '#ffc93c');
        if (!n) { r(cx + 1, y - 2, 3, 4, '#ffffff'); r(cx + 2, y - 1, 2, 2, '#12062e'); r(cx - 3, y - 2, 2, 3, '#ffffff'); r(cx - 2, y - 1, 1, 2, '#12062e'); r(cx - 1, y + 3, 3, 1, '#3a0f8c'); const w = Math.round(Math.sin(T0 * 9)); r(cx - 2, y - 9, 1, 4, AM[2]); r(cx + 2, y - 9, 1, 4, AM[2]); r(cx - 3 + w, y - 11, 2, 2, '#ffc93c'); r(cx + 2 + w, y - 11, 2, 2, '#ffc93c'); }
      }
      r(1, 28, 30, 2, '#4aa544'); r(1, 28, 30, 1, '#8fe066');
    });
  },
  cheat(g, t) {
    const pu = t === null ? 0 : Math.sin(t * 8) * .7;
    put(g, () => spin(16, 16, .785, sword(-1)));
    put(g, () => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x - 15.5, Y = y - 15.5, R = Math.hypot(X, Y), m = 14 + pu * .7, bar = Math.abs(X - Y) / 1.414; if (R > m || (R < m - 4 && bar > 2.1)) continue; const v = R >= m - 4 ? .55 - (Y - X * .2) / m * .4 + (R > m - 1.2 ? .12 : 0) - (R < m - 2.8 ? .15 : 0) : .5 - (Y - X) / 9; r(x, y, 1, 1, pick3(v, ['#8f1230', '#c21d3a', '#ee3b4c', '#ff6f73', '#ffc0bd'])); } });
    if (t !== null) { const k = t * 1.3 % 1; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .39, R = 8 + k * 9; px(g, 16 + Math.cos(a) * R, 16 + Math.sin(a) * R, 1, 1, '#ffc0bd', 1 - k); } }
  },
  gem(g, t) {
    const b = t === null ? 0 : Math.round(Math.sin(t * 4) * 1.5);
    put(g, () => {
      const W = [4, 8, 12, 14, 16, 18, 18, 18, 18, 18, 16, 16, 14, 12, 10, 8, 6, 4, 2];
      W.forEach((w, i) => { const y = 6 + i, x0 = 16 - w / 2; for (let k = 0; k < w; k++) { const u = (k + .5) / w, c = i < 5 ? (u < .3 ? 4 : u < .68 ? 5 : 3) : u < .28 ? 3 : u < .66 ? (i < 11 ? 2 : 3) : u < .9 ? 1 : 0; r(x0 + k, y, 1, 1, AM[c]); } });
      r(8, 11, 16, 1, AM[4]); r(11, 12, 2, 4, AM[5]); r(11, 17, 1, 2, AM[4]); r(20, 19, 1, 2, AM[2]);
    }, 0, b);
    star(g, 25, 7 + b, t === null ? 2 : twinkle(t, 0), '#f6eaff'); if (t !== null) star(g, 6, 22, twinkle(t, .7), '#cda2ff');
  },
};
// More icons for the /admin picker, drawn with the same helpers.
const K = { put, r, rows, pick3, noise, spin, px, star, twinkle, sword, cv, q, DIA, GOLD, AM, WOOD, TAU, N };
Object.assign(DRAW, setA(K), setB(K));
export function drawIcon(g, name, t = null) { g.clearRect(0, 0, N, N); g.globalAlpha = 1; (DRAW[name] || DRAW.xp)(g, t); g.globalAlpha = 1; }
export function icon(name) { const c = cv(); c.className = 'ico'; c.dataset.icon = name; drawIcon(c.getContext('2d'), name); return c; }
