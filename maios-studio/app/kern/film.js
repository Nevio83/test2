// Vom stummen Bild zum fertigen TikTok: Teile zusammensetzen, Ton auf Senderlautstärke bringen, einbetten und nachmessen.

const fsp = require('node:fs/promises');
const path = require('node:path');
const ff = require('./ffmpeg.js');

const FARBE = ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv'];
const BILD = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-profile:v', 'high', ...FARBE];
const ZIEL = -14, MB_MAX = 9.7;
const z = (n) => Number(n.toFixed(4)).toString();

/** Setzt die einzeln gerechneten Teile ohne neues Kodieren aneinander. */
async function fuege(teile, ziel) {
  if (teile.length === 1) return fsp.copyFile(teile[0], ziel);
  const liste = ziel + '.txt';
  // Nur Dateinamen, ohne Ordner: So stören weder Leerzeichen noch Umlaute im Pfad
  await fsp.writeFile(liste, teile.map((t) => `file '${path.basename(t)}'`).join('\n'));
  await ff.lauf(['-f', 'concat', '-safe', '0', '-i', liste, '-c', 'copy', ziel]);
}

/** Bringt eine WAV-Datei auf -14 LUFS, ohne dass Spitzen über -1 dBTP gehen. Rückgabe: benutzte Verstärkung in dB. */
async function pegle(roh, ziel, fest = null) {
  let gewinn = fest;
  const schreibe = (g) => ff.lauf(['-i', roh, '-af', `volume=${z(g)}dB,aresample=192000,alimiter=limit=0.8:level=disabled:attack=3:release=90,aresample=48000`, '-c:a', 'pcm_s16le', ziel]);
  if (gewinn !== null) { await schreibe(gewinn); return gewinn; }
  const m = await ff.lautheit(roh);
  if (m.mittel < -65) { await schreibe(0); return 0; }
  gewinn = ZIEL - m.mittel;
  for (let i = 0; i < 4; i++) {
    await schreibe(gewinn);
    const fehlt = ZIEL - (await ff.lautheit(ziel)).mittel;
    if (Math.abs(fehlt) < .3) break;
    gewinn += fehlt;
  }
  return gewinn;
}

/** Bild und Ton in eine Datei, wie TikTok sie mag. */
const vertone = (bild, ton, ziel, titel, dauer) => ff.lauf([
  '-i', bild, '-i', ton, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '224k', '-ar', '48000', '-t', z(dauer),
  '-metadata', `title=${titel}`, '-movflags', '+faststart', ziel
]);

/** Misst die fertige Datei nach; still = ohne jeden Ton bestellt. */
async function pruefe(datei, { still = false } = {}) {
  const [d, l, s] = await Promise.all([ff.daten(datei), ff.lautheit(datei), fsp.stat(datei)]);
  const mb = s.size / 1e6, komma = (n, k = 1) => n.toFixed(k).replace('.', ',').replace('-', '−');
  return [
    { ok: d.b === 1080 && d.h === 1920, text: `${d.b} × ${d.h} Bildpunkte, ${Math.round(d.fps)} Bilder pro Sekunde` },
    { ok: d.dauer >= 3 && d.dauer <= 60, text: `${komma(d.dauer)} Sekunden lang` },
    { ok: mb <= 10, text: `${komma(mb)} MB groß` },
    still ? { ok: l.mittel < -60, text: 'ohne Ton, so wie bestellt' } : { ok: Math.abs(l.mittel - ZIEL) <= 1 && l.spitze <= -.9, text: `Lautstärke ${komma(l.mittel)} LUFS, wie bei TikTok üblich` }
  ];
}

module.exports = { FARBE, BILD, MB_MAX, fuege, pegle, vertone, pruefe };
