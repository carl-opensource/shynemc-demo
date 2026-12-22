import { mk, tile, hash, rng, glow, lantern } from '../kit.js';
import { R, clamp, rock, shine, copy, gem } from './join.js';
const W0 = '#24141a', W1 = '#3a2320', W2 = '#573525', W3 = '#79502f', W4 = '#a0713f', W5 = '#c99a58';
const BK = ['#5b2a86', '#7d3fb8', '#8c2f3c', '#a8552e', '#2c6466', '#38548a', '#4b6a38', '#b38430', '#cdbb94', '#43305c', '#6e4a2f', '#8a3f68', '#5b2a86', '#38548a'];
const sh = (h, k) => '#' + [1, 3, 5].map(i => clamp(Math.round(parseInt(h.slice(i, i + 2), 16) * k), 0, 255).toString(16).padStart(2, '0')).join('');

// Upright book, y = shelf line. lean shifts each row sideways.
function book(g, x, y, w, h, c, s, lean = 0) {
  const hi = sh(c, 1.35), lo = sh(c, .62), gold = c === '#cdbb94' || c === '#b38430' ? '#6d3a24' : '#e2b04a';
  for (let j = 0; j < h; j++) {
    const X = x + Math.round(j * lean), Y = y - 1 - j; R(g, X, Y, w, 1, j === h - 1 ? hi : c); R(g, X, Y, 1, 1, hi); R(g, X + w - 1, Y, 1, 1, lo);
    if (w > 3 && (s === 0 ? j === 3 || j === h - 4 : s === 1 ? j === h - 5 || j === h - 7 : s === 2 ? j === 4 : 0)) R(g, X + 1, Y, w - 2, 1, gold);
    if (s === 3 && w > 4 && j > h * .5 && j < h * .5 + 5) R(g, X + 1, Y, w - 2, 1, j % 2 ? '#e9dcc0' : gold);
  }
}
const flat = (g, x, y, w, c) => { R(g, x, y - 4, w, 4, c); R(g, x, y - 4, w, 1, sh(c, 1.35)); R(g, x, y - 1, w, 1, sh(c, .6)); R(g, x + w - 2, y - 3, 2, 2, '#e9dcc0'); R(g, x + 3, y - 4, 1, 4, '#e2b04a'); };
const pile = (g, x, y, n, s) => { for (let i = 0; i < n; i++) { const w = 17 + hash(i, s) * 8 | 0; flat(g, x + (hash(s, i) * 5 | 0) - 2, y - i * 4, w, BK[hash(i, s, 4) * BK.length | 0]); } return y - n * 4; };
function candle(g, x, y, h = 7) { R(g, x - 3, y - 2, 7, 2, '#8d6a35'); R(g, x - 3, y - 2, 7, 1, '#d9a94e'); R(g, x - 1, y - 2 - h, 3, h, '#eadfc8'); R(g, x + 1, y - 2 - h, 1, h, '#b9a78f'); R(g, x, y - 3 - h, 1, 1, '#3a2320'); return [x, y - 4 - h]; }
function flame(g, x, y, t, i) { const k = Math.sin(t * 8 + i * 2.1) > .2 ? 1 : 0; R(g, x - 1, y - 2, 3, 3, '#ff9a26'); R(g, x, y - 4 - k, 1, 5 + k, '#ffc52e'); R(g, x, y - 1, 1, 2, '#fff6d0'); }
const things = [ // potion, skull, scrolls, amethyst, globe
  (g, x, y) => { const c = ['#8b3dff', '#2bb58a', '#d8445e', '#3f8cf0'][hash(x, y) * 4 | 0]; R(g, x + 1, y - 7, 7, 6, '#cfe0ee'); R(g, x + 2, y - 8, 5, 8, '#cfe0ee'); R(g, x + 2, y - 5, 5, 4, c); R(g, x + 1, y - 5, 1, 3, c); R(g, x + 7, y - 5, 1, 3, sh(c, .6)); R(g, x + 3, y - 11, 3, 4, '#a9bdd0'); R(g, x + 3, y - 13, 3, 2, W4); R(g, x + 2, y - 6, 1, 2, '#ffffff'); return 9; },
  (g, x, y) => { R(g, x + 1, y - 9, 9, 7, '#d9cfb8'); R(g, x + 2, y - 10, 7, 1, '#f0e8d4'); R(g, x + 3, y - 3, 6, 3, '#c0b396'); R(g, x + 3, y - 7, 2, 3, '#2a1a26'); R(g, x + 7, y - 7, 2, 3, '#2a1a26'); R(g, x + 5, y - 4, 1, 1, '#2a1a26'); R(g, x + 4, y - 2, 1, 2, '#6d5c50'); R(g, x + 6, y - 2, 1, 2, '#6d5c50'); return 11; },
  (g, x, y) => { [[0, 3], [6, 3], [3, 7]].forEach(([a, b]) => { R(g, x + a, y - b - 1, 6, 4, '#dccba4'); R(g, x + a + 1, y - b - 2, 4, 6, '#dccba4'); R(g, x + a + 2, y - b, 2, 2, '#8a6a44'); R(g, x + a + 1, y - b - 2, 4, 1, '#f6ebcd'); }); return 13; },
  (g, x, y) => { gem(g, x + 6, y, 13, 6, 0); gem(g, x + 3, y, 8, 4, -.5); gem(g, x + 9, y, 9, 4, .5); return 12; },
  (g, x, y) => { R(g, x + 3, y - 2, 6, 2, '#8d6a35'); R(g, x + 5, y - 4, 2, 2, '#d9a94e'); R(g, x + 2, y - 12, 8, 8, '#38709a'); R(g, x + 3, y - 13, 6, 10, '#38709a'); R(g, x + 3, y - 11, 4, 3, '#5fa05a'); R(g, x + 6, y - 7, 3, 2, '#5fa05a'); R(g, x + 3, y - 12, 2, 1, '#b8dcf0'); R(g, x + 10, y - 11, 1, 6, '#d9a94e'); return 13; },
];
function shelfRow(g, x, y, w, h, seed, lights) {
  const r = rng(seed * 733 + 5), end = x + w, any = () => BK[r() * BK.length | 0]; let last = 0; x += 1;
  while (x < end - 4) {
    const k = r(), left = end - x;
    if (k < .1 && left > 16 && last !== 1) { x += things[r() * things.length | 0](g, x + 1, y) + 3; last = 1; }
    else if (k < .125 && left > 10 && last !== 1) { lights.push(candle(g, x + 5, y, 5 + r() * 4 | 0)); x += 11; last = 1; }
    else if (k < .19 && left > 24) { const n = 2 + r() * 3 | 0; for (let i = 0; i < n; i++) flat(g, x + (r() * 3 | 0), y - i * 4, 16 + r() * 4 | 0, any()); x += 22; last = 2; }
    else if (k < .25) { x += 3 + r() * 6 | 0; last = 3; }
    else {
      const n = 3 + r() * 6 | 0, c = any(), set = r() < .3, H0 = h * (.6 + r() * .25), sw = 3 + r() * 3 | 0;
      for (let i = 0; i < n && x < end - 7; i++) { const bw = set ? sw : 3 + r() * 5 | 0; book(g, x, y, bw, clamp(set ? H0 : H0 + (r() - .5) * 8, 9, h - 3) | 0, set ? c : any(), set ? 0 : r() * 5 | 0); x += bw; }
      if (r() < .35 && x < end - 14) { const hh = h * .66 | 0; book(g, x + hh * .3 | 0, y, 4, hh, any(), 0, -.3); x += (hh * .3 | 0) + 5; } last = 0;
    }
  }
}
function shelf(g, x, y, w, h, seed, lights) {
  x |= 0; y |= 0; w |= 0; h |= 0; R(g, x, y, w, h, W1); R(g, x + 5, y + 8, w - 10, h - 8, '#170c17');
  const n = Math.max(1, Math.round((h - 14) / 35)), s = (h - 14) / n;
  for (let i = 0; i < n; i++) {
    const b = y + 8 + Math.round((i + 1) * s) - 3; for (let k = x + 5; k < x + w - 5; k += 9) R(g, k, b - s + 3, 1, s - 3, '#21121d');
    shelfRow(g, x + 5, b, w - 10, s - 4, seed * 31 + i, lights); R(g, x + 4, b, w - 8, 4, W3); R(g, x + 4, b, w - 8, 1, W5); R(g, x + 4, b + 3, w - 8, 1, W1); R(g, x + 5, b + 4, w - 10, 2, 'rgba(8,2,12,.55)');
  }
  for (const a of [x, x + w - 5]) { R(g, a, y, 5, h, W2); R(g, a, y, 1, h, W4); R(g, a + 4, y, 1, h, W0); for (let j = y + 14; j < y + h - 8; j += 12) R(g, a + 2, j, 1, 7, W1); }
  R(g, x - 3, y, w + 6, 8, W3); R(g, x - 3, y, w + 6, 1, W5); R(g, x - 3, y + 7, w + 6, 1, W0); for (let k = x; k < x + w; k += 6) R(g, k, y + 4, 3, 2, W1); R(g, x - 1, y + h - 6, w + 2, 6, W2); R(g, x - 1, y + h - 6, w + 2, 1, W4);
}
function column(g, x, y, h) {
  R(g, x, y, 16, h, W2); [[0, W4], [1, W3], [4, W1], [5, W3], [8, W1], [9, W3], [12, W1], [15, W0]].forEach(([a, c]) => R(g, x + a, y, 1, h, c));
  const block = (yy, hh, e) => { R(g, x - e, yy, 16 + e * 2, hh, W3); R(g, x - e, yy, 16 + e * 2, 1, W5); R(g, x - e, yy + hh - 1, 16 + e * 2, 1, W0); R(g, x + 15 + e, yy, 1, hh, W1); };
  block(y, 6, 5); block(y + 6, 5, 3); block(y + 11, 3, 1); block(y + h - 14, 4, 1); block(y + h - 10, 10, 4);
  const m = y + h * .42 | 0; block(m - 13, 26, 1); for (let k = -7; k <= 7; k++) { const q = 7 - Math.abs(k); R(g, x + 8 - q * .8, m + k, q * 1.6 + 1, 1, k < 0 ? '#e2b04a' : '#a8752a'); } gem(g, x + 8, m + 5, 10, 6, 0);
}
function chandelier(g, x, y, n, w, lights) {
  for (let j = 0; j < n; j++) R(g, x + (j % 6 < 3 ? 0 : -1), y + j, j % 3 ? 1 : 2, 1, '#8b7f96'); const b = y + n;
  for (let i = 0; i <= 32; i++) { const u = i / 32; R(g, x - u * w / 2, b + u * 13, 1, 1, '#8b7f96'); R(g, x + u * w / 2, b + u * 13, 1, 1, '#8b7f96'); }
  R(g, x - w / 2 - 2, b + 13, w + 5, 4, '#3f3347'); R(g, x - w / 2 - 2, b + 13, w + 5, 1, '#9a8aa8'); R(g, x - w / 2 + 4, b + 17, w - 7, 2, '#292031'); R(g, x - 2, b, 5, 14, '#574a62'); gem(g, x + .5, b + 18, 14, 7, Math.PI);
  for (let i = 0; i < 5; i++) if (i !== 2) lights.push(candle(g, Math.round(x - w / 2 + 2 + i * (w - 4) / 4), b + 13, 6));
}
function cat(g, x, y, e) { // curled up asleep, about 30px wide; e: 1 = breathing in
  const a = '#d88a3c', b = '#b0662a', h = '#f2b469', w = '#f6e6cf';
  R(g, x + 3, y - 9 - e, 21, 9 + e, a); R(g, x + 1, y - 6, 26, 6, a); R(g, x + 7, y - 11 - e, 14, 3, a); R(g, x + 8, y - 11 - e, 12, 1, h); R(g, x + 1, y - 1, 26, 1, b); [[10, 4], [14, 5], [18, 4]].forEach(([q, l]) => R(g, x + q, y - 10 - e, 2, l, b));
  R(g, x + 20, y - 9, 11, 8, a); R(g, x + 21, y - 10, 9, 1, h); R(g, x + 21, y - 12, 3, 3, a); R(g, x + 27, y - 12, 3, 3, a); R(g, x + 22, y - 11, 1, 1, '#f79ab8'); R(g, x + 28, y - 11, 1, 1, '#f79ab8'); R(g, x + 22, y - 6, 3, 1, '#4a2616'); R(g, x + 27, y - 6, 3, 1, '#4a2616'); R(g, x + 24, y - 4, 4, 2, w); R(g, x + 25, y - 5, 2, 1, '#e0708a');
  R(g, x + 5, y - 3, 19, 3, b); R(g, x + 6, y - 3, 17, 1, h); R(g, x + 20, y - 3, 5, 3, w);
}

