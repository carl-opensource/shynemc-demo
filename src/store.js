// Shared data for the public site and /admin. Everything lives in this browser's localStorage: the demo has no server.
const CFG = 'shyne.forms.v1', ANS = 'shyne.answers.v1', DRAFT = 'shyne.draft.';
export const uid = () => Math.random().toString(36).slice(2, 9);

// type: [label, icon glyph drawn by the UI is up to the caller]
export const TYPES = {
  short: 'Risposta breve', long: 'Risposta lunga', single: 'Scelta singola', multi: 'Scelta multipla',
  drop: 'Menu a tendina', scale: 'Scala di valori', date: 'Data', info: 'Titolo e testo',
};
export const CHECKS = { none: 'Testo libero', number: 'Numero', email: 'Email', discord: 'Nome Discord', mc: 'Nome Minecraft', url: 'Link' };
export const hasOptions = t => t === 'single' || t === 'multi' || t === 'drop';
// A form is either a staff application (kind 'job') or a support ticket (kind 'ticket'). Same engine, different state labels.
export const KINDS = { job: 'Candidature', ticket: 'Ticket' };
export const STATES = { new: 'Nuova', wait: 'In valutazione', ok: 'Accettata', no: 'Rifiutata' };
export const TICKET_STATES = { new: 'Nuovo', wait: 'In lavorazione', ok: 'Risolto', no: 'Chiuso' };
export const statesOf = kind => kind === 'ticket' ? TICKET_STATES : STATES;
// Icons offered in the panel: key drawn by icons.js, then the name people search for.
export const ICON_NAMES = {
  helper: 'Scudo con cuore', mod: 'Bilancia', dev: 'Terminale', discord: 'Chat con cuffie', mc: 'Scudo e spada', builder: 'Mattoni', event: 'Fuochi d’artificio', media: 'Fotocamera', support: 'Lettera', bug: 'Bruco', cheat: 'Divieto',
  crown: 'Corona', star2: 'Stella', heart: 'Cuore', trophy: 'Trofeo', helmet: 'Elmo', pvp: 'Spade incrociate', axe: 'Ascia', bow: 'Arco', pick: 'Piccone', potion: 'Pozione', diamond: 'Diamante', emerald: 'Smeraldo', gem: 'Ametista', coin: 'Moneta', chest: 'Forziere', key: 'Chiave', lock: 'Lucchetto', map: 'Mappa', compass: 'Bussola', clock: 'Orologio', globe: 'Mondo',
  tnt: 'Esplosivo', redstone: 'Pietra rossa', anvil: 'Incudine', gear: 'Ingranaggio', warning: 'Avviso', question: 'Domanda', bell: 'Campana', megaphone: 'Megafono', mic: 'Microfono', video: 'Video', gift: 'Regalo', cake: 'Torta', paw: 'Animali',
  sky: 'Isola', smp: 'Casa', join: 'Portale', rules: 'Libro', guild: 'Pergamena', help: 'Lanterna',
};
export const ROLE_ICONS = Object.keys(ICON_NAMES);

// Question: { id, type, title, help, req, options: [text], other: bool, max: max choices for multi or 0,
//             check: key of CHECKS (short), min: minimum characters or number, limit: max characters or number or 0,
//             from, to, low, high: scale range and end labels }
export const question = (type = 'short', o = {}) => ({ id: uid(), type, title: '', help: '', req: false, options: hasOptions(type) ? ['Opzione 1'] : [], other: false, max: 0, check: 'none', min: 0, limit: 0, from: 1, to: 5, low: '', high: '', ...o });
// Role (one form): { id, kind: 'job' | 'ticket', name, icon, desc, on, intro, thanks, questions }
export const role = (o = {}) => ({ id: uid(), kind: 'job', name: o.kind === 'ticket' ? 'Nuovo ticket' : 'Nuovo ruolo', icon: o.kind === 'ticket' ? 'support' : 'event', desc: '', on: false, intro: '', thanks: 'Lo staff leggerà la tua candidatura e ti contatterà su Discord.', questions: [question('short', { title: 'Nome utente Discord', check: 'discord', req: true })], ...o });

