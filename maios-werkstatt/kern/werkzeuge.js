'use strict';

// Die Werkzeuge, die ein Modell benutzen darf. Namen und Beschreibungen sind
// englisch, weil die Gratis-Modelle damit deutlich sicherer umgehen; was der
// Nutzer davon sieht (Titel der Schritte, Rückfragen), ist deutsch.
//
// Jedes Werkzeug gibt { text, kurz } zurück: text liest das Modell, kurz steht
// auf dem Laufzettel. Fehler sind normale Antworten, kein Abbruch.

const { spawn, execFile } = require('child_process');
const schutz = require('./schutz');
const { ersetze, passeEin, amPlatz, art, nummeriert, versetzt, besteStelle, zeilenEnde, nurLf } = require('./aendern');
const { ohneWirkung, verwaist, ohneElement, vermisst, codeAlsText, skriptVon, nenne } = require('./ohne-wirkung');
const { neueFehler } = require('./pruefen');
const diff = require('./diff');

const T = { type: 'string' }, Z = { type: 'integer' }, W = { type: 'boolean' };
const def = (name, description, properties, required = []) => ({ name, description, parameters: { type: 'object', properties, required } });

const LESEN = [
  def('search', 'Search the text of all project files. Returns file, line number and line. Start here when you do not know the file.', {
    query: { ...T, description: 'Text to find, e.g. a button label, function name, CSS class or product name' },
    path: { ...T, description: 'Optional: only this file or folder' },
    regex: { ...W, description: 'true if query is a regular expression' }
  }, ['query']),
  def('read_file', 'Read a text file. Large files come in parts: use start_line and end_line with the line numbers from search.', {
    path: T, start_line: Z, end_line: Z
  }, ['path']),
  def('list_files', 'List the files in a folder.', { path: { ...T, description: 'Folder, empty for the project root' } })
];
const PRODUKTE = def('products', 'Look up products of the shop (name, id, price, availability, page, category) from products.json. Faster than reading the file.', {
  query: { ...T, description: 'Product name, id, category or keyword. Empty lists all products.' }
}, ['query']);
const ANSEHEN = def('look_at_page', 'Take a screenshot of a page in the running preview and look at it. Use it after visual changes.', {
  page: { ...T, description: 'Path of the page, e.g. /index.html or /produkte/kabelloses-ladepad.html' },
  device: { ...T, enum: ['desktop', 'mobile'] },
  selector: { ...T, description: 'Optional CSS selector to scroll to' }
}, ['page']);
const SCHREIBEN = [
  def('edit_file', 'Change a file: replaces old_text by new_text. old_text must be copied exactly from the file and occur only once (include neighbouring lines). It is gone afterwards: repeat in new_text what should stay. Use several calls for several places.', {
    path: T, old_text: T, new_text: T, replace_all: { ...W, description: 'true to replace every occurrence' }
  }, ['path', 'old_text', 'new_text']),
  def('insert_lines', 'Add new lines to a file after a given line, without repeating the old text. Line numbers as shown by read_file, search and the hints.', {
    path: T, after_line: { ...Z, description: '0 inserts at the beginning' }, text: T
  }, ['path', 'after_line', 'text']),
  def('write_file', 'Create a new file, or replace a small file completely. For changes in existing files use edit_file.', {
    path: T, content: T
  }, ['path', 'content'])
];
const BEFEHL = (istMaios) => def('run_command', `Run a command in the project folder, e.g. "npm run lint" or "git diff". Not needed after changes to texts or looks. ${istMaios ? 'Do not run the tests of the shop unless the user asks for them: the app runs the matching ones itself as soon as you answer and tells you if one fails.' : 'After changes to program logic run the one matching test.'} The user may have to allow a command.`, { command: T }, ['command']);

const GRENZEN = {
  gross: { zeilen: 500, zeichen: 26000, treffer: 40, jeDatei: 5, ausgabe: 9000 },
  klein: { zeilen: 130, zeichen: 5200, treffer: 14, jeDatei: 3, ausgabe: 2200 }
};

function werkzeugListe({ modus, istMaios, ansehen }) {
  return [...LESEN, ...(istMaios ? [PRODUKTE] : []), ...(ansehen ? [ANSEHEN] : []), ...(modus === 'machen' ? [...SCHREIBEN, BEFEHL(istMaios)] : [])];
}

const kuerze = (t, n) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);
const einzeiler = (t, n = 80) => kuerze(String(t || '').replace(/\s+/g, ' ').trim(), n);
const mehrzahl = (n, ein, mehr) => `${n} ${n === 1 ? ein : mehr}`;

const ALT = { blatt: 'no page loads this file', seite: 'this product is no longer in products.json' };

