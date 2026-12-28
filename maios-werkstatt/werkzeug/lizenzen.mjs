// Schreibt LIZENZEN.txt: Was in der Oberfläche steckt, sagt esbuild selbst
// (metafile), damit nichts vergessen wird. Was die App sonst noch mitbringt,
// steht unten von Hand.
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const glatt = (t) => t.replace(/\r\n/g, '\n').trim();
const ohneKopf = (t) => glatt(t).split('\n').filter((z) => !/^\s*copyright\b/i.test(z) && !/^\s*(the )?mit license( \(mit\))?\s*$/i.test(z)).join('\n').trim();
const urheber = (t) => glatt(t).split('\n').filter((z) => /^\s*copyright\b/i.test(z)).map((z) => z.trim()).join('; ');
const strich = (t) => `${t}\n${'='.repeat(t.length)}`;

// Nicht aus npm: läuft als eigenes Programm neben der App
const ANDERE = [
  ['Electron', 'Copyright (c) Electron contributors; Copyright (c) 2013-2020 GitHub Inc.', 'MIT, Wortlaut wie oben. Die Lizenzen von Chromium stehen in LICENSES.chromium.html neben dem Programm.'],
  ['llama.cpp (Modelle auf dem Laptop)', 'Copyright (c) 2023-2026 The ggml authors', 'MIT, Wortlaut wie oben. https://github.com/ggml-org/llama.cpp, Fassung b12892, in resources/laufzeit'],
  ['darin: cpp-httplib', 'Copyright (c) 2017 yhirose', 'MIT, Wortlaut wie oben'],
  ['darin: JSON for Modern C++', 'Copyright (c) 2013-2025 Niels Lohmann', 'MIT, Wortlaut wie oben'],
  ['darin: stb_image', 'Copyright (c) 2017 Sean Barrett', 'MIT, Wortlaut wie oben'],
  ['darin: miniaudio, subprocess.h', 'David Reid; Neil Henning', 'gemeinfrei (Unlicense)'],
  ['darin: BoringSSL', 'Copyright 2015 The BoringSSL Authors, The OpenSSL Project Authors', 'Apache License 2.0, http://www.apache.org/licenses/LICENSE-2.0'],
  ['darin: LLVM OpenMP', 'Copyright (c) 1997-2019 Intel Corporation, LLVM contributors', 'Apache License 2.0 mit LLVM-Ausnahme, Wortlaut in resources/laufzeit/LICENSE-LLVM-OpenMP'],
  ['Microsoft Visual C++ Runtime', '(c) Microsoft Corporation', 'Weitergabe mit Programmen erlaubt nach den Lizenzbedingungen von Microsoft Visual Studio'],
  ['Gemma 4 (lädt man erst in der App)', 'Copyright Google LLC', 'Apache License 2.0, http://www.apache.org/licenses/LICENSE-2.0, verpackt von Unsloth']
];

export async function lizenzen({ metafile, wurzel }) {
  const namen = new Set(['bootstrap-icons']);
  for (const i of Object.keys(metafile.inputs)) { const m = /node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(i); if (m) namen.add(m[1]); }
  const texte = new Map();
  for (const n of [...namen].sort()) {
    const o = join(wurzel, 'node_modules', n), datei = (await readdir(o)).find((f) => /^licen[sc]e/i.test(f));
    if (!datei) throw new Error(`${n} hat keine Lizenzdatei.`);
    const t = await readFile(join(o, datei), 'utf8'), p = JSON.parse(await readFile(join(o, 'package.json'), 'utf8')), k = ohneKopf(t).replace(/\s+/g, ' ');
    if (!texte.has(k)) texte.set(k, { art: p.license, wortlaut: ohneKopf(t), pakete: [] });
    texte.get(k).pakete.push(`${n} ${p.version}\n    ${urheber(t)}`);
  }
  const ofl = glatt(await readFile(join(wurzel, '..', 'schriften', 'OFL.txt'), 'utf8')), chivo = ofl.split('\n').filter((z) => /^chivo/.test(z)).map((z) => z.replace(/^[\w-]+: /, '')), text = ofl.slice(ofl.indexOf('-----------------------------------------------------------\nSIL OPEN FONT LICENSE'));
  if (!chivo.length || !text.includes('PREAMBLE')) throw new Error('schriften/OFL.txt sieht anders aus als erwartet.');
  return [
    strich('Maios Werkstatt: Lizenzen der enthaltenen Programme und Schriften'),
    strich('Oberfläche in der App und in VS Code'),
    ...[...texte.values()].map((t) => `${t.pakete.join('\n')}\n\n${t.art}:\n\n${t.wortlaut}`),
    strich('Schriften Chivo und Chivo Mono'), chivo.join('\n'), text,
    strich('Nur in der App'), ...ANDERE.map((z) => z.join('\n    ')), ''
  ].join('\n\n');
}
