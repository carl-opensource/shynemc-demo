// Live server status chip. The Java address has an SRV record, so no port is needed.
const ADDRESS = 'shynemc.minecraft.pro', EVERY = 60_000, KEY = 'shyne.status.v1', DAY = 864e5, MAX = 288;
const SOURCES = [
  [`https://api.mcstatus.io/v2/status/java/${ADDRESS}`, d => ({ version: d.version?.name_clean, motd: d.motd?.clean, names: d.players?.list?.map(p => p.name_clean) })],
  [`https://api.mcsrvstat.us/3/${ADDRESS}`, d => ({ version: d.version, motd: d.motd?.clean?.join('\n'), names: d.players?.list?.map(p => p.name) })],
];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nf = new Intl.NumberFormat('it-IT', { useGrouping: 'always' }), hm = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' });
const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

async function ask() {
  for (const [url, read] of SOURCES) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 8000);
    try {
      const r = await fetch(url, { signal: stop.signal, cache: 'no-store' }); if (!r.ok) continue;
      const d = await r.json(); if (typeof d.online !== 'boolean') continue;
      if (!d.online) return { state: 'offline' };
      return { state: 'online', count: Number(d.players?.online) || 0, max: Number(d.players?.max) || 0, ...read(d) };
    } catch { /* try the next source */ } finally { clearTimeout(timer); }
  }
  return { state: 'unknown' }; // a failed request says nothing about the server
}

const history = () => { try { const a = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(a) ? a.filter(s => Array.isArray(s) && Date.now() - s[0] < DAY) : []; } catch { return []; } };
const remember = n => { const a = history(), l = a[a.length - 1]; if (l && Date.now() - l[0] < 240_000) l[1] = Math.max(l[1], n); else a.push([Date.now(), n]); try { localStorage.setItem(KEY, JSON.stringify(a.slice(-MAX))); } catch { /* storage may be blocked */ } };

