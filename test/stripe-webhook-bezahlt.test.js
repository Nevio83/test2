/**
 * Stripe-Webhook: Nur eine bezahlte Sitzung wird zur Bestellung, und jede nur
 * einmal.
 *
 * Absicherung gegen gefaelschte Ereignisse. Bei checkout.session.completed
 * laedt der Handler die Sitzung bei Stripe nach. Bis zum 08.12.2026 pruefte er
 * ihren Zahlungsstatus nicht: Jede abgeschlossene Sitzung bekam Rechnung (samt
 * Mail) und CJ-Bestellung, auch eine unbezahlte. Ausserdem kam die Zahlungs-ID,
 * an der die CJ-Bestellnummer haengt, aus dem Ereignis statt aus der
 * nachgeladenen Sitzung. Mit einer anderen ID erkennt CJ kein Duplikat.
 *
 * Seit dem 10.12.2026 wird jede Zahlung nur einmal verarbeitet. Stripe stellt
 * dasselbe Ereignis mitunter mehrfach zu. Dann entstanden eine zweite
 * Beleg-Rechnung mit neuer Rechnungsnummer und die Mail "bitte von Hand
 * bestellen", weil CJ die Bestellnummer als Duplikat ablehnt. Die Marke
 * "verarbeitet" (Metadaten `maios_beleg` an der Zahlung) setzt erst das Ende
 * des Laufs.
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

/** Die Zahlung (PaymentIntent) bei Stripe; in `metadata` steht die Marke "verarbeitet". */
const zahlungBeiStripe = (metadata = {}) => ({ id: 'pi_echt', metadata });

/**
 * Fuehrt den Handler von POST /stripe-webhook aus `quelle` mit Attrappen aus.
 * Jede Attrappe mit Wirkung nach aussen vermerkt sich in `namen`.
 */
