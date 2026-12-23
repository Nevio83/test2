/**
 * Tests für „Nach oben“ und das Einblenden beim Scrollen (seiten-zusatz.js, marke.css).
 *
 * Anlass (23.12.2026): Beim Einblenden wird Inhalt kurz unsichtbar gemacht. Geht dabei etwas schief, fehlt ein Produkt
 * oder ein ganzer Abschnitt, ohne Fehlermeldung. Deshalb: Versteckt wird nur per Skript, nur was unter dem Bildschirm
 * liegt, und nie bei „Bewegung reduzieren“.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const lies = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const skript = lies('seiten-zusatz.js');
const HOEHE = 800;

function element(klassen = []) {
  const k = new Set(klassen);
  return {
    style: {}, childElementCount: 1, hoerer: {}, fokus: 0,
    classList: {
      add: (c) => k.add(c), remove: (c) => k.delete(c), contains: (c) => k.has(c),
      toggle: (c, an) => (an ? k.add(c) : k.delete(c))
    },
    setAttribute() {}, appendChild() {}, insertBefore() {}, querySelector: () => null, querySelectorAll: () => [],
    addEventListener(name, fn) { this.hoerer[name] = fn; }, focus() { this.fokus++; }
  };
}

// Kleiner Browser-Ersatz: startet das echte Skript und gibt die Beobachter zurück
function starte({ ruhig = false, karten = [], code = skript } = {}) {
  const haupt = element();
  haupt.querySelectorAll = () => karten;
  const logo = element();
  const beobachter = [];
  const erzeugt = [];
  const fenster = { innerHeight: HOEHE, pageYOffset: 0, hoerer: {}, gescrollt: null };
  fenster.addEventListener = (n, fn) => { fenster.hoerer[n] = fn; };
  fenster.scrollTo = (o) => { fenster.gescrollt = o; };
  class IntersectionObserver {
    constructor(fn) { this.fn = fn; this.ziele = new Set(); beobachter.push(this); }
    observe(el) { this.ziele.add(el); }
    unobserve(el) { this.ziele.delete(el); }
    melde(el, isIntersecting, top) { this.fn([{ target: el, isIntersecting, boundingClientRect: { top } }]); }
  }
  fenster.IntersectionObserver = IntersectionObserver;
  vm.runInNewContext(code, {
    window: fenster, IntersectionObserver, MutationObserver: class { observe() {} }, WeakSet,
    matchMedia: () => ({ matches: ruhig }), localStorage: { getItem: () => null },
    location: { pathname: '/', origin: 'https://maiosshop.com' },
    document: {
      readyState: 'complete', title: 'Maios', body: element(), head: element(), getElementById: () => null,
      createElement: () => { const e = element(); erzeugt.push(e); return e; },
      querySelector: (s) => (s === 'main' ? haupt : s === '.m-kopf a' ? logo : null)
    }
  });
  return { fenster, beobachter, logo, knopf: erzeugt.find((e) => e.id === 'maios-nach-oben') };
}

test('Eine Karte, die schon im Bild steht, wird nie versteckt', () => {
  const pruefe = (code) => {
    const oben = element(['m-karte']);
    const rand = element(['m-karte']);
    const { beobachter } = starte({ karten: [oben, rand], code });
    beobachter[0].melde(oben, true, 100);
    beobachter[0].melde(rand, false, HOEHE - 10);   // unterster Streifen: sichtbar, zählt aber noch nicht als „drin“
    return [oben, rand].some((k) => k.classList.contains('m-wartet') || k.classList.contains('m-kommt'));
  };
  assert.strictEqual(pruefe(skript), false);
  // GEGENPROBE: ohne die Prüfung auf die Bildschirmhöhe verschwände die Karte im untersten Streifen
  const alt = skript.replace('if (e.boundingClientRect.top >= window.innerHeight) ', '');
  assert.notStrictEqual(alt, skript);
  assert.strictEqual(pruefe(alt), true);
});

test('Eine Karte unter dem Bildschirm kommt einmal herein und bleibt', () => {
  const karte = element(['m-karte']);
  const { beobachter } = starte({ karten: [karte] });
  beobachter[0].melde(karte, false, HOEHE + 500);
  assert.ok(karte.classList.contains('m-wartet'));
  beobachter[0].melde(karte, true, HOEHE - 60);
  assert.ok(!karte.classList.contains('m-wartet') && karte.classList.contains('m-kommt'));
  assert.ok(!beobachter[0].ziele.has(karte), 'Karte wird weiter beobachtet und könnte wieder verschwinden');
});

test('„Bewegung reduzieren“: nichts wird versteckt', () => {
  assert.strictEqual(starte({ ruhig: true, karten: [element(['m-karte'])] }).beobachter.length, 0);
});

test('Versteckt wird nur per Skript, nie im HTML', () => {
  const seiten = ['.', 'infos', 'produkte'].flatMap((d) => fs.readdirSync(path.join(root, d))
    .filter((f) => f.endsWith('.html')).map((f) => path.join(d, f)));
  assert.ok(seiten.length > 60);
  assert.deepStrictEqual(seiten.filter((f) => /class="[^"]*\bm-wartet\b/.test(lies(f))), []);
  assert.match(lies('marke.css'), /@media print \{ \.m-wartet \{ opacity: 1; \}/);
});

test('„Nach oben“ erscheint nach einer Bildschirmhöhe, scrollt hoch und gibt den Fokus weiter', () => {
  for (const ruhig of [false, true]) {
    const { fenster, knopf, logo } = starte({ ruhig });
    assert.ok(!knopf.classList.contains('m-da'));
    fenster.pageYOffset = HOEHE + 1;
    fenster.hoerer.scroll();
    assert.ok(knopf.classList.contains('m-da'));
    knopf.hoerer.click();
    assert.strictEqual(fenster.gescrollt.top, 0);
    assert.strictEqual(fenster.gescrollt.behavior, ruhig ? 'auto' : 'smooth');
    assert.strictEqual(logo.fokus, 1);
  }
});
