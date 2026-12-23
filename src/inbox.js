// Centrale: every ticket and application in one place. Reads and writes go through store.js, so two open tabs stay in step.
import { mk, hash } from './kit.js';
import { dropdown } from './form.js';
import { uid, code, statesOf, STATES, PRIORITIES, hasOptions, loadAnswers, saveAnswers, updateAnswer, sendMessage, isLive } from './store.js';

const val = v => Array.isArray(v) ? v.join(', ') : String(v ?? '');
export const sender = a => val(a.items.find(i => i.type === 'short' && val(i.value))?.value) || 'Senza nome';
const OLD = '~old', FREE = '~free', MIX = { new: 'Nuove', wait: 'In lavorazione', ok: 'Concluse', no: 'Chiuse' };
const COLS = { ticket: { new: 'Nuovi', wait: 'In lavorazione', ok: 'Risolti', no: 'Chiusi' }, job: { new: 'Nuove', wait: 'In valutazione', ok: 'Accettate', no: 'Rifiutate' }, all: MIX };
const isOpen = a => a.state === 'new' || a.state === 'wait', last = a => a.msgs.filter(m => m.from !== 'log').at(-1), moved = a => Math.max(a.at, last(a)?.at || 0), RANK = { top: 0, high: 1, mid: 2, low: 3 };
const pref = (k, v) => { try { return v === undefined ? localStorage.getItem('shyne.desk.' + k) : localStorage.setItem('shyne.desk.' + k, v); } catch { return null; } };

const age = ms => { const s = (Date.now() - ms) / 1000; return s < 60 ? 'ora' : s < 3600 ? `${s / 60 | 0} min` : s < 86400 ? `${s / 3600 | 0} h` : s < 6048e2 ? `${s / 86400 | 0} g` : new Date(ms).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }); };
const full = ms => new Date(ms).toLocaleString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

// A small game-style face made from the name, so the same person always looks the same.
const SKIN = ['#f0c19c', '#e8b088', '#c98a5e', '#8d5a3b', '#f6d3b3'], HAIR = ['#4a2b18', '#1d1424', '#c9762b', '#e2b04a', '#7a2f7e', '#8c2f3c', '#cfc6dd'], EYES = ['#2a62c9', '#2f7a35', '#6a25dc', '#5a3a22'];
function face(name, cls = '') {
  let n = 7; for (const c of name.toLowerCase()) n = Math.imul(n, 31) + c.charCodeAt(0) | 0; const p = (i, k) => hash(n, i, 5) * k | 0, c = mk(8, 8), g = c.getContext('2d'), r = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(x, y, w, h); }, hair = HAIR[p(2, 7)], skin = SKIN[p(1, 5)], eye = EYES[p(3, 4)];
  r(0, 0, 8, 8, skin); r(0, 0, 8, 2, hair); r(0, 2, 1, 1 + p(4, 4), hair); r(7, 2, 1, 1 + p(5, 4), hair); if (p(6, 2)) r(2 + p(7, 3), 2, 2, 1, hair); r(1, 4, 1, 1, '#fff'); r(2, 4, 1, 1, eye); r(5, 4, 1, 1, eye); r(6, 4, 1, 1, '#fff'); r(3, 5, 2, 1, 'rgba(90,40,30,.35)'); p(8, 3) ? r(3, 6, 2, 1, '#8c4a3e') : r(2, 6, 4, 2, hair);
  c.className = 'face ' + cls; c.setAttribute('aria-hidden', 'true'); return c;
}

// Two square-wave notes. The browser allows sound only after a click, and the toggle is that click.
let ac; function ding() { try { ac ||= new AudioContext(); ac.resume(); [[880, 0], [1318.5, .09]].forEach(([f, d]) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + d; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.035, t); g.gain.exponentialRampToValueAtTime(.0001, t + .22); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .24); }); } catch { /* no audio on this device */ } }

