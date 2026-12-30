'use strict';

// Der Wechsler: sucht für jede Anfrage das beste Modell, das gerade frei ist,
// und nimmt das nächste, wenn eins ausfällt. Er merkt sich, wer heute schon
// aufgebraucht ist, wer überlastet ist und wer lange braucht. Der Nutzer
// merkt davon nur die kleine Zeile, welches Modell geantwortet hat.

const { EventEmitter } = require('events');
const { anbieterVon, ordne, WER, vorstellung } = require('./katalog');
const { AnbieterFehler, abbruch } = require('./anbieter/gemeinsam');
const gemini = require('./anbieter/gemini');
const openai = require('./anbieter/openai');
const { schwaerze } = require('./schutz');

const MINUTE = 60000, STUNDE = 3600000;
const schaetze = (t) => Math.ceil(String(t || '').length / 3.5);

function tokenVon(system, nachrichten, werkzeuge) {
  let n = schaetze(system) + (werkzeuge ? schaetze(JSON.stringify(werkzeuge)) : 0);
  for (const m of nachrichten) {
    n += 6 + schaetze(m.text);
    for (const a of m.aufrufe || []) n += 12 + schaetze(JSON.stringify(a.args || {}));
    for (const e of m.ergebnisse || []) n += 12 + schaetze(e.text) + (e.bild ? 1100 : 0);
    n += (m.bilder || []).length * 1100;
  }
  return n;
}

// Alles, was an ein Modell geht, kommt hier vorbei, auch aus dem Chat von VS Code und aus anderen Programmen.
const rein = (t) => (t ? schwaerze(t).text : t);
const ohneZugangsdaten = (i) => ({ ...i, system: rein(i.system), nachrichten: i.nachrichten.map((n) => ({ ...n, text: rein(n.text), ...(n.ergebnisse ? { ergebnisse: n.ergebnisse.map((e) => ({ ...e, text: rein(e.text) })) } : {}) })) });

// Der Agent schickt an kleine Modelle auf dem Laptop eine kürzere Fassung.
const umfangVon = (m) => (anbieterVon(m.anbieter).ort === 'laptop' ? 'klein' : 'gross');
const tokensFuer = (bedarf, m) => (typeof bedarf.tokens === 'object' ? bedarf.tokens[umfangVon(m)] : bedarf.tokens) || 0;

// Nächster Zeitpunkt, an dem ein Anbieter die Tageszähler zurücksetzt.
function naechsterTag(art, jetzt = Date.now()) {
  if (art === 'pazifik') {
    const std = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', hourCycle: 'h23' }).format(jetzt));
    const min = new Date(jetzt).getUTCMinutes();
    return jetzt + (24 - std) * STUNDE - min * MINUTE;
  }
  if (art === 'rollend') return jetzt + 6 * STUNDE;
  const d = new Date(jetzt); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
}
const tagVon = (jetzt = Date.now()) => new Date(jetzt).toLocaleDateString('sv-SE');

class Wechsler extends EventEmitter {
  // zugang(id) → { schluessel, konto, basis } | null · lokal: kern/lokal.js
  constructor({ zugang, heft, lokal = null, holer = undefined }) {
    super();
    this.zugang = zugang; this.heft = heft; this.lokal = lokal; this.holer = holer;
    this.listen = new Map(); // anbieter -> { modelle, um, fehler }
    this.stand = new Map(); // "anbieter/modell" -> { bis, grund, folge, ersteMs, maxTokens, ohneWerkzeuge }
    this.sperre = new Map(); // anbieter -> { bis, grund }
    this.laufend = new Map(); // anbieter -> Kette (für Anbieter, die nur eine Anfrage zugleich nehmen)
    this.einstellung = { aus: [], reihenfolge: [], quelle: 'auto' };
    for (const [k, v] of Object.entries((heft && heft.wert.sperren) || {})) if (v.bis > Date.now()) (k.includes('/') ? this.stand : this.sperre).set(k, v);
    for (const [k, v] of Object.entries((heft && heft.wert.tempo) || {})) { if (Date.now() - v.um < 3 * STUNDE) this.stand.set(k, { ...this.stand.get(k), ersteMs: v.ms, folge: Math.min(2, v.folge) }); else delete heft.wert.tempo[k]; }
  }

