/**
 * AGB, Widerrufsbelehrung und Muster-Formular in der Bestellbestaetigung.
 *
 * rechtstexte.js liest sie beim Start von den Infoseiten. Weicht die Mail von
 * der Seite ab oder fehlt ein Abschnitt, merkt das im Alltag niemand: Die
 * Bestellung laeuft, die Mail kommt an, nur ein Absatz ist weg.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { RECHTSTEXTE, ausSeite } = require('../rechtstexte');

const seite = (datei) => fs.readFileSync(path.join(__dirname, '..', 'infos', datei), 'utf8');
/** Nur der sichtbare Text, so wie er auf Seite und in Mail zu lesen ist. */
const lesbar = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const abschnitte = (html) => html.match(/<section class="info-abschnitt[^>]*>[\s\S]*?<\/section>/g);

test('jeder Abschnitt der AGB steht mit vollem Text in der Mail', () => {
  const alle = abschnitte(seite('agb.html'));
  const paragrafen = (html) => (html.match(/<h2>§/g) || []).length;
  assert.ok(paragrafen(seite('agb.html')) >= 11, 'Es gibt §1 bis §11, weniger heisst: die Seite ist anders gebaut.');
  assert.equal(paragrafen(alle.join('')), paragrafen(seite('agb.html')), 'Ein Paragraf liegt ausserhalb der Abschnitte und fehlt dann in der Mail.');
  const mail = lesbar(RECHTSTEXTE);
  for (const a of alle) assert.ok(mail.includes(lesbar(a)), `Fehlt in der Mail: ${lesbar(a).slice(0, 60)}`);
});

test('Widerrufsbelehrung und Muster-Formular stehen mit vollem Text in der Mail', () => {
  const mail = lesbar(RECHTSTEXTE);
  for (const id of ['belehrung', 'muster']) {
    const abschnitt = abschnitte(seite('widerruf.html')).find((a) => a.includes(`id="${id}"`));
    assert.ok(mail.includes(lesbar(abschnitt)), `Fehlt in der Mail: #${id}`);
  }
});

test('Links fuehren auch aus dem Postfach in den Shop, Klassen der Seite bleiben draussen', () => {
  const ziele = [...RECHTSTEXTE.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(ziele.length > 0);
  for (const ziel of ziele) assert.match(ziel, /^(https:\/\/maiosshop\.com\/|mailto:)/, `Dieser Link geht in einer Mail ins Leere: ${ziel}`);
  assert.ok(!RECHTSTEXTE.includes('class='), 'Mailprogramme kennen die Klassen nicht, die Abstaende fehlten dann.');
});

test('GEGENPROBE: fehlt ein Abschnitt, startet der Server nicht, statt ihn stillschweigend wegzulassen', () => {
  assert.throws(() => ausSeite('widerruf.html', 'gibt-es-nicht'), /Rechtstext nicht gefunden/);
});
