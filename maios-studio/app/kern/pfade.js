// Wo die Teile der App liegen: beim Entwickeln im Repo, in der fertigen App im Ordner app/paket.

const fs = require('node:fs');
const path = require('node:path');

const APP = path.join(__dirname, '..');
const STUDIO = path.join(APP, '..');
const PAKET = path.join(APP, 'paket');
const IST_PAKET = fs.existsSync(PAKET);
const WURZEL = IST_PAKET ? PAKET : path.join(STUDIO, '..');
const STILMENUE = path.join(WURZEL, 'Marketing', 'cgi', 'stilmenue');
const THREE = IST_PAKET ? path.join(PAKET, 'three') : path.join(STUDIO, 'node_modules', 'three');
const STIMME = process.env.MAIOS_STIMME || (IST_PAKET ? path.join(PAKET, 'stimme') : path.join(STUDIO, 'bau', 'lager', 'stimme'));

const TYPEN = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
  '.wasm': 'application/wasm', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.webm': 'video/webm'
};

/** Zerlegt einen Adresspfad; null, wenn er aus dem Ordner herausführen will. */
function teile(pfad) {
  let t;
  try { t = decodeURIComponent(pfad).split('/').filter(Boolean); } catch { return null; }
  return t.some((x) => x === '..' || x === '.' || /[\\\0:]/.test(x)) ? null : t;
}

/** Datei zu einer Adresse der Stilvorlagen. Die Vorlagen sprechen das Repo von der Wurzel aus an. */
function stilDatei(pfad, auftrag) {
  const t = teile(pfad);
  if (!t || !t.length) return null;
  if (t[0] === 'auftrag') return auftrag ? path.join(auftrag, ...t.slice(1)) : null;
  if (t[0] === 'studio') return path.join(APP, 'stile', ...t.slice(1));
  if (t[0] === 'freisteller') return path.join(APP, 'oberflaeche', 'produkte', ...t.slice(1));
  const i = t.indexOf('node_modules');
  if (i >= 0) return t[i + 1] === 'three' ? path.join(THREE, ...t.slice(i + 2)) : null;
  return path.join(WURZEL, ...t);
}

/** Ruft ende(), sobald es den Prozess nicht mehr gibt, der diesen gestartet hat. So bleibt nach einem Absturz nichts im Hintergrund liegen. */
function folgeEltern(ende) {
  const eltern = process.ppid;
  setInterval(() => { try { process.kill(eltern, 0); } catch (f) { if (f.code === 'ESRCH') ende(); } }, 2000).unref();
}

module.exports = { APP, STUDIO, PAKET, IST_PAKET, WURZEL, STILMENUE, THREE, STIMME, TYPEN, teile, stilDatei, folgeEltern };
