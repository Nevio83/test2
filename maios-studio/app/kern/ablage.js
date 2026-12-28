// Einstellungen und Sammlung (alle fertigen Videos) auf der Festplatte.

const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const neueId = () => Date.now().toString(36) + crypto.randomBytes(3).toString('hex');
const sauber = (t) => String(t || '').replace(/[<>:"/\\|?*\x00-\x1f]/g, '').replace(/\s+/g, ' ').replace(/[. ]+$/, '').trim().slice(0, 80) || 'Clip'; // eslint-disable-line no-control-regex

/** Umbenennen mit Geduld: Der Virenschutz von Windows hält frisch geschriebene Dateien oft noch kurz fest. */
async function verschiebe(von, nach) {
  for (let i = 0; ; i++) {
    try { return await fsp.rename(von, nach); } catch (f) {
      if (f.code === 'EXDEV') { await fsp.copyFile(von, nach); return weg(von); } // anderes Laufwerk
      if (i >= 20 || !['EPERM', 'EACCES', 'EBUSY'].includes(f.code)) throw f;
      await new Promise((ja) => setTimeout(ja, 50 + i * 20));
    }
  }
}

/** Zwischendateien löschen. Was gerade festgehalten wird, räumt raeumeAuf() später weg. */
const weg = (...dateien) => Promise.all(dateien.map((d) => fsp.rm(d, { force: true, recursive: true }).catch(() => {})));

/** Ein Ordner taugt nur, wenn man wirklich hineinschreiben kann: Der Ordnerschutz von Windows lehnt manche ohne Vorwarnung ab. */
async function beschreibbar(ordner) {
  const probe = path.join(ordner, `probe-${process.pid}.tmp`);
  try {
    await fsp.mkdir(ordner, { recursive: true });
    await fsp.writeFile(probe, 'ok');
    await weg(probe);
    return true;
  } catch { return false; }
}

/** JSON-Datei, die nie halb geschrieben zurückbleibt. */
class Datei {
  constructor(pfad, vorgabe) {
    this.pfad = pfad;
    this.kette = Promise.resolve();
    try { this.wert = JSON.parse(fs.readFileSync(pfad, 'utf8')); } catch {
      this.wert = structuredClone(vorgabe);
      // Beschädigte Datei aufheben statt überschreiben
      if (fs.existsSync(pfad)) try { fs.renameSync(pfad, pfad + '.defekt'); } catch { /* dann eben nicht */ }
    }
  }

  sichere() {
    const text = JSON.stringify(this.wert, null, 1);
    this.kette = this.kette.catch(() => {}).then(async () => {
      await fsp.writeFile(this.pfad + '.neu', text);
      await verschiebe(this.pfad + '.neu', this.pfad);
    });
    return this.kette;
  }
}

class Ablage {
  /** daten: Ordner der App; ordner: mögliche Orte für die Videos, der erste beschreibbare gewinnt */
  constructor({ daten, ordner }) {
    this.daten = daten;
    for (const o of ['plakate', 'zwischen']) fs.mkdirSync(path.join(daten, o), { recursive: true });
    this.einstellungen = new Datei(path.join(daten, 'einstellungen.json'), {});
    this.sammlung = new Datei(path.join(daten, 'sammlung.json'), []);
    this.orte = ordner;
  }

  /** Ordner, den der Nutzer sieht: seine eigene Wahl, sonst der zuletzt benutzte. */
  get videos() { const e = this.einstellungen.wert; return e.ordner || e.ausweich || this.orte[0]; }

  /** Ordner, in den gerade wirklich geschrieben werden kann. */
  async ziel() {
    const e = this.einstellungen.wert;
    for (const o of new Set([e.ordner, e.ausweich, ...this.orte])) {
      if (!o || !await beschreibbar(o)) continue;
      if (o !== e.ordner && o !== e.ausweich) await this.schreib({ ausweich: o });
      return o;
    }
    throw Object.assign(new Error('In keinen Ordner darf geschrieben werden.'), { code: 'EACCES' });
  }

  lies() { return this.einstellungen.wert; }

  schreib(teil) { Object.assign(this.einstellungen.wert, teil); return this.einstellungen.sichere(); }

  /** Wartet, bis alles auf der Festplatte steht. */
  ruhe() { return Promise.allSettled([this.einstellungen, this.sammlung].map((d) => d.kette)); }

  /** Freier Dateiname im Ordner des Nutzers. */
  async neuerPfad(name, endung, unter = '') {
    const ordner = path.join(await this.ziel(), unter), n = sauber(name);
    await fsp.mkdir(ordner, { recursive: true });
    for (let i = 1; ; i++) {
      const p = path.join(ordner, `${n}${i > 1 ? ` ${i}` : ''}.${endung}`);
      if (!fs.existsSync(p)) return p;
    }
  }

  zwischen(name) { return path.join(this.daten, 'zwischen', name); }

  async merke(eintrag) {
    const e = { id: neueId(), erstellt: new Date().toISOString(), ...eintrag };
    this.sammlung.wert.unshift(e);
    await this.sammlung.sichere();
    return e;
  }

  finde(id) { return this.sammlung.wert.find((e) => e.id === id); }

  /** Nur was noch da ist; im Explorer Gelöschtes verschwindet auch hier. */
  liste() { return this.sammlung.wert.filter((e) => fs.existsSync(e.datei)); }

  async aendere(id, felder) {
    const e = this.finde(id);
    if (!e) return null;
    Object.assign(e, felder);
    await this.sammlung.sichere();
    return e;
  }

  async vergiss(id) {
    const i = this.sammlung.wert.findIndex((e) => e.id === id);
    if (i < 0) return null;
    const [e] = this.sammlung.wert.splice(i, 1);
    await this.sammlung.sichere();
    if (e.plakat) await weg(path.join(this.daten, 'plakate', e.plakat));
    return e;
  }

  /** Reste abgebrochener Aufträge. Beim Start läuft noch keiner, also kann alles weg. */
  async raeumeAuf() {
    const ordner = path.join(this.daten, 'zwischen');
    await weg(...(await fsp.readdir(ordner)).map((n) => path.join(ordner, n)));
  }
}

module.exports = { Ablage, Datei, beschreibbar, neueId, sauber, verschiebe, weg };
