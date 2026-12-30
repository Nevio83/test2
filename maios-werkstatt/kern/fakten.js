'use strict';

// Prüft Texte gegen die Produktdaten, bevor sie jemand benutzt. Sprachmodelle
// erfinden gern eine Watt-Zahl oder einen Rabatt dazu; im Shop wäre das eine
// falsche Angabe. Hier zählt nur, was in products.json und auf den Seiten steht.

const { euro, glatt } = require('./wissen');

// Gilt für alles, was Kunden oder Zuschauer lesen. Ergänzt um die Listen in
// Marketing/config/compliance_rules.json, wenn es die Datei gibt.
const TABU = [
  ['Rabatt', /\b(rabatt\w*|reduziert|statt\s+\d|streichpreis\w*|sale|sonderangebot\w*|schnäppchen|preissturz|mega-?deal|\d+\s*%\s*(günstiger|sparen|rabatt|off))\b/i, 'Rabatte gibt es im Shop nicht.'],
  ['Knappheit', /\b(nur noch (wenige|heute|\d+)|nur heute|letzte chance|solange der vorrat|schnell sein|bevor (es|sie) weg|fast ausverkauft|limitiert\w*)\b/i, 'Vorgetäuschte Knappheit ist verboten.'],
  ['Superlativ', /\b(bestseller\w*|nummer 1|nr\.\s?1|marktführer|das beste\b|der beste\b|die beste\b|bester|beste der welt|günstigste\w* preis|unschlagbar\w*|perfekt\w*|einzigartig\w*)\b/i, 'Nicht belegbar.'],
  ['Heilversprechen', /\b(heilt|heilung|lindert|kuriert|therapiert|hilft gegen|gegen schmerzen|entgiftet|stärkt das immunsystem|klinisch getestet|medizinisch bewiesen|wissenschaftlich erwiesen)\b/i, 'Heilversprechen sind verboten.'],
  ['Versprechen', /\b(garantiert|100\s?% sicher|ohne risiko)\b/i, 'Nicht haltbar.'],
  ['Bewertung', /(\b(tausende|hunderte|\d+[.\d]*\+?)\s+(zufriedene\s+)?(kunden|käufer|bewertungen)\b|\b\d[,.]\d\s*(sterne|von 5)|★|⭐)/i, 'Bewertungen und Kundenzahlen nicht erfinden.'],
  ['Werbesprech', /\b(revolutionär\w*|bahnbrechend\w*|game-?changer|must-?have|no-?brainer|life-?hack|unglaublich\w*|wahnsinnig\w*|krass\w*|das ändert alles|nächste level|hier kommt der clou|entfess\w+)\b/i, 'Klingt nach Teleshopping, passt nicht zu Maios.'],
  ['Steuerzusatz', /\b(zzgl\.?|inkl\.?)\s*(der\s*)?(19\s*%\s*)?(mwst|umsatzsteuer)/i, 'Der Zusatz zur Steuer gehört nicht in Werbetexte.']
];
const MARKEN = ['apple', 'iphone', 'samsung', 'dyson', 'nespresso', 'thermomix', 'philips', 'bosch', 'siemens', 'ikea', 'amazon', 'temu', 'shein', 'coca cola', 'nike', 'adidas', 'disney', 'netflix'];

function regelnAus(projekt) {
  const marken = new Set(MARKEN), sperre = [];
  try {
    const r = JSON.parse(projekt.leseGanz('Marketing/config/compliance_rules.json').text);
    for (const m of (r.fremde_rechte && r.fremde_rechte.marken) || []) marken.add(m);
    for (const [art, liste] of Object.entries(r.verbotene_aussagen || {})) if (Array.isArray(liste)) for (const w of liste) sperre.push([art === 'heilversprechen' ? 'Heilversprechen' : 'Aussage', w]);
  } catch { /* Datei fehlt: die eingebaute Liste reicht */ }
  return { marken: [...marken], sperre };
}

