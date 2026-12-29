'use strict';

// Die Vorschau: der Shop aus dem Projektordner, so wie er gerade ist, ohne
// Zugangsdaten und nur auf diesem Rechner. Davor steht ein kleines Tor, das
// drei Dinge tut: Es lässt die Seite im Fenster der Werkstatt zu, es legt ein
// Hilfsskript dazu (Element antippen, Fehler melden), und wenn der Shop nicht
// startet, sagt es warum.
//
// Lässt sich der Server nicht starten, weil node_modules fehlt oder es ein
// anderes Projekt ist, liefert das Tor die Dateien selbst aus.

const http = require('http');
const fs = require('fs');
const net = require('net');
const pfad = require('path');
const { EventEmitter } = require('events');
const { spawn } = require('child_process');
const { saubereUmgebung, istGeheim } = require('./schutz');
const { darfSchreiben, gesperrt } = require('./ort');
const { HILFE } = require('./vorschau-hilfe');
const { VORHER, alsDatei, notiere } = require('./nachsehen');

const ART = {
  html: 'text/html; charset=utf-8', htm: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8',
  webmanifest: 'application/manifest+json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', ico: 'image/x-icon', avif: 'image/avif',
  woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', mp4: 'video/mp4', webm: 'video/webm', mp3: 'audio/mpeg', txt: 'text/plain; charset=utf-8', xml: 'application/xml', pdf: 'application/pdf'
};
// Fester Wunsch-Port: nur so merkt sich die Seite Warenkorb und Cookie-Wahl.
const TOR = 41730;

class Vorschau extends EventEmitter {
  constructor({ projekt }) { super(); this.projekt = projekt; this.tor = null; this.kind = null; this.art = null; this.adresse = null; this.meldung = null; this.ausgabe = ''; this._graph = null; this.alt = null; }

  stand() { return { laeuft: Boolean(this.tor), adresse: this.adresse, art: this.art, meldung: this.meldung, startet: Boolean(this._startet && !this.tor) }; }

  starte() {
    if (this.tor) return Promise.resolve(this.stand());
    if (!this._startet) this._startet = this._starte().finally(() => { this._startet = null; this.emit('stand', this.stand()); });
    return this._startet;
  }

  async _starte() {
    this.meldung = null; this.art = 'dateien';
    if (this._hatServer()) { const ok = await this._starteServer(); this.art = ok ? 'server' : 'kaputt'; }
    this.tor = http.createServer((q, a) => this._bediene(q, a));
    this.tor.on('clientError', (e, s) => s.destroy());
    const port = await horche(this.tor, TOR);
    this.adresse = `http://127.0.0.1:${port}`;
    return this.stand();
  }

  _hatServer() {
    const o = this.projekt.ordner;
    return fs.existsSync(pfad.join(o, 'server.js')) && fs.existsSync(pfad.join(o, 'node_modules', 'express'));
  }

