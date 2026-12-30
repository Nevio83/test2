'use strict';

// Die Werkstatt als Ganzes: hält Einstellungen, Schlüssel, Projekt, Modelle
// und Aufträge zusammen und bietet der Oberfläche eine Liste von Befehlen an.
// Dieselbe Klasse läuft in der App (Electron) und in der VS-Code-Erweiterung;
// was sich unterscheidet, bringt der Gastgeber mit:
//   tresor   – { lies(id), setze(id, wert), weg(id) } für die Schlüssel
//   ansicht  – Bildschirmfoto der Vorschau (nur in der App)
//   oeffne   – Adresse oder Datei nach draußen geben
//   wechsler – in VS Code auf Wunsch die Modelle der laufenden App
//   projekt  – in VS Code der offene Ordner (oder null), sonst gilt der zuletzt benutzte
//   gemeinsam – Datenordner der App. Was dort steht, wissen App und VS Code voneinander
//   projekte – hier entstehen neue Projekte, und hierher zieht um, was in einem geschützten Ordner liegt

const fs = require('fs');
const os = require('os');
const pfad = require('path');
const { EventEmitter } = require('events');
const { Projekt } = require('./projekt');
const { Produkte, euro } = require('./wissen');
const { Sicherung } = require('./sicherung');
const { Wechsler } = require('./wechsler');
const { Auftrag, anweisung, istFrage, id } = require('./agent');
const { Vorschau } = require('./vorschau');
const { pruefungen, SICHTBAR } = require('./nachsehen');
const { Git } = require('./git');
const ort = require('./ort');
const { Heft, lese, schreibe } = require('./ablage');
const { anbieterVon } = require('./katalog');
const { fuehreAus } = require('./werkzeuge');
const { karten, GRUPPEN, vorlage, fehlt } = require('./vorlagen');
const schutz = require('./schutz');
const diff = require('./diff');

const VORGABE = { projekt: null, zuletzt: [], quelle: 'auto', modus: 'machen', farben: 'hell', aus: [], reihenfolge: [], eingerichtet: false, schnittstelle: true, lokalAn: true, vscodeAus: false, cloudAus: false };
const HOECHSTENS = 200; // so viele Aufträge bleiben gespeichert
// Was warten muss, solange der neueste Stand von GitHub in den Ordner kommt oder das Projekt umzieht
const RUHT = ['sende', 'projekt', 'speichereDatei', 'zurueck', 'stelleHer', 'gitSpeichere', 'gitHochladen', 'gitHole', 'umziehen', 'befehl'];
const LAEUFT = 'Es läuft noch etwas. Warte, bis es fertig ist, oder halte es an.';
const gleich = (o) => (process.platform === 'win32' ? o.toLowerCase() : o); // VS Code schreibt „c:“, die App „C:“

class Werkstatt extends EventEmitter {
  constructor({ daten, tresor, lokal = null, wechsler = null, ansicht = null, oeffne = () => {}, version = '', projektVorschlaege = () => [], holer = undefined, projekt = undefined, gemeinsam = daten, projekte = ort.PROJEKTE }) {
    super(); this.setMaxListeners(50);
    Object.assign(this, { daten, tresor, lokal, ansicht, oeffne, version, projektVorschlaege, projekte }); this.umzuege = pfad.join(gemeinsam, 'umzuege.json');
    this.heft = new Heft(pfad.join(daten, 'einstellungen.json'), { ...VORGABE });
    this.e = this.heft.wert = { ...VORGABE, ...this.heft.wert };
    this.verzeichnis = new Heft(pfad.join(daten, 'auftraege.json'), { liste: [] });
    this.gemerkt = new Heft(pfad.join(daten, 'gemerkt.json'), { hooks: {} });
    if (lokal) lokal.melde = () => this._bald('modelle');
    this.eigenerWechsler = !wechsler;
    this.wechsler = wechsler || new Wechsler({ zugang: (i) => this.zugang(i), heft: new Heft(pfad.join(daten, 'verbrauch.json'), {}), lokal, holer });
    this._wechslerAn();
    this.offen = new Map(); // id -> Auftrag
    this.fragen = new Map(); // id -> { ja }
    this._fragen = 0; this._frisch = new Map(); // wie oft Git gefragt wurde, und bei welchem Stand davon eine Datei zuletzt hier geändert wurde
    this.projekt = null; this.produkte = null; this.git = null; this.vorschau = null;
    let p = projekt !== undefined ? projekt : this.e.projekt || projektVorschlaege().find((x) => new Projekt(x).istMaios) || null;
    if (p && projekt === undefined) p = this._neuerOrt(p) || p;
    this.verloren = null; if (p && !fs.existsSync(p)) this.verloren = p; else if (p) this._oeffneProjekt(p);
  }

  melde(e) { this.emit('ereignis', e); }

  _wechslerAn() {
    this.wechsler.einstellung = { aus: this.e.aus, reihenfolge: this.e.reihenfolge, quelle: this.e.quelle };
    if (this.wechsler.on) { this.wechsler.on('stand', () => this._bald('modelle')); this.wechsler.on('lokal', (t) => this.melde({ ...t, art: 'lokal', was: t.art })); }
  }
  // Zusammengefasst melden: bei jedem Textstück die ganze Modellseite neu wäre zu viel.
  _bald(art) { this._warten = this._warten || {}; if (this._warten[art]) return; this._warten[art] = setTimeout(() => { delete this._warten[art]; this.melde({ art }); }, 400); if (this._warten[art].unref) this._warten[art].unref(); }

