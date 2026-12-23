import { T, mk, tile, hash, glow, light } from './kit.js';
import { gem } from './scenes/join.js';
import { icon, drawIcon } from './icons.js';
import { renderForm } from './form.js';
import { uid, code, TYPES, CHECKS, KINDS, statesOf, ROLE_ICONS, ICON_NAMES, hasOptions, question, role, loadConfig, saveConfig, resetConfig, loadAnswers, saveAnswers, onChange } from './store.js';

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
  x: '.........|.##...##.|.###.###.|..#####..|...###...|..#####..|.###.###.|.##...##.|.........', more: '.........|.........|.........|##.###.##|##.###.##|.........|.........|.........|.........', back: '.........|...#.....|..##.....|.#######.|#########|.#######.|..##.....|...#.....|.........',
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
const load = () => { const c = loadConfig(); c.tickets ??= true; c.reqs ??= []; c.roles = [...c.roles.filter(r => r.kind !== 'ticket'), ...c.roles.filter(r => r.kind === 'ticket')]; return c; };
const ARCH = { id: '~old', name: 'Moduli eliminati', icon: 'rules', questions: [], old: true };
let cfg = load(), ans = loadAnswers(), cur = cfg.roles[0]?.id, tab = 'q', act = null, picked = null, filter = 'all', find = '', view = 'one';
const lost = () => ans.filter(a => !cfg.roles.some(r => r.id === a.role)), R = () => cur === ARCH.id ? (lost().length ? ARCH : undefined) : cfg.roles.find(r => r.id === cur);
const of = id => id === ARCH.id ? lost() : ans.filter(a => a.role === id), fresh = id => of(id).filter(a => a.state === 'new').length, isOpen = r => r.kind === 'ticket' ? cfg.tickets : cfg.open, stateOf = a => statesOf(a.kind)[a.state];
let ts, dirty = false;
function status(t, bad) { const s = $('#saved'); if (s) { s.textContent = t; s.classList.toggle('bad', !!bad); } }
function flush() { clearTimeout(ts); if (!dirty) return; dirty = false; saveConfig(cfg) ? status('Salvato') : status('Non salvato: il browser blocca la memoria del sito', true); }
function touch(pre = true) { dirty = true; status('Salvataggio'); clearTimeout(ts); ts = setTimeout(flush, 300); if (pre) preview(); }
const keep = () => { if (!saveAnswers(ans)) status('Risposte non salvate: il browser blocca la memoria del sito', true); };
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
const go = id => { cur = id; act = picked = null; if (id === ARCH.id) tab = 'a'; side(); main(); scrollTo(0, 0); };
function item(r, kind, i, n) {
  return h('li', { class: r.id === cur ? 'cur' : '' }, h('span', { class: 'grip rg', 'aria-hidden': 'true' }, glyph('grip')),
    h('button', { type: 'button', class: 'pick', 'data-role': r.id, 'aria-current': r.id === cur ? 'true' : null, onclick: () => { go(r.id); $(`[data-role="${r.id}"]`)?.focus({ preventScroll: true }); } }, ico(r.icon), h('span', { class: 'nm' }, r.name || 'Senza nome'), fresh(r.id) ? h('em', { title: 'Da leggere' }, fresh(r.id)) : null),
    sw(r.on, `${r.name} visibile sul sito`, v => { r.on = v; touch(false); side(); head(); $(`[data-role="${r.id}"]`).parentNode.querySelector('.sw').focus(); }),
    ib('more', `Azioni per ${r.name}`, e => menu(e.currentTarget, [i > 0 && ['up', 'Sposta su', () => moveRole(kind, i, i - 1)], i < n - 1 && ['down', 'Sposta giù', () => moveRole(kind, i, i + 1)], ['copy', 'Duplica', () => dupRole(r)], ['bin', 'Elimina', () => delRole(r)]])));
}
function side() {
  const y = $$('#groups ul').map(u => u.scrollLeft);
  $('#groups').replaceChildren(...Object.entries(GR).map(([k, [key, title, yes, no, add]]) => {
    const g = group(k), on = cfg[key], ul = h('ul', { class: 'roles' }, g.map((r, i) => item(r, k, i, g.length))); sortable(ul, '.rg', (a, b) => moveRole(k, a, b));
    return h('section', { class: 'grp' + (on ? ' on' : ''), 'aria-label': title }, h('div', { class: 'master' }, h('span', { class: 'lamp' }), h('div', {}, h('b', {}, `${title} ${on ? yes : no}`), h('small', {}, on ? `${g.filter(r => r.on).length} su ${g.length} visibili` : 'Nascoste sul sito'.replace('Nascoste', k === 'job' ? 'Nascoste' : 'Nascosti'))), sw(on, title + ' ' + yes, v => { cfg[key] = v; touch(false); side(); head(); $(`[data-k=${k}] .sw`)?.focus(); }, 'big')), ul, h('button', { type: 'button', class: 'newr', onclick: () => newRole(k) }, add));
  }), ...(lost().length ? [h('ul', { class: 'roles arch' }, h('li', { class: cur === ARCH.id ? 'cur' : '' }, h('button', { type: 'button', class: 'pick', 'aria-current': cur === ARCH.id ? 'true' : null, onclick: () => go(ARCH.id) }, ico(ARCH.icon), h('span', { class: 'nm' }, ARCH.name), h('em', {}, lost().length))))] : []));
  $$('#groups .grp').forEach((s, i) => { s.querySelector('.master').dataset.k = Object.keys(GR)[i]; }); $$('#groups ul').forEach((u, i) => u.scrollLeft = y[i] || 0);
}
function newRole(kind) { const r = role({ kind, ...(kind === 'ticket' ? { thanks: 'Lo staff ti risponderà appena possibile.' } : {}) }); cfg.roles.push(r); cfg.roles = [...group('job'), ...group('ticket')]; tab = 's'; touch(); go(r.id); const n = $('#rname'); n.focus(); n.select(); }
function dupRole(r) { const s = structuredClone(r); s.id = uid(); s.name = s.name.slice(0, 32) + ' (copia)'; s.on = false; s.questions.forEach(q => q.id = uid()); cfg.roles.splice(cfg.roles.indexOf(r) + 1, 0, s); touch(); go(s.id); say('Copia creata. È spenta finché non la attivi.'); }
function delRole(r) { const i = cfg.roles.indexOf(r); cfg.roles.splice(i, 1); touch(); if (cur === r.id) go(cfg.roles[Math.min(i, cfg.roles.length - 1)]?.id); else side(); say(`${r.name} eliminato`, () => { cfg.roles.splice(i, 0, r); touch(); go(r.id); }); }

