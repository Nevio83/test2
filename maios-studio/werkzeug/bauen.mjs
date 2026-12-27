// Baut die Windows-Fassung samt Installer. Läuft auch unter Linux, ohne Wine.
//   npm run bauen            braucht makensis (apt install nsis), tar mit bzip2 und Internet beim ersten Lauf
//   npm run bauen -- --ohne-installer
//   npm run bauen -- --schnell        zum Ausprobieren: großer Installer, dafür in einer Minute fertig
// Ergebnis: bau/Maios Studio-win32-x64/ und bau/Maios-Studio-Setup.exe

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import { packager } from '@electron/packager';

const hier = path.dirname(fileURLToPath(import.meta.url)), wurzel = path.join(hier, '..'), repo = path.join(wurzel, '..'), bau = path.join(wurzel, 'bau'), lager = path.join(bau, 'lager');
const paket = JSON.parse(fs.readFileSync(path.join(wurzel, 'package.json'), 'utf8')), hat = (w) => process.argv.includes(`--${w}`);
const FFMPEG = 'https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/';
const STIMME = {
  url: 'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2',
  sha: '82fa96f91c4ef8abaae3a14a3f4153facf88bed821d1f7331cec2700f432c427',
  dateien: ['duration_predictor.int8.onnx', 'text_encoder.int8.onnx', 'vector_estimator.int8.onnx', 'vocoder.int8.onnx', 'unicode_indexer.bin', 'voice.bin']
};
const sag = (t) => console.log(`\n${t}`);
const groesse = (o) => fs.readdirSync(o, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? groesse(path.join(o, e.name)) : fs.statSync(path.join(o, e.name)).size), 0);

/** Datei holen, einmal je Rechner. */
async function hole(url, ziel, entpacke = false) {
  const datei = path.join(lager, ziel);
  if (fs.existsSync(datei)) return datei;
  const a = await fetch(url);
  if (!a.ok) throw new Error(`${url}: HTTP ${a.status}`);
  await fsp.mkdir(lager, { recursive: true });
  await pipeline(Readable.fromWeb(a.body), ...(entpacke ? [zlib.createGunzip()] : []), fs.createWriteStream(datei + '.neu'));
  await fsp.rename(datei + '.neu', datei);
  return datei;
}

/** Das Sprachmodell liegt nicht im Repo (145 MB). */
async function holeStimme() {
  const ziel = path.join(lager, 'stimme');
  if (STIMME.dateien.every((d) => fs.existsSync(path.join(ziel, d)))) return ziel;
  sag('Sprachmodell holen');
  const archiv = await hole(STIMME.url, 'stimme.tar.bz2');
  const summe = crypto.createHash('sha256').update(await fsp.readFile(archiv)).digest('hex');
  if (summe !== STIMME.sha) throw new Error(`Das Sprachmodell hat eine andere Prüfsumme: ${summe}`);
  await fsp.mkdir(ziel, { recursive: true });
  // Kurze Namen, weil tar aus der Git Bash „D:“ für einen fremden Rechner hält
  execFileSync('tar', ['-xjf', path.basename(archiv), '-C', path.basename(ziel), '--strip-components=1', '--wildcards', ...STIMME.dateien.map((d) => `*/${d}`)], { cwd: lager });
  await fsp.rm(archiv);
  return ziel;
}

