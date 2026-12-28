// Der Texthelfer: ein Sprachmodell, das auf dem Rechner läuft und die Texte eines Films nach Wunsch neu schreibt. Kostenlos und ohne
// Internet, nur das Modell selbst (4,2 GB) muss einmal geladen werden. Diese Datei holt es, startet kern/schreiber.js und prüft, was kommt.

const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { fork } = require('node:child_process');
const { verschiebe, weg } = require('./ablage.js');
const A = require('../stile/schreibauftrag.js');

/**
 * Gemma 4 E4B von Google, Lizenz Apache 2.0, in der Fassung, die Google eigens für vier Bit nachtrainiert hat, verpackt von Unsloth.
 * Feste Fassung mit Prüfsumme. Die kleinere Schwester E2B (2,8 GB) wäre doppelt so schnell, schreibt aber deutlich schlechteres Deutsch.
 */
const MODELL = {
  datei: 'gemma-4-E4B-it-qat-UD-Q4_K_XL.gguf', groesse: 4215695776, sha: 'df0fd4ee07072c607c29a0a1cb4f98918426cca12f45a2776bdd6ee6d09a4de3',
  url: 'https://huggingface.co/unsloth/gemma-4-E4B-it-qat-GGUF/resolve/8c5a9e4fd5482e2be20fe0bf013b4c262a8f4265/gemma-4-E4B-it-qat-UD-Q4_K_XL.gguf'
};
const RUHE = 4 * 60e3, STILLSTAND = 30e3, LUFT = 5e8;               // so lange bleibt das Modell im Speicher; ab wann ein Download hängt; so viel Platz muss danach noch frei sein
/** Passt das Wissen des Modells nicht mehr zu den Vorbildern, gibt es einen neuen Zwischenstand. */
const VORBILDER = crypto.createHash('sha256').update(JSON.stringify([A.SYSTEM, A.VORSPANN, MODELL.sha, require('../../package.json').dependencies['node-llama-cpp']])).digest('hex').slice(0, 12);

const gb = (n) => `${(n / 1e9).toFixed(1).replace('.', ',')} GB`;
const warte = (ms, signal) => new Promise((ja, nein) => { const u = setTimeout(ja, ms); signal.addEventListener('abort', () => { clearTimeout(u); nein(signal.reason); }, { once: true }); });

class Texthelfer {
  /** ordner: Platz für das Modell; hole: fetch; melde(stand) bei jeder Änderung; modell und starte lassen sich in Tests austauschen */
  constructor({ ordner, hole, melde = () => {}, modell = MODELL, starte }) {
    Object.assign(this, { ordner, netz: hole, melde, modell, starte: starte || ((...a) => this.kind(...a)) });
    this.laden = null; this.geladen = 0; this.fehler = ''; this.schreiber = null; this.nr = 0; this.dran = new Map();
  }

  get ziel() { return path.join(this.ordner, this.modell.datei); }
  get teil() { return `${this.ziel}.teil`; }
  da() { try { return fs.statSync(this.ziel).size === this.modell.groesse; } catch { return false; } }

  /** { art: 'fehlt' | 'laedt' | 'richtet' | 'bereit', geladen, gesamt, sekunden, anteil, fehler } */
  stand() {
    const gesamt = this.modell.groesse, da = this.da();
    if (this.laden) return { art: 'laedt', geladen: this.geladen, gesamt, sekunden: this.sekunden };
    if (!da) { let geladen = 0; try { geladen = fs.statSync(this.teil).size; } catch { /* noch nichts da */ } return { art: 'fehlt', geladen, gesamt, fehler: this.fehler }; }
    return this.schreiber && this.schreiber.anteil !== undefined ? { art: 'richtet', anteil: this.schreiber.anteil, gesamt } : { art: 'bereit', gesamt, fehler: this.fehler };
  }

  /** Modell laden; macht nach Pausen und Aussetzern dort weiter, wo es aufgehört hat. Danach gleich einrichten, damit der erste Wunsch schnell geht. */
  async hole() {
    if (this.laden || this.da()) return;
    const halt = this.laden = new AbortController();
    this.fehler = ''; this.sekunden = undefined;
    try { this.geladen = fs.statSync(this.teil).size; } catch { this.geladen = 0; }
    this.melde(this.stand());
    try {
      await this.lade(halt.signal);
    } catch (f) {
      if (!halt.signal.aborted) { console.error('Texthelfer:', f); this.fehler = f.klartext || 'Der Download ist abgebrochen. Prüf das Internet und mach dann weiter.'; }
      return;
    } finally { this.laden = null; this.melde(this.stand()); }
    this.bereite();
  }

