'use strict';

// Vor der ersten Änderung an einer Datei wird ihr alter Stand weggelegt, je
// Auftrag und je Runde (eine Runde = eine Nachricht des Nutzers). Damit lässt
// sich alles zurücknehmen: eine Stelle, eine Datei, eine Runde, der ganze
// Auftrag. Braucht kein Git und fasst keins an.

const fs = require('fs');
const pfad = require('path');
const crypto = require('crypto');
const diff = require('./diff');
const { zeilenEnde } = require('./aendern');

const kennung = (t) => crypto.createHash('sha256').update(t).digest('hex').slice(0, 24);

class Sicherung {
  constructor(ordner, projekt) {
    this.ordner = ordner; this.projekt = projekt;
    this.verzeichnis = pfad.join(ordner, 'verzeichnis.json');
    try { this.runden = JSON.parse(fs.readFileSync(this.verzeichnis, 'utf8')).runden; } catch { this.runden = []; }
  }

  neueRunde(id) { this.runden.push({ id, um: Date.now(), dateien: {} }); return id; }
  get jetzt() { if (!this.runden.length) this.neueRunde('r1'); return this.runden[this.runden.length - 1]; }

  _ablegen(text) {
    if (text === null) return null;
    const k = kennung(text), p = pfad.join(this.ordner, `${k}.txt`);
    fs.mkdirSync(this.ordner, { recursive: true });
    if (!fs.existsSync(p)) fs.writeFileSync(p, text);
    return k;
  }
  _holen(k) { return k === null ? null : fs.readFileSync(pfad.join(this.ordner, `${k}.txt`), 'utf8'); }
  _sichern() {
    fs.mkdirSync(this.ordner, { recursive: true });
    fs.writeFileSync(this.verzeichnis, JSON.stringify({ projekt: this.projekt.ordner, runden: this.runden }));
  }

  // vorher === null heißt: die Datei gab es noch nicht.
  merke(rel, vorher) {
    const r = this.jetzt;
    if (rel in r.dateien) return;
    r.dateien[rel] = this._ablegen(vorher);
    this._sichern();
  }

  // Stand einer Datei vor dem Auftrag (oder vor einer bestimmten Runde).
  vorher(rel, abRunde = null) {
    let an = abRunde === null;
    for (const r of this.runden) {
      if (r.id === abRunde) an = true;
      if (an && rel in r.dateien) return { da: true, text: this._holen(r.dateien[rel]) };
    }
    return { da: false, text: null };
  }

  _jetzt(rel) { try { return this.projekt.leseGanz(rel).text; } catch { return null; } }

  // Was ist gegenüber dem Anfang anders? Leere Unterschiede fallen weg.
  aenderungen(abRunde = null, mitBloecken = true) {
    const namen = new Set(); let an = abRunde === null;
    for (const r of this.runden) { if (r.id === abRunde) an = true; if (an) for (const d of Object.keys(r.dateien)) namen.add(d); }
    const aus = [];
    for (const rel of namen) {
      const v = this.vorher(rel, abRunde).text, n = this._jetzt(rel);
      if (v === n) continue;
      const b = diff.bloecke(v || '', n || '');
      aus.push({ datei: rel, art: v === null ? 'neu' : n === null ? 'weg' : 'geaendert', plus: b.plus, minus: b.minus, ...(mitBloecken ? { bloecke: b.bloecke } : {}) });
    }
    return aus.sort((a, b) => a.datei.localeCompare(b.datei, 'de'));
  }

  // Der Stand vor dem Zurücknehmen kommt selbst wieder in die Sicherung,
  // so ist auch das Zurücknehmen nicht endgültig.
  zurueck({ datei = null, runde = null, block = null } = {}) {
    const ziel = datei ? [datei] : this.aenderungen(runde, false).map((a) => a.datei);
    const fertig = [];
    for (const rel of ziel) {
      const v = this.vorher(rel, runde);
      if (!v.da) continue;
      const jetzt = this._jetzt(rel);
      let neu = v.text;
      if (block !== null) {
        const t = diff.blockZurueck(v.text || '', jetzt || '', block);
        if (t === null) continue;
        neu = t.replace(/\n/g, zeilenEnde(jetzt || v.text || ''));
      }
      if (neu === null) this.projekt.loesche(rel);
      else if (neu !== jetzt) this.projekt.schreibe(rel, neu);
      this._ablegen(jetzt);
      fertig.push(rel);
    }
    return fertig;
  }
}

module.exports = { Sicherung };