  // ── Verbrauch ────────────────────────────────────────────────────────
  _heute() {
    const t = tagVon(), w = this.heft ? this.heft.wert : (this._w = this._w || {});
    w.tage = w.tage || {};
    if (!w.tage[t]) { w.tage[t] = {}; const alle = Object.keys(w.tage).sort(); while (alle.length > 60) delete w.tage[alle.shift()]; }
    return w.tage[t];
  }
  _zaehle(key, verbrauch, ok) {
    const h = this._heute(), z = h[key] = h[key] || { n: 0, ein: 0, aus: 0, fehler: 0 };
    z.n++; if (!ok) z.fehler++;
    if (verbrauch) { z.ein += verbrauch.ein || 0; z.aus += verbrauch.aus || 0; }
    if (this.heft) this.heft.geaendert();
  }
  verbrauchHeute() { return this._heute(); }

  _merkeSperren() {
    if (!this.heft) return;
    const s = {};
    for (const [k, v] of [...this.sperre, ...this.stand]) if (v.bis > Date.now() + 5 * MINUTE) s[k] = { bis: v.bis, grund: v.grund, kostet: v.kostet };
    this.heft.wert.sperren = s; this.heft.geaendert();
  }

  // Wer gerade hängt, soll nach einem Neustart nicht wieder zuerst gefragt werden.
  _merkeTempo(key, folge = null) {
    if (!this.heft) return;
    const s = this.stand.get(key) || {}, t = this.heft.wert.tempo = this.heft.wert.tempo || {};
    t[key] = { ms: Math.round(s.ersteMs || 0), folge: folge != null ? folge : s.folge || 0, um: Date.now() }; this.heft.geaendert();
  }

  schluesselNeu(anbieter) {
    this.sperre.delete(anbieter); this.listen.delete(anbieter);
    for (const k of [...this.stand.keys()]) if (k.startsWith(`${anbieter}/`)) this.stand.delete(k);
    this._merkeSperren();
  }

  // ── Modelllisten ─────────────────────────────────────────────────────
  async modelleVon(id, { frisch = false, signal } = {}) {
    const a = anbieterVon(id), z = await this.zugang(id);
    if (!a || !z) return [];
    const da = this.listen.get(id);
    if (da && !frisch && Date.now() - da.um < (da.fehler ? 20000 : 6 * STUNDE)) return da.modelle;
    if (a.eingebaut) {
      const modelle = this.lokal ? this.lokal.modelle() : [];
      this.listen.set(id, { modelle, um: 0 }); return modelle;
    }
    try {
      const basis = this._basis(a, z);
      const uhr = AbortSignal.timeout(a.dienst ? 2500 : 20000), s = signal ? AbortSignal.any([signal, uhr]) : uhr;
      let roh = a.modelle ? a.modelle.map((m) => ({ id: m })) : null;
      if (!roh || a.dienst) {
        const l = await (a.art === 'gemini' ? gemini : openai).modelle({ basis, schluessel: z.schluessel, holer: this.holer, signal: s, eigen: a.eigen || {} });
        roh = roh ? roh.concat(l.filter((m) => !roh.some((r) => r.id === m.id))) : l;
      }
      const modelle = ordne(id, roh);
      this.listen.set(id, { modelle, um: Date.now() });
      if (this.sperre.get(id) && this.sperre.get(id).grund === 'schluessel') this.sperre.delete(id);
      return modelle;
    } catch (e) {
      const alt = da ? da.modelle : (a.modelle ? ordne(id, a.modelle.map((m) => ({ id: m }))) : []);
      this.listen.set(id, { modelle: alt, um: Date.now(), fehler: e });
      if (e.art === 'schluessel') this._sperreAnbieter(id, 'schluessel', 24 * STUNDE);
      return alt;
    }
  }

  async alle({ quelle = 'auto', frisch = false } = {}) {
    const { ANBIETER } = require('./katalog');
    const l = ANBIETER.filter((a) => quelle === 'auto' || a.ort === quelle);
    return (await Promise.all(l.map((a) => this.modelleVon(a.id, { frisch })))).flat();
  }

  _basis(a, z) {
    const b = (z.basis || a.basis || '').replace(/\/+$/, '');
    return b.replace('{konto}', encodeURIComponent(z.konto || ''));
  }