  // Startet server.js des Projekts mit einem freien Port und ohne .env. alt: mit diesen Dateien in ihrem alten Stand
  async _starteServer(alt = null) {
    const port = await freierPort(), zettel = alt && notiere(alt, this.projekt.ordner);
    const hook = require.resolve('./ohne-zugang.js').replace(/\\/g, '/').replace('app.asar/', 'app.asar.unpacked/');
    const env = { ...saubereUmgebung(), PORT: String(port), HOST: '127.0.0.1', NODE_ENV: 'development', NODE_OPTIONS: `--require "${hook}"`, ELECTRON_RUN_AS_NODE: '1', ...(zettel ? { WERKSTATT_ALT: zettel } : {}) };
    this.ausgabe = ''; this.innen = port;
    const kind = spawn(process.execPath, ['server.js'], { cwd: this.projekt.ordner, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    this.kind = kind;
    if (zettel) kind.once('exit', () => fs.rmSync(zettel, { force: true }));
    let aus = false;
    const merke = (d) => { this.ausgabe = (this.ausgabe + d).slice(-20000); };
    kind.stdout.on('data', merke); kind.stderr.on('data', merke);
    kind.on('error', (e) => { aus = true; merke(e.message); });
    kind.on('exit', () => {
      aus = true;
      if (this.kind === kind) { this.kind = null; if (this.tor && this.art === 'server') { this.art = 'kaputt'; this.meldung = grundAus(this.ausgabe); this.emit('stand', this.stand()); } }
    });
    // Der allererste Start dauerte auf Nevios Laptop schon rund 25 Sekunden.
    for (const bis = Date.now() + 90000; Date.now() < bis && !aus;) {
      if (await erreichbar(port)) { this.meldung = null; return true; }
      await new Promise((r) => setTimeout(r, 200));
    }
    this.meldung = darfSchreiben(this.projekt.ordner) ? grundAus(this.ausgabe) || 'Der Shop hat nicht geantwortet.' : `${gesperrt(this.projekt.ordner).message} Darum startet auch die Vorschau nicht.`;
    if (!aus) kind.kill();
    if (this.kind === kind) this.kind = null;
    return false;
  }

  async neuStarten(alt = null) {
    if (!this.tor) return this.starte();
    if (this._neu) return this._neu;
    this._neu = (async () => {
      await this._beendeKind();
      if (this._hatServer()) this.art = (await this._starteServer(alt)) ? 'server' : 'kaputt';
      this.emit('stand', this.stand()); return this.stand();
    })().finally(() => { this._neu = null; });
    return this._neu;
  }

  // Nach einer Änderung: Server-Datei → neu starten, sonst reicht Neuladen.
  async geaendert(dateien) {
    if (this._startet) await this._startet; // Was sich während des Starts ändert, hat der Shop vielleicht noch alt gelesen
    if (!this.tor) return;
    if (this.art === 'kaputt' || (this.art === 'server' && dateien.some((d) => this._istServerDatei(d)))) { this._graph = null; await this.neuStarten(); }
    this.emit('neu', dateien);
  }

  // Solange los() läuft, bekommt der Blick aufs Handy die genannten Dateien so, wie sie vorher waren. Alle anderen sehen den neuen Stand.
  async mitAltem(alt, los) { this.alt = alt; try { return await los(); } finally { this.alt = null; } }
  _alterStand(q, a) {
    if (!this.alt || !String(q.headers['user-agent'] || '').endsWith(VORHER)) return false;
    const rel = alsDatei(q.url), t = this.alt.get(rel); if (t === undefined) return false;
    const html = /\.html?$/i.test(rel); a.writeHead(t === null ? 404 : 200, { 'content-type': ART[(/\.(\w+)$/.exec(rel) || [])[1]] || 'application/octet-stream', 'cache-control': 'no-store' });
    a.end(t === null ? '' : html ? mitHilfe(t) : t); return true;
  }
  // Wartet, bis der Shop da ist oder feststeht, dass er nicht startet. false: Es dauert zu lange.
  async bereit(ms = 45000) {
    this.starte().catch(() => {});
    for (const bis = Date.now() + ms; Date.now() < bis; await new Promise((r) => { setTimeout(r, 60); })) if (this.tor && !this._startet && !this._neu) return true;
    return false;
  }
  betrifftServer(dateien) { return this._hatServer() && dateien.some((d) => this._istServerDatei(d)); }

  _istServerDatei(rel) {
    if (!this._graph) {
      this._graph = new Set(); const offen = ['server.js'];
      while (offen.length) {
        const d = offen.pop(); if (this._graph.has(d)) continue; this._graph.add(d);
        let t; try { t = this.projekt.leseGanz(d).text; } catch { continue; }
        for (const m of t.matchAll(/require\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g)) {
          const z = pfad.posix.join(pfad.posix.dirname(d), m[1]);
          for (const k of [z, `${z}.js`, `${z}.json`, `${z}/index.js`]) if (this.projekt.gibtEs(k) && /\.(js|json)$/.test(k)) { offen.push(k); break; }
        }
      }
    }
    return this._graph.has(rel) && !/\.html?$/.test(rel);
  }

  // ── Das Tor ──────────────────────────────────────────────────────────
  _bediene(q, a) {
    const host = String(q.headers.host || '');
    if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)) { a.writeHead(403); return a.end(); }
    if (q.url.startsWith('/__werkstatt/')) {
      if (q.url.startsWith('/__werkstatt/hilfe.js')) { a.writeHead(200, { 'content-type': ART.js, 'cache-control': 'no-store' }); return a.end(HILFE); }
      a.writeHead(404); return a.end();
    }
    if (this._alterStand(q, a)) return undefined;
    if (this.art === 'server') return this._weiter(q, a);
    if (this.art === 'kaputt') return this._kaputt(q, a);
    return this._datei(q, a);
  }

