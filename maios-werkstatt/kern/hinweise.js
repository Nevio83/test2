'use strict';

// Vorab-Suche: Bevor das erste Modell gefragt wird, schaut die Werkstatt selbst
// nach, welche Dateien zum Auftrag passen könnten. Kostet nichts und spart
// meistens ein bis drei Anfragen, bei 20 bis 50 Gratis-Anfragen am Tag und
// bei 10 Wörtern je Sekunde auf dem Laptop ist das viel.

const { KARTE, worte, glatt } = require('./wissen');
const { regelnZu, alsZeile, zusatzHinweis, cssRegeln } = require('./stellen');

// Wörter, mit denen Leute Stellen der Seite beschreiben, auf die Landkarte gelegt.
const GEMEINT = [
  [/\b(knopf|knoepfe|button|farbe|farben|schrift|kopf|header|navigation|menue|fuss|footer|logo|leiste)\b/, 'Look aller Kundenseiten'],
  [/\b(startseite|homepage|hauptseite|highlights|tipp des tages|sortiment|regal)\b/, 'Startseite'],
  [/\b(produktseite|produktseiten|kaufbereich|merkmale|auf einen blick)\b/, 'Produktseite'],
  [/\b(galerie|produktbild|produktbilder|lupe|foto|fotos)\b/, 'Produktbilder'],
  [/\b(farbauswahl|farbwahl|variante|varianten)\b/, 'Farbauswahl'],
  [/\b(preis|preise|lieferzeit|lieferbar|ausverkauft|produktdaten)\b/, 'Produktdaten'],
  [/\b(warenkorb|einkaufswagen|korb)\b/, 'Warenkorb-Seite'],
  [/\b(produktkarte|produktkarten|karte|karten|kachel|kacheln)\b/, 'Produktkarten'],
  [/\b(suche|suchfeld|suchen)\b/, 'Suche'],
  [/\b(geschenk|geschenke|geschenkefinder|anlass|anlaesse|vergleich|vergleichen)\b/, 'Anlässe'],
  [/\b(wunschliste|merkzettel|herz)\b/, 'Wunschliste'],
  [/\b(danke|dankeseite|bestellbestaetigung)\b/, 'Danke-Seite'],
  [/\b(sendungsverfolgung|tracking)\b/, 'Sendungsverfolgung'],
  [/\b(versand|retoure|retouren|kontakt|impressum|agb|datenschutz|widerruf|faq|infoseite)\b/, 'Versand, Retouren'],
  [/\b(gutschein|gutscheine|rabattcode)\b/, 'Gutscheine'],
  [/\b(newsletter|anmeldefenster)\b/, 'Newsletter'],
  [/\b(cookie|cookies|einwilligung)\b/, 'Cookie-Banner'],
  [/\b(nach oben|einblenden)\b/, 'Nach oben'],
  [/\b(bewertung|bewertungen|sterne)\b/, 'Kundenbewertungen'],
  [/\b(server|schnittstelle|api|kasse|checkout|bestellung|bestellungen)\b/, 'Server'],
  [/\b(mail|mails|email|beleg|rechnung)\b/, 'Mails'],
  [/\b(admin|dashboard)\b/, 'Admin-Seiten'],
  [/\b(test|tests|pruefung|pruefungen|lint)\b/, 'Tests']
];

function kartenZeilen(text) {
  const t = glatt(text), namen = GEMEINT.filter(([r]) => r.test(t)).map(([, n]) => n);
  return KARTE.filter(([was]) => namen.some((n) => was.startsWith(n))).map(([was, wo]) => `${was}: ${wo}`);
}

