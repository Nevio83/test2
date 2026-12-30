'use strict';
// Eigene Projekte: einfach so programmieren, außerhalb von Maios. Dafür gibt es keine Landkarte, die App
// muss dem Modell selbst zeigen, was da ist, und merken, wenn es nur redet oder nur die Hälfte baut.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const pfad = require('path');
const { ordner, werkstattMit, falschesModell } = require('./hilfe');
const { Projekt } = require('../kern/projekt');
const { hinweise } = require('../kern/hinweise');
const { umriss, rezept, zeichner } = require('../kern/umriss');
const { ohneWirkung, verwaist, ohneElement, vermisst, codeAlsText, skriptVon, nurCode } = require('../kern/ohne-wirkung');
const { redetNur, istAuftrag, umDich } = require('../kern/agent');
const { nummeriert, ersetze, versetzt, besteStelle, amPlatz, art } = require('../kern/aendern');

const SEITE = `<!DOCTYPE html>
<html lang="de">
<head>
  <title>Liste</title>
  <style>
    body {
      background: #eee;
      color: #222;
    }
    .hinzu {
      background: green;
      padding: 8px;
    }
    h1 { font-size: 20px; }
  </style>
</head>
<body>
  <h1>Liste</h1>
  <button class="hinzu" id="neu" type="button">Dazu</button>
  <ul id="liste"></ul>
  <script>
    let dinge = [];
    function zeichnen() {
      document.getElementById('liste').textContent = dinge.join(', ');
    }
    document.getElementById('neu').addEventListener('click', () => { dinge.push('x'); zeichnen(); });
  </script>
</body>
</html>
`;
function eigenes(dateien) { const o = ordner('eigenes'); for (const [n, t] of Object.entries(dateien)) { fs.mkdirSync(pfad.dirname(pfad.join(o, n)), { recursive: true }); fs.writeFileSync(pfad.join(o, n), t); } return o; }
const klein = async (text, o, mehr = {}) => (await hinweise({ text, projekt: new Projekt(o), umfang: 'klein', zeigAlles: true, ...mehr })).join('\n');
const ruf = (name, args) => ({ aufrufe: [{ name, args }] });

test('ein kleines Projekt liegt ganz bei, ein größeres als Verzeichnis mit Zeilen', async () => {
  const wenig = await umriss(new Projekt(eigenes({ 'index.html': SEITE, '.env': 'GEHEIM=1' })));
  assert.match(wenig, /whole project/); assert.match(wenig, /18: {3}<h1>Liste<\/h1>|\n {2}<h1>Liste/); assert.doesNotMatch(wenig, /GEHEIM/);
  const mehr = await umriss(new Projekt(eigenes({ 'index.html': SEITE.replace('</body>', `${'<p>Noch eine ganz gewöhnliche Zeile Text.</p>\n'.repeat(120)}</body>`), 'rechnen.js': 'const a = 1;\nexport async function summe(x) {\n  return x;\n}\nconst doppelt = (x) => x * 2;\n', 'los.py': 'import sys\ndef start():\n    pass\n' })));
  for (const z of ['18: <h1>Liste', '19: <button class="hinzu" id="neu" type="button">Dazu', '23: function zeichnen', '10: .hinzu', '2: function summe', '5: function doppelt', '2: def start']) assert.ok(mehr.includes(`\n${z}`), z);
  assert.ok(mehr.indexOf('10: .hinzu') < mehr.indexOf('18: <h1>'), 'nach Zeilen sortiert');
  // Eine mittlere Seite: alles bis auf das CSS, davon nur, wo was anfängt.
  const mittel = await umriss(new Projekt(eigenes({ 'index.html': SEITE.replace('</body>', `${'<p>Zeile</p>\n'.repeat(40)}</body>`) })));
  assert.match(mittel, /only the CSS is shortened[\s\S]*\n5: {3}<style>\n\(CSS, lines 6-14, begins at: 6 body, 10 \.hinzu, 14 h1\)\n15: {3}<\/style>\n[\s\S]*function zeichnen/); assert.doesNotMatch(mittel, /background: green/);
  const viele = {}; for (let i = 0; i < 40; i++) viele[`src/teil${i}.js`] = 'x\n';
  assert.match(await umriss(new Projekt(eigenes(viele))), /^The project has 40 files: src\/ \(40\)$/);
});

