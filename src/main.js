import { isoIcon } from './tex.js';
import { T, mk } from './kit.js';
import hero from './scenes/hero.js'; import sky from './scenes/sky.js'; import smp from './scenes/smp.js'; import pvp from './scenes/pvp.js';
import join from './scenes/join.js'; import rules from './scenes/rules.js'; import help from './scenes/help.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const scenes = { hero, sky, smp, pvp, join, rules, help };
let S = 2; // CSS px per art px
const mouse = { x: 0, y: 0, cx: -999, cy: -999 };
addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5; mouse.cx = e.clientX; mouse.cy = e.clientY; }, { passive: true });
document.addEventListener('pointerleave', () => { mouse.cx = mouse.cy = -999; });

/* ---------- layout ---------- */
const MASK = mk(176, 176); { const q = MASK.getContext('2d'), r = q.createRadialGradient(88, 88, 0, 88, 88, 88); r.addColorStop(0, '#000'); r.addColorStop(.45, 'rgba(0,0,0,.6)'); r.addColorStop(1, 'transparent'); q.fillStyle = r; q.fillRect(0, 0, 176, 176); }
const live = [];
function layout() {
  S = innerWidth < 600 ? (devicePixelRatio >= 2.5 ? 4 / 3 : 1.5) : innerWidth > 1700 ? 3 : 2;
  live.length = 0; const unit = T * S;
  $$('[data-scene]').forEach(el => { el.style.height = ''; el.style.height = Math.ceil(el.offsetHeight / unit) * unit + 'px'; });
  $$('[data-scene]').forEach(el => {
    const c = $('canvas', el), W = Math.ceil(el.clientWidth / S), H = Math.round(el.offsetHeight / S);
    c.width = W; c.height = H; c.style.width = W * S + 'px'; c.style.height = H * S + 'px';
    const a = $('.art', el), q = el.getBoundingClientRect(), p = a ? a.getBoundingClientRect() : q;
    const A = { x: (p.left - q.left) / S, y: (p.top - q.top) / S, w: p.width / S, h: p.height / S };
    const n = ($('.txt', el) || el).getBoundingClientRect(), N = { x: (n.left - q.left) / S, y: (n.top - q.top) / S, w: n.width / S, h: n.height / S };
    if (a) { if (A.x < W / 2 && A.x + A.w < W * .75) { A.w += A.x - 8; A.x = 8; } else if (A.x > W * .25) A.w = W - 8 - A.x; else { A.x = 0; A.w = W; } }
    // A scene returns { base, lit?, draw? }: base is the lit still image, lit the same without darkness (revealed by the cursor lamp).
    const sc = scenes[el.dataset.scene]({ W, H, A, N }), g = c.getContext('2d'), lamp = mk(176, 176), m = { x: 0, y: 0 };
    const paint = t => {
      m.x += (mouse.x - m.x) * .08; m.y += (mouse.y - m.y) * .08; g.clearRect(0, 0, W, H); sc.back && sc.back(g, t, m); if (sc.base) g.drawImage(sc.base, 0, 0);
      if (sc.lit && mouse.cx > 0) {
        const r = el.getBoundingClientRect(), x = Math.round((mouse.cx - r.left) / S), y = Math.round((mouse.cy - r.top) / S);
        if (x > -88 && y > -88 && x < W + 88 && y < H + 88) { const q = lamp.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, 176, 176); q.drawImage(sc.lit, 88 - x, 88 - y); q.globalCompositeOperation = 'destination-in'; q.drawImage(MASK, 0, 0); g.globalAlpha = .75 + Math.sin(t * 9) * .03; g.drawImage(lamp, x - 88, y - 88); g.globalAlpha = 1; }
      }
      sc.draw && sc.draw(g, t, m);
    };
    paint(0); if (!still) live.push({ el, paint });
  });
  const up = $('#above'), sc = $('#dusk'), W = Math.ceil(up.clientWidth / S), H = Math.ceil(up.offsetHeight / S); sc.width = W; sc.height = H;
  // Ordered dither between flat colours: the sky fades like old game art.
  const stops = [[0, '#170a3c'], [.18, '#251055'], [.36, '#37187a'], [.54, '#4d219b'], [.7, '#6529b5'], [.8, '#8437cb'], [.88, '#b14fd9'], [.94, '#e277d0'], [1, '#ffb0bd']].map(([p, h]) => [p, [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))]);
  const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], im = new ImageData(W, H); let k = 0;
  for (let y = 0; y < H; y++) { const v = y / H; let i = 0; while (i < stops.length - 2 && stops[i + 1][0] < v) i++; const f = (v - stops[i][0]) / (stops[i + 1][0] - stops[i][0]); for (let x = 0; x < W; x++) { const c = stops[i + (f > (BY[(y % 4) * 4 + x % 4] + .5) / 16 ? 1 : 0)][1]; im.data[k++] = c[0]; im.data[k++] = c[1]; im.data[k++] = c[2]; im.data[k++] = 255; } }
  sc.getContext('2d').putImageData(im, 0, 0);
}
let lw = 0, tm; const relayout = () => { if (innerWidth !== lw) { lw = innerWidth; layout(); } };
addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(relayout, 120); });
document.fonts.ready.then(relayout);
let last = 0; const loop = ms => { requestAnimationFrame(loop); if (ms - last < 32) return; last = ms; for (const s of live) { const r = s.el.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) s.paint(ms / 1000); } };
if (!still) requestAnimationFrame(loop);

/* ---------- interface ---------- */
const icons = { hero: ['am2', 'am1'], sky: ['grassTop', 'grassSide'], smp: ['roof', 'planks'], pvp: ['red', 'brick'], join: ['obsidian', 'am2'], rules: ['planks', 'books'], help: ['lantern', 'lantern'] };
$$('.hotbar a').forEach(a => a.prepend(isoIcon(...icons[a.dataset.k], 64)));
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) $$('.hotbar a').forEach(a => a.dataset.k === e.target.dataset.scene ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }), { rootMargin: '-50% 0px -50% 0px' });
$$('[data-scene]').forEach(s => seen.observe(s));
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,textarea,[role=tab]')) return; const a = $$('.hotbar a')[+e.key - 1]; if (a) a.click(); });

let tt; const toast = $('#toast'); toast.prepend(isoIcon('gold', 'gold', 64));
const say = (a, b) => { $('b', toast).textContent = a; $('span', toast).textContent = b; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 2600); };
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* file:// and older browsers */ }
  const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* reported below */ } t.remove(); return ok;
}
$$('[data-copy]').forEach(b => b.addEventListener('click', async () => { const ok = await copy(b.dataset.copy); b.focus(); ok ? say(b.dataset.done, b.dataset.copy) : say('Copia non riuscita', 'Seleziona il testo e copialo a mano'); }));
const tabs = $$('[role=tab]'), sel = t => tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
tabs.forEach((t, i) => { t.addEventListener('click', () => sel(t)); t.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = tabs[(i + 1) % 2]; sel(n); n.focus(); } }); });
