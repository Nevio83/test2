/**
 * Firmendaten: Maios ist seit dem 23.12.2026 eine GbR.
 *
 * Die Angaben stehen an acht Stellen von Hand. Bleibt eine beim alten
 * Einzelunternehmen, sieht die Seite normal aus, nennt aber den falschen
 * Vertragspartner. Alte Rechnungen muessen umgekehrt den alten Aussteller behalten.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

for (const name of ['COMPANY_NAME', 'COMPANY_OWNER', 'COMPANY_TAX_NUMBER', 'COMPANY_TAX_ID']) process.env[name] = '';
const ReceiptGenerator = require('../receipt-generator');
const { rahmen } = require('../mail-look');

const FIRMA = 'Maios Shop Michelhans GbR';
const ALT = /Einzelunternehm|Inhaber:/;
const lies = (datei) => fs.readFileSync(path.join(__dirname, '..', datei), 'utf8');

test('Rechtsseiten und Strukturdaten nennen die GbR', () => {
  for (const seite of ['impressum', 'agb', 'datenschutz', 'cookies', 'widerruf']) {
    assert.ok(lies(`infos/${seite}.html`).includes(FIRMA), `infos/${seite}.html nennt die GbR nicht`);
  }
  assert.ok(lies('index.html').includes(`"legalName": "${FIRMA}"`));
  for (const seite of ['impressum', 'agb', 'datenschutz', 'cookies']) {
    assert.ok(lies(`infos/${seite}.html`).includes('Nevio Michelhans'), `infos/${seite}.html nennt nicht beide Gesellschafter`);
  }
});

test('Keine Infoseite nennt noch das Einzelunternehmen', () => {
  for (const datei of fs.readdirSync(path.join(__dirname, '..', 'infos')).filter((d) => d.endsWith('.html'))) {
    assert.doesNotMatch(lies(`infos/${datei}`), ALT, datei);
  }
});

test('GEGENPROBE: die alten Angaben waeren aufgefallen', () => {
  assert.match('<strong>Maios</strong> (Einzelunternehmen)<br>', ALT);
  assert.match('uns, Maios (Inhaber: Noah Michelhans)', ALT);
});

test('Jede Mail traegt die GbR im Fuss', () => {
  const html = rahmen({ title: 'x', bodyHtml: 'y' });
  assert.ok(html.includes(FIRMA) && html.includes('Nevio Michelhans'));
});

test('Beleg: neue Rechnung von der GbR, alte vom Einzelunternehmen', () => {
  process.env.COMPANY_TAX_NUMBER = '11/222/33333';
  const generator = new ReceiptGenerator();
  const neu = generator.aussteller({ created_at: '2026-12-23T00:00:00+01:00' });
  assert.deepEqual([neu.name, neu.ownerLabel, neu.owner, neu.taxNumber],
    [FIRMA, 'Gesellschafter', 'Noah Michelhans, Nevio Michelhans', '11/222/33333']);
  const alt = generator.aussteller({ created_at: '2026-12-22T23:59:59+01:00' });
  assert.deepEqual([alt.name, alt.ownerLabel, alt.owner, alt.taxNumber], ['Maios', 'Inhaber', 'Noah Michelhans', '']);
});

test('Rechtsseiten: keine eingestellte EU-Plattform, keine abgeloesten Gesetze', () => {
  const VERALTET = /ec\.europa\.eu\/consumers\/odr|\bTMG\b|\bRStV\b/;
  assert.match('Angaben gemäß § 5 TMG', VERALTET, 'Gegenprobe wertlos.');
  for (const datei of fs.readdirSync(path.join(__dirname, '..', 'infos')).filter((d) => d.endsWith('.html'))) {
    assert.doesNotMatch(lies(`infos/${datei}`), VERALTET, datei);
  }
});