  async lade(signal) {
    const { groesse, sha, url } = this.modell;
    await fsp.mkdir(this.ordner, { recursive: true });
    let summe = crypto.createHash('sha256'), n = 0, versuche = 0, gemeldet = 0;
    if (fs.existsSync(this.teil)) for await (const s of fs.createReadStream(this.teil, { signal })) { summe.update(s); n += s.length; }
    const platz = await fsp.statfs(this.ordner).catch(() => null), frei = platz ? platz.bavail * platz.bsize : Infinity;
    if (frei < groesse - n + LUFT) throw Object.assign(new Error('Platte voll'), { klartext: `Dafür ist zu wenig Platz: Der Texthelfer braucht ${gb(groesse - n + LUFT)}, frei sind ${gb(frei)}.` });
    const datei = await fsp.open(this.teil, 'a'), tempo = [[Date.now(), n]];
    try {
      while (n < groesse) {
        const zu = new AbortController(), stopp = () => zu.abort(signal.reason);
        signal.addEventListener('abort', stopp);
        let uhr = setTimeout(() => zu.abort(new Error('Stillstand')), STILLSTAND);
        try {
          const a = await this.netz(url, { headers: n ? { Range: `bytes=${n}-` } : {}, signal: zu.signal });
          if (!a.ok || !a.body) throw new Error(`HTTP ${a.status}`);
          // Kürzen über den Pfad: Eine zum Anhängen geöffnete Datei darf Windows nicht kürzen
          if (n && a.status !== 206) { await fsp.truncate(this.teil, 0); summe = crypto.createHash('sha256'); n = 0; tempo.length = 0; }
          for await (const s of a.body) {
            clearTimeout(uhr);
            if (n + s.length > groesse) throw Object.assign(new Error('zu groß'), { klartext: 'Die Datei im Internet passt nicht mehr zur App.' });
            await datei.write(s); summe.update(s); n += s.length; versuche = 0;
            uhr = setTimeout(() => zu.abort(new Error('Stillstand')), STILLSTAND);
            const jetzt = Date.now();
            if (jetzt - gemeldet < 250) continue;
            gemeldet = jetzt;
            tempo.push([jetzt, n]);
            while (tempo.length > 80) tempo.shift();                // die letzten 20 Sekunden zählen
            const [t0, n0] = tempo[0];
            this.geladen = n;
            this.sekunden = jetzt - t0 > 3000 && n > n0 ? Math.round((groesse - n) / ((n - n0) / (jetzt - t0)) / 1000) : undefined;
            this.melde(this.stand());
          }
          if (n < groesse) throw new Error('zu früh zu Ende');
        } catch (f) {
          if (signal.aborted || f.klartext || ['ENOSPC', 'EACCES', 'EPERM'].includes(f.code) || ++versuche > 8) throw f;
          console.log(`Texthelfer: ${f.message}, Versuch ${versuche}`);
          await warte(Math.min(30e3, 1000 * 2 ** versuche), signal);
        } finally { clearTimeout(uhr); signal.removeEventListener('abort', stopp); }
      }
    } finally { await datei.close(); }
    if (summe.digest('hex') !== sha) { await weg(this.teil); throw Object.assign(new Error('Prüfsumme'), { klartext: 'Die Datei kam beschädigt an. Bitte noch einmal laden.' }); }
    await verschiebe(this.teil, this.ziel);
  }

  /** Download anhalten; das Geladene bleibt liegen. */
  halt() { if (this.laden) this.laden.abort(new Error('angehalten')); }

  async loesche() {
    this.halt();
    this.schliesse();
    while (this.laden) await new Promise((ja) => setTimeout(ja, 50));
    // Windows gibt die Datei erst frei, wenn der Prozess ganz zu Ende ist
    for (let i = 0; i < 20 && fs.existsSync(this.ordner); i++) { await weg(this.ordner); if (fs.existsSync(this.ordner)) await new Promise((ja) => setTimeout(ja, 150)); }
    this.geladen = 0; this.fehler = '';
    this.melde(this.stand());
  }

