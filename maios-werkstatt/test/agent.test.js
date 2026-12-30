'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { werkstattMit } = require('./hilfe');
const { behauptet, gibtZu, istEnglisch, istFrage, titelAus } = require('../kern/agent');
const { systemtext } = require('../kern/wissen');
const { WER } = require('../kern/katalog');

const ruf = (name, args) => ({ aufrufe: [{ name, args }] });

test('liest, ändert, prüft und antwortet; alles lässt sich zurücknehmen', async () => {
  const x = await werkstattMit([ruf('read_file', { path: 'marke.css' }), ruf('edit_file', { path: 'marke.css', old_text: 'min-height: 44px', new_text: 'min-height: 48px' }), { text: 'Die Knöpfe sind jetzt 48 Pixel hoch, geändert in marke.css.' }]);
  const vorher = x.lies('marke.css'), r = await x.mach('Mach die Knöpfe auf den Karten 48 Pixel hoch.');
  assert.equal(r.status, 'fertig'); assert.match(x.lies('marke.css'), /min-height: 48px/);
  assert.deepEqual(r.schritte.map((s) => [s.art, s.status]), [['lesen', 'ok'], ['aendern', 'ok']]);
  assert.match(r.texte, /48 Pixel/); assert.equal(r.geaendert[0].datei, 'marke.css'); assert.equal(r.geaendert[0].plus, 1);
  assert.deepEqual(await x.w.rufe('zurueck', { id: r.id }), ['marke.css']); assert.equal(x.lies('marke.css'), vorher);
});

test('nach einer Änderung steht im Gespräch, welche Zeile es war: „noch höher“ ändert dieselbe', async () => {
  // Gemma, 29.12.2026: „Mach sie noch etwas größer“ hängte eine zweite Regel an, ohne die Grenze fürs Handy.
  const aendere = (alt, neu) => ruf('edit_file', { path: 'marke.css', old_text: `min-height: ${alt}px`, new_text: `min-height: ${neu}px` }), da = { text: 'Fertig, geändert in marke.css.' };
  const x = await werkstattMit([aendere(44, 48), da, aendere(48, 50), da, ruf('write_file', { path: 'infos/neu.html', content: '<p>Neu</p>\n' }), da, { text: 'Ja.' }]), notiz = () => x.m.gesehen.at(-1).messages.map((m) => m.content).filter((t) => /Changed just now/.test(t));
  const { id } = await x.mach('Knöpfe höher'); await x.mach({ auftrag: id, text: 'Noch höher' });
  assert.match(notiz()[0], /Changed just now:\n- marke\.css, line 4: \.m-karte-knoepfe > \* \{ min-height: 48px; \}\n.*edit these lines again/);
  await x.mach({ auftrag: id, text: 'Und eine Seite dazu' }); assert.match(notiz().at(-1), /line 4: .*50px/); await x.mach({ auftrag: id, text: 'Alles gut?' }); assert.match(notiz().at(-1), /- infos\/neu\.html \(new file\)/); assert.doesNotMatch(notiz().at(-1).split('Changed just now').at(-1), /edit these lines/);
});

test('reicht der Platz für eine Datei nicht, wird nichts Halbes gespeichert', async () => {
  // Gemma, 28.12.2026: Mitten in der Datei war Schluss, der Dateiname kam nicht mehr an, und alles ging von vorn los.
  const lang = `<h1>Ganz</h1>\n${'<p>Zeile</p>\n'.repeat(40)}`, x = await werkstattMit([{ aufrufe: [{ name: 'write_file', args: { content: '<h1>Halb' } }], grund: 'length' }, ruf('write_file', { path: 'neu.html', content: lang }), { text: 'Die Seite ist da.' }]);
  const r = await x.mach('Bau eine neue Seite neu.html.'); assert.match(x.m.gesehen[1].messages.at(-1).content, /cut off[\s\S]*nothing was saved/); assert.equal(x.lies('neu.html'), lang); assert.deepEqual(r.schritte.map((s) => s.status), ['fehler', 'ok']);
  assert.ok(x.ereignisse.some((e) => e.art === 'entsteht' && e.zeilen > 5), 'man sieht, wie viele Zeilen es schon sind');
});

