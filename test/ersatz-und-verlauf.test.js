/**
 * Tests für zwei Hilfen auf der Produktseite: der Vorschlag bei nicht lieferbaren Artikeln (product-availability.js) und
 * „Kürzlich angesehen“ (produkte/produkt-premium.js).
 *
 * Beides kann falsch sein, ohne dass eine Fehlermeldung erscheint: Ein unpassender Ersatz sieht aus wie eine Empfehlung,
 * und ein Verlauf ohne Einwilligung sieht aus wie ein Verlauf mit Einwilligung.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const lies = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const produkte = JSON.parse(lies('products.json'));

/** Eine Funktion samt Rumpf aus einer Browser-Datei, eingerückt um zwei Leerzeichen wie in unseren Dateien. */
function funktion(datei, name) {
  const treffer = new RegExp(`\\n  function ${name}\\([\\s\\S]*?\\n  }\\n`).exec(lies(datei));
  assert.ok(treffer, `${name} steht nicht mehr in ${datei}`);
  return treffer[0];
}

test('Ersatz: ähnlich, gleiche Kategorie, lieferbar – oder keiner', () => {
  const ersatz = new Function(funktion('product-availability.js', 'ersatz') + 'return ersatz;')();
  const id = (n) => produkte.find((p) => p.id === n);
  assert.strictEqual(ersatz(id(57), produkte).id, 90, 'Schallzahnbürste gegen Schallzahnbürste');
  assert.strictEqual(ersatz(id(66), produkte).id, 118, 'Monitorständer gegen Monitorständer');
  assert.strictEqual(ersatz(id(52), produkte).id, 119, 'Reinigungsbürste gegen Reinigungsbürsten');
  for (const p of produkte) {
    const x = ersatz(p, produkte);
    if (!x) continue;
    assert.ok(x.inStock !== false && x.id !== p.id && x.category === p.category, `${p.id} → ${x.id}`);
    assert.ok(x.tags.filter((t) => p.tags.includes(t)).length >= 2, `${p.id} → ${x.id}: zu wenig gemeinsam`);
  }
  // GEGENPROBE: Mit nur einem gemeinsamen Stichwort gäbe es für den Schrank-Organizer („aufbewahrung“) ein Duschregal
  assert.strictEqual(ersatz(id(116), produkte), undefined);
  assert.ok(id(117).tags.some((t) => id(116).tags.includes(t)));
  // Ist auch der Ersatz weg, bleibt die Stelle leer
  assert.strictEqual(ersatz(id(57), produkte.map((p) => (p.id === 90 ? { ...p, inStock: false } : p))), undefined);
});

test('„Kürzlich angesehen“ merkt sich nur etwas mit „Alle akzeptieren“', () => {
  const quelle = funktion('produkte/produkt-premium.js', 'initZuletzt');
  const lauf = (erlaubt, vorher) => {
    const speicher = { maios_recent: JSON.stringify(vorher) };
    const window = { product: { id: 83 }, __maiosProdukte: Promise.resolve(produkte), MaiosConsent: { allowsTracking: () => erlaubt } };
    const localStorage = { getItem: (k) => speicher[k] ?? null, setItem: (k, v) => { speicher[k] = v; } };
    new Function('window', 'document', 'localStorage', quelle + 'initZuletzt();')(window, { querySelector: () => null }, localStorage);
    return JSON.parse(speicher.maios_recent);
  };
  assert.deepStrictEqual(lauf(false, [96]), [96], 'ohne Einwilligung bleibt alles, wie es war');
  assert.deepStrictEqual(lauf(true, [96, 83]), [83, 96], 'das aktuelle Produkt nach vorn, nicht doppelt');
  assert.strictEqual(lauf(true, produkte.map((p) => p.id)).length, 12);
});

test('auch die Schnellansicht der Startseite merkt sich nur etwas mit „Alle akzeptieren“', () => {
  const quelle = funktion('home.js', 'getRecent') + funktion('home.js', 'recordRecent');
  const lauf = (code, MaiosConsent) => {
    const speicher = { maios_recent: '[96]' };
    const localStorage = { getItem: (k) => speicher[k] ?? null, setItem: (k, v) => { speicher[k] = v; } };
    new Function('window', 'localStorage', 'renderRecent', code + 'recordRecent(83);')({ MaiosConsent }, localStorage, () => {});
    return JSON.parse(speicher.maios_recent);
  };
  assert.deepStrictEqual(lauf(quelle, { allowsTracking: () => false }), [96], 'ohne Einwilligung bleibt alles, wie es war');
  assert.deepStrictEqual(lauf(quelle, undefined), [96], 'lädt das Cookie-Fenster nicht, gilt das als Nein');
  assert.deepStrictEqual(lauf(quelle, { allowsTracking: () => true }), [83, 96]);
  // GEGENPROBE: Ohne die Abfrage merkte sich die Schnellansicht jedes Produkt, auch bei „Nur notwendige“
  const alt = quelle.replace(/\n[^\n]*MaiosConsent[^\n]*/, '');
  assert.notStrictEqual(alt, quelle);
  assert.deepStrictEqual(lauf(alt, { allowsTracking: () => false }), [83, 96]);
});