  // ── Schlüssel ────────────────────────────────────────────────────────
  async zugang(i) {
    const a = anbieterVon(i); if (!a) return null;
    if (a.eingebaut) return this.lokal && this.lokal.verfuegbar() && this.e.lokalAn ? {} : null;
    if (i === 'ollama' || i === 'lmstudio') return {};
    const roh = await this.tresor.lies(i); if (!roh) return null;
    if (typeof roh === 'string') { try { const j = JSON.parse(roh); return j && typeof j === 'object' ? j : { schluessel: roh }; } catch { return { schluessel: roh }; } }
    return roh;
  }

  // ── Projekt ──────────────────────────────────────────────────────────
  _schliesseProjekt() {
    if (this.vorschau) { this.vorschau.beende().catch(() => {}); this.vorschau.removeAllListeners(); }
    if (this._waechter) { try { this._waechter.close(); } catch { /* schon zu */ } this._waechter = null; }
    this.projekt = this.produkte = this.git = this.vorschau = null; this.gesperrt = false;
  }
  // Verschoben, umbenannt oder gelöscht: Dann ist kein Ordner offen, und die Oberfläche fragt, wo er jetzt liegt.
  _istNochDa() {
    const p = this.projekt; if (!p || this._arbeitet() || fs.existsSync(p.ordner)) return;
    this._schliesseProjekt(); this.verloren = p.ordner; this._meldeProjekt();
  }
  _zuletzt(dazu = []) { return [...new Set([...dazu, ...this.e.zuletzt])].filter((o) => fs.existsSync(o)); }
  // Ist keiner offen: der verlorene und was sich zum Öffnen anbietet, zuerst gefundene Kopien des Shops
  _wahl() { return this.projekt ? { verloren: null, vorschlaege: [] } : { verloren: this.verloren, vorschlaege: this._zuletzt(this.projektVorschlaege()) }; }
  _meldeProjekt() { this.melde({ art: 'projekt', projekt: this._projektInfo(), zuletzt: this._zuletzt(), ...this._wahl() }); }
  _oeffneProjekt(ordner) {
    this._schliesseProjekt();
    this.projekt = new Projekt(ordner); this.produkte = new Produkte(this.projekt); this.git = new Git(this.projekt.ordner);
    this.vorschau = new Vorschau({ projekt: this.projekt });
    this.vorschau.on('stand', (s) => this.melde({ art: 'vorschau', stand: s }));
    this.vorschau.on('neu', (d) => this.melde({ art: 'vorschau_neu', dateien: d }));
    this.gesperrt = !ort.darfSchreiben(this.projekt.ordner); this._beobachte();
    this.e.projekt = this.projekt.ordner;
    this.e.zuletzt = [this.projekt.ordner, ...this.e.zuletzt.filter((x) => x !== this.projekt.ordner)].slice(0, 6);
    this.heft.geaendert();
  }

  // Änderungen von außen (VS Code, Claude Code) in der Vorschau zeigen.
  _beobachte() {
    const p = this.projekt, neu = new Set(); let uhr = null;
    try {
      this._waechter = fs.watch(p.ordner, { recursive: process.platform === 'win32' || process.platform === 'darwin' }, (art, name) => {
        if (!name || this._holt || Date.now() < (this._ruheBis || 0)) return; // Was von GitHub kommt, meldet gitHole selbst
        const rel = schutz.norm(name);
        if (/(^|\/)(node_modules|\.git)(\/|$)|\.werkstatt-neu$|~$|\.tmp$/.test(rel) || !/\.(html?|css|js|mjs|json|svg|png|jpe?g|webp)$/i.test(rel)) return;
        neu.add(rel); clearTimeout(uhr);
        uhr = setTimeout(() => { if (this.projekt !== p) return; const l = [...neu]; neu.clear(); p._listeUm = 0; this._bald('git'); if (this.vorschau) this.vorschau.geaendert(l).catch(() => {}); this.melde({ art: 'dateien', dateien: l }); }, 250);
      });
      this._waechter.on('error', () => {});
    } catch { /* Netzlaufwerk: dann eben ohne */ }
  }

