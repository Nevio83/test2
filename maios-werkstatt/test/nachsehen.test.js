'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const pfad = require('path');
const { execFileSync } = require('child_process');
const { werkstattMit, kleinerShop } = require('./hilfe');
const { pruefungen, seitenZu, testsZu, neue, rote, alsDatei, notiere } = require('../kern/nachsehen');
const { Projekt } = require('../kern/projekt');

delete process.env.NODE_TEST_CONTEXT; // sonst hält sich „node --test“ hier drin für einen Teil dieses Laufs und tut nichts

const aendere = (path, old_text, new_text) => ({ aufrufe: [{ name: 'edit_file', args: { path, old_text, new_text } }] });
const zettel = (r) => r.schritte.map((s) => [s.art, s.status, s.kurz]);
// Ein Blick im Kleinen: Was 999px breit ist, ragt über den Rand. Geholt wird wie im echten Fenster, der Browser-Name verrät, welcher Stand gemeint ist.
const blicke = [];
const ansicht = async ({ adresse, seite, nurMessen, geraet, kennung = '' }) => {
  assert.deepEqual([nurMessen, geraet], [true, 'handy']); blicke.push(seite + kennung); const maengel = [];
  for (const p of [seite, '/marke.css']) { const a = await fetch(adresse + p, { headers: { 'user-agent': `Chrome ${kennung}`.trim() } }); if (/999px/.test(await a.text())) maengel.push({ was: `ragt ${p}`, px: 46, kurz: '„Los“ ragt 46 px über den Rand', text: 'button.los "Los" sticks out 46 px.' }); }
  return { maengel };
};
const BREIT = aendere('marke.css', 'min-height: 44px', 'min-height: 44px; width: 999px'), SCHMAL = aendere('marke.css', 'width: 999px', 'width: 99%');

