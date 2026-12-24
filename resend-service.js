const { Resend } = require('resend');
const fs = require('fs');
require('dotenv').config();
const { TINTE, TEXT2, KLEIN, escHtml, betrag, artikelName, abschnitt, felder, posten, knopf, rahmen } = require('./mail-look');
const { steuerHinweis } = require('./mwst');
const { RECHTSTEXTE, EU_HINWEIS } = require('./rechtstexte');
const PRODUKTE = require('./products.json');

const SHOP = (process.env.SITE_URL || 'https://maiosshop.com').replace(/\/+$/, '');
const BETRIEB = 'maioscorporation@gmail.com';
const LAENDER = new Intl.DisplayNames(['de'], { type: 'region' });

/** Stripe liefert die Adresse als JSON-Text. In der Mail stehen Zeilen, keine Klammern. */
function adresse(roh, name) {
  let a = roh;
  if (typeof roh === 'string') {
    try { a = JSON.parse(roh); } catch (e) { a = null; }
  }
  if (!a || typeof a !== 'object') return escHtml(roh).replace(/\n/g, '<br>');
  const ort = [a.zip || a.postal_code || a.postalCode, a.city].filter(Boolean).join(' ');
  const land = /^[A-Z]{2}$/.test(a.country) ? LAENDER.of(a.country) : a.country;
  return [a.name || name, a.street || a.line1, a.line2, ort, a.state, land].filter(Boolean).map(escHtml).join('<br>');
}

const produkt = (artikel) => PRODUKTE.find((p) => Number(p.id) === Number(artikel.product_id));

/** Lieferzeit laut products.json. Sie steht bei jedem Artikel, weil sie sich unterscheidet. */
function lieferzeit(artikel) {
  const zeit = produkt(artikel)?.shippingTime;
  return zeit && `Lieferzeit ${zeit.replace(/(\d)-(\d)/, '$1–$2')}`;
}

class ResendService {
  constructor() {
    this.apiKey = process.env.RESEND_API_KEY;
    this.fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
    this.fromName = process.env.RESEND_FROM_NAME || 'Maios Shop';
    
    if (!this.apiKey) {
      console.warn('⚠️ Resend nicht konfiguriert - E-Mails werden nicht gesendet');
      return;
    }
    
    this.resend = new Resend(this.apiKey);
    console.log('✅ Resend E-Mail-Service initialisiert');
  }

  /**
   * Bestellbestätigung. Mit ihr nimmt der Shop die Bestellung an (AGB § 2), deshalb
   * stehen darin alle Bestelldaten und dahinter die vollständigen Rechtstexte.
   */
  generateOrderConfirmationHTML(orderData) {
    const nummer = encodeURIComponent(orderData.order_id);
    return rahmen({
      title: 'Vielen Dank für deine Bestellung!',
      bodyHtml:
        `<p style="margin:0 0 24px;">Hallo${orderData.customer_name ? ` ${escHtml(orderData.customer_name)}` : ''},<br><br>` +
        `deine Zahlung ist angekommen. Mit dieser E-Mail bestätigen wir deine Bestellung und nehmen sie an.</p>` +
        felder([
          ['Bestellnummer', escHtml(orderData.order_id)],
          ['Rechnungs-Nr', escHtml(orderData.receipt_number)],
          ['Datum', new Date(orderData.created_at).toLocaleDateString('de-DE', { timeZone: 'Europe/Berlin' })]
        ]) +
        abschnitt('Deine Artikel') +
        this.artikelListe(orderData, (item) => [produkt(item)?.description, lieferzeit(item)]) +
        `<p style="${KLEIN}margin-top:8px;">${steuerHinweis(orderData)}<br>` +
        `${orderData.shipping_cost > 0 ? `Versand: ${betrag(orderData.shipping_cost)}` : 'Versand kostenlos'}, vollständig bezahlt</p>` +
        abschnitt('Lieferadresse') +
        `<p style="margin:0;">${adresse(orderData.shipping_address, orderData.shipping_name || orderData.customer_name)}</p>` +
        knopf(`${SHOP}/tracking.html?order=${nummer}`, 'Bestellung verfolgen') +
        `<p style="${KLEIN}">Die Rechnung kommt in einer eigenen E-Mail. Stimmt etwas nicht oder hast du eine Frage, antworte einfach auf diese E-Mail. ` +
        `Widerrufen kannst du <a href="${SHOP}/infos/widerruf.html?order=${nummer}">hier online</a>.<br>Dein Maios Shop Team</p>` +
        EU_HINWEIS.html +
        RECHTSTEXTE
    });
  }