export default function rules({ W, H }) {
  // the HTML book is the centrepiece, so the room is measured around it
  const c = mk(W, H), g = c.getContext('2d'), el = document.querySelector('.book'), S = parseFloat(el.closest('section').querySelector('canvas').style.width) / W, bq = el.getBoundingClientRect(), sq = el.closest('section').getBoundingClientRect();
  const B = { x: (bq.left - sq.left) / S, y: (bq.top - sq.top) / S, w: bq.width / S, h: bq.height / S }, bb = B.y + B.h, m = B.x, wide = m > 70, fy = H - 42, lights = [];
  for (let y = 0; y < H; y += 16) for (let x = 0; x < W; x += 16) tile(g, 'brick', x, y, hash(x, y) * 4 | 0); R(g, 0, 0, W, H, 'rgba(34,12,44,.45)');
  const cl = wide ? Math.round(m - 27) : -6, cr = W - cl - 16, top = 14;
  // dim stacks deep in the hall behind the book
  const back = mk(W, H), bg = back.getContext('2d'), n = Math.max(1, Math.round((cr - cl) / 118)), bw = (cr - cl - 16) / n; for (let i = 0; i < n; i++) shelf(bg, cl + 18 + i * bw, 40, bw - 5, fy - 40, 50 + i, []);
  bg.globalCompositeOperation = 'source-atop'; R(bg, 0, 0, W, H, 'rgba(24,8,40,.42)'); g.drawImage(back, 0, 0);
  if (wide) { const sw = cl - 8; shelf(g, 1, 30, sw, fy - 30, 3, lights); shelf(g, W - sw - 1, 30, sw, fy - 30, 8, lights); }
  // arches: carved spandrels between columns
  const span = (a, b, rise) => {
    const w = b - a, mid = (a + b) / 2;
    for (let x = a | 0; x < b; x++) { const u = (x - mid) / (w / 2), y = top + 8 + rise * (1 - Math.sqrt(Math.max(0, 1 - u * u))) | 0; R(g, x, top, 1, y - top, x % 16 ? W2 : W1); R(g, x, y - 5, 1, 1, W1); R(g, x, y - 4, 1, 4, W3); R(g, x, y - 1, 1, 1, W5); R(g, x, y, 1, 3, 'rgba(8,2,14,.5)'); if ((x + 700) % 7 < 3) R(g, x, y - 3, 1, 1, W1); }
    const k = mid | 0; R(g, k - 9, top, 18, 17, W3); R(g, k - 9, top, 1, 17, W5); R(g, k + 8, top, 1, 17, W1); R(g, k - 9, top + 16, 18, 1, W5); gem(g, k + .5, top + 15, 13, 8, 0);
  };
  span(cl + 16, cr, wide ? 44 : 26); if (wide) { span(4 - cl * .1, cl, 22); span(cr + 16, W - 4 + cl * .1, 22); }
  for (let x = 0; x < W; x += 16) tile(g, 'planks', x, -4, x / 16 % 4); R(g, 0, 0, W, 12, 'rgba(48,20,38,.5)'); R(g, 0, 11, W, 6, W3); R(g, 0, 11, W, 1, W5); R(g, 0, 16, W, 1, W0);
  column(g, cl, 17, fy - 17); column(g, cr, 17, fy - 17);
  // floor seen slightly from above, stone foundations under it
  for (let y = 0; y < 18; y++) for (let x = 0; x < W; x++) { const q = Math.round((x - W / 2) / (1 + y * .018)) + 3000, l = q % 30 === 0; R(g, x, fy + y, 1, 1, l ? '#3d2420' : hash(q >> 3, y, 5) > .8 ? '#92653a' : [W3, '#80552f', '#6d472b'][(q / 30 | 0) * 7 % 3]); }
  R(g, 0, fy, W, 2, 'rgba(10,2,14,.5)'); R(g, 0, fy + 18, W, 6, W2); R(g, 0, fy + 18, W, 1, W5); R(g, 0, fy + 23, W, 1, W0);
  const rw = wide ? W * .8 : W * .84;
  for (let y = 0; y < 13; y++) { const w = rw + y * 1.8 | 0, a = W / 2 - w / 2 | 0, Y = fy + 3 + y; R(g, a, Y, w, 1, '#4e1c78'); R(g, a + 5, Y, w - 10, 1, y === 1 || y === 11 ? '#d9a94e' : '#6d2aa6'); if (y > 3 && y < 9) for (let x = 9; x < w / 2 - 14; x += 18) { const q = 2 - Math.abs(y - 6); if (q >= 0) for (const s of [-1, 1]) R(g, W / 2 + s * x - q, Y, q * 2 + 1, 1, '#e2b04a'); } if (y % 2) { R(g, a - 4, Y, 4, 1, '#e9dcc0'); R(g, a + w, Y, 4, 1, '#e9dcc0'); } }
  // reading desk that carries the HTML book
  if (wide && fy + 6 - bb > 16) {
    const a = Math.max(3, B.x - 10) | 0, w = Math.min(W - 6, B.w + 20) | 0, y = bb - 3 | 0, e = fy + 7;
    for (const q of [a + 14, a + w - 32]) { R(g, q, y + 8, 18, e - y - 8, W2); R(g, q, y + 8, 2, e - y - 8, W4); R(g, q + 15, y + 8, 3, e - y - 8, W0); R(g, q - 3, e - 5, 24, 5, W3); R(g, q - 3, e - 5, 24, 1, W5); }
    R(g, a + 32, e - 13, w - 64, 4, W2); R(g, a + 32, e - 13, w - 64, 1, W4); R(g, a + 6, y + 7, w - 12, 7, W2); for (let x = a + 12; x < a + w - 14; x += 14) { R(g, x, y + 9, 8, 3, W1); R(g, x, y + 12, 8, 1, W4); }
    R(g, a, y, w, 8, W3); R(g, a, y, w, 1, W5); R(g, a, y + 7, w, 1, W0); R(g, a + 6, y + 14, w - 12, 3, 'rgba(8,2,12,.5)');
  }
  // life in the margins
  let kx, ky;
  if (wide) {
    const lx = m * .5 | 0; for (let j = 0; j < fy - 62; j++) { const o = Math.round(j * -.16), y = fy + 6 - j; for (const q of [8, 28]) { R(g, lx + o + q, y, 3, 1, W4); R(g, lx + o + q, y, 1, 1, W5); R(g, lx + o + q + 2, y, 1, 1, W1); } if (j % 15 === 9) { R(g, lx + o + 11, y - 1, 17, 3, W4); R(g, lx + o + 11, y - 1, 17, 1, W5); R(g, lx + o + 11, y + 1, 17, 1, W1); } }
    lights.push(candle(g, 25, pile(g, 14, fy + 8, 6, 3), 7)); pile(g, m - 36 | 0, fy + 11, 3, 5);
    const x = W - m * .78 | 0; for (const q of [x, x + 34]) { R(g, q, fy - 3, 5, 12, W2); R(g, q, fy - 3, 1, 12, W4); } R(g, x - 4, fy - 9, 46, 6, W3); R(g, x - 4, fy - 9, 46, 1, W5); R(g, x - 1, fy - 14, 40, 5, '#7d3fb8'); R(g, x + 1, fy - 15, 36, 1, '#a86fe0'); R(g, x - 1, fy - 10, 40, 1, '#43207a'); kx = x + 4; ky = fy - 14; pile(g, W - 26, fy + 9, 7, 9);
  } else { const x = W * .46 | 0; R(g, x - 4, fy + 6, 42, 5, '#8c2f3c'); R(g, x - 2, fy + 5, 38, 1, '#c25563'); R(g, x - 4, fy + 10, 42, 1, '#4e1822'); kx = x; ky = fy + 7; lights.push(candle(g, 36, pile(g, 26, fy + 10, 4, 3), 6)); pile(g, W - 52, fy + 11, 3, 9); }
  const lamps = [], hang = (x, k) => { lantern(g, x | 0, 17, k); lamps.push([x | 0, 17 + k + 8]); };
  if (wide) { hang(m * .5 - 6, 52); hang(W - m * .5 + 6, 76); const k = clamp(B.y - 58, 4, 44) | 0, a = B.w * .24; chandelier(g, W / 2 - a | 0, 20, k, 50, lights); chandelier(g, W / 2 + a | 0, 20, k, 50, lights); }
  else if (B.y > 50) chandelier(g, W / 2 | 0, 18, clamp(B.y - 58, 2, 30) | 0, 50, lights);
  const base = g => { const h = H - fy - 24; g.drawImage(rock(W, h, new Float32Array(W * h).fill(30), () => 'vStone', { deep: .62, reach: 60, tint: [.42, .35, .6] }), 0, fy + 24); R(g, 0, fy + 24, W, 2, 'rgba(10,2,24,.5)'); };
  base(g); const lit = copy(c), src = [...lights.map(([x, y]) => [x, y, 74, [.42, .29, .16]]), ...lamps.map(([x, y]) => [x, y, 150, [.9, .66, .4]]), [W / 2, fy, W * .4, [.3, .2, .16]]];
  if (wide) src.push([m * .6, fy - 20, 130, [.5, .34, .2]], [W - m * .6, fy - 30, 130, [.55, .38, .22]], [m * .5, H * .5, 150, [.25, .16, .12]], [W - m * .5, H * .55, 150, [.25, .16, .12]]);
  shine(g, W, H, null, src, [.4, .29, .42]); base(g);
  const puss = [0, 1].map(k => { const s = mk(40, 20), q = s.getContext('2d'); cat(q, 4, 18, k); q.globalCompositeOperation = 'source-atop'; R(q, 0, 0, 40, 20, 'rgba(60,18,50,.16)'); return s; }), r = rng(4);
  const motes = Array.from({ length: wide ? 46 : 22 }, () => [wide ? (r() < .5 ? r() * m : W - r() * m) : r() * W, r() * (fy - 20), r() * 6.3, .5 + r()]);
  const draw = (g, t) => {
    g.drawImage(puss[Math.sin(t * 1.5) > .2 ? 1 : 0], kx - 4, ky - 18);
    for (let i = 0; i < 2; i++) { const p = (t * .22 + .45 + i * .5) % 1, x = kx + 32 + p * 9 | 0, y = ky - 14 - p * 17 | 0; g.globalAlpha = Math.sin(p * 3.14) * .8; R(g, x, y, 4, 1, '#f3e6ff'); R(g, x + 2, y + 1, 1, 1, '#f3e6ff'); R(g, x + 1, y + 2, 1, 1, '#f3e6ff'); R(g, x, y + 3, 4, 1, '#f3e6ff'); } g.globalAlpha = 1;
    lights.forEach(([x, y], i) => { flame(g, x, y, t, i); glow(g, x, y - 1, 20, '#ff9a26', .34 + Math.sin(t * 6 + i * 1.9) * .04); });
    lamps.forEach(([x, y], i) => glow(g, x, y, 62, '#ffb63d', .4 + Math.sin(t * 5 + i * 3) * .025 + Math.sin(t * 1.9 + i) * .03));
    for (const [x, y, p, s] of motes) { g.globalAlpha = .18 + .32 * (.5 + .5 * Math.sin(t * .9 * s + p)); R(g, x + Math.sin(t * .23 * s + p) * 9, 16 + (y + t * 1.6 * s) % (fy - 24), 1, 1, '#ffe7b0'); } g.globalAlpha = 1;
  };
  return { base: c, lit, draw };
}
