// Holt die Umrisse der benutzten Zeichen aus dem Paket bootstrap-icons (MIT) nach app/stile/zeichenpfade.json.
// Aufruf: node werkzeug/zeichenpfade.mjs <Ordner mit den .svg-Dateien> [weitere Namen …]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url), HIER = path.dirname(new URL(import.meta.url).pathname), ZIEL = path.join(HIER, '..', 'app', 'stile', 'zeichenpfade.json');
const [ordner, ...mehr] = process.argv.slice(2);
if (!ordner) { console.error('Ordner mit den .svg-Dateien angeben.'); process.exit(1); }
const alt = fs.existsSync(ZIEL) ? JSON.parse(fs.readFileSync(ZIEL, 'utf8')) : {};
const namen = new Set([...Object.keys(alt), ...mehr, ...Object.values(require('../app/stile/wennfragen.js')).flatMap((w) => w.zeichen.filter((z) => !z.startsWith('#')))]);
const kreis = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const neu = {};
for (const name of [...namen].sort()) {
  const datei = path.join(ordner, `${name}.svg`);
  if (!fs.existsSync(datei)) { console.error(`Zeichen fehlt: ${name}`); process.exitCode = 1; continue; }
  const svg = fs.readFileSync(datei, 'utf8'), d = [...svg.matchAll(/<path([^>]*?) d="([^"]+)"([^>]*)/g)].map((m) => (/fill-rule="evenodd"/.test(m[1] + m[3]) ? '!' : '') + m[2]);   // „!“ = Füllregel evenodd
  for (const [, attr] of svg.matchAll(/<circle([^>]*)>/g)) { const a = (n) => Number(attr.match(new RegExp(`\\b${n}="([^"]+)"`))[1]); d.push(kreis(a('cx'), a('cy'), a('r'))); }
  if (/<(rect|polygon|ellipse|line)\b/.test(svg)) console.error(`${name}: enthält eine Form, die nicht übernommen wird`);
  neu[name] = d;
}
fs.writeFileSync(ZIEL, `{\n${Object.entries(neu).map(([n, d]) => `${JSON.stringify(n)}: ${JSON.stringify(d)}`).join(',\n')}\n}\n`);
console.log(`${Object.keys(neu).length} Zeichen, ${Math.round(fs.statSync(ZIEL).size / 1024)} KB`);
