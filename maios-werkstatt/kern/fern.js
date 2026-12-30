'use strict';

// Der Weg von VS Code zur App: dieselben Handgriffe wie beim Wechsler, nur dass
// die Modelle, Schlüssel und das Laptop-Modell in der laufenden App stecken.
// Damit richtet Nevio alles einmal ein und hat es an beiden Stellen.
//
// Wo die App zu finden ist, schreibt sie beim Start in verbindung.json in ihren
// Datenordner. Läuft sie nicht, startet die Erweiterung sie ohne Fenster.

const fs = require('fs');
const os = require('os');
const pfad = require('path');
const { EventEmitter } = require('events');
const { spawn } = require('child_process');
const { AnbieterFehler, abbruch } = require('./anbieter/gemeinsam');

const NAME = 'Maios Werkstatt';

// Datenordner der App, wie Electron ihn anlegt.
function datenOrdner(umgebung = process.env) {
  if (umgebung.WERKSTATT_ORDNER) return umgebung.WERKSTATT_ORDNER;
  if (process.platform === 'win32') return pfad.join(umgebung.APPDATA || pfad.join(os.homedir(), 'AppData', 'Roaming'), NAME);
  if (process.platform === 'darwin') return pfad.join(os.homedir(), 'Library', 'Application Support', NAME);
  return pfad.join(umgebung.XDG_CONFIG_HOME || pfad.join(os.homedir(), '.config'), NAME);
}

class FernWechsler extends EventEmitter {
  // starten: false schaltet das Starten der App im Hintergrund ab (Tests)
  constructor({ daten = datenOrdner(), starten = true } = {}) { super(); this.daten = daten; this.starten = starten; this.einstellung = {}; this.listen = new Map(); this._v = null; }

  _lies() { try { const v = JSON.parse(fs.readFileSync(pfad.join(this.daten, 'verbindung.json'), 'utf8')); return v && v.schluessel ? v : null; } catch { return null; } }
  // Ist die App auf diesem Rechner eingerichtet?
  get vorhanden() { const v = this._lies(); return Boolean(v && (v.programm ? fs.existsSync(v.programm) : v.port)); }

  async _lebt(v, ms = 1500) {
    if (!v || !v.port) return false;
    try {
      const a = await fetch(`http://127.0.0.1:${v.port}/werkstatt/ruf`, { method: 'POST', headers: this._kopf(v), body: '{"befehl":"da"}', signal: AbortSignal.timeout(ms) });
      return a.ok;
    } catch { return false; }
  }
  _kopf(v) { return { 'content-type': 'application/json', authorization: `Bearer ${v.schluessel}` }; }

  // → { port, schluessel } oder ein Fehler, den man lesen kann
  async verbinde({ starten = this.starten, signal } = {}) {
    const v = this._lies();
    if (this._v && this._v.port === (v && v.port) && Date.now() - this._v.um < 5000) return this._v;
    if (await this._lebt(v)) return this._gefunden(v);
    if (!v || !v.programm || !starten || !fs.existsSync(v.programm)) throw new AnbieterFehler('app', v ? 'Die App „Maios Werkstatt“ läuft nicht.' : 'Die App „Maios Werkstatt“ ist auf diesem Rechner nicht eingerichtet.');
    if (!this._startet) this._startet = this._starteApp(v).finally(() => { this._startet = null; });
    const p = this._startet;
    return signal ? Promise.race([p, new Promise((_, nein) => { if (signal.aborted) nein(abbruch()); signal.addEventListener('abort', () => nein(abbruch()), { once: true }); })]) : p;
  }
  _gefunden(v) { const neu = !this._v; this._v = { ...v, um: Date.now() }; if (neu) this.emit('stand'); return this._v; }
  async verbunden() { try { await this.verbinde({ starten: false }); return true; } catch { this._v = null; return false; } }

