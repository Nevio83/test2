'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const { REPO, kleinerShop } = require('./hilfe');
const { Projekt } = require('../kern/projekt');
const { seitenZu, ueberschriften } = require('../kern/seiten');
const { hinweise } = require('../kern/hinweise');

const SEITEN = {
  'marke.css': '.m-titel { font-size: 24px; }\n.m-seitentitel { font-size: 32px; }\n',
  'index.html': '<!DOCTYPE html>\n<html lang="de"><body>\n<!-- Highlights: drei Stück -->\n<h1>Nützliches für zu Hause</h1>\n<a href="#best">Highlights</a>\n<h2 class="m-titel" id="best">Highlights</h2>\n<p>Unsere Highlights der Woche</p>\n</body></html>\n',
  'cart.html': '<html lang="de"><body><h1>Warenkorb</h1></body></html>\n',
  'infos/versand.html': '<!DOCTYPE html>\n<html lang="de"><body>\n<nav><h2>Menü</h2></nav>\n<h1 class="m-seitentitel">Versand &amp; Lieferzeiten</h1>\n<!-- <h2>Alt</h2> -->\n<h2>Standardversand</h2>\n<h2>\n  Sendung\n  verfolgen\n</h2>\n<footer><h2 id="fuss-1">Shop</h2></footer>\n</body></html>\n',
  'infos/kontakt.html': '<html lang="de"><body>\n<h1 class="m-seitentitel">Kontakt</h1>\n<h2>Schreib uns</h2>\n</body></html>\n',
  'seiten-zusatz.js': "// Schreib uns, wenn etwas fehlt\nconst t = 'Schreib uns';\n",
  'test/versand.test.js': "assert.match(seite, /Versand und Lieferzeit/); // 'Versand und Lieferzeit'\n"
};
const klein = async (text, o = kleinerShop(SEITEN)) => (await hinweise({ text, projekt: new Projekt(o), umfang: 'klein' })).join('\n');

test('die Seite, von der jemand spricht, ist gefunden', { skip: !fs.existsSync(`${REPO}/infos/versand.html`) }, async () => {
  const p = new Projekt(REPO);
  for (const [satz, datei] of [['auf der Versandseite', 'infos/versand.html'], ['im Impressum fehlt etwas', 'infos/impressum.html'], ['in den AGB steht', 'infos/agb.html'], ['die Datenschutzerklärung', 'infos/datenschutz.html'], ['auf der Startseite', 'index.html'], ['auf der Warenkorbseite', 'cart.html'], ['in der Widerrufsbelehrung', 'infos/widerruf.html'], ['auf der Seite Neue Produkte', 'infos/neue-produkte.html'], ['Gutscheinseite', 'gutscheine.html'], ['auf der Dankeseite', 'success.html'], ['bei der Sendungsverfolgung', 'tracking.html'], ['Vergleichsseite', 'infos/vergleichen.html'], ['die Rückgabeseite', 'infos/retouren.html']]) assert.deepEqual(await seitenZu(satz, p), [datei], satz);
  // „Versandseite“ ist sicher, „Kontakt“ daneben nur ein Wort. Und Versandkosten sind keine Seite.
  assert.deepEqual(await seitenZu('Auf der Versandseite soll der Kontakt nach oben', p), ['infos/versand.html']);
  for (const satz of ['Mach die Preise größer', 'Die Versandkosten stimmen nicht', 'Danke, das war gut']) assert.deepEqual(await seitenZu(satz, p), [], satz);
});

test('Überschriften kommen wie im HTML, mit Zeile, ohne Kopf, Fuß und Kommentar', () => {
  const p = new Projekt(kleinerShop(SEITEN));
  assert.deepEqual(ueberschriften(p, 'infos/versand.html'), ['4  <h1 class="m-seitentitel">Versand &amp; Lieferzeiten</h1>', '6  <h2>Standardversand</h2>', '7-10  <h2> Sendung verfolgen </h2>']);
  assert.deepEqual(ueberschriften(p, 'infos/versand.html', { nurGrosse: true }), ['4  <h1 class="m-seitentitel">Versand &amp; Lieferzeiten</h1>']);
});

