/**
 * Look aller Mails und des HTML-Belegs (DESIGN.md).
 *
 * Mailprogramme kennen weder CSS-Variablen noch sicher eigene Schriften: deshalb
 * feste Werte, Tabellen und Helvetica/Arial als Ersatz fuer Chivo.
 */
const TINTE = '#17191C', TEXT2 = '#474B52', TEXT3 = '#5F636A', LINIE = '#DEDDD8', GRUND = '#F3F1EA', AKZENT = '#B83A0B';
const SCHRIFT = "Chivo,'Helvetica Neue',Helvetica,Arial,sans-serif";
const MONO = "'Chivo Mono',Consolas,Menlo,'Courier New',monospace";
const TABELLE = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">';
const ZELLE = `padding:10px 16px 10px 0;border-bottom:1px solid ${LINIE};vertical-align:top;`;
const WERT = `padding:10px 0;border-bottom:1px solid ${LINIE};vertical-align:top;white-space:nowrap;`;
const KLEIN = `margin:24px 0 0;color:${TEXT2};font-size:14px;line-height:1.45;`;

// Name, Adresse und Produktnamen stammen aus Kundeneingaben (Stripe-Kasse) und
// gehoeren als Text, nicht als HTML in die Mail.
const escHtml = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Feste Auswahl, weil die Waehrung aus dem Browser kommen kann: ein unbekanntes
// Kuerzel wuerde toLocaleString abbrechen und damit den ganzen Versandlauf.
const betrag = (n, waehrung) => Number(n || 0).toLocaleString('de-DE', {
  style: 'currency', currency: ['USD', 'GBP', 'CHF'].includes(waehrung) ? waehrung : 'EUR'
});

/** Produktname mit Farbe. Aus dem Warenkorb kommt er meist schon als „Name (Farbe)“, dann bleibt er so. */
const artikelName = ({ product_name, color }) =>
  color && !String(product_name).endsWith(`(${color})`) ? `${product_name} (${color})` : String(product_name);

/** Abschnittstitel unter einer gestrichelten Linie, wie im Shop. */
const abschnitt = (text) =>
  `<h2 style="margin:32px 0 8px;padding:24px 0 0;border-top:1px dashed ${TINTE};font-size:18px;font-weight:500;line-height:1.3;">${text}</h2>`;

/** Beschriftung links, Wert daneben. Die Werte muessen schon escapet sein. */
const felder = (paare) => TABELLE + paare.map(([name, wert]) =>
  `<tr><td style="${ZELLE}color:${TEXT3};font:13px/1.4 ${MONO};white-space:nowrap;">${name}</td>` +
  `<td width="99%" style="padding:8px 0;border-bottom:1px solid ${LINIE};overflow-wrap:anywhere;">${wert}</td></tr>`).join('') + '</table>';

/** Text links, Betrag oder Link rechts; optional darunter die Summe. Die Texte muessen schon escapet sein. */
const posten = (zeilen, summe) => TABELLE + zeilen.map(([name, wert]) =>
  `<tr><td style="${ZELLE}">${name}</td><td align="right" style="${WERT}">${wert}</td></tr>`).join('') +
  (summe ? `<tr><td style="padding:12px 16px 0 0;">${summe[0]}</td>` +
    `<td align="right" style="padding:12px 0 0;font-size:20px;font-weight:500;white-space:nowrap;">${summe[1]}</td></tr>` : '') + '</table>';

/** Der eine Hauptknopf einer Mail. Als Tabelle, weil Outlook bei Links keinen Innenabstand kennt. */
const knopf = (link, text) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0;"><tr>` +
  `<td bgcolor="${AKZENT}" style="border-radius:4px;background-color:${AKZENT};">` +
  `<a href="${escHtml(link)}" style="display:inline-block;padding:14px 20px;color:#FFFFFF;font:500 16px/20px ${SCHRIFT};text-decoration:none;">${text}</a>` +
  `</td></tr></table>`;

/**
 * Rahmen: Packpapier, Wortmarke, weisse Karte.
 * bodyHtml = fertiger Inhalt, unsubscribeUrl = Pflicht-Abmeldelink im Fuss (Newsletter).
 * Die Ersatztabelle im <!--[if mso]> braucht nur Outlook, das kennt kein max-width.
 */
const rahmen = ({ title, bodyHtml, unsubscribeUrl }) => `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light">
<style>h2{margin:0 0 12px;font-size:22px;font-weight:500;line-height:1.25;}a{color:${TINTE};}</style>
</head>
<body style="margin:0;padding:0;background-color:${GRUND};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${GRUND}" style="background-color:${GRUND};">
<tr><td align="center" style="padding:24px 12px 32px;">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;color:${TINTE};font-family:${SCHRIFT};font-size:16px;line-height:1.5;text-align:left;">
<tr><td style="padding:0 0 16px;"><img src="https://maiosshop.com/images/wortmarke.png" width="129" height="35" alt="Maios" style="display:block;border:0;color:${TINTE};font:500 22px/35px ${SCHRIFT};"></td></tr>
<tr><td bgcolor="#FFFFFF" style="padding:32px 24px;background-color:#FFFFFF;border:1px solid ${LINIE};border-radius:4px;">
${title ? `<h1 style="margin:0 0 16px;font-size:24px;font-weight:500;line-height:1.2;">${title}</h1>` : ''}${bodyHtml}
</td></tr>
<tr><td style="padding:16px 0 0;color:${TEXT3};font-size:13px;line-height:1.5;">
Maios Shop · <a href="https://maiosshop.com" style="color:${TINTE};">maiosshop.com</a><br>
Maios Shop Michelhans GbR · Gesellschafter: Noah Michelhans, Nevio Michelhans<br>Oberer Burggarten 12, 69221 Dossenheim
${unsubscribeUrl ? `<br>Du erhältst diese E-Mail, weil du den Maios-Newsletter abonniert hast.<br>
<a href="${unsubscribeUrl}" style="display:inline-block;padding:12px 0;color:${TINTE};">Vom Newsletter abmelden</a>` : ''}
</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>
</table>
</body>
</html>`;

module.exports = { TINTE, TEXT2, TEXT3, LINIE, KLEIN, escHtml, betrag, artikelName, abschnitt, felder, posten, knopf, rahmen };