  // ── Auswahl ──────────────────────────────────────────────────────────
  // bedarf: { art: 'code'|'text'|'schnell', tokens, werkzeuge, bild, quelle, vertraulich, modell, klebt, lang }
  // lang: Es entstehen ganze Dateien, das Modell auf dem Laptop darf mehr am Stück schreiben als sonst.
  // bild: true = der Nutzer hat eins beigelegt, 'gern' = Bildschirmfoto der Werkstatt, zur Not geht es ohne
  async kandidaten(bedarf) {
    const quelle = bedarf.quelle || 'auto', jetzt = Date.now();
    const alle = await this.alle({ quelle });
    const aus = new Set(this.einstellung.aus), folge = this.einstellung.reihenfolge;
    const raus = []; const drin = [];
    for (const m of alle) {
      const key = `${m.anbieter}/${m.id}`, a = anbieterVon(m.anbieter), s = this.stand.get(key) || {}, sp = this.sperre.get(m.anbieter);
      const gewollt = bedarf.modell === key;
      const nein = (grund, bis = null) => { raus.push({ m, key, grund, bis }); };
      if (bedarf.modell && !gewollt) continue;
      if (!gewollt && aus.has(key)) { nein('aus'); continue; }
      if (m.kostet && !gewollt) { nein('kostet'); continue; }
      if (bedarf.vertraulich && a.liestMit) { nein('liest mit'); continue; }
      if (bedarf.werkzeuge && (!m.werkzeuge || s.ohneWerkzeuge)) { nein('keine Werkzeuge'); continue; }
      if (bedarf.bild === true && !m.bild) { nein('sieht keine Bilder'); continue; }
      if (sp && sp.bis > jetzt) { nein(sp.grund, sp.bis); continue; }
      if (s.bis > jetzt) { nein(s.grund, s.bis); continue; }
      const platz = Math.min(m.kontext, s.maxTokens || Infinity, a.grenzen && a.grenzen.tpm ? a.grenzen.tpm : Infinity);
      const antwort = bedarf.art === 'code' ? 1500 : 700;
      if (tokensFuer(bedarf, m) + antwort > platz) { nein('zu klein'); continue; }
      // Punkte: Eignung, dazu wie es zuletzt lief.
      let p = bedarf.art === 'text' ? m.text * 0.85 + m.tempo * 0.15 : bedarf.art === 'schnell' ? m.tempo * 0.7 + m.text * 0.3 : m.code * 0.88 + m.tempo * 0.12;
      if (bedarf.bild && !m.bild) p -= 60;
      if (s.folge) p -= Math.min(30, 8 * s.folge);
      if (s.ersteMs > 15000) p -= Math.min(20, (s.ersteMs - 15000) / 2000);
      if (a.grenzen && a.grenzen.rpd) {
        // Kleine Tageskontingente schonen, wenn sie schon halb leer sind.
        const h = this._heute(), n = Object.entries(h).filter(([k]) => (a.gemeinsam ? k.startsWith(`${m.anbieter}/`) : k === key)).reduce((x, [, v]) => x + v.n, 0);
        if (n >= a.grenzen.rpd) { nein('heute aufgebraucht', naechsterTag(a.tag)); continue; }
        if (n > a.grenzen.rpd / 2) p -= 6;
      }
      if (a.ort === 'laptop' && quelle === 'auto') p -= 200; // auf dem Laptop nur, wenn sonst nichts geht
      const f = folge.indexOf(key); if (f !== -1) p += 1000 - f;
      if (bedarf.klebt === key) p += 12; // mitten in einem Auftrag nicht ohne Grund wechseln
      drin.push({ m, key, punkte: p });
    }
    drin.sort((x, y) => y.punkte - x.punkte);
    return { drin, raus };
  }

  _sperreAnbieter(id, grund, ms) { this.sperre.set(id, { bis: Date.now() + ms, grund }); this._merkeSperren(); this.emit('stand'); }
  _sperre(key, grund, ms, mehr = {}) {
    const s = this.stand.get(key) || {};
    this.stand.set(key, { ...s, ...mehr, bis: Date.now() + ms, grund }); this._merkeSperren(); this.emit('stand');
  }