  // ---- Schreiben ----

  kind(modell, stand) {
    // Unter Windows rechnet die App selbst, sie ist zugleich ein Node. Unter Linux verträgt sich deren Speicherverwaltung nicht mit den großen Blöcken des Modells.
    return fork(path.join(__dirname, 'schreiber.js'), [modell, stand], { execPath: process.platform === 'win32' ? process.execPath : 'node', execArgv: [], env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, stdio: ['ignore', 'ignore', 'pipe', 'ipc'], windowsHide: true });
  }

  /** Startet den Schreiber, falls er nicht läuft. Liefert ein Versprechen, das eingelöst ist, wenn er Aufträge nimmt. */
  bereite() {
    if (this.schreiber) return this.schreiber.bereit;
    const name = `stand-${VORBILDER}.bin`;
    try { for (const d of fs.readdirSync(this.ordner)) if (/^stand-.*\.bin$/.test(d) && d !== name) fs.rmSync(path.join(this.ordner, d), { force: true }); } catch { /* räumt der nächste Start auf */ }
    const p = this.starte(this.ziel, path.join(this.ordner, name)), s = this.schreiber = { p };
    let letztes = '';
    p.stderr?.on('data', (d) => { letztes = (letztes + d).slice(-2000); });
    s.bereit = new Promise((ja, nein) => {
      p.on('message', (m) => {
        if (m.einrichten !== undefined) { s.anteil = m.einrichten; this.melde(this.stand()); }
        if (m.bereit) { delete s.anteil; this.fehler = ''; ja(); this.melde(this.stand()); this.ruhe(); }
        if (m.nr !== undefined) this.dran.get(m.nr)?.(m);
      });
      const ende = (grund) => {
        if (this.schreiber === s) this.schreiber = null;
        clearTimeout(this.uhr);
        if (grund && !s.gewollt) console.error('Texthelfer:', grund, letztes);
        const f = Object.assign(new Error(`Schreiber beendet: ${grund}`), { klartext: 'Der Texthelfer läuft auf diesem Rechner gerade nicht. Schließ andere große Programme und versuch es noch einmal.', gewollt: s.gewollt });
        for (const melde of [...this.dran.values()]) melde({ ende: f });
        nein(f);
        this.melde(this.stand());
      };
      p.on('error', (f) => ende(f.message));
      p.on('exit', (code, zeichen) => ende(`Code ${code ?? zeichen}`));
    });
    s.bereit.catch(() => {});
    return s.bereit;
  }

  /** Nach ein paar Minuten ohne Auftrag wird der Speicher wieder frei. */
  ruhe() { clearTimeout(this.uhr); this.uhr = setTimeout(() => this.schliesse(), RUHE); this.uhr.unref?.(); }

  schliesse() { clearTimeout(this.uhr); const s = this.schreiber; if (!s) return; s.gewollt = true; if (s.p.connected) s.p.disconnect(); this.schreiber = null; }

  /** Ein Auftrag an das Modell. bei(antwort) nach jedem Stück; liefert die ganze Antwort oder null, wenn ein neuerer Auftrag dazwischenkam. */
  async frag(auftrag, bei = () => {}) {
    const nr = ++this.nr;
    for (const melde of [...this.dran.values()]) melde({ abgeloest: true });
    await this.bereite();
    if (nr !== this.nr) return null;
    clearTimeout(this.uhr);
    let antwort = '';
    try {
      return await new Promise((ja, nein) => {
        this.dran.set(nr, (m) => {
          if (m.stueck) { antwort += m.stueck; bei(antwort); }
          if (m.fertig) ja(antwort);
          if (m.abgeloest) ja(null);
          if (m.fehler || m.ende) nein(m.ende || new Error(m.fehler));
        });
        this.schreiber.p.send({ nr, ...auftrag });
      });
    } finally { this.dran.delete(nr); if (this.schreiber) this.ruhe(); }
  }

  /** Bricht ab, was gerade geschrieben wird. */
  still() { this.nr++; for (const melde of [...this.dran.values()]) melde({ abgeloest: true }); if (this.schreiber && this.schreiber.p.connected) this.schreiber.p.send({}); }