  // Was hier in der Werkstatt geändert wurde und noch nicht gespeichert ist. Alles andere, das Git meldet
  // (alte Fotos, Berichte, Arbeit aus anderen Programmen), soll niemand aus Versehen mit speichern.
  _eigene(ordner) {
    const l = this.verzeichnis.wert; l.eigen = l.eigen || {};
    // Beim ersten Mal aus den Aufträgen, die schon da sind
    if (!l.eigen[ordner]) l.eigen[ordner] = [...new Set(l.liste.filter((a) => a.ordner === ordner && a.dateien).flatMap((a) => lese(pfad.join(this.daten, 'sicherungen', a.id, 'verzeichnis.json'), {}).runden || []).flatMap((r) => Object.keys(r.dateien)))];
    return l.eigen[ordner];
  }
  _merkeEigene(ordner, dateien) {
    for (const d of dateien) this._frisch.set(d, this._fragen);
    const e = this._eigene(ordner), neu = dateien.filter((d) => !e.includes(d)); if (!neu.length) return;
    e.push(...neu); e.splice(0, e.length - 5000); this.verzeichnis.geaendert();
  }
  // Auch was ein Befehl ändert, den man hier ausführt, gehört dazu.
  async _mitSpur(projekt, los) {
    const git = new Git(projekt.ordner), offen = () => git.offene().then((l) => l.map((x) => x.datei), () => []), vor = new Set(await offen());
    try { return await los(); } finally { this._merkeEigene(projekt.ordner, (await offen()).filter((d) => !vor.has(d))); }
  }
  async _gitStand() {
    if (!this.git) return { da: false };
    const o = this.projekt.ordner, nr = ++this._fragen, s = await this.git.stand(), e = this._eigene(o); if (!s.da) return s;
    // Gespeichertes und Zurückgenommenes ist erledigt. Was erst seit dieser Frage geändert ist, kennt die Antwort noch nicht.
    const offen = new Set(s.dateien.map((d) => d.datei)), noch = e.filter((d) => offen.has(d) || this._frisch.get(d) >= nr); if (noch.length < e.length) { this.verzeichnis.wert.eigen[o] = noch; this.verzeichnis.geaendert(); }
    return { ...s, dateien: s.dateien.map((d) => (noch.includes(d.datei) ? { ...d, eigen: true } : d)) };
  }

  // gesperrt: Hier lässt sich nichts ändern, frei wäre dieser Ordner. nurGit: Die Werkstatt dürfte, Git nicht.
  // umgezogen: Das Projekt liegt inzwischen dort.
  _projektInfo() {
    const p = this.projekt; return p && { ordner: p.ordner, name: p.name, istMaios: p.istMaios, gesperrt: this.gesperrt ? ort.freierOrt(p.ordner, this.projekte).ordner : null, nurGit: this.gesperrt && ort.darfSchreiben(p.ordner), umgezogen: this._neuerOrt(p.ordner) };
  }
  _neuerOrt(ordner) { const n = lese(this.umzuege, {})[gleich(ordner)]; return n && fs.existsSync(n) ? n : null; }
  // Darf die Werkstatt in diesem Ordner schreiben? Dass Git es nicht darf, zeigt sich erst an seinem Fehler:
  // Windows entscheidet für jedes Programm einzeln.
  _pruefeOrt(gesperrt = Boolean(this.projekt) && !ort.darfSchreiben(this.projekt.ordner)) {
    if (gesperrt !== this.gesperrt) { this.gesperrt = gesperrt; this.melde({ art: 'ort', projekt: this._projektInfo() }); }
  }
  // Das Projekt liegt jetzt woanders. Seine Aufträge gehören mit dorthin, und wer den alten Ordner öffnet, erfährt es.
  _ziehtMit(alt, neu) {
    const l = this.verzeichnis.wert, um = (d) => (d && d.ordner === alt ? Object.assign(d, { ordner: neu }) : null);
    for (const z of l.liste) if (um(z)) { const d = um(lese(this._datei(z.id), null)); if (d) schreibe(this._datei(z.id), d); }
    if (l.eigen && l.eigen[alt]) { l.eigen[neu] = [...new Set([...(l.eigen[neu] || []), ...l.eigen[alt]])]; delete l.eigen[alt]; }
    this.offen.clear(); this.verzeichnis.jetzt(); this.e.zuletzt = this.e.zuletzt.filter((o) => o !== alt); this.heft.geaendert();
    const u = lese(this.umzuege, {}); delete u[gleich(neu)]; schreibe(this.umzuege, { ...u, [gleich(alt)]: neu });
    this.melde({ art: 'auftraege' });
  }
  _arbeitet() { return [...this.offen.values()].some((a) => a.laeuft) || Boolean(this._befehle && this._befehle.size); }

  // ── Aufträge ─────────────────────────────────────────────────────────
  _datei(i) { if (!/^[a-z][0-9a-f]{12}$/.test(i)) throw new Error('Unbekannter Auftrag.'); return pfad.join(this.daten, 'auftraege', `${i}.json`); }
  _umgebung(projekt) {
    return {
      frage: (f, signal) => new Promise((ja) => { this.fragen.set(f.id, { ja, frage: f }); signal.addEventListener('abort', () => this.fragen.delete(f.id), { once: true }); }),
      ansicht: this.ansicht ? async (a) => { const s = await this.vorschau.starte(); if (!s.laeuft || s.art === 'kaputt') return { fehler: s.meldung || 'the preview did not start' }; return this.ansicht({ ...a, adresse: s.adresse }); } : null,
      pruefungen: async (o) => (projekt === this.projekt ? pruefungen({ ...o, projekt, vorschau: this.vorschau, ansicht: this.ansicht }) : []),
      git: this.git, spur: (los) => this._mitSpur(projekt, los),
      schon: (karte, w) => (karte === 'tiktok' ? this.gemerkt.wert.hooks[w.produkt] || [] : []),
      merke: (karte, w, l) => { if (karte !== 'tiktok') return; const h = this.gemerkt.wert.hooks; h[w.produkt] = [...(h[w.produkt] || []), ...l].slice(-40); this.gemerkt.geaendert(); }
    };
  }

