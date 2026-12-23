// Notice board (staff applications) and ticket desk on the public site. Both open the same questionnaire.
import { loadConfig, loadAnswers, addAnswer, loadDraft, saveDraft, clearDraft, onChange, statesOf, code } from './store.js';
import { renderForm, h } from './form.js';
import { icon, drawIcon } from './icons.js';
import { wipe, burst } from './fx.js';
const MINE = 'shyne.mine', $ = s => document.querySelector(s);
const mine = () => { try { return JSON.parse(localStorage.getItem(MINE)) || []; } catch { return []; } };
const remember = id => { try { localStorage.setItem(MINE, JSON.stringify([id, ...mine()].slice(0, 50))); } catch { /* the answer itself was saved, only the shortcut is lost */ } };

// Icons move while their button is hovered or focused.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function lively(el, canvas, name) {
  if (still) return; let on = false, t0 = 0; const g = canvas.getContext('2d');
  const run = ms => { if (!on || !canvas.isConnected) { drawIcon(g, name); return; } t0 ||= ms; drawIcon(g, name, (ms - t0) / 1000); requestAnimationFrame(run); };
  const start = () => { if (on) return; on = true; t0 = 0; requestAnimationFrame(run); }, stop = () => { on = false; };
  el.addEventListener('pointerenter', start); el.addEventListener('focusin', start); el.addEventListener('pointerleave', stop); el.addEventListener('focusout', stop);
}