test('„die große Überschrift auf der Versandseite“ steht schon beim Auftrag, und sonst nichts', async () => {
  // Gemma suchte vorher selbst nach „Versand“ und änderte am 30.12.2026 einmal „Standardversand“.
  const h = await klein('Ändere auf der Versandseite die große Überschrift zu „Versand und Lieferzeit“.');
  assert.match(h, /^Page: infos\/versand\.html/); assert.match(h, /4 {2}<h1 class="m-seitentitel">Versand &amp; Lieferzeiten<\/h1>$/);
  assert.doesNotMatch(h, /Standardversand|CSS rules|test\/versand|products\.json/);
});

test('soll sie kleiner werden, führt ihre Klasse zur richtigen Regel', async () => {
  const h = await klein('Mach die große Überschrift auf der Versandseite kleiner.');
  assert.match(h, /CSS rules[^\n]*\n\s+marke\.css:2 {2}\.m-seitentitel/, h);
});

test('kommt unter einer Überschrift etwas dazu, liegt der ganze Abschnitt bei, bis zur nächsten', async () => {
  // Gemma fügte den Satz am 30.12.2026 eine Überschrift weiter unten ein.
  const o = kleinerShop({ ...SEITEN, 'infos/kontakt.html': '<body>\n<section>\n<h2>Schreib uns</h2>\n<div class="info-text">\n<p>Wir antworten.</p>\n</div>\n</section>\n<section>\n<h2>Fragen</h2>\n<p>Andere</p>\n</section>\n</body>\n' });
  const h = await klein('Schreib auf der Kontaktseite unter „Schreib uns“ noch den Satz „Auch am Wochenende.“', o);
  assert.match(h, /3 {2}<h2>Schreib uns<\/h2>\n\s+4 {2}<div class="info-text">\n\s+5 {2}<p>Wir antworten\.<\/p>$/, h); // Ohne </div>: Dahinter stünde der Satz neben dem Textblock statt darin.
  // Ohne Anführungszeichen geht es auch.
  assert.match(await klein('Schreib auf der Kontaktseite im Abschnitt Schreib uns noch dazu, dass wir auch am Wochenende antworten.', o), /3 {2}<h2>Schreib uns<\/h2>\n[\s\S]*Wir antworten\.<\/p>$/);
});

test('gesucht wird zuerst auf der genannten Seite, und dort steht die ganze Zeile', async () => {
  const h = await klein('Auf der Kontaktseite soll statt „Schreib uns“ „Schreib uns einfach“ stehen.');
  assert.match(h, /3 {2}<h2>Schreib uns<\/h2>/); assert.doesNotMatch(h, /seiten-zusatz/);
  const g = await klein('Auf der Startseite soll „der Woche“ weg.'); assert.match(g, /"der Woche" is written in:\n\s+index\.html:7 {2}<p>Unsere Highlights der Woche<\/p>/, g);
});

test('Beschriftungen kommen vor halben Sätzen und Kommentaren, der neue Text wird nicht gesucht', async () => {
  const h = await klein('Benenne „Highlights“ in „Lieblinge“ um');
  assert.match(h, /"Highlights" is written in:\n\s+index\.html:5 {2}<a href="#best">Highlights<\/a>\n\s+index\.html:6 {2}<h2/, h); assert.doesNotMatch(h, /drei Stück|Lieblinge/);
});

test('„&“ findet, was im HTML als &amp; steht', async () => {
  const r = await new Projekt(kleinerShop(SEITEN)).suche({ text: 'Versand & Lieferzeiten' }); assert.equal(r.treffer[0].datei, 'infos/versand.html');
});

test('in einem Projekt mit nur einer Seite ist klar, welche gemeint ist', async () => {
  const p = new Projekt(kleinerShop({ 'infos/versand.html': '' })); fs.rmSync(`${p.ordner}/infos/versand.html`);
  assert.deepEqual(await seitenZu('Ändere die Überschrift', p), ['index.html']);
});