// ui: { h, glyph, ib, ico, menu, say, modal, save, cfg(), saveCfg(), edit(roleId), counts() }
export function createInbox(root, ui) {
  const { h, glyph, ib, ico, menu, say } = ui, $ = (s, r = root) => r.querySelector(s), $$ = (s, r = root) => [...r.querySelectorAll(s)], cfg = ui.cfg;
  let ans = [], view = pref('view') === 'board' ? 'board' : 'list', sort = pref('sort') || 'new', sound = pref('ding') === '1', me = pref('me') || '', kind = 'all', form = '', owner = '', prio = '', fig = '', find = '', sum = false, open = null, order = [], drafts = new Map(), glows = new Set(), busy = false;
  const known = id => cfg().roles.find(r => r.id === id), staff = () => cfg().staff || [], myName = () => staff().includes(me) ? me : '';
  const only = () => kind !== 'all' ? kind : known(form) ? (known(form).kind === 'ticket' ? 'ticket' : 'job') : 'all';
  const FIGS = { new: ['da aprire', a => a.state === 'new'], wait: ['in lavorazione', a => a.state === 'wait'], free: ['da assegnare', a => isOpen(a) && !a.owner], top: ['urgenti', a => isOpen(a) && a.priority === 'top'] };
  const scope = a => (kind === 'all' || a.kind === kind) && (!form || (form === OLD ? !known(a.role) : a.role === form));
  const hit = a => scope(a) && (!owner || (owner === FREE ? !a.owner : a.owner === owner)) && (!prio || a.priority === prio) && (!fig || FIGS[fig][1](a)) && (!find || [code(a), a.roleName, a.owner, a.note, ...a.msgs.filter(m => m.from !== 'log').map(m => m.text), ...a.items.map(i => i.title + ' ' + val(i.value))].join(' ').toLowerCase().includes(find.toLowerCase()));
  const waits = a => isOpen(a) && last(a)?.from !== 'staff', since = a => last(a)?.at || a.at;
  const SORTS = { new: ['Più recenti', (a, b) => moved(b) - moved(a)], old: ['In attesa da più tempo', (a, b) => waits(b) - waits(a) || since(a) - since(b)], prio: ['Priorità', (a, b) => isOpen(b) - isOpen(a) || RANK[a.priority] - RANK[b.priority] || moved(b) - moved(a)] }; if (!SORTS[sort]) sort = 'new';
  const shown = () => ans.filter(hit).sort(SORTS[sort][1]);
  const line = a => { const m = last(a); if (m) return (m.from === 'staff' ? 'Staff: ' : '') + m.text; const i = a.items.find(i => i.type === 'long' && val(i.value)) || a.items.find(i => i.type !== 'short' && i.type !== 'info' && val(i.value)); return i ? val(i.value) : ''; };
  const when = ms => h('time', { 'data-t': ms, title: full(ms), datetime: new Date(ms).toISOString() }, age(ms));
  const roleIcon = a => ico(known(a.role)?.icon || (a.kind === 'ticket' ? 'support' : 'guild')), flag = p => p === 'mid' ? null : h('span', { class: 'flag p-' + p }, PRIORITIES[p]), chip = a => h('span', { class: 's ' + a.state }, statesOf(a.kind)[a.state]);
  const lost = () => { say('Modifica non salvata. Ricarica la pagina e riprova.'); ans = loadAnswers(); draw(); };

  /* ---------- writes ---------- */
  const log = (a, text) => a.msgs.push({ from: 'log', name: myName() || 'Staff', text, at: Date.now() });
  const put = (id, fn) => { const r = updateAnswer(id, fn); if (!r) { lost(); return null; } ans = loadAnswers(); draw(); return r; };
  const setState = (a, s) => a.state !== s && put(a.id, x => { x.state = s; x.unread = false; x.news = true; log(x, `ha cambiato lo stato in “${statesOf(x.kind)[s]}”`); });
  const setPrio = (a, p) => a.priority !== p && put(a.id, x => { x.priority = p; log(x, `ha impostato la priorità su “${PRIORITIES[p]}”`); });
  const setOwner = (a, o) => a.owner !== o && put(a.id, x => { x.owner = o; log(x, !o ? 'ha tolto l’assegnazione' : o === myName() ? 'ha preso in carico la richiesta' : `ha assegnato la richiesta a ${o}`); });
  const all = next => { if (saveAnswers(next) === false) say('Non salvato: il browser blocca la memoria del sito.'); ans = loadAnswers(); draw(); };
  function remove(a) { const x = structuredClone(a); if (open === a.id) open = null; all(loadAnswers().filter(b => b.id !== a.id)); say(`${code(a)} eliminato`, () => all([...loadAnswers(), x].sort((p, q) => q.at - p.at))); }
  function askMe(then) { // who is writing: a name from the staff list, or a new one
    const i = h('input', { maxlength: 30, placeholder: 'Nuovo nome', 'aria-label': 'Nuovo nome' }), ok = n => { d.remove(); if (!staff().includes(n)) { cfg().staff = [...staff(), n]; ui.saveCfg(); } setMe(n); then?.(); };
    const d = ui.modal('', h('h2', {}, 'Chi sei?'), h('p', {}, 'Il nome compare nelle risposte e nelle richieste che prendi in carico.'), staff().length ? h('div', { class: 'row names' }, staff().map(n => h('button', { type: 'button', class: 'btn v', onclick: () => ok(n) }, n))) : null, h('form', { class: 'row newme', onsubmit: e => { e.preventDefault(); const n = i.value.trim(); if (n) ok(n); else i.focus(); } }, i, h('button', { class: 'btn' }, 'Usa questo nome'))); d.addEventListener('close', () => d.remove());
  }
  function setMe(n) { me = n; pref('me', n); bar(); draw(); }
  const take = a => myName() ? setOwner(a, myName()) : askMe(() => setOwner(ans.find(x => x.id === a.id) || a, myName()));
  function send(a, text) {
    const n = myName() || 'Staff'; if (!text.trim()) return false; if (!sendMessage(a.id, 'staff', n, text)) { lost(); return false; }
    updateAnswer(a.id, x => { x.unread = false; if (x.state === 'new') { x.state = 'wait'; log(x, `ha cambiato lo stato in “${statesOf(x.kind).wait}”`); } if (!x.owner && myName()) { x.owner = n; log(x, 'ha preso in carico la richiesta'); } }); ans = loadAnswers(); drafts.delete(a.id); draw(); return true;
  }

  /* ---------- frame ---------- */
  function frame() {
    root.replaceChildren(h('header', { class: 'dkt' }, h('h1', {}, 'Centrale'), h('span', { class: 'sp' }), h('button', { type: 'button', class: 'mebtn', onclick: () => askMe() }), ib('bell', '', () => { sound = !sound; pref('ding', sound ? '1' : '0'); if (sound) ding(); drawTop(); }, { class: 'ib snd' }), h('div', { class: 'seg vw', role: 'group', 'aria-label': 'Vista' }, [['list', 'Lista'], ['board', 'Lavagna']].map(([k, l]) => h('button', { type: 'button', 'data-v': k, onclick: () => { view = k; sum = false; pref('view', k); if (k === 'board') open = null; draw(); } }, l)))),
      h('div', { class: 'figs', role: 'group', 'aria-label': 'Filtri rapidi' }, Object.entries(FIGS).map(([k, [l]]) => h('button', { type: 'button', class: 'fig k-' + k, 'data-f': k, onclick: () => { fig = fig === k ? '' : k; draw(); } }, h('b', {}), h('span', {}, l)))), h('div', { class: 'tools' }), h('div', { class: 'ctx' }), h('div', { class: 'desk' })); bar(); draw();
  }
  function bar() {
    if (!$('.tools')) return; const c = cfg(), dd = (id, label, items, now, set) => h('div', { class: 'dw ' + id }, dropdown({ id: 'dk-' + id, 'aria-label': label }, items.map(([, text]) => ({ text })), Math.max(0, items.findIndex(i => i[0] === now)), i => { set(items[i][0]); draw(); }));
    const names = [...new Set([...staff(), ...ans.map(a => a.owner).filter(Boolean)])], s = h('input', { type: 'search', value: find, placeholder: 'Cerca nome, codice o testo', 'aria-label': 'Cerca', oninput: () => { find = s.value; draw(); } });
    const forms = c.roles.filter(r => kind === 'all' || (r.kind === 'ticket' ? 'ticket' : 'job') === kind).map(r => [r.id, r.name || 'Senza nome']); if (ans.some(a => !known(a.role))) forms.push([OLD, 'Moduli eliminati']); if (form && !forms.some(f => f[0] === form)) form = '';
    const back = document.activeElement === $('.tools input') ? $('.tools input').selectionStart : -1;
    $('.tools').replaceChildren(h('div', { class: 'seg kd', role: 'group', 'aria-label': 'Tipo' }, [['all', 'Tutto'], ['ticket', 'Ticket'], ['job', 'Candidature']].map(([k, l]) => h('button', { type: 'button', 'data-k': k, 'aria-pressed': String(kind === k), onclick: () => { kind = k; bar(); draw(); $(`.kd [data-k=${k}]`).focus(); } }, l))), s,
      dd('form', 'Modulo', [['', 'Tutti i moduli'], ...forms], form, v => { form = v; sum = false; }), dd('owner', 'Assegnato a', [['', 'Tutto lo staff'], [FREE, 'Da assegnare'], ...names.map(n => [n, n])], owner, v => { owner = v; }), dd('prio', 'Priorità', [['', 'Ogni priorità'], ...Object.entries(PRIORITIES).reverse()], prio, v => { prio = v; }), dd('sort', 'Ordina', Object.entries(SORTS).map(([k, v]) => [k, v[0]]), sort, v => { sort = v; pref('sort', v); }));
    if (back >= 0) { s.focus(); s.setSelectionRange(back, back); }
  }
  function drawTop() {
    const inS = ans.filter(scope); $$('.fig').forEach(b => { const n = inS.filter(FIGS[b.dataset.f][1]).length; $('b', b).textContent = n; b.classList.toggle('zero', !n); b.setAttribute('aria-pressed', String(fig === b.dataset.f)); });
    $$('.vw button').forEach(b => b.setAttribute('aria-pressed', String(!sum && view === b.dataset.v))); const s = $('.snd'); s.title = sound ? 'Suono attivo per le nuove richieste' : 'Suono spento'; s.setAttribute('aria-label', 'Suono per le nuove richieste'); s.setAttribute('aria-pressed', String(sound));
    const m = $('.mebtn'); m.replaceChildren(face(myName() || '?'), myName() || 'Chi sei?'); m.title = 'Cambia nome';
    const r = known(form), any = form || owner || prio || fig || find || kind !== 'all', ex = ans.some(a => a.sample), lk = (l, f, p = {}) => h('button', { type: 'button', class: 'lk', onclick: f, ...p }, l);
    $('.ctx').replaceChildren(...[h('span', { role: 'status' }, ans.length ? `${shown().length} su ${ans.length}` : ''), any ? lk('Azzera filtri', () => { form = owner = prio = fig = find = ''; kind = 'all'; sum = false; bar(); draw(); }) : null, form ? lk(sum ? 'Chiudi riepilogo' : 'Riepilogo', () => { sum = !sum; draw(); $('.ctx [aria-pressed]')?.focus(); }, { 'aria-pressed': String(sum) }) : null, form ? lk('Scarica CSV', csv) : null, r ? lk('Modifica modulo', () => ui.edit(r.id)) : null, h('span', { class: 'sp' }),
      ex ? lk('Togli gli esempi', () => { const gone = loadAnswers().filter(a => a.sample); if (gone.some(a => a.id === open)) open = null; all(loadAnswers().filter(a => !a.sample)); bar(); say('Esempi rimossi', () => { all([...loadAnswers(), ...gone].sort((a, b) => b.at - a.at)); bar(); }); }) : null].filter(Boolean));
  }
  function draw() {
    if (!$('.desk') || busy) return; ui.counts(); drawTop(); const d = $('.desk'), L = shown(); order = view === 'board' ? Object.keys(STATES).flatMap(s => L.filter(a => a.state === s).map(a => a.id)) : L.map(a => a.id); if (open && !ans.some(a => a.id === open)) open = null;
    const mode = !ans.length ? 'void' : sum && form ? 'sum' : view; if (d.dataset.mode !== mode) { d.dataset.mode = mode; d.classList.remove('det'); d.replaceChildren(...(mode === 'list' ? [h('ul', { class: 'rows', 'aria-label': 'Richieste' }), h('article', { class: 'one' })] : mode === 'board' ? [h('div', { class: 'board' }), h('article', { class: 'one' })] : [])); }
    if (mode === 'void') return d.replaceChildren(h('div', { class: 'empty' }, ico('bell'), h('h2', {}, 'Nessuna richiesta'), h('p', {}, isLive() ? 'Ticket e candidature inviati dal sito arrivano qui, anche mentre la Centrale è aperta.' : 'Ticket e candidature inviati dal sito in questo browser arrivano qui, anche mentre la Centrale è aperta.'), isLive() ? null : h('button', { type: 'button', class: 'btn', onclick: samples }, 'Carica esempi')));
    if (mode === 'sum') return d.replaceChildren(summary(ans.filter(scope), known(form)));
    mode === 'list' ? rows(L) : board(L); detail(); glows.clear();
  }
  const mark = a => (glows.has(a.id) ? ' glow' : '') + (a.unread ? ' un' : '') + (a.id === open ? ' cur' : '');
  function rows(L) {
    const ul = $('.rows'), f = document.activeElement?.closest?.('.rows [data-id]')?.dataset.id, y = ul.scrollTop;
    ul.replaceChildren(...(L.length ? L.map(a => h('li', { class: 'rw' + mark(a) }, h('button', { type: 'button', 'data-id': a.id, 'aria-current': a.id === open ? 'true' : null, onclick: () => show(a.id) }, h('span', { class: 'who' }, face(sender(a)), roleIcon(a)), h('span', { class: 'mid' }, h('b', {}, sender(a), a.star ? glyph('star') : null), h('span', { class: 'ln' }, line(a)), h('small', {}, h('span', {}, code(a)), h('span', {}, a.roleName), a.owner ? h('span', {}, a.owner) : null, a.sample ? h('span', { class: 'tag' }, 'Esempio') : null)), h('span', { class: 'rt' }, when(moved(a)), chip(a), flag(a.priority)), a.unread ? h('span', { class: 'vh' }, 'Da leggere') : null))) : [h('li', { class: 'none' }, 'Nessuna richiesta con questi filtri.')]));
    ul.scrollTop = y; if (f) $(`.rows [data-id="${f}"]`)?.focus({ preventScroll: true });
  }

  /* ---------- board ---------- */
  function board(L) {
    const b = $('.board'), lb = COLS[only()], x = b.scrollLeft, ys = $$('.col ul').map(u => u.scrollTop), f = document.activeElement?.closest?.('.board [data-id]')?.dataset.id;
    b.replaceChildren(...Object.keys(STATES).map(s => { const C = L.filter(a => a.state === s); return h('section', { class: 'col ' + s, 'data-s': s, 'aria-label': lb[s] }, h('h2', {}, lb[s], h('em', {}, C.length)), h('ul', {}, C.length ? C.map(card) : h('li', { class: 'slot' }, 'Vuota'))); }));
    b.scrollLeft = x; $$('.col ul').forEach((u, i) => { u.scrollTop = ys[i] || 0; }); if (f) $(`.board [data-id="${f}"]`)?.focus({ preventScroll: true });
  }
  const card = a => h('li', { class: 'cd' + mark(a), 'data-c': a.id }, h('button', { type: 'button', class: 'co', 'data-id': a.id, onclick: () => show(a.id) }, h('span', { class: 'ct' }, roleIcon(a), h('b', {}, sender(a)), a.star ? glyph('star') : null), h('span', { class: 'ln' }, line(a)), h('small', {}, h('span', {}, code(a)), when(moved(a)), a.owner ? h('span', { class: 'ow' }, face(a.owner), a.owner) : null, flag(a.priority), a.sample ? h('span', { class: 'tag' }, 'Esempio') : null), a.unread ? h('span', { class: 'vh' }, 'Da leggere') : null),
    h('span', { class: 'cb' }, h('span', { class: 'grip cg', 'aria-hidden': 'true' }, glyph('grip')), ib('more', `Sposta ${code(a)}`, e => menu(e.currentTarget, Object.entries(statesOf(a.kind)).filter(([s]) => s !== a.state).map(([s, l]) => [{ ok: 'tick', no: 'x', new: 'back', wait: 'long' }[s], l, () => { setState(a, s); $(`.board [data-id="${a.id}"]`)?.focus(); }])))));
  // Mouse drags the whole card. Touch drags its handle, so the board can still scroll.
  root.addEventListener('pointerdown', e => {
    const li = e.target.closest('.cd'); if (!li || e.button || e.target.closest('.ib') || (e.pointerType !== 'mouse' && !e.target.closest('.cg'))) return; const a = ans.find(x => x.id === li.dataset.c); if (!a) return;
    const r = li.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top, b = $('.board'); let ghost = null, over = null, px = e.clientX, py = e.clientY, raf; if (e.target.closest('.cg')) e.preventDefault();
    const aim = () => { ghost.style.translate = `${Math.round((px - dx) / 4) * 4}px ${Math.round((py - dy) / 4) * 4}px`; const c = document.elementsFromPoint(px, py).find(n => n.classList?.contains('col')) || null; if (c !== over) { over?.classList.remove('over'); over = c; over?.classList.add('over'); } };
    const tick = () => { const q = b.getBoundingClientRect(), d = px < q.left + 50 ? -10 : px > q.right - 50 ? 10 : 0; if (d) { b.scrollLeft += d; aim(); } raf = requestAnimationFrame(tick); };
    const move = e => { px = e.clientX; py = e.clientY; if (!ghost) { if (Math.hypot(px - r.left - dx, py - r.top - dy) < 6) return; busy = true; ghost = li.cloneNode(true); const to = ghost.querySelectorAll('canvas'); li.querySelectorAll('canvas').forEach((c, i) => to[i].getContext('2d').drawImage(c, 0, 0)); ghost.className = 'cd ghost'; ghost.inert = true; ghost.style.width = r.width + 'px'; document.body.append(ghost); li.classList.add('hole'); b.classList.add('dragging'); getSelection()?.removeAllRanges(); raf = requestAnimationFrame(tick); } aim(); };
    const end = e => {
      removeEventListener('pointermove', move, true); removeEventListener('pointerup', end, true); removeEventListener('pointercancel', end, true); removeEventListener('keydown', esc, true); if (!ghost) return; cancelAnimationFrame(raf); busy = false; ghost.remove(); li.classList.remove('hole'); b.classList.remove('dragging'); over?.classList.remove('over');
      const stop = c => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', stop, true); setTimeout(() => removeEventListener('click', stop, true), 0);
      if (e.type === 'pointerup' && over && over.dataset.s !== a.state) { setState(a, over.dataset.s); const c = $(`.cd[data-c="${a.id}"]`); if (c) { c.classList.add('land'); c.scrollIntoView({ block: 'nearest', behavior: 'instant' }); } } else draw();
    }, esc = e => { if (e.key === 'Escape') { e.stopPropagation(); end(e); } };
    addEventListener('pointermove', move, true); addEventListener('pointerup', end, true); addEventListener('pointercancel', end, true); addEventListener('keydown', esc, true);
  });

  /* ---------- detail ---------- */
  const small = () => innerWidth <= 900, URLS = /https?:\/\/[^\s<>"“”]+/gi;
  function linked(text) { // only http and https become links, everything else stays text
    const out = []; let at = 0; for (const m of text.matchAll(URLS)) { const u = m[0].replace(/[.,;:!?)\]]+$/, ''); let ok = null; try { ok = new URL(u); } catch { /* not a link */ } if (!ok || !/^https?:$/.test(ok.protocol)) continue; out.push(text.slice(at, m.index), h('a', { href: ok.href, target: '_blank', rel: 'noopener noreferrer' }, u)); at = m.index + u.length; } out.push(text.slice(at)); return out;
  }
  function show(id, focus = true) {
    open = id; const a = ans.find(x => x.id === id); if (a?.unread && updateAnswer(id, x => { x.unread = false; })) ans = loadAnswers(); draw(); const el = $('.one'); if (!el) return; el.scrollTop = 0;
    if (focus && (small() || view === 'board')) $('.bk', el)?.focus({ preventScroll: true }); else $(`.desk [data-id="${id}"]:not(.one)`)?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
  function shut() { const id = open; open = null; draw(); $(`.desk button[data-id="${id}"]`)?.focus(); }
  function step(d) { if (!order.length || sum) return; const i = order.indexOf(open); show(order[i < 0 ? 0 : Math.max(0, Math.min(order.length - 1, i + d))], false); if (view === 'list' && !small()) $(`.rows [data-id="${open}"]`)?.focus({ preventScroll: true }); }
  function detail() {
    const el = $('.one'), a = ans.find(x => x.id === open); $('.desk').classList.toggle('det', !!a); document.body.classList.toggle('reading', !!a);
    if (!a) { el.dataset.id = ''; el.replaceChildren(view === 'list' ? h('div', { class: 'empty idle' }, ico('support'), h('h2', {}, 'Scegli una richiesta'), h('p', {}, 'J e K passano da una richiesta all’altra. R apre la risposta.')) : ''); return; }
    if (el.dataset.id !== a.id) build(el, a); sync(el, a);
  }
  function build(el, a) {
    el.dataset.id = a.id; const now = () => ans.find(x => x.id === a.id) || a, n = sender(a), talk = a.msgs.some(m => m.from !== 'log');
    const ta = h('textarea', { rows: 3, maxlength: 2000, value: drafts.get(a.id) || '', placeholder: `Scrivi a ${n}`, 'aria-label': `Risposta per ${n}`, class: 'say', oninput: () => { drafts.set(a.id, ta.value); go.disabled = !ta.value.trim(); }, onkeydown: e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); fire(); } } });
    const go = h('button', { type: 'button', class: 'btn', disabled: !ta.value.trim(), onclick: () => fire() }, 'Invia'), fire = () => { if (send(now(), ta.value)) { ta.value = ''; go.disabled = true; ta.focus(); } };
    const quick = h('button', { type: 'button', class: 'btn v', 'aria-haspopup': 'menu', onclick: () => { const Q = (cfg().quick || []).filter(q => q.text); if (!Q.length) return say('Nessuna risposta pronta. Aggiungile in Moduli, Impostazioni.'); menu(quick, Q.map(q => ['long', q.title || q.text.slice(0, 30), () => { const t = q.text.replaceAll('{nome}', n); ta.value = ta.value.trim() ? ta.value.trimEnd() + '\n' + t : t; ta.dispatchEvent(new Event('input')); ta.focus(); }])); } }, 'Risposte pronte');
    let nt; const saveNote = () => { clearTimeout(nt); nt = 0; if (updateAnswer(a.id, x => { x.note = note.value; })) ans = loadAnswers(); else lost(); }, note = h('textarea', { rows: 2, maxlength: 2000, value: a.note || '', placeholder: 'Appunti per lo staff', oninput: () => { clearTimeout(nt); nt = setTimeout(saveNote, 350); }, onchange: () => nt && saveNote() });
    el.replaceChildren(h('header', { class: 'oh' }, ib('back', 'Chiudi la richiesta', shut, { class: 'ib bk' }), h('span', { class: 'who' }, face(n), roleIcon(a)), h('div', { class: 'ot' }, h('h2', {}, n), h('small', {}, h('button', { type: 'button', class: 'cp', title: 'Copia il codice', onclick: async () => { try { await navigator.clipboard.writeText(code(a)); say(`${code(a)} copiato`); } catch { say('Copia non riuscita.'); } } }, code(a), glyph('copy')), h('span', {}, a.roleName), when(a.at), a.sample ? h('span', { class: 'tag' }, 'Esempio') : null)),
      h('div', { class: 'ox' }, ib('up', 'Precedente (K)', () => step(-1), { 'data-n': 'up' }), ib('down', 'Successiva (J)', () => step(1), { 'data-n': 'dn' }), ib('star', '', () => put(a.id, x => { x.star = !x.star; }), { class: 'ib st1' }), ib('bin', 'Elimina', () => remove(now())))),
      h('div', { class: 'acts' }), h('div', { class: 'picks' }),
      h('details', { class: 'ans', open: !talk }, h('summary', {}, 'Risposte del modulo'), h('dl', {}, a.items.filter(i => i.type !== 'info').map(i => h('div', {}, h('dt', {}, i.title || 'Domanda senza titolo'), h('dd', { class: val(i.value) ? '' : 'mute' }, Array.isArray(i.value) && i.value.length ? i.value.map(v => h('span', { class: 'pill' }, v)) : i.type === 'date' && /^\d{4}-\d\d-\d\d$/.test(val(i.value)) ? new Date(i.value + 'T12:00').toLocaleDateString('it-IT') : val(i.value) ? linked(val(i.value)) : 'Nessuna risposta'))))),
      h('section', { class: 'talk', 'aria-label': 'Conversazione' }, h('h3', {}, 'Conversazione'), h('ol', { class: 'chat' }), h('div', { class: 'cmp' }, ta, h('div', { class: 'row' }, quick, h('span', { class: 'sp' }), h('small', { class: 'kb' }, 'Ctrl+Invio'), go))),
      h('label', { class: 'priv' }, h('span', {}, 'Nota privata'), h('small', {}, 'La vede solo lo staff.'), note)); el.dataset.sig = '';
  }
  function sync(el, a) {
    const s = $('.st1', el), t = a.star ? 'Togli dalle preferite' : 'Aggiungi alle preferite'; s.title = t; s.setAttribute('aria-label', t); s.setAttribute('aria-pressed', String(!!a.star)); const i = order.indexOf(a.id); $('[data-n=up]', el).disabled = i <= 0; $('[data-n=dn]', el).disabled = i < 0 || i >= order.length - 1;
    const sig = JSON.stringify([a.state, a.priority, a.owner, me, staff(), a.msgs.length]); if (el.dataset.sig === sig) return; el.dataset.sig = sig;
    const f = document.activeElement, back = !el.contains(f) ? null : f.dataset.a ? `[data-a=${f.dataset.a}]` : f.closest('.picks') && f.id ? '#' + f.id : null, tk = a.kind === 'ticket', act = (k, l, c, fn) => h('button', { type: 'button', class: 'btn ' + c, 'data-a': k, onclick: () => fn(ans.find(x => x.id === a.id) || a) }, l);
    $('.acts', el).replaceChildren(...[isOpen(a) && (!a.owner || a.owner !== myName()) ? act('take', 'Prendi in carico', 'v', take) : null, isOpen(a) ? act('ok', tk ? 'Risolvi' : 'Accetta', 'gr', x => setState(x, 'ok')) : null, isOpen(a) ? act('no', tk ? 'Chiudi' : 'Rifiuta', 'red', x => setState(x, 'no')) : null, !isOpen(a) ? act('re', tk ? 'Riapri il ticket' : 'Rimetti in valutazione', 'v', x => setState(x, 'wait')) : null].filter(Boolean));
    const dd = (id, label, items, now, fn) => h('div', { class: 'pk' }, h('span', { id: `one-${id}-l` }, label), dropdown({ id: 'one-' + id, 'aria-label': label }, items.map(x => ({ text: x[1] })), items.findIndex(x => x[0] === now), i => fn(ans.find(x => x.id === a.id) || a, items[i][0]))), names = [...new Set([...staff(), a.owner].filter(Boolean))];
    $('.picks', el).replaceChildren(dd('state', 'Stato', Object.entries(statesOf(a.kind)), a.state, setState), dd('prio', 'Priorità', Object.entries(PRIORITIES), a.priority, setPrio), dd('owner', 'Assegnato a', [['', 'Nessuno'], ...names.map(n => [n, n])], a.owner, setOwner));
    const ol = $('.chat', el), n = sender(a); ol.replaceChildren(h('li', { class: 'log' }, `${n} ha inviato ${tk ? 'il ticket' : 'la candidatura'}, `, when(a.at)), ...a.msgs.map(m => m.from === 'log' ? h('li', { class: 'log' }, `${m.name} ${m.text}, `, when(m.at)) : h('li', { class: 'ms ' + (m.from === 'staff' ? 'me' : 'th') }, face(m.from === 'staff' ? m.name || 'Staff' : n), h('div', {}, h('small', {}, h('b', {}, m.name || (m.from === 'staff' ? 'Staff' : n)), when(m.at)), h('p', {}, linked(m.text)))))); ol.scrollTop = ol.scrollHeight;
    if (back) ($(back, el) || $('.acts .btn', el))?.focus({ preventScroll: true });
  }

  /* ---------- per form: summary, CSV, samples ---------- */
  function summary(all, r) {
    const qs = r ? r.questions : [...new Map(all.flatMap(a => a.items).map(i => [i.id, { options: [], ...i }])).values()];
    return h('div', { class: 'sum' }, qs.filter(q => q.type !== 'info').map(q => {
      const v = all.map(a => a.items.find(i => i.id === q.id)?.value).filter(x => val(x)), box = h('section', {}, h('h3', {}, q.title || 'Domanda senza titolo'), h('p', { class: 'quiet' }, v.length === 1 ? '1 risposta' : `${v.length} risposte`));
      if (hasOptions(q.type) || q.type === 'scale') {
        const cnt = new Map(hasOptions(q.type) ? q.options.map(o => [o, 0]) : !r ? [] : Array.from({ length: q.to - q.from + 1 }, (_, i) => [String(q.from + i), 0])); v.flat().forEach(x => cnt.set(String(x), (cnt.get(String(x)) || 0) + 1)); const top = Math.max(1, ...cnt.values());
        if (q.type === 'scale' && v.length) box.append(h('p', { class: 'avg' }, 'Media ', h('b', {}, (v.reduce((s, x) => s + +x, 0) / v.length).toLocaleString('it-IT', { maximumFractionDigits: 1 })), r ? ` su ${q.to}` : ''));
        box.append(h('table', {}, h('tbody', {}, [...cnt].map(([k, n]) => h('tr', {}, h('th', { scope: 'row' }, k), h('td', {}, h('i', { style: `width:${n / top * 100}%` })), h('td', {}, `${n} (${v.length ? Math.round(n / v.length * 100) : 0}%)`))))));
      } else box.append(h('ul', {}, v.slice(0, 5).map(x => h('li', {}, val(x))), v.length > 5 ? h('li', { class: 'quiet' }, `e altre ${v.length - 5}`) : null)); return box;
    }));
  }
  // A leading = + - @ would run as a formula in a spreadsheet, so those cells get an apostrophe.
  const cell = v => { v = val(v); if (/^\s*[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  function csv() {
    const L = shown(), r = known(form), cols = new Map((r?.questions || []).filter(q => q.type !== 'info').map(q => [q.id, q.title])); L.forEach(a => a.items.forEach(i => { if (i.type !== 'info' && !cols.has(i.id)) cols.set(i.id, i.title); }));
    const rows = [['Codice', 'Modulo', 'Data', 'Stato', 'Priorità', 'Assegnato a', 'Preferita', 'Conversazione', 'Nota privata', 'Esempio', ...cols.values()], ...L.map(a => [code(a), a.roleName, new Date(a.at).toLocaleString('it-IT'), statesOf(a.kind)[a.state], PRIORITIES[a.priority], a.owner, a.star ? 'Sì' : 'No', a.msgs.filter(m => m.from !== 'log').map(m => `${m.name}: ${m.text}`).join('\n'), a.note, a.sample ? 'Sì' : 'No', ...[...cols.keys()].map(k => a.items.find(i => i.id === k)?.value)])];
    ui.save(`richieste-${(r?.name || 'moduli eliminati').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`, '\ufeff' + rows.map(x => x.map(cell).join(';')).join('\r\n'), 'text/csv;charset=utf-8'); say('CSV scaricato');
  }
  function samples() {
    const R = cfg().roles.filter(r => r.questions.length), T = R.filter(r => r.kind === 'ticket'), J = R.filter(r => r.kind !== 'ticket'), had = loadAnswers(), n0 = Math.max(0, ...had.map(a => a.num || 0)), now = Date.now(), M = 6e4, H = 36e5, rnd = a => a[Math.random() * a.length | 0]; if (!R.length) return say('Crea prima un modulo con almeno una domanda.');
    const nm = ['esempio_luna', 'esempio_ferro', 'esempio_nether', 'esempio_volpe', 'esempio_quarzo', 'esempio_pixel', 'esempio_rana', 'esempio_miele', 'esempio_cobalto', 'esempio_nebbia', 'esempio_tuono', 'esempio_felce'], S = 'Staff di esempio';
    const text = { ticket: ['Testo di esempio: da ieri sera non riesco più a entrare, compare un errore di connessione.', 'Testo di esempio: è capitato vicino allo spawn, c’erano altri due giocatori.', 'Testo di esempio: dopo il riavvio mancano due casse nella mia isola.'], job: ['Testo di esempio: ascolto entrambe le parti, salvo gli screenshot e ne parlo con lo staff.', 'Testo di esempio: aiuto già i nuovi arrivati in chat e vorrei farlo con più strumenti.', 'Testo di esempio: resto calmo, applico il regolamento e spiego la decisione.'] };
    const make = (q, i, k) => { if (q.type === 'short') return { number: String(Math.max(q.min || 0, 14) + (Math.random() * 12 | 0)), email: nm[i] + '@example.com', url: 'https://example.com/' + nm[i] }[q.check] || nm[i]; if (q.type === 'long') return rnd(text[k]); if (q.type === 'multi') return [...q.options].sort(() => Math.random() - .5).slice(0, Math.min(q.options.length, q.max || 9, 1 + (Math.random() * 3 | 0))); if (hasOptions(q.type)) return rnd(q.options); if (q.type === 'scale') return String(q.from + Math.round((q.to - q.from) * (.35 + Math.random() * .65))); return q.type === 'date' ? new Date(now - i * 864e5).toISOString().slice(0, 10) : ''; };
    // [kind, age, state, priority, owned, star, conversation as [from, minutes after sending, text]]
    const plan = [['ticket', 4 * M, 'new', 'top'], ['job', 26 * M, 'new', 'mid'], ['ticket', 2 * H, 'wait', 'high', 1, 0, [['staff', 9, 'Ciao, ci pensiamo noi. Ti compare un codice di errore?'], ['user', 31, 'Sì, dice “Connection timed out”. Ecco lo screenshot: https://example.com/errore']]], ['job', 5 * H, 'wait', 'mid', 1, 1, [['staff', 70, 'Ciao, la tua candidatura ci piace. Quando saresti libero per un colloquio?']]], ['ticket', 7 * H, 'new', 'mid'], ['job', 11 * H, 'new', 'low'], ['ticket', 26 * H, 'wait', 'top', 0, 0, [['user', 200, 'Ci sono novità? Il giocatore è ancora in arena.']]], ['ticket', 31 * H, 'ok', 'mid', 1, 0, [['staff', 12, 'Ti abbiamo restituito gli oggetti. Controlla il forziere allo spawn.'], ['user', 40, 'Trovati, grazie!']]], ['job', 50 * H, 'ok', 'high', 1, 1, [['staff', 300, 'Benvenuto nello staff. Ti aspettiamo sul Discord.']]], ['ticket', 74 * H, 'no', 'low', 1], ['job', 98 * H, 'no', 'mid', 1], ['ticket', 120 * H, 'ok', 'mid', 1]];
    const made = plan.map(([k, ago, state, priority, own, star, talk = []], i) => { const pool = k === 'ticket' ? T : J, r = pool.length ? pool[i % pool.length] : R[i % R.length], kd = r.kind === 'ticket' ? 'ticket' : 'job', at = now - ago, ow = own ? staff()[0] || S : ''; return { id: uid(), role: r.id, roleName: r.name, kind: kd, num: n0 + plan.length - i, at, state, priority, owner: ow, star: !!star, note: i === 3 ? 'Nota di esempio: sentire anche gli altri prima del colloquio.' : '', unread: state === 'new' || (state === 'wait' && talk.at(-1)?.[0] === 'user'), news: false, sample: true, msgs: [...(own ? [{ from: 'log', name: ow, text: 'ha preso in carico la richiesta', at: at + 5 * M }] : []), ...talk.map(([from, m, t]) => ({ from, name: from === 'staff' ? ow || S : nm[i], text: t, at: at + m * M }))], items: r.questions.map(q => ({ id: q.id, type: q.type, title: q.title, value: make(q, i, kd) })) }; });
    all([...made, ...had]); bar();
  }

  /* ---------- live ---------- */
  const said = a => a.msgs.filter(m => m.from === 'user').length;
  function refresh() { // the answers changed elsewhere
    const old = new Map(ans.map(a => [a.id, a])); ans = loadAnswers(); const news = ans.filter(a => a.unread && (!old.has(a.id) || said(a) > said(old.get(a.id)))), here = !root.hidden && document.hasFocus();
    news.forEach(a => glows.add(a.id)); if (here && news.some(a => a.id === open) && updateAnswer(open, x => { x.unread = false; })) ans = loadAnswers();
    if (root.hidden) ui.counts(); else { draw(); if (!$('.tools .dropped')) bar(); } if (!news.length) return; if (sound) ding(); const a = news[0]; say(news.length > 1 ? `${news.length} novità in Centrale` : `${code(a)}: ${old.has(a.id) ? 'nuovo messaggio di' : 'nuova richiesta di'} ${sender(a)}`);
  }
  setInterval(() => $$('time[data-t]').forEach(t => { t.textContent = age(+t.dataset.t); }), 3e4);
  addEventListener('keydown', e => {
    if (root.hidden || root.closest('[inert]') || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || document.querySelector('dialog[open],.menu')) return;
    if (e.target.closest?.('input,textarea,select,[role=combobox],[contenteditable]')) { if (e.key === 'Escape' && e.target.matches('.one textarea')) $('.bk')?.focus(); return; }
    const k = e.key.toLowerCase(); if (k === 'j' || k === 'k') { e.preventDefault(); step(k === 'j' ? 1 : -1); } else if (k === 'r' && open) { e.preventDefault(); $('.say')?.focus(); } else if (k === 'escape' && open) shut();
  });
  return {
    form: () => form, pick(id) { form = id; kind = 'all'; sum = false; bar(); draw(); },
    load() { ans = loadAnswers(); }, show() { root.hidden = false; frame(); }, hide() { root.hidden = true; document.body.classList.remove('reading'); }, refresh, redraw() { if (!root.hidden) { bar(); draw(); } },
    unread: () => ans.filter(a => a.unread).length, count: id => ans.filter(a => a.role === id).length, fresh: id => ans.filter(a => a.role === id && a.unread).length, filter(id) { form = id; kind = 'all'; owner = prio = fig = find = ''; sum = false; open = null; },
  };
}
