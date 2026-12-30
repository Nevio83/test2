'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const pfad = require('path');
const http = require('http');
const { Vorschau, mitHilfe, grundAus } = require('../kern/vorschau');
const { Projekt } = require('../kern/projekt');
const { kleinerShop, sperre, danach } = require('./hilfe');

const hole = (u, o) => fetch(u, o).then(async (a) => ({ status: a.status, text: await a.text(), kopf: a.headers }));
function starte(shop) { const v = new Vorschau({ projekt: new Projekt(shop) }); danach(() => v.beende()); return v.starte().then((s) => ({ v, s })); }

test('ohne node_modules liefert die Vorschau die Dateien selbst, ohne Zugangsdaten', async () => {
  const { v, s } = await starte(kleinerShop({ 'bild.bin': '0123456789' }));
  assert.equal(s.art, 'dateien'); assert.equal(s.laeuft, true); assert.equal(s.startet, false);
  const a = await hole(`${s.adresse}/`); assert.equal(a.status, 200); assert.match(a.text, /<head><script src="\/__werkstatt\/hilfe\.js">/); assert.match(a.text, /Willkommen/);
  for (const p of ['/.env', '/%2e%65nv', '/..%2f..%2fetc/passwd', '/.git/config']) assert.ok([403, 404].includes((await hole(s.adresse + p)).status), p);
  assert.match((await hole(`${s.adresse}/__werkstatt/hilfe.js`)).text, /gewaehlt/);
  const t = await hole(`${s.adresse}/bild.bin`, { headers: { range: 'bytes=2-4' } }); assert.equal(t.status, 206); assert.equal(t.text, '234');
  assert.equal(v.stand().laeuft, true);
});
test('fremde Namen auf 127.0.0.1 bekommen nichts', async () => {
  const { s } = await starte(kleinerShop()), port = new URL(s.adresse).port;
  const status = await new Promise((r) => { http.get({ host: '127.0.0.1', port, path: '/', headers: { host: 'boese.example' } }, (a) => { a.resume(); r(a.statusCode); }); }); assert.equal(status, 403);
});

// Ein Server im Kleinen, mit denselben Sperren wie der echte.
const SERVER = `const http = require('http'); const geheim = require('fs').existsSync('.env');
http.createServer((q, a) => { a.setHeader('x-frame-options', 'DENY'); a.setHeader('strict-transport-security', 'max-age=1'); a.setHeader('content-security-policy', "default-src 'self'; frame-ancestors 'none'; upgrade-insecure-requests"); a.setHeader('content-type', 'text/html'); a.end('<html><head></head><body>env=' + geheim + ' schluessel=' + (process.env.STRIPE_SECRET_KEY || 'keiner') + '</body></html>'); }).listen(process.env.PORT);\n`;
test('startet den Server des Shops ohne .env und lässt ihn ins Fenster', async () => {
  process.env.STRIPE_SECRET_KEY = 'sk_live_nichtweitergeben123';
  const shop = kleinerShop({ 'server.js': SERVER, 'node_modules/express/index.js': '' }), { v, s } = await starte(shop); delete process.env.STRIPE_SECRET_KEY;
  assert.equal(s.art, 'server', s.meldung); const a = await hole(`${s.adresse}/`);
  assert.match(a.text, /env=false schluessel=keiner/); assert.equal(a.kopf.get('x-frame-options'), null); assert.equal(a.kopf.get('strict-transport-security'), null); assert.equal(a.kopf.get('content-security-policy').trim(), "default-src 'self'"); assert.match(a.text, /__werkstatt/);
  // Fehler im Server: die Vorschau nennt Datei und Grund, nach der Korrektur läuft sie wieder.
  fs.writeFileSync(pfad.join(shop, 'server.js'), "'use strict';\nconst a = ;\n"); await v.geaendert(['server.js']);
  assert.equal(v.stand().art, 'kaputt'); assert.match(v.stand().meldung, /server\.js:2/); assert.match(v.stand().meldung, /SyntaxError/); assert.equal((await hole(`${s.adresse}/`, { headers: { accept: 'text/html' } })).status, 503);
  fs.writeFileSync(pfad.join(shop, 'server.js'), SERVER); await v.geaendert(['server.js']); assert.equal(v.stand().art, 'server');
});
test('startet der Shop in einem geschützten Ordner nicht, sagt die Vorschau, woran es liegt', async () => {
  // So scheitert er dort wirklich: Beim Start legt er einen Ordner für die Belege an.
  const shop = kleinerShop({ 'server.js': "throw Object.assign(new Error(\"ENOENT: no such file or directory, mkdir 'receipts'\"), { code: 'ENOENT' });\n", 'node_modules/express/index.js': '' }), auf = sperre(shop);
  try { const { s } = await starte(shop); assert.equal(s.art, 'kaputt'); assert.match(s.meldung, /nichts ändern\. Darum startet auch die Vorschau nicht\.$/); } finally { auf(); }
  assert.match((await starte(shop)).s.meldung, /receipts/);
});
test('was sich während des Starts ändert, kommt an, und wer mitten im Start beendet, lässt nichts offen', async () => {
  const server = (t) => `setTimeout(() => require('http').createServer((q, a) => a.end('${t}')).listen(process.env.PORT), 400);\n`, shop = kleinerShop({ 'server.js': server('alt'), 'node_modules/express/index.js': '' });
  const v = new Vorschau({ projekt: new Projekt(shop) }), s = v.starte(); danach(() => v.beende()); while (!v.kind) await new Promise((r) => { setTimeout(r, 10); });
  await new Promise((r) => { setTimeout(r, 250); }); fs.writeFileSync(pfad.join(shop, 'server.js'), server('neu')); v.geaendert(['server.js']); await s; assert.equal(await v.bereit(), true); assert.equal((await hole(`${v.stand().adresse}/`)).text, 'neu');
  const w = new Vorschau({ projekt: new Projekt(shop) }), halb = w.starte(); while (!w.kind) await new Promise((r) => { setTimeout(r, 10); });
  const { pid } = w.kind; await w.beende(); assert.equal(w.stand().laeuft, false); await assert.rejects(hole((await halb).adresse)); assert.throws(() => process.kill(pid, 0), 'der halbe Shop läuft nicht weiter');
});
test('Hilfsskript und Fehlergrund', () => {
  assert.equal(mitHilfe('<html><head lang="x"><title>a</title>'), '<html><head lang="x"><script src="/__werkstatt/hilfe.js"></script><title>a</title>'); assert.ok(mitHilfe('<p>x').startsWith('<script'));
  assert.equal(grundAus("node:internal\n/x/y/cart.js:12\nfoo(\n\nReferenceError: foo is not defined\n    at x"), 'cart.js:12\nReferenceError: foo is not defined');
  // Der Shop fängt Fehler selbst ab: Dann steht die Stelle darunter.
  assert.equal(grundAus('💥 abgefangen:\n ReferenceError: x is not defined\n    at Module._load (node:internal/loader:9:1)\n    at los (/shop/node_modules/a/b.js:1:1)\n    at Object.<anonymous> (C:\\\\Shop\\\\server.js:4441:1)'), 'server.js:4441\nReferenceError: x is not defined');
});
