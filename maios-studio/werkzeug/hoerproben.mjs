// Spricht die acht Hörproben für das Menü: node werkzeug/hoerproben.mjs
// Braucht das Stimmmodell in bau/lager/stimme und ffmpeg. Ergebnis: app/oberflaeche/stimme/<name>.m4a

import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url), hier = path.dirname(fileURLToPath(import.meta.url));
const { Stimme, STIMMEN, wav } = require('../app/kern/stimme.js'), { STIMME } = require('../app/kern/pfade.js'), ff = require('../app/kern/ffmpeg.js');
const SATZ = 'Hallo! So klinge ich in deinem Video. Den Link findest du im Profil.';
const ziel = path.join(hier, '..', 'app', 'oberflaeche', 'stimme'), roh = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-')), s = new Stimme(STIMME);

fs.mkdirSync(ziel, { recursive: true });
for (const name of Object.keys(STIMMEN)) {
  const datei = path.join(roh, `${name}.wav`);
  fs.writeFileSync(datei, wav([await s.sprich(SATZ, name)]));
  const { mittel } = await ff.lautheit(datei);
  await ff.lauf(['-i', datei, '-af', `volume=${(-16 - mittel).toFixed(2)}dB,aresample=192000,alimiter=limit=0.8:level=disabled,aresample=44100`, '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', path.join(ziel, `${name}.m4a`)]);
  console.log(name);
}
fs.rmSync(roh, { recursive: true, force: true });