test('CSS in der Seite selbst wird gefunden, mehrzeilig wie in der Datei', async () => {
  const o = eigenes({ 'index.html': SEITE });
  assert.match(await klein('Mach den Knopf „Dazu“ blau', o), /index\.html, lines 10-13:\n\s+\.hinzu \{\n {6}background: green;\n/);
  assert.match(await klein('Der Hintergrund soll weiß sein', o), /index\.html, lines 6-9:\n\s+body \{/);
  assert.match(await klein('Mach die Überschrift rot', o), /index\.html:14 {2}h1 \{ font-size: 20px; \}/);
  // Gemeint ist die Liste, nicht die ganze Seite.
  assert.doesNotMatch(await klein('Mach die Schrift in der Liste größer', o), /body \{\n[\s\S]*best first|best first[\s\S]*body \{/);
  // „Gründe“ und „weißt du“ sind keine Farben.
  for (const t of ['Nenn mir drei Gründe', 'Weißt du, was hier fehlt?']) assert.doesNotMatch(await klein(t, o, { zeigAlles: false }), /CSS rules/, t);
});

test('bei Code ist nicht die Seite gemeint, auch wenn es nur eine gibt', async () => {
  const o = eigenes({ 'index.html': SEITE });
  for (const t of ['Schreib eine Python-Datei, die zählt', 'Schreib einen Test für die Funktion zeichnen']) assert.doesNotMatch(await klein(t, o, { zeigAlles: false }), /Page:/, t);
  assert.match(await klein('Schreib unter „Liste“ noch einen Satz', o, { zeigAlles: false }), /Page: index\.html, this section/);
});

test('was da ist, zeigt die App einmal je Gespräch und nicht bei „hallo“', async () => {
  const x = await werkstattMit([{ text: 'Hallo!' }, ruf('edit_file', { path: 'index.html', old_text: 'let dinge = [];', new_text: "let dinge = ['a'];" }), { text: 'Es steht jetzt schon etwas auf der Liste.' }, { text: 'Gern.' }], { mehr: { projekt: eigenes({ 'index.html': SEITE }) } });
  const text = (i) => { const n = x.m.gesehen[i].messages; return JSON.stringify(n[n.length - 1]); };
  const a = await x.mach({ text: 'hallo', modus: 'machen' }); assert.doesNotMatch(text(0), /whole project/);
  await x.mach({ auftrag: a.id, text: 'Schreib schon einmal etwas auf die Liste und schau, dass es gleich beim Öffnen dasteht, ohne dass jemand tippt', modus: 'machen' }); assert.match(text(1), /whole project/);
  await x.mach({ auftrag: a.id, text: 'Erklär mir kurz, wie die Liste gespeichert wird und warum das so gemacht ist, in zwei Sätzen bitte', modus: 'machen' }); assert.doesNotMatch(text(3), /whole project/);
});

test('fragt das Modell zurück, ohne hineinzusehen, schickt die App es los', async () => {
  const x = await werkstattMit([{ text: 'Welchen Knopf möchtest du blau machen?' }, ruf('edit_file', { path: 'index.html', old_text: 'background: green;', new_text: 'background: blue;' }), { text: 'Der Knopf ist jetzt blau, in index.html.' }], { mehr: { projekt: eigenes({ 'index.html': SEITE }) } });
  const r = await x.mach({ text: 'Mach den Knopf blau', modus: 'machen' });
  assert.equal(r.texte, 'Der Knopf ist jetzt blau, in index.html.'); assert.equal(r.geaendert.length, 1);
  const n = x.m.gesehen[1].messages; assert.match(JSON.stringify(n[n.length - 1]), /only talked about it/);
});

test('nur geredet ist etwas anderes als gefragt, gegrüßt oder abgelehnt', () => {
  for (const [t, gesehen] of [['Ich werde jetzt einen Testfall dafür schreiben.', true], ['Ich kann dir dabei helfen, Dateien zu ändern.', false], ['In welcher Datei soll das Häkchen stehen?', false]]) assert.equal(redetNur(t, gesehen), true, t);
  for (const [t, gesehen] of [['Welche Farbe genau?', true], ['Der Knopf ist schon grün.', false]]) assert.equal(redetNur(t, gesehen), false, t);
  for (const t of ['Mach den Knopf grün', 'Kannst du den Knopf grün machen?', 'Ich hätte gern eine Stoppuhr', 'eine Stoppuhr bitte', 'Hallo, mach den Knopf grün und die Schrift größer']) assert.equal(istAuftrag(t), true, t);
  for (const t of ['hallo', 'was kannst du?', 'kannst du programmieren?', 'welches llm?', 'danke, passt']) { assert.equal(istAuftrag(t), false, t); assert.equal(umDich(t), true, t); }
  assert.equal(umDich('Wie funktioniert die Berechnung?'), false);
});

test('ein neuer Knopf ohne Code fällt auf, einer mit Code nicht', async () => {
  const o = eigenes({ 'index.html': SEITE, 'mehr.js': "document.querySelector('[data-weg]').onclick = () => {};\nmachKnopf({ class: 'schoen' });\n" }), p = new Projekt(o);
  const mit = (h, js = '') => SEITE.replace('  <ul', `  ${h}\n  <ul`).replace('  </script>', `${js}  </script>`), was = async (...a) => (await ohneWirkung(p, 'index.html', SEITE, mit(...a))).map((x) => x.text);
  assert.deepEqual(await was('<button id="alle" class="hinzu schoen" type="button">Alle abhaken</button>'), ['Alle abhaken']);
  assert.deepEqual(await was('<label><input type="checkbox" id="rund"> Runden</label>'), ['Runden']);
  for (const [h, js] of [['<button id="alle" type="button">Alle</button>', "document.getElementById('alle').onclick = zeichnen;\n"], ['<button onclick="zeichnen()">Alle</button>'], ['<button data-weg>Weg</button>'], ['<form action="/x"><input name="wer"><button>Los</button></form>'], ['<button type="button" popovertarget="mehr">Mehr</button>']]) assert.deepEqual(await was(h, js), [], h);
  assert.deepEqual(await ohneWirkung(p, 'index.html', null, SEITE), []);
  assert.equal(skriptVon(p, 'index.html', SEITE), 'index.html, lines 21-27'); assert.equal(skriptVon(p, 'a.html', '<script src="mehr.js"></script><script src="https://x.de/y.js"></script>'), 'mehr.js');
});

test('bleibt der Knopf ohne Code, lässt die App nachbessern und sagt es sonst dazu', async () => {
  const knopf = ruf('insert_lines', { path: 'index.html', after_line: 19, text: '<button id="alle" type="button">Alle abhaken</button>' }), code = ruf('insert_lines', { path: 'index.html', after_line: 27, text: "document.getElementById('alle').onclick = zeichnen;" });
  const gut = await werkstattMit([knopf, { text: 'Der Knopf ist da.' }, code, { text: 'Der Knopf hakt jetzt alles ab.' }], { mehr: { projekt: eigenes({ 'index.html': SEITE }) } });
  const r = await gut.mach({ text: 'Bau einen Knopf ein, der alles abhakt', modus: 'machen' }), n = gut.m.gesehen[1].messages;
  assert.match(JSON.stringify(n[n.length - 1]), /does nothing yet[\s\S]*index\.html, lines 22-28/); assert.equal(r.texte, 'Der Knopf hakt jetzt alles ab.'); assert.equal(r.teile.some((t) => t.typ === 'hinweis'), false);
  const nie = await werkstattMit([knopf, { text: 'Der Knopf ist da.' }], { mehr: { projekt: eigenes({ 'index.html': SEITE }) } });
  const s = await nie.mach({ text: 'Bau einen Knopf ein, der alles abhakt', modus: 'machen' });
  assert.match(s.teile.find((t) => t.typ === 'hinweis').text, /Der neue Knopf „Alle abhaken“ tut noch nichts/);
});

test('Zeilennummern stehen, wo man etwas einfügt, und stören beim Ändern nicht', () => {
  assert.equal(nummeriert(['a {', '  b: 1;', '}', '', 'c {', '  d: 2;', '}'], 10), '10: a {\n  b: 1;\n12: }\n\nc {\n15:   d: 2;\n16: }');
  assert.deepEqual(ersetze('a {\n  b: 1;\n}\n', '1: a {\n  b: 1;', 'a {\n  b: 3;').inhalt, 'a {\n  b: 3;\n}\n');
  assert.equal(ersetze('1: eins\n2: zwei\n', '2: zwei', '2: drei').inhalt, '1: eins\n2: drei\n'); // steht wirklich so da
});

test('sucht das Modell immer weiter nach etwas, das es erst bauen soll, sagt die App Schluss', async () => {
  const x = await werkstattMit([1, 2, 3, 4, 5].map((i) => ruf('search', { query: `gibt es nicht ${i}` })).concat([{ text: 'Das gibt es noch nicht, ich konnte es nicht finden.' }]), { mehr: { projekt: eigenes({ 'index.html': SEITE }) } });
  await x.mach({ text: 'Bau etwas ein', modus: 'machen' });
  const text = (i) => { const n = x.m.gesehen[i].messages; return JSON.stringify(n[n.length - 1]); };
  assert.match(text(1), /Try a shorter/); assert.match(text(3), /3 searches without a match[\s\S]*Stop searching/);
});

test('dieselben Zeilen fügt es nicht zweimal ein', async () => {
  const zeile = { path: 'index.html', text: '<p>Zehn Dinge reichen für heute.</p>' };
  const x = await werkstattMit([ruf('insert_lines', { ...zeile, after_line: 17 }), ruf('insert_lines', { ...zeile, after_line: 18 }), { text: 'Der Satz steht jetzt in index.html.' }], { mehr: { projekt: eigenes({ 'index.html': SEITE }) } });
  await x.mach({ text: 'Schreib dazu, dass zehn Dinge reichen', modus: 'machen' });
  assert.equal(fs.readFileSync(pfad.join(x.w.projekt.ordner, 'index.html'), 'utf8').split('Zehn Dinge').length, 2);
  // Genau derselbe Aufruf noch einmal gilt als getan, nicht als Fehler.
  const y = await werkstattMit([ruf('insert_lines', { ...zeile, after_line: 17 }), ruf('insert_lines', { ...zeile, after_line: 17 }), { text: 'Der Satz steht jetzt in index.html.' }], { mehr: { projekt: eigenes({ 'index.html': SEITE }) } });
  const r = await y.mach({ text: 'Schreib dazu, dass zehn Dinge reichen', modus: 'machen' }), n = y.m.gesehen[2].messages;
  assert.match(JSON.stringify(n[n.length - 1]), /Already done, these lines are in index\.html since your last call \(line 18\)/); assert.equal(r.teile.filter((s) => s.typ === 'schritt')[1].status, 'ok');
});

const LEEREN = SEITE.replace('  <ul', '  <button id="leeren" type="button">Erledigte löschen</button>\n  <ul').replace('  </script>', `    document.getElementById('leeren').addEventListener('click', () => {
      dinge = [];
      zeichnen();
    });

  </script>`);

test('überschreibt das Modell einen Knopf, den der Code noch braucht, bleiben beide stehen', async () => {
  const neu = '<button id="alle" type="button">Alle abhaken</button>', lies = (x) => fs.readFileSync(pfad.join(x.w.projekt.ordner, 'index.html'), 'utf8');
  const statt = (dazu = '') => ruf('edit_file', { path: 'index.html', old_text: '    <button id="leeren" type="button">Erledigte löschen</button>', new_text: `    ${neu}${dazu}` });
  const x = await werkstattMit([statt(),
    ruf('insert_lines', { path: 'index.html', after_line: 31, text: "    document.getElementById('alle').addEventListener('click', () => {\n      zeichnen();\n    });" }), { text: 'Der Knopf ist da.' }], { mehr: { projekt: eigenes({ 'index.html': LEEREN }) } });
  const r = await x.mach({ text: 'Bau einen Knopf ein, der alles abhakt', modus: 'machen' }), n = x.m.gesehen[1].messages, t = lies(x);
  assert.match(JSON.stringify(n[n.length - 1]), /does nothing yet[\s\S]*stayed, because index\.html line 29 uses it/);
  assert.ok(t.includes(`  <button id="leeren" type="button">Erledigte löschen</button>\n  ${neu}\n  <ul`)); assert.equal(r.teile.some((s) => s.typ === 'hinweis'), false);
  // Ist es mehr als einer gegen einen, wird erst einmal nichts gespeichert.
  const z = await werkstattMit([statt('\n  <p>Fertig.</p>'), { text: 'Das ging nicht.' }], { mehr: { projekt: eigenes({ 'index.html': LEEREN }) } });
  await z.mach({ text: 'Bau einen Knopf ein, der alles abhakt', modus: 'machen' }); const k = z.m.gesehen[1].messages;
  assert.match(JSON.stringify(k[k.length - 1]), /Not saved: this would remove <button id=\\"leeren[\s\S]*index\.html line 28 still uses it[\s\S]*insert_lines/); assert.equal(lies(z), LEEREN);
  // Zeile 31 meint den Stand vor dem Einfügen. Dort endete der alte Code, jetzt eine Zeile tiefer.
  assert.match(t, /dinge = \[\];\n {6}zeichnen\(\);\n {4}\}\);\n {4}document\.getElementById\('alle'\)/);
  // Soll er wirklich weg, reicht es, das zu wiederholen, und der Rest fällt auf.
  const weg = ruf('edit_file', { path: 'index.html', old_text: '  <button id="leeren" type="button">Erledigte löschen</button>\n', new_text: '' }), y = await werkstattMit([weg, { text: 'Der Knopf ist weg.' }], { mehr: { projekt: eigenes({ 'index.html': LEEREN }) } });
  const s = await y.mach({ text: 'Nimm den Knopf Erledigte löschen raus', modus: 'machen' }), m = y.m.gesehen[1].messages;
  assert.ok(!lies(y).includes('id="leeren"')); assert.match(JSON.stringify(m[m.length - 1]), /index\.html line 27 still uses \\"leeren/); assert.match(s.teile.find((q) => q.typ === 'hinweis').text, /Der Code sucht noch „leeren“/);
});

test('verwaist ist nur, was der Code braucht und nicht auf Fehlen prüft', () => {
  const o = eigenes({ 'x.js': "const a = document.getElementById('a');\nif (a) a.focus();\nconst b = document.querySelector('#b');\nb.focus();\ndocument.getElementById('c')?.focus();\n" }), p = new Projekt(o), seite = (h) => `<body>${h}\n<script src="x.js"></script></body>`;
  const weg = (h) => verwaist(p, 'index.html', seite(h), seite('')).map((x) => `${x.id} ${x.wo}`);
  assert.deepEqual(weg('<i id="a"></i><i id="c"></i><i id="d"></i>'), []); assert.deepEqual(weg('<i id="b"></i>'), ['b x.js line 4'].map((t) => t.replace('4', '3')));
});

test('eine Zeilennummer von vorhin meint die Zeile von vorhin', () => {
  const alt = 'a\nb\nc\nd', neu = 'a\nneu\nb\nc\nd';
  assert.deepEqual([versetzt(alt, neu, 1), versetzt(alt, neu, 3), versetzt(neu, alt, 2), versetzt(alt, alt, 3)], [1, 4, 1, 3]);
  const z = LEEREN.split('\n'), code = ["document.getElementById('x').onclick = zeichnen;"], ende = z.findIndex((x) => x.includes('</script>')) + 1;
  assert.equal(besteStelle(z, [ende, ende - 1], code), ende - 1); assert.equal(besteStelle(z, [ende - 1, 19], ['<p>Text</p>']), 19); // Code ins Skript, Text in die Seite
});

test('Prüfungen schreibt es mit dem, was Node mitbringt, wenn kein Paket dafür da ist', async () => {
  const o = { 'rechnen.js': 'module.exports = (a) => a * 2;\n' };
  assert.match(await klein('Schreib einen Test für die Berechnung', eigenes(o)), /node:test/);
  assert.doesNotMatch(await klein('Schreib einen Test für die Berechnung', eigenes({ ...o, 'package.json': '{ "devDependencies": { "vitest": "^3.0.0" } }' })), /node:test/);
  assert.doesNotMatch(await klein('Mach die Berechnung schneller', eigenes(o)), /node:test/); assert.doesNotMatch(await klein('Schreib einen Test', eigenes({ 'los.py': 'x = 1\n' })), /node:test/);
});

test('geht ein alter Knopf verloren, weil sein Code überschrieben wurde, fällt das auf, auch in einer eigenen Datei', async () => {
  const skript = "document.getElementById('leeren').addEventListener('click', () => {\n  dinge = [];\n});\n", seite = '<body>\n<button id="leeren" type="button">Erledigte löschen</button>\n<button class="deko" type="button">Zierde</button>\n<script src="liste.js"></script>\n</body>\n';
  const p = new Projekt(eigenes({ 'index.html': seite, 'liste.js': "document.title = 'Liste';\n" }));
  assert.deepEqual(await ohneWirkung(p, 'liste.js', skript, "document.title = 'Liste';\n"), [{ was: 'button', name: 'leeren', text: 'Erledigte löschen', ging: true }]); // „Zierde“ tat noch nie etwas
  const x = await werkstattMit([ruf('edit_file', { path: 'liste.js', old_text: skript.trim(), new_text: "document.title = 'Alles abhaken';" }), { text: 'Fertig.' }], { mehr: { projekt: eigenes({ 'index.html': seite, 'liste.js': skript }) } });
  const r = await x.mach({ text: 'Mach, dass alles abgehakt wird', modus: 'machen' }), n = x.m.gesehen[1].messages;
  assert.match(JSON.stringify(n[n.length - 1]), /WARNING: \\"Erledigte löschen\\" worked before and does nothing now/); assert.match(r.teile.find((t) => t.typ === 'hinweis').text, /Der Knopf „Erledigte löschen“ tut nichts mehr/);
});

test('ein Versehen beim Einzug wird gerade gerückt, gewolltes Einrücken bleibt', () => {
  const alt = '    a(() => {\n      b();\n    });';
  assert.equal(ersetze(`x\n${alt}\n`, alt, '      a(() => {\n        b();\n      });\n      c();').inhalt, `x\n${alt}\n    c();\n`);
  assert.equal(ersetze(`x\n${alt}\n`, alt, '  a(() => {\n    b();\n  });').inhalt, 'x\n  a(() => {\n    b();\n  });\n');
});

test('Code landet im Skript und CSS im Stil, auch wenn das Modell die Zeile unter dem Knopf nennt', async () => {
  assert.deepEqual([['<p>a</p>'], ["document.getElementById('x').onclick = f;"], ['.a {', '  color: red;', '}'], ['.a:not(.b) { background: url(x.png); }'], ['@media (max-width: 600px) {', '  .a { color: red; }', '}'], ['zeichnen();'], ['Zehn Dinge reichen (für heute).'], ['if (a) {', '  b();', '}'], ['']].map(art), ['html', 'js', 'css', 'css', 'css', 'js', '', 'js', '']);
  const z = SEITE.split('\n'), code = ["document.getElementById('x').onclick = zeichnen;"], ende = z.findIndex((x) => x.includes('</script>'));
  assert.deepEqual([amPlatz(z, 19, code), amPlatz(z, ende + 1, code), amPlatz(z, 24, code), amPlatz(z, 19, ['.a { color: red; }']), amPlatz(z, 19, ['<p>a</p>'])], [{ n: ende, verlegt: 'script' }, { n: ende }, { n: 24 }, { n: 14, verlegt: 'style' }, { n: 19 }]);
  // Eine Hülle um das ganze Skript: hinein, sonst kennt der Code die Daten nicht.
  assert.equal(amPlatz(['<p>a</p>', '<script>', '(() => {', '  let a = 1;', '  zeig(a);', '})();', '</script>'], 1, code).n, 5); assert.deepEqual(amPlatz(['<p>a</p>'], 1, code), { n: 1, fehlt: 'script' });
  const knopf = '  <button id="alle" type="button">Alle</button>', x = await werkstattMit([ruf('insert_lines', { path: 'index.html', after_line: 19, text: knopf }), ruf('insert_lines', { path: 'index.html', after_line: 20, text: "    document.getElementById('alle').addEventListener('click', () => {\n      zeichnen();\n    });" }), { text: 'Der Knopf ist da.' }], { mehr: { projekt: eigenes({ 'index.html': SEITE }) } });
  const r = await x.mach({ text: 'Bau einen Knopf ein, der alles neu zeichnet', modus: 'machen' }), n = x.m.gesehen[2].messages, t = fs.readFileSync(pfad.join(x.w.projekt.ordner, 'index.html'), 'utf8');
  assert.match(t, /zeichnen\(\); \}\);\n {4}document\.getElementById\('alle'\)[\s\S]*\n {4}\}\);\n {2}<\/script>/); assert.match(JSON.stringify(n[n.length - 1]), /Line 20 is not inside <script>, so it went to the end of it, line 28/); assert.equal(r.teile.some((s) => s.typ === 'hinweis'), false);
  // Ohne eigenes Skript in der Seite: sagen, wo der Code wohnt.
  const y = await werkstattMit([ruf('insert_lines', { path: 'index.html', after_line: 1, text: 'zeichnen();' }), { text: 'Das ging nicht.' }], { mehr: { projekt: eigenes({ 'index.html': '<h1>Liste</h1>\n<script src="a.js"></script>\n', 'a.js': 'let a = 1;\n' }) } });
  await y.mach({ text: 'Zeichne die Liste am Anfang neu', modus: 'machen' }); const k = y.m.gesehen[1].messages; assert.match(JSON.stringify(k[k.length - 1]), /Not saved: this is JavaScript, but line 1 of index\.html is HTML[\s\S]*in a\.js: add it there/);
});

