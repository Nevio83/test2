'use strict';

// Modelle auf dem eigenen Rechner. Die Werkstatt bringt llama-server mit
// (llama.cpp, MIT-Lizenz) und startet ihn erst, wenn er gebraucht wird. Nach
// ein paar Minuten Ruhe endet er wieder und gibt den Arbeitsspeicher frei.
// Er hört nur auf 127.0.0.1 und nur mit einem Schlüssel, der bei jedem Start
// neu gewürfelt wird.
//
// Die Modelldateien kommen einmalig von huggingface.co, feste Fassung mit
// Prüfsumme. Gemma liegt auf dem Laptop schon, wenn Maios Studio den
// Texthelfer geladen hat: dann wird diese Datei mitbenutzt.

const fs = require('fs');
const fsp = fs.promises;
const os = require('os');
const pfad = require('path');
const net = require('net');
const crypto = require('crypto');
const { spawn, execFile } = require('child_process');
const { AnbieterFehler, abbruch } = require('./anbieter/gemeinsam');

const hf = (repo, stand, datei) => `https://huggingface.co/${repo}/resolve/${stand}/${datei}`;

// ram: so viel Arbeitsspeicher sollte frei sein. Werte gemessen, siehe README.
const MODELLE = [
  {
    id: 'gemma-4-e4b', name: 'Gemma 4 E4B', firma: 'Google', lizenz: 'Apache 2.0', datei: 'gemma-4-E4B-it-qat-UD-Q4_K_XL.gguf', groesse: 4215695776,
    sha: 'df0fd4ee07072c607c29a0a1cb4f98918426cca12f45a2776bdd6ee6d09a4de3', url: hf('unsloth/gemma-4-E4B-it-qat-GGUF', '8c5a9e4fd5482e2be20fe0bf013b4c262a8f4265', 'gemma-4-E4B-it-qat-UD-Q4_K_XL.gguf'),
    kurz: 'Schreibt das beste Deutsch der kleinen Modelle. Gut für Texte und Fragen, beim Programmieren nur für kleine Änderungen.',
    fremd: ['Maios Studio/texthelfer', 'maios-studio/texthelfer'], ram: 5.5, code: 36, text: 60, tempo: 28,
    rumpf: { temperature: 0.5, top_p: 0.95, top_k: 64, chat_template_kwargs: { enable_thinking: false } }
  },
  {
    id: 'ling-3.0-tiny', name: 'Ling 3.0 Tiny', firma: 'inclusionAI', lizenz: 'MIT', datei: 'Ling-3.0-tiny-Q4_K_M.gguf', groesse: 4823894944,
    sha: '246d67d45f5b0c7447ca0ce0bdb8b46b8a47b593c5068635dc16422c051d7be9', url: hf('inclusionAI/Ling-3.0-tiny-GGUF', '01b850e29ed5b44e2b810160ff980a9bb353296f', 'Ling-3.0-tiny-Q4_K_M.gguf'),
    kurz: 'Das schnellste. Findet Stellen und erklärt Code, macht bei Änderungen öfter Fehler.', ram: 6, code: 38, text: 48, tempo: 45,
    // Mit umgepackten Gewichten bricht diese Fassung von llama.cpp beim Laden ab.
    schalter: ['--no-repack'], rumpf: { temperature: 0.4, top_p: 0.95, top_k: 20, chat_template_kwargs: { enable_thinking: false } }
  },
  {
    id: 'minicpm5-15b', name: 'MiniCPM5 15B', firma: 'OpenBMB', lizenz: 'Apache 2.0', datei: 'MiniCPM5-15B-A2.5B-Q4_0.gguf', groesse: 8647267616,
    sha: '61b70d0e2d66b7c03164c2a82e36f419f6266df713696b0c12d2cb5cc73e3af4', url: hf('bartowski/MiniCPM5-15B-A2.5B-GGUF', '8af4eab0f09d09d81cfcaaa5b6e6b85be3ee128a', 'MiniCPM5-15B-A2.5B-Q4_0.gguf'),
    kurz: 'Programmiert von den dreien am besten. Braucht viel Platz und 16 GB Arbeitsspeicher.', ram: 9.5, code: 56, text: 62, tempo: 22,
    rumpf: { temperature: 0.5, top_p: 0.8, top_k: 20, min_p: 0, chat_template_kwargs: { enable_thinking: false } }
  }
];

const GB = 1e9;
const gb = (n) => `${(n / GB).toFixed(1).replace('.', ',')} GB`;