async function rufeWebhook(quelle, ev, sitzung, zahlung = zahlungBeiStripe()) {
  const start = quelle.indexOf('async (req, res) => {', quelle.indexOf("app.post('/stripe-webhook'"));
  const ende = quelle.indexOf('\n});', start);
  assert.ok(start > 0 && ende > start, 'Webhook-Handler in server.js nicht gefunden');

  const aufrufe = [];
  const zeilen = [];
  const merke = (name, antwort) => (...args) => {
    aufrufe.push({ name, args });
    return typeof antwort === 'function' ? antwort(...args) : antwort;
  };
  const schreibe = (...a) => { zeilen.push(a.join(' ')); };
  const abhaengig = {
    stripe: {
      webhooks: { constructEvent: () => ev },
      checkout: { sessions: { retrieve: merke('sessions.retrieve', sitzung) } },
      // Nur unter ihrer echten ID findet man die Zahlung samt Marke.
      paymentIntents: {
        retrieve: merke('paymentIntents.retrieve', (id) => (id === zahlung.id ? zahlung : { id, metadata: {} })),
        update: merke('paymentIntents.update', {}),
      },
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
    marke: aufrufe.find((a) => a.name === 'paymentIntents.update')?.args,
    log: zeilen.join('\n'),
    bericht: `Aufrufe: ${namen.join(', ') || 'keine'}\n${zeilen.join('\n')}`,
  };
}

test('bezahlte Sitzung: Rechnung und CJ-Bestellung wie bisher, danach die Marke', async () => {
  const r = await rufeWebhook(QUELLE, behauptet('pi_echt'), sitzungBeiStripe('paid'));
  assert.equal(r.code, 200, r.bericht);
  // Ohne diese Probe koennte "nichts angelegt" unten auch daher kommen, dass
  // die Attrappen nicht reichen und der Handler vorher stolpert.
  for (const n of ['nextReceiptNumber', 'invoices.create', 'invoices.pay', 'cj.bestelle']) {
    assert.ok(r.namen.includes(n), `${n} fehlt. ${r.bericht}`);
  }
  // Die Marke kommt ganz zum Schluss: Bricht der Lauf vorher ab, holt die
  // naechste Zustellung alles nach.
  assert.equal(r.namen[r.namen.length - 1], 'paymentIntents.update', `Die Marke muss der letzte Schritt sein. ${r.bericht}`);
  assert.deepEqual(r.marke, ['pi_echt', { metadata: { maios_beleg: 'RE-000001' } }], r.bericht);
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

test('schon verarbeitete Zahlung: nichts doppelt, auch bei frei gewaehlter ID im Ereignis', async () => {
  const r = await rufeWebhook(QUELLE, behauptet('pi_ausgedacht'), sitzungBeiStripe('paid'),
    zahlungBeiStripe({ maios_beleg: 'RE-000001' }));
  assert.deepEqual(r.namen, ['sessions.retrieve', 'paymentIntents.retrieve'],
    `Nach dem Nachschlagen der Zahlung darf nichts mehr passieren: keine Rechnungsnummer, Rechnung, Mail oder CJ-Bestellung. ${r.bericht}`);
  assert.equal(r.code, 200, `Mit 200 antworten, sonst stellt Stripe weiter zu. ${r.bericht}`);
  assert.match(r.log, /schon verarbeitet/, 'Das Ueberspringen muss im Protokoll stehen.');
});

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

const BEZAHLT = "fullSession.payment_status !== 'paid'";
const SCHON_VERARBEITET = 'zahlung?.metadata?.maios_beleg';

/** Nimmt eine der beiden Pruefungen (`if (…) { … return res.status(200).end(); }`) heraus. */
function ohnePruefung(quelle, bedingung) {
  const anfang = quelle.indexOf(`if (${bedingung}) {`);
  const ende = quelle.indexOf('}', quelle.indexOf('return res.status(200).end();', anfang)) + 1;
  assert.ok(anfang > 0 && ende > anfang, `Gegenprobe wertlos: "if (${bedingung})" steht nicht mehr so in server.js`);
  return quelle.slice(0, anfang) + quelle.slice(ende);
}

/** Der Stand vor dem 08.12.2026: keine der beiden Pruefungen, Zahlungs-ID aus dem Ereignis. */
function vorDemAchtenDezember() {
  const ohne = ohnePruefung(ohnePruefung(QUELLE, BEZAHLT), SCHON_VERARBEITET);
  const alt = ohne.replace(/fullSession\.payment_intent/g, 'session.payment_intent');
  assert.notEqual(alt, ohne, 'Gegenprobe wertlos: die Zahlungs-ID kommt nicht mehr aus fullSession');
  return alt;
}

test('GEGENPROBE: die alte Fassung haette die unbezahlte Sitzung bestellt', async () => {
  const r = await rufeWebhook(vorDemAchtenDezember(), behauptet('pi_echt'), sitzungBeiStripe('unpaid'));
  for (const n of ['nextReceiptNumber', 'invoices.create', 'cj.bestelle']) {
    assert.ok(r.namen.includes(n), `Gegenprobe wertlos: ${n} haette passieren muessen. ${r.bericht}`);
  }
});

test('GEGENPROBE: die alte Fassung haette die Zahlungs-ID aus dem Ereignis genommen', async () => {
  const r = await rufeWebhook(vorDemAchtenDezember(), behauptet('pi_ausgedacht'), sitzungBeiStripe('paid'));
  assert.equal(r.zahlungsIdFuerCj, 'pi_ausgedacht', `Gegenprobe wertlos. ${r.bericht}`);
});

test('GEGENPROBE: ohne die Marken-Pruefung haette eine zweite Zustellung alles doppelt angelegt', async () => {
  const r = await rufeWebhook(ohnePruefung(QUELLE, SCHON_VERARBEITET), behauptet('pi_echt'), sitzungBeiStripe('paid'),
    zahlungBeiStripe({ maios_beleg: 'RE-000001' }));
  for (const n of ['nextReceiptNumber', 'invoices.create', 'cj.bestelle']) {
    assert.ok(r.namen.includes(n), `Gegenprobe wertlos: ${n} haette passieren muessen. ${r.bericht}`);
  }
});