test('ragt nach einer Änderung etwas über den Rand, richtet es das Modell, bevor die Antwort gilt', async () => {
  // Gemini, 29.12.2026: Der Knopf des neuen Einkaufszettels lag am Handy halb draußen, gemeldet wurde „für Smartphones optimiert“.
  const x = await werkstattMit([BREIT, { text: 'Fertig, alles passt.' }, SCHMAL, { text: 'Die Knöpfe sind jetzt breiter.' }], { mehr: { ansicht } }), r = await x.mach('Mach die Knöpfe breiter');
  assert.deepEqual(zettel(r).filter(([a]) => a === 'pruefen'), [['pruefen', 'warnung', '„Los“ ragt 46 px über den Rand'], ['pruefen', 'ok', 'in Ordnung']]); assert.equal(r.schritte.at(-1).ziel, 'Startseite am Handy');
  assert.match(x.m.gesehen[2].messages.at(-1).content, /found:\n- \/ on a phone \(390 px wide\): button\.los "Los" sticks out 46 px[\s\S]*word for word[\s\S]*\nFertig, alles passt\.$/, 'mit seiner Antwort von eben, sonst berichtet es nur noch vom Richten'); assert.equal(r.texte, 'Die Knöpfe sind jetzt breiter.');
  assert.deepEqual(r.teile.map((t) => t.typ), ['schritt', 'schritt', 'schritt', 'schritt', 'text'], 'die Antwort steht unter den Prüfungen, die falsche ist weg'); assert.equal(r.anfragen, 4);
  assert.ok(x.ereignisse.some((e) => e.art === 'schritt' && e.schritt.art === 'pruefen' && e.vor === r.teile.at(-1).id), 'auch auf dem Bildschirm steht der Schritt darüber');
});
test('was vorher schon über den Rand ragte, zählt nicht', async () => {
  blicke.length = 0; const x = await werkstattMit([aendere('marke.css', 'min-height: 44px', 'min-height: 48px'), { text: 'Höher.' }], { mehr: { ansicht }, shop: kleinerShop({ 'index.html': '<html><head><link rel="stylesheet" href="marke.css?v=2"></head><body><div style="width:999px">x</div></body></html>' }) });
  const r = await x.mach('Mach die Knöpfe höher'); assert.deepEqual(zettel(r).at(-1), ['pruefen', 'ok', 'in Ordnung']); assert.equal(r.anfragen, 2); assert.deepEqual(blicke, ['/', '/MaiosVorher']);
  assert.deepEqual(neue([{ was: 'a', px: 50 }, { was: 'b', px: 9 }, { was: 'c' }], [{ was: 'a', px: 20 }, { was: 'b', px: 8 }]).map((m) => m.was), ['a', 'c'], 'schlimmer geworden zählt');
});
test('bleibt etwas offen, steht es darunter, und in der nächsten Runde gilt es nicht als alter Mangel', async () => {
  const mehr = (n) => aendere('marke.css', /^1/.test(n) ? '999px' : `999px /* ${n - 1} */`, `999px /* ${n} */`);
  const x = await werkstattMit([BREIT, { text: 'a' }, mehr(1), { text: 'b' }, mehr(2), { text: 'c' }, mehr(3), { text: 'd' }, SCHMAL, { text: 'Jetzt passt es.' }], { mehr: { ansicht } }), r = await x.mach('Mach die Knöpfe breiter');
  assert.equal(r.anfragen, 6); assert.equal(r.texte, 'c'); assert.deepEqual(r.teile.filter((t) => t.typ === 'hinweis').map((t) => t.text), ['Beim Nachsehen aufgefallen: Startseite am Handy: „Los“ ragt 46 px über den Rand. Soll das nicht so bleiben, schreib „richte das“.']);
  const n = await x.mach({ auftrag: r.id, text: 'richte das' }); assert.deepEqual(zettel(n).filter(([a]) => a === 'pruefen').map((s) => s[1]), ['warnung', 'ok']); assert.equal(n.texte, 'Jetzt passt es.');
});
test('ändert das Modell nach dem Hinweis nichts, fragt niemand noch einmal', async () => {
  const x = await werkstattMit([BREIT, { text: 'a' }, { text: 'So breit wolltest du es.' }], { mehr: { ansicht } }), r = await x.mach('Mach die Knöpfe 999px breit');
  assert.equal(r.anfragen, 3); assert.equal(r.texte, 'So breit wolltest du es.'); assert.equal(r.teile.filter((t) => t.typ === 'hinweis').length, 1);
});
test('lässt sich die Seite nicht ansehen, steht nichts von einer Prüfung da', async () => {
  for (const kaputt of [async () => ({ fehler: 'zu langsam' }), async () => { throw new Error('App ist zu'); }, async () => ({ bild: {}, text: 'ältere App' })]) { const x = await werkstattMit([BREIT, { text: 'a' }], { mehr: { ansicht: kaputt } }), r = await x.mach('Mach die Knöpfe breiter'); assert.deepEqual(r.schritte.map((s) => s.art), ['aendern']); assert.equal(r.anfragen, 2); assert.equal(r.status, 'fertig'); }
});

