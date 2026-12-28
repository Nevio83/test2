'use strict';

// Die eigene Schnittstelle der Werkstatt, wie bei FreeLLMAPI: Andere Programme
// auf diesem Rechner (VS Code, Skripte, Cline, Continue …) benutzen dieselben
// Schlüssel, denselben Wechsel zwischen den Modellen und dieselben
// Laptop-Modelle. Sie spricht das Format von OpenAI unter /v1.
//
// Sie hört nur auf 127.0.0.1 und nur mit dem Schlüssel aus den Einstellungen.
// Anfragen von Webseiten weist sie ab, auch wenn die sich als localhost ausgeben.

const http = require('http');
const crypto = require('crypto');
const { horche } = require('./vorschau');
const { umfangVon } = require('./wechsler');

const PORT = 31416;
const MODELLE = [['maios-auto', 'auto'], ['maios-cloud', 'cloud'], ['maios-laptop', 'laptop']];
const STATUS = { einrichten: 503, offline: 503, lokal: 503, schluessel: 502, verbraucht: 429, zu_gross: 413, vertraulich: 503 };

const neuerSchluessel = () => `werkstatt-${crypto.randomBytes(24).toString('hex')}`;
const gleich = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length === y.length && crypto.timingSafeEqual(x, y); };

// OpenAI-Nachrichten in das Format des Kerns.
function nachrichtenAus(messages) {
  const system = [], aus = [], namen = new Map();
  const text = (c) => (typeof c === 'string' ? c : Array.isArray(c) ? c.map((t) => (typeof t === 'string' ? t : t.text || '')).filter(Boolean).join('\n') : c == null ? '' : String(c));
  for (const m of messages || []) {
    if (m.role === 'system' || m.role === 'developer') system.push(text(m.content));
    else if (m.role === 'user') {
      const bilder = (Array.isArray(m.content) ? m.content : []).map((t) => /^data:([\w/+.-]+);base64,(.+)$/s.exec((t.image_url && (t.image_url.url || t.image_url)) || '')).filter(Boolean).map((b) => ({ mime: b[1], daten: b[2] }));
      aus.push({ rolle: 'nutzer', text: text(m.content), bilder });
    } else if (m.role === 'assistant') {
      const aufrufe = (m.tool_calls || []).map((c, i) => { let args = {}; try { args = JSON.parse(c.function.arguments || '{}'); } catch { /* unlesbar */ } const id = c.id || `ruf_${aus.length}_${i}`; namen.set(id, c.function.name); return { id, name: c.function.name, args }; });
      aus.push({ rolle: 'modell', text: text(m.content), aufrufe });
    } else if (m.role === 'tool' || m.role === 'function') {
      const e = { id: m.tool_call_id || m.name, name: namen.get(m.tool_call_id) || m.name || 'tool', text: text(m.content) }, l = aus[aus.length - 1];
      if (l && l.rolle === 'werkzeug') l.ergebnisse.push(e); else aus.push({ rolle: 'werkzeug', ergebnisse: [e] });
    }
  }
  return { system: system.join('\n\n'), nachrichten: aus };
}

class Schnittstelle {
  // rufe: { name: funktion } – was die VS-Code-Erweiterung zusätzlich darf
  // andere: () => ob außer VS Code auch andere Programme dürfen (/v1)
  constructor({ wechsler, schluessel, rufe = {}, version = '', andere = () => true }) { Object.assign(this, { wechsler, schluessel, rufe, version, andere }); this.server = null; this.port = null; this.zuletzt = 0; this.offen = 0; }

  // Hat in den letzten ms Millisekunden jemand etwas gewollt, oder läuft noch etwas?
  gebraucht(ms) { return this.offen > 0 || Date.now() - this.zuletzt < ms; }

  async starte(port = PORT) {
    if (this.server) return this.port;
    const s = http.createServer((q, a) => { this._bediene(q, a).catch((e) => { if (!a.headersSent) fehler(a, 500, e.message); else a.end(); }); });
    s.requestTimeout = 0; s.headersTimeout = 30000;
    this.port = await horche(s, port); this.server = s; return this.port;
  }
  async beende() { const s = this.server; this.server = null; this.port = null; if (s) { s.closeAllConnections(); await new Promise((r) => { s.close(r); }); } }