class Lokal {
  // programm: Ordner mit llama-server · daten: Ordner für Modelle · fremdOrdner: %APPDATA%
  constructor({ programm, daten, fremdOrdner = null, holer = fetch, melde = () => {}, ruheMs = 5 * 60000, kontext = 16384, extra = [] }) {
    Object.assign(this, { programm, daten, fremdOrdner, holer, melde, ruheMs, kontext });
    this.liste = [...MODELLE, ...extra];
    this.server = null; this.laedt = null; this.stand = {}; this.zuletzt = 0;
  }

  modell(id) { return this.liste.find((m) => m.id === id) || null; }

  // Wo liegt die Datei? Eigener Ordner oder bei Maios Studio.
  ort(m) {
    if (m.pfad) return fs.existsSync(m.pfad) ? m.pfad : null;
    const orte = [pfad.join(this.daten, m.datei), ...(m.fremd || []).map((f) => (this.fremdOrdner ? pfad.join(this.fremdOrdner, ...f.split('/'), m.datei) : null))].filter(Boolean);
    for (const o of orte) { try { if (fs.statSync(o).size === m.groesse) return o; } catch { /* nicht da */ } }
    return null;
  }

  verfuegbar() { return Boolean(this.programm && fs.existsSync(this.exe)); }
  get exe() { return pfad.join(this.programm || '', process.platform === 'win32' ? 'llama-server.exe' : 'llama-server'); }

  // Für den Wechsler: alle Modelle, die jetzt benutzbar sind.
  modelle() {
    if (!this.verfuegbar()) return [];
    return this.liste.filter((m) => this.ort(m)).map((m) => ({
      anbieter: 'laptop', id: m.id, name: m.name, code: m.code || 30, text: m.text || 40, tempo: m.tempo || 25, bekannt: true, kostet: false,
      kontext: this.kontext, ausgabe: 1800, ausgabeLang: 6000, werkzeuge: true, bild: false
    })).sort((a, b) => b.code - a.code);
  }

  uebersicht() {
    const frei = this._frei();
    return {
      verfuegbar: this.verfuegbar(), laeuft: this.server ? this.server.id : null, startet: Boolean(this.server && !this.server.bereit), speicher: { gesamt: os.totalmem(), frei: os.freemem() }, platte: frei,
      modelle: this.liste.map((m) => {
        const ort = this.ort(m), teil = this._teil(m);
        return {
          id: m.id, name: m.name, firma: m.firma, lizenz: m.lizenz, groesse: m.groesse, kurz: m.kurz, ram: m.ram, eigen: Boolean(m.pfad),
          da: Boolean(ort), ausStudio: Boolean(ort && !m.pfad && !ort.startsWith(this.daten)), teil, laedt: this.laedt && this.laedt.id === m.id ? { ...this.laedt.stand } : null,
          fehler: this.stand[m.id] || null, passt: frei == null || frei - (m.groesse - teil) > 2 * GB, danach: frei == null ? null : frei - (m.groesse - teil), genugRam: os.totalmem() / GB > m.ram + 4
        };
      })
    };
  }

  _teil(m) { try { return fs.statSync(pfad.join(this.daten, `${m.datei}.teil`)).size; } catch { return 0; } }
  _frei() { try { let o = this.daten; while (!fs.existsSync(o)) o = pfad.dirname(o); const s = fs.statfsSync(o); return s.bavail * s.bsize; } catch { return null; } }

  // ── Laden ────────────────────────────────────────────────────────────
  async lade(id) {
    const m = this.modell(id);
    if (!m || this.laedt || this.ort(m)) return;
    const ab = new AbortController();
    this.laedt = { id, ab, stand: { geladen: this._teil(m), gesamt: m.groesse, sekunden: null } }; delete this.stand[id]; this.melde();
    try { await this._hole(m, ab.signal); } catch (e) {
      if (!ab.signal.aborted) this.stand[id] = e.klartext || 'Der Download ist abgebrochen. Prüf das Internet und mach dann weiter.';
    } finally { this.laedt = null; this.melde(); }
  }
  halt() { if (this.laedt) this.laedt.ab.abort(); }

