/**
 * Tests für das Sortiment auf der Startseite (home.js) und die Wörter, die Kunden statt unserer benutzen (suche.js).
 *
 * Anlass (23.12.2026): Unter „Highlights“ standen acht Karten, und das Sortiment darunter begann mit denselben acht noch
 * einmal. „Elektronik“, „Smartphone“ und „Fön“ fanden nichts oder das Falsche, obwohl es passende Produkte gibt.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const lies = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const produkte = JSON.parse(lies('products.json'));
const { finde, ANDERS } = require('../suche.js');

/** Holt eine Deklaration samt Rumpf aus home.js, damit der Test die echte Regel prüft und keine Abschrift. */
function ausHome(anfang) {
  const js = lies('home.js');
  const i = js.indexOf(anfang);
  assert.ok(i >= 0, `„${anfang}“ steht nicht mehr in home.js`);
  let tiefe = 0;
  for (let k = js.search(new RegExp(anfang.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))); k < js.length; k++) {
    if ('{['.includes(js[k])) tiefe++;
    if ('}]'.includes(js[k]) && --tiefe === 0) return js.slice(i, k + 1);
  }
  throw new Error('kein Ende gefunden: ' + anfang);
}

test('„Empfohlen“ zeigt jedes Produkt einmal, erst jedes Regal, die Highlights zuletzt', () => {
  const teile = ['var BEST_ORDER = [', 'var CAT_META = {', 'function auswahlPlatz(', 'function reihum('].map(ausHome).join(';\n');
  const { reihum, BEST_ORDER } = new Function(`${teile}; return { reihum: reihum, BEST_ORDER: BEST_ORDER };`)();
  const folge = reihum(produkte).map((p) => p.id);
  assert.deepStrictEqual([...folge].sort((a, b) => a - b), produkte.map((p) => p.id).sort((a, b) => a - b));

  const doppelt = (liste) => liste.slice(0, 16).filter((id) => BEST_ORDER.includes(id));
  assert.deepStrictEqual(doppelt(folge), []);
  // GEGENPROBE: die alte Reihenfolge begann mit genau den acht Highlights
  const platz = (p) => { const i = BEST_ORDER.indexOf(p.id); return i < 0 ? BEST_ORDER.length : i; };
  assert.strictEqual(doppelt([...produkte].sort((a, b) => platz(a) - platz(b)).map((p) => p.id)).length, BEST_ORDER.length);

  const regal = (id) => produkte.find((p) => p.id === id).category;
  assert.strictEqual(new Set(folge.slice(0, 4).map(regal)).size, 4, 'die ersten vier Karten zeigen alle vier Regale');
});

test('Die Startseite versteht ?suche=… und die Unterseiten schicken dorthin', () => {
  assert.match(lies('home.js'), /get\('suche'\)/);
  assert.match(lies('suche.js'), /'\/\?suche=' \+ encodeURIComponent\(q\) \+ '#sortiment'/);
});

test('Andere Wörter für dasselbe: jedes findet etwas, und keins steht umsonst in der Liste', () => {
  for (const [wort, unseres] of Object.entries(ANDERS)) {
    assert.ok(finde(produkte, unseres).length, `„${unseres}“ (für „${wort}“) kommt in products.json nicht vor`);
    assert.deepStrictEqual(finde(produkte, wort).map((p) => p.id), finde(produkte, unseres).map((p) => p.id),
      `„${wort}“ hat inzwischen eigene Treffer, der Eintrag in ANDERS kann weg`);
  }
  assert.strictEqual(finde(produkte, 'Elektronik').length, produkte.filter((p) => p.category === 'Technik/Gadgets').length);
});

test('„Fön“ ist ein Haartrockner und kein Mikrofon, „Katze“ findet „für Katzen“, „Bohrer“ nicht „ohne Bohren“', () => {
  for (const q of ['Fön', 'foen', 'Föhn']) assert.deepStrictEqual(finde(produkte, q).map((p) => p.id), [81], q);
  assert.ok(finde(produkte, 'Katze').some((p) => p.id === 112));
  assert.deepStrictEqual(finde(produkte, 'Bohrer').map((p) => p.id), [110]);
});

test('Vier Karten nebeneinander gibt es ab der Breite, ab der auch die Bildgröße dafür gilt', () => {
  const raster = /@media \(min-width: (\d+)px\) \{ \.m-karten \{ grid-template-columns: repeat\(4/.exec(lies('marke.css'));
  const bilder = /BILD_SIZES = '\(max-width: (\d+)px\) 42vw/.exec(lies('home.js'));
  assert.ok(raster && bilder);
  // Auseinander wäre nur am Tablet zu merken: unscharfe Fotos oder viermal so große Dateien wie nötig
  assert.strictEqual(Number(bilder[1]) + 1, Number(raster[1]));
});

test('Leeres Suchfeld: Jedes Regal steht einmal da, geschrieben wie in products.json, und jede Seite gibt es', () => {
  const { STOEBERN } = require('../suche.js');
  const ziele = [...STOEBERN.matchAll(/href="([^"]+)"/g)].map((t) => new URL(t[1], 'https://maiosshop.com'));
  const regale = ziele.filter((u) => u.searchParams.has('category')).map((u) => u.searchParams.get('category')).sort();
  assert.deepStrictEqual(regale, [...new Set(produkte.map((p) => p.category))].sort());
  for (const u of ziele) assert.ok(u.pathname === '/' || fs.existsSync(path.join(root, u.pathname)), u.pathname);
});

test('Seiten mit Produktkarten fordern die Produktliste schon im Kopf an, und zwar so, dass sie nur einmal lädt', () => {
  // Ohne crossorigin (oder mit anderer Adresse) passt das Vorgeladene nicht zum fetch(): Dann lädt die Liste zweimal,
  // sichtbar ist davon nichts. Mit crossorigin stehen die ersten Karten am Handy rund 0,4 s früher da.
  const passt = (html) => /<link rel="preload" href="\/products\.json" as="fetch" crossorigin>/.test(html.split('</head>')[0]);
  for (const seite of ['index.html', 'wishlist.html', 'cart.html', ...['neue-produkte', 'angebote', 'anlaesse', 'aus-dem-video', 'vergleichen'].map((s) => `infos/${s}.html`)]) {
    assert.ok(passt(lies(seite)), seite);
  }
  // GEGENPROBE
  assert.ok(!passt('<head><link rel="preload" href="/products.json" as="fetch"></head>'));
  assert.ok(!passt('<head></head><link rel="preload" href="/products.json" as="fetch" crossorigin>'));
});
