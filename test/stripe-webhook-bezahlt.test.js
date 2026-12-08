/**
 * Stripe-Webhook: Nur eine bezahlte Sitzung wird zur Bestellung.
 *
 * Absicherung gegen gefaelschte Ereignisse. Bei checkout.session.completed
 * laedt der Handler die Sitzung bei Stripe nach. Bis zum 08.12.2026 pruefte er
 * ihren Zahlungsstatus nicht: Jede abgeschlossene Sitzung bekam Rechnung (samt
 * Mail) und CJ-Bestellung, auch eine unbezahlte. Ausserdem kam die Zahlungs-ID,
 * an der die CJ-Bestellnummer haengt, aus dem Ereignis statt aus der
 * nachgeladenen Sitzung. Mit einer anderen ID erkennt CJ kein Duplikat.
 *
 * Geprueft wird der ECHTE Handler: Er wird aus server.js ausgeschnitten und mit
 * Attrappen fuer Stripe, CJ und Datenbank ausgefuehrt. Stripe wird nie
 * aufgerufen, der Server nicht gestartet.
 */

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const QUELLE = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
const KUNDIN = { email: 'kundin@example.org', name: 'Erika Mustermann' };

/** Ein Ereignis, wie es am Webhook ankommt. Was darin steht, kann jeder behaupten. */
const ereignis = (type, object) => ({ type, data: { object } });

/** Abgeschlossene Sitzung im Ereignis: behauptet "bezahlt", Zahlungs-ID frei waehlbar. */
const behauptet = (zahlungsId) => ereignis('checkout.session.completed', {
  id: 'cs_test_1', payment_status: 'paid', payment_intent: zahlungsId, created: 1765000000,
});

/** Die Sitzung, wie Stripe sie beim Nachladen liefert. */
function sitzungBeiStripe(zahlstatus) {
  return {
    id: 'cs_test_1',
    payment_status: zahlstatus,
    payment_intent: 'pi_echt',
    created: 1765000000,
    customer: null,
    customer_details: { ...KUNDIN, phone: null, address: { country: 'DE' } },
    amount_subtotal: 2990,
    amount_total: 2990,
    total_details: { amount_shipping: 0, amount_tax: 0 },
    currency: 'eur',
    metadata: {},
    line_items: { data: [{
      description: 'Kabelloses Ladepad', quantity: 1, amount_total: 2990,
      price: { unit_amount: 2990, product: { metadata: { product_id: '52', sku: 'CJ-TEST' } } },
    }] },
  };
}

/**
 * Fuehrt den Handler von POST /stripe-webhook aus `quelle` mit Attrappen aus.
 * Jede Attrappe mit Wirkung nach aussen vermerkt sich in `namen`.
 */
async function rufeWebhook(quelle, ev, sitzung) {
  const start = quelle.indexOf('async (req, res) => {', quelle.indexOf("app.post('/stripe-webhook'"));
  const ende = quelle.indexOf('\n});', start);
  assert.ok(start > 0 && ende > start, 'Webhook-Handler in server.js nicht gefunden');

  const aufrufe = [];
  const zeilen = [];
  const merke = (name, antwort) => (...args) => { aufrufe.push({ name, args }); return antwort; };
  const schreibe = (...a) => { zeilen.push(a.join(' ')); };
  const abhaengig = {
    stripe: {
      webhooks: { constructEvent: () => ev },
      checkout: { sessions: { retrieve: merke('sessions.retrieve', sitzung) } },
      customers: { create: merke('customers.create', { id: 'cus_1' }), retrieve: merke('customers.retrieve', { id: 'cus_1' }) },
      invoices: {
        create: merke('invoices.create', { id: 'in_1' }),
        finalizeInvoice: merke('invoices.finalizeInvoice', { id: 'in_1', number: 'TEST-1' }),
        pay: merke('invoices.pay', {}),
        sendInvoice: merke('invoices.sendInvoice', {}),
        voidInvoice: merke('invoices.voidInvoice', {}),
      },
      invoiceItems: { create: merke('invoiceItems.create', {}) },
    },
    generateOrderId: () => 'ORD-TEST',
    nextReceiptNumber: merke('nextReceiptNumber', 'RE-000001'),
    lieferadresseAusSession: () => ({ country: 'DE' }),
    lieferNameAusSession: () => KUNDIN.name,
    sendOpsAlert: merke('sendOpsAlert'),
    require: () => ({
      calculateCJCost: () => 5,
      calculatePaymentSplit: (total, cjCost) => ({ total, cjCost, yourProfit: total - cjCost, profitPercentage: 83 }),
    }),
    cjAPI: {},
    lagerNachProdukt: () => () => 'DE',
    warenwertTeil: () => 29.9,
    cjBestellung: {
      EU_LAGER: new Set(['DE']),
      nachLager: (positionen) => [{ lager: 'DE', positionen }],
      walletGuthaben: () => 0,
      bereiteVor: merke('cj.bereiteVor', { nutzlast: {}, payType: 1, versand: { logisticName: 'DPD' }, kosten: 5 }),
      bestelle: merke('cj.bestelle', { cjBestellnummer: 'CJ-TEST' }),
      istBezahlt: () => false,
    },
    dbOperations: { addTracking: merke('db.addTracking') },
    console: { log: schreibe, warn: schreibe, error: schreibe },
  };
  const handler = new Function(...Object.keys(abhaengig), `return (${quelle.slice(start, ende + 2)});`)(...Object.values(abhaengig));

  const antwort = { code: null, status(c) { this.code = c; return this; }, end() { return this; }, send() { return this; } };
  await handler({ headers: { 'stripe-signature': 't=1,v1=attrappe' }, body: '{}' }, antwort);
  const namen = aufrufe.map((a) => a.name);
  return {
    code: antwort.code,
    namen,
    zahlungsIdFuerCj: aufrufe.find((a) => a.name === 'cj.bereiteVor')?.args[1].zahlungsId,
    log: zeilen.join('\n'),
    bericht: `Aufrufe: ${namen.join(', ') || 'keine'}\n${zeilen.join('\n')}`,
  };
}