class Werkzeuge {
  // umgebung: { frage(anliegen) → {ja, hinweis}, ansicht(seite, geraet, wahl) → {bild, text} }
  // ohneTests: Die passenden Prüfungen laufen nach der Antwort von selbst (nachsehen.js), alle auf einmal braucht niemand.
  constructor({ projekt, sicherung, produkte, umgebung = {}, umfang = 'gross', signal, melde = () => {}, ohneTests = false, modus = 'machen', gezeigt = new Map() }) {
    Object.assign(this, { projekt, sicherung, produkte, umgebung, umfang, signal, melde, ohneTests, modus });
    this.gelesen = new Map(); // rel -> Text beim letzten Lesen
    this.gezeigt = gezeigt; // rel -> [{ von, bis, text }]: welche Zeilen das Modell in welchem Stand gesehen hat, auch in früheren Runden
    this.gewollt = new Set(); // Änderungen, nach denen der Code ein Element vermisst und die das Modell trotzdem noch einmal schickt
    this.vergeblich = 0; // Suchen hintereinander ohne Treffer
    this.eingefuegt = new Set(); // Datei und Zeilen, die insert_lines schon eingefügt hat
    this.freigegeben = new Set(); // Dateien und Befehle, zu denen es in diesem Auftrag schon ein Ja gibt
    this.gespeichert = 0; // so oft wurde schon etwas geändert
  }

  get g() { return GRENZEN[this.umfang] || GRENZEN.gross; }

  // Wie der Schritt auf dem Laufzettel heißt, schon bevor er läuft.
  titel(name, a = {}) {
    const p = schutz.norm(a.path || '');
    switch (name) {
      case 'search': return { art: 'suchen', titel: 'Suchen', ziel: `„${einzeiler(a.query, 60)}“${p && p !== '.' ? ` in ${p}` : ''}` };
      case 'read_file': return { art: 'lesen', titel: 'Lesen', ziel: p + (a.start_line ? `, ab Zeile ${a.start_line}` : '') };
      case 'list_files': return { art: 'liste', titel: 'Auflisten', ziel: p || 'Projektordner' };
      case 'edit_file': return { art: 'aendern', titel: 'Ändern', ziel: p };
      case 'insert_lines': return { art: 'aendern', titel: 'Einfügen', ziel: p + (a.after_line ? `, nach Zeile ${a.after_line}` : '') };
      case 'write_file': return { art: 'schreiben', titel: this.projekt.gibtEs(a.path) ? 'Neu schreiben' : 'Anlegen', ziel: p };
      case 'run_command': return { art: 'befehl', titel: 'Befehl', ziel: einzeiler(a.command, 90) };
      case 'products': return { art: 'produkte', titel: 'Produkte', ziel: a.query ? `„${einzeiler(a.query, 50)}“` : 'alle' };
      case 'look_at_page': return { art: 'ansehen', titel: 'Ansehen', ziel: `${a.page || '/'}${a.device === 'mobile' ? ', Handy' : ''}` };
      default: return { art: 'unbekannt', titel: name, ziel: '' };
    }
  }

  async ausfuehren(name, a = {}) {
    try {
      switch (name) {
        case 'search': return await this.suchen(a);
        case 'read_file': return await this.lesen(a);
        case 'list_files': return await this.auflisten(a);
        case 'products': return this.nachschlagen(a);
        case 'edit_file': return await this.aendern(a);
        case 'insert_lines': return await this.einfuegen(a);
        case 'write_file': return await this.schreiben(a);
        case 'run_command': return await this.befehl(a);
        case 'look_at_page': return await this.ansehen(a);
        default: return { fehler: true, text: `Error: there is no tool "${name}".`, kurz: 'gibt es nicht' };
      }
    } catch (e) {
      // In einem gesperrten Ordner hilft auch kein zweiter Versuch: Der Auftrag endet, und der Nutzer erfährt, warum.
      if (e && (e.name === 'AbortError' || e.art === 'gesperrt')) throw e;
      return { fehler: true, text: `Error: ${e.message}`, kurz: deutsch(e.message) };
    }
  }

  async suchen({ query, path, regex }) {
    const r = await this.projekt.suche({ text: query, pfad: path, regex, max: this.g.treffer, jeDatei: this.g.jeDatei });
    if (!r.gesamt) {
      // Gemma suchte am 30.12.2026 achtzehnmal hintereinander nach etwas, das es erst bauen sollte.
      const n = await this.projekt.aehnlich(query, 5), oft = ++this.vergeblich > 2;
      return { ...(this.vergeblich > 4 ? { fehler: true } : {}), text: `No match for "${query}"${path ? ` in ${path}` : ''}.${oft ? ` That is ${this.vergeblich} searches without a match: it is not there yet. Stop searching${this.modus === 'machen' ? ', read the file where it belongs with read_file and add it' : ' and say so'}.` : n.length ? ` Files with a similar name: ${n.join(', ')}` : ' Try a shorter or different word.'}`, kurz: 'nichts gefunden' };
    }
    this.vergeblich = 0;
    for (const f of r.treffer) try { const { text } = this.projekt.leseGanz(f.datei); for (const x of f.zeilen) this._zeige(f.datei, text, x.zeile, x.zeile); } catch { /* zu groß */ }
    const z = r.treffer.map((d) => `${d.datei}${d.tot ? ` (old, ${ALT[d.tot]})` : ''}${d.gleich ? ` (and ${d.gleich} more files in this folder with the same lines)` : ''}\n`
      + d.zeilen.map((x) => `  ${x.zeile}: ${x.text.trim()}`).join('\n') + (d.weitere ? `\n  … ${d.weitere} more in this file` : ''));
    const rest = r.abgeschnitten ? `\n… and ${r.abgeschnitten} more files. Narrow the search with path.` : '';
    return { text: `${r.gesamt} matches in ${r.dateien} files:\n${z.join('\n')}${rest}`, kurz: `${mehrzahl(r.gesamt, 'Stelle', 'Stellen')} in ${mehrzahl(r.dateien, 'Datei', 'Dateien')}` };
  }

