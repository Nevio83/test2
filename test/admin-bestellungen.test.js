/**
 * Bestelluebersicht im Admin-Dashboard (a29715347575/admin-orders.js) mit
 * Bestellungen, wie sie der Stripe-Webhook seit dem 14.12.2026 speichert.
 *
 * Zwei Dinge fielen erst mit echten Bestellungen auf:
 *   1. Stripe nennt die Adressfelder line1/line2/postal_code, die Ansicht las
 *      street/zip. Strasse und PLZ blieben leer, ohne Fehlermeldung.
 *   2. Name, E-Mail, Telefon und Adresse tippt der Kunde selbst ein. Die Ansicht
 *      setzte sie ungefiltert als HTML ein.
 *
 * Geprueft wird das echte Skript mit einer Attrappe fuer `document`.
 */

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const QUELLE = fs.readFileSync(path.join(__dirname, '..', 'a29715347575', 'admin-orders.js'), 'utf8');

/** Zeigt die Bestellung in Liste und Detailansicht und liefert das erzeugte HTML. */
function zeige(quelle, bestellung) {
  const elemente = {};
  const document = {
    addEventListener() {},
    getElementById: (id) => (elemente[id] ||= { innerHTML: '' }),
  };
  const bootstrap = { Modal: class { show() {} } };
  const Dashboard = new Function('document', 'bootstrap', `${quelle}\nreturn AdminOrdersDashboard;`)(document, bootstrap);
  const dashboard = Object.create(Dashboard.prototype); // ohne init(), das wuerde Daten laden
  Object.assign(dashboard, { filteredOrders: [bestellung], currentPage: 1, ordersPerPage: 10 });
  dashboard.renderOrders();
  dashboard.showOrderDetail(bestellung);
  return { liste: elemente['orders-tbody'].innerHTML, detail: elemente['order-detail-content'].innerHTML };
}

const bestellung = (abweichend = {}) => ({
  order_id: 'ORD-TEST', receipt_number: 'RE-000001', order_status: 'processing', created_at: '2026-12-14T10:00:00Z',
  customer_name: 'Erika Mustermann', customer_email: 'kundin@example.org', customer_phone: null,
  shipping_address: JSON.stringify({ line1: 'Musterweg 1', line2: 'Hinterhaus', postal_code: '10115', city: 'Berlin', country: 'DE' }),
  subtotal: 29.9, shipping_cost: 0, tax_amount: 0, total_amount: 29.9,
  items: [{ product_name: 'Kabelloses Ladepad', product_sku: 'CJ-TEST', color: null, quantity: 1, unit_price: 29.9, total_price: 29.9 }],
  ...abweichend,
});

test('die Lieferadresse aus Stripe steht vollstaendig in der Detailansicht', () => {
  const { detail } = zeige(QUELLE, bestellung());
  assert.ok(detail.includes('Musterweg 1<br>Hinterhaus<br>10115 Berlin<br>DE'), detail);
});

test('aeltere Eintraege mit street/zip bleiben lesbar', () => {
  const { detail } = zeige(QUELLE, bestellung({
    shipping_address: JSON.stringify({ street: 'Altweg 2', zip: '20095', city: 'Hamburg', country: 'DE' }),
  }));
  assert.ok(detail.includes('Altweg 2<br>20095 Hamburg<br>DE'), detail);
});

const BOESE = '<img src=x onerror=alert(1)>';
/** Alles, was der Kunde in der Stripe-Kasse selbst eintippt. */
const kundeneingaben = bestellung({
  customer_name: BOESE, customer_email: BOESE, customer_phone: BOESE,
  shipping_address: JSON.stringify({ line1: BOESE, line2: BOESE, postal_code: BOESE, city: BOESE, country: BOESE }),
});

test('Kundeneingaben erscheinen als Text, nicht als HTML', () => {
  const { liste, detail } = zeige(QUELLE, kundeneingaben);
  assert.equal(liste.split('&lt;img').length - 1, 2, 'Liste: Name und E-Mail');
  assert.equal(detail.split('&lt;img').length - 1, 8, 'Detail: Name, E-Mail, Telefon und fuenf Adressfelder');
  assert.ok(!liste.includes('<img') && !detail.includes('<img'), 'Kundeneingaben stehen als HTML in der Seite.');
  // Kein JSON (geloeschte Kundendaten, Alt-Eintraege): wird unveraendert gezeigt, aber ebenfalls als Text.
  assert.ok(!zeige(QUELLE, bestellung({ shipping_address: BOESE })).detail.includes('<img'));
});

test('GEGENPROBE: die alte Fassung haette beides falsch gemacht', () => {
  const ersetze = (text, alt, neu) => {
    assert.ok(text.includes(alt), `Gegenprobe wertlos: "${alt}" steht nicht mehr so in admin-orders.js`);
    return text.replace(alt, neu);
  };
  const ohneFilter = ersetze(QUELLE, 'function esc(s) {', 'function esc(s) { return s == null ? "" : s;');
  assert.ok(zeige(ohneFilter, kundeneingaben).liste.includes('<img'), 'Gegenprobe wertlos: ohne Filter muss HTML ankommen.');

  const alteFelder = ersetze(ersetze(QUELLE, 'addr.line1 || ', ''), 'addr.postal_code || ', '');
  assert.ok(!zeige(alteFelder, bestellung()).detail.includes('Musterweg 1'), 'Gegenprobe wertlos: die Strasse muesste fehlen.');
});