const inAnfuehrung = (t) => [...t.matchAll(/[„"“»]([^„"“”«»\n]{3,90})[“”"«]|'([^'\n]{3,90})'|`([^`\n]{2,90})`/g)].map((m) => (m[1] || m[2] || m[3]).trim());
const dateinamen = (t) => [...new Set([...t.matchAll(/(?:^|[\s("'`„])((?:[\w.-]+\/)*[\w.-]+\.(?:js|mjs|css|html|json|md|py|ya?ml|txt|csv))\b/g)].map((m) => m[1]))];
const kennungen = (t) => [...new Set([...t.matchAll(/(?:^|[\s("'`„])((?:\.|#|--)[a-z][\w-]{2,}|[a-z]+[A-Z]\w{2,}|[a-z]\w*\(\))/g)].map((m) => m[1].replace(/\(\)$/, '')))];

// Vom sichtbaren Text zum Aussehen: „In den Warenkorb“ steht in home.js, wie
// der Knopf aussieht, entscheidet marke.css. Diesen Sprung schaffen kleine
// Modelle selten allein, darum geht ihn die Werkstatt vorher selbst: Klassen
// rund um die Fundstelle sammeln und die passenden CSS-Zeilen dazulegen.
async function spur(text, projekt, hoechstens = 6, auftrag = '') {
  const ohneUmlaut = (w) => w.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u'); // Knopf, Knöpfe
  const gesagt = worte(auftrag).filter((w) => w.length > 3).map(ohneUmlaut);
  // „Produktkarten“ und „Knopf“ im Auftrag sprechen für .m-karte-knoepfe.
  const passt = (k) => ohneUmlaut(glatt(k)).split(/[-_]/).filter((t) => t.length > 3 && gesagt.some((w) => w.includes(t.slice(0, 5)) || t.includes(w.slice(0, 5)))).length;
  const r = await projekt.suche({ text, max: 14, jeDatei: 2 });
  const klassen = new Map(); const orte = [];
  for (const d of r.treffer) {
    if (projekt.rang(d.datei) > 3 || !/\.(js|mjs|html?)$/.test(d.datei)) continue;
    let z; try { z = projekt.leseGanz(d.datei).text.split(/\r?\n/); } catch { continue; }
    for (const t of d.zeilen) {
      if (orte.length < 5) orte.push(`${d.datei}:${t.zeile}`);
      if (orte.length > 3) continue;
      for (let i = Math.max(0, t.zeile - 7); i < Math.min(z.length, t.zeile + 3); i++) {
        for (const m of z[i].matchAll(/class(?:Name)?\s*=\s*\\?["'`]([^"'`]+)/g)) {
          for (const k of m[1].split(/\s+/)) if (/^[a-z][\w-]{2,}$/i.test(k) && !/^bi-?|nur-vorlesen|sr-only|visually-hidden/.test(k)) klassen.set(k, Math.min(klassen.get(k) || 99, Math.abs(i + 1 - t.zeile)));
        }
      }
    }
  }
  const reihe = [...klassen].sort((x, y) => (x[1] - 5 * passt(x[0])) - (y[1] - 5 * passt(y[0]))).slice(0, 3).map(([k]) => k);
  const css = [], blaetter = (await projekt.liste()).filter((d) => /\.css$/.test(d) && projekt.rang(d) <= 3);
  reihe.forEach((k, nr) => {
    const wie = new RegExp(`\\.${k}(?![\\w-])`), hier = [];
    for (const d of blaetter) {
      let z; try { z = projekt.leseGanz(d).text.split(/\r?\n/); } catch { continue; }
      z.forEach((t, i) => { if (wie.test(t) && t.includes('{') && !/:(hover|focus|active|disabled|before|after|visited)/.test(t)) hier.push({ e: `${d}:${i + 1}  ${t.trim().slice(0, 210)}`, at: (/^\s*@/.test(t) ? 1 : 0) + (/:not\(/.test(t) ? 2 : 0) + (d === 'marke.css' || orte.some((o) => o.split('/')[0].split('.')[0] === d.split('/')[0].split('.')[0]) ? 0 : 1) }); });
    }
    hier.sort((x, y) => x.at - y.at);
    for (const { e } of hier.slice(0, nr ? 2 : 4)) if (!css.includes(e) && css.length < hoechstens) css.push(e);
  });
  return { orte, css };
}
// Wortanfänge: „fetter“, „heller“ und „Knöpfe“ zählen wie „fett“, „hell“ und „Knopf“.
const GESTALTUNG = /\b(farb|hoeher|hoch|hoehe|niedrig|flacher|breit|schmal|groess|gross|klein|abst(?:and|aend)|zeilenabst|rand|raend|rahmen|schrift|fett|duenn|rund|ecke|mittig|links|rechts|zentrier|knopf|knoepf|button|aussehen|look|schoen|huebsch|hell|dunk|hintergrund|kontrast|pixel|px\b|handy|mobil|umbruch|ueberlapp|verdeckt|sichtbar|ausblend|einblend|versteck|animation|schatten|linie|unterstrich|platz)/;

// Letzte Zeile der Regel, die in dieser Zeile beginnt.
const ende = (projekt, datei, zeile) => { try { const r = cssRegeln(projekt.leseGanz(datei).text).find((x) => x.zeile === zeile); return r ? r.bis : null; } catch { return null; } };

async function hinweise({ text, projekt, produkte, umfang, stelle }) {
  const aus = []; const klein = umfang === 'klein';
  for (const d of dateinamen(text).slice(0, 4)) {
    if (projekt.gibtEs(d)) { aus.push(`File named in the request: ${projekt.aufloesen(d).rel}`); continue; }
    const n = await projekt.aehnlich(d, 3);
    if (n.length) aus.push(`"${d}" does not exist, similar: ${n.join(', ')}`);
  }
  if (projekt.istMaios && klein) for (const z of kartenZeilen(text).slice(0, 4)) aus.push(z);
  const such = [...new Set([...(stelle && stelle.text ? [stelle.text.slice(0, 60)] : []), ...inAnfuehrung(text), ...kennungen(text)])].slice(0, 4);
  const gestaltung = GESTALTUNG.test(glatt(text)), zeigt = stelle && stelle.regeln && stelle.regeln.length; let regel = zeigt ? { wahl: stelle.regeln[stelle.regeln.length - 1].wahl } : null;
  for (const s of such) {
    if (gestaltung && !zeigt && !/^[.#-]/.test(s)) {
      const w = await spur(s, projekt, klein ? 5 : 7, text).catch(() => null);
      if (w && w.orte.length && w.css.length) { aus.push(`"${s}" is written in ${w.orte.join(', ')}. CSS rules near it:\n    ${w.css.join('\n    ')}`); const m = /^(\S+):(\d+) {2}(.+?) \{/.exec(w.css[0]); if (m && !regel) regel = { wahl: m[3], datei: m[1], bis: ende(projekt, m[1], Number(m[2])) }; continue; }
    }
    let r; try { r = await projekt.suche({ text: s, max: klein ? 5 : 9, jeDatei: 2 }); } catch { continue; }
    if (!r.gesamt) continue;
    aus.push(`Search "${s}" (${r.gesamt} matches): ${r.treffer.slice(0, klein ? 3 : 6).map((d) => `${d.datei}:${d.zeilen.map((z) => z.zeile).join(',')}${d.gleich ? ` (+${d.gleich} similar)` : ''}`).join('; ')}`);
  }
  if (gestaltung) {
    if (!regel) {
      const r = await regelnZu(text, projekt, klein ? 3 : 5).catch(() => []);
      // Die beste Regel ganz: dann lässt sie sich ohne Nachlesen abschreiben.
      if (r.length) { aus.push(`CSS rules that fit the words of the request, best first (file:line):\n    ${r.map((x, i) => alsZeile(x, i ? 200 : 900)).join('\n    ')}`); regel = r[0]; }
    }
    const h = await zusatzHinweis(text, projekt, regel).catch(() => null); if (h) aus.push(h);
  }
  if (produkte && projekt.istMaios) {
    // Nur Produkte, deren Name wirklich im Auftrag steckt.
    const w = new Set(worte(text));
    const p = produkte.liste.filter((x) => {
      const n = worte(x.name).filter((y) => y.length > 4 && !/^(elektrisch|digital|faltbar|magnetisch|display|kabellos)/.test(y));
      return n.some((y) => y.length > 5 && [...w].some((z) => z === y || (z.length > 7 && y.length > 7 && (y.includes(z) || z.includes(y)))));
    }).slice(0, 3);
    for (const x of p) aus.push(`Product: ${produkte.zeile(x)}`);
  }
  return aus;
}

module.exports = { hinweise, spur, kartenZeilen, inAnfuehrung, dateinamen };