const q = question, who = () => [
  q('short', { title: 'Nome utente Discord', help: 'Ti contatteremo qui.', check: 'discord', req: true }),
  q('short', { title: 'Nome in Minecraft', check: 'mc', req: true }),
  q('short', { title: 'Quanti anni hai?', check: 'number', min: 12, limit: 99, req: true }),
];
const hours = () => q('single', { title: 'Quanto tempo puoi dedicare al server ogni settimana?', options: ['Meno di 5 ore', 'Da 5 a 10 ore', 'Da 10 a 20 ore', 'Più di 20 ore'], req: true });
const accept = () => q('multi', { title: 'Regolamento', options: ['Ho letto e accetto il regolamento del server'], req: true });
const proof = () => q('short', { title: 'Link alle prove', help: 'Uno screenshot su Imgur o un video.', check: 'url' });
// Config: { open: master switch for applications, tickets: master switch for tickets, notice: shown while applications are closed, reqs: [text] requirements listed on the board, roles }
const defaults = () => ({
  open: true, tickets: true, staff: [], quick: QUICK.map(x => ({ ...x })),
  reqs: ['Avere almeno 12 anni', 'Aver letto e accettato il regolamento', 'Imparzialità e calma', 'Prove prima delle sanzioni', 'Zero abusi di permessi', 'Presenza nei ticket'], notice: 'Le candidature sono chiuse. Passa dal Discord per sapere quando riaprono.',
  roles: [
    role({ id: 'helper', name: 'Helper', icon: 'helper', on: true, desc: 'Sei il primo aiuto per chi entra: rispondi, spieghi e accompagni.', intro: 'Non serve esperienza. Servono pazienza e presenza.', questions: [...who(), accept(),
      q('long', { title: 'Perché vuoi diventare Helper?', min: 40, limit: 1000, req: true }),
      q('long', { title: 'Un nuovo giocatore non riesce a entrare in SkyBlock. Cosa gli scrivi?', min: 30, limit: 800, req: true }), hours()] }),
    role({ id: 'moderatore', name: 'Moderatore', icon: 'mod', on: true, desc: 'Controlli le segnalazioni e decidi le sanzioni, sempre con le prove.', intro: 'Qui contano imparzialità e sangue freddo. Rispondi con esempi concreti.', questions: [...who(), accept(),
      q('single', { title: 'Hai già fatto parte di uno staff?', options: ['No', 'Sì, come Helper', 'Sì, come Moderatore o più'], req: true }),
      q('scale', { title: 'Quanto resti calmo quando ti provocano?', low: 'Mi scaldo subito', high: 'Non mi tocca', req: true }),
      q('long', { title: 'Ti segnalano un cheater, ma senza prove. Come procedi?', min: 40, limit: 1200, req: true }), hours()] }),
    role({ id: 'developer', name: 'Developer', icon: 'dev', on: true, desc: 'Scrivi plugin, sistemi bug e dai vita alle nuove modalità.', intro: 'Raccontaci cosa sai costruire. Se hai un progetto da mostrare, meglio ancora.', questions: [...who(),
      q('multi', { title: 'Con cosa lavori di solito?', options: ['Java', 'Kotlin', 'Skript', 'Database SQL', 'Web'], other: true, req: true }),
      q('scale', { title: 'Quanto conosci le API di Paper?', low: 'Le sto imparando', high: 'Le uso ogni giorno', req: true }),
      q('short', { title: 'Link a un tuo progetto', help: 'GitHub, SpigotMC o un video.', check: 'url' }),
      q('long', { title: 'Descrivi un problema difficile che hai risolto', min: 40, limit: 1200, req: true }), hours()] }),
    role({ id: 'staff-discord', name: 'Staff Discord', icon: 'discord', on: true, desc: 'Accogli chi arriva, modera le chat e gestisci i ticket.', intro: 'Cerchiamo persone calme, presenti e chiare quando scrivono.', questions: [who()[0], who()[2],
      q('single', { title: 'Hai già moderato un server Discord?', options: ['No, sarebbe la prima volta', 'Sì, un server piccolo', 'Sì, un server con più di 500 membri'], req: true }),
      q('multi', { title: 'In quali fasce orarie ci sei?', options: ['Mattina', 'Pomeriggio', 'Sera', 'Notte'], req: true }),
      q('long', { title: 'Due utenti litigano in chat generale. Cosa fai?', min: 40, limit: 1000, req: true }), hours()] }),
    role({ id: 'staff-minecraft', name: 'Staff Minecraft', icon: 'mc', on: true, desc: 'Aiuti i giocatori in partita e fai rispettare il regolamento.', intro: 'In gioco sei la faccia del server. Rispondi con sincerità, non esistono risposte perfette.', questions: [...who(),
      q('multi', { title: 'Quali modalità giochi di più?', options: ['BoxPvP', 'SkyBlock', 'Survival SMP'], req: true }),
      q('drop', { title: 'Da quanto giochi su ShyneMC?', options: ['Ho appena iniziato', 'Qualche settimana', 'Qualche mese', 'Dal primo giorno'], req: true }),
      q('long', { title: 'Un tuo amico usa un client modificato. Come ti comporti?', min: 40, limit: 1000, req: true }), hours()] }),
    role({ id: 'builder', name: 'Builder', icon: 'builder', on: true, desc: 'Costruisci spawn, arene e isole che la gente vuole visitare.', intro: 'Fai parlare le tue costruzioni: allega almeno un link.', questions: [...who(),
      q('short', { title: 'Link alle tue costruzioni', help: 'Imgur, Planet Minecraft o un video.', check: 'url', req: true }),
      q('multi', { title: 'Quali stili ti riescono meglio?', options: ['Medievale', 'Fantasy', 'Moderno', 'Organico e terreni', 'Interni'], max: 3, other: true, req: true }),
      q('single', { title: 'Usi WorldEdit?', options: ['Sì, tutti i giorni', 'Conosco i comandi base', 'No'], req: true }), hours()] }),
    role({ id: 'ticket-generale', kind: 'ticket', name: 'Supporto generale', icon: 'support', on: true, desc: 'Per domande sul server, aiuto generale o altre richieste.', intro: 'Più dettagli ci dai, prima ti rispondiamo.', thanks: 'Lo staff ti risponderà appena possibile.', questions: [who()[0], q('short', { title: 'Nome in Minecraft', check: 'mc' }),
      q('drop', { title: 'Di cosa hai bisogno?', options: ['Accesso al server', 'Oggetti o progressi persi', 'Account e permessi', 'Domanda su una modalità'], other: true, req: true }), q('long', { title: 'Spiegaci la situazione', min: 20, limit: 1500, req: true })] }),
    role({ id: 'ticket-bug', kind: 'ticket', name: 'Segnala un bug', icon: 'bug', on: true, desc: 'Se hai trovato un errore nel server o nel gioco.', intro: 'Aiutaci a riprodurlo: è il modo più veloce per risolverlo.', thanks: 'Controlleremo il bug e ti faremo sapere.', questions: [who()[0], q('single', { title: 'Dove succede?', options: ['BoxPvP', 'SkyBlock', 'Survival SMP', 'Spawn o lobby'], other: true, req: true }),
      q('single', { title: 'Che edizione usi?', options: ['Java', 'Bedrock'], req: true }), q('long', { title: 'Cosa stavi facendo e cosa è successo?', min: 20, limit: 1500, req: true }), q('scale', { title: 'Quanto ti blocca?', low: 'È solo un fastidio', high: 'Non riesco a giocare' }), proof()] }),
    role({ id: 'ticket-cheater', kind: 'ticket', name: 'Segnala un cheater', icon: 'cheat', on: true, desc: 'Se hai visto un giocatore usare trucchi o violare il regolamento.', intro: 'Ogni segnalazione viene controllata. Senza prove non possiamo sanzionare nessuno.', thanks: 'Un moderatore controllerà le prove.', questions: [who()[0], q('short', { title: 'Nome Minecraft del giocatore', check: 'mc', req: true }),
      q('multi', { title: 'Cosa hai visto?', options: ['Kill aura o reach', 'Fly o speed', 'X-ray', 'Exploit o duplicazione', 'Insulti in chat'], other: true, req: true }), q('single', { title: 'In quale modalità?', options: ['BoxPvP', 'SkyBlock', 'Survival SMP'], req: true }), q('date', { title: 'Quando è successo?' }), { ...proof(), req: true }, q('long', { title: 'Racconta cosa è successo', min: 20, limit: 1500, req: true })] }),
  ],
});

