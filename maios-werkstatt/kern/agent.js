'use strict';

// Ein Auftrag: das Gespräch zwischen Nutzer, Modell und Werkzeugen. Hier steckt,
// was aus einem Sprachmodell einen Helfer macht, auf den man sich verlassen
// kann: Es läuft in Schritten, jeder Schritt ist sichtbar, jede Änderung wird
// geprüft und lässt sich zurücknehmen, und wer behauptet, etwas geändert zu
// haben, ohne es getan zu haben, bekommt den Auftrag noch einmal.

const crypto = require('crypto');
const { Werkzeuge, werkzeugListe } = require('./werkzeuge');
const { systemtext } = require('./wissen');
const { hinweise } = require('./hinweise');
const { schwaerze } = require('./schutz');
const { nenne } = require('./ohne-wirkung');
const { vorlage } = require('./vorlagen');
const { pruefeText, regelnAus, verberge } = require('./fakten');
const { tokenVon } = require('./wechsler');

const id = (v = '') => v + crypto.randomBytes(6).toString('hex');
const GRENZE = { gross: 90000, klein: 11000 };
const SCHRITTE = { gross: 45, klein: 18 };

// Was bei jedem Auftrag gleich am Anfang steht: Anweisung und Werkzeuge.
const anweisung = (o) => ({ system: systemtext(o), werkzeuge: o.projekt ? werkzeugListe({ modus: o.modus, istMaios: o.projekt.istMaios, ansehen: o.ansehen }) : [] });

class Auftrag {
  // daten: gespeicherter Stand oder leer. abhaengig: { projekt, wechsler, produkte, sicherung, umgebung }
  constructor(daten, abhaengig, melde = () => {}) {
    Object.assign(this, abhaengig); this.melde = melde;
    const j = Date.now();
    this.d = { id: id('a'), titel: '', ordner: this.projekt ? this.projekt.ordner : null, erstellt: j, geaendert: j, modus: 'machen', quelle: 'auto', ansicht: [], verlauf: [], ...daten };
    this.ab = null;
  }

  get laeuft() { return Boolean(this.ab); }
  stopp() { if (this.ab) this.ab.abort(); }

  _inhalt(umfang, m) {
    const nachrichten = verdichte(this.d.verlauf, GRENZE[umfang], umfang);
    if (this.d.schreiben) return { system: this.d.schreiben.system, nachrichten, werkzeuge: [] };
    const ansehen = Boolean(this.umgebung && this.umgebung.ansicht && (!m || m.bild));
    return { ...anweisung({ projekt: this.projekt, modus: this.modus, umfang, ansehen, dateien: this._dateien || [] }), nachrichten };
  }

  // Eine Runde: eine Nachricht des Nutzers bis zur fertigen Antwort.
  // o: { text, bilder, stelle, modus, quelle, modell, anhang, vorlage, werte }
  async runde(o) {
    if (this.ab) throw new Error('Es läuft schon ein Auftrag.');
    const d = this.d; o = { ...o };
    if (o.vorlage) await this._ausKarte(o);
    this.ab = new AbortController(); const signal = this.ab.signal;
    this.modus = d.schreiben ? 'fragen' : o.modus || d.modus; d.modus = this.modus; d.quelle = o.quelle || d.quelle;
    const beginn = Date.now(), rundeId = id('r');
    if (!d.titel) d.titel = titelAus(o.titel || o.text);
    d.ansicht.push({ typ: 'nutzer', id: rundeId, text: o.text, bilder: (o.bilder || []).map((b) => ({ mime: b.mime, daten: b.klein || b.daten })), stelle: o.stelle || null, karte: o.karte || null, anhang: (o.anhang || []).map((a) => ({ datei: a.datei, von: a.von, bis: a.bis })), zeit: beginn });
    const antwort = { typ: 'antwort', id: id('n'), runde: rundeId, teile: [], status: 'laeuft', modelle: [], zeit: beginn, anfragen: 0, ein: 0, aus: 0 };
    d.ansicht.push(antwort);
    this.melde({ art: 'runde', auftrag: d.id, titel: d.titel, nutzer: d.ansicht[d.ansicht.length - 2], antwort });
    const sag = (e) => this.melde({ auftrag: d.id, antwort: antwort.id, ...e });
    let geaendert = [];
    try {
      const amProjekt = this.projekt && !d.schreiben;
      if (amProjekt) { this.sicherung.neueRunde(rundeId); this._dateien = await this.projekt.liste(); }
      const werkzeuge = amProjekt ? new Werkzeuge({
        projekt: this.projekt, sicherung: this.sicherung, produkte: this.produkte, umgebung: this._umgebung(sag, signal), signal, modus: this.modus, gezeigt: this._gezeigt || (this._gezeigt = new Map()),
        ohneTests: Boolean(this.projekt.istMaios && this.umgebung && this.umgebung.pruefungen && !/test|prüf|check/i.test(o.text)),
        melde: (m) => { if (m.art === 'datei') { if (!geaendert.includes(m.datei)) geaendert.push(m.datei); sag({ art: 'datei', datei: m.datei }); } else if (m.art === 'ausgabe') sag({ art: 'ausgabe', text: m.text }); }
      }) : null;
      d.verlauf.push({ rolle: 'nutzer', text: await this._auftragstext(o), bilder: o.bilder || [] });
      await this._schleife({ antwort, sag, signal, werkzeuge, o, geaendert, rundeId });
      antwort.status = 'fertig';
    } catch (e) {
      if (e.name === 'AbortError' || signal.aborted) { antwort.status = 'gestoppt'; this._offeneAufrufeSchliessen('The user stopped here.'); } else {
        antwort.status = 'fehler'; antwort.fehler = { art: e.art || 'programm', text: e.art ? e.message : `Unerwarteter Fehler: ${e.message}`, versuche: e.versuche || [] };
        this._offeneAufrufeSchliessen('Interrupted by an error.');
      }
    } finally {
      for (const t of antwort.teile) if (t.typ === 'schritt' && t.status === 'laeuft') t.status = 'gestoppt';
      if (this.projekt && !d.schreiben) {
        const l = this.sicherung.aenderungen(rundeId, true); antwort.geaendert = l.map(({ bloecke: _, ...a }) => a);
        if (l.length) d.verlauf.push({ rolle: 'notiz', text: ebenGeaendert(l) });
      }
      antwort.dauer = Date.now() - beginn; d.geaendert = Date.now(); this.ab = null;
      sag({ art: 'ende', stand: antwort });
    }
    return antwort;
  }

