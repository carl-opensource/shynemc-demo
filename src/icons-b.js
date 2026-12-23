// Extra selectable icons, set B. K holds the drawing helpers of icons.js.
export default K => {
  const { put, r, pick3, spin, px, star, twinkle, q, GOLD, AM, WOOD, TAU, N } = K;
  const RED = ['#5c0a1c', '#98142a', '#d02a3c', '#f04f56', '#ff8a86', '#ffd0c8'], IRON = ['#2b2c40', '#474a64', '#6b7090', '#959bb8', '#c6cbe0', '#f4f6ff'], SKY = ['#143a8c', '#1f5fc4', '#3a8bee', '#6fb6ff', '#b4dcff', '#f0faff'];
  const each = fn => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = fn(x + .5, y + .5); if (c) r(x, y, 1, 1, c); } };
  const disc = (cx, cy, R, P, k = 0) => each((x, y) => { const X = (x - cx) / R, Y = (y - cy) / R, d = Math.hypot(X, Y); return d > 1 ? null : pick3(.66 - X * .24 - Y * .34 - d ** 4 * .16 + k, P); });
  const flame = (g, x, y, t) => { const k = t === null ? 0 : Math.round(Math.sin(t * 13)), h = t === null ? 0 : Math.sin(t * 19) > 0 ? 1 : 0; px(g, x - 2, y - 3, 4, 4, '#f4661a'); px(g, x - 1 + k * .5, y - 5 - h, 2, 3, '#f4661a'); px(g, x - 1, y - 3, 2, 4, '#ffc93c'); px(g, x - 1, y - 1, 2, 2, '#fffbe0'); };
  // Pixel letters used on signs.
  const glyph = (g, x, y, list, c) => list.forEach(([a, b, w, h]) => px(g, x + a, y + b, w, h, c));

  return {
    tnt(g, t) {
      const b = t === null ? 0 : Math.max(0, Math.sin(t * 6)) > .75 ? 1 : 0;
      put(g, () => {
        r(4, 10, 24, 20, RED[2]);
        for (let i = 0; i < 4; i++) { const x = 4 + i * 6; r(x, 10, 6, 20, RED[2]); r(x, 10, 1, 20, RED[4]); r(x + 1, 10, 2, 20, RED[3]); r(x + 5, 10, 1, 20, RED[0]); r(x + 4, 10, 1, 20, RED[1]); r(x + 1, 8, 4, 2, '#e8c79a'); r(x + 1, 8, 4, 1, '#fff0cf'); r(x + 4, 8, 1, 2, '#a97d50'); }
        r(4, 28, 24, 2, RED[0]); r(3, 15, 26, 10, '#e9e2f4'); r(3, 15, 26, 1, '#ffffff'); r(3, 24, 26, 1, '#a99dc4'); r(28, 15, 1, 10, '#a99dc4');
        for (const x of [6, 21]) { r(x, 17, 6, 2, '#2a1450'); r(x + 2, 17, 2, 6, '#2a1450'); }
        r(13, 17, 2, 6, '#2a1450'); r(18, 17, 2, 6, '#2a1450'); r(15, 18, 1, 2, '#2a1450'); r(16, 19, 1, 2, '#2a1450'); r(17, 20, 1, 2, '#2a1450');
        r(15, 5, 2, 4, '#7d6a58'); r(16, 3, 2, 3, '#a08c74'); r(18, 2, 2, 2, '#c4ad8e'); if (b) { q.globalCompositeOperation = 'source-atop'; r(0, 0, N, N, 'rgba(255,255,255,.55)'); q.globalCompositeOperation = 'source-over'; }
      });
      star(g, 21, 3, t === null ? 3 : 2 + (Math.sin(t * 22) > 0 ? 1 : 0), '#ffc93c');
      if (t !== null) for (let i = 0; i < 5; i++) { const p = (t * 1.8 + i / 5) % 1, a = i * 2.3 + Math.floor(t * 1.8 + i / 5); px(g, 21 + Math.cos(a) * p * 9, 3 + Math.sin(a) * p * 5 + p * p * 6, 1, 1, p < .5 ? '#ffe88a' : '#f4661a', 1 - p * .7); }
    },
    redstone(g, t) {
      const f = t === null ? 1 : .75 + Math.sin(t * 7) * .25;
      for (const [R, o] of [[10, .16], [7.5, .2], [5.5, .3]]) for (let y = -10; y <= 10; y++) { const w = Math.floor(Math.sqrt(Math.max(0, R * R - y * y))); if (w) px(g, 16 - w, 10 + y, w * 2, 1, '#ff2a3c', o * f); }
      put(g, () => {
        spin(16, 29, 0, (u, v) => u > 0 && u < 16 && Math.abs(v) < 3 ? WOOD[v < -2 ? 4 : v < -.5 ? 3 : v < 1.4 ? (Math.floor(u / 3) % 2 ? 2 : 1) : 0] : null);
        r(13, 7, 6, 7, RED[3]); r(13, 7, 6, 1, RED[5]); r(13, 7, 1, 7, RED[4]); r(18, 8, 1, 6, RED[2]); r(13, 13, 6, 1, RED[1]); r(14, 8, 4, 4, f > .7 ? RED[5] : RED[4]); r(14, 8, 2, 2, '#ffffff');
        [[3, 26, 3], [7, 28, 4], [21, 28, 4], [26, 25, 3], [24, 29, 3], [5, 29, 2]].forEach(([x, y, w], i) => { r(x, y, w, 2, RED[i % 2 ? 2 : 3]); r(x, y, 1, 1, RED[4]); });
      });
      for (let i = 0; i < 5; i++) { const p = t === null ? [.2, .5, .75, .35, .6][i] : (t * .7 + i / 5) % 1; px(g, 6 + i * 5 + Math.sin(p * 6 + i) * 2, 22 - p * 20, p < .5 ? 2 : 1, p < .5 ? 2 : 1, p < .5 ? RED[3] : RED[4], 1 - p * .6); }
    },
    anvil(g, t) {
      const c = t === null ? .5 : t % .9 / .9, k = t === null ? .55 : c < .55 ? Math.sin(c / .55 * Math.PI / 2) : Math.max(0, 1 - (c - .55) / .12), hit = t !== null && c > .67 && c < .95;
      put(g, () => {
        r(5, 16, 23, 5, IRON[3]); r(5, 16, 23, 1, IRON[5]); r(5, 17, 23, 1, IRON[4]); r(5, 20, 23, 1, IRON[1]); r(2, 17, 4, 2, IRON[3]); r(1, 17, 3, 1, IRON[4]); r(3, 19, 3, 1, IRON[1]); r(25, 16, 3, 5, IRON[2]);
        r(11, 21, 11, 5, IRON[2]); r(11, 21, 2, 5, IRON[3]); r(20, 21, 2, 5, IRON[0]); r(12, 21, 9, 1, IRON[0]); r(7, 26, 19, 4, IRON[2]); r(7, 26, 19, 1, IRON[4]); r(9, 25, 15, 1, IRON[3]); r(7, 29, 19, 1, IRON[0]); r(24, 27, 2, 2, IRON[1]);
        r(7, 14, 9, 2, hit || t === null ? '#ff9a26' : '#e0641c'); r(7, 14, 9, 1, '#ffe88a');
      });
      put(g, () => spin(27, 13, -Math.PI / 2 + k * .95, (u, v) => u > -2 && u < 12 && Math.abs(v) < 1.3 ? WOOD[v < 0 ? 4 : 2] : u >= 12 && u < 18 && v > -4.8 && v < 3.4 ? IRON[u < 13 ? 4 : v < -3.6 ? 5 : v > 2.2 ? 0 : u > 16.5 ? 1 : 2] : null));
      if (hit) { const p = (c - .67) / .28; for (let i = 0; i < 9; i++) { const a = -Math.PI * (i + .5) / 9; px(g, 11 + Math.cos(a) * (3 + p * 12), 14 + Math.sin(a) * (2 + p * 10) + p * p * 7, 1, 1, i % 2 ? '#ffe88a' : '#ff9a26', 1 - p * .6); } if (p < .35) star(g, 11, 13, 3, '#ffe88a'); }
      else if (t === null) star(g, 5, 11, 2, '#ffe88a');
    },
    gift(g, t) {
      const c = t === null ? 0 : t % 2, up = t === null ? 0 : c < .5 ? 0 : c < 1.6 ? 6 : 0, sh = t !== null && c < .5 ? Math.round(Math.sin(t * 34)) : 0;
      if (up) { px(g, 9, 7, 14, 9, '#ffe88a', .35); px(g, 12, 3, 8, 12, '#fffbe0', .4); }
      put(g, () => { r(5, 15, 22, 15, AM[2]); r(5, 15, 1, 15, AM[4]); r(6, 15, 3, 15, AM[3]); r(25, 15, 2, 15, AM[0]); r(5, 28, 22, 2, AM[1]); r(5, 15, 22, 2, AM[0]); r(13, 15, 6, 15, GOLD[2]); r(13, 15, 2, 15, GOLD[4]); r(18, 15, 1, 15, GOLD[0]); }, sh);
      put(g, () => {
        r(3, 10, 26, 6, AM[3]); r(3, 10, 26, 1, AM[5]); r(3, 10, 1, 6, AM[4]); r(3, 15, 26, 1, AM[1]); r(27, 11, 2, 5, AM[1]); r(13, 10, 6, 6, GOLD[3]); r(13, 10, 2, 6, GOLD[5]); r(18, 10, 1, 6, GOLD[1]);
        for (const s of [-1, 1]) { const X = (a, w) => s < 0 ? 16 - a - w : 16 + a; r(X(1, 6), 8, 6, 2, GOLD[s < 0 ? 3 : 2]); r(X(2, 7), 4, 7, 4, GOLD[s < 0 ? 4 : 3]); r(X(3, 5), 3, 5, 1, GOLD[5]); r(X(4, 3), 5, 3, 2, GOLD[0]); r(X(8, 1), 5, 1, 2, GOLD[1]); }
        r(14, 6, 4, 4, GOLD[3]); r(14, 6, 2, 1, GOLD[5]); r(17, 7, 1, 3, GOLD[1]);
      }, sh, -up);
      if (up) for (let i = 0; i < 7; i++) { const p = Math.min(1, (c - .5) / 1.1), a = -.4 - i * .39; px(g, 16 + Math.cos(a) * p * 15, 14 + Math.sin(a) * p * 14 + p * p * 5, 2, 2, ['#ffc93c', '#5ef2ea', '#ff5c92'][i % 3], 1 - p * .7); } else if (t === null) star(g, 27, 6, 2, '#ffe88a');
    },
    cake(g, t) {
      put(g, () => {
        r(3, 27, 26, 3, '#b9a8d2'); r(3, 27, 26, 1, '#ffffff'); r(5, 30, 22, 1, '#7a6a98');
        r(5, 14, 22, 13, '#b86a34'); r(5, 14, 2, 13, '#dc9150'); r(25, 14, 2, 13, '#7a3f1e'); r(5, 20, 22, 2, '#ff8fb6'); r(5, 20, 22, 1, '#ffc4d8'); [[9, 18], [16, 24], [21, 17], [12, 25], [22, 24]].forEach(([x, y]) => r(x, y, 1, 1, '#8a4a24'));
        r(4, 11, 24, 5, '#fff4fa'); r(4, 11, 24, 1, '#ffffff'); r(26, 12, 2, 4, '#d9c3e4');
        [[4, 3], [7, 1], [9, 4], [13, 2], [16, 5], [19, 2], [22, 4], [26, 2]].forEach(([x, h]) => { r(x, 16, 2, h, '#fff4fa'); r(x + 1, 16 + h - 1, 1, 1, '#d9c3e4'); });
        for (const x of [7, 21]) { r(x, 8, 4, 4, '#e8384f'); r(x, 8, 2, 1, '#ffb0ba'); r(x + 3, 9, 1, 3, '#98142a'); r(x + 2, 7, 1, 1, '#48964a'); }
        r(14, 6, 4, 6, '#5ef2ea'); r(14, 6, 1, 6, '#d9fffa'); r(17, 6, 1, 6, '#1590a0'); r(14, 8, 4, 1, '#ffffff'); r(14, 10, 4, 1, '#ffffff');
      });
      flame(g, 16, 4, t); if (t !== null) { star(g, 6, 5, twinkle(t, 0), '#ffe88a'); star(g, 27, 5, twinkle(t, .7), '#ffe88a'); }
    },
    warning(g, t) {
      const on = t === null || Math.sin(t * 7) > -.3, k = t === null ? 0 : Math.round(Math.sin(t * 7));
      put(g, () => {
        for (let j = 0; j < 26; j++) { const w = 3 + j; r(16 - w / 2, 3 + j, w, 1, GOLD[j < 3 ? 5 : 3]); r(16 - w / 2, 3 + j, 2, 1, GOLD[5]); r(16 + w / 2 - 2, 3 + j, 2, 1, GOLD[1]); }
        r(2, 26, 28, 3, GOLD[2]); r(2, 26, 1, 2, GOLD[5]); r(2, 28, 28, 1, GOLD[0]);
        for (let j = 0; j < 17; j++) { const w = 2 + j; r(16 - w / 2, 8 + j, w, 1, on ? '#ffe88a' : GOLD[2]); }
        r(14, 11, 4, 9, '#2a1450'); r(13, 11, 6, 5, '#2a1450'); r(14, 21, 4, 3, '#2a1450');
      }, 0, Math.min(0, k));
      if (t !== null && on) for (const s of [-1, 1]) { px(g, 16 + s * 11 - 1, 7, 2, 2, GOLD[4]); px(g, 16 + s * 13 - 1, 11, 2, 2, GOLD[3]); }
    },
    question(g, t) {
      const b = t === null ? 0 : Math.round(-Math.abs(Math.sin(t * 4)) * 4), sh = t === null ? 0 : b;
      px(g, 8 - sh / 2, 30, 16 + sh, 1, '#12062e', .55);
      put(g, () => {
        r(4, 4, 24, 24, GOLD[2]); r(4, 4, 24, 2, GOLD[4]); r(4, 4, 2, 24, GOLD[4]); r(4, 4, 24, 1, GOLD[5]); r(26, 5, 2, 23, GOLD[1]); r(4, 26, 24, 2, GOLD[0]); [[7, 7], [23, 7], [7, 23], [23, 23]].forEach(([x, y]) => { r(x, y, 2, 2, GOLD[0]); r(x, y, 1, 1, GOLD[5]); });
        const G = [[11, 9, 10, 3], [10, 10, 4, 4], [18, 10, 4, 6], [15, 14, 5, 3], [14, 16, 4, 3], [14, 21, 4, 3]]; G.forEach(([x, y, w, h]) => r(x + 1, y + 1, w, h, GOLD[0])); G.forEach(([x, y, w, h]) => r(x, y, w, h, '#ffffff'));
      }, 0, b);
      star(g, 27, 4 + b, t === null ? 2 : twinkle(t, 0), '#fffbe0'); if (t !== null && b < -2) { px(g, 3, 29, 2, 1, GOLD[4]); px(g, 27, 29, 2, 1, GOLD[4]); }
    },
    bell(g, t) {
      const a = t === null ? 0 : Math.sin(t * 9) * .3, sn = Math.sin(a);
      put(g, () => spin(16, 5, Math.PI + a, (u, v) => {
        const m = Math.abs(v); if (u > -3 && u < 1) return Math.hypot(u + .5, v) < 3 && Math.hypot(u + .5, v) > 1.2 ? GOLD[v > 0 ? 4 : 2] : null;
        const w = u < 6 ? 4 + Math.sqrt(Math.max(0, u)) * 1.7 : u < 15 ? 8.2 + (u - 6) * .12 : u < 21 ? 9.3 + (u - 15) * .55 : 0; if (u >= 1 && u < 21 && m < w) { if (u > 19) return GOLD[v > 4 ? 4 : v > -6 ? 1 : 0]; if (u > 17.6) return GOLD[v > 0 ? 5 : 3]; if (u > 5 && u < 6.4) return GOLD[1]; const k = v / w; return GOLD[k > .62 ? 3 : k > .3 ? 5 : k > -.05 ? 4 : k > -.45 ? 3 : k > -.75 ? 2 : 1]; }
        return u >= 21 && u < 24.5 && Math.abs(v + sn * 9) < 2.6 ? GOLD[v > 0 ? 2 : 0] : null;
      }));
      if (t === null) star(g, 25, 6, 2, '#fffbe0'); else for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const p = (t * 1.6 + i / 2) % 1, x = 16 + s * (10 + p * 5); px(g, x, 9 - p * 2, 1, 7 + p * 4, GOLD[4], 1 - p); px(g, x - s, 8 - p * 2, 1, 1, GOLD[4], 1 - p); }
    },
    megaphone(g, t) {
      const k = t === null ? 0 : Math.max(0, Math.sin(t * 10)) * .08;
      put(g, () => {
        spin(12, 22, .35 + Math.PI, (u, v) => u > -1 && u < 9 && Math.abs(v) < 2 ? IRON[v > .5 ? 3 : v > -1 ? 2 : 1] : null);
        spin(6, 19, 1.15 - k, (u, v) => {
          const m = Math.abs(v); if (u > -4 && u < 1) return m < 3 ? IRON[v < -1.5 ? 4 : v < 1 ? 2 : 1] : null; const w = 3.6 + (u - 1) * .4; if (u < 1 || u > 20 || m > w) return null;
          if (u > 17.5) return u > 18.8 ? pick3(.95 - (v / w + 1) * .38, IRON) : '#ffffff'; if (u > 5 && u < 7) return GOLD[v < 0 ? 4 : 2]; const c = v / w; return c < -.62 ? RED[4] : c < -.2 ? RED[3] : c < .4 ? RED[2] : RED[1];
        });
      });
      for (let i = 0; i < 3; i++) { const p = t === null ? i / 3 : (t * 1.3 + i / 3) % 1, a = t === null ? 1 - i * .28 : 1 - p, R = 3 + p * 6; if (t === null && i > 1) continue; for (let j = -4; j <= 4; j++) { const th = -.42 + j * .13; px(g, 22 + Math.cos(th) * R * .95, 11 + Math.sin(th) * R * 1.5, 1, 1, '#ffe88a', a); } }
    },
    mic(g, t) {
      put(g, () => {
        r(15, 23, 3, 5, IRON[2]); r(15, 23, 1, 5, IRON[4]); r(9, 28, 15, 2, IRON[2]); r(9, 28, 15, 1, IRON[4]);
        for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI, x = 16 + Math.cos(a) * 9.5, y = 14 + Math.sin(a) * 9; r(x - 1, y - 1, 2, 2, IRON[i > 20 ? 4 : 2]); } r(5, 12, 2, 3, IRON[4]); r(24, 12, 2, 3, IRON[2]);
        each((x, y) => { const Y = y < 8 ? y - 8 : y > 15 ? y - 15 : 0, X = x - 16; if (Math.hypot(X, Y) > 6) return null; const c = (X + 6) / 12; if (y > 11.9 && y < 14.1) return GOLD[c < .3 ? 5 : c < .65 ? 3 : 1]; const m = (Math.floor(x) + Math.floor(y)) % 2; if (y < 12) return IRON[(c < .3 ? 5 : c < .6 ? 4 : c < .85 ? 3 : 2) - (m ? 1 : 0)]; return AM[c < .25 ? 4 : c < .6 ? 3 : c < .85 ? 2 : 1]; });
        r(12, 4, 2, 3, '#ffffff');
      });
      if (t === null) { px(g, 28, 9, 1, 7, AM[4]); px(g, 3, 9, 1, 7, AM[4]); } else for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const h = 2 + Math.abs(Math.sin(t * 7 + i * 1.4)) * 7; px(g, 16 + s * (12 + i * 2) - (s < 0 ? 0 : 0), 12 - h / 2, 1, h, i ? AM[3] : AM[4]); }
    },
    video(g, t) {
      const c = t === null ? .5 : t % 1.4 / 1.4, o = t === null ? .3 : c < .55 ? .42 * Math.min(1, c / .3) : c < .64 ? .42 * (1 - (c - .55) / .09) : 0, clap = t !== null && c > .63 && c < .8, stripe = (u, v) => Math.floor((u + v + 40) / 4) % 2 ? '#f6f1ff' : '#3a2a5c';
      put(g, () => {
        r(3, 13, 26, 17, '#33244f'); r(3, 13, 1, 17, '#5b4680'); r(28, 13, 1, 17, '#1d1233'); r(3, 29, 26, 1, '#1d1233'); for (let x = 3; x < 29; x++) for (let y = 13; y < 17; y++) r(x, y, 1, 1, stripe(x, y)); r(3, 17, 26, 1, '#1d1233');
        r(13, 19, 2, 9, RED[4]); for (let j = 0; j < 9; j++) { const w = 8 - Math.abs(j - 4) * 2; if (w > 0) r(13, 19 + j, w, 1, RED[j < 4 ? 4 : j < 6 ? 3 : 2]); } r(6, 20, 4, 1, '#8d7ab5'); r(6, 23, 3, 1, '#8d7ab5'); r(23, 26, 4, 1, '#8d7ab5');
        spin(4, 12, Math.PI / 2 - o, (u, v) => u > -1 && u < 25 && v > -3 && v < 1.4 ? v > .5 ? '#1d1233' : stripe(u, -v) : null); r(3, 10, 3, 4, IRON[4]); r(3, 10, 1, 1, '#ffffff');
      });
      if (clap) for (let i = 0; i < 4; i++) px(g, 12 + i * 5, 5 - (i % 2) * 2, 1, 3, '#ffe88a');
    },
    gear(g, t) {
      const a0 = t === null ? .2 : t * 1.3, cog = (cx, cy, R, n, a, P) => put(g, () => each((x, y) => {
        const X = x - cx, Y = y - cy, d = Math.hypot(X, Y), th = Math.atan2(Y, X) - a, tooth = Math.cos(th * n) > -.1, m = tooth ? R : R - 2.7; if (d > m || d < R * .3) return null; const l = (-X * .5 - Y * .8) / R; if (d < R * .42) return P[l > 0 ? 0 : 3]; if (d > R * .58 && d < R * .66) return P[l > .1 ? 1 : 3]; return pick3(.58 + l * .42 + (d > m - 1 && l > 0 ? .15 : 0), P);
      }));
      cog(22.5, 22.5, 8, 6, -a0 * 8 / 6 + .3, GOLD); cog(12, 12, 11, 8, a0, IRON);
      if (t !== null) star(g, 26, 5, twinkle(t, 0), '#f4f6ff'); else star(g, 25, 6, 2, '#f4f6ff');
    },
    lock(g, t) {
      const c = t === null ? 0 : t % 2.2, o = t === null ? 0 : c < .4 ? 0 : c < .6 ? (c - .4) / .2 : c < 1.8 ? 1 : 1 - (c - 1.8) / .4, up = Math.round(o * 4);
      put(g, () => { for (let i = 0; i <= 60; i++) { const a = Math.PI + i / 60 * Math.PI; r(16 + Math.cos(a) * 6.5 - 1.5, 10 + Math.sin(a) * 6.5 - 1.5, 3, 3, IRON[i < 25 ? 4 : i < 42 ? 3 : 2]); } r(8, 10, 3, 9, IRON[3]); r(8, 10, 1, 9, IRON[5]); const l = o > .1 ? 3 : 9; r(21, 10, 3, l, IRON[2]); r(21, 10, 1, l, IRON[4]); }, 0, -up + 0);
      put(g, () => {
        r(5, 14, 22, 15, GOLD[2]); r(5, 14, 22, 2, GOLD[4]); r(5, 14, 22, 1, GOLD[5]); r(5, 14, 2, 15, GOLD[4]); r(25, 15, 2, 14, GOLD[1]); r(5, 27, 22, 2, GOLD[0]); [[8, 17], [23, 17], [8, 24], [23, 24]].forEach(([x, y]) => r(x, y, 1, 1, GOLD[0]));
        const k = o > .5 ? '#5ef2ea' : '#2a1450'; r(14, 18, 4, 4, k); r(13, 19, 6, 2, k); r(15, 22, 2, 4, k); if (o > .5) r(14, 18, 2, 1, '#ffffff');
      });
      if (o > .5) { star(g, 27, 9, twinkle(t, 0), '#d9fffa'); star(g, 4, 11, twinkle(t, .5), '#d9fffa'); } else if (t === null) star(g, 26, 14, 2, '#fffbe0');
    },
    globe(g, t) {
      const T0 = t === null ? 1.15 : t * .9, land = (lo, la) => Math.sin(lo * 2 + 1) * .6 + Math.sin(lo * 3 - la * 2.4) * .5 + Math.cos(la * 3 + lo) * .5 + Math.sin(la * 5 + lo * 4) * .25, GR = ['#17512f', '#287a3c', '#49a848', '#86d45c', '#c8f58a'];
      const ring = front => { for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, s = Math.sin(a); if ((s > 0) !== front) continue; const X = Math.cos(a) * 15, Y = s * 3.6; r(16 + X * .94 + Y * .3 - .5, 16 - X * .3 + Y - .5, 1, 2, front ? GOLD[Math.cos(a) < 0 ? 4 : 3] : GOLD[1]); } };
      put(g, () => {
        ring(false); each((x, y) => { const X = (x - 16) / 11, Y = (y - 16) / 11, d = X * X + Y * Y; if (d > 1) return null; const Z = Math.sqrt(1 - d), lo = Math.atan2(X, Z) + T0, la = Math.asin(Y), l = Math.max(0, Math.min(.99, .5 - X * .34 - Y * .4 + Z * .16)); return Math.abs(la) > 1.15 ? (l > .4 ? '#ffffff' : '#a9c4ee') : land(lo, la) > .32 ? pick3(l, GR) : pick3(l * .92, SKY); }); ring(true);
      });
      const a = t === null ? .7 : t * 2; if (Math.sin(a) > -.2) star(g, Math.round(16 + Math.cos(a) * 14.1 + Math.sin(a)), Math.round(16 - Math.cos(a) * 4.5 + Math.sin(a) * 3.6), 2, '#ffffff'); star(g, 27, 4, t === null ? 1 : twinkle(t, 0), '#b4dcff');
    },
    paw(g, t) {
      const FUR = ['#4f4a6c', '#77729a', '#a5a1c2', '#cfcce2', '#f3f1fc'], bl = t !== null && t % 2.4 > 2.2, ear = t !== null && Math.sin(t * 5) > .7 ? 1 : 0, pant = t === null ? 1 : Math.sin(t * 11) > 0 ? 1 : 0, tilt = t === null ? 0 : Math.round(Math.sin(t * 2.5));
      put(g, () => {
        for (const s of [0, 1]) { const x = s ? 21 : 5, e = s ? ear : 0; r(x, 5 + e, 6, 8, FUR[s ? 1 : 2]); r(x + 1, 3 + e, 4, 2, FUR[s ? 1 : 3]); r(x + 2, 2 + e, 2, 1, FUR[3]); r(x + 2, 6 + e, 2, 5, '#e58aa8'); }
        r(6, 9, 20, 15, FUR[2]); r(5, 11, 22, 10, FUR[2]); r(8, 8, 16, 1, FUR[3]); r(5, 11, 2, 9, FUR[3]); r(25, 11, 2, 10, FUR[1]); r(13, 8, 6, 5, FUR[1]); r(14, 8, 2, 4, FUR[0]);
        r(3, 17, 3, 3, FUR[3]); r(26, 17, 3, 3, FUR[1]); r(4, 20, 4, 3, FUR[3]); r(24, 20, 4, 3, FUR[1]); r(7, 23, 18, 2, FUR[1]);
        r(9, 17, 14, 9, FUR[4]); r(11, 16, 10, 1, FUR[4]); r(11, 26, 10, 1, FUR[3]); r(21, 18, 2, 8, FUR[3]);
        if (bl) { r(8, 15, 4, 1, '#2a1450'); r(20, 15, 4, 1, '#2a1450'); } else for (const x of [8, 20]) { r(x, 13, 4, 4, '#2a1450'); r(x + 1, 13, 3, 3, GOLD[2]); r(x + 2, 14, 1, 2, '#2a1450'); r(x + 1, 13, 1, 1, '#ffffff'); }
        r(13, 17, 6, 3, '#2a1450'); r(14, 20, 4, 1, '#2a1450'); r(14, 17, 2, 1, '#9d90c4'); r(15, 21, 2, 2, '#4f4a6c'); r(11, 23, 10, 1, '#4f4a6c'); r(10, 22, 1, 1, '#4f4a6c'); r(21, 22, 1, 1, '#4f4a6c'); r(14, 24, 4, 3 + pant, '#ff5c84'); r(14, 24, 2, 2 + pant, '#ff9ab4'); r(15, 24, 1, 2, '#d8306e');
        r(9, 28, 14, 2, RED[2]); r(9, 28, 14, 1, RED[4]); r(14, 27 + pant, 4, 1, '#ff5c84'); r(15, 29, 2, 2, GOLD[4]);
      }, tilt);
      if (t !== null) { const p = t * .8 % 1; [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, 2]].forEach(([a, b]) => px(g, 26 + a, 8 - p * 8 + b, 1, 1, '#ff5c92', 1 - p)); }
    },
  };
};