test('Programmcode, den Besucher als Text lesen würden, fällt auf', async () => {
  const neu = SEITE.replace('  <ul', "  document.getElementById('neu').addEventListener('click', () => {\n    zeichnen();\n  });\n  <ul");
  assert.deepEqual(codeAlsText('index.html', SEITE, neu), { von: 20, bis: 20 }); assert.equal(codeAlsText('index.html', neu, neu), null); assert.equal(codeAlsText('index.html', '', SEITE), null);
  assert.equal(codeAlsText('hilfe.html', '', '<pre>\nconst a = 1;\n</pre>\n<p>Mit const legst du etwas fest.</p>'), null);
  const x = await werkstattMit([ruf('write_file', { path: 'index.html', content: neu }), { text: 'Fertig.' }], { mehr: { projekt: eigenes({ 'index.html': '<p>alt</p>\n' }) } });
  const r = await x.mach({ text: 'Bau die Seite neu', modus: 'machen' }), n = x.m.gesehen[1].messages;
  assert.match(JSON.stringify(n[n.length - 1]), /WARNING: the JavaScript in line 20 is outside <script>, visitors see it as text\. Move it into index\.html, lines 24-30/); assert.match(r.teile.find((t) => t.typ === 'hinweis').text, /steht ab Zeile 20 Programmcode mitten im Text/);
});

