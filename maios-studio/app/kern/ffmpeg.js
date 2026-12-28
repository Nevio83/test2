// ffmpeg finden, starten und befragen.

const { spawn } = require('node:child_process');
const path = require('node:path');
const os = require('node:os');

const pfad = () => process.env.MAIOS_FFMPEG
  || (process.resourcesPath && path.basename(process.execPath).toLowerCase().startsWith('maios')
    ? path.join(process.resourcesPath, 'ffmpeg', process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg') : 'ffmpeg');

const laufend = new Set();
/** Alle laufenden ffmpeg-Prozesse sofort beenden. */
const halteAn = () => { for (const p of laufend) p.kill('SIGKILL'); };

/** Startet ffmpeg und gibt den Prozess samt Versprechen auf sein Ende zurück. */
function starte(args, { signal = null } = {}) {
  const p = spawn(pfad(), ['-hide_banner', '-nostdin', '-y', ...args], { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
  laufend.add(p);
  p.on('close', () => laufend.delete(p));
  // Der Rechner soll beim Rechnen bedienbar bleiben
  try { os.setPriority(p.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* nicht überall erlaubt */ }
  let text = '';
  const aus = [];
  p.stderr.on('data', (d) => { text = (text + d).slice(-24000); });
  p.stdout.on('data', (d) => aus.push(d));
  p.stdin.on('error', () => {});
  if (signal) signal.addEventListener('abort', () => p.kill('SIGKILL'), { once: true });
  const ende = new Promise((ja, nein) => {
    p.on('error', (f) => nein(new Error(`ffmpeg startet nicht: ${f.message}`)));
    p.on('close', (code) => (code === 0 ? ja({ text, aus: Buffer.concat(aus) }) : nein(Object.assign(new Error(letzteZeile(text) || `ffmpeg endete mit ${code}`), { text }))));
  });
  ende.catch(() => {});
  return { p, ende };
}

const letzteZeile = (t) => t.trim().split('\n').filter((z) => /error|invalid|no such|failed|unable|denied/i.test(z)).slice(-2).join(' ').slice(0, 300);

const lauf = (args, wahl) => { const l = starte(args, wahl); l.p.stdin.end(); return l.ende; };

/** Länge, Maße, Bildrate und Tonspur einer Datei. */
async function daten(datei) {
  const t = await lauf(['-i', datei]).then((e) => e.text, (f) => f.text || '');
  const d = /Duration: (\d+):(\d+):(\d+\.\d+)/.exec(t), v = /Video: (\w+).*?, (\d{2,5})x(\d{2,5})/.exec(t);
  if (!v) throw new Error('Diese Datei enthält kein lesbares Video.');
  const r = /, ([\d.]+) fps/.exec(t), dreh = /rotation of (-?[\d.]+) degrees/.exec(t), quer = dreh && Math.abs(Math.round(+dreh[1])) % 180 === 90;
  return {
    dauer: d ? +d[1] * 3600 + +d[2] * 60 + +d[3] : 0, codec: v[1], b: quer ? +v[3] : +v[2], h: quer ? +v[2] : +v[3],
    fps: r ? +r[1] : 30, ton: /Audio: /.test(t)
  };
}

/** Lautheit nach EBU R128: Durchschnitt in LUFS und Spitze in dBTP. */
async function lautheit(datei) {
  const { text } = await lauf(['-i', datei, '-map', '0:a:0', '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-']);
  const teil = text.slice(text.lastIndexOf('Summary:')), i = /I:\s+(-?[\d.]+|-inf) LUFS/.exec(teil), s = /Peak:\s+(-?[\d.]+|-inf) dBFS/.exec(teil);
  const zahl = (m) => (!m || m[1] === '-inf' ? -99 : +m[1]);
  return { mittel: zahl(i), spitze: zahl(s) };
}

/** Einzelbild als JPEG. */
const einzelbild = (datei, t, ziel, breite = 540) => lauf(['-ss', String(Math.max(0, t)), '-i', datei, '-frames:v', '1', '-vf', `scale=${breite}:-2:flags=lanczos`, '-q:v', '3', ziel]);

module.exports = { pfad, starte, halteAn, lauf, daten, lautheit, einzelbild };