  async lesen({ path, start_line: ab, end_line: bis }) {
    let d;
    try { d = this.projekt.leseGanz(path); } catch (e) {
      if (e.code !== 'ENOENT') throw e;
      const n = await this.projekt.aehnlich(path);
      return { fehler: true, text: `Error: ${path} does not exist.${n.length ? ` Did you mean: ${n.join(', ')}` : ''}`, kurz: 'gibt es nicht' };
    }
    const { text, gefunden } = schutz.schwaerze(d.text);
    const zeilen = text.replace(/\r\n?/g, '\n').split('\n'), g = this.g;
    let von = Math.max(1, Math.floor(ab) || 1), ende = Math.min(zeilen.length, Math.floor(bis) || zeilen.length);
    if (von > zeilen.length) von = Math.max(1, zeilen.length - 20);
    if (ende < von) ende = Math.min(zeilen.length, von + g.zeilen);
    let letzte = Math.min(ende, von + g.zeilen - 1), n = 0;
    const aus = [];
    for (let i = von - 1; i < letzte; i++) {
      const z = kuerze(zeilen[i], 1500);
      if (n + z.length > g.zeichen && aus.length) { letzte = i; break; }
      n += z.length + 1; aus.push(z);
    }
    this.gelesen.set(d.rel, d.text); this._zeige(d.rel, d.text, von, letzte);
    const tot = (await this.projekt.totes()).get(d.rel);
    const mehr = letzte < ende || (!bis && letzte < zeilen.length);
    return {
      text: `${d.rel}, lines ${von}-${letzte} of ${zeilen.length}${mehr ? ` (more: read_file with start_line ${letzte + 1})` : ''}${gefunden ? '. Credentials were removed from this text.' : ''}${tot ? `. OLD FILE: ${ALT[tot]}, changes here have no effect.${tot === 'blatt' ? ' Look for the rule in another stylesheet.' : ''}` : ''}\n\n${this.modus === 'machen' ? nummeriert(aus, von) : aus.join('\n')}`,
      kurz: von === 1 && letzte === zeilen.length ? mehrzahl(zeilen.length, 'Zeile', 'Zeilen') : `Zeile ${von} bis ${letzte} von ${zeilen.length}`,
      stelle: { datei: d.rel, zeile: von }
    };
  }

  async auflisten({ path }) {
    const wo = path && !/^[./\\]*$/.test(path) ? this.projekt.aufloesen(path).rel : '';
    const alle = (await this.projekt.liste()).filter((p) => !wo || p.startsWith(`${wo}/`));
    if (!alle.length && !wo) return { text: 'The project folder is empty. Create the files you need with write_file.', kurz: 'noch leer' };
    if (!alle.length) {
      const n = await this.projekt.aehnlich(path);
      return { fehler: true, text: `Error: no folder "${path}".${n.length ? ` Similar: ${n.join(', ')}` : ''}`, kurz: 'gibt es nicht' };
    }
    const hier = [], ordner = new Map();
    for (const p of alle) {
      const r = wo ? p.slice(wo.length + 1) : p, i = r.indexOf('/');
      if (i === -1) hier.push(r); else ordner.set(r.slice(0, i), (ordner.get(r.slice(0, i)) || 0) + 1);
    }
    const max = this.umfang === 'klein' ? 90 : 260;
    return {
      text: `${wo || 'Project root'}:\n${[...ordner].map(([o, n]) => `${o}/ (${n} files)`).join('\n')}\n${hier.slice(0, max).join('\n')}${hier.length > max ? `\n… ${hier.length - max} more` : ''}`,
      kurz: `${mehrzahl(hier.length, 'Datei', 'Dateien')}${ordner.size ? `, ${mehrzahl(ordner.size, 'Ordner', 'Ordner')}` : ''}`
    };
  }

  nachschlagen({ query }) {
    const r = this.produkte.suche(query, this.umfang === 'klein' ? 8 : 25);
    if (!r.liste.length) return { text: `No product matches "${query}". The shop has ${r.gesamt} products.`, kurz: 'nichts gefunden' };
    return { text: r.text, kurz: mehrzahl(r.treffer, 'Produkt', 'Produkte') };
  }

  // Ja holen, wenn die Änderung einen heiklen Bereich trifft.
  async darfDatei(rel, vorher, nachher) {
    const b = schutz.betroffen(rel, vorher, nachher, this.projekt.istMaios);
    if (!b || this.freigegeben.has(`datei:${rel}`)) return { ja: true };
    if (!this.umgebung.frage) return { ja: false };
    const a = await this.umgebung.frage({ art: 'datei', datei: rel, bereich: b.name, vorher: vorher || '', nachher });
    if (a && a.ja && a.immer) this.freigegeben.add(`datei:${rel}`);
    return a || { ja: false };
  }