test('für einen neuen Knopf liegt ein Bauplan bei: wohin das Element, wohin sein Code', async () => {
  const eins = eigenes({ 'index.html': SEITE }), plan = async (text, o = eins) => /A new button or field takes two calls[^\n]*/.exec(await klein(text, o));
  assert.match((await plan('Bau einen Knopf ein, der alles abhakt'))[0], /in index\.html after line 26, the end of the script, for what it does, with the functions that exist: zeichnen\(\)/);
  for (const t of ['Ich hätte gern eine Auswahl für die Farbe', 'Füg ein Feld für die Menge hinzu', 'Mach da noch ein Häkchen dazu', 'Ich brauche noch ein Suchfeld', 'Setz einen Knopf rein']) assert.ok(await plan(t), t);
  for (const t of ['Mach den Knopf blau', 'Welche Farbe hat der neue Knopf?', 'Mach einen Rahmen um den Knopf', 'Lösch den Knopf', 'Schreib über den Knopf „Los“']) assert.equal(await plan(t), null, t);
  // Der Code wohnt in einer eigenen Datei, oder es ist unklar, welche Seite gemeint ist.
  const mit = '<h1>Liste</h1>\n<script src="a.js"></script>\n', datei = { 'index.html': mit, 'a.js': 'const los = () => 1;\n' };
  assert.match(await rezept(new Projekt(eigenes(datei))), /in a\.js, next to the handlers that are there, for what it does, with the functions that exist: los\(\)/);
  assert.equal(await rezept(new Projekt(eigenes({ ...datei, 'b.html': mit }))), null); assert.match(await rezept(new Projekt(eigenes({ ...datei, 'b.html': mit })), ['b.html']), /First insert_lines in b\.html/);
});