  async _schleife({ antwort, sag, signal, werkzeuge, o, geaendert, rundeId }) {
    const d = this.d, wiederholt = new Map(), nach = { mal: 0, stand: 0, maengel: [] }; let klebt = o.klebt || d.klebt || null, gemahnt = 0, uebersetzt = false, korrigiert = 0, umfang = 'gross';
    const letzterFehler = new Map(); // Datei -> true, solange sie kaputt ist
    let kreis = { ruf: '', mal: 0 }; // derselbe Aufruf, der gerade schon gescheitert ist
    for (let n = 0; ; n++) {
      if (n >= SCHRITTE[umfang]) {
        const t = `Nach ${n} Schritten angehalten, damit nicht das ganze Tageskontingent draufgeht. Schreib „weiter“, wenn es weitergehen soll.`;
        antwort.teile.push({ typ: 'hinweis', text: t }); sag({ art: 'hinweis', text: t }); return;
      }
      let text = '', aufrufe = [], roh = null, denkt = '', wer = null, textTeil = null;
      const verwirf = () => {
        if (textTeil) { antwort.teile.splice(antwort.teile.indexOf(textTeil), 1); sag({ art: 'text_weg', id: textTeil.id }); }
        text = ''; aufrufe = []; roh = null; textTeil = null; denkt = '';
      };
      const strom = this.wechsler.frage({ fuer: (u, m) => this._inhalt(u, m), signal, denken: o.denken || (n === 0 && !d.schreiben ? 'mittel' : 'wenig') }, {
        art: d.schreiben ? 'text' : 'code', quelle: d.quelle, modell: o.modell || null, klebt, bild: this._hatBilder(), vertraulich: o.vertraulich || Boolean(d.schreiben && d.schreiben.vertraulich),
        lang: Boolean(werkzeuge && d.modus === 'machen' && !this.projekt.istMaios), // Etwas Neues heißt ganze Dateien
        ...(d.schreiben || o.vertraulich ? {} : { gespraech: d.id }) // Das darf der Laptop auf der Platte behalten.
      });
      for await (const s of strom) {
        if (s.art === 'angefragt' || s.art === 'warten') sag(s);
        else if (s.art === 'verwerfen') { if (!s.leise) verwirf(); sag({ art: 'wechsel', name: s.name, grund: s.grund }); }
        else if (s.art === 'modell') {
          wer = s; umfang = s.ort === 'laptop' ? 'klein' : 'gross'; if (werkzeuge) werkzeuge.umfang = umfang;
          if (!antwort.modelle.some((m) => m.key === s.key)) antwort.modelle.push({ key: s.key, name: s.name, ort: s.ort, anbieter: s.anbieterName });
          sag(s);
        } else if (s.art === 'denken') { denkt += s.text; sag({ art: 'denken', text: s.text }); }
        else if (s.art === 'text') {
          text += s.text;
          if (!textTeil && text.trim()) { textTeil = { typ: 'text', id: id('t'), text: '', ...(d.schreiben && d.schreiben.geformt ? { entwurf: true } : {}) }; antwort.teile.push(textTeil); }
          if (textTeil) { textTeil.text = text; sag({ art: 'text', id: textTeil.id, stueck: textTeil.neu ? s.text : text, ...(textTeil.entwurf ? { entwurf: true } : {}) }); textTeil.neu = true; }
        } else if (s.art === 'text_ersetzen') { text = s.text; if (textTeil) { if (text) { textTeil.text = text; sag({ art: 'text_neu', id: textTeil.id, text }); } else { antwort.teile.splice(antwort.teile.indexOf(textTeil), 1); sag({ art: 'text_weg', id: textTeil.id }); textTeil = null; } } }
        else if (s.art === 'aufruf') aufrufe.push(s);
        else if (s.art === 'fortschritt' || s.art === 'entsteht') sag(s);
        else if (s.art === 'ende') {
          roh = s.roh || null; antwort.anfragen++; antwort.ein += s.verbrauch.ein; antwort.aus += s.verbrauch.aus; klebt = s.key; d.klebt = s.key;
          if (s.grund === 'laenge' && !aufrufe.length) { const t = 'Die Antwort wurde hier abgeschnitten.'; antwort.teile.push({ typ: 'hinweis', text: t }); sag({ art: 'hinweis', text: t }); }
        }
      }
      if (textTeil) delete textTeil.neu;
      // Ein falscher Aufruf, der ein paar Mal dasteht, wird von kleinen Modellen immer weiter abgeschrieben (30.12.2026: 15 Mal).
      // Darum steht er nur einmal da, mit einem deutlicheren Hinweis, und nach drei Runden im Kreis ist Schluss.
      const ruf = aufrufe.length ? JSON.stringify(aufrufe.map((a) => [a.name, a.args])) : ''; kreis = { ...kreis, ruf, mal: ruf && ruf === kreis.ruf ? kreis.mal + 1 : 0 };
      if (kreis.mal > 2) { verwirf(); kreis = { ruf: '', mal: 0, zu: true }; }
      if (kreis.mal) { const v = d.verlauf; v.pop(); v.pop(); }
      d.verlauf.push({ rolle: 'modell', text: text.trim(), aufrufe: aufrufe.map((a) => ({ id: a.id, name: a.name, args: a.args })), modell: wer && wer.key, ...(roh ? { roh } : {}) });

      if (!aufrufe.length && d.schreiben) {
        const nochmal = this._textFertig(text, textTeil, antwort, sag, korrigiert++);
        if (nochmal) { d.verlauf.push({ rolle: 'nutzer', text: nochmal, intern: true }); continue; }
        return;
      }
      if (!aufrufe.length) {
        let mahnung = gemahnt < 2 ? this._pruefeAbschluss(text, antwort, geaendert, letzterFehler, istFrage(o.text), istAuftrag(o.text)) : null;
        if (!mahnung && !uebersetzt && istEnglisch(text)) { uebersetzt = true; gemahnt--; mahnung = 'Say that again in German, in one to three short sentences. Do not call tools.'; }
        if (mahnung) {
          gemahnt++;
          // Was nicht stimmt, soll auch nicht stehen bleiben.
          if (textTeil) { antwort.teile.splice(antwort.teile.indexOf(textTeil), 1); sag({ art: 'text_weg', id: textTeil.id }); }
          d.verlauf.push({ rolle: 'nutzer', text: mahnung, intern: true }); continue;
        }
        const nochmal = geaendert.length ? await this._siehNach({ nach, werkzeuge, geaendert, stand: werkzeuge.gespeichert, vor: textTeil, antwort, sag, signal, rundeId, stelle: o.stelle, hoechstens: umfang === 'klein' ? 1 : 2 }) : null;
        if (nochmal) {
          if (textTeil) { antwort.teile.splice(antwort.teile.indexOf(textTeil), 1); sag({ art: 'text_weg', id: textTeil.id }); }
          d.verlauf.push({ rolle: 'nutzer', text: nochmal, intern: true }); continue;
        }
        if (this._pruefeAbschluss(text, antwort, geaendert, new Map(), istFrage(o.text)) && behauptet(text)) {
          const t = 'Stimmt nicht: Es wurde keine Datei geändert. Beschreib die Stelle genauer, tippe sie in der Vorschau an oder nimm ein anderes Modell.';
          antwort.teile.push({ typ: 'hinweis', text: t }); sag({ art: 'hinweis', text: t });
        }
        if (!text.trim()) {
          const t = geaendert.length ? `Geändert: ${geaendert.join(', ')}.` : kreis.zu ? 'Das Modell kam nicht weiter, geändert ist nichts. Beschreib die Stelle genauer, tippe sie in der Vorschau an oder nimm ein anderes Modell.' : 'Das Modell hat keine Antwort geschrieben. Stell die Frage noch einmal, etwas genauer.';
          antwort.teile.push({ typ: 'text', id: id('t'), text: t }); sag({ art: 'text', id: antwort.teile[antwort.teile.length - 1].id, stueck: t });
        }
        return;
      }
      if (textTeil) { textTeil.zwischen = true; sag({ art: 'text_zwischen', id: textTeil.id }); }

      const ergebnisse = [];
      for (const a of aufrufe) {
        if (signal.aborted) break;
        const schritt = { typ: 'schritt', id: id('s'), ...werkzeuge.titel(a.name, a.args), status: 'laeuft', zeit: Date.now() };
        if (['edit_file', 'insert_lines', 'write_file'].includes(a.name)) schritt.datei = String(a.args.path || '');
        antwort.teile.push(schritt); sag({ art: 'schritt', schritt: { ...schritt } });
        const kennung = `${a.name}:${JSON.stringify(a.args)}`, mal = (wiederholt.get(kennung) || 0) + 1; wiederholt.set(kennung, mal);
        let r;
        if (a.args && a.args._abgeschnitten) r = { fehler: true, text: 'Error: this call was cut off because it was too long, nothing was saved. Do it in smaller parts: several files (e.g. index.html, style.css, script.js) or several small edits, one call for each.', kurz: 'zu lang, abgeschnitten' };
        else if (a.args && a.args._kaputt) r = { fehler: true, text: 'Error: the arguments were not valid JSON. Call the tool again with valid JSON.', kurz: 'unlesbarer Aufruf' };
        else if (a.args && a.args._zuLang) r = { fehler: true, text: 'Error: old_text is far too long, the call was stopped. Copy only the one or two lines that change, nothing else.', kurz: 'zu viel Text auf einmal' };
        else if (mal > 3) r = { fehler: true, text: 'Error: you already made exactly this call several times. Try something different or finish with an answer.', kurz: 'wiederholt sich' };
        else r = await werkzeuge.ausfuehren(a.name, a.args || {});
        Object.assign(schritt, { status: r.abgelehnt ? 'abgelehnt' : r.fehler ? 'fehler' : r.warnung ? 'warnung' : 'ok', kurz: r.kurz, dauer: Date.now() - schritt.zeit });
        for (const k of ['plus', 'minus', 'datei', 'ausgabe', 'stelle', 'code']) if (r[k] != null) schritt[k] = r[k];
        if (r.bild) schritt.bild = r.bild.klein || null;
        if (r.geaendert) { if (r.warnung) letzterFehler.set(r.datei, r.kurz); else letzterFehler.delete(r.datei); }
        sag({ art: 'schritt', schritt: { ...schritt } });
        ergebnisse.push({ id: a.id, name: a.name, text: schwaerze(r.text).text, ...(r.bild ? { bild: { mime: r.bild.mime, daten: r.bild.daten } } : {}), ...(r.fehler ? { fehler: true } : {}) });
      }
      if (!ergebnisse.length || !ergebnisse.every((e) => e.fehler)) kreis.ruf = '';
      else if (kreis.mal) { const l = ergebnisse[ergebnisse.length - 1]; l.text += `\nYou sent exactly this call ${kreis.mal + 1} times and it fails every time. Do something different now.`; }
      d.verlauf.push({ rolle: 'werkzeug', ergebnisse });
      if (signal.aborted) { const e = new Error('Abgebrochen'); e.name = 'AbortError'; throw e; }
    }
  }