test('auf „welches LLM?“ kann das Modell seinen Namen nennen, und nach Fragen verlangt niemand einen Bericht über Dateien', async () => {
  for (const modus of ['machen', 'fragen']) { const x = await werkstattMit([{ text: 'Gerade antwortet test-modell.' }]), r = await x.mach({ text: 'welches llm?', modus }), s = x.m.gesehen[0].messages[0].content; assert.equal(r.anfragen, 1); assert.match(s, /run on the language model "test-modell" from/); assert.doesNotMatch(s, /\{\{/); }
  const t = (umfang) => systemtext({ projekt: { name: 'Shop', istMaios: true, ordner: '.' }, modus: 'machen', umfang, dateien: ['a.js'] }); assert.match(t('gross'), /After a change say what is different now[\s\S]*question gets just its answer/); for (const u of ['gross', 'klein']) assert.ok(t(u).includes(WER), u);
});

test('ganze Dateien am Stück nur dort, wo etwas Neues entsteht, nicht im Shop', async () => {
  const x = await werkstattMit([{ text: 'Gut.' }]), echt = x.w.wechsler.frage.bind(x.w.wechsler), lang = []; x.w.wechsler.frage = (a, b) => { lang.push(b.lang); return echt(a, b); };
  await x.mach('Mach die Knöpfe größer.'); const { ordner } = await x.w.rufe('neuesProjekt', { name: 'Snake' }); await x.w.rufe('projekt', { ordner }); assert.equal(lang.pop(), false);
  await x.mach({ text: 'Wie fange ich an?', modus: 'fragen' }); assert.equal(lang.pop(), false); await x.mach('Bau ein Spiel.'); assert.equal(lang.pop(), true);
});

test('wer eine Änderung nur behauptet, muss sie machen', async () => {
  // Gemma, 28.12.2026: „The button height has been increased“, geändert war nichts.
  const x = await werkstattMit([{ text: 'Ich habe die Überschrift in index.html geändert.' }, ruf('edit_file', { path: 'index.html', old_text: 'Willkommen', new_text: 'Schön, dass du da bist' }), { text: 'Die Überschrift ist geändert.' }]);
  const r = await x.mach('Ändere die Überschrift auf der Startseite.');
  assert.match(x.lies('index.html'), /Schön, dass du da bist/); assert.equal(r.anfragen, 3);
  assert.match(x.m.gesehen[1].messages.at(-1).content, /have not changed any file/);
});

test('bleibt es bei der Behauptung, steht die Wahrheit darunter', async () => {
  const x = await werkstattMit([{ text: 'Ich habe die Überschrift in index.html geändert.' }]);
  const r = await x.mach('Ändere die Überschrift auf der Startseite.'), h = r.teile.filter((t) => t.typ === 'hinweis');
  assert.equal(r.anfragen, 3); assert.equal(h.length, 1); assert.match(h[0].text, /keine Datei geändert/);
  assert.equal(r.teile.filter((t) => t.typ === 'text').length, 1); // die falschen Sätze davor sind weg
});

test('auf eine Frage reicht eine Antwort, auch mit Code darin und im Modus „Machen“', async () => {
  const x = await werkstattMit([{ text: 'Der Server rechnet das aus:\n```js\nversand(land)\n```\nDie Länder wurden dort ergänzt.' }]);
  const r = await x.mach('Woher weiß der Warenkorb, was der Versand kostet?');
  assert.equal(r.anfragen, 1); assert.ok(!r.teile.some((t) => t.typ === 'hinweis'));
  for (const t of ['Wo steht der Preis?', 'Erklär mir die Kasse', 'Der Preis ist grau, warum?']) assert.ok(istFrage(t), t);
  for (const t of ['Kannst du den Knopf größer machen?', 'Ändere die Farbe', 'Mach den Preis größer, ok?', 'Der Preis soll größer sein.']) assert.ok(!istFrage(t), t);
});

test('mit einem Fehler in der Datei ist der Auftrag nicht fertig', async () => {
  const x = await werkstattMit([ruf('edit_file', { path: 'home.js', old_text: "module.exports = { karte };", new_text: "module.exports = { karte ;" }), { text: 'Fertig, ist erledigt.' }, ruf('edit_file', { path: 'home.js', old_text: "module.exports = { karte ;", new_text: "module.exports = { karte };\n// Ende" }), { text: 'Jetzt stimmt es.' }]);
  const r = await x.mach('Ergänze am Ende von home.js einen Kommentar.');
  assert.equal(r.schritte[0].status, 'warnung'); assert.match(x.m.gesehen[2].messages.at(-1).content, /Not finished: home\.js/);
  assert.match(x.lies('home.js'), /\/\/ Ende/);
});

test('Kasse nur nach einem Ja, und ein Nein gilt', async () => {
  const auf = [ruf('edit_file', { path: 'price-validator.js', old_text: 'module.exports = {};', new_text: 'module.exports = { x: 1 };' }), { text: 'Ohne deine Erlaubnis habe ich nichts geändert.' }];
  const nein = await werkstattMit(auf, { ja: false }), v = nein.lies('price-validator.js'), r = await nein.mach('Ändere den Preisprüfer.');
  assert.equal(r.schritte[0].status, 'abgelehnt'); assert.equal(nein.lies('price-validator.js'), v);
  const f = nein.ereignisse.find((e) => e.art === 'frage').frage; assert.equal(f.bereich, 'Kasse und Zahlung');
  const ja = await werkstattMit(auf); await ja.mach('Ändere den Preisprüfer.'); assert.match(ja.lies('price-validator.js'), /x: 1/);
});

test('.env kommt nie beim Modell an', async () => {
  const x = await werkstattMit([ruf('read_file', { path: '.env' }), ruf('search', { query: 'sk_live' }), ruf('run_command', { command: 'cat .env' }), { text: 'Das ist gesperrt.' }]);
  const r = await x.mach({ text: 'Zeig mir die Zugangsdaten.', modus: 'machen' });
  assert.deepEqual(r.schritte.map((s) => s.status), ['fehler', 'ok', 'abgelehnt']);
  assert.ok(!JSON.stringify(x.m.gesehen).includes('abcdefghijklmnop1234567890'));
});

test('im Modus „Fragen“ gibt es kein Werkzeug zum Schreiben', async () => {
  const x = await werkstattMit([{ text: 'Der Versand kostet nichts, das steht in infos/versand.html.' }]);
  await x.mach({ text: 'Was kostet der Versand?', modus: 'fragen' });
  const namen = x.m.gesehen[0].tools.map((t) => t.function.name);
  assert.ok(namen.includes('search')); for (const n of ['edit_file', 'write_file', 'run_command']) assert.ok(!namen.includes(n), n);
});

test('Anhalten beendet sofort, danach geht es weiter', async () => {
  const x = await werkstattMit((r, n) => (n === 0 ? { text: 'Ein sehr langer Text, '.repeat(40), langsam: 20 } : { text: 'Weiter geht es.' }));
  const p = x.mach({ text: 'Erzähl etwas.', modus: 'fragen' }); await new Promise((r) => setTimeout(r, 350));
  for (const a of x.w.offen.values()) a.stopp();
  const r = await p; assert.equal(r.status, 'gestoppt'); assert.ok(r.dauer < 3000);
  const z = await x.mach({ auftrag: r.id, text: 'Mach weiter.' }); assert.equal(z.status, 'fertig');
});

test('nach einem Abbruch bleibt kein Aufruf ohne Antwort im Verlauf', async () => {
  let w; const x = await werkstattMit((r, n) => (n === 0 ? { aufrufe: [{ name: 'run_command', args: { command: 'npm run lint' } }, { name: 'read_file', args: { path: 'home.js' } }] } : { text: 'ok, erledigt ist nichts.' }), { ja: () => { for (const a of w.offen.values()) a.stopp(); return { ja: false }; } });
  w = x.w; x.w.on('ereignis', (e) => { if (e.art === 'schritt' && e.schritt.art === 'befehl') for (const a of w.offen.values()) a.stopp(); });
  const r = await x.mach('Prüf den Stil.'); assert.equal(r.status, 'gestoppt');
  await x.mach({ auftrag: r.id, text: 'Und jetzt?', modus: 'fragen' });
  const m = x.m.gesehen.at(-1).messages, rufe = m.flatMap((n) => (n.tool_calls || []).map((c) => c.id)), da = m.filter((n) => n.role === 'tool').map((n) => n.tool_call_id);
  assert.deepEqual(rufe.sort(), da.sort());
});

test('Fehler vom Modell wird ein Satz, kein Absturz', async () => {
  const x = await werkstattMit([{ status: 401, rumpf: { error: { message: 'Invalid API Key' } } }]);
  const r = await x.mach('Hallo, wie geht der Versand?'); assert.equal(r.status, 'fehler'); assert.equal(r.fehler.art, 'schluessel'); assert.match(r.fehler.text, /Schlüssel/);
});

test('Aufrufe, die ein Modell in den Text schreibt, werden erkannt', async () => {
  const x = await werkstattMit([{ text: 'Ich sehe nach.\n<tool_call>\n{"name": "read_file", "arguments": {"path": "marke.css"}}\n</tool_call>' }, { text: 'Die Schrift ist 32 Pixel groß.' }]);
  const r = await x.mach({ text: 'Wie groß ist die Überschrift?', modus: 'fragen' }); assert.equal(r.schritte.length, 1); assert.equal(r.schritte[0].status, 'ok');
});

test('Erkennen von Behauptungen, Eingeständnissen und Englisch', () => {
  for (const t of ['Ich habe marke.css angepasst.', 'Der Knopf ist jetzt größer.', 'I have updated the file marke.css.', 'The button height has been increased.']) assert.ok(behauptet(t), t);
  for (const t of ['Der Versand kostet nichts.', 'Welche Seite meinst du?']) assert.ok(!behauptet(t), t);
  for (const t of ['Ich habe nichts geändert, weil es schon stimmt.', 'Das konnte ich leider nicht finden.', 'Der Text steht schon so da.']) assert.ok(gibtZu(t), t);
  assert.ok(istEnglisch('The button is now taller and the change is in the file marke.css for all pages.')); assert.ok(!istEnglisch('Der Knopf ist jetzt höher, die Änderung steht in marke.css.'));
  assert.equal(titelAus('Bitte ändere die Farbe. Und dann noch mehr.'), 'Ändere die Farbe'); assert.ok(titelAus('a '.repeat(80)).length < 62);
});
