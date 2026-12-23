/**
 * Tests für die Leiste unten am Handy (Produktseiten und Warenkorb) und die kleine Symbolschrift.
 *
 * Beides war beim Einbau (23.12.2026) schon einmal still kaputt: Die Stile der Leiste standen nur in produkt-premium.css,
 * im Warenkorb lag sie deshalb auch am Computer offen da. Und auf den Infoseiten gewann das @import in info.css gegen die
 * kleine Schrift, dort kamen weiter 130 KB für ein paar Symbole.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const lies = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const seiten = ['', 'infos', 'produkte'].flatMap((o) => fs.readdirSync(path.join(root, o)).filter((f) => f.endsWith('.html')).map((f) => path.join(o, f)))
  .filter((f) => lies(f).includes('/marke.css'));

test('Die Leiste hat ihre Stile auf jeder Seite, auf der sie steht', () => {
  const mitLeiste = seiten.filter((f) => /class="pp-sticky"/.test(lies(f)));
  assert.ok(mitLeiste.includes('cart.html') && mitLeiste.length >= 60, 'nur ' + mitLeiste.length);
  for (const regel of ['.pp-sticky {', '.pp-sticky.pp-sticky-show {', '@media (min-width: 900px) { .pp-sticky { display: none; } }']) {
    assert.ok(lies('marke.css').includes(regel), `„${regel}“ fehlt in marke.css`);
  }
});

test('Die Leiste im Warenkorb zeigt die Summe der Bestellung, auch nach einem Gutschein', () => {
  assert.match(lies('cart.html'), /id="pp-sticky"[\s\S]*?class="m-preis checkout-total"[\s\S]*?<button[^>]*>Zur Bestellung/);
  // gutschein-system.js schreibt die neue Summe in jedes .checkout-total der Seite
  assert.match(lies('gutschein-system.js'), /querySelectorAll\('\.checkout-total'\)/);
});

test('Kleine Symbolschrift: vorhanden, klein, dieselbe Liste in marke.css und info.css, geladen nach der großen', () => {
  const zeile = (f) => lies(f).split('\n').filter((z) => z.startsWith('@font-face { font-family: bootstrap-icons;'));
  assert.strictEqual(zeile('marke.css').length, 1);
  assert.deepStrictEqual(zeile('infos/info.css'), zeile('marke.css'));

  const datei = path.join(root, /url\("([^"]+)"\)/.exec(zeile('marke.css')[0])[1]);
  const inhalt = fs.readFileSync(datei);
  assert.strictEqual(inhalt.subarray(0, 4).toString('latin1'), 'wOF2');
  assert.ok(inhalt.length < 20000, inhalt.length + ' Bytes');

  const alle = lies('schriften/bootstrap-icons/bootstrap-icons.min.css').toLowerCase();
  for (const [, code] of zeile('marke.css')[0].matchAll(/U\+([0-9A-F]+)/g)) {
    assert.ok(alle.includes(`content:"\\${code.toLowerCase()}"`), `U+${code} ist kein Symbol der großen Schrift`);
  }
  // Bei gleichem Namen gewinnt die spätere Regel: Stünde marke.css davor, käme wieder die große Datei
  const falsch = seiten.filter((f) => {
    const html = lies(f);
    return html.includes('bootstrap-icons.min.css') && html.indexOf('bootstrap-icons.min.css') > html.indexOf('/marke.css');
  });
  assert.deepStrictEqual(falsch, []);
});

test('Was ein Skript erst füllt, hält seinen Platz frei – sonst springt der Fuß beim Laden', () => {
  assert.match(lies('marke.css'), /\.m-laedt:empty, p\.m-laedt \{ min-height: 100vh; \}/);
  for (const f of ['infos/neue-produkte.html', 'infos/angebote.html', 'infos/anlaesse.html',
    'infos/aus-dem-video.html', 'infos/vergleichen.html', 'wishlist.html', '404.html']) {
    assert.match(lies(f), /class="(m-karten )?m-laedt"/, f);
  }
  // Im Geschenkefinder lädt erst etwas nach den Antworten. Vorher stünde zwischen Formular und Fuß eine leere Bildschirmhöhe
  assert.doesNotMatch(lies('infos/geschenkefinder.html'), /class="m-laedt"/);
});

test('Lässt sich die Produktliste nicht laden: ein Satz und „Neu laden“, der frei gehaltene Platz geht weg', () => {
  const { ladefehler } = require('../verkauf.js');
  const ort = { innerHTML: '', querySelector: () => ({ addEventListener() {} }) };
  ladefehler(ort, 'Fisch & Chips');
  assert.match(ort.innerHTML, /role="alert"[\s\S]*Fisch &amp; Chips[\s\S]*<button[^>]*>Neu laden</);
  for (const f of ['stoebern.js', 'cart.js', 'home.js', 'wishlist.html']) assert.match(lies(f), /MaiosVerkauf\.ladefehler\(/, f);
  // Sonst steht die Meldung unter einer leeren Bildschirmhöhe und niemand sieht sie
  const fang = lies('stoebern.js').split('function lade(')[1].split('const api')[0];
  assert.match(fang, /classList\.remove\('m-laedt'\)[\s\S]*ladefehler\(/);
});