  // Bevor die Antwort gilt, sieht die Werkstatt selbst nach (nachsehen.js). Die Schritte dazu stehen über der Antwort.
  // Gibt einen Text zurück, wenn das Modell noch einmal ran muss.
  async _siehNach({ nach, werkzeuge, geaendert, stand, vor, antwort, sag, signal, rundeId, stelle, hoechstens }) {
    const u = this.umgebung || {}, d = this.d, l = antwort.teile;
    // Hat das Modell seitdem nichts mehr geändert, bleibt es dabei.
    const bleibt = stand === nach.stand || nach.mal >= hoechstens;
    if (stand !== nach.stand) {
      // Blieb in der letzten Runde etwas offen, zählt der Stand davor: Sonst gälte es jetzt als alter Mangel.
      const seit = d.offenSeit || rundeId, alt = this.sicherung.davor(seit); nach.maengel = []; nach.stand = stand;
      for (const p of u.pruefungen && alt.size ? await u.pruefungen({ dateien: [...alt.keys()], alt, stelle }) : []) {
        const s = { typ: 'schritt', id: id('s'), art: 'pruefen', titel: 'Prüfen', ziel: p.ziel, status: 'laeuft', zeit: Date.now() }, i = vor ? l.indexOf(vor) : -1;
        l.splice(i === -1 ? l.length : i, 0, s); sag({ art: 'schritt', schritt: { ...s }, vor: vor && vor.id });
        const r = await p.los(signal).catch(() => null);
        if (signal.aborted) { const e = new Error('Abgebrochen'); e.name = 'AbortError'; throw e; }
        if (!r) { l.splice(l.indexOf(s), 1); sag({ art: 'text_weg', id: s.id }); continue; } // ließ sich nicht prüfen
        Object.assign(s, { status: r.maengel.length ? 'warnung' : 'ok', kurz: r.kurz, dauer: Date.now() - s.zeit }); sag({ art: 'schritt', schritt: { ...s } });
        nach.maengel.push(...r.maengel);
      }
      d.offenSeit = nach.maengel.length ? seit : null;
      for (const x of (await werkzeuge.vermisst(geaendert)).slice(0, 3)) nach.maengel.push({ kurz: `Der Code benutzt noch „${x.name}“, aber die Zeile, die es anlegt, ist weg (${x.datei}, Zeile ${x.zeile})`, text: `${x.datei} line ${x.zeile} still uses "${x.name}", but the line that creates it is gone: ${x.weg} . Put it back in its place.` });
      for (const x of (await werkzeuge.ohneElement(geaendert)).slice(0, 3)) nach.maengel.push({ kurz: `Der Code sucht „${x.id}“, das gibt es auf der Seite nicht (${x.wo.replace(' line ', ', Zeile ')})`, text: `${x.wo} uses the id "${x.id}", but no element on the page has it, so the page stops working there. Add the element with insert_lines, next to the elements it belongs to.` });
      for (const x of (await werkzeuge.codeAlsText(geaendert)).slice(0, 2)) nach.maengel.push({ kurz: `In ${x.datei} steht ab Zeile ${x.von} Programmcode mitten im Text der Seite`, text: `The JavaScript in ${x.datei}, lines ${x.von}-${x.bis}, is outside <script>, visitors see it as text. Move it into the script.` });
      for (const x of (await werkzeuge.verwaist(geaendert)).slice(0, 3)) nach.maengel.push({ kurz: `Der Code sucht noch „${x.id}“, das es auf der Seite nicht mehr gibt`, text: `${x.wo} still uses "${x.id}", but ${x.tag} is no longer in the page, so the page stops working there. Remove that code or put the element back.` });
      for (const x of (await werkzeuge.ohneWirkung(geaendert)).slice(0, 3)) {
        const wer = `${x.was === 'button' ? 'Der' : 'Das'}${x.ging ? '' : ' neue'} ${x.was === 'button' ? 'Knopf' : 'Feld'}${x.text ? ` „${x.text}“` : ''}`;
        nach.maengel.push(x.ging ? { kurz: `${wer} tut nichts mehr`, text: `The ${x.was} ${nenne(x)} worked before your change, now no code uses it. Put its code back.` } : { kurz: `${wer} tut noch nichts`, text: `The new ${x.was} ${nenne(x)} does nothing yet, no code uses it. Add its JavaScript.` });
      }
    }
    if (!nach.maengel.length) return null;
    if (bleibt) { const t = `Beim Nachsehen aufgefallen: ${nach.maengel.map((m) => m.kurz).join('. ')}. Soll das nicht so bleiben, schreib „richte das“.`; l.push({ typ: 'hinweis', text: t }); sag({ art: 'hinweis', text: t }); return null; }
    nach.mal++; const bisher = vor ? vor.text.trim() : ''; // Kleine Modelle berichten sonst nur noch vom Richten.
    return `The app checked your change and found:\n${nach.maengel.map((m) => `- ${m.text}`).join('\n')}\nFix this now with edit_file or insert_lines and change nothing else. Keep old_text to the one or two lines that really change, one call for each place. If one of these is exactly what the user asked for, leave it and say so. ${bisher && bisher.length < 1500 ? `Then send this answer to the user again, word for word, and correct only what is no longer true:\n${bisher}` : 'Then give your short German answer about the whole change again, without mentioning this check.'}`;
  }

