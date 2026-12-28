// Prüft die fest eingebauten Produkttexte gegen products.json: Was die App behauptet, muss dort stehen.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const inhalte = require('../app/stile/inhalte.js');
const mehr = require('../app/stile/mehr.js');
const raetsel = require('../app/stile/raetsel.js');
const level = require('../app/stile/pixeldaten.js');
const { SCHNITTE } = require('../app/stile/schnitte.js');
const { SCHRITTE } = require('../app/stile/schritte.js');
const { THEMEN, BEI_ALLEN, themenFuer, zerlege } = require('../app/stile/wissen.js');
const { FREI, EIGEN, geschichten } = require('../app/stile/neue/geschichten.js');
const { EIGENE } = require('../app/stile/zeichen.js');
const { ziffern } = require('../app/stile/beitrag.js');
const { WURZEL } = require('../app/kern/pfade.js');

const liste = JSON.parse(fs.readFileSync(path.join(WURZEL, 'products.json'), 'utf8'));
const lieferbar = liste.filter((p) => p.inStock !== false && !String(p.sku).startsWith('ALI'));
const glatt = (t) => String(t).toLowerCase().replace(/[.,:;]/g, '').replace(/\s+/g, ' ');
const quelle = (p) => glatt([p.name, ...(p.features || []), p.description || '', ...(p.punkte || []).flatMap((x) => [x.titel, x.text])].join(' | '));
const worte = (t) => t.replace(/\|/g, ' ').split(/\s+/).filter(Boolean).length;
const TABU = /(streng limitiert|nur noch|bestseller|garantiert|perfekt|revolution|unglaublich|heilt|heilung|schmerz|gesünder|beste[rsn]?\b|günstig|rabatt|reduziert|statt \d|testsieger|kostenlos dazu|—|–\s)/i;

const leinwand = (datei) => fs.readFileSync(path.join(__dirname, '..', 'app', 'stile', 'leinwand', datei), 'utf8');
const css = fs.readFileSync(path.join(WURZEL, 'schriften', 'bootstrap-icons', 'bootstrap-icons.min.css'), 'utf8');
/** Gibt es im Quelltext einen Eintrag mit diesem Namen? */
const hat = (text, name) => new RegExp(`\\b${name}'?\\s*[(:,;}]`).test(text);
const zahlenIn = (t) => ziffern(t.replace(/[|*]/g, ' ')).match(/\d+(?:[.,]\d+)*/g) || [];
/** Jede Zahl im Text steht auch im Shop. */
const belegt = (p, t) => { const da = new Set(quelle(p).match(/\d+/g)); for (const z of zahlenIn(t)) assert.ok(da.has(z.replace(/[.,]/g, '')), `${p.id}: ${z} steht nicht in products.json: ${t}`); };

function pruefeEinstieg(h) {
  assert.ok(worte(h) <= 6, `mehr als sechs Wörter: ${h}`);
  assert.ok(h.split('|').length === 2 && h.split('|').every((z) => z.length <= 24), `Zeile zu lang: ${h}`);
  assert.ok(!/€|\d+,\d\d/.test(h), `Preis im Hook: ${h}`);
}
function pruefeAkte(akte) {
  assert.equal(akte.length, 5);
  for (const s of akte) assert.ok(s.length <= 30, `Satz zu lang (${s.length}): ${s}`);
}
function pruefeSprecher(sagt) {
  assert.equal(sagt.length, 2);
  assert.ok(sagt[0].length <= 125 && sagt[1].length <= 90, `Sprechtext zu lang: ${sagt}`);
}
function pruefeRaetsel([x, y, zoom, frage, a, b, antwort]) {
  assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100 && zoom >= 1.5 && zoom <= 3.6);
  assert.ok(frage.length <= 28, `Frage zu lang: ${frage}`);
  for (const t of [a, b]) assert.ok(t.length <= 20 && t.endsWith('?'), `Tipp: ${t}`);
  assert.match(antwort, /\*.+\*/);
}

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
    i.hooks.forEach(pruefeEinstieg);
    pruefeAkte(i.akte);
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
    pruefeRaetsel(i.detail);
    assert.ok(i.teile.length >= 3 && i.teile.length <= 5);
    for (const [tx, ty, t] of i.teile) assert.ok(tx >= 0 && tx <= 100 && ty >= 0 && ty <= 100 && t.length <= 26, `Beschriftung: ${t}`);
    pruefeSprecher(i.sagt);
    assert.ok(!TABU.test(JSON.stringify(i)), `verbotenes Wort: ${(JSON.stringify(i).match(TABU) || [])[0]}`);
  });

  test(`${p.id} ${i.wort}: zweite und dritte Fassung, zweites Rätsel`, () => {
    const m = mehr[p.id];
    assert.equal(m.hooks.length, 4);
    m.hooks.forEach(pruefeEinstieg);
    assert.equal(new Set([...i.hooks, ...m.hooks]).size, 7, 'ein Einstieg doppelt');
    assert.equal(m.akten.length, 2);
    m.akten.forEach(pruefeAkte);
    assert.equal(new Set([i.akte, ...m.akten].flat()).size, 15, 'ein Satz doppelt');
    assert.equal(m.sagt.length, 2);
    m.sagt.forEach(pruefeSprecher);
    pruefeRaetsel(raetsel[p.id]);
    assert.notEqual(raetsel[p.id][3] + raetsel[p.id][6], i.detail[3] + i.detail[6], 'zweimal dasselbe Rätsel');
    for (const t of [...i.sagt, ...m.sagt.flat(), i.detail[6], raetsel[p.id][6]]) belegt(p, t);
    const alles = JSON.stringify([m, raetsel[p.id], level[p.id]]);
    assert.ok(!TABU.test(alles), `verbotenes Wort: ${(alles.match(TABU) || [])[0]}`);
  });
}