// ── Zahlen ───────────────────────────────────────────────────────────────
const EINHEIT = 'milliliter|ml|liter|l|watt|w|mah|kwh|wh|ah|volt|v|zentimeter|cm|millimeter|mm|meter|m|kilogramm|kg|gramm|g|stunden|stunde|std|h|minuten|minute|min|sekunden|sek|stufen|aufsätze|aufsatz|bürstenköpfe|leds|led|zoll|grad|°c|°|lumen|lm|lux|db|bar|psi|hz|khz|ghz|gb|mb|jahre|jahr|monate|wochen|tage|tagen|werktage|werktagen|fach|teile|teilig|stück|fächer|farben|modi|programme|umdrehungen|u\\/min|rpm|personen|tassen|k';
const NORM = { milliliter: 'ml', liter: 'l', watt: 'w', volt: 'v', zentimeter: 'cm', millimeter: 'mm', meter: 'm', kilogramm: 'kg', gramm: 'g', stunden: 'h', stunde: 'h', std: 'h', minuten: 'min', minute: 'min', sekunden: 's', sek: 's', aufsatz: 'aufsätze', bürstenköpfe: 'aufsätze', led: 'leds', '°': 'grad', '°c': 'grad', lumen: 'lm', jahr: 'jahre', tagen: 'tage', werktagen: 'werktage', teilig: 'teile', rpm: 'u/min', umdrehungen: 'u/min' };
const zahl = (t) => Number(String(t).replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));

function angaben(text) {
  const aus = [];
  // Bereiche („3 bis 8 Werktage“, „80–120 cm“): die Einheit gilt für beide Zahlen.
  const t = String(text || '').replace(/(\d+(?:[.,]\d+)?)\s*(?:-|–|bis(?: zu)?|x|×|\/|und|oder)\s*(\d+(?:[.,]\d+)?)\s*(?=\S)/gi, (g, a, b, i, ganz) => {
    const e = new RegExp(`^\\s*[-]?\\s*(${EINHEIT})(?![a-zäöüß])`, 'i').exec(ganz.slice(i + g.length));
    return e ? `${a} ${e[1]} ${b} ` : g;
  });
  for (const m of t.matchAll(new RegExp(`(\\d+(?:[.,]\\d+)*)\\s*-?\\s*(${EINHEIT})(?![a-zäöüß/])`, 'gi'))) {
    const e = m[2].toLowerCase(); aus.push({ zahl: zahl(m[1]), einheit: NORM[e] || e, roh: m[0].trim() });
  }
  return aus;
}
const preise = (text) => [...String(text || '').matchAll(/(\d{1,4}(?:[.,]\d{1,2})?)\s*(?:€|euro\b|eur\b)/gi)].map((m) => ({ zahl: Number(m[1].replace(',', '.')), roh: m[0].trim() }));

