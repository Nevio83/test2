/**
 * Stripe-Webhook: Nur eine bezahlte Sitzung wird zur Bestellung, jede nur
 * einmal, und sie steht danach in der Datenbank.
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
 * Seit dem 14.12.2026 speichert der Webhook die Bestellung selbst. Vorher tat
 * das nur /api/receipt/create, und die ruft keine Seite auf: Echte Kaeufe
 * fehlten in der Bestelluebersicht, und der Sendungseintrag der CJ-Bestellung
 * lief ins Leere, weil er auf eine gespeicherte Bestellung verweist.
 *
 * Seit dem 24.12.2026 schickt der Webhook auch die Bestellbestaetigung an die
 * Kundin und "Neue Bestellung" an den Betrieb.
 *
 * Geprueft wird der ECHTE Handler: Er wird aus server.js ausgeschnitten und mit
 * Attrappen fuer Stripe und CJ ausgefuehrt. Die Speicherfunktionen sind die
 * echten aus database.js, die Mails die echten aus resend-service.js, nur die
 * Verbindung ist jeweils ersetzt. Stripe, Postgres und Resend werden nie
 * aufgerufen, der Server nicht gestartet.
 */

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

// Jede Testdatei laeuft in einem eigenen Prozess; hier darf nie eine echte
// Verbindung entstehen, auch wenn der Rechner eine DATABASE_URL gesetzt hat.
delete process.env.DATABASE_URL;
process.env.RESEND_API_KEY = '';
const { db, dbOperations } = require('../database');
const { enthalteneMwst, stripeSteuersatz } = require('../mwst');
const maildienst = require('../resend-service');
const { betrag, artikelName } = require('../mail-look');
const { RECHTSTEXTE } = require('../rechtstexte');

const QUELLE = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
const KUNDIN = { email: 'kundin@example.org', name: 'Erika Mustermann' };
const ADRESSE = { line1: 'Musterweg 1', line2: null, postal_code: '10115', city: 'Berlin', state: '', country: 'DE' };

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
 * Ersetzt die Verbindung in database.js und sammelt die geschriebenen Zeilen je
 * Tabelle. Lehnt ab, was auch Postgres ablehnt: ungleich viele Spalten und
 * Werte, Positionen oder Sendungen zu einer Bestellung, die es nicht gibt.
 *
 * `gespeichert`: Bestellung, die ein frueherer Lauf schon abgelegt hat.
 * `ausfall`: welche Abfragen scheitern. `sqlVorher`: baut fuer die Gegenprobe
 * den alten Befehl nach.
 */
function datenbankAttrappe({ gespeichert = null, ausfall = null, sqlVorher = (sql) => sql } = {}) {
  const tabellen = { orders: [], order_items: [], order_tracking: [] };
  db.query = async (roh, werte) => {
    if (ausfall && ausfall.test(roh)) throw new Error('Datenbank nicht erreichbar');
    const sql = sqlVorher(roh);
    const einfuegen = /INSERT INTO (\w+)\s*\(([^)]+)\)\s*VALUES\s*\(([^)]+)\)/.exec(sql);
    if (!einfuegen) {
      return { rows: gespeichert && sql.includes('FROM orders WHERE payment_intent_id') ? [gespeichert] : [], rowCount: 0 };
    }
    const [, tabelle] = einfuegen;
    const [spalten, platzhalter] = einfuegen.slice(2).map((liste) => liste.split(',').map((s) => s.trim()));
    if (spalten.length !== platzhalter.length) throw new Error('INSERT: ungleich viele Spalten und Werte');
    const zeile = Object.fromEntries(spalten.map((s, i) => [s, werte[Number(platzhalter[i].slice(1)) - 1]]));
    if (tabelle !== 'orders' && ![gespeichert, ...tabellen.orders].some((b) => b && b.order_id === zeile.order_id)) {
      throw new Error(`insert on table "${tabelle}" violates foreign key constraint`);
    }
    tabellen[tabelle].push(zeile);
    return { rows: [{ id: tabellen[tabelle].length }], rowCount: 1 };
  };
  return tabellen;
}

