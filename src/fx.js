// Interactive effects. Each export works on its own; under reduced motion they do nothing or jump to the end state.
import { mk, tile, hash, shard, GEM } from './kit.js';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- breaking blocks ---------- */
const CRACK = [[8, 7, 0, 0], [7, 6, 0, 0], [6, 6, 0, 0], [5, 5, 0, 0], [4, 5, 1, 0], [3, 4, 1, 0], [9, 8, 0, 0], [10, 8, 0, 0], [11, 9, 0, 0], [12, 9, 1, 0], [13, 10, 1, 0], [8, 9, 0, 0], [7, 10, 0, 0], [7, 11, 1, 0], [6, 12, 1, 0], [9, 5, 0, 0], [10, 4, 0, 0], [10, 3, 1, 0], [11, 2, 1, 0], [5, 8, 1, 0], [3, 9, 1, 0]];
// sc is a scene object, W and H its size in art pixels. hit() takes art px plus the client position of the click.
export function createMiner(sc, W, H, { onGem } = {}) {
  const holes = [], bits = [], REGROW = 8;
  const hit = (x, y, cx = 0, cy = 0) => {
    if (still || x < 0 || y < 0 || x >= W || y >= H) return false;
    const now = performance.now() / 1000, X = Math.floor(x / 16) * 16, Y = Math.floor(y / 16) * 16;
    const probe = mk(16, 16), q = probe.getContext('2d', { willReadFrequently: true }); if (sc.base) q.drawImage(sc.base, -X, -Y);
    const px = q.getImageData(0, 0, 16, 16).data, at = (a, b) => (a + b * 16) * 4;
    if (px[at(x - X | 0, y - Y | 0) + 3] < 200) { // open sky: a small star
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, s = i % 2 ? 16 : 30; bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 0, r: 1, c: i % 2 ? '#c194fb' : '#fff6d0', t: now, d: .45 }); } return true;
    }
    if (holes.some(o => o.X === X && o.Y === Y && now - o.t < REGROW)) return false;
    const pit = mk(16, 16), p = pit.getContext('2d'); p.drawImage(probe, 0, 0); p.globalCompositeOperation = 'source-atop'; const f = (a, b, w, h, c) => { p.fillStyle = c; p.fillRect(a, b, w, h); };
    f(0, 0, 16, 16, 'rgba(14,4,34,.74)'); f(0, 0, 16, 4, 'rgba(6,1,18,.55)'); f(0, 4, 16, 2, 'rgba(6,1,18,.3)'); f(0, 0, 3, 16, 'rgba(6,1,18,.4)'); f(15, 2, 1, 14, 'rgba(214,180,255,.22)'); f(2, 15, 14, 1, 'rgba(214,180,255,.3)');
    p.globalCompositeOperation = 'source-over'; [[0, 0, 2, 1], [0, 1, 1, 1], [15, 0, 1, 2], [0, 14, 1, 2], [14, 15, 2, 1], [5, 0, 2, 1], [15, 7, 1, 2], [0, 6, 1, 1]].forEach(([a, b, w, h]) => p.drawImage(probe, a, b, w, h, a, b, w, h));
    if (holes.length > 40) holes.shift(); holes.push({ X, Y, t: now, pit, probe });
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * 16 | 0, b = Math.random() * 16 | 0, k = at(a, b); if (px[k + 3] < 200) continue;
      bits.push({ x: X + a, y: Y + b, vx: (a - 7.5) * rnd(3, 8), vy: -rnd(25, 95), g: 330, r: i % 4 ? 2 : 3, c: `rgb(${px[k]},${px[k + 1]},${px[k + 2]})`, t: now + .09, d: rnd(.45, .85) });
    }
    if (onGem && Math.random() < .2) setTimeout(() => onGem(cx, cy), 140); return true;
  };
  const draw = (g, now) => {
    if (!holes.length && !bits.length) return;
    for (let i = holes.length - 1; i >= 0; i--) {
      const o = holes[i], a = now - o.t; if (a > REGROW + .3) { holes.splice(i, 1); continue; }
      if (a < .09) { for (const [x, y, late] of CRACK) if (!late || a > .04) { g.fillStyle = '#12062e'; g.fillRect(o.X + x, o.Y + y, 1, 1); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(o.X + x + 1, o.Y + y + 1, 1, 1); } continue; }
      g.drawImage(o.pit, o.X, o.Y); if (a > REGROW) { const n = Math.min(16, Math.ceil((a - REGROW) / .3 * 4) * 4); g.drawImage(o.probe, 0, 16 - n, 16, n, o.X, o.Y + 16 - n, 16, n); }
    }
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i], a = now - b.t; if (a > b.d) { bits.splice(i, 1); continue; } if (a < 0) continue; const r = a > b.d * .7 ? Math.max(1, b.r - 1) : b.r; g.fillStyle = b.c; g.fillRect(Math.round(b.x + b.vx * a), Math.round(b.y + b.vy * a + b.g * a * a / 2), r, r); }
  };
  return { hit, draw };
}
const GEMS = 'shyne.gems.v1';
export function gemCounter() { let n = 1; try { n = (+localStorage.getItem(GEMS) || 0) + 1; localStorage.setItem(GEMS, n); } catch { /* storage may be blocked */ } return n; }

