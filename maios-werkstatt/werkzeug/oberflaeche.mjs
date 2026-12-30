// Baut die Oberfläche: eine JS- und eine CSS-Datei, dieselben für die App und
// für VS Code. Symbole kommen als Pfade aus bootstrap-icons (MIT) mit hinein,
// die Schriften aus /schriften des Shops.
//   node werkzeug/oberflaeche.mjs               einmal bauen
//   node werkzeug/oberflaeche.mjs --beobachten  bei jeder Änderung neu
import { build, context } from 'esbuild';
import { readFile, mkdir, copyFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lizenzen } from './lizenzen.mjs';

const hier = dirname(dirname(fileURLToPath(import.meta.url))), aus = join(hier, 'oberflaeche', 'fertig');

// import stift from 'symbol:pencil' → [['path', { d: '…' }]]
const symbole = {
  name: 'symbole',
  setup(b) {
    b.onResolve({ filter: /^symbol:/ }, (a) => ({ path: a.path.slice(7), namespace: 'symbol' }));
    b.onLoad({ filter: /.*/, namespace: 'symbol' }, async (a) => {
      // „maios“ ist das M aus dem Logo des Shops.
      const svg = await readFile(a.path === 'maios' ? join(hier, '..', 'images', 'favicon.svg') : join(hier, 'node_modules', 'bootstrap-icons', 'icons', `${a.path}.svg`), 'utf8');
      const teile = [...svg.matchAll(/<(path|circle|rect|ellipse)\s([^>]*?)\/?>/g)].map((m) => [m[1], Object.fromEntries([...m[2].matchAll(/([\w-]+)="([^"]*)"/g)].map((x) => [x[1], x[2]]))]);
      return { contents: `export default ${JSON.stringify(teile)}`, loader: 'js' };
    });
  }
};

export async function baue({ beobachten = false } = {}) {
  await mkdir(aus, { recursive: true });
  for (const n of ['chivo-latin', 'chivo-latin-ext', 'chivo-mono-latin', 'chivo-mono-latin-ext']) await copyFile(join(hier, '..', 'schriften', `${n}.woff2`), join(aus, `${n}.woff2`));
  const o = {
    entryPoints: { werkstatt: join(hier, 'oberflaeche', 'haupt.jsx') },
    outdir: aus, bundle: true, format: 'iife', target: 'chrome130', jsx: 'automatic', jsxImportSource: 'preact', plugins: [symbole], external: ['*.woff2'], minify: !beobachten, legalComments: 'none', charset: 'utf8', logLevel: 'warning', metafile: true
  };
  await writeFile(join(aus, 'index.html'), '<!DOCTYPE html>\n<html lang="de">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta name="nonce" content="__NONCE__">\n<title>Maios Werkstatt</title>\n<link rel="stylesheet" href="werkstatt.css">\n</head>\n<body>\n<div id="werkstatt"></div>\n<script src="werkstatt.js"></script>\n</body>\n</html>\n');
  if (beobachten) { const c = await context(o); await c.watch(); return null; }
  const { metafile } = await build(o);
  await writeFile(join(aus, 'LIZENZEN.txt'), await lizenzen({ metafile, wurzel: hier }));
  return metafile;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const m = await baue({ beobachten: process.argv.includes('--beobachten') });
  if (m) for (const [n, o] of Object.entries(m.outputs)) console.log(`${n.split('/').pop().padEnd(16)} ${(o.bytes / 1024).toFixed(0)} KB`);
}