  _weiter(q, a) {
    const kopf = { ...q.headers, host: `127.0.0.1:${this.innen}`, 'accept-encoding': 'identity' };
    if (kopf.origin) kopf.origin = `http://127.0.0.1:${this.innen}`;
    if (kopf.referer) kopf.referer = kopf.referer.replace(/^https?:\/\/[^/]+/, `http://127.0.0.1:${this.innen}`);
    const r = http.request({ host: '127.0.0.1', port: this.innen, path: q.url, method: q.method, headers: kopf }, (z) => {
      const k = { ...z.headers };
      delete k['x-frame-options']; delete k['strict-transport-security'];
      for (const n of ['content-security-policy', 'content-security-policy-report-only']) if (k[n]) k[n] = k[n].split(';').filter((t) => !/^\s*(frame-ancestors|upgrade-insecure-requests|report-uri|report-to)\b/.test(t)).join(';');
      if (k.location) k.location = k.location.replace(`http://127.0.0.1:${this.innen}`, '');
      if (!/text\/html/.test(k['content-type'] || '') || q.method === 'HEAD') { a.writeHead(z.statusCode, k); z.pipe(a); return; }
      const teile = []; z.on('data', (d) => teile.push(d)); z.on('end', () => {
        const t = Buffer.from(mitHilfe(Buffer.concat(teile).toString('utf8')));
        delete k['content-length']; delete k.etag; delete k['last-modified']; k['cache-control'] = 'no-store'; k['content-length'] = t.length;
        a.writeHead(z.statusCode, k); a.end(t);
      });
    });
    r.on('error', () => { if (!a.headersSent) a.writeHead(502, { 'content-type': ART.html }); a.end(seite('Der Shop antwortet gerade nicht.', 'Er startet vielleicht noch. Lade die Vorschau gleich noch einmal.')); });
    q.pipe(r);
  }

  _kaputt(q, a) {
    if (!/text\/html/.test(q.headers.accept || '')) { a.writeHead(503); return a.end(); }
    a.writeHead(503, { 'content-type': ART.html, 'cache-control': 'no-store' });
    a.end(seite('Der Shop startet nicht.', this.meldung || ''));
  }