  // Eine Auftragskarte ausfüllen: für den Agenten wird daraus ein Auftrag in
  // Worten, für Texte eine eigene Anweisung ohne Werkzeuge.
  async _ausKarte(o) {
    const v = vorlage(o.vorlage), u = this.umgebung || {}, werte = o.werte || {};
    if (!v) throw new Error('Diese Auftragskarte gibt es nicht.');
    const schon = u.schon ? u.schon(v.id, werte) : [];
    const g = await v.baue(werte, { produkte: this.produkte, projekt: this.projekt, git: u.git || null, schon });
    o.text = g.text; o.karte = v.id;
    if (v.art === 'agent') { o.modus = v.modus; o.dazu = g.dazu || null; return; }
    o.auftrag = g.auftrag; o.verborgen = (g.verborgen || []).length;
    this.d.schreiben = { karte: v.id, werte, system: g.system, wissen: g.wissen || '', produkte: (g.produkte || []).map((p) => p.id), pruefung: v.pruefung, vertraulich: Boolean(v.vertraulich), geformt: ['tiktok', 'produkttext', 'newsletter', 'kunde'].includes(v.id) };
    if (!this.d.titel) this.d.titel = titelAus(g.titel || (v.id === 'verbessern' || v.id === 'uebersetzen' ? `${v.titel}: ${werte.text}` : g.text));
  }