/** Was jeder Stil für jedes Produkt an Dateien braucht: alle Pläne einmal durchrechnen und die Bildpfade einsammeln. */
async function gebraucht(app) {
  const r = createRequire(path.join(app, 'stile', 'plan.js')), { plane, STILE } = r('./plan.js'), inhalte = r('./inhalte.js'), { WURZEL } = r('../kern/pfade.js');
  const liste = JSON.parse(await fsp.readFile(path.join(WURZEL, 'products.json'), 'utf8')), orte = new Set(), leer = [];
  const geh = (o) => {
    if (typeof o === 'string') { if (/\.(jpe?g|png|webp|svg|html|js|json)$/i.test(o) && o.includes('/') && !/^\/?auftrag\//.test(o)) orte.add(o.startsWith('/') ? o : `/${o}`); }
    else if (o && typeof o === 'object') for (const k in o) geh(o[k]);
  };
  for (const stil of Object.keys(STILE)) {
    let n = 0;
    for (const id of Object.keys(inhalte).filter((x) => /^\d+$/.test(x))) for (let saat = 1; saat <= 4; saat++) {
      try { geh(await plane({ stil, produkte: [Number(id)], saat, stimme: 'ohne', sage: async () => null, liste, seite: async () => '/auftrag/seite.png' })); n++; }
      catch (f) { if (f.code) throw f; /* fehlende Datei; alles andere heißt nur: Stil passt nicht zu diesem Produkt */ }
    }
    if (!n) leer.push(stil);
  }
  // products.json nennt zu jedem Produkt ein Hauptbild, das manche Vorlagen selbst nachschlagen
  for (const p of liste) if (inhalte[p.id] && p.inStock !== false) orte.add(`/${p.image}`);
  if (leer.length) throw new Error(`Ohne einen einzigen Plan: ${leer.join(', ')}`);
  return { orte: [...orte], stilDatei: r('../kern/pfade.js').stilDatei };
}

const kopiere = (von, nach, wahl) => fsp.cp(von, nach, { recursive: true, ...wahl });

const stimme = await holeStimme();
sag('Programm zusammenstellen');
const [ordner] = await packager({
  dir: wurzel, out: bau, overwrite: true, platform: 'win32', arch: 'x64', name: paket.productName, executableName: paket.productName,
  icon: path.join(wurzel, 'app', 'oberflaeche', 'symbol', 'maios-studio.ico'), appVersion: paket.version, appCopyright: 'Maios',
  // ffmpeg liest die Musik direkt von der Platte, deshalb kein Archiv
  asar: false, prune: false,
  ignore: [/^\/(werkzeug|test|bau|node_modules)($|\/)/, /^\/(package-lock\.json|README\.md|\.gitignore)$/, /__pycache__/],
  win32metadata: { CompanyName: 'Maios', FileDescription: paket.productName, ProductName: paket.productName, InternalName: paket.name, OriginalFilename: `${paket.productName}.exe` }
});
const programm = path.join(ordner, 'resources', 'app'), spiegel = path.join(programm, 'app', 'paket');

sag('Stile, Schriften, Fotos und Stimme dazulegen');
const { orte } = await gebraucht(path.join(wurzel, 'app'));
const cgi = path.join('Marketing', 'cgi');
await fsp.mkdir(path.join(spiegel, cgi, 'spot'), { recursive: true });
for (const d of await fsp.readdir(path.join(repo, cgi, 'spot'))) if (d.endsWith('.html') || d === '113_stirnlampe_pixelspiel.json') await fsp.copyFile(path.join(repo, cgi, 'spot', d), path.join(spiegel, cgi, 'spot', d));
for (const d of ['spot/lib', 'spot/assets', 'fonts', 'stilmenue']) await kopiere(path.join(repo, cgi, d), path.join(spiegel, cgi, d));
await fsp.rm(path.join(spiegel, cgi, 'stilmenue', 'vorschau', 'neu'), { recursive: true }); // die App hat eigene Clips der neuen Stile
await kopiere(path.join(repo, 'schriften'), path.join(spiegel, 'schriften'));
// Preis, Bestand und Lieferzeit so, wie der Shop sie gerade zeigt. Damit stimmt die Liste auch, wenn der Laptop beim ersten Start kein Internet hat.
const eigene = JSON.parse(await fsp.readFile(path.join(repo, 'products.json'), 'utf8'));
const live = await fetch('https://maiosshop.com/products.json', { signal: AbortSignal.timeout(90000) }).then((a) => (a.ok ? a.json() : null)).catch(() => null);
if (live) for (const p of eigene) { const l = live.find((x) => x.id === p.id); if (l) Object.assign(p, { price: l.price, inStock: l.inStock !== false }, l.shippingTime ? { shippingTime: l.shippingTime } : {}); else p.fehltImShop = true; }
console.log(live ? `Bestand vom Shop übernommen, gesperrt: ${eigene.filter((p) => p.inStock === false).length}, noch nicht im Shop: ${eigene.filter((p) => p.fehltImShop).length}` : 'Shop nicht erreichbar, Bestand aus dem Repo');
await fsp.writeFile(path.join(spiegel, 'products.json'), JSON.stringify(eigene));
for (const o of orte) {
  if (!/^\/(produkt bilder|images)\//.test(o)) continue;
  await fsp.mkdir(path.dirname(path.join(spiegel, o)), { recursive: true });
  await fsp.copyFile(path.join(repo, o), path.join(spiegel, o));
}
const three = path.join(wurzel, 'node_modules', 'three');
for (const d of ['build/three.module.js', 'examples/jsm/geometries', 'examples/jsm/utils', 'LICENSE']) await kopiere(path.join(three, d), path.join(spiegel, 'three', d));
await kopiere(stimme, path.join(spiegel, 'stimme'));

// Von onnxruntime-web braucht die Stimme nur den Einstieg für Node, das ganze Paket wäre 130 MB groß
const nm = path.join(programm, 'node_modules');
for (const d of ['package.json', 'dist/ort.node.min.js', 'dist/ort-wasm-simd-threaded.mjs', 'dist/ort-wasm-simd-threaded.wasm']) await kopiere(path.join(wurzel, 'node_modules', 'onnxruntime-web', d), path.join(nm, 'onnxruntime-web', d));
await kopiere(path.join(wurzel, 'node_modules', 'onnxruntime-common'), path.join(nm, 'onnxruntime-common'), { filter: (d) => !/\.map$|\.d\.ts$|[\\/](lib|docs|esm)$/.test(d) });

sag('Nachsehen, ob alles da ist');
const { orte: braucht, stilDatei } = await gebraucht(path.join(programm, 'app')), fehlt = braucht.filter((o) => !fs.existsSync(stilDatei(o, ordner)));
const oberflaeche = path.join(programm, 'app', 'oberflaeche');
for (const m of JSON.parse(await fsp.readFile(path.join(oberflaeche, 'musik', 'index.json'), 'utf8'))) if (!fs.existsSync(path.join(oberflaeche, 'musik', `${m.id}.m4a`))) fehlt.push(`musik/${m.id}.m4a`);
for (const v of await fsp.readdir(path.join(spiegel, cgi, 'spot'))) {
  if (!v.endsWith('.html')) continue;
  for (const [, o] of (await fsp.readFile(path.join(spiegel, cgi, 'spot', v), 'utf8')).matchAll(/url\((\/[^)'"$]+)\)/g)) if (!fs.existsSync(stilDatei(o, ordner))) fehlt.push(`${v}: ${o}`);
}
if (fehlt.length) throw new Error(`Im Paket fehlt:\n${fehlt.join('\n')}`);
console.log(`${braucht.length} Dateien geprüft`);

sag('ffmpeg und Lizenzen dazulegen');
await fsp.mkdir(path.join(ordner, 'resources', 'ffmpeg'), { recursive: true });
for (const [name, ziel, gz] of [['ffmpeg-win32-x64.gz', 'ffmpeg.exe', true], ['win32-x64.LICENSE', 'LICENSE.txt'], ['win32-x64.README', 'README.txt']]) {
  await fsp.copyFile(await hole(FFMPEG + name, ziel, gz), path.join(ordner, 'resources', 'ffmpeg', ziel));
}
const lizenzen = path.join(ordner, 'Lizenzen');
await fsp.mkdir(lizenzen);
for (const [von, nach] of [
  [path.join(hier, 'windows', 'LIZENZEN.txt'), path.join('..', 'LIZENZEN.txt')],
  [path.join(hier, 'windows', 'lizenz-supertonic-3.txt'), 'Supertonic 3 Modell (OpenRAIL-M).txt'], [path.join(hier, 'windows', 'lizenz-supertonic-code.txt'), 'Supertonic 3 Code (MIT).txt'],
  [path.join(wurzel, 'app', 'stile', 'schriften', 'LIZENZEN.txt'), 'Schriften der Stile (OFL, Apache).txt'], [path.join(repo, 'schriften', 'OFL.txt'), 'Schriften von Maios (OFL).txt'],
  [path.join(repo, 'schriften', 'bootstrap-icons', 'LICENSE'), 'Bootstrap Icons (MIT).txt'], [path.join(three, 'LICENSE'), 'three.js (MIT).txt'], [path.join(hier, 'windows', 'lizenz-onnxruntime.txt'), 'ONNX Runtime (MIT).txt']
]) await fsp.copyFile(von, path.join(lizenzen, nach));

// Die Oberfläche ist deutsch, die übrigen 50 Sprachen von Chromium braucht niemand
for (const d of await fsp.readdir(path.join(ordner, 'locales'))) if (!/^(de|en-US)\.pak$/.test(d)) await fsp.rm(path.join(ordner, 'locales', d));
console.log(`${ordner}\n${Math.round(groesse(ordner) / 1e6)} MB`);

if (!hat('ohne-installer')) {
  sag('Installer packen');
  // Ohne UTF-8 stürzt makensis an Dateinamen mit Umlauten ab
  const ziel = path.join(bau, 'Maios-Studio-Setup.exe');
  execFileSync('makensis', ['-V2', '-INPUTCHARSET', 'UTF8', ...(hat('schnell') ? ['-XSetCompressor /FINAL zlib'] : []), `-DORDNER=${ordner}`, `-DZIEL=${ziel}`, `-DFASSUNG=${paket.version}`, `-DGROESSE=${Math.round(groesse(ordner) / 1024)}`,
    `-DSYMBOL=${path.join(wurzel, 'app', 'oberflaeche', 'symbol', 'maios-studio.ico')}`, path.join(hier, 'windows', 'installer.nsi')], { stdio: 'inherit', env: { ...process.env, LC_ALL: 'C.UTF-8' } });
  console.log(`${ziel}\n${Math.round(fs.statSync(ziel).size / 1e6)} MB`);
}