  _verbuche(m, key, e, bedarf) {
    const a = anbieterVon(m.anbieter), s = this.stand.get(key) || {};
    s.folge = (s.folge || 0) + 1; this.stand.set(key, s);
    const w = e.warteMs;
    switch (e.art) {
      case 'schluessel': this._sperreAnbieter(m.anbieter, 'schluessel', 24 * STUNDE); break;
      case 'tageslimit': {
        const ms = w && w > 5 * MINUTE ? w : naechsterTag(a.tag) - Date.now();
        if (a.gemeinsam && !e.kostet) this._sperreAnbieter(m.anbieter, 'heute aufgebraucht', ms);
        else this._sperre(key, e.kostet ? 'nicht gratis' : 'heute aufgebraucht', e.kostet ? 7 * 24 * STUNDE : ms, { kostet: e.kostet });
        break;
      }
      case 'limit': this._sperre(key, 'kurze Pause', Math.min(10 * MINUTE, Math.max(4000, w || 60000))); break;
      case 'ueberlastet': this._sperre(key, 'überlastet', Math.min(10 * MINUTE, 40000 * 2 ** Math.min(4, s.folge - 1))); break;
      case 'zeit': this._sperre(key, 'antwortet nicht', Math.min(20 * MINUTE, 3 * MINUTE * s.folge)); break;
      case 'netz': this._sperreAnbieter(m.anbieter, 'nicht erreichbar', 15000); break;
      case 'abbruch': this._sperre(key, 'überlastet', 20000 * s.folge); break;
      case 'zu_gross': s.maxTokens = Math.min(s.maxTokens || Infinity, Math.floor((tokensFuer(bedarf, m) || 8000) * 0.9)); this.stand.set(key, s); break;
      case 'weg': this._sperre(key, 'gibt es nicht mehr', 24 * STUNDE); break;
      case 'wirr': this._sperre(key, 'hat sich verhakt', 5 * MINUTE * s.folge); break;
      case 'leer': if (s.folge > 1 && !a.eingebaut) this._sperre(key, 'antwortet leer', 5 * MINUTE); break;
      case 'anfrage':
        if (/tool|function/i.test(e.roh || '') && bedarf.werkzeuge) { s.ohneWerkzeuge = true; this.stand.set(key, s); } else this._sperre(key, 'nimmt die Anfrage nicht an', 10 * MINUTE);
        break;
      default: break;
    }
  }

  // Nur eine Anfrage zugleich, wo der Anbieter das verlangt oder der Laptop rechnet.
  async _reihe(id, signal) {
    const a = anbieterVon(id);
    if (!a.einzeln && !a.eingebaut) return () => {};
    const vor = this.laufend.get(id) || Promise.resolve();
    let frei; const ich = new Promise((r) => { frei = r; });
    this.laufend.set(id, vor.then(() => ich));
    await (signal ? Promise.race([vor, new Promise((_, nein) => { if (signal.aborted) nein(abbruch()); signal.addEventListener('abort', () => nein(abbruch()), { once: true }); })]).catch((e) => { frei(); throw e; }) : vor);
    return frei;
  }

  // Startet eine Anfrage bei einem Modell. "erstes" löst sich mit dem ersten
  // brauchbaren Stück ein; der Rest wird danach über "strom" abgeholt.
  _versuch(k, anfrage, bedarf) {
    const { m, key } = k, a = anbieterVon(m.anbieter), ab = new AbortController(), beginn = Date.now();
    const inhalt = ohneZugangsdaten(anfrage.fuer ? anfrage.fuer(umfangVon(m), m) : anfrage);
    inhalt.system = String(inhalt.system || '').replaceAll(WER, vorstellung(m));
    const signal = anfrage.signal ? AbortSignal.any([anfrage.signal, ab.signal]) : ab.signal;
    const v = { m, key, a, beginn, ab, frei: () => {}, strom: null };
    v.erstes = (async () => {
      v.frei = await this._reihe(m.anbieter, signal);
      const z = await this.zugang(m.anbieter);
      let basis = this._basis(a, z || {}), extra = {};
      if (a.eingebaut) {
        const l = await this.lokal.starte(m.id, { signal, melde: (t) => this.emit('lokal', t) });
        basis = l.basis; extra = { eigen: l.eigen, schluessel: l.schluessel, temperatur: l.temperatur };
      }
      const langsam = a.ort === 'laptop' || a.id === 'freellmapi';
      const was = {
        basis, modell: m.id, schluessel: (z || {}).schluessel, system: inhalt.system, nachrichten: inhalt.nachrichten, werkzeuge: inhalt.werkzeuge, signal,
        holer: a.ort === 'laptop' || a.dienst ? undefined : this.holer,
        maxTokens: Math.min((bedarf.lang && m.ausgabeLang) || m.ausgabe || 8192, anfrage.maxTokens || 16384), temperatur: anfrage.temperatur, denken: anfrage.denken || 'mittel',
        bilder: m.bild, eigen: a.eigen || {}, aufrufMax: a.ort === 'laptop' ? 2600 : 0, ersteMs: langsam ? 900000 : (anfrage.ersteMs || 60000), pauseMs: langsam ? 300000 : 45000, ...extra
      };
      v.strom = a.eingebaut ? this._laptop(m, was, bedarf) : (a.art === 'gemini' ? gemini : openai).sende(was);
      const s = await v.strom.next();
      if (s.done) throw new AnbieterFehler('leer', 'Leere Antwort.');
      return s.value;
    })();
    v.erstes.catch(() => {}); // wird unten abgeholt, hier nur gegen "unhandled rejection"
    return v;
  }

