import { T, mk, tile, hash, glow, light } from './kit.js';
import { gem } from './scenes/join.js';
import { icon, drawIcon } from './icons.js';
import { renderForm, dropdown } from './form.js';
import { createInbox } from './inbox.js';
import { uid, QUICK, TYPES, CHECKS, ROLE_ICONS, ICON_NAMES, hasOptions, question, role, loadConfig, saveConfig, resetConfig, onChange, login, logout, hasSession, ready, onSync, isLive } from './store.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Tiny element builder. User text always goes through text nodes, never through innerHTML.
function h(tag, p = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(p)) { if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false)); return e;
}
/* ---------- pixel glyphs, 9x9 ---------- */
const GL = {
  short: '.........|.........|.........|######...|.........|#########|.........|.........|.........', long: '.........|#########|.........|#########|.........|#########|.........|#####....|.........',
  single: '..#####..|.#.....#.|#..###..#|#.#####.#|#.#####.#|#.#####.#|#..###..#|.#.....#.|..#####..', multi: '#########|#.......#|#......##|#.....###|#.#..##.#|#.####..#|#..##...#|#.......#|#########',
  drop: '#########|#.......#|#.......#|#.#####.#|#..###..#|#...#...#|#.......#|#.......#|#########', scale: '......##.|......##.|...##.##.|...##.##.|...##.##.|##.##.##.|##.##.##.|##.##.##.|##.##.##.',
  date: '.#.....#.|#########|#########|#.......#|#.#.#.#.#|#.......#|#.#.#...#|#.......#|#########', info: '#########|#########|...###...|...###...|...###...|...###...|...###...|...###...|.........',
  up: '.........|....#....|...###...|..#####..|.#######.|...###...|...###...|...###...|.........', down: '.........|...###...|...###...|...###...|.#######.|..#####..|...###...|....#....|.........',
  copy: '######...|#....#...|#..######|#..#....#|#..#....#|####....#|...#....#|...#....#|...######', bin: '...###...|#########|.........|.#######.|.#.#.#.#.|.#.#.#.#.|.#.#.#.#.|.#######.|..#####..',
  grip: '..##.##..|..##.##..|.........|..##.##..|..##.##..|.........|..##.##..|..##.##..|.........', star: '....#....|....#....|...###...|#########|.#######.|..#####..|..#####..|.##...##.|.#.....#.',
  eye: '.........|..#####..|.##...##.|##..##..#|#..####.#|##..##..#|.##...##.|..#####..|.........', out: '#####....|#........|#.....#..|#.....##.|#..######|#.....##.|#.....#..|#........|#####....',
  x: '.........|.##...##.|.###.###.|..#####..|...###...|..#####..|.###.###.|.##...##.|.........', more: '.........|.........|.........|##.###.##|##.###.##|.........|.........|.........|.........', bell: '....#....|..#####..|..#####..|.#######.|.#######.|.#######.|#########|.........|...###...', tick: '.........|........#|.......##|......##.|##...##..|.##.##...|..###....|...#.....|.........', back: '.........|...#.....|..##.....|.#######.|#########|.#######.|..##.....|...#.....|.........',
};
function glyph(n) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 9 9'); s.setAttribute('class', 'gl'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', GL[n].split('|').flatMap((r, y) => [...r].map((c, x) => c === '#' ? `M${x} ${y}h1v1h-1z` : '')).join('')); s.append(p); return s; }
const ib = (g, label, onclick, o = {}) => h('button', { type: 'button', class: 'ib', title: label, 'aria-label': label, onclick, ...o }, glyph(g));
const sw = (on, label, fn, cls = '') => { const b = h('button', { type: 'button', role: 'switch', class: 'sw ' + cls, 'aria-checked': String(!!on), 'aria-label': label }, h('i')); b.onclick = () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); fn(v); }; return b; };
function ico(n) {
  const c = icon(n); if (still) return c; let id = 0;
  queueMicrotask(() => { const host = c.closest('button,.head') || c; host.addEventListener('pointerenter', () => { if (id) return; const s = performance.now(), g = c.getContext('2d'), f = ms => { if (!c.isConnected || !host.matches(':hover')) { id = 0; drawIcon(g, n); return; } drawIcon(g, n, (ms - s) / 1000); id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); }); });
  return c;
}

/* ---------- state ---------- */
const load = () => { const c = loadConfig(); c.tickets ??= true; c.reqs ??= []; c.staff ??= []; c.quick ??= QUICK.map(q => ({ ...q })); c.roles = [...c.roles.filter(r => r.kind !== 'ticket'), ...c.roles.filter(r => r.kind === 'ticket')]; return c; };
let cfg = { roles: [] }, cur, tab = 'q', act = null, place = '';
const R = () => cfg.roles.find(r => r.id === cur), isOpen = r => r.kind === 'ticket' ? cfg.tickets : cfg.open;
let ts, dirty = false;
function status(t, bad) { const s = $('#saved'); if (s) { s.textContent = t; s.classList.toggle('bad', !!bad); } }
function flush() { clearTimeout(ts); if (!dirty) return; dirty = false; saveConfig(cfg) ? isLive() || status('Salvato') : status('Non salvato: il browser blocca la memoria del sito', true); }
function touch(pre = true) { dirty = true; status('Salvataggio'); clearTimeout(ts); ts = setTimeout(flush, 300); if (pre) preview(); }
addEventListener('pagehide', flush);
let tt; function say(text, undo) { const t = $('#toast'), b = $('button', t); $('p', t).textContent = text; b.hidden = !undo; b.onclick = () => { undo(); t.classList.remove('on'); }; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), undo ? 8000 : 2800); }
function modal(cls, ...kids) { const d = h('dialog', { class: 'dlg ' + cls }, ...kids); d.addEventListener('click', e => { if (e.target === d) d.close(); }); document.body.append(d); d.showModal(); return d; }
const ask = (title, text, ok) => new Promise(res => { const end = v => { d.remove(); res(v); }, d = modal('', h('h2', {}, title), h('p', {}, text), h('div', { class: 'row' }, h('button', { class: 'btn v', onclick: () => end(false) }, 'Annulla'), h('button', { class: 'btn', onclick: () => end(true) }, ok))); d.addEventListener('close', () => end(false)); });

