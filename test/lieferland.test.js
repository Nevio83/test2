/**
 * Keine Kundenseite und kein Skript darauf verspricht Versand in ein Land, das die Kasse nicht anbietet.
 *
 * Als der Shop im Dezember 2026 auf Deutschland umgestellt wurde, stand auf der
 * Startseite weiter „Gratis Versand (DE & EU)“. Ein Kunde aus Oesterreich haette
 * das erst an der Kasse gemerkt, eine Fehlermeldung gibt es dafuer nicht.
 */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { LIEFERLAENDER } = require('../shipping-calculator');

const WURZEL = path.join(__dirname, '..');
const KUERZEL = 'AT|CH|FR|IT|ES|IE|NL|BE|LU|PL|DK|SE|PT|CZ|EU'.split('|').filter((k) => !LIEFERLAENDER.includes(k));
// „DE & EU“, „DE, FR, IT“, „DE/AT“ und Versand „EU-weit“ oder „europaweit“
const FREMD = new RegExp(`\\bDE\\s*(?:,|/|\\+|&amp;|&|und|oder)\\s*(?:${KUERZEL.join('|')})\\b|EU-weit|[Ee]uropaweit`);

const SEITEN = ['site.webmanifest',
  ...fs.readdirSync(WURZEL).filter((d) => ['index.html', 'cart.html', 'wishlist.html', 'gutscheine.html', 'success.html', 'tracking.html', '404.html'].includes(d)),
  ...['produkte', 'infos'].flatMap((o) => fs.readdirSync(path.join(WURZEL, o)).filter((d) => d.endsWith('.html')).map((d) => `${o}/${d}`))];

// Skripte, die diese Seiten einbinden: Auch sie schreiben Text auf die Seite
const SKRIPTE = [...new Set(SEITEN.flatMap((seite) => [...fs.readFileSync(path.join(WURZEL, seite), 'utf8').matchAll(/<script[^>]+src="([^":?]+\.js)/g)]
  .map(([, src]) => path.posix.normalize(src.startsWith('/') ? src.slice(1) : path.posix.join(path.posix.dirname(seite), src)))))]
  .filter((datei) => fs.existsSync(path.join(WURZEL, datei)));

test('Kein Versprechen für Länder, in die der Shop nicht liefert', () => {
  assert.ok(SEITEN.length > 70, `nur ${SEITEN.length} Seiten gefunden`);
  assert.ok(SKRIPTE.length > 15, `nur ${SKRIPTE.length} Skripte gefunden`);
  const fund = [...SEITEN, ...SKRIPTE].flatMap((datei) => fs.readFileSync(path.join(WURZEL, datei), 'utf8').split('\n')
    .map((zeile, i) => (FREMD.test(zeile) ? `${datei}:${i + 1}: ${zeile.match(FREMD)[0]}` : null)).filter(Boolean));
  assert.deepStrictEqual(fund, []);
});

test('Gegenprobe: Die alten Sätze wären aufgefallen', () => {
  for (const satz of ['Gratis Versand (DE &amp; EU)', 'Kostenloser Versand nach DE & EU.', 'kostenfrei nach DE, FR, IT, ES und IE,', '<a href="/infos/versand.html">0,00 €</a> nach DE, FR, IT, ES, IE']) {
    assert.match(satz, FREMD);
  }
  assert.doesNotMatch('Kostenloser Versand innerhalb Deutschlands.', FREMD);
});
