'use strict';

// Ein Projektordner: auflisten, lesen, suchen, schreiben. Alles, was ein Modell
// über Dateien erfährt oder an ihnen ändert, geht durch diese Klasse. Geheime
// Dateien (schutz.js) kommen hier nie heraus, Pfade außerhalb gibt es nicht.

const fs = require('fs');
const pfad = require('path');
const { execFile } = require('child_process');
const { norm, istGeheim, innerhalb } = require('./schutz');
const { darfSchreiben, gesperrt } = require('./ort');

const TEXT = /\.(js|mjs|cjs|jsx|ts|tsx|css|scss|html?|json|jsonc|md|txt|py|ya?ml|csv|xml|svg|sh|ps1|bat|toml|ini|cfg|sql|webmanifest|example|gitignore|npmrc|nvmrc)$/i;
const TEXT_NAMEN = /(^|\/)(\.gitignore|\.nvmrc|\.editorconfig|\.prettierrc|Dockerfile|Makefile|LICENSE|README|robots\.txt)$/i;
const IMMER_AUS = /(^|\/)(node_modules|\.git|\.obsidian|__pycache__|\.venv|venv|dist|bau|out|coverage|\.next|\.cache|receipts)(\/|$)/;
const MAX_TEXT = 1.5 * 1024 * 1024;

class Projekt {
  constructor(ordner) {
    this.ordner = pfad.resolve(ordner);
    this.name = pfad.basename(this.ordner);
    this._liste = null; this._listeUm = 0;
    this._texte = new Map(); // rel -> { mtime, groesse, text }
  }

  // Der Ordner hat sich auf einen Schlag geändert (neuer Stand von GitHub): nichts Gemerktes mehr glauben.
  vergiss() { this._listeUm = 0; this._totUm = 0; this._maios = undefined; }

  get istMaios() {
    if (this._maios === undefined) {
      this._maios = ['products.json', 'server.js', 'price-validator.js'].every((d) => fs.existsSync(pfad.join(this.ordner, d)));
    }
    return this._maios;
  }