const TEST = "const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), home = fs.readFileSync(require.resolve('../home.js'), 'utf8');\ntest('der Kaufknopf heißt, wie er heißen muss', () => assert.match(home, /In den Warenkorb/));\ntest('war noch nie in Ordnung', () => assert.match(home, /gibt es nicht/));\n";
test('von den Prüfungen des Shops laufen die passenden, gezählt wird nur, was vorher stimmte', async () => {
  const shop = kleinerShop({ 'test/knopf.test.js': TEST, 'test/versand.test.js': "throw new Error('gehört nicht dazu: versand.html');\n" });
  const x = await werkstattMit([aendere('home.js', 'In den Warenkorb', 'Kaufen'), { aufrufe: [{ name: 'run_command', args: { command: 'npm test' } }] }, { text: 'Der Knopf heißt jetzt anders.' }, aendere('home.js', '>Kaufen<', '>In den Warenkorb legen<'), { text: 'Der Knopf heißt jetzt „In den Warenkorb legen“.' }], { shop });
  const r = await x.mach('Kürz den Text im Knopf'); assert.deepEqual(zettel(r), [['aendern', 'ok', 'geprüft, in Ordnung'], ['befehl', 'ok', 'macht die Werkstatt gleich selbst'], ['pruefen', 'warnung', '„der Kaufknopf heißt, wie er heißen muss“'], ['aendern', 'ok', 'geprüft, in Ordnung'], ['pruefen', 'ok', '1 in Ordnung, 1 war es schon vorher nicht']]);
  assert.match(x.m.gesehen[3].messages.at(-1).content, /own check "der Kaufknopf heißt, wie er heißen muss" \(test\/knopf\.test\.js:2\) passed before your change and fails now: The input did not match[\s\S]*Never change the check/);
  // Wer nach den Prüfungen fragt, bekommt sie wirklich.
  const y = await werkstattMit([{ aufrufe: [{ name: 'run_command', args: { command: 'npm test' } }] }, { text: 'Hier gibt es keine.' }]), s = await y.mach('Lass alle Tests laufen'); assert.match(s.schritte[0].kurz, /^Fehler/);
});
test('beendet eine Testdatei den gemeinsamen Lauf, läuft jede für sich', async () => {
  const projekt = new Projekt(kleinerShop({ 'test/ende.test.js': '// home.js\nprocess.exit(0);\n', 'test/knopf.test.js': TEST })), [p] = await pruefungen({ dateien: ['home.js'], alt: new Map(), projekt, vorschau: { betrifftServer: () => false } });
  assert.deepEqual(await p.los(), { kurz: '2 in Ordnung, 1 war es schon vorher nicht', maengel: [] }); assert.equal(await p.los(AbortSignal.abort()), null, 'abgebrochen heißt: nicht geprüft');
});
test('startet der Shop nach der Änderung nicht mehr, erfährt es das Modell', async () => {
  const SERVER = "const http = require('http');\nhttp.createServer((q, a) => a.end('da')).listen(process.env.PORT);\n", shop = kleinerShop({ 'server.js': SERVER, 'node_modules/express/index.js': '' });
  const x = await werkstattMit([aendere('server.js', 'http.createServer', 'http.gibtEsNicht'), { text: 'Fertig.' }, aendere('server.js', 'http.gibtEsNicht', 'http.createServer'), { text: 'Es bleibt, wie es war.' }, aendere('server.js', "a.end('da')", "a.end('hier')"), { text: 'Anders.' }], { shop }), r = await x.mach('Ändere den Server');
  assert.deepEqual(r.schritte.map((s) => [s.ziel, s.kurz]).filter(([z]) => /Start/.test(z)), [['Start des Shops', 'startet nicht mehr']], 'danach ist alles wie vorher, da gibt es nichts zu prüfen'); assert.match(x.m.gesehen[2].messages.at(-1).content, /does not start any more: server\.js:2\n.*gibtEsNicht is not a function/);
  assert.deepEqual(zettel(await x.mach('Und noch etwas')).at(-1), ['pruefen', 'ok', 'in Ordnung']);
});