/* menu: opens next to its button, arrows move, Escape closes */
function menu(anchor, items, now) {
  $('.menu')?.remove(); const m = h('div', { class: 'menu', role: 'menu' }), close = f => { m.remove(); removeEventListener('pointerdown', away, true); if (f && anchor.isConnected) anchor.focus(); }, away = e => { if (!m.contains(e.target) && !anchor.contains(e.target)) close(); };
  items.filter(Boolean).forEach(([g, label, fn]) => m.append(h('button', { type: 'button', role: 'menuitem', class: g === now ? 'now' : '', onclick: () => { close(true); fn(); } }, glyph(g), label)));
  m.onkeydown = e => { const b = $$('button', m), i = b.indexOf(document.activeElement); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); b[(i + (e.key === 'ArrowDown' ? 1 : -1) + b.length) % b.length].focus(); } else if (e.key === 'Escape') { e.stopPropagation(); close(true); } else if (e.key === 'Tab') close(); };
  document.body.append(m); const r = anchor.getBoundingClientRect(), w = m.offsetWidth, H = m.offsetHeight; m.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + 'px'; m.style.top = Math.max(8, r.bottom + H + 8 > innerHeight ? r.top - H - 4 : r.bottom + 4) + 'px';
  ($('.now', m) || $('button', m)).focus({ preventScroll: true }); addEventListener('pointerdown', away, true);
}
addEventListener('scroll', () => $('.menu')?.remove(), { passive: true });

/* Pointer sorting. Siblings are moved around the dragged item, so it never leaves the document. */
function sortable(list, handle, done) {
  list.addEventListener('pointerdown', e => {
    const hd = e.target.closest(handle); if (!hd || e.button) return; const it = [...list.children].find(c => c.contains(hd)); if (!it) return; e.preventDefault(); e.stopPropagation();
    const from = [...list.children].indexOf(it); let y0 = e.pageY, cy = e.clientY, raf; it.classList.add('drag');
    const place = () => {
      const py = cy + scrollY; it.style.transform = `translateY(${py - y0}px)`; const r = it.getBoundingClientRect(), p = it.previousElementSibling, n = it.nextElementSibling, top = it.offsetTop, mid = e => { const q = e.getBoundingClientRect(); return q.top + q.height / 2; };
      if (p && r.top < mid(p)) it.after(p); else if (n && r.bottom > mid(n)) it.before(n); else return; y0 += it.offsetTop - top; it.style.transform = `translateY(${py - y0}px)`;
    };
    const move = e => { cy = e.clientY; place(); }, tick = () => { const d = cy < 90 ? -9 : cy > innerHeight - 70 ? 9 : 0; if (d) { scrollBy({ top: d, behavior: 'instant' }); place(); } raf = requestAnimationFrame(tick); };
    const end = () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); it.classList.remove('drag'); it.style.transform = ''; const to = [...list.children].indexOf(it); if (to !== from) done(from, to); };
    raf = requestAnimationFrame(tick); addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  });
}
const shift = (a, i, j) => { if (j < 0 || j >= a.length) return false; a.splice(j, 0, a.splice(i, 1)[0]); return true; };

