'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { ersetze, passeEin } = require('../kern/aendern');
const diff = require('../kern/diff');
const { pruefe, neueFehler } = require('../kern/pruefen');

test('ersetzt genau eine Stelle und lässt Windows-Zeilenenden, wie sie sind', () => {
  const r = ersetze('a {\r\n  b: 1;\r\n}\r\nc {\r\n  b: 1;\r\n}\r\n', 'c {\n  b: 1;', 'c {\n  b: 2;\n  d: 3;');
  assert.ok(r.ok); assert.equal(r.inhalt, 'a {\r\n  b: 1;\r\n}\r\nc {\r\n  b: 2;\r\n  d: 3;\r\n}\r\n');
});
test('gleicht Einzug, Leerzeichen und typografische Zeichen aus', () => {
  assert.equal(ersetze('    if (a) {\n      b();\n    }\n', 'if (a) {\n  b();\n}', 'if (a) {\n  c();\n}').inhalt, '    if (a) {\n      c();\n    }\n');
  assert.equal(ersetze('<p>„Hallo“ – du</p>', '<p>"Hallo" - du</p>', '<p>„Hi“</p>').inhalt, '<p>„Hi“</p>');
  assert.equal(ersetze('a   \nb\n', 'a\nb', 'x').inhalt, 'x\n');
});
test('rät nie: mehrdeutig oder unbekannt gibt eine Hilfe statt einer Änderung', () => {
  const m = ersetze('x: 1;\ny: 2;\nx: 1;\n', 'x: 1;', 'x: 3;'); assert.equal(m.grund, 'mehrfach'); assert.match(m.hilfe, /lines 1, 3/);
  assert.equal(ersetze('x: 1;\ny: 2;\nx: 1;\n', 'x: 1;', 'x: 3;', { alle: true }).inhalt, 'x: 3;\ny: 2;\nx: 3;\n');
  const f = ersetze('function karte(p) {\n  return p.name;\n}\n', 'function karte(q) {\n  return q.titel;', 'z'); assert.equal(f.grund, 'fehlt'); assert.match(f.hilfe, /line 1/);
  assert.equal(ersetze('abc', 'abc', 'abc').grund, 'gleich'); assert.equal(ersetze('abc', '  ', 'x').grund, 'leer');
  assert.equal(ersetze('min-height: 48px;\n', 'min-height: 44px;', 'min-height: 48px;').grund, 'schon');
});

// Zufallsproben mit festem Anfang, damit ein Fehler wiederholbar ist.
function zufall(saat) { let s = saat; return (n) => { s = (s * 1103515245 + 12345) % 2147483648; return s % n; }; }
test('Eingefügtes steht so weit rechts wie die Nachbarn, und ein Listenpunkt steht in der Liste', () => {
  const setze = (z, n, neu, datei = 'a.html') => { const r = passeEin(z, n, neu, datei); return [...z.slice(0, r.n), ...r.neu, ...z.slice(r.n)]; };
  const l = ['<div>', '  <ul>', '    <li>eins</li>', '  </ul>', '</div>'];
  // Gemma, 30.12.2026: <li> hinter </ul>. Dort sieht der Punkt anders aus und gehört nicht hin.
  assert.deepEqual(setze(l, 4, ['<li>zwei</li>']), ['<div>', '  <ul>', '    <li>eins</li>', '    <li>zwei</li>', '  </ul>', '</div>']);
  assert.deepEqual(setze(l, 1, ['<p>', '  Text', '</p>']).slice(0, 5), ['<div>', '  <p>', '    Text', '  </p>', '  <ul>']);
  assert.deepEqual(setze(l, 4, ['  <p>schon richtig</p>'])[4], '  <p>schon richtig</p>');
  assert.deepEqual(setze(['@media x {', '  .a { b: c; }', '}'], 1, ['.n { x: y; }'], 'a.css')[1], '  .n { x: y; }');
  assert.deepEqual(setze(['@media x {', '  .a { b: c; }', '}'], 3, ['.n { x: y; }'], 'a.css')[3], '.n { x: y; }');
  assert.deepEqual(setze(['def a():', '    x = 1'], 2, ['def b():', '    pass'], 'a.py').slice(2), ['def b():', '    pass'], 'Bei Python heißt der Rand etwas anderes.');
});

test('Vergleich: aus Alt und Unterschied wird immer Neu, jeder Block lässt sich zurücknehmen', () => {
  for (let saat = 1; saat <= 400; saat++) {
    const z = zufall(saat), a = Array.from({ length: z(30) }, () => `zeile ${z(8)}`), b = a.slice();
    for (let i = 0; i < z(6); i++) { const w = z(3), o = z(b.length + 1); if (w === 0) b.splice(o, 1); else if (w === 1) b.splice(o, 0, `neu ${z(9)}`); else if (b.length) b[Math.min(o, b.length - 1)] = `anders ${z(9)}`; }
    const alt = a.join('\n'), neu = b.join('\n'), f = diff.vergleiche(alt, neu);
    assert.equal(f.filter(([x]) => x !== '+').map(([, t]) => t).join('\n'), alt); assert.equal(f.filter(([x]) => x !== '-').map(([, t]) => t).join('\n'), neu);
    let t = neu; for (let n = 0; n < 40; n++) { const v = diff.blockZurueck(alt, t, 0); if (v === null) break; t = v; } assert.equal(t, alt, `Saat ${saat}`);
  }
});
test('zeigt Blöcke mit Zeilennummern', () => {
  const alt = Array.from({ length: 30 }, (_, i) => `z${i + 1}`).join('\n'), neu = alt.replace('z5', 'NEU').replace('z25\n', '');
  const d = diff.bloecke(alt, neu); assert.equal(d.bloecke.length, 2); assert.equal(d.plus, 1); assert.equal(d.minus, 2);
  const e = d.bloecke[0].zeilen.filter((z) => z.art !== '='); assert.deepEqual(e.map((z) => [z.art, z.alt, z.neu, z.text]), [['-', 5, null, 'z5'], ['+', null, 5, 'NEU']]);
});

test('findet kaputtes CSS, HTML, JavaScript und JSON', async () => {
  for (const [n, t] of [['a.css', '.a { color: red;\n.b { color: blue; }\n'], ['a.css', '/* offen\n.a { color: red; }'], ['a.html', '<div><p>x</p>'], ['a.js', 'function x( {'], ['a.json', '{"a": 1,}'], ['a.html', '<script>\nlet a = ;\n</script>']]) assert.ok((await pruefe(n, t)).length, `${n}: ${t}`);
  for (const [n, t] of [['a.css', '@media (max-width: 9px) { .a { color: red; } }\n/* } */\n'], ['a.html', '<!DOCTYPE html><div><br><img src=x><p>eins<p>zwei</div>'], ['a.js', 'const a = `x ${1} }`;\nawait1();'], ['a.json', '{"a": [1]}']]) assert.deepEqual(await pruefe(n, t) || [], [], `${n}: ${t}`);
});
test('meldet nur neue Fehler, alte bleiben dem Modell erspart', async () => {
  assert.deepEqual(await neueFehler('a.html', '<div><p>x</p>', '<div><p>y</p>'), []);
  assert.ok((await neueFehler('a.css', '.a { color: red; }', '.a { color: red; ')).length);
});
