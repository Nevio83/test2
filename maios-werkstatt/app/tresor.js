'use strict';

// Die Schlüssel der Anbieter. Sie liegen verschlüsselt in schluessel.json;
// den Schlüssel dafür verwahrt Windows für genau diesen Benutzer. Kopiert
// jemand die Datei auf einen anderen Rechner, kann er damit nichts anfangen.

const { lese, schreibe } = require('../kern/ablage');

class Tresor {
  // safe: safeStorage von Electron
  constructor(datei, safe) { Object.assign(this, { datei, safe }); this.offen = new Map(); }

  async lies(id) {
    if (this.offen.has(id)) return this.offen.get(id);
    const k = lese(this.datei, {})[id]; if (!k) return null;
    try {
      const { result, shouldReEncrypt } = await this.safe.decryptStringAsync(Buffer.from(k, 'base64'));
      this.offen.set(id, result);
      if (shouldReEncrypt) await this.setze(id, result).catch(() => {});
      return result;
    } catch { return null; } // anderer Rechner oder anderer Benutzer: dann eben neu einfügen
  }

  async setze(id, wert) {
    if (!(await this.safe.isAsyncEncryptionAvailable())) throw new Error('Windows legt den Schlüssel gerade nicht verschlüsselt ab. Starte die Werkstatt neu und versuch es noch einmal.');
    const k = (await this.safe.encryptStringAsync(wert)).toString('base64');
    schreibe(this.datei, { ...lese(this.datei, {}), [id]: k }); this.offen.set(id, wert);
  }

  async weg(id) { const d = lese(this.datei, {}); delete d[id]; schreibe(this.datei, d); this.offen.delete(id); }
}

module.exports = { Tresor };
