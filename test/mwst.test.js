/**
 * Mehrwertsteuer: Die GbR weist seit dem 23.12.2026 19 % aus.
 *
 * Preise sind Bruttopreise. Wer 19 % vom Brutto rechnet statt 19/119, weist zu
 * viel Steuer aus und schuldet sie dann auch. Bleibt irgendwo ein alter Hinweis
 * auf § 19 UStG stehen, widerspricht der Shop seiner eigenen Rechnung.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { enthalteneMwst, stripeSteuersatz } = require('../mwst');
const ReceiptGenerator = require('../receipt-generator');
const { rahmen } = require('../mail-look');

const WURZEL = path.join(__dirname, '..');
const ALT = /§\s*19\b|Kleinunternehm|keine (MwSt|Mehrwertsteuer|Umsatzsteuer)/i;
const lies = (datei) => fs.readFileSync(path.join(WURZEL, datei), 'utf8');
const html = (ordner) => fs.readdirSync(path.join(WURZEL, ordner)).filter((d) => d.endsWith('.html')).map((d) => path.join(ordner, d));
const KUNDENSEITEN = [...['index', 'cart', 'gutscheine', 'wishlist', 'success', 'tracking', '404'].map((n) => `${n}.html`), ...html('infos'), ...html('produkte')];

test('Die Steuer wird aus dem Bruttopreis herausgerechnet', () => {
  assert.equal(enthalteneMwst(119), 19);
  assert.equal(enthalteneMwst(29.9), 4.77);
  assert.equal(enthalteneMwst(0), 0);
  assert.notEqual(119 * 0.19, enthalteneMwst(119), 'Gegenprobe: 19 % vom Brutto waeren zu viel.');
});

test('Keine Kundenseite und kein Kundenskript nennt noch § 19', () => {
  assert.ok(KUNDENSEITEN.length > 60, 'Zu wenige Seiten gefunden, die Pruefung waere wertlos.');
  for (const datei of [...KUNDENSEITEN, 'cart.js', 'home.js', 'app.js', 'suche.js', 'stoebern.js', 'verkauf.js', 'mail-look.js', 'resend-service.js']) {
    assert.doesNotMatch(lies(datei), ALT, datei);
  }
  assert.doesNotMatch(rahmen({ title: 'x', bodyHtml: 'y' }), ALT);
});

test('GEGENPROBE: die alten Hinweise waeren aufgefallen', () => {
  for (const alt of ['Endpreis, keine MwSt. (§ 19 UStG)', 'Kleinunternehmer gemäß § 19 UStG', 'weist deshalb keine Mehrwertsteuer aus']) assert.match(alt, ALT);
});

test('Jede Produktseite und der Warenkorb sagen am Preis, dass die MwSt. enthalten ist (§ 6 PAngV)', () => {
  for (const datei of html('produkte')) assert.match(lies(datei), /class="pp-price-hint">Endpreis inkl\. MwSt\./, datei);
  assert.match(lies('cart.js'), /Endpreis inkl\. MwSt\./);
});

test('Beleg: neue Rechnung mit Steuerbetrag, alte mit § 19', () => {
  const generator = new ReceiptGenerator();
  const daten = (created_at) => ({ order_id: 'O', receipt_number: 'R', customer_name: 'K', customer_email: 'k@example.org', created_at, subtotal: 119, shipping_cost: 0, total_amount: 119, items: [] });
  const neu = generator.generateHTMLReceipt(daten('2026-12-24T12:00:00+01:00')).replace(/\u00a0/g, ' ');
  assert.ok(neu.includes('Enthält 19 % MwSt.: 19,00 € (netto 100,00 €)'), neu);
  assert.doesNotMatch(neu, ALT);
  const alt = generator.generateHTMLReceipt(daten('2026-12-01T12:00:00+01:00'));
  assert.ok(alt.includes('Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.'));
  assert.doesNotMatch(alt, /MwSt/);
});

test('Stripe: vorhandener Steuersatz wird wiederverwendet, ein fremder nicht', async () => {
  let angelegt = 0;
  const stripe = (data) => ({ taxRates: { list: async () => ({ data }), create: async () => { angelegt++; return { id: 'neu' }; } } });
  assert.equal(await stripeSteuersatz(stripe([{ id: 'da', country: 'DE', percentage: 19 }])), 'da');
  assert.equal(angelegt, 0);
  assert.equal(await stripeSteuersatz(stripe([{ id: 'fr', country: 'FR', percentage: 20 }])), 'neu');
  assert.equal(angelegt, 1);
});
