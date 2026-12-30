// Baut die Windows-Fassung samt Setup. Läuft auch unter Linux, ohne Wine.
//   npm run bauen                       braucht makensis (apt install nsis) und beim ersten Mal Internet
//   npm run bauen -- --ohne-setup       nur das Programm
// Ergebnis: bau/Maios Werkstatt-win32-x64/ und bau/Maios-Werkstatt-Setup.exe
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { copyFile, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import { packager } from '@electron/packager';
import { baueErweiterung } from './erweiterung.mjs';

const hier = dirname(fileURLToPath(import.meta.url)), wurzel = dirname(hier), bau = join(wurzel, 'bau'), lager = join(bau, 'lager');
const paket = JSON.parse(readFileSync(join(wurzel, 'package.json'), 'utf8')), NAME = paket.productName;
const sag = (t) => console.log(`\n${t}`);

// Der Rechenkern für Modelle auf dem Laptop, so wie ihn das Projekt llama.cpp veröffentlicht. Neue Fassung: Adresse, Summe und den Eintrag in lizenzen.mjs ändern.
const LLAMA = {
  url: 'https://github.com/ggml-org/llama.cpp/releases/download/b12892/llama-b12892-bin-win-vulkan-x64.zip', summe: '64fc8a7c45de7a3d87b3c8bea39f0961a3f1fdcb69ce66091d108d75a4da090e',
  nimm: (n) => /^(llama-server(-impl)?|llama(-common)?|mtmd|ggml|ggml-base|ggml-vulkan|ggml-cpu-\w+|libomp)\.(dll|exe)$/.test(n) && n !== 'llama.exe' || n === 'LICENSE-LLVM-OpenMP', anzahl: 24
};
// Ohne diese drei von Microsoft startet er nicht, und nicht jedes Windows hat sie.
const MICROSOFT = {
  url: 'https://files.pythonhosted.org/packages/98/33/be9ef68901200813fc174a06758b4ae48ca4eb58fa783280dd879d5fd048/msvc_runtime-14.51.36231-cp312-cp312-win_amd64.whl', summe: '89f70d1a37bb64164cdb09d02dd82d6b1400e1310be2995b4ed5a9f23efe2222',
  nimm: (n) => ['msvcp140.dll', 'vcruntime140.dll', 'vcruntime140_1.dll'].includes(n), anzahl: 3
};

const mb = (n) => `${Math.round(n / 1e6)} MB`;
const groesse = (o) => readdirSync(o, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? groesse(join(o, e.name)) : statSync(join(o, e.name)).size), 0);

// Holt eine Datei einmal je Rechner und nimmt sie nur mit der richtigen Prüfsumme.
async function hole({ url, summe }) {
  const datei = join(lager, basename(new URL(url).pathname)), pruefe = async (d) => createHash('sha256').update(await readFile(d)).digest('hex');
  if (existsSync(datei) && await pruefe(datei) === summe) return datei;
  const a = await fetch(url); if (!a.ok) throw new Error(`${url}: HTTP ${a.status}`);
  await mkdir(lager, { recursive: true }); await writeFile(`${datei}.neu`, Buffer.from(await a.arrayBuffer()));
  const ist = await pruefe(`${datei}.neu`); if (ist !== summe) { await rm(`${datei}.neu`); throw new Error(`${basename(datei)} hat eine andere Prüfsumme: ${ist}`); }
  await rename(`${datei}.neu`, datei); return datei;
}

// Legt ausgewählte Dateien aus einem ZIP flach in einen Ordner.
async function legeAus({ nimm, anzahl, ...quelle }, ziel) {
  const b = await readFile(await hole(quelle)), da = new Set();
  await mkdir(ziel, { recursive: true });
  for (let o = b.readUInt32LE(b.lastIndexOf('PK\x05\x06', undefined, 'latin1') + 16); b.readUInt32LE(o) === 0x02014b50;) {
    const art = b.readUInt16LE(o + 10), gepackt = b.readUInt32LE(o + 20), lang = b.readUInt16LE(o + 28), mehr = b.readUInt16LE(o + 30), notiz = b.readUInt16LE(o + 32), ab = b.readUInt32LE(o + 42);
    const name = b.toString('utf8', o + 46, o + 46 + lang).split('/').pop();
    if (name && nimm(name)) { const von = ab + 30 + b.readUInt16LE(ab + 26) + b.readUInt16LE(ab + 28), roh = b.subarray(von, von + gepackt); await writeFile(join(ziel, name), art ? inflateRawSync(roh) : roh); da.add(name); }
    o += 46 + lang + mehr + notiz;
  }
  if (da.size !== anzahl) throw new Error(`${basename(quelle.url)}: ${da.size} statt ${anzahl} Dateien gefunden`);
}

