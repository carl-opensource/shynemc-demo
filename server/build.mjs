// Bundles the API for Cloudflare Pages: node server/build.mjs, then npx wrangler pages deploy (from this folder).
import { buildSync } from 'esbuild';
buildSync({ entryPoints: ['server/worker.js'], bundle: true, format: 'esm', target: 'es2022', outfile: 'server/dist/_worker.js' });
