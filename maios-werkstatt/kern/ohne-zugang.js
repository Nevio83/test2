'use strict';

// Wird jedem Node-Prozess vorgeladen, den die Werkstatt startet (Vorschau,
// Tests, Befehle). Für ihn gibt es dann keine .env: der Shop läuft ohne echte
// Zugangsdaten, also ohne Datenbank, ohne Stripe, ohne Lieferant und ohne
// Mails. Genau so startet ihn auch der Prüflauf auf GitHub.
//
// Für eine Gegenprobe (nachsehen.js) bekommt ein Prozess außerdem einzelne Dateien
// so zu lesen, wie sie vor einer Änderung waren. Auf der Platte bleibt alles, wie es ist.

const fs = require('fs');
const pfad = require('path');
const { fileURLToPath } = require('url');
const geheim = /(^|[\\/])\.env(\.(?!example$)[^\\/]*)?$/i;

const platz = (p) => { const v = pfad.resolve(p instanceof URL ? fileURLToPath(p) : String(p)); return process.platform === 'win32' ? v.toLowerCase() : v; };
// WERKSTATT_ALT: Datei mit [[Pfad, alter Inhalt oder null: gab es noch nicht], …]
let alt = null; try { alt = new Map(JSON.parse(fs.readFileSync(process.env.WERKSTATT_ALT, 'utf8')).map(([p, t]) => [platz(p), t])); } catch { /* der Normalfall */ }
function war(p) { if (!alt || typeof p === 'number') return undefined; try { return alt.get(platz(p)); } catch { return undefined; } }
function gelesen(t, o) { const b = Buffer.from(t), art = typeof o === 'string' ? o : o && o.encoding; return art ? b.toString(art) : b; }

function gesperrt(p) {
  try { return geheim.test(p instanceof URL ? p.pathname : String(p)) || war(p) === null; } catch { return false; }
}
function fehlt(p) {
  const e = new Error(`ENOENT: no such file or directory, open '${p}'`);
  e.code = 'ENOENT'; e.errno = -2; e.syscall = 'open'; e.path = String(p);
  return e;
}

const { readFileSync, readFile, existsSync, openSync, open, statSync, createReadStream, readdirSync } = fs;
fs.readFileSync = function (p, ...r) {
  if (gesperrt(p)) throw fehlt(p);
  const t = war(p); return t === undefined ? readFileSync.call(this, p, ...r) : gelesen(t, r[0]);
};
fs.openSync = function (p, ...r) { if (gesperrt(p)) throw fehlt(p); return openSync.call(this, p, ...r); };
fs.existsSync = function (p) { return gesperrt(p) ? false : existsSync.call(this, p); };
fs.statSync = function (p, o) {
  if (gesperrt(p)) { if (o && o.throwIfNoEntry === false) return undefined; throw fehlt(p); }
  return statSync.call(this, p, o);
};
fs.createReadStream = function (p, ...r) { if (gesperrt(p)) throw fehlt(p); return createReadStream.call(this, p, ...r); };
fs.readFile = function (p, ...r) {
  const fertig = r[r.length - 1], t = war(p);
  if (gesperrt(p)) return process.nextTick(fertig, fehlt(p));
  return t === undefined ? readFile.call(this, p, ...r) : process.nextTick(fertig, null, gelesen(t, r.length > 1 ? r[0] : null));
};
fs.open = function (p, ...r) {
  if (gesperrt(p)) { const fertig = r[r.length - 1]; return process.nextTick(fertig, fehlt(p)); }
  return open.call(this, p, ...r);
};
if (alt) fs.readdirSync = function (p, ...r) { return readdirSync.call(this, p, ...r).filter((n) => war(pfad.join(String(p), String(n.name || n))) !== null); };
const { readFile: lies, open: oeffne } = fs.promises;
fs.promises.readFile = async function (p, ...r) {
  if (gesperrt(p)) throw fehlt(p);
  const t = war(p); return t === undefined ? lies.call(this, p, ...r) : gelesen(t, r[0]);
};
fs.promises.open = async function (p, ...r) { if (gesperrt(p)) throw fehlt(p); return oeffne.call(this, p, ...r); };

// process.loadEnvFile (Node 20.12+) liest an fs vorbei.
if (process.loadEnvFile) {
  const lade = process.loadEnvFile;
  process.loadEnvFile = function (p = '.env') { if (gesperrt(p)) throw fehlt(p); return lade.call(process, p); };
}
