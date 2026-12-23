const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const { TINTE, TEXT3, KLEIN, escHtml, betrag, abschnitt, felder, posten, rahmen } = require('./mail-look');

// ── Look des PDFs (DESIGN.md) ───────────────────────────────────────────
// Zwei Spalten mit festen linken Kanten, Trennung nur ueber Linien, Betraege rechtsbuendig.
const LINKS = 50, MITTE = 300, RECHTS = 545, SPALTE = RECHTS - MITTE, OBEN = 50, UNTEN = 792;
// Fuss (Bestellnummer, Verfolgung, Hinweise) steht auf der letzten Seite immer unten
const FUSS = UNTEN - 112;
const HAARLINIE = '#D4D3CD';

// Wortmarke aus dem Shop als Linien: [Abstand von links, Zeichnung]
const WORTMARKE = [
  [18, 'M3 60V10l20 32l20-32v50'], [73, 'M3 60l20-50l20 50M10 43h26'], [128, 'M3 10v50'],
  [143, 'M45 35a21 25 0 1 1-42 0a21 25 0 1 1 42 0'],
  [200, 'M37 19c-3-6-10-9-17-9c-9 0-15 5-15 12c0 14 32 10 32 25c0 8-7 13-17 13c-8 0-14-3-17-9']
];

// Die eingebaute Helvetica kennt nur westeuropaeische Zeichen. Ein fremdes (ć, ğ, Ł) verschob
// bisher alle folgenden Buchstaben: aus „Łukasz“ wurde Zeichensalat. Jetzt faellt nur der Akzent weg.
// shortcut: andere Schriftsysteme werden zu „?“, dafuer muesste eine eigene Schrift ins PDF.
const FREMD = /[^\n\x20-\x7E\xA0-\xFF\u0152\u0153\u0160\u0161\u0178\u017D\u017E\u2013\u2014\u2018-\u201A\u201C-\u201E\u2022\u2026\u20AC]/g;
const druckbar = (text) => String(text == null ? '' : text).normalize('NFC').replace(FREMD, (z) =>
  ({ Ł: 'L', ł: 'l', Đ: 'D', đ: 'd', ı: 'i' })[z] || z.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(FREMD, '?'));

const linie = (doc, y, { von = LINKS, farbe = TINTE, strich } = {}) => {
  doc.save().lineWidth(strich ? 0.8 : 0.5).strokeColor(farbe);
  if (strich) doc.dash(strich, { space: strich });
  doc.moveTo(von, y).lineTo(RECHTS, y).stroke().restore();
};

/** Text setzen und die naechste freie Hoehe zurueckgeben. */
const schreibe = (doc, text, x, y, { groesse = 10, farbe = TINTE, ...rest } = {}) => {
  doc.font('Helvetica').fontSize(groesse).fillColor(farbe).text(druckbar(text), x, y, { lineGap: groesse * 0.3, ...rest });
  return doc.y;
};

/** Beschriftung links, Wert rechtsbuendig in derselben Zeile. */
const zeile = (doc, name, wert, y, { von = MITTE, bis = RECHTS, groesse = 10 } = {}) => {
  schreibe(doc, name, von, y, { farbe: TEXT3 });
  return schreibe(doc, wert, von, y, { groesse, width: bis - von, align: 'right' });
};

// Erstelle Receipts-Ordner falls nicht vorhanden
const receiptsDir = path.join(__dirname, 'receipts');
if (!fs.existsSync(receiptsDir)) {
  fs.mkdirSync(receiptsDir);
}

// Seit dem 23.12.2026 ist Maios eine GbR. Aeltere Rechnungen hat noch das
// Einzelunternehmen ausgestellt und behalten beim erneuten Senden dessen Namen.
const GBR_SEIT = new Date('2026-12-23T00:00:00+01:00');