/* ---------- main frame ---------- */
const TABS = { q: 'Domande', a: 'Risposte', s: 'Impostazioni' };
function head() {
  const r = R(), el = $('#head'); if (!el || !r) return; const k = kindOf(r);
  el.replaceChildren(h('div', { class: 'head' }, ico(r.icon), h('div', { class: 'hdt' }, h('h1', {}, r.name || 'Senza nome'), r.old ? h('span', { class: 'st' }, 'Risposte di moduli che non esistono più') : h('span', { class: r.on && isOpen(r) ? 'st on' : 'st' }, !isOpen(r) ? `${GR[k][1]} ${GR[k][3]}` : r.on ? 'Visibile sul sito' : 'Non visibile sul sito')), h('span', { id: 'saved', role: 'status' }, 'Salvato'), r.old ? null : h('button', { type: 'button', class: 'btn v pvb', onclick: openPreview }, 'Anteprima'), h('a', { class: 'btn v', href: r.kind === 'ticket' ? '../#aiuto' : '../#candidature', target: '_blank', rel: 'noopener' }, 'Vedi il sito')),
    r.old ? '' : h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Sezioni del modulo' }, Object.entries(TABS).map(([k, l]) => h('button', { type: 'button', role: 'tab', id: 'tab-' + k, 'aria-controls': 'pane', 'aria-selected': String(k === tab), tabindex: k === tab ? 0 : -1, onclick: () => { tab = k; main(); $('#tab-' + k).focus({ preventScroll: true }); }, onkeydown: e => { const ks = Object.keys(TABS), d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) $('#tab-' + ks[(ks.indexOf(k) + d + 3) % 3]).click(); } }, k === 'a' ? `${l} (${of(r.id).length})` : l))));
}
function main() {
  if (!R() && cur === ARCH.id) { cur = cfg.roles[0]?.id; side(); } const m = $('#main'), r = R(); if (r?.old) tab = 'a'; $('#app').dataset.tab = r ? tab : 'none';
  if (!r) { m.replaceChildren(h('div', { class: 'empty' }, ico('guild'), h('h2', {}, 'Nessun modulo'), h('p', {}, 'Crea il primo ruolo per iniziare a ricevere candidature.'), h('button', { class: 'btn', onclick: () => newRole('job') }, 'Nuovo ruolo'), h('button', { class: 'btn v', onclick: restore }, 'Ripristina i moduli iniziali'))); preview(); return; }
  m.replaceChildren(h('header', { id: 'head' }), h('div', { id: 'pane', role: 'tabpanel', 'aria-labelledby': 'tab-' + tab })); head(); ({ q: paneQ, a: paneA, s: paneS })[tab](); preview();
}
let pt, pf; function preview() { clearTimeout(pt); pt = setTimeout(() => { const r = R(), box = $('#pv'), y = box.scrollTop; pf?.destroy?.(); pf = null; box.replaceChildren(); if (!r || tab === 'a' || innerWidth < 1280) return; pf = renderForm(box, structuredClone(r), { preview: true }); box.scrollTop = y; }, 160); }
addEventListener('resize', preview);
function openPreview() { const box = h('div', { class: 'pvd' }), d = modal('wide', h('div', { class: 'dh' }, h('h2', {}, 'Anteprima'), ib('x', 'Chiudi anteprima', () => d.close())), box), f = renderForm(box, structuredClone(R()), { preview: true }); d.addEventListener('close', () => { f?.destroy?.(); d.remove(); }); }

/* ---------- questions ---------- */
const field = (label, input, cls = '', hint) => h('label', { class: 'f ' + cls }, h('span', {}, label), hint ? h('small', {}, hint) : null, input);
const grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 4 + 'px'; };
function text(o, k, p = {}, after) { const t = h(p.area ? 'textarea' : 'input', { value: o[k], rows: p.area ? p.rows || 1 : null, maxlength: 2000, ...p, area: null }); t.addEventListener('input', () => { o[k] = t.value; if (p.area) grow(t); touch(); after?.(t.value); }); if (p.area) requestAnimationFrame(() => t.isConnected && grow(t)); return t; }
const num = (o, k, p = {}) => { const t = h('input', { type: 'number', inputmode: 'numeric', value: o[k] || '', placeholder: 'Nessuno', min: 0, ...p }); t.addEventListener('input', () => { o[k] = Math.max(0, Math.floor(+t.value || 0)); touch(); }); return t; };
const pick = (o, k, entries, after) => { const s = h('select', {}, entries.map(([v, l]) => h('option', { value: v }, l))); s.value = String(o[k]); s.onchange = () => { o[k] = typeof o[k] === 'number' ? +s.value : s.value; touch(); after?.(); }; return s; };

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
  if (q.type === 'short') return h('div', { class: 'opx' }, field('Controllo', pick(q, 'check', Object.entries(CHECKS), () => drawQ('select'))), field(q.check === 'number' ? 'Valore minimo' : 'Caratteri minimi', num(q, 'min')), field(q.check === 'number' ? 'Valore massimo' : 'Caratteri massimi', num(q, 'limit')));
  if (q.type === 'long') return h('div', { class: 'opx' }, field('Caratteri minimi', num(q, 'min')), field('Caratteri massimi', num(q, 'limit')));
  if (q.type === 'scale') return h('div', { class: 'opx' }, field('Da', pick(q, 'from', [[0, '0'], [1, '1']])), field('A', pick(q, 'to', [2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => [v, String(v)]))), field('Etichetta minimo', text(q, 'low', { placeholder: 'Per niente' })), field('Etichetta massimo', text(q, 'high', { placeholder: 'Moltissimo' })));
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