let id = 0;
function build(root) {
  const big = 'statusBig' in root.dataset, pid = 'status-panel-' + ++id;
  const btn = h('button', 'st-chip'), dot = h('i', 'st-dot'), addr = h('b', 'st-addr', ADDRESS), text = h('span', 'st-text'), num = h('strong'), word = h('span');
  btn.type = 'button'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', pid); text.append(num, word); btn.append(dot, addr, text);
  const live = h('span', 'st-live'); live.setAttribute('role', 'status');
  const panel = h('div', 'st-panel'); panel.id = pid; panel.hidden = true;
  const head = h('div', 'st-head'), title = h('b'), bars = h('span', 'st-ping'); for (let i = 0; i < 5; i++) bars.append(h('i')); head.append(title, bars);
  const motd = h('p', 'st-motd'), fill = h('div', 'st-fill'), meter = h('div', 'st-meter'); meter.append(fill);
  const facts = h('p', 'st-facts'), names = h('ul', 'st-names'), graph = h('figure', 'st-graph'), cv = h('canvas'), cap = h('figcaption', '', 'Visti da questo browser'); graph.append(cv, cap);
  const checked = h('p', 'st-checked'), copy = h('button', 'btn', 'Copia IP'); copy.type = 'button'; copy.addEventListener('click', () => document.dispatchEvent(new CustomEvent('copy-ip')));
  panel.append(head, motd, meter, facts, names, graph, checked, copy); root.replaceChildren(btn, live, panel);
  const open = on => { panel.hidden = !on; btn.setAttribute('aria-expanded', on); if (on) drawGraph(); };
  btn.addEventListener('click', () => open(panel.hidden));
  document.addEventListener('pointerdown', e => { if (!root.contains(e.target)) open(false); });
  root.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { open(false); btn.focus(); } });
  root.addEventListener('focusout', e => { if (e.relatedTarget && !root.contains(e.relatedTarget)) open(false); });

  function drawGraph() {
    const s = history(); graph.hidden = s.length < 3; if (graph.hidden) return;
    const W = cv.width = 126, H = cv.height = 34, g = cv.getContext('2d'), top = Math.max(4, ...s.map(a => a[1])), n = 21, now = Date.now(), t0 = Math.min(s[0][0], now - 36e5), slot = (now - t0) / n;
    for (let i = 0; i < n; i++) {
      const v = s.filter(a => a[0] >= t0 + i * slot && a[0] <= t0 + (i + 1) * slot).map(a => a[1]); g.fillStyle = '#2d1a5e'; g.fillRect(i * 6, H - 1, 5, 1); if (!v.length) continue;
      const y = Math.max(2, Math.round(Math.max(...v) / top * (H - 3))); g.fillStyle = '#3f9d4a'; g.fillRect(i * 6, H - y, 5, y); g.fillStyle = '#8be36f'; g.fillRect(i * 6, H - y, 5, 1); g.fillRect(i * 6, H - y, 1, y); g.fillStyle = '#25692f'; g.fillRect(i * 6 + 4, H - y + 1, 1, y - 1);
    }
    cap.textContent = `Visti da questo browser, massimo ${nf.format(Math.max(...s.map(a => a[1])))}`;
  }

  let state = '', shown = 0, raf = 0;
  const count = to => {
    cancelAnimationFrame(raf); const from = shown; shown = to; if (still || document.hidden || from === to) { num.textContent = nf.format(to); return; }
    const t0 = performance.now(), step = t => { const p = Math.min(1, (t - t0) / 900), e = 1 - (1 - p) ** 3; num.textContent = nf.format(Math.round(from + (to - from) * e)); if (p < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step);
  };
  return d => {
    root.dataset.state = d.state; const on = d.state === 'online';
    const label = { checking: 'Controllo il server', offline: 'Server offline', unknown: 'Stato non disponibile', online: ' online' }[d.state];
    num.hidden = !on; word.textContent = label; if (on) count(d.count); else { cancelAnimationFrame(raf); shown = 0; }
    addr.hidden = d.state === 'offline' && !big;
    btn.title = on ? `${nf.format(d.count)} su ${nf.format(d.max)} posti` : '';
    if (d.state !== state) { if (state) live.textContent = on ? 'Server online' : label; state = d.state; }
    title.textContent = on ? 'Server online' : label; bars.hidden = meter.hidden = !on; motd.hidden = !(on && d.motd);
    if (d.motd) motd.textContent = d.motd.split('\n').map(l => l.trim()).filter(Boolean).join('\n');
    if (on) { const f = d.max ? d.count / d.max : 0; fill.style.width = f ? `max(4px,${Math.min(100, f * 100)}%)` : 0; }
    facts.textContent = on ? `${nf.format(d.count)} ${d.count === 1 ? "giocatore" : "giocatori"} su ${nf.format(d.max)}` + (d.version ? `, ${d.version}` : '') : { offline: 'Il server non risponde. Riprova tra qualche minuto.', unknown: 'Il servizio di controllo non risponde. Il server potrebbe essere attivo.', checking: 'Un attimo.' }[d.state];
    const list = (on && d.names || []).filter(Boolean); names.hidden = !list.length; names.replaceChildren(...list.slice(0, 12).map(n => h('li', '', n)), ...(list.length > 12 ? [h('li', '', `e altri ${list.length - 12}`)] : []));
    checked.textContent = d.at ? `Ultimo controllo alle ${hm.format(d.at)}` : ''; if (!panel.hidden) drawGraph(); else graph.hidden = true;
  };
}

// Pass one or more containers; they share a single poll.
export function initStatus(...els) {
  const views = els.filter(Boolean).map(build); if (!views.length) return;
  const show = d => views.forEach(v => v(d)); let last = 0, busy = false; show({ state: 'checking' });
  const check = async () => { if (busy || document.hidden || Date.now() - last < EVERY - 2000) return; busy = true; const d = await ask(); busy = false; last = Date.now(); d.at = last; if (d.state === 'online') remember(d.count); show(d); };
  check(); setInterval(check, EVERY); document.addEventListener('visibilitychange', check);
}
