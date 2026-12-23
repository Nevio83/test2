/**
 * Beleg-Route: Bestellung, Beleg und Mails nur zu einer bezahlten
 * Stripe-Sitzung, mit den Daten aus dieser Sitzung, und jede nur einmal.
 *
 * Der Browser schickt nur die Sitzungs-ID, alles andere kommt aus der bei
 * Stripe nachgeladenen Sitzung.
 *
 * Geprueft wird der ECHTE Handler: Er wird aus server.js ausgeschnitten und mit
 * Attrappen fuer Stripe, Datenbank, Beleg und Mail ausgefuehrt. Stripe wird nie
 * aufgerufen, der Server nicht gestartet, keine Mail verschickt.
 */

// Vor dem Laden von resend-service.js: kein echter Mail-Zugang im Test, auch
// wenn eine .env daneben liegt (dotenv ueberschreibt gesetzte Werte nicht).
process.env.RESEND_API_KEY = '';

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const Module = require('module');

const WURZEL = path.join(__dirname, '..');
const QUELLE = fs.readFileSync(path.join(WURZEL, 'server.js'), 'utf8');
const CLIENT = fs.readFileSync(path.join(WURZEL, 'checkout-receipt.js'), 'utf8');

const SITZUNG = 'cs_test_a1B2c3D4e5F6g7H8i9J0';
const KUNDIN = { email: 'kundin@example.org', name: 'Erika Mustermann' };

/** Was jeder schicken kann: die alte Form der Anfrage, Adresse und Preis frei gewaehlt. */
const GEFAELSCHT = {
  cart: [{ id: 52, name: 'Kabelloses Ladepad', price: 0.01, quantity: 1 }],
  customer: { email: 'fremd@example.org', name: 'Fremd' },
  payment: { method: 'card', status: 'paid' },
  shipping: { cost: 0, address: { country: 'DE' } },
};

/** Die Sitzung, wie Stripe sie liefert: 29,90 € mit 10 % Gutschein. */
function sitzungBeiStripe(zahlstatus = 'paid') {
  return {
    id: SITZUNG,
    payment_status: zahlstatus,
    payment_intent: 'pi_echt',
    created: 1765000000,
    customer_details: { ...KUNDIN, phone: null, address: { line1: 'Musterweg 1', postal_code: '10115', city: 'Berlin', country: 'DE' } },
    amount_subtotal: 2990,
    amount_total: 2691,
    total_details: { amount_shipping: 0, amount_tax: 0, amount_discount: 299 },
    currency: 'eur',
    metadata: {},
    line_items: { data: [{
      description: 'Kabelloses Ladepad', quantity: 1, amount_subtotal: 2990, amount_total: 2691,
      price: { unit_amount: 2990, product: { metadata: { product_id: '52', sku: 'CJ-TEST', farbe: 'Schwarz' } } },
    }] },
  };
}

/**
 * Baut den Handler von POST /api/receipt/create aus `quelle` mit Attrappen.
 * Jede Attrappe mit Wirkung nach aussen vermerkt sich in `aufrufe`.
 */