  async speichern(rel, vorher, nachher) {
    const frei = await this.darfDatei(rel, vorher, nachher);
    if (!frei.ja) {
      return {
        fehler: true, abgelehnt: true, kurz: 'nicht erlaubt',
        text: `The user did not allow this change to ${rel}.${frei.hinweis ? ` They said: "${frei.hinweis}"` : ''} Do not try it again in another way. Continue without it or explain what would be needed.`
      };
    }
    // Zwischen Rückfrage und Schreiben kann jemand gespeichert haben.
    if (vorher !== null && this.projekt.leseGanz(rel).text !== vorher) {
      return { fehler: true, text: `Error: ${rel} was changed by someone else in the meantime. Read it again.`, kurz: 'inzwischen geändert' };
    }
    this.sicherung.merke(rel, vorher, nachher);
    this.projekt.schreibe(rel, nachher);
    if (vorher !== null) this._zeige(rel, vorher);
    this.gelesen.set(rel, nachher); this.gespeichert++;
    // Gemessen am Stand vor dem Auftrag, sonst gälte ein eben selbst gemachter
    // Fehler beim nächsten Schritt schon als alter.
    const davor = this.sicherung.vorher(rel).text, fehler = await neueFehler(rel, davor, nachher), tote = await ohneWirkung(this.projekt, rel, davor, nachher, this._davor()).catch(() => []), tot = tote.filter((x) => !x.ging), stumm = tote.filter((x) => x.ging), wo = tot.length ? skriptVon(this.projekt, rel, nachher) : null, weg = verwaist(this.projekt, rel, davor, nachher), lesbar = codeAlsText(rel, davor, nachher), fehlt = await vermisst(this.projekt, rel, davor, nachher).catch(() => []), leer = await ohneElement(this.projekt, rel, davor, nachher).catch(() => []);
    const zahl = diff.zaehle(diff.vergleiche(vorher || '', nachher));
    const geprueft = fehler === null ? '' : fehler.length
      ? ` WARNING, the file is now broken:\n${fehler.slice(0, 5).map((f) => `  line ${f.zeile}: ${f.text}`).join('\n')}${this._entfernt(vorher, nachher)}\nFix this now.`
      : ' Syntax check: ok.';
    this.melde({ art: 'datei', datei: rel, vorher, nachher });
    return {
      // Kleine Modelle hören sonst nach getaner Arbeit nicht auf.
      text: `Saved ${rel} (+${zahl.plus} -${zahl.minus} lines).${geprueft}${fehler && fehler.length ? '' : fehlt.length ? ` WARNING: ${fehlt.slice(0, 3).map((x) => `line ${x.zeile} still uses "${x.name}", but the line that creates it is gone: ${x.weg}`).join('; ')} . Put it back.` : lesbar ? ` WARNING: the JavaScript in ${lesbar.von === lesbar.bis ? `line ${lesbar.von}` : `lines ${lesbar.von}-${lesbar.bis}`} is outside <script>, visitors see it as text. Move it into ${wo || skriptVon(this.projekt, rel, nachher) || 'a <script> before </body>'}.` : weg.length ? ` WARNING: ${weg.slice(0, 3).map((x) => `${x.wo} still uses "${x.id}", which is no longer in the page`).join('; ')}. The page stops working there. Remove that code or put the element back.` : leer.length ? ` Not finished: ${leer.slice(0, 3).map((x) => `${x.wo} uses the id "${x.id}", but no element has it`).join('; ')}. The page stops working there. Add the element now with insert_lines, next to the elements it belongs to.` : stumm.length ? ` WARNING: ${stumm.slice(0, 3).map(nenne).join(', ')} worked before and ${stumm.length > 1 ? 'do' : 'does'} nothing now, your change removed the code for it. Put that code back, unless the user wanted it gone.` : tot.length ? ` Not finished: ${tot.slice(0, 3).map(nenne).join(', ')} ${tot.length > 1 ? 'do' : 'does'} nothing yet, no code uses ${tot.length > 1 ? 'them' : `it${tot[0].name ? ` (${tot[0].name})` : ''}`}. ${wo ? `The code of this page is in ${wo}: read it, then add the JavaScript there, with the functions and data it already has.` : 'Add the JavaScript for it now.'}` : this.umfang === 'klein' ? ' If this is what the user asked for, stop now and answer in German.' : ''}`,
      kurz: fehler && fehler.length ? `Fehler in Zeile ${fehler[0].zeile}` : fehler ? 'geprüft, in Ordnung' : 'gespeichert',
      warnung: Boolean(fehler && fehler.length), plus: zahl.plus, minus: zahl.minus, datei: rel, geaendert: true
    };
  }

  // Ein kleines Modell findet sich in einer Datei, die es gerade zerbrochen hat, nicht mehr zurecht: Gemma schickte denselben Aufruf noch
  // zweimal und meldete „korrigiert“ (30.12.2026, drei Minuten). Darum bleibt die Datei heil, und es versucht es mit weniger noch einmal.
  async _heil(rel, vorher, nachher, alt = '', neu = '') {
    if (this.umfang !== 'klein') return null;
    const f = await neueFehler(rel, vorher, nachher); if (!f || !f.length) return null;
    const teile = (t) => nurLf(t).split('\n').map((x) => x.replace(/^\s*\d+: ?/, '').trim()).filter(Boolean), rest = teile(neu), weg = teile(alt).filter((x) => { const i = rest.indexOf(x); if (i !== -1) rest.splice(i, 1); return i === -1; });
    return { fehler: true, text: `Not saved, ${rel} is unchanged. This call would break it: line ${f[0].zeile}: ${f[0].text}.${weg.length && weg.length < 8 ? ` These lines would be gone: ${weg.map((x) => x.slice(0, 140)).join(' | ')} .` : ''} Send a smaller call that only touches the lines that change. Close every bracket and tag you open and keep those that were there.`, kurz: 'hätte die Datei zerbrochen' };
  }