  _datei(q, a) {
    if (q.method !== 'GET' && q.method !== 'HEAD') { a.writeHead(405); return a.end(); }
    let p; try { p = decodeURIComponent(q.url.split(/[?#]/)[0]); } catch { a.writeHead(400); return a.end(); }
    let d; try { d = this.projekt.aufloesen(p.replace(/^\/+/, '') || 'index.html'); } catch { a.writeHead(403); return a.end(); }
    if (istGeheim(d.rel) || /(^|\/)(\.git|node_modules)(\/|$)/.test(d.rel)) { a.writeHead(404); return a.end(); }
    let s; try { s = fs.statSync(d.voll); if (s.isDirectory()) { d = this.projekt.aufloesen(`${d.rel ? `${d.rel}/` : ''}index.html`); s = fs.statSync(d.voll); } } catch {
      a.writeHead(404, { 'content-type': ART.html }); return a.end(seite('Diese Seite gibt es nicht.', p));
    }
    const art = ART[(/\.(\w+)$/.exec(d.rel) || [])[1]] || 'application/octet-stream';
    if (/text\/html/.test(art)) { const t = Buffer.from(mitHilfe(fs.readFileSync(d.voll, 'utf8'))); a.writeHead(200, { 'content-type': art, 'cache-control': 'no-store', 'content-length': t.length }); return a.end(q.method === 'HEAD' ? undefined : t); }
    // Videos springen nur, wenn der Server Teilstücke kann.
    const b = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || '');
    if (b && (b[1] || b[2])) {
      const von = b[1] ? Number(b[1]) : Math.max(0, s.size - Number(b[2])), bis = b[1] && b[2] ? Math.min(Number(b[2]), s.size - 1) : s.size - 1;
      if (von > bis) { a.writeHead(416, { 'content-range': `bytes */${s.size}` }); return a.end(); }
      a.writeHead(206, { 'content-type': art, 'content-length': bis - von + 1, 'content-range': `bytes ${von}-${bis}/${s.size}`, 'accept-ranges': 'bytes' });
      return q.method === 'HEAD' ? a.end() : fs.createReadStream(d.voll, { start: von, end: bis }).pipe(a);
    }
    a.writeHead(200, { 'content-type': art, 'content-length': s.size, 'cache-control': 'no-cache', 'accept-ranges': 'bytes' });
    return q.method === 'HEAD' ? a.end() : fs.createReadStream(d.voll).pipe(a);
  }

  async _beendeKind() {
    const k = this.kind; this.kind = null;
    if (!k || k.exitCode !== null) return;
    await new Promise((r) => { const u = setTimeout(() => { try { k.kill('SIGKILL'); } catch { /* schon weg */ } r(); }, 3000); k.once('exit', () => { clearTimeout(u); r(); }); k.kill(); });
  }

  async beende() {
    // Mitten im Start: erst abbrechen und zu Ende kommen lassen, sonst bliebe sein Tor offen.
    if (this._startet) { await this._beendeKind(); await this._startet.catch(() => {}); }
    const t = this.tor; this.tor = null; this.adresse = null; this.art = null; this.meldung = null;
    await this._beendeKind();
    if (t) { t.closeAllConnections(); await new Promise((r) => { t.close(r); }); }
    this.emit('stand', this.stand());
  }
}

const mitHilfe = (html) => {
  const s = '<script src="/__werkstatt/hilfe.js"></script>', i = html.search(/<head[^>]*>/i);
  if (i === -1) return s + html;
  const e = html.indexOf('>', i) + 1; return html.slice(0, e) + s + html.slice(e);
};
const zeige = (t) => String(t || '').replace(/[&<>"]/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[z]));
const seite = (titel, text) => mitHilfe(`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>${zeige(titel)}</title><style>body{margin:0;padding:48px 32px;background:#F3F1EA;color:#17191C;font:16px/1.5 system-ui,sans-serif}h1{font-size:22px;font-weight:500;margin:0 0 12px}pre{white-space:pre-wrap;font:13px/1.5 ui-monospace,Consolas,monospace;color:#474B52}</style></head><body><h1>${zeige(titel)}</h1><pre>${zeige(text)}</pre></body></html>`);

// Aus der Ausgabe von Node die Zeilen, die den Grund nennen.
function grundAus(t) {
  const z = String(t || '').split('\n').map((x) => x.trimEnd());
  const i = z.findIndex((x) => /^\w*(Error|Exception)\b.*:|^Error:|Cannot find module/.test(x.trim()));
  if (i === -1) return z.filter(Boolean).slice(-6).join('\n');
  // Die Stelle steht darüber, oder darunter in der ersten Zeile, die zum Projekt gehört.
  const ort = [...z.slice(Math.max(0, i - 6), i), ...z.slice(i + 1, i + 9)].map((x) => (/node_modules|node:/.test(x) ? null : /[^\\/()\s]+\.(?:js|json|mjs|cjs):\d+/.exec(x))).find(Boolean);
  return [ort && ort[0], z[i].trim()].filter(Boolean).join('\n');
}
function freierPort() { return new Promise((ja, nein) => { const s = net.createServer(); s.on('error', nein); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ja(port)); }); }); }
function erreichbar(port) { return new Promise((r) => { const s = net.connect(port, '127.0.0.1'); s.setTimeout(800); s.on('connect', () => { s.destroy(); r(true); }); s.on('timeout', () => { s.destroy(); r(false); }); s.on('error', () => r(false)); }); }
async function horche(server, wunsch) {
  for (const p of [wunsch, wunsch + 1, wunsch + 2, 0]) {
    const ok = await new Promise((r) => { const f = () => r(false); server.once('error', f); server.listen(p, '127.0.0.1', () => { server.off('error', f); r(true); }); });
    if (ok) return server.address().port;
  }
  throw new Error('Kein Port frei.');
}

module.exports = { Vorschau, mitHilfe, grundAus, horche };