test('Pixel-Spiel: Jedes Produkt hat drei Level, und jeden Gegner, Ort und Gegenstand gibt es', () => {
  const gegner = leinwand('pixelgegner.js') + leinwand('maler/pixelspiel.js'), wesen = leinwand('pixelwesen.js'), welt = leinwand('pixelwelt.js'), hand = (w) => assert.ok(hat(gegner + wesen, w), `Gegenstand fehlt: ${w}`);
  const alle = [...gegner.match(/export const GEGNER = \{([^}]+)/)[1].split(','), ...wesen.match(/export const WESEN = \{([^}]+)/)[1].split(',')].map((n) => n.trim());
  for (const id of Object.keys(inhalte)) {
    const [wurf, auswege, ...l] = level[id];
    assert.ok(wurf && auswege.length === 2 && l.length === 3 && l.every((x) => x || id === '113'), id); // das erste Level der Stirnlampe ist von Hand gebaut
    const weg = ([wahl, ruf, gesicht, ding]) => { assert.ok(wahl.length <= 20 && ruf.length <= 16, `${id}: ${wahl} / ${ruf}`); assert.match(gesicht, /^\S+ \S+$/); if (ding) hand(ding.split(':')[0]); };
    auswege.forEach(weg);
    for (const [ort, vorher, nachher, wer, wen, w] of l.filter(Boolean)) {
      assert.ok(hat(welt, ort.replace(/[!*]/g, '')), `${id}: Ort ${ort}`);
      for (const t of [vorher, nachher]) assert.ok(t.length <= 24 && worte(t) <= 4 && t === t.toUpperCase(), `${id}: ${t}`);
      assert.ok(alle.includes(wer.split(':')[0]), `${id}: Gegner ${wer}`);
      assert.ok(wen.length <= 26, `${id}: ${wen}`);
      (Array.isArray(w[0]) ? w : [w]).forEach(weg);
    }
  }
});

test('Kleine Geschichten der gezeichneten Stile: kurz genug, mit jedem Produkt ohne offene Stellen', () => {
  const { STILE } = require('../app/stile/plan.js');
  assert.deepEqual([...Object.keys(FREI), ...Object.keys(EIGEN)].filter((s) => !STILE[s]), []);
  for (const stil of Object.keys(FREI)) for (const [id, i] of Object.entries(inhalte)) {
    const alle = geschichten(stil, i, Number(id));
    assert.ok(alle.length >= 4, `${stil}: nur ${alle.length} Geschichten`);
    for (const g of alle) {
      const texte = g.slice(0, 3).filter(Boolean), wo = `${stil} ${id}: ${texte.join(' / ')}`;
      assert.ok(texte.length && !/\$|undefined/.test(g.join(' ')), wo);
      assert.ok(!TABU.test(texte.join(' ')), wo);
      // Mit „|“ gesetzte Zeilen stehen groß da, ganze Sätze bricht die Vorlage selbst um
      for (const t of texte) assert.ok(t.includes('|') ? t.split('|').length <= 3 && t.split('|').every((z) => z.length <= 32) : t.length <= 75, wo);
      assert.equal(texte[0][0], texte[0][0].toUpperCase(), wo);
    }
    assert.equal(new Set(alle.map((g) => g[0])).size, alle.length, `${stil} ${id}: ein Haken doppelt`);
  }
});

