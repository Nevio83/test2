/**
 * Tests für „Nach Anlass“, Geschenkefinder, „Aus dem Video“ und Vergleich (stoebern.js, infos/*.html).
 *
 * Alle vier hängen an Feldern, die von Hand in products.json stehen. Ein Tippfehler dort fällt sonst nirgends auf:
 * das Produkt fehlt einfach, die Seite sieht aus wie immer.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const lies = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const produkte = JSON.parse(lies('products.json'));
const S = require('../stoebern.js');

/** Werte in den Feldern, die es nicht gibt. */
function unbekannt(liste) {
  const anlaesse = S.ANLAESSE.filter((a) => !a.bis).map((a) => a.id);
  const geschenk = [...S.MAG, ...S.ART].map((x) => x.id);
  return liste.flatMap((p) => [
    ...(p.anlaesse || []).filter((x) => !anlaesse.includes(x)),
    ...(p.geschenk || []).filter((x) => !geschenk.includes(x)),
    ...(p.imVideo === undefined || /^\d{4}-\d\d-\d\d$/.test(p.imVideo) ? [] : [p.imVideo])
  ].map((x) => p.id + ': ' + x));
}

test('Felder in products.json enthalten nur bekannte Werte', () => {
  assert.deepStrictEqual(unbekannt(produkte), []);
  // GEGENPROBE: Tippfehler und deutsches Datum fallen auf
  assert.strictEqual(unbekannt([{ id: 1, anlaesse: ['autos'], geschenk: ['spaß'], imVideo: '19.11.2026' }]).length, 3);
});

test('Geschenke brauchen eine Vorliebe und eine Art, sonst findet sie niemand', () => {
  const fehler = produkte.filter((p) => p.geschenk
    && !(S.MAG.some((m) => p.geschenk.includes(m.id)) && S.ART.some((a) => p.geschenk.includes(a.id))));
  assert.deepStrictEqual(fehler.map((p) => p.id + ' ' + p.name), []);
});

test('jeder Anlass zeigt mindestens vier lieferbare Produkte, die nicht lieferbaren zuletzt', () => {
  for (const a of S.ANLAESSE) {
    const da = S.zumAnlass(produkte, a.id).map(S.lieferbar);
    assert.ok(da.filter(Boolean).length >= 4, a.name + ': ' + da.length);
    assert.deepStrictEqual(da, [...da].sort((x, y) => y - x), a.name);
  }
  assert.deepStrictEqual(S.zumAnlass(produkte, 'gibt-es-nicht'), []);
});

test('„Unter 20 €“ rechnet mit dem echten Preis', () => {
  assert.ok(S.zumAnlass(produkte, 'unter-20').every((p) => p.price <= 20));
  assert.strictEqual(S.zumAnlass([{ id: 1, price: 20.01 }, { id: 2, price: 19.99 }], 'unter-20').length, 1);
});

test('Geschenkefinder hält Budget und Lieferbarkeit bei jeder Antwort ein', () => {
  const wahl = (liste) => ['', ...liste.map((x) => x.id)];
  for (const mag of wahl(S.MAG)) for (const art of wahl(S.ART)) for (const bis of [0, ...S.BUDGET]) {
    const { treffer, auch } = S.geschenke(produkte, { mag, art, bis });
    const wo = [mag, art, bis].join('/');
    for (const p of [...treffer, ...auch]) {
      assert.ok(p.inStock !== false && p.geschenk && (!bis || p.price <= bis), wo + ': ' + p.name);
    }
    assert.ok(treffer.every((p) => (!mag || p.geschenk.includes(mag)) && (!art || p.geschenk.includes(art))), wo);
    assert.ok(!auch.some((p) => treffer.includes(p)), wo + ': doppelt');
  }
  // Ohne Budget steht hinter jeder Vorliebe mindestens ein Produkt
  for (const m of S.MAG) assert.ok(S.geschenke(produkte, { mag: m.id }).treffer.length, m.name);
});

test('„Aus dem Video“: neuestes zuerst, nur lieferbare', () => {
  const liste = S.ausVideos(produkte);
  assert.ok(liste.length >= 1);
  assert.ok(liste.every(S.lieferbar));
  assert.deepStrictEqual(liste.map((p) => p.imVideo), liste.map((p) => p.imVideo).sort().reverse());
});

test('Vergleich: höchstens drei echte IDs, keine doppelt, kaputter Inhalt schadet nicht', () => {
  assert.deepStrictEqual(S.putzeIds(['70', 70, '<b>', -1, 96, 97, 82]), [70, 96, 97]);
  for (const kaputt of [null, 'x', { a: 1 }]) assert.deepStrictEqual(S.putzeIds(kaputt), []);
});