  async _hole(m, signal) {
    const ziel = pfad.join(this.daten, m.datei), teil = `${ziel}.teil`;
    await fsp.mkdir(this.daten, { recursive: true });
    let summe = crypto.createHash('sha256'), n = 0, versuch = 0, gemeldet = 0;
    if (fs.existsSync(teil)) for await (const s of fs.createReadStream(teil)) { if (signal.aborted) throw abbruch(); summe.update(s); n += s.length; }
    const frei = this._frei();
    if (frei != null && frei - (m.groesse - n) < 2 * GB) throw Object.assign(new Error('voll'), { klartext: `Zu wenig Platz auf der Festplatte: ${m.name} braucht noch ${gb(m.groesse - n)}, frei sind ${gb(frei)}. 2 GB sollen für Windows übrig bleiben.` });
    const datei = await fsp.open(teil, 'a'); let tempo = [[Date.now(), n]];
    try {
      while (n < m.groesse) {
        const zu = new AbortController(), stopp = () => zu.abort(); signal.addEventListener('abort', stopp, { once: true });
        let uhr = setTimeout(stopp, 30000);
        try {
          const a = await this.holer(m.url, { headers: n ? { Range: `bytes=${n}-` } : {}, signal: zu.signal });
          if (!a.ok || !a.body) throw new Error(`HTTP ${a.status}`);
          if (n && a.status !== 206) { await fsp.truncate(teil, 0); summe = crypto.createHash('sha256'); n = 0; tempo = []; }
          for await (const s of a.body) {
            clearTimeout(uhr); uhr = setTimeout(stopp, 30000);
            if (n + s.length > m.groesse) throw Object.assign(new Error('zu groß'), { klartext: 'Die Datei im Internet passt nicht mehr zur App.' });
            await datei.write(s); summe.update(s); n += s.length; versuch = 0;
            const t = Date.now(); if (t - gemeldet < 300) continue; gemeldet = t;
            tempo.push([t, n]); while (tempo.length > 60) tempo.shift();
            const [t0, n0] = tempo[0];
            this.laedt.stand = { geladen: n, gesamt: m.groesse, sekunden: t - t0 > 3000 && n > n0 ? Math.round((m.groesse - n) / ((n - n0) / (t - t0)) / 1000) : null };
            this.melde();
          }
          if (n < m.groesse) throw new Error('zu früh zu Ende');
        } catch (e) {
          if (signal.aborted || e.klartext || ['ENOSPC', 'EACCES', 'EPERM'].includes(e.code) || ++versuch > 8) throw e;
          await new Promise((r) => { const u = setTimeout(r, Math.min(30000, 1000 * 2 ** versuch)); signal.addEventListener('abort', () => { clearTimeout(u); r(); }, { once: true }); });
          if (signal.aborted) throw abbruch();
        } finally { clearTimeout(uhr); signal.removeEventListener('abort', stopp); }
      }
    } finally { await datei.close(); }
    if (summe.digest('hex') !== m.sha) { await fsp.rm(teil, { force: true }); throw Object.assign(new Error('Prüfsumme'), { klartext: 'Die Datei kam beschädigt an. Bitte noch einmal laden.' }); }
    await fsp.rename(teil, ziel);
  }

  // Löscht nur, was die Werkstatt selbst geladen hat.
  async entferne(id) {
    const m = this.modell(id); if (!m || m.pfad) return;
    if (this.laedt && this.laedt.id === id) this.halt();
    if (this.server && this.server.id === id) await this.beende();
    for (const d of [m.datei, `${m.datei}.teil`]) await fsp.rm(pfad.join(this.daten, d), { force: true, maxRetries: 20, retryDelay: 150 }).catch(() => {});
    delete this.stand[id]; this.melde();
  }

  // ── Laufen lassen ────────────────────────────────────────────────────
  // Gibt { basis, schluessel, eigen } zurück, sobald das Modell bereit ist.
  async starte(id, { signal, melde = () => {} } = {}) {
    const m = this.modell(id), datei = m && this.ort(m);
    if (!datei) throw new AnbieterFehler('weg', 'Das Modell liegt nicht mehr auf diesem Rechner.');
    this.zuletzt = Date.now();
    if (this.server && this.server.id !== id) await this.beende();
    if (!this.server) this.server = this._starte(m, datei);
    const s = this.server;
    if (!s.bereit) melde({ art: 'startet', name: m.name });
    await (signal ? Promise.race([s.fertig, new Promise((_, nein) => signal.addEventListener('abort', () => nein(abbruch()), { once: true }))]) : s.fertig);
    this.beruehrt(); this._ruhe();
    return { basis: `http://127.0.0.1:${s.port}/v1`, schluessel: s.schluessel, eigen: { rumpf: { ...m.rumpf, cache_prompt: true, return_progress: true } }, temperatur: undefined };
  }