  async _starteApp(v) {
    const env = { ...process.env }; delete env.ELECTRON_RUN_AS_NODE; delete env.VSCODE_PID;
    const k = spawn(v.programm, [...(v.zusatz || []), '--hintergrund'], { detached: true, stdio: 'ignore', windowsHide: true, env });
    k.on('error', () => {}); k.unref();
    for (let i = 0; i < 80; i++) {
      await new Promise((r) => setTimeout(r, 300));
      const n = this._lies(); if (await this._lebt(n, 800)) return this._gefunden(n);
    }
    throw new AnbieterFehler('app', 'Die App „Maios Werkstatt“ ließ sich nicht starten. Öffne sie einmal von Hand.');
  }

  // Einen Befehl der App rufen (Liste in app/haupt.js, „rufe“)
  async ruf(befehl, args = {}, { signal, starten } = {}) {
    const v = await this.verbinde({ signal, ...(starten === undefined ? {} : { starten }) });
    const a = await fetch(`http://127.0.0.1:${v.port}/werkstatt/ruf`, { method: 'POST', headers: this._kopf(v), body: JSON.stringify({ befehl, args }), signal });
    const d = await a.json().catch(() => ({}));
    if (!a.ok) throw new AnbieterFehler((d.error && d.error.type) || 'programm', (d.error && d.error.message) || `HTTP ${a.status}`);
    return d.ergebnis;
  }

  async *frage(anfrage, bedarf = {}) {
    const { signal } = anfrage, v = await this.verbinde({ signal });
    const inhalt = anfrage.fuer ? { gross: anfrage.fuer('gross'), klein: anfrage.fuer('klein') } : { gross: { system: anfrage.system, nachrichten: anfrage.nachrichten, werkzeuge: anfrage.werkzeuge } };
    let a;
    try {
      a = await fetch(`http://127.0.0.1:${v.port}/werkstatt/frage`, { method: 'POST', headers: this._kopf(v), body: JSON.stringify({ inhalt, bedarf, denken: anfrage.denken, maxTokens: anfrage.maxTokens }), signal });
    } catch (e) { if (signal && signal.aborted) throw abbruch(); this._v = null; throw new AnbieterFehler('app', 'Die App „Maios Werkstatt“ antwortet nicht mehr.'); }
    if (!a.ok) { const d = await a.json().catch(() => ({})); throw new AnbieterFehler('app', (d.error && d.error.message) || `HTTP ${a.status}`); }
    const leser = a.body.getReader(), text = new TextDecoder(); let rest = '', ende = false;
    try {
      for (;;) {
        let s; try { s = await leser.read(); } catch (e) { if (signal && signal.aborted) throw abbruch(); this._v = null; throw new AnbieterFehler('app', 'Die App „Maios Werkstatt“ wurde beendet.'); }
        if (s.done) break;
        rest += text.decode(s.value, { stream: true });
        const z = rest.split('\n'); rest = z.pop();
        for (const t of z) {
          if (!t) continue; const o = JSON.parse(t);
          if (o.art === 'puls') continue;
          if (o.art === 'fehler') throw new AnbieterFehler(o.fehler.art, o.fehler.text, { versuche: o.fehler.versuche || [], schluessel: o.fehler.schluessel || [] });
          if (o.art === 'ende') ende = true;
          yield o;
        }
      }
      if (signal && signal.aborted) throw abbruch();
      if (!ende) throw new AnbieterFehler('app', 'Die App „Maios Werkstatt“ hat die Antwort abgebrochen.');
    } finally { leser.cancel().catch(() => {}); }
  }

  waerme(inhalt, bedarf) { return this.ruf('waerme', { inhalt, bedarf }, { starten: false }); }
  vergiss(gespraech) { return this.ruf('vergiss', { gespraech }, { starten: false }); }
  async uebersicht(o = {}) { return (await this.ruf('modelle', o)).anbieter; }
  async alle() { return (await this.uebersicht()).flatMap((a) => a.modelle.filter((m) => !m.aus)); }
  async modelleVon(id, o) { const a = (await this.uebersicht(o)).find((x) => x.id === id); return a ? a.modelle : []; }
  schluesselNeu() { /* macht die App */ }
}

module.exports = { FernWechsler, datenOrdner, NAME };