  /**
   * Schreibt Texte eines Films neu.
   * um = { stil, produkte: [aus dem Shop], bild: was der Film zeigt, erzaehlt: [Sätze, die er dazu erzählt], wunsch: 'frech, für Studenten', namen: ['haken', 'lage', …], jetzt: { haken: '…' }, idee: die Geschichte dahinter, wenn sie schon von hier stammt,
   *        nur: 'lage' für einen einzigen Text, nochmal: das wievielte Mal, nicht: [schon Gezeigtes] }
   * bei({ idee, texte, einstiege }) meldet Zwischenstände. Liefert dasselbe am Ende oder null, wenn etwas dazwischenkam.
   */
  async schreib({ stil, produkte, bild = '', erzaehlt = [], wunsch, namen, jetzt = {}, idee = '', nur, nochmal = 0, nicht = [] }, bei = () => {}) {
    const darf = A.schreibbar(stil, nur ? [nur] : namen), ids = produkte.map((p) => p.id), z = Math.floor(Math.random() * 1e6);
    if (!darf.length) return { idee, texte: {}, einstiege: [] };
    // Derselbe Wunsch ein zweites Mal: eine Zutat dazu, sonst kämen fast dieselben Sätze. Ein einzelner Satz soll zum Rest passen und bekommt keine.
    const zutat = !nur && (nochmal || !wunsch) ? A.ZUTATEN[z % A.ZUTATEN.length] : '', ganz = [wunsch, zutat].filter(Boolean).join(', ') || 'anders gesagt';
    const um = { ids, bild, wunsch: ganz, saetze: bild && erzaehlt.length ? erzaehlt : A.geschichte(ids, z, nur ? jetzt : {}) }, frage = A.frage({ ...um, einstieg: jetzt.haken }), pruefe = { produkte, wunsch: ganz };
    const e = { idee: nur ? idee : '', texte: {}, einstiege: [] };
    const auftrag = (zeilen) => ({ frage, anfang: A.anfang(zeilen[0], { ...um, idee: e.idee, jetzt: { ...(nur ? jetzt : {}), ...e.texte } }), form: A.form(zeilen), saat: Math.floor(Math.random() * 2 ** 31) });
    const einmal = async (zeilen, waerme, gib) => { const antwort = await this.frag({ ...auftrag(zeilen), waerme }, gib); return antwort === null ? null : A.lies(antwort); };
    /** Eine einzelne Zeile, bis etwas Neues dabei herauskommt. */
    const zeile = async (name, alt) => {
      for (let i = 0; i < 4; i++) {
        const r = await einmal([A.WIRD[name]], .7 + i * .15);
        if (!r) return null;
        const t = A.ordne(r, [name], pruefe).texte[name];
        if (t && !alt.includes(t)) return t;
      }
      return '';
    };

    if (nur && nur !== 'haken') {
      const t = await zeile(nur, [jetzt[nur], ...nicht]);
      return t === null ? null : { ...e, texte: t ? { [nur]: t } : {} };
    }
    if (!nur) {
      // Zuerst denkt es sich die Geschichte aus, mit mehr Fantasie als später beim Schreiben
      for (let i = 0; i < 3 && !e.idee; i++) {
        const antwort = await this.frag({ ...auftrag(['Idee']), waerme: .8 }, (a) => bei({ ...e, idee: A.pruefeIdee(a) }));
        if (antwort === null) return null;
        e.idee = A.pruefeIdee(antwort);
      }
      bei({ ...e });
    }
    let zuletzt = '';
    const gib = (antwort) => { const o = A.ordne(A.lies(antwort), darf, pruefe), s = JSON.stringify(o); if (s !== zuletzt) { zuletzt = s; bei({ ...e, ...o }); } };
    const r = await einmal(A.noetig(darf), nur ? .9 : .35, gib);
    if (!r) return null;
    Object.assign(e, A.ordne(r, darf, pruefe));
    // Was die Prüfung nicht bestanden hat, bekommt noch eine Gelegenheit
    if (!nur) for (const n of darf) if (n !== 'haken' && !e.texte[n]) {
      const t = await zeile(n, []);
      if (t === null) return null;
      if (t) { e.texte[n] = t; bei({ ...e }); }
    }
    return e;
  }
}

module.exports = { Texthelfer, MODELL };