  async _bediene(q, a) {
    // Host und Origin prüfen: sonst könnte eine Webseite über einen
    // umgebogenen Namen (DNS-Rebinding) mit der Werkstatt reden.
    if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(String(q.headers.host || '')) || (q.headers.origin && !/^(vscode-webview|vscode-file|maios):\/\//.test(q.headers.origin))) return fehler(a, 403, 'Nur für Programme auf diesem Rechner.');
    const w = q.url.split('?')[0].replace(/\/+$/, '') || '/';
    if (w === '/') { a.writeHead(200, { 'content-type': 'application/json' }); return a.end(JSON.stringify({ programm: 'Maios Werkstatt', version: this.version })); }
    const s = String(q.headers.authorization || '').replace(/^Bearer\s+/i, '') || q.headers['x-api-key'];
    if (!gleich(s, this.schluessel())) return fehler(a, 401, 'Der Schlüssel fehlt oder stimmt nicht. Er steht in der Werkstatt unter „Modelle“, „Für andere Programme“.');
    const zaehle = () => { this.zuletzt = Date.now(); this.offen++; a.on('close', () => { this.offen--; this.zuletzt = Date.now(); }); };
    if (w.startsWith('/v1/') && !this.andere()) return fehler(a, 403, 'Der Anschluss für andere Programme ist in der Werkstatt ausgeschaltet.');
    if (q.method === 'GET' && w === '/v1/models') return this._modelle(a);
    if (q.method === 'POST' && w === '/v1/chat/completions') { zaehle(); return this._chat(q, a, await koerper(q)); }
    if (q.method === 'POST' && w === '/werkstatt/frage') { zaehle(); return this._frage(q, a, await koerper(q)); }
    if (q.method === 'POST' && w === '/werkstatt/ruf') {
      const { befehl, args } = await koerper(q), f = Object.prototype.hasOwnProperty.call(this.rufe, befehl) ? this.rufe[befehl] : null;
      if (!f) return fehler(a, 404, `Gibt es nicht: ${befehl}`);
      if (befehl !== 'da') zaehle(); // „da?“ allein hält die App nicht wach
      try { const r = await f(args || {}); a.writeHead(200, { 'content-type': 'application/json' }); return a.end(JSON.stringify({ ergebnis: r === undefined ? null : r })); } catch (e) { return fehler(a, 400, e.message, e.art); }
    }
    return fehler(a, 404, 'Diese Adresse gibt es nicht.');
  }

  async _modelle(a) {
    const alle = await this.wechsler.alle(), jetzt = Math.floor(Date.now() / 1000);
    const l = [...MODELLE.map(([id]) => ({ id, object: 'model', created: jetzt, owned_by: 'maios-werkstatt', context_length: 65536 })), ...alle.filter((m) => !m.kostet).map((m) => ({ id: `${m.anbieter}/${m.id}`, object: 'model', created: jetzt, owned_by: m.anbieter, context_length: m.kontext }))];
    a.writeHead(200, { 'content-type': 'application/json' }); a.end(JSON.stringify({ object: 'list', data: l }));
  }

  async _chat(q, a, r) {
    if (!Array.isArray(r.messages) || !r.messages.length) return fehler(a, 400, 'messages fehlt.');
    const ab = new AbortController(); a.on('close', () => { if (!a.writableFinished) ab.abort(); });
    const { system, nachrichten } = nachrichtenAus(r.messages);
    const werkzeuge = r.tool_choice === 'none' ? [] : (r.tools || []).filter((t) => t.type === 'function' && t.function).map((t) => ({ name: t.function.name, description: t.function.description || '', parameters: t.function.parameters || { type: 'object', properties: {} } }));
    const fest = MODELLE.find(([id]) => id === r.model), wahl = String(r.model || '');
    const bedarf = { art: werkzeuge.length ? 'code' : 'text', quelle: fest ? fest[1] : 'auto', bild: nachrichten.some((n) => (n.bilder || []).length) };
    if (!fest && wahl.includes('/')) bedarf.modell = wahl;
    const id = `chatcmpl-${crypto.randomBytes(12).toString('hex')}`, created = Math.floor(Date.now() / 1000);
    const strom = this.wechsler.frage({ system, nachrichten, werkzeuge, signal: ab.signal, maxTokens: r.max_completion_tokens || r.max_tokens || undefined, temperatur: r.temperature, denken: { low: 'wenig', minimal: 'wenig', high: 'viel' }[r.reasoning_effort] || 'mittel' }, bedarf);
    let modell = wahl || 'maios-auto', text = '', aufrufe = [], verbrauch = null, grund = 'stop', offen = false;
    const sende = (delta, ende = null, mehr = {}) => {
      if (!offen) { offen = true; a.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', 'x-werkstatt-modell': encodeURIComponent(modell) }); }
      a.write(`data: ${JSON.stringify({ id, object: 'chat.completion.chunk', created, model: modell, choices: [{ index: 0, delta, finish_reason: ende }], ...mehr })}\n\n`);
    };
    try {
      for await (const s of strom) {
        if (s.art === 'modell') { modell = s.key; if (r.stream) sende({ role: 'assistant', content: '' }); }
        else if (s.art === 'text') { text += s.text; if (r.stream) sende({ content: s.text }); }
        else if (s.art === 'denken') { if (r.stream) sende({ reasoning_content: s.text }); }
        else if (s.art === 'text_ersetzen') text = s.text;
        else if (s.art === 'aufruf') { const c = { id: s.id, type: 'function', function: { name: s.name, arguments: JSON.stringify(s.args || {}) } }; aufrufe.push(c); if (r.stream) sende({ tool_calls: [{ index: aufrufe.length - 1, ...c }] }); }
        else if (s.art === 'verwerfen' && !s.leise) {
          // Schon Geschicktes lässt sich nicht zurückholen.
          if (r.stream && text) throw Object.assign(new Error('Das Modell brach mitten in der Antwort ab.'), { art: 'ueberlastet' });
          text = ''; aufrufe = [];
        } else if (s.art === 'ende') { verbrauch = s.verbrauch; grund = s.grund === 'laenge' ? 'length' : aufrufe.length ? 'tool_calls' : 'stop'; }
      }
    } catch (e) {
      if (e.name === 'AbortError') return a.end();
      if (offen) { a.write(`data: ${JSON.stringify({ error: { message: e.message, type: e.art || 'fehler' } })}\n\ndata: [DONE]\n\n`); return a.end(); }
      return fehler(a, STATUS[e.art] || 502, e.message, e.art);
    }
    const usage = verbrauch ? { prompt_tokens: verbrauch.ein, completion_tokens: verbrauch.aus, total_tokens: verbrauch.ein + verbrauch.aus } : null;
    if (r.stream) {
      sende({}, grund);
      if (r.stream_options && r.stream_options.include_usage) a.write(`data: ${JSON.stringify({ id, object: 'chat.completion.chunk', created, model: modell, choices: [], usage })}\n\n`);
      a.write('data: [DONE]\n\n'); return a.end();
    }
    a.writeHead(200, { 'content-type': 'application/json', 'x-werkstatt-modell': encodeURIComponent(modell) });
    a.end(JSON.stringify({ id, object: 'chat.completion', created, model: modell, choices: [{ index: 0, message: { role: 'assistant', content: text || null, ...(aufrufe.length ? { tool_calls: aufrufe } : {}) }, finish_reason: grund }], ...(usage ? { usage } : {}) }));
  }

  // Für die VS-Code-Erweiterung: dieselben Stücke, die der Agent sonst direkt
  // vom Wechsler bekommt, eins je Zeile.
  async _frage(q, a, r) {
    const ab = new AbortController(); a.on('close', () => { if (!a.writableFinished) ab.abort(); });
    a.writeHead(200, { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' });
    const raus = (o) => a.write(`${JSON.stringify(o)}\n`);
    // Alle paar Sekunden ein Lebenszeichen, damit die Leitung offen bleibt.
    const puls = setInterval(() => raus({ art: 'puls' }), 10000);
    try {
      const i = r.inhalt || {};
      const strom = this.wechsler.frage({ fuer: (u, m) => (m && umfangVon(m) === 'klein') || u === 'klein' ? i.klein || i.gross : i.gross, signal: ab.signal, denken: r.denken, maxTokens: r.maxTokens }, r.bedarf || {});
      for await (const s of strom) { const { kopf, ...rest } = s; raus(rest); }
    } catch (e) { if (e.name !== 'AbortError') raus({ art: 'fehler', fehler: { art: e.art || 'programm', text: e.message, versuche: e.versuche || [], schluessel: e.schluessel || [] } }); } finally { clearInterval(puls); }
    a.end();
  }
}

function fehler(a, status, text, art = null) { a.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }); a.end(JSON.stringify({ error: { message: text, type: art || 'fehler', code: status } })); }
async function koerper(q, max = 40e6) {
  const t = []; let n = 0;
  for await (const d of q) { n += d.length; if (n > max) throw new Error('Die Anfrage ist zu groß.'); t.push(d); }
  try { return JSON.parse(Buffer.concat(t).toString('utf8') || '{}'); } catch { throw new Error('Die Anfrage ist kein gültiges JSON.'); }
}

module.exports = { Schnittstelle, neuerSchluessel, nachrichtenAus, PORT };
