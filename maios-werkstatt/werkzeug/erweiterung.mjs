// Baut die VS-Code-Erweiterung: Der Kern und die Oberfläche werden kopiert,
// nicht umgeschrieben. Es läuft also genau das, was die Prüfungen prüfen.
//   node werkzeug/erweiterung.mjs   → bau/beilage/maios-werkstatt.vsix
import { createVSIX } from '@vscode/vsce';
import { cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { baue } from './oberflaeche.mjs';

const wurzel = dirname(dirname(fileURLToPath(import.meta.url))), stapel = join(wurzel, 'bau', 'erweiterung'), ziel = join(wurzel, 'bau', 'beilage', 'maios-werkstatt.vsix');

export async function baueErweiterung({ oberflaeche = true } = {}) {
  if (oberflaeche) await baue();
  await rm(stapel, { recursive: true, force: true }); await mkdir(join(stapel, 'vscode'), { recursive: true }); await mkdir(dirname(ziel), { recursive: true });
  const app = JSON.parse(await readFile(join(wurzel, 'package.json'), 'utf8')), paket = JSON.parse(await readFile(join(wurzel, 'vscode', 'package.json'), 'utf8'));
  await writeFile(join(stapel, 'package.json'), JSON.stringify({ ...paket, version: app.version }, null, 2)); // beide tragen immer dieselbe Fassung
  for (const n of ['README.md', 'symbol.png', 'symbol.svg']) await cp(join(wurzel, 'vscode', n), join(stapel, n));
  for (const n of ['erweiterung.js', 'sprachmodelle.js']) await cp(join(wurzel, 'vscode', n), join(stapel, 'vscode', n));
  await cp(join(wurzel, 'kern'), join(stapel, 'kern'), { recursive: true });
  await cp(join(wurzel, 'oberflaeche', 'fertig'), join(stapel, 'fertig'), { recursive: true, filter: (p) => !p.endsWith('index.html') });
  await createVSIX({ cwd: stapel, packagePath: ziel, dependencies: false, allowMissingRepository: true, skipLicense: true });
  return ziel;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) { const z = await baueErweiterung(); console.log(`${z} ${((await stat(z)).size / 1024).toFixed(0)} KB`); }