/* ---------- overlays ---------- */
function overlay(scale, z = 50) {
  const c = document.createElement('canvas'); c.className = 'fx-layer'; c.setAttribute('aria-hidden', 'true'); c.width = Math.ceil(innerWidth / scale); c.height = Math.ceil(innerHeight / scale);
  c.style.cssText = `width:${c.width * scale}px;height:${c.height * scale}px;z-index:${z}`; document.body.append(c); return [c, c.getContext('2d')];
}
// Runs frame(seconds) until it returns false. The timer ends it when the tab is hidden and frames stop.
const play = (frame, limit) => new Promise(done => { let over = false; const end = () => { if (!over) { over = true; clearTimeout(guard); done(); } }, guard = setTimeout(end, limit * 1000), t0 = performance.now(); const go = t => { if (over) return; if (frame(Math.max(0, t - t0) / 1000) === false) end(); else requestAnimationFrame(go); }; requestAnimationFrame(go); });

function curtain(from) {
  const s = innerWidth < 600 ? 2.5 : 3, [c, g] = overlay(s, 60), cols = Math.ceil(c.width / 16), rows = Math.ceil(c.height / 16), ox = from ? from.x / s / 16 : cols / 2, oy = from ? from.y / s / 16 : rows / 2, cells = [];
  const far = Math.max(...[[0, 0], [cols, 0], [0, rows], [cols, rows]].map(([a, b]) => Math.hypot(a - ox, b - oy)));
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const k = hash(x, y, 21), b = mk(16, 16), q = b.getContext('2d'); tile(q, k < .5 ? 'obsidian' : k < .88 ? 'vStone' : 'am1', 0, 0, hash(x, y, 22) * 4 | 0);
    q.fillStyle = 'rgba(255,240,255,.16)'; q.fillRect(0, 0, 16, 1); q.fillRect(0, 0, 1, 16); q.fillStyle = 'rgba(10,2,28,.5)'; q.fillRect(0, 15, 16, 1); q.fillRect(15, 0, 1, 16);
    cells.push({ x: x * 16, y: y * 16, b, d: Math.min(1, Math.hypot(x + .5 - ox, y + .5 - oy) / far * .88 + hash(x, y, 23) * .12), v: (hash(x, y, 24) - .5) * 60 });
  }
  const full = () => { for (const o of cells) g.drawImage(o.b, o.x, o.y); };
  const cover = T => play(t => { g.clearRect(0, 0, c.width, c.height); const own = .13; for (const o of cells) { const p = Math.min(1, (t - o.d * (T - own)) / own); if (p <= 0) continue; const w = p < 1 ? Math.max(2, Math.round(p * 8) * 2) : 16, i = (16 - w) / 2; g.drawImage(o.b, o.x + i, o.y + i, w, w); } return t < T; }, T + .4).then(full);
  const clear = (T, fall) => play(t => {
    g.clearRect(0, 0, c.width, c.height); for (const o of cells) { const a = t - o.d * (T - fall); if (a <= 0) { g.drawImage(o.b, o.x, o.y); continue; } if (a >= fall) continue; const p = a / fall, w = Math.max(2, 16 - Math.floor(p * p * 7) * 2), i = (16 - w) / 2; g.drawImage(o.b, Math.round(o.x + i + o.v * a), Math.round(o.y + i - 26 * a + 620 * a * a), w, w); } return t < T;
  }, T + .4).then(() => c.remove());
  return { full, cover, clear };
}
// Blocks close over the page, swap() runs, blocks break away. from: { x, y } in client px.
export async function wipe(swap, { from } = {}) {
  if (still) return void await swap();
  const w = curtain(from); await w.cover(.36); try { await swap(); } finally { await w.clear(.4, .2); }
}
export function intro() { if (still || location.hash || document.hidden) return Promise.resolve(); const w = curtain(); w.full(); return w.clear(.95, .4); }