function baueHandler(quelle, { sitzung = sitzungBeiStripe(), stripeFehler = null, bekannt = [], dbWeg = false, sperre = new Set() } = {}) {
  const start = quelle.indexOf('async (req, res) => {', quelle.indexOf("app.post('/api/receipt/create'"));
  const ende = quelle.indexOf('\n});', start);
  assert.ok(start > 0 && ende > start, 'Handler von /api/receipt/create in server.js nicht gefunden');

  const aufrufe = [];
  const zeilen = [];
  const merke = (name, antwort) => (...args) => {
    aufrufe.push({ name, args });
    return typeof antwort === 'function' ? antwort(...args) : antwort;
  };
  const schreibe = (...a) => { zeilen.push(a.join(' ')); };
  const datenbank = (wert) => () => {
    if (dbWeg) throw new Error('Verbindung zur Datenbank abgelehnt');
    return typeof wert === 'function' ? wert() : wert;
  };
  const abhaengig = {
    stripe: { checkout: { sessions: { retrieve: merke('stripe.sitzung', (id) => {
      if (stripeFehler) throw stripeFehler;
      if (id !== sitzung.id) throw Object.assign(new Error('No such checkout.session'), { statusCode: 404 });
      return sitzung;
    }),
    // Wie Stripe: höchstens `limit` Positionen je Abruf, ohne Angabe 10.
    listLineItems: merke('stripe.positionen', (id, { limit = 10 } = {}) => {
      const alle = sitzung.line_items.data;
      return { data: alle.slice(0, limit), has_more: alle.length > limit };
    }) } } },
    belegeInArbeit: sperre,
    dbOperations: {
      getPaymentIntentIdsSince: merke('db.bekannt', datenbank(() => new Set(bekannt))),
      createOrder: merke('db.bestellung', datenbank({ id: 1 })),
      addOrderItems: merke('db.positionen'),
      markAbandonedCartConverted: merke('db.abbrecher'),
      saveReceipt: merke('db.beleg'),
      updateEmailStatus: merke('db.mailstatus'),
    },
    enthalteneMwst: require('../mwst').enthalteneMwst,
    generateOrderId: () => 'ORD-TEST',
    nextReceiptNumber: merke('rechnungsnummer', 'RE-000001'),
    uuidv4: () => 'beleg-1',
    getCurrencyByCountry: () => 'EUR',
    lieferadresseAusSession: (s) => s.customer_details.address,
    lieferNameAusSession: (s) => s.customer_details.name,
    receiptGenerator: {
      generateReceipt: merke('beleg.pdf', { filePath: 'receipts/x.pdf', relativePath: '/receipts/x.pdf' }),
      generateHTMLReceipt: merke('beleg.html', '<p>Beleg</p>'),
    },
    emailService: {
      sendOrderConfirmation: merke('mail.kunde'),
      sendAdminNotification: merke('mail.admin'),
      sendReceiptArchive: merke('mail.archiv'),
    },
    retteBezahlteBestellung: merke('rettung', { perMail: true }),
    console: { log: schreibe, warn: schreibe, error: schreibe },
  };
  const handler = new Function(...Object.keys(abhaengig), `return (${quelle.slice(start, ende + 2)});`)(...Object.values(abhaengig));

  const namen = () => aufrufe.map((a) => a.name);
  return {
    async rufe(body) {
      const antwort = { code: 200, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
      await handler({ body }, antwort);
      return antwort;
    },
    aufrufe,
    zeilen,
    namen,
    anzahl: (name) => namen().filter((n) => n === name).length,
    args: (name) => aufrufe.find((a) => a.name === name)?.args,
    bericht: () => `Aufrufe: ${namen().join(', ') || 'keine'}\n${zeilen.join('\n')}`,
  };
}

test('bezahlte Sitzung: Bestellung, Beleg und Mails mit den Daten aus der Sitzung', async () => {
  const h = baueHandler(QUELLE);
  // Neben der Sitzungs-ID kommen hier noch Preis und Adresse mit. Davon darf nichts ankommen.
  const r = await h.rufe({ sessionId: SITZUNG, ...GEFAELSCHT });
  assert.equal(r.code, 200, h.bericht());
  for (const n of ['rechnungsnummer', 'db.bestellung', 'beleg.pdf', 'mail.kunde', 'mail.admin', 'mail.archiv']) {
    assert.ok(h.namen().includes(n), `${n} fehlt. ${h.bericht()}`);
  }
  const [bestellung] = h.args('db.bestellung');
  assert.equal(bestellung.customer_email, KUNDIN.email);
  assert.equal(bestellung.customer_name, KUNDIN.name);
  assert.equal(bestellung.payment_status, 'paid');
  assert.equal(bestellung.payment_intent_id, 'pi_echt');
  assert.equal(bestellung.subtotal, 29.9);
  assert.equal(bestellung.total_amount, 26.91, 'Bezahlt wurde der Betrag mit Gutschein.');
  assert.equal(bestellung.tax_amount, 4.3, 'Die MwSt. steckt im bezahlten Betrag, nicht im Preis vor dem Gutschein.');
  assert.deepEqual(bestellung.items, [{
    product_id: 52, product_name: 'Kabelloses Ladepad', product_sku: 'CJ-TEST', product_image: null,
    color: 'Schwarz', quantity: 1, unit_price: 29.9, total_price: 29.9,
  }]);
  assert.equal(h.args('mail.kunde')[0].customer_email, KUNDIN.email, 'Die Bestaetigung geht an die Adresse aus der Sitzung.');
  assert.ok(!JSON.stringify(h.aufrufe).includes(GEFAELSCHT.customer.email), `Etwas aus der Anfrage ist angekommen. ${h.bericht()}`);
  assert.equal(r.body.totalAmount, 26.91);
  // Erst nachsehen, ob die Sitzung schon eine Bestellung hat, dann eine Nummer vergeben.
  assert.ok(h.namen().indexOf('db.bekannt') < h.namen().indexOf('rechnungsnummer'), h.bericht());
});

for (const zahlstatus of ['unpaid', 'no_payment_required']) {
  test(`Sitzung "${zahlstatus}": nichts angelegt, keine Rechnungsnummer verbraucht`, async () => {
    const h = baueHandler(QUELLE, { sitzung: sitzungBeiStripe(zahlstatus) });
    const r = await h.rufe({ sessionId: SITZUNG });
    assert.equal(r.code, 402, h.bericht());
    assert.deepEqual(h.namen(), ['stripe.sitzung'], `Ausser dem Nachladen darf nichts passieren. ${h.bericht()}`);
    assert.ok(!h.zeilen.join('\n').includes(KUNDIN.email), 'Keine Kundendaten im Protokoll.');
  });
}

test('Anfrage ohne gueltige Sitzungs-ID: abgelehnt, Stripe wird gar nicht erst gefragt', async () => {
  for (const body of [GEFAELSCHT, {}, undefined, { sessionId: 'pi_echt' }, { sessionId: `${SITZUNG}"><b>` }, { sessionId: [SITZUNG] }]) {
    const h = baueHandler(QUELLE);
    const r = await h.rufe(body);
    assert.equal(r.code, 400, `${JSON.stringify(body)}: ${h.bericht()}`);
    assert.deepEqual(h.namen(), [], `${JSON.stringify(body)}: ${h.bericht()}`);
  }
});

test('unbekannte Sitzung: 404, nichts angelegt', async () => {
  const h = baueHandler(QUELLE);
  const r = await h.rufe({ sessionId: 'cs_test_ausgedacht1234567890' });
  assert.equal(r.code, 404, h.bericht());
  assert.deepEqual(h.namen(), ['stripe.sitzung'], h.bericht());
});

test('Stripe nicht erreichbar: 502, nichts angelegt, keine Rettung ohne geprueften Zahlstatus', async () => {
  const h = baueHandler(QUELLE, { stripeFehler: new Error('connect ETIMEDOUT') });
  const r = await h.rufe({ sessionId: SITZUNG });
  assert.equal(r.code, 502, h.bericht());
  assert.deepEqual(h.namen(), ['stripe.sitzung'], h.bericht());
});

test('schon angelegte Sitzung (neu geladene Erfolgsseite): keine zweite Bestellung, keine Nummer in der Antwort', async () => {
  const h = baueHandler(QUELLE, { bekannt: ['pi_echt'] });
  const r = await h.rufe({ sessionId: SITZUNG });
  assert.equal(r.code, 200, h.bericht());
  assert.equal(r.body.bereitsAngelegt, true, h.bericht());
  // Mit der Bestellnummer liefert die oeffentliche Route /api/receipt/order/:orderId die ganze Bestellung.
  assert.equal(r.body.orderId, undefined, 'Keine Bestellnummer an jemanden, der nur die Sitzungs-ID kennt.');
  assert.deepEqual(h.namen(), ['stripe.sitzung', 'stripe.positionen', 'db.bekannt'], `Keine Rechnungsnummer, keine Bestellung, keine Mail. ${h.bericht()}`);
});

test('Warenkorb mit 11 Positionen: alle landen in der Bestellung', async () => {
  const sitzung = sitzungBeiStripe();
  const vorlage = sitzung.line_items.data[0];
  sitzung.line_items.data = Array.from({ length: 11 }, (_, i) => ({ ...vorlage, description: `Artikel ${i + 1}` }));
  const h = baueHandler(QUELLE, { sitzung });
  const r = await h.rufe({ sessionId: SITZUNG });
  assert.equal(r.code, 200, h.bericht());
  assert.equal(h.args('db.bestellung')[0].items.length, 11, 'Über expand liefert Stripe nur 10 Positionen.');
});

test('zwei gleichzeitige Aufrufe derselben Sitzung: eine Bestellung, eine Rechnungsnummer', async () => {
  const h = baueHandler(QUELLE);
  const [a, b] = await Promise.all([h.rufe({ sessionId: SITZUNG }), h.rufe({ sessionId: SITZUNG })]);
  assert.deepEqual([a.code, b.code].sort(), [200, 409], h.bericht());
  assert.equal(h.anzahl('db.bestellung'), 1, h.bericht());
  assert.equal(h.anzahl('rechnungsnummer'), 1, h.bericht());
});

test('Datenbank weg: Rettung bekommt Sitzungs-ID und vollstaendige Bestelldaten, danach ist ein neuer Versuch moeglich', async () => {
  const sperre = new Set();
  const h = baueHandler(QUELLE, { dbWeg: true, sperre });
  const r = await h.rufe({ sessionId: SITZUNG });
  assert.equal(r.code, 500, h.bericht());
  assert.equal(r.body.zahlungSicher, true, h.bericht());
  const [daten] = h.args('rettung');
  assert.equal(daten.sessionId, SITZUNG);
  assert.equal(daten.bestellung.customer_email, KUNDIN.email);
  assert.equal(daten.bestellung.total_amount, 26.91);
  assert.equal(daten.bestellung.items.length, 1);
  assert.ok(!h.namen().includes('rechnungsnummer'), `Ohne Datenbank keine Nummer verbrauchen. ${h.bericht()}`);
  assert.equal(sperre.size, 0, 'Die Sperre muss nach dem Fehler wieder frei sein.');
});

test('Drosselung, Sitzungs-ID in der success_url, Browser schickt nur die Sitzungs-ID', () => {
  assert.match(QUELLE, /app\.post\('\/api\/receipt\/create', rateLimit\('receipt-create'/, 'Die Route braucht eine Drosselung wie /api/contact.');
  assert.match(QUELLE, /success_url: `[^`]*\/success\.html\?session_id=\{CHECKOUT_SESSION_ID\}`/, 'Ohne die ID in der success_url kennt der Browser die Sitzung nicht.');
  assert.match(CLIENT, /body: JSON\.stringify\(\{ sessionId \}\)/, 'Der Browser schickt nur die Sitzungs-ID.');
  assert.ok(!CLIENT.includes("localStorage.getItem('cart')"), 'Der Warenkorb aus dem Browser hat in der Beleg-Anfrage nichts zu suchen.');
});

// ── Mails: Kundeneingaben als Text ───────────────────────────────────────────

const BOESE = '<a href="https://example.org">Erika</a><script>x()</script>';

/** Laedt eine Datei aus dem Repo, auf Wunsch mit veraendertem Quelltext (fuer die Gegenproben). */
function lade(datei, aendere = (s) => s) {
  const dateiname = path.join(WURZEL, datei);
  const m = new Module(dateiname, module);
  m.filename = dateiname;
  m.paths = Module._nodeModulePaths(WURZEL);
  m._compile(aendere(fs.readFileSync(dateiname, 'utf8')), dateiname);
  return m.exports;
}
const ohneEscape = (s) => s.replace(/escHtml\(/g, '(');

/** Bestaetigung, Admin-Mail und HTML-Beleg zu einer Bestellung mit Kundeneingaben voller HTML. */
async function mailTexte(resendDienst, ReceiptGenerator) {
  const adresse = JSON.stringify({ line1: BOESE, postal_code: '10115', city: 'Berlin', country: 'DE' });
  const bestellung = {
    order_id: 'ORD-TEST', receipt_number: 'RE-000001', created_at: '2026-12-10T12:00:00.000Z',
    customer_email: KUNDIN.email, customer_name: BOESE, customer_phone: null,
    shipping_address: adresse, billing_address: adresse, payment_method: 'card', payment_status: 'paid',
    subtotal: 29.9, shipping_cost: 0, tax_amount: 0, total_amount: 29.9, currency: 'EUR',
    items: [{ product_name: BOESE, product_sku: 'CJ-TEST', color: BOESE, quantity: 1, unit_price: 29.9, total_price: 29.9 }],
  };
  const dienst = new resendDienst.constructor();
  const gesendet = [];
  dienst.resend = { emails: { send: async (m) => { gesendet.push(m); return { data: { id: 'test' }, error: null }; } } };
  await dienst.sendOrderConfirmation(bestellung);
  await dienst.sendAdminNotification(bestellung);
  assert.equal(gesendet.length, 2, 'Beide Mails muessen bei der Attrappe ankommen.');
  return { bestaetigung: gesendet[0].html, admin: gesendet[1].html, beleg: new ReceiptGenerator().generateHTMLReceipt(bestellung) };
}

test('Bestaetigung, Admin-Mail und HTML-Beleg zeigen Kundeneingaben als Text, nicht als HTML', async () => {
  const texte = await mailTexte(lade('resend-service.js'), lade('receipt-generator.js'));
  for (const [name, html] of Object.entries(texte)) {
    assert.ok(!html.includes('<script>') && !html.includes('<a href="https://example.org">'), `${name}: Kundeneingabe steht als HTML in der Mail.`);
    assert.ok(html.includes('&lt;script&gt;'), `${name}: Kundeneingabe fehlt ganz, die Probe waere wertlos.`);
  }
});

// ── Gegenproben ─────────────────────────────────────────────────────────────

/** Nimmt eine Pruefung `if (bedingung) { … return …; }` aus der Route heraus. */
function ohnePruefung(quelle, bedingung) {
  const anfang = quelle.indexOf(`if (${bedingung}) {`);
  const ende = quelle.indexOf('}', quelle.indexOf(';', quelle.indexOf('return ', anfang))) + 1;
  assert.ok(anfang > 0 && ende > anfang, `Gegenprobe wertlos: "if (${bedingung})" steht nicht mehr so in server.js`);
  return quelle.slice(0, anfang) + quelle.slice(ende);
}

/** Der Kern der Route bis zum 10.12.2026 (gekuerzt um Beleg-PDF und Rettung). */
const ALTE_ROUTE = `app.post('/api/receipt/create', async (req, res) => {
  const { cart, customer, payment, shipping } = req.body;
  const orderId = generateOrderId();
  const receiptNumber = await nextReceiptNumber();
  let subtotal = 0;
  const orderItems = cart.map(item => {
    const itemTotal = item.price * item.quantity;
    subtotal += itemTotal;
    return { product_id: item.id, product_name: item.name, quantity: item.quantity, unit_price: item.price, total_price: itemTotal };
  });
  const orderData = {
    order_id: orderId, receipt_number: receiptNumber,
    customer_email: customer.email, customer_name: customer.name,
    payment_status: payment?.status || 'pending',
    subtotal: subtotal, total_amount: subtotal + (shipping?.cost || 0), items: orderItems
  };
  await dbOperations.createOrder(orderData);
  await emailService.sendOrderConfirmation(orderData);
  res.json({ success: true, orderId: orderId, receiptNumber: receiptNumber });
});`;

test('GEGENPROBE: die alte Route haette eine Anfrage ohne Sitzung angelegt und gemailt', async () => {
  const h = baueHandler(ALTE_ROUTE);
  const r = await h.rufe(GEFAELSCHT);
  assert.equal(r.code, 200, `Gegenprobe wertlos. ${h.bericht()}`);
  assert.deepEqual(h.namen(), ['rechnungsnummer', 'db.bestellung', 'mail.kunde'], `Gegenprobe wertlos. ${h.bericht()}`);
  const [bestellung] = h.args('mail.kunde');
  assert.equal(bestellung.customer_email, GEFAELSCHT.customer.email, 'Gegenprobe wertlos: die Mail ging an die frei gewaehlte Adresse.');
  assert.equal(bestellung.total_amount, 0.01, 'Gegenprobe wertlos: der Preis kam aus der Anfrage.');
});

test('GEGENPROBE: ohne die Zahlstatus-Pruefung haette die unbezahlte Sitzung Nummer, Bestellung und Mails bekommen', async () => {
  const h = baueHandler(ohnePruefung(QUELLE, "session.payment_status !== 'paid'"), { sitzung: sitzungBeiStripe('unpaid') });
  await h.rufe({ sessionId: SITZUNG });
  for (const n of ['rechnungsnummer', 'db.bestellung', 'mail.kunde']) {
    assert.ok(h.namen().includes(n), `Gegenprobe wertlos: ${n} haette passieren muessen. ${h.bericht()}`);
  }
});

test('GEGENPROBE: ohne den Abgleich haette die neu geladene Erfolgsseite eine zweite Bestellung angelegt', async () => {
  const h = baueHandler(ohnePruefung(QUELLE, 'bekannt.has(session.payment_intent)'), { bekannt: ['pi_echt'] });
  await h.rufe({ sessionId: SITZUNG });
  assert.equal(h.anzahl('db.bestellung'), 1, `Gegenprobe wertlos. ${h.bericht()}`);
  assert.equal(h.anzahl('rechnungsnummer'), 1, `Gegenprobe wertlos. ${h.bericht()}`);
});

test('GEGENPROBE: ohne die Sperre haetten zwei gleichzeitige Aufrufe zwei Bestellungen angelegt', async () => {
  const h = baueHandler(ohnePruefung(QUELLE, 'belegeInArbeit.has(session.id)'));
  await Promise.all([h.rufe({ sessionId: SITZUNG }), h.rufe({ sessionId: SITZUNG })]);
  assert.equal(h.anzahl('db.bestellung'), 2, `Gegenprobe wertlos. ${h.bericht()}`);
});

test('GEGENPROBE: ohne Escaping stuende die Eingabe als HTML in allen drei Mails', async () => {
  const texte = await mailTexte(lade('resend-service.js', ohneEscape), lade('receipt-generator.js', ohneEscape));
  for (const [name, html] of Object.entries(texte)) {
    assert.ok(html.includes('<script>'), `Gegenprobe wertlos: ${name} haette die Eingabe roh enthalten muessen.`);
  }
});

test('GEGENPROBE: die alten Stellen haetten die statischen Pruefungen nicht bestanden', () => {
  assert.ok(!/app\.post\('\/api\/receipt\/create', rateLimit\(/.test("app.post('/api/receipt/create', async (req, res) => {"),
    'Gegenprobe wertlos: die alte Route hatte keine Drosselung.');
  assert.ok(!/\?session_id=\{CHECKOUT_SESSION_ID\}/.test("success_url: `${process.env.REPL_URL || 'https://maiosshop.com'}/success.html`,"),
    'Gegenprobe wertlos: die alte success_url trug keine Sitzungs-ID.');
  assert.ok(!/JSON\.stringify\(\{ sessionId \}\)/.test('body: JSON.stringify(receiptData)'),
    'Gegenprobe wertlos: der alte Browser schickte den ganzen Warenkorb.');
});