test('welche Seite eine Änderung zeigt', async () => {
  const projekt = new Projekt(kleinerShop({ 'a/karte.html': '<link rel=stylesheet href="../marke.css"><script src="extra.js"></script>', 'extra.js': '//', 'einsam.js': '//', 'produkte/lampe.html': '<p>' })), z = (dateien, stelle) => seitenZu({ dateien, projekt, stelle });
  assert.deepEqual(await z(['marke.css']), ['/']); assert.deepEqual(await z(['extra.js', 'a/karte.html']), ['/a/karte.html']); assert.deepEqual(await z(['home.js', 'extra.js']), ['/', '/a/karte.html']);
  assert.deepEqual(await z(['produkte/lampe.html', 'marke.css']), ['/produkte/lampe.html', '/']); assert.deepEqual(await z(['marke.css'], { seite: '/infos/versand.html?x=1' }), ['/infos/versand.html', '/']);
  assert.deepEqual(await z(['a/karte.html', 'marke.css']), ['/a/karte.html', '/'], 'was mehrere Seiten teilen, zeigt auch die Startseite'); assert.deepEqual(await z(['marke.css'], { seite: '/a/karte.html' }), ['/a/karte.html'], 'angetippt: genau diese Seite');
  for (const d of ['products.json', 'einsam.js', 'server.js', 'README.md']) assert.deepEqual(await z([d]), [], d);
  assert.deepEqual(['/', '/a/', '/a/b.html?x#y', '/gr%C3%B6%C3%9Fe.html', '/%'].map(alsDatei), ['index.html', 'a/index.html', 'a/b.html', 'größe.html', null]);
});
test('welche Prüfungen zu einer Änderung passen', async () => {
  const t = (s) => `// ${s}\n`, projekt = new Projekt(kleinerShop({ 'test/a.test.js': t("lies('home.js')"), 'test/b.test.js': t("fs.readdirSync(wurzel).filter((n) => n.endsWith('.html'))"), 'test/c.test.js': t("path.join(wurzel, 'infos', name)"), 'test/lauf.js': t('home.js'), 'produkte/lampe.html': '<p>' })), z = async (...dateien) => (await testsZu({ dateien, projekt })).map((d) => d.slice(5, 6)).join('');
  assert.equal(await z('home.js'), 'a'); assert.equal(await z('produkte/lampe.html'), 'b'); assert.equal(await z('infos/versand.html'), 'bc'); assert.equal(await z('home.js', 'test/a.test.js'), '', 'eine Prüfung, die der Auftrag selbst ändert, zählt nicht'); assert.equal(await z('README.md'), '');
});
test('liest aus dem Lauf, was nicht stimmt', () => {
  const tap = `TAP version 13\n# Subtest: Bündel\n    # Subtest: innen\n    not ok 1 - innen\n      ---\n      duration_ms: 1\n      location: 'C:\\\\Shop\\\\test\\\\a.test.js:12:3'\n      failureType: 'testCodeFailure'\n      error: |-\n        Erwartet war etwas\n        ...\n        anderes\n      code: 'ERR_ASSERTION'\n      ...\n    1..1\nnot ok 1 - Bündel\n  ---\n  location: 'C:\\\\Shop\\\\test\\\\a.test.js:10:1'\n  failureType: 'subtestsFailed'\n  error: '1 subtest failed'\n  ...\nnot ok 2 - C:\\\\Shop\\\\test\\\\b.test.js\n  ---\n  failureType: 'testCodeFailure'\n  error: 'test failed'\n  ...\nok 3 - gut\n  ---\n  ...\n# pass 1\n`;
  assert.deepEqual(rote(tap, ['test/a.test.js', 'test/b.test.js']), [{ datei: 'test/a.test.js', zeile: 12, name: 'innen', grund: 'Erwartet war etwas\n...\nanderes' }, { datei: 'test/b.test.js', zeile: null, name: 'b.test.js', grund: 'test failed' }]);
});
test('ein Prozess mit dem alten Stand liest Geändertes wie vorher und kennt Neues nicht', () => {
  const shop = kleinerShop({ 'alt.js': "module.exports = 'neu';\n", 'dazu.js': "module.exports = 'dazu';\n", 'frage.js': "const fs = require('fs'), da = (d) => { try { return require(d); } catch (e) { return e.code; } }; fs.readFile('alt.js', 'utf8', (e, t) => fs.promises.readFile('dazu.js').catch((f) => console.log(JSON.stringify([da('./alt.js'), da('./dazu.js'), fs.existsSync('dazu.js'), fs.readdirSync('.').includes('dazu.js'), t.length, f.code, fs.readFileSync('home.js', 'utf8').length > 9]))));\n" });
  const z = notiere(new Map([['alt.js', "module.exports = 'alt';\n"], ['dazu.js', null]]), shop), los = (env) => JSON.parse(execFileSync(process.execPath, ['--require', require.resolve('../kern/ohne-zugang.js'), 'frage.js'], { cwd: shop, env: { ...process.env, ...env }, encoding: 'utf8' }) || 'null');
  try { assert.deepEqual(los({ WERKSTATT_ALT: z }), ['alt', 'ENOENT', false, false, 24, 'ENOENT', true]); assert.equal(los({}), null, 'ohne Zettel ist alles da'); } finally { fs.rmSync(z); } assert.ok(fs.existsSync(pfad.join(shop, 'dazu.js')));
});
