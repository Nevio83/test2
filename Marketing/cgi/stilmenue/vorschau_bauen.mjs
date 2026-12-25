// Stil-Menü auffrischen: Vorschau-Clips rendern (360 × 640, ohne Ton), Ausschnitte für die neuen Stile holen (400 × 400, ohne Ton)
// und die Produktliste aus products.json schreiben.
//   node Marketing/cgi/stilmenue/vorschau_bauen.mjs                nur produkte.js neu schreiben + fehlende Clips rendern
//   node Marketing/cgi/stilmenue/vorschau_bauen.mjs edel route     diese Clips neu rendern (auch neue Stile: pop-art)
//   Option: --chrome <pfad>   (wird an render_spot.mjs durchgereicht)
// Braucht wie jeder Spot: Node ≥ 22, Chrome oder Edge, ffmpeg; für 3D-Stile Marketing/cgi/node_modules (three). Neue Stile nur curl und ffmpeg.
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
await import('./neue-stile.js');
const { STILE, NEUE } = globalThis.window;

const daten = JSON.parse(fs.readFileSync(path.join(STAMM, 'products.json'), 'utf8'));
const produkte = (Array.isArray(daten) ? daten : daten.products)
  .filter((p) => p.inStock !== false)
  .map((p) => ({ id: p.id, name: p.name, farben: (p.colors || []).filter((f) => f.image).length }));
fs.writeFileSync(path.join(HIER, 'produkte.js'),
  `// Erzeugt von vorschau_bauen.mjs aus products.json, nicht von Hand ändern.\nwindow.PRODUKTE = [\n${produkte.map((p) => '  ' + JSON.stringify(p)).join(',\n')}\n];\n`);

const unbekannt = arg.filter((id) => ![...STILE, ...NEUE].some((s) => s.id === id));
if (unbekannt.length) { console.error('❌ Unbekannter Stil: ' + unbekannt.join(', ')); process.exit(1); }

const lauf = (cmd, a) => { if (spawnSync(cmd, a, { stdio: ['ignore', 'ignore', 'inherit'] }).status !== 0) throw new Error(cmd + ' fehlgeschlagen'); };
let fehler = 0;
// Baut <ordner>/<id>.mp4 und .jpg: `quelle` legt den rohen Film ab, `schnitt` sind die ffmpeg-Angaben, `bild` die Sekunde des Standbilds.
function baue(id, ordner, quelle, schnitt, bild) {
  const ziel = path.join(HIER, ordner, id + '.mp4');
  if (arg.length ? !arg.includes(id) : fs.existsSync(ziel)) return;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stilmenue-'));
  const roh = path.join(tmp, 'roh.mp4');
  try {
    quelle(roh);
    lauf('ffmpeg', ['-nostdin', '-v', 'error', '-y', ...schnitt(roh), '-an', '-c:v', 'libx264', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', ziel]);
    lauf('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-ss', String(bild), '-i', ziel, '-frames:v', '1', '-q:v', '5', ziel.replace(/mp4$/, 'jpg')]);
    console.log('✅ ' + id);
  } catch (e) { fehler++; console.error(`❌ ${id}: ${e.message}`); }
  fs.rmSync(tmp, { recursive: true, force: true });
}

for (const s of STILE) {
  baue(s.id, 'vorschau',
    (roh) => lauf(process.execPath, [path.join(CGI, 'spot/render_spot.mjs'), path.join(CGI, s.konfig), '--seite', `Marketing/cgi/spot/${s.seite}.html`, '--fps', '15', '--out', roh, ...chrome]),
    (roh) => ['-i', roh, '-t', '18', '-vf', 'scale=360:-2', '-crf', '28'], s.bild ?? 2);
}
// Neue Stile: kurzer Ausschnitt aus dem Beispielfilm von Lemo-Opuscar. CC BY 4.0, die Nennung steht unten auf der Seite.
for (const s of NEUE) {
  const [ab, laenge, x, y, kante] = s.clip;
  baue(s.id, 'vorschau/neu',
    (roh) => lauf('curl', ['-sSLf', '-o', roh, `https://github.com/lemomo-ai/lemo-opuscar/releases/download/web/${s.id}.mp4`]),
    (roh) => ['-ss', String(ab), '-t', String(laenge), '-i', roh, '-vf', `crop=${kante}:${kante}:${x}:${y},scale=400:400:flags=lanczos,hqdn3d=2:1.5:6:6,fps=15`, '-crf', '30', '-maxrate', '380k', '-bufsize', '760k'], s.bild ?? laenge * .55);
}
process.exit(fehler ? 1 : 0);
