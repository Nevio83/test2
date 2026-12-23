/**
 * Tests für die Produktsuche (suche.js) und die gepflegten Empfehlungen ("passtDazu" in products.json).
 *
 * Anlass (23.12.2026): „putzen“, „bad“, „reise“ und „camping“ meldeten „Keine Treffer“, obwohl passende Produkte im
 * Sortiment waren — die Suche las nur Name und Kategorie. Und neben der Powerbank stand unter „Passt gut dazu“ eine
 * Frontscheiben-Abdeckung, weil die Auswahl aus der Produkt-ID gerechnet wurde. Beides sieht aus wie Normalbetrieb.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const lies = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const produkte = JSON.parse(lies('products.json'));
const { finde } = require('../suche.js');
const ids = (q) => finde(produkte, q).map((p) => p.id);

test('Stichwörter und Beschreibung zählen mit', () => {
  const faelle = { putzen: 52, bad: 117, reise: 96, camping: 113, geschenk: 107, 'handy laden': 65, 'massage gerät': 89 };
  // GEGENPROBE: die alte Regel (nur Name + Kategorie, ganzer Text am Stück) fand bei keinem davon etwas
  const alt = (q) => produkte.filter((p) => (p.name + ' ' + p.category).toLowerCase().includes(q));
  for (const [q, id] of Object.entries(faelle)) {
    assert.ok(ids(q).includes(id), `„${q}“ findet Produkt ${id} nicht: ${ids(q)}`);
    assert.strictEqual(alt(q).length, 0, `Gegenprobe greift nicht bei „${q}“`);
  }
});

test('Tippfehler, Umlaute und Mehrzahl', () => {
  assert.ok(ids('powerbnk').includes(96));
  assert.ok(ids('wasserkohcer').includes(92), 'vertauschte Buchstaben');
  for (const q of ['föhn', 'foehn', 'fohn']) assert.deepStrictEqual(ids(q), ids('föhn'), q);
  assert.ok(ids('föhn').includes(81));
  assert.ok(ids('Lampen').includes(82));
});

test('findet nicht zu viel', () => {
  assert.deepStrictEqual(ids('xyzxyz'), []);
  assert.deepStrictEqual(ids('   '), []);
  // „automatisch“ in der Beschreibung ist kein Auto
  const falsch = finde(produkte, 'auto').filter((p) => !/\bauto\b/i.test([p.name, p.description, ...p.tags, ...p.features].join(' ')) && !/auto/i.test(p.name + p.tags));
  assert.deepStrictEqual(falsch.map((p) => p.name), []);
});

test('bester Treffer zuerst, nicht lieferbare zuletzt', () => {
  assert.strictEqual(ids('wasserkocher')[0], 92);
  const zahn = finde(produkte, 'schallzahnbürste');
  assert.deepStrictEqual(zahn.map((p) => p.inStock), [...zahn.map((p) => p.inStock)].sort((a, b) => b - a));
});

test('jede Kundenseite bindet suche.js genau einmal ein', () => {
  const seiten = [...fs.readdirSync(root), ...fs.readdirSync(path.join(root, 'infos')).map((f) => 'infos/' + f),
    ...fs.readdirSync(path.join(root, 'produkte')).map((f) => 'produkte/' + f)]
    .filter((f) => f.endsWith('.html') && lies(f).includes('class="m-kopf"'));
  assert.ok(seiten.length >= 80, 'nur ' + seiten.length + ' Seiten gefunden');
  const fehler = seiten.filter((f) => (lies(f).match(/<script src="[^"]*\bsuche\.js/g) || []).length !== 1);
  assert.deepStrictEqual(fehler, []);
});

test('passtDazu: jedes Produkt hat mindestens zwei echte, lieferbare Empfehlungen', () => {
  const lieferbar = new Set(produkte.filter((p) => p.inStock !== false).map((p) => p.id));
  const fehler = produkte.filter((p) => {
    const l = p.passtDazu || [];
    return l.length < 2 || new Set(l).size !== l.length || l.includes(p.id) || l.some((id) => !lieferbar.has(id));
  });
  assert.deepStrictEqual(fehler.map((p) => p.id + ' ' + p.name), []);
});
