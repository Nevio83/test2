'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const pfad = require('path');
const http = require('http');
const crypto = require('crypto');
const { Lokal, MODELLE } = require('../kern/lokal');
const { ordner, danach } = require('./hilfe');

const INHALT = crypto.randomBytes(600000), SHA = crypto.createHash('sha256').update(INHALT).digest('hex');
// Ein Server wie huggingface.co, der auf Wunsch mittendrin abbricht.
async function quelle({ brichNach = 0, inhalt = INHALT } = {}) {
  const gesehen = []; let nr = 0;
  const s = http.createServer((q, a) => {
    const von = Number((/bytes=(\d+)-/.exec(q.headers.range || '') || [])[1] || 0); gesehen.push(von);
    a.writeHead(von ? 206 : 200, { 'content-length': inhalt.length - von }); const rest = inhalt.subarray(von);
    if (brichNach && nr++ === 0) { a.write(rest.subarray(0, brichNach)); setTimeout(() => a.destroy(), 30); } else a.end(rest);
  });
  await new Promise((r) => { s.listen(0, '127.0.0.1', r); }); danach(() => new Promise((r) => { s.closeAllConnections(); s.close(() => r()); }));
  return { url: `http://127.0.0.1:${s.address().port}/m.gguf`, gesehen };
}
const klein = (url, mehr = {}) => ({ id: 'klein', name: 'Klein', firma: 'x', lizenz: 'MIT', datei: 'klein.gguf', groesse: INHALT.length, sha: SHA, url, ram: 0.1, ...mehr });
const programm = () => { const o = ordner('programm'); fs.writeFileSync(pfad.join(o, process.platform === 'win32' ? 'llama-server.exe' : 'llama-server'), ''); return o; };