  _hole(i) {
    if (this.offen.has(i)) return this.offen.get(i);
    const d = lese(this._datei(i), null); if (!d) throw new Error('Diesen Auftrag gibt es nicht mehr.');
    return this._baue(d);
  }
  _baue(d) {
    const ordner = d.ordner || (this.projekt && this.projekt.ordner);
    const selber = this.projekt && ordner === this.projekt.ordner;
    const projekt = selber ? this.projekt : ordner && fs.existsSync(ordner) ? new Projekt(ordner) : null;
    const a = new Auftrag(d, { projekt, wechsler: this.wechsler, produkte: projekt ? (selber ? this.produkte : new Produkte(projekt)) : null, sicherung: null, umgebung: this._umgebung(projekt) }, (e) => this._vomAuftrag(a, e));
    if (projekt) a.sicherung = new Sicherung(pfad.join(this.daten, 'sicherungen', a.d.id), projekt);
    this.offen.set(a.d.id, a);
    // Nur wenige im Speicher halten, laufende nie wegwerfen.
    for (const [k, v] of this.offen) { if (this.offen.size <= 8) break; if (!v.laeuft && k !== a.d.id) this.offen.delete(k); }
    return a;
  }

  _vomAuftrag(a, e) {
    this.melde({ auftrag: a.d.id, ...e });
    if (e.art === 'datei') { this._merkeEigene(a.projekt.ordner, [e.datei]); this._bald('git'); if (this.projekt && a.projekt === this.projekt) this._zeigt(e.datei); }
    if (e.art === 'runde' || e.art === 'ende') { this._speichere(a); this.melde({ art: 'auftraege' }); }
    if (e.art === 'ende' && e.stand.fehler && e.stand.fehler.art === 'gesperrt' && a.projekt === this.projekt) this._pruefeOrt(true);
  }

  // Die Vorschau zieht nach. Läuft sie noch nicht, startet sie jetzt schon: Bis zur Antwort ist sie da und die Seite lässt sich prüfen.
  _zeigt(datei) {
    const v = this.vorschau;
    if (v.betrifftServer([datei]) || (this.ansicht && SICHTBAR.test(datei))) v.starte().catch(() => {});
    v.geaendert([datei]).catch(() => {});
  }

  _speichere(a) {
    const d = a.d, l = this.verzeichnis.wert, letzte = [...d.ansicht].reverse().find((x) => x.typ === 'antwort');
    let plus = 0, minus = 0, dateien = 0;
    if (a.sicherung && !d.schreiben) for (const x of a.sicherung.aenderungen(null, false)) { plus += x.plus; minus += x.minus; dateien++; }
    if (!d.nr) { l.nr = (l.nr || l.liste.reduce((n, x) => Math.max(n, x.nr || 0), 0)) + 1; d.nr = l.nr; }
    const z = { id: d.id, nr: d.nr, titel: d.titel, geaendert: d.geaendert, erstellt: d.erstellt, ordner: d.ordner, status: a.laeuft ? 'laeuft' : letzte ? letzte.status : 'leer', karte: d.schreiben ? d.schreiben.karte : null, plus, minus, dateien };
    l.liste = [z, ...l.liste.filter((x) => x.id !== d.id)]; this.verzeichnis.geaendert();
    // Große Bilder nur im Speicher: sie sind für das Modell, nicht fürs Archiv.
    const ohne = (n) => ({ ...n, ...(n.bilder ? { bilder: [] } : {}), ...(n.ergebnisse ? { ergebnisse: n.ergebnisse.map((x) => (x.bild ? { ...x, bild: undefined } : x)) } : {}) });
    try { schreibe(this._datei(d.id), { ...d, verlauf: d.verlauf.map(ohne) }); } catch (e) { this.melde({ art: 'meldung', text: `Der Auftrag ließ sich nicht speichern: ${e.message}` }); }
    for (const alt of l.liste.splice(HOECHSTENS)) this._raeume(alt.id);
  }
  _raeume(i) { this.offen.delete(i); try { fs.rmSync(this._datei(i), { force: true }); fs.rmSync(pfad.join(this.daten, 'sicherungen', i), { recursive: true, force: true }); } catch { /* beim nächsten Mal */ } }

  // Je Antwort die Dateien, deren Änderung wieder zurückgenommen ist: { id der Antwort: [Datei, …] }
  _zurueckgenommen(a) {
    const aus = {}; if (!a.sicherung) return aus;
    for (const n of a.d.ansicht) { const l = (n.geaendert || []).length ? a.sicherung.zurueckgenommen(n.runde, n.geaendert.map((x) => x.datei)) : []; if (l.length) aus[n.id] = l; }
    return aus;
  }
  // Dateien haben sich durch einen Klick geändert: Das Modell, die Liste, Git und die Vorschau sollen es wissen.
  _nachher(a, dateien, notiz) {
    if (!dateien.length) return dateien;
    a.d.verlauf.push({ rolle: 'notiz', text: `${notiz}: ${dateien.join(', ')}` });
    this._merkeEigene(a.projekt.ordner, dateien); this._speichere(a); this.melde({ art: 'auftraege' }); this._bald('git'); if (a.projekt === this.projekt) this.vorschau.geaendert(dateien).catch(() => {});
    return dateien;
  }

