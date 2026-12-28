'use strict';

// Wird jedem Node-Prozess vorgeladen, den die Werkstatt startet (Vorschau,
// Tests, Befehle). Für ihn gibt es dann keine .env: der Shop läuft ohne echte
// Zugangsdaten, also ohne Datenbank, ohne Stripe, ohne Lieferant und ohne
// Mails. Genau so startet ihn auch der Prüflauf auf GitHub.

const fs = require('fs');
const geheim = /(^|[\\/])\.env(\.(?!example$)[^\\/]*)?$/i;

function gesperrt(p) {
  try { return geheim.test(p instanceof URL ? p.pathname : String(p)); } catch { return false; }
}
function fehlt(p) {
  const e = new Error(`ENOENT: no such file or directory, open '${p}'`);
  e.code = 'ENOENT'; e.errno = -2; e.syscall = 'open'; e.path = String(p);
  return e;
}

const { readFileSync, readFile, existsSync, openSync, open, statSync, createReadStream } = fs;
fs.readFileSync = function (p, ...r) { if (gesperrt(p)) throw fehlt(p); return readFileSync.call(this, p, ...r); };
fs.openSync = function (p, ...r) { if (gesperrt(p)) throw fehlt(p); return openSync.call(this, p, ...r); };
fs.existsSync = function (p) { return gesperrt(p) ? false : existsSync.call(this, p); };
fs.statSync = function (p, o) {
  if (gesperrt(p)) { if (o && o.throwIfNoEntry === false) return undefined; throw fehlt(p); }
  return statSync.call(this, p, o);
};
fs.createReadStream = function (p, ...r) { if (gesperrt(p)) throw fehlt(p); return createReadStream.call(this, p, ...r); };
fs.readFile = function (p, ...r) {
  if (gesperrt(p)) { const fertig = r[r.length - 1]; return process.nextTick(fertig, fehlt(p)); }
  return readFile.call(this, p, ...r);
};
fs.open = function (p, ...r) {
  if (gesperrt(p)) { const fertig = r[r.length - 1]; return process.nextTick(fertig, fehlt(p)); }
  return open.call(this, p, ...r);
};
const { readFile: lies, open: oeffne } = fs.promises;
fs.promises.readFile = async function (p, ...r) { if (gesperrt(p)) throw fehlt(p); return lies.call(this, p, ...r); };
fs.promises.open = async function (p, ...r) { if (gesperrt(p)) throw fehlt(p); return oeffne.call(this, p, ...r); };

// process.loadEnvFile (Node 20.12+) liest an fs vorbei.
if (process.loadEnvFile) {
  const lade = process.loadEnvFile;
  process.loadEnvFile = function (p = '.env') { if (gesperrt(p)) throw fehlt(p); return lade.call(process, p); };
}