  // Das Modell auf dem Laptop behält, was es gelesen hat (siehe lokal.js). Eine neue Anweisung liest es einmal für sich.
  async *_laptop(m, was, { gespraech, nurAnweisung }) {
    const l = this.lokal, ziel = gespraech === undefined ? null : { anweisung: l.kennung(m.id, was.system, was.werkzeuge), gespraech };
    if (!(await l.bringe(ziel))) {
      // Hier zählt nur das Lesen. Das eine Zeichen, das es dabei schreibt, ist oft schon der Anfang eines Aufrufs, also kein Text.
      try { for await (const s of openai.sende({ ...was, nachrichten: [{ rolle: 'nutzer', text: '' }], maxTokens: 1 })) if (s.art === 'fortschritt') yield { ...s, was: 'anweisung' }; } catch (e) { if (e.art !== 'leer') throw e; }
      await l.merkeAnweisung(ziel);
    }
    if (!nurAnweisung) try { yield* this._beharrlich(was); } finally { l.gelesen(); }
  }

  // Kleine Modelle hören manchmal auf, bevor sie angefangen haben. Gelesen ist dann schon alles, ein zweiter Versuch
  // mit einem Anstoß kostet Sekunden, und ein anderes Modell gibt es auf dem Laptop nicht.
  async *_beharrlich(was) {
    try { yield* openai.sende(was); return; } catch (e) { if (e.art !== 'leer' || !was.nachrichten.length) throw e; }
    const n = [...was.nachrichten], l = n.pop(), stoss = (t) => `${t || ''}\n\nGo on now: call a tool, or answer the user in German.`;
    yield* openai.sende({ ...was, nachrichten: [...n, l.rolle === 'werkzeug' ? { ...l, ergebnisse: l.ergebnisse.map((e, i) => (i === l.ergebnisse.length - 1 ? { ...e, text: stoss(e.text) } : e)) } : { ...l, text: stoss(l.text) }] });
  }

  // Beim Tippen gerufen: Ist als Nächstes das Modell auf dem Laptop dran, wird es
  // schon geladen und holt sich, was es zu dieser Anweisung und diesem Gespräch
  // (bedarf.gespraech) schon gelesen hatte. Ist die Cloud dran, passiert nichts.
  // Ohne inhalt wird nur geladen.
  async waerme(inhalt, bedarf = {}) {
    if (this._waermt) return;
    const ab = new AbortController(); this._waermt = ab;
    try {
      const i = { system: '', werkzeuge: [], ...inhalt, nachrichten: [{ rolle: 'nutzer', text: '' }] }, n = tokenVon(i.system, i.nachrichten, i.werkzeuge);
      const b = { art: 'code', ...bedarf, tokens: { gross: n, klein: n }, werkzeuge: i.werkzeuge.length > 0 }, { drin } = await this.kandidaten(b);
      if (!drin.length || drin[0].m.anbieter !== 'laptop' || ab.signal.aborted) return;
      if (!inhalt) { await this.lokal.starte(drin[0].m.id, { signal: ab.signal }); return; }
      const v = this._versuch(drin[0], { ...i, signal: ab.signal }, { ...b, gespraech: bedarf.gespraech || null, nurAnweisung: true });
      try { await v.erstes; while (!(await v.strom.next()).done); } finally { v.ab.abort(); v.frei(); }
    } catch { /* dann liest es beim Auftrag */ } finally { if (this._waermt === ab) this._waermt = null; }
  }
  // Ein Auftrag ist gelöscht: Auch das Modell soll nichts davon behalten.
  async vergiss(gespraech) { if (this.lokal) await this.lokal.vergiss(gespraech); }
  // Der echte Auftrag geht vor. Was bis dahin gelesen ist, behält llama-server.
  _genugGewaermt() { if (this._waermt) { this._waermt.abort(); this._waermt = null; } }