test('Zerlegen und Bedienungsanleitung: Jede Angabe passt zum Produkt', () => {
  const tu = leinwand('maler/anleitung.js'), dinge = leinwand('dinge.js');
  for (const [id, i] of Object.entries(inhalte)) {
    assert.ok(SCHNITTE[id].length, `${id}: kein Stück`);
    for (const [name, weg, form] of SCHNITTE[id]) assert.ok((name === null || (typeof name === 'number' ? i.teile[name] : name.length <= 26)) && weg.length === 2 && /^(o )?-?[\d.]+/.test(form), `${id}: Stück ${name}`);
    assert.equal(SCHRITTE[id].length, 3, id);
    for (const s of SCHRITTE[id]) {
      assert.ok(s.blick.length === 3 && (s.tut || [s.stueck]).length, `${id}: Schritt ohne Bild`);
      for (const t of s.tut || []) { assert.ok(hat(tu, t.a), `${id}: ${t.a} kann die Anleitung nicht`); if (t.ding) assert.ok(hat(dinge, t.ding), `${id}: ${t.ding} fehlt`); }
      for (const q of [].concat(s.stueck ?? [])) if (typeof q === 'number') assert.ok(SCHNITTE[id][q], `${id}: Stück ${q} fehlt`);
    }
  }
});

test('Wissensvideo: Jede Geschichte hat zwei Quellen und Bilder, die es gibt, und jedes Produkt mehrere Geschichten', () => {
  const bilder = leinwand('bilder.js') + leinwand('bilder-einkauf.js');
  for (const [name, t] of Object.entries({ ...THEMEN, ...BEI_ALLEN })) {
    assert.ok(t.quellen.length >= 2, `${name}: zu wenig Quellen`);
    assert.ok(t.s.length >= 4 && t.s.length <= 7, `${name}: ${t.s.length} Sätze`);
    for (const [text, ...b] of [...t.s, ...(Array.isArray(t.zu) ? [t.zu] : Object.values(t.zu || {}).map((z) => [z, ['F']]))]) {
      const { sage, wechsel } = zerlege(text);
      assert.ok(sage.length <= 175 && !/[{}|]|\d/.test(sage) && !TABU.test(sage), `${name}: ${sage}`);
      assert.equal(b.length, wechsel.length + 1, `${name}: Bilder passen nicht zu den Wechseln in „${text}“`);
      for (const [art, was] of b) {
        if (art === 'E') assert.ok(hat(bilder, was), `${name}: Zeichnung ${was} fehlt`);
        if (art === 'S') assert.ok(css.includes(`.bi-${was}::before`) || EIGENE[was] || /^#/.test(was), `${name}: Zeichen ${was} fehlt`);
      }
    }
  }
  for (const id of Object.keys(inhalte)) assert.ok(themenFuer(Number(id)).length >= 5, `${id}: nur ${themenFuer(Number(id)).length} Geschichten`);
});

test('im Beitragstext stehen Zahlen als Ziffern', () => {
  assert.equal(ziffern('Sechzehn Farben, acht bis zwanzig Stunden, eins Komma sieben Liter, zwei Gänge.'), '16 Farben, 8 bis 20 Stunden, 1,7 Liter, zwei Gänge.');
  assert.equal(ziffern('Zwanzigtausend Milliamperestunden, achtzig auf hundertzwanzig Zentimeter, zehnfach.'), '20.000 Milliamperestunden, 80 auf 120 Zentimeter, zehnfach.');
  for (const [id, i] of Object.entries(inhalte)) for (const l of [i.sagt, ...mehr[id].sagt]) assert.doesNotMatch(ziffern(l.join(' ')), /(zig|ßig|hundert|tausend)(?![a-zäöüß])/i, `${id}: Zahl als Wort`);
});

test('alle Zeichen gibt es', () => {
  for (const [id, i] of Object.entries(inhalte)) for (const [, z] of i.vier.slice(1)) {
    if (z.startsWith('#')) continue;
    if (z.startsWith('bi-')) assert.ok(css.includes(`.${z}::before`), `${id}: ${z} fehlt in Bootstrap Icons`);
    else assert.ok(EIGENE[z], `${id}: eigenes Zeichen ${z} fehlt`);
  }
});