// Quick replies offered in the inbox; {nome} becomes the sender's name.
export const QUICK = [
  { title: 'Preso in carico', text: 'Ciao {nome}, abbiamo ricevuto la tua richiesta e ce ne stiamo occupando.' },
  { title: 'Servono prove', text: 'Ciao {nome}, per procedere ci serve uno screenshot o un video. Puoi incollare qui il link?' },
  { title: 'Risolto', text: 'Ciao {nome}, il problema è risolto. Se succede ancora, scrivici qui.' },
  { title: 'Colloquio', text: 'Ciao {nome}, la tua candidatura ci piace. Passa dal Discord per fissare un colloquio con lo staff.' },
];
export const PRIORITIES = { low: 'Bassa', mid: 'Normale', high: 'Alta', top: 'Urgente' };
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
// Returns false when the browser refuses to save (private mode, quota): the caller must tell the user.
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

// Default questions get stable ids, so drafts and answers still match them after a reload.
const fresh = () => { const c = defaults(); c.roles.forEach(r => r.questions.forEach((v, i) => { v.id = r.id + '-' + i; })); return c; };
// Two modes. Local: everything stays in this browser. Live: the build sets __API__ and data comes from server/worker.js.
// Reads are always synchronous, from memory; onChange tells when newer data arrived.
const API = typeof __API__ === 'string' ? __API__ : '', SES = 'shyne.session', TOKENS = 'shyne.tickets', CACHE = 'shyne.cache.config';
export const isLive = () => !!API;
let cfg = null, ans = [], admin = false, rev = '', busy = 0, chain = Promise.resolve(), cfgTimer = 0, seen = ''; const changed = [], syncers = [], doomed = new Map();
const emit = what => changed.forEach(f => f(what)), sync = (s, msg) => syncers.forEach(f => f(s, msg));
export const onSync = fn => { syncers.push(fn); };
const ses = () => { try { return sessionStorage.getItem(SES) || ''; } catch { return ''; } };
const setSes = v => { try { v ? sessionStorage.setItem(SES, v) : sessionStorage.removeItem(SES); } catch { /* the login then lasts until a reload */ } };
export const hasSession = () => !!ses();
async function call(method, path, body, keepalive = false) {
  let r; try { r = await fetch(API + path, { method, keepalive, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(ses() && path.startsWith('/admin') ? { authorization: 'Bearer ' + ses() } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: keepalive ? undefined : AbortSignal.timeout(15000) }); }
  catch { throw new Error('Connessione assente. Controlla la rete e riprova.'); }
  const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(d.error || 'Errore del server. Riprova tra poco.'), { status: r.status }); return d;
}
export async function login(user, pass) {
  if (!API) { const ok = user.trim().toLowerCase() === 'admin' && pass === 'admin'; if (ok) setSes('local'); return { ok, msg: ok ? '' : 'Utente o password non corretti.' }; }
  try { setSes((await call('POST', '/login', { user, password: pass })).token); return { ok: true, msg: '' }; } catch (e) { return { ok: false, msg: e.message }; }
}
export async function logout() { clearTimeout(cfgTimer); if (API && ses()) { flush(); await chain; await call('POST', '/admin/logout').catch(() => {}); } setSes(''); admin = false; cfg = null; ans = []; rev = seen = ''; }

