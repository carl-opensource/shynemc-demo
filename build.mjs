import { buildSync } from 'esbuild'; import { readFileSync as r, writeFileSync as w } from 'fs';
const f = (n, p, wt) => `@font-face{font-family:"${n}";font-weight:${wt};font-display:swap;src:url(data:font/woff2;base64,${r('node_modules/' + p).toString('base64')}) format("woff2")}`;
const js = buildSync({ entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, target: 'es2022' }).outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const css = f('Jersey 10', '@fontsource/jersey-10/files/jersey-10-latin-400-normal.woff2', 400) + f('Rubik Variable', '@fontsource-variable/rubik/files/rubik-latin-wght-normal.woff2', '300 900') + r('src/style.css', 'utf8');
w(process.argv[2] || 'index.html', r('src/page.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js));
