/**
 * Bestellt wird die Farbe, die auf dem Foto zu sehen und auf der Seite gewählt ist.
 *
 * Zwei Fehler, die beide falsche Ware bedeutet hätten, ohne Fehlermeldung (24.12.2026):
 *  1. Akku-Munddusche (84) und Lupenleuchte (95) zeigten das Hauptfoto in Pink und Weiß, vorgewählt war Grün und Schwarz.
 *     Am Handy liegt der Kaufknopf neben dem Foto, die Farbauswahl steht weiter unten.
 *  2. „Passt gut dazu“ legte die Artikel ohne Farbe in den Warenkorb. Der setzt dann die erste Farbe ein, auch wenn auf der
 *     Seite eine andere gewählt war.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const sharp = require('sharp');

const WURZEL = path.join(__dirname, '..');
const produkte = require('../products.json');
const mehrfarbig = produkte.filter((p) => (p.colors || []).length > 1);

/** Verteilung der Farbtöne eines Fotos, ohne den weißen Grund. */
async function farbtoene(datei) {
  const pixel = await sharp(path.join(WURZEL, datei)).resize(96, 96, { fit: 'contain', background: '#fff' }).removeAlpha().raw().toBuffer();
  const toene = new Float64Array(512);
  let anzahl = 0;
  for (let i = 0; i < pixel.length; i += 3) {
    const [r, g, b] = [pixel[i], pixel[i + 1], pixel[i + 2]];
    if (Math.min(r, g, b) > 244) continue;
    toene[(r >> 5) * 64 + (g >> 5) * 8 + (b >> 5)]++;
    anzahl++;
  }
  return toene.map((n) => n / anzahl);
}

/** Name der Farbe, deren Foto dem Hauptfoto am ähnlichsten ist. */
async function farbeAufDemHauptfoto(p) {
  const haupt = await farbtoene(p.image);
  const treffer = await Promise.all(p.colors.map(async (c) => {
    const toene = await farbtoene(c.image);
    return { name: c.name, gleich: haupt.reduce((summe, n, i) => summe + Math.min(n, toene[i]), 0) };
  }));
  return treffer.sort((a, b) => b.gleich - a.gleich)[0].name;
}

test('Vorgewählt ist die Farbe, die das Hauptfoto zeigt, in der Liste und auf der Produktseite', async () => {
  assert.ok(mehrfarbig.length >= 10);
  for (const p of mehrfarbig) {
    assert.strictEqual(p.colors[0].name, await farbeAufDemHauptfoto(p), `${p.id} ${p.name}: erste Farbe passt nicht zum Hauptfoto`);
    const seite = fs.readFileSync(path.join(WURZEL, 'produkte', `${p.slug}.html`), 'utf8');
    const farben = JSON.parse(seite.match(/\n\s*colors:\s*(\[.*\]),/)[1]);
    assert.deepStrictEqual(farben.map((c) => c.sku), p.colors.map((c) => c.sku), `${p.id}: Seite und products.json nennen die Farben verschieden`);
  }
  // GEGENPROBE: Mit der alten Reihenfolge (Grün zuerst) schlägt die Prüfung an
  const munddusche = produkte.find((p) => p.id === 84);
  assert.notStrictEqual(await farbeAufDemHauptfoto({ ...munddusche, colors: [...munddusche.colors].reverse() }), 'Grün');
});

/** Drückt „Auswahl in den Warenkorb“ im echten Skript und gibt den Warenkorb zurück. */
function legeHinein(seitenProdukt, gewaehlt, liste) {
  const speicher = { cart: '[]' };
  const umgebung = vm.createContext({
    window: { product: seitenProdukt, getSelectedColor: () => gewaehlt },
    localStorage: { getItem: (k) => speicher[k], setItem: (k, v) => { speicher[k] = v; } },
    MaiosVerkauf: require('../verkauf.js'),
    console: { log() {}, warn() {} }
  });
  vm.runInContext(fs.readFileSync(path.join(WURZEL, 'bundle-images-final.js'), 'utf8'), umgebung);
  umgebung.addFBTToCart({ querySelectorAll: () => liste.map((p) => ({ dataset: { id: String(p.id) } })) }, liste);
  return JSON.parse(speicher.cart);
}

test('„Passt gut dazu“ nimmt die gewählte Farbe mit, die Kasse kennt damit die richtige Variante', () => {
  const { validateCart } = require('../price-validator.js');
  const dusche = produkte.find((p) => p.id === 84);
  const buerste = produkte.find((p) => p.id === 90);
  const ohneFarbe = produkte.find((p) => !(p.colors || []).length);
  const zweite = dusche.colors[1];

  const korb = legeHinein(dusche, zweite, [dusche, buerste, ohneFarbe]);
  assert.strictEqual(korb[0].name, `${dusche.name} (${zweite.name})`);
  assert.deepStrictEqual(validateCart(korb).map((a) => a.sku), [zweite.sku, buerste.colors[0].sku, ohneFarbe.sku]);
  assert.deepStrictEqual(korb.map((a) => a.quantity), [1, 1, 1]);

  // GEGENPROBE: So lag der Artikel früher im Warenkorb. Die Kasse kennt dann keine Farbe und keine Variante.
  const [alt] = validateCart([{ id: dusche.id, name: dusche.name, price: dusche.price, quantity: 1 }]);
  assert.strictEqual(alt.farbe, null);
  assert.ok(!dusche.colors.some((c) => c.sku === alt.sku));
});
