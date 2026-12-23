/**
 * Tests für verkauf.js: Merkmal und Farben auf der Karte, Warenkorb an der Seite, Wunschliste.
 *
 * Ein Merkmal auf der Karte darf nichts behaupten, was nicht in den Produktdaten steht. Und was der Kunde für später
 * speichert, muss mit derselben Farbe und Menge wieder im Warenkorb landen.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const lies = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const produkte = JSON.parse(lies('products.json'));
const { kartenInfo, farbWahl, gewaehlteFarbe, passend, merkeArtikel, merkInKorb, merkSchluessel, merkZeile } = require('../verkauf.js');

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
  assert.match(farbWahl(produkte.find((p) => p.id === 92)), /2 Farben/);
  assert.equal(farbWahl(produkte.find((p) => p.id === 58)), '');
  assert.match(kartenInfo({ kurz: '<b>', colors: [] }), /&lt;b&gt;/);
});

test('Auf der Karte gewählte Farbe: genau diese Variante kommt in den Warenkorb', () => {
  const p = produkte.find((x) => x.id === 87);
  const karte = (farbe) => ({ querySelector: () => (farbe ? { dataset: { farbe } } : null) });
  assert.equal(gewaehlteFarbe(karte(p.colors[1].name), p).sku, p.colors[1].sku);
  assert.notEqual(p.colors[1].sku, p.colors[0].sku);
  assert.equal(gewaehlteFarbe(karte(null), p), null, 'nichts angetippt: keine Vorauswahl');
  assert.equal(gewaehlteFarbe(karte('Gibt es nicht'), p), null);
  // Jeder Farbpunkt braucht ein Foto, das es gibt, sonst wechselt die Karte ins Leere
  for (const q of produkte.filter((x) => (x.colors || []).length > 1)) {
    for (const f of q.colors) assert.ok(fs.existsSync(path.join(root, f.image || q.image)), `${q.id} ${f.name}: Foto fehlt`);
  }
});

test('„So wirkt es im Dunkeln“: nur bei Lampen, und jedes Foto ist da', () => {
  const falsch = (liste) => liste.filter((p) => p.nacht && !(p.category === 'Beleuchtung' && fs.existsSync(path.join(root, p.nacht)))).map((p) => p.id);
  assert.ok(produkte.some((p) => p.nacht));
  assert.deepStrictEqual(falsch(produkte), []);
  // GEGENPROBE: ein Tippfehler im Dateinamen und ein Produkt ohne Licht fallen auf
  assert.deepStrictEqual(falsch([{ id: 1, category: 'Beleuchtung', nacht: 'images/nacht-0.jpg' }, { id: 58, category: 'Technik', nacht: 'images/nacht-82.jpg' }]), [1, 58]);
});

test('Foto wächst in die Produktseite: die Freigabe steht im Kopf jeder Seite mit Produktfotos', () => {
  // Nur aus marke.css kam sie dem Browser oft zu spät, der Übergang fiel dann ohne Meldung aus
  const frei = (html) => /<style>@media \(prefers-reduced-motion: no-preference\) \{ @view-transition \{ navigation: auto; \} \}<\/style>\s*<script src="\/seitenwechsel\.js[^"]*"><\/script>[\s\S]*<\/head>/.test(html);
  const seiten = ['index.html', 'wishlist.html', ...['anlaesse', 'geschenkefinder', 'aus-dem-video', 'vergleichen'].map((f) => `infos/${f}.html`),
    ...fs.readdirSync(path.join(root, 'produkte')).filter((n) => n.endsWith('.html')).map((n) => 'produkte/' + n)];
  assert.deepStrictEqual(seiten.filter((f) => !frei(lies(f))), []);
  assert.equal(frei('<head><link rel="stylesheet" href="/marke.css"></head>'), false);   // GEGENPROBE
  // Die Produktseite erscheint erst, wenn Foto und Kaufbereich im HTML angekommen sind, sonst hat das Foto kein Ziel
  for (const f of seiten.filter((n) => n.startsWith('produkte/'))) {
    const html = lies(f);
    assert.ok(html.includes('<link rel="expect" href="#cartBtn" blocking="render">') && html.split('id="cartBtn"').length === 2, f);
  }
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