/* ---------- sidebar ---------- */
const kindOf = r => r.kind === 'ticket' ? 'ticket' : 'job', group = k => cfg.roles.filter(r => kindOf(r) === k);
const GR = { job: ['open', 'Candidature', 'aperte', 'chiuse', 'Nuovo ruolo'], ticket: ['tickets', 'Ticket', 'aperti', 'chiusi', 'Nuovo ticket'] };
function iconSearch() {
  const none = h('p', { class: 'nomatch', hidden: true }, 'Nessuna icona con questo nome.');
  return h('div', { class: 'icq' }, h('input', { type: 'search', placeholder: 'Cerca un’icona', 'aria-label': 'Cerca un’icona', oninput: e => {
    const v = e.target.value.trim().toLowerCase(), all = [...e.target.closest('fieldset').querySelectorAll('.icons button')]; all.forEach(b => { b.hidden = !b.title.toLowerCase().includes(v); }); none.hidden = all.some(b => !b.hidden);
  } }), none);
}
function moveRole(kind, i, j) { const g = group(kind); if (!shift(g, i, j)) return; cfg.roles = kind === 'job' ? [...g, ...group('ticket')] : [...group('job'), ...g]; touch(false); side(); }
const go = id => { cur = id; act = null; side(); main(); scrollTo(0, 0); };
function item(r, kind, i, n) {
  return h('li', { class: r.id === cur ? 'cur' : '' }, h('span', { class: 'grip rg', 'aria-hidden': 'true' }, glyph('grip')),
    h('button', { type: 'button', class: 'pick', 'data-role': r.id, 'aria-current': r.id === cur ? 'true' : null, onclick: () => { go(r.id); $(`[data-role="${r.id}"]`)?.focus({ preventScroll: true }); } }, ico(r.icon), h('span', { class: 'nm' }, r.name || 'Senza nome'), inbox.fresh(r.id) ? h('em', { title: 'Da leggere' }, inbox.fresh(r.id)) : null),
    sw(r.on, `${r.name} visibile sul sito`, v => { r.on = v; touch(false); side(); head(); $(`[data-role="${r.id}"]`).parentNode.querySelector('.sw').focus(); }),
    ib('more', `Azioni per ${r.name}`, e => menu(e.currentTarget, [i > 0 && ['up', 'Sposta su', () => moveRole(kind, i, i - 1)], i < n - 1 && ['down', 'Sposta giù', () => moveRole(kind, i, i + 1)], ['copy', 'Duplica', () => dupRole(r)], ['bin', 'Elimina', () => delRole(r)]])));
}
// In Centrale the sidebar lists the forms as a filter, in Moduli it is the editor's list.
function sideInbox() {
  const f = document.activeElement?.closest?.('#groups [data-role]')?.dataset.role, one = (id, name, pic, n) => h('li', { class: inbox.form() === id ? 'cur' : '' }, h('button', { type: 'button', class: 'pick', 'data-role': id, 'aria-pressed': String(inbox.form() === id), onclick: () => inbox.pick(id) }, ico(pic), h('span', { class: 'nm' }, name || 'Senza nome'), n ? h('em', { title: 'Da leggere' }, n) : null));
  $('#groups').replaceChildren(h('ul', { class: 'roles' }, one('', 'Tutti i moduli', 'bell', inbox.unread())), ...Object.entries(GR).map(([k, [, title]]) => { const g = group(k); return g.length ? h('section', { class: 'grp', 'aria-label': title }, h('h2', { class: 'gt' }, title), h('ul', { class: 'roles' }, g.map(r => one(r.id, r.name, r.icon, inbox.fresh(r.id))))) : ''; }));
  if (f !== undefined) $(`#groups [data-role="${f}"]`)?.focus({ preventScroll: true });
}
function counts() { const n = inbox.unread(), b = $('#unread'); b.textContent = n; b.hidden = !n; $('#go-inbox').setAttribute('aria-label', n ? `Centrale, ${n} da leggere` : 'Centrale'); document.title = (n && inside ? `(${n}) ` : '') + 'Pannello staff, ShyneMC'; if (place === 'inbox') sideInbox(); }
function side() {
  counts(); if (place !== 'forms') return;
  const y = $$('#groups ul').map(u => u.scrollLeft);
  $('#groups').replaceChildren(...Object.entries(GR).map(([k, [key, title, yes, no, add]]) => {
    const g = group(k), on = cfg[key], ul = h('ul', { class: 'roles' }, g.map((r, i) => item(r, k, i, g.length))); sortable(ul, '.rg', (a, b) => moveRole(k, a, b));
    return h('section', { class: 'grp' + (on ? ' on' : ''), 'aria-label': title }, h('div', { class: 'master' }, h('span', { class: 'lamp' }), h('div', {}, h('b', {}, `${title} ${on ? yes : no}`), h('small', {}, on ? `${g.filter(r => r.on).length} su ${g.length} visibili` : 'Nascoste sul sito'.replace('Nascoste', k === 'job' ? 'Nascoste' : 'Nascosti'))), sw(on, title + ' ' + yes, v => { cfg[key] = v; touch(false); side(); head(); $(`[data-k=${k}] .sw`)?.focus(); }, 'big')), ul, h('button', { type: 'button', class: 'newr', onclick: () => newRole(k) }, add));
  }));
  $$('#groups .grp').forEach((s, i) => { s.querySelector('.master').dataset.k = Object.keys(GR)[i]; }); $$('#groups ul').forEach((u, i) => u.scrollLeft = y[i] || 0);
}
function newRole(kind) { const r = role({ kind, ...(kind === 'ticket' ? { thanks: 'Lo staff ti risponderà appena possibile.' } : {}) }); cfg.roles.push(r); cfg.roles = [...group('job'), ...group('ticket')]; tab = 's'; touch(); go(r.id); const n = $('#rname'); n.focus(); n.select(); }
function dupRole(r) { const s = structuredClone(r); s.id = uid(); s.name = s.name.slice(0, 32) + ' (copia)'; s.on = false; s.questions.forEach(q => q.id = uid()); cfg.roles.splice(cfg.roles.indexOf(r) + 1, 0, s); touch(); go(s.id); say('Copia creata. È spenta finché non la attivi.'); }
function delRole(r) { const i = cfg.roles.indexOf(r); cfg.roles.splice(i, 1); touch(); if (cur === r.id) go(cfg.roles[Math.min(i, cfg.roles.length - 1)]?.id); else side(); say(`${r.name} eliminato`, () => { cfg.roles.splice(i, 0, r); touch(); go(r.id); }); }

/* ---------- main frame ---------- */
const TABS = { q: 'Domande', s: 'Impostazioni' };
function head() {
  const r = R(), el = $('#head'); if (!el || !r) return; const k = kindOf(r);
  const n = inbox.count(r.id);
  el.replaceChildren(h('div', { class: 'head' }, ico(r.icon), h('div', { class: 'hdt' }, h('h1', {}, r.name || 'Senza nome'), h('span', { class: r.on && isOpen(r) ? 'st on' : 'st' }, !isOpen(r) ? `${GR[k][1]} ${GR[k][3]}` : r.on ? 'Visibile sul sito' : 'Non visibile sul sito')), h('span', { id: 'saved', role: 'status' }, 'Salvato'), h('button', { type: 'button', class: 'btn v pvb', onclick: openPreview }, 'Anteprima'), h('a', { class: 'btn v', href: r.kind === 'ticket' ? '../#aiuto' : '../#candidature', target: '_blank', rel: 'noopener' }, 'Vedi il sito')),
    n ? h('a', { class: 'lk got', href: '#centrale', onclick: () => inbox.filter(r.id) }, n === 1 ? 'Vedi 1 risposta' : `Vedi le ${n} risposte`) : '',
    h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Sezioni del modulo' }, Object.entries(TABS).map(([k, l]) => h('button', { type: 'button', role: 'tab', id: 'tab-' + k, 'aria-controls': 'pane', 'aria-selected': String(k === tab), tabindex: k === tab ? 0 : -1, onclick: () => { tab = k; main(); $('#tab-' + k).focus({ preventScroll: true }); }, onkeydown: e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') $('#tab-' + (k === 'q' ? 's' : 'q')).click(); } }, l))));
}
function main() {
  const m = $('#main'), r = R(); $('#app').dataset.tab = r ? tab : 'none';
  if (!r) { m.replaceChildren(h('div', { class: 'empty' }, ico('guild'), h('h2', {}, 'Nessun modulo'), h('p', {}, 'Crea il primo ruolo per iniziare a ricevere candidature.'), h('button', { class: 'btn', onclick: () => newRole('job') }, 'Nuovo ruolo'), h('button', { class: 'btn v', onclick: restore }, 'Ripristina i moduli iniziali'))); preview(); return; }
  m.replaceChildren(h('header', { id: 'head' }), h('div', { id: 'pane', role: 'tabpanel', 'aria-labelledby': 'tab-' + tab })); head(); ({ q: paneQ, s: paneS })[tab](); preview();
}
let pt, pf; function preview() { clearTimeout(pt); pt = setTimeout(() => { const r = R(), box = $('#pv'), y = box.scrollTop; pf?.destroy?.(); pf = null; box.replaceChildren(); if (!r || place !== 'forms' || innerWidth < 1280) return; pf = renderForm(box, structuredClone(r), { preview: true }); box.scrollTop = y; }, 160); }
addEventListener('resize', preview);
function openPreview() { const box = h('div', { class: 'pvd' }), d = modal('wide', h('div', { class: 'dh' }, h('h2', {}, 'Anteprima'), ib('x', 'Chiudi anteprima', () => d.close())), box), f = renderForm(box, structuredClone(R()), { preview: true }); d.addEventListener('close', () => { f?.destroy?.(); d.remove(); }); }

/* ---------- questions ---------- */
const field = (label, input, cls = '', hint) => h('label', { class: 'f ' + cls }, h('span', {}, label), hint ? h('small', {}, hint) : null, input);
const grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 4 + 'px'; };
function text(o, k, p = {}, after) { const t = h(p.area ? 'textarea' : 'input', { value: o[k], rows: p.area ? p.rows || 1 : null, maxlength: 2000, ...p, area: null }); t.addEventListener('input', () => { o[k] = t.value; if (p.area) grow(t); touch(); after?.(t.value); }); if (p.area) requestAnimationFrame(() => t.isConnected && grow(t)); return t; }
const num = (o, k, p = {}) => { const t = h('input', { type: 'number', inputmode: 'numeric', value: o[k] || '', placeholder: 'Nessuno', min: 0, ...p }); t.addEventListener('input', () => { o[k] = Math.max(0, Math.floor(+t.value || 0)); touch(); }); return t; };
const pick = (o, k, entries, after, p) => { return dropdown({ id: 'd' + uid(), 'aria-label': p }, entries.map(([, text]) => ({ text })), entries.findIndex(e => String(e[0]) === String(o[k])), i => { const v = entries[i][0]; o[k] = typeof o[k] === 'number' ? +v : v; touch(); after?.(); }); };