/* ---------- fireworks ---------- */
const TONES = { firework: ['#ffffff', '#ffe58f', '#ffc52e', '#c194fb', '#8b3dff'], gold: ['#ffffff', '#fff0a8', '#ffc52e', '#d98a12'], gem: ['#fbf4ff', '#e4ccff', '#bf90ff', '#8b3dff'] };
export function burst(x, y, kind = 'firework') {
  if (still) return; const S = 3, [c, g] = overlay(S, 70), pal = TONES[kind] || TONES.firework, X = x / S, Y = y / S, P = [], many = kind === 'firework';
  const shells = many ? [[0, 0, 0, 1], [-58, -26, .2, .75], [56, -34, .36, .8], [4, -64, .52, .65]] : [[0, 0, 0, .55]];
  shells.forEach(([a, b, t, k], s) => {
    const sx = Math.max(24, Math.min(c.width - 24, X + a)), sy = Math.max(24, Y + b), tint = many ? [pal, TONES.gem, TONES.gold, pal][s] : pal, n = Math.round(44 * k + 10);
    for (let i = 0; i < n; i++) { const ring = i % 3 ? 1 : .55, q = i / n * Math.PI * 2 + rnd(-.08, .08), v = rnd(92, 112) * k * ring; P.push({ x: sx, y: sy, vx: Math.cos(q) * v, vy: Math.sin(q) * v, t, d: rnd(.75, 1.15), pal: tint, w: i % 3 ? 2 : 1, s: i }); }
  });
  const drag = a => (1 - Math.exp(-3.2 * a)) / 3.2 * 1.6;
  play(t => {
    g.clearRect(0, 0, c.width, c.height); let left = 0;
    for (const p of P) { const a = t - p.t; if (a < 0) { left++; continue; } if (a > p.d) continue; left++; const u = a / p.d; if (u > .65 && (p.s + (t * 18 | 0)) % 2) continue;
      for (let k = 3; k >= 0; k--) { const b = a - k * .035; if (b < 0) continue; const m = drag(b); g.fillStyle = p.pal[Math.min(p.pal.length - 1, (u * p.pal.length | 0) + (k > 1 ? 1 : 0))]; const w = k ? 1 : p.w; g.fillRect(Math.round(p.x + p.vx * m), Math.round(p.y + p.vy * m + 34 * b * b), w, w); } }
    for (const s of shells) { const a = t - s[2]; if (a >= 0 && a < .07) { const q = P.find(p => p.t === s[2]), r = 7 * s[3] | 0; g.fillStyle = '#fff'; g.fillRect(q.x - r | 0, q.y - 1 | 0, r * 2 + 1, 3); g.fillRect(q.x - 1 | 0, q.y - r | 0, 3, r * 2 + 1); } }
    return left > 0;
  }, 3).then(() => c.remove());
}
// A gem pops out of a broken block and flies to target.
export function flyGem(x, y, target) {
  if (still || !target) return Promise.resolve();
  const c = mk(16, 18), g = c.getContext('2d'); shard(g, 8, 17, 16, 9, 0, ['#12062e', '#12062e', '#12062e', '#12062e']); shard(g, 8, 16, 14, 7, 0, GEM.am); c.className = 'fx-layer'; c.style.cssText = 'width:32px;height:36px;z-index:65'; document.body.append(c);
  const r = target.getBoundingClientRect(), X = r.left + r.width / 2, Y = r.top + r.height / 2, top = Math.min(y, Y) - 90;
  return play(t => { const p = Math.min(1, t / .8), e = p * p * (3 - 2 * p), q = 1 - e, a = q * q * x + 2 * q * e * ((x + X) / 2) + e * e * X, b = q * q * y + 2 * q * e * top + e * e * Y, k = p > .85 ? .6 : 1; c.style.transform = `translate(${Math.round(a - 16)}px,${Math.round(b - 18)}px) scale(${Math.cos(t * 13) < 0 ? -k : k},${k})`; return p < 1; }, 1.2).then(() => c.remove());
}