sag('Oberfläche und VS-Code-Erweiterung');
const vsix = await baueErweiterung();

sag('Programm zusammenstellen');
const [ordner] = await packager({
  dir: wurzel, out: bau, overwrite: true, platform: 'win32', arch: 'x64', name: NAME, executableName: NAME, icon: join(wurzel, 'app', 'symbol', 'maios-werkstatt.ico'), appVersion: paket.version, appCopyright: 'Maios',
  asar: false, prune: false, // eigenes Node startet Dateien aus dem Kern, die müssen offen daliegen
  ignore: (p) => p !== '' && !/^\/(package\.json$|app($|\/)|kern($|\/)|oberflaeche$|oberflaeche\/fertig($|\/))/.test(p),
  win32metadata: { CompanyName: 'Maios', FileDescription: NAME, ProductName: NAME, InternalName: paket.name, OriginalFilename: `${NAME}.exe` }
});
const beilagen = join(ordner, 'resources'), laufzeit = join(beilagen, 'laufzeit');
await copyFile(vsix, join(beilagen, basename(vsix)));
await legeAus(LLAMA, laufzeit); await legeAus(MICROSOFT, laufzeit);
await copyFile(join(wurzel, 'oberflaeche', 'fertig', 'LIZENZEN.txt'), join(ordner, 'LIZENZEN.txt'));
// Die Oberfläche ist deutsch, die übrigen 50 Sprachen von Chromium braucht niemand.
for (const d of await readdir(join(ordner, 'locales'))) if (!/^(de|en-US)\.pak$/.test(d)) await rm(join(ordner, 'locales', d));

sag('Nachsehen, ob alles da ist');
const fehlt = [`${NAME}.exe`, 'LIZENZEN.txt', 'LICENSES.chromium.html', 'resources/maios-werkstatt.vsix', 'resources/laufzeit/llama-server.exe', 'resources/laufzeit/vcruntime140_1.dll', 'resources/app/app/haupt.js', 'resources/app/app/vorspann.js', 'resources/app/kern/werkstatt.js', 'resources/app/oberflaeche/fertig/index.html', 'resources/app/oberflaeche/fertig/werkstatt.js', 'resources/app/oberflaeche/fertig/chivo-latin.woff2', 'locales/de.pak'].filter((d) => !existsSync(join(ordner, d)));
if (fehlt.length) throw new Error(`Im Paket fehlt: ${fehlt.join(', ')}`);
const zuviel = (await readdir(join(beilagen, 'app'))).filter((d) => !['app', 'kern', 'oberflaeche', 'package.json'].includes(d));
if (zuviel.length) throw new Error(`Gehört nicht ins Paket: ${zuviel.join(', ')}`);
console.log(`${ordner}\n${mb(groesse(ordner))}`);

if (!process.argv.includes('--ohne-setup')) {
  sag('Setup packen');
  const ziel = join(bau, `${NAME.replace(' ', '-')}-Setup.exe`);
  // Ohne UTF-8 stürzt makensis an Umlauten ab.
  execFileSync('makensis', ['-V2', '-INPUTCHARSET', 'UTF8', `-DORDNER=${ordner}`, `-DZIEL=${ziel}`, `-DFASSUNG=${paket.version}`, `-DGROESSE=${Math.round(groesse(ordner) / 1024)}`, `-DSYMBOL=${join(wurzel, 'app', 'symbol', 'maios-werkstatt.ico')}`, join(hier, 'windows', 'setup.nsi')], { stdio: 'inherit', env: { ...process.env, LC_ALL: 'C.UTF-8' } });
  console.log(`${ziel}\n${mb(statSync(ziel).size)}\nsha256 ${createHash('sha256').update(await readFile(ziel)).digest('hex')}`);
}
