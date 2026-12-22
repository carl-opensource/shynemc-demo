import { mk, vnoise, hash, rng, glow, lantern, person, animal, PAL } from '../kit.js';
import { R, clamp, fine, rock, shine, copy, gem, gems, AMY } from './join.js';
const px3 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export default function help({ W, H, N }) {
  const wide = W > 500, r = rng(19), pool = H - (wide ? 76 : 80), cx = W / 2, cy = wide ? H * .47 : H * .5, rx = wide ? W / 2 - 38 : W / 2 + 4, ry = cy - (wide ? 30 : 13), P = wide ? 2.5 : 5;
  const E = (x, y) => (Math.abs((x - cx) / rx) ** P + Math.abs((y - cy) / ry) ** P) ** (1 / P);
  // concentric shells, outside to inside
  const D = new Float32Array(W * H), k = Math.min(rx, ry), sc = wide ? 1 : .62;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) D[i] = 0;
  const step = 4, gw = Math.ceil(W / step) + 2, gh = Math.ceil(H / step) + 2, F = new Float32Array(gw * gh); for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) F[x + y * gw] = (E(x * step, y * step) - 1) * k + (vnoise(x / 9, y / 9, 6) - .5) * 16 * sc + (vnoise(x / 3.4, y / 3.4, 7) - .5) * 7 * sc;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const a = x / step | 0, b = y / step | 0, u = x / step - a, v = y / step - b, q = a + b * gw; D[i] = (F[q] * (1 - u) + F[q + 1] * u) * (1 - v) + (F[q + gw] * (1 - u) + F[q + gw + 1] * u) * v + fine(x, y) * 2.2; }
  const D1 = D.map(d => d - 27 * sc), stone = rock(W, H, D1, () => 'vStone', { deep: .62, reach: 60, rim: .5 });
  const c = mk(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), bands = [[-2, '#6a2bd0'], [1, '#8d4df0'], [3, '#4a189e'], [6, '#5d2abb'], [8, '#381081'], [11, '#a98ad8'], [12.5, '#5b3a96'], [16, '#8f7bb8'], [18, '#d9cdee'], [23, '#c2b2dd'], [25, '#efe6fb'], [40, '#6d5c92']].map(([d, h]) => [d * sc, px3(h)]);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const d = D[i]; let q, m = 1;
    if (d < -2 * sc) { // druse fading to a calm dark heart
      const n = Math.exp(d / (wide ? 24 : 15)), a = (x + y * .6) / 7 | 0, b = (y - x * .45) / 6 | 0, z = hash(a, b, 2); q = [20 + n * (50 + z * 60), 8 + n * (14 + z * 34), 48 + n * (92 + z * 96)];
    } else { q = bands[bands.length - 1][1]; for (const [l, col] of bands) if (d < l) { q = col; break; } m = .9 + fine(x >> 1, y) * .5; }
    im.data[i * 4] = q[0] * m; im.data[i * 4 + 1] = q[1] * m; im.data[i * 4 + 2] = q[2] * m; im.data[i * 4 + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  // light gathers around the wall, never behind the text
  if (wide) [[W * .1, H * .5], [W * .9, H * .45], [W * .14, H * .76], [W * .86, H * .76]].forEach(([x, y]) => glow(g, x, y, 100, '#8b3dff', .38));
  // crystals: walk the wall and aim inwards, stopping short of the text
  const pad = wide ? 11 : 5, inN = (x, y, e) => x > N.x - pad - e && x < N.x + N.w + pad + e && y > N.y - pad - e && y < N.y + N.h + pad + e;
  const fit = (x, y, a, l, w) => { for (let s = 0; s < l + 3; s += 3) if (inN(x + Math.sin(a) * s, y - Math.cos(a) * s, w / 2)) return s - 4; return l; };
  const tips = [];
  const grow = (n, lo, hi, thick, dim, inset, jit, mark) => { for (let i = 0; i < n; i++) {
    const th = (i + r() * .8) / n * 6.283, ux = Math.cos(th), uy = Math.sin(th), e = (Math.abs(ux / rx) ** P + Math.abs(uy / ry) ** P) ** (-1 / P), l0 = e + inset * sc, x = cx + ux * l0, y = cy + uy * l0; if (y > pool + 10 || x < -12 || x > W + 12) continue;
    const tx = cx + (x - cx) * .3, ty = cy + (y - cy) * .15, a = Math.atan2(tx - x, -(ty - y)) + (r() - .5) * jit, big = r() ** 1.7, w = (thick * (.55 + big * .8)) * (wide ? 1 : .8), l = fit(x, y, a, (lo + big * (hi - lo)) * (Math.abs(ux) > .75 && wide ? 1 : .72), w); if (l < w * .8 || l < 7) continue;
    gem(g, x, y, l, Math.min(w, l * .4), a, AMY, dim + r() * .8, i + n); if (mark && l > 20) tips.push([x + Math.sin(a) * l * .8, y - Math.cos(a) * l * .8]);
  } };
  grow(wide ? 64 : 60, 26, 96, 13, 2.6, 2, .7); if (wide) glow(g, W * .1, H * .55, 90, '#a45cff', .22), glow(g, W * .9, H * .55, 90, '#a45cff', .22);
  grow(wide ? 42 : 40, 34, 128, 21, 1, 5, .5, 1); grow(wide ? 90 : 76, 9, 34, 9, .1, 5, 1, 1);
  g.drawImage(stone, 0, 0);
  // far bank: a dim row of crystals standing in the water
  for (let i = 0, n = W / 13 | 0; i < n; i++) { const x = (i + r()) / n * W, a = (x - cx) / W * -.5 + (r() - .5) * .5, l = fit(x, pool + 3, a, 14 + r() * r() * 44, 8); if (l > 9) gem(g, x, pool + 3, l, Math.min(5 + r() * 8, l * .45), a, AMY, 1.6 + r(), i + 300); }
  for (let x = 0; x < W; x++) { const h = 3 + vnoise(x / 7, 2, 9) * 7 | 0; R(g, x, pool - h, 1, h, '#2c1a5c'); R(g, x, pool - h, 1, 1, '#6d4bb8'); R(g, x, pool - 1, 1, 1, '#120838'); }
  // still pool: mirror of the picture above
  const ph = H - pool, ref = mk(W, ph), f = ref.getContext('2d'); f.save(); f.translate(0, ph); f.scale(1, -1); f.drawImage(c, 0, pool - ph * 1.7, W, ph * 1.7, 0, 0, W, ph); f.restore(); const lg = f.createLinearGradient(0, 0, 0, ph); lg.addColorStop(0, 'rgba(38,16,104,.3)'); lg.addColorStop(1, 'rgba(14,5,44,.86)'); f.fillStyle = lg; f.fillRect(0, 0, W, ph);
  g.drawImage(ref, 0, pool);
  // bedrock shores
  const sl = wide ? W * .33 : W * .56, sr = wide ? W * .74 : W * .83, edge = Array.from({ length: ph }, (_, j) => [sl + j * .5 + (vnoise(j / 6, 1, 4) - .5) * 9, sr - j * .7 + (vnoise(j / 6, 2, 4) - .5) * 9]);
  const topL = x => pool - 4 - vnoise(x / 26, 3, 4) * 3 - Math.max(0, 60 - x) * .3, topR = x => pool - 2 - vnoise(x / 20, 6, 4) * 6 - Math.max(0, x - W + 70) * .3;
  // shore crystals stand behind the ground line
  gems(g, wide ? 58 : 22, pool + 2, wide ? 1.35 : 1.1, 61, .14); gems(g, W - (wide ? 66 : 20), pool + 2, wide ? 1.5 : 1.15, 62, -.16); if (wide) { gems(g, 118, pool + 5, .7, 63, -.1); gems(g, W - 128, pool + 5, .85, 64, .1); }
  const Ds = new Float32Array(W * H).fill(-9); for (let y = pool - 40 | 0; y < H; y++) for (let x = 0; x < W; x++) { const j = clamp(y - pool, 0, ph - 1) | 0, d = Math.max(Math.min(y - topL(x), edge[j][0] - x), Math.min(y - topR(x), x - edge[j][1])); Ds[x + y * W] = d + fine(x, y) * 3; }
  g.drawImage(rock(W, H, Ds, () => 'vStone', { tint: [.95, .85, 1.05], deep: .55, reach: 40 }), 0, 0);
  for (let i = 0; i < 22; i++) { const x = (i % 2 ? r() * sl : sr + r() * (W - sr)) | 0; gem(g, x, (i % 2 ? topL(x) : topR(x)) + 3, 5 + r() * 9, 3 + r() * 2, (r() - .5) * 1, AMY, r() * 1.5, i); }
  // someone resting on the bank, feet over the water
  const fx = sl - 5 | 0, fy = topL(fx) + 1 | 0, one = mk(44, 44), o = one.getContext('2d'); person(o, 20, 36, PAL.c); const seat = () => { g.drawImage(one, 0, 0, 44, 26, fx - 20, fy - 24, 44, 26); R(g, fx - 4, fy - 1, 12, 4, PAL.c.legs); R(g, fx - 4, fy - 1, 12, 1, '#5470a8'); R(g, fx + 5, fy + 2, 4, 7, PAL.c.legs); R(g, fx + 5, fy + 8, 6, 3, PAL.c.boots); R(g, fx + 1, fy + 2, 3, 6, '#28395e'); R(g, fx + 1, fy + 7, 5, 3, '#432a22'); };
  const ax = fx - (wide ? 40 : 34), lx = fx - 17; animal(g, ax, topL(ax) + 1, 'sheep', { dir: 1, head: .15 }); seat(); lantern(g, lx, topL(lx) - 13 | 0, 0);
  const lit = copy(c), ly = topL(lx) - 7;
  const side = wide ? [[W * .08, H * .5, 230, [.75, .55, .8]], [W * .92, H * .5, 230, [.75, .55, .8]], [W * .5, 12, 200, [.35, .25, .4]], [W * .16, H * .16, 150, [.4, .28, .5]], [W * .84, H * .16, 150, [.4, .28, .5]], [W * .82, pool, 150, [.4, .26, .5]], [W * .5, pool, 190, [.42, .3, .5]]] : [[W * .5, 6, 190, [.6, .45, .65]], [W * .5, pool - 30, 170, [.55, .4, .65]]];
  shine(g, W, H, D1.map((d, i) => Math.max(d, i > pool * W ? -1 : d)), [...side, [lx, ly, 86, [.9, .62, .3]]], [.36, .29, .52]);
  const pick = tips.filter(([x, y]) => y < pool - 6 && x > 4 && x < W - 4 && (wide || y < pool - 60)).filter((_, i, a) => i % Math.max(1, a.length / 20 | 0) === 0), wet = mk(W, ph); wet.getContext('2d').drawImage(c, 0, pool, W, ph, 0, 0, W, ph);
  const draw = (g, t) => {
    // ripples slide whole rows of the mirror
    for (let j = 1; j < ph; j++) { const o = Math.round(Math.sin(j * .55 - t * 1.1) * (.4 + j * .03)), a = Math.ceil(edge[j][0]) + 5, b = Math.floor(edge[j][1]) - 5; if (o && b > a) g.drawImage(wet, a + 3, j, b - a - 6, 1, a + 3 + o, pool + j, b - a - 6, 1); }
    for (let i = 0; i < 9; i++) { const j = 3 + i * (ph - 8) / 9 | 0, a = edge[j][0] + 12, w = edge[j][1] - 12 - a, x = a + ((hash(i, 3) + t * .008) % 1) * w; g.globalAlpha = .16 + Math.sin(t * .7 + i * 2) * .1; R(g, x, pool + j, Math.min(8 + i * 2, edge[j][1] - 8 - x), 1, '#cda6ff'); } g.globalAlpha = 1;
    pick.forEach(([x, y], i) => { const v = Math.sin(t * .8 + i * 2.4); if (v < .35) return; const a = (v - .35) / .65; g.globalAlpha = a; x = Math.round(x); y = Math.round(y); R(g, x, y - 3, 1, 7, '#e9d6ff'); R(g, x - 3, y, 7, 1, '#e9d6ff'); R(g, x - 1, y - 1, 3, 3, '#ffffff'); g.globalAlpha = 1; glow(g, x, y, 11, '#c99cff', a * .5); });
    if (wide) { const b = .16 + Math.sin(t * .6) * .04; glow(g, W * .09, H * .52, 110, '#8b3dff', b); glow(g, W * .91, H * .52, 110, '#8b3dff', b); }
    glow(g, lx, ly, 36, '#ffb63d', .5 + Math.sin(t * 6.3) * .03 + Math.sin(t * 2.3) * .04);
  };
  return { base: c, lit, draw };
}