  _starte(m, datei) {
    const s = { id: m.id, bereit: false, schluessel: crypto.randomBytes(24).toString('hex'), letztes: '', ende: false };
    s.fertig = (async () => {
      s.port = await freierPort();
      const grafik = await this._grafik();
      // Rechnen, nicht warten: echte Kerne zählen, Hyperthreading bremst hier nur.
      const kerne = Math.max(2, Math.min(16, Math.ceil(os.cpus().length / (os.cpus().length > 2 ? 2 : 1))));
      const args = ['-m', datei, '--host', '127.0.0.1', '--port', String(s.port), '-c', String(m.kontext || this.kontext), '-np', '1', '-t', String(kerne), '--jinja', '--no-ui', '--cache-ram', '400', // gelesene Gespräche, sonst bis 8 GB
        '-b', '256', // So oft sagt es, wie weit es mit dem Lesen ist. Mit 2048 stand auf dem Laptop eine Minute lang 0 % da. Kostet 3 % Tempo.
        '--api-key', s.schluessel, ...(grafik ? [] : ['--device', 'none', '-ngl', '0']), ...(m.schalter || [])];
      s.p = spawn(this.exe, args, { cwd: this.programm, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, LD_LIBRARY_PATH: this.programm } });
      const merke = (d) => { s.letztes = (s.letztes + d).slice(-4000); };
      s.p.stdout.on('data', merke); s.p.stderr.on('data', merke);
      const tot = new Promise((_, nein) => {
        s.p.on('error', (e) => nein(e)); s.p.on('exit', (c) => { s.ende = true; if (this.server === s) { this.server = null; this.melde(); } nein(new Error(`beendet mit ${c}`)); });
      });
      tot.catch(() => {});
      const start = Date.now();
      try {
        for (;;) {
          const ok = await Promise.race([gesund(s.port), tot]);
          if (ok) break;
          if (Date.now() - start > 300000) throw new Error('Zeitüberschreitung');
          await Promise.race([new Promise((r) => setTimeout(r, 400)), tot]);
        }
      } catch (e) {
        if (!s.ende) s.p.kill(); if (this.server === s) this.server = null;
        const speicher = /alloc|memory|bad_alloc|failed to (load|fit)/i.test(s.letztes) || os.freemem() / GB < 1.5;
        throw new AnbieterFehler('lokal', speicher ? `Für ${m.name} ist zu wenig Arbeitsspeicher frei. Schließ den Browser oder andere große Programme und versuch es noch einmal.` : `${m.name} ließ sich nicht starten (${e.message}).`, { roh: s.letztes });
      }
      s.bereit = true; this.melde();
    })();
    s.fertig.catch(() => {});
    return s;
  }

  // Nur eine echte Grafikkarte hilft. Die eingebaute von Intel ist langsamer als der Prozessor.
  async _grafik() {
    if (this._karte !== undefined) return this._karte;
    this._karte = await new Promise((r) => execFile(this.exe, ['--list-devices'], { cwd: this.programm, timeout: 20000, windowsHide: true, env: { ...process.env, LD_LIBRARY_PATH: this.programm } }, (e, aus, err) => {
      const t = `${aus || ''}\n${err || ''}`;
      const k = [...t.matchAll(/^\s*(\w+\d+):\s*(.+?)\s*\((\d+)\s*MiB/gm)].filter((x) => !/intel|iris|uhd|radeon\(tm\) graphics|vega|llvmpipe|swiftshader|microsoft/i.test(x[2]) && Number(x[3]) > 3500);
      r(k.length ? { name: k[0][2], speicher: Number(k[0][3]) } : null);
    }));
    return this._karte;
  }

  // Beendet sich, wenn ruheMs lang nichts zu tun war. Jedes Stück einer Antwort zählt als Arbeit: Eine ganze
  // Datei zu schreiben, dauert auf dem Laptop auch einmal zehn Minuten.
  _ruhe() {
    clearTimeout(this.uhr); const rest = this.zuletzt + this.ruheMs - Date.now(); if (rest <= 0) { this.beende(); return; }
    this.uhr = setTimeout(() => this._ruhe(), rest); if (this.uhr.unref) this.uhr.unref();
  }
  beruehrt() { this.zuletzt = Date.now(); }

  async beende() {
    const s = this.server; this.server = null; clearTimeout(this.uhr);
    if (!s || !s.p || s.ende) { this.melde(); return; }
    await new Promise((r) => { const u = setTimeout(() => { try { s.p.kill('SIGKILL'); } catch { /* schon weg */ } r(); }, 4000); s.p.once('exit', () => { clearTimeout(u); r(); }); s.p.kill(); });
    this.melde();
  }
}

function freierPort() {
  return new Promise((ja, nein) => { const s = net.createServer(); s.unref(); s.on('error', nein); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ja(port)); }); });
}
async function gesund(port) {
  try { const a = await fetch(`http://127.0.0.1:${port}/health`, { signal: AbortSignal.timeout(2000) }); return a.ok; } catch { return false; }
}

module.exports = { Lokal, MODELLE, freierPort, gb };