test('verschwindet eine Zeile, die der Code noch braucht, fällt das auf, auch wenn die Seite erst später bricht', async () => {
  const roh = "a = 'b//c'; // d\n/* e */ f(`<li>${g('x', { h: 1 })} i</li>`, /k'/g); l = m / n;", nur = nurCode(roh); assert.equal(nur.length, roh.length); assert.equal(nur.replace(/ +/g, ' '), 'a = ; \n f( g( , { h: 1 }) , ); l = m / n;');
  const alt = "function zeichnen() {\n  for (const d of dinge) {\n    const li = document.createElement('li');\n    li.textContent = d;\n    liste.append(li);\n  }\n}\n", p = new Projekt(eigenes({ 'liste.js': alt, 'hilfe.js': "function speichern() {}\n" }));
  const weg = async (neu, vorher = alt) => (await vermisst(p, 'liste.js', vorher, neu)).map((x) => `${x.name} ${x.zeile}`);
  assert.deepEqual(await weg(alt.replace("    const li = document.createElement('li');\n", '')), ['li 3']);
  assert.deepEqual(await weg(alt.replace(/\bli\b/g, 'punkt')), []); assert.deepEqual(await weg(alt.replace(/[\s\S]*/, "liste.textContent = 'li'; // li\nx.li = { li: 1 };\n")), []); // umbenannt, entfernt, nur als Wort
  assert.deepEqual(await weg("dinge.forEach((li) => liste.append(li));\n"), []); assert.deepEqual(await weg('speichern();\n', 'function speichern() {}\nspeichern();\n'), []); // jetzt ein Parameter, in einer anderen Datei
  assert.deepEqual(await weg('speichere();\n', 'function speichere() {}\nspeichere();\n'), ['speichere 1']);
  const x = await werkstattMit([ruf('edit_file', { path: 'liste.js', old_text: "    const li = document.createElement('li');", new_text: '    dinge.sort();' }), { text: 'Die Liste ist jetzt sortiert.' }], { mehr: { projekt: eigenes({ 'liste.js': alt }) } });
  const r = await x.mach({ text: 'Sortier die Liste', modus: 'machen' }), n = x.m.gesehen[1].messages;
  assert.match(JSON.stringify(n[n.length - 1]), /WARNING: line 4 still uses \\"li\\", but the line that creates it is gone: const li = document/); assert.match(r.teile.find((t) => t.typ === 'hinweis').text, /Der Code benutzt noch „li“/);
  // Bricht die Datei, steht dabei, was gerade verschwunden ist.
  const y = await werkstattMit([ruf('edit_file', { path: 'liste.js', old_text: '  for (const d of dinge) {', new_text: '  dinge.sort();' }), { text: 'Das ging nicht.' }], { mehr: { projekt: eigenes({ 'liste.js': alt }) } });
  await y.mach({ text: 'Sortier die Liste', modus: 'machen' }); const k = y.m.gesehen[1].messages; assert.match(JSON.stringify(k[k.length - 1]), /the file is now broken[\s\S]*Your edit removed: for \(const d of dinge\) \{ \. Put back what should stay/);
});

test('schickt das Modell immer wieder denselben falschen Aufruf, dreht es sich nicht im Kreis', async () => {
  // 30.12.2026, Gemma 4 E4B: 15 Mal nacheinander { old_text: 95.38, new_text: 95.38 }, zweieinhalb Minuten für nichts.
  const falsch = ruf('edit_file', { path: 'index.html', old_text: 2.38, new_text: 2.38 }), seite = '<h1>Liste</h1>\n<button class="hinzu">Hinzufügen</button>\n';
  const x = await werkstattMit([falsch, falsch, ruf('insert_lines', { path: 'index.html', after_line: 2, text: '<p>Fertig</p>' }), { text: 'Der Satz steht jetzt da.' }], { mehr: { projekt: eigenes({ 'index.html': seite }) } });
  const r = await x.mach({ text: 'Schreib unter den Knopf „Fertig“', modus: 'machen' }), [, zwei, drei] = x.m.gesehen.map((g) => g.messages.filter((n) => n.role !== 'system')); assert.equal(r.status, 'fertig');
  assert.match(zwei[2].content, /must be text from the file, not line numbers\. Line 2 of index\.html is:\n<button class="hinzu">Hinzufügen<\/button>\nCopy it into old_text to change it, or call insert_lines with after_line 2/);
  assert.equal(drei.length, 3, 'der falsche Aufruf steht nur einmal da'); assert.match(drei[2].content, /You sent exactly this call 2 times/);
  // Bleibt es dabei, ist nach drei Runden Schluss, und sie sagt ehrlich, dass nichts geändert ist.
  const y = await werkstattMit([falsch], { mehr: { projekt: eigenes({ 'index.html': seite }) } }), s = await y.mach({ text: 'Schreib unter den Knopf „Fertig“', modus: 'machen' });
  assert.ok(y.m.gesehen.length <= 12, `${y.m.gesehen.length} Anfragen`); assert.match(s.teile.filter((t) => t.typ === 'text').at(-1).text, /kam nicht weiter, geändert ist nichts/); assert.equal(s.geaendert ? s.geaendert.length : 0, 0);
});

test('das Modell erfährt, welche Funktion alles neu zeichnet, damit Suche, Zahl und Reihenfolge dort landen', async () => {
  // 30.12.2026: Ein Suchfeld speicherte die gefilterte Liste, die übrigen Einträge waren weg. Eine Zahl stimmte nur beim Laden.
  const seite = "<ul id=\"liste\"></ul>\n<script>\nlet dinge = [];\nfunction speichern() { localStorage.setItem('dinge', JSON.stringify(dinge)); zeichnen(); }\nfunction zeichnen() {\n  liste.innerHTML = '';\n  dinge.forEach((d) => liste.append(el('li', d)));\n}\nconst el = (art, text) => { const e = document.createElement(art); e.textContent = text; return e; };\nzeichnen();\n</script>\n";
  const z = (t, rel = 'index.html') => { const f = zeichner(rel, t); return f && `${f.name} ${f.zeile}-${f.bis}`; };
  assert.equal(z(seite), 'zeichnen 5-8'); // nicht el(): Mit Angaben baut es nur ein Stück
  assert.equal(z("const male = () => {\n  zahl.textContent = n;\n};\nmale();\nplus.onclick = () => { n++; male(); };\n", 'zaehler.js'), 'male 1-3');
  assert.equal(z("function zeigeA() { a.innerHTML = x; }\nfunction zeigeB() { b.innerHTML = y; }\nzeigeA(); zeigeB(); zeigeA(); zeigeB();\n", 'zwei.js'), null); // unklar, welche
  assert.equal(z("function einmal() { a.innerHTML = '{'; } // zeichnen() zeichnen()\neinmal();\n", 'x.js'), null); assert.equal(z('<p>zeichnen() { }</p>'), null);
  const u = await umriss(new Projekt(eigenes({ 'index.html': seite }))); assert.match(u, /\n--- zeichnen\(\) in index\.html \(lines 5-8\) draws the page anew after every change\..* stay right, sorting.*Never change or save the data only to show it differently\.$/);
  assert.doesNotMatch(await umriss(new Projekt(eigenes({ 'index.html': '<h1>Da</h1>\n' }))), /draws the page/);
  // Eine Zahl, die immer stimmen soll: das Element in die Seite, der Code ans Ende dieser Funktion.
  const o = eigenes({ 'index.html': seite }), plan = async (text) => (/Something new to show[^\n]*/.exec(await klein(text, o)) || [''])[0];
  for (const t of ['Zeig neben der Liste, wie viele Dinge es insgesamt sind', 'Unten soll die Anzahl aller Dinge stehen']) assert.match(await plan(t), /in index\.html after line 7, the end of zeichnen\(\)/, t);
  for (const t of ['Wie viele Dinge stehen in der Liste?', 'Zeig die Liste größer', 'Mach die Zahl rot']) assert.equal(await plan(t), '', t);
});

test('ein kleines Modell kann eine heile Datei nicht zerbrechen, es soll es mit weniger noch einmal versuchen', async () => {
  // 30.12.2026, Gemma 4 E4B: Der neue Text hatte die letzte Klammer nicht. Danach schickte es zweimal dasselbe und meldete „korrigiert“.
  const alt = "function zeichnen() {\n  const n = dinge.length;\n  zahl.textContent = n;\n}\n", o = eigenes({ 'liste.js': alt }), aufruf = (neu, vor = '  zahl.textContent = n;\n4: }') => ruf('edit_file', { path: 'liste.js', old_text: vor, new_text: neu });
  const m = await falschesModell([aufruf('  zahl.textContent = `${n} Dinge`;'), ruf('insert_lines', { path: 'liste.js', after_line: 2, text: '  if (!n) {' }), aufruf('  zahl.textContent = `${n} Dinge`;\n}'), { text: 'Da steht jetzt „3 Dinge“.' }], { modelle: ['gemma-4-e4b'] });
  const x = await werkstattMit([], { mehr: { projekt: o } }); x.w.wechsler.zugang = async (i) => (i === 'lmstudio' ? { basis: m.basis } : null); await x.w.rufe('einstellung', { name: 'quelle', wert: 'laptop' });
  const r = await x.mach({ text: 'Zeig in liste.js die Zahl mit dem Wort Dinge', modus: 'machen' }), antwort = (i) => m.gesehen[i].messages.at(-1).content; assert.equal(r.status, 'fertig');
  assert.match(antwort(1), /^Not saved, liste\.js is unchanged\. This call would break it: line \d+: JavaScript: .*These lines would be gone: zahl\.textContent = n; \| \} \..*smaller call/); assert.match(antwort(2), /^Not saved/); assert.match(antwort(3), /^Saved liste\.js/);
  assert.equal(fs.readFileSync(pfad.join(o, 'liste.js'), 'utf8'), alt.replace('= n;', '= `${n} Dinge`;')); assert.deepEqual(r.schritte.map((s) => s.kurz), ['hätte die Datei zerbrochen', 'hätte die Datei zerbrochen', 'geprüft, in Ordnung']);
});