function paneQ() {
  const r = R(); $('#pane').replaceChildren(h('ol', { id: 'qs' }), h('div', { class: 'add', role: 'toolbar', 'aria-label': 'Aggiungi una domanda' }, h('b', {}, 'Aggiungi'), Object.entries(TYPES).map(([k, l]) => h('button', { type: 'button', title: l, 'aria-label': 'Aggiungi ' + l.toLowerCase(), onclick: () => addQ(k) }, glyph(k), h('span', {}, l)))));
  sortable($('#qs'), '.qg', (a, b) => { shift(r.questions, a, b); touch(); drawQ(); }); drawQ();
}
function addQ(type) { const r = R(), at = r.questions.findIndex(q => q.id === act), q = question(type); r.questions.splice(at < 0 ? r.questions.length : at + 1, 0, q); act = q.id; touch(); drawQ('.qt'); }
function drawQ(focus) {
  const r = R(), list = $('#qs'); if (!list) return;
  list.replaceChildren(...(r.questions.length ? r.questions.map((q, i) => q.id === act ? edit(q, i, r) : brief(q)) : [h('li', { class: 'none' }, 'Nessuna domanda. Scegli un tipo dalla barra qui sotto.')]));
  if (focus) { const c = $('.qc.on', list), f = c && $(focus, c); if (f) { $$('textarea', c).forEach(grow); f.focus({ preventScroll: true }); c.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); } }
}
const brief = q => h('li', { class: 'qc' }, h('span', { class: 'grip qg', 'aria-hidden': 'true' }, glyph('grip')), h('button', { type: 'button', class: 'open', onclick: () => { act = q.id; drawQ('.qt'); } }, h('span', { class: q.title ? 't' : 't mute' }, q.title || (q.type === 'info' ? 'Testo senza titolo' : 'Domanda senza titolo'), q.req && q.type !== 'info' ? h('i', { class: 'req', title: 'Obbligatoria' }, ' *') : null), h('span', { class: 'ty' }, glyph(q.type), TYPES[q.type], hasOptions(q.type) ? h('small', {}, `${q.options.length + (q.other ? 1 : 0)} ${q.options.length + (q.other ? 1 : 0) === 1 ? 'opzione' : 'opzioni'}`) : null)));
function edit(q, i, r) {
  const n = r.questions.length, tb = h('button', { type: 'button', class: 'tb', 'aria-haspopup': 'menu', 'aria-label': 'Tipo: ' + TYPES[q.type], onclick: () => menu(tb, Object.entries(TYPES).map(([k, l]) => [k, l, () => { q.type = k; if (hasOptions(k) && !q.options.length) q.options = ['Opzione 1']; if (k === 'info') q.req = false; touch(); drawQ('.tb'); }]), q.type) }, glyph(q.type), TYPES[q.type], glyph('down'));
  const step = d => { shift(r.questions, i, i + d); touch(); drawQ(d < 0 ? (i > 1 ? '[data-up]' : '[data-dn]') : (i < n - 2 ? '[data-dn]' : '[data-up]')); };
  return h('li', { class: 'qc on' }, h('span', { class: 'grip qg', 'aria-hidden': 'true' }, glyph('grip')),
    h('div', { class: 'top' }, text(q, 'title', { area: true, class: 'qt', placeholder: q.type === 'info' ? 'Titolo' : 'Scrivi la domanda', 'aria-label': q.type === 'info' ? 'Titolo' : 'Testo della domanda', onkeydown: e => { if (e.key === 'Enter') e.preventDefault(); } }), tb),
    text(q, 'help', { area: true, class: 'qh', placeholder: q.type === 'info' ? 'Testo' : 'Descrizione (facoltativa)', 'aria-label': 'Descrizione' }), body(q),
    h('div', { class: 'foot' }, q.type === 'info' ? null : h('div', { class: 'rq' }, sw(q.req, 'Obbligatoria', v => { q.req = v; touch(); }), 'Obbligatoria'), h('span', { class: 'sp' }), ib('up', 'Sposta su', () => step(-1), { disabled: i === 0, 'data-up': true }), ib('down', 'Sposta giù', () => step(1), { disabled: i === n - 1, 'data-dn': true }),
      ib('copy', 'Duplica', () => { const c = structuredClone(q); c.id = uid(); r.questions.splice(i + 1, 0, c); act = c.id; touch(); drawQ('.qt'); }), ib('bin', 'Elimina', () => { r.questions.splice(i, 1); act = r.questions[Math.min(i, r.questions.length - 1)]?.id; touch(); drawQ('.qt'); say('Domanda eliminata', () => { r.questions.splice(i, 0, q); tab = 'q'; touch(); cur = r.id; act = q.id; side(); main(); }); })));
}
function body(q) {
  if (hasOptions(q.type)) return options(q);
  if (q.type === 'short') return h('div', { class: 'opx' }, field('Controllo', pick(q, 'check', Object.entries(CHECKS), () => drawQ('.dd'), 'Controllo')), field(q.check === 'number' ? 'Valore minimo' : 'Caratteri minimi', num(q, 'min')), field(q.check === 'number' ? 'Valore massimo' : 'Caratteri massimi', num(q, 'limit')));
  if (q.type === 'long') return h('div', { class: 'opx' }, field('Caratteri minimi', num(q, 'min')), field('Caratteri massimi', num(q, 'limit')));
  if (q.type === 'scale') return h('div', { class: 'opx' }, field('Da', pick(q, 'from', [[0, '0'], [1, '1']], null, 'Da')), field('A', pick(q, 'to', [2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => [v, String(v)]), null, 'A')), field('Etichetta minimo', text(q, 'low', { placeholder: 'Per niente' })), field('Etichetta massimo', text(q, 'high', { placeholder: 'Moltissimo' })));
  if (q.type === 'date') return h('p', { class: 'quiet' }, 'Chi compila sceglie una data dal calendario.'); return null;
}
function options(q) {
  const redraw = i => { touch(); drawQ(`.ol li:nth-child(${i + 1}) input`); };
  const ol = h('ol', { class: 'ol' }, q.options.map((o, i) => {
    const t = h('input', { value: o, maxlength: 300, 'aria-label': `Opzione ${i + 1}`, placeholder: `Opzione ${i + 1}`, oninput: () => { q.options[i] = t.value; touch(); },
      onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); q.options.splice(i + 1, 0, ''); redraw(i + 1); } else if (e.key === 'Backspace' && !t.value && q.options.length > 1) { e.preventDefault(); q.options.splice(i, 1); redraw(Math.max(0, i - 1)); } else if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); const j = i + (e.key === 'ArrowUp' ? -1 : 1); if (shift(q.options, i, j)) redraw(j); } },
      onpaste: e => { const l = (e.clipboardData?.getData('text') || '').split(/\r?\n/).map(s => s.trim().slice(0, 300)).filter(Boolean).slice(0, 50); if (l.length > 1) { e.preventDefault(); const all = t.selectionStart === 0 && t.selectionEnd === t.value.length, at = all ? i : i + 1; q.options.splice(at, all ? 1 : 0, ...l); redraw(at + l.length - 1); } } });
    return h('li', {}, h('span', { class: 'grip og', 'aria-hidden': 'true' }, glyph('grip')), h('span', { class: 'mk ' + q.type }, q.type === 'drop' ? i + 1 : ''), t, ib('up', 'Sposta opzione su', () => { shift(q.options, i, i - 1); redraw(i - 1); }, { disabled: i === 0 }), ib('down', 'Sposta opzione giù', () => { shift(q.options, i, i + 1); redraw(i + 1); }, { disabled: i === q.options.length - 1 }), ib('x', 'Togli opzione', () => { q.options.splice(i, 1); redraw(Math.max(0, i - 1)); }, { disabled: q.options.length < 2 }));
  }));
  sortable(ol, '.og', (a, b) => { shift(q.options, a, b); redraw(b); });
  return h('div', {}, ol, q.other ? h('div', { class: 'otx' }, h('span', { class: 'mk ' + q.type }), 'Altro, con testo libero', ib('x', 'Togli Altro', () => { q.other = false; touch(); drawQ('.addo'); })) : null,
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'lk addo', onclick: () => { q.options.push(''); redraw(q.options.length - 1); } }, 'Aggiungi opzione'), !q.other ? h('button', { type: 'button', class: 'lk', onclick: () => { q.other = true; touch(); drawQ('.addo'); } }, 'Aggiungi Altro') : null, q.type === 'multi' ? field('Scelte massime', num(q, 'max'), 'in') : null));
}

