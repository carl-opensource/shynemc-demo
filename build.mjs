import { buildSync } from 'esbuild'; import { readFileSync as r, writeFileSync as w, mkdirSync } from 'fs'; import { dirname } from 'path';
const f = (n, p, wt) => `@font-face{font-family:"${n}";font-weight:${wt};font-display:swap;src:url(data:font/woff2;base64,${r('node_modules/' + p).toString('base64')}) format("woff2")}`;
const fonts = f('Jersey 10', '@fontsource/jersey-10/files/jersey-10-latin-400-normal.woff2', 400) + f('Rubik Variable', '@fontsource-variable/rubik/files/rubik-latin-wght-normal.woff2', '300 900');
// Address of the server (server/worker.js). Build with API_URL= for demo mode, where data stays in the browser.
const API = process.env.API_URL ?? 'https://shynemc-api.pages.dev';
// Tab icon: the crowned S of the server, one character per pixel.
const LOGO = ['...g...gg...g...', '...gg.gggg.gg...', '...gggggggggg...', '...oooooooooo...', '................', '...llllllllll...', '...laaaaaaaad...', '...laad.........', '...laad.........', '...laaaaaaaaa...', '...ddaaaaaaad...', '.........aaad...', '...ll....aaad...', '...laaaaaaaad...', '...dddddddddd...', '................'];
const INK = { g: '#ffc52e', o: '#d98a12', l: '#dcc4ff', a: '#a45cff', d: '#6a25dc' };
export const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="#1f0d52" d="M1 0h14v1h1v14h-1v1H1v-1H0V1h1z"/>${LOGO.flatMap((row, y) => [...row].map((c, x) => INK[c] ? `<path fill="${INK[c]}" d="M${x} ${y}h1v1h-1z"/>` : '')).join('')}</svg>`;
const uri = s => 'data:image/svg+xml,' + encodeURIComponent(s), icon = uri(svg);
// The staff panel uses the same mark on gold, so the two tabs are easy to tell apart.
const staffIcon = uri(svg.replace('#1f0d52', '#ffc52e').replaceAll('#ffc52e" d="M1 0', 'GOLD').replaceAll('#ffc52e', '#7a3fd6').replaceAll('#d98a12', '#4a179c').replaceAll('#dcc4ff', '#6a25dc').replaceAll('#a45cff', '#3a1090').replaceAll('GOLD', '#ffc52e" d="M1 0'));
function page(entry, html, css, out, tab = icon) {
  const js = buildSync({ entryPoints: [entry], bundle: true, minify: true, write: false, target: 'es2022', define: { __API__: JSON.stringify(API) } }).outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  mkdirSync(dirname(out), { recursive: true });
  w(out, r(html, 'utf8').replace('/*ICON*/', () => tab).replace('/*CSS*/', () => fonts + css.map(c => r(c, 'utf8')).join('\n')).replace('/*JS*/', () => js));
}
const dir = process.argv[2] || '.';
page('src/main.js', 'src/page.html', ['src/form.css', 'src/style.css', 'src/fx.css'], dir + '/index.html');
page('src/admin.js', 'src/admin.html', ['src/form.css', 'src/admin.css', 'src/inbox.css'], dir + '/admin/index.html', staffIcon);
w(dir + '/icon.svg', svg);