  // ── Befehle für die Oberfläche ───────────────────────────────────────
  async rufe(name, args = {}) {
    const f = Object.prototype.hasOwnProperty.call(BEFEHLE, name) ? BEFEHLE[name] : null;
    if (!f) throw new Error(`Gibt es nicht: ${name}`);
    if (this._holt && RUHT.includes(name)) throw new Error('Gerade kommt der neueste Stand in den Ordner. Gleich geht es weiter.');
    if (!this._holt) this._istNochDa();
    try { return await f.call(this, args || {}); } catch (e) { if (e.art === 'gesperrt') this._pruefeOrt(true); throw e; }
  }

  async beende() {
    for (const a of this.offen.values()) a.stopp();
    if (this._waechter) try { this._waechter.close(); } catch { /* schon zu */ }
    this.heft.jetzt(); this.verzeichnis.jetzt(); this.gemerkt.jetzt(); if (this.wechsler.heft) this.wechsler.heft.jetzt();
    await Promise.all([this.vorschau ? this.vorschau.beende().catch(() => {}) : null, this.lokal ? this.lokal.beende().catch(() => {}) : null]);
  }
}

const BEFEHLE = {
  // Alles, was die Oberfläche beim Start braucht.
  async stand() {
    return {
      version: this.version, einstellungen: { ...this.e, zuletzt: this._zuletzt() }, projekt: this._projektInfo(), ...this._wahl(), vorschau: this.vorschau ? this.vorschau.stand() : null,
      karten: karten(), gruppen: GRUPPEN, projekte: this.projekte, auftraege: this.verzeichnis.wert.liste, kannAnsehen: Boolean(this.ansicht), kannLokal: Boolean(this.lokal && this.lokal.verfuegbar()), git: await this._gitStand().catch(() => ({ da: false }))
    };
  },
  einstellung({ name, wert }) {
    if (!Object.hasOwn(VORGABE, name) || name === 'projekt' || name === 'zuletzt') throw new Error('Diese Einstellung gibt es nicht.');
    this.e[name] = wert; this.heft.geaendert();
    this.wechsler.einstellung = { aus: this.e.aus, reihenfolge: this.e.reihenfolge, quelle: this.e.quelle };
    this.melde({ art: 'einstellung', name, wert });
  },

  // Projekt
  async projekt({ ordner }) {
    if (!ordner || !fs.existsSync(ordner) || !fs.statSync(ordner).isDirectory()) throw new Error('Diesen Ordner gibt es nicht.');
    if ([...this.offen.values()].some((a) => a.laeuft)) throw new Error('Es läuft noch ein Auftrag. Halte ihn zuerst an.');
    const voll = pfad.resolve(ordner);
    if (voll === pfad.parse(voll).root || voll === os.homedir()) throw new Error('Nimm den Ordner des Projekts, nicht das ganze Laufwerk.');
    if (this.verloren && pfad.basename(this.verloren) === pfad.basename(voll)) this._ziehtMit(this.verloren, voll); this.verloren = null; // derselbe Ordner an einem anderen Platz, seine Aufträge gehören mit dorthin
    this._oeffneProjekt(voll); this._meldeProjekt();
    return this._projektInfo();
  },
  // Einen leeren Ordner für etwas ganz Neues anlegen. Öffnen muss ihn danach, wer fragt: In VS Code macht das VS Code.
  neuesProjekt({ name }) { return { ordner: ort.neuesProjekt(name, this.projekte) }; },
  // Aus einem Ordner, in dem Windows nichts ändern lässt, in einen freien umziehen und dort gleich den neuesten
  // Stand holen, siehe ort.js. → { ordner, neu, pakete, fehler }, geöffnet wird er wie bei neuesProjekt.
  async umziehen() {
    const p = this.projekt; if (!p) throw new Error('Öffne zuerst den Projektordner.');
    if (this._arbeitet()) throw new Error(LAEUFT);
    const { ordner, da } = ort.freierOrt(p.ordner, this.projekte), r = { ordner, neu: 0, pakete: false, fehler: null }, melde = (e) => this.melde({ art: 'git_hole', ...e });
    this._holt = true;
    try {
      if (!da) {
        const s = await this._gitStand().catch(() => ({ dateien: [] })); await ort.zieheUm({ git: this.git, ziel: ordner, offene: (s.dateien || []).filter((d) => d.eigen).map((d) => d.datei), melde });
        // Ohne Internet ist der Ordner trotzdem fertig. Holen geht dort später.
        const dort = new Git(ordner); if (await dort._oben()) await dort.hole(melde).then((h) => { r.neu = h.neu; r.pakete = h.dateien.includes('package-lock.json'); }, (e) => { r.fehler = e.message; });
      }
      this._ziehtMit(p.ordner, ordner);
    } finally { this._holt = false; }
    return r;
  },
  async dateien() { return this.projekt ? this.projekt.liste() : []; },
  datei({ pfad: p }) { const d = this.projekt.leseGanz(p), s = schutz.schwaerze(d.text); return { datei: d.rel, text: s.text, gesperrt: s.gefunden > 0, bereich: schutz.bereich(d.rel, this.projekt.istMaios) }; },
  async speichereDatei({ pfad: p, text, vorher }) {
    const d = this.projekt.leseGanz(p);
    if (vorher != null && d.text.replace(/\r\n/g, '\n') !== vorher.replace(/\r\n/g, '\n')) throw new Error('Die Datei wurde inzwischen woanders geändert. Öffne sie neu.');
    const { zeilenEnde } = require('./aendern'), { neueFehler } = require('./pruefen');
    const neu = text.replace(/\r\n?/g, '\n').replace(/\n/g, zeilenEnde(d.text));
    const fehler = await neueFehler(d.rel, d.text, neu);
    this.projekt.schreibe(d.rel, neu); this._merkeEigene(this.projekt.ordner, [d.rel]); this._bald('git'); this.vorschau.geaendert([d.rel]).catch(() => {});
    return { fehler: fehler || [] };
  },
  async suche({ text }) { return this.projekt.suche({ text, max: 60, jeDatei: 8 }); },
  produkte({ frage = '' } = {}) {
    if (!this.produkte) return [];
    return (frage.trim() ? this.produkte.treffer(frage) : this.produkte.liste).map((p) => ({ id: p.id, name: p.name, preis: euro(p.price), lieferbar: p.inStock !== false, kategorie: p.category, bild: p.image || (p.images && p.images[0]) || null, slug: p.slug }));
  },

  // Aufträge
  auftraege() { return this.verzeichnis.wert.liste; },
  auftrag({ id: i }) { const a = this._hole(i), d = a.d; return { id: d.id, nr: d.nr || null, erstellt: d.erstellt, titel: d.titel, modus: d.modus, quelle: d.quelle, ansicht: d.ansicht, laeuft: a.laeuft, karte: d.schreiben ? d.schreiben.karte : null, ordner: d.ordner, fragen: [...this.fragen.values()].map((f) => f.frage).filter((f) => f.auftrag === i), aenderungen: a.sicherung && !d.schreiben ? a.sicherung.aenderungen(null, false) : [], zurueck: this._zurueckgenommen(a) }; },
  // Startet eine Runde und kommt sofort zurück; der Rest läuft über Ereignisse.
  sende(o) {
    if (o.vorlage) { const v = vorlage(o.vorlage), f = v ? fehlt(v, o.werte || {}) : 'Diese Karte gibt es nicht.'; if (f) throw new Error(f); if ((v.art === 'agent' || v.braucht) && !this.projekt) throw new Error('Öffne zuerst den Projektordner.'); } else if (!String(o.text || '').trim() && !(o.bilder || []).length) throw new Error('Schreib zuerst, was gemacht werden soll.');
    const a = o.auftrag ? this._hole(o.auftrag) : this._baue({ quelle: this.e.quelle, modus: this.e.modus });
    if (a.laeuft) throw new Error('Dieser Auftrag läuft noch.');
    const modus = o.vorlage ? vorlage(o.vorlage).modus : o.modus || (o.auftrag ? a.d.modus : this.e.modus);
    // Lieber gleich sagen, dass hier nichts geändert werden kann, als erst nach Minuten. Fragen gehen überall.
    if (modus === 'machen' && a.projekt && !istFrage(o.text) && !ort.darfSchreiben(a.projekt.ordner)) throw ort.gesperrt(a.projekt.ordner);
    const p = a.runde({ titel: o.titel ? String(o.titel) : '', text: String(o.text || ''), bilder: o.bilder || [], stelle: o.stelle || null, modus, quelle: o.quelle || this.e.quelle, modell: o.modell || null, anhang: o.anhang || [], vorlage: o.vorlage || null, werte: o.werte || null });
    p.catch((e) => { this.melde({ auftrag: a.d.id, art: 'absturz', text: e.message }); });
    return { id: a.d.id };
  },
  stopp({ id: i }) { const a = this.offen.get(i); if (a) a.stopp(); },
  // Beim Tippen: Das Modell auf dem Laptop macht sich bereit, bei einem Nachtrag für diesen Auftrag. Siehe Wechsler.
  async vorbereiten({ modus = this.e.modus, quelle = this.e.quelle, modell = null, nurLaden = false, auftrag = null } = {}) {
    const p = this.projekt; if (!p) return;
    const inhalt = nurLaden ? null : anweisung({ projekt: p, modus, umfang: 'klein', ansehen: false, dateien: await p.liste() });
    Promise.resolve(this.wechsler.waerme(inhalt, { quelle, modell, gespraech: auftrag })).catch(() => {});
  },
  antworte({ frage, ja, immer = false, hinweis = '' }) { const f = this.fragen.get(frage); if (!f) return false; this.fragen.delete(frage); f.ja({ ja: Boolean(ja), immer: Boolean(immer), hinweis: String(hinweis).slice(0, 400) }); return true; },
  umbenennen({ id: i, titel }) { const a = this._hole(i); a.d.titel = String(titel).trim().slice(0, 80) || a.d.titel; this._speichere(a); this.melde({ art: 'auftraege' }); },
  loesche({ id: i }) { const a = this.offen.get(i); if (a && a.laeuft) a.stopp(); this.verzeichnis.wert.liste = this.verzeichnis.wert.liste.filter((x) => x.id !== i); this.verzeichnis.geaendert(); this._raeume(i); Promise.resolve(this.wechsler.vergiss(i)).catch(() => {}); this.melde({ art: 'auftraege' }); },

  // Änderungen ansehen und zurücknehmen
  aenderungen({ id: i, runde = null }) { const a = this._hole(i); return a.sicherung ? a.sicherung.aenderungen(runde, true) : []; },
  // Der Stand vor dem Auftrag, für den Vergleich in VS Code
  vorher({ id: i, datei, runde = null }) { const a = this._hole(i), v = a.sicherung ? a.sicherung.vorher(datei, runde) : null; return { da: Boolean(v && v.da && v.text !== null), text: v && v.text ? schutz.schwaerze(v.text).text : '' }; },
  zurueck({ id: i, datei = null, runde = null, block = null }) {
    const a = this._hole(i); if (a.laeuft) throw new Error('Halte den Auftrag zuerst an.');
    const fertig = a.sicherung.zurueck({ datei, runde, block }), f = a.sicherung.fremd;
    const liegt = f.length ? `${f.join(', ')} ${f.length === 1 ? 'wurde' : 'wurden'} inzwischen auch woanders geändert und ${f.length === 1 ? 'bleibt' : 'bleiben'} so, damit davon nichts verloren geht. Unter „Änderungen“ kannst du dort jede Stelle einzeln zurücknehmen.` : null;
    if (liegt && !fertig.length) throw new Error(liegt);
    if (liegt) this.melde({ art: 'meldung', text: liegt });
    return this._nachher(a, fertig, 'The user took back changes in');
  },
  // Zurückgenommenes wiederherstellen, und zwar bei der letzten Antwort, die etwas geändert hat
  stelleHer({ id: i }) {
    const a = this._hole(i); if (a.laeuft) throw new Error('Halte den Auftrag zuerst an.');
    const n = a.d.ansicht.findLast((x) => (x.geaendert || []).length); return this._nachher(a, a.sicherung.stelleHer((n && this._zurueckgenommen(a)[n.id]) || []), 'The user restored the changes in');
  },

  // Speichern in Git
  git() { return this._gitStand(); },
  // Liegt auf GitHub etwas Neueres? Fragt nur nach, lädt nichts, und das höchstens alle zehn Minuten.
  async gitNeues() {
    const g = this.git; if (!g || this._holt || Date.now() < (g.wiederAb || 0)) return;
    g.wiederAb = Date.now() + 600000; if (!(await g.siehNach())) g.wiederAb = Date.now() + 60000;
    if (g === this.git) this._bald('git');
  },
  // Den neuesten Stand in den Ordner holen, siehe git.js
  async gitHole() {
    if (!this.git) throw new Error('Öffne zuerst den Projektordner.');
    if (this._arbeitet()) throw new Error(LAEUFT);
    this._holt = true; let r;
    try { r = await this.git.hole((e) => this.melde({ art: 'git_hole', ...e })); } finally { this._holt = false; this._ruheBis = Date.now() + 1500; this._bald('git'); }
    if (r.dateien.length) {
      this.projekt.vergiss(); this.vorschau.geaendert(r.dateien).catch(() => {}); this.melde({ art: 'dateien', dateien: r.dateien });
    }
    return { neu: r.neu, dateien: r.dateien.length, pakete: r.dateien.includes('package-lock.json') };
  },
  async gitDiff({ datei }) {
    const d = this.projekt.aufloesen(datei).rel; let alt = null;
    try { alt = await this.git._git(['show', `HEAD:${d}`], { roh: true }); } catch { /* neue Datei */ }
    let neu = null; try { neu = this.projekt.leseGanz(d).text; } catch { /* gelöscht */ }
    return { datei: d, ...diff.bloecke(schutz.schwaerze(alt || '').text, schutz.schwaerze(neu || '').text) };
  },
  async gitVorschlag({ dateien }) {
    const d = await this.git.unterschied(9000, dateien); if (!d) return '';
    let t = '';
    for await (const s of this.wechsler.frage({ system: 'Du schreibst Commit-Nachrichten auf Deutsch. Eine Zeile, höchstens 70 Zeichen, sagt für einen Laien, was jetzt anders ist. Keine Anführungszeichen, kein Punkt am Ende, keine Vorsilben wie „feat:“.', nachrichten: [{ rolle: 'nutzer', text: `Änderungen:\n${d}\n\nSchreibe nur die eine Zeile.` }], werkzeuge: [], denken: 'wenig', maxTokens: 2000 }, { art: 'schnell', quelle: this.e.quelle })) {
      if (s.art === 'text') t += s.text; else if (s.art === 'text_ersetzen') t = s.text; else if (s.art === 'verwerfen' && !s.leise) t = '';
    }
    return t.trim().split('\n')[0].replace(/^["„'`]+|["“'`.]+$/g, '').slice(0, 100);
  },
  async gitSpeichere({ dateien, text }) { const r = await this.git.speichere(dateien, text); this._bald('git'); return r; },
  async gitHochladen() { const r = await this.git.hochladen(); this._bald('git'); return r; },

  // Vorschau
  async vorschauStarte() { if (!this.vorschau) throw new Error('Öffne zuerst den Projektordner.'); return this.vorschau.starte(); },
  async vorschauNeu() { return this.vorschau.neuStarten(); },
  async vorschauEnde() { return this.vorschau.beende(); },

  // Ein Befehl, den der Nutzer selbst eintippt
  async befehl({ text, lauf }) {
    const u = schutz.pruefeBefehl(text, this.projekt.ordner);
    if (u.erlaubt === 'nein') return { code: null, gesperrt: true, ausgabe: u.grund };
    this._befehle = this._befehle || new Map(); const ab = new AbortController(); this._befehle.set(lauf, ab);
    const los = () => fuehreAus(text, this.projekt.ordner, { signal: ab.signal, grenzeMs: 900000, melde: (t) => this.melde({ art: 'befehl_ausgabe', lauf, text: schutz.schwaerze(t).text }) });
    try { const r = await (u.erlaubt === 'ja' ? los() : this._mitSpur(this.projekt, los)); this._bald('git'); return { code: r.code, zeitlimit: r.zeitlimit }; } finally { this._befehle.delete(lauf); }
  },
  befehlStopp({ lauf }) { const a = this._befehle && this._befehle.get(lauf); if (a) a.abort(); },

  // Modelle und Schlüssel
  async modelle({ frisch = false } = {}) { return { anbieter: await this.wechsler.uebersicht({ frisch }), lokal: this.lokal ? this.lokal.uebersicht() : null, freeKey: this._freeKey(), einstellungen: { aus: this.e.aus, reihenfolge: this.e.reihenfolge, lokalAn: this.e.lokalAn } }; },
  async schluessel({ anbieter, schluessel, konto = '', basis = '' }) {
    const a = anbieterVon(anbieter), s = String(schluessel || '').trim();
    if (!a) throw new Error('Diesen Anbieter gibt es nicht.');
    if (!s && !a.freieAdresse) throw new Error('Füg den Schlüssel ein.');
    if (a.muster && s && !a.muster.test(s)) throw new Error(`Das sieht nicht nach einem Schlüssel von ${a.name} aus. Kopier ihn noch einmal ganz.`);
    if (a.konto && !/^[0-9a-f]{32}$/i.test(String(konto).trim())) throw new Error('Die Konto-Nummer fehlt. Sie hat 32 Zeichen und steht auf derselben Seite.');
    if (a.freieAdresse && !/^https?:\/\/\S+$/.test(String(basis).trim())) throw new Error('Die Adresse fehlt, z. B. https://…/v1');
    const vorher = await this.tresor.lies(anbieter);
    await this.tresor.setze(anbieter, JSON.stringify({ schluessel: s, ...(konto ? { konto: String(konto).trim() } : {}), ...(basis ? { basis: String(basis).trim() } : {}) }));
    this.wechsler.schluesselNeu(anbieter);
    const m = await this.wechsler.modelleVon(anbieter, { frisch: true }), l = this.wechsler.listen.get(anbieter);
    if (l && l.fehler) {
      // Einen Schlüssel, der nicht geht, nicht behalten; ohne Netz schon.
      if (l.fehler.art === 'schluessel') { if (vorher) await this.tresor.setze(anbieter, vorher); else await this.tresor.weg(anbieter); this.wechsler.schluesselNeu(anbieter); throw new Error(`${a.name} nimmt diesen Schlüssel nicht an.`); }
      this.melde({ art: 'modelle' }); throw new Error(a.dienst ? `${a.name} antwortet nicht. Läuft das Programm?` : `${a.name} ist gerade nicht erreichbar. Der Schlüssel ist gespeichert.`);
    }
    this.melde({ art: 'modelle' }); return { modelle: m.length };
  },
  async schluesselWeg({ anbieter }) { await this.tresor.weg(anbieter); this.wechsler.schluesselNeu(anbieter); this.melde({ art: 'modelle' }); },
  // FreeLLMAPI legt seinen Schlüssel in eine Datei; übernommen wird er nur auf Knopfdruck.
  async freeKeyUebernehmen() {
    const d = pfad.join(os.homedir(), '.free-claude-key'); let s; try { s = fs.readFileSync(d, 'utf8').trim(); } catch { throw new Error('Die Datei .free-claude-key gibt es nicht.'); }
    return BEFEHLE.schluessel.call(this, { anbieter: 'freellmapi', schluessel: s });
  },
  lokalLade({ id: i }) { this.lokal.lade(i).catch(() => {}); },
  lokalHalt() { this.lokal.halt(); },
  async lokalWeg({ id: i }) { await this.lokal.entferne(i); this.wechsler.listen.delete('laptop'); },
  async lokalEnde() { await this.lokal.beende(); },
  oeffne({ adresse }) { if (/^https:\/\//.test(adresse) || /^http:\/\/(127\.0\.0\.1|localhost)(:|\/)/.test(adresse)) this.oeffne(adresse); }
};
Werkstatt.prototype._freeKey = function () { try { return fs.existsSync(pfad.join(os.homedir(), '.free-claude-key')); } catch { return false; } };

module.exports = { Werkstatt, BEFEHLE, id };