/* ---------- settings ---------- */
const save = (name, text, type) => { const u = URL.createObjectURL(new Blob([text], { type })), a = h('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000); };
function paneS() {
  const r = R(), sync = () => { side(); $('#head h1').textContent = r.name || 'Senza nome'; }, reqs = { t: cfg.reqs.join('\n') }, rq = h('textarea', { value: reqs.t, rows: 6, oninput: () => { cfg.reqs = rq.value.split('\n').map(s => s.trim().slice(0, 160)).filter(Boolean).slice(0, 20); touch(false); } });
  const st = h('textarea', { value: cfg.staff.join('\n'), rows: 4, oninput: () => { cfg.staff = [...new Set(st.value.split('\n').map(s => s.trim().slice(0, 30)).filter(Boolean))].slice(0, 50); touch(false); } }), quick = h('div', { class: 'qks' });
  const drawQuick = focus => { quick.replaceChildren(...cfg.quick.map((q, i) => h('div', { class: 'qk' }, h('input', { value: q.title, maxlength: 40, placeholder: 'Titolo', 'aria-label': `Titolo della risposta ${i + 1}`, oninput: e => { q.title = e.target.value; touch(false); } }), ib('x', `Togli la risposta ${i + 1}`, () => { cfg.quick.splice(i, 1); touch(false); drawQuick(); $('.addq').focus(); }), h('textarea', { value: q.text, rows: 2, maxlength: 1000, placeholder: 'Testo', 'aria-label': `Testo della risposta ${i + 1}`, oninput: e => { q.text = e.target.value; touch(false); } }))), cfg.quick.length < 30 ? h('button', { type: 'button', class: 'lk addq', onclick: () => { cfg.quick.push({ title: '', text: '' }); touch(false); drawQuick(true); } }, 'Aggiungi risposta') : ''); if (focus) $$('.qk input', quick).at(-1).focus(); }; drawQuick();
  $('#pane').replaceChildren(h('section', { class: 'set' }, h('h2', {}, r.kind === 'ticket' ? 'Questo ticket' : 'Questo ruolo'), field('Nome', text(r, 'name', { id: 'rname', maxlength: 40 }, sync)),
    h('fieldset', {}, h('legend', {}, 'Icona'), iconSearch(), h('div', { class: 'icons' }, ROLE_ICONS.map(n => h('button', { type: 'button', title: ICON_NAMES[n], 'aria-pressed': String(r.icon === n), 'aria-label': ICON_NAMES[n], onclick: () => { r.icon = n; touch(); side(); head(); paneS(); $('.icons [aria-pressed=true]').focus(); } }, ico(n))))),
    field('Descrizione in bacheca', text(r, 'desc', { area: true, maxlength: 160 })), field('Introduzione del questionario', text(r, 'intro', { area: true, rows: 2 })), field('Messaggio dopo l’invio', text(r, 'thanks', { area: true, rows: 2 })), h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn v', onclick: () => dupRole(r) }, 'Duplica'), h('button', { type: 'button', class: 'btn red', onclick: () => delRole(r) }, 'Elimina'))),
    h('section', { class: 'set' }, h('h2', {}, 'Tutto il sito'), field('Requisiti per candidarsi', rq, '', 'Uno per riga.'), field('Avviso quando le candidature sono chiuse', text(cfg, 'notice', { area: true, rows: 2, maxlength: 300 })),
      field('Nomi dello staff', st, '', 'Uno per riga. Compaiono in Centrale per assegnare le richieste.'), h('fieldset', {}, h('legend', {}, 'Risposte pronte'), h('p', { class: 'quiet' }, '{nome} diventa il nome di chi ha scritto.'), quick),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn v', onclick: () => { save('shynemc-moduli.json', JSON.stringify(cfg, null, 2), 'application/json'); say('Moduli esportati'); } }, 'Esporta moduli'), h('button', { type: 'button', class: 'btn v', onclick: importJson }, 'Importa moduli'), h('button', { type: 'button', class: 'btn v', onclick: restore }, 'Ripristina iniziali'))));
}
async function restore() { if (cfg.roles.length && !await ask('Ripristinare i moduli iniziali?', 'Ruoli, ticket e domande attuali vengono sostituiti. Le risposte ricevute restano.', 'Ripristina')) return; swap(resetConfig(), 'Moduli iniziali ripristinati'); }
function swap(c, msg) { const old = cfg; const put = x => { cfg = x; touch(); if (!cfg.roles.some(r => r.id === cur)) cur = cfg.roles[0]?.id; act = null; side(); main(); }; put(c); say(msg, () => put(old)); }
// Imported files are untrusted: keep only known keys with the right type.
function clean(c) {
  if (!c || !Array.isArray(c.roles) || !c.roles.length || c.roles.length > 50) return null; const s = (v, n = 2000) => typeof v === 'string' ? v.slice(0, n) : '', n = (v, d = 0) => Number.isFinite(+v) ? Math.max(0, Math.floor(+v)) : d, ids = new Set(), id = v => { const k = typeof v === 'string' && /^[\w-]{1,40}$/.test(v) && !ids.has(v) ? v : uid(); ids.add(k); return k; };
  if (!c.roles.every(r => r && typeof r.name === 'string' && Array.isArray(r.questions) && r.questions.length <= 200 && r.questions.every(q => q && Object.hasOwn(TYPES, q.type)))) return null;
  const roles = c.roles.map(r => role({ id: id(r.id), kind: kindOf(r), name: s(r.name, 40), icon: ROLE_ICONS.includes(r.icon) ? r.icon : 'event', desc: s(r.desc, 160), on: r.on === true, intro: s(r.intro), thanks: s(r.thanks), questions: r.questions.map(q => question(q.type, { id: id(q.id), title: s(q.title), help: s(q.help), req: q.req === true && q.type !== 'info', options: Array.isArray(q.options) && q.options.length ? q.options.slice(0, 100).map(o => s(String(o), 300)) : hasOptions(q.type) ? ['Opzione 1'] : [], other: q.other === true, max: n(q.max), check: Object.hasOwn(CHECKS, q.check) ? q.check : 'none', min: n(q.min), limit: n(q.limit), from: n(q.from, 1) ? 1 : 0, to: Math.min(10, Math.max(2, n(q.to, 5))), low: s(q.low), high: s(q.high) })) }));
  return { open: c.open !== false, tickets: c.tickets !== false, notice: s(c.notice, 300), reqs: Array.isArray(c.reqs) ? c.reqs.slice(0, 20).map(v => s(v, 160)).filter(Boolean) : [], staff: Array.isArray(c.staff) ? [...new Set(c.staff.map(v => s(v, 30).trim()).filter(Boolean))].slice(0, 50) : cfg.staff, quick: Array.isArray(c.quick) ? c.quick.slice(0, 30).map(q => ({ title: s(q?.title, 40), text: s(q?.text, 1000) })) : cfg.quick, roles: [...roles.filter(r => r.kind === 'job'), ...roles.filter(r => r.kind === 'ticket')] };
}
function importJson() { const f = h('input', { type: 'file', accept: '.json,application/json' }); f.onchange = async () => { const file = f.files[0]; if (!file) return; let c = null; try { if (file.size < 2e6) c = clean(JSON.parse(await file.text())); } catch { /* reported below */ } if (!c) return say('File non valido: scegli un JSON esportato da questo pannello.'); if (await ask('Importare i moduli?', `Moduli nel file: ${c.roles.length}. Sostituiscono quelli attuali.`, 'Importa')) swap(c, 'Moduli importati'); }; f.click(); }

/* ---------- places: Centrale and Moduli ---------- */
let inside = false;
const inbox = createInbox($('#inbox'), { h, glyph, ib, ico, menu, say, modal, save, counts, cfg: () => cfg, saveCfg: () => touch(false), edit: id => { cur = id; tab = 'q'; act = null; location.hash = '#moduli'; } });
function route() {
  if (!inside) return; const next = location.hash === '#moduli' ? 'forms' : 'inbox', moved = next !== place; place = next; $('#app').dataset.place = place; $('#main').hidden = place !== 'forms';
  $$('.places a').forEach(a => { a.hash === (place === 'forms' ? '#moduli' : '#centrale') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  if (place === 'forms') { inbox.hide(); side(); main(); } else { flush(); inbox.show(); } if (moved) scrollTo(0, 0);
}
addEventListener('hashchange', route);
onChange(k => {
  if (!inside) return; if (k === 'answers') { inbox.refresh(); if (place === 'forms') { side(); head(); } return; }
  if (dirty) return; const c = load(); if (JSON.stringify(c) === JSON.stringify(cfg)) return; cfg = c; if (!R()) cur = cfg.roles[0]?.id; if (place === 'forms') { side(); main(); } else inbox.redraw();
});
const note = $('#note'); if (isLive()) note.textContent = 'Collegato al server';
onSync((s, msg) => {
  if (!inside) return; if (s === 'error' && msg === 'session') { inside = false; document.querySelectorAll('dialog,.menu').forEach(d => d.remove()); shutDoors('Sessione scaduta. Accedi di nuovo.'); return; }
  const t = s === 'saving' ? 'Salvataggio' : s === 'saved' ? 'Salvato' : 'Non salvato'; status(t, s === 'error'); if (isLive()) { note.textContent = t; note.classList.toggle('bad2', s === 'error'); } if (s === 'error') say(msg);
});

/* ---------- vault ---------- */
const vault = $('#vault'), app = $('#app'), lock = $('#lock'), lg = lock.getContext('2d');
let mode = 'idle', since = 0, S = 3, ps = [], vr = 0;
function door(c, side) {
  const W = Math.ceil(innerWidth / 2 / S) + 1, H = Math.ceil(innerHeight / S), g = c.getContext('2d'), P = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(side ? x : W - x - w, y, w, h); }; c.width = W; c.height = H; c.style.width = W * S + 'px'; c.style.height = H * S + 'px';
  for (let y = 0; y < H; y += T) for (let x = 0; x < W + T; x += T) tile(g, 'vStone', side ? x : W - T - x, y, hash(x, y, side) * 4 | 0); g.fillStyle = 'rgba(30,14,64,.5)'; g.fillRect(0, 0, W, H);
  // x is measured from the seam, so both halves mirror
  const gold = (x, y, w, h) => { P(x, y, w, h, '#c07f12'); P(x, y, w, 1, '#ffe58f'); P(x, y + 1, w, 2, '#ffc52e'); P(x, y + h - 2, w, 2, '#7a4508'); }, rivet = (x, y) => { P(x, y, 5, 5, '#7a4508'); P(x, y, 4, 4, '#ffc52e'); P(x + 1, y + 1, 2, 1, '#fff3bf'); };
  const slab = (x, y, w, h) => { P(x - 2, y - 2, w + 4, h + 4, '#0d0428'); g.save(); g.beginPath(); g.rect(side ? x : W - x - w, y, w, h); g.clip(); for (let j = 0; j < h; j += T) for (let i = 0; i < w; i += T) tile(g, 'obsidian', side ? x + i : W - x - i - T, y + j, hash(i, j, 9) * 4 | 0); g.restore(); P(x, y, w, 2, 'rgba(200,160,255,.35)'); P(x, y, 2, h, 'rgba(200,160,255,.18)'); P(x, y + h - 3, w, 3, 'rgba(8,2,20,.6)'); P(x + w - 3, y, 3, h, 'rgba(8,2,20,.45)'); [[4, 4], [w - 9, 4], [4, h - 9], [w - 9, h - 9]].forEach(([a, b]) => rivet(x + a, y + b)); };
  const n = Math.max(3, Math.round(H / 84)), sh = H / n, sw = Math.round(Math.max(70, Math.min(150, W * .5))); for (let j = 0; j < n; j++) for (let x = 14; x < W; x += sw + 18) slab(x, Math.round(j * sh + 13), sw, Math.round(sh - 26));
  for (let j = 0; j <= n; j++) { const y = Math.round(j * sh) - 5; gold(0, y, W, 10); for (let x = 8; x < W; x += 26) rivet(x, y + 2); }
  P(0, 0, 8, H, '#241052'); P(0, 0, 1, H, '#06020f'); P(1, 0, 2, H, '#7b52c9'); P(6, 0, 2, H, '#0d0428');
  const lr = lock.getBoundingClientRect(), ly = (lr.top + lr.height / 2) / S; light(g, W, H, { sources: [[side ? 2 : W - 3, ly, [1.5, 1.25, 1.6]], [side ? 2 : W - 3, H * .72, [.8, .6, .9]], [side ? W - 24 : 24, H * .2, [.9, .62, .35]]], floor: [.24, .17, .36], air: .972 });
}
const GEM = [0, 1].map(k => { const c = mk(48, 48), g = c.getContext('2d'); gem(g, 24, 25, 21, 24, Math.PI); gem(g, 24, 25, 21, 24, 0); if (k) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(230,24,50,.6)'; g.fillRect(0, 0, 48, 48); } return c; });
const RING = mk(72, 72); { const g = RING.getContext('2d'); for (let y = -34; y <= 34; y++) for (let x = -34; x <= 34; x++) { const d = Math.hypot(x, y); if (d > 33.5 || d < 24) continue; const u = (y - x * .5) / 34; g.fillStyle = d > 32 || d < 25.4 ? '#5e3305' : u < -.45 ? '#ffe58f' : u < .1 ? '#ffc52e' : u < .6 ? '#c9820c' : '#8a4c06'; g.fillRect(36 + x, 36 + y, 1, 1); } }
function drawLock(t) {
  const e = t - since, g = lg, bad = mode === 'bad' && e < .9, open = mode === 'open'; g.clearRect(0, 0, 112, 104);
  glow(g, 56, 52, 50, bad ? '#ff3048' : open ? '#e7c6ff' : '#8b3dff', open ? .9 : bad ? .5 + Math.sin(e * 40) * .3 : .34 + Math.sin(t * 2) * .08); g.drawImage(RING, 20, 16);
  const a = open ? Math.min(1, e / .6) * Math.PI / 2 : 0; for (let i = 0; i < 4; i++) { const q = a + i * Math.PI / 2 + .785, X = Math.round(56 + Math.cos(q) * 29), Y = Math.round(52 + Math.sin(q) * 29); g.fillStyle = '#5e3305'; g.fillRect(X - 3, Y - 3, 6, 6); g.fillStyle = '#fff3bf'; g.fillRect(X - 2, Y - 2, 3, 3); }
  g.drawImage(GEM[bad ? 1 : 0], 32, 28); if (open) { g.globalAlpha = Math.min(.9, e * 1.4); g.globalCompositeOperation = 'lighter'; g.drawImage(GEM[0], 32, 28); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
}
function sparks(dt, t) {
  const c = $('#sparks'), g = c.getContext('2d'), W = c.width, H = c.height; g.clearRect(0, 0, W, H); if (mode !== 'open') return; const e = t - since, r = lock.getBoundingClientRect(), x = W / 2, y = (r.top + r.height / 2) / S;
  if (e < 1.1) { g.save(); g.globalCompositeOperation = 'lighter'; g.translate(x, y); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + e * .5, k = Math.min(1, Math.max(0, e - .15 - (i % 4) * .05) * 2.6) * (1.1 - e), L = Math.max(W, H) * k; g.fillStyle = i % 3 ? 'rgba(150,80,255,.3)' : 'rgba(255,226,255,.34)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - .035) * L, Math.sin(a - .035) * L); g.lineTo(Math.cos(a + .035) * L, Math.sin(a + .035) * L); g.fill(); } g.restore(); }
  if (e > .55 && !ps.length) for (let i = 0; i < 260; i++) { const q = Math.random() * 6.28, v = 30 + Math.random() * 150, s = 1 + (Math.random() * 3 | 0); ps.push(i % 2 ? { x, y, vx: Math.cos(q) * v, vy: Math.sin(q) * v - 40, l: .8 + Math.random(), c: ['#a45cff', '#e6ccff', '#6a25dc', '#ffc52e'][(i >> 1) % 4], s } : { x: x + (Math.random() - .5) * 8, y: Math.random() * H, vx: (Math.random() - .5) * 90, vy: Math.random() * 20, l: .7 + Math.random() * .9, c: ['#6b5a86', '#8d7bab', '#463763'][i % 3], s }); }
  for (const p of ps) { p.l -= dt; if (p.l <= 0) continue; p.vy += 130 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = Math.min(1, p.l * 2); g.fillStyle = p.c; g.fillRect(p.x | 0, p.y | 0, p.s, p.s); } g.globalAlpha = 1;
}
const now = () => performance.now() / 1000;
let prev = 0; const spin = ms => { const t = ms / 1000; drawLock(t); sparks(Math.min(.05, Math.max(0, t - prev)), t); prev = t; vr = requestAnimationFrame(spin); };
let vw = 0; function size() { S = innerWidth < 600 ? 2 : 3; vw = innerWidth; lock.style.width = 112 * S * .75 + 'px'; const s = $('#sparks'); s.width = Math.ceil(innerWidth / S); s.height = Math.ceil(innerHeight / S); door($('.door.l'), 0); door($('.door.r'), 1); drawLock(now()); }
addEventListener('resize', () => { if (!vault.hidden && (innerWidth !== vw || innerHeight > $('.door').offsetHeight)) size(); });
function closed(focus) { vault.hidden = false; app.inert = true; mode = 'idle'; ps = []; size(); if (!still && !vr) vr = requestAnimationFrame(spin); if (focus) $('#login [name=u]').focus(); }
function reveal() { vault.hidden = true; vault.classList.remove('open', 'lit'); cancelAnimationFrame(vr); vr = 0; mode = 'idle'; }
function enter() { cfg = load(); inbox.load(); inside = true; app.inert = false; if (!R()) cur = cfg.roles[0]?.id; place = ''; route(); }
function refuse(msg) { const f = $('#login'); mode = 'bad'; since = now(); $('#err').textContent = msg; f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); if (still) { drawLock(since + .02); setTimeout(() => { mode = 'idle'; drawLock(now()); }, 900); } }
// On the local demo the credentials ship with the page and protect nothing. On a live site the server checks them.
$('#login').onsubmit = async e => {
  e.preventDefault(); const f = e.target, go = $('.btn', f); if (mode === 'open' || go.disabled) return; $('#err').textContent = ''; go.disabled = true; go.textContent = 'Controllo';
  let bad = ''; try { const r = await login(f.u.value, f.p.value); if (r.ok) await ready('admin'); else bad = r.msg; } catch (e) { bad = e.message; }
  go.disabled = false; go.textContent = 'Apri il pannello'; if (bad) { refuse(bad); f.p.focus(); f.p.select(); return; }
  f.reset(); peek(false); enter(); document.activeElement?.blur(); if (still) return reveal();
  mode = 'open'; since = now(); vault.classList.add('lit'); setTimeout(() => vault.classList.add('open'), 620); setTimeout(() => { reveal(); $('.places a[aria-current]')?.focus({ preventScroll: true }); }, 2150);
};
const eye = $('#eye'), peek = v => { eye.setAttribute('aria-pressed', String(v)); eye.setAttribute('aria-label', v ? 'Nascondi password' : 'Mostra password'); $('#login [name=p]').type = v ? 'text' : 'password'; }; eye.append(glyph('eye')); eye.onclick = () => peek(eye.getAttribute('aria-pressed') !== 'true');
function shutDoors(msg = '') { inside = false; document.title = 'Pannello staff, ShyneMC'; $('#err').textContent = msg; if (still) return closed(true); vault.classList.add('open'); closed(false); void vault.offsetWidth; vault.classList.remove('open'); setTimeout(() => $('#login [name=u]').focus(), 1100); }
$('#out').append(glyph('out')); $('#out').onclick = () => { flush(); shutDoors(); logout(); };
const first = () => document.fonts.ready.then(() => closed(true));
if (hasSession()) { vault.hidden = true; ready('admin').then(enter, e => { $('#err').textContent = hasSession() ? e.message : 'Sessione scaduta. Accedi di nuovo.'; first(); }); } else first();