/* ---------- answers ---------- */
const when = ms => new Date(ms).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const val = v => Array.isArray(v) ? v.join(', ') : String(v ?? ''), who = a => val(a.items.find(i => i.type === 'short' && val(i.value))?.value) || 'Senza nome';
const shown = () => of(cur).filter(a => (filter === 'all' || (filter === 'star' ? a.star : a.state === filter)) && (!find || [code(a), a.roleName, a.note, a.reply, ...a.items.map(i => i.title + ' ' + val(i.value))].join(' ').toLowerCase().includes(find.toLowerCase())));
const labels = () => ({ all: 'Tutte', ...statesOf(R()?.kind), star: 'Preferite', ...(R()?.kind === 'ticket' ? { all: 'Tutti', star: 'Preferiti' } : {}) });
function paneA() {
  const all = of(cur), p = $('#pane'), tk = R().kind === 'ticket'; if (!all.length) { p.replaceChildren(h('div', { class: 'empty' }, ico(tk ? 'support' : 'guild'), h('h2', {}, tk ? 'Ancora nessun ticket' : 'Ancora nessuna candidatura'), h('p', {}, 'Le risposte inviate dal sito in questo browser compaiono qui, anche mentre il pannello è aperto.'), h('button', { class: 'btn', onclick: samples }, 'Carica risposte di esempio'))); return; }
  const s = h('input', { type: 'search', value: find, placeholder: 'Cerca nelle risposte', 'aria-label': 'Cerca nelle risposte', oninput: () => { find = s.value; inbox(); } });
  p.replaceChildren(h('div', { class: 'bar' }, h('div', { class: 'seg' }, [['one', 'Una per una'], ['sum', 'Riepilogo']].map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(view === k), onclick: () => { view = k; paneA(); $('.seg [aria-pressed=true]').focus(); } }, l))), h('span', { class: 'sp' }), h('button', { type: 'button', class: 'btn v', onclick: csv }, 'Scarica CSV'), all.some(a => a.sample) ? h('button', { type: 'button', class: 'btn v', onclick: () => { const gone = of(cur).filter(a => a.sample); ans = ans.filter(a => !gone.includes(a)); picked = null; keep(); side(); main(); say('Esempi rimossi', () => { ans = [...ans, ...gone].sort((a, b) => b.at - a.at); keep(); side(); main(); }); } }, 'Togli gli esempi') : null),
    view === 'sum' ? summary(all) : h('div', {}, h('div', { class: 'bar flt' }, s, Object.keys(labels()).map(k => h('button', { type: 'button', class: 'chip', 'data-k': k, onclick: () => { filter = k; inbox(); } }))), h('div', { class: 'inbox' }, h('ul', { id: 'list' }), h('article', { id: 'one' }))));
  if (view === 'one') inbox();
}
const big = () => innerWidth > 900;
function inbox() {
  const all = of(cur), L = shown(), lb = labels(); $$('.chip').forEach(c => { const k = c.dataset.k, n = k === 'all' ? all.length : all.filter(a => k === 'star' ? a.star : a.state === k).length; c.textContent = `${lb[k]} ${n}`; c.setAttribute('aria-pressed', String(filter === k)); });
  if (!L.some(a => a.id === picked)) picked = big() ? L[0]?.id : null;
  $('#list').replaceChildren(...(L.length ? L.map(a => h('li', {}, h('button', { type: 'button', 'data-id': a.id, 'aria-current': a.id === picked ? 'true' : null, onclick: () => { picked = a.id; inbox(); (big() ? $('#list [aria-current]') : $('#one .ib')).focus(); }, onkeydown: e => { const b = $$('#list button'), d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0, t = b[b.indexOf(e.currentTarget) + d]; if (d) { e.preventDefault(); if (t) { picked = t.dataset.id; inbox(); $('#list [aria-current]').focus(); } } } }, h('b', {}, who(a), a.star ? glyph('star') : null), h('span', { class: 's ' + a.state }, stateOf(a)), h('small', {}, h('span', {}, code(a)), R().old ? h('span', {}, a.roleName || 'Modulo eliminato') : null, h('span', {}, when(a.at)), a.sample ? h('span', { class: 'tag' }, 'Esempio') : null)))) : [h('li', { class: 'none' }, 'Nessuna risposta con questi filtri.')]));
  one(L.find(a => a.id === picked));
}
function one(a) {
  const el = $('#one'); el.closest('.inbox').classList.toggle('det', !!a); if (!a) { el.replaceChildren(); return; }
  const upd = f => { f(); keep(); side(); inbox(); }, area = (k, ph) => { const t = h('textarea', { rows: 3, maxlength: 2000, value: a[k] || '', placeholder: ph, oninput: () => { a[k] = t.value; keep(); } }); return t; };
  el.replaceChildren(h('div', { class: 'oh' }, ib('back', 'Torna all’elenco', () => { picked = null; inbox(); $('#list button')?.focus(); }, { class: 'ib bk' }), h('div', {}, h('h2', {}, who(a)), h('small', {}, h('span', {}, code(a)), h('span', {}, a.roleName), h('span', {}, when(a.at)), a.sample ? h('span', { class: 'tag' }, 'Esempio') : null)), h('span', { class: 'sp' }), ib('star', a.star ? 'Togli dalle preferite' : 'Aggiungi alle preferite', () => { upd(() => a.star = !a.star); $('#one [data-star]')?.focus(); }, { 'aria-pressed': String(!!a.star), 'data-star': true }), ib('bin', 'Elimina', () => { const i = ans.indexOf(a), back = cur; ans.splice(i, 1); keep(); side(); main(); say(`${code(a)} eliminato`, () => { ans.splice(i, 0, a); cur = back; tab = 'a'; picked = a.id; keep(); side(); main(); }); })),
    h('div', { class: 'seg sts', role: 'group', 'aria-label': 'Stato' }, Object.entries(statesOf(a.kind)).map(([k, l]) => h('button', { type: 'button', class: k, 'data-st': k, 'aria-pressed': String(a.state === k), onclick: () => { if (filter !== 'all' && filter !== 'star') filter = 'all'; upd(() => a.state = k); $(`#one [data-st=${k}]`)?.focus(); } }, l))),
    h('dl', {}, a.items.filter(i => i.type !== 'info').map(i => h('div', {}, h('dt', {}, i.title || 'Domanda senza titolo'), h('dd', { class: val(i.value) ? '' : 'mute' }, Array.isArray(i.value) && i.value.length ? i.value.map(v => h('span', { class: 'pill' }, v)) : i.type === 'date' && /^\d{4}-\d\d-\d\d$/.test(val(i.value)) ? new Date(i.value + 'T12:00').toLocaleDateString('it-IT') : val(i.value) || 'Nessuna risposta')))),
    h('div', { class: 'wr' }, field('Risposta visibile all’utente', area('reply', 'Scrivi a chi ha inviato la richiesta'), 'rep', 'Chi l’ha inviata la legge sul sito, insieme allo stato.'), field('Nota privata', area('note', 'Appunti per lo staff'), '', 'La vede solo lo staff.')));
}
function summary(all) {
  const r = R(), qs = r.old ? [...new Map(all.flatMap(a => a.items).map(i => [i.id, { options: [], from: 1, to: 1, ...i }])).values()] : r.questions;
  return h('div', { class: 'sum' }, qs.filter(q => q.type !== 'info').map(q => {
    const v = all.map(a => a.items.find(i => i.id === q.id)?.value).filter(x => val(x)), box = h('section', {}, h('h3', {}, q.title || 'Domanda senza titolo'), h('p', { class: 'quiet' }, v.length === 1 ? '1 risposta' : `${v.length} risposte`));
    if (hasOptions(q.type) || q.type === 'scale') {
      const cnt = new Map(hasOptions(q.type) ? q.options.map(o => [o, 0]) : r.old ? [] : Array.from({ length: q.to - q.from + 1 }, (_, i) => [String(q.from + i), 0])); v.flat().forEach(x => cnt.set(String(x), (cnt.get(String(x)) || 0) + 1)); const top = Math.max(1, ...cnt.values());
      if (q.type === 'scale' && v.length) box.append(h('p', { class: 'avg' }, 'Media ', h('b', {}, (v.reduce((s, x) => s + +x, 0) / v.length).toLocaleString('it-IT', { maximumFractionDigits: 1 })), r.old ? '' : ` su ${q.to}`));
      box.append(h('table', {}, h('tbody', {}, [...cnt].map(([k, n]) => h('tr', {}, h('th', { scope: 'row' }, k), h('td', {}, h('i', { style: `width:${n / top * 100}%` })), h('td', {}, `${n} (${v.length ? Math.round(n / v.length * 100) : 0}%)`))))));
    } else box.append(h('ul', {}, v.slice(0, 5).map(x => h('li', {}, val(x))), v.length > 5 ? h('li', { class: 'quiet' }, `e altre ${v.length - 5}`) : null)); return box;
  }));
}
const save = (name, text, type) => { const u = URL.createObjectURL(new Blob([text], { type })), a = h('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000); };
// A leading = + - @ would run as a formula in a spreadsheet, so those cells get an apostrophe.
const cell = v => { v = val(v); if (/^\s*[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
function csv() {
  const L = of(cur), cols = new Map(R().questions.filter(q => q.type !== 'info').map(q => [q.id, q.title])); L.forEach(a => a.items.forEach(i => { if (i.type !== 'info' && !cols.has(i.id)) cols.set(i.id, i.title); }));
  const rows = [['Codice', 'Modulo', 'Data', 'Stato', 'Preferita', 'Risposta all’utente', 'Nota privata', 'Esempio', ...cols.values()], ...L.map(a => [code(a), a.roleName, new Date(a.at).toLocaleString('it-IT'), stateOf(a), a.star ? 'Sì' : 'No', a.reply, a.note, a.sample ? 'Sì' : 'No', ...[...cols.keys()].map(k => a.items.find(i => i.id === k)?.value)])];
  save(`risposte-${(R().name || 'modulo').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`, '\ufeff' + rows.map(r => r.map(cell).join(';')).join('\r\n'), 'text/csv;charset=utf-8'); say('CSV scaricato');
}
function samples() {
  const r = R(), rnd = a => a[Math.random() * a.length | 0], now = Date.now(), nm = ['esempio_luna', 'esempio_ferro', 'esempio_nether', 'esempio_volpe', 'esempio_quarzo', 'esempio_pixel'], n0 = Math.max(0, ...ans.map(a => a.num || 0));
  const lines = r.kind === 'ticket' ? ['Testo di esempio: succede ogni volta che rientro nel server, anche dopo un riavvio.', 'Testo di esempio: è capitato ieri sera vicino allo spawn, c’erano altri due giocatori.', 'Testo di esempio: ho già riprovato con un altro account e il risultato è lo stesso.'] : ['Testo di esempio: ascolto entrambe le parti, salvo gli screenshot e ne parlo con lo staff.', 'Testo di esempio: provo a riprodurre il problema, cerco la causa e procedo un passo alla volta.', 'Testo di esempio: resto calmo, applico il regolamento e spiego il motivo della decisione.'];
  const mkv = (q, i) => { if (q.type === 'short') return { number: String(Math.max(q.min || 0, 14) + (Math.random() * 12 | 0)), email: nm[i] + '@example.com', url: 'https://example.com/' + nm[i] }[q.check] || nm[i]; if (q.type === 'long') return rnd(lines); if (q.type === 'multi') return [...q.options].sort(() => Math.random() - .5).slice(0, Math.min(q.options.length, q.max || 9, 1 + (Math.random() * 3 | 0))); if (hasOptions(q.type)) return rnd(q.options); if (q.type === 'scale') return String(q.from + Math.round((q.to - q.from) * (.35 + Math.random() * .65))); return q.type === 'date' ? new Date(now - i * 864e5).toISOString().slice(0, 10) : ''; };
  ans = [...nm.map((_, i) => ({ id: uid(), role: r.id, roleName: r.name, kind: kindOf(r), num: n0 + 6 - i, at: now - i * 9.7e6 - 6e5, state: ['new', 'new', 'wait', 'new', 'ok', 'no'][i], star: i === 1, note: '', reply: '', sample: true, items: r.questions.map(q => ({ id: q.id, type: q.type, title: q.title, value: mkv(q, i) })) })), ...ans]; keep(); side(); main();
}

/* ---------- settings ---------- */
function paneS() {
  const r = R(), sync = () => { side(); $('#head h1').textContent = r.name || 'Senza nome'; }, reqs = { t: cfg.reqs.join('\n') }, rq = h('textarea', { value: reqs.t, rows: 6, oninput: () => { cfg.reqs = rq.value.split('\n').map(s => s.trim().slice(0, 160)).filter(Boolean).slice(0, 20); touch(false); } });
  $('#pane').replaceChildren(h('section', { class: 'set' }, h('h2', {}, r.kind === 'ticket' ? 'Questo ticket' : 'Questo ruolo'), field('Nome', text(r, 'name', { id: 'rname', maxlength: 40 }, sync)),
    h('fieldset', {}, h('legend', {}, 'Icona'), iconSearch(), h('div', { class: 'icons' }, ROLE_ICONS.map(n => h('button', { type: 'button', title: ICON_NAMES[n], 'aria-pressed': String(r.icon === n), 'aria-label': ICON_NAMES[n], onclick: () => { r.icon = n; touch(); side(); head(); paneS(); $('.icons [aria-pressed=true]').focus(); } }, ico(n))))),
    field('Descrizione in bacheca', text(r, 'desc', { area: true, maxlength: 160 })), field('Introduzione del questionario', text(r, 'intro', { area: true, rows: 2 })), field('Messaggio dopo l’invio', text(r, 'thanks', { area: true, rows: 2 })), h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn v', onclick: () => dupRole(r) }, 'Duplica'), h('button', { type: 'button', class: 'btn red', onclick: () => delRole(r) }, 'Elimina'))),
    h('section', { class: 'set' }, h('h2', {}, 'Tutto il sito'), field('Requisiti per candidarsi', rq, '', 'Uno per riga.'), field('Avviso quando le candidature sono chiuse', text(cfg, 'notice', { area: true, rows: 2, maxlength: 300 })),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn v', onclick: () => { save('shynemc-moduli.json', JSON.stringify(cfg, null, 2), 'application/json'); say('Moduli esportati'); } }, 'Esporta moduli'), h('button', { type: 'button', class: 'btn v', onclick: importJson }, 'Importa moduli'), h('button', { type: 'button', class: 'btn v', onclick: restore }, 'Ripristina iniziali'))));
}
async function restore() { if (cfg.roles.length && !await ask('Ripristinare i moduli iniziali?', 'Ruoli, ticket e domande attuali vengono sostituiti. Le risposte ricevute restano.', 'Ripristina')) return; swap(resetConfig(), 'Moduli iniziali ripristinati'); }
function swap(c, msg) { const old = cfg; const put = x => { cfg = x; touch(); if (!cfg.roles.some(r => r.id === cur)) cur = cfg.roles[0]?.id; act = null; side(); main(); }; put(c); say(msg, () => put(old)); }
// Imported files are untrusted: keep only known keys with the right type.
function clean(c) {
  if (!c || !Array.isArray(c.roles) || !c.roles.length || c.roles.length > 50) return null; const s = (v, n = 2000) => typeof v === 'string' ? v.slice(0, n) : '', n = (v, d = 0) => Number.isFinite(+v) ? Math.max(0, Math.floor(+v)) : d, ids = new Set(), id = v => { const k = typeof v === 'string' && /^[\w-]{1,40}$/.test(v) && !ids.has(v) ? v : uid(); ids.add(k); return k; };
  if (!c.roles.every(r => r && typeof r.name === 'string' && Array.isArray(r.questions) && r.questions.length <= 200 && r.questions.every(q => q && Object.hasOwn(TYPES, q.type)))) return null;
  const roles = c.roles.map(r => role({ id: id(r.id), kind: kindOf(r), name: s(r.name, 40), icon: ROLE_ICONS.includes(r.icon) ? r.icon : 'event', desc: s(r.desc, 160), on: r.on === true, intro: s(r.intro), thanks: s(r.thanks), questions: r.questions.map(q => question(q.type, { id: id(q.id), title: s(q.title), help: s(q.help), req: q.req === true && q.type !== 'info', options: Array.isArray(q.options) && q.options.length ? q.options.slice(0, 100).map(o => s(String(o), 300)) : hasOptions(q.type) ? ['Opzione 1'] : [], other: q.other === true, max: n(q.max), check: Object.hasOwn(CHECKS, q.check) ? q.check : 'none', min: n(q.min), limit: n(q.limit), from: n(q.from, 1) ? 1 : 0, to: Math.min(10, Math.max(2, n(q.to, 5))), low: s(q.low), high: s(q.high) })) }));
  return { open: c.open !== false, tickets: c.tickets !== false, notice: s(c.notice, 300), reqs: Array.isArray(c.reqs) ? c.reqs.slice(0, 20).map(v => s(v, 160)).filter(Boolean) : [], roles: [...roles.filter(r => r.kind === 'job'), ...roles.filter(r => r.kind === 'ticket')] };
}
function importJson() { const f = h('input', { type: 'file', accept: '.json,application/json' }); f.onchange = async () => { const file = f.files[0]; if (!file) return; let c = null; try { if (file.size < 2e6) c = clean(JSON.parse(await file.text())); } catch { /* reported below */ } if (!c) return say('File non valido: scegli un JSON esportato da questo pannello.'); if (await ask('Importare i moduli?', `Moduli nel file: ${c.roles.length}. Sostituiscono quelli attuali.`, 'Importa')) swap(c, 'Moduli importati'); }; f.click(); }

onChange(k => {
  if (k === 'answers') { const old = new Set(ans.map(a => a.id)); ans = loadAnswers(); side(); head(); if (tab === 'a' && R() && !document.activeElement?.closest('#one textarea')) paneA(); const n = ans.find(a => !old.has(a.id)); if (n) say(`${code(n)}: nuova risposta per ${n.roleName || 'un modulo'}`); }
  else { cfg = load(); if (!R()) cur = cfg.roles[0]?.id; side(); main(); }
});

/* ---------- vault ---------- */
const vault = $('#vault'), app = $('#app'), lock = $('#lock'), lg = lock.getContext('2d'), KEY = 'shyne.admin';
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
function enter() { cfg = load(); ans = loadAnswers(); app.inert = false; if (!R()) cur = cfg.roles[0]?.id; side(); main(); }
// Demo gate only: these credentials ship with the page, so this protects nothing. A real panel needs a server that checks them.
$('#login').onsubmit = e => {
  e.preventDefault(); const f = e.target, er = $('#err'); if (mode === 'open') return;
  if (f.u.value.trim() !== 'admin' || f.p.value !== 'admin') { mode = 'bad'; since = now(); er.textContent = 'Utente o password non corretti.'; f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); f.p.focus(); f.p.select(); if (still) { drawLock(since + .02); setTimeout(() => { mode = 'idle'; drawLock(now()); }, 900); } return; }
  er.textContent = ''; try { sessionStorage.setItem(KEY, '1'); } catch { /* asks again after a reload */ } f.reset(); peek(false); enter(); document.activeElement?.blur(); if (still) return reveal();
  mode = 'open'; since = now(); vault.classList.add('lit'); setTimeout(() => vault.classList.add('open'), 620); setTimeout(() => { reveal(); $('.pick')?.focus({ preventScroll: true }); }, 2150);
};
const eye = $('#eye'), peek = v => { eye.setAttribute('aria-pressed', String(v)); eye.setAttribute('aria-label', v ? 'Nascondi password' : 'Mostra password'); $('#login [name=p]').type = v ? 'text' : 'password'; }; eye.append(glyph('eye')); eye.onclick = () => peek(eye.getAttribute('aria-pressed') !== 'true');
$('#out').append(glyph('out')); $('#out').onclick = () => { flush(); try { sessionStorage.removeItem(KEY); } catch { /* nothing stored */ } if (still) return closed(true); vault.classList.add('open'); closed(false); void vault.offsetWidth; vault.classList.remove('open'); setTimeout(() => $('#login [name=u]').focus(), 1100); };
let ok = false; try { ok = sessionStorage.getItem(KEY) === '1'; } catch { /* storage blocked */ }
if (ok) { vault.hidden = true; enter(); } else document.fonts.ready.then(() => closed(true));