class ReceiptGenerator {
  constructor() {
    // Echte Firmendaten (Impressum). Maios ist Kleinunternehmer gemaess § 19 UStG
    // -> KEINE Umsatzsteuer ausweisen, KEINE USt-IdNr. Die Steuernummer ist
    // optional (Pflicht erst bei Rechnungen > 250 €) und kommt aus der ENV, damit
    // sie nicht im Repo steht.
    // Werte aus ENV (Render-Dashboard) mit den echten Impressum-Daten als Default.
    this.companyInfo = {
      name: process.env.COMPANY_NAME || 'Maios Shop Michelhans GbR',
      owner: process.env.COMPANY_OWNER || 'Noah Michelhans, Nevio Michelhans',
      address: process.env.COMPANY_ADDRESS || 'Oberer Burggarten 12',
      city: process.env.COMPANY_CITY || '69221 Dossenheim',
      country: process.env.COMPANY_COUNTRY || 'Deutschland',
      email: process.env.COMPANY_EMAIL || 'maioscorporation@gmail.com',
      phone: process.env.COMPANY_PHONE || '',
      website: process.env.COMPANY_WEBSITE || 'maiosshop.com',
      // Steuernummer (optional, Pflicht erst bei Rechnungen > 250 €). Kleinunternehmer
      // hat KEINE USt-IdNr. -> nur Steuernummer. COMPANY_TAX_ID als Alt-Name akzeptiert.
      taxNumber: process.env.COMPANY_TAX_NUMBER || process.env.COMPANY_TAX_ID || '',
      smallBusiness: true, // Kleinunternehmer § 19 UStG
      logo: null // Logo-Pfad kann später hinzugefügt werden
    };
    // Pflicht-Hinweis fuer Kleinunternehmer auf jedem Beleg.
    this.smallBusinessNote = 'Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.';
  }

  // Absender passend zum Rechnungsdatum. Die Steuernummer aus der ENV gehoert der
  // GbR und steht deshalb nicht auf den alten Rechnungen.
  aussteller(orderData) {
    return new Date(orderData.created_at) < GBR_SEIT
      ? { ...this.companyInfo, name: 'Maios', owner: 'Noah Michelhans', ownerLabel: 'Inhaber', taxNumber: '' }
      : { ...this.companyInfo, ownerLabel: 'Gesellschafter' };
  }

  generateReceipt(orderData) {
    return new Promise((resolve, reject) => {
      try {
        const fileName = `receipt_${orderData.receipt_number}.pdf`;
        const filePath = path.join(receiptsDir, fileName);
        
        // Erstelle PDF-Dokument
        const doc = new PDFDocument({
          size: 'A4',
          margin: 50,
          info: {
            Title: `Kassenbon ${orderData.receipt_number}`,
            Author: this.aussteller(orderData).name,
            Subject: `Bestellung ${orderData.order_id}`,
            Keywords: 'kassenbon, rechnung, bestellung'
          }
        });

        // Stream zu Datei
        const stream = fs.createWriteStream(filePath);
        doc.pipe(stream);

        // Jeder Teil gibt zurueck, wo der naechste anfangen darf
        let y = this.addHeader(doc, orderData);
        y = this.addCustomerInfo(doc, orderData, y);
        y = this.addOrderItems(doc, orderData, y);
        this.addSummary(doc, orderData, y);
        this.addFooter(doc, orderData);

        // PDF finalisieren
        doc.end();

        stream.on('finish', () => {
          resolve({
            fileName,
            filePath,
            relativePath: `/receipts/${fileName}`
          });
        });

        stream.on('error', reject);
      } catch (error) {
        reject(error);
      }
    });
  }

