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
  open: true, tickets: true,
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

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
// Returns false when the browser refuses to save (private mode, quota): the caller must tell the user.
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

// Default questions get stable ids, so drafts and answers still match them after a reload.
const fresh = () => { const c = defaults(); c.roles.forEach(r => r.questions.forEach((v, i) => { v.id = r.id + '-' + i; })); return c; };
export const loadConfig = () => { const c = read(CFG, null); return c && Array.isArray(c.roles) ? c : fresh(); };
export const saveConfig = c => write(CFG, c);
export const resetConfig = () => { const c = fresh(); write(CFG, c); return c; };
// Answer: { id, role, roleName, at: ms, kind, num: progressive number, state: key of STATES, star: bool, note: '' (private), reply: '' (the sender reads it on the site), sample?: true, items: [{ id, type, title, value }] }
// value: string, or string[] for multi. items snapshot the questions, so later edits never break old answers.
export const loadAnswers = () => read(ANS, []);
export const saveAnswers = a => write(ANS, a);
// Returns the stored answer, or null when the browser refuses to save it.
export const addAnswer = a => { const all = loadAnswers(), x = { id: uid(), at: Date.now(), kind: 'job', num: 1 + Math.max(0, ...all.map(v => v.num || 0)), state: 'new', star: false, note: '', reply: '', ...a }; return write(ANS, [x, ...all]) ? x : null; };
export const code = a => (a.kind === 'ticket' ? 'T-' : 'C-') + String(a.num).padStart(4, '0');
export const loadDraft = id => read(DRAFT + id, {});
export const saveDraft = (id, v) => write(DRAFT + id, v);
export const clearDraft = id => { try { localStorage.removeItem(DRAFT + id); } catch { /* nothing stored */ } };
// Calls fn when another tab (or the admin panel) changes the data.
export const onChange = fn => addEventListener('storage', e => { if (e.key === CFG || e.key === ANS || e.key === null) fn(e.key === ANS ? 'answers' : 'config'); });