  // Eine Anfrage mit automatischem Wechsel. Liefert dieselben Stücke wie die
  // Anbieter, dazu { art:'angefragt' } und { art:'modell' } und, wenn ein Modell
  // mitten in der Antwort abbricht, { art:'verwerfen' }.
  //
  // Gratis-Modelle hängen zu Stoßzeiten gern eine Minute lang, ohne zu
  // antworten (28.12.2026: 5 von 13 bei Google). Darum startet nach einigen
  // Sekunden Stille das nächste Modell nebenher; wer zuerst antwortet, macht es.
  async *frage(anfrage, bedarf = {}) {
    const { signal } = anfrage;
    const mass = (u) => { const i = anfrage.fuer ? anfrage.fuer(u) : anfrage; return { n: tokenVon(i.system, i.nachrichten, i.werkzeuge), w: Boolean(i.werkzeuge && i.werkzeuge.length) }; };
    const g = mass('gross'), kl = anfrage.fuer ? mass('klein') : g; this._genugGewaermt();
    bedarf = { art: 'code', ...bedarf, tokens: { gross: g.n, klein: kl.n }, werkzeuge: g.w };
    const probiert = new Set(), fehler = []; let gewartet = 0;
    const laeuft = new Set();
    const beende = (v) => { laeuft.delete(v); v.ab.abort(); v.frei(); };
    try {
      for (;;) {
        if (signal && signal.aborted) throw abbruch();
        const { drin, raus } = await this.kandidaten(bedarf);
        // Hängt schon eins, zählt das Tempo: sonst warten drei starke, aber
        // überlastete Modelle nebeneinander.
        const nebenher = laeuft.size > 0, wert = (k) => k.punkte + k.m.tempo * laeuft.size;
        const naechster = drin.filter((k) => !probiert.has(k.key)).sort((x, y) => wert(y) - wert(x))[0];
        if (naechster && (!nebenher || (laeuft.size < 3 && naechster.m.anbieter !== 'laptop'))) {
          probiert.add(naechster.key);
          laeuft.add(this._versuch(naechster, anfrage, bedarf));
          yield { art: 'angefragt', name: naechster.m.name, key: naechster.key, ort: anbieterVon(naechster.m.anbieter).ort, nebenher };
        } else if (!nebenher) {
          // Kommt gleich wieder eins frei, dann lieber kurz warten als aufgeben.
          const bald = raus.filter((r) => r.bis && ['kurze Pause', 'überlastet', 'antwortet nicht', 'nicht erreichbar'].includes(r.grund)).sort((x, y) => x.bis - y.bis)[0];
          const ms = bald ? bald.bis - Date.now() + 300 : Infinity;
          if (ms < 75000 && gewartet < (bedarf.warteMs != null ? bedarf.warteMs : 150000)) {
            gewartet += ms;
            yield { art: 'warten', ms, grund: bald.grund, modell: bald.m.name };
            await warte(ms, signal); probiert.clear(); continue;
          }
          throw this._nichtsFrei(raus, fehler, bedarf);
        }
        // Auf das erste Stück irgendeines Modells warten, oder auf die Uhr.
        const lokal = [...laeuft].some((v) => v.a.ort === 'laptop');
        const weitere = drin.some((k) => !probiert.has(k.key)) && laeuft.size < 3 && !lokal;
        let uhr; const zeit = weitere ? new Promise((r) => { uhr = setTimeout(() => r({ zeit: true }), bedarf.rennenMs || 6000); }) : null;
        const aus = await Promise.race([...[...laeuft].map((v) => v.erstes.then((s) => ({ v, s }), (e) => ({ v, e }))), ...(zeit ? [zeit] : [])]);
        clearTimeout(uhr);
        if (aus.zeit) continue;
        const { v, s: erstes, e: fehl } = aus;
        if (fehl) {
          beende(v);
          if (fehl.name === 'AbortError' || (signal && signal.aborted)) throw abbruch();
          this._gescheitert(v, fehl, bedarf, fehler);
          yield { art: 'verwerfen', name: v.m.name, grund: fehler[fehler.length - 1].art, text: fehler[fehler.length - 1].text, leise: true };
          if (fehler.length > 18) throw this._nichtsFrei([], fehler, bedarf);
          continue;
        }
        // Gewonnen: die anderen beenden und als langsam vormerken.
        laeuft.delete(v);
        for (const l of [...laeuft]) {
          const ms = Date.now() - l.beginn, st = this.stand.get(l.key) || {};
          st.ersteMs = Math.max(st.ersteMs || 0, ms); st.folge = (st.folge || 0) + 1; this.stand.set(l.key, st);
          if (ms > 5000) this._sperre(l.key, 'antwortet nicht', Math.min(20 * MINUTE, 2 * MINUTE * st.folge));
          this._merkeTempo(l.key); this._zaehle(l.key, null, false); beende(l);
        }
        const st = this.stand.get(v.key) || {}, ms = Date.now() - v.beginn;
        st.ersteMs = st.ersteMs ? st.ersteMs * 0.6 + ms * 0.4 : ms; this.stand.set(v.key, st);
        if (v.a.ort === 'cloud') this._merkeTempo(v.key, 0);
        yield { art: 'modell', anbieter: v.a.id, anbieterName: v.a.name, modell: v.m.id, name: v.m.name, ort: v.a.ort, key: v.key, ersteMs: ms };
        let ok = false, verbrauch = null, gab = false, ende = '', neu = 0;
        try {
          for (let s = erstes; ;) {
            if (s.art === 'ende') {
              ok = true; verbrauch = s.verbrauch || { ein: tokensFuer(bedarf, v.m), aus: 0 };
              const w = this.stand.get(v.key) || {}; w.folge = 0; this.stand.set(v.key, w);
              this._ausKopf(v.m, v.key, s.kopf);
              yield { ...s, verbrauch, ms: Date.now() - v.beginn, key: v.key };
            } else {
              gab = true;
              if (s.art === 'text') { ende = (ende + s.text).slice(-2000); neu += s.text.length; if (neu > 150) { neu = 0; if (dreht(ende)) throw new AnbieterFehler('wirr', 'Es schrieb immer wieder dasselbe.'); } }
              yield s;
            }
            const n = await v.strom.next();
            if (n.done) break;
            s = n.value; if (v.a.eingebaut) this.lokal.beruehrt();
          }
          if (!ok) throw new AnbieterFehler('leer', 'Die Antwort brach ab.');
          this._zaehle(v.key, verbrauch, true); this.emit('stand');
          return;
        } catch (e) {
          if (e.name === 'AbortError' || (signal && signal.aborted)) { if (gab) this._zaehle(v.key, verbrauch, false); throw abbruch(); }
          if (ok) throw e; // Fehler beim Abnehmer, nicht beim Modell
          this._gescheitert(v, e, bedarf, fehler);
          yield { art: 'verwerfen', name: v.m.name, grund: fehler[fehler.length - 1].art, text: fehler[fehler.length - 1].text };
          if (fehler.length > 18) throw this._nichtsFrei([], fehler, bedarf);
        } finally { beende(v); }
      }
    } finally { for (const v of [...laeuft]) beende(v); }
  }

