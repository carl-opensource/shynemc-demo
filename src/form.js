// Questionnaire renderer, shared by the public site and the live preview in /admin. User text always goes through textContent.
import { icon } from './icons.js';
export const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'text') e.textContent = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...kids.flat().filter(k => k != null && k !== false)); return e;
};
const TESTS = {
  number: [v => /^-?\d+([.,]\d+)?$/.test(v), 'Scrivi solo un numero.'],
  email: [v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), 'Scrivi un’email completa, per esempio nome@esempio.it.'],
  discord: [v => /^@?(?!.*\.\.)[a-z0-9._]{2,32}(#\d{4})?$/i.test(v), 'Scrivi il nome utente Discord, non il nome visualizzato: lettere, numeri, punti e trattini bassi.'],
  mc: [v => /^\.?[a-z0-9_ ]{3,16}$/i.test(v), 'Scrivi il nome come appare in gioco: da 3 a 16 lettere, numeri o trattini bassi.'],
  url: [v => { try { return /^https?:$/.test(new URL(v).protocol) && v.includes('.'); } catch { return false; } }, 'Incolla un link completo, che inizia con https://'],
};
let serial = 0;

// Small popup under a field: opens upwards when there is no room, closes on outside click, Escape or focus leaving.
function popup(wrap, box, onToggle) {
  const out = e => { if (!wrap.contains(e.target)) set(false); };
  function set(on) {
    if (box.hidden === !on) return; box.hidden = !on; wrap.classList.toggle('open', on); document[on ? 'addEventListener' : 'removeEventListener']('pointerdown', out, true);
    if (on) { box.classList.remove('up'); const b = box.getBoundingClientRect(), f = wrap.getBoundingClientRect(); box.classList.toggle('up', b.bottom > innerHeight - 8 && f.top - b.height > 90); }
    onToggle?.(on);
  }
  box.hidden = true; wrap.addEventListener('focusout', e => { if (e.relatedTarget && !wrap.contains(e.relatedTarget)) set(false); }); return set;
}
// Select-only combobox. items: [{ text, dim }]; pick(index) runs on choice.
function dropdown(props, items, index, pick) {
  const id = props.id, text = h('span'), btn = h('button', { ...props, type: 'button', class: 'dd', role: 'combobox', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-controls': id + '-x' }, text), list = h('ul', { class: 'ddl', role: 'listbox', id: id + '-x', 'aria-labelledby': id + '-l' }), wrap = h('div', { class: 'sel' }, btn, list);
  let cur = index, at = Math.max(0, index), typed = '', tt;
  const opts = items.map((o, i) => { const li = h('li', { role: 'option', id: `${id}-x${i}` }, h('span', { text: o.text })); li.addEventListener('pointerdown', e => e.preventDefault()); li.addEventListener('pointermove', () => move(i, false)); li.addEventListener('click', () => choose(i)); return li; }); list.append(...opts);
  const paint = () => { text.textContent = cur < 0 ? 'Scegli' : items[cur].text; btn.classList.toggle('empty', cur < 0); opts.forEach((o, i) => o.setAttribute('aria-selected', i === cur)); };
  const move = (i, scroll = true) => { at = Math.max(0, Math.min(items.length - 1, i)); opts.forEach((o, k) => o.classList.toggle('at', k === at)); btn.setAttribute('aria-activedescendant', opts[at].id); if (scroll) { const o = opts[at]; if (o.offsetTop < list.scrollTop) list.scrollTop = o.offsetTop; else if (o.offsetTop + o.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = o.offsetTop + o.offsetHeight - list.clientHeight; } };
  const set = popup(wrap, list, on => { btn.setAttribute('aria-expanded', on); if (on) move(Math.max(0, cur)); else btn.removeAttribute('aria-activedescendant'); });
  const choose = i => { cur = i; paint(); set(false); btn.focus({ preventScroll: true }); pick(i); };
  btn.addEventListener('click', () => { if (items.length) set(list.hidden); });
  btn.addEventListener('keydown', e => {
    const open = !list.hidden, k = e.key; if (!items.length) return;
    if (k === 'Escape' && open) { e.stopPropagation(); e.preventDefault(); return set(false); }
    if (k === 'Tab') { if (open) set(false); return; }
    if (k === 'Enter' || k === ' ') { e.preventDefault(); return open ? choose(at) : set(true); }
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[k];
    if (to !== undefined) { e.preventDefault(); if (!open) set(true); else move(to); return; }
    if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { clearTimeout(tt); typed += k.toLowerCase(); tt = setTimeout(() => { typed = ''; }, 600); const i = items.findIndex(o => o.text.toLowerCase().startsWith(typed)); if (i >= 0) { if (!open) set(true); move(i); } }
  }); paint(); return wrap;
}
// Typing in the field stays native; the calendar is ours.
const MONTHS = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
function calendar(input) {
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, btn = h('button', { type: 'button', class: 'calb', 'aria-label': 'Apri il calendario', 'aria-expanded': 'false' }), box = h('div', { class: 'cal', role: 'group', 'aria-label': 'Calendario' }), wrap = h('div', { class: 'dat' }, input, btn, box);
  let day = new Date();
  const draw = focus => {
    const y = day.getFullYear(), m = day.getMonth(), lead = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate(), nav = (d, t) => h('button', { type: 'button', class: 'nav', 'aria-label': t, onclick: () => { day = new Date(y, m + d, 1); draw(); box.querySelectorAll('.nav')[d < 0 ? 0 : 1].focus(); } }, h('i', { class: d < 0 ? 'l' : 'r' }));
    const grid = h('div', { class: 'days' }, ['L', 'M', 'M', 'G', 'V', 'S', 'D'].map(t => h('b', { 'aria-hidden': 'true', text: t })), Array.from({ length: lead }, () => h('span')), Array.from({ length: n }, (_, i) => { const d = new Date(y, m, i + 1), v = iso(d); return h('button', { type: 'button', text: i + 1, 'data-v': v, tabindex: i + 1 === day.getDate() ? 0 : -1, 'aria-label': `${i + 1} ${MONTHS[m]} ${y}`, 'aria-pressed': String(v === input.value), class: v === iso(new Date()) ? 'today' : null, onclick: () => { input.value = v; input.dispatchEvent(new Event('input')); set(false); btn.focus({ preventScroll: true }); } }); }));
    box.replaceChildren(h('div', { class: 'top' }, nav(-1, 'Mese precedente'), h('strong', { 'aria-live': 'polite', text: `${MONTHS[m]} ${y}` }), nav(1, 'Mese successivo')), grid); if (focus) box.querySelector('[tabindex="0"]').focus({ preventScroll: true });
  };
  const set = popup(wrap, box, on => btn.setAttribute('aria-expanded', on));
  btn.addEventListener('click', () => { if (!box.hidden) return set(false); const v = input.value && new Date(input.value + 'T12:00'); day = v && !isNaN(v) ? v : new Date(); draw(); set(true); draw(true); });
  box.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.stopPropagation(); set(false); return btn.focus({ preventScroll: true }); }
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!d || !e.target.dataset.v) return; e.preventDefault(); day = new Date(e.target.dataset.v + 'T12:00'); day.setDate(day.getDate() + d); draw(true);
  }); return wrap;
}

