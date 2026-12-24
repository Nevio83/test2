/**
 * Die vier Karten unter „Das könnte Ihnen gefallen“ stehen fest im HTML der Produktseiten.
 *
 * Deshalb wissen sie nichts von einer Sperre oder einem neuen Preis: Nach dem Sperren von 15 Produkten im Dezember
 * 2026 empfahlen 46 von 61 Seiten weiter mindestens eines davon, und ein geaenderter Preis bliebe dort ebenso stehen.
 */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const lies = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const produkte = JSON.parse(lies('products.json'));
const SEITEN = produkte.map((p) => ({ id: p.id, seite: `produkte/${p.slug}.html` }));

/** Die festen Karten einer Seite: [{ slug, preis }]. */
const karten = (html) => [...html.matchAll(/pp-similar-card" onclick="window\.location\.href='\/produkte\/([^']+)\.html'"[\s\S]*?pp-similar-price">([^<]*)</g)]
  .map(([, slug, preis]) => ({ slug, preis }));

const kartenAuswahl = new Function(/\n {2}function kartenAuswahl\([\s\S]*?\n {2}}\n/.exec(lies('product-availability.js'))[0] + 'return kartenAuswahl;')();

test('Preise auf den Karten stimmen mit der Produktliste überein', () => {
  for (const { seite } of SEITEN) {
    const liste = karten(lies(seite));
    assert.ok(liste.length >= 3, `${seite}: ${liste.length} Karten`);
    for (const { slug, preis } of liste) {
      assert.strictEqual(preis, `€${produkte.find((p) => p.slug === slug).price.toFixed(2)}`, `${seite}: ${slug}`);
    }
  }
});

test('An die Stelle gesperrter Produkte rücken lieferbare derselben Kategorie, keins doppelt', () => {
  let getauscht = 0;
  for (const { id, seite } of SEITEN) {
    const slugs = karten(lies(seite)).map((k) => k.slug);
    const danach = kartenAuswahl(slugs, produkte, id)
      .map((neu, i) => (neu === undefined ? produkte.find((p) => p.slug === slugs[i]) : neu));
    danach.forEach((p, i) => {
      if (!p) return;
      const vorher = produkte.find((x) => x.slug === slugs[i]);
      if (p !== vorher) getauscht++;
      assert.notStrictEqual(p.inStock, false, `${seite}: ${p.slug}`);
      assert.strictEqual(p.category, vorher.category, seite);
      assert.notStrictEqual(p.id, id, `${seite} empfiehlt sich selbst`);
    });
    const da = danach.filter(Boolean).map((p) => p.id);
    assert.strictEqual(new Set(da).size, da.length, `${seite}: doppelt`);
    assert.ok(da.length >= 3, `${seite}: nur noch ${da.length} Karten`);
  }
  assert.ok(getauscht > 0, 'Gegenprobe: Es gibt gesperrte Produkte auf den Karten, sonst prüfte der Test nichts');
});

test('Gibt es keinen Ersatz, entfällt die Karte, unbekannte bleiben stehen', () => {
  const liste = [{ id: 1, slug: 'a', category: 'x', inStock: false }, { id: 2, slug: 'b', category: 'y', inStock: true }];
  assert.deepStrictEqual(kartenAuswahl(['a', 'b', 'c'], liste, 9), [null, undefined, undefined]);
});