  _gescheitert(v, e, bedarf, fehler) {
    const f = e instanceof AnbieterFehler ? e : new AnbieterFehler('netz', e.message);
    if (!['netz', 'schluessel'].includes(f.art)) this._zaehle(v.key, null, false);
    this._verbuche(v.m, v.key, f, bedarf);
    fehler.push({ key: v.key, name: v.m.name, art: f.art, text: f.message });
  }

  // Groq und andere sagen in den Kopfzeilen, wie viel noch übrig ist.
  _ausKopf(m, key, kopf) {
    if (!kopf || !kopf.get) return;
    const rest = kopf.get('x-ratelimit-remaining-tokens'), wann = kopf.get('x-ratelimit-reset-tokens');
    const { sekunden } = require('./anbieter/gemeinsam');
    if (rest != null && Number(rest) < 1200 && wann) this._sperre(key, 'kurze Pause', Math.min(70000, sekunden(wann) || 20000));
  }

  _nichtsFrei(raus, fehler, bedarf) {
    const g = (x) => raus.filter((r) => r.grund === x);
    const schluessel = [...new Set([...g('schluessel').map((r) => r.m.anbieter), ...fehler.filter((f) => f.art === 'schluessel').map((f) => f.key.split('/')[0])])];
    let art = 'nichts', text;
    if (bedarf.quelle === 'laptop') {
      art = 'lokal';
      if (fehler.length) text = `Das Modell auf dem Laptop hat nicht geantwortet: ${fehler[0].text}`;
      else if (g('zu klein').length) { art = 'zu_gross'; text = 'Für das Modell auf dem Laptop ist das zu lang. Fang einen neuen Auftrag an oder stell auf „Cloud“ um.'; }
      else if (g('sieht keine Bilder').length) { art = 'bild'; text = 'Das Modell auf dem Laptop kann keine Bilder ansehen. Nimm das Bild heraus oder stell auf „Cloud“ um.'; }
      else text = raus.length ? 'Das Modell auf dem Laptop ist gerade nicht bereit. Versuch es gleich noch einmal.' : 'Auf dem Laptop ist noch kein Modell geladen.';
    }
    else if (!raus.length && !fehler.length) {
      const l = [...this.listen.values()].filter((x) => x.fehler);
      if (l.some((x) => x.fehler.art === 'schluessel')) { art = 'schluessel'; text = 'Der Schlüssel wird nicht angenommen. Leg einen neuen an und trag ihn unter „Modelle“ ein.'; }
      else if (l.length) { art = 'offline'; text = 'Keine Verbindung zu den Gratis-Modellen. Prüf das Internet, oder nimm das Modell auf dem Laptop.'; }
      else { art = 'einrichten'; text = 'Es ist noch kein Modell eingerichtet.'; }
    }
    else if (fehler.length && fehler.every((f) => f.art === 'netz')) { art = 'offline'; text = 'Keine Verbindung ins Internet. Mit einem Modell auf dem Laptop geht es auch ohne.'; }
    else if (bedarf.vertraulich && !fehler.length) { art = 'vertraulich'; text = 'Für vertrauliche Texte ist gerade kein passendes Modell frei. Nimm das Modell auf dem Laptop.'; }
    else if (schluessel.length && raus.every((r) => ['schluessel', 'kostet', 'aus'].includes(r.grund))) { art = 'schluessel'; text = `Der Schlüssel für ${schluessel.map((s) => anbieterVon(s).name).join(' und ')} wird nicht angenommen.`; }
    else if (g('sieht keine Bilder').length && !fehler.length && raus.every((r) => ['sieht keine Bilder', 'keine Werkzeuge', 'kostet', 'aus'].includes(r.grund))) { art = 'bild'; text = 'Keins deiner Modelle kann Bilder ansehen. Nimm das Bild heraus oder richte unter „Modelle“ Google AI Studio ein.'; }
    else if (g('zu klein').length && !g('kurze Pause').length && !g('überlastet').length) { art = 'zu_gross'; text = 'Der Auftrag ist für die freien Modelle gerade zu lang. Fang einen neuen Auftrag an oder nimm weniger Dateien dazu.'; }
    else {
      const bis = raus.filter((r) => r.bis && r.grund !== 'nicht gratis').sort((x, y) => x.bis - y.bis)[0];
      art = 'verbraucht'; text = `Alle Gratis-Modelle sind gerade belegt oder für heute aufgebraucht.${bis ? ` Das nächste ist ${wann(bis.bis)} wieder frei.` : ''}`;
    }
    const e = new AnbieterFehler(art, text, { versuche: fehler, schluessel }); return e;
  }