  addHeader(doc, orderData) {
    doc.save().translate(LINKS, OBEN).scale(0.43).strokeColor(TINTE);
    doc.lineWidth(3).roundedRect(1.5, 1.5, 255, 67, 3).stroke();
    doc.lineWidth(5).lineCap('square').lineJoin('miter');
    for (const [x, weg] of WORTMARKE) doc.save().translate(x, 0).path(weg).stroke().restore();
    doc.restore();

    // Absender (echte Maios-Daten)
    const c = this.aussteller(orderData);
    const links = schreibe(doc, [
      c.name,
      c.owner && `${c.ownerLabel}: ${c.owner}`,
      c.address,
      `${c.city}, ${c.country}`,
      c.phone && `Tel: ${c.phone}`,
      `E-Mail: ${c.email}`,
      c.taxNumber && `Steuernummer: ${c.taxNumber}`
    ].filter(Boolean).join('\n'), LINKS, OBEN + 44, { width: MITTE - LINKS - 20 });

    // Rechnungsnummer = fortlaufende Belegnummer
    const datum = new Date(orderData.created_at);
    schreibe(doc, 'Rechnung', MITTE, OBEN + 4, { groesse: 24 });
    let rechts = zeile(doc, 'Rechnungs-Nr', orderData.receipt_number, OBEN + 44);
    rechts = zeile(doc, 'Datum', datum.toLocaleDateString('de-DE'), rechts);
    rechts = zeile(doc, 'Zeit', datum.toLocaleTimeString('de-DE'), rechts);

    const y = Math.max(links, rechts) + 16;
    linie(doc, y, { strich: 3 });
    return y + 16;
  }

  // Adresse robust parsen (Stripe: line1/postal_code | manuell: street/zip).
  parseAddress(raw) {
    if (!raw) return null;
    let a = raw;
    if (typeof raw === 'string') {
      try { a = JSON.parse(raw); } catch (e) { return null; }
    }
    if (!a || typeof a !== 'object') return null;
    const street = a.street || a.line1 || '';
    const line2 = a.line2 || '';
    const zip = a.zip || a.postal_code || a.postalCode || '';
    const city = a.city || '';
    const country = a.country || '';
    if (!street && !zip && !city) return null;
    return { street, line2, zip, city, country };
  }

  addCustomerInfo(doc, orderData, y) {
    // Leistungsempfaenger = Rechnungsadresse (§ 14 UStG). Faellt auf Lieferadresse
    // zurueck, falls keine separate Rechnungsadresse vorliegt.
    const shipping = this.parseAddress(orderData.shipping_address);
    const billing = this.parseAddress(orderData.billing_address) || shipping;

    const block = (titel, x, adresse, extra = []) => {
      const unter = schreibe(doc, titel, x, y, { farbe: TEXT3 }) + 2;
      return schreibe(doc, [
        orderData.customer_name,
        ...(adresse ? [adresse.street, adresse.line2, `${adresse.zip} ${adresse.city}`.trim(), adresse.country] : []),
        ...extra
      ].filter(Boolean).join('\n'), x, unter, { width: SPALTE - 15 });
    };

    let ende = block('Rechnungsempfänger', LINKS, billing, [
      `E-Mail: ${orderData.customer_email}`,
      orderData.customer_phone && `Telefon: ${orderData.customer_phone}`
    ]);

    // Lieferadresse nur zeigen, wenn sie von der Rechnungsadresse abweicht.
    const differs = shipping && billing && ['street', 'zip', 'city', 'country'].some((f) => shipping[f] !== billing[f]);
    if (differs) ende = Math.max(ende, block('Lieferadresse', MITTE, shipping));

    linie(doc, ende + 14, { strich: 3 });
    return ende + 30;
  }

  addOrderItems(doc, orderData, y) {
    // [Ueberschrift, linke Kante, Breite, Ausrichtung]
    const spalten = [
      ['Pos', 50, 22], ['Artikel', 78, 190], ['Farbe', 282, 74], ['Menge', 356, 38, 'right'],
      ['Einzelpreis', 398, 72, 'right'], ['Gesamt', 473, 72, 'right']
    ];
    const reihe = (werte, oben, farbe) => Math.max(...werte.map((wert, i) =>
      schreibe(doc, wert, spalten[i][1], oben, { farbe, width: spalten[i][2], align: spalten[i][3] })));
    const kopf = (oben) => {
      const unten = reihe(spalten.map(([titel]) => titel), oben, TEXT3) + 5;
      linie(doc, unten);
      return unten + 8;
    };

    y = kopf(y);
    orderData.items.forEach((item, index) => {
      // Kein Artikel wird ueber den Seitenrand geteilt
      const hoehe = Math.max(
        doc.font('Helvetica').fontSize(10).heightOfString(druckbar(item.product_name), { width: 190, lineGap: 3 }),
        doc.heightOfString(druckbar(item.color || '-'), { width: 74, lineGap: 3 })
      ) + (item.product_sku ? 14 : 0);
      if (y + hoehe > UNTEN - 8) {
        doc.addPage();
        y = kopf(OBEN);
      }

      // Artikel zuletzt, damit die SKU direkt unter dem (auch mehrzeiligen) Namen steht
      const unten = reihe([
        `${index + 1}.`, item.product_name, item.color || '-', item.quantity, betrag(item.unit_price), betrag(item.total_price)
      ], y, TINTE);
      const name = doc.fontSize(10).heightOfString(druckbar(item.product_name), { width: 190, lineGap: 3 });
      const sku = item.product_sku
        ? schreibe(doc, `SKU: ${item.product_sku}`, 78, y + name, { groesse: 8, farbe: TEXT3, width: 190 }) : 0;
      y = Math.max(unten, sku) + 5;
      linie(doc, y, { farbe: HAARLINIE });
      y += 8;
    });
    return y + 8;
  }

