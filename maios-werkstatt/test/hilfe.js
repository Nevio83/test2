'use strict';

// Werkzeug für die Tests: ein kleiner Shop in einem Wegwerf-Ordner und ein
// Modell, das genau das antwortet, was der Test vorgibt. So laufen alle
// Prüfungen ohne Internet und ohne Schlüssel.

const fs = require('fs');
const os = require('os');
const pfad = require('path');
const http = require('http');
const { execFileSync } = require('child_process');
const { afterEach } = require('node:test');
const { Werkstatt } = require('../kern/werkstatt');

const REPO = pfad.join(__dirname, '..', '..');
// Was ein Test offen lässt, auch ein gescheiterter, wird danach geschlossen.
const offene = new Set();
afterEach(async () => { const l = [...offene]; offene.clear(); await Promise.all(l.map((z) => z().catch(() => {}))); });
const weg = [];
function ordner(name = 'werkstatt') { const o = fs.realpathSync(fs.mkdtempSync(pfad.join(os.tmpdir(), `${name}-`))); weg.push(o); return o; }
process.on('exit', () => { for (const o of weg) try { fs.rmSync(o, { recursive: true, force: true, maxRetries: 3 }); } catch { /* Windows hält es noch */ } });

const PRODUKTE = [
  { id: 58, name: 'Akku-Reinigungsbürste', slug: 'akku-reinigungsbuerste', price: 29.99, category: 'Haushalt', description: 'Schrubbt Fugen und Fliesen. Akku mit 2000 mAh, 5 Aufsätze.', features: ['5 Aufsätze', '2000 mAh Akku', 'Wasserdicht nach IPX7'], kurz: 'Fünf Aufsätze, kabellos', tags: ['putzen', 'bad'], shippingTime: '3-8 Werktage', lager: 'DE', image: 'bild.jpg' },
  { id: 65, name: 'Kabelloses Ladepad', slug: 'kabelloses-ladepad', price: 18.99, category: 'Technik', description: 'Lädt das Handy ohne Kabel mit 15 Watt.', features: ['15 Watt', 'USB-C-Kabel dabei', 'Netzteil nicht dabei'], kurz: 'Auflegen und laden', tags: ['handy', 'laden'], shippingTime: '3-8 Werktage', lager: 'DE', image: 'bild.jpg' },
  { id: 87, name: 'LED-Flaschenlampe', slug: 'led-flaschenlampe', price: 24.99, category: 'Beleuchtung', description: 'Macht aus einer Flasche eine Lampe.', features: ['2 Stück'], tags: ['licht'], shippingTime: '3-8 Werktage', lager: 'DE', inStock: false, image: 'bild.jpg' }
];

// Erfundene Schlüssel in der Form der echten. Zusammengesetzt, damit die
// Suche von GitHub nach verratenen Schlüsseln hier nicht anschlägt.
const ERFUNDEN = { stripe: `sk_${'live'}_abcdefghijklmnop1234567890`, google: `AI${'za'}SyA1234567890abcdefghijklmnopqrstu`, webhook: `wh${'sec'}_1234567890abcdefghij` };

// Ein Shop im Kleinen, mit denselben Namen wie der echte.
function kleinerShop(mehr = {}) {
  const o = ordner('shop'), s = (n, t) => { fs.mkdirSync(pfad.dirname(pfad.join(o, n)), { recursive: true }); fs.writeFileSync(pfad.join(o, n), t); };
  s('products.json', JSON.stringify(PRODUKTE, null, 2));
  s('server.js', "const express = require('express');\nconst app = express();\n");
  s('price-validator.js', "'use strict';\nmodule.exports = {};\n");
  s('index.html', '<!DOCTYPE html>\n<html lang="de">\n<head>\n<meta charset="utf-8">\n<title>Shop</title>\n<link rel="stylesheet" href="/marke.css">\n</head>\n<body>\n<h1 class="titel">Willkommen</h1>\n<script src="/home.js"></script>\n</body>\n</html>\n');
  s('home.js', "'use strict';\nfunction karte(p) {\n  return `<article class=\"m-karte\"><h3>${p.name}</h3><div class=\"m-karte-knoepfe\"><button class=\"m-karte-kauf\">In den Warenkorb</button></div></article>`;\n}\nmodule.exports = { karte };\n");
  s('marke.css', ':root { --m-text: #17191C; }\n.titel { font-size: 32px; }\n.m-karte { border: 1px solid; }\n.m-karte-knoepfe > * { min-height: 44px; }\n');
  s('infos/versand.html', '<html lang="de"><body><main><h1>Versand</h1><p>Der Versand nach Deutschland ist kostenlos und dauert 3 bis 8 Werktage.</p></main></body></html>\n');
  s('.env', `STRIPE_SECRET_KEY=${ERFUNDEN.stripe}\n`);
  for (const [n, t] of Object.entries(mehr)) s(n, t);
  return o;
}