  // Kleine Modelle nehmen edit_file, um etwas dazuzuschreiben, und merken nicht, dass old_text dabei verschwindet.
  _entfernt(vorher, nachher) {
    const f = diff.vergleiche(vorher || '', nachher), neu = f.filter(([a]) => a === '+').map(([, z]) => z.trim()), weg = f.filter(([a, z]) => a === '-' && z.trim().length > 1 && !neu.includes(z.trim())).map(([, z]) => z.trim().slice(0, 140));
    return weg.length && weg.length < 6 ? `\nYour edit removed: ${weg.join(' | ')} . Put back what should stay.` : '';
  }

  // Kommt eine Datei zum ersten Mal vor, gilt ihr Stand für alle Zeilen: So stand sie in den Hinweisen.
  _zeige(rel, text, von = 0, bis = 0) {
    const l = this.gezeigt.get(rel) || [{ von: 1, bis: Infinity, text }]; if (von) l.push({ von, bis, text });
    this.gezeigt.set(rel, l.length > 60 ? [l[0], ...l.slice(-40)] : l);
  }

  // Knöpfe und Felder in den Dateien dieses Auftrags, auf die kein Code hört, neue und solche, die vorher noch gingen.
  async ohneWirkung(dateien) { return this._jede(dateien, (...a) => ohneWirkung(...a, this._davor())); }
  _davor() { return { has: (d) => this.sicherung.vorher(d).da, get: (d) => this.sicherung.vorher(d).text }; }
  // Was die Seite verloren hat, obwohl ihr Code es noch braucht.
  async verwaist(dateien) { return this._jede(dateien, verwaist); }
  async vermisst(dateien) { return this._jede(dateien, async (p, d, alt, neu) => (await vermisst(p, d, alt, neu)).map((x) => ({ ...x, datei: d }))); }
  async ohneElement(dateien) { return this._jede(dateien, ohneElement); }
  async codeAlsText(dateien) { return this._jede(dateien, (_, d, alt, neu) => { const r = codeAlsText(d, alt, neu); return r ? [{ ...r, datei: d }] : []; }); }
  async _jede(dateien, was) {
    const aus = []; for (const d of dateien) try { aus.push(...await was(this.projekt, d, this.sicherung.vorher(d).text, this.projekt.leseGanz(d).text)); } catch { /* wieder weg */ }
    return aus;
  }