test('lädt ein Modell, macht nach einem Abbruch an derselben Stelle weiter und prüft die Summe', async () => {
  const q = await quelle({ brichNach: 200000 }), daten = ordner('modelle'), l = new Lokal({ programm: programm(), daten, extra: [klein(q.url)] });
  assert.equal(l.modelle().length, 0); await l.lade('klein');
  assert.equal(q.gesehen[0], 0); assert.ok(q.gesehen[1] > 0); assert.equal(l.uebersicht().modelle.at(-1).fehler, null); assert.ok(l.uebersicht().modelle.at(-1).da); assert.deepEqual(fs.readdirSync(daten), ['klein.gguf']); assert.equal(l.modelle()[0].id, 'klein');
  await l.entferne('klein'); assert.equal(l.modelle().length, 0); assert.deepEqual(fs.readdirSync(daten), []);
});
test('Anhalten behält das Geladene, später geht es dort weiter', async () => {
  const q = await quelle({ brichNach: 300000 }), daten = ordner('modelle'); let l;
  l = new Lokal({ programm: programm(), daten, extra: [klein(q.url)], melde: () => { if (l && l.laedt && l.laedt.stand.geladen > 0) l.halt(); } }); await l.lade('klein');
  const u = l.uebersicht().modelle.at(-1); assert.equal(u.da, false); assert.ok(u.teil > 0); assert.equal(u.fehler, null); assert.equal(u.laedt, null);
  l.melde = () => {}; await l.lade('klein'); assert.ok(l.uebersicht().modelle.at(-1).da); assert.ok(q.gesehen.at(-1) >= u.teil);
});
test('eine falsche Datei bleibt nicht liegen', async () => {
  const q = await quelle({ inhalt: Buffer.alloc(INHALT.length, 1) }), daten = ordner('modelle'), l = new Lokal({ programm: programm(), daten, extra: [klein(q.url)] }); await l.lade('klein');
  assert.match(l.uebersicht().modelle.at(-1).fehler, /beschädigt/); assert.deepEqual(fs.readdirSync(daten), []);
});
test('das Modell aus Maios Studio wird mitbenutzt, aber nie gelöscht', async () => {
  const fremdOrdner = ordner('roaming'), da = pfad.join(fremdOrdner, 'Maios Studio', 'texthelfer'); fs.mkdirSync(da, { recursive: true }); fs.writeFileSync(pfad.join(da, 'klein.gguf'), INHALT);
  const l = new Lokal({ programm: programm(), daten: ordner('modelle'), fremdOrdner, extra: [klein('http://127.0.0.1:9/x', { fremd: ['Maios Studio/texthelfer'] })] });
  const u = l.uebersicht().modelle.at(-1); assert.ok(u.da && u.ausStudio); await l.entferne('klein'); assert.ok(fs.existsSync(pfad.join(da, 'klein.gguf')));
  fs.writeFileSync(pfad.join(da, 'klein.gguf'), 'halb'); assert.equal(l.uebersicht().modelle.at(-1).da, false);
});
test('jedes Modell hat feste Fassung, Prüfsumme und Größe', () => {
  for (const m of MODELLE) { assert.match(m.sha, /^[0-9a-f]{64}$/); assert.match(m.url, /^https:\/\/huggingface\.co\/[^/]+\/[^/]+\/resolve\/[0-9a-f]{40}\//); assert.ok(m.url.endsWith(m.datei)); assert.ok(m.groesse > 1e9); }
});

// Ein llama-server aus Pappe, damit Starten, Schlüssel und Beenden ohne 4 GB prüfbar sind.
const PAPPE = `#!/usr/bin/env node
const a = process.argv; if (a.includes('--list-devices')) { console.log('Available devices:\\n  Vulkan0: Intel(R) UHD Graphics 620 (8100 MiB, 8100 MiB free)'); process.exit(0); }
const w = (n) => a[a.indexOf(n) + 1]; if (w('-m').includes('kaputt')) { console.error('failed to allocate buffer'); process.exit(1); }
require('fs').writeFileSync(w('-m') + '.args', JSON.stringify(a.slice(2)));
const start = Date.now();
const fs = require('fs'), notiere = (t) => fs.appendFileSync(w('-m') + '.log', t + '\\n');
require('http').createServer(async (q, r) => {
  if (q.url === '/health') { r.statusCode = Date.now() - start > 300 ? 200 : 503; return r.end(); }
  if (q.headers.authorization !== 'Bearer ' + w('--api-key')) { r.statusCode = 401; return r.end('{}'); }
  const art = (/action=(\\w+)/.exec(q.url) || [])[1]; if (!art) return r.end('{}');
  let t = ''; for await (const d of q) t += d; const { filename } = JSON.parse(t), p = require('path').join(w('--slot-save-path'), filename); notiere(art + ' ' + filename.replace('.neu', ''));
  if (art === 'save') fs.writeFileSync(p, 'Stand'); else if (fs.readFileSync(p, 'utf8') !== 'Stand') r.statusCode = 400;
  r.end('{}');
}).listen(Number(w('--port')), '127.0.0.1');
`;
const pappe = () => { const p = programm(); fs.writeFileSync(pfad.join(p, 'llama-server'), PAPPE); fs.chmodSync(pfad.join(p, 'llama-server'), 0o755); return p; };
test('startet das Modell mit eigenem Schlüssel und gibt den Speicher nach der Ruhezeit frei', { skip: process.platform === 'win32' }, async () => {
  const p = pappe(), daten = ordner('modelle');
  for (const n of ['a.gguf', 'kaputt.gguf']) fs.writeFileSync(pfad.join(daten, n), 'x');
  const l = new Lokal({ programm: p, daten, ruheMs: 1500, extra: [{ id: 'a', name: 'A', pfad: pfad.join(daten, 'a.gguf'), rumpf: {}, code: 99 }, { id: 'k', name: 'K', pfad: pfad.join(daten, 'kaputt.gguf'), rumpf: {} }] }); danach(() => l.beende());
  const [x, y] = await Promise.all([l.starte('a'), l.starte('a')]); assert.equal(x.basis, y.basis); assert.equal(l.uebersicht().laeuft, 'a'); assert.equal((await fetch(`${x.basis}/models`)).status, 401); assert.equal((await fetch(`${x.basis}/models`, { headers: { authorization: `Bearer ${x.schluessel}` } })).status, 200);
  const args = JSON.parse(fs.readFileSync(pfad.join(daten, 'a.gguf.args'), 'utf8')); assert.equal(args[args.indexOf('--host') + 1], '127.0.0.1'); assert.ok(args.includes('none'), 'die eingebaute Intel-Grafik bleibt aus');
  // Eine Antwort, die länger dauert als die Ruhezeit, wird nicht mittendrin abgeschnitten.
  for (let i = 0; i < 9; i++) { await new Promise((r) => { setTimeout(r, 250); }); l.beruehrt(); } assert.equal(l.uebersicht().laeuft, 'a');
  await new Promise((r) => { setTimeout(r, 1900); }); assert.equal(l.uebersicht().laeuft, null); await assert.rejects(fetch(`${x.basis}/models`));
  await assert.rejects(l.starte('k'), /zu wenig Arbeitsspeicher/); await assert.rejects(l.starte('gibtsnicht'), (e) => e.art === 'weg');
});
test('behält, was das Modell gelesen hat, über Pausen und Neustarts, und räumt selbst auf', { skip: process.platform === 'win32' }, async () => {
  const p = pappe(), daten = ordner('modelle'), log = pfad.join(daten, 'klein.gguf.log'), dort = pfad.join(daten, 'gelesen'); fs.writeFileSync(pfad.join(daten, 'klein.gguf'), INHALT);
  const neu = (ruhigMs) => { const l = new Lokal({ programm: p, daten, ruhigMs, extra: [klein('http://127.0.0.1:9/x')] }); danach(() => l.beende()); return l; };
  const tat = () => { const t = fs.existsSync(log) ? fs.readFileSync(log, 'utf8').trim().split('\n').filter(Boolean) : []; fs.rmSync(log, { force: true }); return t; }, da = () => fs.readdirSync(dort).sort();
  let l = neu(60000); await l.starte('klein'); const x = l.kennung('klein', 'Anweisung', []), z = (gespraech, anweisung = x) => ({ anweisung, gespraech });
  assert.match(x, /^[0-9a-f]{16}$/); assert.equal(l.kennung('klein', 'Anweisung', []), x); assert.notEqual(l.kennung('klein', 'Andere', []), x);
  // Eine neue Anweisung muss es selbst lesen, danach liegt sie auf der Platte. Mit dem ersten Auftrag geht es ohne Umweg weiter.
  assert.equal(await l.bringe(z(null)), false); await l.merkeAnweisung(z(null)); assert.deepEqual(tat(), [`save a-${x}`]); assert.equal(await l.bringe(z(null)), true); assert.equal(await l.bringe(z('g1')), true); assert.deepEqual(tat(), []); l.gelesen();
  // Ein anderer Auftrag: Erst kommt das Alte auf die Platte, dann geht es bei der Anweisung los. Und wieder zurück.
  assert.equal(await l.bringe(z('g2')), true); assert.deepEqual(tat(), [`save g-g1-${x}`, `restore a-${x}`]); l.gelesen(); assert.equal(await l.bringe(z('g1')), true); assert.deepEqual(tat(), [`save g-g2-${x}`, `restore g-g1-${x}`]);
  // Fragen anderer Programme und Texte mit Kundendaten kommen nie auf die Platte.
  assert.equal(await l.bringe(null), true); l.gelesen(); assert.equal(await l.bringe(z('g1')), true); assert.deepEqual(tat(), [`restore g-g1-${x}`]);
  // Nach dem Neustart ist alles noch da, auch was beim Beenden noch nicht lag.
  l.gelesen(); await l.beende(); assert.deepEqual(tat(), [`save g-g1-${x}`]); l = neu(100); await l.starte('klein'); assert.equal(await l.bringe(z('g1')), true); assert.deepEqual(tat(), [`restore g-g1-${x}`]);
  // Nach einer Weile Ruhe von selbst, höchstens zwei Aufträge und drei Anweisungen.
  assert.equal(await l.bringe(z('g3')), true); l.gelesen(); await new Promise((r) => { setTimeout(r, 400); }); assert.deepEqual(tat(), [`restore a-${x}`, `save g-g3-${x}`]); assert.deepEqual(da(), [`a-${x}`, `g-g1-${x}`, `g-g3-${x}`]);
  for (const a of ['b', 'c', 'd']) { assert.equal(await l.bringe(z(null, a)), false); await l.merkeAnweisung(z(null, a)); } assert.deepEqual(da(), ['a-b', 'a-c', 'a-d', `g-g1-${x}`, `g-g3-${x}`]); tat();
  // Was sich nicht mehr laden lässt, ist weg, und es liest neu.
  fs.writeFileSync(pfad.join(dort, `g-g1-${x}`), 'kaputt'); assert.equal(await l.bringe(z('g1')), false); assert.ok(!da().includes(`g-g1-${x}`));
  // Gelöscht heißt auch hier gelöscht, selbst wenn es gerade noch im Modell steckt.
  assert.equal(await l.bringe(z('g3')), true); l.gelesen(); await l.vergiss('g3'); await l.bringe(z(null, 'b')); assert.deepEqual(da(), ['a-b', 'a-c', 'a-d']);
  await l.entferne('klein'); assert.deepEqual(da(), []);
});