  // Für die Seite „Modelle“: alles, was der Nutzer über den Zustand wissen will.
  async uebersicht({ frisch = false } = {}) {
    const { ANBIETER } = require('./katalog'), h = this._heute(), jetzt = Date.now();
    return Promise.all(ANBIETER.map(async (a) => {
      const z = await this.zugang(a.id), modelle = z ? await this.modelleVon(a.id, { frisch }) : [];
      const l = this.listen.get(a.id), sp = this.sperre.get(a.id);
      return {
        id: a.id, name: a.name, ort: a.ort, kurz: a.kurz, daten: a.daten, liestMit: Boolean(a.liestMit), seite: a.seite || null, schritte: a.schritte || [], konto: Boolean(a.konto), dienst: Boolean(a.dienst), eingebaut: Boolean(a.eingebaut), freieAdresse: Boolean(a.freieAdresse),
        verbunden: Boolean(z), sperre: sp && sp.bis > jetzt ? sp : null, fehler: l && l.fehler ? { art: l.fehler.art || 'netz', text: l.fehler.message } : null,
        grenzen: a.grenzen || null, gemeinsam: Boolean(a.gemeinsam),
        modelle: modelle.map((m) => {
          const key = `${m.anbieter}/${m.id}`, s = this.stand.get(key) || {};
          return { ...m, key, aus: this.einstellung.aus.includes(key), sperre: s.bis > jetzt ? { bis: s.bis, grund: s.grund } : null, kostet: m.kostet || Boolean(s.kostet), ersteMs: s.ersteMs || null, heute: h[key] || null };
        })
      };
    }));
  }
}

// Manche Modelle verhaken sich und schreiben ohne Ende dasselbe (28.12.2026:
// Gemini 3 Flash Preview, tausende Nullen). Gesucht wird ein Stück bis 240
// Zeichen, das sich am Ende des Textes mindestens achtmal hintereinander wiederholt.
function dreht(t) {
  for (let p = 1; p <= 240; p++) {
    const n = Math.max(400, p * 8); if (n > t.length) return false;
    let i = t.length - n + p; while (i < t.length && t[i] === t[i - p]) i++;
    if (i === t.length) return true;
  }
  return false;
}

function wann(ms) {
  const d = ms - Date.now();
  if (d < 90000) return `in ${Math.max(1, Math.round(d / 1000))} Sekunden`;
  if (d < STUNDE) return `in ${Math.round(d / MINUTE)} Minuten`;
  return `um ${new Date(ms).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr`;
}

function warte(ms, signal) {
  return new Promise((ja, nein) => {
    const u = setTimeout(ja, ms);
    if (signal) signal.addEventListener('abort', () => { clearTimeout(u); nein(abbruch()); }, { once: true });
  });
}

module.exports = { Wechsler, tokenVon, schaetze, naechsterTag, tagVon, umfangVon, dreht };