const tokens = () => read(TOKENS, []);
async function pull() {
  if (busy || cfgTimer || document.hidden) return;
  if (admin) {
    const d = await call('GET', '/admin/state?rev=' + rev); if (d.same || busy || cfgTimer) return; rev = d.rev; const c = JSON.stringify(d.config), first = !seen, news = c !== seen; cfg = d.config; seen = c; ans = d.answers.filter(a => !doomed.has(a.id)).map(upgrade);
    if (!first) { emit('answers'); if (news) emit('config'); } return;
  }
  const [c, mine] = await Promise.all([call('GET', '/config'), tokens().length ? call('POST', '/mine', { list: tokens() }) : []]), a = JSON.stringify(c), b = JSON.stringify(mine);
  if (a !== JSON.stringify(cfg)) { cfg = c; write(CACHE, c); emit('config'); } if (b !== JSON.stringify(ans)) { ans = mine; emit('answers'); }
}
const lost = e => { if (admin && e.status === 401) { setSes(''); admin = false; sync('error', 'session'); } else sync('error', e.message); };
// Resolves when the first data is here. 'admin' rejects when the server cannot be reached.
let beat = 0;
export async function ready(who) {
  if (!API) return; admin = who === 'admin'; if (!admin) cfg = read(CACHE, null);
  const tick = () => pull().catch(e => { if (admin) lost(e); }); clearInterval(beat); beat = setInterval(tick, admin ? 10000 : 30000);
  if (!ready.on) { ready.on = true; document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); }); addEventListener('pagehide', flush); }
  if (admin) { rev = seen = ''; try { await pull(); } catch (e) { clearInterval(beat); lost(e); throw e; } } else await tick();
}
// Staff changes go out one at a time, in order; on failure the server copy wins again.
function push(method, path, body, done) {
  busy++; sync('saving'); chain = chain.then(() => call(method, path, body)).then(d => { done?.(d); busy--; if (!busy && !cfgTimer) sync('saved'); }, e => { busy--; rev = ''; lost(e); if (!busy && admin) pull().catch(() => {}); });
}
const putConfig = () => { clearTimeout(cfgTimer); cfgTimer = 0; seen = JSON.stringify(cfg); push('PUT', '/admin/config', cfg); };
const reap = id => { clearTimeout(doomed.get(id)); push('DELETE', '/admin/answers/' + id, null, () => doomed.delete(id)); };
// Leaving the page: send at once whatever is still waiting.
function flush() { if (!admin) return; if (cfgTimer) { clearTimeout(cfgTimer); cfgTimer = 0; call('PUT', '/admin/config', cfg, true).catch(() => {}); } for (const [id, t] of doomed) { clearTimeout(t); call('DELETE', '/admin/answers/' + id, null, true).catch(() => {}); } doomed.clear(); }
const FIELDS = ['state', 'priority', 'owner', 'note', 'star', 'unread', 'news'];
function patch(was, a) { const set = {}; for (const k of FIELDS) if (was[k] !== a[k]) set[k] = a[k]; const add = a.msgs.slice(was.msgs.length).map(({ from, name, text }) => ({ from, name, text })); if (Object.keys(set).length || add.length) push('PATCH', '/admin/answers/' + a.id, { set, add }, d => { if (busy === 1) ans = ans.map(x => x.id === d.id ? upgrade(d) : x); }); }