test('Speichername und Obergrenze sind auf Produktseite und Vergleichsseite gleich', () => {
  const seite = lies('produkte/produkt-premium.js');
  assert.ok(seite.includes("localStorage.setItem('maios_vergleich'") && lies('stoebern.js').includes("SPEICHER = 'maios_vergleich'"));
  assert.ok(seite.includes('ids.length >= ' + S.HOECHSTENS));
});

test('Links mit fester Auswahl zeigen auf etwas, das es gibt', () => {
  for (const [, id] of lies('index.html').matchAll(/anlaesse\.html\?anlass=([\w-]+)/g)) {
    assert.ok(S.ANLAESSE.some((a) => a.id === id), id);
  }
  const beispiele = [...lies('infos/vergleichen.html').matchAll(/\?ids=([\d,]+)/g)].flatMap((m) => m[1].split(',').map(Number));
  assert.ok(beispiele.length);
  for (const id of beispiele) assert.ok(produkte.some((p) => p.id === id), 'Produkt ' + id);
});

test('Wunschzettel: Adresse hin und zurück, kaputte Anker ergeben keinen Zettel', () => {
  const adresse = S.wunschAdresse([83, 107], ' Lena & Tom <b> ');
  assert.ok(adresse.startsWith('#'), 'der Name darf nur hinter dem # stehen, sonst landet er beim Server');
  assert.deepStrictEqual(S.liesWunsch(adresse), { ids: [83, 107], name: 'Lena & Tom <b>' });
  assert.deepStrictEqual(S.liesWunsch(S.wunschAdresse([83], '')), { ids: [83], name: '' });
  assert.deepStrictEqual(S.liesWunsch('#83-83-0'), { ids: [83], name: '' });
  for (const kaputt of ['', '#', '#inhalt', '#83-', '#83,107', '#von=Lena', '#0']) assert.strictEqual(S.liesWunsch(kaputt), null, kaputt);
});

test('Wunschzettel: der Name kommt nie als HTML auf die Seite und nie zu einem Messdienst', () => {
  const seite = lies('infos/wunschzettel.html');
  assert.ok(seite.includes("el('titel').textContent = titel"));
  assert.ok(!/<script[^>]*site-integrations/.test(seite));
  // GEGENPROBE: die Schwesterseite bindet die Messdienste ein, die Suche oben findet sie dort
  assert.ok(/<script[^>]*site-integrations/.test(lies('infos/vergleichen.html')));
});

/** Maße, die nicht genauso in den technischen Details der Produktseite stehen. */
function fremdeMasse(p, html) {
  const zahlen = [...html.matchAll(/<dd>([^<]*(?:cm|mm)\b[^<]*)<\/dd>/g)].flatMap(([, wert]) => {
    const teiler = /\dmm|mm\b/.test(wert) && !/cm/.test(wert) ? 10 : 1;
    return (wert.match(/\d+(?:,\d+)?/g) || []).map((z) => Number(z.replace(',', '.')) / teiler);
  });
  return [p.masse.b, p.masse.h].filter((z) => !zahlen.includes(z));
}

test('Größenvergleich: jedes Maß steht auch in den technischen Details der Produktseite', () => {
  const mit = produkte.filter((p) => p.masse);
  assert.ok(mit.length);
  for (const p of mit) {
    assert.ok(p.masse.b > 0 && p.masse.h > 0, p.name);
    assert.deepStrictEqual(fremdeMasse(p, lies(`produkte/${p.slug}.html`)), [], p.name);
  }
  // GEGENPROBE: ein Zahlendreher fällt auf
  assert.deepStrictEqual(fremdeMasse({ masse: { b: 9.8, h: 8.9 } }, '<dd>98 mm Durchmesser</dd>'), [8.9]);
});

test('Punkte auf dem Foto: im Bild, mit Text und weit genug auseinander zum Antippen', () => {
  // 44-px-Knöpfe auf einem 326 px breiten Foto (kleines Handy): ab 13,5 % Abstand überdecken sie sich nicht
  const zuNah = (punkte) => punkte.some((a, i) => punkte.some((b, j) => j > i && Math.hypot(a.x - b.x, a.y - b.y) < 13.5));
  for (const p of produkte.filter((x) => x.punkte)) {
    assert.ok(p.punkte.length >= 2, p.name);
    for (const q of p.punkte) assert.ok(q.x >= 7 && q.x <= 93 && q.y >= 7 && q.y <= 93 && q.titel && q.text, p.name + ': ' + q.titel);
    assert.ok(!zuNah(p.punkte), p.name);
  }
  assert.ok(zuNah([{ x: 50, y: 50 }, { x: 55, y: 55 }]));
});