/* ---------- experience bar: page depth ---------- */
export function xpBar(nav) {
  const box = document.createElement('div'), c = document.createElement('canvas'), n = document.createElement('b'), g = c.getContext('2d'); box.className = 'xp'; box.setAttribute('aria-hidden', 'true'); box.append(c, n); nav.append(box);
  let cur = -1, raf = 0; const goal = () => { const m = document.documentElement.scrollHeight - innerHeight; return m > 0 ? Math.max(0, Math.min(1, scrollY / m)) : 0; };
  const paint = v => {
    const W = c.width = Math.floor(nav.clientWidth / 2), f = Math.round((W - 2) * v), r = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(x, y, w, h); }; c.style.width = W * 2 + 'px';
    c.height = 5; r(1, 0, W - 2, 5, '#0a1408'); r(0, 1, W, 3, '#0a1408'); r(1, 1, W - 2, 3, '#26371f'); r(1, 1, W - 2, 1, '#1a2716'); if (f > 0) { r(1, 1, f, 3, '#5fbf2a'); r(1, 1, f, 1, '#c8ff8a'); r(1, 3, f, 1, '#37801a'); r(f, 1, 1, 3, '#efffd0'); }
    const s = W / 18; for (let i = 1; i < 18; i++) r(Math.round(i * s), 1, 1, 3, 'rgba(8,18,6,.55)');
    n.textContent = 'Y ' + String(Math.round(128 - 186 * v)).replace('-', '\u2212');
  };
  const step = () => { const t = goal(); cur = still || cur < 0 || Math.abs(t - cur) < .002 ? t : cur + (t - cur) * .22; paint(cur); raf = cur === t ? 0 : requestAnimationFrame(step); };
  const wake = () => { if (!raf) raf = requestAnimationFrame(step); }; addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake); cur = goal(); paint(cur);
}

/* ---------- pointer trail ---------- */
export function trail() {
  if (still || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const S = 3, bits = [], pal = ['#e4ccff', '#bf90ff', '#8b3dff', '#5320bd']; let c, g, on = false, px = 0, py = 0, had = false;
  const size = () => { c.width = Math.ceil(innerWidth / S); c.height = Math.ceil(innerHeight / S); c.style.width = c.width * S + 'px'; c.style.height = c.height * S + 'px'; };
  const loop = now => { g.clearRect(0, 0, c.width, c.height); for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i], a = (now - b.t) / 1000; if (a > b.d) { bits.splice(i, 1); continue; } if (a < 0) continue; g.fillStyle = pal[Math.min(3, a / b.d * 4 | 0)]; g.fillRect(Math.round(b.x + b.vx * a), Math.round(b.y + b.vy * a + 45 * a * a), b.r, b.r); } if (bits.length) requestAnimationFrame(loop); else { on = false; g.clearRect(0, 0, c.width, c.height); } };
  addEventListener('resize', () => c && size());
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return; const dx = e.clientX - px, dy = e.clientY - py, d = Math.hypot(dx, dy); if (!had) { had = true; px = e.clientX; py = e.clientY; return; } if (d < 16) return; px = e.clientX; py = e.clientY; if (bits.length > 50 || d > 400) return;
    if (!c) { [c, g] = overlay(S, 4); }
    const n = d > 45 ? 2 : 1; for (let i = 0; i < n; i++) { const u = Math.random(); bits.push({ x: (px - dx * u) / S, y: (py - dy * u) / S, vx: dx * .08 + rnd(-5, 5), vy: dy * .08 + rnd(-6, 3), r: Math.random() < .3 ? 2 : 1, t: performance.now(), d: rnd(.3, .6) }); }
    if (!on) { on = true; requestAnimationFrame(loop); }
  }, { passive: true });
}
