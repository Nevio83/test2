'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Wechsler, naechsterTag, dreht } = require('../kern/wechsler');
const { ordne, WER, vorstellung } = require('../kern/katalog');
const { fehlerAus, sekunden } = require('../kern/anbieter/gemeinsam');
const { nachrichtenFuer } = require('../kern/anbieter/openai');
const { inhalte } = require('../kern/anbieter/gemini');
const { rette } = require('../kern/anbieter/rettung');
const { ERFUNDEN, falschesModell } = require('./hilfe');

const frage = { system: 's', nachrichten: [{ rolle: 'nutzer', text: 'Hallo' }], werkzeuge: [] };
async function sammle(strom) { const l = []; for await (const s of strom) l.push(s); return l; }
const text = (l) => l.filter((s) => s.art === 'text').map((s) => s.text).join('');
// eigen = Cloud mit freier Adresse, lmstudio = Dienst auf dem Rechner
async function bau(orte, mehr = {}) { const z = {}; for (const [id, m] of Object.entries(orte)) z[id] = { schluessel: 'x', basis: m.basis }; return new Wechsler({ zugang: async (i) => z[i] || null, ...mehr }); }

test('nimmt das nächste Modell, wenn eins überlastet ist, und merkt es sich', async () => {
  const m = await falschesModell((r) => (r.model === 'gpt-oss-120b' ? { status: 503 } : { text: `Antwort von ${r.model}` }), { modelle: ['gpt-oss-120b', 'gpt-oss-20b'] });
  const w = await bau({ eigen: m }), l = await sammle(w.frage(frage, { art: 'code' }));
  assert.equal(text(l), 'Antwort von gpt-oss-20b'); assert.ok(l.some((s) => s.art === 'verwerfen' && s.grund === 'ueberlastet'));
  await sammle(w.frage(frage, { art: 'code' })); assert.equal(m.gesehen.filter((r) => r.model === 'gpt-oss-120b').length, 1);
  const u = (await w.uebersicht()).find((a) => a.id === 'eigen'); assert.equal(u.modelle.find((x) => x.id === 'gpt-oss-120b').sperre.grund, 'überlastet'); assert.equal(u.modelle.find((x) => x.id === 'gpt-oss-20b').heute.n, 2);
});
test('jedes Modell erfährt, wie es heißt, auch wenn ein anderes einspringt', async () => {
  // 29.12.2026: Auf „welches llm?“ kam „Ich bin ein KI-Assistent“, denn die Anweisung nannte das Modell nicht.
  const m = await falschesModell((r) => (r.model === 'gpt-oss-120b' ? { status: 503 } : { text: 'ok' }), { modelle: ['gpt-oss-120b', 'gpt-oss-20b'] }), w = await bau({ eigen: m });
  await sammle(w.frage({ ...frage, system: `Du bist ${WER}.` }, { art: 'code' })); assert.deepEqual(m.gesehen.map((r) => r.messages[0].content), ['120b', '20b'].map((g) => `Du bist "gpt-oss-${g}" from a service the user added, over the internet.`));
  const v = (anbieter, id, name) => vorstellung({ anbieter, id, name }); assert.equal(v('google', 'x', 'Gemini X'), '"Gemini X" from Google AI Studio, over the internet'); assert.equal(v('laptop', 'gemma-4-e4b', 'Gemma 4 E4B'), '"Gemma 4 E4B", offline on this laptop'); assert.match(v('ollama', 'x', 'X'), /^"X", in Ollama on this laptop$/); assert.doesNotMatch(v('freellmapi', 'auto:smart', 'Auto:smart'), /Auto/);
});
test('wenn ein Modell hängt, startet nach kurzer Zeit das nächste daneben', async () => {
  // 28.12.2026: 5 von 13 Google-Modellen antworteten eine Minute lang nicht.
  const m = await falschesModell((r) => (r.model === 'gpt-oss-120b' ? { text: 'zu spät', verzug: 3000 } : { text: 'schnell' }), { modelle: ['gpt-oss-120b', 'gpt-oss-20b'] });
  const w = await bau({ eigen: m }), t = Date.now(), l = await sammle(w.frage(frage, { art: 'code', rennenMs: 200 }));
  assert.equal(text(l), 'schnell'); assert.ok(Date.now() - t < 1500); assert.ok(l.some((s) => s.art === 'angefragt' && s.nebenher));
});
test('bricht ein Modell mitten im Satz ab, zählt nur die neue Antwort', async () => {
  const m = await falschesModell((r) => (r.model === 'gpt-oss-120b' ? { text: 'Halber Sa', bruch: true } : { text: 'Ganzer Satz.' }), { modelle: ['gpt-oss-120b', 'gpt-oss-20b'] });
  const w = await bau({ eigen: m }), l = await sammle(w.frage(frage, { art: 'code' })); const i = l.findIndex((s) => s.art === 'verwerfen' && !s.leise);
  assert.ok(i > 0); assert.equal(text(l.slice(i)), 'Ganzer Satz.');
});
test('schreibt ein Modell endlos dasselbe, macht das nächste weiter', async () => {
  const m = await falschesModell((r) => (r.model === 'gpt-oss-120b' ? { text: `Fertig. ${'0'.repeat(20000)}` } : { text: 'Fertig.' }), { modelle: ['gpt-oss-120b', 'gpt-oss-20b'] });
  const w = await bau({ eigen: m }), l = await sammle(w.frage(frage, { art: 'code' })), i = l.findIndex((s) => s.art === 'verwerfen' && s.grund === 'wirr');
  assert.ok(i > 0); assert.equal(text(l.slice(i)), 'Fertig.'); assert.ok(text(l.slice(0, i)).length < 1500, 'früh genug abgebrochen');
  for (const t of ['0'.repeat(500), 'ja, gut. '.repeat(60), `${'Die Karte ist jetzt breiter, sie passt an jedes Handy. '.repeat(9)}`]) assert.ok(dreht(t), t.slice(0, 30));
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', '..', 'marke.css'), 'utf8');
  for (let j = 2000; j < css.length; j += 150) assert.ok(!dreht(css.slice(j - 2000, j)), `Fehlalarm bei Zeichen ${j}`);
  assert.ok(!dreht(`| Land | Versand |\n|${'-'.repeat(120)}|\n${Array.from({ length: 40 }, (_, k) => `| Zeile ${k} | 0,00 € |`).join('\n')}`));
});
test('Tageslimit sperrt bis morgen, Minutenlimit nur kurz', () => {
  const tag = fehlerAus(429, JSON.stringify({ error: { message: 'Quota exceeded', details: [{ violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] }] } })); assert.equal(tag.art, 'tageslimit');
  const minute = fehlerAus(429, JSON.stringify({ error: { message: 'Rate limit reached: Limit 10 requests per minute. Please try again in 6.5s' } })); assert.equal(minute.art, 'limit');
  assert.equal(fehlerAus(429, JSON.stringify({ error: { message: 'Quota exceeded, limit: 0, model: gemini-pro' } })).kostet, true);
  assert.equal(fehlerAus(400, '{"error":{"message":"API key not valid. Please pass a valid API key."}}').art, 'schluessel'); assert.equal(fehlerAus(413, 'x').art, 'zu_gross'); assert.equal(fehlerAus(404, 'x').art, 'weg'); assert.equal(fehlerAus(529, 'x').art, 'ueberlastet');
  assert.equal(sekunden('1m30s'), 90000); assert.equal(sekunden('12'), 12000); assert.equal(sekunden('250ms'), 250);
  const z = Date.parse('2026-12-28T15:20:00Z'); assert.equal(new Date(naechsterTag('pazifik', z)).toISOString(), '2026-12-29T08:00:00.000Z'); assert.equal(new Date(naechsterTag('utc', z)).toISOString(), '2026-12-29T00:00:00.000Z');
});
test('Vertrauliches geht nur an Anbieter, die nicht mitlesen', async () => {
  const m = await falschesModell([{ text: 'x' }]), w = await bau({ eigen: m });
  await assert.rejects(sammle(w.frage(frage, { art: 'text', vertraulich: true })), (e) => e.art === 'vertraulich'); assert.equal(m.gesehen.length, 0);
});
test('Zugangsdaten gehen nie hinaus, egal von wo die Frage kommt', async () => {
  // Der Chat von VS Code liest Dateien mit eigenen Werkzeugen, auch eine .env. Der Wechsler ist die letzte Stelle davor.
  const m = await falschesModell([{ text: 'x' }]), w = await bau({ eigen: m }), geheim = ['geheim1234', ERFUNDEN.stripe, 'hunter2hunter2'];
  const nachrichten = [{ rolle: 'nutzer', text: `Was ist ${geheim[1]}?` }, { rolle: 'modell', text: '', aufrufe: [{ id: '1', name: 'read', args: { path: '.env' } }] }, { rolle: 'werkzeug', ergebnisse: [{ id: '1', name: 'read', text: `PORT=3000\nADMIN_PASSWORD=${geheim[2]}` }] }];
  await sammle(w.frage({ system: `CJ_API_KEY=${geheim[0]}`, nachrichten, werkzeuge: [] }, { art: 'text' }));
  const raus = JSON.stringify(m.gesehen[0].messages); for (const g of geheim) assert.ok(!raus.includes(g), g);
  assert.match(raus, /PORT=3000/); assert.ok(nachrichten[2].ergebnisse[0].text.includes(geheim[2]), 'das Gespräch selbst bleibt, wie es ist');
});
test('Auto nimmt die Cloud zuerst, ohne Cloud den Laptop; „Laptop“ fragt nie die Cloud', async () => {
  const c = await falschesModell([{ status: 503 }], { modelle: ['gpt-oss-120b'] }), l = await falschesModell([{ text: 'vom Laptop' }], { modelle: ['gemma-4-e4b'] });
  const w = await bau({ eigen: c, lmstudio: l }); assert.equal(text(await sammle(w.frage(frage, { quelle: 'auto' }))), 'vom Laptop'); assert.equal(c.gesehen.length, 1);
  await sammle(w.frage(frage, { quelle: 'laptop' })); assert.equal(c.gesehen.length, 1);
  // Der Grund muss stimmen: „noch kein Modell geladen“ schickt einen sonst zum Herunterladen, obwohl es nur zu lang war.
  const warum = (mehr, bedarf) => sammle(w.frage({ ...frage, ...mehr }, { quelle: 'laptop', ...bedarf })).then(() => '', (e) => `${e.art}: ${e.message}`);
  assert.match(await warum({ system: 'x'.repeat(200000) }), /^zu_gross: .*zu lang/); assert.match(await warum({}, { bild: true }), /^bild: .*keine Bilder/);
});
// Das Modell auf dem Laptop. kennt: Anweisungen, die es schon gelesen hat · tat: was mit seinem Stand geschah
function laptop(basis, kennt = []) {
  const tat = [], z = (x) => (x ? `${x.anweisung} ${x.gespraech}` : 'fremd');
  return { tat, starte: async () => ({ basis, schluessel: 'x', eigen: {} }), beruehrt() { this.wach = (this.wach || 0) + 1; }, modelle: () => [{ anbieter: 'laptop', id: 'gemma', name: 'Gemma', code: 36, text: 60, tempo: 28, kontext: 16384, ausgabe: 1800, ausgabeLang: 6000, werkzeuge: true, bild: false }],
    kennung: (id, system) => system, bringe: async (x) => { tat.push(`bringe ${z(x)}`); return !x || kennt.includes(x.anweisung); }, merkeAnweisung: async (x) => { tat.push(`merke ${z(x)}`); kennt.push(x.anweisung); }, gelesen: () => tat.push('gelesen'), vergiss: async (g) => tat.push(`vergiss ${g}`) };
}
test('beim Tippen liest das Modell auf dem Laptop schon die Anweisung, der echte Auftrag geht vor', async () => {
  const m = await falschesModell((r) => ({ text: 'Da.', verzug: r.max_tokens === 1 ? 4000 : 0 }));
  const lokal = laptop(m.basis), w = new Wechsler({ zugang: async (i) => (i === 'laptop' ? {} : null), lokal }), t = Date.now(), warm = w.waerme({ system: 'feste Anweisung', werkzeuge: [] }, { quelle: 'laptop' });
  while (!m.gesehen.length) await new Promise((r) => { setTimeout(r, 10); });
  assert.equal(m.gesehen[0].messages[0].content, 'feste Anweisung'); assert.equal(m.gesehen[0].max_tokens, 1);
  assert.equal(text(await sammle(w.frage(frage, { quelle: 'laptop' }))), 'Da.'); await warm; assert.ok(Date.now() - t < 2000, 'wartet nicht auf das Vorbereiten');
  await sammle(w.frage(frage, { quelle: 'laptop', lang: true })); assert.deepEqual(m.gesehen.slice(-2).map((g) => g.max_tokens), [1800, 6000]); assert.ok(lokal.wach > 1, 'hält das Modell wach, solange die Antwort kommt');
  // Ist die Cloud dran, bleibt der Laptop in Ruhe.
  let gestartet = false; const c = await falschesModell([]), beide = new Wechsler({ zugang: async (i) => (i === 'laptop' ? {} : i === 'eigen' ? { schluessel: 'x', basis: c.basis } : null), lokal: { ...lokal, starte: async () => { gestartet = true; } } });
  await beide.waerme({ system: 's', werkzeuge: [] }, { quelle: 'auto' }); assert.equal(gestartet, false); assert.equal(c.gesehen.length, 0);
});
test('eine Anweisung liest das Modell auf dem Laptop genau einmal, fremde Fragen bleiben von der Platte weg', async () => {
  // 29.12.2026, Nevios Laptop: Nach jeder Pause las es drei Minuten lang alles noch einmal.
  const m = await falschesModell(() => ({ text: 'Da.' })), lokal = laptop(m.basis), w = new Wechsler({ zugang: async (i) => (i === 'laptop' ? {} : null), lokal }), tat = () => lokal.tat.splice(0), kurz = () => m.gesehen.splice(0).map((g) => [g.messages.at(-1).content, g.max_tokens]);
  // Zuerst die Anweisung für sich allein, dann der Auftrag. Beim nächsten nur noch der.
  assert.equal(text(await sammle(w.frage(frage, { quelle: 'laptop', gespraech: 'g1' }))), 'Da.'); assert.deepEqual(kurz(), [['', 1], ['Hallo', 1800]]); assert.deepEqual(tat(), ['bringe s g1', 'merke s g1', 'gelesen']);
  await sammle(w.frage(frage, { quelle: 'laptop', gespraech: 'g2' })); assert.deepEqual(kurz(), [['Hallo', 1800]]); assert.deepEqual(tat(), ['bringe s g2', 'gelesen']);
  // Beim Tippen holt es nur den Stand. Geändert hat sich dabei nichts, also gibt es auch nichts zu speichern.
  await w.waerme({ system: 's', werkzeuge: [] }, { quelle: 'laptop', gespraech: 'g1' }); assert.deepEqual(kurz(), []); assert.deepEqual(tat(), ['bringe s g1']);
  // Ohne gespraech: ein anderes Programm oder ein Text mit Kundendaten
  await sammle(w.frage({ ...frage, system: 'fremd' }, { quelle: 'laptop' })); assert.deepEqual(kurz(), [['Hallo', 1800]]); assert.deepEqual(tat(), ['bringe fremd', 'gelesen']);
  await w.vergiss('g1'); assert.deepEqual(tat(), ['vergiss g1']); await new Wechsler({ zugang: async () => null }).vergiss('g1');
});
test('schreibt es beim Lesen der Anweisung nichts Sichtbares, macht das nichts', async () => {
  // 30.12.2026: Das eine Zeichen war der Anfang eines Aufrufs statt eines Wortes. Der erste Auftrag endete mit „Leere Antwort“, jeder weitere auch.
  for (const nichts of [{ text: '' }, { text: '', grund: 'length' }]) {
    const m = await falschesModell((r) => (r.max_tokens === 1 ? nichts : { text: 'Da.' })), lokal = laptop(m.basis), w = new Wechsler({ zugang: async (i) => (i === 'laptop' ? {} : null), lokal });
    assert.equal(text(await sammle(w.frage(frage, { quelle: 'laptop', gespraech: 'g1' }))), 'Da.'); assert.deepEqual(lokal.tat, ['bringe s g1', 'merke s g1', 'gelesen']);
  }
  const kaputt = await falschesModell([{ status: 500 }]), w = new Wechsler({ zugang: async (i) => (i === 'laptop' ? {} : null), lokal: laptop(kaputt.basis) }); await assert.rejects(sammle(w.frage(frage, { quelle: 'laptop', gespraech: 'g1' })), /hat nicht geantwortet/);
});
test('hört das Modell auf dem Laptop auf, bevor es angefangen hat, bekommt es einen Anstoß', async () => {
  // Nach einer Änderung hört ein kleines Modell gern ohne ein Wort auf. Ohne den Anstoß stünde da „hat nicht geantwortet“, obwohl alles getan ist.
  const m = await falschesModell([{ text: '' }, { text: 'Da.' }, { text: ' ' }, { text: 'Fertig.' }, { text: '' }]), w = new Wechsler({ zugang: async (i) => (i === 'laptop' ? {} : null), lokal: laptop(m.basis, ['s']) }), letzte = () => m.gesehen.splice(0).map((g) => g.messages.at(-1).content);
  assert.equal(text(await sammle(w.frage(frage, { quelle: 'laptop' }))), 'Da.'); let l = letzte(); assert.equal(l[0], 'Hallo'); assert.match(l[1], /^Hallo\n\nGo on now: call a tool, or answer/);
  const nachher = [...frage.nachrichten, { rolle: 'modell', text: '', aufrufe: [{ id: '1', name: 'edit_file', args: {} }] }, { rolle: 'werkzeug', ergebnisse: [{ id: '1', name: 'edit_file', text: 'Saved.' }] }];
  assert.equal(text(await sammle(w.frage({ ...frage, nachrichten: nachher }, { quelle: 'laptop' }))).trim(), 'Fertig.'); l = letzte(); assert.equal(l[0], 'Saved.'); assert.match(l[1], /^Saved\.\n\nGo on now/); assert.equal(nachher[2].ergebnisse[0].text, 'Saved.');
  // Kommt auch dann nichts, sagt sie es. Gesperrt wird das einzige Modell auf dem Laptop deswegen nie.
  for (let i = 0; i < 3; i++) await assert.rejects(sammle(w.frage(frage, { quelle: 'laptop' })), /hat nicht geantwortet: Leere Antwort/);
  assert.equal(m.gesehen.length, 6);
});
test('ein eigenes Bild braucht ein Modell mit Augen, ein Bildschirmfoto der Werkstatt nur zur Not', async () => {
  // 28.12.2026: Nach einem Bildschirmfoto stand da „alle Modelle belegt“, dabei konnte das einzige nur keine Bilder ansehen.
  const m = await falschesModell([{ text: 'weiter' }], { modelle: ['gpt-oss-120b'] }), w = await bau({ eigen: m }), b = { mime: 'image/png', daten: 'eA==' };
  const foto = { system: 's', nachrichten: [{ rolle: 'nutzer', text: 'Größer' }, { rolle: 'modell', text: '', aufrufe: [{ id: '1', name: 'look_at_page', args: {} }] }, { rolle: 'werkzeug', ergebnisse: [{ id: '1', name: 'look_at_page', text: 'Screenshot of /.', bild: b }] }], werkzeuge: [] };
  assert.equal(text(await sammle(w.frage(foto, { art: 'code', bild: 'gern' }))), 'weiter'); assert.match(JSON.stringify(m.gesehen[0].messages), /You cannot see pictures/); assert.ok(!/image_url/.test(JSON.stringify(m.gesehen[0].messages)));
  await assert.rejects(sammle(w.frage({ ...frage, nachrichten: [{ rolle: 'nutzer', text: 'Was ist das?', bilder: [b] }] }, { art: 'text', bild: true })), (e) => e.art === 'bild' && /Bilder ansehen/.test(e.message)); assert.equal(m.gesehen.length, 1);
});
test('ohne alles sagt es, dass etwas einzurichten ist, ohne Netz etwas anderes', async () => {
  const w = await bau({}); await assert.rejects(sammle(w.frage(frage)), (e) => e.art === 'einrichten');
  const o = await bau({ eigen: { basis: 'http://127.0.0.1:9/v1' } }); await assert.rejects(sammle(o.frage(frage)), (e) => e.art === 'offline');
});
test('Anhalten beendet die Anfrage beim Anbieter', async () => {
  const m = await falschesModell([{ text: 'a'.repeat(900), langsam: 30 }]), w = await bau({ eigen: m }), ab = new AbortController(); setTimeout(() => ab.abort(), 250);
  await assert.rejects(sammle(w.frage({ ...frage, signal: ab.signal })), (e) => e.name === 'AbortError');
});
test('ein Aufruf mit unnötig langem Text wird auf dem Laptop früh abgebrochen', async () => {
  // Gemma schrieb am 28.12.2026 fünf Minuten lang die halbe marke.css in einen Aufruf.
  const m = await falschesModell([{ aufrufe: [{ name: 'edit_file', args: { path: 'a.css', old_text: 'x'.repeat(9000), new_text: 'y' } }] }], { modelle: ['gemma-4-e4b'] }), w = await bau({ lmstudio: m });
  const l = await sammle(w.frage({ ...frage, werkzeuge: [{ name: 'edit_file', description: '', parameters: {} }] })), a = l.find((s) => s.art === 'aufruf'); assert.equal(a.args._zuLang, true);
});

