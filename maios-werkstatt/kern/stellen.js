'use strict';

// Vom Wort zur Regel: „die Knöpfe auf den Produktkarten“ sind im Stylesheet
// .m-karte-knoepfe. Die Werkstatt liest die Regeln selbst und legt dem Modell
// die passenden Zeilen hin. Ein kleines Modell suchte am 28.12.2026 nach
// „button“, bekam 1.105 Fundstellen und fand die richtige Zeile nie; mit
// diesem Hinweis steht sie im ersten Satz.

const { glatt, worte } = require('./wissen');

// Steht an i ein Kommentar oder ein Text in Anführungszeichen, dann dahinter weiter.
function ueber(css, i) {
  if (css[i] === '/' && css[i + 1] === '*') { const e = css.indexOf('*/', i + 2); return e === -1 ? css.length : e + 2; }
  if (css[i] !== '"' && css[i] !== "'") return i;
  let k = i + 1; while (k < css.length && css[k] !== css[i]) k += css[k] === '\\' ? 2 : 1;
  return Math.min(css.length, k + 1);
}

// Kleiner Leser für CSS: Kommentare und Texte überspringen, Verschachtelung mitzählen.
function cssRegeln(css) {
  const aus = [], stapel = []; let zeile = 1, i = 0, kopf = '', kopfZeile = 0;
  const n = css.length;
  while (i < n) {
    const c = css[i];
    const e = ueber(css, i);
    if (e > i) { for (let k = i; k < e; k++) if (css[k] === '\n') zeile++; if (c !== '/') kopf += css.slice(i, e); i = e; continue; }
    if (c === '\n') zeile++;
    if (c === '{') {
      const wahl = kopf.replace(/\s+/g, ' ').trim();
      if (wahl[0] === '@' && !/^@(font-face|page|property)/.test(wahl)) stapel.push({ um: wahl });
      else {
        // Bis zur passenden Klammer: das ist der Inhalt der Regel.
        let t = 1, k = i + 1; while (k < n && t) { const u = ueber(css, k); if (u > k) { k = u; continue; } if (css[k] === '{') t++; else if (css[k] === '}') t--; k++; }
        const inhalt = css.slice(i + 1, k - 1);
        const regel = { zeile: kopfZeile || zeile, wahl, inhalt, um: stapel.map((s) => s.um) }; if (wahl) aus.push(regel);
        for (let q = i + 1; q < k; q++) if (css[q] === '\n') zeile++;
        regel.bis = zeile;
        i = k; kopf = ''; kopfZeile = 0; continue;
      }
      kopf = ''; kopfZeile = 0; i++; continue;
    }
    if (c === '}') { stapel.pop(); kopf = ''; kopfZeile = 0; i++; continue; }
    if (c === ';') { kopf = ''; kopfZeile = 0; i++; continue; }
    if (!kopfZeile && /\S/.test(c)) kopfZeile = zeile;
    kopf += c; i++;
  }
  return aus;
}