  async aendern({ path, old_text: alt, new_text: neu, replace_all: alle }) {
    let d;
    try { d = this.projekt.leseGanz(path); } catch (e) {
      if (e.code !== 'ENOENT') throw e;
      const n = await this.projekt.aehnlich(path);
      return { fehler: true, text: `Error: ${path} does not exist.${n.length ? ` Did you mean: ${n.join(', ')}` : ' Use write_file for a new file.'}`, kurz: 'gibt es nicht' };
    }
    if ((await this.projekt.totes()).get(d.rel) === 'blatt' && !this.gewarnt) {
      this.gewarnt = true;
      return { fehler: true, text: `Error: no page loads ${d.rel}, a change there has no effect. Find the rule in a stylesheet that is used${this.projekt.istMaios ? ' (marke.css, startseite.css, produkte/produkt-premium.css)' : ''}.`, kurz: 'alte Datei, ohne Wirkung' };
    }
    if (typeof alt !== 'string' || typeof neu !== 'string') {
      // Statt der Zeile selbst schickt ein kleines Modell manchmal ihre Nummer, und dann immer wieder.
      const z = d.text.split(/\r?\n/), nr = [alt, neu].filter((x) => typeof x === 'number').map(Math.trunc).find((x) => x > 0 && x <= z.length);
      return { fehler: true, text: `Error: old_text and new_text are both required and must be text from the file${nr ? `, not line numbers. Line ${nr} of ${d.rel} is:\n${z[nr - 1]}\nCopy it into old_text to change it` : '. Copy the line to change into old_text'}, or call insert_lines with after_line${nr ? ` ${nr}` : ''} and text to add lines.`, kurz: 'unvollständig' };
    }
    if (/\[geschützt/.test(neu) && !/\[geschützt/.test(d.text)) return { fehler: true, text: 'Error: new_text contains a removed credential placeholder. Leave that line untouched.', kurz: 'Platzhalter für Zugangsdaten' };
    const r = ersetze(d.text, alt, neu, { alle });
    if (!r.ok) return { fehler: true, text: `Error: ${r.hilfe}${this.umfang === 'klein' && this.gespeichert ? ' Your earlier change is saved. If it already does what was asked, answer now.' : ''}`, kurz: { fehlt: 'Stelle nicht gefunden', mehrfach: 'Stelle nicht eindeutig', gleich: 'nichts zu ändern', schon: 'steht schon so da' }[r.grund] || 'geht nicht' };
    // Gemma nimmt gern edit_file, um einen Knopf dazuzustellen, und überschreibt damit den alten. Ist es einer gegen einen, bleiben
    // beide stehen. Sonst wird nichts gespeichert, und wer es wirklich will, schickt es noch einmal. Kommt nichts Neues an die
    // Stelle, ist das Löschen gemeint.
    const weg = /<\w[^>]*\sid\s*=/i.test(neu) ? verwaist(this.projekt, d.rel, d.text, r.inhalt) : [], merk = `${d.rel}\n${alt}\n${neu}`;
    if (weg.length && !this.gewollt.has(merk)) {
      const wo = (text) => weg[0].wo.replace(/^(.*) line (\d+)$/, (t, datei, z) => (datei === d.rel ? `${datei} line ${versetzt(r.inhalt, text, Number(z))}` : t)); // die Zeile in dem Stand, der jetzt gilt
      const a = alt.trim(), b = neu.trim(), einer = (t) => /^<(\w+)\b[^>]*>[^<]*<\/\1>$/.test(t), i = d.text.indexOf(a);
      if (einer(a) && einer(b) && i !== -1 && i === d.text.lastIndexOf(a)) {
        if (d.text.includes(b)) return { fehler: true, text: 'Error: your new element is already in the page, next to the old one. To remove the old one, call edit_file with an empty new_text.', kurz: 'steht schon so da' };
        const inhalt = d.text.slice(0, i + a.length) + zeilenEnde(d.text) + /[ \t]*$/.exec(d.text.slice(0, i))[0] + b + d.text.slice(i + a.length), beide = await this.speichern(d.rel, d.text, inhalt);
        if (!beide.fehler) beide.text += ` The old element ${a.slice(0, 120)} stayed, because ${wo(inhalt)} uses it. Yours comes right after it. If the user wants the old one gone, remove it and its code.`;
        return beide;
      }
      this.gewollt.add(merk);
      return { fehler: true, text: `Not saved: this would remove ${weg.slice(0, 3).map((x) => x.tag).join(', ')}, but ${wo(d.text)} still uses it and the page would stop working. To add something next to it, use insert_lines. Only if the user wants it gone, send this call again and then remove its code.`, kurz: 'hätte etwas gelöscht' };
    }
    const aus = await this._heil(d.rel, d.text, r.inhalt, alt, neu) || await this.speichern(d.rel, d.text, r.inhalt);
    if (r.stellen > 1 && !aus.fehler) aus.text += ` Replaced ${r.stellen} places.`;
    return aus;
  }

  async einfuegen({ path, after_line: nach, text }) {
    if (typeof text !== 'string' || !text.trim() || !Number.isFinite(Number(nach))) return { fehler: true, text: 'Error: after_line and text are required.', kurz: 'unvollständig' };
    const d = this.projekt.leseGanz(path), ende = zeilenEnde(d.text), z = d.text.split(/\r?\n/), letzte = z.length - (z[z.length - 1] === '' ? 1 : 0); let n = Math.max(0, Math.min(Math.floor(Number(nach)), letzte));
    if (Number(nach) > letzte + 1) return { fehler: true, text: `Error: ${d.rel} has only ${letzte} lines.`, kurz: `nur ${letzte} Zeilen` };
    if ((await this.projekt.totes()).get(d.rel) === 'blatt') return { fehler: true, text: `Error: no page loads ${d.rel}, a change there has no effect.`, kurz: 'alte Datei, ohne Wirkung' };
    let neu = nurLf(text).replace(/^\n+|\n+$/g, '').split('\n');
    const damals = (this.gezeigt.get(d.rel) || []).findLast((x) => x.von <= n && n <= x.bis); if (damals) n = besteStelle(z, [versetzt(damals.text, d.text, n), n], neu);
    const platz = /\.html?$/i.test(d.rel) ? amPlatz(z, n, neu) : { n };
    if (platz.fehlt) {
      const wo = platz.fehlt === 'script' ? skriptVon(this.projekt, d.rel, d.text) : null;
      return { fehler: true, text: `Not saved: this is ${platz.fehlt === 'script' ? 'JavaScript' : 'CSS'}, but line ${n} of ${d.rel} is HTML, visitors would see it as text. ${wo ? `The code of this page is in ${wo}: add it there.` : `Put it into <${platz.fehlt}>…</${platz.fehlt}> ${platz.fehlt === 'script' ? 'before </body>' : 'in the <head>'}.`}`, kurz: 'gehört nicht in den Text der Seite' };
    }
    n = platz.n; ({ n, neu } = passeEin(z, n, neu, d.rel));
    const merk = `${d.rel}\n${neu.map((x) => x.trim()).join('\n')}`, da = neu.every((x, i) => (z[n + i] || '').trim() === x.trim());
    // Derselbe Aufruf noch einmal ist kein Fehler, der Schritt ist getan. „Error“ stand sonst in Gemmas Antwort an den Nutzer.
    if (da) return this.eingefuegt.has(merk) ? { text: `Already done, these lines are in ${d.rel} since your last call (line ${n + 1}). Do not repeat it: do the next step, or answer the user in German if nothing is missing.`, kurz: 'steht schon so da' } : { fehler: true, text: 'Error: these lines are already there.', kurz: 'steht schon so da' };
    // Dieselben Zeilen noch einmal woanders: Das Modell will verschieben und hätte sie dann doppelt.
    if (this.eingefuegt.has(merk) && z.some((x) => x.trim() === neu[0].trim())) return { fehler: true, text: `Error: you already added exactly these lines to ${d.rel} (line ${z.findIndex((x) => x.trim() === neu[0].trim()) + 1}). If that is the wrong place, remove them there with edit_file first. If it is right, go on.`, kurz: 'steht schon so da' };
    const inhalt = [...z.slice(0, n), ...neu, ...z.slice(n)].join(ende), zu = await this._heil(d.rel, d.text, inhalt), aus = zu || await this.speichern(d.rel, d.text, inhalt); if (!aus.fehler) { this.eingefuegt.add(merk); this._zeige(d.rel, this.projekt.leseGanz(d.rel).text, n, n + neu.length + 1); }
    if (zu && /\.html?$/i.test(d.rel) && art(neu) === 'html') {
      const auf = z.findIndex((x) => /<body\b/i.test(x)) + 1, ab = z.findIndex((x, i) => i >= auf && /<script\b/i.test(x));
      aus.text = `Not saved: this is HTML, but line ${n} of ${d.rel} is inside the JavaScript. Insert it next to the element it belongs to${auf && ab > auf ? `, with after_line between ${auf} and ${ab}` : ''}. The JavaScript for it is a call of its own.`;
    }
    if (!aus.fehler && platz.verlegt) aus.text += ` Line ${Math.floor(Number(nach))} is not inside <${platz.verlegt}>, so it went to the end of it, line ${n + 1}.`;
    if (!aus.fehler) aus.text += `\nThe file now reads:\n${[...z.slice(Math.max(0, n - 1), n).map((x, i) => `${n - Math.min(1, n) + i + 1}: ${kuerze(x, 160)}`), ...neu.map((x, i) => `${n + i + 1}: ${x}`), ...z.slice(n, n + 1).map((x) => `${n + neu.length + 1}: ${kuerze(x, 160)}`)].join('\n')}`;
    return aus;
  }

  async schreiben({ path, content }) {
    if (typeof content !== 'string') return { fehler: true, text: 'Error: content is required.', kurz: 'unvollständig' };
    const { rel } = this.projekt.aufloesen(path);
    let vorher = null;
    if (this.projekt.gibtEs(rel)) vorher = this.projekt.leseGanz(rel).text;
    let neu = content;
    if (vorher !== null) {
      if (vorher.length > 1200 && !this.gelesen.has(rel)) return { fehler: true, text: `Error: ${rel} already exists (${vorher.split('\n').length} lines). Read it first and change it with edit_file.`, kurz: 'gibt es schon' };
      // Der typische Unfall: ein Modell schreibt "// ... Rest bleibt gleich".
      if (/(\/\/|\/\*|<!--|#)\s*(\.\.\.|…)|\b(rest (of the (code|file)|bleibt)|existing code|unverändert(er)? (code|rest))\b/i.test(neu) && neu.length < vorher.length * 0.8) {
        return { fehler: true, text: 'Error: content contains a placeholder for the rest of the file, this would delete code. Use edit_file for the changed part only.', kurz: 'würde Inhalt löschen' };
      }
      if (vorher.length > 6000 && neu.length < vorher.length * 0.5) return { fehler: true, text: `Error: this would remove more than half of ${rel}. Use edit_file.`, kurz: 'würde Inhalt löschen' };
      neu = neu.replace(/\r\n?/g, '\n').replace(/\n/g, zeilenEnde(vorher));
      if (neu === vorher) return { fehler: true, text: 'Error: the file already has exactly this content.', kurz: 'nichts zu ändern' };
    }
    return this.speichern(rel, vorher, neu);
  }

  async befehl({ command }) {
    const b = String(command || '').trim(), u = schutz.pruefeBefehl(b, this.projekt.ordner);
    if (u.erlaubt === 'nein') return { fehler: true, abgelehnt: true, text: `Not allowed: ${u.grund} Do not try to get around this.`, kurz: 'gesperrt' };
    if (this.ohneTests && ALLE_TESTS.test(b)) return { text: 'Not needed: as soon as you answer, the app itself runs the checks that fit your change and tells you if one fails. If you are done, answer now.', kurz: 'macht die Werkstatt gleich selbst' };
    if (u.erlaubt === 'fragen' && !this.freigegeben.has(`befehl:${b}`)) {
      const a = this.umgebung.frage ? await this.umgebung.frage({ art: 'befehl', befehl: b }) : { ja: false };
      if (!a || !a.ja) return { fehler: true, abgelehnt: true, text: `The user did not allow this command.${a && a.hinweis ? ` They said: "${a.hinweis}"` : ''} Continue without it.`, kurz: 'nicht erlaubt' };
      if (a.immer) this.freigegeben.add(`befehl:${b}`);
    }
    const los = () => fuehreAus(b, this.projekt.ordner, { signal: this.signal, melde: (t) => this.melde({ art: 'ausgabe', text: t }) });
    const r = await (u.erlaubt === 'fragen' && this.umgebung.spur ? this.umgebung.spur(los) : los());
    this.projekt._listeUm = 0;
    const max = this.g.ausgabe, roh = schutz.schwaerze(r.ausgabe).text.trim();
    const t = roh.length > max ? `${roh.slice(0, Math.floor(max * 0.3))}\n… (${roh.length - max} characters left out) …\n${roh.slice(-Math.floor(max * 0.7))}` : roh;
    return {
      text: `Exit code ${r.code}${r.zeitlimit ? ' (stopped after the time limit)' : ''}\n${t || '(no output)'}`,
      kurz: r.zeitlimit ? 'nach Zeitlimit beendet' : r.code === 0 ? 'fertig' : `Fehler (${r.code})`,
      warnung: r.code !== 0, ausgabe: roh.slice(-60000), code: r.code
    };
  }

  async ansehen({ page, device, selector }) {
    if (!this.umgebung.ansicht) return { fehler: true, text: 'Error: no preview is running.', kurz: 'keine Vorschau' };
    const r = await this.umgebung.ansicht({ seite: page, geraet: device === 'mobile' ? 'handy' : 'rechner', wahl: selector });
    if (!r || !r.bild) return { fehler: true, text: `Error: ${(r && r.fehler) || 'no picture'}`, kurz: 'kein Bild' };
    return { text: `Screenshot of ${page} (${device || 'desktop'}).${r.text ? ` ${r.text}` : ''}`, bild: r.bild, kurz: 'Bild gemacht' };
  }
}

function deutsch(m) {
  if (/outside the project|leads out/.test(m)) return 'liegt außerhalb des Projekts';
  if (/credentials and is locked/.test(m)) return 'gesperrt, enthält Zugangsdaten';
  if (/is a folder/.test(m)) return 'ist ein Ordner';
  if (/not a text file/.test(m)) return 'ist keine Textdatei';
  if (/too large/.test(m)) return 'ist zu groß';
  if (/EBUSY|EPERM|EACCES/.test(m)) return 'Datei ist gerade gesperrt';
  return kuerze(m, 80);
}

const FARBE = new RegExp(`${String.fromCharCode(27)}\\[[0-9;?]*[A-Za-z]`, 'g'); // Farbangaben fürs Terminal

const ALLE_TESTS = /^(npm\s+(test|t|run\s+test)|node\s+(\.[\\/])?test[\\/]lauf\.js|node\s+--test)\s*$/i;

// Ein Befehl in der Shell des Systems, mit Zeitgrenze und ohne Zugangsdaten. Als Liste [Programm, …Angaben] läuft er ohne Shell.
// mehr: weitere Angaben für seine Umgebung
function fuehreAus(befehl, ordner, { signal, melde = () => {}, grenzeMs = 300000, mehr = {} } = {}) {
  return new Promise((fertig) => {
    const win = process.platform === 'win32';
    const hook = require.resolve('./ohne-zugang.js').replace(/\\/g, '/').replace('app.asar/', 'app.asar.unpacked/');
    const umgebung = { ...schutz.saubereUmgebung(), NODE_OPTIONS: `--require "${hook}"`, FORCE_COLOR: '0', NO_COLOR: '1', CI: '1' };
    delete umgebung.ELECTRON_RUN_AS_NODE; Object.assign(umgebung, mehr);
    const wie = { cwd: ordner, env: umgebung, windowsHide: true, detached: !win }; let kind;
    if (Array.isArray(befehl)) kind = spawn(befehl[0], befehl.slice(1), wie);
    else if (!win) kind = spawn('/bin/sh', ['-c', befehl], wie);
    else {
      // cmd merkt sich beim Start, in welcher Zeichentabelle es schreibt. Darum stellt ein erstes cmd auf UTF-8 um
      // und startet ein zweites, sonst kommt „Größe“ aus echo zerschossen an. Der Befehl reist in einer Variable
      // mit (!…!), damit das erste seine Anführungszeichen, & und > nicht schon selbst auslegt.
      const cmd = process.env.ComSpec || 'cmd.exe'; umgebung.WERKSTATT_BEFEHL = `"${befehl}"`;
      kind = spawn(cmd, ['/d', '/v:on', '/s', '/c', `"%SystemRoot%\\System32\\chcp.com 65001>nul & "${cmd}" /d /v:off /s /c !WERKSTATT_BEFEHL!"`], { ...wie, windowsVerbatimArguments: true });
    }
    let ausgabe = '', zeitlimit = false, zu = false;
    const dazu = (d) => { const t = d.replace(FARBE, ''); if (ausgabe.length < 2e6) ausgabe += t; melde(t); };
    for (const s of [kind.stdout, kind.stderr]) { s.setEncoding('utf8'); s.on('data', dazu); }
    const beende = () => {
      if (zu) return;
      try { if (win) execFile('taskkill', ['/pid', String(kind.pid), '/t', '/f'], { windowsHide: true }, () => {}); else process.kill(-kind.pid, 'SIGTERM'); } catch { /* schon weg */ }
    };
    const uhr = setTimeout(() => { zeitlimit = true; beende(); }, grenzeMs);
    const stopp = () => beende();
    if (signal && signal.aborted) stopp(); else if (signal) signal.addEventListener('abort', stopp, { once: true });
    const ende = (code, extra = '') => {
      if (zu) return; zu = true; clearTimeout(uhr);
      if (signal) signal.removeEventListener('abort', stopp);
      fertig({ code: code == null ? 1 : code, ausgabe: ausgabe + extra, zeitlimit });
    };
    kind.on('error', (e) => ende(1, `\n${e.message}`));
    kind.on('close', (code) => ende(code));
    kind.stdin.end();
  });
}

module.exports = { Werkzeuge, werkzeugListe, fuehreAus, GRENZEN };