test('sortiert unbrauchbare und bezahlte Modelle aus', () => {
  const g = ordne('google', ['gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-4-carbon', 'gemini-3-flash-image', 'text-embedding-004', 'gemini-robotics-er-2', 'gemini-flash-latest', 'gemini-3.5-flash-tts'].map((id) => ({ id })));
  assert.deepEqual(g.map((m) => m.id).sort(), ['gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-4-carbon']); assert.ok(g.find((m) => m.id === 'gemini-4-carbon').kostet);
  assert.deepEqual(ordne('openrouter', [{ id: 'a/b:free' }, { id: 'a/c' }]).map((m) => m.id), ['a/b:free']);
});
test('das Gespräch kommt bei beiden Arten von Anbietern richtig an', () => {
  const v = [{ rolle: 'nutzer', text: 'a', bilder: [{ mime: 'image/png', daten: 'QQ==' }] }, { rolle: 'modell', text: '', aufrufe: [{ id: '1', name: 'search', args: { query: 'x' } }] }, { rolle: 'werkzeug', ergebnisse: [{ id: '1', name: 'search', text: 'da' }] }];
  const o = nachrichtenFuer('sys', v, { bilder: true }); assert.deepEqual(o.map((m) => m.role), ['system', 'user', 'assistant', 'tool']); assert.equal(o[1].content[1].image_url.url, 'data:image/png;base64,QQ=='); assert.equal(o[2].tool_calls[0].function.arguments, '{"query":"x"}');
  const g = inhalte(v); assert.deepEqual(g.map((m) => m.role), ['user', 'model', 'user']); assert.equal(g[1].parts[0].functionCall.name, 'search'); assert.ok(g[1].parts[0].thoughtSignature);
});
test('rettet Aufrufe in fremden Schreibweisen', () => {
  const n = ['read_file', 'search'];
  for (const t of ['<tool_call>{"name":"search","arguments":{"query":"a"}}</tool_call>', '```json\n{"name": "search", "arguments": {"query": "a"}}\n```', '<function=search><parameter=query>a</parameter></function>']) { const r = rette.aufrufe(t, n); assert.equal(r.aufrufe.length, 1, t); assert.deepEqual(r.aufrufe[0], { name: 'search', args: { query: 'a' } }, t); }
  const liste = rette.aufrufe('Ich suche.\n```json\n[\n  {"file": "x.html", "method": "search", "args": {"query": "a"}},\n  {"file": "x.html", "method": "read_file", "args": {"path": "x.html"}}\n]\n```', n);
  assert.deepEqual(liste, { aufrufe: [{ name: 'search', args: { query: 'a' } }, { name: 'read_file', args: { path: 'x.html' } }], text: 'Ich suche.' }); assert.equal(rette.aufrufe('```json\n[{"file": "x.html", "line": 100, "text": "<b>"}]\n```', n).aufrufe.length, 0);
  for (const t of ['search{query: "a"}', 'call:search{query:<|"|>a<|"|>}', 'search(query="a")', '```tool_code\nsearch({"query": "a"})\n```']) assert.deepEqual(rette.aufrufe(t, n), { aufrufe: [{ name: 'search', args: { query: 'a' } }], text: '' }, t);
  // Wie in Python, 30.12.2026: „print(read_file(path='index.html', start_line=145, end_line=146))“ stand als Antwort da.
  assert.deepEqual(rette.aufrufe("Ich sehe nach.\nprint(read_file(path='index.html', start_line=145, end_line=146))", n), { aufrufe: [{ name: 'read_file', args: { path: 'index.html', start_line: 145, end_line: 146 } }], text: 'Ich sehe nach.' });
  assert.deepEqual(rette.aufrufe(`search(query='a) "b" it\\'s', path="""x\n"y"\n""")`, n), { aufrufe: [{ name: 'search', args: { query: 'a) "b" it\'s', path: 'x\n"y"\n' } }], text: '' });
  assert.equal(rette.aufrufe('So sieht JSON aus: {"name": "Kaffee", "preis": 3}', n).aufrufe.length, 0);
  for (const t of ['So geht es:\nsearch(query)', 'In JavaScript heißt das search{query: 1}', 'finde{query: "a"}']) assert.equal(rette.aufrufe(t, n).aufrufe.length, 0, t);
});