// Was jemand sagt → wie es im Stylesheet heißt.
const BEGRIFFE = [
  [/knopf|knoepf|button|taste/, /knopf|knoepf|btn|button/], [/karte|kachel/, /karte|card|kachel/], [/preis/, /preis|price/], [/bild|foto/, /foto|bild|img|image|thumb/],
  [/ueberschrift|titel|headline/, /titel|title|(^|[\s>])h[1-3]\b|-h1/], [/\bkopf\b|kopfzeile|header|navigation|menue/, /-kopf\b|header|nav\b|menue|menu/], [/\bfuss\b|footer|fusszeile/, /fuss|footer/],
  [/kaufknopf|kaufen/, /kauf|cartbtn/], [/\bnamen?\b|produktname/, /name\b/], [/kuerzlich|zuletzt angesehen/, /recent|verlauf/], [/tipp des tages/, /\.tipp/], [/merkmal|eigenschaft/, /merkmal/],
  [/leiste/, /leiste|sticky|\bbar\b/], [/warenkorb|\bkorb\b/, /korb|cart|drawer|\.d-/], [/suche|suchfeld/, /such|search/], [/menge|anzahl/, /menge|qty/], [/newsletter/, /\.mn-|newsletter|nl-|brief/],
  [/cookie|einwilligung/, /maios-cc/], [/herz|merken|wunschliste/, /merk|wish/], [/galerie|vorschaubild/, /galler|galerie|thumb/], [/regal|kategorie/, /regal|filter|chip/], [/startbild|\bheld\b|hero/, /held|hero/, 'ort'],
  [/nummer/, /-nr\b|nummer/], [/beschreibung|kurztext/, /kurz|desc|text/], [/hinweis|meldung/, /hinweis|meldung|msg|hint/], [/tabelle/, /table|tabelle|daten/], [/farbpunkt|farbwahl|farbauswahl/, /farbe|color/],
  [/formular|eingabefeld|\bfeld/, /feld|input|form/], [/fenster|popup|vollbild/, /modal|popup|fenster|overlay|fullscreen/], [/sortiment|raster|produktliste/, /karten\b|grid|raster/], [/\blink\b|verweis/, /link/], [/logo|marke\b/, /marke|logo/]
];
const FARBE = /\b(gruen|blau|rot|gelb|orange|rosa|pink|lila|violett|braun|beige|tuerkis|grau|weiss|schwarz)(e|er|es|en|em)?\b/; // „Gründe“ und „weißt du“ sind keine
const EIGENSCHAFTEN = [
  [/hoeher|hoch|hoehe|niedrig|flacher/, /(^|[;\s-])(height|padding|block-size)/], [/breit|schmal/, /(^|[;\s-])(width|padding|columns|basis)/], [/groesser|gross|groesse|kleiner|klein|schrift|fett|duenn/, /font|size|width|height/], [/abstand|platz|luft|eng/, /gap|margin|padding/],
  [/farbe|hell|dunkel|hintergrund/, /color|background|border/], [FARBE, /color|background|border/], [/rund|ecken/, /radius/], [/rand|linie|rahmen/, /border|outline/], [/mittig|mitte\b|links|rechts|zentrier/, /align|justify|text-align|place/], [/ausblenden|verstecken|einblenden|sichtbar/, /display|visibility|opacity/]
];
const DATEI = [[/startseite|homepage/, /^(startseite|home|index)/], [/produktseite/, /produkt-premium/], [/infoseite|versand|kontakt|impressum|agb/, /info\.css/], [/gutschein/, /gutschein/], [/danke|bestellbestaetigung/, /success/], [/wunschliste|merkzettel/, /wishlist/]];
// Was nur auf einer Seite anders werden soll, gehört in deren eigenes Blatt. Es lädt nach marke.css und gewinnt.
const EIGENES = [[/startseite|homepage/, 'startseite.css'], [/produktseite/, 'produkte/produkt-premium.css'], [/infoseite/, 'infos/info.css'], [/gutscheinseite/, 'gutscheine.css'], [/danke-?seite/, 'success.css']];

// Eigene Projekte haben ihr CSS oft gleich in der Seite, der Shop nicht.
async function blaetter(projekt) { await projekt.totes(); return (await projekt.liste()).filter((d) => (/\.css$/.test(d) || (!projekt.istMaios && /\.(html?|vue|svelte)$/i.test(d))) && projekt.rang(d) <= 3); }
const ALLES = /^(mache?|soll(te|en)?|sein|bitte|alles|ganzen?|insgesamt|ueberall|seite|website|webseite|etwas|viel|noch|mehr|einen?|einem|anders|anderen?|nicht|statt|lieber|ruhig|gern)$/;
function regelnIn(datei, text) {
  if (/\.css$/.test(datei)) return cssRegeln(text);
  return [...text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].flatMap((m) => { const ab = text.slice(0, m.index + m[0].indexOf('>') + 1).split('\n').length - 1; return cssRegeln(m[1]).map((r) => ({ ...r, zeile: r.zeile + ab, bis: r.bis + ab })); });
}