  /** Artikel und Gesamtbetrag. zusatz = kleine Zeilen unter dem Namen: Beschreibung und Lieferzeit für den Kunden, SKU für den Betrieb. */
  artikelListe(orderData, zusatz) {
    return posten(
      orderData.items.map((item) => [
        `${escHtml(artikelName(item))} <span style="color:${TEXT2};white-space:nowrap;">× ${escHtml(item.quantity)}</span>` +
        zusatz(item).filter(Boolean).map((zeile) => `<br><span style="color:${TEXT2};font-size:14px;">${escHtml(zeile)}</span>`).join(''),
        betrag(item.total_price)
      ]),
      ['Gesamtbetrag', betrag(orderData.total_amount)]
    );
  }

  /**
   * Sende Bestellbestätigung an Kunden.
   * einmalig: Stellt Stripe dieselbe Zahlung noch einmal zu, geht die Mail nicht doppelt raus
   * (Resend merkt sich den Schlüssel 24 Stunden). Ohne die Angabe, zum Beispiel beim erneuten
   * Senden aus dem Admin-Bereich, geht sie immer raus.
   */
  async sendOrderConfirmation(orderData, { einmalig = false } = {}) {
    try {
      if (!this.resend) {
        console.warn('⚠️ Resend nicht initialisiert');
        return { success: false, error: 'Resend not configured' };
      }

      const html = this.generateOrderConfirmationHTML(orderData);

      const { data, error } = await this.resend.emails.send({
        from: `${this.fromName} <${this.fromEmail}>`,
        to: [orderData.customer_email],
        replyTo: BETRIEB,
        subject: `Deine Bestellbestätigung ${orderData.order_id}`,
        html: html,
        attachments: [EU_HINWEIS.anhang],
        headers: {
          'X-Entity-Ref-ID': orderData.order_id
        }
      }, einmalig ? { idempotencyKey: `bestellbestaetigung/${orderData.order_id}` } : {});

      if (error) {
        console.error('❌ Resend lehnte Bestellbestätigung ab:', error.message);
        return { success: false, error: error.message };
      }

      console.log('✅ Bestellbestätigung gesendet:', orderData.order_id);
      return { success: true, messageId: data && data.id };
    } catch (error) {
      console.error('❌ Resend Fehler:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * „Neue Bestellung“ an den Betrieb. Der Stripe-Webhook gibt mit, was bis dahin geschehen ist:
   * bestaetigung = Ergebnis der Mail an den Kunden, rechnung = Link zur Stripe-Rechnung oder null,
   * cj = ist die Bestellung bei CJ überhaupt möglich.
   */
  async sendAdminNotification(orderData, { bestaetigung, rechnung, cj } = {}) {
    try {
      if (!this.resend) {
        return { success: false, error: 'Resend not configured' };
      }

      const offen = [
        bestaetigung && !bestaetigung.success &&
          `Die Bestellbestätigung an den Kunden ging nicht raus (${escHtml(bestaetigung.error)}). ` +
          'Bitte öffne die Bestellung im Admin-Bereich und klicke auf „Kassenbon erneut senden“.',
        rechnung === null && 'Die Rechnung wurde nicht erstellt. Bitte sieh bei Stripe nach.',
        cj === false && 'CJ ist nicht verbunden. Bitte bestelle dort von Hand.'
      ].filter(Boolean);

      const html = rahmen({
        title: 'Neue Bestellung erhalten!',
        bodyHtml:
          (offen.length ? `<p style="margin:0 0 8px;font-weight:500;">Bitte erledigen:</p><ul style="margin:0 0 24px;padding-left:20px;">${offen.map((s) => `<li>${s}</li>`).join('')}</ul>` : '') +
          felder([
            ['Bestellnummer', escHtml(orderData.order_id)],
            ['Kunde', `${escHtml(orderData.customer_name)} (${escHtml(orderData.customer_email)})`],
            ...(rechnung ? [['Rechnung', `${escHtml(orderData.receipt_number)}, <a href="${escHtml(rechnung)}">bei Stripe ansehen</a>`]] : [])
          ]) +
          abschnitt('Artikel') +
          this.artikelListe(orderData, (item) => [item.product_sku && `SKU ${item.product_sku}`]) +
          abschnitt('Lieferadresse') +
          `<p style="margin:0;">${adresse(orderData.shipping_address, orderData.shipping_name || orderData.customer_name)}</p>` +
          knopf(`${SHOP}/a29715347575/orders.html`, 'Bestellungen öffnen') +
          `<p style="${KLEIN}">Eine Antwort auf diese E-Mail geht an den Kunden.` +
          `${cj ? ' Bei CJ bestellt der Shop selbst; ist dort etwas zu tun, kommt eine eigene E-Mail.' : ''}</p>`
      });

      const { data, error } = await this.resend.emails.send({
        from: `${this.fromName} <${this.fromEmail}>`,
        to: [BETRIEB],
        replyTo: orderData.customer_email,
        subject: `🛒 Neue Bestellung: ${orderData.order_id}`,
        html: html
      });

      if (error) {
        console.error('❌ Resend lehnte Admin-Benachrichtigung ab:', error.message);
        return { success: false, error: error.message };
      }

      console.log('✅ Admin-Benachrichtigung gesendet');
      return { success: true, messageId: data && data.id };
    } catch (error) {
      console.error('❌ Admin-Benachrichtigung Fehler:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Generische E-Mail senden
   */
  async sendEmail({ to, subject, html, text, replyTo, attachments, headers }) {
    try {
      if (!this.resend) {
        console.warn('⚠️ Resend nicht initialisiert');
        return { success: false, error: 'Resend not configured' };
      }

      const emailData = {
        from: `${this.fromName} <${this.fromEmail}>`,
        to: Array.isArray(to) ? to : [to],
        subject: subject,
        // Schlichte Inhalte (Widerruf, Kontakt, Meldungen) bekommen denselben Rahmen,
        // fertige Dokumente bleiben, wie sie sind.
        html: html && !/<html[\s>]/i.test(html) ? rahmen({ bodyHtml: html }) : html
      };

      if (text) {
        emailData.text = text;
      }

      if (replyTo) {
        emailData.replyTo = replyTo;
      }

      if (Array.isArray(attachments) && attachments.length) {
        emailData.attachments = attachments;
      }

      if (headers && typeof headers === 'object') {
        emailData.headers = headers;
      }

      const { data, error } = await this.resend.emails.send(emailData);

      if (error) {
        console.error('❌ Resend lehnte E-Mail ab an', to, '→', error.message);
        return { success: false, error: error.message };
      }

      console.log('✅ E-Mail gesendet an:', to);
      return { success: true, messageId: data && data.id };
    } catch (error) {
      console.error('❌ Resend Fehler:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Revisionssichere Archiv-Kopie des Belegs (GoBD: 8 Jahre aufbewahren).
   * Da Renders Dateisystem fluechtig ist, wird der Beleg zusaetzlich per Mail an
   * eine Archiv-Adresse gesendet (PDF als Anhang + HTML im Body). Die Bestelldaten
   * liegen ohnehin dauerhaft in Neon -> der Beleg ist jederzeit reproduzierbar.
   */
  async sendReceiptArchive(orderData, pdfPath, html) {
    try {
      if (!this.resend) {
        console.warn('⚠️ Resend nicht initialisiert - Beleg nicht archiviert');
        return { success: false, error: 'Resend not configured' };
      }
      const archiveTo = process.env.RECEIPT_ARCHIVE_EMAIL || 'maioscorporation@gmail.com';

      const attachments = [];
      if (pdfPath && fs.existsSync(pdfPath)) {
        attachments.push({
          filename: `Rechnung_${orderData.receipt_number}.pdf`,
          content: fs.readFileSync(pdfPath).toString('base64')
        });
      }

      const { data, error } = await this.resend.emails.send({
        from: `${this.fromName} <${this.fromEmail}>`,
        to: [archiveTo],
        subject: `🗄️ Beleg-Archiv ${orderData.receipt_number} · Bestellung ${orderData.order_id}`,
        html: html || `<p>Beleg ${escHtml(orderData.receipt_number)} zur Bestellung ${escHtml(orderData.order_id)} (${escHtml(orderData.customer_email)}).</p>`,
        attachments
      });

      if (error) {
        console.error('❌ Resend lehnte Beleg-Archiv ab:', error.message);
        return { success: false, error: error.message };
      }

      console.log('🗄️  Beleg archiviert an:', archiveTo);
      return { success: true, messageId: data && data.id };
    } catch (error) {
      console.error('❌ Beleg-Archivierung Fehler:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Double-Opt-In: Bestaetigungsmail mit Klick-Link (DSGVO/UWG).
   */
  /**
   * DSGVO-Selbstauskunft/-Loeschung (Art. 15/17): Bestaetigungs-Mail mit Link.
   * Der Klick auf den Link ist zugleich der Identitaetsnachweis UND loest die
   * Aktion sofort aus (wie beim Newsletter-Opt-in) — es gibt keinen zweiten Schritt.
   */
  async sendPrivacyConfirmation(email, confirmUrl, type) {
    const isDelete = type === 'delete';
    const body =
      `<p style="margin:0;">Du hast ${isDelete ? 'eine Löschung' : 'eine Auskunft'} zu deinen bei uns gespeicherten Daten angefragt. ` +
      `Bitte bestätige das über den Button — ${isDelete ? 'danach werden deine Daten sofort gelöscht bzw. anonymisiert' : 'danach zeigen wir dir direkt eine Übersicht deiner Daten'}.</p>` +
      knopf(confirmUrl, isDelete ? 'Löschung bestätigen' : 'Auskunft anzeigen') +
      `<p style="${KLEIN}">Wenn du das nicht angefragt hast, ignoriere diese E-Mail einfach – ` +
      `ohne Klick auf den Link passiert nichts. Der Link ist 24 Stunden gültig.</p>`;
    return this.sendEmail({
      to: email,
      subject: isDelete ? 'Bitte bestätige deine Datenlöschung' : 'Bitte bestätige deine Datenauskunft',
      html: rahmen({ title: '', bodyHtml: body, unsubscribeUrl: null })
    });
  }

  async sendNewsletterConfirmation(email, confirmUrl) {
    const body =
      `<p style="margin:0;">Fast geschafft! Bitte bestätige deine Anmeldung zum Maios-Newsletter, ` +
      `damit wir dir Angebote, neue Produkte und Aktionen schicken dürfen.</p>` +
      knopf(confirmUrl, 'Anmeldung bestätigen') +
      `<p style="${KLEIN}">Wenn du dich nicht angemeldet hast, ignoriere diese E-Mail einfach – ` +
      `ohne Bestätigung passiert nichts.</p>`;
    return this.sendEmail({
      to: email,
      subject: 'Bitte bestätige deine Newsletter-Anmeldung',
      html: rahmen({ title: 'Newsletter bestätigen', bodyHtml: body, unsubscribeUrl: null })
    });
  }

  /**
   * Newsletter-Kampagne an einen Empfaenger (mit individuellem Abmeldelink).
   */
  async sendNewsletterCampaign({ to, subject, bodyHtml, unsubscribeUrl }) {
    const html = rahmen({ title: '', bodyHtml, unsubscribeUrl });
    return this.sendEmail({
      to,
      subject,
      html,
      // RFC 8058: Ein-Klick-Abmeldung -> bessere Zustellbarkeit, weniger Spam-Marker
      headers: unsubscribeUrl ? { 'List-Unsubscribe': `<${unsubscribeUrl}>` } : undefined
    });
  }

  /**
   * Warenkorb-Abbrecher-Erinnerung. Nur an Empfaenger mit aktiver Einwilligung.
   * stage 1 = erste Erinnerung, stage 2 = letzte. Enthaelt Abmeldelink + List-Unsubscribe.
   */
  async sendAbandonedCartReminder({ to, items, currency, total, cartUrl, unsubscribeUrl, stage = 1 }) {
    const zeilen = (items || []).slice(0, 8).map((it) => [
      `${escHtml(it.name)}${it.quantity > 1 ? ` <span style="color:${TEXT2};white-space:nowrap;">× ${Number(it.quantity)}</span>` : ''}`,
      betrag(it.price * (it.quantity || 1), currency)
    ]);

    const headline = stage >= 2 ? 'Letzte Erinnerung an deinen Warenkorb' : 'Du hast etwas vergessen';
    const intro = stage >= 2
      ? 'Falls du noch Interesse hast, kannst du deine Auswahl mit einem Klick abschließen:'
      : 'Du hattest dir etwas Schönes ausgesucht, aber die Bestellung noch nicht abgeschlossen. Dein Warenkorb wartet noch auf dich:';

    const body =
      `<p style="margin:0 0 16px;">${intro}</p>` +
      posten(zeilen, ['Gesamt', betrag(total, currency)]) +
      knopf(cartUrl, 'Jetzt zur Kasse') +
      `<p style="${KLEIN}">Du bekommst diese E-Mail, weil du auf der Warenkorb-Seite der Erinnerung zugestimmt hast.</p>`;

    return this.sendEmail({
      to,
      subject: stage >= 2
        ? 'Dein Warenkorb wartet noch – letzte Erinnerung'
        : 'Du hast etwas in deinem Warenkorb vergessen',
      html: rahmen({ title: headline, bodyHtml: body, unsubscribeUrl }),
      headers: unsubscribeUrl ? { 'List-Unsubscribe': `<${unsubscribeUrl}>` } : undefined
    });
  }

  /**
   * Retouren-Entscheidung an den Kunden (genehmigt/abgelehnt).
   */
  async sendReturnDecision({ to, orderId, approved, refunded, note, total, currency }) {
    const body = felder([['Bestellung', escHtml(orderId)]]) +
      `<p style="margin:16px 0 0;">` + (approved
      ? (refunded
        ? `Wir haben die Rückerstattung${total ? ` über ${betrag(total, currency)}` : ''} veranlasst. Je nach Bank dauert die Gutschrift 5–10 Werktage.`
        : 'Wir kümmern uns um die Rückerstattung und melden uns mit den nächsten Schritten.')
      : `Leider können wir deine Retoure nicht genehmigen.${note ? `<br>Grund: ${escHtml(note)}<br>` : ''}` +
        ' Bei Fragen antworte einfach auf diese E-Mail.') + '</p>';
    return this.sendEmail({
      to,
      subject: approved ? `Retoure genehmigt – Bestellung ${orderId}` : `Retoure-Anfrage – Bestellung ${orderId}`,
      html: rahmen({
        title: approved ? 'Deine Retoure wurde genehmigt' : 'Deine Retoure-Anfrage', bodyHtml: body, unsubscribeUrl: null
      })
    });
  }

  /**
   * Bewertungs-Anfrage nach Kauf: bittet den Kunden, die gekauften Produkte zu
   * bewerten (Direktlinks zum Bewertungs-Widget). products = [{ name, url }].
   */
  async sendReviewRequest({ to, customerName, products, shopUrl }) {
    const zeilen = (products || []).slice(0, 8).map((p) => [
      `<span style="display:inline-block;padding:10px 0;">${escHtml(p.name)}</span>`,
      p.url ? `<a href="${escHtml(p.url)}" style="display:inline-block;padding:10px 0;color:${TINTE};">Jetzt bewerten</a>` : ''
    ]);
    const greeting = customerName ? `Hallo ${escHtml(String(customerName).split(' ')[0])},` : 'Hallo,';
    const body =
      `<p style="margin:0 0 16px;">${greeting}</p>` +
      `<p style="margin:0 0 16px;">deine Bestellung ist hoffentlich gut angekommen. Eine kurze Bewertung hilft anderen Kundinnen und Kunden sehr — es dauert nur eine Minute:</p>` +
      (zeilen.length ? posten(zeilen) : knopf(shopUrl || 'https://maiosshop.com', 'Zum Shop')) +
      `<p style="${KLEIN}">Danke, dass du bei Maios eingekauft hast!</p>`;
    return this.sendEmail({
      to,
      subject: 'Wie zufrieden bist du mit deiner Bestellung?',
      html: rahmen({ title: 'Wie zufrieden bist du?', bodyHtml: body, unsubscribeUrl: null })
    });
  }

  /**
   * Versandbestaetigung an den Kunden (Tracking-Nr + Link zur Sendungsverfolgung).
   */
  async sendShippingConfirmation({ to, customerName, orderId, trackingNumber, carrier, trackingUrl }) {
    const greeting = customerName ? `Hallo ${escHtml(String(customerName).split(' ')[0])},` : 'Hallo,';
    const body =
      `<p style="margin:0 0 16px;">${greeting}</p>` +
      `<p style="margin:0 0 16px;">gute Neuigkeiten — deine Bestellung <strong>${escHtml(orderId)}</strong> wurde verschickt.</p>` +
      (trackingNumber ? felder([['Sendungsnummer', escHtml((carrier ? carrier + ': ' : '') + trackingNumber)]]) : '') +
      (trackingUrl ? knopf(trackingUrl, 'Bestellung verfolgen') : '') +
      `<p style="${KLEIN}">Danke für deinen Einkauf bei Maios!</p>`;
    return this.sendEmail({
      to,
      subject: `Deine Bestellung ${orderId} ist unterwegs`,
      html: rahmen({ title: 'Deine Bestellung ist unterwegs', bodyHtml: body, unsubscribeUrl: null })
    });
  }

  /**
   * Test-E-Mail senden
   */
  async sendTestEmail(toEmail) {
    try {
      if (!this.resend) {
        return { success: false, error: 'Resend not configured' };
      }

      const testOrderData = {
        order_id: 'TEST-12345',
        receipt_number: 'KB-TEST-001',
        customer_name: 'Test Kunde',
        customer_email: toEmail,
        total_amount: 99.99,
        created_at: new Date().toISOString(),
        items: [
          {
            product_name: 'Test Produkt',
            color: 'Schwarz',
            quantity: 1,
            total_price: 99.99
          }
        ],
        shipping_address: 'Teststraße 1\n12345 Teststadt\nDeutschland'
      };

      const result = await this.sendOrderConfirmation(testOrderData);
      
      if (result.success) {
        return { success: true, message: 'Test-E-Mail erfolgreich gesendet!', messageId: result.messageId };
      } else {
        return { success: false, error: result.error };
      }
    } catch (error) {
      console.error('❌ Test-E-Mail Fehler:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new ResendService();