// Ein Shop-Ordner, der von einem GitHub im Kleinen kommt; neu() ändert dort etwas.
function mitGithub(mehr = {}) {
  const g = (o, ...a) => execFileSync('git', a, { cwd: o, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }), dort = kleinerShop({ '.gitignore': '.env\n', ...mehr }), fern = ordner('fern'), shop = ordner('hier'), ich = (o) => { g(o, 'config', 'user.name', 't'); g(o, 'config', 'user.email', 't@t'); };
  g(fern, 'init', '-q', '--bare', '-b', 'rebrand'); g(dort, 'init', '-q', '-b', 'rebrand'); ich(dort); g(dort, 'add', '-A'); g(dort, 'commit', '-qm', 'Anfang'); g(dort, 'remote', 'add', 'origin', fern); g(dort, 'push', '-qu', 'origin', 'rebrand'); g(shop, 'clone', '-q', fern, '.'); ich(shop);
  return { shop, neu(datei, f) { const p = pfad.join(dort, datei); fs.writeFileSync(p, f(fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '')); g(dort, 'add', '-A'); g(dort, 'commit', '-qm', 'Neu'); g(dort, 'push', '-q'); } };
}

// So verhält sich ein Ordner, den Windows schützt: Lesen geht, beim Schreiben tut es, als gäbe es ihn nicht. → aufheben()
function sperre(o, code = 'ENOENT') {
  const namen = ['writeFileSync', 'mkdirSync', 'renameSync', 'rmSync'], echt = namen.map((n) => fs[n]);
  namen.forEach((n, i) => { fs[n] = (p, ...r) => { if (typeof p === 'string' && p.startsWith(o + pfad.sep)) throw Object.assign(new Error(`${code}: no such file or directory, open '${p}'`), { code }); return echt[i](p, ...r); }; });
  return () => namen.forEach((n, i) => { fs[n] = echt[i]; });
}

