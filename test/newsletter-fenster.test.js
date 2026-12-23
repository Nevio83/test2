/**
 * Tests für das Newsletter-Fenster der Startseite (newsletter-popup.js).
 *
 * Anlass (23.12.2026): Beim ersten Besuch am Handy lag der Cookie-Banner auf dem Knopf „Jetzt anmelden“. Zwei Fenster
 * füllten den ganzen Bildschirm, und das obere ließ sich nicht abschicken.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const lies = (f) => fs.readFileSync(path.join(root, f), 'utf8');

/** Lässt das echte Skript mit einer Attrappe von Seite, Uhr und Cookie-Banner laufen. */
function besuch({ bannerOben }) {
  const uhr = [];
  const lauscher = {};
  const klassen = new Set();
  const fenster = { getBoundingClientRect: () => ({ bottom: 660 }), addEventListener() {}, focus() {} };
  const overlay = {
    setAttribute() {}, addEventListener() {}, contains: () => false,
    querySelector: () => fenster,
    classList: { add: (k) => klassen.add(k), remove: (k) => klassen.delete(k), contains: (k) => klassen.has(k) }
  };
  const seite = {
    readyState: 'complete', activeElement: null, currentScript: null, body: { appendChild() {} }, head: { appendChild() {} },
    addEventListener() {}, createElement: (was) => (was === 'div' ? overlay : {}),
    querySelector: (s) => (s === '.maios-cc-banner.maios-cc-show' && bannerOben !== null
      ? { getBoundingClientRect: () => ({ top: bannerOben }) } : null)
  };
  const speicher = { getItem: () => null, setItem() {} };
  const welt = { addEventListener: (n, f) => { lauscher[n] = f; } };
  new Function('window', 'document', 'location', 'localStorage', 'setTimeout', 'requestAnimationFrame', lies('newsletter-popup.js'))(
    welt, seite, { pathname: '/' }, speicher, (f) => uhr.push(f), (f) => f());
  const weiter = () => uhr.splice(0).forEach((f) => f());
  return { offen: () => klassen.has('mn-show'), weiter, entscheiden: () => lauscher['maios:consent'] && lauscher['maios:consent']() };
}

test('Kein Cookie-Banner oder genug Platz für beide: Das Fenster kommt wie bisher nach sechs Sekunden', () => {
  for (const bannerOben of [null, 700]) {
    const b = besuch({ bannerOben });
    assert.strictEqual(b.offen(), false);
    b.weiter();
    assert.strictEqual(b.offen(), true, `Banner bei ${bannerOben}`);
  }
});

test('Liegt der Cookie-Banner auf dem Fenster, kommt es erst nach der Entscheidung – und dann sicher', () => {
  const b = besuch({ bannerOben: 520 });
  b.weiter();
  assert.strictEqual(b.offen(), false);
  b.entscheiden();
  b.weiter();
  assert.strictEqual(b.offen(), true);
});

test('Fenster und Startseite versprechen dasselbe', () => {
  const [, titel] = /class="mn-title">([^<]+)</.exec(lies('newsletter-popup.js'));
  const [, text] = /class="mn-sub">([^<]+)</.exec(lies('newsletter-popup.js'));
  assert.ok(lies('index.html').includes(`id="nlTitel">${titel}<`), titel);
  assert.ok(lies('index.html').includes(`<p>${text}</p>`), text);
});
