// Answer rules shared by the questionnaire and the server, so nobody can skip them by calling the API directly.
const TESTS = {
  number: [v => /^-?\d+([.,]\d+)?$/.test(v), 'Scrivi solo un numero.'],
  email: [v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), 'Scrivi un’email completa, per esempio nome@esempio.it.'],
  discord: [v => /^@?(?!.*\.\.)[a-z0-9._]{2,32}(#\d{4})?$/i.test(v), 'Scrivi il nome utente Discord, non il nome visualizzato: lettere, numeri, punti e trattini bassi.'],
  mc: [v => /^\.?[a-z0-9_ ]{3,16}$/i.test(v), 'Scrivi il nome come appare in gioco: da 3 a 16 lettere, numeri o trattini bassi.'],
  url: [v => { try { const u = new URL(v); return /^https?:$/.test(u.protocol) && !/\s/.test(v) && !u.username && /^([a-z0-9-]+\.)+[a-z][a-z0-9-]+$/i.test(u.hostname); } catch { return false; } }, 'Link non valido. Incollalo intero, per esempio https://imgur.com/abc123'],
};
const EMPTY = { single: 'Scegli una risposta.', multi: 'Scegli almeno una risposta.', drop: 'Scegli una voce dal menu.', scale: 'Scegli un valore sulla scala.', date: 'Scegli una data.' };
// v: string, or string[] for multi. Returns the message to show, or ''.
export function checkValue(q, v) {
  if (!v.length) return q.req ? EMPTY[q.type] || 'Rispondi a questa domanda per continuare.' : '';
  if (q.type === 'multi' && q.max && v.length > q.max) return `Puoi scegliere al massimo ${q.max} risposte.`;
  if (q.type === 'short' && TESTS[q.check]) { const [ok, msg] = TESTS[q.check]; if (!ok(v)) return msg; }
  if (q.type === 'short' && q.check === 'number') { const n = +v.replace(',', '.'); if (q.min && n < q.min) return `Il valore minimo è ${q.min}.`; if (q.limit && n > q.limit) return `Il valore massimo è ${q.limit}.`; return ''; }
  if ((q.type === 'short' || q.type === 'long') && q.min && v.length < q.min) return `Aggiungi qualche dettaglio: servono almeno ${q.min} caratteri, ora sono ${v.length}.`;
  if ((q.type === 'short' || q.type === 'long') && q.limit && v.length > q.limit) return `Il testo è troppo lungo: il limite è di ${q.limit} caratteri.`;
  return '';
}
// Server side only: shape and choices, which the page already guarantees.
export function checkShape(q, v) {
  if (q.type === 'multi') return Array.isArray(v) && v.length <= 60 && v.every(x => typeof x === 'string' && x.length <= 300) && new Set(v).size === v.length && v.filter(x => !q.options.includes(x)).length <= (q.other ? 1 : 0);
  if (typeof v !== 'string' || v.length > 5000) return false; if (!v) return true;
  if (q.type === 'single' || q.type === 'drop') return q.options.includes(v) || !!q.other && v.length <= 300;
  if (q.type === 'scale') return /^\d+$/.test(v) && +v >= q.from && +v <= q.to;
  if (q.type === 'date') return /^\d{4}-\d{2}-\d{2}$/.test(v);
  return true;
}
