import { mk, hash, vnoise, rng, glow, foliage, trunk, person, lantern, tile, PAL, LEAF } from '../kit.js';
import { island, vine, root, waterfall, mist, farIsle, fadeCloud, lampPost, spark } from './hero.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), VINE = ['#2c6a34', '#4c9f45', '#8bd062'];
const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
function bigOak(g, x, y, k, seed) {
  trunk(g, x, y, Math.round(10 * k), 40 * k | 0); for (let i = 0; i < 18 * k; i++) { R(g, x + i * .9, y - 24 * k - i, 4, 2, '#553622'); R(g, x - 3 - i * .8, y - 20 * k - i, 4, 2, '#3a2418'); }
  const r = rng(seed * 41), b = [[-27, -42, 13], [27, -45, 13], [-10, -39, 12], [11, -41, 12], [-22, -56, 15], [22, -58, 15], [0, -54, 17], [-12, -71, 15], [13, -72, 14], [1, -82, 12]].map(([a, c, q]) => [x + (a + r() * 5 - 2) * k, y + (c + r() * 4 - 2) * k, (q + r() * 3) * k]); foliage(g, b, LEAF.green, seed, { cell: 3, ragged: .3 });
}
function edge(g, x, y, w, h) { R(g, x, y, w, 1, 'rgba(255,245,255,.35)'); R(g, x + w - 1, y, 1, h, 'rgba(255,245,255,.18)'); R(g, x, y, 1, h, 'rgba(14,4,36,.35)'); R(g, x, y + h - 1, w, 1, 'rgba(14,4,36,.5)'); }
const put = (g, n, x, y, v = 0) => { tile(g, n, x, y, v); edge(g, x, y, 16, 16); };
function chest(g, x, y) { R(g, x, y - 13, 16, 13, '#5a3517'); R(g, x + 1, y - 12, 14, 4, '#d1923f'); R(g, x + 1, y - 12, 14, 1, '#f0bd6b'); R(g, x + 1, y - 7, 14, 6, '#b2732d'); R(g, x + 1, y - 2, 14, 1, '#8a5520'); R(g, x + 1, y - 8, 14, 1, '#3d2210'); R(g, x + 7, y - 9, 3, 4, '#f4ecff'); R(g, x + 7, y - 6, 3, 1, '#a99bc6'); }
function hopper(g, x, y) { R(g, x, y - 16, 16, 6, '#5d5870'); R(g, x, y - 16, 16, 1, '#a7a2ba'); R(g, x + 2, y - 15, 12, 2, '#231c36'); R(g, x + 3, y - 10, 10, 5, '#4a455c'); R(g, x + 12, y - 10, 1, 5, '#7d778f'); R(g, x + 6, y - 5, 4, 5, '#3a3549'); }

