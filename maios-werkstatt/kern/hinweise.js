'use strict';

// Vorab-Suche: Bevor das erste Modell gefragt wird, schaut die Werkstatt selbst
// nach, welche Dateien zum Auftrag passen könnten. Kostet nichts und spart
// meistens ein bis drei Anfragen, bei 20 bis 50 Gratis-Anfragen am Tag und
// bei 10 Wörtern je Sekunde auf dem Laptop ist das viel.

const { KARTE, worte, glatt } = require('./wissen');
const { FARBE, blaetter, regelnIn, regelnZu, alsZeile, zusatzHinweis } = require('./stellen');
const { umriss, rezept } = require('./umriss');
const { seitenZu, ueberschriften, abschnitt, TEXT, DAZU, GROSSE } = require('./seiten');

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

const ZITAT = /[„"“»]([^„"“”«»\n]{3,90})[“”"«]|'([^'\n]{3,90})'|`([^`\n]{2,90})`/g;
const inAnfuehrung = (t) => [...t.matchAll(ZITAT)].map((m) => (m[1] || m[2] || m[3]).trim());
const dateinamen = (t) => [...new Set([...t.matchAll(/(?:^|[\s("'`„])((?:[\w.-]+\/)*[\w.-]+\.(?:js|mjs|css|html|json|md|py|ya?ml|txt|csv))\b/g)].map((m) => m[1]))];
const kennungen = (t) => [...new Set([...t.matchAll(/(?:^|[\s("'`„])((?:\.|#|--)[a-z][\w-]{2,}|[a-z]+[A-Z]\w{2,}|[a-z]\w*\(\))/g)].map((m) => m[1].replace(/\(\)$/, '')))];

// Im Shop steht eine Regel in einer Zeile. Geht sie über mehrere, dann so, wie sie in der Datei steht: Sonst passt old_text nicht.
const zeig = (projekt, r, n) => (projekt.istMaios || r.bis === r.zeile ? alsZeile(r, n) : `${r.datei}, lines ${r.zeile}-${r.bis}:\n${projekt.leseGanz(r.datei).text.split(/\r?\n/).slice(r.zeile - 1, r.bis).join('\n')}`);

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
  const css = [], alleBlaetter = await blaetter(projekt);
  if (!projekt.istMaios) {
    const l = reihe.flatMap((k) => alleBlaetter.flatMap((d) => regelnIn(d, projekt.leseGanz(d).text).filter((r) => new RegExp(`\\.${k}(?![\\w-])`).test(r.wahl) && !/:(hover|focus|active|disabled|before|after|visited)/.test(r.wahl)).map((r) => ({ ...r, datei: d, text: r.inhalt })))).slice(0, 3);
    return { orte, css: [...new Set(l.map((r) => zeig(projekt, r, 400)))], regel: l[0] };
  }
  reihe.forEach((k, nr) => {
    const wie = new RegExp(`\\.${k}(?![\\w-])`), hier = [];
    for (const d of alleBlaetter) {
      let z; try { z = projekt.leseGanz(d).text.split(/\r?\n/); } catch { continue; }
      z.forEach((t, i) => { if (wie.test(t) && t.includes('{') && !/:(hover|focus|active|disabled|before|after|visited)/.test(t)) hier.push({ e: `${d}:${i + 1}  ${t.trim().slice(0, 210)}`, at: (/^\s*@/.test(t) ? 1 : 0) + (/:not\(/.test(t) ? 2 : 0) + (d === 'marke.css' || orte.some((o) => o.split('/')[0].split('.')[0] === d.split('/')[0].split('.')[0]) ? 0 : 1) }); });
    }
    hier.sort((x, y) => x.at - y.at);
    for (const { e } of hier.slice(0, nr ? 2 : 4)) if (!css.includes(e) && css.length < hoechstens) css.push(e);
  });
  return { orte, css };
}
// Wortanfänge: „fetter“, „heller“ und „Knöpfe“ zählen wie „fett“, „hell“ und „Knopf“.
const GESTALTUNG = /\b(farb|hoeher|hoch|hoehe|niedrig|flacher|breit|schmal|groess|gross|klein|abst(?:and|aend)|zeilenabst|rand|raend|rahmen|schrift|fett|duenn|rund|ecke|mittig|links|rechts|zentrier|knopf|knoepf|button|aussehen|look|mitte\b|schoen|huebsch|hell|dunk|hintergrund|kontrast|pixel|px\b|handy|mobil|umbruch|ueberlapp|verdeckt|sichtbar|ausblend|einblend|versteck|animation|schatten|linie|unterstrich|platz)/;

// Letzte Zeile der Regel, die in dieser Zeile beginnt.
const ende = (projekt, datei, zeile) => { try { const r = regelnIn(datei, projekt.leseGanz(datei).text).find((x) => x.zeile === zeile); return r ? r.bis : null; } catch { return null; } };

// „… zu „Versand und Lieferzeit““: So soll es heißen, danach zu suchen bringt nichts.
function neuerText(text, s) {
  const i = text.indexOf(s), davor = text.slice(0, i).replace(/[„"“»'`]$/, '');
  return /(^|\s)(zu|durch|gegen|daraus|stattdessen|lieber)\s*$/i.test(davor) || (/(^|\s)in\s*$/i.test(davor) && /[“”"«'`]/.test(davor)) || /^[“”"«'`]?\s*(heißen|heissen|lauten|stehen)\b/.test(text.slice(i + s.length));
}
// Gesucht ist, was auf der Seite steht: ganze Beschriftungen vor halben Sätzen, Kommentare zuletzt.
function beschriftung(zeile, s) {
  const g = `[>"'\`]\\s*${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/&/g, '&(?:amp;)?')}\\s*[<"'\`]`;
  return new RegExp(g).test(zeile) ? 3 : new RegExp(g, 'i').test(zeile) ? 2 : /^\s*(<!--|\/\/|\/\*|\*)/.test(zeile) ? 0 : 1;
}
// „im Abschnitt E-Mail“: die Überschrift steht als ganzes Wort im Auftrag, auch ohne Anführungszeichen.
const nennt = (text, titel) => titel.length > 3 && new RegExp(`(^|[^\\p{L}\\p{N}])${titel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}-])`, 'iu').test(text);
const ohneHtml = (z) => z.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ');

// Etwas zum Bedienen kommt dazu.
const ELEMENT = '(knopf|knoepfe?|button|schalter|haekchen|checkbox|kaestchen|\\w*feld|auswahl|regler|menue)\\b', BEDIENEN = new RegExp(`^(?!\\s*(was|wie|warum|wozu|wo|wer|wann|welche\\w*)\\b).*(\\b((ein|hinzu|dazu)?(ge)?bau|(hin)?zufueg|hinzu\\b|dazu\\b|fueg|erstell|ergaenz|brauch|moecht|will\\b|haette\\b).*\\b${ELEMENT}|\\b${ELEMENT}.*\\b(ein|dazu|hinzu|rein)\\W*$|\\beine?n? (neue[nrs]? )?${ELEMENT})`, 's');
// „Zeig, wie viele es sind“: etwas, das immer stimmen soll
const ZEIGEN = /^(?!\s*(was|wie|warum|wozu|wo|wer|wann|welche\w*)\b)(?=.*\b(zeig\w*|anzeig\w*|einblend\w*|zaehler|steh(en|t)?)\b).*\b(wie ?viele?|anzahl|zahl|summe|gesamt\w*|insgesamt|zaehler|durchschnitt\w*|fortschritt\w*)\b/s;
const DEN = new RegExp(`\\b(de[mnrs]|das|die|am|beim|vom|im|diese[mnrs]?|jede[mnrs]?)\\s+[\\w-]*${ELEMENT}`, 'g');
// Hier entsteht etwas, es wird nicht nur anders.
const NEUES = /\b(ein)?(ge)?bau|programmier|erstell|\bneue?[nrs]?\b|funktion|\bzeig|anzeig|rechne|speicher|sortier|\bwenn\b|sobald|damit\b/;
async function hinweise({ text, projekt, produkte, umfang, stelle, zeigAlles = false }) {
  const aus = []; const klein = umfang === 'klein';
  // Was in Anführungszeichen steht, ist Text von der Seite oder für sie und sagt nichts darüber, wo er steht.
  const ohneZitat = glatt(text.replace(ZITAT, ' ')), genannt = [];
  for (const d of dateinamen(text).slice(0, 4)) {
    if (projekt.gibtEs(d)) { const { rel } = projekt.aufloesen(d); if (/\.html?$/i.test(rel)) genannt.push(rel); else aus.push(`File named in the request: ${rel}`); continue; }
    const n = await projekt.aehnlich(d, 3);
    if (n.length) aus.push(`"${d}" does not exist, similar: ${n.join(', ')}`);
  }
  const such = [...new Set([...(stelle && stelle.text ? [stelle.text.slice(0, 60)] : []), ...inAnfuehrung(text), ...kennungen(text)])].slice(0, 4), neu = such.filter((s) => neuerText(text, s)), alt = such.filter((s) => !neu.includes(s));
  const seiten = genannt.length ? genannt : await seitenZu(ohneZitat, projekt).catch(() => []), kopf = []; let dazu = false; // kopf: die Überschriften, die schon dastehen
  for (const s of seiten) {
    let u = [], darunter = ''; try {
      if (TEXT.test(ohneZitat) || inAnfuehrung(text).length) u = ueberschriften(projekt, s, { nurGrosse: GROSSE.test(ohneZitat), max: klein && !alt.length ? 8 : 24 });
      const gemeint = u.filter((z) => alt.some((a) => ohneHtml(z).includes(a)) || nennt(text.replace(ZITAT, ' '), ohneHtml(z).replace(/^[\d-]+\s+/, '').trim())); u = gemeint.length ? gemeint : TEXT.test(ohneZitat) ? u.slice(0, klein ? 8 : 16) : []; // „der Knopf „Los““ steht in keiner Überschrift
      if (gemeint.length === 1 && DAZU.test(ohneZitat)) darunter = abschnitt(projekt, s, Number.parseInt(gemeint[0], 10), klein ? 1000 : 4000).join('\n    ');
    } catch { /* dann ohne */ }
    kopf.push(...u); if (darunter) dazu = Boolean(aus.push(`Page: ${s}, this section (line, then the text of the line). New text goes next to the text that is already there, in the same element:\n    ${darunter}`));
    else if (u.length || genannt.length) aus.push(`Page: ${s}${u.length ? `, ${u.length > 1 ? 'headings' : 'the heading'} (line, then the text of the line):\n    ${u.join('\n    ')}` : ''}`);
  }
  if (projekt.istMaios && klein) for (const z of kartenZeilen(ohneZitat).filter((x) => !(x.startsWith('Versand, Retouren') && seiten.some((s) => s.startsWith('infos/')))).slice(0, 4)) aus.push(z);
  // „Die große Überschrift“ und „der Knopf“ sagen, was gemeint ist. Soll nur ein anderer Text hin, geht es nicht ums Aussehen.
  const aussehen = ohneZitat.replace(/\b(gross|klein|dick|fett)(e|en|er|es)? (?=(ueberschrift|titel))/g, '').replace(neu.length ? /\b(knopf|knoepf|button)[a-z]*/g : /$^/, '');
  const gestaltung = GESTALTUNG.test(aussehen) || FARBE.test(aussehen), zeigt = stelle && stelle.regeln && stelle.regeln.length; let regel = zeigt ? { wahl: stelle.regeln[stelle.regeln.length - 1].wahl } : null;
  for (const s of such) {
    if (gestaltung && !zeigt && !/^[.#-]/.test(s)) {
      const w = await spur(s, projekt, klein ? 5 : 7, text).catch(() => null);
      if (w && w.orte.length && w.css.length) { aus.push(`"${s}" is written in ${w.orte.join(', ')}. CSS rules near it:\n    ${w.css.join('\n    ')}`); const m = /^(\S+):(\d+) {2}(.+?) \{/.exec(w.css[0]); if (!regel) regel = w.regel || null; if (m && !regel) regel = { wahl: m[3], datei: m[1], bis: ende(projekt, m[1], Number(m[2])) }; continue; }
    }
    // Auf der Seite, von der die Rede ist, zuerst: Steht es dort, ist es das, auch wenn es das noch zehnmal gibt.
    if (kopf.some((z) => ohneHtml(z).includes(s)) || (neu.includes(s) && (seiten.length || such.length > 1))) continue;
    let r = null; try { for (const wo of dazu ? seiten : [...seiten, '']) { r = await projekt.suche({ text: s, pfad: wo, max: 80, jeDatei: 12 }); if (r.gesamt) break; } } catch { continue; }
    if (!r || !r.gesamt) continue;
    const alle = r.treffer.flatMap((d) => d.zeilen.map((z) => ({ ort: `${d.datei}:${z.zeile}`, datei: d.datei, text: z.text.trim(), gleich: d.gleich, wert: beschriftung(z.text, s) }))), nah = alle.filter((z) => projekt.rang(z.datei) < 6);
    const l = (nah.length ? nah : alle).sort((x, y) => y.wert - x.wert), viele = klein ? 5 : 8, zeigen = l[0].wert > 1 ? l.filter((z) => z.wert === l[0].wert) : l;
    // Wenige Stellen gleich mit der ganzen Zeile, dann muss sie niemand mehr nachlesen.
    if (zeigen.length <= viele) aus.push(`"${s}" is written in:\n    ${zeigen.map((z) => `${z.ort}  ${z.text}${z.gleich ? `   (+${z.gleich} similar files)` : ''}`).join('\n    ')}`);
    else aus.push(`"${s}" is written in ${zeigen.length} places, best first: ${zeigen.slice(0, 8).map((z) => z.ort).join(', ')}`);
  }
  if (gestaltung) {
    if (!regel) {
      const r = await regelnZu(text, projekt, klein ? 3 : 5, GROSSE.test(ohneZitat) ? kopf.flatMap((z) => (/class="([^"]+)"/.exec(z) || ['', ''])[1].split(/\s+/)).filter(Boolean) : []).catch(() => []);
      // Die beste Regel ganz: dann lässt sie sich ohne Nachlesen abschreiben.
      if (r.length) { aus.push(`CSS rules that fit the words of the request, best first (file:line):\n    ${r.map((x, i) => zeig(projekt, x, i ? 200 : 900)).join('\n    ')}`); regel = r[0]; }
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
  // „neben dem Hinzufügen-Knopf“: Den gibt es schon.
  const bau = !projekt.istMaios && (BEDIENEN.test(ohneZitat.replace(DEN, ' ')) ? 'knopf' : ZEIGEN.test(ohneZitat) ? 'zahl' : '');
  // Ein eigenes Projekt: was da ist. Ein kurzer Wunsch, dessen Zeile schon gefunden ist, braucht das auf dem Laptop nicht.
  if (zeigAlles && !projekt.istMaios && !(klein && aus.length && text.length < 90 && !NEUES.test(ohneZitat) && !bau)) { const u = await umriss(projekt, klein).catch(() => null); if (u) { aus.unshift(u); aus.alles = true; } }
  // Gemma schrieb Prüfungen für Jest, das es dort nicht gab. Node bringt alles Nötige mit.
  if (!projekt.istMaios && /\b(unit-?)?tests?\b|\bpruefung/.test(ohneZitat) && (await projekt.liste()).some((d) => /\.[cm]?jsx?$/i.test(d))) {
    let paket = ''; try { paket = projekt.leseGanz('package.json').text; } catch { /* keine da */ }
    if (!/"(jest|vitest|mocha|ava|tap|jasmine|@playwright\/test|cypress)"/.test(paket)) aus.push('No test package is installed. Write JavaScript tests with node:test and node:assert, which come with Node, and run them with: node --test');
  }
  // Gemma nahm für „aufrunden“ Math.round.
  if (!projekt.istMaios && /\b(auf|ab)(zu)?(ge)?rund/.test(ohneZitat)) aus.push('aufrunden = Math.ceil (always up), abrunden = Math.floor (always down).');
  if (bau) { const r = await rezept(projekt, seiten, bau === 'zahl').catch(() => null); if (r) aus.push(r); }
  return aus;
}

module.exports = { hinweise, spur, kartenZeilen, inAnfuehrung, dateinamen };
