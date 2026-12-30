'use strict';

// Vor der ersten Änderung an einer Datei wird ihr alter Stand weggelegt, je
// Auftrag und je Runde (eine Runde = eine Nachricht des Nutzers). Damit lässt
// sich alles zurücknehmen: eine Stelle, eine Datei, eine Runde, der ganze
// Auftrag. Braucht kein Git und fasst keins an.
//
// Hat seitdem jemand anders an der Datei gearbeitet (der neueste Stand von
// GitHub, ein anderes Programm), nähme ein Zurück auf den alten Stand auch
// dessen Arbeit weg. Dann geht es nur noch Stelle für Stelle.

const fs = require('fs');
const pfad = require('path');
const crypto = require('crypto');
const diff = require('./diff');
const { zeilenEnde } = require('./aendern');

const marke = (t) => (t === null ? null : kennung(t));
const kennung = (t) => crypto.createHash('sha256').update(t).digest('hex').slice(0, 24);

class Sicherung {
  constructor(ordner, projekt) {
    this.ordner = ordner; this.projekt = projekt;
    this.verzeichnis = pfad.join(ordner, 'verzeichnis.json');
    // weg: zurückgenommene Dateien, je mit dem Stand davor (war) und danach (ist)
    let v = {}; try { v = JSON.parse(fs.readFileSync(this.verzeichnis, 'utf8')); } catch { /* noch keins da */ }
    this.runden = v.runden || []; this.weg = v.weg || {};
    // nach: So hat dieser Auftrag die Datei zuletzt hingelegt.
    this.nach = v.nach || {}; this.fremd = [];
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
    fs.writeFileSync(this.verzeichnis, JSON.stringify({ projekt: this.projekt.ordner, runden: this.runden, weg: this.weg, nach: this.nach }));
  }

  // vorher === null heißt: die Datei gab es noch nicht.
  merke(rel, vorher, nachher) {
    const r = this.jetzt;
    // weg weiß es gleich nicht mehr. Frühere Antworten sollen aber weiter sagen, dass ihre Änderung zurückgenommen ist.
    for (const x of this.runden) if (x !== r && rel in x.dateien && this._istZurueck(rel, x.id, vorher)) x.weg = [...new Set([...(x.weg || []), rel])];
    if (!(rel in r.dateien)) r.dateien[rel] = this._ablegen(vorher);
    this.nach[rel] = marke(nachher); delete this.weg[rel]; this._sichern();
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

  // Alles, was seit einer Runde anders ist: Datei → Inhalt davor
  davor(abRunde) { return new Map(this.aenderungen(abRunde, false).map((a) => [a.datei, this.vorher(a.datei, abRunde).text])); }

  // Hat seit diesem Auftrag noch jemand anders an der Datei gearbeitet?
  _fremd(rel, jetzt) { return rel in this.nach && marke(jetzt) !== this.nach[rel]; }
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
      aus.push({ datei: rel, art: v === null ? 'neu' : n === null ? 'weg' : 'geaendert', plus: b.plus, minus: b.minus, ...(this._fremd(rel, n) ? { fremd: true } : {}), ...(mitBloecken ? { bloecke: b.bloecke } : {}) });
    }
    return aus.sort((a, b) => a.datei.localeCompare(b.datei, 'de'));
  }

  // Der Stand vor dem Zurücknehmen kommt selbst wieder in die Sicherung,
  // so ist auch das Zurücknehmen nicht endgültig (stelleHer). In fremd steht
  // danach, was liegen blieb, weil inzwischen jemand anders daran war.
  zurueck({ datei = null, runde = null, block = null } = {}) {
    const ziel = datei ? [datei] : this.aenderungen(runde, false).map((a) => a.datei);
    const fertig = []; this.fremd = [];
    for (const rel of ziel) {
      const v = this.vorher(rel, runde);
      if (!v.da) continue;
      const jetzt = this._jetzt(rel);
      let neu = v.text;
      if (block === null && this._fremd(rel, jetzt)) { this.fremd.push(rel); continue; }
      if (block !== null) {
        const t = diff.blockZurueck(v.text || '', jetzt || '', block);
        if (t === null) continue;
        neu = t.replace(/\n/g, zeilenEnde(jetzt || v.text || ''));
      }
      const war = this._ablegen(jetzt), alt = this.weg[rel];
      this._setze(rel, neu, jetzt);
      if (this.nach[rel] === war) this.nach[rel] = marke(neu);
      // Stelle für Stelle zurückgenommen: Es gilt der Stand vor der ersten.
      this.weg[rel] = { war: alt && alt.ist === war ? alt.war : war, ist: this._ablegen(neu) };
      fertig.push(rel);
    }
    if (fertig.length) this._sichern();
    return fertig;
  }
  _setze(rel, neu, jetzt) { if (neu === null) this.projekt.loesche(rel); else if (neu !== jetzt) this.projekt.schreibe(rel, neu); }

  // Welche Änderungen einer Runde sind zurückgenommen?
  zurueckgenommen(runde, dateien) {
    const r = this.runden.find((x) => x.id === runde), alt = (r && r.weg) || [];
    return dateien.filter((rel) => alt.includes(rel) || this._istZurueck(rel, runde, this._jetzt(rel)));
  }
  // Steht die Datei durchs Zurücknehmen wieder so da wie vor dieser Runde oder wie noch früher?
  _istZurueck(rel, runde, text) {
    const w = this.weg[rel], t = marke(text); if (!w || w.ist !== t) return false;
    return this.runden.slice(0, this.runden.findIndex((x) => x.id === runde) + 1).some((x) => x.dateien[rel] === t);
  }
  stelleHer(liste) {
    const dateien = liste.filter((rel) => this.weg[rel] && this.weg[rel].ist === marke(this._jetzt(rel)));
    for (const rel of dateien) { this._setze(rel, this._holen(this.weg[rel].war), this._jetzt(rel)); this.nach[rel] = this.weg[rel].war; delete this.weg[rel]; }
    if (dateien.length) this._sichern();
    return dateien;
  }
}

module.exports = { Sicherung };
