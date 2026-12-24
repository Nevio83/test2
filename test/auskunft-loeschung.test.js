/**
 * Auskunft, Löschung und Datenschutzerklärung kennen jede Stelle, an der
 * jemand seine E-Mail-Adresse hinterlässt.
 *
 * Kommt ein Formular dazu und eine der drei Stellen zieht nicht nach, liest
 * jemand „Erledigt“, und seine Adresse bleibt trotzdem gespeichert. Zu sehen
 * wäre das nirgends.
 */

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const lies = (datei) => fs.readFileSync(path.join(__dirname, '..', datei), 'utf8');
const { dbOperations } = require('../database');

// Der Nachweis, dass eine Anfrage bearbeitet wurde, bleibt absichtlich stehen.
const NACHWEIS = ['privacy_requests'];

/** Tabellen des Schemas mit einer Spalte für die E-Mail-Adresse. */
const tabellenMitMail = (schema) =>
  [...schema.matchAll(/CREATE TABLE IF NOT EXISTS (\w+) \(([\s\S]*?)\n {2}\)/g)]
    .filter(([, , spalten]) => /^\s*(?:customer_)?email TEXT/m.test(spalten))
    .map(([, name]) => name);

const fehlende = (tabellen, funktion) =>
  tabellen.filter((t) => !NACHWEIS.includes(t) && !new RegExp(`(?:FROM|UPDATE) ${t}\\b`).test(funktion));

const TABELLEN = tabellenMitMail(lies('database.js'));
const AUSKUNFT = dbOperations.gatherPersonalData.toString();
const LOESCHUNG = dbOperations.eraseOrAnonymizePersonalData.toString();

test('Auskunft und Löschung erfassen jede Tabelle mit E-Mail-Adresse', () => {
  assert.ok(TABELLEN.length >= 6, `Nur ${TABELLEN.length} Tabellen gefunden, das Muster passt nicht mehr zum Schema.`);
  assert.deepStrictEqual(fehlende(TABELLEN, AUSKUNFT), [], 'fehlt in der Auskunft');
  assert.deepStrictEqual(fehlende(TABELLEN, LOESCHUNG), [], 'fehlt in der Löschung');
});

test('Gegenprobe: eine vergessene Tabelle fällt auf', () => {
  const alt = LOESCHUNG.replace(/.*stock_notifications.*\n/, '');
  assert.deepStrictEqual(fehlende(TABELLEN, alt), ['stock_notifications']);
});

// Öffentliche Adressen, die eine E-Mail-Adresse annehmen, und wie die
// Datenschutzerklärung sie nennt. Eine neue Adresse gehört hier UND dort hinein.
const FORMULARE = {
  '/api/contact': 'Kontakt, Widerruf und Retoure',
  '/api/widerruf': 'Beim Widerruf halten wir fest',
  '/api/return-request': 'Eine Retoure speichern wir',
  '/api/newsletter/subscribe': 'Wenn Sie unseren Newsletter abonnieren',
  '/api/stock-notify': 'bei einem ausverkauften Produkt Ihre E-Mail-Adresse',
  '/api/cart/remind-optin': 'Erinnerung an den Warenkorb',
  '/api/cart/remind-optout': 'Sie können das Häkchen wieder entfernen',
  '/api/privacy/request': 'Auskunft und Löschung',
};

// Die Sendungsverfolgung vergleicht die Adresse nur mit der Bestellung und speichert nichts.
// Die Kasse gibt sie an Stripe weiter (Abschnitt 9 der Datenschutzerklärung).
const OHNE_FORMULAR = ['/api/order-status', '/api/create-checkout-session'];

/** Alle öffentlichen POST-Adressen, deren Handler eine E-Mail-Adresse aus der Anfrage liest. */
const mitMail = (server) => server.split(/\n(?=app\.\w+\()/)
  .filter((block) => /^app\.post\('\/api\/(?!cj\/|receipt\/)/.test(block) && /req\.body/.test(block) && /\bemail\b/i.test(block))
  .map((block) => /^app\.post\('([^']+)'/.exec(block)[1])
  .filter((adresse) => !OHNE_FORMULAR.includes(adresse));

test('die Datenschutzerklärung nennt jedes Formular, das eine E-Mail-Adresse annimmt', () => {
  const adressen = mitMail(lies('server.js'));
  assert.deepStrictEqual([...adressen].sort(), Object.keys(FORMULARE).sort());
  const text = lies('infos/datenschutz.html').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
  for (const [adresse, wortlaut] of Object.entries(FORMULARE)) {
    assert.ok(text.includes(wortlaut), `${adresse}: „${wortlaut}“ steht nicht in der Datenschutzerklärung`);
  }
});
