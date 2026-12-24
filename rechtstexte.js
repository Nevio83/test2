/**
 * AGB, Widerrufsbelehrung, Muster-Widerrufsformular und EU-Hinweis für die Bestellbestätigung.
 *
 * Wer kauft, muss diese Texte mit der Bestätigung bekommen und behalten können
 * (§ 312f BGB). Sie stehen nur einmal im Projekt, auf infos/agb.html und
 * infos/widerruf.html, und werden beim Start von dort gelesen: So können Seite
 * und Mail nicht auseinanderlaufen. Fehlt ein Abschnitt, startet der Server
 * nicht; das fällt in Tests und Startprüfung auf, bevor ausgerollt wird.
 */
const fs = require('fs');
const path = require('path');
const { TEXT2, abschnitt } = require('./mail-look');

// Mailprogramme kennen die Klassen der Seiten nicht, deshalb feste Abstände je Element
const STIL = {
  h2: 'margin:24px 0 4px;font-size:15px;font-weight:500;line-height:1.4;',
  h3: 'margin:16px 0 4px;font-size:14px;font-weight:500;line-height:1.4;',
  p: 'margin:0 0 12px;',
  ul: 'margin:0 0 12px;padding-left:20px;',
  ol: 'margin:0 0 12px;padding-left:20px;'
};

/** Abschnitte einer Infoseite als Mail-HTML: alle, oder nur der mit dieser id (dann ohne seine Überschrift). */
function ausSeite(datei, id) {
  const html = fs.readFileSync(path.join(__dirname, 'infos', datei), 'utf8');
  const alle = html.match(/<section class="info-abschnitt[^>]*>[\s\S]*?<\/section>/g) || [];
  const teile = id ? alle.filter((t) => t.includes(`id="${id}"`)).map((t) => t.replace(/<h2>[\s\S]*?<\/h2>/, '')) : alle;
  if (!teile.length) throw new Error(`Rechtstext nicht gefunden: infos/${datei}${id ? `#${id}` : ''}`);
  return teile.join('')
    .replace(/<\/?(?:section|div)\b[^>]*>/g, '')
    .replace(/<(h2|h3|p|ul|ol)\b[^>]*>/g, (_, element) => `<${element} style="${STIL[element]}">`)
    .replace(/<a\b[^>]*\bhref="([^"]+)"[^>]*>/g, (_, ziel) => `<a href="${new URL(ziel, `https://maiosshop.com/infos/${datei}`).href}">`)
    .replace(/\s*\n\s*/g, ' ');
}

const RECHTSTEXTE =
  `<div style="color:${TEXT2};font-size:14px;line-height:1.5;">` +
  abschnitt('Widerrufsbelehrung') + ausSeite('widerruf.html', 'belehrung') +
  abschnitt('Muster-Widerrufsformular') + ausSeite('widerruf.html', 'muster') +
  abschnitt('Allgemeine Geschäftsbedingungen') + ausSeite('agb.html') +
  '</div>';

// Hinweis der EU zur Gewährleistung, muss mit in die Bestätigung. Er steckt als Bild in der Mail, damit er mit ihr
// aufgehoben wird; ein Link allein reicht dafür nicht. Die Datei ist die Vorlage der EU und geht unverändert raus.
const EU_HINWEIS = {
  html:
    abschnitt('Deine gesetzlichen Gewährleistungsrechte') +
    '<p style="margin:0 0 12px;"><img src="cid:gewaehrleistung" width="552" alt="Hinweis der EU: mindestens zwei Jahre gesetzliche Gewährleistung." style="display:block;width:100%;max-width:552px;height:auto;border:0;"></p>' +
    `<p style="margin:0;color:${TEXT2};font-size:14px;line-height:1.5;"><a href="https://maiosshop.com/infos/gewaehrleistung.html">Größer ansehen und als Text lesen</a><br>` +
    'Mehr dazu: <a href="https://europa.eu/youreurope/garantien">europa.eu/youreurope/garantien</a></p>',
  anhang: {
    filename: 'gesetzliche-gewaehrleistung.jpg',
    content: fs.readFileSync(path.join(__dirname, 'images', 'eu-gewaehrleistung-de.jpg')).toString('base64'),
    contentType: 'image/jpeg',
    contentId: 'gewaehrleistung'
  }
};

module.exports = { RECHTSTEXTE, EU_HINWEIS, ausSeite };