export default function sky({ W, H, A, N }) {
  const stacked = A.y > N.y + N.h - 24, k = clamp(Math.min(A.w / 336, stacked ? 9 : A.h / 300), .72, 1.1), tw = clamp(k * 1.08, .78, 1.2);
  const w1 = Math.round(Math.max(152, 196 * k)), w2 = Math.round(Math.max(84, 108 * k)), gap = Math.max(18, Math.min(40, A.w - w1 - w2 - 6)), x0 = Math.round(A.x + Math.max(0, (A.w - w1 - w2 - gap) / 2)), c1 = x0 + (w1 >> 1), c2 = x0 + w1 + gap + (w2 >> 1);
  const y1 = Math.round(stacked ? A.y + Math.min(A.h * .5, 122) : A.y + A.h * .56), y2 = y1 + 10, d1 = Math.min(Math.round(w1 * .56), H - y1 - 26), d2 = Math.min(Math.round(w2 * .62), H - y2 - 30);
  const L = mk(W, H), g = L.getContext('2d'), gx = x0 + w1 - 70, tx = Math.round(x0 + 42 * tw);

  /* main island */
  root(g, c1 - w1 * .28, y1 + d1 * .3, 26, -.5, 3); root(g, c1 + w1 * .24, y1 + d1 * .3, 30, .5, 5);
  const I1 = island(g, c1, y1, w1, d1, 21, 'grey'); [.04, .1, .3, .62, .9, .96].forEach((f, i) => vine(g, Math.round(x0 + w1 * f), y1 + 7, 14 + hash(i, 5) * 22 | 0, VINE, i));
  for (const [f, q, a, b] of [[.3, .5, '#5ef2ea', '#d6fffb'], [.58, .62, '#ffd23e', '#fff3bf'], [.72, .3, '#5ef2ea', '#d6fffb'], [.45, .85, '#5ef2ea', '#d6fffb']]) { const x = Math.round(x0 + w1 * f), y = Math.round(y1 + (I1.bottom(x) - y1) * q * .8 + 4); [[0, 0, 3, 2], [4, 2, 2, 2], [1, 4, 2, 2], [5, -2, 2, 2]].forEach(([u, v, w, h]) => { R(g, x + u, y + v + 1, w, h, '#2b2448'); R(g, x + u, y + v, w, h, a); R(g, x + u, y + v, 1, 1, b); }); }
  bigOak(g, tx, y1 + 1, tw, 5);
  const chx = Math.round(tx + 9 * tw + 3); chest(g, chx, y1 + 1);
  // cobblestone generator: water from above, lava pocket on the right
  const G = (i, j) => [gx + i * 16, y1 + 1 - (j + 1) * 16]; put(g, 'cobble', ...G(2, 0), 1); put(g, 'cobble', ...G(1, 1), 2); put(g, 'cobble', ...G(2, 1), 3); put(g, 'planks', ...G(1, 2), 1); put(g, 'planks', ...G(-1, 2), 0);
  { const [x, y] = G(0, 2); tile(g, 'planks', x, y, 2); R(g, x, y, 16, 16, 'rgba(20,6,46,.45)'); R(g, x, y + 3, 16, 13, '#3f8cf0'); R(g, x, y + 3, 16, 2, '#d3ebff'); R(g, x + 2, y + 7, 6, 1, '#8fc4ff'); R(g, x + 8, y + 11, 5, 1, '#8fc4ff'); const [bx, by] = G(-1, 2); R(g, bx + 1, by + 16, 2, 32, '#5a3a22'); R(g, bx + 2, by + 16, 1, 32, '#94633d'); }
  { const [x, y] = G(0, 1); tile(g, 'cobble', x, y, 1); R(g, x, y, 16, 16, 'rgba(20,6,46,.62)'); }
  const post = (x, y) => { R(g, x, y - 15, 3, 16, '#4a2f1c'); R(g, x + 2, y - 15, 1, 16, '#a87647'); R(g, x - 1, y - 16, 5, 2, '#74492d'); };
  for (let i = 0; i < w1 / 9; i++) { const x = x0 + 6 + hash(i, 50) * (w1 - 12) | 0; if (x > gx - 24 && x < gx + 50 || x > chx - 3 && x < chx + 18 || Math.abs(x - tx) < 8) continue; const f = ['#ffc52e', '#ff86cb', '#ffffff'][i % 3]; R(g, x, y1 - 5, 1, 5, '#3f943c'); if (i % 4) { R(g, x - 1, y1 - 7, 3, 1, f); R(g, x, y1 - 8, 1, 3, f); R(g, x, y1 - 7, 1, 1, '#fff3bf'); } else { R(g, x - 2, y1 - 4, 1, 4, '#70c254'); R(g, x + 2, y1 - 6, 1, 6, '#55ab46'); } }

  /* rope bridge */
  const b0 = x0 + w1 - 5, b1 = x0 + w1 + gap + 5, bn = b1 - b0, sag = u => 4 * u * (1 - u) * Math.min(9, bn * .2), by = u => y1 + (y2 - y1) * u + sag(u);
  for (let i = 0; i <= bn; i++) { const u = i / bn, y = Math.round(by(u)); R(g, b0 + i, y - 12 + sag(u) * .35, 1, 1, i % 3 ? '#b98d56' : '#7d5a33'); if (i % 8 === 4) R(g, b0 + i, y - 12 + sag(u) * .35, 1, 13, '#94703f'); if (i % 5 !== 4) { R(g, b0 + i, y, 1, 3, i % 5 === 0 ? '#e0b074' : '#b98449'); R(g, b0 + i, y, 1, 1, '#f0c88e'); R(g, b0 + i, y + 3, 1, 1, '#5a3a22'); } else R(g, b0 + i, y + 1, 1, 1, '#6d4c2c'); }
  post(b0 - 1, y1 + 1); post(b1 - 1, y2 + 1);

  /* farm island */
  const f0 = c2 - (w2 >> 1); root(g, c2 + w2 * .22, y2 + d2 * .3, 22, .5, 8); island(g, c2, y2, w2, d2, 34, 'grey'); [.08, .5, .88, .95].forEach((f, i) => vine(g, Math.round(f0 + w2 * f), y2 + 7, 12 + hash(i, 6) * 18 | 0, VINE, i + 9));
  const fs = f0 + 13, wn = Math.max(1, Math.floor((w2 - 60) / 16)), fw = wn * 16, cx = fs + fw, wx = cx + 9, hx = wx + 13; // wheat | cane | water | hopper
  for (let i = 0; i < fw; i++) for (let j = 0; j < 6; j++) { const s = (i + 400) % 5; R(g, fs + i, y2 - 1 + j, 1, 1, j === 0 && s < 3 ? '#8a5c3c' : s < 3 ? '#5c3825' : '#44271c'); }
  R(g, fs - 2, y2 - 2, 2, 7, '#a87647'); R(g, cx, y2 - 2, 1, 7, '#74492d'); R(g, wx - 1, y2 - 1, 15, 8, '#4a455c'); R(g, wx, y2, 14, 6, '#3f8cf0');
  for (const [i, h] of [[1, 30], [4, 36], [7, 26]]) for (let j = 0; j < h; j++) { R(g, cx + i, y2 - 1 - j, 2, 1, j % 8 === 7 ? '#4d8a35' : '#86c955'); R(g, cx + i + 1, y2 - 1 - j, 1, 1, j % 8 === 7 ? '#6bb048' : '#b7ec88'); if (j % 11 === 8) { R(g, cx + i + 2, y2 - 3 - j, 3, 1, '#86c955'); R(g, cx + i - 2, y2 - 5 - j, 2, 1, '#70c254'); } }
  R(g, hx, y2 - 1, 18, 17, '#2b1d2e'); hopper(g, hx + 1, y2 + 15); R(g, hx + 5, y2 + 13, 8, 3, '#7d778f'); lampPost(g, f0 + 6, y2 + 1, 30, 1); const lamps = [[f0 + 15, y2 - 19]], ly = y2 - 44, sx = hx + 6; if (w2 > 96) { R(g, hx + 17, y2 - 34, 3, 35, '#4a2f1c'); R(g, hx + 19, y2 - 34, 1, 35, '#94633d'); R(g, wx - 2, y2 - 36, hx - wx + 23, 3, '#74492d'); R(g, wx - 2, y2 - 36, hx - wx + 23, 1, '#c79257'); lantern(g, hx + 5, y2 - 33, 1); lamps.push([hx + 5, y2 - 25]); }
  const stalks = []; for (let i = 0; i < fw; i += 3) stalks.push([fs + i + 1, 9 + hash(i, 61) * 6 | 0, hash(i, 62) * 2]);

  /* small high island with the waterfall */
  const w3 = Math.round(66 * k), d3 = Math.round(40 * k), HI = mk(w3 + 30, d3 + 60), h = HI.getContext('2d'), hc = HI.width >> 1, X3 = Math.round(stacked ? clamp(c2 - 4, 0, W - HI.width / 2 - 2) : c2 - 14), Y3 = Math.round(stacked ? y1 - 74 : y1 - 128 * k), fallH = Math.round(stacked ? 44 : 74 * k);
  island(h, hc, 48, w3, d3, 47, 'grey'); vine(h, hc - (w3 * .42 | 0), 54, 18, VINE, 2); vine(h, hc + (w3 * .44 | 0), 54, 12, VINE, 4); trunk(h, hc + w3 * .2 | 0, 49, 5, 16); foliage(h, [[-9, 30, 9], [9, 29, 9], [0, 27, 10], [-3, 18, 9], [4, 14, 7]].map(([a, b, r]) => [hc + w3 * .2 + a, b, r]), LEAF.pink, 6, { cell: 3, ragged: .3 }); R(h, hc - w3 * .3, 45, 5, 3, '#8f8b9f'); R(h, hc - w3 * .3, 45, 5, 1, '#c5c1d6');
  const wf3 = waterfall(9, fallH, 7, .6), wf1 = waterfall(8, 16, 4, .1), mini = waterfall(6, Math.round(d1 * .7), 9, .7);

  /* distance */
  const sil = '#7443c4', far = (stacked ? [[farIsle(58, 30, 14, 'violet', sil, .72, LEAF.lilac), -14, H - 100, 4], [farIsle(46, 24, 16, 'violet', sil, .76, LEAF.lilac), W - 62, H - 78, 5]] : [[farIsle(84, 42, 14, 'violet', sil, .72, LEAF.pink), W - 118, H - 126, 6], [farIsle(50, 26, 16, 'violet', sil, .8, LEAF.lilac), W * .56, 16, 3], [farIsle(44, 24, 19, 'violet', sil, .8, LEAF.lilac), W * .6, H - 98, 4]]);
  const cl = [[170, 23, .5, .5, 1.6, 0, .1], [120, 25, .5, .45, 2.2, 16, .55], [100, 27, .55, .4, 1.2, null, .3], [150, 29, .2, .85, 3.6, 0, .82], [110, 31, .15, .9, 4.4, 4, .28]].map(([w, s, a, o, v, up, p]) => { const c = fadeCloud(stacked ? w * .8 : w, s, '#7a4ac8', a); return [c, o, v, up === null ? 6 : H - c.height - up, p]; });
  const veil = (gg, i, t, m) => { const [c, o, v, y, p] = cl[i], span = W + c.width; gg.globalAlpha = o; gg.drawImage(c, Math.round((p * span + t * v) % span - c.width - m.x * v * 3), Math.round(y)); gg.globalAlpha = 1; };
  const birds = Array.from({ length: 4 }, (_, i) => [i * 13 + hash(i, 80) * 6, hash(i, 81) * 14 + i * 3, i * 1.7]);
  const mx = gx - 13, cobY = y1 - 15, top = stacked ? A.y : 12;

  return {
    base: mk(W, H),
    draw(g, t, m) {
      if (!stacked) veil(g, 2, t, m); far.forEach(([c, x, y, d], i) => { g.globalAlpha = .8; g.drawImage(c, Math.round(x - m.x * d), Math.round(y + Math.sin(t * .3 + i * 2) * 1.6)); g.globalAlpha = 1; }); veil(g, 0, t, m); veil(g, 1, t, m);
      const bx0 = (t * 7 + W * .45) % (W + 120) - 60; for (const [a, b, p] of birds) { const f = Math.sin(t * 5 + p), x = Math.round(bx0 - a), y = Math.round(top + (stacked ? 6 : 24) + b + Math.sin(t * .7 + p) * 3), u = f > .3 ? -2 : f > -.4 ? 0 : 2; R(g, x, y, 2, 1, '#f3e8ff'); R(g, x - 2, y + (u >> 1), 2, 1, '#e2d0ff'); R(g, x + 2, y + (u >> 1), 2, 1, '#e2d0ff'); R(g, x - 4, y + u, 2, 1, '#c7aef2'); R(g, x + 4, y + u, 2, 1, '#c7aef2'); }

      g.save(); g.translate(Math.round(-m.x * 5), Math.round(Math.sin(t * .5 + 2) * 2.4 - m.y * 3)); g.drawImage(HI, X3 - hc, Y3 - 48); wf3(g, X3 - Math.round(w3 * .24), Y3 + 1, t); R(g, X3 - Math.round(w3 * .24) - 1, Y3, 11, 1, '#eef8ff'); mist(g, X3 - Math.round(w3 * .24) + 4, Y3 + fallH, 26, t, 11); g.restore();

      g.save(); g.translate(Math.round(-m.x * 8), Math.round(Math.sin(t * .55) * 1.8 - m.y * 4));
      g.drawImage(L, 0, 0); mini(g, x0 + Math.round(w1 * .07), y1 + 1, t); R(g, x0 + Math.round(w1 * .07) - 1, y1, 8, 1, '#eef8ff');
      // generator
      const P = 1.15, hits = Math.floor(t / P), ph = (t % P) / P, stage = hits % 4, X = gx, lx = X + 16, lyy = y1 - 15;
      wf1(g, X + 4, y1 - 31, t); for (let i = 0; i < 16; i++) { const v = vnoise(i / 3, t * .7, 3), hh = 2 + (v * 3 | 0); R(g, lx + i, lyy + hh, 1, 16 - hh, v > .62 ? '#ffb03a' : '#f4661a'); R(g, lx + i, lyy + hh, 1, 1, '#ffe07a'); const w = vnoise(i / 2.4, t * .9 + 9, 5); if (w > .5) R(g, lx + i, lyy + 7 + w * 7, 1, 2, '#ffc94f'); }
      const fresh = stage === 3 && ph > .5; if (!fresh) { put(g, 'cobble', X, cobY, 0); g.fillStyle = 'rgba(16,8,34,.85)'; for (let i = 0; i < stage * 9; i++) { const a = i % 5 * 1.256 + .5, r = 1 + (i / 5 | 0) * 1.4; g.fillRect(Math.round(X + 8 + Math.cos(a + r * .12) * r), Math.round(cobY + 8 + Math.sin(a + r * .12) * r), 1, 1); } }
      else { R(g, X, cobY, 16, 16, '#241838'); R(g, X, cobY + 12, 16, 4, '#3f8cf0'); const p = (ph - .5) * 2, yy = cobY + 7 - Math.sin(p * Math.PI) * 5; g.save(); g.translate(X + 4 - p * 9, yy); g.scale(.5, .5); tile(g, 'cobble', 0, 0); g.restore(); }
      for (let i = 0; i < 5; i++) { const p = (t * .35 + i / 5) % 1; g.globalAlpha = .4 * Math.sin(p * Math.PI); R(g, X + 12 + (hash(i, 9) - .5) * 14, cobY - p * 26, 3 + (i & 1), 3, '#efe6ff'); } g.globalAlpha = 1;
      const swing = ph < .3 ? 1 - ph / .3 * .98 : ph < .5 ? .02 + ((ph - .3) / .2) ** 2 * .98 : 1; person(g, mx - 1, y1 + 1, PAL.a, { dir: 1, tool: 'pick', metal: '#5ef2ea', swing: t === 0 ? .45 : swing, t });
      if (ph > .48 && ph < .85) { const p = (ph - .48) / .37; for (let i = 0; i < 6; i++) R(g, X + 1 - p * (4 + hash(i, hits % 50) * 11), cobY + 6 - p * (12 + hash(i, 33) * 8) + p * p * 22, i % 2 ? 1 : 2, i % 2 ? 1 : 2, i % 3 ? '#9995aa' : '#625e75'); if (p < .3) spark(g, X + 1, cobY + 5, 3, 1, '#fff3bf'); }
      glow(g, lx + 8, lyy + 8, 30, '#ff7a1f', .55 + Math.sin(t * 5) * .04 + Math.sin(t * 8.3) * .03);
      // farm
      for (const [x, hh, p] of stalks) { const s = Math.sin(t * 1.3 + x * .09 + p) * 1.4; R(g, x, y2 - 1 - hh * .5, 1, Math.ceil(hh * .5), '#b79a35'); R(g, x + s * .5, y2 - 1 - hh, 1, Math.ceil(hh * .5) + 1, '#d9b445'); R(g, x - 1 + s, y2 - 3 - hh, 2, 5, '#ffd862'); R(g, x + s, y2 - 3 - hh, 1, 2, '#fff0a8'); }
      R(g, wx, y2, 14, 1, '#d3ebff'); for (let i = 0; i < 4; i++) R(g, wx + (i * 4 + t * 7) % 12, y2 + 2 + (i & 1) * 2, 3, 1, '#8fc4ff'); const ip = (t * .3 + .4) % 1; R(g, wx + ip * 12, y2 - 2 + Math.sin(t * 4) * .6, 3, 3, '#ffd862'); R(g, wx + ip * 12, y2 - 2 + Math.sin(t * 4) * .6, 2, 1, '#fff3bf');
      for (const [x, y] of lamps) glow(g, x, y, 22, '#ffb347', .5 + Math.sin(t * 7 + x) * .03);
      for (let i = 0; i < 6; i++) { const p = (t * .06 + hash(i, 93)) % 1; g.globalAlpha = Math.sin(p * Math.PI); R(g, tx + (hash(i, 94) - .5) * 60 * tw + Math.sin(t * .9 + i) * 7 + p * 12, y1 - 44 * tw + p * 84, 2, 1, i % 2 ? '#9bd86c' : '#6cb856'); } g.globalAlpha = 1;
      g.restore(); veil(g, 3, t, m); veil(g, 4, t, m);
    },
  };
}