test('holt neuer Code ein Element, das es nicht gibt, fällt das auf, und HTML landet nicht im Skript', async () => {
  // 30.12.2026, Gemma 4 E4B: „document.getElementById('gesamt').textContent = …“, aber kein Element mit dieser id. Beim ersten Zeichnen blieb die Seite stehen.
  const seite = "<body>\n<p id=\"zahl\"></p>\n<script>\nfunction zeichnen() {\n  document.getElementById('zahl').textContent = 1;\n}\nzeichnen();\n</script>\n</body>\n", o = eigenes({ 'index.html': seite, 'mehr.js': '', 'a.html': '<b id="oben"></b>\n<script src="mehr.js"></script>\n', 'b.html': '<script src="mehr.js"></script>\n' }), p = new Projekt(o);
  const fehlt = async (datei, neu, alt = '') => (await ohneElement(p, datei, alt, neu)).map((x) => `${x.id} ${x.wo}`), dazu = (x) => seite.replace('= 1;\n', `= 1;\n  ${x}\n`);
  assert.deepEqual(await fehlt('index.html', dazu("document.getElementById('gesamt').textContent = 2;"), seite), ['gesamt index.html line 6']);
  for (const x of ["const g = document.getElementById('gesamt'); if (g) g.textContent = 2;", "liste.innerHTML = '<b id=\"gesamt\"></b>'; document.getElementById('gesamt').textContent = 2;", "b.id = 'gesamt'; document.querySelector('#gesamt').textContent = 2;", "liste.innerHTML = `<b id=\"${name}\"></b>`; document.getElementById('gesamt').textContent = 2;"]) assert.deepEqual(await fehlt('index.html', dazu(x), seite), [], x);
  assert.deepEqual(await fehlt('mehr.js', "document.getElementById('oben').remove();"), []); assert.deepEqual(await fehlt('mehr.js', "document.getElementById('unten').remove();"), ['unten mehr.js line 1']); assert.deepEqual(await fehlt('server.js', "document.getElementById('unten').remove();"), []);
  const x = await werkstattMit([ruf('edit_file', { path: 'index.html', old_text: "textContent = 1;", new_text: "textContent = 1;\n  document.getElementById('gesamt').textContent = 2;" }), ruf('insert_lines', { path: 'index.html', after_line: 5, text: '<b id="gesamt"></b>' }), ruf('insert_lines', { path: 'index.html', after_line: 2, text: '<b id="gesamt"></b>' }), { text: 'Die Zahl steht jetzt daneben.' }], { mehr: { projekt: o } });
  x.w.wechsler.zugang = async (i) => (i === 'lmstudio' ? { basis: x.m.basis } : null); await x.w.rufe('einstellung', { name: 'quelle', wert: 'laptop' });
  const r = await x.mach({ text: 'Zeig, wie viele es sind', modus: 'machen' }), antwort = (i) => x.m.gesehen[i].messages.at(-1).content; assert.equal(r.status, 'fertig');
  assert.match(antwort(1), /Not finished: index\.html line 6 uses the id "gesamt", but no element has it/); assert.match(antwort(2), /^Not saved: this is HTML, but line 5 of index\.html is inside the JavaScript\. Insert it next to the element it belongs to, with after_line between 1 and 2\./); assert.match(antwort(3), /^Saved index\.html[^\n]*Syntax check: ok\. If this is what/);
});