  // Nimmt, was Modelle so schreiben: "/cart.js", ".\cart.js", den vollen Pfad,
  // eine Adresse im Shop. Wirft, wenn es aus dem Ordner hinausführt.
  aufloesen(eingabe) {
    let e = String(eingabe == null ? '' : eingabe).trim().replace(/^["'`]|["'`]$/g, '').replace(/^file:\/\//, '');
    e = e.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i, '').replace(/^(a|b)\/(?=.*\.)/, (m) => (fs.existsSync(pfad.join(this.ordner, e)) ? m : ''));
    let voll;
    if (pfad.isAbsolute(e) && innerhalb(this.ordner, pfad.resolve(e))) voll = pfad.resolve(e);
    else {
      let rel = norm(e).replace(/[?#].*$/, (m) => (fs.existsSync(pfad.join(this.ordner, norm(e))) ? m : ''));
      // „shop/marke.css“ im Ordner „shop“: Modelle setzen den Ordnernamen gern davor.
      if (rel.toLowerCase() === this.name.toLowerCase() && !fs.existsSync(pfad.join(this.ordner, rel))) rel = '';
      else if (rel.toLowerCase().startsWith(`${this.name.toLowerCase()}/`) && !fs.existsSync(pfad.join(this.ordner, this.name))) rel = rel.slice(this.name.length + 1);
      voll = pfad.resolve(this.ordner, rel || '.');
    }
    if (!innerhalb(this.ordner, voll)) throw new Error(`"${eingabe}" is outside the project folder`);
    // Verknüpfungen dürfen nicht aus dem Ordner hinausführen.
    try {
      const echt = fs.realpathSync(voll);
      if (!innerhalb(fs.realpathSync(this.ordner), echt)) throw new Error(`"${eingabe}" leads out of the project folder`);
    } catch (f) { if (f.code !== 'ENOENT') throw f; }
    return { voll, rel: norm(pfad.relative(this.ordner, voll)) };
  }

  istText(rel) { return TEXT.test(rel) || TEXT_NAMEN.test(rel); }

  async liste({ frisch = false } = {}) {
    if (!frisch && this._liste && Date.now() - this._listeUm < 4000) return this._liste;
    let roh = await this._ausGit();
    if (!roh) roh = this._ausOrdner();
    this._liste = roh.filter((p) => p && !IMMER_AUS.test(p) && !istGeheim(p)).sort((a, b) => a.localeCompare(b, 'de'));
    this._listeUm = Date.now();
    return this._liste;
  }

  _ausGit() {
    if (!fs.existsSync(pfad.join(this.ordner, '.git'))) return Promise.resolve(null);
    return new Promise((fertig) => {
      execFile('git', ['-c', 'core.quotepath=off', 'ls-files', '-co', '--exclude-standard', '-z'],
        { cwd: this.ordner, maxBuffer: 64e6, windowsHide: true, timeout: 20000 }, (e, aus) => {
          if (e) return fertig(null);
          // Gelöschte Dateien stehen noch im Verzeichnis von Git.
          fertig([...new Set(aus.split('\0'))].filter((p) => p && fs.existsSync(pfad.join(this.ordner, p))));
        });
    });
  }

  _ausOrdner() {
    const aus = [];
    const lauf = (rel, tiefe) => {
      if (tiefe > 12 || aus.length > 20000) return;
      let inhalt = [];
      try { inhalt = fs.readdirSync(pfad.join(this.ordner, rel), { withFileTypes: true }); } catch { return; }
      for (const e of inhalt) {
        const r = rel ? `${rel}/${e.name}` : e.name;
        if (IMMER_AUS.test(r)) continue;
        if (e.isDirectory()) lauf(r, tiefe + 1); else if (e.isFile()) aus.push(r);
      }
    };
    lauf('', 0);
    return aus;
  }

  // Ganzer Text einer Datei, wie er auf der Platte steht (Zeilenenden bleiben).
  leseGanz(eingabe) {
    const { voll, rel } = this.aufloesen(eingabe);
    if (istGeheim(rel)) throw new Error(`${rel} contains credentials and is locked. Work without it.`);
    const s = fs.statSync(voll);
    if (s.isDirectory()) throw new Error(`${rel || '.'} is a folder. Use list_files.`);
    if (s.size > 8e6) throw new Error(`${rel} is too large (${Math.round(s.size / 1e6)} MB).`);
    const merk = this._texte.get(rel);
    if (merk && merk.mtime === s.mtimeMs && merk.groesse === s.size) return { rel, voll, text: merk.text };
    const puffer = fs.readFileSync(voll);
    if (!this.istText(rel) && puffer.subarray(0, 4000).includes(0)) throw new Error(`${rel} is not a text file.`);
    const text = puffer.toString('utf8');
    if (s.size <= MAX_TEXT) this._texte.set(rel, { mtime: s.mtimeMs, groesse: s.size, text });
    return { rel, voll, text };
  }

  gibtEs(eingabe) { try { return fs.existsSync(this.aufloesen(eingabe).voll); } catch { return false; } }

  // Schreibt erst daneben und tauscht dann: ein Absturz hinterlässt nie eine halbe Datei.
  schreibe(eingabe, text) {
    const { voll, rel } = this.aufloesen(eingabe);
    if (!rel) throw new Error('No file name given.');
    if (istGeheim(rel)) throw new Error(`${rel} contains credentials and is locked.`);
    if (IMMER_AUS.test(rel)) throw new Error(`${rel} is generated and must not be edited.`);
    const neben = `${voll}.werkstatt-neu`;
    if (!fs.existsSync(this.ordner)) throw gesperrt(this.ordner); // sonst entstünde er neu, mit nur dieser einen Datei
    try { fs.mkdirSync(pfad.dirname(voll), { recursive: true }); fs.writeFileSync(neben, text); } catch (e) { throw darfSchreiben(this.ordner) ? e : gesperrt(this.ordner); }
    try { fs.renameSync(neben, voll); } catch {
      // Windows: Datei gerade in einem anderen Programm offen. Dann direkt schreiben.
      fs.writeFileSync(voll, text); fs.rmSync(neben, { force: true });
    }
    this._texte.delete(rel);
    if (this._liste && !this._liste.includes(rel)) this._listeUm = 0;
    return rel;
  }

  loesche(eingabe) {
    const { voll, rel } = this.aufloesen(eingabe);
    if (istGeheim(rel) || !rel) throw new Error('locked');
    fs.rmSync(voll, { force: true });
    this._texte.delete(rel); this._listeUm = 0;
  }

  // Ähnliche Namen, wenn es eine Datei nicht gibt.
  async aehnlich(eingabe, hoechstens = 5) {
    const such = norm(eingabe).toLowerCase(), kurz = such.split('/').pop();
    const stamm = kurz.replace(/\.[^.]+$/, '');
    const punkte = (p) => {
      const k = p.toLowerCase(), n = k.split('/').pop();
      if (n === kurz) return 100;
      if (stamm && n.replace(/\.[^.]+$/, '') === stamm) return 80;
      if (stamm.length > 3 && n.includes(stamm)) return 60 - Math.abs(n.length - kurz.length);
      const w = stamm.split(/[-_ .]/).filter((x) => x.length > 2);
      const g = w.filter((x) => n.includes(x)).length;
      return w.length ? 40 * g / w.length : 0;
    };
    return (await this.liste()).map((p) => [punkte(p), p]).filter(([z]) => z >= 20)
      .sort((a, b) => b[0] - a[0] || a[1].length - b[1].length).slice(0, hoechstens).map(([, p]) => p);
  }

  // ── Suche ──────────────────────────────────────────────────────────────
  // Was in der Trefferliste oben steht, entscheidet, ob ein kleines Modell die
  // richtige Stelle findet. Darum: Kundenseiten zuerst, Doku, Tests und
  // Altlasten hinten, und gleiche Zeilen auf 64 Produktseiten nur einmal.
  rang(rel) {
    if (this._tot && this._tot.has(rel)) return 7;
    if (!this.istMaios) return /(^|\/)(test|tests|docs?|examples?)\//.test(rel) || /\.(md|txt|csv|svg)$/.test(rel) ? 5 : 1;
    if (/^(Fortschrittsbericht|CLAUDE|RUNDE|README|SKILLS)/i.test(rel) || /^(notizen|docs|Claude outputs|design_handoff)/.test(rel)) return 8;
    if (/^design-/.test(rel)) return 7;
    if (/^(Marketing|bot|maios-studio|maios-werkstatt|free-claude|excel|karten|a29715347575)\//.test(rel)) return 6;
    if (/^test\//.test(rel) || /^schriften\//.test(rel) || /package-lock/.test(rel)) return 6;
    if (/\.(md|txt|csv|svg)$/.test(rel)) return 5;
    if (/^(produkte|infos)\/[^/]*\.html$/.test(rel)) return 3;
    return 1;
  }

  // Altlasten: Stylesheets, die keine Seite mehr lädt („blatt“), und Seiten von
  // Produkten, die nicht mehr in products.json stehen („seite“). Beides liegt
  // noch herum, und Modelle ändern mit Vorliebe dort, natürlich ohne Wirkung.
  async totes() {
    if (this._tot && Date.now() - this._totUm < 60000) return this._tot;
    const alle = await this.liste(), blaetter = alle.filter((d) => /\.css$/i.test(d)), genannt = new Set();
    this._tot = null;
    if (blaetter.length) {
      for (const d of alle) {
        if (!/\.(html?|jsx?|mjs|tsx?|vue|svelte|css|php|ejs)$/i.test(d) || this.rang(d) > 4) continue;
        let t; try { t = this.leseGanz(d).text; } catch { continue; }
        if (!t.includes('.css')) continue;
        if (/\.html?$/i.test(d)) t = t.replace(/<!--[\s\S]*?-->/g, '');
        const wo = /\.css$/i.test(d) ? /@import[^;]*?([\w.@-]+\.css)/g : /["'`(=][^"'`\n<>]*?([\w.@-]+\.css)(?=[?#"'`)\s>])/g;
        for (const m of t.matchAll(wo)) genannt.add(m[1].toLowerCase());
      }
    }
    // Nennt niemand auch nur ein Stylesheet, bindet dieses Projekt sie anders ein.
    const tot = new Map(genannt.size ? blaetter.filter((d) => !genannt.has(d.split('/').pop().toLowerCase())).map((d) => [d, 'blatt']) : []);
    if (this.istMaios) {
      try {
        const da = new Set(JSON.parse(this.leseGanz('products.json').text.replace(/^\uFEFF/, '')).map((p) => `produkte/${p.slug}.html`));
        for (const d of alle) if (/^produkte\/[^/]+\.html$/.test(d) && !da.has(d)) tot.set(d, 'seite');
      } catch { /* products.json ist gerade kaputt */ }
    }
    this._totUm = Date.now(); return (this._tot = tot);
  }

  async suche({ text, regex = false, pfad: wo = '', max = 40, jeDatei = 5, grossKlein = false } = {}) {
    const such = String(text || '');
    if (!such.trim()) throw new Error('The query is empty.');
    let muster;
    const fl = grossKlein ? 'g' : 'gi';
    if (regex) { try { muster = new RegExp(such, fl); } catch { muster = null; } }
    if (!muster) muster = new RegExp(such.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/&(?!amp;|nbsp;)/g, '&(?:amp;)?').replace(/\s+/g, '(?:\\s|&nbsp;)+'), fl); // „Versand & Lieferzeiten“ steht im HTML mit &amp;
    let ort = '';
    if (wo && !/^[./\\]*$/.test(wo)) ort = norm(this.aufloesen(wo).rel).toLowerCase();
    const passtOrt = (p) => {
      if (!ort) return true;
      const k = p.toLowerCase();
      if (k === ort || k.startsWith(`${ort}/`)) return true;
      if (ort.includes('*')) return new RegExp(`^${ort.split(/\*\*\/?/).map((t) => t.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')).join('.*')}$`).test(k);
      return false;
    };
    const tot = await this.totes(), dateien = (await this.liste()).filter((p) => this.istText(p) && passtOrt(p));
    const treffer = []; let gesamt = 0; let mitTreffer = 0;
    for (const rel of dateien) {
      let t;
      try { const s = fs.statSync(pfad.join(this.ordner, rel)); if (s.size > MAX_TEXT) continue; t = this.leseGanz(rel).text; } catch { continue; }
      muster.lastIndex = 0;
      if (!muster.test(t)) continue;
      mitTreffer++;
      const zeilen = t.split(/\r?\n/), hier = [];
      for (let i = 0; i < zeilen.length; i++) {
        muster.lastIndex = 0;
        const m = muster.exec(zeilen[i]);
        if (!m) continue;
        gesamt++;
        if (hier.length < 200) hier.push({ zeile: i + 1, text: ausschnitt(zeilen[i], m.index, m[0].length) });
      }
      if (!hier.length) { gesamt++; hier.push({ zeile: 1, text: '(über mehrere Zeilen)' }); }
      treffer.push({ datei: rel, rang: this.rang(rel), zeilen: hier });
    }
    treffer.sort((a, b) => a.rang - b.rang || b.zeilen.length - a.zeilen.length || a.datei.localeCompare(b.datei));
    // Gleiche Fundzeilen in Geschwisterdateien (Produktseiten) zusammenlegen.
    const gesehen = new Map(); const aus = [];
    for (const d of treffer) {
      const ordner = d.datei.includes('/') ? d.datei.slice(0, d.datei.lastIndexOf('/')) : '';
      const kennung = ordner ? ordner + '\u0000' + d.zeilen.slice(0, 3).map((z) => z.text.trim()).join('\u0000') : null;
      const erste = kennung && gesehen.get(kennung);
      if (erste) { erste.gleich = (erste.gleich || 0) + 1; continue; }
      if (kennung) gesehen.set(kennung, d);
      aus.push(d);
    }
    let rest = max; const gezeigt = [];
    for (const d of aus) {
      if (rest <= 0) break;
      const z = d.zeilen.slice(0, Math.min(jeDatei, rest));
      rest -= z.length;
      gezeigt.push({ datei: d.datei, zeilen: z, weitere: d.zeilen.length - z.length, gleich: d.gleich || 0, ...(tot.has(d.datei) ? { tot: tot.get(d.datei) } : {}) });
    }
    return { treffer: gezeigt, gesamt, dateien: mitTreffer, abgeschnitten: aus.length - gezeigt.length };
  }
}

function ausschnitt(zeile, stelle, laenge) {
  const z = zeile.replace(/\t/g, '  ');
  if (z.length <= 220) return z.trimEnd();
  const von = Math.max(0, stelle - 80), bis = Math.min(z.length, stelle + laenge + 120);
  return `${von ? '…' : ''}${z.slice(von, bis)}${bis < z.length ? '…' : ''}`;
}

module.exports = { Projekt };