  // Aus dem Rohtext das fertige Ergebnis machen und gegen die Produktdaten
  // prüfen. Gibt einen Text zurück, wenn das Modell noch einmal ran muss.
  _textFertig(text, teil, antwort, sag, schonKorrigiert) {
    const s = this.d.schreiben, v = vorlage(s.karte), ctx = { produkte: this.produkte, projekt: this.projekt };
    if (!text.trim()) { const t = 'Das Modell hat nichts geschrieben. Versuch es noch einmal.'; antwort.teile.push({ typ: 'text', id: id('t'), text: t }); sag({ art: 'text', id: antwort.teile[antwort.teile.length - 1].id, stueck: t }); return null; }
    const weg = () => { if (teil) { const i = antwort.teile.indexOf(teil); if (i !== -1) antwort.teile.splice(i, 1); sag({ art: 'text_weg', id: teil.id }); } };
    const schritt = (kurz, status) => { const x = { typ: 'schritt', id: id('s'), art: 'pruefen', titel: 'Prüfen', ziel: s.produkte.length ? 'Zahlen, Preise, verbotene Wörter' : 'verbotene Wörter', status, kurz }; antwort.teile.push(x); sag({ art: 'schritt', schritt: x }); };
    let fertig = null; try { fertig = v.nach(text, s.werte, ctx); } catch { /* unlesbar */ }
    if (!fertig && schonKorrigiert < 1) { weg(); return 'Antworte noch einmal, genau in dem vorgegebenen Aufbau, mit denselben Überschriften in Großbuchstaben und ohne weitere Sätze.'; }
    const ergebnis = fertig || { text };
    const produkte = s.produkte.map((i) => this.produkte && this.produkte.finde(i)).filter(Boolean);
    const funde = s.pruefung === 'frei' ? [] : pruefeText(ergebnis.text, { produkte, regeln: this.projekt ? regelnAus(this.projekt) : undefined, art: s.pruefung, wissen: s.wissen });
    const hart = funde.filter((f) => f.hart);
    if (hart.length && schonKorrigiert < 2) {
      weg(); schritt(`${hart.map((f) => `„${f.stelle}“`).slice(0, 3).join(', ')} wird korrigiert`, 'warnung');
      return `Diese Stellen sind nicht erlaubt:\n${hart.map((f) => `- „${f.stelle}“: ${f.grund}`).join('\n')}\nSchreib alles noch einmal in genau demselben Aufbau, ohne diese Stellen und ohne Ersatz dafür zu erfinden.`;
    }
    if (s.pruefung !== 'frei') schritt(funde.length ? `${funde.length} ${funde.length === 1 ? 'Stelle' : 'Stellen'} bitte ansehen` : 'in Ordnung', funde.length ? 'warnung' : 'ok');
    // Das Ergebnis steht unter der Prüfung, damit die Karte mit ihm endet.
    weg(); const neu = { typ: 'text', id: id('t'), text: ergebnis.text, ergebnis: true };
    antwort.teile.push(neu); sag({ art: 'text_neu', id: neu.id, text: neu.text, ergebnis: true });
    if (funde.length) { const p = { typ: 'pruefung', funde }; antwort.teile.push(p); sag({ art: 'pruefung', funde }); }
    if (ergebnis.merke && this.umgebung && this.umgebung.merke) this.umgebung.merke(s.karte, s.werte, ergebnis.merke);
    return null;
  }