// Der Umbruch fürs Handy, den dieses Projekt benutzt.
async function handyGrenze(projekt) {
  for (const d of (await blaetter(projekt)).sort((a, b) => (b === 'marke.css') - (a === 'marke.css'))) {
    let t; try { t = projekt.leseGanz(d).text; } catch { continue; }
    const z = {}; for (const m of t.matchAll(/@media[^{]*\(max-width:\s*([\d.]+px)\)/g)) z[m[1]] = (z[m[1]] || 0) + 1;
    const l = Object.entries(z).sort((a, b) => b[1] - a[1]); if (l.length) return l[0][0];
  }
  return '767px';
}
const NUR_HANDY = /\b(am|auf dem|beim|fuers|im) (handy|smartphone|telefon|mobilgeraet)|\bmobil\b/;
const kurz = (t, n) => { const x = t.replace(/\s+/g, ' ').trim(); return x.length > n ? `${x.slice(0, n - 1)}…` : x; };

// „Mach den Hintergrund heller“, „die Schrift insgesamt größer“: gemeint ist, was für alles gilt.
async function grundRegeln(projekt, t) {
  const maios = projekt.istMaios; if (maios ? !/hintergrund|schrift/.test(t) || (/seite/.test(t) && !EIGENES.some(([r]) => r.test(t))) : !/hintergrund|schrift|hell|dunkel|\bseite\b/.test(t)) return [];
  const l = (maios ? ['marke.css'] : await blaetter(projekt)).flatMap((d) => regelnIn(d, projekt.leseGanz(d).text).filter((r) => !r.um.length && /^(:root|html|body)$/.test(r.wahl)).map((r) => ({ datei: d, zeile: r.zeile, bis: r.bis, wahl: r.wahl, text: r.inhalt, um: [] }))).slice(0, 4);
  return /farbe|hintergrund|hell|dunkel/.test(t) ? l : l.reverse();
}

// → [{ datei, zeile, wahl, text, um }], die besten zuerst. klassen: Die gemeinte Stelle trägt sie, das schlägt jedes Wort.
async function regelnZu(text, projekt, max = 4, klassen = []) {
  const t = glatt(text), gemeint = BEGRIFFE.filter(([r]) => r.test(t)).map(([, r]) => r), fremd = BEGRIFFE.filter(([r, , ort]) => !ort && !r.test(t)).map(([, r]) => r), eig = EIGENSCHAFTEN.filter(([r]) => r.test(t)).map(([, r]) => r), dat = DATEI.filter(([r]) => r.test(t)).map(([, r]) => r);
  const maios = projekt.istMaios, sonst = worte(text).filter((w) => w.length > 3 && !(!maios && ALLES.test(w)) && !BEGRIFFE.some(([r]) => r.test(w)) && !EIGENSCHAFTEN.some(([r]) => r.test(w))), eigene = sonst.filter((w) => w.length > (maios ? 5 : 4));
  const grund = () => (maios || !sonst.length ? grundRegeln(projekt, t) : []); // „die Schrift in der Liste“ ist nicht die der ganzen Seite
  if (!gemeint.length && !eigene.length) return grund();
  const aus = [];
  for (const d of await blaetter(projekt)) {
    let css; try { css = projekt.leseGanz(d).text; } catch { continue; }
    const datei = (dat.some((r) => r.test(d.split('/').pop())) ? 1.2 : 0) + (d === 'marke.css' ? 0.7 : 0);
    for (const r of regelnIn(d, css)) {
      if (r.um.some((u) => /hover: hover|print|reduced-motion|keyframes|supports/.test(u))) continue;
      let best = 0;
      for (const teil of r.wahl.split(',')) {
        if (/:(hover|focus|active|disabled|before|after|visited|checked|not\()|::/.test(teil)) continue;
        const w = glatt(teil), n = gemeint.filter((x) => x.test(w)).length + 0.8 * eigene.filter((x) => w.includes(x.slice(0, 7))).length + (klassen.some((k) => new RegExp(`\\.${k}(?![\\w-])`).test(teil)) ? 2 : 0);
        // Ein Name, der alles enthält (.m-karte-knoepfe), schlägt eine Kette aus dreien.
        if (n) best = Math.max(best, n * 2 + (/ueberschrift/.test(t) && /\bh1\b|-h1|titel\b/.test(w) ? 0.6 : 0) - (/(^|[\s>])(button|a|span|div|p)\b/.test(w) ? 0.3 : 0) - 0.25 * (teil.trim().split(/[\s>+~]+/).length - 1) - 0.12 * (teil.match(/[.#[]/g) || []).length
          // Wer den Namen will, meint nicht das Foto: .m-karte-foto nennt etwas, von dem keine Rede war.
          - 0.5 * Math.min(2, fremd.filter((x) => x.test(w)).length));
      }
      if (!best) continue;
      const passt = eig.some((x) => x.test(r.inhalt));
      aus.push({ datei: d, zeile: r.zeile, bis: r.bis, wahl: r.wahl, text: r.inhalt, um: r.um, punkte: best + (passt ? 1 : 0) + datei - (r.um.length ? 0.6 : 0) });
    }
  }
  aus.sort((a, b) => b.punkte - a.punkte);
  if (!aus.length || aus[0].punkte < (maios ? 2.4 : 1.4)) return gemeint.length ? [] : grund();
  return aus.filter((r) => r.punkte > aus[0].punkte - 1.3).slice(0, max);
}
const alsZeile = (r, n = 230) => `${r.datei}:${r.zeile}  ${kurz(r.wahl, 90)} { ${kurz(r.text, n)} }${r.um.length ? `   (inside ${r.um.join(' ')})` : ''}`;

// „am Handy“ und „auf der Startseite“ heißen: Die Regel für alle bleibt, eine zweite kommt dazu, am Handy
// darunter, für eine einzelne Seite in deren eigenem Blatt. Gemini, 29.12.2026: Statt der Produktnamen auf den
// Karten der Startseite wurden die unter „Kürzlich angesehen“ größer, weil deren Regel in startseite.css steht.
// Steht die Zeile fertig da, muss auch ein kleines Modell nur noch den Wert einsetzen.
async function zusatzHinweis(text, projekt, regel = null) {
  const t = glatt(text), handy = NUR_HANDY.test(t) && !(regel && regel.um && regel.um.some((u) => /max-width/.test(u)));
  const seiten = regel && regel.datei === 'marke.css' ? EIGENES.filter(([r]) => r.test(t)) : [], blatt = seiten.length === 1 && projekt.gibtEs(seiten[0][1]) ? seiten[0][1] : null;
  if (!handy && !blatt) return null;
  const kern = `${regel ? regel.wahl : 'SELECTOR'} { PROPERTY: VALUE; }`, zeile = handy ? `@media (max-width: ${await handyGrenze(projekt)}) { ${kern} }` : kern;
  const nur = [handy && 'on phones', blatt && 'on that page'].filter(Boolean).join(' and '), nach = blatt ? projekt.leseGanz(blatt).text.trimEnd().split('\n').length : regel && regel.bis;
  // Deutlich als neuer Text gekennzeichnet: Modelle suchen die Zeile sonst in der Datei.
  return nach ? `Only ${nur}: leave that rule as it is and add a NEW rule ${blatt ? `to ${blatt}, marke.css changes every page` : 'below it'}. Call insert_lines with path "${blatt || regel.datei}" and after_line ${nach}. The new text (not in the file yet, fill in property and value): ${zeile}` : `Only ${nur}: leave the existing rule as it is and add a new one below it with insert_lines, for example: ${zeile}`;
}

module.exports = { FARBE, blaetter, regelnIn, cssRegeln, regelnZu, alsZeile, zusatzHinweis, handyGrenze };