// art: 'werbung' (Tabuwörter zählen), 'kunde' (Antwort an eine Person), 'frei'
function pruefeText(text, { produkte = [], regeln = { marken: MARKEN, sperre: [] }, art = 'werbung', wissen = '' } = {}) {
  const aus = [], t = String(text || '').replace(/https?:\/\/\S+|\/produkte\/\S+/g, ' '), gesehen = new Set();
  const dazu = (was, stelle, grund, hart = true) => { const k = `${was}:${stelle}`.toLowerCase(); if (!gesehen.has(k)) { gesehen.add(k); aus.push({ was, stelle, grund, hart }); } };
  if (art === 'frei') return aus;
  if (produkte.length) {
    const erlaubt = new Set(produkte.map((p) => Number(p.price).toFixed(2)));
    const summe = produkte.reduce((n, p) => n + Number(p.price), 0).toFixed(2);
    for (const p of preise(t)) {
      const z = p.zahl.toFixed(2);
      if (!erlaubt.has(z) && z !== summe && z !== '0.00' && !preise(wissen).some((w) => w.zahl === p.zahl)) dazu('Preis', p.roh, `Richtig ${produkte.length === 1 ? 'ist' : 'sind'} ${produkte.slice(0, 4).map((x) => euro(x.price)).join(', ')}.`);
    }
    const alles = produkte.map((p) => [p.name, p.kurz, p.description, (p.features || []).join('\n'), p.shippingTime, (p.colors || []).length > 1 ? `${p.colors.length} Farben` : ''].join('\n')).join('\n') + `\n${wissen}`;
    const kennt = angaben(alles);
    for (const a of angaben(t)) {
      if (kennt.some((k) => k.zahl === a.zahl && (k.einheit === a.einheit || !Number.isFinite(k.zahl)))) continue;
      // „1 Liter“ für „1000 ml“ und umgekehrt ist richtig umgerechnet.
      const anders = { l: ['ml', 1000], ml: ['l', 0.001], kg: ['g', 1000], g: ['kg', 0.001], m: ['cm', 100], cm: ['mm', 10], mm: ['cm', 0.1], h: ['min', 60], min: ['h', 1 / 60] }[a.einheit];
      if (anders && kennt.some((k) => k.einheit === anders[0] && Math.abs(k.zahl - a.zahl * anders[1]) < 1e-6)) continue;
      if (a.einheit === 'k' && a.zahl > 20) continue;
      dazu('Zahl', a.roh, 'Steht nicht in den Produktdaten.');
    }
  }
  if (art === 'werbung' || art === 'kunde') {
    for (const [was, muster, grund] of TABU) {
      if (art === 'kunde' && ['Werbesprech', 'Steuerzusatz', 'Superlativ'].includes(was)) continue;
      const m = muster.exec(t); if (m) dazu(was, m[0].trim(), grund, was !== 'Werbesprech');
    }
    const k = ` ${t.toLowerCase()} `;
    for (const [was, w] of regeln.sperre) if (new RegExp(`(^|[^a-zäöüß])${esc(w)}(?![a-zäöüß])`, 'i').test(t)) dazu(was, w, 'Steht auf der Sperrliste für Werbung.');
    if (art === 'werbung') {
      const eigene = glatt(produkte.map((p) => `${p.name} ${p.description} ${(p.features || []).join(' ')}`).join(' '));
      for (const m of regeln.marken) if (new RegExp(`(^|[^a-zäöüß])${esc(m)}(?![a-zäöüß])`, 'i').test(k) && !eigene.includes(glatt(m))) dazu('Fremde Marke', m, 'Fremde Marken dürfen nicht in die Werbung.');
    }
  }
  return aus;
}
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ae/g, '(?:ae|ä)').replace(/\s+/g, '\\s+');

// ── Wissen für Antworten an Kunden ───────────────────────────────────────
const ENTITAET = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', ndash: '–', mdash: '–', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', euro: '€', bdquo: '„', ldquo: '“' };
function nurText(html) {
  const m = /<main[\s\S]*?<\/main>/i.exec(html); let t = m ? m[0] : html;
  t = t.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|svg|form|nav|header|footer)\b[\s\S]*?<\/\1>/gi, '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|h\d|div|dt|dd|summary|details|section|tr)>/gi, '\n');
  t = t.replace(/<[^>]+>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&(\w+);/g, (g, n) => ENTITAET[n] || g);
  return t.replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
}
// Was der Shop selbst über Versand, Rückgabe und Bezahlung sagt.
function shopWissen(projekt) {
  const aus = [];
  for (const [n, d] of [['Versand', 'infos/versand.html'], ['Rückgabe', 'infos/retouren.html'], ['Häufige Fragen', 'infos/kontakt.html']]) {
    try {
      let t = nurText(projekt.leseGanz(d).text);
      t = t.replace(/\n(Versandkostenrechner|Weiter einkaufen|Schreib uns\n)[\s\S]*?(?=\nHäufige Fragen|$)/g, '');
      aus.push(`${n}:\n${t.slice(0, 1600)}`);
    } catch { /* Seite fehlt */ }
  }
  return aus.join('\n\n');
}