  addSummary(doc, orderData, y) {
    // Der Block ist hoechstens 86 Punkt hoch und bleibt mit dem Fuss auf einer Seite
    if (y + 90 > FUSS) {
      doc.addPage();
      y = OBEN;
    }

    let links = zeile(doc, 'Zahlungsmethode', this.getPaymentMethodText(orderData.payment_method), y, { von: LINKS, bis: 270 });
    links = zeile(doc, 'Zahlungsstatus', this.getPaymentStatusText(orderData.payment_status), links, { von: LINKS, bis: 270 });

    y = zeile(doc, 'Zwischensumme', betrag(orderData.subtotal), y);
    if (orderData.shipping_cost > 0) y = zeile(doc, 'Versandkosten', betrag(orderData.shipping_cost), y);
    linie(doc, y + 5, { von: MITTE });

    // Gesamtsumme (= Endbetrag). Kleinunternehmer § 19 UStG -> KEINE Umsatzsteuer ausweisen.
    y += 14;
    schreibe(doc, 'Gesamtbetrag', MITTE, y + 3, { groesse: 12 });
    y = schreibe(doc, betrag(orderData.total_amount), MITTE, y, { groesse: 16, width: SPALTE, align: 'right' });

    // Pflicht-Hinweis Kleinunternehmer
    schreibe(doc, this.smallBusinessNote, MITTE, y + 6, { groesse: 9, farbe: TEXT3, width: SPALTE });
  }

  addFooter(doc, orderData) {
    linie(doc, FUSS, { strich: 3 });

    let links = schreibe(doc, 'Bestellnummer', LINKS, FUSS + 14, { groesse: 9, farbe: TEXT3 });
    links = schreibe(doc, orderData.order_id, LINKS, links, { width: SPALTE - 15 });

    const trackingUrl = `https://${this.companyInfo.website}/tracking/${orderData.order_id}`;
    let rechts = schreibe(doc, 'Verfolgen Sie Ihre Bestellung', MITTE, FUSS + 14, { groesse: 9, farbe: TEXT3 });
    rechts = schreibe(doc, trackingUrl, MITTE, rechts, { groesse: 9, width: SPALTE, link: trackingUrl, underline: true });

    // Rechtliche Hinweise
    schreibe(doc, [
      'Vielen Dank für Ihren Einkauf!',
      `Diese Rechnung dient als Kaufbeleg und ist 10 Jahre aufzubewahren. ${this.smallBusinessNote}`,
      `Erstellt am ${new Date().toLocaleString('de-DE')} | ${this.companyInfo.name} | ${this.companyInfo.website}`
    ].join('\n'), LINKS, Math.max(links, rechts) + 12, { groesse: 8, farbe: TEXT3, width: RECHTS - LINKS });
  }

  getPaymentMethodText(method) {
    const methods = {
      'card': 'Kreditkarte',
      'paypal': 'PayPal',
      'sepa': 'SEPA-Lastschrift',
      'sofort': 'Sofortüberweisung',
      'invoice': 'Rechnung',
      'cash': 'Barzahlung'
    };
    return methods[method] || method || 'Unbekannt';
  }