/**
 * Fuehrt den Handler von POST /stripe-webhook aus `quelle` mit Attrappen aus.
 * Jede Attrappe mit Wirkung nach aussen vermerkt sich in `namen`.
 */
async function rufeWebhook(quelle, ev, sitzung, zahlung = zahlungBeiStripe(), { cjAPI = {}, mailAusfall = () => false, ...datenbank } = {}) {
  const tabellen = datenbankAttrappe(datenbank);
  const post = [];
  maildienst.resend = { emails: { send: async (mail, optionen) => {
    if (mailAusfall(mail)) return { data: null, error: { message: 'Domain nicht bestätigt' } };
    post.push({ mail, optionen });
    return { data: { id: 'mail_1' }, error: null };
  } } };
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
        finalizeInvoice: merke('invoices.finalizeInvoice', { id: 'in_1', number: 'TEST-1', hosted_invoice_url: 'https://invoice.stripe.com/i/test' }),
        pay: merke('invoices.pay', {}),
        sendInvoice: merke('invoices.sendInvoice', {}),
        voidInvoice: merke('invoices.voidInvoice', {}),
      },
      invoiceItems: { create: merke('invoiceItems.create', {}) },
      taxRates: { list: merke('taxRates.list', { data: [] }), create: merke('taxRates.create', { id: 'txr_1' }) },
    },
    enthalteneMwst, stripeSteuersatz, artikelName,
    receiptGenerator: { companyInfo: { taxNumber: '11/222/33333' } },
    generateOrderId: () => 'ORD-TEST',
    nextReceiptNumber: merke('nextReceiptNumber', 'RE-000001'),
    lieferadresseAusSession: () => ADRESSE,
    lieferNameAusSession: () => KUNDIN.name,
    sendOpsAlert: merke('sendOpsAlert'),
    retteBezahlteBestellung: merke('retteBezahlteBestellung', { perMail: true, alsDatei: null }),
    require: () => ({
      calculateCJCost: () => 5,
      calculatePaymentSplit: (total, cjCost) => ({ total, cjCost, yourProfit: total - cjCost, profitPercentage: 83 }),
    }),
    cjAPI,
    emailService: Object.fromEntries(['sendOrderConfirmation', 'sendAdminNotification']
      .map((n) => [n, merke(`mail.${n}`, (...a) => maildienst[n](...a))])),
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
    dbOperations: Object.fromEntries(
      ['getOrderByPaymentIntent', 'createOrder', 'addOrderItems', 'markAbandonedCartConverted', 'addTracking']
        .map((n) => [n, merke(`db.${n}`, dbOperations[n])])),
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
    rechnung: aufrufe.find((a) => a.name === 'invoices.create')?.args[0],
    posten: aufrufe.filter((a) => a.name === 'invoiceItems.create').map((a) => a.args[0]),
    steuersatz: aufrufe.find((a) => a.name === 'taxRates.create')?.args[0],
    gerettet: aufrufe.filter((a) => a.name === 'retteBezahlteBestellung').map((a) => a.args[0]),
    post,
    tabellen,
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

