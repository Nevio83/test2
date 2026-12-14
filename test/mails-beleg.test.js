/**
 * Mails und Beleg: Seitenzahl, Namen, Kundeneingaben, Rahmen.
 *
 * Der Beleg lief bis zum 14.12.2026 ueber: Die drei Fusszeilen lagen unter dem
 * Seitenrand, PDFKit legte fuer jede eine neue Seite an (4 Seiten fuer 2
 * Artikel). Ausserdem verschob ein Zeichen, das die eingebaute Helvetica nicht
 * kennt, alle folgenden Buchstaben: aus "Łukasz" wurde Zeichensalat. Beides sah
 * man nur im fertigen PDF, keine Meldung, kein Protokolleintrag.
 *
 * Es wird nichts verschickt: statt Resend steht eine Attrappe.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const zlib = require('zlib');
const PDFDocument = require('pdfkit');

process.env.RESEND_API_KEY = ''; // kein echter Mail-Zugang, auch nicht aus der .env
const dienst = require('../resend-service');
const ReceiptGenerator = require('../receipt-generator');
const { betrag } = require('../mail-look');

const bestellung = (anzahl, name = 'Łukasz Đorđević') => ({
  order_id: 'ORD-TEST', receipt_number: `TEST-${process.pid}-${anzahl}`, customer_name: name, customer_email: 'kundin@example.org',
  created_at: '2026-12-14T12:00:00.000Z', payment_method: 'card', payment_status: 'paid',
  shipping_address: JSON.stringify({ line1: 'Musterweg 1', postal_code: '10115', city: 'Berlin', country: 'DE' }),
  subtotal: 10 * anzahl, shipping_cost: 0, total_amount: 10 * anzahl,
  items: Array.from({ length: anzahl }, () => ({
    product_name: 'Mini-Massagepistole mit 4 Aufsätzen und Tasche für unterwegs', product_sku: 'CJ1', color: null,
    quantity: 1, unit_price: 10, total_price: 10
  }))
});

const seiten = (pdf) => (pdf.toString('latin1').match(/\/Type \/Page\b/g) || []).length;

/** Der Text, wie ihn der Leser sieht: gepackte Teile entpacken, die Hex-Ketten zusammensetzen. */
const text = (pdf) => [...pdf.toString('latin1').matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)].map(([, teil]) => {
  try { return zlib.inflateSync(Buffer.from(teil, 'latin1')).toString('latin1'); } catch { return ''; }
}).join('').replace(/[\s\S]*?<([0-9a-f]+)>|[\s\S]/g, (_, hex) => (hex ? Buffer.from(hex, 'hex').toString('latin1') : ''));

async function beleg(daten) {
  const { filePath } = await new ReceiptGenerator().generateReceipt(daten);
  try { return fs.readFileSync(filePath); } finally { fs.unlinkSync(filePath); }
}

/** Ein PDF ohne unseren Code, fuer die Gegenproben. */
const rohesPdf = (zeichne) => new Promise((fertig) => {
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  const teile = [];
  doc.on('data', (t) => teile.push(t)).on('end', () => fertig(Buffer.concat(teile)));
  zeichne(doc);
  doc.end();
});

test('Beleg: wenige Artikel auf einer Seite, viele auf so wenigen wie noetig', async () => {
  assert.equal(seiten(await beleg(bestellung(1))), 1);
  assert.equal(seiten(await beleg(bestellung(4))), 1);
  assert.equal(seiten(await beleg(bestellung(12))), 2);
});

test('GEGENPROBE: Text unter dem Seitenrand legt eine neue Seite an', async () => {
  const pdf = await rohesPdf((doc) => doc.text('oben', 50, 50).text('Vielen Dank', 50, 800));
  assert.equal(seiten(pdf), 2, 'Der Seitenzaehler haette den alten Fehler nicht bemerkt.');
});

test('Beleg: Namen mit fremden Zeichen bleiben lesbar, Pflichtangaben stehen drin', async () => {
  const t = text(await beleg(bestellung(1)));
  for (const teil of ['Lukasz Dordevic', 'Musterweg 1', '10115 Berlin', 'Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.', 'Bezahlt', `TEST-${process.pid}-1`]) {
    assert.ok(t.includes(teil), `Im PDF fehlt: ${teil}`);
  }
});

test('GEGENPROBE: ohne Umsetzung wird aus dem Namen Zeichensalat', async () => {
  const t = text(await rohesPdf((doc) => doc.font('Helvetica').text('Łukasz')));
  assert.ok(!t.includes('ukasz'), 'Gegenprobe wertlos: Helvetica kann das Zeichen inzwischen.');
});

test('Mails und HTML-Beleg zeigen Kundeneingaben als Text, nicht als HTML', async () => {
  const post = [];
  const echt = dienst.resend;
  dienst.resend = { emails: { send: async (m) => { post.push(m.html); return { data: { id: 'x' }, error: null }; } } };
  try {
    const daten = bestellung(1, '<script>x</script>');
    await dienst.sendOrderConfirmation(daten);
    await dienst.sendAdminNotification(daten);
    post.push(new ReceiptGenerator().generateHTMLReceipt(daten));
    for (const html of post) {
      assert.ok(!html.includes('<script>'));
      assert.ok(html.includes('&lt;script&gt;'), 'Der Name fehlt ganz, die Pruefung waere wertlos.');
    }

    // Schlichte Inhalte bekommen den Rahmen, fertige Dokumente und reine Textmails nicht
    post.length = 0;
    const fertig = '<!DOCTYPE html><html><body>x</body></html>';
    await dienst.sendEmail({ to: 'a@example.org', subject: 's', html: '<p>Widerruf</p>' });
    await dienst.sendEmail({ to: 'a@example.org', subject: 's', html: fertig });
    await dienst.sendEmail({ to: 'a@example.org', subject: 's', text: 'nur Text' });
    assert.ok(post[0].startsWith('<!DOCTYPE html>') && post[0].includes('<p>Widerruf</p>'));
    assert.deepEqual(post.slice(1), [fertig, undefined]);
  } finally {
    dienst.resend = echt;
  }
});

test('Betraege: deutsche Schreibweise, ein unbekanntes Waehrungskuerzel bricht nichts ab', () => {
  assert.equal(betrag(1058.5), '1.058,50 €');
  assert.equal(betrag(5, 'GBP'), '5,00 £');
  assert.equal(betrag(5, 'XX'), '5,00 €');
  assert.throws(() => (5).toLocaleString('de-DE', { style: 'currency', currency: 'XX' }), RangeError, 'Gegenprobe wertlos.');
});