export function initPortal({ say, copy, relayout }) {
  const board = $('.board'), desk = $('#desk'), body = $('#desk .body'), stubs = $('.stubs'); let from = null, current = null, saveT;

  /* ---------- lists on the page ---------- */
  const history = kind => {
    const ids = mine(), list = loadAnswers().filter(a => ids.includes(a.id) && (a.kind || 'job') === kind); if (!list.length) return null;
    return h('div', { class: 'mine' }, h('h3', { text: kind === 'ticket' ? 'I tuoi ticket' : 'Le tue candidature' }), h('ul', {}, list.map(a => h('li', {}, h('b', { text: code(a) }), h('span', { text: a.roleName }), h('em', { class: 'st ' + a.state, text: statesOf(kind)[a.state] }), a.reply && h('p', {}, h('strong', { text: 'Risposta dello staff: ' }), a.reply)))));
  };
  function draw() {
    const c = loadConfig(), jobs = c.roles.filter(r => (r.kind || 'job') === 'job' && r.on), tick = c.roles.filter(r => r.kind === 'ticket' && r.on);
    const closed = !c.open || !jobs.length;
    board.replaceChildren(...[
      closed ? h('div', { class: 'shut' }, icon('guild'), h('h3', { text: 'Candidature chiuse' }), h('p', { text: c.notice || 'Le candidature sono chiuse.' }))
        : h('div', { class: 'cards' }, jobs.map(r => { const ic = icon(r.icon), draft = Object.keys(loadDraft(r.id)).length, b = h('button', { class: 'card', type: 'button', onclick: e => open(r.id, e) }, ic, h('strong', { text: r.name }), h('span', { text: r.desc }), h('i', { class: 'btn v', text: draft ? 'Continua la bozza' : 'Candidati' })); lively(b, ic, r.icon); return b; })),
      !closed && (c.reqs || []).length ? h('div', { class: 'pinned' }, h('h3', { text: 'Requisiti obbligatori' }), h('ul', {}, c.reqs.map(r => h('li', { text: r }))), h('a', { href: '#regole', text: 'Leggi il regolamento' })) : null,
      history('job')].filter(Boolean));
    stubs.replaceChildren(...[
      c.tickets === false || !tick.length ? h('p', { class: 'nostub', text: 'I ticket sono chiusi in questo momento. Scrivici per email o passa dal Discord.' })
        : h('div', { class: 'row3' }, tick.map(r => { const ic = icon(r.icon), b = h('button', { class: 'stub i-' + r.icon, type: 'button', onclick: e => open(r.id, e) }, h('span', { class: 'side' }, ic), h('span', { class: 'main' }, h('strong', { text: r.name }), h('span', { text: r.desc }))); lively(b, ic, r.icon); return b; })),
      history('ticket')].filter(Boolean));
  }
  const refresh = () => { draw(); relayout(); };

  /* ---------- the desk: a full page over the site ---------- */
  const others = () => [...document.body.children].filter(e => e !== desk && e.id !== 'toast' && e.tagName !== 'SCRIPT' && e.tagName !== 'CANVAS');
  const showDesk = on => { desk.hidden = !on; others().forEach(e => { e.inert = on; }); document.documentElement.classList.toggle('locked', on); };
  async function open(id, e) {
    const c = loadConfig(), r = c.roles.find(x => x.id === id && x.on); if (!r) { refresh(); return say('Modulo chiuso', 'Lo staff lo ha appena disattivato'); }
    from = e?.currentTarget?.querySelector('strong')?.textContent; const box = e?.currentTarget?.getBoundingClientRect?.(), at = box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : undefined;
    await wipe(async () => {
      current = r; body.replaceChildren(); const slot = h('div'); body.append(slot); let saved = null;
      renderForm(slot, r, { answers: loadDraft(r.id), reqs: c.reqs || [], onInput: st => { clearTimeout(saveT); saveT = setTimeout(() => { saved.textContent = saveDraft(r.id, st) ? 'Bozza salvata' : 'Bozza non salvata: il browser blocca la memoria'; }, 350); }, onSubmit: items => send(r, items) });
      saved = h('small', { class: 'saved', role: 'status' }); slot.querySelector('footer').append(saved); showDesk(true); desk.scrollTop = 0;
    }, { from: at });
    desk.querySelector('.shutdesk').focus({ preventScroll: true });
  }
  async function send(r, items) {
    const now = loadConfig().roles.find(x => x.id === r.id); if (!now?.on) return say('Modulo chiuso', 'Lo staff lo ha appena disattivato');
    clearTimeout(saveT); const a = addAnswer({ role: r.id, kind: r.kind || 'job', roleName: r.name, items });
    if (!a) return say('Invio non riuscito', 'Il browser blocca la memoria. Prova fuori dalla navigazione privata');
    remember(a.id); clearDraft(r.id); const t = a.kind === 'ticket', title = h('h2', { tabindex: '-1', text: t ? 'Ticket aperto' : 'Candidatura inviata' });
    body.replaceChildren(h('div', { class: 'sheet sent' }, icon(t ? r.icon : 'trophy'), title, h('p', { class: 'code', text: code(a) }), h('p', { text: r.thanks }), h('p', { text: 'Tieni il codice. Lo stato e la risposta dello staff compaiono qui sul sito.' }),
      h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: async () => { await copy(code(a)) ? say('Codice copiato', code(a)) : say('Copia non riuscita', 'Segna il codice a mano'); } }, 'Copia codice'), h('button', { class: 'btn v', type: 'button', onclick: close }, 'Torna al sito')), h('small', { text: 'Versione demo: l’invio resta in questo browser e non arriva ancora allo staff.' })));
    desk.scrollTop = 0; title.focus({ preventScroll: true }); current = null;
    [0, 220, 480].forEach((d, i) => setTimeout(() => burst(innerWidth * [.5, .25, .75][i], innerHeight * [.3, .42, .38][i], i ? 'firework' : 'gold'), d));
  }
  async function close() { if (desk.hidden) return; await wipe(async () => { showDesk(false); body.replaceChildren(); current = null; refresh(); }); [...document.querySelectorAll('.card,.stub')].find(b => b.querySelector('strong').textContent === from)?.focus({ preventScroll: true }); }
  desk.querySelector('.shutdesk').addEventListener('click', close);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !desk.hidden) close(); });
  onChange(() => { refresh(); if (current && !loadConfig().roles.find(r => r.id === current.id)?.on) say('Modulo chiuso', 'Lo staff ha disattivato questo modulo'); });
  draw();
}
