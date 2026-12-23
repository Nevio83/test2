/**
 * Tests für verkauf.js: Merkmal und Farben auf der Karte, geschätztes Lieferdatum, Vorschläge im Warenkorb an der Seite.
 *
 * Anlass (23.12.2026): Das Lieferdatum ist eine Zusage, die niemand nachrechnet. Zählt es Sonntage oder Weihnachten mit,
 * verspricht der Shop zu frühe Lieferung, ohne dass irgendwo ein Fehler erscheint. Und ein Merkmal auf der Karte darf
 * nichts behaupten, was nicht in den Produktdaten steht.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const lies = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const produkte = JSON.parse(lies('products.json'));
const { kartenInfo, lieferFenster, passend, merkeArtikel, merkInKorb, merkSchluessel, merkZeile } = require('../verkauf.js');
const am = (tag) => new Date(tag + 'T12:00:00+01:00');

test('Lieferzeitraum lässt Wochenenden und Feiertage aus', () => {
  const faelle = [
    ['2026-12-23', '3-8 Werktage', '29.12.–6.1.'],   // 25.12. und 1.1. frei
    ['2027-03-24', '3-8 Werktage', '31.3.–7.4.'],    // Karfreitag 26.3., Ostermontag 29.3.
    ['2027-05-05', '3-6 Werktage', '11.5.–14.5.'],   // Christi Himmelfahrt 6.5.
    ['2027-05-14', '3-7 Werktage', '20.5.–26.5.'],   // Pfingstmontag 17.5.
    ['2027-01-16', '5-8 Werktage', '22.1.–27.1.']    // Bestellung am Samstag: gezählt wird ab Montag
  ];
  for (const [tag, text, soll] of faelle) assert.strictEqual(lieferFenster(text, am(tag)), soll, tag);
  // GEGENPROBE: einfach Tage dazuzählen verspräche den zweiten Weihnachtsfeiertag
  const einfach = new Date(am('2026-12-23').getTime() + 3 * 864e5);
  assert.strictEqual(einfach.getUTCDate(), 26);
});

test('Es gilt der deutsche Kalendertag, nicht der des Servers oder Besuchers', () => {
  // 23:30 Uhr UTC am 5.1. ist in Berlin schon der 6.1.
  assert.strictEqual(lieferFenster('3-8 Werktage', new Date('2027-01-05T23:30:00Z')), lieferFenster('3-8 Werktage', am('2027-01-06')));
});

test('Jedes Produkt hat eine lesbare Lieferzeit, ohne Spanne gibt es kein Datum', () => {
  for (const p of produkte) assert.ok(lieferFenster(p.shippingTime), `${p.id}: ${p.shippingTime}`);
  assert.strictEqual(lieferFenster('bald'), null);
  assert.strictEqual(lieferFenster(undefined), null);
});

test('Merkmal auf der Karte: jedes Produkt, kurz, und jede Zahl steht in den Produktdaten', () => {
  const ZAHLWORT = { zwei: '2', drei: '3', vier: '4' };
  const falsch = (p) => {
    const quelle = [p.name, p.description, ...p.features].join(' ').replace(/\b(zwei|drei|vier)\b/gi, (w) => ZAHLWORT[w.toLowerCase()]);
    const zahlen = (s) => s.match(/\d+(?:[.,]\d+)?/g) || [];
    return zahlen(p.kurz).filter((z) => !zahlen(quelle).includes(z));
  };
  for (const p of produkte) {
    assert.ok(p.kurz && p.kurz.length <= 40, `${p.id}: "kurz" fehlt oder ist zu lang`);
    assert.deepStrictEqual(falsch(p), [], `${p.id}: Zahl ohne Beleg in „${p.kurz}“`);
  }
  // GEGENPROBE: eine erfundene Zahl fällt auf
  assert.deepStrictEqual(falsch({ ...produkte.find((p) => p.id === 58), kurz: '9 Aufsätze' }), ['9']);
});

test('Farbpunkte nur, wenn es etwas zu wählen gibt', () => {
  assert.match(kartenInfo(produkte.find((p) => p.id === 92)), /2 Farben/);
  assert.doesNotMatch(kartenInfo(produkte.find((p) => p.id === 58)), /Farben/);
  assert.match(kartenInfo({ kurz: '<b>', colors: [] }), /&lt;b&gt;/);
});

test('Vorschläge im Warenkorb: höchstens zwei, lieferbar, nichts doppelt', () => {
  for (const p of produkte) {
    const liste = passend(produkte, [{ id: p.id }], p.id);
    assert.ok(liste.length <= 2);
    assert.ok(liste.every((x) => x.inStock !== false && x.id !== p.id), `${p.id}: ${liste.map((x) => x.id)}`);
  }
  const [erster] = passend(produkte, [{ id: 92 }], 92);
  assert.ok(!passend(produkte, [{ id: 92 }, { id: String(erster.id) }], 92).some((x) => x.id === erster.id), 'liegt schon im Korb');
  const gesperrt = produkte.map((p) => (p.id === erster.id ? { ...p, inStock: false } : p));
  assert.ok(!passend(gesperrt, [{ id: 92 }], 92).some((x) => x.id === erster.id), 'nicht lieferbar');
});

test('Jede Seite, die verkauf.js braucht, lädt es vorher', () => {
  const vorher = (seite, skript) => {
    const html = lies(seite);
    const a = html.indexOf('verkauf.js');
    assert.ok(a > 0 && a < html.indexOf(skript), `${seite}: verkauf.js fehlt oder kommt nach ${skript}`);
  };
  vorher('index.html', 'home.js?');
  vorher('wishlist.html', '= MaiosVerkauf');
  vorher('cart.html', 'cart.js"');
  for (const f of fs.readdirSync(path.join(root, 'produkte')).filter((n) => n.endsWith('.html'))) vorher('produkte/' + f, 'produkt-premium.js');
  for (const f of ['anlaesse', 'geschenkefinder', 'aus-dem-video', 'vergleichen']) vorher(`infos/${f}.html`, 'stoebern.js?');
});

test('Für später speichern: Farbe und Menge kommen genauso wieder in den Warenkorb', () => {
  const p = { ...produkte.find((x) => x.id === 92) };
  const [a, b] = p.colors;
  const artikel = (f, n) => ({ ...p, name: `${p.name} (${f.name})`, selectedColor: f.name, quantity: n, price: 1 });
  let liste = merkeArtikel([{ id: 92, name: p.name }, { id: 58 }], artikel(b, 3), p);
  assert.deepStrictEqual(liste.map(merkSchluessel), ['58~', `92~${b.name}`], 'der Eintrag vom Herz geht im genaueren auf');
  liste = merkeArtikel(liste, artikel(a, 1), p);
  assert.strictEqual(liste.length, 3, 'zwei Farben sind zwei Einträge');

  const [zurueck] = merkInKorb([], liste[1], p);
  assert.strictEqual(zurueck.selectedColor, b.name);
  assert.strictEqual(zurueck.quantity, 3);
  assert.strictEqual(zurueck.price, p.price, 'Preis kommt aus products.json, nicht aus dem alten Warenkorb');
  // GEGENPROBE: der frühere Weg legte nur das Produkt ohne Farbe hinein, geliefert würde die erste
  assert.strictEqual({ ...p, quantity: 1 }.selectedColor, undefined);

  assert.strictEqual(merkInKorb([artikel(b, 1)], liste[1], p)[0].quantity, 4, 'gleiche Farbe wird zusammengezählt');
  assert.strictEqual(merkInKorb([artikel(a, 1)], liste[1], p).length, 2, 'andere Farbe bleibt eine eigene Zeile');
  assert.strictEqual(merkInKorb([{ ...p, isBundle: true, quantity: 1 }], { id: 92 }, p).length, 2, 'ein Set wird nicht hochgezählt');
});

test('Wunschliste: nicht lieferbare und entfernte Produkte haben keinen Kaufknopf, Namen stehen als Text da', () => {
  const p = produkte.find((x) => x.id === 58);
  assert.match(merkZeile({ id: 58 }, p, '1 €'), /data-merk="korb"/);
  assert.doesNotMatch(merkZeile({ id: 58 }, { ...p, inStock: false }, '1 €'), /data-merk="korb"/);
  const weg = merkZeile({ id: 10, name: '<img src=x>' }, undefined);
  assert.doesNotMatch(weg, /data-merk="korb"|<img src=x>/);
  assert.match(weg, /Wird nicht mehr angeboten/);
});
