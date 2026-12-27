// Prüft die fest eingebauten Produkttexte gegen products.json: Was die App behauptet, muss dort stehen.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const inhalte = require('../app/stile/inhalte.js');
const { WURZEL } = require('../app/kern/pfade.js');

const liste = JSON.parse(fs.readFileSync(path.join(WURZEL, 'products.json'), 'utf8'));
const lieferbar = liste.filter((p) => p.inStock !== false && !String(p.sku).startsWith('ALI'));
const glatt = (t) => String(t).toLowerCase().replace(/[.,:;]/g, '').replace(/\s+/g, ' ');
const quelle = (p) => glatt([p.name, ...(p.features || []), p.description || '', ...(p.punkte || []).flatMap((x) => [x.titel, x.text])].join(' | '));
const worte = (t) => t.replace(/\|/g, ' ').split(/\s+/).filter(Boolean).length;
const TABU = /(streng limitiert|nur noch|bestseller|garantiert|perfekt|revolution|unglaublich|heilt|heilung|schmerz|gesünder|beste[rsn]?\b|günstig|rabatt|reduziert|statt \d|testsieger|kostenlos dazu|—|–\s)/i;

test('Jedes lieferbare Produkt hat Texte, und jeder Text gehört zu einem Produkt', () => {
  assert.deepEqual(lieferbar.map((p) => p.id).filter((id) => !inhalte[id]), []);
  assert.deepEqual(Object.keys(inhalte).filter((id) => !liste.some((p) => p.id === Number(id))), []);
});

// Auch was gerade gesperrt ist: Die Texte sollen stimmen, wenn es wieder lieferbar wird.
for (const p of liste.filter((q) => inhalte[q.id])) {
  const i = inhalte[p.id];
  test(`${p.id} ${i.wort}`, () => {
    assert.match(i.der, /^(der|die|das)$/);
    assert.ok(i.wort.length <= 20, `Produktwort zu lang: ${i.wort}`);
    assert.equal(i.hooks.length, 3);
    for (const h of i.hooks) {
      assert.ok(worte(h) <= 6, `mehr als sechs Wörter: ${h}`);
      assert.ok(h.split('|').length === 2 && h.split('|').every((z) => z.length <= 24), `Zeile zu lang: ${h}`);
      assert.ok(!/€|\d+,\d\d/.test(h), `Preis im Hook: ${h}`);
    }
    assert.equal(i.akte.length, 5);
    for (const s of i.akte) assert.ok(s.length <= 30, `Satz zu lang (${s.length}): ${s}`);
    assert.equal(i.schritte.length, 3);
    for (const s of i.schritte) assert.ok(s.length <= 26, `Schritt zu lang (${s.length}): ${s}`);
    assert.equal(i.fakten.length, 4);
    for (const f of i.fakten) {
      assert.ok(f.length <= 29, `Angabe zu lang (${f.length}): ${f}`);
      assert.ok(quelle(p).includes(glatt(f)), `steht so nicht in products.json: ${f}`);
    }
    assert.equal(i.zahlen.length, 3);
    assert.equal(i.vier.length, 5);
    assert.ok(i.vier[0].length <= 26, `Überschrift zu lang: ${i.vier[0]}`);
    for (const [t, z] of i.vier.slice(1)) { assert.ok(t.length <= 15, `Wort zu lang: ${t}`); assert.ok(z); }
    const [x, y, zoom, frage, a, b, antwort] = i.detail;
    assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100 && zoom >= 1.5 && zoom <= 3.6);
    assert.ok(frage.length <= 28, `Frage zu lang: ${frage}`);
    for (const t of [a, b]) assert.ok(t.length <= 20 && t.endsWith('?'), `Tipp: ${t}`);
    assert.match(antwort, /\*.+\*/);
    assert.ok(i.teile.length >= 3 && i.teile.length <= 5);
    for (const [tx, ty, t] of i.teile) assert.ok(tx >= 0 && tx <= 100 && ty >= 0 && ty <= 100 && t.length <= 26, `Beschriftung: ${t}`);
    assert.equal(i.sagt.length, 2);
    assert.ok(i.sagt[0].length <= 125 && i.sagt[1].length <= 90, 'Sprechtext zu lang');
    assert.ok(!TABU.test(JSON.stringify(i)), `verbotenes Wort: ${(JSON.stringify(i).match(TABU) || [])[0]}`);
  });
}

test('im Beitragstext stehen Zahlen als Ziffern', () => {
  const { ziffern } = require('../app/stile/beitrag.js');
  assert.equal(ziffern('Sechzehn Farben, acht bis zwanzig Stunden, eins Komma sieben Liter, zwei Gänge.'), '16 Farben, 8 bis 20 Stunden, 1,7 Liter, zwei Gänge.');
  assert.equal(ziffern('Zwanzigtausend Milliamperestunden, achtzig auf hundertzwanzig Zentimeter, zehnfach.'), '20.000 Milliamperestunden, 80 auf 120 Zentimeter, zehnfach.');
  for (const [id, i] of Object.entries(inhalte)) assert.doesNotMatch(ziffern(i.sagt.join(' ')), /(zig|ßig|hundert|tausend)(?![a-zäöüß])/i, `${id}: Zahl als Wort`);
});

test('alle Zeichen gibt es', () => {
  const css = fs.readFileSync(path.join(WURZEL, 'schriften', 'bootstrap-icons', 'bootstrap-icons.min.css'), 'utf8');
  const { EIGENE } = require('../app/stile/zeichen.js');
  for (const [id, i] of Object.entries(inhalte)) for (const [, z] of i.vier.slice(1)) {
    if (z.startsWith('#')) continue;
    if (z.startsWith('bi-')) assert.ok(css.includes(`.${z}::before`), `${id}: ${z} fehlt in Bootstrap Icons`);
    else assert.ok(EIGENE[z], `${id}: eigenes Zeichen ${z} fehlt`);
  }
});