// ── Persönliche Angaben verbergen ────────────────────────────────────────
// Bevor eine Kundenmail an ein Modell geht, werden Name, Adresse, Mail,
// Telefon, Bestellnummer und Bankverbindung zu Platzhaltern. In der Antwort
// stehen sie wieder drin; das Modell hat sie nie gesehen.
function verberge(text) {
  const liste = []; let t = String(text || '');
  const platz = (art, wert) => {
    const w = wert.trim(), da = liste.find((x) => x.art === art && x.wert.toLowerCase() === w.toLowerCase());
    if (da) return da.platz;
    const n = liste.filter((x) => x.art === art).length + 1, p = `[${art}${n > 1 ? ` ${n}` : ''}]`;
    liste.push({ art, wert: w, platz: p }); return p;
  };
  t = t.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, (m) => platz('E-MAIL', m));
  t = t.replace(/\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,4})?\b/g, (m) => platz('KONTO', m));
  t = t.replace(/\b(?:MAIOS|RE|BE|ORD|DPD|DHL|JJD)-?[A-Z0-9_-]{4,}\b/gi, (m) => (/\d/.test(m) ? platz('NUMMER', m) : m));
  t = t.replace(/\b(cs|pi|ch)_(live|test)_\w+/g, (m) => platz('NUMMER', m));
  t = t.replace(/((?:bestell|sendungs|kunden|rechnungs|auftrags|paket)-?(?:nummer|nr\.?)\s*(?:lautet|ist|:|#)?\s*#?)([A-Z0-9][\w-]{3,})/gi, (g, a, b) => (/\d/.test(b) ? a + platz('NUMMER', b) : g));
  t = t.replace(/(?:\+49|0049|\b0)[\d\s/()-]{7,17}\d/g, (m) => platz('TELEFON', m));
  t = t.replace(/\b[A-ZÄÖÜ][\wäöüß.-]*(?:straße|strasse|str\.|weg|platz|allee|gasse|ring|damm|ufer|hof)\s*\d+\s?[a-z]?\b/gi, (m) => platz('ADRESSE', m));
  t = t.replace(/\b[A-ZÄÖÜ][a-zäöüß]+(?:er|e|en)?\s(?:Straße|Str\.|Weg|Platz|Allee|Gasse|Ring|Damm|Ufer)\s*\d+\s?[a-z]?\b/g, (m) => platz('ADRESSE', m));
  t = t.replace(/\b\d{5}\s+[A-ZÄÖÜ][\wäöüß-]+(?:\s(?:am|an der|im|bei)\s[A-ZÄÖÜ][\wäöüß-]+)?/g, (m) => platz('ORT', m));
  const name = "[A-ZÄÖÜ][a-zäöüßé'-]+(?:\\s(?:von |van |de )?[A-ZÄÖÜ][a-zäöüßé'-]+){0,2}";
  t = t.replace(new RegExp(`((?:mein name ist|ich heiße|ich bin|gezeichnet)\\s+)(${name})`, 'gi'), (g, a, b) => (/^[A-ZÄÖÜ]/.test(b) && !/^(Kunde|Kundin|Besteller)/.test(b) ? a + platz('NAME', b) : g));
  t = t.replace(new RegExp(`\\b((?:Herrn?|Frau|Familie)\\s+)(${name})`, 'g'), (g, a, b) => a + platz('NAME', b));
  t = t.replace(new RegExp(`((?:grüße|grüßen|gruß|gruss|gruessen|mfg|lg|vg|danke|vielen dank)[^\\n]{0,24}[,!.]?\\s*\\n+\\s*)(${name})(?=\\s*(\\n|$))`, 'gi'), (g, a, b) => a + platz('NAME', b));
  // Derselbe Name noch einmal mitten im Text.
  for (const x of liste.filter((y) => y.art === 'NAME')) for (const w of [x.wert, ...x.wert.split(/\s+/)]) if (w.length > 2) t = t.replace(new RegExp(`(^|[^\\wäöüß\\[])${esc(w)}(?![\\wäöüß])`, 'g'), (g, a) => a + x.platz);
  return { text: t, liste, zurueck: (a) => { let r = String(a); for (const x of liste) r = r.split(x.platz).join(x.art === 'NAME' ? x.wert : x.wert); return r; } };
}

module.exports = { pruefeText, regelnAus, angaben, preise, nurText, shopWissen, verberge, TABU };