// Ein Modell mit OpenAI-Schnittstelle. antworten: Liste, der Reihe nach verbraucht.
//   { text, aufrufe: [{name, args}], denken, status, rumpf, kopf, verzug, bruch, grund }
// oder eine Funktion (rumpf, nr) → Antwort.
async function falschesModell(antworten = [], { modelle = ['test-modell'], schluessel = null } = {}) {
  const gesehen = []; let nr = 0; const offen = new Set();
  const s = http.createServer(async (q, a) => {
    const teile = []; for await (const d of q) teile.push(d);
    if (schluessel && q.headers.authorization !== `Bearer ${schluessel}`) { a.writeHead(401, { 'content-type': 'application/json' }); return a.end('{"error":{"message":"Invalid API Key"}}'); }
    if (q.url.endsWith('/models')) { a.writeHead(200, { 'content-type': 'application/json' }); return a.end(JSON.stringify({ data: modelle.map((m) => (typeof m === 'string' ? { id: m } : m)) })); }
    const rumpf = JSON.parse(Buffer.concat(teile).toString('utf8') || '{}'); rumpf.kopf = q.headers; gesehen.push(rumpf);
    const w = typeof antworten === 'function' ? antworten(rumpf, nr++) : antworten[Math.min(nr++, antworten.length - 1)];
    if (w.verzug) await new Promise((r) => setTimeout(r, w.verzug));
    if (a.destroyed) return;
    if (w.status) { a.writeHead(w.status, { 'content-type': 'application/json', ...(w.kopf || {}) }); return a.end(JSON.stringify(w.rumpf || { error: { message: `Fehler ${w.status}` } })); }
    a.writeHead(200, { 'content-type': 'text/event-stream' });
    const raus = (delta, ende = null) => a.write(`data: ${JSON.stringify({ model: rumpf.model, choices: [{ index: 0, delta, finish_reason: ende }] })}\n\n`);
    if (w.denken) raus({ reasoning_content: w.denken });
    for (const t of String(w.text || '').match(/[\s\S]{1,9}/g) || []) { raus({ content: t }); if (w.langsam) await new Promise((r) => setTimeout(r, w.langsam)); }
    if (w.bruch) { setTimeout(() => a.destroy(), 40); return; } // erst ankommen lassen, dann weg
    (w.aufrufe || []).forEach((r, i) => raus({ tool_calls: [{ index: i, id: `ruf${nr}_${i}`, type: 'function', function: { name: r.name, arguments: JSON.stringify(r.args || {}) } }] }));
    raus({}, w.grund || (w.aufrufe ? 'tool_calls' : 'stop'));
    a.write(`data: ${JSON.stringify({ choices: [], usage: { prompt_tokens: 100, completion_tokens: 20 } })}\n\ndata: [DONE]\n\n`); a.end();
  });
  s.on('connection', (c) => { offen.add(c); c.on('close', () => offen.delete(c)); });
  await new Promise((r) => { s.listen(0, '127.0.0.1', r); });
  const zu = () => new Promise((r) => { offene.delete(zu); for (const c of offen) c.destroy(); s.close(() => r()); });
  offene.add(zu);
  return { basis: `http://127.0.0.1:${s.address().port}/v1`, gesehen, zu };
}

const tresorAus = (t) => ({ lies: async (i) => t[i] || null, setze: async (i, w) => { t[i] = w; }, weg: async (i) => { delete t[i]; } });

// Eine ganze Werkstatt mit falschem Modell. ja: Antwort auf Rückfragen.
async function werkstattMit(antworten, { shop = kleinerShop(), ja = true, mehr = {}, modell = {} } = {}) {
  const m = await falschesModell(antworten, modell), daten = ordner('daten');
  const w = new Werkstatt({ daten, tresor: tresorAus({ eigen: JSON.stringify({ schluessel: 'x', basis: m.basis }) }), projektVorschlaege: () => [shop], projekte: ordner('projekte'), version: 'test', ...mehr });
  const ereignisse = [];
  offene.add(() => w.beende());
  w.on('ereignis', (e) => { ereignisse.push(e); if (e.art === 'frage') setImmediate(() => w.rufe('antworte', { frage: e.frage.id, ...(typeof ja === 'function' ? ja(e.frage) : { ja }) })); });
  return {
    w, m, shop, daten, ereignisse,
    // Auftrag geben und warten, bis er fertig ist
    async mach(o) {
      const arg = typeof o === 'string' ? { text: o } : o, fertig = new Promise((r) => { const f = (e) => { if (e.art === 'ende') { w.off('ereignis', f); r(e); } }; w.on('ereignis', f); });
      const { id } = await w.rufe('sende', arg), e = await fertig;
      return { ...e.stand, id, texte: e.stand.teile.filter((t) => t.typ === 'text' && !t.zwischen).map((t) => t.text).join('\n'), schritte: e.stand.teile.filter((t) => t.typ === 'schritt') };
    },
    lies: (n) => fs.readFileSync(pfad.join(shop, n), 'utf8')
  };
}

module.exports = { REPO, PRODUKTE, ERFUNDEN, ordner, kleinerShop, mitGithub, sperre, falschesModell, tresorAus, werkstattMit, danach: (f) => offene.add(f) };