  getPaymentStatusText(status) {
    const statuses = {
      'pending': 'Ausstehend',
      'processing': 'In Bearbeitung',
      'completed': 'Bezahlt',
      'paid': 'Bezahlt', // so meldet es der Stripe-Webhook
      'failed': 'Fehlgeschlagen',
      'refunded': 'Erstattet',
      'cancelled': 'Storniert'
    };
    return statuses[status] || status || 'Unbekannt';
  }

  // HTML-Version für E-Mail
  generateHTMLReceipt(orderData) {
    const c = this.aussteller(orderData);
    const datum = new Date(orderData.created_at);
    const a = this.parseAddress(orderData.billing_address || orderData.shipping_address);
    const empfaenger = [orderData.customer_name, ...(a ? [a.street, a.line2, `${a.zip} ${a.city}`.trim(), a.country] : [])]
      .filter(Boolean).map((z) => escHtml(z)).join('<br>');
    const klein = (html) => `<span style="color:${TEXT3};font-size:14px;">${html}</span>`;
    const trackingUrl = `https://${c.website}/tracking/${orderData.order_id}`;

    const summen = [['Zwischensumme', betrag(orderData.subtotal)]];
    if (orderData.shipping_cost > 0) summen.push(['Versandkosten', betrag(orderData.shipping_cost)]);

    return rahmen({
      title: 'Rechnung',
      bodyHtml:
        `<p style="margin:0 0 24px;">${escHtml(c.name)}<br>` +
        klein(`${c.owner ? `${c.ownerLabel}: ${escHtml(c.owner)}<br>` : ''}${escHtml(c.address)}, ${escHtml(c.city)}<br>` +
          `${c.phone ? `Tel: ${escHtml(c.phone)}<br>` : ''}E-Mail: ${escHtml(c.email)}` +
          `${c.taxNumber ? `<br>Steuernummer: ${escHtml(c.taxNumber)}` : ''}`) + '</p>' +
        felder([
          ['Rechnungs-Nr', escHtml(orderData.receipt_number)],
          ['Bestell-Nr', escHtml(orderData.order_id)],
          ['Datum', datum.toLocaleDateString('de-DE')],
          ['Zeit', datum.toLocaleTimeString('de-DE')]
        ]) +
        abschnitt('Rechnungsempfänger') +
        `<p style="margin:0;">${empfaenger}<br>E-Mail: ${escHtml(orderData.customer_email)}` +
        `${orderData.customer_phone ? `<br>Telefon: ${escHtml(orderData.customer_phone)}` : ''}</p>` +
        abschnitt('Bestellte Artikel') +
        posten([
          [klein('Artikel'), klein('Gesamt')],
          ...orderData.items.map((item, index) => [
            `${escHtml(item.product_name)}<br>` + klein(
              `Pos&nbsp;${index + 1} · Farbe&nbsp;${escHtml(item.color || '-')} · Menge&nbsp;${escHtml(item.quantity)} · Einzelpreis&nbsp;${betrag(item.unit_price)}` +
              (item.product_sku ? `<br>SKU: ${escHtml(item.product_sku)}` : '')),
            betrag(item.total_price)
          ]),
          ...summen
        ], ['Gesamtbetrag', betrag(orderData.total_amount)]) +
        `<p style="${KLEIN}">${this.smallBusinessNote}</p>` +
        abschnitt('Zahlung') +
        felder([
          ['Zahlungsmethode', escHtml(this.getPaymentMethodText(orderData.payment_method))],
          ['Zahlungsstatus', escHtml(this.getPaymentStatusText(orderData.payment_status))]
        ]) +
        `<p style="margin:24px 0 0;">Vielen Dank für Ihren Einkauf!<br>Verfolgen Sie Ihre Bestellung online:<br>` +
        `<a href="${escHtml(trackingUrl)}" style="color:${TINTE};overflow-wrap:anywhere;">${escHtml(trackingUrl.replace('https://', ''))}</a></p>` +
        `<p style="${KLEIN}">Diese Rechnung dient als Kaufbeleg und ist 10 Jahre aufzubewahren. ${this.smallBusinessNote}</p>`
    });
  }
}

module.exports = ReceiptGenerator;
