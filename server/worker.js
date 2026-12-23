// API for applications and tickets. Cloudflare Worker + D1.
// Secret: ADMIN_PASSWORD (required, at least 12 characters). Optional variable: ADMIN_USER (default admin).
import { defaultConfig, STATES, PRIORITIES, TYPES, CHECKS } from '../src/store.js';
import { checkValue, checkShape } from '../src/check.js';
const HOUR = 3600e3, SESSION = 12 * HOUR, enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const rand = () => hex(crypto.getRandomValues(new Uint8Array(24)));
const same = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % b.length); return d === 0; };
class Fail extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const str = (v, max, name) => { if (typeof v !== 'string' || v.length > max) throw new Fail(400, `Campo non valido: ${name}`); return v; };

// Counts an attempt and refuses above max per window. IP addresses are stored only as keyed hashes, for a day at most.
async function limit(env, ip, what, max, span) {
  const { v: salt } = await env.DB.prepare("INSERT INTO kv (k, v) VALUES ('salt', ?) ON CONFLICT (k) DO UPDATE SET v = v RETURNING v").bind(rand()).first(), k = await sha(`${salt}|${what}|${ip}`), now = Date.now();
  const { n } = await env.DB.prepare('SELECT COUNT(*) n FROM hits WHERE k = ? AND at > ?').bind(k, now - span).first();
  if (n >= max) throw new Fail(429, 'Troppi tentativi. Riprova più tardi.');
  await env.DB.batch([env.DB.prepare('INSERT INTO hits (k, at) VALUES (?, ?)').bind(k, now), env.DB.prepare('DELETE FROM hits WHERE at < ?').bind(now - 24 * HOUR), env.DB.prepare('DELETE FROM sessions WHERE exp < ?').bind(now)]);
}
const getConfig = async env => { const r = await env.DB.prepare("SELECT v FROM kv WHERE k = 'config'").first(); return r ? JSON.parse(r.v) : defaultConfig(); };
const isOpen = (c, r) => r.on && (r.kind === 'ticket' ? c.tickets !== false : c.open !== false);
// Visitors never receive closed forms, staff names or quick replies.
const publicConfig = c => ({ open: c.open, tickets: c.tickets, notice: c.notice, reqs: c.reqs, roles: c.roles.filter(r => isOpen(c, r)) });
const forSender = a => ({ id: a.id, kind: a.kind, num: a.num, role: a.role, roleName: a.roleName, at: a.at, state: a.state, news: a.news, items: a.items, msgs: a.msgs.filter(m => m.from !== 'log') });
// Grows at every change, so an open panel can ask "anything new?" by reading one row.
const bump = env => env.DB.prepare("INSERT INTO kv (k, v) VALUES ('rev', '1') ON CONFLICT (k) DO UPDATE SET v = CAST(v AS INTEGER) + 1");
const load = async (env, id) => { const r = await env.DB.prepare('SELECT * FROM answers WHERE id = ?').bind(str(id, 40, 'id')).first(); if (!r) throw new Fail(404, 'Richiesta non trovata.'); return r; };
// Read, change, write only if nobody else wrote in the meantime.
async function edit(env, id, fn) {
  for (let i = 0; i < 4; i++) {
    const r = await load(env, id), a = JSON.parse(r.data); fn(a, r);
    const w = await env.DB.prepare('UPDATE answers SET data = ?, upd = ? WHERE id = ? AND upd = ?').bind(JSON.stringify(a), Math.max(Date.now(), r.upd + 1), id, r.upd).run(); if (w.meta.changes) { await bump(env).run(); return a; }
  }
  throw new Fail(409, 'Qualcun altro sta modificando questa richiesta. Riprova.');
}
const own = async (env, id, token) => { const r = await load(env, id); if (!same(await sha(str(token, 80, 'token')), r.token)) throw new Fail(404, 'Richiesta non trovata.'); return r; };
function cleanConfig(c) {
  if (!c || typeof c !== 'object' || !Array.isArray(c.roles) || c.roles.length > 60 || JSON.stringify(c).length > 400000) throw new Fail(400, 'Configurazione non valida.');
  for (const r of c.roles) {
    str(r.id, 60, 'modulo'); str(r.name, 200, 'nome'); str(r.icon, 30, 'icona'); if (!Array.isArray(r.questions) || r.questions.length > 80) throw new Fail(400, 'Domande non valide.');
    for (const q of r.questions) { str(q.id, 60, 'domanda'); str(q.title, 2000, 'titolo'); if (!Object.hasOwn(TYPES, q.type) || !Object.hasOwn(CHECKS, q.check || 'none') || !Array.isArray(q.options) || q.options.length > 60) throw new Fail(400, 'Domanda non valida.'); q.options.forEach(o => str(o, 300, 'opzione')); }
  } return c;
}
const PATCH = { state: v => Object.hasOwn(STATES, v), priority: v => Object.hasOwn(PRIORITIES, v), owner: v => typeof v === 'string' && v.length <= 80, note: v => typeof v === 'string' && v.length <= 5000, star: v => typeof v === 'boolean', unread: v => typeof v === 'boolean', news: v => typeof v === 'boolean' };

