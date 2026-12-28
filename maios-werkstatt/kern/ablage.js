'use strict';

// Kleine JSON-Dateien im Datenordner der Werkstatt: Einstellungen, Verbrauch,
// Aufträge. Geschrieben wird erst daneben und dann getauscht, damit ein
// Absturz nie eine halbe Datei hinterlässt.

const fs = require('fs');
const pfad = require('path');

function lese(datei, sonst) {
  try { return JSON.parse(fs.readFileSync(datei, 'utf8')); } catch { return sonst; }
}
function schreibe(datei, wert) {
  fs.mkdirSync(pfad.dirname(datei), { recursive: true });
  const neben = `${datei}.${process.pid}.neu`;
  fs.writeFileSync(neben, JSON.stringify(wert));
  try { fs.renameSync(neben, datei); } catch { fs.writeFileSync(datei, JSON.stringify(wert)); fs.rmSync(neben, { force: true }); }
}

// Sammelt schnelle Folgen von Änderungen und schreibt höchstens alle paar hundert ms.
class Heft {
  constructor(datei, sonst, warteMs = 400) { this.datei = datei; this.warteMs = warteMs; this.wert = lese(datei, null) || sonst; this._uhr = null; }
  geaendert() { if (!this._uhr) { this._uhr = setTimeout(() => this.jetzt(), this.warteMs); if (this._uhr.unref) this._uhr.unref(); } }
  jetzt() { clearTimeout(this._uhr); this._uhr = null; try { schreibe(this.datei, this.wert); } catch (e) { this.fehler = e; } }
}

module.exports = { lese, schreibe, Heft };
