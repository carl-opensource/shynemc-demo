// Extra selectable icons, set A. K holds the drawing helpers of icons.js.
export default K => {
  const { put, r, rows, pick3, noise, spin, px, star, twinkle, q, DIA, GOLD, AM, WOOD, TAU, N } = K;
  const each = fn => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = fn(x, y); if (c) r(x, y, 1, 1, c); } };
  const RED = ['#7d1030', '#b51d42', '#e8384f', '#ff6b78', '#ffb3b8'], EM = ['#0b5a34', '#11864a', '#1fb866', '#4be08c', '#a4f7c4', '#f0fff5'], PAPER = ['#a97a45', '#cfa56a', '#e6c78e', '#f6e2b4', '#fff5d8'];
  // Moving shine clipped to what is already painted on g.
  const sweep = (g, t, per = 2.2, a = .7) => { if (t === null) return; const s = (t % per) / per * 80 - 10; g.save(); g.globalCompositeOperation = 'source-atop'; for (let y = 0; y < N; y++) { px(g, s - y * .6, y, 3, 1, '#ffffff', a); px(g, s - 5 - y * .6, y, 1, 1, '#ffffff', a * .7); } g.restore(); };
  // Dial shared by compass and clock: metal rim with a face.
  const dial = (P, face) => each((x, y) => { const X = x - 15.5, Y = y - 15.5, R = Math.hypot(X, Y), l = -(X * .6 + Y) / 14; if (R > 13) return null; if (R > 11.6) return pick3(.5 + l * .5, P.slice(1, 6)); if (R > 10.2) return pick3(.42 - l * .5, P.slice(0, 4)); return face(X, Y, R); });
  const hand = (a, len, w, c, back = 0) => spin(16, 16, a, (u, v) => u < len && u > -back && Math.abs(v) < w * (u > len - 3 ? (len - u) / 3 : 1) + .15 ? c(u, v) : null);

  return {
    crown(g, t) {
      const hop = t === null ? 0 : -Math.abs(Math.sin(t * 4)) * 2.4;
      put(g, () => {
        const top = x => { const X = Math.abs(x - 15.5); let y = 16; for (const [c, h] of [[0, 5], [6.2, 9.5], [11.5, 6]]) y = Math.min(y, h + Math.max(0, Math.abs(X - c) - .6) * (c ? 2.2 : 2.1)); return y; };
        each((x, y) => { if (x < 4 || x > 27 || y < top(x) || y > 21) return null; const u = (x - 4) / 24, e = y - top(x); return e < 1 ? GOLD[5] : pick3(.78 - u * .5 + (e < 3 ? .14 : 0) - (y - 10) * .022, GOLD.slice(1, 6)); });
        r(3, 20, 26, 7, GOLD[2]); r(3, 20, 26, 1, GOLD[5]); r(3, 21, 26, 1, GOLD[4]); r(3, 25, 26, 1, GOLD[1]); r(3, 26, 26, 1, GOLD[0]); r(27, 21, 2, 5, GOLD[1]);
        [[14, '#ff5c92', '#ffc4d6', '#a81c58'], [7, AM[2], AM[4], AM[0]], [21, AM[2], AM[4], AM[0]]].forEach(([x, a, b, c]) => { r(x, 21, 4, 4, a); r(x, 21, 2, 1, b); r(x, 22, 1, 1, '#ffffff'); r(x + 2, 24, 2, 1, c); });
        [[15, 3], [3, 4], [27, 4]].forEach(([x, y]) => { r(x, y, 2, 3, '#4beadd'); r(x, y, 1, 1, '#ffffff'); r(x + 1, y + 2, 1, 1, '#1590a0'); });
      }, 0, hop + 1);
      sweep(g, t); star(g, 26, 9 + hop, t === null ? 2 : twinkle(t, .3), '#fff0a8');
    },
    heart(g, t) {
      const b = t === null ? 0 : Math.max(0, Math.sin(t * 7)) ** 4 + Math.max(0, Math.sin(t * 7 - 1.1)) ** 6 * .6, k = 11.6 + b * 1.3;
      put(g, () => each((x, y) => { const X = (x - 15.5) / k, Y = -(y - 15.6) / k + .12, f = (X * X + Y * Y - .78) ** 3 - 1.05 * X * X * Y ** 3; if (f > 0) return null; if (Math.abs(X + .5) < .24 && Math.abs(Y - .5) < .17 || Math.abs(X + .68) < .1 && Math.abs(Y - .28) < .14) return '#ffffff'; return pick3(.62 - X * .3 + Y * .32 - (f > -.05 ? .16 : 0), RED); }));
      if (t !== null) for (let i = 0; i < 4; i++) { const p = (t * .6 + i / 4) % 1, x = [3, 28, 6, 25][i]; px(g, x, 16 - p * 14, 2, 2, '#ff8fa0', 1 - p); }
    },
    star2(g, t) {
      const a = t === null ? 0 : Math.sin(t * 3) * .22, k = t === null ? 0 : Math.max(0, Math.sin(t * 6)) * .8;
      put(g, () => each((x, y) => {
        const X = x - 15.5, Y = y - 16.5, R = Math.hypot(X, Y); let th = (Math.atan2(X, -Y) - a) % (TAU / 5); if (th < 0) th += TAU / 5; const m = Math.min(th, TAU / 5 - th), O = 14 + k, I = O * .5, s = TAU / 10, edge = O * I * Math.sin(s) / (O * Math.sin(m) + I * Math.sin(s - m));
        if (R > edge) return null; const left = th > TAU / 10; return R > edge - 1.2 ? GOLD[left ? 5 : 2] : pick3((left ? .74 : .4) - (Y / 14) * .16, GOLD.slice(1, 6));
      }));
      star(g, 27, 6, t === null ? 2 : twinkle(t, 0), '#fff0a8'); star(g, 4, 25, t === null ? 1 : twinkle(t, .6), '#fff0a8');
    },
    potion(g, t) {
      const T0 = t ?? .5;
      put(g, () => {
        r(12, 1, 8, 4, WOOD[3]); r(12, 1, 8, 1, WOOD[4]); r(18, 2, 2, 3, WOOD[1]); r(11, 5, 10, 2, '#cfe6f7'); r(11, 5, 5, 1, '#ffffff'); r(19, 6, 2, 1, '#7fa3c7'); r(13, 7, 6, 5, '#a9cbe6'); r(13, 7, 1, 5, '#ffffff'); r(18, 7, 1, 5, '#7fa3c7');
        each((x, y) => { const X = x - 15.5, Y = y - 20, R = Math.hypot(X, Y); if (R > 10.4 || y < 11) return null; if (R > 9.1) return X + Y < -4 ? '#ffffff' : X + Y > 5 ? '#6f8fbd' : '#b9d8ef'; const s = 17 + Math.sin(x * .7 + T0 * 5) * .9; return y < s ? '#5b4a9a' : y < s + 1.2 ? AM[5] : pick3(.72 - (X + Y) / 30 - (R > 7.6 ? .16 : 0), ['#4a0f9c', '#6d1fd0', '#9a3cf5', '#c06cff', '#dfa6ff']); });
        r(9, 15, 2, 4, '#ffffff'); r(9, 20, 1, 2, '#e9d6ff');
        for (let i = 0; i < 5; i++) { const p = (T0 * .8 + i * .21) % 1; r(12 + i * 37 % 9, 27 - p * 9, i % 2 ? 1 : 2, i % 2 ? 1 : 2, '#f2d9ff'); }
      });
      if (t !== null) for (let i = 0; i < 3; i++) { const p = (t * .7 + i / 3) % 1; px(g, 22 + Math.sin(p * 7 + i) * 2 + i * 2, 9 - p * 9, 2, 2, '#c06cff', 1 - p); } else star(g, 26, 7, 2, '#dfa6ff');
    },
    bow(g, t) {
      const p = t === null ? .3 : (t % 1.5) / 1.5, pull = p < .6 ? Math.min(1, p / .4) : 0, fly = p < .6 ? 0 : (p - .6) * 90, sh = p >= .6 && p < .75 ? Math.sin(t * 90) * .8 : 0;
      const arrow = f => spin(16, 16, Math.PI / 4, (u, v) => { u -= f - pull * 6; const a = Math.abs(v); if (u > 16 || u < -9) return null; if (u > 10.5) return a < (16 - u) * .62 ? v < 0 ? '#ffffff' : DIA[3] : null; if (u < -4.5) return a < 2.6 - Math.max(0, u + 6.5) ? v < -.6 ? '#ffffff' : v > .6 ? '#c9b8e6' : '#e8384f' : null; return a < 1 ? WOOD[v < 0 ? 4 : 2] : null; });
      put(g, () => {
        spin(16, 16, Math.PI / 4, (u, v) => { const a = Math.abs(v), str = -4.5 - pull * 6 * (1 - a / 14) + (a < 13 ? sh : 0); if (a < 13.6 && Math.abs(u - str) < .75) return '#f3ecff'; const lim = 9 - (a / 14.4) ** 2 * 13.5; if (a > 14.6) return null; const d = u - lim, w = 2.3 - a * .06; if (Math.abs(d) > w) return null; if (a < 3) return d > .3 ? AM[4] : AM[a % 2 < 1 ? 2 : 1]; return WOOD[d > w * .35 ? 4 : d > -w * .3 ? 3 : 1]; });
        if (!fly) arrow(0);
      });
      if (fly && fly < 34) put(g, () => arrow(fly));
    },
    axe(g, t) {
      const c = t === null ? 0 : (t % 1.1) / 1.1, a = t === null ? 0 : c < .55 ? -.45 * Math.sin(c / .55 * Math.PI / 2) : -.45 + .45 * Math.min(1, (c - .55) / .12);
      g.save(); if (a) { g.imageSmoothingEnabled = false; g.translate(6, 28); g.rotate(a); g.translate(-6, -28); }
      put(g, () => {
        spin(16, 16, Math.PI / 4, (u, v) => u > -18 && u < 15.5 && Math.abs(v) < 1.9 ? u < -13 ? WOOD[v < 0 ? 1 : 0] : WOOD[v < -.7 ? 4 : v < .6 ? (Math.floor((u + 40) / 4) % 2 ? 2 : 3) : 1] : null);
        spin(16, 16, Math.PI / 4, (u, v) => { const w = v + 2.4, U = u - 7.4; if (w > 0) return w < 5.4 && Math.abs(U) < 3.3 && v > 1.6 ? DIA[U > 1 ? 4 : U > -1.5 ? 2 : 1] : Math.abs(U) < 4 && v < 2 ? DIA[U > 2 ? 4 : U > -2 ? 3 : 1] : null; const d = -w, h = 3.8 + d * .62 + (d > 5 ? (d - 5) * .4 : 0), lim = 9.4 - (U / 9) ** 2 * 3; if (Math.abs(U) > h || d > lim) return null; return d > lim - 1.5 ? DIA[5] : d > lim - 2.8 ? DIA[4] : pick3(.52 + U / 22, DIA.slice(0, 5)); });
      });
      g.restore(); if (t === null) star(g, 5, 5, 2, '#d9fffa'); else if (c > .64 && c < .9) for (let i = 0; i < 6; i++) { const s = (c - .64) * 30, b = i / 6 * TAU; px(g, 7 + Math.cos(b) * s, 9 + Math.sin(b) * s, 2, 2, i % 2 ? '#ffffff' : DIA[4], 1 - (c - .64) * 3.6); }
    },
    helmet(g, t) {
      const sway = t === null ? 0 : Math.sin(t * 5), nod = t === null ? 0 : Math.max(0, Math.sin(t * 2.5)) > .6 ? 1 : 0;
      put(g, () => {
        for (let i = 0; i < 17; i++) { const u = i / 16, x = 13 + i, y = 7 - Math.sin(Math.min(1, u * 1.25) * Math.PI * .62) * 6 + u * u * (15 + sway * 2), h = 4 + Math.sin(u * Math.PI) * 5; for (let j = 0; j < h; j++) r(x, y + j, 1, 1, pick3(.95 - j / h * .8 + (noise(i, j) - .5) * .3, RED)); }
        each((x, y) => { const X = x - 14; if (y < 7 || y > 28) return null; const w = y < 15 ? Math.sqrt(1 - ((15 - y) / 9) ** 2) * 10 : y < 22 ? 10 : 10 - (y - 22) * .55; if (Math.abs(X + .5) > w) return null; const u = (X + 10) / 20; return Math.abs(X + .5) < 1 ? GOLD[y < 24 ? 5 : 4] : pick3(.8 - Math.abs(u - .28) * .95 - (y > 25 ? .12 : 0), GOLD.slice(0, 5)); });
        r(4, 14, 20, 1, GOLD[4]); r(4, 18, 20, 1, GOLD[1]); r(5, 15, 18, 3, '#1c1030'); r(13, 14, 2, 5, GOLD[5]); r(8, 16, 3, 1, AM[4]); r(17, 16, 3, 1, AM[4]);
        for (const [x, y] of [[8, 21], [10, 23], [8, 25], [17, 21], [19, 23], [17, 25]]) r(x, y, 2, 1, '#5c2c04');
        r(3, 15, 2, 4, GOLD[3]); r(23, 15, 2, 4, GOLD[1]); r(6, 28, 16, 2, GOLD[2]); r(6, 28, 16, 1, GOLD[4]);
      }, 0, nod); sweep(g, t, 2.6, .5); star(g, 7, 8, t === null ? 2 : twinkle(t, 0), '#fff0a8');
    },
    map(g, t) {
      const T0 = t === null ? 1 : Math.min(1, (t % 2.6) / 1.5);
      put(g, () => {
        const wave = x => x < 11 ? 1 : x < 21 ? -1 : 1;
        for (let x = 3; x < 29; x++) { const f = x < 11 ? 0 : x < 21 ? 1 : 2, o = (f === 1 ? -(x - 11) * .25 : f === 0 ? (x - 3) * .25 : (x - 21) * .25) + (wave(x) > 0 ? 0 : 2); for (let y = 0; y < 23; y++) r(x, 4 + o + y, 1, 1, y === 0 ? PAPER[4] : y > 21 ? PAPER[0] : x === 11 || x === 21 ? PAPER[0] : (noise(x, y) > .9 ? PAPER[1] : PAPER[f === 1 ? 2 : 3])); }
        rows(8, [[5, 4], [4, 6], [5, 5], [6, 3]], '#5aa84c'); rows(9, [[23, 3], [22, 5], [23, 4]], '#5aa84c'); r(5, 8, 3, 1, '#8fd06c'); r(23, 9, 2, 1, '#8fd06c'); r(13, 8, 5, 2, '#5b9be0'); r(14, 10, 3, 1, '#5b9be0');
        const P = [[5, 24], [7, 22], [9, 21], [11, 20], [13, 20], [15, 18], [16, 16], [18, 15]]; P.slice(0, Math.ceil(T0 * P.length)).forEach(([x, y]) => r(x, y, 1, 2, '#7a3f1a'));
        if (T0 > .95) [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [4, 0], [3, 1], [1, 3], [0, 4]].forEach(([x, y]) => r(20 + x, 16 + y, 2, 1, x === y || x > y ? '#e8384f' : '#c01f3a'));
      }); if (t !== null && T0 === 1) { const k = (t % 2.6 - 1.5) / 1.1; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; px(g, 22 + Math.cos(a) * k * 9, 18 + Math.sin(a) * k * 9, 1, 1, '#e8384f', 1 - k); } }
    },
    compass(g, t) {
      const a = t === null ? .72 : .72 + Math.sin(t * 5) * Math.exp(-(t % 3) * .9) * 2.4;
      put(g, () => { r(14, 0, 4, 3, GOLD[3]); r(14, 0, 2, 1, GOLD[5]);
        dial(GOLD, (X, Y, R) => R > 8.4 && (Math.abs(X) < 1 || Math.abs(Y) < 1) ? '#7a4f86' : pick3(.75 - (X + Y) / 34, ['#cdb7ea', '#e6d8f8', '#f6eeff', '#ffffff']));
        spin(16, 16, a, (u, v) => { const l = Math.abs(u), w = 2.7 * (1 - l / 9); return l < 9 && Math.abs(v) < w ? u > 0 ? (v < 0 ? '#ff6b78' : '#c01f3a') : v < 0 ? '#6d5f92' : '#3a2c62' : null; }); r(15, 15, 2, 2, GOLD[4]); r(16, 16, 1, 1, GOLD[1]); r(8, 9, 2, 1, '#ffffff'); });
      star(g, 26, 6, t === null ? 2 : twinkle(t, 0), '#fff0a8');
    },
    clock(g, t) {
      const T0 = t ?? 0, sh = t !== null && t % 3 > 2.2 ? Math.sin(t * 50) : 0;
      put(g, () => { for (const s of [0, 1]) { const x = s ? 21 : 4; r(x + 1, 1, 5, 2, GOLD[4]); r(x, 3, 7, 3, GOLD[s ? 1 : 3]); r(s ? 24 : 5, 26, 3, 4, GOLD[1]); } r(14, 0, 4, 3, GOLD[2]);
        dial(['#2a2a9c', '#35109a', '#5a1fc4', '#8038ee', '#a565ff', '#cda2ff'], (X, Y, R) => { const m = (Math.atan2(X, -Y) / TAU * 12 + 12.5) % 1; return R > 8 && R < 9.6 && Math.abs(m - .5) < .16 ? '#4d3a7a' : pick3(.8 - (X + Y) / 34, ['#d8c9ee', '#ede2fb', '#fbf6ff', '#ffffff']); });
        hand(T0 * .5 - 1.05, 6, 1.15, (u, v) => v < 0 ? '#4d3a7a' : '#2a1650'); hand(T0 * 2 + 1.05, 8.6, .9, (u, v) => v < 0 ? '#4d3a7a' : '#2a1650'); hand(Math.floor(T0 * 4) / 4 * TAU / 3 + 3, 8.6, .4, () => '#e8384f', 2); r(15, 15, 2, 2, GOLD[3]); }, sh, 0);
      if (sh) { px(g, 1, 6, 1, 3, '#fff0a8'); px(g, 30, 6, 1, 3, '#fff0a8'); }
    },
    chest(g, t) {
      const o = t === null ? .55 : Math.min(1, Math.max(0, Math.sin(t * 2.4 - .4) * 1.6)), lift = Math.round(o * 7), W = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) r(x + i, y + j, 1, 1, WOOD[j % 5 === 4 ? 0 : i > w - 3 ? 1 : j % 5 === 0 ? 4 : noise((x + i) / 3 | 0, y + j) > .55 ? 3 : 2]); }, iron = (x, y, h) => { r(x, y, 3, h, GOLD[2]); r(x, y, 1, h, GOLD[4]); r(x + 2, y, 1, h, GOLD[0]); };
      put(g, () => {
        if (lift > 1) { r(5, 15 - lift, 22, lift + 2, '#2a1210'); rows(14 - Math.min(3, lift - 2), [[10, 5], [8, 10], [7, 17], [6, 20]], i => GOLD[[5, 4, 3, 2][i]]); r(19, 12, 4, 3, '#4beadd'); r(19, 12, 2, 1, '#ffffff'); r(12, 13, 2, 2, '#ff5c92'); }
        W(3, 16, 26, 13); r(3, 16, 26, 1, GOLD[4]); iron(5, 16, 13); iron(24, 16, 13); r(3, 27, 26, 2, WOOD[0]);
        const y = 7 - lift + (lift > 1 ? 1 : 1); W(3, y, 26, 8); r(3, y, 26, 1, '#eac07e'); r(3, y + 7, 26, 1, GOLD[2]); q.clearRect(3, y, 1, 1); q.clearRect(28, y, 1, 1); iron(5, y, 8); iron(24, y, 8);
        r(14, y + 6, 4, 5, '#dfe4f2'); r(14, y + 6, 1, 4, '#ffffff'); r(17, y + 7, 1, 4, '#7f86a4'); r(15, y + 8, 2, 2, '#1c1030');
      }, 0, 1);
      if (o > .3) { star(g, 9, 10 - o * 2, t === null ? 3 : twinkle(t, 0, .9), '#fff0a8'); star(g, 23, 9, t === null ? 2 : twinkle(t, .4, .9), '#d9fffa'); if (t !== null) for (let i = 0; i < 4; i++) { const p = (t * 1.1 + i / 4) % 1; px(g, 9 + i * 4.5, 12 - p * 11, 1, 1, '#fff0a8', o * (1 - p)); } }
    },
    key(g, t) {
      const a = Math.PI * 1.25 + (t === null ? 0 : Math.sin(t * 5) * .28);
      put(g, () => spin(16, 16, a, (u, v) => {
        const U = u + 8, R = Math.hypot(U, v); if (R < 6.6) { if (R < 2.7) return null; const l = (-v - U * .3) / 6; return R > 5.4 || R < 3.8 ? GOLD[l > .2 ? 4 : l > -.4 ? 2 : 1] : GOLD[l > .1 ? 5 : l > -.5 ? 3 : 2]; }
        if (u > -2.5 && u < 15 && Math.abs(v) < 1.8) return GOLD[v < -.6 ? 5 : v < .6 ? 3 : 1]; if (Math.abs(u + .3) < 1.2 && Math.abs(v) < 3) return GOLD[v < 0 ? 4 : 2];
        if (v > 0 && v < 6.2 && (u > 11.6 && u < 15 || u > 6 && u < 9 && v < 5)) return GOLD[u > 14 || u > 8 && u < 9 ? 4 : 2]; return null;
      })); star(g, 25, 6, t === null ? 2 : twinkle(t, 0), '#fff0a8'); sweep(g, t, 2, .6);
    },
    coin(g, t) {
      const c = t === null ? 1 : Math.cos(t * 4), w = Math.max(.14, Math.abs(c)), d = (1 - w) * 2.6;
      put(g, () => {
        const face = (o, side) => each((x, y) => { const X = (x - 15.5 - o) / w, Y = y - 15.5, R = Math.hypot(X, Y); if (R > 13) return null; if (side) return GOLD[y % 3 ? 1 : 0]; const l = -(X * .6 + Y) / 13; if (R > 11.2) return pick3(.6 + l * .45, GOLD.slice(1, 6)); if (R > 9.8) return GOLD[l > 0 ? 1 : 4]; const S = X, m = Math.abs(S) < 4.6 && Math.abs(Y) < 6.6 && (Math.abs(Y) > 4 || Math.abs(Y) < 1.4 || (Y < 0 ? S < -1.8 : S > 1.8)); return m ? Y < -4 || S < -3.4 ? '#fffbe0' : GOLD[4] : R > 8.6 ? GOLD[2] : pick3(.35 + l * .3, GOLD.slice(1, 4)); });
        if (d > .3) for (let o = d; o > 0; o -= .8) face(o, true); face(-d * .5);
      }); star(g, 25, 6, t === null ? 3 : w > .85 ? twinkle(t, 0, .8) : 0, '#fff0a8');
    },
    diamond(g, t) {
      const b = t === null ? 0 : Math.round(Math.sin(t * 3) * 1.4);
      put(g, () => each((x, y) => {
        const X = x - 15.5, a = Math.abs(X); if (y < 6 || y > 28) return null; const top = y < 13, w = top ? 8.5 + (y - 6) * .72 : 13.4 * (1 - (y - 13) / 16); if (a > w) return null;
        if (y === 6) return DIA[5]; if (y === 12) return DIA[a < 5 ? 5 : 4]; if (top) { const f = 4.2 + (13 - y) * .1, z = 5 - (y - 6) * .1; return a < z ? DIA[X + y < 9 ? 5 : 4] : X < 0 ? (X + 12 > y - 5 ? DIA[4] : DIA[3]) : X - 5 > (y - 6) * .9 ? DIA[1] : DIA[2]; }
        const m = 5.2 * (1 - (y - 13) / 16); return a < m ? DIA[X < 0 ? 3 : 2] : X < 0 ? DIA[X < -w + 1.6 ? 5 : 4] : DIA[X > w - 1.4 ? 0 : 1];
      }), 0, b); sweep(g, t, 1.8, .75); star(g, 8, 9 + b, t === null ? 2 : twinkle(t, 0), '#f0fffd'); star(g, 27, 21 + b, t === null ? 1 : twinkle(t, .6), '#d9fffa');
    },
    emerald(g, t) {
      const b = t === null ? 0 : Math.round(Math.sin(t * 3) * 1.4);
      put(g, () => each((x, y) => {
        const X = x - 15.5, Y = y - 15.5, a = Math.abs(X), A = Math.abs(Y), out = (k, o) => a < k && A < o && a * .9 + A < o + k * .18; if (!out(9.6, 13.6)) return null;
        if (out(5.4, 8.8)) return a * .9 + A > 8.6 || a > 4.4 ? (X + Y < 0 ? EM[4] : EM[2]) : X + Y < -5 ? EM[5] : pick3(.56 - (X + Y) / 26, EM.slice(1, 5));
        if (A * .66 > a) return Y < 0 ? EM[5] : EM[0]; return X < 0 ? EM[Y < -2 ? 4 : 3] : EM[Y < 2 ? 2 : 1];
      }), 0, b); sweep(g, t, 1.8, .75); star(g, 24, 7 + b, t === null ? 2 : twinkle(t, 0), '#f0fff5'); if (t !== null) star(g, 6, 23 + b, twinkle(t, .7), '#a4f7c4');
    },
  };
};