test('bezahlte Sitzung: Rechnung und CJ-Bestellung wie bisher', async () => {
  const r = await rufeWebhook(QUELLE, behauptet('pi_echt'), sitzungBeiStripe('paid'));
  assert.equal(r.code, 200, r.bericht);
  // Ohne diese Probe koennte "nichts angelegt" unten auch daher kommen, dass
  // die Attrappen nicht reichen und der Handler vorher stolpert.
  for (const n of ['nextReceiptNumber', 'invoices.create', 'invoices.pay', 'cj.bestelle']) {
    assert.ok(r.namen.includes(n), `${n} fehlt. ${r.bericht}`);
  }
});

for (const zahlstatus of ['unpaid', 'no_payment_required']) {
  test(`Sitzung "${zahlstatus}": nichts angelegt, auch wenn das Ereignis "paid" behauptet`, async () => {
    const r = await rufeWebhook(QUELLE, behauptet('pi_echt'), sitzungBeiStripe(zahlstatus));
    assert.deepEqual(r.namen, ['sessions.retrieve'],
      `Ausser dem Nachladen darf nichts passieren: keine Rechnungsnummer, Rechnung, Mail oder CJ-Bestellung. ${r.bericht}`);
    assert.equal(r.code, 200, `Mit 200 antworten, sonst wiederholt Stripe das Ereignis. ${r.bericht}`);
    assert.match(r.log, /nicht bezahlt/, 'Die Ablehnung muss im Protokoll stehen.');
    assert.ok(!r.log.includes(KUNDIN.email) && !r.log.includes(KUNDIN.name), 'Keine Kundendaten im Protokoll.');
  });
}

test('die CJ-Bestellnummer haengt an der Zahlungs-ID von Stripe, nicht an der aus dem Ereignis', async () => {
  // CJ weist eine schon benutzte Bestellnummer ab (bestellnummerFuer in
  // cj-bestellung.js). Mit einer frei gewaehlten ID im Ereignis bekaeme EINE
  // bezahlte Sitzung bei jedem Ereignis eine neue Nummer.
  const r = await rufeWebhook(QUELLE, behauptet('pi_ausgedacht'), sitzungBeiStripe('paid'));
  assert.equal(r.zahlungsIdFuerCj, 'pi_echt', r.bericht);
});

test('payment_intent.succeeded legt nichts an', async () => {
  // Darum braucht dieser Zweig (noch) keine Pruefung. Wer hier Rechnung oder
  // Bestellung anlegt, laedt den PaymentIntent zuerst bei Stripe nach und
  // prueft status === 'succeeded'; dann diesen Test anpassen.
  const r = await rufeWebhook(QUELLE,
    ereignis('payment_intent.succeeded', { id: 'pi_ausgedacht', status: 'requires_payment_method' }), null);
  assert.equal(r.code, 200, r.bericht);
  assert.deepEqual(r.namen, [], r.bericht);
});

/** Der Stand vor dem 08.12.2026: ohne Statuspruefung, Zahlungs-ID aus dem Ereignis. */
function alteFassung() {
  const ohnePruefung = QUELLE.replace(
    /\n[ \t]*if \(fullSession\.payment_status !== 'paid'\) \{[\s\S]*?return res\.status\(200\)\.end\(\);\s*\}/, '');
  assert.notEqual(ohnePruefung, QUELLE, 'Gegenprobe wertlos: die Statuspruefung steht nicht mehr so in server.js');
  const alt = ohnePruefung.replace(/fullSession\.payment_intent/g, 'session.payment_intent');
  assert.notEqual(alt, ohnePruefung, 'Gegenprobe wertlos: die Zahlungs-ID kommt nicht mehr aus fullSession');
  return alt;
}

test('GEGENPROBE: die alte Fassung haette die unbezahlte Sitzung bestellt', async () => {
  const r = await rufeWebhook(alteFassung(), behauptet('pi_echt'), sitzungBeiStripe('unpaid'));
  for (const n of ['nextReceiptNumber', 'invoices.create', 'cj.bestelle']) {
    assert.ok(r.namen.includes(n), `Gegenprobe wertlos: ${n} haette passieren muessen. ${r.bericht}`);
  }
});

test('GEGENPROBE: die alte Fassung haette die Zahlungs-ID aus dem Ereignis genommen', async () => {
  const r = await rufeWebhook(alteFassung(), behauptet('pi_ausgedacht'), sitzungBeiStripe('paid'));
  assert.equal(r.zahlungsIdFuerCj, 'pi_ausgedacht', `Gegenprobe wertlos. ${r.bericht}`);
});