// state per question: { v: string | string[], o: "Altro" chosen, t: text typed in "Altro" }
export function renderForm(root, role, { preview = false, answers = {}, reqs = [], onInput, onSubmit } = {}) {
  const st = {}, ns = 'f' + ++serial, ask = role.questions.filter(q => q.type !== 'info'), errs = {}, boxes = {};
  for (const q of ask) { const a = answers[q.id], multi = q.type === 'multi'; st[q.id] = { v: multi ? (Array.isArray(a?.v) ? a.v.filter(x => q.options.includes(x)) : []) : typeof a?.v === 'string' ? a.v : '', o: !!a?.o && q.other, t: typeof a?.t === 'string' ? a.t : '' }; if ((q.type === 'single' || q.type === 'drop') && !q.options.includes(st[q.id].v)) st[q.id].v = ''; }
  const value = q => { const s = st[q.id], extra = s.o && s.t.trim(); return q.type === 'multi' ? [...s.v, ...(extra ? [extra] : [])] : s.o ? extra || '' : String(s.v).trim(); };
  const filled = q => value(q).length > 0;
  function problem(q) {
    const v = value(q), s = st[q.id];
    if (s.o && !s.t.trim()) return 'Hai scelto Altro: scrivi la tua risposta.';
    if (!v.length) return q.req ? ({ single: 'Scegli una risposta.', multi: 'Scegli almeno una risposta.', drop: 'Scegli una voce dal menu.', scale: 'Scegli un valore sulla scala.', date: 'Scegli una data.' }[q.type] || 'Rispondi a questa domanda per continuare.') : '';
    if (q.type === 'multi' && q.max && v.length > q.max) return `Puoi scegliere al massimo ${q.max} risposte.`;
    if (q.type === 'short' && TESTS[q.check]) { const [ok, msg] = TESTS[q.check]; if (!ok(v)) return msg; }
    if (q.type === 'short' && q.check === 'number') { const n = +v.replace(',', '.'); if (q.min && n < q.min) return `Il valore minimo è ${q.min}.`; if (q.limit && n > q.limit) return `Il valore massimo è ${q.limit}.`; return ''; }
    if ((q.type === 'short' || q.type === 'long') && q.min && v.length < q.min) return `Aggiungi qualche dettaglio: servono almeno ${q.min} caratteri, ora sono ${v.length}.`;
    if ((q.type === 'short' || q.type === 'long') && q.limit && v.length > q.limit) return `Il testo è troppo lungo: il limite è di ${q.limit} caratteri.`;
    return '';
  }
  const show = (q, msg) => { const e = errs[q.id]; e.textContent = msg; e.hidden = !msg; boxes[q.id].classList.toggle('bad', !!msg); boxes[q.id].querySelectorAll('input,textarea,.dd').forEach(i => msg ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid')); };
  const bar = h('div', { class: 'fxp', role: 'progressbar', 'aria-label': 'Risposte date', 'aria-valuemin': 0, 'aria-valuemax': ask.length }, h('i')), lvl = h('b', { class: 'lvl' });
  const progress = () => { const n = ask.filter(filled).length; bar.firstChild.style.width = (ask.length ? n / ask.length * 100 : 0) + '%'; bar.setAttribute('aria-valuenow', n); lvl.textContent = `${n} di ${ask.length}`; ask.forEach(q => boxes[q.id].classList.toggle('done', filled(q) && !problem(q))); };
  const changed = q => { if (!errs[q.id].hidden) show(q, problem(q)); progress(); onInput?.(st); };

  function control(q, id, labelId) {
    const s = st[q.id], desc = `${id}-e ${q.help ? id + '-h' : ''}`.trim(), base = { id, name: id, 'aria-describedby': desc, 'aria-required': q.req || null };
    if (q.type === 'short' || q.type === 'long') {
      const cap = q.check !== 'number' && q.limit, count = q.check !== 'number' && (cap || q.min) ? h('small', { class: 'count' }) : null, tick = () => { if (count) count.textContent = cap ? `${s.v.length} / ${q.limit}` : `${s.v.length} caratteri`; };
      const f = q.type === 'long' ? h('textarea', { ...base, rows: 5 }) : h('input', { ...base, type: q.check === 'email' ? 'email' : q.check === 'url' ? 'url' : 'text', inputmode: q.check === 'number' ? 'decimal' : null, autocomplete: q.check === 'email' ? 'email' : 'off', autocapitalize: q.check === 'none' ? null : 'none', spellcheck: q.check === 'none' ? null : 'false' });
      f.value = s.v; f.addEventListener('input', () => { s.v = f.value; tick(); changed(q); }); f.addEventListener('change', () => { if (filled(q)) show(q, problem(q)); }); tick(); return [f, count];
    }
    if (q.type === 'date') { const f = h('input', { ...base, type: 'date' }); f.value = s.v; f.addEventListener('input', () => { s.v = f.value; changed(q); }); return [calendar(f)]; }
    const otherBox = h('input', { type: 'text', class: 'oth', 'aria-label': 'Altro: scrivi la tua risposta', placeholder: 'Scrivi qui' }); otherBox.value = s.t; otherBox.addEventListener('input', () => { s.t = otherBox.value; changed(q); });
    if (q.type === 'drop') {
      const n = q.options.length, sync = () => { otherBox.hidden = !s.o; }; sync();
      const { name, ...props } = base, box = dropdown({ ...props, 'aria-labelledby': `${labelId} ${id}` }, [...q.options, ...(q.other ? ['Altro'] : [])].map(text => ({ text })), s.o ? n : s.v ? q.options.indexOf(s.v) : -1, i => { s.o = q.other && i === n; s.v = s.o ? '' : q.options[i]; sync(); if (s.o) otherBox.focus(); changed(q); }); return [box, otherBox];
    }
    if (q.type === 'scale') {
      const n = []; for (let i = q.from; i <= q.to; i++) n.push(i); const wrap = h('div', { class: 'scale', role: 'radiogroup', 'aria-labelledby': labelId, 'aria-describedby': desc });
      const paint = () => [...wrap.children].forEach((l, k) => l.classList.toggle('lit', s.v !== '' && n[k] <= +s.v));
      wrap.append(...n.map(i => { const r = h('input', { type: 'radio', name: id, value: i }); r.checked = s.v === String(i); r.addEventListener('change', () => { s.v = String(i); paint(); changed(q); }); return h('label', {}, r, h('span', { text: i })); })); paint();
      return [wrap, (q.low || q.high) && h('div', { class: 'ends' }, h('span', { text: q.low }), h('span', { text: q.high }))];
    }
    const multi = q.type === 'multi', wrap = h('div', { class: 'opts', role: multi ? 'group' : 'radiogroup', 'aria-labelledby': labelId, 'aria-describedby': desc }), all = [];
    const cap = () => { if (multi && q.max) { const n = s.v.length + (s.o ? 1 : 0); all.forEach(i => { i.disabled = !i.checked && n >= q.max; }); } };
    const add = (text, isOther) => {
      const i = h('input', { type: multi ? 'checkbox' : 'radio', name: id }); i.checked = isOther ? s.o : multi ? s.v.includes(text) : !s.o && s.v === text; all.push(i);
      i.addEventListener('change', () => {
        if (isOther) { s.o = i.checked; if (!multi) s.v = ''; if (s.o) otherBox.focus(); }
        else if (multi) s.v = q.options.filter(o => o === text ? i.checked : s.v.includes(o)); else { s.v = text; s.o = false; }
        cap(); changed(q);
      });
      wrap.append(h('div', { class: 'opt' }, h('label', {}, i, h('span', { text })), isOther && otherBox));
      if (isOther) otherBox.addEventListener('input', () => { if (otherBox.value && !i.checked && !i.disabled) { i.checked = true; s.o = true; if (!multi) s.v = ''; cap(); changed(q); } });
    };
    q.options.forEach(o => add(o, false)); if (q.other) add('Altro', true); cap(); return [wrap, multi && q.max ? h('small', { class: 'count', text: `Puoi sceglierne al massimo ${q.max}` }) : null];
  }

  const ticket = role.kind === 'ticket', form = h('form', { class: 'sheet', novalidate: true, 'aria-label': role.name });
  form.append(h('header', {}, icon(role.icon), h('div', {}, h('h2', { text: role.name }), role.intro && h('p', { text: role.intro }))));
  if (!ticket && reqs.length) form.append(h('div', { class: 'reqs' }, h('h3', { text: 'Requisiti obbligatori' }), h('ul', {}, reqs.map(r => h('li', { text: r })))));
  form.append(h('div', { class: 'prog' }, bar, lvl));
  for (const q of role.questions) {
    const id = `${ns}-${q.id}`, L = id + '-l';
    if (q.type === 'info') { form.append(h('div', { class: 'q info' }, h('h3', { text: q.title || 'Titolo' }), q.help && h('p', { text: q.help }))); continue; }
    const group = q.type === 'single' || q.type === 'multi' || q.type === 'scale', title = h(group ? 'div' : 'label', { class: 'ttl', id: L, for: group ? null : id }, h('span', { text: q.title || 'Domanda senza titolo' }), q.req && h('em', { text: 'Obbligatoria' }));
    errs[q.id] = h('p', { class: 'err', id: id + '-e', hidden: true });
    form.append(boxes[q.id] = h('div', { class: 'q', 'data-q': q.id }, title, q.help && h('p', { class: 'hlp', id: id + '-h', text: q.help }), control(q, id, L), errs[q.id]));
  }
  if (!role.questions.length) form.append(h('p', { class: 'q', text: 'Questo modulo non ha ancora domande.' }));
  form.append(h('footer', {}, h('button', { class: 'btn', type: preview ? 'button' : 'submit' }, ticket ? 'Apri il ticket' : 'Invia candidatura')));
  const validate = () => { let first = null; for (const q of ask) { const m = problem(q); show(q, m); if (m && !first) first = q; } if (first) { const b = boxes[first.id]; b.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); b.querySelector('input:not(:disabled,[hidden]),textarea,.dd')?.focus({ preventScroll: true }); } return !first; };
  const values = () => ask.map(q => ({ id: q.id, type: q.type, title: q.title, value: value(q) }));
  form.addEventListener('submit', e => { e.preventDefault(); if (!preview && validate()) onSubmit?.(values()); });
  root.replaceChildren(form); progress();
  return { values, validate, destroy: () => form.remove() };
}
