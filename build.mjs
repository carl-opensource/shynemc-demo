import { buildSync } from 'esbuild'; import { readFileSync as r, writeFileSync as w, mkdirSync } from 'fs'; import { dirname } from 'path';
const f = (n, p, wt) => `@font-face{font-family:"${n}";font-weight:${wt};font-display:swap;src:url(data:font/woff2;base64,${r('node_modules/' + p).toString('base64')}) format("woff2")}`;
const fonts = f('Jersey 10', '@fontsource/jersey-10/files/jersey-10-latin-400-normal.woff2', 400) + f('Rubik Variable', '@fontsource-variable/rubik/files/rubik-latin-wght-normal.woff2', '300 900');
// Tab icon: the crowned S of the server, one character per pixel.
const LOGO = ['...g...gg...g...', '...gg.gggg.gg...', '...gggggggggg...', '...oooooooooo...', '................', '...llllllllll...', '...laaaaaaaad...', '...laad.........', '...laad.........', '...laaaaaaaaa...', '...ddaaaaaaad...', '.........aaad...', '...ll....aaad...', '...laaaaaaaad...', '...dddddddddd...', '................'];
const INK = { g: '#ffc52e', o: '#d98a12', l: '#dcc4ff', a: '#a45cff', d: '#6a25dc' };
export const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="#1f0d52" d="M1 0h14v1h1v14h-1v1H1v-1H0V1h1z"/>${LOGO.flatMap((row, y) => [...row].map((c, x) => INK[c] ? `<path fill="${INK[c]}" d="M${x} ${y}h1v1h-1z"/>` : '')).join('')}</svg>`;
const icon = 'data:image/svg+xml,' + encodeURIComponent(svg);
function page(entry, html, css, out) {
  const js = buildSync({ entryPoints: [entry], bundle: true, minify: true, write: false, target: 'es2022' }).outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  mkdirSync(dirname(out), { recursive: true });
  w(out, r(html, 'utf8').replace('/*ICON*/', () => icon).replace('/*CSS*/', () => fonts + css.map(c => r(c, 'utf8')).join('\n')).replace('/*JS*/', () => js));
}
const dir = process.argv[2] || '.';
page('src/main.js', 'src/page.html', ['src/form.css', 'src/style.css', 'src/fx.css'], dir + '/index.html');
page('src/admin.js', 'src/admin.html', ['src/form.css', 'src/admin.css'], dir + '/admin/index.html');
w(dir + '/icon.svg', svg);
