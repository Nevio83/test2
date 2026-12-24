/**
 * Gesperrte Produkte (inStock: false) werden nirgends mehr zum Kaufen angeboten.
 *
 * Anlass (24.12.2026): CJ hatte 14 Produkte aus dem Sortiment genommen. Nach der Sperre standen zwei davon weiter mit
 * „In den Warenkorb“ im Showreel der Startseite, eines wäre am nächsten Tag „Tipp des Tages“ gewesen, und „Passt gut
 * dazu“ legte sie mit in den Warenkorb. Erst die Kasse lehnte ab, ohne Fehlermeldung vorher.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const lies = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const produkte = JSON.parse(lies('products.json'));
const gesperrt = new Set(produkte.filter((p) => p.inStock === false).map((p) => p.id));

/** Die echten Listen und Regeln aus home.js, damit der Test keine Abschrift prüft. */
function startseite(products) {
  const js = lies('home.js');
  const hol = (muster) => { const m = js.match(muster); assert.ok(m, `${muster} steht nicht mehr in home.js`); return m[0]; };
  const teile = [/var REEL_IDS = \[[^\]]*\];/, /var BEST_ORDER = \[[^\]]*\];/, /var DEAL_POOL = \[[^\]]*\];/,
    /function byId\(id\) \{[^\n]*\}/, /function soldOut\(p\) \{[^\n]*\}/, /function nurLieferbare\(ids\) \{[\s\S]*?\n {2}\}/].map(hol);
  const auswahl = js.match(/^ *(REEL_IDS|BEST_ORDER|DEAL_POOL) = nurLieferbare\([^\n]*$/gm) || [];
  assert.strictEqual(auswahl.length, 3, 'alle drei Listen werden nach dem Laden gefiltert');
  return new Function('products', `${teile.join('\n')}\nvar alt = { REEL_IDS, BEST_ORDER, DEAL_POOL };\n${auswahl.join('\n')}
    return { alt, neu: { REEL_IDS, BEST_ORDER, DEAL_POOL } };`)(products);
}

test('Showreel, Auswahl und „Tipp des Tages“ zeigen nur lieferbare Produkte, und davon genug', () => {
  const { neu } = startseite(produkte);
  for (const [name, ids] of Object.entries(neu)) assert.deepStrictEqual(ids.filter((id) => gesperrt.has(id)), [], name);
  assert.strictEqual(neu.REEL_IDS.length, 5);
  assert.strictEqual(neu.BEST_ORDER.length, 8);
  assert.ok(neu.DEAL_POOL.length >= 5);
  // GEGENPROBE: Wird ein Produkt aus den Listen gesperrt, stand es ohne den Filter weiter da
  const weg = neu.DEAL_POOL[0];
  const danach = startseite(produkte.map((p) => (p.id === weg ? { ...p, inStock: false } : p)));
  assert.ok(danach.alt.DEAL_POOL.includes(weg));
  assert.ok(!Object.values(danach.neu).some((ids) => ids.includes(weg)));
});

test('Warenkorb und „Passt gut dazu“ schlagen nichts Gesperrtes vor', () => {
  const regeln = [
    ...[...lies('cart.js').matchAll(/\.filter\((p => [^\n]*showInSlider[^\n]*)\)(?:;|\n)/g)].map((m) => m[1]),
    (lies('bundle-images-final.js').match(/const others\s+= all\.filter\((p => .*)\);/) || [])[1]
  ];
  assert.ok(regeln.length >= 2 && regeln.every(Boolean), 'die Auswahl steht nicht mehr dort, wo der Test sie sucht');
  for (const regel of regeln) {
    const passt = new Function('cat', 'cartIds', 'current', `return ${regel};`);
    const durch = produkte.filter((p) => passt(p.category, [], { id: 0 })(p));
    assert.ok(durch.length > 20, regel);
    assert.deepStrictEqual(durch.filter((p) => gesperrt.has(p.id)).map((p) => p.id), [], regel);
    // GEGENPROBE: dieselbe Regel ohne die Lieferbarkeit ließ sie durch
    const alt = new Function('cat', 'cartIds', 'current', `return ${regel.replace(/ && p\.inStock !== false/, '')};`);
    assert.ok(produkte.some((p) => gesperrt.has(p.id) && alt(p.category, [], { id: 0 })(p)), regel);
  }
});

test('Produktwand, Regal-Kacheln und Vergleichs-Beispiele zeigen auf lieferbare Produkte', () => {
  const kacheln = lies('home.js').match(/var CAT_META = \{[\s\S]*?\n {2}\};/)[0];
  const stellen = {
    Produktwand: [...lies('index.html').matchAll(/data-wand="(\d+)"/g)].map((m) => Number(m[1])),
    Kacheln: [...kacheln.matchAll(/fotos: \[([\d, ]+)\]/g)].flatMap((m) => m[1].split(',').map(Number)),
    Vergleich: [...lies('infos/vergleichen.html').matchAll(/href="\?ids=([\d,]+)"/g)].flatMap((m) => m[1].split(',').map(Number))
  };
  for (const [name, ids] of Object.entries(stellen)) {
    assert.ok(ids.length >= 6, name);
    assert.deepStrictEqual(ids.filter((id) => gesperrt.has(id)), [], name);
  }
});
