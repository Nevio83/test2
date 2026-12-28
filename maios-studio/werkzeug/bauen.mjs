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
/** Laufzeit von Microsoft, ohne die der Rechenkern des Texthelfers nicht startet. Nicht auf jedem Windows vorhanden, deshalb liegt sie bei ihm im Ordner. */
const LAUFZEIT = {
  url: 'https://files.pythonhosted.org/packages/98/33/be9ef68901200813fc174a06758b4ae48ca4eb58fa783280dd879d5fd048/msvc_runtime-14.51.36231-cp312-cp312-win_amd64.whl',
  sha: '89f70d1a37bb64164cdb09d02dd82d6b1400e1310be2995b4ed5a9f23efe2222', dateien: ['msvcp140.dll', 'vcruntime140.dll', 'vcruntime140_1.dll']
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

/** Datei holen und nur nehmen, wenn die Prüfsumme stimmt; summe wie im Lockfile von npm („sha512-…“) oder als sha256 in Hex. */
async function holeGeprueft(url, ziel, summe) {
  const datei = await hole(url, ziel), [art, soll] = summe.startsWith('sha512-') ? ['sha512', Buffer.from(summe.slice(7), 'base64').toString('hex')] : ['sha256', summe];
  const ist = crypto.createHash(art).update(await fsp.readFile(datei)).digest('hex');
  if (ist !== soll) { await fsp.rm(datei); throw new Error(`${ziel} hat eine andere Prüfsumme: ${ist}`); }
  return datei;
}

/** Einzelne Dateien aus einem ZIP, gesucht am Ende ihres Namens. → { 'a.dll': Buffer } */
async function ausZip(datei, namen) {
  const b = await fsp.readFile(datei), raus = {};
  for (let o = b.readUInt32LE(b.lastIndexOf('PK\x05\x06', undefined, 'latin1') + 16); b.readUInt32LE(o) === 0x02014b50;) {
    const [art, gepackt, n, mehr, notiz, ab] = [b.readUInt16LE(o + 10), b.readUInt32LE(o + 20), b.readUInt16LE(o + 28), b.readUInt16LE(o + 30), b.readUInt16LE(o + 32), b.readUInt32LE(o + 42)], name = path.posix.basename(b.toString('utf8', o + 46, o + 46 + n));
    if (namen.includes(name)) { const von = ab + 30 + b.readUInt16LE(ab + 26) + b.readUInt16LE(ab + 28), roh = b.subarray(von, von + gepackt); raus[name] = art ? zlib.inflateRawSync(roh) : roh; }
    o += 46 + n + mehr + notiz;
  }
  if (Object.keys(raus).length !== namen.length) throw new Error(`In ${datei} fehlt etwas von ${namen.join(', ')}`);
  return raus;
}

/** Ein Paket und alles, was es braucht, als Orte im Lockfile. Gesucht wird wie in Node: erst im eigenen node_modules, dann immer eins weiter außen. */
function huelle(pakete, start) {
  const da = new Set(), offen = [start];
  while (offen.length) {
    const ort = offen.pop();
    if (da.has(ort)) continue;
    da.add(ort);
    for (const name of Object.keys(pakete[ort].dependencies || {})) {
      let o = ort;
      while (o && !pakete[`${o}/node_modules/${name}`]) o = o.slice(0, Math.max(0, o.lastIndexOf('/node_modules/')));
      offen.push(o ? `${o}/node_modules/${name}` : `node_modules/${name}`);
    }
  }
  return [...da].sort();
}

/** Der Rechenkern des Texthelfers: node-llama-cpp ohne Quelltexte, die fertigen Programme für Windows und die Laufzeit von Microsoft. Liefert alle Lizenztexte am Stück. */
async function legeTexthelfer(programm) {
  const pakete = JSON.parse(await fsp.readFile(path.join(wurzel, 'package-lock.json'), 'utf8')).packages, orte = huelle(pakete, 'node_modules/node-llama-cpp'), texte = [];
  for (const ort of orte) {
    const von = path.join(wurzel, ort);
    await kopiere(von, path.join(programm, ort), { filter: (d) => d === von || (path.basename(d) !== 'node_modules' && (fs.statSync(d).isDirectory() || /\.(?:[cm]?js|json)$/.test(d))) });
    const lizenz = fs.readdirSync(von).find((d) => /^(?:licen[cs]e|copying)/i.test(d)), { name = path.basename(ort), version } = JSON.parse(await fsp.readFile(path.join(von, 'package.json'), 'utf8'));
    texte.push(`${'='.repeat(100)}\n${name} ${version} (${pakete[ort].license || 'siehe Text'})\n\n${lizenz ? (await fsp.readFile(path.join(von, lizenz), 'utf8')).trim() : 'Ohne eigene Lizenzdatei im Paket.'}\n`);
  }
  const kern = '@node-llama-cpp/win-x64', { version, resolved, integrity } = pakete[`node_modules/${kern}`], ziel = path.join(programm, 'node_modules', kern);
  const archiv = await holeGeprueft(resolved, `rechenkern-${version}.tgz`, integrity);
  await fsp.mkdir(ziel, { recursive: true });
  await fsp.copyFile(archiv, path.join(ziel, 'kern.tgz'));
  execFileSync('tar', ['-xzf', 'kern.tgz', '--strip-components=1'], { cwd: ziel });
  await fsp.rm(path.join(ziel, 'kern.tgz'));
  const bins = path.join(ziel, 'bins', 'win-x64');
  await fsp.rm(path.join(bins, 'llama-addon.lib'), { force: true });   // braucht nur, wer selbst übersetzt
  for (const [name, inhalt] of Object.entries(await ausZip(await holeGeprueft(LAUFZEIT.url, 'laufzeit.whl', LAUFZEIT.sha), LAUFZEIT.dateien))) await fsp.writeFile(path.join(bins, name), inhalt);
  console.log(`Texthelfer: ${orte.length} Pakete, ${Math.round((groesse(ziel) + groesse(path.join(programm, 'node_modules', 'node-llama-cpp'))) / 1e6)} MB`);
  return texte.join('\n');
}

/** Das Sprachmodell der Stimme liegt nicht im Repo (145 MB). */
async function holeStimme() {
  const ziel = path.join(lager, 'stimme');
  if (STIMME.dateien.every((d) => fs.existsSync(path.join(ziel, d)))) return ziel;
  sag('Sprachmodell holen');
  const archiv = await holeGeprueft(STIMME.url, 'stimme.tar.bz2', STIMME.sha);
  await fsp.mkdir(ziel, { recursive: true });
  // Kurze Namen, weil tar aus der Git Bash „D:“ für einen fremden Rechner hält
  execFileSync('tar', ['-xjf', path.basename(archiv), '-C', path.basename(ziel), '--strip-components=1', '--wildcards', ...STIMME.dateien.map((d) => `*/${d}`)], { cwd: lager });
  await fsp.rm(archiv);
  return ziel;
}

/** Was jeder Stil für jedes Produkt an Dateien braucht: die ersten zwölf Fassungen durchrechnen und die Bildpfade einsammeln. */
async function gebraucht(app) {
  const r = createRequire(path.join(app, 'stile', 'plan.js')), { plane, STILE } = r('./plan.js'), inhalte = r('./inhalte.js'), { WURZEL } = r('../kern/pfade.js');
  const liste = JSON.parse(await fsp.readFile(path.join(WURZEL, 'products.json'), 'utf8')), orte = new Set(), leer = [];
  const geh = (o) => {
    if (typeof o === 'string') { if (/\.(jpe?g|png|webp|svg|html|js|json)$/i.test(o) && o.includes('/') && !/^\/?auftrag\//.test(o)) orte.add(o.startsWith('/') ? o : `/${o}`); }
    else if (o && typeof o === 'object') for (const k in o) geh(o[k]);
  };
  for (const stil of Object.keys(STILE)) {
    let n = 0;
    for (const id of Object.keys(inhalte).filter((x) => /^\d+$/.test(x))) for (let saat = 1; saat <= 12; saat++) {
      try { geh(await plane({ stil, produkte: [Number(id)], saat, sage: async () => null, liste, seite: async () => '/auftrag/seite.png' })); n++; }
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
const bausteine = await legeTexthelfer(programm);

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
  [path.join(repo, 'schriften', 'bootstrap-icons', 'LICENSE'), 'Bootstrap Icons (MIT).txt'], [path.join(three, 'LICENSE'), 'three.js (MIT).txt'], [path.join(hier, 'windows', 'lizenz-onnxruntime.txt'), 'ONNX Runtime (MIT).txt'], [path.join(hier, 'windows', 'lizenz-llama-cpp.txt'), 'llama.cpp (MIT).txt']
]) await fsp.copyFile(von, path.join(lizenzen, nach));
await fsp.writeFile(path.join(lizenzen, 'Texthelfer, Bausteine von npm.txt'), bausteine);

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