test('Stripe-Rechnung weist 19 % MwSt. aus, im Preis enthalten, mit Steuernummer', async () => {
  const r = await rufeWebhook(QUELLE, behauptet('pi_echt'), sitzungBeiStripe('paid'));
  assert.equal(r.steuersatz.percentage, 19, r.bericht);
  // inclusive: false wuerde die Steuer auf den bezahlten Preis draufschlagen
  assert.equal(r.steuersatz.inclusive, true);
  assert.ok(r.posten.length > 0, r.bericht);
  for (const p of r.posten) assert.deepEqual(p.tax_rates, ['txr_1'], `Position ohne Steuersatz: ${p.description}`);
  assert.match(r.rechnung.footer, /Steuernummer: 11\/222\/33333/);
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

test('die Bestellung steht als bezahlt in der Datenbank, samt Positionen und Sendungseintrag', async () => {
  const r = await rufeWebhook(QUELLE, behauptet('pi_ausgedacht'), sitzungBeiStripe('paid'));
  assert.equal(r.tabellen.orders.length, 1, r.bericht);
  const b = r.tabellen.orders[0];
  // Umsatz und Produkt-Analyse zaehlen nur 'paid' (database.js).
  assert.equal(b.payment_status, 'paid', 'Sonst bleibt der Umsatz im Dashboard bei 0 €.');
  // Ueber die Zahlungs-ID laufen Rueckerstattung, Stripe-Abgleich und die Doppel-Sperre.
  // Sie kommt von Stripe, nicht aus dem Ereignis.
  assert.equal(b.payment_intent_id, 'pi_echt');
  assert.equal(b.customer_email, KUNDIN.email);
  assert.equal(b.total_amount, 29.9);
  assert.deepEqual(JSON.parse(b.shipping_address), ADRESSE);
  // Dieselben Nummern wie auf der Rechnung, die die Kundin bekommt.
  assert.deepEqual([b.order_id, b.receipt_number], [r.rechnung.metadata.order_id, r.rechnung.metadata.receipt_number]);

  const [position] = r.tabellen.order_items;
  assert.deepEqual([position.order_id, position.product_id, position.product_sku, position.quantity, position.total_price],
    [b.order_id, '52', 'CJ-TEST', 1, 29.9], r.bericht);
  // Nur moeglich, wenn die Bestellung VOR der CJ-Bestellung gespeichert ist.
  assert.equal(r.tabellen.order_tracking[0]?.tracking_number, 'CJ-TEST', r.bericht);
  assert.ok(r.namen.includes('db.markAbandonedCartConverted'), 'Wer gekauft hat, darf keine Warenkorb-Erinnerung mehr bekommen.');
  assert.deepEqual(r.gerettet, [], 'Gespeichert ist gespeichert, keine Notfall-Mail.');
});

test('Datenbank-Ausfall: Rechnung und CJ laufen weiter, die ganze Bestellung geht in die Rettung', async () => {
  const r = await rufeWebhook(QUELLE, behauptet('pi_echt'), sitzungBeiStripe('paid'), undefined, { ausfall: /./ });
  assert.equal(r.code, 200, r.bericht);
  for (const n of ['invoices.sendInvoice', 'cj.bestelle', 'paymentIntents.update']) {
    assert.ok(r.namen.includes(n), `${n} fehlt. ${r.bericht}`);
  }
  assert.equal(r.gerettet.length, 1, `Genau eine Notfall-Mail. ${r.bericht}`);
  const { customer, bestellung } = r.gerettet[0];
  assert.equal(customer.email, KUNDIN.email, 'Steht im Betreff der Notfall-Mail.');
  assert.equal(bestellung.payment_intent_id, 'pi_echt');
  assert.deepEqual(JSON.parse(bestellung.shipping_address), ADRESSE);
  assert.deepEqual(bestellung.items.map((i) => [i.product_sku, i.quantity]), [['CJ-TEST', 1]]);
});

test('die Kundin bekommt die Bestellbestaetigung mit allen Angaben und Rechtstexten', async () => {
  const heiligabend = Date.parse('2026-12-24T23:30:00+01:00') / 1000; // seit dem 23.12.2026 mit MwSt.
  const r = await rufeWebhook(QUELLE, behauptet('pi_echt'), { ...sitzungBeiStripe('paid'), created: heiligabend });
  const [{ mail, optionen }] = r.post;
  assert.deepEqual(mail.to, [KUNDIN.email], r.bericht);
  assert.match(mail.subject, /Bestellbestätigung ORD-TEST/);
  const pflicht = [
    'nehmen sie an', // damit kommt der Vertrag zustande, so steht es in den AGB (§ 2)
    'ORD-TEST', 'RE-000001', '24.12.2026', 'Kabelloses Ladepad', betrag(29.9), 'Enthält 19 % MwSt.', 'Versand kostenlos',
    '5–8 Werktage', 'Kabellose Reinigungsbürste mit 7 Aufsätzen', // Lieferzeit und Beschreibung zu Produkt 52 in products.json
    KUNDIN.name, 'Musterweg 1', '10115 Berlin', 'Deutschland',
    '/tracking.html?order=ORD-TEST', '/infos/widerruf.html?order=ORD-TEST',
    RECHTSTEXTE,
  ];
  for (const teil of pflicht) assert.ok(mail.html.includes(teil), `In der Bestellbestaetigung fehlt: ${teil.slice(0, 80)}`);
  assert.equal(mail.replyTo, 'maioscorporation@gmail.com', 'Antworten muessen beim Betrieb ankommen, nicht bei noreply.');
  // Stellt Stripe dieselbe Zahlung noch einmal zu, verschickt Resend sie damit nur einmal.
  assert.equal(optionen.idempotencyKey, 'bestellbestaetigung/ORD-TEST');
  assert.ok(r.namen.indexOf('mail.sendOrderConfirmation') < r.namen.indexOf('invoices.create'), 'Vor Rechnung und CJ, sonst haengt sie an deren Fehlern.');
});

test('der Betrieb bekommt "Neue Bestellung" mit Adresse, SKU und Rechnung', async () => {
  const r = await rufeWebhook(QUELLE, behauptet('pi_echt'), sitzungBeiStripe('paid'));
  assert.equal(r.post.length, 2, r.bericht);
  const { mail } = r.post[1];
  assert.deepEqual(mail.to, ['maioscorporation@gmail.com']);
  assert.equal(mail.replyTo, KUNDIN.email);
  for (const teil of ['ORD-TEST', 'SKU CJ-TEST', 'Musterweg 1', '10115 Berlin', 'https://invoice.stripe.com/i/test', '/a29715347575/orders.html']) {
    assert.ok(mail.html.includes(teil), `In "Neue Bestellung" fehlt: ${teil}`);
  }
  assert.ok(!mail.html.includes('Bitte erledigen'), 'Alles hat geklappt, es ist nichts zu tun.');
  assert.ok(r.namen.indexOf('mail.sendAdminNotification') < r.namen.indexOf('cj.bereiteVor'), 'Haengt CJ, weiss der Betrieb trotzdem von der Bestellung.');
});

// Der Warenkorb haengt die Farbe schon an den Namen, der Webhook liest sie zusaetzlich aus den
// Metadaten. Zusammen stand in Bestaetigung und Rechnung "Munddusche (Pink) (Pink)".
test('die Farbe steht je Artikel genau einmal in Bestaetigung, "Neue Bestellung" und Rechnung', async () => {
  for (const bezeichnung of ['Munddusche (Pink)', 'Munddusche']) {
    const sitzung = sitzungBeiStripe('paid');
    sitzung.line_items.data[0].description = bezeichnung;
    sitzung.line_items.data[0].price.product.metadata.farbe = 'Pink';
    const r = await rufeWebhook(QUELLE, behauptet('pi_echt'), sitzung);
    assert.equal(r.post.length, 2, r.bericht);
    for (const text of [r.posten[0].description, ...r.post.map((p) => p.mail.html)]) {
      assert.equal(text.split('Munddusche (Pink)').length - 1, 1, `"${bezeichnung}": Name mit Farbe fehlt oder steht mehrfach da`);
      assert.ok(!text.includes('(Pink) (Pink)'), `"${bezeichnung}": Farbe doppelt`);
    }
  }
});

test('geht die Bestaetigung nicht raus, laeuft alles weiter und der Betrieb erfaehrt es', async () => {
  const r = await rufeWebhook(QUELLE, behauptet('pi_echt'), sitzungBeiStripe('paid'), undefined, {
    mailAusfall: (mail) => mail.to[0] === KUNDIN.email, cjAPI: null,
  });
  assert.equal(r.code, 200, r.bericht);
  assert.ok(r.namen.includes('invoices.sendInvoice'), r.bericht);
  assert.equal(r.post.length, 1, r.bericht);
  assert.match(r.post[0].mail.html, /Bestellbestätigung an den Kunden ging nicht raus \(Domain nicht bestätigt\)/);
  assert.match(r.post[0].mail.html, /CJ ist nicht verbunden/);
});

test('scheitert nur die Warenkorb-Erinnerung, gibt es keinen Fehlalarm "nicht gespeichert"', async () => {
  const r = await rufeWebhook(QUELLE, behauptet('pi_echt'), sitzungBeiStripe('paid'), undefined, { ausfall: /abandoned_carts/ });
  assert.equal(r.tabellen.orders.length, 1, r.bericht);
  assert.deepEqual(r.gerettet, [], r.bericht);
  assert.ok(r.namen.includes('cj.bestelle'), r.bericht);
});

test('abgebrochener Lauf: die naechste Zustellung macht unter denselben Nummern weiter', async () => {
  const r = await rufeWebhook(QUELLE, behauptet('pi_echt'), sitzungBeiStripe('paid'), undefined,
    { gespeichert: { order_id: 'ORD-ERSTER-LAUF', receipt_number: 'RE-000007' } });
  assert.deepEqual(r.tabellen.orders, [], `Die Bestellung darf nicht doppelt in der Datenbank stehen. ${r.bericht}`);
  assert.ok(!r.namen.includes('nextReceiptNumber'), `Keine zweite Rechnungsnummer fuer denselben Kauf. ${r.bericht}`);
  assert.equal(r.rechnung.metadata.order_id, 'ORD-ERSTER-LAUF');
  assert.equal(r.tabellen.order_tracking[0]?.order_id, 'ORD-ERSTER-LAUF', r.bericht);
  assert.deepEqual(r.marke, ['pi_echt', { metadata: { maios_beleg: 'RE-000007' } }], r.bericht);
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

/** Der Stand vor dem 14.12.2026: Der Webhook speichert nichts. */
function ohneSpeichern() {
  const anfang = QUELLE.indexOf('if (!gespeichert) {');
  const ende = QUELLE.indexOf('// Bestellbestaetigung an den Kunden', anfang);
  assert.ok(anfang > 0 && ende > anfang, 'Gegenprobe wertlos: der Speicherblock steht nicht mehr so in server.js');
  return QUELLE.slice(0, anfang) + QUELLE.slice(ende);
}

test('GEGENPROBE: die alte Fassung bestellte bei CJ, ohne die Bestellung zu speichern', async () => {
  const r = await rufeWebhook(ohneSpeichern(), behauptet('pi_echt'), sitzungBeiStripe('paid'));
  assert.ok(r.namen.includes('cj.bestelle'), `Gegenprobe wertlos. ${r.bericht}`);
  assert.deepEqual(r.tabellen, { orders: [], order_items: [], order_tracking: [] }, r.bericht);
  assert.match(r.log, /nicht in der Datenbank vermerkt/, 'Der Sendungseintrag scheiterte an der fehlenden Bestellung.');
});

test('GEGENPROBE: die Fassung vor dem 24.12.2026 verschickte weder Bestaetigung noch "Neue Bestellung"', async () => {
  const alt = QUELLE
    .replace('const bestaetigung = await emailService.sendOrderConfirmation(orderData, { einmalig: true });', '')
    .replace('await emailService.sendAdminNotification(orderData, { bestaetigung, rechnung, cj: Boolean(cjAPI) });', '');
  const r = await rufeWebhook(alt, behauptet('pi_echt'), sitzungBeiStripe('paid'));
  assert.ok(r.namen.includes('cj.bestelle'), `Gegenprobe wertlos. ${r.bericht}`);
  assert.deepEqual(r.post, [], 'Gegenprobe wertlos: Die Mails kommen inzwischen von woanders.');
});

test('GEGENPROBE: das alte createOrder haette den Zahlstatus verschluckt', async () => {
  const r = await rufeWebhook(QUELLE, behauptet('pi_echt'), sitzungBeiStripe('paid'), undefined, {
    sqlVorher: (sql) => sql.replace(', payment_status', '').replace(',$18', ''),
  });
  assert.equal(r.tabellen.orders.length, 1, `Gegenprobe wertlos. ${r.bericht}`);
  // Ohne Angabe setzt Postgres den Standardwert der Spalte: 'pending'.
  assert.ok(!('payment_status' in r.tabellen.orders[0]), r.bericht);
});
