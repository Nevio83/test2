'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const pfad = require('path');
const http = require('http');
const { Schnittstelle, neuerSchluessel, nachrichtenAus } = require('../kern/schnittstelle');
const { FernWechsler } = require('../kern/fern');
const { Wechsler } = require('../kern/wechsler');
const { WER } = require('../kern/katalog');
const { falschesModell, danach, ordner } = require('./hilfe');

async function bau(antworten) {
  const m = await falschesModell(antworten), schluessel = neuerSchluessel(), w = new Wechsler({ zugang: async (i) => (i === 'lmstudio' ? { basis: m.basis } : null) });
  const s = new Schnittstelle({ wechsler: w, schluessel: () => schluessel, version: '1', rufe: { da: () => true, summe: ({ a, b }) => a + b, kaputt: () => { throw new Error('geht nicht'); } } }), port = await s.starte(0); danach(() => s.beende());
  const ruf = (weg, o = {}) => fetch(`http://127.0.0.1:${port}${weg}`, { ...o, headers: { authorization: `Bearer ${schluessel}`, 'content-type': 'application/json', ...(o.headers || {}) } });
  const chat = (r) => ruf('/v1/chat/completions', { method: 'POST', body: JSON.stringify(r) });
  return { m, w, s, port, schluessel, ruf, chat };
}

test('nur mit Schlüssel und nur für Programme auf diesem Rechner', async () => {
  const x = await bau([{ text: 'a' }]);
  assert.equal((await x.ruf('/v1/models', { headers: { authorization: 'Bearer falsch' } })).status, 401); assert.equal((await x.ruf('/v1/models', { headers: { origin: 'https://boese.example' } })).status, 403);
  const status = await new Promise((r) => { http.get({ host: '127.0.0.1', port: x.port, path: '/v1/models', headers: { host: 'umgebogen.example', authorization: `Bearer ${x.schluessel}` } }, (a) => { a.resume(); r(a.statusCode); }); }); assert.equal(status, 403);
  assert.equal((await fetch(`http://127.0.0.1:${x.port}/`).then((a) => a.json())).programm, 'Maios Werkstatt');
});
test('spricht wie OpenAI: Liste, am Stück, als Strom, mit Werkzeugen', async () => {
  const x = await bau((r) => (r.tools ? { aufrufe: [{ name: 'wetter', args: { ort: 'Bonn' } }] } : { text: 'Guten Tag', denken: 'hm' }));
  const l = (await (await x.ruf('/v1/models')).json()).data.map((m) => m.id); assert.deepEqual(l.slice(0, 3), ['maios-auto', 'maios-cloud', 'maios-laptop']); assert.ok(l.includes('lmstudio/test-modell'));
  const a = await (await x.chat({ model: 'maios-auto', messages: [{ role: 'system', content: 's' }, { role: 'user', content: 'Hallo' }] })).json(); assert.equal(a.choices[0].message.content, 'Guten Tag'); assert.equal(a.choices[0].finish_reason, 'stop'); assert.equal(a.usage.total_tokens, 120); assert.equal(x.m.gesehen[0].messages[0].content, 's');
  const t = await (await x.chat({ model: 'lmstudio/test-modell', stream: true, stream_options: { include_usage: true }, messages: [{ role: 'user', content: 'Hallo' }] })).text(), st = t.split('\n').filter((z) => z.startsWith('data: {')).map((z) => JSON.parse(z.slice(6)));
  assert.equal(st.map((s) => (s.choices[0] && s.choices[0].delta.content) || '').join(''), 'Guten Tag'); assert.equal(st.at(-1).usage.completion_tokens, 20); assert.match(t, /data: \[DONE\]\n\n$/);
  const w = await (await x.chat({ model: 'maios-laptop', messages: [{ role: 'user', content: 'Wetter?' }], tools: [{ type: 'function', function: { name: 'wetter', parameters: { type: 'object', properties: { ort: { type: 'string' } } } } }] })).json();
  assert.equal(w.choices[0].finish_reason, 'tool_calls'); assert.deepEqual(JSON.parse(w.choices[0].message.tool_calls[0].function.arguments), { ort: 'Bonn' });
  assert.equal((await x.chat({ messages: [] })).status, 400); assert.equal((await x.chat({ model: 'maios-cloud', messages: [{ role: 'user', content: 'a' }] })).status, 503);
});
test('Nachrichten mit Bildern und Werkzeugantworten kommen richtig an', () => {
  const n = nachrichtenAus([{ role: 'user', content: [{ type: 'text', text: 'Was ist das?' }, { type: 'image_url', image_url: { url: 'data:image/png;base64,QUJD' } }] }, { role: 'assistant', content: null, tool_calls: [{ id: 'a', function: { name: 'f', arguments: '{"x":1}' } }] }, { role: 'tool', tool_call_id: 'a', content: 'da' }]).nachrichten;
  assert.deepEqual(n[0].bilder, [{ mime: 'image/png', daten: 'QUJD' }]); assert.deepEqual(n[1].aufrufe, [{ id: 'a', name: 'f', args: { x: 1 } }]); assert.equal(n[2].ergebnisse[0].name, 'f');
});

async function fern(x) { const daten = ordner('app'); fs.writeFileSync(pfad.join(daten, 'verbindung.json'), JSON.stringify({ port: x.port, schluessel: x.schluessel })); return new FernWechsler({ daten, starten: false }); }
test('VS Code bekommt über die App dieselben Stücke wie direkt', async () => {
  const x = await bau([{ text: 'Hallo aus der App', denken: 'hm' }]), f = await fern(x); assert.equal(await f.verbunden(), true); assert.equal(await f.ruf('summe', { a: 2, b: 3 }), 5); await assert.rejects(f.ruf('kaputt'), /geht nicht/); await assert.rejects(f.ruf('gibtsnicht'), /Gibt es nicht/);
  const l = []; for await (const s of f.frage({ fuer: (u) => ({ system: `${u}: ${WER}`, nachrichten: [{ rolle: 'nutzer', text: 'a' }], werkzeuge: [] }) }, { art: 'text' })) l.push(s);
  assert.equal(l.filter((s) => s.art === 'text').map((s) => s.text).join(''), 'Hallo aus der App'); assert.equal(l.at(-1).art, 'ende'); assert.equal(l.find((s) => s.art === 'modell').ort, 'laptop'); assert.match(x.m.gesehen[0].messages[0].content, /^klein: "[^"]+", in LM Studio on this laptop$/);
});
test('Fehler und Anhalten kommen durch die Leitung', async () => {
  const x = await bau([{ status: 500 }]), f = await fern(x);
  await assert.rejects((async () => { for await (const s of f.frage({ system: '', nachrichten: [{ rolle: 'nutzer', text: 'a' }], werkzeuge: [] }, { quelle: 'cloud' })) void s; })(), (e) => e.art === 'einrichten');
  const y = await bau([{ text: 'a'.repeat(900), langsam: 30 }]), g = await fern(y), ab = new AbortController(); setTimeout(() => ab.abort(), 200);
  await assert.rejects((async () => { for await (const s of g.frage({ system: '', nachrichten: [{ rolle: 'nutzer', text: 'a' }], werkzeuge: [], signal: ab.signal }, {})) void s; })(), (e) => e.name === 'AbortError');
  await y.s.beende(); await assert.rejects(g.ruf('da'), (e) => e.art === 'app' || /fetch failed/.test(e.message)); assert.equal(await new FernWechsler({ daten: ordner('leer') }).verbunden(), false);
});