export const loadConfig = () => { const c = API ? cfg && structuredClone(cfg) : read(CFG, null); return c && Array.isArray(c.roles) ? c : fresh(); };
export const saveConfig = c => { if (!API) return write(CFG, c); cfg = structuredClone(c); sync('saving'); clearTimeout(cfgTimer); cfgTimer = setTimeout(putConfig, 600); return true; };
export const resetConfig = () => { const c = fresh(); saveConfig(c); return c; };
export const defaultConfig = fresh;
// Answer: { id, kind, role, roleName, at: ms, num: progressive number, state: key of STATES, star, note (private), sample?: true, items: [{ id, type, title, value }],
//   priority: key of PRIORITIES, owner: staff name or '', unread: news for the staff, news: news for the sender,
//   msgs: [{ from: 'staff' | 'user' | 'log', name, text, at }] conversation both sides see, except 'log' (staff only) }
// value: string, or string[] for multi. items snapshot the questions, so later edits never break old answers.
const upgrade = a => ({ priority: 'mid', owner: '', unread: a.state === 'new', news: false, note: '', star: false, ...a, msgs: a.msgs || (a.reply ? [{ from: 'staff', name: 'Staff', text: a.reply, at: a.at }] : []) });
export const loadAnswers = () => { const l = API ? structuredClone(ans) : read(ANS, []); return Array.isArray(l) ? l.map(upgrade) : []; };
// Always edits the latest copy, so two open tabs do not overwrite each other. fn mutates the answer. Returns it, or null if missing or not saved.
export const updateAnswer = (id, fn) => {
  const all = loadAnswers(), a = all.find(x => x.id === id); if (!a) return null; const was = structuredClone(a); fn(a); if (!API) return write(ANS, all) ? a : null;
  ans = all; if (admin) patch(was, a); else if (was.news && !a.news) { const t = tokens().find(x => x.id === id); if (t) call('POST', `/answers/${id}/seen`, { token: t.token }).catch(() => {}); } return a;
};
// Staff: returns the answer at once. Sender on a live site: returns a promise that rejects with a readable message.
export function sendMessage(id, from, name, text) {
  if (API && !admin) { const t = tokens().find(x => x.id === id); return call('POST', `/answers/${id}/messages`, { token: t?.token || '', text }).then(d => { ans = ans.map(a => a.id === id ? d : a); return d; }); }
  return updateAnswer(id, a => { a.msgs.push({ from, name, text: text.trim().slice(0, 2000), at: Date.now() }); if (from === 'staff') a.news = true; if (from === 'user') { a.unread = true; if (a.state === 'ok' && a.kind === 'ticket') a.state = 'wait'; } });
}
// Used to delete and restore. Live deletions wait 8 seconds, so that an undo can still stop them.
export const saveAnswers = list => {
  if (!API) return write(ANS, list); const had = new Map(ans.map(a => [a.id, a])), ids = new Set(list.map(a => a.id));
  for (const id of had.keys()) if (!ids.has(id) && !doomed.has(id)) doomed.set(id, setTimeout(reap, 8000, id));
  for (const a of list) { if (doomed.has(a.id)) { clearTimeout(doomed.get(a.id)); doomed.delete(a.id); } else if (had.has(a.id)) patch(had.get(a.id), upgrade(a)); }
  ans = structuredClone(list); return true;
};
// Local: returns the stored answer, or null when the browser refuses to save it. Live: a promise that rejects with a readable message.
export function addAnswer(a) {
  if (API) return call('POST', '/answers', { role: a.role, items: a.items.map(({ id, value }) => ({ id, value })) }).then(({ token, ...d }) => { write(TOKENS, [{ id: d.id, token }, ...tokens()].slice(0, 30)); ans = [d, ...ans]; return d; });
  const all = loadAnswers(), x = { id: uid(), at: Date.now(), kind: 'job', num: 1 + Math.max(0, ...all.map(v => v.num || 0)), state: 'new', star: false, note: '', priority: 'mid', owner: '', unread: true, news: false, msgs: [], ...a }; return write(ANS, [x, ...all]) ? x : null;
}
export const code = a => (a.kind === 'ticket' ? 'T-' : 'C-') + String(a.num).padStart(4, '0');
export const loadDraft = id => read(DRAFT + id, {});
export const saveDraft = (id, v) => write(DRAFT + id, v);
export const clearDraft = id => { try { localStorage.removeItem(DRAFT + id); } catch { /* nothing stored */ } };
// Calls fn('answers' | 'config') when another tab, the panel or the server changed the data.
export const onChange = fn => { changed.push(fn); if (!API) addEventListener('storage', e => { if (e.key === CFG || e.key === ANS || e.key === null) fn(e.key === ANS ? 'answers' : 'config'); }); };
