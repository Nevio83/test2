// Stil-Menü auffrischen: Vorschau-Clips rendern (360 × 640, ohne Ton) und die Produktliste aus products.json schreiben.
//   node Marketing/cgi/stilmenue/vorschau_bauen.mjs                nur produkte.js neu schreiben + fehlende Clips rendern
//   node Marketing/cgi/stilmenue/vorschau_bauen.mjs edel route     diese Clips neu rendern
//   Option: --chrome <pfad>   (wird an render_spot.mjs durchgereicht)
// Braucht wie jeder Spot: Node ≥ 22, Chrome oder Edge, ffmpeg; für 3D-Stile Marketing/cgi/node_modules (three).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const CGI = path.resolve(HIER, '..');
const STAMM = path.resolve(CGI, '../..');
const arg = process.argv.slice(2);
const c = arg.indexOf('--chrome');
const chrome = c >= 0 ? arg.splice(c, 2) : [];

globalThis.window = {};
await import('./stile.js');
const { STILE } = globalThis.window;

const daten = JSON.parse(fs.readFileSync(path.join(STAMM, 'products.json'), 'utf8'));
const produkte = (Array.isArray(daten) ? daten : daten.products)
  .filter((p) => p.inStock !== false)
  .map((p) => ({ id: p.id, name: p.name, farben: (p.colors || []).filter((f) => f.image).length }));
fs.writeFileSync(path.join(HIER, 'produkte.js'),
  `// Erzeugt von vorschau_bauen.mjs aus products.json, nicht von Hand ändern.\nwindow.PRODUKTE = [\n${produkte.map((p) => '  ' + JSON.stringify(p)).join(',\n')}\n];\n`);

const unbekannt = arg.filter((id) => !STILE.some((s) => s.id === id));
if (unbekannt.length) { console.error('❌ Unbekannter Stil: ' + unbekannt.join(', ')); process.exit(1); }

const lauf = (cmd, a) => { if (spawnSync(cmd, a, { stdio: ['ignore', 'ignore', 'inherit'] }).status !== 0) throw new Error(cmd + ' fehlgeschlagen'); };
let fehler = 0;
for (const s of STILE) {
  const ziel = path.join(HIER, 'vorschau', s.id + '.mp4');
  if (arg.length ? !arg.includes(s.id) : fs.existsSync(ziel)) continue;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stilmenue-'));
  const roh = path.join(tmp, 'roh.mp4');
  try {
    lauf(process.execPath, [path.join(CGI, 'spot/render_spot.mjs'), path.join(CGI, s.konfig), '--seite', `Marketing/cgi/spot/${s.seite}.html`, '--fps', '15', '--out', roh, ...chrome]);
    lauf('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-i', roh, '-t', '16', '-vf', 'scale=360:-2', '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', ziel]);
    lauf('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-ss', '2', '-i', ziel, '-frames:v', '1', '-q:v', '5', ziel.replace(/mp4$/, 'jpg')]);
    console.log('✅ ' + s.id);
  } catch (e) { fehler++; console.error(`❌ ${s.id}: ${e.message}`); }
  fs.rmSync(tmp, { recursive: true, force: true });
}
process.exit(fehler ? 1 : 0);