async function route(req, env) {
  const url = new URL(req.url), [, a, b, c] = url.pathname.split('/'), ip = req.headers.get('cf-connecting-ip') || 'local', key = `${req.method} ${a}${b ? '/' + (a === 'admin' ? b : ':id') : ''}${c ? '/' + (a === 'admin' ? ':id' : c) : ''}`;
  let body = {}; if (req.method !== 'GET') { const t = await req.text(); if (t.length > 420000) throw new Fail(413, 'Richiesta troppo grande.'); if (t) { try { body = JSON.parse(t); } catch { throw new Fail(400, 'Richiesta non valida.'); } if (!body || typeof body !== 'object') throw new Fail(400, 'Richiesta non valida.'); } }
  if (key === 'GET config') return publicConfig(await getConfig(env));
  if (key === 'POST answers') {
    await limit(env, ip, 'send', 8, HOUR); const conf = await getConfig(env), r = conf.roles.find(x => x.id === body.role); if (!r || !isOpen(conf, r)) throw new Fail(409, 'Questo modulo è stato chiuso.');
    const sent = new Map((Array.isArray(body.items) ? body.items : []).map(i => [i?.id, i?.value])), items = [];
    for (const q of r.questions) { if (q.type === 'info') continue; let v = sent.get(q.id) ?? (q.type === 'multi' ? [] : ''); if (!checkShape(q, v)) throw new Fail(400, `Risposta non valida: ${q.title}`); if (typeof v === 'string') v = v.trim(); const m = checkValue(q, v); if (m) throw new Fail(400, `${q.title}: ${m}`); items.push({ id: q.id, type: q.type, title: q.title, value: v }); }
    const { v: num } = await env.DB.prepare("INSERT INTO kv (k, v) VALUES ('num', '1') ON CONFLICT (k) DO UPDATE SET v = CAST(v AS INTEGER) + 1 RETURNING v").first(), id = rand().slice(0, 20), token = rand(), at = Date.now();
    const x = { id, kind: r.kind || 'job', num: +num, role: r.id, roleName: r.name, at, state: 'new', priority: 'mid', owner: '', unread: true, news: false, star: false, note: '', items, msgs: [] };
    await env.DB.prepare('INSERT INTO answers (id, token, at, upd, data) VALUES (?, ?, ?, ?, ?)').bind(id, await sha(token), at, at, JSON.stringify(x)).run(); await bump(env).run(); return { ...forSender(x), token };
  }
  if (key === 'POST mine') { const list = Array.isArray(body.list) ? body.list.slice(0, 30) : []; return (await Promise.all(list.map(async i => { try { return forSender(JSON.parse((await own(env, i?.id, i?.token)).data)); } catch (e) { if (e instanceof Fail) return null; throw e; } }))).filter(Boolean); }
  if (key === 'POST answers/:id/messages') {
    await limit(env, ip, 'msg', 40, HOUR); await own(env, b, body.token); const text = str(body.text, 2000, 'messaggio').trim(); if (!text) throw new Fail(400, 'Scrivi un messaggio.');
    return forSender(await edit(env, b, x => { if (x.state === 'no') throw new Fail(409, 'Questa richiesta è chiusa.'); if (x.msgs.length >= 300) throw new Fail(409, 'La conversazione è troppo lunga. Apri un nuovo ticket.'); x.msgs.push({ from: 'user', name: 'Utente', text, at: Date.now() }); x.unread = true; if (x.state === 'ok' && x.kind === 'ticket') x.state = 'wait'; }));
  }
  if (key === 'POST answers/:id/seen') { await own(env, b, body.token); return forSender(await edit(env, b, x => { x.news = false; })); }
  if (key === 'POST login') {
    if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 12) throw new Fail(503, 'Il pannello non ha ancora una password. Impostala sul server.');
    await limit(env, ip, 'login', 8, HOUR / 4); const ok = same(await sha(str(body.password, 200, 'password')), await sha(env.ADMIN_PASSWORD)) & same(await sha(str(body.user, 80, 'utente').trim().toLowerCase()), await sha(env.ADMIN_USER || 'admin'));
    if (!ok) throw new Fail(401, 'Utente o password non corretti.'); const token = rand(), exp = Date.now() + SESSION; await env.DB.prepare('INSERT INTO sessions (hash, exp) VALUES (?, ?)').bind(await sha(token), exp).run(); return { token, exp };
  }
  if (a !== 'admin') throw new Fail(404, 'Pagina non trovata.');
  const hash = await sha((req.headers.get('authorization') || '').replace(/^Bearer /, '')), s = await env.DB.prepare('SELECT exp FROM sessions WHERE hash = ?').bind(hash).first(); if (!s || s.exp < Date.now()) throw new Fail(401, 'session');
  if (key === 'POST admin/logout') { await env.DB.prepare('DELETE FROM sessions WHERE hash = ?').bind(hash).run(); return {}; }
  if (key === 'GET admin/state') { const rev = (await env.DB.prepare("SELECT v FROM kv WHERE k = 'rev'").first())?.v || '0'; if (url.searchParams.get('rev') === rev) return { same: true }; const { results } = await env.DB.prepare('SELECT data FROM answers ORDER BY at DESC LIMIT 2000').all(); return { rev, config: await getConfig(env), answers: results.map(r => JSON.parse(r.data)) }; }
  if (key === 'PUT admin/config') { await env.DB.prepare("INSERT INTO kv (k, v) VALUES ('config', ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v").bind(JSON.stringify(cleanConfig(body))).run(); await bump(env).run(); return {}; }
  if (key === 'PATCH admin/answers/:id') return edit(env, c, x => {
    for (const [k, v] of Object.entries(body.set || {})) { if (!Object.hasOwn(PATCH, k) || !PATCH[k](v)) throw new Fail(400, `Campo non valido: ${k}`); x[k] = v; }
    for (const m of Array.isArray(body.add) ? body.add.slice(0, 10) : []) { if (m.from !== 'staff' && m.from !== 'log') throw new Fail(400, 'Messaggio non valido.'); x.msgs.push({ from: m.from, name: str(m.name || 'Staff', 80, 'nome'), text: str(m.text, 2000, 'messaggio'), at: Date.now() }); if (m.from === 'staff') x.news = true; }
  });
  if (key === 'DELETE admin/answers/:id') { await env.DB.prepare('DELETE FROM answers WHERE id = ?').bind(c).run(); await bump(env).run(); return {}; }
  throw new Fail(404, 'Pagina non trovata.');
}
export default {
  async fetch(req, env) {
    const origin = req.headers.get('origin') || '', ok = (env.ORIGINS || '').split(',').includes(origin), h = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', vary: 'Origin', ...(ok ? { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE', 'access-control-max-age': '86400' } : {}) };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    try { return new Response(JSON.stringify(await route(req, env)), { headers: h }); }
    catch (e) { const known = e instanceof Fail; if (!known) console.error(e); return new Response(JSON.stringify({ error: known ? e.message : 'Errore del server. Riprova tra poco.' }), { status: known ? e.status : 500, headers: h }); }
  },
};