  // Stimmt, was das Modell am Schluss sagt? Kleine Modelle beschreiben eine
  // Änderung gern, statt sie zu machen, oder hören mit einer kaputten Datei auf.
  _pruefeAbschluss(text, antwort, geaendert, kaputt, frage = false, auftrag = false) {
    if (this.modus !== 'machen' || !this.projekt) return null;
    if (kaputt.size) return `Not finished: ${[...kaputt].map(([d, g]) => `${d} (${g})`).join(', ')} still has a syntax error from your change. Read the place and fix it.`;
    const versuche = antwort.teile.filter((t) => t.typ === 'schritt' && ['aendern', 'schreiben'].includes(t.art));
    if (geaendert.length || versuche.some((t) => t.status === 'abgelehnt' || t.kurz === 'steht schon so da')) return null;
    if (gibtZu(text) || (frage && !versuche.length)) return null;
    if (auftrag && !versuche.length && !this.projekt.istMaios && redetNur(text, antwort.teile.some((t) => t.typ === 'schritt'))) return 'So far you only talked about it, nothing is saved. Do it now with your tools: edit_file to change something, write_file for a new file. Look things up with list_files and search instead of asking, and decide open details yourself.';
    if (versuche.length) return 'No file was changed, your edit failed. Read the exact lines with read_file and try once more. If it is not possible, say plainly in German that nothing was changed and why.';
    const codeStattTat = /```/.test(text) && !/\?\s*$/.test(text.trim());
    if (behauptet(text) || codeStattTat) return 'You have not changed any file yet. Make the change now with edit_file or write_file. If nothing needs to change, say so plainly.';
    return null;
  }

  // Nach einem Abbruch darf kein Aufruf ohne Antwort im Verlauf stehen,
  // sonst lehnen die Anbieter das ganze Gespräch ab.
  _offeneAufrufeSchliessen(grund) {
    const v = this.d.verlauf, l = v[v.length - 1];
    if (l && l.rolle === 'modell' && l.aufrufe && l.aufrufe.length) v.push({ rolle: 'werkzeug', ergebnisse: l.aufrufe.map((a) => ({ id: a.id, name: a.name, text: grund, fehler: true })) });
    else if (l && l.rolle === 'werkzeug') {
      const m = v[v.length - 2]; const da = new Set(l.ergebnisse.map((e) => e.id));
      for (const a of (m && m.aufrufe) || []) if (!da.has(a.id)) l.ergebnisse.push({ id: a.id, name: a.name, text: grund, fehler: true });
    }
  }

  _hatBilder() { const v = this.d.verlauf.slice(-7); return v.some((n) => (n.bilder || []).length) || (v.some((n) => (n.ergebnisse || []).some((e) => e.bild)) && 'gern'); }

  async _auftragstext(o) {
    if (o.auftrag) return schwaerze(o.auftrag).text;
    if (this.d.schreiben) {
      const s = this.d.schreiben, t = s.vertraulich ? verberge(o.text).text : o.text;
      return schwaerze(`${t}${s.geformt ? '\n\nSchreib alles noch einmal vollständig, im selben Aufbau wie vorher.' : ''}`).text;
    }
    const t = [schwaerze(o.text).text];
    if (o.dazu) t.push(o.dazu);
    if (o.stelle) {
      const s = o.stelle;
      t.push(`The user points at this element of the running page:\n- Page: ${s.seite}\n- Element: ${s.kurz}${s.text ? `\n- Text: "${s.text}"` : ''}${s.pfad ? `\n- Selector: ${s.pfad}` : ''}${s.html ? `\n- HTML: ${s.html}` : ''}${s.kasten ? `\n- Size now: ${s.kasten.breite} x ${s.kasten.hoehe} px in a window ${s.fenster ? s.fenster.breite : '?'} px wide` : ''}${s.regeln && s.regeln.length ? `\n- CSS rules that apply (file:line, later ones win):\n${s.regeln.map((r) => `  ${this._regelOrt(r)}`).join('\n')}` : ''}`);
    }
    for (const a of o.anhang || []) {
      if (a.text != null) t.push(`Attached ${a.datei}${a.von ? `, lines ${a.von}-${a.bis}` : ''}:\n${schwaerze(a.text).text.slice(0, d(this.d.quelle))}`);
      else t.push(`The user attached the file ${a.datei}.`);
    }
    if (this.projekt) {
      const klein = this.d.quelle === 'laptop';
      const h = await hinweise({ text: o.text, projekt: this.projekt, produkte: this.produkte, umfang: klein ? 'klein' : 'gross', stelle: o.stelle, zeigAlles: !this.d.umriss && !umDich(o.text) }); if (h.alles) this.d.umriss = true;
      if (h.length) t.push(`Hints found by the app (may be incomplete):\n${h.map((x) => `- ${x}`).join('\n')}`);
    }
    return t.join('\n\n');
    function d(q) { return q === 'laptop' ? 5000 : 24000; }
  }

  // Die Vorschau kennt nur Datei und Selektor, das Modell braucht die Zeile.
  _regelOrt(r) {
    let zeile = '';
    try {
      const z = this.projekt.leseGanz(r.datei).text.split(/\r?\n/), such = r.wahl.replace(/\s+/g, '');
      const i = z.findIndex((x) => x.replace(/\s+/g, '').includes(`${such}{`));
      if (i !== -1) return `${r.datei}:${i + 1}  ${z[i].trim().slice(0, 300)}${r.media ? `   (inside ${r.media})` : ''}`;
    } catch { zeile = ''; }
    return `${r.datei}${zeile}  ${r.media ? `${r.media} ` : ''}${r.wahl} { ${r.text} }`;
  }

  // Rückfragen und Vorschaubilder kommen von außen (App oder VS Code).
  _umgebung(sag, signal) {
    const u = this.umgebung || {};
    return {
      frage: u.frage ? (a) => {
        const f = { ...a, id: id('f'), auftrag: this.d.id };
        sag({ art: 'frage', frage: f });
        return new Promise((ja) => {
          const stopp = () => ja({ ja: false });
          signal.addEventListener('abort', stopp, { once: true });
          Promise.resolve(u.frage(f, signal)).then((r) => { signal.removeEventListener('abort', stopp); sag({ art: 'frage_weg', id: f.id, ja: Boolean(r && r.ja) }); ja(r); }, () => ja({ ja: false }));
        });
      } : null,
      ansicht: u.ansicht || null
    };
  }
}

// „Mach es noch größer“ meint die Stelle von eben. Steht sie dabei, ändert auch
// Gemma dort weiter, statt eine zweite Regel danebenzuschreiben (29.12.2026).
function ebenGeaendert(liste) {
  const l = liste.map((a) => { const neu = a.bloecke.flatMap((b) => b.zeilen).filter((z) => z.art === '+' && z.text.trim()); return { ...a, zeilen: a.art === 'geaendert' && neu.length < 5 ? neu : [] }; });
  const satz = (a) => `- ${a.datei}${a.zeilen.length ? `, ${a.zeilen.map((z) => `line ${z.neu}: ${z.text.trim().slice(0, 160)}`).join(' | ')}` : { neu: ' (new file)', weg: ' (deleted)' }[a.art] || ''}`;
  return `Changed just now:\n${l.slice(0, 8).map(satz).join('\n')}${l.some((a) => a.zeilen.length) ? '\nIf the user wants more or less of this, edit these lines again, do not add new ones.' : ''}`;
}

// ── Verlauf kurz halten ──────────────────────────────────────────────────
// Alte Werkzeug-Ergebnisse werden zu einer Zeile, sobald es eng wird. Gekürzt
// wird in großen Schritten und dauerhaft, damit der Anfang des Gesprächs
// gleich bleibt: Anbieter und llama-server müssen ihn dann nicht neu lesen.
function verdichte(verlauf, grenze, umfang) {
  const fertig = () => verlauf.map((n) => {
    if (n.rolle === 'notiz') return { rolle: 'nutzer', text: `(${n.text})` };
    if (n.rolle !== 'werkzeug') return n;
    return { rolle: 'werkzeug', ergebnisse: n.ergebnisse.map((e) => (e.kurz && e.kurz[umfang] ? { ...e, text: e.kurz[umfang], bild: undefined } : e)) };
  });
  // Notizen nur dort, wo der Nutzer als Nächstes spricht: an seine Nachricht angehängt.
  let aus = zusammen(fertig());
  if (tokenVon('', aus) <= grenze) return aus;
  const letzte = verlauf.length - 3;
  for (let i = 0; i < letzte; i++) {
    const n = verlauf[i];
    if (n.rolle !== 'werkzeug') continue;
    for (const e of n.ergebnisse) {
      if ((e.kurz && e.kurz[umfang]) || (!e.bild && (e.text || '').length < 400)) continue;
      const erste = (e.text || '').split('\n')[0].slice(0, 160);
      e.kurz = { ...(e.kurz || {}), [umfang]: `${erste}\n(shortened, call the tool again if you need it)` };
    }
    aus = zusammen(fertig());
    if (tokenVon('', aus) <= grenze * 0.6) return aus;
  }
  // Immer noch zu lang: frühere Runden weglassen, die letzte Nachricht des Nutzers bleibt.
  const starts = aus.map((n, i) => (n.rolle === 'nutzer' && !n.intern ? i : -1)).filter((i) => i >= 0);
  for (const s of starts.slice(1)) {
    const kopf = { rolle: 'nutzer', text: `(Earlier part of this conversation left out. The user had asked: ${aus.slice(0, s).filter((n) => n.rolle === 'nutzer' && !n.intern).map((n) => `"${String(n.text).slice(0, 120)}"`).slice(-3).join(', ')})` };
    const rest = zusammen([kopf, ...aus.slice(s)]);
    if (tokenVon('', rest) <= grenze) return rest;
    aus = s === starts[starts.length - 1] ? rest : aus;
  }
  return aus;
}

// Zwei Nachrichten des Nutzers hintereinander werden eine (manche Anbieter
// lehnen sie sonst ab).
function zusammen(l) {
  const aus = [];
  for (const n of l) {
    const v = aus[aus.length - 1];
    if (n.rolle === 'nutzer' && v && v.rolle === 'nutzer') aus[aus.length - 1] = { ...v, text: `${v.text}\n\n${n.text}`, bilder: [...(v.bilder || []), ...(n.bilder || [])], intern: v.intern && n.intern };
    else aus.push(n);
  }
  return aus;
}

// „Ich habe … geändert“ und „I have added …“, auch wenn es nicht stimmt.
// Der Punkt in „marke.css“ beendet keinen Satz.
// Eine Frage, auch im Modus „Machen“: dann ist eine Antwort ohne Änderung richtig.
const FRAGE = /^(wer|was|wie|wo|woher|wohin|warum|wieso|weshalb|wozu|wann|welche[rsnm]?|gibt es|ist|sind|hat|haben|steht|stimmt|erkl[äa]r|zeig mir|sag mir|nenn)(?![\wäöü])|\?\s*$/i;
const BITTE = /(?<![\wäöü])(kannst|könntest|würdest|magst|mach|änder|setz|ersetz|entfern|füg|bau|schreib|lösch|benenn|reparier|beheb|korrigier|vergrößer|verkleiner|verschieb|tausch|stell)/i;
const istFrage = (t) => FRAGE.test(String(t || '').trim()) && !BITTE.test(t);
const behauptet = (t) => /\b(habe|wurden?)\b(?:[^.?!]|\.(?=\S)){0,160}\b(geändert|angepasst|ersetzt|hinzugefügt|eingefügt|ergänzt|entfernt|erstellt|angelegt|aktualisiert|umgesetzt|korrigiert|eingebaut|erhöht|vergrößert|verkleinert)\b/i.test(t)
  || /\b(ist|sind|steht|stehen|zeigt|heißt|hat|haben) (jetzt|nun)\b/i.test(t)
  || /\b(I|I've|has|have|was|were|is now|are now)\b(?:[^.?!]|\.(?=\S)){0,120}\b(added|changed|updated|replaced|removed|adjusted|inserted|created|modified|fixed|increased|now)\b/i.test(t);
// Ehrliche Antworten, die keine Mahnung brauchen.
const gibtZu = (t) => /\b(nichts geändert|nicht geändert|keine (Datei|Änderung)|(konnte|kann|ließ sich|geht)\b[^.?!]{0,80}\bnicht|nicht möglich|nichts zu ändern|steht (schon|bereits)|ist (schon|bereits)|nothing (was|has been) changed|(could|can) ?not (make|change|find))\b/i.test(t);

// Es soll etwas entstehen oder anders werden. „hallo“ und „was kannst du?“ sind keine Aufträge.
const umDich = (t) => /^\s*((hallo|hi|hey|moin|servus|guten (tag|morgen|abend)|danke|ok(ay)?|super|prima|passt)\b.{0,25}$|(was|wie|wer|wobei|womit|welche\w*)\b.{0,40}\b(kannst|bist|hast|heißt) du\b|kannst du [\wäöüß]+\s*\??\s*$|welche\w* (llm|modell|ki)\b)/i.test(t);
const istAuftrag = (t) => !umDich(t) && (BITTE.test(t) || /(?<![\wäöü])(erstell|programmier|ergänz|erweiter|verbesser|soll|möcht|will(?!kommen)|brauch|hätte|nimm|leg|übersetz|sortier|färb|bitte)/i.test(t));
// Geredet statt getan: „Ich werde jetzt …“, „Ich kann dir dabei helfen“, „Welchen Knopf meinst du?“, ohne hineinzusehen. Nur in
// eigenen Projekten: Im Shop gibt es hundert Knöpfe, dort ist die Frage berechtigt.
const redetNur = (t, gesehen) => t.length < 500 && (/\b(ich (werde|muss)|(werde|muss) ich|lass mich|I('ll| will)|let me)\b/i.test(t) || (!gesehen && (/\?\s*$/.test(t.trim()) || /\b(ich kann|I can|benötige ich|brauche ich)\b/i.test(t))));

// Kleine Modelle rutschen manchmal ins Englische.
function istEnglisch(t) {
  const w = String(t || '').replace(/`[^`]*`|```[\s\S]*?```/g, ' ').toLowerCase().match(/[a-zäöüß]+/g) || [];
  if (w.length < 6) return false;
  const en = w.filter((x) => /^(the|is|are|was|to|of|and|in|that|this|have|has|it|for|with|on|not|you|be|by|from)$/.test(x)).length;
  const de = w.filter((x) => /^(der|die|das|ist|sind|war|zu|von|und|dass|dies|diese|dieser|habe|hat|es|für|mit|auf|nicht|du|wird|aus|den|dem|ein|eine|einen|jetzt|steht)$/.test(x)).length;
  return en > de * 1.5 && en / w.length > 0.12;
}

function titelAus(text) {
  const t = String(text || '').replace(/\s+/g, ' ').replace(/^(bitte|kannst du|könntest du|mach mal|mach)\s+/i, '').trim();
  const satz = (/^.{12,70}?[.!?](?=\s|$)/.exec(t) || [t])[0].replace(/[.!?]$/, '');
  const k = satz.length > 58 ? `${satz.slice(0, 57).replace(/\s+\S*$/, '')} …` : satz;
  return k ? k[0].toUpperCase() + k.slice(1) : 'Ohne Titel';
}

module.exports = { anweisung, Auftrag, verdichte, titelAus, istEnglisch, behauptet, gibtZu, istFrage, istAuftrag, umDich, redetNur, id };
